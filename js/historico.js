// Importar histórico (pedido do André, 17/11/2026): arquivo ".academinha" do tipo "historico" com treinos já feitos, com data.
// Soma ao histórico existente (nunca apaga nem troca), sem duplicar. Funções puras, sem DOM.
// O conteúdo do arquivo nunca é executado nem copiado direto: cada campo é conferido e o treino é reconstruído.
// XP, nível, conquistas, recordes, fadiga e crescimento do avatar são calculados pelo app a partir dos treinos, como se
// tivessem sido registrados nele.

import * as CD from './cardio.js';

export const KIND = 'historico';
export const MAX_BYTES = 2 * 1024 * 1024;
export const LIMITS = { sessions: 1000, entries: 40, sets: 60, w: 1000, r: 100000, km: 1000, durationSec: 86400, name: 80 };
const DAY = 86400000;

const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const clean = (s, max = LIMITS.name) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');
const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? Math.round(v * 100) / 100 : null);

/** O texto é um arquivo de histórico? (para decidir o caminho antes de abrir como rotina/treino) */
export function isHistory(text) {
  try { const o = JSON.parse(text); return !!o && o.app === 'academinha' && o.kind === KIND; } catch { return false; }
}

/** Data do arquivo: milissegundos ou texto ISO (com ou sem fuso). Entre 2000 e amanhã. */
function dateOf(v, now) {
  const t = typeof v === 'number' ? v : (typeof v === 'string' ? Date.parse(v) : NaN);
  return Number.isFinite(t) && t >= Date.UTC(2000, 0, 1) && t <= now + DAY ? Math.round(t) : null;
}

/** Id estável do treino (o mesmo arquivo importado duas vezes não duplica). */
function idOf(o, date, name, entries) {
  const given = clean(o.id, 40).replace(/[^A-Za-z0-9_.-]/g, '');
  if (given) return `imp-${given}`;
  let h = 5381; const s = `${date}|${name}|${entries.map((e) => `${e.ex}:${e.sets.length}`).join(',')}`;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return `imp-${date.toString(36)}-${h.toString(36)}`;
}

function resolveEx(raw, byId, byName) {
  if (typeof raw.ex === 'string' && byId[raw.ex]) return raw.ex;
  const names = [raw.nome, raw.name, raw.ex].filter((x) => typeof x === 'string');
  for (const n of names) { const hit = byName.get(norm(n)); if (hit) return hit; }
  return null;
}

function buildSet(s, ex) {
  if (!s || typeof s !== 'object') return null;
  const r = num(s.r, 0, LIMITS.r); const w = num(s.w ?? 0, 0, LIMITS.w); const km = s.km == null ? 0 : num(s.km, 0, LIMITS.km);
  if (r === null || w === null || km === null || (r <= 0 && km <= 0)) return null;
  const o = { w, r: Math.round(r), done: true };
  if (km > 0) o.km = km;
  if (s.warm === true) o.warm = true;
  if (s.side === 'D' || s.side === 'E') o.side = s.side;
  if (s.dup === true) o.dup = true;
  const gs = s.goalSec == null ? null : num(s.goalSec, 60, 36000); if (gs) o.goalSec = Math.round(gs);
  const gk = s.goalKm == null ? null : num(s.goalKm, 0.1, 500); if (gk) o.goalKm = gk;
  const lb = clean(s.label, 30); if (lb) o.label = lb;
  const rpe = num(s.rpe, 1, 10); if (rpe !== null && s.rpe !== '') o.rpe = rpe;
  if (ex.time && o.r <= 0 && !(km > 0)) return null;
  return o;
}

/**
 * Lê e confere o arquivo. Devolve { ok, sessions, skipped, dropped } ou { ok: false, error }.
 * `sessions` já no formato do app; `skipped` = nomes de exercícios que não existem no catálogo (ficam de fora);
 * `dropped` = treinos descartados por estarem vazios ou com data inválida.
 */
/** Dados de Cardio da sessão: só os blocos de tempo ou distância entram (blocos por repetições, como a corda, não têm segundos). */
function cardioWod(entries, byId) {
  const t = CD.sessionTime({ entries });
  const blocks = t.blocks.filter((b) => byId[b.ex]?.time || b.dist > 0);
  return { rounds: 1, rest: 0, kind: 'cardio', blocks, total: blocks.reduce((n, b) => n + b.sec, 0) };
}

