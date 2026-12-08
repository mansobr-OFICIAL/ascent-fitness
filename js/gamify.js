// Gamificação (funções puras, sem DOM): XP, nível, metas semanais e conquistas calculados do histórico.
// Nada é guardado à parte: tudo é derivado de `sessions`, então importar/apagar treinos recalcula sozinho.
import { sessionWorkCount, treinoCount, treinoSplit, linhaCount, fmtSets, concluido, WOD_REPS, CARDIO_MIN_PER_SET, CARDIO_CAP } from './series.js';
import { marcasTxt } from './vias.js';

const DAY = 86400000;
/** Segunda-feira 0h da semana de `t` (hora local). */
export const weekStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };

const workSets = (sess) => sess.entries.flatMap((e) => e.sets.filter((s) => s.done && !s.warm)); // linhas (volume e recordes)
// workN: contagem para presença, meta semanal e treinos contados (o Wod clássico carimbado concluído vale no mínimo 3); o XP de séries vem de treinoSplit
// o par D+E conta 1; cardio por tempo, 1 a cada 5 min (js/series.js)
const workN = treinoCount;
export const sessionKg = (sess) => workSets(sess).reduce((n, s) => n + (+s.w || 0) * (+s.r || 0) + (s.x || []).reduce((m, x) => m + (+x.w || 0) * (+x.r || 0), 0), 0);
export const sessionPRs = (sess) => workSets(sess).filter((s) => s.pr).length;

// Regras do XP, revisão da fase 3 (escolhas de design, não ciência). Usadas no cálculo e na tela que explica o XP.
// Objetivos: treino longo não vale o dobro de um curto e intenso; peso do corpo e tempo também batem recorde; treino de
// 1 série não ganha presença; bater a meta da semana vale XP. Simulação em docs/fase3-desafios-xp.md.
export const XP_RULES = {
  presence: 60, minSets: 3, // presença só com 3 ou mais séries de trabalho
  setA: 10, capA: 12, // séries 1 a 12: 10 XP cada
  setB: 4, capB: 30, // séries 13 a 30: 4 XP cada
  setC: 1, // acima da 30ª: 1 XP cada (decisão do André em 21/11/2026: "tem que ter algum benefício constante"; antes valia 0)
  perRecord: 30, recordCap: 4, // por exercício com recorde (não por série), até 4 por treino
  perWodRecord: 30, // recorde do Wod (melhor tempo, mais intervalos ou mais rodadas): no máximo 1 por treino, fora do limite de 4 acima
  goalPer: 25, // meta da semana batida: 25 × a meta, uma vez por semana
  // Meta superada em exercício de tempo ou distância (aprovado pelo André em 14/11/2026): +5, +10 ou +15 por exercício,
  // pela porcentagem além da referência; até 3 exercícios por treino. Melhorar o tempo é mais difícil que aguentar mais,
  // por isso a velocidade tem faixas menores.
  metaTiers: { aguentar: [0.05, 0.15, 0.30], distancia: [0.05, 0.15, 0.30], velocidade: [0.02, 0.05, 0.10] },
  metaXP: [5, 10, 15], metaCap: 3,
  // Recompensa do Wod (desenho de 04/12/2026), só em sessão com `wod.xp === 2`: séries pelo esforço (cada 15 repetições
  // valem 1), Wod concluído com o Valendo (1 por dia), clássico dentro da meta oficial e cada marca nova nas Vias clássicas.
  wodReps: WOD_REPS, wodDone: 40, wodMeta: 30, viaMarca: 50,
};

/* ---------- objetivo dos exercícios de tempo e distância (14/11/2026) ---------- */

export const OBJETIVOS = { aguentar: 'Aguentar mais', distancia: 'Mais distância', velocidade: 'Mais rápido' };
/**
 * Objetivo de um exercício feito (`en` = entrada do treino ou item da rotina): 'aguentar' (mais segundos), 'distancia'
 * (mais km) ou 'velocidade' (menos tempo por km); null se o exercício não é de tempo. Escolhido na rotina (`obj`); no
 * Cardio vem da meta do bloco (goalKm = velocidade; goalSec = distância, ou aguentar sem km); sem escolha, o padrão do
 * exercício (com km = distância; sem km = aguentar). Distância e velocidade só valem em exercício com km.
 */
