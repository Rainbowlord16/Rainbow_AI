import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const source = await readFile(new URL("../js/core/platform-experience.js", import.meta.url), "utf8");

function detect({ ua, platform, touchPoints = 0, standalone = false, nativePlatform = null }) {
  const documentElement = { dataset: {} };
  const events = [];
  const navigator = {
    userAgent: ua,
    platform,
    maxTouchPoints: touchPoints,
    standalone
  };
  const window = {
    navigator,
    Capacitor: nativePlatform ? { isNativePlatform: () => true, getPlatform: () => nativePlatform } : undefined,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    dispatchEvent: event => events.push(event),
    CSS: { supports: () => true }
  };
  const document = { documentElement };
  class CustomEvent {
    constructor(type, init) { this.type = type; this.detail = init?.detail; }
  }
  vm.runInNewContext(source, { window, navigator, document, CustomEvent });
  return { profile: window.RainbowPlatform, dataset: documentElement.dataset, events };
}

test("detects iPhone Safari and exposes the OS version", () => {
  const result = detect({
    ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 Version/18.2 Mobile/15E148 Safari/604.1",
    platform: "iPhone",
    touchPoints: 5
  });
  assert.equal(result.profile.os, "ios");
  assert.equal(result.profile.device, "phone");
  assert.equal(result.profile.osVersion, "18.2");
  assert.equal(result.dataset.rwPlatform, "ios");
});

test("detects iPad Safari with an explicit iPad user agent", () => {
  const result = detect({
    ua: "Mozilla/5.0 (iPad; CPU OS 18_2 like Mac OS X) AppleWebKit/605.1.15 Version/18.2 Mobile/15E148 Safari/604.1",
    platform: "iPad",
    touchPoints: 5
  });
  assert.equal(result.profile.os, "ipados");
  assert.equal(result.profile.device, "tablet");
});

test("detects desktop-class iPadOS Safari from touch-capable MacIntel", () => {
  const result = detect({
    ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/18.2 Safari/605.1.15",
    platform: "MacIntel",
    touchPoints: 5
  });
  assert.equal(result.profile.os, "ipados");
  assert.equal(result.profile.device, "tablet");
});

test("detects macOS desktop Safari separately from iPadOS", () => {
  const result = detect({
    ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 Version/17.5 Safari/605.1.15",
    platform: "MacIntel",
    touchPoints: 0
  });
  assert.equal(result.profile.os, "macos");
  assert.equal(result.profile.device, "desktop");
});

test("detects Android tablet without applying phone form factor", () => {
  const result = detect({
    ua: "Mozilla/5.0 (Linux; Android 14; SM-X200) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
    platform: "Linux armv8l",
    touchPoints: 10
  });
  assert.equal(result.profile.os, "android");
  assert.equal(result.profile.device, "tablet");
});

test("detects Android phone separately from tablet", () => {
  const result = detect({
    ua: "Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/UP1A.231005.007) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
    platform: "Linux armv8l",
    touchPoints: 5
  });
  assert.equal(result.profile.os, "android");
  assert.equal(result.profile.device, "phone");
});

test("identifies Samsung Internet on Android tablets", () => {
  const result = detect({
    ua: "Mozilla/5.0 (Linux; Android 14; SM-X200) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36 SamsungBrowser/27.0",
    platform: "Linux armv8l",
    touchPoints: 10
  });
  assert.equal(result.profile.os, "android");
  assert.equal(result.profile.device, "tablet");
  assert.equal(result.profile.browser, "samsung-internet");
});

test("identifies Android WebView separately from Chrome", () => {
  const result = detect({
    ua: "Mozilla/5.0 (Linux; Android 14; SM-X200 Build/UP1A) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Safari/537.36; wv)",
    platform: "Linux armv8l",
    touchPoints: 10
  });
  assert.equal(result.profile.os, "android");
  assert.equal(result.profile.browser, "android-webview");
});

