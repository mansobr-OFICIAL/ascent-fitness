// "Criar rotina" visual (pedido do André, 17/11/2026): cartões grandes com ilustração animada e pouquíssimo texto, em vez de uma
// lista técnica. Todo caminho de criação pergunta a mesma coisa, nesta ordem: quantos exercícios por treino e quantos dias.
//   1. Criar: Automático, Wod, Cardio, Músculos, Modelo (e "Começar vazia" no rodapé).
//   2. Tipo de Wod: Por tempo, EMOM, AMRAP, Cardio (cada um com um "?" que explica em uma frase).
//   3. Assistente: [Cardio: onde, qual, como, quanto] > exercícios por treino > dias da semana > pronto.
//      Automático e Músculos (o corpo escolhe os músculos antes) e Wod seguem: exercícios > dias > pronto.
//   Os exercícios vêm de js/montar.js (número de exercícios + objetivo do perfil + músculos escolhidos); o Cardio usa js/protocolo.js.
//   No "pronto" o usuário vê os treinos, escolhe os dias da semana e cria; as rotinas já entram na agenda.
// O texto fica no mínimo: uma palavra ou duas por cartão; a explicação vem só se tocar no "?".
import { art } from './ilustra.js';
import { marca } from './marca.js';
import * as PR from './protocolo.js';
import * as MO from './montar.js';
import * as WOD from './wod.js';
import * as EM from './emom.js';
import * as AM from './amrap.js';
import { DAY_SHORT, dayIndex } from './agenda.js';
import { BY_ID, MUSCLES } from './data.js';

/** ctx: { st(), save(), uid(), go(hash), openModal(html), closeModal(), toast(msg, act?), startRoutine(id), rerender(), showMine(),
 *  openMuscles(), catalog() -> { exercises, owned, goal, opts } } */
let ctx = null;
export const init = (c) => { ctx = c; };

/* ---------- peças de tela ---------- */

