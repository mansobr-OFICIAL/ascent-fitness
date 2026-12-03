// Roda livre do treino (pedido do André, 23/11/2026; protótipo aprovado no mesmo dia: cometa clássico com a cabeça
// pequena, círculo de 216 px, uma linha por série).
//
// O que muda é só a apresentação da série no treino em andamento (entryCard em js/app.js):
//   - cada série vira uma LINHA de texto (.srow.sline) com o número, o resumo ("42,5 kg × 10"), o ✓ e os valores em
//     campos ocultos (input type="hidden" com os mesmos data-f / data-ei / data-si de sempre);
//   - embaixo das linhas fica UMA linha de campos (.slrow) para a série da vez, ou para a série aberta para edição;
//   - tocar num campo abre a roda no mesmo card; girar muda o valor, o ✓ grande confirma e vai para o próximo campo.
// A roda nunca grava nada por conta própria: ela escreve o valor no campo oculto da série e dispara os eventos `input`
// e `change`, os mesmos de quem digita. Quem guarda, propaga para as séries seguintes, calcula o pino, valida e conclui continua
// sendo o código de sempre do app.js (por isso XP, recordes, descanso e histórico não mudam).
//
// Este arquivo tem as contas (sem tela, testadas em tests/roda.test.mjs), o desenho da roda e o estado da tela
// (qual campo está aberto, qual série está em edição).

let ctx = null; // { st(), save(), rerender(), done(btn), toggleWarm(ei, si), removeSet(ei, si), specs(ei), lineText(ei, si, vals), buzz() }
export const init = (c) => { ctx = c; };

/* ---------- contas (sem tela) ---------- */

