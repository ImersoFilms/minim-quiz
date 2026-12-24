// Cola tudo: estado do app, telas, partida, controles, som e apresentador.
import { Motor, CONFIG_PADRAO, TIMES, outro } from './motor.js';
import { categoriasDe, validar, novoId, paraCsv, importar, NIVEIS } from './banco.js';
import { Entradas } from './entradas.js';
import { ligarLuzes } from './luzes.js';
import { temBluetooth, parearBle, conhecidos } from './ble.js';
import { Sala } from './sala.js';
import { Som } from './som.js';
import { TECLADO } from './opcoes.js';
import { montar, RECURSO } from './protocolo.js';
import * as T from './telas.js';
const { $, $$, esc } = T;

// ---------- memória do navegador ----------
const PREVIA = !!globalThis.MINIM_PREVIA;      // cópia de demonstração, sem Bluetooth nem celulares
const mem = {
  ler(k, padrao) { try { return JSON.parse(localStorage.getItem('mq.' + k)) ?? padrao; } catch { return padrao; } },
  por(k, v) { try { v === null ? localStorage.removeItem('mq.' + k) : localStorage.setItem('mq.' + k, JSON.stringify(v)); } catch { /* sem espaço ou modo privado: o jogo segue sem salvar */ } },
};
const ajustes = { musica: 0.45, efeitos: 0.8, suave: matchMedia('(prefers-reduced-motion: reduce)').matches, contraste: false, fonte: false, virtuais: PREVIA, brilho: 255, ...mem.ler('ajustes', {}) };
let config = { ...CONFIG_PADRAO, ...mem.ler('config', {}) };
const nomes = { azul: 'Azul', laranja: 'Laranja', ...mem.ler('nomes', {}) };
let vistas = mem.ler('vistas', []);

let base = [], edicoes = mem.ler('edicoes', { mudadas: {}, removidas: [] }), banco = [];
const montarBanco = () => {
  const m = new Map(base.map(p => [p.id, p]));
  for (const p of Object.values(edicoes.mudadas)) m.set(p.id, p);
  edicoes.removidas.forEach(id => m.delete(id));
  banco = [...m.values()];
};

const som = new Som(ajustes);
const palco = $('#palco'), tela = $('#tela'), barra = $('#barra'), caixa = $('#caixa');
let atual = 'inicio', motor = null, luzes = null, chaveJogo = '', pausaPorQueda = false, avisouFim = false, ultimoTique = 0;

const avisar = (txt, ms = 3500) => { const d = document.createElement('div'); d.textContent = txt; $('#avisos').append(d); setTimeout(() => d.remove(), ms); };
const emJogo = () => atual === 'jogo' && motor && motor.e.fase !== 'fim';

// ---------- controles ----------
const entradas = new Entradas({
  aoToque(ev) {
    espelhar(ev.time);
    if (ev.apertou && atual === 'controles') { som.iniciar(); som.tocar(ev.botao === 'buzzer' ? `buzz-${ev.time}` : 'confirma'); }
    if (atual === 'jogo' && !caixa.open) motor?.entrada(ev);
  },
  aoMudar() { if (motor) motor.janela = entradas.janela; agendarControles(); },
  aoCair(time) {
    avisar(`O controle ${nomes[time]} caiu. Reconectando sozinho…`, 5000);
    if (emJogo() && !motor.e.pausado) { pausaPorQueda = true; motor.pausar(); }
  },
  aoVoltar(time, c) {
    c.configurar({ suave: ajustes.suave, brilho: ajustes.brilho });
    avisar(`O controle ${nomes[time]} voltou.`);
    luzes?.restaurar(time);
    if (pausaPorQueda && TIMES.every(t => !entradas.lugar[t] || entradas.lugar[t].conectado)) { pausaPorQueda = false; motor.retomar(); }
  },
});
function espelhar(time) {
  const s = entradas.apertados[time];
  $$(`[data-lado=${time}] [data-b]`).forEach(i => i.classList.toggle('on', s.has(i.dataset.b)));
  $(`[data-cupula=${time}]`)?.classList.toggle('apertada', s.has('buzzer'));
}
let espera = 0;
function agendarControles() { if (!espera) espera = requestAnimationFrame(() => { espera = 0; if (atual === 'controles') atualizarControles(); if (atual === 'inicio' && !caixa.open) irPara('inicio'); enviarApresentador(); }); }
let assinatura = '';
function atualizarControles() {
  const nova = TIMES.map(t => (entradas.lugar[t] ? entradas.lugar[t].tipo + entradas.lugar[t].nome : '-')).join() + sala.apresentadores.size;
  if (nova !== assinatura && !tela.contains(document.activeElement?.closest?.('[data-nome]') ?? null)) return irPara('controles');
  for (const t of TIMES) {
    const l = $(`[data-lado=${t}]`), e = T.estadoControle(entradas.lugar[t]);
    if (l) { $('[data-titulo]', l).textContent = e.titulo; $('[data-dados]', l).innerHTML = e.dados.map(x => `<span>${esc(x)}</span>`).join(''); }
  }
}
async function conectarBle(time) {
  let c;
  try {
    c = await parearBle();
    const ja = TIMES.find(t => entradas.lugar[t]?.tipo === 'ble' && entradas.lugar[t].conectado && entradas.lugar[t].nome === c.nome);
    if (ja) return avisar(`${c.nome} já está no time ${nomes[ja]}. Se os dois controles têm o mesmo número, segure A e D por 3 s em um deles.`, 8000);
    avisar('Conectando…', 1500);
    entradas.ocupar(time, c);
    await c.abrir();
    c.configurar({ suave: ajustes.suave, brilho: ajustes.brilho });
    c.enviar(montar.fx(8)); c.enviar(montar.identificar(2));
  } catch (e) {
    if (c && entradas.lugar[time] === c) entradas.liberar(time);
    if (e.name !== 'NotFoundError') avisar(e.name === 'SecurityError' ? 'O Bluetooth só funciona em endereço https ou localhost.' : `Não conectou: ${e.message}`, 7000);
  }
}

