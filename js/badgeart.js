// Arte das badges do ASCENT 1.0: SVG gerado (sem arquivos de imagem), na estrutura dos SVGs do briefing
// (núcleo escuro, aro metálico, aro interno fino e símbolo em traço, viewBox 100).
// O grupo define a forma do escudo e o símbolo; a dificuldade define o acabamento (1 Aço ... 5 Lenda);
// as badges de semanas seguidas ganham louros. Funções puras, sem DOM.

/** Acabamentos: claro, base e sombra do metal. */
export const FINISH = {
  1: { nome: 'Aço', a: '#C9D3DC', b: '#8494A1', c: '#4B5763' },
  2: { nome: 'Bronze', a: '#EFC196', b: '#C4824A', c: '#7A4A22' },
  3: { nome: 'Prata', a: '#FFFFFF', b: '#CBD5DE', c: '#8795A1' },
  4: { nome: 'Ouro', a: '#F7D97A', b: '#D4AF37', c: '#8C6A1F' },
  5: { nome: 'Lenda', a: '#FFF3C2', b: '#E8C552', c: '#9A7524' },
};
/** Cor de destaque de cada acabamento no card da badge conquistada (pedido do André, 24/11/2026: mais destaque para as conquistadas). */
export const DESTAQUE = { 1: '#A9C8E0', 2: '#E59A56', 3: '#EAF2F8', 4: '#F2C94C', 5: '#FFE27A' };
const CORE = '#111923'; const STEEL = '#64717D'; const CYAN = '#20D7DF';

const f1 = (n) => Math.round(n * 10) / 10;
/** Polígono regular de n lados, raio r, girado rot graus, centrado em (50, 50). */
const poly = (n, r, rot = 0) => Array.from({ length: n }, (_, i) => { const a = ((rot + (360 / n) * i) * Math.PI) / 180; return `${f1(50 + r * Math.sin(a))},${f1(50 - r * Math.cos(a))}`; }).join(' ');
/** Estrela de n pontas (raios r1 e r2). */
const burst = (n, r1, r2) => Array.from({ length: n * 2 }, (_, i) => { const a = ((180 / n) * i * Math.PI) / 180; const r = i % 2 ? r2 : r1; return `${f1(50 + r * Math.sin(a))},${f1(50 - r * Math.cos(a))}`; }).join(' ');

/** Forma do escudo por métrica: [tag, atributos]; `k` < 1 encolhe a forma (aro interno). */
const SHAPES = {
  hex: (k) => `<polygon points="${poly(6, 44 * k, 0)}"/>`,
  hexflat: (k) => `<polygon points="${poly(6, 44 * k, 30)}"/>`,
  shield: (k) => `<path transform="translate(50 50) scale(${k}) translate(-50 -50)" d="M50 6 86 18v28c0 22-14 38-36 48C28 84 14 68 14 46V18z"/>`,
  circle: (k) => `<circle cx="50" cy="50" r="${f1(43 * k)}"/>`,
  burst: (k) => `<polygon points="${burst(10, 45 * k, 39 * k)}"/>`,
  diamond: (k) => `<polygon points="${poly(4, 46 * k, 0)}"/>`,
  oct: (k) => `<polygon points="${poly(8, 44 * k, 22.5)}"/>`,
  square: (k) => `<rect x="${f1(50 - 38 * k)}" y="${f1(50 - 38 * k)}" width="${f1(76 * k)}" height="${f1(76 * k)}" rx="${f1(16 * k)}"/>`,
  penta: (k) => `<polygon points="${poly(5, 45 * k, 0)}"/>`,
  // marco de trilha (grupo Trilha Ascent, 24/11/2026): a pedra de marcação do caminho, base reta e topo em arco
  marco: (k) => `<path transform="translate(50 49) scale(${k}) translate(-50 -49)" d="M16 84V42a34 34 0 0 1 68 0v42a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6z"/>`,
  // rocha (grupo Vias clássicas, 04/12/2026): heptágono, a pedra do paredão; só estas badges usam
  rocha: (k) => `<polygon points="${poly(7, 44 * k, 0)}"/>`,
};
const SHAPE_OF = {
  treinos: 'hex', semanas: 'shield', semanasSeq: 'shield', meta: 'circle', metaSeq: 'circle', recordes: 'burst', recSem1: 'burst', recSem3: 'burst', recMes: 'burst',
  evolucao: 'diamond', ton: 'oct', cheia: 'square', cheiaSeq: 'square', musculos: 'hexflat', corpo: 'hexflat', wod: 'circle', wodRec: 'circle', wodDia: 'circle',
  km: 'penta', kmTreino: 'penta', cardioH: 'penta', cardioMin: 'penta', gps: 'penta', plano: 'marco', bandeira: 'marco', meio: 'marco', cume: 'marco', limpa: 'marco',
  vias: 'rocha', murph: 'rocha',
};

