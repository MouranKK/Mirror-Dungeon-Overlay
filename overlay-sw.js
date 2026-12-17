// R99：仅对本次显式版本化的资源复用缓存。入口和其他数据优先联网核对。
const CACHE='md-overlay-r105';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const keys=await caches.keys().catch(()=>[]);
  await Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const req=e.request, url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==location.origin||req.headers.has('range'))return;
  const name=url.pathname.split('/').pop();
  const revision=(url.search==='?v=R100'||url.search==='?v=R99')&&/\.(js|css)$/.test(name);
  const entry=['overlay.html','index.html','home.html','pc.html',''].includes(name);
  if(!revision&&!entry&&!/^overlay[.-]/.test(name))return;
  const key=entry?url.origin+url.pathname:req;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE).catch(()=>null);
    if(!cache)return fetch(req);
    if(revision){const hit=await cache.match(req);if(hit)return hit}
    let response;
    try{response=await fetch(req,{cache:'no-cache'})}
    catch(err){const saved=await caches.match(key);if(saved)return saved;throw err}
    const type=response.headers.get('Content-Type')||'';
    const valid=name.endsWith('.js')?/javascript/i.test(type):name.endsWith('.css')?/text\/css/i.test(type):!entry||/text\/html/i.test(type);
    if(response.ok&&valid&&!response.redirected&&!/no-store/i.test(response.headers.get('Cache-Control')||'')){
      const copy=response.clone();
      e.waitUntil(cache.put(key,copy).catch(()=>{}));
    }
    return response;
  })());
});
