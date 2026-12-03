// Ilustrações do "Criar rotina": ícones simples em SVG (traço que acompanha a cor do tema) com uma animação leve em CSS.
// Cada chave vira <span class="il il-chave">…</span>; o CSS (styles.css, seção "Criar") move uma parte do desenho: ponteiro que gira,
// coração que bate, rodas que giram. Com "reduzir movimento" ligado no aparelho, nada se mexe. Sem imagens externas.

const S = (inner) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" focusable="false">${inner}</svg>`;

const ICONS = {
  // tipos de Wod
  tempo: S('<circle cx="24" cy="27" r="15"/><path d="M19 6h10M24 6v6"/><path class="il-hand" d="M24 27V17"/>'),
  emom: S('<circle class="il-ring" cx="24" cy="24" r="15"/><circle cx="24" cy="24" r="15"/><path d="M24 15v9l6 4"/>'),
  amrap: S('<g class="il-turn"><path d="M38 19a15 15 0 0 0-27-5"/><path d="M11 6v8h8"/><path d="M10 29a15 15 0 0 0 27 5"/><path d="M37 42v-8h-8"/></g>'),
  cardio: S('<path class="il-beat" d="M24 41S7 30 7 18.5a9.5 9.5 0 0 1 17-5.7A9.5 9.5 0 0 1 41 18.5C41 30 24 41 24 41z"/><path d="M13 24h6l3-6 4 11 3-5h6" stroke-width="2.4"/>'),
  // Criar rotina
  branco: S('<path d="M10 38l4-12L34 6l8 8-20 20z"/><path d="M30 10l8 8"/><path d="M8 42h14"/>'),
  musculos: S('<circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="9"/><circle class="il-beat" cx="24" cy="24" r="2.5"/>'),
  modelo: S('<circle cx="24" cy="24" r="17"/><path class="il-needle" d="M31 17l-5 9-9 5 5-9z"/>'),
  wod: S('<path class="il-flick" d="M27 4L10 27h12l-3 17 19-25H26z"/>'),
  // onde
  fora: S('<circle cx="24" cy="24" r="8"/><g class="il-turn"><path d="M24 5v6M24 37v6M5 24h6M37 24h6M10.6 10.6l4.2 4.2M33.2 33.2l4.2 4.2M10.6 37.4l4.2-4.2M33.2 14.8l4.2-4.2"/></g>'),
  dentro: S('<path d="M6 24L24 8l18 16"/><path d="M12 20v20h24V20"/><path d="M20 40V28h8v12"/>'),
  // exercícios
  corrida: S('<g class="il-bob"><circle cx="30" cy="8" r="4.2"/><path d="M27.5 15L22 29"/><path d="M26.5 18l9 4 4-3.5"/><path d="M26 19l-8.5 2.5-3 7"/><path d="M22 29l9 3.5-1.5 10.5"/><path d="M22 29l-8.5 6.5-7-1"/></g><path class="il-zig" d="M3 15h9M1 22h7" stroke-width="2.4"/>'),
  caminhada: S('<g class="il-bob"><circle cx="26" cy="8" r="4"/><path d="M26 15v14M26 29l-6 14M26 29l6 14M26 19l-8 8M26 19l8 8"/></g>'),
  bike: S('<circle cx="11" cy="33" r="8"/><circle cx="37" cy="33" r="8"/><g class="il-spin"><path d="M11 25v16M3 33h16"/></g><g class="il-spin"><path d="M37 25v16M29 33h16"/></g><path d="M11 33l8-15h12l6 15M19 18l5 15M16 14h6M29 18l-2-5h5"/>'),
  patins: S('<path d="M12 8h12v16h14a6 6 0 0 1 6 6v4H12z"/><circle cx="17" cy="41" r="3"/><circle cx="27" cy="41" r="3"/><circle cx="37" cy="41" r="3"/>'),
  esteira: S('<g class="il-belt"><rect x="4" y="32" width="40" height="8" rx="4" stroke-dasharray="6 5"/></g><path d="M36 32l4-22M32 10h12"/><g class="il-bob"><circle cx="17" cy="9" r="3.5"/><path d="M16 15l-5 9 6 3v5M11 24l-6 2M16 15l7 4"/></g>'),
  bikeind: S('<circle cx="14" cy="34" r="9"/><g class="il-spin"><path d="M14 26v16M6 34h16"/></g><path d="M14 34l8-16h10M32 18l4 24M30 14h10M22 18l-2-6h-5"/>'),
  remo: S('<path d="M4 38h40"/><g class="il-slide"><rect x="14" y="30" width="10" height="5" rx="2"/><path d="M19 30v-9l-5-5"/></g><g class="il-oar"><path d="M32 18l12 10"/></g><path d="M24 24l8-6"/>'),
  eliptico: S('<ellipse class="il-ellip" cx="24" cy="30" rx="15" ry="8"/><path d="M24 22V6M18 6h12"/><path d="M12 40h24"/>'),
  escada: S('<path d="M4 42h10v-8h10v-8h10v-8h10"/><circle class="il-climb" cx="9" cy="28" r="3.5"/>'),
  corda: S('<path class="il-rope" d="M8 22q16 30 32 0"/><circle cx="8" cy="22" r="3"/><circle cx="40" cy="22" r="3"/>'),
  hiit: S('<path class="il-flick" d="M27 4L10 27h12l-3 17 19-25H26z"/>'),
  // objetivo
  leve: S('<path d="M8 40C8 20 20 8 42 8c0 22-12 34-34 32z"/><path d="M8 40C16 28 24 22 34 18"/>'),
  progressivo: S('<g><rect class="il-bar b1" x="8" y="28" width="7" height="12" rx="2"/><rect class="il-bar b2" x="20" y="20" width="7" height="20" rx="2"/><rect class="il-bar b3" x="32" y="10" width="7" height="30" rx="2"/></g>'),
  intervalado: S('<path class="il-zig" d="M4 32l7-18 8 18 8-18 8 18 7-18"/><path d="M4 42h40"/>'),
  // montar por dias e exercícios
  auto: S('<path class="il-flick" d="M22 6l4.2 11.8L38 22l-11.8 4.2L22 38l-4.2-11.8L6 22l11.8-4.2z"/><path d="M38 6v8M34 10h8M38 34v8M34 38h8" stroke-width="2.4"/>'),
  halter: S('<g class="il-lift"><path d="M6 20v8M12 14v20M36 14v20M42 20v8M12 24h24"/></g>'),
  burpee: S('<g class="il-bob"><circle cx="11" cy="26" r="3.6"/><path d="M14.5 29l14 4h10M19 31l-3 11M28.5 33l-3 9M38.5 33v9"/></g><path d="M36 4v13M31 9l5-5 5 5"/>'),
  livre: S('<path class="il-zig" d="M24 24c-4-7-8-9-12-9a9 9 0 0 0 0 18c4 0 8-2 12-9s8-9 12-9a9 9 0 0 1 0 18c-4 0-8-2-12-9z"/>'),
  // extras
  suar: S('<path d="M24 6C16 18 12 24 12 30a12 12 0 0 0 24 0c0-6-4-12-12-24z"/><path d="M19 32a5 5 0 0 0 5 5"/>'),
  ok: S('<path d="M10 25l9 9 19-20"/>'),
  voltar: S('<path d="M30 10L16 24l14 14"/>'),
};

export const KEYS = Object.keys(ICONS);

/** Ilustração animada pela chave (ver ICONS); `cls` acrescenta classes (ex.: tamanho). Chave desconhecida: vazio. */
export const art = (key, cls = '') => (ICONS[key] ? `<span class="il il-${key} ${cls}" aria-hidden="true">${ICONS[key]}</span>` : '');
