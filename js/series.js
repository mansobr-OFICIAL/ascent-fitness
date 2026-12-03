// Contagem de séries de trabalho (funções puras, sem DOM e sem importar nada).
// Séries D e E (um lado de cada vez): cada lado vale meia série, então o par D+E conta como uma série e um lado só,
// como meia (decisão do André em 14/11/2026, "para não ficar injusto"). Vale para XP, nota, desafios, conquistas e
// séries por músculo. Volume (kg) e recordes continuam por linha: cada lado tem o próprio peso e as próprias reps.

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

/** Séries equivalentes de um treino separadas em { n: musculação (como workCount), cardio: cardio por tempo pelos minutos, até CARDIO_CAP }. */
export function treinoSplit(sess) {
  let n = 0; let cardio = 0;
  for (const e of sess?.entries || []) {
    if (!isCardioTime(e.ex)) { n += (e.sets || []).reduce((k, x) => k + (x && x.done && !x.warm ? xpWeight(x) : 0), 0); continue; }
    for (const x of e.sets || []) if (x && x.done && !x.warm) cardio += setWeight(x) * Math.max(1, Math.floor((+x.r || 0) / (CARDIO_MIN_PER_SET * 60)));
  }
  return { n, cardio: Math.min(CARDIO_CAP, cardio) };
}

/** Séries equivalentes de um treino para presença, meta da semana e contagem de treinos: musculação e cardio somados. */
export function treinoCount(sess) {
  const { n, cardio } = treinoSplit(sess);
  return n + cardio;
}

/** Número de séries para mostrar: inteiro sem casas; meia série com vírgula ("5,5"). */
export const fmtSets = (n) => (Number.isInteger(n) ? String(n) : n.toLocaleString('pt-BR', { maximumFractionDigits: 1 }));
