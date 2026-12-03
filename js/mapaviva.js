// Mapa do percurso em tela cheia, para explorar (pedido do André, 30/11/2026: "o mapa não tem zoom, e nem como entrar nele pra
// explorar. Quero essa função. Se der pra colocar satélite, também quero. O nível de zoom que foi usado na visualização é o que
// deve constar no compartilhamento do percurso").
// - Abre ao tocar no mapa do resumo do treino (js/rotaui.js). Pinça e roda do mouse dão zoom (com fração), um dedo arrasta,
//   dois toques rápidos aproximam; + e − ao lado; "Mapa" ou "Satélite" embaixo; "Enquadrar" volta ao percurso todo.
// - A moldura "Área da imagem" mostra o que vai no percurso do Compartilhar. Ao fechar, o zoom, o centro e o mapa escolhido ficam
//   guardados com a rota (js/rotas.js setVista) e o Compartilhar usa essa vista (js/mapa.js vistaDe).
// - O app não tem zoom de pinça (index.html e styles.css): aqui a pinça é tratada à mão (touch-action: none no mapa).
// Os pedaços vêm de js/mapa.js (guardados no aparelho, abrem sem internet depois). Enquanto os do zoom novo não chegam, os do
// zoom anterior ficam por baixo, esticados, para o mapa não piscar.
import * as MP from './mapa.js';
import * as RT from './rotas.js';

let cfg = null; // { ic(nome), esc(txt), estilo() → 'dark' | 'sat', guardaEstilo(e), share(id), depois() }
let V = null; // mapa aberto: { id, el, box, layer, svg, quadro, tiles: Map(url → img), linhas, ini, fim, pts, cx, cy (centro, mundo no zoom 0), z, estilo, mudou, limpa, ptrs, toque, raf }

export const init = (c) => { cfg = c; addEventListener('resize', () => agenda()); };
export const aberto = () => !!V;

const zmax = () => MP.ESTILOS[V.estilo].max;
const tam = () => ({ w: V.box.clientWidth, h: V.box.clientHeight });
const agenda = () => { if (V && !V.raf) V.raf = requestAnimationFrame(desenha); };

/** Abre o mapa do treino `id` em tela cheia. `titulo` e `sub` vão no topo. Devolve false se o treino não tem rota. */
export function abrir(id, { titulo = 'Percurso', sub = '' } = {}) {
  const route = RT.get(id); if (!route || !cfg) return false;
  fechar(false);
  const { ic, esc } = cfg;
  const el = document.createElement('div');
  el.className = 'mviva'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Mapa do percurso');
  el.innerHTML = `<div class="mvmapa"><div class="tiles"></div><svg class="mvrota" aria-hidden="true"></svg><div class="mvquadro" aria-hidden="true"><span>Área da imagem</span></div></div>
    <header class="mvtopo"><button class="icon" data-mv="fechar" aria-label="Fechar o mapa">${ic('x')}</button><div class="mvtit"><b>${esc(titulo)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div></header>
    <div class="mvzoom" role="group" aria-label="Zoom"><button data-mv="mais" aria-label="Aproximar">+</button><button data-mv="menos" aria-label="Afastar">−</button></div>
    <footer class="mvbase"><div class="seg mvseg" role="group" aria-label="Tipo de mapa"><button data-mv="estilo" data-e="dark">Mapa</button><button data-mv="estilo" data-e="sat">Satélite</button></div>
      <div class="row gap2"><button class="btn outline grow" data-mv="ajustar">Enquadrar</button><button class="btn acc grow" data-mv="share">${ic('share')}Compartilhar</button></div>
      <small class="mvattr"></small></footer>`;
  document.body.append(el);
  const pts = MP.pontos(route);
  const linhas = []; for (const b of route.blocks) for (const seg of b.segs) if (seg.length) linhas.push(seg.map((p) => MP.mundo(p[0], p[1])));
  V = { id, el, box: el.querySelector('.mvmapa'), layer: el.querySelector('.tiles'), svg: el.querySelector('.mvrota'), quadro: el.querySelector('.mvquadro'), tiles: new Map(),
    linhas, ini: MP.mundo(pts[0][0], pts[0][1]), fim: MP.mundo(pts[pts.length - 1][0], pts[pts.length - 1][1]), pts,
    estilo: route.vista?.estilo || cfg.estilo(), mudou: false, limpa: false, ptrs: new Map(), toque: null, raf: 0 };
  if (route.vista) centra(route.vista); else enquadra();
  liga();
  marcaEstilo(); desenha();
  el.querySelector('[data-mv=fechar]').focus({ preventScroll: true });
  return true;
}

/** Fecha o mapa (guarda a vista, se a pessoa mexeu). Devolve true se havia um aberto (o Voltar do celular usa isto). */
export function fechar(depois = true) {
  if (!V) return false;
  guarda(); cancelAnimationFrame(V.raf);
  for (const img of V.tiles.values()) if (img.src.startsWith('blob:')) URL.revokeObjectURL(img.src);
  V.el.remove(); V = null;
  if (depois) cfg?.depois?.();
  return true;
}

