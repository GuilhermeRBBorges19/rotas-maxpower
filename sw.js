/* Rotas Maxpower — guarda o aplicativo para abrir sem internet. Rotas, endereços e mapa continuam vindo da internet. */
const VERSAO = 'rotas-v27';
const APP = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSAO).then(c => c.addAll(APP)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('rotas-') && k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // páginas do próprio app: tenta a versão nova na internet; sem internet, usa a guardada
  if (u.origin === location.origin) {
    // sinal fraco: espera a versão nova até 4 s; depois abre a guardada (a nova fica para a próxima vez)
    // guarda só os arquivos do app, sem o que vem depois do "?" (ex.: código de rastreio não fica no aparelho)
    const base = new URL(self.registration.scope).pathname;
    const nome = u.pathname.startsWith(base) ? './' + u.pathname.slice(base.length) : null;
    const chave = nome === './' ? './index.html' : nome;
    const guardada = () => (chave && APP.includes(chave) ? caches.match(chave) : caches.match(e.request, { ignoreSearch: true })).then(r => r || caches.match('./index.html'));
    const rede = fetch(e.request).then(r => { if (r.ok && chave && APP.includes(chave)) { const c = r.clone(); caches.open(VERSAO).then(x => x.put(chave, c)); } return r; });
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

// Avisos no celular (14/12/2026): a mensagem chega cifrada do serviço de push do aparelho (sem serviço de terceiros)
// e vem sem o nome do cliente. Tocar no aviso abre (ou traz para frente) o Rotas na aba indicada.
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { corpo: e.data ? e.data.text() : '' }; }
  const titulo = String(d.titulo || 'Rotas Maxpower').slice(0, 120);
  e.waitUntil(self.registration.showNotification(titulo, {
    body: String(d.corpo || '').slice(0, 1500), tag: d.tag || undefined, renotify: !!d.tag,
    icon: './icon-192.png', badge: './icon-192.png', data: { url: String(d.url || '#entregas') }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const destino = new URL((e.notification.data && e.notification.data.url) || '#entregas', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(janelas => {
    const minha = janelas.find(j => j.url.startsWith(self.registration.scope));
    // janela já aberta: só muda de aba (sem recarregar, para não perder o que ainda não foi enviado)
    if (minha) { minha.postMessage({ tipo: 'rotas-abrir', url: destino }); return minha.focus(); }
    return self.clients.openWindow(destino);
  }));
});
