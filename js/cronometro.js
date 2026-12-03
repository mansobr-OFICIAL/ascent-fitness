// Cronômetro da série (fase 1 do "Cardio por tempo", pedido do André em 14/11/2026): nos exercícios de tempo (corrida, bike,
// esteira, remo, prancha...) a série ganha um cronômetro que preenche os segundos sozinho, no lugar de digitar.
//
// Como se guarda (sem mudar o esquema 10): campo opcional `timer: { since, acc }` na série do treino em andamento.
// `acc` = milissegundos já contados; `since` = instante (ms) em que voltou a correr, ou null se está pausado. O tempo vem do
// relógio do aparelho, então continua certo com a tela apagada ou depois de reabrir o app. Enquanto roda, a cada 250 ms o
// `tick` escreve os segundos em `s.r` (o campo "seg" da linha); ao concluir a série (✓) o cronômetro some e o valor fica.
// Se o André digitar um valor nos segundos, o cronômetro continua a partir dele. A série concluída leva só `r`, como antes
// (o `timer` é descartado), então histórico, recordes e XP não mudam.
//
// Fase 2 (tipo Cardio, js/cardio.js): a série pode ter uma meta de tempo `goalSec` (aviso ao atingir, uma vez) e uma meta de
// distância `goalKm` (só mostrada). Nos exercícios com km, a linha mostra o ritmo (min/km) ou a velocidade (km/h) ao vivo.

// Contagem regressiva (pedido do André, 23/11/2026): no exercício de tempo SEM km (prancha...), se a série já tem um tempo
// configurado, o ▶ conta desse tempo até zero. Guardado como `timer.target` (segundos); enquanto conta, `r` mostra o que
// FALTA. No zero o relógio para sozinho e o app toca um bipe próprio, conclui a série e inicia o descanso (ctx.timeUp).
// Concluir antes do zero grava o tempo que foi feito de verdade. Sem tempo configurado (campo vazio ou zero), conta para
// cima, como antes. Exercícios com km e Wods não mudam.

import * as GPS from './gps.js';

import { BY_ID } from './data.js';

let ctx = null; // { st(), save(), rerender(), toast(msg), blip(high), vibrate(), openModal(html), closeModal() }
export const init = (c) => { ctx = c; };

export const isTimed = (ex) => !!ex?.time;

