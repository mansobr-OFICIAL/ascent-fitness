// Cadastro com rotina sugerida (pedido do André, 23/11/2026; desenho em docs/rotina-sugerida.md, etapa 2).
// Dez perguntas, uma por tela, quase todas de um toque; no fim o app monta a semana (js/plano.js), mostra o plano com o porquê de
// cada exercício e, ao aceitar, cria as rotinas e a agenda (js/subida.js, pelo app.js).
//   - Primeiro acesso (modo 'primeiro'): abre com "Montar com o app" ou "Vou montar sozinho". Quem monta sozinho, ou toca em Pular
//     no meio, preenche só o básico (as três primeiras telas) e entra no app sem rotinas. As rotinas de exemplo que vinham com o app
//     deixaram de ser oferecidas no primeiro acesso (decisão do André, 24/11/2026).
//   - Rotina > Criar > Rotina sugerida (modo 'rotina'): o mesmo questionário, já com o que o perfil sabe preenchido.
// A tela mora na camada #welcome, a mesma do primeiro acesso de antes. Este arquivo só desenha e guarda as respostas enquanto a
// pessoa responde; quem grava perfil, rotinas e agenda é o app.js (ctx.fim).
import * as PL from './plano.js';
import * as CU from './cumes.js';

let ctx = null; // { st(), esc, ic, marca(px), byId, musculos, thumb(vista, cores, sexo, acabamento?), heat(v), anim(ex), whats(), fim({ modo, resp, plano }), sair() }
let W = null;   // { modo, passo, curto, dir, resp, plano, dia, ex, quadro }
let tempos = []; let segT = 0; let segI = 0; let ligado = false;
export const ESPERA = 200; // ms entre o toque numa opção e a pergunta seguinte

const PASSOS = ['voce', 'corpo', 'goal', 'exp', 'know', 'dias', 'tempo', 'lugar', 'limites', 'prazo'];
const BASICO = 3; // as três primeiras telas valem também para quem pula
const DIAS = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM']; const DIAS_L = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
const WD = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] };
const GOALS = { hipertrofia: ['Ganhar músculo', 'Hipertrofia: mais força e mais massa.', 'fogo', 'Músculo'], recomposicao: ['Perder gordura e ganhar músculo', 'Recomposição: trocar gordura por músculo, sem mudar muito o peso.', 'troca', 'Recomposição'], definicao: ['Perder gordura', 'Definição: secar mantendo o músculo que você tem.', 'alvo', 'Definição'] };
const EXPS = [['Nunca treinei', 'Vou começar agora.'], ['Já treinei, mas parei', 'Faz meses ou anos que não treino.'], ['Treino há menos de 1 ano', 'Estou pegando o jeito.'], ['Treino há mais de 1 ano', 'Já tenho rotina de treino.']];
const KNOWS = [['Não conheço os exercícios', 'Preciso que o app me diga o que fazer e como.', 'maq'], ['Conheço os básicos', 'Sei usar as máquinas e alguns exercícios com halteres.', 'halter'], ['Conheço bem', 'Faço exercícios livres com barra sem dificuldade.', 'barra']];
const LUGARES = { gym: ['Academia completa', 'Máquinas, polias, barras e halteres.', 'barra', 'Academia'], predio: ['Academia do prédio', 'Algumas máquinas e halteres, sem barras pesadas.', 'predio', 'Prédio'], casa: ['Em casa, com halteres', 'Um par de halteres e um banco ou cadeira.', 'casa', 'Em casa'], corpo: ['Sem equipamento', 'Só o peso do corpo, em qualquer lugar.', 'corpo', 'Peso do corpo'] };
const LIMS = { ombro: 'Ombro', joelho: 'Joelho', coluna: 'Coluna ou lombar' };
const TEMPOS = [[30, 'Meia hora', 'Treino curto e direto.'], [45, '45 minutos', 'O suficiente para a maioria.'], [60, '1 hora', 'Dá para mais exercícios e descansos maiores.'], [75, 'Mais de 1 hora', 'Treinos longos.']];
const FAIXA = { age: [12, 90, 'Idade', 'anos'], height: [120, 220, 'Altura', 'cm'], weight: [35, 200, 'Peso', 'kg'] };
const GRUPO = { biceps: 'bíceps', pant: 'panturrilha', lateral: 'ombros', ombro: 'ombros', triceps: 'tríceps', abd: 'abdômen', gluteo: 'glúteos', post: 'posterior', quad: 'quadríceps', peito: 'peito', costasV: 'costas', costasH: 'costas' };

/* desenhos pequenos de traço, só deste cadastro */
const ICS = { fogo: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z"/>', troca: '<path d="M7 8h11l-3-3M17 16H6l3 3"/>', alvo: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  b0: '<path d="M5 19v-4"/><path d="M10 19v-8M15 19v-11M20 19V5" opacity=".25"/>', b1: '<path d="M5 19v-4M10 19v-8"/><path d="M15 19v-11M20 19V5" opacity=".25"/>', b2: '<path d="M5 19v-4M10 19v-8M15 19v-11"/><path d="M20 19V5" opacity=".25"/>', b3: '<path d="M5 19v-4M10 19v-8M15 19v-11M20 19V5"/>',
  maq: '<rect x="5" y="4" width="6" height="16" rx="1"/><path d="M5 8h6M5 12h6M5 16h6M11 6h6v9"/>', halter: '<path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10"/>', barra: '<path d="M2 12h20M5 7v10M8 8.5v7M19 7v10M16 8.5v7"/>',
  predio: '<rect x="6" y="3" width="12" height="18" rx="1"/><path d="M10 7h1M13 7h1M10 11h1M13 11h1M10 15h1M13 15h1"/>', casa: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', corpo: '<circle cx="12" cy="5" r="2"/><path d="M12 7v7M7 10h10M12 14l-3 6M12 14l3 6"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>', escudo: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>', cume: '<path d="M3 19l6-10 4 6 3-4 5 8z"/>' };
