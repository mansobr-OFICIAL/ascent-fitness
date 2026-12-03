// Agenda semanal de rotinas (funções puras, sem DOM).
// Guardado: state.agenda = { days: [7 × id da rotina ou null], rest: [7 × true/false] }, índice 0 = segunda-feira.
// `rest` (opcional, 25/11/2026) é o descanso programado: o dia sem rotina pode estar vazio (nada decidido) ou ser descanso.
// Calculado: o que é o treino de hoje, o que já foi feito na semana, o que ficou pendente e o próximo dia.
// Uma rotina conta como feita na semana se houver um treino dela de segunda a domingo, em qualquer dia: quem
// fez Pernas na terça em vez de quarta não fica com Pernas pendente na quarta.

const DAY = 86400000;
export const DAY_NAMES = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
export const DAY_SHORT = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];

/** 0 = segunda ... 6 = domingo, no fuso do aparelho. */
export const dayIndex = (t) => (new Date(t).getDay() + 6) % 7;

export function weekStart(t) {
  const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - dayIndex(t));
  return d.getTime();
}
const dayStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

export const emptyAgenda = () => ({ days: [null, null, null, null, null, null, null] });

/** Valor de `setDay` para descanso programado. */
export const REST = 'descanso';
/**
 * Descanso programado de cada dia (7 × true/false). Dia com rotina nunca é descanso.
 * Descanso só existe quando a pessoa marca. Agenda de antes de 25/11/2026 não tem `rest`: os dias sem rotina, que a tela
 * mostrava como "Descanso", ficam sem plano, e cada um marca os seus descansos de novo (decisão do André, 25/11/2026).
 */
export function restDays(agenda) {
  const days = Array.isArray(agenda?.days) ? agenda.days : []; const r = Array.isArray(agenda?.rest) ? agenda.rest : null;
  return Array.from({ length: 7 }, (_, i) => !days[i] && !!r?.[i]);
}
/** O que há no dia `i`: 'treino' (rotina), 'descanso' (programado) ou 'vazio' (nem treino nem descanso). */
export const dayState = (agenda, i) => (agenda?.days?.[i] ? 'treino' : restDays(agenda)[i] ? 'descanso' : 'vazio');
/** Marca o dia `d`: id de rotina, REST (descanso programado) ou null (vazio). Devolve a agenda nova, já com `rest` gravado. */
export function setDay(agenda, d, v) {
  const days = Array.isArray(agenda?.days) ? agenda.days.slice(0, 7) : []; while (days.length < 7) days.push(null);
  const rest = restDays({ ...agenda, days });
  days[d] = v && v !== REST ? v : null; rest[d] = v === REST;
  return { ...(agenda && typeof agenda === 'object' ? agenda : {}), days, rest };
}

const strip = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const KEYS = [['segunda', 'seg'], ['terca', 'ter'], ['quarta', 'qua'], ['quinta', 'qui'], ['sexta', 'sex'], ['sabado', 'sab'], ['domingo', 'dom']];
const SUFFIX = /\s*[-–—:|/(]\s*([a-zà-ÿ]+)(?:[-\s]feira)?\s*\)?\s*$/i;

/** Dia indicado no fim do nome ("Peito - segunda", "Costas (ter)"). Retorna { day, clean } ou { day: null, clean: nome }. */
export function parseDaySuffix(name) {
  const s = String(name ?? '');
  const m = s.match(SUFFIX);
  if (m) {
    const w = strip(m[1]);
    const day = KEYS.findIndex(([full, short]) => w === full || w === short);
    const clean = s.slice(0, m.index).trim();
    if (day >= 0 && clean) return { day, clean };
  }
  return { day: null, clean: s };
}

/** Agenda inicial a partir dos sufixos de dia nos nomes (primeira rotina de cada dia ganha). */
export function agendaFromNames(routines) {
  const a = emptyAgenda();
  for (const r of routines || []) {
    const { day } = parseDaySuffix(r.name);
    if (day != null && !a.days[day]) a.days[day] = r.id;
  }
  return a;
}

/** Garante 7 posições e apaga referências a rotinas que não existem mais. Não muda nada que esteja certo. */
export function repairAgenda(agenda, routines) {
  const ids = new Set((routines || []).map((r) => r.id));
  const days = Array.isArray(agenda?.days) ? agenda.days.slice(0, 7) : [];
  while (days.length < 7) days.push(null);
  const ok = days.map((id) => (id && ids.has(id) ? id : null));
  // `rest` gravado: o dia de uma rotina apagada fica vazio (não vira descanso sozinho). Sem `rest`, nada é criado aqui.
  return { ...(agenda && typeof agenda === 'object' ? agenda : {}), days: ok, ...(Array.isArray(agenda?.rest) ? { rest: restDays({ days: ok, rest: agenda.rest }) } : {}) };
}

/** Rotinas cujo nome tem sufixo de dia: [{ id, from, to }]. */
export function nameSuggestions(routines) {
  return (routines || []).map((r) => ({ id: r.id, from: r.name, ...parseDaySuffix(r.name) }))
    .filter((x) => x.day != null).map(({ id, from, clean }) => ({ id, from, to: clean }));
}

