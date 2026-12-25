// Desenho das telas. Recebe dados, devolve HTML ou atualiza o que já está na tela.
import { TIMES, outro, resumo } from './motor.js';
import { NIVEIS, NOME_NIVEL } from './banco.js';
import { RECURSO } from './protocolo.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const numero = (n) => n < 0 ? `−${Math.abs(n)}` : String(n);
const sinal = (n) => n > 0 ? `+${n}` : numero(n);
const degrau = (n, faixas) => faixas.find(([max]) => n <= max)[1];

export function inicio({ nomes, salva, estados }) {
  return `<section class="inicio">
    <div class="texto">
      <h1>MINIM.<br>Quiz</h1>
      <nav>
        ${salva ? `<button class="bt cheio grande" data-a="continuar">Continuar partida</button><button class="bt" data-a="configurar">Nova partida</button>` : `<button class="bt cheio grande" data-a="configurar">Nova partida</button>`}
        <a class="bt" href="musica/" style="text-decoration:none;color:inherit;display:inline-flex;align-items:center">Qual é a música?</a>
        <button class="bt" data-a="controles">Controles</button>
        <button class="bt" data-a="editor">Perguntas</button>
        <button class="bt" data-a="ajustes">Som e tela</button>
        ${salva ? '' : '<button class="bt" data-a="ajuda">Como jogar</button>'}
      </nav>
    </div>
    <div class="cupulas">
      ${TIMES.map(t => `<div class="cupula ${t}" data-cupula="${t}"><b>${esc(nomes[t])}</b><span>${estados[t]}</span></div>`).join('')}
    </div></section>`;
}

const CONSOLE = '<div class="console" aria-hidden="true"><i class="bz" data-b="buzzer"></i>' + ['A', 'B', 'C', 'D'].map(x => `<i data-b="${x}"><span>${x}</span></i>`).join('') + '<i class="r" data-b="-"><span>−</span></i><i class="r" data-b="+"><span>+</span></i></div>';

export function estadoControle(c) {
  if (!c) return { titulo: 'Nenhum controle', dados: ['Teclado ativo para testes'] };
  const s = c.status, d = [];
  if (c.tipo === 'ble' && s) {
    if (c.tem(RECURSO.BATERIA)) d.push(s.pct === null ? 'Bateria sem leitura' : `Bateria ${s.pct}%${s.critica ? ', carregue já' : s.fraca ? ', fraca' : ''}`);
    if (s.rssi) d.push(`Sinal ${s.rssi > -60 ? 'forte' : s.rssi > -75 ? 'bom' : 'fraco'}`);
  }
  if (c.conectado && c.margem !== null) d.push(`Margem ±${Math.max(1, Math.round(c.margem))} ms`);
  return { titulo: `${c.nome}${c.conectado ? ' conectado' : ' reconectando…'}`, dados: d };
}

export function controles({ nomes, lugar, bluetooth, previa, motivo, apresentador, voltar }) {
  return `<section class="folha"><header><h1>Controles</h1><button class="bt" data-a="apresentador" ${previa ? 'disabled' : ''}>${apresentador ? 'Celular do apresentador conectado' : 'Usar celular como apresentador'}</button></header>
    <div class="duas">${TIMES.map(t => {
      const c = lugar[t], e = estadoControle(c);
      return `<div class="lado ${t}" data-lado="${t}">${CONSOLE}
        <div class="estado"><input class="nome-time" aria-label="Nome do time ${t}" data-nome="${t}" maxlength="16" value="${esc(nomes[t])}"><b data-titulo>${esc(e.titulo)}</b><div class="dados" data-dados>${e.dados.map(x => `<span>${esc(x)}</span>`).join('')}</div></div>
        <div class="acoes">${c ? `${c.tem(RECURSO.FITA) ? `<button class="bt p" data-a="identificar" data-t="${t}">Identificar</button>` : ''}<button class="bt" data-a="soltar" data-t="${t}">Desconectar</button>`
          : `<button class="bt p" data-a="ble" data-t="${t}" ${bluetooth ? '' : 'disabled'}>Conectar controle MINIM.</button><button class="bt" data-a="qr" data-t="${t}" ${previa ? 'disabled' : ''}>Usar celular</button>`}</div></div>`;
    }).join('')}</div>
    <footer><p class="quieto">${motivo ?? 'Aperte cada botão: ele acende no desenho do time.'}</p><div><button class="bt" data-a="trocar">Trocar lados</button><button class="bt cheio" data-a="${voltar === 'jogo' ? 'voltar-jogo' : 'inicio'}">${voltar === 'jogo' ? 'Voltar ao jogo' : 'Pronto'}</button></div></footer></section>`;
}

