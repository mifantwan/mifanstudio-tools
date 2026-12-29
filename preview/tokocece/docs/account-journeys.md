# Toko Cece account and registration review

The registration goal is to help visitors keep choices and find purchases again. No conversion increase has been measured. This is an HTML wireframe with sample data.

## Where visitors see the invitation

| Area | What guests can do | When registration is offered | After verification |
| --- | --- | --- | --- |
| Home, catalog, product cards, recommendations and publication product links | Browse, save and compare freely | The header offers Masuk. On a product page, saving that product reveals a small inline invitation. | The account menu shows the same local choices and counts. |
| Favorit | Keep a list in this browser, open products and remove items | The list contains at least one saved product. | Return to Favorit with the same selection. |
| Bandingkan | Compare up to three products and filter differences | There is a product in the comparison. | Return to Bandingkan with the selected products. |
| Cart, services and checkout | Order without signing up or subscribing to messages | No registration interruption during checkout. | The account remains optional. |
| Confirmation and guest tracking | Read the receipt or look up an order with its number and contact | After order confirmation or a successful lookup. | Return to Pesanan dan layanan with the latest receipt reference. |
| Account and roles | Use one sign-in for customers, Mitra and Partner | Registration prompts are hidden in the member view. | Shared access to shopping and support, with separate work profiles. |
| Company, legal, support and system pages | Read information or get help | No additional signup banner. | Return through the header where available. |

## How to review

1. From the store, save a laptop. Open Favorit, choose Buat akun and enter a sample email and any six digits. The contextual flow skips optional profile setup. Verify the same laptop appears and removing it updates both counts.
2. Sign out. Select two products for comparison. Sign in from Bandingkan and check that the same two products appear.
3. Open Pesanan dan layanan. Search by name or order number and filter by product, service or unpaid balance. A mixed order appears under both products and services. Each row opens one detail page with tabs for payment and tracking. TC-1042 is being delivered, TC-1041 is a prepaid inspection, TC-1039 is awaiting payment verification, and TC-1035 has been delivered. Service timelines show work milestones instead of courier fields.
4. Check the upfront service price in the form, cart and checkout. Titip Cari uses a sample Rp 100.000 fee. The device budget is excluded. Inspection in Kota Malang costs Rp 100.000 plus Rp 20.000 for optional video. Assembly is Rp 200.000 in addition to parts. Work begins only after payment verification.
5. Use a local HTTP server and one browser tab to test multiple purchases. Beli sekarang checks out only the selected product. The cart keeps unrelated items. A pending or failed payment has its own order number, which stays the same on retry and tracking. The separate files also open from disk. Browser rules for file URLs can isolate checkout session storage.

## Mobile account menu

For signed-in customers, the mobile header icon and the floating account icon above the theme switch open the same left drawer. The floating icon appears only on mobile dashboard pages. The active menu item uses a tinted background and text color on both desktop and mobile. On dashboard pages the same menu moves between this drawer and the desktop sidebar, while the sign-out action (`logout.svg`) stays anchored in the drawer's fixed bottom bar (`tc-account-drawer-foot`) separate from scrollable navigation links. Orders, favorites, comparison, profile and security use the same destinations in either layout. Mitra and Partner also have a work profile.

For signed-out visitors, the mobile account icon goes directly to Masuk. New visitors can choose Daftar on that page. Guest checkout, tracking by contact and saved product lists remain available from the storefront. Test closing with Escape, the backdrop or the close button, and resize across the header breakpoint while the drawer is open.

## Research and decisions

- [Baymard on saving products](https://baymard.com/research-articles/current-state-ecommerce-product-page-ux) supports letting guests save before asking them to sign in. A persistent benefit is more useful here than a registration modal.
- [Baymard on comparison](https://baymard.com/research-articles/provide-comparison-features) informed the side-by-side specification view for electronics. The list stays accessible from the storefront and from the account.
- [Baymard on delayed account creation](https://baymard.com/research-articles/delayed-account-creation) informed the optional invitation after checkout. An order number and guest lookup remain available.
- [Shopify customer accounts](https://help.shopify.com/en/manual/customers/customer-accounts/) informed the shared sign-in, purchase history, saved addresses and self-service actions. Wishlist, comparison, work roles and service milestones are Toko Cece adaptations.
- [Shopify order statuses](https://help.shopify.com/en/manual/fulfillment/managing-orders/order-status) and [tracking](https://help.shopify.com/en/manual/fulfillment/setup/order-status-page/order-tracking) informed separate payment and fulfillment information. The three HTML views per order are a wireframe decision.

## Rust CMS handoff

- Treat the role, receipt key and six-digit input as preview state only. Verify identity, ownership of guest orders, permissions and payment provider events on the server. For service orders, require verified payment before dispatch, sourcing or assembly. Handle status per fulfillment for mixed orders.
- Keep only the selected destination across authentication. Merge guest product IDs with the verified account after consent and resolve duplicates. Browser-local storage does not provide account isolation or cross-device access.
- Test whether contextual invitations increase completed registrations per eligible guest. Compare with the existing sign-in link. Track completion by entry point, return to the intended destination and subsequent use of the saved list. Monitor guest checkout completion and abandonment as safeguards. No analytics or tracking scripts were added.
