// Exercícios parecidos com um exercício do plano (pedido do André, 24/11/2026): para a troca com motivo na rotina sugerida e
// para as variações dos complementos no meio da trilha. "Parecido em tudo, se possível só trocando a ferramenta, a máquina ou o
// modo de fazer": mesmo músculo principal, mesma mecânica (composto ou isolado), mesma família de movimento (agachamento, supino,
// remada...) e, de preferência, outro equipamento. Funções puras, sem tela e sem estado.
import { EXERCISES } from './data.js';
import { mesmaParte } from './regioes.js';

/** Equipamento do exercício, nas chaves do plano: barra, halter, polia, maq, corpo ou outro (kettlebell, elástico, bola...). */
export function eqDe(e) {
  const q = e?.equip || [];
  if (q.includes('barra') || q.includes('barra-w')) return 'barra';
  if (q.includes('halter')) return 'halter';
  if (q.includes('polia')) return 'polia';
  if (q.includes('maquina')) return 'maq';
  if (!q.length || q.every((k) => k === 'peso-corporal' || k === 'banco')) return 'corpo';
  return 'outro';
}
/** O que cada lugar de treino tem (o mesmo recorte do catálogo do plano, js/plano.js). */
const NO_LUGAR = { gym: ['maq', 'polia', 'halter', 'barra', 'corpo'], predio: ['maq', 'polia', 'halter', 'corpo'], casa: ['halter', 'corpo'], corpo: ['corpo'] };

// famílias de movimento, pelo nome em inglês do catálogo (palavra inteira, para "machine" não virar "chin")
const FAMILIAS = ['leg press', 'squat', 'lunge', 'deadlift', 'bridge', 'thrust', 'press', 'push-up', 'pushup', 'fly', 'flye', 'pullover', 'pulldown', 'pull-up', 'pullup', 'chin', 'row', 'curl', 'pushdown',
  'extension', 'kickback', 'dip', 'raise', 'shrug', 'crunch', 'plank', 'calf'].map((f) => [f, new RegExp(`\\b${f.replace(/[- ]/g, '[- ]?')}(s|es)?\\b`, 'i')]);
export const familias = (e) => FAMILIAS.filter(([, re]) => re.test(e?.en || '')).map(([f]) => f);
const UM_LADO = /one[- ]arm|one[- ]leg|single[- ]|alternat|unilateral/i;
// exercícios de estabilização do tronco (segurar a posição ou resistir ao movimento): contam como "derivados" uns dos outros
const ESTAVEL = /\bplanks?\b|\bbridges?\b|dead bug|pallof|roll[- ]?out|hollow|bird[- ]?dog|stability/i;
export const estabiliza = (e) => ESTAVEL.test(e?.en || '');
export const umLado = (e) => UM_LADO.test(e?.en || '');
const FORCA = ['strength', 'powerlifting'];
// mesma parte do músculo (etapa 5 das regiões, 05/12/2026): vale mais que outro equipamento e o nível, para o supino inclinado
// trocar primeiro por outro de peito superior; exercício sem dado de região não ganha nem perde
const PESO_PARTE = 4;

/**
 * Até `n` exercícios parecidos com `ex`, do mais parecido ao menos: [{ e, eq, outroEq }].
 * opts: `lugar` (gym, predio, casa, corpo), `evita` (ids que a pessoa pediu para não sugerir), `fora` (ids que já estão no treino),
 * `outroEquip` (true = só com equipamento diferente: "não tenho essa máquina"), `preferidos` (ids do catálogo do plano, que ganham
 * um ponto e meio por já terem carga de começo), `lista` (catálogo; o do app por padrão).
 * Mesmo foco na parte do músculo (regioes.js, mesmaParte) vale até 4 pontos (etapa 5 das regiões, 05/12/2026).
 * O músculo principal nunca muda. Se faltar opção, afrouxam, nesta ordem: a mecânica, a categoria e, por último, o tipo (por tempo
 * ou por repetições). Esse último degrau é o da prancha, o único exercício de força por tempo do catálogo: ela troca primeiro por
 * outro de estabilização (ponte lateral, dead bug, Pallof press...) e depois por qualquer abdominal (pedido do André, 24/11/2026).
 * Quando o tipo muda, o item vem com `outroTipo: true` e quem troca refaz a faixa (segundos viram repetições, ou o contrário).
 */
export function similares(ex, { lugar = 'gym', evita = [], fora = [], outroEquip = false, preferidos = [], n = 3, lista = EXERCISES } = {}) {
  if (!ex) return [];
  const pula = new Set([ex.id, ...evita, ...fora]); const pref = new Set(preferidos); const tem = NO_LUGAR[lugar] || NO_LUGAR.gym;
  const fx = familias(ex); const eqx = eqDe(ex); const sx = new Set(ex.secondary || []); const umLado = UM_LADO.test(ex.en || '');
  const mesmoTipo = (e) => !!e.time === !!ex.time; const firme = estabiliza(ex);
  const serve = (e) => !pula.has(e.id) && e.primary === ex.primary && !e.cardio && e.cat !== 'stretching' && tem.includes(eqDe(e)) && (!outroEquip || eqDe(e) !== eqx);
  // outro equipamento vale dois pontos quando o tipo é o mesmo; na troca que muda o tipo (a da prancha) o equipamento não pesa
  const nota = (e) => familias(e).filter((f) => fx.includes(f)).length * 3 + (eqDe(e) !== eqx && mesmoTipo(e) ? 2 : 0) + (e.level === 'beginner' ? 1 : e.level === 'expert' ? -2 : 0)
    + (e.secondary || []).filter((m) => sx.has(m)).length * 0.5 + (pref.has(e.id) ? 1.5 : 0) - (!umLado && UM_LADO.test(e.en || '') ? 1.5 : 0) + (firme && estabiliza(e) ? 4 : 0)
    + mesmaParte(ex, e) * PESO_PARTE;
  const base = lista.filter(serve); const out = []; const ja = new Set();
  const degraus = [(e) => mesmoTipo(e) && FORCA.includes(e.cat) && e.mechanic === ex.mechanic, (e) => mesmoTipo(e) && FORCA.includes(e.cat), (e) => mesmoTipo(e), (e) => FORCA.includes(e.cat), () => true];
  for (const cabe of degraus) {
    const novos = base.filter((e) => !ja.has(e.id) && cabe(e)).map((e) => ({ e, s: nota(e) })).sort((a, b) => b.s - a.s || a.e.nome.localeCompare(b.e.nome, 'pt-BR'));
    for (const { e } of novos) { if (out.length >= n) break; out.push({ e, eq: eqDe(e), outroEq: eqDe(e) !== eqx, outroTipo: !mesmoTipo(e) }); ja.add(e.id); }
    if (out.length >= n) break;
  }
  return out;
}
