# Rainbow AI CSS architecture

## Loading contract

`index.html` loads five CSS entrypoints at the same document phases where the original stylesheet groups were loaded. The entrypoints contain **imports only**. Their import order preserves the original cascade order, including the separation around inline JavaScript and deferred scripts.

- `entrypoints/01-early-shell.css`: early shell styling after the auth gate.
- `entrypoints/02-vendor.css`: hosted fonts and syntax-highlighting styles.
- `entrypoints/03-workspace-core.css`: foundation, shared components, themes and initial Rainbow Pro styling.
- `entrypoints/04-workspace-ambient.css`: Shared ambient workspace and late brand sizing loaded after the main app script.
- `entrypoints/05-workspace-finish.css`: late responsive, motion, device and finish layers.

Do not move an import between entrypoints without checking the script and stylesheet order in `index.html`. The phase boundaries are intentional.

## Source folders

- `core/`: global design foundations and auth gate.
- `themes/theme-palettes.css`: the single owner of Dark, Midnight, Light, Aurora, Nebula, Sakura, Forest, Ember and Arctic tokens.
- `themes/theme-surfaces.css`: maps shared UI surfaces and controls to those tokens.
- `themes/rainbow-pro.css`: the single final owner of every Rainbow Pro (prism) rule, loaded after shared responsive/device styling.
- `effects/workspace-ambient-field.css`: shared full-workspace particle and glass field for all themes.
- `components/sidebar-spectrum-edge.css`: shared sidebar spectrum edge; its fill and ambient layer are theme-variable driven.
- Other files in `themes/`: theme-specific effects and refinements, being consolidated.
- `components/`: reusable UI component styling.
- `brand/`: logos, brand assets and brand-specific presentation.
- `motion/`: SVG and interface motion.
- `responsive/`: viewport-specific composition and touch layouts.
- `entrypoints/`: stylesheet loading manifests, not a place for component rules.

## Migration status

The first extraction moved the 29 real inline style blocks out of `index.html` without changing their declarations. The original large foundation stylesheet is now `core/foundation.css`. Several pre-existing root-level CSS files are still loaded by the entrypoints and will be moved only after their use by other HTML pages is checked.

**Important:** extraction is not the same as consolidation. Theme palette ownership is now consolidated: standard theme tokens live in `themes/theme-palettes.css`, shared component surfaces in `themes/theme-surfaces.css`, and Rainbow Pro tokens in `themes/rainbow-pro.css`. Rainbow Pro rules were consolidated into one final theme module. Shared sidebar edge and workspace ambience now live under `components/` and `effects/`, not under `themes/`. Avoid adding another late override as a quick fix; edit the owning module once ownership is established.
