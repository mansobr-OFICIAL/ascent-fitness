// Catálogo de exercícios: 876 itens da free-exercise-db (Unlicense), traduzidos para pt-BR.
// Os dados vêm de js/exdata.js (gerado por scripts/build_exercises.py).
import { EXDATA } from './exdata.js';

export const MUSCLES = {
  peito: 'Peito', costas: 'Costas', ombros: 'Ombros', trapezio: 'Trapézio', lombar: 'Lombar',
  biceps: 'Bíceps', triceps: 'Tríceps', antebraco: 'Antebraço', abdomen: 'Abdômen',
  quadriceps: 'Quadríceps', posterior: 'Posterior', gluteos: 'Glúteos', panturrilha: 'Panturrilha',
  adutores: 'Adutores', abdutores: 'Abdutores', pescoco: 'Pescoço',
};

// Grupos usados em resumos e no gráfico de radar.
export const GROUPS = {
  Peito: ['peito'],
  Costas: ['costas', 'trapezio', 'lombar'],
  Ombros: ['ombros'],
  Braços: ['biceps', 'triceps', 'antebraco'],
  Pernas: ['quadriceps', 'posterior', 'gluteos', 'panturrilha', 'adutores', 'abdutores'],
  Core: ['abdomen'],
};

export const EQUIP = {
  barra: 'Barra', halter: 'Halteres', maquina: 'Máquinas', polia: 'Polia/cabos',
  'peso-corporal': 'Peso do corpo', banco: 'Banco', kettlebell: 'Kettlebell', elastico: 'Elástico',
  'barra-w': 'Barra W', 'bola-suica': 'Bola suíça', 'bola-medicinal': 'Medicine ball', rolo: 'Rolo', outro: 'Outros',
};

export const CATEGORIES = {
  strength: 'Força', powerlifting: 'Powerlifting', 'olympic weightlifting': 'Olímpico', strongman: 'Strongman',
  plyometrics: 'Pliometria', stretching: 'Alongamento', cardio: 'Cardio',
};
export const LEVELS = { beginner: 'Iniciante', intermediate: 'Intermediário', expert: 'Avançado' };
export const LEVEL_N = { beginner: 2, intermediate: 3, expert: 5 };
export const FORCE = { push: 'Empurrar', pull: 'Puxar', static: 'Estático' };
export const MECHANIC = { compound: 'Composto', isolation: 'Isolado' };

// Exercícios medidos em segundos (o campo 'reps' guarda segundos): prancha.
// Exercícios medidos em segundos: prancha e os de cardio (o campo 'reps' guarda os segundos). Pular corda fica de fora: conta saltos.
// Os exercícios extras (data/extras_pt.json) dizem isso no próprio registro, com "z": 1 (as variações de prancha, 24/11/2026).
// A corrida na rua (897, extra de 04/12/2026) tem tempo e distância como as outras corridas: entra nas duas listas.
const TIME_IDX = new Set([541, 87, 88, 259, 369, 580, 613, 615, 691, 742, 791, 822, 847, 897]);
// Cardio com distância: o treino ganha um campo de km no lugar da carga (esteira, bicicleta, remo, elíptico, trilha, patinação, rua).
const KM_IDX = new Set([87, 88, 259, 369, 580, 613, 615, 691, 822, 847, 897]);

export const EXERCISES = EXDATA.map((r, idx) => ({
  id: r.i, idx, nome: r.n, en: r.e,
  primary: r.p[0] || null, primaries: r.p, secondary: r.s,
  equip: r.q, cat: r.c, level: r.l, mechanic: r.m, force: r.f,
  steps: r.t, stepsPt: r.u || null, cues: r.k || null, imgs: r.a, time: TIME_IDX.has(idx) || r.z === 1, km: KM_IDX.has(idx), cardio: r.c === 'cardio',
}));
export const BY_ID = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
// exercícios sem mídia própria reaproveitam as imagens de outro (campo 'g' = id do exercício de origem)
EXDATA.forEach((r, idx) => { if (r.g && BY_ID[r.g]) { EXERCISES[idx].imgIdx = BY_ID[r.g].idx; EXERCISES[idx].imgs = BY_ID[r.g].imgs; } });
export const img = (ex, k = 0) => (ex.imgs ? `data/img/${ex.imgIdx ?? ex.idx}-${Math.min(k, ex.imgs - 1)}.webp` : '');

// Índices (na base) usados nas rotinas iniciais e na migração dos ids antigos.
const at = (i) => EXERCISES[i].id;

// Rotinas iniciais (modelo editável): [índice, séries, repMin, repMax]
export const SEED_ROUTINES = [
  { name: 'Push (empurrar)', items: [[43, 4, 6, 8], [243, 3, 8, 10], [343, 3, 8, 12], [667, 3, 12, 15], [828, 3, 10, 12]] },
  { name: 'Pull (puxar)', items: [[860, 4, 8, 10], [79, 3, 6, 8], [628, 3, 10, 12], [266, 3, 12, 15], [44, 3, 8, 10], [308, 2, 10, 12]] },
  { name: 'Pernas', items: [[47, 4, 6, 8], [414, 3, 10, 12], [792, 3, 8, 10], [450, 3, 10, 12], [754, 4, 10, 15], [111, 3, 12, 15]] },
].map((r) => ({ name: r.name, items: r.items.map(([i, s, a, b]) => [at(i), s, a, b]) }));

