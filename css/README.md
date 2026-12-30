# Rainbow AI CSS architecture

## Loading contract

`index.html` loads five CSS entrypoints at the same document phases where the original stylesheet groups were loaded. The entrypoints contain **imports only**. Their import order preserves the original cascade order, including the separation around inline JavaScript and deferred scripts.

- `entrypoints/01-early-shell.css`: early shell styling after the auth gate.
- `entrypoints/02-vendor.css`: hosted fonts and syntax-highlighting styles.
- `entrypoints/03-workspace-core.css`: foundation, shared components, themes and initial Rainbow Pro styling.
- `entrypoints/04-rainbow-pro-ambient.css`: Rainbow Pro finishing/ambient rules loaded after the main app script.
- `entrypoints/05-workspace-finish.css`: late responsive, motion, device and finish layers.

Do not move an import between entrypoints without checking the script and stylesheet order in `index.html`. The phase boundaries are intentional.

## Source folders

- `core/`: global design foundations and auth gate.
- `themes/`: theme palettes, shared themed surfaces and theme-specific presentation.
- `components/`: reusable UI component styling.
- `brand/`: logos, brand assets and brand-specific presentation.
- `motion/`: SVG and interface motion.
- `responsive/`: viewport-specific composition and touch layouts.
- `entrypoints/`: stylesheet loading manifests, not a place for component rules.

## Migration status

The first extraction moved the 29 real inline style blocks out of `index.html` without changing their declarations. The original large foundation stylesheet is now `core/foundation.css`. Several pre-existing root-level CSS files are still loaded by the entrypoints and will be moved only after their use by other HTML pages is checked.

**Important:** extraction is not the same as consolidation. The current theme palette duplicates and repeated component rules are being audited before any declarations are removed. Avoid adding another late override as a quick fix; edit the owning module once ownership is established.
