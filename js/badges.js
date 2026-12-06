// Badges do ASCENT 1.0 (funções puras, sem DOM). Catálogo e regras decididos pelo André em 20/11/2026:
// docs/ascent-badges-catalogo.md. Tudo é derivado do histórico (`sessions`), numa passada só em ordem de data; a
// única exceção é a "Acampamento base" (24/11/2026), que sai quando o plano da subida é aceito.
//
// Regras gerais:
// - treino válido = 3 séries registradas ou mais (a mesma régua dos níveis: XP_RULES.minSets com treinoCount);
// - semana treinada = semana (segunda a domingo) com treino válido em 3 dias diferentes ou mais;
// - meta batida = semana com treinos válidos >= a meta (a mesma conta do XP da meta, G.goalBonuses);
// - recorde = 1 por exercício por treino (G.recordExercises, a conta do XP e dos "Recordes recentes");
// - nas badges de sequência vale a maior sequência já feita: o que foi conquistado não se perde;
// - nenhuma badge tem duas condições; badge não dá XP.
import { treinoCount, concluido } from './series.js';
import { weekStart, sessionKg, recordExercises, XP_RULES } from './gamify.js';
import { viaDe } from './vias.js';
import * as SO from './sorteio.js';

const DAY = 86400000;
export const TIERS = ['', 'Aço', 'Bronze', 'Prata', 'Ouro', 'Lenda'];
/** Semana treinada: dias diferentes com treino válido. Semana cheia: 6 dias; sequência forte: 5 dias ou mais. */
export const RULES = { weekDays: 3, fullDays: 6, strongDays: 5, recWeeks: 4 };
/** Grupos do "corpo inteiro" (os do gráfico do Resumo; js/data.js GROUPS): músculo principal → grupo. */
export const BODY_GROUPS = {
  Peito: ['peito'], Costas: ['costas', 'trapezio', 'lombar'], Ombros: ['ombros'], Braços: ['biceps', 'triceps', 'antebraco'],
  Pernas: ['quadriceps', 'posterior', 'gluteos', 'panturrilha', 'adutores', 'abdutores'], Core: ['abdomen'],
};
const GROUP_OF = Object.fromEntries(Object.entries(BODY_GROUPS).flatMap(([g, ms]) => ms.map((m) => [m, g])));
const N_GROUPS = Object.keys(BODY_GROUPS).length;

