/*
 * Percurso do GPS sobre um mapa (pedido do André, 30/11/2026: "Quero que o percurso seja desenhado em um mapa"). Mapa escolhido
 * por ele: Esri cinza escuro (Canvas/World_Dark_Gray_Base), sem conta nem chave. Primeiro ele escolheu a CARTO, mas ela passou a
 * exigir chave (todo pedaço vinha escrito "API KEY REQUIRED"). Escuro combina com os temas do app, que são todos escuros; o cinza
 * claro fica pronto para um tema claro. Zoom até 16 (o máximo desse mapa).
 * Satélite (pedido do André, 30/11/2026: "Se der pra colocar satélite, também quero"): Esri World_Imagery, também sem chave,
 * zoom até 19. Tocar no mapa abre o mapa em tela cheia para explorar (js/mapaviva.js): pinça, arraste, + e −, Mapa ou Satélite.
 * O zoom e o centro que a pessoa deixou ficam guardados com a rota (rota.vista) e são os do percurso no Compartilhar (vistaDe).
 *
 * O que sai do aparelho: só os pedidos dos pedaços de mapa (256 px, "tiles") da região do percurso, ao servidor da Esri. A rota
 * em si nunca sai. Cada pedaço baixado fica guardado no aparelho (Cache Storage "ascent-mapa-v1"), então o mesmo treino abre o
 * mapa sem internet depois da primeira vez. Sem internet e nunca visto: o percurso aparece no fundo liso, como antes.
 * Crédito obrigatório: Esri e os dados (OpenStreetMap e outros).
 *
 * Projeção de Mercator (a dos mapas da web): pixels globais com 256 px por pedaço no zoom z. As funções puras (vista, pedacos,
 * projetar, url) são testadas em Node; html, pintar e desenhar usam o navegador.
 */
export const CACHE = 'ascent-mapa-v1';
export const CREDITO = '© Esri · © OpenStreetMap';
const T = 256; const ZMIN = 3; const ZMAX = 16;
const ARC = 'https://server.arcgisonline.com/ArcGIS/rest/services';
/** Mapas: nome no botão, zoom máximo dos pedaços, crédito e endereço do pedaço (a Esri pede z/y/x). */
export const ESTILOS = {
  dark: { nome: 'Mapa', max: 16, credito: CREDITO, url: (p) => `${ARC}/Canvas/World_Dark_Gray_Base/MapServer/tile/${p.z}/${p.y}/${p.x}` },
  light: { nome: 'Mapa', max: 16, credito: CREDITO, url: (p) => `${ARC}/Canvas/World_Light_Gray_Base/MapServer/tile/${p.z}/${p.y}/${p.x}` },
  sat: { nome: 'Satélite', max: 19, credito: '© Esri · Maxar · Earthstar Geographics', url: (p) => `${ARC}/World_Imagery/MapServer/tile/${p.z}/${p.y}/${p.x}` },
};
const est = (e) => ESTILOS[e] || ESTILOS.dark;
/** Crédito obrigatório do mapa escolhido. */
export const credito = (estilo) => est(estilo).credito;

const lonX = (lon, z) => ((lon + 180) / 360) * T * 2 ** z;
const latY = (lat, z) => { const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * T * 2 ** z; };
/** Ponto [lat, lon] em pixels do mundo no zoom 0 (0 a 256). */
export const mundo = (lat, lon) => [lonX(lon, 0), latY(lat, 0)];
/** Volta: pixels do mundo no zoom 0 → [lat, lon]. */
export const geo = (x, y) => [(Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / T))) * 180) / Math.PI, (x / T) * 360 - 180];

/** Todos os pontos [lat, lon] da rota (js/rotas.js: blocks[].segs[][]). */
export const pontos = (route) => { const out = []; for (const b of route?.blocks || []) for (const seg of b.segs || []) for (const p of seg) out.push(p); return out; };

/** Enquadramento: o maior zoom (até zmax) em que o percurso cabe em w × h (com folga pad), centrado. */
export function vista(pts, w, h, pad = 24, zmax = ZMAX) {
  if (!pts?.length) return null;
  let z = zmax;
  for (; z > ZMIN; z--) {
    const xs = pts.map((p) => lonX(p[1], z)); const ys = pts.map((p) => latY(p[0], z));
    if (Math.max(...xs) - Math.min(...xs) <= w - 2 * pad && Math.max(...ys) - Math.min(...ys) <= h - 2 * pad) break;
  }
  const xs = pts.map((p) => lonX(p[1], z)); const ys = pts.map((p) => latY(p[0], z));
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2; const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  return { z, s: 1, zf: z, x0: cx - w / 2, y0: cy - h / 2, w, h };
}

/**
 * Vista com centro e zoom dados; o zoom pode ter fração (a pinça). Os pedaços são os do zoom inteiro mais perto (até zmax, o
 * máximo do mapa), esticados pela fração (`s`); acima do máximo, até 2 zooms a mais, os do máximo esticados.
 */