const esc = (s) => String(s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' })[c]);

/** Frases de ajuda (o "?" de cada cartão). */
export const HELP = {
  auto: 'Diga quantos exercícios e quantos dias; o app sugere pelo seu objetivo.',
  wod: 'Treino em sequência, com tempo: por tempo, EMOM ou AMRAP.',
  cardio: 'Corrida, bicicleta, remo e mais: o app monta o protocolo para você.',
  musculos: 'Escolha os músculos; o app divide pelos dias e monta cada treino.',
  modelo: 'Comece de um modelo pronto: Push, Pull, Pernas, ABC e outros.',
  tempo: 'Faça as rodadas e veja o seu tempo total.',
  emom: 'A cada intervalo o próximo começa sozinho; o que sobrar é descanso.',
  amrap: 'O tempo é fixo: faça o máximo de rodadas que conseguir.',
  leve: 'Um ritmo confortável, do começo ao fim.',
  progressivo: 'Começa leve e vai apertando.',
  intervalado: 'Alterna esforço forte e descanso leve.',
  livre: 'Você faz do seu jeito e digita o tempo e/ou a distância durante o treino.',
  classicos: 'Wods famosos prontos, em versão Scale e Rx.',
  sortear: 'Monta um Wod novo com o que você tem.',
};

/** Cartão com ilustração; `action` + atributos de dados; `q` mostra o "?" com a ajuda da chave; `arte`: a ilustração, se não for a da chave. */
function tile({ key, arte = key, label, sub = '', action, data = {}, tone = 'acc', i = 0, big = false, q = true, on = false }) {
  const attrs = Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
  return `<div class="crtile ${big ? 'big' : ''} ${on ? 'on' : ''}" style="--i:${i}" data-tone="${tone}">
    <button class="crbtn" type="button" data-action="${action}" ${attrs} aria-label="${esc(label)}">${art(arte, 'crart')}<b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</button>
    ${q && HELP[key] ? `<button class="crq" type="button" data-action="cr-help" data-k="${key}" aria-label="O que é ${esc(label)}?">?</button>` : ''}</div>`;
}

export const head = (title, back) => `<div class="crhead">${back ? `<button class="crback" type="button" data-action="${back}" aria-label="Voltar">${art('voltar')}</button>` : '<span></span>'}<h2>${esc(title)}</h2><span></span></div>`;

/* ---------- 1. Criar ---------- */

export function createHtml() {
  return `${head('Criar')}
    <button class="cad-novo" type="button" data-action="cad-rotina">${marca(44)}<span><b>Rotina sugerida</b><small>Responda 10 perguntas e o app monta a sua semana, com o porquê de cada exercício.</small></span></button>
    <div class="crgrid">
      ${tile({ key: 'auto', label: 'Automático', sub: 'O app sugere', action: 'cr-auto', tone: 'musc', i: 0 })}
      ${tile({ key: 'wod', label: 'Wod', sub: 'Em sequência', action: 'new-wod', tone: 'wod', i: 1 })}
      ${tile({ key: 'cardio', label: 'Cardio', sub: 'Protocolo pronto', action: 'cr-cardio', tone: 'cardio', i: 2 })}
      ${tile({ key: 'musculos', label: 'Músculos', sub: 'Os que quiser', action: 'gen-open', tone: 'musc', i: 3 })}
      ${tile({ key: 'modelo', label: 'Modelo', sub: 'Push, Pull, ABC', action: 'go-explore', tone: 'musc', i: 4 })}
    </div>
    <button class="linkbtn crblank" type="button" data-action="new-routine">Começar vazia</button>`;
}

/* ---------- 2. Tipo de Wod ---------- */

// Cores (padrão do André, 17/11/2026): musculação = destaque do tema (única que varia); Wod = laranja fixo; Cardio = vermelho fixo. Dentro do Wod
// TODOS os cartões (por tempo, EMOM, AMRAP e o Cardio de dentro do Wod) usam a cor do Wod; o cartão Cardio do Criar e o assistente são vermelhos.
export const TYPES = [
  { k: 'tempo', label: 'Por tempo', sub: 'O mais rápido', tone: 'wod', kind: 'time' },
  { k: 'emom', label: 'EMOM', sub: 'A cada minuto', tone: 'wod', kind: 'emom' },
  { k: 'amrap', label: 'AMRAP', sub: 'Quantas der', tone: 'wod', kind: 'amrap' },
  { k: 'cardio', label: 'Cardio', sub: 'Corrida, bike…', tone: 'wod', kind: 'cardio' },
];

export function typesHtml() {
  return `${head('Que tipo?', 'create-open')}
    <div class="crgrid">${TYPES.map((t, i) => tile({ key: t.k, label: t.label, sub: t.sub, action: 'cr-type', data: { k: t.kind }, tone: t.tone, i, big: true })).join('')}
      ${tile({ key: 'classicos', arte: 'modelo', label: 'Clássicos', sub: 'Fran, Cindy…', action: 'cl-open', tone: 'wod', i: 4, big: true })}
      ${tile({ key: 'sortear', arte: 'auto', label: 'Sortear', sub: 'Um Wod novo', action: 'so-open', tone: 'wod', i: 5, big: true })}</div>`;
}

const WOD_MAKE = { time: () => ({ name: 'Novo Wod', wod: WOD.makeWod() }), emom: () => ({ name: 'Novo EMOM', wod: EM.makeEmom() }), amrap: () => ({ name: 'Novo AMRAP', wod: AM.makeAmrap() }) };

/** Cria a rotina vazia do tipo escolhido (por tempo, EMOM ou AMRAP). Cardio tem o próprio assistente. */
export function makeTyped(kind) {
  const make = WOD_MAKE[kind]; if (!make) return null;
  const { name, wod } = make();
  return { id: ctx.uid(), name, items: [], wod };
}

/* ---------- 3. Assistente ---------- */

/** { kind: 'auto' | 'musc' | 'wod' | 'cardio', step, count, days, wd, plan, avoid, open, muscles, wodKind, place, opts, goal, minutes } */
let wiz = null;

const DEFAULT_COUNT = { auto: 6, musc: 6, wod: 5, cardio: 1 };
const base = (kind, extra = {}) => ({ kind, step: 'exercicios', count: DEFAULT_COUNT[kind], days: 1, wd: [...MO.DEFAULT_WD[1]], plan: null, avoid: new Set(), open: -1, muscles: [], goal: 'leve', minutes: 30, opts: [], ...extra });

const isHiit = (w) => (w?.opts || []).includes('hiit');
/** Passos do assistente, na ordem. Cardio: onde, quais exercícios, intensidade (o HIIT não pergunta), quanto tempo (a intensidade Livre não pergunta) e o pronto. */
export const stepsFor = (w) => (w?.kind === 'cardio'
  ? ['lugar', 'exercicio', ...(isHiit(w) ? [] : ['intensidade']), ...(w.goal === 'livre' && !isHiit(w) ? [] : ['minutos']), 'pronto']
  : ['exercicios', 'dias', 'pronto']);

const dots = (w) => { const s = stepsFor(w); const at = s.indexOf(w.step); return `<div class="crdots" aria-hidden="true">${s.slice(0, -1).map((_, i) => `<i class="${i < at ? 'done' : i === at ? 'cur' : ''}"></i>`).join('')}</div>`; };

/** Botão "?" (o mesmo balão do resto do app: ação qhelp de app.js). */
const qh = (t, h) => `<button type="button" class="qh" data-action="qhelp" data-t="${esc(t)}" data-h="${esc(h)}" aria-label="O que é: ${esc(t)}">?</button>`;

const joinNames = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0] || '');
const INTENSITY_SAY = { leve: 'leve', progressivo: 'aumentando o ritmo aos poucos', intervalado: 'alternando forte e leve' };

