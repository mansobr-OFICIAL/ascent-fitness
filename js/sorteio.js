// Wod sorteado: o gerador do Sortear e do Wod do dia (funções puras, sem DOM; importa o catálogo de exercícios,
// os nomes dos níveis dos clássicos e a "última vez" para a carga).
// O "base" é o que se sorteia a partir de uma semente: formato, duração, nome e os exercícios do Rx (um por grupo,
// na ordem de GRUPOS). As versões (Scale = 'ini', Rx = 'rx') saem do mesmo base: o Scale troca o exercício pela
// versão fácil (FACIL) quando existe e tem reps cerca de 30% menores; as reps não são sorteadas, vêm da tabela (quanto).
// Mudou qualquer regra do sorteio (pool, grupos, tabela, nomes, ordem dos sorteios), GERADOR sobe
// (o Wod do dia de cada dia antigo é o do gerador que o gerou).
import { BY_ID } from './data.js';
import { NIVEIS } from './classicos.js';
import { lastMap } from './ultimavez.js';

export const GERADOR = 1;
export const GRUPOS = ['folego', 'levantar', 'pernas', 'puxar', 'empurrar', 'abdomen'];

// Classe: A difícil, B médio, C fácil, corda, prancha (segundos), dist (distância).
// A barra fixa fica sempre disponível (André, 04/12/2026): o catálogo não a tem como equipamento (são de peso do corpo)
// e quem não tem barra troca o exercício antes de iniciar.
export const POOL = {
  Rope_Jumping: { g: 'folego', c: 'corda', curto: 'Corda' },
  'extra-burpee': { g: 'folego', c: 'B', curto: 'Burpee' },
  'extra-corrida-rua': { g: 'folego', c: 'dist', curto: 'Corrida' },
  Rowing_Stationary: { g: 'folego', c: 'dist', curto: 'Remo' },
  Bicycling_Stationary: { g: 'folego', c: 'dist', curto: 'Bike' },
  Barbell_Deadlift: { g: 'levantar', c: 'A', curto: 'Terra' },
  'extra-swing-kettlebell-duas-maos': { g: 'levantar', c: 'B', curto: 'Swing' },
  Power_Clean: { g: 'levantar', c: 'A', curto: 'Clean' },
  'extra-hang-power-clean': { g: 'levantar', c: 'A', curto: 'Hang power clean' },
  'extra-snatch-halter': { g: 'levantar', c: 'B', curto: 'Snatch' },
  Bodyweight_Squat: { g: 'pernas', c: 'C', curto: 'Agachamento' },
  Bodyweight_Walking_Lunge: { g: 'pernas', c: 'C', curto: 'Afundo' },
  'extra-thruster-barra': { g: 'pernas', c: 'A', curto: 'Thruster' },
  'extra-thruster-halteres': { g: 'pernas', c: 'B', curto: 'Thruster' },
  'extra-wall-ball': { g: 'pernas', c: 'B', curto: 'Wall ball' },
  Front_Box_Jump: { g: 'pernas', c: 'B', curto: 'Salto na caixa' },
  Overhead_Squat: { g: 'pernas', c: 'A', curto: 'Agachamento overhead' },
  Pullups: { g: 'puxar', c: 'A', curto: 'Barra' },
  Inverted_Row: { g: 'puxar', c: 'C', curto: 'Remada invertida' },
  'extra-barra-fixa-com-salto': { g: 'puxar', c: 'B', curto: 'Barra com salto' },
  'Bent_Over_Two-Dumbbell_Row': { g: 'puxar', c: 'B', curto: 'Remada' },
  Pushups: { g: 'empurrar', c: 'B', curto: 'Flexão' },
  'Incline_Push-Up': { g: 'empurrar', c: 'C', curto: 'Flexão inclinada' },
  'extra-flexao-pike': { g: 'empurrar', c: 'B', curto: 'Flexão pike' },
  Dumbbell_Shoulder_Press: { g: 'empurrar', c: 'B', curto: 'Desenvolvimento' },
  Push_Press: { g: 'empurrar', c: 'A', curto: 'Push press' },
  'Handstand_Push-Ups': { g: 'empurrar', c: 'A', curto: 'Parada de mão' },
  'Sit-Up': { g: 'abdomen', c: 'C', curto: 'Abdominal' },
  'extra-pes-na-barra': { g: 'abdomen', c: 'A', curto: 'Pés na barra' },
  'extra-joelhos-ao-cotovelo': { g: 'abdomen', c: 'B', curto: 'Joelhos ao cotovelo' },
  Plank: { g: 'abdomen', c: 'prancha', curto: 'Prancha' },
};

