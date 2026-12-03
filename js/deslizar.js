// Arrastar uma série para o lado (esquerda) para excluí-la, no treino em andamento.
// Fica num arquivo próprio: app.js só importa, chama init() e não precisa de mais nada.
// Regras: a última série restante não sai (o exercício inteiro se remove no ✕); excluir mostra "Desfazer";
// se a série já estava concluída, o aviso diz quanto XP ela rendia; se a série excluída era a que faltava, o exercício
// fecha e aparece a comemoração (closed).

let ctx = null; // { st(), save(), rerender(), toast(msg, act), liveXP(entries, en, si), closed(en) }
export const init = (c) => { ctx = c; };

const TH = 96; // px (ou 35% da largura) para confirmar a exclusão
let g = null; // gesto em andamento: { row, id, x0, y0, dx, on }
let lastSwipe = 0; // instante do fim do último arraste (para ignorar o clique que o navegador gera ao soltar)

function locate(row) {
  const b = row.querySelector('[data-ei][data-si]'); if (!b) return null;
  return { ei: +b.dataset.ei, si: +b.dataset.si };
}

function remove(ei, si) {
  const st = ctx.st(); const a = st.active; if (!a) return;
  const en = a.entries[ei]; if (!en || !en.sets[si]) return;
  if (en.sets.length <= 1) { ctx.toast('O exercício precisa de pelo menos 1 série. Para tirá-lo do treino, use o ✕.'); ctx.rerender(); return; }
  const set = en.sets[si];
  let lost = 0;
  if (set.done) { try { lost = ctx.liveXP(a.entries, en, si).gain; } catch { lost = 0; } }
  en.sets.splice(si, 1);
  ctx.save(); ctx.rerender();
  // excluir a série que faltava fecha o exercício: a mesma comemoração do ✓ da última série (19/11/2026)
  const work = en.sets.filter((x) => !x.warm && !x.skip);
  if (!set.done && !set.warm && work.length && work.every((x) => x.done)) ctx.closed?.(en);
  ctx.toast(`Série removida${lost ? ` (−${lost} XP)` : ''}`, { label: 'Desfazer', fn: () => {
    if (ctx.st().active !== a || !a.entries.includes(en)) return;
    en.sets.splice(Math.min(si, en.sets.length), 0, set); ctx.save(); ctx.rerender();
  } });
}

/** Excluir a série pelo botão da linha de campos (23/11/2026): o mesmo caminho do arrastar, com Desfazer. */
export const removeSet = (ei, si) => remove(ei, si);

function reset(row, animate = true) {
  row.style.transition = animate ? 'transform .2s ease, opacity .2s ease' : '';
  row.style.transform = ''; row.style.opacity = '';
  row.classList.remove('swiping', 'swipe-go');
  setTimeout(() => { row.style.transition = ''; }, 220);
}

if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (e) => {
    if (!ctx || e.button > 0) return;
    const row = e.target.closest?.('.entry .srow'); if (!row || !ctx.st().active) return;
    g = { row, id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, on: false };
  });
  document.addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x0; const dy = e.clientY - g.y0;
    if (!g.on) {
      if (dx > 12 && dx > Math.abs(dy) * 1.5) { g = null; return; } // para a direita não é o gesto de excluir: nada de "Excluir" aparecendo
      if (-dx < 12 || -dx < Math.abs(dy) * 1.5) { if (Math.abs(dy) > 14) g = null; return; }
      g.on = true; g.row.classList.add('swiping');
      try { g.row.setPointerCapture(e.pointerId); } catch { /* sem captura */ }
      document.activeElement?.blur?.();
    }
    g.dx = Math.min(0, dx);
    g.row.style.transition = ''; g.row.style.transform = `translateX(${g.dx}px)`;
    g.row.classList.toggle('swipe-go', -g.dx >= Math.min(TH, g.row.offsetWidth * 0.35));
    e.preventDefault?.();
  });
  const end = (e) => {
    if (!g || e.pointerId !== g.id) return;
    const { row, dx, on } = g; g = null;
    if (!on) return;
    lastSwipe = Date.now();
    const loc = locate(row);
    if (loc && -dx >= Math.min(TH, row.offsetWidth * 0.35)) {
      row.style.transition = 'transform .18s ease, opacity .18s ease'; row.style.transform = 'translateX(-110%)'; row.style.opacity = '0';
      setTimeout(() => remove(loc.ei, loc.si), 170);
    } else reset(row);
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
  // depois de um arraste, o toque seguinte não deve concluir a série sem querer
  document.addEventListener('click', (e) => { if (Date.now() - lastSwipe < 400 && e.target.closest?.('.entry .srow')) { e.stopPropagation(); e.preventDefault(); } }, true);
}
