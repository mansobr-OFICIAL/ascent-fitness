// Fase 3: desafios semanais (funções puras, sem DOM). 3 por semana (Leve, Médio, Difícil), calibrados pelo histórico
// das 4 semanas anteriores. A lista de cada semana é gerada uma vez e guardada (st.challenges[segunda 0h]) para não
// mudar no meio da semana se a rotina ou a meta mudarem; o progresso e o XP são sempre recalculados dos treinos.
// Sem punição: desafio que não fecha só expira. Os números são escolhas de design, não ciência.
import { weekStart, recordsBySession, XP_RULES } from './gamify.js';
import { muscleSets } from './engine.js';
import { sessionWorkCount, treinoCount } from './series.js';
import * as D from './desafios.js';

const DAY = 86400000;
export const CH_VERSION = 1;
// O app informa o que não está nos treinos (medições e agenda) por uma função, para as contas continuarem puras.
let getCtx = () => ({ measures: [] });
export const setContext = (fn) => { getCtx = fn; };
export const CH_DIFFS = ['leve', 'medio', 'dificil'];
export const CH_LABEL = { leve: 'Leve', medio: 'Médio', dificil: 'Difícil' };
export const CH_XP = { leve: 40, medio: 70, dificil: 100 };
// Histórico mínimo para calibrar: 3 treinos e 2 semanas com treino nas 4 anteriores. Antes disso, kit inicial.
export const CH_MIN = { sessions: 3, activeWeeks: 2 };

/**
 * Conta das séries por músculo de uma semana de desafio. Peso dos auxiliares (06/12/2026): a semana que começou antes da troca
 * (`auxDesde`, gravado no aparelho na primeira abertura com a conta nova) continua com a conta antiga, auxiliar 0,5, para nenhum
 * desafio já cumprido desfazer; daí em diante, a conta de crescimento (js/auxiliares.js).
 */
export const contaDaSemana = (w0, auxDesde) => (Number.isFinite(auxDesde) && w0 < weekStart(auxDesde) + 7 * DAY ? 'antigo' : 'c');

/** Treino que conta para os desafios (o mesmo critério da presença no XP). */
const counts = (s) => treinoCount(s) >= XP_RULES.minSets; // o mesmo critério do XP: par D+E = 1; cardio, 1 série a cada 5 min (js/series.js)
const workSets = sessionWorkCount;
const median = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor((b.length - 1) / 2)] : 0; };
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

