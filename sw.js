// Service worker: guarda o app inteiro para funcionar offline.
// Ao alterar qualquer arquivo, incremente VERSION para forçar a atualização.
const VERSION = 'academinha-v356-web';
const FILES = ["./","index.html","styles.css","manifest.webmanifest","js/acerto1412.js","js/agenda.js","js/amrap.js","js/app.js","js/arrasto.js","js/atualizar-web.js","js/atualizar.js","js/auxdata.js","js/auxiliares.js","js/avatar.js","js/aviso.js","js/avisos.js","js/badgeart.js","js/badges.js","js/body.js","js/body3d.js","js/body3dlook.js","js/bodymap.js","js/bodythumb.js","js/busca.js","js/cadastro.js","js/callouts.js","js/calor.js","js/cardio.js","js/challenges.js","js/changelog.js","js/charts.js","js/classicos.js","js/classicostela.js","js/colecao.js","js/corpo.js","js/criar.js","js/cronometro.js","js/cumearrasto.js","js/cumes.js","js/cumesfx.js","js/data.js","js/desafio-detalhe.js","js/desafios.js","js/desbloqueio.js","js/deslizar.js","js/deslizarcard.js","js/emom.js","js/engine.js","js/equipsvg.js","js/exdata.js","js/gamify.js","js/glbread.js","js/gps.js","js/gpx.js","js/growth.js","js/head3d.js","js/headfit.js","js/headstore.js","js/headthumbs.js","js/historico.js","js/icons.js","js/ilustra.js","js/impacto.js","js/mapa.js","js/mapaviva.js","js/marca.js","js/marcos.js","js/medidas-grafico.js","js/montar.js","js/native.js","js/notas.js","js/pacotes.js","js/pedras.js","js/placar.js","js/placarcardio.js","js/plano.js","js/progress.js","js/projection.js","js/protocolo.js","js/regioes.js","js/regioes3d.js","js/regioesdata.js","js/roda.js","js/rolagemx.js","js/rordem.js","js/rotas.js","js/rotaui.js","js/saltos.js","js/seletor.js","js/semanacorpo.js","js/series.js","js/sharecard.js","js/sharefile.js","js/similar.js","js/sorteio.js","js/sorteiotela.js","js/store.js","js/subida.js","js/temas.js","js/thumbsdata.js","js/thumbsdata_f.js","js/tour.js","js/trocar.js","js/ultimavez.js","js/uso-config.js","js/uso.js","js/vendor/three.LICENSE","js/vendor/three.module.min.js","js/vias.js","js/viastela.js","js/wod.js","js/wodprog.js","js/wodrel.js","js/wodreps.js","js/wodtela.js","js/wodtitulo.js","js/xpaprox.js","fonts/barlow-condensed-600.woff2","fonts/barlow-condensed-700.woff2","fonts/barlow-condensed-800.woff2","fonts/inter-var.woff2","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","icons/icon.svg","icons/mark-mono.svg","icons/mark.svg","data/body3d.bin","data/body3d_ref.json","data/body3d_f.bin","data/body3d_ref_f.json","data/heads/masculino.glb"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && !k.startsWith('ascent-mapa')).map((k) => caches.delete(k)))) // os pedaços de mapa do GPS (js/mapa.js) ficam entre as versões
      .then(() => self.clients.claim()),
  );
});

// Rede primeiro para a página (pega atualizações), cache como reserva offline;
// cache primeiro para o resto.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(caches.open(VERSION).then((c) => c.match('index.html')).then((hit) => hit || fetch(req)));
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(VERSION).then((c) => c.put(req, copy));
      return res;
    })),
  );
});
