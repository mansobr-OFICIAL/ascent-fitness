// Tela "Corpo": avatar com as proporções medidas, simulação de evolução por músculo (projeção com faixa),
// linha do tempo com cenários, ficha de medidas e perfil.
// Fica separada de app.js; app.js só registra a rota, as ações e chama mounted() depois de montar o 3D.
import * as B from './body.js';
import * as P from './projection.js';
import * as A from './avatar.js';
import * as G from './growth.js';
import * as B3 from './body3d.js';
import { MUSCLES, BY_ID } from './data.js';
import { bodyMap } from './bodymap.js';
import { SKINS, heatColor, mixHex } from './progress.js';
import * as MG from './medidas-grafico.js';
import { ic } from './icons.js';
import * as CL from './callouts.js';
import * as SEL from './seletor.js';
import * as US from './uso.js';

let ctx = null; // { st(), skin(), save(), render(), rerender(), toast(msg), go(hash), share({ title, card, img }), levelFoot(), pesoInicial()? }
export function init(c) { ctx = c; MG.init(c); }

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => (n == null || Number.isNaN(n) ? '' : String(Math.round(n * 100) / 100).replace('.', ','));
const dlong = (t) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
const dshort = (t) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: '2-digit' });
const pct = (x) => `${x >= 0 ? '+' : '−'}${fmt(Math.abs(Math.round(x * 1000) / 10))}%`;
const body = () => ctx.st().body;
let formErrors = {};
let formDraft = null;

const AVISO_TXT = '<b>Projeção estimada, não é medição.</b> Medidas reais vêm da fita, das dobras e dos exames; o resto é estimativa com faixa de incerteza. Ganhos reais variam com genética, alimentação e sono.';

/* ---------- referência do modelo e projeção (com cache) ---------- */

// Uma referência por corpo (o campo "Avatar" do perfil escolhe): medidas do próprio modelo 3D em uso.
const REF_URL = { M: 'data/body3d_ref.json', F: 'data/body3d_ref_f.json' };
let REF = null;
let refKey = null;
let refLoading = null;
const avatarKey = () => (body().profile?.sex === 'F' ? 'F' : 'M');
function loadRef() {
  const key = avatarKey();
  if (refKey !== key) { REF = null; refLoading = null; refKey = key; }
  if (REF || refLoading) return;
  refLoading = fetch(REF_URL[key]).then((r) => r.json())
    .then((j) => { if (refKey !== key) return; REF = j; if (location.hash.startsWith('#/corpo') || location.hash.startsWith('#/ajustes')) ctx?.rerender(); })
    .catch(() => { refLoading = null; });
}

const view = { scenario: 'manter', horizon: 26, t: null };

/* Antes, Hoje e Depois com memória (28/11/2026, regra do André): a barra manda. Onde a barra para, acende o botão da
   região: antes da semana de hoje, Antes; na semana de hoje, Hoje; depois, Depois. Soltar a barra numa região grava ali a
   memória daquele botão; apertar um botão leva a barra até a memória dele (Hoje vai sempre para hoje). Sem memória
   gravada, Antes é o começo da barra e Depois é o fim. A memória fica guardada para sempre (settings.bodyCmpMem, vai no
   backup): a data da semana escolhida, ou null quando é a ponta (a ponta continua ponta quando a barra cresce). */
const cmpMem = () => ctx.st().settings.bodyCmpMem || {};
const hojeIdx = (p) => p.nPast - 1;
/** Região da barra na semana t: 'antes', 'hoje' ou 'depois'. */
function regiao(p, t) { const h = hojeIdx(p); return t < h ? 'antes' : t > h ? 'depois' : 'hoje'; }
function idxDaData(p, d) { let best = 0; let bd = Infinity; for (let i = 0; i < p.n; i++) { const x = Math.abs(p.dateOf(i) - d); if (x < bd) { bd = x; best = i; } } return best; }
/** Semana guardada na memória do botão k ('antes' ou 'depois'); sem memória (ou se ela saiu da região), a ponta. */
function memIdx(p, k) {
  const h = hojeIdx(p); const d = cmpMem()[k];
  if (k === 'antes') { if (h <= 0) return h; const i = d == null ? 0 : idxDaData(p, d); return i < h ? i : 0; }
  if (h >= p.n - 1) return h; const i = d == null ? p.n - 1 : idxDaData(p, d); return i > h ? i : p.n - 1;
}
/** A barra foi solta na semana t: grava a memória do botão daquela região. */
function guardaMem(p, t) {
  const k = regiao(p, t); if (k === 'hoje') return;
  const ponta = k === 'antes' ? t === 0 : t === p.n - 1;
  const st = ctx.st(); st.settings.bodyCmpMem = { ...cmpMem(), [k]: ponta ? null : p.dateOf(t) }; ctx.save();
}
const semCurta = (t) => { const d = new Date(t); return `${d.getDate()} ${d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}`; };
let proj = null;
let projKey = '';
function getProj() {
  const st = ctx.st(); const b = st.body;
  const last = st.sessions.reduce((m, s) => Math.max(m, s.date), 0);
  const key = JSON.stringify([st.sessions.length, last, b.measures.map((m) => [m.id, m.date, Object.keys(m.v).length]),
    b.profile.trainingSince, b.profile.goal, view.scenario, view.horizon, REF ? refKey : null]);
  if (key !== projKey) {
    projKey = key;
    proj = P.buildProjection({ sessions: st.sessions, exercises: BY_ID, body: b, scenario: view.scenario, horizon: view.horizon, weights: REF ? A.muscleWeights(REF) : {} });
    if (proj && (view.t == null || view.t >= proj.n)) view.t = memIdx(proj, 'depois'); // abre na memória do Depois
  }
  return proj;
}

const SCEN = { manter: 'Manter', mais: 'Mais volume', pausa: 'Pausa' };
/** O que o objetivo do perfil faz com o "Depois" (regra de 22/11/2026, js/growth.js): entra como suposição de dieta. */
const GOAL_NOTE = {
  hipertrofia: 'o "Depois" usa o ganho inteiro do modelo',
  recomposicao: 'o "Depois" usa de 50% a 100% do ganho, supondo um déficit pequeno na dieta',
  definicao: 'o "Depois" usa de 0% a 40% do ganho, supondo um déficit de uns 500 kcal por dia; treinando, o músculo se mantém',
};
const skin = () => ctx?.skin?.() || SKINS.gesso;
const LOSS = '#3d6bff';
/** Cor por variação de área: ganho na rampa de calor do acabamento, perda em azul; as duas partem da cor do corpo
 * (sem mudança fica na cor base, como se o músculo estivesse transparente). */
function changeColor(x) {
  if (x > 0.002) return heatColor(Math.min(1, x / 0.15), skin());
  if (x < -0.002) return mixHex(skin().base, LOSS, Math.min(1, -x / 0.1));
  return null;
}

/** Medição de referência ("Antes"): a de fita mais antiga com circunferência; null sem fita (sem % e sem cm). */
const refMeasure = () => P.anchorMeasure(body().measures);

function shapeAt(p, t) {
  const seg = REF ? Object.fromEntries(Object.entries(A.segmentFactors(body().measures, body().profile, REF, { base: refMeasure() })).map(([k, v]) => [k, v.k])) : {};
  const grow = {};
  if (p) for (const [m, r] of Object.entries(p.sim.muscles)) grow[m] = A.growthRadius(0, r.p50[t]);
  return { seg, grow, axes: REF?.axes };
}
function colorsAt(p, t) {
  if (!p) return {};
  return Object.fromEntries(Object.entries(p.sim.muscles).map(([m, r]) => [m, changeColor(r.p50[t])]).filter(([, c]) => c));
}

