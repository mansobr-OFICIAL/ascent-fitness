// Placar do Cardio (pedido do André, 14/11/2026; critério aceito por ele): recorde POR BLOCO, só contra blocos com a mesma
// configuração (mesmo exercício, mesma meta e mesmo valor da meta), sem XP (o XP do cardio depende da conversa de gamificação).
//   - Meta de TEMPO (ex.: esteira 20 min): vence quem faz MAIS KM no tempo.
//   - Meta de DISTÂNCIA (ex.: corrida 5 km): vence quem faz em MENOS TEMPO (melhor ritmo).
// Só valem blocos que cumpriram a meta (tempo feito >= meta, ou distância feita >= meta) e têm o outro número preenchido
// (km no bloco de tempo; segundos no de distância). Bloco livre não tem placar. A primeira vez não é recorde: vira a marca a bater.
// Nada novo é guardado: o placar é recalculado dos blocos salvos em `sessao.wod.blocks` (excluir um treino muda o placar).
import { BY_ID } from './data.js';

const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.max(0, Math.floor(sec % 60))).padStart(2, '0')}`;
const kmText = (v) => `${Math.round(+v * 100) / 100}`.replace('.', ',');
const fdate = (t) => new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

/** Chave da configuração do bloco (exercício + meta + valor), ou null se o bloco é livre. Aceita bloco salvo ou item da rotina. */
export function blockKey(b) {
  if (!b || !b.ex) return null;
  if (b.goal === 'time' && b.t > 0) return `${b.ex}|time|${Math.round(b.t)}`;
  if (b.goal === 'km' && b.km > 0) return `${b.ex}|km|${Math.round(b.km * 100) / 100}`;
  return null;
}

/** Resultado comparável do bloco salvo: { k: 'dist', v: km } (meta de tempo) ou { k: 'time', v: segundos } (meta de distância); null se não vale. */
export function blockScore(b) {
  const key = blockKey(b); if (!key) return null;
  const sec = Math.round(+b.sec) || 0; const dist = Math.round((+b.dist || 0) * 100) / 100;
  if (b.goal === 'time') return sec >= b.t && dist > 0 ? { k: 'dist', v: dist } : null;
  return dist >= b.km && sec > 0 ? { k: 'time', v: sec } : null;
}

/** > 0 se `x` é melhor que `y` (mais km no tempo; menos tempo na distância). */
export const better = (x, y) => (x.k === 'dist' ? Math.round((x.v - y.v) * 100) : y.v - x.v);

export const scoreLabel = (sc) => (sc.k === 'dist' ? `${kmText(sc.v)} km` : mmss(sc.v));
const deltaLabel = (x, y) => (x.k === 'dist' ? `${kmText(Math.abs(x.v - y.v))} km` : mmss(Math.abs(x.v - y.v)));

/** Nome curto do bloco para os textos: "Corrida na esteira 20 min" / "Ciclismo 5 km". */
export const blockName = (b) => `${BY_ID[b.ex]?.nome || b.ex} ${b.goal === 'time' ? `${kmText(b.t / 60)} min` : `${kmText(b.km)} km`}`;

/** Placar de cada configuração: Map(chave → { runs: [{ s, b, sc, rec }], best, last }), com as sessões mais antigas primeiro. */
export function boards(sessions, { before = Infinity, skipId = null } = {}) {
  const map = new Map();
  const list = (sessions || []).filter((s) => s.wod?.kind === 'cardio' && Array.isArray(s.wod.blocks) && s.id !== skipId && s.date < before).sort((a, b) => a.date - b.date);
  for (const s of list) for (const b of s.wod.blocks) {
    const sc = blockScore(b); if (!sc) continue; const key = blockKey(b);
    const e = map.get(key) || { runs: [], best: null, last: null };
    const prev = e.best; const run = { s, b, sc, rec: !!prev && better(sc, prev.sc) > 0 };
    e.runs.push(run); e.last = run; if (!e.best || better(sc, e.best.sc) > 0) e.best = run; map.set(key, e);
  }
  return map;
}

/** Como cada bloco de uma sessão salva se compara com os anteriores: [{ b, key, sc, first, record, tied, vsLast, best, last }] (só blocos com placar). */
export function verdicts(sess, sessions) {
  const prior = boards(sessions, { before: sess.date, skipId: sess.id }); const out = [];
  for (const b of sess.wod?.blocks || []) {
    const sc = blockScore(b); if (!sc) continue; const key = blockKey(b); const e = prior.get(key);
    if (!e) { out.push({ b, key, sc, first: true }); continue; }
    const vb = better(sc, e.best.sc);
    out.push({ b, key, sc, record: vb > 0, tied: vb === 0, vsLast: better(sc, e.last.sc), best: e.best, last: e.last });
  }
  return out;
}

function line(v) {
  const name = blockName(v.b); const now = scoreLabel(v.sc);
  if (v.first) return `<p class="hint wodplacar">Primeira vez em ${name}: <b>${now}</b> é a marca a bater.</p>`;
  const best = scoreLabel(v.best.sc); const d = deltaLabel(v.sc, v.last.sc);
  const vs = v.vsLast === 0 ? 'Igual à última vez.' : v.sc.k === 'dist' ? `${d} ${v.vsLast > 0 ? 'a mais' : 'a menos'} que a última vez.` : `${d} ${v.vsLast > 0 ? 'mais rápido' : 'mais lento'} que a última vez.`;
  if (v.record) return `<p class="sug good wodplacar"><b>★ Novo recorde em ${name}!</b> ${now}. Antes: ${best} (${fdate(v.best.s.date)}). ${vs}</p>`;
  if (v.tied) return `<p class="hint wodplacar"><b>Igualou o recorde em ${name}</b> (${best}). ${vs}</p>`;
  return `<p class="hint wodplacar">${name}: ${vs} Recorde: <b>${best}</b> (${fdate(v.best.s.date)}).</p>`;
}

/** HTML do placar de uma sessão de cardio (uma linha por bloco com meta cumprida) e, se algum bloco com meta ficou de fora, o aviso. */
export function resultHtml(sess, sessions) {
  if (sess?.wod?.kind !== 'cardio') return '';
  const vs = verdicts(sess, sessions); const out = vs.map(line);
  const withGoal = (sess.wod.blocks || []).filter((b) => blockKey(b)).length;
  if (withGoal > vs.length) out.push('<p class="hint wodplacar">Placar: só entra o bloco com a meta cumprida e com os km (ou o tempo) preenchidos.</p>');
  return out.join('');
}

/** Dica do bloco antes e durante o treino: "Recorde: 3,5 km · Última vez: 3,2 km", ou ''. Aceita item da rotina ou bloco. */
export function hintText(it, sessions) {
  const key = blockKey(it); if (!key) return '';
  const e = boards(sessions).get(key); if (!e) return '';
  return `Recorde: ${scoreLabel(e.best.sc)} · Última vez: ${scoreLabel(e.last.sc)}`;
}

/** Cartão "Placar do Cardio" do editor: recorde, última vez e quantas vezes de cada bloco com meta. */
export function cardHtml(r, sessions) {
  const b = boards(sessions);
  const rows = (r.items || []).filter((it) => BY_ID[it.ex] && blockKey(it)).map((it) => {
    const e = b.get(blockKey(it)); const name = blockName(it);
    return e ? `<div class="hset wodrun"><span class="grow"><b>${name}</b><small class="muted"> ${e.best.sc.k === 'dist' ? 'mais km' : 'menor tempo'}</small></span><span class="pill good">★ ${scoreLabel(e.best.sc)}</span><span class="muted">${plural(e.runs.length, 'vez', 'vezes')}</span></div>`
      : `<div class="hset wodrun"><span class="grow"><b>${name}</b></span><span class="muted">sem registro</span></div>`;
  });
  const body = rows.length ? `<div class="plist">${rows.join('')}</div>` : '<p class="hint">Escolha uma meta de tempo ou de distância nos blocos para ter placar. Bloco livre não tem placar.</p>';
  return `<section class="card wodboard"><h3>Placar do Cardio</h3>${body}
    <p class="hint">Recorde por bloco: com meta de tempo vence quem faz mais km; com meta de distância, quem faz em menos tempo (melhor ritmo). Só conta o bloco com a meta cumprida, com a mesma meta e o mesmo exercício.</p></section>`;
}
