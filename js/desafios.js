// Catálogo de desafios semanais (funções puras, sem DOM). Lista aprovada pelo André em 12/11/2026.
// Cada desafio tem nível (leve, médio, difícil), uma regra e a conta do progresso a partir dos treinos da semana.
// Os que dependem de histórico (pular corda, distância) só entram se a pessoa já fez algo parecido.
import { muscleSets } from './engine.js';
import { sessionWorkCount, setWeight } from './series.js';
import { jumpsOf } from './saltos.js';

const DAY = 86400000;
const idxDay = (t) => (new Date(t).getDay() + 6) % 7; // 0 = segunda
const workSets = sessionWorkCount; // o par D+E conta 1 série (js/series.js)
const doneSets = (e) => e.sets.filter((x) => x.done && !x.warm);
const finite = (v) => v !== '' && v != null && Number.isFinite(+v);

/** Oito grandes grupos do "Corpo inteiro". */
export const BIG8 = ['peito', 'costas', 'ombros', 'biceps', 'triceps', 'quadriceps', 'posterior', 'abdomen'];

/**
 * Números da semana (a partir de `w0`) usados pelos desafios novos.
 * extra: { measures, minSets } ; `counts` = treino que conta (mesmo critério do XP).
 */
export function weekFacts(sessions, w0, exercises, { measures = [], counts = () => true, conta = 'c' } = {}) {
  const mine = sessions.filter((s) => s.date >= w0 && s.date < w0 + 7 * DAY);
  const cs = mine.filter(counts);
  const dayList = [...new Set(cs.map((s) => idxDay(s.date)))].sort((a, b) => a - b);
  const earlier = sessions.filter((s) => s.date < w0).sort((a, b) => b.date - a.date);
  const seenBefore = new Set(earlier.flatMap((s) => s.entries.filter((e) => e.sets.some((x) => x.done)).map((e) => e.ex)));
  const weekEx = new Set(mine.flatMap((s) => s.entries.filter((e) => e.sets.some((x) => x.done)).map((e) => e.ex)));
  const muscles = muscleSets(mine, exercises, conta); // conta: 'antigo' nas semanas de antes da troca (js/challenges.js)
  let maxMuscleInSession = 0; let legSessions = 0;
  for (const s of mine) {
    const ms = muscleSets([s], exercises, conta);
    for (const v of Object.values(ms)) maxMuscleInSession = Math.max(maxMuscleInSession, v);
    // dia de perna: quadríceps, posterior ou glúteo com 1 série ou mais (o glúteo entrou com o peso dos auxiliares, 06/12/2026:
    // na elevação pélvica o posterior passou a contar 0,1, e um treino de glúteo continua sendo dia de perna)
    if (counts(s) && ((ms.quadriceps || 0) >= 1 || (ms.posterior || 0) >= 1 || (ms.gluteos || 0) >= 1)) legSessions++;
  }
  // treinos (dos que contam) com algum exercício nunca feito antes daquele treino (28/11/2026: "1 exercício novo em 3 treinos")
  let newSessions = 0; const seen = new Set(seenBefore);
  for (const s of [...mine].sort((a, b) => a.date - b.date)) {
    const ids = s.entries.filter((e) => e.sets.some((x) => x.done)).map((e) => e.ex);
    if (counts(s) && ids.some((id) => !seen.has(id))) newSessions++;
    ids.forEach((id) => seen.add(id));
  }
  // maior sequência de dias seguidos com treino (seg a dom)
  let run = 0; for (const d of dayList) { let n = 1; while (dayList.includes(d + n)) n++; run = Math.max(run, n); }
  // exercícios com carga maior que na última vez (antes da semana)
  let loadUp = 0;
  for (const id of weekEx) {
    const best = Math.max(0, ...mine.flatMap((s) => s.entries.filter((e) => e.ex === id).flatMap((e) => doneSets(e).map((x) => +x.w || 0))));
    const prev = earlier.find((s) => s.entries.some((e) => e.ex === id && doneSets(e).length));
    if (!prev || !(best > 0)) continue;
    const pb = Math.max(0, ...prev.entries.filter((e) => e.ex === id).flatMap((e) => doneSets(e).map((x) => +x.w || 0)));
    if (best > pb) loadUp++;
  }
  let km = 0; let cardioSec = 0; let rope = 0; let ropeEq = 0; let rpeSets = 0; let tech = 0; let warmSessions = 0;
  for (const s of mine) {
    let warm = false;
    for (const e of s.entries) {
      const ex = exercises[e.ex];
      for (const x of e.sets) {
        if (!x.done) continue;
        if (x.warm) { warm = true; continue; }
        if (finite(x.rpe)) rpeSets++;
        if (x.tech) tech += setWeight(x); // lado D ou E = meia série, como no resto
        if (ex?.cardio && ex.time) cardioSec += +x.r || 0;
        if (ex?.km && finite(x.km)) km += +x.km;
        if (ex?.en === 'Rope Jumping') { rope += +x.r || 0; ropeEq += jumpsOf(x); } // ropeEq: o duplo vale 2 (28/11/2026)
      }
    }
    if (warm && counts(s)) warmSessions++;
  }
  const g8 = BIG8.filter((m) => (muscles[m] || 0) >= 1).length;
  const complete = cs.filter((s) => s.planned > 0 && workSets(s) >= s.planned).length;
  return {
    sessions: cs.length, sets: mine.reduce((n, s) => n + workSets(s), 0), dayList, dayCount: dayList.length,
    consecutive: dayList.some((d) => dayList.includes(d + 1)) ? 2 : (dayList.length ? 1 : 0), run,
    weekend: dayList.some((d) => d >= 5) ? 1 : 0,
    maxSetsInSession: Math.max(0, ...cs.map(workSets)), maxMuscleInSession: Math.round(maxMuscleInSession * 10) / 10,
    muscles, distinct: Object.values(muscles).filter((v) => v >= 1).length, g8,
    newEx: [...weekEx].filter((id) => !seenBefore.has(id)).length, tech, loadUp, warmSessions, rpeSets, complete,
    longestMin: Math.floor(Math.max(0, ...mine.map((s) => (s.durationSec || 0) / 60))),
    measures: measures.filter((m) => m.date >= w0 && m.date < w0 + 7 * DAY).length,
    km: Math.round(km * 10) / 10, cardioMin: Math.floor(cardioSec / 60), rope, ropeEq,
    newSessions, legSessions, long30: cs.filter((s) => (s.durationSec || 0) >= 1800).length, sets12: cs.filter((s) => workSets(s) >= 12).length,
    maxMuscleWeek: Math.round(Math.max(0, ...Object.values(muscles)) * 10) / 10, g8x6: BIG8.filter((m) => (muscles[m] || 0) >= 6).length,
    pushPull: (muscles.peito || 0) >= 3 && (muscles.costas || 0) >= 3 ? 1 : 0,
    legs: (muscles.quadriceps || 0) >= 3 && (muscles.posterior || 0) >= 3 ? 1 : 0,
    anyLegs: (muscles.quadriceps || 0) >= 1 || (muscles.posterior || 0) >= 1 ? 1 : 0,
  };
}