function timeLabel(p, t) {
  if (!p) return '';
  let tag = '';
  if (t === p.anchorIdx) tag = ' · medição de referência';
  else if (t === p.nPast - 1) tag = ' · hoje';
  else if (t >= p.nPast) tag = ` · projeção (${SCEN[p.scenario].toLowerCase()})`;
  else if (t < p.estimatedWeeks) tag = ' · treino sem registro (estimado)';
  return `Semana de ${dshort(p.dateOf(t))}${tag}`;
}

/** Selo no alto do 3D: qual cenário (ou referência / histórico) e qual semana está na tela. */
function badge(p, t) {
  const tag = t === p.anchorIdx ? 'Referência' : t >= p.nPast ? SCEN[p.scenario] : t === p.nPast - 1 ? 'Hoje' : 'Histórico';
  const k = t === p.anchorIdx ? 'ref' : t >= p.nPast ? p.scenario : 'hist';
  const d = new Date(p.dateOf(t));
  const mes = d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
  return `<b class="k-${k}">${esc(tag)}</b> · semana de ${d.getDate()} ${esc(mes)} ${String(d.getFullYear()).slice(2)}`;
}

/* ---------- etiquetas com linhas sobre o 3D (js/callouts.js) ---------- */
let cur = null; // { p, t, keep }: o que as etiquetas mostram (lido a cada quadro do 3D)
// etiquetas ligadas ou não: escolha do usuário, lembrada em settings.bodyLabels (ausente = ligadas; vai no backup)
const labelsOn = () => ctx.st().settings.bodyLabels !== false;
// unidade das etiquetas: 'pct' (variação de área) ou 'cm' (fita estimada); settings.bodyLabelUnit, ausente = 'pct'
const labelUnit = () => (ctx.st().settings.bodyLabelUnit === 'cm' ? 'cm' : 'pct');

/* ---------- medidas estimadas (botão "cm"): a fita da medição de referência mais a variação simulada ---------- */
// Músculo da etiqueta -> [campo da fita, campo do outro lado, nome do local, músculos do local, dobra(s) do local].
const ARM = ['armR', 'armL', 'Braço', ['biceps', 'triceps'], 'skTriceps'];
const THIGH = ['thighR', 'thighL', 'Coxa', ['quadriceps', 'posterior', 'adutores'], 'skCoxa'];
const CHEST = ['chest', null, 'Tórax', ['peito', 'costas', 'trapezio'], ['skPeitoral', 'skSubescapular', 'skAxilar']];
export const CM_SITES = {
  biceps: ARM, triceps: ARM, quadriceps: THIGH, posterior: THIGH, peito: CHEST, costas: CHEST,
  antebraco: ['forearmR', 'forearmL', 'Antebraço', ['antebraco'], null],
  panturrilha: ['calfR', 'calfL', 'Panturrilha', ['panturrilha'], null],
};
/**
 * Fita estimada do local do músculo `m` na semana `t`, com a mesma referência da porcentagem (a medição de
 * referência da projeção). A gordura (dobra do local, se houver) fica igual; só a parte muscular cresce:
 * fita_t = fita_ref + C_músculo × (√(1 + Δárea) − 1), com Δárea a média dos músculos do local pelo volume do modelo.
 * Sem a fita desse local na referência: null.
 */
export function siteCm(p, t, m, weights = {}) {
  const site = CM_SITES[m]; const a = p?.anchor;
  if (!site || !a) return null;
  const [f, f2, name, muscles, fold] = site;
  const cm = a.v[f] ?? (f2 ? a.v[f2] : null);
  if (cm == null) return null;
  const folds = (Array.isArray(fold) ? fold : fold ? [fold] : []).map((k) => a.v[k]).filter((x) => x != null);
  const foldMm = folds.length ? folds.reduce((x, y) => x + y, 0) / folds.length : 0;
  const g0 = cm - Math.PI * (foldMm / 10);
  let wsum = 0; let d = 0;
  for (const mm of muscles) { const r = p.sim.muscles[mm]; if (!r) continue; const w = weights[mm] || 1; wsum += w; d += w * r.p50[t]; }
  const delta = wsum ? d / wsum : 0;
  return { name, cm: cm + g0 * (Math.sqrt(Math.max(0, 1 + delta)) - 1), delta };
}
const cmText = (x) => `${fmt(Math.round(x * 10) / 10)} cm`;
function applyLabels() {
  const box = document.getElementById('callouts');
  if (!box) return;
  // o enquadramento fica igual nos dois casos (corpo um pouco menor, laterais livres): ligar e desligar não faz o corpo
  // pular de tamanho, e o selo do cenário não cobre a cabeça
  B3.setInset(CL.COL - 10);
  if (labelsOn()) B3.setFrameHook(drawLabels); else { B3.setFrameHook(null); box.replaceChildren(); }
}
function labelKeep(p) { // músculos trabalhados: com séries na média recente ou com alguma variação simulada
  return new Set(Object.entries(p.sim.muscles).filter(([m, r]) => MUSCLES[m] && ((p.avg[m] || 0) > 0 || r.p50.some((x) => Math.abs(x) >= 0.001))).map(([m]) => m));
}
/* ---------- escaneamento ao abrir (pedido do André, 17/11/2026) ---------- */
// Como em Recuperar: uma faixa de luz percorre o corpo e os músculos ganham a cor da cabeça aos pés; só depois as
// etiquetas entram, uma a uma de cima para baixo, com o número contando, e os números dos cartões aparecem contando.
// Só com as animações do app ligadas (html.motion, que já respeita "reduzir movimento") e com o 3D montado; sem 3D
// (mounted() nem roda) ou sem animação, tudo aparece direto.
const SCAN_ORDER = ['pescoco', 'trapezio', 'ombros', 'peito', 'costas', 'biceps', 'triceps', 'antebraco', 'abdomen', 'lombar', 'gluteos', 'abdutores', 'adutores', 'quadriceps', 'posterior', 'panturrilha'];
const LABEL_STEP = 130; // ms entre uma etiqueta e a seguinte
const COUNT_MS = 650; // duração da contagem de cada número
const CARD_VALS = '#mgrafico .mtrend b, #mgrafico .mdval b';
let reveal = null; // null = valores normais; 'hide' = escaneando (sem etiquetas); { t0 } = etiquetas entrando
let scanRun = 0;
let wasHere = false; // a tela Corpo já estava aberta (redesenho) ou acabou de abrir (escaneia)
let scanPending = false;
if (typeof window !== 'undefined') window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/corpo')) wasHere = false; });
const motionOn = () => typeof document !== 'undefined' && document.documentElement.classList.contains('motion');
const easeOut = (k) => 1 - (1 - k) ** 3;

/** Texto com o número multiplicado por k (0..1), no mesmo formato ("+5,8%", "33,5 cm", "−2 kg"). */
export function scaleNumText(txt, k) {
  const m = String(txt).match(/\d+(?:,\d+)?/); if (!m) return txt;
  const dec = m[0].includes(',') ? m[0].split(',')[1].length : 0;
  const v = Number(m[0].replace(',', '.')) * k;
  return txt.slice(0, m.index) + v.toFixed(dec).replace('.', ',') + txt.slice(m.index + m[0].length);
}
function countUp(el, delay = 0) {
  const txt = el.textContent; const t0 = performance.now() + delay;
  const step = (now) => {
    if (!el.isConnected) return;
    const k = Math.max(0, Math.min(1, (now - t0) / COUNT_MS));
    el.textContent = k >= 1 ? txt : scaleNumText(txt, easeOut(k));
    if (k < 1) requestAnimationFrame(step);
  };
  el.textContent = scaleNumText(txt, 0);
  requestAnimationFrame(step);
}

