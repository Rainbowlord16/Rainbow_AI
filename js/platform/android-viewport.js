/* Android viewport/IME bridge.
 * Android only: tracks the visible viewport when the on-screen keyboard opens.
 * It exposes CSS variables and a state attribute; it does not change app data
 * or emulate a platform-specific appearance.
 */
(() => {
  "use strict";
  if (window.RainbowPlatform?.os !== "android") return;
  const root = document.documentElement;
  const viewport = window.visualViewport;
  if (!root || !viewport) return;

  let frame = 0;
  const update = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const height = Math.max(0, Math.round(viewport.height));
      const top = Math.max(0, Math.round(viewport.offsetTop || 0));
      const layoutHeight = Math.max(0, Math.round(window.innerHeight || height));
      const keyboardOpen = layoutHeight - height - top > 120
        && /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || "");
      root.style.setProperty("--rw-android-visual-height", height + "px");
      root.style.setProperty("--rw-android-visual-top", top + "px");
      root.dataset.rwKeyboardOpen = keyboardOpen ? "true" : "false";
    });
  };

  viewport.addEventListener("resize", update, { passive: true });
  viewport.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update, { passive: true });
  document.addEventListener("focusin", update);
  document.addEventListener("focusout", () => {
    requestAnimationFrame(update);
  });
  update();
})();
