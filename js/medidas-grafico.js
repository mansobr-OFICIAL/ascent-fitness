// Medidas na aba Corpo (ASCENT 1.0): a lista das medidas por região do corpo (último valor, tendência e, ao tocar, o
// gráfico por origem) e a divisão do formulário de medição em seções.
// Origens nunca são misturadas numa linha só (cada uma mede em pontos e métodos diferentes). Fica num arquivo
// próprio: corpo.js só importa, chama card() na tela e registra init() e actions.
import * as B from './body.js';
import { lineChart } from './charts.js';
import { ic } from './icons.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const fmt2 = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const dshort = (t) => new Date(t).toLocaleDateString('pt-BR');
const DAY = 86400000;
const WEEK = 7 * DAY;

/** Campos que valem um gráfico, na ordem de exibição. */
export const CHART_FIELDS = ['weight', 'bf', 'smm', 'waist', 'abdomen', 'chest', 'shoulders', 'hip', 'neck', 'armR', 'armL', 'forearmR', 'thighR', 'thighL', 'calfR', 'calfL'];

/**
 * Campos que juntam todas as origens numa linha só: o peso é o mesmo número em qualquer balança (pedido do André,
 * 15/11/2026: o peso lançado com outra origem não aparecia no gráfico). Os demais seguem separados por origem.
 */
export const MERGED = new Set(['weight']);

/** Campos com pelo menos uma medição, na ordem de CHART_FIELDS. */
export const availableFields = (measures) => CHART_FIELDS.filter((k) => measures.some((m) => m.v[k] != null));

/** Origens com gráfico para o campo: as que têm 2 medições ou mais (o peso junta todas: [null] com 2 ou mais). */
export function chartSources(measures, key) {
  if (MERGED.has(key)) return pointsOf(measures, key, null).length >= 2 ? [null] : [];
  return Object.keys(B.SOURCES).filter((s) => pointsOf(measures, key, s).length >= 2);
}
/**
 * Campos com gráfico de verdade (pedido do André, 16/11/2026): só viram botão as medidas que têm 2 medições ou mais na
 * mesma origem.
 */
export const chartFields = (measures) => CHART_FIELDS.filter((k) => chartSources(measures, k).length);

/** Pontos de uma origem para um campo: [{ date, v }] em ordem de data. */
export const pointsOf = (measures, key, source) => B.series(measures, key, source);

/** Primeiro e último valor, variação absoluta e relativa e intervalo em semanas. Null com menos de 2 pontos. */
export function trend(points) {
  if (!points || points.length < 2) return null;
  const a = points[0]; const b = points[points.length - 1];
  const delta = Math.round((b.v - a.v) * 100) / 100;
  return { first: a, last: b, delta, pct: a.v ? (delta / a.v) * 100 : 0, weeks: Math.round(((b.date - a.date) / WEEK) * 10) / 10 };
}

const sign = (n) => (n > 0 ? '+' : n < 0 ? '−' : '');

/* ---------- regiões do corpo (só apresentação): cada medida fica numa região ---------- */

/** [id, nome, campos na ordem da lista]. Todo campo de B.FIELDS aparece em exatamente uma região. */
export const REGIONS = [
  ['geral', 'Geral', ['weight', 'bf', 'smm']],
  ['tronco', 'Tronco', ['neck', 'shoulders', 'chest', 'waist', 'abdomen', 'flank', 'hip', 'leanTrunk']],
  ['bracos', 'Braços', ['armR', 'armL', 'armFlexR', 'armFlexL', 'forearmR', 'forearmL', 'leanArmR', 'leanArmL']],
  ['pernas', 'Pernas', ['thighR', 'thighL', 'thighProxR', 'thighProxL', 'calfR', 'calfL', 'leanLegR', 'leanLegL']],
  ['dobras', 'Dobras', ['skPeitoral', 'skAxilar', 'skTriceps', 'skSubescapular', 'skAbdominal', 'skSuprailiaca', 'skCoxa']],
];
export const regionOf = (k) => REGIONS.find((r) => r[2].includes(k))?.[0] || null;
const has = (measures, k) => measures.some((m) => m.v[k] != null);
/** Campos da região com pelo menos uma medição. */
export const regionFields = (measures, id) => (REGIONS.find((r) => r[0] === id)?.[2] || []).filter((k) => has(measures, k));
/** Regiões com pelo menos uma medida lançada. */
export const regionsWith = (measures) => REGIONS.filter((r) => r[2].some((k) => has(measures, k))).map((r) => r[0]);

