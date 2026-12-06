// Regiões musculares no corpo 3D: que parte de cada peça do écorché pertence a qual região (js/regioes.js).
// Peças que já são um músculo inteiro (latíssimo, romboides, infraespinal...) ficam numa região só; peitoral, deltoide e
// trapézio são uma peça cada e se dividem por uma regra geométrica, vértice a vértice, com transição suave.
// O grupo de cada peça (p.g do modelo) não muda: forma, crescimento e referência continuam por grupo; isto é só pintura.
// Usado por js/body3d.js (cor por vértice), scripts/thumbs.html (máscaras por região) e js/headthumbs.js.
// Coordenadas dos modelos (data/body3d*.bin): mm, Z para cima, frente em -Y, lado esquerdo em x positivo.
// Conferido em imagem em 04/12/2026 (masculino e feminino).

const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const resto = (o, ids) => { let s = 0; for (const k of Object.keys(o)) s += o[k]; o[ids] = Math.max(0, 1 - s); return o; };
const deg = (y, x) => (Math.atan2(y, x) * 180) / Math.PI;

// Regras: (x, y, z, p) -> { região: peso }, pesos somam 1. p = parâmetros do modelo.
const REGRAS = {
  // Peitoral maior: ângulo da fibra visto da inserção no braço. Fibras que sobem = superior; que descem = inferior.
  peitoral: (x, y, z, p) => {
    const a = deg(z - p.cz, p.cx - Math.abs(x));
    return resto({ 'peito-sup': sm(p.sup[0], p.sup[1], a), 'peito-inf': 1 - sm(p.inf[0], p.inf[1], a) }, 'peito-med');
  },
  // Deltoide: volta em torno do braço, vista de cima. Para a frente = anterior; para trás = posterior.
  deltoide: (x, y, z, p) => {
    const a = deg(y - p.cy, Math.abs(x) - p.cx);
    return resto({ 'ombro-ant': 1 - sm(p.ant[0], p.ant[1], a), 'ombro-post': sm(p.post[0], p.post[1], a) }, 'ombro-lat');
  },
  // Trapézio: altura, um pouco inclinada para fora (as fibras do meio são quase horizontais).
  trapezio: (x, y, z, p) => {
    const h = z - p.k * Math.abs(x);
    return resto({ 'trap-sup': sm(p.sup[0], p.sup[1], h), 'trap-inf': 1 - sm(p.inf[0], p.inf[1], h) }, 'trap-med');
  },
  // Só no feminino: a folha funda das costas, sob o trapézio, junta romboides (meio), infraespinal (fora) e o alto do pescoço.
  folhaCostas: (x, y, z, p) => {
    const top = sm(p.top[0], p.top[1], z); const fora = (1 - top) * sm(p.fora[0], p.fora[1], Math.abs(x));
    return resto({ 'trap-sup': top, 'ombro-mang': fora }, 'costas-meio');
  },
  // Fase B (05/12/2026). Bíceps: cabeça longa por fora, cabeça curta por dentro. A linha que separa acompanha o braço, que desce
  // abrindo para fora: |x| do meio = cx + k × (z - cz). `bq` (só no feminino, que não tem o braquial separado): a parte de baixo,
  // perto do cotovelo, onde o braquial aparece dos lados do bíceps.
  biceps: (x, y, z, p) => {
    const bq = p.bq ? 1 - sm(p.bq[0], p.bq[1], z) : 0; const t = Math.abs(x) - (p.cx + p.k * (z - p.cz));
    return resto({ braquial: bq, 'biceps-longa': (1 - bq) * sm(-p.w, p.w, t) }, 'biceps-curta');
  },
  // Tríceps: cabeça medial embaixo, perto do cotovelo; acima, cabeça longa por dentro (junto ao corpo) e lateral por fora.
  triceps: (x, y, z, p) => {
    const med = 1 - sm(p.med[0], p.med[1], z); const t = Math.abs(x) - (p.cx + p.k * (z - p.cz));
    return resto({ 'tri-medial': med, 'tri-lateral': (1 - med) * sm(-p.w, p.w, t) }, 'tri-longa');
  },
  // Abdômen (fase B, 05/12/2026): o reto abdominal se divide na altura do umbigo (`umb`): acima, superior; abaixo, inferior.
  // `ob` (só no feminino, em que a lateral da barriga vem na mesma peça do reto): longe do meio do corpo, oblíquos.
  reto: (x, y, z, p) => {
    const ob = p.ob ? sm(p.ob[0], p.ob[1], Math.abs(x)) : 0;
    return resto({ obliquos: ob, 'abd-sup': (1 - ob) * sm(p.umb[0], p.umb[1], z) }, 'abd-inf');
  },
  // Pernas (fase B, 06/12/2026), só no feminino, em que o modelo junta partes numa peça. Frente da coxa: o reto femoral é a faixa
  // do meio, que acompanha a coxa (|x| do meio = cx + k × (z - cz)); dos lados, os vastos.
  coxa: (x, y, z, p) => {
    const t = Math.abs(Math.abs(x) - (p.cx + p.k * (z - p.cz)));
    return resto({ 'reto-femoral': 1 - sm(p.w[0], p.w[1], t) }, 'vastos');
  },
  // Canela: a frente é o tibial anterior; atrás, para o lado da panturrilha, o sóleo. A linha que separa vai para a frente subindo.
  canela: (x, y, z, p) => resto({ soleo: sm(-p.w, p.w, y - (p.y0 + p.k * z)) }, 'tibial'),
  // Glúteo: o médio é a parte de cima e de fora; o resto, o máximo.
  gluteo: (x, y, z, p) => resto({ 'gl-medio': sm(p.z[0], p.z[1], z) * sm(p.x[0], p.x[1], Math.abs(x)) }, 'gl-maximo'),
};

