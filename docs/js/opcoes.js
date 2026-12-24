// Ajustes que raramente mudam.
// Servidor usado só para o celular e a TV se encontrarem. Vazio = servidor público gratuito do PeerJS.
// Para usar um próprio: { host: 'meu-servidor.com', port: 443, path: '/', secure: true }
export const PEER = globalThis.MINIM_PEER ?? {};
export const PREFIXO_SALA = 'minim-quiz-';
export const TECLADO = {
  KeyQ: ['azul', 'buzzer'], Digit1: ['azul', 'A'], Digit2: ['azul', 'B'], Digit3: ['azul', 'C'], Digit4: ['azul', 'D'], KeyW: ['azul', '+'], KeyE: ['azul', '-'],
  KeyP: ['laranja', 'buzzer'], Digit7: ['laranja', 'A'], Digit8: ['laranja', 'B'], Digit9: ['laranja', 'C'], Digit0: ['laranja', 'D'], KeyO: ['laranja', '+'], KeyI: ['laranja', '-'],
};