// Nome curto na lista (o nome inteiro, de B.FIELDS, fica no formulário e no gráfico).
const SHORT = {
  bf: 'Gordura corporal', smm: 'Massa muscular',
  armR: 'Braço D', armL: 'Braço E', armFlexR: 'Braço D contraído', armFlexL: 'Braço E contraído', forearmR: 'Antebraço D', forearmL: 'Antebraço E',
  thighR: 'Coxa D', thighL: 'Coxa E', thighProxR: 'Coxa proximal D', thighProxL: 'Coxa proximal E', calfR: 'Panturrilha D', calfL: 'Panturrilha E',
  leanTrunk: 'Massa magra do tronco', leanArmR: 'Massa magra do braço D', leanArmL: 'Massa magra do braço E', leanLegR: 'Massa magra da perna D', leanLegL: 'Massa magra da perna E',
  skPeitoral: 'Dobra peitoral', skAxilar: 'Dobra axilar média', skTriceps: 'Dobra do tríceps', skSubescapular: 'Dobra subescapular', skAbdominal: 'Dobra abdominal', skSuprailiaca: 'Dobra suprailíaca', skCoxa: 'Dobra da coxa',
};
export const shortLabel = (k) => SHORT[k] || B.FIELD[k]?.label || k;
export const SOURCE_SHORT = { avaliacao: 'Avaliação', inbody: 'Bioimpedância', fita: 'Fita', outro: 'Outro' };

/**
 * O que uma linha da lista mostra: o último valor (de qualquer origem) e a tendência dentro da origem desse valor (o
 * peso junta todas). `chart`: há pelo menos uma origem com 2 medições, então a linha abre o gráfico.
 */
export function rowInfo(measures, key) {
  const last = B.latest(measures, key);
  if (!last) return null;
  const src = MERGED.has(key) ? null : last.source;
  const points = pointsOf(measures, key, src);
  return { last, src, points, trend: trend(points), chart: chartSources(measures, key).length > 0 };
}

/** Protocolo de medição: repetir a cada 4 semanas. */
export const MEASURE_EVERY_DAYS = 28;
const day0 = (t) => new Date(t).setHours(0, 0, 0, 0);
/** Dias desde a última medição e quanto falta para a próxima (4 semanas). Null sem medições. */
export function cadence(measures, now = Date.now()) {
  if (!measures.length) return null;
  const last = Math.max(...measures.map((m) => m.date));
  const days = Math.max(0, Math.round((day0(now) - day0(last)) / DAY));
  return { last, days, left: Math.max(0, MEASURE_EVERY_DAYS - days), due: days >= MEASURE_EVERY_DAYS, pct: Math.min(1, days / MEASURE_EVERY_DAYS) };
}

/** Gráfico mínimo da linha (sem eixos nem números): a forma da tendência. */
export function spark(points, { w = 60, h = 24 } = {}) {
  if (!points || points.length < 2) return '<span class="mdspk"></span>';
  const ys = points.map((p) => p.v); const lo = Math.min(...ys); const hi = Math.max(...ys);
  const x0 = points[0].date; const x1 = points[points.length - 1].date;
  const sx = (x) => 3 + ((x - x0) / Math.max(1, x1 - x0)) * (w - 6);
  const sy = (y) => (hi === lo ? h / 2 : 3 + (1 - (y - lo) / (hi - lo)) * (h - 6));
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.date).toFixed(1)} ${sy(p.v).toFixed(1)}`).join(' ');
  const e = points[points.length - 1];
  return `<svg class="mdspk" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d}"/><circle cx="${sx(e.date).toFixed(1)}" cy="${sy(e.v).toFixed(1)}" r="2.6"/></svg>`;
}

