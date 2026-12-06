// Arquivo ".academinha": treino ou rotina para outra pessoa que usa o app (funções puras, sem DOM).
// Leva exercícios e séries (carga, repetições, aquecimento, técnica e mini-séries). Não leva datas, RPE,
// anotações nem a posição do pino (depende da máquina de cada academia).
// Ao importar, tudo é conferido e reconstruído campo a campo: o conteúdo do arquivo nunca é executado nem
// copiado direto para o estado do app.

export const FILE_APP = 'academinha';
export const FILE_V = 1;
export const EXT = '.academinha';
export const MIME = 'application/json';
export const MAX_BYTES = 256 * 1024;
export const LIMITS = { items: 60, sets: 20, mini: 6, w: 1000, r: 3600, name: 80 };
export const TECHS = ['rp', 'ds'];

const KINDS = ['rotina', 'treino'];
const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);
const real = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? Math.round(v * 100) / 100 : null);
/** Texto de uma linha, sem caracteres de controle, com tamanho máximo. */
export const cleanName = (s, max = LIMITS.name) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : ''); // \s também troca U+2028/U+2029

/** Série do arquivo a partir de uma série do app (treino feito ou plano da rotina). */
function outSet(s) {
  const o = { w: +s.w > 0 ? Math.round(+s.w * 100) / 100 : 0, r: Math.max(0, Math.round(+s.r || 0)) };
  if (+s.km > 0) o.km = Math.round(+s.km * 100) / 100;
  if (s.warm) o.warm = true;
  if (s.side === 'D' || s.side === 'E') o.side = s.side;
  if (s.dup) o.dup = true; // corda: salto duplo
  if (TECHS.includes(s.tech)) {
    o.tech = s.tech;
    const x = (s.x || []).filter((m) => +m.r > 0).map((m) => ({ w: +m.w > 0 ? Math.round(+m.w * 100) / 100 : 0, r: Math.round(+m.r) }));
    if (x.length) o.x = x;
  }
  return o;
}

/** Versão do Wod clássico ({ id, nivel }) se tiver o formato esperado; senão null. Mesma regra de PL.clOf em js/placar.js (este arquivo fica puro, sem importar). */
const classicoOk = (c) => (c && typeof c === 'object' && !Array.isArray(c) && typeof c.id === 'string' && /^[a-z0-9-]{1,24}$/.test(c.id) && (c.nivel === 'ini' || c.nivel === 'rx') ? { id: c.id, nivel: c.nivel } : null);

const exName = (byId, id) => byId[id]?.nome || id;

/** Rotina → arquivo. Itens sem plano por série levam só séries e faixa de repetições. */
export function routineFile(r, byId = {}) {
  const classico = r.wod ? classicoOk(r.classico) : null;
  return {
    app: FILE_APP, v: FILE_V, kind: 'rotina', name: cleanName(r.name) || 'Rotina',
    ...(classico ? { classico } : {}),
    ...(r.wod ? { wod: { rounds: r.wod.rounds, rest: r.wod.rest, ...(r.wod.kind === 'emom' ? { kind: 'emom', interval: r.wod.interval, style: r.wod.style } : r.wod.kind === 'amrap' ? { kind: 'amrap', duration: r.wod.duration } : r.wod.kind === 'cardio' ? { kind: 'cardio' } : r.wod.limit > 0 ? { limit: r.wod.limit } : {}) } } : {}),
    items: (r.items || []).filter((it) => byId[it.ex]).map((it) => ({
      ex: it.ex, nome: exName(byId, it.ex), sets: it.sets, min: it.min, max: it.max,
      ...(it.time || byId[it.ex]?.time ? { time: true } : {}),
      ...(r.wod?.kind === 'cardio' ? { goal: it.goal, ...(it.t > 0 ? { t: it.t } : {}), ...(it.km > 0 ? { km: it.km } : {}), ...(typeof it.label === 'string' && it.label ? { label: cleanName(it.label, 30) } : {}) } : {}),
      ...(it.plan?.length ? { plan: it.plan.slice(0, it.sets).map(outSet) } : {}),
    })),
  };
}

