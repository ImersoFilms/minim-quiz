// Tela da TV: placar, buzz e revelação. O vídeo fica no celular do apresentador.
import { Motor, TIMES, outro } from './motor.js';
import { Entradas } from '../js/entradas.js';
import { Sala } from '../js/sala.js';
import { Som } from '../js/som.js';
import { montar, FX } from '../js/protocolo.js';
import { TECLADO } from '../js/opcoes.js';
import { $, esc, numero } from '../js/telas.js';

const mem = { ler(k, p) { try { return JSON.parse(localStorage.getItem('mq.' + k)) ?? p; } catch { return p; } }, por(k, v) { try { v === null ? localStorage.removeItem('mq.' + k) : localStorage.setItem('mq.' + k, JSON.stringify(v)); } catch { /* sem espaço */ } } };
const aj = { efeitos: 0.8, suave: false, contraste: false, ...mem.ler('ajustes', {}) };
document.documentElement.classList.toggle('contraste', aj.contraste); $('#palco').classList.toggle('suave', aj.suave);
// Nome escrito na TV vale para os dois jogos; o que vem do celular vale só aqui, até alguém escrever outro na TV
const daTv = { azul: 'Azul', laranja: 'Laranja', ...mem.ler('nomes', {}) }, quem = mem.ler('musica.quem', {}), nomes = {};
const nomear = (t) => { nomes[t] = quem[t]?.nome && !quem[t].tv ? quem[t].nome : daTv[t]; }; TIMES.forEach(nomear);
const som = new Som({ musica: 0.3, efeitos: aj.efeitos }), palco = $('#palco'), tela = $('#tela');
const avisar = (t, ms = 3500) => { const d = document.createElement('div'); d.textContent = t; $('#avisos').append(d); setTimeout(() => d.remove(), ms); };
const salvo = mem.ler('musica.partida', null);
const motor = new Motor({ nomes, estado: salvo });
motor.e.nomes = nomes;
const luz = (t, ...p) => p.forEach(x => entradas.enviar(t, x));

const entradas = new Entradas({
  aoToque(ev) { if (motor.e.fase === 'lobby') { $(`.porta.${ev.time}`)?.classList.toggle('on', ev.apertou); if (ev.apertou && ev.botao === 'buzzer') som.tocar(`buzz-${ev.time}`); } else motor.entrada(ev); },
  aoMudar: () => agendar(),
  aoCair: (t) => avisar(`O celular do ${nomes[t]} caiu. Reconectando sozinho…`, 5000),
  aoVoltar: (t) => { avisar(`${nomes[t]} conectado.`); luzes(t); },
});
const sala = new Sala({
  guardada: mem.ler('musica.sala', null),
  ocupado: (t, a) => { const c = entradas.lugar[t]; return !!c && c.conectado && c.aparelho !== a; },
  aoControle(t, c) { entradas.ocupar(t, c); setTimeout(() => entradas.aoVoltar(t, c), 80); },
  aoNome(t, c, bruto) {
    const nome = bruto.replace(/\s+/g, ' ').trim().slice(0, 16), ap = c.aparelho;
    if (entradas.lugar[t] !== c || (quem[t]?.ap === ap && quem[t].nome === nome)) return;
    quem[t] = { ap, nome }; mem.por('musica.quem', quem); nomear(t); desenhar(); transmitir();
  },
  aoApresentador: comando, aoMudar: () => agendar(),
});
mem.por('musica.sala', { codigo: sala.codigo, chave: sala.chave });
const link = { azul: sala.endereco('../controle.html', { time: 'azul', nome: 1 }), laranja: sala.endereco('../controle.html', { time: 'laranja', nome: 1 }), mesa: sala.endereco('mesa.html', { chave: sala.chave }) };

// Mesa aberta em outra aba deste mesmo navegador (link com &local=1): dispensa a rede.
const canal = globalThis.BroadcastChannel ? new BroadcastChannel('mq.musica') : { postMessage() {} };
canal.onmessage = ({ data }) => { if (data?.mesa && data.chave === sala.chave) comando(data.mesa); };