const PARAMS = {
  M: {
    peitoral: { cx: 215, cz: 1262, sup: [4, 14], inf: [-22, -12] },
    deltoide: { cx: 150, cy: -38, ant: [-38, -18], post: [22, 42] },
    trapezio: { k: 0.25, sup: [1335, 1365], inf: [1245, 1275] },
    biceps: { cx: 262, cz: 1040, k: -0.33, w: 8 },
    triceps: { cx: 236, cz: 1120, k: -0.25, w: 8, med: [1030, 1070] },
    reto: { umb: [950, 990] },
  },
  F: {
    peitoral: { cx: 150, cz: 1215, sup: [4, 14], inf: [-22, -12] },
    deltoide: { cx: 115, cy: -75, ant: [-38, -18], post: [22, 42] },
    trapezio: { k: 0.25, sup: [1275, 1305], inf: [1185, 1215] },
    folhaCostas: { top: [1340, 1370], fora: [70, 95] },
    biceps: { cx: 180, cz: 1040, k: -0.31, w: 6, bq: [985, 1015] },
    triceps: { cx: 164, cz: 1080, k: -0.28, w: 6, med: [990, 1030] },
    reto: { umb: [940, 980], ob: [55, 70] },
    coxa: { cx: 98, cz: 640, k: 0.1, w: [22, 34] },
    canela: { y0: -40, k: -0.07, w: 6 },
    gluteo: { z: [830, 860], x: [60, 85] },
  },
};