/** Rampa do mapa de calor do avatar (a padrão: gesso, amarelo, laranja, vermelho), em passos iguais. */
const HEAT = [[236, 236, 244], [255, 224, 120], [255, 140, 60], [235, 30, 30]];
export function heat(t) {
  const x = Math.max(0, Math.min(1, +t || 0)) * (HEAT.length - 1); const i = Math.min(HEAT.length - 2, Math.floor(x)); const k = x - i;
  const c = HEAT[i].map((a, j) => Math.round(a + (HEAT[i + 1][j] - a) * k));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

export const DEG = 12; // graus de giro por passo
const mmss = (sec) => { const s = Math.max(0, Math.round(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const empty = (v) => v === '' || v == null || Number.isNaN(+v);

/**
 * Campos da linha de campos, na ordem em que aparecem. `kind`: 'num' gira na roda; 'calc' só mostra (kg com o pino
 * ligado); 'dup' (salto simples ou duplo) e 'go' (iniciar o relógio) são botões na mesma linha.
 * `max` é só a referência da cor (o valor em que a roda chega ao vermelho); teto de verdade só com `hard` (RPE 10).
 */
export function specs({ time = false, km = false, jump = false, pin = false, inc = 2.5, goalMin = 0, goalMax = 0, lastW = 0, lastKm = 0, lastSec = 0 } = {}) {
  const kg = { k: 'w', kind: pin ? 'calc' : 'num', short: 'kg', label: 'Carga', unit: 'kg', step: inc > 0 ? inc : 2.5, min: 0, max: Math.max((inc > 0 ? inc : 2.5) * 32, lastW * 1.6), cap: 999, def: 0 };
  const tempo = { k: 'r', kind: 'num', time: true, int: true, short: 'tempo', label: 'Tempo', unit: 'min:seg', step: km ? 30 : 5, min: 0, max: Math.max(goalMax, Math.round(lastSec * 1.5), km ? 1200 : 60), cap: 6 * 3600, def: goalMin > 0 ? goalMin : (km ? 600 : 30) };
  const go = { k: 'go', kind: 'go', short: 'iniciar' };
  if (jump) return [{ k: 'dup', kind: 'dup', short: 'salto' }, { k: 'r', kind: 'num', int: true, short: 'saltos', label: 'Saltos', unit: 'saltos', step: 5, min: 0, max: Math.max(100, Math.round(goalMax * 1.5)), cap: 9999, def: goalMin > 0 ? goalMin : 50 }];
  if (km) return [{ k: 'km', kind: 'num', short: 'km', label: 'Distância', unit: 'km', step: 0.1, min: 0, max: Math.max(5, lastKm * 1.5), cap: 999, def: 0 }, tempo, go];
  if (time) return [kg, tempo, go];
  const reps = { k: 'r', kind: 'num', int: true, short: 'reps', label: 'Repetições', unit: 'reps', step: 1, min: 1, max: Math.max(20, Math.round(goalMax * 1.5)), cap: 999, def: goalMin > 0 ? goalMin : 8 };
  const rpe = { k: 'rpe', kind: 'num', short: 'RPE', label: 'RPE', unit: 'RPE', step: 0.5, min: 1, max: 10, hard: true, def: 8 };
  if (pin) return [kg, { k: 'p', kind: 'num', int: true, short: 'pino', label: 'Número do pino', unit: 'pino', step: 1, min: 1, max: 20, cap: 99, def: 1 }, reps, rpe];
  return [kg, reps, rpe];
}

/** Valor dentro dos limites do campo e arredondado (inteiro, ou 2 casas). Vazio continua vazio (NaN). */
export function clamp(sp, v) {
  if (empty(v)) return NaN;
  const n = sp.int ? Math.round(+v) : Math.round(+v * 100) / 100;
  return Math.max(sp.min, Math.min(sp.hard ? sp.max : (sp.cap ?? 999), n));
}
/** `steps` passos a partir de `base`. Campo vazio: o primeiro passo, para qualquer lado, põe o valor de partida. */
export function turn(sp, base, steps) {
  if (!steps) return clamp(sp, base);
  // RPE (campo com teto): o círculo vazio está desenhado no zero, então o primeiro giro parte do mínimo e não do valor de partida (antes pulava para 8)
  if (empty(base)) return sp.hard ? clamp(sp, sp.min + Math.max(0, steps) * sp.step) : clamp(sp, sp.def ?? sp.min);
  return clamp(sp, +base + steps * sp.step);
}
/** Posição do valor na rampa de cor, de 0 a 1. */
export const frac = (sp, v) => (empty(v) ? 0 : Math.max(0, Math.min(1, (+v - sp.min) / ((sp.max - sp.min) || 1))));
/** Texto do valor: "42,5", "1:30"; vazio vira ''. */
export const show = (sp, v) => (empty(v) ? '' : sp.time ? mmss(+v) : String(Math.round(+v * 100) / 100).replace('.', ','));
/** Lê o que está escrito num campo: "42,5" -> 42.5; tempo aceita "1:30" ou segundos. Vazio ou inválido: NaN. */
export function parse(sp, text) {
  const t = String(text ?? '').trim().replace(',', '.'); if (!t) return NaN;
  if (sp.time && t.includes(':')) { const [m, s] = t.split(':'); const n = Number(m) * 60 + Number(s || 0); return Number.isFinite(n) ? n : NaN; }
  const n = Number(t); return Number.isFinite(n) ? n : NaN;
}
/** Ângulo do cometa para o valor (graus, 0 a 360): cada passo anda DEG graus e a volta recomeça. */
export const angle = (sp, v) => (empty(v) ? 0 : ((((+v - sp.min) / sp.step) * DEG) % 360 + 360) % 360);

/* ---------- desenho da roda ---------- */

const CX = 120; const CY = 120; const R = 96;
const pt = (a) => [CX + R * Math.cos((a * Math.PI) / 180), CY + R * Math.sin((a * Math.PI) / 180)].map((n) => n.toFixed(2));
const arc = (a0, a1) => { const p = pt(a0); const q = pt(a1); return `M${p[0]} ${p[1]}A${R} ${R} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${q[0]} ${q[1]}`; };
/** O cometa: aro médio, rastro curto que some e o ponto pequeno na cor, com miolo branco. */
export function dialSvg(label = '') {
  let tail = '';
  for (let i = 0; i < 26; i++) tail += `<path d="${arc(-90 - (i + 1) * 5, -90 - i * 5 + 0.6)}" stroke-width="10" opacity="${(Math.pow(1 - i / 26, 1.6) * 0.95).toFixed(3)}"/>`;
  return `<svg viewBox="0 0 240 240" role="slider" tabindex="0" aria-label="${label}"><circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="var(--surface2)" stroke-width="10"/>
    <g class="rdrot"><g fill="none" stroke="currentColor">${tail}</g><circle cx="${CX}" cy="${CY - R}" r="10.5" fill="currentColor"/><circle cx="${CX}" cy="${CY - R}" r="4.5" fill="#fff"/></g></svg>`;
}

/**
 * Monta a roda dentro de `box`. `io`: get() devolve o valor atual (NaN se vazio); live(v) mostra o valor novo sem gravar;
 * commit() grava (os eventos `input` e `change` no campo da série). Girar é relativo: arrastar em volta do centro, em qualquer
 * ponto do aro, soma ou tira passos; no limite (zero, RPE 10) a contagem recomeça dali, sem "desenrolar".
 */
export function mountDial(box, sp, io) {
  box.innerHTML = `${dialSvg(sp.label)}<button type="button" class="rdval" aria-label="Digitar o valor"><b></b><small>${sp.unit}</small></button>`;
  const el = box.querySelector('svg'); const num = box.querySelector('.rdval b'); const rot = box.querySelector('.rdrot');
  const upd = () => {
    const v = io.get(); const col = heat(frac(sp, v));
    rot.setAttribute('transform', `rotate(${angle(sp, v).toFixed(2)} ${CX} ${CY})`); el.style.color = col; box.style.setProperty('--h', col);
    num.textContent = show(sp, v) || '–'; if (!empty(v)) el.setAttribute('aria-valuenow', v); el.setAttribute('aria-valuetext', `${show(sp, v) || 'vazio'} ${sp.unit}`);
  };
  const put = (v) => { if (Number.isNaN(v) || v === io.get()) return false; io.live(v); ctx?.buzz?.(); upd(); return true; };
  let drag = false; let lastA = 0; let acc = 0; let base = NaN; let moved = false;
  const pos = (e) => { const r = el.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width) * 240 - CX; const y = ((e.clientY - r.top) / r.height) * 240 - CY; return { a: (Math.atan2(y, x) * 180) / Math.PI, d: Math.hypot(x, y) }; };
  el.addEventListener('pointerdown', (e) => {
    const p = pos(e); if (p.d < 34) return; // o miolo é do número (tocar para digitar)
    drag = true; moved = false; lastA = p.a; acc = 0; base = io.get(); try { el.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ } e.preventDefault();
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag) return; const p = pos(e); if (p.d < 12) return; // muito perto do centro o ângulo pula
    let d = p.a - lastA; if (d > 180) d -= 360; if (d < -180) d += 360; lastA = p.a; acc += d;
    const n = Math.round(acc / DEG);
    if (empty(base)) { if (!n) return; const v0 = turn(sp, base, n); if (put(v0)) moved = true; base = v0; acc = 0; return; } // partiu do vazio: o primeiro passo põe o valor de partida
    const v = turn(sp, base, n); const free = sp.int ? Math.round(+base + n * sp.step) : Math.round((+base + n * sp.step) * 100) / 100;
    if (put(v)) moved = true;
    if (v !== free) { base = v; acc = 0; } // bateu no limite (zero, RPE 10): conta dali, sem "desenrolar"
  });
  const end = () => { if (!drag) return; drag = false; if (moved) io.commit(); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
    e.preventDefault(); if (put(turn(sp, io.get(), d))) io.commit();
  });
  // digitar: tocar no número abre um campo no centro (aceita valor fora do passo e campo vazio); Enter ou sair grava, Esc desiste
  box.querySelector('.rdval').addEventListener('click', () => {
    if (box.querySelector('.rdin')) return;
    const inp = document.createElement('input'); inp.className = 'rdin'; inp.id = 'rdin'; inp.setAttribute('inputmode', sp.time ? 'text' : sp.int ? 'numeric' : 'decimal');
    inp.setAttribute('aria-label', `${sp.label}: digitar`); inp.value = show(sp, io.get()); box.appendChild(inp); box.classList.add('typing'); inp.focus(); inp.select();
    let over = false;
    const close = (save) => {
      if (over) return; over = true; const txt = inp.value.trim(); const v = clamp(sp, parse(sp, txt)); inp.remove(); box.classList.remove('typing'); if (!save) return;
      if (txt === '') { if (!empty(io.get())) { io.live(NaN); upd(); io.commit(); } return; } // apagar o número esvazia o campo (como apagar o que estava digitado)
      if (put(v)) io.commit();
    };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); close(true); } else if (e.key === 'Escape') close(false); });
    inp.addEventListener('blur', () => close(true));
  });
  upd();
  return { upd, sp, io };
}

