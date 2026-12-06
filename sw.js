const CACHE_NAME = "rainbow-ai-shell-v1";
const APP_SHELL = [
  "./",
  "./index.html",
  "./homepage.html",
  "./languagebook.html",
  "./calculator.html",
  "./manifest.webmanifest",
  "./rainbow-mobile-app.css",
  "./rainbow-ecosystem.css",
  "./rainbow-ecosystem.js",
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
  event.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(key => key.startsWith("rainbow-ai-shell-") && key !== CACHE_NAME)
      .map(key => caches.delete(key)))
  ));
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (/\/call\/predict|\/api\//i.test(url.pathname)) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(async () =>
      (await caches.match(request)) || (await caches.match("./index.html"))
    ));
    return;
  }

  event.respondWith(caches.match(request).then(cached =>
    cached || fetch(request).then(response => {
      if (response.ok && url.pathname.startsWith(new URL("./", self.location).pathname)) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    })
  ));
});
