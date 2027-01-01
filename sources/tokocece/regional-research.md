# Partner Wilayah · Scalable Cluster Architecture, Cultural UX & Functional Flows

## 1. Cultural & Behavioral Insights (Indonesian E-Commerce Operations)

* The [BPS survey reported by Katadata](https://databoks.katadata.co.id/teknologi-telekomunikasi/statistik/692fe011736e4/aplikasi-pesan-instan-saluran-utama-usaha-e-commerce-di-indonesia) found 94.76% of Indonesian e-commerce businesses sold through instant messaging in 2024. This measures sales channels. Operator preferences and interruption patterns remain hypotheses to test in interviews. Offer email and WhatsApp separately and follow [WhatsApp consent rules](https://business.whatsapp.com/policy/preview?lang=id_ID). Keep decisions in the dashboard and sensitive details out of messages.
* **Administrative Disambiguation (`Kota` vs. `Kabupaten`) & Local Conventions**: In Indonesian regional logistics, operators frequently confuse identically named municipalities and regencies (e.g., `Kota Malang` vs. `Kabupaten Malang`, `Kota Blitar` vs. `Kabupaten Blitar`). All regional selectors, directory badges, and order headers preserve the explicit `Kota` / `Kabupaten` prefix, format currency in tabular `Rp` (`id-ID`), and stamp every operational event in `WIB` (`Asia/Jakarta`).
* **Hub-and-Spoke Financial Trust & Reconciliation Friction**: Indonesian UMKM and regional hub operators face two recurring pain points with QRIS, Virtual Accounts, and manual bank transfers: (1) the *intent-vs-execution gap* where buyers transfer via m-Banking and upload receipts needing manual verification, and (2) distrust caused by opaque fee and commission deductions. To prevent disputes and double-payouts:
  * Display a transparent revenue breakdown up front (**70%** `Agen`/`Mitra` operator · **12%** `Partner Wilayah` · **18%** Platform on inspection/sourcing services; **50%** `Mitra` · **15%** `Partner Wilayah` · **35%** Platform on consignment gross margin) alongside CSV ledger export for local spreadsheet workflows.
  * Enforce **anti-self-dealing** (four-eyes principle): when a Regional Partner also operates as a single `Mitra` store, they can never verify payment proofs or settle bank mutations for their own buyer orders or their own store's jobs.
* **Form Validation & Interruption Recovery**: Regional coordinators frequently multitask on mid-tier mobile devices between WhatsApp chats and field calls. Following [Baymard Institute inline validation research](https://baymard.com/research-articles/inline-form-validation) and [Nielsen Norman Group heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/), forms never trigger premature errors when toggling options (such as revealing single-partner `Mitra` store fields), preview the exact portfolio capacity consequence *before* registering or replacing a region, prioritize unresolved action queues (`Perlu tindakan`) above historical logs, and preserve mobile thumb reach via the shared bottom dock.

## 2. Scalable Platform Architecture (Deployment Stamps & Isolation)

* **Regional Support Cluster ([Azure Deployment Stamp Pattern](https://learn.microsoft.com/azure/architecture/patterns/deployment-stamp))**: Each Regional Partner operates as an autonomous regional stamp (`PW-01`, `TC-PARTNER-…`) with an isolated logical database target (`pg-regional-<cluster>`) and monotonic routing version. Service orders (`Inspeksi`, `Titip Cari`, `Rakit PC`) and their financial verifications/reconciliations route directly to the Regional Partner's directory, role, and cluster store—offloading operational and database load from the central Administrator.
* **Tier-Bounded Regional Capacity (2 to 5 Regions)**: Regions are classified upstream into four tiers based on estimated traffic and local economic indicators:
  * `Low` — max **5** regions
  * `Medium` — max **4** regions
  * `High` — max **3** regions
  * `Exclusive` — max **2** regions
  In a mixed portfolio, the **strictest tier limit prevails** (`capacity = min(5, ...limits)`), bounding every Regional Partner to **2–5 regions**. Region claims lock capacity and uniqueness atomically; releasing or replacing a region requires draining active/unsettled orders, pending regional transfers, and active team assignments first.
* **Deterministic Routing & Quarantine**: Service areas are resolved before checkout (`request.js`) and re-validated before payment (`validate-payment.js`). Multi-region mixed service baskets or unassigned regions are rejected/quarantined before payment and **never fail over to the main Administrator**. Accepted orders pin their `regionalRoute` (`{ area, cluster, db, version }`) immutably on the order record.
* **Transactional Outbox ([AWS Outbox Pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html))**: Operational mutations append notification jobs into the cluster's outbox within the same state commit, deduplicated by `(cluster, dedupeKey, channel)`. Delivery results (`250`/`451`/`550` for SMTP; `delivered`/`timeout`/`rejected` for WhatsApp) support bounded retries (`attempt < 4`) for transient failures while re-verifying active channel status and recipient opt-in before each retry.
* **Deny-by-Default Authorization & Non-Escalation ([OWASP Authorization Guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html))**:
  * **Dual-Mode Scope**: By default, a Regional Partner is strictly limited to coordinating operations, team members (`Agen` & `Mitra`), service orders, notifications, and finances within their assigned regions. Optionally, they may activate **Single-Partner (`Mitra`) mode** in one of their active regions to perform store inspections and `Titip Beli` directly; disabling it requires completing and settling all personal store tasks first.
  * **Hard Privilege Ceiling**: `Partner Wilayah` is a terminal regional cluster role and **cannot be upgraded or promoted to `Administrator`** through signup, role upgrade, profile settings, or lifecycle transitions.

## 3. Core Functional Flows to Verify

1. Open Ringkasan → Persetujuan. Check region, author and action before deciding. A coordinator can propose an initial assignment. Only the assigned operator may submit their work. The partner cannot edit the worker, pause them, archive them or take over their assignment.
2. **Tier-Constrained Region Portfolio**: Open `Wilayah`, preview how selecting a `High` (`Kabupaten Malang`, cap 3) or `Exclusive` (`Kota Surabaya`, cap 2) region reduces remaining portfolio slots before submitting, and verify drain guards when releasing an occupied region.
3. **Payment Proof & Bank Reconciliation**: Verify a customer payment proof (`DOKU` simulation), configure a masked cluster payout destination (`•••• 5678`), reconcile bank statement amounts/MDR fees (`TC-1902`), export the regional CSV ledger, and verify self-dealing blocks on own orders.
4. **Multi-Channel Notification & Outbox Lifecycle**: Link a `Meta Cloud API` or device-paired WhatsApp client and an `SMTP` email server, complete test delivery verification, opt in per topic, change the coordinator phone number in `Profil` to confirm automatic WhatsApp opt-in revocation, and process/retry outbox jobs.
5. **Single-Partner (`Mitra`) Toggle, 2FA & Account Closure**: Toggle `Layanan Mitra saya` in `Profil` with store name and address, verify store workspace access, configure `2FA TOTP` in `Keamanan & 2FA`, and verify `Penutupan akun` blocks until all regions, connections, outbox jobs, and orders are settled.

## 4. Approval boundaries and prototype limits

The Partner dashboard uses the existing navigation rail and mobile drawer. The wireframe advances one sample view per click, from AD through AG, MT, PW and PB, then back to AD. PW opens personal shopping inside the connected Partner dashboard. On a connection screen, PB opens a separate sample buyer without activating Partner services. Each work role uses a separate demo account. Both coordination and direct service mode retain buyer access. Personal shopping has its own records.

The browser preview stages dashboard changes in session storage. Sign in with separate demo accounts in the same tab to test decisions. Use agen@contoh.com or mitra@contoh.com for staff, partner@contoh.com for regional review and admin@contoh.com for partner review. Check the in-app inbox on Ringkasan. The applicant sees the decision and rejection reason. A regional transfer has its own pending queue. A partner decision on a transfer goes to the administrator. Drafts, navigation and private purchases remain outside operational approval.

The browser is untrusted. The preview uses sample data only and does not provide authentication, database isolation, real payments or external delivery. Production should follow [NIST SP 800-207](https://csrc.nist.gov/pubs/sp/800/207/final) and [OWASP transaction authorization](https://cheatsheetseries.owasp.org/cheatsheets/Transaction_Authorization_Cheat_Sheet.html). Resolve role, stable user ID, resource owner, tenant and route on the server for every command. Require independent identities, short-lived approval bound to an immutable proposal, fresh authorization before commit, version checks and a unique decision ID. Apply only a typed, allowlisted change in the same database transaction as the audit record and notification outbox. Never replay client storage. Keep secrets in a vault and send reviewers only redacted field changes. Route conflicts of interest to an independent reviewer. Monitor rejection rates and time waiting by operator, and offer an appeal route for repeated or delayed decisions.

## 5. Dashboard usability review

The review covered 50 Partner pages and tab states, including coordination, personal shopping, receipts and settings. It combines a comparison with the other Tokocece roles and published research. These are design hypotheses. No field interviews were conducted.

- Keep the same primary navigation and floating role switch throughout. Show a secondary menu only for sections with subpages. Follow the [WAI disclosure navigation example](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/) for keyboard access and focus return.
- Group related actions, counts and personal purchases into the shared overview cards. Keep repeated orders in readable rows with item names and status together. This applies the account and order retrieval findings from [Baymard’s self-service research](https://baymard.com/research-articles/accounts-and-self-service-ux-research-2026).
- Use the same rounded-square empty image for products and businesses. Use a service icon for services. Adjacent text identifies each item, so [decorative images](https://www.w3.org/WAI/tutorials/images/decorative/) should stay silent to assistive technology.
- Check wrapping at 320 CSS pixels, keyboard focus near the floating switch and touch targets against [WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/). Validate with Indonesian operators on shared devices, especially whether they can distinguish personal orders from regional work, find the reviewing authority and understand a rejection without contacting support.

## 6. Installation keys and main-server approval

Open `accounts/client-connect.html` from the static preview over localhost. Select **Isi kunci contoh** and **Ajukan koneksi**. Keep the tab open. In a second tab on the same origin, use the normal demo login with `admin@contoh.com` and code `123456`. Review the hostname, Partner ID and applicant on Ringkasan. Approve or reject the request. Return to the first tab to open the dashboard. Test **Cabut koneksi** from the Administrator tab while an order is open.

The preview models a single installation, PW-01. The two tabs share an installation record and availability through local storage. Approval decisions are tied to the current request ID. Operational records remain session samples. The preview simulates service readiness and does not replicate live business records. Requests and approvals expire after 24 hours in the demo. Never enter real keys in the preview.

### Server integration

Render verified installation data on the server. Set `data-connection-mode="server"` on the dashboard body and connection panel, supply the panel's `data-cluster` and the CSRF token meta tag, and omit sample controls and sample credentials. Resolve the exact registered hostname and cluster at the backend. Wildcard DNS only provides routing. Keep user authentication separate from machine registration. Check the current user, role and tenant for every operation and protect the rendered pages themselves. See [OWASP REST security guidance](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html).

All routes below accept same-origin HTTPS POST with JSON, an authenticated session and CSRF validation. Responses use no-store. Only the client backend connects to the configured main server. Keep the durable machine credential in backend secret storage. Redact the pairing key in logs and never include it in a URL, an approval message or a browser storage record. See [OWASP secrets management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).

- `/auth/main/register` accepts keyId and a single-use pairingKey. Validate the pre-provisioned installation and return pending. Reject replays and rate-limit attempts.
- `/auth/main/review` returns the next installation record with id, cluster, client, actor and status for an authenticated Administrator. `/auth/main/decision` accepts id and decision. Enforce independent review and an atomic transition to approved, denied or revoked. Audit and notify both parties.
- `/auth/main/sync` checks approval, synchronizes all required services and returns the snapshot shown below. The optional availability field sets the authenticated Partner's own Mitra availability in their current authorized region. Confirm the committed value in the response. The backend must handle versioned data exchange, deduplication and retries for each service. Only report true after the corresponding synchronization succeeds.
- `/auth/main/disconnect` invalidates the installation credential and returns revoked. Reject operations on revoked clients immediately. The dashboard rechecks on entry, foregrounding and every 30 seconds. The browser's cached status lasts at most 60 seconds. A failed or partial sync closes access. The main server must also stop dispatching new work when connectivity lapses.

Example sync response with expiry in Unix milliseconds

```json
{
  "id": "installation-request-id",
  "client": "malang.tokocece.example",
  "cluster": "PW-01",
  "authenticated": true,
  "role": "partner",
  "status": "approved",
  "expires": 1800000000000,
  "availability": "paused",
  "services": {
    "regions": true, "team": true, "orders": true, "payments": true,
    "notifications": true, "profile": true, "buyer": true, "mitra": true
  }
}
```

## 7. Partner-operated Mitra service

In Profil → Layanan Mitra saya, the Partner can activate or disable their store directly. One active region is selected per store. The floating availability button controls new bookings and personal assignments immediately. Pausing preserves existing work. A move or deactivation waits for outstanding work and independent reconciliation. Personal service work, including inspection reports, is exempt from Administrator approval. Contact changes, team assignments, regional access changes and financial actions retain their review requirements.

On the server, authorize the store owner and active assignment on every command. Recheck availability and region atomically when reserving a job. Keep existing commitments visible during a pause. Record changes in the audit log and enqueue notifications without creating an approval requirement. Never trust a browser-supplied exemption.
