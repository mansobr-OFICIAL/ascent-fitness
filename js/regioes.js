// Regiões musculares: partes de um grupo (js/data.js, MUSCLES) que um exercício trabalha mais (peito superior, dorsais,
// ombro lateral...). Os 16 grupos e as contas por grupo não mudam; isto é uma camada a mais, só de leitura.
// Funções puras, sem DOM. Dados em js/regioesdata.js. Desenho: docs/superpowers/specs/2026-12-04-regioes-musculares-design.md.
import { PADROES } from './regioesdata.js';

/** Regiões: g = grupo a que pertence; nome = por extenso; curto = para botão ao lado do nome do grupo; em = "no" (padrão), "na",
 * "nos" ou "nas", para as frases ("todas com foco na cabeça longa do bíceps"). */
export const REGIONS = {
  'peito-sup': { g: 'peito', nome: 'Peito superior', curto: 'Superior' },
  'peito-med': { g: 'peito', nome: 'Peito médio', curto: 'Médio' },
  'peito-inf': { g: 'peito', nome: 'Peito inferior', curto: 'Inferior' },
  'costas-dorsal': { g: 'costas', nome: 'Dorsais', curto: 'Dorsais', em: 'nas' },
  'costas-meio': { g: 'costas', nome: 'Meio das costas', curto: 'Meio' },
  'trap-sup': { g: 'trapezio', nome: 'Trapézio superior', curto: 'Superior' },
  'trap-med': { g: 'trapezio', nome: 'Trapézio médio', curto: 'Médio' },
  'trap-inf': { g: 'trapezio', nome: 'Trapézio inferior', curto: 'Inferior' },
  'ombro-ant': { g: 'ombros', nome: 'Ombro anterior', curto: 'Anterior' },
  'ombro-lat': { g: 'ombros', nome: 'Ombro lateral', curto: 'Lateral' },
  'ombro-post': { g: 'ombros', nome: 'Ombro posterior', curto: 'Posterior' },
  'ombro-mang': { g: 'ombros', nome: 'Manguito rotador', curto: 'Manguito' },
  // fase B (05/12/2026): braços
  'biceps-longa': { g: 'biceps', nome: 'Cabeça longa do bíceps', curto: 'Longa', em: 'na' },
  'biceps-curta': { g: 'biceps', nome: 'Cabeça curta do bíceps', curto: 'Curta', em: 'na' },
  braquial: { g: 'biceps', nome: 'Braquial', curto: 'Braquial' },
  'tri-longa': { g: 'triceps', nome: 'Cabeça longa do tríceps', curto: 'Longa', em: 'na' },
  'tri-lateral': { g: 'triceps', nome: 'Cabeça lateral do tríceps', curto: 'Lateral', em: 'na' },
  'tri-medial': { g: 'triceps', nome: 'Cabeça medial do tríceps', curto: 'Medial', em: 'na' },
  'ante-flex': { g: 'antebraco', nome: 'Flexores do antebraço', curto: 'Flexores', em: 'nos' },
  'ante-ext': { g: 'antebraco', nome: 'Extensores do antebraço', curto: 'Extensores', em: 'nos' },
  braquiorradial: { g: 'antebraco', nome: 'Braquiorradial', curto: 'Braquiorradial' },
  // fase B (05/12/2026): abdômen. Superior e inferior são as duas metades do reto abdominal (acima e abaixo do umbigo).
  'abd-sup': { g: 'abdomen', nome: 'Abdômen superior', curto: 'Superior' },
  'abd-inf': { g: 'abdomen', nome: 'Abdômen inferior', curto: 'Inferior' },
  obliquos: { g: 'abdomen', nome: 'Oblíquos', curto: 'Oblíquos', em: 'nos' },
  // fase B (06/12/2026): pernas. O glúteo médio é o mesmo músculo que faz a abertura da perna (grupo abdutores); aqui ele aparece
  // quando o exercício de glúteo pede que ele segure a bacia (uma perna só, deslocamento de lado).
  'gl-maximo': { g: 'gluteos', nome: 'Glúteo máximo', curto: 'Máximo' },
  'gl-medio': { g: 'gluteos', nome: 'Glúteo médio', curto: 'Médio' },
  gastrocnemio: { g: 'panturrilha', nome: 'Gastrocnêmio', curto: 'Gastrocnêmio' },
  soleo: { g: 'panturrilha', nome: 'Sóleo', curto: 'Sóleo' },
  tibial: { g: 'panturrilha', nome: 'Tibial anterior', curto: 'Tibial' },
  'reto-femoral': { g: 'quadriceps', nome: 'Reto femoral', curto: 'Reto femoral' },
  vastos: { g: 'quadriceps', nome: 'Vastos', curto: 'Vastos', em: 'nos' },
};

