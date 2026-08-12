const CACHE="rota-granja-v4";
const APP=["./","./index.html","./styles.css","./app.js","./favicon.svg","./manifest.webmanifest"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(APP)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
  if(event.request.method!=="GET")return;
  const url=new URL(event.request.url);

  // Chamadas externas (mapa, fontes e roteador) devem chegar diretamente
  // ao serviço original. Nunca substitua JSON externo pelo index.html.
  if(url.origin!==self.location.origin)return;

  const isNavigation=event.request.mode==="navigate";
  event.respondWith(
    fetch(event.request)
      .then(response=>{
        if(response.ok){
          const copy=response.clone();
          caches.open(CACHE).then(cache=>cache.put(event.request,copy));
        }
        return response;
      })
      .catch(()=>caches.match(event.request).then(response=>response||(isNavigation?caches.match("./index.html"):Response.error())))
  );
});
