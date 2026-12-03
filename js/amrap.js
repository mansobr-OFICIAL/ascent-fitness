// Wod AMRAP ("as many rounds as possible"): o tempo é fixo (ex.: 10 min) e o objetivo é fazer o máximo de rodadas.
// O placar é "rodadas completas + reps da rodada incompleta" (ex.: 5 rodadas + 7 reps).
//
// Como se guarda (sem mudar o esquema 10): é um Wod comum (js/wod.js) com `wod: { kind: 'amrap', rounds: 1, rest: 0,
// duration }` (`duration` em segundos; no editor é em minutos). As rodadas não têm número fixo: cada exercício começa com
// uma série e, quando a rodada fecha, o app acrescenta uma série nova em cada exercício (`a.wod.rounds` cresce).
// O tempo vem do relógio do Valendo (`a.wod.clock`, que já desconta as pausas do treino). Ao acabar o tempo, o placar é
// congelado em `a.wod.score = { rounds, reps }` e `a.wod.amrapDone = true`.
//
// XP e nota (decisão do André, 13/11/2026): sem penalização, só contam as RODADAS COMPLETAS. Ao finalizar, as séries da
// rodada incompleta saem do treino salvo (o placar guarda só o total de reps dela) e a nota usa como planejado só as séries
// das rodadas completas. Nenhum arquivo de XP/nota é alterado: `beforeFinish` só ajusta os dados antes de salvar.
import { BY_ID } from './data.js';

let ctx = null; // { st, save, rerender, toast, elapsed(a), blip(high), vibrate(), clockSec(a, el), rowHtml(a, ei, si, o) }
export const init = (c) => { ctx = c; };

export const LIMITS = { minutes: [1, 90] };
export const DEFAULTS = { minutes: 10 };
export const isAmrap = (w) => w?.kind === 'amrap';

