/* Service worker: cache-first for map tiles, so zooming/panning areas you have
   already seen is instant and works offline. Tiles never change for a given
   path; bump TILE_CACHE after running scripts/sync-tiles.mjs to refresh them. */
var TILE_CACHE = 'gta6-tiles-v1';
/* app files: vendor/ (Leaflet, fonts) cache-first; our own code and data network-first,
   so edits show at once but the tracker still opens when the server or net is down */
var APP_CACHE = 'gta6-app-1.1.5';
var MAX_TILES = 6000;   // ~20 MB of cached tiles, oldest evicted first

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return (k.indexOf('gta6-tiles-') === 0 && k !== TILE_CACHE) || (k.indexOf('gta6-app-') === 0 && k !== APP_CACHE); })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

var pending = 0;
function trim(cache) {
  return cache.keys().then(function (keys) {
    if (keys.length <= MAX_TILES) return;
    return Promise.all(keys.slice(0, keys.length - MAX_TILES).map(function (k) { return cache.delete(k); }));
  });
}

self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  var isTile = url.origin === self.location.origin && url.pathname.indexOf('/tiles/day/') >= 0;
  /* screenshots (cross-origin) are left to the normal HTTP cache: opaque responses
     would cost ~7 MB of cache quota each in Chrome */
  if (e.request.method !== 'GET') return;
  if (!isTile) {
    if (url.origin !== self.location.origin || url.pathname.indexOf('/api/') >= 0 || url.pathname.indexOf('/data/backups/') >= 0) return;
    var vendor = url.pathname.indexOf('/vendor/') >= 0;
    e.respondWith(caches.open(APP_CACHE).then(function (cache) {
      /* no-cache: always ask the server (a quick "not modified" when nothing changed), so a new
         version on GitHub Pages shows on the next load instead of after its 10-minute cache */
      function net() {
        var req = e.request.mode === 'navigate' ? new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' })
                                                : new Request(e.request, { cache: 'no-cache' });
        return fetch(req).then(function (res) {
          if (res.ok) cache.put(e.request, res.clone());
          return res;
        });
      }
      if (vendor) return cache.match(e.request).then(function (hit) { return hit || net(); });
      return net().catch(function () {
        return cache.match(e.request, { ignoreSearch: true }).then(function (hit) { if (hit) return hit; throw new Error('offline'); });
      });
    }));
    return;
  }
  e.respondWith(caches.open(TILE_CACHE).then(function (cache) {
    return cache.match(e.request).then(function (hit) {
      if (hit) return hit;
      return fetch(e.request).then(function (res) {
        if (res.ok) {
          cache.put(e.request, res.clone());
          if (++pending % 200 === 0) trim(cache);
        }
        return res;
      });
    });
  }));
});
