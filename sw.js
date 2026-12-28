/* Staff Profile service worker: app shell + Quran audio cached on the device so everything works offline. */
const V='dpt-20261228k';
const SHELL=['./','./index.html','./dept.js','./manifest.webmanifest'];

self.addEventListener('install',()=>{
  self.skipWaiting();
  self.__precache=(async()=>{
    const c=await caches.open(V);
    await Promise.all(SHELL.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})));
  })();
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    /* an update (not a first install) must land on the FIRST open: purge old caches, take over, and reload open windows through this worker */
    let hadOld=false;
    for(const k of await caches.keys())if(/^dpt-/.test(k)&&k!==V){hadOld=true;await caches.delete(k)}
    await self.clients.claim();
    if(hadOld){
      try{
        const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
        for(const c of cs){try{ if(c.url.indexOf(self.location.origin)===0) c.navigate(c.url); }catch(err){}}
      }catch(err){}
    }
  })());
});

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;           /* external hosts (fallback audio, firebase, youtube) go straight to the network */
  if(/\.mp3$/i.test(url.pathname)){                       /* audio: cache first, so it plays with no network */
    e.respondWith((async()=>{
      const c=await caches.open(V);
      const hit=await c.match(req,{ignoreSearch:true});
      if(hit)return hit;
      try{const r=await fetch(req);if(r&&r.ok)c.put(req,r.clone());return r}catch(err){return new Response('',{status:504,statusText:'offline'})}
    })());
    return;
  }
  e.respondWith((async()=>{                                /* page + scripts: network first (bypassing the browser HTTP cache), cache when offline */
    try{
      let r;
      try{ r=await fetch(new Request(req,{cache:'no-store'})); }
      catch(e1){ r=await fetch(req); }
      if(r&&r.ok&&r.type==='basic'){const c=await caches.open(V);c.put(req,r.clone())}
      return r;
    }catch(err){
      const c=await caches.open(V);
      const hit=(await c.match(req,{ignoreSearch:true}))||(await c.match('./index.html'));
      if(hit)return hit;
      return new Response('',{status:504,statusText:'offline'});
    }
  })());
});
