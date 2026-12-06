// Cumes: as fotos de montanha do app e a trilha da subida (docs/rotina-sugerida.md).
// Etapa 4 (24/11/2026): os 12 desenhos em SVG deram lugar às fotos aprovadas pelo André (11 comuns e 4 novos do Premium), em
// data/cumes/<cume>.webp (1920 × 1080) e data/cumes/p/<cume>.webp (miniatura de 640 px, para a grade da coleção).
// O "palco" (.cpalco) é a foto em 16:9; por cima dela vão a trilha (SVG) e, no Premium, as camadas de movimento (js/cumesfx.js).
// Funções puras que devolvem HTML em texto; `pontos`, `topos`, `vivos` e `carregar` são as que mexem na tela.
// Quem tem cada cume e qual está em uso: js/colecao.js. Aqui só a imagem e a trilha.
import { SKINS, SKIN_ORDER } from './progress.js';
import { efeitos, FILTROS } from './cumesfx.js';

/** Os 15 cumes, na ordem da coleção: 11 comuns e os 4 novos do Premium. */
export const CENAS = { basica: 'Básico', cumes: 'Cumes dourados', facetas: 'Facetado', alvorada: 'Alvorada', mapa: 'Mapa da expedição', aurora: 'Aurora', pixel: 'Pixel', nevasca: 'Nevasca', nanquim: 'Nanquim', vulcao: 'Vulcão', brilho: 'Cume iluminado',
  cerejeira: 'Cerejeira', tempestade: 'Tempestade', lactea: 'Via Láctea', eclipse: 'Eclipse' };
/** Semanas seguidas de treino em que o avatar muda de acabamento (regra de js/progress.js): [[id, nome, semana]]. */
export const ACABAMENTOS = (() => { let n = 0; return SKIN_ORDER.filter((k) => SKINS[k].weeks > 0).map((k) => { n += SKINS[k].weeks; return [k, SKINS[k].nome, n]; }); })();
/** As pedras famosas do Wod (id → nome), na ordem da tabela do desenho; fotos em data/pedras. */
export const PEDRAS = { dedo: 'Dedo de Deus', riscada: 'Pedra Riscada', roraima: 'Monte Roraima', fitzroy: 'Fitz Roy', trango: 'Torres de Trango', trecime: 'Tre Cime', meteora: 'Meteora',
  bau: 'Pedra do Baú', pao: 'Pão de Açúcar', capitan: 'El Capitan' };
/** Onde fica o cume em cada foto (% da largura e da altura): é para lá que a trilha sobe. Medido em cada imagem. */
export const CUME = { basica: [83, 29], cumes: [61.5, 6.2], facetas: [59.2, 4], alvorada: [54, 21], mapa: [60, 6], aurora: [68.4, 21.4], pixel: [65, 12], nevasca: [61.7, 7.6], nanquim: [70.2, 19.4], vulcao: [51.5, 27], brilho: [56, 8.5],
  cerejeira: [60.8, 17.6], tempestade: [61.2, 6], lactea: [61.2, 5.6], eclipse: [61, 6],
  // pedras do Wod (data/pedras), medidas nas fotos de 1920 x 1080
  dedo: [64, 12.8], riscada: [62.5, 10.6], roraima: [58, 17.5], fitzroy: [64, 9.1], trango: [56.3, 8.3], trecime: [44, 14.1], meteora: [63.5, 17],
  bau: [53.1, 11.3], pao: [58.9, 19.6], capitan: [38.5, 12] };
/** A trilha nunca termina acima desta altura (% da foto): sobra margem para a bandeira, mesmo quando o cume da foto encosta no alto (pedido do André). */
export const TETO = 9;
const ok = (k) => (CENAS[k] || PEDRAS[k] ? k : 'basica');
/** A pedra do Wod com esse id? */
export const ehPedra = (k) => Object.hasOwn(PEDRAS, k);
/** Nome de um cume ou pedra; id desconhecido vira Básico. */
export const nome = (k) => PEDRAS[ok(k)] || CENAS[ok(k)];
/** Endereço da foto do cume (`mini`: a miniatura de 640 px). Cume desconhecido cai no Básico. */
export const foto = (k, mini = false) => `data/${ehPedra(k) ? 'pedras' : 'cumes'}/${mini ? 'p/' : ''}${ok(k)}.webp`;

