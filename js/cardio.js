// Wod "Cardio" (fase 2 do Cardio por tempo, pedido do André em 14/11/2026): corrida, bike, esteira, remo... em BLOCOS em
// sequência, cada um com uma meta por tempo (ex.: 20 min), por distância (ex.: 5 km) ou livre (só cronometra).
//
// Como se guarda (sem mudar o esquema 10): é um Wod comum (js/wod.js) com `wod: { kind: 'cardio', rounds: 1, rest: 0 }`. Cada
// item da rotina é um bloco: `{ ex, sets: 1, min, max, goal: 'time' | 'km' | 'free', t (segundos, meta de tempo), km (meta
// de distância) }`. No treino, cada bloco é um exercício com 1 série; a meta de tempo vai para `s.goalSec` (o cronômetro da
// série, js/cronometro.js, avisa ao atingir) e a de distância para `s.goalKm`. O resultado do bloco é a série concluída:
// `r` = segundos e `km` = distância digitada no fim (GPS: fase 3). Histórico, recordes e XP seguem o caminho normal, por série.
// Placar e XP de cardio ficam para depois do alinhamento com a conversa de gamificação.
import { BY_ID } from './data.js';
import { paceText } from './cronometro.js';
import * as PC from './placarcardio.js';
import * as SEL from './seletor.js';

let ctx = null; // { esc, rowHtml(a, ei, si, o), newEntry, toast, st(), startRest(sec), goalReps(exId), entradaSerie(item), entryCard(en, ei) }
export const init = (c) => { ctx = c; };

/*
 * Bloco de cardio (1 série, com meta de tempo, de distância ou livre) é só o exercício de cardio: corrida, bike, elíptico,
 * escada, corda. Qualquer outro (força, prancha, alongamento) entra na rotina de Cardio como em qualquer rotina, com séries e
 * repetições (ou segundos). Pedido do André em 25/11/2026, que montou um circuito e viu o exercício de força entrar "por tempo":
 * "Os exercícios de cada tipo de movimento têm que entrar nos treinos de acordo, mesmo que o tema da rotina seja outro."
 * O item que não é bloco tem o formato do item da rotina comum: { ex, sets, min, max }.
 */
export const ehBloco = (exId) => !!BY_ID[exId]?.cardio;
/** O item é bloco: exercício de cardio, ou bloco criado por um protocolo de cardio (tem rótulo: "Forte", "Aquecimento"...; o HIIT usa exercícios de repetições como blocos de um intervalo). */
export const itemBloco = (it) => ehBloco(it?.ex) || (typeof it?.label === 'string' && it.label !== '');
/** O mesmo para o exercício do treino em andamento (o rótulo do bloco fica na série). */
const feitoBloco = (e) => ehBloco(e?.ex) || !!e?.sets?.[0]?.label;
/** Faixa de fábrica do item que não é bloco: segundos no exercício de tempo; nos outros, as repetições do objetivo da pessoa. */
const faixa = (exId) => (BY_ID[exId]?.time ? [30, 30] : ctx?.goalReps?.(exId) || [8, 12]);
/**
 * Séries, mínimo e máximo de um item que não é bloco. Item guardado como bloco antes de 25/11/2026 continua com o que a pessoa
 * fazia (1 série), menos num caso: exercício de repetições que tinha "meta de tempo" guardou os segundos da meta (600) onde
 * ficam as repetições; aí vale a faixa de fábrica.
 */
export function comoSerie(it) {
  const [a, b] = faixa(it?.ex); const sobra = it?.goal === 'time' && !BY_ID[it?.ex]?.time;
  const min = sobra ? a : Math.max(1, Math.round(+it?.min) || a); const max = sobra ? b : Math.max(min, Math.round(+it?.max) || min);
  return { sets: Math.max(1, Math.round(+it?.sets) || 1), min, max };
}
/** O item sem o que é só de bloco (meta, tempo, distância, rótulo), já com as séries e a faixa certas. */
function itemSerie(it) { const { goal, t, km, label, plan, ...resto } = it; return { ...resto, ...comoSerie(it) }; }
/** Exercício que não é bloco acrescentado no meio do treino de Cardio: 3 séries, como em qualquer treino. */
export function entradaNova(exId) {
  const [min, max] = faixa(exId); const it = { ex: exId, sets: 3, min, max };
  return ctx.entradaSerie ? ctx.entradaSerie(it) : ctx.newEntry(exId, 3, min, max, null);
}
const aberto = (e) => e.sets.some((x) => !x.done && !x.skip);

