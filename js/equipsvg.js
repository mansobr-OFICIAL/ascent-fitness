// Desenhos de equipamento (pedido do André, 16/11/2026: "o app bem mais gráfico"): anilhas, barra montada, halter,
// pilha de pinos e os ícones de "Meu equipamento". SVG feito à mão, sem biblioteca. Funções puras (só devolvem texto),
// e cada desenho leva role="img" + aria-label com os números, para leitor de tela e para quem quer o valor exato.

const fk = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Cores das anilhas de competição: 25 vermelha, 20 azul, 15 amarela, 10 verde, 5 branca; as pequenas repetem o ciclo.
const COLORS = { 25: '#d83a34', 20: '#2d6cdf', 15: '#f2c230', 10: '#2fa15a', 5: '#eceff1', 2.5: '#d83a34', 2: '#2d6cdf', 1.5: '#f2c230', 1.25: '#a7afb6', 1: '#2fa15a', 0.5: '#eceff1' };
export const plateColor = (w) => COLORS[w] || '#7d8790';
const LIGHT = new Set(['#eceff1', '#f2c230', '#a7afb6']);
const inkOn = (c) => (LIGHT.has(c) ? '#15171a' : '#ffffff');
/** Diâmetro relativo (1 = disco cheio, como as anilhas olímpicas de 10 kg para cima). */
export const plateDiam = (w) => (w >= 10 ? 1 : w >= 5 ? 0.68 : w >= 2.5 ? 0.54 : w >= 1.25 ? 0.46 : 0.4);
/** Espessura relativa da anilha vista de lado. */
const plateThick = (w) => Math.max(4, Math.min(15, 3 + w * 0.48));

/** Anilha vista de frente, com o peso escrito nela. */
export function plateFace(w, size = 56) {
  const c = plateColor(w); const ink = inkOn(c);
  const r = 26 * (0.6 + 0.4 * plateDiam(w));
  const fs = Math.max(8, Math.round(r * 0.5));
  return `<svg class="eqsvg plateface" viewBox="0 0 56 56" width="${size}" height="${size}" role="img" aria-label="Anilha de ${fk(w)} kg">`
    + `<circle cx="28" cy="28" r="${r.toFixed(1)}" fill="${c}" stroke="rgba(0,0,0,.4)" stroke-width="1.2"/>`
    + `<circle cx="28" cy="28" r="${(r * 0.8).toFixed(1)}" fill="none" stroke="${ink}" stroke-opacity=".28" stroke-width="1"/>`
    + `<circle cx="28" cy="28" r="3.2" fill="#25282c" stroke="#c9ced3" stroke-width="1.3"/>`
    + `<text x="28" y="22.6" text-anchor="middle" font-size="${fs}" font-weight="800" fill="${ink}" font-family="Barlow Condensed, Inter, sans-serif">${fk(w)}</text>`
    + `<text x="28" y="${(32.4 + Math.max(6, Math.round(fs * 0.55))).toFixed(1)}" text-anchor="middle" font-size="${Math.max(6, Math.round(fs * 0.55))}" font-weight="700" fill="${ink}" fill-opacity=".8" font-family="Inter, sans-serif">kg</text></svg>`;
}

/**
 * Barra vista de lado com as anilhas de cada lado (a mais pesada por dentro).
 * `perSide`: pesos de UM lado, em qualquer ordem. `bar`: peso da barra (só para o rótulo).
 */