function guarda() {
  if (V.mudou) { const [lat, lon] = MP.geo(V.cx, V.cy); const { w, h } = tam(); RT.setVista(V.id, { lat, lon, z: V.z, w, h, estilo: V.estilo }); }
  else if (V.limpa) RT.setVista(V.id, null);
}
function centra({ lat, lon, z }) { [V.cx, V.cy] = MP.mundo(lat, lon); V.z = z; }
function enquadra() { const { w, h } = tam(); centra(MP.ajuste(V.pts, w || 360, h || 640, 56, zmax())); }

/** Arrasta o mapa dx, dy pixels da tela. */
function anda(dx, dy) {
  const sc = 2 ** V.z; V.cx = (((V.cx - dx / sc) % 256) + 256) % 256; V.cy = Math.max(0, Math.min(256, V.cy - dy / sc));
}
/** Zoom de dz (com fração) mantendo parado o ponto [px, py] da tela. */
function zoomEm([px, py], dz) {
  const { w, h } = tam(); const s0 = 2 ** V.z; const qx = V.cx + (px - w / 2) / s0; const qy = V.cy + (py - h / 2) / s0;
  V.z = Math.max(3, Math.min(zmax() + 2, V.z + dz)); const s1 = 2 ** V.z;
  V.cx = qx - (px - w / 2) / s1; V.cy = Math.max(0, Math.min(256, qy - (py - h / 2) / s1));
}
const mexeu = () => { V.mudou = true; V.limpa = false; agenda(); };

function desenha() {
  if (!V) return; V.raf = 0;
  const { w, h } = tam(); if (!w || !h) return;
  const [lat, lon] = MP.geo(V.cx, V.cy);
  const v = MP.vistaEm({ lat, lon, z: V.z }, w, h, zmax());
  const sc = 2 ** V.z; const ox = V.cx * sc - w / 2; const oy = V.cy * sc - h / 2;
  const quer = new Set(); let prontos = true;
  for (const p of MP.pedacos(v)) {
    const u = MP.url(p, V.estilo); quer.add(u);
    const img = V.tiles.get(u) || pedaco(u, p.z, Math.round((p.left + v.x0) / p.ts), p.y);
    poe(img, p.left, p.top, p.ts, 2); if (!img.dataset.ok) prontos = false;
  }
  for (const [u, img] of V.tiles) {
    if (quer.has(u)) continue;
    const z = +img.dataset.z;
    if (prontos || img.dataset.e !== V.estilo || Math.abs(z - v.z) > 3 || !img.dataset.ok) { solta(u, img); continue; }
    const ts = 256 * 2 ** (V.z - z); poe(img, +img.dataset.x * ts - ox, +img.dataset.y * ts - oy, ts, 1); // zoom anterior, por baixo
  }
  const P = ([x, y]) => `${(x * sc - ox).toFixed(1)},${(y * sc - oy).toFixed(1)}`;
  V.svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const bola = (q, c) => { const [x, y] = P(q).split(','); return `<circle class="${c}" cx="${x}" cy="${y}" r="8"/>`; };
  V.svg.innerHTML = `${V.linhas.map((l) => `<polyline points="${l.map(P).join(' ')}"/>`).join('')}${bola(V.ini, 'rs')}${bola(V.fim, 're')}`;
  const fw = Math.min(w, h * MP.ASPECTO) * MP.MOLDURA; const fh = fw / MP.ASPECTO; // a mesma conta de vistaDe
  V.quadro.style.cssText = `left:${((w - fw) / 2).toFixed(1)}px;top:${((h - fh) / 2).toFixed(1)}px;width:${fw.toFixed(1)}px;height:${fh.toFixed(1)}px`;
  V.el.dataset.z = V.z.toFixed(2);
}
function poe(img, l, t, ts, zi) { img.style.cssText = `left:${l.toFixed(1)}px;top:${t.toFixed(1)}px;width:${(ts + 0.6).toFixed(1)}px;height:${(ts + 0.6).toFixed(1)}px;z-index:${zi}`; }
function solta(u, img) { if (img.src.startsWith('blob:')) URL.revokeObjectURL(img.src); img.remove(); V.tiles.delete(u); }
/** Pedaço novo: entra vazio e aparece quando chega (do aparelho ou da internet). Sem internet e nunca visto: fica o fundo. */
function pedaco(u, z, x, y) {
  const img = new Image(); img.className = 'tile'; img.alt = ''; img.draggable = false; img.decoding = 'async';
  Object.assign(img.dataset, { z, x, y, e: V.estilo }); V.tiles.set(u, img); V.layer.append(img);
  const dono = V;
  MP.pedaco(u).then((blob) => {
    if (V !== dono || V.tiles.get(u) !== img) return;
    if (!blob) { img.dataset.ok = '0'; img.style.visibility = 'hidden'; agenda(); return; }
    img.onload = () => { img.dataset.ok = '1'; agenda(); };
    img.onerror = () => { img.dataset.ok = '0'; agenda(); };
    img.src = URL.createObjectURL(blob);
  });
  return img;
}

