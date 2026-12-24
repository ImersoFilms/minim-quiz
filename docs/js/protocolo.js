// Protocolo MINIM. Quiz v1 - o mesmo do firmware (firmware/src/protocolo.h).
export const PROTO_VERSAO = 1;
export const UUID = {
  servico: '767ea790-cffb-4fb8-bf83-f75bb6d3e04d',
  eventos: '767ea791-cffb-4fb8-bf83-f75bb6d3e04d',
  comandos: '767ea792-cffb-4fb8-bf83-f75bb6d3e04d',
  info: '767ea793-cffb-4fb8-bf83-f75bb6d3e04d',
};
export const EV = { BUTTON: 1, STATUS: 2, SYNC_REPLY: 3, NOTICE: 4 };
export const CMD = { SYNC: 1, FX: 2, KEYS: 3, ARM: 4, DISARM: 5, IDENTIFY: 6, CONFIG: 7, RESEND: 8, SLEEP: 9 };
export const CFG = { BRILHO: 1, SONO: 2, SUAVE: 3, ID: 4 };
export const FX = { APAGADA: 0, CHEIA: 1, RESPIRA: 2, ERRO: 3, ACERTO: 4, CONTAGEM: 5, VITORIA: 6, IDENTIFICA: 7, LOBBY: 8, ROUBO: 9 };
export const BOTOES = ['buzzer', 'A', 'B', 'C', 'D', '+', '-'];
export const RECURSO = { FITA: 1, LEDS_TECLAS: 2, BATERIA: 4 };      // o que o controle diz ter montado
export const AVISO = { DORMIR: 1, OTA: 2, ID: 3, BATERIA: 4 };

const pacote = (n, f) => { const b = new Uint8Array(n); f(new DataView(b.buffer)); return b; };

export const montar = {
  sync: (token) => pacote(3, d => { d.setUint8(0, CMD.SYNC); d.setUint16(1, token, true); }),
  fx: (efeito, { brilho = 255, vel = 0, duracao = 0, inicio = 0 } = {}) => pacote(11, d => {
    d.setUint8(0, CMD.FX); d.setUint8(1, efeito); d.setUint8(2, brilho); d.setUint8(3, vel);
    d.setUint16(5, duracao, true); d.setUint32(7, inicio >>> 0, true);
  }),
  teclas: (mascara, modo = 1, brilho = 255) => pacote(4, d => { d.setUint8(0, CMD.KEYS); d.setUint8(1, mascara); d.setUint8(2, modo); d.setUint8(3, brilho); }),
  armar: (rodada, inicio) => pacote(6, d => { d.setUint8(0, CMD.ARM); d.setUint8(1, rodada & 255); d.setUint32(2, inicio >>> 0, true); }),
  desarmar: (rodada) => pacote(2, d => { d.setUint8(0, CMD.DISARM); d.setUint8(1, rodada & 255); }),
  identificar: (s = 3) => pacote(2, d => { d.setUint8(0, CMD.IDENTIFY); d.setUint8(1, s); }),
  config: (chave, valor) => pacote(4, d => { d.setUint8(0, CMD.CONFIG); d.setUint8(1, chave); d.setUint16(2, valor, true); }),
  reenviar: (seq) => pacote(3, d => { d.setUint8(0, CMD.RESEND); d.setUint16(1, seq, true); }),
  dormir: () => new Uint8Array([CMD.SLEEP]),
  // eventos: usados pelo celular que faz papel de controle
  botao: (seq, t, botao, apertou, mascara, rodada) => pacote(11, d => {
    d.setUint8(0, EV.BUTTON); d.setUint16(1, seq, true); d.setUint32(3, t >>> 0, true);
    d.setUint8(7, botao); d.setUint8(8, apertou ? 1 : 0); d.setUint8(9, mascara); d.setUint8(10, rodada);
  }),
  status: (seq, t, mv, pct, flags, rssi) => pacote(12, d => {
    d.setUint8(0, EV.STATUS); d.setUint16(1, seq, true); d.setUint32(3, t >>> 0, true);
    d.setUint16(7, mv, true); d.setUint8(9, pct); d.setUint8(10, flags); d.setInt8(11, rssi);
  }),
  respostaSync: (seq, tEnvio, token, tRecebido) => pacote(13, d => {
    d.setUint8(0, EV.SYNC_REPLY); d.setUint16(1, seq, true); d.setUint32(3, tEnvio >>> 0, true);
    d.setUint16(7, token, true); d.setUint32(9, tRecebido >>> 0, true);
  }),
};

const visao = (b) => b instanceof DataView ? b : b instanceof ArrayBuffer ? new DataView(b) : new DataView(b.buffer, b.byteOffset, b.byteLength);

export function lerEvento(bytes) {
  const d = visao(bytes);
  if (d.byteLength < 7) return null;
  const e = { tipo: d.getUint8(0), seq: d.getUint16(1, true), t: d.getUint32(3, true) };
  const n = d.byteLength;
  if (e.tipo === EV.BUTTON && n >= 11) return { ...e, botao: d.getUint8(7), apertou: d.getUint8(8) === 1, mascara: d.getUint8(9), rodada: d.getUint8(10) };
  if (e.tipo === EV.STATUS && n >= 12) {
    const pct = d.getUint8(9), f = d.getUint8(10);
    return { ...e, mv: d.getUint16(7, true), pct: pct === 255 ? null : pct, fraca: !!(f & 1), critica: !!(f & 2), rssi: d.getInt8(11) };
  }
  if (e.tipo === EV.SYNC_REPLY && n >= 13) return { ...e, token: d.getUint16(7, true), tRecebido: d.getUint32(9, true) };
  if (e.tipo === EV.NOTICE && n >= 9) return { ...e, codigo: d.getUint8(7), dado: d.getUint8(8) };
  return null;
}

export function lerComando(bytes) {
  const d = visao(bytes), n = d.byteLength;
  if (!n) return null;
  const tipo = d.getUint8(0);
  switch (tipo) {
    case CMD.SYNC: return n >= 3 ? { tipo, token: d.getUint16(1, true) } : null;
    case CMD.FX: return n >= 11 ? { tipo, efeito: d.getUint8(1), brilho: d.getUint8(2), vel: d.getUint8(3), duracao: d.getUint16(5, true), inicio: d.getUint32(7, true) } : null;
    case CMD.KEYS: return n >= 4 ? { tipo, mascara: d.getUint8(1), modo: d.getUint8(2), brilho: d.getUint8(3) } : null;
    case CMD.ARM: return n >= 6 ? { tipo, rodada: d.getUint8(1), inicio: d.getUint32(2, true) } : null;
    case CMD.DISARM: return { tipo };
    case CMD.IDENTIFY: return { tipo, segundos: n > 1 ? d.getUint8(1) : 3 };
    case CMD.CONFIG: return n >= 4 ? { tipo, chave: d.getUint8(1), valor: d.getUint16(2, true) } : null;
    case CMD.RESEND: return n >= 3 ? { tipo, seq: d.getUint16(1, true) } : null;
    case CMD.SLEEP: return { tipo };
  }
  return null;
}

export function lerInfo(bytes) {
  const d = visao(bytes);
  return { proto: d.getUint8(0), id: d.getUint8(1), firmware: `${d.getUint8(2)}.${d.getUint8(3)}.${d.getUint8(4)}`, recursos: d.getUint16(5, true) };
}
