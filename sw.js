/* Offline cache. SECURITY: only same-origin, successful (200) responses are stored, so an error page or a
   response from another site can never be cached and replayed. Change the version number when files change. */
const C='bfsuma-v14';
const F=['./','index.html','styles.css','early.js','display.js','lock.js','storage.js','backup.js','app.js','install.js','help.js','whatsnew.js','refresh.js','pwa.js','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','logo-mark.png','logo-word.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==self.location.origin)return;
  e.respondWith(fetch(r).then(res=>{
    if(res.ok&&res.type==='basic'){const copy=res.clone();caches.open(C).then(x=>x.put(r,copy))}
    return res
  }).catch(()=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):Response.error()))))
});