const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.max(0, Math.floor(sec % 60))).padStart(2, '0')}`;
export const clampMinutes = (v, dflt = DEFAULTS.minutes) => Math.min(LIMITS.minutes[1], Math.max(LIMITS.minutes[0], Math.round(Number.isNaN(+v) || v == null || v === '' ? dflt : +v)));

/** Objeto `wod` de um AMRAP (corrige valores fora dos limites). `minutes` = duração em minutos. */
export const makeAmrap = (minutes = DEFAULTS.minutes) => ({ rounds: 1, rest: 0, kind: 'amrap', duration: clampMinutes(minutes) * 60 });

/** "5 rodadas + 7 reps" (ou "5 rodadas", "1 rodada", "7 reps" quando for o caso). */
export function scoreText(sc) {
  const r = sc?.rounds || 0; const p = sc?.reps || 0;
  const rounds = `${r} rodada${r === 1 ? '' : 's'}`;
  if (!r && !p) return '0 rodadas';
  return p ? (r ? `${rounds} + ${p} rep${p === 1 ? '' : 's'}` : `${p} rep${p === 1 ? '' : 's'}`) : rounds;
}

/** Rodada `si` completa: todos os exercícios têm a série dela feita. */
const roundComplete = (entries, si) => entries.length > 0 && entries.every((e) => !!e.sets[si] && (e.sets[si].done || e.sets[si].skip));

/** Placar atual: rodadas completas em sequência desde a primeira e reps das séries feitas da rodada seguinte (exercício por tempo não soma reps). */
export function score(a) {
  const entries = a.entries; const max = Math.max(0, ...entries.map((e) => e.sets.length));
  let rounds = 0; while (rounds < max && roundComplete(entries, rounds)) rounds++;
  let reps = 0; let sets = 0;
  for (const e of entries) {
    const s = e.sets[rounds]; if (!s || !s.done) continue;
    sets++; if (!BY_ID[e.ex]?.time) reps += Math.max(0, Math.round(+s.r) || 0);
  }
  return { rounds, reps, sets };
}

/** Tempo que falta, em segundos (null antes do Valendo). */
export const remaining = (a, rel) => (rel == null ? null : Math.max(0, a.wod.duration - rel));

/** Duração em minutos (para a lista de rotinas). */
export const estimateMin = (wod) => Math.round(wod.duration / 60);

/** A série acabou de ser marcada: se fechou a rodada atual, abre uma nova (uma série a mais em cada exercício). */
export function afterDone(a) {
  const w = a.wod; if (w.amrapDone) return;
  const last = w.rounds - 1; if (!roundComplete(a.entries, last)) return;
  for (const e of a.entries) {
    const prev = e.sets[last] || e.sets[e.sets.length - 1] || {};
    e.sets.push({ w: prev.w ?? 0, r: prev.r ?? 10, ...(prev.km != null ? { km: prev.km } : {}), p: prev.p ?? '', rpe: '', warm: false, done: false });
  }
  w.rounds += 1; w.round = w.rounds - 1;
  const sc = score(a);
  ctx.toast(`Rodada ${last + 1} concluída! Já são ${sc.rounds} rodada${sc.rounds === 1 ? '' : 's'}.`);
}

let seen = { id: null, beep: '' };

/** A cada 250 ms: contagem 3, 2, 1, fim do tempo (placar congelado) e relógio na tela. */
export function tick(a) {
  const w = a.wod; if (!w?.clock || !ctx) return;
  const rel = ctx.clockSec(a, ctx.elapsed(a)); const left = remaining(a, rel);
  if (seen.id !== a.id) seen = { id: a.id, beep: '' };
  if (left <= 0 && !w.amrapDone) {
    w.amrapDone = true; w.score = score(a); ctx.save(); ctx.blip?.(true); ctx.vibrate?.();
    ctx.toast(`Tempo! ${scoreText(w.score)}. Toque em Finalizar.`); ctx.rerender();
  } else if (left > 0 && left <= 3 && seen.beep !== String(left)) { seen.beep = String(left); ctx.blip?.(false); }
  if (typeof document === 'undefined') return;
  document.querySelectorAll('[data-amrapleft]').forEach((el) => { el.textContent = mmss(left); el.closest('.amrapcount')?.classList.toggle('urgent', left > 0 && left <= 30); });
  if (!w.amrapDone) document.querySelectorAll('[data-amrapscore]').forEach((el) => { el.textContent = scoreText(score(a)); });
}

/** Chamado ao finalizar: só as rodadas completas valem. As séries da rodada incompleta saem do treino e a nota usa só o que valeu. */
export function beforeFinish(a) {
  const w = a.wod; const sc = w.score || score(a);
  for (const e of a.entries) e.sets.forEach((s, i) => { if (i >= sc.rounds) s.done = false; });
  w.score = sc;
  const n = a.entries.filter((e) => e.sets.some((s, i) => i < sc.rounds && s.done && !s.warm)).length;
  a.planned = sc.rounds * n;
}

/** Não há "Faltam N séries": a rodada incompleta é normal no AMRAP. */
export const skipsFinishCheck = (a) => isAmrap(a.wod);

/** Campos guardados na sessão. */
export function sessionTime(a) {
  const w = a.wod; const base = { kind: 'amrap', duration: w.duration };
  if (!w.clock) return base;
  return { ...base, score: { rounds: (w.score || score(a)).rounds, reps: (w.score || score(a)).reps }, complete: !!w.amrapDone };
}

/** Texto do resumo de uma sessão AMRAP ("AMRAP de 10 min: 5 rodadas + 7 reps"), ou ''. */
export function timeText(w) {
  if (!isAmrap(w) || !w.score) return '';
  return `AMRAP de ${Math.round(w.duration / 60)} min: ${scoreText(w.score)}${w.complete ? '' : ' (parou antes do tempo)'}`;
}

/** Tela do treino em AMRAP: contagem regressiva, placar ao vivo e os exercícios da rodada atual. */
export function activeHtml(a) {
  const w = a.wod; const rel = ctx.clockSec(a, ctx.elapsed(a)); const left = remaining(a, rel);
  const started = rel != null; const sc = w.amrapDone ? w.score : score(a);
  const cur = w.rounds - 1;
  const clock = !started
    ? `<button class="btn acc block wodgo" data-action="wod-valendo">Valendo</button><small class="muted center">Confira as cargas e toque em Valendo: contagem de 3 segundos e o tempo começa. Faça o máximo de rodadas; cada rodada fechada abre a seguinte.</small>${ctx.boardHint?.(a) || ''}`
    : w.amrapDone
      ? `<div class="wodclock fin amrapcount"><small class="muted">Tempo esgotado</small><b class="num-d">${scoreText(sc)}</b><small class="muted">Toque em Finalizar para salvar. Só as rodadas completas contam para XP e nota.</small></div>`
      : `<div class="wodclock amrapcount ${left <= 30 ? 'urgent' : ''}"><small class="muted">Tempo restante</small><b class="num-d" data-amrapleft>${mmss(left)}</b>
        <small class="muted">Placar: <b data-amrapscore>${scoreText(sc)}</b></small></div>`;
  const head = `<section class="card wodhead amrapHead">
    <div class="grow center"><small class="muted">AMRAP · ${Math.round(w.duration / 60)} min · o máximo de rodadas</small><b class="wodtitle">${w.amrapDone ? 'AMRAP completo' : `Rodada ${cur + 1}`}</b></div>
    ${clock}</section>`;
  if (w.amrapDone) return head;
  const firstOpen = a.entries.findIndex((e) => e.sets[cur] && !e.sets[cur].done);
  return `${head}${a.entries.map((e, ei) => ctx.rowHtml(a, ei, cur, { menu: false, next: ei === firstOpen })).join('')}`;
}
