import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const serviceWorker = await readFile(new URL("../sw.js", import.meta.url), "utf8");

test("service worker cache version advances when shell refresh behavior changes", () => {
  assert.match(serviceWorker, /rainbow-ai-shell-v104/);
});

test("a version query alone activates the explicit fresh-shell path", () => {
  assert.match(serviceWorker, /const explicitRefresh = Boolean\(refreshVersion\)/);
  assert.match(serviceWorker, /if \(explicitRefresh && target\.origin === self\.location\.origin\)/);
  assert.match(serviceWorker, /if \(response\.ok && !explicitRefresh\)/);
});

test("refresh token remains optional and is propagated only when present", () => {
  assert.match(serviceWorker, /if \(refreshToken\) target\.searchParams\.set\("_rw_refresh", refreshToken\)/);
  assert.doesNotMatch(serviceWorker, /refreshVersion && refreshToken && target\.origin/);
});