/** Gerador pseudoaleatório com semente (mesma semana, mesmas escolhas). */
function rng(seed) {
  let s = (Math.abs(Math.floor(seed / 1000)) % 2147483646) + 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/**
 * Números de uma semana: treinos que contam, séries de trabalho, recordes e séries por músculo.
 * Recordes = exercícios com recorde + treinos que bateram o recorde do Wod (`extra.wodRecords`, um Set de sessões;
 * decisão do André em 14/11/2026: o recorde do Wod conta nos desafios de recordes).
 */
export function weekStats(sessions, w0, exercises, recs = recordsBySession(sessions, exercises), extra = getCtx()) {
  const mine = sessions.filter((s) => s.date >= w0 && s.date < w0 + 7 * DAY);
  const wod = extra?.wodRecords; const conta = contaDaSemana(w0, extra?.auxDesde);
  return {
    f: D.weekFacts(sessions, w0, exercises, { measures: extra?.measures || [], counts, conta }),
    sessions: mine.filter(counts).length,
    sets: mine.reduce((n, s) => n + workSets(s), 0),
    records: mine.reduce((n, s) => n + (recs.get(s) || 0) + (wod?.has(s) ? 1 : 0), 0),
    muscles: muscleSets(mine, exercises, conta),
  };
}

/**
 * Gera os 3 desafios da semana de `now`.
 * opts: sessions, exercises, now, goal (meta semanal), planMuscles (músculos principais das rotinas da agenda; opcional).
 * Aberto no meio da semana, as metas ficam proporcionais aos dias que faltam (com hoje).
 */
export function makeWeek({ sessions = [], exercises = {}, now = Date.now(), goal = 4, planMuscles = null, agendaDays = [], prevKeys = [] } = {}) {
  const w0 = weekStart(now);
  const daysLeft = 7 - Math.round((new Date(now).setHours(0, 0, 0, 0) - w0) / DAY);
  const frac = daysLeft / 7;
  const rnd = rng(w0);
  const hist = sessions.filter((s) => s.date < w0);
  const recs = recordsBySession(hist, exercises);
  const weeks = [1, 2, 3, 4].map((k) => weekStats(hist, w0 - k * 7 * DAY, exercises, recs));
  const active = weeks.filter((w) => w.sessions > 0);
  const pro = (t, min = 1) => Math.max(min, Math.ceil(t * frac)); // metas proporcionais aos dias que faltam
  const capS = (t) => Math.min(t, daysLeft, 7); // nunca mais treinos que dias restantes
  const mk = (d, kind, target, extra = {}) => ({ id: `${w0}-${d}`, d, kind, target, xp: CH_XP[d], ...extra });

  const starter = hist.filter(counts).length < CH_MIN.sessions || active.length < CH_MIN.activeWeeks;
  let list;
  if (starter) {
    // kit inicial: fácil de entender, sem depender de histórico (recorde exige marca anterior).
    // 28/11/2026 (André): a régua é a meta básica de 3 treinos por semana (antes, 2 treinos e 15 séries).
    list = [
      mk('leve', 'sessions', capS(3), { why: 'Começo: três treinos com 3 ou mais séries cada.' }),
      mk('medio', 'sets', pro(30, 6), { why: 'Começo: cerca de três treinos de 10 séries.' }),
      mk('dificil', 'sessions', capS(5), { why: 'Começo: cinco treinos na semana.' }),
    ];
  } else {
    const ms = median(active.map((w) => w.sessions));
    const mset = median(active.map((w) => w.sets));
    const mr = active.reduce((n, w) => n + w.records, 0) / active.length;
    // Candidatos por nível: os calibrados pelo histórico (a lógica de antes) e o catálogo aprovado (js/desafios.js).
    const m28 = muscleSets(hist.filter((s) => s.date >= w0 - 28 * DAY), exercises);
    const recent = new Set(hist.filter((s) => s.date >= w0 - 28 * DAY).flatMap((s) => s.entries.flatMap((e) => exercises[e.ex]?.primaries || [])));
    const cand = [...(planMuscles?.length ? new Set(planMuscles) : recent)].filter((m) => m !== 'pescoco');
    cand.sort((a, b) => (m28[a] || 0) - (m28[b] || 0) || (a < b ? -1 : 1));
    const lag = cand.length ? cand[Math.floor(rnd() * Math.min(2, cand.length))] : null; // um dos 2 mais atrasados
    const stretch = Math.min(7, Math.max(goal, ms + 1));
    const legacy = {
      leve: [
        { key: 'cal:sessions', kind: 'sessions', group: 'dias', target: capS(pro(Math.max(3, ms >= 3 ? ms - 1 : ms))), /* no mínimo 3 (28/11/2026) */ why: `Sua média recente é ${ms} treino${ms === 1 ? '' : 's'} por semana.` },
        { key: 'cal:sets', kind: 'sets', group: 'series', target: pro(Math.round(mset * 0.7), 3), why: `Sua média recente é ${mset} séries por semana.` },
      ],
      medio: [lag
        ? { key: 'cal:muscle', kind: 'muscle', m: lag, group: 'musculo', target: pro(clamp(Math.round(((m28[lag] || 0) / 4) * 1.2 + 0.5), 3, 12), 3), why: `Foi um dos que menos receberam treino nas últimas 4 semanas (${Math.round((m28[lag] || 0) / 4)} séries por semana).` }
        : { key: 'cal:sets-m', kind: 'sets', group: 'series', target: pro(Math.round(mset * 1.1), 6), why: `Um pouco acima da sua média (${mset} séries por semana).` }],
      dificil: [
        ...(hist.length ? [{ key: 'cal:records', kind: 'records', group: 'recordes', target: pro(clamp(Math.round(mr * 1.25) + 1, 3, 5), 3), /* no mínimo 3 (28/11/2026) */ why: `Você bate em média ${Math.round(mr * 10) / 10} recorde${mr >= 1.5 ? 's' : ''} por semana.` }] : []),
        ...(stretch > ms && stretch <= 7 ? [{ key: 'cal:sessions-d', kind: 'sessions', group: 'dias', target: capS(pro(stretch)), why: `Um treino acima da sua média (${ms} por semana).` }] : []),
        { key: 'cal:sets-d', kind: 'sets', group: 'series', target: pro(Math.round(mset * 1.3), 8), why: `Um pouco acima da sua média (${mset} séries por semana).` },
      ],
    };
    const flags = D.historyFlags(sessions, w0, exercises);
    const used = new Set(); const prev = new Set(prevKeys);
    list = ['leve', 'medio', 'dificil'].map((level) => {
      const all = [...legacy[level], ...D.candidates(level, { daysLeft, frac, flags, agendaDays, goal })];
      let c = all.filter((x) => !used.has(x.group) && !prev.has(x.key));
      if (!c.length) c = all.filter((x) => !used.has(x.group));
      if (!c.length) c = all;
      const pick = c[Math.floor(rnd() * c.length)];
      used.add(pick.group);
      return mk(level, pick.kind, pick.target, { why: pick.why, key: pick.key, ...(pick.m ? { m: pick.m } : {}), ...(pick.extra || {}) });
    });
  }
  return { v: CH_VERSION, w0, at: now, starter, list };
}

/**
 * Semana de começo que pode ser trocada pela calibrada: o histórico anterior à semana cresceu (por exemplo, importado
 * no meio da semana) e nenhum desafio de começo foi concluído ainda (trocar nunca tira XP).
 */
export function shouldUpgrade(stored, fresh, status) {
  return !!stored && stored.starter && !fresh.starter && !(status || []).some((c) => c.ok);
}

/** Progresso de um desafio com os treinos da semana dele. */
export function progress(ch, stats) {
  if (D.DEFS[ch.kind]) {
    const v = Math.round(D.valueOf(ch, stats.f, stats) * 10) / 10;
    return { val: v, target: ch.target, ok: v >= ch.target, pct: Math.min(1, v / Math.max(1, ch.target)) };
  }
  const val = ch.kind === 'sessions' ? stats.sessions : ch.kind === 'sets' ? stats.sets : ch.kind === 'records' ? stats.records : stats.muscles[ch.m] || 0;
  const v = Math.round(val * 10) / 10;
  return { val: v, target: ch.target, ok: v >= ch.target, pct: Math.min(1, v / Math.max(1, ch.target)) };
}

/** Desafios de uma semana guardada, com progresso. */
export function weekStatus(week, sessions, exercises, recs) {
  if (!week) return [];
  const st = weekStats(sessions, week.w0, exercises, recs);
  return week.list.map((c) => ({ ...c, ...progress(c, st) }));
}

/** XP de todos os desafios concluídos (semanas guardadas). */
export function challengesXP(store, sessions, exercises) {
  const recs = recordsBySession(sessions, exercises); let xp = 0; const done = [];
  for (const week of Object.values(store || {})) for (const c of weekStatus(week, sessions, exercises, recs)) if (c.ok) { xp += c.xp; done.push(c.id); }
  return { xp, done };
}

/** Texto do desafio. `names` = nomes dos músculos (data.MUSCLES). */
export function challengeText(c, names = {}) {
  if (D.DEFS[c.kind]) return D.textOf(c);
  const t = c.target; const pl = (n, a, b) => (n === 1 ? a : b);
  if (c.kind === 'sessions') return `Conclua ${t} ${pl(t, 'treino', 'treinos')}`;
  if (c.kind === 'sets') return `Faça ${t} séries de trabalho`;
  if (c.kind === 'records') return t === 1 ? 'Bata 1 recorde (exercício ou Wod)' : `Bata ${t} recordes (exercícios ou Wod)`;
  return `Faça ${t} séries de ${(names[c.m] || c.m).toLowerCase()}`;
}

/** Unidade do progresso (texto curto ao lado da barra). */
export const unitOf = (c) => D.unitOf(c) || ({ sessions: 'treinos', sets: 'séries', records: 'recordes', muscle: 'séries' })[c.kind];
