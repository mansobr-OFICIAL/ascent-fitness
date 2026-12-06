// Tela da rota do GPS no resumo do treino: percurso sobre o mapa (js/mapa.js, desde 30/11/2026; antes era sem fundo), distância,
// e os botões "Exportar GPX" e "Apagar rota". Os pontos ficam só neste aparelho (js/rotas.js); só saem se o André tocar em
// Exportar. Para o mapa, só a região é pedida ao servidor de mapas (Esri), nunca a rota.
import * as RT from './rotas.js';
import * as GX from './gpx.js';
import * as MP from './mapa.js';

let ctx = null; // { st(), toast(msg), ic(nome), fmt(n), esc(txt), share({ name, mime, text, title }), rerender(), ask(titulo, texto, botoes), estilo(), qh(titulo, texto) }
export const init = (c) => { ctx = c; };

/** Cartão "Rota do GPS" do resumo de uma sessão salva (vazio se o treino não tem rota gravada). */
export function cardHtml(sess) {
  const route = sess?.id ? RT.get(sess.id) : null; if (!route || !ctx) return '';
  const km = Math.round((GX.distanceM(route) / 1000) * 100) / 100; const pts = GX.countPoints(route);
  const estilo = route.vista?.estilo || ctx.estilo?.() || 'dark'; // Mapa ou Satélite, o que a pessoa escolheu no mapa em tela cheia
  // 30/11/2026 (André: "tem muito texto nesse card... deixe somente o essencial, ou coloque em um ?"): no card, só os km; o resto no "?"
  const ajuda = `${ctx.fmt(km)} km pelo GPS, com ${pts} ponto${pts === 1 ? '' : 's'} gravado${pts === 1 ? '' : 's'}. Verde = partida, vermelho = chegada. Toque no mapa para explorar: zoom, satélite e o que vai na imagem do Compartilhar. A rota fica só neste aparelho: ela só sai se você exportar o GPX. O mapa pede à Esri só a região, uma vez; depois abre sem internet.`;
  return `<section class="card routecard"><div class="row"><h3 class="grow">Rota do GPS</h3>${ctx.qh ? ctx.qh('Rota do GPS', ajuda) : ''}<b class="num-d">${ctx.fmt(km)} km</b></div>${MP.html(route, { label: `Percurso de ${ctx.fmt(km)} km sobre o mapa`, estilo, abrir: sess.id })}
    <div class="row gap2"><button class="btn acc grow" data-action="route-gpx" data-id="${ctx.esc(sess.id)}">${ctx.ic('share')}Exportar GPX</button><button class="btn outline grow danger" data-action="route-del" data-id="${ctx.esc(sess.id)}">Apagar rota</button></div></section>`;
}

export const actions = {
  /** Monta o GPX e abre o "Compartilhar" (no navegador, baixa o arquivo). */
  async 'route-gpx'(b) {
    const s = ctx.st().sessions.find((x) => x.id === b.dataset.id); const route = RT.get(b.dataset.id);
    if (!s || !route) { ctx.toast('Este treino não tem rota gravada.'); return; }
    const info = { name: s.name, time: s.date };
    try {
      const r = await ctx.share({ name: GX.fileName(info), mime: 'application/gpx+xml', text: GX.buildGpx(route, info), title: 'Exportar rota (GPX)' });
      if (r === 'downloaded') ctx.toast('Arquivo GPX baixado.');
    } catch (e) { ctx.toast(`Não foi possível exportar: ${e?.message || 'erro'}`); }
  },
  async 'route-del'(b) {
    if (!(await ctx.ask('Apagar a rota?', 'O treino e os km continuam salvos; só os pontos do GPS saem do aparelho.', { ok: 'Apagar rota' }))) return;
    RT.remove(b.dataset.id); ctx.toast('Rota apagada.'); ctx.rerender();
  },
};
