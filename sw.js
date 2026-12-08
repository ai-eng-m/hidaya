const C='hidaya-v15';
const AC='hidaya-audio';
const FILES=["./", "index.html", "style.css", "app.js", "audio.js", "azkar.js", "manifest.webmanifest", "icon.svg", "q1.json", "q2.json", "q3.json", "q4.json", "q5.json", "q6.json", "q7.json", "q8.json", "q9.json", "q10.json", "q11.json", "q12.json", "q13.json"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(FILES.map(f=>fetch(f,{cache:'reload'}).then(r=>{if(r.ok)return c.put(f,r)})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!==AC).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  const font=/(fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname);
  const audioHost=/(cdn\.mp3quran\.net|cdn\.islamic\.network)$/.test(u.hostname);
  if(audioHost){e.respondWith(caches.open(AC).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));return}
  if(u.origin!==location.origin&&!font)return;
  const data=/\/q\d+\.json$/.test(u.pathname)||font;
  if(data){e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(e.request,cp))}return res})));return}
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(e.request,cp,{}).catch(()=>{}))}return res}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
