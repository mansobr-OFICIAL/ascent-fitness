// Fase 2: o corpo reflete o progresso real (funções puras, sem DOM). Tudo é derivado do histórico; o único dado
// guardado é o acabamento escolhido (settings.bodySkin). Nada aqui muda a forma do corpo (isso é do "Meu corpo"):
// só cor, brilho (emissão), acabamento do material e luz.
// Os números são escolhas de design, não ciência.
import { muscleSets } from './engine.js';
import { weekStart, XP_RULES } from './gamify.js';
import { treinoCount } from './series.js';

const DAY = 86400000;

/* ---------- A. brilho pelo volume das últimas 4 semanas ---------- */

export const VOLUME_WINDOW_DAYS = 28;
// Séries (principal = 1, auxiliar = 0,5; aquecimento não conta) em 28 dias para entrar em cada faixa 1..5.
// Referência usada: 10 a 20 séries semanais por músculo para hipertrofia; a faixa 5 (34+) é ~8 ou mais por semana.
export const VOLUME_BANDS = [1, 6, 14, 24, 34];
export const VOLUME_BAND_LABELS = ['nenhuma ou quase', 'até ~6 séries', '~6 a 14', '~14 a 24', '~24 a 34', '34 ou mais (~8+ por semana)'];
export const volumeTier = (sets) => VOLUME_BANDS.filter((b) => sets >= b).length;

/** { músculo: { sets, tier } } com as séries dos últimos 28 dias até `now`. */
export function volumeTiers(sessions, exercises, now = Date.now(), days = VOLUME_WINDOW_DAYS) {
  const recent = (sessions || []).filter((s) => s.date > now - days * DAY && s.date <= now);
  const sets = muscleSets(recent, exercises);
  const out = {};
  for (const [m, n] of Object.entries(sets)) out[m] = { sets: Math.round(n * 10) / 10, tier: volumeTier(n) };
  return out;
}

const hex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const parse = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
// Faixa de volume 0..5 -> posição na rampa de calor do acabamento (a mesma do mapa de calor do Resumo:
// claro, amarelo, laranja, vermelho; nos metálicos, prata, rosa e rubi). A faixa 0 fica na cor de base.
const GLOW_HEAT = [0, 0.2, 0.4, 0.6, 0.8, 1];
const GLOW_EMIT = [0, 0, 0.03, 0.08, 0.14, 0.2];

/** Cor e brilho de cada faixa pela rampa de calor do acabamento: { músculo: { color, emit } } (faixa 0 fica de fora). */
export function glowMap(tiers, skin = SKINS.gesso) {
  const out = {};
  for (const [m, { tier }] of Object.entries(tiers)) if (tier > 0) out[m] = { color: heatColor(GLOW_HEAT[tier], skin), emit: GLOW_EMIT[tier] };
  return out;
}
export const glowLegend = (skin = SKINS.gesso) => GLOW_HEAT.map((t) => (t ? heatColor(t, skin) : skin.base));

/* ---------- B. aura pelo nível ---------- */

// `level` = nível em que a aura chega: 5, 11, 18 e 25 (números do André, 21/11/2026), que na tabela de níveis são
// 1, 3, 6 e 10 meses de quem treina 3 vezes por semana. A aura é prêmio de nível e nunca se perde (o acabamento, sim:
// ver a parte C).
// `levels` (texto da legenda, "4 a 6") sai dos níveis, para não ficar errado quando a tabela mudar.
export const AURAS = [
  { tier: 0, name: 'sem aura', color: null, level: 1 },
  { tier: 1, name: 'verde', color: '#c6ff3d', level: 5 },
  { tier: 2, name: 'dourada', color: '#ffd23d', level: 11 },
  { tier: 3, name: 'laranja', color: '#ff5a1f', level: 18 },
  { tier: 4, name: 'azul-gelo', color: '#9fd8ff', level: 25, breath: true }, // brilho que respira (17/11/2026)
].map((a, i, all) => ({ ...a, levels: all[i + 1] ? `${a.level} a ${all[i + 1].level - 1}` : `${a.level} em diante` }));
/** Aura do nível: a mais alta cujo nível já foi alcançado. */
export const auraOf = (level) => AURAS.filter((a) => a.level <= Math.max(1, +level || 1)).pop();
/** Auras liberadas no nível dado (a "sem aura" sempre). Escolha da aura: pedido do André, 18/11/2026. */
export const unlockedAuras = (level) => AURAS.filter((a) => a.tier <= auraOf(+level || 1).tier);
/**
 * Aura em uso (`choice` = settings.bodyAura, o tier escolhido): a escolhida, se o nível ainda a libera; sem escolha
 * (ou travada), a do nível, que sobe sozinha quando o nível dela chega.
 */
