// オフライン用。index.html などを更新したら VERSION の数字を1つ上げる（同じサイトの英語アプリの保存は消さない）
const VERSION='sansu-v6';
const FILES=['./','index.html','manifest.json','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('sansu-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// ネットにつながるときは最新を取りに行き、つながらないときは保存しておいたものを使う
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(VERSION).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))))});
