# Rainbow AI frontend architecture

This document describes the current source layout and the contracts that keep the app from turning back into a pile of competing patches.

## 1. Page shell

The five HTML pages remain at the repository root because they are public entry routes:

- `index.html`: main workspace.
- `homepage.html`: portal.
- `languagebook.html`: Language Book.
- `calculator.html`: calculator.
- `auth.html`: registration and sign-in.

The main workspace HTML is now primarily markup, critical first-paint boot logic, and asset references. Large stylesheets and runtime scripts are external modules.

The root `sw.js` intentionally stays at the root so its service-worker scope covers every page and nested asset.

## 2. CSS ownership

The main workspace loads four ordered CSS entrypoints. Entry points are import manifests only; component selectors belong in the owning module.

1. `css/entrypoints/01-early-shell.css`: early responsive, home, spacing and update presentation.
2. `css/entrypoints/02-vendor.css`: hosted typography and syntax-highlighting styles.
3. `css/entrypoints/03-workspace-core.css`: foundation, shared components, brand, theme tokens and base theme surfaces.
4. `css/entrypoints/04-workspace-finish.css`: later responsive, motion, device and final theme presentation.

### Theme source of truth

- `css/themes/theme-palettes.css`: standard theme tokens.
- `css/themes/theme-surfaces.css`: maps common app surfaces and controls to theme tokens.
- `css/themes/rainbow-pro.css`: Rainbow Pro's OLED palette and base component treatment.
- `css/themes/rainbow-pro-atmosphere.css`: Rainbow Pro's viewport-wide colour field, transparent workspace layers, particle canvas stacking, and composer treatment. It is deliberately loaded last.

Rainbow Pro has two files because its palette and its full-workspace atmosphere are separate responsibilities, not competing overrides. The shared sidebar spectrum edge lives in `css/components/sidebar-spectrum-edge.css`.

Other CSS ownership is divided into `components/`, `brand/`, `layout/`, `motion/`, `responsive/`, `account/`, and `marketing/`.

**Rule:** fix a component in its owning file. Do not add another late hotfix stylesheet to win a selector fight.

## 3. JavaScript ownership and load order

JavaScript is organised by responsibility under `js/`. The script tags in `index.html` are classic, parser-ordered scripts. Their order is intentional. Do not add `async`, `defer`, or `type="module"` without checking the dependency graph.

The important startup sequence is:

1. Pre-runtime utilities: `files/file-intelligence.js`, `account/avatar-catalog.js` and `account/image-processing.js` register document extraction, static avatars and image compression.
2. `core/app-runtime.js`: owns the core chat lifecycle and shared application state.
3. `ui/dialog-service.js`: installs accessible alert, confirm, prompt and password dialogs.
4. `core/workspace-registry.js`: installs the workspace module catalogue, event bus, storage and gateway client.
5. Feature modules: Agents Studio, TruthLens, Knowledge Graph/Memory Vault, Decision Lab and Nova.
6. Motion and workspace modules: semantic SVG motion, workspace tools/windows, navigation personalization and Explore motion.
7. Prompt modules: the sole starter-prompt renderer and the sole Prompt Studio renderer.

Other pages and features load their shared modules from `js/account/`, `js/core/`, `js/features/`, `js/files/`, `js/marketing/`, `js/motion/`, `js/navigation/`, `js/prompts/`, `js/responsive/`, `js/tools/`, `js/ui/`, `js/updates/`, and `js/workspace/`.

### Runtime bridge

The core app still has a private stateful runtime. It is not split by arbitrary line ranges. Separate features use the small `window.RainbowAppRuntime` bridge, which currently exposes:

- DOM selection helper `$`.
- `notify` and `setStatus`.
- `heartfeltErrorMessage`.
- `requestGatewayWithFallback`.
- Read-only `getGateway()` and `isBusy()` accessors.

Feature-specific public interfaces are narrow:

- `window.RainbowFileIntelligence`: local file text extraction.
- `window.RainbowAvatars`: static avatar catalogue and SVG renderers.
- `window.RainbowImageProcessing`: local profile image compression.
- `window.RainbowDialog`: accessible dialog service.
- `window.RainbowWorkspace`: module registry and workspace services.
- `window.RainbowNova`: open, close, ask, speech, busy state and history reset.
- `window.RainbowPromptLibrary`: render and clear.

The main chat runtime remains the next planned refactor boundary. Split it by feature only after identifying the functions and state each feature needs, then add an explicit bridge contract.

## 4. No duplicate owners

Several old implementations have been consolidated:

- Prompt Studio now has one renderer and one owner for create/edit/delete/persistence.
- Starter prompts now have one renderer and one owner for prompt-card clicks and shuffle.
- Semantic SVG motion replaces the older duplicate autobinder.
- Mermaid's `iframe.srcdoc` contains only diagram-preview styles. App-wide theme CSS must never be placed inside that embedded document.
- Rainbow Pro's actual page-level atmosphere is in the final CSS module, not in an iframe preview template.

## 5. PWA and native packaging

- `scripts/build-mobile.mjs` recursively copies supported static files while preserving nested `css/` and `js/` paths.
- The Capacitor updater source is `js/updates/app-updates.entry.js`; the browser bundle is `js/updates/app-updates.bundle.js`.
- `sw.js` precaches the current static shell in `APP_SHELL`. When asset paths change, update that list and increment `CACHE_NAME` so old caches are retired.
- The service worker stays network-first for same-origin static requests and does not cache model inference or API responses.

## 6. Adding a feature safely

1. Put the file in the folder matching its responsibility.
2. Keep it self-contained where possible; otherwise document the exact runtime bridge dependencies.
3. Add its script after the modules it depends on, preserving the current parser order.
4. Add static assets to the service worker precache list.
5. Run syntax checks and verify every local script, stylesheet and CSS import resolves to a real file.
6. Update the relevant README when ownership or load order changes.

Avoid duplicate listeners, second renderers, CSS camouflage, and unowned override files. One feature, one owner.


## 7. Platform experience foundation

`js/core/platform-experience.js` detects the host OS, device form factor, runtime (native/PWA/browser), browser family, and available web capabilities. It exposes a read-only `window.RainbowPlatform` profile and `data-rw-*` attributes on the root element. Platform-specific styles must live in owned `css/platform/` modules and must not change shared product logic. The full platform research checklist and implementation gates live in `PLATFORM-EXPERIENCES.md`. There is intentionally no user-facing cross-platform style override.