/* ---------- formulário de medição: seções por região (só apresentação; os nomes dos campos não mudam) ---------- */

/**
 * Seções do formulário. Cada linha é um campo ou um par [nome, campo do lado direito, campo do lado esquerdo].
 * Todo campo de B.FIELDS aparece em exatamente uma seção.
 */
export const FORM_SECTIONS = [
  { id: 'geral', title: 'Geral', rows: ['weight', 'bf'] },
  { id: 'tronco', title: 'Tronco', rows: ['neck', 'shoulders', 'chest', 'waist', 'abdomen', 'flank', 'hip'] },
  { id: 'bracos', title: 'Braços', rows: [['Braço relaxado', 'armR', 'armL'], ['Braço contraído', 'armFlexR', 'armFlexL'], ['Antebraço', 'forearmR', 'forearmL']] },
  { id: 'pernas', title: 'Pernas', rows: [['Coxa', 'thighR', 'thighL'], ['Coxa proximal', 'thighProxR', 'thighProxL'], ['Panturrilha', 'calfR', 'calfL']] },
  { id: 'dobras', title: 'Dobras cutâneas', rows: ['skPeitoral', 'skAxilar', 'skTriceps', 'skSubescapular', 'skAbdominal', 'skSuprailiaca', 'skCoxa'] },
  { id: 'bio', title: 'Bioimpedância', rows: ['smm', 'leanTrunk', ['Massa magra do braço', 'leanArmR', 'leanArmL'], ['Massa magra da perna', 'leanLegR', 'leanLegL']] },
];
/** Seções que já vêm abertas para cada origem (as outras ficam fechadas, a um toque; com valor, sempre abertas). */
export const FORM_OPEN = {
  fita: ['geral', 'tronco', 'bracos', 'pernas'],
  avaliacao: ['geral', 'tronco', 'bracos', 'pernas', 'dobras'],
  inbody: ['geral', 'bio'],
  outro: ['geral', 'tronco', 'bracos', 'pernas'],
};
export const sectionKeys = (s) => s.rows.flatMap((r) => (Array.isArray(r) ? r.slice(1) : [r]));

const num = (v) => { const t = String(v ?? '').trim().replace(',', '.'); return t === '' ? NaN : Number(t); };
/** Diferença para o valor anterior, como texto ("+0,5", "−1", "igual"); vazio se o que foi digitado não é número. */
export function deltaText(value, prev) {
  const v = num(value);
  if (Number.isNaN(v) || prev == null || prev === '' || Number.isNaN(Number(prev))) return '';
  const d = Math.round((v - Number(prev)) * 100) / 100;
  return d === 0 ? 'igual' : `${sign(d)}${fmt2(Math.abs(d))}`;
}

/* ---------- a lista na tela ---------- */

let ctx = null; // { rerender() }
export const init = (c) => { ctx = c; };
let region = null; // região na tela
let metric = null; // medida com o gráfico aberto; null = a primeira da região que tem gráfico; '' = todas fechadas
export const _reset = () => { region = null; metric = null; };

