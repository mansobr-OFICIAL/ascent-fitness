// Montar rotina por dias e número de exercícios (pedido do André, 17/11/2026). Funções puras, sem DOM.
// O app pergunta "quantos exercícios por treino" e "quantos dias"; daqui saem os treinos da semana:
//   - a divisão dos músculos pelos dias é coerente (empurrar, puxar, pernas, centro do corpo);
//   - o número de exercícios de cada músculo vem do total, do tamanho do músculo e dos escolhidos;
//   - o objetivo do perfil (hipertrofia, recomposição, definição) decide a divisão sem músculos escolhidos, a proporção de
//     exercícios compostos e as séries/repetições (engine.planFor);
//   - cada dia usa exercícios diferentes dos outros dias, quando o catálogo permite.
import * as E from './engine.js';
import { MUSCLES } from './data.js';

export const MAX_DAYS = 6;
export const DAYS = [1, 2, 3, 4, 5, 6];
/** Quantos exercícios por treino se pode escolher, por tipo de rotina. */
export const COUNTS = { forca: [3, 4, 5, 6, 8, 10], wod: [3, 4, 5, 6, 8], cardio: [1, 2, 3, 4, 5] };

/** Peso do músculo na divisão do total (grandes ganham mais exercícios). */
const W = { peito: 2, costas: 2, quadriceps: 2, ombros: 1.5, posterior: 1.5, gluteos: 1.5, biceps: 1, triceps: 1, trapezio: 1, panturrilha: 1, abdomen: 1, lombar: 1, antebraco: 1, adutores: 1, abdutores: 1, pescoco: 1 };
const GROUP = { peito: 'push', ombros: 'push', triceps: 'push', costas: 'pull', trapezio: 'pull', biceps: 'pull', antebraco: 'pull', lombar: 'pull', quadriceps: 'pernas', posterior: 'pernas', gluteos: 'pernas', panturrilha: 'pernas', adutores: 'pernas', abdutores: 'pernas', abdomen: 'core', pescoco: 'core' };
const GROUP_ORDER = ['push', 'pull', 'pernas', 'core'];
const weight = (m) => W[m] ?? 1;
const sumW = (ms) => ms.reduce((n, m) => n + weight(m), 0);
const LETTERS = 'ABCDEF';
/** Proporção de compostos por objetivo: quem quer definição pede mais exercícios que gastam mais energia. */
export const COMP_SHARE = { hipertrofia: 0.5, recomposicao: 0.6, definicao: 0.7 };

const names = (ms) => { const n = ms.map((m) => MUSCLES[m] || m); return n.length > 1 ? `${n.slice(0, -1).join(', ')} e ${n.at(-1)}` : n[0] || ''; };
const clip = (s) => (s.length > 48 ? `${s.slice(0, 47)}…` : s);

/* ---------- divisão dos dias ---------- */

const UPPER = ['peito', 'costas', 'ombros', 'biceps', 'triceps'];
const LOWER = ['quadriceps', 'posterior', 'gluteos', 'panturrilha', 'abdomen'];
const PUSH = ['peito', 'ombros', 'triceps']; const PULL = ['costas', 'trapezio', 'biceps']; const LEGS = ['quadriceps', 'posterior', 'gluteos', 'panturrilha'];
/** Divisão pronta quando nenhum músculo foi escolhido: [nome, músculos] por dia. */
const PRESETS = {
  1: [['Corpo inteiro', ['peito', 'costas', 'quadriceps', 'ombros', 'posterior', 'abdomen']]],
  2: [['Superior', UPPER], ['Inferior', LOWER]],
  3: [['Push', PUSH], ['Pull', PULL], ['Pernas', LEGS]],
  4: [['Peito e tríceps', ['peito', 'triceps']], ['Costas e bíceps', ['costas', 'biceps', 'trapezio']], ['Pernas', LEGS], ['Ombros e abdômen', ['ombros', 'abdomen']]],
  5: [['Peito e tríceps', ['peito', 'triceps']], ['Costas e bíceps', ['costas', 'biceps', 'trapezio']], ['Quadríceps e glúteos', ['quadriceps', 'gluteos', 'panturrilha']], ['Ombros e abdômen', ['ombros', 'abdomen']], ['Posterior e glúteos', ['posterior', 'gluteos', 'lombar']]],
  6: [['Push', PUSH], ['Pull', PULL], ['Pernas', LEGS], ['Push 2', PUSH], ['Pull 2', PULL], ['Pernas 2', LEGS]],
};

