const BUILD_FILES = ["assets/index-BKhZdv6A.js","assets/index-Dav0kkGi.css","icon-192.png","icon-512.png","index.html","manifest.webmanifest"];
const BUILD_VERSION = "d9aa8aebf567f3cf";
const BUILD_SHELL_SHA256 = "13ecb4122b5ebc5ede9007730d0521823818d1e79142993c163c30225858484b";
const scope = self.registration.scope;
const cachePrefix = `habit-ledger:${scope}:`;
const shell = new URL("index.html", scope).href;
const assets = new Set(BUILD_FILES.map((file) => new URL(file, scope).href));
const cacheName = cachePrefix + BUILD_VERSION;

async function cacheRelease() {
  // A browser or CDN may still have the previous index.html during a rollout.
  const shellURL = new URL(shell);
  shellURL.searchParams.set("version", BUILD_VERSION);
  const response = await fetch(shellURL, { cache: "reload" });
  if (!response.ok) throw new Error("Could not download the app shell");
  const digest = await crypto.subtle.digest("SHA-256", await response.clone().arrayBuffer());
  const checksum = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  if (checksum !== BUILD_SHELL_SHA256) throw new Error("App shell does not match this release");

  const cache = await caches.open(cacheName);
  await cache.addAll([...assets].filter((address) => address !== shell));
  await cache.put(shell, response);
  await self.skipWaiting();
}

self.addEventListener("install", (event) => {
  event.waitUntil(cacheRelease());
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
