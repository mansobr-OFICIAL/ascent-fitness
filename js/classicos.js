// Wods clássicos prontos, em versão Scale e Rx (funções puras; só importa o catálogo de exercícios).
// Cada número (reps, rodadas, cargas, distâncias, metas) foi conferido na página da fonte: ver docs/classicos-fontes.md.
// Os ids do catálogo e as chaves 'id.nivel' são permanentes: nunca apague nem renomeie (sessões e arquivos compartilhados os guardam).
// Não importa js/wod.js nem js/placar.js (o placar importa este arquivo).
import { BY_ID } from './data.js';

export const NIVEIS = { ini: 'Scale', rx: 'Rx' };

const CONF = '2026-12-04';
const oficial = (url) => ({ fonte: 'oficial', url, conf: CONF });
const terceiro = (url) => ({ fonte: 'terceiro', url, conf: CONF });
const BOXROX = 'https://www.boxrox.com/crossfit-benchmark-workouts-the-girls/';

export const CLASSICOS = [
  {
    id: 'fran', nome: 'Fran', tipo: 'time', linha: '21-15-9 · Thruster + Barra fixa',
    sobre: 'Thruster e um exercício de puxar, em séries curtas e intensas.',
    v: {
      ini: { rounds: 3, rest: 0, ex: [{ ex: 'extra-thruster-barra', reps: [21, 15, 9], kg: [20, 15] }, { ex: 'Inverted_Row_with_Straps', reps: [21, 15, 9] }],
        meta: { txt: 'menos de 12 min', max: 720 }, ...oficial('https://www.crossfit.com/fran') },
      rx: { rounds: 3, rest: 0, ex: [{ ex: 'extra-thruster-barra', reps: [21, 15, 9], kg: [42.5, 30] }, { ex: 'Pullups', reps: [21, 15, 9] }],
        meta: { txt: 'menos de 5 min', max: 300 }, ...oficial('https://www.crossfit.com/fran') },
    },
  },
  {
    id: 'cindy', nome: 'Cindy', tipo: 'amrap', linha: 'Barra fixa + Flexão + Agachamento',
    sobre: 'Máximo de rodadas de três exercícios com o peso do corpo.',
    v: {
      ini: { duration: 720, ex: [{ ex: 'Inverted_Row_with_Straps', reps: 3 }, { ex: 'Incline_Push-Up', reps: 6 }, { ex: 'Bodyweight_Squat', reps: 9 }],
        meta: { txt: '8 a 10 rodadas ou mais', min: 8 }, ...oficial('https://www.crossfit.com/cindy') },
      rx: { duration: 1200, ex: [{ ex: 'Pullups', reps: 5 }, { ex: 'Pushups', reps: 10 }, { ex: 'Bodyweight_Squat', reps: 15 }],
        meta: { txt: '20 rodadas ou mais', min: 20 }, ...oficial('https://www.crossfit.com/cindy') },
    },
  },
  {
    id: 'helen', nome: 'Helen', tipo: 'time', linha: '3 rodadas · Corrida + Balanço + Barra fixa',
    sobre: 'Corrida, kettlebell e barra fixa em três rodadas rápidas.',
    v: {
      ini: { rounds: 3, rest: 0, ex: [{ ex: 'extra-corrida-rua', reps: 60, km: 0.2 }, { ex: 'extra-swing-kettlebell-duas-maos', reps: 15, kg: [12, 8] }, { ex: 'extra-barra-fixa-com-salto', reps: 9 }],
        meta: { txt: 'menos de 13 min', max: 780 }, ...oficial('https://www.crossfit.com/helen') },
      rx: { rounds: 3, rest: 0, ex: [{ ex: 'extra-corrida-rua', reps: 120, km: 0.4 }, { ex: 'extra-swing-kettlebell-duas-maos', reps: 21, kg: [24, 16] }, { ex: 'Pullups', reps: 12 }],
        meta: { txt: 'menos de 10 min', max: 600 }, ...oficial('https://www.crossfit.com/helen') },
    },
  },
  {
    id: 'grace', nome: 'Grace', tipo: 'time', linha: '30 arremessos',
    sobre: 'Trinta arremessos com carga moderada, o mais rápido possível.',
    v: {
      ini: { rounds: 1, rest: 0, ex: [{ ex: 'Clean_and_Jerk', reps: 30, kg: [35, 25] }],
        meta: { txt: 'menos de 8 min', max: 480 }, ...oficial('https://www.crossfit.com/grace') },
      rx: { rounds: 1, rest: 0, ex: [{ ex: 'Clean_and_Jerk', reps: 30, kg: [60, 42.5] }],
        meta: { txt: '5 a 7 min', max: 420 }, ...oficial('https://www.crossfit.com/grace') },
    },
  },
  {
    id: 'annie', nome: 'Annie', tipo: 'time', linha: '50-40-30-20-10 · Corda + Abdominal',
    sobre: 'Corda e abdominal em séries que vão diminuindo.',
    v: {
      ini: { rounds: 5, rest: 0, ex: [{ ex: 'Rope_Jumping', reps: [35, 25, 15, 10, 5] }, { ex: 'Sit-Up', reps: [35, 25, 15, 10, 5] }],
        meta: { txt: '10 a 12 min', max: 720 }, ...oficial('https://www.crossfit.com/annie') },
      rx: { rounds: 5, rest: 0, ex: [{ ex: 'Rope_Jumping', reps: [50, 40, 30, 20, 10], dup: true }, { ex: 'Sit-Up', reps: [50, 40, 30, 20, 10] }],
        meta: { txt: '7 a 8 min', max: 480 }, ...oficial('https://www.crossfit.com/annie') },
    },
  },
  {
    id: 'karen', nome: 'Karen', tipo: 'time', linha: '150 wall balls',
    sobre: 'Muitas repetições de wall ball, sem parar por muito tempo.',
    v: {
      ini: { rounds: 1, rest: 0, ex: [{ ex: 'extra-wall-ball', reps: 75, kg: [5, 3] }],
        meta: { txt: '12 a 15 min', max: 900 }, ...oficial('https://www.crossfit.com/the-karen-workout') },
      rx: { rounds: 1, rest: 0, ex: [{ ex: 'extra-wall-ball', reps: 150, kg: [9, 6] }], nota: 'Alvo a 3,05 m (masc.) ou 2,74 m (fem.).',
        meta: { txt: '6 a 7 min', max: 420 }, ...oficial('https://www.crossfit.com/the-karen-workout') },
    },
  },
  {
    id: 'diane', nome: 'Diane', tipo: 'time', linha: '21-15-9 · Terra + Flexão em parada de mão',
    sobre: 'Levantamento terra alternado com uma flexão que trabalha os ombros.',
    v: {
      ini: { rounds: 3, rest: 0, ex: [{ ex: 'Barbell_Deadlift', reps: [15, 12, 9], kg: [52.5, 35] }, { ex: 'extra-flexao-pike', reps: [15, 12, 9] }],
        meta: { txt: 'menos de 12 min', max: 720 }, ...oficial('https://www.crossfit.com/the-diane-workout') },
      rx: { rounds: 3, rest: 0, ex: [{ ex: 'Barbell_Deadlift', reps: [21, 15, 9], kg: [100, 70] }, { ex: 'Handstand_Push-Ups', reps: [21, 15, 9] }],
        meta: { txt: 'menos de 6 min', max: 360 }, ...oficial('https://www.crossfit.com/the-diane-workout') },
    },
  },
  {
    id: 'jackie', nome: 'Jackie', tipo: 'time', linha: 'Remo + Thruster + Barra fixa',
    sobre: 'Remo, thruster leve e um exercício de puxar, um bloco depois do outro.',
    v: {
      ini: { rounds: 1, rest: 0, ex: [{ ex: 'Rowing_Stationary', reps: 192, km: 0.8 }, { ex: 'extra-thruster-barra', reps: 30, kg: [12.5, 7.5] }, { ex: 'Inverted_Row_with_Straps', reps: 20 }],
        meta: { txt: 'menos de 12 min', max: 720 }, ...oficial('https://www.crossfit.com/the-jackie-workout') },
      rx: { rounds: 1, rest: 0, ex: [{ ex: 'Rowing_Stationary', reps: 240, km: 1 }, { ex: 'extra-thruster-barra', reps: 50, kg: [20, 15] }, { ex: 'Pullups', reps: 30 }],
        meta: { txt: 'menos de 9 min', max: 540 }, ...oficial('https://www.crossfit.com/the-jackie-workout') },
    },
  },
  {
    id: 'nancy', nome: 'Nancy', tipo: 'time', linha: '5 rodadas · Corrida + Agachamento overhead',
    sobre: 'Corrida e agachamento com a barra acima da cabeça.',
    v: {
      ini: { rounds: 5, rest: 0, ex: [{ ex: 'extra-corrida-rua', reps: 60, km: 0.2 }, { ex: 'Overhead_Squat', reps: 10, kg: [20, 15] }],
        meta: { txt: 'menos de 17 min', max: 1020 }, ...oficial('https://www.crossfit.com/the-nancy-workout') },
      rx: { rounds: 5, rest: 0, ex: [{ ex: 'extra-corrida-rua', reps: 120, km: 0.4 }, { ex: 'Overhead_Squat', reps: 15, kg: [42.5, 30] }],
        meta: { txt: 'menos de 15 min', max: 900 }, ...oficial('https://www.crossfit.com/the-nancy-workout') },
    },
  },
  {
    id: 'dt', nome: 'DT', tipo: 'time', linha: '5 rodadas · Terra + Hang power clean + Jerk',
    sobre: 'Três movimentos com a mesma barra, sem soltar o ritmo.',
    v: {
      ini: { rounds: 5, rest: 0, ex: [{ ex: 'Barbell_Deadlift', reps: 12, kg: [20, 15] }, { ex: 'extra-hang-power-clean', reps: 9, kg: [20, 15] }, { ex: 'Power_Jerk', reps: 6, kg: [20, 15] }],
        meta: { txt: '15 a 19 min', max: 1140 }, ...oficial('https://www.crossfit.com/heroes/dt-workout') },
      rx: { rounds: 5, rest: 0, ex: [{ ex: 'Barbell_Deadlift', reps: 12, kg: [70, 47.5] }, { ex: 'extra-hang-power-clean', reps: 9, kg: [70, 47.5] }, { ex: 'Power_Jerk', reps: 6, kg: [70, 47.5] }],
        meta: { txt: '6 a 9 min', max: 540 }, ...oficial('https://www.crossfit.com/heroes/dt-workout') },
    },
  },
  {
    id: 'murph', nome: 'Murph', tipo: 'time', linha: 'Corrida + Barra + Flexão + Agachamento + Corrida',
    sobre: 'Treino longo de resistência, entre duas corridas.',
    v: {
      ini: { rounds: 1, rest: 0, ex: [{ ex: 'extra-corrida-rua', reps: 240, km: 0.8 }, { ex: 'Inverted_Row_with_Straps', reps: 50 }, { ex: 'Incline_Push-Up', reps: 100 }, { ex: 'Bodyweight_Squat', reps: 150 }, { ex: 'extra-corrida-rua', reps: 240, km: 0.8 }],
        nota: 'Divida como quiser, por exemplo 10 × 5-10-15.',
        meta: { txt: '25 a 30 min', max: 1800 }, ...oficial('https://www.crossfit.com/benchmark/murph') },
      rx: { rounds: 1, rest: 0, ex: [{ ex: 'extra-corrida-rua', reps: 480, km: 1.6 }, { ex: 'Pullups', reps: 100 }, { ex: 'Pushups', reps: 200 }, { ex: 'Bodyweight_Squat', reps: 300 }, { ex: 'extra-corrida-rua', reps: 480, km: 1.6 }],
        nota: 'Divida como quiser. Se tiver colete, use 9 kg (masc.) ou 6 kg (fem.).',
        meta: { txt: '36 a 46 min', max: 2760 }, ...oficial('https://www.crossfit.com/benchmark/murph') },
    },
  },
  {
    id: 'filthy-fifty', nome: 'Filthy Fifty', tipo: 'time', linha: '10 exercícios · 50 de cada',
    sobre: 'Dez exercícios em sequência, um longo teste de ritmo.',
    v: {
      ini: { rounds: 1, rest: 0, ex: [
        { ex: 'Front_Box_Jump', reps: 30 }, { ex: 'extra-barra-fixa-com-salto', reps: 30 }, { ex: 'extra-swing-kettlebell-duas-maos', reps: 30, kg: [12, 8] },
        { ex: 'Bodyweight_Walking_Lunge', reps: 30 }, { ex: 'Hanging_Leg_Raise', reps: 30 }, { ex: 'Push_Press', reps: 30, kg: [15, 10] },
        { ex: 'Hyperextensions_Back_Extensions', reps: 30 }, { ex: 'extra-wall-ball', reps: 30, kg: [5, 4] }, { ex: 'extra-burpee', reps: 30 }, { ex: 'Rope_Jumping', reps: 30 }],
        nota: 'Caixa de 51 cm (masc.) ou 41 cm (fem.).',
        meta: null, ...oficial('https://www.crossfit.com/essentials/workout-demo-for-221211') },
      rx: { rounds: 1, rest: 0, ex: [
        { ex: 'Front_Box_Jump', reps: 50 }, { ex: 'extra-barra-fixa-com-salto', reps: 50 }, { ex: 'extra-swing-kettlebell-duas-maos', reps: 50, kg: [16, 12] },
        { ex: 'Bodyweight_Walking_Lunge', reps: 50 }, { ex: 'extra-joelhos-ao-cotovelo', reps: 50 }, { ex: 'Push_Press', reps: 50, kg: [20, 15] },
        { ex: 'Hyperextensions_Back_Extensions', reps: 50 }, { ex: 'extra-wall-ball', reps: 50, kg: [9, 6] }, { ex: 'extra-burpee', reps: 50 }, { ex: 'Rope_Jumping', reps: 50, dup: true }],
        nota: 'Caixa de 61 cm (masc.) ou 51 cm (fem.).',
        meta: null, ...oficial('https://www.crossfit.com/essentials/workout-demo-for-221211') },
    },
  },
  {
    id: 'angie', nome: 'Angie', tipo: 'time', linha: '100 de cada · Barra + Flexão + Abdominal + Agachamento',
    sobre: 'Muitas repetições de quatro exercícios com o peso do corpo.',
    v: {
      ini: { rounds: 2, rest: 0, ex: [{ ex: 'Inverted_Row_with_Straps', reps: 30 }, { ex: 'Incline_Push-Up', reps: 30 }, { ex: 'Sit-Up', reps: 30 }, { ex: 'Bodyweight_Squat', reps: 30 }],
        meta: null, ...terceiro(BOXROX) },
      rx: { rounds: 1, rest: 0, ex: [{ ex: 'Pullups', reps: 100 }, { ex: 'Pushups', reps: 100 }, { ex: 'Sit-Up', reps: 100 }, { ex: 'Bodyweight_Squat', reps: 100 }],
        meta: null, ...oficial('https://www.crossfit.com/benchmark/angie') },
    },
  },
  {
    id: 'barbara', nome: 'Barbara', tipo: 'time', linha: '5 rodadas · Barra + Flexão + Abdominal + Agachamento',
    sobre: 'Cinco rodadas fortes com 3 min de descanso entre elas.',
    v: {
      ini: { rounds: 5, rest: 180, ex: [{ ex: 'Inverted_Row_with_Straps', reps: 10 }, { ex: 'Incline_Push-Up', reps: 15 }, { ex: 'Sit-Up', reps: 20 }, { ex: 'Bodyweight_Squat', reps: 25 }],
        meta: null, ...terceiro(BOXROX) },
      rx: { rounds: 5, rest: 180, ex: [{ ex: 'Pullups', reps: 20 }, { ex: 'Pushups', reps: 30 }, { ex: 'Sit-Up', reps: 40 }, { ex: 'Bodyweight_Squat', reps: 50 }],
        meta: null, ...oficial('https://www.crossfit.com/benchmark/barbara') },
    },
  },
  {
    id: 'chelsea', nome: 'Chelsea', tipo: 'emom', linha: 'Barra fixa + Flexão + Agachamento',
    sobre: 'A cada minuto, a mesma série; o resto do minuto é descanso.',
    v: {
      ini: { rounds: 20, interval: 60, style: 'all', ex: [{ ex: 'extra-barra-fixa-com-salto', reps: 3 }, { ex: 'Incline_Push-Up', reps: 6 }, { ex: 'Bodyweight_Squat', reps: 9 }],
        meta: null, ...terceiro(BOXROX) },
      rx: { rounds: 30, interval: 60, style: 'all', ex: [{ ex: 'Pullups', reps: 5 }, { ex: 'Pushups', reps: 10 }, { ex: 'Bodyweight_Squat', reps: 15 }],
        meta: null, ...oficial('https://www.crossfit.com/benchmark/chelsea') },
    },
  },
];

