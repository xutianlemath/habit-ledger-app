const BUILD_FILES = ["assets/index-0kGFhwqr.css","assets/index-raVPf3cU.js","icon-192.png","icon-512.png","index.html","manifest.webmanifest"];
const BUILD_VERSION = "854c05e41efcf676";
const scope = self.registration.scope;
const cachePrefix = `habit-ledger:${scope}:`;
const shell = new URL("index.html", scope).href;
const assets = new Set(BUILD_FILES.map((file) => new URL(file, scope).href));
const cacheName = cachePrefix + BUILD_VERSION;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll([...assets])));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then(async (keys) => {
    await Promise.all(keys.filter((key) => key.startsWith(cachePrefix) && key !== cacheName)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  }));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const address = url.origin + url.pathname;
  const isHome = request.mode === "navigate" && (address === scope || address === shell);
  if (!isHome && !assets.has(address)) return;

  event.respondWith(caches.open(cacheName).then(async (cache) => {
    return await cache.match(isHome ? shell : address) ?? fetch(request);
  }));
});
