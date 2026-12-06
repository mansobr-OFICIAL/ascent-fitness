// Trocar um exercício do treino em andamento, a partir da ficha (descrição) do exercício.
// Fica num arquivo próprio: app.js só importa, chama button() na ficha e registra init() e actions.
import { EXERCISES, BY_ID, MUSCLES, EQUIP, LEVEL_N, img } from './data.js';
import * as BU from './busca.js';
import * as RX from './rolagemx.js';
import { mesmaParte, alvoDe, REGIONS } from './regioes.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const words = (s) => new Set(norm(s).split(' ').filter((w) => w.length > 3));

// A troca só oferece exercícios de força: o novo herda as séries e a faixa de repetições do que sai.
const POOL_CATS = ['strength', 'powerlifting'];

/**
 * Substitutos para `ex`, do mais parecido ao menos: mesmo músculo principal, mesma parte dele (peito superior, dorsais...),
 * mesma mecânica (composto ou isolador), equipamento que a pessoa tem, nível parecido e palavras em comum no nome.
 * `query` é a busca inteligente (js/busca.js, pedido do André em 22/11/2026): além do nome (português ou inglês), entende
 * equipamento ("halter", "em casa"), músculo, grupo e várias palavras. O que a busca por nome já achava continua na frente
 * (tier 0) e na mesma ordem; depois vem o que a busca entendeu, sempre do mais parecido ao menos.
 * opts: { equipment: [chaves que a pessoa tem], exclude: [ids já no treino], limit, query }
 * Devolve { list (até `limit`), total, labels (o que a busca entendeu), other (quantos atendem fora dos de força, só se total = 0) }.
 */
export function search(ex, { equipment = null, exclude = [], limit = 12, query = '', chips: atalhos = null } = {}) {
  const skip = new Set([ex.id, ...exclude]);
  const mine = words(ex.en);
  const q = norm(query);
  const p = q ? BU.parse(query) : null;
  const owned = (e) => !equipment || !e.equip.length || e.equip.some((k) => k === 'peso-corporal' || k === 'banco' || equipment.includes(k));
  const hit = (e) => (!q || norm(`${e.nome} ${e.en}`).includes(q) ? { tier: 0, weak: 0 } : BU.match(e, p));
  const pool = EXERCISES.filter((e) => !skip.has(e.id) && POOL_CATS.includes(e.cat) && (q || BU.chipsOn(atalhos) ? true : e.primary === ex.primary) && BU.chipOk(e, atalhos));
  const scored = pool.map((e) => ({ e, m: hit(e) })).filter((x) => x.m).map(({ e, m }) => {
    let score = 0; const why = [];
    if (e.primary === ex.primary) { score += 4; } else if (q && (e.primaries || []).includes(ex.primary)) score += 1;
    if (e.mechanic && e.mechanic === ex.mechanic) { score += 2; why.push(e.mechanic === 'compound' ? 'composto' : 'isolador'); }
    if (owned(e)) score += 3; else why.push('equipamento que você não marcou');
    if (e.equip.join() === ex.equip.join()) score += 1;
    score += mesmaParte(ex, e) * 6; // mesma parte do músculo (etapa 5 das regiões, 05/12/2026): inclinado troca primeiro por peito superior
    score += [...words(e.en)].filter((w) => mine.has(w)).length;
    score -= Math.abs((LEVEL_N[e.level] || 3) - (LEVEL_N[ex.level] || 3)) * 0.4;
    return { e, score, owned: owned(e), why, tier: m.tier, weak: m.weak };
  }).sort((a, b) => a.tier - b.tier || a.weak - b.weak || b.score - a.score || a.e.nome.localeCompare(b.e.nome, 'pt-BR'));
  const other = q && !scored.length ? EXERCISES.filter((e) => !POOL_CATS.includes(e.cat) && BU.match(e, p)).length : 0;
  return { list: scored.slice(0, limit), total: scored.length, labels: [...BU.chipNames(atalhos).in, ...(p ? p.labels : []), ...BU.chipNames(atalhos).out.map((n) => `sem ${n}`)], other };
}