export function barbellSvg(perSide, bar = 20, { label } = {}) {
  const list = [...perSide].sort((a, b) => b - a);
  const W = 320; const H = 110; const cy = 55; const sleeve = 60; // espaço útil de cada ponta
  const raw = list.reduce((n, w) => n + plateThick(w) + 1, 0);
  const k = raw > sleeve ? sleeve / raw : 1; // muita anilha: afina todas para caber na ponta
  let xr = 258; let xl = 62; let plates = '';
  for (const w of list) {
    const t = plateThick(w) * k; const h = 92 * plateDiam(w); const c = plateColor(w);
    const rect = (x) => `<rect x="${x.toFixed(1)}" y="${(cy - h / 2).toFixed(1)}" width="${t.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(2, t / 3).toFixed(1)}" fill="${c}" stroke="rgba(0,0,0,.45)" stroke-width=".8"/>`;
    plates += rect(xr) + rect(xl - t);
    xr += t + k; xl -= t + k;
  }
  const total = bar + 2 * list.reduce((n, w) => n + w, 0);
  const aria = label || (list.length ? `Barra de ${fk(bar)} kg com ${list.map(fk).join(' + ')} kg de cada lado: ${fk(total)} kg` : `Barra de ${fk(bar)} kg sem anilhas`);
  return `<svg class="eqsvg barbell" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(aria)}">`
    + `<rect x="66" y="${cy - 2.5}" width="188" height="5" rx="2" fill="#9aa1a8"/>`
    + `<rect x="100" y="${cy - 2.5}" width="40" height="5" fill="#80878e"/><rect x="180" y="${cy - 2.5}" width="40" height="5" fill="#80878e"/>`
    + `<rect x="2" y="${cy - 5}" width="62" height="10" rx="2" fill="#c3c9ce"/><rect x="256" y="${cy - 5}" width="62" height="10" rx="2" fill="#c3c9ce"/>`
    + `<rect x="62" y="${cy - 10}" width="6" height="20" rx="1.5" fill="#6d747b"/><rect x="252" y="${cy - 10}" width="6" height="20" rx="1.5" fill="#6d747b"/>`
    + plates + '</svg>';
}

/** Barra sem anilhas, com o comprimento proporcional ao tipo (para escolher o peso da barra). */
export function barOnly(kg) {
  const len = kg >= 20 ? 1 : kg >= 15 ? 0.86 : 0.62;
  const w = 100 * len; const x0 = (100 - w) / 2;
  return `<svg class="eqsvg baronly" viewBox="0 0 100 24" role="img" aria-label="Barra de ${fk(kg)} kg">`
    + `<rect x="${(x0 + w * 0.22).toFixed(1)}" y="10.5" width="${(w * 0.56).toFixed(1)}" height="3" rx="1.5" fill="currentColor" opacity=".75"/>`
    + `<rect x="${x0.toFixed(1)}" y="9" width="${(w * 0.2).toFixed(1)}" height="6" rx="1.5" fill="currentColor"/>`
    + `<rect x="${(x0 + w * 0.8).toFixed(1)}" y="9" width="${(w * 0.2).toFixed(1)}" height="6" rx="1.5" fill="currentColor"/>`
    + `<rect x="${(x0 + w * 0.2).toFixed(1)}" y="6" width="2.5" height="12" rx="1" fill="currentColor"/>`
    + `<rect x="${(x0 + w * 0.8 - 2.5).toFixed(1)}" y="6" width="2.5" height="12" rx="1" fill="currentColor"/></svg>`;
}

/** Peso do pino n (1 = primeira chapa), igual à conta do treino: 1ª chapa + (n − 1) × kg por chapa. */
export const pinKgAt = (n, kg, first) => (first > 0 ? first : kg) + (n - 1) * kg;

/**
 * Pilha de chapas de máquina, com o número do pino à esquerda e o peso acumulado em cada chapa.
 * `sel`: pino escolhido (a parte de cima fica destacada, como as chapas que sobem). Sem `kg`, mostra só os números.
 */
export function pinStackSvg({ kg, first, n = 8, sel = 0 } = {}) {
  const rowH = 15; const top = 8; const H = top + n * rowH + 6; const ok = kg > 0;
  let rows = '';
  for (let i = 1; i <= n; i++) {
    const y = top + (i - 1) * rowH; const up = sel && i <= sel;
    rows += `<rect x="34" y="${y}" width="96" height="${rowH - 3}" rx="2.5" fill="${up ? 'var(--accent, #c6ff3d)' : '#3a3f45'}" stroke="rgba(0,0,0,.4)" stroke-width=".8"/>`
      + `<circle cx="82" cy="${y + (rowH - 3) / 2}" r="2.6" fill="${up ? 'rgba(0,0,0,.5)' : '#16181b'}"/>`
      + `<text x="26" y="${y + rowH - 5.5}" text-anchor="end" font-size="9" font-weight="700" fill="currentColor" opacity=".7">${i}</text>`
      + (ok ? `<text x="124" y="${y + rowH - 5.5}" text-anchor="end" font-size="8.5" font-weight="700" fill="${up ? '#15171a' : '#e6e9ec'}">${fk(pinKgAt(i, kg, first))}</text>` : '');
  }
  const pin = sel ? `<g><rect x="82" y="${top + (sel - 1) * rowH + 3.5}" width="40" height="5" rx="2.5" fill="#d9dde1" stroke="#555" stroke-width=".6"/><circle cx="124" cy="${top + (sel - 1) * rowH + 6}" r="5" fill="#ff5a1f"/></g>` : '';
  const aria = ok ? `Pilha de ${n} chapas: pino 1 = ${fk(pinKgAt(1, kg, first))} kg, cada chapa a mais soma ${fk(kg)} kg${sel ? `; pino ${sel} = ${fk(pinKgAt(sel, kg, first))} kg` : ''}` : `Pilha de ${n} chapas`;
  return `<svg class="eqsvg pinstack" viewBox="0 0 150 ${H}" role="img" aria-label="${esc(aria)}">`
    + `<rect x="50" y="2" width="3" height="${H - 4}" fill="#80878e"/><rect x="111" y="2" width="3" height="${H - 4}" fill="#80878e"/>`
    + rows + pin + '</svg>';
}

