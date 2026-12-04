/* SIAMO: guarda la app en el teléfono para que abra al instante (también sin señal).
   Los datos NO se guardan aquí: van siempre a Google. Cuando hay una versión nueva en GitHub,
   la app la descarga por detrás y avisa con "Hay una versión nueva". */
var CACHE = 'siamo-app';
var ARCHIVOS = ['./', 'index.html', 'manifest.webmanifest', 'icono.png'];
var LIBRERIA = 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ARCHIVOS).then(function () { return c.add(LIBRERIA).catch(function () {}); }); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

function avisar() { self.clients.matchAll({ type: 'window' }).then(function (l) { l.forEach(function (c) { c.postMessage('nueva-version'); }); }); }

self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.href === LIBRERIA) {   // la librería del escáner nunca cambia (versión fija)
    e.respondWith(caches.match(r).then(function (x) { return x || fetch(r).then(function (res) { var c = res.clone(); caches.open(CACHE).then(function (k) { k.put(r, c); }); return res; }); }));
    return;
  }
  if (u.origin !== self.location.origin) return;   // Google (los datos) no pasa por aquí
  var esPagina = r.mode === 'navigate', clave = esPagina ? 'index.html' : r;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(clave).then(function (guardado) {
      var viejo = guardado ? guardado.clone() : null;   // copia para comparar (el original se entrega a la página)
      var red = fetch(esPagina ? r.url : r, { cache: 'no-cache', credentials: 'same-origin' }).then(function (res) {
        if (!res || !res.ok) return res;
        var copia = res.clone();
        if (esPagina && guardado) {   // ¿cambió la app?
          Promise.all([viejo.text(), res.clone().text()]).then(function (t) { if (t[0] !== t[1]) { c.put('index.html', copia).then(avisar); } });
        } else c.put(clave, copia);
        return res;
      }).catch(function () { return guardado; });
      if (guardado) { e.waitUntil(red.catch(function () {})); return guardado; }
      return red;
    });
  }));
});
