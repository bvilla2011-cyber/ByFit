const CACHE="byfit-v5-workout-actions";
const FILES=["./","./index.html","./manifest.webmanifest","./icon.svg"];
const pageURL=new URL("./index.html",self.registration.scope).href;
self.addEventListener("install",event=>event.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll(FILES.map(url=>new Request(url,{cache:"reload"})));await self.skipWaiting()})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(key=>key.startsWith("byfit-")&&key!==CACHE).map(key=>caches.delete(key)));await self.clients.claim()})()));
self.addEventListener("fetch",event=>{
  if(event.request.method!=="GET")return;
  if(event.request.mode==="navigate"||new URL(event.request.url).pathname.endsWith("/index.html")){
    event.respondWith((async()=>{try{const fresh=await fetch(event.request,{cache:"no-store"});if(fresh.ok){const c=await caches.open(CACHE);await c.put(pageURL,fresh.clone())}return fresh}catch(_){return (await caches.match(pageURL))||caches.match("./")}})());
    return;
  }
  event.respondWith((async()=>{const cached=await caches.match(event.request);if(cached)return cached;try{return await fetch(event.request)}catch(_){return Response.error()}})());
});