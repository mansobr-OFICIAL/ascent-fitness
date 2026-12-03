// Encaixe da cabeça importada no avatar (funções puras, sem DOM, testadas em Node).
//
// Sistema do modelo (data/body3d.bin): mm, Z para cima, frente em -Y, lado L = x positivo. O GLB vem no sistema do
// glTF (Y para cima, rosto para +Z, x do lado esquerdo do retratado = x positivo). A conversão (x, y, z) -> (x, -z, y)
// é uma rotação (determinante +1): os triângulos não viram do avesso.
//
// Referências do écorché medidas em data/body3d.bin: topo da cabeça z = 1659, queixo z ≈ 1425 (altura vértice-queixo
// 234 mm), crânio entre y = -183 (frente) e y = +20 (atrás), centro em x = 0.

export const TOP_Z = 1659;
export const HEAD_H = 234;
export const SKULL_Y = [-183, 20];
export const FALLBACK_WIDTH = 152; // largura do crânio (metade de cima da cabeça), sem marcos do script
export const NECK_CY = -100; // eixo do pescoço no plano horizontal (y do modelo)

export const DEFAULT_ADJUST = { s: 1, dy: 0, dz: 0, tilt: 0 };
export const ADJUST_LIMITS = { s: [0.8, 1.2], dy: [-25, 25], dz: [-25, 25], tilt: [-15, 15] };

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (v, [lo, hi]) => Math.min(hi, Math.max(lo, Number.isFinite(+v) ? +v : 0));

/** Mantém o ajuste manual dentro dos limites (entrada do usuário nunca é confiável). */
export function clampAdjust(a) {
  const o = { ...DEFAULT_ADJUST, ...(a || {}) };
  return { s: clamp(o.s || 1, ADJUST_LIMITS.s), dy: clamp(o.dy, ADJUST_LIMITS.dy), dz: clamp(o.dz, ADJUST_LIMITS.dz), tilt: clamp(o.tilt, ADJUST_LIMITS.tilt) };
}

/** Unidade do arquivo pelo maior lado da caixa (cabeça humana: ~0,25 m, ~25 cm ou ~250 mm), ou pelo marco `units`. */
export function unitScale(bbox, extras) {
  const u = extras?.units;
  if (u === 'm') return 1000; if (u === 'cm') return 10; if (u === 'mm') return 1;
  const d = Math.max(bbox[3] - bbox[0], bbox[4] - bbox[1], bbox[5] - bbox[2]);
  if (d < 2) return 1000; // metros
  if (d < 60) return 10; // centímetros
  return 1; // milímetros
}

/**
 * Converte a geometria lida por readGlb para o sistema do modelo, em mm, ainda sem escala nem posição de encaixe.
 * Devolve { pos, idx, tris, bbox, chinZ, topZ } (chinZ e topZ vêm de extras.chinY e extras.topY, ou null).
 */
export function toModelFrame(geo) {
  const k = unitScale(geo.bbox, geo.extras);
  const n = geo.pos.length;
  const pos = new Float32Array(n);
  for (let i = 0; i < n; i += 3) { pos[i] = geo.pos[i] * k; pos[i + 1] = -geo.pos[i + 2] * k; pos[i + 2] = geo.pos[i + 1] * k; }
  const bbox = bboxOf(pos);
  const ex = geo.extras;
  const chinZ = Number.isFinite(ex?.chinY) ? ex.chinY * k : null;
  const topZ = Number.isFinite(ex?.topY) ? ex.topY * k : null;
  return { pos, idx: geo.idx, tris: geo.tris, bbox, chinZ: chinZ != null && topZ != null && topZ - chinZ > 50 ? chinZ : null, topZ: chinZ != null && topZ != null && topZ - chinZ > 50 ? topZ : null };
}

export function bboxOf(pos) {
  const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], pos[i + k]); b[k + 3] = Math.max(b[k + 3], pos[i + k]); }
  return b;
}

/**
 * Encaixe automático: escala uniforme e deslocamento (mm) que levam a cabeça ao lugar da cabeça do écorché.
 * Com os marcos do script (queixo e topo) a altura vértice-queixo vira 234 mm. Sem eles, usa a largura do crânio
 * (heurística: depende de a malha ter só a cabeça e um pedaço de pescoço, sem ombros).
 * Devolve { s, tx, ty, tz, chinZ, method } onde p' = s * p + t, e chinZ é o queixo depois do encaixe.
 */