// ---------- sala dos celulares ----------
const sala = new Sala({
  guardada: mem.ler('sala', null),
  ocupado: (time, aparelho) => { const c = entradas.lugar[time]; return !!c && c.conectado && c.aparelho !== aparelho; },
  aoControle(time, c) { entradas.ocupar(time, c); c.configurar({ suave: ajustes.suave }); c.enviar(montar.fx(8)); if (caixa.open && caixa.dataset.qr === time) caixa.close(); avisar(`Celular conectado no time ${nomes[time]}.`); setTimeout(() => entradas.aoVoltar(time, c), 50); },
  aoApresentador: comandoApresentador,
  aoMudar() { if (caixa.open && caixa.dataset.qr) desenharQr(caixa.dataset.qr); if (caixa.open && caixa.dataset.qr === 'apresentador' && sala.apresentadores.size) { caixa.close(); avisar('Celular do apresentador conectado.'); } agendarControles(); },
});
mem.por('sala', { codigo: sala.codigo, chave: sala.chave });

function abrirCaixa(html, dados = {}) {
  for (const k of Object.keys(caixa.dataset)) delete caixa.dataset[k];
  Object.assign(caixa.dataset, dados); caixa.innerHTML = html;
  if (!caixa.open) caixa.showModal();
}
function desenharQr(quem) {
  const link = { azul: sala.linkAzul, laranja: sala.linkLaranja, apresentador: sala.linkApresentador }[quem];
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  let miolo;
  if (sala.estado === 'aberta') { const q = qrcode(0, 'M'); q.addData(link); q.make(); miolo = `<div class="qr">${q.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div><p class="link">${esc(link)}</p>${local ? '<p><b>Atenção:</b> este endereço só abre neste computador. Publique o jogo para usar celulares.</p>' : ''}`; }
  else miolo = `<p>${sala.estado === 'erro' ? esc(sala.erro) : 'Abrindo a sala…'}</p>${sala.estado === 'erro' ? '<div class="bts"><button class="bt cheio" data-a="reabrir-sala">Tentar de novo</button></div>' : ''}`;
  abrirCaixa(`<h2>${quem === 'apresentador' ? 'Celular do apresentador' : `Celular do time ${esc(nomes[quem])}`}</h2><div class="pilha"><p>${quem === 'apresentador' ? 'Quem abrir este código vê a resposta certa e controla a partida. Não mostre aos jogadores.' : 'Aponte a câmera do celular para o código. Ele vira o controle do time.'}</p>${miolo}</div><div class="bts"><button class="bt" data-a="fechar">Fechar</button></div>`, { qr: quem });
}