/* ---------- estado da tela ---------- */

let sel = null;               // campo aberto na roda: { en, set, f } (en e set são os objetos do treino em andamento)
const edits = new WeakMap();  // exercício -> { set, wasDone, snap }: série aberta para edição fora da vez
let dial = null; let popIn = false; let popOut = null; // popOut: índice do exercício cuja roda acabou de fechar (o card volta inteiro à vista)
const KEYS = ['w', 'r', 'rpe', 'p', 'km'];

const entry = (ei) => ctx?.st()?.active?.entries?.[ei] || null;
const firstOpen = (en) => en.sets.findIndex((s) => !s.done);
const snapOf = (s) => Object.fromEntries(KEYS.filter((k) => k in s).map((k) => [k, s[k]]));

/** Índice da série carregada na linha de campos: a aberta para edição, senão a primeira ainda não concluída (-1: nenhuma). */
export function loadedIndex(en) {
  const e = edits.get(en);
  if (e) { const i = en.sets.indexOf(e.set); if (i >= 0 && !!e.set.done === e.wasDone) return i; edits.delete(en); } // concluída, desmarcada ou excluída: a edição acabou
  return firstOpen(en);
}
/** A série carregada está em edição (foi aberta pelo toque na linha)? */
export const isEdit = (en) => { loadedIndex(en); return edits.has(en); };
/** Campo aberto na roda neste exercício (ou null). Fecha sozinho se a série carregada mudou. */
export function selected(en) {
  if (!sel || sel.en !== en) return null;
  if (en.sets[loadedIndex(en)] !== sel.set) { sel = null; return null; }
  return sel.f;
}
/** A folha da roda acabou de abrir ou trocar de campo (anima e rola até ela, uma vez)? */
export const opening = () => popIn;
export const _reset = () => { sel = null; dial = null; popIn = false; popOut = null; };

