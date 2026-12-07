// Peso de cada músculo auxiliar num exercício: duas contas, crescimento (c) e fadiga (f), de 0,1 a 1,0 (o principal conta 1).
// Função pura, sem DOM. Dados em js/auxdata.js. Desenho: docs/superpowers/specs/2026-12-06-peso-dos-auxiliares-design.md.
import { PADROES_AUX, FONTES } from './auxdata.js';

// id do exercício -> grupo -> padrão
const IDX = new Map();
for (const p of PADROES_AUX) for (const id of p.ids) { if (!IDX.has(id)) IDX.set(id, {}); for (const g of Object.keys(p.w)) IDX.get(id)[g] ||= p; }

const CACHE = new WeakMap();
const PADRAO = { c: 0.5, f: 0.5, pc: 'padrao', pf: 'padrao', k: null }; // sem padrão: meia série, como antes (Pelland 2026)

/**
 * Auxiliares do exercício com as duas contas: { grupo: { c, f, pc, pf, k } }. k = padrão de onde veio (null = sem padrão).
 * Só os grupos de ex.secondary que não são principais. {} para exercício sem auxiliares ou inválido; exercício fora do catálogo
 * (cadastrado pela pessoa, sem padrão) fica com 0,5/0,5.
 */
export function auxDe(ex) {
  if (!ex || typeof ex !== 'object') return {};
  if (CACHE.has(ex)) return CACHE.get(ex);
  const prim = new Set((ex.primaries || [ex.primary]).filter(Boolean)); const mine = IDX.get(ex.id) || {}; const out = {};
  for (const g of ex.secondary || []) {
    if (prim.has(g) || out[g]) continue;
    const p = mine[g]; out[g] = p ? { ...p.w[g], k: p.k } : { ...PADRAO };
  }
  CACHE.set(ex, out);
  return out;
}

/** Alongamento e liberação conta 0,1 também para o principal (decisão do André, 06/12/2026): alongar quase não faz crescer nem
 *  cansa (meta-análises de 2024: efeito trivial com as durações comuns, Arntz e colaboradores; pequeno só com sessões muito longas,
 *  Warneke e colaboradores). */
export const ALONGAMENTO = 0.1;
const CACHE_P = { c: new WeakMap(), f: new WeakMap() };

/**
 * Quanto uma série do exercício conta para cada músculo: { músculo: peso }. `conta`: 'c' (crescimento: volume, evolução, avatar)
 * ou 'f' (fadiga: recuperação, mapa de calor). Principal 1 (alongamento, 0,1); auxiliar, o peso dele (js/auxdata.js).
 */
export function pesosDe(ex, conta = 'c') {
  if (!ex || typeof ex !== 'object') return {};
  const cache = CACHE_P[conta] || CACHE_P.c; const k = conta === 'f' ? 'f' : 'c';
  if (cache.has(ex)) return cache.get(ex);
  const out = {}; const prim = ex.cat === 'stretching' ? ALONGAMENTO : 1;
  for (const g of (ex.primaries || [ex.primary]).filter(Boolean)) out[g] = prim;
  for (const [g, v] of Object.entries(auxDe(ex))) out[g] = ex.cat === 'stretching' ? Math.min(v[k], ALONGAMENTO) : v[k];
  cache.set(ex, out);
  return out;
}

/** A conta de antes (até 06/12/2026): principal 1 e cada auxiliar 0,5, alongamento inclusive. Só para semanas de desafio já
 *  fechadas, que ficam como estavam (nenhum XP ganho some). */
export function pesosAntigos(ex) {
  const out = {};
  for (const g of (ex?.primaries || [ex?.primary]).filter(Boolean)) out[g] = (out[g] || 0) + 1;
  for (const g of ex?.secondary || []) out[g] = (out[g] || 0) + 0.5;
  return out;
}

/** Fontes dos pesos dos auxiliares de um exercício, curtas, sem repetir ("Kubo e colaboradores, Eur J Appl Physiol 2019", "mecânica do
 *  movimento"), para a linha "Base" da ficha. Vazio quando não há auxiliar com padrão. */
export function fontesDe(ex) {
  const ks = new Set(Object.values(auxDe(ex)).map((v) => v.k).filter(Boolean));
  const fs = new Set(PADROES_AUX.filter((p) => ks.has(p.k)).flatMap((p) => p.fonte.split(/\s+/)));
  return [...fs].map((f) => (f === 'mecanica' ? 'mecânica do movimento' : (FONTES[f] || f).split(' (')[0]));
}
