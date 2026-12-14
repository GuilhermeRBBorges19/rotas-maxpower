/* Rotas Maxpower mudou para https://rotas.maxpowerenergia.com/ (14/12/2026).
   Este aplicativo antigo apaga o que guardou no aparelho, deixa de funcionar sem internet e abre o aviso do endereço novo. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) await caches.delete(k);
    await self.registration.unregister();
    for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
  })());
});