export function currentAura(choice, level) {
  const max = auraOf(+level || 1).tier;
  return Number.isInteger(choice) && choice >= 0 && choice <= max ? AURAS[choice] : AURAS[max];
}

/* ---------- C. acabamentos pela frequência de treino (decisão do André, 21/11/2026) ----------
   Antes (14/11/2026) vinham do nível. Agora o acabamento do avatar é o retrato da constância: sobe com semanas
   seguidas de treino e só se perde com várias semanas seguidas sem treino. Só ele cai; nível, aura e badges nunca
   caem. Tudo sai do histórico (skinStatus): nada novo é guardado. */

// heat: cores do mapa de calor (frio → quente) e rec: cores da recuperação, legíveis sobre cada acabamento.
// Nos metálicos (bronze e ouro) amarelo e laranja somem na pele: prata, rosa e rubi (escolha do usuário em 11/11/2026).
const HEAT_STD = { heat: ['#ececf4', '#ffe078', '#ff8c3c', '#eb1e1e'], rec: { tired: '#ff3d2e', recovering: '#ffb23d' }, hot: '#ff5a1f', hot2: '#ffa680' };
const HEAT_METAL = { heat: ['#e9eef6', '#ff9ccb', '#ff4fa0', '#e0102a'], rec: { tired: '#e0102a', recovering: '#ff4fa0' }, hot: '#e0102a', hot2: '#ff4fa0' };
// `weeks` = semanas de treino seguidas, contadas depois do acabamento anterior, para ganhar este
// (4, mais 4, mais 5, mais 6: 19 semanas do Gesso ao Adamantium; números do André, 21/11/2026).
// `drop` = semanas SEGUIDAS sem treino para perder este acabamento e voltar ao anterior. Palavras do André (21/11/2026):
// "Para sair do adamantium, bastam 2 semanas, para cair do ouro, 3 semanas, para cair do bronze, 4 semanas e para cair
// do grafite, 5 semanas." Quanto mais alto, mais fácil de perder.
// Adamantium = "Aço azulado" (opção C, escolhida pelo André em 14/11/2026): metal platinado frio, um pouco fosco.
export const SKINS = {
  gesso: { id: 'gesso', nome: 'Gesso', base: '#e4e0da', metal: 0, rough: 0.5, env: null, weeks: 0, drop: 0, ...HEAT_STD },
  grafite: { id: 'grafite', nome: 'Grafite', base: '#4a4e55', metal: 0.15, rough: 0.45, env: null, weeks: 4, drop: 5, ...HEAT_STD },
  bronze: { id: 'bronze', nome: 'Bronze', base: '#b8804a', metal: 0.7, rough: 0.32, env: ['#ffd9a8', 0.6], weeks: 4, drop: 4, ...HEAT_METAL },
  ouro: { id: 'ouro', nome: 'Ouro', base: '#e2b64a', metal: 0.85, rough: 0.25, env: ['#fff1c4', 0.7], weeks: 5, drop: 3, ...HEAT_METAL },
  adamantium: { id: 'adamantium', nome: 'Adamantium', base: '#aab6c6', metal: 0.95, rough: 0.36, env: ['#cfe0ff', 0.75], weeks: 6, drop: 2, ...HEAT_METAL },
};
export const SKIN_ORDER = ['gesso', 'grafite', 'bronze', 'ouro', 'adamantium'];
/** Dias com treino (3 ou mais séries) para a semana contar: a mesma régua das badges de semanas (badges.RULES.weekDays). */
export const SKIN_WEEK_DAYS = 3;

const dayOf = (t) => new Date(t).setHours(0, 0, 0, 0);
const nextWeek = (k) => weekStart(k + 10 * DAY); // quinta da semana seguinte → a segunda dela (não depende de horário de verão)

