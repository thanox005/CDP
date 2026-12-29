/* Cofre Digital: busca a versão nova primeiro; sem internet ou com sinal fraco, usa a cópia salva. */
const CACHE = 'cofre-v3';
const ARQUIVOS = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('cofre-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const salvo = () => caches.match(e.request, { ignoreSearch: true });
  const rede = fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
    return r;
  });
  // 4 segundos sem resposta: mostra a cópia salva, se houver.
  const demora = new Promise(ok => setTimeout(ok, 4000)).then(salvo).then(r => r || rede);
  e.respondWith(Promise.race([rede, demora]).catch(() => salvo().then(r => r || Response.error())));
});
