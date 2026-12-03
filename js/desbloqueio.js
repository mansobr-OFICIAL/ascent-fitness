// Partes do app liberadas pelo número de treinos (pedido do André, 16/11/2026, proposta 1): Recuperar com 3,
// Resumo com 5, Compartilhar com 6 e Temas de cor com 7. Conta os treinos contados (G.countedTreinos), então quem já
// tem histórico ou restaura um backup já entra com o que o histórico libera. Treino em andamento nunca é bloqueado.

export const UNLOCKS = [
  { k: 'recuperar', n: 3, nome: 'Recuperar', desc: 'quais músculos já descansaram e um treino só com eles' },
  { k: 'resumo', n: 5, nome: 'Resumo', desc: 'o mapa de calor e os números do dia, da semana e do mês' },
  { k: 'compartilhar', n: 6, nome: 'Compartilhar', desc: 'cards com o seu treino, recordes e conquistas' },
  { k: 'temas', n: 7, nome: 'Temas de cor', desc: 'outras cores para as telas do app' },
];
const BY_K = Object.fromEntries(UNLOCKS.map((u) => [u.k, u]));

export const info = (k) => BY_K[k] || null;
/** Liberado? Partes que não estão na lista estão sempre liberadas. */
export const isOpen = (k, treinos) => !BY_K[k] || treinos >= BY_K[k].n;
/** Quantos treinos faltam (0 se já liberou). */
export const missing = (k, treinos) => (BY_K[k] ? Math.max(0, BY_K[k].n - treinos) : 0);
/** O que este treino acabou de liberar (passou de `before` para `after` treinos). */
export const newlyOpen = (before, after) => UNLOCKS.filter((u) => before < u.n && after >= u.n);
/** Próxima parte a liberar, ou null se já liberou tudo. */
export const nextUnlock = (treinos) => UNLOCKS.find((u) => treinos < u.n) || null;
/** "falta 1 treino" / "faltam 3 treinos". */
export const missingText = (n) => (n === 1 ? 'falta 1 treino' : `faltam ${n} treinos`);