export function autoFit(m) {
  let s; let topZ; let method;
  if (m.topZ != null) { s = HEAD_H / (m.topZ - m.chinZ); topZ = m.topZ; method = 'marcos'; } else {
    const [x0, , z0, x1, , z1] = m.bbox;
    const mid = z0 + (z1 - z0) * 0.5; let lo = Infinity; let hi = -Infinity;
    for (let i = 0; i < m.pos.length; i += 3) if (m.pos[i + 2] >= mid) { lo = Math.min(lo, m.pos[i]); hi = Math.max(hi, m.pos[i]); }
    const w = hi > lo ? hi - lo : x1 - x0;
    s = FALLBACK_WIDTH / Math.max(1, w); topZ = z1; method = 'largura';
  }
  const [x0, y0, , x1, y1] = m.bbox;
  const tx = -s * ((x0 + x1) / 2);
  const ty = (SKULL_Y[0] + SKULL_Y[1]) / 2 - s * ((y0 + y1) / 2);
  const tz = TOP_Z - s * topZ;
  return { s, tx, ty, tz, chinZ: TOP_Z - HEAD_H, method };
}

/**
 * Posição final: encaixe automático + ajuste manual (tamanho em torno do topo da cabeça, deslocamento em mm,
 * inclinação em graus em torno do queixo). Devolve um Float32Array novo (a geometria guardada não é alterada).
 */
export function placeHead(m, fit, adjust) {
  const a = clampAdjust(adjust);
  const out = new Float32Array(m.pos.length);
  const th = (a.tilt * Math.PI) / 180; const c = Math.cos(th); const sn = Math.sin(th);
  const pivotY = (SKULL_Y[0] + SKULL_Y[1]) / 2; const pivotZ = fit.chinZ;
  for (let i = 0; i < m.pos.length; i += 3) {
    let x = fit.s * m.pos[i] + fit.tx; let y = fit.s * m.pos[i + 1] + fit.ty; let z = fit.s * m.pos[i + 2] + fit.tz;
    // tamanho manual em torno do topo da cabeça (o topo fica no lugar)
    x *= a.s; y = pivotY + (y - pivotY) * a.s; z = TOP_Z + (z - TOP_Z) * a.s;
    // inclinação (acenar) em torno do queixo; positivo = cabeça para baixo
    const dy = y - pivotY; const dz = z - pivotZ;
    y = pivotY + dy * c - dz * sn; z = pivotZ + dy * sn + dz * c;
    out[i] = x; out[i + 1] = y + a.dy; out[i + 2] = z + a.dz;
  }
  return out;
}

/**
 * Colarinho: o pescoço do corpo engrossa ou afina pelo fator k (avatar.js, 0,60 a 1,30). Os vértices abaixo do queixo
 * acompanham esse fator em torno do eixo do pescoço; acima dele o efeito some aos poucos (nada muda no rosto).
 * Devolve a posição nova; k = 1 devolve uma cópia idêntica.
 */
export function applyCollar(pos, k, chinZ, { cy = NECK_CY, fadeBelow = 10, fadeAbove = 22 } = {}) {
  const out = pos.slice();
  if (!Number.isFinite(k) || Math.abs(k - 1) < 1e-6) return out;
  for (let i = 0; i < out.length; i += 3) {
    const w = 1 - smooth(chinZ - fadeBelow, chinZ + fadeAbove, out[i + 2]);
    if (w <= 0) continue;
    const f = 1 + (k - 1) * w;
    out[i] *= f; out[i + 1] = cy + (out[i + 1] - cy) * f;
  }
  return out;
}

/** Normais por vértice (média ponderada por área). */
export function vertexNormals(pos, idx) {
  const n = new Float32Array(pos.length);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3; const b = idx[t + 1] * 3; const c = idx[t + 2] * 3;
    const ux = pos[b] - pos[a]; const uy = pos[b + 1] - pos[a + 1]; const uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a]; const vy = pos[c + 1] - pos[a + 1]; const vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy; const ny = uz * vx - ux * vz; const nz = ux * vy - uy * vx;
    for (const o of [a, b, c]) { n[o] += nx; n[o + 1] += ny; n[o + 2] += nz; }
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return n;
}