/** Regiões de cada grupo que tem divisão, na ordem da tabela. */
export const REGIONS_OF = {};
for (const [id, r] of Object.entries(REGIONS)) (REGIONS_OF[r.g] ||= []).push(id);

// id do exercício -> grupo -> padrão
const IDX = new Map();
for (const p of PADROES) for (const id of p.ids) { if (!IDX.has(id)) IDX.set(id, {}); IDX.get(id)[p.g] = p; }

const prims = (ex) => (ex.primaries || [ex.primary]).filter(Boolean);
const CACHE = new WeakMap();

// Grupo auxiliar sem padrão próprio: a região sai do tipo de movimento do exercício. `expl` = regiões já dadas pelos
// padrões; `mine` = padrões do exercício por grupo. Alongamento não entra (fica o grupo inteiro). Sem regra: null.
const PESADOS = ['olympic weightlifting', 'powerlifting', 'strongman'];
const LATERAIS = ['ombro-remada-alta', 'ombro-elevacao-lateral', 'ombro-scaption', 'ombro-frontal-e-lateral'];
const UMA_PERNA = /Lunge|Split|Step|Pistol|One_Leg|One-Leg|Single|Bulgarian|Get-Up/; // exercício de uma perna só
const EMPURRA = (ex) => /Dip|Bench|Press|Push-?[Uu]p|Throw/.test(ex.id) && !/Extension|Tate/.test(ex.id); // tríceps que empurra (não extensão de cotovelo)
const AUX = {
  ombros(ex, expl, mine) {
    if (mine.peito?.k === 'peito-pullover') return null; // no pullover a frente do ombro não puxa: fica o grupo inteiro
    if (ex.primary === 'peito' || (ex.primary === 'triceps' && EMPURRA(ex))) return { 'ombro-ant': 1 }; // empurrar
    if (ex.primary === 'costas') return { 'ombro-post': 1 }; // puxar
    if (ex.primary === 'trapezio' && /Upright|High_Pull/.test(ex.id)) return { 'ombro-lat': 1 }; // remada alta
    return null;
  },
  peito(ex) {
    if (ex.primary === 'ombros') return { 'peito-sup': 1 }; // empurrar para cima ou levantar à frente
    if (ex.primary !== 'triceps') return null;
    if (/Dip/.test(ex.id)) return { 'peito-inf': 1 }; // paralelas
    return EMPURRA(ex) ? { 'peito-med': 1, 'peito-sup': 0.5, 'peito-inf': 0.5 } : null;
  },
  costas(ex, expl) {
    if (ex.primary === 'ombros' && expl['ombro-post'] === 1) return { 'costas-meio': 1 }; // crucifixo inverso, face pull
    if (ex.primary === 'peito') return { 'costas-dorsal': 1 }; // pullover
    return null;
  },
  trapezio(ex, expl, mine) {
    if (ex.primary === 'costas') return mine.costas?.k === 'costas-puxada' ? { 'trap-inf': 1, 'trap-med': 0.5 } : { 'trap-med': 1, 'trap-inf': 0.5 };
    if (ex.primary === 'ombros' && expl['ombro-post'] === 1) return { 'trap-med': 1 };
    if (ex.primary === 'ombros' && LATERAIS.includes(mine.ombros?.k)) return { 'trap-sup': 1 };
    if (PESADOS.includes(ex.cat) || /Deadlift|Clean|Snatch|High_Pull|Farmer/.test(ex.id)) return { 'trap-sup': 1 }; // segurar e puxar a carga do chão
    return null;
  },
  // fase B (05/12/2026): braços como ajuda
  biceps(ex) { // puxar: com a palma para cima, as duas cabeças; com a palma para baixo ou neutra, mais o braquial
    if (ex.force !== 'pull' || ex.primary === 'antebraco') return null;
    return /Chin|Underhand|Reverse_Grip|Supinated/i.test(ex.id) ? { 'biceps-longa': 1, 'biceps-curta': 1, braquial: 0.5 } : { braquial: 1, 'biceps-longa': 0.5, 'biceps-curta': 0.5 };
  },
  triceps(ex, expl, mine) {
    if (EMPURRA(ex) || (ex.primary === 'ombros' && /Press|Jerk|Push/.test(ex.id))) return { 'tri-lateral': 1, 'tri-medial': 1, 'tri-longa': 0.5 }; // empurrar
    if (mine.peito?.k === 'peito-pullover' || /Pullover|Straight-Arm/i.test(ex.id)) return { 'tri-longa': 1 }; // levar o braço esticado para baixo
    return null;
  },
  antebraco(ex, expl, mine) {
    const k = mine.biceps?.k;
    if (k === 'biceps-martelo') return { braquiorradial: 1 }; // pegada neutra
    if (k === 'biceps-inversa' || k === 'biceps-zottman') return { braquiorradial: 1, 'ante-ext': 1 }; // palma para baixo
    if (ex.primary === 'biceps' && ex.cat !== 'stretching') return { braquiorradial: 1, 'ante-flex': 0.5 }; // rosca
    if (ex.primary === 'triceps' || ex.force === 'pull' || PESADOS.includes(ex.cat) || /Deadlift|Clean|Snatch|Carry|Walk|Hang|Pull-?[Uu]p|Chin/.test(ex.id)) return { 'ante-flex': 1 }; // segurar a carga
    return null;
  },
  // fase B (05/12/2026): abdômen como ajuda. Girar, dobrar de lado ou segurar o peso de um lado só pede os oblíquos; no resto
  // (agachar, empurrar, levantar do chão) o abdômen inteiro segura o tronco: fica o grupo inteiro (null).
  abdomen(ex) {
    return /Renegade|Pirate|Side_Plank|Side_Deadlift|Side_Press|Halo|Turkish|Twist|Rotation|Chop|Windmill/.test(ex.id) ? { obliquos: 1 } : null;
  },
  // fase B (06/12/2026): pernas como ajuda. Glúteo: abrir a perna ou ir de lado pede o médio; uma perna só, o máximo com o médio
  // segurando a bacia; o resto (agachar, levantar do chão, saltar), o máximo.
  gluteos(ex) {
    if (ex.primary === 'abdutores') return { 'gl-medio': 1 };
    if (/Side|Lateral|Skat|Shuffle|Carioca|Crossover|Diagonal/.test(ex.id)) return { 'gl-medio': 1, 'gl-maximo': 0.5 };
    if (UMA_PERNA.test(ex.id)) return { 'gl-maximo': 1, 'gl-medio': 0.5 };
    return { 'gl-maximo': 1 };
  },
  // Quadríceps: correr e levar o joelho à frente pedem o reto femoral junto; o resto (agachar, levantar, saltar), os vastos.
  quadriceps(ex) {
    if (/Sprint|Skip|Run|Claw|Acceleration|Start|High_Knee|Knee_Raise|Butt_Kick/.test(ex.id)) return { vastos: 1, 'reto-femoral': 1 };
    return { vastos: 1, 'reto-femoral': 0.5 };
  },
  // Panturrilha: saltar, correr e terminar na ponta dos pés (arremesso olímpico) pedem o gastrocnêmio; andar, pedalar e subir
  // escada, carregar e arrastar peso, o sóleo; agachar, avançar e levantar do chão com o pé apoiado inteiro, o grupo inteiro (null).
  panturrilha(ex) {
    if (ex.cat === 'plyometrics' || ex.cat === 'olympic weightlifting' || /Jump|Hop|Bound|Sprint|Skip|Run|Jog|corrida|Rope|Leap|Clean|Snatch|snatch|Jerk|Push_Press|Swing/.test(ex.id)) return { gastrocnemio: 1, soleo: 0.5 };
    if (ex.cat === 'cardio' || (/Walk|Stair|Bik|Bicycl|Drag|Sled|Prowler|Elliptical|Carry|Yoke/.test(ex.id) && !/Lunge/.test(ex.id))) return { soleo: 1, gastrocnemio: 0.5 };
    return null;
  },
};

