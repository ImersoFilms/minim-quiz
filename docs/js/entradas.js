// Junta controles físicos, celulares, teclado e controles na tela em dois lugares: Azul e Laranja.
import { TIMES, outro } from './motor.js';

export class Entradas {
  constructor({ aoToque, aoMudar, aoCair, aoVoltar }) {
    Object.assign(this, { aoToque, aoMudar, aoCair, aoVoltar });
    this.lugar = { azul: null, laranja: null };
    this.apertados = { azul: new Set(), laranja: new Set() };
  }
  timeDe(c) { return TIMES.find(t => this.lugar[t] === c) ?? null; }
  ocupar(time, controle) {
    const antigo = this.lugar[time];
    if (antigo && antigo !== controle) antigo.fechar?.();
    this.lugar[time] = controle;
    controle.aviso = (tipo, d) => this.avisar(controle, tipo, d);
    this.aoMudar();
  }
  liberar(time) { const c = this.lugar[time]; this.lugar[time] = null; c?.fechar?.(); this.apertados[time].clear(); this.aoMudar(); }
  trocar() { const { azul, laranja } = this.lugar; this.lugar = { azul: laranja, laranja: azul }; this.aoMudar(); }
  livre(preferido) { return !this.lugar[preferido] ? preferido : !this.lugar[outro(preferido)] ? outro(preferido) : preferido; }

  avisar(c, tipo, d) {
    const time = this.timeDe(c);
    if (!time) return;
    if (tipo === 'botao') return this.toque({ time, ...d });
    if (tipo === 'status') {
      if (c.estava !== undefined && c.estava !== c.conectado) (c.conectado ? this.aoVoltar : this.aoCair)(time, c);
      c.estava = c.conectado;
    }
    this.aoMudar();
  }
  toque(ev) {
    const s = this.apertados[ev.time];
    ev.apertou ? s.add(ev.botao) : s.delete(ev.botao);
    this.aoToque({ incerteza: 5, ...ev });
  }
  enviar(time, bytes) { this.lugar[time]?.enviar(bytes); }
  armar(time, rodada, em) { this.lugar[time]?.armar(rodada, em); }
  rajada() { TIMES.forEach(t => this.lugar[t]?.conectado && this.lugar[t].rajada()); }
  configurar(c) { TIMES.forEach(t => this.lugar[t]?.conectado && this.lugar[t].configurar(c)); }
  get janela() { return TIMES.some(t => this.lugar[t]?.tipo === 'celular') ? 150 : 60; }
}
