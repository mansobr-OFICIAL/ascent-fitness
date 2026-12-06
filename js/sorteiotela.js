// Tela "Sortear" (dentro do pop-up do Criar, depois de Wod; desenho de 04/12/2026): formato, duração e nível já com
// padrão, o Wod sorteado com o equipamento da pessoa, "Sortear de novo", trocar um exercício e "Usar", que cria a rotina.
// As regras do sorteio ficam todas em js/sorteio.js; aqui só a tela e o estado dela (só na memória, até o próximo so-open).
// Sem escolha de barra fixa (André, 04/12/2026): a barra fica sempre disponível; quem não tem troca o exercício antes de iniciar.
// Também o Wod do dia (Task 8): o botão da tela Treino, ao lado do Treino livre, e o detalhe com Scale | Rx, "Alternativa" por linha, "Fazer agora"
// (começa o treino sem criar rotina) e "Adicionar às minhas rotinas".
import * as SO from './sorteio.js';
import { NIVEIS } from './classicos.js';
import * as SF from './sharefile.js';
import * as PL from './placar.js';
import * as XA from './xpaprox.js';
import { head } from './criar.js';
import { art } from './ilustra.js';

/** ctx: { st(), save(), uid(), openModal(html), closeModal(), toast(msg), abrir(id), nivel() -> number, seed() -> number,
 *  agora() -> ms, xp(r) -> number (XP aproximado da rotina feita até o fim), iniciar(r) (começa o treino da rotina, sem salvá-la) } */
let ctx = null;
export const init = (c) => { ctx = c; };

