// Medidas corporais (funções puras, sem DOM): campos, validação, histórico e séries por origem.
// Regra de qualidade: tendência só dentro da mesma origem (instrumento/avaliador). Origens diferentes nunca
// viram uma linha só, porque cada uma usa pontos e métodos diferentes.

import { nomeOk, telefoneOk, telefoneLimpo, emailOk, emailLimpo, ERRO } from './uso.js';

export const SOURCES = {
  avaliacao: 'Avaliação profissional (dobras e fita)',
  inbody: 'Bioimpedância (InBody)',
  fita: 'Fita própria',
  outro: 'Outro',
};

export const GROUPS = {
  geral: 'Geral',
  circ: 'Circunferências (cm)',
  dobra: 'Dobras cutâneas (mm)',
  inbody: 'Bioimpedância: massa magra por segmento (kg)',
};

const F = (k, label, unit, group, min, max, hint = '') => ({ k, label, unit, group, min, max, hint });
// Faixas largas: servem só para pegar erro de digitação (ex.: 1010 em vez de 101).
export const FIELDS = [
  F('weight', 'Peso', 'kg', 'geral', 30, 250),
  F('bf', 'Gordura corporal', '%', 'geral', 3, 60, 'Anote só o valor do instrumento desta origem'),
  F('smm', 'Massa muscular esquelética', 'kg', 'inbody', 10, 80),
  F('neck', 'Pescoço', 'cm', 'circ', 20, 70),
  F('shoulders', 'Ombros', 'cm', 'circ', 70, 180),
  F('chest', 'Peito', 'cm', 'circ', 60, 180),
  F('waist', 'Cintura', 'cm', 'circ', 50, 180, 'Menor circunferência entre costelas e umbigo'),
  F('abdomen', 'Abdômen', 'cm', 'circ', 50, 180, 'Na altura do umbigo'),
  F('flank', 'Flanco', 'cm', 'circ', 50, 180),
  F('hip', 'Quadril', 'cm', 'circ', 60, 180),
  F('armR', 'Braço direito relaxado', 'cm', 'circ', 15, 70),
  F('armL', 'Braço esquerdo relaxado', 'cm', 'circ', 15, 70),
  F('armFlexR', 'Braço direito contraído', 'cm', 'circ', 15, 75),
  F('armFlexL', 'Braço esquerdo contraído', 'cm', 'circ', 15, 75),
  F('forearmR', 'Antebraço direito', 'cm', 'circ', 15, 60),
  F('forearmL', 'Antebraço esquerdo', 'cm', 'circ', 15, 60),
  F('thighR', 'Coxa direita', 'cm', 'circ', 30, 100, 'Ponto médio da coxa'),
  F('thighL', 'Coxa esquerda', 'cm', 'circ', 30, 100, 'Ponto médio da coxa'),
  F('thighProxR', 'Coxa proximal direita', 'cm', 'circ', 30, 110, 'Logo abaixo da prega glútea'),
  F('thighProxL', 'Coxa proximal esquerda', 'cm', 'circ', 30, 110, 'Logo abaixo da prega glútea'),
  F('calfR', 'Panturrilha direita', 'cm', 'circ', 20, 70),
  F('calfL', 'Panturrilha esquerda', 'cm', 'circ', 20, 70),
  F('skPeitoral', 'Peitoral', 'mm', 'dobra', 2, 80),
  F('skAxilar', 'Axilar média', 'mm', 'dobra', 2, 80),
  F('skTriceps', 'Tríceps', 'mm', 'dobra', 2, 80),
  F('skSubescapular', 'Subescapular', 'mm', 'dobra', 2, 80),
  F('skAbdominal', 'Abdominal', 'mm', 'dobra', 2, 80),
  F('skSuprailiaca', 'Suprailíaca', 'mm', 'dobra', 2, 80),
  F('skCoxa', 'Coxa', 'mm', 'dobra', 2, 80),
  F('leanArmR', 'Braço direito', 'kg', 'inbody', 0.5, 15),
  F('leanArmL', 'Braço esquerdo', 'kg', 'inbody', 0.5, 15),
  F('leanTrunk', 'Tronco', 'kg', 'inbody', 10, 70),
  F('leanLegR', 'Perna direita', 'kg', 'inbody', 3, 30),
  F('leanLegL', 'Perna esquerda', 'kg', 'inbody', 3, 30),
];
export const FIELD = Object.fromEntries(FIELDS.map((f) => [f.k, f]));