function scanIn(p, t) {
  const wrap = document.querySelector('.b3dwrap'); if (!wrap) return;
  const run = ++scanRun; const live = () => run === scanRun && wrap.isConnected;
  const full = colorsAt(p, t);
  const cards = [...document.querySelectorAll(CARD_VALS)];
  cards.forEach((el) => el.classList.add('cval-hide'));
  reveal = 'hide';
  B3.setColors({});
  const bar = document.createElement('div'); bar.className = 'scanbar'; wrap.appendChild(bar);
  const order = SCAN_ORDER.filter((m) => full[m]);
  const step = Math.max(110, Math.min(220, 1500 / Math.max(1, order.length))); const acc = {};
  const total = 350 + order.length * step + 250; bar.style.setProperty('--dur', `${total}ms`);
  order.forEach((m, i) => setTimeout(() => { if (!live()) return; acc[m] = full[m]; B3.setColors({ ...acc }); }, 350 + i * step));
  setTimeout(() => {
    bar.remove();
    if (!live()) { reveal = null; return; }
    B3.setColors(full);
    reveal = { t0: performance.now() };
    cards.forEach((el, i) => { el.classList.remove('cval-hide'); countUp(el, i * LABEL_STEP); });
    const pump = () => { // o 3D só desenha quando pedem: mantém os quadros enquanto as etiquetas entram
      if (run !== scanRun || !reveal || reveal === 'hide') return;
      if (labelsOn()) B3.setFrameHook(drawLabels);
      if (performance.now() - reveal.t0 < 16 * LABEL_STEP + COUNT_MS + 100) requestAnimationFrame(pump);
      else { reveal = null; if (labelsOn()) B3.setFrameHook(drawLabels); }
    };
    requestAnimationFrame(pump);
  }, total);
}

function drawLabels() {
  const box = document.getElementById('callouts'); const el = document.querySelector('.b3d');
  if (!box || !el || !cur) return;
  const w = el.clientWidth; const h = el.clientHeight;
  const list = CL.anchorList(B3.currentSide(), cur.keep);
  // a coluna da direita começa abaixo dos botões (girar, % e cm), para eles não cobrirem as etiquetas
  const btns = [...el.parentElement.querySelectorAll('.rot, .pct')];
  const below = Math.max(0, btns.reduce((y, b) => Math.max(y, b.offsetTop + b.offsetHeight), 0) - el.offsetTop); // offsetTop é medido no card; as etiquetas, no 3D (que pode estar deslocado para baixo)
  let vis = CL.layout(list, B3.projectAnchors(list), w, h, { r: below ? below + 26 : 0 });
  // escaneando: nenhuma etiqueta; depois, uma a uma de cima para baixo, com o número contando
  const kOf = new Map();
  if (reveal === 'hide') vis = [];
  else if (reveal) {
    const dt = performance.now() - reveal.t0;
    const ord = [...vis].sort((a, b) => a.ly - b.ly || a.lx - b.lx);
    ord.forEach((v, i) => kOf.set(v.m, (dt - i * LABEL_STEP) / COUNT_MS));
    vis = vis.filter((v) => kOf.get(v.m) > 0);
  }
  const k = (m) => (kOf.has(m) ? easeOut(Math.min(1, kOf.get(m))) : 1);
  const { p, t } = cur;
  const info = labelInfo(p, t);
  CL.draw(box, vis, (m) => { const x = info(m); return x && { ...x, pct: scaleNumText(x.pct, k(m)) }; }, w, h);
}
/** Texto de cada etiqueta na semana t, na unidade escolhida (% ou cm): { name, pct, color }, ou null sem dado. Tela e cartão. */
function labelInfo(p, t) {
  const cm = labelUnit() === 'cm';
  const weights = REF ? A.muscleWeights(REF) : {};
  return (m) => {
    const r = p.sim.muscles[m]; if (!r) return null;
    if (!cm) return { name: MUSCLES[m], pct: pct(r.p50[t]), color: changeColor(r.p50[t]) };
    const x = siteCm(p, t, m, weights);
    return x ? { name: x.name, pct: cmText(x.cm), color: changeColor(x.delta) } : null; // sem fita no local: sem etiqueta
  };
}
/** Etiquetas para o cartão de compartilhar: as mesmas da tela (se estiverem ligadas), com o ponto em fração do 3D. */
function shareLabels(p, t) {
  const el = document.querySelector('.b3d');
  if (!labelsOn() || !el || !cur) return [];
  const w = el.clientWidth; const h = el.clientHeight; if (!w || !h) return [];
  const list = CL.anchorList(B3.currentSide(), cur.keep);
  const info = labelInfo(p, t);
  return CL.layout(list, B3.projectAnchors(list), w, h).filter((v) => v.alpha > 0.3).map((v) => {
    const x = info(v.m); return x && { col: v.col, nx: v.ax / w, ny: v.ay / h, name: x.name, val: x.pct, color: x.color };
  }).filter(Boolean);
}


const SEG_NAMES = { upperArmR: 'Braço D', upperArmL: 'Braço E', forearmR: 'Antebraço D', forearmL: 'Antebraço E', thighR: 'Coxa D', thighL: 'Coxa E', calfR: 'Panturrilha D', calfL: 'Panturrilha E', chest: 'Tórax', neck: 'Pescoço' };
function segmentNotes() {
  if (!REF) return '';
  const f = A.segmentFactors(body().measures, body().profile, REF, { base: refMeasure() });
  return Object.entries(SEG_NAMES).map(([k, n]) => {
    const x = f[k];
    if (x.unscaled) return `<li>${n}: não escala no avatar feminino (a fita de peito passa sobre a mama; o modelo mede só músculo)</li>`;
    if (x.missing) return `<li>${n}: sem medida (proporção do modelo)</li>`;
    const d = x.k === 1 ? 'igual ao modelo' : `${x.k > 1 ? '+' : '−'}${fmt(Math.abs(Math.round((x.k - 1) * 1000) / 10))}% de raio`;
    return `<li>${n}: ${d} · ${fmt(x.cm)} cm (${esc(B.SOURCES[x.source])}), ${esc(x.fat)}${x.mirrored ? ', copiado do outro lado' : ''}${x.clamped ? ', no limite' : ''}</li>`;
  }).join('');
}

// Diagnóstico da calibração: cada par de medições, se ajustou a simulação ou por que não ajustou.
function calibBox(p) {
  const items = (p.checks || []).map((c) => `<li class="${c.code === 'ok' ? 'ok' : 'no'}"><span aria-hidden="true">${c.code === 'ok' ? '✓' : '✗'}</span> ${esc(P.checkText(c, dlong))}</li>`).join('');
  const n = p.obs.length;
  const head = n ? `Calibrada por ${n} ${n === 1 ? 'par' : 'pares'} de medições` : 'Ainda sem calibração pelas suas medidas';
  return `<div class="calib" id="calib"><b>${head}</b> <small class="muted">(simulação da tela Corpo)</small>
    ${items ? `<ul>${items}</ul>` : '<p class="hint">Nenhuma medição de braço, coxa ou massa muscular ainda.</p>'}
    <p class="hint">Calibra: duas medições da mesma origem, com 4 semanas ou mais entre elas, depois do começo do treino (fita e avaliação precisam da dobra do local). O avatar parte da medição de referência (a primeira de fita); calibrar ajusta o ritmo de crescimento da simulação, que leva o corpo dali até a semana escolhida.</p></div>`;
}