function comando(d) {
  if (!d || typeof d !== 'object') return;
  switch (d.acao) {
    case 'comecar': motor.comecar(Math.min(50, Math.max(1, Number(d.total) || 10))); break;
    case 'tocando': motor.tocando(ajudaLimpa(d.ajuda)); break;
    case 'parou': motor.parou(); break;
    case 'certa': motor.julgar(true, limpa(d.musica)); break;
    case 'errada': motor.julgar(false, limpa(d.musica)); break;
    case 'revelar': motor.revelar(limpa(d.musica)); break;
    case 'proxima': if (motor.e.fase === 'revelacao') motor.proxima(); break;
    case 'trocar': motor.trocar(); break;
    case 'ajustar': if (TIMES.includes(d.time) && Number.isFinite(d.delta)) motor.ajustar(d.time, Math.trunc(d.delta)); break;
    case 'encerrar': motor.terminar(); break;
    case 'lobby': motor.lobby(); break;
  }
  transmitir();
}
const ajudaLimpa = (a) => Array.isArray(a?.lista) && a.lista.length === 4 && [0, 1, 2, 3].includes(a.correta) ? { lista: a.lista.map(limpa), correta: a.correta, atraso: Math.max(0, Number(a.atraso) || 0) } : null;
const limpa = (m) => ({ t: String(m?.t ?? 'Música').slice(0, 120), a: String(m?.a ?? '').slice(0, 80) });
function transmitir() {
  const { fase, numero: n, total, placar, vez, fora, retomar, valor, replay, abertas, correta } = motor.e;
  const msg = { tipo: 'estado', nomes, times: Object.fromEntries(TIMES.map(t => [t, !!entradas.lugar[t]?.conectado])), jogo: { fase, numero: n, total, placar, vez, fora, retomar, valor, replay, letra: abertas ? 'ABCD'[correta] : '', tempo: fase === 'resposta' && !motor.e.timer } };
  sala.transmitir(msg); canal.postMessage({ tv: msg });
}

function luzes(so) {
  const e = motor.e;
  for (const t of so ? [so] : TIMES) {
    const fx = e.fase === 'tocando' ? (e.fora.includes(t) ? FX.APAGADA : FX.RESPIRA) : e.fase === 'resposta' ? (t === e.vez ? FX.CHEIA : FX.APAGADA) : e.fase === 'fim' && t === e.campeao ? FX.VITORIA : FX.LOBBY;
    luz(t, montar.fx(fx), montar.teclas(e.fase === 'resposta' && e.abertas && t === e.vez ? 15 & ~e.eliminadas.reduce((m, i) => m | 1 << i, 0) : 0));
  }
}
motor.ouvir((tipo, d, e) => {
  if (tipo === 'fase') {
    if (d.fase === 'tocando') codigos = false;
    luzes(); if (d.fase === 'espera' && !e.retomar) som.tocar('abre');
    if (d.fase === 'revelacao' && e.resultado) luz(e.resultado.time, montar.fx(FX.ACERTO, { duracao: 2700 }));
  }
  if (tipo === 'buzz') som.tocar(`buzz-${d.time}`);
  if (tipo === 'opcoes') som.tocar('confirma');
  if (tipo === 'erro') { som.tocar('erro'); luz(d.time, montar.fx(FX.ERRO, { duracao: 900 })); }
  if (tipo === 'tempo') som.tocar('tempo');
  if (tipo === 'revelar') som.tocar(d.resultado ? 'acerto' : 'ninguem');
  if (tipo === 'vitoria') som.tocar('vitoria');
  mem.por('musica.partida', ['lobby', 'fim'].includes(e.fase) ? null : e);
  desenhar(); transmitir();
});

let codigos = false;
const faltaMesa = () => sala.apresentadores.size === 0, falta = () => faltaMesa() || TIMES.some(t => !entradas.lugar[t]?.conectado);
// partida salva reaberta (ou outro aparelho): sem apresentador, os QR codes voltam sozinhos
setInterval(() => { faltou = motor.e.fase !== 'lobby' && motor.e.fase !== 'fim' && faltaMesa() ? faltou + 1 : 0; if (faltou === 8) { codigos = true; desenhar(); } }, 1000); let faltou = 0;
let marcado = 0; const agendar = () => { if (!marcado) marcado = requestAnimationFrame(() => { marcado = 0; if (codigos && !falta()) codigos = false; if (motor.e.fase !== 'fim') desenhar(); transmitir(); }); };
const qr = (u) => { const q = qrcode(0, 'M'); q.addData(u); q.make(); return `<div class="qr">${q.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div>`; };
const frase = (t, n) => { const m = Math.max(t.length / 2.2, ...t.split(/\s+/).map(x => x.length)); return `<div class="frase" style="--tam:${n ?? (m <= 8 ? 10 : m <= 12 ? 8 : m <= 18 ? 6.2 : 4.6)}">${esc(t)}</div>`; };

