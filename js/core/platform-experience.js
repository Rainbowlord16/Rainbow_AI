/* Rainbow AI platform experience foundation.
 * Detects the real runtime and device capabilities. It never exposes a
 * cross-platform appearance switch and never changes the shared app logic.
 */
(() => {
  "use strict";

  const root = document.documentElement;
  if (!root || root.dataset.rwPlatformReady === "true") return;

  const ua = navigator.userAgent || "";
  const platformHint = navigator.userAgentData?.platform || navigator.platform || "";
  const touchPoints = Number(navigator.maxTouchPoints || 0);
  const native = Boolean(window.Capacitor?.isNativePlatform?.());
  const nativePlatform = native ? String(window.Capacitor?.getPlatform?.() || "").toLowerCase() : "";
  const appleMobileUA = /iPhone|iPad|iPod/i.test(ua);
  const macLike = /Mac/i.test(platformHint) || (!appleMobileUA && /Macintosh|Mac OS X/i.test(ua));
  const ipadDesktopUA = macLike && touchPoints > 1;

  let os = "other";
  if (nativePlatform === "ios" || /iPhone|iPad|iPod/i.test(ua) || ipadDesktopUA) {
    os = ipadDesktopUA || /iPad/i.test(ua) ? "ipados" : "ios";
  } else if (nativePlatform === "android" || /Android/i.test(ua)) {
    os = "android";
  } else if (/Windows/i.test(platformHint) || /Windows NT/i.test(ua)) {
    os = "windows";
  } else if (macLike) {
    os = "macos";
  } else if (/Linux/i.test(platformHint) || /Linux/i.test(ua)) {
    os = "linux";
  }

  const mobileUA = /iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua);
  let osVersion = null;
  const versionMatch = os === "ios" || os === "ipados" ? ua.match(/OS ([0-9]+[_\\.][0-9_\\.]+)/i)
    : os === "android" ? ua.match(/Android ([0-9.]+)/i)
    : os === "macos" ? ua.match(/Mac OS X ([0-9_\\.]+)/i)
    : os === "windows" ? ua.match(/Windows NT ([0-9.]+)/i)
    : null;
  if (versionMatch?.[1]) osVersion = versionMatch[1].replace(/_/g, ".");
  let device = "desktop";
  if (os === "ios") device = "phone";
  else if (os === "ipados") device = "tablet";
  else if (os === "android") device = mobileUA ? "phone" : "tablet";
  else if (ipadDesktopUA) device = "tablet";

  const standalone = window.matchMedia?.("(display-mode: standalone)")?.matches === true
    || window.navigator.standalone === true;
  const runtime = native ? "native" : standalone ? "pwa" : "browser";
  const browser = /CriOS/i.test(ua) ? "chrome-ios"
    : /FxiOS/i.test(ua) ? "firefox-ios"
    : /EdgiOS/i.test(ua) ? "edge-ios"
    : os === "android" && /SamsungBrowser\//i.test(ua) ? "samsung-internet"
    : os === "android" && /;\s*wv\)|Version\/4\.0.*Chrome\//i.test(ua) ? "android-webview"
    : os === "android" && /EdgA\//i.test(ua) ? "edge-android"
    : os === "android" && /OPR\//i.test(ua) ? "opera-android"
    : os === "android" && /Firefox\//i.test(ua) ? "firefox-android"
    : /Edg\//i.test(ua) ? "edge"
    : /Chrome\//i.test(ua) && !/Chromium/i.test(ua) ? "chrome"
    : /Firefox\//i.test(ua) ? "firefox"
    : /Safari\//i.test(ua) && /AppleWebKit/i.test(ua) ? "safari"
    : "other";

  const css = window.CSS;
  const media = query => Boolean(window.matchMedia?.(query)?.matches);
  const capabilities = Object.freeze({
    backdropFilter: Boolean(css?.supports?.("backdrop-filter", "blur(1px)") || css?.supports?.("-webkit-backdrop-filter", "blur(1px)")),
    safeAreaInsets: os === "ios" || os === "ipados",
    touch: touchPoints > 0 || "ontouchstart" in window,
    hover: media("(hover: hover)"),
    finePointer: media("(pointer: fine)"),
    reducedMotion: media("(prefers-reduced-motion: reduce)"),
    increasedContrast: media("(prefers-contrast: more)"),
    reducedTransparency: media("(prefers-reduced-transparency: reduce)"),
    webShare: typeof navigator.share === "function",
    clipboard: Boolean(navigator.clipboard?.writeText),
    notifications: "Notification" in window,
    serviceWorker: "serviceWorker" in navigator,
    pushManager: "PushManager" in window,
    fileSystemAccess: "showOpenFilePicker" in window
  });

  const profile = Object.freeze({
    os,
    osVersion,
    device,
    runtime,
    browser,
    nativePlatform: nativePlatform || null,
    touchPoints,
    capabilities
  });

  root.dataset.rwPlatform = os;
  root.dataset.rwDevice = device;
  if (osVersion) root.dataset.rwOsVersion = osVersion;
  root.dataset.rwRuntime = runtime;
  root.dataset.rwBrowser = browser;
  root.dataset.rwPlatformReady = "true";
  root.dataset.rwTouch = capabilities.touch ? "true" : "false";
  root.dataset.rwReducedMotion = capabilities.reducedMotion ? "true" : "false";

  Object.defineProperty(window, "RainbowPlatform", {
    value: profile,
    configurable: false,
    enumerable: false,
    writable: false
  });

  window.dispatchEvent(new CustomEvent("rw:platform-ready", { detail: profile }));
})();
