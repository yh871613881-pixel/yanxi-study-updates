const version='yanxi-mobile-1',base=new URL('./',self.location).href
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(['./','start.js','style.css','library.dat','manifest.webmanifest','icon.png','cat-logo.png'])
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('yanxi-mobile-')&&name!==version)await caches.delete(name)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(!e.request.url.startsWith(base)||e.request.method!=='GET')return
 e.respondWith((async()=>{
 const cache=await caches.open(version),r=await cache.match(e.request,{ignoreSearch:true})
 if(r)return r
 const res=await fetch(e.request)
 if(res.ok&&res.url.endsWith('.dat'))await cache.put(e.request,res.clone())
 return res
 })())
})