const pl = (n, um, varios) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;
/** Texto da meta de cada métrica. `seq` = métrica de semanas seguidas (moldura com louros). */
const METRICS = {
  treinos: { desc: (n) => (n === 1 ? 'Conclua seu primeiro treino' : `${n} treinos concluídos`) },
  semanas: { desc: (n) => `${pl(n, 'semana treinada', 'semanas treinadas')} (3 dias de treino ou mais na semana)` },
  semanasSeq: { seq: true, desc: (n) => `${n} semanas treinadas seguidas (3 dias de treino ou mais em cada uma)` },
  meta: { desc: (n) => `Bata a meta semanal em ${n} semanas (não precisam ser seguidas)` },
  metaSeq: { seq: true, desc: (n) => `Bata a meta semanal ${n} semanas seguidas` },
  recordes: { desc: (n) => `${n} recordes no total` },
  recSem1: { seq: true, desc: (n) => `Pelo menos 1 recorde por semana em ${n} semanas seguidas` },
  recSem3: { seq: true, desc: (n) => `Pelo menos 3 recordes por semana em ${n} semanas seguidas` },
  recMes: { desc: (n) => `${n} recordes no mesmo mês` },
  evolucao: { desc: (n) => `Supere uma marca sua em ${n} exercícios diferentes` },
  ton: { desc: (n) => `Levante ${n} toneladas no total` },
  cheia: { desc: (n) => (n === 1 ? 'Treine em 6 dias de uma mesma semana' : `${n} semanas com treino em 6 dias (não precisam ser seguidas)`) },
  cheiaSeq: { seq: true, desc: (n) => `${n} semanas seguidas com treino em 5 dias ou mais` },
  musculos: { desc: (n) => `Treine ${n} músculos diferentes` },
  corpo: { seq: true, desc: (n) => (n === 1 ? 'Treine o corpo inteiro (os 6 grupos) numa mesma semana' : `Treine o corpo inteiro (os 6 grupos) em ${n} semanas seguidas`) },
  wod: { desc: (n) => (n === 1 ? 'Conclua um Wod com o Valendo' : `${n} Wods concluídos com o Valendo`) },
  wodRec: { desc: (n) => (n === 1 ? 'Bata o recorde de um Wod (da 2ª vez em diante, mesma configuração)' : `${n} recordes de Wod`) },
  // Wod do dia (04/12/2026): dias diferentes com o Wod do dia concluído e carimbado (SO.carimbo); ver `diasWod` em replay.
  wodDia: { desc: (n) => (n === 1 ? 'Conclua um Wod do dia com o Valendo' : `Conclua o Wod do dia em ${n} dias diferentes`) },
  km: { desc: (n) => `${n.toLocaleString('pt-BR')} km de cardio somados` },
  kmTreino: { desc: (n) => `${n} km de cardio num mesmo treino` },
  cardioH: { desc: (n) => `${n} horas de cardio somadas` },
  cardioMin: { desc: (n) => `${n} minutos de cardio num mesmo treino` },
  gps: { desc: (n) => (n === 1 ? 'Grave um treino com o GPS' : `${n} treinos gravados com o GPS`) },
  // Trilha Ascent: a única métrica que não vem dos treinos. Vale 1 quando o plano da subida (rotina sugerida) foi aceito; ver `plano` em replay.
  plano: { desc: () => 'Mochila pronta: aceite o plano da sua subida (a rotina sugerida)' },
  // As quatro da subida (aprovadas pelo André em 24/11/2026): valem de 0 a 1 e vêm prontas de SU.trilhaBadges (js/subida.js), em `trilha`.
  bandeira: { desc: () => 'Finque a primeira bandeira: bata a meta em 1 semana do plano da subida' },
  meio: { desc: () => 'Bata a meta em metade das semanas do plano da subida' },
  cume: { desc: () => 'Chegue ao cume do plano com a meta batida em 3 de cada 4 semanas' },
  limpa: { desc: () => 'Chegue ao cume sem perder nenhuma semana do plano' },
  // Vias clássicas (04/12/2026): saem só das marcas carimbadas na sessão (js/vias.js, viaDe); via que o catálogo não conhece também conta.
  vias: { desc: (n) => (n === 1 ? 'Ganhe a primeira marca numa via clássica' : n === 15 ? 'Marca nas 15 vias clássicas' : `Marca em ${n} vias clássicas`) },
  murph: { desc: () => 'Ganhe uma marca na via do Murph (Scale ou Rx)' },
};