/** Uma frase só para o leigo: "Bike 40 min, leve: 5 min de aquecimento, 30 de treino, 5 de volta à calma." */
export function summaryText(p) {
  const names = joinNames(p.os.map((o) => o.label));
  if (p.goal === 'livre') return `${names}, livre: você cronometra e digita o tempo e/ou a distância durante o treino.`;
  const tot = p.minutes || Math.round(p.totalSec / 60); /* os minutos que a pessoa escolheu: o circuito do HIIT pode passar um pouco */ const w = Math.round(p.ph.aq / 60); const c = Math.round(p.ph.calma / 60); const say = INTENSITY_SAY[p.goal];
  return `${names} ${tot} min${say ? `, ${say}` : ''}: ${w} min de aquecimento, ${tot - w - c} de treino, ${c} de volta à calma.`;
}

/** Linha do tempo com 3 faixas (aquece, treino, calma), cada uma com o nome e os minutos dentro. Livre não tem tempo: sem faixas. */
export function timelineHtml(p, mini = false) {
  const { aq, main, calma } = p.ph || {}; if (!(aq + main + calma > 0)) return '';
  const band = (k, label, sec) => `<span class="seg ${k}" style="flex:${sec} 1 0">${mini ? '' : `<b>${label}</b><small>${Math.max(1, Math.round(sec / 60))} min</small>`}</span>`;
  return `<div class="crtl three${mini ? ' mini' : ''}" role="img" aria-label="${esc(summaryText(p))}">${band('aq', 'Aquece', aq)}${band('main', 'Treino', main)}${band('calma', 'Calma', calma)}</div>`;
}

const cap = (s) => s[0] + s.slice(1).toLowerCase();