/** Só a lista de substitutos (ver search). */
export const candidates = (ex, opts) => search(ex, opts).list;

/* ---------- interface ---------- */

let ctx = null; // { st(), save(), rerender(), toast(msg, act), openModal(html), closeModal(), newEntry(id, n, min, max) }
export const init = (c) => { ctx = c; };
let from = null; // id do exercício que será trocado
let fromI = -1; // posição dele no treino (o Murph tem a corrida duas vezes); -1 = o primeiro com esse id
let query = '';

const entryIndex = (st, id) => st.active?.entries.findIndex((e) => e.ex === id) ?? -1;
/** Posição do exercício que sai: a tocada, se ainda é dele; senão o primeiro com esse id. */
const fromIndex = (st) => (st.active?.entries[fromI]?.ex === from ? fromI : entryIndex(st, from));

/** Botão da ficha: só aparece com treino em andamento que tenha este exercício. */
export function button(id, st) {
  return entryIndex(st, id) >= 0 ? `<button class="btn block outline" data-action="swap-open" data-id="${esc(id)}">Trocar este exercício no treino</button>` : '';
}

const SEARCH_LIMIT = 30; // com busca, a lista mostra mais (sem digitar nada, continuam as 12 sugestões)
// Atalhos da busca: o caso comum de troca é o aparelho ocupado ("o mesmo músculo, mas com halteres").
const QUICK = ['Halteres', 'Barra', 'Máquinas', 'Polia', 'Kettlebell', 'Em casa'];
// 26/11/2026 (pedido do André): cada atalho tem 3 toques (liga, exclui da busca, desliga), vários ao mesmo tempo e junto com o texto (busca.js).
let chips = {};
const quick = () => `<div class="chips pquick">${QUICK.map((t) => BU.chipHtml('swap-q', t, chips[t])).join('')}</div>`;

function rows() {
  const st = ctx.st(); const ex = BY_ID[from];
  const inWorkout = st.active.entries.map((e) => e.ex);
  const on = !!norm(query) || BU.chipsOn(chips);
  const { list, total, labels, other } = search(ex, { equipment: st.settings.equipment, exclude: inWorkout, query, chips, limit: on ? SEARCH_LIMIT : 12 });
  if (!list.length) {
    return other
      ? '<div class="empty small">A troca só oferece exercícios de força, porque o novo herda as séries e a faixa de repetições.</div>'
      : '<div class="empty small">Nenhum exercício encontrado. Tente outro nome.</div>';
  }
  const head = on ? `<div class="lcount">${total} exercício${total === 1 ? '' : 's'}${labels.length ? ` · <span class="lund">${labels.map(esc).join(', ')}</span>` : ''}${total > list.length ? ` · os ${list.length} mais parecidos` : ''}</div>` : '';
  return head + list.map(({ e, owned, why }) => {
    const n = LEVEL_N[e.level] || 3; const cur = LEVEL_N[ex.level] || 3;
    const lv = n < cur ? '<span class="pill good">mais fácil</span>' : n > cur ? '<span class="pill warn">mais difícil</span>' : '';
    return `<button class="swaprow" data-action="swap-pick" data-to="${esc(e.id)}"><span class="ethumb">${e.imgs ? `<img loading="lazy" src="${img(e, 0)}" alt="">` : ''}</span>
      <span class="exinfo"><b>${esc(e.nome)}</b><small class="muted">${e.primary ? (alvoDe(e) ? REGIONS[alvoDe(e)].nome : MUSCLES[e.primary]) : ''}${e.equip[0] ? ` · ${EQUIP[e.equip[0]] || ''}` : ''}${!owned ? ' · sem o equipamento marcado' : ''}</small></span>${lv}</button>`;
  }).join('');
}