/** Sem medição de fita: o avatar fica com as proporções do modelo, sem % e sem cm (pedido do André, 15/11/2026). */
function noRefCard() {
  const fallback = bodyMap({ fill: () => 'var(--mzero)', side: 'both' });
  const off = (u, txt, label) => `<button class="icon big pct off${u === 'cm' ? ' cmb' : ''}" data-action="c-need" data-u="${u}" aria-disabled="true" aria-label="${label} (precisa das medidas de fita)">${txt}</button>`;
  return `<section class="card"><h3>Sua evolução</h3>
    <div class="b3dwrap"><div class="b3d" data-cfg="${esc(JSON.stringify({ colors: {}, side: 'front' }))}">${fallback}</div>
      ${off('pct', '%', 'Porcentagens no corpo')}${off('cm', 'cm', 'Medidas estimadas no corpo')}
      <div class="cballoon" id="cballoon" role="status" hidden></div>
      <button class="icon big rot" data-action="rot3d" aria-label="Girar corpo">${ic('swap')}</button></div>
    <div class="needref"><b>Faltam as medidas de fita</b>
      <p class="hint">Sem elas, o avatar fica com as proporções do modelo e não mostra a evolução em % nem em cm. A primeira medição de fita vira o seu "Antes"; a bioimpedância pode entrar também, mas sozinha não basta.</p>
      <a class="btn small primary" href="#/corpo/medida">+ Medidas de fita</a></div></section>`;
}

/** Botão Antes ou Depois: aceso quando a barra está na região dele; embaixo, a semana guardada na memória. */
function cmpBtn(p, k) {
  const on = regiao(p, view.t) === k; const i = memIdx(p, k); const vazio = i === hojeIdx(p);
  return `<button class="cpill${on ? ' on' : ''}" data-action="c-cmp" data-k="${k}" aria-pressed="${on}"${vazio ? ' disabled' : ''}><b>${k === 'antes' ? 'Antes' : 'Depois'}</b><small>${vazio ? '—' : `semana de ${semCurta(p.dateOf(i))}`}</small></button>`;
}

function projectionCard() {
  const st = ctx.st();
  if (!refMeasure()) return noRefCard();
  const p = getProj();
  const fallback = bodyMap({ fill: () => 'var(--mzero)', side: 'both' });
  const cfg = { colors: p ? colorsAt(p, view.t) : {}, side: 'front' };
  const t0 = p ? view.t : 0;
  const on = labelsOn(); const unit = labelUnit();
  const hasCm = !!p?.anchor && Object.keys(CM_SITES).some((m) => siteCm(p, 0, m));
  const pOn = on && (unit === 'pct' || !hasCm); const cOn = on && unit === 'cm' && hasCm;
  const over = p ? `<div class="callouts" id="callouts" aria-hidden="true"></div><div class="cbadge" id="cbadge">${badge(p, t0)}</div>
    <button class="icon big pct${pOn ? ' on' : ''}" data-action="c-labels" data-u="pct" aria-pressed="${pOn}" aria-label="Porcentagens no corpo">%</button>
    ${hasCm ? `<button class="icon big pct cmb${cOn ? ' on' : ''}" data-action="c-labels" data-u="cm" aria-pressed="${cOn}" aria-label="Medidas estimadas no corpo">cm</button>` : ''}
    <button class="icon big shr" data-action="c-share" aria-label="Compartilhar imagem do corpo">${ic('share')}</button>` : '';
  const fig = `<div class="b3dwrap"><div class="b3d" data-cfg="${esc(JSON.stringify(cfg))}">${fallback}</div>${over}
    <button class="icon big rot" data-action="rot3d" aria-label="Girar corpo">${ic('swap')}</button></div>`;
  if (!p) {
    return `<section class="card"><h3>Sua evolução</h3>${fig}
      <p class="hint">${st.sessions.length ? '' : 'Registre treinos (ou importe o histórico) para ver a evolução. '}</p></section>`;
  }
  const pos = (i) => `${(i / Math.max(1, p.n - 1)) * 100}%`;
  // a explicação fica atrás do "?" (pedido do André, 16/11/2026: menos texto na tela)
  const help = `Objetivo do perfil (${esc(B.GOALS[p.goal])}): ${GOAL_NOTE[p.goal]}. Para mudar, toque em Objetivo, abaixo dos botões.<br><br>Manter = o ritmo das suas últimas 4 semanas. Mais volume = 30% a mais de séries, todas perto da falha. Pausa = parar de treinar${p.goal === 'definicao' ? ' (na Definição, a perda começa na primeira semana)' : ''}. O corpo não mostra perda de gordura.<br><br>Referência (marca "ref." na barra; é dela que saem as % e os cm): a primeira medição de fita, de ${dlong(p.anchor.date)} (${esc(B.SOURCES[p.anchor.source])}).
      ${p.estimatedWeeks === 1 ? 'A primeira semana (sem registro no app) repete a média das suas primeiras semanas registradas.' : p.estimatedWeeks ? `As ${p.estimatedWeeks} primeiras semanas (sem registro no app) repetem a média das suas primeiras semanas registradas.` : ''}<br><br>Antes e Depois lembram a última semana em que você soltou a barra antes e depois de hoje.<br><br>${AVISO_TXT} Detalhes do cálculo em Ajustes.`;
  return `<section class="card"><h3>Sua evolução</h3>
    ${fig}
    <div class="legend"><span><i style="background:${LOSS}"></i>Menor</span><span><i style="background:${skin().base}"></i>Igual</span><span><i style="background:${heatColor(1, skin())}"></i>Maior</span><small class="muted">que na referência</small></div>
    <label class="tl"><span id="tlLabel">${esc(timeLabel(p, view.t))}</span>
      <input type="range" id="tl" min="0" max="${p.n - 1}" step="1" value="${view.t}" aria-label="Linha do tempo" style="--a:${pos(p.anchorIdx)};--h:${pos(p.nPast - 1)}"></label>
    <div class="tlmarks"><small>${dshort(p.start)}</small><small class="m" style="left:${pos(p.anchorIdx)}">ref.</small><small class="r">+${p.horizon} sem.</small></div>
    <div class="cmpbar">
      ${cmpBtn(p, 'antes')}
      <button class="choje${regiao(p, view.t) === 'hoje' ? ' on' : ''}" data-action="c-hoje" aria-pressed="${regiao(p, view.t) === 'hoje'}" aria-label="Voltar para hoje"><i aria-hidden="true"></i>Hoje</button>
      ${cmpBtn(p, 'depois')}</div>
    <div class="scenrow"><div class="seg">${Object.entries(SCEN).map(([k, v]) => `<button class="${view.scenario === k ? 'on' : ''}" data-action="c-scen" data-k="${k}">${v}</button>`).join('')}</div>
      <button class="qhelp" data-action="c-help" aria-expanded="false" aria-controls="qtip" aria-label="Como ler a evolução">?</button></div>
    <a class="cgoal" href="#/ajustes/perfil">Objetivo: <b>${esc(B.GOALS[p.goal])}</b>${ic('right')}</a>
    <div class="qtip" id="qtip" role="note" hidden>${help}</div>
  </section>`;
}

function methodCard() {
  return `<details class="card"><summary><b>Corpo: como calculamos (e o que não sabemos)</b></summary>
    <p class="hint">Avatar: cada segmento engrossa ou afina em volta do próprio eixo, comparando a sua circunferência muscular (fita menos a dobra cutânea), dividida pela altura, com a do modelo 3D (corpo de outra pessoa; altura do modelo ${REF ? fmt(REF.statureMm / 10) : '...'} cm). ${refKey === 'F' ? 'O modelo feminino tem coxas mais finas que as de uma mulher comum; a coxa dele é comparada com a de uma mulher típica (estimativa), para medidas típicas não engrossarem as pernas.' : 'Como o modelo masculino tem braços grandes, num homem comum o braço sai mais fino que o do modelo; isso é esperado.'} Limite de −${Math.round((1 - A.K_MIN) * 100)}% a +${Math.round((A.K_MAX - 1) * 100)}%. A forma de cada músculo não muda, só a espessura. Cintura e quadril não escalam o corpo porque são quase só gordura.</p>
    <ul class="hint">${segmentNotes()}</ul>
    <p class="hint">Simulação: a cada semana, as séries efetivas de cada músculo geram crescimento com retornos decrescentes; 200 cenários com parâmetros diferentes formam a faixa. Suposições:</p>
    <ul class="hint">${G.ASSUMPTIONS.map((a) => `<li><b>${esc(a.what)}</b>: ${esc(a.value)}. Confiança ${a.conf}. ${a.src ? esc(a.src) : 'Estimativa sem fonte direta.'}</li>`).join('')}</ul>
  </details>`;
}