/**
 * Regiões que o exercício trabalha: { região: 1 (alvo) | 0.5 (ajuda) }, só de grupos que ele tem como principal ou
 * auxiliar. null quando não há dado (aí vale o grupo inteiro).
 */
export function regioesDe(ex) {
  if (!ex || typeof ex !== 'object' || !ex.id) return null;
  if (CACHE.has(ex)) return CACHE.get(ex);
  const mine = IDX.get(ex.id) || {}; const out = {};
  for (const g of [...prims(ex), ...(ex.secondary || [])]) if (mine[g]?.r) Object.assign(out, mine[g].r);
  if (ex.cat !== 'stretching') {
    const expl = { ...out };
    for (const g of ex.secondary || []) if (!mine[g] && AUX[g]) Object.assign(out, AUX[g](ex, expl, mine) || {});
  }
  const res = Object.keys(out).length ? out : null;
  CACHE.set(ex, res);
  return res;
}

/** Frase curta de por que o exercício trabalha a região (a do padrão do grupo principal); null se não há. */
export function porqueDe(ex) {
  if (!ex || typeof ex !== 'object' || !ex.id) return null;
  return IDX.get(ex.id)?.[ex.primary]?.pq || null;
}

/** A região alvo do grupo principal, quando é uma só (para "Peito superior" no lugar de "Peito"); senão null. */
export function alvoDe(ex) {
  const reg = regioesDe(ex); if (!reg) return null;
  const alvos = (REGIONS_OF[ex.primary] || []).filter((id) => reg[id] === 1);
  return alvos.length === 1 ? alvos[0] : null;
}

