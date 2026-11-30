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

self.addEventListener("push",event=>{
 let data={};try{data=event.data?.json()||{};}catch{}
 event.waitUntil(self.registration.showNotification("Offer Atelier",{body:typeof data.body==="string"?data.body:"New inventory updates",icon:"/atelier-icon-192.png",tag:"atelier-inventory",data:{url:"/studio"}}));
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();event.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(async clients=>{for(const client of clients){if(new URL(client.url).origin===self.location.origin){await client.focus();if("navigate" in client)await client.navigate("/studio");return;}}return self.clients.openWindow("/studio");}));
});