/** Chamado por app.js depois que o 3D foi montado nesta tela. */
export function mounted() {
  const p = refMeasure() ? getProj() : null; // sem fita: forma do modelo, sem crescimento simulado
  const t = p ? view.t ?? 0 : 0;
  B3.setShape(shapeAt(p, t));
  const scan = scanPending && motionOn();
  if (!p || !document.getElementById('callouts')) { scanPending = false; reveal = null; return; }
  cur = { p, t, keep: labelKeep(p) };
  if (scan && !REF && refLoading) { holdForRef(); applyLabels(); return; } // escaneia quando a referência chegar
  scanPending = false;
  if (scan) scanIn(p, t); else { scanRun++; reveal = null; }
  applyLabels();
}

/**
 * 1ª entrada (19/11/2026): a referência do modelo ainda está chegando. Quando chegar, a tela é redesenhada (com os
 * valores certos) e só então escaneia; até lá, corpo sem cores, sem etiquetas e números dos cartões ocultos. Antes, o
 * escaneamento começava e o redesenho o cortava no meio (no aparelho, só escaneava ao sair e voltar).
 * Se a referência falhar, escaneia sem ela.
 */
function holdForRef() {
  const run = ++scanRun;
  document.querySelectorAll(CARD_VALS).forEach((el) => el.classList.add('cval-hide'));
  reveal = 'hide';
  B3.setColors({});
  refLoading.finally(() => { if (run === scanRun && scanPending && !REF) mounted(); });
}

/** Acende o botão da região onde a barra está e atualiza a semana guardada embaixo de Antes e Depois. */
function syncCmp(p = getProj()) {
  if (!p) return; const r = regiao(p, view.t);
  document.querySelectorAll('[data-action=c-cmp], [data-action=c-hoje]').forEach((b) => {
    const k = b.dataset.k || 'hoje'; const on = k === r; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
    if (k === 'hoje') return;
    const i = memIdx(p, k); const vazio = i === hojeIdx(p); b.disabled = vazio;
    const s = b.querySelector('small'); if (s) s.textContent = vazio ? '—' : `semana de ${semCurta(p.dateOf(i))}`;
  });
}

/** Cartão de compartilhar do corpo: foto do 3D como está na tela (giro, zoom e semana), estado e legenda das cores. */
function shareCard(p, t) {
  const d = new Date(p.dateOf(t));
  const tag = t === p.anchorIdx ? 'Referência' : t >= p.nPast ? `Projeção: ${SCEN[p.scenario].toLowerCase()}` : t === p.nPast - 1 ? 'Hoje' : 'Histórico';
  const sem = `Semana de ${d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}`;
  return { photo: true, kicker: 'Meu corpo', title: tag, sub: t >= p.nPast ? `${sem} · estimativa` : sem,
    avatar: { snap: () => B3.snapshot({ w: 900, keepView: true }) }, labels: shareLabels(p, t),
    legend: { items: [[LOSS, 'Menor'], [skin().base, 'Igual'], [heatColor(1, skin()), 'Maior']], note: 'que na referência' },
    foot: ctx.levelFoot?.() || '' };
}

function refresh() { // atualiza sem remontar a tela (mantém o 3D)
  const p = getProj();
  if (!p) return;
  const t = view.t;
  B3.setShape(shapeAt(p, t));
  B3.setColors(colorsAt(p, t));
  const lbl = document.getElementById('tlLabel'); if (lbl) lbl.textContent = timeLabel(p, t);

  const bd = document.getElementById('cbadge'); if (bd) bd.innerHTML = badge(p, t);
  cur = { p, t, keep: cur?.p === p ? cur.keep : labelKeep(p) };
}

if (typeof document !== 'undefined') {
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'tl') return;
    view.t = +e.target.value;
    syncCmp();
    refresh();
  });
  document.addEventListener('change', (e) => { // a barra foi solta: a semana vira a memória do botão daquela região
    if (e.target.id !== 'tl') return;
    const p = getProj(); if (!p) return;
    guardaMem(p, +e.target.value); syncCmp(p);
  });
}

function historyRows(list) {
  return [...list].reverse().map((m) => {
    const n = Object.keys(m.v).length;
    const vals = B.FIELDS.filter((f) => m.v[f.k] != null).slice(0, 6).map((f) => `${f.label} ${fmt(m.v[f.k])}${f.unit === '%' ? '%' : ''}`).join(' · ');
    const more = n - 6;
    return `<div class="hrow"><a class="grow" href="#/corpo/medida/${encodeURIComponent(m.id)}"><b>${dlong(m.date)}</b> <small class="muted">${esc(B.SOURCES[m.source])} · ${n} ${n === 1 ? 'medida' : 'medidas'}</small>
      <small class="muted">${esc(vals)}${more > 0 ? ` e mais ${more}` : ''}</small></a>
      <button class="icon small" data-action="m-del" data-id="${esc(m.id)}" aria-label="Excluir medição">${ic('x')}</button></div>`;
  }).join('');
}

/**
 * Painel "Suas medidas" (ASCENT 1.0): quando foi a última medição e quando vale a próxima (o protocolo pede 4 semanas),
 * a lista por região (js/medidas-grafico.js) e o histórico. Juntou os antigos "Evolução das medidas" e "Últimas medidas".
 */
function measuresPanel(list) {
  const head = '<div class="row mdhead"><h3 class="grow">Suas medidas</h3><a class="btn small primary" href="#/corpo/medida">+ Medição</a></div>';
  if (!list.length) return `<section class="card mdpanel" id="cmed">${head}<div class="empty small">Nenhuma medição ainda. Comece pela avaliação mais recente.</div></section>`;
  const c = MG.cadence(list);
  const when = c.days === 0 ? 'hoje' : c.days === 1 ? 'ontem' : `há ${c.days} dias`;
  const next = c.due ? '<b>Já dá para medir de novo</b>' : `Próxima em <b>${c.left} ${c.left === 1 ? 'dia' : 'dias'}</b>`;
  return `<section class="card mdpanel" id="cmed">${head}
    <div class="mdcad${c.due ? ' due' : ''}"><div class="row"><small>Última ${when} · ${new Date(c.last).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</small><small class="mdnext">${next}</small></div>
      <div class="xpbar sm" role="img" aria-label="${c.days} de ${MG.MEASURE_EVERY_DAYS} dias até a próxima medição"><i style="width:${Math.round(c.pct * 100)}%"></i></div></div>
    ${MG.card(list)}
    <details class="mhist" id="mhist" ${open.mhist ? 'open' : ''}><summary>Histórico de medições <small>(${list.length})</small></summary>
      <div class="mhrows">${historyRows(list)}</div></details></section>`;
}