/**
 * Peças do corpo que a cabeça importada esconde: as do grupo `outro` cujo centro fica acima de 1425 mm (altura do queixo):
 * rosto, crânio, mandíbula, dentes, língua, olhos e a musculatura do queixo. A regra do builder (1470) deixaria os dentes
 * e os músculos sob o queixo por fora da pele nova. Os músculos do pescoço (grupo `pescoco`) e o trapézio ficam.
 * `parts` = [{ g, c: [x, y, z] }].
 */
/**
 * Altura (mm, sistema do modelo) do corte das peças do écorché que sobem para dentro da cabeça importada: 1 mm acima do
 * ponto mais baixo da cabeça já posicionada (onde a pele do pescoço termina), e nunca acima de 18 mm do queixo (cabeça
 * sem pescoço). Acima dela fica só a pele; abaixo, o corpo.
 */
export const CLIP_ABOVE_CHIN = 18;
export function clipHeight(pos, chinZ) {
  let lo = Infinity;
  for (let i = 2; i < pos.length; i += 3) if (pos[i] < lo) lo = pos[i];
  return Math.min(lo + 1, chinZ + CLIP_ABOVE_CHIN);
}

/**
 * Corte inclinado (28/11/2026, pedido do André): a borda de baixo da pele da cabeça nem sempre é reta. A cabeça v6 saiu
 * do Blender com o corte subindo uns 15° para a nuca (a borda vai de ~1415 mm na frente a ~1451 mm atrás); com o corte
 * do corpo reto, na altura da frente, sobrava uma fresta de ~35 mm na nuca, sem pescoço nenhum. Aqui o corte segue a
 * borda: em volta do eixo do pescoço, o ponto mais baixo de cada setor; uma reta z = a + b·y (y = frente/trás do modelo)
 * pelos pontos, subida até passar 1 mm acima de todos (no máximo 10 mm de folga). Assim o pescoço do corpo original
 * continua até a pele da cabeça também atrás. Cabeça sem pescoço (borda acima de 18 mm do queixo): reto, como antes.
 * Devolve { a, b }: fica o corpo abaixo de z = a + b·y.
 */
export function clipSlope(pos, chinZ) {
  let lo = Infinity;
  for (let i = 2; i < pos.length; i += 3) if (pos[i] < lo) lo = pos[i];
  const z0 = clipHeight(pos, chinZ);
  if (!Number.isFinite(lo) || z0 < lo + 1 - 1e-6) return { a: z0, b: 0 };
  let cx = 0; let cy = 0; let n = 0; // eixo do pescoço: média dos pontos da faixa de baixo
  for (let i = 0; i < pos.length; i += 3) if (pos[i + 2] < lo + 40) { cx += pos[i]; cy += pos[i + 1]; n++; }
  if (n < 3) return { a: z0, b: 0 };
  cx /= n; cy /= n;
  const SET = 36; const best = new Array(SET).fill(null);
  for (let i = 0; i < pos.length; i += 3) {
    const z = pos[i + 2]; if (z > lo + 80) continue; // só a borda (a borda não sobe mais que isso de um lado ao outro)
    const s = Math.floor(((Math.atan2(pos[i + 1] - cy, pos[i] - cx) + Math.PI) / (2 * Math.PI)) * SET) % SET;
    if (!best[s] || z < best[s][1]) best[s] = [pos[i + 1], z];
  }
  const pts = best.filter(Boolean);
  if (pts.length < 8) return { a: z0, b: 0 };
  const my = pts.reduce((s, p) => s + p[0], 0) / pts.length; const mz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  let sxy = 0; let sxx = 0; for (const [y, z] of pts) { sxy += (y - my) * (z - mz); sxx += (y - my) ** 2; }
  const b = Math.max(-0.58, Math.min(0.58, sxx > 1e-6 ? sxy / sxx : 0)); // até ~30°
  const folga = Math.min(10, Math.max(...pts.map(([y, z]) => z - (mz + b * (y - my)))));
  return { a: mz - b * my + folga + 1, b: Math.abs(b) < 1e-3 ? 0 : b };
}

/** Plano do corte no sistema do modelo, normalizado, como [nx, ny, nz, constante]: fica o que tem distância >= 0. */
export function clipPlaneLocal({ a, b }) {
  const l = Math.hypot(b, 1);
  return [0, b / l, -1 / l, a / l];
}

