// Lista de escolha e campo de data no padrão do app (23/11/2026, pedido do André: nada com cara de campo do sistema).
// Entram no lugar do <select> e do <input type="date"> do sistema. O campo de verdade continua na página, escondido
// (<select hidden> ou <input type="hidden">): quem lê o valor (FormData, .value, os eventos input/change com data-f)
// não muda. O que muda é só a aparência do campo e a folha de escolha, que são do app.
import { ic } from './icons.js';

const escH = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
export const MIN_DATE = '1950-01-01';

/** 'AAAA-MM-DD' válido? (mês e dia existentes) */
export function isYmd(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); if (!m) return false;
  const d = new Date(+m[1], +m[2] - 1, +m[3], 12); return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3];
}
export const ymd = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`; // m = 0 a 11
/** 'AAAA-MM-DD' -> 'DD/MM/AAAA' ('' se não for data) */
export const dmy = (s) => (isYmd(s) ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '');
export function todayYmd(now = Date.now()) { const d = new Date(now); return ymd(d.getFullYear(), d.getMonth(), d.getDate()); }

/** Dias do mês em linhas de domingo a sábado: null nos espaços antes do dia 1; cada dia = { d, ymd, off } (off = fora de min/max). */
export function monthCells(y, m, { min = '', max = '' } = {}) {
  const first = new Date(y, m, 1, 12).getDay(); const n = new Date(y, m + 1, 0, 12).getDate();
  const cells = Array(first).fill(null);
  for (let d = 1; d <= n; d++) { const k = ymd(y, m, d); cells.push({ d, ymd: k, off: !!((min && k < min) || (max && k > max)) }); }
  return cells;
}
/** O mês (y, m) tem algum dia dentro de min/max? */
export const monthOpen = (y, m, { min = '', max = '' } = {}) => !((max && ymd(y, m, 1) > max) || (min && ymd(y, m, new Date(y, m + 1, 0, 12).getDate()) < min));

/** Lista de escolha. `options` = [[valor, texto], ...]; `attrs` vai para o <select> escondido (name, id, data-f...). */
export function lista({ attrs = '', options, value, title = '', cls = '' }) {
  const cur = options.find(([v]) => String(v) === String(value)) || options[0];
  return `<span class="selw${cls ? ` ${cls}` : ''}"><button type="button" class="selbtn" data-sel="open" aria-haspopup="dialog" data-title="${escH(title)}"><span class="sellab">${escH(cur?.[1] ?? '')}</span>${ic('down')}</button><select hidden ${attrs}>${options.map(([v, l]) => `<option value="${escH(v)}"${cur && String(v) === String(cur[0]) ? ' selected' : ''}>${escH(l)}</option>`).join('')}</select></span>`;
}

/** Campo de data. O valor fica num <input type="hidden"> em 'AAAA-MM-DD'. `optional` mostra o botão Limpar. */
export function data({ name, value = '', min = MIN_DATE, max = '', title = 'Data', optional = false, cls = '' }) {
  const v = isYmd(value) ? value : '';
  return `<span class="selw dtw${cls ? ` ${cls}` : ''}"><button type="button" class="selbtn" data-sel="date" aria-haspopup="dialog" data-title="${escH(title)}"${optional ? ' data-opt="1"' : ''}><span class="sellab${v ? '' : ' selvazio'}">${v ? dmy(v) : 'Escolher'}</span>${ic('cal')}</button><input type="hidden" name="${escH(name)}" value="${v}"${min ? ` min="${min}"` : ''}${max ? ` max="${max}"` : ''}></span>`;
}

/* ---------- a folha (um <dialog> próprio: abre por cima de outra folha e da tela de boas-vindas) ---------- */
let dlg = null; let ctx = null;
const box = () => dlg.firstElementChild;
function ensure() {
  if (dlg) return;
  dlg = document.createElement('dialog'); dlg.id = 'seldlg'; dlg.innerHTML = '<div class="selbody"></div>';
  document.body.appendChild(dlg);
  dlg.addEventListener('close', () => { ctx = null; });
}
export const isOpen = () => !!dlg?.open;
export function close() { if (dlg?.open) dlg.close(); return true; }
/** Para o botão Voltar do celular: fecha a folha se estiver aberta e diz se fechou. */
export function closeIfOpen() { if (!isOpen()) return false; dlg.close(); return true; }

// a tela pode ter sido refeita enquanto a folha estava aberta: acha o campo de novo pelo que o identifica
function keyOf(el) {
  const form = el.form?.id ? `#${CSS.escape(el.form.id)} ` : '';
  if (el.id) return `#${CSS.escape(el.id)}`;
  return form + el.tagName.toLowerCase() + ['name', 'data-f', 'data-id', 'data-i'].filter((a) => el.hasAttribute(a)).map((a) => `[${a}="${CSS.escape(el.getAttribute(a))}"]`).join('');
}
const target = () => (ctx?.el?.isConnected ? ctx.el : ctx ? document.querySelector(ctx.key) : null);
function commit(el, value) {
  if (!el || el.value === value) return;
  el.value = value;
  const lab = el.parentElement?.querySelector('.sellab');
  if (lab) {
    if (el.tagName === 'SELECT') lab.textContent = el.selectedOptions[0]?.textContent ?? '';
    else { lab.textContent = value ? dmy(value) : 'Escolher'; lab.classList.toggle('selvazio', !value); }
  }
  el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
}