// Só alternativas do Wod do dia (nunca sorteadas): sem equipamento, menos a puxada na polia (no lugar da barra fixa e da remada).
export const EXTRA = { Freehand_Jump_Squat: { c: 'B', curto: 'Agachamento com salto' }, Star_Jump: { c: 'C', curto: 'Salto estrela' },
  'Wide-Grip_Lat_Pulldown': { c: 'B', curto: 'Puxada na polia' }, 'Jackknife_Sit-Up': { c: 'B', curto: 'Canivete' } };
export const classe = (id) => POOL[id]?.c ?? EXTRA[id]?.c;

// O Wod do dia usa só estes (equipamento comum); os que pedem equipamento ou barra fixa têm uma alternativa (SUBST).
export const DIA = ['Rope_Jumping', 'extra-burpee', 'extra-corrida-rua', 'extra-swing-kettlebell-duas-maos', 'extra-snatch-halter', 'Bodyweight_Squat', 'Bodyweight_Walking_Lunge',
  'extra-thruster-halteres', 'Pullups', 'Inverted_Row', 'extra-barra-fixa-com-salto', 'Bent_Over_Two-Dumbbell_Row', 'Pushups', 'Incline_Push-Up',
  'extra-flexao-pike', 'Dumbbell_Shoulder_Press', 'Handstand_Push-Ups', 'Sit-Up', 'extra-pes-na-barra', 'extra-joelhos-ao-cotovelo', 'Plank'];
// A "Alternativa" de cada linha do Wod do dia (André, 04/12/2026): nunca pede barra fixa e é sem equipamento, menos a puxada
// na polia (no lugar da barra e da remada); o pés na barra vira abdominal canivete. Um substituto nunca repete exercício
// do Wod: se já está nele (como linha ou como substituto de uma linha anterior), a linha fica sem substituto (substitutos).
export const SUBST = {
  Rope_Jumping: 'Star_Jump', 'extra-swing-kettlebell-duas-maos': 'Freehand_Jump_Squat', 'extra-thruster-halteres': 'Bodyweight_Walking_Lunge',
  Pullups: 'Wide-Grip_Lat_Pulldown', Inverted_Row: 'Wide-Grip_Lat_Pulldown', 'extra-barra-fixa-com-salto': 'Wide-Grip_Lat_Pulldown',
  'Bent_Over_Two-Dumbbell_Row': 'Wide-Grip_Lat_Pulldown', Dumbbell_Shoulder_Press: 'extra-flexao-pike', 'extra-pes-na-barra': 'Jackknife_Sit-Up',
  'extra-joelhos-ao-cotovelo': 'Sit-Up', 'extra-snatch-halter': 'Freehand_Jump_Squat',
};

// Versão fácil do Scale (mesmo grupo, sem equipamento no catálogo).
export const FACIL = { Pullups: 'Inverted_Row', Pushups: 'Incline_Push-Up', 'extra-pes-na-barra': 'extra-joelhos-ao-cotovelo', 'Handstand_Push-Ups': 'extra-flexao-pike',
  Overhead_Squat: 'Bodyweight_Squat' };

