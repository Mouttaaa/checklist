// Deixa o app instalado abrir sem internet. Busca na rede primeiro, para a atualização chegar sozinha.
const CACHE = 'checklist';
const ARQUIVOS = ['./', 'index.html', 'style.css', 'tokens.css', 'base.css', 'items.js', 'core.js', 'ui.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => skipWaiting())));

addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copia))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