function openList(btn) {
  const el = btn.parentElement.querySelector('select'); if (!el) return;
  ensure(); ctx = { kind: 'list', el, key: keyOf(el) };
  const t = btn.dataset.title;
  box().innerHTML = `${t ? `<h2>${escH(t)}</h2>` : ''}<div class="catlist selopts">${[...el.options].map((o) => `<button type="button" class="catopt${o.selected ? ' on' : ''}" data-sel="set" data-v="${escH(o.value)}" aria-pressed="${o.selected}"><span class="grow">${escH(o.textContent)}</span>${o.selected ? ic('check') : ''}</button>`).join('')}</div>
    <button type="button" class="btn outline block" data-sel="close">Cancelar</button>`;
  dlg.showModal();
  box().querySelector('.catopt.on')?.scrollIntoView({ block: 'nearest' });
}

function openDate(btn) {
  const el = btn.parentElement.querySelector('input[type=hidden]'); if (!el) return;
  ensure();
  const min = isYmd(el.getAttribute('min')) ? el.getAttribute('min') : MIN_DATE; const max = isYmd(el.getAttribute('max')) ? el.getAttribute('max') : '';
  const today = todayYmd(); const start = isYmd(el.value) ? el.value : max && today > max ? max : today;
  ctx = { kind: 'date', el, key: keyOf(el), title: btn.dataset.title || 'Data', optional: btn.dataset.opt === '1', min, max, y: +start.slice(0, 4), m: +start.slice(5, 7) - 1, view: 'days' };
  drawDate(); dlg.showModal();
}

