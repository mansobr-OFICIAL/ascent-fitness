// Coleção de cumes (etapa 4 da rotina sugerida, 24/11/2026; docs/rotina-sugerida.md). Funções puras, sem tela.
// Os cumes são as imagens da montanha do Início. São 11 comuns (parados) e o Premium: a versão animada de cada comum e mais
// 4 cumes novos, que só existem animados. Regras fechadas com o André em 24/11/2026:
// - Comuns: o Básico vem desde o começo. Os outros 10 saem por ESCOLHA de 1 entre 3. A pessoa ganha uma escolha no 1º treino
//   e nos treinos 6, 12, 18, 24 e 30; depois do treino 30, uma a cada 2 semanas com a meta batida (não precisam ser seguidas);
//   e mais uma ao chegar ao cume da primeira subida. Escolha não feita fica guardada.
// - Oferta (regra dele): sempre 3 opções; a oferta seguinte traz 2 inéditos e 1 repetido que sobrou da anterior.
// - Premium: semanas SEGUIDAS com a meta batida. Os 4 novos saem com 3, 6, 12 e 20 seguidas (vale a maior sequência: ganhou,
//   fica). A cada 2 semanas seguidas, a pessoa dá movimento a um cume comum que já tem; quebrou, a contagem recomeça.
// Guardado em `state.cumes` (campo opcional; a versão do esquema continua 10):
//   { v: 1, tem: [cumes da pessoa], uso: o cume do Início, oferta: [as 3 opções em aberto] | null, vistos: [já oferecidos, do
//     mais antigo ao mais recente], sobra: [o que sobrou da última oferta], anim: [comuns com movimento], topo: data do 1º cume,
//     novo: [cumes do Premium que entraram e a pessoa ainda não viu] }
// `uso` também pode ser uma PEDRA do Wod (id de js/pedras.js): reparar e devolver a mantêm; se a pessoa a tem, quem confere é o app (PE.imagem).
// O que o histórico dá (treinos, semanas, sequência) não é gravado: sai dos treinos e da meta de cada semana, como na subida.
import { weekStart, goalBonuses, XP_RULES } from './gamify.js';
import { treinoCount } from './series.js';
import { TODAS as PEDRAS } from './pedras.js';

export const VERSAO = 1;
/** Os 11 comuns, na ordem da coleção (o Básico vem desde o começo). */
export const COMUNS = ['basica', 'cumes', 'facetas', 'alvorada', 'mapa', 'aurora', 'pixel', 'nevasca', 'nanquim', 'vulcao', 'brilho'];
/** Os 4 novos, só do Premium: [cume, semanas seguidas com a meta batida]. */
export const NOVOS = [['cerejeira', 3], ['tempestade', 6], ['lactea', 12], ['eclipse', 20]];
export const TODOS = [...COMUNS, ...NOVOS.map((x) => x[0])];
/** Números da regra: treinos que dão escolha, semanas de meta por escolha depois deles, opções por oferta e semanas seguidas por animação. */
export const REGRAS = { treinos: [1, 6, 12, 18, 24, 30], semanas: 2, opcoes: 3, animaCada: 2 };

const DIA = 86400000;
const MAX = COMUNS.length - 1; // escolhas que existem: todos os comuns menos o Básico
const proxima = (k) => weekStart(k + 7 * DIA + DIA / 2); // a segunda-feira seguinte, sem depender de horário de verão
const ehComum = (k) => COMUNS.includes(k);
const lista_ = (x) => (Array.isArray(x) ? x : []);
const unicos = (a) => [...new Set(a)];

/** A coleção guardada, consertada: sem o campo, a pessoa tem o Básico em uso. Cume que não existe mais (o Neon) sai. */
export function reparar(c) {
  const o = c && typeof c === 'object' && !Array.isArray(c) ? c : {};
  const tem = unicos(['basica', ...lista_(o.tem).filter((k) => TODOS.includes(k))]);
  const fora = (a) => unicos(lista_(a).filter((k) => ehComum(k) && !tem.includes(k)));
  const oferta = fora(o.oferta);
  return { v: VERSAO, tem, uso: tem.includes(o.uso) || PEDRAS.includes(o.uso) ? o.uso : 'basica', oferta: oferta.length ? oferta : null, vistos: fora(o.vistos), sobra: fora(o.sobra),
    anim: unicos(lista_(o.anim).filter((k) => ehComum(k) && tem.includes(k))), topo: Number.isFinite(+o.topo) && +o.topo > 0 ? +o.topo : 0,
    novo: unicos(lista_(o.novo).filter((k) => !ehComum(k) && tem.includes(k))) };
}

