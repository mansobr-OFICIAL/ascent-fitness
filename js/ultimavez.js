// "Última vez" de um exercício: quando foi e como foi, no lugar dos pontinhos de nível (pedido do André, 13/11/2026).
// Funções puras (sem DOM), usadas nas linhas do treino e das listas.

const day0 = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

/** "hoje", "ontem", "há 5 dias", "há 3 sem", "há 2 meses" (por dia de calendário). */
export function ago(date, now = Date.now()) {
  const d = Math.max(0, Math.round((day0(now) - day0(date)) / 86400000));
  if (d === 0) return 'hoje';
  if (d === 1) return 'ontem';
  if (d < 14) return `há ${d} dias`;
  if (d < 60) return `há ${Math.floor(d / 7)} sem`;
  return `há ${Math.floor(d / 30)} ${Math.floor(d / 30) === 1 ? 'mês' : 'meses'}`;
}

const num = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;

/** "3 × 12 · 20 kg" (carga e reps da série mais pesada), "3 × 0:30" (tempo) ou "5 km" (cardio com distância). */
export function summary(sets, ex = {}) {
  const work = (sets || []).filter((s) => s && !s.warm && s.done !== false && +s.r > 0);
  if (!work.length) return '';
  const km = work.reduce((n, s) => n + (+s.km > 0 ? +s.km : 0), 0);
  if (ex.km && km > 0) return `${num(km)} km`;
  const top = work.reduce((b, s) => ((+s.w || 0) > (+b.w || 0) ? s : b), work[0]);
  if (ex.time) return `${work.length} × ${mmss(+top.r)}`;
  const w = +top.w || 0;
  return `${work.length} × ${Math.round(+top.r)}${w > 0 ? ` · ${num(w)} kg` : ''}`;
}

/** Mapa exercício -> { date, sets } do treino mais recente em que foi feito (só séries de trabalho concluídas). */
export function lastMap(sessions) {
  const out = new Map();
  for (const s of [...sessions].sort((a, b) => b.date - a.date)) {
    for (const en of s.entries || []) {
      if (out.has(en.ex)) continue;
      const sets = (en.sets || []).filter((x) => x.done && !x.warm && +x.r > 0 && (+x.w >= 0 || x.w === '' || x.w == null));
      if (sets.length) out.set(en.ex, { date: s.date, sets });
    }
  }
  return out;
}

/** Texto da linha: "há 5 dias · 3 × 12 · 20 kg" ou "primeira vez". */
export function lastText(rec, ex = {}, now = Date.now()) {
  if (!rec) return 'primeira vez';
  const sm = summary(rec.sets, ex);
  return sm ? `${ago(rec.date, now)} · ${sm}` : ago(rec.date, now);
}

/** Exercício de tempo ou distância (cardio, prancha): a dica não fala de kg, reps nem pino. */
export const isTimed = (ex) => !!(ex && (ex.time || ex.km));

/**
 * Melhor série da última vez de um exercício de tempo/distância, em palavras de cardio:
 * "20:00 · 8 km · ritmo 2:30/km" (com km), "1:30" (só tempo) ou "8 km" (só distância). '' sem série válida.
 */
export function cardioLast(sets, ex = {}) {
  const work = (sets || []).filter((s) => s && !s.warm && s.done !== false && (+s.r > 0 || +s.km > 0));
  if (!work.length) return '';
  const top = work.reduce((b, s) => ((ex.km ? +s.km || 0 : +s.r || 0) > (ex.km ? +b.km || 0 : +b.r || 0) ? s : b), work[0]);
  const sec = +top.r > 0 ? +top.r : 0; const km = +top.km > 0 ? +top.km : 0;
  const parts = [];
  if (sec) parts.push(mmss(sec));
  if (km) parts.push(`${num(km)} km`);
  if (sec && km) parts.push(`ritmo ${mmss(sec / km)}/km`);
  return parts.join(' · ');
}
