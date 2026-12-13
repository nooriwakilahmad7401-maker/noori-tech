const PREFIX = 'university-notes-web:' + self.registration.scope;
const CACHE = PREFIX + 'v1';
const SHELL = new URL('index.html', self.registration.scope).href;
const ASSETS = [
    'index.html', 'web.css', 'web.js', 'manifest.webmanifest',
    'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'
].map(path => new URL(path, self.registration.scope).href);
const HOME = new URL(self.registration.scope).pathname;
const INDEX = new URL(SHELL).pathname;

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE);
        await cache.addAll(ASSETS.map(url => new Request(url, {cache: 'reload'})));
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)));
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', event => {
    const request = event.request;
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.origin !== self.location.origin) return;
    const localPage = request.mode === 'navigate' && [HOME, INDEX].includes(url.pathname);
    if (!localPage && !ASSETS.includes(url.href)) return;
    event.respondWith((async () => {
        const cache = await caches.open(CACHE);
        return (await cache.match(localPage ? SHELL : request)) || fetch(request);
    })());
});
