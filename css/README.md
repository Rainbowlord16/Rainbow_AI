# Rainbow AI CSS architecture

## Loading contract

`index.html` uses four ordered CSS entrypoints plus the small early auth gate. Each entrypoint contains imports only. The groups preserve the original load phases around the page's scripts.

- `entrypoints/01-early-shell.css`: mobile, spacing, visual, home and updater styles.
- `entrypoints/02-vendor.css`: hosted typography and syntax-highlighting styles.
- `entrypoints/03-workspace-core.css`: foundation, components, brand, theme palettes/surfaces and the Rainbow Pro base palette.
- `entrypoints/04-workspace-finish.css`: late responsive, motion, device and final theme-atmosphere styles.

Keep the import order inside each entrypoint stable. Do not move a stylesheet across an entrypoint without checking its relationship to the inline scripts in `index.html`.

## Source folders

- `core/`: global design foundations and auth gate.
- `themes/theme-palettes.css`: the single owner of Dark, Midnight, Light, Aurora, Nebula, Sakura, Forest, Ember and Arctic tokens.
- `themes/theme-surfaces.css`: maps shared UI surfaces and controls to those tokens.
- `themes/rainbow-pro.css`: Rainbow Pro OLED palette and base component treatment.
- `themes/rainbow-pro-atmosphere.css`: Rainbow Pro viewport gradient, particle layering and transparent workspace surfaces; loaded last.
- `components/`: reusable UI component styling, including the shared sidebar spectrum edge.
- `brand/`: logos, brand assets, brand refresh styling and brand-specific presentation.
- `account/`: sign-in page styling.
- `marketing/`: shared ecosystem-page styling.
- `motion/`: SVG and interface motion.
- `responsive/`: viewport-specific composition and touch layouts.
- `layout/`: app-shell and home/workspace composition.
- `entrypoints/`: stylesheet loading manifests, not a place for component rules.

## Migration status

The first extraction moved real inline style blocks out of `index.html` while preserving their order. Styles found inside JavaScript template strings (such as the Mermaid preview's `iframe.srcdoc`) are not page stylesheets and must remain part of that script unless their embedded-document loading is deliberately redesigned.

Standard theme palette ownership is consolidated. Rainbow Pro has a separate base palette and a final atmosphere module. Repeated component selectors in the legacy root-level stylesheets are still being audited before cleanup. Avoid adding late override patches; update the owning module.
