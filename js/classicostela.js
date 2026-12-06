// Tela "Clássicos" (dentro do pop-up do Criar, depois de Wod): a lista dos Wods famosos, o detalhe com a escolha Scale ou Rx
// e o "Adicionar às minhas rotinas". A rotina criada vem pronta do catálogo (js/classicos.js); se a mesma versão já está nas rotinas,
// sem mudança na configuração, abre a que existe em vez de duplicar.
import * as CL from './classicos.js';
import * as PL from './placar.js';
import * as VI from './vias.js';
import * as BA from './badgeart.js';
import * as SF from './sharefile.js';
import { head } from './criar.js';

/** ctx: { st(), save(), uid(), openModal(html), closeModal(), toast(msg), abrir(id) } */
let ctx = null;
export const init = (c) => { ctx = c; };

const esc = (s) => String(s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' })[c]);
const TIPO = { time: 'Por tempo', amrap: 'AMRAP', emom: 'EMOM' };
const sexo = () => ctx?.st().body?.profile?.sex;
const nivelOk = (n) => (Object.hasOwn(CL.NIVEIS, n) ? n : 'ini');
const min = (sec) => `${String(Math.round(sec / 6) / 10).replace('.', ',')} min`;

/** Como a versão se faz: "Por tempo · 3 rodadas", "AMRAP de 12 min", "EMOM de 20 min", com o descanso entre rodadas quando há. */
function formato(c, v) {
  if (c.tipo === 'amrap') return `AMRAP de ${min(v.duration)}`;
  if (c.tipo === 'emom') return `EMOM de ${min(v.rounds * v.interval)}`;
  return `Por tempo${v.rounds > 1 ? ` · ${v.rounds} rodadas` : ''}${v.rest ? ` · ${min(v.rest)} de descanso entre elas` : ''}`;
}

/** O que cada linha mostra: a distância na corrida e no remo; senão as reps, o salto duplo e a carga. */
function quanto(l, x) {
  if (l.km) return l.km;
  return [`${l.reps} reps`, x?.dup ? 'duplo' : '', l.carga].filter(Boolean).join(' · ');
}

/** A lista dos 15, cada cartão com a medalha da via quando ela já tem marca (Vias clássicas, 04/12/2026). */
export function listaHtml() {
  const vias = VI.marcas(ctx?.st().sessions).porVia;
  return `${head('Clássicos', 'new-wod')}<div class="cllist">${CL.CLASSICOS.map((c, i) => `<button class="clcard" type="button" style="--i:${i}" data-action="cl-ver" data-id="${c.id}">
    <span><b>${esc(c.nome)}</b><i>${TIPO[c.tipo]}</i>${vias[c.id]?.marca ? `<span class="clmed">${BA.viaSvg(vias[c.id].marca, { size: 28 })}</span>` : ''}</span><small>${esc(c.linha)}</small></button>`).join('')}</div>`;
}

export function detalheHtml(id, nivel) {
  const c = CL.acha(id); if (!c) return listaHtml();
  const n = nivelOk(nivel); const v = CL.versao(id, n); const meta = CL.metaTxt(id, n);
  const seg = Object.entries(CL.NIVEIS).map(([k, label]) => `<button type="button" class="${k === n ? 'on' : ''}" data-action="cl-nivel" data-id="${id}" data-n="${k}" aria-pressed="${k === n}">${label}</button>`).join('');
  const ex = CL.linhas(id, n, sexo()).map((l, i) => `<li class="clex"><span>${esc(l.nome)}</span><b>${esc(quanto(l, v.ex[i]))}</b></li>`).join('');
  return `${head(c.nome, 'cl-open')}<div class="cldet">
    <div class="seg clseg" role="group" aria-label="Versão">${seg}</div>
    <p class="hint">${esc(c.sobre)}</p>
    <small class="muted">${esc(formato(c, v))}</small>
    <ul>${ex}</ul>
    ${meta ? `<p class="hint wodmeta">${esc(meta)}</p>` : ''}${v.nota ? `<p class="hint">${esc(v.nota)}</p>` : ''}
    <button class="btn primary block" type="button" data-action="cl-add" data-id="${id}" data-n="${n}">Adicionar às minhas rotinas</button></div>`;
}

/** A versão nas rotinas: a que já existe (não arquivada, sem mudança na configuração) ou uma nova, com nome sem repetir. */
export function adicionar(id, nivel) {
  const st = ctx.st(); const k = CL.chave(id, nivel);
  const achou = st.routines.find((r) => !r.arq && PL.clOf(r) === k && PL.fiel(r));
  if (achou) return { r: achou, novo: false };
  const base = CL.rotinaDe(id, nivel, sexo()); if (!base) return { r: null, novo: false };
  const r = { id: ctx.uid(), ...base, name: SF.uniqueName(CL.nome(id, nivel), st.routines.map((x) => x.name)) };
  st.routines.push(r); ctx.save();
  return { r, novo: true };
}

export const actions = {
  'cl-open'() { ctx.openModal(listaHtml()); },
  'cl-ver'(b) { ctx.openModal(detalheHtml(b.dataset.id, 'ini')); },
  /** Troca a versão: refaz o detalhe sem a animação de entrada. */
  'cl-nivel'(b) { ctx.openModal(`<div class="crstill">${detalheHtml(b.dataset.id, b.dataset.n)}</div>`); },
  'cl-add'(b) {
    const { r, novo } = adicionar(b.dataset.id, b.dataset.n); if (!r) return;
    ctx.closeModal(); ctx.abrir(r.id); ctx.toast(novo ? `${r.name} adicionado` : 'Já está nas suas rotinas');
  },
};