/**
 * Acabamento do avatar pelo histórico, semana a semana (segunda a domingo), desde a semana do primeiro treino:
 * - semana com SKIN_WEEK_DAYS dias de treino ou mais conta 1; juntando as `weeks` do próximo acabamento, sobe para ele
 *   e a contagem recomeça do zero;
 * - semana FECHADA sem isso: a contagem para o próximo volta a zero, mas o acabamento fica. Ele só se perde com `drop`
 *   semanas dessas SEGUIDAS (Adamantium 2, Ouro 3, Bronze 4, Grafite 5); aí desce um e a contagem das semanas sem
 *   treino recomeça. Uma semana de treino no meio também zera essa contagem;
 * - a semana em andamento sobe na hora em que fecha os dias, mas só pesa contra quando termina.
 * Devolve { tier (0 a 4), skin, next (ou null), run e need (semanas feitas e pedidas para o próximo; no último, `run` =
 * semanas de treino seguidas com ele), bad e drop (semanas seguidas sem treino já fechadas e quantas tiram este
 * acabamento), weekDays, weekOk, missing (dias que faltam nesta semana), daysLeft (dias da semana ainda sem treino,
 * contando hoje), canSave (ainda dá para fechar a semana), risk (esta semana, se fechar sem treino, tira o
 * acabamento), resets (esta semana, se fechar sem treino, zera semanas já contadas), lastUp ({ week, tier }),
 * lastDrop ({ week, tier, weeks }) e lastReset ({ week, lost: semanas que foram zeradas }) }.
 */
export function skinStatus(sessions, now = Date.now()) {
  const days = new Map(); // segunda-feira → Set dos dias com treino válido
  for (const s of sessions || []) {
    if (!Number.isFinite(s?.date) || treinoCount(s) < XP_RULES.minSets) continue;
    const k = weekStart(s.date); if (!days.has(k)) days.set(k, new Set());
    days.get(k).add(dayOf(s.date));
  }
  const n = (k) => days.get(k)?.size || 0;
  const cur = weekStart(now); const top = SKIN_ORDER.length - 1;
  let tier = 0; let run = 0; let bad = 0; let lastUp = null; let lastDrop = null; let lastReset = null;
  for (let k = days.size ? Math.min(...days.keys()) : cur + 1; k <= cur; k = nextWeek(k)) {
    if (n(k) >= SKIN_WEEK_DAYS) {
      run++; bad = 0;
      if (tier < top && run >= SKINS[SKIN_ORDER[tier + 1]].weeks) { tier++; run = 0; lastUp = { week: k, tier }; }
    } else if (k < cur) {
      if (run > 0) lastReset = { week: k, lost: run };
      run = 0;
      if (tier > 0 && ++bad >= SKINS[SKIN_ORDER[tier]].drop) { lastDrop = { week: k, tier: tier - 1, weeks: bad }; tier--; bad = 0; }
    }
  }
  const weekDays = n(cur); const weekOk = weekDays >= SKIN_WEEK_DAYS; const missing = Math.max(0, SKIN_WEEK_DAYS - weekDays);
  const today = dayOf(now); const daysLeft = Math.max(0, Math.round((nextWeek(cur) - today) / DAY) - (days.get(cur)?.has(today) ? 1 : 0));
  const next = tier < top ? SKINS[SKIN_ORDER[tier + 1]] : null;
  const skin = SKINS[SKIN_ORDER[tier]];
  return { tier, skin, next, run, need: next ? next.weeks : 0, bad, drop: skin.drop, weekDays, weekOk, missing, daysLeft,
    canSave: missing <= daysLeft, risk: tier > 0 && !weekOk && bad + 1 >= skin.drop, resets: !weekOk && run > 0 && tier < top, lastUp, lastDrop, lastReset };
}

/** Acabamentos que você tem agora: do Gesso até a etapa `tier` (skinStatus). */
export function unlockedSkins(tier) {
  return SKIN_ORDER.slice(0, Math.max(0, Math.min(SKIN_ORDER.length - 1, Math.floor(+tier) || 0)) + 1);
}
/**
 * Acabamento em uso no avatar (`choice` = settings.bodySkin). A troca é sempre de quem usa (André, 21/11/2026): vale
 * o escolhido, se você ainda o tem; sem escolha nenhuma, o Gesso (ganhar um acabamento não muda o avatar sozinho);
 * escolhido e perdido, o mais alto que você tem (e ele volta sozinho quando for reconquistado).
 */
