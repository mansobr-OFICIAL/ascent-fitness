// Motor de programação: funções puras, sem DOM, testáveis em Node.
import { workCount } from './series.js';
import { pesosDe, pesosAntigos, auxDe } from './auxiliares.js';

export const DAY = 86400000;

/** 1RM estimado (Epley). */
export function e1rm(w, r) {
  if (!(w > 0) || !(r > 0)) return 0;
  return r === 1 ? w : w * (1 + r / 30);
}

export const roundTo = (x, step) => (step > 0 ? Math.round(x / step) * step : x);

/** Melhor 1RM estimado entre as séries (cada série: {w, r}). */
export function bestE1rm(sets) {
  return sets.reduce((m, s) => Math.max(m, e1rm(s.w, s.r)), 0);
}

/**
 * Sugestão de carga/reps por dupla progressão.
 * history: sessões anteriores do exercício, da mais recente para a mais antiga;
 *          cada item = { date: ms, sets: [{w, r, rpe?}] } (apenas séries válidas).
 * range:   { min, max } faixa de repetições alvo.
 * inc:     incremento de carga (kg).
 * now:     timestamp atual (injetável para testes).
 */
export function suggest(history, range, inc, now = Date.now()) {
  const { min, max } = range;
  if (!history.length) {
    return { w: null, r: min, reason: `Primeira vez: escolha uma carga que deixe 2 a 3 reps em reserva (meta ${min}-${max}).` };
  }
  const last = history[0];
  const w = Math.max(...last.sets.map((s) => s.w));
  const top = last.sets.filter((s) => s.w === w);
  const days = Math.floor((now - last.date) / DAY);

  // Estagnação: três sessões seguidas sem melhora do 1RM estimado.
  if (history.length >= 3) {
    const b = history.slice(0, 3).map((h) => bestE1rm(h.sets));
    if (b[0] <= b[1] && b[0] <= b[2]) {
      return { w: roundTo(w * 0.9, inc), r: min, deload: true,
        reason: 'Três sessões sem progresso: deload de 10% e retomada.' };
    }
  }
  // Longa pausa: volta mais leve.
  if (days >= 21) {
    return { w: roundTo(w * 0.9, inc), r: min, deload: true,
      reason: `${days} dias sem treinar este exercício: volte 10% mais leve.` };
  }
  const allHit = top.every((s) => s.r >= max);
  const easy = top.every((s) => s.rpe == null || s.rpe <= 9);
  if (allHit && easy) {
    return { w: w + inc, r: min, up: true,
      reason: `Bateu ${max} reps em todas as séries: suba ${inc} kg e volte para ${min} reps.` };
  }
  const lowest = Math.min(...top.map((s) => s.r));
  const target = Math.min(max, Math.max(min, lowest + 1));
  return { w, r: target, reason: `Mesma carga, busque ${target} reps.` };
}

/** Séries ponderadas por músculo nos últimos `days` dias, pela conta de crescimento (principal 1; auxiliar, o peso dele em
 *  js/auxdata.js; alongamento 0,1). */
export function volumeByMuscle(sessions, exercises, days, now = Date.now()) {
  const since = now - days * DAY;
  const out = {};
  for (const s of sessions) {
    if (s.date < since) continue;
    for (const en of s.entries) {
      const ex = exercises[en.ex];
      if (!ex) continue;
      const n = workCount(en.sets); // o par D+E conta 1 série
      for (const [m, w] of Object.entries(pesosDe(ex, 'c'))) out[m] = (out[m] || 0) + n * w;
    }
  }
  return out;
}

/** Recorde: 1RM estimado maior que todo o histórico anterior (só conta se houver histórico). */
export function isPR(priorBest, w, r) {
  const cur = e1rm(w, r);
  return priorBest > 0 && cur > priorBest + 1e-9;
}