function desenhar() {
  const e = motor.e;
  palco.dataset.tinta = codigos ? 'nenhuma' : e.fase === 'resposta' ? e.vez : e.fase === 'fim' ? e.campeao ?? 'nenhuma' : 'nenhuma';
  if (e.fase === 'lobby' || codigos) {
    if (tela.contains(document.activeElement) && document.activeElement.dataset.nome) return;
    const aberta = sala.estado === 'aberta', corpo = (ok, u) => ok ? '<strong>Conectado</strong>' : aberta ? qr(u) : `<strong>${sala.estado === 'erro' ? 'Sem conexão' : 'Abrindo…'}</strong>`;
    const mesa = sala.apresentadores.size > 0;
    tela.innerHTML = `<section class="folha"><header><h1>Qual é a música?</h1><div style="display:flex;gap:.6em">${codigos ? '<button class="bt" data-a="lobby">Nova partida</button><button class="bt" data-a="voltar">Voltar à partida</button>' : '<a class="bt" href="../" style="text-decoration:none;color:inherit">Voltar ao Quiz</a>'}<button class="bt cheio" data-a="som">${som.ctx ? 'Tela cheia' : 'Ligar som e tela cheia'}</button></div></header>
      <div class="portas">${TIMES.map(t => { const ok = entradas.lugar[t]?.conectado; return `<div class="porta ${t}"><input data-nome="${t}" ${nomes[t].length > 11 ? 'style="font-size:1.5em"' : ''} aria-label="Nome do time" maxlength="16" value="${esc(nomes[t])}"><div class="casa">${corpo(ok, link[t])}</div><p>${ok ? 'Aperte o buzzer para testar.' : 'Leia com o celular e escreva seu nome.'}</p></div>`; }).join('')}
      <div class="porta"><h2>Apresentador</h2><div class="casa">${corpo(mesa, link.mesa)}</div><p>${mesa ? 'Escolha as músicas e comece pelo celular.' : 'Este celular toca o vídeo e vê a resposta.'}</p></div></div>
      <footer><p class="quieto">${sala.estado === 'erro' ? `${esc(sala.erro)} (${navegador})` : 'Ligue o celular do apresentador a uma caixa de som. Todos no mesmo Wi-Fi.'}</p>${sala.estado === 'erro' ? '<button class="bt cheio" data-a="abrir">Tentar de novo</button>' : ''}</footer></section>`;
    return;
  }
  if (e.fase === 'fim') {
    tela.innerHTML = `<section class="fim"><h1 style="--tam:${(e.campeao ? nomes[e.campeao] : 'Empate').length > 9 ? 10 : 16}">${e.campeao ? '<small>Vitória de</small>' : ''}${esc(e.campeao ? nomes[e.campeao] : 'Empate')}</h1><div class="quadro">${TIMES.map(t => `<div><span class="t"><i class="bola ${t}"></i>${esc(nomes[t])}</span><strong>${numero(e.placar[t])}</strong><dl><div style="grid-column:1/-1"><dt>Músicas certas</dt><dd>${e.acertos[t]}</dd></div></dl></div>`).join('')}</div><div class="bts"><button class="bt" data-a="lobby">Jogar de novo</button></div></section>`;
    return;
  }
  const n = (t) => nomes[t], livre = TIMES.find(t => !e.fora.includes(t)), r = e.resultado;
  const rp = e.replay && e.vez ? (e.replay.juntos ? 'Praticamente juntos!' : `${e.replay.ms} ms mais rápido!`) : '';
  const [a, b] = { espera: e.fora.length ? [`${n(livre)}, ainda dá!`, 'A música vai continuar'] : ['Preparem-se', 'O buzzer vale quando a música tocar'],
    tocando: ['Qual é a música?', e.fora.length ? `Só ${n(livre)} pode apertar` : 'Aperte o buzzer quando souber'], arbitrando: ['Qual é a música?', ''],
    resposta: [n(e.vez), `${!e.timer ? 'Tempo!' : e.abertas ? 'Aperte A, B, C ou D.' : 'Responda em voz alta.'} ${rp}`], revelacao: [e.musica?.t ?? '', e.musica?.a ?? ''] }[e.fase];
  const tam = e.abertas ? Math.max(...e.opcoes.map(o => o.t.length)) : 0;
  const alts = e.abertas ? `<div class="alts" style="--tam:${tam <= 26 ? 2.8 : tam <= 40 ? 2.3 : 1.8}">${e.opcoes.map((o, i) => `<div class="alt ${e.eliminadas.includes(i) ? 'fora' : ''} ${e.fase === 'revelacao' && i === e.correta ? 'certa' : ''}"><b>${'ABCD'[i]}</b><span>${esc(o.t)}<small>${esc(o.a)}</small></span></div>`).join('')}</div>` : '';
  tela.innerHTML = `<section class="jogo m ${e.abertas ? 'com' : ''}" data-fase="${e.fase}"><div class="topo">${TIMES.map((t, i) => (i ? `<div class="meio"><b>${e.numero > e.total ? 'Desempate' : `Música ${e.numero} de ${e.total}`}</b>${falta() ? '<button class="bt" data-a="codigos">QR codes</button>' : ''}</div>` : '') + `<div class="placar ${t}"><span class="nome">${esc(n(t))}</span><span class="pontos">${numero(e.placar[t])}</span><span class="usos">${e.fora.includes(t) ? 'errou esta' : `${e.acertos[t]} ${e.acertos[t] === 1 ? 'certa' : 'certas'}`}</span></div>`).join('')}</div>
    <div class="centro"><div class="fala">${e.fase === 'revelacao' ? `<div class="ganho">${r ? `<i class="bola ${r.time}"></i>+${r.ganho} ${esc(n(r.time))}` : 'Ninguém acertou'}</div>` : ''}${frase(a)}<div class="sub">${esc(b)}</div></div>
    <div class="relogio"><svg viewBox="0 0 100 100"><circle class="cup" cx="50" cy="50" r="39"/><circle class="fundo" cx="50" cy="50" r="46.5"/><circle class="arco" cx="50" cy="50" r="46.5" pathLength="100" stroke-dasharray="0 200"/></svg><output></output></div></div>${alts}</section>`;
  pintar();
}
function pintar() {
  const e = motor.e, o = $('.relogio output'); if (!o) return;
  const v = e.fase === 'resposta' || e.fase === 'revelacao' ? (e.resultado?.ganho ?? e.valor) : motor.valorAgora();
  let x = (motor.valorAgora() - 100) / 200, txt = String(v);
  if (e.fase === 'resposta') x = e.timer ? Math.max(0, (e.timer.fim - performance.now()) / 10000) : 0;
  if (e.fase === 'revelacao') { x = 1; if (!e.resultado) txt = '×'; }
  if (o.textContent !== txt) o.textContent = txt;
  const arco = $('.relogio .arco'); arco.setAttribute('stroke-dasharray', `${(x * 100).toFixed(1)} 200`); arco.style.visibility = x < .005 ? 'hidden' : '';
}
setInterval(() => motor.tick(), 20);
(function q() { pintar(); requestAnimationFrame(q); })();
setInterval(transmitir, 2000);
setInterval(() => sala.estado === 'erro' && typeof RTCPeerConnection !== 'undefined' && sala.abrir(), 12000);
const navegador = (navigator.userAgent.match(/(Chrome|Firefox|Version)\/\d+/) ?? ['navegador desconhecido'])[0].replace('/', ' ');

