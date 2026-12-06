// Busca inteligente de exercícios (ASCENT 1.0, pedido do André em 21/11/2026): além do nome (português e inglês) e
// do músculo principal, a busca entende categoria ("cardio", "alongamento"), equipamento ("halter", "em casa"),
// grupo ("pernas", "braços"), tipo de movimento ("empurrar", "puxar"), mecânica e nível, e aceita várias palavras
// ("peito halter"). Funções puras, sem DOM. Nada é gravado e o catálogo (js/exdata.js) não muda: a lista de
// "também é cardio" abaixo é só um índice a mais, usado pela busca.
import { MUSCLES, GROUPS } from './data.js';
import { REGIONS, regioesDe } from './regioes.js';

export const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Exercícios que a base não classifica como Cardio, mas que servem de cardio ou condicionamento (elevam o batimento
 * e costumam entrar em circuito ou HIIT): burpee, escalador, cordas navais, sprints, saltos seguidos, trenó,
 * balanço de kettlebell... Curadoria minha (Claude), para o André revisar. Índices da base, como TIME_IDX em data.js.
 */
export const CARDIO_EXTRA = new Set([
  67, // Cordas navais (battle ropes)
  68, // Arrasto de trenó engatinhando
  75, // Sprint no banco
  100, // Salto alternado na caixa
  143, // Passo rápido carioca
  216, // Chute no glúteo com as duas pernas
  267, // Caminhada do fazendeiro
  268, // Skipping rápido
  281, // Agachamento com salto livre
  288, // Saltos de cone frontal (ou barreira)
  321, // Golpe no saco pesado
  329, // Saltos sobre barreiras
  385, // Thruster com kettlebell
  393, // Salto com joelhos ao peito
  407, // Saltos laterais sobre cones
  436, // Sprint com afundo
  470, // Escalador (mountain climbers)
  500, // Balanço unilateral com kettlebell
  502, // Arremesso no chão unilateral com medicine ball
  524, // Arremesso acima da cabeça (slam)
  555, // Escadas de potência
  603, // Salto foguete
  620, // Salto tesoura
  665, // Salto lateral com sprint
  675, // Deslocamento lateral na caixa
  679, // Treino de sprint com um cone
  686, // Chute no glúteo unilateral
  692, // Arrasto de trenó com arnês
  695, // Empurrar trenó
  698, // Golpes com marreta
  728, // Caminhada aranha
  733, // Salto dividido
  789, // Salto estrela
  866, // Corridas de velocidade (wind sprints)
  878, // Burpee
]);
/** É cardio para a busca: a categoria da base ou a lista acima. */
export const isCardioLike = (e) => e.cat === 'cardio' || CARDIO_EXTRA.has(e.idx);

const inGroup = (...groups) => { const set = new Set(groups.flatMap((g) => GROUPS[g])); return (e) => set.has(e.primary); };
const noGear = (e) => e.equip.every((k) => k === 'peso-corporal');
const cat = (c) => (e) => e.cat === c;
const eq = (k) => (e) => e.equip.includes(k);

// Outros nomes que as pessoas usam para cada músculo (o nome da tela já vale).
const MUSCLE_ALIAS = {
  peito: ['peitoral', 'peitorais'], ombros: ['deltoide', 'deltoides'], abdomen: ['abs', 'abdominal', 'abdominais', 'barriga'],
  quadriceps: ['quadri'], posterior: ['isquiotibiais', 'posteriores'], gluteos: ['bunda', 'gluteo'], panturrilha: ['panturrilhas', 'batata'],
  antebraco: ['antebracos', 'punho'], trapezio: ['trapezios'], lombar: ['lombares'], adutores: ['adutor'], abdutores: ['abdutor'], pescoco: ['cervical'],
};