// ---------- apresentador ----------
function comandoApresentador(d) {
  if (!d || typeof d !== 'object') return;
  const m = motor, ok = emJogo();
  switch (d.acao) {
    case 'entrou': break;
    case 'avancar': if (ok) m.avancar(); break;
    case 'pausar': if (ok) alternarPausa(); break;
    case 'certa': if (ok) m.validar(true); break;
    case 'errada': if (ok) m.validar(false); break;
    case 'anular': if (ok) m.anular(); break;
    case 'ajustar': if (m && atual === 'jogo' && TIMES.includes(d.time) && Number.isFinite(d.delta)) m.ajustar(d.time, Math.trunc(d.delta)); break;
    case 'mudo': som.silenciar(); break;
  }
  enviarApresentador();
}
function enviarApresentador() {
  if (!sala.apresentadores.size) return;
  const e = motor?.e, p = e?.atual?.pergunta, vivo = atual === 'jogo' && e;
  sala.transmitir({ tipo: 'estado', nomes, mudo: som.mudo, jogo: vivo ? {
    fase: e.fase, pausado: e.pausado, placar: e.placar, etapa: e.atual ? T.etapa(e, motor.numero) : '', vez: e.vez, replay: T.fraseReplay(e),
    pergunta: p?.pergunta, alternativas: p?.alternativas, correta: p?.correta, explicacao: p?.explicacao, categoria: p?.categoria, valor: e.atual?.valor,
    resta: e.pausado ? e.restante : e.timer ? Math.max(0, e.timer.fim - performance.now()) : null,
  } : null });
}
const alternarPausa = () => { pausaPorQueda = false; motor.e.pausado ? motor.retomar() : motor.pausar(); };

// ---------- partida ----------
function criarMotor(estado) {
  motor = new Motor({ banco, config, nomes: { ...nomes }, vistas, estado });
  motor.janela = entradas.janela;
  luzes = ligarLuzes(motor, entradas);
  motor.ouvir(aoEvento);
}
function comecar() {
  som.iniciar(); config = { ...config }; mem.por('config', config);
  pausaPorQueda = false; criarMotor(null); atual = 'jogo'; chaveJogo = '';
  try { motor.iniciar(); } catch (e) { avisar(e.message, 6000); irPara('configurar'); }
}
function continuar() {
  const s = mem.ler('partida', null);
  if (!s) return irPara('inicio');
  som.iniciar(); criarMotor(s); atual = 'jogo'; chaveJogo = ''; desenharJogo(); luzes.restaurar();
}
function guardar() { if (motor && !['inicio', 'fim'].includes(motor.e.fase)) mem.por('partida', motor.salvar()); }

const TINTA = (e) => e.fase === 'fim' ? e.campeao : ['resposta', 'erro', 'roubo'].includes(e.fase) ? e.vez : null;
function desenharJogo() {
  const e = motor.e;
  if (atual !== 'jogo') return;
  mostrarVirtuais();
  if (e.fase === 'fim') { if (chaveJogo !== 'fim') { chaveJogo = 'fim'; tela.innerHTML = T.fim(e); } }
  else {
    const tipo = ['preparar', 'aposta'].includes(e.fase) ? e.fase : 'pergunta';
    const chave = `${e.rodada}.${e.atual.pergunta.id}.${tipo}.${e.atual.tipo}.${tipo === 'pergunta' && e.fase === 'leitura'}`;
    if (chave.replace(/\.(true|false)$/, '') !== chaveJogo.replace(/\.(true|false)$/, '') || (chave.endsWith('true') && !chaveJogo.endsWith('true'))) tela.innerHTML = T.jogo(e, motor.numero);
    chaveJogo = chave;
    T.atualizarJogo(tela, e);
    T.pintarRelogio(tela, e, performance.now());
  }
  const tinta = e.pausado ? null : TINTA(e);
  if (tinta && e.fase === 'resposta') {     // a cor nasce no relógio, que faz o papel do buzzer
    const r = $('.relogio', tela)?.getBoundingClientRect();
    if (r?.width) { palco.style.setProperty('--x', `${r.x + r.width / 2}px`); palco.style.setProperty('--y', `${r.y + r.height / 2}px`); }
  }
  palco.dataset.tinta = tinta ?? 'nenhuma';
  const pz = $('#pausa');
  pz.hidden = !e.pausado;
  if (e.pausado) pz.innerHTML = `<h2>Pausa</h2><p>${pausaPorQueda ? 'Um controle perdeu a conexão. O jogo volta sozinho quando ele reconectar.' : `${esc(e.nomes.azul)} ${T.numero(e.placar.azul)}, ${esc(e.nomes.laranja)} ${T.numero(e.placar.laranja)}.`}</p><div class="bts"><button class="bt cheio" data-a="pausar">Continuar</button><button class="bt" data-a="controles-jogo">Controles</button><button class="bt" data-a="ajustes">Som e tela</button><button class="bt" data-a="encerrar">Encerrar partida</button></div>`;
  desenharBarra();
}
function aoEvento(tipo, d, e) {
  const s = (n, x) => som.tocar(n, x);
  switch (tipo) {
    case 'vista': vistas = [...vistas.filter(x => x !== d.id), d.id].slice(-Math.floor(banco.length * 0.7)); mem.por('vistas', vistas); return;
    case 'armar': return;
    case 'timer': return;
    case 'fase':
      avisouFim = false; ultimoTique = 0;
      if (d.fase === 'preparar') { s('abre'); som.musica('pergunta'); }
      if (d.fase === 'armado') s('armou');
      if (d.fase === 'aposta') { s('bonus'); som.musica('pergunta'); }
      if (d.fase === 'revelacao') som.musica('lobby');
      if (d.fase === 'fim') { mem.por('partida', null); som.musica(null); }
      break;
    case 'buzz': som.baixar(1200, 0.12); s(`buzz-${d.time}`); break;
    case 'erro': som.baixar(1000); s(d.motivo === 'tempo' ? 'tempo' : 'erro'); break;
    case 'roubo': s('roubo'); break;
    case 'revelar':
      if (d.tipo === 'ninguem') s('ninguem'); else if (d.tipo === 'erro') s('erro'); else if (d.deltas) s(Object.values(d.deltas).some(x => x > 0) ? 'acerto' : 'erro'); else { s('acerto'); if (d.bonus) setTimeout(() => s('bonus'), 380); }
      break;
    case 'bonus': s(d.ativo ? 'bonus' : 'pular'); break;
    case 'pular': s('pular'); avisar(`${e.nomes[d.time]} trocou a pergunta.`, 2200); break;
    case 'queimada': s('queimada'); avisar(`${e.nomes[d.time]} queimou: 1 s travado.`, 1800); break;
    case 'negado': s('negado'); break;
    case 'confirmou': s('confirma'); break;
    case 'aposta': s('passo', Math.min(24, e.apostas[d.time].valor / 50)); break;
    case 'anulada': s('pular'); avisar('Pergunta anulada. Placar e bônus voltaram.', 3000); break;
    case 'pausa': som.musica(null); break;
    case 'retomada': som.iniciar(); som.musica('pergunta'); break;
    case 'vitoria': s('vitoria'); festa(d.time); setTimeout(() => motor?.e.fase === 'fim' && atual === 'jogo' && som.musica('lobby'), 4200); break;
  }
  desenharJogo(); guardar(); enviarApresentador();
}