function html() {
  const st = ctx.st(); const ex = BY_ID[from]; const en = st.active.entries[fromIndex(st)];
  const done = en.sets.filter((s) => s.done).length;
  return `<h2>Trocar exercício</h2><p class="hint">Sai <b>${esc(ex.nome)}</b>; o novo entra na mesma posição, com as mesmas séries e faixa de repetições.${done ? ` <b>As ${done} série${done > 1 ? 's' : ''} já feita${done > 1 ? 's' : ''} neste exercício serão removidas</b> (dá para desfazer por alguns segundos).` : ''}</p>
    <input id="swapQ" class="search" type="search" placeholder="Nome, músculo, halter, máquina…" aria-label="Buscar outro exercício" value="${esc(query)}" autocomplete="off">
    <div id="swapQuick">${quick()}</div>
    <div id="swapList" class="plist">${rows()}</div>
    <button class="btn block" data-action="close">Cancelar</button>`;
}

function swap(to) {
  const st = ctx.st(); const i = fromIndex(st); if (i < 0) return;
  const old = st.active.entries[i]; const a = st.active;
  const n = Math.max(1, old.sets.filter((s) => !s.warm).length);
  const fresh = ctx.newEntry(to, n, old.min, old.max);
  // Wod por tempo clássico ou com reps por rodada (21-15-9): o novo fica com as reps e as rodadas puladas de cada rodada do que sai
  const rodadas = a.wod && !['emom', 'amrap', 'cardio'].includes(a.wod.kind) && (typeof a.wod.cl === 'string' || old.sets.some((s) => s.r !== old.sets[0].r));
  if (rodadas) fresh.sets.forEach((s, k) => { const o = old.sets[k]; if (!o) return; s.r = o.r; if (o.skip) s.skip = true; });
  a.entries[i] = fresh;
  ctx.save(); ctx.closeModal();
  ctx.go('#/treino');
  ctx.toast(`Trocado por ${BY_ID[to].nome}`, { label: 'Desfazer', fn: () => {
    if (ctx.st().active !== a) return; // o treino mudou ou terminou
    const j = a.entries.indexOf(fresh); if (j < 0) return;
    a.entries[j] = old; ctx.save(); ctx.rerender(); ctx.toast('Exercício anterior restaurado');
  } });
}

/** Refaz a lista e os atalhos sem redesenhar o diálogo (o campo de busca mantém o foco). */
function refresh() {
  const list = document.getElementById('swapList'); if (list) { list.innerHTML = rows(); list.scrollTop = 0; }
  const qk = document.getElementById('swapQuick'); if (qk) RX.mantem(qk, () => { qk.innerHTML = quick(); }); // a fileira de atalhos não volta ao primeiro (30/11/2026)
}

export const actions = {
  'swap-open'(b) { from = b.dataset.id; fromI = b.dataset.ei != null && b.dataset.ei !== '' ? +b.dataset.ei : -1; query = ''; chips = {}; ctx.openModal(html()); },
  'swap-q'(b) { // atalho da busca: 1º toque liga, 2º exclui, 3º desliga; os outros atalhos e o texto continuam valendo
    chips = BU.cycleChip(chips, b.dataset.q);
    refresh();
  },
  'swap-pick'(b) {
    const st = ctx.st(); const en = st.active.entries[fromIndex(st)]; const to = b.dataset.to;
    const done = en.sets.filter((s) => s.done).length;
    if (!done) { swap(to); return; }
    ctx.openModal(`<h2>Remover as séries feitas?</h2><p class="hint">Você já fez <b>${done}</b> série${done > 1 ? 's' : ''} de <b>${esc(BY_ID[from].nome)}</b>. Trocar por <b>${esc(BY_ID[to].nome)}</b> apaga essas séries deste treino. Você poderá desfazer por alguns segundos.</p>
      <div class="row gap2"><button class="btn outline grow" data-action="swap-open" data-id="${esc(from)}"${fromI >= 0 ? ` data-ei="${fromI}"` : ''}>Voltar</button><button class="btn primary grow danger" data-action="swap-yes" data-to="${esc(to)}">Trocar</button></div>`);
  },
  'swap-yes'(b) { swap(b.dataset.to); },
};

if (typeof document !== 'undefined') { // a lógica pura (candidates) também roda no Node, nos testes
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'swapQ' || !ctx || !from) return;
    query = e.target.value;
    refresh();
  });
}