/** Os treinos do assistente, prontos para mostrar: { name, count, chips: [[texto, ligado]], names: [..], p? }. Calculados uma vez e guardados em `w.plan`. */
export function planOf(w) {
  if (w.plan) return w.plan;
  const c = ctx.catalog();
  if (w.kind === 'cardio') {
    const sorted = [...w.wd].sort((a, b) => a - b); const n = Math.max(1, sorted.length);
    w.plan = Array.from({ length: n }, (_, d) => {
      const p = PR.buildProtocol({ opts: w.opts, goal: MO.cardioGoalFor(d, w.goal, c.goal), minutes: w.minutes });
      return { name: n > 1 ? `${cap(DAY_SHORT[sorted[d]])} · ${p.name}` : p.name, count: p.blocks, p, chips: [], names: [] };
    });
    return w.plan;
  }
  const n = w.days;
  if (w.kind === 'wod') {
    w.plan = MO.planWod({ days: n, count: w.count, goal: c.goal, owned: c.owned, exercises: c.exercises, avoid: [...w.avoid], kind: w.wodKind })
      .map((d) => ({ name: d.name, count: d.ids.length, ids: d.ids, chips: [], names: d.ids.map((id) => BY_ID[id]?.nome || id) }));
  } else {
    w.plan = MO.planStrength({ days: n, count: w.count, muscles: w.muscles, goal: c.goal, owned: c.owned, exercises: c.exercises, opts: c.opts, avoid: [...w.avoid] })
      .map((d) => ({ name: d.name, count: d.items.length, items: d.items, chips: [...d.covered.map((m) => [MUSCLES[m] || m, true]), ...d.missing.map((m) => [MUSCLES[m] || m, false])], names: d.items.map((i) => BY_ID[i.ex]?.nome || i.ex) }));
  }
  return w.plan;
}

/** O dia da semana (SEG...) em que o treino `i` vai cair, ou "—" se a pessoa escolheu menos dias que treinos. */
const dayBadge = (w, i) => { const d = [...w.wd].sort((a, b) => a - b)[i]; return d == null ? '—' : DAY_SHORT[d]; };

const dayCard = (d, i, open, badge) => (d.p
  ? `<div class="crday" style="--i:${i}"><div class="crdhead"><b class="crdl wd">${badge}</b><span class="crdm"><b class="crdname">${esc(d.name)}</b></span></div></div>`
  : `<div class="crday ${open ? 'open' : ''}" style="--i:${i}">
  <button class="crdhead" type="button" data-action="cr-open" data-i="${i}" aria-expanded="${!!open}">
    <b class="crdl wd">${badge}</b>
    <span class="crdm">${d.chips.map(([t, on]) => `<i class="crmc ${on ? '' : 'off'}">${esc(t)}</i>`).join('')}</span>
    <span class="crdn">${d.count}${art('halter', 'sm')}</span></button>
  <ol class="crdex">${d.names.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></div>`);

/** "Quais dias?": os dias da semana para tocar, sem letras nem pontinhos; marcado = treina nesse dia. */
const weekRow = (w) => {
  const on = new Set(w.wd); const strength = w.kind !== 'cardio';
  return `<h3 class="crwh">Quais dias?</h3>
    <p class="crsub">Toque nos dias em que vai treinar${strength && w.days > 1 ? ` (${w.days})` : ''}</p>
    <div class="crweek" role="group" aria-label="Dias da semana">${DAY_SHORT.map((s, d) => `<button class="crwd ${on.has(d) ? 'on' : ''}" type="button" data-action="cr-wd" data-d="${d}" aria-pressed="${on.has(d)}"><small>${s}</small></button>`).join('')}</div>`;
};

const weekDots = (n) => `<span class="crwk" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6].map((d) => `<i class="${MO.DEFAULT_WD[n].includes(d) ? 'on' : ''}"></i>`).join('')}</span>`;

const firstBack = (w) => (w.kind === 'musc' ? 'cr-back' : w.kind === 'wod' ? 'new-wod' : 'create-open');

const minRange = (w) => (isHiit(w) ? [10, 60] : PR.MIN_RANGE);

