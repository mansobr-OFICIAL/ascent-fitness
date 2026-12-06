// Imagens para compartilhar (1080 × 1350, formato vertical do Instagram e do WhatsApp) no visual Volt.
// O app monta um "cartão" com textos já formatados; este módulo só desenha. Nunca recebe medidas nem peso do corpo.
// wrapText e fitLines são puras (testadas em Node); renderCard usa canvas e precisa do navegador.
import { currentSet, baseUrl, maskUrl, layersFor } from './bodythumb.js';
import { MARCA_BOX, MARCA_GRAD, MARCA_PATHS } from './marca.js';

export const W = 1080;
export const H = 1350;
/** Cartões com o avatar 3D (treino, resumo e corpo): um pouco mais altos, 3:4 (pedido do André, 15/11/2026). */
export const H_TALL = 1440;
/** Card completo do treino concluído (XP por item, nível, conquistas): vertical longo, 9:16 (stories). */
export const H_FULL = 1920;
const PAD = 66;
const C = { bg: '#0c0d0f', glow: '#1d2410', text: '#f3f4ef', muted: '#8d929a', accent: '#c6ff3d', line: 'rgba(255,255,255,0.1)', ink: '#0c0d0f' };
const FD = '"Barlow Condensed", "Arial Narrow", sans-serif';
const FB = 'Inter, system-ui, sans-serif';
/** Cores do cartão seguem o tema da interface (js/temas.js); o padrão é o Volt. */
export function setCardTheme(t) { if (t) Object.assign(C, { bg: t.bg, glow: t.glow, accent: t.accent, ink: t.ink }); }
/** Aura em uso (js/progress.js, escolhida em Nível e conquistas): vira um halo atrás do corpo nas imagens, como na tela. */
let AURA = null;
export function setCardAura(color) { AURA = color || null; }
export const getCardAura = () => AURA;
/** Halo da aura atrás do corpo (mesma ideia do CSS .b3dwrap.aura: elipse com a cor da aura esmaecendo para fora). */
function drawAuraHalo(ctx, box) {
  if (!AURA || !box.w || !box.h) return;
  const ry = box.h * 0.52; const rx = Math.min(box.w * 0.62, box.h * 0.4);
  ctx.save(); ctx.translate(box.x + box.w / 2, box.y + box.h * 0.48); ctx.scale(rx / ry, 1);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, ry);
  g.addColorStop(0, AURA); g.addColorStop(1, /^#[0-9a-f]{6}$/i.test(AURA) ? `${AURA}00` : AURA);
  ctx.globalAlpha = 0.42; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, ry, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
export const DIF_COLORS = { leve: '#7fd4ff', medio: '#ffb23d', dificil: '#ff5a1f' };

/** Quebra o texto em linhas que cabem em maxW. A última linha leva "…" se sobrar texto. */
export function wrapText(text, maxW, measure, maxLines = 3) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = []; let cur = '';
  for (let i = 0; i < words.length; i++) {
    const t = cur ? `${cur} ${words[i]}` : words[i];
    if (measure(t) <= maxW || !cur) { cur = t; continue; }
    lines.push(cur); cur = words[i];
    if (lines.length === maxLines) { cur = ''; lines[maxLines - 1] = ellipsis(`${lines[maxLines - 1]} ${words.slice(i).join(' ')}`, maxW, measure); break; }
  }
  if (cur) lines.push(cur);
  return lines.map((l) => (measure(l) > maxW ? ellipsis(l, maxW, measure) : l));
}
function ellipsis(s, maxW, measure) {
  if (measure(s) <= maxW) return s;
  let t = s;
  while (t.length > 1 && measure(`${t}…`) > maxW) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

/** Maior tamanho de fonte (de `sizes`) em que o título cabe em `maxLines` linhas. */
export function fitLines(text, maxW, measureAt, sizes, maxLines) {
  for (const s of sizes) {
    const m = (t) => measureAt(t, s);
    const lines = wrapText(text, maxW, m, maxLines);
    if (lines.length <= maxLines && !lines.some((l) => l.endsWith('…'))) return { size: s, lines };
  }
  const s = sizes[sizes.length - 1];
  return { size: s, lines: wrapText(text, maxW, (t) => measureAt(t, s), maxLines) };
}

const loadImg = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

async function fontsReady() {
  try {
    await Promise.all(['800 100px "Barlow Condensed"', '700 60px "Barlow Condensed"', '600 30px Inter', '400 30px Inter'].map((f) => document.fonts.load(f)));
  } catch { /* usa as fontes do sistema */ }
}

/** Corpo com músculos coloridos (as mesmas imagens das miniaturas). Devolve a altura desenhada. */
async function drawBody(ctx, body, x, y, w, maxH, base, thumbs) {
  const t = thumbs[body.view]; if (!t) return 0;
  // baseUrl/maskUrl: as mesmas imagens das miniaturas, inclusive as refeitas no aparelho com o rosto importado
  const skin = ['grafite', 'bronze', 'ouro'].includes(body.skin) ? body.skin : 'gesso';
  const baseImg = await loadImg(baseUrl(body.view, skin, base));
  if (!baseImg) return 0;
  let bw = w; let bh = (w * t.h) / t.w;
  if (bh > maxH) { bh = maxH; bw = (maxH * t.w) / t.h; }
  const bx = x + (w - bw) / 2;
  ctx.drawImage(baseImg, bx, y, bw, bh);
  const layers = layersFor(body.view, body.colors, thumbs).filter(([, c]) => typeof c === 'string'); // regiões no lugar do grupo, como nas miniaturas
  const masks = await Promise.all(layers.map(([m]) => loadImg(maskUrl(body.view, m, base))));
  const off = document.createElement('canvas'); off.width = Math.round(bw); off.height = Math.round(bh);
  const o = off.getContext('2d');
  layers.forEach(([, color], i) => {
    if (!masks[i]) return;
    o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, off.width, off.height);
    o.fillStyle = color; o.fillRect(0, 0, off.width, off.height);
    o.globalCompositeOperation = 'destination-in'; o.drawImage(masks[i], 0, 0, off.width, off.height);
    ctx.save(); if (body.glow) { ctx.shadowColor = color; ctx.shadowBlur = 28; }
    ctx.drawImage(off, bx, y, bw, bh); ctx.restore();
  });
  return bh;
}

