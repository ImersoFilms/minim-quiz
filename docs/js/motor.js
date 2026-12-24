// Motor da partida: só regras e tempo. Não conhece tela, som nem Bluetooth.
import { NIVEIS, distribuir, escolher, comAlternativasSorteadas } from './banco.js';

export const TIMES = ['azul', 'laranja'];
export const outro = (t) => (t === 'azul' ? 'laranja' : 'azul');
export const ANTECEDENCIA = 300;       // ms entre mandar armar e armar de fato
const QUEIMADA_MS = 1000;
const ERRO_MS = 1300;
const PASSO_APOSTA = 50;

export const CONFIG_PADRAO = {
  perguntas: 12, niveis: [...NIVEIS], categorias: [],     // categorias vazio = todas
  pontos: { facil: 100, medio: 200, dificil: 300 },
  tPreparar: 5, tLeitura: 3, tBuzz: 10, tResposta: 8, tRoubo: 8, tRevelacao: 9,
  roubo: 50,            // % dos pontos; 0 desliga
  desconto: 0,          // % descontado por erro sem bônus
  bonus: 2, pular: 1,   // usos por time (pular é por nível)
  rodadaFinal: true, avancoAuto: true,
};

const porTime = (f) => ({ azul: f('azul'), laranja: f('laranja') });
const copia = (x) => structuredClone(x);

export class Motor {
  constructor({ banco, config = {}, nomes, vistas = [], agora = () => performance.now(), rnd = Math.random, estado = null }) {
    this.banco = banco; this.agora = agora; this.rnd = rnd;
    this.vistas = new Set(vistas);
    this.ouvintes = new Set();
    this.janela = 60;                  // ms de espera por um buzz mais antigo
    if (estado) { this.e = copia(estado); return; }
    const c = { ...copia(CONFIG_PADRAO), ...copia(config) };
    this.e = {
      versao: 1, fase: 'inicio', pausado: false, restante: null, config: c,
      nomes: nomes ?? { azul: 'Azul', laranja: 'Laranja' },
      placar: porTime(() => 0),
      bonus: porTime(() => c.bonus),
      pular: porTime(() => Object.fromEntries(NIVEIS.map(n => [n, c.pular]))),
      bonusAtivo: porTime(() => false),
      plano: distribuir(c.perguntas, c.niveis), indice: -1, usadas: [], ultimasCategorias: [],
      atual: null, timer: null, armadoEm: null, armarEnviado: false, rodada: 0,
      bloqueio: porTime(() => 0), buzz: {}, vez: null, vencedorBuzz: null, replay: null,
      eliminadas: [], tentativa: null, apostas: null, finais: null, finalFeita: false,
      resultado: null, campeao: null, foto: null,
      stats: porTime(() => ({ acertos: 0, erros: 0, roubos: 0, queimadas: 0, buzz: [], cat: {} })),
      inicio: Date.now(),
    };
  }

  ouvir(f) { this.ouvintes.add(f); return () => this.ouvintes.delete(f); }
  emitir(tipo, dados = {}) { for (const f of this.ouvintes) f(tipo, dados, this.e); }
  mudar(fase, segundos) {
    this.e.fase = fase;
    const t = this.agora();
    this.e.timer = segundos ? { inicio: t, fim: t + segundos * 1000 } : null;
    this.emitir('fase', { fase });
  }
  get numero() { return this.e.indice + 1; }

  // ---------- percurso ----------
  iniciar() { this.proxima(); }

  proxima() {
    const e = this.e;
    if (e.indice + 1 < e.plano.length) { e.indice++; return this.preparar('normal', e.plano[e.indice]); }
    if (e.config.rodadaFinal && !e.finalFeita) return this.abrirAposta();
    if (e.placar.azul === e.placar.laranja) return this.preparar('desempate', this.nivelMeio());
    return this.terminar();
  }
  nivelMeio() { const n = this.e.config.niveis; return n.includes('medio') ? 'medio' : n[n.length - 1]; }

