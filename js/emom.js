// Wod EMOM ("every minute on the minute"): a cada intervalo (60 s por padrão) o app pede o trabalho daquele intervalo e,
// quando ele acaba, o intervalo seguinte começa na hora, com sinal. O que sobrar do intervalo é descanso.
//
// Dois estilos (escolhidos no editor): `all` = todos os exercícios dentro de cada intervalo; `alt` = alternado, um
// exercício por intervalo, em rodízio pela lista. Como se guarda (sem mudar o esquema 10): é um Wod comum (js/wod.js) com
// `wod: { kind: 'emom', rounds, rest: 0, interval, style }`. Em `all`, `rounds` é o número de intervalos; em `alt`, é o
// número de voltas pela lista (intervalos = voltas × exercícios). Cada exercício tem uma série por rodada, como no Wod.
//
// O intervalo atual NÃO é guardado: sai do relógio do Valendo (`a.wod.clock`, que já desconta as pausas do treino).
// O que se guarda no treino em andamento é só `a.wod.ok` (intervalos cumpridos a tempo) e `a.wod.emomDone`.
// Intervalo não terminado a tempo: o treino segue, o que faltou fica como não feito e o placar mostra "11 de 12".

let ctx = null; // { st, save, rerender, toast, elapsed(a), blip(high), vibrate(), esc, clockSec(a, el), rowHtml(a, ei, si, o) }
export const init = (c) => { ctx = c; };

export const LIMITS = { interval: [10, 900], rounds: [1, 60] };
export const DEFAULTS = { interval: 60, style: 'all' };
export const STYLES = { all: 'Todos a cada intervalo', alt: 'Alternado' };
export const isEmom = (w) => w?.kind === 'emom';