export const GOALS = { hipertrofia: 'Hipertrofia', recomposicao: 'Recomposição', definicao: 'Definição' };

export const PROTOCOL = [
  'Mesma hora, de manhã, em jejum, depois de ir ao banheiro e antes de treinar.',
  'Sem treino forte nas 24 h anteriores e sem álcool na véspera (a água do corpo muda a bioimpedância).',
  'Fita no mesmo ponto anatômico, músculo relaxado, sem apertar a pele; duas leituras e anote a média.',
  'De preferência a mesma pessoa medindo; troque de avaliador só registrando como outra origem.',
  'Repita a cada 4 semanas. Mudanças menores que 1 cm entre duas medições de fita podem ser só erro de medida.',
];

const toNum = (v) => {
  if (v == null) return NaN;
  const t = String(v).trim().replace(',', '.');
  return t === '' ? NaN : Number(t);
};
const blank = (v) => v == null || String(v).trim() === '';

/** 'AAAA-MM-DD' -> timestamp ao meio-dia local (evita trocar de dia com fuso). */
export function parseDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim());
  if (!m) return NaN;
  const d = new Date(+m[1], +m[2] - 1, +m[3], 12);
  return d.getMonth() === +m[2] - 1 ? d.getTime() : NaN;
}
export function dateInput(t) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Último instante do dia local de `t`. */
export function endOfDay(t) {
  const d = new Date(t); d.setHours(23, 59, 59, 999);
  return d.getTime();
}

const newId = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

/**
 * Converte o formulário (strings) numa medição. Retorna { value, errors }; value = null se houver erro.
 * errors._ = erro geral (ex.: ficha sem nenhum número).
 */
export function parseMeasure(input, makeId = newId, now = Date.now()) {
  const errors = {};
  const date = parseDate(input.date);
  if (!Number.isFinite(date)) errors.date = 'Informe a data.';
  else if (date > endOfDay(now)) errors.date = 'A data não pode ser depois de hoje.'; // antes de hoje pode (retroativa)
  if (!SOURCES[input.source]) errors.source = 'Escolha a origem da medida.';
  const v = {};
  for (const f of FIELDS) {
    if (blank(input[f.k])) continue;
    const n = toNum(input[f.k]);
    if (!Number.isFinite(n)) errors[f.k] = 'Número inválido.';
    else if (n < f.min || n > f.max) errors[f.k] = `Fora da faixa (${f.min} a ${f.max} ${f.unit}).`;
    else v[f.k] = Math.round(n * 100) / 100;
  }
  if (!Object.keys(v).length && !Object.keys(errors).some((k) => FIELD[k])) errors._ = 'Preencha pelo menos uma medida.';
  if (Object.keys(errors).length) return { value: null, errors };
  const note = String(input.note || '').trim().slice(0, 300);
  return { value: { id: input.id || makeId(), date, source: input.source, v, ...(note ? { note } : {}) }, errors };
}

/**
 * Perfil do formulário. `obrigatorios` (27/11/2026): com o envio de dados de uso ligado, nome, telefone e e-mail não podem ficar vazios
 * nem inválidos (o André os recebe na planilha); desligado, continuam opcionais. Telefone vira só dígitos e e-mail vai em minúsculas.
 */
