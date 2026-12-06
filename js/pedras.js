// Pedras do Wod (05/12/2026; docs/superpowers/specs/2026-12-05-pedras-do-wod-design.md). Funções puras, sem tela.
// As pedras são fotos de pedras famosas de escalada, novas imagens para o Início. São 7 comuns e 3 Premium. Regras do desenho:
// - Pontos: cada dia do calendário com Wod concluído vale 1 ponto (no máximo 1 vez por dia, como o XP de "Wod concluído"); se um
//   clássico com carimbo de via (viaDe) foi concluído naquele dia, o dia vale 2. Clássico alterado (cl sem via) vale 1.
// - A cada 10 pontos, 1 escolha de pedra comum entre 3 (até as 7). Mesma regra de oferta dos cumes: 2 inéditas e 1 que sobrou.
// - Premium pelas Vias clássicas: Bronze em 3 clássicos diferentes, Prata em 5, Ouro em 3. Cada limite batido libera 1 Premium,
//   à escolha; se os limites batidos cobrem todas as que faltam, todas entram de uma vez.
// Guardado em `state.pedras` (campo opcional; a versão do esquema continua 10):
//   { v: 1, tem: [pedras da pessoa, na ordem em que vieram], oferta: [as 3 opções em aberto] | null, vistos: [já oferecidas],
//     sobra: [o que sobrou da última oferta], novo: [Premium que entraram e a pessoa ainda não viu] }
// O que o histórico dá (pontos, escolhas, limites) não é gravado: sai dos treinos.
import { concluido } from './series.js';
import { viaDe, marcas } from './vias.js';

export const VERSAO = 1;
export const COMUNS = ['dedo', 'riscada', 'roraima', 'fitzroy', 'trango', 'trecime', 'meteora'];
export const PREMIUM = ['bau', 'pao', 'capitan'];
export const TODAS = [...COMUNS, ...PREMIUM];
/** Números da regra: pontos por escolha, pontos do dia com clássico, opções por oferta e limites do Premium [marca mínima, clássicos diferentes]. */
export const REGRAS = { pontos: 10, classico: 2, opcoes: 3, premium: [[1, 3], [2, 5], [3, 3]] };

const MAX = COMUNS.length;
const ehComum = (k) => COMUNS.includes(k);
const lista_ = (x) => (Array.isArray(x) ? x : []);
const unicos = (a) => [...new Set(a)];

/** As pedras guardadas, consertadas: sem o campo, nenhuma. Id desconhecido e repetido saem; oferta só de comum que a pessoa não tem. */
export function reparar(p) {
  const o = p && typeof p === 'object' && !Array.isArray(p) ? p : {};
  const tem = unicos(lista_(o.tem).filter((k) => TODAS.includes(k)));
  const fora = (a) => unicos(lista_(a).filter((k) => ehComum(k) && !tem.includes(k)));
  const oferta = fora(o.oferta);
  return { v: VERSAO, tem, oferta: oferta.length ? oferta : null, vistos: fora(o.vistos), sobra: fora(o.sobra), novo: unicos(lista_(o.novo).filter((k) => tem.includes(k))) };
}

/**
 * O que o histórico dá. Pontos: sessões com `wod.xp === 2` e Wod concluído, agrupadas por dia do calendário local
 * (`toDateString`, como `wodConcluidos`); o dia vale 2 se alguma tem `viaDe`, senão 1. Devolve
 * { pontos, escolhas (até 7), falta (pontos até a próxima escolha; 0 com as 7), classicos ({ 1, 2, 3 }: clássicos diferentes com
 * marca de pelo menos m), premium (limites batidos, 0..3), proxPremium ({ marca, tem, precisa } do primeiro limite não batido, ou null) }.
 */
export function ganhos(sessions) {
  const R = REGRAS; const dia = new Map();
  for (const s of sessions || []) {
    if (s.wod?.xp !== 2 || !concluido(s)) continue;
    const d = new Date(s.date).toDateString();
    dia.set(d, Math.max(dia.get(d) || 0, viaDe(s) ? R.classico : 1));
  }
  let pontos = 0; for (const v of dia.values()) pontos += v;
  const escolhas = Math.min(MAX, Math.floor(pontos / R.pontos));
  const falta = escolhas >= MAX ? 0 : R.pontos - (pontos % R.pontos);
  const marcaDe = Object.values(marcas(sessions || []).porVia).map((v) => v.marca);
  const classicos = { 1: 0, 2: 0, 3: 0 }; for (const m of [1, 2, 3]) classicos[m] = marcaDe.filter((x) => x >= m).length;
  const premium = R.premium.filter(([m, n]) => classicos[m] >= n).length;
  const prox = R.premium.find(([m, n]) => classicos[m] < n);
  return { pontos, escolhas, falta, classicos, premium, proxPremium: prox ? { marca: prox[0], tem: classicos[prox[0]], precisa: prox[1] } : null };
}

const comuns = (p) => p.tem.filter(ehComum);
const premiums = (p) => p.tem.filter((k) => !ehComum(k));
/** Escolhas de pedra comum que a pessoa ainda não fez. */
export const pendentes = (p, g) => Math.max(0, Math.min(MAX, +g.escolhas || 0) - comuns(p).length);
/** Pedras Premium que os limites batidos já deram e a pessoa ainda não pegou. */
export const pendPremium = (p, g) => Math.max(0, Math.min(PREMIUM.length, +g.premium || 0) - premiums(p).length);

