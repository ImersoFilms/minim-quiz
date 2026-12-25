// Celular do apresentador: mostra e toca o vídeo do YouTube, e comanda a TV.
import { PEER, PREFIXO_SALA } from '../js/opcoes.js';
import { carregarPeer } from '../js/sala.js';
import { embaralhar } from '../js/banco.js';
import { LISTA } from './lista.js';
import { COMECO } from './mais.js';
import { NOMES, estilo } from './nomes.js';

const $ = (s) => document.querySelector(s), q = new URLSearchParams(location.hash.slice(1));
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ler = (k, p) => { try { return JSON.parse(localStorage.getItem('mq.mesa.' + k)) ?? p; } catch { return p; } }, por = (k, v) => { try { localStorage.setItem('mq.mesa.' + k, JSON.stringify(v)); } catch { /* sem espaço */ } };
let est = null, conn = null, peer = null, recusado = false, player = null, pronto = false, fase = null, somTocando = false, falhas = 0, tentou = false, manual = false;
let fila = ler('fila', []), pos = ler('pos', 0), carregado = null, montando = false;
const op = { genero: 'tudo', total: 10, trecho: 'pular', alt: 0, onde: 'pagina', links: '', ...ler('op', {}) };
let avanco = 0;                                 // 'Avançar 15 s' tocado antes da música
const comeco = () => (op.trecho === 'pular' ? COMECO[atual()?.id] ?? 45 : 0) + avanco, relogio = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const atual = () => fila[pos % Math.max(1, fila.length)];
// A TV fala a cada 2 s. Sem ouvir a TV há pouco, o comando espera na fila em vez de se perder
let ouvi = 0, espera = [];
const manda = (acao, x = {}) => {
  const d = { acao, ...x };
  if (conn?.open && performance.now() - ouvi < 5000) return conn.send(d);
  if (acao === 'entrou') return conn?.open && conn.send(d);
  espera = [...espera.filter(e => e.d.acao !== acao), { d, t: performance.now() }]; erro('Reconectando com a TV…');
};
const escoar = () => { const l = espera.filter(e => performance.now() - e.t < 25000); espera = []; l.forEach(e => conn.send(e.d)); };
const erro = (t) => { const e = $('#erro'); e.hidden = !t; e.textContent = t ?? ''; clearTimeout(erro.x); if (t) erro.x = setTimeout(() => (e.hidden = true), 9000); };

