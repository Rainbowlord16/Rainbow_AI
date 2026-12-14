const CACHE_NAME = "rainbow-ai-shell-v56";
const APP_SHELL = [
  "./",
  "./index.html",
  "./auth.html",
  "./auth.css",
  "./auth.js",
  "./homepage.html",
  "./languagebook.html",
  "./calculator.html",
  "./manifest.webmanifest",
  "./rainbow-mobile-app.css",
  "./rainbow-spacing-refinement.css",
  "./rainbow-visual-refinement.css",
  "./rainbow-layout-fixes.css",
  "./rainbow-motion-design.css",
  "./rainbow-clarity-pass.css",
  "./rainbow-svg-universal-motion.css",
  "./rainbow-minimal-refinements.css",
  "./rainbow-final-polish.css",
  "./rainbow-device-experience.css",
  "./rainbow-frontend-finish.css?v=2",
  "./rainbow-responsive-layouts.css",
  "./rainbow-mobile-layout-hotfix.css",
  "./rainbow-squircle-polish.css",
  "./rainbow-app-updates.css",
  "./rainbow-app-updates.bundle.js",
  "./rainbow-ecosystem.css",
  "./rainbow-ecosystem.js",
  "./rainbow-pages-routing.js",
  "./rainbow-touch-compat.js",
  "./pwa-register.js",
  "./rainbow-nano-particles.js",
  "./rainbow-mobile-navigation.js",
  "./RAINBOW_favicon.svg",
  "./rainbow-logo-cutout.png",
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
      const page = event.clientId ? await self.clients.get(event.clientId) : null;
      const pageUrl = page?.url ? new URL(page.url) : null;
      const refreshVersion = pageUrl?.searchParams.get("_rw_version");
      const refreshToken = pageUrl?.searchParams.get("_rw_refresh");
      const target = new URL(request.url);

      // During an explicit update, version every same-origin asset request too.
      // This prevents the browser HTTP cache from reusing old CSS or JavaScript.
      if (refreshVersion && refreshToken && target.origin === self.location.origin) {
        target.searchParams.set("_rw_version", refreshVersion);
        target.searchParams.set("_rw_refresh", refreshToken);
      }

      const freshRequest = new Request(target.toString(), {
        method: "GET",
        headers: request.headers,
        credentials: "same-origin",
        redirect: "follow",
        referrer: request.referrer,
        referrerPolicy: request.referrerPolicy,
        cache: "no-store"
      });
      const response = await fetch(freshRequest);
      if (response.ok && !(refreshVersion && refreshToken)) {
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