/**
 * Caminho da trilha numa caixa de `w` × `h` em que a foto ocupa a largura toda, presa ao alto: sai do pé, à esquerda, e chega
 * ao cume daquela foto. Com a caixa em 16:9 é o desenho aprovado no protótipo; mais baixa, o pé sobe junto. { d, top: [x, y] }.
 */
export function caminho(k, w = 320, h = 180) {
  const [cx, cy] = CUME[ok(k)]; const u = w / 160; const f = (n) => Math.round(n * 10) / 10; const p = (x, y) => `${f(x * u)} ${f(y * u)}`;
  const X = cx * 1.6; const Y = Math.max(cy, TETO) * 0.9; const y0 = Math.max(Y + 16, h / u - 8);
  return { d: `M${p(9, y0)} C${p(60, y0 + 3)} ${p(Math.min(150, X + 34), y0 - 8)} ${p(Math.min(148, X + 22), (y0 + Y) / 2 + 2)} S${p(Math.min(154, X + 9), Y + 13)} ${p(X, Y)}`, top: [f(X * u), f(Y * u)] };
}

/**
 * O palco: a foto do cume em 16:9. `dentro` = o que vai por cima (a trilha, um rótulo); `vivo` = com o movimento do Premium
 * (depois de pôr na tela, chamar vivos()); `mini` = a miniatura; `rotulo` = texto para leitor de tela.
 */
export function palco(k, { vivo = false, dentro = '', cls = '', mini = false, rotulo = '' } = {}) {
  const q = ok(k);
  return `<div class="cpalco${cls ? ` ${cls}` : ''}${vivo ? ' vivo' : ''}" data-cume="${q}" style="--foto:url(${foto(q, mini)})"><div class="cf-cam"><div class="cf-foto"${rotulo ? ` role="img" aria-label="${rotulo}"` : ''}></div>${vivo ? efeitos(q) : ''}</div>${dentro}</div>`;
}
/** Só a foto do cume, sem a trilha (coleção e escolha). */
export const cena = (k, o = {}) => palco(k, o);

/**
 * A subida: a foto do cume escolhido, a trilha em três trechos (acampamento base, escalada, cume) e a bandeira no topo.
 * `fases` = { adaptacao, progressao, leve } em semanas; `feitas` >= 0 marca as semanas cumpridas (bandeiras e o ponto de onde a
 * pessoa está, postos por `pontos`). Depois de pôr na tela, chamar pontos(elemento).
 */
export function trilha(fases, { cena: c = 'basica', feitas = -1, anima = false, vivo = false } = {}) {
  const W = fases.adaptacao + fases.progressao + fases.leve; const k = ok(c); const { d, top: [tx, ty] } = caminho(k);
  const a = (fases.adaptacao / W) * 100; const l = (fases.leve / W) * 100; const pr = 100 - a - l;
  const seg = (cls, de, tam) => (tam > 0 ? `<path class="tri-s ${cls}" d="${d}" pathLength="100" stroke-dasharray="${tam} 100" stroke-dashoffset="${-de}"/>` : '');
  return palco(k, { vivo, cls: 'ctri', dentro: `<svg class="tri${anima ? ' anima' : ''}" viewBox="0 0 320 180" role="img" aria-label="Trilha do plano: ${W} semanas até o cume" data-w="${W}" data-done="${feitas}">
    <path class="tri-u" d="${d}"/><path class="tri-b" d="${d}"/>${seg('a', 0, a)}${seg('p', a, pr)}${seg('l', a + pr, l)}
    <g class="tri-w"></g><path class="tri-f" d="M${tx} ${ty} v-14 l14 5 -14 4 Z"/><circle cx="${tx}" cy="${ty}" r="3" fill="#F7D97A"/></svg>` });
}

