// Funciona offline depois do primeiro acesso. Com internet, busca sempre a versão nova.
const CACHE = 'minim-quiz-2';
const ARQUIVOS = ['./', 'index.html', 'controle.html', 'apresentador.html', 'manifest.webmanifest', 'css/base.css', 'css/app.css', 'fontes/inter-tight.woff2', 'dados/perguntas.json',
  'vendor/peerjs.min.js', 'vendor/qrcode.js', 'icones/icone.svg', 'icones/icone-192.png', 'icones/icone-512.png',
  ...['app', 'banco', 'ble', 'controle', 'entradas', 'luzes', 'motor', 'opcoes', 'protocolo', 'relogio', 'sala', 'som', 'telas', 'celular'].map(x => `js/${x}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const guardado = () => c.match(e.request, { ignoreSearch: true });
    try {
      const r = await Promise.race([fetch(e.request), new Promise((_, x) => setTimeout(x, 8000))]);
      if (r.ok) c.put(e.request, r.clone());
      return r;
    } catch { return (await guardado()) ?? (e.request.mode === 'navigate' ? c.match('index.html') : fetch(e.request)); }
  })());
});