const POR_ID = new Map(CLASSICOS.map((c) => [c.id, c]));

/** O Wod clássico do id, ou null. */
export const acha = (id) => POR_ID.get(id) || null;

/** A versão ('ini' ou 'rx') do Wod, ou null. */
export const versao = (id, nivel) => (Object.hasOwn(NIVEIS, nivel) && acha(id)?.v[nivel]) || null;

/** 'fran.rx' */
export const chave = (id, nivel) => `${id}.${nivel}`;

/** { id, nivel } de 'fran.rx', só para Wod e nível que existem. */
export const deChave = (txt) => {
  if (typeof txt !== 'string') return null;
  const p = txt.split('.');
  return p.length === 2 && versao(p[0], p[1]) ? { id: p[0], nivel: p[1] } : null;
};

/** 'Fran · Rx' */
export const nome = (id, nivel) => `${acha(id)?.nome || id} · ${NIVEIS[nivel] || nivel}`;

const rodadas = (c, v) => (c.tipo === 'amrap' ? 1 : v.rounds);
const repsDe = (x, n) => (Array.isArray(x.reps) ? x.reps.slice(0, n) : [x.reps]);
const kgDe = (x, sexo) => (x.kg ? x.kg[sexo === 'F' ? 1 : 0] : '');

const wodDe = (c, v) => {
  if (c.tipo === 'amrap') return { rounds: 1, rest: 0, kind: 'amrap', duration: v.duration };
  if (c.tipo === 'emom') return { rounds: v.rounds, rest: 0, kind: 'emom', interval: v.interval, style: v.style };
  return { rounds: v.rounds, rest: v.rest };
};

