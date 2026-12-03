// Rota do treino em GPX (pedido do André, 16/11/2026): funções puras para montar o arquivo, medir a rota e desenhar uma prévia.
//
// Uma "rota" é { blocks: [{ ex, name, segs: [ [ [lat, lon, t, alt?], ... ], ... ] }] }: um bloco por série com GPS e um trecho
// (`seg`) por vez em que o cronômetro rodou sem interrupção (pausas separam os trechos). `t` em segundos desde 1970. Quem grava
// e guarda os pontos é js/rotas.js; aqui só se transforma. Nada sai do aparelho sem o toque em "Exportar GPX".
import { haversine } from './gps.js';

const esc = (v) => String(v ?? '').replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]);
const iso = (sec) => new Date(sec * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
const fix5 = (v) => (Math.round(v * 1e5) / 1e5).toFixed(5);

/** Quantidade de pontos da rota. */
export const countPoints = (route) => (route?.blocks || []).reduce((n, b) => n + (b.segs || []).reduce((m, s) => m + s.length, 0), 0);

/** Distância total (metros) somando os passos dentro de cada trecho (não liga um trecho ao seguinte). */
export function distanceM(route) {
  let d = 0;
  for (const b of route?.blocks || []) for (const seg of b.segs || []) for (let i = 1; i < seg.length; i++) d += haversine({ lat: seg[i - 1][0], lon: seg[i - 1][1] }, { lat: seg[i][0], lon: seg[i][1] });
  return d;
}

/** Primeiro e último instante da rota (segundos), ou null. */
export function timeSpan(route) {
  let a = Infinity; let z = -Infinity;
  for (const b of route?.blocks || []) for (const seg of b.segs || []) for (const p of seg) { if (p[2] < a) a = p[2]; if (p[2] > z) z = p[2]; }
  return a === Infinity ? null : { from: a, to: z };
}

/**
 * Arquivo GPX 1.1. `info.name` = nome do treino; `info.time` = instante do treino (ms) para o metadado. Um <trk> por bloco
 * (nome do exercício), um <trkseg> por trecho. Altitude (<ele>) só quando o aparelho informou.
 */
export function buildGpx(route, info = {}) {
  const span = timeSpan(route);
  const meta = `<metadata><name>${esc(info.name || 'Treino Ascent Fitness')}</name>${span || info.time ? `<time>${iso(span ? span.from : info.time / 1000)}</time>` : ''}</metadata>`;
  const trks = (route?.blocks || []).filter((b) => (b.segs || []).some((s) => s.length)).map((b) => {
    const segs = b.segs.filter((s) => s.length).map((seg) => `    <trkseg>\n${seg.map((p) => `      <trkpt lat="${fix5(p[0])}" lon="${fix5(p[1])}">${Number.isFinite(p[3]) ? `<ele>${(Math.round(p[3] * 10) / 10).toFixed(1)}</ele>` : ''}<time>${iso(p[2])}</time></trkpt>`).join('\n')}\n    </trkseg>`).join('\n');
    return `  <trk>\n    <name>${esc(b.name || b.ex || 'Exercício')}</name>\n${segs}\n  </trk>`;
  }).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="ASCENT" xmlns="http://www.topografix.com/GPX/1/1">\n  ${meta}\n${trks}\n</gpx>\n`;
}

/** Nome do arquivo: "treino-2026-11-16-ciclismo.gpx" (só letras, números e hífen). */
export function fileName(info = {}) {
  const d = new Date(info.time || Date.now());
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const slug = String(info.name || 'rota').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);
  return `${slug || 'rota'}-${day}.gpx`;
}

/**
 * Prévia da rota para um SVG de `w` × `h`: devolve [{ points: "x,y x,y ..." }] por trecho (projeção simples com a correção do
 * cosseno da latitude, norte para cima) e os pontos de partida e chegada. Sem mapa de fundo: nada é pedido à internet.
 */
export function preview(route, w = 300, h = 160, pad = 10) {
  const all = []; for (const b of route?.blocks || []) for (const seg of b.segs || []) for (const p of seg) all.push(p);
  if (all.length < 2) return null;
  const lat0 = all.reduce((s, p) => s + p[0], 0) / all.length; const k = Math.cos((lat0 * Math.PI) / 180);
  const xs = all.map((p) => p[1] * k); const ys = all.map((p) => -p[0]);
  const x0 = Math.min(...xs); const x1 = Math.max(...xs); const y0 = Math.min(...ys); const y1 = Math.max(...ys);
  const sx = x1 - x0 || 1e-9; const sy = y1 - y0 || 1e-9; const scale = Math.min((w - 2 * pad) / sx, (h - 2 * pad) / sy);
  const ox = (w - sx * scale) / 2; const oy = (h - sy * scale) / 2;
  const proj = (p) => [Math.round((ox + (p[1] * k - x0) * scale) * 10) / 10, Math.round((oy + (-p[0] - y0) * scale) * 10) / 10];
  const lines = []; for (const b of route.blocks) for (const seg of b.segs || []) if (seg.length > 1) lines.push({ points: seg.map((p) => proj(p).join(',')).join(' ') });
  return { w, h, lines, start: proj(all[0]), end: proj(all[all.length - 1]) };
}