// ids da versão 0.1 (44 exercícios autorais) -> ids novos
export const LEGACY = Object.fromEntries(Object.entries({
  'supino-reto-barra': 43, 'supino-inclinado-halter': 343, 'supino-maquina': 458, 'crucifixo-polia': 110, flexao: 570,
  'puxada-frente': 860, 'remada-curvada-barra': 79, 'remada-baixa': 628, 'remada-unilateral': 485, 'barra-fixa': 562,
  'remada-maquina': 421, terra: 46, 'pulldown-reto': 797, 'desenvolvimento-halter': 243, 'elevacao-lateral': 667,
  'elevacao-lateral-polia': 129, 'crucifixo-inverso': 591, 'face-pull': 266, 'desenvolvimento-maquina': 461,
  'rosca-direta': 44, 'rosca-alternada': 220, 'rosca-martelo': 308, 'rosca-polia': 748, 'rosca-scott-maquina': 460,
  'triceps-corda': 828, 'triceps-testa': 253, 'mergulho-banco': 70, 'triceps-frances': 760, agachamento: 47,
  'leg-press': 414, extensora: 412, 'mesa-flexora': 450, stiff: 792, afundo: 229, bulgaro: 735, hack: 307,
  'elevacao-pelvica': 51, abdutora: 817, 'panturrilha-pe': 754, 'panturrilha-sentado': 630, 'abdominal-polia': 111,
  'elevacao-pernas': 318, encolhimento: 244, 'rosca-punho': 636,
}).map(([k, i]) => [k, at(i)]));

// Treinos exportados do MuscleWiki (planejados): [índice, [[carga, reps], ...]]
// Exercícios sem equivalente exato no catálogo foram aproximados (ver docs).
const plan = (n, rows) => ({ name: n, src: 'musclewiki', items: rows.map(([i, sets, time]) => ({
  ex: at(i), sets: sets.length, min: Math.min(...sets.map((x) => x[1])), max: Math.max(...sets.map((x) => x[1])),
  plan: sets.map(([w, r, km]) => ({ w, r, ...(km ? { km } : {}) })), ...(time ? { time: true } : {}) })) });
const rep = (w, r, n) => Array.from({ length: n }, () => [w, r]);

export const MW_ROUTINES = [
  plan('Peito e Tríceps - segunda', [
    [110, [[30, 15], [35, 15], [35, 10]]], [342, rep(12, 15, 3)], [339, [[18, 10], [18, 8], [18, 8]]],
    [43, [[60, 12], [70, 10], [70, 6]]], [829, rep(70, 12, 3)], [70, [[0, 20], [0, 20], [0, 30]]],
    [826, [[30, 12], [50, 12], [50, 8]]], [876, [[10, 12], [10, 15], [12, 12]]]]),
  plan('Costas e Bíceps - terça', [
    [485, rep(22, 15, 3)], [421, rep(75, 12, 3)], [797, [[15, 10], [15, 10], [15, 8]]], [844, [[42, 10], [42, 10]]],
    [877, [[32, 12], [32, 12], [32, 8]]], [860, rep(50, 12, 3)], [308, rep(12, 12, 3)],
    [758, [[10, 12], [12, 12], [12, 12]]], [874, rep(8, 10, 3)], [340, [[12, 10], [12, 8], [12, 8]]],
    [635, [[7, 15], [8, 15], [10, 12]]], [636, [[7, 15], [8, 15], [10, 15]]], [541, rep(0, 60, 3), true], [590, rep(0, 12, 3)]]),
  plan('Pernas, Glúteos e Abs - quarta', [
    [414, [[200, 12], [200, 10], [150, 10]]], [412, [[60, 15], [80, 12], [80, 13]]], [770, [[50, 8], [50, 10], [50, 10]]],
    [114, [[15, 20], [15, 20], [25, 15], [25, 15], [15, 20], [15, 20]]], [302, rep(22, 15, 3)],
    [754, [[0, 30], [0, 40], [0, 40]]], [541, rep(0, 60, 3), true], [229, rep('', 12, 5)]]),
  // v0.8.0 (xlsx do Dropbox, 11/11/2026). Aproximações: terra romeno na polia = terra romeno (606); terra sumô com
  // kettlebell = terra sumô (801); push press com halteres = desenvolvimento com halteres (243); abdominal russo com
  // haltere = rotação russa (616); puxada na máquina = puxada pegada aberta (860). Bicicleta: só o tempo (a distância
  // em km do export não é guardada). Flexão de braço e pular corda: repetições com carga 0.
  plan('full body de sexta', [
    [301, rep(12, 20, 3)], [570, rep(0, 15, 3)], [485, rep(18, 15, 3)], [606, rep(60, 15, 3)],
    [637, rep(12, 15, 3)], [616, rep(20, 20, 3)], [88, [[0, 960, 6.78]], true]]),
  plan('Ombro + Abdômen - quinta', [
    [243, [[18, 12], [18, 10], [18, 10]]], [716, [[20, 15], [20, 15], [24, 15]]], [244, rep(22, 15, 4)],
    [591, [[8, 15], [10, 15], [12, 15]]], [667, rep(10, 15, 3)], [289, [[7, 15], [8, 15], [9, 15]]],
    [111, rep(32, 20, 3)], [753, rep(26, 15, 6)], [88, [[0, 1200, 25]], true], [59, rep(110, 12, 3)],
    [637, [[14, 15], [14, 15], [16, 15], [16, 10]]]]),
  plan('full body WOD - sexta', [
    [301, rep(22, 20, 3)], [570, rep(0, 12, 3)], [860, [[60, 12], [65, 12], [65, 12]]], [801, rep(22, 15, 3)],
    [616, rep(12, 24, 3)], [610, rep(0, 50, 3)]]),
  plan('Cardio + Abs - Sábado', [
    [88, [[0, 3600, 24.9], [0, 3600, 24.9]], true]]),
];
