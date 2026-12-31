const C='icode-v8';
const F=['./','index.html','style.css','app.js','voice.js','cover.js','https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js','manifest.webmanifest','icon-192.png','icon-512.png','maskable-512.png','apple-180.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(e.request.method==='POST'&&u.origin===self.location.origin&&u.pathname.endsWith('/share')){e.respondWith((async()=>{const f=(await e.request.formData()).get('audio');
  if(f){const c=await caches.open('icode-partage');await c.put('audio',new Response(f,{headers:{'Content-Type':f.type}}))}return Response.redirect('./index.html?partage',303)})());return}
 if(e.request.method!=='GET'||(u.origin!==self.location.origin&&u.hostname!=='cdnjs.cloudflare.com'))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const x=r.clone();caches.open(C).then(c=>c.put(e.request,x))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
