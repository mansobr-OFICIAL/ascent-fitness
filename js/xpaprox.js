// XP aproximado de um treino feito até o fim: estimativa, nunca gravada; as regras são as de js/gamify.js, chamadas numa
// sessão simulada (desenho de 04/12/2026). Funções puras, sem DOM; não muda as entradas nem o histórico que recebe.
// Fica de fora o que não dá para prever: recordes, recorde do Wod, meta superada, Vias clássicas e desafios.
import { xpBreakdown, wodConcluidos, goalBonuses } from './gamify.js';
import { BY_ID } from './data.js';

// Rodadas estimadas do AMRAP: os mesmos 45 s por exercício da duração estimada do Wod (WOD.estimateMin).
const SEG_EXERCICIO = 45;
// Cardio com meta de distância e sem tempo: 6 min por km (360 s), como CD.estimateMin.
const SEG_KM = 360;

const vazio = (r) => r === '' || r == null;

/** Fim de cada tipo de Wod, como o Valendo grava quando o treino vai até o fim. */
function fimDe(wod, R) {
  if (wod.kind === 'emom') return { total: 1, ok: 1 };
  if (wod.kind === 'amrap') return { complete: true, score: { rounds: R, reps: 0 } };
  if (wod.kind === 'cardio') return {};
  return { total: 1 };
}

/**
 * Sessão simulada do treino feito até o fim: cópia das entradas com todas as séries feitas; a série de exercício de tempo
 * sem tempo recebe a meta (`goalSec`) ou 6 min por km. Com `wod`, o Valendo (`sig`) e o fim do tipo; no AMRAP, cada linha
 * repetida nas rodadas estimadas, max(1, floor(duração ÷ (45 s × exercícios))).
 */
export function simulada(entries, wod, now) {
  const R = wod?.kind === 'amrap' ? Math.max(1, Math.floor((+wod.duration || 0) / (SEG_EXERCICIO * entries.length))) : 1;
  const sim = structuredClone(entries).map((e) => {
    const time = !!BY_ID[e.ex]?.time;
    const sets = e.sets.map((x) => ({ ...x, done: true, ...(time && vazio(x.r) ? { r: +x.goalSec || (+x.goalKm || +x.km || 0) * SEG_KM } : {}) }));
    return { ...e, sets: wod?.kind === 'amrap' && sets.length ? Array.from({ length: R }, (_, i) => structuredClone(sets[i % sets.length])) : sets };
  });
  return { date: now, entries: sim, ...(wod ? { wod: { ...wod, sig: 'aprox', ...fimDe(wod, R) } } : {}) };
}

/**
 * XP aproximado do treino feito até o fim: o xpBreakdown da sessão simulada sem recorde, sem recorde do Wod, sem meta
 * superada e sem Via; o "Wod concluído" só se ela for o primeiro Wod concluído do dia junto com `sessions`. Com `goal`
 * (o card do treino de hoje), mais a meta da semana quando este treino a completa.
 */
export function xpAprox(entries, wod, sessions, { goal = null, now = Date.now() } = {}) {
  const sim = simulada(entries, wod, now); const todas = [...sessions, sim];
  const b = xpBreakdown(sim, 0, false, [], { done: wodConcluidos(todas).has(sim) });
  const meta = goal == null ? 0 : goalBonuses(todas, goal).filter((g) => g.session === sim).reduce((t, g) => t + g.xp, 0);
  return b.total + meta;
}

/** Arredonda à dezena, para o "cerca de". */
export const cerca = (n) => Math.round(n / 10) * 10;
