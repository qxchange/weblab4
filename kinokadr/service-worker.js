//--------------------------------------------------------------------------
// You can find dozens of practical, detailed, and working examples of 
// service worker usage on https://github.com/mozilla/serviceworker-cookbook
//--------------------------------------------------------------------------

// Cache version
var CACHE_VERSION = '1.1'

// Cache name
var CACHE_NAME = 'kinokadr-'+self.registration.scope+'-v'+CACHE_VERSION;

// Files
var REQUIRED_FILES = [
  "./",
  "assets/css/cinema.css",
  "assets/css/inc/bootstrap/bootstrap.min.css",
  "assets/css/inc/splide/splide.min.css",
  "assets/css/style.css",
  "assets/img/favicon.png",
  "assets/img/films/hall.webp",
  "assets/img/films/orbit.webp",
  "assets/img/films/rain.webp",
  "assets/img/films/sand.webp",
  "assets/img/icon/128x128.png",
  "assets/img/icon/144x144.png",
  "assets/img/icon/152x152.png",
  "assets/img/icon/192x192.png",
  "assets/img/icon/384x384.png",
  "assets/img/icon/512x512.png",
  "assets/img/icon/72x72.png",
  "assets/img/icon/96x96.png",
  "assets/img/icon/kino-192.png",
  "assets/img/icon/kino-512.png",
  "assets/img/logo.png",
  "assets/js/base.js",
  "assets/js/cinema-booking.js",
  "assets/js/lib/bootstrap.min.js",
  "assets/js/plugins/progressbar-js/progressbar.min.js",
  "assets/js/plugins/splide/splide.min.js",
  "cart.html",
  "checkout.html",
  "contacts.html",
  "film-orbit.html",
  "film-rain.html",
  "film-sand.html",
  "films.html",
  "index.html",
  "manifest.json",
  "receipt.html",
  "soon.html",
  "team.html"
];

self.addEventListener('install', function (event) {
  // Perform install step:  loading each required file into cache
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) {
        // Add all offline dependencies to the cache
        return cache.addAll(REQUIRED_FILES);
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith(
    caches.match(event.request)
      .then(function (response) {
        // Cache hit - return the response from the cached version
        if (response) {
          return response;
        }
        // Not in cache - return the result from the live server
        // `fetch` is essentially a "fallback"
        return fetch(event.request);
      }
      )
  );
});

self.addEventListener('activate', function (event) {
  // Calling claim() to force a "controllerchange" event on navigator.serviceWorker
  var prefix = 'kinokadr-'+self.registration.scope+'-v';
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (key) {
      return key.startsWith(prefix) && key !== CACHE_NAME;
    }).map(function (key) { return caches.delete(key); }));
  }).then(function () { return self.clients.claim(); }));
});