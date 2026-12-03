// A "subida": a rotina sugerida aceita pela pessoa (docs/rotina-sugerida.md). Funções puras, sem tela.
// Guardado em `state.subida` (campo opcional, criado só quando um plano é aceito; a versão do esquema continua 10):
//   { v: 1, resp: respostas do cadastro, criada: instante (ms), semanas, fases: { adaptacao, progressao, leve },
//     rotinas: [ids das rotinas criadas], cardio: { id?, vezes, minutos, ex, dias, noFim, falta } }
// Semanas cumpridas, bandeiras e cumes automáticos não são gravados: saem do histórico de treinos e da meta de cada semana.

import { weekStart, goalBonuses, XP_RULES } from './gamify.js';
import { treinoCount } from './series.js';

export const VERSAO = 1;
const DIA = 86400000;

/**
 * Aplica um plano aceito ao estado: cria as rotinas de força e a de cardio, põe cada uma no seu dia da agenda e guarda a subida.
 * `rotinas` = PL.paraRotinas(plano). `cardioRotina({ ex, minutos, id })` devolve a rotina de cardio no formato do app (ou null).
 * `limpar`: primeiro acesso, o plano substitui as rotinas de exemplo e a agenda; senão, as rotinas novas se somam às que existem.
 * Devolve { ids, antes } (`antes` = rotinas, agenda e subida de antes, para desfazer).
 */
export function aplicarPlano(st, plano, rotinas, { uid, agora = Date.now(), cardioRotina = null, limpar = false } = {}) {
  const antes = { routines: st.routines.map((r) => r), agenda: st.agenda ? { ...st.agenda, days: [...(st.agenda.days || [])] } : null, subida: st.subida ?? null };
  if (limpar) st.routines = [];
  const days = limpar ? [] : Array.isArray(st.agenda?.days) ? st.agenda.days.slice(0, 7) : []; while (days.length < 7) days.push(null);
  const ids = [];
  for (const r of rotinas.forca) {
    const id = uid(); ids.push(id);
    st.routines.push({ id, name: r.name, src: 'subida', items: r.items.map((it) => ({ ...it, pq: { ...it.pq } })) });
    if (r.dia >= 0 && r.dia <= 6) days[r.dia] = id;
  }
  const cardio = { vezes: plano.cardio.vezes, minutos: plano.cardio.minutos, ex: plano.cardio.ex, dias: [...rotinas.cardio.dias], noFim: [...rotinas.cardio.noFim], falta: plano.cardio.falta };
  if (rotinas.cardio.dias.length && cardioRotina) {
    const c = cardioRotina({ ex: rotinas.cardio.ex, minutos: rotinas.cardio.minutos, id: uid() });
    if (c) { st.routines.push(c); ids.push(c.id); cardio.id = c.id; for (const d of rotinas.cardio.dias) days[d] = c.id; }
  }
  // o plano decide a semana inteira: o dia sem rotina é descanso programado (25/11/2026), não dia vazio
  st.agenda = { ...(st.agenda && typeof st.agenda === 'object' ? st.agenda : {}), days, rest: days.map((d) => !d) };
  st.subida = { v: VERSAO, resp: { ...plano.respostas, wd: [...plano.respostas.wd], limits: [...plano.respostas.limits] }, criada: agora, semanas: plano.respostas.weeks, fases: { ...plano.fases }, rotinas: ids, cardio };
  return { ids, antes };
}

/** A subida guardada serve? (objeto com respostas e prazo; qualquer outra coisa é tratada como "sem subida"). */
export const valida = (s) => !!s && typeof s === 'object' && s.v === VERSAO && !!s.resp && Number.isFinite(+s.semanas) && Number.isFinite(+s.criada);

