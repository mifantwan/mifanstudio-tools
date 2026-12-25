# Service wireframes

Edit the four HTML sources in `sources/tokocece/pages/services/`. The fifth file, `review.html`, is shared. Run `node sources/tokocece/render-catalog.mjs` from the project root to rebuild the preview pages. Rebuild the Tokocece bundles when changing styles or JavaScript.

## Why the design changed

- The overview shows a decision and its cost basis for each service. Inspection lists the Malang Kota fee. Titip Cari distinguishes a budget from a payment. The PC builder labels prices as estimates. This follows [Baymard’s payment UX guidance](https://baymard.com/blog/payment-ux).
- Each form keeps optional questions separate. The PC presets show prices before selection and exclude paid extras by default. This applies [Baymard’s guidance on reducing visible form fields](https://baymard.com/research-articles/checkout-flow-average-form-fields).
- A shared review lets shoppers check and change the order before confirming. This follows the [GOV.UK check answers pattern](https://design-system.service.gov.uk/patterns/check-answers/).
- Service-specific FAQs describe the checks and limits from [Titip Cari](https://tokocece.com/katalog/request), [Inspeksi](https://tokocece.com/cek-cod), and [Rakit PC](https://tokocece.com/rakit-pc). Availability outside Malang Kota needs confirmation.

## Implementation boundaries

The service catalog lives in `services/data.mjs`. Shared sections live in `services/sections.mjs`, with example configurations in `services/parts.mjs`. The renderer composes independent HTML pages. JavaScript separates selection logic, order review, and tab-local order history. For Rust SSR, provide verified pricing and service coverage from server data. Replace the local store with authenticated account orders and recalculate all totals on the server.

## Usability tests to run with shoppers

1. Ask a shopper who has found a used laptop to select a service, identify the fee for a video call, and explain when they would pay the seller.
2. Ask a student to request a device without a model number. Check whether they mistake the maximum budget for a payment.
3. Ask someone to start from a PC preset, change one component, and find the revised price. Check whether they understand that compatibility still needs verification.
4. Ask each person to correct an order before confirming and retrieve its reference afterward. Record wrong service choices, missed fees, and assistance needed.

The browser checks verify the prototype. These research-informed choices still need testing with shoppers.
