'use strict';
// La fiecare versiune nouă se schimbă numele de aici și VERSION din pwa.js.
const CACHE="caiet-3.1-web1";
const FILES=["./","app.css","ios.css","web.js","lang.js","data.js","core.js","ui.js","pwa.js","editor.js","pdf.js","jspdf.umd.min.js","font-regular.ttf","font-bold.ttf","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];
// Totul sau nimic: dacă un fișier nu se poate descărca, rămâne versiunea veche.
self.addEventListener("install",e=>e.waitUntil((async()=>{
 const got=await Promise.all(FILES.map(async f=>{const r=await fetch(f,{cache:"reload",credentials:"same-origin"});if(!r.ok||r.redirected)throw new Error(f);return [f,r]}));
 const c=await caches.open(CACHE);await Promise.all(got.map(([f,r])=>c.put(f,r)));await self.skipWaiting()})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith("caiet-")&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);
 if(e.request.method!=="GET"||u.origin!==location.origin||u.pathname.endsWith("/sw.js"))return;
 if(e.request.mode==="navigate"){
  e.respondWith(caches.open(CACHE).then(c=>c.match("./")).then(r=>r||fetch(e.request)));return}
 e.respondWith(caches.open(CACHE).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
