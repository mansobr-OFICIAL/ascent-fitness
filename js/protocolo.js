// Protocolo de cardio (pedido do André, 17/11/2026): a partir de poucas escolhas (onde, quais exercícios, intensidade, quanto tempo) monta
// uma rotina do tipo Cardio (js/cardio.js) com aquecimento, blocos principais e volta à calma. Aceita VÁRIOS exercícios no mesmo treino
// (corrida + bike + burpee...) e a intensidade "Livre" (sem tempo: a pessoa cronometra e digita tempo e/ou distância no treino).
// Funções puras, sem tela: a tela do assistente está em js/criar.js.
//
// Cada bloco da rotina é { ex, sets: 1, min, max, goal, t?, label }: exercício de tempo (esteira, bicicleta, remo...) vira meta de
// TEMPO (`t`, em segundos); exercício de repetições (pular corda, burpee...) vira meta livre com as repetições previstas em `min`.
// `label` (Aquecimento, Forte, Leve...) aparece embaixo do nome do bloco no treino.
import { BY_ID } from './data.js';
import * as CD from './cardio.js';

export const PLACES = [{ k: 'fora', label: 'Outdoor' }, { k: 'dentro', label: 'Indoor' }];

/**
 * Exercícios do assistente por lugar: chave do desenho, id do catálogo (ou null no HIIT, que é um circuito) e nome curto.
 * Pular corda e burpee servem nos dois lugares. O Burpee vem do catálogo extra (id "extra-burpee"): só aparece se existir lá.
 */
const CORDA = { k: 'corda', ex: 'Rope_Jumping', label: 'Corda' };
const BURPEE = { k: 'burpee', ex: 'extra-burpee', label: 'Burpee' };
export const OPTIONS = {
  fora: [
    { k: 'corrida', ex: 'Trail_Running_Walking', label: 'Corrida' },
    { k: 'bike', ex: 'Bicycling', label: 'Bicicleta' },
    { k: 'patins', ex: 'Skating', label: 'Patins' },
    CORDA, BURPEE,
  ],
  dentro: [
    { k: 'esteira', ex: 'Jogging_Treadmill', label: 'Esteira' },
    { k: 'caminhada', ex: 'Walking_Treadmill', label: 'Caminhada' },
    { k: 'bikeind', ex: 'Bicycling_Stationary', label: 'Bike' },
    { k: 'remo', ex: 'Rowing_Stationary', label: 'Remo' },
    { k: 'eliptico', ex: 'Elliptical_Trainer', label: 'Elíptico' },
    { k: 'escada', ex: 'Stairmaster', label: 'Escada' },
    CORDA, BURPEE,
    { k: 'hiit', ex: null, label: 'HIIT' },
  ],
};

/** As opções do lugar que existem no catálogo (o HIIT não tem exercício próprio). */
export const optionsFor = (place) => (OPTIONS[place] || []).filter((o) => o.ex === null || BY_ID[o.ex]);

export const GOALS = [
  { k: 'leve', label: 'Leve', hint: 'Um ritmo confortável, do começo ao fim.' },
  { k: 'progressivo', label: 'Progressivo', hint: 'Começa leve e vai apertando.' },
  { k: 'intervalado', label: 'Intervalado', hint: 'Alterna esforço forte e descanso leve.' },
  { k: 'livre', label: 'Livre', hint: 'Você digita o tempo e/ou a distância durante o treino.' },
];

/** Atalhos da pergunta "Quanto tempo?" (o resto se escolhe de 5 em 5 minutos). */
export const MINUTES = [15, 20, 30, 40, 45, 60];
export const MINUTES_HIIT = [15, 20, 30];
export const MIN_RANGE = [10, 180];

/** Exercícios "para suar" (repetições): opção extra no fim do protocolo. */
export const SWEAT = [
  { ex: 'Mountain_Climbers', label: 'Escalador' },
  { ex: 'Star_Jump', label: 'Estrela' },
  { ex: 'Freehand_Jump_Squat', label: 'Agacha e pula' },
  { ex: 'Fast_Skipping', label: 'Skipping' },
  { ex: 'Battling_Ropes', label: 'Cordas' },
];