function marcaEstilo() {
  for (const b of V.el.querySelectorAll('[data-mv=estilo]')) b.classList.toggle('on', b.dataset.e === V.estilo);
  V.el.querySelector('.mvattr').textContent = MP.credito(V.estilo);
}

function acao(k, b) {
  const { w, h } = tam();
  if (k === 'fechar') fechar();
  else if (k === 'mais' || k === 'menos') { zoomEm([w / 2, h / 2], k === 'mais' ? 1 : -1); mexeu(); }
  else if (k === 'ajustar') { enquadra(); V.mudou = false; V.limpa = true; agenda(); }
  else if (k === 'estilo') {
    if (b.dataset.e === V.estilo) return;
    V.estilo = b.dataset.e === 'sat' ? 'sat' : 'dark'; cfg.guardaEstilo?.(V.estilo); V.z = Math.min(V.z, zmax() + 2);
    if (!V.limpa && V.mudou === false) V.mudou = !!RT.get(V.id)?.vista; // a vista guardada passa a ter o mapa novo
    marcaEstilo(); agenda();
  } else if (k === 'share') { const id = V.id; fechar(false); cfg.share?.(id); }
}

const ponto = (e) => { const r = V.box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function liga() {
  V.el.addEventListener('click', (e) => { const b = e.target.closest('[data-mv]'); if (b && V) acao(b.dataset.mv, b); });
  V.el.addEventListener('keydown', (e) => {
    if (!V) return; const { w, h } = tam(); const c = [w / 2, h / 2];
    if (e.key === 'Escape') { e.preventDefault(); fechar(); } else if (e.key === '+' || e.key === '=') { zoomEm(c, 1); mexeu(); } else if (e.key === '-') { zoomEm(c, -1); mexeu(); }
    else if (e.key.startsWith('Arrow')) { const d = 80; anda(e.key === 'ArrowLeft' ? d : e.key === 'ArrowRight' ? -d : 0, e.key === 'ArrowUp' ? d : e.key === 'ArrowDown' ? -d : 0); mexeu(); }
  });
  const box = V.box;
  box.addEventListener('wheel', (e) => { e.preventDefault(); zoomEm(ponto(e), Math.max(-1, Math.min(1, -e.deltaY * 0.0025))); mexeu(); }, { passive: false });
  box.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    try { box.setPointerCapture(e.pointerId); } catch { /* sem captura */ }
    V.ptrs.set(e.pointerId, ponto(e)); if (V.ptrs.size === 1) V.toque = { p: ponto(e), t: Date.now(), longe: false };
    else if (V.toque) V.toque.longe = true;
  });
  box.addEventListener('pointermove', (e) => {
    if (!V?.ptrs.has(e.pointerId)) return;
    const p = ponto(e); const antes = [...V.ptrs.values()]; V.ptrs.set(e.pointerId, p); const agora = [...V.ptrs.values()];
    if (V.toque && Math.hypot(p[0] - V.toque.p[0], p[1] - V.toque.p[1]) > 8) V.toque.longe = true;
    if (agora.length === 1) { anda(p[0] - antes[0][0], p[1] - antes[0][1]); mexeu(); return; }
    const [a0, b0] = antes; const [a1, b1] = agora; // pinça: os dois primeiros dedos
    const m0 = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2]; const m1 = [(a1[0] + b1[0]) / 2, (a1[1] + b1[1]) / 2];
    const d0 = Math.hypot(a0[0] - b0[0], a0[1] - b0[1]); const d1 = Math.hypot(a1[0] - b1[0], a1[1] - b1[1]);
    anda(m1[0] - m0[0], m1[1] - m0[1]); if (d0 > 10 && d1 > 10) zoomEm(m1, Math.log2(d1 / d0)); mexeu();
  });
  const solta = (e) => {
    if (!V?.ptrs.has(e.pointerId)) return; V.ptrs.delete(e.pointerId);
    if (V.ptrs.size || e.type === 'pointercancel' || !V.toque || V.toque.longe) { if (!V.ptrs.size) V.toque = V.toque?.longe ? null : V.toque; return; }
    const agora = Date.now(); const p = ponto(e);
    if (V.ultimo && agora - V.ultimo.t < 320 && Math.hypot(p[0] - V.ultimo.p[0], p[1] - V.ultimo.p[1]) < 30) { zoomEm(p, 1); mexeu(); V.ultimo = null; } // dois toques: aproxima
    else V.ultimo = { p, t: agora };
    V.toque = null;
  };
  box.addEventListener('pointerup', solta); box.addEventListener('pointercancel', solta);
}