  sortear(nivel, categoria) {
    const e = this.e;
    const p = escolher(this.banco, { nivel, categoria, categorias: e.config.categorias, usadas: new Set(e.usadas), vistas: this.vistas, rnd: this.rnd, evitar: categoria ? [] : e.ultimasCategorias });
    if (!p) throw new Error('Não há perguntas para os níveis e categorias escolhidos.');
    e.usadas.push(p.id);
    this.vistas.add(p.id);
    e.ultimasCategorias = [p.categoria, ...e.ultimasCategorias].slice(0, 3);
    this.emitir('vista', { id: p.id });
    return comAlternativasSorteadas(p, this.rnd);
  }
  limparJogada() {
    Object.assign(this.e, { armadoEm: null, armarEnviado: false, bloqueio: porTime(() => 0), buzz: {}, vez: null, vencedorBuzz: null, replay: null, eliminadas: [], tentativa: null, resultado: null, finais: null });
  }
  fotografar() {
    const { placar, bonus, pular, stats } = this.e;
    this.e.foto = copia({ placar, bonus, pular, stats });
  }

  preparar(tipo, nivel, categoria) {
    const e = this.e;
    this.limparJogada();
    e.bonusAtivo = porTime(() => false);
    this.fotografar();
    const pergunta = this.sortear(nivel, categoria);
    e.rodada = (e.rodada + 1) & 255;
    e.atual = { tipo, nivel, pergunta, valor: tipo === 'desempate' ? 100 : e.config.pontos[nivel] };
    this.mudar('preparar', e.config.tPreparar);
  }
  tempoLeitura() {
    const extra = Math.max(0, this.e.atual.pergunta.pergunta.length - 60) / 22;   // enunciado longo ganha mais tempo
    return this.e.config.tLeitura + Math.min(extra, 6);
  }
  lerPergunta(segundos) {
    this.limparJogada();
    this.mudar('leitura', segundos ?? this.tempoLeitura());
  }
  armar() {
    const e = this.e, em = e.timer?.fim ?? this.agora();
    e.fase = 'armado'; e.armadoEm = em;
    e.timer = { inicio: em, fim: em + e.config.tBuzz * 1000 };
    this.emitir('fase', { fase: 'armado' });
  }

  // Avançar, pelo apresentador ou pelo tempo
  avancar() {
    const e = this.e;
    if (e.pausado) return this.retomar();
    switch (e.fase) {
      case 'preparar': return this.lerPergunta();
      case 'leitura': {
        // encurta a leitura, mas ainda avisa os dois controles com antecedência
        const t = this.agora();
        if (e.timer.fim - t > ANTECEDENCIA + 50) { e.timer.fim = t + ANTECEDENCIA + 50; this.emitir('timer'); }
        return;
      }
      case 'armado': return this.revelar({ tipo: 'ninguem' });
      case 'erro': return this.abrirRoubo();
      case 'revelacao': return this.proxima();
      case 'aposta': return this.fecharAposta();
      case 'final': return this.fecharFinal();
    }
  }

  tick() {
    const e = this.e;
    if (e.pausado || !e.timer) return;
    const t = this.agora();
    if (e.fase === 'leitura' && e.atual.tipo !== 'final' && !e.armarEnviado && e.timer.fim - t <= ANTECEDENCIA) {
      e.armarEnviado = true;
      this.emitir('armar', { em: e.timer.fim, rodada: e.rodada });
    }
    if (t < e.timer.fim) return;
    switch (e.fase) {
      case 'preparar': return this.lerPergunta();
      case 'leitura': return e.atual.tipo === 'final' ? this.abrirFinal() : this.armar();
      case 'armado': return this.revelar({ tipo: 'ninguem' });
      case 'arbitrando': return this.decidir();
      case 'resposta': case 'roubo': return this.responder(null, 'tempo');
      case 'erro': return this.abrirRoubo();
      case 'revelacao': return this.proxima();
      case 'aposta': return this.fecharAposta();
      case 'final': return this.fecharFinal();
    }
  }

