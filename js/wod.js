// Modo Wod: uma sequência de exercícios feita em rodadas. Cada rodada faz todos os exercícios, um depois do outro,
// e o descanso só começa quando o último exercício da rodada termina. Tudo é configurável ao criar o Wod.
//
// Como se guarda (sem mudar o esquema de dados): é uma rotina comum com o campo opcional `wod: { rounds, rest }`.
// Cada item tem `sets = rounds`, reps em `min = max` e a carga em `plan[0].w`; no Por tempo com reps por rodada (21-15-9), o `plan`
// tem uma entrada por rodada (`plan[k].r`, mesma carga) e `min = max` = reps da primeira (js/wodreps.js). No treino em andamento, `active.wod`
// guarda a rodada exibida e cada exercício tem uma série por rodada; assim o histórico, o XP e os recordes funcionam
// como em qualquer treino. O EMOM (js/emom.js) é um Wod com `kind: 'emom'` (intervalos cronometrados) e o AMRAP
// (js/amrap.js) é um Wod com `kind: 'amrap'` (tempo fixo, o máximo de rodadas). O placar (melhor tempo, recorde, comparação
// com a última vez) está em js/placar.js e é recalculado das sessões salvas. O Cardio (js/cardio.js) é um Wod com
// `kind: 'cardio'`: blocos de corrida, bike etc. com meta de tempo, de distância ou livre, sem rodadas nem relógio do Wod.
import * as SJ from './saltos.js';
import * as WR from './wodreps.js';
import { BY_ID, MUSCLES } from './data.js';
import * as EM from './emom.js';
import * as AM from './amrap.js';
import * as CD from './cardio.js';
import * as PC from './placarcardio.js';
import { art } from './ilustra.js';
import * as PL from './placar.js';
import * as SO from './sorteio.js';
import * as CR from './cronometro.js';
import * as SEL from './seletor.js';

let ctx = null; // { st(), save(), rerender(), esc, ic, thumb, fmt, startRest(sec), toast(msg), GRIP, newEntry, elapsed(a), blip(high), vibrate() }
export const init = (c) => {
  ctx = c;
  const extra = { ...c, clockSec: (a, el) => clockSec(a, el), rowHtml: (a, ei, si, o) => rowHtml(a, ei, si, o), boardHint: (a) => PL.hintHtml(a, c.st?.()) };
  EM.init(extra); AM.init(extra); PL.init(extra); CD.init(extra);
};

export const LIMITS = { rounds: [1, 30], rest: [0, 900], reps: [1, 999], limit: [0, 3600] };
export const DEFAULTS = { rounds: 3, rest: 90 };
const clamp = (v, [lo, hi], dflt) => Math.min(hi, Math.max(lo, Math.round(Number.isNaN(v) || v == null ? dflt : v)));
export const isWod = (r) => !!r?.wod;

/** Cria o objeto `wod` de uma rotina, corrigindo valores fora dos limites. */
export const makeWod = (rounds = DEFAULTS.rounds, rest = DEFAULTS.rest, limit = 0) => {
  const lim = clamp(+limit, LIMITS.limit, 0);
  return { rounds: clamp(+rounds, LIMITS.rounds, DEFAULTS.rounds), rest: clamp(+rest, LIMITS.rest, DEFAULTS.rest), ...(lim > 0 ? { limit: lim } : {}) };
};

/** Item novo do Wod: `rounds` séries (uma por rodada), reps iguais e carga em branco (vem do histórico ao iniciar). */
export function newItem(exId, wod) {
  if (CD.isCardio(wod)) return CD.newItem(exId);
  const reps = BY_ID[exId]?.time ? 30 : 10;
  return { ex: exId, sets: wod.rounds, min: reps, max: reps, plan: [{ w: '', r: reps, ...(BY_ID[exId]?.km ? { km: '' } : {}) }] };
}

/** Exercício acrescentado no meio do Wod: uma série por rodada; as rodadas já passadas ficam marcadas como `skip` (não fazem parte dele). */
export function newActiveEntry(exId, a) {
  if (CD.isCardio(a.wod) && !CD.ehBloco(exId)) return CD.entradaNova(exId); // força no meio do Cardio: séries e repetições
  const reps = BY_ID[exId]?.time ? 30 : 10; const { rounds } = a.wod; const cur = Math.min(a.wod.round || 0, rounds - 1);
  const en = ctx.newEntry(exId, rounds, reps, reps, null);
  en.sets.forEach((s, i) => { s.r = reps; if (s.w === '' || s.w == null) s.w = 0; if (i < cur) s.skip = true; });
  return en;
}

/** Todos os exercícios têm a série da rodada `si` concluída (exercícios sem essa série não contam). */
export const roundDone = (entries, si) => entries.length > 0 && entries.every((e) => !e.sets[si] || e.sets[si].done || e.sets[si].skip);

/** Quantas rodadas estão completas. */
export const roundsDone = (entries, rounds) => Array.from({ length: rounds }, (_, i) => i).filter((i) => roundDone(entries, i)).length;

/** Resumo do item na lista de exercícios da rotina ("20 min" no cardio; segundos ou reps nos outros).
 * `dist` (só no clássico): corrida e remo com km no plano mostram a distância oficial ("1,6 km"), não o tempo estimado. */
export const itemText = (wod, it, ex, dist = false) => {
  if (CD.isCardio(wod)) return CD.itemText(it);
  const km = +it.plan?.[0]?.km; if (dist && ex?.km && km > 0) return `${String(Math.round(km * 100) / 100).replace('.', ',')} km`;
  if (kindOf(wod) !== 'time') return ex?.time ? mmss(it.min) : `${it.min} reps`;
  return ex?.time ? WR.texto(it, wod.rounds, mmss) : `${WR.texto(it, wod.rounds)} reps`;
};

