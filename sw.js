// Internet primeiro (o conteúdo muda); sem internet ou se demorar mais de 4 s, a última cópia.
// no-cache: pergunta ao GitHub se mudou, senão o navegador reaproveita o arquivo antigo por 10 minutos.
const CACHE = 'central-v22', BASE = ['./', 'index.html', 'estilo.css', 'nucleo.js', 'conteudo.js', 'config.js', 'editais.json', 'comum.js', 'app.js', 'figtree.woff2', 'icone.svg', 'cena.svg', 'icone-192.png', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('central-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const copia = () => caches.match(e.request, { ignoreSearch: true });
  const rede = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return r; });
  e.respondWith(Promise.race([rede, new Promise((_, no) => setTimeout(no, 4000))]).catch(() => copia().then(r => r || rede)));
});