  // ---------- botões ----------
  // ev: { time, botao: 'buzzer'|'A'..'D'|'+'|'-', apertou, t (ms do jogo), incerteza }
  entrada(ev) {
    const e = this.e, agora = this.agora();
    this.tick();
    if (!ev.apertou || e.pausado || agora - ev.t > 3000) return;
    const { time, botao, t } = ev;
    const alt = 'ABCD'.indexOf(botao);
    switch (e.fase) {
      case 'preparar': if (botao === '+') this.alternarBonus(time); return;
      case 'leitura':
        if (e.atual.tipo === 'final') return;
        if (botao === 'buzzer') return this.queimar(time, t);
        if (botao === '-') return this.pular(time);
        return;
      case 'armado': case 'arbitrando':
        if (botao === '-' && e.fase === 'armado') return this.pular(time);
        if (botao !== 'buzzer' || e.buzz[time]) return;
        if (t < e.armadoEm) return this.queimar(time, t);
        if (t < e.bloqueio[time]) return this.emitir('bloqueado', { time });
        e.buzz[time] = { t, incerteza: ev.incerteza ?? 0 };
        if (e.fase === 'armado') {
          e.fase = 'arbitrando';
          e.timer = { inicio: agora, fim: agora + this.janela };
        } else if (e.buzz.azul && e.buzz.laranja) this.decidir();
        return;
      case 'resposta':
        // o segundo buzz não muda o resultado, mas alimenta o replay
        if (botao === 'buzzer' && time !== e.vencedorBuzz && !e.buzz[time] && !e.replay && t >= e.armadoEm && t >= e.bloqueio[time] && t - e.buzz[e.vencedorBuzz].t < 2000) {
          e.buzz[time] = { t, incerteza: ev.incerteza ?? 0 };
          return this.compararBuzz();
        }
        if (time === e.vez && alt >= 0) this.responder(alt);
        return;
      case 'roubo':
        if (time === e.vez && alt >= 0 && !e.eliminadas.includes(alt)) this.responder(alt);
        return;
      case 'aposta': return this.apostar(time, botao);
      case 'final':
        if (alt >= 0 && e.finais[time] === undefined) {
          e.finais[time] = alt;
          this.emitir('confirmou', { time });
          if (TIMES.every(x => e.finais[x] !== undefined)) this.fecharFinal();
        }
        return;
    }
  }

  alternarBonus(time) {
    const e = this.e;
    if (e.atual.tipo !== 'normal') return;
    if (e.bonusAtivo[time]) { e.bonusAtivo[time] = false; e.bonus[time]++; return this.emitir('bonus', { time, ativo: false }); }
    if (e.bonus[time] <= 0) return this.emitir('negado', { time });
    e.bonusAtivo[time] = true; e.bonus[time]--;
    this.emitir('bonus', { time, ativo: true });
  }
  pular(time) {
    const e = this.e, { nivel, pergunta, tipo } = e.atual;
    if (tipo !== 'normal') return;
    if (e.pular[time][nivel] <= 0) return this.emitir('negado', { time });
    e.pular[time][nivel]--;
    e.atual = { ...e.atual, pergunta: this.sortear(nivel, pergunta.categoria) };
    e.rodada = (e.rodada + 1) & 255;
    this.emitir('pular', { time });
    this.lerPergunta(this.tempoLeitura() + 1);
  }
  queimar(time, t) {
    const e = this.e;
    if (t < e.bloqueio[time]) return;
    e.bloqueio[time] = t + QUEIMADA_MS;
    e.stats[time].queimadas++;
    this.emitir('queimada', { time });
  }