/** Treino feito → arquivo: cada série como foi feita (só as concluídas). */
export function sessionFile(sess, byId = {}) {
  const items = [];
  for (const en of sess.entries || []) {
    if (!byId[en.ex]) continue;
    const sets = (en.sets || []).filter((s) => s.done !== false && +s.r > 0);
    if (!sets.length) continue;
    const work = sets.filter((s) => !s.warm).map((s) => Math.round(+s.r));
    const lo = work.length ? Math.min(...work) : Math.round(+sets[0].r);
    const hi = work.length ? Math.max(...work) : lo;
    items.push({
      ex: en.ex, nome: exName(byId, en.ex), sets: sets.length,
      min: en.min > 0 ? Math.min(en.min, lo) : lo, max: en.max > 0 ? Math.max(en.max, hi) : hi,
      ...(byId[en.ex]?.time ? { time: true } : {}), plan: sets.map(outSet),
    });
  }
  return { app: FILE_APP, v: FILE_V, kind: 'treino', name: cleanName(sess.name) || 'Treino', items };
}

/** Nome do arquivo para salvar ou enviar: "pernas-gluteos.academinha". */
export function fileName(name) {
  const slug = norm(name || 'treino').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  return `${slug || 'treino'}${EXT}`;
}

export const toText = (file) => JSON.stringify(file, null, 1);

function inSet(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
  const r = int(s.r, 1, LIMITS.r); const w = s.w == null ? 0 : real(s.w, 0, LIMITS.w);
  if (r == null || w == null) return null;
  const o = { w, r };
  const km = s.km == null ? null : real(s.km, 0, 1000); if (km > 0) o.km = km;
  if (s.warm === true) o.warm = true;
  if (s.side === 'D' || s.side === 'E') o.side = s.side;
  if (s.dup === true) o.dup = true;
  if (TECHS.includes(s.tech)) {
    o.tech = s.tech;
    if (Array.isArray(s.x)) {
      const x = s.x.slice(0, LIMITS.mini).map((m) => inSet(m)).filter(Boolean).map((m) => ({ w: m.w, r: m.r }));
      if (x.length) o.x = x;
    }
  }
  return o;
}

/** Procura o exercício pelo id; se não existir, pelo nome (arquivo de uma versão com outros ids). */
function findEx(it, byId, byName) {
  if (typeof it.ex === 'string' && Object.prototype.hasOwnProperty.call(byId, it.ex)) return it.ex;
  const n = typeof it.nome === 'string' ? norm(it.nome) : '';
  return (n && byName.get(n)) || null;
}

/**
 * Texto do arquivo → { ok: true, kind, name, items, skipped } ou { ok: false, error }.
 * `skipped` lista os nomes dos exercícios que este app não conhece (ficam de fora, com aviso).
 */