const lineBtn = (ei, si) => document.querySelector(`.sline .chk[data-action=done][data-ei="${ei}"][data-si="${si}"]`);
const inputOf = (ei, si, f) => document.querySelector(`.sline input[data-f="${f}"][data-ei="${ei}"][data-si="${si}"]`);
const valsOf = (row) => Object.fromEntries([...row.querySelectorAll('input[data-f]')].map((i) => [i.dataset.f, i.value]));

/** Atualiza os textos do card a partir dos campos ocultos: linhas, campos e a roda (sem refazer a tela). */
export function paint(ei) {
  if (typeof document === 'undefined') return;
  const card = document.querySelector(`.entry[data-ei="${ei}"]`); if (!card) return;
  card.querySelectorAll('.sline').forEach((row) => { const t = row.querySelector('.sltxt'); if (t) t.textContent = ctx.lineText(ei, +row.dataset.si, valsOf(row)); });
  const fr = card.querySelector('.slrow'); const sps = ctx.specs(ei) || [];
  if (fr) fr.querySelectorAll('.slf[data-f]').forEach((b) => {
    const sp = sps.find((x) => x.k === b.dataset.f); const inp = inputOf(ei, +fr.dataset.si, b.dataset.f); if (!sp || !inp) return;
    b.querySelector('b').textContent = inp.value || '–'; b.style.setProperty('--h', heat(frac(sp, parse(sp, inp.value))));
  });
  if (dial && dial.ei === ei) dial.upd();
}