// ---------- batida: tempo da partida e tiques ----------
setInterval(() => {
  if (atual !== 'jogo' || !motor) return;
  motor.tick();
  const e = motor.e;
  if (e.pausado || !e.timer || !['resposta', 'roubo', 'final', 'armado', 'aposta'].includes(e.fase)) return;
  const resta = e.timer.fim - performance.now();
  if (resta <= 0) return;
  if (!avisouFim && resta < 3000 && ['resposta', 'roubo'].includes(e.fase)) { avisouFim = true; motor.emitir('ultimos', { ms: resta }); }
  const passo = resta < 1500 ? 250 : resta < 3000 ? 500 : 1000, n = Math.ceil(resta / passo) * 10000 + passo;    // acelera no fim
  if (n !== ultimoTique) { ultimoTique = n; som.tocar('tique', resta < 1500 ? 1 : resta < 3000 ? 0.6 : 0); }
}, 20);
(function quadro() { if (atual === 'jogo' && motor && !motor.e.pausado && motor.e.fase !== 'fim') T.pintarRelogio(tela, motor.e, performance.now()); requestAnimationFrame(quadro); })();
setInterval(() => { if (atual === 'controles') atualizarControles(); if (emJogo()) { guardar(); enviarApresentador(); } }, 1000);

function festa(time) {
  const c = $('#festa'), g = c.getContext('2d');
  if (ajustes.suave) return;
  c.width = palco.clientWidth; c.height = palco.clientHeight;
  const cores = time === 'azul' ? ['#E6E5E1', '#1D1E20', '#6D88FF'] : time === 'laranja' ? ['#E6E5E1', '#1D1E20', '#FFA27F'] : ['#1F4BFF', '#FF5A1F', '#1D1E20'];
  const u = c.width / 100, ds = Array.from({ length: 46 }, (_, i) => ({ x: Math.random() * c.width, y: -Math.random() * c.height * 1.2 - 40, r: u * (0.5 + Math.random() * 1.9), v: 0, cor: cores[i % 3], q: 0.45 + Math.random() * 0.25, n: 0 }));
  const t0 = performance.now(); let ant = t0;
  (function f(t) {
    const dt = Math.min(0.04, (t - ant) / 1000); ant = t; g.clearRect(0, 0, c.width, c.height);
    if (t - t0 > 9000 || atual !== 'jogo' || motor?.e.fase !== 'fim') return g.clearRect(0, 0, c.width, c.height);
    g.globalAlpha = Math.min(1, (9000 - (t - t0)) / 900);
    for (const d of ds) { d.v += c.height * 1.5 * dt; d.y += d.v * dt; if (d.y > c.height - d.r && d.v > 0 && d.n < 3) { d.y = c.height - d.r; d.v *= -d.q; d.n++; } g.fillStyle = d.cor; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fill(); }
    requestAnimationFrame(f);
  })(t0);
}