export const isCardio = (w) => w?.kind === 'cardio';
export const GOALS = { time: 'Tempo', km: 'Distância', free: 'Livre' };
export const LIMITS = { seconds: [60, 36000], km: [0.1, 500] };
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.max(0, Math.floor(sec % 60))).padStart(2, '0')}`;
const kmText = (v) => `${Math.round(+v * 100) / 100}`.replace('.', ',');
const clamp = (v, [lo, hi], dflt) => Math.min(hi, Math.max(lo, Number.isNaN(+v) || v == null || v === '' ? dflt : +v));

export const makeCardio = () => ({ rounds: 1, rest: 0, kind: 'cardio' });

/** Meta do bloco: 'time', 'km' ou 'free' (km só vale em exercício com distância; sem meta válida vira livre). */
export function goalOf(it) {
  const ex = BY_ID[it?.ex];
  if (it?.goal === 'time' && it.t > 0) return 'time';
  if (it?.goal === 'km' && it.km > 0 && ex?.km) return 'km';
  return 'free';
}

/** Texto da meta: "20 min", "5 km" ou "livre". */
export function goalText(it) {
  const g = goalOf(it);
  return g === 'time' ? `${kmText(it.t / 60)} min` : g === 'km' ? `${kmText(it.km)} km` : 'livre';
}

/** Item novo. Bloco de cardio: o de tempo começa com meta de 10 min e o outro começa livre. Os demais exercícios: 3 séries e a faixa de fábrica. */
export function newItem(exId) {
  if (!ehBloco(exId)) { const [min, max] = faixa(exId); return { ex: exId, sets: 3, min, max }; }
  const time = !!BY_ID[exId]?.time;
  return { ex: exId, sets: 1, min: time ? 600 : 10, max: time ? 600 : 10, goal: time ? 'time' : 'free', ...(time ? { t: 600 } : {}) };
}

/** Item de outro tipo vira bloco de cardio (ao trocar o tipo no editor). */
export function adopt(it) {
  if (!ehBloco(it.ex)) { const q = itemSerie(it); for (const k of ['goal', 't', 'km', 'label', 'plan']) delete it[k]; Object.assign(it, q); return; } // o de força continua com as séries dele
  const n = newItem(it.ex); it.sets = 1; it.min = n.min; it.max = n.max; it.goal = n.goal; delete it.t; delete it.km; delete it.plan;
  if (n.t) it.t = n.t;
}

/** Bloco de cardio volta a ser item comum (ao trocar o tipo no editor). */
export function release(it) {
  if (!ehBloco(it.ex)) { const q = comoSerie(it); for (const k of ['goal', 't', 'km', 'label', 'plan']) delete it[k]; it.min = it.max = q.min; return; } // as repetições continuam
  const time = !!BY_ID[it.ex]?.time; it.min = it.max = time ? 30 : 10;
  delete it.goal; delete it.t; delete it.km; delete it.plan; delete it.label;
}

/** Campo do editor mudou: `f` = 'wod-goal' | 'wod-gt' (minutos) | 'wod-gkm'. Devolve true se a tela precisa ser refeita. */
export function edit(it, f, value, v) {
  if (f === 'wod-sets' || f === 'wod-smin' || f === 'wod-smax') { // exercício que não é bloco: séries, mínimo e máximo
    const q = itemSerie(it); const n = Math.max(1, Math.round(Number.isNaN(+v) || v == null ? 1 : +v));
    if (f === 'wod-sets') q.sets = Math.min(20, n); else if (f === 'wod-smin') q.min = n; else q.max = n;
    if (q.max < q.min) q.max = q.min;
    for (const k of ['goal', 't', 'km', 'label', 'plan']) delete it[k]; Object.assign(it, q);
    return true;
  }
  if (f === 'wod-goal') {
    const g = ['time', 'km', 'free'].includes(value) ? value : 'free'; it.goal = g;
    if (g !== 'time') delete it.t; // a meta que não vale mais sai do bloco
    if (g !== 'km') delete it.km;
    if (g === 'time' && !(it.t > 0)) it.t = 600;
    if (g === 'km' && !(it.km > 0)) it.km = 5;
    it.min = it.max = g === 'time' ? Math.min(3600, it.t) : 10;
    return true;
  }
  if (f === 'wod-gt') { it.t = Math.round(clamp(v * 60, LIMITS.seconds, it.t || 600)); it.min = it.max = Math.min(3600, it.t); return false; }
  if (f === 'wod-gkm') { it.km = Math.round(clamp(v, LIMITS.km, it.km || 5) * 10) / 10; return false; }
  return false;
}

/** Campos do bloco no editor (troca o par reps/carga do Wod comum). */
export function fieldsHtml(r, it, i) {
  if (!itemBloco(it)) { // força, prancha e os demais: os mesmos três campos da rotina comum
    const q = comoSerie(it); const u = BY_ID[it.ex]?.time ? 'Seg' : 'Reps';
    const campo = (f, t, v) => `<label>${t}<input class="num" inputmode="numeric" data-f="${f}" data-id="${r.id}" data-i="${i}" value="${v}"></label>`;
    return `<div class="rgrid">${campo('wod-sets', 'Séries', q.sets)}${campo('wod-smin', `${u} mín`, q.min)}${campo('wod-smax', `${u} máx`, q.max)}</div>`;
  }
  const ex = BY_ID[it.ex]; const g = goalOf(it);
  const tag = it.label ? `<small class="blocklabel">${String(it.label).replace(/[<>&"']/g, '')}</small>` : ''; // rótulo do bloco (protocolo de cardio)
  const opts = Object.entries(GOALS).filter(([k]) => k !== 'km' || ex?.km);
  const second = g === 'time' ? `<label>Minutos<input class="num" inputmode="decimal" data-f="wod-gt" data-id="${r.id}" data-i="${i}" value="${kmText(it.t / 60)}"></label>`
    : g === 'km' ? `<label>Distância (km)<input class="num" inputmode="decimal" data-f="wod-gkm" data-id="${r.id}" data-i="${i}" value="${kmText(it.km)}"></label>` : '<span class="muted">Só cronometra</span>';
  return `${tag}<div class="rgrid two"><label>Meta${SEL.lista({ attrs: `data-f="wod-goal" data-id="${r.id}" data-i="${i}"`, options: opts, value: g, title: 'Meta do bloco' })}</label>${second}</div>`;
}

/** Entradas do treino: o bloco de cardio é um exercício com 1 série e a meta na série; os outros exercícios vêm com as séries deles. */
export function entriesFor(r, newEntry) {
  return r.items.filter((i) => BY_ID[i.ex]).map((it) => {
    if (!itemBloco(it)) { const q = itemSerie(it); return ctx?.entradaSerie ? ctx.entradaSerie(q) : newEntry(q.ex, q.sets, q.min, q.max, null); }
    const g = goalOf(it); const reps = !BY_ID[it.ex]?.time && g === 'free' && it.min > 0 ? it.min : ''; // exercício de repetições: já vem com as previstas
    const sec = g === 'time' ? it.t : reps;
    const en = newEntry(it.ex, 1, it.min || 10, it.max || it.min || 10, [{ w: 0, r: sec }]);
    const s = en.sets[0]; s.w = 0; s.r = sec;
    if (typeof it.label === 'string' && it.label) s.label = it.label.slice(0, 30);
    if (it.plan?.[0]?.dup === true) s.dup = true; // pular corda: bloco de salto duplo (vem do arquivo da rotina)
    if (g === 'time') s.goalSec = it.t;
    if (g === 'km') s.goalKm = it.km;
    return en;
  });
}

/** Duração estimada em minutos: soma das metas de tempo; meta de distância ~6 min/km; livre ~10 min; série de força ~2 min e 15 s (com o descanso). */
export const estimateMin = (items) => Math.round(items.reduce((t, it) => {
  if (!itemBloco(it)) return t + comoSerie(it).sets * 2.25;
  const g = goalOf(it); return t + (g === 'time' ? it.t / 60 : g === 'km' ? it.km * 6 : 10);
}, 0));

/** Resumo do item na rotina: "20 min", "5 km" ou "livre" no bloco; "3 × 8-12 reps" ou "3 × 0:30" nos outros exercícios. */
export function itemText(it) {
  if (itemBloco(it)) return goalText(it);
  const q = comoSerie(it); const time = !!BY_ID[it.ex]?.time; const v = (x) => (time ? mmss(x) : x);
  return `${q.sets} × ${q.min === q.max ? v(q.min) : `${v(q.min)}-${v(q.max)}`}${time ? '' : ' reps'}`;
}

/** Frase do resultado de um bloco concluído (série `s`): "20:05 · 3,2 km · 6:16 /km · meta cumprida". */
export function resultText(exId, s) {
  const sec = Math.round(+s.r) || 0; const dist = +s.km > 0 ? +s.km : 0;
  const pace = paceText(exId, dist, sec);
  const met = s.goalSec > 0 ? (sec >= s.goalSec ? 'meta de tempo cumprida' : `faltaram ${mmss(s.goalSec - sec)}`) : s.goalKm > 0 ? (dist >= s.goalKm ? 'meta de distância cumprida' : dist > 0 ? `faltaram ${kmText(s.goalKm - dist)} km` : '') : '';
  return [mmss(sec), dist ? `${kmText(dist)} km` : '', pace, met].filter(Boolean).join(' · ');
}

/**
 * Chamado depois de cada série marcada (`feito` = índice do exercício, quando o app informa). Bloco de cardio: avisa o resultado
 * dele, uma vez. Exercício de séries: o descanso começa, como em qualquer treino, e não há aviso de tempo. No fim de tudo, avisa.
 */
export function afterDone(a, si, feito = null) {
  const said = a.wod.said || (a.wod.said = []); // blocos que já foram anunciados (em active.wod, não na série)
  const left = a.entries.filter(aberto).length;
  if (feito != null && a.entries[feito] && !feitoBloco(a.entries[feito])) {
    const cfg = ctx.st?.()?.settings; if (left && cfg?.autoRest !== false && cfg?.rest > 0) ctx.startRest?.(cfg.rest);
  } else {
    const ei = a.entries.findIndex((e, i) => feitoBloco(e) && e.sets[si]?.done && !said.includes(i));
    if (ei >= 0) { const e = a.entries[ei]; said.push(ei); ctx.toast(`${BY_ID[e.ex]?.nome || 'Bloco'}: ${resultText(e.ex, e.sets[si])}.`); }
  }
  if (!left) ctx.toast('Cardio completo! Toque em Finalizar.');
}

/** Campos guardados na sessão: blocos de cardio feitos, com meta e resultado, e o tempo total (as séries de força não são tempo). */
export function sessionTime(a) {
  const blocks = a.entries.map((e) => {
    const s = e.sets[0]; if (!s?.done || !feitoBloco(e)) return null;
    return { ex: e.ex, goal: s.goalSec > 0 ? 'time' : s.goalKm > 0 ? 'km' : 'free', ...(s.goalSec > 0 ? { t: s.goalSec } : {}), ...(s.goalKm > 0 ? { km: s.goalKm } : {}), sec: Math.round(+s.r) || 0, ...(+s.km > 0 ? { dist: +s.km } : {}) };
  }).filter(Boolean);
  return { kind: 'cardio', blocks, total: blocks.reduce((t, b) => t + b.sec, 0) };
}

/** Texto do resumo de uma sessão de cardio ("Cardio 30:05: Corrida 20:05 · 3,2 km · 6:16 /km + Bicicleta 10:00"), ou ''. */
export function timeText(w) {
  if (!isCardio(w) || !w.blocks?.length) return '';
  const parts = w.blocks.map((b) => `${BY_ID[b.ex]?.nome || b.ex} ${[mmss(b.sec), b.dist ? `${kmText(b.dist)} km` : '', paceText(b.ex, b.dist, b.sec)].filter(Boolean).join(' · ')}`);
  return `Cardio ${mmss(w.total)}: ${parts.join(' + ')}`;
}

/** Tela do treino de cardio: os blocos em ordem, o próximo destacado, com a meta e o resultado de cada um. */
export function activeHtml(a) {
  const n = a.entries.length; const done = a.entries.filter((e) => e.sets.length && !aberto(e)).length;
  const firstOpen = a.entries.findIndex(aberto); const misto = a.entries.some((e) => !feitoBloco(e)); // com força no meio, conta em exercícios
  const head = `<section class="card wodhead"><div class="grow center"><small class="muted">CARDIO · ${done} de ${n} ${misto ? 'exercício' : 'bloco'}${n === 1 ? '' : 's'}</small>
    <b class="wodtitle">${firstOpen < 0 ? 'Cardio completo' : `${misto ? 'Exercício' : 'Bloco'} ${firstOpen + 1} de ${n}`}</b></div>
    <small class="muted center">Toque em ▶ no bloco para cronometrar: com meta de tempo o app avisa quando chega nela. A distância você digita ao terminar o bloco e o app mostra o ritmo.</small></section>`;
  const rows = a.entries.map((e, ei) => {
    if (!feitoBloco(e)) return ctx.entryCard ? ctx.entryCard(e, ei) : e.sets.map((_, si) => ctx.rowHtml(a, ei, si, { menu: si === 0 }) || '').join(''); // força: o cartão de sempre, com todas as séries
    const s = e.sets[0]; if (!s) return '';
    const meta = s.goalSec > 0 ? `Meta: ${mmss(s.goalSec)}` : s.goalKm > 0 ? `Meta: ${kmText(s.goalKm)} km` : 'Meta livre';
    const rec = s.done ? '' : PC.hintText({ ex: e.ex, goal: s.goalSec > 0 ? 'time' : 'km', t: s.goalSec, km: s.goalKm }, ctx.st?.()?.sessions);
    const note = `<small class="goalnote ${s.done ? 'ok' : ''}">${s.done ? `✓ ${ctx.esc(resultText(e.ex, s))}` : `${s.label ? `<b class="goallabel">${ctx.esc(s.label)}</b> · ` : ''}${meta}`}</small>${rec ? `<small class="muted goalrec">${ctx.esc(rec)}</small>` : ''}`;
    return ctx.rowHtml(a, ei, 0, { menu: true, next: ei === firstOpen, note }) || '';
  }).join('');
  return `${head}${rows}<button class="btn block" data-action="add-ex">+ Adicionar exercício</button>`;
}
