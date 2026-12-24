// Banco de perguntas: sorteio, validação, importar e exportar.
export const NIVEIS = ['facil', 'medio', 'dificil'];
export const NOME_NIVEL = { facil: 'Fácil', medio: 'Médio', dificil: 'Difícil' };

export function embaralhar(lista, rnd = Math.random) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const semAcento = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export function validar(p) {
  const erros = [];
  if (!p.pergunta?.trim()) erros.push('falta o enunciado');
  const alts = p.alternativas ?? [];
  if (alts.length !== 4 || alts.some(a => !String(a ?? '').trim())) erros.push('são necessárias 4 alternativas');
  else if (new Set(alts.map(semAcento)).size !== 4) erros.push('há alternativas repetidas');
  if (!Number.isInteger(p.correta) || p.correta < 0 || p.correta > 3) erros.push('indique a alternativa correta');
  if (!NIVEIS.includes(p.nivel)) erros.push('nível deve ser fácil, médio ou difícil');
  if (!p.categoria?.trim()) erros.push('falta a categoria');
  return erros;
}

export function novoId(existentes) {
  let id;
  do id = 'u' + Math.random().toString(36).slice(2, 8); while (existentes.has(id));
  return id;
}

export const categoriasDe = (banco) => [...new Set(banco.map(p => p.categoria))].sort((a, b) => a.localeCompare(b, 'pt-BR'));

// Quantas perguntas de cada nível, da mais fácil à mais difícil.
export function distribuir(n, niveis) {
  const ordem = NIVEIS.filter(x => niveis.includes(x));
  const base = Math.floor(n / ordem.length), sobra = n % ordem.length;
  return ordem.flatMap((nv, i) => Array(base + (i < sobra ? 1 : 0)).fill(nv));
}

export function escolher(banco, { nivel, categoria, categorias, usadas, vistas, rnd = Math.random, evitar = [] }) {
  const livres = banco.filter(p => p.nivel === nivel && !usadas.has(p.id) && (categorias?.length ? categorias.includes(p.categoria) : true));
  const tentativas = [
    livres.filter(p => (!categoria || p.categoria === categoria) && !vistas.has(p.id) && !evitar.includes(p.categoria)),
    livres.filter(p => (!categoria || p.categoria === categoria) && !vistas.has(p.id)),
    livres.filter(p => !categoria || p.categoria === categoria),
    livres,
    banco.filter(p => !usadas.has(p.id)),
    banco,
  ];
  const grupo = tentativas.find(g => g.length);
  if (!grupo) return null;
  // sorteia a categoria antes da pergunta, para categorias grandes não dominarem
  const cat = embaralhar([...new Set(grupo.map(p => p.categoria))], rnd)[0];
  return embaralhar(grupo.filter(p => p.categoria === cat), rnd)[0];
}

export function comAlternativasSorteadas(p, rnd = Math.random) {
  const ordem = embaralhar([0, 1, 2, 3], rnd);
  return { ...p, alternativas: ordem.map(i => p.alternativas[i]), correta: ordem.indexOf(p.correta) };
}

// ---- CSV (separador ; ou , com aspas) ----
const COLUNAS = ['id', 'nivel', 'categoria', 'pergunta', 'A', 'B', 'C', 'D', 'correta', 'explicacao'];
const celula = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s) && !/^[+-]?[\d.,]+$/.test(s)) s = "'" + s; return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export function paraCsv(banco) {
  const linhas = banco.map(p => [p.id, p.nivel, p.categoria, p.pergunta, ...p.alternativas, 'ABCD'[p.correta], p.explicacao]);
  return '\ufeff' + [COLUNAS, ...linhas].map(l => l.map(celula).join(';')).join('\r\n');
}

function lerTabela(texto) {
  const t = texto.replace(/^\ufeff/, '');
  const cab = t.split(/\r?\n/, 1)[0];
  const sep = (cab.match(/;/g) ?? []).length >= (cab.match(/,/g) ?? []).length ? ';' : ',';
  const linhas = []; let l = [], c = '', aspas = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (aspas) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else aspas = false; } else c += ch; }
    else if (ch === '"' && c === '') aspas = true;
    else if (ch === sep) { l.push(c); c = ''; }
    else if (ch === '\n') { l.push(c.replace(/\r$/, '')); linhas.push(l); l = []; c = ''; }
    else c += ch;
  }
  if (c || l.length) { l.push(c); linhas.push(l); }
  return linhas.filter(x => x.some(y => y.trim()));
}

const normNivel = (s) => ({ facil: 'facil', medio: 'medio', dificil: 'dificil' })[semAcento(s ?? '')] ?? semAcento(s ?? '');

export function importar(texto, nome = '') {
  let brutas;
  if (/\.csv$/i.test(nome) || !/^\s*[[{]/.test(texto)) {
    const [cab, ...linhas] = lerTabela(texto);
    if (!cab) return { boas: [], ruins: [{ linha: 1, erros: ['arquivo vazio'] }] };
    const col = Object.fromEntries(cab.map((c, i) => [semAcento(c), i]));
    const v = (l, k) => (l[col[k]] ?? '').trim().replace(/^'(?=[=+\-@])/, '');
    brutas = linhas.map(l => {
      const c = v(l, 'correta').toUpperCase();
      return { id: v(l, 'id'), nivel: v(l, 'nivel'), categoria: v(l, 'categoria'), pergunta: v(l, 'pergunta'),
        alternativas: ['a', 'b', 'c', 'd'].map(k => v(l, k)), correta: 'ABCD'.includes(c) && c ? 'ABCD'.indexOf(c) : parseInt(c, 10) - 1, explicacao: v(l, 'explicacao') };
    });
  } else {
    const j = JSON.parse(texto);
    brutas = Array.isArray(j) ? j : j.perguntas ?? [];
  }
  const boas = [], ruins = [];
  brutas.forEach((p, i) => {
    const q = { id: p.id ? String(p.id) : '', nivel: normNivel(p.nivel), categoria: String(p.categoria ?? '').trim(), pergunta: String(p.pergunta ?? '').trim(),
      alternativas: (p.alternativas ?? []).map(a => String(a).trim()), correta: Number(p.correta), explicacao: String(p.explicacao ?? '').trim() };
    const erros = validar(q);
    erros.length ? ruins.push({ linha: i + 2, erros }) : boas.push(q);
  });
  return { boas, ruins };
}
