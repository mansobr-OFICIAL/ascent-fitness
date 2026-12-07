// Simulação de hipertrofia por músculo (funções puras, sem DOM, testadas em Node).
//
// Unidade do estado: G = variação relativa da área de secção transversa (AST) do músculo desde o início do
// treino (0,05 = +5%). É uma PROJEÇÃO com faixa de incerteza, não uma medição.
//
// Passo semanal, por músculo e por sorteio (Monte Carlo):
//   treinou (séries efetivas ≥ 1):  G += r0 · f_músculo · f_idade · V(séries) / (1 + semanas_treinadas/τ)  (× 1,5 se abaixo do pico)
//   parado:                          sem perda nas primeiras semanas; depois G -= λ · G
// Semanas FUTURAS (cenário) seguem o objetivo do perfil, que entra como suposição de dieta (22/11/2026): o ganho é
// multiplicado por um fator (Hipertrofia 1; Recomposição 0,5 a 1; Definição 0 a 0,4) e, na Definição, parar de treinar
// perde já na primeira semana. O passado nunca muda com o objetivo.
// Cada número abaixo tem fonte ou o rótulo "estimativa" (ver ASSUMPTIONS, exibido no app).

import { pesosDe } from './auxiliares.js';

const DAY = 86400000;
const WEEK = 7 * DAY;
const HOUR = 3600000;

/** Suposições fixas usadas no cálculo determinístico do estímulo. */
export const ASSUME = { rpeMissing: 0.85, volK: 5, volRef: 10, recoveryPenalty: 0.75, recoveryCut: 0.4, regainBoost: 1.5 };

/** Faixas sorteadas no Monte Carlo (cada sorteio = uma pessoa plausível). */
const PRIOR = {
  r0Median: 0.007, r0Sigma: 0.6, // taxa semanal de AST com 10 séries/semana no início
  muscleSigma: 0.25, // músculos da mesma pessoa respondem diferente
  tau: [8, 26], // semanas: meia-vida dos retornos decrescentes
  age: [0.75, 1.0],
  rpeMissing: [0.7, 1.0],
  lambda: [0.01, 0.04], // perda semanal (fração do ganho) depois da carência
  grace: [2, 3], // semanas sem perda
};

