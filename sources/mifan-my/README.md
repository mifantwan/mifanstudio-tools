# Mifan My platform integration

Run `THEME=mifan-my-dists npm run build` from the repository root. Copy
`dists/mifan-my/assets/` as a unit. Keep the relative `fonts/` folder and
license files. The build replaces that output directory on every production run.

## Loading order

Replace `./assets/` with the host platform's asset URL. The font paths inside
the production CSS resolve relative to the elements stylesheet.

```html
<link rel="stylesheet" href="./assets/mifan-my-tokens.css">
<link rel="stylesheet" href="./assets/mifan-my-elements.css">
<link rel="stylesheet" href="./assets/mifan-my-components.css">
<link rel="stylesheet" href="./assets/mifan-my-sections.css">
<link rel="stylesheet" href="./assets/mifan-my-pages.css">
<script defer src="./assets/mifan-my-components.js"></script>
<script defer src="./assets/mifan-my-sections.js"></script>
```

| Layer | Contents |
| --- | --- |
| tokens | CSS custom properties for color, spacing, type and breakpoints |
| elements | Fonts, reset, base HTML styles, containers, grids and forms |
| components | Form controls, floating widgets and notifications |
| sections | Header, navigation and announcements |
| pages | Article layout and page stacking order |

Start with tokens. Elements include global selectors that affect the entire
document. Add higher layers for the markup in use. Both scripts initialize
automatically. Load each once, and omit scripts when no interactions are needed.
Existing navigation and notification behaviors expect the theme's `local-*` IDs.
The notification example contains sample messages. Replace them before using it
on a live site.

For automated integration, read `assets/entrypoints.json` in layer order.
Replace the leading `/assets/` in each URL if the platform uses another base.
Preserve the asset filenames, including hashed font names.

## Authoring

Each layer starts with `sass/<layer>.sass`. A matching `js/<layer>.js`
adds behavior to that bundle. Encore includes the stylesheet automatically.
Restart the dev server after adding or removing a JavaScript entry.
Run `NODE_ENV=mifan-my npm run dev` to preview. Keep the body markup outside
the generated asset markers in `preview/mifan-my/index.html`.
