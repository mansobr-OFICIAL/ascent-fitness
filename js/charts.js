// Gráficos em SVG puro (sem bibliotecas, funcionam offline).

const dm = (t) => {
  const d = new Date(t);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
};

/** pts: [{x: ms, y: número}] ordenados por x. */
export function lineChart(pts, { w = 320, h = 150, suffix = ' kg' } = {}) {
  if (pts.length < 2) {
    return '<div class="empty small">Registre ao menos 2 sessões para ver a evolução.</div>';
  }
  const pl = 36, pr = 14, pt = 14, pb = 24;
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
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Evolução">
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