// Partes do músculo (regiões, etapa 4, 05/12/2026): outros nomes de cada uma (o nome da tela já vale). "dorsal" passou do
// grupo Costas para a região Dorsais: quem busca "dorsal" quer a puxada, não a remada.
const REGION_ALIAS = {
  'peito-sup': ['peitoral superior', 'peito alto', 'parte superior do peito', 'parte de cima do peito', 'clavicular'],
  'peito-med': ['peitoral medio', 'meio do peito', 'esternal'],
  'peito-inf': ['peitoral inferior', 'peito baixo', 'parte inferior do peito', 'parte de baixo do peito'],
  'costas-dorsal': ['dorsal', 'grande dorsal', 'latissimo', 'lats'],
  'costas-meio': ['romboide', 'romboides', 'costas meio'],
  'trap-sup': ['trapezio alto', 'trapezio de cima'],
  'trap-med': ['trapezio do meio'],
  'trap-inf': ['trapezio baixo', 'trapezio de baixo'],
  'ombro-ant': ['deltoide anterior', 'deltoide frontal', 'frente do ombro', 'ombro frontal'],
  'ombro-lat': ['deltoide lateral', 'deltoide medio', 'lateral do ombro'],
  'ombro-post': ['deltoide posterior', 'posterior de ombro', 'posterior do ombro', 'parte de tras do ombro'],
  'ombro-mang': ['manguito', 'rotadores', 'rotador', 'rotadores do ombro'],
  // fase B (05/12/2026): braços
  'biceps-longa': ['biceps cabeca longa', 'cabeca longa biceps', 'biceps longo', 'parte de fora do biceps'],
  'biceps-curta': ['biceps cabeca curta', 'cabeca curta biceps', 'biceps curto', 'parte de dentro do biceps'],
  braquial: ['braquial anterior'],
  'tri-longa': ['triceps cabeca longa', 'cabeca longa triceps', 'triceps longo'],
  'tri-lateral': ['triceps cabeca lateral', 'cabeca lateral triceps', 'triceps lateral'],
  'tri-medial': ['triceps cabeca medial', 'cabeca medial triceps', 'triceps medial'],
  'ante-flex': ['flexores', 'flexor do punho', 'flexores do punho', 'antebraco flexores'],
  'ante-ext': ['extensores', 'extensor do punho', 'extensores do punho', 'antebraco extensores'],
  braquiorradial: ['braquio radial'],
  // fase B (05/12/2026): abdômen ("infra" e "supra" são como muita academia chama)
  'abd-sup': ['abdominal superior', 'abdominais superiores', 'abdomen alto', 'parte de cima do abdomen', 'supra', 'abdominal supra'],
  'abd-inf': ['abdominal inferior', 'abdominais inferiores', 'abdomen baixo', 'parte de baixo do abdomen', 'infra', 'abdominal infra'],
  obliquos: ['obliquo', 'obliquo externo', 'obliquo interno', 'abdominal obliquo', 'abdominais obliquos', 'lateral do abdomen'],
  // fase B (06/12/2026): pernas
  'gl-maximo': ['gluteo max', 'gluteos maximos', 'gluteo maior'],
  'gl-medio': ['gluteos medios', 'lateral do gluteo', 'gluteo lateral'],
  gastrocnemio: ['gastrocnemios', 'gemeos', 'gastro'],
  soleo: ['soleos'],
  tibial: ['tibial', 'tibiais', 'canela', 'frente da canela'],
  'reto-femoral': ['reto da coxa', 'rectus femoris'],
  vastos: ['vasto', 'vasto lateral', 'vasto medial', 'vasto intermedio', 'vmo'],
};
/**
 * Atende quem tem a parte como alvo (peso 1, js/regioes.js); se o músculo dela não é o principal, vem depois.
 * exact: só a palavra inteira vale ("rom" de romeno, "lat" de lateral e "este" não puxam romboides, lats e esternal).
 */
const regionTerm = (id) => ({
  label: REGIONS[id].nome, exact: true, keys: [norm(REGIONS[id].nome), ...(REGION_ALIAS[id] || [])],
  test: (e) => regioesDe(e)?.[id] === 1, weak: (e) => e.primary !== REGIONS[id].g,
});

/**
 * O que a busca entende além do nome. keys: palavras ou expressões (já sem acento, minúsculas); test: o exercício
 * atende; weak (opcional): atende, mas é o resultado menos direto (vem depois dos diretos).
 */
