// Regras do "Qual é a música?". Não conhece tela nem YouTube.
import { TIMES, outro } from '../js/motor.js';
export { TIMES, outro };
const MAX = 300, MIN = 100, QUEDA_MS = 30000, PASSO = 10;
const porTime = (f) => ({ azul: f(), laranja: f() });

export class Motor {
  constructor({ agora = () => performance.now(), nomes, estado } = {}) {
    this.agora = agora; this.ouvintes = new Set(); this.janela = 150;
    this.e = estado ? JSON.parse(JSON.stringify(estado)) : { fase: 'lobby', nomes: nomes ?? { azul: 'Azul', laranja: 'Laranja' }, placar: porTime(() => 0), acertos: porTime(() => 0), total: 10, numero: 0 };
    this.e.eliminadas ??= [];
    if (!estado) this.limpar();
    else if (['tocando', 'arbitrando', 'resposta'].includes(this.e.fase)) { this.e.fase = 'espera'; this.e.desde = null; this.e.buzz = {}; this.e.vez = null; this.e.timer = null; }
  }
  ouvir(f) { this.ouvintes.add(f); }
  emitir(tipo, d = {}) { for (const f of this.ouvintes) f(tipo, d, this.e); }
  limpar() { Object.assign(this.e, { tocado: 0, desde: null, fora: [], buzz: {}, vez: null, valor: MAX, replay: null, musica: null, resultado: null, timer: null, retomar: false, opcoes: null, correta: null, atraso: 0, abertas: false, eliminadas: [], escolha: null }); }
  mudar(fase, timer = null) { this.e.fase = fase; this.e.timer = timer; this.emitir('fase', { fase }); }

  comecar(total) { Object.assign(this.e, { placar: porTime(() => 0), acertos: porTime(() => 0), total, numero: 0 }); this.proxima(); }
  proxima() {
    const e = this.e, empate = e.placar.azul === e.placar.laranja;
    if (e.numero >= e.total && !empate) return this.terminar();
    e.numero++; this.limpar(); this.mudar('espera');
  }
  trocar() { if (['espera', 'tocando', 'resposta'].includes(this.e.fase)) { this.limpar(); this.mudar('espera'); this.emitir('trocar'); } }

  // o celular do apresentador avisa quando o som começa e para de verdade
  tocando(ajuda) {
    const e = this.e; if (e.fase !== 'espera') return;
    if (!e.opcoes && ajuda) Object.assign(e, { opcoes: ajuda.lista, correta: ajuda.correta, atraso: ajuda.atraso });
    if (e.opcoes && e.tocado >= e.atraso) e.abertas = true;
    e.desde = this.agora(); e.retomar = false; this.mudar('tocando');
  }
  parou() { const e = this.e; if (e.fase !== 'tocando') return; this.somar(); this.mudar('espera'); }
  somar(ate = this.agora()) { const e = this.e; if (e.desde !== null) e.tocado += Math.max(0, ate - e.desde); e.desde = null; }
  ouvido(t = this.agora()) { const e = this.e; return e.tocado + (e.desde !== null ? Math.max(0, t - e.desde) : 0); }
  valorAgora(t = this.agora()) {
    const ms = this.ouvido(t);
    return Math.max(MIN, Math.round((MAX - (MAX - MIN) * ms / QUEDA_MS) / PASSO) * PASSO);
  }

  entrada({ time, botao, apertou, t, incerteza = 0 }) {
    this.tick();
    const e = this.e;
    if (apertou && e.fase === 'resposta' && e.abertas && time === e.vez && 'ABCD'.includes(botao)) return this.escolher('ABCD'.indexOf(botao));
    if (!apertou || botao !== 'buzzer' || e.fora.includes(time)) return;
    if (e.fase === 'resposta' && !e.buzz[time] && time !== e.vez && !e.replay && t - e.buzz[e.vez].t < 2000 && t >= e.buzz[e.vez].t) { e.buzz[time] = { t, incerteza }; return this.comparar(); }
    if (!['tocando', 'arbitrando'].includes(e.fase) || e.buzz[time] || t < (e.desde ?? e.inicioTrecho)) return;
    e.buzz[time] = { t, incerteza };
    if (e.fase === 'tocando') { e.inicioTrecho = e.desde; const a = this.agora(); this.mudar('arbitrando', { inicio: a, fim: a + this.janela }); }
    if (e.buzz.azul && e.buzz.laranja) this.decidir();
  }
  escolher(i) {
    const e = this.e; if (e.eliminadas.includes(i)) return;
    e.escolha = i; if (i !== e.correta) e.eliminadas.push(i);
    this.julgar(i === e.correta);
  }
  decidir() {
    const e = this.e, v = TIMES.filter(x => e.buzz[x]).sort((a, b) => e.buzz[a].t - e.buzz[b].t)[0];
    e.valor = this.valorAgora(e.buzz[v].t); this.somar(e.buzz[v].t); e.vez = v;
    this.emitir('buzz', { time: v }); this.comparar();
    const a = this.agora(); this.mudar('resposta', { inicio: a, fim: a + 10000 });
  }
  comparar() { const e = this.e, p = outro(e.vez); if (!e.buzz[p]) return; e.replay = { ms: Math.round(e.buzz[p].t - e.buzz[e.vez].t), juntos: e.buzz[p].t - e.buzz[e.vez].t <= e.buzz[p].incerteza + e.buzz[e.vez].incerteza }; this.emitir('replay'); }
  tick() {
    const e = this.e;
    if (e.fase === 'tocando' && e.opcoes && !e.abertas && this.ouvido() >= e.atraso) { e.abertas = true; this.emitir('opcoes'); }
    if (!e.timer || this.agora() < e.timer.fim) return;
    if (e.fase === 'arbitrando') return this.decidir();
    if (e.fase === 'resposta') { e.timer = null; this.emitir('tempo'); }         // só avisa: quem decide é o apresentador
  }
  julgar(certa, musica) {
    const e = this.e; if (e.fase !== 'resposta') return;
    const time = e.vez;
    if (certa) { e.placar[time] += e.valor; e.acertos[time]++; return this.revelar(musica, { time, ganho: e.valor }); }
    e.fora.push(time); this.emitir('erro', { time });
    if (e.fora.length === 2) return this.revelar(musica, null);
    Object.assign(e, { buzz: {}, vez: null, replay: null, retomar: true }); this.mudar('espera');
  }
  revelar(musica, resultado = null) {
    const e = this.e; if (!['espera', 'tocando', 'resposta'].includes(e.fase)) return;
    this.somar(); e.musica = musica ?? e.opcoes?.[e.correta] ?? { t: 'Música', a: '' }; e.resultado = resultado; e.vez = null; e.fase = 'revelacao';
    this.emitir('revelar', { resultado }); this.mudar('revelacao');
  }
  ajustar(time, d) { this.e.placar[time] += d; this.emitir('ajuste'); }
  terminar() { const p = this.e.placar; this.limpar(); this.e.campeao = p.azul === p.laranja ? null : p.azul > p.laranja ? 'azul' : 'laranja'; this.mudar('fim'); this.emitir('vitoria', { time: this.e.campeao }); }
  lobby() { this.limpar(); this.e.numero = 0; this.mudar('lobby'); }
}
