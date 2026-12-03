// Arrastar a tela para o lado para trocar de aba (pedido do André, 24/11/2026): no Resumo troca o período (Dia, Semana,
// Mês, Total); em Nível e conquistas e em Ajustes, a aba. A página acompanha o dedo, sai para o lado e a vizinha entra
// pelo outro; nas pontas ela resiste e volta (não dá a volta). Fica num arquivo próprio: app.js chama init() e diz, a
// cada gesto, o que a tela de agora arrasta. Só apresentação: a troca faz o mesmo que o toque na aba.
// O que se move é o conteúdo abaixo do cabeçalho fixo (styles.css: #view.swp > :not(.phead)); o cabeçalho e as abas ficam.

let cfg = null; // { view, atual: () => ({ keys, cur, go(k), skip? }) | null, anim: () => boolean, antes?: () => void }
let g = null; // gesto em andamento: { t, id, x0, y0, dx, on, i, ponta }
let busy = false; let lastSwipe = 0;

const TH = 64; // px (ou 22% da largura) para confirmar a troca
const SAI = 170; const ENTRA = 240; // ms: a página sai, a vizinha entra
// onde o arraste não começa: o corpo 3D (gira com o dedo), campos, a roda de números e o que pedir para ficar de fora
const SKIP = '.b3dwrap, input, textarea, select, .rdial, [data-noswipe]';

/** Há uma faixa que rola para o lado entre o toque e a tela? Então o arraste é dela. */
function rolavel(el, stop) {
  for (let n = el; n && n !== stop; n = n.parentElement) {
    if (n.scrollWidth > n.clientWidth + 4) { const o = getComputedStyle(n).overflowX; if (o === 'auto' || o === 'scroll') return true; }
  }
  return false;
}

// 28/11/2026 (pedido do André): a aba vizinha vem junto com o dedo, colada na de agora, em vez de só aparecer depois
// que a de agora saiu. Ela é montada uma vez no começo do arraste (t.html(k): a tela inteira como ficaria naquela aba),
// num "fantasma" ao lado do conteúdo (.swghost), que anda com o mesmo --swx. Ao soltar, as duas terminam o caminho e só
// então a aba nova é montada de verdade, no mesmo lugar onde o fantasma estava.
const GAP_FANT = 16;
let fant = null; // { el, dir, k }

function tiraFantasma() { fant?.el.remove(); fant = null; }
/** Põe ao lado do conteúdo a aba vizinha do lado `dir` (1 = a da direita, que entra arrastando para a esquerda). */
function poeFantasma(t, i, dir) {
  if (fant?.dir === dir) return;
  tiraFantasma();
  const k = t.keys[i + dir]; if (!k || !t.html) return;
  let html; try { html = t.html(k); } catch { return; }
  const v = cfg.view; const ref = [...v.children].find((c) => !c.classList.contains('phead') && !c.classList.contains('swghost'));
  if (!ref) return;
  const tmp = document.createElement('div'); tmp.innerHTML = html;
  const el = document.createElement('div'); el.className = 'swghost'; el.setAttribute('aria-hidden', 'true');
  for (const c of [...tmp.children]) if (!c.classList.contains('phead')) el.append(c);
  el.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id')); // sem ids repetidos na página durante o arraste
  const cs = getComputedStyle(v); const w = v.clientWidth;
  el.style.top = `${ref.offsetTop}px`; el.style.left = `${dir * (w + GAP_FANT)}px`; el.style.width = `${w}px`;
  el.style.paddingLeft = cs.paddingLeft; el.style.paddingRight = cs.paddingRight;
  v.append(el); fant = { el, dir, k };
}

function limpa() { const v = cfg.view; tiraFantasma(); v.classList.remove('swp', 'swt'); v.style.removeProperty('--swx'); v.style.removeProperty('--swd'); busy = false; }
function volta() { const v = cfg.view; busy = true; v.style.setProperty('--swd', '200ms'); v.classList.add('swt'); v.style.setProperty('--swx', '0px'); setTimeout(limpa, 220); }