/**
 * Discos (anilhas) por lado para atingir a carga total, respeitando o que você tem.
 * avail: lista de números (quantidade ilimitada) ou de {w, n} (n = total de anilhas desse peso; cada lado usa n/2).
 * Retorna: { perSide (do mais pesado ao mais leve), exact, achieved (carga total atingida), low, high }
 * low/high = maiores/menores cargas totais possíveis abaixo/acima do pedido quando não há combinação exata.
 */
export function plates(total, bar = 20, avail = [25, 20, 15, 10, 5, 2.5, 1.25]) {
  const U = 100; // trabalha em centésimos de kg para evitar erro de ponto flutuante
  const types = avail
    .map((a) => (typeof a === 'number' ? { w: a, n: Infinity } : { w: a.w, n: Math.floor(a.n / 2) }))
    .filter((t) => t.w > 0 && t.n > 0)
    .map((t) => ({ w: Math.round(t.w * U), n: t.n }))
    .sort((x, y) => x.w - y.w); // do mais leve ao mais pesado: em empates, o último (mais pesado) fica com mais discos
  const target = Math.round(((total - bar) / 2) * U);
  if (target < 0) return { perSide: [], exact: false, belowBar: true, achieved: bar, rest: 0 };
  const cap = types.reduce((acc, t) => acc + (Number.isFinite(t.n) ? t.n * t.w : Infinity), 0);
  const T = Math.min(target + 2500, Number.isFinite(cap) ? cap : target + 2500);
  const INF = 1e9;
  const layers = [Int32Array.from({ length: T + 1 }, (_, i) => (i === 0 ? 0 : INF))];
  const takes = [];
  for (const t of types) {
    const prev = layers[layers.length - 1];
    const cur = new Int32Array(T + 1).fill(INF);
    const tk = new Int32Array(T + 1);
    for (let sm = 0; sm <= T; sm++) {
      for (let k = 0; k <= t.n && k * t.w <= sm; k++) {
        const v = prev[sm - k * t.w] + k;
        if (v <= cur[sm]) { cur[sm] = v; tk[sm] = k; }
      }
    }
    layers.push(cur); takes.push(tk);
  }
  const last = layers[layers.length - 1];
  const build = (sm) => {
    const out = []; let r = sm;
    for (let i = types.length - 1; i >= 0; i--) {
      const k = takes[i][r];
      for (let j = 0; j < k; j++) out.push(types[i].w / U);
      r -= k * types[i].w;
    }
    return out.sort((x, y) => y - x);
  };
  let low = Math.min(target, T); while (low >= 0 && last[low] >= INF) low--;
  let high = target; while (high <= T && last[high] >= INF) high++;
  if (target > T) high = T + 1; // acima do que as anilhas somam: não há carga maior possível
  const toTotal = (sm) => Math.round((bar + (2 * sm) / U) * 100) / 100;
  const exact = target <= T && last[target] < INF;
  const pick = exact ? target : low;
  return {
    perSide: pick >= 0 ? build(pick) : [], exact, achieved: toTotal(Math.max(pick, 0)),
    low: low >= 0 ? toTotal(low) : null, high: high <= T ? toTotal(high) : null,
  };
}

/** Streak de semanas consecutivas (seg-dom) com pelo menos 1 treino, terminando nesta semana ou na anterior. */
export function weekStreak(sessions, now = Date.now()) {
  const weekStart = (t) => {
    const d = new Date(t); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d.getTime();
  };
  const weeks = new Set(sessions.map((s) => weekStart(s.date)));
  let cur = weekStart(now);
  if (!weeks.has(cur)) cur -= 7 * DAY;
  let n = 0;
  while (weeks.has(cur)) { n++; cur -= 7 * DAY; }
  return n;
}

/* ---------- recuperação muscular ---------- */

const HOUR = 3600000;

/**
 * Séries ponderadas por músculo em uma lista de sessões. `conta`: 'c' (crescimento, padrão), 'f' (fadiga) ou 'antigo' (a conta
 * de antes de 06/12/2026: principal 1, auxiliar 0,5; só para semanas de desafio já fechadas). Pesos em js/auxiliares.js.
 */