export const TERMS = [
  { label: 'Cardio', keys: ['cardio', 'cardiovascular', 'aerobico', 'aerobio', 'condicionamento', 'hiit'], test: isCardioLike, weak: (e) => e.cat !== 'cardio' },
  { label: 'Força', keys: ['forca', 'musculacao'], test: cat('strength') },
  { label: 'Alongamento', keys: ['alongamento', 'alongar', 'mobilidade', 'flexibilidade'], test: cat('stretching') },
  { label: 'Pliometria', keys: ['pliometria', 'pliometrico', 'explosao', 'explosivo'], test: cat('plyometrics') },
  { label: 'Powerlifting', keys: ['powerlifting'], test: cat('powerlifting') },
  { label: 'Olímpico', keys: ['olimpico', 'lpo', 'levantamento olimpico'], test: cat('olympic weightlifting') },
  { label: 'Strongman', keys: ['strongman'], test: cat('strongman') },
  { label: 'Barra', keys: ['barra'], test: eq('barra') },
  { label: 'Halteres', keys: ['halter', 'halteres', 'dumbbell'], test: eq('halter') },
  { label: 'Máquinas', keys: ['maquina', 'maquinas', 'aparelho', 'aparelhos'], test: eq('maquina') },
  { label: 'Polia/cabos', keys: ['polia', 'cabo', 'cabos', 'crossover'], test: eq('polia') },
  { label: 'Sem equipamento', keys: ['peso corporal', 'peso do corpo', 'sem equipamento', 'sem aparelho', 'em casa', 'calistenia', 'corporal'], test: noGear },
  { label: 'Kettlebell', keys: ['kettlebell', 'kb'], test: eq('kettlebell') },
  { label: 'Elástico', keys: ['elastico', 'elasticos', 'faixa'], test: eq('elastico') },
  { label: 'Barra W', keys: ['barra w'], test: eq('barra-w') },
  { label: 'Bola suíça', keys: ['bola suica', 'bola'], test: eq('bola-suica') },
  { label: 'Medicine ball', keys: ['medicine ball', 'medball'], test: eq('bola-medicinal') },
  { label: 'Rolo', keys: ['rolo', 'liberacao'], test: eq('rolo') },
  { label: 'Banco', keys: ['banco'], test: eq('banco') },
  ...Object.entries(MUSCLES).map(([m, label]) => ({ label, keys: [norm(label), ...(MUSCLE_ALIAS[m] || [])], test: (e) => e.primary === m })),
  ...Object.keys(REGIONS).map(regionTerm),
  { label: 'Pernas', keys: ['pernas', 'inferiores', 'membros inferiores'], test: inGroup('Pernas') },
  { label: 'Braços', keys: ['bracos'], test: inGroup('Braços') },
  { label: 'Core', keys: ['core'], test: inGroup('Core') },
  { label: 'Costas', keys: ['costas'], test: inGroup('Costas'), weak: (e) => e.primary !== 'costas' },
  { label: 'Superiores', keys: ['superiores', 'membros superiores'], test: inGroup('Peito', 'Costas', 'Ombros', 'Braços') },
  { label: 'Empurrar', keys: ['empurrar', 'push'], test: (e) => e.force === 'push' },
  { label: 'Puxar', keys: ['puxar', 'pull'], test: (e) => e.force === 'pull' },
  { label: 'Estático', keys: ['estatico', 'isometrico', 'isometria'], test: (e) => e.force === 'static' },
  { label: 'Composto', keys: ['composto', 'compostos', 'multiarticular'], test: (e) => e.mechanic === 'compound' },
  { label: 'Isolado', keys: ['isolado', 'isolados', 'isolador', 'uniarticular'], test: (e) => e.mechanic === 'isolation' },
  { label: 'Iniciante', keys: ['iniciante', 'iniciantes'], test: (e) => e.level === 'beginner' },
  { label: 'Intermediário', keys: ['intermediario'], test: (e) => e.level === 'intermediate' },
  { label: 'Avançado', keys: ['avancado', 'avancados'], test: (e) => e.level === 'expert' },
];

// Palavras que não filtram nada ("exercícios de cardio" = "cardio").
const STOP = new Set(['de', 'do', 'da', 'dos', 'das', 'com', 'para', 'pra', 'e', 'o', 'a', 'os', 'as', 'no', 'na', 'em', 'um', 'uma', 'exercicio', 'exercicios', 'treino', 'treinos']);
const PHRASES = TERMS.flatMap((t) => t.keys.filter((k) => k.includes(' ')).map((k) => [k, t])).sort((a, b) => b[0].length - a[0].length);
const SINGLE = TERMS.flatMap((t) => t.keys.filter((k) => !k.includes(' ')).map((k) => [k, t]));
const MIN_PREFIX = 3; // a partir de 3 letras a palavra já casa com o começo de um termo ("card" = cardio)

/**
 * Lê o que foi digitado. Devolve { nq, phrases: [termo], words: [{ w, terms }], labels }: as expressões reconhecidas
 * ("em casa"), as palavras restantes com os termos que cada uma pode significar, e os nomes do que foi entendido.
 */
export function parse(q) {
  const nq = norm(q).replace(/[^a-z0-9]+/g, ' ').trim();
  let rest = ` ${nq} `;
  const phrases = [];
  for (const [k, t] of PHRASES) if (rest.includes(` ${k} `)) { rest = rest.replace(` ${k} `, ' '); if (!phrases.includes(t)) phrases.push(t); }
  const words = rest.trim().split(' ').filter((w) => w && !STOP.has(w)).map((w) => ({
    w, terms: [...new Set(SINGLE.filter(([k, t]) => k === w || (!t.exact && w.length >= MIN_PREFIX && k.startsWith(w))).map(([, t]) => t))],
  }));
  const labels = [...new Set([...phrases, ...words.flatMap((x) => x.terms)].map((t) => t.label))];
  return { nq, phrases, words, labels };
}

const HAY = new Map();
function hay(e) {
  let h = HAY.get(e.id);
  if (!h) { h = { nome: norm(e.nome), en: norm(e.en), all: norm(`${e.nome} ${e.en}`).replace(/[^a-z0-9]+/g, ' ') }; HAY.set(e.id, h); }
  return h;
}