export function objOf(en, ex) {
  if (!ex?.time) return null;
  const ok = (o) => o === 'aguentar' || (ex.km && (o === 'distancia' || o === 'velocidade'));
  if (ok(en?.obj)) return en.obj;
  const s0 = (Array.isArray(en?.sets) ? en.sets : []).find((x) => !x.warm) || {}; // no item da rotina, `sets` é o número de séries
  if (+s0.goalKm > 0 && ex.km) return 'velocidade';
  if (+s0.goalSec > 0) return ex.km ? 'distancia' : 'aguentar';
  return ex.km ? 'distancia' : 'aguentar';
}
const paceOf = (x) => (+x.km > 0 && +x.r > 0 ? +x.r / +x.km : 0); // segundos por km
const bucketOf = (km) => Math.max(1, Math.round(+km || 0)); // ritmo só se compara com distâncias parecidas (de km em km)
/** Valor de uma série pelo objetivo (maior é melhor; na velocidade, o ritmo vira negativo). */
function measureOf(x, obj) {
  if (obj === 'distancia') return +x.km > 0 ? +x.km : null;
  if (obj === 'velocidade') return paceOf(x) ? -paceOf(x) : null;
  return +x.r > 0 ? +x.r : null;
}
/** Melhor série do exercício pelo objetivo: { v, km, sec } (v = segundos, km ou -ritmo). */
function bestOf(sets, obj) {
  let b = null;
  for (const x of sets || []) {
    if (!x || x.warm || !x.done) continue;
    const v = measureOf(x, obj); if (v == null) continue;
    if (!b || v > b.v) b = { v, km: +x.km || 0, sec: +x.r || 0 };
  }
  return b;
}
/** Meta do exercício (da rotina ou do bloco de Cardio), no mesmo valor de measureOf; null sem meta. */
function metaOf(en, obj) {
  const s0 = (Array.isArray(en?.sets) ? en.sets : []).find((x) => !x.warm) || {};
  const sec = +(s0.goalSec ?? s0.metaSec) || 0; const km = +(s0.goalKm ?? s0.metaKm) || 0;
  if (obj === 'aguentar') return sec > 0 ? { v: sec, km: 0 } : null;
  if (obj === 'distancia') return km > 0 ? { v: km, km } : null;
  return sec > 0 && km > 0 ? { v: -sec / km, km } : null; // velocidade: só com meta de tempo E de distância
}

/**
 * Bônus de meta superada em cada treino, refazendo o histórico em ordem: Map(sessão → [{ ex, obj, pct, xp }]).
 * Referência = a mais difícil entre a meta e a última vez do mesmo exercício com o mesmo objetivo (baixar a meta não
 * rende bônus). Velocidade: precisa cumprir a distância da referência (2% de folga) e só compara distâncias parecidas.
 * Sem meta e sem vez anterior, não há bônus. Máximo de 1 por exercício e `metaCap` por treino (os maiores).
 */
export function metaBonuses(sessions, exercises = {}) {
  const R = XP_RULES; const last = {}; const out = new Map();
  for (const s of [...sessions].sort((a, b) => a.date - b.date)) {
    const list = [];
    for (const e of s.entries || []) {
      const ex = exercises[e.ex]; const obj = objOf(e, ex); if (!obj) continue;
      const b = bestOf(e.sets, obj); if (!b) continue;
      const key = `${e.ex}|${obj}`; const prev = last[key]; const meta = metaOf(e, obj);
      const refs = [meta, prev && (obj !== 'velocidade' || bucketOf(prev.km) === bucketOf(b.km)) ? prev : null].filter(Boolean);
      last[key] = b;
      if (!refs.length || list.some((x) => x.ex === e.ex)) continue;
      const ref = refs.reduce((m, x) => (x.v > m.v ? x : m));
      if (obj === 'velocidade' && b.km < ref.km * 0.98) continue;
      const pct = obj === 'velocidade' ? (b.v - ref.v) / -ref.v : (b.v - ref.v) / ref.v;
      const tier = R.metaTiers[obj].filter((t) => pct >= t - 1e-9).length;
      if (tier) list.push({ ex: e.ex, obj, pct, xp: R.metaXP[tier - 1] });
    }
    out.set(s, list.sort((a, b) => b.xp - a.xp).slice(0, R.metaCap));
  }
  return out;
}

/* ---------- recordes: carga (1RM estimado), repetições sem carga e tempo ---------- */

const e1rm = (w, r) => (w > 0 && r > 0 ? (r === 1 ? w : w * (1 + r / 30)) : 0);
/** Melhores marcas de um exercício nas séries dadas: carga (1RM estimado), repetições sem carga e segundos (exercício de tempo). */
export function recordBest(sets, time = false, best = { load: 0, reps: 0, sec: 0 }) {
  const b = { ...best, km: best.km || 0, pace: { ...(best.pace || {}) } };
  for (const x of sets || []) {
    if (!x || x.warm || x.done === false) continue;
    const w = +x.w || 0; const r = +x.r || 0;
    if (time) {
      b.sec = Math.max(b.sec, r);
      if (+x.km > 0) { b.km = Math.max(b.km, +x.km); const k = bucketOf(x.km); const p = paceOf(x); if (p && (!b.pace[k] || p < b.pace[k])) b.pace[k] = p; }
    }
    else if (w > 0) b.load = Math.max(b.load, e1rm(w, r));
    else b.reps = Math.max(b.reps, r * (x.dup ? 2 : 1)); // corda: salto duplo vale 2 saltos
  }
  return b;
}
/**
 * A série supera a melhor marca anterior do mesmo tipo? Sem marca anterior daquele tipo, não é recorde.
 * `time` = false (carga ou repetições), true ou 'aguentar' (mais segundos), 'distancia' (mais km) ou 'velocidade'
 * (melhor ritmo numa distância parecida). Recordes pelo objetivo: 14/11/2026.
 */