function stepHtml(w) {
  const { step } = w; const first = stepsFor(w)[0] === step; const back = first ? firstBack(w) : 'cr-back';
  if (step === 'lugar') {
    return `${head('Onde?', back)}${dots(w)}<div class="crgrid">${PR.PLACES.map((p, i) => tile({ key: p.k, label: p.label, action: 'cr-place', data: { k: p.k }, tone: 'cardio', i, big: true, q: false })).join('')}</div>`;
  }
  if (step === 'exercicio') {
    return `${head('Quais?', back)}${dots(w)}<p class="crsub">Escolha um ou mais</p>
      <div class="crgrid three">${PR.optionsFor(w.place).map((o, i) => tile({ key: o.k, label: o.label, action: 'cr-ex', data: { k: o.k }, tone: 'cardio', i, q: false, on: w.opts.includes(o.k) })).join('')}</div>
      <div class="row gap2 crfoot"><button class="btn primary grow" type="button" data-action="cr-ex-ok" ${w.opts.length ? '' : 'disabled'}>Continuar</button></div>`;
  }
  if (step === 'intensidade') {
    return `${head('Intensidade', back)}${dots(w)}<div class="crgrid">${PR.GOALS.map((g, i) => tile({ key: g.k, label: g.label, action: 'cr-goal', data: { k: g.k }, tone: 'cardio', i })).join('')}</div>`;
  }
  if (step === 'minutos') {
    const [lo, hi] = minRange(w); const presets = isHiit(w) ? PR.MINUTES_HIIT : PR.MINUTES;
    return `${head('Quanto tempo vai durar o treino?', back)}${dots(w)}
      <div class="crstep"><button class="crstepb" type="button" data-action="cr-min-step" data-d="-5" aria-label="Menos 5 minutos" ${w.minutes <= lo ? 'disabled' : ''}>−</button><div class="crstepv"><b>${w.minutes}</b><small>min</small></div><button class="crstepb" type="button" data-action="cr-min-step" data-d="5" aria-label="Mais 5 minutos" ${w.minutes >= hi ? 'disabled' : ''}>+</button></div>
      <div class="crsweat">${presets.map((m, i) => `<button class="crchip ${w.minutes === m ? 'on' : ''}" type="button" style="--i:${i}" data-action="cr-min" data-m="${m}" aria-pressed="${w.minutes === m}">${m} min</button>`).join('')}</div>
      <div class="row gap2 crfoot"><button class="btn primary grow" type="button" data-action="cr-min-ok">Continuar</button></div>`;
  }
  if (step === 'exercicios') {
    const list = MO.COUNTS[w.kind === 'wod' ? 'wod' : 'forca'];
    return `${head('Exercícios?', back)}${dots(w)}<div class="crmins three">${list.map((n, i) => `<button class="crmin ${w.count === n ? 'on' : ''}" type="button" style="--i:${i}" data-action="cr-count" data-n="${n}" aria-label="${n} exercícios"><b>${n}</b>${art('halter', 'sm')}</button>`).join('')}</div>
      ${w.kind === 'auto' || w.kind === 'wod' ? '<button class="linkbtn crblank" type="button" data-action="cr-blank">Escolho depois</button>' : ''}`;
  }
  if (step === 'dias') {
    return `${head('Dias?', back)}${dots(w)}<div class="crmins three">${MO.DAYS.map((n, i) => `<button class="crmin ${w.days === n ? 'on' : ''}" type="button" style="--i:${i}" data-action="cr-days" data-n="${n}" aria-label="${n} ${n === 1 ? 'dia' : 'dias'}"><b>${n}</b>${weekDots(n)}</button>`).join('')}</div>`;
  }
  // pronto
  const plan = planOf(w); const one = plan.length === 1;
  const p0 = plan[0].p;
  const top = w.kind === 'cardio'
    ? `<div class="crready">${art(p0.os[0].k, 'crart')}<p class="crsum">${esc(summaryText(p0))}</p>${qh('Como é o treino', 'O treino tem blocos de ritmo (leve, firme, forte). Durante o treino o app mostra cada bloco e avisa a hora de mudar. Você não precisa montar nada aqui; depois de criar, dá para ajustar tudo na rotina.')}</div>${timelineHtml(p0)}`
    : '';
  const list = w.kind === 'cardio' ? (one ? '' : `<div class="crdays">${plan.map((d, i) => dayCard(d, i, false, dayBadge(w, i))).join('')}</div>`) : `<div class="crdays">${plan.map((d, i) => dayCard(d, i, w.open === i, dayBadge(w, i))).join('')}</div>`;
  return `${head('Pronto!', 'cr-back')}${top}${list}
    ${weekRow(w)}
    <div class="row gap2 crfoot">${w.kind === 'cardio' ? '' : `<button class="btn outline crshuffle" type="button" data-action="cr-shuffle" aria-label="Trocar os exercícios">${art('amrap', 'sm')}</button>`}<button class="btn ${one ? 'outline' : 'primary'} grow" type="button" data-action="cr-make" data-go="0">Criar</button>${one ? `<button class="btn primary grow" type="button" data-action="cr-make" data-go="1">${art('ok', 'sm')} Criar e iniciar</button>` : ''}</div>`;
}

