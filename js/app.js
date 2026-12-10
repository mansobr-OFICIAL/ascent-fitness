import * as S from './store.js';
import { EXERCISES, BY_ID, SEED_ROUTINES, MUSCLES, GROUPS, EQUIP, CATEGORIES, LEVELS, LEVEL_N, FORCE, MECHANIC, img } from './data.js';
import * as E from './engine.js';
import * as G from './gamify.js';
import * as MC from './marcos.js';
import * as C from './corpo.js';
import * as P from './progress.js';
import * as B3 from './body3d.js';
import * as N from './native.js';
import { lineChart, radar, monthCalendar } from './charts.js';
import * as AG from './agenda.js';
import * as CH from './challenges.js';
import * as BM from './bodymap.js';
import * as CL from './changelog.js';
import * as BT from './bodythumb.js';
import { ic } from './icons.js';
import * as SF from './sharefile.js';
import * as HI from './historico.js';
import * as SC from './sharecard.js';
import * as TR from './trocar.js';
import * as SW from './deslizar.js';
import * as AR from './arrasto.js';
import * as SIM from './similar.js';
import * as RD from './roda.js';
import * as TM from './temas.js';
import { marca } from './marca.js';
import * as BD from './badges.js';
import * as BA from './badgeart.js';
import * as IMP from './impacto.js';
import * as SR from './series.js';
SR.setExerciseMap(BY_ID); // cardio por tempo conta pelos minutos no XP (js/series.js)
import * as WOD from './wod.js';
import * as VI from './vias.js';
import * as CLS from './classicos.js';
import * as CR from './cronometro.js';
import * as GPS from './gps.js';
import * as RT from './rotas.js';
import * as GX from './gpx.js';
import * as RU from './rotaui.js';
import * as MV from './mapaviva.js';
import * as CRI from './criar.js';
import * as CLT from './classicostela.js';
import * as SOT from './sorteiotela.js';
import * as XA from './xpaprox.js';
import * as VT from './viastela.js';
import * as UV from './ultimavez.js';
import * as EQ from './equipsvg.js';
import * as SJ from './saltos.js';
import * as DB from './desbloqueio.js';
import { art } from './ilustra.js';
import * as TO from './tour.js';
import * as BU from './busca.js';
import * as NT from './notas.js';
import * as CA from './calor.js';
import * as RG from './regioes.js';
import * as AUX from './auxiliares.js';
import * as US from './uso.js';
import * as SEL from './seletor.js';
import { GOALS, FIELD, callName, latest as bodyLatest } from './body.js';
import * as CAD from './cadastro.js';
import * as PLN from './plano.js';
import * as SU from './subida.js';
import * as CU from './cumes.js';
import * as COL from './colecao.js';
import * as AV from './avisos.js';
import * as PRT from './protocolo.js';
import * as UPD from './atualizar.js';
import * as WU from './atualizar-web.js';
import * as RX from './rolagemx.js';
import * as MP from './mapa.js';
import * as CMA from './cumearrasto.js';
import * as PE from './pedras.js';

const $ = (s, r = document) => r.querySelector(s);
const view = $('#view');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => (n === '' || n == null || Number.isNaN(n) ? '' : String(Math.round(n * 100) / 100).replace('.', ','));
const num = (v) => { const t = String(v).trim().replace(',', '.'); return t === '' ? NaN : Number(t); };
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const hms = (sec) => `${String(Math.floor(sec / 3600)).padStart(2, '0')}:${String(Math.floor((sec % 3600) / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
const ICON_TIMER = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 3h5M12 3v2"/></svg>';
const ICON_TREND = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8M15 7h6v6"/></svg>';
const GRIP = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="9" cy="6" r="1.8"/><circle cx="15" cy="6" r="1.8"/><circle cx="9" cy="12" r="1.8"/><circle cx="15" cy="12" r="1.8"/><circle cx="9" cy="18" r="1.8"/><circle cx="15" cy="18" r="1.8"/></svg>';
const ICON_LIST = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg>';
/** Tempo como m:ss; a partir de 60 minutos vira h:mm:ss. */
/** Novidades: lista em texto simples do que mudou. Ao abrir o app depois de uma atualização aparece uma vez; em Ajustes dá para rever todas. */
const newsHtml = (list) => list.map((e) => `<h3 class="newsv">Versão ${esc(e.v)}</h3><ul class="newsl">${e.itens.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`).join('');
function showNews() {
  const last = st.settings.lastSeenVersion;
  if (last === APP_VERSION) return;
  st.settings.lastSeenVersion = APP_VERSION; S.save();
  if (!st.onboarded) return; // instalação nova: nada mudou para quem acabou de chegar
  const list = CL.notesSince(last, APP_VERSION); if (!list.length) return;
  // espera a vinheta de abertura sair: o popup fica na camada de cima e apareceria por cima dela
  let tries = 0;
  const open = () => { if (document.getElementById('intro') && tries++ < 60) { setTimeout(open, 150); return; } openNews(list, last); };
  open();
}
function openNews(list, last) {
  openModal(`<h2>O que mudou</h2><p class="hint">Você atualizou o Ascent Fitness${last ? ` da versão ${esc(last)}` : ''} para a ${APP_VERSION}.</p>${newsHtml(list)}<div class="dlgfoot"><button class="btn primary block" data-action="close">Entendi</button></div>`);
}
/** Aviso de versão nova (29/11/2026, js/atualizar.js): { versao, link } quando a planilha diz que há versão mais nova; só nesta abertura. */
let upd = null;
const updHtml = () => `<h2>Versão nova: ${esc(upd.versao)}</h2><p class="hint">Você tem a ${esc(APP_VERSION)}. Depois de baixar, toque no arquivo para instalar. Seus dados continuam.</p>
  <div class="dlgfoot"><button class="btn primary block" data-action="upd-go">Atualizar</button><button class="btn block ghost" data-action="upd-later">Agora não</button></div>`;
/** Só no Android (no iPhone não há APK; no navegador o app já se atualiza sozinho pelo sw.js), uma vez por abertura. */
async function checaVersao() {
  if (globalThis.Capacitor?.getPlatform?.() !== 'android') return;
  const r = await UPD.buscar(US.endereco());
  if (!r || !UPD.temNova(APP_VERSION, r.versao)) return;
  upd = r;
  if (location.hash.startsWith('#/ajustes')) rerender(); // a linha de Ajustes > Sobre aparece já
  if (!st.onboarded || UPD.adiado(ui.updAdia, r.versao, Date.now())) return;
  let tries = 0; // espera a vinheta de abertura sair, como as novidades
  const abre = () => {
    if (document.getElementById('intro') && tries++ < 60) { setTimeout(abre, 150); return; }
    if (st.active || $('#dlg').open || $('#usogate') || $('#usocod') || $('#bloqueio') || $('#welcome') || TO.running()) return; // não atrapalha: avisa na próxima abertura
    openModal(updHtml());
  };
  abre();
}
/** Aviso de versão nova na web (06/12/2026, js/atualizar-web.js): null fora da web (APK, localhost). */
let webUpd = null; let webUpdConf = 0;
/** Pergunta ao navegador se há sw.js novo; sem internet, não faz nada nem mostra erro. */
function webUpdConfere() {
  if (!webUpd || navigator.onLine === false) return;
  webUpdConf = Date.now();
  navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {});
}
/** Mostra ou esconde a faixa "Versão nova pronta" (espera o treino e as telas de cadastro e bloqueio). */
function webUpdPinta() {
  if (!webUpd) return;
  const ocupado = !st.onboarded || !!($('#usogate') || $('#usocod') || $('#bloqueio') || $('#welcome'));
  const ver = WU.mostrar(webUpd, { ativo: !!st.active, ocupado, agora: Date.now() });
  let el = $('#webupd');
  if (!ver) { if (el) el.hidden = true; return; }
  if (!el) {
    el = document.createElement('div'); el.id = 'webupd'; el.setAttribute('role', 'status');
    el.innerHTML = '<span>Versão nova pronta</span><button class="btn primary small" data-action="webupd-go">Atualizar</button><button class="btn ghost small" data-action="webupd-later">Agora não</button>';
    document.body.append(el);
  }
  el.hidden = false;
}
const mmss = (sec) => { sec = Math.max(0, Math.round(+sec || 0)); const h = Math.floor(sec / 3600); const m = Math.floor((sec % 3600) / 60); const ss = String(sec % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`; };
/** Digitado como "90", "1:30" ou "1:02:03" vira segundos (NaN se não entender). */
const parseTime = (v) => { const t = String(v).trim().replace(',', '.'); if (!t.includes(':')) return num(t);
  const p = t.split(':').map((x) => (x.trim() === '' ? NaN : Number(x))); if (p.length > 3 || p.some((x) => Number.isNaN(x) || x < 0)) return NaN; return p.reduce((a, x) => a * 60 + x, 0); };
/** Valor de série para mostrar: exercício de tempo em m:ss, os demais como número. */
const showR = (ex, v) => (ex?.time && v !== '' && v != null && !Number.isNaN(+v) ? mmss(+v) : fmt(v));
/** Faixa da meta com a unidade: "3:00-5:00" para tempo, "8-12 reps" para os demais. */
const goalTxt = (ex, min, max) => (ex?.time ? (min === max ? mmss(min) : `${mmss(min)}-${mmss(max)}`) : `${min === max ? min : `${min}-${max}`} ${SJ.isJump(ex) ? 'saltos' : 'reps'}`);
const dstr = (t) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
const kfmt = (n) => (n >= 1000 ? `${(Math.round(n / 100) / 10).toLocaleString('pt-BR')}k` : String(Math.round(n)));
const DAY = E.DAY;

const APP_VERSION = '1.0.41'; // manter igual ao versionName em android/app/build.gradle (scripts/build-apk.sh confere)
window.APP_VERSION_BOOT = 'v' + APP_VERSION;
let st = S.load();
if (HI.linkRoutines(st.sessions, st.routines)) S.save(); // treinos importados antes (sem rotina) passam a contar como rotina feita
let lib = { q: '', muscle: null, reg: null, not: [], cat: '', mine: true, fav: false, notas: false, limit: 60 }; // not: músculos excluídos (2º toque no botão do músculo); reg: parte do músculo escolhido (05/12/2026)
let sum = { mode: 'week', ref: Date.now() };
/** Aba do Resumo (22/11/2026): 'stats' (números e gráfico), 'corpo' (músculos treinados) ou 'geral' (calendário, treinos e conquistas do período). */
let stab = 'stats';
let metric = 'max';
let exTab = 'mes'; // período dos marcos na ficha do exercício
let exHistN = 8; // quantos treinos do histórico do exercício aparecem
let genSel = new Set();
let pickCb = null;
let pickCtx = { title: '', mine: false, q: '', chips: {}, notas: false };
/** Busca de exercício para adicionar (ao treino ou a uma rotina). Tocar num exercício abre o cartão dele antes de adicionar. */
// Atalhos da busca ao adicionar exercício: mostram o que a busca entende (tocar preenche a busca; tocar de novo limpa).
const PICK_QUICK = ['Cardio', 'Em casa', 'Halteres', 'Máquinas', 'Pernas', 'Braços', 'Core', 'Alongamento'];
// 26/11/2026 (pedido do André): cada atalho tem 3 toques (liga, exclui da busca, desliga), vários ao mesmo tempo e junto com o texto (busca.js).
const pickQuick = (chips, notas) => `<div class="chips pquick"><button class="chip${notas ? ' on' : ''}" data-action="pick-notas" aria-pressed="${!!notas}">Com notas</button>${PICK_QUICK.map((t) => BU.chipHtml('pick-q', t, chips?.[t])).join('')}</div>`;
/** Lista do diálogo de adicionar exercício: texto + atalhos. Com texto ou atalho, a lista deixa de se limitar ao "meu equipamento". */
const pickFilter = () => ({ q: pickCtx.q, chips: pickCtx.chips, notas: pickCtx.notas, mine: pickCtx.q || BU.chipsOn(pickCtx.chips) || pickCtx.notas ? false : pickCtx.mine });
function openPick(title, mine, q = '', chips = {}, notas = false) {
  pickCtx = { title, mine, q, chips, notas };
  openModal(`<h2>${esc(title)}</h2><div class="sbox"><input id="pq" class="search" type="search" placeholder="Nome, músculo, cardio, halter…" autocomplete="off" value="${esc(q)}" aria-label="Buscar exercício"></div>
    <div id="pquick">${pickQuick(chips, notas)}</div>
    <div id="plist" class="plist">${exList(pickFilter(), 'pick', 40)}</div>`);
}
/** Anotações do exercício (26/11/2026): cada uma com dia, hora e o treino em que foi escrita. */
let noteEdit = null; // { id, n }: anotação aberta para edição na ficha (só a tela)
function notesHtml(id) {
  const l = NT.listar(st.noteLog, st.notes, id); if (!l.length) return '<p class="hint">Nenhuma anotação ainda. O que você escrever fica guardado com o dia, a hora e o treino.</p>';
  return l.map((n) => {
    const edit = noteEdit && noteEdit.id === id && noteEdit.n === n.id;
    const body = edit ? `<textarea class="note" id="noteEditTa" rows="3" maxlength="${NT.MAX_TEXTO}">${esc(n.text)}</textarea>
        <div class="row gap"><button class="btn small" data-action="note-edit-ok" data-id="${esc(id)}" data-n="${esc(n.id)}">Salvar</button><button class="btn small ghost" data-action="note-edit-cancel" data-id="${esc(id)}">Cancelar</button></div>`
      : `<p class="ntext">${esc(n.text)}</p>`;
    return `<div class="nitem"><div class="row"><small class="muted grow ntag">${esc(NT.etiqueta(n))}</small>${edit ? '' : `<button class="icon small" data-action="note-edit" data-id="${esc(id)}" data-n="${esc(n.id)}" aria-label="Editar anotação" title="Editar">${ic('edit')}</button><button class="icon small" data-action="note-del" data-id="${esc(id)}" data-n="${esc(n.id)}" aria-label="Apagar anotação" title="Apagar">${ic('trash')}</button>`}</div>${body}</div>`;
  }).join('');
}
const notesRefresh = (id) => {
  const el = $('#notelist'); if (el) el.innerHTML = notesHtml(id);
  if (st.active && $('#dlg[open] #notelist')) rerender(); // folha de anotações aberta no treino: o aviso do card acompanha, mesmo se a folha for fechada por fora
};
/** Aviso de anotação no card do exercício em treino (02/12/2026, pedido do André): balãozinho com a quantidade; tocar abre as anotações. Sem anotação, nada. */
function notaAviso(id, cls = '') {
  const n = NT.listar(st.noteLog, st.notes, id).length; if (!n) return '';
  return `<button class="nbadge${cls}" data-action="ex-notes" data-id="${esc(id)}" aria-label="${n > 1 ? `${n} anotações salvas` : '1 anotação salva'} neste exercício. Toque para ler" title="Anotações">${ic('note')}<b>${n}</b></button>`;
}
let notaSalvaEm = 0;
/** Grava o texto como anotação nova (com dia, hora e o nome do treino em andamento, se houver) e limpa o campo. */
function saveNote(id, ta) {
  const t = NT.limpo(ta?.value); if (!t) return false;
  st.noteLog = NT.juntar(st.noteLog, id, S.uid(), t, Date.now(), st.active?.name || null); S.save();
  ta.value = ''; notaSalvaEm = Date.now(); notesRefresh(id); return true;
}

/** Avatar da busca (01/12/2026, pedido do André: "além do vídeo e da descrição, o avatar mostrando os músculos ativados"): frente e costas em miniatura, alvo na cor forte e auxiliares na fraca. Estático, porque o 3D da tela só monta um corpo por vez. */
function avatarEx(wp, e) {
  if (!wp.length) return '';
  const colors = exCores(e, wp);
  return `<div class="pkfig" aria-label="Músculos ativados: ${wp.map((r) => MUSCLES[r.m]).join(', ')}">${skThumb('ff', colors, { aura: null })}${skThumb('bf', colors, { aura: null })}</div>`;
}
function pickPreview(id, foot = '') { // `foot`: os botões de baixo (a troca de exercício usa os dela)
  const e = BY_ID[id]; if (!e) return;
  const wp = E.workingPercents(e);
  const pct = musculoRows(e, wp);
  const chips = [tag(`Nível: ${LEVELS[e.level] || '-'}`), e.mechanic ? tag(MECHANIC[e.mechanic]) : '', tag(CATEGORIES[e.cat] || e.cat), ...e.equip.map((q) => tag(EQUIP[q], 'info'))].join('');
  openModal(`<h2>${esc(e.nome)}</h2>
    <div class="animwrap">${animBox(e)}</div>
    <div class="chips tight">${chips}</div>
    ${musculosTit(e, wp, 'h4')}${avatarEx(wp, e)}${pct || '<small class="muted">Sem dados de músculo.</small>'}
    <h4>Como executar</h4>
    ${e.stepsPt ? `<ol class="cues">${e.stepsPt.map((c) => `<li>${esc(c)}</li>`).join('')}</ol>` : ''}
    ${e.cues ? `<ul class="cues">${e.cues.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
    ${!e.stepsPt && e.steps.length ? `<details><summary>Passo a passo (em inglês)</summary><ol class="cues">${e.steps.map((c) => `<li>${esc(c)}</li>`).join('')}</ol></details>` : ''}
    <div class="dlgfoot"><div class="row gap2">${foot || `<button class="btn outline grow" data-action="pick-back">Voltar à busca</button><button class="btn primary grow" data-action="pick-add" data-id="${esc(id)}">Adicionar</button>`}</div></div>`);
  restartAnim();
}
let rest = null;
let sugOpen = new Set(); // exercícios com a caixa de dicas aberta
let targetsOpen = false;
/** Exercícios recolhidos no treino em andamento (26/11/2026, pedido do André): só a tela, nada é gravado; começa tudo aberto e só recolhe com um toque. */
const recolhidos = new WeakSet();
let tmTab = 'rest';
let sw = { running: false, t0: 0, acc: 0, laps: [] }; // cronômetro livre
let anim = { paused: false, ms: 700, timer: null };

/* ---------- dados derivados ---------- */

function historyOf(exId) {
  const out = [];
  for (const s of [...st.sessions].sort((a, b) => b.date - a.date)) {
    const en = s.entries.find((e) => e.ex === exId);
    if (!en) continue;
    const sets = en.sets.filter((x) => x.done && !x.warm && x.w >= 0 && x.r > 0);
    if (sets.length) out.push({ date: s.date, sets });
  }
  return out;
}

function incFor(ex) {
  const eq = ex.equip.find((e) => e !== 'banco') || 'peso-corporal';
  return st.settings.increments[eq] ?? 2.5;
}

const suggestFor = (exId, min, max) => E.suggest(historyOf(exId), { min, max }, incFor(BY_ID[exId]));

const usesPin = (ex) => !UV.isTimed(ex) && (ex.equip.includes('polia') || ex.equip.includes('maquina')); // pilha de pesos com pino numerado
const lastPin = (exId, i) => { const l = historyOf(exId)[0]?.sets; return l ? (l[Math.min(i, l.length - 1)].p ?? '') : ''; };

function newEntry(exId, n, min, max, plan) {
  if (plan?.length) {
    // carga e reps planejadas por série (ex.: treino exportado do MuscleWiki)
    return { ex: exId, min, max, sets: Array.from({ length: n }, (_, i) => {
      const p = plan[Math.min(i, plan.length - 1)];
      // aquecimento e técnica vêm do plano (rotina importada de um arquivo .academinha)
      return { w: p.w, r: p.r, ...(p.side ? { side: p.side } : {}), ...(p.km ? { km: p.km } : {}), ...(p.dup ? { dup: true } : {}), p: p.p ?? lastPin(exId, i), rpe: '', warm: !!p.warm && i < plan.length, done: false,
        ...(p.tech && i < plan.length ? { tech: p.tech, x: (p.x || []).map((m) => ({ ...m })) } : {}) };
    }) };
  }
  const sug = suggestFor(exId, min, max);
  const en = { ex: exId, min, max, sets: Array.from({ length: n }, (_, i) => ({ w: sug.w ?? '', r: sug.r, p: lastPin(exId, i), rpe: '', warm: false, done: false })) };
  const cfg = pinCfg(st.settings.pinKg?.[exId]);
  if (cfg && lastPin(exId, 0) !== '') { en.pin = cfg; applyPin(en); }
  return en;
}

/**
 * Exercício de tempo ou distância: guarda a meta da rotina em cada série (metaSec, metaKm) e o objetivo escolhido (obj),
 * para o bônus de meta superada e os recordes pelo objetivo (js/gamify.js, 14/11/2026). Blocos de Cardio usam goalSec/goalKm.
 */
function withMeta(en, it) {
  const ex = BY_ID[en.ex]; if (!ex?.time) return en;
  if (it?.obj) en.obj = it.obj;
  const plan = it?.plan || [];
  en.sets.forEach((x, i) => {
    if (x.warm) return;
    const p = plan[Math.min(i, plan.length - 1)] || {};
    const sec = +p.r || +it?.min || 0; const km = +p.km || +it?.km || 0;
    if (sec > 0) x.metaSec = sec;
    if (km > 0 && ex.km) x.metaKm = km;
  });
  return en;
}

/** Exercício feito um lado de cada vez (D e E, cada um com suas reps e carga). Vale a escolha do André; sem ela, o nome indica. */
const UNI_RE = /unilateral|alternad|um bra[cç]o|uma perna|uma m[aã]o|um lado/i;
const isUni = (exId) => { const v = st.settings.uni?.[exId]; return typeof v === 'boolean' ? v : UNI_RE.test(BY_ID[exId]?.nome || ''); };
/** Cada série de trabalho vira duas linhas: direito e esquerdo (o esquerdo começa igual e sem concluir). */
const pairSides = (en) => ({ ...en, sets: en.sets.flatMap((x) => (x.warm ? [x] : [{ ...x, side: 'D' }, { ...structuredClone(x), side: 'E', done: false, pr: false, tech: undefined, x: undefined }])) });
const unpairSides = (en) => ({ ...en, sets: en.sets.filter((x) => x.side !== 'E').map(({ side, ...x }) => x) });
/** Entrada nova de um treino comum (não Wod): em exercício D/E já vem em pares. */
const newEntryU = (...a) => { const en = newEntry(...a); return isUni(en.ex) && !a[4]?.length ? pairSides(en) : en; }; // rotina importada com plano (aquecimento, técnica) fica como foi feita

/** Peso real a partir do número do pino e do kg de cada chapa. */
const pinCfg = (v) => (typeof v === 'number' ? { kg: v } : v && v.kg > 0 ? { kg: v.kg, ...(v.first > 0 ? { first: v.first } : {}) } : null);
/** Chapa n pesa `kg`; em algumas máquinas a primeira chapa pesa `first` (diferente das demais). */
const pinWeight = (p, pin) => {
  if (p === '' || p == null || Number.isNaN(+p)) return '';
  const n = +p; const first = pin.first > 0 ? pin.first : pin.kg;
  return Math.round((n <= 0 ? 0 : first + (n - 1) * pin.kg) * 100) / 100;
};
/** Inverso: número do pino mais próximo de um peso. */
const pinFromWeight = (w, pin) => { const first = pin.first > 0 ? pin.first : pin.kg; return Math.max(1, w <= first ? 1 : 1 + Math.round((w - first) / pin.kg)); };
/** Com o pino ativo, o kg das séries não concluídas vem do pino (ou o pino é estimado do kg digitado). */
function applyPin(en) {
  const pin = en.pin;
  for (const x of en.sets) {
    if (x.done) continue;
    if (x.p === '' || x.p == null) { if (x.w !== '' && x.w != null && !Number.isNaN(+x.w) && +x.w > 0) x.p = pinFromWeight(+x.w, pin); }
    x.w = pinWeight(x.p, pin);
  }
}

const sessionVolume = (s) => s.entries.reduce((a, en) => a + en.sets.reduce((b, x) => b + (x.done && !x.warm ? (x.w || 0) * x.r + (x.x || []).reduce((c, m) => c + (m.w || 0) * (m.r || 0), 0) : 0), 0), 0);
const recov = () => E.recoveryByMuscle(st.sessions, BY_ID, Object.keys(MUSCLES));
/** Acabamento do corpo em uso, recalculado a cada tela: o escolhido, se você ainda o tem; perdido, o mais alto que tem; sem escolha, Gesso. */
let SK = P.SKINS.gesso;
/** Aura em uso (18/11/2026), recalculada junto: a escolhida (settings.bodyAura, tier), se o nível a libera; senão a do nível. */
let AU = P.AURAS[0];
/** Tema de cor da interface (Ajustes): aplicado a cada tela, também depois de importar um backup. */
let TH = TM.TEMAS[TM.PADRAO];
const refreshTheme = () => { TH = TM.aplicarTema(TM.temaId(st.settings)); SC.setCardTheme(TH); };
/** Acabamento pela frequência de treino (decisão do André, 21/11/2026): etapa atual, semanas para a próxima e a semana em andamento. */
const skinNow = () => P.skinStatus(st.sessions);
const refreshSkin = () => { const lv = levelOf().level; SK = P.currentSkin(st.settings.bodySkin, skinNow().tier); AU = P.currentAura(st.settings.bodyAura, lv); SC.setCardAura(AU.color); };
const semTxt = (n) => `${n} semana${n === 1 ? '' : 's'}`;
const diaTxt = (n) => `${n} dia${n === 1 ? '' : 's'}`;
/** Semana apertada para o acabamento: esta semana decide a perda e sobra no máximo 1 dia de folga para fechar os dias de treino. */
const skinTight = (k) => k.risk && k.daysLeft - k.missing <= 1;
const recColor = (pct) => { const k = E.recoveryState(pct); return k === 'fresh' ? 'var(--fresh)' : P.recoveryColor(k, SK); };
const heatColor = (v) => P.heatColor(v, SK);
/* Regiões musculares (js/regioes.js, pedido do André de 04/12/2026): o corpo pinta as partes do músculo (peito superior,
   ombro lateral...) junto com os grupos. `inten`: intensidade de cada grupo (0 a 1, a mesma da cor dele); `itens`: [{ ex, n }]
   com a carga de cada exercício de onde ela saiu. As contas por grupo (séries, recuperação, XP) não mudam. */
function comRegioes(colors, inten, itens, cor = heatColor) {
  const out = { ...colors };
  for (const [r, v] of Object.entries(RG.paraPintar(inten, RG.fracoes(itens, BY_ID)))) out[r] = cor(v);
  return out;
}
const itensSeries = (sessions) => sessions.flatMap((s) => s.entries.map((en) => ({ ex: en.ex, n: SR.workCount(en.sets) }))); // como E.muscleSets
const itensFeitos = (entries) => (entries || []).map((en) => ({ ex: en.ex, n: CA.cargaFeita((en.sets || []).map((x) => (x && x.done === false ? x : { ...x, done: true }))) })); // como CA.intensidadesDoTreino
/** Linhas "Músculos trabalhados" (ficha e prévia da busca): quanto uma série conta para cada músculo crescer (a barra) e cansar
 *  (peso dos auxiliares, 06/12/2026; antes, 60% alvo e 40% auxiliares) e, quando há dado, a parte trabalhada. */
const serieTxt = (x) => `${String(Math.round(x * 10) / 10).replace('.', ',')} série`;
const musculoRows = (e, wp) => wp.map((r) => { const rg = RG.textoRegioes(e, r.m); return `<div class="wm"><div class="row"><span>${MUSCLES[r.m]}</span>${r.target ? tag('Alvo', 'info') : ''}<b class="grow right">${serieTxt(r.c)}</b></div>
      <div class="bar2"><i style="width:${r.pct}%" class="${r.target ? '' : 'sec'}"></i></div>${rg ? `<small class="muted rg-foco">${esc(rg)}</small>` : ''}</div>`; }).join('');
/** Título "Músculos trabalhados" com o "?" (07/12/2026, pedido do André: os textos da ficha iam num "?", a ficha estava cheia de texto):
 *  o "?" explica a conta, lista quanto cada auxiliar conta para cansar (quando difere do crescer), diz por que o exercício pega
 *  aquela parte do músculo e a base dos pesos (estudos ou mecânica do movimento). */
const musculosTit = (e, wp, tagH = 'h3') => {
  const cansa = wp.filter((r) => r.f !== r.c).map((r) => `${MUSCLES[r.m]}: ${serieTxt(r.f)}`);
  const pq = RG.porqueDe(e); const fs = AUX.fontesDe(e);
  const h = ['O número e a barra: quanto 1 série conta para cada músculo crescer (volume e evolução). O alvo conta 1 série.',
    cansa.length ? `Para cansar (recuperação e mapa de calor):\n${cansa.join('\n')}` : '',
    pq || '', fs.length ? `Base: ${fs.join('; ')}.` : ''].filter(Boolean).join('\n\n');
  return `<div class="row wtit${tagH === 'h4' ? ' w4' : ''}"><${tagH} class="grow">Músculos trabalhados</${tagH}>${wp.length ? qh('Músculos trabalhados', h) : ''}</div>`;
};
/** Nome curto do músculo de um exercício nas listas: a parte, quando o alvo é uma só (Peito superior), senão o grupo. */
const musculoCurto = (ex) => { const a = RG.alvoDe(ex); return a ? RG.REGIONS[a].nome : MUSCLES[ex.primary]; };
/** Cores de um exercício só: alvo na cor forte, auxiliar na fraca; a região alvo do grupo alvo na forte, o resto na fraca. */
const exCores = (e, wp) => comRegioes(Object.fromEntries(wp.map((r) => [r.m, r.target ? SK.hot : SK.hot2])), Object.fromEntries(wp.map((r) => [r.m, r.target ? 1 : 0.5])), [{ ex: e.id, n: 1 }], (v) => (v >= 0.99 ? SK.hot : SK.hot2));
const gradbar = () => `<div class="gradbar" style="background:linear-gradient(90deg, ${P.heatRamp(SK).join(', ')})"></div>`; // começa na cor do corpo

function startOfWeek(now = Date.now()) {
  const d = new Date(now); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

function nextRoutine() {
  const rs = st.routines.filter((r) => !r.arq); if (!rs.length) return null; // rotina arquivada não entra na vez
  const last = [...st.sessions].sort((a, b) => b.date - a.date).find((s) => s.routineId);
  if (!last) return rs[0];
  const i = rs.findIndex((r) => r.id === last.routineId);
  return rs[(i + 1) % rs.length] || rs[0];
}

/** Aviso rápido. Com `act` ({ label, fn }) mostra um botão (ex.: Desfazer) e fica visível por mais tempo. */
function toast(msg, act) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false; t.classList.toggle('act', !!act);
  clearTimeout(toast.id);
  if (act) {
    const b = document.createElement('button'); b.className = 'tundo'; b.textContent = act.label;
    b.onclick = () => { clearTimeout(toast.id); t.hidden = true; act.fn(); };
    t.append(b);
  }
  toast.id = setTimeout(() => { t.hidden = true; }, act ? 7000 : 2800);
}

function openModal(html) {
  const d = $('#dlg'); const body = $('#dlgbody');
  if (d.open) RX.mantem(body, () => { body.innerHTML = html; }); // folha já aberta trocando de conteúdo (filtro tocado): as fileiras de botões ficam onde estavam
  else { body.innerHTML = html; d.showModal(); }
  if (document.documentElement.classList.contains('motion')) requestAnimationFrame(() => countAll($('#dlgbody')));
}
const closeModal = () => { const d = $('#dlg'); if (d.open) d.close(); };
/** Pergunta de sim ou não com a cara do app (02/12/2026, pedido do André: o confirm() do sistema não tem a cara do app). Fica numa folha própria
 *  (#ask), por cima da que estiver aberta. Devolve uma promessa: true no botão principal; false no outro botão, no Esc, no Voltar ou ao tocar fora. */
let askRes = null; let askFecha = false;
// perigo: o botão principal em vermelho (descartar, apagar); fechar: o que vale fechar sem tocar em botão (a janela de conquistas, 07/12/2026, usa null: sem resposta)
function askApp(titulo, texto, { ok = 'Descartar', no = 'Voltar', perigo = true, fechar = false } = {}) {
  return new Promise((res) => {
    askEnd(askFecha); askRes = res; askFecha = fechar; const d = $('#ask');
    $('#askbody').innerHTML = `<h2>${esc(titulo)}</h2><p class="hint">${esc(texto)}</p>
      <div class="rmud"><button class="btn primary block${perigo ? ' danger' : ''}" data-action="ask-ok">${esc(ok)}</button><button class="btn outline block" data-action="ask-no">${esc(no)}</button></div>`;
    if (!d.open) d.showModal();
  });
}
const askEnd = (v) => { const r = askRes; askRes = null; r?.(v); };
const askClose = () => { const d = $('#ask'); if (d.open) d.close(); };
/** Com um treino em andamento, pergunta antes de começar outro; aceitando, descarta o atual e segue. */
function trocarDeTreino(segue) {
  const a = st.active;
  askApp('Já tem um treino em andamento', 'Descartá-lo e começar este?', { ok: 'Descartar e começar', no: 'Continuar o atual' })
    .then((ok) => { if (ok && st.active === a) { RT.remove(a.id); st.active = null; rest = null; N.cancelRest(); S.save(); segue(); } });
}

/* ---------- componentes ---------- */

const tag = (t, cls = '') => `<span class="tag ${cls}">${esc(t)}</span>`;
/** Última vez que o exercício foi feito (mapa refeito só quando o histórico muda). */
let lastCache = { key: '', map: new Map() };
const lastRec = (exId) => {
  const key = `${st.sessions.length}:${st.sessions[0]?.id}:${st.sessions.at(-1)?.id}:${st.sessions.at(-1)?.entries?.length}`;
  if (lastCache.key !== key) lastCache = { key, map: UV.lastMap(st.sessions) };
  return lastCache.map.get(exId);
};
const lastLine = (ex) => `<span class="lt">${esc(UV.lastText(lastRec(ex.id), ex))}</span>`;
const ph = (ex) => `<span class="ph">${esc((ex.nome[0] || '?').toUpperCase())}</span>`;
const thumb = (ex, cls = '') => `<span class="ethumb ${cls}">${ex.imgs ? `<img loading="lazy" src="${img(ex, 0)}" alt="">` : ph(ex)}</span>`;
const animBox = (ex) => (!ex.imgs ? `<div class="anim">${ph(ex)}</div>` : `<div class="anim"${ex.imgs > 2 ? ' data-n="3"' : ''}><img src="${img(ex, 0)}" alt="${esc(ex.nome)}">${ex.imgs > 1 ? `<img class="b" src="${img(ex, 1)}" alt="">` : ''}${ex.imgs > 2 ? `<img class="c" src="${img(ex, 2)}" alt="">` : ''}</div>`); // 3 quadros: exercícios complexos com fotos próprias (09/12/2026)

function exRow(ex, action) {
  const add = action === 'open-ex' ? `<button class="exadd" data-action="ex-to-routine" data-id="${esc(ex.id)}" aria-label="Incluir ${esc(ex.nome)} em uma rotina">${ic('plus')}</button>` : '';
  const fav = st.fav[ex.id] ? '<span class="favmark">★</span>' : '';
  const row = `<button class="exrow" data-action="${action}" data-id="${esc(ex.id)}">
    ${thumb(ex)}<span class="exinfo"><b>${esc(ex.nome)} ${fav}</b>
    <small class="muted">${ex.primary ? musculoCurto(ex) : 'Geral'}${ex.equip.length ? ' · ' + ex.equip.filter((q) => q !== 'banco').map((q) => EQUIP[q]).join(', ') : ''}</small></span>${lastRec(ex.id) ? `<span class="lt">${esc(UV.ago(lastRec(ex.id).date))}</span>` : ''}</button>`;
  return add ? `<div class="exrowx">${row}${add}</div>` : row;
}

/**
 * Filtros (favoritos, músculo, categoria, equipamento) e a busca por texto. A busca é a de js/busca.js (21/11/2026):
 * além do nome e do músculo principal, entende categoria ("cardio"), equipamento, grupo e várias palavras. Quem já
 * aparecia com a regra antiga continua na frente e na mesma ordem.
 */
function filterEx({ q, muscle, reg, cat, mine, fav, chips, not, notas }) {
  const base = EXERCISES.filter((e) => {
    if (fav && !st.fav[e.id]) return false;
    if (notas && !NT.tem(st.noteLog, st.notes, e.id)) return false; // "Com notas" (02/12/2026): só o que tem anotação, de qualquer equipamento
    if (muscle && e.primary !== muscle && !e.secondary.includes(muscle)) return false;
    if (reg && RG.regioesDe(e)?.[reg] !== 1) return false; // parte do músculo (2ª fileira da aba Exercícios): só quem a tem de alvo
    if (not?.length && not.includes(e.primary)) return false; // músculo excluído (2º toque no botão do músculo, aba Exercícios)
    if (chips && !BU.chipOk(e, chips)) return false; // atalhos de 3 toques (busca.js)
    if (cat && e.cat !== cat) return false;
    if (mine && !notas && !e.equip.every((x) => st.settings.equipment.includes(x))) return false;
    return true;
  }).sort((a, b) => (!!b.cues - !!a.cues) || (a.primary === muscle ? -1 : 0) - (b.primary === muscle ? -1 : 0) || a.nome.localeCompare(b.nome, 'pt-BR'));
  return BU.rank(base, q || '');
}

function exList(f, action = 'open-ex', limit = 60) {
  const l = filterEx(f);
  if (!l.length) return '<div class="empty">Nenhum exercício com esses filtros.</div>';
  const more = l.length > limit ? `<button class="btn block ghost" data-action="more">Mostrar mais (${l.length - limit})</button>` : '';
  const und = BU.parse(f.q || '').labels; // o que a busca entendeu além do nome ("Cardio", "Halteres")
  const cn = BU.chipNames(f.chips); const sem = [...cn.out, ...(f.not || []).map((m) => MUSCLES[m])]; // atalhos excluídos: "sem Pernas"
  const mais = [...(f.notas ? ['com notas'] : []), ...(RG.REGIONS[f.reg] ? [RG.REGIONS[f.reg].nome] : []), ...cn.in, ...und]; const txt = [...mais.map(esc), ...sem.map((n) => `sem ${esc(n)}`)].join(', ');
  return `<div class="lcount">${l.length} exercício${l.length === 1 ? '' : 's'}${txt ? ` · <span class="lund">${txt}</span>` : ''}</div>` + l.slice(0, limit).map((e) => exRow(e, action)).join('') + more;
}

/* ---------- corpo 3D (com queda para o 2D) ---------- */

const recHex = (state) => P.recoveryColor(state, SK);
/** Miniatura do corpo oficial já no acabamento e na aura em uso. */
const skThumb = (view, colors, opts = {}) => BT.thumbHtml(view, colors, { skin: SK.id, aura: AU.color, ...opts });

/* ---------- corpo oficial em miniatura (imagens do modelo 3D, sem WebGL) ---------- */

/** Miniatura de um músculo só, na vista em que ele mais aparece. */
const oneMuscle = (m, color = SK.hot, cls = 'mt') => skThumb(BT.pickView({ [m]: 1 }), { [m]: color }, { cls, label: MUSCLES[m] });

/** Miniatura de uma lista de itens { ex, sets }: intensidade da cor pelo número de séries de cada músculo. */
function itemsThumb(items, cls = '') {
  const w = BT.muscleWeights(items, BY_ID);
  const k = BT.intensities(w);
  const tom = (x) => ({ c: SK.hot, o: Math.round((0.4 + 0.6 * x) * 100) / 100 });
  const colors = comRegioes(Object.fromEntries(Object.entries(k).map(([m, x]) => [m, tom(x)])), k, (items || []).map((it) => ({ ex: it.ex, n: Math.max(1, +it.sets || 1) })), tom);
  return skThumb(BT.pickView(w), colors, { cls, label: `Músculos: ${topMuscles(w).map((m) => MUSCLES[m]).join(', ')}` });
}
const topMuscles = (w, n = 3) => Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, n).map(([m]) => m);

/** Números de uma rotina: exercícios, séries e duração estimada (série ~45 s + descanso configurado). */
function routineMeta(r) {
  const items = r.items.filter((i) => BY_ID[i.ex]);
  const sets = items.reduce((a, i) => a + (+i.sets || 0), 0);
  const min = Math.round((sets * (45 + (st.settings.rest || 90))) / 60 / 5) * 5;
  if (r.wod) return { n: items.length, sets, min: WOD.estimateRoutine(r, items), w: BT.muscleWeights(items, BY_ID), wod: r.wod };
  return { n: items.length, sets, min, w: BT.muscleWeights(items, BY_ID) };
}
/** Tipo da rotina para a cor (pedido do André, 14/11/2026): musculação, Wod por tempo, EMOM, AMRAP ou cardio. */
const rkOf = (r) => (r?.wod ? ({ time: 'wod' }[WOD.kindOf(r.wod)] || WOD.kindOf(r.wod)) : 'musc');
const rkAttr = (r) => (r ? ` data-rk="${rkOf(r)}"` : '');
const statsHtml = (m) => `<div class="rstats"><span><b class="num-d">${m.n}</b> exercícios</span>${m.wod ? `<span><b class="num-d">${WOD.unitsText(m.wod, m.n)}</b> ${WOD.unitsLabel(m.wod)}</span><span class="wodtag"${rkAttr({ wod: m.wod })}>${WOD.tagText(m.wod)}</span>` : `<span><b class="num-d">${m.sets}</b> séries</span>`}${m.min ? `<span><b class="num-d">~${m.min}</b> min</span>` : ''}</div>`;
const routineDays = (id) => (st.agenda?.days || []).map((x, i) => (x === id ? AG.DAY_SHORT[i] : null)).filter(Boolean);

/** colors: { músculo: cor CSS }. O conteúdo inicial é o corpo 2D; se o 3D montar, ele é substituído. */
// glow: brilho por volume { grupo: { color, emit } }; aura: cor da aura (padrão: a escolhida em Nível e conquistas, em
// todas as telas; null = sem aura); pulse: grupos que pulsam.
// over: HTML extra sobre o 3D (ex.: as pílulas de período do filtro da aba Exercícios).
function bodyView(colors, { side = 'front', selected = null, rotate = false, glow = null, aura = AU.color, pulse = null, over = '' } = {}) {
  const flat = { ...Object.fromEntries(Object.entries(glow || {}).map(([m, g]) => [m, g.color])), ...(colors || {}) };
  const fallback = `<div class="bfall">${skThumb('ff', flat, { aura: null })}${skThumb('bf', flat, { aura: null })}</div>`; // o halo já vem do b3dwrap
  return `<div class="b3dwrap ${aura ? 'aura' : ''} ${auraBreathes(aura) ? 'breath' : ''}"${aura ? ` style="--aura:${aura}"` : ''}><div class="b3d" data-cfg="${esc(JSON.stringify({ colors, side, glow, aura, pulse }))}">${fallback}</div>${over}
    ${rotate ? `<button class="icon big rot" data-action="rot3d" aria-label="Girar corpo">${ic('swap')}</button>` : ''}</div>`;
}

/** Montar por músculos: o corpo (sem mapa de calor) escolhe quantos músculos quiser; os escolhidos ficam na cor do tema. */
let genMode = false;
const genColors = () => Object.fromEntries([...genSel].map((m) => [m, TH.accent]));
let genSimple = false; // mapa simples (SVG) no lugar do 3D: se o 3D não carregar ou o André preferir
function genFallback() {
  const w = document.querySelector('#dlg .b3dwrap'); if (!w) return;
  genSimple = true; B3.detach();
  w.innerHTML = BM.bodyMap({ fill: (m) => (genSel.has(m) ? TH.accent : 'var(--mzero)'), side: 'both' });
  const t = document.querySelector('[data-action=gen-simple]'); if (t) t.hidden = true;
}
function genRefresh() { // pinta o corpo, os chips e a frase com a escolha de agora
  if (genSimple) genFallback(); else B3.setColors(genColors());
  document.querySelectorAll('#genchips [data-m]').forEach((c) => c.classList.toggle('on', genSel.has(c.dataset.m)));
  const el = document.getElementById('gensel'); if (el) el.textContent = genSel.size ? `${genSel.size} escolhido${genSel.size > 1 ? 's' : ''}: ${[...genSel].map((x) => MUSCLES[x]).join(', ')}` : 'Toque nos músculos';
}
function genPick(m) {
  if (genSel.has(m)) genSel.delete(m); else genSel.add(m);
  genRefresh();
}
function muscleClick(m) {
  if (genMode && $('#dlg').open) { genPick(m); return; }
  if (st.active && (location.hash === '' || location.hash === '#/treino')) {
    const v = plannedByMuscle(st.active)[m] || 0;
    toast(`${MUSCLES[m]}: ${fmt(Math.round(v * 10) / 10) || 0} séries planejadas`); return;
  }
  if (location.hash.startsWith('#/resumo')) { location.hash = `#/musculo/${m}/s`; return; } // exercícios do período que geraram o destaque
  if (location.hash.startsWith('#/recuperar')) { location.hash = `#/musculo/${m}/r`; return; } // exercícios dos últimos 7 dias
  if (location.hash.startsWith('#/biblioteca')) { lib.muscle = lib.muscle === m ? null : m; lib.reg = null; lib.not = lib.not.filter((x) => x !== m); lib.limit = 60; lib.bodyOpen = true; render(); }
  else if (!location.hash.startsWith('#/ex/')) { lib.muscle = m; lib.reg = null; lib.limit = 60; location.hash = '#/biblioteca'; }
}

let lastPulse = null; // { groups, t }: músculos do treino recém-concluído (pulsam ao abrir o 3D logo depois)
/** A aura desta cor "respira"? (azul gelo, a aura do nível mais alto) */
const auraBreathes = (color) => !!color && P.AURAS.some((a) => a.color === color && a.breath);
function mount3d() {
  if ($('#dlg').open && $('#fin3d')) return true;
  B3.detach();
  const el = $('.b3d');
  if (!el) return true;
  const cfg = JSON.parse(el.dataset.cfg);
  const corpo = location.hash.startsWith('#/corpo');
  // o acabamento vale em todas as telas (também na tela Corpo, cujo cfg não traz skin); pulso logo após o treino
  const pulseNow = lastPulse && Date.now() - lastPulse.t < 60000 ? lastPulse.groups : null;
  if (pulseNow) lastPulse = null;
  // cada tela lembra giro, zoom e deslocamento do 3D (pedido do André, 15/11/2026); o rosto tem enquadramento próprio
  const route = (location.hash.replace(/^#\//, '') || 'inicio').split('/')[0];
  // Recuperar e Corpo sempre abrem com o avatar zerado (sem zoom, deslocamento ou giro lembrados): o escaneamento percorre o corpo todo
  const viewKey = ['recuperar', 'corpo'].includes(route) ? null : `${route}${el.closest('#dlg') ? '-popup' : ''}`;
  // aura escolhida (18/11/2026): a tela Corpo monta o próprio cfg, sem aura; aqui ela recebe a aura em uso
  const aura = 'aura' in cfg ? cfg.aura : AU.color;
  const wrap = el.closest('.b3dwrap');
  if (wrap && !('aura' in cfg)) { wrap.classList.toggle('aura', !!aura); wrap.classList.toggle('breath', auraBreathes(aura)); if (aura) wrap.style.setProperty('--aura', aura); }
  return B3.attach(el, { colors: cfg.colors, side: cfg.side, onPick: muscleClick, skin: SK, glow: cfg.glow, aura, pulse: cfg.pulse || pulseNow, viewKey }).catch((e) => { el.classList.add('sem3d'); throw e; }).then((ok) => {
    if (!ok) { el.classList.add('sem3d'); return ok; } // sem 3D, o desenho 2D (escondido enquanto o 3D carrega) passa a aparecer
    if (corpo) C.mounted(); else B3.setShape(null); // a forma do usuário só aparece na tela Corpo
    B3.setAuraBreath(ANIM_ON && auraBreathes(aura)); // aura azul gelo: o brilho sobe e desce (só com as animações ligadas)
    return ok;
  });
}

/* ---------- telas: Treino ---------- */

/** Objetivo do perfil (Corpo > Perfil): faixa de repetições inicial e dica do Coach. */
const GOAL_REPS = { hipertrofia: [6, 12], recomposicao: [8, 12], definicao: [10, 15] };
const GOAL_TIP = {
  hipertrofia: 'Foco em hipertrofia: 6 a 12 repetições, perto da falha técnica, subindo a carga aos poucos.',
  recomposicao: 'Foco em recomposição: 8 a 12 repetições com progressão de carga, e cardio leve nos dias de descanso.',
  definicao: 'Foco em definição: mantenha a carga, 10 a 15 repetições com descanso curto, e some cardio na semana.',
};
const goalReps = (exId) => { const ex = BY_ID[exId]; if (ex?.time || ex?.km) return [8, 12]; return E.planFor(ex, st.body?.profile?.goal).slice(1); };
// Textos curtos (pedido do André, 17/11/2026: "os textos estão exagerados"): a explicação longa vai para um balão "?".
/** Botão "?" que abre um balão com o texto (e, opcional, um link "Saiba mais"). */
const qh = (t, h, link = '') => `<button type="button" class="qh" data-action="qhelp" data-t="${esc(t)}" data-h="${esc(h)}"${link ? ` data-l="${esc(link)}"` : ''} aria-label="O que é: ${esc(t)}">?</button>`;
function closeQh() { document.getElementById('qpop')?.remove(); }
function openQh(b) {
  const was = document.getElementById('qpop'); closeQh(); if (was && was.dataset.for === b.dataset.t) return;
  const pop = document.createElement('div'); pop.id = 'qpop'; pop.dataset.for = b.dataset.t; pop.dataset.y = String(window.scrollY); pop.setAttribute('role', 'tooltip');
  pop.innerHTML = `<b>${esc(b.dataset.t)}</b><p>${esc(b.dataset.h)}</p>${b.dataset.l ? `<a href="${esc(b.dataset.l)}">Saiba mais${ic('right')}</a>` : ''}`;
  document.body.appendChild(pop);
  const r = b.getBoundingClientRect(); const w = Math.min(300, window.innerWidth - 24);
  pop.style.width = `${w}px`; pop.style.left = `${Math.max(12, Math.min(window.innerWidth - w - 12, r.right - w + 14))}px`;
  const h = pop.offsetHeight; const below = r.bottom + 8 + h < window.innerHeight - 80;
  pop.style.top = `${below ? r.bottom + 8 : Math.max(12, r.top - 8 - h)}px`; pop.classList.add(below ? 'qbaixo' : 'qcima'); // nomes próprios: 'up' é outra classe do app (colidia)
}
document.addEventListener('pointerdown', (e) => { const p = document.getElementById('qpop'); if (p && !p.contains(e.target) && !e.target.closest?.('.qh')) closeQh(); }, true);
window.addEventListener('scroll', () => { const p = document.getElementById('qpop'); if (p && Math.abs(window.scrollY - +p.dataset.y) > 40) closeQh(); }, { passive: true }); // rolar de verdade fecha; um ajuste pequeno não window.addEventListener('hashchange', closeQh);

/** Coach em poucas palavras: os músculos em recuperação viram etiquetas; a dica do objetivo fica no "?". */
function coachHtml(rec, next) {
  const tip = GOAL_TIP[st.body?.profile?.goal] || GOAL_TIP.hipertrofia;
  let body;
  if (!st.sessions.length) body = '<span>Faça o primeiro treino para eu acompanhar a recuperação.</span>';
  else {
    const weak = Object.entries(rec).filter(([, v]) => v.pct < 85).sort((a, b) => a[1].pct - b[1].pct);
    if (!weak.length) body = `<span class="cok">${ic('check')}Tudo descansado. Bom dia para treinar.</span>`;
    else {
      const used = next ? new Set(next.items.flatMap((i) => (BY_ID[i.ex]?.primaries || []))) : null;
      const clash = used ? weak.filter(([m, v]) => used.has(m) && v.pct < 40).map(([m]) => MUSCLES[m]) : [];
      body = `<span class="cmain">${ic('moon')}<span>Recuperando</span>${weak.slice(0, 3).map(([m]) => `<span class="cchip">${MUSCLES[m]}</span>`).join('')}</span>
        ${next ? (clash.length ? `<span class="cwarn">Hoje usa ${esc(clash.join(', '))}: considere trocar</span>` : `<span class="cok">${ic('check')}Hoje evita os mais cansados</span>`) : ''}`;
    }
  }
  return `<div class="coach"><b>COACH</b><div class="cbody">${body}</div>${qh('Coach', tip)}</div>`;
}
function coachText(rec, next) { const t = GOAL_TIP[st.body?.profile?.goal] || GOAL_TIP.hipertrofia; return `${coachBase(rec, next)} ${t}`; }
function coachBase(rec, next) {
  if (!st.sessions.length) return 'Registre seu primeiro treino para eu estimar a recuperação dos músculos.';
  const weak = Object.entries(rec).filter(([, v]) => v.pct < 85).sort((a, b) => a[1].pct - b[1].pct);
  if (!weak.length) return 'Todos os músculos descansados. Dia perfeito para treinar.';
  const names = weak.slice(0, 3).map(([m]) => MUSCLES[m]).join(', ');
  let msg = `Ainda em recuperação: ${names}.`;
  if (next) {
    const used = new Set(next.items.flatMap((i) => (BY_ID[i.ex]?.primaries || [])));
    const clash = weak.filter(([m, v]) => used.has(m) && v.pct < 40).map(([m]) => MUSCLES[m]);
    msg += clash.length ? ` O próximo treino usa ${clash.join(', ')}; considere adiar ou trocar.` : ' O próximo treino evita os mais cansados.';
  }
  return msg;
}

function planText(plan) {
  const ws = plan.map((p) => p.w).filter((w) => w > 0);
  if (!ws.length) return '';
  const lo = Math.min(...ws); const hi = Math.max(...ws);
  return ` · ${lo === hi ? fmt(lo) : `${fmt(lo)}-${fmt(hi)}`} kg`;
}

/* ---------- fase 3: XP total e desafios da semana ---------- */

/** Músculos principais das rotinas da agenda (o desafio do músculo atrasado só usa músculos que você treina). */
function planMuscles() {
  const ids = new Set((st.agenda?.days || []).filter(Boolean));
  const rs = st.routines.filter((r) => ids.has(r.id));
  return [...new Set(rs.flatMap((r) => r.items.flatMap((it) => BY_ID[it.ex]?.primaries || [])))];
}
/** Desafios da semana atual: gerados uma vez (pelo histórico até domingo anterior) e guardados. */
function ensureChallenges(now = Date.now()) {
  if (!st.challenges || typeof st.challenges !== 'object') st.challenges = {};
  const w0 = G.weekStart(now);
  CH.setContext(() => ({ measures: st.body?.measures || [], wodRecords: wodRecs(), auxDesde: st.auxDesde }));
  const prev = st.challenges[G.weekStart(w0 - 3 * 86400000)];
  const make = () => CH.makeWeek({ sessions: st.sessions, exercises: BY_ID, now, goal: st.settings.weekGoal || 4, planMuscles: planMuscles(),
    agendaDays: (st.agenda?.days || []).map((d, i) => (d ? i : -1)).filter((i) => i >= 0), prevKeys: (prev?.list || prev || []).map?.((c) => c.key).filter(Boolean) || [] });
  const cur = st.challenges[w0];
  if (!cur) { st.challenges[w0] = make(); S.save(); } else if (cur.starter) {
    const fresh = make(); // histórico importado no meio da semana: troca os desafios de começo, se nenhum foi concluído
    if (CH.shouldUpgrade(cur, fresh, CH.weekStatus(cur, st.sessions, BY_ID))) { st.challenges[w0] = fresh; S.save(); }
  }
  return st.challenges[w0];
}
/** Marcas novas das Vias clássicas, por sessão, para o XP: Map(sessão → { nome do clássico, marcas }). */
function viasXp(sessions) {
  return new Map([...VI.marcas(sessions).novas].map(([s, v]) => [s, { nome: CLS.acha(v.id)?.nome || v.id, marcas: v.marcas }]));
}
/** Todo o XP: treinos (recordes refeitos em ordem) + metas semanais + desafios concluídos. */
function xpAll(sessions = st.sessions) {
  const ch = CH.challengesXP(st.challenges, sessions, BY_ID);
  return { ...G.xpLedger(sessions, BY_ID, goalFn(), ch.xp, WOD.recordSessions(sessions), viasXp(sessions)), ch, treinos: G.countedTreinos(sessions) };
}
/** Conjunto de nomes de nível em uso no nível `lv` (B opcional, liberado junto com o Ouro; 20/11/2026). */
const titleSet = (lv) => P.currentTitleSet(st.settings.levelNames, lv);
/** Nível pelo XP e pelos treinos (os dois juntos, revisão de 14/11/2026), com o nome no conjunto escolhido. */
/** Nomes de nível no feminino quando o Avatar do perfil é feminino (07/12/2026). */
const femNames = () => st.body?.profile?.sex === 'F';
const guerreiros = () => (femNames() ? 'guerreiras' : 'guerreiros');
const levelOf = (all = xpAll()) => { const L = G.levelInfo(all.total, all.treinos); L.title = G.levelTitle(L.level, titleSet(L.level), femNames()); return L; };
/** O que falta para o próximo nível, em XP e/ou treinos. */
const needText = (L) => G.missingText(L.xpMissing, L.trMissing);
const DIF_N = { leve: 1, medio: 2, dificil: 3 };
/** Linhas dos desafios (cartão da tela Treino e tela de regras). */
const chalRows = (list) => list.map((c) => `<div class="crow ${c.ok ? 'ok' : ''}"><span class="dif d${DIF_N[c.d]}">${CH.CH_LABEL[c.d]}</span><span class="ct">${esc(CH.challengeText(c, MUSCLES))}</span><span class="cx num-d">${c.ok ? `${ic('check')}${c.xp}` : `+${c.xp}`}</span>
  <span class="cp"><span class="bar"><i style="width:${Math.round(c.pct * 100)}%"></i></span>${fmt(c.val)}/${c.target}</span></div>`).join('');
/** Cartão "Desafios da semana" (opção A, aprovada em 11/11/2026). */
function chalCard(mini = false) {
  const wk = ensureChallenges(); const list = CH.weekStatus(wk, st.sessions, BY_ID);
  const total = list.reduce((n, c) => n + c.xp, 0); const got = list.filter((c) => c.ok).reduce((n, c) => n + c.xp, 0);
  const why = `${wk.starter ? 'Desafios de começo: com 3 treinos em 2 semanas, eles passam a ser feitos pelo seu histórico.' : 'Feitos sob medida pelo seu histórico.'} Se não fechar, tudo bem: na segunda vêm outros, sem perder nada.`;
  // Início (22/11/2026): o mesmo conteúdo em menos altura; "Como funciona" fica no "?" e compartilhar vira um botão no título
  if (mini) return `<section class="card chal cdense"><div class="chead"><span class="kicker acc">Desafios da semana</span>${qh('Desafios da semana', `Toda segunda chegam 3 desafios, que valem até domingo. ${why}`, '#/conquistas/desafios')}${list.length && list.every((c) => c.ok) ? `<button class="icon small" data-action="share-chal" aria-label="Compartilhar: fechei os ${list.length} desafios">${ic('share')}</button>` : ''}<b class="num-d" data-count>${got ? `+${got} de ${total} XP` : `+${total} XP`}</b></div>
    ${chalRows(list)}</section>`;
  return `<section class="card chal"><div class="chead"><span class="kicker acc">Desafios da semana · até domingo</span><b class="num-d" data-count>${got ? `+${got} de ${total} XP` : `+${total} XP`}</b></div>
    ${chalRows(list)}
    ${list.length && list.every((c) => c.ok) ? `<button class="btn small acc block" data-action="share-chal">${ic('share')}Compartilhar: fechei os ${list.length}</button>` : ''}
    <p class="cfoot">${wk.starter ? `<span class="cstart">${ic('sparkle')}Desafios de começo</span>` : ''}<a href="#/conquistas/desafios">Como funciona</a>${qh('Desafios da semana', why, '#/conquistas/desafios')}</p></section>`;
}

const wkDots = (wk) => `<div class="wkdots">${wk.days.map((d, i) => `<span class="${d ? 'on' : ''}${i === wk.today ? ' today' : ''}">${'STQQSSD'[i]}</span>`).join('')}</div>`;
/** O que falta para o próximo nível em poucas palavras ("faltam 120 XP e 2 treinos", "falta 1 treino"); vazio se nada falta. */
function faltaNivel(L) {
  const fx = L.xpMissing ? `${L.xpMissing.toLocaleString('pt-BR')} XP` : ''; const ft = L.trMissing ? `${L.trMissing} treino${L.trMissing === 1 ? '' : 's'}` : '';
  return fx || ft ? `falta${(L.xpMissing || L.trMissing > 1) ? 'm' : ''} ${[fx, ft].filter(Boolean).join(' e ')}` : '';
}
/** `semNivel` (aba Níveis, 28/11/2026): o nível e o nome já estão no card do XP total logo acima, então este card fica só com
 *  a dica do que falta, a barra e as etiquetas. */
function heroHtml(link = true, dots = true, semNivel = false) {
  const goal = st.settings.weekGoal || 4;
  const L = levelOf(); const nivel = !semNivel;
  const f = faltaNivel(L); const max = L.level >= G.LEVEL_REQ.length - 1;
  const dica = `<p class="hdica">${max ? 'Nível máximo' : f ? `Para subir, ${f}` : 'Pronto para subir'}</p>`;
  const wk = G.weekProgress(st.sessions, goal); const gs = G.goalStreak(st.sessions, goalFn()); const ds = G.dayStreak(st.sessions);
  const ks = skinNow();
  const skc = ks.risk ? `${ks.skin.nome}: ${ks.canSave ? `falta${ks.missing > 1 ? 'm' : ''} ${diaTxt(ks.missing)}` : 'cai na segunda'}` : ks.next ? `${ks.skin.nome} · ${ks.run}/${ks.need} sem.` : ks.skin.nome;
  const C = 2 * Math.PI * 30;
  const tag = link ? 'a href="#/conquistas"' : 'div';
  return `<${tag} class="hero${nivel ? '' : ' hnv'}">${nivel ? `<div class="lvlring"><svg viewBox="0 0 72 72"><defs><linearGradient id="lvgrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="s1"/><stop offset="1" class="s2"/></linearGradient></defs><circle cx="36" cy="36" r="30" class="lt"/><circle cx="36" cy="36" r="30" class="lr" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - L.pct)).toFixed(1)}" transform="rotate(-90 36 36)"/></svg><b>${L.level}</b><small>NÍVEL</small></div>` : ''}
    <div class="hinfo">${nivel ? `<div class="htop"><b>${L.title}</b><span class="xp" data-count>${L.xpMissing || !L.trMissing ? `${L.into}/${L.need} XP` : `${L.treinos}/${L.nextTreinos} treinos`}</span></div>` : dica}
      <div class="xpbar"><i style="width:${Math.round(L.pct * 100)}%"></i></div>
      ${dots ? wkDots(wk) : ''}
      <div class="hchips">${dots ? `<span>${ic('target')}${wk.done}/${goal} na semana</span>` : ''}${gs ? `<span class="hot">${ic('flame')}${gs} sem.</span>` : ''}${ds > 1 ? `<span>${ic('bolt')}${ds} dias</span>` : ''}<span class="skc${skinTight(ks) ? (ks.canSave ? ' risk' : ' lost') : ''}"><i style="background:${ks.skin.base}"></i>${skc}</span></div></div></${link ? 'a' : 'div'}>`;
}

/* ---------- tela: Início (pedido de 12/11/2026; blocos nesta ordem, sem acréscimos) ---------- */

let datesMemo = { key: '', dates: {} };
let wodMemo = { key: '', set: new Set() };
/** Treinos que bateram o recorde do Wod (todo o histórico; serve para qualquer prefixo). Guardado até o histórico mudar. */
function wodRecs() {
  const ss = st.sessions; const key = `${ss.length}:${ss[0]?.id}:${ss[ss.length - 1]?.id}`;
  if (wodMemo.key !== key || wodMemo.ref !== ss) wodMemo = { key, ref: ss, set: WOD.recordSessions(ss) };
  return wodMemo.set;
}
/** A subida em andamento (ou null sem plano aceito): semana, bandeiras, sequência e cume, tudo tirado do histórico (js/subida.js). */
const subidaNow = () => SU.progresso(st.subida, st.sessions, { goal: goalFn() });
/** A imagem do Início: o cume em uso (coleção de cumes, js/colecao.js) ou a pedra do Wod em uso, se a pessoa a tem (js/pedras.js). Sem coleção guardada, o Básico. */
const cumeEmUso = () => PE.imagem(COL.reparar(st.cumes), PE.reparar(st.pedras));
/** Mapa do percurso que a pessoa escolheu por último no mapa em tela cheia: 'dark' (Mapa, o padrão) ou 'sat' (Satélite). */
const mapaEstilo = () => (st.settings.mapaEstilo === 'sat' ? 'sat' : 'dark');
/**
 * A coleção de cumes em dia com o histórico: o que a pessoa tem (`col`), o que o histórico dá (`g`), as escolhas de 1 entre 3 que
 * ela ainda não fez (`pend`) e os movimentos do Premium que pode dar (`anim`). Só grava quando algo muda (cume novo do Premium,
 * oferta nova, primeiro cume da subida): o campo `st.cumes` é opcional e nasce aqui.
 */
function colecaoNow() {
  const p = subidaNow(); const antes = COL.reparar(st.cumes);
  const g = COL.ganhos(st.sessions, { goal: goalFn(), topo: !!antes.topo || !!p?.noCume });
  const r = COL.atualizar(antes, g, { topo: p?.noCume ? (p.cumeEm || Date.now()) : 0 });
  if (r.mudou) { st.cumes = r.col; S.save(); }
  return { col: r.col, g, pend: COL.pendentes(r.col, g), anim: COL.animPendentes(r.col, g) };
}
/**
 * As Pedras do Wod em dia com o histórico (js/pedras.js; 05/12/2026): o que a pessoa tem (`ped`), o que o histórico dá (`g`), as
 * escolhas de pedra comum que ela ainda não fez (`pend`) e as Premium que pode escolher (`pendP`). Como `colecaoNow`: só grava
 * quando algo muda (Premium que entraram sozinhas, oferta nova); o campo `st.pedras` é opcional e nasce aqui.
 */
function pedrasNow() {
  const g = PE.ganhos(st.sessions); const r = PE.atualizar(PE.reparar(st.pedras), g);
  if (r.mudou) { st.pedras = r.ped; S.save(); }
  return { ped: r.ped, g, pend: PE.pendentes(r.ped, g), pendP: PE.pendPremium(r.ped, g) };
}
/**
 * Lembretes do Android (js/avisos.js; pedido do André, 24/11/2026): refaz a lista com o que o app sabe agora e troca o que
 * estava agendado. Só no APK. O app não roda em segundo plano, então isto é chamado ao abrir, ao ir para o fundo e ao
 * mexer nas chaves dos Ajustes. Antes do cadastro (primeiro acesso) nada é agendado.
 */
function avisosNow() {
  if (!N.temLembretes() || !st.onboarded) return;
  try {
    const pd = pedrasNow(); // escolhas de pedra do Wod (comuns e Premium) usam o mesmo lembrete do cume (05/12/2026)
    N.lembretes(AV.lembretes({ agenda: st.agenda, routines: st.routines, sessions: st.sessions, goal: goalFn(), cumePend: colecaoNow().pend, pedraPend: pd.pend + pd.pendP,
      ativo: !!st.active, livre: livreN() > 0 && !livreOk().ed, cfg: AV.cfgDe(st.settings.avisos) }), AV.idsParaCancelar());
  } catch (e) { console.warn('lembretes', e); }
}
/** Conquistas com o histórico atual (inclui as do Wod). */
// Catálogo da 1.0 (js/badges.js), com a arte de cada badge no campo `icon` (js/badgeart.js), no estado dela:
// conquistada, em progresso ou bloqueada.
const badgeState = (x) => (x.got ? 'got' : x.val > 0 ? 'prog' : 'lock');
document.body.insertAdjacentHTML('beforeend', BA.DEFS_SVG); // gradientes dos acabamentos, uma vez só na página
/**
 * Badges com o histórico atual. O que já foi ganho fica guardado em `st.badges` ({ id: data }) e não se perde: nem
 * apagando um treino, nem mudando a meta (decisão do André, 21/11/2026). A meta de cada semana vem de `st.goalLog`.
 */
function badgesKept() {
  const list = BD.evaluate(st.sessions, BY_ID, { goal: goalFn(), wodRecords: wodRecs(), plano: SU.valida(st.subida) ? +st.subida.criada : null, trilha: SU.trilhaBadges(subidaNow()) }); /* plano: quem tem uma subida aceita ganha a "Acampamento base", na data do aceite */
  const kept = st.badges; let novo = false;
  for (const b of list) if (b.got && kept[b.id] == null) { kept[b.id] = b.date ?? Date.now(); novo = true; }
  if (novo) S.save();
  return list.map((b) => (kept[b.id] != null ? { ...b, got: true, val: b.target, date: kept[b.id] } : b));
}
function badgesNow() { return badgesKept().map((x) => ({ ...x, icon: BA.badgeSvg(x, { state: badgeState(x), pct: x.val / x.target, size: 48 }) })); }
/** Resumo de nível e badges para a planilha do André (07/12/2026, js/uso.js resumoConq): null sem o aceite da pessoa. */
function conqNow() {
  if (!US.enviaConq(US.lerConq())) return null;
  try { const L = levelOf(); return US.resumoConq({ nivel: L.level, xp: L.xp, acab: P.SKIN_ORDER[skinNow().tier], badges: badgesKept() }); } catch { return null; }
}
/** Badges que uma lista de treinos dá por si (sem as guardadas em st.badges). */
function badgesDe(sessions) {
  const sub = SU.progresso(st.subida, sessions, { goal: goalFn() });
  return BD.evaluate(sessions, BY_ID, { goal: goalFn(), wodRecords: WOD.recordSessions(sessions), plano: SU.valida(st.subida) ? +st.subida.criada : null, trilha: SU.trilhaBadges(sub) });
}
/**
 * O que apagar o treino `s` tira (decisão do André, 30/11/2026: "Se eu apagar um treino, o App tem que avisar que os itens
 * adquiridos com a conclusão serão perdidos"). XP, nível, aura, acabamento, recordes e desafios já saem sozinhos (são refeitos
 * dos treinos). O que fica guardado e precisa sair: as badges que só este treino dava (as outras guardadas continuam: sequência
 * quebrada, meta mudada, rota apagada não tiram badge) e, na coleção, o último cume ganho e o movimento que o histórico não dá mais.
 * Pedras do Wod (05/12/2026): a pedra que o histórico sem o treino não dá mais sai (a mais recente primeiro) e a oferta não devida some
 * (`ped`, `tirouP` = { pedras, oferta }).
 */
function perdaDe(s) {
  const sem = st.sessions.filter((x) => x !== s);
  const xa = xpAll(); const xb = xpAll(sem); const L0 = levelOf(xa); const L1 = levelOf(xb);
  const semB = badgesDe(sem); const fica = new Set(semB.filter((b) => b.got).map((b) => b.id));
  const badges = badgesDe(st.sessions).filter((b) => b.got && !fica.has(b.id) && st.badges[b.id] != null);
  const datas = Object.fromEntries(semB.filter((b) => b.got && b.date != null).map((b) => [b.id, b.date]));
  const antes = COL.reparar(st.cumes); const topoSai = !!antes.topo && antes.topo === s.date; // o treino fincou a bandeira do cume da subida
  const g = COL.ganhos(sem, { goal: goalFn(), topo: !!antes.topo && !topoSai });
  const dev = COL.devolver({ ...antes, topo: topoSai ? 0 : antes.topo }, g);
  const vias = VI.perdidas(st.sessions, s).map((v) => ({ nome: CLS.acha(v.id)?.nome || v.id, marcas: v.marcas })); // marcas que nenhum outro treino dá
  const devP = PE.devolver(PE.reparar(st.pedras), PE.ganhos(sem));
  return { xp: Math.max(0, xa.total - xb.total), L0, L1, badges, datas, recs: sessionRecordNames(s), col: dev.col, tirou: dev.tirou, vias, ped: devP.ped, tirouP: devP.tirou };
}
const datesNow = (goal) => Object.fromEntries(badgesNow(goal).filter((b) => b.date != null).map((b) => [b.id, b.date]));
/**
 * A meta de cada semana (`st.goalLog`), como função: segunda-feira (ms) → meta que valia. Usada pelas badges, pelo XP
 * da meta e pela sequência de semanas: mudar a meta vale desta semana em diante e não mexe nas anteriores (decisão do
 * André, 21/11/2026). Se a meta mudou por fora (backup, importação), registra a partir desta semana.
 */
function goalFn() {
  const g = st.settings.weekGoal || 4;
  if (BD.goalAt(st.goalLog, G.weekStart(Date.now()), g) !== g) st.goalLog = BD.logGoal(st.goalLog, g);
  return (wk) => BD.goalAt(st.goalLog, wk, g);
}
/** Grupos da coleção, na ordem da tela: { id, nome, ids }. */
const BSERIES = BD.GROUPS.map((g) => ({ id: g.id, nome: g.nome, ids: BD.CATALOG.filter((b) => b.group === g.id).map((b) => b.id) }));
const serieOf = (id) => BSERIES.find((s) => s.ids.includes(id)) || null;
/** Ícone de uma conquista guardada no resumo do treino (`sess.fin.fresh`): a arte, pelo id; treinos antigos guardaram o emoji. */
const finIcon = (b, size = 40) => { const c = BD.CATALOG.find((x) => x.id === b.id); return c ? BA.badgeSvg(c, { size }) : esc(b.icon || ''); };
/** Datas das conquistas (refaz o histórico inteiro): guardadas até mudar o histórico ou a meta. */
function badgeDates(goal) {
  const key = `${st.sessions.length}:${st.sessions.reduce((m, x) => Math.max(m, x.date), 0)}:${goal}`;
  if (datesMemo.key !== key) datesMemo = { key, dates: datesNow(goal) };
  return datesMemo.dates;
}
const shortDate = (t) => new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
/** Ritmo em segundos por km como "5:30". */
const paceTxt = (secPerKm) => mmss(Math.round(secPerKm));
function recordText(x) {
  if (x.kind === 'km') return `${fmt(x.km)} km`;
  if (x.kind === 'pace') return `${paceTxt(x.r / x.km)}/km em ${fmt(x.km)} km`;
  if (x.kind === 'sec') return `${fmt(x.r)} s`;
  if (x.kind === 'reps') return SJ.isJump(x.ex) ? SJ.jumpText(fmt(x.r), x.dup) : `${fmt(x.r)} repetições`;
  return `${fmt(x.w)} kg × ${fmt(x.r)} · 1RM estimado ${fmt(x.e1)} kg`;
}

/** Linha de recorde (Início e lista completa): toque abre o popup com a série do recorde. `i` = posição na lista completa. */
const recRow = (x, i) => `<button class="hrow" data-action="rec-info" data-i="${i}"><span class="hi star">★</span><span class="grow"><b>${esc(BY_ID[x.ex]?.nome || x.ex)}</b><small class="muted">${recordText(x)}</small></span><small class="muted">${shortDate(x.date)}</small></button>`;
const recList = () => G.recentRecords(st.sessions, BY_ID, Infinity);

/** Popup de um recorde (pedido do André, 15/11/2026): a série que deu o recorde, a marca anterior, o treino e o dia. */
/** Ícone de compartilhar no canto superior direito dos popups (pedido do André, 15/11/2026). */
const popShare = (action, data, label) => `<button class="icon popshare" data-action="${action}" ${data} aria-label="${label}" title="${label}">${ic('share')}</button>`;
function recInfo(x) {
  const side = x.side ? ` (lado ${x.side === 'D' ? 'direito' : 'esquerdo'})` : '';
  if (x.kind === 'reps' && SJ.isJump(x.ex)) { // corda: em saltos; o duplo conta em dobro na comparação
    return { what: 'Recorde de saltos', serie: SJ.jumpText(fmt(x.r), x.dup), big: `${fmt(x.r)}`, unit: x.dup ? 'saltos duplos' : 'saltos', before: x.before ? `${fmt(x.before)} saltos${x.dup ? ' (simples equivalentes)' : ''}` : '' };
  }
  const what = { load: 'Recorde de carga', reps: 'Recorde de repetições', sec: 'Recorde de tempo', km: 'Recorde de distância', pace: 'Recorde de ritmo' }[x.kind];
  const serie = x.kind === 'load' ? `${fmt(x.w)} kg × ${fmt(x.r)} repetições${side}`
    : x.kind === 'reps' ? `${fmt(x.r)} repetições${x.w ? ` com ${fmt(x.w)} kg` : ''}${side}`
    : x.kind === 'sec' ? `${mmss(x.r)}${side}`
    : x.kind === 'km' ? `${fmt(x.km)} km em ${mmss(x.r)}` : `${fmt(x.km)} km em ${mmss(x.r)}`;
  const big = x.kind === 'load' ? `${fmt(x.e1)} kg` : x.kind === 'reps' ? `${fmt(x.r)}` : x.kind === 'sec' ? mmss(x.r) : x.kind === 'km' ? `${fmt(x.km)} km` : `${paceTxt(x.r / x.km)}/km`;
  const unit = x.kind === 'load' ? '1RM estimado' : x.kind === 'reps' ? 'repetições' : x.kind === 'sec' ? 'de tempo' : x.kind === 'km' ? 'de distância' : 'de ritmo';
  const before = !x.before ? '' : x.kind === 'load' ? `${fmt(x.before)} kg (1RM estimado)` : x.kind === 'reps' ? `${fmt(x.before)} repetições`
    : x.kind === 'sec' ? mmss(x.before) : x.kind === 'km' ? `${fmt(x.before)} km` : `${paceTxt(x.before)}/km`;
  return { what, serie, big, unit, before };
}
function recPopup(x, i) {
  const ex = BY_ID[x.ex]; const { what, serie, big, unit, before } = recInfo(x);
  const sess = st.sessions.find((s) => s.id === x.sid);
  return `<div class="recpop">${popShare('share-rec', `data-i="${i}"`, 'Compartilhar recorde')}<span class="hi star big">★</span><small class="kicker acc">${what}</small><h2>${esc(ex?.nome || x.ex)}</h2>
    <div class="recbig"><b class="num-d">${big}</b><small>${unit}</small></div>
    <div class="recrows"><div><small class="muted">Série</small><b>${serie}</b></div>
      ${before ? `<div><small class="muted">Antes</small><b>${before}</b></div>` : ''}
      <div><small class="muted">Treino</small><b>${esc(x.sname || 'Treino')}</b></div>
      <div><small class="muted">Dia</small><b>${cap(new Date(x.date).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</b></div></div>
    ${sess ? `<a class="btn block outline" href="#/sessao/${sess.id}" data-action="close-go">Ver o treino</a>` : ''}
    <a class="btn block ghost" href="#/ex/${encodeURIComponent(x.ex)}" data-action="close-go">Ver o exercício</a>
    <button class="btn block" data-action="close">Fechar</button></div>`;
}

/** Todos os recordes, mais novo primeiro (link "Ver todos" do Início). */
function recsAllPopup() {
  const all = recList();
  return `<div class="recall"><h2>Todos os recordes (${all.length})</h2><p class="hint">Toque num recorde para ver a série, o treino e o dia.</p>
    <div class="recscroll">${all.map((x, i) => recRow(x, i)).join('')}</div><button class="btn block" data-action="close">Fechar</button></div>`;
}

/** Popup de uma conquista da Coleção (pedido do André, 15/11/2026): o critério e, se já ganha, quando e em qual treino. */
function badgePopup(id) {
  const goal = st.settings.weekGoal || 4; const list = badgesNow(goal); const x = list.find((b) => b.id === id); if (!x) return '';
  const serie = serieOf(id);
  if (!x.got) {
    return `<div class="recpop"><span class="hi big dim">${x.icon}</span><small class="kicker acc">${esc(serie?.nome || 'Conquista')} · ${x.tierNome}</small><h2>${x.nome}</h2>
      <p class="muted">${x.desc}</p><div class="xpbar"><i style="width:${Math.round((x.val / x.target) * 100)}%"></i></div><p class="hint">${badgeProg(x, ' de ')}. Ainda não conquistada.</p>
      <button class="btn block" data-action="close">Fechar</button></div>`;
  }
  const date = datesNow(goal)[id]; const sess = date ? st.sessions.find((s) => s.date === date) : null;
  return `<div class="recpop">${popShare('share-badge', `data-id="${x.id}"`, 'Compartilhar conquista')}<span class="hi big">${x.icon}</span><small class="kicker acc">${esc(serie?.nome || 'Conquista')} · ${x.tierNome}</small><h2>${x.nome}</h2>
    <div class="recrows"><div><small class="muted">Critério</small><b>${x.desc}</b></div>
      ${date ? `<div><small class="muted">Conquistada em</small><b>${cap(new Date(date).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</b></div>` : ''}
      ${sess ? `<div><small class="muted">No treino</small><b>${esc(sess.name || 'Treino')}</b></div>` : ''}</div>
    ${badgeNext(list, x)}
    <p class="hint">${x.metric === 'plano' ? 'Conquistas não dão XP. Esta marca o dia em que você aceitou o plano da sua subida.' : 'Conquistas não dão XP: marcam marcos do seu histórico, recalculados dos treinos registrados.'}</p>
    ${sess ? `<a class="btn block outline" href="#/sessao/${sess.id}" data-action="close-go">Ver o treino</a>` : ''}
    <button class="btn block" data-action="close">Fechar</button></div>`;
}

/** Grupos retráteis da aba Conquistas do Início: o que o usuário abre ou fecha fica lembrado; `dflt` = como começam. */
const hopen = (k, dflt = false) => ((ui.hopen?.[k] ?? dflt) ? 'open' : '');
/* O Início tinha duas abas (22/11/2026); a de Conquistas foi para Nível e conquistas > Badges > Destaques (pedido do André, 24/11/2026). */
function inicio() {
  const goal = st.settings.weekGoal || 4;
  const pf = st.body?.profile || {}; const who = callName(pf);
  // saudação no lugar do título (o nome vem de "como quer ser chamado"; "Pronta" com o avatar feminino), com a data embaixo
  const sub = subidaNow(); // a subida (rotina sugerida aceita), ou null
  // etapa 4 (24/11/2026): a foto do cume em uso inteira no alto, com a saudação por cima; a foto abre a coleção de cumes.
  // Quem tem a subida vê a trilha por cima da foto e o rótulo que leva à tela da subida; quem não tem vê só a foto e o texto.
  const cl = colecaoNow(); const k = cumeEmUso(); const vivo = ANIM_ON && COL.animado(cl.col, k); // k pode ser uma pedra do Wod (sem movimento)
  const aviso = cl.pend ? `${cl.pend} cume${cl.pend === 1 ? '' : 's'} para escolher` : cl.col.novo.length ? 'cume novo do Premium' : cl.anim ? `${cl.anim} movimento${cl.anim === 1 ? '' : 's'} para dar` : '';
  const head = `<div class="phead pcume"><header class="top hola ctopo"><a class="cfundo" href="#/conquistas/cumes" aria-label="${CU.ehPedra(k) ? 'Sua pedra' : 'Seu cume'}: ${CU.nome(k)}. Abrir a coleção de cumes">${CU.palco(k, { vivo })}</a>${sub ? CU.trilhaTopo(k, sub.W, sub.feitas) : ''}
    <div class="hbrand">${marca(36)}<div class="hhello"><h1>Olá${who ? ` ${esc(who)},` : '!'} <span>Pront${pf.sex === 'F' ? 'a' : 'o'} pra ascensão?</span></h1><small class="kicker">${esc(new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }))}</small></div></div>
    <a class="icon" href="#/ajustes" aria-label="Ajustes">${ic('gear')}</a>
    ${sub ? `<a class="cleg${sub.noCume ? ' topo' : ''}" href="#/subida" aria-label="Sua subida: ${subidaOnde(sub)}, ${sub.feitas} de ${sub.W} bandeiras. Abrir a subida">${sub.noCume ? 'Você chegou ao cume' : 'Sua subida'} <i aria-hidden="true">·</i> <span>${sub.noCume ? 'ver a reavaliação' : subidaOnde(sub)}</span></a>` : ''}
    ${aviso ? `<a class="cchip" href="#/conquistas/cumes">${aviso}</a>` : ''}</header></div>`;
  // meta da semana, com os dias na horizontal
  const wk = G.weekProgress(st.sessions, goal); const bonus = G.XP_RULES.goalPer * goal;
  const left = Math.max(0, goal - wk.done);
  const meta = `<section class="card hmeta"><div class="row"><h3 class="grow">Meta da semana</h3>${qh('Meta da semana', `Quantos treinos você quer fazer de segunda a domingo. Bater a meta rende ${bonus} XP. A chama, no card do nível, conta as semanas seguidas com a meta batida.`)}<b class="num-d${left ? '' : ' hit'}" data-count>${wk.done}/${goal}</b></div>
    ${wkDots(wk)}<small class="hleft">${left ? `falta${left === 1 ? '' : 'm'} ${left} treino${left === 1 ? '' : 's'} · +${bonus} XP` : `meta batida · +${bonus} XP`}</small>${sub ? `<small class="hsub">${subidaLinha(sub, goal)}</small>` : ''}</section>`;
  // ordem pedida em 22/11/2026: o treino do dia, o nível, a meta da semana e os desafios; o botão de treinar fica no primeiro card
  // o topo com a foto ocupa a altura que sobrar na tela, até a foto inteira (styles.css, .pcume; topoFit)
  return `${head}<div class="hfit fitpage${sub ? ' sub' : ''}">${hojeCard(sub && sub.primeiro && !sub.noCume)}${heroHtml(true, false)}${meta}${chalCard(true)}</div>`;
}

/** Texto curto de onde a pessoa está na subida (rótulo da faixa do Início e tela da subida). */
const subidaOnde = (p) => (p.noCume ? 'cume alcançado' : p.aquece ? 'começa na segunda' : p.semana > p.W ? `semana ${p.semana}` : `semana ${p.semana} de ${p.W}`);
/** Linha da subida no card "Meta da semana": bandeiras e sequência; no começo, o que finca a primeira bandeira. */
function subidaLinha(p, goal) {
  const tr = `<b>${goal} treino${goal === 1 ? '' : 's'}</b>`;
  if (p.noCume) return `Cume alcançado: <b>${p.W}</b> bandeiras em ${p.levou} semanas`;
  if (p.aquece) return `A trilha começa na segunda: ${tr} na semana fincam a bandeira`;
  if (!p.feitas) return `Sua primeira bandeira sai com ${tr} nesta semana`;
  return `<b>${p.feitas}</b> de ${p.W} semanas cumpridas${p.seguidas > 1 ? ` · ${p.seguidas} seguidas` : ''}`;
}
let topoObs = null;
/**
 * O topo do Início (a foto do cume) ocupa o que sobra da tela, até a foto inteira (pedido do André, 24/11/2026: a imagem inteira
 * no alto, sem rolagem na página). Quem dá a altura é o CSS (.pcume); aqui, em tela pequena, os outros cards cedem um pouco (até
 * três degraus) para a foto não ficar baixa demais, e a trilha é desenhada no tamanho real (some quando o topo fica muito baixo).
 * Refeito quando o topo muda de tamanho (girar a tela, janela dividida).
 */
function topoFit() {
  topoObs?.disconnect(); topoObs = null;
  const o = $('.ctopo'); const hf = $('#view > .hfit'); if (!o || !hf) return;
  const AP = ['ap1', 'ap2', 'ap3']; // degraus de aperto dos outros cards (styles.css), usados só quando o topo fica com menos de 150 px
  const fit = () => {
    hf.classList.remove(...AP);
    for (const c of AP) { if (o.clientHeight >= 150) break; hf.classList.add(c); }
    const h = o.clientHeight; o.classList.toggle('baixo', h < 116); o.classList.toggle('minimo', h < 92); CU.topos(o);
  };
  fit();
  if (typeof ResizeObserver === 'function') { topoObs = new ResizeObserver(fit); topoObs.observe(o); }
}

/* ---------- tela: a subida (etapa 3, 24/11/2026): a trilha inteira, as bandeiras e, no cume, a reavaliação ---------- */

/** Campos da reavaliação com as medidas, na ordem da tela (só aparece o que tem medição de antes e de agora). */
const REAV = ['weight', 'bf', 'chest', 'waist', 'abdomen', 'hip', 'armR', 'armFlexR', 'thighR', 'calfR'];
const sinal = (n, casas = 1) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmt(Math.abs(Math.round(n * 10 ** casas) / 10 ** casas))}`;
/** Legenda dos três trechos da trilha (a mesma do plano, no questionário). */
const subidaLegenda = (f) => `<div class="cad-leg"><span><i class="a"></i>acampamento base, ${f.adaptacao} sem</span><span><i class="p"></i>escalada, ${f.progressao} sem</span>${f.leve ? '<span><i class="l"></i>cume, semana leve</span>' : ''}</div>`;
function subida(arg = '') {
  if (arg === 'plano') return planoTela();
  const p = subidaNow(); const goal = st.settings.weekGoal || 4;
  const topo = (t) => `<header class="top"><button class="icon" data-action="back" data-fb="#/inicio" aria-label="Voltar">${ic('left')}</button><h1 class="grow small-h">${t}</h1></header>`;
  if (!p) return `${topo('Sua subida')}<div class="empty">Você ainda não tem uma subida. Responda ao questionário e o app monta um plano de treino com prazo, do acampamento base ao cume.</div>
    <button class="btn primary block" data-action="cad-rotina">Montar minha subida</button>`;
  const s = st.subida; const who = callName(st.body?.profile || {}); const f = s.fases || { adaptacao: 0, progressao: p.W, leve: 0 };
  const fasesOk = f.adaptacao + f.progressao + f.leve === p.W ? f : { adaptacao: 0, progressao: p.W, leve: 0 };
  const hero = `<section class="card subhero${p.noCume ? ' topo' : ''}"><span class="kicker">${p.noCume ? 'Cume alcançado' : subidaOnde(p)}</span>
    <h2 class="big">${p.noCume ? `${who ? `${esc(who)}, você` : 'Você'} chegou ao cume` : `${who ? `${esc(who)}, esta` : 'Esta'} é a sua subida`}</h2>
    ${CU.trilha(fasesOk, { cena: cumeEmUso(), feitas: p.feitas })}${subidaLegenda(fasesOk)}</section>`;
  const chips = p.lista.map((ok, i) => `<span class="${ok ? 'ok' : ok === false ? 'no' : 'now'}" aria-label="Semana ${i + 1}: ${ok ? 'meta batida' : ok === false ? 'sem a meta' : 'em andamento'}">${ok ? ic('check') : ok === false ? '·' : i + 1}</span>`).join('');
  // a semana em andamento, pela meta: treinos feitos e os que faltam para a bandeira (pedido do André, 24/11/2026)
  const wk = G.weekProgress(st.sessions, goal); const falta = Math.max(0, goal - wk.done); const tre = (n) => `${n} treino${n === 1 ? '' : 's'}`;
  const semana = `<div class="subwk"><div class="row"><b class="grow">Esta semana</b><b class="num-d${falta ? '' : ' hit'}">${wk.done}/${goal}</b></div>${wkDots(wk)}
    <small>${p.aquece ? `${tre(wk.done)} feito${wk.done === 1 ? '' : 's'}. A contagem das bandeiras começa na segunda.` : falta ? `${wk.done ? `${tre(wk.done)} feito${wk.done === 1 ? '' : 's'}, ` : ''}falta${falta === 1 ? '' : 'm'} ${tre(falta)} para fincar a bandeira desta semana` : 'Meta batida: a bandeira desta semana está fincada'}</small></div>`;
  const band = `<section class="card subband"><div class="row"><h3 class="grow">Bandeiras</h3>${qh('Bandeiras', `Cada semana em que você bate a meta (${goal} treino${goal === 1 ? '' : 's'}) finca uma bandeira e o ponto dourado sobe. Semana sem a meta não finca bandeira e o ponto fica onde está. O cume chega com ${p.W} bandeiras.`)}<b class="num-d">${p.feitas}/${p.W}</b></div>
    <p class="subl">${subidaLinha(p, goal)}</p>${chips ? `<div class="swk">${chips}</div>` : ''}${semana}</section>`; // a explicação fica no "?" (pedido do André, 24/11/2026: o card tinha texto demais)
  const tb = badgesNow().filter((x) => x.group === 'trilha');
  const trilha = `<section class="card"><div class="row"><h3 class="grow">Trilha Ascent</h3><b class="num-d">${tb.filter((x) => x.got).length}/${tb.length}</b></div><div class="badges b5">${tb.map((x) => badgeTile(x, false)).join('')}</div></section>`;
  const cartao = `<section class="card"><div class="row"><h3 class="grow">Cartão da subida</h3><button class="btn small outline" data-action="share-subida">${ic('share')}Ver o cartão</button></div>
    <p class="hint">A trilha e o resumo da subida numa imagem, para mandar a quem treina com você.</p></section>`;
  if (!p.noCume) return `${topo('Sua subida')}${hero}${meioCard(p)}${band}${trilha}${cartao}
    <div class="row gap subacts"><a class="btn outline grow" href="#/subida/plano">Ver o plano</a><button class="btn outline grow" data-action="cad-rotina">Refazer o plano</button></div>`;
  // no cume: a reavaliação (decisão do André: medidas, cargas da primeira semana e de agora, frequência e a próxima subida)
  const md = SU.medidas(st.body?.measures, s, REAV).slice(0, 6);
  const linha = (nome, a, b, un, d) => `<div class="rvl"><span>${esc(nome)}</span><b class="num-d">${a}</b><b class="num-d">${b}<small> ${un}</small></b><i class="${d.startsWith('+') ? 'up' : ''}">${d}</i></div>`;
  const medidas = `<section class="card subrv"><h3>Reavaliação com as medidas</h3>${md.length
    ? `<div class="rvl rvh"><span></span><small>antes</small><small>agora</small><i></i></div>${md.map((m) => { const F = FIELD[m.k]; return linha(F.label.replace(/ direit[oa]/, ''), fmt(m.antes), fmt(m.agora), F.unit, m.dif ? sinal(m.dif) : '0'); }).join('')}`
    : '<p class="hint">Sem medidas de antes e de agora para comparar. Registre o peso e a fita agora: na próxima subida a comparação aparece aqui.</p>'}
    <a class="btn small outline block" href="#/corpo">${md.length ? 'Registrar novas medidas' : 'Registrar medidas'}</a></section>`;
  const cg = SU.cargas(s, st.sessions, st.routines);
  const cargas = `<section class="card subrv"><h3>Cargas: primeiro treino e agora</h3>${cg.length
    ? cg.map((c) => linha(BY_ID[c.ex]?.nome || c.ex, fmt(c.antes), fmt(c.agora), 'kg', `${sinal(c.pct, 0)}%`)).join('')
    : '<p class="hint">Sem cargas registradas em dois treinos ou mais nos exercícios do plano.</p>'}</section>`;
  const freq = `<section class="card"><h3>Frequência</h3><p class="subl"><b>${p.W}</b> semanas cumpridas em ${p.levou}. Maior sequência: <b>${p.maior}</b> semana${p.maior === 1 ? '' : 's'}${p.limpa ? ', sem perder nenhuma: trilha limpa' : ''}.</p></section>`;
  return `${topo('Cume alcançado')}${hero}${medidas}${cargas}${freq}${trilha}${cartao}
    <div class="row gap subacts"><a class="btn outline grow" href="#/inicio">Voltar ao Início</a><button class="btn primary grow" data-action="cad-rotina">Montar a próxima subida</button></div>`;
}

/* ---------- a fase do plano no treino, a troca de exercício com motivo, o meio da trilha e a tela do plano (24/11/2026) ---------- */

const idsSubida = () => new Set(SU.valida(st.subida) ? st.subida.rotinas || [] : []);
/** Fase de agora da subida ('adaptacao', 'progressao' ou 'leve'); null sem subida, no cume ou com fases que não fecham com o prazo. */
function faseSubida() {
  const p = subidaNow(); const f = st.subida?.fases; if (!p || p.noCume || !f || f.adaptacao + f.progressao + f.leve !== p.W) return null;
  return PLN.faseAtual(f, p.feitas);
}
const FASES = { adaptacao: ['Acampamento base', '2 séries por exercício, com carga leve, para aprender o movimento.'], progressao: ['Escalada', 'Séries cheias. Quando você fecha o máximo de repetições em todas as séries, o app sugere subir a carga.'], leve: ['Semana leve do cume', 'Metade das séries, para chegar ao cume descansado.'] };
/** Exercícios que a pessoa pediu para o app não sugerir mais (settings.evita: { id: motivo }; opcional, criado na primeira troca com "não sugerir mais"). */
const evitaIds = () => Object.keys(st.settings.evita || {});
const catalogoPlano = (lugar) => Object.values(PLN.CATALOGO[lugar] || PLN.CATALOGO.gym).flat().map((o) => o.id);

/** Folha "Trocar exercício": o motivo, a pergunta "não sugerir mais" (feita na hora, pedido do André) e três parecidos para escolher. */
let trocaCtx = null; // { item, fora, lugar, motivo, lembrar, onPick(novoId, motivo, lembrou), volta?, orig?, origTxt? } (volta/orig: item sem plano, edição de rotina)
const EQ_NOME = { maq: 'máquina', polia: 'polia', halter: 'halteres', barra: 'barra', corpo: 'peso do corpo', outro: 'outro equipamento' };
/** Uma opção da troca: tocar na foto ou no nome abre o vídeo e a descrição (troca-ver); só o botão troca (pedido do André, 08/12/2026). */
const trRow = (e, sub, bt) => `<div class="prow-pick trrow" data-id="${esc(e.id)}"><button class="trver" data-action="troca-ver" data-id="${esc(e.id)}" aria-label="Ver ${esc(e.nome)}">${thumb(e)}<span class="exinfo"><b>${esc(e.nome)}</b><small class="muted">${sub}</small></span></button><button class="btn small acc" data-action="troca-pick" data-id="${esc(e.id)}">${bt}</button></div>`;
function trocaHtml() {
  const c = trocaCtx; const ex = BY_ID[c.item.ex]; const maq = ['maq', 'polia'].includes(SIM.eqDe(ex));
  const motivos = [['maq', maq ? 'Não tenho essa máquina' : 'Não tenho esse equipamento'], ['nao', 'Não posso fazer'], ['gosto', 'Não gosto'], ['so', 'Só trocar']];
  // o que saiu nas trocas (o anterior e o do plano) volta como opção, fora dos três parecidos: a semelhança não vale nos dois sentidos (08/12/2026)
  const volta = (c.volta || PLN.voltas(c.item)).filter((id) => BY_ID[id] && !evitaIds().includes(id) && !c.fora.includes(id)); const doPlano = c.orig ?? c.item.pq?.o?.ex;
  const lista = SIM.similares(ex, { lugar: c.lugar, evita: evitaIds(), fora: [...c.fora, ...volta], outroEquip: c.motivo === 'maq', preferidos: catalogoPlano(c.lugar), n: 3 });
  return `<div class="trsheet"><small class="kicker acc">Trocar exercício</small><h2>${esc(ex.nome)}</h2>
    <div class="chips tight trm" role="group" aria-label="Motivo da troca">${motivos.map(([k, t]) => `<button class="chip${c.motivo === k ? ' on' : ''}" data-action="troca-motivo" data-k="${k}" aria-pressed="${c.motivo === k}">${t}</button>`).join('')}</div>
    ${c.motivo === 'so' ? '' : `<label class="toggle trl"><input type="checkbox" id="trLembrar" ${c.lembrar ? 'checked' : ''}> Não sugerir mais este exercício</label>`}
    ${volta.length ? `<small class="kicker trk">Voltar para</small><div class="plist trvolta">${volta.map((id) => trRow(BY_ID[id], `${id === doPlano ? c.origTxt || 'o do plano' : 'o anterior'} · ${EQ_NOME[SIM.eqDe(BY_ID[id])]}`, 'Voltar')).join('')}</div>` : ''}
    <small class="kicker trk">Parecidos${c.motivo === 'maq' ? ', com outro equipamento' : ''}</small>
    <div class="plist trlist">${lista.map(({ e, eq, outroEq, outroTipo }, i) => trRow(e, `${i === 0 ? 'mais parecido · ' : ''}${EQ_NOME[eq]}${outroEq ? '' : ', como o de agora'}${outroTipo ? (e.time ? ' · por tempo' : ' · por repetições') : ''}`, 'Trocar')).join('') || '<p class="hint">Não achei exercício parecido no catálogo para o lugar onde você treina.</p>'}</div>
    <button class="btn block" data-action="close">Cancelar</button></div>`;
}
/** O que cada item de rotina comum substituiu na edição (só enquanto o app está aberto; o item do plano guarda isso em pq). */
const rTrocas = new WeakMap();
function abrirTroca(o) { trocaCtx = { motivo: 'so', lembrar: false, fora: [], lugar: 'gym', ...o }; openModal(trocaHtml()); }
const pqModal = (it) => openModal(`<div class="recpop pqpop"><small class="kicker acc">Por que este exercício</small><h2>${esc(BY_ID[it.ex].nome)}</h2>
  <ul class="cad-pq">${PLN.linhasPorque(it, { byId: BY_ID, resp: st.subida?.resp || {} }).map(([r, t, c]) => `<li class="${c || ''}"><i>${r}</i><span>${esc(t)}</span></li>`).join('')}</ul>
  <button class="btn block" data-action="close">Fechar</button></div>`);

/** Meio da trilha (resposta do André: "1.b"): passada a metade das bandeiras, o app oferece trocar os complementos por variações parecidas. Uma vez por subida (subida.meio). */
const meioPronto = (p) => !!p && !p.noCume && p.feitas >= Math.ceil(p.W / 2) && SU.valida(st.subida) && st.subida.meio == null;
/** As trocas do meio da trilha: para cada complemento das rotinas da subida, a variação mais parecida. [{ r, i, it, novo }] */
function meioTrocas() {
  const lugar = st.subida?.resp?.place || 'gym'; const pref = catalogoPlano(lugar); const out = [];
  for (const id of st.subida?.rotinas || []) { const r = st.routines.find((x) => x.id === id); if (!r) continue; const usados = r.items.map((x) => x.ex);
    r.items.forEach((it, i) => { if (it.pq?.b !== 'comp' || !BY_ID[it.ex]) return; const c = SIM.similares(BY_ID[it.ex], { lugar, evita: evitaIds(), fora: usados, preferidos: pref, n: 1 })[0]; if (c) { out.push({ r, i, it, novo: c.e }); usados.push(c.e.id); } }); }
  return out;
}
const meioCard = (p) => (meioPronto(p) && meioTrocas().length ? `<section class="card pmeio"><small class="kicker acc">Meio da trilha</small><h3>Variações para os complementos</h3>
  <p class="subl">Você passou da metade da subida. Os exercícios grandes continuam; os complementos podem trocar por variações parecidas.</p>
  <div class="row gap"><button class="btn acc grow" data-action="meio-ver">Ver as trocas</button><button class="btn outline" data-action="meio-nao">Agora não</button></div></section>` : '');

/** Tela do plano da subida (#/subida/plano; resposta do André: tela própria): a fase de agora, cada treino com os exercícios, o porquê e o Trocar. */
function planoTela() {
  const p = subidaNow();
  const topo = `<header class="top"><button class="icon" data-action="back" data-fb="#/subida" aria-label="Voltar">${ic('left')}</button><h1 class="grow small-h">Plano da subida</h1></header>`;
  if (!p) return `${topo}<div class="empty">Você ainda não tem uma subida. Responda ao questionário e o app monta um plano de treino com prazo.</div><button class="btn primary block" data-action="cad-rotina">Montar minha subida</button>`;
  const fase = faseSubida(); const rs = (st.subida.rotinas || []).map((id) => st.routines.find((r) => r.id === id)).filter(Boolean);
  const faseCard = fase ? `<section class="card pfase"><small class="kicker">Fase de agora · ${subidaOnde(p)}</small><h3>${FASES[fase][0]}</h3><p class="subl">${FASES[fase][1]}</p></section>` : '';
  const BLOCOS = [['base', 'Base: os exercícios grandes'], ['comp', 'Complementos: em dupla, 2 séries'], ['fort', 'Fortalecimento sem carga']];
  const linha = (r, it, i) => { const ex = BY_ID[it.ex]; if (!ex) return ''; const n = it.pq && fase ? PLN.seriesNaFase(it.sets, fase) : it.sets;
    return `<div class="plrow"><a class="plex" href="#/ex/${encodeURIComponent(ex.id)}">${thumb(ex)}<span class="exinfo"><b>${esc(ex.nome)}</b><small class="muted">${n} × ${goalTxt(ex, it.min, it.max)}${n !== it.sets ? ` · ${it.sets} na escalada` : ''}${it.pq?.tr || it.pq?.t ? ' · trocado' : ''}</small></span></a>
      ${it.pq ? `<span class="plbt"><button class="linkbtn pqb" data-action="plano-pq" data-rid="${r.id}" data-i="${i}">por quê?</button><button class="btn small outline" data-action="plano-troca" data-rid="${r.id}" data-i="${i}" aria-label="Trocar ${esc(ex.nome)}">Trocar</button></span>` : ''}</div>`; };
  const cards = rs.map((r) => { const days = routineDays(r.id); const todos = r.items.map((it, i) => [it, i]);
    return `<section class="card plrot" data-rid="${r.id}"><div class="row"><span class="grow plh"><b class="rname">${esc(r.name)}</b><small class="muted">${days.join(' · ') || 'sem dia na agenda'}</small></span><button class="btn small acc" data-action="start-routine" data-id="${r.id}">${ic('play')}Iniciar</button></div>
      ${BLOCOS.map(([b, t]) => { const l = todos.filter(([it]) => it.pq?.b === b); return l.length ? `<h4 class="plblk">${t}</h4>${l.map(([it, i]) => linha(r, it, i)).join('')}` : ''; }).join('')}${todos.filter(([it]) => !BLOCOS.some(([b]) => it.pq?.b === b)).map(([it, i]) => linha(r, it, i)).join('')}</section>`; }).join('');
  return `${topo}${faseCard}${meioCard(p)}${cards || '<div class="empty">As rotinas deste plano não existem mais. Refaça o plano para montar outras.</div>'}
    <div class="row gap subacts"><button class="btn outline grow" data-action="ver-plano">Editar em Minhas rotinas</button><button class="btn outline grow" data-action="cad-rotina">Refazer o plano</button></div>`;
}

const longDate = (t) => new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
const badgeVal = (x) => fmt(Math.round(x.val * 10) / 10);
/** Progresso escrito de uma badge: "12/30" (ou "12 de 30"); as da subida valem de 0 a 1 e aparecem em porcentagem. */
const badgeProg = (x, sep = '/') => (BD.TRILHA.includes(x.metric) ? `${Math.round((x.val / x.target) * 100)}%` : `${badgeVal(x)}${sep}${x.target}`);

/** Cartão de uma conquista (grade). Toque abre o mesmo popup da Coleção do Início, sem navegar nem rolar (16/11/2026). */
const badgeTile = (x, focus) => `<button class="badge ${x.got ? 'got' : badgeState(x)} ${focus ? 'focus' : ''}"${x.got ? ` style="--tc:${BA.DESTAQUE[x.tier]}"` : ''} data-action="badge-info" data-id="${x.id}" aria-label="${esc(x.nome)}: ${esc(x.desc)}${x.got ? ' (conquistada)' : ''}"><span class="bi">${x.icon}</span><b>${x.nome}</b>${x.got ? `<small class="ok">${x.tierNome}</small><i class="bsel" aria-hidden="true">${ic('check')}</i>` : `<div class="xpbar sm"><i style="width:${Math.round((x.val / x.target) * 100)}%"></i></div><small class="muted">${badgeProg(x)}</small>`}</button>`;

/** Próxima conquista da mesma série (popup da conquista), ou o aviso de série completa. */
function badgeNext(list, x) {
  const nx = BD.nextOf(list, x.id);
  return nx && nx.id !== x.id
    ? `<div class="bnext"><small class="kicker">Próxima da série</small><div class="row"><span class="bi">${nx.icon}</span><span class="grow"><b>${nx.nome}</b><small class="muted">${nx.desc}</small></span><b class="num-d">${badgeProg(nx)}</b></div><div class="xpbar sm"><i style="width:${Math.round((nx.val / nx.target) * 100)}%"></i></div></div>`
    : x.got && serieOf(x.id)?.ids.length > 1 ? '<p class="hint">Você completou esta série inteira.</p>' : ''; /* série de uma badge só (Trilha Ascent, por ora) não diz "série inteira" */
}

/**
 * Chegada por #/conquistas/<id> (toque na conquista nova do fim do treino; 18/11/2026): rola até o card da conquista
 * na grade de Badges (aberta), destaca e abre o mesmo popup da Coleção. Só na troca de tela, não a cada redesenho.
 */
function badgeLanding() {
  const m = location.hash.match(/^#\/conquistas\/([^/]+)$/); if (!m || m[1] === 'desafios' || isCtab(m[1])) return;
  const id = decodeURIComponent(m[1]);
  // dois quadros: roda logo depois dos dois scrollTo do restoreScroll (que leva ao topo), mesmo com o 3D deixando os quadros lentos
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (location.hash !== m[0]) return;
    const el = [...document.querySelectorAll('#colecao button.badge')].find((b) => b.dataset.id === id); if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    if (ANIM_ON) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
    const h = badgePopup(id); if (h && !$('#dlg').open) openModal(h);
  }));
}

/** Faixa da semana em andamento para o acabamento: dias de treino feitos e o que isso garante, zera ou põe em risco. */
function skinWeekHtml(k) {
  const N = P.SKIN_WEEK_DAYS; const prev = k.tier > 0 ? P.SKINS[P.SKIN_ORDER[k.tier - 1]] : null; const falta = `Falta${k.missing > 1 ? 'm' : ''} ${diaTxt(k.missing)} de treino`;
  // semana sem os dias de treino: zera o que já foi contado para o próximo (resets) e só tira o acabamento quando
  // completa as semanas seguidas dele (risk)
  const msg = k.weekOk ? (k.next ? `Semana garantida: conta para o ${k.next.nome}.` : `Semana garantida: o ${k.skin.nome} continua seu.`)
    : k.risk ? (k.canSave ? `${falta} até domingo para não perder o ${k.skin.nome}.` : `Não dá mais para fechar ${N} dias nesta semana: na segunda você perde o ${k.skin.nome} e volta para o ${prev.nome}.`)
      : !k.canSave ? `Não dá mais para fechar ${N} dias nesta semana${k.resets ? `: a contagem para o ${k.next.nome} volta a zero na segunda` : ''}.${prev ? ` O ${k.skin.nome} continua seu.` : ''}`
        : k.resets ? `${falta} até domingo para não zerar ${k.run > 1 ? `as ${k.run} semanas já contadas` : 'a semana já contada'} para o ${k.next.nome}.` : `${falta} para esta semana contar.`;
  const cls = k.weekOk ? 'ok' : skinTight(k) ? (k.canSave ? 'risk' : 'lost') : '';
  return `<div class="acbwk ${cls}"><span class="fmdots">${Array.from({ length: N }, (_, i) => `<i class="${i < k.weekDays ? 'on' : ''}"></i>`).join('')}</span>
    <span class="grow"><b>${k.weekOk ? `Esta semana: ${diaTxt(k.weekDays)} de treino` : `Esta semana: ${k.weekDays} de ${N} dias de treino`}</b><small>${msg}</small></span></div>`;
}
/** A regra do acabamento, inteira, para o "?" (o resumo fica embaixo do corpo, na aba Avatar). */
function skinRegra() {
  const N = P.SKIN_WEEK_DAYS; const SKS = P.SKINS;
  const ganha = P.SKIN_ORDER.slice(1).map((id, i) => `${i ? 'mais ' : ''}${semTxt(SKS[id].weeks)} seguidas ${i ? 'para o' : 'dão o'} ${SKS[id].nome}`).join(', ');
  const perde = P.SKIN_ORDER.slice(1).reverse().map((id) => `${SKS[id].drop} tiram o ${SKS[id].nome}`).join(', ');
  return `O acabamento do avatar vem da sua frequência. Semana de treino é a que tem ${N} dias com treino (cada um com ${G.XP_RULES.minSets} séries ou mais), de segunda a domingo. ${cap(ganha)}. Uma semana sem os ${N} dias zera a contagem para o próximo, mas não tira o que você já tem. Para perder um acabamento é preciso ficar semanas seguidas sem treinar: ${perde}. Só o acabamento se perde: nível, aura e badges ficam. A troca é sempre sua: o app avisa quando você ganha um acabamento, e você usa o que quiser entre os que tem. Nos metálicos, o mapa de calor e a recuperação usam prata, rosa e rubi para continuarem visíveis.`;
}

/** Escolha dos nomes de nível (20/11/2026): A, gíria de academia (padrão), ou B, guerreiros e mitologia, liberado no nível 10 (21/11/2026). */
function levelNamesHtml(level) {
  const cur = titleSet(level); const lvB = P.titleSetLevel('b'); const okB = level >= lvB;
  return `<div class="lvnames"><small class="muted">Nomes dos níveis</small><div class="seg mini">
    <button class="${cur === 'a' ? 'on' : ''}" data-action="names-set" data-k="a">${G.TITLE_SETS.a[femNames() ? 'nomeF' : 'nome']}</button>
    <button class="${cur === 'b' ? 'on' : ''} ${okB ? '' : 'locked'}" data-action="names-set" data-k="b">${okB ? G.TITLE_SETS.b[femNames() ? 'nomeF' : 'nome'] : `${lockIco}${cap(guerreiros())} · nível ${lvB}`}</button></div></div>`;
}

/** Aviso de que você perdeu um acabamento: aparece uma vez, quando a semana vira (skinWatch). `from` = etapa de antes. */
function skinDropPopup(k, from) {
  const N = P.SKIN_WEEK_DAYS; const was = P.SKINS[P.SKIN_ORDER[from]]; const d = k.lastDrop;
  const why = from - k.tier === 1 && d ? `Foram ${semTxt(d.weeks)} seguidas sem fechar ${N} dias de treino` : `Foram muitas semanas seguidas sem fechar ${N} dias de treino`;
  return `<div class="skinpop"><span class="skinball" style="background:${k.skin.base}"></span><small class="kicker">Acabamento do avatar</small><h2>Você perdeu o ${was.nome}</h2>
    <p class="muted">${why}: o seu acabamento mais alto voltou a ser o ${k.skin.nome}. No avatar fica o ${SK.nome}.</p>
    ${k.next ? `<p class="hint">Com ${semTxt(k.next.weeks)} seguidas de treino você ganha o ${k.next.nome} de novo. Seu nível, sua aura e suas badges continuam iguais.</p>` : ''}
    <button class="btn block acc" data-action="close">Entendi</button></div>`;
}
/**
 * Confere se o acabamento desceu desde a última vez que o app o viu (guardado em ui.skinSeen: semana e etapa) e avisa
 * uma vez. Só avisa quando a semana virou; mudança dentro da mesma semana (apagar um treino, importar) só atualiza.
 */
function skinWatch() {
  const k = skinNow(); const w = G.weekStart(Date.now()); const seen = ui.skinSeen;
  if (seen && seen.w < w && k.tier < seen.tier) {
    if ($('#dlg')?.open || st.active || IMP.isOpen()) return; // não interrompe o treino nem outra folha: avisa na próxima vez
    openModal(skinDropPopup(k, seen.tier));
  }
  if (!seen || seen.w !== w || seen.tier !== k.tier) { ui.skinSeen = { w, tier: k.tier }; persistUi(); }
}

/** Regras dos desafios semanais, com os da semana atual. */
function chalRules(list, all) {
  return `<section class="card chal" id="chalcard"><h3>Desafios da semana</h3>${chalRulesBody(list, all)}</section>`;
}
function chalRulesBody(list, all) {
  return `${chalRows(list)}
    <p class="hint">Toda segunda chegam 3 desafios: Leve, Médio e Difícil.${qh('Como os desafios são feitos', `Leve +${CH.CH_XP.leve} XP, Médio +${CH.CH_XP.medio}, Difícil +${CH.CH_XP.dificil}. Eles saem das suas 4 semanas anteriores: o Leve fica um pouco abaixo do seu normal; o Médio pede séries de um músculo que recebeu menos treino; o Difícil pede recordes ou um treino a mais que a sua média. No meio da semana, as metas ficam proporcionais aos dias que faltam. Com pouco histórico vêm desafios de começo. Desafio que não fecha só expira; apagar treinos recalcula.`)}</p>
    <div class="hchips"><span>${ic('check')}<b data-count>${all.ch.done.length}</b> concluído${all.ch.done.length === 1 ? '' : 's'}</span><span>${ic('bolt')}<b data-count>${all.extra.toLocaleString('pt-BR')}</b> XP</span></div>`;
}

/* ---------- tela: Nível e conquistas (ASCENT 1.0, redesenho de 21/11/2026) ----------
   Antes era uma pilha de blocos recolhidos (aura, acabamento, XP, desafios, níveis, badges). Agora são quatro abas, cada
   uma com um assunto inteiro e aberto: Níveis (a subida), Avatar (corpo, acabamento e aura), Badges (a coleção) e XP
   (meta da semana, desafios e de onde vem cada ponto). O app lembra a última aba (ui.ctab); o endereço pode pedir uma:
   #/conquistas/avatar, /xp, /badges, /niveis, /desafios (aba XP com os desafios no topo) ou /<id de uma badge>.
   Só apresentação: os números são os mesmos de antes. Depois vieram Cumes (24/11/2026) e Vias (04/12/2026: o grau de Wod
   e o paredão dos clássicos, js/viastela.js), seis abas; #/conquistas/cumes e /vias abrem nelas. */
const CTABS = [['niveis', 'Níveis'], ['avatar', 'Avatar'], ['badges', 'Badges'], ['cumes', 'Cumes'], ['vias', 'Vias'], ['xp', 'XP']];
const isCtab = (k) => CTABS.some(([x]) => x === k);
const ctabOf = (arg) => (isCtab(arg) ? arg : arg === 'desafios' ? 'xp' : arg ? 'badges' : isCtab(ui.ctab) ? ui.ctab : 'niveis');

/** Card do XP total (28/11/2026, opção A escolhida pelo André): primeiro das abas Níveis e XP. A medalha do nível dentro de
 *  um anel que enche até o próximo nível (XP e treinos juntos, como o nível), o XP total grande em dourado, o nome do nível
 *  logo abaixo (sem frase explicativa, ajuste da tarde de 28/11) e o XP ganho nesta semana (o total de hoje menos o total sem
 *  os treinos desta semana). O que falta fica no card de baixo, acima da barra. */
function xpTotalCard(all, L) {
  const ini = startOfWeek(); const antes = st.sessions.filter((s) => s.date < ini);
  const semana = antes.length === st.sessions.length ? 0 : Math.max(0, all.total - xpAll(antes).total);
  const max = L.level >= G.LEVEL_REQ.length - 1;
  const C = 2 * Math.PI * 49; const p = max ? 1 : Math.max(0, Math.min(1, L.pct || 0));
  const anel = `<svg class="xpring" viewBox="0 0 104 104" aria-hidden="true"><circle cx="52" cy="52" r="49"/><circle class="on" cx="52" cy="52" r="49" stroke-dasharray="${(p * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 52 52)"/></svg>`;
  return `<section class="card xptot"><div class="xpmed">${anel}${BA.levelSvg(L.level, { size: 92, cls: 'lv' })}</div>
    <div class="grow"><small class="kicker">XP total</small><div class="xpn num-d">${all.total.toLocaleString('pt-BR')}<i>XP</i></div>
      <div class="xptit">${esc(L.title)}</div>
      <span class="xpchip">+${semana.toLocaleString('pt-BR')} XP esta semana</span></div></section>`;
}

/** Aba Níveis: o nível de hoje, o que falta para o próximo (XP e treinos, os dois juntos) e a subida, de baixo para cima. */
function ctabNiveis(all, L) {
  const R = G.XP_RULES; const xp = all.total; const prizes = P.levelPrizes(); const set = titleSet(L.level);
  const nx = L.level + 1; const nXp = G.xpAt(nx); const nTr = G.treinosAt(nx); const bXp = G.xpAt(L.level); const bTr = G.treinosAt(L.level);
  const pct = (v, a, b) => Math.round(Math.max(0, Math.min(1, (v - a) / Math.max(1, b - a))) * 100);
  const pzLv = Object.keys(prizes).map(Number).filter((n) => n > L.level).sort((a, b) => a - b)[0];
  const pzTxt = (pz) => [pz.aura ? `Aura ${pz.aura.name}` : '', pz.names ? `Nomes de ${guerreiros()}` : ''].filter(Boolean).join(' + ');
  const ahead = ui.lvAll ? Math.max(5, G.LEVEL_REQ.length - 1 - L.level) : 5; const behind = ui.lvAll ? L.level - 1 : 2;
  const rows = G.levelTable(xp, all.treinos, ahead, behind).map((n) => { const pz = prizes[n.level];
    return `<div class="lvrow ${n.current ? 'cur' : ''} ${n.reached ? 'done' : ''}"><span class="lvn num-d">${n.level}</span><span class="grow"><b>${G.levelTitle(n.level, set, femNames())}</b><small class="muted">${n.at.toLocaleString('pt-BR')} XP · ${n.tr} treinos</small>${pz ? `<small class="lvprize">${pz.aura ? `<i style="background:${pz.aura.color}"></i>` : ''}${pzTxt(pz)}</small>` : ''}</span>
        <small class="${n.current ? 'acc' : 'muted'}">${n.current ? 'você está aqui' : n.reached ? 'alcançado' : G.missingText(n.missing, n.missingTr)}</small></div>`; }).join('');
  return `${xpTotalCard(all, L)}${heroHtml(false, true, true)}
    <section class="card lvnext"><div class="row"><span class="grow"><small class="kicker">Próximo nível</small><h3>${nx} · ${G.levelTitle(nx, set, femNames())}</h3></span><button class="btn small outline" data-action="share-level">${ic('share')}Compartilhar</button></div>
      <div class="skinneed"><span>XP</span><div class="xpbar"><i style="width:${pct(xp, bXp, nXp)}%"></i></div><small class="num-d">${xp.toLocaleString('pt-BR')} de ${nXp.toLocaleString('pt-BR')}</small></div>
      <div class="skinneed"><span>Treinos</span><div class="xpbar"><i style="width:${pct(all.treinos, bTr, nTr)}%"></i></div><small class="num-d">${all.treinos} de ${nTr}</small></div>
      <p class="hint">Precisa ter os dois juntos: o XP e os treinos.${qh('Níveis', `Para subir de nível é preciso ter os dois juntos: o XP e o mínimo de treinos do nível (conta o treino com ${R.minSets} ou mais séries de trabalho). Cada nível tem o seu nome; alguns trazem uma aura nova, e o nível ${P.TITLE_B_LEVEL} libera os nomes de ${guerreiros()}. Nível e aura só descem se você excluir um treino, porque o XP dele sai junto (o acabamento do avatar também desce quando falta frequência).`)}</p>
      ${pzLv ? `<p class="lvpz"><small class="kicker">Próximo prêmio</small><span class="lvprize">${prizes[pzLv].aura ? `<i style="background:${prizes[pzLv].aura.color}"></i>` : ''}<b>${pzTxt(prizes[pzLv])}</b> no nível ${pzLv}</span></p>` : ''}</section>
    <section class="card lvpath" data-g="cniv"><div class="row"><h3 class="grow">A subida</h3><small class="muted">${ui.lvAll ? 'todos os níveis' : 'perto de você'}</small></div>
      ${levelNamesHtml(L.level)}
      <div class="lvrows">${rows}</div>
      <button class="btn block ghost" data-action="lv-all">${ui.lvAll ? 'Mostrar só os níveis perto de você' : `Ver os ${G.LEVEL_REQ.length - 1} níveis`}</button></section>`;
}

/* ---------- aba Cumes (etapa 4 da rotina sugerida, 24/11/2026): a coleção das fotos do alto do Início ----------
   Regras em js/colecao.js. Comuns: escolha de 1 entre 3 (por treinos e por semanas com a meta batida). Premium: semanas seguidas
   (movimento para um cume que a pessoa já tem, e quatro cumes que só existem com movimento). As explicações ficam no "?". */
const CADEADO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const nVezes = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
/** Quando sai a próxima escolha de cume comum, em poucas palavras. */
function cumeProxima(g) {
  const x = g.proximo; if (!x) return 'todos os comuns já saíram';
  if (x.tipo === 'treinos') return x.em === 1 ? 'no seu 1º treino' : `no treino ${x.em} (${x.falta === 1 ? 'falta 1' : `faltam ${x.falta}`})`;
  return `${x.falta === 1 ? 'falta 1 semana' : `faltam ${x.falta} semanas`} com a meta batida`;
}
/** O que as semanas seguidas ainda vão dar: o próximo movimento e o próximo cume novo. */
const cumePremium = (g) => `movimento em ${nVezes(g.proxAnim.falta, 'semana', 'semanas')}${g.proxNovo ? ` · ${CU.CENAS[g.proxNovo.k]} em ${g.proxNovo.falta}` : ''}`;
/** A explicação inteira da coleção, para o "?" (os números vêm da regra e a meta, dos Ajustes). */
function cumeRegras(goal) {
  const R = COL.REGRAS; const tr = R.treinos;
  return `Os cumes são as fotos do alto do Início. O Básico é seu desde o começo. Os outros ${COL.COMUNS.length - 1} comuns saem por escolha: o app mostra ${R.opcoes} e você fica com 1; os que não escolher voltam nas próximas. Você ganha uma escolha no 1º treino e nos treinos ${tr.slice(1, -1).join(', ')} e ${tr[tr.length - 1]} (treino com ${G.XP_RULES.minSets} séries ou mais). Depois, uma a cada ${R.semanas} semanas com a meta batida (hoje, ${goal} treino${goal === 1 ? '' : 's'} por semana), e mais uma ao chegar ao primeiro cume da sua subida. Escolha não feita fica guardada. O Premium é de quem não falha a semana: a cada ${R.animaCada} semanas seguidas com a meta batida você dá movimento a um cume que já tem, e ${COL.NOVOS.length} cumes só existem com movimento (${COL.NOVOS.map(([k, n]) => `${CU.CENAS[k]} com ${n} seguidas`).join(', ')}). Se a sequência quebrar, o que você ganhou fica e a contagem recomeça.`;
}
function ctabCumes() {
  // k = a imagem do Início, que pode ser uma pedra do Wod (05/12/2026): nesse caso nenhum cume da grade fica "em uso"
  const { col, g, pend, anim } = colecaoNow(); const goal = st.settings.weekGoal || 4; const k = cumeEmUso(); const L = COL.lista(col).map((x) => ({ ...x, uso: x.k === k })); const tenho = L.filter((x) => x.tem).length;
  const uso = `<div class="cuso">${CU.palco(k, { vivo: ANIM_ON && COL.animado(col, k), rotulo: `${CU.ehPedra(k) ? 'Pedra' : 'Cume'} em uso: ${CU.nome(k)}` })}<div class="cnome"><span><small>No seu Início</small><b>${CU.nome(k)}</b></span><span class="pill">${CU.ehPedra(k) ? `${PE.reparar(st.pedras).tem.length}/${PE.TODAS.length}` : `${tenho}/${L.length}`}</span></div></div>`;
  const avisos = `${pend ? `<div class="cav esc"><span class="grow"><b>${nVezes(pend, 'cume para escolher', 'cumes para escolher')}</b><small>O app mostra ${COL.REGRAS.opcoes} e você fica com 1.</small></span><button class="btn primary small" data-action="cume-escolher">Escolher</button></div>` : ''}${col.novo.map((n) => `<div class="cav nov"><span class="grow"><b>Cume novo do Premium: ${CU.CENAS[n]}</b><small>${COL.NOVOS.find((y) => y[0] === n)[1]} semanas seguidas com a meta batida.</small></span><button class="btn primary small" data-action="cume-novo" data-k="${n}">Ver</button></div>`).join('')}${anim ? `<div class="cav mov"><span class="grow"><b>${nVezes(anim, 'movimento para dar', 'movimentos para dar')}</b><small>Toque num cume seu que esteja parado e dê movimento a ele.</small></span></div>` : ''}`;
  const prox = `<div class="cprox"><div><small>Próxima escolha</small><b>${pend ? 'esperando você escolher' : cumeProxima(g)}</b></div><div><small>Premium · ${nVezes(g.seguidas, 'semana seguida', 'semanas seguidas')}</small><b>${cumePremium(g)}</b></div></div>`;
  const card = (x) => { const nome = CU.CENAS[x.k]; const naOferta = !x.tem && pend > 0 && !!col.oferta?.includes(x.k);
    const estado = x.tem ? (x.uso ? 'no seu Início' : x.anim ? 'seu, com movimento' : 'seu') : x.premium ? `${x.semanas} semanas seguidas` : naOferta ? 'na sua escolha de agora' : 'sai nas escolhas';
    return `<button class="ccard${x.uso ? ' uso' : ''}${x.tem ? '' : ' lock'}" data-action="cume-info" data-k="${x.k}" aria-label="${nome}: ${estado}">${CU.palco(x.k, { mini: true })}${x.uso ? '<span class="ctag ouro">em uso</span>' : col.novo.includes(x.k) ? '<span class="ctag ouro">novo</span>' : ''}${x.tem && x.anim ? '<span class="ctag d">movimento</span>' : ''}${x.tem ? '' : `<span class="clock">${CADEADO}</span>`}<span class="cinfo"><b>${nome}</b><small>${estado}</small></span></button>`; };
  return `${uso}${avisos}<div class="row"><h3 class="grow">Coleção de cumes</h3>${qh('Coleção de cumes', cumeRegras(goal))}</div>${prox}<div class="cgrid"><h4>Comuns</h4>${L.filter((x) => !x.premium).map(card).join('')}<h4>Só do Premium</h4>${L.filter((x) => x.premium).map(card).join('')}</div>${pedrasSecao()}`;
}
/** Janela de um cume: a foto grande, o que ele é, como sai (se a pessoa não tem) e o que dá para fazer. `previa`: mostra com movimento, só para ver. */
function cumePopup(k, previa = false) {
  const { col, g, pend, anim } = colecaoNow(); const x = COL.lista(col).find((y) => y.k === k); if (!x) return ''; const nome = CU.CENAS[k]; const goal = st.settings.weekGoal || 4;
  const uso = x.tem && cumeEmUso() === k; // o que o Início mostra (a pedra que saiu deixa o Início com o último cume, que fica em uso)
  const vivo = ANIM_ON && ((x.tem && x.anim) || previa); let txt = ''; let bot = '';
  if (x.tem) {
    txt = x.premium ? 'Cume do Premium: só existe com movimento.' : x.anim ? 'Seu, com o movimento do Premium.' : `Cume comum, parado. O movimento é do Premium: a cada ${COL.REGRAS.animaCada} semanas seguidas com a meta batida você dá movimento a um cume seu.`;
    if (!uso) bot += `<button class="btn primary block" data-action="cume-usar" data-k="${k}">Usar no Início</button>`;
    if (!x.premium && !x.anim && anim > 0) bot += `<button class="btn block outline" data-action="cume-animar" data-k="${k}">Dar movimento a este cume</button>`;
  } else if (x.premium) txt = `Sai com ${x.semanas} semanas seguidas com a meta batida (${goal} treino${goal === 1 ? '' : 's'} por semana). Você está com ${g.seguidas}.`;
  else txt = pend > 0 && col.oferta?.includes(k) ? 'Está entre as opções da sua escolha de agora.' : `Sai nas escolhas de 1 entre ${COL.REGRAS.opcoes}. Próxima escolha: ${pend ? 'esperando você escolher' : cumeProxima(g)}.`;
  if (pend > 0 && !x.tem && col.oferta?.includes(k)) bot += '<button class="btn primary block" data-action="cume-escolher">Ver as opções</button>';
  if (ANIM_ON && !vivo) bot += `<button class="btn block outline" data-action="cume-previa" data-k="${k}">Ver como fica com movimento</button>`;
  return `<div class="cjan cdet${x.tem ? '' : ' lock'}">${CU.palco(k, { vivo, rotulo: nome })}<small class="kicker${x.tem ? ' acc' : ''}">${uso ? 'No seu Início' : x.tem ? 'Na sua coleção' : x.premium ? 'Só do Premium' : 'Ainda não é seu'}${previa && !(x.tem && x.anim) ? ' · prévia do movimento' : ''}</small><h2>${nome}</h2><p class="hint">${txt}</p>${bot}<button class="btn block" data-action="close">Fechar</button></div>`;
}
/** Janela da escolha de 1 entre 3 (as opções ficam guardadas em st.cumes.oferta; a que sobrou da oferta anterior vem marcada). */
function cumeEscolha() {
  const { col, pend } = colecaoNow(); if (!pend || !col.oferta) return '';
  return `<div class="cjan cesc"><small class="kicker acc">${pend > 1 ? `${pend} escolhas guardadas` : 'Cume novo'}</small><h2>Escolha 1 cume</h2><p class="hint">Ele fica na sua coleção, para usar no Início. Os que você não escolher voltam nas próximas escolhas.</p>${col.oferta.map((k) => `<button class="cop" data-action="cume-op" data-k="${k}" aria-pressed="false">${CU.palco(k, { rotulo: CU.CENAS[k] })}<b>${CU.CENAS[k]}</b>${col.sobra.includes(k) ? '<small>de novo</small>' : ''}</button>`).join('')}<div class="crow"><button class="btn" data-action="close">Depois</button><button class="btn primary" data-action="cume-ok" data-k="" disabled>Escolha um</button></div></div>`;
}
/** Janela de cume novo na coleção: o que a pessoa acabou de escolher, ou (com `novos`) os do Premium que as semanas seguidas liberaram. */
function cumeGanho(k, novos = null) {
  const { col, pend } = colecaoNow(); const nome = CU.CENAS[k]; const sem = COL.NOVOS.find((x) => x[0] === k)?.[1];
  const outros = novos && novos.length > 1 ? ` Também entr${novos.length === 2 ? 'ou' : 'aram'}: ${novos.filter((x) => x !== k).map((x) => CU.CENAS[x]).join(', ')}.` : '';
  return `<div class="cjan cganho">${CU.palco(k, { vivo: ANIM_ON && COL.animado(col, k), rotulo: nome })}<small class="kicker acc">${novos ? 'Cume do Premium liberado' : 'Cume novo na coleção'}</small><h2>${nome}</h2><p class="hint">${novos ? `Você fechou ${sem} semanas seguidas com a meta batida. Este cume só existe com movimento.${outros}` : 'Agora ele é seu: dá para usar no Início quando quiser.'}</p>${cumeEmUso() === k ? '' : `<button class="btn primary block" data-action="cume-usar" data-k="${k}">Usar no Início</button>`}${!novos && pend ? `<button class="btn block outline" data-action="cume-escolher">Escolher o próximo (${pend})</button>` : ''}<button class="btn block" data-action="close">Fechar</button></div>`;
}


/* ---------- Pedras do Wod na aba Cumes (05/12/2026; docs/superpowers/specs/2026-12-05-pedras-do-wod-design.md) ----------
   Regras em js/pedras.js: pontos por dia com Wod concluído (clássico com via vale 2), escolha de 1 entre 3 a cada 10 pontos e
   as 3 Premium pelas Vias clássicas. Mesmas classes e janelas dos cumes; a grade leva também a marca .cpd (só para distinguir). */
const pedraVias = () => PE.REGRAS.premium.map(([m, n], i, a) => `${i ? (i === a.length - 1 ? ' ou ' : ', ') : ''}${VI.MARCAS[m]} em ${n}`).join('');
/** A explicação das pedras, para o "?" (os números vêm da regra). */
function pedraRegras() {
  const R = PE.REGRAS; const [b, ...resto] = R.premium;
  return `As pedras são imagens do Início que só o Wod dá. Cada dia com Wod concluído vale 1 ponto; se um deles foi um clássico feito como manda, o dia vale ${R.classico}. A cada ${R.pontos} pontos, o app mostra ${R.opcoes} pedras e você fica com 1. As ${PE.PREMIUM.length} Premium vêm das Vias clássicas: ${VI.MARCAS[b[0]]} em ${b[1]} clássicos diferentes, ${resto.map(([m, n]) => `${VI.MARCAS[m]} em ${n}`).join(' e ')}. Cada limite dá uma escolha entre as Premium que faltam.`;
}
/** Quanto falta para a próxima pedra comum e para o próximo limite das Premium, em poucas palavras. */
const pedraProxima = (g, pend) => (pend ? 'esperando você escolher' : !g.falta ? `as ${PE.COMUNS.length} comuns já saíram` : g.falta === 1 ? 'falta 1 ponto' : `faltam ${g.falta} pontos`);
const pedraPremium = (g) => (g.proxPremium ? `${VI.MARCAS[g.proxPremium.marca]} em ${g.proxPremium.tem} de ${g.proxPremium.precisa} clássicos` : `as ${PE.PREMIUM.length} já saíram`);
/** A parte "Pedras do Wod", abaixo da coleção de cumes: título com o contador, avisos, progresso e a grade. */
function pedrasSecao() {
  const { ped, g, pend, pendP } = pedrasNow(); const emUso = cumeEmUso(); const L = PE.lista(ped); const R = PE.REGRAS;
  const avisos = `${pend ? `<div class="cav esc"><span class="grow"><b>${nVezes(pend, 'pedra para escolher', 'pedras para escolher')}</b><small>O app mostra ${R.opcoes} e você fica com 1.</small></span><button class="btn primary small" data-action="pedra-escolher">Escolher</button></div>` : ''}${pendP ? `<div class="cav esc"><span class="grow"><b>Pedra Premium para escolher</b><small>Das Vias clássicas: você fica com 1 das que faltam.</small></span><button class="btn primary small" data-action="pedra-escolher" data-p="1">Escolher</button></div>` : ''}${ped.novo.map((n) => `<div class="cav nov"><span class="grow"><b>Pedra Premium nova: ${CU.nome(n)}</b><small>Veio das Vias clássicas.</small></span><button class="btn primary small" data-action="pedra-novo" data-k="${n}">Ver</button></div>`).join('')}`;
  const prox = `<div class="cprox cpd"><div><small>Próxima pedra</small><b>${pedraProxima(g, pend)}</b>${!pend && g.falta ? `<i class="cpv">clássico vale ${R.classico}</i>` : ''}</div><div><small>Premium</small><b>${pedraPremium(g)}</b></div></div>`;
  const card = (x) => { const nome = CU.nome(x.k); const uso = x.tem && x.k === emUso; const naOferta = !x.tem && pend > 0 && !!ped.oferta?.includes(x.k);
    const estado = x.tem ? (uso ? 'no seu Início' : 'sua') : x.premium ? 'Vias clássicas' : naOferta ? 'na sua escolha de agora' : 'sai nas escolhas';
    return `<button class="ccard${uso ? ' uso' : ''}${x.tem ? '' : ' lock'}" data-action="pedra-info" data-k="${x.k}" aria-label="${nome}: ${estado}">${CU.palco(x.k, { mini: true })}${uso ? '<span class="ctag ouro">em uso</span>' : ped.novo.includes(x.k) ? '<span class="ctag ouro">novo</span>' : ''}${x.tem ? '' : `<span class="clock">${CADEADO}</span>`}<span class="cinfo"><b>${nome}</b><small>${estado}</small></span></button>`; };
  return `<div id="pedras"><div class="row"><h3 class="grow">Pedras do Wod</h3><span class="pill">${L.filter((x) => x.tem).length}/${L.length}</span>${qh('Pedras do Wod', pedraRegras())}</div>${avisos}${prox}<div class="cgrid cpd"><h4>Comuns</h4>${L.filter((x) => !x.premium).map(card).join('')}<h4>Premium</h4>${L.filter((x) => x.premium).map(card).join('')}</div></div>`;
}
/** Janela de uma pedra: a foto grande, de quem é, como sai (se a pessoa não tem) e o botão de usar no Início. */
function pedraPopup(k) {
  const { ped, pend } = pedrasNow(); const x = PE.lista(ped).find((y) => y.k === k); if (!x) return ''; const nome = CU.nome(k); const uso = x.tem && cumeEmUso() === k;
  const oferta = pend > 0 && !x.tem && !!ped.oferta?.includes(k); let txt = ''; let bot = '';
  if (x.tem) { txt = uso ? 'Está no alto do seu Início.' : 'É sua: dá para usar no Início quando quiser.'; if (!uso) bot += `<button class="btn primary block" data-action="pedra-usar" data-k="${k}">Usar no Início</button>`; }
  else if (x.premium) txt = `Sai pelas Vias clássicas: ${pedraVias()} clássicos.`;
  else txt = oferta ? 'Está entre as opções da sua escolha de agora.' : `Sai nas escolhas de 1 entre ${PE.REGRAS.opcoes}, a cada ${PE.REGRAS.pontos} pontos de Wod.`;
  if (oferta) bot += '<button class="btn primary block" data-action="pedra-escolher">Ver as opções</button>';
  return `<div class="cjan cdet${x.tem ? '' : ' lock'}">${CU.palco(k, { rotulo: nome })}<small class="kicker${x.tem ? ' acc' : ''}">${uso ? 'No seu Início' : x.tem ? 'Na sua coleção' : 'Ainda não é sua'}</small><h2>${nome}</h2><p class="hint">${txt}</p>${bot}<button class="btn block" data-action="close">Fechar</button></div>`;
}
/** Janela da escolha de pedra: comum (1 entre as 3 guardadas em st.pedras.oferta) ou, com `premium`, 1 entre as Premium que faltam. */
function pedraEscolha(premium) {
  const { ped, pend, pendP } = pedrasNow(); const n = premium ? pendP : pend;
  const ops = !n ? [] : premium ? PE.PREMIUM.filter((k) => !ped.tem.includes(k)) : ped.oferta || []; if (!ops.length) return '';
  return `<div class="cjan cesc"><small class="kicker acc">${n > 1 ? `${n} escolhas guardadas` : premium ? 'Pedra Premium' : 'Pedra nova'}</small><h2>Escolha 1 pedra${premium ? ' Premium' : ''}</h2><p class="hint">Ela fica na sua coleção, para usar no Início.${premium ? '' : ' As que você não escolher voltam nas próximas escolhas.'}</p>${ops.map((k) => `<button class="cop" data-action="pedra-op" data-k="${k}" aria-pressed="false">${CU.palco(k, { rotulo: CU.nome(k) })}<b>${CU.nome(k)}</b>${!premium && ped.sobra.includes(k) ? '<small>de novo</small>' : ''}</button>`).join('')}<div class="crow"><button class="btn" data-action="close">Depois</button><button class="btn primary" data-action="${premium ? 'pedra-okp' : 'pedra-ok'}" data-k="" disabled>Escolha uma</button></div></div>`;
}
/** Janela de pedra nova na coleção: a que a pessoa acabou de escolher, ou a Premium que entrou (escolhida ou sozinha). */
function pedraGanho(k) {
  const { pend, pendP } = pedrasNow(); const nome = CU.nome(k); const premium = PE.PREMIUM.includes(k); const mais = premium ? pendP : pend;
  return `<div class="cjan cganho">${CU.palco(k, { rotulo: nome })}<small class="kicker acc">${premium ? 'Pedra Premium liberada' : 'Pedra nova na coleção'}</small><h2>${nome}</h2><p class="hint">${premium ? 'Veio das Vias clássicas. ' : ''}Agora ela é sua: dá para usar no Início quando quiser.</p>${cumeEmUso() === k ? '' : `<button class="btn primary block" data-action="pedra-usar" data-k="${k}">Usar no Início</button>`}${mais ? `<button class="btn block outline" data-action="pedra-escolher"${premium ? ' data-p="1"' : ''}>Escolher a próxima (${mais})</button>` : ''}<button class="btn block" data-action="close">Fechar</button></div>`;
}

/**
 * Aba Avatar (redesenho de 24/11/2026, pedido do André): o corpo inteiro numa página, sem rolagem. Ao lado dele, dois botões
 * pequenos abrem, deslizando para baixo, as auras (um círculo com a cor de cada uma) e os acabamentos (o avatar em miniatura em
 * cada material). O que está liberado troca com um toque; o que não está não é clicável e diz o que falta. As regras do
 * acabamento ficam resumidas embaixo do corpo; a explicação inteira, nos "?". Só apresentação: as regras são as mesmas.
 */
let avOpen = null; // 'aura' | 'skin' | null: a gaveta aberta (só na memória)
function ctabAvatar(L) {
  const glow = P.glowMap(P.volumeTiers(st.sessions, BY_ID), SK); const legend = P.glowLegend(SK);
  const k = skinNow(); const N = P.SKIN_WEEK_DAYS; const SKS = P.SKINS; const max = P.auraOf(L.level).tier;
  const auras = P.AURAS.map((a) => { const ok = a.tier <= max; const on = a.tier === AU.tier; const nome = a.color ? `Aura ${a.name}` : 'Sem aura';
    return `<button class="avopt aur${on ? ' on' : ''}${ok ? '' : ' locked'}" data-t="${a.tier}" ${ok ? 'data-action="aura-apply"' : 'disabled'} aria-pressed="${on}" aria-label="${nome}${ok ? (on ? ', em uso' : '') : `, libera no nível ${a.level}`}"><i class="${a.color ? '' : 'none'}" style="${a.color ? `--c:${a.color}` : ''}"></i><small>${ok ? esc(a.color ? a.name : 'sem') : `nível ${a.level}`}</small></button>`; }).join('');
  const skins = P.SKIN_ORDER.map((id, i) => { const sk = SKS[id]; const ok = i <= k.tier; const on = SK.id === id; const nx = i === k.tier + 1;
    return `<button class="avopt skn${on ? ' on' : ''}${ok ? '' : ' locked'}" data-k="${id}" ${ok ? 'data-action="skin-apply"' : 'disabled'} aria-pressed="${on}" aria-label="${sk.nome}${ok ? (on ? ', em uso' : '') : nx ? `, ${k.run} de ${semTxt(sk.weeks)} seguidas` : `, mais ${semTxt(sk.weeks)}`}">${skThumb('ff', {}, { skin: id, aura: null, cls: 'avmini' })}<small>${ok ? sk.nome : nx ? `${k.run} de ${sk.weeks} sem` : `+${sk.weeks} sem`}</small></button>`; }).join('');
  const gaveta = (key, rot, bola, ajuda, itens) => `<button class="avbtn${avOpen === key ? ' on' : ''}" data-action="av-open" data-k="${key}" aria-expanded="${avOpen === key}" aria-label="${rot}: abrir ou fechar as opções">${bola}<small>${rot}</small></button>
    <div class="avdrop${avOpen === key ? ' open' : ''}" data-k="${key}"><div class="avin">${ajuda}${itens}</div></div>`;
  const zerou = k.next && k.lastReset && G.weekStart(k.lastReset.week + 10 * DAY) === G.weekStart(Date.now());
  const notas = `${k.bad ? `<p class="hint acbbad">${cap(semTxt(k.bad))} seguida${k.bad > 1 ? 's' : ''} sem fechar os ${N} dias. Com ${k.drop}, você perde o ${k.skin.nome}.</p>` : ''}${zerou ? `<p class="hint acbzero">A semana passada não fechou os ${N} dias: a contagem para o ${k.next.nome} voltou a zero (${k.lastReset.lost > 1 ? `eram ${k.lastReset.lost} semanas` : 'era 1 semana'}).</p>` : ''}`;
  return `<div class="avfit fitpage"><div class="avstage bodycard">${bodyView({}, { glow, rotate: true })}
      <div class="avside">${gaveta('aura', 'Aura', `<i class="avdot ${AU.color ? '' : 'none'}" style="${AU.color ? `--c:${AU.color}` : ''}"></i>`, qh('Aura do corpo', 'A aura é o brilho em volta do corpo e vale em todas as telas. Cada aura chega num nível e só se perde se você excluir um treino e o nível descer; a nova entra sozinha, mas você pode usar qualquer uma das liberadas (ou ficar sem aura). O nível sobe com XP e treinos juntos (veja a aba Níveis).'), auras)}
        ${gaveta('skin', 'Acabam.', `<i class="avdot mat" style="--c:${SK.base}"></i>`, qh('Acabamento do avatar', skinRegra()), skins)}</div></div>
    <div class="avinfo"><div class="avleg"><div class="glowleg">${legend.slice(1).map((c, i) => `<span><i style="background:${c}"></i>${P.VOLUME_BAND_LABELS[i + 1].replace(/\s*\(.*\)/, '').replace(/~/g, '').replace(' séries', '').replace(' ou mais', '+')}</span>`).join('')}</div>${qh('Seu corpo de treino', `Os números da legenda são séries. As cores (do claro ao vermelho, como no mapa de calor do Resumo) mostram quanto treino cada músculo recebeu nos últimos ${P.VOLUME_WINDOW_DAYS} dias (séries de trabalho; auxiliar vale metade). Não é medida de tamanho nem de força.`)}</div>
      <div class="avrule" id="cacab"><div class="row"><span class="grow avtop"><b>${esc(k.skin.nome)}</b><small>${k.next ? 'seu mais alto' : 'o mais alto que existe'}</small></span>${k.next ? `<small class="muted">${k.run} de ${semTxt(k.need)} para o ${k.next.nome}</small>` : ''}</div>
        ${skinWeekHtml(k)}${notas}</div></div></div>`;
}

/** Filtro da aba Badges (24/11/2026): os destaques (o que ficava na aba Conquistas do Início), só as conquistadas ou a coleção inteira. */
const BFIL = [['dest', 'Destaques'], ['got', 'Conquistadas'], ['all', 'Todas']];
const bfilNow = () => (BFIL.some(([k]) => k === ui.bfil) ? ui.bfil : 'dest'); // a aba abre em Destaques (resposta do André, 24/11/2026)
/** Destaques: conquistas recentes e a mais perto de sair, recordes recentes e o andamento de cada série. */
function badgeDestaques(list, goal) {
  const pctOf = (x) => Math.round((x.val / x.target) * 100);
  const hl = G.badgeHighlights(list, badgeDates(goal), 3);
  const conq = `<details class="card hgrp hconq" data-g="conq" ${hopen('conq', true)}><summary><b class="grow">Conquistas recentes</b><small class="muted">${hl.recent.length ? `${hl.recent.length} recente${hl.recent.length > 1 ? 's' : ''}` : ''}</small></summary><div class="gbody">
    ${hl.recent.map((x) => `<button class="hrow" data-action="badge-info" data-id="${x.id}"><span class="hi">${x.icon}</span><span class="grow"><b>${x.nome}</b><small class="muted">${x.desc}</small></span><small class="muted">${shortDate(x.date)}</small></button>`).join('')
      || '<p class="hint">Nenhuma ainda. A primeira sai quando você concluir um treino.</p>'}
    ${hl.near ? `<button class="hnear" data-action="badge-info" data-id="${hl.near.id}"><small class="kicker acc">Mais perto de sair</small><span class="hrow"><span class="hi dim">${hl.near.icon}</span><span class="grow"><b>${hl.near.nome}</b><small class="muted">${hl.near.desc}</small>
      <span class="xpbar sm"><i style="width:${pctOf(hl.near)}%"></i></span></span><b class="num-d">${badgeProg(hl.near)}</b></span></button>` : ''}</div></details>`;
  const recAll = G.recentRecords(st.sessions, BY_ID, Infinity); const recs = recAll.slice(0, 4);
  const rec = `<details class="card hgrp hrec" data-g="rec" ${hopen('rec', true)}><summary><b class="grow">Recordes recentes</b><small class="muted">${recAll.length || ''}</small></summary><div class="gbody">
    ${recs.map((x, i) => recRow(x, i)).join('')
      || `<p class="hint">${ic('trophy')} Ainda sem recordes: supere sua melhor marca num exercício.</p>`}${recAll.length > 4 ? `<button class="linkbtn hall" data-action="recs-all">Ver todos (${recAll.length})${ic('right')}</button>` : ''}</div></details>`;
  const got = list.filter((x) => x.got).length;
  const col = `<details class="card hgrp hcol" data-g="col" ${hopen('col', true)}><summary><b class="grow">Séries</b><b class="num-d">${got}/${list.length}</b></summary><div class="gbody">
    ${BSERIES.map((sr) => { const its = sr.ids.map((id) => list.find((x) => x.id === id)).filter(Boolean); const g = its.filter((x) => x.got); const cur = g[g.length - 1] || its[0];
      return `<button class="hser${g.length ? ' has' : ''}" data-action="badge-info" data-id="${cur.id}"><span class="hsi">${cur.icon}</span><span class="grow"><b>${sr.nome}</b><small class="muted">${g.length ? esc(cur.nome) : 'Nenhuma ainda'}</small><span class="xpbar sm"><i style="width:${Math.round((g.length / its.length) * 100)}%"></i></span></span><b class="num-d">${g.length}/${its.length}</b></button>`; }).join('')}
    <button class="btn block outline" data-action="go-colecao">Ver coleção completa</button></div></details>`;
  return `${conq}${rec}${col}`;
}
/** Aba Badges: o filtro e, conforme ele, os destaques ou a coleção por série. `focus` = id da badge a destacar (chegada pelo fim do treino): abre a coleção inteira. */
function ctabBadges(b, focus, tudo = false) { // `tudo`: chegada por #/conquistas/badges ("Ver coleção completa", links de outras telas)
  const got = b.filter((x) => x.got).length; const fil = focus || tudo ? 'all' : bfilNow();
  const seg = `<div class="seg bfil" role="group" aria-label="O que mostrar das badges">${BFIL.map(([k, t]) => `<button class="${fil === k ? 'on' : ''}" data-action="bfil" data-k="${k}" aria-pressed="${fil === k}">${t}${k === 'got' ? `<small>${got}</small>` : k === 'all' ? `<small>${b.length}</small>` : ''}</button>`).join('')}</div>`;
  if (fil === 'dest') return `${seg}${badgeDestaques(b, st.settings.weekGoal || 4)}`;
  const grupos = BSERIES.map((sr) => { const its = sr.ids.map((id) => b.find((x) => x.id === id)).filter(Boolean); const g = its.filter((x) => x.got); const show = fil === 'got' ? g : its;
    return show.length ? `<h4 class="bgh"><span>${sr.nome}</span><small class="num-d">${g.length}/${its.length}</small></h4><div class="badges">${show.map((x) => badgeTile(x, x.id === focus)).join('')}</div>` : ''; }).join('');
  return `${seg}<section class="card" id="colecao" data-g="cbad"><div class="row"><h3 class="grow">${fil === 'got' ? 'Conquistadas' : 'Coleção'}</h3><b class="num-d">${got}/${b.length}</b></div>
    <div class="xpbar"><i style="width:${Math.round((got / Math.max(1, b.length)) * 100)}%"></i></div>
    <p class="hint">Toque numa badge para ver o critério e o progresso. Badge conquistada não se perde.</p>
    <div class="gbody">${grupos || '<p class="hint">Nenhuma badge ainda. A primeira sai quando você concluir um treino.</p>'}</div></section>`;
}

/** Aba XP: a meta da semana, os desafios e quanto vale cada coisa. `first` = desafios no topo (chegada por #/conquistas/desafios). */
function ctabXp(all, first) {
  const goal = st.settings.weekGoal || 4; const R = G.XP_RULES; const xp = all.total;
  const last = [...st.sessions].sort((p, q) => q.date - p.date)[0]; const bd = last ? all.perSession.get(last) : null;
  const wkCh = ensureChallenges(); const chList = CH.weekStatus(wkCh, st.sessions, BY_ID);
  const wk = G.weekProgress(st.sessions, goal); const gs = G.goalStreak(st.sessions, goalFn()); const ds = G.dayStreak(st.sessions);
  const meta = `<section class="card" id="cmeta"><div class="row"><h3 class="grow">Meta da semana</h3>${qh('Meta semanal', `Bater a meta dá ${R.goalPer} XP por treino da meta (${R.goalPer * goal} XP com a meta de ${goal}), uma vez por semana, e conta para as conquistas de constância. Treino com menos de ${R.minSets} séries não conta. Perder uma semana não tira nada.`)}</div>
      <div class="field"><span>Treinos por semana</span><span class="row gap"><button class="icon small" data-action="goal-adj" data-d="-1">−</button><b>${goal}</b><button class="icon small" data-action="goal-adj" data-d="1">+</button></span></div>
      <div class="xpbar"><i style="width:${Math.round(wk.pct * 100)}%"></i></div>
      <div class="hchips"><span>${ic('target')}${wk.done}/${goal} nesta semana</span>${gs ? `<span class="hot">${ic('flame')}${gs} sem. seguidas</span>` : ''}${ds > 1 ? `<span>${ic('bolt')}${ds} dias seguidos</span>` : ''}</div></section>`;
  const regras = `<section class="card" id="xpcard" data-g="cxp"><div class="row"><h3 class="grow">Como você ganha XP</h3><b class="num-d">${xp.toLocaleString('pt-BR')} XP</b></div>
      <p class="hint">Quanto vale cada coisa.${qh('Como você ganha XP', 'Aquecimento não conta. Recorde vale para carga (1RM estimado), repetições sem carga ou tempo, acima do seu melhor anterior. Treinos longos rendem um pouco mais, não o dobro: a partir da 13ª série cada uma vale menos. Os números são escolhas de design do app, não ciência, e podem ser revistos.')}</p>
      <div class="xprules">
        <div><b class="num-d">${R.presence}</b><small>por treino concluído (com ${R.minSets}+ séries)</small></div>
        <div><b class="num-d">${R.setA}/${R.setB}/${R.setC}</b><small>por série de musculação: ${R.setA} até a ${R.capA}ª, ${R.setB} até a ${R.capB}ª e ${R.setC} daí em diante</small></div>
        <div><b class="num-d">${R.setA}</b><small>por 5 min de cardio (até 1 hora), à parte das séries de musculação</small></div>
        <div><b class="num-d">${R.perRecord}</b><small>por exercício com recorde (até ${R.recordCap})</small></div>
        <div><b class="num-d">${R.perWodRecord}</b><small>por recorde do Wod (1 por treino, da 2ª vez em diante)</small></div>
        <div><b class="num-d">${R.setA}</b><small>por série de Wod: cada ${R.wodReps} repetições valem 1 série</small></div>
        <div><b class="num-d">${R.wodDone}</b><small>por Wod concluído com o Valendo (1 por dia)</small></div>
        <div><b class="num-d">${R.wodMeta}</b><small>por clássico dentro da meta oficial</small></div>
        <div><b class="num-d">${R.viaMarca}</b><small>por marca nova nas Vias clássicas</small></div>
        <div><b class="num-d">${R.metaXP.join('/')}</b><small>meta superada em tempo ou distância (até ${R.metaCap} por treino)</small></div>
        <div><b class="num-d">${R.goalPer}×${goal}</b><small>meta da semana batida</small></div></div>
      <h5 class="xpsrc">De onde veio o seu XP (${xp.toLocaleString('pt-BR')} no total)</h5>
      <div class="xprow"><span><b>Dos treinos</b><small class="muted">treino concluído, séries, recordes e metas de tempo ou distância</small></span><b class="num-d">${(xp - all.goalXP - all.extra).toLocaleString('pt-BR')} XP</b></div>
      <div class="xprow"><span><b>Das metas da semana</b><small class="muted">bônus das semanas em que você bateu a meta</small></span><b class="num-d">${all.goalXP.toLocaleString('pt-BR')} XP</b></div>
      <div class="xprow"><span><b>Dos desafios</b><small class="muted">desafios semanais concluídos</small></span><b class="num-d">${all.extra.toLocaleString('pt-BR')} XP</b></div>
      ${bd ? `<h4>Último treino (${esc(last.name || 'treino')}, ${longDate(last.date)}): +${bd.total} XP</h4>
        <div class="xplast">${bd.parts.map((p) => `<div class="xprow"><span><b>${p.label}</b><small class="muted">${esc(p.detail)}</small></span><b class="num-d">+${Math.round(p.xp)}</b></div>`).join('')}</div>` : '<p class="hint">Conclua um treino para ver de onde vem cada ponto.</p>'}</section>`;
  const des = chalRules(chList, all);
  return first ? `${des}${meta}${regras}` : `${xpTotalCard(all, levelOf(all))}${meta}${des}${regras}`;
}

function conquistas(arg = '') {
  const b = badgesNow(st.settings.weekGoal || 4);
  const all = xpAll(); const L = levelOf(all); const tab = ctabOf(arg);
  const tabs = `<div class="seg ctabs" role="tablist" aria-label="Partes da tela">${CTABS.map(([k, t]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? 'on' : ''}" data-action="ctab" data-k="${k}">${t}</button>`).join('')}</div>`;
  const body = tab === 'vias' ? VT.abaHtml() : tab === 'cumes' ? ctabCumes() : tab === 'avatar' ? ctabAvatar(L) : tab === 'badges' ? ctabBadges(b, isCtab(arg) || arg === 'desafios' ? '' : arg, arg === 'badges') : tab === 'xp' ? ctabXp(all, arg === 'desafios') : ctabNiveis(all, L);
  return `<div class="phead"><header class="top"><button class="icon" data-action="back" data-fb="#/inicio" aria-label="Voltar">${ic('left')}</button><h1 class="grow small-h">Nível e conquistas</h1></header>
    ${tabs}</div><div class="ctab" data-tab="${tab}">${body}</div>`;
}


const DAY_KEY = (t = Date.now()) => new Date(t).toDateString();
const dayLabel = (d) => AG.DAY_NAMES[d];
const cap = (x) => x[0].toUpperCase() + x.slice(1);
/** Plano da semana pela agenda (ou pela ordem da lista, se a agenda estiver vazia). */
const weekPlan = () => AG.weekPlan({ agenda: st.agenda, routines: st.routines, sessions: st.sessions, sequenceNext: nextRoutine()?.id || null });
/** Rotina escolhida à mão na tela Treino: vale só para o dia em que foi escolhida. */
function pickedToday() {
  const p = ui.pick; if (!p || p.day !== DAY_KEY()) return null;
  return st.routines.find((r) => r.id === p.id) || null;
}

/** Quantidade da linha do exercício ("3 × 8-12 reps"); no Wod por tempo com reps por rodada, "21-15-9 reps". */
const qtdTxt = (wod, it, ex) => { const l = wod ? WOD.repsDe(wod, it) : null; return l && l.some((x) => x !== l[0]) ? WOD.itemText(wod, it, ex) : `${it.sets} × ${goalTxt(ex, it.min, it.max)}`; };

function exPlanRow(it, rec, wod = null) {
  const ex = BY_ID[it.ex]; if (!ex) return '';
  const s = suggestFor(it.ex, it.min, it.max);
  const m = ex.primary; const pct = m ? Math.round(rec[m]?.pct ?? 100) : 100;
  const badge = s.up ? '<span class="pill good">subir carga</span>' : s.deload ? '<span class="pill warn">deload</span>' : '';
  return `<a class="plan-row" href="#/ex/${encodeURIComponent(ex.id)}">${thumb(ex)}
    <span class="exinfo"><b>${esc(ex.nome)}</b><small class="muted">${qtdTxt(wod, it, ex)}${it.plan ? planText(it.plan) : s.w != null ? ` · alvo ${fmt(s.w)} kg` : ''}</small>
    <span class="row gap">${lastLine(ex)}${badge}</span></span>
    ${m ? `<span class="rpct" title="Recuperação de ${MUSCLES[m]}"><small>${MUSCLES[m]}</small><b style="color:${recColor(pct)}">${pct}%</b></span>` : ''}</a>`;
}

/** Rotina de hoje e o rótulo dela (escolhida à mão, da agenda, a próxima da sequência ou uma pendente). Só leitura. */
function todayChoice(plan) {
  const picked = pickedToday();
  const r = picked || st.routines.find((x) => x.id === plan.suggested) || null;
  let kicker = '';
  if (picked) kicker = 'Escolhido por você';
  else if (plan.reason === 'hoje') kicker = `Hoje · ${dayLabel(plan.today)}`;
  else if (plan.reason === 'sequencia') kicker = 'Próximo treino';
  else if (plan.reason === 'descanso') {
    const p = plan.pending.find((x) => x.id === r?.id);
    kicker = p ? `Pendente de ${dayLabel(p.day)}` : plan.restToday ? 'Descanso hoje · quer adiantar?' : plan.slots[plan.today].id ? 'Rotina de hoje já feita · quer adiantar?' : 'Hoje sem plano · sugestão';
  }
  return { picked, r, kicker };
}

/**
 * Início (ASCENT 1.0): o treino de hoje em primeiro lugar, para ficar claro que ele está pronto. Só leitura: mostra a
 * mesma escolha da tela Treino e leva até ela; começar o treino continua sendo lá. Desde 22/11/2026 o botão "Treinar"
 * fica neste card (a barra fixa saiu do Início, que não rola mais).
 */
function hojeCard(passo = false) {
  const go = (t, cta = false) => `<span class="hgo${cta ? ' cta' : ''}">${cta ? ic('play') : ''}${t}${cta ? '' : ic('right')}</span>`; // cta: o botão dourado de treinar (antes era a barra fixa)
  if (st.active) {
    const n = st.active.entries.length;
    return `<section class="card hhoje live"><a class="hlink" href="#/treino"><div class="trow"><span class="kicker acc">Treino em andamento</span>${go('Voltar ao treino', true)}</div>
      <h2 class="big">${esc(st.active.name || 'Treino livre')}</h2><small class="muted">${n} exercício${n === 1 ? '' : 's'}</small></a></section>`;
  }
  const plan = weekPlan();
  if (plan.reason === 'vazio') {
    return `<section class="card hhoje"><a class="hlink" href="#/treino"><div class="trow"><span class="kicker acc">Treino de hoje</span>${go('Começar', true)}</div>
      <h2 class="big">Nenhuma rotina ainda</h2><small class="muted">Crie uma rotina ou faça um treino livre.</small></a></section>`;
  }
  const { r, kicker } = todayChoice(plan);
  const doneS = (r ? plan.trainedToday.filter((x) => x.routineId === r.id || x.de === r.id) : plan.trainedToday).slice(-1)[0] || null;
  if (doneS || !r) {
    const d = doneS || plan.trainedToday[plan.trainedToday.length - 1] || null;
    return `<section class="card hhoje done"><a class="hlink" href="#/treino"><div class="trow"><span class="kicker acc">${d ? 'Treino de hoje feito' : 'Semana completa'}</span>${go('Ver')}</div>
      <div class="donebig"><span class="okbig">${ic('check')}</span><div><h2 class="big">${d ? esc(d.name) : 'Tudo em dia'}</h2><small class="muted">${d ? `${d.entries.length} exercícios · ${mmss(d.durationSec || 0)}` : 'As rotinas da agenda desta semana já foram feitas.'}</small></div></div></a></section>`;
  }
  const meta = routineMeta(r); const items = r.items.filter((i) => BY_ID[i.ex]);
  // passo: semana 1 da subida, ainda sem treino ("Primeiro passo na trilha", aprovado pelo André em 24/11/2026)
  return `<section class="card hhoje${passo ? ' passo' : ''}"${rkAttr(r)}><a class="hlink" href="#/treino"><div class="trow"><span class="kicker acc">${passo ? `Seu primeiro passo na trilha${plan.reason === 'hoje' ? ' · hoje' : ''}` : esc(kicker)}</span>${go('Treinar', true)}</div>
    <div class="tmain"><div class="tleft"><h2 class="big">${esc(r.name)}</h2>${statsHtml(meta)}
      <div class="mchips">${topMuscles(meta.w).map((m) => `<span class="mchip">${MUSCLES[m]}</span>`).join('')}</div></div>
      ${itemsThumb(items, 'tb')}</div></a></section>`;
}

function treino() {
  if (st.active) return activeView();
  const rec = recov();
  const head = `<header class="top ttop"><div><small class="kicker">${esc(new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }))}</small><h1>Treino</h1></div>
    <div class="row gap"><button class="icon" data-action="timers" aria-label="Relógio, timer e cronômetro">${ic('timer')}</button><a class="icon" href="#/ajustes" aria-label="Ajustes">${ic('gear')}</a></div></header>`;
  const plan = weekPlan();
  if (plan.reason === 'vazio') {
    return `${head}
      <div class="empty">Nenhuma rotina ainda.</div>
      <a class="btn primary block" href="#/rotinas">Criar rotina</a>
      <div class="tfrow">${livreBtn('', true)}${SOT.botaoHtml()}</div>`; // sem rotina também tem o Wod do dia (André, 05/12/2026)
  }
  ensureChallenges(); // o card dos desafios saiu daqui (22/11/2026), mas os desafios da semana continuam nascendo ao abrir o Treino, como antes
  const { picked, r, kicker } = todayChoice(plan);
  const nx = plan.next && st.routines.find((x) => x.id === plan.next.id);
  const nextLine = nx && nx.id !== r?.id ? `<div class="next">${ic('moon')}<span>${plan.next.day === plan.today + 1 ? 'Amanhã' : cap(dayLabel(plan.next.day))}: <b>${esc(nx.name)}</b></span></div>` : '';
  const pend = !picked && plan.reason === 'hoje' && plan.pending.length
    ? `<div class="pendline">${plan.pending.map((p) => { const pr = st.routines.find((x) => x.id === p.id); return pr ? `<button class="chip" data-action="treino-pick-set" data-id="${p.id}">Pendente (${dayLabel(p.day)}): ${esc(pr.name)}</button>` : ''; }).join('')}</div>` : '';
  // x.de: treino salvo como rotina nova no fim, que veio desta rotina (01/12/2026)
  const feitos = (r ? plan.trainedToday.filter((x) => x.routineId === r.id || x.de === r.id) : plan.trainedToday).slice().sort((a, b) => a.date - b.date);
  const doneS = feitos[feitos.length - 1] || null;
  if (doneS) { // já feito hoje: o treino como foi feito (inclusive se foi modificado), com o histórico de cada exercício aberto
    // dois treinos no mesmo dia: um card para cada, um abaixo do outro, na ordem em que foram feitos (pedido do André, 01/12/2026);
    // os exercícios abertos embaixo são os do último
    const F = sessFacts(doneS);
    const doneCard = (s, f, i) => { const nrec = f.recEx.size;
      return `<section class="card today done"><div class="trow"><span class="kicker acc">${feitos.length > 1 ? `${i + 1}º treino de hoje feito` : 'Treino de hoje feito'}</span>${i ? '' : `<button class="pick" data-action="treino-pick">${ic('swap')}Trocar</button>`}</div>
        <div class="donebig"><span class="okbig">${ic('check')}</span><div><h2 class="big"><a class="tlink" href="#/sessao/${s.id}">${esc(s.name)}</a></h2><small class="muted">${s.entries.length} exercícios · ${SR.fmtSets(SR.sessionWorkCount(s))} séries · ${mmss(s.durationSec || 0)}</small></div></div>
        <div class="sesstags"><span class="xptag">+${f.xp} XP</span>${nrec ? `<span class="rectag">★ ${nrec} recorde${nrec > 1 ? 's' : ''}</span>` : ''}</div>${modBtn(s)}</section>`; };
    const edS = !doneS.wod && podeEditar(doneS.routineId); // treino de Wod (com ou sem rotina, como o Wod do dia feito na hora) nunca tem o Editar
    return `${head}
      ${feitos.map((s, i) => doneCard(s, s === doneS ? F : sessFacts(s), i)).join('')}
      ${sessCards(doneS, F)}${nextLine}
      <div class="tfrow">${livreBtn('', true)}${SOT.botaoHtml()}</div>
      ${edS ? editBtn(doneS.routineId, doneS.id) : ''}<button class="startbar${edS ? ' ed' : ''}" data-action="repeat-session" data-id="${doneS.id}">${ic('play')}Repetir treino</button>`;
  }
  let card;
  if (!r) {
    // já treinou hoje, ou a semana inteira da agenda já foi feita
    const doneToday = plan.trainedToday[plan.trainedToday.length - 1];
    card = `<section class="card today done"><div class="trow"><span class="kicker acc">${doneToday ? 'Treino de hoje feito' : 'Semana completa'}</span><button class="pick" data-action="treino-pick">${ic('swap')}Treinar mesmo assim</button></div>
      <div class="donebig"><span class="okbig">${ic('check')}</span><div><h2 class="big">${doneToday ? esc(doneToday.name) : 'Tudo em dia'}</h2><small class="muted">${doneToday ? `${doneToday.entries.length} exercícios · ${mmss(doneToday.durationSec || 0)}` : 'As rotinas da agenda desta semana já foram feitas.'}</small></div></div></section>`;
  } else {
    const meta = routineMeta(r); const all = !!ui.tAll; const items = r.items.filter((i) => BY_ID[i.ex]);
    const shown = all ? items : items.slice(0, 3);
    // cerca de quanto XP o treino de hoje vale feito por completo: o mesmo treino que o Iniciar começa, com o Wod dele e a meta da semana (js/xpaprox.js);
    // editado antes de iniciar, o Iniciar começa a versão editada (o mesmo teste do 'start-routine')
    const l = livreOk(); const en = !r.wod && l?.ed && l.routineId === r.id && livreN() ? entradasLivre() : entradasRotina(r); const xp = en.length ? XA.xpAprox(en, r.wod ? WOD.activeWod(r) : null, st.sessions, { goal: goalFn(), now: Date.now() }) : 0;
    card = `<section class="card today" data-map="${r.id}"${rkAttr(r)}><div class="trow"><span class="kicker acc">${esc(kicker)}</span>${xp > 0 ? `<span class="xptag xpaprox">cerca de ${XA.cerca(xp)} XP</span>` : ''}<button class="pick" data-action="treino-pick">${ic('swap')}Trocar</button></div>
      <div class="tmain"><div class="tleft"><h2 class="big"><a class="tlink" href="#/mapa/${r.id}">${esc(r.name)}</a></h2>${statsHtml(meta)}
        <div class="mchips">${topMuscles(meta.w).map((m) => `<span class="mchip">${MUSCLES[m]}</span>`).join('')}</div></div>
        ${itemsThumb(items, 'tb')}</div>
      ${shown.map((it) => exPlanRow(it, rec, r.wod)).join('')}
      ${items.length > 3 ? `<button class="more" data-action="t-all" aria-expanded="${all}">${all ? 'Mostrar menos' : `+ ${items.length - 3} exercícios`}${ic('down', all ? 'flip' : '')}</button>` : ''}</section>`;
  }
  // 22/11/2026: os Desafios da semana saíram daqui (ficam no Início) e, com a lista de exercícios recolhida, tudo cabe numa página
  return `${head}<div class="tfit${ui.tAll ? '' : ' fitpage'}">
    ${coachHtml(rec, r)}
    ${card}${pend}${nextLine}
    <div class="tfrow">${livreBtn(' tfree', true)}${SOT.botaoHtml()}</div></div>
    ${r ? `${editBtn(r.id)}<button class="startbar${podeEditar(r.id) ? ' ed' : ''}" data-action="start-routine" data-id="${r.id}">${ic('play')}Iniciar treino</button>` : ''}`;
}

/** Seletor de rotina da tela Treino: sugerida, pendentes, próximas da semana e as demais. */
function pickerHtml() {
  const plan = weekPlan(); const cur = pickedToday()?.id || plan.suggested;
  const list = AG.pickerOrder(plan, st.routines.filter((r) => !r.arq));
  return `<h2>Qual treino hoje?</h2><p class="hint">A troca vale só para hoje. A agenda da semana não muda.</p>
    <div class="plist">${list.map(({ id, tag }) => { const r = st.routines.find((x) => x.id === id); const m = routineMeta(r);
    return `<button class="prow-pick ${id === cur ? 'on' : ''}"${rkAttr(r)} data-action="treino-pick-set" data-id="${id}">${itemsThumb(r.items, 'pt')}<span class="exinfo"><b>${esc(r.name)}</b><small class="muted">${tag ? `${esc(tag)} · ` : ''}${m.n} exercícios · ${m.sets} séries</small></span>${id === cur ? ic('check') : ''}</button>`; }).join('')}</div>`;
}

function plateNote(ex) {
  if (ex.equip.includes('barra')) return 'Barra: informe a carga total (barra + anilhas dos dois lados). O botão Anilhas mostra a montagem com as anilhas que você cadastrou.';
  if (ex.equip.includes('polia') || ex.equip.includes('maquina')) return 'Pilha de pesos: informe o peso indicado na máquina; o campo Pino ajuda a lembrar a posição.';
  if (ex.equip.includes('halter')) return 'Halteres: informe o peso de cada halter.';
  return 'Peso do corpo: use 0, ou a carga extra se estiver usando colete ou anilha.';
}

/** Linha "Técnica": qual técnica avançada vale a pena neste exercício (rest-pause, drop set) ou nenhuma. */
function techSuggest(ex) {
  const t = E.techEligibility(ex); const ok = [t.rp.ok && 'Rest-pause', t.ds.ok && 'Drop set'].filter(Boolean);
  const txt = ok.length ? `${ok.join(' ou ')} na última série` : 'Nenhuma: prefira séries normais';
  const why = ok.length ? (t.rp.ok ? t.rp.why : t.ds.why) : t.rp.why;
  return `<div class="srow2"><span>Técnica sugerida</span><b>${esc(txt)}</b></div><p class="note2">${esc(why)}</p>`;
}
/** Dica de exercício de tempo/distância (cardio, prancha): a última vez em tempo, km e ritmo; sem kg, reps, pino nem técnica. */
function sugBoxTimed(en, ex, hist, open) {
  const lastTxt = hist.length ? UV.cardioLast(hist[0].sets, ex) : '';
  const reason = lastTxt ? 'Tente igualar o tempo e a distância da última vez, ou passar um pouco.' : 'Primeira vez: comece num ritmo que dê para manter até o fim.';
  return `<div class="sugbox ${open ? 'open' : ''}">
    <button class="sughead" data-action="sug-toggle" data-id="${esc(en.ex)}" aria-expanded="${open}">
      <span class="sugicon">${ICON_TREND}</span><span class="sugtitle">${lastTxt ? `Última vez: <b>${esc(lastTxt)}</b>` : 'Primeira vez'}</span>
      <span class="sugtag">${lastTxt ? 'Superar' : 'Primeira vez'}</span><span class="chev">${open ? '▴' : '▾'}</span></button>
    ${open ? `<div class="sugbody"><p>${esc(reason)}</p>
      <div class="srow2"><span>Anterior${hist[0] ? ` (${dstr(hist[0].date)})` : ''}</span><b>${lastTxt ? esc(lastTxt) : 'sem registro'}</b></div>
      <div class="row sugbtns"><button class="btn small ghost" data-action="sug-progress" data-id="${esc(en.ex)}">Progresso</button></div></div>` : ''}</div>`;
}
function sugBox(en, ex, hist, sug, cls) {
  const open = sugOpen.has(en.ex);
  const last = hist[0]?.sets;
  const top = last ? last.reduce((m, x) => (x.w > m.w || (x.w === m.w && x.r > m.r) ? x : m), last[0]) : null;
  const best = E.bestE1rm(hist.flatMap((h) => h.sets));
  if (UV.isTimed(ex)) return sugBoxTimed(en, ex, hist, open);
  const tagText = SJ.isJump(ex) && hist.length ? (sug.up ? 'Mais saltos' : 'Manter') : sug.deload ? 'Deload' : sug.up ? 'Aumentar peso' : hist.length ? 'Manter carga' : 'Primeira vez';
  const next = SJ.isJump(ex) ? `${sug.r} saltos` : sug.w != null ? `${fmt(sug.w)} kg × ${sug.r}` : (ex.time ? mmss(sug.r) : `${sug.r} reps`);
  const inc = incFor(ex);
  const goal = sug.up || sug.deload || !hist.length ? '' : `<div class="srow2"><span>Para subir ${fmt(inc)} kg</span><b>${ex.time ? mmss(en.max) : `${en.max} reps`} em todas as séries</b></div>`;
  return `<div class="sugbox ${cls} ${open ? 'open' : ''}">
    <button class="sughead" data-action="sug-toggle" data-id="${esc(en.ex)}" aria-expanded="${open}">
      <span class="sugicon">${ICON_TREND}</span><span class="sugtitle">Próxima série: <b>${esc(next)}</b></span>
      <span class="sugtag">${tagText}</span><span class="chev">${open ? '▴' : '▾'}</span></button>
    ${open ? `<div class="sugbody"><p>${esc(sug.reason)}</p>
      <div class="srow2"><span>Anterior${hist[0] ? ` (${dstr(hist[0].date)})` : ''}</span><b>${top ? (SJ.isJump(ex) ? SJ.jumpText(top.r, top.dup) : `${fmt(top.w)} kg × ${top.r}${top.p ? ` · pino ${fmt(top.p)}` : ''}`) : 'sem registro'}</b></div>
      ${techSuggest(ex)}
      <div class="srow2"><span>Melhor 1RM estimado</span><b>${best > 0 ? `${fmt(Math.round(best * 10) / 10)} kg` : '-'}</b></div>${goal}
      <div class="row sugbtns"><button class="btn small ghost" data-action="sug-progress" data-id="${esc(en.ex)}">Progresso</button>
        <button class="btn small outline" data-action="sug-apply" data-id="${esc(en.ex)}" ${sug.w == null && !hist.length ? '' : ''}>Aplicar</button></div>
      <p class="note2">${esc(plateNote(ex))}</p></div>` : ''}</div>`;
}

const TECH = {
  rp: { nome: 'Rest-pause', curto: 'RP', passos: ['Faça a série normal até a falha técnica (ou 1 a 2 repetições antes dela).', 'Descanse só 15 a 20 segundos, sem soltar o equipamento por muito tempo.', 'Com a MESMA carga, faça mais repetições até falhar de novo (costuma dar 2 a 5).', 'Repita mais uma vez, se quiser. Registre cada pausa como uma mini-série.'], quando: 'No fim do exercício, na última série. Escolha uma carga de 8 a 12 repetições máximas. Use em 1 ou 2 exercícios por treino.' },
  ds: { nome: 'Drop set', curto: 'DS', passos: ['Faça a série normal até a falha técnica.', 'Sem descanso (menos de 10 segundos), reduza a carga em cerca de 20%.', 'Continue até falhar de novo.', 'Se quiser, faça mais uma queda de 20%. Registre cada queda como uma mini-série com a nova carga.'], quando: 'Na última série de máquinas, cabos ou halteres de isolamento. Use em 1 ou 2 exercícios por treino e evite nos mesmos músculos em dias seguidos.' },
};

/** Descanso da técnica avançada, em segundos (rest-pause: valor do meio de 10 a 20 s). */
const TECH_REST = { rp: 15 }; // só o rest-pause tem descanso (10 a 20 s); o drop set não tem relógio
function techRows(s, ei, si, ex) {
  if (!s.tech) return '';
  const t = TECH[s.tech];
  const xs = (s.x || []).map((m, k) => `<div class="xset"><span>↳ ${s.tech === 'ds' ? `queda ${k + 1}` : `pausa ${k + 1}`}</span>
      <input class="num" inputmode="decimal" data-f="xw" data-ei="${ei}" data-si="${si}" data-xi="${k}" value="${fmt(m.w)}" placeholder="kg" aria-label="Carga da mini-série">
      <input class="num" inputmode="numeric" data-f="xr" data-ei="${ei}" data-si="${si}" data-xi="${k}" value="${showR(ex, m.r)}" placeholder="${ex.time ? 'm:ss' : 'reps'}" aria-label="Repetições da mini-série">
      <button class="icon small" data-action="x-del" data-ei="${ei}" data-si="${si}" data-xi="${k}" aria-label="Remover mini-série">${ic('x')}</button></div>`).join('');
  return `<div class="tech"><div class="row gap"><button class="techtag" data-action="tech-clear" data-ei="${ei}" data-si="${si}" title="Toque para remover a técnica">⚡ ${t.nome} ✕</button></div>${xs}
    <div class="row gap"><button class="btn small" data-action="x-add" data-ei="${ei}" data-si="${si}">+ ${s.tech === 'ds' ? 'queda de carga' : 'mini-série'}</button>
      ${TECH_REST[s.tech] ? `<button class="btn small ghost" data-action="tm-start" data-s="${TECH_REST[s.tech]}">Descanso de ${TECH_REST[s.tech]} s</button>` : ''}</div></div>`;
}

let plateEdit = null;
/** Soma um par da anilha `w` (cria a anilha se não existir) e mantém a lista da mais pesada para a mais leve. */
function addPlate(w) {
  const p = st.settings.plates.find((x) => x.w === w);
  if (p) p.n += 2; else st.settings.plates.push({ w, n: 2 });
  st.settings.plates.sort((a, b) => b.w - a.w); S.save(); closeModal(); rerender(); toast(`Par de ${fmt(w)} kg adicionado`);
}
const plateTotal = (d) => Math.round((st.settings.bar + 2 * Object.entries(d.counts).reduce((n, [w, c]) => n + +w * c, 0)) * 100) / 100;
function platesHtml() {
  const d = plateEdit; const total = plateTotal(d); const bar = st.settings.bar;
  const rows = [...st.settings.plates].sort((a, b) => b.w - a.w).map((pl) => { const c = d.counts[pl.w] || 0; const max = Math.floor(pl.n / 2);
    return `<div class="prow2">${EQ.plateFace(pl.w, 48)}<span class="muted">${fmt(pl.w)} kg · até ${max} por lado</span>
      <span class="row gap"><button class="icon small" data-action="pl-step" data-w="${pl.w}" data-d="-1" ${c <= 0 ? 'disabled' : ''}>−</button><b class="pc">${c}</b><button class="icon small" data-action="pl-step" data-w="${pl.w}" data-d="1" ${c >= max ? 'disabled' : ''}>+</button></span></div>`; }).join('');
  return `<h2>Anilhas por lado</h2>
    <p class="muted">Barra ${fmt(bar)} kg + 2 × as anilhas de cada lado. Ao mudar as anilhas, o peso das séries pendentes muda junto.</p>
    <div class="plbar">${EQ.barbellSvg(Object.entries(d.counts).flatMap(([w, c]) => Array(c).fill(+w)), bar)}</div>
    <div class="plattotal">Carga total <b id="plTotal">${fmt(total)} kg</b></div>
    ${!d.exact && d.typed > 0 ? `<p class="sug warn">Com as anilhas cadastradas não dá para montar exatamente ${fmt(d.typed)} kg; mostrei a combinação mais próxima.</p>` : ''}
    ${rows}
    <button class="btn block outline" data-action="nav-settings" data-t="pesos" data-g="barra">Editar minhas anilhas</button>
    <button class="btn block" data-action="close">Fechar</button>`;
}

function pinHtml(ei) {
  const en = st.active.entries[ei]; const cfg = en.pin || pinCfg(st.settings.pinKg?.[en.ex]) || {}; const kg = cfg.kg ?? ''; const first = cfg.first ?? '';
  return `<h2>Pino da pilha</h2>
    <p class="hint">Quantos kg tem <b>cada chapa</b> da pilha? (a mesma em toda a pilha). O peso de cada série passa a ser o número do pino × esse valor.</p>
    <label class="field">kg por chapa<input id="pinKg" class="num" inputmode="decimal" value="${fmt(kg)}" placeholder="ex.: 5"></label>
    <label class="field">Primeira chapa pesa<input id="pinFirst" class="num" inputmode="decimal" value="${fmt(first)}" placeholder="igual às demais"></label>
    <p class="hint">Algumas máquinas têm a primeira chapa diferente (ex.: a 1ª pesa 7 kg e as outras 5 kg). Deixe em branco se todas pesam o mesmo. Peso do pino n = 1ª chapa + (n − 1) × kg por chapa.</p>
    <div class="pinprev" id="pinPrev">${EQ.pinStackSvg({ kg: +kg || 0, first: +first || 0, n: 8 })}</div>
    <button class="btn primary block" data-action="pin-apply" data-ei="${ei}">${en.pin ? 'Atualizar' : 'Ativar coluna Pino'}</button>
    ${en.pin ? `<button class="btn outline block" data-action="pin-off" data-ei="${ei}">Desligar pino (peso manual)</button>` : ''}
    <button class="btn block" data-action="close">Fechar</button>`;
}

function techHtml(exId, ei) {
  const ex = BY_ID[exId]; const el = E.techEligibility(ex);
  const block = (k) => { const t = TECH[k]; const e = el[k];
    return `<section class="card tcard"><div class="row"><h3 class="grow">${t.nome}</h3><span class="pill ${e.ok ? 'good' : 'warn'}">${e.ok ? 'costuma servir' : 'melhor evitar'}</span></div>
      <p class="hint">${esc(e.why)}</p><b>Como fazer</b><ol class="cues">${t.passos.map((x) => `<li>${x}</li>`).join('')}</ol>
      <p class="hint"><b>Quando usar:</b> ${t.quando}</p>
      ${ei != null ? `<button class="btn ${e.ok ? 'primary' : 'outline'} block" data-action="tech-set" data-ei="${ei}" data-t="${k}">${e.ok ? 'Aplicar' : 'Aplicar mesmo assim'} à última série</button>` : ''}</section>`; };
  return `<h2>Técnicas avançadas</h2><p class="hint">${esc(ex.nome)}</p>${block('rp')}${block('ds')}
    <p class="hint">São ferramentas para o fim do treino, não necessárias para progredir. Aumentam bastante a fadiga: poucas séries por treino. A indicação por exercício é uma regra prática (isolador, máquina ou cabo), não resultado de estudo.</p>
    <button class="btn block" data-action="close">Fechar</button>`;
}

/* ---------- roda livre (23/11/2026): linha de texto da série e linha de campos (js/roda.js) ---------- */
const slSpecCache = new Map(); // ei -> campos do exercício, do último desenho (a roda consulta enquanto gira)
/** Valores da série como texto de campo (os mesmos que os campos antigos mostravam). */
const slVals = (ex, s, jump = SJ.isJump(ex)) => ({ w: jump || ex.km ? '0' : fmt(s.w), r: showR(ex, s.r), rpe: fmt(s.rpe), p: fmt(s.p), km: fmt(s.km) });
/** Resumo da série numa linha: "42,5 kg × 10", "42,5 kg × 10 · pino 6", "3 km · 16:00", "1:30", "120 saltos · duplo". */
function slText(ex, en, s, v) {
  const z = (t, alt = '–') => (t === '' || t == null ? alt : t);
  if (SJ.isJump(ex)) return `${z(v.r)} saltos · ${s.dup ? 'duplo' : 'simples'}`;
  if (ex.km) return `${z(v.km)} km · ${z(v.r, '0:00')}`;
  if (ex.time) return `${num(String(v.w ?? '')) > 0 ? `${v.w} kg · ` : ''}${z(v.r, '0:00')}`;
  return `${z(v.w)} kg × ${z(v.r)}${en?.pin && v.p !== '' && v.p != null ? ` · pino ${v.p}` : ''}`;
}
/** Campos do exercício para a roda: passo do equipamento, meta e a última vez (referência da cor). */
function slSpecs(en, ex, hist) {
  const last = hist[0]?.sets || []; const mx = (k) => Math.max(0, ...last.map((x) => +x[k] || 0));
  return RD.specs({ time: !!ex.time, km: !!ex.km, jump: SJ.isJump(ex), pin: !!en.pin, inc: incFor(ex), goalMin: +en.min || 0, goalMax: +en.max || 0, lastW: mx('w'), lastKm: mx('km'), lastSec: ex.time ? mx('r') : 0 });
}
/** A linha de campos da série carregada (rótulo, campos, ✓) e, com um campo aberto, a folha da roda. */
function slFields(en, ei, ex, li, sps, label, prev) {
  if (li < 0) return '<p class="sldone">Todas as séries feitas. Toque numa série para editar ou no ✓ dela para desmarcar.</p>';
  const s = en.sets[li]; const jump = SJ.isJump(ex); const v = slVals(ex, s, jump); const at = `data-ei="${ei}"`; const run = CR.isRunning(s);
  const p = prev ? prev[Math.min(li, prev.length - 1)] : null;
  const lastTxt = p ? `última vez ${slText(ex, p.p ? { pin: true } : null, p, { ...slVals(ex, p, jump), w: fmt(p.w) })}` : 'série nova';
  const selF = RD.selected(en); const sp = selF ? sps.find((x) => x.k === selF && x.kind === 'num') : null; const nx = sp ? RD.nextField(sps, selF) : null;
  const tile = (f) => {
    if (f.kind === 'dup') return `<button class="slf act dupbtn ${s.dup ? 'on' : ''}" data-action="dup-toggle" ${at} data-si="${li}" aria-pressed="${!!s.dup}" aria-label="Tipo de salto: ${SJ.dupLabel(s)}. Toque para trocar">${s.dup ? '2×' : '1×'}<small>${s.dup ? 'duplo' : 'simples'}</small></button>`;
    if (f.kind === 'go') { // ▶ na linha de campos: o mesmo botão de sempre (set-go nos exercícios com km, set-timer nos outros)
      if (s.done) return '<span class="slf act off" aria-hidden="true"></span>';
      const lab = ex.km ? (run ? 'Pausar' : s.timer ? 'Continuar' : 'Iniciar o exercício') : (run ? 'Pausar cronômetro' : s.timer ? 'Continuar cronômetro' : 'Iniciar cronômetro');
      return `<button class="slf act slgo ${ex.km ? 'gobtn' : 'crobtn'} ${run ? 'run' : ''}" data-action="${ex.km ? 'set-go' : 'set-timer'}" ${at} data-si="${li}" aria-label="${lab}" title="${lab}"><small>${run ? 'pausar' : s.timer ? 'continuar' : 'iniciar'}</small><b>${run ? '❚❚' : '▶'}</b></button>`;
    }
    if (f.kind === 'calc') return `<span class="slf calc" data-f="${f.k}" title="Calculado pelo pino"><small>${f.short}</small><b>${v[f.k] || '–'}</b></span>`;
    if (f.k === 'km' && s.gps?.on) return `<span class="slf calc" data-f="km" title="Medido pelo GPS"><small>km · GPS</small><b>${v.km || '–'}</b></span>`; // com o GPS ligado o km não se digita (como antes)
    return `<button class="slf ${selF === f.k ? 'on' : ''}" style="--h:${RD.heat(RD.frac(f, s[f.k]))}" data-action="sl-field" ${at} data-f="${f.k}" aria-pressed="${selF === f.k}" aria-label="${f.label}"><small>${f.short}</small><b>${v[f.k] || '–'}</b></button>`;
  };
  const lastF = p && sp ? (sp.time ? showR(ex, p.r) : fmt(p[sp.k])) : '';
  const panel = sp ? `<div class="slpanel${RD.opening() ? ' in' : ''}"><div class="slp1"><div class="rdial" id="rdial" ${at} data-si="${li}" data-rf="${sp.k}"></div>
      <button class="slnext" data-action="sl-next" ${at} aria-label="${nx ? `Confirmar e ir para ${nx.label}` : s.done ? 'Salvar' : 'Confirmar e concluir a série'}">${ic('check')}<small>${nx ? nx.short : s.done ? 'Salvar' : 'Concluir'}</small></button></div>
    <div class="slp2"><button class="slstep" data-action="sl-step" data-d="-1" aria-label="Diminuir um passo">−</button>
      <small>${lastF ? `Última vez ${lastF}${sp.k === 'w' ? ' kg' : ''}. ` : ''}Toque no número para digitar${sp.time ? ' (min:seg)' : ''}.</small>
      <button class="slstep" data-action="sl-step" data-d="1" aria-label="Aumentar um passo">+</button></div></div>` : '';
  return `<div class="sllab"><b>${s.done ? `Editando a série ${label}` : `Série ${label}`}</b>${RD.isEdit(en) && s.done ? `<button class="slcancel" data-action="sl-cancel" ${at}>cancelar</button>` : `<small>${esc(lastTxt)}</small>`}
      <button class="slico slwarm" data-action="sl-warm" ${at} aria-pressed="${!!s.warm}" aria-label="${s.warm ? 'Desmarcar aquecimento' : 'Marcar como aquecimento'}" title="Aquecimento">A</button>
      <button class="slico" data-action="sl-del" ${at} aria-label="Excluir a série ${label}">${ic('trash')}</button></div>
    <div class="slrow" style="--n:${sps.length}" ${at} data-si="${li}">${sps.map(tile).join('')}<button class="slok ${s.done ? 'on' : ''} ${s.pr ? 'pr' : ''}" data-action="sl-done" ${at} aria-pressed="${!!s.done}" aria-label="${s.done ? 'Desmarcar a série' : 'Concluir a série com estes valores'}">${s.pr ? '★' : ic('check')}</button></div>
    ${CR.rowHtml(ex, s, ei, li, Date.now(), true)}${panel}`;
}

/* ---------- etapa 5 da rotina sugerida (24/11/2026): o porquê no treino e o teste da carga de começo ----------
   Nada é gravado: o porquê e a carga de começo já estão no item da rotina (campo `pq`, criado pelo plano); o treino só lê. */
/** Item da rotina do treino em andamento para este exercício, com o porquê do plano; null em rotina feita à mão ou exercício trocado. */
const planoItem = (en) => { const r = st.active?.routineId && st.routines.find((x) => x.id === st.active.routineId); const it = r?.items.find((i) => i.ex === en.ex); return it?.pq ? it : null; };
/** Carga de começo do plano (só iniciante): na primeira vez do exercício, as séries já vêm com ela, para o teste "leve, certo ou pesado". */
function comCarga(en, it) { if (it?.pq?.c > 0 && !historyOf(en.ex).length) for (const s of en.sets) if (s.w === '' || s.w == null) s.w = it.pq.c; return en; }
/** Sugestão de carga do card: a de sempre (js/engine.js); na primeira vez de um exercício do plano com carga de começo, a do plano. */
function sugDe(en, ex, hist = historyOf(en.ex)) {
  const sug = E.suggest(hist, { min: en.min, max: en.max }, incFor(ex)); const c = !hist.length && planoItem(en)?.pq.c;
  return c > 0 ? { ...sug, w: c, reason: `Carga de começo do seu plano: ${fmt(c)} kg, um ponto de partida prudente. Faça a primeira série e diga se foi leve, certa ou pesada (meta ${en.min}-${en.max}).` } : sug;
}
const testeResp = new Map(); // treino:exercício → índice da última série respondida no teste (Infinity depois de "certo"); só na memória
/** Teste pendente: exercício do plano com carga de começo, na primeira vez, com série feita ainda sem resposta e série por fazer. Devolve { si, kg, it } ou null. */
function testePend(en) {
  const it = planoItem(en); if (!(it?.pq.c > 0) || historyOf(en.ex).length) return null;
  let si = -1; en.sets.forEach((s, i) => { if (s.done && !s.warm) si = i; }); if (si < 0 || !en.sets.some((s, i) => i > si && !s.done)) return null;
  if ((testeResp.get(`${st.active.id}:${en.ex}`) ?? -1) >= si) return null;
  return { si, kg: +en.sets[si].w || 0, it };
}
const testeHtml = (en, ei) => { const t = testePend(en); if (!t) return '';
  const b = (v, txt) => `<button class="btn small outline" data-action="carga-teste" data-ei="${ei}" data-v="${v}">${txt}</button>`;
  return `<div class="cteste"><div class="row"><b class="grow">Como foi a série com ${fmt(t.kg)} kg?</b>${qh('Teste da carga', 'Ninguém sabe a carga certa antes de testar. O plano sugere um começo prudente e você diz como foi: "certo" é terminar a série sobrando 2 ou 3 repetições. Leve sobe um passo nas próximas séries; pesado desce um. O tamanho do passo é o de Ajustes, em Descanso e cargas.')}</div>
    <div class="row gap">${b('leve', 'Foi leve')}${b('certo', 'Foi certo')}${b('pesado', 'Foi pesado')}</div></div>`; };

/** Card recolhido do exercício: nome e o essencial do que foi feito ou falta fazer. Tocar abre. */
function entryCardRecolhido(en, ei, ex) {
  const now = !!st.active && P.currentEntry(st.active.entries) === ei;
  const complete = en.sets.length > 0 && en.sets.every((x) => x.done); const plannedN = SR.plannedCount(en.sets); const doneTxt = SR.fmtSets(SR.workCount(en.sets));
  const feitas = en.sets.filter((x) => x.done && !x.warm); const ult = feitas[feitas.length - 1];
  const ultTxt = ult ? slText(ex, en, ult, slVals(ex, ult)) : '';
  const info = complete ? `Feito · ${ultTxt || 'todas as séries'}` : ult ? `${doneTxt} de ${SR.fmtSets(plannedN)} séries · última ${ultTxt}` : `Por fazer · ${SR.fmtSets(plannedN)} série${plannedN === 1 ? '' : 's'} · meta ${goalTxt(ex, en.min, en.max)}`;
  return `<section class="card entry slcard coll${now ? ' now' : ''}${complete ? ' complete' : ''}" data-ei="${ei}">
    <div class="row top-ex"><button class="collmain grow" data-action="ent-toggle" data-ei="${ei}" aria-expanded="false" aria-label="Abrir ${esc(ex.nome)}: ${esc(info)}"><span class="ethumb">${animBox(ex)}</span>
      <span class="collt"><span class="exname">${esc(ex.nome)}${gpsAtivo(en) ? ` ${gpsTag()}` : ''}</span><small class="muted">${esc(info)}</small></span></button>
      ${notaAviso(en.ex)}${plannedN > 0 ? `<span class="ecount${complete ? ' ok' : ''}">${doneTxt}/${SR.fmtSets(plannedN)}</span>` : ''}
      <button class="icon" data-action="ent-toggle" data-ei="${ei}" aria-expanded="false" aria-label="Abrir exercício" title="Abrir">${ic('down')}</button></div></section>`;
}

function entryCard(en, ei) {
  const ex = BY_ID[en.ex];
  if (!ex) return '';
  if (recolhidos.has(en) && !st.active?.wod) return entryCardRecolhido(en, ei, ex);
  const hist = historyOf(en.ex);
  const sug = sugDe(en, ex, hist);
  const prev = hist[0]?.sets; const jump = SJ.isJump(ex); // corda: saltos simples ou duplos, sem carga
  let wi = 0;
  // só apresentação (1.0): exercício atual (a mesma regra de reabrir o app nele), série da vez e contagem do exercício
  const now = !!st.active && P.currentEntry(st.active.entries) === ei; const curSi = now ? en.sets.findIndex((x) => !x.done) : -1;
  const complete = en.sets.length > 0 && en.sets.every((x) => x.done); const plannedN = SR.plannedCount(en.sets); const doneTxt = SR.fmtSets(SR.workCount(en.sets));
  // (23/11/2026) Roda livre: cada série é uma linha de texto com os valores em campos ocultos (os mesmos data-f de sempre, que o ✓,
  // o "todas", a digitação e o cronômetro já leem e escrevem); a série carregada (a da vez, ou a aberta para edição) ganha embaixo
  // UMA linha de campos e, com um campo aberto, a roda (js/roda.js). Só apresentação: nada do que é gravado mudou.
  const li = RD.loadedIndex(en); const sps = slSpecs(en, ex, hist); slSpecCache.set(ei, sps); const labels = [];
  const rows = en.sets.map((s, si) => {
    const label = s.warm ? 'A' : s.side === 'E' ? `${wi}E` : s.side === 'D' ? `${++wi}D` : ++wi; labels.push(label);
    const v = slVals(ex, s, jump); const hid = (f) => `<input type="hidden" data-f="${f}" data-ei="${ei}" data-si="${si}" value="${v[f]}">`;
    const when = s.warm ? 'aquecimento' : si === li && !s.done ? 'agora' : !ex.time && !jump && s.rpe !== '' && s.rpe != null ? `RPE ${fmt(s.rpe)}` : '';
    return `<div class="srow sline ${s.done ? 'done' : ''} ${s.warm ? 'warm' : ''} ${s.pr ? 'pr' : ''} ${si === curSi ? 'cur' : ''} ${si === li ? 'load' : ''}" data-si="${si}">
      <button class="sidx" data-action="warm-hint" data-ei="${ei}" data-si="${si}" title="Segure para marcar como aquecimento">${label}</button>
      <button class="slb" data-action="sl-pick" data-ei="${ei}" data-si="${si}" aria-label="Abrir a série ${label} para editar"><span class="sltxt">${esc(slText(ex, en, s, v))}</span><em class="slwhen">${when}</em></button>
      ${hid('w')}${en.pin ? hid('p') : ''}${hid('r')}${hid('rpe')}${ex.km ? hid('km') : ''}
      <button class="chk" data-action="done" data-ei="${ei}" data-si="${si}" aria-pressed="${!!s.done}" aria-label="${s.done ? 'Desmarcar série' : 'Concluir série'}">${s.pr ? '★' : '✓'}</button></div>${techRows(s, ei, si, ex)}`;
  }).join('');
  const allDone = en.sets.length > 0 && en.sets.every((x) => x.done);
  const cls = sug.deload ? 'warn' : sug.up ? 'good' : '';
  return `<section class="card entry slcard${now ? ' now' : ''}${complete ? ' complete' : ''}" data-ei="${ei}">
    <div class="row top-ex"><a class="ethumb" href="#/ex/${encodeURIComponent(ex.id)}">${animBox(ex)}</a>
      <div class="grow"><a class="exname" href="#/ex/${encodeURIComponent(ex.id)}">${esc(ex.nome)}</a>${gpsAtivo(en) ? ` ${gpsTag()}` : ''}
      <small class="muted">${ex.primary ? musculoCurto(ex) : ''} · meta ${goalTxt(ex, en.min, en.max)}${planoItem(en) ? ` · <button class="linkbtn pqb" data-action="pq-info" data-ei="${ei}">por quê?</button>` : ''}</small>
      ${notaAviso(en.ex, ' inl')}</div>
      ${plannedN > 0 ? `<span class="ecount${complete ? ' ok' : ''}" aria-label="${doneTxt} de ${SR.fmtSets(plannedN)} séries feitas">${doneTxt}/${SR.fmtSets(plannedN)}</span>` : ''}
      ${st.active?.wod ? '' : `<button class="icon" data-action="ent-toggle" data-ei="${ei}" aria-expanded="true" aria-label="Recolher exercício" title="Recolher">${ic('down', 'flip')}</button>`}
      <button class="icon" data-action="ex-menu" data-ei="${ei}" aria-label="Trocar ou remover exercício" title="Trocar ou remover">${ic('more')}</button></div>
    ${sugBox(en, ex, hist, sug, cls)}${testeHtml(en, ei)}
    <div class="slhead"><span>Séries</span><button class="chkall slall ${allDone ? 'on' : ''}" data-action="done-all" data-ei="${ei}" aria-label="Concluir todas as séries deste exercício" aria-pressed="${allDone}">✓ todas</button></div>
    <div class="slines">${rows}</div>
    ${slFields(en, ei, ex, li, sps, labels[li], prev)}
    <div class="row gap slacts"><button class="btn small" data-action="add-set" data-ei="${ei}">+ Série</button><button class="btn small outline" data-action="tech-open" data-ei="${ei}">⚡ Técnicas</button>
      ${ex.equip.includes('barra') ? `<button class="btn small ghost" data-action="plates" data-ei="${ei}">Anilhas</button>` : ''}
      ${usesPin(ex) ? `<button class="btn small ${en.pin ? 'on' : 'ghost'}" data-action="pin" data-ei="${ei}">Pino${en.pin ? ` ${fmt(en.pin.kg)} kg` : ''}</button>` : ''}</div>
  </section>`;
}

function plannedByMuscle(a) {
  return E.muscleSets([{ entries: a.entries.map((en) => ({ ex: en.ex, sets: en.sets.filter((x) => !x.warm).map((x) => ({ done: true, side: x.side })) })) }], BY_ID);
}

/** Carga já feita no treino em andamento, por músculo (alvo 1, auxiliar 0,5), cada série pesada pelo RPE dela (js/calor.js): o mapa de calor ao vivo. */
function doneByMuscle(a) { return CA.cargaPorMusculo(a.entries, BY_ID); }

/**
 * Músculos direcionados: o corpo esquenta conforme as séries são concluídas. A cor pondera as séries e o RPE (26/11/2026, pedido do
 * André): RPE perto de 10 esquenta mais; RPE 5 fica no meio; uma série só, mesmo no RPE 10, não chega ao vermelho. A escala é o plano
 * inteiro do treino. O card abre sozinho, só com o corpo e a legenda, sem rolagem; o texto de ajuda fica no "?".
 */
function targetsCard(a) {
  const plan = plannedByMuscle(a); const carga = doneByMuscle(a); const inten = CA.intensidades(carga, plan);
  const colors = comRegioes(Object.fromEntries(Object.keys(MUSCLES).map((m) => [m, inten[m] > 0 ? heatColor(inten[m]) : null])), inten, a.entries.map((en) => ({ ex: en.ex, n: CA.cargaFeita(en.sets) })));
  const total = a.entries.reduce((n, en) => n + SR.plannedCount(en.sets), 0); const feitas = a.entries.reduce((n, en) => n + SR.workCount(en.sets), 0);
  const sub = total > 0 ? `${SR.fmtSets(feitas)} de ${SR.fmtSets(total)} séries feitas` : 'Nenhum exercício';
  const ajuda = qh('Músculos direcionados', 'Mapa atualizado em tempo real de acordo com as séries feitas. A cor de cada músculo pondera quantas séries você fez nele (alvo conta 1, auxiliar 0,5, sem aquecimento) e o RPE de cada uma: quanto mais perto de 10, mais vermelho; RPE 5 fica na cor do meio; uma série só, mesmo no RPE 10, não chega ao vermelho cheio. Muitas séries em RPE baixo também esquentam. Série sem RPE conta como RPE 8. A escala é o treino planejado inteiro. Para ver o treino planejado, toque no nome do treino.');
  const detail = targetsOpen ? `<div class="tgdetail">${bodyView(colors, { rotate: true })}
      <div class="tgleg">${gradbar()}<div class="row gradlbl"><small>Não treinado</small><small>Baixo</small><small>Alto</small>${ajuda}</div></div></div>` : '';
  return `<div class="targets"><button class="tghead" data-action="targets-toggle" aria-expanded="${targetsOpen}">
      <span class="tgtext"><b>Músculos direcionados</b><small class="muted">${esc(sub)}</small></span>
      <span class="chev">${ic('down', targetsOpen ? 'flip' : '')}</span></button>${total > 0 ? `<i class="wprog${feitas >= total ? ' full' : ''}" aria-hidden="true"><i style="width:${Math.min(100, Math.round((feitas / total) * 100))}%"></i></i>` : ''}${detail}</div>`;
}

/** Tela cheia: corpo inteiro com o mapa de calor dos músculos de um treino. arg = 'ativo' (em andamento) ou id da rotina. */
function mapa(arg) {
  let name; let sets; let itens;
  if (arg === 'ativo' && st.active) { name = st.active.name; sets = plannedByMuscle(st.active); itens = st.active.entries.map((en) => ({ ex: en.ex, n: SR.workCount(en.sets.filter((x) => !x.warm).map((x) => ({ done: true, side: x.side }))) })); }
  else {
    const r = st.routines.find((x) => x.id === arg);
    if (!r) return '<div class="empty">Treino não encontrado.</div><a class="btn block" href="#/treino">Voltar</a>';
    name = r.name; sets = E.muscleSets([{ entries: r.items.map((it) => ({ ex: it.ex, sets: Array.from({ length: it.sets }, () => ({ done: true })) })) }], BY_ID);
    itens = r.items.map((it) => ({ ex: it.ex, n: +it.sets || 0 }));
  }
  const max = Math.max(1, ...Object.values(sets));
  const colors = comRegioes(Object.fromEntries(Object.keys(MUSCLES).map((m) => [m, sets[m] > 0 ? heatColor(sets[m] / max) : null])), Object.fromEntries(Object.entries(sets).map(([m, v]) => [m, v / max])), itens);
  const rank = Object.entries(sets).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]);
  return `<header class="top"><button class="icon" data-action="back" data-fb="#/treino" aria-label="Voltar">${ic('left')}</button><h1 class="grow small-h">${esc(name)}</h1></header>
    <section class="card"><h3>Músculos trabalhados neste treino</h3>${bodyView(colors, { rotate: true })}
      ${gradbar()}<div class="row gradlbl"><small>Não treinado</small><small>Baixo</small><small>Alto</small></div>
      ${rank.map(([m, v]) => `<div class="wm"><div class="row"><span>${MUSCLES[m]}</span><b>${fmt(Math.round(v * 10) / 10)} séries</b></div><div class="bar2"><i style="width:${Math.round((v / max) * 100)}%"></i></div></div>`).join('') || '<div class="empty small">Nenhum exercício.</div>'}
      <p class="hint">Séries planejadas ponderadas (alvo 1, auxiliar 0,5), sem aquecimento. Quanto mais quente a cor, mais o músculo é trabalhado neste treino.</p></section>`;
}

function activeView() {
  const a = st.active;
  const ready = !a.wod && a.entries.length > 0 && a.entries.every((en) => en.sets.length > 0 && en.sets.every((x) => x.done)); // só a cor do botão Finalizar
  return `<div class="wstick"><div class="wbar">
      <div class="wl"><small>${a.paused ? 'Pausado' : 'Treinando'}</small>
        <div class="wtime"><button class="pausebtn" data-action="pause-wk" aria-label="${a.paused ? 'Retomar treino' : 'Pausar treino'}">${a.paused ? '▶' : '❚❚'}</button><span data-elapsed>${hms(E.elapsedSec(a))}</span></div></div>
      <button class="icon tbtn" data-action="reorder" aria-label="Reordenar exercícios" title="Reordenar exercícios">${ICON_LIST}</button>
      <button class="icon tbtn" data-action="timers" aria-label="Relógio, timer e cronômetro">${ICON_TIMER}</button>
      <button class="btn finish${ready ? ' ready' : ''}" data-action="finish">Finalizar</button></div>${a.wod ? '' : targetsCard(a)}</div>
    <div class="wsub"><div class="grow"><h1><a class="tlink" href="#/mapa/ativo">${esc(a.name)}</a></h1></div>${!a.wod && a.entries.length > 1 ? `<button class="btn small ghost" data-action="ent-all">${a.entries.every((en) => recolhidos.has(en)) ? 'Abrir tudo' : 'Recolher tudo'}</button>` : ''}</div>
    ${a.wod ? WOD.activeHtml(a) : a.entries.map(entryCard).join('')}
    ${a.wod ? '' : '<button class="btn block" data-action="add-ex">+ Adicionar exercício</button>'}
    <button class="btn block ghost danger" data-action="cancel">Descartar treino</button>`;
}

function reorderHtml() {
  const a = st.active;
  return `<h2>Reordenar exercícios</h2><p class="hint">Segure a alça ⠿ e arraste para a nova posição. As séries já feitas não mudam.</p>
    <div class="plist sortlist" data-kind="active">${a.entries.map((en, i) => { const ex = BY_ID[en.ex]; const done = en.sets.filter((x) => x.done).length;
    return `<div class="rorow sortrow" data-i="${i}">${ex ? thumb(ex) : ''}<span class="exinfo"><b>${esc(ex?.nome || en.ex)}</b><small class="muted">${done}/${en.sets.length} séries</small></span>
      <span class="grip" role="button" aria-label="Arrastar para reordenar">${GRIP}</span></div>`; }).join('')}</div>
    <button class="btn primary block" data-action="reorder-done">Pronto</button>`;
}

/* arrastar para reordenar (treino ativo e editor de rotinas): os outros itens abrem espaço com animação */
let rdrag = null;
const sortScroll = (d) => (d.modal ? d.list.scrollTop : window.scrollY);
function sortLayout(d) {
  const dy = d.cy - d.y0 + (sortScroll(d) - d.sy0);
  d.row.style.transform = `translateY(${dy}px) scale(1.02)`;
  const center = d.tops[d.from] + d.hs[d.from] / 2 + dy;
  let to = 0; d.rows.forEach((r, j) => { if (j !== d.from && d.tops[j] + d.hs[j] / 2 < center) to++; });
  d.to = to;
  d.rows.forEach((r, j) => {
    if (j === d.from) return;
    r.style.transform = d.from < to && j > d.from && j <= to ? `translateY(${-d.slot}px)` : to < d.from && j >= to && j < d.from ? `translateY(${d.slot}px)` : '';
    r.classList.toggle('moved', r.style.transform !== '');
  });
}
function sortLoop() {
  const d = rdrag; if (!d || d.ending) return;
  const top = d.modal ? d.list.getBoundingClientRect().top : 0; const bot = d.modal ? d.list.getBoundingClientRect().bottom : window.innerHeight;
  const dv = d.cy < top + 50 ? -9 : d.cy > bot - 50 ? 9 : 0;
  if (dv) { if (d.modal) d.list.scrollTop += dv; else window.scrollBy(0, dv); sortLayout(d); }
  requestAnimationFrame(sortLoop);
}
document.addEventListener('pointerdown', (e) => {
  const g = e.target.closest?.('.sortlist .grip'); if (!g) return;
  const row = g.closest('.sortrow'); const list = row.parentElement; const rows = [...list.children].filter((c) => c.classList.contains('sortrow'));
  const tops = rows.map((r) => r.offsetTop); const hs = rows.map((r) => r.offsetHeight);
  const gap = rows.length > 1 ? tops[1] - tops[0] - hs[0] : 0; const from = rows.indexOf(row);
  const slotOf = (k) => (k < rows.length - 1 ? tops[k + 1] - tops[k] : hs[k] + gap);
  rdrag = { row, rows, list, from, to: from, y0: e.clientY, cy: e.clientY, tops, hs, slot: slotOf(from), slotOf, kind: list.dataset.kind, modal: !!list.closest('dialog'), sy0: 0 };
  rdrag.sy0 = sortScroll(rdrag);
  row.classList.add('dragging'); rows.forEach((r) => { if (r !== row) r.classList.add('shift'); });
  g.setPointerCapture?.(e.pointerId); e.preventDefault(); navigator.vibrate?.(15);
  requestAnimationFrame(sortLoop);
});
document.addEventListener('pointermove', (e) => { if (rdrag) { rdrag.cy = e.clientY; sortLayout(rdrag); } });
['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, () => {
  const d = rdrag; if (!d || d.ending) return; d.ending = true;
  // o item solto desliza até o lugar final antes de a lista ser refeita
  const final = d.to > d.from ? d.tops[d.to] + d.slotOf(d.to) - d.slot : d.to < d.from ? d.tops[d.to] : d.tops[d.from];
  d.row.classList.remove('dragging'); d.row.classList.add('settle');
  d.row.style.transform = `translateY(${final - d.tops[d.from]}px)`;
  setTimeout(() => {
    rdrag = null;
    if (d.to === d.from) { d.rows.forEach((r) => { r.style.transform = ''; r.classList.remove('shift', 'moved', 'settle'); }); return; }
    navigator.vibrate?.(10);
    if (d.kind === 'active') { const l = st.active.entries; const [x] = l.splice(d.from, 1); l.splice(d.to, 0, x); S.save(); $('#dlgbody').innerHTML = reorderHtml(); }
    else if (d.kind === 'agenda') { st.agenda = AG.moveDay(st.agenda, d.from, d.to); S.save(); rerender(); }
    else { const l = rotinaDe(d.list.dataset.id).items; const [x] = l.splice(d.from, 1); l.splice(d.to, 0, x); S.save(); rerender(); }
  }, 200);
}));

/* ---------- relógio, timer e cronômetro ---------- */
const swMs = () => sw.acc + (sw.running ? performance.now() - sw.t0 : 0);
const fmtSw = (ms) => `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}.${Math.floor((ms % 1000) / 100)}`;

function timersHtml() {
  const tabs = [['rest', 'Descanso'], ['timer', 'Timer'], ['tabata', 'Tabata'], ['sw', 'Cronômetro']];
  let body = '';
  if (tmTab === 'rest') {
    body = `<p class="hint">Toque para iniciar um descanso agora. Ele aparece como um relógio flutuante que você pode arrastar.</p>
      <div class="chips tight">${[30, 45, 60, 90, 120, 180, 240].map((n) => `<button class="chip" data-action="tm-start" data-s="${n}">${n >= 60 ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : `${n}s`}</button>`).join('')}</div>
      <div class="field"><span>Descanso padrão (após cada série)</span><span class="row gap"><button class="icon small" data-action="tm-default" data-d="-15">−</button><b>${st.settings.rest}s</b><button class="icon small" data-action="tm-default" data-d="15">+</button></span></div>
      <label class="toggle"><input type="checkbox" id="autorest" ${st.settings.autoRest !== false ? 'checked' : ''}> Iniciar o descanso automaticamente ao concluir uma série</label>
      <button class="btn block ghost" data-action="rest-reset-pos">Reposicionar o relógio flutuante</button>`;
  } else if (tmTab === 'timer') {
    body = `<p class="hint">Contagem regressiva livre (usa o mesmo relógio flutuante, com som e vibração ao terminar).</p>
      <div class="row gap2"><label class="field grow">Minutos<input id="tmMin" class="num" inputmode="numeric" value="2"></label><label class="field grow">Segundos<input id="tmSec" class="num" inputmode="numeric" value="0"></label></div>
      <button class="btn primary block" data-action="tm-custom">Iniciar timer</button>`;
  } else if (tmTab === 'tabata') {
    const t = tabataCfg(); const total = t.rounds * t.work + (t.rounds - 1) * t.rs;
    const step = (k, label, unit) => `<div class="field"><span>${label}</span><span class="row gap"><button class="icon small" data-action="tb-adj" data-k="${k}" data-d="-1">−</button><b class="tbval">${t[k]}${unit}</b><button class="icon small" data-action="tb-adj" data-k="${k}" data-d="1">+</button></span></div>`;
    body = `<p class="hint">Intervalado: alterna trabalho e descanso por vários ciclos. O relógio flutuante mostra a fase, com bipes curtos nos 3 últimos segundos e a cada troca.</p>
      <div class="chips tight">${[[20, 10, 8, 'Clássico 20/10'], [30, 15, 10, '30/15'], [40, 20, 6, '40/20'], [45, 15, 8, '45/15']].map(([w, r, n, l]) => `<button class="chip" data-action="tb-preset" data-w="${w}" data-r="${r}" data-n="${n}">${l} ×${n}</button>`).join('')}</div>
      ${step('work', 'Trabalho', 's')}${step('rs', 'Descanso', 's')}${step('rounds', 'Ciclos', '')}
      <p class="hint">Duração total: <b>${mmss(total)}</b></p>
      <button class="btn primary block" data-action="tb-start">Iniciar tabata</button>`;
  } else {
    body = `<div id="swTime" class="swtime">${fmtSw(swMs())}</div>
      <div class="row gap2"><button class="btn primary grow" data-action="sw-toggle">${sw.running ? 'Pausar' : 'Iniciar'}</button>
        <button class="btn outline grow" data-action="sw-lap" ${sw.running ? '' : 'disabled'}>Volta</button><button class="btn ghost grow" data-action="sw-reset">Zerar</button></div>
      <div class="laps">${sw.laps.map((l, i) => `<div class="hrow"><span>Volta ${sw.laps.length - i}</span><span>${fmtSw(l.split)} · ${fmtSw(l.total)}</span></div>`).join('')}</div>`;
  }
  return `<h2>Tempo</h2><div class="seg">${tabs.map(([k, v]) => `<button class="${tmTab === k ? 'on' : ''}" data-action="tm-tab" data-k="${k}">${v}</button>`).join('')}</div>${body}
    <button class="btn block" data-action="close">Fechar</button>`;
}
const tabataCfg = () => ({ work: 20, rs: 10, rounds: 8, ...(ui.tabata || {}) });
const refreshTimers = () => { if ($('#dlg').open && $('#dlgbody .swtime, #dlgbody .seg')) $('#dlgbody').innerHTML = timersHtml(); };

/* ---------- telas: Rotinas ---------- */

const TEMPLATES = [
  { name: 'Push / Pull / Pernas', info: '3 dias', days: [['Push', ['peito', 'ombros', 'triceps']], ['Pull', ['costas', 'trapezio', 'biceps']], ['Pernas', ['quadriceps', 'posterior', 'gluteos', 'panturrilha']]] },
  { name: 'Superior / Inferior', info: '2 dias', days: [['Superior', ['peito', 'costas', 'ombros', 'biceps', 'triceps']], ['Inferior', ['quadriceps', 'posterior', 'gluteos', 'panturrilha', 'abdomen']]] },
  { name: 'ABC clássico', info: '3 dias', days: [['A: Peito e tríceps', ['peito', 'triceps']], ['B: Costas e bíceps', ['costas', 'biceps']], ['C: Pernas e ombros', ['quadriceps', 'posterior', 'gluteos', 'ombros']]] },
  { name: 'Corpo inteiro', info: '1 dia', days: [['Corpo inteiro', ['peito', 'costas', 'quadriceps', 'ombros', 'posterior', 'abdomen']]] },
];

/** Datas em que a rotina foi feita (mais recentes primeiro), como chips; até 8, o resto vira "+N". */
/** Linha curta do cartão fechado: quantas vezes e as últimas datas. */
function usedLine(r) {
  const ds = st.sessions.filter((x) => x.routineId === r.id).map((x) => x.date).sort((a, b) => b - a);
  if (!ds.length) return '<span class="rusedline muted">Ainda não feita</span>';
  const f = (d) => new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
  return `<span class="rusedline"><small class="muted">Feita ${ds.length}x:</small> ${ds.slice(0, 4).map((d) => `<span class="rud">${f(d)}</span>`).join('')}${ds.length > 4 ? `<span class="rud">+${ds.length - 4}</span>` : ''}</span>`;
}
function usedDates(r) {
  const ds = st.sessions.filter((x) => x.routineId === r.id).map((x) => x.date).sort((a, b) => b - a);
  if (!ds.length) return '<p class="hint rused">Ainda não foi feita.</p>';
  const yr = (d) => new Date(d).getFullYear() !== new Date().getFullYear();
  return `<div class="rused"><small class="muted">Feita ${ds.length}x · datas</small><div class="dchips">${ds.slice(0, 8).map((d) => `<span>${new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', ...(yr(d) ? { year: '2-digit' } : {}) }).replace('.', '')}</span>`).join('')}${ds.length > 8 ? `<span>+${ds.length - 8}</span>` : ''}</div></div>`;
}

function routineCard(r, open) {
  const meta = routineMeta(r); const days = routineDays(r.id);
  const items = r.items.filter((i) => BY_ID[i.ex]);
  const body = open ? `<div class="rcb">${items.map((it) => { const ex = BY_ID[it.ex]; const s = suggestFor(it.ex, it.min, it.max);
    return `<a class="plan-row" href="#/ex/${encodeURIComponent(ex.id)}">${thumb(ex)}<span class="exinfo"><b>${esc(ex.nome)}</b><small class="muted">${r.wod ? WOD.itemText(r.wod, it, ex, !!(r.classico || r.sorteado)) : `${it.sets} × ${goalTxt(ex, it.min, it.max)}`}${it.plan ? planText(it.plan) : s.w != null ? ` · alvo ${fmt(s.w)} kg` : ''}</small></span></a>`; }).join('') || '<div class="empty small">Sem exercícios ainda.</div>'}
    ${r.wod && WOD.boardMini(r, st.sessions) ? `<p class="hint wodmini">${esc(WOD.boardMini(r, st.sessions))}</p>` : ''}
    ${usedDates(r)}
    <div class="acts"><button class="btn acc grow" data-action="start-routine" data-id="${r.id}">${ic('play')}Iniciar</button><a class="btn" href="#/rotina/${r.id}">${ic('edit')}Editar</a><button class="btn" data-action="share-routine" data-id="${r.id}" aria-label="Compartilhar rotina">${ic('share')}</button><button class="btn danger" data-action="r-delete" data-id="${r.id}" aria-label="Excluir rotina">Excluir</button></div>
    <div class="acts racts"><button class="btn small${r.fav ? ' on' : ''}" data-action="r-fav" data-id="${r.id}" aria-pressed="${!!r.fav}">${r.fav ? '★ Favorita' : '☆ Favoritar'}</button><button class="btn small" data-action="r-dup" data-id="${r.id}">Duplicar</button><button class="btn small" data-action="r-pasta" data-id="${r.id}">${r.pasta ? `Pasta: ${esc(r.pasta)}` : 'Pôr em pasta'}</button>${idsSubida().has(r.id) ? '' : `<button class="btn small" data-action="r-arq" data-id="${r.id}">${r.arq ? 'Desarquivar' : 'Arquivar'}</button>`}</div></div>` : '';
  return `<section class="card rc ${open ? 'open' : ''}" data-rid="${r.id}" data-map="${r.id}"${rkAttr(r)}><span class="swdel" aria-hidden="true">${ic('x')}Excluir</span><div class="rcin"><button class="rch" data-action="r-toggle" data-id="${r.id}" aria-expanded="${open}">
      ${itemsThumb(items, 'rt')}<span class="rci"><b class="rname">${r.fav ? '<i class="rfav" aria-label="Favorita">★</i>' : ''}${esc(r.name)}</b>
      ${days.length || r.pasta ? `<span class="dchips">${days.map((d) => `<span>${d}</span>`).join('')}${r.pasta ? `<span class="rpasta">${esc(r.pasta)}</span>` : ''}</span>` : ''}${statsHtml(meta)}${topMuscles(meta.w).length ? `<span class="mchips">${topMuscles(meta.w).map((m) => `<span class="mchip">${MUSCLES[m]}</span>`).join('')}</span>` : ''}${usedLine(r)}</span>
      <span class="chev">${ic('down')}</span></button>${body}</div></section>`;
}

/** Aba da tela Rotinas ('week' = agenda, 'mine' = cartões), lembrada entre aberturas. */
const rtab = () => (ui.rtab === 'mine' ? 'mine' : 'week');
/** Cabeçalho da tela Rotina: abas Semana, Minhas rotinas e Exercícios (o catálogo, na rota #/biblioteca). */
function rotinasHead(tab = rtab()) {
  const b = (k, t) => `<button class="${tab === k ? 'on' : ''}" data-action="rtab" data-k="${k}">${t}</button>`;
  return `<div class="rhead"><header class="top"><h1>Rotina</h1>${tab === 'ex' ? `<small class="muted">${EXERCISES.length} no catálogo</small>` : `<button class="btn acc small" data-action="create-open">${ic('plus')}Criar</button>`}</header>
    <div class="seg">${b('week', 'Semana')}${b('mine', 'Minhas rotinas')}${b('ex', 'Exercícios')}</div></div>`;
}

/** Aviso único: nomes com o dia ("- segunda") agora são cuidados pela agenda. Limpar só com toque do usuário. */
function namesBanner() {
  const sug = AG.nameSuggestions(st.routines);
  if (!sug.length || ui.namesSeen) return '';
  return `<section class="card banner"><div class="row"><b class="grow">${ic('edit')} ${sug.length} rotina${sug.length > 1 ? 's têm' : ' tem'} o dia no nome</b>${qh('Dia no nome', `A agenda da semana já guarda o dia de cada rotina, então o dia no nome sobra. Ex.: "${sug[0].from}" vira "${sug[0].to}".`)}</div>
    <div class="row gap2"><button class="btn acc small grow" data-action="names-clean">Limpar nomes</button><button class="btn small grow" data-action="names-keep">Manter</button></div></section>`;
}

function semana() {
  const plan = weekPlan();
  const n = st.agenda.days.filter(Boolean).length; const nd = plan.slots.filter((x) => x.rest).length; const nv = 7 - n - nd; // 25/11/2026: descanso programado e dia vazio são coisas diferentes
  return `<div class="wfit fitpage"><div class="wsum"><span><b class="num-d">${n}</b> treino${n === 1 ? '' : 's'}</span><span><b class="num-d">${nd}</b> descanso${nd === 1 ? '' : 's'}</span>${nv ? `<span class="wvz"><b class="num-d">${nv}</b> sem plano</span>` : ''}${nv && n ? `<button class="wrestall" data-action="rest-all" aria-label="Marcar ${nv === 1 ? 'o dia sem plano' : `os ${nv} dias sem plano`} como descanso">${ic('moon')}Marcar descanso</button>` : `<span class="muted">${nv ? '' : 'Segure '}${ic('grip')}${nv ? ' arrasta' : ' para arrastar'}</span>`}</div>
    <div class="days sortlist" data-kind="agenda">${plan.slots.map((sl) => { const r = sl.id && st.routines.find((x) => x.id === sl.id); const today = sl.day === plan.today; const m = r && routineMeta(r);
    return `<div class="day sortrow ${today ? 'today' : ''} ${r ? '' : sl.rest ? 'rest' : 'rest vazio'}"${rkAttr(r)}><button class="dmain" data-action="day-pick" data-d="${sl.day}" aria-label="Escolher a rotina de ${AG.DAY_NAMES[sl.day]}">
      <span class="dl"><b>${AG.DAY_SHORT[sl.day]}</b>${today ? '<small>hoje</small>' : ''}</span>
      ${r ? `${itemsThumb(r.items, 'dt')}<span class="di"><b>${esc(r.name)}</b>${sl.como ? `<small class="dcomo">Feito como ${esc(sl.como)}</small>` : `<small>${m.n} exercício${m.n === 1 ? '' : 's'} · ${m.sets} série${m.sets === 1 ? '' : 's'}${m.min ? ` · ~${m.min} min` : ''}</small>`}</span>${sl.done ? `<span class="ok" title="Feito nesta semana">${ic('check')}</span>` : ''}`
      : sl.rest ? `<span class="bthumb dt restic">${ic('moon')}</span><span class="di"><b>Descanso</b><small>programado</small></span>`
      : `<span class="bthumb dt restic">${ic('plus')}</span><span class="di"><b>Sem plano</b><small>toque para pôr treino ou descanso</small></span>`}</button>
      <span class="grip" role="button" aria-label="Arrastar para reordenar">${ic('grip')}</span></div>`; }).join('')}</div>
    <a class="explore" href="#/rotinas/explorar">${ic('compass')}<span><b>Explorar modelos</b><small>Push/Pull/Pernas, ABC, Superior/Inferior e mais</small></span>${ic('right')}</a></div>`;
}

function explorar() {
  return `<header class="top"><button class="icon" data-action="back" data-fb="#/rotinas" aria-label="Voltar">${ic('left')}</button><h1 class="grow">Modelos</h1></header>
    <p class="hint" style="margin:0 0 12px">Os exercícios são escolhidos por regras (composto + isolado por músculo), respeitando seu equipamento. Edite depois.</p>
    ${TEMPLATES.map((t, i) => { const w = {}; for (const [, ms] of t.days) for (const m of ms) w[m] = (w[m] || 0) + 1;
    const colors = Object.fromEntries(Object.keys(w).map((m) => [m, SK.hot]));
    return `<section class="card tpl">${skThumb(BT.pickView(w), colors, { cls: 'rt' })}<div class="grow"><h2>${t.name}</h2><small class="muted">${t.info} · ${t.days.map((d) => d[0]).join(' / ')}</small>
      <button class="btn outline small" data-action="tpl-add" data-i="${i}">${ic('plus')}Adicionar</button></div></section>`; }).join('')}`;
}

function rotinas(arg = '') {
  if (arg === 'explorar') return explorar();
  const body = rtab() === 'week' ? semana() : `${rotinasTools()}<div id="rlist">${rotinasLista()}</div>`;
  const imp = rtab() === 'week' ? '' : `<label class="btn block ghost impbtn">${ic('file')}Importar arquivo do Ascent Fitness<input type="file" id="impShare" hidden></label>`;
  const sug = rtab() !== 'week' && st.routines.some((r) => r.src === 'musclewiki')
    ? `<div class="card"><div class="row"><b class="grow">${ic('sparkle')} Rotinas sugeridas</b>${qh('Rotinas sugeridas', 'Vieram prontas com o app (semana de treinos e modelos). Se não vai usar, remova; dá para desfazer.')}</div><button class="btn block outline danger" data-action="sug-remove">Remover as rotinas sugeridas</button></div>` : '';
  return `${rotinasHead()}${namesBanner()}${body}${sug}${imp}`;
}

/* Minhas rotinas organizada (respostas do André, 24/11/2026: "4. b e c"): busca, ordem, favoritas na frente, arquivo e pastas.
   Campos novos e opcionais em cada rotina: `fav` (true), `arq` (true) e `pasta` (nome). As pastas existem enquanto houver rotina nelas. */
let rq = ''; // a busca (só na memória)
const RSORT = { ordem: 'Como estão', rec: 'Usadas há pouco', uso: 'Mais usadas', nome: 'Nome' };
const rsortNow = () => (RSORT[ui.rsort] ? ui.rsort : 'ordem');
const pastasDe = () => [...new Set(st.routines.filter((r) => !r.arq && r.pasta).map((r) => r.pasta))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
/** O filtro em uso; se o que ele mostrava acabou (a última favorita, a última arquivada, a pasta), volta para Todas. */
const rfilVal = (f = '') => ((f === 'fav' && st.routines.some((r) => r.fav && !r.arq)) || (f === 'arq' && st.routines.some((r) => r.arq)) || (f.startsWith('p:') && pastasDe().includes(f.slice(2))) ? f : '');
const rfilNow = () => rfilVal(ui.rfil || '');
const ativas = () => st.routines.filter((r) => !r.arq);
/** `pick`: a mesma busca e os mesmos filtros dentro da folha que escolhe a rotina de um dia (27/11/2026): sem Arquivadas e sem o botão de ordem. */
function rotinasTools(pick = false) {
  const at = ativas(); const arq = pick ? 0 : st.routines.length - at.length; const fav = at.filter((r) => r.fav).length; const pastas = pastasDe(); const fil = pick ? dpFilNow() : rfilNow();
  if (st.routines.length < 4 && !arq && !fav && !pastas.length) return ''; // com poucas rotinas não há o que procurar
  const chip = (k, t, n) => `<button class="chip${fil === k ? ' on' : ''}" data-action="${pick ? 'dp-fil' : 'rfil'}" data-k="${esc(k)}" aria-pressed="${fil === k}">${t}<small>${n}</small></button>`;
  return `<div class="rtools${pick ? ' dptools' : ''}"><input class="search" id="${pick ? 'dpq' : 'rq'}" placeholder="Buscar rotina, músculo ou exercício" value="${esc(pick ? dpq : rq)}" aria-label="Buscar rotina" autocomplete="off">
    <div class="chips rfil" role="group" aria-label="Filtro das rotinas">${chip('', 'Todas', at.length)}${fav ? chip('fav', '★ Favoritas', fav) : ''}${pastas.map((p) => chip(`p:${p}`, esc(p), at.filter((r) => r.pasta === p).length)).join('')}${arq ? chip('arq', 'Arquivadas', arq) : ''}</div>
    ${pick ? '' : `<button class="linkbtn rsortb" data-action="rsort-open">Ordem: ${RSORT[rsortNow()]}${ic('down')}</button>`}</div>`;
}
/** O texto em que a busca procura: nome, pasta, exercícios e músculos principais da rotina. */
const rtexto = (r) => norm(`${r.name} ${r.pasta || ''} ${r.items.map((i) => BY_ID[i.ex]?.nome || '').join(' ')} ${topMuscles(routineMeta(r).w, 6).map((m) => MUSCLES[m]).join(' ')}`);
/** As rotinas que passam pelo filtro (Todas, Favoritas, pasta ou Arquivadas) e pela busca. */
const rfiltra = (fil, q) => {
  const list = st.routines.filter((r) => (fil === 'arq' ? r.arq : !r.arq) && (fil !== 'fav' || r.fav) && (!fil.startsWith('p:') || r.pasta === fil.slice(2)));
  return q.length ? list.filter((r) => { const t = rtexto(r); return q.every((w) => t.includes(w)); }) : list;
};
/** A ordem escolhida (Como estão, Usadas há pouco, Mais usadas, Nome), com as favoritas na frente (a menos que o filtro já seja Favoritas). */
function rarruma(l, sort, fil) {
  const usos = new Map(); const ult = new Map();
  for (const x of st.sessions) if (x.routineId) { usos.set(x.routineId, (usos.get(x.routineId) || 0) + 1); ult.set(x.routineId, Math.max(ult.get(x.routineId) || 0, x.date)); }
  const ord = { rec: (a, b) => (ult.get(b.id) || 0) - (ult.get(a.id) || 0), uso: (a, b) => (usos.get(b.id) || 0) - (usos.get(a.id) || 0), nome: (a, b) => a.name.localeCompare(b.name, 'pt-BR') }[sort];
  const x = ord ? [...l].sort(ord) : [...l]; return fil === 'fav' ? x : [...x.filter((r) => r.fav), ...x.filter((r) => !r.fav)];
}
function rotinasLista() {
  const fil = rfilNow(); const q = norm(rq).split(/\s+/).filter(Boolean); const sort = rsortNow(); const sub = idsSubida();
  const list = rfiltra(fil, q);
  if (!list.length) return `<div class="empty">${q.length || fil ? 'Nenhuma rotina com essa busca ou filtro.' : 'Nenhuma rotina. Toque em Criar.'}</div>`;
  const arruma = (l) => rarruma(l, sort, fil);
  const livre = !q.length && !fil; // sem busca e sem filtro, o bloco da subida abre a lista
  const daSub = livre ? list.filter((r) => sub.has(r.id)) : []; const outras = arruma(livre ? list.filter((r) => !sub.has(r.id)) : list);
  const card = (r) => routineCard(r, ui.rOpen === r.id); const sp = daSub.length ? subidaNow() : null;
  const grupo = daSub.length ? `<section class="rgrp sub" aria-label="Rotina sugerida: sua subida"><div class="rgh"><span class="grow"><small class="kicker">Rotina sugerida</small><b>Sua subida</b></span>${sp ? `<small class="muted">${subidaOnde(sp)}</small>` : ''}<a class="btn small outline" href="#/subida">Ver${ic('right')}</a></div>${daSub.map(card).join('')}</section>${outras.length ? `<h3 class="sechead rgo">Outras rotinas <small class="num-d">${outras.length}</small></h3>` : ''}` : '';
  return `${grupo}${outras.map(card).join('')}`;
}

/** Escolha da rotina de um dia da agenda. A busca e os filtros são os de Minhas rotinas (27/11/2026, pedido do André); começam limpos a cada abertura. */
let dpq = ''; let dpfil = ''; let dpd = 0; // a busca, o filtro e o dia da folha aberta (só na memória)
const dpFilNow = () => { const f = rfilVal(dpfil); return f === 'arq' ? '' : f; };
/** As rotinas da folha: passam pela busca e pelo filtro, na ordem escolhida em Minhas rotinas; a do dia fica marcada. */
function dayPickLista(d) {
  const cur = st.agenda.days[d]; const fil = dpFilNow(); const q = norm(dpq).split(/\s+/).filter(Boolean);
  const list = rarruma(rfiltra(fil, q), rsortNow(), fil);
  if (!list.length) return `<div class="empty">Nenhuma rotina com essa busca ou filtro.</div>`;
  return list.map((r) => { const m = routineMeta(r); const other = routineDays(r.id);
    return `<button class="prow-pick ${cur === r.id ? 'on' : ''}"${rkAttr(r)} data-action="day-set" data-d="${d}" data-id="${r.id}">${itemsThumb(r.items, 'pt')}<span class="exinfo"><b>${r.fav ? '★ ' : ''}${esc(r.name)}</b><small class="muted">${m.n} exercícios · ${m.sets} séries${other.length ? ` · ${other.join(', ')}` : ''}</small></span>${cur === r.id ? ic('check') : ''}</button>`; }).join('');
}
function dayPickerHtml(d, reset = true) {
  if (reset) { dpq = ''; dpfil = ''; } dpd = d;
  const e = AG.dayState(st.agenda, d);
  return `<div class="row"><h2 class="grow">${cap(AG.DAY_NAMES[d])}</h2>${qh('Treino, descanso ou sem plano', 'Cada dia da semana tem um treino, um descanso programado ou fica sem plano. Descanso programado é escolha sua: o app não cobra treino nesse dia. Na tela da semana, Marcar descanso resolve de uma vez todos os dias sem plano. Dia sem plano ainda está por decidir: os lembretes do Android avisam na véspera para você montar o treino, e cobram se o dia passar sem treino.')}</div>
    <div class="plist"><button class="prow-pick ${e === 'descanso' ? 'on' : ''}" data-action="day-set" data-d="${d}" data-id="${AG.REST}"><span class="bthumb pt restic">${ic('moon')}</span><span class="exinfo"><b>Descanso</b><small class="muted">programado: sem treino neste dia</small></span>${e === 'descanso' ? ic('check') : ''}</button>
    <button class="prow-pick ${e === 'vazio' ? 'on' : ''}" data-action="day-set" data-d="${d}" data-id=""><span class="bthumb pt restic">${ic('plus')}</span><span class="exinfo"><b>Sem plano</b><small class="muted">nem treino nem descanso, por decidir</small></span>${e === 'vazio' ? ic('check') : ''}</button></div>
    ${rotinasTools(true)}<div class="plist" id="dplist">${dayPickLista(d)}</div>`;
}

/*
 * Treino livre em montagem (25/11/2026, pedido do André: "Ao clicar em treino livre, não pode começar o treino direto, tem que ir
 * pra edição do treino, adicionando exercícios. Depois de criar o treino, clicar em iniciar agora."). Fica em st.livre (opcional:
 * { id: 'livre', name, items }, os itens no formato da rotina) até a pessoa iniciar ou descartar, então dá para montar na véspera.
 * Usa o editor de rotina; não entra na lista de rotinas nem na agenda.
 */
const LIVRE = 'livre';
const livreOk = () => { const l = st.livre; return l && typeof l === 'object' && Array.isArray(l.items) ? l : null; };
/** A rotina de um id do editor: uma das rotinas, ou o treino livre em montagem. */
const rotinaDe = (id) => (id === LIVRE ? livreOk() : st.routines.find((x) => x.id === id));
/** Exercícios do treino livre montado (0 = nada montado). */
const livreN = () => (livreOk()?.items || []).filter((i) => BY_ID[i.ex]).length;
// curto: na tela Treino, ao lado do botão Wod do dia (04/12/2026), o vazio diz só "Treino livre"; o montado continua dizendo o que está
// montado, num <span class="tftxt"> de até duas linhas (styles.css)
const livreBtn = (cls = '', curto = false) => { const n = livreN();
  const txt = n ? `${livreOk().ed ? `${esc(livreOk().name)} editado` : 'Treino livre montado'} · ${n} exercício${n === 1 ? '' : 's'}` : '';
  return `<button class="btn block ghost${cls}${n ? ' tmont' : ''}" data-action="start-empty">${n ? (curto ? `<span class="tftxt">${txt}</span>` : txt) : curto ? 'Treino livre' : 'Treino livre (sem rotina)'}</button>`; };

/*
 * Editar antes de iniciar (01/12/2026, pedido do André: "Na página de treino, tem um botão Iniciar treino, ou repetir treino, tem
 * que ter um botão de 'Editar antes de iniciar'"). O Editar, ao lado do Iniciar/Repetir treino, copia os exercícios que o treino
 * teria (os da rotina, com as séries da fase da subida; ou os do treino feito, se a rotina não existe mais) para a montagem do
 * treino livre (st.livre, com ed: 1 e routineId), e usa o mesmo editor e o mesmo Iniciar agora. A rotina não muda; o treino
 * continua sendo o da rotina (conta na agenda, e no fim o app pergunta se leva a mudança de exercícios para a rotina, como já
 * fazia). Wod e Cardio têm editor próprio e ficam sem o botão.
 */
const podeEditar = (rid) => !(rid && st.routines.find((x) => x.id === rid)?.wod);
function editBtn(rid, sessId = '') {
  if (!podeEditar(rid)) return '';
  const l = livreOk(); const on = !!(l?.ed && (st.routines.some((x) => x.id === rid) ? l.routineId === rid : l.sess === sessId));
  return `<button class="editbar${on ? ' on' : ''}" data-action="edit-start" data-id="${esc(rid || '')}" data-sess="${esc(sessId)}" aria-label="Editar antes de iniciar">${ic('edit')}<span>Editar</span></button>`;
}

/*
 * Rotina com o nome apagado (30/11/2026, pedido do André: "deixei ela sem nome, ao sair da edição tem que ser perguntado se eu tenho
 * certeza que quero sair, pois a rotina será descartada"). O dado guarda "Rotina" para nunca ficar sem nome; semNome só faz o campo
 * continuar vazio quando a tela é redesenhada. Sair (seta, menu de baixo, link, Voltar do celular) pergunta; descartar tem Desfazer.
 * Treino livre não entra: ele tem o próprio Descartar e o nome volta a ser "Treino livre".
 */
let semNome = null; // id da rotina cujo nome a pessoa apagou
let saidaPend = null; // para onde ia quando a pergunta apareceu
/** Na tela de edição de uma rotina com o campo do nome vazio: pergunta e devolve true (a saída fica esperando a resposta). */
function rotinaSemNome(sair) {
  const m = /^#\/rotina\/([^/]+)$/.exec(location.hash); if (!m) return false;
  const id = decodeURIComponent(m[1]); if (id === LIVRE) return false;
  const r = st.routines.find((x) => x.id === id); const inp = view.querySelector('[data-f=rname]');
  if (!r || !inp || inp.dataset.id !== id || inp.value.trim()) return false;
  semNome = id; saidaPend = sair;
  const days = (st.agenda?.days || []).filter((x) => x === id).length; const n = r.items.length;
  openModal(`<h2>Sair sem dar nome?</h2>
    <p class="hint">Esta rotina está sem nome. Se você sair agora, ela será descartada${n ? ` (${n} exercício${n === 1 ? '' : 's'})` : ''}${days ? ` e sai de ${days} dia${days > 1 ? 's' : ''} da agenda` : ''}. O histórico de treinos é mantido e você poderá desfazer por alguns segundos.</p>
    <div class="row gap2"><button class="btn outline grow" data-action="rsn-ficar">Voltar e dar nome</button><button class="btn primary grow danger" data-action="rsn-sair" data-id="${esc(id)}">Sair e descartar</button></div>`);
  return true;
}

/*
 * Sair da edição de uma rotina com mudanças (01/12/2026, pedido do André: "ao editar uma rotina, antes de sair, o app deve perguntar se
 * eu quero salvar as modificações na rotina aberta ou salvar uma nova rotina com as modificações"). A edição grava na hora, então a
 * tela guarda uma cópia da rotina de quando abriu (edSnap) e, ao sair com algo diferente, pergunta: manter na rotina, ou deixar a
 * original como estava e criar uma rotina nova com as mudanças. Ver o exercício (#/ex) e voltar não é sair. Treino livre não entra.
 */
let edSnap = null; // { id, json, r }: a rotina como estava ao abrir a edição
function rotinaMudou(sair) {
  const m = /^#\/rotina\/([^/]+)$/.exec(location.hash); if (!m) return false;
  const id = decodeURIComponent(m[1]); if (id === LIVRE || edSnap?.id !== id) return false;
  const r = st.routines.find((x) => x.id === id); if (!r || edSnap.vazia || JSON.stringify(r) === edSnap.json) return false; // rotina que abriu vazia (acabou de ser criada) não tem o que preservar
  saidaPend = sair;
  openModal(`<h2>Salvar as mudanças?</h2><p class="hint"><b>${esc(r.name)}</b></p>
    <div class="rmud"><button class="btn primary block" data-action="rmud-aqui">Salvar nesta rotina</button><button class="btn outline block" data-action="rmud-nova">Salvar como nova rotina</button><button class="btn ghost block" data-action="rmud-ficar">Continuar editando</button></div>`);
  return true;
}
/** As duas perguntas de saída da edição: rotina sem nome, depois rotina com mudanças. */
const rotinaSaida = (sair) => rotinaSemNome(sair) || rotinaMudou(sair);

function rotina(id) {
  const r = rotinaDe(id); const livre = id === LIVRE;
  if (r && !livre && edSnap?.id !== id) edSnap = { id, json: JSON.stringify(r), r: structuredClone(r), vazia: !r.items?.length };
  if (!r) return `<div class="empty">${livre ? 'Nenhum treino livre em montagem.' : 'Rotina não encontrada.'}</div>`;
  if (r.wod) return WOD.editor(r);
  const ed = livre && !!r.ed; // Editar antes de iniciar: a cópia de um treino, não um treino livre
  return `<header class="top"><button class="icon" data-action="back" data-fb="${livre ? '#/treino' : '#/rotinas'}" aria-label="Voltar">${ic('left')}</button><h1 class="grow">${ed ? 'Editar antes de iniciar' : livre ? 'Treino livre' : 'Editar rotina'}</h1>${ed ? qh('Editar antes de iniciar', 'Mude este treino antes de começar: tire, troque, mude de ordem ou adicione exercícios e acerte as séries, depois toque em Iniciar agora. A mudança vale só para este treino; a rotina continua como está. No fim do treino, se os exercícios mudaram, o app pergunta se você quer atualizar a rotina.') : livre ? qh('Treino livre', 'Monte o treino antes de começar: adicione os exercícios, acerte as séries e toque em Iniciar agora. O que você montar fica guardado até iniciar ou descartar, então dá para deixar pronto na véspera. Treino livre não entra na lista de rotinas nem na agenda.') : ''}</header>
    <input class="search" data-f="rname" data-id="${r.id}" value="${esc(r.name)}" aria-label="${livre ? 'Nome do treino' : 'Nome da rotina'}">
    ${r.items.length ? '<p class="hint">Segure a alça ⠿ e arraste para reordenar.</p>' : livre ? '<div class="empty">Nenhum exercício ainda. Adicione o primeiro.</div>' : '<p class="hint">Segure a alça ⠿ e arraste para reordenar.</p>'}
    <div class="sortlist" data-kind="routine" data-id="${r.id}">${r.items.map((it, i) => { const ex = BY_ID[it.ex]; return `<section class="card sortrow"><div class="row">${ex ? `<a class="exlink grow" href="#/ex/${encodeURIComponent(ex.id)}">${thumb(ex)}<b>${esc(ex.nome)}</b></a>` : `<b class="grow">${esc(it.ex)}</b>`}
      <div class="row gap"><span class="grip" role="button" aria-label="Arrastar para reordenar">${GRIP}</span>
      ${ex ? `<button class="icon" data-action="r-troca" data-id="${r.id}" data-i="${i}" aria-label="Trocar ${esc(ex.nome)}">${ic('swap')}</button>` : ''}<button class="icon" data-action="r-del" data-id="${r.id}" data-i="${i}" aria-label="Remover">${ic('x')}</button></div></div>
      <div class="rgrid">
        <label>Séries<input class="num" inputmode="numeric" data-f="rsets" data-id="${r.id}" data-i="${i}" value="${it.sets}"></label>
        <label>${ex?.time ? 'Seg mín' : 'Reps mín'}<input class="num" inputmode="numeric" data-f="rmin" data-id="${r.id}" data-i="${i}" value="${it.min}"></label>
        <label>${ex?.time ? 'Seg máx' : 'Reps máx'}<input class="num" inputmode="numeric" data-f="rmax" data-id="${r.id}" data-i="${i}" value="${it.max}"></label></div>${objEditor(r, it, i, ex)}</section>`; }).join('')}</div>
    ${avisoRotina(r)}<button class="btn block${livre && !r.items.length ? ' primary' : ''}" data-action="r-add" data-id="${r.id}">+ Adicionar exercício</button>
    ${livre ? `<button class="btn block ghost danger" data-action="livre-discard">${ed ? 'Descartar mudanças' : 'Descartar treino livre'}</button><div class="lvpad"></div>
    <button class="startbar" data-action="livre-start" ${r.items.some((i) => BY_ID[i.ex]) ? '' : 'disabled'}>${ic('play')}Iniciar agora</button>`
    : `<button class="btn block ghost danger" data-action="r-delete" data-id="${r.id}">Excluir rotina</button>`}`;
}

/** Etapa 5 das regiões musculares (05/12/2026): aviso quando um músculo da rotina tem todo o foco numa parte só ("Peito: 8 séries,
 * todas com foco no peito superior; nenhuma no peito médio nem no peito inferior"), com um botão por parte que falta, que abre o
 * Adicionar exercício já buscando por ela. Só aviso: a rotina não muda sozinha. */
function avisoRotina(r) {
  const av = RG.avisoPartes(r.items.map((it) => ({ ex: it.ex, n: +it.sets || 0 })), BY_ID);
  if (!av.length) return '';
  return `<section class="card rparte" role="note"><h3>Partes do músculo</h3>${av.map((a) => `<p class="hint">${esc(RG.textoAviso(a, MUSCLES))}</p>
    <div class="row gap2">${a.faltam.map((id) => `<button class="btn small outline" data-action="r-add" data-id="${r.id}" data-q="${esc(RG.REGIONS[id].nome)}">+ ${esc(RG.REGIONS[id].nome)}</button>`).join('')}</div>`).join('')}</section>`;
}

/** Exercício de tempo na rotina: objetivo (aguentar, distância, velocidade) e meta de km (pedido de 14/11/2026). */
function objEditor(r, it, i, ex) {
  if (!ex?.time) return '';
  const cur = G.objOf(it, ex); const opts = Object.entries(G.OBJETIVOS).filter(([k]) => k === 'aguentar' || ex.km);
  return `<div class="rgrid objrow"><label>Objetivo${SEL.lista({ attrs: `data-f="robj" data-id="${r.id}" data-i="${i}"`, options: opts, value: cur, title: 'Objetivo do exercício' })}</label>
    ${ex.km ? `<label>Meta (km)<input class="num" inputmode="decimal" data-f="rkm" data-id="${r.id}" data-i="${i}" value="${it.km ? fmt(it.km) : ''}" placeholder="opcional"></label>` : ''}</div>
    <p class="hint">Os segundos (Seg mín) são a meta de tempo. Passar da meta (ou da última vez, o que for mais difícil) vale +5, +10 ou +15 XP. ${cur === 'velocidade' ? 'Mais rápido: precisa de meta de tempo e de km, ou de uma vez anterior com distância parecida.' : ''}</p>`;
}

/* ---------- telas: Exercícios ---------- */

function biblioteca() {
  const cats = `<button class="catbtn${lib.cat ? ' on' : ''}" id="cat" data-action="cat-open" aria-haspopup="dialog" aria-label="Categoria: ${CATEGORIES[lib.cat] || 'todas'}">${ic('list')}<span>${CATEGORIES[lib.cat] || 'Todas as categorias'}</span>${ic('down')}</button>`;
  return `${rotinasHead('ex')}
    <div class="sbox"><input id="q" class="search" type="search" placeholder="Nome, músculo, cardio, halter…" value="${esc(lib.q)}" autocomplete="off" aria-label="Buscar exercício"></div>
    <div class="chips">${[['', 'Todos'], ...Object.entries(MUSCLES)].map(([k, v]) =>
    `<button class="chip ${k === '' ? (!lib.muscle && !lib.not.length ? 'on' : '') : lib.muscle === k ? 'on' : lib.not.includes(k) ? 'exc' : ''}" data-action="chip" data-m="${k}" aria-pressed="${k !== '' && lib.not.includes(k) ? 'mixed' : (k === '' ? !lib.muscle && !lib.not.length : lib.muscle === k)}"${k && lib.not.includes(k) ? ` aria-label="${v} (excluído; toque para desligar)"` : ''}>${v}</button>`).join('')}</div>${regChips()}
    <div class="row gap2">${cats}
      <button class="chip ${lib.fav ? 'on' : ''}" data-action="favfilter">★ Favoritos</button>
      <button class="chip ${lib.notas ? 'on' : ''}" data-action="notesfilter" aria-pressed="${lib.notas}">${ic('note')} Com notas</button></div>
    <label class="toggle"><input type="checkbox" id="mine" ${lib.mine ? 'checked' : ''}> Só meu equipamento</label>
    <details class="card" id="libbody" data-heat="${heatKeys()}" ${lib.bodyOpen ? 'open' : ''}><summary>Filtrar pelo corpo</summary>${bodyView(libColors(), { selected: lib.muscle, rotate: true, over: libPills() })}
      ${gradbar()}<div class="row gradlbl"><small>Não treinado</small><small>Pouco</small><small>Muito</small></div>
      <p class="hint">Mapa de calor das suas séries no período: Semana = esta semana (desde segunda), Mês = este mês (desde o dia 1), Tudo = todo o histórico. Toque num músculo para ver os exercícios dele${lib.muscle ? ' (o escolhido fica na cor de destaque)' : ''}.</p></details>
    <div id="list">${exList(lib, 'open-ex', lib.limit)}</div>`;
}

/** Segunda fileira da aba Exercícios (05/12/2026): as partes do músculo escolhido (Superior, Médio, Inferior); toque liga, outro toque desliga. */
function regChips() {
  const ids = RG.REGIONS_OF[lib.muscle]; if (!ids) return '';
  return `<div class="chips rchips" role="group" aria-label="Parte do músculo: ${MUSCLES[lib.muscle]}">${ids.map((id) => `<button class="chip${lib.reg === id ? ' on' : ''}" data-action="rchip" data-r="${id}" aria-pressed="${lib.reg === id}" aria-label="${RG.REGIONS[id].nome}">${RG.REGIONS[id].curto}</button>`).join('')}</div>`;
}

/** Opções do filtro de categoria (22/11/2026): a mesma folha dos outros seletores do app, com a contagem de cada uma. */
function catSheet() {
  const n = (k) => EXERCISES.filter((e) => !k || e.cat === k).length;
  const row = (k, t) => `<button class="catopt ${(lib.cat || '') === k ? 'on' : ''}" data-action="cat-set" data-k="${k}" aria-pressed="${(lib.cat || '') === k}"><span class="grow">${t}</span><small class="muted">${n(k)}</small>${(lib.cat || '') === k ? ic('check') : ''}</button>`;
  return `<h2>Categoria</h2><div class="catlist">${row('', 'Todas as categorias')}${Object.entries(CATEGORIES).map(([k, v]) => row(k, v)).join('')}</div>`;
}

/* filtro pelo corpo da aba Exercícios: mapa de calor real por período (pedido do André, 15/11/2026): semana vigente,
   mês vigente (os mesmos períodos do Resumo) e todo o histórico */
const LIB_HEAT = { week: ['Semana'], month: ['Mês'], all: ['Tudo'] };
const libHeat = () => (LIB_HEAT[lib.heat] ? lib.heat : 'week');
/** Cores do filtro: séries de cada músculo no período, na rampa do acabamento; o músculo escolhido fica no destaque. */
function libColors() {
  const [from, to] = periodRange(libHeat(), Date.now());
  const per = st.sessions.filter((s) => s.date >= from && s.date < to);
  const sets = E.muscleSets(per, BY_ID);
  const max = Math.max(1, ...Object.values(sets));
  const out = comRegioes(Object.fromEntries(Object.keys(MUSCLES).filter((m) => sets[m] > 0).map((m) => [m, heatColor(sets[m] / max)])), Object.fromEntries(Object.entries(sets).map(([m, v]) => [m, v / max])), itensSeries(per));
  if (lib.muscle) { out[lib.muscle] = TH.accent; for (const r of RG.REGIONS_OF[lib.muscle] || []) delete out[r]; } // o escolhido, inteiro no destaque
  if (lib.reg && RG.REGIONS[lib.reg]?.g === lib.muscle) out[lib.reg] = TH.accent; // com a parte escolhida, só ela no destaque (as outras do músculo ficam apagadas)
  return out;
}
/** Músculos com séries no período (para testes e leitores de tela: atributo data-heat do filtro). */
const heatKeys = () => { const c = libColors(); if (lib.muscle) delete c[lib.muscle]; return Object.keys(c).filter((m) => MUSCLES[m]).sort().join(','); };
const libPills = () => `<div class="heatpills" role="group" aria-label="Período do mapa de calor">${Object.entries(LIB_HEAT).map(([k, [t]]) =>
  `<button class="hpill${libHeat() === k ? ' on' : ''}" data-action="lib-heat" data-k="${k}" aria-pressed="${libHeat() === k}">${t}</button>`).join('')}</div>`;

function altCards(ex) {
  const words = (s) => new Set(norm(s).split(/[^a-z]+/).filter((w) => w.length > 3));
  const mine = words(ex.en);
  const cur = LEVEL_N[ex.level] || 3;
  return EXERCISES.filter((e) => e.id !== ex.id && e.primary === ex.primary && ['strength', 'powerlifting'].includes(e.cat))
    .map((e) => ({ e, score: [...words(e.en)].filter((w) => mine.has(w)).length + (e.equip.join() !== ex.equip.join() ? 0.5 : 0) + RG.mesmaParte(ex, e) * 4 })) // mesma parte do músculo primeiro (etapa 5 das regiões)
    .sort((a, b) => b.score - a.score).slice(0, 8)
    .map(({ e }) => {
      const n = LEVEL_N[e.level] || 3;
      const t = n < cur ? tag('Mais fácil', 'good') : n > cur ? tag('Mais difícil', 'warn') : tag(e.equip[0] ? EQUIP[e.equip[0]] : 'Livre', 'info');
      return `<a class="alt" href="#/ex/${encodeURIComponent(e.id)}"><b>${esc(e.nome)}</b><small class="muted">${musculoCurto(e)}</small>
        <span class="ethumb big">${e.imgs ? `<img loading="lazy" src="${img(e, 0)}" alt="">` : ph(e)}</span>${t}</a>`;
    }).join('');
}

const METRICS = {
  max: { label: 'Carga máx.', desc: 'A maior carga levantada em todas as séries', suffix: ' kg', f: (h) => Math.max(...h.sets.map((s) => s.w)) },
  vol: { label: 'Volume', desc: 'Soma de carga × repetições da sessão', suffix: ' kg', f: (h) => h.sets.reduce((a, s) => a + s.w * s.r, 0) },
  rm: { label: '1RM estimado', desc: 'Melhor estimativa de uma repetição máxima (fórmula de Epley)', suffix: ' kg', f: (h) => E.bestE1rm(h.sets) },
  reps: { label: 'Total de reps', desc: 'Repetições somadas na sessão', suffix: ' reps', f: (h) => h.sets.reduce((a, s) => a + s.r, 0) },
};

const fdate = (t) => new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
const fdateTime = (t) => new Date(t).toLocaleString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
/** Carga e repetições de uma série (cardio com distância mostra km e minutos). */
const setPills = (ex, x, unit, times = false) => (ex?.km
  ? `<span class="pillw">${x.km ? `${fmt(x.km)} km` : 'sem km'}</span><span class="pillr">${fmt(Math.round((+x.r || 0) / 6) / 10)} min</span>`
  : `<span class="pillw">${fmt(x.w)} kg</span>${times ? '<span class="muted">×</span>' : ''}<span class="pillr">${ex?.time ? mmss(x.r) : `${fmt(x.r)} ${unit}`}</span>`);
const unitTxt = (u, v) => (u === 'kg' ? `${fmt(v)} kg` : u === 'seg' ? mmss(v) : `${fmt(v)} reps`);

/** Marcos do exercício no período escolhido: primeiro levantamento e recordes (com a diferença para o anterior). */
function marcosCard(e) {
  const list = MC.marcos(historyOf(e.id), e, exTab);
  const rows = list.map((m) => `<div class="marco ${m.type}"><span class="mi">${m.type === 'first' ? '🚩' : '🏆'}</span>
    <span class="grow"><b>${m.type === 'first' ? 'Primeiro levantamento' : 'Novo recorde'}</b><small class="muted">${fdate(m.date)}${m.delta ? ` <span class="pill good">+${fmt(m.delta)} ${m.u}</span>` : ''}</small></span><b>${unitTxt(m.u, m.v)}</b></div>`).join('');
  return `<section class="card"><h3>Marcos</h3><div class="seg mini">${MC.TABS.map(([k, v]) => `<button class="${exTab === k ? 'on' : ''}" data-action="ex-tab" data-k="${k}">${v}</button>`).join('')}</div>
    ${rows || `<div class="empty small">Nenhum marco ${exTab === 'tudo' ? 'ainda' : 'neste período'}. Recorde é quando a melhor série do treino supera todas as anteriores.</div>`}</section>`;
}

/** Todas as séries que você fez neste exercício, treino por treino (inclui aquecimento e mini-séries). */
function historicoCard(e) {
  const all = MC.fullHistory(st.sessions, e.id);
  if (!all.length) return '';
  const unit = e.time ? 'seg' : 'reps';
  const byId = new Map(st.sessions.map((s) => [s.id, s]));
  const items = all.slice(0, exHistN).map((h) => {
    let n = 0;
    const rows = h.sets.map((x) => {
      const label = x.warm ? 'A' : ++n;
      const xs = x.x.map((m, k) => `<div class="hset sub"><span class="sidx2">↳</span><span>${x.tech === 'ds' ? 'queda' : 'pausa'} ${k + 1}</span><span class="pillw">${fmt(m.w)} kg</span><span class="pillr">${fmt(m.r)} ${unit}</span></div>`).join('');
      return `<div class="hset ${x.warm ? 'warm' : ''}"><span class="sidx2">${label}</span>${setPills(e, x, unit)}
        ${x.rpe !== '' && x.rpe != null ? `<small class="muted">RPE ${fmt(x.rpe)}</small>` : ''}${x.p ? `<small class="muted">pino ${fmt(x.p)}</small>` : ''}${x.tech ? `<span class="pill warn">${x.tech === 'ds' ? 'drop set' : 'rest-pause'}</span>` : ''}${x.pr ? '<span class="pill good">★ recorde</span>' : ''}</div>${xs}`;
    }).join('');
    return `<div class="hcard"><a class="hhead" href="#/sessao/${h.id}"><b>${fdateTime(h.date)}${gpsExs(byId.get(h.id)).has(e.id) ? ` ${gpsTag()}` : ''}</b><small class="muted">${esc(h.name)} · ${kfmt(MC.totalKg(h.sets))} kg</small></a>${rows}</div>`;
  }).join('');
  return `<section class="card"><h3>Histórico (${all.length} treino${all.length > 1 ? 's' : ''})</h3>${items}
    ${all.length > exHistN ? `<button class="btn block outline" data-action="ex-more">Mostrar mais</button>` : ''}</section>`;
}

/** Séries de trabalho planejadas de um treino: as guardadas ao começar; em treino antigo, as da rotina como está hoje. */
function plannedOf(s) {
  if (s.planned > 0) return s.planned;
  const r = st.routines.find((x) => x.id === s.routineId);
  return r ? r.items.filter((i) => BY_ID[i.ex]).reduce((n, i) => n + i.sets - (i.plan || []).slice(0, i.sets).filter((p) => p.warm).length, 0) : 0;
}
/** Nota, XP e recordes de um treino concluído (para o resumo). */
function sessFacts(s) {
  const recEx = G.recordExercises(st.sessions, BY_ID).get(s) || new Set();
  const rids = new Set([s.routineId, s.de].filter(Boolean)); // s.de: salvo como rotina nova no fim; a nota continua comparando com a rotina de onde veio
  const prev = rids.size ? st.sessions.filter((x) => rids.has(x.routineId) && x.date < s.date).sort((a, b) => a.date - b.date) : [];
  const grade = G.sessionGrade(s, { planned: plannedOf(s), prev, records: recEx.size });
  const L = xpAll(); const goal = L.goals.find((g) => g.session === s);
  return { recEx, grade, xp: (L.perSession.get(s)?.total || 0) + (goal?.xp || 0), goalXp: goal?.xp || 0 };
}
const pctTxt = (v) => `${Math.round(v * 100)}%`;
/** Explicação da nota de um treino: os pontos de cada parte e a tabela das letras. */
function gradeHelp(s) {
  const { grade: g } = sessFacts(s); const [ps, pv, pr] = g.parts; const R = G.GRADE;
  const rows = [
    ['Séries feitas', ps.plan ? `${ps.done} de ${ps.plan} planejadas` : 'nenhuma série de trabalho', ps],
    ['Volume', pv.ratio == null ? 'sem treino anterior desta rotina para comparar' : `${pctTxt(pv.ratio)} ${pv.n > 1 ? `da média dos ${pv.n} últimos treinos` : 'do último treino'} desta rotina`, pv],
    ['Recordes', pr.records ? `${pr.records} exercício${pr.records > 1 ? 's' : ''} com recorde` : 'nenhum recorde', pr],
  ];
  const lim = R.letters.map(([l, min], i) => { const top = i ? R.letters[i - 1][1] - 1 : 100;
    return `<span class="gl"><b class="g${l}">${l}</b>${min ? `${min} a ${top}` : `abaixo de ${top + 1}`}</span>`; }).join('');
  openModal(`<h2>Como é a nota?</h2>
    <p class="hint">Cada treino vale até 100 pontos, somando três partes. A nota compara você com você mesmo.</p>
    <table class="xptab grtab">${rows.map(([l, d, p]) => `<tr><td>${l}<small class="muted">${esc(d)}</small></td><td class="num-d">${p.pts}<small class="muted">/${p.max}</small></td></tr>`).join('')}
      <tr class="gtot"><td>Total</td><td class="num-d">${g.score}<small class="muted">/100</small></td></tr></table>
    <div class="glegend">${lim}</div>
    <p class="hint">Séries: as feitas divididas pelas planejadas ao começar (até ${R.sets}). Volume: carga × repetições do treino contra a média dos ${R.lookback} últimos da mesma rotina; até ${pctTxt(R.volLow)} vale 0 e a partir de ${pctTxt(R.volHigh)} vale ${R.vol}. Sem treino anterior para comparar, vale ${R.volNeutral}. Recordes: 1 exercício vale ${R.recOne}, 2 ou mais valem ${R.rec}. Aquecimento não conta.</p>
    <button class="btn block" data-action="close">Fechar</button>`);
}

/** Cartões dos exercícios de um treino feito, com as séries abertas (Resumo e tela Treino). */
/** Backup lido, esperando o André escolher o que restaurar. */
let bkInfo = null;
function bkCount() { const n = document.querySelectorAll('.bkopt input:checked').length; const b = document.querySelector('[data-action=bk-go]'); if (b) { b.disabled = !n; b.textContent = n ? `Restaurar ${n} parte${n > 1 ? 's' : ''}` : 'Escolha o que restaurar'; } }
function openBackupPicker() {
  const c = bkInfo.counts;
  const info = { sessions: `${c.sessions} treino${c.sessions === 1 ? '' : 's'}`, routines: `${c.routines} rotina${c.routines === 1 ? '' : 's'}`, body: c.measures != null ? `${c.measures} medição${c.measures === 1 ? '' : 's'}` : '' };
  openModal(`<h2>O que restaurar?</h2><p class="hint">Marque as partes do backup que quer trazer. O que ficar desmarcado continua como está neste aparelho.</p>
    <div class="row gap2"><button class="btn small outline grow" data-action="bk-all">Selecionar todos</button><button class="btn small outline grow" data-action="bk-none">Nenhum</button></div>
    <div class="bklist">${bkInfo.groups.map((g) => `<label class="bkopt"><input type="checkbox" value="${g.key}" checked><span><b>${g.label}</b><small class="muted">${g.hint}${info[g.key] ? ` · ${info[g.key]}` : ''}</small></span></label>`).join('')}</div>
    <div class="row gap2"><button class="btn outline grow" data-action="close">Cancelar</button><button class="btn primary grow" data-action="bk-go">Restaurar ${bkInfo.groups.length} parte${bkInfo.groups.length > 1 ? 's' : ''}</button></div>`);
  document.querySelectorAll('.bkopt input').forEach((i) => i.addEventListener('change', bkCount));
}

/** GPS (30/11/2026, pedido do André): exercícios do treino que gravaram rota. Ao finalizar fica marcado em en.gps (a rota em si
 * pode sair do aparelho: "Apagar rota" ou mais de 40 treinos com rota). */
function gpsExs(s) {
  const set = new Set((s?.entries || []).filter((en) => en.gps).map((en) => en.ex));
  for (const b of (s?.id ? RT.get(s.id)?.blocks : null) || []) if (b.ex) set.add(b.ex);
  return set;
}
const temGps = (s) => !!s?.gps || gpsExs(s).size > 0;
const gpsTag = () => `<span class="gpstag" title="Feito com o GPS">${ic('compass')}GPS</span>`;
/** No treino em andamento: o exercício está com o GPS ligado ou já gravou rota. */
const gpsAtivo = (en) => !!st.active && (en.sets.some((x) => x.gps?.on) || gpsExs({ id: st.active.id }).has(en.ex));

function sessCards(s, F) {
  const gx = gpsExs(s);
  return s.entries.filter((en) => en.sets.some((x) => x.done)).map((en) => {
    const ex = BY_ID[en.ex]; const done = en.sets.filter((x) => x.done); let n = 0;
    const unit = ex?.time ? 'seg' : 'reps';
    const rows = done.map((x) => `<div class="hset ${x.warm ? 'warm' : ''}"><span class="sidx2">${x.warm ? 'A' : ++n}</span>${setPills(ex, x, unit, true)}
      ${x.tech ? `<span class="pill warn">${x.tech === 'ds' ? 'drop set' : 'rest-pause'}</span>` : ''}${x.pr ? '<span class="pill good">★ recorde</span>' : ''}</div>${(x.x || []).map((m, k) => `<div class="hset sub"><span class="sidx2">↳</span><span>${x.tech === 'ds' ? 'queda' : 'pausa'} ${k + 1}</span><span class="pillw">${fmt(m.w)} kg</span><span class="pillr">${fmt(m.r)} ${unit}</span></div>`).join('')}`).join('');
    return `<section class="card sess-ex"><div class="row"><div class="grow"><h3>${esc(ex?.nome || en.ex)}</h3><small class="muted">Total <b class="tot">${kfmt(MC.totalKg(done))} kg</b></small></div>
        <div class="tagcol">${ex?.level ? `<span class="lvtag ${ex.level}">${LEVELS[ex.level]}</span>` : ''}${F.recEx.has(en.ex) ? '<span class="rectag">★ recorde</span>' : ''}${gx.has(en.ex) ? gpsTag() : ''}</div></div>
      <h4>Séries (${n})</h4>${rows}
      <div class="row gap2">${ex ? `<a class="btn outline grow" href="#/ex/${encodeURIComponent(ex.id)}">Exercício</a><button class="btn outline grow" data-action="sess-prog" data-id="${esc(ex.id)}">Progresso</button>` : ''}</div></section>`;
  }).join('');
}

/** Resumo de um treino concluído (rota #/sessao/id): nota, XP e recordes; cada exercício com as séries, total e nível. */
/** Mapa de calor do treino feito: séries de trabalho por músculo, no avatar. */
function sessHeat(s) {
  const sets = E.muscleSets([s], BY_ID); const max = Math.max(1, ...Object.values(sets));
  const rank = Object.entries(sets).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]);
  if (!rank.length) return null;
  const colors = sessCalor(s).colors; // 27/11/2026: a cor segue as regras do Músculos direcionados (séries x RPE); a lista abaixo continua em séries
  // duas partes (24/11/2026): o corpo fica na primeira vista, com o card do topo; a lista de séries por músculo vem logo abaixo
  return { corpo: `<section class="card sheat"><h3>Músculos trabalhados</h3>${bodyView(colors, { rotate: true })}
    ${gradbar()}<div class="row gradlbl"><small>Não treinado</small><small>Baixo</small><small>Alto</small></div></section>`,
  lista: `<section class="card swm"><h3>Séries por músculo</h3>
    ${rank.map(([m, v]) => `<div class="wm"><div class="row"><span>${MUSCLES[m]}</span><b>${fmt(Math.round(v * 10) / 10)} séries</b></div><div class="bar2"><i style="width:${Math.round((v / max) * 100)}%"></i></div></div>`).join('')}</section>` };
}
function sessao(id) {
  const s = st.sessions.find((x) => x.id === id);
  if (!s) return '<div class="empty">Treino não encontrado.</div><a class="btn block" href="#/resumo">Voltar</a>';
  const sets = SR.sessionWorkCount(s);
  const F = sessFacts(s); const nr = F.recEx.size;
  const cards = sessCards(s, F); const heat = sessHeat(s);
  // (24/11/2026, pedido do André) com o corpo, .sfold tem a altura da tela: o card do topo (mais baixo) e o corpo inteiro aparecem ao abrir; o resto rola
  return `<div class="${heat ? 'sfold' : 'snofold'}"><header class="top"><button class="icon" data-action="back" data-fb="#/resumo" aria-label="Voltar">‹</button><h1 class="grow small-h">Resumo do treino</h1>
      <button class="icon" data-action="sess-del" data-id="${s.id}" aria-label="Excluir treino">${ic('x')}</button></header>
    <section class="card stop"><div class="row"><div class="grow"><h2 class="big">${esc(s.name)}</h2><small class="muted">${fdateTime(s.date)}</small></div>
        <button class="gbadge g${F.grade.letter}" data-action="grade-help" data-id="${s.id}" aria-label="Nota ${F.grade.letter}, ${F.grade.score} de 100. Como é a nota?"><b>${F.grade.letter}</b><small>${F.grade.score}/100</small></button></div>
      <div class="sesstags"><span class="xptag">+${F.xp} XP</span>${temGps(s) ? gpsTag() : ''}${nr ? `<span class="rectag">★ ${nr} recorde${nr > 1 ? 's' : ''}</span>` : ''}${F.goalXp ? '<span class="pill good">meta da semana</span>' : ''}
        <button class="linkbtn inl" data-action="grade-help" data-id="${s.id}">Como é a nota?</button></div>
      <div class="stats"><div class="stat"><b>${mmss(s.durationSec || 0)}</b><small>duração</small></div><div class="stat"><b>${SR.fmtSets(sets)}</b><small>séries</small></div><div class="stat"><b>${kfmt(sessionVolume(s))}</b><small>kg de volume</small></div></div>
      ${WOD.resultHtml(s, st.sessions)}</section>${heat ? heat.corpo : ''}</div>
    ${s.fin ? `<button class="btn block outline sfin" data-action="fin-open" data-id="${s.id}">Ver o card de conclusão</button>` : ''}
    ${modBtn(s)}
    ${heat ? heat.lista : ''}${RU.cardHtml(s)}${cards}`;
}

function ex(id) {
  const e = BY_ID[id];
  if (!e) return '<div class="empty">Exercício não encontrado.</div>';
  const hist = historyOf(id);
  const m = METRICS[metric];
  const pts = [...hist].reverse().map((h) => ({ x: h.date, y: m.f(h) }));
  const wp = E.workingPercents(e);
  const fav = !!st.fav[id];
  const targetSide = e.primary ? (['costas', 'trapezio', 'lombar', 'triceps', 'gluteos', 'posterior'].includes(e.primary) ? 'back' : 'front') : 'front';
  const pctRows = musculoRows(e, wp);
  const exColors = exCores(e, wp);
  const chips = [tag(`Nível: ${LEVELS[e.level] || '-'}`), e.mechanic ? tag(MECHANIC[e.mechanic]) : '', e.force ? tag(FORCE[e.force]) : '', tag(CATEGORIES[e.cat] || e.cat)].join('');
  return `<header class="top"><button class="icon" data-action="back" data-fb="#/biblioteca" aria-label="Voltar">${ic('left')}</button><h1 class="grow small-h">${esc(e.nome)}</h1>
      <button class="icon star ${fav ? 'on' : ''}" data-action="fav" data-id="${esc(id)}" aria-label="Favoritar">★</button></header>
    <div class="animwrap">${animBox(e)}
      <div class="actrl"><button class="chip" data-action="anim-play">${anim.paused ? '▶' : '❚❚'}</button><button class="chip" data-action="anim-speed">${(700 / anim.ms).toFixed(1).replace('.', ',')}x</button></div></div>
    <div class="chips tight">${chips}</div>
    <p class="hint">Nome original: ${esc(e.en)}</p>
    <section class="card">${musculosTit(e, wp)}<div class="wgrid">
      <div class="wfig">${bodyView(exColors, { side: targetSide })}</div><div class="wlist">${pctRows || '<small class="muted">Sem dados de músculo.</small>'}</div></div></section>
    <section class="card"><h3>Equipamento</h3><div class="chips tight">${e.equip.length ? e.equip.map((q) => tag(EQUIP[q], 'info')).join('') : '<small class="muted">Nenhum</small>'}</div></section>
    <section class="card"><h3>Alternativas e variações</h3><div class="hscroll">${altCards(e) || '<small class="muted">Sem alternativas.</small>'}</div></section>
    <section class="card"><h3>Como executar</h3>
      ${e.stepsPt ? `<ol class="cues">${e.stepsPt.map((c) => `<li>${esc(c)}</li>`).join('')}</ol>` : ''}
      ${e.cues ? `<h4>Dicas</h4><ul class="cues">${e.cues.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
      ${!e.stepsPt && e.steps.length ? `<details ${e.cues ? '' : 'open'}><summary>Passo a passo (em inglês; tradução pendente)</summary><ol class="cues">${e.steps.map((c) => `<li>${esc(c)}</li>`).join('')}</ol></details>` : ''}</section>
    <section class="card"><h3>Técnicas avançadas</h3><div class="chips tight">${(() => { const t = E.techEligibility(e); return `${tag(`Rest-pause ${t.rp.ok ? '✓' : '✗'}`, t.rp.ok ? 'info' : '')}${tag(`Drop set ${t.ds.ok ? '✓' : '✗'}`, t.ds.ok ? 'info' : '')}`; })()}</div>
      <button class="btn small outline" data-action="tech-info" data-id="${esc(id)}">Ver como fazer</button></section>
    <section class="card" id="anotacoes"><h3 class="row">Anotação pessoal ${qh('Anotações do exercício', 'Cada anotação guarda o dia, a hora e o treino em que você a escreveu (se havia um treino em andamento), para você saber quando foi. Ao sair do campo ela já fica guardada; o botão Salvar anotação faz o mesmo. Toque no lápis para editar o texto (o dia, a hora e o treino continuam os da escrita) ou na lixeira para apagar, com Desfazer. As anotações entram no backup junto com os favoritos.')}</h3>
      <textarea class="note" data-f="note" data-id="${esc(id)}" rows="3" maxlength="${NT.MAX_TEXTO}" placeholder="Escreva uma anotação ou dica pessoal"></textarea>
      <button class="btn small block" data-action="note-save" data-id="${esc(id)}">Salvar anotação</button>
      <div id="notelist">${notesHtml(id)}</div></section>
    <section class="card" id="evolucao"><h3>Evolução</h3><div class="chips tight">${Object.entries(METRICS).map(([k, v]) => `<button class="chip ${metric === k ? 'on' : ''}" data-action="metric" data-k="${k}">${v.label}</button>`).join('')}</div>
      <p class="hint">${m.desc}</p>${lineChart(pts, { suffix: m.suffix })}
      ${hist.length ? `<button class="btn small outline" data-action="share-record" data-id="${esc(id)}">${ic('share')}Compartilhar recorde</button>` : ''}</section>
    ${marcosCard(e)}${historicoCard(e)}
    ${TR.button(id, st)}
    <button class="btn block outline" data-action="ex-to-routine" data-id="${esc(id)}">${ic('plus')}Incluir em uma rotina</button>
    <button class="btn primary block" data-action="add-ex-direct" data-id="${esc(id)}">${st.active ? 'Adicionar ao treino atual' : 'Iniciar treino com este exercício'}</button>`;
}

/* ---------- telas: Recuperar ---------- */

const PRIORITY = ['costas', 'peito', 'quadriceps', 'ombros', 'posterior', 'gluteos', 'biceps', 'triceps', 'abdomen', 'panturrilha', 'trapezio', 'lombar'];

// Escaneamento ao abrir Recuperar (pedido do André, 17/11/2026): uma faixa de luz percorre o corpo e os músculos cansados
// ganham a cor um a um, da cabeça aos pés; só depois a lista lateral entra, item por item, com a porcentagem contando.
// Só com as animações ligadas; sem 3D (sem WebGL) a lista entra direto.
const SCAN_ORDER = ['pescoco', 'trapezio', 'ombros', 'peito', 'costas', 'biceps', 'triceps', 'antebraco', 'abdomen', 'lombar', 'gluteos', 'abdutores', 'adutores', 'quadriceps', 'posterior', 'panturrilha'];
let scanRun = 0;
function recScan(mountP) {
  const fig = view.querySelector('.recfig'); const list = view.querySelector('.reclist'); if (!fig || !list) return;
  const run = ++scanRun; const live = () => run === scanRun && fig.isConnected;
  list.classList.add('scanning');
  const reveal = () => {
    if (run !== scanRun || !list.isConnected) return;
    [...list.querySelectorAll('.recrow')].forEach((r, j) => r.style.setProperty('--j', Math.min(j, 16)));
    list.classList.remove('scanning'); list.classList.add('reveal');
    list.querySelectorAll('.recrow b').forEach(countUp);
  };
  let full = {}; try { full = JSON.parse(fig.querySelector('.b3d')?.dataset.cfg || '{}').colors || {}; } catch { /* sem cfg */ }
  const rec = recov(); const tired = SCAN_ORDER.filter((m) => rec[m] && Math.round(rec[m].pct) < 100);
  Promise.resolve(mountP).then((ok) => {
    if (!live()) return;
    if (!ok) { reveal(); return; }
    B3.setColors({});
    const bar = document.createElement('div'); bar.className = 'scanbar'; fig.querySelector('.b3dwrap')?.appendChild(bar);
    const step = Math.max(110, Math.min(240, 1600 / Math.max(1, tired.length))); const acc = {};
    const total = 350 + tired.length * step + 250; bar.style.setProperty('--dur', `${total}ms`);
    tired.forEach((m, i) => setTimeout(() => { if (!live()) return; acc[m] = full[m]; B3.setColors({ ...acc }); }, 350 + i * step));
    setTimeout(() => { bar.remove(); if (live()) B3.setColors(full); reveal(); }, total);
  }).catch(reveal);
}

function recuperar() {
  const rec = recov();
  const rows = Object.keys(MUSCLES).map((m) => ({ m, pct: Math.round(rec[m].pct) })).sort((a, b) => a.pct - b.pct || a.m.localeCompare(b.m));
  const fresh = rows.filter((r) => r.pct >= 85).length;
  // só apresentação (1.0): quantos músculos em cada estado, pela mesma faixa que colore o corpo
  const byState = { tired: 0, recovering: 0, fresh: 0 }; for (const r of rows) byState[E.recoveryState(r.pct)]++;
  const sumCell = (k, um, varios) => `<span><b class="num-d"><i style="background:${recHex(k)}"></i>${byState[k]}</b>${byState[k] === 1 ? um : varios}</span>`;
  return `<header class="top"><h1 class="grow">Recuperação</h1>${qh('Recuperação', 'Estimativa por regra: cada sessão pede de 24 h a 96 h de descanso conforme o volume (séries) em cada músculo. Não substitui a percepção do seu corpo. Toque num músculo para ver o que gerou o cansaço.')}<a class="icon" href="#/ajustes" aria-label="Ajustes">${ic('gear')}</a></header>
    <div class="recsum" aria-label="Músculos por estado">${sumCell('tired', 'cansado', 'cansados')}${sumCell('recovering', 'recuperando', 'recuperando')}${sumCell('fresh', 'descansado', 'descansados')}</div>
    <div class="recgrid fitpage"><div class="recfig">${bodyView(Object.fromEntries(Object.keys(MUSCLES).map((m) => [m, P.recoveryFill(rec[m]?.pct ?? 100, SK)])), { rotate: true })}
      </div>
      <div class="reclist"><div class="row"><small class="muted">Músculo</small><small class="muted">Recuperação</small></div>
      ${rows.map((r) => `<button class="recrow" data-action="rec-muscle" data-m="${r.m}" aria-label="Exercícios que cansaram ${MUSCLES[r.m]}">${oneMuscle(r.m)}<span class="rn"><span class="rnm">${MUSCLES[r.m]}</span><i class="recbar" aria-hidden="true"><i style="width:${r.pct}%;background:${recColor(r.pct)}"></i></i></span><b style="color:${recColor(r.pct)}">${r.pct}%</b></button>`).join('')}</div></div>
    <button class="startbar calm" data-action="rec-workout" ${fresh ? '' : 'disabled'}>${ic('bolt')}Treino com músculos descansados</button>`;
}

/* ---------- telas: Resumo ---------- */

function periodRange(mode, ref) {
  const d = new Date(ref); d.setHours(0, 0, 0, 0);
  if (mode === 'day') return [d.getTime(), d.getTime() + DAY];
  if (mode === 'week') { const s = startOfWeek(d.getTime()); return [s, s + 7 * DAY]; }
  if (mode === 'month') return [new Date(d.getFullYear(), d.getMonth(), 1).getTime(), new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime()];
  return [0, Infinity];
}
function periodLabel(mode, ref) {
  const [a, b] = periodRange(mode, ref);
  const f = (t, o) => new Date(t).toLocaleDateString('pt-BR', o);
  if (mode === 'day') return f(a, { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
  if (mode === 'week') return `${f(a, { day: '2-digit', month: 'short' })} a ${f(b - DAY, { day: '2-digit', month: 'short' })}`;
  if (mode === 'month') return f(a, { month: 'long', year: 'numeric' });
  return 'Todo o período';
}
function shiftRef(mode, ref, dir) {
  const d = new Date(ref);
  if (mode === 'day') d.setDate(d.getDate() + dir);
  else if (mode === 'week') d.setDate(d.getDate() + 7 * dir);
  else if (mode === 'month') d.setMonth(d.getMonth() + dir);
  return d.getTime();
}

function resumo(arg = '') {
  if (['stats', 'corpo', 'geral'].includes(arg)) stab = arg; // #/resumo/<aba> abre direto numa aba
  const [a, b] = periodRange(sum.mode, sum.ref);
  const inRange = st.sessions.filter((s) => s.date >= a && s.date < b).sort((x, y) => y.date - x.date);
  const sets = E.muscleSets(inRange, BY_ID);
  const maxSets = Math.max(1, ...Object.values(sets));
  const heatColors = comRegioes(Object.fromEntries(Object.keys(MUSCLES).map((m) => [m, sets[m] > 0 ? heatColor(sets[m] / maxSets) : null])), Object.fromEntries(Object.entries(sets).map(([m, v]) => [m, v / maxSets])), itensSeries(inRange));
  const kg = inRange.reduce((acc, s) => acc + sessionVolume(s), 0);
  let work = 0; let comp = 0; let iso = 0;
  for (const s of inRange) for (const en of s.entries) {
    const n = SR.workCount(en.sets); work += n;
    const mech = BY_ID[en.ex]?.mechanic; if (mech === 'compound') comp += n; else if (mech === 'isolation') iso += n;
  }
  const groups = Object.fromEntries(Object.entries(GROUPS).map(([g, ms]) => [g, ms.reduce((acc, m) => acc + (sets[m] || 0), 0)]));
  const refD = new Date(sum.ref);
  const active = new Set(st.sessions.map((s) => { const d = new Date(s.date); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; }));
  const monthN = st.sessions.filter((s) => { const d = new Date(s.date); return d.getFullYear() === refD.getFullYear() && d.getMonth() === refD.getMonth(); });
  const modes = [['day', 'Dia'], ['week', 'Semana'], ['month', 'Mês'], ['all', 'Total']];
  // só apresentação (1.0): tempo total, recordes do período (a mesma conta dos "Recordes recentes" do Início) e
  // comparação com o período anterior (o mesmo período, um passo atrás; em "Total" não há comparação)
  const durSec = inRange.reduce((acc, s) => acc + (s.durationSec || 0), 0); const durMin = Math.round(durSec / 60);
  const durTxt = durMin >= 60 ? `${Math.floor(durMin / 60)}h ${String(durMin % 60).padStart(2, '0')}min` : `${durMin} min`;
  const recN = G.recentRecords(st.sessions, BY_ID, Infinity).filter((r) => r.date >= a && r.date < b).length;
  let prev = null;
  if (sum.mode !== 'all') {
    const [pa, pb] = periodRange(sum.mode, shiftRef(sum.mode, sum.ref, -1));
    const pl = st.sessions.filter((s) => s.date >= pa && s.date < pb);
    prev = { n: pl.length, kg: pl.reduce((acc, s) => acc + sessionVolume(s), 0), work: pl.reduce((acc, s) => acc + s.entries.reduce((x, en) => x + SR.workCount(en.sets), 0), 0) };
  }
  const prevName = { day: 'dia anterior', week: 'semana anterior', month: 'mês anterior' }[sum.mode];
  const delta = (cur, old, pct) => {
    if (!prev || (!cur && !old)) return '';
    if (cur === old) return `<small class="sdelta">igual ao ${prevName}</small>`;
    const up = cur > old; const diff = Math.abs(cur - old);
    const txt = pct && old > 0 ? `${Math.round((diff / old) * 100)}%` : pct ? `${kfmt(diff)} kg` : SR.fmtSets(diff);
    return `<small class="sdelta ${up ? 'up' : 'dn'}">${up ? '▲' : '▼'} ${txt} <span>vs. ${prevName}</span></small>`;
  };
  const tiles = `<div class="stats2 sico"><div class="stat">${ic('check')}<small class="caps">Treinos</small><b data-count>${inRange.length}</b>${delta(inRange.length, prev?.n)}</div>
      <div class="stat">${ic('timer')}<small class="caps">Tempo de treino</small><b data-count>${durTxt}</b></div>
      <div class="stat">${ic('layers')}<small class="caps">Total levantado</small><b data-count>${kfmt(kg)} kg</b>${delta(kg, prev?.kg, true)}</div>
      <div class="stat">${ic('list')}<small class="caps">Séries</small><b data-count>${SR.fmtSets(work)}</b>${delta(work, prev?.work)}</div>
      <div class="stat${recN ? ' gold' : ''}">${ic('trophy')}<small class="caps">Recordes</small><b data-count>${recN}</b></div>
      <div class="stat">${ic('grip')}<small class="caps">Compostos / isolados</small><b data-count>${SR.fmtSets(comp)} / ${SR.fmtSets(iso)}</b></div></div>`;
  const tb = (k, t) => `<button class="${stab === k ? 'on' : ''}" data-action="stab" data-k="${k}" aria-pressed="${stab === k}">${t}</button>`;
  const head = `<div class="phead"><header class="top"><h1 class="grow">Resumo</h1>${inRange.length ? `<button class="icon" data-action="share-sum" aria-label="Compartilhar resumo">${ic('share')}</button>` : ''}<a class="icon" href="#/ajustes" aria-label="Ajustes">${ic('gear')}</a></header>
    <div class="seg stabs">${tb('stats', 'Estatísticas')}${tb('corpo', 'Corpo')}${tb('geral', 'Geral')}</div>
    <div class="seg pseg">${modes.map(([k, v]) => `<button class="${sum.mode === k ? 'on' : ''}" data-action="mode" data-k="${k}">${v}</button>`).join('')}</div></div>
    <div class="row pnav"><button class="icon" data-action="shift" data-d="-1" ${sum.mode === 'all' ? 'disabled' : ''} aria-label="Anterior">${ic('left')}</button><b>${esc(periodLabel(sum.mode, sum.ref))}</b>
      <button class="icon" data-action="shift" data-d="1" ${sum.mode === 'all' ? 'disabled' : ''} aria-label="Próximo">${ic('right')}</button></div>`;
  // Corpo: os músculos treinados no período, como sempre (girar, tocar num músculo, legenda)
  // (23/11/2026) .sfit.fitpage: a aba cabe na tela sem rolagem; o corpo ocupa a altura que sobra (styles.css)
  if (stab === 'corpo') return `${head}
    <div class="sfit fitpage"><h3 class="sechead">Músculos treinados</h3>
    ${bodyView(heatColors, { rotate: true })}
    ${gradbar()}<div class="row gradlbl"><small>Não treinado</small><small>Baixo</small><small>Alto</small></div></div>`;
  // Geral: o calendário, os treinos e as conquistas do período
  if (stab === 'geral') {
    const goal = st.settings.weekGoal || 4; const dates = badgeDates(goal);
    const won = badgesNow(goal).filter((x) => x.got && dates[x.id] >= a && dates[x.id] < b).sort((x, y) => dates[y.id] - dates[x.id]);
    const conq = `<section class="card sconq"><div class="row"><h3 class="grow">Conquistas do período</h3><small class="muted">${won.length || ''}</small></div>
      ${won.slice(0, 6).map((x) => `<button class="hrow" data-action="badge-info" data-id="${x.id}"><span class="hi">${x.icon}</span><span class="grow"><b>${x.nome}</b><small class="muted">${x.desc}</small></span><small class="muted">${shortDate(dates[x.id])}</small></button>`).join('') || '<div class="empty small">Nenhuma conquista neste período.</div>'}
      ${won.length > 6 ? `<a class="linkbtn hall" href="#/conquistas/badges">Ver todas na coleção${ic('right')}</a>` : ''}</section>`;
    return `${head}
    <section class="card"><div class="row"><h3>${refD.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</h3><small class="muted">${monthN.length} treinos</small></div>
      ${monthCalendar(refD.getFullYear(), refD.getMonth(), active)}</section>
    <section class="card speri"><div class="row"><h3 class="grow">Treinos do período</h3><b class="num-d">${inRange.length}</b></div>${inRange.map((s) => `<div class="hrow"><a class="grow sesslink" href="#/sessao/${s.id}"><b>${esc(s.name)}</b>${temGps(s) ? ` ${gpsTag()}` : ''} <small class="muted">${new Date(s.date).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })} · ${kfmt(sessionVolume(s))} kg · ${mmss(s.durationSec || 0)}</small></a>
      <button class="icon small" data-action="share-sess" data-id="${s.id}" aria-label="Compartilhar treino">${ic('share')}</button><button class="icon small" data-action="del-session" data-id="${s.id}" aria-label="Excluir treino">${ic('x')}</button></div>`).join('') || '<div class="empty small">Nenhum treino neste período.</div>'}</section>
    ${conq}`;
  }
  // Estatísticas: os números do período e o gráfico por grupo muscular
  // (24/11/2026, pedido do André) .stfit.fitpage: a aba cabe na tela sem rolagem; o gráfico ocupa a altura que sobra (styles.css)
  return `${head}
    <div class="stfit fitpage">${tiles}${prev ? `<small class="stcap"><b class="up">▲</b> <b class="dn">▼</b> em relação ${sum.mode === 'week' ? 'à' : 'ao'} ${prevName}</small>` : ''}
    <section class="card rsec"><h3>Séries por grupo muscular</h3>${radar(groups)}</section></div>`;
}

/* ---------- telas: Ajustes ---------- */

// Equipamento desenhado (pedido do André, 16/11/2026): anilhas com cor e peso, barra montada, pilha de pinos e ícones.
// Os números continuam no texto e nos aria-label; os campos de digitar viraram botões − e +.
const BARS = [[20, 'olímpica'], [15, 'feminina'], [10, 'curta']];
const incRow = (k, v) => `<div class="incrow"><span class="incico">${EQ.equipIcon(k)}</span><span class="grow">${EQUIP[k]}</span>
  <button class="icon small" data-action="inc-step" data-k="${k}" data-d="-1" aria-label="Diminuir o incremento de ${EQUIP[k]}">−</button>
  <b class="incv">+${fmt(v)} kg</b>
  <button class="icon small" data-action="inc-step" data-k="${k}" data-d="1" aria-label="Aumentar o incremento de ${EQUIP[k]}">+</button></div>`;

/** Card retrátil de Ajustes (22/11/2026): o título fica à vista e o conteúdo abre ao toque; o app lembra o que ficou aberto. */
const acard = (k, title, help, body, dflt = false) => `<details class="card hgrp agrp" data-g="a-${k}" ${hopen(`a-${k}`, dflt)}><summary><b class="grow">${title}</b>${help}</summary><div class="abody">${body}</div></details>`;

function barCard(s) {
  const side = EQ.maxPerSide(s.plates); const max = s.bar + 2 * side.reduce((n, w) => n + w, 0);
  const tiles = s.plates.map((p, i) => { const pairs = p.n / 2;
    return `<div class="ptile">${EQ.plateFace(p.w, 64)}<button class="icon small pdel" data-action="plate-del" data-i="${i}" aria-label="Remover a anilha de ${fmt(p.w)} kg">${ic('x')}</button>
      <div class="pstep"><button class="icon small" data-action="plate-n" data-i="${i}" data-d="-2" aria-label="Um par a menos de ${fmt(p.w)} kg" ${p.n <= 0 ? 'disabled' : ''}>−</button><b>${fmt(pairs)}</b><button class="icon small" data-action="plate-n" data-i="${i}" data-d="2" aria-label="Um par a mais de ${fmt(p.w)} kg">+</button></div>
      <small class="muted">${pairs === 1 ? 'par' : 'pares'}</small></div>`; }).join('');
  return acard('barra', 'Barra e anilhas', qh('Barra e anilhas', 'A calculadora de anilhas (botão no exercício com barra) monta a carga com o que você tem. Toque em − e + para dizer quantos pares de cada anilha você tem.'), `<div class="barmax">${EQ.barbellSvg(side, s.bar, { label: `Tudo o que você tem na barra: ${fmt(max)} kg` })}<div class="row between"><small class="muted">Tudo na barra</small><b>${fmt(max)} kg</b></div></div>
      <h3>Barra</h3>
      <div class="barpick">${BARS.map(([kg, nome]) => `<button class="baropt ${s.bar === kg ? 'on' : ''}" data-action="bar-set" data-w="${kg}" aria-pressed="${s.bar === kg}">${EQ.barOnly(kg)}<b>${kg} kg</b><small>${nome}</small></button>`).join('')}</div>
      <label class="field">Outro peso de barra (kg)<input class="num wide" inputmode="decimal" data-f="bar" value="${fmt(s.bar)}"></label>
      <h3>Minhas anilhas</h3>
      <div class="ptiles">${tiles}</div>
      <button class="btn block outline" data-action="plate-add">+ Adicionar anilha</button>`);
}

function platePicker() {
  const have = new Set(st.settings.plates.map((p) => p.w));
  return `<h2>Adicionar anilha</h2><p class="hint">Toque na anilha para somar um par. As que você já tem ganham mais um par.</p>
    <div class="ppick">${EQ.COMMON_PLATES.map((w) => `<button class="ppickopt" data-action="plate-pick" data-w="${w}">${EQ.plateFace(w, 56)}<small class="muted">${have.has(w) ? '+1 par' : 'nova'}</small></button>`).join('')}</div>
    <label class="field">Outro peso (kg)<input id="plCustom" class="num wide" inputmode="decimal" placeholder="ex.: 7,5"></label>
    <button class="btn block outline" data-action="plate-custom">Adicionar este peso</button>
    <button class="btn block" data-action="close">Fechar</button>`;
}

function pinCard(s) {
  const list = Object.entries(s.pinKg || {}).map(([ex, v]) => [ex, pinCfg(v)]).filter(([, c]) => c);
  const body = list.length
    ? `<div class="pinlist">${list.map(([ex, c]) => `<div class="pinrow">${EQ.pinStackSvg({ kg: c.kg, first: c.first, n: 5 })}<span class="grow"><b>${esc(BY_ID[ex]?.nome || ex)}</b><small class="muted">${c.first ? `1ª chapa ${fmt(c.first)} kg, depois ` : ''}${fmt(c.kg)} kg por chapa</small></span><button class="icon small" data-action="pin-forget" data-ex="${esc(ex)}" aria-label="Esquecer o pino de ${esc(BY_ID[ex]?.nome || ex)}">${ic('x')}</button></div>`).join('')}</div>`
    : `<div class="pinempty">${EQ.pinStackSvg({ kg: 5, n: 5, sel: 3 })}<p class="hint">Configure no treino, no botão <b>Pino</b>.</p>${qh('Pinos das máquinas', 'No treino, toque em Pino num exercício de máquina e diga quanto pesa cada chapa. Depois é só escolher o número do pino; o app calcula o peso. As máquinas configuradas aparecem aqui.')}</div>`;
  return acard('pinos', 'Pinos das máquinas', '', body);
}

/** Exercícios que a pessoa pediu para o app não sugerir mais (troca com motivo, 24/11/2026). O card só aparece quando há algum. */
function evitaCard() {
  const l = Object.entries(st.settings.evita || {}).filter(([id]) => BY_ID[id]); if (!l.length) return '';
  const M = { maq: 'não tenho o equipamento', nao: 'não posso fazer', gosto: 'não gosto' };
  return acard('evita', 'Exercícios que o app não sugere', qh('Exercícios que o app não sugere', 'São os que você trocou na rotina sugerida marcando "Não sugerir mais este exercício". Eles ficam fora dos próximos planos e das trocas. Tire da lista para voltar a receber.'),
    `<div class="pinlist evl">${l.map(([id, m]) => `<div class="pinrow">${thumb(BY_ID[id])}<span class="grow"><b>${esc(BY_ID[id].nome)}</b><small class="muted">${M[m] || 'você pediu'}</small></span><button class="icon small" data-action="evita-del" data-ex="${esc(id)}" aria-label="Voltar a sugerir ${esc(BY_ID[id].nome)}">${ic('x')}</button></div>`).join('')}</div>`, true);
}

/** Ajustes > Interface: lembretes por notificação do Android (js/avisos.js). Uma chave por lembrete e as duas horas. */
function avisosCard(s) {
  const c = AV.cfgDe(s.avisos);
  const chave = (k, t) => `<label class="toggle"><input type="checkbox" data-av="${k}" ${c[k] ? 'checked' : ''}> ${t}</label>`;
  const hora = (k, t) => `<div class="field"><span>${t}</span><span class="row gap"><button class="icon small" data-action="av-hora" data-k="${k}" data-d="-1" aria-label="${t}: uma hora antes">−</button><b data-avh="${k}">${c[k]}h</b><button class="icon small" data-action="av-hora" data-k="${k}" data-d="1" aria-label="${t}: uma hora depois">+</button></span></div>`;
  return acard('avisos', 'Lembretes do Android', qh('Lembretes do Android', `São notificações do Android, que chegam com o app fechado. Na agenda da semana, cada dia tem um treino, um descanso programado ou fica sem plano. Treino de amanhã: na véspera de um dia sem plano, para você montar o treino ou marcar descanso; treino livre já montado conta como plano. Dia sem treino: na manhã seguinte a um dia que passou sem treino, seja a rotina que não foi feita, seja um dia sem plano; descanso programado nunca cobra. Cume: só quando há uma escolha de cume ganha e ainda não feita. Semana com a meta batida não cobra. Sem você abrir o app, cada lembrete chega no máximo ${AV.REGRAS.vezes} dias seguidos e para. O app agenda os lembretes quando você abre ou sai dele. Para silenciar só estes: Configurações do Android > Apps > Ascent Fitness > Notificações > Lembretes.`),
    `${N.temLembretes() ? '' : '<p class="hint avso">Só no aplicativo instalado no Android: no navegador não há notificação.</p>'}
    ${chave('plano', 'Montar o treino de amanhã')}${chave('cume', 'Escolher o cume que você ganhou')}${chave('treino', 'Dia que passou sem treino')}
    ${hora('noite', 'Hora do treino de amanhã (véspera)')}${hora('dia', 'Hora dos outros dois (manhã)')}`);
}

/** Aba de Ajustes (pedido do André, 22/11/2026): Interface, Pesos, Perfil ou Sobre. #/ajustes/<aba> abre direto numa delas. */
const ATABS = { ui: 'Interface', pesos: 'Pesos', perfil: 'Perfil', sobre: 'Sobre' };
let atab = 'ui';
/** Grupo de Ajustes a abrir e mostrar na próxima tela (27/11/2026, pedido do André: "Editar minhas anilhas" leva direto ao grupo, aberto). Usado uma vez, por restoreScroll. */
let ajIr = '';
function ajustes(arg = '') {
  if (ATABS[arg.split('/')[0]]) atab = arg.split('/')[0];
  if (ajIr) ui.hopen = { ...ui.hopen, [`a-${ajIr}`]: true }; // o grupo de destino chega aberto
  const s = st.settings;
  const tb = (k, t) => `<button class="${atab === k ? 'on' : ''}" data-action="atab" data-k="${k}" aria-pressed="${atab === k}">${t}</button>`;
  const head = `<div class="phead"><header class="top"><button class="icon" data-action="back" data-fb="#/inicio" aria-label="Voltar">${ic('left')}</button><h1 class="grow">Ajustes</h1></header>
    <div class="seg aseg">${Object.entries(ATABS).map(([k, t]) => tb(k, t)).join('')}</div></div>
    ${S.isPersisted() ? '' : '<div class="card warnbox">Este navegador não está salvando os dados. Exporte um backup agora.</div>'}`;
  // Pesos: o que você tem na academia e como a carga anda
  if (atab === 'pesos') return `${head}
    ${acard('equip', 'Meu equipamento', qh('Meu equipamento', 'A biblioteca e o gerador de treinos escondem o que você não tem.'), `<div class="eqgrid">${Object.entries(EQUIP).map(([k, v]) =>
    `<button class="eqopt ${s.equipment.includes(k) ? 'on' : ''}" data-action="eq" data-k="${k}" aria-pressed="${s.equipment.includes(k)}">${EQ.equipIcon(k)}<span>${v}</span></button>`).join('')}</div>`, true)}
    ${acard('carga', 'Descanso e cargas', '', `<label class="field">Descanso padrão (segundos)<input class="num wide" inputmode="numeric" data-f="rest" value="${s.rest}"></label>
      <label class="toggle"><input type="checkbox" id="celsound" ${s.celebrateSound !== false ? 'checked' : ''}> Som ao concluir um exercício</label>
      <div class="row"><h3 class="grow">Quanto a carga sobe de cada vez</h3>${qh('Quanto a carga sobe', 'É o "degrau" de peso de cada tipo de equipamento: quando você bate o topo das repetições, o app sugere subir esse tanto no próximo treino, e os botões − e + da carga também andam esse tanto. Ex.: barra +10 kg = 5 kg de cada lado; halter +2 kg = o próximo par; máquina +5 kg = uma placa da pilha.')}</div>
      <div class="incs">${['barra', 'halter', 'maquina', 'polia', 'peso-corporal'].map((k) => incRow(k, s.increments[k])).join('')}</div>`)}
    ${barCard(s)}
    ${pinCard(s)}${evitaCard()}`;
  // Perfil: veio da tela Corpo e ganhou o nome e "como quer ser chamado"
  if (atab === 'perfil') return `${head}${C.profileForm()}${usoConqCard()}`;
  // Sobre: tudo recolhido
  if (atab === 'sobre') return `${head}<div class="asobre">
    <details class="card"><summary><b>Créditos</b></summary><p class="hint">Catálogo de exercícios e imagens: projeto free-exercise-db (dados em domínio público, Unlicense). A licença específica das imagens não foi confirmada; uso pessoal. Nomes em português traduzidos para este app.</p>
      <p class="hint">Corpo 3D: baseado em "Male Full Body Ecorche" (sketchfab.com/3d-models/male-full-body-ecorche-ab11ebff89224f03bd75efede1164cf6), de Diego Luján García (sketchfab.com/diegoluga), licenciado sob CC BY 4.0 (creativecommons.org/licenses/by/4.0). Modificado: malha simplificada, músculos agrupados e reenquadrados. Agrupamento guiado pelo BodyParts3D (© DBCLS).</p>
      <p class="hint">Corpo 3D feminino: baseado em "Female muscles base mesh" (sketchfab.com/3d-models/female-muscles-base-mesh-abd8ccef6aeb42058601c192aadb8198), de horanbeckman (sketchfab.com/horanbeckman), licenciado sob CC BY 4.0 (creativecommons.org/licenses/by/4.0). Modificado: malha simplificada, músculos agrupados e reenquadrados. Fontes Barlow Condensed e Inter (SIL OFL). Renderização: three.js (MIT).</p></details>
    ${C.techHtml()}
    ${upd ? `<div class="card"><p><b>Versão ${esc(upd.versao)} disponível</b></p><button class="btn primary block" data-action="upd-go">Atualizar</button></div>` : ''}
    <button class="btn block ghost" data-action="news-all">Novidades das versões</button>
    <button class="btn block ghost" data-action="tour-again">Ver o tutorial de novo</button>
    ${WHATS_NUMBER ? `<button class="btn block ghost" data-action="whats-updates">Receber atualizações pelo WhatsApp</button>` : ''}
    <p class="hint center">Ascent Fitness v${APP_VERSION}</p></div>`;
  // Interface: as cores primeiro, depois a meta da semana e os dados
  return `${head}
    ${acard('cores', 'Cores do app', qh('Cores do app', 'Troca as cores das telas. O corpo 3D e os acabamentos continuam como estão.'), `${opened('temas') ? '' : `<p class="locknote">${lockIco}<span>Libera com ${DB.info('temas').n} treinos: ${DB.missingText(DB.missing('temas', treinosNow()))}.</span></p>`}
      <div class="temas ${opened('temas') ? '' : 'locked'}">${Object.entries(TM.TEMAS).map(([k, t]) => `<button class="tema ${TM.temaId(s) === k ? 'on' : ''}" data-action="tema-set" data-k="${k}" aria-pressed="${TM.temaId(s) === k}" style="--sw-bg:${t.bg};--sw-acc:${t.accent}">
        <span class="sw"><i style="background:${t.accent}"></i><i style="background:${t.accent2}"></i><i style="background:${t.surface}"></i></span>${t.nome}</button>`).join('')}</div>`, true)}
    ${acard('meta', 'Meta da semana', qh('Meta da semana', 'Quantos treinos você quer fazer de segunda a domingo. Mudar a meta vale desta semana em diante; as semanas passadas ficam com a meta que valia.'), `<div class="field"><span>Treinos por semana</span><span class="row gap"><button class="icon small" data-action="goal-adj" data-d="-1" aria-label="Diminuir a meta da semana">−</button><b>${s.weekGoal || 4}</b><button class="icon small" data-action="goal-adj" data-d="1" aria-label="Aumentar a meta da semana">+</button></span></div>`, true)}
    ${avisosCard(s)}
    ${acard('dados', 'Dados', qh('Dados', 'Tudo fica neste aparelho. Faça backup de vez em quando e guarde o arquivo fora do app.'), `<div class="row gap"><button class="btn" data-action="export">Exportar backup</button>
      <label class="btn ghost">Importar<input type="file" id="imp" hidden></label></div>
      <label class="btn block ghost">${ic('file')}Importar histórico de treinos<input type="file" id="impShare" hidden></label>
      <button class="btn block ghost danger" data-action="reset">Apagar tudo</button>`)}`;
}

function musculo(arg) {
  const [m, ctx] = arg.split('/');
  if (!MUSCLES[m]) return '<div class="empty">Músculo não encontrado.</div>';
  const now = Date.now();
  const [from, to] = ctx === 'r' ? [now - 7 * DAY, now + 1] : periodRange(sum.mode, sum.ref);
  const label = ctx === 'r' ? 'Últimos 7 dias' : periodLabel(sum.mode, sum.ref);
  const rows = E.exercisesForMuscle(st.sessions, BY_ID, m, from, to);
  const total = rows.reduce((a, r) => a + r.weighted, 0);
  const kg = rows.reduce((a, r) => a + r.kg, 0);
  // só apresentação (1.0): último estímulo em todo o histórico (a mesma função da lista abaixo) e a recuperação de agora (a da tela Recuperar)
  const lastHit = E.exercisesForMuscle(st.sessions, BY_ID, m, 0, now + 1).reduce((a, r) => Math.max(a, r.last || 0), 0);
  const recPct = Math.round(recov()[m]?.pct ?? 100);
  const list = rows.map((r) => {
    const ex = BY_ID[r.ex];
    return `<a class="plan-row" href="#/ex/${encodeURIComponent(ex.id)}">${thumb(ex)}
      <span class="exinfo"><b>${esc(ex.nome)}</b>
      <small class="muted">${r.sets} série${r.sets > 1 ? 's' : ''} · ${kfmt(r.kg)} kg · ${r.sessions} treino${r.sessions > 1 ? 's' : ''} · último ${dstr(r.last)}</small>
      <span class="row gap">${tag(r.role === 'alvo' ? 'Alvo' : 'Auxiliar', r.role === 'alvo' ? 'info' : '')}${r.best && r.best.w > 0 ? `<small class="muted">melhor ${fmt(r.best.w)} kg × ${r.best.r}</small>` : ''}</span></span></a>`;
  }).join('');
  return `<header class="top"><button class="icon" data-action="back" data-fb="${ctx === 'r' ? '#/recuperar' : '#/resumo'}" aria-label="Voltar">${ic('left')}</button>
      <div class="grow"><h1 class="small-h">${MUSCLES[m]}</h1><small class="muted">${esc(label)}</small></div><span class="mhthumb">${oneMuscle(m)}</span></header>
    <div class="stats2"><div class="stat"><small class="caps">Séries (ponderadas)</small><b>${fmt(Math.round(total * 10) / 10) || 0}</b></div>
      <div class="stat"><small class="caps">Volume</small><b>${kfmt(kg)} kg</b></div>
      <div class="stat"><small class="caps">Último estímulo</small><b class="stxt">${lastHit ? esc(UV.ago(lastHit)) : 'ainda não'}</b></div>
      <div class="stat"><small class="caps">Recuperação agora</small><b style="color:${recColor(recPct)}">${recPct}%</b></div></div>
    <section class="card"><h3>Exercícios que geraram este destaque</h3>${list || '<div class="empty small">Nenhum exercício deste músculo no período.</div>'}
      <p class="hint">${qh('Séries ponderadas', 'Alvo conta 1 série; auxiliar conta 0,5.')}</p></section>
    <button class="btn block outline" data-action="lib-muscle" data-m="${m}">Ver todos os exercícios de ${MUSCLES[m]}</button>`;
}

const routes = { mapa, inicio, subida, sessao, conquistas, musculo, treino, rotinas, rotina, biblioteca, ex, recuperar, resumo, ajustes, corpo: C.screen };
const navKey = (n, arg = '') => (n === 'musculo' ? (arg.endsWith('/r') ? 'recuperar' : 'resumo') : n === 'rotina' && arg === LIVRE ? 'treino' : ({ ex: 'rotinas', biblioteca: 'rotinas', rotina: 'rotinas', ajustes: 'inicio', conquistas: 'inicio', subida: 'inicio', sessao: 'resumo', mapa: 'treino' }[n] || n));

// Atualizações por WhatsApp (pedido do André, 16/11/2026): o botão abre o WhatsApp com a mensagem pronta para o número
// do André; quem mandar entra na lista de transmissão dele e recebe o APK das versões novas. O app não guarda nem envia
// o número de ninguém. Sem número configurado, o botão não aparece.
const WHATS_NUMBER = ''; // versão web: sem número
const whatsUrl = () => { const nome = (st.body?.profile?.name || '').trim();
  return `https://wa.me/${WHATS_NUMBER}?text=${encodeURIComponent(`Oi! Quero receber as atualizações do Ascent Fitness.${nome ? ` Meu nome é ${nome}.` : ''}`)}`; };
const whatsBox = () => (WHATS_NUMBER ? `<div class="wl-whats"><span class="wl-wico">${ic('share')}</span><span class="grow"><b>Receber as versões novas</b>
  <small>O app não tem loja nem atualização automática. Mande uma mensagem pelo WhatsApp: só recebe as atualizações quem mandar.</small></span>
  <button class="btn small acc" data-action="whats-updates">WhatsApp</button></div>` : '');

/* Primeiro acesso e Rotina > Criar > Rotina sugerida (23/11/2026): o cadastro de js/cadastro.js, na camada #welcome.
   Quem monta sozinho (ou toca em Pular) preenche só o básico e entra sem rotinas, como o antigo "Começar do zero".
   Em navegador automatizado (Playwright) a tela inicial não aparece, para não bloquear os testes; `?welcome=1` força. */
let pesoCadastro = null; // peso respondido no cadastro: adianta o campo Peso das medidas iniciais (não é gravado como medida)
const cadResp = () => SU.respostasDe({ profile: st.body?.profile || {}, peso: bodyLatest(st.body?.measures || [], 'weight')?.v ?? null, subida: st.subida });
const CARDIO_PLANO = { Walking_Treadmill: 'caminhada', Bicycling_Stationary: 'bikeind', Trail_Running_Walking: 'corrida' };
/** A rotina de cardio do plano, no formato do assistente de Cardio (ritmo leve, com aquecimento e volta à calma). */
function cardioDoPlano({ ex, minutos, id }) {
  const p = CARDIO_PLANO[ex] ? PRT.buildProtocol({ opts: [CARDIO_PLANO[ex]], goal: 'leve', minutes: minutos }) : null; if (!p) return null;
  return { ...PRT.toRoutine(p, id), ...(ex === 'Trail_Running_Walking' ? { name: `Caminhada rápida ${minutos} min` } : {}) };
}
/** Fim do cadastro: grava o perfil; com plano aceito, cria as rotinas e a agenda (js/subida.js). `plano` null = pulou ou vai montar sozinho. */
function cadastroFim({ modo, resp, plano }) {
  const pf = (st.body.profile = st.body.profile || {}); const ano = new Date().getFullYear();
  if (resp.name) pf.name = resp.name; else if (!US.obrigatorio()) delete pf.name; // com o cadastro de uso ligado o nome nunca fica vazio
  if (resp.nick) pf.nick = resp.nick; else delete pf.nick;
  pf.sex = resp.sex === 'F' ? 'F' : 'M';
  if (!(pf.heightCm > 0) || Math.round(pf.heightCm) !== resp.height) pf.heightCm = resp.height; // altura com casa decimal já gravada não é arredondada
  if (!pf.birthYear || ano - pf.birthYear !== resp.age) pf.birthYear = ano - resp.age;
  if (GOALS[resp.goal]) pf.goal = resp.goal;
  pesoCadastro = resp.weight;
  const primeiro = modo === 'primeiro'; let antes = null;
  if (primeiro) { st.routines = []; st.agenda = AG.emptyAgenda(); st.sessions = []; st.trash = []; st.active = null; } // a instalação nasce com rotinas de exemplo: o primeiro acesso sempre começa sem elas (decisão do André, 24/11/2026)
  const tinhaBase = st.badges[BD.BASE_ID] != null || SU.valida(st.subida); // já tinha a badge (ou uma subida aceita antes dela existir): sem comemoração de novo
  if (plano) antes = SU.aplicarPlano(st, plano, PLN.paraRotinas(plano), { uid: () => S.uid(), limpar: primeiro, cardioRotina: cardioDoPlano }).antes;
  st.onboarded = true; S.save(); syncAvatar(); usoSincronizar(); // o nome do questionário também vai à planilha, se mudou
  // badge "Acampamento base" (grupo Trilha Ascent): sai na hora em que o plano é aceito (André, 24/11/2026)
  const baseNova = !!plano && !tinhaBase && badgesNow().some((b) => b.id === BD.BASE_ID && b.got);
  const seguir = () => {
    if (primeiro) { location.hash = '#/corpo/medida/inicio'; render(); return; } // o cadastro segue com as medidas de fita (dá para pular)
    ui.rtab = 'mine'; persistUi(); if (location.hash.startsWith('#/rotinas')) render(); else location.hash = '#/rotinas';
    if (antes) toast('Rotina sugerida criada', { label: 'Desfazer', fn: () => { st.routines = antes.routines; st.agenda = antes.agenda || AG.emptyAgenda(); if (antes.subida) st.subida = antes.subida; else delete st.subida;
      if (baseNova) delete st.badges[BD.BASE_ID]; /* desfez o plano que deu a badge: ela volta a esperar */ S.save(); rerender(); } });
  };
  if (!baseNova) { seguir(); return; }
  // a medalha cai primeiro; as medidas (ou a tela de Rotina, com o Desfazer) vêm quando ela sai, para o tutorial e o aviso não ficarem por cima
  syncWelcome(); // tira a camada do questionário, que ficaria na frente da comemoração
  const base = BD.CATALOG.find((b) => b.id === BD.BASE_ID);
  IMP.show([{ art: BA.badgeSvg(base, { size: 240 }), kicker: `Nova badge · ${base.tierNome}`, nome: esc(base.nome), share: { badge: base.id }, desc: 'Mochila pronta: você aceitou o plano da sua subida.' }], impOpts(seguir));
}
function syncWelcome() {
  const primeiro = st.onboarded === false && (!navigator.webdriver || location.search.includes('welcome=1'));
  if (primeiro && !CAD.aberto()) CAD.abrir('primeiro', { ...cadResp(), goal: null }); // o perfil de fábrica já nasce com um objetivo: no primeiro acesso a pessoa escolhe
  if (!primeiro && CAD.aberto('primeiro')) CAD.fechar(); // um backup restaurado no primeiro acesso encerra o cadastro
  const el = document.getElementById('welcome');
  if (!CAD.aberto()) { el?.remove(); return; }
  if (el) return;
  const d = document.createElement('div'); d.id = 'welcome'; d.className = 'cad-tela'; d.innerHTML = CAD.html(); document.body.appendChild(d); CAD.depois();
}

// Corpo do avatar (3D e miniaturas): o campo "Avatar" do perfil (profile.sex 'F' = feminino; outro valor = masculino).
function syncAvatar() {
  const key = st.body?.profile?.sex === 'F' ? 'F' : 'M';
  BT.setAvatar(key);
  B3.setModel(key);
}

// Telas liberadas por treinos (js/desbloqueio.js). Em navegador automatizado tudo fica liberado, para não bloquear
// os testes das telas; `?locks=1` liga as travas. O tutorial segue a mesma regra com `?tour=1`.
const LOCKS_ON = !navigator.webdriver || location.search.includes('locks=1');
const TOURS_ON = !navigator.webdriver || location.search.includes('tour=1');
const treinosNow = () => G.countedTreinos(st.sessions);
const opened = (k) => !LOCKS_ON || DB.isOpen(k, treinosNow());
const lockIco = '<svg class="lockico" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
function lockBody(k) {
  const u = DB.info(k); const t = treinosNow(); const falta = DB.missing(k, t);
  return `<div class="lockbig">${lockIco}</div><h2>${u.nome} libera com ${u.n} treinos</h2>
    <p class="hint">${cap(u.desc)}. Você tem ${t} treino${t === 1 ? '' : 's'}: ${DB.missingText(falta)}.</p>
    <div class="xpbar"><i style="width:${Math.round((Math.min(t, u.n) / u.n) * 100)}%"></i></div>`;
}
const lockedScreen = (k) => `<header class="top"><h1 class="grow">${DB.info(k).nome}</h1></header>
  <section class="card lockscr">${lockBody(k)}<a class="btn primary block" href="#/treino">Ir treinar</a></section>`;
const lockPopup = (k) => `<div class="lockpop">${lockBody(k)}<button class="btn block" data-action="close">Fechar</button></div>`;

let tourTimer = 0;
/** Abre o tutorial da tela, se ainda não foi visto (só em instalação nova). Espera a tela assentar e nenhum popup aberto. */
function maybeTour(name, t0 = Date.now()) {
  const k = TO.tourKey(name, !!st.active, rtab());
  if (TO.running()) { const rk = TO.runningKey(); if (rk !== k && TO.HOSPEDE[rk] !== k) TO.abort(); else { TO.refresh(); return; } }
  if (!TOURS_ON || !TO.pending(st.tour, k) || view.querySelector('.lockscr')) return;
  clearTimeout(tourTimer);
  tourTimer = setTimeout(() => {
    const path = location.hash.replace(/^#\//, '') || 'inicio'; const now = path.includes('/') ? '' : path;
    if (TO.tourKey(now in routes ? now : now ? 'inicio' : '', !!st.active, rtab()) !== k || $('#welcome') || $('#dlg').open || SEL.isOpen() || TO.running() || !TO.pending(st.tour, k)) return;
    // Recuperar (.scanning) e Corpo (.scanbar, .cval-hide; antes disso o 3D ainda carrega e as etiquetas de #callouts não
    // entraram): espera o escaneamento terminar. No Corpo, no máximo 5 s esperando as etiquetas (sem 3D elas vêm direto).
    const busy = view.querySelector('.scanning, .scanbar, .cval-hide')
      || (name === 'corpo' && view.querySelector('#callouts') && !view.querySelector('#callouts .cl') && Date.now() - t0 < 5000);
    if (busy) { maybeTour(name, t0); return; }
    TO.start(k, (kk) => { st.tour.seen = { ...(st.tour.seen || {}), [kk]: true }; S.save(); });
  }, 800);
}

// Microanimações (pedido do André, 17/11/2026): cards entram em sequência, barras enchem e números contam ao abrir uma
// tela. Só quando a tela muda (não a cada redesenho) e nunca com "reduzir movimento". Em navegador automatizado ficam
// desligadas para não atrapalhar os testes; `?anim=1` liga.
const ANIM_ON = (!navigator.webdriver || location.search.includes('anim=1')) && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.toggle('motion', ANIM_ON); // o CSS das animações só vale com esta marca
/** Números que contam ao aparecer: os marcados e os números grandes das telas (só texto puro, sem ícone dentro, e sem relógio). */
const COUNT_SEL = '[data-count], .num-d, .stat b, .xpgain, .recbig b, .lvlring b';
const countAll = (root) => root.querySelectorAll(COUNT_SEL).forEach((el) => { if (!el.children.length && !/\d:\d/.test(el.textContent)) countUp(el); });
// grupo que abre (Conquistas, Recordes, Coleção...): o conteúdo desliza só no toque, não a cada redesenho
document.addEventListener('click', (e) => { const sm = ANIM_ON && e.target.closest?.('summary'); const d = sm?.parentElement; if (!d || d.tagName !== 'DETAILS') return;
  setTimeout(() => { if (d.open) { d.classList.add('opening'); setTimeout(() => d.classList.remove('opening'), 500); } }, 0); });
/** Itens de lista que entram um a um (cada um recebe a sua posição). */
const STAGGER_SEL = '.badges, .wkdots, .ptiles, .eqgrid, .temas, .days, .stats2, .hser > span, .gbody, .plist, .ppick, .barpick, .incs, .pinlist';
let lastScreen = ''; let enterT = 0;
const NUM_RE = /\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/;
function countUp(el) {
  const txt = el.textContent; const m = txt.match(NUM_RE); if (!m) return;
  const raw = m[0]; const dec = raw.includes(',') ? raw.split(',')[1].length : 0; const to = Number(raw.replace(/\./g, '').replace(',', '.'));
  if (!(to > 0)) return;
  const pre = txt.slice(0, m.index); const post = txt.slice(m.index + raw.length); const t0 = performance.now(); const dur = 700;
  const fmtN = (v) => v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: raw.includes('.') });
  const step = (t) => { const k = Math.min(1, (t - t0) / dur); const e = 1 - (1 - k) ** 3; el.textContent = pre + fmtN(to * e) + post; if (k < 1 && el.isConnected) requestAnimationFrame(step); else el.textContent = txt; };
  requestAnimationFrame(step);
}
let skipEnter = false; // a troca de aba por arraste (js/arrasto.js) já tem a sua animação: a de entrada da tela fica de fora
function animateEnter(screen) {
  if (!ANIM_ON || screen === lastScreen || skipEnter) { skipEnter = false; lastScreen = screen; return; }
  lastScreen = screen;
  [...view.children].forEach((el, i) => el.style.setProperty('--i', Math.min(i, 8)));
  view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
  clearTimeout(enterT); enterT = setTimeout(() => view.classList.remove('enter'), 1200);
  view.querySelectorAll(STAGGER_SEL).forEach((list) => [...list.children].forEach((c, j) => c.style.setProperty('--j', Math.min(j, 14))));
  countAll(view);
}

function render() {
  closeQh(); // o balão "?" não sobrevive a uma tela nova
  if (!/^#\/(rotina|ex)\//.test(location.hash)) edSnap = null; // saiu da edição: a próxima abre com cópia nova
  syncWelcome();
  refreshTheme();
  refreshSkin();
  syncAvatar();
  const path = location.hash.replace(/^#\//, '') || 'inicio';
  const cut = path.indexOf('/');
  const name = cut < 0 ? path : path.slice(0, cut);
  const arg = cut < 0 ? '' : path.slice(cut + 1);
  const key = name in routes ? name : 'inicio';
  const rx = `${key}/${arg}` === lastScreen ? RX.guarda(view) : null; // redesenho da mesma tela (filtro tocado): as fileiras que rolam de lado ficam onde estavam (30/11/2026)
  try {
    view.innerHTML = (key === 'recuperar' || key === 'resumo') && !opened(key) ? lockedScreen(key) : routes[key](decodeURIComponent(arg || ''));
    RX.devolve(view, rx);
    MP.pintar(view); // percurso do GPS: os pedaços do mapa entram depois (do aparelho ou da internet)
    if (semNome) { const inp = view.querySelector('[data-f=rname]'); if (inp?.dataset.id === semNome) inp.value = ''; else semNome = null; } // nome apagado continua apagado até a pessoa escrever ou sair
  } catch (err) {
    console.error('falha ao montar a tela', err);
    view.innerHTML = `<div class="card warnbox"><h2>Esta tela falhou</h2><p class="hint">${esc(String(err && err.message || err))}</p>
      <button class="btn block" data-action="go-home">Voltar ao Início</button>
      <button class="btn block outline" data-action="export">Exportar backup</button></div>`;
  }
  document.querySelectorAll('nav a').forEach((a) => { a.classList.toggle('on', a.dataset.r === navKey(key, arg || '')); a.classList.toggle('lock', !opened(a.dataset.r)); });
  $('#navdot').hidden = !st.active;
  applyRestLayout(); paintNavRest(); // o relógio de descanso muda (inteiro no Treino, recolhido no alto nas outras telas)
  document.body.classList.toggle('has-bar', !!$('.startbar'));
  document.body.classList.toggle('fit', !!$('.fitpage')); // tela feita para caber sem rolagem: sem a folga de baixo
  const mountP = mount3d();
  RD.afterRender(); // roda livre: monta a roda se há campo aberto
  topoFit(); // Início: o topo com a foto do cume no tamanho que sobrou na tela, e a trilha por cima
  CU.vivos(); // cume com o movimento do Premium: filtros na página e pausa fora da tela
  AR.marca(); // a tela troca de aba ao arrastar para o lado?
  if (key === 'subida') CU.pontos(view); // tela da subida: os pontos das semanas na trilha
  const fresh = ANIM_ON && `${key}/${arg}` !== lastScreen;
  animateEnter(`${key}/${arg}`);
  if (fresh && key === 'recuperar' && view.querySelector('.reclist')) recScan(mountP);
  N.keepAwake(!!st.active);
  N.appAberto(!!st.active, st.active?.name); // APK: notificação fixa com o app aberto, para o Android não congelar o app no segundo plano (28/11/2026)
  maybeTour(arg ? '' : key); // sub-telas (medição, exercício, foco de conquista) não têm tutorial
  webUpdPinta(); // versão nova na web: aparece quando o treino termina
}
function rerender() { const y = window.scrollY; render(); window.scrollTo(0, y); }

/** O que a tela de agora troca ao arrastar para o lado (js/arrasto.js; pedido do André, 24/11/2026), ou null. No Resumo é o período; nas outras, a aba. */
function swipeNow() {
  const [name, ...resto] = (location.hash.replace(/^#\//, '') || 'inicio').split('/'); const arg = decodeURIComponent(resto.join('/'));
  const fixa = (h) => { if (location.hash !== h) history.replaceState(null, '', h); render(); window.scrollTo(0, 0); };
  // html(k): a tela inteira como ficaria na aba k, montada sem trocar nada (28/11/2026: a aba vizinha entra junto com o dedo)
  const com = (set, get, k, fn) => { const antes = get(); set(k); try { return fn(); } finally { set(antes); } };
  if (name === 'resumo' && opened('resumo')) return { keys: ['day', 'week', 'month', 'all'], cur: sum.mode, go: (k) => { sum.mode = k; render(); }, html: (k) => com((v) => { sum.mode = v; }, () => sum.mode, k, () => routes.resumo('')) };
  if (name === 'conquistas') return { keys: CTABS.map(([k]) => k), cur: ctabOf(arg), go: (k) => { ui.ctab = k; persistUi(); fixa('#/conquistas'); }, html: (k) => com((v) => { ui.ctab = v; }, () => ui.ctab, k, () => routes.conquistas('')) };
  if (name === 'ajustes') return { keys: Object.keys(ATABS), cur: atab, go: (k) => { atab = k; fixa('#/ajustes'); }, html: (k) => com((v) => { atab = v; }, () => atab, k, () => routes.ajustes('')) };
  return null;
}

/* ---------- animação e descanso ---------- */

function restartAnim() {
  clearInterval(anim.timer);
  anim.timer = setInterval(() => {
    if (anim.paused) return;
    document.querySelectorAll('div.anim').forEach((el) => { // 2 quadros: alterna; 3 quadros (data-n): 1º, 2º, 3º e volta
      if (el.dataset.n !== '3') { el.classList.toggle('sb'); return; }
      const f = ((+el.dataset.f || 0) + 1) % 3; el.dataset.f = f; el.classList.toggle('sb', f > 0); el.classList.toggle('sc', f === 2);
    });
  }, anim.ms);
}

function startRest(sec) {
  rest = { end: Date.now() + sec * 1000, total: sec, cancelled: false };
  N.prepare();
  N.scheduleRest(rest.end);
  tick();
}

function startTabata({ work, rs, rounds }) {
  const now = Date.now();
  rest = { end: now + work * 1000, total: work, cancelled: false, tabata: { work, rs, rounds, round: 1, phase: 'work' }, lastBlip: -1 };
  N.prepare();
  N.scheduleRest(now + (rounds * work + (rounds - 1) * rs) * 1000);
  tick();
}

function adjustRest(d) {
  if (!rest || rest.tabata) return;
  rest.end += d * 1000;
  const left = Math.ceil((rest.end - Date.now()) / 1000);
  if (left <= 0) { rest = null; N.cancelRest(); N.alertEnd(); tick(); return; }
  rest.total = Math.max(rest.total + d, left);
  rest.cancelled = false;
  N.scheduleRest(rest.end);
  tick();
}

const restEl = () => $('#rest');
/** O relógio de descanso só aparece inteiro na tela Treino; nas outras fica recolhido (só o relógio) no alto. */
const onTreinoScreen = () => (location.hash.replace(/^#\//, '').split('/')[0] || 'inicio') === 'treino';
function applyRestLayout() {
  const el = restEl(); if (!el) return;
  const docked = !onTreinoScreen();
  el.classList.toggle('docked', docked);
  el.classList.toggle('mini', !!ui.restMini || docked);
  const mb = el.querySelector('.rmini'); if (mb) { mb.textContent = ui.restMini ? '▴' : '▾'; mb.setAttribute('aria-label', ui.restMini ? 'Expandir o relógio de descanso' : 'Recolher o relógio de descanso'); }
  if (docked) { el.classList.remove('moved'); el.style.left = el.style.top = el.style.right = el.style.bottom = ''; return; } // a posição arrastada só vale no Treino
  el.classList.toggle('moved', !!ui.restPos);
  if (!ui.restPos) { el.style.left = el.style.top = el.style.right = el.style.bottom = ''; return; }
  const w = el.offsetWidth || 300; const h = el.offsetHeight || 64;
  const x = Math.max(6, Math.min(window.innerWidth - w - 6, ui.restPos.x));
  const y = Math.max(6, Math.min(window.innerHeight - h - 6, ui.restPos.y));
  el.style.left = `${x}px`; el.style.top = `${y}px`; el.style.right = 'auto'; el.style.bottom = 'auto';
}
let restDrag = null;
document.addEventListener('pointerdown', (e) => {
  const el = restEl(); if (!el || el.hidden || el.classList.contains('docked') || !el.contains(e.target) || e.target.closest('button')) return;
  const r = el.getBoundingClientRect();
  restDrag = { dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false };
  el.setPointerCapture?.(e.pointerId);
});
document.addEventListener('pointermove', (e) => {
  if (!restDrag) return;
  restDrag.moved = true;
  ui.restPos = { x: e.clientX - restDrag.dx, y: e.clientY - restDrag.dy };
  applyRestLayout();
});
['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, () => { if (restDrag?.moved) persistUi(); restDrag = null; }));
document.addEventListener('dblclick', (e) => { const el = restEl(); if (el && !el.hidden && el.contains(e.target) && !e.target.closest('button')) { ui.restPos = null; persistUi(); applyRestLayout(); } });
window.addEventListener('resize', () => applyRestLayout());
document.addEventListener('click', (e) => { const el = restEl(); if (el && !el.hidden && el.classList.contains('docked') && el.contains(e.target)) location.hash = '#/treino'; }); // tocar no relógio recolhido volta ao Treino

/** Fora da tela Treino, a contagem do descanso aparece no lugar do nome do botão Treino (e tocar nele volta ao Treino). */
function paintNavRest() {
  const nr = $('#navrest'); const link = $('nav a[data-r=treino]'); if (!nr || !link) return;
  const on = !!rest && !onTreinoScreen() && !$('#rest')?.hidden;
  nr.hidden = !on; link.classList.toggle('resting', on); link.classList.toggle('urgent', on && !rest.tabata && rest.end - Date.now() <= 10000);
  nr.textContent = on ? mmss(Math.max(0, Math.ceil((rest.end - Date.now()) / 1000))) : '';
}

function tick() {
  const el = $('#rest');
  const visible = document.visibilityState === 'visible';
  if (rest?.tabata) { // troca de fases do tabata (com recuperação se a tela ficou apagada)
    const t = rest.tabata; let changed = false; let over = false;
    while (Date.now() >= rest.end) {
      if (t.phase === 'work') {
        if (t.round >= t.rounds) { over = true; break; }
        if (t.rs > 0) { t.phase = 'rest'; rest.total = t.rs; } else { t.round++; rest.total = t.work; }
      } else { t.round++; t.phase = 'work'; rest.total = t.work; }
      rest.end += rest.total * 1000; changed = true;
    }
    if (over) {
      const late = Date.now() - rest.end > 3000;
      rest = null; el.hidden = true; el.classList.remove('tbw', 'tbr');
      if (visible && !late) N.alertEnd();
    } else if (changed && visible) { N.blip(true); rest.lastBlip = -1; }
  }
  if (rest) {
    const left = Math.max(0, Math.ceil((rest.end - Date.now()) / 1000));
    if (rest.tabata) {
      const t = rest.tabata;
      if (visible && left <= 3 && left > 0 && rest.lastBlip !== left) { rest.lastBlip = left; N.blip(false); }
      el.classList.toggle('tbw', t.phase === 'work'); el.classList.toggle('tbr', t.phase === 'rest'); el.classList.remove('urgent');
      $('#rest small').textContent = `${t.phase === 'work' ? 'Trabalho' : 'Descanso'} ${t.round}/${t.rounds}`;
    } else {
      if (left <= 1 && visible && !rest.cancelled) { N.cancelRest(); rest.cancelled = true; } // o app avisa sozinho
      el.classList.remove('tbw', 'tbr'); el.classList.toggle('urgent', left <= 10);
      $('#rest small').textContent = 'Descanso';
    }
    if (!rest.tabata && left === 0) {
      const late = Date.now() - rest.end > 3000; // voltou depois do fim: a notificação já avisou
      rest = null; el.hidden = true;
      if (visible && !late) N.alertEnd();
    } else {
      if (el.hidden) { el.hidden = false; applyRestLayout(); }
      $('#restTime').textContent = mmss(left);
      $('#restRing').style.strokeDashoffset = String(125.66 * (1 - left / rest.total));
    }
  } else el.hidden = true;
  paintNavRest();
  const a = st.active;
  if (a) document.querySelectorAll('[data-elapsed]').forEach((n) => { n.textContent = hms(E.elapsedSec(a)); });
  if (a?.wod?.clock) WOD.tick(a, !!rest);
  // Recursos opcionais do treino (cronômetro da série e GPS): um erro neles não pode atrapalhar o relógio e o descanso acima.
  try { if (a) CR.paint(CR.tick(a)); } catch (e) { console.warn('cronômetro da série', e); } // cronômetros das séries (exercícios de tempo)
  try { GPS.sync(a); } catch (e) { console.warn('GPS', e); } // GPS dos km (também sem treino: desliga o serviço de localização)
}

/* ---------- ações ---------- */

/*
 * Pausa do treino com o cronômetro dos exercícios (01/12/2026, pedido do André: "Ao pausar o treino, o exercício com cronômetro
 * também tem que parar" e o ▶ do exercício com o treino pausado volta a contar o treino). Pausar para os cronômetros que estavam
 * correndo e marca cada um (s.pw); retomar volta a correr só esses.
 */
function pausaTreino(a, pausar, now = Date.now()) {
  if (!a || !!a.paused === pausar) return;
  const sets = a.entries.flatMap((en) => en.sets);
  if (pausar) {
    a.paused = true; a.pausedAt = now;
    for (const s of sets) if (!s.done && CR.isRunning(s)) { CR.toggle(s, now); s.pw = 1; }
  } else {
    a.pausedMs = (a.pausedMs || 0) + (now - (a.pausedAt || now)); a.paused = false; delete a.pausedAt;
    for (const s of sets) if (s.pw) { delete s.pw; if (!s.done && s.timer && !CR.isRunning(s)) CR.toggle(s, now); }
  }
}

function startWorkout(name, routineId, entries, extra = {}) {
  if (st.active) { trocarDeTreino(() => startWorkout(name, routineId, entries, extra)); return; } // rede de segurança: os toques que começam treino perguntam antes (INICIA)
  // planned: séries de trabalho do plano ao começar (base da nota do treino; exercício acrescentado depois não aumenta)
  const planned = entries.reduce((n, e) => n + SR.plannedCount(e.sets), 0); // o par D+E conta 1
  st.active = { id: S.uid(), name, routineId, start: Date.now(), paused: false, pausedMs: 0, entries, planned, ...extra };
  S.save(); rest = null; N.cancelRest(); N.prepare();
  location.hash = '#/treino';
  render();
}

function finish() {
  const a = st.active;
  if (!a.entries.some((e) => e.sets.some((x) => x.done))) {
    askApp('Descartar o treino?', 'Nenhuma série foi concluída.').then((ok) => { if (ok && st.active === a) { RT.remove(a.id); st.active = null; S.save(); render(); } });
    return;
  }
  if (WOD.skipsFinishCheck(a)) { // AMRAP: a rodada incompleta é normal, então não pergunta por séries faltando
    if (WOD.completedRounds(a) > 0) return finishOk('A rodada que ficou pela metade é normal no AMRAP e não conta.');
    askApp('Descartar o treino?', 'Nenhuma rodada completa: o AMRAP não conta XP nem entra no histórico.').then((ok) => { if (ok && st.active === a) { RT.remove(a.id); st.active = null; S.save(); render(); } });
    return;
  }
  const pend = a.entries.map((e) => ({ ex: BY_ID[e.ex], n: e.sets.filter((x) => !x.done && !x.warm && !x.skip).length })).filter((x) => x.n > 0);
  if (!pend.length) return finishOk('Você fez todas as séries.');
  const total = pend.reduce((n, x) => n + x.n, 0);
  openModal(`<h2>Finalizar sem terminar tudo?</h2>
    <p class="hint">Faltam <b>${total} série${total > 1 ? 's' : ''}</b> em ${pend.length} exercício${pend.length > 1 ? 's' : ''}. Séries não concluídas não entram no histórico.</p>
    <div class="plist">${pend.slice(0, 8).map((x) => `<div class="rorow">${x.ex ? thumb(x.ex) : ''}<span class="exinfo"><b>${esc(x.ex?.nome || '?')}</b><small class="muted">${x.n} série${x.n > 1 ? 's' : ''} por fazer</small></span></div>`).join('')}${pend.length > 8 ? `<p class="hint">e mais ${pend.length - 8}…</p>` : ''}</div>
    <div class="row gap2"><button class="btn primary grow" data-action="close">Voltar ao treino</button><button class="btn outline grow danger" data-action="finish-anyway">Finalizar assim mesmo</button></div>`);
}
/** Treino todo feito: pergunta mesmo assim antes de finalizar (pedido do André, 01/12/2026). O Finalizar usa o mesmo finish-anyway. */
function finishOk(txt) {
  openModal(`<h2>Finalizar o treino?</h2>
    <p class="hint">${txt} Depois de finalizar, o treino vai para o histórico e não volta a contar o tempo.</p>
    <div class="row gap2"><button class="btn outline grow" data-action="close">Voltar ao treino</button><button class="btn primary grow" data-action="finish-anyway">Finalizar</button></div>`);
}


let pendingRoutine = null;
let pendingRoutineSess = null; // id do treino a que a proposta de atualizar a rotina pertence
/** Dia da agenda (0 = segunda) que o treino que acabou de ser feito da rotina `rid` ocupou nesta semana; null se a rotina não está na agenda. */
const diaDoTreino = (rid) => weekPlan().slots.filter((x) => x.id === rid && x.done).pop()?.day ?? null;
/**
 * O treino `sess` vira uma rotina nova `name`, com os exercícios `items` (a sequência montada na hora): o treino passa a ser dela (nome no
 * resumo, histórico, semana e Treino) e `de` guarda a rotina de onde veio. `trocar`: o dia da agenda que o treino fez passa a ser a rotina nova.
 */
/** Nome que nenhuma rotina tem ainda: o próprio, ou com (2), (3)... */
function nomeLivreDeRotina(base) {
  const tem = (n) => st.routines.some((x) => x.name === n); if (!tem(base)) return base;
  let k = 2; while (tem(`${base} (${k})`)) k++; return `${base} (${k})`;
}
/** Cópia de uma rotina com id novo e nome sem repetir (Duplicar e Salvar como nova rotina ao sair da edição). */
function rotinaCopia(r, nome) {
  const { src, fav, arq, ...resto } = structuredClone(r);
  return { ...resto, id: S.uid(), name: nomeLivreDeRotina(nome), items: resto.items.map(({ pq, ...i }) => i) };
}
function rotinaNovaDoTreino(sess, baseId, items, name, trocar) {
  const nova = { id: S.uid(), name, items: items.map(({ pq, ...i }) => structuredClone(i)) }; st.routines.push(nova); // pq: carga de começo do plano da subida, que não vale para a rotina nova
  const dia = trocar && sess ? diaDoTreino(baseId) : null; // antes de religar o treino
  if (sess) { sess.de = sess.routineId || baseId; sess.name = name; sess.routineId = nova.id; }
  if (dia != null) st.agenda = AG.setDay(st.agenda, dia, nova.id);
  S.save(); toast(dia != null ? `Rotina "${name}" criada e posta em ${AG.DAY_NAMES[dia]}` : `Rotina "${name}" criada`);
  return nova;
}
/** Treino feito que mudou em relação à rotina (exercício a mais, a menos, trocado ou em outra ordem) e ainda não virou rotina nem atualizou a original: { id, text, items }, ou null. (01/12/2026, pedido do André) */
function modDoTreino(s) {
  if (!s?.mod || s.de) return null;
  const r = st.routines.find((x) => x.id === s.routineId);
  if (r && JSON.stringify(r.items.map((i) => i.ex)) === JSON.stringify(s.mod.items.map((i) => i.ex))) return null; // a rotina já tem esta sequência (Atualizar rotina)
  return s.mod;
}
const modBtn = (s) => (modDoTreino(s) ? `<button class="btn outline block modsave" data-action="mod-save" data-id="${s.id}">${ic('plus')}Salvar como rotina</button>` : '');
let finVolta = null; // { id, hash }: a janela de uma conquista foi aberta de dentro do card de conclusão do treino `id`; ao fechar, o card volta
let cumeFim = null; // { id, novo }: treino que acabou de terminar com cume por escolher (`novo`: a escolha veio deste treino). Não é guardado.
let pedFim = null; // { id, comum, premium }: o Wod que acabou de terminar deu escolha de pedra comum ou Premium (05/12/2026). Não é guardado.
/** Compara o treino feito com a rotina de origem e propõe a rotina atualizada (ordem, trocas, adições, remoções). */
function routineDiff(a) {
  const r = st.routines.find((x) => x.id === a.routineId); if (!r) return null;
  const now = a.entries.map((e) => e.ex); const was = r.items.map((i) => i.ex);
  if (JSON.stringify(now) === JSON.stringify(was)) return null;
  const added = now.filter((x) => !was.includes(x)); const removed = was.filter((x) => !now.includes(x));
  const items = a.entries.map((e) => r.items.find((i) => i.ex === e.ex) || { ex: e.ex, sets: Math.max(1, e.sets.filter((x) => !x.warm).length), min: e.min ?? 8, max: e.max ?? 12 });
  const parts = [];
  if (added.length) parts.push(`${added.length} exercício${added.length > 1 ? 's' : ''} novo${added.length > 1 ? 's' : ''}: ${added.map((x) => BY_ID[x]?.nome || x).join(', ')}`);
  if (removed.length) parts.push(`${removed.length} removido${removed.length > 1 ? 's' : ''}: ${removed.map((x) => BY_ID[x]?.nome || x).join(', ')}`);
  if (!added.length && !removed.length) parts.push('ordem dos exercícios alterada');
  return { id: r.id, name: r.name, items, text: parts.join(' · ') };
}

/** Fim do treino: o corpo 3D no mapa de calor do treino, com os músculos pulsando e uma volta lenta. Sem 3D (ou
 *  antes de ele montar), fica a miniatura 2D que pulsa. */
let fin3d = null; // { colors, pulse } enquanto o "Treino concluído" está aberto
/**
 * Mapa de calor de um treino feito, pelas regras do Músculos direcionados (26/11/2026; pedido do André em 27/11/2026: o avatar do fim do treino
 * seguia a regra antiga, só por séries): cada série pesa pelo RPE e a escala é o plano do treino (`fin.plan`; treino antigo, sem ele: as séries feitas).
 * Devolve { w (séries por músculo, para escolher a vista), inten (0 a 1 por músculo), colors }.
 */
function sessCalor(sess) {
  const w = E.muscleSets([sess], BY_ID);
  const inten = CA.intensidadesDoTreino(sess.entries, BY_ID, sess.fin?.plan || plannedByMuscle(sess));
  const itens = itensFeitos(sess.entries);
  return { w, inten, itens, colors: comRegioes(Object.fromEntries(Object.entries(inten).map(([m, v]) => [m, heatColor(v)])), inten, itens) };
}
function pulseHtml(sess, live = true) {
  const pm = P.pulseMuscles(sess, BY_ID);
  if (!pm.length) return '';
  if (live) lastPulse = { groups: pm, t: Date.now() };
  const { w, colors } = sessCalor(sess);
  fin3d = { colors, pulse: pm };
  return `<div class="pulsebox"><div class="fin3d" id="fin3d">${skThumb(BT.pickView(w), colors, { cls: 'pulse', label: 'Músculos trabalhados hoje' })}</div>
    <small class="muted">Trabalhados hoje: ${pm.slice(0, 4).map((m) => MUSCLES[m]).join(', ')}${pm.length > 4 ? ` e mais ${pm.length - 4}` : ''}</small></div>`;
}
function mountFin3d() {
  const el = $('#fin3d'); const cfg = fin3d;
  if (!el || !cfg) return;
  B3.attach(el, { colors: cfg.colors, side: 'front', skin: SK, pulse: cfg.pulse, onPick: () => {} }).then((ok) => {
    if (!ok || !el.isConnected) return;
    B3.setShape(null);
    el.dataset.spin = B3.spin(6000) ? 'on' : 'off';
  });
}

/** Comemoração ao fechar um exercício: a parte do corpo trabalhada, no mapa de calor e pulsando, com o XP, por ~2,8 s
 *  no alto da tela. Uma vez por exercício em cada treino (en.cel = séries de trabalho na hora); série nova depois
 *  disso mostra só o XP dela; desmarcar e marcar de novo não repete nada.
 *  Não bloqueia toques e não mexe no cronômetro de descanso (que fica embaixo). Em teste com o André. */
let burstT = 0;
function hideBurst() {
  const el = $('#burst'); clearTimeout(burstT); if (!el) return;
  el.hidden = true; el.classList.remove('go', 'mini'); el.innerHTML = ''; el.onclick = null;
}
/** Comemoração no alto da tela. A completa (não `mini`) fica `ms` e fecha com o OK ou com um toque nela. */
function showBurst(html, ms, mini = false) {
  const el = $('#burst'); if (!el) return;
  el.innerHTML = html; el.classList.toggle('mini', mini); el.style.setProperty('--bms', `${ms}ms`);
  el.onclick = mini ? null : hideBurst;
  el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  clearTimeout(burstT); burstT = setTimeout(hideBurst, ms);
}
/** O treino passou de G.XP_RULES.capB séries: avisa que daí em diante cada série rende menos, em vez de o XP cair sem explicação. */
const capNote = (entries) => (SR.treinoCount({ entries, ...(st.active?.wod?.xp === 2 ? { wod: { xp: 2 } } : {}) }) > G.XP_RULES.capB ? `<small class="btot capnote">Acima de ${G.XP_RULES.capB} séries no treino, cada série vale ${G.XP_RULES.setC} XP</small>` : '');
function exerciseBurst(en, si) {
  const ex = BY_ID[en.ex]; const entries = st.active.entries;
  const nWork = en.sets.filter((s) => !s.warm && !s.skip).length;
  if (en.cel) {
    if (nWork <= en.cel) return;
    en.cel = nWork; S.save(); // já comemorou neste treino: desmarcar e marcar de novo não repete; série extra mostra só o XP
    const { gain } = G.liveXP(entries, en, si, st.active?.wod);
    if (gain > 0) showBurst(`<div class="bchip"><b class="num-d">+${gain} XP</b> série extra</div>`, 2500, true);
    return;
  }
  const w = BT.muscleWeights([{ ex: en.ex, sets: 1 }], BY_ID); const k = BT.intensities(w);
  if (!ex || !Object.keys(k).length) return;
  en.cel = nWork; S.save();
  const { total, gain } = G.liveXP(entries, en, null, st.active?.wod);
  const rec = en.sets.some((s) => s.done && !s.warm && s.pr);
  const colors = comRegioes(Object.fromEntries(Object.entries(k).map(([m, v]) => [m, heatColor(v)])), k, [{ ex: en.ex, n: 1 }]);
  const names = Object.entries(k).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([m]) => MUSCLES[m]).join(' · ');
  showBurst(`${skThumb(BT.pickView(w), colors, { cls: 'pulse' })}
    <div class="bcap"><em>EXERCÍCIO CONCLUÍDO</em><b>${esc(ex.nome)}</b><small>${esc(names)}</small></div>
    ${gain > 0 ? `<div class="bxp"><b class="num-d">+${gain} XP</b>${rec ? '<span class="brec">★ Recorde</span>' : ''}</div>
    <small class="btot">Treino até agora: +${total} XP</small>` : ''}${capNote(entries)}
    <button class="bok" type="button">OK</button>`, 10000);
  navigator.vibrate?.(30);
  if (st.settings.celebrateSound !== false) N.chime();
}

function doFinish() {
  const a = st.active;
  WOD.beforeFinish(a); // AMRAP: só as rodadas completas valem para XP e nota
  pendingRoutine = a.wod ? null : routineDiff(a);
  const entries = a.entries.map(({ cel, ...e }) => ({ ...e, sets: e.sets.filter((s) => s.done).map((s) => (s.x ? { ...s, x: s.x.filter((m) => +m.r > 0) } : s)) })).filter((e) => e.sets.length);
  const gpsFeito = gpsExs({ id: a.id }); entries.forEach((e) => { if (gpsFeito.has(e.ex)) e.gps = true; }); // exercício com rota: tag GPS mesmo depois que a rota sair do aparelho (30/11/2026)
  const planAntes = plannedByMuscle(a); // a escala do mapa de calor do fim do treino é o plano inteiro (como no Músculos direcionados), mesmo que sobrem séries por fazer
  const goal = st.settings.weekGoal || 4;
  const wkCh = ensureChallenges(); // os desafios da semana já existem antes de contar este treino
  const before = xpAll(); const had = G.earnedIds(badgesNow(goal));
  const sess = { id: a.id, date: Date.now(), name: a.name, routineId: a.routineId, durationSec: E.elapsedSec(a), entries, ...(RT.has(a.id) ? { gps: true } : {}), ...(a.planned > 0 ? { planned: a.planned } : {}), ...(a.wod ? { wod: { rounds: a.wod.rounds, rest: a.wod.rest, ...WOD.sessionData(a) } } : {}) };
  if (sess.wod?.xp === 2) Object.assign(sess.wod, WOD.carimbos(sess, st.sessions, st.body?.profile?.sex)); // carimbos de meta e via, uma vez só, antes do XP e das badges (st.sessions ainda sem este treino)
  const tBefore = treinosNow(); const k0 = skinNow(); const cume0 = colecaoNow().pend; const ped0 = pedrasNow();
  st.sessions.push(sess); st.active = null; rest = null; N.cancelRest(); S.save();
  usoTreinou(); // a planilha do André marca que, nesta abertura, um treino foi finalizado (sem dado nenhum do treino)
  const unlocked = LOCKS_ON ? DB.newlyOpen(tBefore, treinosNow()) : [];
  const sets = entries.reduce((n, e) => n + SR.workCount(e.sets), 0);
  const after = xpAll(); const gain = after.total - before.total;
  const L0 = levelOf(before); const L1 = levelOf(after);
  // prêmios dos níveis alcançados neste treino: a aura mais alta e, no nível deles, os nomes de guerreiros
  const won = L1.level > L0.level ? Object.entries(P.levelPrizes()).filter(([n]) => +n > L0.level && +n <= L1.level).map(([, v]) => v) : [];
  const prize = won.length ? { aura: won.filter((x) => x.aura).pop()?.aura.name || '', names: won.some((x) => x.names) } : null;
  // acabamento pela frequência: este treino fechou a semana que faltava. O avatar não muda sozinho: "O App te dá o
  // direito de trocar de avatar e avisa. O usuário faz se quiser e quando quiser." (André, 21/11/2026)
  const k1 = skinNow(); const skinUp = k1.tier > k0.tier ? { id: k1.skin.id, nome: k1.skin.nome, weeks: k1.skin.weeks } : null;
  const bd = after.perSession.get(sess); const goalHit = after.goals.find((g) => g.session === sess);
  const newCh = CH.weekStatus(wkCh, st.sessions, BY_ID).filter((c) => c.ok && !before.ch.done.includes(c.id));
  const lines = [...bd.parts.filter((x) => x.xp > 0).map((x) => [x.label, x.detail, x.xp, '']),
    ...(goalHit ? [[`Meta da semana batida`, `${G.XP_RULES.goalPer} × ${goal} treinos`, goalHit.xp, 'chg']] : []),
    ...newCh.map((c) => [`Desafio ${CH.CH_LABEL[c.d]} concluído`, CH.challengeText(c, MUSCLES), c.xp, 'chg'])];
  const recs = bd.parts.find((x) => x.id === 'records')?.xp / G.XP_RULES.perRecord || 0;
  const fresh = badgesNow(goal).filter((b) => b.got && !had.has(b.id));
  const wk = G.weekProgress(st.sessions, goal);
  const via = VI.marcas(st.sessions).novas.get(sess); // marca nova nas Vias clássicas (só um clássico por treino)
  // resumo guardado no treino: o card de conclusão pode ser aberto de novo (resumo do treino, depois de compartilhar)
  sess.fin = { gain, lines, L0: { level: L0.level, pct: L0.pct }, L1: { level: L1.level, title: L1.title, pct: L1.pct, need: needText(L1) },
    prize, skin: skinUp, unlocked: unlocked.map((u) => ({ nome: u.nome, desc: u.desc })), recs,
    fresh: fresh.map((b) => ({ id: b.id, nome: b.nome, desc: b.desc })), wk: { done: wk.done, goal }, plan: planAntes,
    ...(via ? { via: { id: via.id, nome: CLS.acha(via.id)?.nome || via.id, marcas: via.marcas } } : {}) };
  // guarda como o treino ficou em relação à rotina: depois de fechar o card, o treino feito ainda pode virar rotina (Treino e resumo)
  if (pendingRoutine) sess.mod = { id: pendingRoutine.id, text: pendingRoutine.text, items: pendingRoutine.items.map(({ pq, ...i }) => structuredClone(i)) };
  pendingRoutineSess = pendingRoutine ? sess.id : null; S.save();
  const cume1 = colecaoNow().pend; cumeFim = cume1 > 0 ? { id: sess.id, novo: cume1 > cume0 } : null; // aviso no card de conclusão (André, 25/11/2026)
  { const p1 = pedrasNow(); const novas = p1.ped.novo.filter((k) => !ped0.ped.novo.includes(k)); // Premium que entraram sozinhas com este treino
    const comum = p1.pend > ped0.pend; const premium = p1.pendP > ped0.pendP || novas.length > 0;
    pedFim = comum || premium ? { id: sess.id, comum, premium } : null; } // aviso de pedra no card de conclusão (05/12/2026)
  location.hash = '#/treino'; render(); skinWatch();
  const medals = impactItems(sess.fin);
  if (!medals.length) { navigator.vibrate?.([60, 40, 60]); openFinCard(sess.id, true); return; }
  // badge ou nível novo: primeiro a medalha cai (tela treme, celular vibra); o resumo do treino abre quando ela sai
  IMP.show(medals, impOpts(() => openFinCard(sess.id, true)));
}

/**
 * Texto do prêmio de nível guardado no treino (`fin.prize`): "a aura verde", "a aura laranja e os nomes de guerreiros".
 * Treinos de antes de 21/11/2026 guardaram também um acabamento, que hoje não é prêmio de nível e fica de fora.
 */
const prizeText = (p) => (!p ? '' : [p.aura ? `a aura ${p.aura}` : '', p.names ? `os nomes de ${guerreiros()}` : ''].filter(Boolean).join(' e '));
/** Acabamento novo guardado no treino (`fin.skin`), como objeto de P.SKINS. */
const finSkin = (f) => (f.skin && Object.hasOwn(P.SKINS, f.skin.id) ? P.SKINS[f.skin.id] : null);
/** Linha de ação do acabamento novo no resumo do treino: já em uso, botão para usar, ou nada (se você já o perdeu). */
const finSkinUse = (sk) => (SK.id === sk.id ? '<small class="acc">Em uso no avatar</small>' : P.unlockedSkins(skinNow().tier).includes(sk.id) ? `<button class="linkbtn inl" data-action="skin-use" data-k="${sk.id}">Usar no avatar${ic('right')}</button>` : '');

/**
 * Medalhas da comemoração de peso de um treino (`sess.fin`): o acabamento novo do avatar, o nível novo e as badges novas
 * da mais rara para a mais comum. No máximo 3 na fila; o resto é citado na última e continua no resumo do treino.
 */
/** Opções comuns da comemoração: o baque (som e vibração) e o botão Compartilhar (a medalha continua na tela, por baixo da folha). */
const MEDAL_MS = navigator.webdriver && !location.search.includes('baque=1') ? 6000 : 0; // 0 = fica até o OK (uso real); nos testes automáticos sai sozinha, como antes
const impOpts = (onDone) => ({ ms: MEDAL_MS, onHit: () => N.thud(st.settings.celebrateSound !== false), onDone, shareIcon: ic('share'),
  onShare: (it) => { if (it?.share?.badge) actions['share-badge']({ dataset: { id: it.share.badge } }); else if (it?.share?.nivel) actions['share-level'](); } });
function impactItems(f) {
  const out = []; const sk = finSkin(f);
  if (sk) out.push({ art: BA.skinSvg(sk, { size: 240 }), kicker: 'Acabamento liberado', nome: esc(sk.nome), desc: `${cap(semTxt(sk.weeks))} seguidas de treino. Ele é seu: use no avatar quando quiser, pelo resumo do treino ou em Nível e conquistas.` });
  if (f.L1.level > f.L0.level) out.push({ art: BA.levelSvg(f.L1.level, { size: 240 }), kicker: 'Nível novo', nome: esc(f.L1.title), share: { nivel: true }, desc: prizeText(f.prize) ? `Nível ${f.L1.level}. Liberou ${esc(prizeText(f.prize))}.` : `Você subiu do nível ${f.L0.level} para o ${f.L1.level}.` });
  if (f.via?.marcas?.length) { // uma medalha por treino, na maior marca nova; as outras vão no texto (04/12/2026)
    const n = f.via.marcas.length; const max = Math.max(...f.via.marcas);
    out.push({ art: BA.viaSvg(max, { size: 240 }), kicker: 'Via clássica', nome: esc(`${f.via.nome} · ${VI.MARCAS[max]}`),
      desc: n > 1 ? `${VI.marcasTxt(f.via.marcas)} de uma vez: +${G.XP_RULES.viaMarca * n} XP.` : `Marca nova: +${G.XP_RULES.viaMarca} XP.` });
  }
  const novas = (f.fresh || []).map((x) => BD.CATALOG.find((b) => b.id === x.id)).filter(Boolean).sort((a, b) => b.tier - a.tier);
  for (const b of novas) out.push({ art: BA.badgeSvg(b, { size: 240 }), kicker: `Nova badge · ${b.tierNome}`, nome: esc(b.nome), share: { badge: b.id }, desc: esc(cap(b.desc)) });
  const MAX = 3; const resto = out.length - MAX; const fila = out.slice(0, MAX);
  if (resto > 0) fila[MAX - 1].extra = `E mais ${resto} conquista${resto > 1 ? 's' : ''} no resumo do treino.`;
  return fila;
}

/**
 * Aviso de pedra no card de conclusão (05/12/2026, spec das Pedras do Wod §3), como o do cume: a miniatura da 1ª opção e o botão
 * Escolher (`pedra-tour`). Só enquanto a escolha está em aberto; a comum vem primeiro, a Premium fica para a aba Cumes. Premium que
 * entrou sozinha (os limites cobriram todas as que faltavam): o botão abre a janela dela.
 */
function pedraFimHtml(pf) {
  const { ped, pend, pendP } = pedrasNow(); let k; let t; let sm; let dt = '';
  if (pf.comum && pend > 0) { k = ped.oferta?.[0]; t = 'Você ganhou uma escolha de pedra'; sm = `O app mostra ${PE.REGRAS.opcoes} pedras e você fica com 1.`; }
  else if (pf.premium && pendP > 0) { k = PE.PREMIUM.find((x) => !ped.tem.includes(x)); t = 'Pedra Premium liberada'; sm = 'Escolha entre as Premium que faltam.'; dt = ' data-p="1"'; }
  else if (pf.premium && ped.novo.length) { k = ped.novo[0]; t = 'Pedra Premium liberada'; sm = 'Veio das Vias clássicas.'; dt = ` data-k="${k}"`; }
  else return '';
  return `<div class="fmup fmcume fmped">${k ? `<span class="fmcf">${CU.palco(k, { mini: true })}</span>` : ''}<span class="grow"><b class="up">${t}</b>
      <small>${sm}</small></span><button class="btn primary small" data-action="pedra-tour"${dt}>${dt.includes("data-k") ? "Ver" : "Escolher"}</button></div>`;
}
/** Tela de "Treino concluído", montada do resumo guardado no treino (sess.fin). `live`: agora mesmo (o corpo pulsa). */
function finCardHtml(sess, live) {
  const f = sess.fin; const up = f.L1.level > f.L0.level;
  const sets = SR.sessionWorkCount(sess);
  const nb = (f.fresh || []).length; const falta = Math.max(0, f.wk.goal - f.wk.done); const wkOk = falta === 0;
  const vmax = f.via?.marcas?.length ? Math.max(...f.via.marcas) : 0; // marca nova nas Vias clássicas (a maior)
  const cf = cumeFim?.id === sess.id && colecaoNow().pend > 0 ? cumeFim : null; const cfk = cf ? colecaoNow().col.oferta?.[0] : null;
  const pf = pedFim?.id === sess.id ? pedraFimHtml(pedFim) : '';
  const tiles = [[mmss(sess.durationSec), 'duração'], [SR.fmtSets(sets), 'séries'], [kfmt(sessionVolume(sess)), 'kg de volume'],
    ...(f.recs ? [[String(f.recs), f.recs > 1 ? 'recordes' : 'recorde', 'gold']] : [])];
  // ASCENT 1.0: tela cheia, na ordem do briefing (confirmação, XP e nível, números reais, conquistas, de onde veio o XP, ações fixas)
  return `<div class="celebrate fim${live ? ' live' : ''}" data-fin="${esc(sess.id)}">
    <header class="fmhead"><span class="fmchk">${ic('check')}</span><small class="kicker">Treino concluído</small>
      <h2>${esc(sess.name || 'Treino')}</h2><small class="muted">${cap(new Date(sess.date).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }))}</small></header>
    <div class="fmxp"><div class="xpgain">+${f.gain} XP</div>
      <div class="fmlvl"><b>Nível ${f.L1.level} · ${f.L1.title}</b><small class="muted">${up ? `Subiu do nível ${f.L0.level}` : `Para o ${f.L1.level + 1}, ${f.L1.need}`}</small></div>
      <div class="xpbar big" style="--from:${up ? 0 : Math.round(f.L0.pct * 100)}%;--to:${Math.round(f.L1.pct * 100)}%"><i></i></div></div>
    ${cf ? `<div class="fmup fmcume">${cfk ? `<span class="fmcf">${CU.palco(cfk, { mini: true })}</span>` : ''}<span class="grow"><b class="up">${cf.novo ? 'Você ganhou uma escolha de cume' : 'Um cume espera a sua escolha'}</b>
      <small>O app mostra ${COL.REGRAS.opcoes} cumes e você fica com 1.</small></span><button class="btn primary small" data-action="cume-tour">Escolher</button></div>` : ''}${pf}
    ${up ? `<div class="fmup"><span class="bi">${BA.levelSvg(f.L1.level, { size: 56 })}</span><span class="grow"><b class="up">Nível ${f.L1.level}: ${f.L1.title}</b>
      <small>${prizeText(f.prize) ? `Liberou ${esc(prizeText(f.prize))}.` : 'Você subiu de nível.'}</small>
      <span class="row gap2">${f.prize?.aura ? `<button class="linkbtn inl" data-action="go-badge" data-id="avatar">Ver no corpo${ic('right')}</button>` : ''}<button class="linkbtn inl" data-action="share-level">${ic('share')}Compartilhar</button></span></span></div>` : ''}
    ${finSkin(f) ? `<div class="fmup fmsk"><span class="bi">${BA.skinSvg(finSkin(f), { size: 56 })}</span><span class="grow"><b class="up">Acabamento liberado: ${finSkin(f).nome}</b>
      <small>${cap(semTxt(finSkin(f).weeks))} seguidas de treino. A troca é sua: use quando quiser.</small>
      <span class="row gap2">${finSkinUse(finSkin(f))}<button class="linkbtn inl" data-action="go-badge" data-id="avatar">Ver no corpo${ic('right')}</button></span></span></div>` : ''}
    ${(f.unlocked || []).map((u) => `<p class="sug good unl">${lockIco}<span><b>Liberou: ${u.nome}!</b> ${cap(u.desc)}.</span></p>`).join('')}
    <div class="stats fmstats${tiles.length > 3 ? ' c4' : ''}">${tiles.map(([v, l, c]) => `<div class="stat ${c || ''}"><b>${v}</b><small>${l}</small></div>`).join('')}</div>
    ${WOD.resultHtml(sess, st.sessions)}
    ${vmax ? `<p class="sug good fmvia"><span class="viamed">${BA.viaSvg(vmax, { size: 28 })}</span><span>Via clássica: <b>${esc(f.via.nome)} · ${VI.MARCAS[vmax]}</b></span></p>` : ''}
    ${nb ? `<div class="newbadges"><h3 class="sechead">Nova${nb > 1 ? 's' : ''} conquista${nb > 1 ? 's' : ''}</h3>${f.fresh.map((b) => `<button class="nb" data-action="fin-badge" data-id="${b.id}" data-fin="${esc(sess.id)}"><span class="bi">${finIcon(b)}</span><span class="grow"><b>${b.nome}</b><small class="muted">${cap(b.desc)}</small></span>${ic('right')}</button>`).join('')}</div>` : ''}
    <div class="fmwk ${wkOk ? 'ok' : ''}"><span class="grow"><b>Meta da semana</b><small class="muted">${wkOk ? 'Batida!' : `Falta${falta > 1 ? 'm' : ''} ${falta} treino${falta > 1 ? 's' : ''}`}</small></span>
      <span class="fmdots">${Array.from({ length: Math.min(f.wk.goal, 7) }, (_, i) => `<i class="${i < f.wk.done ? 'on' : ''}"></i>`).join('')}</span><b class="num-d">${f.wk.done}/${f.wk.goal}</b></div>
    <h3 class="sechead">De onde veio o XP</h3>
    <table class="xptab">${f.lines.map(([l, d, v, c]) => `<tr class="${c}"><td>${c ? ic(c && l.startsWith('Meta') ? 'target' : 'bolt') : ''}${esc(l)}<small class="muted">${esc(d)}</small></td><td class="num-d">+${Math.round(v)}</td></tr>`).join('')}</table>
    <button class="linkbtn" data-action="go-badge" data-id="xp">Como funcionam o XP, os níveis e os desafios${ic('right')}</button>
    ${pulseHtml(sess, live)}
    ${pendingRoutine && pendingRoutineSess === sess.id ? `<div class="rupdate"><b>Atualizar a rotina "${esc(pendingRoutine.name)}"?</b><small class="muted">Você mudou este treino: ${esc(pendingRoutine.text)}. Os próximos treinos usariam a nova versão.</small>
      <div class="row gap2"><button class="btn primary grow" data-action="routine-update">Atualizar rotina</button><button class="btn outline grow" data-action="routine-keep">Manter Original</button></div>
      <button class="btn ghost block" data-action="routine-new">${ic('plus')}Salvar com outro nome</button></div>` : ''}
    <div class="fmacts"><button class="btn outline grow" data-action="share-sess" data-id="${sess.id}" data-gain="${f.gain}" data-back="1">${ic('share')}Compartilhar</button>
      <button class="btn grow fmok" data-action="close">Concluir</button></div></div>`;
}

/** Abre o card de conclusão de um treino que tem o resumo guardado. Devolve false se não houver. */
function openFinCard(id, live = false) {
  const sess = st.sessions.find((x) => x.id === id); if (!sess?.fin) return false;
  openModal(finCardHtml(sess, live)); mountFin3d();
  return true;
}

function addExerciseToActive(id) {
  st.active.entries.push(st.active.wod ? WOD.newActiveEntry(id, st.active) : newEntryU(id, 3, ...goalReps(id)));
  S.save(); toast(`${BY_ID[id].nome} adicionado`);
}

/* ---------- compartilhar: imagens para outras pessoas e arquivo .academinha (treino e rotina) ---------- */
// As imagens nunca levam medidas nem peso do corpo. O arquivo não leva datas, RPE, anotações nem pino.

const wdate = (t) => new Date(t).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'short' }).replace('.', '');
const dur = (sec) => (sec >= 3600 ? `${Math.floor(sec / 3600)}h${String(Math.floor((sec % 3600) / 60)).padStart(2, '0')}` : mmss(sec));
const levelFoot = () => { const L = levelOf(); return `Nível ${L.level} · ${L.title}`; };
const workSets = (s) => s.entries.reduce((n, e) => n + SR.workCount(e.sets.map((x) => (x.done === false ? x : { ...x, done: true }))), 0);
const heatBody = (w, inten = BT.intensities(w), itens = []) => ({ view: BT.pickView(w), colors: comRegioes(Object.fromEntries(Object.entries(inten).map(([m, v]) => [m, heatColor(v)])), inten, itens), skin: SK.id });
// Treino e resumo (pedido do André, 15/11/2026): avatar 3D de verdade, inteiro e girado 45°, com o mapa de calor das
// séries, ao lado do gráfico aranha dos grupos (sem números). Sem WebGL, o cartão usa o corpo das miniaturas (body).
const AVATAR_YAW = -Math.PI / 4;
const groupSets = (sets) => Object.fromEntries(Object.entries(GROUPS).map(([g, ms]) => [g, ms.reduce((acc, m) => acc + (sets[m] || 0), 0)]));
/**
 * Recorde e rotina (pedido do André, 15/11/2026): o mesmo avatar 3D dos outros cartões, em boa resolução, com o mapa de
 * calor do assunto (não mais a cor do tema), de frente ou de costas conforme os músculos. Sem WebGL, usa `body`.
 */
const FIG_YAW = Math.PI / 10;
function figureParts(w, itens) {
  const body = heatBody(w, undefined, itens); const back = body.view[0] === 'b';
  return { body, figure: { snap: () => B3.snapshot({ w: 800, h: 1100, colors: body.colors, glow: null, yaw: back ? Math.PI - FIG_YAW : FIG_YAW }) } };
}
function avatarParts(sets, inten, itens) {
  const body = heatBody(sets, inten, itens);
  return { body, radar: groupSets(sets), avatar: { snap: () => B3.snapshot({ w: 800, h: 1100, colors: body.colors, glow: null, yaw: AVATAR_YAW }) } };
}

/** Exercícios do treino que bateram recorde (comparado com os treinos anteriores). */
function sessionRecordNames(sess) {
  const prev = st.sessions.filter((s) => s.date < sess.date && s !== sess);
  return sess.entries.filter((en) => {
    const time = G.objOf(en, BY_ID[en.ex]) || false;
    const best = G.recordBest(prev.flatMap((s) => s.entries.filter((e) => e.ex === en.ex).flatMap((e) => e.sets)), !!time);
    return en.sets.some((x) => x.done !== false && !x.warm && G.beatsRecord(best, x, time));
  }).map((en) => BY_ID[en.ex]?.nome).filter(Boolean);
}

/** Melhor marca do exercício: { label, date, detail }. Carga pelo 1RM estimado; sem carga, repetições; tempo, segundos. */
function bestMark(exId) {
  const time = !!BY_ID[exId]?.time; let best = null;
  for (const h of [...historyOf(exId)].reverse()) for (const x of h.sets) {
    const w = +x.w || 0; const r = +x.r || 0;
    const score = time ? [0, r] : w > 0 ? [2, G.recordBest([x]).load] : [1, r];
    if (!best || score[0] > best.score[0] || (score[0] === best.score[0] && score[1] > best.score[1])) best = { score, w, r, date: h.date };
  }
  if (!best) return null;
  const label = time ? mmss(best.r) : best.w > 0 ? `${fmt(best.w)} kg × ${best.r}` : `${best.r} repetições`;
  const detail = !time && best.w > 0 ? `1RM estimado: ${fmt(Math.round(best.score[1] * 10) / 10)} kg` : time ? 'melhor tempo' : 'sem carga';
  return { label, date: best.date, detail };
}

/**
 * A subida até `ate` pelos treinos `ss` (cards de conquista e de nível): XP, nível, treinos que contam, semanas desde
 * o primeiro treino (0 sem treino) e o dia dele ("24 de setembro"; '' sem treino).
 */
function subidaAte(ss, ate) {
  const all = xpAll(ss); const L = levelOf(all); const n = all.treinos;
  const first = ss.reduce((m, s) => Math.min(m, s.date), Infinity);
  const wks = Number.isFinite(first) ? Math.max(1, Math.ceil((ate - first + 1) / (7 * DAY))) : 0;
  const desde = Number.isFinite(first) ? new Date(first).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }) : '';
  return { all, L, n, wks, desde };
}

const SHARE_CARDS = {
  treino(sess, gain) {
    const xp = gain ?? xpAll().perSession.get(sess)?.total ?? 0;
    const recs = sessionRecordNames(sess);
    return { kicker: `Treino concluído · ${wdate(sess.date)}`, title: sess.name || 'Treino',
      stats: [[dur(sess.durationSec || 0), 'duração'], [SR.fmtSets(workSets(sess)), 'séries'], [kfmt(sessionVolume(sess)), 'kg'], [`+${xp}`, 'XP', true]],
      note: recs.length ? `★ Recorde ${recs.length > 1 ? 'em' : 'no'} ${recs.slice(0, 3).join(', ')}${recs.length > 3 ? ` e mais ${recs.length - 3}` : ''}` : '',
      ...avatarParts(...((h) => [h.w, h.inten, h.itens])(sessCalor(sess))), foot: levelFoot() };
  },
  /** Percurso do GPS sobre o mapa (30/11/2026, pedido do André): mapa grande, km, tempo andando, ritmo e XP. */
  percurso(sess, route) {
    const xp = xpAll().perSession.get(sess)?.total ?? 0; const km = GX.distanceM(route) / 1000;
    let seg = 0; for (const b of route.blocks) for (const s of b.segs) if (s.length > 1) seg += s[s.length - 1][2] - s[0][2];
    const p = km >= 0.05 && seg > 0 ? Math.round(seg / km) : 0; const ritmo = p ? `${Math.floor(p / 60)}:${String(p % 60).padStart(2, '0')}` : '–';
    return { kicker: `Percurso · ${wdate(sess.date)}`, title: sess.name || 'Treino',
      stats: [[fmt(Math.round(km * 100) / 100), 'km'], [dur(seg || sess.durationSec || 0), 'tempo'], [ritmo, 'min/km'], [`+${xp}`, 'XP', true]],
      mapa: { prep: (w, h) => MP.preparar(route, w, h, { estilo: route.vista?.estilo || mapaEstilo() }), draw: (ctx, prep, x, y, w, h, o) => MP.desenhar(ctx, prep, x, y, w, h, o) }, foot: levelFoot() };
  },
  /** Tudo o que aparece no card de conclusão (XP por item, nível, conquistas, meta da semana), numa imagem mais alta. */
  treinoCompleto(sess) {
    const f = sess.fin; const base = SHARE_CARDS.treino(sess, f.gain); const up = f.L1.level > f.L0.level;
    return { ...base, full: { gain: f.gain, lines: f.lines.map(([a, b, v]) => ({ a, b, v: Math.round(v) })),
      level: { text: `Nível ${f.L1.level} · ${f.L1.title}`, sub: up ? `Subiu do nível ${f.L0.level} para o ${f.L1.level}` : `Para o nível ${f.L1.level + 1}, ${f.L1.need}`, to: f.L1.pct },
      prize: [finSkin(f) ? `Acabamento liberado: ${finSkin(f).nome}` : '', prizeText(f.prize) ? `Liberou ${prizeText(f.prize)}` : ''].filter(Boolean).join(' · '),
      badges: (f.fresh || []).map((b) => ({ icon: b.icon || '◆', nome: b.nome })),
      goal: `Meta da semana: ${f.wk.done}/${f.wk.goal} treinos${f.wk.done >= f.wk.goal ? ' (batida!)' : ''}` } };
  },
  rotina(r) {
    const items = r.items.filter((i) => BY_ID[i.ex]);
    return { kicker: `Rotina · ${items.length} exercício${items.length === 1 ? '' : 's'}`, title: r.name,
      list: items.map((it) => ({ a: BY_ID[it.ex].nome, b: `${qtdTxt(r.wod, it, BY_ID[it.ex])}${it.plan ? planText(it.plan) : ''}` })),
      ...figureParts(BT.muscleWeights(items, BY_ID), items.map((it) => ({ ex: it.ex, n: Math.max(1, +it.sets || 1) }))), foot: 'peça o arquivo para treinar igual' };
  },
  /** Cartão da subida (etapa 3): a trilha no cume em uso, as bandeiras e o resumo do plano. */
  subida() {
    const p = subidaNow(); const s = st.subida; const who = callName(st.body?.profile || {}); const goal = st.settings.weekGoal || 4;
    const f = s.fases && s.fases.adaptacao + s.fases.progressao + s.fases.leve === p.W ? s.fases : { adaptacao: 0, progressao: p.W, leve: 0 };
    const css = getComputedStyle(document.documentElement);
    return { center: true, kicker: `${p.noCume ? 'Cume alcançado' : 'Minha subida'}${GOALS[s.resp.goal] ? ` · ${GOALS[s.resp.goal]}` : ''}`,
      art: CU.avulsa(f, { cena: cumeEmUso(), feitas: p.feitas, accent: css.getPropertyValue('--accent').trim() || undefined }), artSize: [960, 372],
      title: p.noCume ? `${who || 'Eu'} no cume` : who ? `A subida de ${who}` : 'Minha subida',
      sub: p.noCume ? `${p.W} bandeiras em ${p.levou} semanas · ${goal} treino${goal === 1 ? '' : 's'} por semana` : `${p.feitas} de ${p.W} bandeiras · ${subidaOnde(p)} · ${goal} treino${goal === 1 ? '' : 's'} por semana`,
      note: p.maior > 1 ? `Maior sequência: ${p.maior} semanas com a meta batida` : '', foot: levelFoot() };
  },
  /** Conquista (28/11/2026, pedido do André): a badge grande e a subida até ela (treinos, XP, nível e desde quando). */
  conquista(b, date) {
    // a subida até a conquista: treinos, XP e nível no dia em que ela veio (para uma badge antiga, os números de então)
    const ate = date || Date.now(); const { all, L, n, wks, desde } = subidaAte(st.sessions.filter((s) => s.date <= ate), ate);
    const since = !wks ? '' : n <= 1 ? 'Logo no primeiro treino' : `Em ${wks} semana${wks === 1 ? '' : 's'} de treino, desde ${desde}`;
    const serie = serieOf(b.id);
    return { trophy: { color: BA.FINISH[b.tier]?.a, rank: [b.tierNome, serie?.nome].filter(Boolean).join(' · '),
      journey: [[n.toLocaleString('pt-BR'), n === 1 ? 'treino' : 'treinos'], [all.total.toLocaleString('pt-BR'), 'XP', true], [`Nível ${L.level}`, L.title]], since },
    kicker: date ? `Nova conquista · ${longDate(date)}` : 'Nova conquista', art: BA.badgeSvg(b, { size: 560, standalone: true }), title: b.nome, sub: b.desc, foot: 'Venha subir também' };
  },
  /** Nível (04/12/2026, pedido do André): como a conquista, com a medalha do nível, a aura, o que ele liberou e a subida até aqui. */
  nivel() {
    const { all, L, n, wks, desde } = subidaAte(st.sessions, Date.now()); const aura = P.auraOf(L.level);
    const pz = P.levelPrizes()[L.level]; const lib = prizeText(pz && { aura: pz.aura?.name || '', names: !!pz.names });
    return { trophy: { color: BA.FINISH[4].a, rank: `Nível ${L.level}${aura.tier ? ` · Aura ${aura.name}` : ''}`,
      journey: [[n.toLocaleString('pt-BR'), n === 1 ? 'treino' : 'treinos'], [all.total.toLocaleString('pt-BR'), 'XP', true], [String(wks), wks === 1 ? 'semana' : 'semanas']],
      since: desde ? `Desde ${desde}` : '' },
    kicker: 'Nível alcançado', art: BA.levelSvg(L.level, { size: 560, standalone: true }), title: L.title, sub: lib ? `Liberou ${lib}.` : '', foot: 'Venha subir também' };
  },
  desafios() {
    const wk = ensureChallenges(); const list = CH.weekStatus(wk, st.sessions, BY_ID); const ok = list.filter((c) => c.ok);
    const f = (t) => new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');
    return { kicker: `Desafios da semana · ${f(wk.w0)} a ${f(wk.w0 + 6 * DAY)}`, title: `${ok.length} de ${list.length} concluídos`,
      list: list.map((c) => ({ tag: { text: CH.CH_LABEL[c.d], color: SC.DIF_COLORS[c.d] }, a: CH.challengeText(c, MUSCLES), b: `+${c.xp} XP`, ok: c.ok })),
      foot: `+${ok.reduce((n, c) => n + c.xp, 0)} XP · ${levelFoot()}` };
  },
  resumo() {
    const [a, b] = periodRange(sum.mode, sum.ref); const ss = st.sessions.filter((s) => s.date >= a && s.date < b);
    const days = new Set(ss.map((s) => new Date(s.date).toDateString())).size;
    const min = Math.round(ss.reduce((n, s) => n + (s.durationSec || 0), 0) / 60);
    const what = { day: 'do dia', week: 'da semana', month: 'do mês', all: 'total' }[sum.mode];
    return { kicker: `Resumo ${what} · ${periodLabel(sum.mode, sum.ref)}`, title: `${ss.length} treino${ss.length === 1 ? '' : 's'}`,
      stats: [[kfmt(ss.reduce((n, s) => n + sessionVolume(s), 0)), 'kg'], [SR.fmtSets(ss.reduce((n, s) => n + workSets(s), 0)), 'séries'], [days, days === 1 ? 'dia' : 'dias'], [min >= 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}` : `${min}min`, 'treinando']],
      ...avatarParts(E.muscleSets(ss, BY_ID), undefined, itensSeries(ss)), foot: levelFoot() };
  },
  /** Um recorde específico (popup do Início, 15/11/2026): a marca, a série que a deu e a anterior. */
  recordeDe(x) {
    const e = BY_ID[x.ex]; const r = recInfo(x);
    const w = Object.fromEntries(E.workingPercents(e).map((m) => [m.m, m.pct]));
    return { kicker: `${r.what} · ${longDate(x.date)}`, title: e.nome, big: r.big, note: [x.kind === 'load' ? '1RM estimado' : '', r.serie, r.before ? `antes ${r.before.replace(' (1RM estimado)', '')}` : ''].filter(Boolean).join(' · '), ...figureParts(w, [{ ex: e.id, n: 1 }]), foot: levelFoot() };
  },
  recorde(exId) {
    const e = BY_ID[exId]; const m = bestMark(exId);
    const w = Object.fromEntries(E.workingPercents(e).map((r) => [r.m, r.pct]));
    return { kicker: `Recorde pessoal · ${longDate(m.date)}`, title: e.nome, big: m.label, note: m.detail, ...figureParts(w, [{ ex: e.id, n: 1 }]), foot: levelFoot() };
  },
};

let shareCtx = null;
// Arrastar a prévia para o lado troca o tipo de card, na ordem das abas: Resumido, Completo e (com GPS) Percurso.
// 30/11/2026 (pedido do André): como nas abas do app (js/arrasto.js), a imagem vizinha vem junto com o dedo, colada na de
// agora (.shghost, montada no começo do arraste); passando de SH_GO as duas terminam o caminho e a vizinha fica no lugar;
// antes disso as duas voltam. Na ponta não há vizinha: a imagem anda pouco (resistência) e volta.
const SH_GO = 70; const SH_GAP = 16; const SH_MS = 220;
let shSwipe = null; let shBusy = false;
/** Tipos de card desta folha, na ordem das abas. */
const shKeys = (c = shareCtx) => (c ? ['short', ...(c.full ? ['full'] : []), ...(c.mapa ? ['mapa'] : [])] : []);
/** Para onde o arraste leva (dx < 0: a aba da direita); null na ponta. */
const shTo = (dx) => { const k = shKeys(); const i = k.indexOf(shareCtx?.mode); return i < 0 ? null : k[i + (dx < 0 ? 1 : -1)] || null; };
const shPeek = (m) => document.querySelectorAll('#dlgbody .shseg button').forEach((b) => b.classList.toggle('peek', !!m && b.dataset.m === m && !b.classList.contains('on')));
const shCanvas = (c, m) => (m === 'full' ? c.canvasFull : m === 'mapa' ? c.canvasMapa : c.canvas);
/** Monta a imagem do tipo `m` uma vez só (a mesma promessa para quem pedir enquanto monta). */
function shMake(c, m) {
  const ja = shCanvas(c, m); if (ja) return Promise.resolve(ja);
  c.pend ||= {}; if (c.pend[m]) return c.pend[m];
  const make = m === 'full' ? c.full : m === 'mapa' ? c.mapa : () => c.card; if (!make) return Promise.reject(new Error('sem esse card'));
  c.pend[m] = SC.renderCard(make()).then((cv) => { if (m === 'full') c.canvasFull = cv; else if (m === 'mapa') c.canvasMapa = cv; else c.canvas = cv; return cv; })
    .finally(() => { delete c.pend[m]; });
  return c.pend[m];
}
/** A prévia de um tipo, na proporção da própria imagem (a dataURL fica guardada: a vizinha do arraste usa a mesma). */
const shImg = (c, m, cv) => `<img draggable="false" alt="Prévia da imagem" src="${((c.url ||= {})[m] ||= cv.toDataURL('image/jpeg', 0.85))}" style="aspect-ratio:${cv.width}/${cv.height}">`;
const shMain = () => $('#dlgbody .sprev > img');
/** Põe ao lado da imagem de agora a do tipo `m` (dir 1: à direita); se ainda não estiver montada, um aviso no lugar até ficar. */
function shGhost(g, m, dir) {
  if (g.ghost?.m === m) return; shDropGhost(g);
  const box = $('#dlgbody .sprev'); const img = shMain(); const c = shareCtx; if (!box || !img || !c) return;
  const el = document.createElement('div'); el.className = 'shghost'; el.setAttribute('aria-hidden', 'true');
  const cv = shCanvas(c, m); g.ghost = { el, m, dir, shift: 0 };
  el.innerHTML = cv ? shImg(c, m, cv) : `<div class="shwait"><span class="spin">${m === 'mapa' ? 'Montando o percurso…' : 'Montando o card…'}</span></div>`;
  shPlace(g, img, cv ? cv.width / cv.height : 1080 / 1350); box.append(el);
  if (!cv) shMake(c, m).then((v) => { if (g.ghost?.el === el && shareCtx === c) { el.innerHTML = shImg(c, m, v); const i = shMain(); if (i) shPlace(g, i, v.width / v.height); } }).catch(() => {});
}
/** Tamanho e lugar da vizinha: cabe na altura da imagem de agora (o Completo, mais alto, não cobre as abas) e fica colada a ela. */
function shPlace(g, img, ratio) {
  const w = Math.min(img.offsetWidth, img.offsetHeight * ratio); const dir = g.ghost.dir;
  const left = dir > 0 ? img.offsetLeft + img.offsetWidth + SH_GAP : img.offsetLeft - SH_GAP - w;
  g.ghost.el.style.left = `${left}px`; g.ghost.el.style.width = `${w}px`;
  g.ghost.shift = img.offsetLeft + img.offsetWidth / 2 - (left + w / 2); // quanto as duas andam até a vizinha ficar no centro
}
function shDropGhost(g) { g?.ghost?.el.remove(); if (g) g.ghost = null; }
/** Mexe a imagem de agora e a vizinha juntas (`ms`: com animação). */
function shMove(g, x, ms) {
  const img = shMain(); const tr = ms ? `transform ${ms}ms cubic-bezier(.2, .7, .3, 1)` : 'none';
  if (img) { img.style.transition = tr; img.style.transform = x ? `translateX(${x}px)` : ''; }
  if (g?.ghost) { g.ghost.el.style.transition = tr; g.ghost.el.style.transform = `translateY(-50%) translateX(${x}px)`; }
}
document.addEventListener('pointerdown', (e) => {
  shSwipe = !shBusy && shKeys().length > 1 && e.isPrimary !== false && e.target.closest?.('#dlgbody .sprev') && shMain() ? { x: e.clientX, y: e.clientY, on: false, ghost: null } : null;
  if (shSwipe) { document.querySelectorAll('#dlgbody .sprev .shghost').forEach((n) => n.remove()); /* a do arraste anterior, se ainda voltava */ const k = shKeys(); const i = k.indexOf(shareCtx.mode); [k[i - 1], k[i + 1]].forEach((m) => { if (m) shMake(shareCtx, m).catch(() => {}); }); } // as vizinhas já começam a ser montadas
});
document.addEventListener('pointermove', (e) => {
  const g = shSwipe; if (!g || !shareCtx) return;
  const dx = e.clientX - g.x; const dy = e.clientY - g.y;
  if (!g.on) { if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.5) g.on = true; else return; }
  const to = shTo(dx);
  if (to) shGhost(g, to, dx < 0 ? 1 : -1); else shDropGhost(g); // a vizinha do lado do arraste vem junto
  shMove(g, to ? dx : dx * 0.22, 0);
  shPeek(to && Math.abs(dx) >= SH_GO ? to : null); // a aba de destino acende quando o dedo já passou do ponto
});
const shEnd = (e, cancel) => {
  const g = shSwipe; shSwipe = null; if (!g || !g.on) return;
  const dx = cancel ? 0 : e.clientX - g.x; const img = shMain(); shPeek(null);
  const to = shTo(dx);
  if (!img || !shareCtx) { shDropGhost(g); return; }
  if (to && g.ghost?.m === to && Math.abs(dx) >= SH_GO) { // as duas terminam o caminho: a vizinha para onde estava a de agora
    shBusy = true; shMove(g, g.ghost.shift, SH_MS);
    setTimeout(() => { shBusy = false; shDropGhost(g); if (shareCtx) actions['share-mode']({ dataset: { m: to } }); }, SH_MS + 10);
  } else { shMove(g, 0, SH_MS); setTimeout(() => shDropGhost(g), SH_MS + 10); } // voltam ao lugar; um arraste novo pode começar já
};
document.addEventListener('pointerup', (e) => shEnd(e, false));
document.addEventListener('pointercancel', (e) => shEnd(e, true));
/** Folha de compartilhar: prévia da imagem e, para treino e rotina, o arquivo do Academinha. */
function openShare({ title, card, img, file, full = null, mapa = null, back = null }) {
  if (!opened('compartilhar')) { openModal(lockPopup('compartilhar')); return; }
  shBusy = false; shSwipe = null;
  shareCtx = { title, card, img, file, canvas: null, full, mapa, back, mode: 'short', canvasFull: null, canvasMapa: null }; // back: id do treino cujo card de conclusão reabre ao sair daqui
  openModal(`<h2>${esc(title)}</h2>${full || mapa ? `<div class="seg shseg" role="group" aria-label="Tipo do card"><button class="on" data-action="share-mode" data-m="short">Resumido</button>${full ? '<button data-action="share-mode" data-m="full">Completo</button>' : ''}${mapa ? '<button data-action="share-mode" data-m="mapa">Percurso</button>' : ''}</div>` : ''}<div class="sprev"><span class="spin">Montando a imagem…</span></div>
    <div class="shs"><button class="opt" data-action="share-img" disabled><span class="ico">${ic('image')}</span><span><b>Imagem</b><small>Para qualquer pessoa: WhatsApp, Instagram. Sem medidas nem peso do corpo.</small></span></button>
    ${file ? `<button class="opt" data-action="share-file"><span class="ico">${ic('file')}</span><span><b>Arquivo para o Ascent Fitness</b><small>Exercícios com cargas, repetições, aquecimento e técnicas. Quem tem o app abre o arquivo e adiciona às rotinas.</small></span></button>` : ''}</div>
    <button class="btn block ghost" data-action="close">Cancelar</button>`);
  const ctx = shareCtx;
  shMake(ctx, 'short').then((cv) => {
    if (shareCtx !== ctx || ctx.mode !== 'short') return;
    const box = $('#dlgbody .sprev'); if (!box) return;
    box.innerHTML = shImg(ctx, 'short', cv);
    const b = $('#dlgbody [data-action=share-img]'); if (b) b.disabled = false;
  }).catch((e) => { const box = $('#dlgbody .sprev'); if (box) box.innerHTML = `<span class="spin">Não deu para montar a imagem (${esc(e.message)}).</span>`; });
}
const shareDone = (how) => { if (how === 'downloaded') toast('Arquivo baixado'); closeModal(); }; // quem abriu pelo card de conclusão volta a ele (ver o evento close do popup)
const shareFail = (e) => toast(`Não deu para compartilhar: ${e?.message || e}`);

let pendingImport = null;
/** Tela de quem recebe: confere o arquivo e mostra o que vai entrar antes de adicionar. */
function openImport(text) {
  if (HI.isHistory(text)) { openHistImport(text); return; }
  if (text.length > SF.MAX_BYTES) { openModal('<h2>Não deu para importar</h2><p class="hint">O arquivo é grande demais para um treino.</p><button class="btn block" data-action="close">Fechar</button>'); return; }
  const p = SF.parseFile(text, BY_ID);
  if (!p.ok) {
    let msg = p.error;
    try { const o = JSON.parse(text); if (o && Array.isArray(o.sessions) && Array.isArray(o.routines)) msg = 'Este arquivo é um backup do app. Para restaurar, use Ajustes > Importar.'; } catch { /* não é JSON */ }
    openModal(`<h2>Não deu para importar</h2><p class="hint">${esc(msg)}</p><button class="btn block" data-action="close">Fechar</button>`);
    return;
  }
  pendingImport = p;
  const what = p.kind === 'treino' ? 'treino' : 'rotina';
  const sets = (it) => (it.plan ? it.plan.slice(0, 4).map((x) => `${x.warm ? 'A ' : ''}${x.w ? `${fmt(x.w)}×` : ''}${BY_ID[it.ex].time ? mmss(x.r) : x.r}${x.tech ? ` ${x.tech.toUpperCase()}` : ''}`).join(' · ') + (it.plan.length > 4 ? ' …' : '')
    : `${it.sets} × ${it.min === it.max ? it.min : `${it.min}-${it.max}`}`);
  openModal(`<h2>Importar ${what}</h2><p class="hint" style="margin-top:0">Recebido como arquivo do Ascent Fitness.</p>
    <div class="card imp"><b class="iname">${esc(p.name)}</b>
    ${p.items.map((it) => `<div class="irow"><span>${esc(BY_ID[it.ex].nome)}</span><b>${esc(sets(it))}</b></div>`).join('')}
    <p class="hint">${p.items.length} exercício${p.items.length === 1 ? '' : 's'}${p.kind === 'treino' ? '. Cargas e repetições de cada série, como foram feitas' : ''}.</p>
    ${p.skipped.length ? `<p class="sug">Ficam de fora (não existem neste app): ${esc(p.skipped.join(', '))}.</p>` : ''}</div>
    <button class="btn primary block" data-action="import-add">Adicionar às minhas rotinas</button>
    <p class="hint">Entra como rotina nova; você pode editar tudo depois. Nada do seu histórico muda.</p>
    <button class="btn block ghost" data-action="close">Cancelar</button>`);
}

let pendingHist = null;
const fdateY = (t) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace('.', '');
/** Importar histórico: confere o arquivo e mostra o que vai ser somado ao histórico antes de confirmar. */
function openHistImport(text) {
  const p = HI.parseHistory(text, BY_ID, EXERCISES);
  if (!p.ok) {
    openModal(`<h2>Não deu para importar</h2><p class="hint">${esc(p.error)}</p>${p.skipped?.length ? `<p class="sug">Exercícios que não existem neste app: ${esc(p.skipped.join(', '))}.</p>` : ''}<button class="btn block" data-action="close">Fechar</button>`);
    return;
  }
  const m = HI.merge(st.sessions, p.sessions, st.trash || []);
  pendingHist = { sessions: p.sessions };
  const sm = HI.summary(m.added, BY_ID);
  openModal(`<h2>Importar histórico</h2>
    <div class="card imp"><div class="irow"><span>Treinos novos</span><b>${m.added.length}</b></div>
    ${m.added.length ? `<div class="irow"><span>Período</span><b>${esc(fdateY(sm.from))}${sm.from === sm.to ? '' : ` a ${esc(fdateY(sm.to))}`}</b></div>
    <div class="irow"><span>Séries de trabalho</span><b>${sm.sets}</b></div><div class="irow"><span>Exercícios diferentes</span><b>${sm.exercises}</b></div>
    ${sm.top.map((x) => `<div class="irow"><small class="muted">${esc(x.nome)}</small><small class="muted">${x.n}×</small></div>`).join('')}` : ''}
    ${m.duplicates ? `<p class="hint">${m.duplicates} já estava${m.duplicates > 1 ? 'm' : ''} no seu histórico e não ${m.duplicates > 1 ? 'entram' : 'entra'} de novo.</p>` : ''}
    ${p.skipped.length ? `<p class="sug">Ficam de fora (não existem neste app): ${esc(p.skipped.join(', '))}.</p>` : ''}</div>
    <p class="hint">Entram como treinos feitos nas datas do arquivo: XP, nível, conquistas, recordes, fadiga e avatar passam a contá-los. Nada do que você já tem é apagado, e dá para desfazer logo depois.</p>
    <div class="row gap2"><button class="btn outline grow" data-action="close">Cancelar</button><button class="btn primary grow" data-action="hist-add" ${m.added.length ? '' : 'disabled'}>Adicionar</button></div>`);
}

/** Arquivo aberto com o app no Android (ao abrir, ao voltar para o app ou pelo aviso do plugin). */
async function checkReceived() {
  const r = await N.receivedFile(); if (!r) return;
  if (r.error) { openModal(`<h2>Não deu para importar</h2><p class="hint">${r.error === 'grande' ? 'O arquivo é grande demais para um treino.' : 'Não consegui ler o arquivo.'}</p><button class="btn block" data-action="close">Fechar</button>`); return; }
  openImport(r.text);
}

/** Critérios de montagem escolhidos pelo André (lembrados em Ajustes > settings.build). */
const buildDefaults = () => ({ equip: 'padrao', per: 'auto', avoid: false, fav: true, ...(st.settings.build || {}) });
const buildOpts = (o) => ({ equip: o.equip, per: o.per === 'auto' ? 0 : +o.per, avoid: !!o.avoid, fav: o.fav ? st.fav : null, last: (id) => lastRec(id)?.date || 0 });
let buildNext = null;
/** Pergunta como montar a rotina (equipamento, quantidade por músculo, evitar repetição, favoritos) antes de gerar. */
function askBuild(next) {
  buildNext = next; const o = buildDefaults();
  openModal(`<h2>Como montar a rotina?</h2><p class="hint">Escolha os critérios; eu lembro da sua escolha na próxima vez.</p>
    <label class="field col">Prioridade de equipamento${SEL.lista({ attrs: 'id="bEquip"', options: Object.entries(E.EQUIP_PRESETS).map(([k, v]) => [k, v.nome]), value: o.equip, title: 'Prioridade de equipamento' })}</label>
    <label class="field col">Exercícios por músculo${SEL.lista({ attrs: 'id="bPer"', options: ['auto', 1, 2, 3, 4].map((v) => [v, v === 'auto' ? 'Automático (2; 1 se forem 5 músculos ou mais)' : String(v)]), value: o.per, title: 'Exercícios por músculo' })}</label>
    <label class="bkopt"><input type="checkbox" id="bAvoid" ${o.avoid ? 'checked' : ''}><span><b>Evitar repetição</b><small class="muted">prefere exercícios que você nunca fez ou fez há mais tempo</small></span></label>
    <label class="bkopt"><input type="checkbox" id="bFav" ${o.fav ? 'checked' : ''}><span><b>Priorizar favoritos</b><small class="muted">os exercícios com estrela entram primeiro</small></span></label>
    <p class="hint">Ordem: por músculo, composto antes do isolador. Séries e repetições seguem o seu objetivo do perfil.</p>
    <div class="row gap2"><button class="btn outline grow" data-action="close">Cancelar</button><button class="btn primary grow" data-action="build-go">Montar</button></div>`);
}
function createRoutine(name, muscles, per, o) {
  const items = E.buildRoutine(EXERCISES, muscles, st.settings.equipment, per, st.body?.profile?.goal, o ? buildOpts(o) : {});
  if (!items.length) return null;
  const r = { id: S.uid(), name, items };
  st.routines.push(r); S.save();
  return r;
}

/**
 * Exercícios com que o "Iniciar treino" começa a rotina (a rotina não muda): no Wod, os do Wod; senão, cada item com as
 * séries da fase de agora, se for rotina da subida (2 no acampamento base, metade na semana leve), a meta de tempo e a
 * carga de começo do plano. O card do treino de hoje simula este mesmo treino para o "cerca de N XP".
 */
function entradasRotina(r) {
  if (r.wod) return WOD.entriesFor(r);
  const fase = idsSubida().has(r.id) ? faseSubida() : null; const series = (i) => (i.pq && fase ? PLN.seriesNaFase(i.sets, fase) : i.sets);
  return r.items.filter((i) => BY_ID[i.ex]).map((i) => comCarga(withMeta(newEntryU(i.ex, series(i), i.min, i.max, i.plan), i), i));
}
/** Exercícios com que o "Iniciar agora" começa o treino livre montado (ou o editado antes de iniciar); o card de hoje simula estes no "cerca de N XP". */
const entradasLivre = () => (livreOk()?.items || []).filter((i) => BY_ID[i.ex]).map((i) => comCarga(withMeta(newEntryU(i.ex, i.sets, i.min, i.max, i.plan), i), i));

const actions = {
  'share-sess'(b) {
    const s = st.sessions.find((x) => x.id === b.dataset.id); if (!s) return;
    const route = RT.get(s.id); // com rota do GPS: opção Percurso, sobre o mapa (30/11/2026)
    openShare({ title: 'Compartilhar treino', card: SHARE_CARDS.treino(s, b.dataset.gain ? +b.dataset.gain : undefined), img: SF.fileName(s.name).replace(SF.EXT, '.jpg'), file: () => SF.sessionFile(s, BY_ID),
      full: s.fin ? () => SHARE_CARDS.treinoCompleto(s) : null, mapa: route ? () => SHARE_CARDS.percurso(s, route) : null, back: b.dataset.back && s.fin ? s.id : null });
  },
  /** Alterna entre o card resumido e o completo (o completo é montado na primeira vez que é pedido). */
  'share-mode'(b) { // Resumido, Completo e (com GPS) Percurso; cada imagem é montada na primeira vez que é pedida
    const c = shareCtx; const m = b.dataset.m; const make = m === 'full' ? c?.full : m === 'mapa' ? c?.mapa : null;
    if (!c || c.mode === m || (m !== 'short' && !make)) return;
    c.mode = m;
    document.querySelectorAll('#dlgbody .seg button').forEach((x) => x.classList.toggle('on', x.dataset.m === c.mode));
    const box = $('#dlgbody .sprev'); const send = $('#dlgbody [data-action=share-img]');
    const show = (mm, cv) => { if (shareCtx !== c || c.mode !== mm || !box) return; box.innerHTML = shImg(c, mm, cv); if (send) send.disabled = false; };
    const ja = shCanvas(c, m);
    if (ja) { show(m, ja); return; }
    if (box) box.innerHTML = `<span class="spin">${m === 'mapa' ? 'Montando o percurso no mapa…' : m === 'full' ? 'Montando o card completo…' : 'Montando a imagem…'}</span>`; if (send) send.disabled = true;
    shMake(c, m).then((cv) => show(m, cv)).catch((e) => { if (box && shareCtx === c && c.mode === m) box.innerHTML = `<span class="spin">Não deu para montar a imagem (${esc(e.message)}).</span>`; });
  },
  /** Reabre o card de conclusão de um treino (a partir do resumo do treino). */
  'fin-open'(b) { openFinCard(b.dataset.id); },
  'share-routine'(b) {
    const r = st.routines.find((x) => x.id === b.dataset.id); if (!r) return;
    openShare({ title: 'Compartilhar rotina', card: SHARE_CARDS.rotina(r), img: SF.fileName(r.name).replace(SF.EXT, '.jpg'), file: () => SF.routineFile(r, BY_ID) });
  },
  'share-badge'(b) {
    const goal = st.settings.weekGoal || 4; const x = badgesNow(goal).find((y) => y.id === b.dataset.id); if (!x?.got) return;
    openShare({ title: 'Compartilhar conquista', card: SHARE_CARDS.conquista(x, datesNow(goal)[x.id]), img: `conquista-${SF.fileName(x.nome).replace(SF.EXT, '.jpg')}` });
  },
  // a foto do cume vai dentro do cartão: carrega antes de desenhar (sem ela, o cartão sai com o fundo liso)
  'share-subida'() { if (subidaNow()) CU.carregar(cumeEmUso()).then(() => openShare({ title: 'Compartilhar subida', card: SHARE_CARDS.subida(), img: 'minha-subida-ascent.jpg' })); },
  'share-level'() { openShare({ title: 'Compartilhar nível', card: SHARE_CARDS.nivel(), img: 'nivel-ascent.jpg' }); },
  'share-chal'() { openShare({ title: 'Compartilhar desafios', card: SHARE_CARDS.desafios(), img: 'desafios-da-semana.jpg' }); },
  'share-sum'() { openShare({ title: 'Compartilhar resumo', card: SHARE_CARDS.resumo(), img: `resumo-${sum.mode}.jpg` }); },
  'share-record'(b) {
    if (!BY_ID[b.dataset.id] || !historyOf(b.dataset.id).length) return;
    openShare({ title: 'Compartilhar recorde', card: SHARE_CARDS.recorde(b.dataset.id), img: `recorde-${SF.fileName(BY_ID[b.dataset.id].nome).replace(SF.EXT, '.jpg')}` });
  },
  'share-img'() {
    const c = shareCtx; const cv = c?.mode === 'full' ? c.canvasFull : c?.mode === 'mapa' ? c.canvasMapa : c?.canvas; if (!cv) return;
    const nome = c.mode === 'full' ? c.img.replace(/\.jpg$/, '-completo.jpg') : c.mode === 'mapa' ? c.img.replace(/\.jpg$/, '-percurso.jpg') : c.img;
    SC.toBlob(cv).then((blob) => N.shareFile({ name: nome, mime: 'image/jpeg', blob, title: c.title })).then(shareDone, shareFail);
  },
  'share-file'() {
    const c = shareCtx; if (!c?.file) return; const f = c.file();
    N.shareFile({ name: SF.fileName(f.name), mime: SF.MIME, text: SF.toText(f), title: c.title,
      caption: `${f.kind === 'treino' ? 'Treino' : 'Rotina'} "${f.name}" do Ascent Fitness: toque no arquivo e abra com o app.` }).then(shareDone, shareFail);
  },
  'hist-add'() {
    const p = pendingHist; if (!p) return;
    const before = st.sessions; const m = HI.merge(before, p.sessions, st.trash || []);
    if (!m.added.length) { closeModal(); return; }
    const ids = new Set(m.added.map((x) => x.id));
    HI.linkRoutines(m.added, st.routines); // o treino importado conta como "rotina feita" da rotina de mesmo nome
    st.sessions = m.sessions; S.save(); pendingHist = null; closeModal(); render();
    toast(`${m.added.length} treino${m.added.length > 1 ? 's' : ''} adicionado${m.added.length > 1 ? 's' : ''} ao histórico`, { label: 'Desfazer', fn: () => {
      st.sessions = st.sessions.filter((x) => !ids.has(x.id)); S.save(); render(); toast('Importação desfeita');
    } });
  },
  'import-add'() {
    const p = pendingImport; if (!p) return;
    const r = SF.toRoutine(p, st.routines, S.uid()); st.routines.push(r); HI.linkRoutines(st.sessions, st.routines); S.save(); pendingImport = null; closeModal();
    ui.rtab = 'mine'; ui.rOpen = r.id; persistUi(); location.hash = '#/rotinas'; render(); toast(`Rotina "${r.name}" adicionada`);
  },
  'rec-muscle'(b) { location.hash = `#/musculo/${b.dataset.m}/r`; }, // igual a tocar no músculo do corpo: o que gerou a fadiga
  'bk-all'() { document.querySelectorAll('.bkopt input').forEach((c) => { c.checked = true; }); bkCount(); },
  'bk-none'() { document.querySelectorAll('.bkopt input').forEach((c) => { c.checked = false; }); bkCount(); },
  async 'bk-go'() {
    const keys = [...document.querySelectorAll('.bkopt input:checked')].map((c) => c.value);
    if (!keys.length || !bkInfo) return;
    const names = bkInfo.groups.filter((g) => keys.includes(g.key)).map((g) => g.label.toLowerCase()).join(', ');
    const info = bkInfo;
    if (!(await askApp('Restaurar backup?', `Substitui no aparelho: ${names}. O que você não marcou fica como está.`, { ok: 'Restaurar' })) || bkInfo !== info) return;
    st = S.restoreBackup(info, keys); bkInfo = null;
    if (st.onboarded === false) { st.onboarded = true; st.tour = { done: true, seen: {} }; S.save(); }
    closeModal(); toast('Backup restaurado'); render();
    // restaurado pela tela de cadastro (08/12/2026, pedido do André): ela volta preenchida com o perfil do backup; o CPF, o aceite e o código
    // do e-mail continuam valendo, porque o backup não leva a chave de uso e pular a tela deixaria quem foi bloqueado voltar
    if ($('#usogate')) { $('#usogate').remove(); usoEntrar('backup'); }
  },
  'news-all'() { openModal(`<h2>Novidades das versões</h2>${newsHtml(CL.resolved(APP_VERSION).filter((e) => CL.cmpVer(e.v, APP_VERSION) <= 0))}<div class="dlgfoot"><button class="btn block" data-action="close">Fechar</button></div>`); },
  'repeat-session'(b) { // repete o treino feito: a rotina de origem (se ainda existir) ou os exercícios como foram feitos
    const sx = st.sessions.find((x) => x.id === b.dataset.id); if (!sx) return;
    const r = st.routines.find((x) => x.id === sx.routineId);
    if (r) { actions['start-routine']({ dataset: { id: r.id } }); return; }
    if (SOT.repetir(sx)) return; // Wod do dia feito na hora (sem rotina): o mesmo Wod, pelo caminho do Fazer agora (js/sorteiotela.js)
    if (livreOk()?.ed && livreOk().sess === sx.id && livreN()) { actions['livre-start'](); return; } // editado antes de iniciar: começa a versão editada
    const items = sx.entries.filter((en) => BY_ID[en.ex] && en.sets.some((x) => x.done)).map((en) => ({ ex: en.ex, sets: en.sets.filter((x) => !x.warm && x.done).length || 1, min: en.min || 8, max: en.max || 12 }));
    startWorkout(sx.name, null, items.map((i) => newEntryU(i.ex, i.sets, i.min, i.max)));
  },
  'start-routine'(b) {
    const r = st.routines.find((x) => x.id === b.dataset.id);
    if (r && !r.wod && livreOk()?.ed && livreOk().routineId === r.id && livreN()) { actions['livre-start'](); return; } // editado antes de iniciar: começa a versão editada
    if (r?.wod) { if (r.items.some((i) => BY_ID[i.ex])) startWorkout(r.name, r.id, entradasRotina(r), { wod: WOD.activeWod(r) }); else toast('Adicione exercícios ao Wod primeiro'); }
    else if (r) { // rotina da subida: os exercícios do plano entram com as séries da fase de agora (entradasRotina); a rotina não muda
      const fase = idsSubida().has(r.id) ? faseSubida() : null; const antes = st.active;
      startWorkout(r.name, r.id, entradasRotina(r));
      if (st.active && st.active !== antes && (fase === 'adaptacao' || fase === 'leve')) toast(fase === 'adaptacao' ? 'Acampamento base: 2 séries por exercício nesta fase' : 'Semana leve do cume: metade das séries');
    }
  },
  'start-empty'() { // não começa direto: abre a montagem (o que já estava montado continua lá)
    if (!livreOk()) { st.livre = { id: LIVRE, name: 'Treino livre', items: [] }; S.save(); }
    location.hash = `#/rotina/${LIVRE}`;
  },
  async 'edit-start'(b) { // Editar antes de iniciar: copia os exercícios do treino para a montagem (a rotina não muda)
    const sx = b.dataset.sess ? st.sessions.find((x) => x.id === b.dataset.sess) : null;
    const r = st.routines.find((x) => x.id === b.dataset.id); if (r?.wod || (!r && !sx)) return;
    const l = livreOk(); const mesmo = l?.ed && (r ? l.routineId === r.id : l.sess === sx.id);
    if (!mesmo) {
      if (livreN() && !(await askApp(l.ed ? 'Descartar as mudanças?' : 'Descartar o treino livre?', l.ed ? `As mudanças em "${l.name}" saem para editar este treino.` : 'O treino livre montado sai para editar este treino.', { ok: 'Descartar e editar' }))) return;
      let items;
      if (r) { const fase = idsSubida().has(r.id) ? faseSubida() : null; items = r.items.filter((i) => BY_ID[i.ex]).map((i) => ({ ...structuredClone(i), sets: i.pq && fase ? PLN.seriesNaFase(i.sets, fase) : i.sets })); }
      else items = sx.entries.filter((en) => BY_ID[en.ex] && en.sets.some((x) => x.done)).map((en) => ({ ex: en.ex, sets: en.sets.filter((x) => !x.warm && x.done).length || 1, min: en.min || 8, max: en.max || 12 }));
      st.livre = { id: LIVRE, name: r ? r.name : sx.name, items, ed: 1, ...(r ? { routineId: r.id } : { sess: sx.id }) }; S.save();
    }
    location.hash = `#/rotina/${LIVRE}`;
  },
  'livre-start'() {
    const l = livreOk(); const en = entradasLivre();
    if (!en.length) { toast('Adicione pelo menos um exercício'); return; }
    const antes = st.active; const rid = l.ed && st.routines.some((x) => x.id === l.routineId) ? l.routineId : null; // editado antes de iniciar: continua sendo o treino da rotina
    startWorkout(l.name || 'Treino livre', rid, en);
    if (st.active && st.active !== antes) { delete st.livre; S.save(); } // começou: a montagem já virou o treino
  },
  async 'livre-discard'() {
    const l = livreOk(); if (l?.items.length && !(await askApp(l.ed ? 'Descartar as mudanças?' : 'Descartar o treino livre?', l.ed ? 'O treino volta como era.' : 'O que você montou será apagado.'))) return;
    delete st.livre; S.save(); location.hash = '#/treino';
  },
  finish,
  'routine-update'(b) {
    const r = pendingRoutine && st.routines.find((x) => x.id === pendingRoutine.id);
    if (r) { r.items = pendingRoutine.items; S.save(); toast('Rotina atualizada'); }
    pendingRoutine = null; b.closest('.rupdate')?.remove();
    rerender(); // a tela atrás do card ainda oferecia Salvar como rotina para uma sequência que a rotina já tem
  },
  'routine-keep'(b) { pendingRoutine = null; b.closest('.rupdate')?.remove(); },
  /*
   * Salvar com outro nome (01/12/2026, pedido do André: "nem sempre eu quero mudar a rotina que usei e nem sempre eu quero perder a
   * sequência de exercícios que eu criei na hora"): o treino como foi feito vira uma rotina nova; a rotina usada não muda. O botão
   * abre o campo do nome ali mesmo, com um nome sugerido.
   */
  'routine-new'(b) {
    const box = b.closest('.rupdate'); if (!pendingRoutine || !box || box.querySelector('.rnewname')) return;
    const nomes = new Set(st.routines.map((r) => r.name)); let k = 2; while (nomes.has(`${pendingRoutine.name} (${k})`)) k++;
    const dia = diaDoTreino(pendingRoutine.id); // dia da agenda que este treino fez; null se a rotina não está na agenda
    b.outerHTML = `<div class="rnew"><label class="muted" for="rnewname">Nome da rotina nova</label><input id="rnewname" class="search rnewname" maxlength="60" value="${esc(`${pendingRoutine.name} (${k})`)}">
      ${dia != null ? `<small class="muted">Trocar a rotina de ${AG.DAY_NAMES[dia]} pela nova?</small>
      <div class="row gap2"><button class="btn primary grow" data-action="routine-new-save" data-week="1">Trocar na semana</button><button class="btn outline grow" data-action="routine-new-save" data-week="0">Manter a semana</button></div>`
        : `<button class="btn primary block" data-action="routine-new-save" data-week="0">Salvar rotina nova</button>`}</div>`;
    const inp = box.querySelector('.rnewname'); inp.focus(); inp.select();
  },
  'routine-new-save'(b) {
    const box = b.closest('.rupdate'); const name = box?.querySelector('.rnewname')?.value.trim(); if (!pendingRoutine) return;
    if (!name) { toast('Dê um nome para a rotina'); box.querySelector('.rnewname')?.focus(); return; }
    // o treino que acabou de ser feito passa a ser da rotina nova, com o nome dela (no resumo, no histórico, na semana e no
    // Treino); `de` guarda a rotina de onde veio, para o dia dela na agenda contar como feito (pedido do André, 01/12/2026).
    // Escolha da pessoa: trocar o dia da semana pela rotina nova (vale também nas próximas semanas)
    const sess = st.sessions.find((x) => x.id === pendingRoutineSess);
    rotinaNovaDoTreino(sess, pendingRoutine.id, pendingRoutine.items, name, b.dataset.week === '1');
    const h = box.closest('.celebrate')?.querySelector('.fmhead h2'); if (h && sess) h.textContent = name;
    rerender(); // a tela Treino, atrás do card, ainda mostrava o nome antigo (o 3D do card não é tocado: mount3d respeita o card aberto)
    pendingRoutine = null; box.remove();
  },
  /* Treino já feito e modificado: Salvar como rotina, no card do Treino e no resumo (01/12/2026, pedido do André). Mesmas regras do fim do treino. */
  'mod-save'(b) {
    const s = st.sessions.find((x) => x.id === b.dataset.id); const m = modDoTreino(s); if (!m) return;
    const nomes = new Set(st.routines.map((r) => r.name)); let k = 2; while (nomes.has(`${s.name} (${k})`)) k++;
    const dia = AG.weekStart(s.date) === AG.weekStart(Date.now()) ? diaDoTreino(m.id) : null; // trocar o dia da agenda só vale para treino desta semana
    openModal(`<h2>Salvar como rotina</h2><small class="muted">${esc(m.text)}</small>
      <div class="rnew"><label class="muted" for="rnewname">Nome da rotina nova</label><input id="rnewname" class="search rnewname" maxlength="60" value="${esc(`${s.name} (${k})`)}">
      ${dia != null ? `<small class="muted">Trocar a rotina de ${AG.DAY_NAMES[dia]} pela nova?</small>
      <div class="row gap2"><button class="btn primary grow" data-action="mod-save-do" data-id="${s.id}" data-week="1">Trocar na semana</button><button class="btn outline grow" data-action="mod-save-do" data-id="${s.id}" data-week="0">Manter a semana</button></div>`
        : `<button class="btn primary block" data-action="mod-save-do" data-id="${s.id}" data-week="0">Salvar rotina nova</button>`}
      <button class="btn ghost block" data-action="close">Cancelar</button></div>`);
    const inp = $('#dlg .rnewname'); inp.focus(); inp.select();
  },
  'mod-save-do'(b) {
    const s = st.sessions.find((x) => x.id === b.dataset.id); const m = modDoTreino(s); if (!m) return;
    const name = $('#dlg .rnewname')?.value.trim();
    if (!name) { toast('Dê um nome para a rotina'); $('#dlg .rnewname')?.focus(); return; }
    rotinaNovaDoTreino(s, m.id, m.items, name, b.dataset.week === '1');
    closeModal(); rerender();
  },
  'sug-remove'() {
    const snap = structuredClone({ routines: st.routines, agenda: st.agenda });
    const seeds = new Set(SEED_ROUTINES.map((r) => r.name));
    st.routines = st.routines.filter((r) => r.src !== 'musclewiki' && !seeds.has(r.name));
    st.agenda = AG.repairAgenda(st.agenda, st.routines); st.suggested = false; S.save(); rerender();
    toast('Rotinas sugeridas removidas', { label: 'Desfazer', fn: () => { st.routines = snap.routines; st.agenda = snap.agenda; S.save(); rerender(); } });
  },
  // versão nova: abre o link do APK fora do app (no Android, o navegador baixa), como o botão do WhatsApp
  'upd-go'() { if (!upd) return; closeModal(); if (globalThis.Capacitor?.isNativePlatform?.()) location.href = upd.link; else window.open(upd.link, '_blank', 'noopener'); },
  // web: recarrega já na versão nova (o que está guardado fica); nunca com treino em andamento
  'webupd-go'() { if (st.active) { webUpdPinta(); return; } S.save(); persistUi(); location.reload(); },
  'webupd-later'() { webUpd = WU.agoraNao(webUpd, Date.now()); webUpdPinta(); },
  'upd-later'() { if (upd) { ui.updAdia = UPD.adiar(upd.versao, Date.now()); persistUi(); } closeModal(); },
  'whats-updates'() { const u = whatsUrl(); if (globalThis.Capacitor?.isNativePlatform?.()) location.href = u; else window.open(u, '_blank', 'noopener'); },
  // Perfil (06/12/2026): o e-mail preso ao CPF só o André troca; o botão abre o WhatsApp dele com o pedido pronto
  'whats-email'() {
    const nome = (st.body?.profile?.name || '').trim();
    const u = `https://wa.me/${WHATS_NUMBER}?text=${encodeURIComponent(`Oi! Quero trocar o e-mail do meu cadastro no Ascent Fitness.${nome ? ` Meu nome é ${nome}.` : ''}`)}`;
    if (globalThis.Capacitor?.isNativePlatform?.()) location.href = u; else window.open(u, '_blank', 'noopener');
  },
  qhelp(b) { openQh(b); },
  'tour-again'() { st.tour = { seen: {} }; S.save(); location.hash = '#/inicio'; toast('O tutorial vai aparecer de novo em cada tela'); },
  'cad-rotina'() { closeModal(); CAD.abrir('rotina', cadResp()); syncWelcome(); }, // Rotina > Criar > Rotina sugerida: o questionário, com o que o perfil já sabe
  'finish-anyway'() { closeModal(); doFinish(); },
  'tema-set'(b) { if (!TM.TEMAS[b.dataset.k]) return; if (!opened('temas')) { openModal(lockPopup('temas')); return; } if (b.dataset.k === TM.PADRAO) delete st.settings.theme; else st.settings.theme = b.dataset.k; S.save(); rerender(); },
  'rec-info'(b) { const x = recList()[+b.dataset.i]; if (x) openModal(recPopup(x, +b.dataset.i)); },
  'share-rec'(b) {
    const x = recList()[+b.dataset.i]; if (!x || !BY_ID[x.ex]) return;
    openShare({ title: 'Compartilhar recorde', card: SHARE_CARDS.recordeDe(x), img: `recorde-${SF.fileName(BY_ID[x.ex].nome).replace(SF.EXT, '.jpg')}` });
  },
  'recs-all'() { openModal(recsAllPopup()); },
  'badge-info'(b) { const h = badgePopup(b.dataset.id); if (h) openModal(h); },
  // coleção de cumes (aba Cumes de Nível e conquistas; etapa 4, 24/11/2026)
  'cume-info'(b) { if (COL.reparar(st.cumes).novo.includes(b.dataset.k)) return actions['cume-novo'](b); const h = cumePopup(b.dataset.k); if (h) { openModal(h); CU.vivos(); } },
  // cume novo do Premium: a pessoa viu, sai da lista de novos (o aviso do Início e o selo somem)
  'cume-novo'(b) { const k = b.dataset.k; const c = COL.reparar(st.cumes); if (!c.novo.includes(k)) return; st.cumes = COL.visto(c, k); S.save(); rerender(); openModal(cumeGanho(k, [k])); CU.vivos(); },
  'cume-previa'(b) { const h = cumePopup(b.dataset.k, true); if (h) { openModal(h); CU.vivos(); } },
  'cume-usar'(b) { const c = COL.usar(COL.reparar(st.cumes), b.dataset.k); if (!c) return; st.cumes = c; S.save(); closeModal(); rerender(); toast(`${CU.CENAS[c.uso]} está no seu Início`); },
  'cume-animar'(b) { const { col, anim } = colecaoNow(); const c = anim > 0 ? COL.animar(col, b.dataset.k) : null; if (!c) return; st.cumes = c; S.save(); rerender(); openModal(cumePopup(b.dataset.k)); CU.vivos(); toast(`${CU.CENAS[b.dataset.k]} ganhou movimento`); },
  'cume-escolher'() { const h = cumeEscolha(); if (h) openModal(h); },
  // do card de conclusão do treino: leva à aba Cumes e conta a novidade nos balões do tutorial, até o botão Escolher (André, 25/11/2026)
  'cume-tour'() {
    closeModal(); ui.ctab = 'cumes'; persistUi();
    if (location.hash === '#/conquistas') { render(); window.scrollTo(0, 0); } else location.hash = '#/conquistas';
    clearTimeout(tourTimer);
    tourTimer = setTimeout(() => { if ($('#dlg').open || !view.querySelector('.ctab[data-tab=cumes]')) return; TO.abort(); TO.start('cumes', () => {}); }, 500);
  },
  // marca a opção sem redesenhar a janela (a rolagem dela não volta ao alto) e libera o botão de confirmar
  'cume-op'(b) { for (const x of document.querySelectorAll('#dlgbody .cop')) { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }
    const ok = $('#dlgbody [data-action="cume-ok"]'); if (ok) { ok.dataset.k = b.dataset.k; ok.disabled = false; ok.textContent = `Ficar com ${CU.CENAS[b.dataset.k]}`; } },
  'cume-ok'(b) { const { col, pend } = colecaoNow(); const c = pend > 0 ? COL.escolher(col, b.dataset.k) : null; if (!c) return; st.cumes = c; S.save(); rerender(); openModal(cumeGanho(b.dataset.k)); CU.vivos(); },
  // Pedras do Wod (aba Cumes; 05/12/2026): as mesmas janelas dos cumes, com as regras de js/pedras.js. A pedra em uso fica em st.cumes.uso.
  'pedra-info'(b) { if (PE.reparar(st.pedras).novo.includes(b.dataset.k)) return actions['pedra-novo'](b); const h = pedraPopup(b.dataset.k); if (h) openModal(h); },
  // Premium que entrou sozinha: a pessoa viu, sai da lista de novas (o aviso e o selo somem)
  'pedra-novo'(b) { const k = b.dataset.k; const p = PE.reparar(st.pedras); if (!p.novo.includes(k)) return; st.pedras = PE.visto(p, k); S.save(); rerender(); openModal(pedraGanho(k)); },
  'pedra-usar'(b) { const k = b.dataset.k; const c = COL.usar(COL.reparar(st.cumes), k, PE.reparar(st.pedras).tem); if (!c) return; st.cumes = c; S.save(); closeModal(); rerender(); toast(`${CU.nome(k)} está no seu Início`); },
  'pedra-escolher'(b) { const h = pedraEscolha(b?.dataset?.p === '1'); if (h) openModal(h); },
  // do card de conclusão do Wod: fecha o card, vai à aba Cumes e abre a escolha de pedra (ou a Premium que entrou sozinha) por cima
  'pedra-tour'(b) {
    const p = b?.dataset?.p; const k = b?.dataset?.k; closeModal(); clearTimeout(tourTimer); ui.ctab = 'cumes'; persistUi();
    const abre = () => { if (location.hash !== '#/conquistas') return; if (k) { actions['pedra-novo']({ dataset: { k } }); return; } const h = pedraEscolha(p === '1'); if (h) openModal(h); };
    if (location.hash === '#/conquistas') { render(); window.scrollTo(0, 0); abre(); } else { window.addEventListener('hashchange', abre, { once: true }); location.hash = '#/conquistas'; }
  },
  'pedra-op'(b) { for (const x of document.querySelectorAll('#dlgbody .cop')) { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }
    const ok = $('#dlgbody [data-action="pedra-ok"], #dlgbody [data-action="pedra-okp"]'); if (ok) { ok.dataset.k = b.dataset.k; ok.disabled = false; ok.textContent = `Ficar com ${CU.nome(b.dataset.k)}`; } },
  'pedra-ok'(b) { const { ped, pend } = pedrasNow(); const p = pend > 0 ? PE.escolher(ped, b.dataset.k) : null; if (!p) return; st.pedras = p; S.save(); rerender(); openModal(pedraGanho(b.dataset.k)); },
  'pedra-okp'(b) { const { ped, g } = pedrasNow(); const p = PE.escolherPremium(ped, g, b.dataset.k); if (!p) return; st.pedras = p; S.save(); rerender(); openModal(pedraGanho(b.dataset.k)); },
  'close-go'(b) { closeModal(); location.hash = b.getAttribute('href'); },
  'skin-apply'(b) {
    const k = b.dataset.k; closeModal();
    const open = P.unlockedSkins(skinNow().tier); if (!open.includes(k)) return;
    // a escolha fica sempre guardada: o avatar só muda quando você troca (decisão do André, 21/11/2026)
    st.settings.bodySkin = k; S.save(); rerender();
  },
  // "Usar no avatar" no resumo do treino que liberou o acabamento: troca e redesenha o resumo, sem fechar
  'skin-use'(b) {
    const k = b.dataset.k; if (!P.unlockedSkins(skinNow().tier).includes(k)) return;
    const id = b.closest('[data-fin]')?.dataset.fin;
    st.settings.bodySkin = k; S.save(); rerender();
    if (id) openFinCard(id);
    toast(`Avatar agora no ${P.SKINS[k].nome}`);
  },
  // escolha da aura (18/11/2026): a mais nova liberada não fica guardada, para a próxima entrar sozinha ao subir de nível
  'aura-apply'(b) {
    const t = +b.dataset.t; const max = P.auraOf(levelOf().level).tier; closeModal();
    if (!Number.isInteger(t) || t < 0 || t > max) return;
    if (t === max) delete st.settings.bodyAura; else st.settings.bodyAura = t;
    S.save(); rerender();
  },
  // nomes de nível (20/11/2026): o A é o padrão e não fica guardado; o B só a partir do nível 10 (21/11/2026)
  'names-set'(b) {
    const lv = levelOf().level; const lvB = P.titleSetLevel('b');
    if (b.dataset.k === 'b' && lv < lvB) { toast(`Os nomes de ${guerreiros()} saem no nível ${lvB}.`); return; }
    if (b.dataset.k === 'b') st.settings.levelNames = 'b'; else delete st.settings.levelNames;
    S.save(); rerender();
  },
  // troca de exercício com motivo (folha comum à tela do plano e ao questionário)
  'troca-motivo'(b) { if (!trocaCtx) return; const k = PLN.MOTIVOS[b.dataset.k] ? b.dataset.k : 'so'; trocaCtx.motivo = k; trocaCtx.lembrar = k === 'nao' || k === 'gosto'; openModal(trocaHtml()); }, // "não tenho a máquina" começa sem lembrar: a academia pode mudar
  'troca-ver'(b) { // o vídeo e a descrição do exercício, sem trocar; a folha guarda o "não sugerir mais" para a volta
    const c = trocaCtx; const id = b.dataset.id; if (!c || !BY_ID[id]) return; const lb = $('#trLembrar'); if (lb) c.lembrar = lb.checked;
    pickPreview(id, `<button class="btn outline grow" data-action="troca-volta">Voltar à troca</button><button class="btn primary grow" data-action="troca-pick" data-id="${esc(id)}">Trocar por este</button>`);
  },
  'troca-volta'() { if (trocaCtx) openModal(trocaHtml()); },
  'troca-pick'(b) {
    const c = trocaCtx; if (!c || !BY_ID[b.dataset.id]) return; const lb = $('#trLembrar'); const lembrou = c.motivo !== 'so' && (lb ? lb.checked : !!c.lembrar); trocaCtx = null; closeModal(); // vindo do vídeo, vale o que estava marcado na folha
    if (lembrou) (st.settings.evita = st.settings.evita || {})[c.item.ex] = c.motivo;
    c.onPick(b.dataset.id, c.motivo, lembrou); S.save();
  },
  'plano-troca'(b) {
    const r = st.routines.find((x) => x.id === b.dataset.rid); const it = r?.items[+b.dataset.i]; if (!it || !BY_ID[it.ex]) return;
    abrirTroca({ item: it, fora: r.items.map((x) => x.ex), lugar: st.subida?.resp?.place || 'gym', onPick: (novo, motivo, lembrou) => {
      const k = r.items.indexOf(it); if (k < 0) return; r.items[k] = PLN.trocarItem(it, novo, motivo, { byId: BY_ID, resp: st.subida?.resp || {} }); rerender();
      toast(`Trocado por ${BY_ID[novo].nome}`, { label: 'Desfazer', fn: () => { const j = r.items.findIndex((x) => x.ex === novo); if (j >= 0) r.items[j] = it; if (lembrou && st.settings.evita) delete st.settings.evita[it.ex]; S.save(); rerender(); } });
    } });
  },
  'plano-pq'(b) { const it = st.routines.find((x) => x.id === b.dataset.rid)?.items[+b.dataset.i]; if (it?.pq && BY_ID[it.ex]) pqModal(it); },
  'evita-del'(b) { if (!st.settings.evita) return; delete st.settings.evita[b.dataset.ex]; if (!Object.keys(st.settings.evita).length) delete st.settings.evita; S.save(); rerender(); },
  // meio da trilha: variações dos complementos
  'meio-ver'() {
    const l = meioTrocas(); if (!l.length) return;
    openModal(`<div class="trsheet"><small class="kicker acc">Meio da trilha</small><h2>Variações dos complementos</h2>
      <div class="mtl">${l.map(({ r, it, novo }) => `<div class="mtr"><small class="muted">${esc(r.name)}</small><span><s>${esc(BY_ID[it.ex].nome)}</s>${ic('right')}<b>${esc(novo.nome)}</b></span></div>`).join('')}</div>
      <p class="hint">Séries, repetições e descanso continuam os mesmos. Dá para desfazer, e cada exercício ainda pode ser trocado na tela do plano.</p>
      <button class="btn block acc" data-action="meio-aplicar">Trocar os complementos</button><button class="btn block" data-action="close">Fechar</button></div>`);
  },
  'meio-aplicar'() {
    const l = meioTrocas(); closeModal(); if (!l.length || !SU.valida(st.subida)) return; const antes = l.map(({ r, i, it }) => [r, i, it]);
    for (const { r, i, it, novo } of l) r.items[i] = PLN.trocarItem(it, novo.id, 'var', { byId: BY_ID, resp: st.subida.resp });
    st.subida.meio = { em: Date.now(), n: l.length }; S.save(); rerender();
    toast(`${l.length} complemento${l.length > 1 ? 's trocados' : ' trocado'}`, { label: 'Desfazer', fn: () => { for (const [r, i, it] of antes) r.items[i] = it; delete st.subida.meio; S.save(); rerender(); } });
  },
  'meio-nao'() { if (!SU.valida(st.subida)) return; st.subida.meio = { em: Date.now(), n: 0 }; S.save(); rerender(); toast('Os complementos ficam como estão', { label: 'Desfazer', fn: () => { delete st.subida.meio; S.save(); rerender(); } }); },
  // Minhas rotinas: filtro, ordem, favorita, pasta e arquivo
  rfil(b) { ui.rfil = b.dataset.k || ''; persistUi(); rerender(); },
  'rsort-open'() { openModal(`<h2>Ordem das rotinas</h2><div class="plist">${Object.entries(RSORT).map(([k, t]) => `<button class="prow-pick${rsortNow() === k ? ' on' : ''}" data-action="rsort-set" data-k="${k}"><span class="exinfo"><b>${t}</b></span>${rsortNow() === k ? ic('check') : ''}</button>`).join('')}</div><p class="hint">As favoritas ficam sempre na frente.</p>`); },
  'rsort-set'(b) { if (RSORT[b.dataset.k]) { ui.rsort = b.dataset.k; persistUi(); } closeModal(); rerender(); },
  'r-dup'(b) { // Duplicar (01/12/2026, pedido do André): cópia logo abaixo da original, aberta; sem favorita, arquivo, origem da subida nem carga de começo
    const i = st.routines.findIndex((x) => x.id === b.dataset.id); if (i < 0) return;
    const c = rotinaCopia(st.routines[i], `${st.routines[i].name} (cópia)`); st.routines.splice(i + 1, 0, c); ui.rOpen = c.id; persistUi(); S.save(); rerender(); toast(`Rotina "${c.name}" criada`);
  },
  'r-fav'(b) { const r = st.routines.find((x) => x.id === b.dataset.id); if (!r) return; if (r.fav) delete r.fav; else r.fav = true; S.save(); rerender(); },
  'r-arq'(b) {
    const r = st.routines.find((x) => x.id === b.dataset.id); if (!r) return;
    if (r.arq) { delete r.arq; S.save(); rerender(); toast('Rotina de volta à lista'); return; }
    if (idsSubida().has(r.id)) return; const dias = [...(st.agenda?.days || [])];
    r.arq = true; if (st.agenda?.days) st.agenda.days = st.agenda.days.map((id) => (id === r.id ? null : id)); if (ui.rOpen === r.id) ui.rOpen = null; S.save(); rerender();
    toast('Rotina arquivada', { label: 'Desfazer', fn: () => { delete r.arq; if (st.agenda) st.agenda.days = dias; S.save(); rerender(); } });
  },
  'r-pasta'(b) {
    const r = st.routines.find((x) => x.id === b.dataset.id); if (!r) return; const cur = r.pasta || '';
    openModal(`<h2>Pasta da rotina</h2><p class="hint">${esc(r.name)}</p>
      <div class="plist">${[['', 'Sem pasta'], ...pastasDe().map((p) => [p, p])].map(([k, t]) => `<button class="prow-pick${cur === k ? ' on' : ''}" data-action="pasta-set" data-id="${r.id}" data-p="${esc(k)}"><span class="exinfo"><b>${esc(t)}</b></span>${cur === k ? ic('check') : ''}</button>`).join('')}</div>
      <input class="search" id="pastaNova" maxlength="24" placeholder="Pasta nova (ex.: Viagem)" aria-label="Nome da pasta nova" autocomplete="off">
      <button class="btn block acc" data-action="pasta-nova" data-id="${r.id}">Criar e pôr nesta pasta</button><button class="btn block" data-action="close">Cancelar</button>`);
  },
  'pasta-set'(b) { const r = st.routines.find((x) => x.id === b.dataset.id); if (!r) return; if (b.dataset.p) r.pasta = b.dataset.p; else delete r.pasta; S.save(); closeModal(); rerender(); },
  'pasta-nova'(b) { const r = st.routines.find((x) => x.id === b.dataset.id); const nome = ($('#pastaNova')?.value || '').trim().replace(/\s+/g, ' ').slice(0, 24); if (!r) return; if (!nome) { toast('Escreva o nome da pasta'); return; } r.pasta = nome; S.save(); closeModal(); rerender(); },
  'ver-plano'() { ui.rtab = 'mine'; ui.rOpen = null; persistUi(); delete ui.scroll?.['#/rotinas:mine']; location.hash = '#/rotinas'; },
  'go-colecao'() { ui.bfil = 'all'; ui.ctab = 'badges'; persistUi(); if (location.hash === '#/conquistas/badges') rerender(); else location.hash = '#/conquistas/badges'; },
  // filtro da aba Badges: destaques, só as conquistadas ou a coleção inteira (fica lembrado)
  bfil(b) { if (!BFIL.some(([k]) => k === b.dataset.k)) return; ui.bfil = b.dataset.k; ui.ctab = 'badges'; persistUi(); if (location.hash !== '#/conquistas') history.replaceState(null, '', '#/conquistas'); rerender(); },
  // aba Avatar: abre ou fecha a gaveta das auras ou dos acabamentos, sem redesenhar a tela (o corpo 3D não pisca)
  'av-open'(b) { const k = b.dataset.k; avOpen = avOpen === k ? null : k;
    document.querySelectorAll('.avdrop').forEach((d) => d.classList.toggle('open', d.dataset.k === avOpen));
    document.querySelectorAll('.avbtn').forEach((x) => { const on = x.dataset.k === avOpen; x.classList.toggle('on', on); x.setAttribute('aria-expanded', String(on)); }); },
  // abas de Nível e conquistas: a escolhida fica lembrada; vindo de um endereço com aba ou badge, volta ao endereço simples
  'ctab'(b) { if (!isCtab(b.dataset.k)) return; ui.ctab = b.dataset.k; persistUi(); if (location.hash === '#/conquistas') { render(); window.scrollTo(0, 0); } else location.hash = '#/conquistas'; },
  'lv-all'() { ui.lvAll = !ui.lvAll; persistUi(); rerender(); },
  // conquista nova no card de conclusão: abre a janela dela ali mesmo e, ao fechar, volta ao card ("Tem que voltar pra onde estava
  // antes de abrir o badge", André, 25/11/2026). Antes ia para Nível e conquistas > Badges e ficava lá.
  'fin-badge'(b) { const h = badgePopup(b.dataset.id); if (!h) return; finVolta = { id: b.dataset.fin, hash: location.hash }; openModal(h); },
  'go-badge'(b) { closeModal(); location.hash = b.dataset.id ? `#/conquistas/${b.dataset.id}` : '#/conquistas'; },
  'av-hora'(b) { const c = AV.cfgDe(st.settings.avisos); const k = b.dataset.k === 'noite' ? 'noite' : 'dia'; st.settings.avisos = { ...c, [k]: (c[k] + +b.dataset.d + 24) % 24 }; S.save(); rerender(); avisosNow(); }, // hora de um lembrete do Android, de 0h a 23h, dando a volta
  'goal-adj'(b) { st.settings.weekGoal = Math.max(1, Math.min(7, (st.settings.weekGoal || 4) + +b.dataset.d)); st.goalLog = BD.logGoal(st.goalLog, st.settings.weekGoal); S.save(); rerender(); }, // a meta nova vale desta semana em diante
  cancel() { const a = st.active; askApp('Descartar o treino?', 'O que você fez neste treino não será salvo.', { ok: 'Descartar treino', no: 'Continuar treinando' }).then((ok) => { if (ok && st.active === a) { RT.remove(a.id); st.active = null; rest = null; N.cancelRest(); S.save(); render(); } }); },
  'ask-ok'() { askEnd(true); askClose(); },
  'ask-no'() { askEnd(false); askClose(); },
  'tech-open'(b) { openModal(techHtml(st.active.entries[+b.dataset.ei].ex, +b.dataset.ei)); },
  'tech-info'(b) { openModal(techHtml(b.dataset.id, null)); },
  'tech-set'(b) {
    const sets = st.active.entries[+b.dataset.ei].sets; const idx = sets.map((x, i) => (x.warm ? -1 : i)).filter((i) => i >= 0).pop();
    if (idx == null) { toast('Crie uma série de trabalho primeiro'); return; }
    sets[idx].tech = b.dataset.t; sets[idx].x = sets[idx].x || [];
    S.save(); closeModal(); rerender(); toast(`${TECH[b.dataset.t].nome} aplicado à série ${sets.slice(0, idx + 1).filter((x) => !x.warm).length}`);
  },
  'tech-clear'(b) { const s = st.active.entries[+b.dataset.ei].sets[+b.dataset.si]; delete s.tech; delete s.x; S.save(); rerender(); },
  'x-add'(b) {
    const en = st.active.entries[+b.dataset.ei]; const s = en.sets[+b.dataset.si]; s.x = s.x || [];
    const base = s.x.length ? +s.x[s.x.length - 1].w : +s.w; const inc = incFor(BY_ID[en.ex]) || 2.5;
    s.x.push({ w: s.tech === 'ds' ? Math.max(0, Math.round((base * 0.8) / inc) * inc) : (Number.isNaN(base) ? '' : base), r: '' });
    if (TECH_REST[s.tech]) startRest(TECH_REST[s.tech]); // o descanso certo da técnica corre ao abrir a próxima mini-série
    S.save(); rerender();
  },
  'x-del'(b) { const s = st.active.entries[+b.dataset.ei].sets[+b.dataset.si]; s.x.splice(+b.dataset.xi, 1); S.save(); rerender(); },
  'dup-toggle'(b) { // corda: série de salto simples (1×) ou duplo (2×, vale 2 séries no XP)
    const s = st.active?.entries[+b.dataset.ei]?.sets[+b.dataset.si]; if (!s) return;
    if (s.dup) delete s.dup; else s.dup = true; S.save(); rerender();
  },
  'add-set'(b) {
    const sets = st.active.entries[+b.dataset.ei].sets; const last = sets[sets.length - 1];
    const one = { w: last?.w ?? '', r: last?.r ?? 8, rpe: '', warm: false, done: false, ...(last?.dup ? { dup: true } : {}) };
    if (sets.some((x) => x.side)) sets.push({ ...one, side: 'D' }, { ...one, side: 'E' }); else sets.push(one);
    S.save(); rerender();
  },
  'warm-hint'(b) {
    if (b.dataset.fired) { delete b.dataset.fired; return; }
    toast('A = série de aquecimento. Segure o número para marcar ou desmarcar.');
  },
  'ex-menu'(b) {
    const ei = +b.dataset.ei; const en = st.active.entries[ei]; const ex = BY_ID[en.ex];
    openModal(`<h2>O que fazer com este exercício?</h2>
      <p class="hint"><b>${esc(ex?.nome || en.ex)}</b></p>
      <div class="menu-col">
        <button class="btn primary block" data-action="swap-open" data-id="${esc(en.ex)}" data-ei="${ei}">${ic('swap')} Trocar por outro exercício</button>
        <button class="btn outline block" data-action="ex-notes" data-id="${esc(en.ex)}">${ic('note')} Anotações</button>
        ${st.active.wod ? '' : `<button class="btn outline block" data-action="uni-toggle" data-ei="${ei}">${en.sets.some((x) => x.side) ? 'Voltar a uma linha por série' : 'Fazer um lado de cada vez (D e E)'}</button>`}
        <button class="btn outline block danger" data-action="rm-ex" data-ei="${ei}">${ic('x')} Remover do treino</button>
        <button class="btn ghost block" data-action="close">Cancelar</button>
      </div>`);
  },
  'uni-toggle'(b) {
    const ei = +b.dataset.ei; const en = st.active.entries[ei]; const on = !en.sets.some((x) => x.side);
    st.active.entries[ei] = on ? pairSides(en) : unpairSides(en);
    (st.settings.uni = st.settings.uni || {})[en.ex] = on; // lembra a escolha para os próximos treinos
    S.save(); closeModal(); rerender(); toast(on ? 'Direito e esquerdo em linhas separadas' : 'Uma linha por série');
  },
  'rm-ex'(b) {
    const ei = +b.dataset.ei; const en = st.active.entries[ei]; const ex = BY_ID[en.ex];
    const done = en.sets.filter((s) => s.done).length;
    let xp = 0; try { xp = done ? G.liveXP(st.active.entries, en, null, st.active?.wod).gain : 0; } catch { xp = 0; }
    openModal(`<h2>Remover exercício?</h2>
      <p class="hint"><b>${esc(ex?.nome || en.ex)}</b> sai deste treino${done ? `, junto com ${done} série${done > 1 ? 's' : ''} já feita${done > 1 ? 's' : ''}` : ''}. Você poderá desfazer por alguns segundos.</p>
      ${xp > 0 ? `<div class="card warnbox xpwarn"><b>Você vai perder ${xp} XP.</b> Se você excluir este exercício, o XP que ele rendeu neste treino (${done} série${done > 1 ? 's' : ''}${en.sets.some((s) => s.done && s.pr) ? ', com recorde' : ''}) será perdido: ele deixa de contar no XP, nos recordes e no volume.</div>` : ''}
      <div class="row gap2"><button class="btn outline grow" data-action="close">Cancelar</button><button class="btn primary grow danger" data-action="rm-ex-yes" data-ei="${ei}">Remover</button></div>`);
  },
  'rm-ex-yes'(b) {
    const a = st.active; const ei = +b.dataset.ei; const [en] = a.entries.splice(ei, 1);
    S.save(); closeModal(); rerender();
    toast('Exercício removido', { label: 'Desfazer', fn: () => {
      if (st.active !== a) return; // o treino mudou ou terminou: não há o que restaurar
      a.entries.splice(Math.min(ei, a.entries.length), 0, en); S.save(); rerender(); toast('Exercício restaurado');
    } });
  },
  done(b) {
    const en = st.active.entries[+b.dataset.ei]; const s = en.sets[+b.dataset.si];
    if (s.done) { s.done = false; s.pr = false; S.save(); rerender(); return; }
    const row = b.closest('.srow');
    const sec = CR.stopForDone(s); if (sec != null) { const rIn = $('[data-f=r]', row); if (rIn) rIn.value = showR(BY_ID[en.ex], sec); } // ✓ para o cronômetro e fixa o tempo exato
    const w = num($('[data-f=w]', row).value); const r = (BY_ID[en.ex]?.time ? parseTime : num)($('[data-f=r]', row).value); const rpe = num($('[data-f=rpe]', row).value);
    const pinEl = $('[data-f=p]', row); const pn = pinEl ? num(pinEl.value) : NaN;
    if (!(r > 0)) { toast('Informe as repetições'); return; }
    if (Number.isNaN(w) || w < 0) { toast('Informe a carga (0 para peso do corpo)'); return; }
    const wk = st.active; if (wk.paused) { pausaTreino(wk, false); toast('Treino retomado'); } // concluir exercício com o relógio pausado volta a contar
    Object.assign(s, { w, r, rpe: Number.isNaN(rpe) ? '' : rpe, p: Number.isNaN(pn) ? '' : pn, done: true });
    delete s.timer; delete s.timerW; delete s.gps; // cronômetro e GPS da série: o tempo e os km já foram para `r` e `km`
    const kmEl = $('[data-f=km]', row); if (kmEl) { const km = num(kmEl.value); if (Number.isNaN(km)) delete s.km; else s.km = km; }
    if (!s.warm) {
      const time = G.objOf(en, BY_ID[en.ex]) || false; const best = G.recordBest(historyOf(en.ex).flatMap((h) => h.sets), !!time);
      if (G.beatsRecord(best, s, time)) {
        s.pr = true;
        toast(time === 'distancia' ? `Novo recorde: ${fmt(s.km)} km` : time === 'velocidade' ? `Novo recorde de ritmo: ${paceTxt(s.r / s.km)}/km` : time ? `Novo recorde: ${mmss(r)}` : SJ.isJump(en.ex) ? `Novo recorde: ${SJ.jumpText(r, s.dup)}` : w > 0 ? `Novo recorde! 1RM estimado ≈ ${fmt(Math.round(E.e1rm(w, r)))} kg` : `Novo recorde: ${r} repetições`);
      }
      if (s.tech) toast('Faça as mini-séries abaixo; depois toque em Iniciar descanso');
      else if (st.active.wod) WOD.afterDone(st.active, +b.dataset.si, +b.dataset.ei);
      else if (st.settings.autoRest !== false) startRest(st.settings.rest);
    }
    S.save(); rerender();
    // o card volta à tela orientado pelo rodapé, como ao abrir e fechar a roda (pedido do André, 01/12/2026); espera o rerender devolver a rolagem
    setTimeout(() => { const card = document.querySelector(`.entry[data-ei="${b.dataset.ei}"]`); if (card?.isConnected) card.scrollIntoView({ block: 'end', behavior: 'smooth' }); }, 40);
    if (ANIM_ON) { const nb = document.querySelector(`.chk[data-ei="${b.dataset.ei}"][data-si="${b.dataset.si}"]`); nb?.classList.add('pop'); nb?.closest('.srow')?.classList.add('flash'); }
    if (!WOD.noBurst(st.active) && P.closesExercise(en, +b.dataset.si)) exerciseBurst(en, +b.dataset.si); // AMRAP: o exercício não "fecha" a cada rodada
  },
  /** Conclui, na ordem, todas as séries ainda abertas do exercício: cada uma passa pelo mesmo caminho do ✓ (valida, recorde, descanso, comemoração). */
  'done-all'(b) {
    const ei = +b.dataset.ei; const en = st.active?.entries[ei]; if (!en) return;
    for (let n = 0; n < 80; n++) {
      const si = en.sets.findIndex((x) => !x.done); if (si < 0) break;
      const btn = document.querySelector(`.chk[data-action=done][data-ei="${ei}"][data-si="${si}"]`); if (!btn) break;
      actions.done(btn);
      if (!en.sets[si].done) break; // faltou carga ou repetições: o aviso já apareceu, para por aqui
    }
  },
  plates(b) {
    const ei = +b.dataset.ei; const en = st.active.entries[ei];
    const w = num(String(en.sets.find((x) => !x.done && !x.warm)?.w ?? en.sets[0]?.w ?? ''));
    const p = E.plates(Number.isNaN(w) ? 0 : w, st.settings.bar, st.settings.plates);
    const counts = {}; for (const x of p.perSide || []) counts[x] = (counts[x] || 0) + 1;
    plateEdit = { ei, counts, typed: Number.isNaN(w) ? 0 : w, exact: p.exact };
    openModal(platesHtml());
  },
  'pl-step'(b) {
    const d = plateEdit; if (!d) return;
    const w = +b.dataset.w; const max = Math.floor((st.settings.plates.find((x) => x.w === w)?.n ?? 0) / 2);
    d.counts[w] = Math.max(0, Math.min(max, (d.counts[w] || 0) + +b.dataset.d)); d.exact = true;
    const total = plateTotal(d); // o peso das séries muda junto, na hora
    for (const x of st.active.entries[d.ei].sets) if (!x.done && !x.warm) x.w = total;
    S.save(); $('#dlgbody').innerHTML = platesHtml(); rerender();
  },
  pin(b) { openModal(pinHtml(+b.dataset.ei)); },
  'pin-apply'(b) {
    const en = st.active.entries[+b.dataset.ei]; const kg = num($('#pinKg').value);
    if (!(kg > 0)) { toast('Informe quantos kg tem cada chapa'); return; }
    const first = num($('#pinFirst').value);
    en.pin = { kg, ...(first > 0 ? { first } : {}) }; st.settings.pinKg = { ...(st.settings.pinKg || {}), [en.ex]: { ...en.pin } };
    applyPin(en); S.save(); closeModal(); rerender();
  },
  'pin-off'(b) { delete st.active.entries[+b.dataset.ei].pin; S.save(); closeModal(); rerender(); toast('Pino desligado: o peso volta a ser manual'); },
  'nav-settings'(b) { // data-t = aba dos Ajustes, data-g = grupo a abrir e mostrar (ex.: pesos + barra = as anilhas)
    closeModal(); const g = b?.dataset.g || '';
    if (!g) { location.hash = '#/ajustes'; return; }
    ajIr = g; const alvo = `#/ajustes/${ATABS[b.dataset.t] ? b.dataset.t : 'ui'}`;
    if (location.hash === alvo) { render(); restoreScroll(); } else location.hash = alvo;
  },
  'plate-add'() { openModal(platePicker()); },
  'plate-pick'(b) { addPlate(+b.dataset.w); },
  'plate-custom'() { const w = num($('#plCustom')?.value ?? ''); if (!(w > 0) || w > 100) { toast('Informe o peso da anilha em kg'); return; } addPlate(Math.round(w * 100) / 100); },
  'plate-n'(b) { const p = st.settings.plates[+b.dataset.i]; if (!p) return; p.n = Math.max(0, p.n + +b.dataset.d); S.save(); rerender(); },
  'plate-del'(b) { st.settings.plates.splice(+b.dataset.i, 1); S.save(); rerender(); },
  'bar-set'(b) { st.settings.bar = +b.dataset.w; S.save(); rerender(); },
  'inc-step'(b) { const k = b.dataset.k; st.settings.increments[k] = EQ.stepValue(st.settings.increments[k] ?? 2.5, +b.dataset.d); S.save(); rerender(); },
  'pin-forget'(b) { if (!st.settings.pinKg) return; delete st.settings.pinKg[b.dataset.ex]; S.save(); rerender(); toast('Pino esquecido: no próximo treino o app pergunta de novo'); },
  'add-ex'() {
    pickCb = (id) => { addExerciseToActive(id); closeModal(); rerender(); };
    openPick('Adicionar exercício', true);
  },
  'add-ex-direct'(b) {
    if (!st.active) startWorkout('Treino livre', null, [newEntryU(b.dataset.id, 3, ...goalReps(b.dataset.id))]);
    else { addExerciseToActive(b.dataset.id); location.hash = '#/treino'; }
  },
  pick(b) { pickPreview(b.dataset.id); }, // toca no exercício: abre o cartão com a descrição para decidir
  'pick-add'(b) { pickCb?.(b.dataset.id); },
  'pick-back'() { openPick(pickCtx.title, pickCtx.mine, pickCtx.q, pickCtx.chips, pickCtx.notas); },
  'pick-q'(b) { // atalho da busca: 1º toque liga, 2º exclui, 3º desliga; os outros atalhos e o texto continuam valendo
    pickCtx.chips = BU.cycleChip(pickCtx.chips, b.dataset.q);
    RX.mantem($('#pquick'), () => { $('#pquick').innerHTML = pickQuick(pickCtx.chips, pickCtx.notas); }); // a fileira não volta ao primeiro atalho (30/11/2026)
    $('#plist').innerHTML = exList(pickFilter(), 'pick', 40);
  },
  close: closeModal,
  back(b) { // seta do app: histórico do WebView; sem ele (app reaberto), usa a pilha de telas guardada
    if (rotinaSaida(() => actions.back(b))) return; // rotina sem nome ou com mudanças: pergunta antes (depois de descartar, a rotina não existe e segue)
    if (history.length > 1) history.back(); else if (stk().length > 1) { backNav = true; travel = true; location.hash = stk()[stk().length - 2]; } else location.hash = b.dataset.fb || '#/treino';
  },
  'go-home'() { location.hash = '#/inicio'; },
  'pause-wk'() {
    const a = st.active; if (!a) return;
    pausaTreino(a, !a.paused);
    S.save(); rerender();
  },
  'targets-toggle'() { targetsOpen = !targetsOpen; rerender(); },
  /** Anotações do exercício durante o treino: ler, escrever e apagar sem sair da tela; ao fechar, o aviso do card é refeito. */
  'ex-notes'(b) {
    const id = b.dataset.id; const ex = BY_ID[id]; noteEdit = null;
    openModal(`<h2>Anotações</h2><p class="hint"><b>${esc(ex?.nome || id)}</b></p>
      <div id="notelist">${notesHtml(id)}</div>
      <textarea class="note" data-f="note" data-id="${esc(id)}" rows="3" maxlength="${NT.MAX_TEXTO}" placeholder="Escreva uma anotação ou dica pessoal"></textarea>
      <button class="btn small block" data-action="note-save" data-id="${esc(id)}">Salvar anotação</button>
      <button class="btn block ghost" data-action="notes-close">Fechar</button>`);
  },
  'notes-close'() { closeModal(); rerender(); },
  'note-save'(b) { if (!saveNote(b.dataset.id, $('textarea.note[data-f=note]')) && Date.now() - notaSalvaEm > 1500) toast('Escreva a anotação'); }, // se o campo acabou de guardar ao perder o foco, o botão não reclama
  'note-edit'(b) { noteEdit = { id: b.dataset.id, n: b.dataset.n }; notesRefresh(b.dataset.id); $('#noteEditTa')?.focus(); },
  'note-edit-cancel'(b) { noteEdit = null; notesRefresh(b.dataset.id); },
  'note-edit-ok'(b) {
    const id = b.dataset.id; const n = b.dataset.n; const t = NT.limpo($('#noteEditTa')?.value); noteEdit = null;
    if (n === 'old') { if (t) st.notes[id] = t; else delete st.notes[id]; } else st.noteLog = NT.trocar(st.noteLog, id, n, t);
    S.save(); notesRefresh(id);
  },
  'note-del'(b) { // apaga a anotação, com Desfazer
    const id = b.dataset.id; const n = b.dataset.n; noteEdit = null;
    const antes = { notes: st.notes[id], log: st.noteLog };
    if (n === 'old') delete st.notes[id]; else st.noteLog = NT.tirar(st.noteLog, id, n);
    S.save(); notesRefresh(id);
    toast('Anotação apagada', { label: 'Desfazer', fn: () => { if (antes.notes != null) st.notes[id] = antes.notes; st.noteLog = antes.log; S.save(); notesRefresh(id); } });
  },
  'ent-toggle'(b) { const en = st.active?.entries[+b.dataset.ei]; if (!en) return; if (recolhidos.has(en)) recolhidos.delete(en); else recolhidos.add(en); rerender(); }, // recolher ou abrir o card do exercício (só a tela)
  'ent-all'() { const l = st.active?.entries || []; const tudo = l.every((en) => recolhidos.has(en)); l.forEach((en) => (tudo ? recolhidos.delete(en) : recolhidos.add(en))); rerender(); },
  'sug-toggle'(b) { const id = b.dataset.id; if (sugOpen.has(id)) sugOpen.delete(id); else sugOpen.add(id); rerender(); },
  'sug-progress'(b) { location.hash = `#/ex/${encodeURIComponent(b.dataset.id)}`; },
  'sug-apply'(b) {
    const en = st.active.entries.find((x) => x.ex === b.dataset.id); if (!en) return;
    const sug = sugDe(en, BY_ID[en.ex]);
    let n = 0;
    for (const s of en.sets) { if (s.done) continue; if (sug.w != null) s.w = sug.w; s.r = sug.r; n++; }
    S.save(); rerender(); toast(n ? `Aplicado a ${n} série${n > 1 ? 's' : ''}: ${sug.w != null ? `${fmt(sug.w)} kg × ` : ''}${sug.r}` : 'Todas as séries já foram concluídas');
  },
  /** "por quê?" no card do exercício (etapa 5): as mesmas linhas da tela do plano (Papel, Escolha, Troca, Dose, Carga). */
  'pq-info'(b) { const en = st.active?.entries[+b.dataset.ei]; const it = en && planoItem(en); if (it) pqModal(it); },
  /** Resposta ao teste da carga de começo: ajusta só as séries ainda não feitas deste exercício, neste treino. */
  'carga-teste'(b) {
    const en = st.active?.entries[+b.dataset.ei]; const t = en && testePend(en); if (!t) return; const v = b.dataset.v;
    const nova = PLN.cargaDepoisDoTeste(t.it.pq, t.kg, v, incFor(BY_ID[en.ex])); // o passo é o dos Ajustes ("Quanto a carga sobe de cada vez"), o mesmo da sugestão de carga e dos botões − e +
    testeResp.set(`${st.active.id}:${en.ex}`, v === 'certo' ? Infinity : t.si);
    if (nova !== t.kg) en.sets.forEach((s, i) => { if (i > t.si && !s.done) s.w = nova; });
    S.save(); rerender();
    toast(v === 'certo' ? `Carga certa: ${fmt(t.kg)} kg. O app segue daqui pelo seu histórico.` : nova === t.kg ? `${fmt(t.kg)} kg já é a menor carga: faça menos repetições nas próximas séries.` : `Próximas séries com ${fmt(nova)} kg`);
  },
  reorder() { openModal(reorderHtml()); },
  'reorder-done'() { closeModal(); rerender(); },
  timers() { openModal(timersHtml()); },
  'tb-adj'(b) {
    const t = tabataCfg(); const k = b.dataset.k; const lim = { work: [5, 300, 5], rs: [0, 300, 5], rounds: [1, 30, 1] }[k];
    t[k] = Math.max(lim[0], Math.min(lim[1], t[k] + +b.dataset.d * lim[2])); ui.tabata = t; persistUi(); $('#dlgbody').innerHTML = timersHtml();
  },
  'tb-preset'(b) { ui.tabata = { work: +b.dataset.w, rs: +b.dataset.r, rounds: +b.dataset.n }; persistUi(); $('#dlgbody').innerHTML = timersHtml(); },
  'tb-start'() { closeModal(); startTabata(tabataCfg()); },
  'tm-tab'(b) { tmTab = b.dataset.k; $('#dlgbody').innerHTML = timersHtml(); },
  'tm-start'(b) { closeModal(); startRest(+b.dataset.s); },
  'tm-custom'() {
    const m = Math.max(0, Math.round(num($('#tmMin').value) || 0)); const s2 = Math.max(0, Math.round(num($('#tmSec').value) || 0));
    const total = m * 60 + s2; if (total < 1) { toast('Informe o tempo'); return; }
    closeModal(); startRest(total);
  },
  'tm-default'(b) { st.settings.rest = Math.max(15, Math.min(600, st.settings.rest + +b.dataset.d)); S.save(); $('#dlgbody').innerHTML = timersHtml(); },
  'sw-toggle'() { if (sw.running) { sw.acc += performance.now() - sw.t0; sw.running = false; } else { sw.t0 = performance.now(); sw.running = true; } $('#dlgbody').innerHTML = timersHtml(); },
  'sw-lap'() { const t = swMs(); const prev = sw.laps[0]?.total || 0; sw.laps.unshift({ total: t, split: t - prev }); $('#dlgbody').innerHTML = timersHtml(); },
  'sw-reset'() { sw = { running: false, t0: 0, acc: 0, laps: [] }; $('#dlgbody').innerHTML = timersHtml(); },
  'rest-mini'() { ui.restMini = !ui.restMini; persistUi(); applyRestLayout(); },
  'rest-reset-pos'() { ui.restPos = null; persistUi(); applyRestLayout(); toast('Relógio voltou ao lugar padrão'); },
  'lib-muscle'(b) { lib.muscle = b.dataset.m; lib.reg = null; lib.limit = 60; location.hash = '#/biblioteca'; },
  'ex-to-routine'(b) {
    const ex = BY_ID[b.dataset.id]; if (!ex) return;
    openModal(`<h2>Incluir em qual rotina?</h2><p class="hint"><b>${esc(ex.nome)}</b> entra no fim da rotina escolhida.</p>
      <div class="plist extol">${st.routines.map((r) => `<button class="prow-pick"${rkAttr(r)} data-action="ex-to-pick" data-id="${esc(ex.id)}" data-rid="${r.id}">${itemsThumb(r.items, 'pt')}<span class="exinfo"><b>${esc(r.name)}</b><small class="muted">${r.items.length} exercício${r.items.length === 1 ? '' : 's'}${r.items.some((i) => i.ex === ex.id) ? ' · já tem este' : ''}</small></span></button>`).join('')}</div>
      <label class="field col newrt">Ou numa rotina nova<input id="exNewName" class="cfield" value="Nova rotina" maxlength="40" autocomplete="off" enterkeyhint="done"></label>
      <div class="row gap2"><button class="btn outline grow" data-action="close">Cancelar</button><button class="btn primary grow" data-action="ex-to-new" data-id="${esc(ex.id)}">Criar e incluir</button></div>`);
  },
  'ex-to-pick'(b) {
    const r = st.routines.find((x) => x.id === b.dataset.rid); const id = b.dataset.id; if (!r || !BY_ID[id]) return;
    r.items.push(r.wod ? WOD.newItem(id, r.wod) : { ex: id, sets: 3, min: goalReps(id)[0], max: goalReps(id)[1] }); S.save(); closeModal(); rerender();
    toast(`${BY_ID[id].nome} incluído em "${r.name}"`);
  },
  'ex-to-new'(b) {
    const id = b.dataset.id; if (!BY_ID[id]) return;
    const name = ($('#exNewName')?.value || '').trim() || 'Nova rotina';
    const r = { id: S.uid(), name, items: [{ ex: id, sets: 3, min: goalReps(id)[0], max: goalReps(id)[1] }] };
    st.routines.push(r); S.save(); closeModal(); rerender(); toast(`Rotina "${name}" criada com ${BY_ID[id].nome}`);
  },
  'open-ex'(b) { location.hash = `#/ex/${encodeURIComponent(b.dataset.id)}`; },
  chip(b) { // 3 toques (26/11/2026): liga o músculo, exclui ele da lista, desliga; "Todos" limpa tudo
    const m = b.dataset.m || null;
    const antes = lib.muscle;
    if (!m) { lib.muscle = null; lib.not = []; } else if (lib.muscle === m) { lib.muscle = null; lib.not = [...lib.not, m]; } else if (lib.not.includes(m)) lib.not = lib.not.filter((x) => x !== m); else lib.muscle = m;
    if (lib.muscle !== antes) lib.reg = null; // trocar ou desligar o músculo desliga a parte (só tirar a exclusão de outro não)
    lib.limit = 60; render();
  },
  rchip(b) { // parte do músculo escolhido: liga, outro toque desliga
    const r = b.dataset.r; if (RG.REGIONS[r]?.g !== lib.muscle) return;
    lib.reg = lib.reg === r ? null : r; lib.limit = 60; render();
  },
  favfilter() { lib.fav = !lib.fav; lib.limit = 60; render(); },
  notesfilter() { lib.notas = !lib.notas; lib.limit = 60; render(); },
  'pick-notas'() { // atalho "Com notas" da busca ao adicionar: liga e desliga, junto com o texto e os outros atalhos
    pickCtx.notas = !pickCtx.notas;
    RX.mantem($('#pquick'), () => { $('#pquick').innerHTML = pickQuick(pickCtx.chips, pickCtx.notas); });
    $('#plist').innerHTML = exList(pickFilter(), 'pick', 40);
  },
  'cat-open'() { openModal(catSheet()); },
  'cat-set'(b) { lib.cat = CATEGORIES[b.dataset.k] ? b.dataset.k : ''; lib.limit = 60; closeModal(); render(); },
  'lib-heat'(b) { // troca o período do mapa de calor sem remontar a tela (o 3D e o filtro aberto ficam)
    lib.heat = b.dataset.k;
    document.querySelectorAll('[data-action=lib-heat]').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
    B3.setColors(libColors());
    const box = document.getElementById('libbody'); if (box) box.dataset.heat = heatKeys();
  },
  more() { lib.limit += 60; $('#list').innerHTML = exList(lib, 'open-ex', lib.limit); },
  fav(b) { const id = b.dataset.id; if (st.fav[id]) delete st.fav[id]; else st.fav[id] = true; S.save(); rerender(); },
  'anim-play'() { anim.paused = !anim.paused; rerender(); },
  'anim-speed'() { anim.ms = anim.ms === 700 ? 350 : anim.ms === 350 ? 1400 : anim.ms === 1400 ? 1050 : 700; restartAnim(); rerender(); },
  metric(b) { metric = b.dataset.k; rerender(); },
  eq(b) {
    const k = b.dataset.k; const eq = st.settings.equipment;
    st.settings.equipment = eq.includes(k) ? eq.filter((x) => x !== k) : [...eq, k];
    S.save(); rerender();
  },
  'rest-add'() { adjustRest(15); },
  'rest-sub'() { adjustRest(-15); },
  'rest-skip'() { rest = null; N.cancelRest(); tick(); },
  atab(b) { atab = ATABS[b.dataset.k] ? b.dataset.k : 'ui'; if (location.hash !== '#/ajustes') history.replaceState(null, '', '#/ajustes'); render(); window.scrollTo(0, 0); },
  rtab(b) {
    const k = b.dataset.k;
    if (k === 'ex') { location.hash = '#/biblioteca'; return; }
    if (location.hash.startsWith('#/rotinas')) ui.scroll[skey()] = window.scrollY; // guarda a posição da aba que está saindo
    ui.rtab = k; persistUi();
    if (location.hash.startsWith('#/rotinas')) { render(); restoreScroll(); } else location.hash = '#/rotinas';
  },
  'r-toggle'(b) { // só um cartão aberto por vez; o aberto fica guardado ao voltar para a tela
    ui.rOpen = ui.rOpen === b.dataset.id ? null : b.dataset.id; persistUi(); rerender();
    if (ui.rOpen) $(`[data-rid="${ui.rOpen}"]`)?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  },
  'create-open'() { openModal(CRI.createHtml()); }, // cartões grandes com ilustração (js/criar.js)
  'go-explore'() { closeModal(); location.hash = '#/rotinas/explorar'; },
  'day-pick'(b) { openModal(dayPickerHtml(+b.dataset.d)); },
  'dp-fil'(b) { dpfil = b.dataset.k || ''; openModal(dayPickerHtml(dpd, false)); }, // o mesmo filtro de Minhas rotinas, dentro da folha do dia
  'day-set'(b) {
    st.agenda = AG.setDay(st.agenda, +b.dataset.d, b.dataset.id || null); S.save(); closeModal(); rerender(); avisosNow();
  },
  'names-clean'() {
    const sug = AG.nameSuggestions(st.routines);
    for (const x of sug) { const r = st.routines.find((y) => y.id === x.id); if (r) { r.prevName = r.name; r.name = x.to; } }
    ui.namesSeen = true; persistUi(); S.save(); rerender();
    toast(`${sug.length} nome${sug.length > 1 ? 's' : ''} limpo${sug.length > 1 ? 's' : ''}. O nome anterior fica guardado no backup.`);
  },
  'names-keep'() { ui.namesSeen = true; persistUi(); rerender(); },
  'rest-all'() { // todos os dias sem plano viram descanso programado, com desfazer (pedido aceito pelo André, 25/11/2026)
    const antes = st.agenda; const { agenda, n } = AG.restAll(st.agenda); if (!n) return;
    st.agenda = agenda; S.save(); rerender(); avisosNow();
    toast(`${n} dia${n === 1 ? ' marcado' : 's marcados'} como descanso`, { label: 'Desfazer', fn: () => { st.agenda = antes; S.save(); rerender(); avisosNow(); } });
  },
  'treino-pick'() { openModal(pickerHtml()); },
  'treino-pick-set'(b) { ui.pick = { day: DAY_KEY(), id: b.dataset.id }; ui.tAll = false; persistUi(); closeModal(); rerender(); },
  't-all'() { ui.tAll = !ui.tAll; persistUi(); rerender(); },
  'new-routine'() { closeModal(); const r = { id: S.uid(), name: 'Nova rotina', items: [] }; st.routines.push(r); S.save(); location.hash = `#/rotina/${r.id}`; },
  'gen-open'(b) { // primeiro passo de "Músculos"; ao voltar do assistente (keep) a escolha continua
    closeModal(); if (!b?.dataset?.keep) genSel = new Set(); genMode = true; genSimple = false;
    openModal(`${CRI.head('Músculos', 'create-open')}${bodyView({}, { rotate: true })}<button class="linkbtn inl" data-action="gen-simple">Mapa simples</button><p class="hint center" id="gensel">Toque nos músculos</p>
      <div class="chips" id="genchips">${Object.entries(MUSCLES).map(([k, v]) => `<button class="chip" data-action="gen-toggle" data-m="${k}">${v}</button>`).join('')}</div>
      <button class="btn primary block" data-action="gen-create">Continuar</button>`);
    const sync = () => { if (genSel.size) genRefresh(); };
    Promise.resolve(mount3d()).then((ok) => { if (ok === false && genMode) genFallback(); sync(); }).catch(() => { if (genMode) genFallback(); sync(); });
  },
  'gen-toggle'(b) { genPick(b.dataset.m); },
  'gen-simple'() { genFallback(); },
  'gen-create'() {
    if (!genSel.size) { toast('Escolha ao menos um músculo'); return; }
    const ms = [...genSel];
    genMode = false; genSimple = false; B3.detach();
    CRI.fromMuscles(ms); // segue: quantos exercícios, quantos dias, pronto (js/criar.js)
  },
  'build-go'() {
    const o = { equip: $('#bEquip').value, per: $('#bPer').value, avoid: $('#bAvoid').checked, fav: $('#bFav').checked };
    st.settings.build = o; S.save(); const go = buildNext; buildNext = null; if (go) go(o);
  },
  'tpl-add'(b) { askBuild((o) => { closeModal(); actions['tpl-make'](b, o); }); },
  'tpl-make'(b, o) {
    const t = TEMPLATES[+b.dataset.i]; let n = 0;
    for (const [name, ms] of t.days) if (createRoutine(name, ms, ms.length >= 5 ? 1 : 2, o)) n++;
    toast(n ? `${n} rotina${n > 1 ? 's' : ''} adicionada${n > 1 ? 's' : ''}` : 'Nenhum exercício disponível com seu equipamento');
    if (n) { ui.rtab = 'mine'; persistUi(); location.hash = '#/rotinas'; render(); }
  },
  'r-add'(b) {
    pickCb = (id) => { const r = rotinaDe(b.dataset.id); r.items.push(r.wod ? WOD.newItem(id, r.wod) : { ex: id, sets: 3, min: goalReps(id)[0], max: goalReps(id)[1] }); S.save(); closeModal(); rerender(); };
    openPick('Adicionar à rotina', false, b.dataset.q || ''); // o botão do aviso das partes do músculo já chega buscando a parte
  },
  // trocar na edição de rotina (pedido do André, 08/12/2026: "quero poder trocar um exercício também, e não somente excluir"): a folha da troca do plano
  'r-troca'(b) {
    const r = rotinaDe(b.dataset.id); const it = r?.items[+b.dataset.i]; if (!it || !BY_ID[it.ex]) return;
    const resp = st.subida?.resp || {}; const antes = rTrocas.get(it) || []; const orig = antes[antes.length - 1]?.ex;
    const sem = it.pq ? {} : { volta: [...new Set([antes[0]?.ex, orig])].filter((id) => id && id !== it.ex), orig, origTxt: 'o da rotina' };
    abrirTroca({ item: it, fora: r.items.map((x) => x.ex), lugar: resp.place || 'gym', ...sem, onPick: (novo, motivo, lembrou) => {
      const k = r.items.indexOf(it); if (k < 0) return; let n;
      if (it.pq) n = PLN.trocarItem(it, novo, motivo, { byId: BY_ID, resp });
      else { const t = PLN.trocarLivre(it, novo, { byId: BY_ID, faixa: goalReps(novo), antes }); n = t.item; if (t.antes.length) rTrocas.set(n, t.antes); }
      r.items[k] = n; rerender();
      toast(`Trocado por ${BY_ID[novo].nome}`, { label: 'Desfazer', fn: () => { const j = r.items.indexOf(n); if (j >= 0) r.items[j] = it; if (lembrou && st.settings.evita) { delete st.settings.evita[it.ex]; if (!Object.keys(st.settings.evita).length) delete st.settings.evita; } S.save(); rerender(); } });
    } });
  },
  'r-del'(b) {
    const r = rotinaDe(b.dataset.id); const it = r.items[+b.dataset.i]; const ex = BY_ID[it.ex];
    openModal(`<h2>Remover da rotina?</h2>
      <p class="hint"><b>${esc(ex?.nome || it.ex)}</b> sai da rotina "${esc(r.name)}". O histórico de treinos é mantido e você poderá desfazer por alguns segundos.</p>
      <div class="row gap2"><button class="btn outline grow" data-action="close">Cancelar</button><button class="btn primary grow danger" data-action="r-del-yes" data-id="${r.id}" data-i="${b.dataset.i}">Remover</button></div>`);
  },
  'r-del-yes'(b) {
    const r = rotinaDe(b.dataset.id); const i = +b.dataset.i; const [it] = r.items.splice(i, 1);
    S.save(); closeModal(); rerender();
    toast('Exercício removido da rotina', { label: 'Desfazer', fn: () => {
      const cur = rotinaDe(r.id); if (!cur) return; // a rotina foi excluída entretanto
      cur.items.splice(Math.min(i, cur.items.length), 0, it); S.save(); rerender(); toast('Exercício restaurado');
    } });
  },
  'rmud-ficar'() { saidaPend = null; closeModal(); },
  'rmud-aqui'() { const ir = saidaPend; saidaPend = null; edSnap = null; closeModal(); ir?.(); },
  'rmud-nova'() { // a original volta como estava; as mudanças viram uma rotina nova (o nome muda se a pessoa não mudou)
    const ir = saidaPend; saidaPend = null; const snap = edSnap; edSnap = null; closeModal();
    const i = st.routines.findIndex((x) => x.id === snap?.id); if (i < 0) { ir?.(); return; }
    const mud = st.routines[i]; st.routines[i] = structuredClone(snap.r);
    const nova = rotinaCopia(mud, mud.name); st.routines.splice(i + 1, 0, nova); S.save();
    ir?.(); toast(`Rotina "${nova.name}" criada`);
  },
  'rsn-ficar'() { saidaPend = null; closeModal(); view.querySelector('[data-f=rname]')?.focus(); },
  'rsn-sair'(b) { // rotina sem nome: descarta, segue para onde ia e oferece Desfazer
    const i = st.routines.findIndex((x) => x.id === b.dataset.id); const ir = saidaPend; saidaPend = null; semNome = null; closeModal();
    if (i < 0) { ir?.(); return; }
    const [r] = st.routines.splice(i, 1); const agendaBefore = JSON.parse(JSON.stringify(st.agenda));
    st.agenda = AG.repairAgenda(st.agenda, st.routines); S.save();
    if (ir) ir(); else location.hash = '#/rotinas';
    toast('Rotina sem nome descartada', { label: 'Desfazer', fn: () => {
      if (st.routines.some((x) => x.id === r.id)) return;
      st.routines.splice(Math.min(i, st.routines.length), 0, r); st.agenda = AG.repairAgenda(agendaBefore, st.routines); S.save(); render(); toast('Rotina restaurada');
    } });
  },
  'r-delete'(b) {
    const r = st.routines.find((x) => x.id === b.dataset.id); if (!r) return;
    const days = (st.agenda?.days || []).filter((id) => id === r.id).length;
    openModal(`<h2>Excluir rotina?</h2>
      <p class="hint"><b>${esc(r.name)}</b> (${r.items.length} exercício${r.items.length === 1 ? '' : 's'}) será excluída${days ? ` e sai de ${days} dia${days > 1 ? 's' : ''} da agenda` : ''}. O histórico de treinos é mantido e você poderá desfazer por alguns segundos.</p>
      <div class="row gap2"><button class="btn outline grow" data-action="close">Cancelar</button><button class="btn primary grow danger" data-action="r-delete-yes" data-id="${r.id}">Excluir</button></div>`);
  },
  'r-delete-yes'(b) {
    const i = st.routines.findIndex((x) => x.id === b.dataset.id); if (i < 0) return;
    const [r] = st.routines.splice(i, 1); const agendaBefore = JSON.parse(JSON.stringify(st.agenda));
    st.agenda = AG.repairAgenda(st.agenda, st.routines); S.save(); closeModal(); location.hash = '#/rotinas'; render();
    toast('Rotina excluída', { label: 'Desfazer', fn: () => {
      if (st.routines.some((x) => x.id === r.id)) return;
      st.routines.splice(Math.min(i, st.routines.length), 0, r); st.agenda = AG.repairAgenda(agendaBefore, st.routines); S.save(); render(); toast('Rotina restaurada');
    } });
  },
  rot3d() { B3.setSide(B3.currentSide() === 'front' ? 'back' : 'front'); },
  'rec-workout'() {
    const rec = recov();
    const fresh = PRIORITY.filter((m) => rec[m].pct >= 85).slice(0, 4);
    if (!fresh.length) { toast('Sem músculos descansados ou exercícios disponíveis'); return; }
    askBuild((o) => {
      const items = E.buildRoutine(EXERCISES, fresh, st.settings.equipment, 2, st.body?.profile?.goal, buildOpts(o));
      closeModal();
      if (!items.length) { toast('Sem músculos descansados ou exercícios disponíveis'); return; }
      startWorkout(`Descansados: ${fresh.map((m) => MUSCLES[m]).join(', ')}`.slice(0, 48), null, items.map((i) => newEntryU(i.ex, i.sets, i.min, i.max)));
    });
  },
  mode(b) { sum.mode = b.dataset.k; render(); },
  stab(b) { stab = ['corpo', 'geral'].includes(b.dataset.k) ? b.dataset.k : 'stats'; if (location.hash !== '#/resumo') history.replaceState(null, '', '#/resumo'); render(); window.scrollTo(0, 0); },
  shift(b) { sum.ref = shiftRef(sum.mode, sum.ref, +b.dataset.d); render(); },
  'pick-day'(b) { sum = { mode: 'day', ref: +b.dataset.t }; render(); window.scrollTo(0, 0); }, // fica na aba Geral: o calendário, os treinos e as conquistas daquele dia
  'ex-tab'(b) { exTab = b.dataset.k; rerender(); },
  'ex-more'() { exHistN += 10; rerender(); },
  'grade-help'(b) { const s = st.sessions.find((x) => x.id === b.dataset.id); if (s) gradeHelp(s); },
  'sess-prog'(b) { location.hash = `#/ex/${encodeURIComponent(b.dataset.id)}`; setTimeout(() => document.getElementById('evolucao')?.scrollIntoView({ block: 'start' }), 80); },
  'sess-del'(b) { // 30/11/2026: o aviso diz tudo o que sai junto (XP, nível, badges, recordes, cume, movimento)
    const s = st.sessions.find((x) => x.id === b.dataset.id); if (!s) return;
    const p = perdaDe(s); const nome = (k) => esc(CU.nome(k));
    const itens = [
      `<li><b>−${p.xp} XP</b>${p.L1.level < p.L0.level ? `: o nível volta de ${p.L0.level} para ${p.L1.level}` : ''}</li>`,
      p.badges.length ? `<li>Badge${p.badges.length > 1 ? 's' : ''}: <b>${p.badges.map((x) => esc(x.nome)).join(', ')}</b></li>` : '',
      ...p.vias.map((v) => `<li>Via clássica: <b>${esc(v.nome)} · ${VI.marcasTxt(v.marcas)}</b></li>`),
      p.recs.length ? `<li>Recorde${p.recs.length > 1 ? 's' : ''} deste treino: ${p.recs.map(esc).join(', ')}</li>` : '',
      p.tirou.cumes.length ? `<li>Cume: <b>${p.tirou.cumes.map(nome).join(', ')}</b></li>` : '',
      p.tirou.anim.length ? `<li>Movimento do cume ${p.tirou.anim.map(nome).join(', ')}</li>` : '',
      p.tirou.oferta ? '<li>A escolha de cume que estava em aberto</li>' : '',
      p.tirouP.pedras.length ? `<li>Pedra: <b>${p.tirouP.pedras.map(nome).join(', ')}</b></li>` : '',
      p.tirouP.oferta ? '<li>A escolha de pedra que estava em aberto</li>' : '',
    ].join('');
    openModal(`<h2>Excluir este treino?</h2><p class="hint"><b>${esc(s.name)}</b>, ${fdateTime(s.date)}, sai do histórico. Sai também tudo o que você ganhou com ele:</p>
      <ul class="perda">${itens}</ul>
      <p class="hint">Fica na lixeira do backup e você poderá desfazer por alguns segundos (volta tudo).</p>
      <div class="row gap2"><button class="btn outline grow" data-action="close">Cancelar</button><button class="btn primary grow danger" data-action="sess-del-yes" data-id="${s.id}">Excluir</button></div>`);
  },
  'sess-del-yes'(b) {
    const i = st.sessions.findIndex((x) => x.id === b.dataset.id); if (i < 0) return;
    const p = perdaDe(st.sessions[i]); const copia = (o) => (o ? JSON.parse(JSON.stringify(o)) : o);
    const antes = { badges: { ...st.badges }, cumes: copia(st.cumes), pedras: copia(st.pedras) };
    const [x] = st.sessions.splice(i, 1); st.trash = [...(st.trash || []), { ...x, deletedAt: Date.now() }];
    for (const bd of p.badges) delete st.badges[bd.id];
    for (const [id, d] of Object.entries(st.badges)) if (d === x.date && p.datas[id] != null) st.badges[id] = p.datas[id]; // badge que fica, com a data do treino que agora a dá
    st.cumes = p.col;
    if (p.tirouP.pedras.length || p.tirouP.oferta) st.pedras = p.ped; // a pedra que estava no Início pode sair: o uso passa a ser o que o Início mostra (o último cume), para a pedra não voltar sozinha
    if (st.cumes && CU.ehPedra(st.cumes.uso) && !PE.reparar(st.pedras).tem.includes(st.cumes.uso)) st.cumes.uso = cumeEmUso();
    S.save(); closeModal(); location.hash = '#/resumo'; render();
    toast('Treino excluído', { label: 'Desfazer', fn: () => {
      if (st.sessions.some((y) => y.id === x.id)) return;
      st.trash = (st.trash || []).filter((t) => t.id !== x.id); st.sessions.splice(Math.min(i, st.sessions.length), 0, x);
      st.badges = antes.badges; st.cumes = antes.cumes; if (antes.pedras === undefined) delete st.pedras; else st.pedras = antes.pedras;
      S.save(); render(); toast('Treino restaurado');
    } });
  },
  'del-session'(b) { actions['sess-del'](b); }, // lista do Resumo: o mesmo aviso, a lixeira e o Desfazer (antes era só um confirm, sem lixeira)
  export() { // no APK o download por link não funciona: o backup sai pelo compartilhar nativo (salvar no Drive, enviar, etc.)
    const name = `academinha-backup-${new Date().toISOString().slice(0, 10)}.json`;
    N.shareFile({ name, mime: 'application/json', text: S.exportJSON(), title: 'Backup do Ascent Fitness' })
      .then((r) => { if (r === 'downloaded') toast('Backup baixado'); }).catch((e) => toast(`Não foi possível exportar: ${e?.message || e}`));
  },
  async reset() {
    if (await askApp('Apagar tudo?', 'Todos os treinos, rotinas e ajustes deste aparelho. Isto não pode ser desfeito.', { ok: 'Apagar tudo' })) { st = S.reset(); rest = null; N.cancelRest(); rerender(); toast('Dados apagados'); }
  },
};

// tela Corpo (js/corpo.js): ações e acesso ao estado
Object.assign(actions, C.actions);
WOD.init({ st: () => st, save: () => S.save(), rerender: () => rerender(), toast, go: (h) => { location.hash = h; }, closeModal, uid: () => S.uid(), esc, ic, thumb, fmt, GRIP, startRest: (sec) => startRest(sec), newEntry, goalReps: (id) => goalReps(id), entradaSerie: (it) => withMeta(newEntryU(it.ex, it.sets, it.min, it.max), it), entryCard: (en, ei) => entryCard(en, ei), elapsed: (a) => E.elapsedSec(a), blip: (hi) => N.blip(hi), vibrate: () => N.vibrate() });
Object.assign(actions, WOD.actions);
CR.init({ st: () => st, save: () => S.save(), rerender: () => rerender(), toast, retoma: (a) => pausaTreino(a, false), /* ▶ do exercício com o treino pausado */ esc, openModal, closeModal, blip: (hi) => N.blip(hi), vibrate: () => N.vibrate(),
  painted: (ch) => { for (const ei of new Set(ch.map((c) => c.ei))) RD.paint(ei); },
  // contagem regressiva chegou a zero (23/11/2026): bipe próprio e a série conclui pelo caminho normal do ✓ (recorde, descanso, comemoração)
  timeUp: (ei, si) => {
    N.timeUp(); S.save();
    const btn = document.querySelector(`.sline .chk[data-action=done][data-ei="${ei}"][data-si="${si}"]`);
    if (btn && !st.active?.entries[ei]?.sets[si]?.done) actions.done(btn); else { toast('Tempo concluído. Toque no ✓ da série.'); rerender(); }
  } });
RD.init({ st: () => st, save: () => S.save(), rerender: () => rerender(), done: (b) => actions.done(b), toggleWarm, removeSet: (ei, si) => SW.removeSet(ei, si),
  specs: (ei) => slSpecCache.get(ei), buzz: () => { try { navigator.vibrate?.(6); } catch { /* sem vibração */ } },
  lineText: (ei, si, vals) => { const en = st.active?.entries[ei]; const ex = BY_ID[en?.ex]; const s = en?.sets[si]; return ex && s ? slText(ex, en, s, vals) : ''; } });
Object.assign(actions, RD.actions);
Object.assign(actions, CR.actions);
GPS.init({ st: () => st, save: () => S.save(), rerender: () => rerender(), toast, blip: (hi) => N.blip(hi), vibrate: () => N.vibrate() });
Object.assign(actions, GPS.actions);
RU.init({ st: () => st, toast, ic, fmt, esc, ask: askApp, share: (o) => N.shareFile(o), rerender: () => rerender(), estilo: () => mapaEstilo(), qh });
Object.assign(actions, RU.actions);
// mapa do percurso em tela cheia (30/11/2026): zoom, satélite e o zoom que fica para o Compartilhar
MV.init({ ic, esc, estilo: () => mapaEstilo(), guardaEstilo: (e) => { st.settings.mapaEstilo = e; S.save(); }, depois: () => rerender(),
  share: (id) => { actions['share-sess']({ dataset: { id } }); if ($('#dlgbody [data-m=mapa]')) actions['share-mode']({ dataset: { m: 'mapa' } }); } });
actions['mapa-abrir'] = (b) => {
  const s = st.sessions.find((x) => x.id === b.dataset.id); const route = RT.get(b.dataset.id); if (!s || !route) return;
  MV.abrir(s.id, { titulo: s.name || 'Percurso', sub: `${fmt(Math.round((GX.distanceM(route) / 1000) * 100) / 100)} km · ${fdateTime(s.date)}` });
};
/* arrastar a foto do cume no Início troca o cume em uso (30/11/2026): na ordem da coleção, só os que a pessoa tem, do Básico ao último;
   depois dos cumes vêm as pedras do Wod que ela tem, na ordem da tabela (05/12/2026) */
CMA.init({
  estado: () => {
    if (!/^#\/inicio\/?$/.test(location.hash || '#/inicio')) return null;
    const col = COL.reparar(st.cumes); const ped = PE.reparar(st.pedras); const sub = subidaNow();
    return { keys: [...COL.TODOS.filter((k) => col.tem.includes(k)), ...PE.TODAS.filter((k) => ped.tem.includes(k))], cur: cumeEmUso(), html: (k) => `<div class="cfundo">${CU.palco(k)}</div>${sub ? CU.trilhaTopo(k, sub.W, sub.feitas) : ''}` };
  },
  ir: (k) => { const c = COL.usar(COL.reparar(st.cumes), k, PE.reparar(st.pedras).tem); if (!c) return; st.cumes = c; S.save(); render(); },
  anim: () => ANIM_ON,
  pronto: (el) => CU.topos(el),
});
CRI.init({ st: () => st, save: () => S.save(), uid: () => S.uid(), go: (h) => { location.hash = h; }, openModal, closeModal, toast, startRoutine: (id) => actions['start-routine']({ dataset: { id } }),
  rerender: () => rerender(), openMuscles: () => actions['gen-open']({ dataset: { keep: '1' } }),
  showMine: () => { ui.rtab = 'mine'; persistUi(); if (location.hash.startsWith('#/rotinas')) render(); else location.hash = '#/rotinas'; },
  catalog: () => ({ exercises: EXERCISES, owned: st.settings.equipment, goal: st.body?.profile?.goal || 'hipertrofia', opts: buildOpts(buildDefaults()) }) });
Object.assign(actions, CRI.actions); // 'new-wod' agora abre a escolha do tipo
CLT.init({ st: () => st, save: () => S.save(), uid: () => S.uid(), openModal, closeModal, toast, abrir: (id) => { ui.rtab = 'mine'; ui.rOpen = id;
  if (!rfiltra(rfilNow(), []).some((r) => r.id === id)) ui.rfil = ''; // com Favoritas ou uma pasta, a rotina nova não apareceria: volta para Todas
  persistUi(); location.hash = '#/rotinas'; render();
  setTimeout(() => $(`[data-rid="${id}"]`)?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 400); } }); // depois da rolagem guardada da aba (restoreScroll), o cartão aberto vem para a tela
Object.assign(actions, CLT.actions); // Wods clássicos (js/classicostela.js)
SOT.init({ st: () => st, save: () => S.save(), uid: () => S.uid(), openModal, closeModal, toast, abrir: (id) => { ui.rtab = 'mine'; ui.rOpen = id; // o mesmo abrir do CLT.init
  if (!rfiltra(rfilNow(), []).some((r) => r.id === id)) ui.rfil = '';
  persistUi(); location.hash = '#/rotinas'; render();
  setTimeout(() => $(`[data-rid="${id}"]`)?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 400); },
  nivel: () => levelOf().level, seed: () => Math.floor(Math.random() * 2147483646) + 1,
  // Wod do dia: o XP aproximado sem a meta da semana; o Fazer agora começa pelo mesmo caminho do Iniciar, sem rotina (routineId null)
  agora: () => Date.now(), xp: (r) => XA.xpAprox(entradasRotina(r), WOD.activeWod(r), st.sessions, { now: Date.now() }),
  iniciar: (r) => startWorkout(r.name, null, entradasRotina(r), { wod: WOD.activeWod(r) }) });
Object.assign(actions, SOT.actions); // Wod sorteado: a tela Sortear e o Wod do dia (js/sorteiotela.js)
VT.init({ st: () => st, openModal });
Object.assign(actions, VT.actions); // aba Vias de Nível e conquistas (js/viastela.js)
RT.purge([...st.sessions.map((x) => x.id), ...(st.trash || []).map((x) => x.id), ...(st.active ? [st.active.id] : [])]); // rotas do GPS de treinos que não existem mais
/**
 * Acerto único dos treinos excluídos antes da 1.0.17 (André, 30/11/2026: "Eu ganhei o cume VULCAO no treino que eu deletei, mas
 * ele ainda consta no meu catálogo de cumes"). Até a 1.0.16, excluir não tirava o que o treino deu. Uma vez por aparelho:
 * - cumes: a coleção volta ao que o histórico dá (COL.devolver, o mesmo da exclusão). A coleção existe desde 24/11/2026 com as
 *   mesmas regras, então cume além do que o histórico dá só pode ter vindo de treino excluído;
 * - badges: saem as guardadas que só os treinos da lixeira davam (as outras ficam, como sempre: sequência quebrada e meta
 *   mudada não tiram badge). Treino excluído pela lista do Resumo da versão antiga não ia para a lixeira: dele, só o cume sai.
 * Devolve o texto do aviso, ou '' quando nada mudou.
 */
function acertoApagados() {
  if (st.acertos?.apagados) return '';
  const antes = COL.reparar(st.cumes);
  const dev = COL.devolver(antes, COL.ganhos(st.sessions, { goal: goalFn(), topo: !!antes.topo }));
  const lixo = (st.trash || []).filter((x) => Array.isArray(x?.entries) && Number.isFinite(+x.date));
  let badges = [];
  if (lixo.length) {
    const fica = new Set(badgesDe(st.sessions).filter((b) => b.got).map((b) => b.id));
    badges = badgesDe([...st.sessions, ...lixo].sort((a, b) => a.date - b.date)).filter((b) => b.got && !fica.has(b.id) && st.badges[b.id] != null);
  }
  const t = dev.tirou; const mudouCol = t.cumes.length || t.anim.length || t.oferta;
  if (mudouCol) st.cumes = dev.col;
  for (const b of badges) delete st.badges[b.id];
  st.acertos = { ...(st.acertos || {}), apagados: Date.now() }; S.save();
  const nome = (k) => CU.nome(k); const itens = [
    t.cumes.length ? `o cume ${t.cumes.map(nome).join(', ')}` : '', t.anim.length ? `o movimento do ${t.anim.map(nome).join(', ')}` : '',
    badges.length ? `a badge ${badges.map((b) => b.nome).join(', ')}` : ''].filter(Boolean);
  return itens.length ? `Acerto: saiu ${itens.join(' e ')}, de treino excluído antes desta versão.` : '';
}
{ const aviso = acertoApagados(); if (aviso) setTimeout(() => toast(aviso, { label: 'OK', fn: () => {} }), 900); }
{ let n = 0; for (const s of st.sessions) { if (!s.gps && RT.has(s.id)) { s.gps = true; n++; } for (const b of RT.get(s.id)?.blocks || []) for (const en of s.entries) if (en.ex === b.ex && !en.gps) { en.gps = true; n++; } } if (n) S.save(); } // treino com rota do GPS: marca no próprio treino (badges de GPS)
TR.init({ st: () => st, save: () => S.save(), rerender: () => rerender(), toast, go: (h) => { if (location.hash === h) rerender(); else location.hash = h; }, openModal, closeModal, newEntry }); // já na tela: mudar o hash para o mesmo valor não redesenha
Object.assign(actions, TR.actions);
AR.init({ view, atual: swipeNow, anim: () => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, antes: () => { skipEnter = true; } });
SW.init({ st: () => st, save: () => S.save(), rerender: () => rerender(), toast, liveXP: (entries, en, si) => G.liveXP(entries, en, si, st.active?.wod),
  closed: (en) => { if (st.active && !WOD.noBurst(st.active)) exerciseBurst(en, null); } });
C.init({ ask: askApp, st: () => st, skin: () => SK, save: () => S.save(), render: () => render(), rerender: () => rerender(), toast, go: (h) => { location.hash = h; }, share: (o) => openShare(o), levelFoot: () => levelFoot(), perfilMudou: () => usoSincronizar(), confirmarEmail: (email) => usoConfirmarEmail(email), emailPreso: () => US.obrigatorio() && US.emailPreso(US.ler()),
  pesoInicial: () => pesoCadastro ?? (SU.valida(st.subida) ? st.subida.resp.weight : null) });
CAD.init({ esc, ic, marca, byId: BY_ID, musculos: MUSCLES, heat: (v) => heatColor(v), anim: (ex) => animBox(ex), whats: () => whatsBox(),
  thumb: (vista, cores, sexo, acab) => BT.thumbHtml(vista, cores, { ...BT.SETS[sexo === 'F' ? 'F' : 'M'], skin: acab || SK.id }),
  fim: cadastroFim, sair: () => syncWelcome(), evita: () => evitaIds(), trocar: (o) => abrirTroca(o) });
Object.assign(actions, CAD.actions);

/* ---------- eventos ---------- */

$('#ask').addEventListener('close', () => { if (!$('#ask').open) askEnd(askFecha); }); // fechou sem responder (Esc, fora, Voltar): vale como não (ou o `fechar` da pergunta)
$('#dlg').addEventListener('close', () => { if ($('#dlg').open) return; // o evento 'close' chega depois; se o popup já foi reaberto (ex.: Criar > Por músculos), não desmonta o corpo novo
  const back = shareCtx?.back; if (back) { shareCtx = null; openFinCard(back); return; } // saiu do compartilhar (concluiu, cancelou ou voltou): volta ao card de conclusão
  const fv = finVolta; finVolta = null;
  if (fv && fv.hash === location.hash && openFinCard(fv.id)) return; // fechou a janela da conquista (ou o compartilhar dela) sem sair da tela: volta ao card de conclusão
  if (genMode) { genMode = false; genSimple = false; B3.detach(); } if (fin3d) { fin3d = null; mount3d(); } });
/** Toques que começam um treino (o aviso de "já tem um treino em andamento" vem antes). */
const INICIA = new Set(['start-routine', 'livre-start', 'repeat-session', 'rec-workout', 'wd-fazer']);
document.addEventListener('click', (e) => {
  const mz = e.target.closest('[data-muscle]');
  if (mz) {
    muscleClick(mz.dataset.muscle);
    return;
  }
  const b = e.target.closest('[data-action]');
  if (b?.classList.contains('qh') && b.closest('summary')) e.preventDefault(); // o "?" no título de um card retrátil não abre nem fecha o card
  if (b && !b.disabled && actions[b.dataset.action]) {
    const nome = b.dataset.action;
    if (st.active && INICIA.has(nome)) trocarDeTreino(() => actions[nome](b)); // começar outro treino com um em andamento: pergunta e, aceitando, refaz o toque
    else actions[nome](b);
  }
  if (e.target === $('#dlg')) closeModal();
  if (e.target === $('#ask')) askClose();
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'rq') { rq = e.target.value; const l = $('#rlist'); if (l) l.innerHTML = rotinasLista(); }
  if (e.target.id === 'dpq') { dpq = e.target.value; const l = $('#dplist'); if (l) l.innerHTML = dayPickLista(dpd); }
  if (e.target.id === 'q') { lib.q = e.target.value; lib.limit = 60; $('#list').innerHTML = exList(lib, 'open-ex', lib.limit); }
  if (e.target.id === 'pq') { pickCtx.q = e.target.value; $('#plist').innerHTML = exList({ ...pickFilter(), mine: false }, 'pick', 40); }
  if (e.target.id === 'pinKg' || e.target.id === 'pinFirst') { const el = $('#pinPrev'); if (el) el.innerHTML = EQ.pinStackSvg({ kg: num($('#pinKg').value) || 0, first: num($('#pinFirst').value) || 0, n: 8 }); }
});

document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'mine') { lib.mine = t.checked; lib.limit = 60; $('#list').innerHTML = exList(lib, 'open-ex', lib.limit); return; }
  if (t.id === 'autorest') { st.settings.autoRest = t.checked; S.save(); return; }
  if (t.id === 'celsound') { st.settings.celebrateSound = t.checked; S.save(); if (t.checked) N.chime(); return; }
  if (t.id === 'usoconq') { US.guardarConq(t.checked ? 'sim' : 'nao'); toast(t.checked ? 'Nível e conquistas vão ao André' : 'Nível e conquistas não são mais enviados'); return; }
  if (t.dataset.av) { // chave de um lembrete do Android: ligar pede a permissão de notificação (o toque autoriza a pergunta)
    st.settings.avisos = { ...AV.cfgDe(st.settings.avisos), [t.dataset.av]: t.checked }; S.save();
    if (t.checked && N.temLembretes()) N.pedirLembretes().then((ok) => { if (!ok) toast(N.ios ? 'O iPhone está bloqueando as notificações do Ascent Fitness. Libere em Ajustes > Notificações > Ascent Fitness.' : 'O Android está bloqueando as notificações do Ascent Fitness. Libere em Configurações > Apps > Ascent Fitness > Notificações.'); avisosNow(); });
    else avisosNow();
    return;
  }
  if (t.id === 'impShare') {
    const f = t.files[0]; t.value = ''; if (!f) return;
    if (f.size > HI.MAX_BYTES) { openImport('x'.repeat(HI.MAX_BYTES + 1)); return; }
    f.text().then(openImport).catch((err) => toast(err.message));
    return;
  }
  if (t.id === 'imp' || t.id === 'impGate') { // impGate: o restaurar da tela de cadastro (08/12/2026)
    const f = t.files[0]; if (!f) return;
    t.value = '';
    f.text().then((txt) => { bkInfo = S.inspectBackup(txt); openBackupPicker(); }).catch((err) => toast(err.message));
    return;
  }
  const f = t.dataset.f;
  if (!f) return;
  if (f === 'note') { if (t.id !== 'noteEditTa') saveNote(t.dataset.id, t); return; } // sair do campo já guarda a anotação (o campo de edição só grava no botão Salvar)
  const ei = +t.dataset.ei; const si = +t.dataset.si;
  const timeEx = (f === 'r' || f === 'xr') && st.active && BY_ID[st.active.entries[ei]?.ex]?.time;
  const v = timeEx ? parseTime(t.value) : num(t.value);
  if ((f === 'xw' || f === 'xr') && st.active) {
    const m = st.active.entries[ei].sets[si].x[+t.dataset.xi]; m[f === 'xw' ? 'w' : 'r'] = Number.isNaN(v) ? '' : v; S.save(); return;
  }
  if (['w', 'r', 'rpe', 'p', 'km'].includes(f) && st.active) {
    const sets = st.active.entries[ei].sets;
    const antes = sets[si][f]; const porRodada = f === 'r' && st.active.wod && WOD.kindOf(st.active.wod) === 'time'; // Wod por tempo: cada série é uma rodada (21-15-9)
    sets[si][f] = Number.isNaN(v) ? '' : v;
    const pinKg = st.active.entries[ei].pin;
    const syncW = (j) => { if (f === 'p' && pinKg) { sets[j].w = pinWeight(sets[j].p, pinKg); const wi = document.querySelector(`[data-f="w"][data-ei="${ei}"][data-si="${j}"]`); if (wi) wi.value = fmt(sets[j].w); } };
    syncW(si);
    if (f !== 'rpe') {
      // vale também para as séries seguintes deste exercício que ainda não foram concluídas
      for (let j = si + 1; j < sets.length; j++) {
        if (sets[j].done || (porRodada && sets[j].r !== antes)) continue; // reps de outra rodada ficam como estão
        sets[j][f] = sets[si][f];
        const inp = document.querySelector(`[data-f="${f}"][data-ei="${ei}"][data-si="${j}"]`);
        if (inp) inp.value = timeEx ? showR(BY_ID[st.active.entries[ei].ex], sets[j][f]) : fmt(sets[j][f]);
        syncW(j);
      }
    }
    RD.paint(ei); // só apresentação: linha de texto, campos e roda acompanham o valor
  } else if (f.startsWith('wod-')) {
    WOD.onInput(t, v); return;
  } else if (f === 'robj' || f === 'rkm') {
    const it = rotinaDe(t.dataset.id).items[+t.dataset.i];
    if (f === 'robj') { if (G.OBJETIVOS[t.value]) it.obj = t.value; } else if (v > 0) it.km = Math.round(v * 100) / 100; else delete it.km;
    S.save(); rerender(); return;
  } else if (f === 'rname') {
    rotinaDe(t.dataset.id).name = t.value.trim() || (t.dataset.id === LIVRE ? 'Treino livre' : 'Rotina');
    semNome = t.value.trim() || t.dataset.id === LIVRE ? null : t.dataset.id; // apagado: o campo segue vazio e sair pergunta
  } else if (['rsets', 'rmin', 'rmax'].includes(f)) {
    const it = rotinaDe(t.dataset.id).items[+t.dataset.i];
    const val = Math.max(1, Math.round(Number.isNaN(v) ? 1 : v));
    if (f === 'rsets') it.sets = val; else if (f === 'rmin') it.min = val; else it.max = val;
    if (it.max < it.min) it.max = it.min;
    S.save(); rerender(); return;
  } else if (f === 'rest') {
    st.settings.rest = Math.max(10, Math.round(Number.isNaN(v) ? 90 : v));
  } else if (f === 'bar') {
    st.settings.bar = Number.isNaN(v) ? 20 : Math.max(0, v);
  } else if (f === 'inc') {
    st.settings.increments[t.dataset.k] = Number.isNaN(v) ? 2.5 : Math.max(0.25, v);
  }
  S.save();
});

/* link para outra tela (menu de baixo, exercício da rotina) saindo de uma rotina sem nome: pergunta antes (30/11/2026) */
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#/"]'); if (!a) return;
  const h = a.getAttribute('href'); if (h === location.hash) return;
  const sair = () => { location.hash = h; }; // ver o exercício e voltar não é sair da edição: só a rotina sem nome pergunta
  if ((/^#\/ex\//.test(h) ? rotinaSemNome(sair) : rotinaSaida(sair))) { e.preventDefault(); e.stopPropagation(); }
}, true);

/* tocar no avatar (rotina, treino de hoje, treino em andamento) abre o mapa de calor daquele treino, sem abrir/fechar o cartão */
document.addEventListener('click', (e) => {
  const t = e.target.closest?.('.bthumb.rt, .bthumb.tb'); const h = t?.closest('[data-map]'); if (!h) return;
  e.stopPropagation(); e.preventDefault(); location.hash = `#/mapa/${h.dataset.map}`;
}, true);

/* arrastar o cartão de Minhas rotinas para a esquerda: pede para excluir (com confirmação e desfazer) */
let swp = null;
document.addEventListener('pointerdown', (e) => {
  const c = e.target.closest?.('.rc'); if (!c || e.target.closest('a,input,select,textarea')) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  swp = { c, inner: c.querySelector('.rcin'), x: e.clientX, y: e.clientY, dx: 0, on: false, id: e.pointerId };
});
document.addEventListener('pointermove', (e) => {
  if (!swp || e.pointerId !== swp.id) return;
  const dx = e.clientX - swp.x; const dy = e.clientY - swp.y;
  if (!swp.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { swp = null; return; } if (dx > -10 || Math.abs(dx) < Math.abs(dy) * 1.5) return; swp.on = true; swp.c.classList.add('swiping'); swp.c.setPointerCapture?.(e.pointerId); }
  swp.dx = Math.min(0, dx); swp.inner.style.transform = `translateX(${swp.dx}px)`;
});
['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, () => {
  const w = swp; swp = null; if (!w || !w.on) return;
  const del = w.dx < -Math.min(110, w.c.offsetWidth * 0.3);
  w.inner.style.transition = 'transform .18s ease'; w.inner.style.transform = '';
  setTimeout(() => { w.inner.style.transition = ''; w.c.classList.remove('swiping'); }, 200);
  const stop = (ev) => { if (ev.target.closest?.('.rc')) ev.stopPropagation(); }; document.addEventListener('click', stop, true); setTimeout(() => document.removeEventListener('click', stop, true), 120);
  if (del) actions['r-delete']({ dataset: { id: w.c.dataset.rid } });
}));

/** Marca ou desmarca a série como aquecimento (segurar o número ou o botão "A" da linha de campos). */
function toggleWarm(ei, si) {
  const s = st.active?.entries[ei]?.sets[si]; if (!s) return;
  s.warm = !s.warm; S.save(); navigator.vibrate?.(40); toast(s.warm ? 'Marcada como aquecimento (A)' : 'Série normal'); rerender();
}
let longPress = null;
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.sidx');
  if (!b || !st.active) return;
  longPress = setTimeout(() => {
    longPress = null; b.dataset.fired = '1';
    toggleWarm(+b.dataset.ei, +b.dataset.si);
  }, 550);
});
['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => document.addEventListener(t, () => { clearTimeout(longPress); longPress = null; }, true));
document.addEventListener('contextmenu', (e) => { if (e.target.closest('.sidx')) e.preventDefault(); });

/* memória de posição: cada tela volta para onde você estava (também depois de fechar o app) */
const UI_KEY = 'academinha.ui';
let ui = { hash: '', scroll: {} };
try { ui = { ...ui, ...JSON.parse(localStorage.getItem(UI_KEY)) }; } catch { /* sem memória */ }
const hkey = (h) => (h && h !== '#' && h !== '#/' ? h : '#/inicio');
/** Chave da rolagem: a tela Rotina guarda uma posição para cada aba (Semana, Minhas rotinas). */
const skey = (h = location.hash) => { const k = hkey(h); return k.startsWith('#/rotinas') && !k.startsWith('#/rotinas/') ? `${k}:${rtab()}` : k; };
let travel = false; // true quando a troca de tela veio do botão Voltar (ou Avançar): fichas voltam para onde estavam
window.addEventListener('popstate', () => { travel = true; });
const persistUi = () => { try { localStorage.setItem(UI_KEY, JSON.stringify(ui)); } catch { /* ok */ } };
let touched = false;
['pointerdown', 'wheel', 'keydown'].forEach((t) => window.addEventListener(t, () => { touched = true; }, { passive: true }));
const DETAIL = /^#\/(ex|rotina|conquistas)\//; // fichas e editores abrem sempre no topo
/** old: a tela de onde veio. Entrar no Corpo (vindo de fora dele ou abrindo o app nele) é sempre no topo, para ver o
 * escaneamento do corpo (pedido do André, 19/11/2026); voltar de uma sub-tela do Corpo (medição) mantém a posição. */
function restoreScroll(old = '') {
  const k = skey(); const back = travel; travel = false;
  const corpoIn = k === '#/corpo' && !old.startsWith('#/corpo');
  const y = (DETAIL.test(k) && !back) || corpoIn ? 0 : (ui.scroll[k] || 0);
  touched = false;
  let placed = null; const ir = ajIr; ajIr = '';
  requestAnimationFrame(() => { window.scrollTo(0, y); requestAnimationFrame(() => {
    window.scrollTo(0, y); placed = window.scrollY;
    const alvo = ir && document.querySelector(`.agrp[data-g="a-${ir}"]`);
    if (alvo) { alvo.scrollIntoView({ block: 'start' }); placed = null; } // Ajustes com destino: o grupo fica no alto, sem o 350 ms abaixo desfazer
  }); });
  // conteúdo que termina de carregar depois (imagens, 3D) pode mudar a altura: reaplica uma vez, só se a rolagem ainda está onde eu a coloquei
  setTimeout(() => {
    if (!touched && placed !== null && Math.abs(window.scrollY - placed) < 3 && Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y);
  }, 350);
}
let saveTimer = null;
window.addEventListener('scroll', () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { ui.scroll[skey()] = window.scrollY; ui.hash = hkey(location.hash); persistUi(); }, 250);
}, { passive: true });
window.addEventListener('hashchange', (e) => {
  clearTimeout(saveTimer);
  let old = '';
  try { old = new URL(e.oldURL).hash; ui.scroll[skey(old)] = window.scrollY; } catch { /* ok */ }
  ui.hash = hkey(location.hash); persistUi();
  askClose(); // trocou de tela com a pergunta aberta: ela não vale mais
  render(); restoreScroll(old); badgeLanding();
});
setInterval(tick, 250);
setInterval(() => { const el = $('#swTime'); if (el) el.textContent = fmtSw(swMs()); }, 100);
// pino digitado: o kg da linha aparece na hora (o valor é salvo ao sair do campo)
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset?.f !== 'p' || !st.active) return;
  const kg = st.active.entries[+t.dataset.ei]?.pin; if (!kg) return;
  const w = document.querySelector(`[data-f="w"][data-ei="${t.dataset.ei}"][data-si="${t.dataset.si}"]`);
  if (w) w.value = fmt(pinWeight(num(t.value), kg));
});
/* Tela em branco ao voltar ao app: o WebView do Android às vezes volta com a imagem antiga da tela e só repinta ao rolar.
   Ao retomar, força a repintura (camada nova por um instante + empurrãozinho de 1 px na rolagem, igual ao gesto que resolvia). */
let repaintT = 0;
window.academinhaRepaint = () => {
  const b = document.body; if (!b) return;
  b.style.willChange = 'transform'; b.style.transform = 'translateZ(0)';
  requestAnimationFrame(() => requestAnimationFrame(() => {
    b.style.transform = ''; b.style.willChange = '';
    const y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
    if (max > 1) { window.scrollTo(0, y < max ? y + 1 : y - 1); requestAnimationFrame(() => window.scrollTo(0, y)); }
  }));
};
const repaintSoon = () => { clearTimeout(repaintT); repaintT = setTimeout(window.academinhaRepaint, 60); };
window.addEventListener('pageshow', repaintSoon);
window.addEventListener('focus', repaintSoon);
document.addEventListener('toggle', (e) => { const g = e.target.dataset?.g; if (!g || !e.target.classList?.contains('hgrp')) return; ui.hopen = { ...ui.hopen, [g]: e.target.open }; persistUi(); }, true);
/** Treino em andamento: leva ao Treino, no exercício em andamento (ou, se ele já está completo, no próximo). */
function goActiveExercise() {
  if (!st.active) return;
  const scroll = () => { const el = document.querySelector(`.card.entry[data-ei="${P.currentEntry(st.active.entries)}"]`); requestAnimationFrame(() => requestAnimationFrame(() => el?.scrollIntoView({ block: 'start' }))); };
  if (location.hash === '#/treino') { scroll(); return; }
  location.hash = '#/treino'; setTimeout(scroll, 150);
}
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  tick(); N.keepAwake(!!st.active);
  if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); avisosNow(); return; } // saiu do app: os lembretes ficam agendados com o estado de agora
  if (document.visibilityState === 'visible') {
    checkReceived(); repaintSoon(); skinWatch();
    webUpdConfere(); webUpdPinta(); // web: voltou ao app, confere se há versão nova
    // voltou ao app com o treino rolando: abre direto no exercício em andamento (não interrompe quem está com uma folha aberta)
    if (st.active && hiddenAt && Date.now() - hiddenAt > 3000 && !$('#dlg')?.open) goActiveExercise();
    hiddenAt = 0;
  }
});
window.addEventListener('academinhaFile', () => checkReceived());
restartAnim();

navigator.storage?.persist?.().catch(() => {});
if (WU.ehWeb({ capacitor: !!window.Capacitor, temSW: 'serviceWorker' in navigator, protocolo: location.protocol, host: location.hostname })) {
  // aviso de versão nova na web (06/12/2026, js/atualizar-web.js): o sw.js novo assume a página sozinho; a tela avisa e só recarrega no "Atualizar"
  webUpd = WU.novo(!!navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => { webUpd = WU.trocouControle(webUpd); webUpdPinta(); });
  navigator.serviceWorker.register('./sw.js').catch(() => {});
  webUpdConf = Date.now(); // o registro já confere
  setInterval(() => { if (document.visibilityState === 'visible' && WU.deveConferir(webUpdConf, Date.now(), navigator.onLine)) webUpdConfere(); }, 60000);
}
// abre no Início; com treino em andamento, direto nele e no exercício atual (sem disparar hashchange, que restauraria a rolagem)
const openActive = !location.hash && !!st.active;
if (!location.hash) history.replaceState(null, '', st.active ? '#/treino' : '#/inicio');
/* Voltar do celular (só no APK): o Capacitor não trata o botão Voltar e o Android fechava o app. O MainActivity chama
   window.academinhaBack(); true = o app tratou (fechou popup, voltou uma tela ou pediu o segundo toque), false = pode sair.
   Efeito igual ao da seta do app; na primeira tela pede um segundo toque. */
/* Pilha de telas (guardada no aparelho): o Voltar volta exatamente para a tela anterior, mesmo depois de o app ser fechado
   e reaberto (o histórico do WebView some nessa hora). Cada troca de tela empilha; o Voltar desempilha. */
let backNav = false; // a troca de tela em curso veio de um Voltar
window.addEventListener('popstate', () => { backNav = true; });
const stk = () => (Array.isArray(ui.stack) ? ui.stack : (ui.stack = []));
{ const cur = hkey(location.hash); const s0 = stk(); if (s0[s0.length - 1] !== cur) s0.push(cur); if (s0.length > 30) s0.splice(0, s0.length - 30); persistUi(); }
window.addEventListener('hashchange', () => {
  const s0 = stk(); const cur = hkey(location.hash);
  if (backNav) { backNav = false; if (s0.length > 1 && s0[s0.length - 2] === cur) s0.pop(); else if (s0[s0.length - 1] !== cur) s0.push(cur); }
  else if (s0[s0.length - 1] !== cur) s0.push(cur);
  if (s0.length > 30) s0.splice(0, s0.length - 30);
  persistUi();
});
let exitArmed = false;
document.addEventListener('gesturestart', (e) => e.preventDefault()); // iPhone: sem zoom de pinça (o viewport e o touch-action da raiz cuidam do Android)
/* Voltar do celular (só no APK): o Capacitor não trata o botão Voltar e o Android fechava o app. O MainActivity chama
   window.academinhaBack(); true = o app tratou (fechou popup, voltou uma tela ou pediu o segundo toque), false = pode sair. */
window.academinhaBack = () => {
  if ($('#ask').open) { askClose(); return true; } // pergunta aberta por cima: o Voltar fecha só ela (vale como não)
  if (MV.fechar()) return true; // mapa do percurso em tela cheia
  if (SEL.closeIfOpen()) return true; // lista de escolha ou calendário aberto por cima: fecha só ele
  const d = $('#dlg'); if (d?.open) { d.close(); return true; }
  if (rotinaSaida(() => window.academinhaBack())) return true; // rotina sem nome ou com mudanças: pergunta antes de sair
  const s0 = stk();
  if (s0.length > 1) { backNav = true; travel = true; location.hash = s0[s0.length - 2]; return true; } // volta para a tela exata onde estava
  if (location.hash && !/^#\/inicio\/?$/.test(location.hash)) { location.hash = '#/inicio'; return true; } // primeira tela da pilha e não é o Início
  if (exitArmed) return false;
  exitArmed = true; toast('Toque em voltar de novo para sair');
  setTimeout(() => { exitArmed = false; }, 2500);
  return true;
};
render();
// miniaturas com o rosto importado (só no aparelho): refeitas em segundo plano e trocadas na tela quando ficam prontas
import('./headthumbs.js').then((m) => m.init(() => SK.id)).catch(() => {});
if (openActive) {
  const el = document.querySelector(`.card.entry[data-ei="${P.currentEntry(st.active.entries)}"]`);
  requestAnimationFrame(() => requestAnimationFrame(() => el?.scrollIntoView({ block: 'start' })));
} else { restoreScroll(); badgeLanding(); }
checkReceived(); // aberto por um arquivo .academinha (Android)
showNews();
skinWatch(); // o avatar desceu de acabamento desde a última visita? (com outra folha aberta, avisa na próxima)
avisosNow(); // lembretes do Android: reagenda com o estado de agora (cobre o caso de o app ter sido fechado à força)
// O Android 13+ não libera notificação sozinho e, sem ela, os lembretes nem são agendados: depois do cadastro, no primeiro toque,
// pergunta uma vez (native.js não insiste depois de "negar de vez") e agenda com a permissão nova.
const pedirAvisos = () => {
  if (!st.onboarded) return;
  document.removeEventListener('pointerdown', pedirAvisos, true);
  N.pedirPermissaoSeNova().then(() => avisosNow());
};
if (N.temLembretes()) document.addEventListener('pointerdown', pedirAvisos, true);
/* ---------- dados de uso (26/11/2026, pedido do André): quem está usando o app e quando (js/uso.js, docs/planilha-uso/) ----------
 * Desligado enquanto js/uso-config.js não tiver o endereço da planilha. Ligado: na primeira abertura pede nome e telefone (obrigatórios, com
 * aviso e aceite) e os envia à planilha do André; depois envia "abriu", "ativo" (a cada minuto, com o app na tela) e "saiu". Nenhum treino,
 * medida ou foto sai do aparelho, e o nome e o telefone não ficam no app depois do envio. */
const usoCtx = () => ({ versao: APP_VERSION, plataforma: window.Capacitor?.isNativePlatform?.() ? 'android' : 'web' });
let usoRodando = false;
let usoTreinou = () => {}; // avisa a planilha que um treino foi finalizado (só o fato); ligado por usoIniciar
async function usoIniciar() {
  if (usoRodando) return; usoRodando = true;
  const ctx = usoCtx(); let e = await US.reenviar(US.ler());
  if (e.recusa === 'bloqueado') { usoRodando = false; bloqueioTela(); return; } // o cadastro pendente foi recusado: e-mail ou telefone proibido
  if (e.recusa === 'cpfconta' || e.recusa === 'emailconta') { usoRodando = false; usoGate(e.recusa); return; } // o CPF ou o e-mail já é de outra conta: a tela de cadastro pede outro
  if (e.recusa === 'email' || e.recusa === 'preso') usoRecusa(e); // confirmação do e-mail vencida; e-mail preso ao CPF
  if (!e.id) return;
  await usoSincronizar(); // o perfil mudou desde o último envio (por exemplo, um backup restaurado): a planilha recebe a versão de agora
  // bloqueado (05/12/2026): nada de avisos de uso; a planilha os ignoraria de qualquer jeito
  const ev = (t, o) => (usoBloqueado() ? Promise.resolve(false) : US.enviar(US.carga(t, { id: e.id, ...ctx, conq: t === 'abriu' || t === 'treinou' ? conqNow() : null }), o));
  // tempo aberto (27/11/2026): os segundos desde o aviso anterior, separados em "na tela" e "em segundo plano", vão junto de "ativo" e "saiu"
  const fundoJa = () => document.visibilityState === 'hidden'; const tempo = US.novoTempo(Date.now(), fundoJa());
  const evTempo = (t, o) => { US.acumular(tempo, Date.now(), fundoJa()); return usoBloqueado() ? Promise.resolve(false) : US.enviar(US.carga(t, { id: e.id, ...ctx, ...US.retirar(tempo) }), o); };
  usoTreinou = () => ev('treinou');
  let timer = null; const ligar = () => { clearInterval(timer); timer = setInterval(() => evTempo('ativo'), US.PING_MS); };
  ev('abriu'); ligar();
  usoPerguntarConq(); // quem aceitou o aviso antigo: a janela "O que o app envia mudou" (07/12/2026)
  // 27/11/2026 (pedido do André): "online" é o app aberto no celular, não só na tela. Ir para o fundo (tela apagada, outro app, treino rolando)
  // NÃO manda "saiu" nem para o aviso de minuto em minuto: o WebView do Capacitor segue com os temporizadores. "saiu" só quando o app fecha de vez.
  document.addEventListener('visibilitychange', () => { US.acumular(tempo, Date.now(), fundoJa()); if (!fundoJa()) { evTempo('ativo'); ligar(); } });
  window.addEventListener('pagehide', () => evTempo('saiu', { keepalive: true }));
}
/**
 * Nível e badges (07/12/2026, docs/especificacao-conquistas.md do Ascent Painel): quem aceitou o aviso antigo vê, uma vez, "O que o app envia
 * mudou". Concordo = envia o resumo a partir do próximo aviso; "Não enviar conquistas" = nunca envia (muda em Ajustes > Perfil); fechar a janela
 * não é resposta: não envia e pergunta de novo na próxima abertura. Espera a vinheta de abertura sair, como o "O que mudou".
 */
function usoPerguntarConq() {
  let tries = 0;
  const abre = () => {
    if (!US.obrigatorio() || !US.perguntarConq(US.ler(), US.lerConq()) || $('#usogate') || $('#bloqueio')) return;
    // espera a vinheta e a folha que estiver aberta (O que mudou, Versão nova): não pergunta por cima de outra coisa; desistindo, pergunta na próxima abertura
    if (document.getElementById('intro') || $('#dlg').open || $('#ask').open) { if (tries++ < 300) setTimeout(abre, 400); return; }
    askApp(US.TITULO_CONQ_MUDOU, US.TEXTO_CONQ_MUDOU, { ok: 'Concordo', no: 'Não enviar conquistas', perigo: false, fechar: null })
      .then((r) => { if (r === true) US.guardarConq('sim'); else if (r === false) US.guardarConq('nao'); });
  };
  abre();
}
/** Ajustes > Perfil: o interruptor de enviar nível e conquistas (só para quem tem cadastro na planilha). */
function usoConqCard() {
  if (!US.obrigatorio() || !US.ler().ok) return '';
  return `<section class="card" id="cconq"><label class="toggle"><input type="checkbox" id="usoconq" ${US.enviaConq(US.lerConq()) ? 'checked' : ''}> Enviar nível e conquistas ao André</label>
    <p class="hint">Nível, XP, acabamento do avatar e as badges que você ganhou, com a data de cada uma. Treinos, medidas e fotos não saem do celular.</p></section>`;
}
/** Manda à planilha o cadastro de novo quando nome, telefone ou e-mail do perfil mudaram (ou o envio anterior ficou pendente com dados de antes). */
let usoEnviando = Promise.resolve();
function usoSincronizar() {
  usoEnviando = usoEnviando.then(async () => {
    const p = st.body?.profile || {}; const e = US.ler();
    if (!US.precisaReenviar(e, p)) return;
    const n = await US.cadastrar({ ...US.dadosDoPerfil(p), ...usoCtx() }, { estado: e }); // leva o CPF guardado neste aparelho
    usoRecusa(n);
  }).catch(() => {});
  return usoEnviando;
}

/** O que fazer quando a planilha recusa um cadastro enviado em segundo plano (reenvio, Perfil). */
function usoRecusa(n) {
  if (n.recusa === 'bloqueado') bloqueioTela();
  else if (n.recusa === 'email') usoReconfirmar(n.pend.email);
  else if (n.recusa === 'cpfconta' || n.recusa === 'emailconta') usoGate(n.recusa);
  else if (n.recusa === 'preso') { // e-mail preso ao CPF (06/12/2026): o Perfil volta ao e-mail que a planilha tem
    const p = st.body?.profile; const em = US.emailNaPlanilha(US.ler());
    if (p && em && p.email !== em) { p.email = em; S.save(); rerender(); }
    toast(US.TEXTO_PRESO);
  }
}

/* ---------- bloqueio de usuários (05/12/2026, docs/especificacao-bloqueio.md do Ascent Painel) ----------
 * Ao abrir, com internet, o app pergunta à planilha a situação desta instalação (evento "status"). Bloqueada ou deletada: grava a marca no
 * aparelho e cobre o app inteiro com a tela de bloqueio, sem menu nem voltar, que só deixa mandar uma mensagem ao André. Sem internet, vale
 * a última resposta guardada. Os treinos guardados no aparelho NÃO são apagados: reativada, a pessoa volta com tudo. */
const usoBloqueado = () => !!US.ler().bloq;
function bloqueioTela() {
  if ($('#bloqueio')) return;
  $('#usogate')?.remove(); $('#usocod')?.remove(); closeModal(); askClose(); // askClose: a janela de conquistas (07/12/2026) não fica por cima
  const d = document.createElement('div'); d.id = 'bloqueio'; d.className = 'usogate bloqueio'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'bloqT');
  d.innerHTML = `<div class="usobox"><h1 id="bloqT">${esc(US.TITULO_BLOQUEIO)}</h1>
    <textarea class="note" id="bloqTxt" maxlength="${US.MSG_MAX}" rows="6" placeholder="Sua mensagem" aria-label="Sua mensagem"></textarea>
    <p class="hint" id="bloqMsg" role="status" hidden></p>
    <button class="btn primary block" id="bloqGo" type="button">Enviar</button></div>`;
  document.body.appendChild(d);
  const txt = d.querySelector('#bloqTxt'); const go = d.querySelector('#bloqGo'); const msg = d.querySelector('#bloqMsg');
  const diz = (t) => { msg.textContent = t; msg.hidden = false; };
  go.addEventListener('click', async () => {
    const texto = txt.value.trim(); if (!texto) { diz('Escreva a mensagem.'); return; }
    go.disabled = true; const p = st.body?.profile || {};
    const r = await US.pedir(US.carga('mensagem', { id: US.ler().id, texto, nome: p.name, email: p.email, ...usoCtx() }));
    go.disabled = false;
    if (r?.ok) { txt.value = ''; diz('Mensagem enviada.'); } else if (r?.motivo === 'limite') diz('Limite de mensagens de hoje atingido.');
    else if (r?.motivo === 'ativo') { US.marcarSituacao('ativo'); bloqueioSair(); } else diz('Sem conexão. Tente de novo.');
  });
}
function bloqueioSair() { if (!$('#bloqueio')) return; $('#bloqueio').remove(); usoEntrar(); }
function usoBarrar(sit = 'bloqueado') { US.marcarSituacao(sit); bloqueioTela(); }
/** Pergunta à planilha a situação desta instalação. Sem resposta (sem internet, script antigo), fica a última marca guardada. */
async function usoSituacao() {
  const e = US.ler(); if (!e.id) return;
  const comCpf = !!e.ok && !e.pend && US.cpfOk(e.cpf);
  const r = await US.pedir(US.carga('status', { id: e.id, email: st.body?.profile?.email, comCpf, ...usoCtx() }));
  if (r?.ok !== true) return;
  if (r.situacao === 'bloqueado' || r.situacao === 'deletado') { usoBarrar(r.situacao); return; }
  if (r.situacao !== 'ativo') return;
  if (US.ler().bloq) { US.marcarSituacao('ativo'); bloqueioSair(); }
  // a planilha não tem o CPF deste aparelho (07/12/2026: entrou quando o script antigo estava no ar e respondia só "ok"): volta à tela do CPF
  const ag = US.ler(); if (comCpf && r.semCpf === true && ag.ok && !ag.pend && US.cpfOk(ag.cpf)) { US.guardar({ ...ag, cpf: '' }); usoGate(); return; }
  // o André trocou o e-mail (pedido trocaremail, 06/12/2026): o Perfil e a assinatura passam a ter o novo, sem reenviar nada
  const p = st.body?.profile; const novo = US.emailLimpo(r.email);
  if (p && US.emailOk(novo) && US.emailLimpo(p.email) !== novo) { p.email = novo; S.save(); US.guardar(US.comEmailDaPlanilha(US.ler(), novo)); toast('Seu e-mail foi trocado pelo administrador.'); rerender(); }
}
function usoEntrar(aviso = '') { if (US.precisaCadastro(US.ler(), st.body?.profile)) usoGate(aviso); else usoIniciar(); }

/**
 * Confirma um e-mail com o código de 6 números que a planilha manda a ele (eventos "codigo" e "confirmar"). Tela por cima de tudo, com
 * Voltar. Resolve 'ok' (confirmado), 'bloqueado' (e-mail de quem foi bloqueado ou deletado) ou 'voltar'.
 */
function usoCodigo(email) {
  return new Promise((fim) => {
    $('#usocod')?.remove();
    const id = US.ler().id; const ctx = usoCtx();
    const d = document.createElement('div'); d.id = 'usocod'; d.className = 'usogate usocod'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'codT');
    d.innerHTML = `<div class="usobox"><h1 id="codT">Confirme o e-mail</h1>
      <p class="usolead" id="codInfo">Enviando o código para ${esc(email)}…</p>
      <label class="cad-field">Código de 6 números<input class="cfield" id="usoCod" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000"></label>
      <p class="usoerr" id="codErr" role="alert" hidden></p>
      <button class="btn primary block" id="usoCodOk" type="button" disabled>Confirmar</button>
      <button class="btn block" id="usoCodNovo" type="button">Mandar outro código</button>
      <button class="btn ghost block" id="usoCodVolta" type="button">Voltar</button></div>`;
    document.body.appendChild(d);
    const cod = d.querySelector('#usoCod'); const ok = d.querySelector('#usoCodOk'); const novo = d.querySelector('#usoCodNovo'); const info = d.querySelector('#codInfo'); const err = d.querySelector('#codErr');
    const sai = (r) => { d.remove(); fim(r); };
    const erro = (t) => { err.textContent = t; err.hidden = !t; };
    const manda = async () => {
      novo.disabled = true; erro('');
      const r = await US.pedir(US.carga('codigo', { id, email, ...ctx })); novo.disabled = false;
      if (r?.ok) info.textContent = `Enviamos um código para ${email}. Ele vale 10 minutos.`;
      else if (r?.motivo === 'bloqueado') sai('bloqueado');
      else erro(r?.motivo === 'limite' ? 'Muitos códigos pedidos. Tente mais tarde.' : r?.motivo === 'email' ? US.ERRO.email : 'Sem conexão. Tente de novo.');
    };
    cod.addEventListener('input', () => { cod.value = cod.value.replace(/\D/g, '').slice(0, 6); ok.disabled = cod.value.length !== 6; });
    ok.addEventListener('click', async () => {
      ok.disabled = true; erro('');
      const r = await US.pedir(US.carga('confirmar', { id, email, codigo: cod.value, ...ctx })); ok.disabled = false;
      if (r?.ok) sai('ok'); else if (r?.motivo === 'bloqueado') sai('bloqueado');
      else erro(r?.motivo === 'codigo' ? 'Código errado ou vencido.' : 'Sem conexão. Tente de novo.');
    });
    novo.addEventListener('click', manda); d.querySelector('#usoCodVolta').addEventListener('click', () => sai('voltar'));
    manda(); setTimeout(() => cod.focus(), 50);
  });
}
/** O cadastro pendente foi recusado porque a confirmação do e-mail venceu: pede o código de novo e reenvia. */
function usoReconfirmar(email) {
  if ($('#usocod') || !email) return;
  usoCodigo(email).then((r) => { if (r === 'bloqueado') usoBarrar(); else if (r === 'ok') US.reenviar(US.ler()).then((n) => { if (n.recusa && n.recusa !== 'email') usoRecusa(n); }); });
}
/** Perfil (Ajustes > Perfil): o e-mail trocado só é salvo depois de confirmado com o código (corpo.js, p-save). */
async function usoConfirmarEmail(email) { const r = await usoCodigo(email); if (r === 'bloqueado') { usoBarrar(); return false; } return r === 'ok'; }
/**
 * Tela de cadastro: nome, telefone e e-mail (e o aceite, na primeira vez); sem eles não passa. Os dados vão para o PERFIL (Ajustes > Perfil).
 * Aparece também quando o perfil está sem algum dos três (instalação de antes do e-mail, backup restaurado): vem preenchida com o que há.
 * `aviso` 'cpfconta' (06/12/2026): o CPF já é de outra conta; a tela abre com o aviso e o campo de mensagem ao André.
 * `aviso` 'emailconta' (07/12/2026, e-mail único): o e-mail já é de outra conta; o mesmo, e o campo do e-mail aparece para trocar.
 */
function usoGate(aviso = '') {
  if ($('#usogate')) return;
  const p = (st.body.profile = st.body.profile || {}); const est = US.ler(); const jaAceitou = est.ok; // quem já está cadastrado só completa o que falta, sem aceitar de novo
  // 05/12/2026: quem já tinha o cadastro completo antes do bloqueio de usuários só dá o CPF (tela sem pular, decidido pelo André)
  const soCpf = jaAceitou && US.perfilCompleto(p); const oculto = soCpf ? ' hidden' : '';
  const d = document.createElement('div'); d.id = 'usogate'; d.className = 'usogate'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'usoT');
  d.innerHTML = `<div class="usobox"><h1 id="usoT">${soCpf ? 'Falta o seu CPF' : jaAceitou ? 'Complete o seu cadastro' : 'Antes de começar'}</h1>
    <p class="usolead"${oculto}>O Ascent Fitness está em fase de teste. Diga quem você é para o André, criador do app, acompanhar como ele está sendo usado.</p>
    ${aviso === 'backup' ? '<p class="hint usorestok" role="status">Backup restaurado. Confira seus dados, informe o CPF e confirme o e-mail.</p>' : ''}
    ${jaAceitou ? '' : `<label class="btn block ghost usorest">${ic('file')}Já usei o app: restaurar backup<input type="file" id="impGate" accept="application/json,.json" hidden></label>`}
    <label class="cad-field"${oculto}>Seu nome<input class="cfield" id="usoNome" autocomplete="name" maxlength="40" placeholder="Como você se chama" value="${esc(p.name || '')}"></label>
    <label class="cad-field"${oculto}>Telefone com DDD<input class="cfield" id="usoTel" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="(11) 91234-5678" value="${esc(US.telefoneBonito(p.phone || ''))}"></label>
    <label class="cad-field"${oculto}>E-mail<input class="cfield" id="usoEmail" type="email" inputmode="email" autocomplete="email" maxlength="80" placeholder="Seu melhor e-mail" value="${esc(p.email || '')}"></label>
    <label class="cad-field">CPF<input class="cfield" id="usoCpf" inputmode="numeric" autocomplete="off" maxlength="14" placeholder="000.000.000-00" value="${esc(US.cpfBonito(est.cpf || ''))}"></label>
    <p class="hint usocpf">${esc(US.AVISO_CPF)}</p>
    <p class="hint usonota"${oculto}>${esc(US.AVISO_USO)}</p>
    ${jaAceitou ? '' : '<label class="toggle"><input type="checkbox" id="usoAceite"> Estou de acordo com o envio desses dados</label>'}
    <p class="usoerr" id="usoErr" role="alert" hidden></p>
    <div class="usomsg" id="usoMsg" hidden><textarea class="note" id="usoMsgTxt" maxlength="${US.MSG_MAX}" rows="4" placeholder="Mensagem para o administrador" aria-label="Mensagem para o administrador"></textarea>
      <p class="hint" id="usoMsgSt" role="status" hidden></p><button class="btn block" id="usoMsgGo" type="button">Enviar mensagem</button></div>
    <button class="btn primary block" id="usoGo" type="button" disabled>Continuar</button></div>`;
  document.body.appendChild(d);
  const nome = d.querySelector('#usoNome'); const tel = d.querySelector('#usoTel'); const mail = d.querySelector('#usoEmail'); const cpf = d.querySelector('#usoCpf'); const ac = d.querySelector('#usoAceite'); const go = d.querySelector('#usoGo'); const err = d.querySelector('#usoErr');
  const ler = () => US.conferir({ nome: nome.value, telefone: tel.value, email: mail.value, cpf: cpf.value, aceite: ac ? ac.checked : null });
  const atualiza = () => { go.disabled = !ler().ok; };
  const erro = (t) => { err.textContent = t; err.hidden = !t; };
  const libera = () => { go.disabled = false; go.textContent = 'Continuar'; };
  // CPF em outra conta (06/12/2026): aviso e mensagem ao André, que confere e libera o CPF pelo painel; dá para corrigir o CPF e continuar
  const caixa = d.querySelector('#usoMsg'); const mtxt = d.querySelector('#usoMsgTxt'); const mgo = d.querySelector('#usoMsgGo'); const mst = d.querySelector('#usoMsgSt');
  const conflito = (tipo = 'cpfconta') => {
    erro(tipo === 'emailconta' ? US.TEXTO_EMAIL_CONTA : US.TEXTO_CPF_CONTA); caixa.hidden = false;
    if (tipo === 'emailconta') mail.closest('label').hidden = false; // na tela só do CPF o e-mail fica escondido: aparece para trocar
    caixa.scrollIntoView?.({ block: 'nearest' });
  };
  mgo.addEventListener('click', async () => {
    const texto = mtxt.value.trim(); const diz = (t) => { mst.textContent = t; mst.hidden = false; };
    if (!texto) { diz('Escreva a mensagem.'); return; }
    mgo.disabled = true; const r = await US.pedir(US.carga('mensagem', { id: US.ler().id, texto, nome: nome.value, email: mail.value, ...usoCtx() })); mgo.disabled = false;
    if (r?.ok) { mtxt.value = ''; diz('Mensagem enviada.'); } else if (r?.motivo === 'limite') diz('Limite de mensagens de hoje atingido.');
    else if (r?.motivo === 'ativo') diz('Toque em Continuar de novo.'); else diz('Sem conexão. Tente de novo.');
  });
  nome.addEventListener('input', atualiza); mail.addEventListener('input', atualiza); ac?.addEventListener('change', atualiza);
  tel.addEventListener('input', () => { tel.value = US.telefoneBonito(tel.value); atualiza(); });
  cpf.addEventListener('input', () => { cpf.value = US.cpfBonito(cpf.value); atualiza(); });
  atualiza();
  let forca = false; // a planilha pediu a confirmação mesmo com o e-mail de sempre (a linha dela estava sem e-mail)
  let confirmado = ''; // e-mail já confirmado nesta tela (a planilha guarda a confirmação 30 minutos): corrigir o CPF não pede outro código
  if (aviso === 'cpfconta' || aviso === 'emailconta') conflito(aviso);
  go.addEventListener('click', async () => {
    const c = ler(); if (!c.ok) { erro(Object.values(c.erros)[0]); return; }
    go.disabled = true; go.textContent = 'Enviando…'; erro('');
    let e = US.ler(); if (!e.id) { e = { ...e, id: US.novoId() }; US.guardar(e); } // o código da instalação nasce aqui: o código do e-mail vai para ela
    // e-mail novo (ou diferente do que a planilha já tem): confirma com o código antes do cadastro
    if (forca || (c.email !== US.emailNaPlanilha(e) && c.email !== confirmado)) {
      const r = await usoCodigo(c.email);
      if (r === 'bloqueado') { usoBarrar(); return; }
      if (r !== 'ok') { libera(); return; }
      confirmado = c.email; forca = false;
    }
    p.name = c.nome; p.phone = c.telefone; p.email = c.email; S.save(); // o perfil passa a ser o lugar desses dados (o CPF fica só na chave de uso)
    if (ac?.checked) US.guardarConq('sim'); // 07/12/2026: o aceite deste aviso (US.AVISO_USO) já cobre o resumo de nível e badges
    const n = await US.cadastrar({ nome: c.nome, telefone: c.telefone, email: c.email, cpf: c.cpf, ...usoCtx() }); // sem internet fica pendente e segue
    if (n.recusa === 'bloqueado') { bloqueioTela(); return; }
    if (n.recusa === 'cpf') { erro(US.ERRO.cpf); libera(); return; }
    if (n.recusa === 'cpfconta' || n.recusa === 'emailconta') { conflito(n.recusa); libera(); return; }
    if (n.recusa === 'preso') { erro(US.TEXTO_PRESO); libera(); return; }
    // a planilha pede a confirmação do e-mail: sem código nesta tela, vai direto a ele (07/12/2026: segundo aparelho com o mesmo CPF);
    // com o código já confirmado aqui (venceu), avisa e espera o toque
    if (n.recusa === 'email') { const ja = confirmado === c.email; forca = true; confirmado = ''; US.guardar({ ...US.ler(), pend: null }); libera(); if (ja) erro('Confirme o e-mail de novo.'); else go.click(); return; }
    d.remove(); syncWelcome(); usoIniciar(); rerender();
  });
  setTimeout(() => (soCpf ? cpf : nome.value ? (US.nomeOk(nome.value) ? (US.telefoneOk(tel.value) ? (US.emailOk(mail.value) ? cpf : mail) : tel) : nome) : nome).focus(), 50);
}
if (US.endereco()) { if (usoBloqueado()) bloqueioTela(); else usoEntrar(); usoSituacao(); }
checaVersao(); // aviso de versão nova (só Android; com o cadastro de uso na tela, avisa na próxima abertura)
// Tocar num lembrete leva à tela que ele avisa (26/11/2026): treino, cume... (avisos.js ROTA). Vale com o app aberto, em segundo plano ou fechado.
N.aoTocarLembrete((rota) => {
  closeModal();
  if (rota === '#/rotinas') { ui.rtab = 'week'; persistUi(); } // montar o treino de amanhã: abre na aba Semana (a agenda)
  if (location.hash === rota) rerender(); else location.hash = rota;
});

/** Abertura (index.html): fica parada no primeiro quadro enquanto o app monta. Aqui, no fim da partida, ela é solta: com as fontes e a foto
 *  do cume prontas (com um teto de 600 ms) e os quadros já assentados, para a animação correr sem disputar o aparelho. */
function liberaAbertura() {
  const vai = window.__abertura; if (!vai) return;
  const pronto = Promise.all([document.fonts?.ready, view.querySelector('.ctopo img')?.decode?.().catch(() => {})]);
  Promise.race([pronto, new Promise((r) => setTimeout(r, 600))]).catch(() => {}).then(() => quadrosFirmes(vai));
}
/** Espera os quadros assentarem (8 seguidos sem buraco, com teto de 700 ms): logo depois de montar a tela o aparelho ainda está desenhando
 *  e decodificando imagens, e soltar a animação ali ainda dava pulos no começo. */
function quadrosFirmes(vai) {
  const t0 = performance.now(); let ult = t0; let bons = 0;
  const olha = (t) => { bons = t - ult < 34 ? bons + 1 : 0; ult = t; if (bons >= 8 || t - t0 > 700) vai(); else requestAnimationFrame(olha); };
  requestAnimationFrame(olha);
}
liberaAbertura();
