# PROPOSAL — a status tracker for the family, from filing to completed (NOT a decision, NOT a ruling)

> **Status: DRAFT 2026-12-16 — a PROPOSAL.** ⛔ Not ruled, ⛔ not built, ⛔ not scheduled. Written in the Story 14.1 review session
> after BigDev asked *"if a family has to know the status of a claim, they have only way to make a call, is that right?"* and then
> *"shouldn't we inform the family in the app regarding their claim status?"*. The stage map was drafted by the session; BigDev
> **merged "With the trustees" into "Being checked"** (so five stages, not six) and **reworded stage 3's first sentence**
> (*"हमने आपके परिवार का अनुरोध स्वीकार कर लिया है"* / *"We have approved your family's request."*); the rest was read and accepted as drafted. **Later the same day BigDev asked
> for a separate status for a document the family must send** (*"it will encourage the family to enquire and submit the document, so the claim is processed faster"*) — added below as
> **Document needed**, ⚠ driven by the death-certificate status and ⛔ by the claim state `documents_pending` (which means the OPPOSITE: see "Why `documents_pending` is not it").
> What the Trust shows a family about their own request, and the word it uses toward them, is the **Trustee Panel's** — the question
> is put in `trustee-panel-routing-note-2026-12-16-14-1-family-told-followup-and-status-tracker.md` (WRITTEN, ⛔ sent).
> ⚠ **It is ⛔ part of Story 14.1** (which builds the disaster window and tells a family nothing — `-594`); it needs its own story and a ROW
> ([[feedback_governance_commits_precede_implementation]]) once the Panel rules.

## Why

**Today, once a family's request is approved, the app shows no line about it** (traced 2026-12-15 and again 2026-12-16): the claim screen
(`apps/mobile/app/(claim)/shepherd.tsx`) holds the point-of-contact card (Call / WhatsApp), a notice when a death certificate must be
replaced, and the appeal card (only after a refusal). Nothing is sent when a claim is approved or its collection opens. The only way to learn
where things stand is to ask a person. In a disaster month many families ask at once; but the gap is there every month.

## The map — five stages and two side outcomes

| # | Stage the family sees | Claim states it covers (`CLAIM_LIFECYCLE_STATES`, 16) |
|---|---|---|
| 1 | **Received** | `intake_pending`, `intake_converged`, `documents_pending` |
| 2 | **Being checked** | `verification_in_progress`, `verifier_review`, `verifier_approved`, `state_trustee_freeze` (the trustees' vote is INSIDE this stage — BigDev, 2026-12-16) |
| 3 | **Approved — the collection is next** | `state_trustee_approved` |
| 4 | **Collection open** | `approved` |
| 5 | **Completed** | `settled` |
| side | **Not approved** | `denied`, `appeal_stage_1`, `appeal_stage_2`, `appeal_stage_3` — the existing appeal card and stage line (Story 6.40) stay exactly as they are |
| side | **Closed** | `closed` — a neutral line and the helpline; ⛔ a reason |

`reversed` (an appeal reversed a denial; it re-enters approval) shows as **Being checked**, and the appeal card says the outcome.

### The sixth status — **Document needed** (an overlay, ⛔ a seventh step)

| Status the family sees | When | Where it comes from |
|---|---|---|
| **Document needed** — shown INSTEAD of *Received* or *Being checked* | the death certificate is `missing`, or a replacement was asked for (`replacement_requested`), AND the server says an upload is allowed now (`upload_allowed`) | ⭐ the server's EXISTING death-certificate status read (`MemberDeathCertificateStatusResponse`) and its `upload_allowed` flag (status `missing` or `replacement_requested`; the read's other values are `not_needed`, `awaiting_review`, `accepted`, `closed`) — the SAME ones the certificate-replacement screen uses; ⛔ a new rule, ⛔ a claim state |

It clears the moment the certificate is uploaded (`awaiting_review`) and the family sees *Received* / *Being checked* again. It can appear twice in one claim — at filing (nothing uploaded yet)
and again after a verifier turns a certificate back — which is why it is an overlay on the steps and ⛔ a step of its own. Below the headline sits the **existing** certificate notice and its
*Upload* button, unchanged. A claim that is already approved, denied, closed or settled shows ⛔ this status.

### Why `documents_pending` is not it

The claim state `documents_pending` is entered by the event `claim.documents_received`, which the OCR job appends AFTER the death certificate has been uploaded and read
(`apps/jobs/src/claim-ocr-parity.ts`: *"advances the claim `intake_converged → documents_pending`"*); it leaves it when the peer-mesh check begins. It means *"your document has arrived, and
verification is about to start"* — the family has ALREADY sent it. A *"document needed"* line on that state would tell a family who did exactly what was asked to do it again. The state where a
document is still missing is `intake_converged` BEFORE the upload is processed, and — later — a certificate turned back by a verifier, which is a status of the certificate, ⛔ of the claim.
So `documents_pending` stays under **Received** (the family has sent it), and *Document needed* reads the certificate's own status.

## The lines (English / हिंदी) — "request" is a PLACEHOLDER for the word the Panel chooses

