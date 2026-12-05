// minimale service worker: alleen nodig zodat Android de pagina als app wil installeren. Niets wordt gecachet.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
