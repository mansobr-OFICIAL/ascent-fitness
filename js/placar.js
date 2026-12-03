// Placar do Wod: melhor tempo, mais rodadas ou mais intervalos, comparação com a última vez e recorde do Wod.
//
// Só se comparam execuções com a MESMA configuração (decisão do André, 13/11/2026): mesmo tipo (por tempo, EMOM ou AMRAP),
// mesmas rodadas/descanso (por tempo), intervalo/estilo/intervalos (EMOM) ou duração (AMRAP), e os mesmos exercícios com as
// mesmas reps (a CARGA pode mudar). Isso vira uma "assinatura" (`wod.sig`) guardada na sessão salva; o placar é sempre
// recalculado das sessões (nada novo para guardar, esquema de dados continua 10; se um treino for excluído, o placar muda).
//
// Só entram no placar as execuções feitas até o fim e com o Valendo: por tempo = `wod.total`; EMOM = `wod.ok` com `wod.total`;
// AMRAP = `wod.score` com `wod.complete`. A primeira execução não é recorde: ela vira a marca a bater.
import { BY_ID } from './data.js';

let ctx = null; // { st() }
export const init = (c) => { ctx = c; };

const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.max(0, Math.floor(sec % 60))).padStart(2, '0')}`;
const fdate = (t) => new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
export const kindOf = (w) => (w?.kind === 'emom' ? 'emom' : w?.kind === 'amrap' ? 'amrap' : 'time');
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

/** Hash curto (FNV-1a) em base 36. */
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}

/** Assinatura da configuração: tipo, números do tipo e a lista de exercícios com as reps (sem a carga). */
export function signature(wod, list) {
  const k = kindOf(wod);
  const cfg = k === 'amrap' ? `d${wod.duration}` : k === 'emom' ? `i${wod.interval}.${wod.style}.r${wod.rounds}` : `r${wod.rounds}.d${wod.rest}`;
  return hash(`${k}|${cfg}|${list.map((x) => `${x.ex}:${x.reps}`).join(',')}`);
}
export const sigOfRoutine = (r) => signature(r.wod, r.items.filter((i) => BY_ID[i.ex]).map((i) => ({ ex: i.ex, reps: +i.min || 10 })));
export const sigOfActive = (a) => signature(a.wod, a.entries.map((e) => ({ ex: e.ex, reps: +e.sets?.[0]?.r || 10 })));
/** Assinatura de um treino em andamento: da rotina de origem (se ainda existe, ignora mudanças de reps no meio do treino) ou dos exercícios dele. */
export function sigOfTraining(a, routines = []) {
  const r = routines.find((x) => x.id === a.routineId && x.wod);
  return r && kindOf(r.wod) === kindOf(a.wod) ? sigOfRoutine(r) : sigOfActive(a);
}

/** Resultado comparável de uma sessão (campo `wod` salvo), ou null se não foi feito até o fim (ou sem Valendo). */
export function scoreOf(w) {
  if (!w) return null; const k = kindOf(w);
  if (k === 'time') return typeof w.total === 'number' ? { k, total: w.total } : null;
  if (k === 'emom') return typeof w.total === 'number' && typeof w.ok === 'number' ? { k, ok: w.ok, of: w.intervals } : null;
  return w.complete && w.score ? { k, rounds: w.score.rounds || 0, reps: w.score.reps || 0 } : null;
}

/** > 0 se `x` é melhor que `y`, 0 se empatam, < 0 se é pior. Por tempo: menor é melhor; EMOM: mais intervalos; AMRAP: rodadas e depois reps. */
export function better(x, y) {
  if (x.k === 'time') return y.total - x.total;
  if (x.k === 'emom') return x.ok - y.ok;
  return (x.rounds - y.rounds) || (x.reps - y.reps);
}

export function scoreLabel(sc) {
  if (sc.k === 'time') return mmss(sc.total);
  if (sc.k === 'emom') return `${sc.ok} de ${sc.of} intervalos`;
  const p = sc.reps ? ` + ${plural(sc.reps, 'rep', 'reps')}` : '';
  return sc.rounds || !sc.reps ? `${plural(sc.rounds, 'rodada', 'rodadas')}${p}` : plural(sc.reps, 'rep', 'reps');
}

/** Diferença entre dois resultados, sem sinal ("0:42", "2 intervalos", "1 rodada", "3 reps"). */
export function deltaLabel(x, y) {
  if (x.k === 'time') return mmss(Math.abs(x.total - y.total));
  if (x.k === 'emom') return plural(Math.abs(x.ok - y.ok), 'intervalo', 'intervalos');
  return x.rounds !== y.rounds ? plural(Math.abs(x.rounds - y.rounds), 'rodada', 'rodadas') : plural(Math.abs(x.reps - y.reps), 'rep', 'reps');
}

/** Execuções completas com a assinatura `sig` (mais antigas primeiro), a melhor e a última. `before`: só as anteriores a essa data. */
export function board(sessions, sig, { before = Infinity, skipId = null } = {}) {
  const runs = (sessions || []).filter((s) => s.wod?.sig === sig && s.id !== skipId && s.date < before)
    .map((s) => ({ s, sc: scoreOf(s.wod) })).filter((r) => r.sc).sort((a, b) => a.s.date - b.s.date);
  let best = null; let prevBest = null;
  for (const r of runs) { r.rec = !!prevBest && better(r.sc, prevBest.sc) > 0; if (!best || better(r.sc, best.sc) > 0) best = r; prevBest = best; }
  return { runs, best, last: runs.at(-1) || null };
}

/** Como esta sessão se compara com as anteriores do mesmo Wod. */
export function verdict(sess, sessions) {
  const sig = sess.wod?.sig; if (!sig) return null;
  const sc = scoreOf(sess.wod); if (!sc) return { incomplete: true };
  const b = board(sessions, sig, { before: sess.date, skipId: sess.id });
  if (!b.runs.length) return { first: true, sc };
  const vsBest = better(sc, b.best.sc); const vsLast = better(sc, b.last.sc);
  return { sc, record: vsBest > 0, tied: vsBest === 0, vsLast, best: b.best, last: b.last };
}

/**
 * Sessões que bateram o recorde do Wod: Set de objetos de `sessions`, para o XP (xpLedger em js/gamify.js). Cada sessão só é
 * comparada com as ANTERIORES a ela dentro de `sessions` (por isso apagar um treino ou calcular com um prefixo do histórico
 * refaz tudo). A primeira execução de cada Wod, a incompleta e a sem Valendo (sem `sig`) nunca entram.
 */
export function recordSessions(sessions) {
  const out = new Set(); const groups = new Map();
  for (const s of sessions || []) { const sig = s.wod?.sig; if (sig && scoreOf(s.wod)) (groups.get(sig) || groups.set(sig, []).get(sig)).push(s); }
  for (const list of groups.values()) {
    list.sort((a, b) => a.date - b.date);
    let best = null;
    for (const s of list) {
      const sc = scoreOf(s.wod);
      if (best && better(sc, best) > 0) out.add(s);
      if (!best || better(sc, best) > 0) best = sc;
    }
  }
  return out;
}

/** Frase de comparação com a última vez. */
function vsLastText(v) {
  const d = deltaLabel(v.sc, v.last.sc);
  if (v.vsLast === 0) return 'Igual à última vez.';
  if (v.sc.k === 'time') return `${d} ${v.vsLast > 0 ? 'mais rápido' : 'mais lento'} que a última vez.`;
  return `${v.vsLast > 0 ? 'Melhor' : 'Pior'} que a última vez (${v.vsLast > 0 ? '+' : '−'}${d}).`;
}

/** HTML do resultado de uma sessão de Wod: o texto do tempo/placar (classe wodres) e a comparação com as execuções anteriores. */
export function resultHtml(sess, sessions, text) {
  const v = verdict(sess, sessions);
  const head = text ? `<p class="hint wodres"><span class="wodtag">WOD</span> ${text}</p>` : '';
  if (!v) return head;
  if (v.incomplete) return `${head}<p class="hint wodplacar">Placar: só entram execuções feitas até o fim.</p>`;
  const now = scoreLabel(v.sc);
  if (v.first) return `${head}<p class="hint wodplacar">Primeira vez deste Wod: <b>${now}</b> é a marca a bater.</p>`;
  const best = scoreLabel(v.best.sc);
  if (v.record) return `${head}<p class="sug good wodplacar"><b>★ Novo recorde do Wod!</b> ${now}. Antes: ${best} (${fdate(v.best.s.date)}). ${vsLastText(v)}</p>`;
  if (v.tied) return `${head}<p class="hint wodplacar"><b>Igualou o recorde do Wod</b> (${best}). ${vsLastText(v)}</p>`;
  return `${head}<p class="hint wodplacar">${vsLastText(v)} Recorde do Wod: <b>${best}</b> (${fdate(v.best.s.date)}).</p>`;
}

/** Linha curta da rotina (cartão aberto): "Recorde 11:50 · Última 12:30 · 4 vezes", ou ''. */
export function miniText(r, sessions) {
  const b = board(sessions, sigOfRoutine(r));
  if (!b.runs.length) return '';
  return `Recorde ${scoreLabel(b.best.sc)} · Última ${scoreLabel(b.last.sc)} · ${plural(b.runs.length, 'vez', 'vezes')}`;
}

/** Dica antes do Valendo: a marca a bater e a última vez. */
export function hintHtml(a, st) {
  const b = board(st?.sessions, sigOfTraining(a, st?.routines || []));
  if (!b.runs.length) return '';
  return `<small class="muted center wodhint">Marca a bater: <b>${scoreLabel(b.best.sc)}</b> · Última vez: ${scoreLabel(b.last.sc)}</small>`;
}

/** Cartão "Placar do Wod" (editor): recorde, última vez, quantas vezes e as últimas execuções. */
export function cardHtml(r, sessions) {
  const b = board(sessions, sigOfRoutine(r));
  const unit = kindOf(r.wod) === 'time' ? 'Melhor tempo' : kindOf(r.wod) === 'emom' ? 'Mais intervalos' : 'Mais rodadas';
  const body = !b.runs.length
    ? '<p class="hint">Ainda sem registro. Termine este Wod até o fim, tocando em Valendo, para criar o placar.</p>'
    : `<div class="stats"><div class="stat"><b>${scoreLabel(b.best.sc)}</b><small>${unit}</small></div><div class="stat"><b>${scoreLabel(b.last.sc)}</b><small>última vez</small></div><div class="stat"><b>${b.runs.length}</b><small>${b.runs.length === 1 ? 'vez' : 'vezes'}</small></div></div>
      <div class="plist">${b.runs.slice(-8).reverse().map((x) => `<div class="hset wodrun"><span class="pillw">${fdate(x.s.date)}</span><span class="grow">${scoreLabel(x.sc)}</span>${x === b.best ? '<span class="pill good">★ recorde</span>' : ''}</div>`).join('')}</div>`;
  return `<section class="card wodboard"><h3>Placar do Wod</h3>${body}
    <p class="hint">O placar só compara execuções com a mesma configuração: tipo, rodadas, exercícios e reps (a carga pode mudar). Se você mudar isso, o placar recomeça. Só entram as feitas até o fim, com o Valendo.</p></section>`;
}