/** Número de rodadas (ou de intervalos, no EMOM) para o resumo da rotina. */
export const unitsText = (wod, n) => (CD.isCardio(wod) ? `${n}` : AM.isAmrap(wod) ? `${Math.round(wod.duration / 60)}` : wod.kind === 'emom' ? EM.unitsText(wod, n) : `${wod.rounds}`);

/** Rótulo e selo do tipo na lista de rotinas ("rodadas" / "intervalos" / "min"). */
export const unitsLabel = (wod) => (CD.isCardio(wod) ? 'blocos' : AM.isAmrap(wod) ? 'min' : wod.kind === 'emom' ? 'intervalos' : 'rodadas');
export const tagText = (wod) => (CD.isCardio(wod) ? 'CARDIO' : AM.isAmrap(wod) ? 'AMRAP' : wod.kind === 'emom' ? 'EMOM' : 'WOD');

/** Tipo do Wod: 'time' (por tempo, o padrão), 'emom' ou 'amrap'. */
export const kindOf = (wod) => (CD.isCardio(wod) ? 'cardio' : AM.isAmrap(wod) ? 'amrap' : EM.isEmom(wod) ? 'emom' : 'time');
const KINDS = [['time', 'Por tempo (rodadas)'], ['emom', 'EMOM (a cada intervalo)'], ['amrap', 'AMRAP (o máximo de rodadas)'], ['cardio', 'Cardio (corrida, bike: blocos com meta)']];

/** Duração estimada em minutos: por rodada, ~45 s por exercício (ou 30 s em tempo) mais o descanso; com limite por rodada, o limite manda. */
export const estimateMin = (items, wod) => {
  if (EM.isEmom(wod)) return EM.estimateMin(items, wod);
  if (CD.isCardio(wod)) return CD.estimateMin(items);
  if (AM.isAmrap(wod)) return AM.estimateMin(wod);
  if (wod.limit > 0) return Math.round(((wod.limit + wod.rest) * wod.rounds) / 60);
  let total = 0;
  for (let k = 0; k < wod.rounds; k++) total += items.reduce((a, i) => a + (BY_ID[i.ex]?.time ? Math.max(20, WR.lista(i, wod.rounds)[k] || 30) : 45), 0) + wod.rest;
  return Math.round(total / 60);
};

/** Duração estimada do cartão da rotina: no clássico Por tempo fiel ao catálogo, o limite de cima da meta (sem meta, null); nas outras, estimateMin. */
export const estimateRoutine = (r, items) => { const m = PL.metaMax(r); return m === undefined ? estimateMin(items, r.wod) : m === null ? null : Math.round(m / 60); };

/* ---------- relógio do Wod (por tempo) ----------
 * O botão Valendo guarda `a.wod.clock = { t0, ends: [], starts: [0] }`. `t0` é o tempo de treino (já sem as pausas) em que o
 * relógio começou; `ends[i]` e `starts[i]` são segundos desde o t0: quando a rodada i fechou e quando o trabalho dela começou
 * (depois do descanso). O descanso entra no tempo total, mas não no tempo da rodada. */