/**
 * Reparte a carga que o exercício dá a um grupo entre as regiões dele: carga × (peso ÷ maior peso do grupo no exercício).
 * A região alvo fica com a carga inteira do grupo (a mesma cor de hoje); sem dado para o grupo, todas ficam com ela.
 * Grupo sem regiões devolve {}. `reg`: regiões do exercício (padrão: as do catálogo).
 */
export function repartir(ex, grupo, carga, reg = regioesDe(ex)) {
  const ids = REGIONS_OF[grupo]; const n = +carga;
  if (!ids || !(n > 0)) return {};
  const com = ids.filter((id) => reg?.[id] > 0);
  if (!com.length) return Object.fromEntries(ids.map((id) => [id, n]));
  const max = Math.max(...com.map((id) => reg[id]));
  return Object.fromEntries(com.map((id) => [id, (n * reg[id]) / max]));
}

/**
 * Carga por região de uma lista { ex: id, n: carga }: grupo principal conta 1, auxiliar 0,5 (a mesma regra da carga por
 * músculo em js/calor.js e js/bodythumb.js). Só saem regiões; grupos sem divisão continuam nas contas por grupo.
 */
export function porRegiao(itens, byId) {
  const out = {};
  for (const it of itens || []) {
    const ex = byId?.[it?.ex]; const n = +it?.n;
    if (!ex || !(n > 0)) continue;
    const reg = regioesDe(ex);
    const soma = (g, v) => { for (const [id, x] of Object.entries(repartir(ex, g, v, reg))) out[id] = (out[id] || 0) + x; };
    for (const g of prims(ex)) soma(g, n);
    for (const g of ex.secondary || []) soma(g, n * 0.5);
  }
  return out;
}

