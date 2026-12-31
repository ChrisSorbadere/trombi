const CACHE_VERSION = 'trombi-v2.0.0';
const STATIC = ['./', './index.html', './style.css', './manifest.json', './favicon.ico',
  ...['icones', 'base', 'donnees', 'ecrans', 'jeux', 'verrou', 'maj', 'demarrage'].map(n => `./js/${n}.js`),
  './fonts/newsreader.woff2', './fonts/public-sans.woff2',
  './icons/icon-192.png', './icons/icon-512.png', './icons/favicon-32.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_VERSION).then(c => c.addAll(STATIC.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
// Stockage partagé avec les autres applis de chrissorbadere.github.io : n'effacer que ses propres caches
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('trombi-') && k !== CACHE_VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Tout vient du même cache, pour ne jamais mélanger deux versions ; version.json passe toujours par le réseau
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/version.json')) return;
  const cle = e.request.mode === 'navigate' ? './index.html' : e.request;
  e.respondWith(caches.open(CACHE_VERSION).then(c => c.match(cle, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