export function beatsRecord(best, set, time = false) {
  const w = +set.w || 0; const r = +set.r || 0; const eps = 1e-9;
  if (time === 'distancia') return (best.km || 0) > 0 && +set.km > best.km + eps;
  if (time === 'velocidade') { const p = paceOf(set); const prev = best.pace?.[bucketOf(set.km)]; return !!(p && prev && p < prev - eps); }
  if (time) return best.sec > 0 && r > best.sec + eps;
  if (w > 0) return best.load > 0 && e1rm(w, r) > best.load + eps;
  return best.reps > 0 && r * (set.dup ? 2 : 1) > best.reps + eps;
}
/** Quais exercícios bateram recorde em cada sessão, refazendo o histórico em ordem: Map(sessão → Set de ids). */
export function recordExercises(sessions, exercises = {}) {
  const best = {}; const out = new Map();
  for (const s of [...sessions].sort((a, b) => a.date - b.date)) {
    const seen = new Set();
    for (const e of s.entries || []) {
      const time = objOf(e, exercises[e.ex]) || false; const prev = best[e.ex] || { load: 0, reps: 0, sec: 0 };
      if (!seen.has(e.ex) && (e.sets || []).some((x) => x.done && !x.warm && beatsRecord(prev, x, time))) seen.add(e.ex);
    }
    for (const e of s.entries || []) best[e.ex] = recordBest((e.sets || []).filter((x) => x.done), !!exercises[e.ex]?.time, best[e.ex]);
    out.set(s, seen);
  }
  return out;
}
/** Quantos exercícios bateram recorde em cada sessão: Map(sessão → n). */
export function recordsBySession(sessions, exercises = {}) {
  return new Map([...recordExercises(sessions, exercises)].map(([k, v]) => [k, v.size]));
}

/**
 * De onde vem o XP de uma sessão: presença, séries de trabalho (com retorno decrescente) e recordes por exercício.
 * `records` = exercícios com recorde nesta sessão (de recordsBySession); sem ele, conta os exercícios com séries marcadas ★.
 * Treino de Wod (`sess.wod`) ganha uma quarta parte, `wod`: 30 XP quando `wodRecord` (a sessão bateu o recorde do Wod; quem
 * decide é quem chama, com o placar do Wod, para este arquivo continuar sem importar o placar). Treino comum não tem a parte.
 * Só em sessão com `wod.xp === 2` (04/12/2026): séries pelo esforço e, depois da parte `wod`, "Wod concluído" (sempre; paga
 * com `wx.done`, de wodConcluidos), "Dentro da meta" (com `wod.meta === 1`) e "Via clássica" (com `wx.via` = { nome, marcas
 * novas }, calculado fora com as Vias). Sem o carimbo, `wx` é ignorado.
 */
