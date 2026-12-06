import { CapacitorUpdater } from "@capgo/capacitor-updater";

const RELEASES_API = "https://api.github.com/repos/Rainbowlord16/Rainbow_AI/releases/latest";
const BUNDLE_ASSET = "rainbow-ai-web-bundle.zip";
const isNative = Boolean(window.Capacitor?.isNativePlatform?.());

const button = () => document.getElementById("checkAppUpdateBtn");
const statusNode = () => document.getElementById("appUpdateStatus");

function setStatus(message, title = message) {
  const node = statusNode();
  if (node) node.textContent = message;
  const control = button();
  if (control) control.title = title;
}

async function getLatestRelease() {
  const response = await fetch(RELEASES_API, {
    cache: "no-store",
    headers: { Accept: "application/vnd.github+json" }
  });
  if (!response.ok) throw new Error("Could not check the latest update.");
  const release = await response.json();
  const asset = release.assets?.find(item => item.name === BUNDLE_ASSET);
  if (!release.tag_name || !asset?.browser_download_url) {
    throw new Error("The latest web update is not ready yet.");
  }
  const nativeVersion = release.body?.match(/Native version:\s*([0-9.]+)/i)?.[1] || "1.0.1";
  return { version: release.tag_name, url: asset.browser_download_url, nativeVersion };
}

async function updateNativeApp() {
  setStatus("Checking…");
  const [current, latest] = await Promise.all([
    CapacitorUpdater.current(),
    getLatestRelease()
  ]);

  const active = current?.bundle;
  const activeVersion =
    active?.version ||
    (active?.id === "builtin" ? "1.0.1" : null);
  const installedNativeVersion = current?.native?.version || "1.0.1";
  const apkLink = document.getElementById("appUpdateDownloadLink");

  if (installedNativeVersion !== latest.nativeVersion) {
    const apkReleaseResponse = await fetch(
      `https://api.github.com/repos/Rainbowlord16/Rainbow_AI/releases/tags/android-v${latest.nativeVersion}`,
      { cache: "no-store", headers: { Accept: "application/vnd.github+json" } }
    );
    if (!apkReleaseResponse.ok) {
      if (apkLink) apkLink.hidden = true;
      setStatus("APK building", `Native version ${latest.nativeVersion} is required, but its APK has not been published yet.`);
      return;
    }
    const apkRelease = await apkReleaseResponse.json();
    const apkAsset = apkRelease.assets?.find(item => item.name === "rainbow-ai-android.apk");
    if (!apkAsset?.browser_download_url) {
      if (apkLink) apkLink.hidden = true;
      setStatus("APK pending", "The native APK release exists, but its download asset is not ready yet.");
      return;
    }
    if (apkLink) {
      apkLink.href = apkAsset.browser_download_url;
      apkLink.hidden = false;
    }
    setStatus("APK required", `Native version ${latest.nativeVersion} is required. Use the Download APK update link.`);
    return;
  }
  if (apkLink) apkLink.hidden = true;

  if (activeVersion === latest.version) {
    setStatus("Up to date", "Rainbow AI is already using the latest web bundle.");
    return;
  }

  setStatus("Downloading…", "Downloading the latest Rainbow AI web update.");
  const downloaded = await CapacitorUpdater.download({
    url: latest.url,
    version: latest.version
  });

  setStatus("Applying…", "Applying the update and reopening Rainbow AI.");
  await CapacitorUpdater.set({ id: downloaded.id });
}

async function updateWebApp() {
  setStatus("Checking…");
  if (navigator.onLine === false) {
    throw new Error("You are offline. Connect to the internet and try again.");
  }

  const registration = "serviceWorker" in navigator
    ? await navigator.serviceWorker.getRegistration()
    : null;

  if (registration) {
    await registration.update();
    const installing = registration.installing;
    if (installing) {
      await new Promise(resolve => {
        if (installing.state === "activated" || installing.state === "redundant") {
          resolve();
          return;
        }
        const finish = () => {
          if (installing.state === "activated" || installing.state === "redundant") {
            installing.removeEventListener("statechange", finish);
            resolve();
          }
        };
        installing.addEventListener("statechange", finish);
        setTimeout(resolve, 5000);
      });
    }
  }

  setStatus("Refreshing…", "Loading the latest Rainbow AI website files.");
  const url = new URL(window.location.href);
  url.searchParams.set("_rw_update", String(Date.now()));
  window.location.replace(url.toString());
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
    setStatus("Try again", error?.message || "The update check failed.");
  } finally {
    control.disabled = false;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  // Confirm a native bundle only after the page has finished parsing. If a
  // newly downloaded bundle cannot boot, Capacitor Updater can roll it back.
  if (isNative) {
    CapacitorUpdater.notifyAppReady().catch(error => {
      console.warn("Rainbow AI updater readiness check failed:", error);
    });
  } else {
    const url = new URL(window.location.href);
    if (url.searchParams.has("_rw_update")) {
      url.searchParams.delete("_rw_update");
      history.replaceState(history.state, "", url.toString());
    }
  }

  const control = button();
  if (!control) return;
  control.addEventListener("click", handleUpdateClick);
  if (isNative) setStatus("App updates", "Check for a new Rainbow AI web bundle.");
  else setStatus("Website updates", "Refresh the latest Rainbow AI website files.");
  const apkLink = document.getElementById("appUpdateDownloadLink");
  if (apkLink) apkLink.hidden = true;
});