/**
 * O que o histórico dá. `goal` = meta semanal (número, ou função segunda-feira → meta daquela semana); `topo` = a pessoa já
 * chegou ao cume da primeira subida. Devolve:
 *   treinos (válidos, com 3 séries ou mais), marcos (quantos dos treinos da regra já passaram), semanasDepois (semanas com a meta
 *   batida depois da semana do treino 30), escolhas (total de escolhas que o histórico dá, até 10),
 *   proximo ({ tipo: 'treinos', falta, em } | { tipo: 'semanas', falta } | null quando não há mais o que liberar),
 *   seguidas (semanas seguidas com a meta agora; a semana em andamento não quebra), maior (a maior sequência do histórico),
 *   animacoes (uma a cada 2 semanas seguidas, somando todas as sequências), proxAnim ({ falta }) e
 *   proxNovo ({ k, falta, em } do próximo cume novo, ou null).
 */
export function ganhos(sessions, { goal = 4, now = Date.now(), topo = false } = {}) {
  const R = REGRAS; const validos = [...(sessions || [])].filter((s) => treinoCount(s) >= XP_RULES.minSets).sort((a, b) => a.date - b.date);
  const treinos = validos.length; const marcos = R.treinos.filter((n) => treinos >= n).length; const ultimo = R.treinos[R.treinos.length - 1];
  const batidas = goalBonuses(sessions || [], goal).map((b) => b.week).sort((a, b) => a - b); const tem = new Set(batidas);
  const corte = treinos >= ultimo ? weekStart(validos[ultimo - 1].date) : Infinity;
  const semanasDepois = batidas.filter((k) => k > corte).length;
  const escolhas = Math.min(MAX, marcos + Math.floor(semanasDepois / R.semanas) + (topo ? 1 : 0));
  let proximo = null;
  if (escolhas < MAX) { const em = R.treinos.find((n) => n > treinos); proximo = em ? { tipo: 'treinos', falta: em - treinos, em } : { tipo: 'semanas', falta: R.semanas - (semanasDepois % R.semanas) }; }
  // sequências de semanas com a meta: semana fechada sem a meta quebra; a semana em andamento, não
  const atual = weekStart(now); let seq = 0; let maior = 0; let animacoes = 0; const fecha = () => { animacoes += Math.floor(seq / R.animaCada); seq = 0; };
  if (batidas.length) for (let k = batidas[0]; k <= atual; k = proxima(k)) { if (tem.has(k)) { seq++; maior = Math.max(maior, seq); } else if (k < atual) fecha(); }
  const seguidas = seq; fecha();
  const novo = NOVOS.find(([, n]) => n > maior);
  return { treinos, marcos, semanasDepois, escolhas, proximo, seguidas, maior, animacoes,
    proxAnim: { falta: R.animaCada - (seguidas % R.animaCada) }, proxNovo: novo ? { k: novo[0], falta: Math.max(1, novo[1] - seguidas), em: novo[1] } : null };
}

const comunsDe = (col) => col.tem.filter(ehComum);
/** Escolhas de cume comum que a pessoa ainda não fez. */
export const pendentes = (col, g) => Math.max(0, Math.min(MAX, +g.escolhas || 0) - (comunsDe(col).length - 1));
/** Animações que a pessoa pode dar agora: o que as semanas seguidas deram, até onde há cume comum sem movimento. */
export const animPendentes = (col, g) => Math.max(0, Math.min(+g.animacoes || 0, comunsDe(col).length) - col.anim.length);

/**
 * As opções da próxima escolha (regra do André): 3 cumes que a pessoa não tem. A primeira oferta traz os 3 primeiros da coleção;
 * as seguintes, 2 inéditos e 1 repetido que sobrou da oferta anterior. Quando faltam inéditos, completa com os oferecidos há
 * mais tempo; quando sobram 3 ou menos, oferece o que falta.
 */
export function novaOferta(col) {
  const N = REGRAS.opcoes; const falta = COMUNS.filter((k) => !col.tem.includes(k));
  if (falta.length <= N) return falta;
  const ineditos = falta.filter((k) => !col.vistos.includes(k));
  if (!col.vistos.length) return ineditos.slice(0, N);
  const rep = col.sobra.find((k) => falta.includes(k)); const out = ineditos.slice(0, N - 1);
  if (rep) out.push(rep);
  for (const k of [...col.vistos, ...falta]) { if (out.length >= N) break; if (falta.includes(k) && !out.includes(k)) out.push(k); }
  return out;
}

/**
 * Põe a coleção em dia com o histórico (`g` = ganhos): os novos do Premium que a maior sequência já deu, a data do primeiro
 * cume (`topo`, se chegou agora) e, havendo escolha pendente sem oferta em aberto, a oferta seguinte (que fica guardada, para
 * as opções não mudarem de uma abertura para outra). Os cumes do Premium que entram ficam em `novo` até a pessoa ver (visto).
 * Devolve { col, mudou, novos: [cumes do Premium que entraram agora] }.
 */