/** Depois de cada redesenho da tela: monta a roda se há campo aberto. */
export function afterRender() {
  dial = null; if (typeof document === 'undefined') return;
  const box = document.getElementById('rdial');
  if (!box) { // sem roda: se ela acabou de fechar (toque de novo no campo), o card inteiro volta à tela, orientado pelo rodapé dele (pedido do André, 27/11/2026)
    popIn = false; const ei = popOut; popOut = null;
    if (ei !== null) { const card = document.querySelector(`.entry[data-ei="${ei}"]`); setTimeout(() => card?.isConnected && card.scrollIntoView({ block: 'end', behavior: 'smooth' }), 40); }
    return;
  }
  popOut = null;
  const ei = +box.dataset.ei; const si = +box.dataset.si; const f = box.dataset.rf; /* data-rf, e não data-f: só os campos da série respondem por data-f */ const sp = (ctx.specs(ei) || []).find((x) => x.k === f && x.kind === 'num'); if (!sp) return;
  const inp = () => inputOf(ei, si, f);
  dial = mountDial(box, sp, {
    get: () => parse(sp, inp()?.value),
    live: (v) => { const i = inp(); if (i) i.value = show(sp, v); paint(ei); },
    commit: () => { const i = inp(); if (!i) return; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, // 'change' é o evento em que o app grava o campo
  });
  dial.ei = ei;
  // desce até o FIM do card (roda, botões e ✓ à vista, acima do menu), mesmo que o alto do card suba para fora da tela
  // (o rerender do app.js devolve a rolagem ao ponto de antes logo depois de desenhar: por isso a descida espera um instante, senão era cancelada)
  if (popIn) { popIn = false; const alvo = box.closest('.entry') || box.closest('.slpanel'); setTimeout(() => alvo?.isConnected && alvo.scrollIntoView({ block: 'end', behavior: 'smooth' }), 40); }
}

const numSpecs = (ei) => (ctx.specs(ei) || []).filter((x) => x.kind === 'num');
/** Próximo campo de girar depois de `f` (ou null se `f` é o último). */
export const nextField = (list, f) => { const n = list.filter((x) => x.kind === 'num'); const i = n.findIndex((x) => x.k === f); return i >= 0 ? n[i + 1] || null : null; };

export const actions = {
  /** Toque na linha da série: carrega a série na linha de campos (a primeira pendente é a "da vez", sem edição). */
  'sl-pick'(b) {
    const en = entry(+b.dataset.ei); const s = en?.sets[+b.dataset.si]; if (!s) return;
    if (en.sets[firstOpen(en)] === s) edits.delete(en); else edits.set(en, { set: s, wasDone: !!s.done, snap: snapOf(s) });
    if (sel?.en === en) sel = null;
    ctx.rerender();
  },
  /** Cancelar a edição: os valores da série voltam ao que eram quando ela foi aberta. */
  'sl-cancel'(b) {
    const en = entry(+b.dataset.ei); const e = en && edits.get(en); if (!e) return;
    for (const k of KEYS) { if (k in e.snap) e.set[k] = e.snap[k]; else delete e.set[k]; }
    edits.delete(en); if (sel?.en === en) sel = null; ctx.save(); ctx.rerender();
  },
  /** Toque num campo: abre a roda para ele (ou fecha, se já era o campo aberto). */
  'sl-field'(b) {
    const en = entry(+b.dataset.ei); if (!en) return; const s = en.sets[loadedIndex(en)]; if (!s) return;
    if (sel && sel.en === en && sel.f === b.dataset.f) { sel = null; popOut = +b.dataset.ei; } else { sel = { en, set: s, f: b.dataset.f }; popIn = true; }
    ctx.rerender();
  },
  /** ✓ grande ao lado da roda: vai para o próximo campo; no último, conclui a série (ou só fecha, se ela já estava concluída). */
  'sl-next'(b) {
    const ei = +b.dataset.ei; const en = entry(ei); if (!en || !sel || sel.en !== en) return;
    const si = loadedIndex(en); const s = en.sets[si]; const nx = nextField(ctx.specs(ei) || [], sel.f);
    if (nx) { sel = { en, set: s, f: nx.k }; popIn = true; ctx.rerender(); return; }
    sel = null;
    if (s?.done) { edits.delete(en); ctx.rerender(); return; }
    const btn = lineBtn(ei, si); if (btn) ctx.done(btn); else ctx.rerender();
  },
  /** ✓ da linha de campos: conclui ou desmarca a série carregada, pelo mesmo caminho do ✓ da linha. */
  'sl-done'(b) {
    const ei = +b.dataset.ei; const en = entry(ei); if (!en) return;
    const btn = lineBtn(ei, loadedIndex(en)); if (!btn) return;
    if (sel?.en === en) sel = null;
    ctx.done(btn);
  },
  /** Botões − e +: um passo de cada vez no campo aberto. */
  'sl-step'(b) {
    if (!dial) return; const { sp, io } = dial; const v = turn(sp, io.get(), +b.dataset.d);
    if (!Number.isNaN(v) && v !== io.get()) { io.live(v); ctx.buzz?.(); io.commit(); }
  },
  'sl-warm'(b) { const en = entry(+b.dataset.ei); if (en) ctx.toggleWarm(+b.dataset.ei, loadedIndex(en)); },
  'sl-del'(b) { const en = entry(+b.dataset.ei); if (en) { if (sel?.en === en) sel = null; ctx.removeSet(+b.dataset.ei, loadedIndex(en)); } },
};