/** Marca como descanso programado todos os dias sem plano. Devolve { agenda, n } (n = quantos dias mudaram; 0 = a mesma agenda). */
export function restAll(agenda) {
  let a = agenda; let n = 0;
  for (let d = 0; d < 7; d++) if (dayState(a, d) === 'vazio') { a = setDay(a, d, REST); n += 1; }
  return { agenda: a, n };
}

export const hasAgenda = (agenda) => !!agenda?.days?.some(Boolean);

/** Move o dia `from` para a posição `to` (os dias entre eles se deslocam), como no arrastar das listas. */
export function moveDay(agenda, from, to) {
  const mv = (a) => { const l = a.slice(); const [x] = l.splice(from, 1); l.splice(to, 0, x); return l; };
  return { ...agenda, days: mv(agenda.days), ...(Array.isArray(agenda.rest) ? { rest: mv(restDays(agenda)) } : {}) }; // o descanso programado anda junto com o dia
}

/**
 * Situação da semana.
 * slots: os 7 dias com { day, id, done, rest, como? } (como = nome do treino salvo como rotina nova que fez esse dia; rest = descanso programado; feito = já houve treino daquela rotina na semana; com a mesma rotina em
 * dois dias, os primeiros dias contam primeiro).
 * reason: 'hoje' (rotina do dia, ainda não feita), 'feito' (já treinou hoje), 'descanso' (dia sem rotina),
 * 'sequencia' (agenda vazia: segue a ordem da lista), 'vazio' (nenhuma rotina).
 * suggested: id da rotina sugerida para iniciar (null em 'feito'); pending: dias anteriores sem treino;
 * next: próximo dia, depois de hoje, com rotina ainda não feita.
 */
export function weekPlan({ agenda, routines, sessions, now = Date.now(), sequenceNext = null }) {
  const ids = new Set((routines || []).map((r) => r.id));
  const ws = weekStart(now); const today = dayIndex(now); const t0 = dayStart(now);
  const week = (sessions || []).filter((s) => s.date >= ws && s.date < ws + 7 * DAY);
  const fixed = repairAgenda(agenda, routines); const days = fixed.days; const rest = restDays(fixed);
  // treino salvo como rotina nova no fim (s.de = rotina de onde veio, 01/12/2026): vale para o dia da rotina de onde veio, com o
  // nome do que foi feito (slot.como), a não ser que a rotina nova também esteja na agenda
  const naAgenda = new Set(days.filter(Boolean));
  const count = {}; const como = {};
  for (const s of [...week].sort((a, b) => a.date - b.date)) {
    const k = s.de && !naAgenda.has(s.routineId) ? s.de : s.routineId; if (!k) continue;
    count[k] = (count[k] || 0) + 1; (como[k] ||= []).push(k !== s.routineId ? s.name : null);
  }
  const used = {};
  const slots = days.map((id, day) => {
    if (!id) return { day, id: null, done: false, rest: rest[day] };
    used[id] = (used[id] || 0) + 1; const done = used[id] <= (count[id] || 0); const nome = done && como[id][used[id] - 1];
    return { day, id, done, rest: false, ...(nome ? { como: nome } : {}) };
  });
  const trainedToday = week.filter((s) => s.date >= t0 && s.date < t0 + DAY);
  const pending = slots.filter((s) => s.id && s.day < today && !s.done);
  const next = slots.find((s) => s.id && s.day > today && !s.done) || null;
  const base = { slots, today, pending, next, trainedToday, restToday: rest[today], doneIds: Object.keys(count).filter((id) => ids.has(id)) };
  if (!ids.size) return { ...base, reason: 'vazio', suggested: null };
  if (!hasAgenda(agenda)) return { ...base, reason: trainedToday.length ? 'feito' : 'sequencia', suggested: trainedToday.length ? null : sequenceNext };
  if (trainedToday.length) return { ...base, reason: 'feito', suggested: null };
  const slot = slots[today];
  if (slot.id && !slot.done) return { ...base, reason: 'hoje', suggested: slot.id };
  // dia sem rotina (ou rotina de hoje já adiantada): sugere a pendente mais antiga, senão a próxima
  return { ...base, reason: 'descanso', suggested: pending[0]?.id || next?.id || null };
}

/** Ordem do seletor de rotina na tela Treino: sugerida, pendentes, próximas da semana, depois as outras. */
export function pickerOrder(plan, routines) {
  const out = []; const seen = new Set();
  const add = (id, tag) => { if (id && !seen.has(id) && routines.some((r) => r.id === id)) { seen.add(id); out.push({ id, tag }); } };
  const label = (s) => `${DAY_NAMES[s.day]}`;
  if (plan.suggested) add(plan.suggested, plan.reason === 'hoje' ? 'hoje' : 'sugerida');
  for (const s of plan.pending) add(s.id, `pendente (${label(s)})`);
  for (const s of plan.slots) if (s.id && s.day > plan.today && !s.done) add(s.id, label(s));
  for (const s of plan.slots) if (s.id && s.done) add(s.id, `feita na semana`);
  for (const r of routines) add(r.id, '');
  return out;
}
