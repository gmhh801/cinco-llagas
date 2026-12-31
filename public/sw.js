const CACHE_NAME = 'cinco-llagas-3d-v1.2.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/signum.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './modelos/crucifijo.glb',
  './draco/draco_decoder.js',
  './draco/draco_decoder.wasm',
  './draco/draco_wasm_wrapper.js',
  './audio/cinco-llagas/inicio.ogg',
  './audio/cinco-llagas/llaga-1.ogg',
  './audio/cinco-llagas/llaga-2.ogg',
  './audio/cinco-llagas/llaga-3.ogg',
  './audio/cinco-llagas/llaga-4.ogg',
  './audio/cinco-llagas/llaga-5.ogg',
  './audio/cinco-llagas/estrofa.ogg',
  './audio/cinco-llagas/cierre.ogg',
  './audio/comunes/gloria.ogg',
  './audio/comunes/avemaria.ogg',
  './audio/comunes/jaculatoria-pasionista.ogg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
