# Rainbow AI JavaScript architecture

## Execution contract

The scripts extracted from `index.html` remain **classic scripts**, not ES modules. They execute synchronously in their original document order. Do not add `async`, `defer`, or `type="module"` to these script tags without checking the shared runtime dependencies.

## Modules

- `core/app-runtime.js`: main Rainbow AI runtime, chat lifecycle, gateway requests, conversation state, profile and account-facing UI, settings and shared event handlers.
- `tools/workspace-tool-renderers.js`: local workspace tools and their rendering helpers.
- `workspace/workspace-window-manager.js`: floating workspace windows and their saved layouts.
- `workspace/navigation-personalization.js`: sidebar navigation ordering, grouping and customization.
- `motion/explore-temperature-motion.js`: Spearch/Explore motion and panel behavior.
- `prompts/prompt-library-renderer.js`: prompt library cards, filtering and saved templates.
- `prompts/starter-prompts-repair.js`: independent welcome-screen starter prompt renderer.
- `motion/svg-motion-autobind.js`: automatic SVG role and motion binding.

The main runtime is still a large IIFE. It has been externalized without changing its source so it can be split safely in a later pass. That next pass must first map its shared state, private helpers and public `window.RainbowWorkspace` contracts. Do not split it by arbitrary line ranges.