const num = (k, v, rot, sufixo = '', dica = '') => `<div class="campo"><span>${rot}</span><div class="numero" data-num="${k}"><button aria-label="Diminuir ${rot}">−</button><output>${v}${sufixo}</output><button aria-label="Aumentar ${rot}">+</button></div>${dica ? `<small>${dica}</small>` : ''}</div>`;
const chips = (k, opcoes, marcados) => `<div class="chips" data-chips="${k}">${opcoes.map(([v, r]) => `<button class="chip" data-v="${esc(v)}" aria-pressed="${marcados.includes(v)}">${esc(r)}</button>`).join('')}</div>`;

export function configurar(c, categorias, disponiveis) {
  return `<section class="folha"><header><h1>Nova partida</h1><button class="bt" data-a="padrao">Restaurar padrão</button></header>
    <div class="rolar"><div class="conf">
      ${num('perguntas', c.perguntas, 'Perguntas')}
      <div class="campo"><span>Níveis</span>${chips('niveis', NIVEIS.map(n => [n, `${NOME_NIVEL[n]} ${c.pontos[n]}`]), c.niveis)}</div>
      <div class="campo"><span>Rodada final com aposta</span>${chips('rodadaFinal', [['sim', 'Sim'], ['nao', 'Não']], [c.rodadaFinal ? 'sim' : 'nao'])}</div>
      <div class="campo largo"><span>Categorias</span>${chips('categorias', [['*', 'Todas'], ...categorias.map(x => [x, x])], c.categorias.length ? c.categorias : ['*'])}</div>
      ${num('tResposta', c.tResposta, 'Tempo para responder', ' s')}
      ${num('tBuzz', c.tBuzz, 'Tempo para apertar', ' s')}
      ${num('tLeitura', c.tLeitura, 'Leitura antes de armar', ' s', 'Enunciados longos ganham mais tempo')}
      <div class="campo"><span>Roubo de pergunta</span>${chips('roubo', [['50', 'Vale metade'], ['100', 'Vale tudo'], ['0', 'Desligado']], [String(c.roubo)])}</div>
      <div class="campo"><span>Quem erra o próprio buzz</span>${chips('desconto', [['0', 'Não perde'], ['50', 'Perde metade'], ['100', 'Perde tudo']], [String(c.desconto)])}</div>
      <div class="campo"><span>Depois da resposta</span>${chips('avancoAuto', [['sim', 'Avança sozinho'], ['nao', 'Espera o apresentador']], [c.avancoAuto ? 'sim' : 'nao'])}</div>
      ${num('bonus', c.bonus, 'Bônus + por time', '', 'Dobra o acerto e desconta o erro')}
      ${num('pular', c.pular, 'Pular − por nível', '', 'Troca por outra da mesma categoria')}
    </div></div>
    <footer><p class="quieto">${disponiveis} perguntas atendem a essas escolhas.</p><div><button class="bt" data-a="inicio">Voltar</button><button class="bt cheio" data-a="jogar" ${disponiveis < 5 ? 'disabled' : ''}>Começar</button></div></footer></section>`;
}

