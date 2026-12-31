import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");

test("iPhone gets a glass dock that slides away on downward scroll and while the keyboard is open", async () => {
  const css = await read("css/platform/ios-ipados.css");
  const js = await read("js/navigation/mobile-navigation.js");
  assert.match(css, /data-rw-dock-hidden="true"/);
  assert.match(css, /data-rw-keyboard-open="true"/);
  assert.match(css, /translate3d\(0, calc\(100%/);
  assert.match(js, /installIOSDockMotion\(nav\)/);
  assert.match(js, /currentTop - lastTop > 5/);
  assert.match(js, /viewport\.height < window\.innerHeight \* 0\.78/);
  assert.match(js, /RainbowPlatform\?\.os !== "ios"/);
});

test("macOS keeps its desktop sidebar and toolbar rather than the mobile tab dock", async () => {
  const css = await read("css/platform/macos.css");
  assert.match(css, /body > nav\.rw-mobile-tabbar\s*\{\s*display: none !important/);
  assert.match(css, /\.sidebar-nav-btn\.active/);
  assert.match(css, /backdrop-filter: blur\(30px\) saturate\(1\.55\)/);
  assert.match(css, /\.header-left/);
});

test("iPadOS receives its own floating top navigation and wide glass sidebar", async () => {
  const css = await read("css/platform/ios-ipados.css");
  assert.match(css, /rw-ipad-nav-arrive/);
  assert.match(css, /min-width: 601px/);
  assert.match(css, /min-width: 1025px/);
  assert.match(css, /data-rw-platform="ipados"/);
});

test("the accent-based YOUR AI WORKSPACE eyebrow and its typography are removed at source", async () => {
  const css = await read("css/components/squircle-polish.css");
  assert.doesNotMatch(css, /YOUR AI WORKSPACE/i);
  assert.doesNotMatch(css, /welcome-screen > div:nth-child\\(2\\)::before/);
});

test("Apple platform styling respects reduced-motion preferences", async () => {
  const css = await read("css/platform/ios-ipados.css");
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /animation: none !important/);
});
