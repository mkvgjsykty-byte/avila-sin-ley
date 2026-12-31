// Primero la red (para recibir versiones nuevas); sin cobertura, la copia guardada.
const C = 'fogon-1', F = ['./', 'index.html', 'app.css', 'logica.js', 'pdf.js', 'app.js', 'manifest.webmanifest', 'icono-192.png', 'icono-180.png', 'icono-512.png', 'lib/dseg.woff2', 'lib/barlow-400.woff2', 'lib/barlow-600.woff2', 'lib/barlow-800.woff2', 'lib/jspdf.umd.min.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('fogon-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const corte = new AbortController(), t = setTimeout(() => corte.abort(), 3000);
  e.respondWith(fetch(e.request, { signal: corte.signal }).then(r => { clearTimeout(t); if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; })
    .catch(async () => (await caches.open(C)).match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