test("identifies Edge, Opera and Firefox Android browser families", () => {
  const cases = [
    ["Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36 EdgA/131.0.0.0", "edge-android"],
    ["Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36 OPR/85.0.0.0", "opera-android"],
    ["Mozilla/5.0 (Android 14; Mobile; rv:132.0) Gecko/132.0 Firefox/132.0", "firefox-android"]
  ];
  for (const [ua, browser] of cases) {
    const result = detect({ ua, platform: "Linux armv8l", touchPoints: 5 });
    assert.equal(result.profile.os, "android");
    assert.equal(result.profile.browser, browser);
  }
});

test("detects an installed PWA runtime", () => {
  const result = detect({
    ua: "Mozilla/5.0 (Linux; Android 14; SM-X200) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
    platform: "Linux armv8l",
    touchPoints: 10,
    standalone: true
  });
  assert.equal(result.profile.runtime, "pwa");
});

test("detects a native Capacitor runtime", () => {
  const result = detect({
    ua: "Mozilla/5.0 (Linux; Android 14; SM-X200) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
    platform: "Linux armv8l",
    touchPoints: 10,
    nativePlatform: "android"
  });
  assert.equal(result.profile.os, "android");
  assert.equal(result.profile.runtime, "native");
  assert.equal(result.profile.nativePlatform, "android");
});

test("detects Windows desktop", () => {
  const result = detect({
    ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
    platform: "Win32"
  });
  assert.equal(result.profile.os, "windows");
  assert.equal(result.profile.device, "desktop");
});

test("Apple presentation styles remain isolated from Android", async () => {
  const ios = await readFile(new URL("../css/platform/ios-ipados.css", import.meta.url), "utf8");
  const mac = await readFile(new URL("../css/platform/macos.css", import.meta.url), "utf8");
  assert.match(ios, /data-rw-platform="ios"/);
  assert.match(ios, /data-rw-platform="ipados"/);
  assert.match(ios, /html\[data-rw-platform="ipados"\] body>\.rw-mobile-tabbar\s*\{/);
  assert.match(ios, /min-width:601px/);
  assert.match(ios, /min-width:1025px/);
  assert.doesNotMatch(ios, /data-rw-platform="android"/);
  assert.match(mac, /data-rw-platform="macos"/);
  assert.doesNotMatch(mac, /data-rw-platform="android"/);
  const android = await readFile(new URL("../css/platform/android.css", import.meta.url), "utf8");
  const windows = await readFile(new URL("../css/platform/windows.css", import.meta.url), "utf8");
  assert.match(android, /data-rw-platform="android"/);
  assert.match(android, /data-rw-keyboard-open="true"/);
  assert.doesNotMatch(android, /data-rw-platform="windows"/);
  assert.match(windows, /data-rw-platform="windows"/);
  assert.match(windows, /prefers-reduced-transparency/);
  assert.match(windows, /forced-colors/);
  assert.doesNotMatch(windows, /data-rw-platform="android"/);
});

test("macOS displays Command glyphs for shortcut hints", async () => {
  const macScript = await readFile(new URL("../js/platform/macos-keyboard-hints.js", import.meta.url), "utf8");
  const titleElement = {
    attrs: { title: "Collapse or expand sidebar (Ctrl+B)" },
    getAttribute(name) { return this.attrs[name] || null; },
    setAttribute(name, value) { this.attrs[name] = value; }
  };
  const placeholderElement = {
    attrs: { placeholder: "Filter chats or press Ctrl+F..." },
    getAttribute(name) { return this.attrs[name] || null; },
    setAttribute(name, value) { this.attrs[name] = value; }
  };
  const keyHint = { textContent: "Ctrl+K" };
  const newChat = {
    title: "Start a new conversation (Ctrl+Shift+O)",
    attrs: {},
    setAttribute(name, value) { this.attrs[name] = value; },
    querySelector: () => keyHint
  };
  const document = {
    querySelectorAll(selector) {
      return selector === "[title], [placeholder]"
        ? [titleElement, placeholderElement]
        : [keyHint];
    },
    getElementById: id => id === "newChatBtn" ? newChat : null
  };
  vm.runInNewContext(macScript, { window: { RainbowPlatform: { os: "macos" } }, document });
  assert.equal(titleElement.attrs.title, "Collapse or expand sidebar (⌘B)");
  assert.equal(placeholderElement.attrs.placeholder, "Filter chats or press ⌘F...");
  assert.equal(newChat.title, "Start a new conversation (⌘K)");
  assert.equal(newChat.attrs["aria-keyshortcuts"], "Meta+K");
  assert.equal(keyHint.textContent, "⌘K");
});

test("welcome logo renders directly without a surrounding badge box", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /<div class="welcome-hero">\s*<img[^>]+class="welcome-logo-image"[^>]+aria-hidden="true"\s*\/>/);
  assert.doesNotMatch(html, /welcome-prism-badge/);
});


