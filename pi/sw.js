const C='mulsori-pi-v2',F=['./','index.html','privacy.html','terms.html','manifest.webmanifest','../icon-192.png','../icon-512.png','../bg/rain1.jpg','../bg/rain2.jpg','../bg/rain3.jpg','../bg/rain4.jpg','../bg/rain5.jpg','../bg/rain6.jpg','../bg/rain7.jpg','../bg/rain8.jpg','../bg/rain9.jpg','../bg/rain10.jpg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('mulsori-pi')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(e.request,cp));return res})))});
