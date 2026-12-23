// The release builder supplies CACHE, ENTRY and FILES for this exact build.
const prefix='adventurers-dice-'
const paths=new Set(FILES)

async function prepare(){
  const cache=await caches.open(CACHE)
  // The root page and its generated bundles must always belong together.
  const home=await fetch('/',{cache:'reload'})
  if(!home.ok||!(await home.clone().text()).includes(ENTRY))throw Error('Release changed')
  await cache.put('/',home)
  // Limit parallel requests on mobile. No partial cache becomes active.
  for(let i=0;i<FILES.length;i+=5){
    await cache.addAll(FILES.slice(i,i+5).map(path=>new Request(new URL(path,self.location.origin),{cache:'reload'})))
  }
}
self.addEventListener('install',event=>{
  event.waitUntil(prepare().catch(async error=>{
    await caches.delete(CACHE)
    throw error
  }))
})

// Let open tabs finish using their current release before retiring it.
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const names=await caches.keys()
    await Promise.all(names.filter(name=>name.startsWith(prefix)&&name!==CACHE).map(name=>caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch',event=>{
  const {request}=event
  if(request.method!=='GET')return
  const url=new URL(request.url)
  if(url.origin!==self.location.origin)return
  // The roller reads preset parameters from location.search on the client.
  const home=request.mode==='navigate'&&(url.pathname==='/'||url.pathname==='/index.html')
  if(!home&&(!paths.has(url.pathname)||url.search))return
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE)
    return await cache.match(home?'/':url.pathname)||fetch(request)
  })())
})