export function parseProfile(input, { obrigatorios = false } = {}) {
  const errors = {};
  const out = {};
  // nome e "como quer ser chamado" (22/11/2026): texto livre, opcional; o Início cumprimenta pelo segundo
  for (const [k, max] of [['name', 40], ['nick', 20]]) { const t = String(input[k] ?? '').trim().replace(/\s+/g, ' ').slice(0, max); if (t) out[k] = t; }
  if (obrigatorios && !nomeOk(out.name)) errors.name = ERRO.nome;
  if (!blank(input.phone)) { if (telefoneOk(input.phone)) out.phone = telefoneLimpo(input.phone); else errors.phone = ERRO.telefone; } else if (obrigatorios) errors.phone = ERRO.telefone;
  if (!blank(input.email)) { if (emailOk(input.email)) out.email = emailLimpo(input.email); else errors.email = ERRO.email; } else if (obrigatorios) errors.email = ERRO.email;
  const h = toNum(input.heightCm);
  if (!blank(input.heightCm)) { if (Number.isFinite(h) && h >= 120 && h <= 230) out.heightCm = h; else errors.heightCm = 'Altura entre 120 e 230 cm.'; }
  const y = toNum(input.birthYear);
  const year = new Date().getFullYear();
  if (!blank(input.birthYear)) { if (Number.isInteger(y) && y >= year - 100 && y <= year - 10) out.birthYear = y; else errors.birthYear = 'Ano de nascimento inválido.'; }
  if (input.sex === 'M' || input.sex === 'F') out.sex = input.sex;
  if (GOALS[input.goal]) out.goal = input.goal;
  if (!blank(input.trainingSince)) {
    const t = parseDate(input.trainingSince);
    if (Number.isFinite(t)) out.trainingSince = t; else errors.trainingSince = 'Data inválida.';
  }
  return { value: Object.keys(errors).length ? null : out, errors };
}

/** Como chamar a pessoa: o que ela escolheu ("como quer ser chamado"); sem isso, o primeiro nome; sem nome, ''. */
export const callName = (p) => String(p?.nick || '').trim() || String(p?.name || '').trim().split(/\s+/)[0] || '';

export const defaultBody = () => ({ profile: { goal: 'hipertrofia' }, measures: [] });

/** Garante o formato de `body` (dados vindos de backup podem estar incompletos). */
export function repairBody(b) {
  const out = b && typeof b === 'object' ? b : defaultBody();
  if (!out.profile || typeof out.profile !== 'object') out.profile = {};
  if (!GOALS[out.profile.goal]) out.profile.goal = 'hipertrofia';
  if (!Array.isArray(out.measures)) out.measures = [];
  // nada é apagado: medição ilegível vai para `rejected` (continua no backup) em vez de quebrar a tela
  const ok = (m) => m && typeof m === 'object' && Number.isFinite(m.date) && m.v && typeof m.v === 'object';
  const bad = out.measures.filter((m) => !ok(m));
  if (bad.length) out.rejected = [...(Array.isArray(out.rejected) ? out.rejected : []), ...bad];
  out.measures = out.measures.filter(ok).map((m) => (SOURCES[m.source] ? m : { ...m, source: 'outro' }));
  return out;
}

export function upsertMeasure(list, m) {
  return [...list.filter((x) => x.id !== m.id), m].sort((a, b) => a.date - b.date);
}
export const removeMeasure = (list, id) => list.filter((x) => x.id !== id);

/** Pontos {date, v, source} de um campo, em ordem de data; `source` filtra uma origem. */
export function series(list, key, source = null) {
  return list.filter((m) => m.v[key] != null && (!source || m.source === source))
    .sort((a, b) => a.date - b.date)
    .map((m) => ({ date: m.date, v: m.v[key], source: m.source }));
}

/** Último valor de um campo (opcionalmente de uma origem e até uma data). */
export function latest(list, key, { source = null, before = Infinity } = {}) {
  const s = series(list, key, source).filter((p) => p.date <= before);
  return s.length ? s[s.length - 1] : null;
}