function text(ctx, s, x, y, { font, color = C.text, align = 'left', spacing = 0 }) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  ctx.fillText(s, x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}
const measurer = (ctx, font) => (s) => { ctx.font = font; return ctx.measureText(s).width; };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

/**
 * Desenha o cartão. card: { kicker, title, sub?, stats?: [[valor, rótulo, destaque?]], note?, list?: [{ a, b?, tag?, ok? }],
 * big?, center?, art? (SVG; com artSize: [largura, altura] quando não é quadrada), body?: { view, colors, skin, glow? }, foot }.
 * Com avatar 3D: avatar: { snap: () => Promise<canvas|null> } (foto do 3D; sem ela, usa `body`) e
 *  - radar: { grupo: séries } → avatar à esquerda e gráfico aranha à direita, abaixo dos números (treino e resumo);
 *  - photo: true e legend: { items: [[cor, rótulo]], note } → foto grande do corpo com a legenda (tela Corpo).
 */
/** Símbolo do ASCENT (js/marca.js) em ouro, num quadrado de `size` px com o canto em (x, y). */
function drawMarca(ctx, x, y, size) {
  const k = size / 1024;
  ctx.save(); ctx.translate(x + MARCA_BOX.x * k, y + MARCA_BOX.y * k); ctx.scale(k, k);
  for (const part of ['big', 'face', 'small']) {
    const [x1, y1, x2, y2, stops] = MARCA_GRAD[part]; const g = ctx.createLinearGradient(x1, y1, x2, y2);
    for (const [o, c] of stops) g.addColorStop(o, c);
    ctx.fillStyle = g; ctx.fill(new Path2D(MARCA_PATHS[part]));
  }
  ctx.restore();
}