/** Grupos na ordem da tela. Cada item: [métrica, meta, nome, acabamento (1 a 5)]. */
export const GROUPS = [
  { id: 'treinos', nome: 'Treinos concluídos', itens: [
    ['treinos', 1, 'Primeiro Passo', 1], ['treinos', 3, 'Em Movimento', 1], ['treinos', 5, 'Pegando o Ritmo', 1], ['treinos', 15, 'Base Firme', 2],
    ['treinos', 30, 'Tração', 2], ['treinos', 50, 'Ascensão', 2], ['treinos', 75, 'Resiliência', 3], ['treinos', 100, 'Domínio', 3],
    ['treinos', 150, 'No Caminho do Cume', 3], ['treinos', 200, 'Ápice', 4], ['treinos', 250, 'Além do Cume', 4], ['treinos', 300, 'Mestre da Rotina', 4],
    ['treinos', 400, 'Ícone da Constância', 5], ['treinos', 500, 'Lenda ASCENT', 5]] },
  { id: 'semanas', nome: 'Semanas treinadas', itens: [
    ['semanas', 1, 'Impulso', 1], ['semanas', 2, 'Ritmo Constante', 1], ['semanas', 3, 'Disciplina Ativa', 1], ['semanas', 8, 'Determinação', 2],
    ['semanas', 12, 'Trimestre Firme', 2], ['semanas', 24, 'Resistência de Aço', 3], ['semanas', 36, 'Constância Forjada', 3], ['semanas', 48, 'Hábito de Ferro', 4],
    ['semanas', 52, 'Um Ano de Treino', 4], ['semanas', 70, 'Rotina Blindada', 4], ['semanas', 80, 'Pilar', 5], ['semanas', 104, 'Dois Anos de Treino', 5]] },
  { id: 'semanasSeq', nome: 'Semanas treinadas seguidas', itens: [
    ['semanasSeq', 2, 'Passo Firme', 2], ['semanasSeq', 3, 'Trinca', 2], ['semanasSeq', 8, 'Dois Meses sem Falhar', 3], ['semanasSeq', 12, 'Trimestre Invicto', 3],
    ['semanasSeq', 24, 'Semestre Invicto', 4], ['semanasSeq', 36, 'Marcha Contínua', 4], ['semanasSeq', 48, 'Fôlego Longo', 5], ['semanasSeq', 52, 'Ano Invicto', 5],
    ['semanasSeq', 70, 'Além do Ano', 5], ['semanasSeq', 80, 'Inquebrável', 5], ['semanasSeq', 104, 'Dois Anos Invictos', 5]] },
  { id: 'meta', nome: 'Meta semanal batida', itens: [
    ['meta', 4, 'Meta em Dia', 1], ['meta', 12, 'Compromisso', 2], ['meta', 16, 'Palavra Cumprida', 2], ['meta', 36, 'Meta de Ferro', 3],
    ['meta', 48, 'Meta Mestra', 4], ['meta', 52, 'Um Ano de Metas', 4]] },
  { id: 'metaSeq', nome: 'Meta semanal em semanas seguidas', itens: [
    ['metaSeq', 4, 'Marco Alcançado', 2], ['metaSeq', 12, 'Elite', 3], ['metaSeq', 16, 'Ascensão Contínua', 4], ['metaSeq', 36, 'Disciplina Total', 5],
    ['metaSeq', 48, 'Foco Absoluto', 5], ['metaSeq', 52, 'Ano Perfeito', 5]] },
  { id: 'recordes', nome: 'Recordes', itens: [
    ['recordes', 10, 'Alta Performance', 2], ['recordes', 25, 'Lenda em Construção', 3], ['recordes', 50, 'Conquistador do Cume', 4], ['recordes', 100, 'Quebra-Limites', 5],
    ['recSem1', 4, 'Ritmo de Recordes', 3], ['recSem3', 4, 'Chuva de Recordes', 4], ['recMes', 15, 'Mês de Ouro', 4]] },
  { id: 'evolucao', nome: 'Evolução em exercícios', itens: [
    ['evolucao', 5, 'Força Crescente', 2], ['evolucao', 10, 'Progresso Amplo', 3], ['evolucao', 20, 'Precisão Absoluta', 4], ['evolucao', 40, 'Evolução Completa', 5]] },
  { id: 'ton', nome: 'Carga total levantada', itens: [
    ['ton', 10, 'Potência', 1], ['ton', 50, 'Força de Referência', 2], ['ton', 100, 'Potência Superior', 2], ['ton', 150, 'Carga Pesada', 3], ['ton', 200, 'Força Bruta', 3],
    // 300, 400 e 500 t se chamavam Titã, Colosso e Atlas: eram iguais a nomes de nível do conjunto guerreiros (trocados a pedido do André, 21/11/2026)
    ['ton', 250, 'Rolo Compressor', 3], ['ton', 300, 'Força Máxima', 4], ['ton', 400, 'Carga Monumental', 4], ['ton', 500, 'Potência Lendária', 5]] },
  { id: 'cheia', nome: 'Semana cheia', itens: [
    ['cheia', 1, 'Semana Cheia', 2], ['cheia', 4, 'Mês Cheio', 3], ['cheia', 12, 'Trimestre Cheio', 4],
    ['cheiaSeq', 2, 'Ritmo Forte', 3], ['cheiaSeq', 4, 'Mês Intenso', 4], ['cheiaSeq', 8, 'Máquina', 5], ['cheiaSeq', 12, 'Trimestre de Elite', 5]] },
  { id: 'variedade', nome: 'Variedade e corpo inteiro', itens: [
    ['musculos', 8, 'Repertório', 1], ['musculos', 14, 'Mapa Completo', 2],
    ['corpo', 1, 'Corpo Inteiro', 2], ['corpo', 2, 'Corpo em Equilíbrio', 3], ['corpo', 4, 'Simetria', 4], ['corpo', 8, 'Atleta Completo', 5]] },
  { id: 'wod', nome: 'Wod', itens: [
    ['wod', 1, 'Primeiro Wod', 1], ['wod', 10, 'Ritmo de Wod', 2], ['wod', 25, 'Veterano de Wod', 3], ['wod', 50, 'Mestre do Wod', 4],
    ['wodRec', 1, 'Recorde no Wod', 2], ['wodRec', 5, 'Relógio Batido', 3], ['wodRec', 10, 'Quebrador de Wods', 4], ['wodRec', 25, 'Dono do Relógio', 5],
    ['wodDia', 1, 'Wod do Dia', 1], ['wodDia', 10, 'Dez Wods do Dia', 2], ['wodDia', 30, 'Trinta Wods do Dia', 3]] }, // as três do Wod do dia no fim do grupo (04/12/2026)
  { id: 'cardio', nome: 'Cardio', itens: [
    ['km', 10, 'Primeiros Quilômetros', 1], ['km', 42, 'Maratona Somada', 2], ['km', 100, 'Cem Quilômetros', 3], ['km', 250, 'Estradeiro', 4], ['km', 500, 'Fundista', 4], ['km', 1000, 'Mil Quilômetros', 5],
    ['kmTreino', 15, 'Quinze de uma Vez', 3], ['kmTreino', 20, 'Vinte de uma Vez', 4], ['kmTreino', 25, 'Vinte e Cinco de uma Vez', 4], ['kmTreino', 30, 'Trinta de uma Vez', 5], // escada pedida pelo André em 21/11/2026
    ['cardioH', 5, 'Cinco Horas de Fôlego', 1], ['cardioH', 24, 'Um Dia Inteiro', 2], ['cardioH', 50, 'Coração Forte', 3], ['cardioH', 100, 'Cem Horas', 4],
    ['cardioMin', 20, 'Motor Ligado', 1], ['cardioMin', 40, 'Fôlego Firme', 2], ['cardioMin', 60, 'Uma Hora de Cardio', 3], ['cardioMin', 90, 'Fôlego de Aço', 4],
    ['gps', 1, 'Primeira Rota', 1], ['gps', 10, 'Dez Rotas', 2], ['gps', 25, 'Explorador', 3]] },
  // grupo novo, pedido pelo André em 24/11/2026: as badges da subida (rotina sugerida). Fica no fim para não mexer na ordem dos outros.
  { id: 'trilha', nome: 'Trilha Ascent', itens: [
    ['plano', 1, 'Acampamento base', 1], ['bandeira', 1, 'Primeira bandeira', 2], ['meio', 1, 'Meio da trilha', 3], ['cume', 1, 'Cume', 4], ['limpa', 1, 'Trilha limpa', 5]] },
  // grupo novo de 04/12/2026 (recompensa do Wod): as vias clássicas com marca. Também no fim, pelo mesmo motivo.
  { id: 'vias', nome: 'Vias clássicas', itens: [
    ['vias', 1, 'Primeira via', 2], ['vias', 5, 'Cinco vias', 3], ['vias', 10, 'Dez vias', 4], ['vias', 15, 'Paredão completo', 5], ['murph', 1, 'Murph', 4]] },
];
/** Métricas das badges da subida que vêm de `trilha` (0 a 1). */
export const TRILHA = ['bandeira', 'meio', 'cume', 'limpa'];
/** A badge de quem aceita o plano da subida ("Acampamento base", Aço). */
export const BASE_ID = 'plano-1';

