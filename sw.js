'use strict';
const V = 'fitplan-v8';
const CORE = ['./', 'index.html', 'styles.css', 'data.js', 'calc.js', 'app1.js', 'app2.js', 'app3a.js', 'app3b.js', 'exinfo.js', 'app4.js', 'app5.js', 'app6.js', 'app7.js', 'app8.js', 'app9.js', 'app10.js', 'app11.js','app12.js','app13.js','app14.js','app15.js', 'app16.js', 'app17.js', 'app18.js','lang_fr.js','lang_pt.js','lang_it.js', 'logo.svg', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin && u.hostname !== 'cdn.jsdelivr.net') return; // Open Food Facts siempre por red
  e.respondWith(caches.match(r).then(hit => {
    const net = fetch(r).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => hit || caches.match('index.html'));
    return hit || net;
  }));
});

/* Avisos aproximados en segundo plano (Periodic Background Sync, solo Android/Chrome con la app instalada) */
self.addEventListener('periodicsync', e => {
  if (e.tag !== 'fp-remind') return;
  e.waitUntil((async () => {
    const c = await caches.open('fp-rem'), r = await c.match('rem.json'); if (!r) return;
    const cfg = await r.json(); if (!cfg.on) return;
    const now = new Date(), nm = now.getHours() * 60 + now.getMinutes(), day = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][now.getDay()], key = now.toISOString().slice(0, 10);
    const sr = await c.match('shown.json'), shown = sr ? await sr.json() : {};
    if (shown.d !== key) { shown.d = key; shown.k = []; }
    for (const it of cfg.list) {
      const [h, m] = it.t.split(':').map(Number), t = h * 60 + m, id = it.t + it.n;
      if (!it.days.includes(day) || shown.k.includes(id)) continue;
      if (nm >= t && nm - t <= 90) { shown.k.push(id); await self.registration.showNotification(it.n, { body: it.b, icon: 'icon-192.png', badge: 'icon-192.png', tag: id }); }
    }
    await c.put('shown.json', new Response(JSON.stringify(shown)));
  })());
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow('./'))); });