  // ---------- buzz ----------
  decidir() {
    const e = this.e;
    const time = TIMES.filter(x => e.buzz[x]).sort((a, b) => e.buzz[a].t - e.buzz[b].t)[0];
    e.vencedorBuzz = e.vez = time;
    e.stats[time].buzz.push(Math.max(0, Math.round(e.buzz[time].t - e.armadoEm)));
    this.emitir('buzz', { time });
    this.compararBuzz();
    this.mudar('resposta', e.config.tResposta);
  }
  compararBuzz() {
    const e = this.e, v = e.vencedorBuzz, p = outro(v);
    if (!e.buzz[p]) return;
    const ms = Math.round(e.buzz[p].t - e.buzz[v].t);
    if (ms < 0) return;                // chegou tarde demais para contar
    e.replay = { ms, juntos: ms <= e.buzz[p].incerteza + e.buzz[v].incerteza };
    this.emitir('replay', e.replay);
  }

  // ---------- respostas ----------
  responder(alt, motivo = 'resposta') {
    const e = this.e, time = e.vez, { pergunta, valor, tipo } = e.atual;
    const roubando = e.fase === 'roubo';
    const certa = alt === pergunta.correta;
    e.tentativa = { time, alt, certa, motivo };
    if (certa) {
      const ganho = roubando ? Math.round(valor * (tipo === 'desempate' ? 100 : e.config.roubo) / 100) : valor * (e.bonusAtivo[time] ? 2 : 1);
      e.placar[time] += ganho;
      const s = e.stats[time];
      s.acertos++; if (roubando) s.roubos++;
      s.cat[pergunta.categoria] = (s.cat[pergunta.categoria] ?? 0) + 1;
      return this.revelar({ tipo: roubando ? 'roubo' : 'acerto', time, ganho, bonus: !roubando && e.bonusAtivo[time] });
    }
    e.stats[time].erros++;
    if (alt !== null) e.eliminadas.push(alt);
    let perda = 0;
    if (!roubando) {
      perda = e.bonusAtivo[time] ? valor : Math.round(valor * e.config.desconto / 100);
      if (tipo === 'desempate') perda = 0;
      e.placar[time] -= perda;
    }
    this.emitir('erro', { time, motivo, perda });
    if (roubando || (e.config.roubo === 0 && tipo !== 'desempate')) return this.revelar({ tipo: 'erro', time, perda });
    e.perda = perda;
    this.mudar('erro', ERRO_MS / 1000);
  }
  abrirRoubo() {
    this.e.vez = outro(this.e.vez);
    this.emitir('roubo', { time: this.e.vez });
    this.mudar('roubo', this.e.config.tRoubo);
  }
  revelar(resultado) {
    const e = this.e;
    e.resultado = resultado; e.vez = null;
    this.emitir('revelar', resultado);
    this.mudar('revelacao', e.config.avancoAuto ? e.config.tRevelacao : 0);
  }
  validar(certa) {
    if (!['resposta', 'roubo'].includes(this.e.fase) || this.e.pausado) return;
    this.responder(certa ? this.e.atual.pergunta.correta : null, 'apresentador');
  }

