// Músicas prontas. Cada id foi conferido no YouTube em 24/12/2026: existe e aceita player incorporado.
import { MAIS } from './mais.js';
const br = 'br', inter = 'inter', natal = 'natal';
export const LISTA = [
  ['ePjtnSPFWK8', 'Evidências', 'Chitãozinho & Xororó', br], ['zpzoG5KGaHg', 'Tempo Perdido', 'Legião Urbana', br], ['bvIMBVBRpJU', 'Pais e Filhos', 'Legião Urbana', br],
  ['umMIcZODm2k', 'Anna Júlia', 'Los Hermanos', br], ['j9tAJ3ZyLMY', 'Vou Deixar', 'Skank', br], ['FGViL3CYRwg', 'Show das Poderosas', 'Anitta', br],
  ['fnamLZb9itw', 'Ragatanga', 'Rouge', br], ['eCyMh-mZ1B0', 'Infiel', 'Marília Mendonça', br], ['RG5Pnz18q44', 'Ai Se Eu Te Pego', 'Michel Teló', br],
  ['FkXWfreN2QA', 'Mulher de Fases', 'Raimundos', br], ['-8_cHY2USwE', 'Não Quero Dinheiro', 'Tim Maia', br], ['efVH5sMcO1A', 'País Tropical', 'Jorge Ben Jor', br],
  ['1WjI3DLOk4c', 'Vira-Vira', 'Mamonas Assassinas', br], ['szts-5Zs5_8', 'Exagerado', 'Cazuza', br], ['H1Q2af138hs', 'Pro Dia Nascer Feliz', 'Barão Vermelho', br],
  ['0U7XHtE5EQE', 'Só Love', 'Claudinho & Buchecha', br], ['W6-Mjqsnio4', 'Vamo Pulá', 'Sandy & Junior', br], ['JRJj4z-prvM', 'Só os Loucos Sabem', 'Charlie Brown Jr.', br],
  ['aE22M4Aq-Uk', 'Sorte Grande (Poeira)', 'Ivete Sangalo', br], ['-YHMDNki67s', 'Whisky a Go-Go', 'Roupa Nova', br], ['CtkroI3zyuU', 'Emoções', 'Roberto Carlos', br],
  ['fJ9rUzIMcZQ', 'Bohemian Rhapsody', 'Queen', inter], ['djV11Xbc914', 'Take On Me', 'a-ha', inter], ['dQw4w9WgXcQ', 'Never Gonna Give You Up', 'Rick Astley', inter],
  ['Zi_XLOBDo_Y', 'Billie Jean', 'Michael Jackson', inter], ['oRdxUFDoQe0', 'Beat It', 'Michael Jackson', inter], ['1w7OgIMMRc4', "Sweet Child O' Mine", "Guns N' Roses", inter],
  ['hTWKbfoikeg', 'Smells Like Teen Spirit', 'Nirvana', inter], ['lDK9QqIzhwk', "Livin' on a Prayer", 'Bon Jovi', inter], ['qeMFqkcPYcg', 'Sweet Dreams', 'Eurythmics', inter],
  ['btPJPFnesV4', 'Eye of the Tiger', 'Survivor', inter], ['kJQP7kiw5Fk', 'Despacito', 'Luis Fonsi e Daddy Yankee', inter], ['JGwWNGJdvx8', 'Shape of You', 'Ed Sheeran', inter],
  ['OPf0YbXqDm0', 'Uptown Funk', 'Mark Ronson e Bruno Mars', inter], ['9bZkp7q19f0', 'Gangnam Style', 'PSY', inter], ['rYEDA3JcQqw', 'Rolling in the Deep', 'Adele', inter],
  ['pRpeEdMmmQ0', 'Waka Waka', 'Shakira', inter], ['xFrGuyw1V8s', 'Dancing Queen', 'ABBA', inter], ['fNFzfwLM72c', "Stayin' Alive", 'Bee Gees', inter],
  ['dvgZkm1xWPE', 'Viva la Vida', 'Coldplay', inter], ['bx1Bh8ZvH84', 'Wonderwall', 'Oasis', inter], ['PIb6AZdTr-A', 'Girls Just Want to Have Fun', 'Cyndi Lauper', inter],
  ['CS9OO0S5w2k', 'Y.M.C.A.', 'Village People', inter], ['4NRXx6U8ABQ', 'Blinding Lights', 'The Weeknd', inter], ['gJLIiF15wjQ', 'Wannabe', 'Spice Girls', inter],
  ['4fndeDfaWCg', 'I Want It That Way', 'Backstreet Boys', inter],
  ['CVeTf0MRB4E', 'Então É Natal', 'Simone', natal], ['E8gmARGvPlI', 'Last Christmas', 'Wham!', natal], ['aAkMkVFwAoo', 'All I Want for Christmas Is You', 'Mariah Carey', natal],
].map(([id, t, a, g]) => ({ id, t, a, g })).concat(MAIS);