/** `still`: refaz a tela sem a animação de entrada (para quando só mudou um detalhe). */
export function wizardHtml(w = wiz, still = false) { return still ? `<div class="crstill">${stepHtml(w)}</div>` : stepHtml(w); }

const show = (still = false) => ctx.openModal(wizardHtml(wiz, still));

const dayRoutine = (w, d) => {
  const id = ctx.uid();
  if (w.kind === 'cardio') return { ...PR.toRoutine(d.p, id), name: d.name };
  if (w.kind === 'wod') { const wod = WOD_MAKE[w.wodKind]().wod; return { id, name: d.name, items: d.ids.map((x) => WOD.newItem(x, wod)), wod }; }
  return { id, name: d.name, items: d.items };
};

/** Cria as rotinas do assistente, põe nos dias da semana escolhidos e abre o editor (uma rotina), inicia ou mostra a lista (várias). */
function finish(go) {
  const w = wiz; if (!w || w.step !== 'pronto') return;
  const plan = planOf(w).filter((d) => d.count > 0);
  if (!plan.length) { ctx.toast('Nenhum exercício disponível com seu equipamento'); return; }
  const st = ctx.st(); const before = JSON.parse(JSON.stringify(st.agenda ?? null));
  const rs = plan.map((d) => dayRoutine(w, d)); st.routines.push(...rs);
  const a = MO.assignAgenda(st.agenda, rs.map((r) => r.id), w.wd); st.agenda = a.agenda;
  ctx.save(); ctx.closeModal(); wiz = null;
  const replaced = a.set.some((x) => x.was);
  const act = replaced ? { label: 'Desfazer', fn: () => { st.agenda = before ?? undefined; ctx.save(); ctx.rerender(); } } : undefined;
  if (rs.length === 1) {
    if (go) ctx.startRoutine(rs[0].id); else { ctx.go(`#/rotina/${rs[0].id}`); ctx.toast(w.kind === 'cardio' ? 'Protocolo criado' : 'Rotina criada', act); }
  } else { ctx.showMine(); ctx.toast(`${rs.length} rotinas criadas${a.set.length ? ' e na agenda' : ''}`, act); }
}

/** "Músculos": o corpo escolhe os músculos (app.js) e o assistente segue com exercícios e dias. */
export function fromMuscles(ms) { wiz = base('musc', { muscles: [...ms] }); show(); }

const leave = (w) => { if (w.kind === 'musc') ctx.openMuscles(); else if (w.kind === 'wod') ctx.openModal(typesHtml()); else ctx.openModal(createHtml()); };

