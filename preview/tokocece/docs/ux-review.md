# Toko Cece homepage UX review

This review applies published research to the static homepage. It includes browser checks. Shopper behavior and conversion effects remain unmeasured.

## Finding and comparing hardware

[Baymard’s product-list usability research](https://baymard.com/blog/product-listing-page-plp-ux) highlights the importance of showing enough information to evaluate an item from the list. A shopper looking for a 16 GB laptop should be able to compare models and prices without opening several pages.

Keep one inset media space, one semantic status pill (`data-status="ready"` for store warranty stock, `data-status="preorder"` for pre-orders, neutral default for reference prices), a two-line readable model title, a specification line, a dominant purchase price (with subordinate strikethrough previous price), and a compact star with review count. Keep RAM before storage. Secondary quick actions (favorite and compare) remain quiet on fine pointers until hover, focus, or active selection so grids scan without visual clutter, following [the proximity principle](https://www.nngroup.com/articles/gestalt-proximity/). Ratings and review counts are local wireframe examples.

## Navigating on a phone

A partially visible card is easy to miss. Keep native swipe and offer a “Lihat semua” link to the full listing. This applies [W3C guidance on carousel controls](https://www.w3.org/WAI/tutorials/carousels/functionality/) to the four scrollable lists. Use the compact menu to reach each section directly. Keep the heading visible below both sticky bars.

The mobile header and product actions use the shared touch target token. This is a design choice above the [WCAG minimum target size](https://www.w3.org/TR/WCAG22/#target-size-minimum). The small announcement control keeps the strip compact.

## Motion and attention

For an overflowing announcement, provide Jeda and Lanjut for keyboard and touch users. With reduced motion, wrap the message. [WCAG guidance on pausing moving content](https://www.w3.org/TR/WCAG22/#pause-stop-hide) explains why people need control over persistent movement alongside other content.

## Next shopper test

Ask Indonesian shoppers to find the least expensive laptop with at least 16 GB RAM, locate a COD check for their city, and read the complete announcement. Avoid naming controls in the prompt. Record whether they finish unaided, the first action they take, any missed products and any confusion between reference and purchase prices. Compare these observations with the previous layout before drawing conclusions about improvement.