/** Catálogo plano: { id, group, groupNome, metric, target, nome, desc, tier, tierNome, seq }. */
export const CATALOG = GROUPS.flatMap((g) => g.itens.map(([metric, target, nome, tier]) => ({
  id: `${metric}-${target}`, group: g.id, groupNome: g.nome, metric, target, nome, desc: METRICS[metric].desc(target), tier, tierNome: TIERS[tier], seq: !!METRICS[metric].seq,
})));
const BY_ID = Object.fromEntries(CATALOG.map((b) => [b.id, b]));
export const groupOf = (id) => GROUPS.find((g) => g.id === BY_ID[id]?.group) || null;

const dayOf = (t) => new Date(t).setHours(0, 0, 0, 0);
const prevWeek = (k) => weekStart(k - 3 * DAY); // sexta da semana anterior → a segunda dela (não depende de horário de verão)
const isValid = (s) => treinoCount(s) >= XP_RULES.minSets;
const zero = () => ({ treinos: 0, semanas: 0, semanasSeq: 0, meta: 0, metaSeq: 0, recordes: 0, recSem1: 0, recSem3: 0, recMes: 0, evolucao: 0, ton: 0,
  cheia: 0, cheiaSeq: 0, musculos: 0, corpo: 0, wod: 0, wodRec: 0, wodDia: 0, km: 0, kmTreino: 0, cardioH: 0, cardioMin: 0, gps: 0, plano: 0, bandeira: 0, meio: 0, cume: 0, limpa: 0, vias: 0, murph: 0 });