/** Repetições por segundo de cada exercício de repetições (para transformar tempo em repetições previstas). */
const REPS_PER_SEC = { Rope_Jumping: 2.4, Mountain_Climbers: 1, Star_Jump: 0.45, Freehand_Jump_Squat: 0.4, Fast_Skipping: 1.8, Battling_Ropes: 1.2, 'extra-burpee': 0.3 };

const HIIT_CIRCUIT = ['Star_Jump', 'Mountain_Climbers', 'Freehand_Jump_Squat', 'Fast_Skipping'];

const round30 = (s) => Math.max(30, Math.round(s / 30) * 30);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const optionByKey = (k) => [...OPTIONS.fora, ...OPTIONS.dentro].find((o) => o.k === k) || null;
export const minutesFor = (optKey) => (optKey === 'hiit' ? MINUTES_HIIT : MINUTES);

/** Bloco de `sec` segundos: meta de tempo se o exercício é de tempo; senão meta livre com as repetições previstas. */
export function block(exId, label, sec) {
  const ex = BY_ID[exId];
  if (ex?.time) return { item: { ex: exId, sets: 1, min: Math.min(3600, sec), max: Math.min(3600, sec), goal: 'time', t: sec, label }, sec };
  const reps = Math.max(5, Math.round((sec * (REPS_PER_SEC[exId] || 0.6)) / 5) * 5);
  return { item: { ex: exId, sets: 1, min: reps, max: reps, goal: 'free', label }, sec };
}

/** Tempos de aquecimento e volta à calma para `totalSec`: cerca de 15% e 12%, de 2 a 8 min. */
export function edges(totalSec) {
  const warm = round30(clamp(totalSec * 0.15, 180, 480));
  const cool = round30(clamp(totalSec * 0.12, 120, 360));
  return { warm, cool, main: Math.max(0, totalSec - warm - cool) };
}

const PART_OF = { Aquecimento: 'aq', 'Volta à calma': 'calma', Forte: 'forte', 'Para suar': 'suar' };

/** Divide `units` unidades de 30 s entre `n` exercícios sem sobrar nem faltar (os primeiros ficam com o resto). */
const share = (units, n) => Array.from({ length: n }, (_, i) => (Math.floor(units / n) + (i < units % n ? 1 : 0)) * 30);

/** Os blocos principais de UM exercício que ganhou `sec` segundos, na intensidade dada. `pos`/`n`: lugar do exercício no treino. */
function mainBlocks(ex, goal, sec, pos, n) {
  if (goal === 'progressivo') {
    if (n > 1) { const lv = ['Leve', 'Firme', 'Forte']; const at = Math.min(2, Math.floor((pos * 3) / n) + (n === 2 && pos === 1 ? 1 : 0)); return [block(ex, lv[at], sec)]; }
    const third = round30(sec / 3); return [block(ex, 'Leve', third), block(ex, 'Firme', Math.max(30, sec - 2 * third)), block(ex, 'Forte', third)];
  }
  if (goal === 'intervalado') {
    const cycles = clamp(Math.round(sec / (n > 1 ? 180 : 240)), n > 1 ? 1 : 3, n > 1 ? 4 : 6); const cyc = Math.max(60, Math.floor(sec / cycles / 30) * 30);
    const forte = round30(cyc * 0.6); const leve = Math.max(30, cyc - forte); const out = [];
    for (let i = 0; i < cycles; i++) out.push(block(ex, 'Forte', forte), block(ex, 'Leve', i === cycles - 1 ? leve + Math.max(0, sec - cyc * cycles) : leve));
    return out;
  }
  return [block(ex, 'Ritmo leve', sec)];
}

/** Nome curto do treino: um ou dois exercícios pelo nome; três ou mais viram "Cardio misto". */
export function nameOf(os) { const l = os.map((o) => o.label); return l.length <= 2 ? l.join(' e ') : 'Cardio misto'; }

