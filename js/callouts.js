// Etiquetas com linhas sobre o corpo 3D da tela Corpo (nome do músculo e % de variação nas laterais,
// com uma linha até um ponto no músculo). O layout é puro (testável em Node); o desenho usa o DOM.

/**
 * Músculos com etiqueta em cada lado do corpo. col 'l' = coluna da esquerda da tela.
 * half = metade do modelo onde fica o ponto: de frente, a esquerda da tela é o lado x<0 do modelo; de costas, o x>0.
 */
export const SIDES = {
  front: {
    l: ['ombros', 'biceps', 'antebraco', 'quadriceps'],
    r: ['peito', 'abdomen', 'panturrilha'],
  },
  back: {
    l: ['ombros', 'triceps', 'gluteos', 'posterior'],
    r: ['costas', 'lombar', 'panturrilha'],
  },
};
export const COL = 84; // largura de cada coluna de etiquetas (px); o corpo é enquadrado entre elas
export const GAP = 44; // distância vertical mínima entre etiquetas da mesma coluna (px)
const TOP = 52; // abaixo do selo do cenário
const BOTTOM = 22;

/** Lista de âncoras para o lado visto: [{ m, col, g, dir, half }] só com os músculos em `keep`. */
export function anchorList(side, keep) {
  const s = SIDES[side] || SIDES.front;
  const out = [];
  for (const col of ['l', 'r']) {
    const half = (col === 'l') === (side === 'front') ? -1 : 1;
    for (const m of s[col]) if (keep.has(m)) out.push({ m, col, g: m, dir: side === 'back' ? 'back' : 'front', half });
  }
  return out;
}

/** Opacidade pela normal: some quando o ponto vira de lado (0 até 0,15) e aparece inteira a partir de 0,45. */
export function fade(facing) {
  const t = Math.min(1, Math.max(0, (facing - 0.15) / 0.3));
  return t * t * (3 - 2 * t);
}

/**
 * Posição vertical das etiquetas de uma coluna: cada uma tenta ficar na altura do seu ponto, sem sobrepor (GAP)
 * e dentro do canvas. items: [{ y }] em qualquer ordem. Devolve as alturas na mesma ordem.
 */
export function spread(items, h, gap = GAP, top = TOP) {
  const ord = items.map((it, i) => ({ i, y: it.y })).sort((a, b) => a.y - b.y);
  const lo = Math.max(TOP, top); const hi = Math.max(lo, h - BOTTOM);
  const ys = ord.map((o) => Math.min(hi, Math.max(lo, o.y)));
  for (let k = 1; k < ys.length; k++) ys[k] = Math.max(ys[k], ys[k - 1] + gap); // empurra para baixo
  if (ys.length && ys[ys.length - 1] > hi) { // passou do fim: empurra de volta para cima
    ys[ys.length - 1] = hi;
    for (let k = ys.length - 2; k >= 0; k--) ys[k] = Math.min(ys[k], ys[k + 1] - gap);
  }
  const out = new Array(items.length);
  ord.forEach((o, k) => { out[o.i] = ys[k]; });
  return out;
}

/**
 * Layout completo. pts: saída de projectAnchors (mesma ordem de `list`). Devolve as etiquetas visíveis:
 * [{ m, col, ax, ay, lx, ly, alpha }], com (lx, ly) o ponto da etiqueta onde a linha começa.
 * top: { l, r } = altura mínima de cada coluna (a da direita fica abaixo dos botões sobre o 3D).
 */
export function layout(list, pts, w, h, top = {}) {
  const vis = [];
  list.forEach((a, i) => {
    const p = pts[i];
    if (!p || !p.inside) return;
    const alpha = fade(p.facing);
    if (alpha <= 0.02) return;
    vis.push({ m: a.m, col: a.col, ax: p.x, ay: p.y, alpha });
  });
  for (const col of ['l', 'r']) {
    const c = vis.filter((v) => v.col === col);
    const ys = spread(c.map((v) => ({ y: v.ay })), h, GAP, top[col] || TOP);
    c.forEach((v, k) => { v.ly = ys[k]; v.lx = col === 'l' ? COL : w - COL; });
  }
  return vis;
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Desenha as etiquetas em `box` (camada sobre o canvas). info(m) = { name, pct, color }.
 * Reaproveita os elementos por músculo e lado da tela, para não piscar a cada quadro.
 */
export function draw(box, vis, info, w, h) {
  let svg = box.querySelector('svg');
  if (!svg) { box.innerHTML = '<svg aria-hidden="true"></svg>'; svg = box.firstChild; }
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('width', w); svg.setAttribute('height', h);
  let lines = '';
  const seen = new Set();
  for (const v of vis) {
    const it = info(v.m);
    if (!it) continue;
    const id = `${v.col}-${v.m}`;
    seen.add(id);
    const dx = v.col === 'l' ? 12 : -12;
    const col = it.color || 'var(--text)';
    lines += `<g opacity="${v.alpha.toFixed(2)}"><polyline points="${v.lx + (v.col === 'l' ? 2 : -2)},${v.ly} ${v.lx + dx},${v.ly} ${v.ax},${v.ay}" fill="none" stroke="${esc(col)}" stroke-width="1.5"/>`
      + `<circle cx="${v.ax}" cy="${v.ay}" r="4.5" fill="rgba(12,13,15,.75)" stroke="${esc(col)}" stroke-width="2"/></g>`;
    let el = box.querySelector(`[data-id="${id}"]`);
    if (!el) { el = document.createElement('div'); el.className = `cl ${v.col}`; el.dataset.id = id; box.append(el); }
    const html = `<small>${esc(it.name)}</small><b style="color:${esc(col)}">${esc(it.pct)}</b>`;
    if (el.innerHTML !== html) el.innerHTML = html;
    el.dataset.m = v.m;
    el.style.top = `${v.ly}px`;
    el.style.opacity = v.alpha.toFixed(2);
    if (v.col === 'l') { el.style.left = '0'; el.style.right = ''; el.style.width = `${v.lx}px`; } else { el.style.right = '0'; el.style.left = ''; el.style.width = `${w - v.lx}px`; }
  }
  svg.innerHTML = lines;
  box.querySelectorAll('.cl').forEach((el) => { if (!seen.has(el.dataset.id)) el.remove(); });
}
