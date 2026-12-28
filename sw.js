// Offline spielbar: erst das Netz fragen, sonst die gespeicherte Kopie
const C='lapblitz-7-gears-steering';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','three.min.js','schrift.woff2','config.js','rangliste.js','physics.js','manifest.webmanifest','icon-192.png'])));self.skipWaiting()});
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 e.respondWith(fetch(r).then(a=>{if(a.ok){const k=a.clone();caches.open(C).then(c=>c.put(r,k))}return a}).catch(()=>caches.match(r,{ignoreSearch:true})));
});