// ---------- navegação ----------
function irPara(nome) {
  atual = nome; palco.dataset.tinta = 'nenhuma'; $('#pausa').hidden = true; barra.hidden = true; mostrarVirtuais();
  const lugar = entradas.lugar;
  if (nome === 'inicio') { if (som.ctx) som.musica('lobby'); tela.innerHTML = T.inicio({ nomes, salva: !!mem.ler('partida', null), estados: Object.fromEntries(TIMES.map(t => [t, lugar[t] ? (lugar[t].conectado ? 'conectado' : 'reconectando…') : 'sem controle'])) }); }
  if (nome === 'controles') {
    assinatura = TIMES.map(t => (lugar[t] ? lugar[t].tipo + lugar[t].nome : '-')).join() + sala.apresentadores.size;
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const motivo = PREVIA ? 'Esta é a prévia: o pareamento funciona na versão publicada no GitHub Pages.' : temBluetooth() ? null : ios ? 'O Safari do iPhone não conversa com os controles MINIM. Abra este endereço no navegador Bluefy, ou use um PC ou Android como tela.' : 'Este navegador não tem Web Bluetooth. Use Chrome ou Edge no PC, ou Chrome no Android.';
    tela.innerHTML = T.controles({ nomes, lugar, bluetooth: temBluetooth() && !PREVIA, previa: PREVIA, motivo, apresentador: sala.apresentadores.size > 0, voltar: motor?.e.pausado ? 'jogo' : null });
  }
  if (nome === 'configurar') tela.innerHTML = T.configurar(config, categoriasDe(banco), disponiveis());
  if (nome === 'editor') tela.innerHTML = T.editor({ lista: filtrar(), total: banco.length, categorias: categoriasDe(banco), filtro });
  if (nome === 'editor' && PREVIA) $$('[data-a^=exportar]', tela).forEach(b => b.remove());      // a prévia não pode baixar arquivos
}
const disponiveis = () => banco.filter(p => config.niveis.includes(p.nivel) && (!config.categorias.length || config.categorias.includes(p.categoria))).length;
function mudarConfig(k, v) { config[k] = v; mem.por('config', config); const r = $('.rolar', tela)?.scrollTop ?? 0; irPara('configurar'); const n = $('.rolar', tela); if (n) n.scrollTop = r; }

const LIMITES = { perguntas: [3, 60, 1], tResposta: [3, 60, 1], tBuzz: [3, 60, 1], tLeitura: [1, 20, 1], bonus: [0, 6, 1], pular: [0, 3, 1] };
const filtro = { texto: '', nivel: '', categoria: '' };
const sem = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const filtrar = () => banco.filter(p => (!filtro.nivel || p.nivel === filtro.nivel) && (!filtro.categoria || p.categoria === filtro.categoria) && (!filtro.texto || sem(p.pergunta + ' ' + p.alternativas.join(' ')).includes(sem(filtro.texto))));
const salvarEdicoes = () => { mem.por('edicoes', edicoes); montarBanco(); };

