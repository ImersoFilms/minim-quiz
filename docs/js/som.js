// Todo o áudio é sintetizado na hora: nenhum arquivo, nenhuma música de terceiros.
const nota = (n) => 440 * 2 ** ((n - 69) / 12);

export class Som {
  constructor({ musica = 0.45, efeitos = 0.8 } = {}) { this.vol = { musica, efeitos }; this.trilha = null; this.mudo = false; }
  iniciar(ctx) {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!ctx && !C) return;
    this.ctx = ctx ?? new C({ latencyHint: 'interactive' });
    this.saida = this.ctx.createDynamicsCompressor();
    this.saida.threshold.value = -10; this.saida.ratio.value = 6;
    this.saida.connect(this.ctx.destination);
    this.bus = {};
    for (const k of ['musica', 'efeitos']) { this.bus[k] = this.ctx.createGain(); this.bus[k].connect(this.saida); }
    this.abafa = this.ctx.createGain(); this.abafa.connect(this.bus.musica);
    const n = this.ctx.sampleRate; this.branco = this.ctx.createBuffer(1, n, n);
    const d = this.branco.getChannelData(0); let s = 1234567;
    for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 1073741823.5) - 1; }
    this.volumes();
  }
  volumes(v) {
    if (v) Object.assign(this.vol, v);
    if (!this.ctx) return;
    for (const k of ['musica', 'efeitos']) this.bus[k].gain.setTargetAtTime(this.mudo ? 0 : this.vol[k] ** 1.6 * (k === 'efeitos' ? 3.2 : 2.6), this.ctx.currentTime, 0.03);
  }
  silenciar(m = !this.mudo) { this.mudo = m; this.volumes(); return m; }

  tom(f, em, dur, { tipo = 'sine', g = 0.2, ataque = 0.005, ate, corte, saida } = {}) {
    const c = this.ctx, o = c.createOscillator(), a = c.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, em);
    if (ate) o.frequency.exponentialRampToValueAtTime(ate, em + dur);
    a.gain.setValueAtTime(0.0001, em); a.gain.linearRampToValueAtTime(g, em + ataque); a.gain.exponentialRampToValueAtTime(0.0001, em + dur);
    let fim = o;
    if (corte) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = corte; o.connect(q); fim = q; }
    fim.connect(a); a.connect(saida ?? this.bus.efeitos); o.start(em); o.stop(em + dur + 0.02);
  }
  ruido(em, dur, { g = 0.2, tipo = 'highpass', f = 6000, ate, q = 0.7, saida } = {}) {
    const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain();
    s.buffer = this.branco; s.loop = true; b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f, em);
    if (ate) b.frequency.exponentialRampToValueAtTime(ate, em + dur);
    a.gain.setValueAtTime(g, em); a.gain.exponentialRampToValueAtTime(0.0001, em + dur);
    s.connect(b); b.connect(a); a.connect(saida ?? this.bus.efeitos); s.start(em, (em * 7) % 0.9); s.stop(em + dur + 0.02);
  }
  impacto(t, g = 0.6) { this.tom(150, t, 0.35, { ate: 42, g }); this.ruido(t, 0.06, { g: g * 0.35, tipo: 'lowpass', f: 1800 }); }

  tocar(nome, x) {
    if (!this.ctx || this.ctx.state === 'closed') return;
    const t = this.ctx.currentTime + 0.005;
    const sino = (n, d, g = 0.16) => { this.tom(nota(n), t + d, 0.7, { g }); this.tom(nota(n) * 2.01, t + d, 0.35, { g: g * 0.35 }); this.tom(nota(n) * 3.0, t + d, 0.12, { g: g * 0.2 }); };
    const sons = {
      // Azul: buzina grave e cheia
      'buzz-azul': () => { this.impacto(t); for (const n of [43, 50, 55]) this.tom(nota(n), t, 0.62, { tipo: 'sawtooth', g: 0.17, corte: 1500 }); },
      // Laranja: dois toques curtos e agudos
      'buzz-laranja': () => { this.impacto(t); for (const d of [0, 0.15]) for (const n of [64, 71, 76]) this.tom(nota(n), t + d, d ? 0.42 : 0.12, { tipo: 'square', g: 0.085, corte: 3600 }); },
      tique: () => { const k = x ?? 0; this.tom(900 + 500 * k, t, 0.07, { tipo: 'triangle', g: 0.4 + 0.25 * k, ataque: 0.002 }); },
      acerto: () => [72, 76, 79, 84].forEach((n, i) => sino(n, i * 0.085)),
      erro: () => { this.tom(nota(50), t, 0.24, { tipo: 'sawtooth', g: 0.2, corte: 900 }); this.tom(nota(45), t + 0.24, 0.55, { tipo: 'sawtooth', g: 0.24, corte: 750, ate: nota(43) }); },
      tempo: () => { for (const d of [0, 0.2, 0.4]) this.tom(nota(57), t + d, 0.15, { tipo: 'square', g: 0.1, corte: 1300 }); },
      roubo: () => { this.ruido(t, 0.42, { g: 0.16, tipo: 'bandpass', f: 400, ate: 5200, q: 1.4 }); [62, 65, 68, 74].forEach((n, i) => this.tom(nota(n), t + 0.12 + i * 0.075, 0.3, { tipo: 'triangle', g: 0.22 })); },
      bonus: () => { [79, 83, 86, 91].forEach((n, i) => sino(n, i * 0.05, 0.1)); this.tom(400, t, 0.3, { ate: 1600, g: 0.08, tipo: 'triangle' }); },
      pular: () => { this.ruido(t, 0.34, { g: 0.24, tipo: 'bandpass', f: 4200, ate: 320, q: 1.1 }); this.tom(nota(67), t + 0.1, 0.2, { ate: nota(55), g: 0.14, tipo: 'triangle' }); },
      negado: () => { this.tom(nota(46), t, 0.13, { tipo: 'square', g: 0.2, corte: 900 }); },
      queimada: () => { this.tom(nota(58), t, 0.3, { tipo: 'sawtooth', ate: nota(51), g: 0.26, corte: 1300 }); },
      ninguem: () => { [60, 63, 67].forEach(n => this.tom(nota(n), t, 0.9, { tipo: 'triangle', g: 0.1 })); },
      armou: () => { this.tom(nota(76), t, 0.16, { g: 0.16 }); this.tom(nota(83), t + 0.07, 0.25, { g: 0.16 }); },
      abre: () => { this.ruido(t, 0.25, { g: 0.09, tipo: 'bandpass', f: 500, ate: 2400 }); this.tom(nota(67), t + 0.08, 0.4, { g: 0.12, tipo: 'triangle' }); },
      confirma: () => { this.tom(nota(74), t, 0.09, { g: 0.16, tipo: 'triangle' }); this.tom(nota(81), t + 0.06, 0.16, { g: 0.14, tipo: 'triangle' }); },
      passo: () => this.tom(nota(72 + (x ?? 0)), t, 0.06, { g: 0.12, tipo: 'triangle' }),
      vitoria: () => {
        const b = 0.17; this.impacto(t, 0.5);
        [[60, 0], [60, 1], [60, 2], [67, 3], [65, 5], [67, 6], [72, 8]].forEach(([n, i]) => { for (const s of [0, 4, 7]) this.tom(nota(n + s), t + i * b, i === 8 ? 1.9 : 0.24, { tipo: 'sawtooth', g: 0.075, corte: 2600 }); this.tom(nota(n - 24), t + i * b, 0.3, { tipo: 'triangle', g: 0.2 }); });
        [84, 88, 91, 96].forEach((n, i) => sino(n, 8 * b + i * 0.1, 0.1)); this.ruido(t + 8 * b, 1.4, { g: 0.1, f: 5000 });
      },
    };
    sons[nome]?.();
  }

  // ---------- trilha: 'lobby', 'pergunta' ou null ----------
  musica(nome) {
    if (this.trilha === nome) return;
    this.trilha = nome; clearInterval(this.motorTrilha);
    if (!this.ctx) return;
    const g = this.abafa.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    if (!nome) { g.setTargetAtTime(0, t, 0.25); return; }
    g.setTargetAtTime(1, t, 0.15);
    this.passo = 0; this.prox = t + 0.08;
    this.motorTrilha = setInterval(() => this.agendar(), 40);
  }
  baixar(ms = 900, ate = 0.25) {
    if (!this.ctx || !this.trilha) return;
    const g = this.abafa.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t); g.setTargetAtTime(ate, t, 0.03); g.setTargetAtTime(1, t + ms / 1000, 0.3);
  }
  agendar(limite = this.ctx.currentTime + 0.18) {
    if (this.prox < this.ctx.currentTime - 0.5) this.prox = this.ctx.currentTime + 0.05;     // aba ficou parada
    while (this.prox < limite) { const d = this[this.trilha === 'lobby' ? 'lobby' : 'suspense'](this.passo, this.prox); this.passo++; this.prox += d; }
  }
  lobby(i, t) {          // 104 bpm, semicolcheias, quatro acordes
    const s = 60 / 104 / 4, saida = this.abafa, p = i % 16, comp = Math.floor(i / 16) % 8;
    const base = [45, 41, 48, 43, 45, 41, 50, 43][comp], ac = [[57, 60, 64, 67], [57, 60, 65, 69], [55, 60, 64, 67], [55, 59, 62, 67], [57, 60, 64, 67], [57, 60, 65, 69], [57, 62, 65, 69], [55, 59, 62, 65]][comp];
    if (p === 0 || p === 8 || p === 11) this.tom(110, t, 0.2, { ate: 45, g: 0.34, saida });
    if (p === 4 || p === 12) this.ruido(t, 0.12, { g: 0.09, tipo: 'bandpass', f: 1900, saida });
    if (p % 2 === 0) this.ruido(t + (p % 4 === 2 ? s * 0.12 : 0), 0.035, { g: p % 4 === 2 ? 0.055 : 0.028, f: 8500, saida });
    if ([0, 3, 6, 10, 14].includes(p)) this.tom(nota(base + (p === 10 ? 12 : p === 14 ? 7 : 0)), t, s * 2.2, { tipo: 'triangle', g: 0.25, saida });
    if ([2, 7, 10].includes(p)) ac.forEach(n => this.tom(nota(n), t, 0.26, { tipo: 'sawtooth', g: 0.03, corte: 1300, saida }));
    const mel = { 2: { 0: 76, 6: 79, 12: 76 }, 3: { 2: 74, 8: 71 }, 6: { 0: 77, 4: 76, 8: 74, 14: 72 }, 7: { 4: 71 } }[comp]?.[p];
    if (mel) this.tom(nota(mel), t, 0.5, { g: 0.07, saida });
    return s;
  }
  suspense(i, t) {       // 112 bpm, ostinato em ré menor que não resolve
    const s = 60 / 112 / 4, saida = this.abafa, p = i % 16, comp = Math.floor(i / 16) % 4;
    if (p % 4 === 0) this.tom(nota(38 + [0, 0, 1, -2][comp]), t, s * 3, { tipo: 'triangle', g: 0.24, saida });
    if (p === 0) this.tom(95, t, 0.24, { ate: 40, g: 0.3, saida });
    const o = [74, null, 77, null, 81, null, 77, 76, 74, null, 77, null, 82, null, 81, null][p];
    if (o) this.tom(nota(o - 12), t, 0.13, { g: 0.09, tipo: 'triangle', saida });
    if (p % 2) this.ruido(t, 0.02, { g: 0.026, f: 9000, saida });
    return s;
  }
}
