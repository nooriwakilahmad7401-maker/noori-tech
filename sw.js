const PREFIX = 'noori-portfolio-' + self.registration.scope + '-';
const CACHE = PREFIX + 'v2';
const HOME = new URL('index.html', self.registration.scope).href;
const ASSETS = ['index.html','api.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png'].map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install', event => {event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate', event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch', event=>{
 const req=event.request; const url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
 if(req.mode==='navigate'&&(url.pathname===new URL(self.registration.scope).pathname||url.pathname===new URL(HOME).pathname)){
  event.respondWith((async()=>{const cache=await caches.open(CACHE);try{const res=await fetch(req);if(res.ok&&res.headers.get('content-type')?.includes('text/html'))await cache.put(HOME,res.clone());if(res.ok)return res;return (await cache.match(HOME))||res;}catch(e){return (await cache.match(HOME))||Response.error();}})());return;
 }
 if(ASSETS.includes(url.href)&&url.href!==HOME){event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(req))||fetch(req);})());}
});