const ico = (k) => `<svg class="cad-ic" viewBox="0 0 24 24" aria-hidden="true">${ICS[k] || ''}</svg>`;
const relogio = (min) => { const f = Math.min(min, 89) / 90; return `<svg class="cad-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" opacity=".3"/><path d="M12 4A8 8 0 ${f > 0.5 ? 1 : 0} 1 ${(12 + 8 * Math.sin(f * 2 * Math.PI)).toFixed(2)} ${(12 - 8 * Math.cos(f * 2 * Math.PI)).toFixed(2)}" stroke-width="3"/></svg>`; };
const fmt = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const mmss = (s) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s} s`);

export function init(c) {
  ctx = c;
  if (ligado || typeof document === 'undefined') return; ligado = true;
  // − e +: um toque anda um passo; segurar repete
  const para = () => { clearTimeout(segT); clearInterval(segI); };
  document.addEventListener('pointerdown', (e) => { const b = e.target.closest?.('[data-cad-seg]'); if (!b || !W) return; const k = b.dataset.cadSeg; const d = +b.dataset.d; para(); numero(k, W.resp[k] + d); segT = setTimeout(() => { segI = setInterval(() => numero(k, W.resp[k] + d), 70); }, 380); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => document.addEventListener(t, para, true));
}
export const aberto = (modo) => !!W && (!modo || W.modo === modo);
/** Abre o cadastro. `resp` = respostas de partida (js/subida.js respostasDe). */
export function abrir(modo, resp) { limpa(); W = { modo, passo: modo === 'primeiro' ? 0 : 1, curto: false, dir: 'fw', resp: { ...resp, wd: [...resp.wd], limits: [...resp.limits] }, plano: null, dia: 0, ex: null, quadro: null }; }
export function fechar() { limpa(); W = null; }
const limpa = () => { tempos.forEach(clearTimeout); tempos = []; };
export const _estado = () => W;

const el = () => (typeof document === 'undefined' ? null : document.getElementById('welcome'));
/** Redesenha a camada. `manter`: mesma tela, só mudou um detalhe (sem animação de entrada e sem voltar ao topo). */
function pinta(manter = false) {
  const e = el(); if (!e || !W) return; const y = e.scrollTop;
  e.innerHTML = html(manter); e.scrollTop = manter ? y : 0; depois();
}
/** Depois de pôr na tela: pontos da trilha e, na tela de montagem, a animação. */
export function depois() { const e = el(); if (!e || !W) return; CU.pontos(e); if (W.passo === 'montando') animar(); }
function numero(k, v) { const [lo, hi] = FAIXA[k]; W.resp[k] = Math.max(lo, Math.min(hi, Math.round(v))); const b = el()?.querySelector(`.cad-numv[data-k="${k}"] b`); if (b) b.firstChild.textContent = fmt(W.resp[k]); }
const guardaTexto = () => { const e = el(); if (!e || !W) return; const n = e.querySelector('#cad-nome'); const a = e.querySelector('#cad-apelido'); if (n) W.resp.name = n.value.trim().slice(0, 40); if (a) W.resp.nick = a.value.trim().replace(/\s+/g, ' ').slice(0, 20); };

/* ---------- peças ---------- */
const sexo = () => (W.resp.sex === 'F' ? 'F' : 'M');
const corpo = (vista, cores = {}, sx = sexo(), acab) => ctx.thumb(vista, cores, sx, acab);
const opcao = (act, v, [t, d], on, g) => `<button class="cad-opt" type="button" data-action="${act}" data-v="${v}" aria-pressed="${on}"><span class="cad-ico">${g}</span><span class="grow"><b>${t}</b><small>${d}</small></span></button>`;
const linhaNum = (k) => { const [, , rot, un] = FAIXA[k]; return `<div class="cad-numrow"><button class="cad-stepb" type="button" data-cad-seg="${k}" data-d="-1" aria-label="Diminuir ${rot}">−</button><button class="cad-numv" type="button" data-action="cad-digita" data-k="${k}" aria-label="${rot}: digitar"><em>${rot}</em><b>${fmt(W.resp[k])}<small>${un}</small></b></button><button class="cad-stepb" type="button" data-cad-seg="${k}" data-d="1" aria-label="Aumentar ${rot}">+</button></div>`; };
const fasesDe = () => PL.fasesDe(W.resp.weeks, W.resp.exp == null ? 0 : PL.nivel(PL.normalizar(W.resp)));
const legenda = (f) => `<div class="cad-leg"><span><i class="a"></i>acampamento base, ${f.adaptacao} sem</span><span><i class="p"></i>escalada, ${f.progressao} sem</span>${f.leve ? '<span><i class="l"></i>cume, semana leve</span>' : ''}</div>`;
const cabeca = () => { const pular = W.modo === 'primeiro' && typeof W.passo === 'number' && W.passo > BASICO && !W.curto;
  return `<div class="cad-brand">${ctx.marca(30)}<span>Ascent Fitness</span>${pular ? '<button class="cad-skip" type="button" data-action="cad-pular">Pular</button>' : ''}${W.modo === 'rotina' ? `<button class="cad-skip" type="button" data-action="cad-fechar" aria-label="Fechar">${ctx.ic('x')}</button>` : ''}</div>`; };
const total = () => (W.curto ? BASICO : PASSOS.length);
/** O progresso como uma encosta que o ponto vai subindo. */
function encosta() { const f = W.passo / total(); const x = 6 + 284 * f; const y = 22 - 16 * f;
  return `<div class="cad-climb"><svg viewBox="0 0 300 28" preserveAspectRatio="none" aria-hidden="true"><path class="b" d="M6 22 L290 6"/><path class="f" d="M6 22 L290 6" pathLength="100" stroke-dasharray="${f * 100} 100"/><path class="fl" d="M290 6 V-6 L300 -2 L290 2 Z"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5"/></svg><small>${W.passo} de ${total()}</small></div>`; }