export function atualizar(col, g, { topo = 0 } = {}) {
  const c = { ...col, tem: [...col.tem], vistos: [...col.vistos] }; let mudou = false;
  const novos = NOVOS.filter(([k, n]) => (+g.maior || 0) >= n && !c.tem.includes(k)).map((x) => x[0]);
  if (novos.length) { c.tem.push(...novos); c.novo = [...col.novo, ...novos]; mudou = true; }
  if (!c.topo && +topo > 0) { c.topo = +topo; mudou = true; }
  if (!c.oferta && pendentes(c, g) > 0) { const o = novaOferta(c); if (o.length) { c.oferta = o; c.vistos = [...c.vistos.filter((k) => !o.includes(k)), ...o]; mudou = true; } }
  return { col: c, mudou, novos };
}

/**
 * Treino apagado (decisão do André, 30/11/2026: apagar tira tudo o que o treino deu). `g` = ganhos do histórico SEM o treino.
 * Tira o que passou do que o histórico dá, sempre o mais recente primeiro (a ordem de `tem` e de `anim` é a da conquista):
 * comuns escolhidos além das escolhas que restam, a oferta em aberto que não é mais devida, os novos do Premium acima da maior
 * sequência que restou e os movimentos além das animações que restam. Cume em uso que saiu: volta ao último que ficou.
 * Devolve { col, tirou: { cumes: [...], anim: [...], oferta: true|false } }.
 */
export function devolver(col, g) {
  const c = { ...col, tem: [...col.tem], anim: [...col.anim], novo: [...col.novo] }; const tirou = { cumes: [], anim: [], oferta: false };
  const tira = (k) => { c.tem = c.tem.filter((x) => x !== k); tirou.cumes.push(k); if (c.anim.includes(k)) c.anim = c.anim.filter((x) => x !== k); c.novo = c.novo.filter((x) => x !== k); };
  for (const [k, n] of NOVOS) if (c.tem.includes(k) && (+g.maior || 0) < n) tira(k);
  const escolhidos = c.tem.filter((k) => ehComum(k) && k !== 'basica');
  for (const k of escolhidos.slice(Math.max(0, Math.min(MAX, +g.escolhas || 0))).reverse()) tira(k);
  if (c.oferta && pendentes(c, g) <= 0) { c.oferta = null; tirou.oferta = true; }
  const sobra = c.anim.length - Math.min(+g.animacoes || 0, comunsDe(c).length);
  if (sobra > 0) { const fora = c.anim.slice(-sobra); c.anim = c.anim.slice(0, -sobra); tirou.anim.push(...fora); }
  if (!c.tem.includes(c.uso) && !PEDRAS.includes(c.uso)) c.uso = c.tem[c.tem.length - 1] || 'basica';
  return { col: c, tirou };
}

/** Escolhe `k` entre as opções em aberto: o cume entra na coleção e o resto da oferta fica como "sobra". Devolve a coleção nova, ou null. */
export function escolher(col, k) {
  if (!col.oferta || !col.oferta.includes(k) || col.tem.includes(k)) return null;
  return { ...col, tem: [...col.tem, k], sobra: col.oferta.filter((x) => x !== k), oferta: null };
}
/** A pessoa viu o cume novo `k` do Premium: sai da lista de novos. Devolve a coleção (a mesma, se não havia o que tirar). */
export const visto = (col, k) => (col.novo.includes(k) ? { ...col, novo: col.novo.filter((x) => x !== k) } : col);
/** O cume tem movimento? Os novos do Premium já vêm animados; um comum, quando a pessoa deu a animação a ele. */
export const animado = (col, k) => col.tem.includes(k) && (!ehComum(k) || col.anim.includes(k));
/** Dá movimento ao cume comum `k` (que a pessoa tem e ainda está parado). Devolve a coleção nova, ou null. */
export const animar = (col, k) => (ehComum(k) && col.tem.includes(k) && !col.anim.includes(k) ? { ...col, anim: [...col.anim, k] } : null);
/** Põe o cume `k` no Início (só o que a pessoa tem; `pedrasTem` = as pedras do Wod que ela tem). Devolve a coleção nova, ou null. */
export const usar = (col, k, pedrasTem = []) => (col.tem.includes(k) || pedrasTem.includes(k) ? { ...col, uso: k } : null);

/** Os 15 cumes para a tela, na ordem: { k, premium (cume novo, só animado), tem, uso, anim, semanas (seguidas que o liberam; 0 nos comuns) }. */
export const lista = (col) => TODOS.map((k) => ({ k, premium: !ehComum(k), tem: col.tem.includes(k), uso: col.uso === k, anim: animado(col, k), semanas: NOVOS.find((x) => x[0] === k)?.[1] || 0 }));