export function xpBreakdown(sess, records, wodRecord = false, meta = [], wx = {}) {
  const R = XP_RULES;
  const novo = sess.wod?.xp === 2;
  const n = workN(sess); // presença: musculação e cardio somados
  const sp = treinoSplit(sess); // XP das séries: musculação em três faixas (até capA, até capB e acima); cardio com parte própria
  const a = Math.min(sp.n, R.capA); const b = Math.max(0, Math.min(sp.n, R.capB) - R.capA); const c = Math.max(0, sp.n - R.capB);
  const rec = records ?? sess.entries.filter((e) => e.sets.some((x) => x.done && !x.warm && x.pr)).length;
  const rc = Math.min(R.recordCap, rec);
  const faixas = `${fmtSets(a)} × ${R.setA} XP${b ? ` + ${fmtSets(b)} × ${R.setB} XP (da ${R.capA + 1}ª à ${R.capB}ª)` : ''}${c ? ` + ${fmtSets(c)} × ${R.setC} XP (acima da ${R.capB}ª)` : ''}`;
  const parts = [
    { id: 'presence', label: 'Concluiu o Treino', detail: n >= R.minSets ? '' : `só a partir de ${R.minSets} séries de trabalho`, xp: n >= R.minSets ? R.presence : 0 },
    { id: 'sets', label: 'Séries de trabalho', detail: novo ? `${fmtSets(sp.n)} séries pelo esforço (cada ${R.wodReps} repetições valem 1): ${faixas}` : `${faixas} (aquecimento não conta)`, xp: a * R.setA + b * R.setB + c * R.setC },
    ...(sp.cardio > 0 ? [{ id: 'cardio', label: 'Cardio', detail: `${fmtSets(sp.cardio)} × ${R.setA} XP (a cada ${CARDIO_MIN_PER_SET} min, uma série; até ${CARDIO_CAP}), à parte das séries de musculação`, xp: sp.cardio * R.setA }] : []),
    { id: 'records', label: 'Recordes', detail: `${rc} exercício${rc === 1 ? '' : 's'} × ${R.perRecord} XP${rec > R.recordCap ? ` (até ${R.recordCap} por treino)` : ''}: carga, repetições ou tempo acima do melhor anterior`, xp: rc * R.perRecord },
  ];
  if (meta.length) {
    const mx = meta.reduce((t, m) => t + m.xp, 0);
    parts.push({ id: 'meta', label: 'Meta superada', detail: `${meta.length} exercício${meta.length === 1 ? '' : 's'} de tempo ou distância além da meta ou da última vez (+5, +10 ou +15 cada, até ${R.metaCap} por treino)`, xp: mx });
  }
  if (sess.wod) parts.push({ id: 'wod', label: 'Recorde do Wod', detail: wodRecord ? 'melhor resultado deste Wod, com a mesma configuração' : 'só a partir da 2ª vez e com resultado melhor que o do Wod até então', xp: wodRecord ? R.perWodRecord : 0 });
  if (novo) {
    const fez = concluido(sess);
    parts.push({ id: 'wodDone', label: 'Wod concluído', detail: wx.done ? 'com o Valendo, até o fim (1 por dia)' : fez ? 'só o primeiro Wod concluído do dia' : 'só com o Valendo, até o fim', xp: wx.done ? R.wodDone : 0 });
    if (sess.wod.meta === 1) parts.push({ id: 'wodMeta', label: 'Dentro da meta', detail: 'clássico dentro da meta oficial', xp: R.wodMeta });
    const via = wx.via;
    if (via?.marcas?.length) parts.push({ id: 'via', label: 'Via clássica', detail: `${via.nome}: ${marcasTxt(via.marcas)}`, xp: R.viaMarca * via.marcas.length });
  }
  return { parts, total: Math.round(parts.reduce((t, p) => t + p.xp, 0)) };
}

/** XP de uma sessão isolada (sem a meta da semana nem desafios). */
export function sessionXP(sess, records) {
  return xpBreakdown(sess, records).total;
}

/**
 * Treino em andamento: XP até agora (`total`) e quanto o exercício `en` acrescenta (`gain`). Com `si`, só a série
 * `si` dele (série extra depois da comemoração). Recordes vêm das séries marcadas ★. Sem meta da semana nem desafios.
 * Com `wod.xp === 2` (Wod novo, 04/12/2026), as séries contam pelo esforço; sem o fim do Wod, sem piso nem bônus.
 */
export function liveXP(entries, en, si = null, wod = null) {
  const xpOf = (list) => sessionXP(wod?.xp === 2 ? { entries: list, wod: { xp: 2 } } : { entries: list });
  const total = xpOf(entries);
  const without = si == null ? entries.filter((e) => e !== en)
    : entries.map((e) => (e === en ? { ...e, sets: e.sets.map((s, i) => (i === si ? { ...s, done: false, pr: false } : s)) } : e));
  return { total, gain: Math.max(0, total - xpOf(without)) };
}

/**
 * Sessões que levam o "Wod concluído" (+40): em ordem de data, as com `wod.xp === 2` e concluídas (js/series.js), só a
 * primeira de cada dia do calendário local. Sessão sem carimbo nunca leva nem tira o bônus de outra (04/12/2026).
 */
export function wodConcluidos(sessions) {
  const dias = new Set(); const out = new Set();
  for (const s of [...sessions].sort((a, b) => a.date - b.date)) {
    if (s.wod?.xp !== 2 || !concluido(s)) continue;
    const dia = new Date(s.date).toDateString();
    if (!dias.has(dia)) { dias.add(dia); out.add(s); }
  }
  return out;
}

/** A meta pode ser um número (a mesma para todas as semanas) ou uma função: segunda-feira da semana (ms) → meta daquela semana. */
const goalOf = (goal) => (typeof goal === 'function' ? (wk) => Math.max(1, +goal(wk) || 1) : () => goal);

/**
 * Bônus da meta semanal: na semana em que a meta é batida, a sessão que a completa ganha 25 × a meta.
 * Com a meta por semana (ASCENT 1.0, decisão do André em 21/11/2026), cada semana é conferida com a meta que valia nela.
 */
