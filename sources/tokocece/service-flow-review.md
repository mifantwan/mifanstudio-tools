# Toko Cece inspection walkthrough

This private prototype uses fictional people, branches and transactions. Use sample data and one browser tab. The behavioral risks below are hypotheses from a design review. No customers were interviewed or observed.

## Try the flow

1. Open docs/pages/services/inspeksi.html as a buyer. Search for Kota Malang under Wilayah. Agree on a location and time with the seller before requesting Agen. For Mitra, pick a branch. Choose Saya sendiri to bring the device yourself or Penjual mengantar to invite the seller with their permission.
2. Pick a future time in WIB, enter sample contacts, review the appointment and simulate payment. Check tracking in Pesanan.
3. In the same tab, use docs/pages/accounts/roles.html to preview Agen or Mitra. The Agen account is fixed to AG-104. Only that agent's laptop COD assignments appear. Other agents' bookings remain visible to the administrator. Mitra can use Pratinjau petugas to preview another store.
4. Open Pesanan kerja and Tugas baru. Accept the assignment. For COD, preview the seller invitation and return using Back. Confirm the agreed schedule and compare the visit code at the meeting. For seller drop-off, Siapkan WhatsApp penjual is available immediately after acceptance. Opening the draft does not confirm delivery. Use Tandai sudah dikirim (simulasi) to record a simulated send, or open the seller page directly and try Minta dihubungi Mitra. Review Balasan penjual in Pesanan kerja. Reopen the invitation and select Saya akan datang before confirming the store schedule. The buyer can follow the reply in tracking. Buyer drop-off skips seller contact.
5. Begin inspection. Complete each section, review the report and inspect the email or WhatsApp draft. Avoid sending real messages. Simulate delivery by confirming the receipt of the send action. Return to the buyer's tracking page and read the report. The COD invitation should now be unavailable.

## Decisions and risks

| Moment | Likely mistake under pressure | Design response |
| --- | --- | --- |
| Booking | A customer interprets COD as a general home visit | Show the meeting place and device scope together before requesting details. Agen accepts laptops only. Mitra supports laptops, RAM, drives, graphics cards, processors, motherboards, monitors and accessories. Changing an incompatible category to COD clears its device details. |
| Location | A similar city or district name leads to a wasted trip | Use searchable regional choices, show available branches and addresses, and block unsupported combinations. Test whether people distinguish Kota Malang and Kabupaten Malang. |
| Checkout | A buyer assumes the fee includes the device or delivery | Review the appointment and service cost before payment. Shipping supervision or drop-off is a separate agreement with the operator. Toko Cece takes no share and provides no coverage. |
| Busy queue | An operator overlooks an unaccepted assignment or acts on the wrong record | Prioritize new assignments, filter by task, retain order identity across report pages and scope selection to the current page. Keep personal spending separate from earnings. |
| Seller contact | A seller treats a forwarded link as conclusive proof | Show only appointment details, expected operator and a code. Ask the operator to show the code first. Stop on mismatch and use an independently known support channel. Never request money, PINs or OTPs. Anyone holding a shared link could read its code. |
| Reporting | An unchecked item is interpreted as a pass | Use separate laptop, component and accessory checks. Retain drafts and distinguish untested items. Require an explicit delivery confirmation after reviewing the message. |

The review step follows [GOV.UK check answers](https://design-system.service.gov.uk/patterns/check-answers/). Visible task states, error prevention and recognition over recall follow [Nielsen Norman Group usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/). In a moderated test, measure wrong-provider selections, time to locate the next task, recovery after switching devices, and whether sellers stop on a mismatched code.

## Prototype limits

Regional dispatch considers eligible Agen, pending and paid bookings, identical slot conflicts, job count, booked fees and recency. This approximates workload distribution. It cannot guarantee equal take-home pay, travel time or availability across overlapping intervals. A buyer-selected store stays fixed. The sample roster and prices need operational validation.

Browser storage, role switching, simulated payments and manual delivery confirmations provide no production trust boundary. The seller preview uses a random fragment in the same session, with replacement and expiry four hours after the appointment. It does not authenticate a person or work as a cross-device invitation.

For a live service, [verify payment independently with the provider](https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Payment_Gateway_Integration_Cheat_Sheet.html) and process each confirmation once. [Check access on every request](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html), including report downloads and seller invitations. Bind the buyer, assigned operator, fee and schedule to [server-controlled transaction steps](https://cheatsheetseries.owasp.org/cheatsheets/Transaction_Authorization_Cheat_Sheet.html). Use a short-lived, revocable invitation exchanged for a limited session, following [OWASP guidance on link tokens](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html). Keep contact details out of shared URLs and logs.

Run node --test services/dispatch.test.mjs from sources/tokocece to recheck routing, paid-only dispatch and availability.