/**
 * Refaz o histórico em ordem de data. Devolve as métricas finais (`m`) e a data do treino em que cada badge foi ganha
 * (`dates`). `goal` = meta semanal: um número (a mesma para todas as semanas) ou uma função (segunda-feira da semana
 * → meta daquela semana; ver goalAt). `wodRecords` = Set das sessões que bateram o recorde do Wod
 * (placar.recordSessions). Treino com GPS = sessão com `gps: true` (marcada ao concluir; a rota em si fica fora do
 * histórico, em js/rotas.js). `plano` = data (ms) em que o plano da subida foi aceito, ou null: é o que dá a badge
 * da Trilha Ascent, na data do aceite e sem depender de treino. `trilha` = { bandeira, meio, cume, limpa } (0 a 1 cada, de
 * SU.trilhaBadges): as badges da subida em andamento; sem data própria (quem guarda a data é o app, ao ver a badge sair).
 * Vias clássicas: cada sessão com carimbo de via válido (viaDe) soma a via, se ainda não vista; a do Murph dá `murph`.
 * Wod do dia: cada sessão com a recompensa nova (wod.xp === 2), concluída (concluido) e com o carimbo do Wod do dia válido
 * (SO.carimbo) soma o `dia` do carimbo, se ainda não visto: `wodDia` = dias diferentes.
 */
export function replay(sessions, exercises = {}, { goal = 4, wodRecords = new Set(), plano = null, trilha = null } = {}) {
  const list = [...(sessions || [])].sort((a, b) => a.date - b.date);
  const recEx = recordExercises(list, exercises);
  const m = zero(); const dates = {}; const goalOf = typeof goal === 'function' ? (k) => Math.max(1, +goal(k) || 1) : () => Math.max(1, +goal || 1);
  const weeks = new Map(); // segunda-feira → { days:Set, valid, rec, groups:Set }
  const months = new Map(); const evo = new Set(); const mus = new Set(); const vias = new Set(); const diasWod = new Set(); let kg = 0; let cardioSec = 0;
  const wk = (k) => weeks.get(k);
  /** Semanas seguidas, terminando na semana `k`, em que `ok(semana)` vale. */
  const runAt = (k, ok) => { let n = 0; let cur = k; while (wk(cur) && ok(wk(cur))) { n++; cur = prevWeek(cur); } return n; };
  const pending = CATALOG.filter((b) => b.group !== 'trilha');
  if (trilha && typeof trilha === 'object') for (const k of TRILHA) m[k] = Math.max(0, Math.min(1, +trilha[k] || 0));
  if (Number.isFinite(plano)) { m.plano = 1; for (const b of CATALOG) if (b.metric === 'plano' && m.plano >= b.target) dates[b.id] = plano; }
  for (const s of list) {
    const k = weekStart(s.date); let w = wk(k);
    if (!w) { w = { days: new Set(), valid: 0, rec: 0, groups: new Set(), goal: goalOf(k) }; weeks.set(k, w); }
    const g = w.goal;
    const before = { trained: w.days.size >= RULES.weekDays, meta: w.valid >= g, full: w.days.size >= RULES.fullDays };
    if (isValid(s)) { m.treinos++; w.valid++; w.days.add(dayOf(s.date)); }
    if (!before.trained && w.days.size >= RULES.weekDays) m.semanas++;
    if (!before.meta && w.valid >= g) m.meta++;
    if (!before.full && w.days.size >= RULES.fullDays) m.cheia++;
    const rec = recEx.get(s) || new Set();
    if (rec.size) {
      m.recordes += rec.size; w.rec += rec.size; for (const id of rec) evo.add(id); m.evolucao = evo.size;
      const d = new Date(s.date); const mk = d.getFullYear() * 12 + d.getMonth(); months.set(mk, (months.get(mk) || 0) + rec.size); m.recMes = Math.max(m.recMes, months.get(mk));
    }
    let km = 0; let sec = 0;
    for (const e of s.entries || []) {
      const ex = exercises[e.ex]; const work = (e.sets || []).filter((x) => x && x.done && !x.warm);
      if (work.length) for (const mu of ex?.primaries || []) { mus.add(mu); if (GROUP_OF[mu]) w.groups.add(GROUP_OF[mu]); }
      if (ex?.cardio) for (const x of work) { km += +x.km || 0; if (ex.time) sec += +x.r || 0; }
    }
    m.musculos = mus.size;
    kg += sessionKg(s); m.ton = kg / 1000;
    m.km += km; m.kmTreino = Math.max(m.kmTreino, km); cardioSec += sec; m.cardioH = cardioSec / 3600; m.cardioMin = Math.max(m.cardioMin, sec / 60);
    if (s.wod?.sig) m.wod++;
    if (wodRecords.has(s)) m.wodRec++;
    const cw = s.wod?.xp === 2 && concluido(s) ? SO.carimbo(s.wod) : null;
    if (cw) { diasWod.add(cw.dia); m.wodDia = diasWod.size; }
    if (s.gps) m.gps++;
    const v = viaDe(s);
    if (v) { vias.add(v.id); m.vias = vias.size; if (v.id === 'murph') m.murph = 1; }
    m.semanasSeq = Math.max(m.semanasSeq, runAt(k, (x) => x.days.size >= RULES.weekDays));
    m.metaSeq = Math.max(m.metaSeq, runAt(k, (x) => x.valid >= x.goal));
    m.cheiaSeq = Math.max(m.cheiaSeq, runAt(k, (x) => x.days.size >= RULES.strongDays));
    m.corpo = Math.max(m.corpo, runAt(k, (x) => x.groups.size >= N_GROUPS));
    m.recSem1 = Math.max(m.recSem1, runAt(k, (x) => x.rec >= 1));
    m.recSem3 = Math.max(m.recSem3, runAt(k, (x) => x.rec >= 3));
    for (let i = pending.length - 1; i >= 0; i--) { const b = pending[i]; if (m[b.metric] >= b.target) { dates[b.id] = s.date; pending.splice(i, 1); } }
  }
  return { m, dates };
}

