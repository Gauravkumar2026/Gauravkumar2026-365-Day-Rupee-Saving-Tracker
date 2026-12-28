const CACHE_NAME = "rupee-365-shell-v1";
const ASSETS = ["./manifest.json", "./app-icon.svg"];

function appUrl() {
  const app = new URL(self.location.href).searchParams.get("app");
  return app ? new URL(decodeURIComponent(app), self.registration.scope).href : null;
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const page = appUrl();
    await cache.addAll(page ? [page, ...ASSETS] : ASSETS);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith("rupee-365-") && name !== CACHE_NAME).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const requestUrl = new URL(event.request.url);
    const cached = await caches.match(event.request);
    const isPage = event.request.mode === "navigate" || event.request.destination === "document";
    if (isPage) {
      try {
        const response = await fetch(event.request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(event.request, response.clone());
        }
        return response;
      } catch {
        return cached || Response.error();
      }
    }
    if (cached) return cached;
    try {
      const response = await fetch(event.request);
      if (response.ok && requestUrl.pathname.endsWith(".html")) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(event.request, response.clone());
      }
      return response;
    } catch {
      return cached || Response.error();
    }
  })());
});