export const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.max(0, Math.floor(sec % 60))).padStart(2, '0')}`;

/** Segundos do relógio do Wod; `elapsed` = tempo de treino atual. null se o Valendo ainda não foi tocado. */
export const clockSec = (a, elapsed) => (a.wod?.clock ? Math.max(0, elapsed - a.wod.clock.t0) : null);

/** Tempo total do Wod: só existe quando todas as rodadas estão feitas; é o instante em que a última rodada fechou. */
export function totalSec(a) {
  const c = a.wod?.clock; if (!c) return null;
  const last = c.ends[a.wod.rounds - 1];
  return last != null && roundsDone(a.entries, a.wod.rounds) === a.wod.rounds ? last : null;
}

/** Tempo mostrado no relógio: congela no total quando o Wod termina. */
export const liveSec = (a, elapsed) => totalSec(a) ?? clockSec(a, elapsed);

/** Tempo de trabalho da rodada `i` (sem o descanso), ou null se ela ainda não fechou. */
export function roundSec(a, i) {
  const c = a.wod?.clock; if (!c || c.ends[i] == null || c.starts[i] == null || !roundDone(a.entries, i)) return null;
  return Math.max(0, c.ends[i] - c.starts[i]);
}

/** Começa o relógio (depois da contagem). */
export function startClock(a, elapsed, limit = 0) {
  if (!a.wod || a.wod.clock) return false;
  a.wod.clock = { t0: elapsed, ends: [], starts: [0], ...(limit > 0 ? { limit } : {}) };
  return true;
}

/** Limite por rodada do Wod em treino, em segundos (0 = sem limite): copiado da rotina quando o Valendo começa o relógio. */
export const limitOf = (a) => a.wod?.clock?.limit || 0;

/** Situação da rodada atual frente ao limite: { round, used, left, over } em segundos, ou null (sem limite, sem relógio, descansando ou rodada já fechada). */
export function limitState(a, elapsed) {
  const c = a.wod?.clock; const lim = limitOf(a); if (!c || !lim) return null;
  const cur = Math.min(Math.max(a.wod.round || 0, 0), a.wod.rounds - 1);
  if (roundDone(a.entries, cur) || c.starts[cur] == null || a.wod.restFrom?.round === cur) return null;
  const used = Math.max(0, clockSec(a, elapsed) - c.starts[cur]);
  return { round: cur, used, left: lim - used, over: used > lim };
}

/** Texto do limite na tela: contagem regressiva, ou quanto passou. */
export const limitText = (ls, lim) => (!ls ? `Limite por rodada: ${mmss(lim)}` : ls.over ? `Passou ${mmss(ls.used - lim)} do limite (${mmss(lim)})` : `Faltam ${mmss(ls.left)} para o limite da rodada`);

/** A rodada `si` (a atual) fechou: marca o fim dela e prepara o começo da próxima, que só conta depois do descanso. */
export function markRound(a, si, elapsed) {
  const c = a.wod?.clock; if (!c) return;
  const rel = Math.max(0, elapsed - c.t0); const { rounds, rest } = a.wod;
  c.ends[si] = rel; delete a.wod.restFrom;
  if (si < rounds - 1) { c.starts[si + 1] = rel; if (rest > 0) a.wod.restFrom = { round: si + 1, until: rel + rest }; }
}

/** Chamado a cada 250 ms: quando o descanso acaba (ou é pulado), a próxima rodada começa a contar; atualiza o relógio na tela. */
export function tick(a, resting) {
  const w = a.wod; if (!w?.clock || !ctx) return;
  if (EM.isEmom(w)) { EM.tick(a); return; }
  if (AM.isAmrap(w)) { AM.tick(a); return; }
  const el = ctx.elapsed(a); const rel = clockSec(a, el);
  if (w.restFrom && !resting) { w.clock.starts[w.restFrom.round] = Math.min(rel, w.restFrom.until); delete w.restFrom; ctx.save(); }
  const t = liveSec(a, el);
  const lim = limitOf(a); const ls = lim ? limitState(a, el) : null;
  if (ls?.over && w.warned !== ls.round) { // só avisa: não fecha a rodada nem mexe nas séries
    w.warned = ls.round; ctx.save(); ctx.blip?.(true); ctx.vibrate?.(); ctx.toast?.(`Rodada ${ls.round + 1}: passou do limite de ${mmss(lim)}.`);
  }
  if (typeof document !== 'undefined') {
    document.querySelectorAll('[data-wodt]').forEach((n) => { n.textContent = mmss(t); });
    document.querySelectorAll('[data-wodl]').forEach((n) => { n.textContent = limitText(ls, lim); n.closest('.wodclock')?.classList.toggle('over', !!ls?.over); });
  }
}

/** Campos de tempo guardados na sessão: `total` (só se o Wod foi completo) e `roundSec` (por rodada, null se não fechou). */
export function sessionTime(a) {
  if (EM.isEmom(a.wod)) return EM.sessionTime(a);
  if (CD.isCardio(a.wod)) return CD.sessionTime(a);
  if (AM.isAmrap(a.wod)) return AM.sessionTime(a);
  const c = a.wod?.clock; if (!c) return {};
  const rs = Array.from({ length: a.wod.rounds }, (_, i) => roundSec(a, i));
  const total = totalSec(a);
  return { roundSec: rs, ...(total != null ? { total } : {}), ...(c.limit ? { limit: c.limit } : {}) };
}

/** Texto curto do tempo de uma sessão salva ("12:34 · rodadas 3:10, 3:20") ou ''. */
export function timeText(w) {
  if (EM.isEmom(w)) return EM.timeText(w);
  if (CD.isCardio(w)) return CD.timeText(w);
  if (AM.isAmrap(w)) return AM.timeText(w);
  if (!w || (w.total == null && !w.roundSec?.some((x) => x != null))) return '';
  const laps = (w.roundSec || []).map((x) => (x == null ? '–' : mmss(x))).join(' · ');
  const closed = (w.roundSec || []).filter((x) => x != null);
  const lim = w.limit > 0 && closed.length ? `, ${closed.filter((x) => x <= w.limit).length} de ${closed.length} dentro do limite de ${mmss(w.limit)}` : '';
  return `${w.total != null ? `Tempo ${mmss(w.total)}` : 'Wod incompleto'}${laps ? ` (rodadas: ${laps}${lim})` : ''}`;
}

/** Contagem 3, 2, 1 e então "Valendo!" (a tela fica coberta e o relógio começa ao fim). */
let counting = null;
export function valendo(a) {
  if (a.wod.clock || counting) return;
  counting = a.id;
  const box = document.createElement('div'); box.className = 'wodcount'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'assertive');
  document.body.appendChild(box);
  const steps = ['3', '2', '1', 'Valendo!']; let i = 0;
  const show = () => {
    box.textContent = steps[i]; box.classList.toggle('go', i === steps.length - 1);
    ctx.blip?.(i === steps.length - 1); if (i === steps.length - 1) ctx.vibrate?.();
    if (i === steps.length - 1) {
      const cur = ctx.st().active;
      if (cur && cur.id === a.id && startClock(cur, ctx.elapsed(cur), ctx.st().routines?.find((r) => r.id === cur.routineId)?.wod?.limit || 0)) ctx.save();
      ctx.rerender(); setTimeout(() => { box.remove(); counting = null; }, 700);
    } else { i++; setTimeout(show, 1000); }
  };
  show();
}

/** Reps de cada rodada do item: no Por tempo vêm do plano (21-15-9); nos outros tipos, o mesmo valor em todas. */
export const repsDe = (wod, it) => (kindOf(wod) === 'time' ? WR.lista(it, wod.rounds) : Array.from({ length: wod.rounds }, () => +it.min || 10));

/** Entradas do treino a partir da rotina Wod. Carga em branco usa a sugestão do histórico (ou 0). */
export function entriesFor(r) {
  if (CD.isCardio(r.wod)) return CD.entriesFor(r, ctx.newEntry);
  const { rounds } = r.wod;
  return r.items.filter((i) => BY_ID[i.ex]).map((it) => {
    const lista = repsDe(r.wod, it); const reps = lista[0]; const w = it.plan?.[0]?.w; const km = +it.plan?.[0]?.km;
    const hasW = w !== '' && w != null && !Number.isNaN(+w);
    const kmOk = BY_ID[it.ex]?.km && km > 0;
    const en = ctx.newEntry(it.ex, rounds, reps, reps, hasW || kmOk ? [{ w: hasW ? +w : 0, r: reps, ...(kmOk ? { km } : {}) }] : null);
    en.sets.forEach((s, k) => { s.r = lista[k]; if (s.w === '' || s.w == null) s.w = 0; if (it.plan?.[Math.min(k, it.plan.length - 1)]?.dup === true) s.dup = true; });
    en.min = Math.min(...lista); en.max = Math.max(...lista);
    return en;
  });
}

/* ---------- editor ---------- */

/** Linha de resumo do EMOM no editor: total de intervalos, duração e aviso se o trabalho parece não caber. */
function emomSummary(r) {
  const w = r.wod; const items = r.items.filter((i) => BY_ID[i.ex]); const T = EM.totalIntervals(w, items.length);
  const work = EM.workSec(items, w.style, BY_ID);
  const warn = items.length && work > w.interval ? ` Atenção: o trabalho estimado (~${Math.round(work)} s) passa do intervalo de ${w.interval} s; talvez não dê tempo.` : '';
  return `${T} intervalo${T === 1 ? '' : 's'} de ${EM.fmtSec(w.interval)} = ${EM.fmtSec(T * w.interval)} no total.${warn}`;
}

/** Itens com os campos de reps por rodada abertos pelo usuário (só estado de tela, não é salvo). */
const rrOpen = new Set();
/** O item pode ter reps por rodada: só no Por tempo com 2 rodadas ou mais. */
const rrOk = (w) => kindOf(w) === 'time' && w.rounds >= 2;
/** Os campos R1..Rn aparecem: o usuário abriu ou as reps já variam. */
const rrAberto = (w, it) => rrOk(w) && (rrOpen.has(it) || WR.varia(it, w.rounds));

const unitOf = (it) => (BY_ID[it.ex]?.time ? 'Segundos' : 'Reps');
/** Campo único de reps (ou segundos) do item. */
const repsField = (r, it, i) => `<label>${unitOf(it)}<input class="num" inputmode="numeric" data-f="wod-r" data-id="${r.id}" data-i="${i}" value="${it.min}"></label>`;
/** Link "Reps por rodada" e, se aberto, os campos R1..Rn ('' fora do Por tempo com 2+ rodadas). */
const rrHtml = (r, it, i) => {
  const w = r.wod; if (!rrOk(w)) return ''; const aberto = rrAberto(w, it);
  return `<button class="linkbtn wrr" type="button" data-action="wod-rr" data-id="${r.id}" data-i="${i}" aria-expanded="${aberto}">${unitOf(it)} por rodada</button>
        ${aberto ? `<div class="rrgrid">${WR.lista(it, w.rounds).map((n, k) => `<label>R${k + 1}<input class="num" inputmode="numeric" data-f="wod-rr" data-id="${r.id}" data-i="${i}" data-k="${k}" value="${n}"></label>`).join('')}</div>` : ''}`;
};

/** O número de rodadas passou por 1 (de 1 para 2+ ou ao contrário): põe ou tira o link em cada cartão, sem refazer a tela
 * (assim o campo de rodadas e o campo seguinte não são trocados nem perdem o foco). */
function rrPatch(r) {
  if (typeof document === 'undefined') return;
  r.items.forEach((it, i) => {
    const card = document.querySelector(`[data-action="r-del"][data-id="${r.id}"][data-i="${i}"]`)?.closest('.sortrow');
    const box = card?.querySelector(':scope > .rgrid'); if (!box) return;
    card.querySelectorAll(':scope > .wrr, :scope > .rrgrid').forEach((n) => n.remove());
    if (!box.querySelector('[data-f="wod-r"]')) box.insertAdjacentHTML('afterbegin', repsField(r, it, i));
    box.insertAdjacentHTML('afterend', rrHtml(r, it, i));
  });
}

export function editor(r) {
  const { esc, ic, thumb, fmt, GRIP } = ctx; const w = r.wod;
  const items = r.items.map((it, i) => {
    const ex = BY_ID[it.ex]; const aberto = rrAberto(w, it);
    const rr = rrHtml(r, it, i);
    return `<section class="card sortrow"><div class="row">${ex ? thumb(ex) : ''}<b class="grow">${esc(ex?.nome || it.ex)}</b>
      <div class="row gap"><span class="grip" role="button" aria-label="Arrastar para reordenar">${GRIP}</span>
      <button class="icon" data-action="r-del" data-id="${r.id}" data-i="${i}" aria-label="Remover">${ic('x')}</button></div></div>
      ${CD.isCardio(w) ? CD.fieldsHtml(r, it, i) : `<div class="rgrid two">
        ${aberto ? '' : repsField(r, it, i)}
        ${ex?.km ? `<label>Distância (km)<input class="num" inputmode="decimal" data-f="wod-km" data-id="${r.id}" data-i="${i}" value="${fmt(it.plan?.[0]?.km)}" placeholder="opcional"></label>`
          : `<label>Carga (kg)<input class="num" inputmode="decimal" data-f="wod-w" data-id="${r.id}" data-i="${i}" value="${fmt(it.plan?.[0]?.w)}" placeholder="do histórico"></label>`}</div>
        ${rr}`}</section>`;
  }).join('');
  const emom = EM.isEmom(w); const amrap = AM.isAmrap(w); const cardio = CD.isCardio(w); const kind = kindOf(w);
  const sel = (f, cur, opts, title) => SEL.lista({ attrs: `data-f="${f}" data-id="${r.id}"`, options: opts, value: cur, title, cls: 'wselw' });
  const SHORT = { time: 'Tempo', emom: 'EMOM', amrap: 'AMRAP', cardio: 'Cardio' }; const ART = { time: 'tempo', emom: 'emom', amrap: 'amrap', cardio: 'cardio' };
  const chips = `<div class="kindchips" role="group" aria-label="Tipo de treino">${KINDS.map(([k]) => `<button class="kchip ${k === kind ? 'on' : ''}" type="button" data-action="wod-kind-set" data-id="${r.id}" data-k="${k}" aria-pressed="${k === kind}">${art(ART[k], 'sm')}<span>${SHORT[k]}</span></button>`).join('')}</div>`;
  const tipo = '';
  const cfg = cardio ? '' : amrap ? `${tipo}<label>Duração (min)<input class="num" inputmode="numeric" data-f="wod-duration" data-id="${r.id}" value="${Math.round(w.duration / 60)}"></label>`
    : emom ? `${tipo}
      <label>Estilo${sel('wod-style', w.style, Object.entries(EM.STYLES), 'Estilo do EMOM')}</label>
      <label>Intervalo (s)<input class="num" inputmode="numeric" data-f="wod-interval" data-id="${r.id}" value="${w.interval}"></label>
      <label>${w.style === 'alt' ? 'Voltas pela lista' : 'Número de intervalos'}<input class="num" inputmode="numeric" data-f="wod-rounds" data-id="${r.id}" value="${w.rounds}"></label>`
    : `<label>Rodadas<input class="num" inputmode="numeric" data-f="wod-rounds" data-id="${r.id}" value="${w.rounds}"></label>
      <label>Descanso entre rodadas (s)<input class="num" inputmode="numeric" data-f="wod-rest" data-id="${r.id}" value="${w.rest}"></label>
      <label>Limite por rodada (s)<input class="num" inputmode="numeric" data-f="wod-limit" data-id="${r.id}" value="${w.limit || 0}" placeholder="0 = sem limite"></label>`;
  const hint = cardio
    ? '<p class="hint">Exercício de cardio é um bloco com meta de tempo, de distância ou livre: o ▶ cronometra, o app avisa a meta e mostra o ritmo. Exercício de força entra com séries e repetições, como em qualquer rotina. Faça em ordem.</p>'
    : amrap
    ? '<p class="hint">AMRAP: você tem um tempo fixo e faz o máximo de rodadas da lista. Cada rodada fechada abre a próxima. O placar é "rodadas completas + reps da rodada incompleta". Só as rodadas completas contam para XP e nota; a rodada incompleta não penaliza. Precisa do Valendo para contar o tempo.</p>'
    : emom
    ? `<p class="hint" data-emomsum>${emomSummary(r)}</p><p class="hint">EMOM: a cada intervalo o app pede o trabalho dele; o que sobrar do intervalo é descanso, e o próximo começa sozinho, com sinal. Se não terminar a tempo, o treino segue e o intervalo fica como não cumprido. Precisa do Valendo para contar o tempo.</p>`
    : '<p class="hint">Cada rodada faz todos os exercícios em sequência, uma vez cada. O descanso só começa depois do último exercício da rodada. O limite por rodada (0 = sem limite) só avisa quando passa, e vale se você tocar em Valendo. Segure a alça ⠿ para reordenar.</p>';
  return `<header class="top"><button class="icon" data-action="back" data-fb="#/rotinas" aria-label="Voltar">${ic('left')}</button><h1 class="grow">Editar ${tagText(w) === 'WOD' ? 'Wod' : tagText(w)}</h1></header>
    <input class="search" data-f="rname" data-id="${r.id}" value="${esc(r.name)}" aria-label="Nome do Wod">
    <section class="card">${chips}${cfg ? `<div class="rgrid two">${cfg}</div>` : ''}${hint}</section>
    <div class="sortlist" data-kind="routine" data-id="${r.id}">${items}</div>
    <button class="btn block" data-action="r-add" data-id="${r.id}">+ Adicionar exercício</button>
    ${r.items.length ? (cardio ? PC.cardHtml(r, ctx.st().sessions) : PL.cardHtml(r, ctx.st().sessions)) : ''}
    ${r.items.length ? `<button class="btn acc block" data-action="start-routine" data-id="${r.id}">${ic('play')}Iniciar ${tagText(w) === 'WOD' ? 'Wod' : tagText(w)}</button>` : ''}
    <button class="btn block ghost danger" data-action="r-delete" data-id="${r.id}">Excluir ${tagText(w) === 'WOD' ? 'Wod' : tagText(w)}</button>`;
}

/** Campos do editor (inputs com data-f="wod-..."). `v` é o número digitado (NaN se vazio). */
export function onInput(t, v) {
  const r = ctx.st().routines.find((x) => x.id === t.dataset.id); if (!r?.wod) return;
  const f = t.dataset.f;
  if (f === 'wod-kind') { // troca o tipo: por tempo, EMOM, AMRAP ou Cardio (refaz a tela do editor)
    const to = KINDS.some(([k]) => k === t.value) ? t.value : 'time'; const from = kindOf(r.wod); if (to === from) return;
    const prev = r.wod.rounds;
    if (from === 'time') r.items.forEach((it) => WR.ajusta(it, 1)); // reps por rodada só existem no Por tempo: volta a um valor só (o da rodada 1)
    if (from === 'cardio') r.items.forEach((it) => CD.release(it));
    if (to === 'cardio') { r.wod = CD.makeCardio(); r.items.forEach((it) => CD.adopt(it)); ctx.save(); ctx.rerender(); return; }
    if (to === 'amrap') r.wod = AM.makeAmrap(AM.DEFAULTS.minutes);
    else if (to === 'emom') r.wod = EM.makeEmom(from === 'amrap' || from === 'cardio' ? 10 : prev, EM.DEFAULTS.interval, EM.DEFAULTS.style);
    else r.wod = makeWod(from === 'amrap' || from === 'cardio' ? DEFAULTS.rounds : Math.min(prev, LIMITS.rounds[1]), DEFAULTS.rest);
    for (const it of r.items) it.sets = r.wod.rounds;
    ctx.save(); ctx.rerender(); return;
  }
  if (CD.isCardio(r.wod) && ['wod-goal', 'wod-gt', 'wod-gkm', 'wod-sets', 'wod-smin', 'wod-smax'].includes(f)) { // meta do bloco de cardio; séries e faixa do exercício que não é bloco
    const it = r.items[+t.dataset.i]; if (!it) return;
    const redraw = CD.edit(it, f, t.value, v); ctx.save(); if (redraw) ctx.rerender(); else refreshBoard(r); return;
  }
  if (f === 'wod-duration') { r.wod.duration = AM.clampMinutes(v, Math.round(r.wod.duration / 60)) * 60; ctx.save(); ctx.rerender(); return; }
  if (f === 'wod-style') { r.wod.style = t.value === 'alt' ? 'alt' : 'all'; ctx.save(); ctx.rerender(); return; }
  if (f === 'wod-interval') { r.wod.interval = EM.clampInterval(v); ctx.save(); ctx.rerender(); return; }
  if (f === 'wod-rounds') {
    const tinha = r.items.some((it) => rrAberto(r.wod, it)); const ok = rrOk(r.wod);
    r.wod.rounds = EM.isEmom(r.wod) ? EM.clampRounds(v, r.wod.rounds) : clamp(v, LIMITS.rounds, DEFAULTS.rounds);
    for (const it of r.items) it.sets = r.wod.rounds;
    if (EM.isEmom(r.wod)) { ctx.save(); ctx.rerender(); return; }
    if (kindOf(r.wod) === 'time') {
      r.items.forEach((it) => WR.ajusta(it, r.wod.rounds));
      if (r.wod.rounds < 2) r.items.forEach((it) => rrOpen.delete(it)); // 1 rodada: tudo fechado (volta fechado com 2+)
      if (ok !== rrOk(r.wod)) rrPatch(r); // passou por 1: o link aparece ou some só nos cartões
      else if (tinha) { ctx.save(); ctx.rerender(); return; } // os campos R1..Rn mudam de número
    }
  } else if (f === 'wod-rest') {
    r.wod.rest = clamp(v, LIMITS.rest, DEFAULTS.rest);
  } else if (f === 'wod-limit') {
    const lim = clamp(v, LIMITS.limit, 0);
    if (lim > 0) r.wod.limit = lim; else delete r.wod.limit;
  } else {
    const it = r.items[+t.dataset.i]; if (!it) return;
    it.plan = it.plan?.length ? it.plan : [{ w: '', r: it.min }];
    if (f === 'wod-r') WR.todas(it, clamp(v, LIMITS.reps, 10));
    else if (f === 'wod-rr') { // reps de uma rodada: o plano abre em uma entrada por rodada (ou volta a uma só, se ficou tudo igual)
      const k = +t.dataset.k; if (!rrOk(r.wod) || !(k >= 0 && k < r.wod.rounds)) return;
      WR.define(it, r.wod.rounds, k, clamp(v, LIMITS.reps, WR.lista(it, r.wod.rounds)[k])); rrOpen.add(it);
    } else if (f === 'wod-w') WR.carga(it, 'w', Number.isNaN(v) || v < 0 ? '' : v);
    else if (f === 'wod-km') WR.carga(it, 'km', Number.isNaN(v) || v <= 0 ? '' : v);
  }
  ctx.save();
  if (['wod-r', 'wod-rr', 'wod-rounds', 'wod-rest'].includes(f)) refreshBoard(r); // a configuração mudou: o placar do editor muda junto, sem refazer a tela
}

/** Troca o cartão do placar no editor pelo do Wod como ele está agora. */
function refreshBoard(r) {
  if (typeof document === 'undefined') return;
  const el = document.querySelector('.wodboard'); if (!el) return;
  const tpl = document.createElement('template'); tpl.innerHTML = (CD.isCardio(r.wod) ? PC.cardHtml(r, ctx.st().sessions) : PL.cardHtml(r, ctx.st().sessions)).trim();
  if (tpl.content.firstElementChild) el.replaceWith(tpl.content.firstElementChild);
}

/* ---------- treino em andamento ---------- */

function clockHtml(a, done) {
  if (!a.wod.clock) return done === 0 ? `<button class="btn acc block wodgo" data-action="wod-valendo">Valendo</button><small class="muted center">Confira as cargas e toque em Valendo: contagem de 3 segundos e o relógio do Wod começa. O descanso entre rodadas conta no tempo total.</small>${PL.hintHtml(a, ctx.st?.())}` : '';
  const total = totalSec(a); const laps = Array.from({ length: a.wod.rounds }, (_, i) => roundSec(a, i));
  const lim = limitOf(a); const ls = total == null && lim ? limitState(a, ctx.elapsed(a)) : null;
  return `<div class="wodclock ${total != null ? 'fin' : ''} ${ls?.over ? 'over' : ''}"><small class="muted">${total != null ? 'Tempo final do Wod' : 'Tempo do Wod'}</small><b class="num-d" data-wodt>${mmss(liveSec(a, ctx.elapsed(a)))}</b>
    ${lim && total == null ? `<small class="wodlimit" data-wodl>${limitText(ls, lim)}</small>` : ''}
    ${laps.some((x) => x != null) ? `<small class="muted wodlaps">${laps.map((x, i) => (x == null ? '' : `R${i + 1} ${mmss(x)}`)).filter(Boolean).join(' · ')}</small>` : ''}</div>`;
}

/** Uma linha de exercício do Wod: kg (ou km) e reps/seg da série `si` e o botão de concluir. `menu` mostra trocar/remover. */
function rowHtml(a, ei, si, { menu = true, next = false, note = '' } = {}) {
  const { esc, ic, thumb, fmt } = ctx; const en = a.entries[ei];
  const ex = BY_ID[en.ex]; const s = en.sets[si]; if (!s || s.skip) return '';
  const unit = ex?.time ? 'seg' : SJ.isJump(ex) ? 'saltos' : 'reps';
  return `<section class="card wodrow ${s.done ? 'done' : ''} ${next ? 'next' : ''}" data-ei="${ei}">
      <div class="row top-ex"><span class="wodn">${ei + 1}</span>${ex ? thumb(ex) : ''}
        <div class="grow"><a class="exname" href="#/ex/${encodeURIComponent(en.ex)}">${esc(ex?.nome || en.ex)}</a>
        <small class="muted">${ex?.primary ? MUSCLES[ex.primary] : ''}</small>${note}</div>
        ${menu ? `<button class="icon" data-action="ex-menu" data-ei="${ei}" aria-label="Trocar ou remover exercício" title="Trocar ou remover">${ic('more')}</button>` : ''}</div>
      <div class="srow wset ${ex?.km ? 'wkm' : ''} ${s.done ? 'done' : ''}">
        ${ex?.km ? `<input type="hidden" data-f="w" data-ei="${ei}" data-si="${si}" value="0"><label class="wf"><small>km</small><input class="num" inputmode="decimal" data-f="km" data-ei="${ei}" data-si="${si}" value="${fmt(s.km)}" aria-label="Distância em km"></label>`
          : SJ.isJump(ex) ? `<input type="hidden" data-f="w" data-ei="${ei}" data-si="${si}" value="0"><label class="wf"><small>salto</small><button class="dupbtn ${s.dup ? 'on' : ''}" data-action="dup-toggle" data-ei="${ei}" data-si="${si}" aria-pressed="${!!s.dup}" aria-label="Tipo de salto: ${SJ.dupLabel(s)}">${s.dup ? '2×' : '1×'}</button></label>`
          : `<label class="wf"><small>kg</small><input class="num" inputmode="decimal" data-f="w" data-ei="${ei}" data-si="${si}" value="${fmt(s.w)}" aria-label="Carga em kg"></label>`}
        <label class="wf"><small>${unit}</small><input class="num" inputmode="${ex?.time ? 'text' : 'numeric'}" data-f="r" data-ei="${ei}" data-si="${si}" value="${ex?.time && s.r !== '' && s.r != null && !Number.isNaN(+s.r) ? mmss(+s.r) : fmt(s.r)}" ${ex?.time ? 'placeholder="m:ss"' : ''} aria-label="${ex?.time ? 'Tempo em minutos e segundos' : 'Repetições'}"></label>
        <input type="hidden" data-f="rpe" data-ei="${ei}" data-si="${si}" value="${fmt(s.rpe)}">${CR.startCell(ex, s, ei, si)}
        <button class="chk" data-action="done" data-ei="${ei}" data-si="${si}" aria-label="${s.done ? 'Desmarcar' : 'Concluir'} ${esc(ex?.nome || '')}">${s.pr ? '★' : '✓'}</button></div>${CR.rowHtml(ex, s, ei, si)}</section>`;
}

export function activeHtml(a) {
  if (EM.isEmom(a.wod)) return EM.activeHtml(a);
  if (CD.isCardio(a.wod)) return CD.activeHtml(a);
  if (AM.isAmrap(a.wod)) return AM.activeHtml(a);
  const { esc, ic, thumb, fmt } = ctx; const { rounds, rest } = a.wod;
  const cur = Math.min(Math.max(a.wod.round || 0, 0), rounds - 1);
  const done = roundsDone(a.entries, rounds);
  const firstOpen = a.entries.findIndex((e) => e.sets[cur] && !e.sets[cur].done);
  const dots = Array.from({ length: rounds }, (_, i) => `<button class="wd ${roundDone(a.entries, i) ? 'on' : ''} ${i === cur ? 'cur' : ''}" data-action="wod-go" data-r="${i}" aria-label="Rodada ${i + 1}${roundDone(a.entries, i) ? ' concluída' : ''}">${i + 1}</button>`).join('');
  const head = `<section class="card wodhead">
    <div class="row"><button class="icon" data-action="wod-go" data-r="${cur - 1}" aria-label="Rodada anterior" ${cur === 0 ? 'disabled' : ''}>${ic('left')}</button>
      <div class="grow center"><small class="muted">WOD · ${done} de ${rounds} concluída${done === 1 ? '' : 's'}</small><b class="wodtitle">Rodada ${cur + 1} de ${rounds}</b></div>
      <button class="icon" data-action="wod-go" data-r="${cur + 1}" aria-label="Próxima rodada" ${cur >= rounds - 1 ? 'disabled' : ''}>${ic('right')}</button></div>
    <div class="wodots">${dots}</div>
    ${clockHtml(a, done)}
    <small class="muted">${rest > 0 ? `Descanso de ${rest} s depois de cada rodada.` : 'Sem descanso entre rodadas.'} Faça os exercícios na ordem.</small></section>`;
  const rows = a.entries.map((en, ei) => rowHtml(a, ei, cur, { next: ei === firstOpen })).join('');
  return `${head}${rows}
    <button class="btn block" data-action="add-ex">+ Adicionar exercício</button>`;
}

/** Chamado depois de concluir uma série no Wod: fecha a rodada e começa o descanso. */
export function afterDone(a, si, ei = null) {
  if (EM.isEmom(a.wod)) { EM.afterDone(a); return; }
  if (CD.isCardio(a.wod)) { CD.afterDone(a, si, ei); return; }
  if (AM.isAmrap(a.wod)) { AM.afterDone(a); return; }
  const { rounds, rest } = a.wod;
  if (!roundDone(a.entries, si)) return;
  if (si !== (a.wod.round || 0)) return; // editando uma rodada antiga: não mexe no andamento
  markRound(a, si, ctx.elapsed?.(a) ?? 0);
  if (si < rounds - 1) {
    a.wod.round = si + 1;
    if (rest > 0) { ctx.startRest(rest); ctx.toast(`Rodada ${si + 1} concluída. Descanse ${rest} s e vá para a rodada ${si + 2}.`); }
    else ctx.toast(`Rodada ${si + 1} concluída. Próxima: rodada ${si + 2}.`);
  } else { const t = totalSec(a); ctx.toast(t != null ? `Wod completo em ${mmss(t)}! Toque em Finalizar.` : 'Wod completo! Toque em Finalizar.'); }
}

/** Wod do treino em andamento a partir da rotina; leva a versão do clássico (cl) quando a rotina tem e, fora do Cardio, `xp: 2` (XP do Wod de 04/12/2026). */
export const activeWod = (r) => ({ ...r.wod, round: 0, ...(PL.clOf(r) ? { cl: PL.clOf(r) } : {}), ...(kindOf(r.wod) !== 'cardio' ? { xp: 2 } : {}), ...(SO.carimbo(r.wodDia) || {}) }); // Wod do dia, 04/12/2026: identidade estável em todos os aparelhos

/** Campos que o treino salva na sessão (tempo/placar do tipo + assinatura para o placar, quando o Valendo foi usado; `xp: 2` quando o treino começou com ele). */
export const sessionData = (a) => ({ ...sessionTime(a), ...(a.wod?.cl ? { cl: a.wod.cl } : {}), ...(a.wod?.clock ? { sig: PL.sigOfTraining(a, ctx.st()?.routines || []) } : {}), ...(a.wod?.xp === 2 ? { xp: 2 } : {}), ...(SO.carimbo(a.wod) || {}) }); // Wod do dia: o carimbo vai junto, com ou sem Valendo

/** HTML do resultado do Wod numa sessão salva: tempo ou placar e a comparação com as execuções anteriores. */
export const resultHtml = (sess, sessions) => (sess?.wod ? `${PL.resultHtml(sess, sessions, timeText(sess.wod) ? ctx.esc(timeText(sess.wod)) : '')}${CD.isCardio(sess.wod) ? PC.resultHtml(sess, sessions) : ''}` : '');
/** Sessões com recorde do Wod (para o XP): ver PL.recordSessions. */
export const recordSessions = (sessions) => PL.recordSessions(sessions);
/** Carimbos do fim do treino (meta e via): ver PL.carimbos. */
export const carimbos = (sess, sessions, sexo) => PL.carimbos(sess, sessions, sexo);
/** Linha curta da rotina ("Recorde 11:50 · Última 12:30 · 4 vezes"), ou ''. */
export const boardMini = (r, sessions) => (r?.wod ? PL.miniText(r, sessions) : '');

/** Ganchos de finalizar (AMRAP): ajusta o treino antes de salvar, dispensa o aviso de séries faltando e diz quantas rodadas valeram. */
export const beforeFinish = (a) => { if (AM.isAmrap(a.wod)) AM.beforeFinish(a); };
export const skipsFinishCheck = (a) => !!a.wod && AM.skipsFinishCheck(a);
/** AMRAP: sem o aviso "exercício concluído" (as séries se acrescentam a cada rodada, então o exercício nunca fecha de verdade). */
export const noBurst = (a) => !!a?.wod && AM.isAmrap(a.wod);
export const completedRounds = (a) => (AM.isAmrap(a.wod) ? (a.wod.score || AM.score(a)).rounds : 0);

export const actions = {
  /** Chip de tipo do editor (por tempo, EMOM, AMRAP, cardio). */
  'wod-kind-set'(b) { onInput({ value: b.dataset.k, dataset: { f: 'wod-kind', id: b.dataset.id } }, NaN); },
  'new-wod'() {
    ctx.closeModal();
    const r = { id: ctx.uid(), name: 'Novo Wod', items: [], wod: makeWod() };
    ctx.st().routines.push(r); ctx.save(); ctx.go(`#/rotina/${r.id}`);
  },
  /** Link "Reps por rodada" do editor: abre os campos R1..Rn; fecha só com as reps todas iguais. */
  'wod-rr'(b) {
    const r = ctx.st().routines.find((x) => x.id === b.dataset.id); const it = r?.items[+b.dataset.i]; if (!it || !rrOk(r.wod)) return;
    if (WR.varia(it, r.wod.rounds)) { ctx.toast('Deixe todas iguais para voltar a um campo só.'); return; }
    if (rrOpen.has(it)) rrOpen.delete(it); else rrOpen.add(it);
    ctx.rerender();
  },
  'wod-valendo'() { const a = ctx.st().active; if (a?.wod) valendo(a); },
  'wod-go'(b) {
    const a = ctx.st().active; if (!a?.wod) return;
    const i = +b.dataset.r; if (Number.isNaN(i) || i < 0 || i >= a.wod.rounds) return;
    a.wod.round = i; ctx.save(); ctx.rerender();
  },
};