/**
 * As opções da próxima escolha. Mesma regra de `novaOferta` em js/colecao.js (André, 24/11/2026), aplicada às pedras comuns
 * (cópia própria para não ligar os dois módulos): 3 pedras que a pessoa não tem; a primeira oferta traz as 3 primeiras;
 * as seguintes, 2 inéditas e 1 que sobrou da anterior; faltando inéditas, completa com as oferecidas há mais tempo.
 */
export function novaOferta(p) {
  const N = REGRAS.opcoes; const falta = COMUNS.filter((k) => !p.tem.includes(k));
  if (falta.length <= N) return falta;
  const ineditos = falta.filter((k) => !p.vistos.includes(k));
  if (!p.vistos.length) return ineditos.slice(0, N);
  const rep = p.sobra.find((k) => falta.includes(k)); const out = ineditos.slice(0, N - 1);
  if (rep) out.push(rep);
  for (const k of [...p.vistos, ...falta]) { if (out.length >= N) break; if (falta.includes(k) && !out.includes(k)) out.push(k); }
  return out;
}

/**
 * Põe as pedras em dia com o histórico (`g` = ganhos): se os limites batidos cobrem todas as Premium que faltam, elas entram de
 * uma vez (e ficam em `novo` até a pessoa ver); havendo escolha comum pendente sem oferta em aberto, guarda a oferta seguinte
 * (para as opções não mudarem de uma abertura para outra). Devolve { ped, mudou, novas: [Premium que entraram agora] }.
 */
export function atualizar(p, g) {
  const c = { ...p, tem: [...p.tem], vistos: [...p.vistos], novo: [...p.novo] }; let mudou = false;
  const faltam = PREMIUM.filter((k) => !c.tem.includes(k));
  const novas = faltam.length && pendPremium(c, g) >= faltam.length ? faltam : [];
  if (novas.length) { c.tem.push(...novas); c.novo.push(...novas); mudou = true; }
  if (!c.oferta && pendentes(c, g) > 0) { const o = novaOferta(c); if (o.length) { c.oferta = o; c.vistos = [...c.vistos.filter((k) => !o.includes(k)), ...o]; mudou = true; } }
  return { ped: c, mudou, novas };
}

/** Escolhe `k` entre as opções em aberto: entra nas pedras e o resto da oferta fica como "sobra". Devolve as pedras novas, ou null. */
export function escolher(p, k) {
  if (!p.oferta || !p.oferta.includes(k) || p.tem.includes(k)) return null;
  return { ...p, tem: [...p.tem, k], sobra: p.oferta.filter((x) => x !== k), oferta: null };
}
/** Escolhe a Premium `k` (uma que falta, com limite batido sobrando). Devolve as pedras novas, ou null. */
export function escolherPremium(p, g, k) {
  if (!PREMIUM.includes(k) || p.tem.includes(k) || pendPremium(p, g) <= 0) return null;
  return { ...p, tem: [...p.tem, k] };
}

/**
 * Treino apagado (tira o que o treino deu). `g` = ganhos do histórico SEM o treino. Premium acima dos limites que restam e comuns
 * acima das escolhas que restam saem, a mais recente primeiro (ordem de `tem`); a oferta que não é mais devida some.
 * Devolve { ped, tirou: { pedras: [...], oferta: true|false } }.
 */
export function devolver(p, g) {
  const c = { ...p, tem: [...p.tem] }; const tirou = { pedras: [], oferta: false };
  const tira = (k) => { c.tem = c.tem.filter((x) => x !== k); tirou.pedras.push(k); };
  for (const k of premiums(c).slice(Math.max(0, Math.min(PREMIUM.length, +g.premium || 0))).reverse()) tira(k);
  for (const k of comuns(c).slice(Math.max(0, Math.min(MAX, +g.escolhas || 0))).reverse()) tira(k);
  c.novo = p.novo.filter((k) => c.tem.includes(k)); c.sobra = p.sobra.filter((k) => !c.tem.includes(k)); c.vistos = p.vistos.filter((k) => !c.tem.includes(k));
  if (c.oferta && pendentes(c, g) <= 0) { c.oferta = null; tirou.oferta = true; }
  return { ped: c, tirou };
}

/** A pessoa viu a Premium nova `k`: sai da lista de novas. */
export const visto = (p, k) => (p.novo.includes(k) ? { ...p, novo: p.novo.filter((x) => x !== k) } : p);
/** As 10 pedras para a tela, na ordem: { k, premium, tem }. */
export const lista = (p) => TODAS.map((k) => ({ k, premium: !ehComum(k), tem: p.tem.includes(k) }));

/** O que o Início mostra: o cume em uso (`col.uso`) se a pessoa o tem, ou a pedra em uso se está em `p.tem`; senão o último cume da coleção. */
export function imagem(col, p) {
  const k = col?.uso;
  if (k && (ehComum(k) || PREMIUM.includes(k) ? (p?.tem || []).includes(k) : (col.tem || []).includes(k))) return k;
  return (col?.tem || [])[(col?.tem || []).length - 1] || 'basica';
}
