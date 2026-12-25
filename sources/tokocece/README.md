# Toko Cece wireframe layers

Pure static HTML, native CSS (`@layer`, `light-dark()`, custom properties), and vanilla browser JavaScript—no Node.js runtime, React, or Tailwind CSS in the delivered output.

During development, Webpack Encore compiles `sources/tokocece` into `preview/tokocece/assets/` (`THEME=tokocece npm run dev` or `THEME=tokocece npm run watch`). For release assets, run `THEME=tokocece-dists npm run build` to emit `dists/tokocece/assets/`.

## Loading order

```html
<link rel="stylesheet" href="./assets/tokocece-tokens.css">
<link rel="stylesheet" href="./assets/tokocece-elements.css">
<link rel="stylesheet" href="./assets/tokocece-components.css">
<link rel="stylesheet" href="./assets/tokocece-sections.css">
<link rel="stylesheet" href="./assets/tokocece-pages.css">
<script defer src="./assets/tokocece-elements.js"></script>
<script defer src="./assets/tokocece-components.js"></script>
<script defer src="./assets/tokocece-sections.js"></script>
<script defer src="./assets/tokocece-pages.js"></script>
```

| Layer | Responsibility |
| --- | --- |
| `tokens` | Pure `:root` / `[data-theme]` custom properties (`colors`, `typography`, `spacing`, `layout`, `elevation`, `motion`, `fields`) |
| `elements` | `@font-face` declarations, base reset, document scroll position, touch behavior, page motion, fluid typography, `.tc-container`, `.tc-icon`, `.tc-button`, `.tc-badge` |
| `components` | Self-contained UI widgets (`announcement`, `mega-menu`, `<dialog>` drawers, `product-card`, theme picker) |
| `sections` | Page landmarks (`header`, `product-grid`, `reviews`, `brands`, `footer`) |
| `pages` | Scoped page-specific layouts (`.tc-home` grid and mobile swipe rows) |

Segregate imports by page type: account and administrator wireframes only need `tokens` and `elements`, storefront subpages add `components` and `sections`, and the homepage adds `pages`.

## Rust SSR handoff

Use the five layers for the client assets of a full-page Rust renderer. The release build produces static files only. The server still needs templates, routes and typed data. The wireframe keeps purchase, search and account actions inactive.

### SOLID review

| Principle | Current evidence | What to keep separate in Rust |
| --- | --- | --- |
| Single responsibility | CSS layers divide tokens, controls, widgets, landmarks and layout. Shared modules separate `formatRupiah` (`amount.js`), `<dl>` rendering (`details.js`), cart pricing (`cart-pricing.js`), and persistence (`order-store.js`, `storage.js`). | Keep CMS queries and price formatting outside the card template. |
| Open/closed | `product-info.mjs` uses an extensible `categoryFormatters` registry (`registerCategoryFormatter`). Component CSS uses `data-scene` and `--tc-finish` attributes instead of instance IDs or hardcoded variant selectors. | Add a section renderer and register it in the page composition. Avoid editing each page for a new variant. |
| Liskov substitution | Layer entry initializers follow `(root = document) => cleanupFn` via `mountLayer`, while scoped helpers use `bind*` / `mount*` prefixes. Both native dialogs share a trigger contract. | Exercise each variant with the same open, Escape, close, focus and trigger state tests. |
| Interface segregation | Routes select only needed layer bundles. `sections.js` owns `initProductExtras` and reacts to `tc:product-ready` events without cross-layer imports from `pages.js`. | Pass each partial only the values it renders. Keep storefront dependencies off simple administrative pages. |
| Dependency inversion | `storage.js` wraps browser `localStorage`/`sessionStorage` behind safe adapters, and `cart.js` reads `data-card-*` / `data-discount` hooks before DOM fallbacks. | Map records into view models before rendering. Use route and asset helpers so templates do not depend on database records or preview paths. |

### First vertical slice

1. Use the body of `preview/tokocece/index.html` as the migration reference. The preview plugin only refreshes its asset block. The library example at `preview/tokocece/docs/pages/index.html` is a separate copy. Once the Rust templates exist, render both examples from one fixture.
2. Start with a base layout, a home page, a product row and a product card. Render one row twice with distinct IDs. A row needs an ID, title, destination and list of cards. A card needs the model, short spec and formatted price. Status, a single image and real review data are optional. Omit missing reviews and keep the empty image slot for this wireframe.
3. Serve `dists/tokocece/assets/` at `/assets/`. Read `entrypoints.json` once per release, select the layers in the order above, deduplicate URLs in order and emit CSS links and deferred scripts. The entry URLs already include `/assets/`. For HTML images, look up the logical key such as `assets/images/brand/tokocece.jpg` in `manifest.json` and prefix its relative value with the asset mount once. Preserve the CSS-relative fonts and images. Version or revalidate stable filenames on deploy.
4. Replace `docs/pages/...` links with CMS routes. Map the reviews link to the CMS reviews route. Escape dynamic values through the template engine. Give every disclosure a unique target and matching `aria-controls`. Render one “Lihat semua” anchor per row at all widths. Mobile rows scroll horizontally.
5. Render real content and links in the initial response. Use native JS for enhancement. Existing entries self-mount on document load. If the CMS later replaces fragments without reloading, expose explicit mount and cleanup functions and test replacement of open dialogs and rows. Current full-page tests do not cover partial updates.

### Verification

Run from the themes repository root.

```sh
npm run lint
node sources/tokocece/render-catalog.mjs
THEME=tokocece npm run build
THEME=tokocece-dists npm run build
node sources/tokocece/check-ssr.mjs
npm test
```

`npm run lint` runs Stylelint (enforcing `--tc-*` custom property prefixes, zero ID selectors, no raw hex outside `css/tokens/`, and tokenized `font-size`, `border-radius`, and positive `z-index`) plus Prettier formatting checks across `sources/tokocece`.

The check covers normalized preview body parity, unique IDs, controls, fragment links and release file references for the current markup. It does not run a Rust server. Test a nested route with zero, one and many products, long names, missing reviews, JavaScript disabled and reduced motion before connecting live CMS data.

## Catalog wireframe

The collection landing page includes the eight homepage products and sixteen local examples. Prices, review numbers and availability are illustrative. Rebuild the three HTML files after changing the shared homepage shell or sample products.

```sh
node sources/tokocece/render-catalog.mjs
THEME=tokocece npm run build
```

| Preview under docs/pages | Purpose |
| --- | --- |
| collection/index.html | Complete sample catalog |
| collection/category/index.html | PC parts across five component categories |
| collection/category/products.html?kategori=laptop | One category selected by its slug |

Load the pages layer for catalog routes. Native JS selects the category from the URL, adapts filters to available values and moves one filter form between the desktop rail and mobile dialog. In the CMS, render the selected products and filter options on the server using typed records. Replace the static generator and derived display-text fields with those records. Keep category links and catalog state usable without client-side filtering.

### Shared page behavior

Load tokens and elements CSS and the deferred elements script once per document.
The elements entry sets manual document scroll restoration. Normal visits, reloads and
history returns start at the top. An explicit link to a section keeps its destination
on the initial visit. Same-document history and horizontal scrollers belong to their components.

Use native controls and the shared touch field minimum. Double taps do not trigger
smart zoom. Pinch zoom and browser zoom stay available. Motion uses token durations
and respects reduced motion. Page templates need no startup listeners.
