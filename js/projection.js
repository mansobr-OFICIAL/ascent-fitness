// Monta a projeção da tela Corpo a partir dos dados do app (funções puras, sem DOM).
// Junta: histórico de treinos -> estímulo semanal -> simulação (com calibração pelas medidas) -> cenário futuro.
import * as G from './growth.js';
import { latest } from './body.js';

export const WEEK = 7 * 86400000;
export const CIRC = ['chest', 'armR', 'armL', 'thighR', 'thighL', 'calfR', 'calfL', 'forearmR', 'forearmL', 'neck'];

/**
 * Medição de referência ("Antes", âncora do avatar, da % e dos cm): a medição de FITA MAIS ANTIGA com circunferência
 * (avaliação profissional, fita própria ou outra origem). Decisão do André, 15/11/2026: o "antes" é o começo.
 * A bioimpedância não mede circunferência e nunca é referência. Sem fita: null (o corpo fica sem % e sem cm).
 */
export function anchorMeasure(measures) {
  const list = (measures || []).filter((m) => m.source !== 'inbody' && CIRC.some((k) => m.v[k] != null));
  return list.length ? list.reduce((a, b) => (b.date < a.date ? b : a)) : null;
}

const idxOf = (start, t) => Math.max(0, Math.floor((t - start) / WEEK));

const SITES = [
  { field: 'armR', fold: 'skTriceps', muscles: ['biceps', 'triceps'], label: 'braço', foldLabel: 'dobra do tríceps' },
  { field: 'thighR', fold: 'skCoxa', muscles: ['quadriceps', 'posterior', 'adutores'], label: 'coxa', foldLabel: 'dobra da coxa' },
];
const TAPE = ['avaliacao', 'fita', 'outro'];
const SRC_NAME = { avaliacao: 'avaliação profissional', fita: 'fita própria', outro: 'outra origem', inbody: 'bioimpedância' };

/**
 * Calibração da simulação e o diagnóstico de cada par de medições (por que calibrou ou não).
 * Só compara medições da mesma origem, com 4+ semanas entre a primeira e a última:
 *  - fita com a dobra do mesmo local nas duas (braço com tríceps, coxa com dobra da coxa), depois do começo do treino;
 *  - massa muscular esquelética da bioimpedância (corpo inteiro, ponderada pelo volume de cada músculo).
 * opts: { start, nPast, weights, hasSince } (hasSince: o perfil tem "treina desde").
 * Retorna { obs, checks }; checks: [{ site, source|sources, code, dates, value?, weeks? }], code em
 * ok | single | mixed | fold | before | short | sameWeek.
 */
export function calibrationCheck(measures, { start, nPast, weights = {}, hasSince = false }) {
  const obs = []; const checks = [];
  const pair = (list, minDate) => {
    const after = list.filter((m) => m.date >= minDate);
    if (after.length < 2) return { code: 'before', dates: list.filter((m) => m.date < minDate).map((m) => m.date) };
    const a = after[0]; const b = after.at(-1);
    if (b.date - a.date < 4 * WEEK) return { code: 'short', dates: [a.date, b.date], weeks: Math.floor((b.date - a.date) / WEEK) };
    const from = idxOf(start, a.date); const to = Math.min(nPast - 1, idxOf(start, b.date));
    if (to <= from) return { code: 'sameWeek', dates: [a.date, b.date] };
    return { code: 'ok', a, b, from, to, dates: [a.date, b.date] };
  };
  for (const s of SITES) {
    const all = measures.filter((m) => TAPE.includes(m.source) && m.v[s.field] != null).sort((x, y) => x.date - y.date);
    if (!all.length) continue;
    const bySrc = TAPE.map((src) => [src, all.filter((m) => m.source === src)]).filter(([, l]) => l.length);
    const multi = bySrc.filter(([, l]) => l.length >= 2);
    if (!multi.length) {
      checks.push(all.length === 1
        ? { site: s.label, source: all[0].source, code: 'single', dates: [all[0].date] }
        : { site: s.label, sources: bySrc.map(([src]) => src), code: 'mixed', dates: all.map((m) => m.date), items: all.map((m) => [m.source, m.date]) });
      continue;
    }
    for (const [src, list] of multi) {
      const base = { site: s.label, source: src, foldLabel: s.foldLabel };
      const withFold = list.filter((m) => m.v[s.fold] != null);
      if (withFold.length < 2) { checks.push({ ...base, code: 'fold', dates: list.filter((m) => m.v[s.fold] == null).map((m) => m.date) }); continue; }
      const r = pair(withFold, start);
      if (r.code !== 'ok') { checks.push({ ...base, ...r, hasSince }); continue; }
      const g1 = G.muscleGirth(r.a.v[s.field], r.a.v[s.fold]); const g2 = G.muscleGirth(r.b.v[s.field], r.b.v[s.fold]);
      const value = G.csaChangeFromGirth(g1, g2);
      // erro da fita ~1 cm por leitura (estimativa); área ∝ circunferência², então o erro relativo dobra
      obs.push({ muscles: s.muscles, from: r.from, to: r.to, value, sd: (2 * Math.SQRT2 * 1) / g1, label: `${s.label} (${src})` });
      checks.push({ ...base, code: 'ok', dates: r.dates, value });
    }
  }
  const ib = measures.filter((m) => m.source === 'inbody' && m.v.smm != null).sort((x, y) => x.date - y.date);
  if (ib.length) {
    const base = { site: 'massa muscular', source: 'inbody' };
    if (ib.length === 1) checks.push({ ...base, code: 'single', dates: [ib[0].date] });
    else {
      const r = pair(ib, start - WEEK);
      if (r.code !== 'ok') checks.push({ ...base, ...r, hasSince });
      else {
        const value = r.b.v.smm / r.a.v.smm - 1;
        // a bioimpedância muda com a água do corpo: incerteza de ~2 kg (estimativa)
        obs.push({ muscles: Object.keys(weights), weights, from: r.from, to: r.to, value, sd: 2 / r.a.v.smm, label: 'massa muscular (bioimpedância)' });
        checks.push({ ...base, code: 'ok', dates: r.dates, value });
      }
    }
  }
  return { obs, checks };
}