export async function renderCard(card, { base = currentSet().base, thumbs = currentSet().thumbs } = {}) {
  await fontsReady();
  const H = card.full ? H_FULL : card.avatar || card.mapa ? H_TALL : H_STD;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W * 0.8, H * 0.1, 0, W * 0.8, H * 0.1, W * 1.1);
  g.addColorStop(0, C.glow); g.addColorStop(0.55, C.bg); g.addColorStop(1, C.bg);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  const footY = H - PAD - 84; // linha acima do rodapé
  const inner = W - PAD * 2;
  // o conteúdo é desenhado à parte e centralizado na altura livre acima do rodapé
  const cc = document.createElement('canvas'); cc.width = W; cc.height = footY;
  const c2 = cc.getContext('2d');
  const shot = card.avatar ? await Promise.resolve(card.avatar.snap?.()).catch(() => null) : null;
  const art = card.art ? await loadImg(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(card.art)}`) : null; // arte da badge (SVG)
  const bottom = card.mapa ? await drawMapa(c2, card, inner, footY)
    : card.trophy ? drawTrophy(c2, card, inner, art)
    : card.center ? drawCenter(c2, card, inner, footY, art)
    : card.full ? await drawFull(c2, card, inner, footY, shot, base, thumbs)
    : card.avatar && card.photo ? await drawPhoto(c2, card, inner, footY, shot, base, thumbs)
      : card.avatar ? await drawAvatar(c2, card, inner, footY, shot, base, thumbs)
        : await drawSide(c2, card, inner, footY, base, thumbs);
  ctx.drawImage(cc, 0, Math.max(0, Math.round((footY - 40 - bottom) / 2)));

  // rodapé: marca à esquerda, texto à direita
  ctx.fillStyle = C.line; ctx.fillRect(PAD, footY, inner, 2);
  const fy = footY + 66;
  drawMarca(ctx, PAD - 8, fy - 48, 60);
  const fn = `800 44px ${FD}`; const nomeW = measurer(ctx, fn)('Ascent Fitness') + 14 * 4; // 14 letras com 4px entre elas
  text(ctx, 'Ascent Fitness', PAD + 62, fy, { font: fn, spacing: 4 });
  if (card.foot) {
    const f = `400 32px ${FB}`; const s = ellipsis(card.foot, inner - (62 + nomeW + 36), measurer(ctx, f));
    text(ctx, s, W - PAD, fy - 4, { font: f, color: C.muted, align: 'right' });
  }
  return cv;
}

const fdAt = (ctx) => (s, z) => { ctx.font = `800 ${z}px ${FD}`; return ctx.measureText(s).width; };
const H_STD = H;

/** Topo comum: kicker, título e linha de apoio. Devolve o y logo abaixo. */
function drawHead(ctx, card, inner) {
  let y = PAD + 30;
  text(ctx, card.kicker.toUpperCase(), PAD, y, { font: `600 30px ${FB}`, color: C.accent, spacing: 4 });
  y += 30;
  const t = fitLines(card.title.toUpperCase(), inner, fdAt(ctx), [112, 100, 88, 76], 2);
  for (const l of t.lines) { y += t.size * 0.95; text(ctx, l, PAD, y, { font: `800 ${t.size}px ${FD}` }); }
  if (card.sub) { y += 52; text(ctx, ellipsis(card.sub, inner, measurer(ctx, `400 34px ${FB}`)), PAD, y, { font: `400 34px ${FB}`, color: C.muted }); }
  return y;
}

/** Foto do 3D (ou o corpo das miniaturas, sem WebGL) centralizada na caixa. Devolve { x, y, w, h } desenhado. */
async function drawFigure(ctx, shot, card, box, base, thumbs) {
  drawAuraHalo(ctx, box);
  if (shot) {
    // o 3D sai com sobra transparente em volta: recorta pelo conteúdo para o corpo ocupar a caixa
    const r = opaqueBox(shot) || { x: 0, y: 0, w: shot.width, h: shot.height };
    const k = Math.min(box.w / r.w, box.h / r.h);
    const w = r.w * k; const h = r.h * k; const x = box.x + (box.w - w) / 2; const y = box.y + (box.h - h) / 2;
    ctx.drawImage(shot, r.x, r.y, r.w, r.h, x, y, w, h);
    // map: ponto da foto em fração (0..1 da largura e da altura) → ponto no cartão (etiquetas do corpo, 28/11/2026)
    return { x, y, w, h, map: (nx, ny) => ({ x: x + (nx * shot.width - r.x) * k, y: y + (ny * shot.height - r.y) * k }) };
  }
  if (!card.body) return { x: box.x, y: box.y, w: 0, h: 0 };
  const h = await drawBody(ctx, card.body, box.x, box.y, box.w, box.h, base, thumbs);
  return { x: box.x, y: box.y, w: box.w, h };
}

/** Retângulo com pixels não transparentes de um canvas (com 2% de margem), ou null se vazio. */
function opaqueBox(cv) {
  let data;
  try { data = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; } catch { return null; }
  let x0 = cv.width; let y0 = cv.height; let x1 = -1; let y1 = -1;
  for (let y = 0; y < cv.height; y += 2) for (let x = 0; x < cv.width; x += 2) {
    if (data[(y * cv.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return null;
  const m = Math.round(Math.max(cv.width, cv.height) * 0.02);
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(cv.width - 1, x1 + m); y1 = Math.min(cv.height - 1, y1 + m);
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Pontos do gráfico aranha: valores 0..max nos eixos, o primeiro para cima, no sentido horário. */
export function radarPoints(values, cx, cy, r) {
  const keys = Object.keys(values); const n = keys.length;
  const max = Math.max(10, ...Object.values(values));
  return keys.map((k, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; const t = Math.max(0, values[k]) / max;
    return { k, a, x: cx + Math.cos(a) * r * t, y: cy + Math.sin(a) * r * t, lx: cx + Math.cos(a) * r, ly: cy + Math.sin(a) * r };
  });
}

/** Gráfico aranha só com os nomes dos grupos (sem os números). */
function drawRadar(ctx, values, cx, cy, r) {
  const pts = radarPoints(values, cx, cy, r);
  const n = pts.length; if (n < 3) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 2;
  for (const k of [0.25, 0.5, 0.75, 1]) {
    ctx.beginPath();
    pts.forEach((p, i) => { const x = cx + Math.cos(p.a) * r * k; const y = cy + Math.sin(p.a) * r * k; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.closePath(); ctx.stroke();
  }
  for (const p of pts) { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p.lx, p.ly); ctx.stroke(); }
  ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
  ctx.globalAlpha = 0.32; ctx.fillStyle = C.accent; ctx.fill();
  ctx.globalAlpha = 1; ctx.strokeStyle = C.accent; ctx.lineWidth = 4; ctx.stroke();
  for (const p of pts) { ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fillStyle = C.accent; ctx.fill(); }
  ctx.restore();
  for (const p of pts) {
    const c = Math.cos(p.a); const s = Math.sin(p.a);
    const x = cx + c * (r + 22); const y = cy + s * (r + 22) + (s > 0.3 ? 30 : s < -0.3 ? -8 : 10);
    text(ctx, p.k, x, y, { font: `600 30px ${FB}`, color: C.text, align: Math.abs(c) < 0.3 ? 'center' : c > 0 ? 'left' : 'right' });
  }
}

/** Treino e resumo: título, números numa linha, e embaixo o avatar 3D (45°) ao lado do gráfico aranha. */
async function drawAvatar(ctx, card, inner, footY, shot, base, thumbs) {
  let y = drawHead(ctx, card, inner);
  if (card.stats?.length) {
    const n = Math.min(4, card.stats.length); const cw = inner / n;
    y += 34;
    card.stats.slice(0, n).forEach(([v, l, acc], i) => {
      const cx = PAD + i * cw;
      text(ctx, ellipsis(String(v), cw - 16, measurer(ctx, `800 72px ${FD}`)), cx, y + 66, { font: `800 72px ${FD}`, color: acc ? C.accent : C.text });
      text(ctx, String(l).toUpperCase(), cx, y + 104, { font: `500 26px ${FB}`, color: C.muted, spacing: 2 });
    });
    y += 120;
  }
  if (card.note) { y += 50; text(ctx, ellipsis(card.note, inner, measurer(ctx, `600 34px ${FB}`)), PAD, y, { font: `600 34px ${FB}`, color: C.accent }); }
  y += 30;
  const boxH = footY - 30 - y;
  const fw = Math.round(inner * 0.5);
  const fig = await drawFigure(ctx, shot, card, { x: PAD, y, w: fw, h: boxH }, base, thumbs);
  if (card.radar) {
    const rw = inner - fw; const r = Math.min(rw / 2 - 70, 190);
    drawRadar(ctx, card.radar, PAD + fw + rw / 2, y + Math.min(boxH, fig.h || boxH) / 2, r);
  }
  return y + Math.max(fig.h, card.radar ? 2 * 190 + 120 : 0);
}

/**
 * Card completo do treino: título, XP grande, XP por item, barra de nível, números, avatar com o gráfico aranha e, embaixo,
 * liberações, conquistas novas, recorde e meta da semana. card.full: { gain, lines: [{ a, b, v }], level: { text, sub, to },
 * prize, badges: [{ icon, nome }], goal }. As linhas de XP são cortadas (com "+ N") se faltar altura.
 */
async function drawFull(ctx, card, inner, footY, shot, base, thumbs) {
  const f = card.full; const limit = footY - 40;
  let y = drawHead(ctx, card, inner);
  y += 150; text(ctx, `+${f.gain} XP`, PAD, y, { font: `800 150px ${FD}`, color: C.accent });
  // rodapé do conteúdo: liberações, conquistas, recorde e meta (uma linha cada)
  const tail = [];
  if (f.prize) tail.push([f.prize, C.accent]);
  f.badges.slice(0, 3).forEach((b) => tail.push([`${b.icon}  ${b.nome}`, C.text]));
  if (f.badges.length > 3) tail.push([`+ ${f.badges.length - 3} conquistas`, C.muted]);
  if (card.note) tail.push([card.note, C.accent]);
  tail.push([f.goal, C.muted]);
  const tailH = tail.length * 54 + 10;
  const rowH = 82; const reserve = 190 + 150 + 300 + tailH + 40;
  const rows = Math.max(0, Math.min(f.lines.length, Math.floor((limit - y - reserve) / rowH)));
  y += 24;
  for (const it of f.lines.slice(0, rows)) {
    text(ctx, ellipsis(it.a, inner - 150, measurer(ctx, `600 34px ${FB}`)), PAD, y + 34, { font: `600 34px ${FB}` });
    if (it.b) text(ctx, ellipsis(it.b, inner - 150, measurer(ctx, `400 26px ${FB}`)), PAD, y + 66, { font: `400 26px ${FB}`, color: C.muted });
    text(ctx, `+${it.v}`, PAD + inner, y + 52, { font: `800 54px ${FD}`, color: C.accent, align: 'right' });
    y += rowH; ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(PAD, y - 6, inner, 2);
  }
  if (f.lines.length > rows) { y += 30; text(ctx, `+ ${f.lines.length - rows} itens`, PAD, y, { font: `600 28px ${FB}`, color: C.muted }); }
  // nível: nome, barra e o que falta
  y += 56; text(ctx, ellipsis(f.level.text, inner, measurer(ctx, `600 40px ${FB}`)), PAD, y, { font: `600 40px ${FB}` });
  y += 22; ctx.fillStyle = 'rgba(255,255,255,0.12)'; roundRect(ctx, PAD, y, inner, 22, 11); ctx.fill();
  ctx.fillStyle = C.accent; roundRect(ctx, PAD, y, Math.max(22, inner * Math.max(0, Math.min(1, f.level.to))), 22, 11); ctx.fill();
  y += 22 + 42; text(ctx, ellipsis(f.level.sub, inner, measurer(ctx, `400 30px ${FB}`)), PAD, y, { font: `400 30px ${FB}`, color: C.muted });
  // números: duração, séries e volume
  const st3 = (card.stats || []).filter((x) => !x[2]).slice(0, 3);
  if (st3.length) {
    const cw = inner / st3.length; y += 34;
    st3.forEach(([v, l], i) => {
      text(ctx, ellipsis(String(v), cw - 16, measurer(ctx, `800 72px ${FD}`)), PAD + i * cw, y + 66, { font: `800 72px ${FD}`, color: C.text });
      text(ctx, String(l).toUpperCase(), PAD + i * cw, y + 104, { font: `500 26px ${FB}`, color: C.muted, spacing: 2 });
    });
    y += 120;
  }
  // avatar com o mapa de calor e o gráfico aranha, no espaço que sobrou
  y += 20; const boxH = Math.max(240, limit - y - tailH);
  const fw = Math.round(inner * 0.5);
  const fig = await drawFigure(ctx, shot, card, { x: PAD, y, w: fw, h: boxH }, base, thumbs);
  if (card.radar) { const rw = inner - fw; const r = Math.min(rw / 2 - 70, 170, boxH / 2 - 40); drawRadar(ctx, card.radar, PAD + fw + rw / 2, y + boxH / 2, Math.max(80, r)); }
  y += Math.max(boxH, fig.h || 0) + 6;
  for (const [t, color] of tail) { y += 54; text(ctx, ellipsis(t, inner, measurer(ctx, `600 32px ${FB}`)), PAD, y - 12, { font: `600 32px ${FB}`, color }); }
  return Math.min(y, limit);
}

/** Tela Corpo: foto grande do corpo como está na tela e a legenda das cores. */
async function drawPhoto(ctx, card, inner, footY, shot, base, thumbs) {
  let y = drawHead(ctx, card, inner) + 30;
  const legH = card.legend ? 90 : 0;
  const fig = await drawFigure(ctx, shot, card, { x: PAD, y, w: inner, h: footY - 30 - y - legH }, base, thumbs);
  if (card.labels?.length && fig.map) drawBodyLabels(ctx, card.labels, fig, { x: PAD, y, w: inner, h: fig.h });
  y += fig.h + 40;
  if (card.legend) {
    let x = PAD; const f = `600 32px ${FB}`;
    for (const [color, label] of card.legend.items) {
      ctx.fillStyle = color; roundRect(ctx, x, y - 28, 34, 34, 9); ctx.fill();
      text(ctx, label, x + 48, y, { font: f });
      x += 48 + measurer(ctx, f)(label) + 40;
    }
    if (card.legend.note) text(ctx, card.legend.note, x, y, { font: `400 30px ${FB}`, color: C.muted });
    y += 20;
  }
  return y;
}

/**
 * Etiquetas do corpo no cartão (28/11/2026, pedido do André: o que estiver escolhido na tela, % ou cm): nome e valor nas
 * laterais, na altura do músculo, com a linha até o ponto, como na tela Corpo. labels: [{ col: 'l'|'r', nx, ny, name, val, color }].
 */
function drawBodyLabels(ctx, labels, fig, box) {
  const colW = 230; const gap = 92; const top = box.y + 20; const bottom = box.y + box.h - 20;
  for (const col of ['l', 'r']) {
    const items = labels.filter((l) => l.col === col).map((l) => ({ ...l, a: fig.map(l.nx, l.ny) })).sort((a, b) => a.a.y - b.a.y);
    const ys = items.map((it) => Math.min(bottom, Math.max(top, it.a.y)));
    for (let k = 1; k < ys.length; k++) ys[k] = Math.max(ys[k], ys[k - 1] + gap);
    if (ys.length && ys[ys.length - 1] > bottom) { ys[ys.length - 1] = bottom; for (let k = ys.length - 2; k >= 0; k--) ys[k] = Math.min(ys[k], ys[k + 1] - gap); }
    items.forEach((it, k) => {
      const ly = ys[k]; const left = col === 'l'; const lx = left ? box.x + colW : box.x + box.w - colW; const color = it.color || C.text;
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + (left ? 22 : -22), ly); ctx.lineTo(it.a.x, it.a.y); ctx.stroke();
      ctx.fillStyle = 'rgba(12,13,15,.8)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(it.a.x, it.a.y, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
      const tx = left ? lx - 10 : lx + 10; const al = left ? 'right' : 'left';
      text(ctx, ellipsis(it.name, colW - 20, measurer(ctx, `500 26px ${FB}`)), tx, ly - 12, { font: `500 26px ${FB}`, color: C.muted, align: al });
      text(ctx, ellipsis(it.val, colW - 20, measurer(ctx, `800 44px ${FD}`)), tx, ly + 32, { font: `800 44px ${FD}`, color, align: al });
    });
  }
}

/** Título em cima; números, lista e destaque à esquerda; corpo à direita. Devolve onde o conteúdo termina. */
async function drawSide(ctx, card, inner, footY, base, thumbs) {
  let y = PAD + 30;
  text(ctx, card.kicker.toUpperCase(), PAD, y, { font: `600 30px ${FB}`, color: C.accent, spacing: 4 });
  y += 30;
  const t = fitLines(card.title.toUpperCase(), inner, fdAt(ctx), [112, 100, 88, 76], 2);
  for (const l of t.lines) { y += t.size * 0.95; text(ctx, l, PAD, y, { font: `800 ${t.size}px ${FD}` }); }
  if (card.sub) { y += 52; text(ctx, ellipsis(card.sub, inner, measurer(ctx, `400 34px ${FB}`)), PAD, y, { font: `400 34px ${FB}`, color: C.muted }); }
  y += 50;
  const top = y;
  const bodyW = card.body ? (card.list ? 420 : 500) : 0;
  const colW = inner - (bodyW ? bodyW + 24 : 0);
  // figure: avatar 3D com o mapa de calor (recorde e rotina); sem ele, o corpo das miniaturas
  const shot = card.figure ? await Promise.resolve(card.figure.snap?.()).catch(() => null) : null;
  const fig = shot ? await drawFigure(ctx, shot, card, { x: W - PAD - bodyW, y: top, w: bodyW, h: footY - top - 60 }, base, thumbs) : null;
  const bodyH = !card.body ? 0 : fig ? fig.y + fig.h - top
    : (drawAuraHalo(ctx, { x: W - PAD - bodyW, y: top, w: bodyW, h: footY - top - 60 }), await drawBody(ctx, card.body, W - PAD - bodyW, top, bodyW, footY - top - 60, base, thumbs));

  if (card.stats?.length) {
    const cw = Math.min(colW / 2, 280);
    card.stats.slice(0, 4).forEach(([v, l, acc], i) => {
      const cx = PAD + (i % 2) * cw; const cy = top + Math.floor(i / 2) * 170;
      text(ctx, ellipsis(String(v), cw - 20, measurer(ctx, `800 84px ${FD}`)), cx, cy + 76, { font: `800 84px ${FD}`, color: acc ? C.accent : C.text });
      text(ctx, String(l).toUpperCase(), cx, cy + 120, { font: `500 28px ${FB}`, color: C.muted, spacing: 2 });
    });
    y = top + Math.ceil(Math.min(4, card.stats.length) / 2) * 170;
  }
  if (card.big) {
    const one = fitLines(card.big, colW, fdAt(ctx), [150, 130, 112, 96], 1);
    const f = one.lines[0]?.endsWith('…') ? fitLines(card.big, colW, fdAt(ctx), [130, 112, 96, 80], 2) : one;
    for (const l of f.lines) { y += f.size * 0.95; text(ctx, l, PAD, y, { font: `800 ${f.size}px ${FD}`, color: C.accent }); }
    y += 20;
  }
  if (card.note) {
    y += 20;
    const f = `600 36px ${FB}`;
    for (const l of wrapText(card.note, colW, measurer(ctx, f), 3)) { y += 46; text(ctx, l, PAD, y, { font: f, color: C.accent }); }
  }
  if (card.list?.length) {
    y += 10;
    const big = card.list.length <= 4; // poucas linhas (desafios): maiores
    const fa = `600 ${big ? 42 : 34}px ${FB}`; const fb = `400 ${big ? 34 : 30}px ${FB}`; const ft = `700 ${big ? 30 : 26}px ${FB}`;
    const rowH = big ? 136 : 96; const th = big ? 48 : 40;
    const max = Math.max(1, Math.floor((footY - 60 - y) / rowH));
    const rows = card.list.slice(0, max);
    for (const it of rows) {
      let x = PAD;
      if (it.tag) {
        ctx.font = ft; const tw = ctx.measureText(it.tag.text.toUpperCase()).width + 30;
        ctx.fillStyle = it.tag.color; roundRect(ctx, x, y + (big ? 18 : 14), tw, th, th / 2); ctx.fill();
        text(ctx, it.tag.text.toUpperCase(), x + 15, y + (big ? 53 : 44), { font: ft, color: C.ink, spacing: 1 });
        x += tw + 18;
      }
      const okW = it.ok ? 60 : 0;
      text(ctx, ellipsis(it.a, colW - (x - PAD) - okW, measurer(ctx, fa)), x, y + (big ? 56 : 46), { font: fa, color: it.ok === false ? C.muted : C.text });
      if (it.b) text(ctx, ellipsis(it.b, colW - (x - PAD), measurer(ctx, fb)), x, y + (big ? 104 : 84), { font: fb, color: C.muted });
      if (it.ok) text(ctx, '✓', PAD + colW, y + (big ? 60 : 48), { font: `800 ${big ? 56 : 44}px ${FD}`, color: C.accent, align: 'right' });
      y += rowH;
      ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(PAD, y - 2, colW, 2);
    }
    if (card.list.length > rows.length) { y += 40; text(ctx, `+ ${card.list.length - rows.length}`, PAD, y, { font: `600 30px ${FB}`, color: C.muted }); }
  }
  return Math.max(y, top + bodyH);
}

/** Percurso do GPS (30/11/2026): topo, o mapa grande com o percurso (card.mapa, de js/mapa.js) e 4 números numa linha.
 * O mapa é baixado antes (card.mapa.prep) e o card é pintado todo de uma vez: com espera no meio, o título sumia dentro do app. */
async function drawMapa(ctx, card, inner, footY) {
  const medida = document.createElement('canvas').getContext('2d'); // só mede onde o topo termina
  let y = drawHead(medida, card, inner) + 44;
  const mapH = Math.max(420, footY - y - 60 - 190);
  const prep = await Promise.resolve(card.mapa.prep(inner, mapH)).catch(() => null);
  drawHead(ctx, card, inner);
  ctx.save(); roundRect(ctx, PAD, y, inner, mapH, 28); ctx.clip();
  try { card.mapa.draw(ctx, prep, PAD, y, inner, mapH, { cor: C.accent }); } catch { /* sem mapa: fica o fundo */ }
  ctx.restore();
  ctx.strokeStyle = C.line; ctx.lineWidth = 2; roundRect(ctx, PAD, y, inner, mapH, 28); ctx.stroke();
  y += mapH + 40;
  const cw = inner / 4;
  (card.stats || []).slice(0, 4).forEach(([v, l, acc], i) => {
    const cx = PAD + i * cw;
    text(ctx, ellipsis(String(v), cw - 16, measurer(ctx, `800 72px ${FD}`)), cx, y + 66, { font: `800 72px ${FD}`, color: acc ? C.accent : C.text });
    text(ctx, String(l).toUpperCase(), cx, y + 108, { font: `500 26px ${FB}`, color: C.muted, spacing: 2 });
  });
  return y + 130;
}

/** Conquista e nível: tudo centralizado, com um símbolo grande. Devolve onde o conteúdo termina. */
function drawCenter(ctx, card, inner, _footY, art = null) {
  const cx = W / 2; let y = PAD + 30;
  text(ctx, card.kicker.toUpperCase(), cx, y, { font: `600 32px ${FB}`, color: C.accent, align: 'center', spacing: 4 });
  if (card.big) {
    const emoji = /\p{Extended_Pictographic}/u.test(card.big);
    const size = emoji ? 280 : 360;
    ctx.save(); ctx.shadowColor = 'rgba(198,255,61,0.35)'; ctx.shadowBlur = 90;
    y += 40 + size * (emoji ? 1.05 : 0.95);
    text(ctx, card.big, cx, y, { font: emoji ? `${size}px ${FB}` : `800 ${size}px ${FD}`, color: C.accent, align: 'center' });
    ctx.restore();
  }
  if (art) { const [aw, ah] = card.artSize || [430, 430]; y += 56; ctx.drawImage(art, cx - aw / 2, y, aw, ah); y += ah - 6; } // artSize: arte que não é quadrada (a trilha do cartão da subida)
  const t = fitLines(card.title.toUpperCase(), inner, fdAt(ctx), [130, 112, 96, 80], 2);
  y += 40;
  for (const l of t.lines) { y += t.size * 0.95; text(ctx, l, cx, y, { font: `800 ${t.size}px ${FD}`, align: 'center' }); }
  if (card.sub) {
    const f = `400 38px ${FB}`;
    y += 10;
    for (const l of wrapText(card.sub, inner, measurer(ctx, f), 2)) { y += 52; text(ctx, l, cx, y, { font: f, color: C.muted, align: 'center' }); }
  }
  if (card.note) {
    const f = `600 38px ${FB}`;
    y += 30;
    for (const l of wrapText(card.note, inner, measurer(ctx, f), 2)) { y += 52; text(ctx, l, cx, y, { font: f, color: C.accent, align: 'center' }); }
  }
  return y + 20;
}

/** "#RRGGBB" com transparência (0..1); outras cores voltam como vieram. */
const alpha = (c, a) => (/^#[0-9a-f]{6}$/i.test(c) ? `${c}${Math.round(a * 255).toString(16).padStart(2, '0')}` : c);

/** Medalha de reserva, desenhada no canvas, para quando a arte da badge (SVG) não carrega no aparelho. */
function drawMedalFallback(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.lineJoin = 'round';
  const hex = (k) => { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 3; const x = cx + Math.cos(a) * r * k; const y = cy + Math.sin(a) * r * k; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.closePath(); };
  hex(1); ctx.fillStyle = '#14181f'; ctx.fill(); ctx.lineWidth = r * 0.07; ctx.strokeStyle = color; ctx.stroke();
  hex(0.8); ctx.lineWidth = r * 0.025; ctx.strokeStyle = alpha(color, 0.5); ctx.stroke();
  ctx.lineWidth = r * 0.09; ctx.lineCap = 'round'; ctx.strokeStyle = color; // o cume da marca
  ctx.beginPath(); ctx.moveTo(cx - r * 0.42, cy + r * 0.22); ctx.lineTo(cx, cy - r * 0.38); ctx.lineTo(cx + r * 0.42, cy + r * 0.22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - r * 0.2, cy + r * 0.22); ctx.lineTo(cx, cy - r * 0.04); ctx.lineTo(cx + r * 0.2, cy + r * 0.22); ctx.stroke();
  ctx.restore();
}

/**
 * Conquista (28/11/2026, pedido do André: "dar vontade em quem vê e não conhece o app"): a badge grande, com brilho e
 * raios na cor do metal, a raridade, o nome, o que ela pede e "a subida até aqui" (treinos, XP, nível e há quanto tempo).
 * card.trophy: { color, rank, journey: [[valor, rótulo, destaque?]], since }.
 */
function drawTrophy(ctx, card, inner, art) {
  const T = card.trophy; const color = T.color || C.accent; const cx = W / 2; let y = PAD + 30;
  text(ctx, card.kicker.toUpperCase(), cx, y, { font: `600 32px ${FB}`, color: C.accent, align: 'center', spacing: 4 });
  const size = 400; const top = y + 40; const cy = top + size / 2;
  // raios e brilho atrás da badge
  ctx.save(); ctx.translate(cx, cy);
  for (let i = 0; i < 18; i++) {
    ctx.rotate((Math.PI * 2) / 18);
    const g = ctx.createLinearGradient(0, 0, 0, -430); g.addColorStop(0, alpha(color, 0.22)); g.addColorStop(1, alpha(color, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-26, -430); ctx.lineTo(26, -430); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, 340);
  halo.addColorStop(0, alpha(color, 0.45)); halo.addColorStop(0.5, alpha(color, 0.12)); halo.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, 340, 0, Math.PI * 2); ctx.fill();
  if (art) { ctx.save(); ctx.shadowColor = alpha(color, 0.6); ctx.shadowBlur = 60; ctx.drawImage(art, cx - size / 2, top, size, size); ctx.restore(); }
  else drawMedalFallback(ctx, cx, cy, size * 0.42, color);
  y = top + size + 10;
  if (T.rank) { y += 34; text(ctx, T.rank.toUpperCase(), cx, y, { font: `700 30px ${FB}`, color, align: 'center', spacing: 5 }); }
  const t = fitLines(card.title.toUpperCase(), inner, fdAt(ctx), [116, 100, 88, 76], 2);
  y += 16;
  for (const l of t.lines) { y += t.size * 0.95; text(ctx, l, cx, y, { font: `800 ${t.size}px ${FD}`, align: 'center' }); }
  if (card.sub) {
    const f = `400 36px ${FB}`; y += 6;
    for (const l of wrapText(card.sub, inner - 60, measurer(ctx, f), 2)) { y += 46; text(ctx, l, cx, y, { font: f, color: C.muted, align: 'center' }); }
  }
  const J = T.journey || [];
  if (J.length) {
    y += 36; const ph = 180;
    roundRect(ctx, PAD, y, inner, ph, 28); ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = C.line; ctx.stroke();
    text(ctx, 'A SUBIDA ATÉ AQUI', cx, y + 46, { font: `600 26px ${FB}`, color: C.muted, align: 'center', spacing: 5 });
    const colW = inner / J.length;
    J.forEach(([v, rot, hi], i) => {
      const x = PAD + colW * i + colW / 2;
      const fv = `800 ${String(v).length > 7 ? 60 : 72}px ${FD}`;
      text(ctx, ellipsis(String(v), colW - 24, measurer(ctx, fv)), x, y + 120, { font: fv, color: hi ? C.accent : C.text, align: 'center' });
      text(ctx, ellipsis(rot, colW - 24, measurer(ctx, `400 28px ${FB}`)), x, y + 160, { font: `400 28px ${FB}`, color: C.muted, align: 'center' });
      if (i) { ctx.fillStyle = C.line; ctx.fillRect(PAD + colW * i, y + 74, 2, 90); }
    });
    y += ph;
  }
  if (T.since) { y += 48; text(ctx, ellipsis(T.since, inner, measurer(ctx, `600 32px ${FB}`)), cx, y, { font: `600 32px ${FB}`, color: C.text, align: 'center' }); }
  return y + 20;
}

/** Canvas → blob JPEG (bem menor que PNG para passar pela ponte do Android). */
export const toBlob = (cv, q = 0.92) => new Promise((ok) => cv.toBlob((b) => ok(b), 'image/jpeg', q));