  // ---------- rodada final ----------
  tetoAposta(time) { return Math.max(100, this.e.placar[time]); }
  abrirAposta() {
    const e = this.e;
    this.limparJogada();
    e.bonusAtivo = porTime(() => false);
    this.fotografar();
    const nivel = e.config.niveis.includes('dificil') ? 'dificil' : e.config.niveis[e.config.niveis.length - 1];
    e.atual = { tipo: 'final', nivel, pergunta: this.sortear(nivel), valor: 0 };
    e.apostas = porTime(() => ({ valor: 100, ok: false }));
    this.mudar('aposta', 25);
  }
  apostar(time, botao) {
    const a = this.e.apostas[time];
    if (a.ok) return;
    if (botao === 'buzzer') {
      a.ok = true;
      this.emitir('confirmou', { time });
      if (TIMES.every(x => this.e.apostas[x].ok)) this.fecharAposta();
    } else if (botao === '+' || botao === '-') {
      a.valor = Math.min(this.tetoAposta(time), Math.max(0, a.valor + (botao === '+' ? PASSO_APOSTA : -PASSO_APOSTA)));
      this.emitir('aposta', { time });
    }
  }
  fecharAposta() { TIMES.forEach(t => (this.e.apostas[t].ok = true)); this.lerPergunta(); }
  abrirFinal() { this.e.finais = {}; this.mudar('final', this.e.config.tResposta + 7); }
  fecharFinal() {
    const e = this.e, { pergunta } = e.atual, deltas = {};
    for (const t of TIMES) {
      const ok = e.finais[t] === pergunta.correta;
      deltas[t] = ok ? e.apostas[t].valor : -e.apostas[t].valor;
      e.placar[t] += deltas[t];
      const s = e.stats[t];
      if (ok) { s.acertos++; s.cat[pergunta.categoria] = (s.cat[pergunta.categoria] ?? 0) + 1; } else s.erros++;
    }
    e.finalFeita = true;
    this.revelar({ tipo: 'final', deltas });
  }

  terminar() {
    const e = this.e;
    e.campeao = e.placar.azul === e.placar.laranja ? null : e.placar.azul > e.placar.laranja ? 'azul' : 'laranja';
    this.mudar('fim');
    this.emitir('vitoria', { time: e.campeao });
  }

  // ---------- apresentador ----------
  ajustar(time, delta) { this.e.placar[time] += delta; this.emitir('ajuste', { time, delta }); }
  renomear(time, nome) { this.e.nomes[time] = nome; this.emitir('nomes'); }
  anular() {
    const e = this.e;
    if (!e.foto || ['inicio', 'fim'].includes(e.fase)) return;
    e.pausado = false;
    Object.assign(e, copia(e.foto));
    this.emitir('anulada');
    if (e.atual.tipo === 'final') { e.finalFeita = false; return this.abrirAposta(); }
    this.preparar(e.atual.tipo, e.atual.nivel);
  }
  encerrar() { this.e.pausado = false; this.terminar(); }

  pausar() {
    const e = this.e;
    if (e.pausado || ['inicio', 'fim'].includes(e.fase)) return;
    if (e.fase === 'arbitrando') this.decidir();
    e.restante = e.timer ? Math.max(0, e.timer.fim - this.agora()) : null;
    e.pausado = true;
    this.emitir('pausa');
  }
  retomar() {
    const e = this.e;
    if (!e.pausado) return;
    e.pausado = false;
    if (e.atual?.tipo !== 'final' && ['leitura', 'armado', 'arbitrando'].includes(e.fase)) this.lerPergunta(3);   // rearma os dois juntos
    else if (e.restante !== null) {
      const t = this.agora(), total = e.timer ? e.timer.fim - e.timer.inicio : e.restante;
      e.timer = { fim: t + e.restante, inicio: t + e.restante - total };
    }
    e.restante = null;
    this.emitir('retomada');
  }
  // Estado pronto para guardar: volta sempre pausado, porque o relógio do navegador zera ao recarregar.
  salvar() {
    const s = copia(this.e);
    if (!s.pausado && s.timer) s.restante = Math.max(0, s.timer.fim - this.agora());
    if (s.fase !== 'fim' && s.fase !== 'inicio') s.pausado = true;
    return s;
  }
}

export function resumo(stats) {
  const b = stats.buzz;
  const cats = Object.entries(stats.cat).sort((x, y) => y[1] - x[1]);
  return {
    ...stats,
    mediaBuzz: b.length ? Math.round(b.reduce((s, x) => s + x, 0) / b.length) : null,
    melhorBuzz: b.length ? Math.min(...b) : null,
    melhorCategoria: cats[0]?.[0] ?? null,
  };
}
