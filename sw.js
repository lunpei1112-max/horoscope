const V='horo-v1.16',F=['./','index.html','style.css','astro.js','content.js','app.js','extra.js','rising.js','weekly.js','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('horo-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// 有網路時每次向網站確認新版（不吃瀏覽器的 10 分鐘暫存），離線用快取
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).searchParams.has('upd'))return;e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
