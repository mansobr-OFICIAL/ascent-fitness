// Marcos e histórico de um exercício (funções puras, sem DOM).
// Marco = primeiro levantamento e cada vez que a melhor série de um treino superou todas as anteriores.
// A medida da série depende do exercício: tempo (seg), carga (kg) ou, sem carga, repetições.
const DAY = 86400000;

export const TABS = [['dia', 'Hoje'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano'], ['tudo', 'Tudo']];
const SPAN = { dia: 1, semana: 7, mes: 30, ano: 365, tudo: Infinity };

/** Valor e unidade da série para comparar recordes. */
export function measure(ex, set) {
  if (ex?.time) return { v: +set.r || 0, u: 'seg' };
  if (+set.w > 0) return { v: +set.w, u: 'kg' };
  return { v: +set.r || 0, u: 'reps' };
}

const key = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };

/**
 * history: [{ date, sets }] (qualquer ordem; só séries de trabalho concluídas).
 * Retorna [{ type: 'first'|'record', date, v, u, delta? }] do mais novo ao mais antigo, dentro do período.
 */
export function marcos(history, ex, tab = 'mes', now = Date.now()) {
  const asc = [...history].filter((h) => h.sets?.length).sort((a, b) => a.date - b.date);
  const out = []; let best = null;
  for (const h of asc) {
    const top = h.sets.map((s) => measure(ex, s)).reduce((a, b) => (b.v > a.v ? b : a));
    if (!(top.v > 0)) continue;
    if (best == null) out.push({ type: 'first', date: h.date, v: top.v, u: top.u });
    else if (top.v > best) out.push({ type: 'record', date: h.date, v: top.v, u: top.u, delta: Math.round((top.v - best) * 100) / 100 });
    if (best == null || top.v > best) best = top.v;
  }
  const keep = (e) => (tab === 'dia' ? key(e.date) === key(now) : e.date > now - SPAN[tab] * DAY);
  return out.filter(keep).sort((a, b) => b.date - a.date);
}

/** Todas as séries feitas de um exercício, por treino, do mais novo ao mais antigo (inclui aquecimento e técnicas). */
export function fullHistory(sessions, exId) {
  const out = [];
  for (const s of [...sessions].sort((a, b) => b.date - a.date)) {
    for (const en of s.entries) {
      if (en.ex !== exId) continue;
      const sets = en.sets.filter((x) => x.done).map((x) => ({ w: x.w, r: x.r, rpe: x.rpe, warm: !!x.warm, tech: x.tech || null, x: x.x || [], p: x.p, pr: !!x.pr }));
      if (sets.length) out.push({ id: s.id, date: s.date, name: s.name, sets });
    }
  }
  return out;
}

/** Total levantado (kg × reps, com mini-séries) de uma lista de séries concluídas; aquecimento não conta. */
export const totalKg = (sets) => sets.filter((x) => !x.warm).reduce((a, x) => a + (+x.w || 0) * (+x.r || 0) + (x.x || []).reduce((b, m) => b + (+m.w || 0) * (+m.r || 0), 0), 0);
