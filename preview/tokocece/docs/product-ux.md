# Product selection and purchase summary

This wireframe uses the existing sample prices and products. The decisions below apply published research and design guidance. They have not been tested with Toko Cece shoppers.

## Comparing variants

[Baymard’s product page usability research](https://baymard.com/research-articles/current-state-ecommerce-product-page-ux) found that shoppers could miss available sizes hidden in menus. We applied that finding to four short groups of hardware choices. Each group shows all alternatives and the price change relative to its base configuration. This costs vertical space, so longer future lists such as dozens of models should be tested separately.

The native radio groups allow one choice per category. The whole label is a target. The selected condition, accessories, warranty and packaging adjustments add to the unit price before multiplication by quantity.

## Purchase frequency

[Shopify’s subscription guidelines](https://shopify.dev/docs/storefronts/themes/pricing-payments/subscriptions/subscription-ux-guidelines) emphasize showing the price for the selected plan and adapting the purchase action. The wireframe starts with a single purchase and no enabled repeat interval. Opting in reveals a frequency question in the same form, following the [GOV.UK radio guidance](https://design-system.service.gov.uk/components/radios/). The total is per shipment. No savings are assumed.

For a live catalog, show repeat delivery only on eligible products. A laptop or CPU is an unlikely replenishment purchase. Check whether shoppers understand that another unit will ship and be billed each time. Use the actual merchant terms for renewals and cancellation.

## Keeping choices accessible

[Baymard’s large-screen design examples](https://baymard.com/research-articles/responsive-upscaling) illustrate how a sticky summary can preserve purchase context. The bar appears only when the primary purchase button is fully below the visible screen or entirely above the usable area under the sticky header. Even partial visibility hides the bar. On narrow screens it retains the amount, quantity, frequency and return button. Ke pembelian moves to the selected purchase mode when the button is below the screen. Ubah pilihan returns to the selected condition after scrolling past the form.

The bar reserves footer space and scroll clearance to reduce the risk of [obscuring keyboard focus](https://www.w3.org/WAI/WCAG22/Techniques/failures/F110). Check both scroll directions with a keyboard, mobile safe areas, larger text and reduced motion.

## Suggested shopper test

1. Compare two accessory packages and explain the price difference before selecting either.
2. Choose two units every four months. Ask what will ship and what will be charged each time.
3. Read the specifications, return to the form, and switch to a single purchase without losing the variants.
4. Record incorrect totals, accidental subscription choices, missed controls and whether participants can recover without help.

## Product page audit and next steps

In the local Chromium preview with the MacBook Air M1, the primary action started below the fold at 320 × 568, 390 × 844, 768 × 1024, 1024 × 768, 1280 × 800 and 1440 × 900. It was visible at 1920 × 1080. These are layout observations, not conversion results.

1. Test a shorter path for the base configuration. At 390 × 844, variant choices take about 409 CSS pixels. Keep condition visible and test a single expandable row for optional accessories, warranty and packaging, with selected extras and their combined cost always shown. Compare time to reach the purchase button and incorrect selections against the current layout.
2. Make the product decision easier. Test a short configuration summary near the price and jump links from the rating and summary to the reviews and specifications. On mobile, verify that shoppers notice when an offscreen photo group changes.
3. Test recurring purchases separately with replenishable products. Ask shoppers to explain the next shipment, amount and interval before confirming. Measure accidental subscriptions and whether they can switch back without losing their selections.
4. Before using live data, replace sample ratings, review text and placeholder photos. Test recommendations with actual compatibility data, especially motherboard sockets, RAM type and device connections.
