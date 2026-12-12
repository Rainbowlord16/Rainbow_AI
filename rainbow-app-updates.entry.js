import { CapacitorUpdater } from "@capgo/capacitor-updater";

const API = "https://api.github.com/repos/Rainbowlord16/Rainbow_AI";
const BUNDLE_ASSET = "rainbow-ai-web-bundle.zip";
const APK_ASSET = "rainbow-ai-android.apk";
const FALLBACK_NATIVE_VERSION = "1.0.1";
const platform = window.Capacitor?.getPlatform?.() || "web";
const isNative = Boolean(window.Capacitor?.isNativePlatform?.());
const isAndroid = isNative && platform === "android";
// APK installation is Android-only; iOS native updates require signed iOS distribution.

const button = () => document.getElementById("checkAppUpdateBtn");
const statusNode = () => document.getElementById("appUpdateStatus");
const apkLink = () => document.getElementById("appUpdateDownloadLink");

function setStatus(message, title = message) {
  const node = statusNode();
  if (node) node.textContent = message;
  const control = button();
  if (control) control.title = title;
}

async function githubJson(url) {
  const response = await fetch(url, {
    cache: "no-store",
    headers: { Accept: "application/vnd.github+json" }
  });
  if (!response.ok) throw new Error(`GitHub update check failed (${response.status}).`);
  return response.json();
}

async function getLatestWebRelease() {
  const release = await githubJson(`${API}/releases/latest`);
  const asset = release.assets?.find(item => item.name === BUNDLE_ASSET);
  if (!release.tag_name || !asset?.browser_download_url) {
    throw new Error("The latest web update has not finished publishing.");
  }
  const nativeVersion = release.body?.match(/Native version:\s*([0-9.]+)/i)?.[1] || FALLBACK_NATIVE_VERSION;
  return { version: release.tag_name, url: asset.browser_download_url, nativeVersion };
}

async function showLatestApk(nativeVersion) {
  const link = apkLink();
  if (!link || !isAndroid) return false;

  const release = await githubJson(`${API}/releases/tags/android-v${nativeVersion}`);
  const asset = release.assets?.find(item => item.name === APK_ASSET);
  if (!asset?.browser_download_url) throw new Error("The APK release exists, but its download file is not ready.");
  link.href = asset.browser_download_url;
  link.hidden = false;
  link.textContent = `Download APK v${nativeVersion}`;
  link.setAttribute("download", "rainbow-ai-android.apk");
  return true;
}

function forceReload(version = "") {
  const url = new URL(window.location.href);
  url.searchParams.set("_rw_refresh", String(Date.now()));
  if (version) url.searchParams.set("_rw_version", version);
  window.location.replace(url.toString());
}

async function waitForWorkerActivation(registration) {
  const candidate = registration.installing || registration.waiting;
  if (candidate) {
    await new Promise(resolve => {
      if (candidate.state === "activated") return resolve();
      candidate.addEventListener("statechange", () => {
        if (candidate.state === "activated" || candidate.state === "redundant") resolve();
      }, { once: false });
      setTimeout(resolve, 10000);
    });
  }
  if (registration.waiting) registration.waiting.postMessage({ type: "SKIP_WAITING" });
}

async function updateNativeApp() {
  setStatus("Checking…");
  const [current, latest] = await Promise.all([
    CapacitorUpdater.current(),
    getLatestWebRelease()
  ]);
  const installedNativeVersion = current?.native || FALLBACK_NATIVE_VERSION;

  try {
    await showLatestApk(latest.nativeVersion);
  } catch (error) {
    console.warn("Rainbow AI APK link could not be refreshed:", error);
  }

  if (installedNativeVersion !== latest.nativeVersion) {
    if (isAndroid) {
      setStatus("APK update ready", `Installed native version ${installedNativeVersion}; version ${latest.nativeVersion} is available. Download and install the APK below.`);
    } else {
      setStatus("Native update required", "This iOS app needs a new signed native build. Install it through the approved Xcode, TestFlight, or App Store distribution channel.");
      return;
    }
  } else {
    setStatus("Checking web files…", "Checking the newest Rainbow AI web bundle.");
    const active = current?.bundle;
    const activeVersion = active?.version || (active?.id === "builtin" ? "builtin" : null);

    if (activeVersion !== latest.version) {
      setStatus("Downloading…", "Downloading the latest Rainbow AI interface.");
      const downloaded = await CapacitorUpdater.download({
        url: `${latest.url}?rw_cache_bust=${Date.now()}`,
        version: latest.version
      });
      setStatus("Applying…", "Applying the update and reopening Rainbow AI.");
      await CapacitorUpdater.set({ id: downloaded.id });
      return;
    }

    setStatus("Refreshing…", "The web bundle is current. Reloading the app without using a stale page URL.");
  }

  // A true WebView navigation refresh also re-renders SVGs that were left
  // missing by a partially-rendered or stale page.
  forceReload();
}

async function updateWebApp() {
  setStatus("Checking…");
  if (navigator.onLine === false) {
    throw new Error("You are offline. Connect to the internet and try again.");
  }

  // The website updater must target the newest published source, not simply
  // reload whatever version the current browser tab happens to be serving.
  const latest = await getLatestWebRelease();
  const registration = "serviceWorker" in navigator
    ? await navigator.serviceWorker.getRegistration()
    : null;

  if (registration) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    await registration.update();
    await waitForWorkerActivation(registration);
    if (hadController && registration.waiting) {
      registration.waiting.postMessage({ type: "SKIP_WAITING" });
    }
    await Promise.race([
      new Promise(resolve => navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true })),
      new Promise(resolve => setTimeout(resolve, 2500))
    ]);
  }

  // Remove only Rainbow AI's own shell caches, not unrelated site data.
  if ("caches" in window) {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith("rainbow-ai-shell-"))
      .map(key => caches.delete(key)));
  }

  setStatus("Loading latest version…", `Refreshing the website to web bundle ${latest.version}.`);
  forceReload(latest.version);
}

async function handleUpdateClick() {
  const control = button();
  if (!control || control.disabled) return;
  control.disabled = true;
  try {
    if (isNative) await updateNativeApp();
    else await updateWebApp();
  } catch (error) {
    console.error("Rainbow AI update check failed:", error);
    setStatus("Update failed", error?.message || "The update check failed. Please try again.");
  } finally {
    control.disabled = false;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  if (isNative) {
    CapacitorUpdater.notifyAppReady().catch(error => {
      console.warn("Rainbow AI updater readiness check failed:", error);
    });
  } else {
    const url = new URL(window.location.href);
    if (url.searchParams.has("_rw_refresh")) {
      url.searchParams.delete("_rw_refresh");
      history.replaceState(history.state, "", url.toString());
    }
  }

  const control = button();
  if (!control) return;
  control.addEventListener("click", handleUpdateClick);
  setStatus(isNative ? "App updates" : "Website updates",
    isAndroid ? "Check for web updates, hard-refresh, or download a fresh Android APK." : isNative ? "Check for web updates. Native iOS updates require a signed iOS build." : "Clear the cached website files and hard-refresh Rainbow AI.");

  if (isAndroid) {
    // Keep the APK escape hatch visible even when the Android shell is current.
    getLatestWebRelease()
      .then(latest => showLatestApk(latest.nativeVersion))
      .catch(error => console.warn("Rainbow AI APK availability check failed:", error));
  } else if (apkLink()) {
    apkLink().hidden = true;
  }
});