/**
 * Monta o protocolo. `opts` = chaves dos exercícios (ver OPTIONS; `opt` sozinho também vale), `goal` = 'leve' | 'progressivo' |
 * 'intervalado' | 'livre' (ignorado no HIIT), `minutes` = duração total, `extras` = ids de exercícios "para suar" (antes da volta à calma).
 * Livre: um bloco por exercício, sem tempo e sem aquecimento (a pessoa cronometra e digita no treino).
 * Devolve { name, items, parts: [{ label, sec, kind }], totalSec, blocks, os, goal, ph } ou null.
 */
export function buildProtocol({ opt, opts, goal = 'leve', minutes = 30, extras = [] } = {}) {
  const os = (opts?.length ? opts : opt ? [opt] : []).map(optionByKey).filter(Boolean);
  if (!os.length || (os.some((o) => o.k === 'hiit') && os.length > 1)) return null; // o HIIT é um circuito e vale sozinho
  const hiit = os[0].k === 'hiit';
  if (goal === 'livre' && !hiit) {
    const items = os.map((o) => { const t = !!BY_ID[o.ex]?.time; return { ex: o.ex, sets: 1, min: t ? 600 : 10, max: t ? 600 : 10, goal: 'free' }; });
    return { name: `${nameOf(os)} · Livre`, items, parts: [], totalSec: 0, blocks: items.length, os, goal: 'livre', ph: { aq: 0, calma: 0, main: 0, total: 0 } };
  }
  const total = clamp(Math.round(minutes), 5, 180) * 60; const e = edges(total); const { warm, cool } = e;
  const suarSec = extras.filter((x) => BY_ID[x]).length * 60; const main = Math.max(120, e.main - suarSec); // o "para suar" sai do tempo principal: o total continua o escolhido
  const seq = []; // { item, sec }
  if (hiit) {
    const rounds = clamp(Math.round(main / (HIIT_CIRCUIT.length * 45)), 2, 5);
    seq.push(block('Fast_Skipping', 'Aquecimento', warm));
    for (let r = 0; r < rounds; r++) for (const ex of HIIT_CIRCUIT) seq.push(block(ex, 'Forte', 45));
    for (const ex of extras) if (BY_ID[ex]) seq.push(block(ex, 'Para suar', 60));
    seq.push(block('Fast_Skipping', 'Volta à calma', cool));
  } else {
    // aquecer e esfriar com um exercício de tempo (o primeiro e o último da lista); só de repetições, com o primeiro
    const timed = os.filter((o) => BY_ID[o.ex]?.time); const warmEx = (timed[0] || os[0]).ex; const coolEx = (timed.at(-1) || os[0]).ex;
    seq.push(block(warmEx, 'Aquecimento', warm));
    const parts = share(Math.floor(main / 30), os.length);
    os.forEach((o, i) => { if (parts[i] > 0) seq.push(...mainBlocks(o.ex, goal, parts[i], i, os.length)); });
    for (const x of extras) if (BY_ID[x]) seq.push(block(x, 'Para suar', 60));
    seq.push(block(coolEx, 'Volta à calma', cool));
  }
  const parts = []; // linha do tempo: junta blocos vizinhos do mesmo tipo
  for (const { item, sec } of seq) {
    const kind = PART_OF[item.label] || 'main';
    const last = parts[parts.length - 1];
    if (last && last.kind === kind && kind !== 'aq' && kind !== 'calma') last.sec += sec; else parts.push({ label: item.label, sec, kind });
  }
  const goalLabel = hiit ? '' : ` · ${GOALS.find((g) => g.k === goal)?.label || ''}`;
  const items = seq.map((x) => x.item);
  const totalSec = seq.reduce((n, x) => n + x.sec, 0); // aquecimento, treino e volta à calma em segundos (para a frase e a linha do tempo da tela)
  return { name: `${nameOf(os)} ${Math.round(total / 60)} min${goalLabel}`, items, parts, totalSec, minutes: Math.round(total / 60), blocks: seq.length, os, goal: hiit ? 'hiit' : goal, ph: { aq: warm, calma: cool, main: Math.max(0, totalSec - warm - cool), total: totalSec } };
}

/** Rotina pronta (tipo Cardio) a partir do protocolo, com o id dado. */
export function toRoutine(p, id) {
  return { id, name: p.name, src: 'protocolo', wod: CD.makeCardio(), items: p.items.map((it) => ({ ...it })) };
}