// ---------- jogo ----------
const usos = (e, t) => {
  const total = Math.max(e.config.bonus, e.bonus[t]);
  const bolas = (n, tot) => Array.from({ length: Math.min(tot, 6) }, (_, i) => `<i class="${i < n ? '' : 'gasto'}"></i>`).join('');
  const niveis = e.config.niveis, sobra = niveis.reduce((s, n) => s + e.pular[t][n], 0);
  return `${total ? `<span class="uso" aria-label="${e.bonus[t]} bônus">+ ${bolas(e.bonus[t], total)}</span>` : ''}${e.config.pular ? `<span class="uso" aria-label="${sobra} trocas">− ${bolas(sobra, niveis.length * e.config.pular)}</span>` : ''}`;
};
const relogio = `<div class="relogio" role="timer"><svg viewBox="0 0 100 100"><circle class="cup" cx="50" cy="50" r="39"/><circle class="fundo" cx="50" cy="50" r="46.5"/><circle class="arco" cx="50" cy="50" r="46.5" pathLength="100" stroke-dasharray="100 100"/></svg><output></output></div>`;

const etapa = (e, numero) => e.atual.tipo === 'normal' ? `Pergunta ${numero} de ${e.plano.length}` : e.atual.tipo === 'final' ? 'Rodada final' : 'Morte súbita';
const nivelBolas = (n) => NIVEIS.map((x, i) => `<i class="${i <= NIVEIS.indexOf(n) ? '' : 'v'}"></i>`).join('');

export function jogo(e, n) {
  const p = e.atual.pergunta;
  const meio = e.fase === 'aposta' || e.fase === 'preparar' ? `<b>${etapa(e, n)}</b>` : `<b>${etapa(e, n)}</b><span>${esc(p.categoria)}, ${NOME_NIVEL[e.atual.nivel].toLowerCase()}${e.atual.valor ? `, ${e.atual.valor} pontos` : ''}</span>`;
  let corpo, pe = '';
  if (e.fase === 'preparar') {
    const maior = Math.max(...p.categoria.split(' ').map(w => w.length));
    corpo = `<div class="centro"><div class="fala"><div class="categoria" style="--tam:${degrau(maior, [[8, 13], [10, 11.4], [13, 9.4], [18, 7], [99, 5]])}">${esc(p.categoria)}</div><div class="nivel">${nivelBolas(e.atual.nivel)}<span>${NOME_NIVEL[e.atual.nivel]}, ${e.atual.valor} pontos</span></div><div class="aviso" data-aviso></div></div>${relogio}</div>`;
  } else if (e.fase === 'aposta') {
    corpo = `<div class="apostas">${TIMES.map(t => `<div class="aposta ${t}"><b>${esc(e.nomes[t])}</b><strong data-aposta="${t}"></strong><b data-apostou="${t}"></b></div>`).join('')}</div>`;
    pe = `<div class="linha-final"><h2>${esc(p.categoria)}. Quanto vale o seu palpite?</h2><div style="width:calc(var(--u)*9);flex:none" class="mini">${relogio}</div></div>`;
  } else {
    corpo = `<div class="centro"><div class="fala"><div class="pergunta" style="--tam:${degrau(p.pergunta.length, [[45, 6.2], [70, 5.4], [100, 4.6], [150, 3.7], [230, 3], [9999, 2.4]])}">${esc(p.pergunta)}</div><div class="aviso" data-aviso></div></div>${relogio}</div>`;
    const maior = Math.max(...p.alternativas.map(a => a.length));
    pe = `<div class="alts" style="--tam:${degrau(maior, [[24, 3], [40, 2.5], [70, 2.1], [9999, 1.7]])}">${p.alternativas.map((a, i) => `<div class="alt" data-alt="${i}"><b>${'ABCD'[i]}</b><span>${esc(a)}</span></div>`).join('')}</div>`;
  }
  return `<section class="jogo" data-fase="${e.fase}"><div class="topo">
      ${['azul', 'laranja'].map((t, i) => (i ? `<div class="meio">${meio}</div>` : '') + `<div class="placar ${t}"><span class="nome">${esc(e.nomes[t])}</span><span class="pontos" data-pontos="${t}">${numero(e.placar[t])}</span><span class="usos" data-usos="${t}"></span></div>`).join('')}
    </div>${corpo}<div>${pe}</div></section>`;
}