export function goalBonuses(sessions, goal = 4) {
  const gf = goalOf(goal);
  const R = XP_RULES; const byWeek = new Map();
  for (const s of [...sessions].sort((a, b) => a.date - b.date)) {
    if (workN(s) < R.minSets) continue;
    const k = weekStart(s.date); const list = byWeek.get(k) || []; list.push(s); byWeek.set(k, list);
  }
  const out = [];
  for (const [week, list] of byWeek) { const g = gf(week); if (list.length >= g) out.push({ week, session: list[g - 1], xp: g * R.goalPer }); }
  return out;
}

/**
 * Todo o XP do histórico: sessões (com recordes refeitos em ordem) + metas semanais. `extra` = XP de desafios.
 * `wodRecords` = Set das sessões que bateram o recorde do Wod (calculado fora, em ordem de data, só com as sessões anteriores).
 * `vias` = Map(sessão → { nome, marcas }) com as marcas novas das Vias clássicas (calculado fora, como `wodRecords`).
 */
export function xpLedger(sessions, exercises = {}, goal = 4, extra = 0, wodRecords = new Set(), vias = new Map()) {
  const recs = recordsBySession(sessions, exercises); const metas = metaBonuses(sessions, exercises); const feitos = wodConcluidos(sessions); const per = new Map(); let total = 0;
  for (const s of sessions) { const b = xpBreakdown(s, recs.get(s), wodRecords.has(s), metas.get(s) || [], { done: feitos.has(s), via: vias.get(s) || null }); per.set(s, b); total += b.total; }
  const goals = goalBonuses(sessions, goal); const goalXP = goals.reduce((t, g) => t + g.xp, 0);
  return { total: total + goalXP + extra, perSession: per, goals, goalXP, extra };
}
export const totalXP = (sessions, exercises = {}, goal = 4, extra = 0, wodRecords = new Set(), vias = new Map()) => xpLedger(sessions, exercises, goal, extra, wodRecords, vias).total;

// Um nome por nível, gíria de academia (conjunto A, escolhido pelo André em 19/11/2026). Do 31 em diante repete o
// último com número romano: 31 = "Patrimônio da Academia II", 32 = "III"...
const TITLES = ['Matriculado', 'Frango', 'Frango Teimoso', 'Assíduo', 'Rato de Academia', 'Marombeiro', 'Maromba Raiz',
  'Parrudo', 'Sarado', 'Bombado', 'Casca Grossa', 'Trincado', 'Shape de Respeito', 'Fera', 'Brabo', 'Cavalo', 'Tanque',
  'Monstro', 'Monstro do Rack', 'Rei do Supino', 'Dono da Academia', 'Monstrão', 'Gigante', 'Titã do Ferro', 'Pai do Shape',
  'Lenda da Academia', 'Mito do Ferro', 'Imortal da Maromba', 'Lenda Viva', 'Patrimônio da Academia'];
const ROMAN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
const roman = (n) => ROMAN.reduce((out, [v, r]) => { while (n >= v) { out += r; n -= v; } return out; }, '');
// Conjunto B, guerreiros e mitologia: opcional, liberado no nível 10 (André, 21/11/2026; antes, junto com o acabamento Ouro;
// a trava fica em progress.js, currentTitleSet).
// `fem`: os mesmos níveis no feminino, para quem tem o Avatar feminino (profile.sex 'F'; lista aprovada pelo André em 07/12/2026).
export const TITLE_SETS = {
  a: { id: 'a', nome: 'Gíria de academia', nomeF: 'Gíria de academia', names: TITLES,
    fem: ['Matriculada', 'Franga', 'Franga Teimosa', 'Assídua', 'Rata de Academia', 'Marombeira', 'Maromba Raiz', 'Parruda', 'Sarada',
      'Bombada', 'Casca Grossa', 'Trincada', 'Shape de Respeito', 'Fera', 'Braba', 'Leoa', 'Tanque', 'Monstra', 'Monstra do Rack',
      'Rainha do Supino', 'Dona da Academia', 'Monstrona', 'Gigante', 'Deusa do Ferro', 'Mãe do Shape', 'Lenda da Academia',
      'Musa do Ferro', 'Imortal da Maromba', 'Lenda Viva', 'Patrimônio da Academia'] },
  b: { id: 'b', nome: 'Guerreiros e mitologia', nomeF: 'Guerreiras e mitologia', names: ['Aprendiz', 'Recruta', 'Escudeiro', 'Soldado', 'Guerreiro', 'Gladiador',
    'Espartano', 'Centurião', 'Viking', 'Samurai', 'Cavaleiro', 'Paladino', 'Campeão', 'Herói', 'Semideus', 'Ciclope', 'Minotauro',
    'Golias', 'Sansão', 'Aquiles', 'Perseu', 'Leônidas', 'Ares', 'Thor', 'Atlas', 'Hércules', 'Titã', 'Colosso', 'Olimpiano', 'Zeus'],
    fem: ['Aprendiz', 'Recruta', 'Escudeira', 'Soldada', 'Guerreira', 'Gladiadora', 'Espartana', 'Centuriã', 'Viking', 'Samurai',
      'Amazona', 'Paladina', 'Campeã', 'Heroína', 'Semideusa', 'Valquíria', 'Boudica', "Joana d'Arc", 'Pentesileia', 'Hipólita',
      'Brunilda', 'Ártemis', 'Freya', 'Nike', 'Gaia', 'Atena', 'Titânide', 'Imperatriz', 'Olimpiana', 'Hera'] },
};
/** Nome do nível n no conjunto `set` (padrão A: 1 = Matriculado), no feminino se `fem`. Depois do último nome da lista, o último com II, III... */
export const levelTitle = (n, set = 'a', fem = false) => {
  const T = TITLE_SETS[set] || TITLE_SETS.a; const L = fem ? T.fem : T.names; const i = Math.max(1, Math.floor(n) || 1);
  return i <= L.length ? L[i - 1] : `${L[L.length - 1]} ${roman(i - L.length + 1)}`;
};
const titleOf = (n) => levelTitle(n);

