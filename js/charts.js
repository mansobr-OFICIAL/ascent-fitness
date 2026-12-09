// Gráficos em SVG puro (sem bibliotecas, funcionam offline).

const dm = (t) => {
  const d = new Date(t);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const qa = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Índice do ponto mais perto de x, só na horizontal (o dedo passa por cima da linha); -1 sem pontos. */
export function nearestIdx(xs, x) {
  let b = -1; let d = Infinity;
  for (let i = 0; i < xs.length; i++) { const e = Math.abs(xs[i] - x); if (e < d) { d = e; b = i; } }
  return b;
}

export const TIP_BAND = 30; // faixa no alto do gráfico reservada ao balão: nenhum ponto fica embaixo dele

/** Lugar do balão (largura bw) do ponto em px: na faixa de cima (longe do dedo, que fica no gráfico), sobre o ponto, sem sair do gráfico. */
export function tipPlace(px, bw, w) {
  const BH = 22;
  return { x: Math.min(Math.max(px, bw / 2 + 2), w - bw / 2 - 2), y: 2, h: BH };
}

/** pts: [{x: ms, y: número}] ordenados por x. Tocar e arrastar mostra o valor do ponto sob o dedo (ver o fim do arquivo). */
export function lineChart(pts, { w = 320, h = 150 + TIP_BAND - 14, suffix = ' kg' } = {}) {
  if (pts.length < 2) {
    return '<div class="empty small">Registre ao menos 2 sessões para ver a evolução.</div>';
  }
  const pl = 36, pr = 14, pt = TIP_BAND + 6, pb = 24; // pt: a faixa do balão em cima (08/12/2026; antes 14)
  const ys = pts.map((p) => p.y);
  let lo = Math.min(...ys), hi = Math.max(...ys);
  if (hi - lo < 1) { hi += 1; lo -= 1; }
  const m = (hi - lo) * 0.15; lo -= m; hi += m;
  const x0 = pts[0].x, x1 = pts[pts.length - 1].x || x0 + 1;
  const sx = (x) => pl + ((x - x0) / Math.max(1, x1 - x0)) * (w - pl - pr);
  const sy = (y) => pt + (1 - (y - lo) / (hi - lo)) * (h - pt - pb);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');
  const area = `${line} L${sx(x1).toFixed(1)} ${h - pb} L${sx(x0).toFixed(1)} ${h - pb} Z`;
  const last = pts[pts.length - 1];
  const f = (v) => (Math.round(v * 10) / 10).toString().replace('.', ',');
  // para o toque: [x, y, valor, data] de cada ponto, nas mesmas posições das bolinhas
  const P = pts.map((p) => [+sx(p.x).toFixed(1), +sy(p.y).toFixed(1), `${f(p.y)}${suffix}`, dm(p.x)]);
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Evolução" data-w="${w}" data-pts="${qa(JSON.stringify(P))}">
    <defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="var(--accent)" stop-opacity=".45"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/>
    </linearGradient></defs>
    <line class="grid" x1="${pl}" x2="${w - pr}" y1="${sy(hi - m)}" y2="${sy(hi - m)}"/>
    <line class="grid" x1="${pl}" x2="${w - pr}" y1="${sy(lo + m)}" y2="${sy(lo + m)}"/>
    <text class="ax" x="${pl - 6}" y="${sy(hi - m) + 4}" text-anchor="end">${f(hi - m)}</text>
    <text class="ax" x="${pl - 6}" y="${sy(lo + m) + 4}" text-anchor="end">${f(lo + m)}</text>
    <path d="${area}" fill="url(#lg)"/>
    <path d="${line}" class="ln"/>
    ${pts.map((p) => `<circle class="dot" cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="3.2"/>`).join('')}
    <text class="ax" x="${pl}" y="${h - 6}">${dm(x0)}</text>
    <text class="ax" x="${w - pr}" y="${h - 6}" text-anchor="end">${dm(x1)}</text>
    <text class="val" x="${Math.min(sx(last.x), w - pr - 4)}" y="${sy(last.y) - 9}" text-anchor="end">${f(last.y)}${suffix}</text>
    <g class="ctip"><line class="cguide" y1="24" y2="${h - pb}"/><circle class="cdot" r="5"/><rect class="cbox" rx="6" height="22"/><text class="ctxt" text-anchor="middle"></text></g>
  </svg>`;
}

/** Calendário de atividade das últimas `weeks` semanas (colunas = semanas, linhas = seg..dom). */
export function calendar(sessionDates, weeks = 12, now = Date.now()) {
  const counts = {};
  for (const t of sessionDates) {
    const d = new Date(t); d.setHours(0, 0, 0, 0);
    counts[d.getTime()] = (counts[d.getTime()] || 0) + 1;
  }
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  const end = new Date(today);
  end.setDate(end.getDate() + (6 - ((end.getDay() + 6) % 7))); // domingo desta semana
  const cells = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const day = new Date(end);
      day.setDate(end.getDate() - w * 7 - (6 - d));
      const key = day.getTime();
      const future = key > today.getTime();
      const c = counts[key] || 0;
      col.push(`<i class="cal ${future ? 'fut' : ''} ${c ? 'on' : ''}" title="${day.toLocaleDateString('pt-BR')}${c ? ` (${c} treino)` : ''}"></i>`);
    }
    cells.push(`<div class="calcol">${col.join('')}</div>`);
  }
  return `<div class="calendar" aria-label="Frequência das últimas ${weeks} semanas">${cells.join('')}</div>`;
}

/** Radar de séries por grupo. values: {rótulo: número}. */
export function radar(values, { size = 300 } = {}) {
  const keys = Object.keys(values);
  const n = keys.length; const c = size / 2; const r = size / 2 - 52;
  const max = Math.max(10, ...Object.values(values));
  const pt = (i, k) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [c + Math.cos(a) * r * k, c + Math.sin(a) * r * k];
  };
  const rings = [0.25, 0.5, 0.75, 1].map((k) => `<polygon class="rg" points="${keys.map((_, i) => pt(i, k).map((v) => v.toFixed(1)).join(',')).join(' ')}"/>`).join('');
  const axes = keys.map((_, i) => { const [x, y] = pt(i, 1); return `<line class="rg" x1="${c}" y1="${c}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`; }).join('');
  const poly = keys.map((k, i) => pt(i, values[k] / max).map((v) => v.toFixed(1)).join(',')).join(' ');
  const labels = keys.map((k, i) => {
    const [x, y] = pt(i, 1.22);
    const v = Math.round(values[k] * 10) / 10;
    return `<text class="rl" x="${x.toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle">${k}</text><text class="rv" x="${x.toFixed(1)}" y="${(y + 12).toFixed(1)}" text-anchor="middle">${String(v).replace('.', ',')}</text>`;
  }).join('');
  return `<svg class="radar" viewBox="0 0 ${size} ${size}" role="img" aria-label="Séries por grupo muscular">${rings}${axes}<polygon class="rp" points="${poly}"/>${labels}</svg>`;
}

/** Calendário do mês. activeDays: Set de "AAAA-M-D". Cada dia é um botão (data-action="pick-day"). */
export function monthCalendar(year, month, activeDays, now = Date.now()) {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  const head = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d) => `<b>${d}</b>`).join('');
  let cells = '<i></i>'.repeat(lead);
  for (let d = 1; d <= days; d++) {
    const t = new Date(year, month, d).getTime();
    const on = activeDays.has(`${year}-${month}-${d}`);
    cells += `<button class="day ${on ? 'on' : ''} ${t === today.getTime() ? 'today' : ''}" data-action="pick-day" data-t="${t}">${d}</button>`;
  }
  return `<div class="mcal">${head}${cells}</div>`;
}

