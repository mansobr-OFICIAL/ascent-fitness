// Aba "Vias" de Nível e conquistas (Vias clássicas, 04/12/2026): o grau de Wod, o paredão dos 15 clássicos em três setores
// de cinco vias (cada via é uma linha que sobe a rocha com três chapeletas, acesa até a marca) e a folha de cada via, no
// pop-up do app. As marcas vêm de js/vias.js (só dos carimbos das sessões); o catálogo dá o nome, a frase e as metas.
// O desenho é sempre o mesmo (coordenadas fixas, nada sorteado): a tela não muda a cada abertura.
import * as VI from './vias.js';
import * as CL from './classicos.js';
import * as PL from './placar.js';
import * as BA from './badgeart.js';

/** ctx: { st(), openModal(html) } */
let ctx = null;
export const init = (c) => { ctx = c; };

export const SETORES = [
  { id: 'carga', nome: 'Carga', vias: ['fran', 'grace', 'diane', 'dt', 'karen'] },
  { id: 'folego', nome: 'Fôlego', vias: ['helen', 'nancy', 'jackie', 'murph', 'filthy-fifty'] },
  { id: 'corpo', nome: 'Corpo', vias: ['cindy', 'annie', 'angie', 'barbara', 'chelsea'] },
];
const TOTAL = CL.CLASSICOS.length * 3; /* 15 vias × 3 marcas = 45 */

