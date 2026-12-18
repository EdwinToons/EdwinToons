const CACHE_NAME = 'brutus-2-auto-v1';

// Usamos "./" para que se refiera a la carpeta actual (/brutus-eating/)
const INITIAL_ASSETS = [
  './',
  'index.html',
  'manifest.json',
  'favicon.ico'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(INITIAL_ASSETS))
  );
});

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(cachedRes => {
      if (cachedRes) return cachedRes;

      return fetch(e.request).then(networkRes => {
        // No guardamos si la respuesta falla o es de extensiones de Chrome
        if (!networkRes || networkRes.status !== 200 || networkRes.type === 'chrome-extension') {
          return networkRes;
        }

        return caches.open(CACHE_NAME).then(cache => {
          // Guarda automáticamente audios, imágenes y scripts (locales y externos)
          cache.put(e.request, networkRes.clone());
          return networkRes;
        });
      });
    }).catch(() => {
      // Si no hay red ni caché, la app simplemente no cargará el recurso
    })
  );
});