// Níveis: para ALCANÇAR o nível n é preciso ter o XP E o mínimo de treinos da tabela, os dois juntos (14/11/2026).
// Recordes e desafios aceleram, mas ninguém pula etapas sem treinar. O nível nunca desce, a não ser que um treino seja excluído (o XP dele sai; 30/11/2026).
// Tabela de 21/11/2026 (decisão do André): os 30 níveis cabem em 1 ano de quem treina 3 vezes por semana (156 treinos;
// 6 meses para quem treina 6 vezes), e cada treino pedido vale 250 XP, uma média baixa de quem cumpre os 3 treinos.
// Passo em treinos: níveis 2 a 5, +3 (1 por semana); 6 a 11, +4; 12 a 24, +6 (1 a cada 2 semanas); 25 a 30, +7.
// Do 31 em diante (nome repetido com II, III...): +7 treinos e +1.750 XP por nível.
// Prêmios de nível: auras e nomes de guerreiros (progress.js). O acabamento do avatar não é prêmio de nível: vem da
// frequência de treino (progress.skinStatus, 21/11/2026).
export const LEVEL_XP_PER_TREINO = 250;
const LEVEL_TREINOS = [0, 3, 6, 9, 12, 16, 20, 24, 28, 32, 36, 42, 48, 54, 60, 66, 72, 78, 84, 90, 96, 102, 108, 114, 121, 128, 135, 142, 149, 156];
// Índice = nível: [XP, treinos mínimos].
export const LEVEL_REQ = [null, ...LEVEL_TREINOS.map((t) => [t * LEVEL_XP_PER_TREINO, t])];
export const LEVEL_STEP = [7 * LEVEL_XP_PER_TREINO, 7];
const req = (n) => {
  if (n < 1) return [0, 0];
  if (n < LEVEL_REQ.length) return LEVEL_REQ[n];
  const [x, t] = LEVEL_REQ[LEVEL_REQ.length - 1]; const k = n - (LEVEL_REQ.length - 1);
  return [x + k * LEVEL_STEP[0], t + k * LEVEL_STEP[1]];
};
/** XP acumulado necessário para ALCANÇAR o nível n (nível 1 = 0). */
export const xpAt = (n) => req(n)[0];
/** Treinos (com 3 ou mais séries de trabalho) necessários para ALCANÇAR o nível n. */
export const treinosAt = (n) => req(n)[1];
/** Treinos que contam para o nível: os com 3 ou mais séries de trabalho (a mesma regra da presença e da meta). */
export const countedTreinos = (sessions) => (sessions || []).filter((s) => workN(s) >= XP_RULES.minSets).length;

/** Nível pelo XP e pelos treinos: o maior n com os dois requisitos cumpridos. `treinos` ausente = só o XP. */
export function levelInfo(xp, treinos = Infinity) {
  let level = 1;
  while (xp >= xpAt(level + 1) && treinos >= treinosAt(level + 1)) level++;
  const base = xpAt(level); const next = xpAt(level + 1);
  const tBase = treinosAt(level); const tNext = treinosAt(level + 1);
  const xpMissing = Math.max(0, next - xp); const trMissing = Number.isFinite(treinos) ? Math.max(0, tNext - treinos) : 0;
  const xpPct = Math.min(1, (xp - base) / (next - base));
  const trPct = Number.isFinite(treinos) ? Math.min(1, Math.max(0, (treinos - tBase) / (tNext - tBase))) : 1;
  return {
    level, title: titleOf(level), xp, treinos, into: Math.min(xp - base, next - base), need: next - base,
    xpMissing, trMissing, nextTreinos: tNext, pct: Math.min(xpPct, trPct),
  };
}