export const ASSUMPTIONS = [
  { what: 'Séries efetivas: músculo principal conta 1 série, auxiliar conta 0,5', value: '1 / 0,5', conf: 'moderada',
    src: 'Pelland et al., Sports Medicine 2026 (preprint SportRxiv 2024): contagem "fracionada" foi a que melhor explicou os dados' },
  { what: 'Resposta ao volume semanal: cresce sempre, com retornos decrescentes', value: 'ln(1 + séries/5), normalizada em 10 séries', conf: 'moderada',
    src: 'Direção: Schoenfeld, Ogborn e Krieger, J Sports Sci 2017;35(11):1073-1082 (doi 10.1080/02640414.2016.1210197) e Pelland et al. 2026. A forma exata (log, constante 5) é estimativa' },
  { what: 'Proximidade da falha (RPE)', value: 'RPE ≥ 8: 1; 7: 0,85; 6: 0,7; ≤ 5: 0,5', conf: 'baixa',
    src: 'Direção: Robinson et al., Sports Med 2024;54(9):2209-2231 (doi 10.1007/s40279-024-02069-2), relação não linear e incerta. Os pesos são estimativa' },
  { what: 'Série sem RPE anotado', value: 'peso entre 0,7 e 1 (sorteado)', conf: 'baixa', estimate: true },
  { what: 'Taxa inicial de crescimento (AST por semana, 10 séries)', value: 'mediana 0,7%/semana; 80% dos sorteios entre ~0,32% e ~1,5%', conf: 'baixa',
    src: 'Ordem de grandeza: Wernbom, Augustsson e Thomeé, Sports Med 2007;37(3):225-264 (taxas de AST de quadríceps e flexores do cotovelo). Valor exato é estimativa' },
  { what: 'Variação entre pessoas', value: 'fator log-normal (σ = 0,6) por pessoa e (σ = 0,25) por músculo', conf: 'alta',
    src: 'Hubal et al., Med Sci Sports Exerc 2005;37(6):964-972: AST do bíceps de -2% a +59% em 12 semanas; Ahtiainen et al., Age 2016: 4,8 ± 6,1%. A forma da distribuição é estimativa' },
  { what: 'Retornos decrescentes com o tempo de treino', value: 'taxa ÷ (1 + semanas treinadas/τ), τ entre 8 e 26 semanas', conf: 'baixa',
    src: 'Direção: Ogasawara et al., Eur J Appl Physiol 2013;113(4):975-985 (a taxa de ganho caiu depois das 6 primeiras semanas). τ é estimativa' },
  { what: 'Idade (48 anos)', value: 'fator entre 0,75 e 1', conf: 'baixa',
    src: 'Estudos discordam: Peterson, Sen e Gordon, Med Sci Sports Exerc 2011;43(2):249-258 (mais velhos ganham menos massa magra) e Ahtiainen et al. 2016 (sem efeito da idade)' },
  { what: 'Recuperação: séries feitas com o músculo abaixo de 40% na estimativa de recuperação do app', value: 'contam 0,75', conf: 'baixa', estimate: true },
  { what: 'Pausa: carência sem perda', value: '2 a 3 semanas', conf: 'moderada',
    src: 'Ogasawara et al. 2013: ciclos com 3 semanas de pausa terminaram com hipertrofia semelhante ao treino contínuo' },
  { what: 'Pausa longa: perda semanal', value: '1% a 4% do ganho por semana', conf: 'baixa',
    src: 'Direção: Mujika e Padilla, Sports Med 2000;30(3):145-154 (destreino longo). Valores são estimativa' },
  { what: 'Recuperar ganho perdido é mais rápido', value: 'taxa × 1,5 abaixo do pico', conf: 'baixa',
    src: 'Direção: Ogasawara et al. 2013 (recuperação rápida no retreino). O fator é estimativa' },
  { what: 'Manutenção com volume reduzido', value: 'qualquer semana com ≥ 1 série efetiva não perde', conf: 'baixa',
    src: 'Bickel, Cross e Bamman, Med Sci Sports Exerc 2011;43(7):1177-1187: 1/3 do volume manteve a hipertrofia nos jovens, não nos idosos. A regra simples é estimativa' },
  { what: 'Objetivo do perfil na projeção (só nas semanas futuras): entra como suposição de dieta, porque o app não sabe o que você come', value: 'Hipertrofia: 100% do ganho; Recomposição: 50% a 100% (mediana 75%); Definição: 0% a 40% (mediana 15%), sem perda enquanto treina', conf: 'baixa',
    src: 'Direção: Murphy e Koehler, Scand J Med Sci Sports 2022;32(1) (um déficit de cerca de 500 kcal por dia zera, em média, o ganho de massa magra); Garthe et al., Int J Sport Nutr Exerc Metab 2011;21(2):97-104 (perda lenta de peso ainda com ganho de 2,1% de massa magra); Barakat et al., Strength Cond J 2020;42(5):7-21 (recomposição em pessoas treinadas); Helms et al., Sports Med Open 2023;9:102 (excedente maior aumentou as dobras, não o músculo). Os percentuais são estimativa' },
  { what: 'Pausa com objetivo Definição (sem treino e em déficit)', value: 'perda desde a primeira semana, de 2% a 4% do ganho por semana', conf: 'baixa', estimate: true },
  { what: 'Cenário "Mais volume"', value: '30% a mais de séries, todas contando como perto da falha (RPE 8 ou mais)', conf: 'baixa',
    src: 'Direção: Schoenfeld, Ogborn e Krieger 2017 (mais séries, mais crescimento) e Robinson et al. 2024 (proximidade da falha), citados acima. O tamanho do aumento é estimativa' },
  { what: 'O avatar não mostra perda de gordura', value: 'a dobra de gordura de cada local fica igual; só a parte muscular muda', conf: 'alta', estimate: true },
  { what: 'Circunferência muscular do braço = circunferência - π × dobra', value: 'fórmula clássica', conf: 'moderada',
    src: 'Heymsfield et al., Am J Clin Nutr 1982;36(4):680-690 (a área calculada superestima o músculo; erro individual de 7 a 8%)' },
];