export function muscleSets(sessions, exercises, conta = 'c') {
  const out = {};
  for (const s of sessions) {
    for (const en of s.entries) {
      const ex = exercises[en.ex];
      if (!ex) continue;
      const n = workCount(en.sets); // o par D+E conta 1 série
      const pesos = conta === 'antigo' ? pesosAntigos(ex) : pesosDe(ex, conta);
      for (const [m, w] of Object.entries(pesos)) out[m] = (out[m] || 0) + n * w;
    }
  }
  return out;
}

/**
 * Estimativa de recuperação (0 a 100) por músculo. Heurística: cada sessão exige
 * entre 24 h (poucas séries) e 96 h (volume alto) de descanso; vale a pior sessão
 * dos últimos 7 dias. Músculo não treinado no período = 100. Conta de fadiga (o auxiliar cansa pelo peso de fadiga dele).
 */
export function recoveryByMuscle(sessions, exercises, muscles, now = Date.now()) {
  const out = Object.fromEntries(muscles.map((m) => [m, { pct: 100, hours: null }]));
  for (const s of sessions) {
    const hours = (now - s.date) / HOUR;
    if (hours > 24 * 7 || hours < 0) continue;
    const sets = muscleSets([s], exercises, 'f');
    for (const [m, n] of Object.entries(sets)) {
      if (!out[m] || n <= 0) continue;
      const need = Math.min(96, Math.max(24, 24 + 6 * n));
      const pct = Math.max(0, Math.min(100, (hours / need) * 100));
      if (pct < out[m].pct) out[m] = { pct, hours };
    }
  }
  return out;
}

export const recoveryState = (pct) => (pct < 40 ? 'tired' : pct < 85 ? 'recovering' : 'fresh');

/**
 * Quanto uma série do exercício conta para cada músculo (a ficha, "Músculos trabalhados"): os principais primeiro, depois os
 * auxiliares do que mais cresce ao que menos. c = crescimento, f = fadiga (js/auxdata.js; principal 1, alongamento 0,1);
 * pc/pf = força da prova do auxiliar (A, B, C ou 'padrao'); pct = c em porcentagem do principal (barra e cartões de compartilhar).
 * Até 06/12/2026 era uma divisão fixa: 60% para o alvo e 40% para os auxiliares.
 */
export function workingPercents(ex) {
  const prim = (ex?.primaries || [ex?.primary]).filter(Boolean);
  if (!prim.length) return [];
  const c = pesosDe(ex, 'c'); const f = pesosDe(ex, 'f'); const aux = auxDe(ex);
  const row = (m, target) => ({ m, target, c: c[m], f: f[m], pc: aux[m]?.pc || null, pf: aux[m]?.pf || null, pct: Math.round(c[m] * 100) });
  return [...prim.map((m) => row(m, true)), ...Object.keys(aux).sort((a, b) => c[b] - c[a] || f[b] - f[a]).map((m) => row(m, false))];
}

/* ---------- gerador de treino (regras, sem IA) ---------- */

const RANK = { barra: 0, halter: 1, maquina: 2, polia: 3, 'peso-corporal': 4 };
const eqRank = (ex) => Math.min(...(ex.equip.length ? ex.equip.map((q) => RANK[q] ?? 9) : [4]));

/**
 * Escolhe exercícios por músculo: 1 composto + 1 isolado (ou os melhores disponíveis).
 * Prefere exercícios com dicas curadas, nível iniciante/intermediário e equipamentos comuns.
 */
