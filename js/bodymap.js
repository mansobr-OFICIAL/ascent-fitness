// Corpo em SVG com regiões clicáveis. Interface estável: bodyMap({fill, side, selected}).
// Quando o corpo 3D substituir este desenho, só este arquivo muda.
import { MUSCLES } from './data.js';

const L = (x) => 200 - x; // espelha em torno do eixo central (x=100)

const BASE = `
<circle class="mbase" cx="100" cy="30" r="17"/>
<rect class="mbase" x="92" y="44" width="16" height="14" rx="5"/>
<rect class="mbase" x="64" y="58" width="72" height="116" rx="24"/>
<rect class="mbase" x="32" y="68" width="24" height="108" rx="12"/>
<rect class="mbase" x="144" y="68" width="24" height="108" rx="12"/>
<rect class="mbase" x="68" y="166" width="31" height="184" rx="15"/>
<rect class="mbase" x="101" y="166" width="31" height="184" rx="15"/>`;

const shapes = {
  front: [
    ['pescoco', `<rect x="91" y="42" width="18" height="16" rx="6"/>`],
    ['ombros', `<ellipse cx="58" cy="76" rx="15" ry="13"/>`],
    ['ombros', `<ellipse cx="142" cy="76" rx="15" ry="13"/>`],
    ['peito', `<rect x="70" y="70" width="29" height="30" rx="11"/>`],
    ['peito', `<rect x="101" y="70" width="29" height="30" rx="11"/>`],
    ['abdomen', `<rect x="82" y="104" width="36" height="58" rx="11"/>`],
    ['biceps', `<ellipse cx="44" cy="102" rx="9" ry="21"/>`],
    ['biceps', `<ellipse cx="156" cy="102" rx="9" ry="21"/>`],
    ['antebraco', `<ellipse cx="44" cy="150" rx="9" ry="21"/>`],
    ['antebraco', `<ellipse cx="156" cy="150" rx="9" ry="21"/>`],
    ['abdutores', `<ellipse cx="70" cy="190" rx="5" ry="16"/>`],
    ['abdutores', `<ellipse cx="130" cy="190" rx="5" ry="16"/>`],
    ['adutores', `<ellipse cx="96" cy="212" rx="5" ry="26"/>`],
    ['adutores', `<ellipse cx="104" cy="212" rx="5" ry="26"/>`],
    ['quadriceps', `<ellipse cx="82" cy="232" rx="13" ry="46"/>`],
    ['quadriceps', `<ellipse cx="118" cy="232" rx="13" ry="46"/>`],
    ['panturrilha', `<ellipse cx="83" cy="316" rx="11" ry="27"/>`],
    ['panturrilha', `<ellipse cx="117" cy="316" rx="11" ry="27"/>`],
  ],
  back: [
    ['pescoco', `<rect x="91" y="42" width="18" height="16" rx="6"/>`],
    ['trapezio', `<path d="M100 56 L127 70 L117 94 L100 88 L83 94 L73 70 Z"/>`],
    ['ombros', `<ellipse cx="58" cy="78" rx="15" ry="13"/>`],
    ['ombros', `<ellipse cx="142" cy="78" rx="15" ry="13"/>`],
    ['costas', `<path d="M70 98 L98 104 L98 142 L78 142 Q66 122 70 98 Z"/>`],
    ['costas', `<path d="M${L(70)} 98 L${L(98)} 104 L${L(98)} 142 L${L(78)} 142 Q${L(66)} 122 ${L(70)} 98 Z"/>`],
    ['lombar', `<rect x="86" y="146" width="28" height="24" rx="9"/>`],
    ['triceps', `<ellipse cx="44" cy="102" rx="9" ry="21"/>`],
    ['triceps', `<ellipse cx="156" cy="102" rx="9" ry="21"/>`],
    ['antebraco', `<ellipse cx="44" cy="150" rx="9" ry="21"/>`],
    ['antebraco', `<ellipse cx="156" cy="150" rx="9" ry="21"/>`],
    ['gluteos', `<ellipse cx="86" cy="186" rx="15" ry="16"/>`],
    ['gluteos', `<ellipse cx="114" cy="186" rx="15" ry="16"/>`],
    ['abdutores', `<ellipse cx="68" cy="196" rx="5" ry="12"/>`],
    ['abdutores', `<ellipse cx="132" cy="196" rx="5" ry="12"/>`],
    ['posterior', `<ellipse cx="83" cy="244" rx="14" ry="40"/>`],
    ['posterior', `<ellipse cx="117" cy="244" rx="14" ry="40"/>`],
    ['panturrilha', `<ellipse cx="83" cy="316" rx="11" ry="27"/>`],
    ['panturrilha', `<ellipse cx="117" cy="316" rx="11" ry="27"/>`],
  ],
};

const BACK_ONLY = new Set(['costas', 'trapezio', 'lombar', 'triceps', 'gluteos', 'posterior']);
/** Lado do corpo em que o músculo aparece melhor. */
export const sideOf = (m) => (BACK_ONLY.has(m) ? 'back' : 'front');

/** Mapa de calor: branco, amarelo, laranja, vermelho (0..1). */
export function heatColor(v) {
  if (!(v > 0)) return 'var(--mzero)';
  const stops = [[0, [236, 236, 244]], [0.35, [255, 224, 120]], [0.65, [255, 140, 60]], [1, [235, 30, 30]]];
  const t = Math.max(0, Math.min(1, v));
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [t0, a] = stops[i - 1]; const [t1, b] = stops[i];
      const k = (t - t0) / (t1 - t0);
      return `rgb(${a.map((x, j) => Math.round(x + (b[j] - x) * k)).join(',')})`;
    }
  }
  return 'rgb(235,30,30)';
}

function fig(side, fill, selected, label) {
  const body = shapes[side].map(([m, svg]) => {
    const cls = 'mz' + (selected === m ? ' sel' : '');
    return svg.replace(/^<(\w+)/, `<$1 class="${cls}" data-muscle="${m}" style="fill:${fill(m)}"`);
  }).join('');
  return `<figure class="fig"><svg viewBox="0 0 200 352" role="img" aria-label="${side === 'front' ? 'Frente' : 'Costas'}">${BASE}${body}</svg>${label ? `<figcaption>${side === 'front' ? 'Frente' : 'Costas'}</figcaption>` : ''}</figure>`;
}

/**
 * fill(músculo) -> cor CSS. side: 'both' | 'front' | 'back'. selected: músculo com contorno.
 * Cliques são tratados por delegação em app.js (atributo data-muscle).
 */
export function bodyMap({ fill = () => 'var(--mzero)', side = 'both', selected = null } = {}) {
  const sides = side === 'both' ? ['front', 'back'] : [side];
  return `<div class="bodymap ${side}">${sides.map((s) => fig(s, fill, selected, side === 'both')).join('')}</div>`;
}

/** Miniatura com um único músculo destacado (como nos cartões de rotina). */
export function muscleThumb(muscle, color = 'var(--fat)') {
  const side = sideOf(muscle);
  const lower = ['quadriceps', 'posterior', 'panturrilha', 'adutores', 'abdutores', 'gluteos'].includes(muscle);
  const body = shapes[side].map(([m, svg]) => (m === muscle
    ? svg.replace(/^<(\w+)/, `<$1 style="fill:${color}"`) : '')).join('');
  const vb = lower ? '30 150 140 200' : '20 14 160 170';
  return `<svg class="mthumb" viewBox="${vb}" role="img" aria-label="${MUSCLES[muscle] || muscle}">${BASE}${body}</svg>`;
}
