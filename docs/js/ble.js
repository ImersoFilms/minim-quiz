// Controles MINIM. por Web Bluetooth, com reconexão automática.
import { UUID, lerInfo, PROTO_VERSAO } from './protocolo.js';
import { Controle } from './controle.js';

export const temBluetooth = () => !!navigator.bluetooth?.requestDevice;
const espera = (ms) => new Promise(r => setTimeout(r, ms));
const comPrazo = (p, ms, erro) => Promise.race([p, espera(ms).then(() => { throw new Error(erro); })]);

export async function parearBle() {
  const device = await navigator.bluetooth.requestDevice({
    filters: [{ services: [UUID.servico] }, { namePrefix: 'MINIM-QUIZ' }],
    optionalServices: [UUID.servico],
  });
  return criar(device);
}

// Onde o navegador permite lembrar dispositivos, reconecta sem perguntar.
export async function conhecidos() {
  try { return (await navigator.bluetooth?.getDevices?.() ?? []).filter(d => d.name?.startsWith('MINIM-QUIZ')).map(criar); } catch { return []; }
}

function criar(device) {
  let comandos = null, fila = Promise.resolve(), encerrado = false, tentando = false;

  const escrever = async (bytes) => {
    if (!comandos || !device.gatt.connected) throw new Error('sem conexão');
    const b = typeof bytes === 'function' ? bytes() : bytes;
    const f = comandos.writeValueWithoutResponse ?? comandos.writeValue;
    await comPrazo(f.call(comandos, b), 1500, 'escrita sem resposta');
  };
  const c = new Controle({
    tipo: 'ble', nome: device.name ?? 'MINIM-QUIZ',
    // o Bluetooth do navegador só aceita uma escrita por vez: tudo passa por uma fila
    enviar: (bytes) => { const p = fila.then(() => escrever(bytes)); fila = p.catch(() => {}); return p; },
  });

  c.abrir = async () => {
    const g = await comPrazo(device.gatt.connect(), 12000, 'O controle não respondeu. Aperte o buzzer para acordá-lo e tente de novo.');
    const s = await g.getPrimaryService(UUID.servico);
    const [ev, cmd, inf] = await Promise.all([UUID.eventos, UUID.comandos, UUID.info].map(u => s.getCharacteristic(u)));
    c.info = lerInfo(await inf.readValue());
    if (c.info.proto !== PROTO_VERSAO) throw new Error(`O firmware do controle usa o protocolo ${c.info.proto} e o jogo usa o ${PROTO_VERSAO}. Atualize o controle.`);
    c.nome = `MINIM-QUIZ-${c.info.id}`;
    comandos = cmd;
    ev.addEventListener('characteristicvaluechanged', e => c.receber(e.target.value));
    await ev.startNotifications();
    c.aoConectar();
  };
  c.reconectar = async () => {
    if (tentando || encerrado) return;
    tentando = true;
    for (let n = 0; !encerrado && !device.gatt.connected; n++) {
      await espera(Math.min(400 + n * 600, 4000));
      try { await c.abrir(); } catch { try { device.gatt.disconnect(); } catch { /* já estava fora */ } }
    }
    tentando = false;
  };
  c.fechar = () => { encerrado = true; c.encerrar(); try { device.gatt.disconnect(); } catch { /* idem */ } };
  device.addEventListener('gattserverdisconnected', () => {
    comandos = null;
    fila = Promise.resolve();
    if (encerrado) return;
    if (c.conectado) c.aoDesconectar();
    c.reconectar();
  });
  return c;
}