const SEX_OPT = [['', '–'], ['M', 'Masculino'], ['F', 'Feminino']];
function profileCard(p) {
  const obr = US.obrigatorio(); // com o envio de dados de uso ligado, nome, telefone e e-mail são obrigatórios (nunca vazios)
  const preso = obr && !!ctx?.emailPreso?.(); // 06/12/2026: o e-mail da conta com CPF só o André troca
  return `<section class="card" id="cperfil"><h2>Perfil</h2>
    <div class="pgrid">
      <label class="field">Nome${obr ? ' <small class="req">obrigatório</small>' : ''}<input class="cfield" name="name" autocomplete="name" maxlength="40" value="${esc(p.name || '')}"${obr ? ' required' : ''}></label>
      <label class="field">Telefone com DDD${obr ? ' <small class="req">obrigatório</small>' : ''}<input class="cfield" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="(11) 91234-5678" value="${esc(US.telefoneBonito(p.phone || ''))}"${obr ? ' required' : ''}></label>
      <label class="field pwide">E-mail${obr ? ' <small class="req">obrigatório</small>' : ''}<input class="cfield" name="email" type="email" inputmode="email" autocomplete="email" maxlength="80" placeholder="Seu melhor e-mail" value="${esc(p.email || '')}"${obr ? ' required' : ''}${preso ? ' readonly' : ''}></label>
      ${preso ? `<div class="pwide usopreso"><small>${esc(US.TEXTO_PRESO)}</small><button class="btn small ghost" type="button" data-action="whats-email">Pedir pelo WhatsApp</button></div>` : ''}
      <label class="field">Como quer ser chamado<input class="cfield" name="nick" autocomplete="nickname" maxlength="20" value="${esc(p.nick || '')}"></label>
      <label class="field">Altura (cm)<input class="num wide" inputmode="decimal" name="heightCm" value="${fmt(p.heightCm)}"></label>
      <label class="field">Ano de nascimento<input class="num wide" inputmode="numeric" name="birthYear" value="${p.birthYear ?? ''}"></label>
      <label class="field">Avatar${SEL.lista({ attrs: 'name="sex"', options: SEX_OPT, value: p.sex || '', title: 'Avatar' })}</label>
      <label class="field">Treina desde${SEL.data({ name: 'trainingSince', value: p.trainingSince ? B.dateInput(p.trainingSince) : '', max: B.dateInput(Date.now()), title: 'Treina desde', optional: true })}</label>
      <label class="field">Objetivo${SEL.lista({ attrs: 'name="goal"', options: Object.entries(B.GOALS), value: p.goal, title: 'Objetivo' })}</label>
    </div>
    <p class="hint">O objetivo muda a projeção do "Depois" na tela Corpo. Como o app não sabe o que você come, ele entra como suposição de dieta: Hipertrofia usa o ganho inteiro; Recomposição, de 50% a 100%; Definição, de 0% a 40%, sem perda enquanto você treina.</p>
    ${obr ? '<p class="hint">Nome, telefone e e-mail são os do seu cadastro: o André os recebe, só para pesquisa e teste de uso, e uma mudança aqui é enviada a ele. Não podem ficar vazios.</p>' : ''}
    <button class="btn block primary" data-action="p-save">Salvar perfil</button></section>`;
}

/** Perfil (22/11/2026: saiu do Corpo e foi para Ajustes > Perfil): nome, como quer ser chamado, altura, ano de
 *  nascimento, avatar, treina desde e objetivo. Salvar continua sendo a ação p-save, daqui. */
export const profileForm = () => `<form id="pform" onsubmit="return false">${profileCard(body().profile)}</form>`;

// Grupo retrátil da tela Corpo (Histórico de medições): fechado por padrão (pedido do André, 16/11/2026); quem abriu
// continua aberto enquanto o app estiver aberto.
const open = { mhist: false };
/** Aba da tela Corpo (22/11/2026): 'evo' (Evolução, inteira na tela) ou 'med' (Medidas). */
let ctab = 'evo';
if (typeof document !== 'undefined') {
  document.addEventListener('toggle', (e) => { if (e.target?.id in open) open[e.target.id] = e.target.open; }, true);
  // telefone do perfil: a máscara (11) 91234-5678 aparece enquanto a pessoa digita
  document.addEventListener('input', (e) => { const t = e.target; if (t?.matches?.('#pform input[name=phone]')) t.value = US.telefoneBonito(t.value); });
}

/**
 * Textos e dados técnicos do Corpo, cada um num grupo retrátil, para a tela Ajustes (pedido do André, 16/11/2026):
 * protocolo de medição, método e suposições, calibração e o aviso de que a projeção é estimativa.
 */
export function techHtml() {
  if (!ctx) return '';
  loadRef();
  const p = refMeasure() ? getProj() : null;
  return `<details class="card"><summary><b>Corpo: como medir (protocolo)</b></summary><ol class="hint">${B.PROTOCOL.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
      <p class="hint">Cada valor mostra de onde veio. Tendência só é comparada dentro da mesma origem: avaliação profissional, bioimpedância e fita própria medem em pontos e métodos diferentes, então cada uma tem o seu gráfico (o peso junta todas, porque é o mesmo número em qualquer balança). Mudanças menores que 1 cm entre duas medições de fita podem ser só erro de medida. A bioimpedância varia com a água do corpo, o horário e a alimentação: olhe a tendência de vários meses.</p></details>
    ${methodCard()}
    <details class="card"><summary><b>Corpo: calibração da simulação</b></summary>${p ? calibBox(p) : '<p class="hint">Sem medição de fita ou sem treino registrado, ainda não há simulação para calibrar.</p>'}</details>
    <details class="card"><summary><b>Corpo: projeção estimada, não é medição</b></summary><p class="hint">${AVISO_TXT}</p></details>`;
}

function home() {
  const b = body();
  loadRef();
  if (!wasHere) { scanPending = true; wasHere = true; } // abriu agora (não é redesenho): escaneia depois de montar o 3D
  const tb = (k, t) => `<button class="${ctab === k ? 'on' : ''}" data-action="c-tab" data-k="${k}" aria-pressed="${ctab === k}">${t}</button>`;
  const head = `<div class="phead"><header class="top"><h1>Corpo</h1><a class="icon" href="#/ajustes" aria-label="Ajustes">${ic('gear')}</a></header>
    <div class="seg cseg">${tb('evo', 'Evolução')}${tb('med', 'Medidas')}</div></div>`;
  return ctab === 'med' ? `${head}${measuresPanel(b.measures)}` : `${head}<div class="cfit fitpage">${projectionCard()}</div>`;
}

/* ---------- formulário de medição (ASCENT 1.0): seções por região, pares D/E na mesma linha, o valor anterior da
   mesma origem ao lado de cada campo e a diferença aparecendo enquanto se digita. Os nomes dos campos não mudaram. ---------- */

// Origem em botões (era uma lista): o nome curto e o que ela é.
const SRC_OPT = { fita: ['Fita própria', 'Você mesmo mede'], avaliacao: ['Avaliação', 'Profissional: dobras e fita'], inbody: ['Bioimpedância', 'InBody'], outro: ['Outro', 'Outra origem'] };
const ROW_LABEL = { leanTrunk: 'Massa magra do tronco' };
const filled = (v) => v != null && String(v).trim() !== '';