/** "faltam 300 XP e 2 treinos" / "faltam 300 XP" / "faltam 2 treinos (o XP você já tem)". */
export function missingText(xpMissing, trMissing) {
  const x = `${xpMissing.toLocaleString('pt-BR')} XP`; const t = `${trMissing} treino${trMissing === 1 ? '' : 's'}`;
  if (xpMissing && trMissing) return `faltam ${x} e ${t}`;
  if (trMissing) return `falta${trMissing === 1 ? '' : 'm'} ${t} (o XP você já tem)`;
  if (xpMissing) return `faltam ${x}`;
  return '';
}

/** Níveis em volta do atual: alguns já alcançados e os próximos, com o XP e os treinos de cada um e quanto falta. */
export function levelTable(xp, treinos = Infinity, ahead = 5, behind = 2) {
  const cur = levelInfo(xp, treinos).level; const out = [];
  for (let n = Math.max(1, cur - behind); n <= cur + ahead; n++) {
    const missing = n <= cur ? 0 : Math.max(0, xpAt(n) - xp);
    const missingTr = n <= cur || !Number.isFinite(treinos) ? 0 : Math.max(0, treinosAt(n) - treinos);
    out.push({ level: n, title: titleOf(n), at: xpAt(n), tr: treinosAt(n), reached: n <= cur, current: n === cur, missing, missingTr });
  }
  return out;
}

/**
 * Quando cada nível foi alcançado, refazendo o histórico em ordem. `xpOf(prefixo)` = XP total com só aqueles
 * treinos (o app passa o cálculo completo, com metas e desafios). Retorna { nível: { date, xp, treinos } }.
 */
export function levelDates(sessions, xpOf) {
  const sorted = [...(sessions || [])].sort((a, b) => a.date - b.date); const out = {}; let lv = 1; let tr = 0;
  for (let i = 0; i < sorted.length; i++) {
    if (workN(sorted[i]) >= XP_RULES.minSets) tr++;
    const xp = xpOf(sorted.slice(0, i + 1)); const L = levelInfo(xp, tr).level;
    for (let n = lv + 1; n <= L; n++) out[n] = { date: sorted[i].date, xp, treinos: tr };
    lv = Math.max(lv, L);
  }
  return out;
}
export const LEVEL_TITLES = TITLES;


/** Progresso da semana corrente (segunda a domingo): treinos feitos, meta e dias ativos. */
export function weekProgress(sessions, goal = 4, now = Date.now()) {
  const w0 = weekStart(now);
  const mine = sessions.filter((s) => s.date >= w0 && s.date < w0 + 7 * DAY);
  const days = Array(7).fill(false);
  for (const s of mine) days[Math.floor((new Date(s.date).setHours(0, 0, 0, 0) - w0) / DAY + 0.5)] = true;
  const today = Math.floor((new Date(now).setHours(0, 0, 0, 0) - w0) / DAY + 0.5);
  return { done: mine.length, goal, days, today, pct: Math.min(1, mine.length / Math.max(1, goal)) };
}

/** Semanas seguidas em que a meta foi batida (a semana atual conta se já bateu; senão não quebra a sequência). */
export function goalStreak(sessions, goal = 4, now = Date.now()) {
  const count = new Map(); const gf = goalOf(goal); // meta única ou a meta de cada semana (ver goalBonuses)
  for (const s of sessions) { const k = weekStart(s.date); count.set(k, (count.get(k) || 0) + 1); }
  const prev = (k) => weekStart(k - 3 * DAY); // a segunda-feira anterior, sem depender de horário de verão
  let cur = weekStart(now);
  if ((count.get(cur) || 0) < gf(cur)) cur = prev(cur);
  let n = 0;
  while ((count.get(cur) || 0) >= gf(cur)) { n++; cur = prev(cur); }
  return n;
}

/** Dias seguidos com treino (hoje ainda pode não ter treinado). */
export function dayStreak(sessions, now = Date.now()) {
  const days = new Set(sessions.map((s) => new Date(s.date).setHours(0, 0, 0, 0)));
  let cur = new Date(now).setHours(0, 0, 0, 0);
  if (!days.has(cur)) cur -= DAY;
  let n = 0;
  while (days.has(cur)) { n++; cur -= DAY; }
  return n;
}

/** Ids das conquistas ganhas de uma lista de js/badges.js (cada item tem id e got). */
export const earnedIds = (b) => new Set(b.filter((x) => x.got).map((x) => x.id));

/* ---------- página inicial ---------- */

/**
 * Recordes mais recentes (n = Infinity para todos), refazendo o histórico em ordem (a mesma regra do XP): por treino, um item por exercício,
 * com a melhor série que superou a marca anterior. Mais novo primeiro.
 * Cada item: { date, ex, kind: 'load'|'reps'|'sec', w, r, e1 } (e1 = 1RM estimado, só em carga).
 */
