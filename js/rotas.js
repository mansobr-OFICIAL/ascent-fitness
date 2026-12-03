// Rotas gravadas pelo GPS (pedido do André, 16/11/2026). Os pontos de cada treino ficam SÓ neste aparelho, numa chave própria do
// localStorage (`academinha.rotas`), separada do resto dos dados: não vão para o repositório nem para o backup do app, e só
// saem do aparelho se o André tocar em "Exportar GPX" (js/gpx.js). Nada é enviado à internet.
//
// Formato: { [idDoTreino]: { v: 1, blocks: { "<exercício>.<série>": { ex, name, segs: [ [ [lat, lon, t, alt?], ... ], ... ] } } } }
// O id do treino é o do treino em andamento, que vira o id da sessão salva. Ao gravar, os pontos são "afinados": só entra um
// ponto novo se andou pelo menos 5 m ou passaram 10 s (uns 20 a 40 KB por hora). Limites: 20000 pontos por treino e 40 treinos
// (os mais antigos saem primeiro). Excluir o treino ou descartá-lo apaga a rota.

const KEY = 'academinha.rotas';
export const LIMITS = { minStepM: 5, minGapS: 10, maxPoints: 20000, maxRoutes: 40, flushMs: 5000 };

let mem = null; // cópia em memória (carregada na primeira vez)
let dirty = false; let lastFlush = 0;

const ls = () => { try { return globalThis.localStorage || null; } catch { return null; } };
function load() {
  if (mem) return mem;
  try { const raw = ls()?.getItem(KEY); mem = raw ? JSON.parse(raw) : {}; } catch { mem = {}; }
  if (!mem || typeof mem !== 'object') mem = {};
  return mem;
}

/** Grava no localStorage (limita o total e ignora o erro de espaço cheio). */
export function flush(now = Date.now()) {
  if (!dirty) return;
  const all = load(); const ids = Object.keys(all);
  if (ids.length > LIMITS.maxRoutes) for (const id of ids.slice(0, ids.length - LIMITS.maxRoutes)) delete all[id]; // as mais antigas (ordem de criação)
  try { ls()?.setItem(KEY, JSON.stringify(all)); dirty = false; lastFlush = now; } catch { /* sem espaço: a rota continua só na memória */ }
}

const pointsOf = (r) => Object.values(r.blocks).reduce((n, b) => n + b.segs.reduce((m, s) => m + s.length, 0), 0);
const hav = (a, b) => { // metros entre [lat, lon, ...] (haversine curto, só para afinar)
  const R = 6371000; const rad = Math.PI / 180; const dLat = (b[0] - a[0]) * rad; const dLon = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
};

/**
 * Acrescenta um ponto à rota do treino `wid`, bloco `key` ("ei.si"). `pt` = { lat, lon, t (ms), alt? }. `newSeg` abre um trecho
 * novo (depois de pausa ou salto). Devolve true se o ponto entrou (não entra se muito perto do anterior e recente).
 */
export function addPoint(wid, key, meta, pt, newSeg = false, now = Date.now()) {
  if (!wid || !Number.isFinite(pt?.lat) || !Number.isFinite(pt?.lon)) return false;
  const all = load(); const r = all[wid] || (all[wid] = { v: 1, blocks: {} });
  if (pointsOf(r) >= LIMITS.maxPoints) return false;
  const b = r.blocks[key] || (r.blocks[key] = { ex: meta?.ex, name: meta?.name, segs: [] });
  if (newSeg || !b.segs.length) b.segs.push([]);
  const seg = b.segs[b.segs.length - 1]; const last = seg[seg.length - 1];
  const t = Math.round(pt.t / 1000); const p = [Math.round(pt.lat * 1e5) / 1e5, Math.round(pt.lon * 1e5) / 1e5, t];
  if (Number.isFinite(pt.alt)) p.push(Math.round(pt.alt * 10) / 10);
  if (last && hav(last, p) < LIMITS.minStepM && t - last[2] < LIMITS.minGapS) return false;
  seg.push(p); dirty = true;
  if (now - lastFlush >= LIMITS.flushMs) flush(now);
  return true;
}

/** O trecho atual do bloco termina (cronômetro pausado): o próximo ponto abre um trecho novo. */
export function breakSeg(wid, key) {
  const b = load()[wid]?.blocks?.[key]; if (!b || !b.segs.length) return;
  if (b.segs[b.segs.length - 1].length) b.segs.push([]);
}

/** Rota do treino, só com blocos que têm pontos (ou null). */
export function get(wid) {
  const r = load()[wid]; if (!r) return null;
  const blocks = Object.entries(r.blocks || {}).map(([key, b]) => ({ key, ex: b.ex, name: b.name, segs: (b.segs || []).filter((s) => s.length) })).filter((b) => b.segs.length);
  return blocks.length ? { blocks, ...(r.vista ? { vista: { ...r.vista } } : {}) } : null;
}
export const has = (wid) => !!get(wid);

/**
 * Zoom, centro e mapa (Mapa ou Satélite) que a pessoa deixou no mapa em tela cheia (js/mapaviva.js): { lat, lon, z, w, h, estilo },
 * com w × h o tamanho da tela dela. O Compartilhar usa esta vista (js/mapa.js vistaDe). null apaga (volta ao enquadramento).
 */
export function setVista(wid, v) {
  const r = load()[wid]; if (!r) return;
  if (v && [v.lat, v.lon, v.z, v.w, v.h].every(Number.isFinite)) r.vista = { lat: v.lat, lon: v.lon, z: v.z, w: v.w, h: v.h, estilo: v.estilo === 'sat' ? 'sat' : 'dark' };
  else delete r.vista;
  dirty = true; flush();
}

export function remove(wid) { const all = load(); if (all[wid]) { delete all[wid]; dirty = true; flush(); } }

/** Apaga as rotas de treinos que não existem mais (nem salvos nem em andamento). */
export function purge(validIds) {
  const ok = new Set(validIds); const all = load(); let n = 0;
  for (const id of Object.keys(all)) if (!ok.has(id)) { delete all[id]; n++; }
  if (n) { dirty = true; flush(); }
  return n;
}

/** Só para os testes: zera a memória (e opcionalmente a chave). */
export function _reset(clearStorage = false) { mem = null; dirty = false; lastFlush = 0; if (clearStorage) { try { ls()?.removeItem(KEY); } catch { /* sem localStorage */ } } }