/* ---------- estímulo ---------- */

export function volumeResponse(s) {
  if (!(s > 0)) return 0;
  return Math.log(1 + s / ASSUME.volK) / Math.log(1 + ASSUME.volRef / ASSUME.volK);
}

const hasRpe = (rpe) => rpe !== '' && rpe != null && Number.isFinite(+rpe);
export function rpeWeight(rpe) {
  if (!hasRpe(rpe)) return ASSUME.rpeMissing;
  const v = +rpe;
  return v >= 8 ? 1 : v >= 7 ? 0.85 : v >= 6 ? 0.7 : 0.5;
}

/**
 * Séries por músculo e por semana desde `start` (timestamp). Cada item:
 * { start, raw, eff, miss, full, kind: 'logged' }  raw = séries ponderadas (1 / 0,5);
 * eff = com peso de RPE e de recuperação; miss = parte de eff vinda de séries sem RPE (para o sorteio);
 * full = como eff, mas com todas as séries contando como perto da falha (usado pelo cenário "Mais volume").
 */
export function weeklyStimulus(sessions, exercises, start, end = null) {
  const list = sessions.filter((s) => s.date >= start && (end == null || s.date < end)).sort((a, b) => a.date - b.date);
  const nWeeks = end != null ? Math.ceil((end - start) / WEEK) : (list.length ? Math.floor((list.at(-1).date - start) / WEEK) + 1 : 0);
  const weeks = Array.from({ length: nWeeks }, (_, i) => ({ start: start + i * WEEK, raw: {}, eff: {}, miss: {}, full: {}, kind: 'logged' }));
  const last = {}; // músculo -> { t, n }
  for (const s of list) {
    const w = weeks[Math.floor((s.date - start) / WEEK)];
    const per = {}; // músculo -> { raw, eff, miss, fad } (fad: séries pela conta de fadiga, para a recuperação)
    for (const en of s.entries) {
      const ex = exercises[en.ex];
      if (!ex) continue;
      // crescimento: principal 1, auxiliar o peso dele (js/auxdata.js); fadiga só para a recuperação entre sessões
      const roles = Object.entries(pesosDe(ex, 'c')); const fad = pesosDe(ex, 'f');
      for (const x of en.sets) {
        if (!x.done || x.warm) continue;
        const rw = rpeWeight(x.rpe);
        for (const [m, k] of roles) {
          const p = per[m] || (per[m] = { raw: 0, eff: 0, miss: 0, fad: 0 });
          p.raw += k; p.eff += k * rw; p.fad += fad[m] || 0;
          if (!hasRpe(x.rpe)) p.miss += k;
        }
      }
    }
    for (const [m, p] of Object.entries(per)) {
      const prev = last[m];
      let f = 1;
      if (prev) { // mesma heurística de recuperação do app (engine.recoveryByMuscle)
        const need = Math.min(96, Math.max(24, 24 + 6 * prev.n));
        if ((s.date - prev.t) / HOUR / need < ASSUME.recoveryCut) f = ASSUME.recoveryPenalty;
      }
      w.raw[m] = (w.raw[m] || 0) + p.raw;
      w.eff[m] = (w.eff[m] || 0) + p.eff * f;
      w.miss[m] = (w.miss[m] || 0) + p.miss * f;
      w.full[m] = (w.full[m] || 0) + p.raw * f;
      last[m] = { t: s.date, n: p.fad };
    }
  }
  return weeks;
}

/** Média semanal das últimas `n` semanas (base dos cenários e do preenchimento de semanas sem registro). */
export function averageWeek(weeks, n = 4) {
  const tail = weeks.filter((w) => w.kind !== 'scenario').slice(-n);
  const eff = {}; const miss = {}; const full = {};
  for (const w of tail) {
    for (const [m, v] of Object.entries(w.eff)) eff[m] = (eff[m] || 0) + v / tail.length;
    for (const [m, v] of Object.entries(w.miss || {})) miss[m] = (miss[m] || 0) + v / tail.length;
    for (const [m, v] of Object.entries(w.full || w.eff)) full[m] = (full[m] || 0) + v / tail.length; // semana sem `full` (estimada): vale o eff
  }
  return { eff, miss, full };
}

