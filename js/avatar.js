// Avatar com as proporções do usuário (funções puras, sem DOM).
//
// Técnica: escala radial. Cada segmento (braço, antebraço, coxa, panturrilha, tórax, pescoço) engrossa ou afina em
// volta do próprio eixo, sem mudar de comprimento. O fator compara a circunferência muscular do usuário (fita menos
// a gordura) com a do modelo, ambas divididas pela altura:
//   k = (C_músculo_usuário / altura_usuário) / (C_modelo / altura_modelo), limitado a [0,60; 1,30].
// O crescimento simulado de cada músculo entra depois, em volta do eixo do próprio músculo: raio ∝ √(1 + G).
// Limites: o modelo é de outra pessoa (écorché de físico atlético, com braços grandes: num homem comum o fator do braço
// fica perto de 0,8), os pontos de fita são aproximados e a forma de cada músculo não muda, só a espessura.
// O limite largo (0,60 a 1,30) cobre do braço fino ao de fisiculturista; a faixa das medidas já barra erro de digitação.
import { latest } from './body.js';

export const K_MIN = 0.6;
export const K_MAX = 1.3;
export const G_MIN = 0.9;
export const G_MAX = 1.3;
const SOURCE_ORDER = ['avaliacao', 'fita', 'outro']; // a bioimpedância não mede circunferência

// segmento -> campo de fita, dobra do próprio local e lado
const SEGMENTS = {
  upperArmR: { field: 'armR', other: 'armL', fold: 'skTriceps' },
  upperArmL: { field: 'armL', other: 'armR', fold: 'skTriceps' },
  forearmR: { field: 'forearmR', other: 'forearmL', fold: null },
  forearmL: { field: 'forearmL', other: 'forearmR', fold: null },
  thighR: { field: 'thighR', other: 'thighL', fold: 'skCoxa' },
  thighL: { field: 'thighL', other: 'thighR', fold: 'skCoxa' },
  calfR: { field: 'calfR', other: 'calfL', fold: null },
  calfL: { field: 'calfL', other: 'calfR', fold: null },
  chest: { field: 'chest', other: null, fold: ['skPeitoral', 'skSubescapular', 'skAxilar'] },
  neck: { field: 'neck', other: null, fold: null },
};
// Locais sem dobra própria: fração da média das dobras dos membros (tríceps e coxa). ESTIMATIVA.
const FOLD_SHARE = { forearmR: 0.6, forearmL: 0.6, calfR: 0.6, calfL: 0.6, neck: 0.4 };

/** Grupo muscular do app -> segmento usado na escala de proporção (null = sem escala de proporção). */
export function segmentOf(group, side) {
  const s = side === 'L' ? 'L' : 'R';
  if (group === 'biceps' || group === 'triceps') return `upperArm${s}`;
  if (group === 'antebraco') return `forearm${s}`;
  if (group === 'quadriceps' || group === 'posterior' || group === 'adutores') return `thigh${s}`;
  if (group === 'panturrilha') return `calf${s}`;
  if (group === 'peito' || group === 'costas' || group === 'trapezio') return 'chest';
  if (group === 'pescoco') return 'neck';
  return null; // ombros, abdômen, lombar, glúteos, abdutores: sem medida confiável (cintura e quadril são quase só gordura)
}

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** Medição mais recente que tem o campo, na ordem de preferência das origens. */
function bestRecord(measures, field) {
  for (const src of SOURCE_ORDER) {
    const p = latest(measures, field, { source: src });
    if (p) return measures.find((m) => m.date === p.date && m.source === src && m.v[field] != null);
  }
  return null;
}

/** Medição de fita mais antiga que tem o campo (a bioimpedância não mede circunferência). */
function oldestRecord(measures, field) {
  const list = measures.filter((m) => SOURCE_ORDER.includes(m.source) && m.v[field] != null);
  return list.length ? list.reduce((a, b) => (b.date < a.date ? b : a)) : null;
}

/**
 * Fatores de proporção por segmento: { seg: { k, cm, source, fat, mirrored, missing, clamped } }.
 * opts.base = medição de referência (a mais antiga de fita, na tela Corpo): o avatar parte dela, e o crescimento
 * simulado leva até a semana escolhida. Local sem medida na referência: o outro lado dela; senão a medição de fita
 * mais antiga que tenha o local. Sem base: a medição mais recente (por origem), como antes.
 */
export function segmentFactors(measures, profile, ref, { base = null } = {}) {
  const out = {};
  const H = profile?.heightCm ? profile.heightCm * 10 : null;
  const pick = (f) => (base ? (base.v[f] != null ? base : oldestRecord(measures, f)) : bestRecord(measures, f));
  for (const [seg, cfg] of Object.entries(SEGMENTS)) {
    let rec; let field = cfg.field; let mirrored = false;
    if (base && base.v[cfg.field] == null && cfg.other && base.v[cfg.other] != null) { rec = base; field = cfg.other; mirrored = true; } else {
      rec = pick(cfg.field);
      if (!rec && cfg.other) { rec = pick(cfg.other); field = cfg.other; mirrored = !!rec; }
    }
    if (ref?.unscaled?.includes(seg)) { out[seg] = { k: 1, unscaled: true }; continue; } // ex.: tórax do corpo feminino
    if (!rec || !H) { out[seg] = { k: 1, missing: true }; continue; }
    const cm = rec.v[field];
    let foldMm = null; let fat = 'sem correção de gordura';
    const folds = Array.isArray(cfg.fold) ? cfg.fold : cfg.fold ? [cfg.fold] : [];
    const own = mean(folds.map((f) => rec.v[f]).filter((x) => x != null));
    if (own != null) { foldMm = own; fat = 'dobra do local'; } else if (FOLD_SHARE[seg]) {
      const limb = mean(['skTriceps', 'skCoxa'].map((f) => rec.v[f]).filter((x) => x != null));
      if (limb != null) { foldMm = limb * FOLD_SHARE[seg]; fat = 'dobra estimada (fração das dobras dos membros)'; }
    }
    const muscleCm = cm - Math.PI * ((foldMm ?? 0) / 10);
    const raw = ((muscleCm * 10) / H) / (ref.girthMm[seg] / ref.statureMm);
    const k = Math.min(K_MAX, Math.max(K_MIN, raw));
    out[seg] = { k, raw, cm, muscleCm, source: rec.source, date: rec.date, fat, mirrored, clamped: k !== raw };
  }
  return out;
}

/** Fator de raio do crescimento simulado entre a âncora e o instante t (área ∝ raio²). */
export function growthRadius(gAnchor, gT) {
  return Math.min(G_MAX, Math.max(G_MIN, Math.sqrt((1 + gT) / (1 + gAnchor))));
}

/** Peso de cada grupo muscular pelo volume medido no modelo (para somar ganhos por músculo). */
export function muscleWeights(ref) {
  const tot = Object.values(ref.volumeMl).reduce((a, b) => a + b, 0);
  return Object.fromEntries(Object.entries(ref.volumeMl).map(([g, v]) => [g, v / tot]));
}