export function fraseReplay(e) {
  if (!e.replay || !e.vencedorBuzz) return '';
  const { ms, juntos } = e.replay;
  return juntos ? 'Praticamente juntos!' : `${e.nomes[e.vencedorBuzz]} foi ${ms >= 1000 ? `${(ms / 1000).toFixed(1).replace('.', ',')} s` : `${ms} ms`} mais rápido!`;
}

export function atualizarJogo(raiz, e) {
  const j = $('.jogo', raiz);
  if (!j) return;
  const mudou = j.dataset.fase !== e.fase;
  j.dataset.fase = e.fase;
  for (const t of TIMES) {
    $(`[data-usos=${t}]`, j).innerHTML = usos(e, t);
    $(`.placar.${t} .nome`, j).textContent = e.nomes[t];
    contar($(`[data-pontos=${t}]`, j), e.placar[t]);
    const ap = $(`[data-aposta=${t}]`, j);
    if (ap) { ap.textContent = e.apostas[t].valor; $(`[data-apostou=${t}]`, j).textContent = e.apostas[t].ok ? 'Aposta confirmada' : '+ e − mudam, o buzzer confirma'; }
  }
  const alvo = $('[data-aviso]', j), nome = (t) => e.nomes[t];
  if (alvo) alvo.innerHTML = {
    preparar: () => { const b = TIMES.filter(t => e.bonusAtivo[t]); return b.length ? `${b.map(t => esc(nome(t))).join(' e ')} ${b.length > 1 ? 'jogam' : 'joga'} com bônus: vale o dobro` : e.atual.tipo === 'normal' && (e.bonus.azul || e.bonus.laranja) ? 'Aperte + para valer o dobro' : e.atual.tipo === 'desempate' ? 'Quem pontuar vence' : ''; },
    leitura: () => e.atual.tipo === 'final' ? 'Os dois times respondem' : 'Espere o “Valendo!”',
    armado: () => 'Valendo!', arbitrando: () => 'Valendo!',
    resposta: () => `${esc(nome(e.vez))} responde.${e.bonusAtivo[e.vez] ? ' Bônus: vale o dobro.' : ''} ${esc(fraseReplay(e))}`,
    erro: () => `${e.tentativa.motivo === 'tempo' ? 'Tempo esgotado' : 'Errou'}${e.perda ? `, ${sinal(-e.perda)} pontos` : ''}`,
    roubo: () => `${esc(nome(e.vez))} pode roubar por ${e.atual.tipo === 'desempate' ? e.atual.valor : Math.round(e.atual.valor * e.config.roubo / 100)} pontos`,
    final: () => TIMES.map(t => `${esc(nome(t))}: ${e.finais?.[t] !== undefined ? 'respondeu' : 'pensando'}`).join('. ') + '.',
    revelacao: () => '',
  }[e.fase]?.() ?? '';
  const certa = e.fase === 'revelacao' ? e.atual.pergunta.correta : -1;
  $$('.alt', j).forEach((a, i) => { a.classList.toggle('certa', i === certa); a.classList.toggle('fora', e.eliminadas.includes(i)); a.classList.toggle('agora', e.fase === 'erro' && e.tentativa?.alt === i); });
  if (e.fase === 'revelacao' && mudou || e.fase === 'revelacao' && !$('.explica', j)) {
    const r = e.resultado, f = $('.fala', j), g = (t, v) => `<div class="ganho"><i class="bola ${t}"></i>${sinal(v)} ${esc(nome(t))}</div>`;
    const topo = r.deltas ? TIMES.map(t => g(t, r.deltas[t])).join('') : r.ganho !== undefined ? g(r.time, r.ganho) : `<div class="ganho">${r.tipo === 'ninguem' ? 'Ninguém apertou' : 'Ninguém acertou'}</div>`;
    f.innerHTML = `<div style="display:flex;gap:0 1.6em;flex-wrap:wrap">${topo}</div><div class="pergunta" style="--tam:${degrau(e.atual.pergunta.pergunta.length, [[70, 3.4], [150, 2.8], [9999, 2.2]])}">${esc(e.atual.pergunta.pergunta)}</div><p class="explica">${esc(e.atual.pergunta.explicacao)}</p>`;
  }
}