// Segundos por km (o campo de reps de um exercício de distância guarda segundos), como nos clássicos.
export const SEG_KM = { 'extra-corrida-rua': 300, Rowing_Stationary: 240, Bicycling_Stationary: 150 };
// Distância em km: [a menor, a maior]. A maior só no Por tempo Médio e Longo do Rx. A bike vai ao dobro
// (200 a 400 m de bike passam em menos de um minuto).
const KM = { 'extra-corrida-rua': [0.2, 0.4], Rowing_Stationary: [0.2, 0.4], Bicycling_Stationary: [0.4, 0.8] };

export const FORMATOS = { qualquer: 'Qualquer', time: 'Por tempo', amrap: 'AMRAP', emom: 'EMOM' };
export const DURACOES = { curto: 'Curto', medio: 'Médio', longo: 'Longo' };

/** Semente de um texto, 32 bits sem sinal: FNV-1a (copiado de js/placar.js, não importado) seguido do finalizador
 *  do murmur3, para que sementes vizinhas (textos que só diferem no fim) se espalhem. */
export function semente(txt) {
  let h = 2166136261;
  for (let i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}

/** Gerador Park-Miller (o de js/challenges.js, sem o /1000): números em (0, 1). */
export function rng(seed) {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** O exercício cabe no equipamento marcado? null = sem filtro; peso do corpo e equipamento vazio sempre entram. */
export const disponivel = (id, equip) => equip == null || BY_ID[id].equip.every((q) => q === 'peso-corporal' || equip.includes(q));

// Reps do Rx por formato e classe (Por tempo por rodada e por duração; AMRAP por rodada; EMOM por intervalo).
const RX = {
  time: {
    curto: { A: [21, 15, 9], B: [21, 15, 9], C: [21, 15, 9], corda: [60, 45, 30], prancha: [45, 30, 15] },
    medio: { A: 12, B: 15, C: 21, corda: 50, prancha: 45 },
    longo: { A: 10, B: 12, C: 15, corda: 50, prancha: 45 },
  },
  amrap: { A: 5, B: 10, C: 15, corda: 30, prancha: 30 },
  emom: { A: 3, B: 5, C: 8, corda: 20, prancha: 15 },
};
const INI = { amrap: { A: 3, B: 6, C: 9, corda: 20, prancha: 20 }, emom: { A: 2, B: 3, C: 5, corda: 15, prancha: 10 } };
/* Scale do Por tempo: Rx x 0,7 com conta inteira (15 * 0.7 em ponto flutuante arredondaria para 10). */
const menos = (c) => (x) => (c === 'prancha' ? Math.max(5, Math.round((x * 7) / 50) * 5) : Math.max(1, Math.round((x * 7) / 10)));

/** Reps (ou segundos) de um exercício na tabela; distância também devolve km. */
export function quanto(formato, duracao, nivel, id) {
  const c = classe(id);
  if (c === 'dist') {
    const km = KM[id][formato === 'time' && duracao !== 'curto' && nivel === 'rx' ? 1 : 0];
    return { r: Math.round(km * SEG_KM[id]), km };
  }
  if (formato !== 'time') return { r: (nivel === 'ini' ? INI : RX)[formato][c] };
  const r = RX.time[duracao][c];
  if (nivel !== 'ini') return { r: Array.isArray(r) ? [...r] : r }; /* cópia: a linha nunca divide a lista da tabela */
  return { r: Array.isArray(r) ? r.map(menos(c)) : menos(c)(r) };
}

// Nomes: lugar da montanha (com gênero) + complemento (invariável ou [masculino, feminino]).
export const LUGARES = [['Aresta', 'f'], ['Crista', 'f'], ['Paredão', 'm'], ['Fenda', 'f'], ['Face', 'f'], ['Pico', 'm'], ['Desfiladeiro', 'm'],
  ['Espigão', 'm'], ['Rampa', 'f'], ['Chaminé', 'f'], ['Garganta', 'f'], ['Platô', 'm'], ['Encosta', 'f'], ['Cornija', 'f'], ['Agulha', 'f'],
  ['Vertente', 'f'], ['Penhasco', 'm'], ['Rochedo', 'm'], ['Contraforte', 'm'], ['Maciço', 'm']];
export const COMPLEMENTOS = ['Norte', 'Sul', 'Leste', 'Oeste', ['Alto', 'Alta'], ['Escondido', 'Escondida'], ['Gelado', 'Gelada'], ['Perdido', 'Perdida'],
  'do Vento', 'da Neblina', 'do Gelo', 'da Aurora', 'do Trovão', 'da Lua', 'do Sol', 'das Nuvens', 'do Falcão', 'do Granito', 'da Tempestade', 'do Condor'];

export function nomeDe(i, j) {
  const [lugar, gen] = LUGARES[i]; const c = COMPLEMENTOS[j];
  return `${lugar} ${Array.isArray(c) ? c[gen === 'm' ? 0 : 1] : c}`;
}

/** Os exercícios que podem sair: o pool do Wod do dia ou o do equipamento; EMOM sem distância. */
const poolDe = (fmt, equip, dia) =>
  Object.keys(POOL).filter((id) => (dia ? DIA.includes(id) : disponivel(id, equip)) && !(fmt === 'emom' && POOL[id].c === 'dist'));

/** Sorteia o Wod (a ordem dos sorteios é o gerador 1). dia = só o pool do Wod do dia. */
export function base({ seed, formato = 'qualquer', duracao = 'medio', equip = null, dia = false }) {
  const rnd = rng(semente(String(seed)));
  const pick = (l) => l[Math.floor(rnd() * l.length)];
  const fmt = formato === 'qualquer' ? pick(['time', 'amrap', 'emom']) : formato;
  const pool = poolDe(fmt, equip, dia);
  const gs = GRUPOS.filter((g) => pool.some((id) => POOL[id].g === g));
  const n = Math.min(duracao === 'curto' ? 2 : 3, gs.length);
  const escolhidos = [pick(['folego', 'pernas'].filter((g) => gs.includes(g)))];
  let resto = gs.filter((g) => !escolhidos.includes(g));
  while (escolhidos.length < n) { const g = pick(resto); escolhidos.push(g); resto = resto.filter((x) => x !== g); }
  const ex = GRUPOS.filter((g) => escolhidos.includes(g)).map((g) => pick(pool.filter((id) => POOL[id].g === g)));
  const nome = nomeDe(Math.floor(rnd() * LUGARES.length), Math.floor(rnd() * COMPLEMENTOS.length));
  return { seed, formato: fmt, duracao, nome, ex, dia };
}

const RODADAS = { time: { curto: 3, medio: 5, longo: 8 }, emom: { curto: 10, medio: 20, longo: 30 } };
const DURACAO_AMRAP = { curto: 600, medio: 1200, longo: 1800 };

/** A versão Scale ('ini') ou Rx ('rx') de um base. As reps seguem a classe do exercício do Rx (base). */
export function versao(b, nivel) {
  const { nome, formato, duracao } = b;
  const w = { nome, formato, duracao, nivel, rounds: formato === 'amrap' ? 1 : RODADAS[formato][duracao] };
  if (formato === 'amrap') w.duration = DURACAO_AMRAP[duracao];
  if (formato === 'emom') w.interval = 60;
  w.linhas = b.ex.map((id) => ({ ex: nivel === 'ini' ? FACIL[id] || id : id, base: id, g: POOL[id].g, ...quanto(formato, duracao, nivel, id) }));
  return w;
}

export const gerar = (o) => versao(base(o), o.nivel ?? 'ini');

/* ---------- Wod do dia ---------- */

const doisDig = (n) => String(n).padStart(2, '0');
/** 'AAAA-MM-DD' do dia no relógio do aparelho (muda à meia-noite local). Só aceita um número (ms) ou um Date válido:
 *  um texto (por exemplo uma data ISO, que o Date leria em UTC) lança TypeError. */
export const diaDe = (t = Date.now()) => {
  const d = typeof t === 'number' || t instanceof Date ? new Date(t) : null;
  if (!d || Number.isNaN(d.getTime())) throw new TypeError(`diaDe: use um número (ms) ou um Date válido, não ${JSON.stringify(t)}`);
  return `${d.getFullYear()}-${doisDig(d.getMonth() + 1)}-${doisDig(d.getDate())}`;
};

/** O Wod do dia: o mesmo para todos na mesma data, só com o pool do dia, Curto, Médio ou Longo. Este código só sabe montar o
 *  gerador 1; um gerador 2 é de uma versão futura do app, que terá as regras dele. */
export function doDia(dia, gerador = GERADOR) {
  const duracao = ['curto', 'medio', 'longo'][semente(`wod-do-dia-duracao|${dia}|g${gerador}`) % 3];
  return base({ seed: `wod-do-dia|${dia}|g${gerador}`, formato: 'qualquer', duracao, equip: null, dia: true });
}

/** Cópia da linha (a lista de reps não é dividida com a versão de origem). */
const copia = (l) => ({ ...l, ...(Array.isArray(l.r) ? { r: [...l.r] } : {}) });

/** O substituto oferecido em cada linha da versão, ou null: sem substituto, ou o substituto já está no Wod
 *  (é o exercício de uma linha ou o substituto de uma linha anterior). */
export function substitutos(w) {
  const usados = new Set(w.linhas.map((l) => l.ex));
  return w.linhas.map((l) => {
    const id = SUBST[l.ex];
    if (!id || usados.has(id)) return null;
    usados.add(id);
    return id;
  });
}

/** Versão nova com as linhas `subs` trocadas pelo substituto oferecido (reps da classe dele); base e grupo ficam.
 *  Linha sem substituto oferecido fica como está. */
export function substituir(w, subs) {
  const s = new Set(subs); const of = substitutos(w);
  return { ...w, linhas: w.linhas.map((l, i) => {
    const id = of[i];
    return s.has(i) && id ? { ex: id, base: l.base, g: l.g, ...quanto(w.formato, w.duracao, w.nivel, id) } : copia(l);
  }) };
}

/** As linhas da versão com a Alternativa feita: o índice de cada linha cujo substituto oferecido está entre os exercícios `exs`
 *  de um treino (o substituto nunca está no Wod nem se repete, então basta achá-lo; a ordem dos exercícios não importa). */
export function subsFeitos(w, exs) {
  const feitos = new Set(exs);
  return substitutos(w).flatMap((id, i) => (id && feitos.has(id) ? [i] : []));
}

/** Troca o exercício i do base por outro do mesmo grupo (mesmo pool do base, fora dos que já estão e com versão diferente
 *  no nível); null sem candidato. O resto do base não muda. */
export function trocar(b, i, seed, equip, nivel) {
  const atual = b.ex[i]; const noNivel = (id) => (nivel === 'ini' ? FACIL[id] || id : id);
  const cands = poolDe(b.formato, equip, !!b.dia).filter((id) => POOL[id].g === POOL[atual].g && !b.ex.includes(id) && noNivel(id) !== noNivel(atual));
  if (!cands.length) return null;
  const rnd = rng(semente(`trocar|${seed}`));
  const ex = [...b.ex]; ex[i] = cands[Math.floor(rnd() * cands.length)];
  return { ...b, ex };
}

/** Exercício de tempo ou distância: sem carga. */
const semCarga = (id) => !!(BY_ID[id]?.time || BY_ID[id]?.km);
const kgDe = (id, cargas) => (semCarga(id) ? '' : cargas[id] || '');

/** Rotina Wod do app pronta para salvar (objetos novos a cada chamada: o editor muda o plano no lugar). `sorteado: true` (opcional):
 *  o cartão da rotina mostra a distância oficial ("0,4 km") como no clássico; não entra na chave do placar. */
export function rotinaDe(w, cargas = {}) {
  const wod = w.formato === 'amrap' ? { rounds: 1, rest: 0, kind: 'amrap', duration: w.duration }
    : w.formato === 'emom' ? { rounds: w.rounds, rest: 0, kind: 'emom', interval: 60, style: 'all' } : { rounds: w.rounds, rest: 0 };
  const sets = w.formato === 'amrap' ? 1 : w.rounds;
  const items = w.linhas.map((l) => {
    const kg = kgDe(l.ex, cargas);
    /* 21-15-9: uma entrada por rodada; a distância (número só) e os outros formatos: uma entrada */
    const plan = [].concat(l.r).map((r) => ({ w: kg, r, ...(l.km ? { km: l.km } : {}) }));
    return { ex: l.ex, sets, min: plan[0].r, max: plan[0].r, plan };
  });
  return { name: `${w.nome} · ${NIVEIS[w.nivel]}`, wod, items, sorteado: true };
}

/** A rotina do Wod do dia no nível, com as cargas e os substitutos escolhidos, e o carimbo (dia, gerador, nível).
 *  Nível desconhecido vira Scale ('ini'); gerador que não é inteiro de 1 a 99 vira o GERADOR. */
export function rotinaDoDia(dia, nivel, { cargas = {}, subs = [] } = {}, gerador = GERADOR) {
  const n = nivel === 'rx' ? 'rx' : 'ini'; const g = Number.isInteger(gerador) && gerador >= 1 && gerador <= 99 ? gerador : GERADOR;
  return { ...rotinaDe(substituir(versao(doDia(dia, g), n), subs), cargas), wodDia: { dia, gerador: g, nivel: n } };
}

/** O carimbo do Wod do dia, conferido: { dia, gerador, nivel } ou null. */
export function carimbo(o) {
  const m = typeof o?.dia === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(o.dia) : null;
  if (!m) return null;
  const [a, mes, d] = [+m[1], +m[2], +m[3]]; const dt = new Date(a, mes - 1, d);
  if (dt.getFullYear() !== a || dt.getMonth() !== mes - 1 || dt.getDate() !== d) return null;
  if (!Number.isInteger(o.gerador) || o.gerador < 1 || o.gerador > 99 || (o.nivel !== 'ini' && o.nivel !== 'rx')) return null;
  return { dia: o.dia, gerador: o.gerador, nivel: o.nivel };
}

/* ---------- textos das telas ---------- */

/** 'Por tempo · 21-15-9', 'Por tempo · 5 rodadas', 'AMRAP · 20 min' ou 'EMOM · 20 min'. */
export function formatoTxt(b) {
  if (b.formato === 'amrap') return `AMRAP · ${DURACAO_AMRAP[b.duracao] / 60} min`;
  if (b.formato === 'emom') return `EMOM · ${RODADAS.emom[b.duracao]} min`;
  return `Por tempo · ${b.duracao === 'curto' ? '21-15-9' : `${RODADAS.time[b.duracao]} rodadas`}`;
}

/** 'Por tempo · 5 rodadas · Corrida, Swing, Barra' (nomes curtos do Rx). */
export const linhaTxt = (b) => `${formatoTxt(b)} · ${b.ex.map((id) => POOL[id].curto).join(', ')}`;

const num = (n) => String(n).replace('.', ',');

/** Linhas da tela: [{ ex, nome, txt: '0,4 km' | '45 s' | '50 saltos' | '21-15-9 reps · 20 kg', g }]. */
export function linhas(w, cargas = {}) {
  return w.linhas.map((l) => {
    const r = [].concat(l.r).join('-'); const c = classe(l.ex); const kg = kgDe(l.ex, cargas);
    const txt = l.km ? `${num(l.km)} km` : c === 'prancha' ? `${r} s` : c === 'corda' ? `${r} saltos` : `${r} reps`;
    return { ex: l.ex, nome: BY_ID[l.ex]?.nome || l.ex, txt: kg === '' ? txt : `${txt} · ${num(kg)} kg`, g: l.g };
  });
}

/** Carga da última vez: { [ex]: kg } com a maior carga das séries da sessão mais recente do exercício, só quando > 0. */
export function cargas(sessions) {
  const out = {};
  for (const [ex, { sets }] of lastMap(sessions)) { const kg = Math.max(...sets.map((s) => +s.w || 0)); if (kg > 0) out[ex] = kg; }
  return out;
}