/** Troca para a aba `k` com a animação: `dir` 1 = a de agora sai para a esquerda e a nova entra pela direita; -1, o contrário. */
function trocar(t, k, dir) {
  const v = cfg.view;
  if (!cfg.anim()) { limpa(); cfg.antes?.(); t.go(k); return; }
  if (fant && fant.dir === dir && fant.k === k) { // a vizinha já está ao lado: as duas andam juntas até ela ocupar o lugar
    const w = v.clientWidth + GAP_FANT; busy = true;
    v.style.setProperty('--swd', `${ENTRA}ms`); v.classList.add('swp', 'swt'); v.style.setProperty('--swx', `${-dir * w}px`);
    setTimeout(() => { try { cfg.antes?.(); t.go(k); } catch (err) { console.error(err); } limpa(); }, ENTRA + 10);
    return;
  }
  tiraFantasma();
  const w = (v.clientWidth || window.innerWidth) + 40; busy = true;
  v.style.setProperty('--swd', `${SAI}ms`); v.classList.add('swp', 'swt'); v.style.setProperty('--swx', `${-dir * w}px`);
  setTimeout(() => {
    v.classList.remove('swt');
    try { cfg.antes?.(); t.go(k); } catch (err) { console.error(err); }
    v.style.setProperty('--swx', `${dir * w}px`); void v.offsetWidth; // a nova começa fora da tela, do outro lado
    v.style.setProperty('--swd', `${ENTRA}ms`); v.classList.add('swt'); v.style.setProperty('--swx', '0px');
    setTimeout(limpa, ENTRA + 20);
  }, SAI);
}

function down(e) {
  if (busy || e.button > 0 || e.isPrimary === false) return;
  const t = cfg.atual(); if (!t || t.keys.length < 2) return;
  if (e.target.closest?.(t.skip ? `${SKIP}, ${t.skip}` : SKIP) || rolavel(e.target, cfg.view)) return;
  g = { t, id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, on: false, i: Math.max(0, t.keys.indexOf(t.cur)), ponta: false };
}
function move(e) {
  if (!g || e.pointerId !== g.id) return;
  const dx = e.clientX - g.x0; const dy = e.clientY - g.y0;
  if (!g.on) {
    if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.4) { if (Math.abs(dy) > 16) g = null; return; } // para cima ou para baixo é rolagem
    g.on = true; cfg.view.classList.remove('swt'); cfg.view.classList.add('swp');
    try { cfg.view.setPointerCapture(e.pointerId); } catch { /* sem captura */ }
    document.activeElement?.blur?.();
  }
  g.ponta = (dx > 0 && g.i <= 0) || (dx < 0 && g.i >= g.t.keys.length - 1); // na ponta a página resiste: anda pouco e volta
  g.dx = g.ponta ? dx * 0.22 : dx;
  if (g.ponta) tiraFantasma(); else if (cfg.anim()) poeFantasma(g.t, g.i, dx < 0 ? 1 : -1); // a vizinha do lado do arraste vem junto
  cfg.view.style.setProperty('--swx', `${Math.round(g.dx)}px`);
  e.preventDefault?.();
}
function up(e) {
  if (!g || e.pointerId !== g.id) return;
  const { t, dx, on, i, ponta } = g; g = null; if (!on) return;
  lastSwipe = Date.now();
  const w = cfg.view.clientWidth || window.innerWidth;
  if (e.type === 'pointercancel' || ponta || Math.abs(dx) < Math.min(TH, w * 0.22)) { volta(); return; }
  const dir = dx < 0 ? 1 : -1; trocar(t, t.keys[i + dir], dir);
}

export function init(c) {
  cfg = c; const v = c.view;
  v.addEventListener('pointerdown', down); v.addEventListener('pointermove', move);
  v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up);
  // depois de um arraste, o toque que o navegador gera ao soltar não deve acionar o botão que estava embaixo do dedo
  v.addEventListener('click', (e) => { if (Date.now() - lastSwipe < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
}
/** A tela de agora arrasta para o lado? (para o CSS deixar o arraste horizontal com o app: #view[data-sw]) */
export const marca = () => { cfg?.view.toggleAttribute('data-sw', !!cfg.atual()); };
