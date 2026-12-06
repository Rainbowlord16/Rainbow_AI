import { cp, mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "www");
const allowed = new Set([".html", ".css", ".js", ".svg", ".png", ".webmanifest"]);
const excluded = new Set(["node_modules", "www", "android", "ios", ".git"]);

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const entry of await readdir(root, { withFileTypes: true })) {
  if (!entry.isFile() || excluded.has(entry.name)) continue;
  if (!allowed.has(path.extname(entry.name).toLowerCase())) continue;
  await cp(path.join(root, entry.name), path.join(output, entry.name));
}

await build({
  entryPoints: [path.join(root, "rainbow-app-updates.entry.js")],
  outfile: path.join(output, "rainbow-app-updates.bundle.js"),
  bundle: true,
  platform: "browser",
  format: "iife",
  target: ["es2020"],
  minify: true
});

console.log("Rainbow AI mobile web bundle created at www/.");
console.log("Included all top-level HTML pages, stylesheets, scripts, icons, and web manifests.");
