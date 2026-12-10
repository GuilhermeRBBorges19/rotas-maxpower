/* Rotas Maxpower — guarda o aplicativo para abrir sem internet. Rotas, endereços e mapa continuam vindo da internet. */
const VERSAO = 'rotas-v13';
const APP = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSAO).then(c => c.addAll(APP)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // páginas do próprio app: tenta a versão nova na internet; sem internet, usa a guardada
  if (u.origin === location.origin) {
    // sinal fraco: espera a versão nova até 4 s; depois abre a guardada (a nova fica para a próxima vez)
    const guardada = () => caches.match(e.request).then(r => r || caches.match('./index.html'));
    const rede = fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSAO).then(x => x.put(e.request, c)); } return r; });
    e.respondWith(new Promise(ok => {
      let feito = false;
      const fim = r => { if (!feito && r) { feito = true; ok(r); } };
      const t = setTimeout(() => guardada().then(fim), 4000);
      rede.then(r => { clearTimeout(t); fim(r); }).catch(() => { clearTimeout(t); guardada().then(r => fim(r || Response.error())); });
    }));
    return;
  }
  // mapa (Leaflet) e fontes já vêm dentro do index.html: nada de bibliotecas de terceiros
  // rotas, endereços e mapa: sempre da internet (o app tem modo estimativa se falhar)
});