const scale = (o, k) => Object.fromEntries(Object.entries(o).map(([m, v]) => [m, v * k]));
const MORE_VOLUME = 1.3;

/* ---------- objetivo do perfil (regra aprovada pelo André em 22/11/2026) ---------- */

/** Faixa do fator de ganho de cada objetivo nas semanas futuras (Hipertrofia: sempre 1). */
export const GOAL_RANGE = { recomposicao: [0.5, 1], definicao: [0, 0.4] };
const DEF_SKEW = Math.log(0.15 / 0.4) / Math.log(0.5); // expoente que põe a mediana da Definição em 15% (faixa de 0 a 40%)
const DEF_LAMBDA = [0.02, 0.04]; // Definição + pausa: perda semanal (fração do ganho), sem carência
/** Fator de ganho do objetivo para um sorteio u em [0, 1): Recomposição uniforme em 50%-100%; Definição em 0%-40%, puxada para baixo. */
export function goalFactor(goal, u) {
  if (goal === 'recomposicao') return 0.5 + 0.5 * u;
  if (goal === 'definicao') return 0.4 * u ** DEF_SKEW;
  return 1;
}

/**
 * Semanas futuras: 'manter' (média das últimas 4: mesmo ritmo, peso, repetições e séries), 'mais' (30% a mais de
 * séries, todas contando como perto da falha: é o que mais peso e mais repetições significam para o modelo, que conta
 * séries e proximidade da falha) ou 'pausa' (zero).
 */
export function scenarioWeeks(past, scenario, n) {
  const base = averageWeek(past);
  if (scenario === 'mais') return Array.from({ length: n }, () => ({ eff: scale(base.full, MORE_VOLUME), miss: {}, kind: 'scenario', scenario }));
  const k = scenario === 'pausa' ? 0 : 1;
  return Array.from({ length: n }, () => ({ eff: scale(base.eff, k), miss: scale(base.miss, k), kind: 'scenario', scenario }));
}

/** Semanas sem registro (treinava, mas antes do app): repete a média das primeiras semanas registradas. */
export function fillUnlogged(nWeeks, firstLogged) {
  const base = averageWeek(firstLogged.slice(0, 4), 4);
  return Array.from({ length: nWeeks }, () => ({ eff: { ...base.eff }, miss: { ...base.miss }, full: { ...base.full }, kind: 'estimated' }));
}

/* ---------- Monte Carlo ---------- */

function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const normal = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const unif = (r, [a, b]) => a + (b - a) * r();

function wquantile(vals, w, order, q) {
  const total = order.reduce((s, i) => s + w[i], 0);
  let acc = 0;
  for (const i of order) { acc += w[i]; if (acc >= q * total) return vals[i]; }
  return vals[order.at(-1)];
}

/**
 * weeks: [{ eff: {músculo: séries}, miss?: {...}, kind }]  (semana 0 = início do treino)
 * opts.obs: observações para calibrar: [{ muscles: [...], from, to, value, sd, weights? }]
 *   value = variação relativa de AST medida entre as semanas from e to (média dos músculos, ponderada por weights).
 * opts.relTo: semana de referência; as faixas passam a ser variação relativa a ela (ex.: a medição âncora).
 * opts.goal: objetivo do perfil ('hipertrofia' | 'recomposicao' | 'definicao'); só age nas semanas kind: 'scenario'.
 *   O fator do objetivo vem de um gerador próprio, para os outros sorteios (e a Hipertrofia) ficarem idênticos.
 * Retorna { weeks: n, muscles: { m: { p10, p50, p90 } }, ess, draws }.
 */
