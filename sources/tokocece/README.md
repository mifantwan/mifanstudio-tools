# Toko Cece wireframe layers

Pure static HTML, native CSS (`@layer`, `light-dark()`, custom properties), and vanilla browser JavaScript—no Node.js runtime, React, or Tailwind CSS in the delivered output.

During development, Webpack Encore compiles `sources/tokocece` into `preview/tokocece/assets/` (`THEME=tokocece npm run dev` or `THEME=tokocece npm run watch`). For release assets, run `THEME=tokocece-dists npm run build` to emit `dists/tokocece/assets/`.

## Release access

The [release access guide](access/README.md) covers the production host list, seven-day expiry for copies, Nginx configuration, and tests. Use HTTPS for the distribution. Keep the unrestricted preview private.

## Open the wireframes

Open `preview/tokocece/docs/index.html#pages` in a browser. Under Storefront, expand Product categories or Product samples to open individual HTML files. Keep the preview folder together so relative links and assets work from disk.

Each page under `preview/tokocece/docs/pages/` has its own HTML. Shared generators in `sources/tokocece/` write these files from the homepage shell and fixtures. Edit the generator for durable template changes. Running `render-catalog.mjs` overwrites generated pages.

## Public UI review

Share the [page library](https://ui-preview.tokocece.com/docs/#pages) or the [storefront](https://ui-preview.tokocece.com/). Anyone with the link can open the review. Use sample data only. The site serves a snapshot of the rendered pages with a fresh release asset build. Changes to the development preview stay separate.

Cloudflare Tunnel forwards `ui-preview.tokocece.com` to `http://127.0.0.1:8082`. The systemd unit in `access/tokocece-ui-preview.service` runs `access/serve-review.py` from its installed copy in `/usr/local/lib/tokocece/`. The unit serves the directory selected by `/home/projects/tokocece.com/staging/current`. Keep the hostname intact at the tunnel origin.

To prepare a new snapshot on this server, run from the repository root after regenerating and checking the preview pages.

```sh
stage=/home/projects/tokocece.com/staging
release="$stage/releases/$(date -u +%Y%m%dT%H%M%SZ)"
node sources/tokocece/build-review.mjs "$release"
```

After reviewing the build, publish it by switching the symlink and restarting only the static service. Keep the previous target for rollback.

```sh
readlink "$stage/current"
ln -s "$release/tokocece" "$stage/current.next" &&
  mv -Tf "$stage/current.next" "$stage/current" &&
  systemctl restart tokocece-ui-preview.service
curl -fsSI https://ui-preview.tokocece.com/docs/
```

## Dashboard components for the Rust CMS

Use the HTML emitted by `ssr/workspace.mjs` for tiles, links and Akses cepat, and `ssr/dialog.mjs` for dialog headings and close buttons. Keep IDs unique in the Rust templates. Connect each dialog to its heading with `aria-labelledby` and each trigger to its dialog with `aria-controls`. The shared `openDialog` helper moves focus on open and restores it on dismissal. Date and time pickers can focus their selected value for keyboard users.

Orders and Riwayat transaksi use the same `.tc-work-queues` button group and `bindStatusCarousel`. Keep the full status in the HTML. Mobile truncation, close buttons and carousel styles live in `css/pages/dashboard-controls.css`. Run `node sources/tokocece/check-ssr.mjs` after regenerating previews to check the rendered markup.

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
| `elements` | `@font-face` declarations, base reset, document scroll position, touch behavior, page motion, fluid typography, unified `+/-` disclosure transitions, `.tc-container`, `.tc-icon`, `.tc-button`, `.tc-badge` |
| `components` | Self-contained UI widgets (`announcement`, `mega-menu`, `<dialog>` drawers, `product-card`, theme cycle button) |
| `sections` | Page landmarks (`header`, `product-grid`, `reviews`, `brands`, `footer`) |
| `pages` | Scoped page-specific layouts (`.tc-home` grid and mobile swipe rows) |

The storefront shares the five layers above. The pages script checks for matching markup and loads the relevant interaction code on demand. Keep the hashed `tc-*.js` files next to `tokocece-pages.js`. Deploy the entire assets folder from one build. CSS stays in shared layer files so page layouts render before JavaScript runs.

## Rust SSR handoff

Use the five layers for the client assets of a full-page Rust renderer. The release build produces static files only. The server still needs templates, routes and typed data. Cart, search, checkout and other interactions use sample data and browser storage. No backend processes orders or payments. The [administrator dashboard](../../preview/tokocece/docs/pages/administrator/index.html) shares the storefront image heading, typography, icons, theme, badges and selection controls. The desktop index starts with an icon rail. Every mobile page uses the same labeled dock. Dashboard navigation renders each workspace at its own URL. The mobile drawer keeps the current page until a destination is chosen. The overview and order list read the same role rules and work state. Report drafts and confirmations stay in the current browser session. Catalog, journal and configuration views provide previews and links. Inventory and live editing require server integration. See the [interaction review](../../preview/tokocece/docs/admin-order-ux.html).

### Account wireframes

Open `preview/tokocece/docs/pages/accounts/login.html` for shared sign-in or `accounts/user/index.html` for the customer dashboard. The account menu links to profile, security, role upgrades and sample Mitra and Partner views. The storefront header returns to the active dashboard. Over HTTP, the role and recent receipt reference are tab-scoped. When opening HTML files directly, these two preview keys use local storage for Firefox compatibility. Sign out to clear them. Product lists remain browser-local. No cross-device sync is performed.

The guest wishlist, comparison and order confirmation link into registration with an allowlisted destination. The same product list renderer powers the guest and account pages. See `preview/tokocece/docs/account-journeys.md` for the review, acceptance steps and Rust integration notes.

The templates in `accounts/` render individual HTML files. The forms accept a sample six-digit code and do not store credentials, send email, grant permissions or change account data. Rust SSR will supply the identity, authorized roles, activity and form actions.

### Shared interface rules

- Choose a type role, spacing step and control size from the tokens first. Extended sizes describe layout bounds at a 16px root. Prefer the core steps for padding and gaps. Keep media and container query thresholds literal because custom properties cannot resolve in those conditions.
- Storefront, accounts, administration, system and installation screens share elements and form controls. Account panels and dashboard section headings live in `css/components/workspace.css`. Use the same heading action for the same destination. Keep a repeated action only where a different context makes it useful, such as a mobile checkout control outside the original scroll position.
- `journal/story.mjs` renders one story pattern. `journal/front-page.mjs` selects the lead and two supporting stories. The journal page composes those sections with the archive. The article list excludes picks until a reader searches or filters. The same search and category controls apply to the complete collection.

### SOLID review

| Principle | Current evidence | What to keep separate in Rust |
| --- | --- | --- |
| Single responsibility | CSS layers divide pure tokens, controls, widgets, landmarks and page layouts (`administrator.css`, `admin-overview.css`, `admin-orders.css`, `admin-payments.css`, `seller-visit.css`). Shared JS/SSR modules separate `formatRupiah` (`amount.js`, `ssr/format.mjs`), Jakarta date helpers (`administrator/booking.mjs`), `<dl>` rendering (`details.js`), cart line views (`cart-view.js`), cart pricing (`cart-pricing.js`), shopping flow steps (`pages/shopping/*`), external seller handoff (`services/seller-visit.mjs`, `seller-link.js`), and persistence (`order-store.js`, `storage.js`). | Keep CMS queries and price formatting outside the card template. |
| Open/closed | `product-info.mjs` uses an extensible `categoryFormatters` registry (`registerCategoryFormatter`). Service, help, shopping, and administrator workspace views dispatch through declarative handler registries (`request.js`, `help.js`, `shopping.js`, `administrator.js`, `administrator/directory.mjs`), and cart items carry capability flags (`pricePending`) instead of slug checks. Component CSS uses `data-scene`, `--tc-heading-*`, and `--tc-finish` hooks instead of cross-layer `:not()` overrides. | Add a section renderer and register it in the page composition. Avoid editing each page for a new variant. |
| Liskov substitution | All layer entry initializers (`elements`, `components`, `sections`, `pages`) follow `(root = document) => cleanupFn` via `mountLayer` with idempotent `WeakSet` guards, while scoped helpers use `bind*` prefixes (`bindAmounts`, `bindValidation`, `bindStepScroller`, `bindBuilder`). Modal and drawer `<dialog>` components share a uniform trigger and dismiss contract. | Exercise each variant with the same open, Escape, close, focus and trigger state tests. |
| Interface segregation | The page loader matches only the controls in the current HTML. Product specs, related cards and reviews are rendered by the static templates. | Keep data selection in Rust and limit browser code to the interactions on each page. |
| Dependency inversion | `storage.js` wraps browser storage behind versioned `tokocece.*.v1` adapters, `feedback.js` centralizes `aria-describedby` + `aria-invalid` validation across all forms, `ssr/catalog-data.mjs` provides typed fixtures instead of HTML scraping, and client scripts read `data-route` hooks before preview fallbacks. | Map records into view models before rendering. Use route and asset helpers so templates do not depend on database records or preview paths. |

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

The static check verifies matching homepage bodies, release asset references, page IDs, local links, control targets, category contents and initial product markup. It never starts a Rust server.

## Catalog wireframe

Use one Rust template per page type. The generated files are example outputs of shared templates. The fixtures in `ssr/catalog-data.mjs` supply 11 categories and 24 products. Only the MacBook Air M1 sample includes the subscription selector.

| Preview under docs/pages | Source |
| --- | --- |
| `collection/index.html` and `collection/category/index.html` | `render-catalog.mjs` for the full catalog and PC parts |
| `collection/category/<slug>.html` | `render-catalog.mjs` with a category filter applied before rendering |
| `products/<slug>.html` | `render-product.mjs`, `product-info.mjs`, `ssr/product-extras.mjs` and `render-reviews.mjs` |
| `product.html` and `collection/category/products.html` | Compatibility entry points for older bookmarks |

Search terms, sorts and other temporary UI choices stay in query parameters or browser state. The initial product and category content is available directly in HTML. Product options update the sample specification locally.

### Shared page behavior

Load tokens and elements CSS and the deferred elements script once per document.
The elements entry sets manual document scroll restoration. Normal visits, reloads and
history returns start at the top. An explicit link to a section keeps its destination
on the initial visit. Same-document history and horizontal scrollers belong to their components.

Use native controls and the shared touch field minimum. Double taps do not trigger
smart zoom. Pinch zoom and browser zoom stay available. Motion uses token durations
and respects reduced motion. Page templates need no startup listeners.
