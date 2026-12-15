/* Cho ứng dụng chạy không cần Internet: lần đầu mở có mạng thì lưu mọi tệp vào máy. */
var CACHE = 'pdkb-v4';
var CORE = ['./', 'index.html', 'css/app.css', 'js/search.js', 'js/flow.js', 'js/db.js', 'js/records.js', 'js/audio.js', 'js/app.js',
  'data/cay-hoi-thoai.json', 'data/truy-van-thu.txt', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png',
  'fonts/be-vietnam-pro-400-latin.woff2', 'fonts/be-vietnam-pro-400-vietnamese.woff2', 'fonts/be-vietnam-pro-600-latin.woff2', 'fonts/be-vietnam-pro-600-vietnamese.woff2', 'fonts/be-vietnam-pro-700-latin.woff2', 'fonts/be-vietnam-pro-700-vietnamese.woff2', 'fonts/fonts.css'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(CORE).then(function () {
      // Lưu luôn mọi tệp âm thanh có trong danh sách data/audio-index.json (nếu có)
      return fetch('data/audio-index.json').then(function (r) { return r.ok ? r.json() : { files: [] }; })
        .then(function (idx) {
          return c.put('data/audio-index.json', new Response(JSON.stringify(idx), { headers: { 'Content-Type': 'application/json' } }))
            .then(function () { return c.addAll((idx.files || []).map(function (f) { return 'audio/' + f; })); });
        }).catch(function () {});
    });
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    return hit || fetch(e.request).then(function (res) {
      if (res.ok && new URL(e.request.url).origin === location.origin) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      }
      return res;
    });
  }));
});
