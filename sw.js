/* Offline support. Online: always fetch fresh files and keep a copy. Offline: serve the copy. No version bump needed on deploy. */
const CACHE = "ccpanel-v2";
const SHELL = ["./", "index.html", "css/styles.css", "js/core/state.js", "js/core/draw.js", "js/core/editor.js", "js/core/partylines.js", "js/core/export.js", "js/core/import.js", "js/core/extras.js", "js/core/main.js", "js/features/csv.js", "js/features/dnd.js", "js/features/usage.js", "js/features/offline.js", "js/features/ids.js", "js/features/labels.js", "js/features/diff.js", "js/features/help.js",
  "help.html", "js/vendor/qrious.min.js", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("ccpanel-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("message", e => { if (e.data === "SKIP_WAITING") self.skipWaiting(); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m ||
    (r.mode === "navigate" ? caches.match("index.html") : Response.error()))));
});
