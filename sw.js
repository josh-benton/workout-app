// Keeps a copy of the app on the phone so it opens without a signal.
// It shows the saved copy right away and fetches any update for next time.
const CACHE = "workouts-app";
const FILES = ["./", "manifest.webmanifest", "icon-180.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.cache === "no-store") return; // the app checking for a new version: always ask the internet
  const key = e.request.mode === "navigate" ? "./" : e.request;
  const update = caches.open(CACHE).then(c => fetch(e.request, { cache: "no-cache" }).then(async r => {
    if (!r.ok) return r;
    const old = await c.match(key), when = x => Date.parse(x && x.headers.get("Last-Modified") || "") || 0;
    if (!(when(r) && when(r) < when(old))) await c.put(key, r.clone()); // the site can briefly hand out an older copy: never go back to it
    return r;
  }));
  e.waitUntil(update.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || update));
});