// Toque no gráfico de evolução (pedido do André, 08/12/2026): enquanto o dedo está na tela, o balão mostra o valor e a
// data do ponto mais perto do dedo e acompanha o dedo, trocando de ponto ao passar por outro; ao soltar, some. A rolagem
// vertical da página continua (touch-action: pan-y no CSS; rolar cancela o toque e esconde o balão).
if (typeof document !== 'undefined') {
  let g = null; // { svg, id }
  const show = (svg, clientX) => {
    const P = svg._pts || (svg._pts = JSON.parse(svg.dataset.pts || '[]'));
    const r = svg.getBoundingClientRect(); const t = svg.querySelector('.ctip');
    if (!P.length || !r.width || !t) return;
    const W = +svg.dataset.w;
    const i = nearestIdx(P.map((p) => p[0]), ((clientX - r.left) / r.width) * W);
    svg.classList.add('tocando');
    if (svg.dataset.sel === String(i)) return;
    svg.dataset.sel = String(i);
    const [x, y, val, dia] = P[i]; const [ln, dot, box, txt] = t.children;
    ln.setAttribute('x1', x); ln.setAttribute('x2', x); dot.setAttribute('cx', x); dot.setAttribute('cy', y);
    txt.textContent = `${val} · ${dia}`;
    let bw = 80; try { bw = txt.getComputedTextLength() + 16; } catch { /* sem medida: largura padrão */ }
    const at = tipPlace(x, bw, W);
    box.setAttribute('x', at.x - bw / 2); box.setAttribute('y', at.y); box.setAttribute('width', bw);
    txt.setAttribute('x', at.x); txt.setAttribute('y', at.y + 15);
  };
  const hide = (e) => {
    if (!g || e.pointerId !== g.id) return;
    g.svg.classList.remove('tocando'); delete g.svg.dataset.sel; g = null;
  };
  document.addEventListener('pointerdown', (e) => {
    const svg = e.target.closest?.('svg.chart[data-pts]'); if (!svg || e.button > 0) return;
    g = { svg, id: e.pointerId };
    try { svg.setPointerCapture(e.pointerId); } catch { /* sem captura: segue pelo documento */ }
    show(svg, e.clientX);
  });
  document.addEventListener('pointermove', (e) => { if (g && e.pointerId === g.id) show(g.svg, e.clientX); });
  document.addEventListener('pointerup', hide);
  document.addEventListener('pointercancel', hide);
}
