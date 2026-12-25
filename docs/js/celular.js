// O celular imita o firmware: mesmos pacotes, mesmo relógio local em µs, mesmos efeitos.
import { montar, lerComando, CMD, FX, CFG } from './protocolo.js';
import { PEER, PREFIXO_SALA } from './opcoes.js';
import { carregarPeer } from './sala.js';

const $ = (s) => document.querySelector(s);
const q = new URLSearchParams(location.hash.slice(1));
const time = q.get('time') === 'laranja' ? 'laranja' : 'azul', sala = q.get('sala');
document.body.classList.add(time);
let aparelho; try { aparelho = sessionStorage.mqAparelho ??= Math.random().toString(36).slice(2); } catch { aparelho = Math.random().toString(36).slice(2); }

const local = (ms = performance.now()) => Math.floor(ms * 1000) % 4294967296;      // relógio de 32 bits, como no ESP32
let conn = null, seq = 0, rodada = 0, mascara = 0, suave = false, historico = [], peer = null, espera = 1000, vivo = 0;
const enviar = (b) => { if (conn?.open) conn.send(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };

// ---------- nome ----------
// Só pergunta quando o jogo aceita (&nome=1 no QR code). A TV ignora o mesmo nome repetido, então dá para reenviar a cada conexão
const guarda = (onde, k, v) => { try { return v === undefined ? globalThis[onde].getItem(k) : globalThis[onde].setItem(k, v); } catch { return null; } };
const pedeNome = q.has('nome'), doTime = time === 'azul' ? 'Time Azul' : 'Time Laranja', chaveNome = `mqNome.${sala}.${time}`;
let nome = pedeNome ? guarda('sessionStorage', chaveNome) : null;
const enviarNome = () => { if (nome !== null && conn?.open) conn.send(JSON.stringify({ nome })); };
function cabecalho() { const b = $('#time'); b.textContent = nome || doTime; b.disabled = !pedeNome; if (pedeNome) b.append(Object.assign(document.createElement('small'), { textContent: 'Trocar nome' })); }
function perguntar() { $('#nome').value = nome ?? guarda('localStorage', 'mqNome') ?? ''; $('#quem').hidden = false; }
$('#time').onclick = perguntar;
$('#quem').onsubmit = (e) => {
  e.preventDefault(); nome = $('#nome').value.replace(/\s+/g, ' ').trim().slice(0, 16);
  guarda('sessionStorage', chaveNome, nome); if (nome) guarda('localStorage', 'mqNome', nome);
  $('#nome').blur(); $('#quem').hidden = true; cabecalho(); enviarNome(); acesa();
};
cabecalho(); if (pedeNome && sala && nome === null) perguntar();

// ---------- luz ----------
let base = { fx: FX.LOBBY, t0: 0 }, temp = null, pendente = null;
const onda = (t, hz) => 0.5 - 0.5 * Math.cos(2 * Math.PI * hz * t);
function nivel({ fx, dur }, t) {
  switch (fx) {
    case FX.CHEIA: return 1;
    case FX.RESPIRA: return 0.15 + 0.85 * onda(t, 0.4);
    case FX.ERRO: return suave ? 0.6 * onda(t, 1) : (t * 6) % 1 < 0.5 ? 1 : 0;
    case FX.ACERTO: { const p = t % 0.9; return p < 0.08 ? 0.2 + 10 * p : 0.2 + 0.8 * Math.exp(-(p - 0.08) * 4); }
    case FX.CONTAGEM: { const tot = (dur || 3000) / 1000; return suave ? 1 - 0.85 * Math.min(1, t / tot) : (2 * t + 3 * t * t / tot) % 1 < 0.5 ? 1 : 0.15; }
    case FX.VITORIA: return 0.3 + 0.7 * onda(t, suave ? 0.5 : 2);
    case FX.IDENTIFICA: return suave ? onda(t, 1) : (t % 1 < 0.12 || (t % 1 > 0.24 && t % 1 < 0.36)) ? 1 : 0;
    case FX.LOBBY: return 0.35;
    case FX.ROUBO: return t < 0.8 ? onda(t, 2.5) : 1;
  }
  return 0.06;
}
const TEXTO = { [FX.RESPIRA]: 'Valendo!', [FX.CHEIA]: 'Sua vez', [FX.CONTAGEM]: 'Rápido!', [FX.ROUBO]: 'Roube!', [FX.VITORIA]: 'Vitória!' };
let textoAntes = null;
(function quadro() {
  const t = performance.now();
  if (pendente && t >= pendente.t0) { base = pendente; pendente = null; navigator.vibrate?.(30); }
  if (temp && t > temp.t0 + temp.dur) temp = null;
  const c = temp ?? base; $('#bz').style.setProperty('--l', nivel(c, Math.max(0, t - c.t0) / 1000).toFixed(3));
  const txt = TEXTO[base.fx] ?? ''; if (txt !== textoAntes) $('#bz').textContent = textoAntes = txt;
  requestAnimationFrame(quadro);
})();

function comando(bytes) {
  const chegou = local(), t = performance.now(), c = lerComando(bytes);
  vivo = t;
  if (!c) return bytes.byteLength === 1 && new Uint8Array(bytes)[0] === 0 ? recusado() : undefined;
  const adiante = (ini) => t + ((((ini - local(t)) % 4294967296) + 6442450944) % 4294967296 - 2147483648) / 1000;
  switch (c.tipo) {
    case CMD.SYNC: enviar(montar.respostaSync(seq, local(), c.token, chegou)); break;
    case CMD.FX: {
      const n = { fx: c.efeito, dur: c.duracao, t0: t };
      if (c.duracao && c.efeito !== FX.CONTAGEM) temp = n; else { base = n; temp = null; pendente = null; }
      if (c.efeito === FX.CHEIA || c.efeito === FX.ROUBO) navigator.vibrate?.(120);
      if (c.efeito === FX.ERRO) navigator.vibrate?.([60, 60, 60]);
      break;
    }
    case CMD.KEYS: document.querySelectorAll('.teclas button').forEach((b, i) => b.classList.toggle('luz', c.modo > 0 && !!((c.mascara >> i) & 1))); break;
    case CMD.ARM: rodada = c.rodada; base = { fx: FX.APAGADA, t0: t }; temp = null; pendente = { fx: FX.RESPIRA, t0: c.inicio ? adiante(c.inicio) : t }; break;
    case CMD.DISARM: base = { fx: FX.APAGADA, t0: t }; temp = pendente = null; break;
    case CMD.IDENTIFY: temp = { fx: FX.IDENTIFICA, t0: t, dur: c.segundos * 1000 }; navigator.vibrate?.([80, 80, 80]); break;
    case CMD.CONFIG: if (c.chave === CFG.SUAVE) suave = !!c.valor; break;
    case CMD.RESEND: historico.filter(h => ((h.seq - c.seq) << 16) >> 16 > 0).forEach(h => enviar(h.b)); break;
  }
}

// ---------- botões ----------
function toque(b, apertou, quando) {
  const i = Number(b.dataset.b); if (b.classList.contains('on') === apertou) return;
  b.classList.toggle('on', apertou); mascara = apertou ? mascara | (1 << i) : mascara & ~(1 << i);
  seq = (seq + 1) & 0xffff; const p = montar.botao(seq, local(quando), i, apertou, mascara, rodada);
  historico = [...historico, { seq, b: p }].slice(-16); enviar(p); if (apertou) navigator.vibrate?.(12);
}
const dedos = new Map();
addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-b]'); if (!b) return; e.preventDefault(); dedos.set(e.pointerId, b); toque(b, true, e.timeStamp); acesa(); });
for (const x of ['pointerup', 'pointercancel']) addEventListener(x, (e) => { const b = dedos.get(e.pointerId); if (b) { dedos.delete(e.pointerId); toque(b, false, e.timeStamp); } });
addEventListener('contextmenu', e => e.preventDefault());
$('#cheia').onclick = () => document.documentElement.requestFullscreen?.().catch(() => {});
let trava; async function acesa() { try { if (!trava || trava.released) trava = await navigator.wakeLock?.request('screen'); } catch { /* sem suporte */ } }

