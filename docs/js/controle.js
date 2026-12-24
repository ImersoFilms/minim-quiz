// Um controle qualquer (físico ou celular). Recebe um transporte que só leva e traz bytes.
import { montar, lerEvento, EV, BOTOES, AVISO, CFG } from './protocolo.js';
import { Relogio } from './relogio.js';

const agoraMs = () => performance.now();

export class Controle {
  // aviso(tipo, dados): 'botao' | 'status' | 'aviso'
  constructor({ tipo, nome, enviar, agora = agoraMs, aviso = () => {} }) {
    Object.assign(this, { tipo, nome, agora, aviso });
    this.enviarBytes = enviar;           // (bytes | () => bytes) => Promise
    this.relogio = new Relogio();
    this.status = null;
    this.info = null;
    this.conectado = false;
    this.ultimoSeq = null;
    this.token = 0;
    this.pendentes = new Map();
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
    this.tempoSync = setInterval(() => this.sincronizar(), 5000);
    this.aviso('status');
  }
  aoDesconectar() {
    this.conectado = false;
    clearInterval(this.tempoSync);
    this.aviso('status');
  }

  sincronizar() {
    const token = (this.token = (this.token + 1) & 0xffff);
    // o pacote é montado na hora de sair, para a fila de envio não contaminar a medida
    return this.enviar(() => { this.pendentes.set(token, this.agora()); return montar.sync(token); });
  }
  async rajada(n = 8) {
    for (let i = 0; i < n && this.conectado; i++) {
      await this.sincronizar();
      await new Promise(r => setTimeout(r, 35));
    }
  }

  receber(bytes) {
    const chegou = this.agora();
    const e = lerEvento(bytes);
    if (!e) return;
    if (e.tipo === EV.SYNC_REPLY) {
      const t0 = this.pendentes.get(e.token);
      if (t0 !== undefined) {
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
      this.aviso('status');
      return;
    }
    // BUTTON e NOTICE avançam o seq: repetido é descartado, salto pede reenvio
    if (this.ultimoSeq !== null) {
      const passo = ((e.seq - this.ultimoSeq) << 16) >> 16;
      if (passo <= 0 && passo > -200) return;
      // faltou um: pede a sequência desde o último, que já traz este de novo
      if (passo > 1 && passo <= 16) { this.enviar(montar.reenviar(this.ultimoSeq)); return; }
    }
    this.ultimoSeq = e.seq;
    if (e.tipo === EV.BUTTON) {
      this.aviso('botao', {
        botao: BOTOES[e.botao], apertou: e.apertou, mascara: e.mascara,
        t: Math.min(this.relogio.paraJogo(e.t, chegou), chegou),
        incerteza: this.relogio.incerteza(chegou) ?? 50,
      });
    } else this.aviso('aviso', { codigo: e.codigo, dado: e.dado, dormiu: e.codigo === AVISO.DORMIR });
  }
  // STATUS e SYNC_REPLY repetem o seq do último toque: diferença significa toque perdido
  conferirSeq(seq) {
    if (this.ultimoSeq === null) { this.ultimoSeq = seq; return; }
    const falta = ((seq - this.ultimoSeq) << 16) >> 16;
    if (falta > 0 && falta <= 16) this.enviar(montar.reenviar(this.ultimoSeq));
    else if (falta) this.ultimoSeq = seq;         // a placa reiniciou
  }

  armar(rodada, tJogo) { return this.enviar(() => montar.armar(rodada, this.relogio.paraControle(tJogo, this.agora()))); }
  configurar({ suave, brilho, sono }) {
    if (suave !== undefined) this.enviar(montar.config(CFG.SUAVE, suave ? 1 : 0));
    if (brilho !== undefined) this.enviar(montar.config(CFG.BRILHO, brilho));
    if (sono !== undefined) this.enviar(montar.config(CFG.SONO, sono));
  }
  // o celular não manda INFO e tem todas as luzes na tela; bateria, só quem tem o divisor montado
  tem(recurso) { return this.info ? !!(this.info.recursos & recurso) : true; }
  get margem() { return this.relogio.incerteza(this.agora()); }
  encerrar() { clearInterval(this.tempoSync); this.conectado = false; }
}
