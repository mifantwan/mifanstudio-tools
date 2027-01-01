# Toko Cece buyer reviews

## Recommendation

Make the completed order the starting point. A buyer can review the purchase, rate the Agen or Mitra who performed the service, or do both in either order. Show the provider’s name and order reference before collecting a rating. Keep each response editable without changing the other.

The preview uses Indonesian labels. A buyer who knows which transaction they want can open **Pesanan dan layanan → Ulasan**. The **Ulasan** filter includes both new and editable reviews. An operator buying for personal use has the same path in **Belanja pribadi**. A guest can use **Lacak pesanan** with the order number and matching contact. The public reviews page links to both paths.

## What the audit found

A static scan covered 426 HTML files in the preview tree, including documentation and repeated shells. The counts below overlap. Browser tests exercised the purchase paths separately. These findings come from interface inspection and scripted interactions. No buyer interviews, session recordings or conversion data were available.

| Surface | Observed behavior before the change | Decision |
| --- | --- | --- |
| Five order lists, including two full history views | Rows led to details. Search and filters helped find orders, but no action let a buyer leave feedback. | Put the action below each eligible row, outside its link. Keep order details and support available. |
| 30 detail, payment and tracking screens | Buyers could return to different tabs of the same transaction. Some sample status labels stayed static after staff completed work. | Use the same eligibility rule and saved review across tabs. Show the fulfilled state when the order workflow confirms it. |
| Guest tracking | The lookup already matched an order number and contact. Requiring registration would add a separate task. | Offer the editor after a match. Clear access to the result when the lookup changes. |
| 29 pages showing example review cards | The cards help visitors evaluate the shop. They do not establish a purchase or identify who served the buyer. | Route writers through their own transactions. Keep public example scores separate from session feedback. |
| 135 dashboard pages, including 71 operational order detail pages | Staff can manage work and may also shop personally. | Keep review actions in personal shopping. Operational access alone gives no review entry point. |

## Why this path

**Timing and control.** A payment receipt confirms payment. A delivered product or finished inspection gives the buyer something concrete to evaluate. Two field experiments reported lower posting likelihood for immediate reminders and higher likelihood for delayed ones. The timing depended on context. See the [researchers’ summary at Baylor](https://kellercenter.hankamer.baylor.edu/news/story/2024/wait-just-minute-when-ask-online-reviews). The preview makes the action available without opening a modal automatically. It sends no messages.

**Attribution.** A delayed shipment and a careful inspection can happen on the same order. A combined score would be ambiguous. A service review belongs to the assigned operator code, with the recorded reassignment taking precedence. An unknown provider leaves the order review available. A regional Partner account is a separate administrative role. The preview has no evidence tying that role to individual service delivery, so it receives no inferred rating.

**Effort and fairness.** A star choice is enough to save. Text and up to five photos are optional. No rating is preselected. A one-star review has the same path as a five-star review. This avoids steering unhappy buyers away from the form. Research on [review solicitation and representativeness](https://pubsonline.informs.org/doi/10.1287/mnsc.2020.3758) supports looking beyond the most motivated reviewers. Keep support accessible regardless of score.

**Accessibility and recovery.** The star controls use native radios, visible focus and a text description of the chosen score. See the [W3C rating interaction example](https://www.w3.org/WAI/ARIA/apg/patterns/radio/examples/radio-rating/). Saving returns focus to the initiating button. Closing without saving leaves the prior review intact. Photo previews can be removed individually. An unreadable file or storage error produces a message.

## Preview checks

- Opened all 30 buyer and personal order screens in Chromium at 390 px. The delivered fixture TC-1035 offered a review. The default unpaid, in-progress and demo fixtures did not.
- Tested the public reviews shortcut, filtering, a keyboard-selected one-star review, editing from another order screen, and independent provider feedback after a simulated reassignment.
- Tested guest lookup with an incorrect contact followed by a correct match, then a store inspection at 320 px in dark mode. Checked personal history at 1366 px.
- Selected six files, checked the five-photo cap, replaced a thumbnail, saved and reopened five photos. Also tried an invalid image. Test photos were existing workspace illustrations.

## Before live deployment

The static preview saves compressed JPEG copies and review data in browser session storage. It has no shared review database, public upload, moderation queue or delivery integration. Browser quotas can prevent saving many image-heavy reviews. Treat a failed save as recoverable and preserve the form. A production service should verify purchase ownership, use a one-time guest verification link or code, confirm fulfillment and the final provider assignment, and store one editable record per order and review subject. Repeat these checks on submission. For multi-provider orders, record each actual assignment rather than inferring it from geography. Keep order IDs and contact details private.

For public images, enforce the five-file limit on the server, validate decoded media, remove metadata, provide deletion and reporting, and explain publication visibility before submission. Keep low scores eligible for publication under the same moderation rules. Explain how incomplete services or cancellations can be reported through support.

## How to validate with buyers

1. Give a guest and a returning buyer a completed order without naming the feature. Observe where they first look, whether they can identify the provider, and whether they can rate the service without rating the product.
2. Ask them to give different scores for delivery and service, remove a mistaken photo and edit their feedback later. Watch for confusion about which score changes and whether the photos are public.
3. After consent and a working backend, compare the passive entry point with one delayed reminder per unreviewed order. Test 24 hours after an inspection report and 72 hours after delivery as hypotheses. Randomize by buyer, suppress completed reviews and opt-outs, and do not send a second request for the provider.
4. Measure distinct reviewed orders divided by eligible orders within seven days. Track provider coverage separately using completed assignments as the denominator. Separate guests and members, phone and desktop, and orders with and without photos. Monitor failed uploads, abandoned forms, duplicate reviews, complaints and opt-outs. An increase in average stars alone is not evidence of a better experience.