/** O que a pessoa já fez antes da semana (decide se pular corda e distância entram no sorteio). */
export function historyFlags(sessions, w0, exercises) {
  const hist = sessions.filter((s) => s.date < w0);
  let rope = false; let km = false;
  for (const s of hist) for (const e of s.entries) {
    const ex = exercises[e.ex];
    if (ex?.en === 'Rope Jumping' && e.sets.some((x) => x.done)) rope = true;
    if (ex?.km && e.sets.some((x) => x.done)) km = true;
  }
  return { rope, km };
}

/* ---------- catálogo ---------- */

const plural = (n, a, b) => (n === 1 ? a : b);
// d: níveis em que pode sair; group: dois desafios do mesmo grupo não saem juntos; days: dias restantes mínimos.
// 28/11/2026, à tarde (André aprovou a tabela): a régua passou a ser a meta básica de 3 treinos por semana. Onde só o número
// subiu, a regra é a mesma (as semanas guardadas continuam com o alvo delas). Onde a regra mudou, o desafio ganhou um nome
// novo e o antigo ficou com d: [] (não sai mais): o XP dos desafios é recalculado de todas as semanas guardadas, então a
// regra antiga continua lendo as semanas antigas do mesmo jeito e o XP do passado não muda.
export const DEFS = {
  presenca: { d: ['leve'], group: 'dias', target: 3, days: 3, unit: 'treinos', text: (t) => `Conclua ${t} treinos`, val: (f) => f.sessions },
  seqcurta: { d: ['medio'], group: 'dias', target: 3, days: 3, unit: 'dias', text: (t) => `Treine ${t} dias seguidos`, val: (f) => f.run }, // era Leve com 2 (semanas antigas: 2 seguidos = sequência de 2)
  aquecimento: { d: ['leve'], group: 'tecnica', target: 3, days: 3, unit: 'treinos', text: (t) => `Faça aquecimento em ${t} treinos`, val: (f) => f.warmSessions },
  // 28/11/2026 (André): 1 treino ficava abaixo da meta básica de 3 treinos por semana ("muito leve"); agora são 3
  completo: { d: ['leve'], group: 'completo', target: 3, days: 3, unit: 'treinos', text: (t) => `Termine ${t} ${plural(t, 'treino', 'treinos')} com todas as séries planejadas`, val: (f) => f.complete },
  semana20: { scale: true, d: ['leve'], group: 'series', target: 36, days: 3, unit: 'séries', text: (t) => `Faça ${t} séries de trabalho na semana`, val: (f) => f.sets },
  fimsemana: { d: [], group: 'dias', target: 1, days: 1, unit: 'treino', text: () => 'Treine no sábado ou no domingo', val: (f) => f.weekend },
  tresmusculos: { d: ['leve'], group: 'variedade', target: 6, days: 2, unit: 'músculos', text: (t) => `Treine ${t} músculos diferentes`, val: (f) => f.distinct },
  novoex1: { d: [], group: 'novo', target: 1, days: 1, unit: 'exercício', text: () => 'Faça 1 exercício que você nunca fez', val: (f) => f.newEx },
  meiahora: { d: [], group: 'duracao', target: 30, days: 1, unit: 'min', text: () => 'Treine por pelo menos 30 minutos em um treino', val: (f) => f.longestMin },
  rpe: { scale: true, d: ['leve'], group: 'tecnica', target: 30, days: 3, unit: 'séries', text: (t) => `Anote o RPE em ${t} séries`, val: (f) => f.rpeSets },
  abdomen6: { scale: true, d: ['leve'], group: 'abdomen', target: 12, days: 2, unit: 'séries', text: (t) => `Faça ${t} séries de abdômen na semana`, val: (f) => f.muscles.abdomen || 0 },
  pernasdia: { d: [], group: 'pernas', target: 1, days: 1, unit: 'vez', text: () => 'Treine quadríceps ou posterior na semana', val: (f) => f.anyLegs },
  medida: { d: ['leve'], group: 'medida', target: 1, days: 1, unit: 'medição', text: () => 'Registre 1 medição na aba Corpo', val: (f) => f.measures },
  cardioleve: { scale: true, d: ['leve'], group: 'cardio', target: 60, days: 2, unit: 'min', text: (t) => `Acumule ${t} minutos de cardio na semana`, val: (f) => f.cardioMin },
  series12: { d: [], group: 'series', target: 12, days: 1, unit: 'séries', text: (t) => `Faça ${t} séries em um treino`, val: (f) => f.maxSetsInSession },
  musc9: { d: [], group: 'series', target: 9, days: 1, unit: 'séries', text: (t) => `Faça ${t} séries de um mesmo músculo em um treino`, val: (f) => f.maxMuscleInSession },
  equilibrio: { d: [], group: 'equilibrio', target: 1, days: 2, unit: 'feito', text: () => 'Treine peito e costas (3 séries de cada)', val: (f) => f.pushPull },
  pernas: { d: [], group: 'pernas', target: 1, days: 2, unit: 'feito', text: () => 'Treine quadríceps e posterior (3 séries de cada)', val: (f) => f.legs },
  variedade: { d: ['medio'], group: 'variedade', target: 9, days: 3, unit: 'músculos', text: (t) => `Treine ${t} músculos diferentes`, val: (f) => f.distinct },
  quebrar: { d: ['medio'], group: 'novo', target: 4, days: 3, unit: 'exercícios', text: (t) => `Faça ${t} exercícios que você nunca fez`, val: (f) => f.newEx },
  // 16/11/2026: 1 série era fácil demais para médio; o André pediu 5 na semana (2 dias de folga para caber em mais de um treino)
  tecnica: { d: ['medio'], group: 'tecnica', target: 5, days: 2, unit: 'séries', text: (t) => `Use rest-pause ou drop set em ${t} ${plural(t, 'série', 'séries')} na semana`, val: (f) => f.tech },
  constancia: { d: ['medio'], group: 'dias', target: 4, days: 4, unit: 'dias', text: (t) => `Treine em ${t} dias diferentes`, val: (f) => f.dayCount },
  fol5: { scale: true, d: ['medio'], group: 'cardio', target: 10, days: 2, gate: 'km', unit: 'km', text: (t) => `Corra ou pedale ${t} km na semana`, val: (f) => f.km },
  corpointeiro: { d: [], group: 'variedade', target: 8, days: 3, unit: 'grupos', text: () => 'Treine os 8 grandes grupos: peito, costas, ombros, bíceps, tríceps, quadríceps, posterior e abdômen', val: (f) => f.g8 },
  recordes5: { scale: true, d: ['dificil'], group: 'recordes', target: 8, days: 3, unit: 'recordes', text: (t) => `Bata ${t} recordes (exercícios ou Wod)`, val: (f, c, s) => s.records },
  metacheia: { d: ['dificil'], group: 'dias', target: 5, days: 5, unit: 'treinos', text: (t) => `Conclua ${t} treinos`, val: (f) => f.sessions },
  semfaltar: { d: ['dificil'], group: 'dias', target: 0, days: 0, unit: 'dias', text: (t) => `Treine nos ${t} dias da agenda e bata a meta`, val: (f, c) => (f.sessions >= (c.goal || 0) ? (c.days || []).filter((d) => f.dayList.includes(d)).length : Math.min((c.days || []).filter((d) => f.dayList.includes(d)).length, Math.max(0, c.target - 1))) },
  forca: { scale: true, d: ['dificil'], group: 'forca', target: 12, days: 3, unit: 'exercícios', text: (t) => `Aumente a carga em ${t} exercícios em relação à última vez`, val: (f) => f.loadUp },
  fol10: { scale: true, d: ['dificil'], group: 'cardio', target: 20, days: 2, gate: 'km', unit: 'km', text: (t) => `Corra ou pedale ${t} km na semana`, val: (f) => f.km },
  corda300: { scale: true, d: [], group: 'corda', target: 300, days: 2, gate: 'rope', unit: 'saltos', text: (t) => `Dê ${t} saltos de corda na semana`, val: (f) => f.rope },
  // ---- regras novas de 28/11/2026, à tarde (no lugar das que ficaram com d: []) ----
  fimsemana3: { d: ['leve'], group: 'dias', target: 3, days: 3, unit: 'treinos', text: (t) => `Faça ${t} treinos, um deles no sábado ou no domingo`, val: (f, c) => Math.min(f.sessions, f.weekend ? c.target : c.target - 1) },
  novo3: { d: ['leve'], group: 'novo', target: 3, days: 3, unit: 'treinos', text: (t) => `Faça 1 exercício novo em ${t} treinos diferentes`, val: (f) => f.newSessions },
  meiahora3: { d: ['leve'], group: 'duracao', target: 3, days: 3, unit: 'treinos', text: (t) => `Treine 30 minutos ou mais em ${t} treinos`, val: (f) => f.long30 },
  pernas2: { d: ['leve'], group: 'pernas', target: 2, days: 2, unit: 'treinos', text: (t) => `Treine pernas (quadríceps, posterior ou glúteos) em ${t} treinos da semana`, val: (f) => f.legSessions },
  series12x3: { d: ['leve', 'medio'], group: 'series', target: 3, days: 3, unit: 'treinos', text: (t) => `Faça 12 séries ou mais em ${t} treinos`, val: (f) => f.sets12 },
  musc18: { d: ['medio'], group: 'series', target: 18, days: 2, unit: 'séries', text: (t) => `Faça ${t} séries de um mesmo músculo na semana`, val: (f) => f.maxMuscleWeek },
  equilibrio9: { d: ['medio'], group: 'equilibrio', target: 9, days: 2, unit: 'séries', text: (t) => `Faça ${t} séries de peito e ${t} de costas na semana`, val: (f) => Math.min(f.muscles.peito || 0, f.muscles.costas || 0) },
  pernas9: { d: ['medio'], group: 'pernas', target: 9, days: 2, unit: 'séries', text: (t) => `Faça ${t} séries de quadríceps e ${t} de posterior na semana`, val: (f) => Math.min(f.muscles.quadriceps || 0, f.muscles.posterior || 0) },
  corpo6: { d: ['dificil'], group: 'variedade', target: 8, days: 3, unit: 'grupos', text: () => 'Faça 6 séries de cada um dos 8 grandes grupos: peito, costas, ombros, bíceps, tríceps, quadríceps, posterior e abdômen', val: (f) => f.g8x6 },
  // corda (André: "300 tá de bom tamanho. Pode ser 300 simples ou 150 duplo"): o salto duplo vale 2
  corda300d: { scale: true, d: ['dificil'], group: 'corda', target: 300, days: 2, gate: 'rope', unit: 'saltos', text: (t) => `Dê ${t} saltos de corda na semana (ou ${Math.ceil(t / 2)} duplos)`, val: (f) => f.ropeEq },
};