function editar(id) {
  const p = banco.find(x => x.id === id) ?? { pergunta: '', alternativas: ['', '', '', ''], correta: 0, nivel: filtro.nivel || 'facil', categoria: filtro.categoria, explicacao: '' };
  abrirCaixa(T.formulario(p, categoriasDe(banco)));
  $('form', caixa).onsubmit = (ev) => {
    const acao = ev.submitter?.value, f = new FormData(ev.target);
    if (acao === 'cancelar') return;
    if (acao === 'excluir') { delete edicoes.mudadas[p.id]; if (base.some(b => b.id === p.id)) edicoes.removidas.push(p.id); avisar('Pergunta excluída.'); }
    else {
      const n = { id: p.id ?? novoId(new Set(banco.map(x => x.id))), pergunta: f.get('pergunta').trim(), alternativas: [0, 1, 2, 3].map(i => f.get('alt' + i).trim()), correta: Number(f.get('correta')), nivel: f.get('nivel'), categoria: f.get('categoria').trim(), explicacao: f.get('explicacao').trim() };
      const erros = validar(n);
      if (erros.length) { ev.preventDefault(); const e = $('[data-erro]', caixa); e.hidden = false; e.textContent = `Corrija antes de salvar: ${erros.join('; ')}.`; return; }
      edicoes.mudadas[n.id] = n; avisar('Pergunta salva.');
    }
    salvarEdicoes(); irPara('editor');
  };
}
function baixar(nome, texto, tipo) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: tipo })); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
function importarArquivo() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,.csv,application/json,text/csv';
  i.onchange = async () => {
    const f = i.files[0]; if (!f) return;
    try {
      const { boas, ruins } = importar(await f.text(), f.name), ids = new Set(banco.map(p => p.id));
      for (const p of boas) { if (!p.id) { p.id = novoId(ids); ids.add(p.id); } edicoes.mudadas[p.id] = p; edicoes.removidas = edicoes.removidas.filter(x => x !== p.id); }
      salvarEdicoes(); irPara('editor');
      abrirCaixa(`<h2>Importação concluída</h2><div class="pilha"><p>${boas.length} perguntas entraram no banco.</p>${ruins.length ? `<p>${ruins.length} linhas ficaram de fora:</p><p class="link">${ruins.slice(0, 12).map(r => `Linha ${r.linha}: ${esc(r.erros.join(', '))}`).join('<br>')}</p>` : ''}</div><div class="bts"><button class="bt cheio" data-a="fechar">Fechar</button></div>`);
    } catch { avisar('Não consegui ler o arquivo. Use o mesmo formato do JSON ou CSV exportado aqui.', 6000); }
  };
  i.click();
}

function abrirAjustes() {
  const chave = (k, r, d) => `<div class="campo"><span>${r}</span><div class="chips"><button class="chip" data-liga="${k}" aria-pressed="${!!ajustes[k]}">${ajustes[k] ? 'Ligado' : 'Desligado'}</button></div><small>${d}</small></div>`;
  abrirCaixa(`<h2>Som e tela</h2><div class="pilha">
    <label class="campo">Trilha<input type="range" min="0" max="1" step="0.05" data-vol="musica" value="${ajustes.musica}"></label>
    <label class="campo">Efeitos<input type="range" min="0" max="1" step="0.05" data-vol="efeitos" value="${ajustes.efeitos}"></label>
    ${TIMES.some(t => entradas.lugar[t]?.tipo === 'ble' && entradas.lugar[t].tem(RECURSO.FITA)) ? `<label class="campo">Brilho dos controles<input type="range" min="40" max="255" step="5" data-vol="brilho" value="${ajustes.brilho}"></label>` : ''}
    ${chave('suave', 'Modo suave', 'Sem piscadas fortes, na tela e nos controles')}${chave('contraste', 'Alto contraste', 'Fundo branco e texto preto')}${chave('fonte', 'Letras maiores', 'Para ver de mais longe')}${chave('virtuais', 'Controles na tela', 'Para testar por toque, sem hardware')}
    </div><div class="bts"><button class="bt cheio" data-a="fechar">Pronto</button><button class="bt" data-a="tela-cheia">Tela cheia</button></div>`);
}
const mostrarVirtuais = () => { const v = ajustes.virtuais && atual === 'jogo'; $('#virtuais').hidden = !v; document.body.classList.toggle('com-virtuais', v); };
function aplicarAjustes() {
  const r = document.documentElement;
  r.classList.toggle('contraste', ajustes.contraste); r.classList.toggle('fonte-grande', ajustes.fonte); palco.classList.toggle('suave', ajustes.suave);
  mostrarVirtuais(); som.volumes({ musica: ajustes.musica, efeitos: ajustes.efeitos }); mem.por('ajustes', ajustes);
}
const ajuda = () => abrirCaixa(`<h2>Como jogar</h2><div class="pilha"><p>A pergunta aparece. Quando a tela disser “Valendo!”, pode apertar. Quem apertar antes da hora fica 1 segundo travado.</p><p>O primeiro responde com A, B, C ou D. Se errar ou demorar, o outro time pode roubar.</p><p><b>+</b> na abertura da pergunta liga o bônus: o acerto vale o dobro, e o erro tira os pontos. <b>−</b> troca a pergunta antes do buzz.</p><p>Na rodada final, cada time aposta em segredo o quanto confia no palpite.</p><p><b>Teclado para testes.</b> Azul: Q aperta o buzzer, 1 a 4 respondem, W é + e E é −. Laranja: P, 7 a 0, O e I. Enter avança, Esc pausa, F abre a tela cheia, M tira o som.</p></div><div class="bts"><button class="bt cheio" data-a="fechar">Entendi</button></div>`);