export const actions = {
  /** O cartão "Wod" do Criar: abre a escolha do tipo. */
  'new-wod'() { ctx.openModal(typesHtml()); },
  'cr-help'(b) { ctx.toast(HELP[b.dataset.k] || ''); },
  'cr-auto'() { wiz = base('auto'); show(); },
  'cr-type'(b) {
    if (b.dataset.k === 'cardio') { actions['cr-cardio'](); return; }
    if (!WOD_MAKE[b.dataset.k]) return;
    wiz = base('wod', { wodKind: b.dataset.k }); show();
  },
  /** "Escolho depois": cria a rotina vazia (do tipo do Wod, se for o caso) e abre o editor. */
  'cr-blank'() {
    if (!wiz) return;
    const r = wiz.kind === 'wod' ? makeTyped(wiz.wodKind) : { id: ctx.uid(), name: 'Nova rotina', items: [] }; if (!r) return;
    ctx.st().routines.push(r); ctx.save(); ctx.closeModal(); wiz = null; ctx.go(`#/rotina/${r.id}`);
  },
  /** Cardio: começa com o dia de hoje marcado (a pessoa toca nos outros dias no fim). */
  'cr-cardio'() { wiz = base('cardio', { step: 'lugar', place: null, wd: [dayIndex(Date.now())] }); show(); },
  'cr-place'(b) { if (!wiz) return; if (wiz.place !== b.dataset.k) wiz.opts = []; wiz.place = b.dataset.k; wiz.step = 'exercicio'; show(); },
  /** Liga ou desliga um exercício (vários valem); o HIIT é um circuito e vale sozinho. */
  'cr-ex'(b) {
    if (!wiz) return; const k = b.dataset.k; const on = wiz.opts.includes(k);
    wiz.opts = k === 'hiit' ? (on ? [] : ['hiit']) : on ? wiz.opts.filter((x) => x !== k) : [...wiz.opts.filter((x) => x !== 'hiit'), k];
    wiz.plan = null; show(true);
  },
  'cr-ex-ok'() {
    if (!wiz) return; if (!wiz.opts.length) { ctx.toast('Escolha ao menos um exercício'); return; }
    const [lo, hi] = minRange(wiz); wiz.minutes = Math.min(hi, Math.max(lo, wiz.minutes)); wiz.plan = null;
    wiz.step = isHiit(wiz) ? 'minutos' : 'intensidade'; show();
  },
  'cr-goal'(b) { if (!wiz) return; wiz.goal = b.dataset.k; wiz.plan = null; wiz.step = wiz.goal === 'livre' ? 'pronto' : 'minutos'; show(); },
  /** Atalho de minutos (15, 20, 30...): só marca; o "Continuar" avança. */
  'cr-min'(b) { if (!wiz) return; wiz.minutes = +b.dataset.m; wiz.plan = null; show(true); },
  'cr-min-step'(b) { if (!wiz) return; const [lo, hi] = minRange(wiz); wiz.minutes = Math.min(hi, Math.max(lo, wiz.minutes + (+b.dataset.d || 0))); wiz.plan = null; show(true); },
  'cr-min-ok'() { if (!wiz) return; wiz.plan = null; wiz.step = 'pronto'; show(); },
  'cr-count'(b) { if (!wiz) return; wiz.count = +b.dataset.n; wiz.plan = null; wiz.step = 'dias'; show(); },
  'cr-days'(b) {
    if (!wiz) return; const n = Math.min(MO.MAX_DAYS, Math.max(1, +b.dataset.n || 1));
    wiz.days = n; wiz.wd = [...MO.DEFAULT_WD[n]]; wiz.plan = null; wiz.open = -1; wiz.avoid = new Set(); wiz.step = 'pronto'; show();
  },
  /** Cardio: cada dia marcado é um treino (os dias escolhidos mandam). Os outros tipos: no máximo os dias que a pessoa pediu. */
  'cr-wd'(b) {
    if (!wiz) return; const cardio = wiz.kind === 'cardio';
    wiz.wd = MO.toggleWd(wiz.wd, +b.dataset.d, cardio ? 7 : wiz.days); if (cardio) wiz.plan = null; show(true);
  },
  'cr-open'(b) { if (!wiz) return; const i = +b.dataset.i; wiz.open = wiz.open === i ? -1 : i; b.closest?.('.crday')?.classList.toggle('open', wiz.open === i); b.setAttribute?.('aria-expanded', String(wiz.open === i)); },
  /** Troca os exercícios sugeridos por outros (sem repetir os de agora, quando o catálogo permite). */
  'cr-shuffle'() {
    if (!wiz || wiz.kind === 'cardio') return;
    for (const d of planOf(wiz)) for (const id of d.ids || d.items.map((i) => i.ex)) wiz.avoid.add(id);
    wiz.plan = null; show(true);
  },
  'cr-back'() {
    if (!wiz) return; const s = stepsFor(wiz); const i = s.indexOf(wiz.step);
    if (i <= 0) { leave(wiz); return; }
    wiz.step = s[i - 1]; show();
  },
  'cr-make'(b) { if (wiz) finish(b.dataset.go === '1'); },
};

/** Só para os testes. */
export const _state = () => wiz;
export const _reset = () => { wiz = null; };