function block(measures, key, src) {
  const f = B.FIELD[key]; const pts = pointsOf(measures, key, src || null);
  if (!pts.length) return '';
  const t = trend(pts);
  const suffix = f.unit === '%' ? '%' : ` ${f.unit}`;
  const body = t
    ? `${lineChart(pts.map((p) => ({ x: p.date, y: p.v })), { suffix })}
       <p class="mtrend"><b>${sign(t.delta)}${fmt(Math.abs(t.delta))} ${f.unit === '%' ? 'p.p.' : f.unit}</b> <span class="muted">(${sign(t.pct)}${fmt(Math.abs(t.pct))}%) em ${fmt(t.weeks)} semana${t.weeks === 1 ? '' : 's'}, de ${dshort(t.first.date)} a ${dshort(t.last.date)}</span></p>`
    : `<p class="mtrend"><b>${fmt(pts[0].v)}${suffix}</b> <span class="muted">em ${dshort(pts[0].date)}. Com a segunda medição desta origem aparece o gráfico.</span></p>`;
  return `<div class="mchart"><div class="row"><h4 class="grow">${src ? esc(B.SOURCES[src]) : 'Todas as origens'}</h4><small class="muted">${pts.length === 1 ? '1 medição' : `${pts.length} medições`}</small></div>${body}</div>`;
}

/** Depois de salvar uma medição, a lista abre num campo que ela tem (o atual, se ela também o tiver). */
export function focusOn(m) {
  if (!m?.v || (metric && m.v[metric] != null)) return;
  const k = CHART_FIELDS.find((x) => m.v[x] != null) || Object.keys(m.v)[0];
  if (k) { metric = k; region = regionOf(k) || region; }
}

function row(measures, k) {
  const f = B.FIELD[k]; const x = rowInfo(measures, k);
  const unit = f.unit === '%' ? '%' : ` ${f.unit}`;
  const t = x.trend;
  const delta = t ? `<small class="mdd">${t.delta === 0 ? 'igual' : `${sign(t.delta)}${fmt2(Math.abs(t.delta))}${f.unit === '%' ? ' p.p.' : unit}`}</small>` : '';
  const inner = `<span class="mdl"><b>${esc(shortLabel(k))}</b><small>${esc(SOURCE_SHORT[x.last.source] || 'Outro')} · ${dshort(x.last.date)}</small></span>
    ${spark(t ? x.points : null)}
    <span class="mdval"><b>${fmt2(x.last.v)}${unit}</b>${delta}</span>`;
  if (!x.chart) return `<div class="mdrow flat">${inner}<span class="mdgo"></span></div>`;
  const on = metric === k;
  return `<button class="mdrow${on ? ' on' : ''}" data-action="mg-metric" data-k="${k}" aria-expanded="${on}" aria-label="${esc(f.label)}: ${on ? 'fechar' : 'abrir'} o gráfico">${inner}<span class="mdgo">${ic('down')}</span></button>
    ${on ? `<div class="mdopen">${chartSources(measures, k).map((s) => block(measures, k, s)).join('')}</div>` : ''}`;
}

/**
 * Lista das medidas por região: o último valor de cada uma, a tendência dentro da origem e, ao tocar, o gráfico por
 * origem. Só abre gráfico a medida com 2 medições ou mais na mesma origem. Vazia (string vazia) sem medições.
 */
export function card(measures) {
  const regs = regionsWith(measures);
  if (!regs.length) return '';
  if (!regs.includes(region)) region = regs[0];
  const keys = regionFields(measures, region);
  const charts = keys.filter((k) => chartSources(measures, k).length);
  if (metric == null || (metric && !charts.includes(metric))) metric = charts[0] || '';
  const tabs = regs.length > 1 ? `<div class="seg mdreg" role="tablist" aria-label="Região do corpo">${REGIONS.filter((r) => regs.includes(r[0])).map(([id, name]) => `<button class="${region === id ? 'on' : ''}" role="tab" aria-selected="${region === id}" data-action="mg-reg" data-k="${id}">${name}</button>`).join('')}</div>` : '';
  return `<div class="mdled" id="mgrafico">${tabs}<div class="mdlist">${keys.map((k) => row(measures, k)).join('')}</div></div>`;
}

export const actions = {
  'mg-metric'(b) { metric = metric === b.dataset.k ? '' : b.dataset.k; ctx.rerender(); },
  'mg-reg'(b) { region = b.dataset.k; metric = null; ctx.rerender(); },
};
