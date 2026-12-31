# Toko Cece · Buyer and service order review

## What changed

The mobile dashboard has one floating account control above the theme switch. It opens the same drawer as the account icon in the header. Signed-out visitors go directly to the sign-in page. The desktop sidebar keeps its highlighted selection without a left stripe.

Customers can now cancel an entire unpaid purchase, service, or mixed order. They review the order number when available, item name and total before confirming. The other action returns to payment. Choosing to leave checkout creates no record. Explicitly cancelling at the payment-method step saves a cancelled record even before a payment attempt has generated a number.

## Walkthrough

Use one tab on a local HTTP server. The preview stores the order log in session storage. A new tab, a different device or opening separate files directly can show a different history.

1. Open **Pesanan dan layanan** and select **TC-1039 · Titip Cari**. This sample is awaiting payment. Choose **Batalkan pesanan**, then **Kembali ke pembayaran** to check the reversible step.
2. Choose **Batalkan pesanan** again and confirm **Ya, batalkan pesanan**. Check the original amount and zero balance. Select the account detail or progress tab. The original ID and item remain. The timeline ends at cancellation.
3. Return to the list. The **Dibatalkan** filter appears when a cancellation exists. Search for the same number under **Semua**. It should appear once and stay out of **Belum lunas**.
4. For a new purchase, select **Beli sekarang** or check out a cart. Cancel on the payment method screen to test an order before its first payment attempt. A cart that has not been submitted for payment remains available for editing.
5. For a guest order, use the checkout contact and order number on **Lacak pesanan**. Check the same order again after cancellation. The guest can see the final state without signing up.
6. Check a paid order. Use the order-specific help link for changes. A shipping issue, refund or service rescheduling request requires a separate decision. An old payment link must not reopen a cancelled order.

## Flow review

| Area | Covered in the HTML preview | Remaining design work |
| --- | --- | --- |
| Product and service checkout | Direct purchase, editable cart, contact and address, pickup or delivery, upfront service fees | Show stock or fee changes before confirmation. Specify handling for a service location that becomes unavailable. |
| Payment and cancellation | Failed attempts, retry with the same ID, confirmation, original amount, zero outstanding balance, time in WIB and history | Design expired payments, delayed settlement, duplicate payment and the case where payment arrives during cancellation. |
| Order monitoring | Member search and filtering, guest lookup, payment and shipment or service stages | Add separate package tracking for split shipments and status for each service in a mixed order. |
| Product aftercare | Order-linked help, returns and warranty entry points | Add a request number, review decision, return shipment and refund timeline. |
| Titip Cari | Budget separate from fee and search progress | Present sourced options with accept, decline or request another option. |
| Inspeksi | Appointment information, video add-on, inspection progress and help | Allow a slot change with acceptance by the technician. Show the final report and supporting evidence. |
| Rakit PC | Components and assembly fee on separate lines | Show part substitution approval, cost adjustment and build test results. |
| Subscriptions | Plan information and a support route | Add next shipment, pause, resume and an explicit end date. Cancelling an order and stopping future renewals are different decisions. |

## Rust CMS handoff

Keep an immutable snapshot of names, quantities, selected options, schedules, discounts, fees and original total. Append a dated order event for each state change. Record the actor, reason if supplied and payment reference. Retain the cancelled record. Never use deletion to represent cancellation.

Verify ownership, contact and payment-provider state on the server before accepting a cancellation. Treat pending verification carefully if the buyer may already have been charged. Make confirmation idempotent, stop fulfillment, release reservations and reconcile any gift balance or late payment. Route settled payments through the refund process. A browser URL or locally stored role is insufficient proof of authorization.

This prototype does not send notifications, charge or refund money, update carrier or technician systems, or submit real support tickets. Its order history lasts for the browser session. Production will need durable storage and provider callbacks.