// ---------- vídeo ----------
const arrumar = (t) => { const b = String(t ?? ''), c = b.replace(/\([^()]*\)|\[[^\]]*\]/g, ' ').replace(/\b(clipe|v[ií]deo|[aá]udio) oficial\b|\b(ao vivo|legendado|com letra|full hd|hd|hq|4k)\b(?=\W*$)/gi, ' ').replace(/[\s\-–—|]+$/, ''); return (c.trim() || b).replace(/\s+/g, ' ').trim(); };
function separar(titulo, autor) {
  const bruto = arrumar(titulo), p = bruto.split(/\s+[-–—|]\s+/), canal = String(autor ?? '').replace(/\s*-\s*Topic$|VEVO$/i, '');
  return p.length > 1 ? { a: p[0], t: p.slice(1).join(' - ') } : { t: bruto, a: canal };
}
// Alternativas erradas: de outras músicas da mesma lista; sem os títulos, das músicas prontas
const titulos = new Map(), igual = (x, y) => x.t.toLowerCase() === y.t.toLowerCase();
async function titulo(id) {
  if (titulos.has(id)) return titulos.get(id);
  try { const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}`), j = await r.json(), m = separar(j.title, j.author_name); if (m.t) titulos.set(id, m); return m.t ? m : null; } catch { return null; }
}
function preparar() {
  const m = atual(); if (m && !m.t) titulo(m.id).then(() => desenhar(true));
   if (op.alt >= 0) embaralhar(fila.filter(m => !m.t && m.id !== atual()?.id)).slice(0, 4).forEach(m => titulo(m.id));
}
// O que já tocou não volta: nem como música, nem como alternativa
let tocadas = ler('tocadas', []), passou = ler('passou', []), vistas = [];
const nome = (x) => x.t.normalize('NFD').replace(/\([^)]*\)/g, '').replace(/[^a-z0-9]/gi, '').toLowerCase() || x.t;
function anotar() {
  const m = atual(), d = dados(); if (!m) return;
  tocadas = [...tocadas.filter(x => x !== m.id), m.id].slice(-400); por('tocadas', tocadas);
  if (d.t !== SEM) { passou = [...passou, nome(d)].slice(-80); por('passou', passou); }
}
function ajuda() {
  const m = atual(), certa = dados(); if (op.alt < 0 || !m || certa.t === SEM) return null;
  const conhecida = [...LISTA, ...NOMES].find(x => nome(x) === nome(certa) || x.a.toLowerCase() === certa.a.toLowerCase());
  const g = m.g ?? conhecida?.g, e = m.g ? estilo(m) : conhecida && estilo(conhecida);
  const propria = m.g ? [] : fila.filter(x => x.id !== m.id).map(x => x.t ? x : titulos.get(x.id)).filter(Boolean);
  const todas = [...LISTA, ...NOMES], doGenero = todas.filter(x => x.g === g), doEstilo = doGenero.filter(x => estilo(x) === e);
  const erradas = []; let mesmoArtista = 0;
  const pegar = (de, ate, rigor) => { for (const x of embaralhar(de)) {
    if (erradas.length >= ate) return;
    if (nome(x) === nome(certa) || erradas.some(y => nome(y) === nome(x))) continue;
    if (rigor > 0 && passou.includes(nome(x))) continue;
    if (rigor > 1 && vistas.includes(nome(x))) continue;
    if (x.a.toLowerCase() === certa.a.toLowerCase() && mesmoArtista++) continue;
    erradas.push({ t: x.t, a: x.a });
  } };
  for (const rigor of [2, 1]) { pegar(propria, 3, rigor); pegar(doEstilo, 2, rigor); pegar(doGenero.filter(x => estilo(x) !== 'natal' || e === 'natal'), 3, rigor); pegar(todas, 3, rigor); }
  pegar(todas, 3, 0); vistas = [...vistas, ...erradas.map(nome)].slice(-30);
  const lista = embaralhar([certa, ...erradas]); return { lista, correta: lista.indexOf(certa), atraso: op.alt * 1000 };
}
const SEM = 'Veja o título no vídeo';
function dados() {
  const m = atual() ?? {}; if (m.t) return { t: m.t, a: m.a ?? '' };
  let d = {}; try { d = player.getVideoData?.() ?? {}; } catch { /* ainda carregando */ }
  if (d.video_id && d.video_id !== m.id) d = {};
  const r = d.title ? separar(d.title, d.author) : titulos.get(m.id) ?? { t: '', a: '' }; return { t: r.t || SEM, a: r.a };
}
function carregar() { const m = atual(); if (!pronto || !m) return; clearTimeout(vigia); carregado = m.id; somTocando = false; tentou = false; manual = op.onde === 'app'; propaganda = false; avanco = 0; preparar(); player.cueVideoById({ videoId: m.id, startSeconds: comeco() }); }
// Ainda não tocou: aqui o seekTo daria play e contaria do zero, então recarrega em outro ponto
const novinha = () => fase === 'espera' && !somTocando && ![1, 2, 3].includes(player?.getPlayerState?.());
function adiante() { anotar(); pos++; if (pos >= fila.length) pos = 0; por('fila', fila); por('pos', pos); carregar(); }
function falhou(cod) {
  tentou = false; clearTimeout(vigia);
  const vaiPara = (t) => { falhas = 0; manual = true; desenhar(true); erro(t); };
  if (cod === 153) return vaiPara('O YouTube recusou o player nesta página. Abra o link no Chrome, fora de outros apps.');
  // 100, 101 e 150 são do vídeo (removido ou só no YouTube). Os outros, ou três seguidos, são do aparelho: melhor mostrar do que gastar a lista
  if (![2, 100, 101, 150].includes(cod) || ++falhas > 2 || fila.length <= 1) return vaiPara(cod ? `O YouTube não tocou aqui (erro ${cod}). Dá para continuar abrindo a música no app.` : 'O vídeo não começou. Se for anúncio, espere ou pule; ou abra a música no app.');
  erro(`Esse vídeo não toca fora do YouTube (erro ${cod}). Já troquei por outro.`); fila.splice(pos, 1); if (pos >= fila.length) pos = 0; por('fila', fila); por('pos', pos); carregar(); desenhar(true);
}
let vigia = 0, olho = 0, propaganda = false;
// Só vale quando a música anda de verdade: durante um anúncio o tempo do vídeo fica parado
function esperarMusica() {
  const id = carregado; let t0 = Infinity, n = 0; clearInterval(olho);
  olho = setInterval(() => {
    if (id !== carregado || !somTocando || fase !== 'espera') { propaganda = false; return clearInterval(olho); }
    const t = player.getCurrentTime?.() ?? 0; t0 = Math.min(t0, t);
    if (t > t0 + 0.05) { clearInterval(olho); propaganda = false; manda('tocando', { ajuda: ajuda() }); }
    else if (++n === 25) { propaganda = true; desenhar(true); }
  }, 100);
}
globalThis.onYouTubeIframeAPIReady = () => {
  player = new YT.Player('player', { width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0, origin: location.origin }, events: {
    onReady() { pronto = true; if (est?.jogo && !['lobby', 'fim'].includes(est.jogo.fase)) carregar(); desenhar(true); },
    onStateChange({ data }) {
      if (montando) return;
      if (data === 3) tentou = true;
      if (data === 1) { somTocando = true; falhas = 0; manual = false; clearTimeout(vigia); if (['resposta', 'arbitrando'].includes(fase)) return player.pauseVideo(); if (fase === 'espera') esperarMusica(); }
      if (data === 2 || data === 0) { somTocando = false; if (fase === 'tocando') manda('parou'); }
      desenhar(true);
    },
    onError({ data }) {
      if (montando) return;
      if (tentou) return falhou(data);
      // sem play: pode ser eco do erro do vídeo anterior. Se o título também não carregar, o vídeo não existe mais
      const id = carregado; setTimeout(() => { if (id === carregado && !tentou && fase === 'espera' && dados().t === SEM) falhou(data); }, 1500);
    },
    onAutoplayBlocked() { erro('Toque no play do próprio vídeo para começar.'); },
  } });
};
const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => erro('O YouTube não carregou. Verifique a internet.'); document.head.append(s);

async function montarFila() {
  const txt = op.links.trim();
  if (!txt) return embaralhar(LISTA.filter(m => op.genero === 'tudo' || m.g === op.genero || `${m.g}:${estilo(m)}` === op.genero));
  const achadas = [...txt.matchAll(/[?&]list=([\w-]+)/g)].map(m => m[1].replace(/^VL/, ''));
  const particular = achadas.some(x => /^(LL|WL|LM)$/.test(x)), mix = achadas.some(x => /^RD(?!CLAK)/.test(x)), listas = achadas.filter(x => !/^(LL|WL|LM)$|^RD(?!CLAK)/.test(x));
  const ids = [...txt.matchAll(/(?:[?&]v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/g)].map(m => m[1]);
  let todos = listas.length ? [] : ids;
  for (const list of listas) {
    montando = true;
    const antes = JSON.stringify(player.getPlaylist?.() ?? null);
    // Com a 1ª faixa bloqueada o YouTube devolve a playlist vazia: tenta abrir por outra faixa
    let achou = false;
    for (const index of [0, 1, 2, 5, 12, 25]) {
      player.cuePlaylist({ listType: 'playlist', list, index });
      for (let i = 0; i < 14 && !achou; i++) {
        await new Promise(r => setTimeout(r, 250)); const l = player.getPlaylist?.();
        if (l?.length && (JSON.stringify(l) !== antes || i > 11)) { todos.push(...l); achou = true; }   // no começo ainda vem a lista anterior
      }
      if (achou) break;
    }
    montando = false;
  }
  if (!todos.length) todos = ids;
  if (!todos.length) throw new Error(particular ? 'Músicas curtidas e Assistir mais tarde são particulares. Crie uma playlist pública ou não listada com elas.' : mix ? 'Esse link é de um Mix, que o YouTube não deixa abrir aqui. Use uma playlist normal.' : listas.length ? 'O YouTube não abriu essa playlist. Confira se ela é pública ou não listada; se for, tente outra.' : 'Não achei link de playlist nem de vídeo aí.');
  return embaralhar([...new Set(todos)].map(id => LISTA.find(m => m.id === id) ?? { id }));
}

// ---------- telas ----------
let chave = '';
function desenhar(forca) {
  if (!est) return;
  const j = est.jogo, k = JSON.stringify([j, est.times, pronto, somTocando, pos, op.genero, op.total, op.trecho, avanco, op.alt, op.onde, propaganda, manual]);
  if (!forca && k === chave) return; chave = k;
  const n = est.nomes, meio = $('#meio');
  if (j.fase === 'lobby' || j.fase === 'fim') {
    if (document.activeElement?.id === 'links') return;
    const chip = (c, v, r) => `<button data-op="${c}" data-v="${v}" aria-pressed="${String(op[c]) === String(v)}">${r}</button>`;
    meio.innerHTML = `<h1>${j.fase === 'fim' ? 'Fim de jogo. Outra?' : 'Monte a partida'}</h1><p class="q">${esc(n.azul)}: ${est.times.azul ? 'conectado' : 'sem celular'}. ${esc(n.laranja)}: ${est.times.laranja ? 'conectado' : 'sem celular'}.</p>
      <b>Lista pronta</b><div class="chips">${chip('genero', 'tudo', 'Misturado')}${chip('genero', 'br', 'Brasil')}${chip('genero', 'inter', 'Internacional')}${chip('genero', 'br:rock', 'Rock BR')}${chip('genero', 'br:sertanejo', 'Sertanejo')}${chip('genero', 'br:pagode', 'Pagode')}${chip('genero', 'br:pop', 'Pop BR')}${chip('genero', 'inter:retro', 'Flashback')}${chip('genero', 'inter:rock', 'Rock gringo')}${chip('genero', 'inter:pop', 'Pop gringo')}</div>
      <label><b>Ou use as suas</b><textarea id="links" placeholder="Cole o link de uma playlist do YouTube, ou vários links de vídeos">${esc(op.links)}</textarea></label>
      <b>Quantas músicas</b><div class="chips">${[5, 10, 15, 20].map(x => chip('total', x, x)).join('')}</div>
      <b>Começar o trecho</b><div class="chips">${chip('trecho', 'pular', 'Pular a introdução')}${chip('trecho', 'zero', 'Do início')}</div>
      <b>Alternativas A, B, C e D</b><div class="chips">${chip('alt', 0, 'Desde o início')}${chip('alt', 10, 'Após 10 s')}${chip('alt', -1, 'Sem')}</div>
      <b>Tocar a música</b><div class="chips">${chip('onde', 'pagina', 'Nesta página')}${chip('onde', 'app', 'No app do YouTube')}</div>
      <button class="g" data-a="comecar" ${pronto ? '' : 'disabled'}>${pronto ? 'Começar' : 'Carregando o YouTube…'}</button>`;
    return;
  }
  const m = dados(), bt = (a, r, c = '', x = '') => `<button class="${c}" data-a="${a}" ${x}>${r}</button>`;
  const principal = manual && j.fase === 'espera' ? `<a class="g" href="https://www.youtube.com/watch?v=${esc(atual()?.id)}${comeco() ? `&t=${comeco()}s` : ''}" target="_blank" rel="noopener">Abrir no YouTube</a>${bt('valendo', 'Valendo o buzz', 'g')}` : propaganda && j.fase === 'espera' ? bt('valendo', 'A música já começou', 'g') : j.fase === 'espera' ? bt('tocar', j.fora.length ? 'Continuar a música' : 'Tocar', 'g') : ['tocando', 'arbitrando'].includes(j.fase) ? bt(manual ? 'parar' : 'pausar', 'Pausar', 'g')
    : j.fase === 'resposta' ? `<div class="duas">${bt('certa', 'Certa', 'sim')}${bt('errada', 'Errada', 'nao')}</div>` : bt('proxima', j.numero >= j.total && j.placar.azul !== j.placar.laranja ? 'Ver o resultado' : 'Próxima música', 'g');
  const st = { espera: propaganda ? 'Anúncio: espere ou pule. Só vale quando a música começar' : 'Pronto para tocar', tocando: 'Valendo o buzz', arbitrando: 'Valendo o buzz', resposta: `${n[j.vez]} responde, valendo ${j.valor}${j.letra ? `. A certa é ${j.letra}` : ''}${j.tempo ? '. Tempo esgotado' : ''}${manual ? '. Pause no YouTube' : ''}`, revelacao: 'Resposta na TV' }[j.fase];
  meio.innerHTML = `<div><p class="q">${j.numero > j.total ? 'Desempate' : `Música ${j.numero} de ${j.total}`}. ${esc(st)}</p><h1>${esc(m.t)}</h1><p>${esc(m.a)}</p></div>${principal}
    ${j.fase !== 'revelacao' ? `<div class="duas">${bt('revelar', 'Ninguém sabe')}${bt('trocar', 'Trocar música')}</div>${['espera', 'tocando'].includes(j.fase) ? bt('pular15', novinha() ? `Avançar 15 s (começa em ${relogio(comeco())})` : 'Avançar 15 s no trecho') : ''}` : ''}
    ${['azul', 'laranja'].map(t => `<div class="pl ${t}"><span>${esc(n[t])}: ${j.placar[t]}</span><button data-t="${t}" data-d="-50">−50</button><button data-t="${t}" data-d="50">+50</button></div>`).join('')}
    ${bt('encerrar', 'Encerrar partida')}`;
}
function receber(d) {
  if (d.tipo === 'recusado') { recusado = true; $('#meio').innerHTML = '<h1>Código antigo</h1><p>Leia de novo o QR code do apresentador na TV.</p>'; return; }
  ouvi = performance.now(); if (espera.length) { escoar(); erro(null); }
  const antes = fase; est = d; fase = d.jogo.fase;
  if (pronto && fase !== antes) {
    if (['arbitrando', 'resposta', 'fim', 'lobby'].includes(fase)) player.pauseVideo?.();
    if (fase === 'espera' && d.jogo.retomar && antes === 'resposta' && !manual) player.playVideo();       // o outro time ouve mais um pouco
    if (fase === 'revelacao' && !manual) player.playVideo();
    if (fase === 'espera' && !antes) carregar();
  }
  desenhar();
}
addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
  if (b.dataset.op) { op[b.dataset.op] = ['genero', 'onde', 'trecho'].includes(b.dataset.op) ? b.dataset.v : Number(b.dataset.v); if (b.dataset.op === 'genero') { op.links = ''; } por('op', op); return desenhar(true); }
  if (b.dataset.d) return manda('ajustar', { time: b.dataset.t, delta: Number(b.dataset.d) });
  navigator.vibrate?.(15); const musica = dados();
  switch (a) {
    case 'comecar':
      op.links = $('#links')?.value ?? ''; por('op', op); b.disabled = true; b.textContent = 'Montando a lista…';
      try { fila = await montarFila(); const novas = fila.filter(m => !tocadas.includes(m.id)); fila = [...novas, ...fila.filter(m => !novas.includes(m)).sort((x, y) => tocadas.indexOf(x.id) - tocadas.indexOf(y.id))]; pos = 0; por('fila', fila); por('pos', 0); carregar(); manda('comecar', { total: op.total }); } catch (x) { montando = false; document.activeElement?.blur?.(); desenhar(true); erro(x.message); }
      break;
    case 'valendo': manda('tocando', { ajuda: ajuda() }); break;
    case 'parar': manda('parou'); break;
    case 'tocar': tentou = true; if (carregado !== atual()?.id) { carregar(); tentou = true; } player.playVideo(); clearTimeout(vigia); vigia = setTimeout(() => { if (!somTocando && fase === 'espera') falhou(0); }, 20000); if (somTocando) esperarMusica(); break;
    case 'pausar': player.pauseVideo(); break;
    case 'pular15': if (novinha()) { avanco += 15; if (!manual) player.cueVideoById({ videoId: atual().id, startSeconds: comeco() }); desenhar(true); break; } player.seekTo((player.getCurrentTime?.() ?? 0) + 15, true); break;
    case 'certa': case 'errada': case 'revelar': manda(a, { musica }); break;
    case 'proxima': player.pauseVideo(); manda('proxima'); adiante(); break;
    case 'trocar': player.pauseVideo(); manda('trocar'); adiante(); desenhar(true); break;
    case 'encerrar': if (b.dataset.certeza) manda('encerrar'); else { b.dataset.certeza = 1; b.textContent = 'Toque de novo para encerrar'; } break;
  }
});
addEventListener('input', (e) => { if (e.target.id === 'links') { op.links = e.target.value; por('op', op); } });

// ---------- conexão ----------
let ligando = 0;
function ligar() {
  if (recusado || !peer || peer.destroyed) return;
  if (peer.disconnected) { peer.reconnect(); return; }               // 'open' chama ligar de novo
  ligando = performance.now();
  const c = conn = peer.connect(PREFIXO_SALA + q.get('sala'), { reliable: true, serialization: 'json', metadata: { papel: 'apresentador', chave: q.get('chave') } });
  if (!c) return;
  c.on('data', (d) => c === conn && receber(d));
  c.on('open', () => { ouvi = ouvi || 1; });
  c.on('close', () => { if (c === conn) conn = null; });
}
// Voltou de outro app, trocou de rede, caiu: se a TV calou por 6 s, começa outra conexão
function vigiar() {
  if (recusado || document.visibilityState !== 'visible') return;
  const t = performance.now(); if (t - ouvi < 6000 || t - ligando < 6000) return;
  if (est) erro('Reconectando com a TV…');
  const velha = conn; conn = null; try { velha?.close(); } catch { /* já caiu */ }
  ligar();
}
const acesa = () => navigator.wakeLock?.request('screen').catch(() => {}); addEventListener('pointerdown', acesa, { once: true }); document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && acesa());
if (q.has('local')) {
  const canal = new BroadcastChannel('mq.musica');
  conn = { open: true, send: (d) => canal.postMessage({ mesa: d, chave: q.get('chave') }) };
  canal.onmessage = ({ data }) => data?.tv && receber(data.tv); manda('entrou');
} else try {
  await carregarPeer(); peer = new Peer({ ...PEER, debug: 0 }); peer.on('open', () => conn?.open || ligar()); setInterval(vigiar, 1000);
  peer.on('disconnected', () => setTimeout(() => !peer.destroyed && peer.disconnected && peer.reconnect(), 1500));
  peer.on('error', (e) => { if (e.type === 'peer-unavailable') { erro('Não achei a TV. Confira se o jogo está aberto nela.'); } else if (!conn?.open) erro('Não conectou. Verifique a internet deste celular.'); });
} catch (e) { erro(e.message); }
globalThis.mesa = { get fila() { return fila; }, get pos() { return pos; }, get player() { return player; }, get est() { return est; } };