/** Rotina Wod do app pronta para salvar (objetos novos a cada chamada: o editor muda o plano no lugar). */
export function rotinaDe(id, nivel, sexo) {
  const c = acha(id); const v = versao(id, nivel);
  if (!c || !v) return null;
  const n = rodadas(c, v);
  const items = v.ex.map((x) => {
    const w = kgDe(x, sexo);
    const plan = repsDe(x, n).map((r) => ({ w, r, ...(x.km ? { km: x.km } : {}), ...(x.dup ? { dup: true } : {}) }));
    return { ex: x.ex, sets: n, min: plan[0].r, max: plan[0].r, plan };
  });
  return { name: nome(id, nivel), wod: wodDe(c, v), classico: { id, nivel }, items };
}

/** 'Meta Rx: menos de 5 min', ou '' sem meta. */
export const metaTxt = (id, nivel) => {
  const m = versao(id, nivel)?.meta;
  return m ? `Meta ${NIVEIS[nivel]}: ${m.txt}` : '';
};

/** O resultado `sc` (formato de PL.scoreOf) está dentro da meta da versão? Sem meta, false. */
export const bate = (id, nivel, sc) => {
  const m = versao(id, nivel)?.meta; const c = acha(id);
  if (!m || !sc || sc.k !== c.tipo) return false;
  if (sc.k === 'time') return typeof sc.total === 'number' && sc.total <= m.max;
  if (sc.k === 'amrap') return (sc.rounds || 0) >= m.min;
  return (sc.ok || 0) >= m.min;
};

const num = (n) => String(n).replace('.', ',');

/** Linhas da tela: [{ ex, nome, reps: '21-15-9', carga: '42,5 kg' | '', km: '0,4 km' | '' }]. */
export function linhas(id, nivel, sexo) {
  const c = acha(id); const v = versao(id, nivel);
  if (!c || !v) return [];
  const n = rodadas(c, v);
  return v.ex.map((x) => {
    const w = kgDe(x, sexo);
    return { ex: x.ex, nome: BY_ID[x.ex]?.nome || x.ex, reps: repsDe(x, n).join('-'), carga: w === '' ? '' : `${num(w)} kg`, km: x.km ? `${num(x.km)} km` : '' };
  });
}