test("Rainbow accent is a real spectrum and the expanded accent palette is selectable", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const runtime = await readFile(new URL("../js/core/app-runtime.js", import.meta.url), "utf8");
  const foundation = await readFile(new URL("../css/core/foundation.css", import.meta.url), "utf8");
  const logo = await readFile(new URL("../css/brand/logo-render-fix.css", import.meta.url), "utf8");
  assert.match(html, /<option value="rainbow">Rainbow Spectrum<\/option>/);
  for (const accent of ["rose","gold","lime","sky","ruby","orchid","coral","ice"]) {
    assert.match(html, new RegExp('value="' + accent + '"'));
    assert.match(runtime, new RegExp('"' + accent + '"'));
    assert.match(foundation, new RegExp('data-accent="' + accent + '"'));
  }
  assert.match(foundation, /--accent-spectrum:linear-gradient\(100deg/);
  assert.match(logo, /width:78px!important;height:52px!important/);
});

test("service worker precaches every platform asset", async () => {
  const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");
  assert.match(sw, /rainbow-ai-shell-v105/);
  assert.match(sw, /\.\/css\/platform\/ios-ipados\.css/);
  assert.match(sw, /\.\/css\/platform\/macos\.css/);
  assert.match(sw, /\.\/css\/platform\/android\.css/);
  assert.match(sw, /\.\/css\/platform\/windows\.css/);
  assert.match(sw, /\.\/js\/platform\/android-viewport\.js/);
  assert.match(sw, /\.\/js\/platform\/macos-keyboard-hints\.js/);
});

test("platform detector loads before macOS keyboard hints", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const detector = html.indexOf('src="./js/core/platform-experience.js" defer');
  const macHints = html.indexOf('src="./js/platform/macos-keyboard-hints.js" defer');
  assert.ok(detector >= 0 && macHints > detector);
});

test("Android viewport bridge tracks keyboard resize and ignores other platforms", async () => {
  const bridge = await readFile(new URL("../js/platform/android-viewport.js", import.meta.url), "utf8");
  const style = new Map();
  const dataset = {};
  const handlers = {};
  const viewportHandlers = {};
  const root = { style: { setProperty: (key, value) => style.set(key, value) }, dataset };
  const viewport = {
    height: 520, offsetTop: 0,
    addEventListener: (name, fn) => { viewportHandlers[name] = fn; }
  };
  const document = {
    documentElement: root,
    activeElement: { tagName: "TEXTAREA" },
    addEventListener: (name, fn) => { handlers[name] = fn; }
  };
  const window = {
    RainbowPlatform: { os: "android" },
    visualViewport: viewport,
    innerHeight: 820,
    addEventListener: (name, fn) => { handlers["window:" + name] = fn; }
  };
  vm.runInNewContext(bridge, {
    window, document,
    requestAnimationFrame: fn => { fn(); return 1; },
    cancelAnimationFrame() {}
  });
  assert.equal(dataset.rwKeyboardOpen, "true");
  assert.equal(style.get("--rw-android-visual-height"), "520px");
  viewport.height = 800;
  viewportHandlers.resize();
  assert.equal(dataset.rwKeyboardOpen, "false");

  let inspected = false;
  assert.doesNotThrow(() => vm.runInNewContext(bridge, {
    window: { RainbowPlatform: { os: "windows" }, get visualViewport() { inspected = true; return null; } },
    document: { get documentElement() { throw new Error("non-Android DOM must remain untouched"); } }
  }));
  assert.equal(inspected, false);
});

