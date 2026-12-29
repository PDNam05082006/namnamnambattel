importScripts('/offline-files.js');
const prefix='nambattle-static-';
const name=prefix+self.bundle.version;
const paths=new Set(self.bundle.files);
async function download(){
  const cache=await caches.open(name);
  // One batch: a failed download never replaces a working release.
  await cache.addAll([...paths].map(path=>new Request(path,{cache:'reload'})));
}
self.addEventListener('install',event=>event.waitUntil(download()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  for(const key of await caches.keys()){
    if(key.startsWith(prefix)&&key!==name)await caches.delete(key);
  }
})()));
self.addEventListener('message',event=>{
  if(event.data==='activate')return event.waitUntil(self.skipWaiting());
  if(!['check','download'].includes(event.data))return;
  event.waitUntil((async()=>{
    let ready=false;
    try{
      if(event.data==='download')await download();
      const keys=await (await caches.open(name)).keys();
      const saved=new Set(keys.map(r=>new URL(r.url).pathname));
      ready=self.bundle.files.every(path=>saved.has(path));
    }finally{event.ports[0]?.postMessage(ready)}
  })());
});

// Media elements request individual byte ranges when seeking offline.
async function sliceAudio(response,range){
  const match=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(!match)return response;
  const blob=await response.blob();
  const start=match[1]?Number(match[1]):Math.max(0,blob.size-Number(match[2]));
  const end=match[2]&&match[1]?Math.min(blob.size-1,Number(match[2])):blob.size-1;
  if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+blob.size}});
  return new Response(blob.slice(start,end+1),{status:206,headers:{
    'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':String(end-start+1),
    'Content-Range':'bytes '+start+'-'+end+'/'+blob.size
  }});
}
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin)return;
  let path=url.pathname;
  if(path==='/grammar')return event.respondWith(Response.redirect(url.origin+'/grammar/'+url.search));
  if(path==='/'||path==='/grammar/')path+='index.html';
  if(!paths.has(path))return;
  event.respondWith((async()=>{
    const cached=await (await caches.open(name)).match(path);
    if(!cached)return fetch(req);
    if(path.endsWith('.mp3')&&req.headers.has('range'))return sliceAudio(cached,req.headers.get('range'));
    return cached;
  })());
});