/** Só as observações (compatível com a versão anterior). */
export function calibrationObs(measures, start, nPast, weights) {
  return calibrationCheck(measures, { start, nPast, weights }).obs;
}

const pct = (x) => `${x >= 0 ? '+' : '−'}${Math.abs(x * 100).toFixed(1).replace('.', ',')}%`;

/** Frase em pt-BR para um item do diagnóstico. fmtDate(ms) formata a data. */
export function checkText(c, fmtDate) {
  const ds = (c.dates || []).map(fmtDate).join(', ');
  const who = c.sources ? '' : ` (${SRC_NAME[c.source]})`;
  const head = `${c.site[0].toUpperCase()}${c.site.slice(1)}${who}`;
  switch (c.code) {
    case 'ok': return `${head}: calibrou, de ${fmtDate(c.dates[0])} a ${fmtDate(c.dates[1])} (${pct(c.value)} ${c.source === 'inbody' ? 'de massa muscular' : 'de área muscular'}).`;
    case 'single': return `${head}: só uma medição (${ds}); precisa de outra da mesma origem, 4 semanas ou mais depois.`;
    case 'mixed': return `${head}: uma medição em cada origem (${c.items.map(([s, d]) => `${SRC_NAME[s]} em ${fmtDate(d)}`).join(', ')}). Origens diferentes não se comparam, porque medem em pontos e com métodos diferentes.`;
    case 'fold': return `${head}: falta a ${c.foldLabel} em ${ds}; sem ela não dá para separar músculo de gordura.`;
    case 'before': return `${head}: a medição de ${ds} é de antes do começo do treino, então fica de fora.${c.hasSince ? '' : ' Se você já treinava nessa época, preencha "Treina desde" no perfil.'}`;
    case 'short': return `${head}: só ${c.weeks} semana${c.weeks === 1 ? '' : 's'} entre ${ds}; o mínimo é 4.`;
    case 'sameWeek': return `${head}: as medições de ${ds} caem na mesma semana do histórico.`;
    default: return head;
  }
}

/**
 * opts: { sessions, exercises, body, now, scenario: 'manter'|'mais'|'pausa', horizon (semanas), weights, draws, seed }
 * O objetivo do perfil (body.profile.goal) muda só as semanas futuras (regra de 22/11/2026, js/growth.js).
 * Retorna null se não houver treino registrado; senão:
 * { start, nPast, n, anchor, anchorIdx, sim, obs, estimatedWeeks, avg, dateOf(i) }
 * sim = faixas p10/p50/p90 de variação de AST RELATIVA À SEMANA DA ÂNCORA (ou à semana atual, sem âncora).
 */
export function buildProjection({ sessions, exercises, body, now = Date.now(), scenario = 'manter', horizon = 26, weights = {}, draws = 200, seed = 1 }) {
  if (!sessions.length) return null;
  const first = Math.min(...sessions.map((s) => s.date));
  const since = body.profile?.trainingSince;
  const start = since && since < first ? since : first;
  const nPast = Math.max(1, Math.ceil((now - start) / WEEK));
  const logged = G.weeklyStimulus(sessions, exercises, first, start + nPast * WEEK);
  const gap = Math.max(0, Math.floor((first - start) / WEEK));
  const past = [...G.fillUnlogged(gap, logged), ...logged].slice(0, nPast);
  const future = G.scenarioWeeks(past, scenario, horizon);
  const anchor = anchorMeasure(body.measures);
  const anchorIdx = anchor ? Math.min(nPast - 1, idxOf(start, anchor.date)) : nPast - 1;
  const { obs, checks } = calibrationCheck(body.measures, { start, nPast, weights, hasSince: !!since });
  const goal = G.GOAL_RANGE[body.profile?.goal] ? body.profile.goal : 'hipertrofia';
  const sim = G.simulate([...past, ...future], { draws, seed, obs, relTo: anchorIdx, goal });
  return {
    start, nPast, n: nPast + horizon, anchor, anchorIdx, sim, obs, checks, estimatedWeeks: gap,
    avg: G.averageWeek(past).eff, scenario, horizon, goal,
    dateOf: (i) => start + i * WEEK,
  };
}

export { latest };
