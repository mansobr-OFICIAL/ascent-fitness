// Pular corda (pedido do André, 17/11/2026): conta só a quantidade de saltos, sem carga, e cada série pode ser de salto
// simples ou de salto duplo (a corda passa duas vezes por salto). No XP, a série de salto duplo vale 2 séries e a de
// simples vale 1 ("salto simples o XP tem 1x, duplo 2x"). Recorde de saltos compara em saltos equivalentes (1 duplo = 2).
// Séries por músculo, nota e desafios de séries continuam contando 1 por série (o duplo não cansa o dobro de músculos).
// Guardado na própria série: `dup: true` (sem campo = simples). Funções puras, sem DOM.

/** Exercícios de saltos com corda. */
export const JUMP_IDS = new Set(['Rope_Jumping']);
export const isJump = (exOrId) => JUMP_IDS.has(typeof exOrId === 'string' ? exOrId : exOrId?.id);

/** Multiplicador da série: duplo = 2, simples = 1. */
export const dupFactor = (s) => (s?.dup ? 2 : 1);

/** Saltos equivalentes de uma série (para recordes): duplo conta em dobro. */
export const jumpsOf = (s) => (+s?.r || 0) * dupFactor(s);

/** Texto curto do tipo de salto. */
export const dupLabel = (s) => (s?.dup ? 'Duplo' : 'Simples');

/** Texto de uma série de corda: "120 saltos" ou "60 saltos duplos". */
export const jumpText = (r, dup) => `${r} salto${+r === 1 ? '' : 's'}${dup ? ` duplo${+r === 1 ? '' : 's'}` : ''}`;