export function vistaEm({ lat, lon, z }, w, h, zmax = ZMAX) {
  const zf = Math.max(ZMIN, Math.min(zmax + 2, +z || ZMIN)); const zt = Math.max(ZMIN, Math.min(zmax, Math.round(zf))); const s = 2 ** (zf - zt);
  return { z: zt, s, zf, x0: lonX(lon, zt) * s - w / 2, y0: latY(lat, zt) * s - h / 2, w, h };
}

/** Centro e zoom (inteiro) que enquadram os pontos em w × h, para abrir o mapa em tela cheia. null sem pontos. */
export function ajuste(pts, w, h, pad = 48, zmax = ZMAX) {
  const v = vista(pts, w, h, pad, zmax); if (!v) return null;
  const [lat, lon] = geo((v.x0 + w / 2) / 2 ** v.z, (v.y0 + h / 2) / 2 ** v.z);
  return { lat, lon, z: v.z };
}

/** Formato aproximado do mapa na imagem do Compartilhar (js/sharecard.js drawMapa: 948 de largura, uns 730 de altura). */
export const ASPECTO = 1.3;
/** A "Área da imagem" ocupa 90% do que cabe na tela: a moldura fica visível e o que está nela é o que vai na imagem. */
export const MOLDURA = 0.9;
/**
 * A vista do mapa numa caixa w × h a partir do que a pessoa deixou no mapa em tela cheia (`route.vista` = { lat, lon, z, w, h,
 * estilo }; decisão do André, 30/11/2026: "O nível de zoom que foi usado na visualização é o que deve constar no compartilhamento
 * do percurso"). Mesmo centro; o zoom põe na caixa a maior área com o formato dela que cabe no meio da tela da pessoa (a
 * "Área da imagem" marcada no mapa). Sem vista guardada: enquadra o percurso todo.
 */
export function vistaDe(route, w, h, pad = 40) {
  const t = route?.vista; const e = est(t?.estilo);
  if (t && [t.lat, t.lon, t.z, t.w, t.h].every(Number.isFinite) && t.w > 0 && t.h > 0) {
    const larg = Math.min(t.w, t.h * (w / h)) * MOLDURA;
    return vistaEm({ lat: t.lat, lon: t.lon, z: t.z + Math.log2(w / larg) }, w, h, e.max);
  }
  return vista(pontos(route), w, h, pad, e.max);
}

/** Ponto [lat, lon] na vista: [x, y] em pixels da caixa. */
export const projetar = (v, p) => [Math.round((lonX(p[1], v.z) * (v.s || 1) - v.x0) * 10) / 10, Math.round((latY(p[0], v.z) * (v.s || 1) - v.y0) * 10) / 10];

/** Pedaços de mapa que cobrem a vista: { z, x, y, left, top, ts } (left/top e o lado ts em pixels da caixa). */
export function pedacos(v) {
  const n = 2 ** v.z; const ts = T * (v.s || 1); const out = [];
  for (let ty = Math.floor(v.y0 / ts); ty * ts < v.y0 + v.h; ty++) {
    if (ty < 0 || ty >= n) continue;
    for (let tx = Math.floor(v.x0 / ts); tx * ts < v.x0 + v.w; tx++) out.push({ z: v.z, x: ((tx % n) + n) % n, y: ty, left: tx * ts - v.x0, top: ty * ts - v.y0, ts });
  }
  return out;
}

/** Endereço do pedaço. estilo: 'dark' (cinza escuro, o padrão), 'light' (cinza claro) ou 'sat' (satélite). */
export const url = (p, estilo = 'dark') => est(estilo).url(p);

/** Linhas do percurso (uma por trecho) já projetadas, e a partida e a chegada. */
export function tracado(v, route) {
  const linhas = []; for (const b of route?.blocks || []) for (const seg of b.segs || []) if (seg.length > 1) linhas.push(seg.map((p) => projetar(v, p)));
  const all = pontos(route);
  return { linhas, ini: projetar(v, all[0]), fim: projetar(v, all[all.length - 1]) };
}

/* ---------- navegador ---------- */

