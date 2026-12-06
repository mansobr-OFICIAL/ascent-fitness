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
import * as WR from './wodreps.js';
import * as CL from './classicos.js';
import { concluido } from './series.js';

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
export function signature(wod, list, cl = '') {
  const k = kindOf(wod);
  const cfg = k === 'amrap' ? `d${wod.duration}` : k === 'emom' ? `i${wod.interval}.${wod.style}.r${wod.rounds}` : `r${wod.rounds}.d${wod.rest}`;
  return hash(`${k}|${cfg}|${list.map((x) => `${x.ex}:${x.reps}`).join(',')}${cl ? `|cl:${cl}` : ''}`);
}
/** Versão do Wod clássico da rotina ('fran.rx'), ou '' se não tem (só confere o formato, não o catálogo). */
export const clOf = (r) => { const c = r?.classico; return typeof c?.id === 'string' && /^[a-z0-9-]{1,24}$/.test(c.id) && (c.nivel === 'ini' || c.nivel === 'rx') ? `${c.id}.${c.nivel}` : ''; };
/** Só no clássico: corrida e remo com distância assinam pela distância ('km0.4'), não pelos segundos estimados. */
const kmTok = (ex, km) => (BY_ID[ex]?.km && +km > 0 ? `km${+km}` : '');
/** Por tempo: as reps de cada rodada entram (21-15-9) só quando variam; o resto segue o número simples de sempre. */
export const sigOfRoutine = (r) => { const cl = clOf(r); return signature(r.wod, r.items.filter((i) => BY_ID[i.ex]).map((i) => ({
  ex: i.ex, reps: (cl && kmTok(i.ex, i.plan?.[0]?.km)) || (kindOf(r.wod) === 'time' && WR.varia(i, r.wod.rounds) ? WR.lista(i, r.wod.rounds).join('-') : +i.min || 10) })), cl); };
export const sigOfActive = (a) => { const cl = typeof a.wod.cl === 'string' ? a.wod.cl : ''; return signature(a.wod, a.entries.map((e) => {
  const rs = kindOf(a.wod) === 'time' ? (e.sets || []).slice(0, a.wod.rounds).map((s) => +s.r || 10) : [];
  return { ex: e.ex, reps: (cl && kmTok(e.ex, e.sets?.[0]?.km)) || (rs.some((r) => r !== rs[0]) ? rs.join('-') : +e.sets?.[0]?.r || 10) };
}), cl); };
/** Assinatura de um treino em andamento: da rotina de origem (se ainda existe, ignora mudanças de reps no meio do treino) ou dos exercícios dele. */
export function sigOfTraining(a, routines = []) {
  const r = routines.find((x) => x.id === a.routineId && x.wod);
  return r && kindOf(r.wod) === kindOf(a.wod) ? sigOfRoutine(r) : sigOfActive(a);
}

/** Assinatura da versão do catálogo `{ id, nivel }` (exercícios, reps, rodadas e descanso; a carga não entra). */
const sigDoCatalogo = (k) => sigOfRoutine(CL.rotinaDe(k.id, k.nivel, 'M'));
/** A rotina é um clássico conhecido do catálogo, sem mudança na configuração (a carga pode mudar)? */
export const fiel = (r) => { const k = CL.deChave(clOf(r)); return !!k && !!r.wod && sigOfRoutine(r) === sigDoCatalogo(k); };
/** Clássico Por tempo fiel ao catálogo: o limite de cima da meta em segundos, ou null sem meta. Qualquer outra rotina: undefined. */
export const metaMax = (r) => { if (!fiel(r)) return undefined; const k = CL.deChave(clOf(r)); return CL.acha(k.id).tipo !== 'time' ? undefined : CL.versao(k.id, k.nivel).meta?.max ?? null; };
/** A sessão é de um clássico conhecido, feito na configuração do catálogo? */
export const fielSess = (sess) => { const k = CL.deChave(sess?.wod?.cl); return !!k && sess.wod.sig === sigDoCatalogo(k); };