/**
 * Como o exercício atende à busca, ou null se não atende.
 * tier 1: o texto inteiro está no nome (português ou inglês) ou no músculo principal: a regra de antes, sem mudança.
 * tier 2: todas as palavras estão no nome, em qualquer ordem ("supino halteres").
 * tier 3: alguma palavra foi atendida pelo que a busca entende (categoria, equipamento, grupo...).
 * weak: quantos termos foram atendidos só de forma indireta (ex.: cardio fora da categoria Cardio).
 */
export function match(e, p) {
  if (!p.nq) return { tier: 0, weak: 0 };
  const h = hay(e);
  if (h.nome.includes(p.nq) || h.en.includes(p.nq) || (e.primary && norm(MUSCLES[e.primary]).includes(p.nq))) return { tier: 1, weak: 0 };
  if (!p.phrases.length && !p.words.length) return null;
  let named = true; let weak = 0;
  for (const t of p.phrases) { if (!t.test(e)) return null; named = false; if (t.weak?.(e)) weak++; }
  for (const { w, terms } of p.words) {
    if ((w.length >= MIN_PREFIX || !terms.length) && h.all.includes(w)) continue; // sigla curta ("kb") vale pelo termo, não por pedaço de nome
    const ok = terms.filter((t) => t.test(e));
    if (!ok.length) return null;
    named = false; if (ok.every((t) => t.weak?.(e))) weak++;
  }
  return { tier: named ? 2 : 3, weak };
}

/**
 * Filtra e ordena `list` pela busca, mantendo a ordem de entrada dentro de cada nível: primeiro o que já aparecia
 * (tier 1, na mesma ordem de antes), depois as palavras soltas no nome, depois o que a busca entendeu.
 */
export function rank(list, q) {
  const p = typeof q === 'string' ? parse(q) : q;
  if (!p.nq) return list;
  return list.map((e) => ({ e, m: match(e, p) })).filter((x) => x.m)
    .sort((a, b) => a.m.tier - b.m.tier || a.m.weak - b.m.weak).map((x) => x.e);
}

/* ---------- atalhos de 3 toques (André, 26/11/2026) ----------
 * Os botões de seleção rápida abaixo do campo de busca (Cardio, Halteres, Pernas...) têm 3 estados: 1º toque liga o filtro
 * (só entra o que atende), 2º toque EXCLUI (sai o que atende) e o 3º desliga. Vários botões podem ficar ligados ao mesmo tempo,
 * junto com o que foi digitado: todos valem ao mesmo tempo (ligados: tem que atender a todos; excluídos: não pode atender a nenhum).
 * Cada atalho é uma busca de uma palavra ("Cardio", "Em casa"): o exercício atende se essa busca o acharia.
 */
/** Estado seguinte de um atalho: desligado -> 'in' (ligado) -> 'out' (excluído) -> desligado. */
export const nextChip = (mode) => (mode === 'in' ? 'out' : mode === 'out' ? null : 'in');
/** Novo estado dos atalhos ({ chave: 'in' | 'out' }) depois de tocar em `key`. Não altera o objeto de entrada. */
export function cycleChip(chips, key) {
  const out = { ...(chips || {}) }; const m = nextChip(out[key]);
  if (m) out[key] = m; else delete out[key];
  return out;
}
/** Há algum atalho ligado ou excluído? */
export const chipsOn = (chips) => Object.keys(chips || {}).length > 0;
/** O exercício passa pelos atalhos? */
export function chipOk(e, chips) {
  for (const [key, mode] of Object.entries(chips || {})) { if ((match(e, parse(key)) !== null) === (mode === 'out')) return false; }
  return true;
}
/** Nomes do que está ligado e do que está excluído, para o texto de contagem da lista. */
export const chipNames = (chips) => ({ in: Object.keys(chips || {}).filter((k) => chips[k] === 'in'), out: Object.keys(chips || {}).filter((k) => chips[k] === 'out') });
/** Botão de atalho: `.on` (ligado) ou `.exc` (excluído, riscado e vermelho), com aria-pressed e rótulo que diz o estado. */
export function chipHtml(action, key, mode, label = key) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const cls = mode === 'in' ? ' on' : mode === 'out' ? ' exc' : '';
  const dica = mode === 'in' ? ' (só com este; toque para excluir)' : mode === 'out' ? ' (excluído; toque para desligar)' : '';
  return `<button class="chip${cls}" data-action="${action}" data-q="${esc(key)}" aria-pressed="${mode === 'in' ? 'true' : mode === 'out' ? 'mixed' : 'false'}" aria-label="${esc(label)}${dica}">${esc(label)}</button>`;
}
