const scope=new URL(self.registration.scope);
const prefix='dyc:'+scope.pathname+':', name=prefix+'__VERSION__';
const offline=new URL('offline.html',scope).href;
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.add(offline))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==name).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname)||r.headers.has('Range'))return;
 const path=u.pathname.slice(scope.pathname.length);
 if(/^(api|admin)\//.test(path))return;
 if(r.mode==='navigate'&&(!path||path.endsWith('.html')||/^[a-z]{2}\/$/.test(path))){
  e.respondWith(fetch(r).catch(async()=> (await caches.open(name)).match(offline)));return;
 }
 if(!/^assets\/[\w.-]+-[\w-]{8}\.(css|js|woff2)$/.test(path))return;
 e.respondWith((async()=>{const c=await caches.open(name);const hit=await c.match(r);if(hit)return hit;
 const res=await fetch(r);if(res.ok&&!res.redirected)await c.put(r,res.clone()).catch(()=>{});return res;})());
});
