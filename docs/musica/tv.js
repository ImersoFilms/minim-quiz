// Gerado a partir de app.js (esbuild, para navegadores antigos de TV). Não edite aqui.
(() => {
  // ../js/banco.js
  var NIVEIS = ["facil", "medio", "dificil"];

  // ../js/motor.js
  var TIMES = ["azul", "laranja"];
  var outro = (t) => t === "azul" ? "laranja" : "azul";
  var CONFIG_PADRAO = {
    perguntas: 12,
    niveis: [...NIVEIS],
    categorias: [],
    // categorias vazio = todas
    pontos: { facil: 100, medio: 200, dificil: 300 },
    tPreparar: 5,
    tLeitura: 3,
    tBuzz: 10,
    tResposta: 8,
    tRoubo: 8,
    tRevelacao: 9,
    roubo: 50,
    // % dos pontos; 0 desliga
    desconto: 0,
    // % descontado por erro sem bônus
    bonus: 2,
    pular: 1,
    // usos por time (pular é por nível)
    rodadaFinal: true,
    avancoAuto: true
  };

  // motor.js
  var MAX = 300;
  var MIN = 100;
  var QUEDA_MS = 3e4;
  var PASSO = 10;
  var porTime = (f) => ({ azul: f(), laranja: f() });
  var Motor = class {
    constructor({ agora = () => performance.now(), nomes: nomes2, estado } = {}) {
      var _a3, _b;
      this.agora = agora;
      this.ouvintes = /* @__PURE__ */ new Set();
      this.janela = 150;
      this.e = estado ? JSON.parse(JSON.stringify(estado)) : { fase: "lobby", nomes: nomes2 != null ? nomes2 : { azul: "Azul", laranja: "Laranja" }, placar: porTime(() => 0), acertos: porTime(() => 0), total: 10, numero: 0 };
      (_b = (_a3 = this.e).eliminadas) != null ? _b : _a3.eliminadas = [];
      if (!estado) this.limpar();
      else if (["tocando", "arbitrando", "resposta"].includes(this.e.fase)) {
        this.e.fase = "espera";
        this.e.desde = null;
        this.e.buzz = {};
        this.e.vez = null;
        this.e.timer = null;
      }
    }
    ouvir(f) {
      this.ouvintes.add(f);
    }
    emitir(tipo, d = {}) {
      for (const f of this.ouvintes) f(tipo, d, this.e);
    }
    limpar() {
      Object.assign(this.e, { tocado: 0, desde: null, fora: [], buzz: {}, vez: null, valor: MAX, replay: null, musica: null, resultado: null, timer: null, retomar: false, opcoes: null, correta: null, atraso: 0, abertas: false, eliminadas: [], escolha: null });
    }
    mudar(fase, timer = null) {
      this.e.fase = fase;
      this.e.timer = timer;
      this.emitir("fase", { fase });
    }
    comecar(total) {
      Object.assign(this.e, { placar: porTime(() => 0), acertos: porTime(() => 0), total, numero: 0 });
      this.proxima();
    }
    proxima() {
      const e = this.e, empate = e.placar.azul === e.placar.laranja;
      if (e.numero >= e.total && !empate) return this.terminar();
      e.numero++;
      this.limpar();
      this.mudar("espera");
    }
    trocar() {
      if (["espera", "tocando", "resposta"].includes(this.e.fase)) {
        this.limpar();
        this.mudar("espera");
        this.emitir("trocar");
      }
    }
    // o celular do apresentador avisa quando o som começa e para de verdade
    tocando(ajuda) {
      const e = this.e;
      if (e.fase !== "espera") return;
      if (!e.opcoes && ajuda) Object.assign(e, { opcoes: ajuda.lista, correta: ajuda.correta, atraso: ajuda.atraso });
      if (e.opcoes && e.tocado >= e.atraso) e.abertas = true;
      e.desde = this.agora();
      e.retomar = false;
      this.mudar("tocando");
    }
    parou() {
      const e = this.e;
      if (e.fase !== "tocando") return;
      this.somar();
      this.mudar("espera");
    }
    somar(ate = this.agora()) {
      const e = this.e;
      if (e.desde !== null) e.tocado += Math.max(0, ate - e.desde);
      e.desde = null;
    }
    ouvido(t = this.agora()) {
      const e = this.e;
      return e.tocado + (e.desde !== null ? Math.max(0, t - e.desde) : 0);
    }
    valorAgora(t = this.agora()) {
      const ms = this.ouvido(t);
      return Math.max(MIN, Math.round((MAX - (MAX - MIN) * ms / QUEDA_MS) / PASSO) * PASSO);
    }
    entrada({ time, botao, apertou, t, incerteza = 0 }) {
      var _a3;
      this.tick();
      const e = this.e;
      if (apertou && e.fase === "resposta" && e.abertas && time === e.vez && "ABCD".includes(botao)) return this.escolher("ABCD".indexOf(botao));
      if (!apertou || botao !== "buzzer" || e.fora.includes(time)) return;
      if (e.fase === "resposta" && !e.buzz[time] && time !== e.vez && !e.replay && t - e.buzz[e.vez].t < 2e3 && t >= e.buzz[e.vez].t) {
        e.buzz[time] = { t, incerteza };
        return this.comparar();
      }
      if (!["tocando", "arbitrando"].includes(e.fase) || e.buzz[time] || t < ((_a3 = e.desde) != null ? _a3 : e.inicioTrecho)) return;
      e.buzz[time] = { t, incerteza };
      if (e.fase === "tocando") {
        e.inicioTrecho = e.desde;
        const a = this.agora();
        this.mudar("arbitrando", { inicio: a, fim: a + this.janela });
      }
      if (e.buzz.azul && e.buzz.laranja) this.decidir();
    }
    escolher(i) {
      const e = this.e;
      if (e.eliminadas.includes(i)) return;
      e.escolha = i;
      if (i !== e.correta) e.eliminadas.push(i);
      this.julgar(i === e.correta);
    }
    decidir() {
      const e = this.e, v = TIMES.filter((x) => e.buzz[x]).sort((a2, b) => e.buzz[a2].t - e.buzz[b].t)[0];
      e.valor = this.valorAgora(e.buzz[v].t);
      this.somar(e.buzz[v].t);
      e.vez = v;
      this.emitir("buzz", { time: v });
      this.comparar();
      const a = this.agora();
      this.mudar("resposta", { inicio: a, fim: a + 1e4 });
    }
    comparar() {
      const e = this.e, p = outro(e.vez);
      if (!e.buzz[p]) return;
      e.replay = { ms: Math.round(e.buzz[p].t - e.buzz[e.vez].t), juntos: e.buzz[p].t - e.buzz[e.vez].t <= e.buzz[p].incerteza + e.buzz[e.vez].incerteza };
      this.emitir("replay");
    }
    tick() {
      const e = this.e;
      if (e.fase === "tocando" && e.opcoes && !e.abertas && this.ouvido() >= e.atraso) {
        e.abertas = true;
        this.emitir("opcoes");
      }
      if (!e.timer || this.agora() < e.timer.fim) return;
      if (e.fase === "arbitrando") return this.decidir();
      if (e.fase === "resposta") {
        e.timer = null;
        this.emitir("tempo");
      }
    }
    julgar(certa, musica) {
      const e = this.e;
      if (e.fase !== "resposta") return;
      const time = e.vez;
      if (certa) {
        e.placar[time] += e.valor;
        e.acertos[time]++;
        return this.revelar(musica, { time, ganho: e.valor });
      }
      e.fora.push(time);
      this.emitir("erro", { time });
      if (e.fora.length === 2) return this.revelar(musica, null);
      Object.assign(e, { buzz: {}, vez: null, replay: null, retomar: true });
      this.mudar("espera");
    }
    revelar(musica, resultado = null) {
      var _a3, _b;
      const e = this.e;
      if (!["espera", "tocando", "resposta"].includes(e.fase)) return;
      this.somar();
      e.musica = (_b = musica != null ? musica : (_a3 = e.opcoes) == null ? void 0 : _a3[e.correta]) != null ? _b : { t: "Música", a: "" };
      e.resultado = resultado;
      e.vez = null;
      e.fase = "revelacao";
      this.emitir("revelar", { resultado });
      this.mudar("revelacao");
    }
    ajustar(time, d) {
      this.e.placar[time] += d;
      this.emitir("ajuste");
    }
    terminar() {
      const p = this.e.placar;
      this.limpar();
      this.e.campeao = p.azul === p.laranja ? null : p.azul > p.laranja ? "azul" : "laranja";
      this.mudar("fim");
      this.emitir("vitoria", { time: this.e.campeao });
    }
    lobby() {
      this.limpar();
      this.e.numero = 0;
      this.mudar("lobby");
    }
  };

  // ../js/entradas.js
  var Entradas = class {
    constructor({ aoToque, aoMudar, aoCair, aoVoltar }) {
      Object.assign(this, { aoToque, aoMudar, aoCair, aoVoltar });
      this.lugar = { azul: null, laranja: null };
      this.apertados = { azul: /* @__PURE__ */ new Set(), laranja: /* @__PURE__ */ new Set() };
    }
    timeDe(c) {
      var _a3;
      return (_a3 = TIMES.find((t) => this.lugar[t] === c)) != null ? _a3 : null;
    }
    ocupar(time, controle) {
      var _a3;
      const antigo = this.lugar[time];
      if (antigo && antigo !== controle) (_a3 = antigo.fechar) == null ? void 0 : _a3.call(antigo);
      this.lugar[time] = controle;
      controle.aviso = (tipo, d) => this.avisar(controle, tipo, d);
      this.aoMudar();
    }
    liberar(time) {
      var _a3;
      const c = this.lugar[time];
      this.lugar[time] = null;
      (_a3 = c == null ? void 0 : c.fechar) == null ? void 0 : _a3.call(c);
      this.apertados[time].clear();
      this.aoMudar();
    }
    trocar() {
      const { azul, laranja } = this.lugar;
      this.lugar = { azul: laranja, laranja: azul };
      this.aoMudar();
    }
    livre(preferido) {
      return !this.lugar[preferido] ? preferido : !this.lugar[outro(preferido)] ? outro(preferido) : preferido;
    }
    avisar(c, tipo, d) {
      const time = this.timeDe(c);
      if (!time) return;
      if (tipo === "botao") return this.toque({ time, ...d });
      if (tipo === "status") {
        if (c.estava !== void 0 && c.estava !== c.conectado) (c.conectado ? this.aoVoltar : this.aoCair)(time, c);
        c.estava = c.conectado;
      }
      this.aoMudar();
    }
    toque(ev) {
      const s = this.apertados[ev.time];
      ev.apertou ? s.add(ev.botao) : s.delete(ev.botao);
      this.aoToque({ incerteza: 5, ...ev });
    }
    enviar(time, bytes) {
      var _a3;
      (_a3 = this.lugar[time]) == null ? void 0 : _a3.enviar(bytes);
    }
    armar(time, rodada, em) {
      var _a3;
      (_a3 = this.lugar[time]) == null ? void 0 : _a3.armar(rodada, em);
    }
    rajada() {
      TIMES.forEach((t) => {
        var _a3;
        return ((_a3 = this.lugar[t]) == null ? void 0 : _a3.conectado) && this.lugar[t].rajada();
      });
    }
    configurar(c) {
      TIMES.forEach((t) => {
        var _a3;
        return ((_a3 = this.lugar[t]) == null ? void 0 : _a3.conectado) && this.lugar[t].configurar(c);
      });
    }
    get janela() {
      return TIMES.some((t) => {
        var _a3;
        return ((_a3 = this.lugar[t]) == null ? void 0 : _a3.tipo) === "celular";
      }) ? 150 : 60;
    }
  };

  // ../js/opcoes.js
  var _a;
  var PEER = (_a = globalThis.MINIM_PEER) != null ? _a : {};
  var PREFIXO_SALA = "minim-quiz-";
  var TECLADO = {
    KeyQ: ["azul", "buzzer"],
    Digit1: ["azul", "A"],
    Digit2: ["azul", "B"],
    Digit3: ["azul", "C"],
    Digit4: ["azul", "D"],
    KeyW: ["azul", "+"],
    KeyE: ["azul", "-"],
    KeyP: ["laranja", "buzzer"],
    Digit7: ["laranja", "A"],
    Digit8: ["laranja", "B"],
    Digit9: ["laranja", "C"],
    Digit0: ["laranja", "D"],
    KeyO: ["laranja", "+"],
    KeyI: ["laranja", "-"]
  };

  // ../js/protocolo.js
  var EV = { BUTTON: 1, STATUS: 2, SYNC_REPLY: 3, NOTICE: 4 };
  var CMD = { SYNC: 1, FX: 2, KEYS: 3, ARM: 4, DISARM: 5, IDENTIFY: 6, CONFIG: 7, RESEND: 8, SLEEP: 9 };
  var CFG = { BRILHO: 1, SONO: 2, SUAVE: 3, ID: 4 };
  var FX = { APAGADA: 0, CHEIA: 1, RESPIRA: 2, ERRO: 3, ACERTO: 4, CONTAGEM: 5, VITORIA: 6, IDENTIFICA: 7, LOBBY: 8, ROUBO: 9 };
  var BOTOES = ["buzzer", "A", "B", "C", "D", "+", "-"];
  var AVISO = { DORMIR: 1, OTA: 2, ID: 3, BATERIA: 4 };
  var pacote = (n, f) => {
    const b = new Uint8Array(n);
    f(new DataView(b.buffer));
    return b;
  };
  var montar = {
    sync: (token) => pacote(3, (d) => {
      d.setUint8(0, CMD.SYNC);
      d.setUint16(1, token, true);
    }),
    fx: (efeito, { brilho = 255, vel = 0, duracao = 0, inicio = 0 } = {}) => pacote(11, (d) => {
      d.setUint8(0, CMD.FX);
      d.setUint8(1, efeito);
      d.setUint8(2, brilho);
      d.setUint8(3, vel);
      d.setUint16(5, duracao, true);
      d.setUint32(7, inicio >>> 0, true);
    }),
    teclas: (mascara, modo = 1, brilho = 255) => pacote(4, (d) => {
      d.setUint8(0, CMD.KEYS);
      d.setUint8(1, mascara);
      d.setUint8(2, modo);
      d.setUint8(3, brilho);
    }),
    armar: (rodada, inicio) => pacote(6, (d) => {
      d.setUint8(0, CMD.ARM);
      d.setUint8(1, rodada & 255);
      d.setUint32(2, inicio >>> 0, true);
    }),
    desarmar: (rodada) => pacote(2, (d) => {
      d.setUint8(0, CMD.DISARM);
      d.setUint8(1, rodada & 255);
    }),
    identificar: (s = 3) => pacote(2, (d) => {
      d.setUint8(0, CMD.IDENTIFY);
      d.setUint8(1, s);
    }),
    config: (chave, valor) => pacote(4, (d) => {
      d.setUint8(0, CMD.CONFIG);
      d.setUint8(1, chave);
      d.setUint16(2, valor, true);
    }),
    reenviar: (seq) => pacote(3, (d) => {
      d.setUint8(0, CMD.RESEND);
      d.setUint16(1, seq, true);
    }),
    dormir: () => new Uint8Array([CMD.SLEEP]),
    // eventos: usados pelo celular que faz papel de controle
    botao: (seq, t, botao, apertou, mascara, rodada) => pacote(11, (d) => {
      d.setUint8(0, EV.BUTTON);
      d.setUint16(1, seq, true);
      d.setUint32(3, t >>> 0, true);
      d.setUint8(7, botao);
      d.setUint8(8, apertou ? 1 : 0);
      d.setUint8(9, mascara);
      d.setUint8(10, rodada);
    }),
    status: (seq, t, mv, pct, flags, rssi) => pacote(12, (d) => {
      d.setUint8(0, EV.STATUS);
      d.setUint16(1, seq, true);
      d.setUint32(3, t >>> 0, true);
      d.setUint16(7, mv, true);
      d.setUint8(9, pct);
      d.setUint8(10, flags);
      d.setInt8(11, rssi);
    }),
    respostaSync: (seq, tEnvio, token, tRecebido) => pacote(13, (d) => {
      d.setUint8(0, EV.SYNC_REPLY);
      d.setUint16(1, seq, true);
      d.setUint32(3, tEnvio >>> 0, true);
      d.setUint16(7, token, true);
      d.setUint32(9, tRecebido >>> 0, true);
    })
  };
  var visao = (b) => b instanceof DataView ? b : b instanceof ArrayBuffer ? new DataView(b) : new DataView(b.buffer, b.byteOffset, b.byteLength);
  function lerEvento(bytes) {
    const d = visao(bytes);
    if (d.byteLength < 7) return null;
    const e = { tipo: d.getUint8(0), seq: d.getUint16(1, true), t: d.getUint32(3, true) };
    const n = d.byteLength;
    if (e.tipo === EV.BUTTON && n >= 11) return { ...e, botao: d.getUint8(7), apertou: d.getUint8(8) === 1, mascara: d.getUint8(9), rodada: d.getUint8(10) };
    if (e.tipo === EV.STATUS && n >= 12) {
      const pct = d.getUint8(9), f = d.getUint8(10);
      return { ...e, mv: d.getUint16(7, true), pct: pct === 255 ? null : pct, fraca: !!(f & 1), critica: !!(f & 2), rssi: d.getInt8(11) };
    }
    if (e.tipo === EV.SYNC_REPLY && n >= 13) return { ...e, token: d.getUint16(7, true), tRecebido: d.getUint32(9, true) };
    if (e.tipo === EV.NOTICE && n >= 9) return { ...e, codigo: d.getUint8(7), dado: d.getUint8(8) };
    return null;
  }

  // ../js/relogio.js
  var DOIS32 = 4294967296;
  var mod = (x) => (x % DOIS32 + DOIS32) % DOIS32;
  var comSinal = (x) => {
    const m = mod(x);
    return m >= DOIS32 / 2 ? m - DOIS32 : m;
  };
  var DERIVA = 4e-5;
  var Relogio = class {
    constructor() {
      this.zerar();
    }
    zerar() {
      this.amostras = [];
    }
    // t0/t3: ms do jogo (envio e chegada). tRec/tEnv: µs do controle (recepção e resposta).
    amostra(t0, t3, tRec, tEnv) {
      const naPlaca = comSinal(tEnv - tRec) / 1e3;
      const bruto = t3 - t0 - naPlaca;
      if (bruto < -2 || bruto > 1e3) return null;
      const rtt = Math.max(bruto, 0.2);
      const d1 = mod(tRec - t0 * 1e3), d2 = mod(tEnv - t3 * 1e3);
      const desvio = mod(d2 + comSinal(d1 - d2) / 2);
      this.amostras.push({ desvio, rtt, em: t3 });
      if (this.amostras.length > 40) this.amostras.shift();
      return rtt;
    }
    get pronto() {
      return this.amostras.length > 0;
    }
    melhor(agora) {
      let m = null, c = Infinity;
      for (const a of this.amostras) {
        const custo = a.rtt / 2 + Math.max(0, agora - a.em) * DERIVA;
        if (custo < c) {
          c = custo;
          m = a;
        }
      }
      return m && { ...m, incerteza: c };
    }
    incerteza(agora) {
      var _a3, _b;
      return (_b = (_a3 = this.melhor(agora)) == null ? void 0 : _a3.incerteza) != null ? _b : null;
    }
    // horário do controle (µs) -> ms do jogo
    paraJogo(tLocal, agora) {
      const m = this.melhor(agora);
      if (!m) return agora;
      const idade = comSinal(agora * 1e3 + m.desvio - tLocal) / 1e3;
      return agora - idade;
    }
    // ms do jogo -> horário do controle (µs, 32 bits)
    paraControle(tJogo, agora) {
      const m = this.melhor(agora);
      if (!m) return 0;
      return Math.round(mod(tJogo * 1e3 + m.desvio)) % DOIS32 || 1;
    }
  };

  // ../js/controle.js
  var agoraMs = () => performance.now();
  var Controle = class {
    // aviso(tipo, dados): 'botao' | 'status' | 'aviso'
    constructor({ tipo, nome, enviar, agora = agoraMs, aviso = () => {
    } }) {
      Object.assign(this, { tipo, nome, agora, aviso });
      this.enviarBytes = enviar;
      this.relogio = new Relogio();
      this.status = null;
      this.info = null;
      this.conectado = false;
      this.ultimoSeq = null;
      this.token = 0;
      this.pendentes = /* @__PURE__ */ new Map();
      this.tempoSync = null;
    }
    enviar(bytes) {
      if (!this.conectado) return Promise.resolve(false);
      return Promise.resolve(this.enviarBytes(bytes)).then(() => true, () => false);
    }
    aoConectar() {
      this.conectado = true;
      this.relogio.zerar();
      this.pendentes.clear();
      if (this.ultimoSeq !== null) this.enviar(montar.reenviar(this.ultimoSeq));
      this.rajada();
      clearInterval(this.tempoSync);
      this.tempoSync = setInterval(() => this.sincronizar(), 5e3);
      this.aviso("status");
    }
    aoDesconectar() {
      this.conectado = false;
      clearInterval(this.tempoSync);
      this.aviso("status");
    }
    sincronizar() {
      const token = this.token = this.token + 1 & 65535;
      return this.enviar(() => {
        this.pendentes.set(token, this.agora());
        return montar.sync(token);
      });
    }
    async rajada(n = 8) {
      for (let i = 0; i < n && this.conectado; i++) {
        await this.sincronizar();
        await new Promise((r) => setTimeout(r, 35));
      }
    }
    receber(bytes) {
      var _a3;
      const chegou = this.agora();
      const e = lerEvento(bytes);
      if (!e) return;
      if (e.tipo === EV.SYNC_REPLY) {
        const t0 = this.pendentes.get(e.token);
        if (t0 !== void 0) {
          this.pendentes.delete(e.token);
          this.relogio.amostra(t0, chegou, e.tRecebido, e.t);
        }
        if (this.pendentes.size > 60) this.pendentes.clear();
        this.conferirSeq(e.seq);
        return;
      }
      if (e.tipo === EV.STATUS) {
        this.status = { mv: e.mv, pct: e.pct, fraca: e.fraca, critica: e.critica, rssi: e.rssi };
        this.conferirSeq(e.seq);
        this.aviso("status");
        return;
      }
      if (this.ultimoSeq !== null) {
        const passo = e.seq - this.ultimoSeq << 16 >> 16;
        if (passo <= 0 && passo > -200) return;
        if (passo > 1 && passo <= 16) {
          this.enviar(montar.reenviar(this.ultimoSeq));
          return;
        }
      }
      this.ultimoSeq = e.seq;
      if (e.tipo === EV.BUTTON) {
        this.aviso("botao", {
          botao: BOTOES[e.botao],
          apertou: e.apertou,
          mascara: e.mascara,
          t: Math.min(this.relogio.paraJogo(e.t, chegou), chegou),
          incerteza: (_a3 = this.relogio.incerteza(chegou)) != null ? _a3 : 50
        });
      } else this.aviso("aviso", { codigo: e.codigo, dado: e.dado, dormiu: e.codigo === AVISO.DORMIR });
    }
    // STATUS e SYNC_REPLY repetem o seq do último toque: diferença significa toque perdido
    conferirSeq(seq) {
      if (this.ultimoSeq === null) {
        this.ultimoSeq = seq;
        return;
      }
      const falta2 = seq - this.ultimoSeq << 16 >> 16;
      if (falta2 > 0 && falta2 <= 16) this.enviar(montar.reenviar(this.ultimoSeq));
      else if (falta2) this.ultimoSeq = seq;
    }
    armar(rodada, tJogo) {
      return this.enviar(() => montar.armar(rodada, this.relogio.paraControle(tJogo, this.agora())));
    }
    configurar({ suave, brilho, sono }) {
      if (suave !== void 0) this.enviar(montar.config(CFG.SUAVE, suave ? 1 : 0));
      if (brilho !== void 0) this.enviar(montar.config(CFG.BRILHO, brilho));
      if (sono !== void 0) this.enviar(montar.config(CFG.SONO, sono));
    }
    // o celular não manda INFO e tem todas as luzes na tela; bateria, só quem tem o divisor montado
    tem(recurso) {
      return this.info ? !!(this.info.recursos & recurso) : true;
    }
    get margem() {
      return this.relogio.incerteza(this.agora());
    }
    encerrar() {
      clearInterval(this.tempoSync);
      this.conectado = false;
    }
  };

  // ../js/sala.js
  var LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  var codigo = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => LETRAS[b % LETRAS.length]).join("");
  function carregarPeer() {
    if (globalThis.Peer) return Promise.resolve();
    return new Promise((ok, erro) => {
      const s = document.createElement("script");
      s.src = globalThis.MINIM_VENDOR ? globalThis.MINIM_VENDOR + "peerjs.tv.js" : new URL("../vendor/peerjs.min.js", location.href);
      s.onload = () => globalThis.Peer ? ok() : erro(new Error("O navegador não aceitou o módulo de conexão."));
      s.onerror = () => erro(new Error("Não foi possível carregar o módulo de conexão."));
      document.head.append(s);
    });
  }
  var Sala = class {
    constructor({ guardada, aoMudar, aoControle, aoApresentador, ocupado, aoNome }) {
      var _a3, _b;
      Object.assign(this, { aoMudar, aoControle, aoApresentador, ocupado, aoNome });
      this.codigo = (_a3 = guardada == null ? void 0 : guardada.codigo) != null ? _a3 : codigo(6);
      this.chave = (_b = guardada == null ? void 0 : guardada.chave) != null ? _b : codigo(10);
      this.estado = "fechada";
      this.erro = null;
      this.apresentadores = /* @__PURE__ */ new Set();
    }
    endereco(pagina, extra) {
      const u = new URL(pagina, location.href);
      u.search = "";
      u.hash = new URLSearchParams({ sala: this.codigo, ...extra });
      return u.href;
    }
    get linkAzul() {
      return this.endereco("controle.html", { time: "azul" });
    }
    get linkLaranja() {
      return this.endereco("controle.html", { time: "laranja" });
    }
    get linkApresentador() {
      return this.endereco("apresentador.html", { chave: this.chave });
    }
    async abrir() {
      if (["abrindo", "aberta"].includes(this.estado)) return;
      if (typeof RTCPeerConnection === "undefined") return this.mudar("erro", "Este navegador não consegue falar com os celulares (sem WebRTC).");
      this.mudar("abrindo");
      try {
        await carregarPeer();
      } catch (e) {
        return this.mudar("erro", e.message);
      }
      const p = this.peer = new Peer(PREFIXO_SALA + this.codigo, { ...PEER, debug: 0 });
      const limite = setTimeout(() => {
        if (this.peer === p && this.estado === "abrindo") {
          p.destroy();
          this.mudar("erro", "O servidor de pareamento não respondeu. Confira a internet da TV.");
        }
      }, 15e3);
      p.on("open", () => {
        clearTimeout(limite);
        this.mudar("aberta");
      });
      p.on("connection", (c) => this.receber(c));
      p.on("disconnected", () => {
        if (!p.destroyed) setTimeout(() => !p.destroyed && p.disconnected && p.reconnect(), 2e3);
      });
      p.on("error", (e) => {
        if (e.type === "peer-unavailable") return;
        const semRede = ["network", "server-error", "socket-error", "socket-closed"].includes(e.type);
        if (e.type === "unavailable-id") {
          p.destroy();
          this.estado = "fechada";
          setTimeout(() => this.abrir(), 4e3);
          return;
        }
        if (this.estado !== "aberta") {
          p.destroy();
          this.mudar("erro", semRede ? "Sem acesso à internet. O QR code precisa dela só para parear." : "Falha ao abrir a sala (".concat(e.type, ")."));
        }
      });
    }
    mudar(estado, erro = null) {
      this.estado = estado;
      this.erro = erro;
      this.aoMudar();
    }
    receber(conn) {
      var _a3;
      const m = (_a3 = conn.metadata) != null ? _a3 : {};
      conn.on("open", () => {
        if (m.papel === "apresentador") {
          if (m.chave !== this.chave) {
            conn.send({ tipo: "recusado" });
            return setTimeout(() => conn.close(), 300);
          }
          this.apresentadores.add(conn);
          conn.on("data", (d) => this.aoApresentador(d));
          conn.on("close", () => {
            this.apresentadores.delete(conn);
            this.aoMudar();
          });
          this.aoApresentador({ acao: "entrou" });
          this.aoMudar();
          return;
        }
        if (m.papel !== "controle" || !["azul", "laranja"].includes(m.time) || this.ocupado(m.time, m.aparelho)) {
          conn.send(new Uint8Array([0]).buffer);
          return setTimeout(() => conn.close(), 400);
        }
        const c = new Controle({
          tipo: "celular",
          nome: "Celular",
          enviar: async (b) => {
            const x = typeof b === "function" ? b() : b;
            conn.send(x.buffer.slice(x.byteOffset, x.byteOffset + x.byteLength));
          }
        });
        c.aparelho = m.aparelho;
        c.fechar = () => {
          c.encerrar();
          conn.close();
        };
        conn.on("data", (d) => {
          var _a4, _b;
          if (typeof d !== "string") return c.receber(d);
          try {
            (_b = this.aoNome) == null ? void 0 : _b.call(this, m.time, c, String((_a4 = JSON.parse(d).nome) != null ? _a4 : ""));
          } catch (e) {
          }
        });
        const fim = () => c.conectado && c.aoDesconectar();
        conn.on("close", fim);
        conn.on("error", fim);
        conn.on("iceStateChanged", (s) => {
          if (s === "disconnected" || s === "failed") fim();
          else if (s === "connected" && !c.conectado && conn.open) c.aoConectar();
        });
        this.aoControle(m.time, c);
        c.aoConectar();
      });
    }
    transmitir(estado) {
      for (const c of this.apresentadores) if (c.open) c.send(estado);
    }
  };

  // ../js/som.js
  var nota = (n) => 440 * 2 ** ((n - 69) / 12);
  var Som = class {
    constructor({ musica = 0.45, efeitos = 0.8 } = {}) {
      this.vol = { musica, efeitos };
      this.trilha = null;
      this.mudo = false;
    }
    iniciar(ctx) {
      var _a3;
      if (this.ctx) {
        if (this.ctx.state === "suspended") this.ctx.resume();
        return;
      }
      const C = (_a3 = globalThis.AudioContext) != null ? _a3 : globalThis.webkitAudioContext;
      if (!ctx && !C) return;
      this.ctx = ctx != null ? ctx : new C({ latencyHint: "interactive" });
      this.saida = this.ctx.createDynamicsCompressor();
      this.saida.threshold.value = -10;
      this.saida.ratio.value = 6;
      this.saida.connect(this.ctx.destination);
      this.bus = {};
      for (const k of ["musica", "efeitos"]) {
        this.bus[k] = this.ctx.createGain();
        this.bus[k].connect(this.saida);
      }
      this.abafa = this.ctx.createGain();
      this.abafa.connect(this.bus.musica);
      const n = this.ctx.sampleRate;
      this.branco = this.ctx.createBuffer(1, n, n);
      const d = this.branco.getChannelData(0);
      let s = 1234567;
      for (let i = 0; i < n; i++) {
        s = s * 16807 % 2147483647;
        d[i] = s / 10737418235e-1 - 1;
      }
      this.volumes();
    }
    volumes(v) {
      if (v) Object.assign(this.vol, v);
      if (!this.ctx) return;
      for (const k of ["musica", "efeitos"]) this.bus[k].gain.setTargetAtTime(this.mudo ? 0 : this.vol[k] ** 1.6 * (k === "efeitos" ? 3.2 : 2.6), this.ctx.currentTime, 0.03);
    }
    silenciar(m = !this.mudo) {
      this.mudo = m;
      this.volumes();
      return m;
    }
    tom(f, em, dur, { tipo = "sine", g = 0.2, ataque = 5e-3, ate, corte, saida } = {}) {
      const c = this.ctx, o = c.createOscillator(), a = c.createGain();
      o.type = tipo;
      o.frequency.setValueAtTime(f, em);
      if (ate) o.frequency.exponentialRampToValueAtTime(ate, em + dur);
      a.gain.setValueAtTime(1e-4, em);
      a.gain.linearRampToValueAtTime(g, em + ataque);
      a.gain.exponentialRampToValueAtTime(1e-4, em + dur);
      let fim = o;
      if (corte) {
        const q2 = c.createBiquadFilter();
        q2.type = "lowpass";
        q2.frequency.value = corte;
        o.connect(q2);
        fim = q2;
      }
      fim.connect(a);
      a.connect(saida != null ? saida : this.bus.efeitos);
      o.start(em);
      o.stop(em + dur + 0.02);
    }
    ruido(em, dur, { g = 0.2, tipo = "highpass", f = 6e3, ate, q: q2 = 0.7, saida } = {}) {
      const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain();
      s.buffer = this.branco;
      s.loop = true;
      b.type = tipo;
      b.Q.value = q2;
      b.frequency.setValueAtTime(f, em);
      if (ate) b.frequency.exponentialRampToValueAtTime(ate, em + dur);
      a.gain.setValueAtTime(g, em);
      a.gain.exponentialRampToValueAtTime(1e-4, em + dur);
      s.connect(b);
      b.connect(a);
      a.connect(saida != null ? saida : this.bus.efeitos);
      s.start(em, em * 7 % 0.9);
      s.stop(em + dur + 0.02);
    }
    impacto(t, g = 0.6) {
      this.tom(150, t, 0.35, { ate: 42, g });
      this.ruido(t, 0.06, { g: g * 0.35, tipo: "lowpass", f: 1800 });
    }
    tocar(nome, x) {
      var _a3;
      if (!this.ctx || this.ctx.state === "closed") return;
      const t = this.ctx.currentTime + 5e-3;
      const sino = (n, d, g = 0.16) => {
        this.tom(nota(n), t + d, 0.7, { g });
        this.tom(nota(n) * 2.01, t + d, 0.35, { g: g * 0.35 });
        this.tom(nota(n) * 3, t + d, 0.12, { g: g * 0.2 });
      };
      const sons = {
        // Azul: buzina grave e cheia
        "buzz-azul": () => {
          this.impacto(t);
          for (const n of [43, 50, 55]) this.tom(nota(n), t, 0.62, { tipo: "sawtooth", g: 0.17, corte: 1500 });
        },
        // Laranja: dois toques curtos e agudos
        "buzz-laranja": () => {
          this.impacto(t);
          for (const d of [0, 0.15]) for (const n of [64, 71, 76]) this.tom(nota(n), t + d, d ? 0.42 : 0.12, { tipo: "square", g: 0.085, corte: 3600 });
        },
        tique: () => {
          const k = x != null ? x : 0;
          this.tom(900 + 500 * k, t, 0.07, { tipo: "triangle", g: 0.4 + 0.25 * k, ataque: 2e-3 });
        },
        acerto: () => [72, 76, 79, 84].forEach((n, i) => sino(n, i * 0.085)),
        erro: () => {
          this.tom(nota(50), t, 0.24, { tipo: "sawtooth", g: 0.2, corte: 900 });
          this.tom(nota(45), t + 0.24, 0.55, { tipo: "sawtooth", g: 0.24, corte: 750, ate: nota(43) });
        },
        tempo: () => {
          for (const d of [0, 0.2, 0.4]) this.tom(nota(57), t + d, 0.15, { tipo: "square", g: 0.1, corte: 1300 });
        },
        roubo: () => {
          this.ruido(t, 0.42, { g: 0.16, tipo: "bandpass", f: 400, ate: 5200, q: 1.4 });
          [62, 65, 68, 74].forEach((n, i) => this.tom(nota(n), t + 0.12 + i * 0.075, 0.3, { tipo: "triangle", g: 0.22 }));
        },
        bonus: () => {
          [79, 83, 86, 91].forEach((n, i) => sino(n, i * 0.05, 0.1));
          this.tom(400, t, 0.3, { ate: 1600, g: 0.08, tipo: "triangle" });
        },
        pular: () => {
          this.ruido(t, 0.34, { g: 0.24, tipo: "bandpass", f: 4200, ate: 320, q: 1.1 });
          this.tom(nota(67), t + 0.1, 0.2, { ate: nota(55), g: 0.14, tipo: "triangle" });
        },
        negado: () => {
          this.tom(nota(46), t, 0.13, { tipo: "square", g: 0.2, corte: 900 });
        },
        queimada: () => {
          this.tom(nota(58), t, 0.3, { tipo: "sawtooth", ate: nota(51), g: 0.26, corte: 1300 });
        },
        ninguem: () => {
          [60, 63, 67].forEach((n) => this.tom(nota(n), t, 0.9, { tipo: "triangle", g: 0.1 }));
        },
        armou: () => {
          this.tom(nota(76), t, 0.16, { g: 0.16 });
          this.tom(nota(83), t + 0.07, 0.25, { g: 0.16 });
        },
        abre: () => {
          this.ruido(t, 0.25, { g: 0.09, tipo: "bandpass", f: 500, ate: 2400 });
          this.tom(nota(67), t + 0.08, 0.4, { g: 0.12, tipo: "triangle" });
        },
        confirma: () => {
          this.tom(nota(74), t, 0.09, { g: 0.16, tipo: "triangle" });
          this.tom(nota(81), t + 0.06, 0.16, { g: 0.14, tipo: "triangle" });
        },
        passo: () => this.tom(nota(72 + (x != null ? x : 0)), t, 0.06, { g: 0.12, tipo: "triangle" }),
        vitoria: () => {
          const b = 0.17;
          this.impacto(t, 0.5);
          [[60, 0], [60, 1], [60, 2], [67, 3], [65, 5], [67, 6], [72, 8]].forEach(([n, i]) => {
            for (const s of [0, 4, 7]) this.tom(nota(n + s), t + i * b, i === 8 ? 1.9 : 0.24, { tipo: "sawtooth", g: 0.075, corte: 2600 });
            this.tom(nota(n - 24), t + i * b, 0.3, { tipo: "triangle", g: 0.2 });
          });
          [84, 88, 91, 96].forEach((n, i) => sino(n, 8 * b + i * 0.1, 0.1));
          this.ruido(t + 8 * b, 1.4, { g: 0.1, f: 5e3 });
        }
      };
      (_a3 = sons[nome]) == null ? void 0 : _a3.call(sons);
    }
    // ---------- trilha: 'lobby', 'pergunta' ou null ----------
    musica(nome) {
      if (this.trilha === nome) return;
      this.trilha = nome;
      clearInterval(this.motorTrilha);
      if (!this.ctx) return;
      const g = this.abafa.gain, t = this.ctx.currentTime;
      g.cancelScheduledValues(t);
      if (!nome) {
        g.setTargetAtTime(0, t, 0.25);
        return;
      }
      g.setTargetAtTime(1, t, 0.15);
      this.passo = 0;
      this.prox = t + 0.08;
      this.motorTrilha = setInterval(() => this.agendar(), 40);
    }
    baixar(ms = 900, ate = 0.25) {
      if (!this.ctx || !this.trilha) return;
      const g = this.abafa.gain, t = this.ctx.currentTime;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(ate, t, 0.03);
      g.setTargetAtTime(1, t + ms / 1e3, 0.3);
    }
    agendar(limite = this.ctx.currentTime + 0.18) {
      if (this.prox < this.ctx.currentTime - 0.5) this.prox = this.ctx.currentTime + 0.05;
      while (this.prox < limite) {
        const d = this[this.trilha === "lobby" ? "lobby" : "suspense"](this.passo, this.prox);
        this.passo++;
        this.prox += d;
      }
    }
    lobby(i, t) {
      var _a3;
      const s = 60 / 104 / 4, saida = this.abafa, p = i % 16, comp = Math.floor(i / 16) % 8;
      const base = [45, 41, 48, 43, 45, 41, 50, 43][comp], ac = [[57, 60, 64, 67], [57, 60, 65, 69], [55, 60, 64, 67], [55, 59, 62, 67], [57, 60, 64, 67], [57, 60, 65, 69], [57, 62, 65, 69], [55, 59, 62, 65]][comp];
      if (p === 0 || p === 8 || p === 11) this.tom(110, t, 0.2, { ate: 45, g: 0.34, saida });
      if (p === 4 || p === 12) this.ruido(t, 0.12, { g: 0.09, tipo: "bandpass", f: 1900, saida });
      if (p % 2 === 0) this.ruido(t + (p % 4 === 2 ? s * 0.12 : 0), 0.035, { g: p % 4 === 2 ? 0.055 : 0.028, f: 8500, saida });
      if ([0, 3, 6, 10, 14].includes(p)) this.tom(nota(base + (p === 10 ? 12 : p === 14 ? 7 : 0)), t, s * 2.2, { tipo: "triangle", g: 0.25, saida });
      if ([2, 7, 10].includes(p)) ac.forEach((n) => this.tom(nota(n), t, 0.26, { tipo: "sawtooth", g: 0.03, corte: 1300, saida }));
      const mel = (_a3 = { 2: { 0: 76, 6: 79, 12: 76 }, 3: { 2: 74, 8: 71 }, 6: { 0: 77, 4: 76, 8: 74, 14: 72 }, 7: { 4: 71 } }[comp]) == null ? void 0 : _a3[p];
      if (mel) this.tom(nota(mel), t, 0.5, { g: 0.07, saida });
      return s;
    }
    suspense(i, t) {
      const s = 60 / 112 / 4, saida = this.abafa, p = i % 16, comp = Math.floor(i / 16) % 4;
      if (p % 4 === 0) this.tom(nota(38 + [0, 0, 1, -2][comp]), t, s * 3, { tipo: "triangle", g: 0.24, saida });
      if (p === 0) this.tom(95, t, 0.24, { ate: 40, g: 0.3, saida });
      const o = [74, null, 77, null, 81, null, 77, 76, 74, null, 77, null, 82, null, 81, null][p];
      if (o) this.tom(nota(o - 12), t, 0.13, { g: 0.09, tipo: "triangle", saida });
      if (p % 2) this.ruido(t, 0.02, { g: 0.026, f: 9e3, saida });
      return s;
    }
  };

  // ../js/telas.js
  var $ = (s, r = document) => r.querySelector(s);
  var esc = (s) => String(s != null ? s : "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var numero = (n) => n < 0 ? "−".concat(Math.abs(n)) : String(n);
  var CONSOLE = '<div class="console" aria-hidden="true"><i class="bz" data-b="buzzer"></i>' + ["A", "B", "C", "D"].map((x) => '<i data-b="'.concat(x, '"><span>').concat(x, "</span></i>")).join("") + '<i class="r" data-b="-"><span>−</span></i><i class="r" data-b="+"><span>+</span></i></div>';

  // app.js
  var mem = { ler(k, p) {
    var _a3;
    try {
      return (_a3 = JSON.parse(localStorage.getItem("mq." + k))) != null ? _a3 : p;
    } catch (e) {
      return p;
    }
  }, por(k, v) {
    try {
      v === null ? localStorage.removeItem("mq." + k) : localStorage.setItem("mq." + k, JSON.stringify(v));
    } catch (e) {
    }
  } };
  var aj = { efeitos: 0.8, suave: false, contraste: false, ...mem.ler("ajustes", {}) };
  document.documentElement.classList.toggle("contraste", aj.contraste);
  $("#palco").classList.toggle("suave", aj.suave);
  var daTv = { azul: "Azul", laranja: "Laranja", ...mem.ler("nomes", {}) };
  var quem = mem.ler("musica.quem", {});
  var nomes = {};
  var nomear = (t) => {
    var _a3;
    nomes[t] = ((_a3 = quem[t]) == null ? void 0 : _a3.nome) && !quem[t].tv ? quem[t].nome : daTv[t];
  };
  TIMES.forEach(nomear);
  var som = new Som({ musica: 0.3, efeitos: aj.efeitos });
  var palco = $("#palco");
  var tela = $("#tela");
  var avisar = (t, ms = 3500) => {
    const d = document.createElement("div");
    d.textContent = t;
    $("#avisos").append(d);
    setTimeout(() => d.remove(), ms);
  };
  var salvo = mem.ler("musica.partida", null);
  var motor = new Motor({ nomes, estado: salvo });
  motor.e.nomes = nomes;
  var luz = (t, ...p) => p.forEach((x) => entradas.enviar(t, x));
  var entradas = new Entradas({
    aoToque(ev) {
      var _a3;
      if (motor.e.fase === "lobby") {
        (_a3 = $(".porta.".concat(ev.time))) == null ? void 0 : _a3.classList.toggle("on", ev.apertou);
        if (ev.apertou && ev.botao === "buzzer") som.tocar("buzz-".concat(ev.time));
      } else motor.entrada(ev);
    },
    aoMudar: () => agendar(),
    aoCair: (t) => avisar("O celular do ".concat(nomes[t], " caiu. Reconectando sozinho…"), 5e3),
    aoVoltar: (t) => {
      avisar("".concat(nomes[t], " conectado."));
      luzes(t);
    }
  });
  var sala = new Sala({
    guardada: mem.ler("musica.sala", null),
    ocupado: (t, a) => {
      const c = entradas.lugar[t];
      return !!c && c.conectado && c.aparelho !== a;
    },
    aoControle(t, c) {
      entradas.ocupar(t, c);
      setTimeout(() => entradas.aoVoltar(t, c), 80);
    },
    aoNome(t, c, bruto) {
      var _a3;
      const nome = bruto.replace(/\s+/g, " ").trim().slice(0, 16), ap = c.aparelho;
      if (entradas.lugar[t] !== c || ((_a3 = quem[t]) == null ? void 0 : _a3.ap) === ap && quem[t].nome === nome) return;
      quem[t] = { ap, nome };
      mem.por("musica.quem", quem);
      nomear(t);
      desenhar();
      transmitir();
    },
    aoApresentador: comando,
    aoMudar: () => agendar()
  });
  mem.por("musica.sala", { codigo: sala.codigo, chave: sala.chave });
  var link = { azul: sala.endereco("../controle.html", { time: "azul", nome: 1 }), laranja: sala.endereco("../controle.html", { time: "laranja", nome: 1 }), mesa: sala.endereco("mesa.html", { chave: sala.chave }) };
  var canal = globalThis.BroadcastChannel ? new BroadcastChannel("mq.musica") : { postMessage() {
  } };
  canal.onmessage = ({ data }) => {
    if ((data == null ? void 0 : data.mesa) && data.chave === sala.chave) comando(data.mesa);
  };
  function comando(d) {
    if (!d || typeof d !== "object") return;
    switch (d.acao) {
      case "comecar":
        motor.comecar(Math.min(50, Math.max(1, Number(d.total) || 10)));
        break;
      case "tocando":
        motor.tocando(ajudaLimpa(d.ajuda));
        break;
      case "parou":
        motor.parou();
        break;
      case "certa":
        motor.julgar(true, limpa(d.musica));
        break;
      case "errada":
        motor.julgar(false, limpa(d.musica));
        break;
      case "revelar":
        motor.revelar(limpa(d.musica));
        break;
      case "proxima":
        if (motor.e.fase === "revelacao") motor.proxima();
        break;
      case "trocar":
        motor.trocar();
        break;
      case "ajustar":
        if (TIMES.includes(d.time) && Number.isFinite(d.delta)) motor.ajustar(d.time, Math.trunc(d.delta));
        break;
      case "encerrar":
        motor.terminar();
        break;
      case "lobby":
        motor.lobby();
        break;
    }
    transmitir();
  }
  var ajudaLimpa = (a) => Array.isArray(a == null ? void 0 : a.lista) && a.lista.length === 4 && [0, 1, 2, 3].includes(a.correta) ? { lista: a.lista.map(limpa), correta: a.correta, atraso: Math.max(0, Number(a.atraso) || 0) } : null;
  var limpa = (m) => {
    var _a3, _b;
    return { t: String((_a3 = m == null ? void 0 : m.t) != null ? _a3 : "Música").slice(0, 120), a: String((_b = m == null ? void 0 : m.a) != null ? _b : "").slice(0, 80) };
  };
  function transmitir() {
    const { fase, numero: n, total, placar, vez, fora, retomar, valor, replay, abertas, correta } = motor.e;
    const msg = { tipo: "estado", nomes, times: Object.fromEntries(TIMES.map((t) => {
      var _a3;
      return [t, !!((_a3 = entradas.lugar[t]) == null ? void 0 : _a3.conectado)];
    })), jogo: { fase, numero: n, total, placar, vez, fora, retomar, valor, replay, letra: abertas ? "ABCD"[correta] : "", tempo: fase === "resposta" && !motor.e.timer } };
    sala.transmitir(msg);
    canal.postMessage({ tv: msg });
  }
  function luzes(so) {
    const e = motor.e;
    for (const t of so ? [so] : TIMES) {
      const fx = e.fase === "tocando" ? e.fora.includes(t) ? FX.APAGADA : FX.RESPIRA : e.fase === "resposta" ? t === e.vez ? FX.CHEIA : FX.APAGADA : e.fase === "fim" && t === e.campeao ? FX.VITORIA : FX.LOBBY;
      luz(t, montar.fx(fx), montar.teclas(e.fase === "resposta" && e.abertas && t === e.vez ? 15 & ~e.eliminadas.reduce((m, i) => m | 1 << i, 0) : 0));
    }
  }
  motor.ouvir((tipo, d, e) => {
    if (tipo === "fase") {
      if (d.fase === "tocando") codigos = false;
      luzes();
      if (d.fase === "espera" && !e.retomar) som.tocar("abre");
      if (d.fase === "revelacao" && e.resultado) luz(e.resultado.time, montar.fx(FX.ACERTO, { duracao: 2700 }));
    }
    if (tipo === "buzz") som.tocar("buzz-".concat(d.time));
    if (tipo === "opcoes") som.tocar("confirma");
    if (tipo === "erro") {
      som.tocar("erro");
      luz(d.time, montar.fx(FX.ERRO, { duracao: 900 }));
    }
    if (tipo === "tempo") som.tocar("tempo");
    if (tipo === "revelar") som.tocar(d.resultado ? "acerto" : "ninguem");
    if (tipo === "vitoria") som.tocar("vitoria");
    mem.por("musica.partida", ["lobby", "fim"].includes(e.fase) ? null : e);
    desenhar();
    transmitir();
  });
  var codigos = false;
  var faltaMesa = () => sala.apresentadores.size === 0;
  var falta = () => faltaMesa() || TIMES.some((t) => {
    var _a3;
    return !((_a3 = entradas.lugar[t]) == null ? void 0 : _a3.conectado);
  });
  setInterval(() => {
    faltou = motor.e.fase !== "lobby" && motor.e.fase !== "fim" && faltaMesa() ? faltou + 1 : 0;
    if (faltou === 8) {
      codigos = true;
      desenhar();
    }
  }, 1e3);
  var faltou = 0;
  var marcado = 0;
  var agendar = () => {
    if (!marcado) marcado = requestAnimationFrame(() => {
      marcado = 0;
      if (codigos && !falta()) codigos = false;
      if (motor.e.fase !== "fim") desenhar();
      transmitir();
    });
  };
  var qr = (u) => {
    const q2 = qrcode(0, "M");
    q2.addData(u);
    q2.make();
    return '<div class="qr">'.concat(q2.createSvgTag({ cellSize: 4, margin: 0, scalable: true }), "</div>");
  };
  var frase = (t, n) => {
    const m = Math.max(t.length / 2.2, ...t.split(/\s+/).map((x) => x.length));
    return '<div class="frase" style="--tam:'.concat(n != null ? n : m <= 8 ? 10 : m <= 12 ? 8 : m <= 18 ? 6.2 : 4.6, '">').concat(esc(t), "</div>");
  };
  function desenhar() {
    var _a3, _b, _c, _d, _e;
    const e = motor.e;
    palco.dataset.tinta = codigos ? "nenhuma" : e.fase === "resposta" ? e.vez : e.fase === "fim" ? (_a3 = e.campeao) != null ? _a3 : "nenhuma" : "nenhuma";
    if (e.fase === "lobby" || codigos) {
      if (tela.contains(document.activeElement) && document.activeElement.dataset.nome) return;
      const aberta = sala.estado === "aberta", corpo = (ok, u) => ok ? "<strong>Conectado</strong>" : aberta ? qr(u) : "<strong>".concat(sala.estado === "erro" ? "Sem conexão" : "Abrindo…", "</strong>");
      const mesa = sala.apresentadores.size > 0;
      tela.innerHTML = '<section class="folha"><header><h1>Qual é a música?</h1><div style="display:flex;gap:.6em">'.concat(codigos ? '<button class="bt" data-a="lobby">Nova partida</button><button class="bt" data-a="voltar">Voltar à partida</button>' : '<a class="bt" href="../" style="text-decoration:none;color:inherit">Voltar ao Quiz</a>', '<button class="bt cheio" data-a="som">').concat(som.ctx ? "Tela cheia" : "Ligar som e tela cheia", '</button></div></header>\n      <div class="portas">').concat(TIMES.map((t) => {
        var _a4;
        const ok = (_a4 = entradas.lugar[t]) == null ? void 0 : _a4.conectado;
        return '<div class="porta '.concat(t, '"><input data-nome="').concat(t, '" ').concat(nomes[t].length > 11 ? 'style="font-size:1.5em"' : "", ' aria-label="Nome do time" maxlength="16" value="').concat(esc(nomes[t]), '"><div class="casa">').concat(corpo(ok, link[t]), "</div><p>").concat(ok ? "Aperte o buzzer para testar." : "Leia com o celular e escreva seu nome.", "</p></div>");
      }).join(""), '\n      <div class="porta"><h2>Apresentador</h2><div class="casa">').concat(corpo(mesa, link.mesa), "</div><p>").concat(mesa ? "Escolha as músicas e comece pelo celular." : "Este celular toca o vídeo e vê a resposta.", '</p></div></div>\n      <footer><p class="quieto">').concat(sala.estado === "erro" ? "".concat(esc(sala.erro), " (").concat(navegador, ")") : "Ligue o celular do apresentador a uma caixa de som. Todos no mesmo Wi-Fi.", "</p>").concat(sala.estado === "erro" ? '<button class="bt cheio" data-a="abrir">Tentar de novo</button>' : "", "</footer></section>");
      return;
    }
    if (e.fase === "fim") {
      tela.innerHTML = '<section class="fim"><h1 style="--tam:'.concat((e.campeao ? nomes[e.campeao] : "Empate").length > 9 ? 10 : 16, '">').concat(e.campeao ? "<small>Vitória de</small>" : "").concat(esc(e.campeao ? nomes[e.campeao] : "Empate"), '</h1><div class="quadro">').concat(TIMES.map((t) => '<div><span class="t"><i class="bola '.concat(t, '"></i>').concat(esc(nomes[t]), "</span><strong>").concat(numero(e.placar[t]), '</strong><dl><div style="grid-column:1/-1"><dt>Músicas certas</dt><dd>').concat(e.acertos[t], "</dd></div></dl></div>")).join(""), '</div><div class="bts"><button class="bt" data-a="lobby">Jogar de novo</button></div></section>');
      return;
    }
    const n = (t) => nomes[t], livre = TIMES.find((t) => !e.fora.includes(t)), r = e.resultado;
    const rp = e.replay && e.vez ? e.replay.juntos ? "Praticamente juntos!" : "".concat(e.replay.ms, " ms mais rápido!") : "";
    const [a, b] = {
      espera: e.fora.length ? ["".concat(n(livre), ", ainda dá!"), "A música vai continuar"] : ["Preparem-se", "O buzzer vale quando a música tocar"],
      tocando: ["Qual é a música?", e.fora.length ? "Só ".concat(n(livre), " pode apertar") : "Aperte o buzzer quando souber"],
      arbitrando: ["Qual é a música?", ""],
      resposta: [n(e.vez), "".concat(!e.timer ? "Tempo!" : e.abertas ? "Aperte A, B, C ou D." : "Responda em voz alta.", " ").concat(rp)],
      revelacao: [(_c = (_b = e.musica) == null ? void 0 : _b.t) != null ? _c : "", (_e = (_d = e.musica) == null ? void 0 : _d.a) != null ? _e : ""]
    }[e.fase];
    const tam = e.abertas ? Math.max(...e.opcoes.map((o) => o.t.length)) : 0;
    const alts = e.abertas ? '<div class="alts" style="--tam:'.concat(tam <= 26 ? 2.8 : tam <= 40 ? 2.3 : 1.8, '">').concat(e.opcoes.map((o, i) => '<div class="alt '.concat(e.eliminadas.includes(i) ? "fora" : "", " ").concat(e.fase === "revelacao" && i === e.correta ? "certa" : "", '"><b>').concat("ABCD"[i], "</b><span>").concat(esc(o.t), "<small>").concat(esc(o.a), "</small></span></div>")).join(""), "</div>") : "";
    tela.innerHTML = '<section class="jogo m '.concat(e.abertas ? "com" : "", '" data-fase="').concat(e.fase, '"><div class="topo">').concat(TIMES.map((t, i) => (i ? '<div class="meio"><b>'.concat(e.numero > e.total ? "Desempate" : "Música ".concat(e.numero, " de ").concat(e.total), "</b>").concat(falta() ? '<button class="bt" data-a="codigos">QR codes</button>' : "", "</div>") : "") + '<div class="placar '.concat(t, '"><span class="nome">').concat(esc(n(t)), '</span><span class="pontos">').concat(numero(e.placar[t]), '</span><span class="usos">').concat(e.fora.includes(t) ? "errou esta" : "".concat(e.acertos[t], " ").concat(e.acertos[t] === 1 ? "certa" : "certas"), "</span></div>")).join(""), '</div>\n    <div class="centro"><div class="fala">').concat(e.fase === "revelacao" ? '<div class="ganho">'.concat(r ? '<i class="bola '.concat(r.time, '"></i>+').concat(r.ganho, " ").concat(esc(n(r.time))) : "Ninguém acertou", "</div>") : "").concat(frase(a), '<div class="sub">').concat(esc(b), '</div></div>\n    <div class="relogio"><svg viewBox="0 0 100 100"><circle class="cup" cx="50" cy="50" r="39"/><circle class="fundo" cx="50" cy="50" r="46.5"/><circle class="arco" cx="50" cy="50" r="46.5" pathLength="100" stroke-dasharray="0 200"/></svg><output></output></div></div>').concat(alts, "</section>");
    pintar();
  }
  function pintar() {
    var _a3, _b;
    const e = motor.e, o = $(".relogio output");
    if (!o) return;
    const v = e.fase === "resposta" || e.fase === "revelacao" ? (_b = (_a3 = e.resultado) == null ? void 0 : _a3.ganho) != null ? _b : e.valor : motor.valorAgora();
    let x = (motor.valorAgora() - 100) / 200, txt = String(v);
    if (e.fase === "resposta") x = e.timer ? Math.max(0, (e.timer.fim - performance.now()) / 1e4) : 0;
    if (e.fase === "revelacao") {
      x = 1;
      if (!e.resultado) txt = "×";
    }
    if (o.textContent !== txt) o.textContent = txt;
    const arco = $(".relogio .arco");
    arco.setAttribute("stroke-dasharray", "".concat((x * 100).toFixed(1), " 200"));
    arco.style.visibility = x < 5e-3 ? "hidden" : "";
  }
  setInterval(() => motor.tick(), 20);
  (function q() {
    pintar();
    requestAnimationFrame(q);
  })();
  setInterval(transmitir, 2e3);
  setInterval(() => sala.estado === "erro" && typeof RTCPeerConnection !== "undefined" && sala.abrir(), 12e3);
  var _a2;
  var navegador = ((_a2 = navigator.userAgent.match(/(Chrome|Firefox|Version)\/\d+/)) != null ? _a2 : ["navegador desconhecido"])[0].replace("/", " ");
  document.addEventListener("click", (ev) => {
    var _a3, _b, _c;
    som.iniciar();
    const a = (_a3 = ev.target.closest("[data-a]")) == null ? void 0 : _a3.dataset.a;
    if (a === "som") {
      document.fullscreenElement ? document.exitFullscreen() : (_c = (_b = document.documentElement).requestFullscreen) == null ? void 0 : _c.call(_b).catch(() => {
      });
      som.tocar("confirma");
      desenhar();
    }
    if (a === "abrir") sala.abrir();
    if (a === "lobby") {
      codigos = false;
      motor.lobby();
    }
    if (a === "codigos" || a === "voltar") {
      codigos = a === "codigos";
      faltou = 9;
      desenhar();
    }
  });
  document.addEventListener("input", (ev) => {
    const t = ev.target.dataset.nome;
    if (t) {
      daTv[t] = ev.target.value.trim() || (t === "azul" ? "Azul" : "Laranja");
      mem.por("nomes", daTv);
      if (quem[t]) {
        quem[t].tv = true;
        mem.por("musica.quem", quem);
      }
      nomear(t);
      transmitir();
    }
  });
  for (const [tipo, ap] of [["keydown", true], ["keyup", false]]) document.addEventListener(tipo, (ev) => {
    var _a3, _b, _c, _d;
    if (ev.repeat || ev.ctrlKey || ev.metaKey || ((_b = (_a3 = ev.target).closest) == null ? void 0 : _b.call(_a3, "input"))) return;
    if (ap) som.iniciar();
    if (ap && ev.code === "KeyF") (_d = (_c = document.documentElement).requestFullscreen) == null ? void 0 : _d.call(_c).catch(() => {
    });
    const k = TECLADO[ev.code];
    if (k) entradas.toque({ time: k[0], botao: k[1], apertou: ap, t: ev.timeStamp });
  });
  var acesa = () => {
    var _a3;
    return (_a3 = navigator.wakeLock) == null ? void 0 : _a3.request("screen").catch(() => {
    });
  };
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && acesa());
  acesa();
  desenhar();
  sala.abrir();
  globalThis.musica = { motor, sala, entradas, link };
})();
