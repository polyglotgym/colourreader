const BUILD = "2026-12-11a";
const CACHE = "colourreader-" + BUILD;

const REQUIRED = [
  "./",
  "index.html",
  "styles.css",
  "engines-switchreader.js",
  "engines-new.js",
  "app.js"
];

const OPTIONAL = [
  "manifest.json",
  "icon.svg",
  "apple-touch-icon.png",
  "web-app-manifest-192x192.png",
  "web-app-manifest-512x512.png"
];

function fetchFresh(url) {
  return fetch(new Request(url, { cache: "reload" }));
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(REQUIRED.map(async url => {
      const response = await fetchFresh(url);
      if (!response.ok) throw new Error("Could not cache " + url);
      await cache.put(url, response);
    }));
    await Promise.all(OPTIONAL.map(async url => {
      try {
        const response = await fetchFresh(url);
        if (response.ok) await cache.put(url, response);
      } catch (e) { /* optional asset skipped */ }
    }));
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(
      names
        .filter(n => n.startsWith("colourreader-") && n !== CACHE)
        .map(n => caches.delete(n))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isHtmlNav = request.mode === "navigate" && !/\.[a-z0-9]+$/i.test(url.pathname);

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = isHtmlNav ? "./" : request;
    const saved = await cache.match(key, { ignoreSearch: true });
    if (saved) return saved;
    try {
      return await fetch(request);
    } catch (e) {
      if (isHtmlNav) {
        const home = await cache.match("index.html", { ignoreSearch: true });
        if (home) return home;
      }
      throw e;
    }
  })());
});
