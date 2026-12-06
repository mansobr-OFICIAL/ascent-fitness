// Contagem de séries de trabalho (funções puras, sem DOM; importa só isJump de js/saltos.js).
// Séries D e E (um lado de cada vez): cada lado vale meia série, então o par D+E conta como uma série e um lado só,
// como meia (decisão do André em 14/11/2026, "para não ficar injusto"). Vale para XP, nota, desafios, conquistas e
// séries por músculo. Volume (kg) e recordes continuam por linha: cada lado tem o próprio peso e as próprias reps.
import { isJump } from './saltos.js';

/** Peso de uma linha na contagem: lado (D ou E) = 0,5; série comum = 1. */
export const setWeight = (x) => (x?.side ? 0.5 : 1);

/** Séries de trabalho feitas numa lista de linhas (aquecimento não conta). */
export const workCount = (sets) => (sets || []).reduce((n, x) => n + (x && x.done && !x.warm ? setWeight(x) : 0), 0);

/** Séries de trabalho de uma lista de linhas, feitas ou não (o plano do treino). */
export const plannedCount = (sets) => (sets || []).reduce((n, x) => n + (x && !x.warm ? setWeight(x) : 0), 0);

/** Peso da linha no XP: como setWeight, e a série de salto duplo da corda vale 2 (js/saltos.js, 17/11/2026). */
export const xpWeight = (x) => setWeight(x) * (x?.dup ? 2 : 1);

/** Séries de trabalho feitas num treino inteiro. */
export const sessionWorkCount = (sess) => (sess?.entries || []).reduce((n, e) => n + workCount(e.sets), 0);

// Cardio por tempo (corrida, bike, esteira...): para XP, presença, meta da semana e treinos que contam para o nível, cada
// 5 minutos valem 1 série, no máximo 12 por treino (= 1 hora; pedido do André em 14/11/2026). Antes, 30 min de corrida
// eram 1 série (10 XP) e o treino nem contava. Séries por músculo, desafios de séries e a nota continuam com workCount.
export const CARDIO_MIN_PER_SET = 5;
export const CARDIO_CAP = 12;
let EX = {};
/** O app informa o catálogo de exercícios (para saber quais são cardio por tempo). */
export const setExerciseMap = (m) => { EX = m || {}; };
const isCardioTime = (exId) => !!(EX[exId]?.cardio && EX[exId]?.time);

// Wod pelo esforço (desenho de 04/12/2026), só em sessão com wod.xp === 2 (as já guardadas nunca mudam): cada 15
// repetições de uma linha valem 1 série, no mínimo 1 e no máximo 30 (450 repetições), na meia série mais próxima; o Wod
// concluído com o Valendo conta no mínimo 3 séries (XP_RULES.minSets) para presença, meta da semana e treinos.
// O divisor era 10; o André mudou para 15 em 04/12/2026 para uma linha de até 15 reps valer 1 série, como uma série de
// musculação ("uma série vale uma série, em qualquer treino").
export const WOD_REPS = 15;
export const WOD_TETO = 30;
export const WOD_PISO = 3;
/** Esforço de uma linha de Wod: max(1, reps ÷ WOD_REPS), arredondado à meia série, até WOD_TETO. */
export const esforco = (r) => Math.min(WOD_TETO, Math.round(Math.max(1, (+r || 0) / WOD_REPS) * 2) / 2);
/** Exercício de repetições (conhecido no catálogo, sem tempo e sem ser corda): só ele conta pelo esforço. */
const isRepsEx = (exId) => !!EX[exId] && !EX[exId].time && !isJump(exId);

/** Wod concluído (desenho de 04/12/2026): com o Valendo (wod.sig), ao menos uma série feita e o fim de cada tipo. */
export function concluido(sess) {
  const w = sess?.wod;
  if (!w?.sig || !(sessionWorkCount(sess) > 0)) return false;
  if (w.kind === 'emom') return typeof w.total === 'number' && w.ok >= 1;
  if (w.kind === 'amrap') return w.complete === true;
  if (w.kind === 'cardio') return false;
  return typeof w.total === 'number';
}

/**
 * Séries equivalentes de um treino separadas em { n: musculação (como workCount), cardio: cardio por tempo pelos minutos, até CARDIO_CAP }.
 * Com wod.xp === 2 (e sem `porLinha`), a série de exercício de repetições vale setWeight × esforco(reps).
 */
export function treinoSplit(sess, porLinha = false) {
  let n = 0; let cardio = 0;
  const porEsforco = sess?.wod?.xp === 2 && !porLinha;
  for (const e of sess?.entries || []) {
    if (!isCardioTime(e.ex)) {
      const peso = porEsforco && isRepsEx(e.ex) ? (x) => setWeight(x) * esforco(x.r) : xpWeight;
      n += (e.sets || []).reduce((k, x) => k + (x && x.done && !x.warm ? peso(x) : 0), 0); continue;
    }
    for (const x of e.sets || []) if (x && x.done && !x.warm) cardio += setWeight(x) * Math.max(1, Math.floor((+x.r || 0) / (CARDIO_MIN_PER_SET * 60)));
  }
  return { n, cardio: Math.min(CARDIO_CAP, cardio) };
}

/** Séries equivalentes de um treino para presença, meta da semana e contagem de treinos: musculação e cardio somados. */
export function treinoCount(sess) {
  const { n, cardio } = treinoSplit(sess);
  return sess?.wod?.xp === 2 && concluido(sess) ? Math.max(WOD_PISO, n + cardio) : n + cardio;
}

/** Contagem por linha, sem esforço e sem piso (a contagem de antes de 04/12/2026): usada na nota S-D. */
export function linhaCount(sess) {
  const { n, cardio } = treinoSplit(sess, true);
  return n + cardio;
}

/** Número de séries para mostrar: inteiro sem casas; meia série com vírgula ("5,5"). */
export const fmtSets = (n) => (Number.isInteger(n) ? String(n) : n.toLocaleString('pt-BR', { maximumFractionDigits: 1 }));