export function simulate(weeks, { draws = 200, seed = 1, obs = [], relTo = null, goal = 'hipertrofia' } = {}) {
  const muscles = [...new Set(weeks.flatMap((w) => Object.keys(w.eff)))];
  const n = weeks.length; const M = muscles.length;
  const G = new Float64Array(draws * M * n);
  const at = (d, mi, t) => (d * M + mi) * n + t;
  const r = rng(seed);
  const rg = GOAL_RANGE[goal] ? rng((seed ^ 0x9E3779B9) >>> 0) : null; const cut = goal === 'definicao';
  const fut = weeks.map((w) => w.kind === 'scenario');
  for (let d = 0; d < draws; d++) {
    const r0 = PRIOR.r0Median * Math.exp(PRIOR.r0Sigma * normal(r));
    const tau = unif(r, PRIOR.tau); const age = unif(r, PRIOR.age); const wMiss = unif(r, PRIOR.rpeMissing);
    const lambda = unif(r, PRIOR.lambda); const grace = Math.round(unif(r, PRIOR.grace));
    const gf = rg ? goalFactor(goal, rg()) : 1;
    // Definição parada: o mesmo sorteio de λ, levado para a metade alta da faixa
    const lamCut = DEF_LAMBDA[0] + ((lambda - PRIOR.lambda[0]) / (PRIOR.lambda[1] - PRIOR.lambda[0])) * (DEF_LAMBDA[1] - DEF_LAMBDA[0]);
    for (let mi = 0; mi < M; mi++) {
      const m = muscles[mi];
      const fm = Math.exp(PRIOR.muscleSigma * normal(r));
      let g = 0; let peak = 0; let trained = 0; let off = 0;
      for (let t = 0; t < n; t++) {
        const w = weeks[t];
        const e = (w.eff[m] || 0) + (w.miss?.[m] || 0) * (wMiss - ASSUME.rpeMissing);
        if (e >= 1) {
          let rate = r0 * fm * age * volumeResponse(e) / (1 + trained / tau);
          if (rg && fut[t]) rate *= gf;
          if (g < peak) rate *= ASSUME.regainBoost;
          g += rate;
          trained++; off = 0;
        } else {
          off++;
          if (cut && fut[t]) { if (g > 0) g -= lamCut * g; } else if (off > grace && g > 0) g -= lambda * g;
        }
        if (g > peak) peak = g;
        G[at(d, mi, t)] = g;
      }
    }
  }
  // calibração por pesos de importância (verossimilhança normal de cada observação)
  const wts = new Float64Array(draws).fill(1);
  for (const o of obs) {
    const idx = o.muscles.map((m) => muscles.indexOf(m)).filter((i) => i >= 0);
    if (!idx.length) continue;
    for (let d = 0; d < draws; d++) {
      let pred = 0; let wsum = 0;
      for (const mi of idx) {
        const a = o.from > 0 ? G[at(d, mi, o.from)] : 0;
        const wm = o.weights?.[muscles[mi]] ?? 1;
        pred += wm * ((1 + G[at(d, mi, o.to)]) / (1 + a) - 1); wsum += wm;
      }
      pred /= wsum || 1;
      wts[d] *= Math.exp(-0.5 * ((pred - o.value) / o.sd) ** 2);
    }
  }
  const sw = wts.reduce((a, b) => a + b, 0) || 1;
  const ess = sw ** 2 / (wts.reduce((a, b) => a + b * b, 0) || 1);
  const out = {};
  const vals = new Float64Array(draws);
  const order = Array.from({ length: draws }, (_, i) => i);
  for (let mi = 0; mi < M; mi++) {
    const p10 = new Array(n); const p50 = new Array(n); const p90 = new Array(n);
    for (let t = 0; t < n; t++) {
      for (let d = 0; d < draws; d++) vals[d] = relTo == null ? G[at(d, mi, t)] : (1 + G[at(d, mi, t)]) / (1 + G[at(d, mi, relTo)]) - 1;
      order.sort((i, j) => vals[i] - vals[j]);
      p10[t] = wquantile(vals, wts, order, 0.1);
      p50[t] = wquantile(vals, wts, order, 0.5);
      p90[t] = wquantile(vals, wts, order, 0.9);
    }
    out[muscles[mi]] = { p10, p50, p90 };
  }
  return { weeks: n, muscles: out, ess: obs.length ? ess : draws, draws };
}

/* ---------- medidas para AST ---------- */

/** Circunferência muscular (cm) = circunferência (cm) - π × dobra (mm convertida para cm). */
export const muscleGirth = (circCm, skinfoldMm) => circCm - Math.PI * (skinfoldMm / 10);
/** Variação relativa de área a partir de duas circunferências (área ∝ circunferência²). */
export const csaChangeFromGirth = (c1, c2) => (c2 / c1) ** 2 - 1;