// ---------- conexão ----------
let parar = false;
function tapar(titulo, texto, botao) { $('#tapa').hidden = false; $('#titulo').textContent = titulo; $('#texto').textContent = texto; $('#de-novo').hidden = !botao; }
function recusado() { parar = true; $('#quem').hidden = true; tapar('Time ocupado', 'Outro controle já está neste time. Desconecte-o na tela de controles da TV.', true); }
function ligar() {
  if (parar) return;
  const c = conn = peer.connect(PREFIXO_SALA + sala, { reliable: true, serialization: 'raw', metadata: { papel: 'controle', time, aparelho } });
  c.on('open', () => { if (c !== conn) return; espera = 1000; vivo = performance.now(); $('#tapa').hidden = true; seq = (seq + 1) & 0xffff; enviar(montar.status(seq, local(), 0, 255, 0, 0)); enviarNome(); acesa(); });
  c.on('data', d => c === conn && comando(d));
  c.on('close', () => c === conn && caiu());
  c.on('error', () => c === conn && !c.open && caiu());
  setTimeout(() => { if (c === conn && !c.open) { c.close(); if (c === conn) caiu(); } }, 7000);      // negociação travada: começa outra
}
function caiu() { if (parar || !conn) return; conn = null; mascara = 0; tapar('Reconectando…', 'O jogo continua de onde parou.'); setTimeout(() => (peer.destroyed ? iniciar() : ligar()), espera); espera = Math.min(espera * 1.5, 6000); }
setInterval(() => { if (conn?.open && performance.now() - vivo > 12000) conn.close(); }, 3000);      // o jogo sincroniza a cada 5 s
async function iniciar() {
  parar = false;
  if (!sala) return tapar('Código incompleto', 'Leia de novo o QR code que aparece na TV.');
  tapar('Conectando…', 'Fique nesta página e na mesma rede Wi-Fi da TV.');
  try { await carregarPeer(); } catch (e) { return tapar('Sem conexão', e.message, true); }
  peer?.destroy(); peer = new Peer({ ...PEER, debug: 0 });
  peer.on('open', ligar);
  peer.on('disconnected', () => setTimeout(() => !peer.destroyed && peer.disconnected && peer.reconnect(), 1500));
  peer.on('error', (e) => { if (conn?.open) return; if (e.type === 'peer-unavailable') { conn = null; tapar('Sala não encontrada', 'Confira se o jogo está aberto na TV. Vou continuar tentando.', true); setTimeout(ligar, 3000); } else tapar('Não conectou', 'Verifique a internet deste celular.', true); });
}
$('#de-novo').onclick = iniciar;
iniciar();