/** Respostas de partida do questionário a partir do que o app já sabe: perfil, última medida de peso e a subida anterior. */
export function respostasDe({ profile = {}, peso = null, subida = null, ano = new Date().getFullYear() } = {}) {
  const ant = valida(subida) ? subida.resp : {};
  return {
    name: profile.name || '', nick: profile.nick || '', sex: profile.sex === 'F' ? 'F' : 'M',
    age: profile.birthYear ? Math.max(10, Math.min(100, ano - profile.birthYear)) : ant.age ?? 30,
    height: profile.heightCm ? Math.round(profile.heightCm) : 175, weight: Number.isFinite(+peso) && +peso > 0 ? Math.round(+peso) : ant.weight ?? 75,
    goal: profile.goal || ant.goal || null, exp: ant.exp ?? null, know: ant.know ?? null, wd: ant.wd ? [...ant.wd] : [0, 2, 4], min: ant.min ?? 45,
    place: ant.place ?? null, limits: ant.limits ? [...ant.limits] : [], weeks: ant.weeks ?? 12,
  };
}

/* ---------- progresso da subida (etapa 3, 24/11/2026) ----------
   Nada é gravado: tudo sai do histórico de treinos e da meta de cada semana (a mesma conta do XP da meta, G.goalBonuses).
   - bandeira = semana (segunda a domingo) com a meta batida, do aceite do plano em diante;
   - o ponto dourado fica na última bandeira: semana perdida não finca bandeira e o ponto não anda (decisão do André);
   - cume = a bandeira número `semanas` do plano; pode levar mais semanas do que o prazo;
   - semana 1 = a semana do aceite; se no dia do aceite já não cabem na semana os treinos da meta, começa na segunda seguinte. */

const proxima = (k) => weekStart(k + 7 * DIA + DIA / 2); // a segunda-feira seguinte, sem depender de horário de verão

/**
 * Onde a pessoa está na subida. `goal` = meta semanal (número, ou função segunda-feira → meta daquela semana).
 * Devolve null sem subida válida; senão:
 *   W (semanas do plano), semana (a semana corrente da trilha, de 1 em diante; para de contar no cume),
 *   feitas (bandeiras, até W), seguidas (semanas seguidas com a meta, sem quebrar pela semana em andamento), maior (maior sequência),
 *   perdidas (semanas fechadas sem a meta), lista (uma posição por semana: true, false ou null = em andamento),
 *   semanaOk (a semana em andamento já bateu a meta), primeiro (nenhum treino válido desde o aceite),
 *   aquece (aceitou tarde na semana: a trilha começa na segunda), inicio (segunda-feira da semana 1),
 *   noCume, levou (semanas até o cume, 0 se ainda sobe), cumeEm (data do treino que fincou a última bandeira, ou null),
 *   limpa (chegou sem perder semana) e cumeOk (chegou com a meta batida em 3 de cada 4 semanas, ou mais).
 */
export function progresso(subida, sessions, { goal = 4, now = Date.now() } = {}) {
  if (!valida(subida)) return null;
  const W = Math.max(1, Math.round(+subida.semanas)); const criada = +subida.criada;
  const metaDe = typeof goal === 'function' ? (k) => Math.max(1, +goal(k) || 1) : () => Math.max(1, +goal || 1);
  const k0 = weekStart(criada); const diasRestantes = 7 - Math.floor((new Date(criada).setHours(0, 0, 0, 0) - k0) / DIA + 0.5);
  const inicio = diasRestantes >= metaDe(k0) ? k0 : proxima(k0);
  const batidas = new Map(goalBonuses(sessions || [], goal).map((b) => [b.week, b.session.date]));
  const primeiro = !(sessions || []).some((s) => s.date >= criada && treinoCount(s) >= XP_RULES.minSets);
  const base = { W, inicio, primeiro, aquece: now < inicio };
  const atual = weekStart(now); const lista = []; let feitas = 0; let seq = 0; let maior = 0; let perdidas = 0; let levou = 0; let cumeEm = null; let semanaOk = false;
  for (let k = inicio, i = 1; k <= atual && feitas < W; k = proxima(k), i++) {
    const ok = batidas.has(k); const aberta = k === atual;
    if (ok) { feitas++; seq++; maior = Math.max(maior, seq); lista.push(true); if (aberta) semanaOk = true; if (feitas === W) { levou = i; cumeEm = batidas.get(k); } }
    else if (aberta) lista.push(null);
    else { seq = 0; perdidas++; lista.push(false); }
  }
  const noCume = feitas >= W;
  return { ...base, semana: Math.max(1, lista.length), feitas, seguidas: seq, maior, perdidas, lista, semanaOk, noCume, levou, cumeEm,
    limpa: noCume && levou === W, cumeOk: noCume && W / levou >= 0.75 };
}