test("macOS-only hints leave Android DOM untouched", async () => {
  const macScript = await readFile(new URL("../js/platform/macos-keyboard-hints.js", import.meta.url), "utf8");
  const document = {
    querySelectorAll() { throw new Error("macOS hints must not inspect Android DOM"); },
    getElementById() { throw new Error("macOS hints must not inspect Android DOM"); }
  };
  assert.doesNotThrow(() => vm.runInNewContext(macScript, {
    window: { RainbowPlatform: { os: "android" } },
    document
  }));
});


test("sidebar header controls keep drawer and desktop collapse states separate", async () => {
  const runtime = await readFile(new URL("../js/core/app-runtime.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const layoutFixes = await readFile(new URL("../css/layout/layout-fixes.css", import.meta.url), "utf8");

  assert.match(runtime, /brandHomeBtn[\s\S]{0,260}sidebar-collapsed[\s\S]{0,100}newConversation\(\)/);
  assert.match(runtime, /brand\.setAttribute\("aria-label", collapsed \? "Expand sidebar"/);
  assert.match(runtime, /if \(window\.innerWidth <= 1024\) \{\s*shell\.classList\.remove\("sidebar-collapsed"\);\s*closeMobileSidebar\(/);
  assert.match(runtime, /if \(window\.innerWidth <= 1024\) shell\?\.classList\.remove\("sidebar-collapsed"\)/);
  assert.doesNotMatch(html, /gatewayStatusText|gateway-status-bar|quickGatewayConfigBtn/);
  assert.doesNotMatch(layoutFixes, /gateway-status-bar\.hide-on-collapse\s*\{\s*display:\s*flex\s*!important/);
  assert.doesNotMatch(runtime, /setStatus\("Gateway configured"/);
});


test("focus feedback uses crisp outlines rather than layered halo shadows", async () => {
  const foundation = await readFile(new URL("../css/core/foundation.css", import.meta.url), "utf8");
  const visual = await readFile(new URL("../css/components/visual-refinement.css", import.meta.url), "utf8");
  assert.match(foundation, /--focus-ring:\s*none/);
  assert.match(visual, /button:focus-visible[\s\S]{0,240}outline:\s*2px solid var\(--accent-primary\)[\s\S]{0,100}box-shadow:\s*none\s*!important/);
  assert.doesNotMatch(visual, /button:focus-visible[\s\S]{0,160}box-shadow:\s*var\(--focus-ring\)/);
});


test("touch composer preserves Return for multiline typing and separates output controls", async () => {
  const runtime = await readFile(new URL("../js/core/app-runtime.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const visual = await readFile(new URL("../css/components/visual-refinement.css", import.meta.url), "utf8");
  assert.match(runtime, /usesMultilineTouchComposer[\s\S]{0,650}event\.ctrlKey \|\| event\.metaKey[\s\S]{0,180}return; \/\/ Let the textarea insert a real newline/);
  assert.match(runtime, /composerBox\.parentElement\.insertBefore\(powerBar,composerBox\.nextSibling\)/);
  assert.match(runtime, /Enter for a new line · Use Send to send/);
  assert.match(html, /id="composerInput"[\s\S]{0,400}aria-describedby="composerKeyboardHint"/);
  assert.match(visual, /#appShell \.rainbow-power-tools[\s\S]{0,420}margin: 10px 0 0/);
});


test("composer output panel has a non-blocking rainbow spectrum border around its full perimeter", async () => {
  const visual = await readFile(new URL("../css/components/visual-refinement.css", import.meta.url), "utf8");
  assert.match(visual, /\.rainbow-power-tools::before[\s\S]{0,360}inset:\s*0/);
  assert.match(visual, /\.rainbow-power-tools::before[\s\S]{0,420}linear-gradient\(90deg/);
  assert.match(visual, /\.rainbow-power-tools::before[\s\S]{0,420}mask-composite:\s*exclude/);
  assert.match(visual, /\.rainbow-power-tools::before[\s\S]{0,420}pointer-events:\s*none/);
});


test("welcome eyebrow is absent and small UI labels no longer use tracked all-caps typography", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const foundation = await readFile(new URL("../css/core/foundation.css", import.meta.url), "utf8");
  const visual = await readFile(new URL("../css/components/visual-refinement.css", import.meta.url), "utf8");
  assert.doesNotMatch(html, /YOUR AI WORKSPACE/i);
  for (const selector of [".history-group-label", ".starter-prompts-title", ".starter-card-category", ".followup-label"]) {
    const start = foundation.indexOf(selector);
    assert.notEqual(start, -1, selector + " exists");
    const block = foundation.slice(start, foundation.indexOf("}", start));
    assert.match(block, /text-transform:\s*none/);
    assert.match(block, /letter-spacing:\s*normal/);
    assert.match(block, /font-weight:\s*500/);
  }
  const promptCategory = visual.slice(visual.indexOf("#promptStudioGrid .prompt-template-category"));
  assert.match(promptCategory, /text-transform:\s*none/);
  assert.match(promptCategory, /letter-spacing:\s*normal/);
  assert.match(promptCategory, /font-weight:\s*500/);
});


test("security and runtime regressions stay fixed", async () => {
  const runtime = await readFile(new URL("../js/core/app-runtime.js", import.meta.url), "utf8");
  const decisionLab = await readFile(new URL("../js/features/decision-lab.js", import.meta.url), "utf8");
  const worker = await readFile(new URL("../backend/worker.js", import.meta.url), "utf8");
  const mobile = await readFile(new URL("../js/navigation/mobile-navigation.js", import.meta.url), "utf8");
  const windows = await readFile(new URL("../js/workspace/workspace-window-manager.js", import.meta.url), "utf8");
  const personalization = await readFile(new URL("../js/workspace/navigation-personalization.js", import.meta.url), "utf8");
  const prompts = await readFile(new URL("../js/prompts/prompt-library-renderer.js", import.meta.url), "utf8");
  const registry = await readFile(new URL("../js/core/workspace-registry.js", import.meta.url), "utf8");
  const hub = await readFile(new URL("../js/tools/workspace-tool-renderers.js", import.meta.url), "utf8");

  assert.ok(runtime.includes("if(chat.locked&&!state.unlockedIds.has(chat.id))continue"));
  assert.ok(runtime.includes("fetch(`${base}/health`"));
  assert.ok(runtime.includes("closeMobileSidebar,"));
  assert.ok(runtime.includes("conversations: state.conversations.filter(chat=>!chat.locked||state.unlockedIds.has(chat.id))"));
  assert.ok(decisionLab.includes("data-criterion-name") && decisionLab.includes("esc(c.id)"));
  assert.ok(runtime.includes("key !== STORAGE_KEY"));
  assert.ok(worker.includes("RAINBOW_INFERENCE_LIMITER.limit"));
  assert.ok(worker.includes("56 * 1024 * 1024"));
  assert.ok(mobile.includes("RainbowAppRuntime?.closeMobileSidebar"));
  assert.ok(windows.includes("const next=await prompt"));
  assert.ok(personalization.includes("async()=>{if(!await confirm"));
  assert.ok(prompts.includes("await window.confirm"));
  assert.ok(registry.includes("status:descriptor.status||current.status||\"active\""));
  assert.ok(hub.includes('"hub."+key'));
  assert.ok(hub.includes("retrieve?.(name,name)"));
});


test("non-Prism themes do not inherit the Rainbow Pro sidebar spectrum edge", async () => {
  const css = await readFile(new URL("../css/components/sidebar-spectrum-edge.css", import.meta.url), "utf8");
  assert.match(css, /html\[data-theme="prism"\] #appShell #sidebar\.sidebar/);
  assert.match(css, /border: 1px solid var\(--border-subtle/);
});

test("collapsed sidebar uses the original glossy Rainbow logo asset", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../css/brand/sidebar-brand-morph.css", import.meta.url), "utf8");
  const sizing = await readFile(new URL("../css/brand/sidebar-logo-size.css", import.meta.url), "utf8");
  const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");
  assert.match(html, /<img src="\.\/rainbow-logo-glossy-mark\.webp" alt="" class="brand-collapse-glyph brand-collapsed-logo" \/>/);
  assert.doesNotMatch(html, /<svg class="brand-collapse-glyph"/);
  assert.match(css, /img\.brand-collapse-glyph\.brand-collapsed-logo/);
  assert.match(css, /opacity: 1 !important/);
  assert.match(sizing, /#appShell\.sidebar-collapsed[\s\S]*?\.brand-logo-lockup\{\s*display:none!important/);
  assert.match(sw, /"\.\/rainbow-logo-glossy-mark\.webp"/);
});

test("Windows receives its own Fluent-style compact touch navigation without changing Android", async () => {
  const windows = await readFile(new URL("../css/platform/windows.css", import.meta.url), "utf8");
  const android = await readFile(new URL("../css/platform/android.css", import.meta.url), "utf8");
  assert.match(windows, /Windows 11 touch and window-size refinements/);
  assert.match(windows, /max-width: 1024px\) and \(pointer: coarse\)/);
  assert.match(windows, /backdrop-filter: blur\(22px\) saturate\(1\.25\)/);
  assert.match(windows, /sidebar-nav-btn\.active/);
  assert.match(android, /overscroll-behavior-y: contain/);
  assert.match(android, /scroll-padding-bottom/);
  assert.match(android, /orientation: landscape/);
  assert.doesNotMatch(android, /Fluent-style|Windows 11/);
});

test("Android remains visually shared while adapting keyboard, scroll and landscape behavior", async () => {
  const android = await readFile(new URL("../css/platform/android.css", import.meta.url), "utf8");
  assert.match(android, /data-rw-keyboard-open="true"/);
  assert.match(android, /--rw-android-visual-height/);
  assert.match(android, /-webkit-overflow-scrolling: touch/);
  assert.match(android, /safe-area-inset-bottom/);
  assert.match(android, /prefers-reduced-motion: reduce/);
});


test("macOS, iOS and iPadOS get native scrolling and selection ergonomics", async () => {
  const mac = await readFile(new URL("../css/platform/macos.css", import.meta.url), "utf8");
  const appleMobile = await readFile(new URL("../css/platform/ios-ipados.css", import.meta.url), "utf8");
  assert.match(mac, /scrollbar-width: thin/);
  assert.match(mac, /overscroll-behavior: contain/);
  assert.match(mac, /::selection/);
  assert.match(appleMobile, /-webkit-overflow-scrolling: touch/);
  assert.match(appleMobile, /-webkit-tap-highlight-color: transparent/);
  assert.match(appleMobile, /data-rw-platform="ipados"/);
  assert.match(appleMobile, /::selection/);
});

test("Windows Fluent scrollbars respect the active Rainbow accent", async () => {
  const windows = await readFile(new URL("../css/platform/windows.css", import.meta.url), "utf8");
  assert.match(windows, /scrollbar-width: thin/);
  assert.match(windows, /::-webkit-scrollbar-thumb:hover/);
  assert.match(windows, /--accent-primary/);
  assert.match(windows, /forced-colors: active/);
});
