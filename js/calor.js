// Mapa de calor do treino em andamento (Músculos direcionados), pedido do André em 26/11/2026:
// "quanto mais perto de 10 de RPE, mais vermelho (intenso) fica o mapa. Se eu fizer um exercício com 5 de RPE, a intensidade foi
// média, faltando ainda muitas reps para a falha, então o mapa não pode estar vermelho, mas na cor mediana. RPE baixo com muitas
// séries fadiga mais e fica mais vermelho; RPE alto com poucas séries (uma, por exemplo) não pode ficar totalmente vermelho:
// tem que ter uma ponderação entre RPE e séries."
//
// A conta: cada série de trabalho feita vale (peso da série) x (RPE ÷ 10). RPE 10 vale 1, RPE 5 vale 0,5. Série sem RPE (cardio,
// corda, tempo, ou campo em branco) conta como RPE 8. A soma por músculo (alvo 1; auxiliar, o peso de fadiga dele, js/auxdata.js) é dividida pelas séries
// PLANEJADAS do músculo mais trabalhado do treino (ou pela maior carga já feita, se passar): o corpo só chega ao vermelho cheio quando
// o plano inteiro foi feito perto do RPE 10. Funções puras, sem DOM, testadas em tests/calor.test.mjs.
import { setWeight } from './series.js';
import { pesosDe } from './auxiliares.js';

/** RPE que vale para uma série sem RPE. */
export const RPE_PADRAO = 8;
/** Quanto uma série pesa pelo esforço: RPE ÷ 10 (de 0,1 a 1). Sem RPE válido, o do padrão. */
export function fatorRpe(rpe) {
  const r = rpe === '' || rpe == null ? NaN : Number(rpe);
  return (Number.isFinite(r) && r > 0 ? Math.min(10, r) : RPE_PADRAO) / 10;
}
/** Séries de trabalho já feitas numa lista de linhas, cada uma pesada pelo RPE dela (o par D+E conta 1, como sempre). */
export const cargaFeita = (sets) => (sets || []).reduce((n, x) => (x && x.done && !x.warm ? n + setWeight(x) * fatorRpe(x.rpe) : n), 0);

/**
 * Carga por músculo de uma lista de exercícios do treino ({ ex, sets }): primário 1; auxiliar, o peso de fadiga dele (o mapa mostra o
 * quanto cada músculo trabalhou); cada série pesada pelo RPE.
 * `byId`: exercícios por id (com `primaries` ou `primary`, e `secondary`).
 */
export function cargaPorMusculo(entries, byId) {
  const out = {};
  for (const en of entries || []) {
    const ex = byId[en.ex]; if (!ex) continue;
    const n = cargaFeita(en.sets); if (!(n > 0)) continue;
    for (const [m, w] of Object.entries(pesosDe(ex, 'f'))) out[m] = (out[m] || 0) + n * w;
  }
  return out;
}

/** Intensidade de cada músculo (0 a 1) para a escala de cor: carga ÷ o maior entre as séries planejadas e a maior carga feita. */
export function intensidades(carga, plano) {
  const max = Math.max(1, ...Object.values(plano || {}), ...Object.values(carga || {}));
  return Object.fromEntries(Object.entries(carga || {}).filter(([, v]) => v > 0).map(([m, v]) => [m, Math.min(1, v / max)]));
}

/**
 * Intensidade por músculo de um treino já feito (o card de Treino concluído, o resumo do treino e o cartão de compartilhar), pela mesma conta do
 * mapa ao vivo. `entries`: as linhas guardadas no treino (só séries feitas; as que vêm sem `done`, de treino importado, valem como feitas).
 * `plano`: séries planejadas por músculo (a escala); sem ele, as próprias séries feitas.
 */
export function intensidadesDoTreino(entries, byId, plano) {
  const feitas = (entries || []).map((en) => ({ ...en, sets: (en.sets || []).map((x) => (x && x.done === false ? x : { ...x, done: true })) }));
  return intensidades(cargaPorMusculo(feitas, byId), plano);
}