/**
 * Afina o pescoço da cabeça importada para ele seguir o pescoço do corpo. O pescoço do FaceBuilder é genérico (não vem
 * das fotos): mais grosso, uns 40 mm mais para trás que o do écorché até a nuca, e aberto para os ombros embaixo
 * (sobrava uma aba com o oco à mostra). Aqui, em cada faixa de altura e em cada direção em volta do eixo do pescoço do
 * corpo, a pele encolhe até o contorno do corpo (mais NECK_MARGIN). Isso vale até uma altura que depende da direção:
 * na frente, 30 mm abaixo do queixo (acima é a parte de baixo do queixo e da mandíbula); atrás, na altura do queixo
 * (a nuca). Acima dela o efeito some aos poucos (NECK_FADE). Só encolhe (nunca engorda) e não mexe na altura dos pontos. Os
 * pontos de uma mesma faixa e direção encolhem na mesma proporção e o contorno final segue o do corpo, que afina para
 * cima: o pescoço não forma barriga nem dobra (a primeira versão, que só olhava a borda, franzia a nuca).
 * pos: cabeça já posicionada (placeHead); bodyPos: pontos do corpo perto do pescoço (xyz em sequência, sistema do
 * modelo, forma original). Sem corpo, devolve uma cópia.
 */
export const NECK_MARGIN = 2;
export const NECK_TOP = { front: -30, back: 0 }; // mm em relação ao queixo
export const NECK_FADE = { front: 20, back: 45 }; // atrás a transição é longa (sem dobra na nuca); na frente, curta (o queixo fica intacto)
const NECK_EDGE = 12; // mm acima da borda em que vale o contorno externo do corpo, sem suavizar
const NS = 36; const BIN = 3; const NECK_MIN_F = 0.5;
const sectorOf = (dx, dy) => ((Math.atan2(dx, dy) + Math.PI) / (2 * Math.PI)) * NS; // contínuo, de 0 a NS

/** Raio máximo por faixa de altura (BIN mm a partir de lo) e setor; NaN onde não há ponto. */
function radGrid(pos, lo, nb, cy) {
  const g = Array.from({ length: nb }, () => new Array(NS).fill(NaN));
  for (let i = 0; i < pos.length; i += 3) {
    const b = Math.floor((pos[i + 2] - lo) / BIN); if (b < 0 || b >= nb) continue;
    const dx = pos[i]; const dy = pos[i + 1] - cy;
    const s = Math.floor(sectorOf(dx, dy)) % NS; const d = Math.hypot(dx, dy);
    if (!(d <= g[b][s])) g[b][s] = d;
  }
  return g;
}
/** Setores vazios por interpolação (dando a volta) e `passes` suavizações em volta; null se a faixa quase não tem pontos. */
function fillRing(r, passes = 4) {
  if (r.filter(Number.isFinite).length < NS / 3) return null;
  const full = r.slice();
  for (let s = 0; s < NS; s++) {
    if (Number.isFinite(r[s])) continue;
    let a = 1; while (!Number.isFinite(r[(s - a + NS) % NS])) a++;
    let b = 1; while (!Number.isFinite(r[(s + b) % NS])) b++;
    const ra = r[(s - a + NS) % NS]; full[s] = ra + ((r[(s + b) % NS] - ra) * a) / (a + b);
  }
  let v = full;
  for (let k = 0; k < passes; k++) v = v.map((x, s) => (v[(s - 1 + NS) % NS] + 2 * x + v[(s + 1) % NS]) / 4);
  return v;
}
/** Grade completa: faixas vazias copiam a vizinha mais próxima; uma passada de suavização na altura. */
function fillGrid(g) {
  const rows = g.map(fillRing);
  if (!rows.some(Boolean)) return null;
  const full = rows.map((row, b) => {
    for (let d = 0; !row; d++) row = rows[b - d] || rows[b + d];
    return row;
  });
  const n = full.length; let v = full;
  for (let k = 0; k < 4; k++) v = v.map((row, b) => row.map((x, s) => (v[Math.max(0, b - 1)][s] + 2 * x + v[Math.min(n - 1, b + 1)][s]) / 4));
  return v;
}

