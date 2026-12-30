const root=self.registration.scope
const prefix='tw-map:'+root+':',version=prefix+'3'
const files=['./','index.html','ui.css','atlas.png','bold.woff','sprites.js','maps.js','regions.js','battle.js','app.js','render.js','manifest.json','icon-192.png','icon-512.png','OFL.txt']
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const store=await caches.open(version)
 await store.addAll(files.map(f=>new Request(new URL(f,root),{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const r=event.request
 if(r.method!=='GET'||!r.url.startsWith(root))return
 event.respondWith((async()=>{
 const store=await caches.open(version)
 return (await store.match(r,{ignoreSearch:true}))||(r.mode==='navigate'?await store.match(root):null)||fetch(r)
 })())
})
