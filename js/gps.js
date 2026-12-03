// GPS ao ar livre (fase 3 do "Cardio por tempo", pedido do André em 14/11/2026): mede os km da corrida, caminhada, trilha, bike
// e patinação enquanto o cronômetro da série está rodando, no lugar de digitar a distância no fim.
//
// Como funciona: o botão "GPS" do cronômetro arma a medição na série (`s.gps = { on, m, acc, st }`, m = metros). Enquanto o
// cronômetro corre, cada posição nova de `navigator.geolocation.watchPosition` soma a distância (fórmula de haversine) a `m` e
// escreve os km (`s.km`, 2 casas) no campo "km" da série, que fica só de leitura enquanto o GPS está ligado (desligue o GPS
// para corrigir à mão). Com o cronômetro pausado, nada é somado. Ao concluir a série (✓), o GPS some e os km ficam, como se
// tivessem sido digitados; histórico, recordes, placar e XP não mudam.
//
// Dois modos (o app escolhe sozinho):
//  - SEGUNDO PLANO (APK com o plugin nativo próprio `AcadGps`, contrato em docs/gps-nativo.md): um serviço em primeiro plano do
//    Android guarda as posições mesmo com a tela apagada e o celular no bolso. O JS pergunta (`poll`) a cada ~1 s com a tela
//    acesa e, ao acordar, recebe o que ficou guardado; cada posição só soma distância se o instante dela caiu num trecho em que
//    o cronômetro estava rodando (`timer.segs`, ver cronometro.js). Sem biblioteca de terceiro.
//  - WEBVIEW (navegador, ou APK sem o plugin): `navigator.geolocation`, só com o app na frente e a tela acesa.
// Exige permissão de localização no aparelho: se ela for negada, o GPS desliga, o app avisa "digite os km à mão" e a distância
// volta a ser digitada. Esteira, bicicleta ergométrica, remo e elíptico (dentro de casa) não têm o botão. No APK precisa das
// permissões de localização no AndroidManifest.xml (e, no modo segundo plano, das do serviço: ver docs/gps-nativo.md).
//
// Filtros (para o GPS não inventar quilômetros): ignora posição com precisão pior que 35 m, saltos acima de 8 m/s (corrida e
// caminhada) ou 20 m/s (bike, patinação), e passos menores que 3 m (tremida parado).

import { BY_ID } from './data.js';
import * as RT from './rotas.js';

let ctx = null; // { st(), save(), rerender(), toast(msg), blip(high), vibrate() }
export const init = (c) => { ctx = c; };

const R = 6371000;
export const LIMITS = { maxAcc: 35, minStep: 3, maxSpeedRun: 8, maxSpeedFast: 20, resetGap: 20 };
const rad = (d) => (d * Math.PI) / 180;