export function fitNeck(pos, chinZ, bodyPos, { margin = NECK_MARGIN } = {}) {
  const out = pos.slice();
  let lo = Infinity; for (let i = 2; i < pos.length; i += 3) if (pos[i] < lo) lo = pos[i];
  if (!(chinZ - lo > 5) || !bodyPos?.length) return out;
  // eixo do pescoço do corpo na altura da borda: meio entre a frente e a nuca, perto de x = 0
  let yf = Infinity; let yb = -Infinity;
  for (let i = 0; i < bodyPos.length; i += 3) if (Math.abs(bodyPos[i + 2] - lo) <= BIN + 1 && Math.abs(bodyPos[i]) < 12) { yf = Math.min(yf, bodyPos[i + 1]); yb = Math.max(yb, bodyPos[i + 1]); }
  if (!(yb > yf)) return out; // corpo sem pescoço na altura da borda
  const cy = (yf + yb) / 2;
  const zMax = chinZ + NECK_TOP.back + NECK_FADE.back;
  const nb = Math.max(1, Math.ceil((zMax - lo) / BIN));
  const rb = fillGrid(radGrid(bodyPos, lo, nb, cy)); const rh = fillGrid(radGrid(pos, lo, nb, cy));
  if (!rb || !rh) return out;
  // Na borda, a suavização baixaria os picos do contorno do corpo e os músculos cortados (trapézio) ficariam para fora
  // da pele, com o corte à mostra. Ali vale o contorno externo de verdade (o maior raio do setor e dos dois vizinhos);
  // ele dá lugar ao suavizado até NECK_EDGE mm acima da borda.
  const [r0, r1] = radGrid(bodyPos, lo - BIN, 2, cy); // de lo - 3 a lo + 3 mm
  const raw = fillRing(r0.map((x, s) => (Number.isFinite(x) && !(x < r1[s]) ? x : r1[s])), 0);
  if (raw) {
    const env = raw.map((x, s) => Math.max(raw[(s - 1 + NS) % NS], x, raw[(s + 1) % NS]));
    rb.forEach((row, b) => { const t = Math.min(1, (b * BIN) / NECK_EDGE); row.forEach((x, s) => { row[s] = Math.max(x, x + (env[s] - x) * (1 - t)); }); });
  }
  // Só encolhe. (Deixar a borda alargar para cobrir o corte do trapézio, testado em 15/11/2026, fazia "asas" finas na
  // frente sem esconder o corte atrás.)
  const f = rb.map((row, b) => row.map((r, s) => Math.min(1, Math.max(NECK_MIN_F, (r + margin) / rh[b][s]))));
  if (f.every((row) => row.every((x) => x >= 1))) return out;
  const fAt = (b, s0, t) => { const a = f[b][(s0 + NS) % NS]; return a + (f[b][(s0 + 1) % NS] - a) * t; };
  for (let i = 0; i < out.length; i += 3) {
    const z = out[i + 2]; if (z >= zMax) continue;
    const dx = out[i]; const dy = out[i + 1] - cy; const rr = Math.hypot(dx, dy);
    const back = rr > 0 ? (1 + dy / rr) / 2 : 0.5; // 0 na frente, 1 atrás
    const zt = chinZ + NECK_TOP.front + (NECK_TOP.back - NECK_TOP.front) * back;
    const fade = NECK_FADE.front + (NECK_FADE.back - NECK_FADE.front) * back;
    const w = z <= zt ? 1 : 1 - smooth(zt, zt + fade, z); if (w <= 0) continue;
    const u = sectorOf(dx, dy) - 0.5; const s0 = Math.floor(u); const t = u - s0; // entre os centros dos setores
    const v = Math.min(nb - 1, Math.max(0, (z - lo) / BIN - 0.5)); const b0 = Math.floor(v); const b1 = Math.min(nb - 1, b0 + 1);
    const fa = fAt(b0, s0, t); const kk = fa + (fAt(b1, s0, t) - fa) * (v - b0);
    const k = 1 + (kk - 1) * w;
    out[i] = dx * k; out[i + 1] = cy + dy * k;
  }
  return out;
}

export function headPartIndices(parts, zMin = 1425) {
  const out = [];
  parts.forEach((p, i) => { if (p.g === 'outro' && p.c[2] > zMin) out.push(i); });
  return out;
}