/** Séries e repetições de referência por objetivo do perfil (composto: mais pesado e menos repetições). */
export const GOAL_PLAN = {
  hipertrofia: { compound: [4, 6, 10], isolation: [3, 10, 12] },
  recomposicao: { compound: [4, 8, 10], isolation: [3, 10, 15] },
  definicao: { compound: [3, 10, 12], isolation: [3, 12, 15] },
};
/** [séries, reps mín, reps máx] do exercício para o objetivo (hipertrofia se desconhecido). */
export const planFor = (ex, goal) => (GOAL_PLAN[goal] || GOAL_PLAN.hipertrofia)[ex?.mechanic === 'compound' ? 'compound' : 'isolation'];
/** Ordens de preferência de equipamento ao montar rotina (a primeira é a padrão: barra, halter, máquina, polia, peso do corpo). */
export const EQUIP_PRESETS = {
  padrao: { nome: 'Padrão (barra, halter, máquina, polia, peso do corpo)', ordem: ['barra', 'halter', 'maquina', 'polia', 'peso-corporal'] },
  maquina: { nome: 'Máquinas primeiro', ordem: ['maquina', 'polia', 'halter', 'barra', 'peso-corporal'] },
  halter: { nome: 'Halteres primeiro', ordem: ['halter', 'barra', 'maquina', 'polia', 'peso-corporal'] },
  polia: { nome: 'Polia primeiro', ordem: ['polia', 'maquina', 'halter', 'barra', 'peso-corporal'] },
  corpo: { nome: 'Peso do corpo primeiro', ordem: ['peso-corporal', 'halter', 'maquina', 'polia', 'barra'] },
};
/**
 * opts (tudo opcional): equip = chave de EQUIP_PRESETS; per = exercícios por músculo (número; senão o parâmetro);
 * fav = Set/objeto de favoritos que sobem na fila; last = (id) => data da última vez (ms, 0 = nunca) e avoid = true
 * prefere os que você nunca fez ou fez há mais tempo. A ordem final é sempre por músculo, composto antes do isolador.
 */
export function buildRoutine(exercises, muscles, owned, perMuscle = 2, goal = 'hipertrofia', opts = {}) {
  const preset = EQUIP_PRESETS[opts.equip] ? opts.equip : 'padrao';
  const order = EQUIP_PRESETS[preset].ordem;
  const rank = (ex) => Math.min(...(ex.equip.length ? ex.equip.map((q) => (order.indexOf(q) < 0 ? 9 : order.indexOf(q))) : [order.indexOf('peso-corporal')]));
  const isFav = (e) => (opts.fav && (opts.fav.has ? opts.fav.has(e.id) : opts.fav[e.id]) ? 1 : 0);
  const lastOf = (e) => (typeof opts.last === 'function' ? +opts.last(e.id) || 0 : 0);
  if (opts.per > 0) perMuscle = Math.min(6, Math.round(opts.per));
  const items = [];
  const used = new Set(opts.exclude || []); // exclude: exercícios que não podem entrar (ex.: os de outro dia da semana)
  for (const m of muscles) {
    const pool = exercises.filter((e) =>
      e.primary === m && ['strength', 'powerlifting'].includes(e.cat) && e.level !== 'expert' &&
      e.equip.every((q) => owned.includes(q)));
    pool.sort((a, b) => (isFav(b) - isFav(a)) || (opts.avoid ? lastOf(a) - lastOf(b) : 0)
      || (preset === 'padrao' ? (!!b.cues - !!a.cues) || (rank(a) - rank(b)) : (rank(a) - rank(b)) || (!!b.cues - !!a.cues)) || (a.nome.length - b.nome.length));
    const pick = [];
    if (opts.comp > 0) { // comp = quantos compostos o músculo pede (o resto vem dos isoladores e, faltando, dos melhores que sobrarem)
      for (const e of pool) { if (pick.length >= Math.min(opts.comp, perMuscle)) break; if (e.mechanic === 'compound' && !used.has(e.id)) pick.push(e); }
      for (const e of pool) { if (pick.length >= perMuscle) break; if (e.mechanic !== 'compound' && !used.has(e.id) && !pick.includes(e)) pick.push(e); }
    } else {
      const comp = pool.find((e) => e.mechanic === 'compound' && !used.has(e.id));
      if (comp) pick.push(comp);
      const iso = pool.find((e) => e.mechanic !== 'compound' && !used.has(e.id) && !pick.includes(e));
      if (iso) pick.push(iso);
    }
    for (const e of pool) { if (pick.length >= perMuscle) break; if (!used.has(e.id) && !pick.includes(e)) pick.push(e); }
    for (const e of pick.slice(0, perMuscle)) {
      used.add(e.id);
      const [sets, min, max] = planFor(e, goal);
      items.push({ ex: e.id, sets, min, max });
    }
  }
  return items;
}

