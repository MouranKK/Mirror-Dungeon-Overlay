// R99 / 1.17.9+：对带显式版本号（?v=...）的静态 js/css 复用本地缓存以省流量、提速；
// HTML 入口与未带版本号的数据文件始终优先联网核对，确保发新版时立刻生效不卡旧缓存。
const CACHE='md-overlay-v1';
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
  if(name==='overlay-sw.js')return;
  const revision=/^\?v=[\w.-]+$/.test(url.search)&&/\.(js|css)$/.test(name);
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