export function currentSkin(choice, tier) {
  const open = unlockedSkins(tier);
  if (open.includes(choice)) return SKINS[choice];
  return SKINS[Object.hasOwn(SKINS, choice) ? open[open.length - 1] : 'gesso'];
}
/** Nível que libera os nomes de guerreiros e mitologia (conjunto B): 10, decisão do André em 21/11/2026 (antes saía junto com o Ouro). */
export const TITLE_B_LEVEL = 10;
export const titleSetLevel = (id) => (id === 'b' ? TITLE_B_LEVEL : 1);
/** Conjunto de nomes em uso (`choice` = settings.levelNames): o B, se escolhido e liberado; senão o A. */
export const currentTitleSet = (choice, level) => (choice === 'b' && (+level || 1) >= titleSetLevel('b') ? 'b' : 'a');
/** O que cada nível de prêmio libera, para a tabela de níveis: { nível: { aura?, names? } }. O acabamento não entra: vem da frequência. */
export function levelPrizes() {
  const out = {};
  for (const a of AURAS) if (a.tier > 0) out[a.level] = { aura: a };
  out[TITLE_B_LEVEL] = { ...out[TITLE_B_LEVEL], names: true };
  return out;
}

/**
 * Rampa de calor do acabamento: começa na própria cor do corpo (o músculo pouco trabalhado fica quase "transparente",
 * igual aos não trabalhados) e ganha a cor da rampa até a mais forte (pedido do André, 12/11/2026; antes começava
 * num branco fixo, que destoava no bronze e no ouro).
 */
export const heatRamp = (skin = SKINS.gesso) => [skin.base, ...skin.heat.slice(1)];

/** Mapa de calor 0..1 com a paleta do acabamento (0 ou ausente = cor neutra do app). */
export function heatColor(v, skin = SKINS.gesso) {
  if (!(v > 0)) return 'var(--mzero)';
  const ramp = heatRamp(skin);
  const stops = ramp.map((h, i, a) => [i / (a.length - 1), parse(h)]);
  const t = Math.max(0, Math.min(1, v));
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) { const [t0, a] = stops[i - 1]; const [t1, b] = stops[i]; return hex(mix(a, b, (t - t0) / (t1 - t0))); }
  }
  return ramp[ramp.length - 1];
}

/** Mistura duas cores #rrggbb (0 = a, 1 = b). */
export const mixHex = (a, b, t) => hex(mix(parse(a), parse(b), Math.max(0, Math.min(1, t))));

/** Cor da recuperação por estado ('tired' | 'recovering' | 'fresh'); descansado fica na cor do acabamento. */
export const recoveryColor = (state, skin = SKINS.gesso) => (state === 'fresh' ? skin.base : skin.rec[state]);

/**
 * Cor contínua da recuperação para o corpo: descansado (85% ou mais) na cor do acabamento; recuperando ganha a cor
 * aos poucos (35% da cor em 84%, cor cheia em 40%); cansado (abaixo de 40%) na cor cheia. Mesmos limites de
 * engine.recoveryState.
 */
export function recoveryFill(pct, skin = SKINS.gesso) {
  const p = Math.max(0, Math.min(100, Number.isFinite(pct) ? pct : 100));
  if (p >= 85) return skin.base;
  if (p < 40) return skin.rec.tired;
  return mixHex(skin.base, skin.rec.recovering, 0.35 + 0.65 * ((85 - p) / 45));
}

/* ---------- D. pulso ao finalizar ---------- */

/** Músculos trabalhados numa sessão (séries de trabalho; auxiliar conta), do mais ao menos trabalhado. */
export function pulseMuscles(session, exercises) {
  const sets = muscleSets([session], exercises);
  return Object.entries(sets).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([m]) => m);
}

/* ---------- E. comemoração ao fechar um exercício ---------- */

/** A série `si` acabou de fechar o exercício: é de trabalho, está feita e todas as séries de trabalho estão feitas. */
export function closesExercise(entry, si) {
  const s = entry?.sets?.[si];
  if (!s || !s.done || s.warm) return false;
  return entry.sets.filter((x) => !x.warm && !x.skip).every((x) => x.done);
}

/**
 * Exercício atual do treino em andamento (para reabrir o app nele): o último com alguma série feita;
 * se ele já está completo e há um próximo, o próximo. Sem nenhuma série feita, o primeiro.
 */
export function currentEntry(entries) {
  const list = entries || [];
  let k = -1;
  list.forEach((e, i) => { if ((e.sets || []).some((x) => x.done)) k = i; });
  if (k < 0) return 0;
  const work = list[k].sets.filter((x) => !x.warm);
  return work.length && work.every((x) => x.done) && k + 1 < list.length ? k + 1 : k;
}