function drawDate() {
  const c = ctx; const lim = { min: c.min, max: c.max }; const value = target()?.value || ''; const today = todayYmd();
  const y0 = +c.min.slice(0, 4); const y1 = c.max ? +c.max.slice(0, 4) : new Date().getFullYear() + 10;
  let body;
  if (c.view === 'years') {
    const ys = []; for (let y = y1; y >= y0; y--) ys.push(y);
    body = `<div class="dthead"><b class="dtlone">Ano</b></div>
      <div class="dtpick years">${ys.map((y) => `<button type="button" class="dtopt${y === c.y ? ' on' : ''}" data-sel="dt-year" data-y="${y}">${y}</button>`).join('')}</div>`;
  } else if (c.view === 'months') {
    body = `<div class="dthead"><button type="button" class="icon" data-sel="dt-prev" aria-label="Ano anterior"${c.y <= y0 ? ' disabled' : ''}>${ic('left')}</button>
        <button type="button" class="dttitle" data-sel="dt-years" aria-label="${c.y}: escolher o ano">${c.y}${ic('down')}</button>
        <button type="button" class="icon" data-sel="dt-next" aria-label="Ano seguinte"${c.y >= y1 ? ' disabled' : ''}>${ic('right')}</button></div>
      <div class="dtpick months">${MESES.map((n, m) => `<button type="button" class="dtopt${m === c.m ? ' on' : ''}" data-sel="dt-month" data-m="${m}"${monthOpen(c.y, m, lim) ? '' : ' disabled'}>${n.slice(0, 3)}</button>`).join('')}</div>`;
  } else {
    const prev = new Date(c.y, c.m - 1, 1, 12); const next = new Date(c.y, c.m + 1, 1, 12);
    body = `<div class="dthead"><button type="button" class="icon" data-sel="dt-prev" aria-label="Mês anterior"${monthOpen(prev.getFullYear(), prev.getMonth(), lim) ? '' : ' disabled'}>${ic('left')}</button>
        <button type="button" class="dttitle" data-sel="dt-years" aria-label="${cap(MESES[c.m])} de ${c.y}: escolher o ano e o mês">${cap(MESES[c.m])} de ${c.y}${ic('down')}</button>
        <button type="button" class="icon" data-sel="dt-next" aria-label="Mês seguinte"${monthOpen(next.getFullYear(), next.getMonth(), lim) ? '' : ' disabled'}>${ic('right')}</button></div>
      <div class="dtgrid dtwk" aria-hidden="true">${SEMANA.map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="dtgrid dtdays">${monthCells(c.y, c.m, lim).map((x) => (x ? `<button type="button" class="dtday${x.ymd === value ? ' on' : ''}${x.ymd === today ? ' today' : ''}" data-sel="dt-day" data-d="${x.ymd}" aria-label="${dmy(x.ymd)}" aria-pressed="${x.ymd === value}"${x.off ? ' disabled' : ''}>${x.d}</button>` : '<span></span>')).join('')}</div>`;
  }
  const todayOk = !(c.min && today < c.min) && !(c.max && today > c.max);
  box().innerHTML = `<h2>${escH(c.title)}</h2>${body}
    <div class="dtfoot">${c.optional && value ? '<button type="button" class="btn ghost" data-sel="dt-clear">Limpar</button>' : ''}${todayOk ? '<button type="button" class="btn outline grow" data-sel="dt-today">Hoje</button>' : ''}<button type="button" class="btn outline grow" data-sel="close">Cancelar</button></div>`;
  if (c.view === 'years') box().querySelector('.dtopt.on')?.scrollIntoView({ block: 'center' });
}

function pick(value) { const el = target(); close(); commit(el, value); }

const handlers = {
  open: openList,
  date: openDate,
  close,
  set(b) { pick(b.dataset.v); },
  'dt-day'(b) { pick(b.dataset.d); },
  'dt-today'() { pick(todayYmd()); },
  'dt-clear'() { pick(''); },
  'dt-years'() { ctx.view = 'years'; drawDate(); },
  'dt-year'(b) { ctx.y = +b.dataset.y; ctx.view = 'months'; drawDate(); },
  'dt-month'(b) { ctx.m = +b.dataset.m; ctx.view = 'days'; drawDate(); },
  'dt-prev'() { if (ctx.view === 'months') ctx.y--; else { const d = new Date(ctx.y, ctx.m - 1, 1, 12); ctx.y = d.getFullYear(); ctx.m = d.getMonth(); } drawDate(); },
  'dt-next'() { if (ctx.view === 'months') ctx.y++; else { const d = new Date(ctx.y, ctx.m + 1, 1, 12); ctx.y = d.getFullYear(); ctx.m = d.getMonth(); } drawDate(); },
};

if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-sel]');
    if (b) { if (!b.disabled && handlers[b.dataset.sel] && (ctx || b.dataset.sel === 'open' || b.dataset.sel === 'date')) handlers[b.dataset.sel](b); return; }
    if (dlg && e.target === dlg) close(); // toque fora da folha
  });
  window.addEventListener('hashchange', () => { close(); }); // mudou de tela: o campo não existe mais
}
