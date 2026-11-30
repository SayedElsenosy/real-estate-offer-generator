const CACHE="atelier-offline-v1";
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(["/atelier-offline.html","/atelier-icon.svg","/atelier-icon-192.png"])).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("atelier-offline-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 const r=event.request,u=new URL(r.url);
 if(r.method!=="GET"||u.origin!==self.location.origin||u.pathname.startsWith("/api/")||u.pathname.startsWith("/admin")||u.pathname.startsWith("/access")||u.pathname.startsWith("/public-entry"))return;
 // Never cache authenticated HTML, live inventory, prices, PDF or marketing files.
 if(r.mode==="navigate")event.respondWith(fetch(r).catch(()=>caches.match("/atelier-offline.html")));
 else if(["/atelier-icon.svg","/atelier-icon-192.png"].includes(u.pathname))event.respondWith(caches.match(r).then(c=>c||fetch(r)));
});