const esc = (s) => String(s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' })[c]);
const TIPO = { time: 'Por tempo', amrap: 'AMRAP', emom: 'EMOM' };
const MINUTOS = { curto: '10 min', medio: '20 min', longo: '30 min' };
const OPCOES = { formato: SO.FORMATOS, duracao: SO.DURACOES, nivel: NIVEIS };

/** { formato, duracao, nivel, b } */
let tela = null;

/** Scale até o nível 10, Rx do 11 em diante (o Rx pode ser escolhido desde o primeiro dia). */
export const nivelPadrao = () => (ctx.nivel() > 10 ? 'rx' : 'ini');

const equip = () => ctx.st().settings?.equipment || [];
const sortear = () => SO.base({ seed: ctx.seed(), formato: tela.formato, duracao: tela.duracao, equip: equip() });

const seg = (k, rotulo, atual) => `<div class="seg sorseg" role="group" aria-label="${rotulo}">${Object.entries(OPCOES[k]).map(([v, label]) =>
  `<button type="button" class="${v === atual ? 'on' : ''}" data-action="so-opt" data-k="${k}" data-v="${v}" aria-pressed="${v === atual}">${esc(label)}${k === 'duracao' ? `<small>${MINUTOS[v]}</small>` : ''}</button>`).join('')}</div>`;

export function sortearHtml() {
  const { b, nivel } = tela; const w = SO.versao(b, nivel);
  const linhas = SO.linhas(w, SO.cargas(ctx.st().sessions || [])).map((l, i) => `<li class="sorlin" data-g="${l.g}" data-ex="${esc(l.ex)}"><span>${esc(l.nome)}</span><b>${esc(l.txt)}</b>`
    + `<button class="icon small" type="button" data-action="so-trocar" data-i="${i}" aria-label="Trocar ${esc(l.nome)}">${art('amrap', 'sm')}</button></li>`).join('');
  return `${head('Sortear', 'new-wod')}<div class="sordet">
    ${seg('formato', 'Formato', tela.formato)}${seg('duracao', 'Duração', tela.duracao)}${seg('nivel', 'Nível', nivel)}
    <section class="sorres" data-formato="${b.formato}"><h3>${esc(b.nome)}<i>${TIPO[b.formato]}</i></h3><small class="muted">${esc(SO.formatoTxt(b))}</small>
    <ul>${linhas}</ul></section>
    <div class="row gap2 crfoot"><button class="btn outline grow" type="button" data-action="so-de-novo">Sortear de novo</button><button class="btn primary grow" type="button" data-action="so-usar">Usar</button></div></div>`;
}

/** Refaz a tela sem a animação de entrada (como cl-nivel). */
const mostrar = () => ctx.openModal(`<div class="crstill">${sortearHtml()}</div>`);

export const actions = {
  'so-open'() {
    tela = { formato: 'qualquer', duracao: 'medio', nivel: nivelPadrao() };
    tela.b = sortear(); ctx.openModal(sortearHtml());
  },
  /** Mudar o nível só troca a versão (o mesmo Wod); formato e duração sorteiam de novo. Valor fora das listas é ignorado. */
  'so-opt'(el) {
    const { k, v } = el.dataset; if (!tela || !Object.hasOwn(OPCOES, k) || !Object.hasOwn(OPCOES[k], v)) return;
    if (k === 'nivel') { tela.nivel = v; mostrar(); return; }
    tela[k] = v; tela.b = sortear(); mostrar();
  },
  'so-de-novo'() { if (!tela) return; tela.b = sortear(); mostrar(); },
  'so-trocar'(el) {
    if (!tela) return; const s = el.dataset.i; const i = /^\d+$/.test(s ?? '') ? Number(s) : NaN; /* '' e ' ' não viram 0 */
    if (!(Number.isInteger(i) && i >= 0 && i < tela.b.ex.length)) return;
    const b = SO.trocar(tela.b, i, ctx.seed(), equip(), tela.nivel);
    if (!b) { ctx.toast('Sem outro exercício deste grupo com o seu equipamento.'); return; }
    tela.b = b; mostrar();
  },
  /** Cria a rotina do Wod mostrado (nome sem repetir), abre Minhas rotinas com ela e avisa. */
  'so-usar'() {
    if (!tela) return; const st = ctx.st();
    const r0 = SO.rotinaDe(SO.versao(tela.b, tela.nivel), SO.cargas(st.sessions || []));
    const r = { id: ctx.uid(), ...r0, name: SF.uniqueName(r0.name, st.routines.map((x) => x.name)) };
    st.routines.push(r); ctx.save(); ctx.closeModal(); ctx.abrir(r.id); ctx.toast(`${r.name} adicionado`);
  },
};

/* ---------- Wod do dia ---------- */

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
/** '2026-12-04' -> '4 de dezembro' */
const diaTxt = (dia) => { const [, m, d] = dia.split('-').map(Number); return `${d} de ${MESES[m - 1]}`; };

/** { dia, nivel, subs: Set de índices } do detalhe aberto; o dia é o do momento em que abriu (vale até o Fazer agora). */
let wd = null;

/** A rotina do Wod do dia que o detalhe mostra (nível, substitutos e a carga da última vez). */
const rotinaWd = () => SO.rotinaDoDia(wd.dia, wd.nivel, { cargas: SO.cargas(ctx.st().sessions || []), subs: [...wd.subs] });

/** Botão da tela Treino, ao lado do Treino livre: "Wod do dia" e o XP aproximado das duas versões feitas até o fim, no Wod de hoje
 *  (no relógio de agora). Some com treino em andamento porque a tela Treino mostra o treino no lugar (activeView em js/app.js). */
export function botaoHtml() {
  const dia = SO.diaDe(ctx.agora()); const b = SO.doDia(dia);
  const [a, r] = ['ini', 'rx'].map((n) => XA.cerca(ctx.xp(SO.rotinaDoDia(dia, n))));
  return `<button class="btn ghost wdbtn" type="button" data-action="wd-ver" aria-label="Wod do dia: ${esc(b.nome)}, Scale cerca de ${a} XP, Rx cerca de ${r} XP"><b>Wod do dia</b><small>Scale ${a} · Rx ${r} XP</small></button>`;
}

export function detalheHtml() {
  const b = SO.doDia(wd.dia); const w0 = SO.versao(b, wd.nivel); const of = SO.substitutos(w0);
  const w = SO.substituir(w0, [...wd.subs]);
  const seg = Object.entries(NIVEIS).map(([k, label]) => `<button type="button" class="${k === wd.nivel ? 'on' : ''}" data-action="wd-nivel" data-n="${k}" aria-pressed="${k === wd.nivel}">${esc(label)}</button>`).join('');
  const linhas = SO.linhas(w, SO.cargas(ctx.st().sessions || [])).map((l, i) => { const on = wd.subs.has(i);
    return `<li class="sorlin" data-g="${l.g}" data-ex="${esc(l.ex)}"><span>${esc(l.nome)}</span><b>${esc(l.txt)}</b>`
      + `${of[i] ? `<button class="wdsub${on ? ' on' : ''}" type="button" data-action="wd-sub" data-i="${i}" aria-pressed="${on}">Alternativa</button>` : ''}</li>`; }).join('');
  return `${head(b.nome, '')}<div class="wddet">
    <small class="kicker">Wod do dia · ${diaTxt(wd.dia)}</small>
    <div class="seg wdseg" role="group" aria-label="Versão">${seg}</div>
    <small class="muted">${esc(SO.formatoTxt(b))}</small>
    <ul>${linhas}</ul>
    <p class="hint">Feito até o fim: cerca de ${XA.cerca(ctx.xp(rotinaWd()))} XP</p>
    <button class="btn primary block" type="button" data-action="wd-fazer">Fazer agora</button>
    <button class="btn outline block" type="button" data-action="wd-add">Adicionar às minhas rotinas</button></div>`;
}

/** Repetir treino de um Wod do dia feito com o Fazer agora (sem rotina): começa o mesmo Wod (dia, gerador, nível e as Alternativas
 *  feitas) pelo caminho do Fazer agora, com o carimbo do dia em que foi feito (a badge conta dias diferentes; repetir não soma).
 *  false quando o treino não tem carimbo válido (então não é com ele). */
export function repetir(sx) {
  const c = SO.carimbo(sx?.wod); if (!c) return false;
  const subs = SO.subsFeitos(SO.versao(SO.doDia(c.dia, c.gerador), c.nivel), (sx.entries || []).map((e) => e.ex));
  ctx.iniciar(SO.rotinaDoDia(c.dia, c.nivel, { cargas: SO.cargas(ctx.st().sessions || []), subs }, c.gerador));
  return true;
}

/** Refaz o detalhe sem a animação de entrada. */
const mostrarWd = () => ctx.openModal(`<div class="crstill">${detalheHtml()}</div>`);

Object.assign(actions, {
  'wd-ver'() { wd = { dia: SO.diaDe(ctx.agora()), nivel: nivelPadrao(), subs: new Set() }; ctx.openModal(detalheHtml()); },
  /** Troca a versão; os substitutos escolhidos ficam (linha sem substituto na outra versão fica como está). */
  'wd-nivel'(el) { const n = el.dataset.n; if (!wd || (n !== 'ini' && n !== 'rx')) return; wd.nivel = n; mostrarWd(); },
  /** Liga e desliga a "Alternativa" da linha (só onde a versão oferece substituto). */
  'wd-sub'(el) {
    if (!wd) return; const s = el.dataset.i; const i = /^\d+$/.test(s ?? '') ? Number(s) : NaN;
    if (!SO.substitutos(SO.versao(SO.doDia(wd.dia), wd.nivel))[i]) return;
    if (wd.subs.has(i)) wd.subs.delete(i); else wd.subs.add(i);
    mostrarWd();
  },
  /** Começa o treino do Wod mostrado (o do dia em que o detalhe abriu), sem criar rotina. */
  'wd-fazer'() { if (!wd) return; const r = rotinaWd(); ctx.closeModal(); ctx.iniciar(r); },
  /** Guarda o Wod mostrado nas rotinas; o mesmo (dia, gerador, nível e configuração) já guardado só abre. */
  'wd-add'() {
    if (!wd) return; const st = ctx.st(); const r0 = rotinaWd(); const k = r0.wodDia; const sig = PL.sigOfRoutine(r0);
    const achou = st.routines.find((x) => { const c = !x.arq && x.wod && SO.carimbo(x.wodDia);
      return c && c.dia === k.dia && c.gerador === k.gerador && c.nivel === k.nivel && PL.sigOfRoutine(x) === sig; });
    if (achou) { ctx.closeModal(); ctx.abrir(achou.id); ctx.toast('Já está nas suas rotinas'); return; }
    const r = { id: ctx.uid(), ...r0, name: SF.uniqueName(r0.name, st.routines.map((x) => x.name)) };
    st.routines.push(r); ctx.save(); ctx.closeModal(); ctx.abrir(r.id); ctx.toast(`${r.name} adicionado`);
  },
});

/** Só para os testes. */
export const _estado = () => tela;
