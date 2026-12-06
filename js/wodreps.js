// Reps por rodada do Wod (funções puras, sem DOM e sem importar nada).
// Ficam no próprio plano do item: plan[k].r é a rep da rodada k, e o plano só tem mais de uma entrada quando as reps
// variam (21-15-9). Item simples continua com uma entrada (ou nenhuma) e min = max = reps de todas as rodadas.
// min e max guardam a rep da PRIMEIRA rodada: o app antigo, que só lê min, faz 21-21-21 e não 9-9-9.

const PADRAO = 10;

/** Reps de cada rodada (tamanho rounds). Plano que varia vale; qualquer outro caso é o formato simples (min). */
export const lista = (it, rounds) => {
  const p = it?.plan;
  if (p && p.length > 1) {
    const l = Array.from({ length: rounds }, (_, k) => +p[Math.min(k, p.length - 1)].r);
    if (l.every((r) => r > 0) && l.some((r) => r !== l[0])) return l;
  }
  return Array.from({ length: rounds }, () => +it?.min || PADRAO);
};

/** As rodadas têm reps diferentes? */
export const varia = (it, rounds) => {
  const l = lista(it, rounds);
  return l.some((r) => r !== l[0]);
};

/** '21-15-9', ou um valor só quando não varia. fmt formata cada valor (ex.: segundos). */
export const texto = (it, rounds, fmt = String) => {
  const l = lista(it, rounds);
  return (varia(it, rounds) ? l : [l[0]]).map((r) => fmt(r)).join('-');
};

/** Ajusta o plano ao número de rodadas: repete a última entrada ou corta o fim; tudo igual volta ao simples. */
export const ajusta = (it, rounds) => {
  if (!(it?.plan?.length > 1)) return it;
  const p = it.plan; const l = lista(it, p.length);
  p.forEach((x, j) => { x.r = l[j]; }); // parte do que a tela mostra (plano inválido ou todo igual vale o min)
  while (p.length < rounds) p.push({ ...p[p.length - 1] });
  if (p.length > rounds) p.length = Math.max(rounds, 1);
  if (p.every((x) => x.r === p[0].r)) it.plan = [p[0]];
  it.min = it.max = it.plan[0].r;
  return it;
};

/** Põe n reps na rodada k, abrindo o plano em rounds entradas (cópias da primeira: carga, km e salto duplo seguem). */
export const define = (it, rounds, k, n) => {
  const l = lista(it, Math.max(rounds, k + 1)); // o que a tela mostra (R1..Rn)
  if (!(it.plan?.length > 0)) it.plan = [{ w: '', r: +it.min || PADRAO }];
  it.plan = it.plan.map((x) => ({ ...x }));
  while (it.plan.length < rounds) it.plan.push({ ...it.plan[0] });
  while (it.plan.length <= k) it.plan.push({ ...it.plan[it.plan.length - 1] });
  it.plan.forEach((x, j) => { x.r = l[Math.min(j, l.length - 1)]; });
  it.plan[k].r = n;
  it.min = it.max = it.plan[0].r; // o plano já é o que a tela mostra: min acompanha a R1 antes do ajusta (tudo igual vale o novo valor)
  if (it.plan.length > 1) ajusta(it, rounds);
  return it;
};

/** Mesmas reps em todas as rodadas. */
export const todas = (it, n) => {
  it.plan = [{ ...(it.plan?.[0] || { w: '' }), r: n }];
  it.min = it.max = n;
  return it;
};

/** Grava a carga (campo 'w' ou 'km') em todas as entradas do plano. */
export const carga = (it, campo, v) => {
  (it.plan || []).forEach((x) => { x[campo] = v; });
  return it;
};