const contagens = new WeakMap();
function contar(el, ate) {
  const de = contagens.get(el)?.ate ?? ate;
  if (de === ate) { if (!contagens.has(el)) contagens.set(el, { ate }); return; }
  const t0 = performance.now(), id = { ate };
  contagens.set(el, id);
  (function passo() {
    if (contagens.get(el) !== id) return;
    const x = Math.min(1, (performance.now() - t0) / 700), v = Math.round(de + (ate - de) * (1 - (1 - x) ** 3));
    el.textContent = numero(v);
    if (x < 1) requestAnimationFrame(passo);
  })();
}

export function pintarRelogio(raiz, e, agora) {
  const r = $('.relogio', raiz);
  if (!r) return;
  const out = $('output', r), arco = $('.arco', r), t = e.timer;
  let texto = '', palavra = false, x = 0;
  if (e.fase === 'leitura') { texto = 'Leia'; palavra = true; x = t ? 1 - (t.fim - agora) / (t.fim - t.inicio) : 0; }
  else if (e.fase === 'arbitrando') { texto = '!'; x = 1; }
  else if (t) { const resta = Math.max(0, t.fim - agora); x = resta / (t.fim - t.inicio); texto = e.fase === 'erro' ? '×' : String(Math.ceil(resta / 1000)); }
  else if (e.fase === 'revelacao') { texto = 'Avance'; palavra = true; }
  x = Math.min(1, Math.max(0, x));
  if (out.textContent !== texto) out.textContent = texto;
  out.classList.toggle('palavra', palavra);
  arco.setAttribute('stroke-dasharray', `${(x * 100).toFixed(2)} 200`);
  arco.style.visibility = x <= 0.003 ? 'hidden' : '';
  const urgente = ['resposta', 'roubo', 'final'].includes(e.fase) && t && t.fim - agora < 3000;
  $('.jogo', raiz).dataset.fim = urgente ? 'sim' : 'nao';
}

export function fim(e) {
  const v = e.campeao, seg = (ms) => ms === null ? 'sem buzz' : `${(ms / 1000).toFixed(2).replace('.', ',')} s`;
  const rs = Object.fromEntries(TIMES.map(t => [t, resumo(e.stats[t])]));
  const nome = v ? e.nomes[v] : 'Empate';
  return `<section class="fim"><h1 style="--tam:${degrau(nome.length, [[8, 17], [12, 12], [99, 8.5]])}">${v ? '<small>Vitória de</small>' : ''}${esc(nome)}</h1>
    <div class="quadro">${TIMES.map(t => { const r = rs[t]; return `<div><span class="t"><i class="bola ${t}"></i>${esc(e.nomes[t])}</span><strong>${numero(e.placar[t])}</strong><dl>
      <div><dt>Acertos</dt><dd>${r.acertos}</dd></div><div><dt>Buzz médio</dt><dd>${seg(r.mediaBuzz)}</dd></div>
      <div><dt>Erros</dt><dd>${r.erros}</dd></div><div><dt>Mais rápido</dt><dd>${seg(r.melhorBuzz)}</dd></div>
      <div><dt>Roubos</dt><dd>${r.roubos}</dd></div><div><dt>Queimadas</dt><dd>${r.queimadas}</dd></div>
      <div style="grid-column:1/-1"><dt>Mais forte em</dt><dd>${esc(r.melhorCategoria ?? 'nenhuma ainda')}</dd></div></dl></div>`; }).join('')}</div>
    <div class="bts"><button class="bt" data-a="revanche">Revanche</button><button class="bt" data-a="configurar">Nova partida</button><button class="bt" data-a="inicio">Início</button></div></section>`;
}

