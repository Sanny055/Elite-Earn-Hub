/* Elite Earn Hub - service worker (offline shell). Supabase/API calls hamesha network se jaate hain. */
const CACHE = 'elite-earn-hub-v2';
const SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'badge-96.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(
    fetch(r)
      .then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('./')))
  );
});


/* ===== PUSH NOTIFICATIONS (Android / Chrome) ===== */
self.addEventListener("push", event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; }
  catch (e) { data = { title: "Elite Earn Hub", body: event.data ? event.data.text() : "" }; }
  const title = data.title || "Elite Earn Hub";
  const options = {
    body: data.body || "",
    icon: new URL("icon-512.png", self.registration.scope).href,   // bada logo (right side par)
    badge: new URL("badge-96.png", self.registration.scope).href,  // status bar ka chhota icon
    tag: data.tag || "eeh-" + Date.now(),
    renotify: true,
    vibrate: [200, 100, 200],
    timestamp: Date.now(),
    data: { url: data.url || "./" },
    actions: [{ action: "open", title: "Open app" }]
  };
  event.waitUntil(self.registration.showNotification(title, options));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "./";
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const c of list) { if ("focus" in c) return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