/** A "mochila": o que já foi respondido, em etiquetas. */
function mochila() {
  const r = W.resp; const p = W.passo; const t = [];
  if (p > 2) t.push(`${fmt(r.weight)} kg · ${fmt(r.height)} cm`); if (r.goal && p > 3) t.push(GOALS[r.goal][0]); if (r.exp != null && p > 4) t.push(EXPS[r.exp][0]);
  if (p > 6) t.push(`${r.wd.length} dias`); if (p > 7) t.push(`${r.min === 75 ? '75+' : r.min} min`); if (r.place && p > 8) t.push(LUGARES[r.place][0]); if (p > 9 && r.limits.length) t.push(r.limits.map((l) => LIMS[l].split(' ')[0]).join(' + '));
  return t.length ? `<div class="cad-pack" aria-label="Respostas até aqui">${t.map((x) => `<span>${ctx.esc(x)}</span>`).join('')}</div>` : '';
}
const pronto = () => { const r = W.resp; return { voce: true, corpo: true, goal: !!r.goal, exp: r.exp != null, know: r.know != null, dias: r.wd.length >= 2, tempo: true, lugar: !!r.place, limites: true, prazo: true }[PASSOS[W.passo - 1]]; };

/* ---------- telas ---------- */
function telaInicio() {
  return `<div class="cad-step cad-up"><div class="cad-hero0">${ctx.marca(120)}<span class="cad-kick">Primeiro acesso</span><h1>Vamos montar a sua subida</h1></div>
    <p class="cad-lead center">Dez perguntas rápidas, quase todas de um toque. No fim o app monta a sua semana: o que fazer em cada dia, em que ordem, com quantas séries e com que carga começar.</p>
    <button class="btn primary block" type="button" data-action="cad-comecar">Montar a minha rotina com o app</button>
    <button class="btn ghost block" type="button" data-action="cad-sozinho">Pular: vou montar a minha rotina sozinho</button>
    <p class="hint center">Seus dados ficam só neste aparelho e dá para mudar depois, em Ajustes.</p>
    ${ctx.whats()}
    <label class="wl-restore">Já usava o app? <u>Restaurar um backup</u><input type="file" id="imp" hidden></label></div>`;
}
function telaPergunta() {
  const k = PASSOS[W.passo - 1]; const r = W.resp; const esc = ctx.esc; let h = '';
  if (k === 'voce') { const av = (sx, t) => `<button class="cad-av" type="button" data-action="cad-sexo" data-v="${sx}" aria-pressed="${r.sex === sx}">${corpo('ff', {}, sx)}<span>${t}</span></button>`;
    h = `<h2>Como podemos chamar você?</h2>
      <label class="cad-field">Seu nome<input class="cfield" id="cad-nome" autocomplete="name" maxlength="40" value="${esc(r.name || '')}" placeholder="opcional"></label>
      <label class="cad-field">Como quer ser chamado<input class="cfield" id="cad-apelido" autocomplete="nickname" maxlength="20" value="${esc(r.nick || '')}" placeholder="aparece no Início"></label>
      <div class="cad-field">Seu avatar<div class="cad-avs">${av('M', 'Masculino')}${av('F', 'Feminino')}</div></div>`; }
  if (k === 'corpo') h = `<h2>Idade, altura e peso</h2><p class="cad-lead">Servem para sugerir a carga da primeira série e para as contas do Corpo.</p>
      <div class="cad-card cad-corpo2">${corpo('ff', {})}<div>${linhaNum('age')}${linhaNum('height')}${linhaNum('weight')}</div></div><p class="hint">Segure o − ou o + para andar rápido. Toque no número para digitar.</p>`;
  if (k === 'goal') h = `<h2>Qual é o seu objetivo?</h2><div class="cad-opts">${Object.entries(GOALS).map(([v, o]) => opcao('cad-goal', v, o, r.goal === v, ico(o[2]))).join('')}</div>`;
  if (k === 'exp') h = `<h2>Você já treina?</h2><div class="cad-opts">${EXPS.map((o, i) => opcao('cad-exp', i, o, r.exp === i, ico(`b${i}`))).join('')}</div>`;
  if (k === 'know') h = `<h2>Você conhece os exercícios?</h2><p class="cad-lead">Isso decide se o plano começa por máquinas, que guiam o movimento, ou por exercícios livres.</p><div class="cad-opts">${KNOWS.map((o, i) => opcao('cad-know', i, o, r.know === i, ico(o[2]))).join('')}</div>`;
  if (k === 'dias') h = `<h2>Em quais dias você consegue treinar?</h2><div class="cad-chips">${[2, 3, 4, 5, 6].map((n) => `<button class="chip ${r.wd.length === n ? 'on' : ''}" type="button" data-action="cad-ndias" data-v="${n}" aria-pressed="${r.wd.length === n}">${n} dias</button>`).join('')}</div>
      <div class="cad-week7">${DIAS.map((d, i) => `<button class="chip ${r.wd.includes(i) ? 'on' : ''}" type="button" data-action="cad-dia" data-v="${i}" aria-pressed="${r.wd.includes(i)}">${d}</button>`).join('')}</div>
      <p class="hint">${r.wd.length < 2 ? 'Escolha pelo menos 2 dias.' : `${r.wd.length} dias marcados. O app decide o que fazer em cada um e onde ficam os descansos.`}</p>`;
  if (k === 'tempo') h = `<h2>Quanto tempo você tem por treino?</h2><div class="cad-opts">${TEMPOS.map(([v, t, d]) => opcao('cad-min', v, [t, d], r.min === v, relogio(v))).join('')}</div>`;
  if (k === 'lugar') h = `<h2>Onde você vai treinar?</h2><div class="cad-opts">${Object.entries(LUGARES).map(([v, o]) => opcao('cad-lugar', v, o, r.place === v, ico(o[2]))).join('')}</div>`;
  if (k === 'limites') { const L = r.limits; const dor = 'rgb(235, 30, 30)';
    h = `<h2>Alguma dor ou limitação?</h2><p class="cad-lead">O plano tira os exercícios que mais pesam no lugar marcado e põe fortalecimento sem carga.</p>
      <div class="cad-pair cad-limb"><span class="cad-lb">${corpo('ff', L.includes('ombro') ? { ombros: dor } : {})}${L.includes('joelho') ? (sexo() === 'F' ? [33, 51] : [29, 55]).map((x) => `<i class="cad-dot" style="left:${x}%;top:66%"></i>`).join('') : ''}</span>${corpo('bf', { ...(L.includes('coluna') ? { lombar: dor } : {}), ...(L.includes('ombro') ? { ombros: dor } : {}) })}</div>
      <div class="cad-chips center">${Object.entries(LIMS).map(([v, t]) => `<button class="chip ${L.includes(v) ? 'on' : ''}" type="button" data-action="cad-lim" data-v="${v}" aria-pressed="${L.includes(v)}">${t}</button>`).join('')}<button class="chip ${L.length ? '' : 'on'}" type="button" data-action="cad-lim" data-v="" aria-pressed="${!L.length}">Nenhuma</button></div>
      <p class="cad-note"><b>Saúde primeiro.</b> Se você tem problema de coração, pressão alta, tontura ou dor no peito ao se esforçar, fale com um médico antes de começar. Com dor ou lesão, confirme os exercícios com um profissional.</p>`; }
  if (k === 'prazo') { const f = fasesDe();
    h = `<h2>Por quanto tempo vale este plano?</h2><p class="cad-lead">O prazo é a sua subida: cada ponto da trilha é uma semana. No cume, o app refaz as perguntas e monta a próxima.</p>
      <div class="cad-card">${CU.trilha(f)}${legenda(f)}</div>
      <div class="cad-chips">${[4, 8, 12, 16].map((v) => `<button class="chip ${r.weeks === v ? 'on' : ''}" type="button" data-action="cad-prazo" data-v="${v}" aria-pressed="${r.weeks === v}">${v} semanas</button>`).join('')}</div>
      <p class="cad-note info"><b>É uma sugestão.</b> O Ascent Fitness sugere os exercícios. Para chegar ao resultado, a alimentação também precisa acompanhar o objetivo.</p>`; }
  const ult = W.passo === total(); const volta = W.passo > 1 || W.modo === 'primeiro';
  return `${encosta()}${mochila()}<div class="cad-step ${W.dir === 'bk' ? 'cad-bk' : ''}">${h}
    <div class="cad-nav">${volta ? '<button class="btn ghost" type="button" data-action="cad-voltar">Voltar</button>' : ''}<button class="btn primary grow" type="button" data-action="cad-seguir" ${pronto() ? '' : 'disabled'}>${ult ? (W.curto ? 'Entrar no app' : 'Montar minha rotina') : 'Continuar'}</button></div></div>`;
}
const MONTA = ['Lendo o seu perfil', 'Calculando o volume da semana', 'Escolhendo os exercícios', 'Distribuindo os dias e o descanso'];
const coresDe = (pesos) => { const mx = Math.max(0, ...Object.values(pesos)); return Object.fromEntries(Object.entries(pesos).map(([m, w]) => [m, ctx.heat(0.22 + 0.78 * (w / (mx || 1)))])); };
function pesosDe(itens) { const w = {}; for (const x of itens) { const e = ctx.byId[x.ex]; if (!e) continue; for (const m of (e.primaries || [e.primary]).filter(Boolean)) w[m] = (w[m] || 0) + x.sets; for (const m of e.secondary || []) w[m] = (w[m] || 0) + x.sets / 2; } return w; }
function telaMontando() {
  const cores = coresDe(W.plano.volume);
  return `<div class="cad-step cad-up"><div class="cad-build"><h2>Montando a sua rotina</h2>
    <div class="cad-pair cad-scan">${corpo('ff', cores)}${corpo('bf', cores)}<span class="cad-bar"></span></div>
    <div class="cad-blist">${MONTA.map((p, i) => `<div data-b="${i}"><i>✓</i>${p}</div>`).join('')}</div>
    <div class="cad-bweek">${DIAS.map((d, i) => `<span data-w="${i}">${d}</span>`).join('')}</div>
    <button class="linkbtn center" type="button" data-action="cad-pulamonta">Pular</button></div></div>`;
}
function animar() {
  limpa(); const e = el(); if (!e) return; const quieto = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; const dt = quieto ? 0 : 850;
  const em = (ms, fn) => tempos.push(setTimeout(fn, ms));
  const camadas = [...e.querySelectorAll('.cad-scan i[data-m]')]; camadas.forEach((c) => { c.style.opacity = 0; });
  ['ombros', 'peito', 'costas', 'trapezio', 'biceps', 'triceps', 'antebraco', 'abdomen', 'lombar', 'gluteos', 'quadriceps', 'posterior', 'adutores', 'abdutores', 'panturrilha']
    .forEach((m, i) => em(dt + i * (quieto ? 0 : 150), () => camadas.filter((c) => c.dataset.m === m).forEach((c) => { c.style.opacity = 1; })));
  MONTA.forEach((_, i) => { em(i * dt + 60, () => e.querySelector(`[data-b="${i}"]`)?.classList.add('on'));
    em((i + 1) * dt, () => { e.querySelector(`[data-b="${i}"]`)?.classList.add('ok'); if (i === MONTA.length - 1) W?.plano?.semana.forEach((d, w) => em(w * (quieto ? 0 : 60), () => e.querySelector(`[data-w="${w}"]`)?.classList.add(d.tipo[0]))); }); });
  em(MONTA.length * dt + (quieto ? 0 : 800), () => { if (W) { W.passo = 'plano'; W.dir = 'up'; pinta(); } });
}