/**
 * Candidatos do catálogo para um nível. ctx: { daysLeft, flags: { rope, km }, agendaDays, goal }.
 * Só entram os que cabem nos dias que restam e cujo histórico necessário existe.
 */
export function candidates(level, ctx) {
  const out = [];
  for (const [key, d] of Object.entries(DEFS)) {
    if (!d.d.includes(level)) continue;
    if (ctx.daysLeft < (d.days || 0)) continue;
    if (d.gate && !ctx.flags?.[d.gate]) continue;
    if (key === 'semfaltar') {
      const left = (ctx.agendaDays || []).filter((x) => x >= 7 - ctx.daysLeft);
      if ((ctx.agendaDays || []).length < 2 || left.length !== (ctx.agendaDays || []).length) continue;
      out.push({ key, kind: key, group: d.group, target: ctx.agendaDays.length, extra: { days: [...ctx.agendaDays], goal: ctx.goal }, why: `A sua agenda tem ${ctx.agendaDays.length} dias de treino.` });
      continue;
    }
    const frac = ctx.frac ?? 1;
    out.push({ key, kind: key, group: d.group, target: d.scale ? Math.max(1, Math.ceil(d.target * frac)) : d.target, why: 'Do catálogo de desafios.' });
  }
  return out;
}

export const textOf = (c) => DEFS[c.kind]?.text(c.target);
export const unitOf = (c) => DEFS[c.kind]?.unit;
export const valueOf = (c, facts, stats) => DEFS[c.kind].val(facts, c, stats);
export { plural };