/**
 * Parte de cada região na carga do seu grupo (0 a 1), numa lista { ex: id, n: carga }: a região alvo de todos os exercícios
 * dá 1. Serve para pintar a região na mesma escala do grupo: intensidade do grupo × fração (paraPintar).
 */
export const MEIO_REAL = 'costas-meio*'; // chave extra de fracoes: a parte do meio das costas que veio de dado de região
export function fracoes(itens, byId) {
  const reg = porRegiao(itens, byId); const grp = {}; let meio = 0;
  for (const it of itens || []) {
    const ex = byId?.[it?.ex]; const n = +it?.n;
    if (!ex || !(n > 0)) continue;
    for (const g of prims(ex)) grp[g] = (grp[g] || 0) + n;
    for (const g of ex.secondary || []) grp[g] = (grp[g] || 0) + n * 0.5;
    const r = regioesDe(ex); const c = prims(ex).includes('costas') ? n : (ex.secondary || []).includes('costas') ? n * 0.5 : 0;
    if (c && r && REGIONS_OF.costas.some((id) => r[id])) meio += repartir(ex, 'costas', c, r)['costas-meio'] || 0;
  }
  const out = {};
  for (const [id, v] of Object.entries(reg)) { const t = grp[REGIONS[id].g]; if (t > 0 && v > 0) out[id] = Math.min(1, v / t); }
  if (meio > 0 && grp.costas > 0) out[MEIO_REAL] = Math.min(1, meio / grp.costas);
  return out;
}

/**
 * Intensidade de cada região para pintar o corpo: intensidade do grupo (0 a 1, a mesma que dá a cor dele) × fração.
 * Os romboides (meio das costas) ficam escondidos sob o trapézio no corpo masculino: o meio das costas aparece também no
 * trapézio médio (inteiro) e no inferior (metade), que trabalham junto nas remadas; só quando o meio das costas veio de dado de
 * região (exercício sem dado de costas pinta o grupo inteiro e não acende o trapézio). Só pintura; as contas não mudam.
 */
export function paraPintar(inten, fr) {
  const out = {};
  for (const [id, f] of Object.entries(fr || {})) { if (!REGIONS[id]) continue; const v = (inten?.[REGIONS[id].g] || 0) * f; if (v > 0) out[id] = v; }
  const meio = (inten?.costas || 0) * (fr?.[MEIO_REAL] || 0); // só o que veio de dado de região (sem dado, o grupo inteiro não conta)
  if (meio) { out['trap-med'] = Math.max(out['trap-med'] || 0, meio); out['trap-inf'] = Math.max(out['trap-inf'] || 0, meio * 0.5); }
  return out;
}

/**
 * Frase das partes de um grupo num exercício, para a ficha: "Foco: peito superior · ajuda: peito médio". null quando o
 * exercício não tem dado de região para o grupo (vale o grupo inteiro).
 */
