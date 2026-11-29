/* MasrGuide v2.4 — service worker (PWA).
   NETWORK-FIRST for the app shell (index.html, app.js, data, i18n, styles,
   config) with a cache fallback when offline, so a returning visitor
   always gets the newest version (incl. the app-lock check). The lock
   SCREEN itself is DOM rendered from a live Firestore read — it is never
   cached. Firebase/Firestore hosts are NEVER intercepted or cached: the
   lock state and all live data always come from the network.
   Bump CACHE on every app-shell release. */
const CACHE = "masrguide-v2-14";
const SHELL = [
  "./", "./index.html",
  "./styles.css?v=3.5", "./app.js?v=4.0", "./auth.js?v=1.0", "./i18n-v2.js?v=3.5",
  "./data-v2.js?v=3.5", "./nearby-services.js?v=3.2", "./firebase-config.js?v=2.8",
  "./manifest.json",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-512-maskable.png"
];
const SHELL_RE = /(^|\/|\?)(index\.html|app\.js|auth\.js|data-v2\.js|i18n-v2\.js|nearby-services\.js|styles\.css|firebase-config\.js|manifest\.json)(\?|$)/;

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.all(SHELL.map((u) => c.add(u).catch(() => null)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

function sameOrigin(url) {
  try { return new URL(url).origin === self.location.origin; } catch (e) { return false; }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = req.url;
  // Firebase / Firestore / Google APIs: never intercept, never cache.
  if (/firestore\.googleapis\.com|identitytoolkit\.googleapis\.com|firebaseinstallations\.googleapis\.com|securetoken\.googleapis\.com|gstatic\.com\/firebasejs/.test(url)) return;
  if (sameOrigin(url) && SHELL_RE.test(url)) {
    // App shell: network-first, cache fallback offline.
    e.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone())).catch(() => {});
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || caches.match(req, { ignoreSearch: true })).then((hit) => hit || new Response("offline", { status: 503 })))
    );
    return;
  }
  if (/wikimedia\.org/.test(url)) {
    // Photo thumbs: stale-while-revalidate.
    e.respondWith(
      caches.match(req).then((hit) => {
        const net = fetch(req).then((res) => {
          if (res && res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone())).catch(() => {});
          return res;
        }).catch(() => null);
        return hit || net.then((res) => res || new Response("", { status: 504 }));
      })
    );
    return;
  }
  // Everything else (Leaflet CDN, tiles): network-first.
  e.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok && /^https/.test(url)) {
        caches.open(CACHE).then((c) => c.put(req, res.clone())).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req))
  );
});
