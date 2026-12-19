/* Nuestra Galería · Service Worker
   Guarda solo los archivos propios de la web (HTML, CSS, JS, iconos).
   Las fotos, videos y datos de Supabase nunca pasan por la caché. */
const CACHE = "galeria-v4";
const ASSETS = [
  "./",
  "index.html",
  "styles.css",
  "app.js",
  "manifest.json",
  "icon.svg",
  "icon-192.png",
  "icon-512.png",
  "apple-touch-icon.png"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin !== location.origin) return; // Supabase, CDN, etc. van directos a la red

  // Navegación (abrir la web): primero red, si no hay conexión usa la copia guardada
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then(r => {
          if (r && r.ok) {
            const copy = r.clone();
            caches.open(CACHE).then(c => c.put("index.html", copy)).catch(() => {});
          }
          return r;
        })
        .catch(() => caches.match("index.html").then(r => r || caches.match("./")))
    );
    return;
  }

  // Archivos estáticos: responde al instante desde la caché y actualiza en segundo plano
  e.respondWith((async () => {
    const cached = await caches.match(req);
    const fresh = fetch(req).then(r => {
      if (r && r.ok && r.type === "basic") {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return r;
    });
    if (cached) {
      e.waitUntil(fresh.catch(() => {}));
      return cached;
    }
    try {
      return await fresh;
    } catch {
      return cached || Response.error();
    }
  })());
});
