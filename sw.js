// LowDash 3D: primero la red, y la copia guardada solo si no hay conexión.
// Así cada actualización subida a GitHub llega sin tener que cambiar este archivo.
const CACHE = 'lowdash3d-v1';
const SHELL = ['./', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png'];
const CDN = ['unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('lowdash3d-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const save = (req, res) => {
  if (res.ok || res.type === 'opaque') {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
  }
  return res;
};

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.origin === location.origin) {
    // 'no-cache' pregunta siempre al servidor si hay una versión más nueva
    e.respondWith(fetch(req.url, { cache: 'no-cache' }).then(res => save(req, res))
      .catch(async () => (await caches.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' && await caches.match('./')) || Response.error()));
  } else if (CDN.includes(url.hostname)) {
    // Librerías y tipografía con versión fija: la copia guardada basta
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => save(req, res))));
  }
});
