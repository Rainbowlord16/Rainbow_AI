import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");

test("Worker replaces browser-supplied inference credentials with its secret", async () => {
  const worker = await read("backend/worker.js");
  assert.match(worker, /env\.RAINBOW_BACKEND_SHARED_SECRET/);\n  assert.match(worker, /env\.RAINBOW_BACKEND_UPDATE_TOKEN/);
  assert.match(worker, /headers\.delete\("X-Rainbow-Internal-Auth"\)/);
  assert.match(worker, /headers\.set\("X-Rainbow-Internal-Auth", internalSecret\)/);
  assert.match(worker, /internalSecret\.length < 32/);
  assert.match(worker, /body: \["GET", "HEAD"\]\.includes\(request\.method\) \? undefined : request\.body/);
  assert.doesNotMatch(worker, /request\.arrayBuffer\(\)/);
  assert.match(worker, /FastAPI[\s\S]*enforces the same limit|independently enforces the same limit/);
});

test("FastAPI authenticates inference before parsing and bounds direct tunnel bodies", async () => {
  const api = await read("backend/rainbow_fastapi.py");
  assert.match(api, /class InferenceSecurityMiddleware/);
  assert.match(api, /hmac\.compare_digest\(supplied, expected\)/);
  assert.match(api, /app\.add_middleware\(InferenceSecurityMiddleware\)/);
  assert.match(api, /MAX_REQUEST_BYTES/);
  assert.match(api, /body\.extend\(message\.get\("body", b""\)\)/);
  assert.match(api, /Image\.MAX_IMAGE_PIXELS = min\(Image\.MAX_IMAGE_PIXELS or 40_000_000, 40_000_000\)/);
  assert.match(api, /warnings\.simplefilter\("error", Image\.DecompressionBombWarning\)/);
  assert.match(api, /status": 413/);
  assert.match(api, /@app\.get\("\/api\/health"\)/);
  assert.match(api, /def workspace_health\(\):[\s\S]*return health\(\)/);
});

test("Colab launcher refuses to expose an unauthenticated inference tunnel", async () => {
  const launcher = await read("backend/start_colab.sh");
  assert.match(launcher, /RAINBOW_BACKEND_SHARED_SECRET/);
  assert.match(launcher, /\$\{#BACKEND_SHARED_SECRET\}.*-lt 32/);
  assert.match(launcher, /export RAINBOW_BACKEND_SHARED_SECRET/);
});

test("StoryWorld only mutates local state after successful persistence", async () => {
  const hub = await read("js/tools/workspace-tool-renderers.js");
  assert.match(hub, /const nextStories=stories\.filter\(\(_,i\)=>i!==index\)/);
  assert.match(hub, /stories=nextStories;renderStories\(\)/);
  assert.match(hub, /Could not save this story because browser storage is unavailable/);
  assert.doesNotMatch(hub, /stories\.shift\(\);return/);
});

test("Workspace capability report documents implemented and unsupported backend features", async () => {
  const api = await read("backend/rainbow_fastapi.py");
  const index = await read("index.html");
  assert.match(api, /@app\.get\("\/api\/capabilities"\)/);
  assert.match(api, /"images": "ocr-only"/);
  assert.match(api, /"native_visual_understanding": False/);
  assert.match(api, /"external_source_retrieval": "worker-mediated-public-https-html-and-text"/);
  assert.match(api, /"automatic_web_search": False/);
  assert.match(api, /"external_tool_execution": False/);
  assert.match(index, /id="rhApiPath" value="\/api\/capabilities"/);
});
