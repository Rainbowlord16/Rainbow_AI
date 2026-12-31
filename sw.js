const CACHE_NAME = "rainbow-ai-shell-v100";
const APP_SHELL = [
  "./RAINBOW_favicon.svg",
  "./RAINBOW_logo.svg",
  "./auth.html",
  "./calculator.html",
  "./css/account/auth.css",
  "./css/brand/brand-refresh.css",
  "./css/brand/brand-refresh.css?v=1",
  "./css/brand/explore-brand-polish.css",
  "./css/brand/hover-visibility.css",
  "./css/brand/logo-render-fix.css",
  "./css/brand/sidebar-logo-size.css",
  "./css/brand/sidebar-brand-morph.css",
  "./css/brand/squircle-brand-assets.css",
  "./css/brand/theme-logo-motion-polish.css",
  "./css/brand/two-image-branding.css",
  "./css/components/app-updates.css",
  "./css/components/avatar-studio.css",
  "./css/components/background-generation-ui.css",
  "./css/components/clarity-pass.css",
  "./css/components/final-polish.css",
  "./css/components/final-polish.css?v=2",
  "./css/components/frontend-finish.css",
  "./css/components/frontend-finish.css?v=8",
  "./css/components/icon-interaction-outline.css",
  "./css/components/minimal-refinements.css",
  "./css/components/navigation-personalization.css",
  "./css/components/sidebar-spectrum-edge.css",
  "./css/components/sidebar-toggle-contract.css",
  "./css/components/squircle-polish.css",
  "./css/components/visual-refinement.css",
  "./css/components/workspace-windows.css",
  "./css/core/auth-gate.css",
  "./css/core/foundation.css",
  "./css/entrypoints/01-early-shell.css",
  "./css/entrypoints/02-vendor.css",
  "./css/entrypoints/03-workspace-core.css",
  "./css/entrypoints/04-workspace-finish.css",
  "./css/layout/home-experience.css",
  "./css/layout/home-experience.css?v=9",
  "./css/layout/layout-fixes.css",
  "./css/marketing/ecosystem.css",
  "./css/motion/crafted-icon-motion.css",
  "./css/motion/motion-design.css",
  "./css/motion/semantic-icon-motion.css",
  "./css/motion/svg-animation-keyframes.css",
  "./css/motion/svg-top-level-animation-system.css",
  "./css/motion/svg-universal-motion.css",
  "./css/motion/svg-universal-motion.css?v=12",
  "./css/responsive/core-touch-welcome-layout.css",
  "./css/responsive/device-experience.css",
  "./css/responsive/device-experience.css?v=2",
  "./css/responsive/mobile-app.css",
  "./css/platform/ios-ipados.css",
  "./css/platform/macos.css",
  "./css/platform/android.css",
  "./css/platform/windows.css",
  "./css/responsive/mobile-layout-hotfix.css",
  "./css/responsive/mobile-layout-hotfix.css?v=2",
  "./css/responsive/responsive-layouts.css",
  "./css/responsive/responsive-redesign.css",
  "./css/responsive/spacing-refinement.css",
  "./css/themes/rainbow-pro-atmosphere.css",
  "./css/themes/rainbow-pro.css",
  "./css/themes/theme-palettes.css",
  "./css/themes/theme-surfaces.css",
  "./homepage.html",
  "./icon-dark.png",
  "./icon-light.png",
  "./icon-transparent.png",
  "./apple-touch-icon.png",
  "./index.html",
  "./js/account/auth.js",
  "./js/account/avatar-catalog.js",
  "./js/account/image-processing.js",
  "./js/core/app-runtime.js",
  "./js/core/pages-routing.js",
  "./js/core/pwa-register.js",
  "./js/core/platform-experience.js",
  "./js/platform/macos-keyboard-hints.js",
  "./js/platform/android-viewport.js",
  "./js/core/workspace-registry.js",
  "./js/features/agents-studio.js",
  "./js/features/decision-lab.js",
  "./js/features/knowledge-memory.js",
  "./js/features/nova-learning-companion.js",
  "./js/features/truthlens.js",
  "./js/files/file-intelligence.js",
  "./js/marketing/ecosystem.js",
  "./js/motion/explore-temperature-motion.js",
  "./js/motion/nano-particles.js",
  "./js/motion/nano-particles.js?v=3",
  "./js/motion/semantic-svg-motion.js",
  "./js/navigation/home-navigator.js",
  "./js/navigation/home-navigator.js?v=1",
  "./js/navigation/mobile-navigation.js",
  "./js/navigation/mobile-navigation.js?v=31",
  "./js/prompts/prompt-library-renderer.js",
  "./js/prompts/starter-prompts-repair.js",
  "./js/responsive/touch-compat.js",
  "./js/tools/workspace-tool-renderers.js",
  "./js/ui/dialog-service.js",
  "./js/updates/app-updates.bundle.js",
  "./js/workspace/navigation-personalization.js",
  "./js/workspace/workspace-window-manager.js",
  "./languagebook.html",
  "./manifest.webmanifest",
  "./rainbow-ai-mark.svg",
  "./rainbow-logo-cutout.png",
  "./rainbow-logo-glossy-mark.webp",
  "./rainbow-logo-polished.svg"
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

      // A version marker alone is sufficient to request a fresh shell.
      // The refresh token remains optional for compatibility with older update links.
      // Propagate the marker to every same-origin asset so the browser HTTP cache
      // cannot mix old CSS/JavaScript with the newly requested document.
      const explicitRefresh = Boolean(refreshVersion);
      if (explicitRefresh && target.origin === self.location.origin) {
        target.searchParams.set("_rw_version", refreshVersion);
        if (refreshToken) target.searchParams.set("_rw_refresh", refreshToken);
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
      if (response.ok && !explicitRefresh) {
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