/** Põe na trilha um ponto por semana: bandeira nas cumpridas, losango onde o avatar muda de acabamento e o ponto dourado de onde a pessoa está. */
export function pontos(raiz = globalThis.document) {
  if (!raiz?.querySelectorAll) return;
  for (const svg of raiz.querySelectorAll('svg.tri[data-w]')) {
    const W = +svg.dataset.w; const done = +svg.dataset.done; const path = svg.querySelector('.tri-b'); const g = svg.querySelector('.tri-w'); if (!path || !g || !path.getTotalLength) continue;
    const L = path.getTotalLength(); let h = '';
    for (let i = 1; i < W; i++) { const pt = path.getPointAtLength((i / W) * L); const x = pt.x.toFixed(1); const y = pt.y.toFixed(1);
      if (done >= i) h += `<path class="tri-g" d="M${x} ${y}v-10l7 3-7 3z"/>`;
      else h += ACABAMENTOS.some((q) => q[2] === i) ? `<path class="tri-r" d="M${x} ${(pt.y - 5).toFixed(1)}l4.5 5-4.5 5-4.5-5z"/>` : `<circle class="tri-d" cx="${x}" cy="${y}" r="2.4"/>`; }
    if (done >= 0) { const pt = path.getPointAtLength((Math.min(done, W) / W) * L); h += `<circle class="tri-e" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="5"/>`; }
    g.innerHTML = h;
  }
}

/* ---------- Início (etapa 4): a foto inteira no alto, com a saudação por cima e, para quem tem a subida, a trilha ---------- */

const RODAPE = 30; // altura, no pé do topo do Início, do rótulo da subida e do aviso de cume novo: a trilha começa acima deles
/** A trilha do topo do Início, ainda sem desenho: quem desenha é `topos`, no tamanho que o topo tiver na tela. `feitas` = bandeiras. */
export const trilhaTopo = (k, W, feitas) => `<svg class="tri ini" data-cume="${ok(k)}" data-w="${W}" data-done="${feitas}" role="img" aria-label="Trilha do plano: ${feitas} de ${W} semanas com a meta batida"></svg>`;

/**
 * Desenha as trilhas do topo do Início (svg.tri.ini) no tamanho real de cada uma e põe os pontos das semanas. O topo não tem
 * altura fixa (ocupa o que sobra da tela, até a foto inteira), então o desenho é refeito sempre que ele muda de tamanho.
 */
export function topos(raiz = globalThis.document) {
  if (!raiz?.querySelectorAll) return;
  for (const svg of raiz.querySelectorAll('svg.tri.ini')) {
    const w = Math.round(svg.clientWidth); const h = Math.round(svg.clientHeight); if (w < 120 || h < 60) { svg.innerHTML = ''; continue; }
    const W = Math.max(1, +svg.dataset.w || 1); const done = Math.max(0, Math.min(W, +svg.dataset.done || 0)); const { d, top: [tx, ty] } = caminho(svg.dataset.cume, w, h - RODAPE);
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.innerHTML = `<path class="tri-u" d="${d}"/><path class="tri-b" d="${d}"/>${done ? `<path class="tri-s p" d="${d}" pathLength="100" stroke-dasharray="${((done / W) * 100).toFixed(1)} 100"/>` : ''}<g class="tri-w"></g><path class="tri-f" d="M${tx} ${ty} v-13 l12 4.5 -12 4 Z"/><circle cx="${tx}" cy="${ty}" r="3" fill="#F7D97A"/>`;
  }
  pontos(raiz);
}

/* ---------- Premium: liga o movimento dos palcos que estão na tela ---------- */

