// Acerta o relógio de um controle com o do jogo, no estilo NTP.
// O controle conta em µs num inteiro de 32 bits, que dá a volta a cada 71,6 min.
const DOIS32 = 4294967296;
const mod = (x) => ((x % DOIS32) + DOIS32) % DOIS32;
const comSinal = (x) => { const m = mod(x); return m >= DOIS32 / 2 ? m - DOIS32 : m; };
const DERIVA = 0.00004;           // 40 ppm: pior caso somado dos dois cristais

export class Relogio {
  constructor() { this.zerar(); }
  zerar() { this.amostras = []; }

  // t0/t3: ms do jogo (envio e chegada). tRec/tEnv: µs do controle (recepção e resposta).
  amostra(t0, t3, tRec, tEnv) {
    const naPlaca = comSinal(tEnv - tRec) / 1000;
    const bruto = t3 - t0 - naPlaca;
    if (bruto < -2 || bruto > 1000) return null;
    const rtt = Math.max(bruto, 0.2);
    const d1 = mod(tRec - t0 * 1000), d2 = mod(tEnv - t3 * 1000);
    const desvio = mod(d2 + comSinal(d1 - d2) / 2);
    this.amostras.push({ desvio, rtt, em: t3 });
    if (this.amostras.length > 40) this.amostras.shift();
    return rtt;
  }
  get pronto() { return this.amostras.length > 0; }

  melhor(agora) {
    let m = null, c = Infinity;
    for (const a of this.amostras) {
      const custo = a.rtt / 2 + Math.max(0, agora - a.em) * DERIVA;
      if (custo < c) { c = custo; m = a; }
    }
    return m && { ...m, incerteza: c };
  }
  incerteza(agora) { return this.melhor(agora)?.incerteza ?? null; }

  // horário do controle (µs) -> ms do jogo
  paraJogo(tLocal, agora) {
    const m = this.melhor(agora);
    if (!m) return agora;
    const idade = comSinal(agora * 1000 + m.desvio - tLocal) / 1000;
    return agora - idade;
  }
  // ms do jogo -> horário do controle (µs, 32 bits)
  paraControle(tJogo, agora) {
    const m = this.melhor(agora);
    if (!m) return 0;
    return Math.round(mod(tJogo * 1000 + m.desvio)) % DOIS32 || 1;
  }
}
