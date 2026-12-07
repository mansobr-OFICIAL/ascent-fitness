// Persistência local (localStorage) com versão de esquema, migração, exportar e importar.
import { EQUIP, SEED_ROUTINES, LEGACY, MW_ROUTINES } from './data.js';
import { defaultBody, repairBody } from './body.js';
import { agendaFromNames, repairAgenda, parseDaySuffix } from './agenda.js';
import { reparar as repararNotas } from './notas.js';

const KEY = 'academinha.v1'; // mantido para não perder dados de quem já usa a versão 0.1
// ATENÇÃO: não subir sem pensar na volta à 0.27.0. Lá, looksValid() só aceita versões de 1 a 10 e load() troca dado
// "inválido" por dado novo: com versão 11, abrir a 0.27.0 sobre estes dados apagaria tudo. Campos novos entram por
// acréscimo (reparados no fim de migrate()), como `badges` e `goalLog` (ASCENT 1.0).
const VERSION = 10;
let state = null;
let persistOk = true;

export const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
export const get = () => state;
export const isPersisted = () => persistOk;

const DEFAULT_PLATES = [{ w: 25, n: 2 }, { w: 20, n: 2 }, { w: 15, n: 2 }, { w: 10, n: 4 }, { w: 5, n: 4 }, { w: 2.5, n: 4 }, { w: 1.25, n: 2 }];
const NEW_IN_7 = ['full body de sexta', 'Ombro + Abdômen - quinta', 'full body WOD - sexta', 'Cardio + Abs - Sábado'];
const MW_DONE_ID = 'mw-full-body-sexta-20261030';
/** Treino concluído que veio no xlsx do MuscleWiki (30/10/2026): cargas e repetições feitas, sem duração conhecida. */
const mwDoneSession = (routines) => {
  const src = MW_ROUTINES.find((r) => r.name === 'full body de sexta'); if (!src) return null;
  return { id: MW_DONE_ID, date: new Date(2026, 9, 30, 6, 54).getTime(), name: src.name, routineId: routines.find((r) => r.name === src.name)?.id, durationSec: 0,
    entries: src.items.map((it) => ({ ex: it.ex, min: it.min, max: it.max, sets: it.plan.map((p) => ({ w: p.w, r: p.r, ...(p.km ? { km: p.km } : {}), p: '', rpe: '', warm: false, done: true })) })) };
};
const mwRoutines = () => MW_ROUTINES.map((r) => ({ id: uid(), name: r.name, src: r.src, items: structuredClone(r.items) }));

function fresh() {
  const routines = [...mwRoutines(), ...SEED_ROUTINES.map((r) => ({
    id: uid(), name: r.name,
    items: r.items.map(([ex, sets, min, max]) => ({ ex, sets, min, max })),
  }))];
  return {
    version: VERSION,
    settings: {
      equipment: Object.keys(EQUIP),
      rest: 90,
      bar: 20,
      plates: DEFAULT_PLATES.map((x) => ({ ...x })),
      increments: { barra: 2.5, halter: 2, maquina: 5, polia: 2.5, 'peso-corporal': 2.5, banco: 2.5 },
    },
    routines,
    agenda: agendaFromNames(routines),
    onboarded: false, // a tela inicial (começar do zero ou com exemplos) aparece uma vez, só em instalação nova
    sessions: [],
    active: null,
    fav: {},
    notes: {},
    body: defaultBody(),
    challenges: {}, // desafios semanais guardados por semana (segunda 0h), fase 3
    tour: { seen: {} }, // tutorial da primeira instalação: telas já vistas (js/tour.js)
    badges: {}, // badges ganhas: { id: data (ms) }. Ganhou, fica (ASCENT 1.0, decisão do André em 21/11/2026); exceção desde 30/11/2026: excluir o treino que a dava tira a badge (perdaDe em app.js)
    goalLog: [{ from: 0, goal: 4 }], // meta semanal por período: vale a partir da semana `from` (js/badges.js goalAt)
  };
}

const looksValid = (s) => s && [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].includes(s.version) && s.settings
  && Array.isArray(s.routines) && Array.isArray(s.sessions);