/** Reps do catálogo na série `j` de uma linha: lista (21-15-9, a última se repete) ou número. */
const repsCat = (c, j) => (Array.isArray(c.reps) ? c.reps[Math.min(j, c.reps.length - 1)] : c.reps);
/** Séries feitas de uma linha da sessão, na ordem (a não feita e o aquecimento não entram; a posição em cada uma é a rodada). */
const feitas = (e) => e.sets.filter((x) => x?.done && !x.warm);
/** Carga ou distância digitada, como número: aceita vírgula ('42,5' = 42,5); vazio ou texto que não é número dá NaN (não confirma). */
const numDe = (v) => { const t = String(v ?? '').trim().replace(',', '.'); return t === '' ? NaN : Number(t); };
/** A série feita `x` (índice `j`) cumpre a linha `c` do catálogo? Distância pelo km; exercício por tempo sem km, nada a conferir; o resto pelas reps; e salto duplo onde o catálogo pede. */
const cumpre = (c, x, j) => (c.km ? numDe(x.km) >= c.km - 1e-9 : BY_ID[c.ex]?.time ? true : +x.r >= repsCat(c, j)) && (!c.dup || x.dup === true);
/**
 * Feita como manda o catálogo (a versão `v`): as mesmas linhas, com os mesmos exercícios na ordem, cada série feita cumpre a linha
 * e, no Por tempo, cada linha tem ao menos as rodadas da versão (rodada que faltou não passa).
 */
const comoManda = (sess, k, v) => sess.entries.length === v.ex.length && v.ex.every((c, i) => {
  const fs = feitas(sess.entries[i]);
  return sess.entries[i].ex === c.ex && (CL.acha(k.id).tipo !== 'time' || fs.length >= v.rounds) && fs.every((x, j) => cumpre(c, x, j));
});
/** Carga do Rx: no Rx, cada série feita de linha com carga no catálogo tem ao menos a carga do sexo do perfil ('F' = feminina; o resto, masculina). No Scale, livre. */
const cargaRx = (sess, k, v, sexo) => k.nivel !== 'rx'
  || v.ex.every((c, i) => !c.kg || feitas(sess.entries[i]).every((x) => numDe(x.w) >= c.kg[sexo === 'F' ? 1 : 0] - 1e-9));

/**
 * Carimbos do fim de um clássico (desenho de 04/12/2026), calculados uma vez em doFinish: `meta: 1` (dentro da meta oficial,
 * com a carga do Rx no Rx) e `via` (1 = Bronze, concluída como manda o catálogo; 2 = Prata, no Rx com a carga do Rx; 3 = Ouro,
 * além disso dentro da meta ou, sem meta oficial, com recorde do Wod). No EMOM, Prata, Ouro e meta pedem também todos os
 * intervalos cumpridos (o Bronze fica com o "concluído" de sempre); sem meta oficial, o EMOM inteiro já é o máximo, então o
 * Ouro vem da 2ª execução inteira em diante (só as anteriores com todos os intervalos contam; empatar no máximo vale). `sessions`: as já salvas, sem `sess` (null e as de depois não entram).
 * `{}` na dúvida; nunca muda `sess` nem `sessions`.
 */
