// Miniaturas do corpo oficial (funções puras, sem DOM): escolhe a vista e monta o HTML em camadas.
// Imagens geradas por scripts/build_body_thumbs.mjs: data/thumbs/<vista>.webp (base) e <vista>-<músculo>.webp (máscara);
// o corpo feminino fica em data/thumbs_f/.
import { THUMBS } from './thumbsdata.js';
import { THUMBS_F } from './thumbsdata_f.js';
import { REGIONS, REGIONS_OF } from './regioes.js';
import { pesosDe } from './auxiliares.js';

// Um conjunto de miniaturas por corpo (o campo "Avatar" do perfil escolhe): pasta das imagens e índice de máscaras.
export const SETS = { M: { base: 'data/thumbs', thumbs: THUMBS }, F: { base: 'data/thumbs_f', thumbs: THUMBS_F } };
let SET = SETS.M;
/** Corpo das miniaturas: 'F' = feminino; qualquer outro valor = masculino. */
export function setAvatar(key) { SET = SETS[key === 'F' ? 'F' : 'M']; }
export const currentSet = () => SET;

export const CARD_VIEWS = ['fu', 'bu', 'fl', 'bl']; // quadradas, para cartões
export const SKIN_DIRS = ['gesso', 'grafite', 'bronze', 'ouro', 'adamantium']; // gesso fica na raiz de data/thumbs
const UPPER = new Set(['fu', 'bu']);
// Enquadramento de cada vista (crop: faixa vertical do corpo, 0 = pés, 1 = topo). Usado por scripts/build_body_thumbs.mjs
// e por js/headthumbs.js (que refaz no aparelho as vistas com a cabeça importada).
export const VIEWS = {
  fu: { w: 384, h: 384, crop: [0.5, 1.0], back: false, label: 'frente, tronco' },
  bu: { w: 384, h: 384, crop: [0.5, 1.0], back: true, label: 'costas, tronco' },
  fl: { w: 384, h: 384, crop: [0.0, 0.56], back: false, label: 'frente, pernas' },
  bl: { w: 384, h: 384, crop: [0.0, 0.56], back: true, label: 'costas, pernas' },
  ff: { w: 300, h: 600, crop: [0, 1], back: false, label: 'frente, corpo inteiro' },
  bf: { w: 300, h: 600, crop: [0, 1], back: true, label: 'costas, corpo inteiro' },
};

// Imagens trocadas no aparelho (rosto importado, js/headthumbs.js): chave `${pasta}|${acabamento}|${vista}` para a
// base e `${pasta}|m|${vista}-${músculo}` para a máscara; valor = URL (blob:). Sem troca, valem os arquivos de data/.
const OVR = new Map();
let onMiss = null;
const skinOf = (skin) => (SKIN_DIRS.includes(skin) ? skin : 'gesso');
export function setOverride(key, url) { if (url) OVR.set(key, url); else OVR.delete(key); }
export function clearOverrides() { OVR.clear(); }
/** Chamado quando uma miniatura pede uma vista sem troca pronta (ex.: acabamento novo); quem gera decide se faz. */
export function setMissHook(fn) { onMiss = fn; }
export function baseUrl(view, skin = 'gesso', base = SET.base) {
  const sk = skinOf(skin); const o = OVR.get(`${base}|${sk}|${view}`);
  if (!o && onMiss) onMiss(base, sk, view);
  return o || (sk === 'gesso' ? `${base}/${view}.webp` : `${base}/${sk}/${view}.webp`);
}
export function maskUrl(view, m, base = SET.base) { return OVR.get(`${base}|m|${view}-${m}`) || `${base}/${view}-${m}.webp`; }

/** Peso de cada músculo numa lista de itens { ex, sets }: principal = séries; auxiliar, séries × o peso de fadiga dele
 *  (js/auxdata.js; antes de 06/12/2026, metade). As miniaturas mostram o quanto cada músculo trabalha, como o mapa de calor. */
export function muscleWeights(items, byId) {
  const w = {};
  for (const it of items || []) {
    const ex = byId[it.ex]; if (!ex) continue;
    const n = Math.max(1, +it.sets || 1);
    for (const [m, p] of Object.entries(pesosDe(ex, 'f'))) w[m] = (w[m] || 0) + n * p;
  }
  return w;
}

/**
 * Vista que mais mostra os músculos pesados: soma de peso × área visível do músculo na vista. A área favorece os
 * músculos grandes, que são os que se leem numa miniatura (peito e tríceps: frente; costas e bíceps: costas).
 * Empate: tronco, depois frente.
 */