const esc = (s) => String(s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' })[c]);
const sessions = () => ctx?.st().sessions || [];
const porVia = () => VI.marcas(sessions());
const marcaDe = (p, id) => p.porVia[id]?.marca || 0;

/* ---------- o paredão ---------- */

/** Blocos da rocha (viewBox 372 × 120), em três tons; cada setor usa os mesmos, espelhados de um jeito diferente. */
const ROCHAS = [
  [1, '0,0 70,0 58,30 18,42 0,30'], [2, '70,0 150,0 138,22 96,34 58,30'], [1, '150,0 238,0 226,28 178,36 138,22'],
  [3, '238,0 318,0 306,24 262,38 226,28'], [2, '318,0 372,0 372,34 340,40 306,24'],
  [3, '0,30 18,42 30,78 0,88'], [2, '18,42 58,30 96,34 88,70 30,78'], [3, '96,34 138,22 178,36 168,66 128,74 88,70'],
  [1, '178,36 226,28 262,38 252,72 210,80 168,66'], [2, '262,38 306,24 340,40 330,76 290,84 252,72'], [1, '340,40 372,34 372,90 330,76'],
  [1, '0,88 30,78 46,120 0,120'], [3, '30,78 88,70 128,74 112,120 46,120'], [2, '128,74 168,66 210,80 196,120 112,120'],
  [3, '210,80 252,72 290,84 274,120 196,120'], [1, '290,84 330,76 372,90 372,120 274,120'],
];
/** Fendas na pedra. */
const FENDAS = ['M44 14l10 12-4 10', 'M120 46l14 8-2 12', 'M200 12l-6 14 10 8', 'M286 52l12 10-6 12', 'M352 60l-10 14 4 12', 'M70 92l12 6-4 12', 'M236 96l-8 10'];
/** Cada setor vira a mesma rocha de um jeito: igual, espelhada na horizontal, de cabeça para baixo. */
const VIRA = ['', 'translate(372 0) scale(-1 1)', 'translate(0 120) scale(1 -1)'];
const rocha = (s) => `<rect class="vfundo" width="372" height="120"/><g${VIRA[s % 3] ? ` transform="${VIRA[s % 3]}"` : ''}>${ROCHAS.map(([t, p]) => `<polygon class="vr${t}" points="${p}"/>`).join('')}<path class="vfenda" d="${FENDAS.join('')}"/></g>`;

/** Desvios fixos de cada via para os lados (7 pontos, de baixo para cima; o primeiro e o último no eixo). */
const DESVIO = [[0, 7, -6, 8, -7, 5, 0], [0, -6, 8, -5, 7, -8, 0], [0, 8, -4, 9, -6, 6, 0], [0, -7, 5, -9, 4, -5, 0], [0, 5, -8, 6, -6, 9, 0]];
const ponto = (s, j, i) => [37 + j * 74.5 + DESVIO[(j + s * 2) % 5][i], 112 - (100 / 6) * i];
const f1 = (n) => Math.round(n * 10) / 10;
const caminho = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f1(x)} ${f1(y)}`).join('');

/** Uma via: a linha tracejada até o topo, o trecho aceso até a chapeleta da marca e as três chapeletas (pontos 2, 4 e 6). */
function via(s, j, id, m) {
  const pts = Array.from({ length: 7 }, (_, i) => ponto(s, j, i));
  const cor = m ? BA.FINISH[m + 1].b : '';
  const [x0, y0] = pts[0];
  const chapa = (k) => { const [x, y] = pts[k * 2]; return m >= k
    ? `<circle class="vchapa on" cx="${f1(x)}" cy="${f1(y)}" r="5.6" fill="${BA.FINISH[k + 1].b}"/><circle cx="${f1(x - 1.6)}" cy="${f1(y - 1.6)}" r="1.6" fill="#fff" opacity=".55"/>`
    : `<circle class="vchapa" cx="${f1(x)}" cy="${f1(y)}" r="4.4"/>`; };
  return `<g class="vlinha" data-id="${id}" data-m="${m}"><path class="vtraco" d="${caminho(pts)}"/>`
    + (m ? `<path class="vacesa" d="${caminho(pts.slice(0, m * 2 + 1))}" stroke="${cor}"/>` : '')
    + `<rect class="vbase" x="${f1(x0 - 9)}" y="${f1(y0 + 2)}" width="18" height="4" rx="2"${m ? ` fill="${cor}"` : ''}/>`
    + [1, 2, 3].map(chapa).join('') + '</g>';
}

function setorHtml(set, s, p) {
  const tem = set.vias.filter((id) => marcaDe(p, id) > 0).length;
  const nomes = set.vias.map((id) => { const m = marcaDe(p, id); const nome = esc(CL.acha(id)?.nome || id);
    return `<button class="vnome${m ? ' tem' : ''}" type="button" data-action="via-ver" data-id="${id}" aria-label="${nome}: ${m ? VI.MARCAS[m] : 'sem marca'}">${nome}</button>`; }).join('');
  return `<section class="vsetor"><h3>${set.nome}<small>${tem} de 5</small></h3>`
    + `<svg class="vrocha" viewBox="0 0 372 120" aria-hidden="true">${rocha(s)}${set.vias.map((id, j) => via(s, j, id, marcaDe(p, id))).join('')}</svg>`
    + `<div class="vnomes">${nomes}</div></section>`;
}

/** A aba inteira: o grau, o convite quando ainda não há marca, e o paredão (que encolhe se a tela for baixa: ver .vfit no CSS). */
export function abaHtml() {
  const p = porVia(); const g = VI.grau(p.total);
  const titulo = g.n ? `Grau ${g.n}º · ${p.total} de ${TOTAL} marcas` : `Sem grau · ${p.total} de ${TOTAL} marcas`;
  const falta = g.prox === null ? 'Paredão completo' : `${g.faltam === 1 ? 'falta' : 'faltam'} ${g.faltam} para o ${g.n + 1}º`;
  const pct = Math.round(Math.min(1, p.total / TOTAL) * 100);
  const vazio = p.total === 0;
  return `<div class="vfit fitpage"><section class="card vgrau"><b>${titulo}</b><small>${falta}</small><div class="xpbar"><i style="width:${pct}%"></i></div></section>`
    + (vazio ? '<p class="hint vvazio">Conclua um clássico com o Valendo para abrir a primeira via.</p><button class="btn block" type="button" data-action="cl-open">Ver os clássicos</button>' : '')
    + `<div class="vwall${vazio ? ' off' : ''}">${SETORES.map((set, s) => setorHtml(set, s, p)).join('')}</div></div>`; /* .fitpage: a aba cabe na tela sem rolar */
}

/* ---------- a folha de uma via ---------- */

/** O melhor resultado de uma versão, entre as execuções fiéis ao catálogo (carimbadas ou não), ou null. */
function melhor(id, nivel) {
  const k = CL.chave(id, nivel); let best = null;
  for (const s of sessions()) {
    if (s?.wod?.cl !== k || !PL.fielSess(s)) continue;
    const sc = PL.scoreOf(s.wod);
    if (sc && (!best || PL.better(sc, best) > 0)) best = sc;
  }
  return best;
}

export function folhaHtml(id) {
  const c = CL.acha(id); if (!c) return '';
  const p = porVia().porVia[id]; const m = p?.marca || 0;
  const como = ['', 'concluída', 'no Rx, com a carga', CL.versao(id, 'rx')?.meta ? 'Rx dentro da meta' : 'recorde no Rx'];
  const marcas = [1, 2, 3].map((k) => { const on = m >= k;
    return `<div class="vmarca${on ? ' on' : ''}">${BA.viaSvg(on ? k : 0, { size: 44 })}<b>${VI.MARCAS[k]}</b><small>${on ? new Date(p.datas[k - 1]).toLocaleDateString('pt-BR') : como[k]}</small></div>`; }).join('');
  const versoes = Object.entries(CL.NIVEIS).map(([n, label]) => { const sc = melhor(id, n); const meta = CL.versao(id, n)?.meta;
    return `<div class="field"><span>${label}</span><b>${sc ? PL.scoreLabel(sc) : 'sem resultado'} · ${meta ? `meta: ${esc(meta.txt)}` : 'sem meta oficial'}</b></div>`; }).join('');
  return `<div class="vfolha"><h2>${esc(c.nome)}</h2><p class="hint">${esc(c.sobre)}</p><div class="vmarcas">${marcas}</div>${versoes}`
    + `<button class="btn primary block" type="button" data-action="cl-ver" data-id="${id}">Fazer este Wod</button></div>`;
}

export const actions = {
  'via-ver'(b) { const h = folhaHtml(b.dataset.id); if (h) ctx.openModal(h); },
};