/** Lista para a tela: o catálogo com `val` (limitado à meta), `got` e `date` (do treino em que foi ganha, quando há). */
export function evaluate(sessions, exercises = {}, opts = {}) {
  const { m, dates } = replay(sessions, exercises, opts);
  return CATALOG.map((b) => ({ ...b, val: Math.min(m[b.metric], b.target), got: m[b.metric] >= b.target, date: dates[b.id] ?? null }));
}

export const earnedIds = (list) => new Set(list.filter((x) => x.got).map((x) => x.id));

/* ---------- registro da meta semanal (decisão do André, 21/11/2026) ----------
   "Naquela semana a meta era 3, então ele atinge a meta com 3. Mudar meta pra frente não mexe nas anteriores."
   O registro é uma lista em ordem: [{ from: segunda-feira (ms) a partir da qual vale, goal }]. */

/** Meta que valia na semana que começa em `week` (segunda-feira, ms). */
export function goalAt(log, week, fallback = 4) {
  let g = null;
  for (const e of log || []) if (e && e.from <= week) g = e.goal;
  return Math.max(1, +(g ?? fallback) || 1);
}

/** Registra a meta nova a partir da semana atual (a semana em andamento passa a valer a meta nova). Devolve o registro novo. */
export function logGoal(log, goal, now = Date.now()) {
  const wk = weekStart(now); const out = (Array.isArray(log) ? log : []).filter((e) => e && Number.isFinite(e.from) && e.from < wk).sort((a, b) => a.from - b.from);
  const g = Math.max(1, +goal || 1);
  if (!out.length || out[out.length - 1].goal !== g) out.push({ from: out.length ? wk : 0, goal: g });
  return out;
}

/** Próxima badge ainda não ganha na mesma escada (mesma métrica), ou null. */
export function nextOf(list, id) {
  const b = BY_ID[id]; if (!b) return null;
  if (b.group === 'trilha') return list.find((x) => x.group === 'trilha' && !x.got) || null; // a Trilha Ascent é uma escada só, na ordem do grupo
  if (b.group === 'vias') return list.find((x) => x.group === 'vias' && !x.got) || null; /* Vias clássicas também: o Murph (métrica de uma badge só) aponta a primeira do grupo ainda não ganha */
  return list.filter((x) => x.metric === b.metric && !x.got).sort((x, y) => x.target - y.target)[0] || null;
}
