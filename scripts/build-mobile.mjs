import { cp, mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "www");
const allowed = new Set([
  ".html", ".css", ".js", ".svg", ".png", ".jpg", ".jpeg", ".webp",
  ".gif", ".ico", ".webmanifest", ".woff", ".woff2", ".ttf", ".otf"
]);
const excluded = new Set(["node_modules", "www", "android", "ios", ".git", ".github", ".vscode", "scripts"]);

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

async function copyWebAssets(source, destination) {
  for (const entry of await readdir(source, { withFileTypes: true })) {
    if (excluded.has(entry.name)) continue;

    const sourcePath = path.join(source, entry.name);
    const destinationPath = path.join(destination, entry.name);

    if (entry.isDirectory()) {
      await mkdir(destinationPath, { recursive: true });
      await copyWebAssets(sourcePath, destinationPath);
      continue;
    }

    if (!entry.isFile() || !allowed.has(path.extname(entry.name).toLowerCase())) continue;

    const relativePath = path.relative(root, sourcePath).split(path.sep).join("/");
    // The entry file is a build input, not a browser runtime asset.
    if (relativePath === "js/updates/app-updates.entry.js") continue;

    await mkdir(path.dirname(destinationPath), { recursive: true });
    await cp(sourcePath, destinationPath);
  }
}

await copyWebAssets(root, output);

const bundleOutput = path.join(output, "js", "updates", "app-updates.bundle.js");
await mkdir(path.dirname(bundleOutput), { recursive: true });

await build({
  entryPoints: [path.join(root, "js", "updates", "app-updates.entry.js")],
  outfile: bundleOutput,
  bundle: true,
  platform: "browser",
  format: "iife",
  target: ["es2020"],
  minify: true
});

console.log("Rainbow AI mobile web bundle created at www/.");
console.log("Copied nested CSS/JS modules and all supported static web assets.");
