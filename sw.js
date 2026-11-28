/* sw.js — service worker: precache app shell, layan cache-first (offline penuh) */
/* Naikkan nombor versi setiap kali mana-mana fail di bawah diubah. */
var CACHE = 'mathgo-v2';

var ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/i18n.js',
  'js/storage.js',
  'js/audio.js',
  'js/questions.js',
  'js/game.js',
  'js/app.js',
  'icons/favicon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // addAll gagal semua jika satu fail hilang — cache satu per satu supaya
      // aset yang tiada (mis. ikon belum dijana) tidak mematikan pemasangan.
      return Promise.all(ASSETS.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' })).catch(function () {
          return null;
        });
      }));
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE) return caches.delete(key);
        return null;
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;

  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then(function (cached) {
      if (cached) return cached;

      return fetch(req).then(function (res) {
        // Simpan salinan supaya lawatan seterusnya berfungsi offline.
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () {
        // Offline dan tiada dalam cache: untuk navigasi, pulangkan app shell.
        if (req.mode === 'navigate') {
          return caches.match('index.html').then(function (shell) {
            return shell || caches.match('./');
          });
        }
        return Response.error();
      });
    })
  );
});

self.addEventListener('message', function (event) {
  if (event.data === 'skipWaiting') self.skipWaiting();
});