// Peça (nome no modelo) -> região fixa ou regra. Peças dos 4 grupos que não aparecem aqui pintam com a cor do grupo.
const M = (lista, v) => Object.fromEntries(lista.trim().split(/\s+/).map((k) => [`ecorche Object_${k}`, v]));
const F = (lista, v) => Object.fromEntries(lista.trim().split(/\s+/).map((k) => [`ecorche_f Object_${k}`, v]));
export const PECAS = {
  M: {
    ...M('10:3 10:5', { regra: 'peitoral' }), // peitoral maior
    ...M('5:6 5:8 5:11 5:12 5:13 5:14 5:15 5:17 5:20 5:21 5:22 5:23', { regra: 'peitoral' }), // peitoral menor e feixes sob o maior
    ...M('13:3', { fixa: 'peito-med' }), // centro do esterno
    ...M('1:0 1:1', { regra: 'deltoide' }),
    ...M('5:0 5:1', { regra: 'trapezio' }),
    ...M('5:2 5:3', { fixa: 'costas-dorsal' }), // latíssimo do dorso
    ...M('1:2 1:3', { fixa: 'costas-dorsal' }), // redondo maior
    ...M('5:7 5:9 5:10 5:16 5:18 5:19', { fixa: 'costas-dorsal' }), // serrátil, na lateral das costelas, junto às dorsais
    ...M('5:4 5:5', { fixa: 'costas-meio' }), // romboides (o modelo chama de trapézio)
    ...M('1:6 1:7', { fixa: 'ombro-mang' }), // infraespinal (o modelo chama de trapézio)
    ...M('1:4 1:5', { fixa: 'ombro-mang' }), // redondo menor
    ...M('13:75 13:82', { fixa: 'ombro-mang' }), // supraespinal
    ...M('8:10 8:11 8:12 8:13 8:14 8:15 8:16 8:17 13:2 13:42', { fixa: 'trap-sup' }), // pescoço e clavícula, no grupo trapézio
    // fase B, braços (05/12/2026): conferido em imagem
    ...M('15:2 15:3', { regra: 'biceps' }),
    ...M('15:4 15:5', { fixa: 'braquial' }), // sob o bíceps, aparece dos dois lados dele
    ...M('15:0 15:1', { regra: 'triceps' }),
    ...M('14:12 14:13', { fixa: 'braquiorradial' }), // lateral, sobe acima do cotovelo
    ...M('14:8 14:9 14:10 14:11 14:16 14:17 14:18 14:19 13:41 13:69 14:20 14:21 14:7', { fixa: 'ante-flex' }), // frente e lado de dentro
    ...M('14:0 14:1 14:2 14:3 14:4 14:5 14:14 14:15 13:64 13:39 9:6 9:7 9:8 9:9 9:10 9:11', { fixa: 'ante-ext' }), // trás e tendões do polegar
    // fase B, abdômen (05/12/2026): conferido em imagem
    ...M('10:0 10:4', { regra: 'reto' }), // reto abdominal
    ...M('10:1 10:2', { fixa: 'obliquos' }), // oblíquo externo, nas laterais
    // fase B, pernas (06/12/2026): conferido em imagem. O modelo chama o glúteo médio de abdutor e o vasto medial de adutor; como o
    // infraespinal, só a pintura muda (o grupo da peça continua o mesmo para forma, crescimento e referência).
    ...M('0:2 0:3 4:12 4:13', { fixa: 'gl-maximo' }),
    ...M('0:4 0:5', { fixa: 'gl-medio' }), // no modelo, abdutores
    ...M('7:0 7:1', { fixa: 'reto-femoral' }),
    ...M('4:14 4:15 7:2 7:3 7:4 7:5', { fixa: 'vastos' }), // lateral e intermédio
    ...M('7:6 7:7', { fixa: 'vastos' }), // vasto medial (no modelo, adutores)
    ...M('2:0 2:1', { fixa: 'gastrocnemio' }),
    ...M('2:2 2:3', { fixa: 'soleo' }),
    ...M('11:4 11:5 11:6 11:7 13:57 13:66 13:36 13:61', { fixa: 'soleo' }), // fibulares (lado de fora) e fundos (lado de dentro): empurram o pé com o sóleo
    ...M('11:8 11:9 11:0 11:1 11:10 11:11', { fixa: 'tibial' }), // tibial anterior e os extensores dos dedos, na frente da canela
  },
  F: {
    ...F('0:3 0:4', { regra: 'peitoral' }),
    ...F('0:5 0:6', { regra: 'deltoide' }),
    ...F('0:32/trapezioL 0:32/trapezioR', { regra: 'trapezio' }),
    ...F('0:29 0:30', { fixa: 'costas-dorsal' }),
    ...F('0:33/costasL 0:33/costasR', { regra: 'folhaCostas' }),
    // fase B, braços (05/12/2026): o antebraço feminino tem só 4 peças por lado; a divisão é aproximada
    ...F('0:11 0:12', { regra: 'biceps' }),
    ...F('0:7 0:8', { fixa: 'tri-medial' }), // o modelo chama de bíceps, mas fica atrás, embaixo do braço: cabeça medial do tríceps
    ...F('0:9 0:10', { regra: 'triceps' }),
    ...F('0:15 0:16', { fixa: 'braquiorradial' }),
    ...F('0:17 0:18', { fixa: 'ante-flex' }),
    ...F('0:13 0:14 0:19 0:20', { fixa: 'ante-ext' }),
    // fase B, abdômen (05/12/2026): a peça do reto também traz a lateral da barriga embaixo; a de cima, sob o peito, idem
    ...F('0:2/abdomenL 0:2/abdomenR 0:33/abdomenL 0:33/abdomenR', { regra: 'reto' }),
    ...F('0:27 0:28', { fixa: 'obliquos' }), // laterais da cintura
    // fase B, pernas (06/12/2026): o glúteo, a frente da coxa e a canela são uma peça cada; divisão por regra, conferida em imagem
    ...F('0:43/gluteosL 0:43/gluteosR', { regra: 'gluteo' }),
    ...F('0:52 0:53', { regra: 'coxa' }),
    ...F('0:50 0:51 0:54 0:55', { fixa: 'vastos' }), // vasto lateral e vasto medial
    ...F('0:62 0:63', { fixa: 'gastrocnemio' }),
    ...F('0:37 0:38', { regra: 'canela' }),
    ...F('0:58 0:59', { fixa: 'tibial' }), // alto da canela, junto ao joelho
  },
};

/** Regiões que aparecem em alguma peça de um modelo. */
export function regioesDoModelo(modelo) {
  const s = new Set();
  for (const v of Object.values(PECAS[modelo] || {})) {
    if (v.fixa) s.add(v.fixa);
    else Object.keys(REGRAS[v.regra](0, 0, 0, PARAMS[modelo][v.regra])).forEach((id) => s.add(id));
  }
  return [...s];
}

/**
 * Pesos por vértice de uma peça: { ids: [região...], w: Float32Array(nVértices × ids.length) }, com w[v × n + j] o peso
 * da região ids[j] no vértice v (somam 1). null para peça sem região (pinta com a cor do grupo).
 * `pos`: posições originais (x, y, z por vértice), antes de qualquer mudança de forma.
 */
export function pesosDaPeca(modelo, nome, pos) {
  const d = PECAS[modelo]?.[nome]; if (!d || !pos) return null;
  const nv = pos.length / 3;
  if (d.fixa) return { ids: [d.fixa], w: new Float32Array(nv).fill(1) };
  const f = REGRAS[d.regra]; const p = PARAMS[modelo][d.regra];
  const ids = Object.keys(f(0, 0, 0, p)); const n = ids.length;
  const w = new Float32Array(nv * n);
  for (let v = 0; v < nv; v++) {
    const r = f(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], p);
    for (let j = 0; j < n; j++) w[v * n + j] = r[ids[j]];
  }
  return { ids, w };
}