/** Pedaços guardados no aparelho, no máximo (explorar o satélite baixa muitos; os mais antigos saem primeiro). */
export const GUARDA = 1500;
let novos = 0;
async function enxuga(cache) {
  try { const ks = await cache.keys(); for (const k of ks.slice(0, Math.max(0, ks.length - GUARDA))) await cache.delete(k); } catch { /* sem como enxugar */ }
}
/** O pedaço de mapa como Blob: do aparelho, se já foi baixado; senão da internet (e guarda). null se não deu. */
export async function pedaco(u) {
  try {
    const cache = globalThis.caches ? await caches.open(CACHE) : null;
    const hit = cache && await cache.match(u); if (hit) return await hit.blob();
    const res = await fetch(u, { mode: 'cors' }); if (!res.ok) return null;
    if (cache) { await cache.put(u, res.clone()).catch(() => {}); if (++novos % 100 === 0) enxuga(cache); }
    return await res.blob();
  } catch { return null; }
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (a, b) => `${Math.round((a / b) * 10000) / 100}%`;

/**
 * Caixa do mapa (w × h lógicos, escala com a largura do card): percurso por cima; os pedaços entram depois, em pintar().
 * `abrir` = id do treino: a caixa vira um botão que abre o mapa em tela cheia (js/mapaviva.js).
 */
export function html(route, { w = 360, h = 200, estilo = 'dark', label = 'Percurso do GPS', abrir = '' } = {}) {
  const v = vista(pontos(route), w, h, 24, est(estilo).max); if (!v) return '';
  const t = tracado(v, route);
  const tiles = pedacos(v).map((p) => ({ u: url(p, estilo), l: pct(p.left, w), t: pct(p.top, h), s: pct(p.ts, w), sh: pct(p.ts, h) }));
  const bt = abrir ? ` role="button" tabindex="0" data-action="mapa-abrir" data-id="${esc(abrir)}" aria-label="${esc(label)}. Toque para abrir o mapa"` : '';
  return `<div class="mapa semmapa${abrir ? ' mapabre' : ''}" style="aspect-ratio:${w}/${h}" data-tiles="${esc(JSON.stringify(tiles))}"${bt}><div class="tiles"></div>
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${esc(label)}">${t.linhas.map((l) => `<polyline points="${l.map((p) => p.join(',')).join(' ')}"/>`).join('')}<circle class="rs" cx="${t.ini[0]}" cy="${t.ini[1]}" r="5"/><circle class="re" cx="${t.fim[0]}" cy="${t.fim[1]}" r="5"/></svg>
    ${abrir ? '<span class="mapaexp" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>Explorar</span>' : ''}<span class="attr">${esc(credito(estilo))}</span></div>`;
}

/** Baixa (ou pega do aparelho) os pedaços de cada caixa de mapa dentro de root. Sem nenhum pedaço, a caixa fica lisa. */
export function pintar(root) {
  for (const box of root?.querySelectorAll?.('.mapa[data-tiles]:not([data-pintado])') || []) {
    box.dataset.pintado = '1';
    let tiles = []; try { tiles = JSON.parse(box.dataset.tiles); } catch { /* caixa sem pedaços */ }
    const layer = box.querySelector('.tiles');
    for (const t of tiles) {
      pedaco(t.u).then((blob) => {
        if (!blob || !box.isConnected) return;
        const img = new Image(); img.className = 'tile'; img.alt = ''; img.decoding = 'async';
        img.style.cssText = `left:${t.l};top:${t.t};width:${t.s};height:${t.sh}`;
        img.onload = () => { URL.revokeObjectURL(img.src); box.classList.remove('semmapa'); };
        img.src = URL.createObjectURL(blob); layer.appendChild(img);
      });
    }
  }
}

/**
 * Imagem do Compartilhar, em duas etapas: preparar() baixa (ou pega do aparelho) os pedaços da caixa w × h; desenhar() pinta tudo
 * de uma vez, sem espera no meio. Dentro do app, desenhar no canvas com esperas entre um pedaço e outro apagava o que já estava
 * pintado (o título do card sumia e só o último pedaço ficava), por isso o card só desenha depois que tudo chegou.
 */
export async function preparar(route, w, h, { estilo = route?.vista?.estilo || 'dark' } = {}) {
  const v = vistaDe(route, w, h); if (!v) return null; // sem vista guardada, pedaços de 256 px em tamanho real: nítidos
  const imgs = await Promise.all(pedacos(v).map(async (p) => {
    const blob = await pedaco(url(p, estilo)); if (!blob) return null;
    try { return { p, bmp: await createImageBitmap(blob) }; } catch { return null; } // pedaço com defeito
  }));
  return { v, route, estilo, imgs: imgs.filter(Boolean) };
}

/** Pinta mapa e percurso no canvas, na caixa x, y, w, h (px do canvas), com o que preparar() trouxe. Devolve true se o mapa veio. */
export function desenhar(ctx, prep, x, y, w, h, { cor = '#20D7DF', fundo = '#1F2E3A' } = {}) {
  if (!prep) return false; const { v, route } = prep; const k = 1;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = fundo; ctx.fillRect(x, y, w, h);
  for (const { p, bmp } of prep.imgs) { ctx.drawImage(bmp, x + p.left * k, y + p.top * k, p.ts * k, p.ts * k); bmp.close?.(); }
  const veio = prep.imgs.length > 0;
  const t = tracado(v, route); const P = ([a, b]) => [x + a * k, y + b * k];
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [lw, c] of [[14, 'rgba(0,0,0,0.5)'], [8, cor]]) {
    ctx.strokeStyle = c; ctx.lineWidth = lw;
    for (const l of t.linhas) { ctx.beginPath(); l.forEach((p, i) => { const [a, b] = P(p); if (i) ctx.lineTo(a, b); else ctx.moveTo(a, b); }); ctx.stroke(); }
  }
  for (const [p, c] of [[t.ini, '#3ddc84'], [t.fim, '#ff5a5f']]) { const [a, b] = P(p); ctx.beginPath(); ctx.arc(a, b, 14, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.stroke(); }
  ctx.font = '500 24px Inter, system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  const cr = credito(prep.estilo); const cw = ctx.measureText(cr).width;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x + w - cw - 28, y + h - 42, cw + 28, 42);
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText(cr, x + w - 14, y + h - 13);
  ctx.restore();
  return veio;
}