function inputHtml(f, d, prev, aria) {
  return `<span class="mfin"><input class="num" inputmode="decimal" name="${f.k}" value="${esc(d[f.k] ?? '')}"${prev ? ` data-prev="${prev.v}"` : ''}${aria ? ` aria-label="${esc(aria)}"` : ''}></span>`;
}
function fieldRow(k, d, prevOf) {
  const f = B.FIELD[k]; const err = formErrors[k]; const prev = prevOf(k);
  return `<label class="field mfrow${err ? ' bad' : ''}"><span class="mfl"><b>${esc(ROW_LABEL[k] || f.label)}</b> <span class="u">${f.unit}</span>
      ${f.hint ? `<small>${esc(f.hint)}</small>` : ''}${prev ? `<small class="mfprev">anterior ${fmt(prev.v)} <b class="mfd">${MG.deltaText(d[k], prev.v)}</b></small>` : ''}${err ? `<small class="err">${esc(err)}</small>` : ''}</span>
    ${inputHtml(f, d, prev)}</label>`;
}
function pairRow([title, r, l], d, prevOf) {
  const side = (k, s, name) => {
    const f = B.FIELD[k]; const prev = prevOf(k);
    return `<label class="field mfside${formErrors[k] ? ' bad' : ''}"><i>${s}${prev ? ` <b class="mfd">${MG.deltaText(d[k], prev.v)}</b>` : ''}</i>${inputHtml(f, d, prev, `${title}, lado ${name} (${f.unit})`)}${prev ? `<small class="mfprev">ant. ${fmt(prev.v)}</small>` : ''}</label>`;
  };
  const f = B.FIELD[r];
  const errs = [[r, 'D'], [l, 'E']].filter(([k]) => formErrors[k]).map(([k, s]) => `<small class="err">${s}: ${esc(formErrors[k])}</small>`).join('');
  return `<div class="mfrow mfpair"><span class="mfl"><b>${esc(title)}</b> <span class="u">${f.unit}</span>${f.hint ? `<small>${esc(f.hint)}</small>` : ''}</span>
    <span class="mfsides">${side(r, 'D', 'direito')}${side(l, 'E', 'esquerdo')}</span>${errs ? `<span class="mferrs">${errs}</span>` : ''}</div>`;
}
const countText = (n) => `${n} ${n === 1 ? 'medida preenchida' : 'medidas preenchidas'}`;

// Cadastro inicial (pedido do André, 15/11/2026): depois da tela de boas-vindas, as medidas de fita, a altura e o
// avatar. A fita é o que dá ao avatar as suas proporções e a evolução em % e cm; dá para pular.
const FIRST = 'inicio';

function form(id) {
  const first = id === FIRST;
  if (first) id = null;
  const m = id ? body().measures.find((x) => x.id === id) : null;
  if (id && !m) return '<div class="empty">Medição não encontrada.</div><a class="btn block" href="#/corpo">Voltar</a>';
  const pf = body().profile || {};
  const d = formDraft || (m ? { id: m.id, date: B.dateInput(m.date), source: m.source, note: m.note || '', ...Object.fromEntries(Object.entries(m.v).map(([k, v]) => [k, fmt(v)])) }
    : { date: B.dateInput(Date.now()), source: 'fita', ...(first ? { heightCm: fmt(pf.heightCm), sex: pf.sex || '', ...(ctx.pesoInicial?.() > 0 ? { weight: fmt(ctx.pesoInicial()) } : {}) } : {}) });
  const src = B.SOURCES[d.source] ? d.source : 'fita';
  // valor anterior de cada campo: a medição mais recente da MESMA origem (o peso vale de qualquer uma), fora a que está sendo editada
  const others = body().measures.filter((x) => x.id !== d.id && (!m || x.date < m.date));
  const prevOf = (k) => B.latest(others, k, { source: MG.MERGED.has(k) ? null : src });
  const lastSame = others.filter((x) => x.source === src).reduce((a, x) => (!a || x.date > a.date ? x : a), null);
  const opened = MG.FORM_OPEN[src] || [];
  let total = 0;
  const groups = MG.FORM_SECTIONS.map((s) => {
    const keys = MG.sectionKeys(s);
    const n = keys.filter((k) => filled(d[k])).length; total += n;
    const isOpen = n > 0 || opened.includes(s.id) || keys.some((k) => formErrors[k]);
    return `<details class="card mfgrp" data-g="${s.id}" ${isOpen ? 'open' : ''}><summary><b>${s.title}</b><small class="mfcount${n ? ' has' : ''}">${n} de ${keys.length}</small></summary>
      ${s.rows.map((r) => (Array.isArray(r) ? pairRow(r, d, prevOf) : fieldRow(r, d, prevOf))).join('')}</details>`;
  }).join('');
  const intro = first ? `<section class="card firstm"><b>Suas medidas iniciais</b>
      <p class="hint">Com a fita (peito, braços, antebraços, coxas, panturrilhas e pescoço) e a sua altura, o avatar ganha as suas proporções, e esta primeira medição vira o seu "Antes": daqui para a frente o app mostra quanto cada parte mudou, em % e em cm. Se tiver bioimpedância, lance depois em Corpo > + Medição; ela sozinha não basta.</p>
      <div class="pgrid">
        <label class="field ${formErrors.heightCm ? 'bad' : ''}">Altura (cm)<input class="num wide" inputmode="decimal" name="heightCm" value="${esc(d.heightCm ?? '')}">${formErrors.heightCm ? `<small class="err">${esc(formErrors.heightCm)}</small>` : ''}</label>
        <label class="field">Avatar${SEL.lista({ attrs: 'name="sex"', options: SEX_OPT, value: d.sex || '', title: 'Avatar' })}</label>
      </div></section>` : '';
  const cmp = lastSame ? `Ao lado de cada campo, o valor anterior desta origem (${dlong(lastSame.date)}); a diferença aparece ao digitar.`
    : 'Primeira medição desta origem: ainda não há valor anterior para comparar.';
  return `<header class="top">${first ? '' : `<button class="icon" data-action="back" data-fb="#/corpo" aria-label="Voltar">${ic('left')}</button>`}<h1 class="grow">${first ? 'Cadastro: medidas' : m ? 'Editar medição' : 'Nova medição'}</h1></header>
    <form id="mform" onsubmit="return false">
      ${intro}
      <input type="hidden" name="id" value="${esc(d.id || '')}">
      ${first ? '<input type="hidden" name="first" value="1">' : ''}
      <section class="card mfwhen">
        <label class="field mfrow${formErrors.date ? ' bad' : ''}"><span class="mfl"><b>Data</b>${formErrors.date ? `<small class="err">${esc(formErrors.date)}</small>` : ''}</span>${SEL.data({ name: 'date', value: d.date, max: B.dateInput(Date.now()), title: 'Data da medição' })}</label>
        <h3>Origem</h3>
        <div class="mfsrc" role="radiogroup" aria-label="Origem">${Object.entries(SRC_OPT).map(([k, [t, sub]]) => `<button type="button" class="mfso${src === k ? ' on' : ''}" role="radio" aria-checked="${src === k}" data-action="m-src" data-k="${k}"><b>${t}</b><small>${sub}</small></button>`).join('')}</div>
        <input type="hidden" name="source" value="${src}">
        <p class="hint">Use uma origem por instrumento ou avaliador: a avaliação profissional e a fita própria medem em pontos diferentes.</p>
        <p class="hint mfcmp">${cmp}</p></section>
      ${groups}
      <section class="card"><label class="field col">Observação<textarea class="note" name="note" rows="2" maxlength="300">${esc(d.note || '')}</textarea></label></section>
      ${formErrors._ ? `<div class="card warnbox">${esc(formErrors._)}</div>` : ''}
      <div class="mfbar"><small id="mfn">${countText(total)}</small><button class="btn primary" data-action="m-save">Salvar medição</button></div>
      ${first ? '<button class="btn block ghost" data-action="m-skip">Pular por enquanto</button><p class="hint center">Sem as medidas de fita, o avatar fica sem a evolução em % e cm. Dá para lançar quando quiser, na aba Corpo.</p>' : ''}
    </form>`;
}

// enquanto se digita: a diferença para o valor anterior e as contagens (por seção e no botão de salvar)
if (typeof document !== 'undefined') {
  document.addEventListener('input', (e) => {
    const el = e.target; const f = el.closest?.('#mform'); if (!f) return;
    if (el.dataset.prev != null) { const out = el.closest('label')?.querySelector('.mfd'); if (out) out.textContent = MG.deltaText(el.value, el.dataset.prev); }
    let total = 0;
    f.querySelectorAll('.mfgrp').forEach((g) => {
      const ins = [...g.querySelectorAll('input.num')]; const n = ins.filter((i) => filled(i.value)).length; total += n;
      const c = g.querySelector('.mfcount'); if (c) { c.textContent = `${n} de ${ins.length}`; c.classList.toggle('has', n > 0); }
    });
    const out = f.querySelector('#mfn'); if (out) out.textContent = countText(total);
  });
}