/** Atualiza dados da versão 1 (ids antigos de exercício) para a versão 2. */
function migrate(s) {
  if (s.version === 1) {
    const fix = (id) => LEGACY[id] || id;
    for (const r of s.routines) for (const it of r.items) it.ex = fix(it.ex);
    for (const x of s.sessions) for (const en of x.entries) en.ex = fix(en.ex);
    if (s.active) for (const en of s.active.entries) en.ex = fix(en.ex);
    for (const k of Object.keys(EQUIP)) if (!s.settings.equipment.includes(k) && !(k in {
      barra: 1, halter: 1, maquina: 1, polia: 1, 'peso-corporal': 1, banco: 1 })) s.settings.equipment.push(k);
    s.version = 2;
  }
  if (s.version === 2) {
    // v3: traz os treinos exportados do MuscleWiki para o início da lista (sem duplicar)
    const have = new Set(s.routines.filter((r) => r.src === 'musclewiki').map((r) => r.name));
    s.routines.unshift(...mwRoutines().filter((r) => !have.has(r.name)));
    s.version = 3;
  }
  if (s.version === 3) {
    // v4: pedido do usuário: o treino de teste de 08/11/2026 sai do histórico (fica na lixeira, que vai no backup)
    const isDay8 = (t) => { const d = new Date(t); return d.getFullYear() === 2026 && d.getMonth() === 10 && d.getDate() === 8; };
    s.trash = s.trash || [];
    s.trash.push(...s.sessions.filter((x) => isDay8(x.date)));
    s.sessions = s.sessions.filter((x) => !isDay8(x.date));
    s.version = 4;
  }
  if (s.version === 4) {
    // v5: medidas corporais (bloco "Meu corpo"); nunca sobrescreve um body já existente
    s.body = s.body || defaultBody();
    s.version = 5;
  }
  if (s.version === 5) {
    // v6: agenda semanal; parte dos dias escritos no nome ("- segunda"). Nunca sobrescreve uma agenda existente
    // e não renomeia nada (a limpeza dos nomes é oferecida na tela Rotinas).
    s.agenda = s.agenda || agendaFromNames(s.routines);
    s.version = 6;
  }
  if (s.version === 6) {
    // v7: quatro treinos novos do MuscleWiki (xlsx de 11/11/2026), sem duplicar e sem mexer no que já existe.
    // Entram no fim da lista; só ocupam dias da agenda que estão vazios (pelo sufixo de dia do nome).
    const have = new Set(s.routines.map((r) => r.name));
    const add = mwRoutines().filter((r) => NEW_IN_7.includes(r.name) && !have.has(r.name));
    s.agenda = repairAgenda(s.agenda, s.routines);
    for (const r of add) {
      s.routines.push(r);
      const { day } = parseDaySuffix(r.name);
      if (day != null && !s.agenda.days[day]) s.agenda.days[day] = r.id;
    }
    s.version = 7;
  }
  if (s.version === 7) {
    // v8: o treino "full body de sexta" (concluído em 30/10/2026) entra no histórico uma única vez.
    // Não volta se foi apagado (fica na lixeira) e nunca duplica.
    const gone = [...s.sessions, ...(s.trash || [])].some((x) => x.id === MW_DONE_ID);
    const sess = gone ? null : mwDoneSession(s.routines);
    if (sess) s.sessions.push(sess);
    s.version = 8;
  }
  if (s.version === 8) {
    // v9: tela inicial para instalações novas. Quem já usa o app não passa por ela.
    if (s.onboarded === undefined) s.onboarded = true;
    s.version = 9;
  }
  if (s.version === 9) {
    // v10 (fase 3): desafios semanais guardados por semana. Começa vazio: não há desafios retroativos.
    s.challenges = s.challenges && typeof s.challenges === 'object' && !Array.isArray(s.challenges) ? s.challenges : {};
    s.version = 10;
  }
  s.agenda = repairAgenda(s.agenda, s.routines);
  s.body = repairBody(s.body);
  s.settings.plates = s.settings.plates || DEFAULT_PLATES.map((x) => ({ ...x }));
  s.fav = s.fav || {};
  s.notes = s.notes || {};
  s.noteLog = repararNotas(s.noteLog); // 26/11/2026: anotações com data, hora e treino (js/notas.js); opcional, o texto antigo em `notes` continua valendo
  if (!s.challenges || typeof s.challenges !== 'object' || Array.isArray(s.challenges)) s.challenges = {};
  // tutorial (16/11/2026): quem já usava o app antes dele não vê (dado sem `tour` = instalação antiga)
  if (!s.tour || typeof s.tour !== 'object') s.tour = { done: true, seen: {} };
  if (!s.tour.seen || typeof s.tour.seen !== 'object') s.tour.seen = {};
  // ASCENT 1.0 (acréscimos, sem mudar a versão): badges ganhas e registro da meta semanal. Dado antigo não tem os
  // campos: as badges são preenchidas pelo app a partir do histórico e a meta de hoje vale para as semanas passadas.
  if (!s.badges || typeof s.badges !== 'object' || Array.isArray(s.badges)) s.badges = {};
  if (!Array.isArray(s.goalLog) || !s.goalLog.length) s.goalLog = [{ from: 0, goal: Math.max(1, +s.settings.weekGoal || 4) }];
  // Peso dos auxiliares (06/12/2026): quando este aparelho passou da conta antiga (auxiliar 0,5) para os pesos por exercício. As
  // semanas de desafio que começaram antes continuam com a conta antiga (js/challenges.js): nenhum XP ganho some.
  if (!Number.isFinite(s.auxDesde)) s.auxDesde = Date.now();
  return s;
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (looksValid(parsed)) { state = migrate(parsed); save(); return state; }
    }
  } catch (e) { console.warn('Falha ao ler dados locais', e); }
  state = fresh();
  save();
  return state;
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); persistOk = true; }
  catch (e) { persistOk = false; console.warn('Falha ao salvar', e); }
}

