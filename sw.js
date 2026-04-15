/**
 * AlfaTech - Service Worker para uso offline (PWA)
 */
const CACHE_NAME = 'alfatech-v19';
const ARQUIVOS = [
  './',
  './index.html',
  './aluno/index.html',
  './aluno/atividades.html',
  './aluno/conquistas.html',
  './aluno/relatorio.html',
  './jogo/index.html',
  './professor/index.html',
  './professor/visao.html',
  './professor/desempenho.html',
  './professor/ata.html',
  './css/estilo.css',
  './js/dados.js',
  './js/banco.js',
  './js/icones.js',
  './js/desenvolvedor.js',
  './js/jogos.js',
  './js/app.js',
  './manifest.json',
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(ARQUIVOS).catch(function () {});
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  if (e.request.url.indexOf('http') !== 0) return;
  e.respondWith(
    caches.match(e.request).then(function (r) {
      if (r) return r;
      return fetch(e.request).then(function (res) {
        const clone = res.clone();
        if (res.status === 200 && e.request.url.indexOf(self.location.origin) === 0) {
          caches.open(CACHE_NAME).then(function (c) { c.put(e.request, clone); });
        }
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (r) { return r || new Response('Offline'); });
      });
    })
  );
});
