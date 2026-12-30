(() => {
  if (!("serviceWorker" in navigator)) return;
  if (window.Capacitor?.isNativePlatform?.()) return;
  if (location.protocol !== "https:" && location.hostname !== "localhost") return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(error => {
      console.warn("Rainbow AI offline shell registration failed:", error);
    });
  }, { once: true });
})();
