// Arrastar a foto do cume no Início para trocar de cume (pedido do André, 30/11/2026): "O arrastar tem que ser como nos outros
// ambientes do App, com a outra imagem caminhando junto do arraste. Se eu só tenho um cume, não faz nada, se eu tenho mais,
// arrastar pra esquerda vai pro próximo até o último que eu tiver, arrastar pra direita vai pro anterior, chegando no máximo no
// padrão, que é o primeiro. Detalhe importante, somente o cume e a faixa de caminhada mudam, o texto continua no lugar."
// O que anda: a foto (.cfundo) e a trilha (svg.tri.ini) do topo; o cume vizinho entra colado, num "fantasma" (.cghost) com a
// foto e a trilha dele. Saudação, logo, engrenagem, rótulos e o degradê ficam parados. Nas pontas resiste e volta (como js/arrasto.js).
// Soltar passando do limite põe o cume vizinho em uso (o mesmo que "Usar no Início" na coleção).

let cfg = null; // { estado: () => ({ keys, cur, html(k) }) | null, ir(k), anim: () => boolean, pronto(el) }
let g = null; // gesto: { el, t, id, x0, y0, dx, on, i, ponta }
let busy = false; let lastSwipe = 0; let fant = null; // { els: [foto, trilha], dir, k }

const TH = 64; const GAP = 12; const DUR = 240;
const topo = () => document.querySelector('#view .ctopo');

function tiraFantasma() { fant?.els.forEach((x) => x.remove()); fant = null; }
/** Põe ao lado a foto e a trilha do cume vizinho (`dir` 1 = o próximo, que entra pela direita), como irmãs das de agora: ficam
 * nas mesmas camadas (a foto embaixo do degradê, a trilha por cima) e andam com o mesmo --cx. */
function poeFantasma(el, t, i, dir) {
  if (fant?.dir === dir) return;
  tiraFantasma();
  const k = t.keys[i + dir]; if (!k) return;
  const tmp = document.createElement('div'); tmp.innerHTML = t.html(k);
  const els = [...tmp.children]; const ref = el.querySelector(':scope > .hbrand');
  for (const x of els) { x.classList.add('cghost'); x.setAttribute('aria-hidden', 'true'); x.dataset.ghost = k; x.style.setProperty('--cg', `${dir * (el.clientWidth + GAP)}px`); el.insertBefore(x, ref); }
  fant = { els, dir, k };
  cfg.pronto?.(el); // desenha a trilha do vizinho no tamanho real
}
function limpa(el) { tiraFantasma(); el?.classList.remove('cswp', 'cst'); el?.style.removeProperty('--cx'); busy = false; }
function volta(el) { busy = true; el.classList.add('cst'); el.style.setProperty('--cx', '0px'); setTimeout(() => limpa(el), DUR + 20); }
function trocar(el, dir) {
  const alvo = fant?.dir === dir ? fant.k : null;
  if (!alvo) { volta(el); return; }
  if (!cfg.anim()) { limpa(el); cfg.ir(alvo); return; }
  busy = true; el.classList.add('cst'); el.style.setProperty('--cx', `${-dir * (el.clientWidth + GAP)}px`);
  setTimeout(() => { try { cfg.ir(alvo); } catch (err) { console.error(err); } limpa(topo()); }, DUR + 10);
}

function down(e) {
  if (busy || e.button > 0 || e.isPrimary === false) return;
  const el = e.target.closest?.('#view .ctopo'); if (!el || e.target.closest('.icon')) return; // a engrenagem é só toque
  const t = cfg.estado(); if (!t) return;
  // um cume só: nada anda, mas o arraste é reconhecido, para o soltar não virar um toque que abre a coleção
  g = { el, t, id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, on: false, i: Math.max(0, t.keys.indexOf(t.cur)), ponta: false, fixo: t.keys.length < 2 };
}
function move(e) {
  if (!g || e.pointerId !== g.id) return;
  const dx = e.clientX - g.x0; const dy = e.clientY - g.y0;
  if (!g.on) {
    if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.4) { if (Math.abs(dy) > 16) g = null; return; }
    g.on = true; if (g.fixo) return;
    g.el.classList.remove('cst'); g.el.classList.add('cswp');
    try { g.el.setPointerCapture(e.pointerId); } catch { /* sem captura */ }
  }
  if (g.fixo) return;
  g.ponta = (dx > 0 && g.i <= 0) || (dx < 0 && g.i >= g.t.keys.length - 1); // no Básico (o primeiro) e no último: resiste
  g.dx = g.ponta ? dx * 0.22 : dx;
  if (g.ponta) tiraFantasma(); else poeFantasma(g.el, g.t, g.i, dx < 0 ? 1 : -1);
  g.el.style.setProperty('--cx', `${Math.round(g.dx)}px`);
  e.preventDefault?.();
}
function up(e) {
  if (!g || e.pointerId !== g.id) return;
  const { el, dx, on, ponta, fixo } = g; g = null; if (!on) return;
  lastSwipe = Date.now(); if (fixo) return;
  if (e.type === 'pointercancel' || ponta || Math.abs(dx) < Math.min(TH, el.clientWidth * 0.22)) { volta(el); return; }
  trocar(el, dx < 0 ? 1 : -1);
}

export function init(c) {
  cfg = c;
  document.addEventListener('pointerdown', down); document.addEventListener('pointermove', move, { passive: false });
  document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  // a foto é um link: sem isto, arrastar com o mouse começa o "arrastar e soltar" do navegador, que cancela o gesto
  document.addEventListener('dragstart', (e) => { if (e.target.closest?.('#view .ctopo')) e.preventDefault(); });
  // depois de um arraste, o toque que o navegador gera ao soltar não abre a coleção (a foto é um link)
  document.addEventListener('click', (e) => { if (Date.now() - lastSwipe < 350 && e.target.closest?.('#view .ctopo')) { e.stopPropagation(); e.preventDefault(); } }, true);
}