/** Ritmo ou velocidade: bicicleta, remo, elíptico e patinação em km/h; corrida, caminhada e trilha em min/km. */
export const usesSpeed = (exId) => /Bicycl|Bike|Rowing|Elliptical|Skating/i.test(String(exId || ''));
/** "5:30 /km" ou "24,6 km/h" a partir de km e segundos (vazio se faltar um deles). */
export function paceText(exId, km, sec) {
  const d = +km; const t = +sec; if (!(d > 0) || !(t > 0)) return '';
  if (usesSpeed(exId)) return `${(Math.round((d / (t / 3600)) * 10) / 10).toString().replace('.', ',')} km/h`;
  const p = Math.round(t / d); return `${Math.floor(p / 60)}:${String(p % 60).padStart(2, '0')} /km`;
}
/** Segundos de um campo de tempo: "754" ou "12:34". */
export const parseSec = (v) => { const t = String(v ?? '').trim().replace(',', '.'); if (!t) return NaN; if (!t.includes(':')) return Number(t); const [m, x] = t.split(':'); return Number(m) * 60 + Number(x); };
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.max(0, Math.floor(sec % 60))).padStart(2, '0')}`;

/** Milissegundos contados até `now`. */
export const elapsedMs = (t, now = Date.now()) => (t ? (t.acc || 0) + (t.since != null ? Math.max(0, now - t.since) : 0) : 0);
export const seconds = (t, now = Date.now()) => Math.floor(elapsedMs(t, now) / 1000);
export const isRunning = (s) => s?.timer?.since != null;
/** O que o campo de tempo mostra: os segundos contados ou, na contagem regressiva, o que falta. */
export const shown = (t, now = Date.now()) => (t?.target ? Math.max(0, t.target - seconds(t, now)) : seconds(t, now));

/** Toca no botão: começa (do zero, ou em contagem regressiva a partir do tempo configurado se `down`), pausa ou continua. */
export function toggle(s, now = Date.now(), down = false) {
  // `segs` guarda os trechos em que o cronômetro rodou ([de, até | null] em ms): o GPS em segundo plano só soma a distância deles
  if (!s.timer) {
    const target = down && +s.r > 0 ? Math.round(+s.r) : 0;
    s.timer = { since: now, acc: 0, segs: [[now, null]], ...(target ? { target } : {}) }; s.r = target; s.timerW = target; return 'start';
  }
  const segs = (s.timer.segs || []).map((x) => [...x]);
  if (s.timer.since != null) {
    if (segs.length && segs[segs.length - 1][1] == null) segs[segs.length - 1][1] = now;
    const target = s.timer.target;
    s.timer = { since: null, acc: elapsedMs(s.timer, now), segs, ...(target ? { target } : {}) }; s.r = shown(s.timer, now); s.timerW = s.r; return 'pause';
  }
  segs.push([now, null]); s.timer = { since: now, acc: s.timer.acc || 0, segs, ...(s.timer.target ? { target: s.timer.target } : {}) }; return 'resume';
}

/**
 * Atualiza as séries com cronômetro: escreve os segundos em `r` enquanto corre, descarta o cronômetro das séries já
 * concluídas e, se o valor dos segundos foi digitado à mão (diferente do último que o cronômetro escreveu), continua dele.
 * Devolve as séries que mudaram: [{ ei, si, s, sec }].
 */
export function tick(a, now = Date.now()) {
  const changed = []; const ended = [];
  a?.entries?.forEach((en, ei) => en.sets.forEach((s, si) => {
    if (!s.timer) return;
    if (s.done) { delete s.timer; delete s.timerW; return; }
    if (s.timer.target) { // contagem regressiva: `r` é o que falta; girar ou digitar muda o que falta
      const el = seconds(s.timer, now);
      if (s.timerW != null && +s.r !== s.timerW && Number.isFinite(+s.r) && s.r !== '') s.timer = { ...s.timer, target: el + Math.max(0, Math.round(+s.r)) };
      const left = Math.max(0, s.timer.target - el);
      if (s.timer.since != null || s.timerW !== left) { s.r = left; s.timerW = left; changed.push({ ei, si, s, sec: left }); }
      if (left <= 0 && s.timer.since != null) { // chegou a zero: para no tempo configurado e avisa o app
        const segs = (s.timer.segs || []).map((x) => [...x]); if (segs.length && segs[segs.length - 1][1] == null) segs[segs.length - 1][1] = now;
        s.timer = { since: null, acc: s.timer.target * 1000, segs, target: s.timer.target }; ended.push({ ei, si });
      }
      return;
    }
    if (s.timerW != null && +s.r !== s.timerW && Number.isFinite(+s.r) && s.r !== '') { // digitou: continua daqui
      s.timer = { ...s.timer, since: s.timer.since != null ? now : null, acc: Math.max(0, Math.round(+s.r)) * 1000 }; // mantém os trechos (segs)
    }
    const sec = seconds(s.timer, now);
    if (s.timer.since != null || s.timerW !== sec) { s.r = sec; s.timerW = sec; changed.push({ ei, si, s, sec }); }
    if (s.goalSec > 0 && sec >= s.goalSec && !s.goalHit && s.timer.since != null) { // meta de tempo atingida: avisa uma vez
      s.goalHit = true; ctx?.save?.(); ctx?.blip?.(true); ctx?.vibrate?.(); ctx?.toast?.(`Meta de ${mmss(s.goalSec)} atingida!`);
    }
  }));
  for (const e of ended) ctx?.timeUp?.(e.ei, e.si); // depois de varrer tudo: concluir a série mexe na lista
  return ended.length ? changed.filter((c) => !ended.some((e) => e.ei === c.ei && e.si === c.si)) : changed; // a série concluída já foi redesenhada com o tempo certo
}

/**
 * Ao tocar no ✓ da série: o cronômetro PARA (fecha o trecho em andamento) e devolve os segundos exatos até agora, para o
 * campo de tempo ficar com o valor certo antes de a série ser concluída. Sem cronômetro, devolve null.
 */
export function stopForDone(s, now = Date.now()) {
  if (!s?.timer) return null;
  const sec = s.timer.target ? Math.min(seconds(s.timer, now), s.timer.target) : seconds(s.timer, now); const segs = (s.timer.segs || []).map((x) => [...x]); // na regressiva vale o tempo feito, não o que faltava
  if (s.timer.since != null && segs.length && segs[segs.length - 1][1] == null) segs[segs.length - 1][1] = now;
  s.timer = { since: null, acc: elapsedMs(s.timer, now), segs }; s.r = sec; s.timerW = sec;
  return sec;
}

/** Texto de apoio do cronômetro: meta de tempo (faltam / atingida), estado e dica. */
function hintText(s, sec) {
  if (s.timer?.target) return isRunning(s) ? 'contando até zero: no bipe a série conclui e o descanso começa' : sec > 0 ? 'pausado' : 'tempo concluído';
  if (s.goalSec > 0) {
    if (!s.timer) return `Meta: ${mmss(s.goalSec)}. ▶ preenche os segundos sozinho`;
    return sec >= s.goalSec ? `Meta de ${mmss(s.goalSec)} atingida (+${mmss(sec - s.goalSec)})` : `${isRunning(s) ? 'Faltam' : 'Pausado, faltam'} ${mmss(s.goalSec - sec)} para a meta de ${mmss(s.goalSec)}`;
  }
  if (!s.timer && +s.r > 0) return `▶ conta ${mmss(+s.r)} até zero, com bipe no fim`;
  return s.timer ? (isRunning(s) ? 'contando: vira os segundos ao concluir' : 'pausado') : 'Cronômetro: ▶ preenche os segundos sozinho';
}

/** Dica curta dos exercícios com km (o relógio já está no campo de tempo): só a meta de tempo, quando existe. */
function kmHint(s, sec) {
  if (!(s.goalSec > 0) || !s.timer) return '';
  return sec >= s.goalSec ? `Meta de ${mmss(s.goalSec)} atingida (+${mmss(sec - s.goalSec)})` : `${isRunning(s) ? 'Faltam' : 'Pausado, faltam'} ${mmss(s.goalSec - sec)} para a meta de ${mmss(s.goalSec)}`;
}

const safeId = (ex) => String(ex?.id || '').replace(/[^\w-]/g, '');

/**
 * Célula do botão ÚNICO de iniciar dos exercícios com km (fica na linha da série, entre o km/tempo e o ✓): ▶ inicia (e, nos
 * exercícios ao ar livre, pergunta se liga o GPS), ❚❚ pausa, ▶ continua. O cronômetro conta dentro do próprio campo de tempo.
 * Para os outros exercícios devolve '' (sem coluna extra).
 */
export function startCell(ex, s, ei, si) {
  if (!ex?.km) return '';
  if (!s || s.done || s.skip) return '<span></span>';
  const run = isRunning(s); const label = run ? 'Pausar' : s.timer ? 'Continuar' : 'Iniciar o exercício';
  return `<button class="gobtn ${run ? 'run' : ''}" data-action="set-go" data-ei="${ei}" data-si="${si}" aria-label="${label}" title="${label}">${run ? '❚❚' : '▶'}</button>`;
}

/**
 * Embaixo da linha da série. Exercício de tempo SEM km (prancha...): o cronômetro completo (▶, tempo, dica). Exercício COM km:
 * só uma linha compacta com a meta de tempo, o ritmo ao vivo e o estado do GPS (o relógio está no campo de tempo).
 */
export function rowHtml(ex, s, ei, si, now = Date.now(), noBtn = false) { // noBtn: o ▶ já está na linha de campos (roda livre, 23/11/2026)
  if (!isTimed(ex) || !s || s.done || s.skip) return '';
  const run = isRunning(s); const sec = s.timer ? shown(s.timer, now) : 0;
  const goalHit = !s.timer?.target && s.goalSec > 0 && s.timer && sec >= s.goalSec;
  if (ex.km) {
    const canGps = GPS.canUse(ex) && GPS.available();
    const on = !!s.gps?.on; // botão de estado: ligado com cor, desligado cinza e opaco
    const link = canGps ? `<button class="gpschip ${on ? 'on' : 'off'}" data-action="set-gps" data-ei="${ei}" data-si="${si}" aria-pressed="${on}" aria-label="${on ? 'GPS ligado: toque para desligar' : 'GPS desligado: toque para ligar'}"><i></i>GPS ${on ? 'ligado' : 'desligado'}</button>` : '';
    return `<div class="crline ${run ? 'run' : ''} ${goalHit ? 'hit' : ''}" data-ei="${ei}" data-si="${si}" data-ex="${safeId(ex)}" data-km>
      ${link}<small class="muted" data-crh>${kmHint(s, sec)}</small><small class="crpace" data-pace></small>${canGps ? `<small class="crgps" data-gps>${GPS.statusText(s)}</small>` : ''}</div>`;
  }
  const label = run ? 'Pausar cronômetro' : s.timer ? 'Continuar cronômetro' : 'Iniciar cronômetro';
  return `<div class="cronorow ${run ? 'run' : ''} ${goalHit ? 'hit' : ''}" data-ei="${ei}" data-si="${si}" data-ex="${safeId(ex)}">
    ${noBtn ? '' : `<button class="crobtn" data-action="set-timer" data-ei="${ei}" data-si="${si}" aria-label="${label}" title="${label}">${run ? '❚❚' : '▶'}</button>`}
    ${noBtn ? '' : `<b class="num-d" data-crt data-ei="${ei}" data-si="${si}">${mmss(sec)}</b>`}
    <small class="muted" data-crh>${hintText(s, sec)}</small></div>`;
}

/** Atualiza na tela os segundos, a meta e o ritmo (sem refazer a tela e sem mexer no campo em edição). */
export function paint(changed, a = ctx?.st?.()?.active) {
  if (typeof document === 'undefined') return;
  for (const { ei, si, sec } of changed) {
    const inp = document.querySelector(`[data-f=r][data-ei="${ei}"][data-si="${si}"]`);
    if (inp && document.activeElement !== inp) inp.value = mmss(sec); // o relógio conta dentro do próprio campo de tempo (m:ss)
    document.querySelectorAll(`[data-crt][data-ei="${ei}"][data-si="${si}"]`).forEach((n) => { n.textContent = mmss(sec); });
    const s = a?.entries?.[ei]?.sets?.[si];
    if (s?.goalSec > 0) document.querySelectorAll(`.cronorow[data-ei="${ei}"][data-si="${si}"], .crline[data-ei="${ei}"][data-si="${si}"]`).forEach((row) => {
      row.classList.toggle('hit', sec >= s.goalSec); const h = row.querySelector('[data-crh]'); if (h) h.textContent = row.classList.contains('crline') ? kmHint(s, sec) : hintText(s, sec);
    });
  }
  // ritmo ou velocidade: lê o km digitado e os segundos do campo (a cada tick, só nas linhas com km)
  document.querySelectorAll('[data-km] [data-pace]').forEach((el) => {
    const row = el.closest('[data-km]'); const ei = row.dataset.ei; const si = row.dataset.si;
    const km = document.querySelector(`[data-f=km][data-ei="${ei}"][data-si="${si}"]`)?.value;
    const sec = parseSec(document.querySelector(`[data-f=r][data-ei="${ei}"][data-si="${si}"]`)?.value);
    const txt = paceText(row.dataset.ex, String(km).replace(',', '.'), sec);
    if (el.textContent !== txt) el.textContent = txt;
  });
  if (changed.length) ctx?.painted?.(changed); // a linha de texto, o campo e a roda acompanham o relógio (js/roda.js)
}

/** Começa o cronômetro da série e, se `gps`, arma o GPS. Com o treino pausado, o treino volta a contar junto (01/12/2026). */
function startSet(s, gps) {
  const a = ctx.st().active; if (a?.paused) ctx.retoma?.(a);
  if (!isRunning(s)) toggle(s); if (gps) GPS.arm(s, false); ctx.save(); ctx.rerender();
}

/**
 * ▶ do exercício com o treino pausado (pedido do André, 01/12/2026): o treino volta a contar. Se a pausa do treino tinha parado
 * este cronômetro, retomar já o põe para correr. Devolve true quando não falta mais nada (o cronômetro já está correndo).
 */
function retomaTreino(a, s) {
  if (!a?.paused || isRunning(s)) return false;
  ctx.retoma?.(a); return isRunning(s);
}

export const actions = {
  'set-timer'(b) {
    const a = ctx.st().active; const s = a?.entries[+b.dataset.ei]?.sets[+b.dataset.si]; if (!s || s.done) return;
    if (!retomaTreino(a, s)) toggle(s, Date.now(), !a.wod); ctx.save(); ctx.rerender(); // fora do Wod: contagem regressiva a partir do tempo configurado
  },
  /** Botão único dos exercícios com km: inicia (perguntando do GPS, ao ar livre), pausa ou continua. */
  'set-go'(b) {
    const a = ctx.st().active; const en = a?.entries[+b.dataset.ei]; const s = en?.sets[+b.dataset.si]; if (!s || s.done) return;
    if (s.timer) { if (!retomaTreino(a, s)) toggle(s); ctx.save(); ctx.rerender(); return; } // já começou: pausa ou continua
    const ex = BY_ID[en.ex];
    if (GPS.canUse(ex) && GPS.available() && !s.gps?.on) { // primeira vez, ao ar livre: pergunta se liga o GPS
      const esc = ctx.esc || ((x) => x); const at = `data-ei="${b.dataset.ei}" data-si="${b.dataset.si}"`;
      ctx.openModal(`<h2>Ligar o GPS?</h2>
        <p class="hint">Medir a distância de <b>${esc(ex.nome)}</b> pelo GPS? ${GPS.nativeAvailable() ? 'Pode apagar a tela e guardar o celular no bolso: aparece uma notificação fixa enquanto mede.' : 'Só mede com o app na frente e a tela acesa.'} Sem o GPS, você digita os km no fim.</p>
        <div class="row gap2"><button class="btn primary grow" data-action="go-gps" ${at} data-gps="1">Ligar GPS e iniciar</button><button class="btn outline grow" data-action="go-gps" ${at} data-gps="0">Iniciar sem GPS</button></div>`);
      return;
    }
    startSet(s, false);
  },
  /** Resposta da pergunta do GPS: inicia o exercício com ou sem GPS. */
  'go-gps'(b) {
    ctx.closeModal?.();
    const a = ctx.st().active; const s = a?.entries[+b.dataset.ei]?.sets[+b.dataset.si]; if (!s || s.done || s.timer) return;
    startSet(s, b.dataset.gps === '1');
  },
};