export function carimbos(sess, sessions, sexo) {
  const w = sess?.wod; const k = CL.deChave(w?.cl);
  if (w?.xp !== 2 || !k || !Array.isArray(sess.entries) || !sess.entries.every((e) => Array.isArray(e?.sets))) return {};
  if (!concluido(sess) || !fielSess(sess)) return {};
  const v = CL.versao(k.id, k.nivel);
  if (!comoManda(sess, k, v)) return {};
  const emom = kindOf(w) === 'emom';
  const pleno = (!emom || w.ok === w.intervals) && cargaRx(sess, k, v, sexo); /* vale para Prata, Ouro e meta */
  const dentro = CL.bate(k.id, k.nivel, scoreOf(w));
  const antes = Array.isArray(sessions) ? sessions.filter((s) => s && typeof s === 'object') : [];
  const ouro = () => (v.meta ? dentro : emom ? board(antes, w.sig, { before: sess.date, skipId: sess.id }).runs.some((r) => r.sc.ok === r.sc.of)
    : verdict(sess, antes)?.record === true);
  const via = k.nivel === 'rx' && pleno ? (ouro() ? 3 : 2) : 1;
  return dentro && pleno ? { meta: 1, via } : { via };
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
  const k = CL.deChave(sess?.wod?.cl);
  if (!k) return compareHtml(sess, sessions, text);
  const nome = CL.nome(k.id, k.nivel);
  const meta = fielSess(sess) && CL.bate(k.id, k.nivel, scoreOf(sess.wod)) ? `<p class="sug good wodmeta">Dentro da meta ${CL.NIVEIS[k.nivel]}</p>` : '';
  const comNome = fielSess(sess) && sess.name !== nome; // o título do card já é o nome, ou a versão foi alterada: linha de Wod comum
  return `${compareHtml(sess, sessions, !comNome ? text : text ? `${nome} · ${text}` : nome)}${meta}`;
}
function compareHtml(sess, sessions, text) {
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
  const routines = st?.routines || [];
  const b = board(st?.sessions, sigOfTraining(a, routines));
  const meta = metaDe(routines.find((x) => x.id === a.routineId && x.wod));
  const linha = meta ? `<small class="muted center wodmeta">${meta}</small>` : '';
  if (!b.runs.length) return linha;
  return `${linha}<small class="muted center wodhint">Marca a bater: <b>${scoreLabel(b.best.sc)}</b> · Última vez: ${scoreLabel(b.last.sc)}</small>`;
}
/** 'Meta Rx: ...' da rotina fiel a um clássico com meta, ou ''. */
function metaDe(r) {
  if (!r || !fiel(r)) return '';
  const k = CL.deChave(clOf(r)); return CL.metaTxt(k.id, k.nivel);
}

/** Cartão "Placar do Wod" (editor): recorde, última vez, quantas vezes e as últimas execuções. */
export function cardHtml(r, sessions) {
  const b = board(sessions, sigOfRoutine(r));
  const unit = kindOf(r.wod) === 'time' ? 'Melhor tempo' : kindOf(r.wod) === 'emom' ? 'Mais intervalos' : 'Mais rodadas';
  const body = !b.runs.length
    ? '<p class="hint">Ainda sem registro. Termine este Wod até o fim, tocando em Valendo, para criar o placar.</p>'
    : `<div class="stats"><div class="stat"><b>${scoreLabel(b.best.sc)}</b><small>${unit}</small></div><div class="stat"><b>${scoreLabel(b.last.sc)}</b><small>última vez</small></div><div class="stat"><b>${b.runs.length}</b><small>${b.runs.length === 1 ? 'vez' : 'vezes'}</small></div></div>
      <div class="plist">${b.runs.slice(-8).reverse().map((x) => `<div class="hset wodrun"><span class="pillw">${fdate(x.s.date)}</span><span class="grow">${scoreLabel(x.sc)}</span>${x === b.best ? '<span class="pill good">★ recorde</span>' : ''}</div>`).join('')}</div>`;
  const meta = !CL.deChave(clOf(r)) ? '' : fiel(r) ? metaDe(r) : 'Versão alterada';
  return `<section class="card wodboard"><h3>Placar do Wod</h3>${meta ? `<p class="hint wodmeta">${meta}</p>` : ''}${body}
    <p class="hint">O placar só compara execuções com a mesma configuração: tipo, rodadas, exercícios e reps (a carga pode mudar). Se você mudar isso, o placar recomeça. Só entram as feitas até o fim, com o Valendo.</p></section>`;
}