/** Divide os músculos escolhidos em `days` treinos coerentes (junta os grupos pequenos, parte os grandes, repete se faltar). */
function bucketsFor(muscles, days) {
  const g = {}; for (const m of muscles) (g[GROUP[m] || 'core'] ||= []).push(m);
  let b = GROUP_ORDER.filter((k) => g[k]).map((k) => g[k]);
  while (b.length > days) { // junta os dois mais leves
    const idx = b.map((x, i) => [sumW(x), i]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const [a, c] = [idx[0][1], idx[1][1]].sort((p, q) => p - q); b[a] = [...b[a], ...b[c]]; b.splice(c, 1);
  }
  while (b.length < days) { // parte o maior grupo em duas metades de peso parecido
    const i = b.map((x, k) => [x.length, sumW(x), k]).filter((x) => x[0] >= 2).sort((p, q) => q[0] - p[0] || q[1] - p[1])[0]?.[2];
    if (i == null) break;
    const sorted = [...b[i]].sort((p, q) => weight(q) - weight(p)); const A = []; const B = [];
    for (const m of sorted) (sumW(A) <= sumW(B) ? A : B).push(m);
    b.splice(i, 1, A, B);
  }
  for (let k = 0; b.length < days; k++) b.push(b[k % b.length]); // poucos músculos para tantos dias: repete, com outros exercícios
  return b;
}

/**
 * Os treinos da semana: [{ name, label, muscles }]. Com músculos escolhidos, a divisão segue eles; sem músculos, segue o
 * objetivo (recomposição e definição garantem o abdômen em algum dia).
 */
export function splitDays({ days = 1, muscles = [], goal = 'hipertrofia' } = {}) {
  const n = Math.min(MAX_DAYS, Math.max(1, Math.round(days) || 1));
  let list;
  if (muscles.length) { const b = bucketsFor([...new Set(muscles)], n); const seen = new Map(); list = b.map((ms) => { const t = (seen.get(ms) || 0) + 1; seen.set(ms, t); return [`${names(ms)}${t > 1 ? ` ${t}` : ''}`, ms]; }); }
  else {
    list = PRESETS[n].map(([name, ms]) => [name, [...ms]]);
    if (goal !== 'hipertrofia' && !list.some(([, ms]) => ms.includes('abdomen'))) list[list.length - 1][1].push('abdomen');
  }
  return list.map(([label, ms], i) => ({ label, muscles: ms, name: clip(n === 1 ? (muscles.length ? `Treino: ${label}` : label) : `${LETTERS[i]} · ${label}`) }));
}

/* ---------- quantos exercícios por músculo ---------- */

/** Reparte `count` exercícios entre os músculos: um para cada (os maiores primeiro se faltar) e o resto pelo peso, até 6 por músculo. */
export function allocate(muscles, count) {
  const ms = [...new Set(muscles)]; const total = Math.max(0, Math.round(count) || 0);
  if (!ms.length || !total) return [];
  const chosen = ms.length > total ? [...ms].sort((a, b) => weight(b) - weight(a) || ms.indexOf(a) - ms.indexOf(b)).slice(0, total) : ms;
  const q = new Map(chosen.map((m) => [m, 1]));
  for (let left = total - chosen.length; left > 0; left--) {
    const open = chosen.filter((m) => q.get(m) < 6); if (!open.length) break;
    // maior peso por exercício já dado; no empate, o músculo que tem menos exercícios
    const best = open.reduce((a, m) => { const r = weight(m) / q.get(m); const ra = weight(a) / q.get(a); return r > ra || (r === ra && q.get(m) < q.get(a)) ? m : a; });
    q.set(best, q.get(best) + 1);
  }
  return ms.filter((m) => q.has(m)).map((m) => [m, q.get(m)]);
}

/** Um treino de musculação: `count` exercícios nos músculos dados, compostos antes dos isoladores. */
export function planDay({ muscles, count, goal = 'hipertrofia', owned, exercises, opts = {}, exclude = [] }) {
  const alloc = allocate(muscles, count); const used = new Set(exclude); const share = COMP_SHARE[goal] ?? 0.5;
  const base = { ...opts, per: 0 };
  const picks = [];
  for (const [m, n] of alloc) {
    const got = E.buildRoutine(exercises, [m], owned, n, goal, { ...base, comp: Math.max(1, Math.round(n * share)), exclude: used });
    for (const it of got) { used.add(it.ex); picks.push({ ...it, m }); }
  }
  for (let again = true; again && picks.length < count;) { // faltou exercício em algum músculo: completa pelos maiores
    again = false;
    for (const [m] of [...alloc].sort((a, b) => weight(b[0]) - weight(a[0]))) {
      if (picks.length >= count) break;
      const [it] = E.buildRoutine(exercises, [m], owned, 1, goal, { ...base, exclude: used });
      if (it) { used.add(it.ex); picks.push({ ...it, m }); again = true; }
    }
  }
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const isComp = (p) => byId.get(p.ex)?.mechanic === 'compound';
  const ordered = [...picks.filter(isComp), ...picks.filter((p) => !isComp(p))];
  const covered = [...new Set(ordered.map((p) => p.m))];
  return { items: ordered.map(({ m, ...it }) => it), covered: muscles.filter((m) => covered.includes(m)), missing: [...new Set(muscles)].filter((m) => !covered.includes(m)) };
}

/**
 * A semana de musculação: [{ name, label, muscles, covered, missing, items }]. Cada dia evita os exercícios dos dias anteriores e
 * os de `avoid` (o "trocar" do assistente); se o catálogo não der, aceita repetir em vez de entregar um treino curto.
 */
export function planStrength({ days = 1, count = 6, muscles = [], goal = 'hipertrofia', owned, exercises, opts = {}, avoid = [] }) {
  const out = []; const taken = new Set(avoid);
  for (const d of splitDays({ days, muscles, goal })) {
    let best = null;
    for (const ex of [new Set(taken), new Set(avoid), new Set()]) {
      const r = planDay({ muscles: d.muscles, count, goal, owned, exercises, opts, exclude: ex });
      if (!best || r.items.length > best.items.length) best = r;
      if (best.items.length >= count) break;
    }
    best.items.forEach((it) => taken.add(it.ex));
    out.push({ ...d, ...best });
  }
  return out;
}

/* ---------- Wod ---------- */

const WOD_SLOTS = ['quadriceps', 'peito', 'costas', 'abdomen', 'gluteos', 'ombros', 'posterior', 'biceps', 'triceps', 'panturrilha'];
const WOD_EQUIP = ['halter', 'kettlebell', 'banco'];
export const WOD_NAME = { time: 'Wod', emom: 'EMOM', amrap: 'AMRAP' };

/** Um circuito de `count` exercícios que alternam os músculos (pernas, empurrar, puxar, centro...), por objetivo do perfil. */
export function planWod({ days = 1, count = 5, goal = 'hipertrofia', owned, exercises, avoid = [], kind = 'time' }) {
  const out = []; const used = new Set(avoid); const n = Math.min(MAX_DAYS, Math.max(1, Math.round(days) || 1));
  for (let d = 0; d < n; d++) {
    // um slot por exercício; se algum slot não tiver exercício disponível, a fila segue pelos próximos músculos (até duas voltas)
    const slots = Array.from({ length: Math.max(count, 1) + WOD_SLOTS.length }, (_, i) => WOD_SLOTS[(i + d * 2) % WOD_SLOTS.length]);
    const ids = []; const day = new Set();
    const score = (e) => (e.mechanic === 'compound' ? 2 : 0) + (e.cues ? 1 : 0)
      + (goal === 'definicao' ? (e.cat === 'plyometrics' ? 2 : 0) + (e.equip.length ? 0 : 1) : goal === 'recomposicao' ? (e.cat === 'plyometrics' ? 1 : 0) + (e.equip.some((q) => WOD_EQUIP.includes(q)) ? 1 : 0) : (e.equip.some((q) => WOD_EQUIP.includes(q) || q === 'barra') ? 2 : 0));
    const pool = (m, skip) => exercises.filter((e) => e.primary === m && ['strength', 'plyometrics'].includes(e.cat) && e.level !== 'expert' && !e.km
      && e.equip.every((q) => owned.includes(q) && (WOD_EQUIP.includes(q) || (q === 'barra' && goal === 'hipertrofia'))) && !day.has(e.id) && !skip.has(e.id))
      .sort((a, b) => score(b) - score(a) || a.nome.length - b.nome.length);
    for (const m of slots) {
      if (ids.length >= count) break;
      const pick = pool(m, used)[0] || pool(m, new Set(avoid))[0] || pool(m, new Set())[0];
      if (pick) { ids.push(pick.id); day.add(pick.id); }
    }
    ids.forEach((x) => used.add(x));
    const base = WOD_NAME[kind] || 'Wod';
    out.push({ name: n === 1 ? base : `${base} ${LETTERS[d]}`, label: base, ids });
  }
  return out;
}

/* ---------- Cardio ---------- */

/** Objetivo de cada dia de cardio: o primeiro é o escolhido; os outros alternam por objetivo do perfil (definição pede mais intervalado). */
export function cardioGoalFor(i, chosen, profileGoal) {
  if (i === 0 || chosen === 'livre') return chosen; // Livre: todos os dias iguais (a pessoa cronometra e digita no treino)
  return i % 2 === 1 ? (profileGoal === 'definicao' ? 'intervalado' : 'leve') : (profileGoal === 'hipertrofia' ? 'leve' : 'progressivo');
}

/** Os "para suar" do dia: `count - 1` exercícios (o 1 é só o cardio), variando de um dia para o outro e por objetivo. */
export function sweatFor(sweat, count, day = 0, goal = 'hipertrofia') {
  const n = Math.max(0, Math.round(count) - 1); if (!n) return [];
  const list = goal === 'definicao' ? sweat.map((x) => x.ex) : [...sweat.map((x) => x.ex)].reverse();
  return Array.from({ length: Math.min(n, list.length) }, (_, i) => list[(i + day * 2) % list.length]).filter((x, i, a) => a.indexOf(x) === i);
}

/* ---------- semana ---------- */

/** Dias da semana (0 = segunda) sugeridos para cada quantidade de treinos, com descanso entre eles. */
export const DEFAULT_WD = { 1: [2], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] };

/** Liga ou desliga um dia da semana; passando de `n` dias, sai o escolhido há mais tempo. */
export function toggleWd(wd, d, n) {
  if (wd.includes(d)) return wd.filter((x) => x !== d);
  const next = [...wd, d]; while (next.length > n) next.shift();
  return next;
}

/** Põe as rotinas `ids` (na ordem A, B, C) nos dias escolhidos, do mais cedo ao mais tarde; devolve a nova agenda e o que mudou. */
export function assignAgenda(agenda, ids, wd) {
  const days = Array.isArray(agenda?.days) ? agenda.days.slice(0, 7) : []; while (days.length < 7) days.push(null);
  const sorted = [...new Set(wd)].sort((a, b) => a - b); const set = [];
  ids.forEach((id, i) => { if (sorted[i] != null) { set.push({ day: sorted[i], id, was: days[sorted[i]] || null }); days[sorted[i]] = id; } });
  return { agenda: { ...(agenda && typeof agenda === 'object' ? agenda : {}), days }, set };
}