// Ícones de linha (24 × 24, cor do texto) para cada tipo de equipamento.
const I = {
  barra: '<path d="M2 12h20"/><path d="M5 8v8M8 7v10M16 7v10M19 8v8"/>',
  halter: '<path d="M8 12h8"/><rect x="3" y="7" width="3" height="10" rx="1"/><rect x="6" y="9" width="2" height="6" rx=".6"/><rect x="18" y="7" width="3" height="10" rx="1"/><rect x="16" y="9" width="2" height="6" rx=".6"/>',
  maquina: '<path d="M7 2v20M17 2v20"/><rect x="5" y="12" width="14" height="3" rx=".8"/><rect x="5" y="16" width="14" height="3" rx=".8"/><rect x="5" y="8" width="14" height="3" rx=".8"/><path d="M12 2v6"/>',
  polia: '<circle cx="12" cy="5" r="3"/><path d="M12 8v9"/><path d="M8 20h8M9 17h6v3"/>',
  'peso-corporal': '<circle cx="12" cy="4.5" r="2.2"/><path d="M12 7v7M7 10l5-1 5 1M9 21l3-7 3 7"/>',
  banco: '<path d="M3 11h18"/><rect x="3" y="9" width="18" height="3" rx="1"/><path d="M6 12v7M18 12v7M12 12v4"/>',
  kettlebell: '<path d="M8.5 9V7a3.5 3.5 0 0 1 7 0v2"/><circle cx="12" cy="14.5" r="6"/>',
  elastico: '<path d="M3 15c3-6 5 6 9 0s6 6 9 0"/><path d="M3 15v3M21 15v3"/>',
  'barra-w': '<path d="M2 12h4l2-2 2 4 2-4 2 4 2-4 2 2h4"/><path d="M4 8v8M20 8v8"/>',
  'bola-suica': '<circle cx="12" cy="12" r="9"/><path d="M4 9c5 2 11 2 16 0M5 16c4-1 10-1 14 0"/>',
  'bola-medicinal': '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16"/>',
  rolo: '<rect x="3" y="8" width="18" height="8" rx="4"/><path d="M7 8v8M12 8v8M17 8v8"/>',
  outro: '<circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/>',
};
export const equipIcon = (k) => `<svg class="eqico" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k] || I.outro}</svg>`;

/** Anilhas de cada lado para a carga máxima do conjunto (todas as que formam par), da mais pesada para a mais leve. */
export function maxPerSide(plates) {
  const out = [];
  for (const p of [...plates].sort((a, b) => b.w - a.w)) for (let i = 0; i < Math.floor(p.n / 2); i++) out.push(p.w);
  return out;
}

/** Pesos de anilha oferecidos ao adicionar (os mais comuns em academia). */
export const COMMON_PLATES = [25, 20, 15, 10, 5, 2.5, 2, 1.25, 1, 0.5];
/** Valores de incremento oferecidos pelos botões − e + (kg). */
export const INC_STEPS = [0.5, 1, 1.25, 2, 2.5, 5, 10];
/** Próximo valor da lista para cima (d = 1) ou para baixo (d = −1), mesmo se o atual não estiver nela. */
export function stepValue(v, d, list = INC_STEPS) {
  if (d > 0) return list.find((x) => x > v + 1e-9) ?? list[list.length - 1];
  return [...list].reverse().find((x) => x < v - 1e-9) ?? list[0];
}
