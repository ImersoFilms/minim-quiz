// Sala por WebRTC (PeerJS): celulares como controle e celular do apresentador.
import { PEER, PREFIXO_SALA } from './opcoes.js';
import { Controle } from './controle.js';

const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const codigo = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => LETRAS[b % LETRAS.length]).join('');

export function carregarPeer() {
  if (globalThis.Peer) return Promise.resolve();
  return new Promise((ok, erro) => {
    const s = document.createElement('script');
    s.src = globalThis.MINIM_VENDOR ? globalThis.MINIM_VENDOR + 'peerjs.tv.js' : new URL('../vendor/peerjs.min.js', import.meta.url);
    s.onload = () => (globalThis.Peer ? ok() : erro(new Error('O navegador não aceitou o módulo de conexão.'))); s.onerror = () => erro(new Error('Não foi possível carregar o módulo de conexão.'));
    document.head.append(s);
  });
}

export class Sala {
  constructor({ guardada, aoMudar, aoControle, aoApresentador, ocupado, aoNome }) {
    Object.assign(this, { aoMudar, aoControle, aoApresentador, ocupado, aoNome });
    this.codigo = guardada?.codigo ?? codigo(6);
    this.chave = guardada?.chave ?? codigo(10);
    this.estado = 'fechada'; this.erro = null; this.apresentadores = new Set();
  }
  endereco(pagina, extra) {
    const u = new URL(pagina, location.href);
    u.search = ''; u.hash = new URLSearchParams({ sala: this.codigo, ...extra });    // no # para a chave não ir a servidor nenhum
    return u.href;
  }
  get linkAzul() { return this.endereco('controle.html', { time: 'azul' }); }
  get linkLaranja() { return this.endereco('controle.html', { time: 'laranja' }); }
  get linkApresentador() { return this.endereco('apresentador.html', { chave: this.chave }); }

  async abrir() {
    if (['abrindo', 'aberta'].includes(this.estado)) return;
    if (typeof RTCPeerConnection === 'undefined') return this.mudar('erro', 'Este navegador não consegue falar com os celulares (sem WebRTC).');
    this.mudar('abrindo');
    try { await carregarPeer(); } catch (e) { return this.mudar('erro', e.message); }
    const p = (this.peer = new Peer(PREFIXO_SALA + this.codigo, { ...PEER, debug: 0 }));
    const limite = setTimeout(() => { if (this.peer === p && this.estado === 'abrindo') { p.destroy(); this.mudar('erro', 'O servidor de pareamento não respondeu. Confira a internet da TV.'); } }, 15000);
    p.on('open', () => { clearTimeout(limite); this.mudar('aberta'); });
    p.on('connection', c => this.receber(c));
    p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => !p.destroyed && p.disconnected && p.reconnect(), 2000); });
    p.on('error', e => {
      if (e.type === 'peer-unavailable') return;
      const semRede = ['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type);
      if (e.type === 'unavailable-id') { p.destroy(); this.estado = 'fechada'; setTimeout(() => this.abrir(), 4000); return; }   // a sala anterior ainda está fechando
      if (this.estado !== 'aberta') { p.destroy(); this.mudar('erro', semRede ? 'Sem acesso à internet. O QR code precisa dela só para parear.' : `Falha ao abrir a sala (${e.type}).`); }
    });
  }
  mudar(estado, erro = null) { this.estado = estado; this.erro = erro; this.aoMudar(); }

  receber(conn) {
    const m = conn.metadata ?? {};
    conn.on('open', () => {
      if (m.papel === 'apresentador') {
        if (m.chave !== this.chave) { conn.send({ tipo: 'recusado' }); return setTimeout(() => conn.close(), 300); }
        this.apresentadores.add(conn);
        conn.on('data', d => this.aoApresentador(d));
        conn.on('close', () => { this.apresentadores.delete(conn); this.aoMudar(); });
        this.aoApresentador({ acao: 'entrou' }); this.aoMudar();
        return;
      }
      if (m.papel !== 'controle' || !['azul', 'laranja'].includes(m.time) || this.ocupado(m.time, m.aparelho)) {
        conn.send(new Uint8Array([0]).buffer);                // byte 0: lugar ocupado
        return setTimeout(() => conn.close(), 400);
      }
      const c = new Controle({
        tipo: 'celular', nome: 'Celular',
        enviar: async (b) => { const x = typeof b === 'function' ? b() : b; conn.send(x.buffer.slice(x.byteOffset, x.byteOffset + x.byteLength)); },
      });
      c.aparelho = m.aparelho;
      c.fechar = () => { c.encerrar(); conn.close(); };
      conn.on('data', d => { if (typeof d !== 'string') return c.receber(d); try { this.aoNome?.(m.time, c, String(JSON.parse(d).nome ?? '')); } catch { /* texto que não é do jogo */ } });
      const fim = () => c.conectado && c.aoDesconectar();
      conn.on('close', fim); conn.on('error', fim);
      conn.on('iceStateChanged', s => { if (s === 'disconnected' || s === 'failed') fim(); else if (s === 'connected' && !c.conectado && conn.open) c.aoConectar(); });
      this.aoControle(m.time, c);
      c.aoConectar();
    });
  }
  transmitir(estado) { for (const c of this.apresentadores) if (c.open) c.send(estado); }
}
