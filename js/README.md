# Rainbow AI JavaScript architecture

## Execution contract

The scripts extracted from `index.html` remain **classic scripts**, not ES modules. They execute synchronously in their original document order. Do not add `async`, `defer`, or `type="module"` to these script tags without checking the shared runtime dependencies.

## Shared page modules

- `core/pages-routing.js`: cross-page navigation and route redirects.
- `core/pwa-register.js`: registers the root-scoped `sw.js` service worker.
- `updates/app-updates.entry.js`: Capacitor updater source entry; the mobile build emits `updates/app-updates.bundle.js`.
- `account/auth.js`: registration and sign-in page behavior.
- `account/avatar-catalog.js`: static custom avatar catalogue and SVG rendering, loaded before the core runtime.
- `account/image-processing.js`: local profile-image compression, independent of account storage.
- `marketing/ecosystem.js`: shared ecosystem-page interactions.
- `navigation/home-navigator.js`: home/Spearch navigation to the other Rainbow pages.
- `navigation/mobile-navigation.js`: mobile navigation controls.
- `responsive/touch-compat.js`: touch-device compatibility helpers.
- `motion/nano-particles.js`: the shared full-viewport particle canvas.

## Modules

- `ui/dialog-service.js`: accessible alert, confirm, prompt and password dialogs; loaded immediately after the core runtime.

- `core/app-runtime.js`: main Rainbow AI runtime, chat lifecycle, gateway requests, conversation state, profile and account-facing UI, settings and shared event handlers.
- `files/file-intelligence.js`: independent local text/PDF/DOCX/spreadsheet metadata and text extraction, exposed as `window.RainbowFileIntelligence` before the app runtime.
- `core/workspace-registry.js`: module catalogue, event bus, browser storage and same-origin `/api/` gateway client.
- `features/agents-studio.js`: locally configured specialist agents and sequential workflows.
- `features/truthlens.js`: evidence-first claim analysis interface.
- `features/knowledge-memory.js`: local Knowledge Graph and Memory Vault.
- `features/decision-lab.js`: weighted decision matrix and local document inspection.
- `features/nova-learning-companion.js`: voice-enabled Nova companion, wired through the small `window.RainbowAppRuntime` bridge. Its `window.RainbowNova` API exposes only `open`, `close`, `ask`, `speakText`, `isBusy` and `clearHistory` to the core runtime.
- `tools/workspace-tool-renderers.js`: local workspace tools and their rendering helpers.
- `workspace/workspace-window-manager.js`: floating workspace windows and their saved layouts.
- `workspace/navigation-personalization.js`: sidebar navigation ordering, grouping and customization.
- `motion/explore-temperature-motion.js`: Spearch/Explore motion and panel behavior.
- `prompts/prompt-library-renderer.js`: the sole prompt-library owner, including curated templates, search, categories, create/edit/delete, persistence and reset.
- `prompts/starter-prompts-repair.js`: sole welcome-screen starter prompt renderer and prompt-card interaction owner. The duplicate renderer and click/shuffle handlers were removed from the core runtime.
- `motion/semantic-svg-motion.js`: semantic SVG role classification, nested geometry animation and mutation-observer refresh. This replaces the older duplicate autobinder.

The main runtime is still a large IIFE. Nova is the first feature extracted behind a narrow runtime bridge (`# Rainbow AI JavaScript architecture

## Execution contract

The scripts extracted from `index.html` remain **classic scripts**, not ES modules. They execute synchronously in their original document order. Do not add `async`, `defer`, or `type="module"` to these script tags without checking the shared runtime dependencies.

## Modules

- `core/app-runtime.js`: main Rainbow AI runtime, chat lifecycle, gateway requests, conversation state, profile and account-facing UI, settings and shared event handlers.
- `features/nova-learning-companion.js`: voice-enabled Nova companion, wired through the small `window.RainbowAppRuntime` bridge.
- `tools/workspace-tool-renderers.js`: local workspace tools and their rendering helpers.
- `workspace/workspace-window-manager.js`: floating workspace windows and their saved layouts.
- `workspace/navigation-personalization.js`: sidebar navigation ordering, grouping and customization.
- `motion/explore-temperature-motion.js`: Spearch/Explore motion and panel behavior.
- `prompts/prompt-library-renderer.js`: prompt library cards, filtering and saved templates.
- `prompts/starter-prompts-repair.js`: independent welcome-screen starter prompt renderer.
- `motion/svg-motion-autobind.js`: automatic SVG role and motion binding.

, notifications, status, gateway fallback and a busy-state getter). The main runtime must be split feature-by-feature using explicit dependency contracts, not arbitrary line ranges. Keep the script order stable.
