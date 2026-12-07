// Primero la red y, si no hay conexión, la última copia guardada.
// Al sumar archivos, agregarlos a la lista para que anden sin conexión.
const CACHE = 'jueguitos';
const temas = ['geografia', 'historia', 'ciencia', 'arte', 'espectaculos', 'deportes'];
const ARCHIVOS = [
  './', 'css/base.css', 'js/app.js', 'js/ui.js', 'manifest.webmanifest',
  'iconos/icono.svg', 'iconos/icono-192.png', 'juegos/catalogo.js',
  'juegos/trivia/trivia.js', 'juegos/trivia/trivia.css', 'juegos/trivia/motor.js', 'juegos/trivia/categorias.js',
  'iconos/misiones.svg', 'juegos/misiones/misiones.js', 'juegos/misiones/misiones.css', 'juegos/misiones/motor.js', 'juegos/misiones/misiones.json',
  'iconos/caso.svg', 'juegos/caso/caso.js', 'juegos/caso/caso.css', 'juegos/caso/motor.js', 'juegos/caso/casos.js',
  'juegos/caso/casos/violin.json', 'juegos/caso/casos/brindis.json',
  ...temas.map((t) => `juegos/trivia/preguntas/${t}.json`),
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const r = await fetch(e.request);
      if (r.ok) e.waitUntil(cache.put(e.request, r.clone()));
      return r;
    } catch {
      return (await cache.match(e.request, { ignoreSearch: true })) || Response.error();
    }
  })());
});
