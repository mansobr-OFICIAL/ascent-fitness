// Comemoração de peso (ASCENT 1.0, pedido do André em 21/11/2026): ao ganhar badge ou subir de nível, a medalha vem
// grande, cai pesada na tela, a tela treme e o celular vibra. Uma medalha por vez, em fila; toque ou o botão passam
// para a próxima. Só apresentação: não calcula nem grava nada.
// 24/11/2026 (pedido do André): a medalha não some mais sozinha nem com toque fora: só o botão (OK ou Próxima) passa. Um item
// com `share` ganha o botão Compartilhar (quem chama recebe o item em `o.onShare`; a medalha continua na tela).
// O movimento é CSS (#baque em styles.css, só com html.motion); aqui ficam a fila, o tempo e o instante do baque.

export const HIT = 400; // instante do baque dentro da animação (38% de 1,05 s): vibração e som saem aqui
const GUARD = 650; // toque antes disso não passa a medalha (evita pular com o toque que concluiu o treino)

let el = null; let queue = []; let total = 0; let opts = {}; let timer = 0; let hitT = 0; let armT = 0; let armed = false;

const DUST = [[-96, -30], [-70, -58], [-42, -20], [-120, -8], [-24, -64], [28, -62], [46, -22], [74, -56], [100, -28], [124, -6]];

function html(it, i) {
  const last = queue.length === 1;
  return `<i class="bqflash"></i><div class="bqscene">
    <div class="bqstage"><i class="bqglow"></i><i class="bqring"></i><i class="bqring r2"></i><i class="bqfloor"></i>
      <div class="bqmedal">${it.art}</div>
      <div class="bqdust">${DUST.map(([x, y]) => `<i style="--dx:${x}px;--dy:${y}px"></i>`).join('')}</div></div>
    <div class="bqtxt"><em style="--j:0">${it.kicker}</em><b style="--j:1">${it.nome}</b>${it.desc ? `<small style="--j:2">${it.desc}</small>` : ''}${it.extra ? `<small class="bqextra" style="--j:3">${it.extra}</small>` : ''}</div>
    <button class="bqok" type="button" style="--j:4">${last ? 'OK' : 'Próxima'}</button>
    ${it.share && opts.onShare ? `<button class="bqshare" type="button" style="--j:5">${opts.shareIcon || ''}Compartilhar</button>` : ''}
    ${total > 1 ? `<small class="bqn" style="--j:6">${i} de ${total}</small>` : ''}</div>`;
}

function paint() {
  const it = queue[0];
  el.innerHTML = html(it, total - queue.length + 1);
  el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  armed = false; clearTimeout(armT); armT = setTimeout(() => { armed = true; }, GUARD); // por temporizador, não por relógio: funciona com a data congelada dos testes
  clearTimeout(timer); if (opts.ms > 0) timer = setTimeout(next, opts.ms); // só quem chama pede tempo (os testes automáticos); no app a medalha espera o OK
  clearTimeout(hitT); hitT = setTimeout(() => { try { opts.onHit?.(it); } catch { /* som ou vibração indisponível */ } }, document.documentElement.classList.contains('motion') ? HIT : 0);
  el.querySelector('.bqok')?.focus({ preventScroll: true });
}

function next() {
  queue.shift();
  if (queue.length) { paint(); return; }
  close();
}

function close() {
  clearTimeout(timer); clearTimeout(hitT); clearTimeout(armT);
  const done = opts.onDone; queue = []; opts = {};
  if (el) { el.hidden = true; el.classList.remove('go'); el.innerHTML = ''; }
  document.removeEventListener('keydown', onKey, true);
  try { done?.(); } catch (e) { console.error(e); }
}

function onKey(e) {
  if (!isOpen() || document.querySelector('dialog[open]')) return; // com uma folha por cima (Compartilhar), as teclas são dela
  if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); next(); }
}

export const isOpen = () => !!el && !el.hidden;

/**
 * Mostra as medalhas em fila. `items` = [{ art (SVG), kicker, nome, desc, extra }], textos já prontos para HTML.
 * `o.onHit(item)` é chamado no instante do baque (vibrar, tocar o som); `o.onDone()` quando a última sai;
 * `o.onShare(item)` no botão Compartilhar (só em item com `share`); `o.ms` > 0 faz cada medalha sair sozinha depois desse tempo
 * (só os testes automáticos usam). Sem itens, chama `onDone` na hora.
 */
export function show(items, o = {}) {
  el = el || document.getElementById('baque');
  if (!el || !items?.length) { o.onDone?.(); return; }
  if (isOpen()) { queue.push(...items); total += items.length; return; }
  queue = [...items]; total = queue.length; opts = o;
  el.onclick = (e) => { // só os botões agem: toque fora não fecha
    if (!armed) return; const b = e.target.closest?.('button'); if (!b) return;
    if (b.classList.contains('bqshare')) { try { opts.onShare?.(queue[0]); } catch (err) { console.error(err); } return; }
    if (b.classList.contains('bqok')) next();
  };
  document.addEventListener('keydown', onKey, true);
  paint();
}