export function exportJSON() {
  return JSON.stringify(state, null, 2);
}

/** Valida e substitui o estado. Lança erro com mensagem legível se o arquivo for inválido. */
export function importJSON(text) {
  let parsed;
  try { parsed = JSON.parse(text); } catch { throw new Error('O arquivo não é um JSON válido.'); }
  if (!looksValid(parsed)) throw new Error('Arquivo não reconhecido como backup do Ascent Fitness.');
  state = migrate(parsed);
  save();
  return state;
}

/** Partes do backup que dá para restaurar separadas (campos do estado). O que sobrar vira "Outros dados do app". */
export const BACKUP_GROUPS = [
  { key: 'sessions', label: 'Histórico de treinos', hint: 'todos os treinos feitos, com séries, cargas e recordes, as badges ganhas e a meta de cada semana', fields: ['sessions', 'trash', 'badges', 'goalLog', 'cumes', 'pedras'] }, // cumes: coleção de imagens do Início (docs/rotina-sugerida.md); pedras: pedras do Wod (js/pedras.js)
  { key: 'routines', label: 'Rotinas e agenda da semana', hint: 'rotinas criadas, importadas e Wods, e os dias da agenda', fields: ['routines', 'agenda', 'subida', 'livre'] }, // subida: a rotina sugerida aceita (js/subida.js); livre: treino livre em montagem (25/11/2026)
  { key: 'body', label: 'Corpo, medidas e perfil', hint: 'medidas, pesos, perfil, avatar e calibração do corpo 3D', fields: ['body'] },
  { key: 'challenges', label: 'Desafios da semana', hint: 'desafios guardados por semana', fields: ['challenges', 'auxDesde'] }, // auxDesde: até quando os desafios usam a conta antiga
  { key: 'favnotes', label: 'Favoritos e anotações', hint: 'exercícios favoritos e suas notas', fields: ['fav', 'notes', 'noteLog'] },
  { key: 'settings', label: 'Configurações', hint: 'equipamento, descanso, anilhas, tema e preferências', fields: ['settings'] },
];
const NEVER = new Set(['version', 'active', 'onboarded', 'tour']); // treino em andamento e marcas internas não vão de um aparelho a outro

/** Valida um backup e devolve o que há nele, por parte, sem alterar nada. Lança erro legível se o arquivo não servir. */
export function inspectBackup(text) {
  let parsed;
  try { parsed = JSON.parse(text); } catch { throw new Error('O arquivo não é um JSON válido.'); }
  if (!looksValid(parsed)) throw new Error('Arquivo não reconhecido como backup do Ascent Fitness.');
  const data = migrate(structuredClone(parsed));
  const claimed = new Set(BACKUP_GROUPS.flatMap((g) => g.fields));
  const groups = BACKUP_GROUPS.map((g) => ({ ...g, present: g.fields.some((f) => data[f] != null) }));
  const rest = Object.keys(data).filter((k) => !claimed.has(k) && !NEVER.has(k));
  if (rest.length) groups.push({ key: 'outros', label: 'Outros dados do app', hint: 'o que não cabe nas partes acima', fields: rest, present: true });
  const counts = { sessions: data.sessions?.length || 0, routines: data.routines?.length || 0, measures: data.body?.measures?.length ?? data.body?.history?.length ?? null };
  return { data, groups: groups.filter((g) => g.present), counts };
}

/** Restaura só as partes escolhidas (chaves de BACKUP_GROUPS / "outros"); o resto do app fica como está. */
export function restoreBackup(info, keys) {
  const pick = new Set(keys);
  for (const g of info.groups) {
    if (!pick.has(g.key)) continue;
    for (const f of g.fields) if (info.data[f] !== undefined) state[f] = structuredClone(info.data[f]);
  }
  if (pick.has('routines') || pick.has('outros')) state.agenda = repairAgenda(state.agenda, state.routines);
  save();
  return state;
}

export function reset() {
  state = fresh();
  save();
  return state;
}