/** Distância em metros entre dois pontos { lat, lon } (haversine). */
export function haversine(a, b) {
  const dLat = rad(b.lat - a.lat); const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Bicicleta, patinação e outros rápidos aceitam até 20 m/s; corrida, caminhada e trilha, 8 m/s. */
export const maxSpeedFor = (exId) => (/Bicycl|Bike|Skating/i.test(String(exId || '')) ? LIMITS.maxSpeedFast : LIMITS.maxSpeedRun);

/** Exercício com distância feito ao ar livre (sem esteira, bicicleta ergométrica/reclinada, remo e elíptico). */
export const canUse = (ex) => !!ex?.km && !/Treadmill|Stationary|Recumbent|Elliptical|Rowing/i.test(String(ex.id || ''));

/**
 * Uma posição nova: { add: metros a somar, point: novo ponto de referência (ou o anterior), why: motivo se foi ignorada }.
 * `prev` = último ponto aceito { lat, lon, t }; `fix` = { lat, lon, acc, t (ms) }.
 */
export function accept(prev, fix, maxSpeed = LIMITS.maxSpeedRun) {
  if (!fix || !Number.isFinite(fix.lat) || !Number.isFinite(fix.lon)) return { add: 0, point: prev || null, why: 'invalid' };
  if (fix.acc > LIMITS.maxAcc) return { add: 0, point: prev || null, why: 'weak' };
  const point = { lat: fix.lat, lon: fix.lon, t: fix.t };
  if (!prev) return { add: 0, point };
  const d = haversine(prev, fix); const dt = Math.max(0.001, (fix.t - prev.t) / 1000);
  if (d < LIMITS.minStep) return { add: 0, point: prev, why: 'still' };
  if (d / dt > maxSpeed) return dt > LIMITS.resetGap ? { add: 0, point, why: 'reset' } : { add: 0, point: prev, why: 'jump' };
  return { add: d, point };
}

const kmOf = (m) => Math.round(m / 10) / 100; // metros -> km com 2 casas
const kmText = (v) => `${v}`.replace('.', ',');
const running = (s) => s?.timer?.since != null;

/**
 * O instante `t` (ms) caiu num trecho em que o cronômetro da série estava rodando? O cronômetro guarda os trechos em
 * `timer.segs = [[de, até | null], ...]`; sem eles (treino salvo por uma versão antiga), vale se está rodando agora.
 */
export function inRun(s, t) {
  const segs = s?.timer?.segs;
  if (!Array.isArray(segs)) return running(s);
  return segs.some(([de, ate]) => t >= de && (ate == null || t <= ate));
}

/** Texto de estado do GPS na linha do cronômetro. */
export function statusText(s) {
  const g = s?.gps; if (!g?.on) return '';
  const label = g.mode === 'native' ? 'GPS em segundo plano' : 'GPS';
  if (g.st === 'denied') return 'GPS sem permissão';
  if (!g.fix) return running(s) ? `${label}: procurando sinal…` : 'GPS ligado: ▶ para medir';
  const acc = g.acc ? ` · ±${Math.round(g.acc)} m` : '';
  return `${g.st === 'weak' ? `${label}: sinal fraco` : label} ${kmText(kmOf(g.m || 0))} km${acc}${running(s) ? '' : ' (pausado)'}`;
}

/** HTML do botão de GPS (só exercício ao ar livre e aparelho com localização). */
export function buttonHtml(ex, s, ei, si) {
  if (!canUse(ex) || !available() || s?.done) return '';
  const on = !!s?.gps?.on;
  return `<button class="gpsbtn ${on ? 'on' : ''}" data-action="set-gps" data-ei="${ei}" data-si="${si}" aria-pressed="${on}" aria-label="${on ? 'Desligar GPS' : 'Ligar GPS'}" title="${on ? 'Desligar GPS' : 'Medir a distância pelo GPS'}">GPS</button>`;
}

/* ---------- plugin nativo AcadGps (segundo plano) ---------- */

/** APK com o bridge do Capacitor: chama o plugin próprio `AcadGps` por nativePromise (o app não usa o pacote JS do Capacitor). */
/** No iPhone o plugin não existe e a ponte do iOS nunca responde a plugin ausente: lá vale só o GPS do WebView (tela acesa). */
export const nativeAvailable = () => { const c = globalThis.Capacitor; return !!(c?.isNativePlatform?.() && typeof c.nativePromise === 'function' && c.getPlatform?.() !== 'ios'); };
const callNative = (method, opts) => {
  try { return globalThis.Capacitor.nativePromise('AcadGps', method, opts || {}); } catch (e) { return Promise.reject(e); }
};
/** O aparelho pode medir: plugin nativo (APK) ou API de localização do WebView. */
export const available = () => nativeAvailable() || (typeof navigator !== 'undefined' && !!navigator.geolocation);

let mode = null; // 'native' | 'web' | null (nada ligado)
let starting = false; let polling = false; let lastPoll = 0; let watchId = null;
const prevPt = new WeakMap(); // último ponto aceito por série (não é guardado)

const activeSets = (a) => (a?.entries || []).flatMap((en, ei) => en.sets.map((s, si) => ({ en, ei, si, s }))).filter((x) => x.s.gps?.on && !x.s.done);
const setMode = (m) => { mode = m; for (const x of activeSets(ctx?.st?.().active)) x.s.gps.mode = m; };

function writeKm(ei, si, km) {
  if (typeof document === 'undefined') return;
  const inp = document.querySelector(`[data-f=km][data-ei="${ei}"][data-si="${si}"]`); if (inp) inp.value = String(km).replace('.', ','); // mesmo formato do campo (vírgula)
}

/** Uma posição entra na série `x`: soma a distância se o cronômetro estava rodando em `segT` e ela passa nos filtros. */
function ingest(a, x, fix, segT) {
  const g = x.s.gps; g.fix = true; g.acc = fix.acc; if (g.st !== 'denied') g.st = fix.acc > LIMITS.maxAcc ? 'weak' : 'ok';
  g.after = Math.max(g.after || 0, fix.t);
  if (!inRun(x.s, segT)) { prevPt.delete(x.s); return; } // cronômetro pausado: não soma e recomeça a referência ao voltar
  const prev = prevPt.get(x.s);
  const r = accept(prev, fix, maxSpeedFor(a.entries[x.ei].ex)); prevPt.set(x.s, r.point);
  if (r.point && r.point !== prev) { // rota para o GPX: só no aparelho (js/rotas.js); trecho novo depois de pausa ou de um salto
    const ex = BY_ID[a.entries[x.ei].ex];
    RT.addPoint(a.id, `${x.ei}.${x.si}`, { ex: ex?.id, name: ex?.nome }, { lat: fix.lat, lon: fix.lon, t: fix.t, alt: fix.alt }, !prev || r.why === 'reset');
  }
  if (r.add > 0) {
    g.m = (g.m || 0) + r.add; x.s.km = kmOf(g.m); g.w = x.s.km; writeKm(x.ei, x.si, x.s.km);
    if (x.s.goalKm > 0 && x.s.km >= x.s.goalKm && !x.s.goalKmHit) { x.s.goalKmHit = true; ctx?.blip?.(true); ctx?.vibrate?.(); ctx?.toast?.(`Meta de ${kmText(x.s.goalKm)} km atingida!`); }
  }
}

/** Uma posição chegou do WebView (modo navegador). */
export function onFix(a, pos, now = Date.now()) {
  const fix = { lat: pos.coords.latitude, lon: pos.coords.longitude, acc: pos.coords.accuracy, t: Number.isFinite(pos.timestamp) ? pos.timestamp : now, alt: Number.isFinite(pos.coords.altitude) ? pos.coords.altitude : undefined };
  for (const x of activeSets(a)) ingest(a, x, fix, now); // no WebView a posição chega na hora: vale o estado do cronômetro agora
  ctx?.save?.();
}

/** Desliga o GPS de todas as séries armadas, para a leitura e avisa. */
function disarmAll(msg) {
  for (const x of activeSets(ctx?.st?.().active)) { delete x.s.gps; prevPt.delete(x.s); }
  stopWatch(); ctx?.save?.(); ctx?.rerender?.(); if (msg) ctx?.toast?.(msg);
}

/** Erro do aparelho: permissão negada desliga o GPS e volta a digitar os km; sem sinal só mostra "sinal fraco". */
export function onError(a, err) {
  const sets = activeSets(a);
  if (err?.code === 1) { // PERMISSION_DENIED
    disarmAll('Permissão de localização negada: o GPS foi desligado. Digite os km à mão (ou permita a localização para o Ascent Fitness nos ajustes do aparelho).');
    return;
  }
  for (const x of sets) { x.s.gps.st = 'weak'; x.s.gps.fix = false; }
}

function startWeb() {
  if (watchId != null || typeof navigator === 'undefined' || !navigator.geolocation) return;
  try {
    watchId = navigator.geolocation.watchPosition((pos) => onFix(ctx.st().active, pos), (err) => onError(ctx.st().active, err), { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
    setMode('web');
  } catch { watchId = null; }
}

function startNative() {
  starting = true;
  return callNative('start', { title: 'Ascent Fitness', text: 'Medindo o seu treino pelo GPS' }).then(() => {
    setMode('native'); lastPoll = 0;
    if (!activeSets(ctx.st().active).length) stopWatch(); // o GPS foi desligado enquanto o serviço subia
  }).catch((err) => {
    const code = String(err?.code || ''); const msg = String(err?.message || err || '');
    if (code === 'NOT_AUTHORIZED' || /NOT_AUTHORIZED|denied|negad/i.test(msg)) onError(ctx.st().active, { code: 1 });
    else if (code === 'LOCATION_OFF' || /LOCATION_OFF/i.test(msg)) disarmAll('Ligue a localização do aparelho para usar o GPS. Você pode digitar os km à mão.');
    else startWeb(); // plugin ausente (APK antigo) ou outro erro: GPS do WebView, só com a tela acesa
  }).finally(() => { starting = false; });
}

function startWatch() {
  if (mode || starting) return;
  if (nativeAvailable()) startNative(); else startWeb();
}

function stopWatch() {
  if (mode === 'native') callNative('stop').catch(() => {});
  if (watchId != null) { try { navigator.geolocation.clearWatch(watchId); } catch { /* sem API */ } watchId = null; }
  mode = null;
}

/** Modo segundo plano: pergunta ao serviço as posições novas (a cada ~1 s; repete na hora se vier um lote cheio). */
function pollNative(a, now) {
  if (mode !== 'native' || polling || now - lastPoll < 1000) return Promise.resolve();
  const act = activeSets(a); if (!act.length) return Promise.resolve();
  polling = true; lastPoll = now;
  const after = Math.min(...act.map((x) => x.s.gps.after || x.s.gps.from || 0));
  return callNative('poll', { after }).then((r) => {
    const active = ctx.st().active; const cur = activeSets(active);
    for (const f of r?.fixes || []) {
      const fix = { lat: +f.lat, lon: +f.lon, acc: +f.acc, t: +f.t, alt: f.alt != null && Number.isFinite(+f.alt) ? +f.alt : undefined };
      for (const x of cur) if (fix.t > (x.s.gps.after || 0) && fix.t >= (x.s.gps.from || 0)) ingest(active, x, fix, fix.t);
    }
    if (r && r.running === false && cur.length) { // o serviço morreu (app fechado ou sistema): não dá para continuar medindo
      for (const x of cur) { delete x.s.gps; prevPt.delete(x.s); } mode = null;
      ctx.rerender?.(); ctx.toast?.('O GPS parou (o app foi fechado ou o sistema encerrou a medição). Digite os km que faltam.');
    }
    ctx.save?.();
    if ((r?.fixes?.length || 0) >= 5000) lastPoll = 0;
  }).catch(() => {}).finally(() => { polling = false; });
}

/**
 * A cada 250 ms: liga ou desliga a leitura do GPS conforme as séries armadas, busca as posições do serviço (modo segundo
 * plano), limpa as séries concluídas e trava o campo km. Chamada também sem treino (`a` nulo) para desligar tudo.
 */
export function sync(a, now = Date.now()) {
  if (!ctx) return undefined;
  for (const en of a?.entries || []) for (const s of en.sets) if (s.done && s.gps) { delete s.gps; delete s.goalKmHit; }
  const act = activeSets(a);
  if (act.length) startWatch(); else { if (mode) stopWatch(); RT.flush(now); } // sem GPS armado: grava a rota pendente no aparelho
  const p = act.length ? pollNative(a, now) : undefined;
  if (typeof document !== 'undefined') {
    document.querySelectorAll('.cronorow [data-gps], .crline [data-gps]').forEach((el) => { // texto de estado do GPS em cada linha
      const row = el.closest('.cronorow, .crline'); const t = statusText(a?.entries?.[+row.dataset.ei]?.sets?.[+row.dataset.si]);
      if (el.textContent !== t) el.textContent = t;
    });
    for (const x of act) { const inp = document.querySelector(`[data-f=km][data-ei="${x.ei}"][data-si="${x.si}"]`); if (inp && !inp.readOnly) inp.readOnly = true; }
  }
  return p;
}

/** Arma o GPS na série (km já digitados viram o ponto de partida). `notify`: avisa com um toast (padrão). */
export function arm(s, notify = true) {
  if (!s || s.done || !available()) return false;
  s.gps = { on: true, m: (+s.km > 0 ? Math.round(+s.km * 1000) : 0), fix: false, st: 'search', from: Date.now() };
  if (notify) ctx?.toast?.(nativeAvailable() ? 'GPS ligado: toque em ▶ no cronômetro para medir. Pode apagar a tela e guardar o celular no bolso.' : 'GPS ligado: toque em ▶ no cronômetro para medir. Só mede com o app na frente e a tela acesa.');
  return true;
}

export const actions = {
  'set-gps'(b) {
    const a = ctx.st().active; const s = a?.entries[+b.dataset.ei]?.sets[+b.dataset.si]; if (!s || s.done) return;
    if (s.gps?.on) { delete s.gps; prevPt.delete(s); ctx.save(); ctx.rerender(); return; }
    if (!available()) { ctx.toast('Este aparelho não tem localização.'); return; }
    arm(s); ctx.save(); ctx.rerender();
  },
};

/** Só para os testes: volta o estado interno do módulo ao início. */
export function _reset() { mode = null; starting = false; polling = false; lastPoll = 0; watchId = null; }