const STAR = 'M50 27l5.3 11.2 12.2 1.5-9 8.4 2.4 12.1L50 54.3 39.1 60.2l2.4-12.1-9-8.4 12.2-1.5z';
const WATCH = '<circle cx="50" cy="47" r="14"/><path d="M46 28h8M50 28v5"/>';
const FIGURE = '<circle cx="50" cy="30" r="4.5"/><path d="M37 42h26M50 36v17M50 53l-8 12M50 53l8 12"/>';
const DOTS6 = [0, 1, 2].flatMap((c) => [0, 1].map((r) => `<circle cx="${38 + c * 12}" cy="${38 + r * 13}" r="3.6" fill="currentColor" stroke="none"/>`)).join('');
/** Símbolo em traço de cada métrica (área útil de 28 a 72; o rodapé fica para a plaqueta do número). */
const GLYPH = {
  treinos: '<path d="M30 60 50 27l20 33M41 60l9-15 9 15"/>',
  semanas: '<rect x="33" y="29" width="34" height="31" rx="5"/><path d="M33 38h34M41 25v7M59 25v7M42 49l5 5 10-10"/>',
  semanasSeq: '<path d="M33 60 50 45l17 15M33 48 50 33l17 15M38 36l12-10 12 10"/>',
  meta: '<circle cx="50" cy="44" r="16"/><circle cx="50" cy="44" r="8"/><circle cx="50" cy="44" r="1.6" fill="currentColor"/>',
  metaSeq: '<circle cx="47" cy="47" r="14"/><circle cx="47" cy="47" r="6"/><path d="M47 47 68 26M60 26h8v8"/>',
  recordes: `<path d="${STAR}"/>`,
  recSem1: `<path d="${STAR}" transform="translate(0 -4)"/><path d="M44 63h12"/>`,
  recSem3: `<path d="${STAR}" transform="translate(0 -4)"/><path d="M36 63h6M47 63h6M58 63h6"/>`,
  recMes: `<circle cx="50" cy="44" r="19"/><path d="${STAR}" transform="translate(12.5 11) scale(.75)"/>`,
  evolucao: '<path d="M33 58l11-11 7 6 15-17M57 36h9v9"/>',
  ton: '<path d="M30 46h40M27 41v10M73 41v10"/><rect x="34" y="34" width="7" height="24" rx="2.5"/><rect x="59" y="34" width="7" height="24" rx="2.5"/>', // barra com anilhas (o prato de frente se confundia com o alvo da meta; o kettlebell, com cadeado)
  cheia: DOTS6,
  cheiaSeq: `<g transform="translate(0 4)">${DOTS6}</g><path d="M40 31l10-7 10 7"/>`,
  musculos: FIGURE,
  corpo: `<g transform="translate(50 46) scale(.78) translate(-50 -46)">${FIGURE}</g><circle cx="50" cy="45" r="20"/>`,
  wod: `${WATCH}<path d="M50 47V38M50 47l6 4"/>`,
  wodRec: `${WATCH}<path d="M52 38l-7 10h5l-2 8 7-10h-5z" fill="currentColor" stroke-width="1.5"/>`,
  // Wod do dia (04/12/2026): o relógio do grupo com um sol pequeno no lugar dos ponteiros (círculo e oito raios curtos)
  wodDia: `${WATCH}<circle cx="50" cy="47" r="3.2" fill="currentColor" stroke-width="1.5"/>`
    + '<path d="M50 40.5V37M54.6 42.4l2.5-2.5M56.5 47H60M54.6 51.6l2.5 2.5M50 53.5V57M45.4 51.6l-2.5 2.5M43.5 47H40M45.4 42.4l-2.5-2.5" stroke-width="2"/>',
  km: '<path d="M38 60c0-13 24-7 24-22"/><circle cx="38" cy="60" r="3" fill="currentColor"/><circle cx="62" cy="34" r="3" fill="currentColor"/>',
  kmTreino: '<path d="M40 62V28M40 30l22 7-22 8"/>',
  cardioH: '<path d="M50 61C37 51 32 45 32 38a9 9 0 0 1 18-2 9 9 0 0 1 18 2c0 7-5 13-18 23z"/>',
  cardioMin: '<path d="M29 46h10l4-10 7 20 4-10h17"/>',
  gps: '<path d="M50 63c-8-9-13-15-13-22a13 13 0 0 1 26 0c0 7-5 13-13 22z"/><circle cx="50" cy="41" r="4.5"/>',
  plano: '<path d="M27 61h46"/><path d="M30 61 46 30l9 14" opacity=".55"/><path d="M46 30v-7l7 2.5-7 2.5" opacity=".55"/><path d="M47 61l11-16 11 16"/><path d="M58 61v-7"/>', // barraca ao pé do cume (opção C da prancha de 24/11/2026, escolhida pelo André)
};
// as quatro da subida (prancha de 24/11/2026, aprovadas pelo André): bandeira, meia-lua, cume com bandeira e trilha com estrela
GLYPH.bandeira = '<path d="M34 63h28"/><path d="M45 63V27"/><path d="M45 27l19 7-19 7z" fill="currentColor"/>';
GLYPH.meio = '<circle cx="50" cy="44" r="16"/><path d="M50 28a16 16 0 0 0 0 32z" fill="currentColor"/><path d="M30 66h40" opacity=".55"/>';
GLYPH.cume = '<path d="M24 64h52"/><path d="M28 64 41 45l7 7 11-24 17 36"/><path d="M59 28V17"/><path d="M59 17l10 3.6-10 3.6z" fill="currentColor"/>';
GLYPH.limpa = `<path d="M30 63C42 62 42 53 50 48S61 40 66 34"/><circle cx="35" cy="62" r="2.8" fill="currentColor"/><circle cx="46" cy="52" r="2.8" fill="currentColor"/><circle cx="56" cy="44" r="2.8" fill="currentColor"/><g transform="translate(46 8) scale(.52)"><path d="${STAR}" fill="currentColor"/></g>`;
/** Via de escalada (Vias clássicas, 04/12/2026): linha que sai do chão e sobe em zigue-zague; as três chapeletas ficam nas curvas, de baixo para cima. */
const ROTA = [[42, 64], [57, 54], [43, 44], [58, 34], [50, 26]];
/** Desenho da via; `bolt([x, y], i)` desenha a chapeleta i (1 a 3); `chao` = a linha do chão, mais apagada (como no cume da Trilha). */
const rota = (bolt, chao = true) => `${chao ? '<path d="M32 64h36" opacity=".55"/>' : ''}<path d="M${ROTA.map((p) => p.join(' ')).join('L')}"/>${[1, 2, 3].map((i) => bolt(ROTA[i], i)).join('')}`;
GLYPH.vias = rota(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="currentColor"/>`);
// o colete do Murph (o colete com peso), com a mesma via pequena no peito
GLYPH.murph = '<path d="M39 26h5c1 6 3 9 6 9s5-3 6-9h5v7c4 2 6 6 6 11v20H33V44c0-5 2-9 6-11z"/>'
  + `<g transform="translate(50 52) scale(.42) translate(-50 -45)" stroke-width="5">${rota(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="currentColor"/>`, false)}</g>`;
const UNIT = { ton: ' t', km: ' km', kmTreino: ' km', cardioH: ' h', cardioMin: ' min' };
/** Plaquetas com palavra no lugar do número (métrica-meta → texto): a meta 1 de "plano" não diz nada como número. */
const WORD = { 'plano-1': 'BASE', 'bandeira-1': '1ª', 'meio-1': '½', 'cume-1': 'CUME', 'limpa-1': '100%', 'murph-1': 'MURPH' };
/** Texto da plaqueta: a meta com a unidade ("500", "10 t", "21 km") ou a palavra da badge ("BASE"). */
export const plate = (b) => WORD[`${b.metric}-${b.target}`] || `${b.target}${UNIT[b.metric] || ''}`;

/** Louros: um ramo em arco de cada lado, com cinco folhas apontando para cima e para fora. */
const LAUREL = (() => {
  const R = 45.5; const pt = (t) => [50 + R * Math.cos((t * Math.PI) / 180), 50 + R * Math.sin((t * Math.PI) / 180)];
  const leaf = (t) => { const [x, y] = pt(t); return `<path d="M0 0C3-3.4 8.5-3.4 11.5 0 8.5 3.4 3 3.4 0 0z" transform="translate(${f1(x)} ${f1(y)}) rotate(${t + 68})"/>`; };
  const [x0, y0] = pt(146); const [x1, y1] = pt(214);
  const side = `<path d="M${f1(x0)} ${f1(y0)}A${R} ${R} 0 0 1 ${f1(x1)} ${f1(y1)}" fill="none" stroke-width="1.3" stroke-linecap="round"/><g stroke="none">${[150, 164, 178, 192, 206].map(leaf).join('')}</g>`;
  return `${side}<g transform="translate(100 0) scale(-1 1)">${side}</g>`;
})();

/** Brilho do miolo da badge conquistada: a cor do metal acesa no centro, sumindo para a borda. */
const miolo = (id, F) => `<radialGradient id="${id}" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="${F.b}" stop-opacity=".46"/><stop offset=".65" stop-color="${F.c}" stop-opacity=".22"/><stop offset="1" stop-color="${F.c}" stop-opacity="0"/></radialGradient>`;
const grad = (id, F) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${F.a}"/><stop offset=".5" stop-color="${F.b}"/><stop offset="1" stop-color="${F.c}"/></linearGradient>`;
/**
 * Os gradientes dos 5 acabamentos, uma vez só na página (o app insere no body). Não pode ficar dentro de cada badge:
 * com ids repetidos o navegador usa a primeira definição do documento e, se ela estiver num bloco recolhido (details
 * fechado), o aro das outras some.
 */
export const DEFS_SVG = `<svg id="bdgdefs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${[1, 2, 3, 4, 5].map((t) => grad(`bdg${t}`, FINISH[t]) + miolo(`bdgm${t}`, FINISH[t])).join('')}</defs></svg>`;

/**
 * SVG de uma badge. `b` = item do catálogo ({ metric, target, tier, seq }).
 * `state`: 'got' (conquistada, no acabamento), 'prog' (em progresso: cinza com o arco ciano de `pct`, 0 a 1) ou
 * 'lock' (bloqueada: cinza). `size` em px. `standalone`: leva os próprios gradientes (imagem avulsa, fora da página).
 */
export function badgeSvg(b, { state = 'got', pct = 0, size = 64, cls = '', standalone = false } = {}) {
  const got = state === 'got'; const F = FINISH[b.tier] || FINISH[1];
  const gid = `bdg${b.tier}${standalone ? 's' : ''}`; const mid = `bdgm${b.tier}${standalone ? 's' : ''}`; const metal = got ? `url(#${gid})` : STEEL; const ink = got ? F.a : STEEL;
  const shape = SHAPES[SHAPE_OF[b.metric] || 'circle']; const k = b.seq ? 0.86 : 1;
  const wrap = (inner, extra = '') => `<g transform="translate(50 50) scale(${k}) translate(-50 -50)" ${extra}>${inner}</g>`;
  const defs = got && standalone ? `<defs>${grad(gid, F)}${miolo(mid, F)}</defs>` : '';
  const rimW = [0, 2.6, 3, 3.2, 3.6, 3.6][b.tier] || 3;
  const frame = wrap(shape(1), `fill="${CORE}" stroke="${metal}" stroke-width="${rimW}" stroke-linejoin="round"`)
    + (got ? wrap(shape(0.94), `fill="url(#${mid})" stroke="none"`) : '') // conquistada: o miolo aceso na cor do metal (24/11/2026)
    + wrap(shape(0.82), `fill="none" stroke="${metal}" stroke-width="${b.tier >= 3 ? 1.4 : 1}" stroke-linejoin="round" opacity="${b.tier >= 3 ? 0.75 : 0.45}"`)
    + (got && b.tier >= 4 ? wrap(shape(0.9), `fill="none" stroke="${F.a}" stroke-width=".6" stroke-linejoin="round" opacity=".5"`) : '')
    + (got && b.tier === 5 ? wrap(shape(1.09), `fill="none" stroke="${CYAN}" stroke-width="1.1" stroke-linejoin="round" opacity=".85"`) : '');
  const glyph = wrap(GLYPH[b.metric] || '', `fill="none" stroke="${got && b.tier === 5 ? '#FFFFFF' : ink}" color="${got && b.tier === 5 ? '#FFFFFF' : ink}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"`);
  const txt = plate(b); const pw = Math.max(26, 9 + txt.length * 6.2);
  const tag = `<rect x="${f1(50 - pw / 2)}" y="73" width="${f1(pw)}" height="15" rx="7.5" fill="${CORE}" stroke="${metal}" stroke-width="1.6"/>`
    + `<text x="50" y="84.2" text-anchor="middle" font-family="'Barlow Condensed', Inter, sans-serif" font-weight="700" font-size="10.5" letter-spacing=".3" fill="${got ? F.a : '#8FA0AE'}">${txt}</text>`;
  const laurel = b.seq ? `<g fill="${metal}" stroke="${metal}">${LAUREL}</g>` : '';
  const p = Math.max(0, Math.min(1, +pct || 0)); const C = 2 * Math.PI * 47;
  const ring = state === 'prog' && p > 0 ? `<circle cx="50" cy="50" r="47" fill="none" stroke="${CYAN}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="${f1(C * p)} ${f1(C)}" transform="rotate(-90 50 50)"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" class="bdg ${state} ${cls}" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-hidden="true"${state === 'lock' ? ' opacity=".62"' : ''}>${defs}${laurel}${frame}${glyph}${tag}${ring}</svg>`;
}

/**
 * Medalha de nível (comemoração de subida de nível): disco de ouro com louros, o cume da marca e o número do nível.
 * Ouro sempre: no ASCENT o ouro é a cor de nível e conquista. `standalone` como em badgeSvg.
 */
export function levelSvg(level, { size = 64, cls = '', standalone = false } = {}) {
  const F = FINISH[4]; const gid = `bdg4${standalone ? 's' : ''}`; const metal = `url(#${gid})`;
  const n = String(Math.max(1, Math.floor(+level) || 1)); const fs = n.length > 2 ? 25 : 33;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="bdg got lvl ${cls}" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-hidden="true">${standalone ? `<defs>${grad(gid, F)}</defs>` : ''}`
    + `<g fill="${metal}" stroke="${metal}">${LAUREL}</g><g transform="translate(50 50) scale(.86) translate(-50 -50)">`
    + `<circle cx="50" cy="50" r="43" fill="${CORE}" stroke="${metal}" stroke-width="3.6"/><circle cx="50" cy="50" r="38.6" fill="none" stroke="${F.a}" stroke-width=".6" opacity=".5"/><circle cx="50" cy="50" r="35.2" fill="none" stroke="${metal}" stroke-width="1.4" opacity=".75"/>`
    + `<path d="M38 35 50 19l12 16M44.5 35l5.5-7.3 5.5 7.3" fill="none" stroke="${F.a}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<text x="50" y="46.5" text-anchor="middle" font-family="'Barlow Condensed', Inter, sans-serif" font-weight="700" font-size="7.4" letter-spacing="2.2" fill="${F.b}">NÍVEL</text>`
    + `<text x="50" y="${n.length > 2 ? 71 : 74}" text-anchor="middle" font-family="'Barlow Condensed', Inter, sans-serif" font-weight="800" font-size="${fs}" fill="${F.a}">${n}</text></g></svg>`;
}

/**
 * Medalha da via clássica (04/12/2026): disco com aro no metal da marca (1 Bronze, 2 Prata, 3 Ouro) e a via com as
 * chapeletas acesas até a marca. Marca 0 = cinza, nenhuma acesa. Usa os gradientes de DEFS_SVG.
 */
export function viaSvg(marca, { size = 64, cls = '' } = {}) {
  const n = Math.max(0, Math.min(3, Math.floor(+marca) || 0)); const t = n + 1; const F = FINISH[t];
  const metal = n ? `url(#bdg${t})` : STEEL; const ink = n ? F.a : STEEL;
  const bolt = ([x, y], i) => (i <= n ? `<circle cx="${x}" cy="${y}" r="4" fill="${ink}" stroke="none"/>` : `<circle cx="${x}" cy="${y}" r="3.4" fill="${CORE}" stroke-width="1.8"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" class="bdg via ${cls}" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-hidden="true">`
    + `<circle cx="50" cy="50" r="44" fill="${CORE}" stroke="${metal}" stroke-width="3.6"/>`
    + (n ? `<circle cx="50" cy="50" r="41.5" fill="url(#bdgm${t})"/>` : '')
    + (n === 3 ? `<circle cx="50" cy="50" r="39.6" fill="none" stroke="${F.a}" stroke-width=".6" opacity=".5"/>` : '')
    + `<circle cx="50" cy="50" r="36" fill="none" stroke="${metal}" stroke-width="1.4" opacity="${n ? 0.75 : 0.45}"/>`
    + `<g transform="translate(0 5)" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${rota(bolt)}</g></svg>`;
}

/**
 * Esfera do acabamento do avatar (objeto de progress.SKINS), para a comemoração de peso e o fim do treino: a mesma
 * bolinha da tela Nível e conquistas, com luz e sombra. Leva a classe `bdg` para herdar o tamanho das medalhas.
 */
export function skinSvg(skin, { size = 64, cls = '' } = {}) {
  const id = `skb-${skin.id}-${size}`; const c = skin.base;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="bdg got skb ${cls}" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-hidden="true"><defs>`
    + `<radialGradient id="${id}a" cx=".34" cy=".28" r=".62"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".5" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="${id}b" cx=".4" cy=".34" r=".78"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".66"/></radialGradient></defs>`
    + `<circle cx="50" cy="50" r="46" fill="none" stroke="${c}" stroke-width="1.4" opacity=".5"/><circle cx="50" cy="50" r="40" fill="${c}"/>`
    + `<circle cx="50" cy="50" r="40" fill="url(#${id}b)"/><circle cx="50" cy="50" r="40" fill="url(#${id}a)"/></svg>`;
}