/**
 * Quanto de cada badge da Trilha Ascent já vale (0 a 1), a partir de `progresso`: Primeira bandeira (1 semana com a meta),
 * Meio da trilha (metade das semanas do plano, arredondando para cima), Cume (chegar com a meta em 3 de cada 4 semanas)
 * e Trilha limpa (chegar sem perder semana). Regras aprovadas pelo André em 24/11/2026.
 */
export function trilhaBadges(p) {
  if (!p) return { bandeira: 0, meio: 0, cume: 0, limpa: 0 };
  const fr = p.feitas / p.W;
  return { bandeira: p.feitas >= 1 ? 1 : 0, meio: Math.min(1, p.feitas / Math.ceil(p.W / 2)),
    cume: p.noCume ? (p.cumeOk ? 1 : 0) : fr, limpa: p.perdidas ? 0 : p.noCume ? (p.limpa ? 1 : 0) : fr };
}

/* ---------- reavaliação no cume (etapa 3): cargas e medidas de antes e de agora ---------- */

const pesoDe = (e) => Math.max(0, ...(e.sets || []).filter((x) => x && x.done !== false && !x.warm).map((x) => +x.w || 0));

/**
 * Cargas da subida: para os exercícios das rotinas do plano (primeiro os "grandes", marcados com pq.b === 'base'), a maior
 * carga do primeiro e do último treino desde o aceite. Só entra exercício com carga em dois treinos ou mais.
 * Devolve [{ ex, antes, agora, pct }] (pct = variação em %, arredondada), no máximo `max`.
 */
export function cargas(subida, sessions, routines, { max = 5 } = {}) {
  if (!valida(subida)) return [];
  const ids = new Set(subida.rotinas || []); const itens = (routines || []).filter((r) => ids.has(r.id)).flatMap((r) => r.items || []);
  const ordem = [...new Set([...itens.filter((i) => i.pq?.b === 'base'), ...itens].map((i) => i.ex))];
  const desde = [...(sessions || [])].filter((s) => s.date >= +subida.criada).sort((a, b) => a.date - b.date);
  const out = [];
  for (const ex of ordem) {
    const pesos = desde.map((s) => Math.max(0, ...(s.entries || []).filter((e) => e.ex === ex).map(pesoDe))).filter((w) => w > 0);
    if (pesos.length < 2) continue;
    const antes = pesos[0]; const agora = pesos[pesos.length - 1];
    out.push({ ex, antes, agora, pct: Math.round(((agora - antes) / antes) * 100) });
    if (out.length >= max) break;
  }
  return out;
}

/**
 * Medidas de antes e de agora para os campos `chaves`: "antes" = a última medição até 3 dias depois do aceite (para o peso, na
 * falta dela, o peso informado no questionário); "agora" = a última medição, se for posterior. Devolve [{ k, antes, agora, dif }].
 */
export function medidas(measures, subida, chaves) {
  if (!valida(subida)) return [];
  const corte = +subida.criada + 3 * DIA; const lista = [...(measures || [])].filter((m) => m && m.v).sort((a, b) => a.date - b.date);
  const out = [];
  for (const k of chaves) {
    const pts = lista.filter((m) => m.v[k] != null).map((m) => ({ date: m.date, v: +m.v[k] })); if (!pts.length) continue;
    let antes = pts.filter((p) => p.date <= corte).pop() || null;
    if (!antes && k === 'weight' && +subida.resp.weight > 0) antes = { date: +subida.criada, v: +subida.resp.weight };
    const agora = pts[pts.length - 1];
    if (!antes || agora.date <= antes.date) continue;
    out.push({ k, antes: antes.v, agora: agora.v, dif: Math.round((agora.v - antes.v) * 10) / 10 });
  }
  return out;
}
