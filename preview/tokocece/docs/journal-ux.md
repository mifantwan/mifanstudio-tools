# Jurnal Toko Cece

This is a review of the static Indonesian wireframe. The design uses published usability findings and browser measurements. We have not observed Toko Cece shoppers using these pages.

## What changed and why

| Reader task | Evidence and design decision |
| --- | --- |
| Decide what to read | [Nielsen Norman Group’s eye-tracking research](https://www.nngroup.com/articles/layer-cake-pattern-scanning/) describes how readers move between headings. List entries keep titles intact, with category above and publication details below. More specific post headings help readers find a decision or action. |
| Find a specific story | [Baymard’s mobile list research](https://baymard.com/research-articles/mobile-ux-ecommerce) reports difficulty recalling active filters. We applied this finding from commerce to editorial browsing. Search and category remain together beneath the site header. Show the count and Hapus filter whenever a filter is active. |
| Compare nearby results | [NN/g’s recognition heuristic](https://www.nngroup.com/articles/ten-usability-heuristics/) supports displaying relevant choices together. One illustrated lead and two supporting headlines appear above the list. The three stories rejoin the results during search and filtering. Related reading uses the same thumbnail and heading order as the full list. |
| Start reading quickly | [NN/g’s guidance on mobile imagery](https://www.nngroup.com/videos/mobile-images/) highlights the cost of large decorative illustrations. The title comes first. A smaller category illustration sits beside the summary on phones. |
| Read across devices | [GOV.UK layout guidance](https://design-system.service.gov.uk/styles/layout/) recommends limiting line length. Body copy uses the existing base type size, 1.55 line height and a 68ch maximum measure. Use [W3C reflow guidance](https://www.w3.org/WAI/WCAG22/Understanding/reflow) for the 320 CSS pixel test. |
| Compare prices or models | [W3C table guidance](https://www.w3.org/WAI/tutorials/tables/) informed captions and scoped row and column headings. Keep labels attached to their values and allow text to wrap. |
| Browse more results | [GOV.UK pagination guidance](https://design-system.service.gov.uk/components/pagination/) informed numbered links, current page indication, and previous and next links. The project brief sets the page size at 9. Filter the complete set before slicing it. |

## Historical measurements before the compact front page

Chromium at 320 × 640 CSS pixels, light theme, default text scale and fonts loaded. Distances are measured from the viewport top at initial load. The post sample is the same 12 original category examples in both runs.

| Measure | Before | After |
| --- | ---: | ---: |
| Top of first entry under Semua artikel | 789 px | 488 px |
| Mean top of first post body block | 539 px | 326 px |
| Mean height of the article including its lead | 1,073 px | 744 px |

These values describe layout. They do not measure comprehension, reading speed or conversion.

## Reuse and testing

- The journal renderer composes the shell. The front page module selects the picks and the story module renders links across all layouts. Category layouts and content fixtures are in the journal source folder. The additional 12 short examples reuse category artwork.
- The same entry pattern renders the main list and Baca juga. The toolbar uses the shared sticky header offset, search element, select control and theme tokens. The page module handles search, paging and browser history.
- The preview paginates in the browser. For Rust SSR, apply the same filters and ordering before selecting each page, and emit the visible range, total and links in HTML.
- Exercise pages two and three, browser Back, clearing a zero-result search, and switching categories while scrolled. Test at 320, 390, 768, 1024 and 1440 CSS pixels.
- For a moderated test, ask readers to find the spreadsheet comparison without naming its category, compare the two laptop models and return to their previous search. Record wrong turns, time to first relevant result and whether they retain their place. Check touch and keyboard behavior on physical devices.

### Optional shopping help

Pilihan Toko Cece appears after the list or article. Editorial choices live in
`sources/tokocece/journal/recommendations.mjs`. Match the task and budget, explain
the fit, and use fewer links when the catalog lacks a good match. The preview
uses sample prices. No tracking, timed prompts or automatic slides are needed.

- [NN/g on related content](https://www.nngroup.com/articles/related-content-pageviews/) informed placement after reading.
- [Baymard on cross-selling](https://baymard.com/research-articles/product-recommendations-cart) informed relevance checks. Its research focused on carts.
- [Research on sales pressure](https://researchworks.creighton.edu/esploro/outputs/journalArticle/An-offer-you-cant-refuse-consumer/991006010430402656) informed the choice to offer optional detail links.

Test whether readers can explain why suggestions fit and can keep reading without interruption.

### Publication routes for the Rust preview

Open `pages/blogs/jurnal.html` directly. Page links stay relative and retain
the HTML extension. Use `sources/tokocece/journal/routes.mjs` for public handles
and the site origin. Each post keeps its handle when its title or category changes.

| Preview under docs/pages | Content |
| --- | --- |
| blogs/jurnal.html?page=2 | Nine articles per page |
| blogs/jurnal/rakit-pc-gaming-7-juta.html | One article |
| blogs/jurnal/tagged/rakit-pc.html | Category archive |
| blogs/jurnal/tagged/upgrade.html | Topic archive |
| author/tim-toko-cece.html | Team profile, public path /pages/author/tim-toko-cece.html |
| blogs/jurnal.atom and blogs/jurnal.rss | Article summaries |

Both archive types use the same renderer and share a unique handle namespace.
Older files forward bookmarks with their query and fragment intact. When migrating
to Rust, use server redirects, emit the paginated canonical URL on the server,
and verify the public origin and image paths before publishing. The preview
updates the page number in the head with JavaScript. Comment previews stay local.