export function parseHistory(text, byId = {}, exercises = Object.values(byId), now = Date.now()) {
  if (typeof text !== 'string' || text.length > MAX_BYTES) return { ok: false, error: 'O arquivo é grande demais.' };
  let o; try { o = JSON.parse(text); } catch { return { ok: false, error: 'Não consegui ler o arquivo.' }; }
  if (!o || o.app !== 'academinha' || o.kind !== KIND || !Array.isArray(o.sessions)) return { ok: false, error: 'Este arquivo não é um histórico do Ascent Fitness.' };
  const byName = new Map();
  for (const e of exercises) { for (const n of [e.nome, e.en]) if (n && !byName.has(norm(n))) byName.set(norm(n), e.id); }
  const sessions = []; const skipped = new Set(); let dropped = 0; const seen = new Set();
  for (const raw of o.sessions.slice(0, LIMITS.sessions)) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.entries)) { dropped++; continue; }
    const date = dateOf(raw.date, now); if (date === null) { dropped++; continue; }
    const name = clean(raw.name) || 'Treino';
    const entries = [];
    for (const en of raw.entries.slice(0, LIMITS.entries)) {
      if (!en || typeof en !== 'object' || !Array.isArray(en.sets)) continue;
      const ex = resolveEx(en, byId, byName);
      if (!ex) { const n = clean(en.nome || en.name || en.ex); if (n) skipped.add(n); continue; }
      const sets = en.sets.slice(0, LIMITS.sets).map((s) => buildSet(s, byId[ex])).filter(Boolean);
      if (!sets.length) continue;
      const work = sets.filter((s) => !s.warm).map((s) => s.r);
      entries.push({ ex, min: work.length ? Math.min(...work) : sets[0].r, max: work.length ? Math.max(...work) : sets[0].r, sets });
    }
    if (!entries.length) { dropped++; continue; }
    const id = idOf(raw, date, name, entries);
    if (seen.has(id)) { dropped++; continue; }
    seen.add(id);
    const dur = raw.durationSec == null ? 0 : num(raw.durationSec, 0, LIMITS.durationSec);
    const cardio = raw.wod && typeof raw.wod === 'object' && raw.wod.kind === 'cardio'; // treino do tipo Cardio (cartão vermelho, placar do cardio)
    sessions.push({ id, date, name, routineId: null, durationSec: Math.round(dur || 0), entries, ...(cardio ? { wod: cardioWod(entries, byId) } : {}), imp: true });
  }
  if (!sessions.length) return { ok: false, error: 'Nenhum treino válido no arquivo.', skipped: [...skipped] };
  sessions.sort((a, b) => a.date - b.date);
  return { ok: true, sessions, skipped: [...skipped], dropped };
}

/** Resumo para a prévia: quantos treinos, de quando a quando, séries e exercícios mais frequentes. */
export function summary(sessions, byId = {}) {
  const sets = sessions.reduce((n, s) => n + s.entries.reduce((m, e) => m + e.sets.filter((x) => !x.warm).length, 0), 0);
  const count = new Map();
  for (const s of sessions) for (const e of s.entries) count.set(e.ex, (count.get(e.ex) || 0) + 1);
  const top = [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([ex, n]) => ({ ex, nome: byId[ex]?.nome || ex, n }));
  return { count: sessions.length, from: sessions[0]?.date, to: sessions[sessions.length - 1]?.date, sets, exercises: count.size, top };
}

/**
 * Soma ao histórico: ignora treinos que já existem (no histórico ou na lixeira) e mantém tudo em ordem de data.
 * Devolve { sessions, added, duplicates } sem alterar a lista recebida.
 */
export function merge(existing, incoming, trash = []) {
  const have = new Set([...existing, ...trash].map((s) => s.id));
  const added = incoming.filter((s) => !have.has(s.id));
  const sessions = [...existing, ...added].map((s, i) => [s, i]).sort((a, b) => a[0].date - b[0].date || a[1] - b[1]).map((x) => x[0]);
  return { sessions, added, duplicates: incoming.length - added.length };
}

/**
 * Rotina a que um treino pertence, para contar como "rotina feita" (agenda da semana, datas de uso, próxima rotina).
 * 1) mesmo nome (sem acento, caixa nem espaços repetidos); com mais de uma rotina de mesmo nome, a de mesmos exercícios;
 * 2) sem nome igual, a rotina que tem exatamente os mesmos exercícios (2 ou mais), se for uma só. Na dúvida, null: não chuta.
 */
export function matchRoutine(sess, routines = []) {
  const exs = new Set((sess.entries || []).map((e) => e.ex));
  const sameEx = (r) => { const re = new Set((r.items || []).map((i) => i.ex)); return re.size === exs.size && [...exs].every((x) => re.has(x)); };
  const n = norm(sess.name || '');
  const byName = n ? routines.filter((r) => norm(r.name || '') === n) : [];
  if (byName.length === 1) return byName[0].id;
  if (byName.length > 1) { const m = byName.filter(sameEx); return m.length === 1 ? m[0].id : null; }
  if (exs.size >= 2) { const m = routines.filter(sameEx); if (m.length === 1) return m[0].id; }
  return null;
}

/** Liga à rotina certa os treinos importados que ainda não têm rotina. Altera os treinos recebidos; devolve quantos ligou. */
export function linkRoutines(sessions, routines) {
  let n = 0;
  for (const s of sessions) {
    if (!s.imp || s.routineId) continue;
    const id = matchRoutine(s, routines); if (id) { s.routineId = id; n++; }
  }
  return n;
}