export const fmtSec = (sec) => (sec % 60 === 0 && sec >= 60 ? `${sec / 60} min` : sec >= 60 ? `${Math.floor(sec / 60)} min ${sec % 60} s` : `${sec} s`);
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.max(0, Math.floor(sec % 60))).padStart(2, '0')}`;
const clampInt = (v, [lo, hi], dflt) => Math.min(hi, Math.max(lo, Math.round(Number.isNaN(v) || v == null ? dflt : v)));
export const clampInterval = (v) => clampInt(+v, LIMITS.interval, DEFAULTS.interval);
export const clampRounds = (v, dflt = 3) => clampInt(+v, LIMITS.rounds, dflt);

/** Objeto `wod` de um EMOM (corrige valores fora dos limites). */
export const makeEmom = (rounds = 10, interval = DEFAULTS.interval, style = DEFAULTS.style) =>
  ({ rounds: clampRounds(rounds, 10), rest: 0, kind: 'emom', interval: clampInterval(interval), style: style === 'alt' ? 'alt' : 'all' });

/** Total de intervalos: `all` = rodadas; `alt` = voltas × exercícios. */
export const totalIntervals = (wod, n) => (wod.style === 'alt' ? wod.rounds * Math.max(1, n) : wod.rounds);

/** Séries (exercício, série) que pertencem ao intervalo `k`. */
export function cells(wod, n, k) {
  if (wod.style === 'alt') return n > 0 ? [{ ei: k % n, si: Math.floor(k / n) }] : [];
  return Array.from({ length: n }, (_, ei) => ({ ei, si: k }));
}

/** Situação pelo relógio (`rel` = segundos desde o Valendo, ou null antes dele). */
export function state(wod, n, rel) {
  const T = totalIntervals(wod, n); const I = wod.interval;
  if (rel == null) return { T, I, k: 0, left: I, started: false, finished: false };
  if (rel >= T * I) return { T, I, k: T, left: 0, started: true, finished: true };
  const k = Math.floor(rel / I);
  return { T, I, k, left: I - (rel - k * I), started: true, finished: false };
}

const cellOk = (a, c) => { const s = a.entries[c.ei]?.sets[c.si]; return !s || !!s.done || !!s.skip; };
/** Todas as séries do intervalo `k` estão feitas. */
export const intervalDone = (a, k) => { const cs = cells(a.wod, a.entries.length, k); return cs.length > 0 && cs.every((c) => cellOk(a, c)); };
/** Intervalos cumpridos a tempo (e ainda feitos). */
export function okCount(a) {
  const T = totalIntervals(a.wod, a.entries.length);
  return Array.from({ length: T }, (_, k) => k).filter((k) => a.wod.ok?.[k] && intervalDone(a, k)).length;
}

/** Soma estimada do trabalho em segundos (~3 s por repetição, mínimo 10 s por exercício; exercício por tempo usa os segundos dele). */
export function workSec(items, style, BY_ID) {
  const per = items.map((i) => (BY_ID[i.ex]?.time ? Math.max(5, +i.min || 30) : Math.max(10, (+i.min || 10) * 3)));
  return style === 'alt' ? Math.max(0, ...per) : per.reduce((x, y) => x + y, 0);
}

/** Duração em minutos (para a lista de rotinas). */
export const estimateMin = (items, wod) => Math.round((totalIntervals(wod, items.length) * wod.interval) / 60);

/** Número e rótulo do resumo da rotina: "12 intervalos". */
export const unitsText = (wod, n) => `${totalIntervals(wod, n)}`;

/** O intervalo `k` acabou de ser cumprido (chamado depois de cada série marcada). */
export function afterDone(a) {
  const w = a.wod; if (!w.clock || w.emomDone) return;
  const s = state(w, a.entries.length, ctx.clockSec(a, ctx.elapsed(a)));
  if (s.finished || !intervalDone(a, s.k) || w.ok?.[s.k]) return;
  w.ok = Array.from({ length: s.T }, (_, i) => !!w.ok?.[i]); w.ok[s.k] = true;
  ctx.toast(s.k >= s.T - 1 ? `Último intervalo cumprido! Termina em ${mmss(s.left)}.` : `Intervalo ${s.k + 1} cumprido. Próximo em ${mmss(s.left)}.`);
}

let seen = { id: null, k: -1, beep: '' };

/** A cada 250 ms: troca de intervalo (sinal, vibração e tela nova), contagem 3, 2, 1, fim do EMOM e relógios na tela. */
export function tick(a) {
  const w = a.wod; if (!w?.clock || !ctx) return;
  const n = a.entries.length; const rel = ctx.clockSec(a, ctx.elapsed(a)); const s = state(w, n, rel);
  if (seen.id !== a.id) seen = { id: a.id, k: s.k, beep: '' }; // primeira vez que vê este treino (ou reabriu o app): sem sinal
  if (s.finished) {
    if (!w.emomDone) {
      w.emomDone = true; ctx.save(); ctx.blip?.(true); ctx.vibrate?.();
      ctx.toast(`EMOM completo: ${okCount(a)} de ${s.T} intervalos cumpridos. Toque em Finalizar.`); ctx.rerender();
    }
  } else if (s.k !== seen.k) {
    const prev = seen.k; seen.k = s.k;
    ctx.blip?.(true); ctx.vibrate?.();
    if (prev >= 0 && prev < s.k && !w.ok?.[prev]) ctx.toast(`Intervalo ${prev + 1} não cumprido. Intervalo ${s.k + 1} começou.`);
    ctx.rerender();
  } else if (s.left <= 3 && s.I >= 10 && seen.beep !== `${s.k}-${s.left}`) {
    seen.beep = `${s.k}-${s.left}`; ctx.blip?.(false);
  }
  if (typeof document === 'undefined') return;
  const done = !s.finished && intervalDone(a, Math.min(s.k, s.T - 1));
  document.querySelectorAll('[data-emomleft]').forEach((el) => {
    el.textContent = mmss(s.left);
    el.closest('.emomcount')?.classList.toggle('urgent', !s.finished && s.left <= 10 && !done);
  });
  document.querySelectorAll('[data-emomnext]').forEach((el) => { el.textContent = s.finished ? '' : done ? `Cumprido. Próximo em ${mmss(s.left)}` : `Faltam ${mmss(s.left)} neste intervalo`; });
  document.querySelectorAll('[data-emomt]').forEach((el) => { el.textContent = mmss(Math.min(rel, s.T * s.I)); });
}

/** Campos guardados na sessão: configuração, intervalos cumpridos e, se o EMOM foi até o fim, o tempo. */
export function sessionTime(a) {
  const w = a.wod; const n = a.entries.length; const T = totalIntervals(w, n);
  const base = { kind: 'emom', interval: w.interval, style: w.style, intervals: T };
  if (!w.clock) return base;
  return { ...base, ok: okCount(a), ...(w.emomDone ? { total: T * w.interval } : {}) };
}

/** Texto do resumo de uma sessão EMOM ("11 de 12 intervalos cumpridos"), ou ''. */
export function timeText(w) {
  if (!isEmom(w) || typeof w.ok !== 'number') return '';
  return `EMOM de ${mmss(w.interval)}${w.style === 'alt' ? ' alternado' : ''}: ${w.ok} de ${w.intervals} intervalos cumpridos${w.total == null ? ' (parou antes do fim)' : ''}`;
}

/** Tela do treino em EMOM: o intervalo atual, a contagem e só o trabalho dele. */
export function activeHtml(a) {
  const w = a.wod; const n = a.entries.length; const rel = ctx.clockSec(a, ctx.elapsed(a)); const s = state(w, n, rel);
  const okN = okCount(a); const cur = Math.min(s.k, s.T - 1);
  const dots = s.T > 40 ? '' : `<div class="wodots">${Array.from({ length: s.T }, (_, k) => {
    const ok = w.ok?.[k] && intervalDone(a, k); const miss = s.started && !ok && k < s.k;
    return `<span class="wd emd ${ok ? 'on' : ''} ${miss ? 'miss' : ''} ${k === cur && !s.finished ? 'cur' : ''}" aria-label="Intervalo ${k + 1}${ok ? ' cumprido' : miss ? ' não cumprido' : ''}">${k + 1}</span>`;
  }).join('')}</div>`;
  const title = s.finished ? 'EMOM completo' : `Intervalo ${cur + 1} de ${s.T}`;
  const done = !s.finished && intervalDone(a, cur);
  const clock = !s.started
    ? `<button class="btn acc block wodgo" data-action="wod-valendo">Valendo</button><small class="muted center">Confira as cargas e toque em Valendo: contagem de 3 segundos e o primeiro intervalo começa. Quando o intervalo acaba, o próximo começa sozinho, com sinal.</small>${ctx.boardHint?.(a) || ''}`
    : `<div class="wodclock emomcount ${s.finished ? 'fin' : ''} ${!s.finished && s.left <= 10 && !done ? 'urgent' : ''}">
        <small class="muted">${s.finished ? 'Tempo total' : 'Tempo do intervalo'}</small>
        ${s.finished ? `<b class="num-d">${mmss(s.T * s.I)}</b>` : `<b class="num-d" data-emomleft>${mmss(s.left)}</b>`}
        <small data-emomnext class="${done ? 'ok' : 'muted'}">${s.finished ? '' : done ? `Cumprido. Próximo em ${mmss(s.left)}` : `Faltam ${mmss(s.left)} neste intervalo`}</small>
        ${s.finished ? '' : `<small class="muted">Tempo total <span data-emomt>${mmss(Math.min(rel, s.T * s.I))}</span> de ${mmss(s.T * s.I)}</small>`}</div>`;
  const head = `<section class="card wodhead emomhead">
    <div class="grow center"><small class="muted">EMOM · a cada ${mmss(s.I)} · ${STYLES[w.style] || STYLES.all} · ${okN} de ${s.T} cumprido${okN === 1 ? '' : 's'}</small><b class="wodtitle">${title}</b></div>
    ${clock}${dots}</section>`;
  if (s.finished) {
    return `${head}<section class="card"><p class="sug good"><b>${okN} de ${s.T} intervalos cumpridos.</b> Toque em Finalizar para salvar o treino. Intervalos não cumpridos ficam como não feitos.</p></section>`;
  }
  const cs = cells(w, n, cur); const firstOpen = cs.findIndex((c) => !cellOk(a, c));
  const rows = cs.map((c, i) => ctx.rowHtml(a, c.ei, c.si, { menu: false, next: i === firstOpen })).join('');
  return `${head}${rows}`;
}
