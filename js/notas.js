// Anotações pessoais do exercício com data, hora e treino (pedido do André, 26/11/2026).
// Antes havia UM texto por exercício (st.notes[id]). Agora cada anotação é uma entrada própria em st.noteLog[id]:
// { id, ts (quando foi escrita, ms), text, treino? (nome do treino em andamento naquela hora) }. O texto antigo (st.notes[id])
// continua valendo e aparece como a anotação mais antiga, sem data. Funções puras, sem DOM, testadas em tests/notas.test.mjs.

export const MAX_TEXTO = 2000;
const dois = (n) => String(n).padStart(2, '0');

/** Limpa o texto: tira espaços das pontas e corta no limite. */
export const limpo = (t) => String(t ?? '').trim().slice(0, MAX_TEXTO);

/** "26/11, 18:40"; com o ano quando não é o ano de `now` ("26/11/2025, 18:40"). */
export function quando(ts, now = Date.now()) {
  const d = new Date(ts); if (Number.isNaN(d.getTime())) return '';
  const ano = d.getFullYear() !== new Date(now).getFullYear() ? `/${d.getFullYear()}` : '';
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}${ano}, ${dois(d.getHours())}:${dois(d.getMinutes())}`;
}
/** Etiqueta da anotação: "26/11, 18:40 · Treino de costas" (fora de treino: só a data e a hora). */
export const etiqueta = (n, now = Date.now()) => (n.ts ? `${quando(n.ts, now)}${n.treino ? ` · ${n.treino}` : ''}` : 'Sem data');

/** O registro consertado: só exercícios com lista, e só entradas com texto. Nunca lança erro com dado estranho. */
export function reparar(log) {
  const out = {}; if (!log || typeof log !== 'object' || Array.isArray(log)) return out;
  for (const [ex, l] of Object.entries(log)) {
    if (!Array.isArray(l)) continue;
    const ok = l.filter((n) => n && typeof n === 'object' && typeof n.text === 'string' && n.text.trim() && typeof n.id === 'string')
      .map((n) => ({ id: n.id, ts: Number.isFinite(+n.ts) ? +n.ts : 0, text: limpo(n.text), ...(typeof n.treino === 'string' && n.treino ? { treino: n.treino.slice(0, 60) } : {}) }));
    if (ok.length) out[ex] = ok;
  }
  return out;
}

/** Anotações do exercício, da mais nova para a mais antiga; o texto antigo (sem data) vem por último. */
export function listar(log, notes, ex) {
  const l = (log?.[ex] || []).slice().sort((a, b) => b.ts - a.ts);
  const antigo = typeof notes?.[ex] === 'string' && notes[ex].trim() ? [{ id: 'old', ts: 0, text: notes[ex], antigo: true }] : [];
  return [...l, ...antigo];
}

/** Novo registro com a anotação acrescentada (texto vazio: nada muda). `treino` = nome do treino em andamento, se houver. */
export function juntar(log, ex, id, text, ts, treino) {
  const t = limpo(text); if (!t) return log || {};
  const n = { id, ts, text: t, ...(treino ? { treino: String(treino).slice(0, 60) } : {}) };
  return { ...(log || {}), [ex]: [...(log?.[ex] || []), n] };
}
/** Troca o texto de uma anotação, mantendo o dia, a hora e o treino em que foi escrita. Texto vazio apaga. */
export function trocar(log, ex, id, text) {
  const t = limpo(text); const l = log?.[ex] || []; if (!l.some((n) => n.id === id)) return log || {};
  return t ? { ...log, [ex]: l.map((n) => (n.id === id ? { ...n, text: t } : n)) } : tirar(log, ex, id);
}
/** Registro sem a anotação `id`. */
export function tirar(log, ex, id) {
  const l = (log?.[ex] || []).filter((n) => n.id !== id); const out = { ...(log || {}) };
  if (l.length) out[ex] = l; else delete out[ex];
  return out;
}

/** O exercício tem alguma anotação (do registro novo ou o texto antigo)? Usado no filtro "Com notas" da busca. */
export const tem = (log, notes, ex) => (log?.[ex]?.length > 0) || (typeof notes?.[ex] === 'string' && notes[ex].trim() !== '');