/** Rota #/corpo[/medida[/id]] */
export function screen(arg = '') {
  const [a, id] = arg.split('/');
  if (a === 'medida') { if (id !== 'inicio') ctab = 'med'; return form(id ? decodeURIComponent(id) : null); } // ao salvar ou voltar, a tela abre na aba Medidas
  if (a === 'medidas' || a === 'evolucao') ctab = a === 'medidas' ? 'med' : 'evo'; // #/corpo/medidas e #/corpo/evolucao abrem direto na aba
  formErrors = {}; formDraft = null;
  return home();
}

const readForm = (sel) => Object.fromEntries(new FormData(document.querySelector(sel)).entries());

export const actions = {
  ...MG.actions,
  'c-scen'(btn) { // troca só os números e as cores: o 3D não é remontado, então o zoom e a semana escolhida ficam
    view.scenario = btn.dataset.k;
    document.querySelectorAll('[data-action=c-scen]').forEach((b) => b.classList.toggle('on', b === btn));
    // A barra da linha do tempo NUNCA muda ao trocar de cenário e não há aviso (pedidos do André). Antes de hoje os
    // cenários são iguais; quem quiser ver a diferença arrasta a barra para depois de "hoje".
    refresh();
  },
  'c-labels'(btn) { // % e cm: tocar no ligado desliga as etiquetas; tocar no outro troca a unidade (sem remontar o 3D)
    const st = ctx.st(); const u = btn.dataset.u === 'cm' ? 'cm' : 'pct';
    const was = labelsOn() && labelUnit() === u;
    st.settings.bodyLabels = !was;
    st.settings.bodyLabelUnit = u;
    ctx.save();
    document.querySelectorAll('[data-action=c-labels]').forEach((b) => { const on = !was && b.dataset.u === u; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    applyLabels();
  },
  'c-cmp'(btn) { // Antes ou Depois: a barra vai até a memória do botão
    const p = getProj(); if (!p) return;
    view.t = memIdx(p, btn.dataset.k === 'antes' ? 'antes' : 'depois');
    const tl = document.getElementById('tl'); if (tl) tl.value = String(view.t);
    syncCmp(p);
    refresh();
  },
  'c-need'(btn) { // % e cm desabilitados sem medida de fita: um balão explica (some sozinho)
    const bl = document.getElementById('cballoon'); if (!bl) return;
    bl.textContent = 'As medidas de fita são necessárias para ver a evolução. Lance a primeira em "+ Medidas de fita".';
    bl.style.top = `${btn.offsetTop + 4}px`;
    bl.hidden = false;
    clearTimeout(bl._t); bl._t = setTimeout(() => { bl.hidden = true; }, 4000);
  },
  'c-help'(btn) { // "?" abre e fecha a explicação da evolução
    const tip = document.getElementById('qtip'); if (!tip) return;
    tip.hidden = !tip.hidden; btn.setAttribute('aria-expanded', String(!tip.hidden));
  },
  'c-hoje'() { // volta a barra para a semana de hoje (estado atual)
    const p = getProj(); if (!p) return;
    view.t = hojeIdx(p);
    const tl = document.getElementById('tl'); if (tl) tl.value = String(view.t);
    syncCmp();
    refresh();
  },
  'c-share'() {
    const p = getProj(); if (!p) return;
    const t = view.t;
    ctx.share?.({ title: 'Compartilhar corpo', card: shareCard(p, t), img: 'meu-corpo-academinha.jpg' });
  },
  'm-skip'() { formErrors = {}; formDraft = null; ctx.go('#/treino'); },
  'm-src'(btn) { // troca a origem sem perder o que já foi digitado: muda as seções abertas e os valores anteriores
    if (!B.SOURCES[btn.dataset.k]) return;
    formDraft = { ...readForm('#mform'), source: btn.dataset.k };
    ctx.rerender();
  },
  'm-save'() {
    const input = readForm('#mform');
    const { value, errors } = B.parseMeasure(input);
    let prof = null;
    if (input.first) { // cadastro inicial: a fita é obrigatória (ou "Pular por enquanto"); altura e avatar vão para o perfil
      if (input.source === 'inbody') errors._ = 'No cadastro, use a fita (própria ou da avaliação). A bioimpedância entra depois, em Corpo > + Medição.';
      else if (value && !P.CIRC.some((k) => value.v[k] != null)) errors._ = 'Preencha pelo menos uma circunferência da fita (peito, braço, antebraço, coxa, panturrilha ou pescoço), ou toque em "Pular por enquanto".';
      const pr = B.parseProfile({ heightCm: input.heightCm, sex: input.sex });
      if (pr.value) prof = pr.value; else Object.assign(errors, pr.errors);
      if (!String(input.heightCm || '').trim()) errors.heightCm = 'Informe a altura: o avatar precisa dela para as proporções.';
    }
    if (!value || Object.keys(errors).length) { formErrors = errors; formDraft = input; ctx.rerender(); ctx.toast('Confira os campos marcados'); return; }
    const b = body();
    if (prof) b.profile = { ...b.profile, ...prof };
    b.measures = B.upsertMeasure(b.measures, value);
    MG.focusOn(value); // o gráfico de evolução já abre num campo da medição nova
    formErrors = {}; formDraft = null;
    ctx.save(); ctx.toast('Medição salva'); ctx.go('#/corpo');
  },
  async 'm-del'(btn) {
    const b = body();
    const m = b.measures.find((x) => x.id === btn.dataset.id);
    if (!m || !(await ctx.ask('Excluir medição?', `Medição de ${dlong(m.date)}. Ela fica guardada na lixeira do backup.`, { ok: 'Excluir' }))) return;
    b.trash = [...(b.trash || []), { ...m, deletedAt: Date.now() }];
    b.measures = B.removeMeasure(b.measures, m.id);
    ctx.save(); ctx.rerender(); ctx.toast('Medição excluída');
  },
  'c-tab'(b) { ctab = b.dataset.k === 'med' ? 'med' : 'evo'; if (location.hash !== '#/corpo') history.replaceState(null, '', '#/corpo'); ctx.rerender(); window.scrollTo(0, 0); },
  'p-save'() {
    const { value, errors } = B.parseProfile(readForm('#pform'), { obrigatorios: US.obrigatorio() });
    if (!value) { ctx.toast(Object.values(errors)[0]); return; }
    const salvar = () => {
      const b = body();
      b.profile = { ...b.profile, ...value };
      for (const k of ['name', 'nick', 'phone', 'email', 'heightCm', 'birthYear', 'trainingSince', 'sex']) if (!(k in value)) delete b.profile[k];
      ctx.save(); ctx.toast('Perfil salvo'); ctx.rerender();
      ctx.perfilMudou?.(); // nome, telefone ou e-mail novos vão à planilha do André
    };
    // e-mail preso ao CPF (06/12/2026): o campo já vem travado; se mudou mesmo assim, não salva
    if (US.obrigatorio() && ctx.emailPreso?.() && value.email !== US.emailLimpo(body().profile?.email)) { ctx.toast(US.TEXTO_PRESO); return; }
    // bloqueio de usuários (05/12/2026): com o envio de uso ligado, um e-mail novo só é salvo depois de confirmado com o código mandado a ele
    if (US.obrigatorio() && ctx.confirmarEmail && value.email && value.email !== US.emailLimpo(body().profile?.email)) {
      ctx.confirmarEmail(value.email).then((ok) => { if (ok) salvar(); else ctx.toast('E-mail não confirmado. Nada foi salvo.'); });
      return;
    }
    salvar();
  },
};