export function recentRecords(sessions, exercises = {}, n = 4) {
  const best = {}; const out = [];
  for (const s of [...sessions].sort((a, b) => a.date - b.date)) {
    const seen = new Set();
    for (const e of s.entries || []) {
      if (seen.has(e.ex)) continue;
      const time = objOf(e, exercises[e.ex]) || false; const prev = best[e.ex] || { load: 0, reps: 0, sec: 0 };
      const hits = (e.sets || []).filter((x) => x.done && !x.warm && beatsRecord(prev, x, time));
      if (!hits.length) continue;
      seen.add(e.ex);
      const val = (x) => (time ? measureOf(x, time) ?? 0 : (+x.w || 0) > 0 ? e1rm(+x.w, +x.r || 0) : (+x.r || 0) * (x.dup ? 2 : 1));
      const top = hits.reduce((a, x) => (val(x) > val(a) ? x : a));
      const kind = time === 'distancia' ? 'km' : time === 'velocidade' ? 'pace' : time ? 'sec' : (+top.w || 0) > 0 ? 'load' : 'reps';
      // marca anterior do mesmo tipo (para o popup "antes: ..."): carga em 1RM estimado, reps, segundos, km ou ritmo
      const before = kind === 'load' ? Math.round(prev.load) : kind === 'reps' ? prev.reps : kind === 'sec' ? prev.sec : kind === 'km' ? prev.km
        : kind === 'pace' ? prev.pace?.[Math.max(1, Math.round(+top.km || 0))] || 0 : 0;
      out.push({ date: s.date, ex: e.ex, kind, w: +top.w || 0, r: +top.r || 0, e1: kind === 'load' ? Math.round(e1rm(+top.w, +top.r || 0)) : null,
        ...(kind === 'km' || kind === 'pace' ? { km: +top.km || 0 } : {}), sid: s.id, sname: s.name || '', before: before || 0,
        ...(top.side ? { side: top.side } : {}), ...(top.dup ? { dup: true } : {}) });
    }
    for (const e of s.entries || []) best[e.ex] = recordBest((e.sets || []).filter((x) => x.done), !!exercises[e.ex]?.time, best[e.ex]);
  }
  return out.reverse().slice(0, n);
}

/** Conquistas ganhas mais recentes (com a data em que cada uma saiu) e a ainda não ganha que está mais perto de sair. */
export function badgeHighlights(list, dates, n = 3) {
  const recent = list.filter((x) => x.got && dates[x.id]).sort((a, b) => dates[b.id] - dates[a.id]).slice(0, n)
    .map((x) => ({ ...x, date: dates[x.id] }));
  const near = list.filter((x) => !x.got).sort((a, b) => b.val / b.target - a.val / a.target)[0] || null;
  return { recent, near };
}

/* ---------- nota do treino, de S a D (aprovada em 12/11/2026; escolhas de design, sem base científica) ---------- */

export const GRADE = {
  sets: 50, vol: 35, rec: 15, // pontos máximos de cada parte (total 100)
  volLow: 0.7, volHigh: 1.05, // volume ÷ média dos últimos treinos da rotina: até 70% = 0, a partir de 105% = 35 (linear no meio)
  volNeutral: 30, lookback: 3, // sem treino anterior da rotina para comparar, o volume vale 30
  recOne: 8, // 1 exercício com recorde = 8; 2 ou mais = 15
  letters: [['S', 92], ['A', 80], ['B', 65], ['C', 50], ['D', 0]],
};

/**
 * Nota de um treino. `planned` = séries de trabalho planejadas (sem plano, valem as feitas);
 * `prev` = treinos anteriores da mesma rotina, em ordem de data; `records` = exercícios com recorde no treino.
 * Retorna { score, letter, parts: [{ id, pts, max, ... }] }.
 */
export function sessionGrade(sess, { planned = 0, prev = [], records = 0 } = {}) {
  const R = GRADE;
  const done = linhaCount(sess); // a nota conta por linha (sem o esforço nem o piso do Wod; js/series.js)
  const plan = planned > 0 ? planned : done;
  const setsPts = plan > 0 ? Math.round(R.sets * Math.min(1, done / plan)) : 0;
  const last = prev.slice(-R.lookback);
  const ref = last.length ? last.reduce((n, s) => n + sessionKg(s), 0) / last.length : 0;
  const ratio = ref > 0 ? sessionKg(sess) / ref : null;
  const volPts = ratio == null ? R.volNeutral : Math.round(R.vol * Math.min(1, Math.max(0, (ratio - R.volLow) / (R.volHigh - R.volLow))));
  const recPts = records >= 2 ? R.rec : records === 1 ? R.recOne : 0;
  const score = setsPts + volPts + recPts;
  return {
    score, letter: R.letters.find(([, min]) => score >= min)[0],
    parts: [
      { id: 'sets', pts: setsPts, max: R.sets, done, plan },
      { id: 'vol', pts: volPts, max: R.vol, ratio, n: last.length },
      { id: 'rec', pts: recPts, max: R.rec, records },
    ],
  };
}
