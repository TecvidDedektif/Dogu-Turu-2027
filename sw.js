// Doğu Turu 2027 - internetsiz çalışma
var SURUM = 'dt27-v3';
var TEMEL = ['./', './index.html', './manifest.webmanifest', './ikon-192.png', './ikon-512.png', './ikon-maskable.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(SURUM).then(function (c) { return c.addAll(TEMEL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== SURUM && k.indexOf('dt27-') === 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  // Ortak kayıt: önbelleğe alma, site kendisi yönetiyor
  if (url.hostname === 'firestore.googleapis.com') return;

  // Fotoğraflar: önce önbellek
  if (url.hostname === 'commons.wikimedia.org' || url.hostname === 'upload.wikimedia.org') {
    e.respondWith(caches.open(SURUM + '-foto').then(function (c) {
      return c.match(req).then(function (hit) {
        return hit || fetch(req).then(function (r) { c.put(req, r.clone()); return r; });
      });
    }));
    return;
  }

  // Sayfa ve diğerleri: önce internet (güncel olsun), yoksa önbellek
  if (url.origin === self.location.origin || url.hostname === 'api.aladhan.com') {
    e.respondWith(fetch(req, {cache: 'no-cache'}).then(function (r) {
      if (r && r.ok) { var kopya = r.clone(); caches.open(SURUM).then(function (c) { c.put(req, kopya); }); }
      return r;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: url.origin === self.location.origin }).then(function (hit) {
        return hit || caches.match('./index.html');
      });
    }));
  }
});