/**
 * Exercícios (e séries) que geraram o destaque de um músculo em um período.
 * Primário conta 1 série; auxiliar, o peso de crescimento dele (js/auxdata.js). Ordena pelo que mais contribuiu.
 */
export function exercisesForMuscle(sessions, exercises, muscle, from = 0, to = Infinity) {
  const rows = new Map();
  for (const s of sessions) {
    if (s.date < from || s.date >= to) continue;
    for (const en of s.entries) {
      const ex = exercises[en.ex];
      if (!ex) continue;
      const prim = (ex.primaries || []).includes(muscle);
      const sec = !prim && (ex.secondary || []).includes(muscle);
      if (!prim && !sec) continue;
      const sets = en.sets.filter((x) => x.done && !x.warm);
      if (!sets.length) continue;
      const r = rows.get(en.ex) || { ex: en.ex, role: prim ? 'alvo' : 'auxiliar', sets: 0, weighted: 0, kg: 0, last: 0, best: null, sessions: 0 };
      const n = workCount(sets); // o par D+E conta 1 série
      r.sets += n;
      r.weighted += n * (pesosDe(ex, 'c')[muscle] || 0);
      r.kg += sets.reduce((a, x) => a + (x.w || 0) * (x.r || 0), 0);
      r.last = Math.max(r.last, s.date);
      r.sessions += 1;
      for (const x of sets) if (!r.best || e1rm(x.w, x.r) > e1rm(r.best.w, r.best.r)) r.best = { w: x.w, r: x.r };
      rows.set(en.ex, r);
    }
  }
  return [...rows.values()].sort((a, b) => b.weighted - a.weighted || b.kg - a.kg);
}

/** Segundos de treino, descontando as pausas. a = { start, paused?, pausedAt?, pausedMs? }. */
export function elapsedSec(a, now = Date.now()) {
  const ref = a.paused ? a.pausedAt : now;
  return Math.max(0, Math.floor((ref - a.start - (a.pausedMs || 0)) / 1000));
}

/* ---------- técnicas avançadas ---------- */

/**
 * Elegibilidade para rest-pause e drop set (regra de bom senso de treino, não de estudo):
 * exige falhar ou chegar perto da falha com segurança e, no drop set, reduzir a carga em segundos.
 * Retorna { rp: { ok, why }, ds: { ok, why } }.
 */
export function techEligibility(ex) {
  const eq = ex.equip || [];
  const iso = ex.mechanic === 'isolation';
  const fast = eq.includes('maquina') || eq.includes('polia');
  if (ex.time) { const no = { ok: false, why: 'Exercício medido em tempo: não se aplica.' }; return { rp: no, ds: no }; }
  const rp = iso || fast
    ? { ok: true, why: iso ? 'Isolador: falhar é seguro e a fadiga fica no músculo-alvo.' : 'Máquina ou cabo com apoio: dá para chegar perto da falha com segurança.' }
    : { ok: false, why: 'Composto livre: perto da falha a técnica cai e o risco sobe. Prefira séries normais.' };
  const ds = fast
    ? { ok: true, why: 'Pino ou cabo: a carga cai em poucos segundos.' }
    : iso && eq.includes('halter')
      ? { ok: true, why: 'Halteres de isolamento: basta pegar o par mais leve ao lado.' }
      : { ok: false, why: eq.includes('barra') ? 'Barra livre: tirar anilhas no meio da série é lento e arriscado.' : 'A carga é difícil de reduzir rápido neste exercício.' };
  return { rp, ds };
}