| # | English | हिंदी |
|---|---|---|
| 1 | We have received your family's request. We will start checking it. | हमें आपके परिवार का अनुरोध मिल गया है। हम इसकी जाँच शुरू करेंगे। |
| 2 | We are checking your family's request. This takes time. You do not need to do anything unless we ask. | हम आपके परिवार के अनुरोध की जाँच कर रहे हैं। इसमें समय लगता है। जब तक हम न कहें, आपको कुछ करने की आवश्यकता नहीं है। |
| 3 | **We have approved your family's request.** The next step is to open its collection. We cannot say when that will be. Your point of contact can tell you more. | **हमने आपके परिवार का अनुरोध स्वीकार कर लिया है।** अगला चरण इसका सहयोग संग्रह शुरू करना है। यह कब होगा, हम अभी नहीं बता सकते। अधिक जानकारी के लिए आपके संपर्क व्यक्ति से बात करें। |
| 4 | The collection for your family is open. Members are being asked to contribute. | आपके परिवार के लिए सहयोग संग्रह शुरू हो चुका है। सदस्यों से योगदान देने का अनुरोध किया जा रहा है। |
| 5 | The support has been paid. This request is complete. | सहायता राशि का भुगतान हो चुका है। यह अनुरोध पूरा हो गया है। |
| Closed | This request has been closed. Please call us — we will explain. | यह अनुरोध बंद कर दिया गया है। कृपया हमें कॉल करें — हम समझाएँगे। |
| **Document needed** (headline) | **We need a document from you to go on.** *(then the existing notice, unchanged — e.g. "We have not received the death certificate yet. Please upload it. Your request is still open.")* | **आगे बढ़ने के लिए हमें आपसे एक दस्तावेज़ चाहिए।** *(फिर मौजूदा सूचना, जस की तस — जैसे "हमें अभी तक मृत्यु प्रमाणपत्र नहीं मिला है। कृपया इसे अपलोड करें।")* |

⚠ **No pressure words** — the headline names no deadline and no consequence (the microcopy gate forbids "URGENT" and "only N days left"; the certificate reminder already carries its own, separately decided, timing).

Each stage is shown as text too — *"Step 3 of 5: Approved"* — never colour or an icon alone.

## Rules the build would carry

1. **The server derives the stage; the app never sees an internal state name.** One pure mapping, with a test that FAILS when a 17th state is added
   without a stage (checklist family 1 — totality).
2. **One rule for every sub-condition.** R9 routing, a correction, a suspicion wait, a concealment review, a fraud investigation and a membership
   re-check all show as **Being checked** (or, after the vote, **Approved**) and are never named — hiding some of them item by item would
   reveal them ([[feedback_withholding_must_be_uniform]]).
3. **Never shown:** a date or countdown; who is checking; vote counts; pool progress or a target ([[feedback_withholding_must_be_uniform]];
   the microcopy gate's tone rules); the reason a claim is closed.
4. **Action-needed notices stay beside the stage, not inside it** (the certificate replacement, the bank-detail correction).
5. **The audience does not widen.** The tracker lives on the claim screen the app already opens, ⛔ for more people: `-593` item 1 (Q1 A) —
   *the app opens only the claim remembered from an app filing on that phone*; the tracker adds nothing for a helpline-filed claim.
6. **Pull only.** No push, no text on a stage change — that is a separate decision (an approved, DLT-registered text per
   [[project_dlt_only_approved_text_is_delivered]]).

## What it does for the disaster window (Story 14.1)

A family whose collection a window holds back sits in **stage 3** — the same as any approved family not yet opened. There is no "held" state,
no per-family record of a hold, and the line promises no date (the Panel's answer on a longest hold is *option A — no limit*, relayed
2026-12-16, ⛔ yet recorded).

## Open points — for BigDev, the Panel and counsel

1. **The word** for what the app now calls a "claim" / "दावा" — 63 of 296 English strings and 58 of 296 Hindi strings in the family claim copy say it
   (the microcopy register has no entry for it). ⚠ The word also sits INSIDE text the Panel ratified (`-536` item 1, the joining-wait refusal: *"This claim was not approved…"* / *"यह दावा स्वीकृत नहीं हुआ…"*), so a change amends that text by name — as BigDev's 12 December swap of "cover / coverage" amended `-582` item 10 by name (`-583`). Insurance reads it as an entitlement; the PRD's posture is mutual aid, *no entitlement*.
2. **Stage 3 is true but not a guarantee:** the commit can still put an approved claim aside (seven re-checks — a correction, R9 routing, a
   membership re-check, one payment per death…). The line says *"the next step"*, ⛔ *"it will open"*.
3. **`documents_pending`** sits under *Received* (the family has SENT the document — see above). *Document needed* reads the certificate status; ⛔ a new state, ⛔ a new rule. ⚠ The bank-detail correction is a second thing a family can DO to speed a request
   (the existing *"Please check the bank details…"* notice) — it could be a second action status of the same kind; ⛔ added here, for BigDev and the Panel to say.
4. **`closed`** arises when another claim of the same death was refused on suspicion and its appeal allowed — showing a reason would say something
   about someone else's request, so none is shown; the Panel should confirm.
5. **Counsel's review** of the five lines, in both languages, before anything is built.

## Where it would be built

A new story (a member-claim status read, the pure mapping and its totality test, English and Hindi copy, the tracker component with its
accessibility checks, the tests) — ⛔ Story 14.1, ⛔ 14.2's member-comms framing (that is the second consequence of the disaster window).
It needs a ROW once ruled.
