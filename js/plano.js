// Motor da rotina sugerida (pedido do André, 23/11/2026; desenho em docs/rotina-sugerida.md). Funções puras, sem tela.
// A partir das respostas do cadastro (objetivo, experiência, conhecimento dos exercícios, dias, tempo, lugar, limitações e
// prazo) monta a semana: o que fazer em cada dia, em que ordem, com quantas séries, e por quê.
//
// Regras, em resumo:
//   - nível: iniciante, intermediário ou avançado, pela experiência e pelo conhecimento dos exercícios;
//   - dias de força: até 3 para iniciante, 5 para intermediário e 6 para avançado; o resto dos dias marcados vira cardio ou descanso;
//   - cada treino tem três blocos: base (exercícios grandes), complementos (músculos pequenos, 2 séries, em dupla) e, com
//     limitação marcada, fortalecimento com o peso do corpo;
//   - a quantidade de exercícios sai do tempo; se o treino não couber, encurta descansos e séries antes de tirar exercício;
//   - cada músculo grande aparece em pelo menos dois treinos da semana (ACSM, 2026: "todos os grandes grupos pelo menos duas
//     vezes por semana"; conferido pelo comunicado do ACSM, não pelo artigo);
//   - séries e repetições: iniciante 3 de 10 a 12 (ACSM, 2009: 8 a 12 para quem começa); os outros níveis usam o GOAL_PLAN do app.
// Os exercícios vêm de uma tabela curada com ids do catálogo do app (CATALOGO), da opção mais simples para a mais técnica.
// A carga de começo do iniciante é uma estimativa prudente a partir do peso corporal (sem estudo que dê o número): quem
// acerta é o teste "leve, certo ou pesado" na primeira série.
import { GOAL_PLAN } from './engine.js';
import { MUSCLES } from './data.js';
import { pesosDe } from './auxiliares.js';
import { eqDe, umLado } from './similar.js';

export const EQUIPS = ['maq', 'polia', 'halter', 'barra', 'corpo', 'leve'];
export const PRINCIPAIS = ['peito', 'costas', 'ombros', 'biceps', 'triceps', 'quadriceps', 'posterior', 'gluteos', 'panturrilha', 'abdomen'];
const LIMITES = ['ombro', 'joelho', 'coluna']; // a marca do exercício é a primeira letra: o, j, c
const MINUTOS = [30, 45, 60, 75]; const SEMANAS = [4, 8, 12, 16]; const LUGARES = ['gym', 'predio', 'casa', 'corpo'];
const perto = (lista, v, padrao) => (Number.isFinite(+v) ? lista.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a)) : padrao);