export function parseFile(text, byId = {}) {
  if (typeof text !== 'string' || !text.trim()) return { ok: false, error: 'O arquivo está vazio.' };
  if (text.length > MAX_BYTES) return { ok: false, error: 'O arquivo é grande demais para um treino.' };
  let o;
  try { o = JSON.parse(text); } catch { return { ok: false, error: 'Este arquivo não é um treino do Ascent Fitness.' }; }
  if (!o || typeof o !== 'object' || Array.isArray(o) || o.app !== FILE_APP) return { ok: false, error: 'Este arquivo não é um treino do Ascent Fitness.' };
  if (!Number.isInteger(o.v) || o.v < 1) return { ok: false, error: 'Arquivo do Ascent Fitness com formato desconhecido.' };
  if (o.v > FILE_V) return { ok: false, error: 'Este arquivo veio de uma versão mais nova do Ascent Fitness. Atualize o app para abrir.' };
  if (!KINDS.includes(o.kind)) return { ok: false, error: 'Arquivo do Ascent Fitness com formato desconhecido.' };
  if (!Array.isArray(o.items) || !o.items.length) return { ok: false, error: 'O arquivo não tem exercícios.' };
  const byName = new Map(Object.values(byId).filter((e) => e?.nome).map((e) => [norm(e.nome), e.id]));
  const items = []; const skipped = [];
  for (const it of o.items.slice(0, LIMITS.items)) {
    if (!it || typeof it !== 'object' || Array.isArray(it)) continue;
    const ex = findEx(it, byId, byName);
    if (!ex) { skipped.push(cleanName(it.nome, 60) || cleanName(it.ex, 60) || 'exercício sem nome'); continue; }
    const plan = Array.isArray(it.plan) ? it.plan.slice(0, LIMITS.sets).map(inSet).filter(Boolean) : [];
    let sets = int(it.sets, 1, LIMITS.sets) ?? (plan.length || 3);
    if (plan.length) sets = plan.length;
    const reps = plan.filter((s) => !s.warm).map((s) => s.r);
    let min = int(it.min, 1, LIMITS.r) ?? (reps.length ? Math.min(...reps) : 8);
    let max = int(it.max, 1, LIMITS.r) ?? (reps.length ? Math.max(...reps) : Math.max(min, 12));
    if (max < min) [min, max] = [max, min];
    const label = typeof it.label === 'string' ? cleanName(it.label, 30) : '';
    const goal = ['time', 'km', 'free'].includes(it.goal) ? it.goal : null; const gt = int(it.t, 60, 36000); const gk = Number.isFinite(+it.km) && +it.km >= 0.1 && +it.km <= 500 ? Math.round(+it.km * 10) / 10 : null;
    items.push({ ex, sets, min, max, ...(it.time === true || byId[ex]?.time ? { time: true } : {}), ...(goal ? { goal } : {}), ...(label ? { label } : {}), ...(gt != null ? { t: gt } : {}), ...(gk != null ? { km: gk } : {}), ...(plan.length ? { plan } : {}) });
  }
  if (!items.length) return { ok: false, error: 'Nenhum exercício do arquivo existe neste app.', skipped };
  const ow = o.kind === 'rotina' && o.wod && typeof o.wod === 'object' ? o.wod : null;
  const emom = !!ow && ow.kind === 'emom' && int(ow.interval, 10, 900) != null && (ow.style === 'all' || ow.style === 'alt') && int(ow.rounds, 1, 60) != null; // EMOM: até 60 intervalos
  const cardio = !!ow && ow.kind === 'cardio';
  const amrap = !!ow && ow.kind === 'amrap' && int(ow.duration, 60, 5400) != null; // AMRAP: de 1 a 90 min, sempre com 1 série por exercício
  const wod = cardio ? { rounds: 1, rest: 0, kind: 'cardio' }
    : amrap ? { rounds: 1, rest: 0, kind: 'amrap', duration: ow.duration }
    : emom ? { rounds: ow.rounds, rest: 0, kind: 'emom', interval: ow.interval, style: ow.style }
    : ow && int(ow.rounds, 1, 30) != null && int(ow.rest, 0, 900) != null ? { rounds: ow.rounds, rest: ow.rest, ...(int(ow.limit, 1, 3600) != null ? { limit: ow.limit } : {}) } : null;
  const classico = wod ? classicoOk(o.classico) : null;
  return { ok: true, kind: o.kind, ...(wod ? { wod } : {}), ...(classico ? { classico } : {}), name: cleanName(o.name) || (o.kind === 'treino' ? 'Treino recebido' : 'Rotina recebida'), items, skipped };
}

/** Nome sem repetir os que já existem: "Pernas", "Pernas (2)", "Pernas (3)"... */
export function uniqueName(name, taken = []) {
  const used = new Set(taken.map((n) => norm(n)));
  if (!used.has(norm(name))) return name;
  const base = name.replace(/\s*\(\d+\)$/, '');
  for (let i = 2; ; i++) { const n = `${base} (${i})`; if (!used.has(norm(n))) return n; }
}

/** Arquivo conferido → rotina nova do app (editável). Os itens são cópias. */
export function toRoutine(parsed, routines = [], id) {
  return {
    id, name: uniqueName(parsed.name, routines.map((r) => r.name)), src: 'arquivo', ...(parsed.wod ? { wod: { ...parsed.wod } } : {}), ...(parsed.classico ? { classico: { ...parsed.classico } } : {}),
    items: parsed.items.map((raw) => { const { goal, t, km, label, ...it } = raw; const cardio = parsed.wod?.kind === 'cardio'; return ({ ...it, ...(cardio && goal ? { goal } : {}), ...(cardio && label ? { label } : {}), ...(cardio && t ? { t } : {}), ...(cardio && km ? { km } : {}), ...(parsed.wod ? { sets: parsed.wod.rounds, ...(it.plan?.length ? { plan: it.plan.slice(0, 1) } : {}) } : {}), ...(it.plan ? { plan: it.plan.map((s) => ({ ...s, ...(s.x ? { x: s.x.map((m) => ({ ...m })) } : {}) })) } : {}) }); }),
  };
}