document.addEventListener('click', (ev) => {
  som.iniciar(); const a = ev.target.closest('[data-a]')?.dataset.a;
  if (a === 'som') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); som.tocar('confirma'); desenhar(); }
  if (a === 'abrir') sala.abrir(); if (a === 'lobby') { codigos = false; motor.lobby(); }
  if (a === 'codigos' || a === 'voltar') { codigos = a === 'codigos'; faltou = 9; desenhar(); }
});
document.addEventListener('input', (ev) => { const t = ev.target.dataset.nome; if (t) { daTv[t] = ev.target.value.trim() || (t === 'azul' ? 'Azul' : 'Laranja'); mem.por('nomes', daTv); if (quem[t]) { quem[t].tv = true; mem.por('musica.quem', quem); } nomear(t); transmitir(); } });
for (const [tipo, ap] of [['keydown', true], ['keyup', false]]) document.addEventListener(tipo, (ev) => {
  if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.target.closest?.('input')) return;
  if (ap) som.iniciar(); if (ap && ev.code === 'KeyF') document.documentElement.requestFullscreen?.().catch(() => {});
  const k = TECLADO[ev.code]; if (k) entradas.toque({ time: k[0], botao: k[1], apertou: ap, t: ev.timeStamp });
});
const acesa = () => navigator.wakeLock?.request('screen').catch(() => {}); document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && acesa()); acesa();
desenhar(); sala.abrir();
globalThis.musica = { motor, sala, entradas, link };