function desenharBarra() {
  const e = motor?.e; barra.hidden = !emJogo(); if (barra.hidden) return;
  const resp = ['resposta', 'roubo'].includes(e.fase) && !e.pausado;
  const html = `<button data-a="pausar">${e.pausado ? 'Continuar' : 'Pausar'}</button><button data-a="avancar" ${e.pausado || ['resposta', 'roubo', 'arbitrando'].includes(e.fase) ? 'disabled' : ''}>Avançar</button><button data-a="certa" ${resp ? '' : 'disabled'}>Certa</button><button data-a="errada" ${resp ? '' : 'disabled'}>Errada</button><button data-a="anular">Anular</button><button data-a="placar">Placar</button><button data-a="mudo">${som.mudo ? 'Ligar som' : 'Sem som'}</button><button data-a="tela-cheia">Tela cheia</button>`;
  if (barra.innerHTML !== html) barra.innerHTML = html;
}
const abrirPlacar = () => { motor.pausar(); abrirCaixa(`<h2>Ajustar placar</h2><div class="pilha">${TIMES.map(t => `<div class="campo"><span>${esc(motor.e.nomes[t])}</span><div class="numero" data-placar="${t}"><button data-d="-50">−</button><output>${motor.e.placar[t]}</output><button data-d="50">+</button></div></div>`).join('')}</div><div class="bts"><button class="bt cheio" data-a="fechar">Pronto</button></div>`); };
const telaCheia = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});

const ACOES = {
  inicio: () => irPara('inicio'), configurar: () => irPara('configurar'), controles: () => irPara('controles'), 'controles-jogo': () => irPara('controles'), editor: () => irPara('editor'), ajustes: abrirAjustes, ajuda,
  'voltar-jogo': () => { atual = 'jogo'; chaveJogo = ''; Object.assign(motor.e.nomes, nomes); desenharJogo(); },
  continuar, jogar: comecar, revanche: comecar, padrao: () => { config = structuredClone(CONFIG_PADRAO); mem.por('config', config); irPara('configurar'); },
  pausar: alternarPausa, avancar: () => motor.avancar(), certa: () => motor.validar(true), errada: () => motor.validar(false), anular: () => motor.anular(), placar: abrirPlacar, encerrar: () => { motor.encerrar(); },
  mudo: () => { som.silenciar(); desenharBarra(); }, 'tela-cheia': telaCheia, fechar: () => caixa.close(),
  ble: (t) => conectarBle(t), soltar: (t) => entradas.liberar(t), identificar: (t) => entradas.enviar(t, montar.identificar(3)), trocar: () => { entradas.trocar(); irPara('controles'); },
  qr: (t) => { sala.abrir(); desenharQr(t); }, apresentador: () => { sala.abrir(); desenharQr('apresentador'); }, 'reabrir-sala': () => { sala.abrir(); desenharQr(caixa.dataset.qr); },
  nova: () => editar(null), importar: importarArquivo, 'exportar-json': () => baixar('perguntas.json', JSON.stringify({ versao: 1, perguntas: banco }, null, 1), 'application/json'), 'exportar-csv': () => baixar('perguntas.csv', paraCsv(banco), 'text/csv'),
  restaurar: () => abrirCaixa('<h2>Restaurar o banco original?</h2><p>As perguntas que você criou, editou ou importou serão apagadas deste navegador. Baixe o JSON antes, se quiser guardá-las.</p><div class="bts"><button class="bt cheio" data-a="restaurar-ja">Restaurar</button><button class="bt" data-a="fechar">Cancelar</button></div>'),
  'restaurar-ja': () => { edicoes = { mudadas: {}, removidas: [] }; salvarEdicoes(); caixa.close(); irPara('editor'); },
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b) return;
  som.iniciar();
  if (b.dataset.a) { ev.preventDefault(); return ACOES[b.dataset.a]?.(b.dataset.t); }
  if (b.dataset.ed) return editar(b.dataset.ed);
  if (b.dataset.liga) { const k = b.dataset.liga; ajustes[k] = !ajustes[k]; aplicarAjustes(); if (k === 'suave') entradas.configurar({ suave: ajustes.suave }); return abrirAjustes(); }
  if (b.dataset.d) { const t = b.parentElement.dataset.placar; motor.ajustar(t, Number(b.dataset.d)); $('output', b.parentElement).textContent = motor.e.placar[t]; return; }
  const n = b.closest('[data-num]')?.dataset.num;
  if (n) { const [min, max, p] = LIMITES[n]; return mudarConfig(n, Math.min(max, Math.max(min, config[n] + (b.textContent === '+' ? p : -p)))); }
  const c = b.closest('[data-chips]')?.dataset.chips, v = b.dataset.v;
  if (c === 'niveis') { const s = new Set(config.niveis); s.has(v) && s.size > 1 ? s.delete(v) : s.add(v); mudarConfig(c, NIVEIS.filter(x => s.has(x))); }
  else if (c === 'categorias') { const s = new Set(config.categorias); v === '*' ? s.clear() : s.has(v) ? s.delete(v) : s.add(v); mudarConfig(c, [...s]); }
  else if (c === 'rodadaFinal' || c === 'avancoAuto') mudarConfig(c, v === 'sim');
  else if (c) mudarConfig(c, Number(v));
});
document.addEventListener('input', (ev) => {
  const d = ev.target.dataset;
  if (d.nome) { nomes[d.nome] = ev.target.value.trim() || (d.nome === 'azul' ? 'Azul' : 'Laranja'); mem.por('nomes', nomes); }
  if (d.vol) { ajustes[d.vol] = Number(ev.target.value); aplicarAjustes(); if (d.vol === 'efeitos') som.tocar('confirma'); if (d.vol === 'brilho') entradas.configurar({ brilho: ajustes.brilho }); }
  if (d.f) { filtro[d.f] = ev.target.value; const l = filtrar(); $('[data-lista]').innerHTML = T.linhas(l); $('[data-total]').textContent = `${l.length} de ${banco.length} perguntas`; }
});