export function textoRegioes(ex, grupo) {
  const reg = regioesDe(ex); if (!reg) return null;
  const nomes = (w) => (REGIONS_OF[grupo] || []).filter((id) => reg[id] === w).map((id) => REGIONS[id].nome.toLowerCase());
  const e = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} e ${xs.at(-1)}` : xs[0]);
  const foco = nomes(1); const ajuda = nomes(0.5);
  if (!foco.length) return null;
  return `Foco: ${e(foco)}${ajuda.length ? ` · ajuda: ${e(ajuda)}` : ''}`;
}

/** Regiões com foco (peso 1) do exercício num grupo. */
const focoEm = (ex, g, reg = regioesDe(ex)) => (REGIONS_OF[g] || []).filter((id) => reg?.[id] === 1);

/**
 * Quanto `b` tem o mesmo foco que `a` nas partes do músculo principal de `a`, de 0 a 1 (etapa 5, 05/12/2026): partes de foco em
 * comum ÷ partes de foco dos dois juntas; a parte de foco de `a` que em `b` só ajuda vale meia. Sem dado de região em um dos dois,
 * 0 (não pesa). Serve para a troca de exercício e os similares preferirem a mesma parte (supino inclinado → peito superior).
 */
export function mesmaParte(a, b) {
  if (!a || !b) return 0;
  const g = a.primary; const ta = focoEm(a, g); const rb = regioesDe(b); const tb = focoEm(b, g, rb);
  if (!ta.length || !tb.length) return 0;
  const comum = ta.filter((id) => tb.includes(id)).length; const meia = ta.filter((id) => rb[id] === 0.5).length * 0.5;
  return Math.min(1, (comum + meia) / new Set([...ta, ...tb]).size);
}

// Partes opcionais, que nunca entram em "nenhuma no ...": o manguito e o tibial anterior (fase B, pernas).
const SEM_COBRAR = ['ombro-mang', 'tibial'];
// Parte que outro músculo da rotina já cobre: o glúteo médio é o abdutor, então exercício de abdutores na rotina conta para ele.
const COBERTA_POR = { 'gl-medio': 'abdutores' };
/**
 * Aviso da rotina (etapa 5): músculos com `min` séries ou mais em que todo o foco cai numa parte só. `itens`: { ex: id, n: séries }.
 * Contam os exercícios que têm o músculo como principal (alongamento não conta); se algum deles não tem dado de região para o
 * músculo, não há aviso (não dá para saber). Devolve [{ g, series, foco, faltam }], na ordem da tabela de regiões. Só aviso.
 */
export function avisoPartes(itens, byId, min = 6) {
  const por = {}; const temGrupo = new Set();
  for (const it of itens || []) {
    const ex = byId?.[it?.ex]; const n = +it?.n;
    if (!ex || !(n > 0) || ex.cat === 'stretching') continue;
    prims(ex).forEach((g) => temGrupo.add(g));
    for (const g of prims(ex)) {
      if (!REGIONS_OF[g]) continue;
      const p = (por[g] ||= { series: 0, focos: new Set(), semDado: false });
      const f = focoEm(ex, g); p.series += n;
      if (!f.length) p.semDado = true; else f.forEach((id) => p.focos.add(id));
    }
  }
  return Object.keys(REGIONS_OF).filter((g) => por[g]).map((g) => ({ g, ...por[g] }))
    .filter((p) => !p.semDado && p.series >= min && p.focos.size === 1)
    .map(({ g, series, focos }) => { const foco = [...focos][0]; return { g, series, foco, faltam: REGIONS_OF[g].filter((id) => id !== foco && !SEM_COBRAR.includes(id) && !temGrupo.has(COBERTA_POR[id])) }; })
    .filter((a) => a.faltam.length);
}

/** Frase do aviso: "Peito: 8 séries, todas com foco no peito superior; nenhuma no peito médio nem no peito inferior." */
export function textoAviso(a, nomesGrupo = {}) {
  const no = (id) => `${REGIONS[id].em || 'no'} ${REGIONS[id].nome.toLowerCase()}`;
  return `${nomesGrupo[a.g] || a.g}: ${a.series} séries, todas com foco ${no(a.foco)}; nenhuma ${a.faltam.map(no).join(' nem ')}.`;
}
