# From laptop inspection to customer decision

This design review combines the Toko Cece inspection promise, the order workflow and published research. No agents or customers were interviewed. The behaviors below are hypotheses to test during real inspections.

## What happens at the meeting

A seller may be waiting for payment while the agent runs a test and the buyer asks questions. An interruption during data entry can make it hard to remember which result belongs to which device. [An interruption experiment](https://pubmed.ncbi.nlm.nih.gov/25537689/) found that timing affected error rates in a data-entry task. The editor therefore keeps one draft per order in the current tab, labels the recipient and order, and asks for the laptop model. The agent can return to a partially completed report after reloading.

A buyer may interpret a missing result as a pass. Each of the six advertised checks starts blank. An agent can explicitly record that a test was skipped and explain why. Separate observations from advice. A checklist helps organize tasks, but accuracy still depends on the test and the person interpreting it. A [systematic review of clinical diagnostic checklists](https://pubmed.ncbi.nlm.nih.gov/35487728/) found mixed results. That evidence comes from another field and cannot establish an improvement in laptop diagnosis.

## Write for the decision before payment

Lead with the most consequential observation. Explain its effect in ordinary language, give one next action, and include the detailed checks for follow-up. This follows the [CDC guidance on one main message and a call to action](https://www.cdc.gov/ccindex/tool/page-1.html).

> Laptop mati saat adaptor dilepas. Saat ini laptop perlu tersambung ke listrik. Penyebabnya belum diketahui.
>
> Minta penjual menunjukkan hasil pemeriksaan baterai dan perkiraan biaya perbaikan sebelum membayar.

This example describes a symptom without diagnosing a failed battery. For an incomplete test, a useful note would be “Wi-Fi belum diuji karena tidak ada jaringan di lokasi. Coba sambungkan ke hotspot sebelum membeli.” Avoid blanket assurances such as “aman 100%”. Keep seller contact information, passwords and internal comments out of customer fields.

## Prevent two common sending errors

1. Wrong conversation. Review the exact text, compare the recipient and order number with the existing conversation, and edit before sending. The [GOV.UK review pattern](https://design-system.service.gov.uk/patterns/check-answers/) supports a final review with a way back. The sample orders contain names without verified contact destinations. Email opens with an empty recipient.
2. False completion. Opening a share sheet, copying, and creating an email draft can all end without sending. [Web Share completion varies across platforms](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share). Confirm only after checking the outgoing message. The saved time and role describe an operator statement. Delivery and reading remain unknown.

## Test with people

Give agents two similar devices and interrupt halfway through the first inspection. Have them resume, document one untested component, cancel sharing and try again using a test inbox. Observe wrong-order edits, missing explanations, accidental disclosures, time to resume and false confirmations. Ask buyers independently to name the main concern, what was untested and their next step. Compare with free-text reports using equivalent cases in alternating order. Investigate each misunderstanding before making claims about effectiveness.

## Production boundary

All four work roles share this static preview. Before deployment, resolve permissions and assignments on the server, persist versioned reports per order, verify the intended recipient and keep the operator identity with each revision. Distinguish operator confirmation from provider delivery events. A correction should preserve the original and clearly identify the replacement.