// ---------- teclado e controles na tela ----------
const digitando = (ev) => ev.target.closest?.('input, textarea, select') || caixa.open;
document.addEventListener('keydown', (ev) => {
  if (digitando(ev) || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const k = TECLADO[ev.code];
  if (k) { ev.preventDefault(); return entradas.toque({ time: k[0], botao: k[1], apertou: true, t: ev.timeStamp }); }
  if (ev.code === 'KeyF') return telaCheia();
  if (ev.code === 'KeyM') return ACOES.mudo();
  if (!emJogo()) return;
  if (ev.code === 'Enter' && !ev.target.closest('button')) motor.avancar();
  if (ev.code === 'Escape') alternarPausa();
});
document.addEventListener('keyup', (ev) => { const k = TECLADO[ev.code]; if (k) entradas.toque({ time: k[0], botao: k[1], apertou: false, t: ev.timeStamp }); });
$('#virtuais').innerHTML = TIMES.map(t => `<div class="${t}" data-virtual="${t}"><button data-v="-">−</button><button class="bz" data-v="buzzer" aria-label="Buzzer ${t}"></button><button data-v="+">+</button>${['A', 'B', 'C', 'D'].map(x => `<button data-v="${x}">${x}</button>`).join('')}</div>`).join('');
for (const [tipo, ap] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) $('#virtuais').addEventListener(tipo, (ev) => { const b = ev.target.closest('[data-v]'); if (!b) return; som.iniciar(); entradas.toque({ time: b.closest('[data-virtual]').dataset.virtual, botao: b.dataset.v, apertou: ap, t: ev.timeStamp }); });

let some; document.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'touch' && ev.type === 'pointermove') return; mostrarBarra(); }); document.addEventListener('pointerdown', (ev) => { if (!ev.target.closest('#virtuais')) mostrarBarra(); });
function mostrarBarra() { barra.classList.add('on'); palco.style.cursor = ''; clearTimeout(some); some = setTimeout(() => { barra.classList.remove('on'); if (atual === 'jogo') palco.style.cursor = 'none'; }, 2600); }

// a tela não apaga durante o jogo
let trava = null;
async function manterAcesa() { try { if (!trava || trava.released) trava = await navigator.wakeLock?.request('screen'); } catch { /* sem suporte */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') manterAcesa(); else guardar(); });
addEventListener('pagehide', guardar);

// ---------- partida do app ----------
aplicarAjustes();
try { base = (await (await fetch('dados/perguntas.json')).json()).perguntas; } catch { avisar('O banco de perguntas não carregou. Recarregue a página com internet.', 8000); }
montarBanco(); irPara('inicio'); manterAcesa();
if (!PREVIA && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
for (const c of await conhecidos()) { const t = entradas.livre(c.nome.endsWith('2') ? 'laranja' : 'azul'); entradas.ocupar(t, c); c.reconectar(); }
if (mem.ler('usouCelular', false)) sala.abrir();
const abrirOriginal = sala.abrir.bind(sala); sala.abrir = () => { mem.por('usouCelular', true); return abrirOriginal(); };
globalThis.minim = { get motor() { return motor; }, entradas, sala, som, get tela() { return atual; } };     // para testes no console
export { outro };
