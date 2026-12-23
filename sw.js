const CACHE='sumpel-wheel-v0.1.4';
const FILES=['./','./index.html','./settings.html','./style.css?v=0.1.4','./wheel-core.js','./wheel-photo-core.js?v=0.1.4','./wheel-photos.js?v=0.1.4','./wheel-config.js?v=0.1.4','./app.js?v=0.1.4','./settings.js?v=0.1.4','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('sumpel-wheel-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
  const url=new URL(req.url),scope=new URL(self.registration.scope);
  if(!url.pathname.startsWith(scope.pathname))return;
  if(req.mode==='navigate'){
    event.respondWith(fetch(req).catch(async()=>{
      const cache=await caches.open(CACHE);
      return await cache.match(req,{ignoreSearch:true})||await cache.match(url.pathname.endsWith('/settings.html')?'./settings.html':'./index.html');
    }));return;
  }
  event.respondWith(caches.open(CACHE).then(cache=>cache.match(req)).then(cached=>cached||fetch(req)));
});