function linhaEx(x, chave) {
  const e = ctx.byId[x.ex]; const esc = ctx.esc; const ab = W.ex === chave; const prim = (e.primaries || [e.primary]).filter(Boolean);
  const cores = { ...Object.fromEntries((e.secondary || []).map((m) => [m, ctx.heat(0.45)])), ...Object.fromEntries(prim.map((m) => [m, ctx.heat(0.95)])) };
  const faixa = `${x.min} a ${x.max}${e.time ? ' s' : ''}`;
  return `<div class="cad-ex"><button class="cad-exb" type="button" data-action="cad-ex" data-v="${chave}" aria-expanded="${ab}"><span class="cad-ph">${ctx.anim(e)}</span><span><b>${esc(e.nome)}</b><small>${prim.map((m) => ctx.musculos[m] || m).join(', ')}${x.pq.t || x.pq.tr ? ' · trocado' : ''}</small></span><em>${x.sets} × ${faixa}<small>${ab ? 'fechar' : 'por quê?'}</small></em></button><button class="cad-trb" type="button" data-action="cad-troca" data-v="${chave}" aria-label="Trocar ${esc(e.nome)}">Trocar</button>
    ${ab ? `<div class="cad-exw"><div class="cad-top2"><span class="cad-ph big">${ctx.anim(e)}</span>${corpo(['costas', 'lombar', 'gluteos', 'posterior', 'triceps', 'panturrilha', 'trapezio'].includes(prim[0]) ? 'bf' : 'ff', cores)}</div>
      <ul class="cad-pq">${PL.linhasPorque(x, { byId: ctx.byId, resp: W.plano.respostas }).map(([r, t, c]) => `<li class="${c || ''}"><i>${r}</i><span>${esc(t)}</span></li>`).join('')}</ul></div>` : ''}</div>`;
}
function cartaoDia(d, i) {
  const p = W.plano;
  if (d.tipo === 'forca') { const s = p.sessoes[d.sessao]; const pesos = pesosDe(s.itens); const cores = coresDe(pesos); const tops = Object.entries(pesos).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([m]) => ctx.musculos[m] || m);
    const bloco = (b, t, cls) => { const l = s.itens.filter((x) => x.bloco === b); return l.length ? `<div class="cad-blk ${cls}">${t}</div>${l.map((x) => linhaEx(x, `${i}-${s.itens.indexOf(x)}`)).join('')}` : ''; };
    return `<section class="cad-card cad-dia"><div class="cad-dayt"><div><b>${ctx.esc(s.nome)}</b><small>${DIAS_L[i]} · cerca de ${s.minutos} min · ${s.itens.length} exercícios</small><div class="cad-mchips">${tops.map((t) => `<span>${t}</span>`).join('')}</div></div><div class="cad-pair">${corpo('ff', cores)}${corpo('bf', cores)}</div></div>
      <p class="hint">Aquecimento: 5 minutos leves e uma série fácil do primeiro exercício. Toque num exercício para ver por que ele está aqui.</p>
      ${bloco('base', 'Base: os exercícios grandes', '')}${bloco('comp', 'Complementos: em dupla, 2 séries', 'c')}${bloco('fort', 'Fortalecimento sem carga', 'f')}
      ${s.cardioFim ? `<span class="cad-tag">+ ${s.cardioFim} min de cardio leve no fim</span>` : ''}</section>`; }
  if (d.tipo === 'cardio') { const e = ctx.byId[p.cardio.ex]; const nome = { Trail_Running_Walking: 'Caminhada rápida ao ar livre', Walking_Treadmill: 'Caminhada inclinada na esteira' }[p.cardio.ex] || e?.nome || 'Cardio';
    return `<section class="cad-card cad-dia"><div class="cad-dayt"><div><b>Cardio</b><small>${DIAS_L[i]} · ${p.cardio.minutos} min</small><div class="cad-mchips"><span>Coração</span><span>Gasto de energia</span></div></div><div class="cad-pair">${corpo('ff', { quadriceps: ctx.heat(0.5), panturrilha: ctx.heat(0.5) })}${corpo('bf', { posterior: ctx.heat(0.45), gluteos: ctx.heat(0.45), panturrilha: ctx.heat(0.5) })}</div></div>
      <div class="cad-ex"><div class="cad-exb">${e ? `<span class="cad-ph">${ctx.anim(e)}</span>` : '<span></span>'}<span><b>${nome}</b><small>ritmo ${p.nivel === 0 ? 'leve a moderado: dá para conversar' : 'moderado: a fala sai em frases curtas'}</small></span><em>${p.cardio.minutos} min</em></div></div>
      <p class="hint">5 minutos mais leves no começo e no fim.</p></section>`; }
  return `<section class="cad-card cad-dia"><div class="cad-dayt"><div><b>Descanso</b><small>${DIAS_L[i]}</small></div><div class="cad-pair">${corpo('ff', {})}${corpo('bf', {})}</div></div><p class="cad-lead">${d.marcado ? 'Você marcou este dia, mas o plano prefere descanso aqui: o músculo cresce na recuperação. Uma caminhada leve cai bem.' : 'Dia de recuperação. Uma caminhada leve cai bem, se você quiser.'}</p></section>`;
}
/** "Por que este plano", em quadros de toque: [chave, desenho, número grande, legenda, explicação]. */
function quadros() {
  const p = W.plano; const r = p.respostas; const sd = p.sessoes.length; const nc = p.cardio.dias.length + p.sessoes.filter((s) => s.cardioFim).length; const q = [];
  const [nb, ncp] = [Math.max(...p.sessoes.map((s) => s.itens.filter((x) => x.bloco === 'base').length)), Math.max(...p.sessoes.map((s) => s.itens.filter((x) => x.bloco === 'comp').length))];
  q.push(['nivel', ico(`b${r.exp}`), ['Iniciante', 'Intermediário', 'Avançado'][p.nivel], 'nível do plano', p.nivel === 0 ? `${r.exp === 0 ? 'Você nunca treinou' : r.exp === 1 ? 'Você está voltando' : 'Você ainda não conhece os exercícios'}: o plano usa ${sd} treino${sd > 1 ? 's' : ''} de corpo inteiro, em dias separados, com 10 a 12 repetições. Para quem começa, a recomendação é de 2 a 3 treinos por semana com 8 a 12 repetições (ACSM, 2009).`
    : `Com ${sd} dias de força, a divisão é ${sd <= 3 ? 'corpo inteiro' : sd === 4 ? 'superior e inferior, duas vezes' : 'empurrar, puxar, pernas e mais superior e inferior'}. Assim cada músculo grande é treinado pelo menos duas vezes por semana, como pede o ACSM (2026).`]);
  q.push(['semana', ico('cal'), `${sd} + ${nc}`, 'força + cardio na semana', `${r.wd.length > sd ? `Você marcou ${r.wd.length} dias e ${sd} viraram treino de força${p.nivel === 0 ? ': para quem começa, mais do que 3 por semana atrapalha a recuperação' : ''}. Os outros viraram cardio ou descanso. ` : ''}Os treinos ficam espalhados para sobrar descanso entre eles.${p.cardio.falta ? ` ${p.cardio.falta === 1 ? 'Falta 1 sessão' : `Faltam ${p.cardio.falta} sessões`} de cardio para o seu objetivo: com mais um dia ou mais tempo por treino, entra${p.cardio.falta === 1 ? '' : 'm'} no plano.` : ''}`]);
  q.push(['tempo', relogio(r.min), `${r.min === 75 ? '75+' : r.min} min`, `${nb} grandes + ${ncp} complementos`, `O tempo decide quantos exercícios cabem, contando séries e descansos. Primeiro vêm os grandes, que rendem mais. Depois, os complementos para braços, ombros, panturrilha e abdômen, com 2 séries cada e feitos em dupla (um depois do outro, quase sem pausa), para nenhum músculo ficar de fora da semana.${p.semExercicio.length ? ` Com o equipamento que você tem, o catálogo não traz exercício próprio para ${[...new Set(p.semExercicio.map((g) => GRUPO[g] || g))].join(', ')}.` : ''}`]);
  q.push(['objetivo', ico(GOALS[r.goal][2]), GOALS[r.goal][3], 'define séries e cardio', { hipertrofia: 'Ganhar músculo: mais séries perto do limite nos exercícios grandes e descansos maiores. O cardio é opcional e entra só se sobrar um dia marcado.', recomposicao: 'Perder gordura e ganhar músculo: séries médias, descansos médios e cardio duas vezes por semana.', definicao: 'Perder gordura: mantém a força para segurar o músculo e soma cardio três vezes por semana, a caminho dos 150 minutos de atividade moderada por semana que a OMS recomenda (2020).' }[r.goal]]);
  q.push(['lugar', ico(LUGARES[r.place][2]), LUGARES[r.place][3], 'define o equipamento', `${LUGARES[r.place][0]}: ${r.place === 'gym' ? (r.know === 2 && p.nivel > 0 ? 'prioriza barra e halteres, com máquinas para completar.' : 'começa por máquinas e polias, que guiam o movimento.') : r.place === 'predio' ? 'máquinas e halteres, sem barra livre.' : r.place === 'casa' ? 'tudo com halteres e o peso do corpo.' : 'só o peso do corpo; a dificuldade sobe com mais repetições e variações mais difíceis.'}`]);
  if (r.limits.length) { const nf = Math.max(...p.sessoes.map((s) => s.itens.filter((x) => x.bloco === 'fort').length));
    q.push(['limites', ico('escudo'), r.limits.map((l) => LIMS[l].split(' ')[0]).join(' + '), `${p.trocas.length ? 'trocas e ' : ''}fortalecimento`, `${r.limits.map((l) => LIMS[l]).join(', ')}: ${p.trocas.length ? 'saíram os exercícios que mais pesam aí e entraram outros do mesmo músculo (marcados como "trocado"). ' : ''}Cada treino ganhou ${nf} exercício${nf > 1 ? 's' : ''} de fortalecimento com o peso do corpo. Isso não substitui a avaliação de um profissional.`]); }
  const f = p.fases; q.push(['prazo', ico('cume'), `${r.weeks} semanas`, `${f.adaptacao} + ${f.progressao}${f.leve ? ' + 1' : ''}`, `Acampamento base: ${f.adaptacao} semana${f.adaptacao > 1 ? 's' : ''} de adaptação (2 séries por exercício, carga leve, para aprender o movimento). Escalada: ${f.progressao} de progressão (quando você fizer o máximo de repetições em todas as séries, o app sugere subir a carga, como já faz hoje).${f.leve ? ' Cume: uma semana leve, com metade das séries.' : ''} No cume o app refaz as perguntas e monta a subida seguinte.`]);
  return q;
}
function telaPlano() {
  const p = W.plano; const r = p.respostas; const d = p.semana[W.dia]; const cores = coresDe(p.volume); const mx = Math.max(1, ...Object.values(p.volume)); const esc = ctx.esc;
  const qs = quadros(); const sel = qs.find((x) => x[0] === W.quadro); const nc = p.cardio.dias.length + p.sessoes.filter((s) => s.cardioFim).length;
  const noPrazo = CU.ACABAMENTOS.filter((x) => x[2] <= r.weeks);
  return `<div class="cad-step ${W.dir === 'up' ? 'cad-up' : ''}"><section class="cad-card cad-hero"><span class="cad-kick">Sua rotina sugerida</span><h1>${W.resp.nick ? `${esc(W.resp.nick)}, esta é a sua subida` : 'Esta é a sua subida'}</h1>${CU.trilha(p.fases, { anima: true })}${legenda(p.fases)}</section>
    <div class="cad-sum"><span><b>${p.sessoes.length}</b>treinos de força</span><span><b>${nc}</b>de cardio</span><span><b>${7 - p.sessoes.length - p.cardio.dias.length}</b>dias de descanso</span></div>
    <div class="cad-wk" role="group" aria-label="Dias da semana">${p.semana.map((x, i) => `<button class="${x.tipo[0]}" type="button" data-action="cad-vdia" data-v="${i}" aria-pressed="${W.dia === i}"><small>${DIAS[i]}</small><b>${x.tipo === 'forca' ? p.sessoes[x.sessao].nome[0] : x.tipo === 'cardio' ? '♥' : '·'}</b></button>`).join('')}</div>
    ${cartaoDia(d, W.dia)}
    <section class="cad-card"><h3>A sua semana no corpo</h3><div class="cad-heat">${corpo('ff', cores)}${corpo('bf', cores)}</div><div class="cad-grad" style="background:linear-gradient(90deg, ${[0.22, 0.5, 0.75, 1].map((v) => ctx.heat(v)).join(', ')})"></div><div class="cad-gl"><span>menos séries</span><span>mais séries</span></div>
      <div class="cad-vchips">${PL.PRINCIPAIS.map((m) => { const n = p.volume[m] || 0; return `<span class="${n ? '' : 'zero'}"><i style="background:${n ? ctx.heat(0.22 + 0.78 * (n / mx)) : 'var(--surface3)'}"></i>${ctx.musculos[m] || m} <b>${fmt(n)}</b></span>`; }).join('')}</div>
      <p class="hint">Séries por semana em cada músculo (o principal conta inteiro; o auxiliar, metade), como no mapa de calor do Resumo. ${p.nivel === 0 ? 'Para quem começa, poucas séries já fazem efeito; a subida seguinte aumenta o volume.' : 'O crescimento acompanha as séries por músculo na semana, com ganho cada vez menor (Schoenfeld e colegas, 2017).'}</p></section>
    <section class="cad-card"><h3>O que você conquista no caminho</h3>
      <div class="cad-rew">${CU.ACABAMENTOS.map(([k, nome, w]) => `<div class="${w <= r.weeks ? '' : 'off'}">${corpo('ff', {}, sexo(), k)}<b>${nome}</b>semana ${w}</div>`).join('')}</div>
      <p class="hint">Treinando toda semana, o seu avatar troca de acabamento: os losangos dourados da trilha marcam onde isso acontece. ${noPrazo.length ? `Nesta subida dá para chegar ao ${noPrazo[noPrazo.length - 1][1]}.` : `O primeiro vem na semana ${CU.ACABAMENTOS[0][2]}.`}</p></section>
    <section class="cad-card"><h3>Por que este plano</h3><div class="cad-tiles">${qs.map(([k, g, big, sm]) => `<button class="cad-tile" type="button" data-action="cad-quadro" data-v="${k}" aria-pressed="${W.quadro === k}">${g}<b>${big}</b><small>${sm}</small></button>`).join('')}</div>
      ${sel ? `<div class="cad-tdet"><b>${sel[2]}.</b> ${esc(sel[4])}</div>` : '<p class="hint">Toque num quadro para ver a explicação.</p>'}
      <p class="cad-src">Fontes: ACSM, 2009 e 2026 · OMS, diretrizes de atividade física, 2020 · Schoenfeld, Ogborn e Krieger, 2017.</p></section>
    ${p.nivel === 0 && r.place !== 'corpo' ? '<section class="cad-card"><h3>A carga de começo</h3><p class="cad-lead">Ninguém sabe a carga certa antes de testar. O número de cada exercício é um começo prudente, estimado pelo seu peso. Na primeira série, a carga certa é a que deixa sobrar 2 ou 3 repetições: se ficou leve, suba; se ficou pesada, desça. Daí em diante o app usa o seu histórico.</p></section>' : ''}
    <p class="cad-note info"><b>É uma sugestão.</b> O Ascent Fitness sugere os exercícios. Para chegar ao resultado, a alimentação também precisa acompanhar o objetivo. Com dor, tontura ou doença, procure um profissional.</p>
    <div class="cad-nav"><button class="btn ghost" type="button" data-action="cad-refazer">Mudar respostas</button><button class="btn primary grow" type="button" data-action="cad-aceitar">Aceitar e começar</button></div></div>`;
}
/** O HTML da camada inteira. */
export function html(manter = false) {
  if (!W) return '';
  const corpoTela = W.passo === 0 ? telaInicio() : W.passo === 'montando' ? telaMontando() : W.passo === 'plano' ? telaPlano() : telaPergunta();
  return `<div class="wl-card cad${manter ? ' quieto' : ''}" data-passo="${W.passo}">${W.passo === 0 ? '' : cabeca()}${corpoTela}</div>`;
}

