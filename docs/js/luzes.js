// Traduz o que acontece na partida em luz nos controles.
import { montar, FX } from './protocolo.js';
import { TIMES, outro } from './motor.js';

export function ligarLuzes(motor, entradas) {
  const manda = (time, ...pacotes) => pacotes.forEach(p => entradas.enviar(time, p));
  const todos = (...p) => TIMES.forEach(t => manda(t, ...p));
  const off = montar.teclas(0, 0, 0), on = (mascara = 15) => montar.teclas(mascara, 1, 255);
  const restantes = (e) => 15 & ~e.eliminadas.reduce((m, a) => m | (1 << a), 0);

  motor.ouvir((tipo, d, e) => {
    switch (tipo) {
      case 'armar': TIMES.forEach(t => entradas.armar(t, d.rodada, d.em)); break;
      case 'queimada': manda(d.time, montar.fx(FX.ERRO, { duracao: 900 })); break;
      case 'buzz': manda(d.time, montar.fx(FX.CHEIA), on()); manda(outro(d.time), montar.desarmar(e.rodada), off); break;
      case 'bonus': manda(d.time, d.ativo ? montar.fx(FX.ACERTO, { duracao: 900 }) : montar.fx(FX.LOBBY)); break;
      case 'negado': manda(d.time, montar.fx(FX.ERRO, { duracao: 300 })); break;
      case 'erro': manda(d.time, montar.fx(FX.APAGADA), montar.fx(FX.ERRO, { duracao: 1000 }), off); break;
      case 'roubo': manda(d.time, montar.fx(FX.ROUBO), on(restantes(e))); break;
      case 'confirmou': manda(d.time, montar.fx(FX.CHEIA)); break;
      case 'revelar':
        todos(off, montar.fx(FX.LOBBY));
        if (d.tipo === 'erro') manda(d.time, montar.fx(FX.ERRO, { duracao: 1000 }));
        if (d.ganho !== undefined) manda(d.time, montar.fx(FX.ACERTO, { duracao: 2700 }));
        if (d.deltas) TIMES.forEach(t => manda(t, montar.fx(d.deltas[t] >= 0 ? FX.ACERTO : FX.ERRO, { duracao: d.deltas[t] >= 0 ? 2700 : 1000 })));
        break;
      case 'vitoria':
        if (d.time) { manda(d.time, montar.fx(FX.VITORIA)); manda(outro(d.time), montar.fx(FX.LOBBY)); } else todos(montar.fx(FX.VITORIA));
        break;
      case 'pausa': todos(montar.fx(FX.LOBBY), off); break;
      case 'retomada': restaurar(); break;
      case 'fase':
        if (d.fase === 'preparar') { todos(montar.fx(FX.LOBBY), off); entradas.rajada(); }
        if (d.fase === 'leitura') todos(montar.fx(FX.APAGADA), off);
        if (d.fase === 'aposta') { todos(montar.fx(FX.RESPIRA)); entradas.rajada(); }
        if (d.fase === 'final') todos(montar.fx(FX.RESPIRA), on());
        break;
      case 'ultimos': if (e.vez) manda(e.vez, montar.fx(FX.CONTAGEM, { duracao: Math.round(d.ms) })); break;
    }
  });

  // depois de pausar ou de reconectar, devolve a luz que a fase pede
  function restaurar(so) {
    const e = motor.e, alvo = so ? [so] : TIMES;
    for (const t of alvo) {
      if (e.pausado || ['preparar', 'revelacao', 'inicio'].includes(e.fase)) manda(t, montar.fx(FX.LOBBY), off);
      else if (['resposta', 'roubo'].includes(e.fase)) t === e.vez ? manda(t, montar.fx(FX.CHEIA), on(restantes(e))) : manda(t, montar.fx(FX.APAGADA), off);
      else if (e.fase === 'armado') entradas.armar(t, e.rodada, e.armadoEm);
      else if (e.fase === 'aposta') manda(t, montar.fx(e.apostas[t].ok ? FX.CHEIA : FX.RESPIRA));
      else if (e.fase === 'final') manda(t, montar.fx(e.finais[t] !== undefined ? FX.CHEIA : FX.RESPIRA), on());
      else if (e.fase === 'fim') manda(t, montar.fx(t === e.campeao ? FX.VITORIA : FX.LOBBY));
    }
  }
  return { restaurar };
}
