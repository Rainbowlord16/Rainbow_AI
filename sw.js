const CACHE_NAME = "rainbow-ai-shell-v3";
const APP_SHELL = [
  "./",
  "./index.html",
  "./homepage.html",
  "./languagebook.html",
  "./calculator.html",
  "./manifest.webmanifest",
  "./rainbow-mobile-app.css",
  "./rainbow-spacing-refinement.css",
  "./rainbow-visual-refinement.css",
  "./rainbow-app-updates.css",
  "./rainbow-app-updates.bundle.js",
  "./rainbow-ecosystem.css",
  "./rainbow-ecosystem.js",
  "./rainbow-touch-compat.js",
  "./pwa-register.js",
  "./RAINBOW_favicon.svg",
  "./RAINBOW_logo.svg",
  "./icon-dark.png",
  "./icon-light.png",
  "./icon-transparent.png"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache =>
    cache.addAll(APP_SHELL).catch(error => {
      console.warn("Some Rainbow AI shell files could not be cached:", error);
    })
  ));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith("rainbow-ai-shell-") && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (/\/call\/predict|\/api\//i.test(url.pathname)) return;

  event.respondWith((async () => {
    try {
      const freshRequest = new Request(request, { cache: "no-cache" });
      const response = await fetch(freshRequest);
      if (response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      const cached = await caches.match(request);
      if (cached) return cached;
      if (request.mode === "navigate") {
        return (await caches.match("./index.html")) || Response.error();
      }
      throw error;
    }
  })());
});