let olho = null;
/**
 * Depois de pôr na tela um palco com movimento (.cpalco.vivo): garante os filtros de ondulação na página e pausa o movimento
 * de quem sai da tela (poupa bateria). Sem palco vivo, não faz nada.
 */
export function vivos() {
  const doc = globalThis.document; if (!doc?.querySelectorAll) return;
  olho?.disconnect(); const ps = doc.querySelectorAll('.cpalco.vivo'); if (!ps.length) return;
  if (!doc.getElementById('cf-filtros')) doc.body.insertAdjacentHTML('beforeend', FILTROS);
  if (typeof IntersectionObserver !== 'function') return;
  olho ??= new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('fora', !e.isIntersecting)), { rootMargin: '80px' });
  ps.forEach((p) => olho.observe(p));
}

/* ---------- cartão de compartilhar: a foto precisa ir dentro do próprio SVG ---------- */

const DADOS = new Map(); // foto de cada cume em texto (data:), carregada uma vez
/** Carrega a foto do cume `k` para uso em imagem avulsa (cartão de compartilhar). Devolve o texto data:, ou null se não deu. */
export async function carregar(k) {
  const q = ok(k); if (DADOS.has(q)) return DADOS.get(q);
  try { const r = await fetch(foto(q)); if (!r.ok) return null; const b = await r.blob();
    const u = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); });
    DADOS.set(q, u); return u; } catch { return null; }
}

/**
 * A trilha como imagem avulsa (cartão de compartilhar), 320 × 124: a foto presa ao alto (se já foi carregada com `carregar`;
 * senão, um fundo liso), com as cores escritas no próprio SVG, porque fora da página não há CSS. Os pontos das semanas pedem um
 * navegador (medem o caminho); sem ele, sai só o cume com a trilha.
 */
export function avulsa(fases, { cena: c = 'basica', feitas = 0, accent = '#20D7DF', gold = '#F7D97A' } = {}) {
  const W = Math.max(1, fases.adaptacao + fases.progressao + fases.leve); const done = Math.max(0, Math.min(W, feitas)); const k = ok(c);
  const { d, top: [tx, ty] } = caminho(k, 320, 124); const src = DADOS.get(k); let marcas = '';
  const el = globalThis.document?.createElementNS?.('http://www.w3.org/2000/svg', 'path');
  if (el) { el.setAttribute('d', d); const L = el.getTotalLength?.() || 0;
    if (L) { const pt = (fr) => { const q = el.getPointAtLength(fr * L); return [q.x.toFixed(1), q.y.toFixed(1)]; };
      for (let i = 1; i < W; i++) { const [x, y] = pt(i / W); marcas += done >= i ? `<path d="M${x} ${y}v-10l7 3-7 3z" fill="${accent}" stroke="#04252a" stroke-width=".8" stroke-linejoin="round"/>` : `<circle cx="${x}" cy="${y}" r="2.4" fill="#0B0F16" stroke="#fff" stroke-width="1.4"/>`; }
      const [x, y] = pt(done / W); marcas += `<circle cx="${x}" cy="${y}" r="5" fill="${gold}" stroke="#0B0F16" stroke-width="2"/>`; } }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 124" width="960" height="372"><clipPath id="cmk"><rect width="320" height="124" rx="12"/></clipPath><g clip-path="url(#cmk)">`
    + (src ? `<image href="${src}" width="320" height="180" preserveAspectRatio="xMidYMin slice"/>` : '<rect width="320" height="124" fill="#141f29"/>') + '</g>'
    + `<path d="${d}" fill="none" stroke="rgba(4,8,12,.6)" stroke-width="6" stroke-linecap="round"/><path d="${d}" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 7"/>`
    + (done ? `<path d="${d}" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="${((done / W) * 100).toFixed(1)} 100"/>` : '')
    + `${marcas}<path d="M${tx} ${ty} v-14 l14 5 -14 4 Z" fill="${gold}"/><circle cx="${tx}" cy="${ty}" r="3" fill="${gold}"/></svg>`;
}
