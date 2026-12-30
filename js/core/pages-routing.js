/* Rainbow Pages URL compatibility: extensionless on Cloudflare, .html on GitHub Pages. */
(() => {
  "use strict";
  if (location.hostname !== "rainbow-ai.pages.dev") return;
  const known = new Set(["homepage.html", "index.html", "languagebook.html", "calculator.html", "auth.html", "auth.css", "auth.js"]);
  function normalize(root = document) {
    root.querySelectorAll?.("a[href]").forEach(anchor => {
      try {
        const url = new URL(anchor.getAttribute("href"), location.href);
        if (url.origin !== location.origin) return;
        const file = url.pathname.split("/").pop().toLowerCase();
        if (!known.has(file)) return;
        url.pathname = url.pathname.slice(0, -file.length) + file.slice(0, -5);
        anchor.setAttribute("href", url.pathname + url.search + url.hash);
      } catch (_) {}
    });
  }
  const start = () => {
    normalize();
    new MutationObserver(records => records.forEach(record =>
      record.addedNodes.forEach(node => {
        if (node.nodeType === 1) {
          if (node.matches?.("a[href]")) normalize(node.parentElement || document);
          else normalize(node);
        }
      })
    )).observe(document.documentElement, { childList: true, subtree: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