// ---------- editor ----------
export function editor({ lista, total, categorias, filtro }) {
  return `<section class="folha"><header><h1>Perguntas</h1><div class="acoes" style="grid-column:auto"><button class="bt" data-a="importar">Importar</button><button class="bt" data-a="exportar-json">Baixar JSON</button><button class="bt" data-a="exportar-csv">Baixar CSV</button></div></header>
    <div class="ed"><div class="filtros"><input type="search" data-f="texto" placeholder="Buscar pergunta ou resposta" aria-label="Buscar" value="${esc(filtro.texto)}">
      <select data-f="nivel" aria-label="Nível"><option value="">Todos os níveis</option>${NIVEIS.map(n => `<option value="${n}" ${filtro.nivel === n ? 'selected' : ''}>${NOME_NIVEL[n]}</option>`).join('')}</select>
      <select data-f="categoria" aria-label="Categoria"><option value="">Todas as categorias</option>${categorias.map(c => `<option ${filtro.categoria === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
      <button class="bt cheio" data-a="nova">Nova pergunta</button></div><div class="lista" data-lista>${linhas(lista)}</div></div>
    <footer><p class="quieto" data-total>${lista.length} de ${total} perguntas</p><div><button class="bt" data-a="restaurar">Restaurar banco original</button><button class="bt cheio" data-a="inicio">Pronto</button></div></footer></section>`;
}
export const linhas = (l) => l.length ? l.slice(0, 400).map(p => `<button data-ed="${esc(p.id)}"><b>${esc(p.pergunta)}</b><span>${esc(p.categoria)}</span><span>${NOME_NIVEL[p.nivel]}</span></button>`).join('') : '<p>Nenhuma pergunta com esse filtro. Limpe a busca ou crie uma nova.</p>';

export const formulario = (p, categorias) => `<h2>${p.id ? 'Editar pergunta' : 'Nova pergunta'}</h2><form method="dialog">
  <label class="campo">Enunciado<textarea name="pergunta" rows="2" required maxlength="300">${esc(p.pergunta)}</textarea></label>
  <div class="campo"><span>Alternativas <small>(marque a correta; a ordem é sorteada no jogo)</small></span>${[0, 1, 2, 3].map(i => `<label class="alt-ed"><input type="radio" name="correta" value="${i}" ${p.correta === i ? 'checked' : ''} aria-label="Alternativa ${'ABCD'[i]} é a correta"><input type="text" name="alt${i}" value="${esc(p.alternativas?.[i])}" maxlength="120" aria-label="Alternativa ${'ABCD'[i]}" required></label>`).join('')}</div>
  <label class="campo">Explicação<textarea name="explicacao" rows="2" maxlength="300">${esc(p.explicacao)}</textarea></label>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><label class="campo">Nível<select name="nivel">${NIVEIS.map(n => `<option value="${n}" ${p.nivel === n ? 'selected' : ''}>${NOME_NIVEL[n]}</option>`).join('')}</select></label>
  <label class="campo">Categoria<input type="text" name="categoria" list="cats" value="${esc(p.categoria)}" required><datalist id="cats">${categorias.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label></div>
  <p data-erro role="alert" style="color:#A3260A;font-weight:650" hidden></p>
  <div class="bts"><button class="bt cheio" value="salvar">Salvar pergunta</button><button class="bt" value="cancelar" formnovalidate>Cancelar</button>${p.id ? '<button class="bt liso" value="excluir" formnovalidate>Excluir</button>' : ''}</div></form>`;

export { outro, etapa };