export function pickView(weights, views = CARD_VIEWS, thumbs = SET.thumbs) {
  let pick = views[0]; let top = -1;
  for (const v of views) {
    let s = 0;
    for (const [m, w] of Object.entries(weights)) s += w * (thumbs[v]?.masks?.[m] || 0);
    s += (UPPER.has(v) ? 1e-6 : 0) + (v[0] === 'f' ? 1e-7 : 0);
    if (s > top) { top = s; pick = v; }
  }
  return pick;
}

/** Intensidade 0..1 de cada músculo a partir dos pesos (o mais pesado = 1). Músculos abaixo de `min` somem. */
export function intensities(weights, min = 0.12) {
  const max = Math.max(0, ...Object.values(weights));
  const out = {};
  if (!max) return out;
  for (const [m, w] of Object.entries(weights)) { const k = w / max; if (k >= min) out[m] = Math.round(k * 100) / 100; }
  return out;
}

const attr = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * HTML da miniatura. colors: { músculo: cor CSS } (ou { músculo: { c: cor, o: opacidade } }).
 * Músculos sem máscara na vista são ignorados. `base` é o caminho da pasta de imagens.
 * Regiões (js/regioes.js): se o mapa traz cor de alguma região de um grupo, a camada do grupo sai e entram as das regiões
 * (a região sem cor fica na base, como no corpo 3D).
 */
/**
 * Camadas [músculo ou região, cor] de uma vista: só as que têm máscara nela. O grupo sai quando alguma região colorida dele
 * tem máscara na vista (ela pinta no lugar); se nenhuma tem (região escondida naquela vista), o grupo fica, para não sumir.
 */
export function layersFor(view, colors = {}, thumbs = SET.thumbs) {
  const t = thumbs[view]; if (!t) return [];
  const ok = ([, c]) => c && (typeof c === 'string' || c.c);
  const porRegiao = new Set(Object.entries(colors || {}).filter((e) => REGIONS[e[0]] && t.masks[e[0]] && ok(e)).map(([r]) => REGIONS[r].g));
  return Object.entries(colors || {}).filter(([m, c]) => t.masks[m] && ok([m, c]) && !(REGIONS_OF[m] && porRegiao.has(m)));
}

export function thumbHtml(view, colors = {}, { cls = '', label = '', base = SET.base, thumbs = SET.thumbs, skin = 'gesso', aura = null } = {}) {
  const t = thumbs[view]; if (!t) return '';
  const layers = layersFor(view, colors, thumbs).map(([m, c]) => {
    const color = typeof c === 'string' ? c : c.c; const op = typeof c === 'string' ? 1 : c.o ?? 1;
    const url = maskUrl(view, m, base);
    return `<i data-m="${attr(m)}" style="background:${attr(color)};-webkit-mask-image:url(${url});mask-image:url(${url})${op < 1 ? `;opacity:${op}` : ''}"></i>`;
  }).join('');
  // acabamento (fase 2): imagem de base própria; as máscaras são as mesmas
  const sk = skinOf(skin);
  const img = baseUrl(view, sk, base);
  // data-v/data-sk/data-b: para refreshThumbs trocar a imagem quando a versão com o rosto importado ficar pronta
  // aura escolhida (18/11/2026): halo atrás do corpo, na cor da aura (CSS .bthumb.aura)
  return `<span class="bthumb sk-${sk} ${attr(cls)}${aura ? ' aura' : ''}" data-v="${attr(view)}" data-sk="${sk}" data-b="${attr(base)}" style="aspect-ratio:${t.w}/${t.h}${aura ? `;--aura:${attr(aura)}` : ''}"${label ? ` role="img" aria-label="${attr(label)}"` : ' aria-hidden="true"'}><img src="${attr(img)}" alt="" loading="lazy" decoding="async">${layers}</span>`;
}

/** Atualiza as miniaturas já na tela com as URLs de agora (depois de gerar ou apagar as trocas). */
export function refreshThumbs(root = globalThis.document) {
  if (!root?.querySelectorAll) return;
  for (const el of root.querySelectorAll('.bthumb[data-v]')) {
    const v = el.dataset.v; const b = el.dataset.b;
    const img = el.querySelector('img'); const u = baseUrl(v, el.dataset.sk, b);
    if (img && img.getAttribute('src') !== u) img.setAttribute('src', u);
    for (const i of el.querySelectorAll('i[data-m]')) {
      const mu = `url(${maskUrl(v, i.dataset.m, b)})`;
      if (i.style.maskImage !== mu) { i.style.webkitMaskImage = mu; i.style.maskImage = mu; }
    }
  }
}
