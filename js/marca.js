// Símbolo ASCENT (logo de 22/11/2026, traçado sobre o estudo do André): um cume grande, com a face direita mais
// escura, e um cume menor em crescente à frente dele. Dois cumes = depois de um cume vem outro. O desenho mede
// 760 × 580 e fica centrado numa grade 1024 (a mesma de icons/mark.svg, que é a fonte dos ícones gerados por
// scripts/build_icons.mjs). Decisão e variações em docs/ascent-1.0.md.
export const MARCA_BOX = { x: 132, y: 222, w: 760, h: 580 };
export const MARCA_PATHS = {
  big: 'M469,8 L751,508 Q575,392 478,197 Q463,180 449,197 L215,482 C170,535 95,562 8,570 Z',
  face: 'M469,8 L751,508 Q575,392 478,197 Q470.5,188.5 463.2,188.5 Z',
  small: 'M194,526 C262,470 330,392 381,343 C408,317 446,310 476,328 C540,356 604,410 661,456 C596,423 516,408 436,411 C366,414 286,488 194,526 Z',
};
/** Degradês de cada parte, nas coordenadas do desenho: [x1, y1, x2, y2, [[posição, cor], ...]]. */
export const MARCA_GRAD = {
  big: [469, 8, 8, 570, [[0, '#F7D97A'], [0.45, '#E3BC4A'], [0.82, '#D4AF37'], [1, '#E9C65C']]],
  face: [469, 8, 751, 508, [[0, '#E7BE4C'], [0.38, '#C99A2E'], [1, '#8C6A1F']]],
  small: [194, 0, 661, 0, [[0, '#C9A033'], [0.42, '#F7D97A'], [0.6, '#D4AF37'], [1, '#8C6A1F']]],
};

let n = 0;
/** SVG do símbolo. `px` = lado em pixels; `mono` = uma cor só (currentColor), para usos pequenos ou sobre cor. */
export function marca(px = 48, { mono = false, cls = '' } = {}) {
  const id = `mk${++n}`; const parts = mono ? ['big', 'small'] : ['big', 'face', 'small'];
  const defs = mono ? '' : `<defs>${parts.map((k) => { const [x1, y1, x2, y2, stops] = MARCA_GRAD[k]; return `<linearGradient id="${id}${k}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`; }).join('')}</defs>`;
  return `<svg class="marca ${cls}" viewBox="0 0 1024 1024" width="${px}" height="${px}" aria-hidden="true">${defs}<g transform="translate(${MARCA_BOX.x} ${MARCA_BOX.y})">${parts.map((k) => `<path d="${MARCA_PATHS[k]}" fill="${mono ? 'currentColor' : `url(#${id}${k})`}"/>`).join('')}</g></svg>`;
}