/* ---------- toques ---------- */
function avanca() { if (typeof W.passo === 'number' && W.passo > 0 && W.passo < total()) { W.passo++; W.dir = 'fw'; pinta(); } }
/** Resposta de um toque: mostra a escolha e avança sozinho. Só avança se a pessoa ainda estiver na mesma pergunta (um toque em Continuar no meio do caminho não soma). */
const umToque = () => { const p = W.passo; pinta(true); tempos.push(setTimeout(() => { if (W && W.passo === p) avanca(); }, ESPERA)); };
function montar() { W.plano = PL.montarPlano(W.resp, { byId: ctx.byId, evita: ctx.evita?.() || [] }); W.dia = Math.max(0, W.plano.semana.findIndex((d) => d.tipo === 'forca')); W.ex = null; W.quadro = null; W.passo = 'montando'; W.dir = 'up'; pinta(); }
const sair = (plano) => { const dados = { modo: W.modo, resp: { ...W.resp }, plano }; fechar(); ctx.fim(dados); };

export const actions = {
  'cad-comecar'() { if (!W) return; W.curto = false; W.passo = 1; W.dir = 'fw'; pinta(); },
  'cad-sozinho'() { if (!W) return; W.curto = true; W.passo = 1; W.dir = 'fw'; pinta(); },
  'cad-pular'() { if (!W) return; guardaTexto(); sair(null); },
  'cad-fechar'() { if (!W) return; fechar(); ctx.sair(); },
  'cad-voltar'() { if (!W) return; guardaTexto(); W.passo = Math.max(W.modo === 'primeiro' ? 0 : 1, W.passo - 1); W.dir = 'bk'; pinta(); },
  'cad-seguir'() { if (!W || !pronto()) return; guardaTexto(); if (W.passo < total()) { avanca(); return; } if (W.curto) sair(null); else montar(); },
  'cad-sexo'(b) { if (!W) return; guardaTexto(); W.resp.sex = b.dataset.v === 'F' ? 'F' : 'M'; pinta(true); },
  'cad-goal'(b) { if (!W || !GOALS[b.dataset.v]) return; W.resp.goal = b.dataset.v; umToque(); },
  'cad-exp'(b) { if (!W) return; W.resp.exp = Math.max(0, Math.min(3, +b.dataset.v || 0)); umToque(); },
  'cad-know'(b) { if (!W) return; W.resp.know = Math.max(0, Math.min(2, +b.dataset.v || 0)); umToque(); },
  'cad-min'(b) { if (!W) return; W.resp.min = +b.dataset.v; umToque(); },
  'cad-lugar'(b) { if (!W || !LUGARES[b.dataset.v]) return; W.resp.place = b.dataset.v; umToque(); },
  'cad-ndias'(b) { if (!W || !WD[b.dataset.v]) return; W.resp.wd = [...WD[b.dataset.v]]; pinta(true); },
  'cad-dia'(b) { if (!W) return; const d = +b.dataset.v; const wd = W.resp.wd; W.resp.wd = wd.includes(d) ? wd.filter((x) => x !== d) : wd.length < 6 ? [...wd, d].sort((x, y) => x - y) : wd; pinta(true); },
  'cad-lim'(b) { if (!W) return; const v = b.dataset.v; const L = W.resp.limits; W.resp.limits = !v ? [] : L.includes(v) ? L.filter((x) => x !== v) : [...L, v]; pinta(true); },
  'cad-prazo'(b) { if (!W) return; W.resp.weeks = +b.dataset.v; pinta(true); },
  'cad-digita'(b) { // tocar no número: digitar o valor (um campo do próprio app, no lugar do número)
    if (!W) return; const k = b.dataset.k; const [, , rot] = FAIXA[k]; const inp = document.createElement('input'); inp.className = 'cad-numin'; inp.id = `cad-in-${k}`; inp.setAttribute('inputmode', 'numeric'); inp.setAttribute('aria-label', `${rot}: digitar`); inp.value = W.resp[k];
    b.replaceWith(inp); inp.focus(); inp.select();
    const fim = () => { const n = parseFloat(String(inp.value).replace(',', '.')); if (Number.isFinite(n)) { const [lo, hi] = FAIXA[k]; W.resp[k] = Math.max(lo, Math.min(hi, Math.round(n))); } pinta(true); };
    inp.addEventListener('blur', fim); inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') inp.blur(); });
  },
  'cad-pulamonta'() { if (!W) return; limpa(); W.passo = 'plano'; W.dir = 'up'; pinta(); },
  'cad-vdia'(b) { if (!W) return; W.dia = +b.dataset.v; W.ex = null; pinta(true); },
  'cad-ex'(b) { if (!W) return; W.ex = W.ex === b.dataset.v ? null : b.dataset.v; pinta(true); },
  // trocar um exercício do plano antes de aceitar (24/11/2026): a folha com o motivo e os três parecidos é a do app (ctx.trocar)
  'cad-troca'(b) {
    if (!W?.plano || !ctx.trocar) return; const [d, k] = String(b.dataset.v).split('-').map(Number); const s = W.plano.sessoes[W.plano.semana[d]?.sessao]; const x = s?.itens[k]; if (!x) return;
    ctx.trocar({ item: x, fora: s.itens.map((y) => y.ex), lugar: W.plano.respostas.place, onPick: (novo, motivo) => {
      if (!W?.plano) return; const j = s.itens.indexOf(x); if (j < 0) return;
      s.itens[j] = PL.trocarItem(x, novo, motivo, { byId: ctx.byId, resp: W.plano.respostas }); W.plano.volume = PL.volumeDe(W.plano.sessoes, ctx.byId); W.ex = null; pinta(true);
    } });
  },
  'cad-quadro'(b) { if (!W) return; W.quadro = W.quadro === b.dataset.v ? null : b.dataset.v; pinta(true); },
  'cad-refazer'() { if (!W) return; W.passo = 1; W.dir = 'bk'; pinta(); },
  'cad-aceitar'() { if (!W || !W.plano) return; sair(W.plano); },
};