/** Respostas do cadastro com valores seguros (o que vier inválido vira o padrão). */
export function normalizar(r = {}) {
  const num = (v, lo, hi, padrao) => (Number.isFinite(+v) && v !== null && v !== '' && +v >= lo && +v <= hi ? +v : padrao);
  const wd = [...new Set((Array.isArray(r.wd) ? r.wd : []).map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b).slice(0, 6);
  return {
    sex: r.sex === 'F' ? 'F' : 'M', age: num(r.age, 10, 100, 30), weight: num(r.weight, 30, 250, 75),
    goal: GOAL_PLAN[r.goal] ? r.goal : 'hipertrofia',
    exp: Math.max(0, Math.min(3, Math.round(+r.exp) || 0)), know: Math.max(0, Math.min(2, Math.round(+r.know) || 0)),
    wd: wd.length >= 2 ? wd : [0, 3], min: perto(MINUTOS, r.min, 45), place: LUGARES.includes(r.place) ? r.place : 'gym',
    limits: LIMITES.filter((l) => (r.limits || []).includes(l)), weeks: perto(SEMANAS, r.weeks, 12),
  };
}

/** 0 iniciante, 1 intermediário, 2 avançado. exp: 0 nunca treinou, 1 parou, 2 menos de 1 ano, 3 mais de 1 ano. know: 0 não conhece, 1 básicos, 2 conhece bem. */
export const nivel = (r) => (r.exp <= 1 ? 0 : r.exp === 2 ? (r.know === 0 ? 0 : 1) : (r.know === 0 ? 1 : 2));

/* ---------- catálogo do plano: ids do catálogo do app, da opção mais simples para a mais técnica ----------
   O(id, equipamento, fração do peso corporal para a série de teste, composto?, marcas)
   marcas: t = barra livre, exige técnica; o, j, c = pesa no ombro, no joelho, na coluna */
const O = (id, eq, f = 0, comp = 0, fl = '') => ({ id, eq, f, comp: !!comp, fl });
const GYM = {
  peito: [O('Machine_Bench_Press', 'maq', 0.25, 1), O('Dumbbell_Bench_Press', 'halter', 0.10, 1), O('Barbell_Bench_Press_-_Medium_Grip', 'barra', 0.35, 1, 'to')],
  costasV: [O('Wide-Grip_Lat_Pulldown', 'polia', 0.30, 1), O('Close-Grip_Front_Lat_Pulldown', 'polia', 0.30, 1)],
  costasH: [O('Seated_Cable_Rows', 'polia', 0.30, 1), O('Leverage_Iso_Row', 'maq', 0.30, 1), O('Bent_Over_Barbell_Row', 'barra', 0.30, 1, 'tc')],
  quad: [O('Leg_Press', 'maq', 0.60, 1), O('Leg_Extensions', 'maq', 0.20, 0, 'j'), O('Hack_Squat', 'maq', 0.40, 1, 'j'), O('Barbell_Squat', 'barra', 0.40, 1, 'tjc')],
  post: [O('Lying_Leg_Curls', 'maq', 0.15), O('Seated_Leg_Curl', 'maq', 0.15), O('Romanian_Deadlift', 'barra', 0.40, 1, 'tc')],
  gluteo: [O('Butt_Lift_Bridge', 'corpo', 0, 1), O('Thigh_Abductor', 'maq', 0.20), O('Barbell_Hip_Thrust', 'barra', 0.40, 1, 't')],
  ombro: [O('Machine_Shoulder_Military_Press', 'maq', 0.12, 1, 'o'), O('Dumbbell_Shoulder_Press', 'halter', 0.07, 1, 'o')],
  lateral: [O('Side_Lateral_Raise', 'halter', 0.03), O('Cable_Seated_Lateral_Raise', 'polia', 0.04)],
  biceps: [O('Dumbbell_Bicep_Curl', 'halter', 0.06), O('Machine_Preacher_Curls', 'maq', 0.12), O('Barbell_Curl', 'barra', 0.15)],
  triceps: [O('Triceps_Pushdown', 'polia', 0.12), O('Triceps_Pushdown_-_Rope_Attachment', 'polia', 0.12)],
  abd: [O('Plank', 'corpo'), O('Cable_Crunch', 'polia', 0.15), O('Crunches', 'corpo')],
  pant: [O('Standing_Calf_Raises', 'maq', 0.30), O('Calf_Press_On_The_Leg_Press_Machine', 'maq', 0.40), O('Seated_Calf_Raise', 'maq', 0.20)],
};
export const CATALOGO = {
  gym: GYM,
  predio: Object.fromEntries(Object.entries(GYM).map(([k, v]) => [k, v.filter((x) => x.eq !== 'barra')])),
  casa: {
    peito: [O('Incline_Push-Up', 'corpo', 0, 1), O('Dumbbell_Floor_Press', 'halter', 0.10, 1), O('Pushups', 'corpo', 0, 1)],
    costasV: [O('Bent-Arm_Dumbbell_Pullover', 'halter', 0.08)], costasH: [O('One-Arm_Dumbbell_Row', 'halter', 0.12, 1), O('Bent_Over_Two-Dumbbell_Row', 'halter', 0.10, 1, 'c')],
    quad: [O('Sit_Squats', 'corpo', 0, 1), O('Dumbbell_Squat', 'halter', 0.10, 1, 'j'), O('Dumbbell_Lunges', 'halter', 0.06, 1, 'j')],
    post: [O('Butt_Lift_Bridge', 'corpo', 0, 1), O('Stiff-Legged_Dumbbell_Deadlift', 'halter', 0.12, 1, 'c')], gluteo: [O('Single_Leg_Glute_Bridge', 'corpo', 0, 1)],
    ombro: [O('Dumbbell_Shoulder_Press', 'halter', 0.07, 1, 'o')], lateral: [O('Side_Lateral_Raise', 'halter', 0.03)],
    biceps: [O('Dumbbell_Bicep_Curl', 'halter', 0.06), O('Hammer_Curls', 'halter', 0.06)], triceps: [O('Incline_Push-Up_Close-Grip', 'corpo'), O('Bench_Dips', 'corpo', 0, 0, 'o')],
    abd: [O('Plank', 'corpo'), O('Crunches', 'corpo'), O('Dead_Bug', 'corpo')], pant: [O('Standing_Dumbbell_Calf_Raise', 'halter', 0.10)],
  },
  corpo: { // sem equipamento: o catálogo não tem exercício próprio de peso do corpo para ombros, bíceps e panturrilha
    peito: [O('Incline_Push-Up', 'corpo', 0, 1), O('Pushups', 'corpo', 0, 1)], costasV: [O('Inverted_Row', 'corpo', 0, 1)], costasH: [O('Superman', 'corpo', 0, 0, 'c')],
    quad: [O('Sit_Squats', 'corpo', 0, 1), O('Bodyweight_Squat', 'corpo', 0, 1, 'j')], post: [O('Butt_Lift_Bridge', 'corpo', 0, 1), O('Single_Leg_Glute_Bridge', 'corpo', 0, 1)], gluteo: [O('Single_Leg_Glute_Bridge', 'corpo', 0, 1)],
    ombro: [], lateral: [], biceps: [], pant: [],
    triceps: [O('Incline_Push-Up_Close-Grip', 'corpo'), O('Push-Ups_-_Close_Triceps_Position', 'corpo'), O('Bench_Dips', 'corpo', 0, 0, 'o')],
    abd: [O('Plank', 'corpo'), O('Crunches', 'corpo'), O('Reverse_Crunch', 'corpo'), O('Dead_Bug', 'corpo')],
  },
};
/** Fortalecimento sem carga para cada limitação (ideia do André: peso do corpo, para fortalecer sem forçar). */
export const FORT = {
  coluna: [O('Dead_Bug', 'corpo'), O('Butt_Lift_Bridge', 'corpo'), O('Side_Bridge', 'corpo'), O('Plank', 'corpo')],
  joelho: [O('Butt_Lift_Bridge', 'corpo'), O('Sit_Squats', 'corpo'), O('Single_Leg_Glute_Bridge', 'corpo')],
  ombro: [O('External_Rotation', 'leve'), O('Incline_Push-Up', 'corpo')],
};
export const CARDIO = { esteira: O('Walking_Treadmill', 'maq'), bike: O('Bicycling_Stationary', 'maq'), rua: O('Trail_Running_Walking', 'corpo') };

/* treino = base (exercícios grandes) + complementos; 'F' = fila da semana, para todos os músculos pequenos entrarem */
const MODELOS = {
  fa: ['Corpo inteiro', 'quad peito costasV post ombro', 'F'], fb: ['Corpo inteiro', 'post costasH peito quad lateral', 'F'], fc: ['Corpo inteiro', 'quad costasV peito gluteo ombro', 'F'],
  su: ['Superior', 'peito costasV ombro costasH lateral', 'biceps triceps abd'], in: ['Inferior', 'quad post gluteo quad post', 'pant abd gluteo'],
  pu: ['Empurrar: peito, ombros e tríceps', 'peito ombro peito lateral', 'triceps abd triceps'], pl: ['Puxar: costas e bíceps', 'costasV costasH costasV costasH', 'biceps abd biceps'], le: ['Pernas e glúteos', 'quad post gluteo quad', 'pant abd pant'],
};
const FILA = ['biceps', 'triceps', 'pant', 'abd', 'lateral'];
/** Divisão da semana por dias de força. Com 3 dias é sempre corpo inteiro: só assim cada músculo grande aparece duas vezes. */
const divisao = (sd) => (sd <= 1 ? ['fa'] : sd === 2 ? ['fa', 'fb'] : sd === 3 ? ['fa', 'fb', 'fc'] : sd === 4 ? ['su', 'in', 'su', 'in'] : sd === 5 ? ['pu', 'pl', 'le', 'su', 'in'] : ['pu', 'pl', 'le', 'pu', 'pl', 'le']);
const QTD = { 30: [3, 2], 45: [4, 3], 60: [5, 3], 75: [5, 4] }; // [exercícios grandes, complementos] pelo tempo do treino
const DESC = { hipertrofia: [120, 75], recomposicao: [90, 60], definicao: [75, 50] }; // descanso [composto, isolado] dos níveis acima de iniciante

const espalha = (lista, n) => { if (n >= lista.length) return [...lista]; const out = []; for (let i = 0; i < n; i++) out.push(lista[Math.round((i * (lista.length - 1)) / Math.max(1, n - 1))]); return new Set(out).size === n ? out : lista.slice(0, n); };
const arred = (v, s) => Math.round(v / s) * s;
const fmt = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const mmss = (s) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s} s`);

/** Séries, repetições (ou segundos, nos exercícios de tempo) e descanso de um exercício do plano. */
export function prescricao(o, r, lv, bloco, tempo = false) {
  if (bloco === 'fort') return { sets: 2, min: tempo ? 20 : 10, max: tempo ? 30 : 12, rest: 30 };
  if (bloco === 'comp') return { sets: 2, min: tempo ? (lv === 0 ? 20 : 30) : lv > 0 && r.goal === 'hipertrofia' ? 10 : 12, max: tempo ? (lv === 0 ? 30 : 45) : lv > 0 && r.goal === 'hipertrofia' ? 12 : 15, rest: 40 };
  if (tempo) return { sets: 3, min: lv === 0 ? 20 : 30, max: lv === 0 ? 30 : 45, rest: 45 };
  if (lv === 0) return { sets: 3, min: o.eq === 'corpo' ? 8 : 10, max: 12, rest: o.comp ? 90 : 60 };
  const [sets, min, max] = GOAL_PLAN[r.goal][o.comp ? 'compound' : 'isolation']; return { sets, min, max, rest: DESC[r.goal][o.comp ? 0 : 1] };
}

/** Carga da série de teste: só para iniciante. { kg, passo, tipo }; kg 0 quando não há número (peso do corpo, carga leve, carga habitual). */
export function cargaInicial(o, r, lv) {
  if (o.eq === 'corpo') return { kg: 0, tipo: 'corpo' };
  if (o.eq === 'leve') return { kg: 0, tipo: 'leve' };
  if (lv > 0) return { kg: 0, tipo: 'habitual' };
  const v = o.f * r.weight * (r.sex === 'F' ? 0.65 : 1) * (r.age >= 50 ? 0.85 : 1) * (r.exp === 0 ? 0.8 : 0.9);
  if (o.eq === 'barra') return { kg: Math.max(20, arred(v, 2.5)), passo: 2.5, tipo: 'barra' }; // a barra sozinha já pesa 20 kg
  if (o.eq === 'halter') return { kg: Math.max(2, arred(v, 1)), passo: 1, tipo: 'halter' };
  return { kg: Math.max(5, arred(v, 5)), passo: 5, tipo: 'maq' };
}

/** As fases do prazo, em semanas: adaptação (acampamento base), progressão (escalada) e a semana leve do cume (em prazos de 8 semanas ou mais). */
export function fasesDe(semanas, lv = 0) {
  const W = perto(SEMANAS, semanas, 12); const adaptacao = W <= 4 ? 1 : lv === 0 && W >= 12 ? 3 : 2; const leve = W >= 8 ? 1 : 0;
  return { adaptacao, progressao: W - adaptacao - leve, leve };
}

/** Minutos que um exercício toma no treino (séries, descansos e a troca de aparelho). */
const dura = (x) => (x.bloco === 'base' ? x.sets * (0.7 + x.rest / 60) + 1 : x.bloco === 'comp' ? 2.8 : 2.4);

/**
 * A semana sugerida. `byId` = catálogo do app (id -> exercício): exercício que não existir nele fica de fora.
 * Devolve { nivel, sessoes: [{ nome, dia, itens, minutos, cardioFim }], semana: [7 × { tipo, sessao?, marcado }], cardio, fases,
 * volume, trocas, semExercicio }. Cada item: { ex, bloco, grupo, comp, sets, min, max, rest, pq }.
 * `evita` = ids que a pessoa pediu para o app não sugerir mais (troca com motivo, 24/11/2026): ficam fora da escolha.
 */
export function montarPlano(respostas, { byId = {}, evita = [] } = {}) {
  const r = normalizar(respostas); const lv = nivel(r); const n = r.wd.length;
  const sd = lv === 0 ? Math.min(n, 3) : lv === 1 ? Math.min(n, 5) : n;
  const forca = espalha(r.wd, sd); const livres = r.wd.filter((d) => !forca.includes(d));
  const marcas = r.limits.map((l) => l[0]); const usados = {}; const trocas = new Set(); const sem = new Set(); let fila = 0; let fortK = 0;
  const [NB, NC] = QTD[r.min]; const NF = r.limits.length ? (r.min === 30 ? 1 : 2) : 0;
  const ev = new Set(evita); const existe = (o) => !!byId[o.id] && !ev.has(o.id);
  const escolhe = (g, ja) => { // a próxima opção do grupo que serve a esta pessoa e ainda não está no treino
    const todas = (CATALOGO[r.place][g] || []).filter(existe); if (!todas.length) { sem.add(g); return null; }
    const ordem = lv === 0 || r.know === 0 ? todas.filter((o) => !o.fl.includes('t')) : r.know === 2 ? [...todas].reverse() : todas; // quem conhece bem começa pelos livres
    const livre = ordem.filter((o) => !ja.some((y) => y.ex === o.id)); const ok = livre.filter((o) => !marcas.some((m) => o.fl.includes(m)));
    if (!ok.length) return null;
    const menos = (lista) => lista.reduce((a, b) => ((usados[b.id] || 0) < (usados[a.id] || 0) ? b : a)); // a menos usada na semana; no empate, a primeira da ordem
    const o = menos(ok); const semLimite = menos(livre); let troca = null; usados[o.id] = (usados[o.id] || 0) + 1;
    if (semLimite.id !== o.id) { const l = r.limits.find((q) => semLimite.fl.includes(q[0])); if (l) { troca = [semLimite.id, l]; trocas.add(l); usados[semLimite.id] = (usados[semLimite.id] || 0) + 1; } } // conta a trocada, para a explicação não repetir o mesmo exercício
    return { o, troca };
  };
  const item = (o, grupo, bloco, troca, limite) => {
    const p = prescricao(o, r, lv, bloco, !!byId[o.id]?.time); const c = cargaInicial(o, r, lv);
    return { ex: o.id, bloco, grupo, comp: o.comp, ...p, pq: { b: bloco, e: o.eq, n: lv, g: r.goal, r: p.rest, ...(troca ? { t: troca } : {}), ...(limite ? { l: limite } : {}), ...(c.kg ? { c: c.kg } : {}) } };
  };
  const conta = (itens, b) => itens.filter((y) => y.bloco === b).length;
  const sessoes = divisao(sd).map((k, i) => {
    const [nome, base, comp] = MODELOS[k]; const itens = [];
    for (const g of base.split(' ')) { if (conta(itens, 'base') >= NB) break; const e = escolhe(g, itens); if (e) itens.push(item(e.o, g, 'base', e.troca)); }
    itens.sort((a, b) => Number(b.comp) - Number(a.comp)); // na base, os compostos antes dos isolados (a ordem dos grupos se mantém)
    const lista = comp === 'F' ? null : comp.split(' ');
    for (let t = 0; conta(itens, 'comp') < NC && t < 10; t++) { const g = lista ? lista[t % lista.length] : FILA[fila++ % FILA.length]; const e = escolhe(g, itens); if (e) itens.push(item(e.o, g, 'comp', e.troca)); }
    for (let f = 0; f < NF; f++) { // fortalecimento: alterna as limitações e os exercícios de um treino para o outro
      const l = r.limits[(fortK + f) % r.limits.length]; const op = FORT[l].filter((o) => existe(o) && !marcas.some((m) => o.fl.includes(m)) && !itens.some((y) => y.ex === o.id));
      if (op.length) itens.push(item(op[(fortK + f) % op.length], 'fort', 'fort', null, l));
    }
    fortK++;
    // cabe no tempo? encurta descansos e séries antes de tirar exercício (sobra de até 3 minutos)
    const total = () => 5 + itens.reduce((s, y) => s + dura(y), 0); const teto = r.min + 3; const bases = () => itens.filter((y) => y.bloco === 'base');
    const cortes = [
      () => bases().forEach((y) => { y.rest = Math.min(y.rest, y.comp ? 90 : 60); }), () => bases().forEach((y) => { y.sets = Math.min(y.sets, 3); }),
      () => { if (conta(itens, 'comp') > 2) itens.splice(itens.map((y) => y.bloco).lastIndexOf('comp'), 1); }, () => { if (conta(itens, 'base') > 3) itens.splice(itens.map((y) => y.bloco).lastIndexOf('base'), 1); },
      () => bases().forEach((y) => { y.rest = Math.min(y.rest, 60); }), () => { if (conta(itens, 'comp') > 1) itens.splice(itens.map((y) => y.bloco).lastIndexOf('comp'), 1); },
    ];
    for (const corte of cortes) { if (total() <= teto) break; corte(); }
    itens.forEach((y) => { y.pq.r = y.rest; });
    return { nome: `${'ABCDEF'[i]} · ${nome}`, dia: forca[i], itens, minutos: Math.round(total()), cardioFim: 0 };
  });
  // cardio: quantas vezes, de que tipo e onde cabe
  const vezes = r.goal === 'hipertrofia' ? Math.min(1, livres.length) : r.goal === 'definicao' ? 3 : 2; // ganhar músculo: opcional, só se sobrar dia marcado
  const minutos = r.goal === 'definicao' ? (lv === 0 ? 25 : 30) : r.goal === 'recomposicao' ? 20 : 15;
  const ex = (r.place === 'gym' || r.place === 'predio' ? (r.limits.includes('joelho') ? CARDIO.bike : CARDIO.esteira) : CARDIO.rua).id;
  const dias = livres.slice(0, vezes); let resta = vezes - dias.length;
  for (const s of sessoes) { if (resta > 0 && s.minutos + 12 <= r.min + 2) { s.cardioFim = 12; s.minutos += 12; resta--; } }
  const semana = Array.from({ length: 7 }, (_, d) => { const i = sessoes.findIndex((s) => s.dia === d); return i >= 0 ? { tipo: 'forca', sessao: i, marcado: true } : dias.includes(d) ? { tipo: 'cardio', marcado: true } : { tipo: 'descanso', marcado: r.wd.includes(d) }; });
  return { respostas: r, nivel: lv, sessoes, semana, cardio: { vezes, minutos, ex, dias, falta: resta }, fases: fasesDe(r.weeks, lv), volume: volumeDe(sessoes, byId), trocas: [...trocas], semExercicio: [...sem] };
}
/** Séries por semana em cada músculo pela conta de crescimento (principal inteiro; auxiliar, o peso dele em js/auxdata.js), como o Resumo. */
export function volumeDe(sessoes, byId = {}) {
  const volume = {};
  for (const s of sessoes) for (const x of s.itens) { const e = byId[x.ex]; if (!e) continue; for (const [m, w] of Object.entries(pesosDe(e, 'c'))) volume[m] = (volume[m] || 0) + x.sets * w; }
  return volume;
}

/* ---------- 24/11/2026: fases aplicadas no treino, troca de exercício com motivo e variações do meio da trilha ---------- */

/**
 * Fase de agora pelo número de bandeiras fincadas: 'adaptacao' (acampamento base), 'progressao' (escalada) ou 'leve' (a semana
 * do cume). `fases` = { adaptacao, progressao, leve } em semanas; `feitas` = semanas com a meta batida. Depois do cume, 'progressao'.
 */
export function faseAtual(fases, feitas) {
  const a = Math.max(0, +fases?.adaptacao || 0); const p = Math.max(0, +fases?.progressao || 0); const l = Math.max(0, +fases?.leve || 0); const n = Math.max(0, +feitas || 0);
  if (n < a) return 'adaptacao';
  if (l && n >= a + p && n < a + p + l) return 'leve';
  return 'progressao';
}
/** Séries de um exercício do plano na fase: 2 no acampamento base, metade (para cima) na semana leve, as da rotina na escalada. */
export const seriesNaFase = (sets, fase) => { const n = Math.max(1, Math.round(+sets) || 1); return fase === 'adaptacao' ? Math.min(n, 2) : fase === 'leve' ? Math.max(1, Math.ceil(n / 2)) : n; };

export const MOTIVOS = { maq: 'você não tem o equipamento', nao: 'você não pode fazer', gosto: 'você não gosta', so: 'escolha sua', var: 'variação do meio da trilha, para dar um estímulo novo' };
/**
 * Troca o exercício de um item do plano por `novoId`, mantendo o papel, as séries, a faixa e o descanso. `motivo` = chave de MOTIVOS.
 * O porquê ganha a linha da troca (`pq.tr` = [exercício que saiu, motivo]) e o equipamento novo; a carga de começo (só iniciante) é
 * refeita se o exercício novo estiver no catálogo do plano, e some se não estiver (aí vale o histórico ou o que a pessoa puser).
 */
export function trocarItem(item, novoId, motivo, { byId = {}, resp = {} } = {}) {
  const r = normalizar(resp); const antes = item.pq || {};
  // o do plano fica guardado na primeira troca (`pq.o`, 08/12/2026): voltar a ele devolve o item como era (faixa, carga e porquê)
  const o = antes.o || { ex: item.ex, min: item.min, max: item.max, pq: { ...antes } };
  if (novoId === o.ex) return { ...item, ex: o.ex, min: o.min, max: o.max, pq: { ...o.pq } };
  const pq = { ...antes, o }; delete pq.t; delete pq.c; delete pq.ce;
  const novo = byId[novoId] || {}; pq.e = eqDe(novo); pq.tr = [item.ex, MOTIVOS[motivo] ? motivo : 'so'];
  if ((pq.n || 0) === 0) { const c = cargaDaTroca(item, novo.id ? novo : { id: novoId }, pq.e, r, byId[item.ex]); if (c.kg) { pq.c = c.kg; if (c.estimada) pq.ce = 1; } }
  // o tipo mudou (a prancha, por tempo, trocada por um abdominal por repetições, ou o contrário): a faixa é refeita; séries e descanso ficam
  const faixa = !!novo.time !== !!byId[item.ex]?.time ? prescricao({ eq: pq.e, comp: novo.mechanic === 'compound' }, { goal: GOAL_PLAN[pq.g] ? pq.g : r.goal }, pq.n || 0, pq.b, !!novo.time) : null;
  return { ...item, ex: novoId, ...(faixa ? { min: faixa.min, max: faixa.max } : {}), pq };
}
/**
 * Exercícios que saíram nas trocas e dá para trazer de volta: o anterior e o do plano, sem repetir e sem o de agora (pedido do André,
 * 08/12/2026: trocou a rosca alternada com "só trocar" e ela não aparecia mais entre os parecidos, porque a semelhança não vale nos
 * dois sentidos).
 */
export const voltas = (item) => (item?.pq ? [...new Set([item.pq.tr?.[0], item.pq.o?.ex])].filter((id) => id && id !== item.ex) : []);
/**
 * Troca na edição de rotina, para item sem plano (sem `pq`; pedido do André, 08/12/2026: "ao editar uma rotina, quero poder trocar um
 * exercício também"). Séries e faixa ficam; entre repetição e tempo a faixa vira `faixa` (a do exercício novo), e o objetivo e a meta
 * de km saem quando o novo não os tem. `antes` = os itens que este substituiu, do mais recente ao primeiro: voltar a um deles devolve
 * o item como era, com as séries de agora. Devolve { item, antes } (o novo `antes`, sem o exercício que entrou).
 */
export function trocarLivre(item, novoId, { byId = {}, faixa = [8, 12], antes = [] } = {}) {
  const hist = [item, ...antes].filter((x, i, l) => x.ex !== novoId && l.findIndex((y) => y.ex === x.ex) === i);
  const prev = antes.find((x) => x.ex === novoId);
  if (prev) return { item: { ...prev, sets: item.sets }, antes: hist };
  const a = byId[item.ex] || {}; const b = byId[novoId] || {}; const novo = { ...item, ex: novoId };
  if (!!a.time !== !!b.time) [novo.min, novo.max] = faixa;
  if (!b.time) delete novo.obj; if (!b.km) delete novo.km;
  return { item: novo, antes: hist };
}
const TODAS = Object.values(CATALOGO).flatMap((lugar) => Object.entries(lugar).flatMap(([g, lista]) => lista.map((o) => ({ ...o, g }))));
// quanto de carga um equipamento leva em relação à máquina, no mesmo movimento (o halter é por mão): só para estimar a troca
const PESO_EQ = { maq: 1, polia: 1, barra: 1, halter: 0.45 };
/**
 * Carga de começo do exercício que entra numa troca (só iniciante). { kg, estimada }. `novo` e `saiu` = exercícios do catálogo do app.
 * 1. O exercício novo está no catálogo do plano: a fração dele, como em qualquer plano.
 * 2. Não está (pedido do André, 24/11/2026: "não dá pra acrescentar carga?"): estimativa, pela primeira regra que servir:
 *    a) mesmo equipamento do que saiu (uma variação na mesma máquina, polia, barra ou halter): a carga do que saiu;
 *    b) outro equipamento: a menor entre a fração de um exercício do catálogo do mesmo grupo muscular com o equipamento novo e a do
 *       que saiu convertida pelo equipamento (PESO_EQ);
 *    c) o que saiu também não é do catálogo: a carga que ele tinha (pq.c), convertida do mesmo jeito.
 *    Variação de um lado só, no lugar de uma dos dois lados, leva metade (menos com halter, que já é por mão).
 * É estimativa minha, sem estudo que dê o número: o teste "leve, certo ou pesado" é que acerta. Ficam sem número (kg 0): peso do
 * corpo, carga leve, equipamento fora da tabela e barra quando a estimativa dá menos de 8 kg (a barra sozinha pesa 20 kg: seria demais).
 */
export function cargaDaTroca(item, novo, eqNovo, r, saiu = null) {
  const direto = TODAS.find((o) => o.id === novo.id && o.f > 0); if (direto) return { kg: cargaInicial(direto, r, 0).kg || 0, estimada: false };
  if (!PESO_EQ[eqNovo]) return { kg: 0, estimada: false };
  const bruta = (f) => f * r.weight * (r.sex === 'F' ? 0.65 : 1) * (r.age >= 50 ? 0.85 : 1) * (r.exp === 0 ? 0.8 : 0.9); // a mesma conta de cargaInicial, antes de arredondar
  const sai = TODAS.filter((o) => o.id === item.ex && o.f > 0 && PESO_EQ[o.eq]); const grupos = new Set(TODAS.filter((o) => o.id === item.ex).map((o) => o.g));
  const cSai = +item.pq?.c > 0 && PESO_EQ[item.pq?.e] ? +item.pq.c : 0; // a carga que o exercício de agora tem na rotina (já arredondada)
  let v = 0;
  const igual = sai.find((o) => o.eq === eqNovo);
  if (igual) v = bruta(igual.f);
  else if (cSai && item.pq.e === eqNovo) v = cSai;
  else {
    const irmao = TODAS.find((o) => grupos.has(o.g) && o.eq === eqNovo && o.f > 0); const conv = sai[0] ? (sai[0].f * PESO_EQ[eqNovo]) / PESO_EQ[sai[0].eq] : 0;
    const f = Math.min(...[irmao?.f, conv].filter((x) => x > 0)); // a menor das duas: prudência
    v = Number.isFinite(f) ? bruta(f) : cSai ? (cSai * PESO_EQ[eqNovo]) / PESO_EQ[item.pq.e] : 0;
  }
  if (!(v > 0)) return { kg: 0, estimada: false };
  if (eqNovo !== 'halter' && umLado(novo) && !umLado(saiu)) v /= 2;
  if (eqNovo === 'barra') return v < 8 ? { kg: 0, estimada: false } : { kg: Math.max(20, arred(v, 2.5)), estimada: true };
  return { kg: eqNovo === 'halter' ? Math.max(2, arred(v, 1)) : Math.max(5, arred(v, 5)), estimada: true };
}

const EM = { ombro: 'no ombro', joelho: 'no joelho', coluna: 'na coluna' };
const FORT_PQ = { coluna: 'firma o tronco sem pesar na coluna', joelho: 'firma glúteo e coxa sem forçar o joelho', ombro: 'firma o ombro com carga mínima' };
/**
 * O porquê de um exercício do plano, em linhas curtas: [rótulo, texto, classe]. `item` = { ex, sets, min, max, pq } (como fica na
 * rotina); `resp` = respostas (para o peso e o lugar). Rótulos: Papel, Escolha, Troca, Dose, Carga.
 */
export function linhasPorque(item, { byId = {}, resp = {} } = {}) {
  const pq = item.pq || {}; const e = byId[item.ex] || {}; const out = []; const lv = pq.n || 0;
  const mus = (e.primaries || [e.primary]).filter(Boolean).map((m) => (MUSCLES[m] || m).toLowerCase()).join(' e ');
  out.push(['Papel', pq.b === 'base' ? `Base do treino. Exercício grande para ${mus}, feito primeiro, quando você está descansado.`
    : pq.b === 'comp' ? `Complemento para ${mus}. Músculo pequeno: 2 séries rápidas, em dupla com o exercício vizinho, para caber no seu tempo.` : `Fortalecimento sem carga: ${FORT_PQ[pq.l] || 'firma a região sem forçar'}.`]);
  const emCasa = resp.place === 'casa' || resp.place === 'corpo';
  out.push(['Escolha', e.time ? 'Parado, por tempo: treina o tronco sem dobrar a coluna.' : {
    maq: lv === 0 ? 'Máquina: guia o movimento, boa para aprender.' : 'Máquina: completa o treino sem cansar a postura.',
    polia: lv === 0 ? 'Polia: o cabo guia o movimento e a carga sobe de pouco em pouco.' : 'Polia: mantém a tensão no músculo o tempo todo.',
    halter: 'Halteres: cada lado trabalha por si e a carga sobe de 1 em 1 kg.', barra: 'Barra livre: você disse que conhece bem os exercícios.',
    corpo: emCasa ? 'Peso do corpo: dá para fazer onde você treina.' : 'Peso do corpo: fortalece sem carga extra.', leve: 'Carga mínima: o que importa é o movimento certo.', outro: 'Outro equipamento, para o mesmo músculo.',
  }[pq.e] || '']);
  if (pq.t) out.push(['Troca', `Entrou no lugar de ${byId[pq.t[0]]?.nome || pq.t[0]}, que pesa ${EM[pq.t[1]] || 'na região marcada'}.`, 't']);
  if (pq.tr) out.push(['Troca', `Entrou no lugar de ${byId[pq.tr[0]]?.nome || pq.tr[0]}: ${MOTIVOS[pq.tr[1]] || MOTIVOS.so}.`, 't']);
  const faixa = `${item.min} a ${item.max}${e.time ? ' segundos' : ''}`; const desc = mmss(pq.r || 60);
  out.push(['Dose', pq.b !== 'base' ? `${item.sets} séries de ${faixa}, com pouco descanso (${desc}).` : lv === 0 ? `${item.sets} séries de ${faixa}: a faixa indicada para quem começa. Descanso de ${desc}.`
    : `${item.sets} séries de ${faixa}, descanso de ${desc}: ${{ hipertrofia: 'prioridade para a carga', recomposicao: 'equilíbrio entre carga e gasto', definicao: 'mais repetições e menos descanso' }[pq.g] || 'conforme o objetivo'}.`]);
  if (pq.c) { const txt = pq.e === 'barra' && pq.c <= 20 ? 'só a barra, 20 kg' : pq.e === 'halter' ? `${fmt(pq.c)} kg em cada mão` : `${fmt(pq.c)} kg`;
    out.push(['Carga', pq.ce ? `Começo em ${txt}, estimado pelo exercício que saiu e pelo equipamento. O teste "leve, certo ou pesado" acerta.`
      : `Começo em ${txt}: cerca de ${Math.round((pq.c / (resp.weight || 75)) * 100)}% do seu peso, um ponto de partida prudente. O teste "leve, certo ou pesado" acerta.`]); }
  else if (lv > 0 && !['corpo', 'leve'].includes(pq.e)) out.push(['Carga', 'A que você já usa. O app ajusta pelo seu histórico.']);
  return out.filter((l) => l[1]);
}

/** O plano no formato das rotinas do app: { forca: [{ name, dia, items: [{ ex, sets, min, max, pq }] }], cardio: { dias, ex, minutos, noFim } }. */
export function paraRotinas(plano) {
  return {
    forca: plano.sessoes.map((s) => ({ name: s.nome, dia: s.dia, items: s.itens.map(({ ex, sets, min, max, pq }) => ({ ex, sets, min, max, pq })) })),
    cardio: { dias: plano.cardio.dias, ex: plano.cardio.ex, minutos: plano.cardio.minutos, noFim: plano.sessoes.filter((s) => s.cardioFim).map((s) => s.nome) },
  };
}

/* ---------- etapa 5 (24/11/2026): o teste "leve, certo ou pesado" da carga de começo, dentro do treino ---------- */

/** Passo padrão pelo equipamento do exercício do plano (o mesmo de cargaInicial): barra 2,5 kg, halter 1 kg, máquina e polia 5 kg. No app, o passo do teste é o dos Ajustes (ver cargaDepoisDoTeste). */
export const passoCarga = (pq) => (pq?.e === 'barra' ? 2.5 : pq?.e === 'halter' ? 1 : 5);
/**
 * Carga das próximas séries depois da resposta ao teste: "leve" sobe um passo, "pesado" desce um (sem passar da menor carga
 * do equipamento: a barra sozinha pesa 20 kg; nos outros, um passo) e "certo" mantém. `kg` = a carga da série que acabou de
 * ser feita. `passo` = o degrau de carga do equipamento em Ajustes > Descanso e cargas > "Quanto a carga sobe de cada vez"
 * (pedido do André, 24/11/2026: o passo tem de ser o dos Ajustes); sem ele, o passo padrão do plano.
 */
export function cargaDepoisDoTeste(pq, kg, resposta, passo = passoCarga(pq)) {
  const p = +passo > 0 ? +passo : passoCarga(pq); const piso = pq?.e === 'barra' ? 20 : p; const w = +kg || 0;
  if (resposta === 'leve') return w + p;
  if (resposta === 'pesado') return Math.max(Math.min(piso, w), w - p);
  return w;
}
