# friction-budget.md — named-payer declaration ledger (UX-DR3, declaration facet)

> **UX Stance #2 — friction is a budgeted resource.** Every unit of friction in
> the member-facing loop is **paid by a named persona** to **protect a named
> subsystem**. The default state is **zero friction**; a row is added here _only_
> with declared attribution. Without this ledger + its CI gate, the stance
> becomes philosophy theater "and Reena pays the silent tax" (UX spec lines
> 81-83). Authority: Architecture Principle #8 (line 294) · AR-60 (epics line 348) · UX-DR3 (epics line 373) · UX Stance #2 (UX spec lines 81-83 / 269 /
> 291). Story 1.16a.

This file is the **declaration** half of UX-DR3. Its sibling `friction-budget.yaml`
is the **metric** half (bundle-byte + page-weight ceilings). One CI job —
`scripts/friction-budget/check.ts`, run via `pnpm friction:check` and the
`friction-budget` job in `.github/workflows/ci.yml` — enforces both.

## The ledger

Each row declares a **deliberately non-effortless** member-facing surface: who
pays the friction (`payer`), what subsystem the friction protects (`protects`),
and whether the friction is `forced` (unavoidable for the flow) or `optional`
(`event_type`). Seeded from the four friction surfaces already named in the UX
spec (lines 81-83 / 269 / 291) — these are the friction the design has _already_
deliberately accepted.

| payer                                            | protects                                   | event_type |
| ------------------------------------------------ | ------------------------------------------ | ---------- |
| Sushil (member, UTR-mismatch screenshot upload)  | Reconciliation integrity                   | forced     |
| relative (manual-KYC fallback)                   | "facilitator" posture                      | forced     |
| member or relative (English-script name, manual-KYC fallback — Story 3.3c disposition below) | one English name the claim checks compare against | forced |
| member or relative (when DigiLocker does not work: a storage consent, then photographing a PAN card, an Aadhaar showing only its last four digits and a face, in the app — Story 3.16 disposition below) | the identity confirmed from the photos without a meeting (staff review them — no turnaround is promised), and a full Aadhaar number not being kept (the phone hides it before the photo is sent; staff can destroy a photo that still shows it) | optional |
| member whose identity photos staff could not read (Home's "Send new photos": the consent again only if its text changed, then photographing the PAN card, the Aadhaar and a face again, and "Send these photos" — Story 3.16a disposition below) | the identity confirmed from readable photos without a meeting (staff check them — no turnaround is promised); one set at a time, so staff never decide on photos they did not see | optional |
| member or relative who chose English, filing a claim (the claim-contact step stays in Hindi — Story 6.35 disposition below) | the recorded agreement matching the words shown, until a claimant-language rule exists | forced |
| Anita (verifier, over-payment recovery judgment) | Pool Engine                                | forced     |
| Sunita (nominee bank-statement upload)           | facilitator-not-intermediary trust posture | forced     |
| member (mobile + OTP at login; fresh OTP at step-up) | Account & session security (DLT-OTP auth + step-up gate) | forced |
| field worker (mobile + the same one-time code at sign-in, on the member login — Story 13.3a disposition below) | Session security for the worker's own app (the code goes only to the number the officer registered; one factor, cost accepted at `2026-12-06-554` item 3 and `-555` consequence 2) | forced |
| member (a question before signing out on Home — *"Sign out? Anything you have not sent on this phone will be lost."* — Story 13.3a disposition below) | The member's unsent work on the phone (drafts, a half-filled form): signing out clears it, so the member is told BEFORE it goes (`2026-12-07-561` (2)) | optional |
| field worker (a question before cancelling one of their own visits — *"Cancel this visit? This cannot be undone."* — Story 13.3c disposition below) | The worker's own visit plan: a cancelled visit is final (`2026-12-08-565` QC2 (a)), so the worker confirms before it goes | optional |
| claimant or nominee calling the helpline (reads back a six-digit code sent to their own phone before hearing why the request was refused, or what the records show before filing — Story 6.41 disposition below) | the family's privacy: a stranger who rings ⛔ learns why a request was refused (`2026-12-28-698` Q1 D, Q3 D, Trustee-ratified, the cost accepted) | forced |
| member (opting in to WhatsApp notifications; sends a pre-filled "Send Hello" WhatsApp message to confirm) | Explicit, member-initiated consent provenance (AC4 — no inferred/passive consent for a new communication channel) | optional |
| member (opting in to Telegram notifications; taps a t.me deep-link to /start the bot) | Explicit member-initiated consent for a new channel | optional |
| member/nominee (claim-time dual bank-account entry — a SECOND full account, not just one) | Multi-channel payment resilience (a second bank channel if one fails or the donor prefers it — Story 9.9 reframed this row's rationale from an RBI per-payee-cap failover to donor CHOICE; the friction itself is unchanged) | forced |
| trustee / reconciliation reviewer (step-up OTP + reason-code on every confirm/reject/facilitate-recovery/reverse) | Canonical financial truth (`contribution.confirmed`) + reconciliation integrity (no silent remap) | forced |
| member/donor (choosing which nominee bank account to pay, when the claim has two) | Paying-to-the-correct-nominee confidence — no opaque server-side default; the donor actively confirms via the bank-name choice + the nominee-name-match banking-info panel (Story 9.9) | forced |
| member (filing a helpdesk support request — category + subject + body, optional attachments) | Structured triage/routing to the correct role with a visible SLA, instead of an unstructured WhatsApp message or phone call (FR-52) | optional |
| member (asserting a personal event affected a contribution — a bounded 6-value picker, no free text) | Honest expectation-setting for the ratified Niyamavali §3.1 "carries no consequence of its own" invariant — the member cannot record without first being shown, before they act, that asserting changes nothing (AC1/AC7, Story 10.26) | optional |
| terminated member (obtaining their own records and exercising data rights by PHONING THE HELPLINE, because authenticated self-serve export has ended) | The Niyamavali §8.4 boundary — termination ends authenticated access while statutory rights survive, exercised through an identity-verified administrative process. ⚠ INERT AS SHIPPED: payable only once `termination_access_block` is enabled, which is gated on Story 10.21 + a Trustee Panel decision (Story 10.19) | forced |
| member (filing a DPDPA data-rights ticket — an EXTRA checkbox, shown only under that subcategory, asking whether they want staff to hand over their off-portal export because they cannot receive the delivery code themselves) | Genuine member authorship of element 1 of the ratified three-part gate on staff-mediated Tier-1 export delivery (Decision `2026-08-14-113` cl.1 / `2026-08-15-116` cl.3 / `2026-08-15-120` D1 — replaces a caller-hardcoded `z.literal(true)` that made a staff assertion wear the member's name, Story 10.29) | optional |
| member (voting in a poll — one question, once, with NO way to change a vote once sent; until Story 7.22 a whole questionnaire in one pass) | The MEANING of the aggregate an admin reads (Story 10.15 LBD-6): one response per member, enforced by the composite PK, is what makes a count a count. An editable answer would make the aggregate a moving target, and a resumable draft would let a member submit against a poll that has since closed. ⚠ The finality is stated BEFORE the member commits, not after — a member who answers by mistake raises a helpdesk ticket (Story 10.2), a human path that already exists and leaves a record | optional |
| trustee (emergency fixed-amount override — the attesting panel must now be CHOSEN from the eligible-attestor directory, and a named actor who does not hold `pool.fixed_amount_emergency` at this Pariwar is refused server-side) | The immutable Emergency Adjustment Record's authority — before Story 10.13 any global user id with a display name could be written onto it, including an admin of a different Pariwar, so the record named an authority the governing instruments do not confer (Deed Cl. 10(b) / Niyamavali §4.2 vest amount-fixing in the Board; Decision `2026-08-16-123` cl.2) | forced |
| member under suspension or termination (stating, in their own words, WHY the moderation decision against them is wrong — a free-text grounds field, minimum length enforced, before the appeal can be sent) | The Niyamavali §8.8 right to be heard. ⭐ The friction IS the mechanism: §8.8 promises "notice, a fair hearing and a reasoned outcome", and an appeal with no stated grounds gives the Trustee Panel nothing to hear — the member would have exercised the right and gained nothing. ⚠ The screen deliberately pays MORE friction than the write requires: before the field it states that the review is by a trustee who took no part in the decision, that filing does NOT pause the sanction (§8.8 has no suspensive effect), and that using the appeal waives no external recourse (Deed Clause 26 / R10(E)) — so a member commits knowing what they get. ⛔ NOT payable off-portal: a terminated member states the same grounds to a helpline operator, who records them, so the friction does not depend on the access termination removes (Story 10.22) | forced |
| family at claim intake (a FOURTH consent checkbox — whether their relative may be NAMED on the public Sahyog Drive record of the drive run in their memory) | The family's own authorship of a public naming, at the ONLY moment it can be asked. ⭐ THE TIMING IS THE WHOLE REASON THE FRICTION IS PAID HERE, on the worst day of their lives: consent is recordable only in the five PRE-adjudication claim states, and a pool spawns one per APPROVED claim ⇒ by the time the drive exists and could be published, the window to ask has already shut. A family not asked at intake can NEVER be asked, and their drive can never carry the name. ⚠ The box is UNCHECKED by default and sits OUTSIDE the `.refine()` that forces the processing consent — Niyamavali §4.4, Part 10 and (prevailing above both, cl.28) Trust Deed cl.15(c) each forbid default opt-in, and the copy states in both locales that declining does not affect the claim. ⛔ Declining removes a NAME, never a DRIVE: the drive still publishes with its code, district, date and confirmed count (Story 11b.1) | optional |
| visitor / mourner on the public Sahyog Drive (finding a drive by DISTRICT + DATE + DRIVE CODE — ⛔ there is no search by the deceased member's name) | ⭐ THE FRICTION IS THE ABSENCE OF A FEATURE, DECLARED RATHER THAN LEFT AS AN APOLOGY. `member_kyc_profiles` carries no blind index and envelope encryption gives every name its OWN DEK, so two people with the same name have unrelated ciphertext — there is nothing to match on. The only way to answer a name query is to decrypt the whole roster per request, which is the exact amplification `DIRECTORY_DECRYPT_CONCURRENCY` exists to close, one order of magnitude worse than a page render, on an unauthenticated route, with the cache structurally unable to help. ⇒ what this friction protects is every member's Tier-1 KYC record against a query anyone on the internet could issue. ⚠ Deferred on a `name_blind_index` substrate story — Resolved via explicit deferral, ⛔ not closed; the page states plainly that name search is not offered rather than letting a mourner conclude the drive is absent (Story 11b.1) | forced |
| member (a fresh `nominee_change` step-up OTP on EVERY nominee RE-declaration once they have left the signup wizard — on the signup route `POST /member/nominees` as well as the Life Events route; the first-ever declaration and the wizard's own back-navigation re-declares are exempt) | ⭐ Conformance to AR-24, which already names "nominee change" among the step-up operations — the signup route accepted a re-declaration on the member session ALONE, so any active member could skip the Life Events step-up (Story 6.20 D9, T1). What it protects: the period BEFORE a claim, when the declaration is still freely changeable (`2026-09-20-234` V) and the step-up is the only guard. ⚠ It NARROWS, ⛔ does not close, the Ravi-mode window — the filer's session IS the deceased's, and which phone receives that OTP is recorded as untraced (Story 6.20) | forced |
| family / member (asking for a CORRECTION to a locked nominee declaration — the nominee's details re-entered, a note saying what was entered incorrectly, a `nominee_change` step-up, then a wait for TWO approvals: the District Admin, then the Pariwar Admin) | The as-at-death rule's integrity: once a claim is filed the declaration is LOCKED (`2026-09-20-233`, `-234` V), and a correction INHERITS the corrected version's position in time — so it could back-date a DIFFERENT person into a pre-death slot, and the two human approvals, with the target's relationship shown beside the proposal, are the ONLY defence (`-236` Z; T15). ⚠ A nominee declared as "Other" can ⛔ never be corrected (`-237` cl.2): the member is told so AT THE PICKER, before they choose, rather than discovering it after a death (Story 6.20) | optional |
| family (uploading a second death certificate when the first shows no clear or valid date of death) | the as-at-death rule's integrity (-235 Y) | forced |
| family at claim filing (a NEW `contact` step — a postal address for EACH nominee, even one already on the declaration; when the claimant is none of the nominees, the claimant's name, mobile, address and relationship to each nominee; and an agreement that these people may be contacted by text message and post; ⚠ AMENDED 2026-10-20 (Story 6.37d — `2026-10-20-367` d2, `2026-10-20-368` Q2 A): the agreement is now the CLAIMANT's own, in the first person — *"I agree that the Trust may contact me by text message, WhatsApp, phone call or post, about this claim"* — it no longer names the nominees, and on it the claimant may get ONE WhatsApp reminder (at most two copies per follow-up — `-370` / `-372`) about four hours after a reminder text is reported undelivered) | Reaching the family if the claim is ever sent back for a bank-name correction, so a claim is ⛔ never closed "for no response" without the people named having been reached (`2026-09-20-232` G, `2026-09-27-253`, `2026-09-27-255` F7; Story 6.19a). ⭐ The step never blocks FILING: a missing detail makes only the APPROVAL wait, and the helpline can add it at any point before approval. ⚠ Declining the agreement leaves the claim unapprovable for as long as it is declined — whether the agreement may be a condition of approval is counsel's M (launch-gate row 18), ⛔ not settled here | forced |
| family whose claim is sent back for a bank-name correction and whose part it is to act (a TEXT MESSAGE to each nominee and to a claimant who is none of them, on the Panel's fixed days — up to 22 over 90 days, the reference and the helpline number only — and a POSTED letter to anyone the texts cannot reach; ⭐ in a STAFF case, or once the family has sent the corrected details, ⛔ none of it — the app says "we are checking the bank details" instead) | Every attempt to reach the family is ON THE RECORD before anyone can ask for the claim to be closed for no response (`2026-09-20-229`/`-230`, `2026-09-27-250` #5, `-252` cl.1–2, `-255` F5–F7, `-258`; Story 6.19b). ⭐ The mobile claim screen gains ⛔ no step and ⛔ no field: a staff case REPLACES the correction line with the calmer D28 line (the friction goes DOWN for a family that has nothing to do). ⚠ The texts are go-live gated on counsel's M and S and on DLT registration (launch-gate rows 18, 19) | forced |
| family whose last claim was CLOSED for no response (the bank details were never corrected after every person was reached) and who want to file again (the app shows a calm "this claim was closed — please call the helpline" state instead of the filing wizard, and a new claim is minted only after a District Admin or the helpline RECORDS a confirmation with a note) | A claim closed for silence is the second refusal (`2026-09-20-231` A, `-254`, D19): a re-file is a person's recorded decision, ⛔ an automatic re-entry that would put the same unreachable family back into the same 90-day loop. ⭐ It never traps the family: once a confirmation is recorded the wizard is open again, and once a new claim is live the old claim no longer routes anywhere (`-273` §9). An ordinary refusal and a stage-3-upheld appeal re-file exactly as today (Story 6.19c) | forced |
| family whose filed claim was CLOSED because ANOTHER claim for the same death won its appeal against a refusal on suspicion of a post-death nominee change — or (Story 6.28 OP4 / OP10, `2026-10-11-319`; AMENDED, ⛔ not a new row) because another claim for the same death is already being paid, incl. a filing closed at the moment it is made (the app shows a calm "this claim has been closed — please call the helpline" screen instead of the filing wizard; ⛔ no reason and ⛔ no mention of the other claim) | Story 6.24a RF12 v1.3 (`2026-10-07-292`; `-262` FQ5 A): a filing after such a closure would join a live claim of the death (any age since Story 6.28 OP11 removed the 30-day window) or, the death paid, be closed at once (Story 6.28 H(ii)) — the helpline guides the family instead of the app inviting it. ⚠ Device-scoped: an offline / failed read still falls through to the wizard (`-249` §2), and a device with ⛔ no pointer to the closed claim is ⛔ not routed | forced |
| family of a member whose claim was refused on suspicion of a post-death nominee change (the app's filing code now goes ONLY to the nominee the District Admin found in place at the death — ⛔ to the latest nominee — so the person who made the change files through the helpline; and every step behind that code — filing, a document, the bank details, a bank statement — needs it while the refusal stands) | ⭐ `-262` FQ6 B (Trustee-ratified; `2026-10-07-292` RF9, Story 6.24b): the person who changed the nominee after the death can ⛔ no longer file again in the app on the latest nominee's code. ⚠ The code is requested from the member's OWN account (Ravi mode), so the true nominee files in the app only if she has access to that account — otherwise through the helpline (F14; a non-blocking confirm owed to the Panel, `-295` RB17). A standing refusal whose determination is ⛔ effective, or whose rank-1 number is unusable, sends ⛔ code at all — the family is sent to the helpline (existence-defended, ⛔ never the latest nominee) | forced |
| member chosen as one of the five the Trust asks about a reported death (answering a few short questions — "has the member died?", then, only if they know, the date, how they know, how they knew the member, the cause and illness (once counsel's basis is recorded) and whether the District Admin may phone them — in the app, saved as they go, or by phoning the helpline; then Submit, after which the answers are locked) | The check with neighbours the Panel made a SIGNAL, ⛔ a gate (`2026-09-28-263` FQ10 A; `-262` FQ8 E; `2026-10-10-304` Q3–Q6 A): it lets the Trust hear from people who knew the member before it pays a family. ⭐ Every question but the first is OPTIONAL, every answer is saved the moment it is chosen (a lost connection RETRIES; the member leaves with an answer unsaved only by choosing "Leave without saving" — second-pass review S32), and the closing note says who sees the answers ("never the family") BEFORE Submit. ⚠ Neither the closing note nor the screen yet says the answers LOCK at Submit (that wording is copy under Row 28's review — RECORDED here, ⛔ claimed; second-pass review S40). ⛔ Never a step for anyone the Trust has ⛔ not texted: the screens and the home card are DARK until 6.27c sends a text (Story 6.27a) | optional |
| member (picking their school or office and the date they started, at signup and at each transfer) | who is asked about a member's death — colleagues, ⛔ never strangers (`-310` CF4 A; `-330` SW2–SW9) | forced |
| member at signup (one more screen right after the workplace — *"Your designation"*: one text box and *Continue*, enabled once the words can be read; anyone can answer — a retired member writes their last post) — Story 3.20 | the Trust confirming and telling apart who a member is from a detail asked once at joining (`2026-12-24-626` F1: *"for verification and identification"*; `2026-12-24-633` Q2 A *"Required, but everyone can answer"*) | forced |
| member (allowing the app to check their contacts, or typing a number, to name people who know them) — Story 6.36b: a note in the app BEFORE the system prompt, then the phone's contacts checked against the member list (the matches shown under the names the member saved; a non-member's number ⛔ kept), up to three people ticked and asked, each of whom answers *"Yes, I know them"* / *"No"* in the app; ⛔ any of it without the member choosing to start it | who is asked when no colleague can be (`-310` CF4 A (2) — up to three members the member named, each of whom agreed; CF5 A — the contacts matched, then discarded) | optional |
| member (seeing ONE reminder card at a time on the home — add your workplace, invite your colleagues, a new workplace: check the people who know you, someone can no longer be asked, a Pariwar Admin's campaign — each with *"Not now"*, which hides it for 30 days on that phone) — Story 6.36c | as few members as possible left with nobody to ask about their death (`-307` §2 item 4; `-330` SW16 (2)–(5) as narrowed by `-342` calls 1–2). ⭐ Shown ONLY when the member can act on it (`-342`), in the app ONLY — ⛔ SMS, push, WhatsApp; ⛔ a word about whether other members are at the workplace | optional |
| member whose *"my workplace isn't listed"* a Pariwar Admin matched (answering *"We think your workplace is …, … . Is that right?"* — Yes / No, on the home and on the Workplace screen) — Story 6.36c | the member's own authorship of where they work (`-330` SW9 A, I2): a Pariwar Admin's suggestion changes ⛔ nothing until the member says yes, and only then is a posting written. ⭐ *"No"* sends it back for another look; ⛔ a step-up | optional |
| member (marking a nominee who is also a member, on the Life Events nominee screen — Story 6.36e: *"Is this nominee a TWT member? Find them in your contacts"* → a note in the app BEFORE the system prompt, ONE contact check per form session, one tap on the match — or the iOS picker / a typed number; and, when they edit a marked nominee's name or mobile, *"Is this still …? Keep the mark / Remove it"* before the save) and the member MARKED (answering *"Yes, that's me"* / *"No, that's not me"* in the app) | that the people the Trust asks about a member's death are ⛔ the member's own nominee, even when the nominee signs in with a different number from the one declared (`2026-10-24-396` Q1 A / Q2 A; `-397` NE2–NE7) | optional |
| member of a Pariwar with WhatsApp switched on, at signup (one more screen — an UNTICKED *"Send me WhatsApp messages from TWT"* box just before payment — and, if they leave it unticked, ONE reminder with two equal choices) — Story 5.10 | a WhatsApp yes asked for plainly, on its own screen, ⛔ pre-ticked and ⛔ bundled with the Terms (§3.4 origination rule; `-375`) | forced |
| member signing up on a phone without their WhatsApp who opens "WhatsApp on another phone?" (asks for a WhatsApp code, reads it on their own phone, types it in) — Story 5.13 | the registered number proven to have WhatsApp and the member's own act before WhatsApp is switched on (`-374`) | optional |
| member at signup (one more screen right after the Terms — *"Did someone help you register?"* Yes / No of equal weight; Yes shows a 6-digit code box with *"Continue"* and *"Continue without a code"*) — Story 3.15 | the credit of the field worker who helped, from the member's own answer, recorded once (`2026-11-22-494`; ⛔ affects the member's own membership or cover) | forced |
| family (the nominee, writing the memorial — the code sent to the NOMINEE's phone is asked at Send, and the words go to the Trust for review before they can appear; Story 11b.4) | the family's words reach the page as they wrote them, and only with their permission (`-162` cl.3; `-398` MA5 / MA6) | optional |
| family (the nominee who sent the memorial, asking for it to be TAKEN DOWN — ⛔ no button in the app: they phone the helpline and are CALLED BACK on the number recorded for them before anything is recorded; only that nominee may ask; and when the Trust approved the memorial exactly as written, a smaller change needs the take-down first, so it is off the page while the new version is reviewed; Story 11b.4a) | only the nominee who gave the permission withdraws it (`-395` item 3, `-411` item 1), verified by a call-back (`-412` MP7); a smaller fix is the family's own new version, ⛔ never an operator's edit (`-412` MP8 (b), accepted by `-411` item 4) | forced |
| member of a Pariwar whose Trust announcement channels are switched on (seeing ONE card on the home — *"The Trust's announcement channels"*, with a button to open the WhatsApp Channel and / or the Telegram channel, and *"Not now"*; once per phone per account, ⛔ shown again after "Not now" or an opened link — until a sign-out, a reinstall or a new phone, which shows it once more; plus a settings entry while a link exists) — Story 5.14 | a second way to hear about a pool opening or a cycle's last day when the app's notification does not reach the member (`2026-10-23-390` Q2 A — members are ASKED, ⛔ required, to join one; the app stays the official channel, R10(B)). ⭐ Shown ONLY while a Pariwar admin has switched the channels on and a link exists; ⛔ blocks any step; ⛔ a word about consequences of not joining | optional |
| family of a person who was ⛔ a member of the Trust when their death was first reported — never finished joining, never paid the joining fee, had left, had been removed, or had been erased — OR of a member whose search the operator mistyped (the app shows a calm *"A claim cannot be filed"* state with ONE general reason — *"the person was not a member of the Trust when they died"* — and a one-tap call; the helpline operator sees the specific reason and reads back what they searched with) — Story 6.38 | ⛔ money raised in the name of someone who was ⛔ a member (`2026-10-30-423` Q3 B, `2026-10-31-424` Q1 (b) B, Q3 B). ⭐ The accepted cost, verbatim: *"No record and no appeal; a mistyped member number turns a real family away silently"* — mitigated by the operator's reason line (`-423` reading 3). The 6.19c re-file screen row above is the precedent | forced |
| whoever holds the account of a member whose death has been reported (the membership can ⛔ be withdrawn — the app shows a calm *"A claim has been filed for this member's death, so the membership cannot be withdrawn"* line and points to the helpline) — Story 6.38 | the member's own agreement, given while alive — ⛔ one withdraws it on their behalf (`2026-10-31-424` Q2 (a) A; `-423` Q1 (a)'s reason). ⭐ The accepted cost, verbatim: *"A living member wrongly reported dead cannot withdraw until the report is cleared — and the "cleared" process is not built yet"* | forced |
| whoever holds the account of a member whose death has been reported (the address, the workplace, the answer to a suggested workplace and the medical declaration can ⛔ be changed from the account — a calm line says so and asks the family to call the helpline for a correction) — Story 6.38 | the record stays as the member left it, open to see and to ask, ⛔ to change directly (`2026-10-31-424` Q2 (b) A, + the Panel's addition: a staff change never removes the old entry). ⭐ The accepted cost, verbatim: *"More work for staff and a slower fix for the family"* | forced |
| member whose typed-in identity the Trust's staff could ⛔ confirm (reading ONE card on the home — *"We could not confirm your identity yet"*, the reason staff picked from the list, how to arrange the check, and *"Ask for help"*, which opens the help form with "KYC or verification help" chosen; shown only while they still await a check, gone once staff confirm them; ⛔ a step it gates) — Story 3.13a | a member learning their identity is unconfirmed — and why — before it costs them, instead of when their lock-in ends or their family files a claim (`2026-11-25-502` item 4, Q2 C; the words `2026-11-26-508`). ⭐ ⛔ blocks any step; ⛔ dismissible, because it goes away by itself once the check is done; in the app only | optional |
| member who opens an offer that uses the partner's OWN page (one step before the phone's browser opens: ONLY the Panel's sentence, *"You are being directed to {partner}'s page, where {partner} may ask for your contact information."*, with *Continue* / *Go back*) — Story 12.3 | the member knowing, before leaving the Trust's app, that the partner — ⛔ the Trust — may ask for their contact details there (`-486` R5; `-484` Q1 C: *"the member sees which before going on"*) | forced |
| member showing interest in an offer where the Trust SENDS their details (one form: the four details shown read-only — name, mobile, district, language — the line that the partner handles them under its own terms, the consent sentence and ONE *"Agree and send"*; a हिन्दी / English choice first when no language is recorded) — Story 12.3 | the member's informed agreement before their details leave the Trust, and exactly what was shown being what is sent (`-484` Q3 A; the words approved by `-537` Q3 A) | forced |
| member withdrawing an interest (*"Withdraw my interest"*, then ONE confirmation — *Withdraw* / *Keep it*) — Story 12.3 | a withdrawal being the member's deliberate act (it cannot be undone and the place is not given back — told, `-427` QE8 / `-538`) | forced |
| nominee/family (typing the password their bank put on the statement file, once for a drive) | Reading a locked statement at all, without staff ever asking for or hearing the password (`2026-12-26-663`, `2026-12-27-681` DL4) | forced |
| nominee/family (a photo or a scan is refused: they must get the bank's own file, with the helpline's help) | A member's payment never being checked against a misread picture (`2026-12-27-678`) | forced |
| person a field worker started a registration for (one screen before the first step — *"Started for you by {name}"*: Continue, or "This wasn't me") — Story 13.9 | the person: they learn who typed their details, before anything else, and can refuse it (`2026-11-27-516` Q3 A, `2026-11-27-522` D2 A, `2026-12-29-709` Q11 A, Q13 A) | forced |
| member, family or field worker sending a file the safety check does not take, or cannot check just now (they send it again, or a fresh copy — Story 7.23 disposition below) | the Trust's computers, on which staff open what people send | forced |
| person a field worker started a registration for ("This wasn't me" asks once, saying what is deleted and who is told) — Story 13.9 | the person's own typed-in details, and the officer's right to a true report (`2026-11-27-522` D2 A, `2026-12-29-709` Q7 A) | optional |
| field worker (the number shown back, large, before a registration starts; Stop asks once) — Story 13.9 | the owner of a mistyped number, who would get a text they never asked for (`2026-12-26-661` QE6 A) | forced |
| nominee/family (saying which of their two accounts a statement is from, before the file window, where both accounts are at one bank) | Each account’s statement being checked as its own, so that a member who paid into one account is not listed because only the other was read (`2026-12-31-745`, `-746`) | forced |
| nominee/family (sending another statement - of their other account, or a fuller one - after the drive has closed, when the page and a phone call ask for it) | Nobody being listed as having no statement entry until both accounts are read for every day, and a drive being marked "Verified" only on a statement that reaches its last day (`2026-12-31-746`, `-758`) | forced |
| nominee/family (sending a statement twice a week while the drive runs, as a line on Home and on the statement page asks) | Payments matched with members' entries during the drive, not only after it (`2026-12-31-762`, Trustee-ratified). Nothing depends on it: one full statement of each account after the close is enough | optional |


**Story 11b.3b disposition (SECOND review — declaration affirmed, ⛔ no new row):** the Sahyog Vivran
drive page (`apps/public/src/pages/sahyog-vivran/[driveToken].astro`, `lib/sahyog-vivran-render.ts`,
`lib/sahyog-vivran.server.ts`, `lib/surface-fields.ts` + their tests) is **read-only** — ⛔ no forms,
⛔ no upload, ⛔ no member-initiated action — so it introduces **zero deliberate friction**. AC-4 fires
on the path touch, which is conservative by design; this affirms the ledger was reviewed.

⭐ **The two changes a reader might mistake for friction, named so they are ⛔ not re-litigated:**

1. **The unnamed-contributor placeholder row** — the row is KEPT and reads *"A contributor"* /
   *"एक सहकर्मी"* where a name is withheld. ⚠⛔ **TWO DIFFERENT AUTHORITIES, AND THIS LINE USED TO
   CONFLATE THEM** (corrected 2026-09-17): the placeholder and the **English** word are
   `#decision-2026-09-16-219` cl.1/cl.3, **Trustee-ratified**; the **Hindi** is
   `#decision-2026-09-17-220`, **BigDev author-commit** — ⛔ no Panel saw that word. ⛔ This is a
   RENDER change, ⛔ not a step: ⛔ nothing is asked of a visitor and ⛔ nothing is asked of the
   contributor. ⚠ It is also ⛔ **not** a friction *reduction* to bank — the Panel ratified it on the
   **FAIRNESS** ground and recorded that it **WIDENS** disclosure.
2. **Pagination behaviour.** An unknown query parameter is now IGNORED rather than answered with the
   drive-not-found page, and the "Next" link is clamped to the page horizon so it can ⛔ no longer
   point at that same 404. ⭐ Both **REMOVE** an accidental dead end a visitor could reach by sharing a
   link (`?fbclid=…`); ⛔ neither adds a step. ⛔ Nothing here is a new ceiling or a loosened one.

⚠⛔ **AND THE ONE STANDING ROW THIS STORY DOES ⛔ NOT TOUCH:** the *"visitor / mourner … finding a
drive by DISTRICT + DATE + DRIVE CODE — ⛔ there is no search by the deceased member's name"* row
(Story 11b.1) **STANDS UNCHANGED**. ⛔ 11b.3b adds ⛔ no name search and ⛔ no name-blind index; the
deceased member's name on this page is still fail-closed behind a publication basis that has ⛔ no
pinned clause. ⇒ ⛔ do ⛔ not read the contributor list's full names as having answered that row.

**Story 11b.9 disposition (RETIRES the Story 11b.1 row below — ⛔ not a "declaration affirmed" note,
and ⛔ not a new row either):** the claim consent screen (`apps/mobile/app/(claim)/consent.tsx`)
drops from four checkboxes to one. Decision `2026-08-28-160` cl.3-6 supersedes the mechanism the row
below describes: whether a deceased member's name renders on the public Sahyog Drive is no longer
decided by a family tick-box at claim intake — it is decided by the member's own accepted, versioned
T&C, a condition of membership set long before any claim is filed. The family's decline path is
removed on purpose (cl.6) — there is no family veto over the member's own name.

Three of the four boxes this ledger has tracked are retired:

(1) **The Story 11b.1 "FOURTH checkbox" row (below, `optional`, `family at claim intake`) is
RETIRED, not deleted.** The row is left byte-unchanged (`[[feedback_supersede_never_reinterpret]]`)
— it accurately records what was once paid, by whom, and why, at the time it was written. It no
longer describes a friction any family pays: `sahyogDrivePublication` is removed from
`RecordDpdpaConsentRequest` (`packages/contracts/src/claims/dpdpa-consent.ts`) and from both the
member-app and helpline consent screens. The underlying `sahyog_drive_publication` consent TYPE,
migration 0112, and every existing `consent_records` row are separately preserved by ruling (`-160`
cl.5) — preservation of the DATA is not preservation of the FRICTION; the ledger tracks the latter,
and it is gone.

(2) **The two Story 6.9-disposition boxes ((b) `sahyog_vivran_publication`, (c)
`in_memoriam_listing`) are also retired.** That disposition already classified both as "fully
optional, zero forced friction" with no row — their removal changes nothing about the ledger's
accounting (zero friction retired is zero friction), but is recorded here so a future reader does
not go looking for a three-box screen that no longer exists.

(3) **Box (a) — trust-processing consent — is unchanged**, still the mandatory legal/compliance
acknowledgment the Story 6.9 disposition already classified as not-gratuitous-friction (same
category as Stories 3.5/3.6a).

Net effect on the ledger: **one row (the FOURTH checkbox) goes from payable to historical**, and the
ledger records why rather than letting it silently stop matching the code. No new row is warranted
— this story adds no friction, it removes some. The **page-weight baseline is unchanged**: the
touched file is in the authenticated mobile app (`apps/mobile`, EAS build is a no-op →
`member-app-native` stays a no-op); the page-weight ceilings the gate has teeth on cover the PUBLIC
`apps/public` Astro surface, which this story does not touch.

**Story 11b.1 disposition (⭐ TWO NEW ROWS — ⛔ not a "declaration affirmed" note):** the public
Sahyog Drive (`/sahyog`) is a read-only paginated index, and on the 2.5 / 11a.2 / 11a.3 precedent
the PAGE itself introduces ⛔ zero deliberate friction — no upload, no member-initiated write, and
the filter form is a plain GET on a real `<form>` that the page works entirely without.

⛔ **But this story is NOT a pure-render story, and recording it as one would be false in two
directions**, which is why it takes rows rather than a disposition:

⭐ **(1) It adds a member-facing WRITE — a fourth consent checkbox on the claim-intake wizard.** That
is friction paid by a bereaved family at the worst moment, and the ledger's own precedent for an
extra checkbox (the Story 10.29 DPDPA data-rights row) is a declared row, ⛔ not an affirmation.
⚠ The friction is unavoidable *in timing* rather than in substance: the box is optional and
declining costs the family nothing, but it can only be ASKED pre-adjudication — so the alternative
to paying it here is never paying it and never being able to publish the name at all.

⭐ **(2) It declares an ABSENCE as friction.** A mourner looking for a specific person's drive cannot
search by name and must use district + date + drive code. ⚠ That is a real cost to a real person,
and the honest place for it is this ledger rather than a deferral note — a deferral records what is
not built; this row records **who pays for it not being built, and what that purchase protects**.
⛔ Writing it only as a deferral would let the cost disappear from the one document that exists to
keep member-facing costs attributed.

⚠ **The METRIC facet moved and the movement is benign:** `member-public-web.page_weight_bytes`
3942 → 9445 against a 512000 ceiling (a second public page's HTML). ⛔ No ceiling was loosened, and
⛔ no JS was added — the surface ships zero client-side script, so `js_bundle_bytes` stays 0.


**Story 2.5 disposition (declaration affirmed, no new row):** the `apps/public`
Astro SSR shell + the public Niyamavali list/version/diff render are
**read-only** — no forms, no upload, no member-initiated action — so they
introduce **zero deliberate friction**. AC-4 still fires on the path touch
(conservative by design); this affirms the ledger was reviewed and no row is
warranted. The lang-toggle is a plain `<a>` server roundtrip, not a friction
surface.

**Story 2.6 disposition (declaration affirmed, no new row):** the public `/terms`
render (`apps/public/src/pages/terms.astro`, `lib/tc-render.ts`) is **read-only**
— the T&C body is precomputed and edge-cached; the page has no forms, no upload,
no member-initiated action. The provisional banner and the lang-toggle are
informational / server-roundtrip respectively, not friction surfaces. Zero
deliberate friction introduced; ledger reviewed, no row warranted.

**Story 3.2 disposition (NEW row — forced auth friction):** the member mobile
login (`apps/mobile/app/(auth)/login.tsx` + `otp.tsx`, with the session wiring in
`apps/mobile/lib/*` and the root-layout auth guard) and the member step-up gate are
**deliberate forced friction** — the member enters a mobile number + a
DLT-transactional OTP to establish a session, and a fresh OTP on high-trust actions
(mobile/nominee change, withdrawal, account-deletion ack, DigiLocker re-link, claim
filing — §2.2). This protects **account & session security** (the §2.2
OTP-security-floor + the step-up set), so it is declared as the `forced` row above.
Phone+OTP is transferable-by-design (Ravi-mode, UX line 263) — no identity gating
beyond phone+OTP+device — so no friction beyond the OTP itself is imposed.

**Story 3.3b disposition (existing row REALIZED — no new row):** the manual-KYC
fallback (`apps/mobile/app/(signup)/kyc.tsx` manual path → `POST /api/v1/member/kyc/manual`)
is the SURFACE that realizes the already-declared **`relative (manual-KYC fallback)
→ "facilitator" posture → forced`** row above (seeded at Story 1.16a from UX line 269).
The relative/facilitator pays a small friction (typing name + DoB instead of the
one-tap DigiLocker pull) to protect the **facilitator-not-intermediary trust posture**
— the manual record is self-declared + trustee-verifiable later (R1), never an
intermediary acting on the member's behalf. No NEW row is warranted (the friction was
named at 1.16a); this affirms it is now implemented. The **page-weight baseline is
unchanged**: the KYC step is in the authenticated mobile app (`apps/mobile`, an EAS
build no-op → `member-app-native` stays a no-op); the page-weight ceilings the gate has
teeth on cover the PUBLIC `apps/public` Astro surface, which this story does not touch.

**Story 3.4 disposition (declaration affirmed, no new row):** the nominee-declaration
step (`apps/mobile/app/(signup)/nominees.tsx` → `POST /api/v1/member/nominees`) is
**necessary signup data entry**, not deliberate friction — the member names the 1–2
people who should receive support, the 75/25 split is **server-derived** (no decision
imposed on the member), and the form explicitly does **NOT** ask for nominee KYC/Aadhaar
(AC2) or nominee bank/IFSC (AC3) at signup, *removing* would-be friction by deferring
both to claim time (Epic 6). Zero deliberate friction introduced; ledger reviewed, no row
warranted. The **page-weight baseline is unchanged**: the screen is in the authenticated
mobile app (`apps/mobile`, an EAS build no-op → `member-app-native` stays a no-op); the
page-weight ceilings the gate has teeth on cover the PUBLIC `apps/public` Astro surface,
which this story does not touch. (The Life Events nominee-UPDATE + its step-up friction is
Story 3.9 — that gating, not this signup declaration, is where a `forced`-row review applies.)

**Story 3.5 disposition (declaration affirmed, no new row):** the medical-disclosure step
(`apps/mobile/app/(signup)/medical.tsx` → `POST /api/v1/member/medical-disclosure`) is
**necessary v1-M signup data entry plus a mandatory compliance acknowledgment**, not
deliberate friction. The IMA multi-select is **zero-or-more** (most members disclose nothing
— a single tap to continue), the free-text is **optional**, and the one required interaction
is the concealment-denial acknowledgment — a **legal/compliance gate (FR-11), not gratuitous
friction**: it gives R14 concealment-penalty enforcement (Epic 4) the consent + audit trail to
*flag for State Trustee review rather than auto-deny*, which is friction *removed* from the
nominee's future claim. Zero gratuitous friction introduced; ledger reviewed, no row warranted.
The **page-weight baseline is unchanged**: the screen is in the authenticated mobile app
(`apps/mobile`, an EAS build no-op → `member-app-native` stays a no-op); the page-weight
ceilings the gate has teeth on cover the PUBLIC `apps/public` Astro surface, which this story
does not touch. (The Life Events medical-UPDATE + its step-up friction is Story 3.9 — that
gating, not this signup disclosure, is where a `forced`-row review applies.)

**Story 3.6a disposition (declaration affirmed, no new row):** the signup-wizard chrome
(`apps/mobile/app/(signup)/_layout.tsx` progress indicator + ordered step flow) and the new T&C
step (`apps/mobile/app/(signup)/tc.tsx` → `GET`/`POST /api/v1/member/terms`) are **necessary v1
signup steps with zero gratuitous friction**. The wizard chrome *removes* friction — a progress
indicator and resumable navigation orient the member through the steps every prior Epic-3 story
shipped in isolation. The T&C step's single required interaction is **accepting the Terms &
Conditions** — a **mandatory legal acceptance (the second consent-registry consumer; the basis the
audit chain + DPDPA rely on), not deliberate friction**: a member must accept terms exactly once to
join, which is the minimum a regulated mutual-aid platform can ask. (The member-creation endpoint +
the OTP→wizard hand-off add **no** member-facing interaction — they make the existing OTP step
finally reach the wizard.) Zero gratuitous friction introduced; ledger reviewed, no row warranted.
The **page-weight baseline is unchanged**: the new screens are in the authenticated mobile app
(`apps/mobile`, an EAS build no-op → `member-app-native` stays a no-op), and the page-weight ceilings
the gate has teeth on cover the PUBLIC `apps/public` Astro surface, which this story does not touch
(the new screens stay **under** the ceiling; the best-ever baseline is left put — it only ever
decreases in-PR). (The ₹110 Vyawastha Shulk UPI payment + its lock-in gate is Story 3.6b — that
*payment* friction, not this T&C acceptance, is where a `forced`-row review applies.)

**Story 3.6b disposition (necessary signup-completion steps, no new row):** the signup payment step
(`apps/mobile/app/(signup)/payment.tsx` — REPLACES the 3.6a placeholder — → `POST /api/v1/member/
vyawastha-shulk/intent` + `/confirm`) introduces three member interactions, all **necessary v1
signup-completion steps with zero gratuitous friction**: (1) the **Pay via UPI** hand-off — the
mandatory ₹110 Vyawastha Shulk is **FR-1**, the minimum a mutual-aid membership can ask, and the OS
UPI Intent is the *lowest-friction* payment surface (no card form, no gateway redirect chain — one tap
to the member's own UPI app); (2) the **UTR self-attest** — the minimum payment-confirmation surface
when there is no payment gateway (architecture L1568: UPI Intent is OS-level; the matcher/reconciliation
is Epic 8, deliberately *not* gating signup); (3) the **Reference Code** — explicitly **optional and
skippable** (D2 port seam), so it adds zero forced friction. No urgency theater, no dark patterns
(UX-DR55 "Agency without anxiety"). Zero gratuitous friction introduced; ledger reviewed, no row
warranted. The **page-weight baseline is unchanged**: the new screen is in the authenticated mobile app
(`apps/mobile`, an EAS build no-op → `member-app-native` stays a no-op), and the page-weight ceilings
the gate has teeth on cover the PUBLIC `apps/public` Astro surface, which this story does not touch (the
new screen stays **under** the ceiling; the best-ever baseline is left put — it only ever decreases
in-PR). This closes the signup loop: payment is the wizard's final step.

**Story 3.7 disposition (declaration affirmed, no new row):** the lock-in clock widget
(`apps/mobile/components/lock-in/LockInClockWidget.tsx`, `useLockInClockQuery.ts`,
`apps/mobile/lib/niyamavali-link.ts`) and its home-tab mount (`apps/mobile/app/(tabs)/index.tsx`)
are **read-only, conditionally-rendered, ambient-status elements** — they display a day-granular
countdown + unlock date + rationale + clause reference for members in `lock-in` state; for everyone
else the widget renders `null` with no visible change. The one interactive element is the
**optional deep-link tap-target** that opens the public Niyamavali clause page in the OS browser
(`Linking.openURL`). This is user-initiated, non-blocking, and leads to a read-only public page
already affirmed as zero-friction in the Story 2.5 disposition above; the tap adds no forced step,
no form, no upload, and no gate. The UX spec characterises the widget explicitly as *calm presence*
(lines 299/313/973/977-979): no urgency theater, no red countdown, no per-second tick. Zero
gratuitous friction introduced; ledger reviewed, no row warranted. The **page-weight baseline is
unchanged**: all new files are in the authenticated mobile app (`apps/mobile`, EAS build is a
no-op → `member-app-native` stays a no-op), and the page-weight ceilings the gate has teeth on
cover the PUBLIC `apps/public` Astro surface, which this story does not touch.

**Story 3.8 disposition (declaration affirmed, no new row):** the renewal surfaces span two categories:

(1) **Read-only ambient widget** (`apps/mobile/components/renewal/RenewalStatusWidget.tsx`,
`useRenewalStatusQuery.ts`, home-tab mount in `apps/mobile/app/(tabs)/index.tsx`): a calm
passbook strip that self-suppresses when the member is not yet at renewal-due (`days_until_lapse > 91`)
or has never paid. It displays the paid-through date + a grace-days countdown + a "Renew membership"
CTA. The CTA is **user-initiated, non-blocking, and navigates to a payment screen** — it adds no
forced step, no form, and no gate. The UX spec characterises the widget as *calm presence* (lines
973/977-979): no urgency theater, no red countdown, no per-second tick. Identical pattern to the
Story 3.7 lock-in clock widget.

(2) **Annual renewal payment screen** (`apps/mobile/app/(renewal)/_layout.tsx`,
`apps/mobile/app/(renewal)/payment.tsx`, `apps/mobile/app/_layout.tsx` registration): the member
navigates here voluntarily from the widget CTA. The screen introduces two interactions — both are
verbatim mirrors of the Story 3.6b signup payment disposition already affirmed: (a) **Pay via UPI**
hand-off — the ₹110 annual Vyawastha Shulk renewal is FR-1A, the minimum for continued mutual-aid
coverage, and the OS UPI Intent is the lowest-friction payment surface (one tap to the member's own
UPI app; no card form, no gateway redirect); (b) **UTR self-attest** — the minimum payment-
confirmation surface when there is no payment gateway (architecture L1568). No reference-code field
(renewal-only: that was a signup port seam). No lock-in gate. No urgency theater (UX-DR55 "Agency
without anxiety"; the 3-month grace exists precisely to avoid penalising a brief lapse, PRD line 256).
Zero gratuitous friction introduced — the payment is optional (a member may let their membership lapse)
and the screen is reached only by deliberate CTA tap. Ledger reviewed, no row warranted. The
**page-weight baseline is unchanged**: all new files are in the authenticated mobile app (`apps/mobile`,
EAS build is a no-op → `member-app-native` stays a no-op); the page-weight ceilings the gate has teeth
on cover the PUBLIC `apps/public` Astro surface, which this story does not touch.

**Story 3.9 disposition (existing step-up row REALIZED for Life Events updates; no new row):** the Life Events panel (`apps/mobile/app/(life-events)/` + `apps/mobile/components/life-events/`) adds four self-service member-update flows. Friction analysis by sub-type:

(1) **Nominee + medical updates — step-up OTP gate (forced, pre-declared):** both routes require `requireMemberStepUp` (Story 3.9's `useStepUpGate` hook), which drives the member through the OTP request → verify → retry loop. This is identical step-up friction to the Story 3.2 login OTP and is already captured in the existing **"member (mobile + OTP at login; fresh OTP at step-up) → Account & session security → forced"** row. The Story 3.2 disposition (`apps/mobile/app/(auth)/login.tsx` + step-up gate) explicitly scoped step-up to "high-trust actions (mobile/nominee change, withdrawal, account-deletion ack, DigiLocker re-link, claim filing — §2.2)". Life Events nominee + medical updates are exactly those high-trust actions. No new row warranted — the existing forced row covers it.

(2) **Address + posting updates — zero forced friction:** both routes require only `requireMemberSession` (no step-up). The forms are user-initiated self-service data entry with calm register (UX-DR55 Pattern 4 dignified-validation copy — "Take your time — there's no rush", "Please enter your address when you're ready"). No upload, no gate, no urgency theater; the prior value is preserved as append-only history so no destructive decision is required of the member. Zero deliberate friction introduced.

(3) **Signup form refactor (signup nominees + medical shared components):** `apps/mobile/app/(signup)/nominees.tsx` and `apps/mobile/app/(signup)/medical.tsx` are refactored to consume the new shared `NomineeForm` / `MedicalForm` components. The signup **behavior is unchanged** — no step-up added, no new fields, no additional interactions. The refactor removes code rather than adding friction.

(4) **Session-context signOut purge + home-tab entry point:** `apps/mobile/lib/session-context.tsx` gains a draft-purge call on logout (invisible to the member) and `apps/mobile/app/(tabs)/index.tsx` gains a `<LifeEventsEntry>` below the renewal widget (an ambient, user-initiated navigation tile — no forced interaction). Neither introduces deliberate friction.

Zero gratuitous friction introduced; ledger reviewed, no new row warranted. The **page-weight baseline is unchanged**: all new and modified files are in the authenticated mobile app (`apps/mobile`, EAS build is a no-op → `member-app-native` stays a no-op); the page-weight ceilings the gate has teeth on cover the PUBLIC `apps/public` Astro surface, which this story does not touch.

**Story 3.10 disposition (existing step-up row REALIZED for withdrawal confirm; no new row):** the voluntary withdrawal flow touches eight mobile files across four categories:

(1) **Withdrawal confirm step-up OTP gate (forced, pre-declared):** `apps/mobile/app/(withdrawal)/index.tsx` confirms the withdrawal behind `useStepUpGate('withdrawal')`, which drives the member through the OTP request → verify → retry loop. This is identical step-up friction to the Story 3.2 login OTP and is already captured in the existing **"member (mobile + OTP at login; fresh OTP at step-up) → Account & session security → forced"** row. The Story 3.2 disposition explicitly scoped step-up to "high-trust actions (mobile/nominee change, **withdrawal**, account-deletion ack, DigiLocker re-link, claim filing — §2.2)". Voluntary withdrawal is one of those named high-trust actions. The `apps/mobile/app/(auth)/otp.tsx` modification extends the same OTP screen to the withdrawal step-up context — the same declared surface, no new friction. No new row warranted — the existing forced row covers it.

(2) **Pattern 4 dignified-withdrawal stages — zero forced friction:** the ack → reason → confirm → done staged flow (`apps/mobile/app/(withdrawal)/index.tsx`, `apps/mobile/app/(withdrawal)/_layout.tsx`) is **Pattern 4 dignified design** (UX spec "Calm register, no retention theater"): the ack screen is **read-only and optional** (the member may tap "Back" at any point); the reason capture is **fully optional** (both `reasonCode` and `reasonText` are optional in contracts — the member may continue with neither); the done screen is **read-only** (confirmation + rejoin date). None of these stages imposes a gate, upload, or coercive decision. Zero deliberate friction introduced beyond the step-up OTP already declared.

(3) **rejoin-locked.tsx — read-only enforcement gate, not friction:** `apps/mobile/app/(auth)/rejoin-locked.tsx` is shown only when a withdrawn member attempts re-signup within the 12-month rejoin-lock window (the API already returns a 403 `auth.rejoin_locked`; this is the member-friendly surface for that error). It is a read-only state display — no form, no upload, no decision. Analogous to any other read-only guard screen; zero friction introduced.

(4) **WithdrawalEntry nav tile + route registration — user-initiated, non-blocking:** `apps/mobile/components/withdrawal/WithdrawalEntry.tsx` (the home-tab navigation tile), `apps/mobile/app/(tabs)/index.tsx` (mount point), and `apps/mobile/app/_layout.tsx` (route registration) are identical in character to the Story 3.9 `<LifeEventsEntry>` already affirmed: the tile is user-initiated, non-blocking, and navigates to the withdrawal flow only when the member deliberately taps it. No forced step, no form, no gate. `apps/mobile/components/withdrawal/format-date.ts` is a display utility, not a friction surface.

Zero gratuitous friction introduced; ledger reviewed, no new row warranted. The **page-weight baseline is unchanged**: all new and modified files are in the authenticated mobile app (`apps/mobile`, EAS build is a no-op → `member-app-native` stays a no-op); the page-weight ceilings the gate has teeth on cover the PUBLIC `apps/public` Astro surface, which this story does not touch.

**Story 3.11 disposition (existing step-up row REALIZED for data-export download; no new row):** the data export flow touches six mobile files across three categories:

(1) **Data export download step-up OTP gate (forced, pre-declared):** `apps/mobile/app/(data-export)/index.tsx` gates the ZIP download behind `useStepUpGate('data_export')`, which drives the member through the OTP request → verify → retry loop before the one-time download is unlocked. This is identical step-up friction to the Story 3.2 login OTP and is already captured in the existing **"member (mobile + OTP at login; fresh OTP at step-up) → Account & session security → forced"** row. The Story 3.2 disposition explicitly scoped step-up to "high-trust actions (mobile/nominee change, withdrawal, account-deletion ack, DigiLocker re-link, claim filing — §2.2)"; DPDPA data-portability export is a one-time-download high-trust action in the same class. No new row warranted — the existing forced row covers it.

(2) **OS share sheet (optional, user-initiated):** after the ZIP is downloaded and written to the device cache via `apps/mobile/lib/save-export.ts`, the OS share sheet is presented via `expo-sharing` — the member may share, save, or dismiss it. The share sheet is **fully optional and user-initiated**: dismissed it carries no penalty; the ZIP is already written locally. No forced upload, no coercive decision, no urgency theater. Zero deliberate friction introduced beyond the step-up OTP already declared.

(3) **DataExportEntry nav tile + route registration — user-initiated, non-blocking:** `apps/mobile/components/data-export/DataExportEntry.tsx` (the home-tab navigation tile), `apps/mobile/app/(tabs)/index.tsx` (mount point), and `apps/mobile/app/_layout.tsx` (route registration) are identical in character to the Story 3.9 `<LifeEventsEntry>` and Story 3.10 `<WithdrawalEntry>` already affirmed: the tile is user-initiated, non-blocking, and navigates to the export flow only when the member deliberately taps it. No forced step, no form, no gate.

Zero gratuitous friction introduced; ledger reviewed, no new row warranted. The **page-weight baseline is unchanged**: all new and modified files are in the authenticated mobile app (`apps/mobile`, EAS build is a no-op → `member-app-native` stays a no-op); the page-weight ceilings the gate has teeth on cover the PUBLIC `apps/public` Astro surface, which this story does not touch.

**Story 4.7 disposition (declaration affirmed, no new row):** the member-facing `<MemberStatusPanel>` (Story 4.7, Task 6) touches six mobile files:

(1) **Membership status screen — read-only, no forced friction:** `apps/mobile/app/(membership)/index.tsx` (+ `_layout.tsx`) renders the member's OWN validity payload (`variant: 'member'`) via the shared `@twt/ui` presenter — identity/Aadhaar/KYC suppressed, provenance simplified to "what applies to you" (AC2). This is a pure GET (`useMemberValidityQuery` → `GET /api/v1/member/validity`, the member-self read, redacted + NOT audited per PRD FR-12A) with no form, no upload, no step-up gate, and no coercive decision — same category as the read-only guard/confirmation screens already affirmed (e.g. Story 3.10's `rejoin-locked.tsx`). The appeal CTA is a navigation affordance, not friction itself. Zero deliberate friction introduced.

(2) **MembershipStatusEntry nav tile + home-tab mount — user-initiated, non-blocking:** `apps/mobile/components/member-status/MembershipStatusEntry.tsx` (the home-tab entry point) and `apps/mobile/app/(tabs)/index.tsx` (mount point) are identical in character to the Story 3.9 `<LifeEventsEntry>`, Story 3.10 `<WithdrawalEntry>`, and Story 3.11 `<DataExportEntry>` already affirmed: a chromeless, always-available tile that navigates to the status screen only when the member deliberately taps it. No forced step, no form, no gate. `apps/mobile/components/member-status/useMemberValidityQuery.ts` is a data-fetch hook, not a friction surface.

Zero gratuitous friction introduced; ledger reviewed, no new row warranted. The **page-weight baseline is unchanged**: all new and modified files are in the authenticated mobile app (`apps/mobile`, EAS build is a no-op → `member-app-native` stays a no-op); the page-weight ceilings the gate has teeth on cover the PUBLIC `apps/public` Astro surface, which this story does not touch.

**Story 5.4 disposition (NEW row — optional opt-in friction):** the WhatsApp notification
opt-in surface (`apps/mobile/app/(settings)/notifications.tsx` + `_layout.tsx`,
`apps/mobile/components/notifications/NotificationSettingsEntry.tsx`, the home-tab entry
in `apps/mobile/app/(tabs)/index.tsx`) introduces one deliberate, member-initiated friction:
after tapping "Receive notifications via WhatsApp," the member is handed off to WhatsApp via
a pre-filled Send-Hello deep-link (`Linking.openURL`) and must actively send that message to
confirm. This is **not gratuitous** — it is the explicit, non-inferred consent mechanism AC4
requires (no passive/pre-checked/bundled consent is permitted for a new communication
channel) and doubles as the phone-number-ownership proof the inbound-webhook match relies on.
The toggle itself is entirely **optional** — a member who never taps it experiences zero
friction; the settings entry point and screen are ordinary, ambient settings navigation, not
a gate. Declared as the NEW row above (`member (opting in to WhatsApp notifications) →
explicit consent provenance (AC4) → optional`). The **page-weight baseline is unchanged**:
all new files are in the authenticated mobile app (`apps/mobile`, EAS build is a no-op →
`member-app-native` stays a no-op); the page-weight ceilings the gate has teeth on cover the
PUBLIC `apps/public` Astro surface, which this story does not touch.

**Story 5.5 disposition (NEW row — optional opt-in friction):** the Telegram notification
opt-in surface (`apps/mobile/app/(settings)/telegram-notifications.tsx`, the second entry in
`apps/mobile/components/notifications/NotificationSettingsEntry.tsx`, the home-tab entry in
`apps/mobile/app/(tabs)/index.tsx`) introduces one deliberate, member-initiated friction that
mirrors Story 5.4's WhatsApp opt-in: after tapping "Enable Telegram notifications," the member
is handed off to Telegram via a `https://t.me/<bot>?start=<code>` deep-link (`Linking.openURL`)
and must actively start the bot to confirm. This is **not gratuitous** — it is the explicit,
non-inferred consent AC4/AC10 require (no passive/pre-checked/bundled consent for a new
communication channel) and the `/start <code>` is the match token the inbound-webhook worker
uses to advance PENDING→ACTIVE. The toggle is entirely **optional** — a member who never taps it
experiences zero friction; Telegram is a fire-and-forget mirror side-channel, never a primary
delivery path. Declared as the NEW row above (`member (opting in to Telegram notifications) →
explicit member-initiated consent for a new channel → optional`). The **page-weight baseline is
unchanged**: all new files are in the authenticated mobile app (`apps/mobile`, EAS build is a
no-op → `member-app-native` stays a no-op); the page-weight ceilings the gate has teeth on cover
the PUBLIC `apps/public` Astro surface, which this story does not touch
([[project_friction_budget_baseline_ratchet]]).

**Story 6.2 disposition (existing step-up row REALIZED for claim filing; no new row):** the Ravi-mode claim-filing proxy flow (`apps/mobile/app/(claim)/` + `apps/mobile/components/claim/` + `apps/mobile/lib/claim-*.ts`) touches twenty mobile files. Friction analysis by sub-type:

(1) **Handover-trust OTP — step-up friction (forced, pre-declared):** `(claim)/handover-otp.tsx` drives the member (Ravi, on the deceased's session) through an OTP send → verify → resend loop before the flow can proceed to relationship-confirm. This is identical step-up friction to the Story 3.2 login OTP and is already captured in the existing **"member (mobile + OTP at login; fresh OTP at step-up) → Account & session security → forced"** row — the Story 3.2 disposition explicitly named **"claim filing — §2.2"** among the high-trust actions the step-up row was declared to cover. No new row warranted — the existing forced row covers it.

(2) **Entry gate + relationship-confirm — necessary flow steps, not gratuitous friction:** `(claim)/index.tsx`'s "Are you family of [name]?" question and `(claim)/relationship.tsx`'s relationship pick are the minimum confirmation a proxy-filing flow can ask before minting a claim and freezing an account (AC3) — both have an explicit escape ("No — continue as [member]"; the "confirm" tap itself). This is necessary data entry, not deliberate friction, and mirrors the Story 3.4/3.5 signup-data-entry dispositions above.

(3) **Death-certificate upload — deliberately LOW friction, defer-7-days escape (not gratuitous):** `(claim)/document.tsx` offers "Take a photo" / "Choose a PDF" / "I'll upload later (within 7 days)" — the defer option means the step imposes **zero forced friction** on a grieving family; no countdown, no penalty (UX §7 grief register, AC6). The real OCR/storage backend is Story 6.5 — 6.2 ships only the seam.

(4) **Nominee review + `<CallHelplineCTA>` + `<SaveAndResumeAffordance>` — read-only / friction-REMOVING:** `(claim)/nominee-review.tsx` is a read-only pre-populated view (AC4); `<CallHelplineCTA>` (present at every node, AR-61) and `<SaveAndResumeAffordance>` (AC6) both *remove* friction — they are one-tap escapes to live help and a persistent no-time-pressure save point, not friction imposed on the member. `(claim)/acknowledgement.tsx` is read-only.

(5) **`<ClaimProxyFlowEntry>` home-tab entry point — user-initiated, non-blocking:** `apps/mobile/components/claim/ClaimProxyFlowEntry.tsx` (mounted in `apps/mobile/app/(tabs)/index.tsx`) is identical in character to the Story 3.9/3.10/3.11/4.7 nav-tile entries already affirmed: an ambient, session-gated tile that navigates to the claim flow only when the member deliberately taps it. No forced step, no form, no gate.

(6) **`claim-steps.ts` / `claim-draft.ts` / `claim-i18n.ts` / `claim-api.ts` / test + config files:** pure logic, storage, i18n wiring, and test scaffolding — not member-facing friction surfaces themselves.

Zero gratuitous friction introduced beyond the pre-declared step-up row; ledger reviewed, no new row warranted. The **page-weight baseline is unchanged**: all new and modified files are in the authenticated mobile app (`apps/mobile`, EAS build is a no-op → `member-app-native` stays a no-op); the page-weight ceilings the gate has teeth on cover the PUBLIC `apps/public` Astro surface, which this story does not touch.

**Story 6.5 disposition (existing low-friction row REALIZED — no new row):** the death-certificate upload step (`apps/mobile/app/(claim)/document.tsx`, `apps/mobile/package.json` +`expo-image-picker`/`expo-document-picker`) is the SURFACE that realizes the friction already declared **not gratuitous** at Story 6.2 disposition item (3): *"Death-certificate upload — deliberately LOW friction, defer-7-days escape (not gratuitous) ... The real OCR/storage backend is Story 6.5 — 6.2 ships only the seam."* 6.5 wires the REAL native camera/file picker + multipart upload + OCR-parity trigger BEHIND that seam, but preserves every friction-reducing property already affirmed: the **"I'll upload later (within 7 days)"** defer escape stays present and un-enforced client-side (no countdown, no penalty — UX §7 grief register, AC6), save-and-resume survives app restarts (`documentStage` in the draft), and an upload failure is a dignified retry/defer (never a hard error or forced re-entry). Picking a photo or a PDF and uploading it is the minimum interaction the already-accepted AC1 upload step requires — no NEW gate, no NEW required field, no urgency theater. Zero gratuitous friction introduced beyond what Story 6.2 already declared; ledger reviewed, no new row warranted. The **page-weight baseline is unchanged**: the screen is in the authenticated mobile app (`apps/mobile`, EAS build is a no-op → `member-app-native` stays a no-op); the page-weight ceilings the gate has teeth on cover the PUBLIC `apps/public` Astro surface, which this story does not touch.

**Story 6.8 disposition (NEW row — forced dual-account friction):** the claim-time nominee
bank-collection form (`apps/mobile/app/(claim)/nominee-review.tsx` — Story 6.2 declared this
screen **read-only**; 6.8 extends it with the `<NomineeDetailEditor>` dual-bank form — +
`apps/mobile/lib/nominee-bank-ifsc.ts` + its test) introduces one deliberate friction: the
filer must provide **TWO complete bank accounts** (holder name + account number + IFSC each),
not one. A single account would functionally suffice to file the payout destination — the
second is imposed specifically to give Epic 9's disbursement a **pre-validated failover**
against the RBI UPI per-payee-per-day cap (D1/AC1, FR-37), the exact "payer pays extra effort
to protect a named downstream subsystem" shape the ledger already models (mirrors the
Sushil/Sunita rows). Declared as the NEW row above (`member/nominee (claim-time dual
bank-account entry) → Disbursement resilience (Epic 9 RBI per-payee-cap failover) → forced`).
Everything else on this surface **removes or avoids** friction rather than adding it: IFSC
pre-validation resolves the bank name on blur (no separate lookup step); a malformed/unknown
IFSC is a dignified Pattern-4 message, never a raw error; the account-holder name is captured
verbatim with **no penny-drop verification** (FR-37 `[v1-S]` explicitly deferred, D4); the
member-side step-up is the SAME handover-trust OTP already declared under the Story 6.2
disposition item (1) (`requireMemberStepUp('claim_handover')`, reused per D5 — not a new
step-up context); and the review-follow-up "bank details already on file (…)" notice added to
this screen is **read-only, informational, and self-suppresses** when nothing is on file — it
*reduces* re-entry friction on a correction/re-edit rather than adding any. The **page-weight
baseline is unchanged**: all touched files are in the authenticated mobile app (`apps/mobile`,
EAS build is a no-op → `member-app-native` stays a no-op); the page-weight ceilings the gate
has teeth on cover the PUBLIC `apps/public` Astro surface, which this story does not touch.

**Story 6.9 disposition (declaration affirmed, no new row):** the claim-time DPDPA consent step
(`apps/mobile/app/(claim)/consent.tsx`, activated via the reserved slot in `apps/mobile/lib/claim-steps.ts`,
with `apps/mobile/app/(claim)/relationship.tsx` updated to point its next-route literal at it) introduces
three checkboxes. Friction analysis by sub-type:

(1) **Trust-processing consent (a) — mandatory legal/compliance acknowledgment, not gratuitous friction:**
requiring the filer to affirmatively consent to the trust processing the deceased/claimant/nominee PII
needed to adjudicate the claim is the **same category as the Story 3.5 medical-disclosure concealment-denial
acknowledgment and the Story 3.6a T&C acceptance** already affirmed above — a mandatory legal/compliance
gate (DPDPA, UX-DR2), not a deliberate friction imposed for its own sake. A claim genuinely cannot be
processed while forbidding processing of its own data; one tap to affirm is the minimum a regulated
mutual-aid platform can ask.

(2) **Sahyog Vivran publication (b) + In Memoriam listing (c) — fully optional, zero forced friction:**
both boxes render UNCHECKED by default and declining either or both **never blocks** claim progression,
verification, approval, or disbursement (D3, UX-DR2 "private processing must not compromise disbursement" —
the same shape as the Story 5.4/5.5 optional channel opt-ins already declared above, except here declining
carries no re-consent step at all — a member who leaves both unchecked experiences zero friction beyond
reading the reassurance copy).

(3) **`claim-steps.ts` reserved-slot activation + `relationship.tsx` next-route repoint:** pure wizard
sequencing (identical in character to the Story 6.2 disposition item (6) treatment of `claim-steps.ts`) —
not a friction surface itself.

Zero gratuitous friction introduced; the one mandatory interaction is a legal/compliance acknowledgment
in the same class as Stories 3.5/3.6a, and the two optional opt-ins are strictly friction-free to decline.
Ledger reviewed, no new row warranted. The **page-weight baseline is unchanged**: the new screen is in the
authenticated mobile app (`apps/mobile`, EAS build is a no-op → `member-app-native` stays a no-op); the
page-weight ceilings the gate has teeth on cover the PUBLIC `apps/public` Astro surface, which this story
does not touch.

**Story 6.12 disposition (declaration affirmed, no new row):** the human-shepherd
member-facing surfaces (`apps/mobile/app/(claim)/shepherd.tsx`,
`apps/mobile/components/claim/ShepherdContactCard.tsx`,
`apps/mobile/components/claim/ClaimPointOfContactEntry.tsx`, the
`<ShepherdContactCard>` mount on `apps/mobile/app/(claim)/acknowledgement.tsx`, the
`<ClaimPointOfContactEntry>` mount on `apps/mobile/app/(tabs)/index.tsx`, and
`apps/mobile/lib/filed-claim.ts`) introduce **zero deliberate friction**:

(1) **`<ShepherdContactCard>` — read-only, no forced interaction:** the card is a
pure GET (`GET /api/v1/member/claims/:claimCaseId/shepherd`) rendering the live
shepherd's name + role + contact, or a typed not-yet-assigned/offline state. No
form, no upload, no step-up gate, no coercive decision — same category as the
Story 3.10 `rejoin-locked.tsx` / Story 4.7 `<MemberStatusPanel>` read-only
surfaces already affirmed. The `tel:`/`wa.me` deep-links are **optional,
user-initiated** — tapping to call/message the shepherd is the family's choice,
never a required step to progress the claim.

(2) **`<ClaimPointOfContactEntry>` home-tab entry point — user-initiated,
non-blocking:** identical in character to the Story 3.9/3.10/3.11/4.7/6.2 nav-tile
entries already affirmed (`<LifeEventsEntry>`, `<WithdrawalEntry>`,
`<DataExportEntry>`, `<MembershipStatusEntry>`, `<ClaimProxyFlowEntry>`): an
ambient tile, present only when the member has a filed claim (`filed-claim.ts`'s
persisted pointer), that navigates to the shepherd screen only when the member
deliberately taps it. No forced step, no form, no gate.

(3) **`filed-claim.ts` — pure storage logic, not a friction surface:** the
filed-claim-id pointer + the offline shepherd-read cache are invisible
plumbing (identical in character to the Story 6.2 disposition item (6) treatment
of `claim-steps.ts`/`claim-draft.ts`) — not a member-facing interaction
themselves.

(4) **`acknowledgement.tsx` mount — no NEW interaction on an already-read-only
screen:** Story 6.2's disposition already affirmed `(claim)/acknowledgement.tsx`
as read-only; mounting `<ShepherdContactCard>` there adds a read-only card to an
already-read-only screen, not a new interaction.

Zero gratuitous friction introduced; ledger reviewed, no new row warranted. The
**page-weight baseline is unchanged**: all new and modified files are in the
authenticated mobile app (`apps/mobile`, EAS build is a no-op →
`member-app-native` stays a no-op); the page-weight ceilings the gate has teeth
on cover the PUBLIC `apps/public` Astro surface, which this story does not touch.

**Story 6.13 disposition (declaration affirmed, no new row):** the State-Trustee
cycle-freeze (bulk-approval) surface is an **admin-only** surface — the new/modified
files are the `apps/admin` bulk-approval page + route
(`apps/admin/src/modules/cycle-freeze/*`, `apps/admin/src/routes/CycleFreezeRoute.tsx`,
`router.tsx`), the `apps/api` cycle-freeze routes/handlers, the `@twt/domain`
write-paths/read-model/schema, the `@twt/contracts` DTOs, and the `@twt/jobs`
pool-spawn trigger seam. **NONE touch `apps/mobile` or the public `apps/public`
Astro surface** — there is no member-facing form, interaction, or page-weight change.
The step-up gate on the commit is admin operator friction (a State Trustee attesting a
₹50L-cohort bulk approval — the exact class of high-trust admin action the Story 5.9 /
1.9 admin step-up was declared to cover), not member-facing friction, and mirrors the
6.11 verifier-revise step-up already affirmed as admin-side. Zero member-facing friction
introduced; ledger reviewed, no new row warranted. The **page-weight baseline is
unchanged**: `apps/admin` is not a page-weight-gated surface (the ceilings the gate has
teeth on cover the PUBLIC `apps/public` Astro surface, which this story does not touch).

**Story 6.14 disposition (declaration affirmed, no new row):** the R9 special-case
voting panel surface is an **admin-only** (State-Trustee) surface — the new/modified
files are the `apps/admin` R9 voting page + route
(`apps/admin/src/modules/r9-voting/*`, `apps/admin/src/routes/R9VotingRoute.tsx`,
`router.tsx`), the `apps/api` r9-voting routes/handlers/crypto, the `@twt/domain`
event/reducer/write-paths/read-models/schema (+ migrations 0063/0064), the
`@twt/contracts` DTOs, and the `claim.r9_vote` RBAC key. **NONE touch `apps/mobile`
or the public `apps/public` Astro surface** — there is no member-facing form,
interaction, or page-weight change. The step-up gate on FINALIZE is admin operator
friction (a State Trustee attesting a ₹50L-stakes R9 outcome — the exact class of
high-trust admin action the Story 5.9 / 1.9 admin step-up was declared to cover, and
the 6.13 cycle-commit step-up already affirmed as admin-side), not member-facing
friction. Zero member-facing friction introduced; ledger reviewed, no new row
warranted. The **page-weight baseline is unchanged**: `apps/admin` is not a
page-weight-gated surface (the ceilings the gate has teeth on cover the PUBLIC
`apps/public` Astro surface, which this story does not touch).

**AR-61 discharge-by-reference (AC12).** Story 6.14 IS on the epics.md:2280 AR-61
cross-cutting staff-fallback list (`6.2, 6.3, 6.5, 6.6, 6.7, 6.10, 6.11, 6.12, 6.14,
6.16`), and AR-61's own rule is that Story 0.7's fallback-handler ledger is
**referenced rather than re-implemented per-story**. R9 voting is a State-Trustee
PANEL action (not a member-facing intake node), so its R9-specific "staff-fallback"
is the CONCRETE panel/quorum model this story lands: an immutable panel roster
captured + authorized at open (AC2), a quorum (`⌊N/2⌋+1` of the panel) required to
finalize (AC4), the outcome computed against the panel size `N` from that fixed
roster, and the cancel/re-open correction path for a wrong-or-unavailable panel
(AC5). Trustee-unavailability is thus a panel-composition/quorum concern handled by
that model, NOT a member-facing intake fallback handler. The true multi-trustee panel
+ separation-of-duties (opener≠finalizer, a distinct minimum-panel-size rule) is an
Epic-3 geo-tree hardening, DEFERRED + noted. Discharged **by reference** to Story 0.7's
ledger — recorded here so the AR-61 line reads as discharged, not omitted (the
6.12/6.13 deferral-legibility lesson).

**Story 6.16 disposition (new member-facing "file appeal" affordance — declared LOW-friction, deliberately
NOT step-up-gated; no new forced row):** the internal 3-stage appeal (the LAST story of Epic 6) adds ONE
member-facing affordance — the "Ask for a review" / file-appeal button on the mobile claim-status surface
(`apps/mobile/components/claim/AppealStatusCard.tsx` + `apps/mobile/lib/appeal-status.ts`, rendered in the
`(claim)` flow). Friction analysis:

(1) **File-appeal affordance — LOW friction by deliberate design (NOT forced/step-up).** Unlike the Story 3.2
forced-OTP row (which scoped step-up to "mobile/nominee change, withdrawal, account-deletion ack, DigiLocker
re-link, **claim filing**"), appeal-FILING is deliberately **NOT** added to that forced-OTP set. Rationale: a
denied family's right to ask for a review must be as low-friction as possible (PRD "no formal time limit,
grief-aware" — D-E); gating it behind an OTP step-up would contradict that dignity posture. The claimant is
already an authenticated member (the `requireMemberSession` route gate is the real boundary), the action is
reversible/non-destructive (it opens a review, it does not move money), and the AR-61 helpline fallback covers
anyone who cannot self-file. So the disposition is an **explicit LOW-friction declaration**, not a forced-row
realization — recorded here so the choice reads as deliberate (the 6.12/6.13 legibility lesson), NOT an
omitted step-up. No new forced row warranted; the existing forced-OTP row is deliberately NOT extended to
appeal-filing.

(2) **Admin appeal surfaces — admin operator friction only.** The Stage-2 finalize + Stage-3 decide step-ups
(`apps/admin` + `apps/api`) are admin operator friction (a trustee attesting a ₹50L-stakes reversal/uphold —
the exact class the 6.13/6.14 admin step-up already affirmed), not member-facing. Zero member page-weight
change (`apps/admin` is not page-weight-gated; the public Astro surface is untouched).

**AR-61 discharge-by-reference.** Story 6.16 IS on the epics.md:2280 AR-61 list; the member-facing initiate
route accepts an operator-on-behalf path (the `claim.file` helpline capability, `initiated_on_behalf`) so a
grieving family unable to self-file is covered. Discharged **by reference** to Story 0.7's fallback-handler
ledger — recorded so the AR-61 line reads as discharged, not omitted.

**Story 7.10 disposition (declaration affirmed, no new row):** the pool-engine
onboarding tutorial (`apps/mobile/components/pool-onboarding/PoolOnboardingTutorial.tsx`,
`PoolOnboardingSettingsEntry.tsx`, `pool-onboarding-gate.ts`, `usePoolOnboardingGate.ts`,
the `apps/mobile/app/(pool-onboarding)/` route group, the home-tab mount in
`apps/mobile/app/(tabs)/index.tsx`, and the route registration in `apps/mobile/app/_layout.tsx`)
introduces **zero deliberate friction**:

(1) **The 3-screen tutorial itself — skippable, re-viewable, never gating.** Unlike the
Story 3.2 forced-OTP row or the 6.8 forced-dual-account row, the tutorial imposes no
requirement to proceed with anything — it explains pool-bound semantics, the letter
code, and the out-of-band policy, and a member may tap **Skip** at any point (AC4: "skipping
is permitted"). It never blocks access to any other feature or flow; it is purely
educational and calm-register (UX-DR79), the same *ambient, read-only-leaning* character
as the Story 3.7 lock-in clock widget and Story 4.7 `<MemberStatusPanel>` already affirmed.

(2) **The Skip-confirm dialog — friction-REDUCING, not imposed.** The "Skip for now? You
can view this anytime from settings" confirm is a single tap-through that exists to prevent
an *accidental* skip, not to make skipping harder — it is the same class as the
`<SaveAndResumeAffordance>` (Story 6.2) and `<CallHelplineCTA>` friction-removing affordances
already affirmed: it reassures the member the tutorial isn't a one-shot gate, lowering the
perceived cost of skipping rather than raising it. No step-up, no OTP, no payment, no upload.

(3) **`PoolOnboardingSettingsEntry` home-tab entry point — user-initiated, non-blocking.**
Identical in character to the Story 3.9/3.10/3.11/4.7/6.2/6.12 nav-tile entries already
affirmed (`<LifeEventsEntry>`, `<WithdrawalEntry>`, `<DataExportEntry>`,
`<MembershipStatusEntry>`, `<ClaimProxyFlowEntry>`, `<ClaimPointOfContactEntry>`): an
ambient, chromeless tile that navigates to the tutorial only when the member deliberately
taps it. No forced step, no form, no gate.

(4) **`pool-onboarding-gate.ts` / `usePoolOnboardingGate.ts` — invisible plumbing, not a
friction surface.** The MMKV first-entry seen-flag and the forward-compat hook (Epic 8 will
call it; **not** a live auto-launch call site this story wires — see Dev Notes) are pure
storage/state logic, the same category as the Story 6.2/6.12 treatment of
`claim-steps.ts`/`claim-draft.ts`/`filed-claim.ts` — not a member-facing interaction
themselves.

(5) **Route group + test scaffolding:** `apps/mobile/app/(pool-onboarding)/_layout.tsx` +
`index.tsx` are plain routing/hosting chrome for item (1); `apps/mobile/tests/unit/pool-onboarding-gate.test.ts`
is test scaffolding. Neither is a friction surface.

Zero gratuitous friction introduced; ledger reviewed, no new row warranted. The
**page-weight baseline is unchanged**: all new and modified files are in the authenticated
mobile app (`apps/mobile`, EAS build is a no-op → `member-app-native` stays a no-op); the
page-weight ceilings the gate has teeth on cover the PUBLIC `apps/public` Astro surface,
which this story does not touch.

**Story 8.2 disposition (declaration affirmed, no new row):** the My Pool card
(`apps/mobile/components/active-contribution/ActiveContributionCard.tsx`,
`useActiveContributionQuery.ts`, `toneGradient.ts`, and its home-tab mount in
`apps/mobile/app/(tabs)/index.tsx`) is a **read-only, conditionally-rendered, ambient-status**
home element — identical in character to the Story 3.7 lock-in clock and Story 3.8 renewal
widgets already affirmed. It displays a pool shortform + the deceased member's family + the
snapshotted fixed amount + a day-granular days-remaining countdown + a confirmed-only progress
meter + a 15-day tone-gradient nudge; for a member who is not `active`-and-assigned-to-a-`live`-pool
it renders `null` with no visible change (self-suppression), and a loading/error/absent read
renders nothing (fail-soft). The **one interactive element** is the **contribute CTA** — it is
**user-initiated, non-blocking**, and navigates to the (Story 8.4) contribution payment flow;
it adds no forced step, no form, and no gate. The tone gradient is explicitly *calm → factual →
gently-urgent-never-panicked*: **no urgency theater, no scarcity language, no red countdown, no
per-second tick** (UX-DR25; enforced by the `microcopy` scarcity/panic gate now scanning the
`contribution` namespace). Zero gratuitous friction introduced; ledger reviewed, no new row
warranted. The **page-weight baseline is unchanged**: all new files are in the authenticated
mobile app (`apps/mobile`, EAS build is a no-op → `member-app-native` stays a no-op); the
page-weight ceilings the gate has teeth on cover the PUBLIC `apps/public` Astro surface, which
this story does not touch.

**Story 8.3 disposition (declaration affirmed, no new row):** the Live Contributor List
(`apps/mobile/components/contributor-list/PoolContributorList.tsx`, `usePoolContributorsQuery.ts`,
`ViewContributorsEntry.tsx`, the `apps/mobile/app/(contribution)/contributors.tsx` route, and the
home-tab affordance mount in `apps/mobile/app/(tabs)/index.tsx`) is a **read-only,
conditionally-rendered, virtualized** member surface — the sibling of the 8.2 My Pool card, extended
from the aggregate meter to the named confirmed-contributor rows. It displays the pool identity + the
reconciliation-**confirmed** contributor rows (first-name + last-initial; legitimately empty today,
Epic 9's producer is unbuilt) + an **aggregate** pending count/percentage strip (no per-member
identity — a deliberate privacy hardening over the PRD's "see who hasn't paid" framing, so **no shame
list, no coercion signal**). The **one interactive element** is the **"View contributors" affordance**
— **user-initiated, non-blocking**, ≥44pt; it navigates to a read-only view and self-suppresses in
lock-step with the card. No forced step, no form, no gate, **no urgency theater / scarcity / panic**
(the empty-state copy *reports state* — "No confirmed contributions yet." — it never attributes
responsibility; enforced by the `microcopy` gate on the `contribution` namespace). The list is
virtualized (`@shopify/flash-list`, UX-DR80) — **no full-set render into the native view**. Zero
gratuitous friction introduced; ledger reviewed, no new row warranted. The **page-weight baseline is
unchanged**: all new and modified files are in the authenticated mobile app (`apps/mobile`, EAS build
is a no-op → `member-app-native` stays a no-op); the public Sahyog Vivran render that would reuse this
read model is **Epic 11b's** consumer, not this story — the page-weight ceilings the gate has teeth on
cover the PUBLIC `apps/public` Astro surface, which this story does not touch.

**Story 8.4 disposition (declaration affirmed, no new row):** the UPI Intent + UTR self-attestation
flow (`apps/mobile/app/(contribution)/pay.tsx`, `apps/mobile/components/active-contribution/UPIIntentButton.tsx`,
the `myContribution` yellow-pill on `ActiveContributionCard.tsx`) is the **first Epic-8 WRITE surface**,
but the interaction is the PRD's **friction-as-resource happy path** (`prd.md:566`): the 90-second loop is
a single **user-initiated, non-blocking** tap ("Pay via UPI" → the OS UPI app) + **one** UTR-paste field on
return — **no screenshot upload, no form, no forced step, no gate**. Everything the member sees is
server-authoritative (amount + VPA + `tr` are never client-named; R4); the client just launches the intent
and pastes back a reference. The **absence paths are calm, not coercive**: no VPA collected yet → the
first-class *"UPI contribution isn't available for this pool yet — tap Get help"* fail-soft (D1), and
no-UPI-app / invalid-UTR → per-app guidance + the Story 8.5 helpline seam — **no urgency theater, no
scarcity, no panic** (the yellow-pill copy *reports state honestly* — "we're still checking it against our
bank records" — it never claims "confirmed/success/paid ✓"; enforced by the `microcopy` gate on the
`contribution` namespace). The single new payment endpoint pair is member-session-gated and non-blocking.
Zero gratuitous friction introduced; ledger reviewed, no new row warranted. The **page-weight baseline is
unchanged**: all new and modified files are in the authenticated mobile app (`apps/mobile`, EAS build is a
no-op → `member-app-native` stays a no-op) + `apps/api` (excluded from the ledger) — the page-weight
ceilings the gate has teeth on cover the PUBLIC `apps/public` Astro surface, which this story does not touch.

**Story 8.5 disposition (declaration affirmed, no new row):** the UPI Failure Coach
(`apps/mobile/components/active-contribution/UpiFailureCoach.tsx`, wired into the same authenticated
`(contribution)/pay.tsx`) is a **diagnostic aid on the FAILURE path** — it *reduces* friction, it does not
add it. When a UPI payment doesn't go through, the coach offers a member-initiated, non-blocking
self-classification chooser (5 tap options) + calm next-step guidance (retry / switch app / call helpline /
contact bank); every option is optional and the member can ignore it entirely and still paste a UTR or leave.
There is **no forced step, no gate, no upload, no urgency/scarcity theater** — the copy is dignified and
never blames the member ("No problem — this happens"; enforced by the `microcopy` gate on the `contribution`
namespace). The anonymous failure-report is fire-and-forget telemetry the member never waits on. Zero
deliberate friction introduced; ledger reviewed, no new row warranted. The **page-weight baseline is
unchanged**: the coach lives **behind the member session** in the mobile app (`apps/mobile`, EAS build a
no-op) + one member-session-gated `apps/api` endpoint (excluded from the ledger) — it is **NOT a public
`apps/public` surface**, so it does not enter the public page-weight budget the gate has teeth on. Do NOT
ratchet (`[[project_friction_budget_baseline_ratchet]]`).

**Story 8.13 disposition (declaration affirmed, no new row):** the nominee-VPA
claim-time collection + FR-27 switch-account affordance
(`apps/mobile/app/(claim)/nominee-review.tsx`, `apps/mobile/app/(contribution)/pay.tsx`,
`apps/mobile/lib/nominee-bank-vpa.ts` + its test) introduce **zero new deliberate
friction**:

(1) **The optional VPA field — never a NEW forced step, unlike the Story 6.8 dual-account row.**
Story 6.8's disposition above declared the TWO-account requirement itself as the
forced-friction row (a filer must supply a second full account to protect Epic 9's
disbursement failover). The VPA this story adds is an **additional optional field on
that already-declared form** — AC1 makes it explicit that a nominee without a VPA is a
first-class state and the field **never gates `accountComplete`/submit** (a blank VPA
is always valid). A non-blank-but-malformed VPA blocks submit (a review-finding fix),
but that is ordinary client-side input validation on a voluntarily-entered field, not a
NEW friction the design imposes — identical in category to the Story 3.4/6.9-item-(2)
precedent of an optional field that adds no forced step when left blank.

(2) **The "Switch account" affordance — user-initiated, non-blocking, self-suppressing.**
`pay.tsx`'s switch button (FR-27) only renders when a second nominee account already
carries a VPA (`canSwitchAccount`); it is identical in character to the nav-tile/CTA
affordances already affirmed across Stories 3.9–8.3 (`<LifeEventsEntry>`,
`<WithdrawalEntry>`, the 8.2 contribute CTA, etc.) — a deliberate, optional, one-tap
action the member may simply never use. No form, no gate, no forced step.

Zero gratuitous friction introduced; ledger reviewed, no new row warranted. The
**page-weight baseline is unchanged**: all new and modified files are in the
authenticated mobile app (`apps/mobile`, EAS build is a no-op → `member-app-native`
stays a no-op) + `apps/api`/`packages/contracts`/`packages/domain` (excluded from the
ledger) — the page-weight ceilings the gate has teeth on cover the PUBLIC
`apps/public` Astro surface, which this story does not touch.

**Story 8.17 disposition (declaration affirmed, no new row):** the nominee's UPI ID on
the payment screen (`packages/contracts/src/contributions/nominee-accounts.ts`,
`apps/api/src/modules/payment/handlers.ts`,
`apps/mobile/app/(contribution)/pay.tsx` + one minted `upi_intent.vpa_label` in both
locales) introduces **zero new deliberate friction**, and is in fact the rare change
that REMOVES some:

(1) **It is a read-only ROW, not a step.** The screen already renders four unmasked
coordinates (`accountHolderName`, `accountNumber`, `ifsc`, `bankName`) in the same
block; this adds a fifth. No form, no gate, no upload, no forced step, no
member-initiated action the member must complete — a `<FieldRow>` identical in
character to the four already affirmed at Story 9.9.

(2) **It REMOVES a real friction the ledger never had a row for.** Before this, a
member who could not or did not want to pay from the handset holding the session had
**no way to obtain the payee coordinate at all** — the UPI ID existed only inside a
server-built `upi://pay` URL. They were locked to one screen at one moment. That is
precisely what `2026-09-10-212` cl.2 ruled on. ⚠ It is recorded as friction REMOVED
rather than as a negative row, per the ledger's existing convention.

(3) **And what it deliberately does NOT add, stated so a later reader does not
misread the gap as an oversight:** there is ⛔ **no copy-to-clipboard and no share
affordance**. Neither is prescribed in the UX spec, and none of the four existing
coordinates carries one either. ⇒ a **pre-existing** gap this story neither closes nor
widens; if one is wanted it is a separate story, ⛔ not an inference from this row.

Zero gratuitous friction introduced; ledger reviewed, **no new row warranted**. The
**page-weight baseline is unchanged**: every changed file is in the authenticated
mobile app (`apps/mobile`, EAS build a no-op) + `apps/api`/`packages/contracts`/
`packages/i18n` (excluded from the ledger) — the page-weight ceilings the gate has
teeth on cover the PUBLIC `apps/public` Astro surface, which this story does not
touch. Do NOT ratchet (`[[project_friction_budget_baseline_ratchet]]`).
⚠ **One NON-friction cost is recorded here rather than left silent, because it is
real:** the handler now performs a fourth Tier-1 decrypt, costing **+1 audit line per
VPA-bearing account** (0/1/2 per screen load, taking this route from ≤6 to ≤8) on a
deployment-wide advisory lock. ⛔ That is a SERIALIZATION cost, ⛔ not member-visible
friction, so it warrants no row here — but it is the accepted price of cl.2 and it is
⛔ not free.

**Story 8.15 disposition (declaration affirmed, no new row):** the staged fixed-amount
transition on the My Pool card (`apps/mobile/components/active-contribution/ActiveContributionCard.tsx`,
the new pure `amountTransitionCopy.ts` + its test, eight `active_contribution.transition.*` keys in both
locales, `packages/contracts/src/contributions/active-contribution-card.ts`,
`apps/api/src/modules/member-pool/handlers.ts`, `packages/domain/src/pool/fixed-amount*.ts`) introduces
**zero new deliberate friction**:

(1) **It is a read-only LINE, not a step.** It replaces the single un-staged *"From {date}, the
contribution becomes ₹X"* line the card already rendered with one staged line in the same place
(dated / *"from next month"* / *"from the next cycle"* / the first-cycle note). No form, no gate, no tap,
no banner, no forced acknowledgement — the member may read it or not, and the contribute CTA is
untouched. ⚠ It is ⛔ not a live region, so it adds no screen-reader announcement either.

(2) **What it deliberately does NOT add:** ⛔ no announcement banner or push (FR-55's broader-channel
announcement is Story 10.5's News/Blog console), and ⛔ no acknowledgement of a changed amount before the
member can pay. A changed amount is told, ⛔ never gated.

(3) **The handler change NARROWS a failure, it adds none:** a failing transition read now degrades to *no
line* instead of hiding the whole card (8.15 D8) — less member-visible breakage, not more.

Zero gratuitous friction introduced; ledger reviewed, **no new row warranted**. The **page-weight
baseline is unchanged**: every changed member file is in the authenticated mobile app (`apps/mobile`, EAS
build a no-op) + `apps/api`/`packages/contracts`/`packages/domain`/`packages/i18n` (excluded from the
ledger) — the PUBLIC `apps/public` surface the page-weight ceilings bite on is untouched. Do NOT ratchet
(`[[project_friction_budget_baseline_ratchet]]`).

**Story 8.6 disposition (declaration affirmed, no new row):** the Yogdaan Bahi
contribution passbook (`apps/mobile/components/yogdaan-bahi/*`, its dedicated screen
`apps/mobile/app/(contribution)/yogdaan.tsx`, and the home-stack `<YogdaanBahiEntry>`)
is a **read-only member self-view** (FR-12A) — it lists the member's own attested
contributions with a derived status. It introduces **zero deliberate friction**: no
form, no upload, no gate, no forced step, no member-initiated action that the member
must complete. The two interactive affordances are both optional and non-blocking —
the home entry that navigates into the passbook (a nav-tile identical in character to
`<ViewContributorsEntry>`/`<LifeEventsEntry>` already affirmed across Stories 3.9–8.5)
and the per-row Contribution-Note link (an inert seam until Story 8.7 — it renders but
does not gate or force anything). The copy is dignified and never frames contributions
as dues/obligations (enforced by the `microcopy` gate on the `contribution` namespace;
the empty state is "आपका पहला योगदान यहाँ दिखेगा", never "no dues"). Zero deliberate
friction introduced; ledger reviewed, no new row warranted. The **page-weight baseline
is unchanged**: every new/modified file is in the authenticated mobile app (`apps/mobile`,
EAS build a no-op → `member-app-native` stays a no-op) + one member-session-gated
`apps/api` read endpoint + `packages/contracts`/`packages/domain`/`packages/api-client`
(all excluded from the ledger) — it is **NOT a public `apps/public` surface**, so it
does not enter the public page-weight budget the gate has teeth on. Do NOT ratchet
(`[[project_friction_budget_baseline_ratchet]]`).

**Story 8.7 disposition (declaration affirmed, no new row):** the Yogdaan Pratigya
(Contribution Note) PDF — its `apps/mobile/app/(contribution)/note/[id].tsx` screen,
the `lib/save-note.ts` OS handoff, the member-session-gated render endpoint, and the
server-side template — introduces **zero deliberate friction**. The screen is a single
optional CTA that fetches an artifact ABOUT the member and hands it to the OS share
sheet: no form, no upload, no gate, no forced step, and nothing the member must complete
to proceed anywhere else. The Note is generated on demand and persisted nowhere, so
there is no waiting-for-preparation state to pay for either (contrast the Story 3.11
data-export prepare→poll→step-up flow, which IS a declared cost and is stepped-up
deliberately — this endpoint is session-only). The one deliberate constraint is a
per-member RATE LIMIT on the render, which is a cost bound on the server, not friction
on the member: it is unreachable in ordinary use (a member opens a handful of Notes,
not dozens a minute) and it forces nothing when it is not reached. Zero deliberate
friction introduced; ledger reviewed, no new row warranted.

The **page-weight baseline is unchanged**. Every new/modified file lands in the
authenticated mobile app (`apps/mobile`, EAS build a no-op → `member-app-native` stays
a no-op), in `apps/api` behind a member session, or in
`packages/contracts`/`packages/platform-adapters`/`packages/api-client` (all excluded
from the ledger). Note specifically that the ~440 KB of vendored Devanagari font faces
inlined into the rendered PDF are a SERVER-SIDE artifact asset (`apps/api/assets/fonts/`)
that never enters any client bundle or public page. This is **NOT a public `apps/public`
surface**, so it does not enter the public page-weight budget the gate has teeth on. Do
NOT ratchet (`[[project_friction_budget_baseline_ratchet]]`).

**Story 8.8 disposition (declaration affirmed, no new row):** the only `apps/mobile`
file this story touches is `apps/mobile/components/active-contribution/toneGradient.ts`,
and it is a **pure, byte-identical relocation** — the tone-gradient selector (Story
8.2) moved to `packages/contracts/src/alerts/contribution-loop-templates.ts` so the
server-side deadline-reminder sweep (`apps/jobs`) can share the SAME authority the
`<ActiveContributionCard>` uses, and this file became a thin re-export so every
existing mobile call site is unchanged. No new screen, no new form, no new gate, no
new interactive affordance, and no behavioral change to any surface a member sees —
the coherence-invariant test asserts the reminder push a member receives renders in
the identical tone band the card already shows on that day. The story's actual member-
facing deliverable (the cycle-open/deadline-reminder/contribution-confirmed push,
WhatsApp, SMS and Telegram notifications) is a **server-driven OS-level notification**,
not an in-app member-facing form/interaction surface this ledger governs — there is no
new screen, tap target, or step a member completes inside `apps/mobile`/`apps/public`.
Zero deliberate friction introduced; ledger reviewed, no new row warranted. The
**page-weight baseline is unchanged**: every other new/modified file lands in
`apps/jobs`, `apps/api`, `packages/domain`, `packages/contracts`, or `packages/i18n`
(all excluded from the ledger) — it is **NOT a public `apps/public` surface**, so it
does not enter the public page-weight budget the gate has teeth on. Do NOT ratchet
(`[[project_friction_budget_baseline_ratchet]]`).

**Story 8.10 disposition (declaration affirmed, no new row):** this is a `[GOVERNANCE]`
story — a committed policy document, re-authored locale strings, a microcopy tone rule,
and a fence test. It ships **no** migration, schema, endpoint, screen, or data model.
The `apps/mobile` diff is a **single header comment** in
`apps/mobile/components/pool-onboarding/PoolOnboardingTutorial.tsx`, updated because it
quoted the very Screen-3 title this story removed ("If you accidentally pay outside the
system") — a documentation correction with **zero** rendered or behavioural effect. The
member-facing change is entirely **values-only inside an already-affirmed surface**: the
Story 7.10 pool-onboarding tutorial is skippable, non-gating, and member-dismissed, and
its four `screen3.*` i18n **keys are unchanged**, so the tutorial renders the same three
screens with the same controls in the same order — no new step, form, gate, field,
upload, tap target, or interactive affordance, and nothing new a member must complete.
Re-authoring copy to REMOVE a blame frame does not add friction; it removes a cost the
member was already paying. Zero deliberate friction introduced; ledger reviewed, no new
row warranted. The **page-weight baseline is unchanged and must not be touched**: every
other new/modified file lands in `docs/`, `packages/i18n`, `packages/domain` tests,
`scripts/microcopy`, or `microcopy.yaml` (all excluded from the ledger), and
`apps/public` is **not** touched at all — there is no public surface in this diff, so it
does not enter the public page-weight budget the gate has teeth on. Do NOT ratchet
(`[[project_friction_budget_baseline_ratchet]]`).

**Story 8.11 disposition (declaration affirmed, no new row):** this is a `[SURFACE]`
story whose deliverable is *presence + a home + teeth*, not a new member step. It adds
an **escape-hatch** affordance — the already-shipped `<CallHelplineCTA>` — to three
existing `apps/mobile` surfaces (My Pool card, Yogdaan Bahi, Contribution Note screen)
and a printed bilingual helpline line to the Contribution Note **PDF footer**. A
one-tap-to-`tel:` fallback that a member may *ignore* is the definitional opposite of
imposed friction: it introduces **zero** new member step, form, gate, field, upload, or
required interaction — nothing new a member must complete to progress. The component was
also **relocated** (`components/claim/` → `components/common/`) behind a re-export shim,
a pure code-organisation move with zero rendered/behavioural effect (the default label is
byte-identical to the former `claim shell.call_help` string, verified). The **page-weight
baseline is unchanged and must not be touched**: every new/modified file lands in
`apps/mobile`, `apps/api` (the reserved PDF footer + its copy keys only), `packages/i18n`,
`scripts/microcopy`, `microcopy.yaml`, or the governance docs — all excluded from the
ledger — and `apps/public` is **not** touched at all, so nothing enters the public
page-weight budget the gate has teeth on. Zero deliberate friction introduced; ledger
reviewed, no new row warranted. Do NOT ratchet
(`[[project_friction_budget_baseline_ratchet]]`).

**Story 8.12 disposition (declaration affirmed, no new row):** the 90-second-loop
measurement instrument (`apps/mobile/lib/loop-timing.ts` + `loop-timing-session.ts` +
`loop-timing-store.ts` + the debug screen `(contribution)/loop-timing-debug.tsx` + the
four additive boundary marks in `_layout.tsx` / `ActiveContributionCard.tsx` /
`UPIIntentButton.tsx` / `(contribution)/pay.tsx`, plus the off-device aggregation in
`apps/jobs/tests/`) is a **`[GOVERNANCE]` debug-gated measurement instrument**. It
introduces **zero member-facing friction** — every mark is an additive `performance.now()`
read on an existing code path, gated behind `__DEV__` / `EXPO_PUBLIC_LOOP_TIMING` so a
production member build captures nothing and Sushil never sees a stopwatch; the loop's
behavior (intent construction, attest write, switch-account, failure coach, yellow pill) is
byte-for-byte unchanged — nothing new a member must complete to progress. It carries **zero
PII** (numeric durations only). The **page-weight baseline is unchanged and must not be
touched**: all new/modified files land in `apps/mobile` (EAS build is a no-op →
`member-app-native` stays a no-op), `apps/jobs` (tests only), the governance docs, or the
launch-gate roster — all excluded from the ledger — and `apps/public` is **not** touched at
all, so nothing enters the public page-weight budget the gate has teeth on. Zero deliberate
friction introduced; ledger reviewed, no new row warranted. Do NOT ratchet
(`[[project_friction_budget_baseline_ratchet]]`).

**Story 9.1 disposition (declaration affirmed, no new row):** the Nominee Console shell
(`apps/mobile/app/(nominee)/_layout.tsx` + `index.tsx`, `apps/mobile/components/nominee-console/*`,
and the route registration in `apps/mobile/app/_layout.tsx`) — the first Epic-9 surface —
introduces **zero deliberate friction**. It is a **read-only composition**: the console
self-suppresses to `null` unless the signed-in member is already a validated nominee with an
active pool (the 8.3 `ViewContributorsEntry` self-suppress discipline), then renders the
already-affirmed **Story 8.3** `<PoolContributorList>` and **Story 8.11** `<CallHelplineCTA>`
verbatim (no new interaction added to either), plus two `<ComingSoonCard>` placeholders (the
Story 9.3 upload-queue and Story 9.6 `<StatusPill>` seams) and a grey staff-takeover banner —
all three are **non-interactive, no-tap-target `accessibilityRole="summary"` regions**: no
form, no upload, no button, no gate, nothing a member completes. The staff-takeover state is a
server-computed, strictly-neutral "on record" notice (never a countdown or blame frame,
[[project_yogdaan_status_derivation_convention]]) — informational, not friction. The `fursat`
tone invariant (AC2) this story mechanizes exists specifically to keep future changes to this
surface from *acquiring* deliberate friction (gamification, urgency) without a declaration —
consistent with, not contrary to, this disposition. Zero deliberate friction introduced;
ledger reviewed, no new row warranted. The **page-weight baseline is unchanged**: every
new/modified file lands in the authenticated mobile app (`apps/mobile`, EAS build is a no-op →
`member-app-native` stays a no-op), `apps/api` (member-session-gated read only), or
`packages/domain`/`packages/contracts`/`packages/api-client`/`packages/i18n` (all excluded
from the ledger) — it is **NOT a public `apps/public` surface**, so it does not enter the
public page-weight budget the gate has teeth on. Do NOT ratchet
(`[[project_friction_budget_baseline_ratchet]]`).

**Story 9.3 disposition (existing row REALIZED — no new row):** `<BankStatementUpload>`
(`apps/mobile/components/nominee-console/BankStatementUpload.tsx` + `upload-view.ts`) fills
the Story 9.1 upload-queue `<ComingSoonCard>` seam named in the disposition above, plus
touches the sibling `NomineeConsole.tsx` (wiring the real surface in) and `console-resume.ts`
(extending the existing MMKV save-and-resume store with a paused-upload draft, UX-DR50). This
is the SURFACE that realizes the friction **already declared** at ledger row 30: *"Sunita
(nominee bank-statement upload) | facilitator-not-intermediary trust posture | forced"* —
seeded from the UX spec at Story 1.16a, before this surface was built. The upload flow (pick a
bank + a file → parse feedback) is the minimum interaction that row's forced friction already
covers; the "Hum aapke liye padh lenge" staff fallback and the retry path are the friction's
grief-paced *mitigation*, not additional friction (Pattern-4 dignified copy, never a hard
error). Save-and-resume across app restarts (extending the 9.1 `console-resume.ts` shape) is
also friction-*reducing*, not friction-adding: a paused upload survives a restart instead of
forcing the nominee to redo it. No NEW gate, no NEW required field, no urgency theater beyond
what row 30 already named. Zero gratuitous friction introduced; ledger reviewed, no new row
warranted. The **page-weight baseline is unchanged** for the same reason as Story 9.1's
disposition above (authenticated mobile app + `apps/api`/`packages/domain`/`packages/contracts`,
none of which enter the public page-weight budget). Do NOT ratchet
(`[[project_friction_budget_baseline_ratchet]]`).

**Story 9.5 disposition (declaration affirmed, no new row):** the touched surfaces
(`apps/mobile/components/yogdaan-bahi/YogdaanBahi.tsx` + `YogdaanBahiRow.tsx`) add a
**5th passive status tone** (`held` — a trustee-walked-back confirmation, Story 9.4 D1 /
Story 9.8 producer) to the existing 4-tone `STATUS_TONE` map so the exhaustive
`satisfies Record<...>` keeps compiling. This is a **read-only display change**: no new
form, no new required field, no new gate, no new tap/step the member must complete —
the row already renders; it can now additionally render `held` instead of failing to
compile. The polished 5-state `<StatusPill>` copy/icon/ARIA system is Story 9.6, also
not a friction surface (still read-only). Zero deliberate friction introduced; ledger
reviewed, no new row warranted. Page-weight baseline unchanged for the same reason as
Story 9.1/9.3's dispositions above (authenticated mobile app, not the public bundle).
Do NOT ratchet (`[[project_friction_budget_baseline_ratchet]]`).

**Story 9.6 disposition (declaration affirmed, no new row):** the `<StatusPill>` 5-state
design-system component (`packages/ui/src/status-pill/*` — pure presenter, no
`apps/mobile` friction of its own — plus its mobile render `apps/mobile/components/status-pill/StatusPill.tsx`
and the consumer refactors `apps/mobile/components/yogdaan-bahi/YogdaanBahiRow.tsx` +
`sample-data.ts`, `apps/mobile/components/active-contribution/ActiveContributionCard.tsx`,
and `apps/mobile/app/(contribution)/pay.tsx`) is a **pure visual/tone consolidation of
already-affirmed read-only surfaces — it introduces zero NEW interaction**. Every
consumer this story touches already carries its own zero-new-friction disposition above
(`YogdaanBahiRow` — Story 8.6/9.5; `ActiveContributionCard` — Story 8.2/8.4;
`pay.tsx`'s attested confirmation — Story 8.4): this story swaps each surface's
hand-rolled status pill for the one shared `<StatusPill>` component with **no change to
what the member must do to progress** — no new tap, no new field, no new gate, no new
step-up. The `live` announcement prop is a straight carry-forward of the pre-existing
`accessibilityLiveRegion="polite"` behavior on the two attested-confirmation call sites
(`ActiveContributionCard`, `pay.tsx`), not a new interaction. Zero deliberate friction
introduced; ledger reviewed, no new row warranted. The **page-weight baseline is
unchanged**: every new/modified file lands in `packages/ui` (a pure logic package, not
a page-weight-gated build target) or the authenticated mobile app (`apps/mobile`, EAS
build is a no-op → `member-app-native` stays a no-op); `apps/public` is **not** touched
at all, so nothing enters the public page-weight budget the gate has teeth on. Do NOT
ratchet (`[[project_friction_budget_baseline_ratchet]]`).

**Story 9.7 disposition (existing SEED row REALIZED — no new row):** the very FIRST seed
row of this ledger — **"Sushil (member, UTR-mismatch screenshot upload) → Reconciliation
integrity → forced"** — is EXACTLY the friction Story 9.7 now realizes with the real
transport (`<SelfVerifySurface>` + `POST /api/v1/member/self-verify/screenshot`). This is
the same "existing row REALIZED" pattern as Story 6.5 (death-cert upload) and Story 9.3
(bank-statement upload): the surface named at declaration time gets its real backing, and
every friction-earning-its-place property the seed row implies is preserved. The upload is
**mandatory ONLY on an unresolved mismatch** (or the explicit FR-32 "Trouble with UTR?"
fallback) — there is **no happy-path screenshot door** (the endpoint 4xxs a no-mismatch,
no-fallback upload), so the friction lands exactly where it protects Reconciliation
integrity and nowhere else. The `payer` (Sushil, the yellow/red-stuck member) and the
`protects` subsystem (Reconciliation integrity) match the seed row verbatim; the
`event_type` stays `forced` (a stuck member must act to recover). Everything else on the
surface **removes** friction: dignified Pattern-4 empathy copy (never "Error/Failed"), a
one-tap photo-or-PDF picker, an always-reachable helpline, and a fail-soft upload (a
storage outage is a dignified 503-retry, never a hard error). **PII discipline:** no PII in
the object key (opaque `pariwar/<id>/pool/<id>/<uuid>`), the event payload (ids + a machine
reason-code + contentType + a timestamp — never the bytes, a UTR, or free text), or the
audit context (a machine reason token only). Zero gratuitous friction introduced; ledger
reviewed, **the existing seed row covers it — no new row warranted**. The **page-weight
baseline is unchanged**: every new/modified file lands in the authenticated mobile app
(`apps/mobile`, EAS build is a no-op → `member-app-native` stays a no-op),
`apps/api`/`packages/*` (not page-weight-gated build targets); `apps/public` is **not**
touched at all. Do NOT ratchet (`[[project_friction_budget_baseline_ratchet]]`).

**Story 9.8 disposition (NEW row — the trustee reconciliation-review decision gate):** the
reconciliation review queue (`apps/admin/src/routes/ReconciliationReviewRoute.tsx` +
`apps/api/src/modules/reconciliation-review/*`) imposes **deliberate forced friction on the
TRUSTEE / reconciliation reviewer**: every confirm / reject / facilitate-recovery / reverse
requires a **step-up OTP** (bound to its own action context — an elevation for confirm never
satisfies reject) **plus a structured reason-code** (bounded machine tokens, rationale
required on `other` / reject / reverse). This protects the two load-bearing invariants —
**canonical financial truth** (`contribution.confirmed` stays the sole green authority; the
manual confirm names the reconciled deposit, so green = confirmed money, Story 9.5) and
**reconciliation integrity** (facilitate-recovery is outcome-inert — no silent remap, Story
7.6) — so it is declared as the new `forced` row above (distinct from row 29's over-payment
_judgment_: this is the per-case adjudication step-up gate). The friction earns its place: it
is the deliberate speed-bump before an irreversible-feeling financial verdict, mirroring the
6.11 verifier-decision + R9 step-up governance posture. **The page-weight baseline is
unchanged** — this is a **Tier-2 admin surface** (`apps/admin`, not a page-weight-gated build
target) + `apps/api`/`packages/*`; `apps/public`/`apps/mobile` are **not** touched. Do NOT
ratchet (`[[project_friction_budget_baseline_ratchet]]`). **PII discipline:** no PII in the
event payloads (ids + machine reason-code + attesting actor ids + a timestamp), the audit
context (case_key + pool_id + member_id + reason_code — never rationale/UTR-in-the-clear), or
the object keys.

**Story 9.9 disposition (NEW row — the equal-choice account-selection step; existing 6.8 row rationale REFRAMED):** the donor-facing nominee-accounts read + pay-screen rework (`apps/api/src/modules/payment/handlers.ts` `nomineeAccounts`; `apps/mobile/app/(contribution)/pay.tsx`) evolves Story 8.13's "default account #1 + optional Switch account" into "two EQUAL choices, no default." Friction analysis:

(1) **The account-choice list — NEW forced friction when a claim has two accounts.** Story 8.13 auto-picked account #1 and offered switching as a purely *optional*, self-suppressing affordance (already declared zero-new-friction in that story's disposition). Story 9.9 removes the default: when a claim has two nominee accounts, the donor now MUST tap a bank-name option before a payment intent is even built — there is no auto-selected happy path. This is genuinely new, deliberate friction, so it is declared as the NEW `forced` row above. It earns its place: an opaque server-side "#1" pick risked a donor paying an account they didn't consciously choose (with no correctness signal at stake — see item (2)); an explicit choice + a nominee-NAME-match confirmation panel closes that gap. When the claim has only ONE account, the choice is auto-selected and this friction is entirely absent (zero-friction happy path preserved for the common case).

(2) **The banking-info confirmation panel + choose-other/retry-same on failure — friction-REDUCING, not imposed.** Showing the chosen account's nominee name + bank + account#/IFSC before paying is a *correctness* affordance (name-match confidence), not an added step — the donor was always going to see SOME confirmation before the UPI hand-off (Story 8.4's amount display, unchanged). The choose-other/retry-same failure paths *replace* Story 8.13's "Switch account" button with equivalent affordances — no new interaction class, same one-tap character already affirmed.

(3) **The Story 6.8 row's rationale is REFRAMED, not the friction itself.** This story's own scope-lock explicitly DISCARDS the "RBI ₹1 lakh per-payee-per-day receiving cap" rationale that originally justified the claim-time SECOND bank account (Story 6.8's disposition above). The nominee still provides two accounts (that forced friction is unchanged) but the reason has moved from regulatory-cap-workaround to donor-choice/multi-channel-resilience — the existing ledger row's `protects` column is updated above so no ledger artifact contradicts the equal-choice framing (the same consistency-pass discipline this story applied to `packages/domain/src/schema/claim_nominee_bank_accounts.ts` / `nominee-bank-read.ts`).

The **page-weight baseline is unchanged**: all touched files are in the authenticated mobile app (`apps/mobile`, EAS build is a no-op → `member-app-native` stays a no-op) + `apps/api`/`packages/*` (excluded from the ledger); the page-weight ceilings the gate has teeth on cover the PUBLIC `apps/public` Astro surface, which this story does not touch.

**Story 9.11 disposition (existing Story 9.7 row REALIZED further — no new row):** `<SelfVerifySurface>` (`apps/mobile/components/self-verify/SelfVerifySurface.tsx`) gains an over-payment-specific empathy-copy variant (`amount_mismatch_over.*`) rendered when the member's mismatch direction is `over` — the surface (and the underlying Story 9.7 screenshot-upload friction it hosts) is otherwise unchanged: **no new tap, no new field, no new gate, no new step-up, no new mismatch reason, no new screen.** The member still sees exactly the same `<StatusPill status="red">` + explanation-copy + upload affordance the Story 9.7 row already declares (`payer` = Sushil, the red-stuck member; `protects` = Reconciliation integrity; `event_type` = `forced`) — 9.11 only swaps *which* dignified copy string renders, so an over-payment reads "you paid ₹X more…the trust will help recover the difference" instead of the generic amount-mismatch copy. Zero new interaction, zero new friction; ledger reviewed, the existing Story 9.7 row covers it — no new row warranted. The **page-weight baseline is unchanged**: the touched files (`apps/mobile/components/self-verify/SelfVerifySurface.tsx`, its test, + the i18n locale JSON) are in the authenticated mobile app (EAS build is a no-op) and `packages/i18n`/`packages/domain`/`packages/contracts`/`apps/api`/`apps/jobs` (not page-weight-gated build targets); `apps/public` is **not** touched. Do NOT ratchet (`[[project_friction_budget_baseline_ratchet]]`).

**Story 9.12 disposition (existing Story 8.2 row REALIZED further — no new row):** the My Pool card's confirmed-only progress meter (`apps/mobile/components/active-contribution/ActiveContributionCard.tsx`) is unchanged in character — still a **read-only, conditionally-rendered, ambient-status** element (the 8.2 disposition above). This story hoists the meter-percentage math and adds one **additive display line** (amount raised, `confirmedCount × fixedAmount`) by routing both through a new shared `packages/ui` presenter (`derivePoolProgressCardViewModel`) instead of the inline computation; the code-review pass also wired the presenter's meter-fill colour role and label i18n keys through the render layer and wrapped the presenter call in a fail-soft `try/catch` (self-suppress on a corrupt/impossible read, matching the 8.2 AC1 posture) — none of this changes what the member sees or does. **No new tap, no new field, no new gate, no new step-up, no new interaction.** The one interactive element remains the 8.2 contribute CTA, untouched. Zero new friction; ledger reviewed, no new row warranted. The **page-weight baseline is unchanged**: the touched files (`ActiveContributionCard.tsx`, its source-scan test, the new `packages/ui/src/pool-progress/*` presenter + tests, `packages/i18n` locale JSON) are in the authenticated mobile app (EAS build is a no-op) and `packages/ui`/`packages/i18n` (not page-weight-gated build targets); `apps/public` is **not** touched. Do NOT ratchet (`[[project_friction_budget_baseline_ratchet]]`).

**Story 10.2 disposition (NEW row — optional support-request friction):** the member-app helpdesk filing surface (`apps/mobile/app/(helpdesk)/{index,new,[ticketId],_layout}.tsx`, `apps/mobile/components/helpdesk/useHelpdeskQueries.ts`, `apps/mobile/lib/{helpdesk-api,helpdesk-draft,helpdesk-i18n,turnstile}.ts`) is a wholly new member surface: "Ask for help" → pick a category (+ an optional subcategory when the in-force policy defines one) → a short subject + description → optional photo/PDF attachments → send. Friction analysis:

(1) **The filing form itself — NEW, but `optional` not `forced`.** Nothing else in the app routes the member through this screen — they arrive only by deliberately tapping "Ask for help." The required fields (category, subject, body) are the minimum interaction inherent to "describe what you need help with"; attachments are fully optional. This is the same category as the WhatsApp/Telegram opt-in rows above (member-initiated, protects a stated goal, no other flow is gated behind it) — not a `forced` gate like the step-up-OTP or mandatory-upload rows, so it is declared `optional`.

(2) **Turnstile bot-gate — invisible to the member today, so no additional row.** The create route enforces `deps.turnstile.verify(...)` server-side (FR-88), but the mobile app has no Turnstile WIDGET yet (`lib/turnstile.ts` sends a placeholder token; the RN challenge screen is a documented forward commitment) — so today this imposes zero additional member-visible friction (no extra tap, no extra screen). When the real widget lands, it rides the SAME filing-form row declared here, not a new one — a captcha challenge is part of the cost of submitting the form, not a separate friction surface.

(3) **Dignified, no-time-pressure design — friction-reducing, not imposed.** UX-DR55 governs the copy (no jargon, no urgency theater); the draft auto-saves to MMKV so the member never loses typed text across app restarts; a failed submit is a dignified retry, never a hard error. None of this adds friction beyond the base form.

(4) **The inbox + detail screens (`index.tsx`, `[ticketId].tsx`) — read-only, zero forced friction.** Viewing existing tickets, their routing target/SLA, and the read-only reply thread is a pure GET with no gate, upload, or coercive decision — the same category as the read-only status screens already affirmed elsewhere in this ledger (e.g. Story 3.13's membership status).

The **page-weight baseline is unchanged**: every touched file is in the authenticated mobile app (`apps/mobile`, EAS build is a no-op → `member-app-native` stays a no-op) or `packages/i18n`/`packages/contracts`/`packages/domain`/`apps/api`/`packages/platform-adapters` (not page-weight-gated build targets); `apps/public` is **not** touched. Do NOT ratchet (`[[project_friction_budget_baseline_ratchet]]`).

**Story 10.3 disposition (existing Story 10.2 row REALIZED further — no new row):** the operator call-to-ticket surface adds an **admin-only** console (`apps/admin/src/modules/helpdesk/*`, `apps/admin/src/routes/HelpdeskOperatorRoute.tsx`) that is entirely out of this ledger's scope (admin is not a member-facing or page-weight-gated surface, per the Story 6.13/6.14 precedent above). The two `apps/mobile` files this story touches — `app/(helpdesk)/[ticketId].tsx` and `index.tsx` — add a **read-only** "We filed this for you — Operator [Name]" header (detail screen) and a matching inbox badge, rendered when `created_via === 'helpline_call'`. Same category as the Story 10.2 disposition item (4) already declared above ("the inbox + detail screens — read-only, zero forced friction... a pure GET with no gate, upload, or coercive decision"): there is no new tap, field, gate, or step-up — the member does nothing differently whether or not the header renders, and the tickets it decorates were filed by an operator on the member's behalf in the first place (the member never even reaches the create form for these). Zero new friction; ledger reviewed, no new row warranted — the existing Story 10.2 `optional` row (member-filed tickets) is untouched and the read-only reads it also covers extend naturally to operator-filed ones. The **page-weight baseline is unchanged**: the two touched `apps/mobile` files (EAS build is a no-op → `member-app-native` stays a no-op) plus `packages/contracts`/`packages/i18n`/`apps/api` (not page-weight-gated); `apps/public` is **not** touched. Do NOT ratchet (`[[project_friction_budget_baseline_ratchet]]`).

**Story 10.4 disposition (existing Story 10.2 row REALIZED further — no new row):** the admin responder console (`apps/admin/src/modules/helpdesk/*`, `apps/api/src/modules/helpdesk/*`, `@twt/domain`/`@twt/contracts`/`@twt/events`/`apps/jobs`) is entirely out of this ledger's scope, per the Story 10.3/6.13/6.14 precedent (admin is not a member-facing or page-weight-gated surface). The two touched `apps/mobile` surfaces are the member's half of the reply round-trip:

(1) **The reply composer (`app/(helpdesk)/[ticketId].tsx`) — a necessary continuation of the already-declared support-request conversation, not NEW gratuitous friction.** The `TextArea` + submit renders ONLY when `current_state === 'awaiting_member'` — i.e. only after the member has already filed a ticket (the Story 10.2 `optional` row) AND a responder has explicitly asked a follow-up question. Typing and sending that reply is the minimum interaction "continue the conversation you started" requires — the same category as the Story 10.2 filing form itself, not a separate imposed gate: there is no OTP/step-up, no upload requirement, no additional consent, and the message is simply length-bounded (`HELPDESK_REPLY_MAX`, dignified Pattern-4 copy). Declining to reply carries no forced penalty beyond the ticket remaining in `awaiting_member` (the member's own choice not to continue, same as leaving any support thread unanswered) — it does not block any other app flow. So this rides the EXISTING Story 10.2 `optional` row rather than warranting a new one.

(2) **`useHelpdeskQueries.ts` (the reply mutation hook) — invisible plumbing, not a friction surface itself.** Wiring `useHelpdeskReplyMutation` to `POST …/member/helpdesk/tickets/:ticketId/reply` is the same category as the Story 6.2/6.12 treatment of `claim-steps.ts`/`filed-claim.ts` — data-fetch/mutation wiring, not a member-facing interaction on its own.

(3) **`tests/unit/helpdesk-screens-render.test.ts` — test scaffolding, not a friction surface.**

Zero new gratuitous friction introduced; ledger reviewed, no new row warranted — the existing Story 10.2 `optional` row covers the reply composer as the natural continuation of the same member-initiated support conversation. The **page-weight baseline is unchanged**: the touched `apps/mobile` files (EAS build is a no-op → `member-app-native` stays a no-op) plus `packages/i18n`/`packages/contracts`/`packages/domain`/`apps/api`/`apps/jobs`/`packages/events` (not page-weight-gated build targets); `apps/public` is **not** touched. Do NOT ratchet (`[[project_friction_budget_baseline_ratchet]]`).

**Story 10.5 disposition (declaration affirmed, no new row):** the News/Blog admin authoring console
(`apps/admin/src/modules/news-blog/*`, `apps/admin/src/routes/NewsRoute.tsx`) is entirely out of this
ledger's scope, per the Story 6.13/6.14/10.3/10.4 precedent (admin is not a member-facing or
page-weight-gated surface). The one member-facing surface this story touches is the **public** blog
render (`apps/public/src/pages/blog.astro` + `apps/public/src/pages/blog/[postId].astro`) — a
bilingual, **unauthenticated, read-only** list + detail page reading `listPublishedPublicPosts` /
`getPublishedPublicPost` via the established `getDb`/`withPublicScope` RLS-scoped read pattern
(`apps/public/src/lib/db.server.ts`, Story 2.5) already used by `terms.astro`/`niyamavali.astro`. This
is the exact category the **Story 2.5 disposition** above already affirmed zero-friction for ("the
`apps/public` Astro SSR shell... is read-only — no forms, no upload, no member-initiated action... zero
deliberate friction"): there is no form, no upload, no login, no consent gate, and no member-initiated
action beyond ordinary page navigation (the "← News" back-link is a plain in-page anchor, the same
character as the Story 2.5 lang-toggle already affirmed as a non-friction server roundtrip). Zero
gratuitous friction introduced; ledger reviewed, no new row warranted. **Unlike most prior admin/mobile
dispositions above, this story DOES touch the page-weight-gated `apps/public` Astro surface** — but
adds two new, lightweight, server-rendered pages (no client JS bundle: `apps/public`'s build output
`page-weight.json` still reports `js_bundle_bytes: 0`) well under any existing ceiling, so the
**best-ever baseline is left put** (`[[project_friction_budget_baseline_ratchet]]`: an in-PR baseline
only ever *decreases*; a new surface that stays under the ceiling does not raise it).

**Story 10.9 disposition (declaration affirmed, no new row):** the Banner/Popup member surface
(`apps/mobile/components/banners/{BannerHost.tsx,copy.ts,useMemberBannersQuery.ts}`,
`apps/mobile/lib/banner-api.ts`, its mount in `apps/mobile/app/(tabs)/_layout.tsx`) introduces
**zero deliberate friction**:

(1) **The banner strip + popup content itself — admin-authored, read-only, self-suppressing.**
`<BannerHost>` renders on no session, a loading/failed read, or nothing visible (fail-soft, the
Story 8.2/8.3 posture); it never blocks navigation or any other feature. The "no member trapped"
invariant (AC4, enforced by BOTH a domain 422 and a DB CHECK) makes this structural, not just a
design intent: a popup is ALWAYS dismissible, and a non-dismissible `banner` strip never covers or
gates the rest of the surface underneath it (Pattern 9 — a blocking *system state* notice, not a
blocking *interaction*). The member is never asked to decide, upload, or pay anything.

(2) **The dismiss tap — friction-REDUCING, not imposed, the same class as the Story 7.10
Skip-confirm / `<SaveAndResumeAffordance>`/`<CallHelplineCTA>` affordances already affirmed.** A
single, optional, ≥44pt tap removes the banner/popup and durably suppresses it (server-side,
AC3) — it exists so the member need not see the same notice again, which *lowers* the friction of
subsequent app use rather than raising the cost of the current one. `display_once_per_member`'s
automatic `shown` report is invisible plumbing, not a member interaction at all.

Zero gratuitous friction introduced; ledger reviewed, no new row warranted. The **page-weight
baseline is unchanged**: all touched files are in the authenticated mobile app (`apps/mobile`, EAS
build is a no-op → `member-app-native` stays a no-op); the page-weight ceilings the gate has teeth
on cover the PUBLIC `apps/public` Astro surface, which this story does not touch (the
`<NoticeboardStrip>` public consumer of this same data is Story 11a.5's job, per the epic AC — not
built here).

**Story 10.10 second-review disposition (declaration affirmed, no new row):** the member
moderation-notice surface (`apps/mobile/app/(membership)/index.tsx`, plus its presenter carrier
`packages/ui/src/member-status/{presenter,view-model}.ts`) introduces **zero deliberate friction**
— and the change is friction-REDUCING in the sense that matters most on this surface.

(1) **The moderation notice is read-only prose, not an interaction.** The membership-status screen
gains one `<Text>` line rendering `vm.moderationNotice` — the reason a suspension or termination is
in force, in full prose, naming the reason-code LABEL (never the raw code, per
`ux-design-specification.md:1896`). The member is not asked to decide, confirm, upload, pay, or
acknowledge anything. Nothing is gated behind it and nothing blocks navigation. The appeal CTA
alongside it already existed and is unchanged.

(2) **This REMOVES friction rather than adding it — it is the fix for a surface that was
withholding the one fact the member needed.** Before this change the panel showed a bare "Under
review" / "Membership ended" headline plus an appeal button, and never said WHY: the explanation
was attached to a panel section both render layers filter out, so it reached nobody. A member who
must work out their own standing by contacting the helpline is paying the highest friction this
system can impose on them (UX Stance #5 — dignified, non-punitive, no soft misinformation). Telling
them plainly, in place, is the removal of that cost. This is the same class as the Story 10.9
dismiss tap and the Story 7.10 Skip-confirm affordance: member-serving, not member-taxing.

(3) **An empty red "Special flags" section was also removed.** A moderation-only flag set used to
open a titled, red, contentless box — a visible alarm with no information in it, which reads as
"something is wrong that we won't tell you about". `visible` now keys on whether there is a detail
line to show, so the box no longer appears. Strictly less noise for the member.

Zero gratuitous friction introduced; ledger reviewed, **no new row warranted**. The **page-weight
baseline is unchanged**: the touched member surface is in the authenticated mobile app
(`apps/mobile`, EAS build is a no-op → `member-app-native` stays a no-op), and the page-weight
ceilings the gate has teeth on cover the PUBLIC `apps/public` Astro surface, which this change does
not touch. The admin-side files in the same commit (`apps/admin/**`) are a STAFF surface and are
outside the member friction budget by construction.

**Story 10.16 disposition (declaration affirmed, no new row):** the
contribution-during-suspension disclosure (`apps/mobile/app/(contribution)/pay.tsx`,
`apps/mobile/components/active-contribution/SuspensionDisclosure.tsx`, the pure
`@twt/ui` derivation in `packages/ui/src/contribution-disclosure/`, and the
`apps/mobile/tests/unit/pay-screen-disclosure-render.test.ts` render fence)
introduces **zero deliberate friction** — and, like the Story 10.10 moderation
notice, the change is friction-REDUCING in the sense that matters most here.

(1) **The disclosure is read-only prose, not an interaction.** It renders above the
already-declared pay affordances (the Story 8.4 UPI Intent / manual-transfer flow)
on the account-choice and chosen-account branches, saying what the payment DOES
(counts toward restoring standing), what it does NOT buy (no beneficiary
entitlement for a death during the suspension period), and the honest state of the
restoration count (AC4's `package_unavailable`, never a fabricated number). The
member is not asked to decide, confirm, tap through, upload, or acknowledge
anything to proceed — the existing pay flow underneath is entirely unchanged and
un-gated by this read (fail-soft: a loading or errored validity read renders the
screen exactly as it does today, per Task 3). No new step, no new tap, no new form.

(2) **This is the fix for a surface that was about to withhold the one fact a
suspended member needs before paying** — the same class of correction as the Story
10.10 disposition: before this story, Story 10.17 would put a suspended member back
on the donor roster with no explanation of what their payment does and does not
buy. A member asked for money under a misapprehension about their own coverage is
paying the highest-cost, least-visible friction this system can impose (UX Stance
#5 — dignified, non-punitive, no soft misinformation). Telling them plainly, before
they act, is friction removed, not added — this is precisely why the story is a
`[GATE]` on 10.17 rather than an optional follow-up.

(3) **`<CallHelplineCTA>` on the honest-absence arm — reuse of an existing
friction-REMOVING affordance**, the same one-tap escape-to-live-help already
affirmed under the Story 6.2/6.12 dispositions, not a new friction surface.

Zero gratuitous friction introduced; ledger reviewed, no new row warranted. The
**page-weight baseline is unchanged**: all touched/new files are in the
authenticated mobile app (`apps/mobile`, EAS build is a no-op →
`member-app-native` stays a no-op); the page-weight ceilings the gate has teeth on
cover the PUBLIC `apps/public` Astro surface, which this story does not touch. This
story owns no state (no table, no migration, no event, no route, no contract
change, no OpenAPI regen, `PERMISSION_CATALOG_VERSION` stays 28) — the friction
budget's declaration facet is the only ledger this change touches.

**Story 10.25 disposition (declaration affirmed, no new row):** the R7(A)
restoration-accounting story touches the SAME disclosure surface the Story 10.16
disposition above already covers (`apps/mobile/components/active-contribution/SuspensionDisclosure.tsx`,
`apps/mobile/tests/unit/pay-screen-disclosure-render.test.ts`) — it introduces
**zero new friction**, only honest content within the arms that surface already
declared.

(1) **The `ok` arm goes from structurally unreachable to real** — Story 10.24 left
`restorationPackage` unable to reach `{status: 'ok', remaining, required}` because
nothing yet supplied `contribution.r7a_restorations_used` or the applied clause's
`consecutive_required`. Story 10.25 supplies both, so the arm now renders real
numbers instead of never firing. This is the SAME read-only prose position Story
10.16 declared (AC1(c)) — no new tap, form, or step, and the pay flow underneath
remains entirely un-gated by it (D5/fail-soft, unchanged).

(2) **The `no_consecutive_requirement` arm (D4) is a THIRD honest-absence state**,
added so a member whose applied R7 clause is NOT measured in consecutive
contributions (R7(D)/(E)/(F)) is told the true thing instead of being silently
folded into `package_unavailable`'s "we cannot yet tell you." Still prose, still
paired with the pre-existing `<CallHelplineCTA>` affordance (Story 6.2/6.12), still
zero interaction demanded of the member.

(3) **Code-review pass (2026-08-06):** the two-arm ternary selecting between
`no_consecutive_requirement` and `package_unavailable` copy keys was replaced with
an exhaustive `switch` (a `never`-typed default) for compile-time safety against a
future fourth arm — a type-level refactor with byte-identical rendered output; the
render-fence test (`pay-screen-disclosure-render.test.ts`) is unchanged in intent
and still green.

Zero gratuitous friction introduced; ledger reviewed, no new row warranted. Page-weight
baseline unchanged (mobile EAS build stays a no-op; the public Astro surface is
untouched). This story owns the sixth producer fact and no new state beyond it —
the declaration facet is the only friction ledger this change touches.

**Story 10.26 disposition (NEW row — optional personal-event-assertion friction; gate corrected 2026-08-06):**
the personal-event assertion surface (`apps/mobile/app/(membership)/index.tsx`,
`apps/mobile/components/member-status/{PersonalEventAssertion.tsx,usePersonalEventAssertion.ts}`,
`apps/mobile/lib/personal-event-api.ts`) is a wholly new member surface: an entry
button on the member's own status panel → a bounded 6-value picker (bereavement /
illness / caregiving / displacement / financial_hardship / other, no free text,
D3) → a mandatory pre-submit disclosure stating the Niyamavali's answer → submit.
⚠ This declaration was missing from the story's own commits and is added by the
code review as one of its patches — the gate's AC-4 check was not run to
completion during dev (it silently no-ops when `origin/main` isn't resolvable
locally, per the check's own "push event or no origin/main" branch), so the gap
went undetected until the pre-push hook ran `friction:check` for real. Friction
analysis:

(1) **The affordance itself — NEW, but `optional` not `forced`.** Nothing else in
the app routes the member through this flow — they arrive only by deliberately
tapping "record that a personal event affected my ability to contribute." Same
category as the Story 10.2 helpdesk-filing row and the WhatsApp/Telegram opt-in
rows: member-initiated, no other flow is gated behind it.

(2) **The pre-submit disclosure is the deliberate part.** Unlike Story 10.16's
read-only pay-screen prose (which sits ABOVE an already-existing flow and asks
nothing of the member), this disclosure sits INSIDE a flow the member chose to
enter and — per AC7 — is rendered unconditionally, not collapsible, specifically
so the member cannot complete the flow without having been told it changes
nothing. That is the deliberate non-effortless step this row declares: reading
the Niyamavali's answer is not optional once the member has opened the form,
even though opening the form in the first place is.

(3) **No free text, no upload, no file — the minimum interaction inherent to
"pick which kind of personal event."** D3 forecloses a text box entirely (Tier-1
PII in an append-only, unredactable `events_log` with nothing designed to read
it), so the friction here is bounded to one tap on one of six options plus one
confirm — smaller than the helpdesk row it is modeled on.

(4) **Dignified, no dark pattern.** The consequence is disclosed BEFORE the
member commits, not after (AC7) — naming it only in a post-submit confirmation
would be a dark pattern (the member has already spent the effort). A link to the
Helpdesk is offered for anything the member actually needs a human for, rather
than simulating a reviewer here (D3).

The **page-weight baseline is unchanged**: every touched file is in the
authenticated mobile app (`apps/mobile`, EAS build is a no-op →
`member-app-native` stays a no-op) or `packages/i18n`/`packages/contracts`
(not page-weight-gated build targets); `apps/public` is **not** touched. Do NOT
ratchet (`[[project_friction_budget_baseline_ratchet]]`).

**Story 10.12 disposition (declaration affirmed, no new row):** the per-Pariwar custom-fields
substrate (`packages/domain/src/custom-fields/`, `packages/contracts/src/custom-fields/`,
`apps/api/src/modules/custom-fields/`, `apps/admin/src/modules/custom-fields/`, migrations 0095/0096)
introduces **zero member-facing friction**, for a reason stronger than "the change is small": **there
is no member surface at all.**

(1) **Nothing member-facing was built, deliberately.** AC8 refuses to ship a member-facing dynamic
form renderer: the UX specification has no form-builder, field-definition or per-Pariwar settings
grammar anywhere, and §11 confines per-Pariwar variation to the token / surface-label / copy layers
while calling component grammar "tenant-invariant" (`ux-design-specification.md:2254-2262`, `:2465`).
Building one here would mean inventing UX inside an implementation story. Custom-field VALUES are
written through the API only in v1 (a gated deferral + ESCALATION 5). No member ever sees a
custom-field input in this story — so there is no interaction to tax.

(2) **The one UI that ships is a STAFF surface, outside the member friction budget by construction.**
`/p/$pariwarId/custom-fields` is an admin console page behind `requireAdminSession` +
`pariwar.manage_custom_fields`. It is English-primary per `ux-design-specification.md:2379`, and the
admin-side files in this commit (`apps/admin/**`) are staff-facing, exactly as the Story 10.10
disposition records for its own admin half.

(3) **The page-weight baseline is unchanged.** The page-weight ceilings the gate has teeth on cover
the PUBLIC `apps/public` Astro surface; this story does not touch it. `apps/mobile` is untouched
entirely (EAS build is a no-op → `member-app-native` stays a no-op).

(4) ⚠ **One forward-looking friction commitment, made now while it is free.** Both `label_en` and
`label_hi` are REQUIRED on every definition, enforced at the validator, at the contract and at the DB
CHECK — even though **no member surface renders them today**. That is deliberate rather than
zealous: freeze-table row 10 (`epics.md:526`) requires every member-visible string to carry Hindi
parity; `packages/i18n/per-pariwar/` is a BUILD-TIME strings directory a runtime-authored label can
never reach; and a label authored English-only today becomes an **un-backfillable** parity violation
the moment a renderer lands [[feedback_record_unattested_no_backfill]]. Requiring both now costs a
Pariwar admin one extra field; requiring it later costs a member a screen they cannot read. The
admin form states the reason in the tone-guide register rather than as a validation scold (AC9).

Zero gratuitous friction introduced; ledger reviewed, **no new row warranted**.

⚠ **Declared deliberately, not read off a vacuous pass** [[project_friction_budget_baseline_ratchet]]:
AC-4 diffs COMMITTED history, so `pnpm friction:check` passes trivially until this work is committed.
The green result at authoring time is not evidence of anything, and this disposition is the actual
assessment.

**Story 5.12 disposition (no new row — the WhatsApp opt-in screen's words and its always-present withdraw control; ⛔ no row
retired):** the member-facing changes are `apps/mobile/app/(settings)/notifications.tsx` and the `waNotifications.*` copy in
`packages/i18n/locales/{en,hi}/common.json`. The payer is the member who said "yes" to WhatsApp. What it protects is
`2026-10-19-364`'s conditions 1 and 2 (Trustee-ratified, option A): a yes now lasts until the member takes it back, so (1) the
screen never tells a member their yes "expired" — `expired_*` are deleted and a request never confirmed reads *"WhatsApp
notifications are not on"* — and the ACTIVE line now says how long the yes lasts and how to stop it (*"…until you turn them off
here or reply STOP on WhatsApp"*); (2) the withdraw control ("Turn off WhatsApp notifications") renders for EVERY standing yes —
it is ⛔ conditioned on Meta's window. Both REMOVE friction (an exit that is always there; ⛔ untrue words); neither adds a step,
a form or a gate. The screen's endless re-fetch (F13a) is also fixed — a load cost the member paid on every render, ⛔ a friction
row. Story 5.4's row (`member (opting in to WhatsApp notifications) → explicit consent provenance (AC4) → optional`) STANDS
unchanged: opting in still takes the same one deliberate WhatsApp message. Zero gratuitous friction introduced; ledger reviewed,
no new row warranted. The **page-weight baseline is unchanged** (authenticated `apps/mobile` only — `member-app-native` stays a
no-op). ⚠ The new Hindi is a DRAFT until roster Row 37 (`wa-opt-in-lasting-yes-hindi-reviewed`) closes — a go-live record, ⛔
a friction one.

## How to declare (attribution-on-change — AC-4)

When a PR's diff touches a **member-facing form/interaction surface**
(`apps/mobile/**`, or `apps/public/**` once it renders member-facing forms at
Story 2.5+ — admin / api / jobs / infra / docs are excluded), the gate requires
this file to be touched too: add a row (or affirm an existing one) declaring the
friction's `payer` + `protects` + `event_type`. A member-facing diff with **no**
change to this ledger fails with the "declare payer + protects + event_type"
message.

Structural rules the gate enforces on every row: all three keys present;
`event_type ∈ {forced, optional}`.

## Bootstrapping / no-op semantics (AC-2, AC-6)

The gate ships **before** the surfaces it ultimately governs — the
"no-op until populated" pattern shared with sibling Stories 1.16b/c/d.

- **Metric facet (`friction-budget.yaml`)** — there is no member-facing JS build
  output in `pnpm turbo run build` yet: `apps/public` is a `tsc` stub (the Astro
  SSR shell lands at Story 2.5, AR-48) and `apps/mobile`'s `build` is an
  intentional EAS no-op. So each surface is a **graceful no-op (passes) until its
  `manifest` path exists**, then enforces surface-by-surface as build outputs
  land. `baseline` values stay `null` until a surface is first measured.
- **Declaration facet (this file)** — **path-triggered** and therefore naturally
  **dormant** until a member-facing app path changes. It is live the moment such
  a path is touched; the seed rows above keep the ledger structurally valid so
  the gate is green by construction on the PR that introduces it.
- **Live critical-render-path timing — explicitly deferred (AC-6).** The
  canonical device is a **3GB Android** (architecture line 34). Live / emulated
  CRP timing needs a device farm or CPU-throttled-Lighthouse harness, none of
  which exists in CI. The statically measurable proxies (bundle bytes +
  page-weight) ship now; live-device timing is recorded as _"Resolved via
  explicit deferral"_ with a trigger in `deferred-work.md` — **not** silently
  dropped.

**Story 10.27 disposition (declaration affirmed — NO new row):** the member
missed-cycle section (`apps/mobile/components/yogdaan-bahi/{MissedCycleSection.tsx,YogdaanBahi.tsx,missed-cycles.ts}`,
plus the two `apps/mobile/components/member-status/*` files this story widens) is
**read-only**. It lists assigned-and-closed cycles for which the record holds no
matched contribution, and it asks the member for **nothing**: no form, no upload,
no gate, no step-up, no decision, no confirmation. Nothing else in the app is
gated behind it and no existing flow gains a step. Friction analysis:

(1) **The section itself introduces ZERO deliberate friction.** Same category as
the Story 10.3 disposition's read-only inbox/detail reads and the Story 10.16
read-only pay-screen prose: the member does nothing differently whether or not
the section renders. It is information about their own record, shown on a screen
they already opened. Indeed the section is **absent** — not empty — when there is
nothing to show, so a member with no missed cycles sees no change at all.

(2) **The one affordance inside it is ALREADY DECLARED, and is not widened.** Each
entry mounts the shipped Story 10.26 `<PersonalEventAssertion>` — the row above
("member (asserting a personal event affected a contribution — a bounded 6-value
picker, no free text)", `optional`) covers it exactly, including its mandatory
pre-submit disclosure. This story **populates** the assertion's already-optional
`cycleRef` provenance field; it adds no field the member fills, no step, and no
new decision. Per-row instantiation changes WHERE the same affordance is
reachable, not WHAT it costs the member — and reaching it from the cycle it
concerns is strictly *less* effort than the prior route (find the cycle, then
find the assertion on a different screen). ⚠ A friction row declares a cost the
member pays; a second row for the same picker would double-count it.

(3) **Nothing is pushed.** Q6 is DISPLAY-ONLY: this story emits no notification of
any kind, so the member is never interrupted, never summoned, and never given a
task. The section waits to be looked at.

Ledger reviewed against a member-facing path touch (AC-4 fires conservatively on
the path, by design); **no new row warranted**. The **page-weight baseline is
unchanged**: only `apps/mobile` (EAS build is a no-op → `member-app-native` stays
a no-op) plus `packages/{contracts,i18n,domain,api-client}` and `apps/api`, none
of which are page-weight-gated; `apps/public` is **not** touched. Do NOT ratchet
([[project_friction_budget_baseline_ratchet]] — the baseline is a best-ever
ratchet and this story measured nothing new).

See `scripts/friction-budget/README.md` for the gate's mechanism and the
baseline-of-record model.

---

## Story 10.19 — Termination Ends Membership Privileges

**ONE new row, and it is for a cost that is not yet payable.** The member-facing
surfaces this story touches (`apps/mobile/app/(auth)/terminated.tsx`,
`.../otp.tsx`, `apps/mobile/lib/public-site.ts`) are **read-only**: the
termination surface states what happened, when, and on what ground, and asks the
member for **nothing** — no form, no upload, no gate, no step-up, no decision, no
confirmation. On its own it would warrant no row at all. It in fact *removes* a
cost: before this story the OTP screen told a terminated member their **correct**
code was wrong, so the only route forward was to retype it, request a new one, and
eventually phone someone to find out why nothing worked.

**The row exists for the one real cost this story moves onto the member.** Once
`termination_access_block` is enabled, a terminated member's route to their own
records changes from Story 3.11's authenticated self-serve export to **calling the
helpline**. That is a genuine, `forced` friction — they have no alternative — and
it is paid by the member with the least standing to object.

⚠ **It is declared now precisely because it is NOT yet payable.** The flag ships
DEFAULT OFF and its flip is gated on Story 10.21 landing plus a Trustee Panel
decision (Decision `2026-08-10-097` clause 6, sub-choice (b-i)). A row added only
at flip time is a row nobody would remember to add — the flip is a config act, not
a code change, so it would never touch a member-facing path and would never fire
this gate. Declaring it here, with its trigger stated in the row, is the same
anti-decay posture the rest of this story takes toward deferred work.

⭐ **Story 10.21 is what RETIRES this friction**, not merely what unblocks the
flip: it builds the off-portal DPDPA route, which is the whole reason the helpline
is the interim answer. When it lands, this row should be re-examined rather than
inherited.

**No row for the block itself.** Denying session issuance is an access decision,
not friction: friction is a cost a member pays to obtain something, and a
terminated member is not being asked to pay anything to get back in — §8.4 says
they cannot, absent a Trustee Panel act. Recording it as friction would mis-file a
governance boundary as a UX cost.

**The page-weight baseline is UNCHANGED — do NOT ratchet.** Only `apps/mobile`
(EAS build is a no-op → `member-app-native` stays a no-op), plus `apps/api`,
`apps/jobs`, `packages/{domain,i18n,ui}`; `apps/public` is **not** touched
([[project_friction_budget_baseline_ratchet]] — the baseline is a best-ever
ratchet and this story measured nothing new).

## Story 10.15 — the poll-answering row

**`optional`, and the classification is the honest one.** Nothing in the member loop
requires answering a poll: a member who never opens the polls surface loses no
coverage, pays no penalty, and misses no obligation. A survey **gathers views and
decides nothing** (LBD-1), so the friction cannot be `forced` — there is no flow it
is unavoidable for.

**What the member actually pays** is completeness plus finality: the whole
questionnaire in one pass, and no edit afterwards. Both are deliberate, and both
protect the same thing — *what the aggregate means*. One response per member is
enforced structurally by `PRIMARY KEY (pariwar_id, survey_id, member_id)`, and the
migration additionally withholds `UPDATE` on `survey_responses` from `twt_app`, so
the "convenience upsert" that would quietly dissolve this invariant is not merely
discouraged but unavailable.

**No row for the Turnstile check or the rate limit.** Those are bot/abuse controls a
member does not perceive and does not pay — the same reason the login-wall itself
has no row.

**No row for the notification.** Being told a poll opened is not friction; it is the
notification the epic AC asks for, and it costs the member nothing to ignore.

**The page-weight baseline is UNCHANGED — do NOT ratchet.** `apps/mobile` measures as
a no-op (EAS build), and `apps/public` is **not touched** by this story
([[project_friction_budget_baseline_ratchet]] — the baseline is a best-ever ratchet
and this story measured nothing new).

**Story 11a.1 disposition (declaration affirmed — ⛔ NO new row):** the FR-74
4-tier visibility matrix populated per surface, the tier-leak CI leg armed, and
the per-Pariwar public-name presentation policy. AC-4 fires on the `apps/public`
path touch (conservative by design — it cannot tell a refactor from a form), and
the ledger was reviewed. **No row is warranted, for three separate reasons:**

1. **Nothing new renders, and nothing renders differently.** The blog pages were
   rewired through a pure render model (`lib/blog-render.ts`) and the two public
   blog reads were narrowed to an explicit six-column list. That is a **narrowing
   of the model, not a change to the page** — every value the two pages rendered
   before they render after, byte-identical, `fmtDate`'s `null → ''` included.
   The render models for `/niyamavali` and `/terms` gained only a field-id
   derivation used by CI; the pages themselves are untouched.
2. **No form, no upload, no member-initiated action anywhere in this story.** All
   seven declared surfaces are read-only, exactly as the Story 2.5 and 2.6
   dispositions record for the same paths.
3. **The presentation policy is not member-facing at all.** Flipping
   `full_name` ⇄ `shielded_name` is a governed act carrying a permission key held
   by Super Admin / the Trustee Panel, ⛔ with no admin UI and no member-visible
   control. A member pays nothing — the mode changes how their name *appears*,
   which is a governance decision made about them, not friction paid by them.
   ⚠ That is a DPDPA and transparency question, and it is carried openly as one
   (Decision `2026-08-20-140` cl.7 — the Niyamavali does not record this
   publication; `2026-08-19-136` cl.5 — legal counsel not engaged). It is simply
   not a *friction-budget* question, and recording it here would file a real
   finding under the wrong heading.

**The page-weight baseline is UNCHANGED — ⛔ do NOT ratchet.** Measured
`member-public-web.page_weight_bytes: 5219` against baseline `3942`. ⚠ Verified,
not assumed: `friction-budget.yaml:55` already records 5219 as the measurement
`/terms` produced at Story 2.6, so the delta predates this story and is not its
to claim. Well under the 512000 ceiling, and the baseline stays at its best-ever
3942 ([[project_friction_budget_baseline_ratchet]] — the ratchet only ever
DECREASES in-PR).

**Story 11a.2 disposition (declaration affirmed — ⛔ NO new row, and the FR-91
refusal was CONSIDERED for one):** the public shell extension — `<MatrixField>`,
`<AuthenticatedFragment>`, the FR-91 pagination helper, the cache-policy gate leg,
and the new `/members` route. AC-4 fires on the `apps/public` path touch
(conservative by design), and the ledger was reviewed. **No row is warranted:**

1. **`/members` is read-only, like every public surface before it.** No form, no
   upload, no member-initiated action — the same finding the Story 2.5, 2.6 and
   11a.1 dispositions record for these paths. It renders the shell, the pagination
   controls and a not-yet-published empty state, and reads ⛔ no member data at all.
2. **⭐ THE FR-91 REFUSAL WAS WEIGHED AS A CANDIDATE ROW AND REJECTED, deliberately.**
   A rejected `?page=all` / over-cap `?limit` / malformed page number renders a
   400-shaped state the visitor must recover from, which *looks* like forced friction
   protecting a named subsystem (the directory, against bulk extraction). It is **not
   a ledger row**, because the ledger declares **deliberately non-effortless
   MEMBER-FACING SURFACES** — friction a member pays while doing something they came
   to do. This is an **error state for a malformed request**: a member following the
   directory's own links never encounters it, since every link the page emits is in
   range. ⛔ Declaring it would inflate the ledger with a row nobody pays, and a
   ledger that counts error states stops meaning what UX Stance #2 says it means.
   ⚠ Recorded here rather than silently omitted, so a later reader can see the
   question was asked and how it was answered.
3. **The pagination controls themselves cost nothing beyond a page load.** They are
   plain `<a>` server roundtrips (⛔ not JS-dependent buttons), keyboard-reachable,
   with visible focus — the same posture as the lang-toggle, which prior dispositions
   already record as not-a-friction-surface.

⚠ **Metric facet, stated plainly:** `js_bundle_bytes` stays **0** — `/members` ships
⛔ not one client island, so the first-island question in Trap 5 never arises.
`page_weight_bytes` measured **6327** (was 5219 after `/terms`; the `/members` CSS
chunk is 1108 bytes). That is a **RISE**, well under the 512000 ceiling, so it PASSES
with the delta reported — and the baseline stays at its best-ever **3942**. ⛔ A rise
is NEVER ratcheted ([[project_friction_budget_baseline_ratchet]] — the ratchet only
ever DECREASES in-PR, and `detectRaisedBaselines` forbids an in-PR raise).

---

**Story 11a.3 disposition (declaration affirmed — ⛔ NO new row; and ⭐ the DYNAMIC-HTML
metric facet is PARTIALLY DISCHARGED, ⛔ not passed over a fourth time):** the public
Member Directory now renders real member rows — the presentation-resolved name, the raw
latest-posting district, and a two-label status pill — behind the anti-enumeration
safeguards. AC-4 fires on the `apps/public` path touch, and the ledger was reviewed.
**No row is warranted:**

1. **`/members` is still read-only.** No form, no upload, no member-initiated action —
   the same finding the 2.5 / 2.6 / 11a.1 / 11a.2 dispositions record for these paths.
   Rendering member data does not make a page a friction surface; it makes it a
   *content* surface.
2. **The FR-91 refusal is unchanged as a candidate, and unchanged as a rejection.** The
   11a.2 disposition weighed it and declined it, for a reason this story does not alter:
   a member following the directory's own links never meets it, because every link the
   page emits is in range. ⭐ Story 11a.3 ADDS a second refusal — the deep-pagination
   horizon (`?page=` above 200) — and it is rejected as a row for the SAME reason and
   ⛔ not re-argued from scratch.
3. **⭐ THE ANTI-ENUMERATION RATE LIMIT WAS WEIGHED AS A NEW CANDIDATE ROW, AND REJECTED.**
   A visitor throttled to `429` pays a real cost while doing something they came to do,
   which is closer to a ledger row than the FR-91 refusal is. It is still **not** one:
   the named `search` ceiling is sized for scraping, ⛔ not for reading — a person
   browsing a directory does not approach it, and the ledger declares friction a member
   **pays**, not friction an abuser meets. ⚠ Recorded here rather than silently omitted,
   so a later reader can see the question was asked and how it was answered. ⚠ Re-examine
   if the ceiling is ever tightened toward human-reading rates.

⭐ **METRIC FACET — THE DYNAMIC SSR HTML IS NOW MEASURED (D6(a), `2026-08-20-143` cl.6).**
⚠ **THIS IS A DIFFERENT QUANTITY FROM EVERY NUMBER ABOVE, AND THE TWO MUST NEVER BE
SUMMED OR COMPARED.** `page_weight_bytes` and the per-route block in
`dist/page-weight.json` attribute **STATIC CLIENT ASSETS** (CSS/JS a browser caches
across navigations). `dist/dynamic-html-weight.json` measures the **PER-REQUEST HTML
RESPONSE BODY** — re-sent every time, and the only figure that grows with the roster.
Adding them would produce a number describing nothing.

Measured against the REAL built standalone server (`pnpm --filter @twt/public weight:dynamic`),
with the upstream stubbed at a full page at the FR-91 cap:

| `/members` dynamic HTML | bytes |
| --- | --- |
| a full page at the cap (50 rows) | **19 234** |
| a single-row page | **4 220** |
| marginal cost per directory row | **306** |
| member/filer (typing the nominee's name and the bank account-holder name in ENGLISH script — a family may not record them in Devanagari, the script many will naturally reach for) | The District Admin's nominee name check staying a COMPARISON rather than an ad-hoc transliteration (`2026-09-20-227` cl.9 — *"Please use English Name everywhere to avoid this"*; the ruling removed transliteration as a clerical reason rather than adding one, so the script problem is paid for at CAPTURE by the filer instead of at REVIEW by a reviewer guessing whether two scripts agree). ⚠ INPUT-ONLY and NOT retroactive: names already stored in another script are ⛔ never rewritten and still render — the friction is paid only by someone typing a name TODAY (Story 6.18) | forced |

⚠ For scale: the STATIC attribution for the same route is **3 116** bytes. The dynamic
HTML at the cap is roughly **six times** that — which is precisely the gap D6(a) existed
to close, and precisely why `page-weight.mjs`'s own header says the dynamic part
*"remains unmeasured here"*. ⛔ It is **emitted for review, NOT gated**: no ceiling is
declared for it in `friction-budget.yaml`, and pretending otherwise would be the
vacuous-green defect this epic keeps finding.

⛔ **SAY WHICH ONE WAS BUILT** ([[feedback_closure_language_precision]]): the
dynamic-HTML measurement is **CLOSED BY EDIT**. The **device-throttled Lighthouse-CI
timing harness is RE-DEFERRED**, with a **genuinely new reason** — ⛔ not a restatement
of 11a.2's "separate CI infrastructure on a surface story's critical path". The new
reason: *this story has now established that the dominant, roster-scaling quantity on
this surface is HTML BYTES, and it is measured. A timing harness would answer a
different question — how long a 2G device takes to paint those bytes — which is a
DEVICE-and-NETWORK question, not a code-shape one, and it cannot be answered
meaningfully until there is a real deployed origin with a real edge decision behind it
(that decision is itself blocked on DPDPA legal review, `architecture.md` §5.8a).*
⭐ **New written trigger:** the first deployment to a real origin with a CDN/edge
configured — the same event that re-triggers the abuse-rules edge dependency. ⛔ NOT
"the next public surface story", which is the open-ended trigger shape that let this
metric slip at 2.6, 10.5, 11a.2 and 11a.3.

⚠ **Metric facet (static), for completeness:** `js_bundle_bytes` stays **0** — `/members`
still ships ⛔ not one client island. `page_weight_bytes` measured **6938** (was 6327).
That is a **RISE**, far under the 512000 ceiling, so it PASSES with the delta reported —
and the baseline stays at its best-ever **3942**. ⛔ A rise is NEVER ratcheted
([[project_friction_budget_baseline_ratchet]]).

---

**Story 11a.4 disposition (declaration affirmed — ⛔ NO new row; ⭐ and the AC-4 trigger
fired on a COMMENT-ONLY diff):** AC-4 fires on two `apps/public` path touches —
`src/lib/niyamavali-render.ts` and `tests/integration/public-pages/scrape-test.spec.ts`.
The ledger was reviewed. **No row is warranted, and this one is not a close call:**

1. ⭐ **BOTH TOUCHES ARE COMMENT-ONLY. ⛔ Not one executable line changed in `apps/public`.**
   `niyamavali-render.ts` gains a corrected module-doc paragraph (the naked-PII leg scans
   **fixture-built** HTML in `scrape-test.spec.ts`, and ⛔ does **not** scan what a Pariwar
   actually publishes — Trap 4 / Decision `2026-08-22-149` cl.4); `scrape-test.spec.ts`
   gains a corrected caveat comment. ⛔ Zero render logic, ⛔ zero fixture values, ⛔ zero
   field-id mappings, ⛔ zero markup. ⇒ a member's experience of `/niyamavali` and
   `/members` is **byte-identical** to before this story.
2. **No new tap, no new field, no new gate, no new step-up, no new interaction, on any
   surface.** `/members` and `/niyamavali` remain **read-only content** surfaces — the same
   finding the 2.5 / 2.6 / 11a.1 / 11a.2 / 11a.3 dispositions record for these paths.
3. ⭐ **THE ONE NEW REJECTION THAT COULD LOOK LIKE FRICTION IS ⛔ NOT MEMBER-FACING AT ALL.**
   Story 11a.4 adds a publish-time naked-PII backstop that can reject a clause publish with
   a **422** (AC3a). That is an **operator/trustee write path** (`niyamavali.amend`, behind
   the admin session + RBAC + a non-author sign-off), ⛔ not a member surface. The ledger
   declares friction a **member pays**; a `pariwar_admin` being told to remove a phone number
   from a rulebook payload before publishing it is a **governance control**, ⛔ not member
   friction. ⚠ Recorded here rather than silently omitted, so a later reader can see the
   question was asked and how it was answered.
4. **The honeypot bait paths are ⛔ not a friction surface either** — synthetic routes a
   legitimate client never requests, serving no data, blocking nothing, and reachable by
   ⛔ no member flow.

⚠ **Metric facet (static):** ⛔ unchanged and ⛔ not re-measured as a delta claim — `apps/public`
gained ⛔ no executable line, so there is nothing new for the bundler to emit. The gate's own
run reports `js_bundle_bytes: 0` and `page_weight_bytes: 6938 ≤ 512000 (Δ +2996 vs baseline
3942)` — **the same 6938 Story 11a.3 recorded**, i.e. ⛔ no movement attributable to this
story. The baseline stays at its best-ever **3942**; ⛔ a rise is NEVER ratcheted
([[project_friction_budget_baseline_ratchet]]).

⚠ **The device-throttled Lighthouse-CI timing harness stays RE-DEFERRED on 11a.3's trigger** —
the first deployment to a real origin with a CDN/edge configured. ⛔ This story does **not**
re-argue it, ⛔ does not re-trigger it, and ⛔ does not reset it to the open-ended "next public
surface story" shape that let the metric slip at 2.6, 10.5, 11a.2 and 11a.3.

---

**Story 11a.5 disposition (declaration affirmed — ⛔ NO new row; ⭐ and the net movement is
friction REMOVED, not added):** AC-4 fires on fourteen `apps/mobile` path touches — the
Panchayat Noticeboard's promotion from a Story-0.14 P0-5 fixture-backed prototype into a real
surface driven by the `@twt/ui` `<NoticeboardStrip>` presenter (Decision `2026-08-22-152`).
The ledger was reviewed. **No row is warranted:**

1. **No new tap, no new field, no new gate, no new step-up, no new interaction.** The
   Panchayat Noticeboard is a **read-only content surface** and stays one. Nothing on it asks
   a member to do anything; the one interactive affordance it has (`<PollsEntry>`, Story
   10.15) is **unchanged in position and behaviour** and already sits in the ledger under its
   own row.
2. ⭐ **The net movement is friction REMOVED.** Three sections that rendered fabricated
   content — an invented operational stat line, five **invented deceased-member names**, and
   an invented meeting date — now render **nothing** (D3(a) / AC4). ⚠ Fabricated content a
   member must read and mentally discount **is** a tax on attention, even though it is not a
   tap; removing it is the opposite of adding a row. And the `<BannerHost>` fifth
   self-suppression condition (D7(a)) removes a **duplicate banner** from this screen — the
   member reads the same notice **once** instead of twice.
3. **The tier filter is a VISIBILITY rule, ⛔ not friction, and this is worth stating because
   the two are easy to conflate.** AC5's predicate decides **what a viewer SEES**; it asks a
   member for ⛔ no effort, ⛔ no input and ⛔ no extra step. A member is never told to sign in
   to reveal a notice — there is no unlock affordance and no prompt. ⚠ It is also not
   member-facing **today**: the member app has no signed-out render, so the predicate ships in
   the presenter ahead of any surface that could exercise it (D5(a)).
4. ⛔ **Nothing here touches a benefit, an eligibility check or a coverage decision.** D4(a)
   makes that structural rather than incidental: **no coverage-bearing deadline ever rides the
   noticeboard, by construction** — those stay in the Story 8.8 notification family. ⇒ there is
   no path by which not seeing a notice costs a member anything they must then pay friction to
   recover.

⚠ **Metric facet — an HONEST no-op, ⛔ not a pass to be read as coverage.**
`member-public-web.page_weight_bytes` measures **6938**, ⛔ byte-identical to Story 11a.4's
reading, because this story touches ⛔ **zero `apps/public` files**; the baseline stays at its
best-ever **3942** and ⛔ a rise is never ratcheted
([[project_friction_budget_baseline_ratchet]]).

⭐ **But the surface this story ACTUALLY changed is `member-app-native`, and both of its facets
are `no-op — no measurable build output`.** So the gate can see ⛔ **nothing** about a change
that removes a diagnostic panel, four components and a fixture module from the RN bundle and
adds a pure presenter to it. ⚠ Recorded openly as **un-measured**, ⛔ not reported as a pass
and ⛔ not reconstructed from an estimate ([[feedback_record_unattested_no_backfill]]). ⛔ This
story does **not** stand up an EAS/Metro bundle-measurement harness — that is its own piece of
work, and inventing a number here would be worse than the silence. ⭐ **Re-trigger: the first
story that needs a mobile bundle-size claim, or the first EAS build wired into CI.**


**Story 11a.6 disposition (declaration affirmed — ⛔ NO new row; ⭐ and the one thing this story
ADDS is friction a member CHOOSES, which the ledger's own default already covers):** AC-4 fires on
`apps/mobile` path touches — the promotion of `<PinnedNotice>` from a P0-5 prototype row into the
real noticeboard row, plus the dismiss-with-ack wiring (Decision `2026-08-22-153`). The ledger was
reviewed. **No row is warranted:**

1. ⭐ **The one new interaction is ONE TAP on an already-rendered row, and it is entirely
   OPTIONAL.** D3(a) ruled dismiss-with-ack as **one explicit activation of an explicit
   affordance** — ⛔ no confirmation modal, ⛔ no bottom sheet, ⛔ no two-step confirm, ⛔ no swipe-only
   path, ⛔ no auto-dismiss on scroll or timer. A member who never taps it is asked for **nothing**
   and loses **nothing**: the notice behaves exactly as it did before this story. The friction
   budget's default is **zero friction with named attribution**, and there is no unnamed payer
   here because there is **no imposed step** — only an affordance a member may use.
2. ⭐ **The net movement is friction REMOVED, in two distinct ways.**
   ⚠ First: a member can now **clear their own board**. Before this story a notice a member had
   read and dealt with stayed in front of them until an operator expired it. That is a standing
   tax on attention on the quietest surface in the app, and the tap removes it **permanently**
   (server-side, per 10.9's revision-aware suppression) rather than for one session.
   ⚠ Second, and larger for the members it affects: the row **stopped lying to screen readers**.
   It announced `accessibilityRole="button"` + *"tap to open … notice detail"* over an **empty
   handler** — a VI member was spending real effort activating a control that did nothing, on
   every notice, forever. ⭐ Removing a dead control is friction removed for exactly the members
   least able to absorb it.
3. ⚠ **THE BRANCH THAT WOULD HAVE OWED A ROW IS NAMED, so the absence of one is a finding rather
   than an oversight.** D3(b) — a two-step confirm (a Tamagui `Sheet` per Pattern 2's mobile note)
   — **was considered and REFUSED**, and had it been ruled, this section would owe a row **with a
   named payer**, for the act of *clearing an announcement*. ⛔ It is not the ruling and ⛔ is not
   built. `ux-design-specification.md:2318` reserves confirmation modals for **irreversible**
   actions, and a dismissal is reversible by a copy revision.
4. ⛔ **Nothing here touches a benefit, an eligibility check or a coverage decision** — and the
   reason is structural, not incidental. ⚠ ⭐ It is worth stating sharply, because this story's
   predicate is **sharper than 11a.5's**: 11a.5's tier filter decided what the *system* shows a
   member; this one lets **a member hide something from themselves**, **durably and server-side**.
   If a coverage-bearing deadline ever rode the noticeboard, one tap could permanently hide a
   member's own deadline. ⛔ **That is not true today, and `2026-08-22-152` D4(a) is the STANDING
   CONSTRAINT that keeps it untrue** — those deadlines ride the Story 8.8 notification family.
   ⚠ **The first story that puts one here owes this section a fresh look**, ⛔ not an inherited
   answer.
5. **No new field, no new gate, no new step-up, no new upload, no new wait.** ⛔ No route, ⛔ no
   endpoint, ⛔ no schema change; the acknowledgement rides Story 10.9's **existing** idempotent
   endpoint through its **existing** mutation hook.

⚠ **Metric facet — an HONEST no-op, ⛔ not a pass to be read as coverage.**
`member-public-web.page_weight_bytes` is unchanged: this story touches ⛔ **zero `apps/public`
files**, so the reading and the best-ever baseline **3942** both stand, and ⛔ a rise is never
ratcheted ([[project_friction_budget_baseline_ratchet]]).

⭐ **And, exactly as at 11a.5: the surface this story ACTUALLY changed is `member-app-native`, whose
facets are `no-op — no measurable build output`.** ⇒ the gate can see ⛔ **nothing** about a change
that removes a `Pressable` and four i18n keys from the RN bundle and adds a dismiss control and a
pure presenter to it. ⚠ Recorded openly as **UN-MEASURED**, ⛔ not reported as a pass and ⛔ not
reconstructed from an estimate ([[feedback_record_unattested_no_backfill]]). ⛔ This story does not
stand up an EAS/Metro bundle-measurement harness. ⭐ **Re-trigger: unchanged — the first story that
needs a mobile bundle-size claim, or the first EAS build wired into CI.** ⚠ This is now the
**second consecutive** story to record that same un-measured facet; the re-trigger is not getting
closer on its own.

---

**Story 11b.2b disposition (an AFFIRMATION, ⛔ not a new row and ⛔ not an edit to an existing one):**
the mobile Live Contributor List (`apps/mobile/components/contributor-list/`) is rewired onto Story
11b.2's `@twt/ui` row presenter, gains a pure wire→presenter adapter, and drops a local inline label
plus a local contract type-shadow.

⛔⛔ **This declaration is UNCONDITIONAL, and it is checked rather than inherited.** AC-4
(attribution-on-change) is a pure **path** trigger: `MEMBER_FACING_PREFIXES = ['apps/mobile/',
'apps/public/']` (`scripts/friction-budget/lib.ts:453`) and `evaluateDeclaration` fails when any
changed file matches and this ledger is unchanged. ⭐ There is ⛔ **no test exclusion** — the story's
new `apps/mobile/tests/unit/` scan matches the prefix exactly as the component does. ⚠ The leg diffs
**committed** history (`check.ts:77-79`, `${baseRef}...HEAD`), so it passes vacuously until the diff is
committed and surfaces at `git push`, ⛔ not during local iteration
([[project_friction_budget_baseline_ratchet]]).

**⛔ NO ROW IS OWED, and the reason is structural rather than a judgement call:**

1. ⭐ **Nothing was ADDED that a member does anything with.** ⛔ No new field, ⛔ no new step, ⛔ no new
   gate, ⛔ no new tap, ⛔ no new upload, ⛔ no new wait, ⛔ no new route, ⛔ no new endpoint, ⛔ no schema
   change. The surface renders the same four states from the same read on the same 60s poll. The
   friction budget's unit of account is **what a member is asked to do**, and this story asks for
   nothing new.
2. ⭐ **The net movement is friction REMOVED, once, and for the members least able to absorb it.** The
   pending strip carried `accessibilityLabel` without declaring itself an accessibility element,
   relying on a React Native default to be announced at all. It now declares itself explicitly
   (family-13 check (a)) — the one place the aggregate is stated as a sentence rather than inferred
   from a glance no longer depends on a framework default to reach a screen-reader user. ⚠ Small, and
   named rather than inflated: the strip **was** being announced; what changed is that it no longer
   depends on an inherited mechanism to keep being announced.
3. ⛔ **Nothing here touches a benefit, an eligibility check or a coverage decision**, and the reason is
   structural: this is a **render layer** over content decided upstream and server-side. The client
   resolves nothing about confirmation status. ⛔ No contributor row may be read by, joined into, or
   referenced from an eligibility, validity, assignability, pool-assignment or claim path.
4. ⭐⛔ **THE BRANCH THAT WOULD HAVE OWED A ROW IS NAMED, so the absence of one is a finding and ⛔ not
   an oversight.** The story's authoring pass ordered a **token bridge** mapping presenter tone roles
   through a mobile palette, and a **constant "confirmed" chrome element** on every row. Story 11b.2's
   **D2(a)** rejected option (c) — *"a constant 'confirmed' chrome element in the render layer"* — **BY
   NAME**, on the ground that *"it asserts a fact nothing checked"*, and bound Story 11b.2b explicitly.
   ⛔ It is not the ruling and ⛔ is not built. Had it been, this section would owe a row for a visual
   claim about money that no check stands behind — the most expensive kind of friction on a
   contribution surface, because it is paid in **trust** rather than in taps.
5. ⚠ **One thing a member sees is materially unchanged and is stated so it cannot be mistaken for a
   silent regression:** an erased contributor's row is **absent entirely** from this list while their
   contribution still counts in the pool's totals (11b.2a's D5 + D3-aggregate). ⛔ That divergence is
   **designed**, it shipped at 11b.2a, and ⛔ this story neither introduces nor widens it.

⚠ **Metric facet — an HONEST no-op, ⛔ not a pass to be read as coverage.**
`member-public-web.page_weight_bytes` is unchanged: this story touches ⛔ **zero `apps/public` files**,
so the reading and the best-ever baseline **3942** both stand, and ⛔ a rise is never ratcheted
([[project_friction_budget_baseline_ratchet]]).

⭐ **And, exactly as at 11a.5 and 11b.9: the surface this story ACTUALLY changed is
`member-app-native`, whose facets are `no-op — no measurable build output`.** ⇒ the gate can see ⛔
**nothing** about a change that deletes an inline label and a local interface from the RN bundle and
adds a pure adapter plus a `@twt/ui` presenter call to it. ⚠ Recorded openly as **UN-MEASURED**, ⛔ not
reported as a pass and ⛔ not reconstructed from an estimate
([[feedback_record_unattested_no_backfill]]). ⛔ This story does not stand up an EAS/Metro
bundle-measurement harness. ⭐ **Re-trigger: unchanged — the first story that needs a mobile bundle-size
claim, or the first EAS build wired into CI.** ⚠⛔ This is now the **THIRD consecutive** story to record
that same un-measured facet (11a.5 → 11b.9 → 11b.2b); ⛔ the re-trigger is not getting closer on its own,
and a fourth consecutive recording should be read as the gate having a standing blind spot on the
app most members actually use, ⛔ not as three unlucky diffs.


---

**Story 11b.3 disposition (declaration affirmed — ⛔ NO new row; ⚠ and ⛔ NOT on 11a.4's
comment-only ground — this one is a whole NEW ROUTE of executable code):** AC-4 fires on ten
`apps/public` path touches — `src/lib/sahyog-vivran-render.ts`, `src/lib/sahyog-vivran.server.ts`,
`src/lib/surface-fields.ts`, `src/pages/sahyog-vivran/[poolCanonicalIdentifier].astro` and six test
files. ⚠ **Stated up front so the affirmation is not read as the cheap kind:** 11a.4 affirmed on the
ground that ⛔ not one executable line changed. ⛔ **That ground is unavailable here.** This story
ships the project's **third public-pages route** and a real render module. The ledger was reviewed on
the merits anyway. **No row is warranted:**

1. ⭐ **The surface is READ-ONLY, and on exactly the ground 2.5 and 2.6 were affirmed on.** ⛔ No
   forms, ⛔ no upload, ⛔ no member-initiated action, ⛔ no login wall, ⛔ no gate — a visitor
   requests a URL and receives HTML. Verified rather than assumed: `grep` for `<form` / `<button` /
   `client:` / `onClick` over the page and its render module returns **zero** hits, and the manifest
   reports `js_bundle_bytes: 0` for the route. ⚠ `sahyog-vivran-client.test.ts` is the **server-side**
   `apps/public → apps/api` HTTP client, ⛔ **not** a browser island — named because the filename
   invites the opposite reading.
2. ⭐ **The one real cost a person pays to reach this page is ALREADY DECLARED, by 11b.1's
   "absence as friction" row.** A mourner cannot search by the deceased member's name and must arrive
   via district + date + drive code. ⇒ this surface **inherits** that declared friction and ⛔ adds
   nothing to it. ⛔ Re-declaring it here would double-count a cost the ledger already attributes.
3. ⚠⛔ **AND THE BRANCH THAT WOULD OWE A ROW IS NAMED, so the absence reads as a finding rather than
   an oversight — `D4-linkage`, and it is OPEN.** `/sahyog` lists **`closed` + `settled` only**, a
   `live` pool's page has ⛔ **no inbound link**, and `P-YYYY-MM-###` is **sequential**. ⇒ today a
   `live` drive is reachable **by identifier only**. Whether that is a deliberate, declarable friction
   a visitor pays — or a discoverability gap to close — is ⛔ **not ruled**, and 11b.3 neither answered
   it nor foreclosed it. ⭐ **The first story that RULES `D4-linkage` owes this section a FRESH look,
   ⛔ not an inherited answer.**
4. ⚠⛔ **`11b-3a` and `11b-3b` EACH owe their own look at this section, ⛔ never this one's answer.**
   11b.3a puts **four decrypted Tier-1 fields** (account holder name · account number · IFSC · VPA) on
   **this exact route** behind that same sequential identifier, with `D8-default` ruled **FAIL-OPEN**
   (`2026-09-02-179` cl.1); 11b.3b flips the route to `paginated`. ⛔ Neither may cite this
   affirmation: it was written about a surface carrying **zero** `pii_tier: 1` fields at `public`, and
   that property is ⛔ **not a ceiling** — it is a statement about this story only.

⚠⭐ **Metric facet — the number PASSED and the pass is ⛔ NOT coverage. Read what moved and what
could not.** `member-public-web.page_weight_bytes` reads **9445** against the 512000 ceiling —
⭐ **byte-identical to the 9445 Story 11b.1 recorded**, i.e. ⛔ **no aggregate movement is
attributable to a story that shipped a whole new route.** ⛔ That is not a happy result and is ⛔ not
recorded as one. The per-route block explains it exactly: `/sahyog-vivran/[poolCanonicalIdentifier]`
reports **`own_bytes: 0`** and `page_weight_bytes: 1397` — the shared `PublicShell.css` and ⛔ nothing
else. The route ships ⛔ zero own static client assets, so the gated metric sees ⛔ nothing.
⇒ ⭐⭐ **what this page actually costs a visitor is its DYNAMIC SSR HTML — the most content-rich
public response the project serves — and `friction-budget.yaml` excludes that BY CONSTRUCTION**, in
terms: the per-route numbers are *"ATTRIBUTION of STATIC CLIENT ASSETS per route — ⛔ NOT a
measurement of each route's DYNAMIC HTML response, which on an SSR surface is the larger part of what
a visitor downloads."* ⚠ Recorded **UN-MEASURED**, ⛔ not reported as a pass and ⛔ not reconstructed
from an estimate ([[feedback_record_unattested_no_backfill]]). The deferred `critical_render_path_ms`
harness is the thing that would close it; ⛔ this story does not stand it up and ⛔ invents no number.
⭐ The baseline stays at its best-ever **3942** — ⛔ a rise is NEVER ratcheted, and there is no rise to
ratchet ([[project_friction_budget_baseline_ratchet]]).


---

**Story 11b.3a disposition (declaration affirmed — ⛔ NO new row; ⚠ a FRESH look on the merits,
⛔ NOT a citation of 11b.3's)** — the nominee bank public presentation + the per-Pariwar masking
schedule + the Trust-Admin knob.

⚠⛔ **11b.3's affirmation is UNAVAILABLE TO THIS STORY BY ITS OWN TERMS.** It says so in terms:
*"11b.3a and 11b.3b EACH owe their own look and may ⛔ NOT cite this affirmation: it was written about
a surface carrying ZERO `pii_tier: 1` fields at `public`, and that property is ⛔ NOT a ceiling."*
⇒ this section is that look. ⛔ Nothing below leans on the earlier one.

⭐ **AND THE THING THAT CHANGED IS EXACTLY WHAT 11b.3 NAMED:** this story puts **FOUR DECRYPTED
Tier-1 fields** (`2026-08-28-165` cl.1) on that same route, behind that same **SEQUENTIAL**
`P-YYYY-MM-###`, with **`D8-default` ruled FAIL-OPEN** (`2026-09-02-179` cl.1) so they render in
FULL for every Pariwar until the Trust sets a window.

⛔ **NO ROW IS WARRANTED, and the ground is the ONE that actually applies here — ⛔ not 11a.4's
comment-only ground and ⛔ not an inherited affirmation:**

⭐ **THE SURFACE IS STILL READ-ONLY, VERIFIED AND ⛔ NOT ASSUMED.** Friction under UX Stance #2 is
something a **member or visitor must DO**; rendering more information is ⛔ not friction. Re-checked
against this diff, ⛔ not carried over: `grep -E '<form|<button|client:|onClick'` over the `.astro`
page and the pure render module returns **exactly one hit, and it is inside a COMMENT** (the AC7
family-13 note about what a role implying interaction would require). ⛔ Zero real elements, zero
client islands, and the manifest still reports **`js_bundle_bytes: 0`** for the route. ⚠ The new
`sahyog-vivran-client.test.ts` cases exercise the **SERVER-SIDE** api client, ⛔ not a browser island
— named again because the filename invites the opposite reading.

⭐ **THE ADMIN KNOB IS ⛔ NOT MEMBER-FACING.** `/p/$pariwarId/nominee-bank-masking` is a `super_admin`
console surface (`2026-09-02-178`), and this ledger governs **member-facing** friction. ⚠ It is
recorded here rather than passed over in silence because it is the project's **FIRST self-serve
presentation-toggle UI** and a future reader may reasonably ask why it earned no row.

⭐ **THE ONE REAL COST TO REACH THE PAGE IS ALREADY DECLARED and this story adds nothing to it** —
11b.1's *"absence as friction"* row (no name search: arrive by district + date + drive code). ⛔ The
bank block is rendered on a page a visitor has already reached; it imposes ⛔ no additional step, ⛔ no
additional decision and ⛔ no additional wait. Re-declaring would **double-count**.

⚠⛔ **AND THE BRANCH THAT WOULD OWE A ROW IS RE-NAMED, because 11b.3a is what makes it expensive:**
`D4-linkage` is **STILL OPEN**. `/sahyog` lists `closed` + `settled` only, a `live` pool has ⛔ no
inbound link, and the identifier is **SEQUENTIAL** — so a live drive is reachable **BY IDENTIFIER
ONLY**, and that walk now ends at four decrypted Tier-1 fields. ⛔ This story does ⛔ **not** rule it
and adds ⛔ no link. ⭐ The first story that RULES it owes this section a fresh look, and it owes one
**more** than it did before this story landed. ⚠⛔ Judging `limits.search` insufficient for that walk
is **A DECISION** (`2026-09-02-183` cl.5), ⛔ not a tuning knob.

⚠⭐ **Metric facet — the number PASSED, the pass is ⛔ NOT coverage, and this is the THIRD
recording of this facet on THIS surface.** `page_weight_bytes` reads **9445**,
**BYTE-IDENTICAL** to the 9445 Story 11b.1 recorded and to the 9445 Story 11b.3 recorded ⇒ ⛔ **no
aggregate movement attributable to a story that added a whole rendered block of DECRYPTED bank
details to a public page.** ⛔ That is not recorded as a happy result. The reason is unchanged and
structural: the route reports **`own_bytes: 0`** — shared `PublicShell.css` and nothing else — so what
this page actually costs a visitor is its **DYNAMIC SSR HTML**, which `friction-budget.yaml` excludes
**BY CONSTRUCTION** (*"ATTRIBUTION of STATIC CLIENT ASSETS per route — ⛔ NOT a measurement of each
route's DYNAMIC HTML response"*). Recorded **UN-MEASURED**
([[feedback_record_unattested_no_backfill]]) — ⛔ no number invented, ⛔ no estimate reconstructed.

⚠⛔⛔ **CORRECTED 2026-09-05 — `#decision-2026-09-05-202`. THE PARAGRAPH THAT STOOD HERE SPLICED TWO
DIFFERENT CHAINS AND ESCALATED ON THE RESULT. It is recorded verbatim below, ⛔ not deleted.**

> ⛔⛔ **AND THE COUNT IS THE FINDING NOW, ⛔ NOT THE INDIVIDUAL RECORDING.** 11b.3's own note said a
> **fourth** consecutive recording *"should be read as the gate having a standing blind spot … ⛔ not
> as three unlucky diffs"*. ⇒ **11a.5 → 11b.9 → 11b.2b → 11b.3 → 11b.3a is the FIFTH**, and the fifth
> lands on the surface with the **largest dynamic response in the project** and the **most sensitive
> payload** it has ever carried. ⚠ The deferred `critical_render_path_ms` harness is still the thing
> that would close it; ⛔ this story does ⛔ not stand it up, and ⛔ invents no number in its place.
> ⭐ Recording it a fifth time without escalating would itself be the decay this ledger exists to
> prevent — so it is stated as a **standing gate defect**, ⛔ not as a per-story footnote.

⛔ **WHAT WAS WRONG WITH IT — three things, each verified.**
**(1) THE COUNT.** `11a.5 → 11b.9 → 11b.2b` record **`member-app-native`** — an RN/Metro **EAS build
no-op**, whose re-trigger is *"the first EAS build wired into CI"*. `11b.1 → 11b.3 → 11b.3a` record
**`member-public-web`**'s `own_bytes: 0`. ⇒ **TWO SEPARATE CHAINS, each THREE deep** — ⛔ not one chain
of five. ⚠ And the paragraph **contradicted itself**: its own preceding sentence names *"the 9445
Story 11b.1 recorded and … Story 11b.3 recorded"* — **three**, including this one.
**(2) THE PRECEDENT.** The *"standing blind spot … not three unlucky diffs"* quote is **11b.2b's**
(this file, the 11b.2b section), ⛔ not 11b.3's, and it is about **the MOBILE gate** — *"the app most
members actually use"*. 11b.3's disposition contains ⛔ no "fourth", ⛔ no "standing blind spot" and
⛔ claims no chain.
**(3) THE THRESHOLD.** 11b.2b set its trigger at a **FOURTH** recording — **for the mobile chain**.
⇒ mobile stands at **3 of its own 4**, and this web chain had ⛔ **NO trigger ever set**. ⛔ Nothing
anyone actually set has been crossed.

⭐ **SO THIS IS RECORDED AS A PER-STORY FOOTNOTE, ⛔ NOT A STANDING GATE DEFECT** — which is what it
was in fact discharged as: three prose mentions, ⛔ no register entry, ⛔ no owner, ⛔ no trigger.

⭐⭐ **AND THE REAL DEFECT IS FIXED HERE — THIS CHAIN NOW HAS A TRIGGER, WHICH IT NEVER HAD.**
⇒ **A FOURTH recording of `member-public-web`'s `own_bytes: 0` / dynamic-SSR-excluded facet is to be
read as the gate having a STANDING BLIND SPOT on the public web surface — ⛔ not as three unlucky
diffs.** ⭐ This mirrors 11b.2b's threshold for the mobile chain **deliberately and exactly**, so the
two chains are governed the same way and ⛔ neither can be spliced onto the other again. ⚠ The
`critical_render_path_ms` harness (registered, `deferred-work.md:3145`, re-deferred at 11a.2 with a
written trigger) remains the instrument that would close it; ⛔ this story does ⛔ not stand it up and
⛔ invents no number in its place.

⚠ **ONE JUSTIFICATION IN THE SUPERSEDED TEXT EXPIRES, and it is recorded rather than leaned on:**
*"the most sensitive payload it has ever carried"* ⛔ ceases to be true when **11b.11** lands —
`2026-09-04-190` cl.1 withdraws the bank coordinates and the page keeps the nominee's **name** alone.
⛔ **That does ⛔ NOT downgrade this item.** A gate that cannot measure a surface is blind **regardless
of what the surface currently carries**; the blindness is about **measurement**, ⛔ not about payload.
⭐ Recorded so a future reader does ⛔ not resurrect the expired justification, and ⛔ does not mistake
its expiry for a reason to drop the trigger.

⭐ The baseline stays at its best-ever **3942** — ⛔ a rise is NEVER ratcheted, and there is no rise to
ratchet ([[project_friction_budget_baseline_ratchet]]).

---

**Story 11b.10 disposition (declaration affirmed — ⛔ NO new row; ⭐ and Story 11b.1's row below is
CONFIRMED INTACT, ⛔ not amended and ⛔ not retired)** — the unguessable public address and the
`live`-drive inbound path, as one deliverable (`2026-09-03-184` cl.1/cl.2/cl.4, Trustee-ratified).

⚠⛔ **THIS DISPOSITION IS OWED AND WAS LATE.** `friction-budget.md`'s **11b.3a** section stated:
*"`D4-linkage` is STILL OPEN … ⭐ **The first story that RULES it owes this section a fresh look**."*
`-184` (A) ruled it and **11b.10 shipped both halves** — ⛔ and no fresh look was taken. The gate said
so mechanically the whole time (**AC-4 was RED on the branch**) and ⛔ nobody read it. ⇒ this section
is that look, and it is ⛔ **not** a re-affirmation of an earlier one.

⭐⭐ **WHAT 11b.10 ACTUALLY CHANGED: THE ADDRESS, ⛔ NOT THE ARRIVAL PATH.** A visitor reaches a drive
record through the **`/sahyog` index**, which searches on **three dimensions — district · date ·
drive code**. ✅ **VERIFIED AT `HEAD`, ⛔ not assumed:** `filters.poolCode` is still applied in
`packages/domain/src/pool/public-read.ts`'s index query, and that module still declares
`poolCanonicalIdentifier` *"Public, and **one of the three searchable dimensions**"* (`:464`).
⇒ **all three survive 11b.10 untouched.** What changed is what the index row's **link points at**: the
row now carries an opaque `publicToken` and the detail page is addressed by it alone.
⇒ ⭐ **a visitor arriving the designed way experiences ⛔ ZERO change** — same search, same result,
same click.

⛔⛔ **AND A CORRECTION TO THIS LEDGER'S OWN RECORD, made here rather than left standing.** The third
code-review pass of 11b.3a asserted that ruling **(B) "directly invalidates"** Story 11b.1's row by
making the drive code non-constructible. ⛔ **That is an OVERSTATEMENT and it is withdrawn.** It
conflates two different things: **(B)** removed the ability to **CONSTRUCT A URL** from a drive code;
it did ⛔ **not** touch the ability to **SEARCH THE INDEX BY** one. ⭐ 11b.1's row describes the
**search**, and the search is intact. ⇒ **11b.1's row stands unamended**, and any future reader who
finds the "invalidated" claim in the third-pass record or in `deferred-work.md` should read this
correction instead. ⚠ Recorded because the claim was repeated into three documents before it was
checked — ⛔ exactly the failure that pass exists to catch.

⛔ **THE PATH (B) REMOVED WAS NEVER A DECLARED ONE.** Typing a constructed
`/sahyog-vivran/P-YYYY-MM-###` into a browser was, in the routing note's own words to the Panel,
*"not a user journey anyone designed"*. ⇒ ⛔ it is not in this ledger, was never a payer's path, and
removing it retires ⛔ no declared friction.

⭐⭐ **AND 11b.10 REDUCES MEMBER-FACING FRICTION — ⛔ a reduction is not a row.**
`apps/mobile/components/sahyog-vivran/SahyogVivranEntry.tsx` gives a member on **My Pool** a single
tap to the public record of **their own pool's drive**, where previously there was ⛔ nothing at all.
⛔ No new step, ⛔ no new decision, ⛔ no new wait, ⛔ no data asked of anyone. ⚠ The token it uses is
**server-returned** on a query the card already makes ⇒ ⛔ the member does nothing to obtain it.
⭐ Since `2026-09-05-200` cl.4 (*"Phone-app member **should** reach the page"*) that path is a
**ratified property**, ⛔ not an incidental link.

⛔ **NO MIGRATION COST, and it is checked rather than assumed.** A changed address would ordinarily
break existing links — ⚠ but the surface is **"built is ⛔ not published"**: the deployment gate did
⛔ not lift with `-184`, and `deferred-work.md` still carries the token-plus-inbound-path obligation as
**BLOCKING ON DEPLOYMENT**. ⇒ there are ⛔ **no live public links to break**, and ⛔ no payer inherits a
404.

⛔ **WHAT THIS DISPOSITION DOES ⛔ NOT COVER.** ⛔ The **admin masking knob** is 11b.3a's and is
`super_admin`-only, so it is ⛔ not member-facing · ⛔ the **`page_weight_bytes`** un-measured facet is
governed by `#decision-2026-09-05-202` and its newly-set fourth-recording trigger, ⛔ not by this
section · ⛔ the **enumeration bound** was answered by `-184` and is ⛔ not re-opened here.

⭐ The baseline is untouched by this story — ⛔ no rise, ⛔ nothing to ratchet
([[project_friction_budget_baseline_ratchet]]).

---

**Story 11b.11 disposition (declaration affirmed — ⛔ NO new row, ⛔ no row retired, and ⛔ no row
amended)** — the nominee banking coordinates are WITHDRAWN from the public Sahyog Vivran surface
(`2026-09-04-190` cl.1–2 / `2026-09-04-191` cl.1–2, Trustee-ratified).

⭐⭐ **THIS IS A SUBTRACTION STORY, AND ⛔ A REDUCTION IS NOT A ROW.** The public drive page rendered
six nominee-bank values — bank, branch, account holder, account number, IFSC and UPI ID — and now
renders **one**: the nominee's name, under the ruled label *"Nominee Name"*. ⇒ ⛔ no new step, ⛔ no
new decision, ⛔ no new wait, ⛔ no data asked of anybody, ⛔ nothing gated. The 11b.10 precedent
directly above applies unchanged: *"a reduction is not a row."*

⛔⛔ **AND ⛔ NOBODY LOSES AN ACCESS THEY HAD, which is the check that matters and is ⛔ not assumed.**
The surface is **"built is ⛔ not published"** — the deployment gate has ⛔ not lifted, `deferred-work.md`
still carries the token-plus-inbound-path obligation as **BLOCKING ON DEPLOYMENT**, and ⛔ there are
⛔ no live public links. ⇒ ⛔ **no payer ever read a coordinate off this page**, so withdrawing them
removes ⛔ no path anyone was walking and retires ⛔ no declared friction.

⭐⭐ **THE ⛔ ONE PATH BY WHICH A MEMBER ACTUALLY PAYS A FAMILY IS UNTOUCHED, and that is asserted
rather than asserted-about.** Story 9.9's donor path
(`GET /api/v1/member/contribution/nominee-accounts`) keeps `accountHolderName`, the **FULL**
`accountNumber`, `ifsc`, `bankName` and `vpaPresent` — ⛔ unmasked, because a masked account number
⛔ cannot be transferred to. ✅ Pinned by a live-DB regression test added in this story (AC6).
⚠ **WIDENED AT STORY 8.17 — this list is now SIX, ⛔ not five.** `#decision-2026-09-10-212` cl.2
(Trustee-ratified, DR + KB), applying `-191` cl.1, adds the nominee's **`vpa`** (the UPI ID itself) to
this same donor path and renders it on the payment screen — ⛔ unmasked on the **same** ground stated
above: a masked UPI ID cannot be paid to either. ⭐ The regression test moved with it (six keys → seven
where a VPA exists, ⛔ still six where none does). ⛔ **The direction of travel is unchanged:** this is
the MEMBER path widening, ⛔ never the public one — the public arm stays withdrawn under `-190` cl.1.
⚠ It
shares ⛔ **no** code path with the public read, so the public withdrawal could ⛔ not have narrowed
it by accident — and a well-meaning sweep that "finished the job" there is exactly what that test
exists to fail.

⚠⛔ **ONE RESIDUAL IS STATED PLAINLY RATHER THAN LEFT TO BE DISCOVERED, and it is ⛔ still not a row.**
`2026-09-04-190` **cl.3** rules that a logged-in member sees the **complete banking information**,
including for a **FINISHED** drive. ⭐ That is **story F**'s (`11b-16`), which needs story E's member
drive list first. ⇒ between this story and F there is a window in which a `closed` drive's
coordinates sit on ⛔ **no** surface at all. ⛔ It is ⛔ not friction in this ledger's sense: the
contribution window on a `closed` drive is shut (FR-22's hard Day-15 close), so there is ⛔ no payer
with a payment to make and ⛔ no step anyone is being asked to take. ⭐ It is an **inversion against
`2026-09-04-189` cl.3** — recorded in the story record and closing at F — ⛔ not a friction charge.
⛔ Do ⛔ not "fix" it by restoring the public arm.

⭐ **AND THE INVARIANT THIS STORY IS MEASURED AGAINST MOVES IN THE SAFE DIRECTION.**
`2026-09-04-189` **cl.3** — *"a member must see MORE than the public, ⛔ never less"*, scoped to a
DATA CLASS by `2026-09-04-195` cl.1 — is satisfied **STRUCTURALLY**, by **LOWERING THE PUBLIC**,
⛔ never by widening the member. ⇒ ⛔ nothing was added to any member surface to make a comparison
come out right, which is the one way this could have become a friction event.

⛔ **WHAT THIS DISPOSITION DOES ⛔ NOT TOUCH.**
· **Story 11b.1's row** (*"visitor / mourner … finding a drive by DISTRICT + DATE + DRIVE CODE — ⛔
there is no search by the deceased member's name"*) is **CONFIRMED INTACT, ⛔ not amended and ⛔ not
retired**. It describes the **INDEX SEARCH**; this story touched ⛔ no index, ⛔ no filter and ⛔ no
name basis. ⚠ The 11b.10 section above already withdrew an overstatement about that row — ⛔ do ⛔ not
re-open it here.
· **`limits.search`** is unchanged — tightening or loosening it is **A DECISION** (`2026-09-02-183`
cl.5), ⛔ not a knob, and ⛔ nothing here moved it.
· The **admin masking knob** is `super_admin`-only ⇒ ⛔ not member-facing. ⚠⛔ Its STATUS did change —
after this story the masking machinery has ⛔ **NO PUBLIC CONSUMER** (`-190` cl.4 RETAINS the code) —
but a dormant `super_admin` control is ⛔ not friction on any payer.
· The **stage vocabulary**, the **target/meter** and the **member drive list** are stories **B**/**C**/
**D**/**E**'s and are ⛔ not in this story's diff.

⭐ **The baseline is untouched by this story — ⛔ no rise, ⛔ nothing to ratchet**
([[project_friction_budget_baseline_ratchet]]). ⚠⛔ **AND ⛔ NO IMPROVEMENT IS CLAIMED EITHER.** The
page unambiguously renders **less**, so `page_weight_bytes` can only have fallen — ⛔ but a
before/after delta was ⛔ **not captured** for this change, so ⛔ no number is stated and ⛔ no ratchet
is proposed on the strength of an inference ([[feedback_record_unattested_no_backfill]]). The gate's
own report is the record: ceiling unchanged, ⛔ no loosening, baseline **3942**.

---

**Story 11b.12 disposition (declaration affirmed — ⛔ NO new row, ⛔ no row retired, and ⛔ no row
amended)** — the public stage vocabulary becomes **Live · Closed · Verified**, from ONE shared copy
source, plus an info affordance (`2026-09-04-190` cl.5 / `-191` cl.3 / `-192` cl.1+cl.3 / `-193`
cl.1+cl.3, Trustee-ratified — Dhiraj Rahul + Kalpana Bharti).

⭐⭐ **THIS IS A NAMING-AND-DISCLOSURE STORY, AND ⛔ NEITHER OF THOSE IS A ROW.** ⛔ No new step, ⛔ no
new decision, ⛔ no new wait, ⛔ no data asked of anybody, ⛔ nothing gated. A visitor who could read
a drive's standing before can read it now — ⭐ the only difference is that the word is **true**. The
11b.10 / 11b.11 precedents above apply unchanged.

⭐⭐ **AND IT REMOVES FRICTION OF THE ONLY KIND THIS LEDGER CANNOT MEASURE: A FALSE BELIEF.** Three
strings on the live index told the public that the trust pays the family and that a family *"has not
yet been paid"*. `2026-09-04-192` establishes the trust ⛔ **never disburses** — colleagues pay the
nominee directly, so a family is paid **THROUGHOUT** a drive. ⇒ a reader who acted on that copy was
waiting for a payout step that ⛔ **does not exist**. ⛔ That is ⛔ not a declarable row (⛔ no payer
was asked for anything), ⚠ but recording it as *"copy only"* would understate what changed.

⛔⛔ **THE INFO AFFORDANCE IS ⛔ NOT A GATE, AND THAT IS THE CHECK THAT MATTERS.** `-192` cl.3's *"i"*
control ships as a native `<details>`/`<summary>` disclosure. ⭐ Every stage word remains fully
legible **with the disclosure shut** — the explainer **adds** an optional explanation and ⛔ hides
⛔ nothing behind a click. ⇒ ⛔ no payer must open anything to learn anything they had before.
⚠ It is deliberately ⛔ **not** a tooltip: hover is unreachable by keyboard **and by touch**, and
most members are on phones (family 13 check (c)).

⚠⛔ **AND THE MEASURED RISE IS STATED, ⛔ NOT GLOSSED — ⭐ THIS STORY HAS A NUMBER WHERE 11b.11 HAD
NONE.** The gate reports `member-public-web.page_weight_bytes` at **9445**, against the
baseline-of-record **3942** (Δ **+5503**) and the ceiling **512000**. ⭐ It **PASSES**, at ~1.8% of
ceiling. ⛔ The rise is ⛔ not disowned: it is the `<details>` explainer's CSS block — the **first**
disclosure pattern in `apps/public`, carrying the marker reset and the focus ring that Trap 4
requires — plus the longer honest copy that replaced the three false sentences.
⛔⛔ **THE BASELINE IS ⛔ NOT MOVED.** `friction-budget.yaml:82` says it in terms — *"⚠ A RISE IS NEVER
RATCHETED. Do not 'update the baseline to match'"* — and `detectRaisedBaselines` forbids an in-PR
raise anyway. ⇒ **3942 stands** ([[project_friction_budget_baseline_ratchet]] — the baseline is a
**best-ever ratchet**, ⛔ not a running total).

⛔ **WHAT THIS DISPOSITION DOES ⛔ NOT TOUCH.**
· **Story 11b.1's index-search row** is **CONFIRMED INTACT, ⛔ not amended and ⛔ not retired** — this
story touched ⛔ no filter, ⛔ no search dimension and ⛔ no name basis. ⚠ The 11b.10 section above
already withdrew one overstatement about that row; ⛔ do ⛔ not re-open it here.
· **`limits.search`** is unchanged — moving it is **A DECISION** (`2026-09-02-183` cl.5), ⛔ not a
knob, and ⛔ nothing here went near it.
· ⛔ **No `apps/mobile` component changed.** The one mobile file in this diff is a **resolution
test** — story **E** (`11b-15`) builds the app's first stage surface, and until it does there is
⛔ nothing on a member's phone for this vocabulary to make easier or harder.
· ⛔ **`outcome.under_funded` is untouched** (D2 closed **without** moving it), and the two dark
copy tokens `{amount}` / `{nominee_name}` are **authored and rendered ⛔ nowhere** — ⇒ ⛔ no payer
sees either, so ⛔ neither can be friction yet. ⭐ Story **D** lights them up and owes its own
disposition then.

⭐ **This disposition was written AFTER the implementation commit `4157b04d` existed**, ⛔ not against
an empty diff — AC-4 diffs **COMMITTED** history, so a declaration written first passes **vacuously**
(the defect `57778f72` demonstrated live and `7fe540f9` fixed).

---

**Story 11b.14 disposition (declaration affirmed — ⛔ NO new row, ⛔ no row retired, and ⛔ no row
amended)** — `live` drives are LISTED, each Live row carries a **progress bar** and the Panel's ruled
participation sentence, and the **nominee's name** reaches the index (`2026-09-04-189` cl.2 + cl.2(b),
`-190` cl.2 + cl.6 + cl.7, `2026-09-07-204`, `2026-09-07-205` — all Trustee-ratified).
⭐ Story 11b.12's own disposition ends *"Story **D** lights them up and owes its own disposition
then."* ⇒ this is that disposition.

⭐⭐ **THIS STORY ONLY EVER *GIVES*, AND A DISCLOSURE IS ⛔ NOT A ROW.** ⛔ No new step, ⛔ no new
decision, ⛔ no new wait, ⛔ no data asked of anybody, ⛔ nothing gated, ⛔ no affordance removed. A
visitor who could read the closed drives can still read them, unchanged, and now **also** sees the
drives that are still collecting. ⇒ the 11b.10 / 11b.11 / 11b.12 precedents apply unchanged: an
addition that costs the payer ⛔ nothing is ⛔ not declarable friction.

⭐⭐ **AND IT REPAIRS A FIVE-MONTH ABSENCE THAT THIS LEDGER COULD ⛔ NEVER HAVE MEASURED.** **FR-76**
— *"Active page near-real-time during live alert"* — has been a standing, un-superseded requirement
since the PRD and was cited in ⛔ **ZERO** implementation records until `2026-09-04-187` found it. The
public index has shipped for months **excluding the very drives FR-76 named as its live case**, on the
strength of an AC parenthetical and a code comment. ⇒ ⛔ nobody was ever *asked* for anything, so ⛔ no
row was ever payable — ⚠ but recording this as *"a listing predicate widened"* would understate it.

⛔⛔ **THE BAR IS ⛔ NOT AN AFFORDANCE, AND THAT IS THE CHECK THAT MATTERS.** It is **`aria-hidden`**
and **inert** — ⛔ nothing to click, ⛔ nothing to open, ⛔ nothing hidden behind it. `D6` removed the
shipped *"{confirmed} of {total} contributions confirmed"* label and its screen-reader twin, and the
Panel's **ruled sentence** beneath carries the meaning **in text, unconditionally** ⇒ ⛔ a
screen-reader user is asked to do ⛔ nothing a sighted reader is not, and ⛔ nothing is announced twice.
⭐ Its motion is CSS-only, fills **once** and honours `prefers-reduced-motion: reduce` (family 13
check (c); Story 0.10 P0-2c) — ⛔ no JS, and ⛔ no continuous animation on a page that is edge-cached
for five minutes and therefore ⛔ cannot honour one.

⛔⛔ **AND ⛔ NOBODY IS ASKED FOR THE NOMINEE'S NAME — IT IS A DISCLOSURE, ⛔ NOT A COLLECTION.** The
value was already collected at claim intake (6.8) and already published on the per-drive page
(`-190` cl.2). ⇒ ⛔ no consent screen, ⛔ no extra field, ⛔ no new form and ⛔ no new wait for any
payer. ⚠ **What it IS** — a NEW Tier-1 exposure on a NEW surface, whose **bulk-harvest** property was
put to the Panel and **ACCEPTED** — is governed at `2026-09-07-205`, ⛔ not here: this ledger measures
what a **payer is made to do**, ⛔ not what a page reveals.

⛔ **लक्ष्य COSTS ⛔ NOTHING BECAUSE IT RENDERS ⛔ NOWHERE.** `-190` cl.7(b)/(c) **STAND**: the figure
is `super_admin`-revealed, **default OFF**, and ⛔ no Pariwar has a visibility row ⇒ ⛔ nothing renders
at launch. ⚠ Whoever first switches it on meets `-189` cl.2(c)'s **Pool-Reality #2** concern, which is
recorded **against the switch**, ⛔ not withdrawn — but it is a **copy/comparison** concern, ⛔ not a
friction row.

⚠⛔ **AND THE MEASURED RISE IS STATED, ⛔ NOT GLOSSED.** The gate reports
`member-public-web.page_weight_bytes` at **11229**, against the baseline-of-record **3942**
(Δ **+7287**) and the ceiling **512000**. ⭐ It **PASSES**, at ~2.2% of ceiling. ⛔ The rise is ⛔ not
disowned: it is a **third table section** with its own heading, caption and stage help; the meter's
CSS (`@keyframes` + the reduced-motion block); **two** new columns on the archive tables (the nominee
name and the ruled sentence); and the ruled Live sentence itself. ⭐ `js_bundle_bytes` stays **0** —
⛔ this story ships ⛔ no client script at all.
⛔⛔ **THE BASELINE IS ⛔ NOT MOVED.** `friction-budget.yaml` says it in terms — *"⚠ A RISE IS NEVER
RATCHETED. Do not 'update the baseline to match'"* — and `detectRaisedBaselines` forbids an in-PR
raise anyway. ⇒ **3942 stands** ([[project_friction_budget_baseline_ratchet]] — a **best-ever
ratchet**, ⛔ not a running total).

⚠⛔ **ONE THING THIS STORY MAKES *SLOWER*, AND IT IS RECORDED RATHER THAN LEFT TO BE MEASURED LATER.**
Each index request now performs **up to 100** Tier-1 KMS decrypts, against **50** before — the
deceased member's name plus, now, the nominee's. ⭐ A **measured p95** harness ships with the story and
**RECORDS** the figure (`5.6ms` at the time of writing, over 10 consented drives). ⚠ Its limit is
stated: the harness uses a local encryption provider, so it is ⛔ **not** production KMS latency
([[project_measured_validation_framework]]). ⇒ ⛔ **not a declarable row** — a payer is asked for
⛔ nothing and waits on ⛔ no step of their own — ⭐ but it is the one cost this story genuinely adds,
and it is bounded by the discipline already installed on that call path
(`DIRECTORY_DECRYPT_CONCURRENCY = 8`, ⛔ never `Promise.all`).

⛔ **WHAT THIS DISPOSITION DOES ⛔ NOT TOUCH.**
· **Story 11b.1's index-search row** is **CONFIRMED INTACT, ⛔ not amended and ⛔ not retired** — this
story touched ⛔ no filter, ⛔ no search dimension and ⛔ no name basis. ⚠ Two earlier sections already
withdrew one overstatement about that row; ⛔ do ⛔ not re-open it here.
· **`limits.search`** is unchanged — moving it is **A DECISION** (`2026-09-02-183` cl.5), ⛔ not a
knob, and ⛔ nothing here went near it.
· **The cache policy is unchanged** — `s-maxage=300` stands. ⚠ FR-76's *"near-real-time"* is met by
that bound, **STATED** at the header itself (AC4), ⛔ never silently shortened: it is the same class
of control as the rate tier.
· ⛔ **No `apps/mobile` file changed at all.** `@twt/ui`'s `pool-progress` is **untouched** — the
2026-09-07 ruling made the shipped component's arithmetic the ruled arithmetic, so the member card
keeps its meter unchanged and its anti-widening gate was ⛔ never edited.

⭐ **This disposition was written AFTER the implementation commits existed**, ⛔ not against an empty
diff — AC-4 diffs **COMMITTED** history, so a declaration written first passes **vacuously** (the
defect `57778f72` demonstrated live and `7fe540f9` fixed).

---

**Story 8.16 disposition (declaration affirmed — ⛔ NO new row, ⛔ no row retired, and ⛔ no row
amended)** — the member-facing pool identity becomes **mode-resolved** on all four consumers of
`resolvePoolIdentity` (`2026-09-02-180` cl.1, Trustee-ratified; `2026-09-02-181`). ⚠ **AC-4's
attribution-on-change FIRED** — `MEMBER_FACING_PREFIXES` includes `apps/mobile/`, and this story edits
two mobile components — so the disposition is **owed and written**, ⛔ not skipped.

⭐⭐ **A NAME FORM IS ⛔ NOT FRICTION, AND THAT IS THE WHOLE OF IT.** This story changes **which string
is rendered** where a family is already named. ⛔ No new step, ⛔ no new decision, ⛔ no new wait, ⛔ no
data asked of anybody, ⛔ nothing gated, ⛔ no affordance added and ⛔ none removed. Sushil opens the
same card, in the same place, with the same CTA, and reads a fuller name than before. ⇒ the 11b.10 /
11b.11 / 11b.12 / 11b.14 precedent applies unchanged: **an addition that costs the payer ⛔ nothing is
⛔ not declarable friction.** ⛔ There is nothing here for a payer to pay.

⭐ **AND IT REMOVES A JOIN FROM THE CLIENT, ⛔ rather than adding one.** `ActiveContributionCard.tsx`
and `YogdaanBahiRow.tsx` each assembled the family label from a first-name/last-initial pair; both now
read one server-resolved field. ⇒ **less** client work on the member's device, ⛔ not more — and
`js_bundle_bytes` for the mobile facet is a **no-op** in this gate anyway (⛔ no measurable build
output for `member-app-native.*` yet), so this is recorded as a **direction**, ⛔ not a measured win.

⛔⛔ **THE PUBLIC-WEB FIGURE IS ⛔ NOT THIS STORY'S, AND IT IS ⛔ NOT SILENTLY ADOPTED.** The gate
reports `member-public-web.page_weight_bytes` at **11471** against the baseline-of-record **3942**
(Δ **+7529**), ceiling **512000** — ⭐ it **PASSES**, at ~2.2% of ceiling. ⚠ Story 11b.14's disposition
above recorded **11229**. ⇒ the **+242** difference arose **between** these two stories and is ⛔ **not
attributable here** — ⭐ **verified**: this story's diff touches ⛔ **no** file under `apps/public/`, and
the metric measures **byte-identical at HEAD and at HEAD~1's public-surface state (11471 both times)**.
⛔ Recorded as an observation, ⛔ not claimed and ⛔ not disowned; ⛔ and ⛔ **not** swept — attributing
it would need the story that produced it, ⛔ not this one
([[feedback_record_unattested_no_backfill]]).
⛔⛔ **THE BASELINE IS ⛔ NOT MOVED.** `friction-budget.yaml` says it in terms — *"⚠ A RISE IS NEVER
RATCHETED. Do not 'update the baseline to match'"* — and `detectRaisedBaselines` forbids an in-PR
raise anyway. ⇒ **3942 stands** ([[project_friction_budget_baseline_ratchet]] — a **best-ever
ratchet**, ⛔ not a running total).

⚠⛔ **THE ONE REAL COST THIS STORY ADDS, STATED RATHER THAN LEFT TO BE FOUND — AND IT IS ⛔ NOT A
FRICTION ROW.** Each member-facing read now performs **one additional query**: the Pariwar's stored
presentation mode. ⭐ It is bounded **by construction**, ⛔ not by hope: **+1 per REQUEST** on the API
side (the card and the whole passbook each read it once — ⛔ never per row, and ⛔ never per pool) and
**+1 per POOL** in the `apps/jobs` fan-out, sharing the round trip the identity join already opens.
⛔ It is ⛔ **not** per member: the cycle-open fan-out is *"one notification per member assigned to a
pool in that cycle"*, and the mode read sits **above** that loop. ⚠ A call-count spy asserts exactly
this at any roster size, so a future edit that drifts the read into the per-member path **fails**
rather than shows up on a bill. ⇒ a server-side query the member ⛔ never waits on as a step of their
own — ⛔ this ledger measures **what a payer is made to do**, ⛔ not what a server does for them.

⚠⛔ **AND THE PAID-CHANNEL COST WAS ⛔ MEASURED, ⛔ NOT ASSUMED — IT IS ZERO.** Consumer ④ is the
push → WhatsApp → **SMS** cascade, and SMS is reached **when push fails**. Segments, both locales ×
both alert kinds, against the **correct** ceiling (⭐ every one of these messages is **UCS-2** — Hindi
by script, English by the **₹** sign — so **70 / 67**, ⛔ **not** 160/153):
`hi` cycle-open **98u → 100u**, 2 → **2** seg · `hi` day-14 **101u → 103u**, 2 → **2** ·
`en` cycle-open **96u → 106u**, 2 → **2** · `en` day-14 **110u → 120u**, 2 → **2**.
⇒ ⭐ **MAX RISE: ZERO SEGMENTS.** ⛔ Nothing is routed. ⚠ The Hindi body was **already multi-segment at
any name length** (a 94-unit template before interpolation), which is why the artefact is *"before →
after"* and ⛔ never *"does it fit"*. ⭐ Guarded by a test (`apps/jobs/tests/sms-segment-cost.test.ts`),
⛔ not left as a one-off measurement — a later copy edit that pushes a message past a segment **fails
the suite**. ⛔ And exceeding would be **ROUTED**, ⛔ never absorbed, and ⛔ never a reason to narrow a
ruled scope.

⭐ **A11Y GOT *BETTER*, and it is worth naming because it was silently broken.** Four tamagui
`<Button>`s on these two components carried an `accessibilityLabel` and ⛔ **no** `accessible` prop. A
tamagui Button is `styled(View, …)`; an RN `View` is ⛔ not an accessibility element without it, so the
inner `<Text>` took focus and the label was ⛔ **never announced**. ⇒ ⭐ a screen-reader user is now
asked to do **less**, ⛔ not more.

⛔ **WHAT THIS DISPOSITION DOES ⛔ NOT TOUCH.**
· ⛔ **No public surface** — `/sahyog` and `/sahyog-vivran` render through `resolvePublicMemberName`,
⛔ never `resolvePoolIdentity`; `apps/public/**` is untouched.
· ⛔ **`limits.search`** and every rate tier are unchanged — ⛔ nothing here went near them.
· ⛔ **`public_name_presentation_mode` is ⛔ NOT renamed** and its **authority is unchanged**
(`super_admin` only, `2026-08-19-136` cl.3). ⛔ This story adds ⛔ no key, ⛔ no toggle and ⛔ no admin
UI — ⚠ so ⛔ **nobody's workflow gains a step**, which is the other way a governed setting could have
become friction.
· ⛔ **Story 11b.1's index-search row** is **CONFIRMED INTACT** — ⛔ not amended, ⛔ not retired; this
story touched ⛔ no filter, ⛔ no search dimension and ⛔ no name **basis** (only the name **form**).
· ⛔ **The publication BASIS is ⛔ not adopted** (`2026-09-04-198` cl.1) ⇒ ⛔ a member is ⛔ never made
to wait on, or qualify for, anything to see who died. ⭐ The opposite of a friction row.

⭐ **This disposition was written AFTER the implementation commit `f5df1fae` existed**, ⛔ not against
an empty diff — AC-4 diffs **COMMITTED** history, so a declaration written first passes **vacuously**
(the defect `57778f72` demonstrated live and `7fe540f9` fixed).

---

**Story 11b.15 disposition (declaration affirmed — ⛔ NO new row, ⛔ no row retired, and ⛔ no row
amended):** the member's drive list — a **FOURTH TAB** over every Sahyog Drive in the member's own
Pariwar (`apps/mobile/app/(tabs)/sahyog.tsx` + `components/drive-list/**`, its
`/api/v1/member/drive-list` read, and the `member-drive-list` i18n namespace).

⭐⭐ **IT ADDS A READ, AND A READ IS ⛔ NOT FRICTION.** UX Stance #2 / AR-60 declare **friction** — a
step a member is **made to take**. This surface asks a member for ⛔ **nothing**: ⛔ no field, ⛔ no
confirmation, ⛔ no OTP, ⛔ no step-up, ⛔ no acknowledgement, ⛔ no wait-state a member must clear.
It is reached by a **tab tap** on a bar the member already uses, and it renders. ⇒ ⛔ there is no
payer, so there is no row to write.

⭐ **AND IT REMOVES A STEP THAT DID EXIST.** Before it, the ⛔ only member-app path to a drive was
`SahyogVivranEntry` — a **link-out** on the My Pool card that hands a URL to
`Linking.openURL` and leaves the app for the public site, ⭐ and which shows the member's **own live
pool only**. A member wanting to see what their Pariwar's earlier drives came to had ⛔ **no path at
all**. ⇒ the fourth tab is strictly **fewer** steps to strictly **more** of the record.

⭐ **THE PAGINATION IS ⛔ NOT FRICTION EITHER, AND THE DISTINCTION MATTERS.** `page` + `limit` bound
what ⛔ **the server** returns; ⛔ they impose ⛔ no action on the member. ⚠ It is the same posture the
Story 11b.1 public-index row already covers for the public side — ⭐ and that row is **CONFIRMED
INTACT**: ⛔ not amended, ⛔ not retired. This story touched ⛔ no filter, ⛔ no search dimension and
⛔ no rate tier (there is ⛔ no search box on this surface at all — `2026-09-04-196` gives it three
states and ⛔ nothing else).

⭐ **A11Y IS NET-POSITIVE, BY CONSTRUCTION.** Every labelled container on the new surface declares
`accessible` **explicitly** — the tamagui `styled(View)` mechanism that silently dropped four labels
on the 11b.10/8.16 surfaces is ⛔ not repeated here, it is discharged at authoring. The three ruled
states (loading · empty · error) are each **ANNOUNCED**, ⛔ not merely reflected in a prop, and the
row's accessible name carries a **no-family variant** so an unresolvable name ⛔ cannot take the list
down. ⇒ ⭐ a screen-reader member is asked to do **less**, ⛔ not more.

⛔ **WHAT THIS DISPOSITION DOES ⛔ NOT TOUCH.**
· ⛔ **No public surface.** `apps/public/src/lib/sahyog-render.ts` appears in the AC-4 file list, and
⚠ that edit is a **REFACTOR WITH ⛔ NO BEHAVIOUR CHANGE**: two ruled money forms moved into
`@twt/i18n` so `apps/mobile` could share them rather than fork a Trustee-ratified number form, and
the file **re-exports** one and delegates the other. ⭐ Its own 44 tests pass unchanged, ⛔ and the
rendered output is byte-identical. ⛔ Nothing on `/sahyog` moved.
· ⛔ **No banking coordinate, ⛔ no contributor name, ⛔ no per-member amount, ⛔ no `spawned` row** —
⛔ so nothing here can become a disclosure the member must be walked through.
· ⛔ **`active-contribution` and everything a member OWES are untouched.** ⇒ ⛔ no member's obligation,
amount, deadline or eligibility changed, which is the other way a read surface could have created a
duty ([[project_friction_budget_baseline_ratchet]]).
· ⛔ **लक्ष्य adds ⛔ no step and ⛔ no gate for a MEMBER.** It renders where a `super_admin` has
switched `reveal_to_members` ON, and is **fail-closed** ⇒ ⛔ nothing renders for any Pariwar at launch.
⚠ The switch is an **admin** control that already exists (`2026-09-04-190` cl.7(c), shipped by
`11b-13`); ⭐ this story gives it its first **reader** and adds ⛔ no new admin UI, ⛔ no new key and
⛔ no new toggle — ⇒ ⛔ **nobody's workflow gains a step**.
· ⛔ **The tab-title i18n sweep is ⛔ NOT performed** (Trap 4). The fourth tab's title is `t()`-resolved;
the three pre-existing English literals are left as recorded debt. ⇒ ⛔ no member is made to re-learn a
bar they already navigate.

⚠ **THE ONE MEASURABLE COST, STATED RATHER THAN OMITTED:** the native bundle grows by one screen, one
component pair, one query hook and one i18n namespace. ⭐ `member-app-native.js_bundle_bytes` and
`page_weight_bytes` are both **`no-op — no measurable build output yet`** in the metric facet above, so
there is ⛔ **nothing to attest** against them and ⛔ no number is claimed here
([[feedback_record_unattested_no_backfill]]). ⚠ The list is **virtualized** (`@shopify/flash-list`,
UX-DR80's 10k-mobile contract) precisely so the cost is bounded by the **viewport**, ⛔ not by a
Pariwar's history. ⛔ Exceeding a ceiling, once one is measurable, is **ROUTED**, ⛔ never absorbed.

⭐ **This disposition was written AFTER the implementation commits `e9e5adcb` and `33409cba` existed**,
⛔ not against an empty diff — AC-4 diffs **COMMITTED** history, so a declaration written first passes
**vacuously** (the defect `57778f72` demonstrated live and `7fe540f9` fixed). ⚠ Verified in the
strongest available way: `pnpm friction:check` **FAILED** on this story's file list before this block
was written, and the failure is what this block answers.

---

**Story 11b.17 disposition (declaration affirmed — ⛔ NO new row, ⛔ no row retired, and ⛔ no row
amended):** the member's per-drive DETAIL — one drive in the member's own Pariwar, opened from the
11b.15 list by tapping a row (`apps/mobile/app/(contribution)/drive/[driveToken].tsx` +
`components/drive-detail/**`, its `/api/v1/member/drive-detail/:driveToken` read, the
`member-drive-detail` i18n namespace, and the navigation wiring on `components/drive-list/MemberDriveList.tsx`
that turns that row's `accessibilityRole` from `text` into a real `button` with a real handler).

⭐⭐ **IT ADDS A READ AND A TAP-THROUGH, AND NEITHER IS FRICTION.** UX Stance #2 / AR-60 declare
**friction** — a step a member is **made to take**. This surface asks a member for ⛔ **nothing**: ⛔ no
field, ⛔ no confirmation, ⛔ no OTP, ⛔ no step-up beyond the member session the list screen already
requires, ⛔ no acknowledgement, ⛔ no wait-state a member must clear. It is reached by a **row tap** on
a list the member already navigates (11b.15's own "declaration affirmed" surface), and it renders. ⇒ ⛔
there is no payer, so there is no row to write. The row's role change (`text` → `button`) is the FIX to
a defect the 11b.15 disposition never claimed as a virtue — a role implying interaction with no handler
— ⛔ not a new interaction being introduced.

⭐ **UNMASKED BANKING COORDINATES ARE A DISCLOSURE, ⛔ NOT A FRICTION.** AC3/AC4 render the claim's
nominee bank accounts unmasked (`accountHolderName`, `accountNumber`, `ifsc`, `bankName`, `branch`) —
strictly MORE sensitive than anything 11b.15 shows. ⚠ **The distinction the friction-budget framework
draws is about STEPS, ⛔ not about SENSITIVITY**: showing more does ⛔ not make a member DO more. ⛔ No
consent screen, ⛔ no re-authentication, ⛔ no "are you sure" gates the render — AC5's attributed audit
line is a SERVER-SIDE control (`emitAuthAudit`, this session's own 29-patch pass), invisible to the
member and imposing ⛔ zero interaction cost. ⚠ This is the SAME posture Story 3.3b's disposition takes
for manual-KYC review: a heavier DATA obligation on the system is ⛔ not automatically a heavier STEP
obligation on the member.

⛔ **WHAT THIS DISPOSITION DOES ⛔ NOT TOUCH.**
· ⛔ **No new admin UI, ⛔ no new toggle.** The लक्ष्य gate this screen also reads
(`reveal_to_members`) is the SAME admin control 11b.15's disposition already covers — this story adds a
second reader, ⛔ not a second control.
· ⛔ **No public surface.** `apps/public/tests/member-drive-detail-field-floor.test.ts` appears in the
AC-4 file list because it PINS a cross-namespace field-parity contract against the existing public
Sahyog Vivran detail page; ⛔ no `apps/public/src/**` page or route is touched, ⛔ no public-facing
behaviour changed.
· ⛔ **No payment, no obligation.** This screen is READ-ONLY (Task 2's own rule: "⛔ THIS MODULE DECIDES
A RENDER, ⛔ NEVER A BENEFIT") — the UPI ID that WOULD let a member act on what they see is
deliberately kept off this wire and lives on the payment screen instead (`#decision-2026-09-10-212`
cl.2, D3(D)) ⇒ ⛔ nothing here can become a step toward a payment obligation.
· ⛔ **A11Y is net-positive, by construction, for the same reason as 11b.15**: the row now carries a
real accessible role/handler pair instead of a dead `text` role, and this pass's own review closed a
dead-key title/a11y-label gap the original implementation shipped with (Group D findings above) — ⇒ a
screen-reader member is asked to do **less**, ⛔ not more, to reach the same information.

⚠ **THE ONE MEASURABLE COST, STATED RATHER THAN OMITTED:** the native bundle grows by one screen, one
large component (`MemberDriveDetail.tsx`), one formatting module, one query hook and one i18n
namespace. ⭐ `member-app-native.js_bundle_bytes` and `page_weight_bytes` are both
**`no-op — no measurable build output yet`** in the metric facet above, so there is ⛔ **nothing to
attest** against them and ⛔ no number is claimed here ([[feedback_record_unattested_no_backfill]]).
⛔ Exceeding a ceiling, once one is measurable, is **ROUTED**, ⛔ never absorbed.

⭐ **This disposition was written AFTER the implementation commits existed** (`ad65903f` through
`2e594f6b`), ⛔ not against an empty diff — AC-4 diffs **COMMITTED** history, so a declaration written
first passes **vacuously**. ⚠ Verified in the strongest available way: `ci:local`'s `friction-budget`
job **FAILED** on this story's file list (this branch's first push) before this block was written, and
the failure is what this block answers.

---

**Story 11b.20 disposition (declaration affirmed — ⛔ NO new row, ⛔ no row retired, and ⛔ no row
amended):** the ratified §8.1 message block on the PUBLIC per-drive Sahyog Vivran page — one new pure
module (`apps/public/src/lib/sahyog-vivran-message-block.ts`), one new last `<section>` on
`apps/public/src/pages/sahyog-vivran/[driveToken].astro`, and the tests that pin them.

⭐⭐ **IT ADDS A SENTENCE AND A TWO-CELL TABLE TO A PAGE A VISITOR ALREADY READS, AND NEITHER IS
FRICTION.** UX Stance #2 / AR-60 declare **friction** — a step a person is **made to take**. This block
asks the reader for ⛔ **nothing**: ⛔ no field, ⛔ no confirmation, ⛔ no OTP, ⛔ no acknowledgement, ⛔ no
wait-state, and ⛔ no control of any kind. It is a `<section>` holding a `<table>` and `<p>` elements, with
⛔ no `<script>`, ⛔ no `title=`, and ⛔ no role that implies interaction (the page tests assert each).
⇒ ⛔ there is no payer, so there is no row to write.

⭐ **A SILENCE IS ⛔ NOT A FRICTION EITHER.** The block renders ⛔ nothing at ₹0, ⛔ nothing on the outage
path, and ⛔ nothing when the matrix suppresses the amount (`-216` cl.1). A visitor to such a page sees the
page as it was before this story; nothing is asked of them and nothing is withheld that they had.

⛔ **WHAT THIS DISPOSITION DOES ⛔ NOT TOUCH.**
· ⛔ **No new control, ⛔ no toggle, ⛔ no admin surface.** Every value the block shows (the amount, the
deceased member's name, the district, the nominee holder name) was ALREADY rendered on this page under its
own matrix verdict; the block re-arranges published values and mints ⛔ no field id.
· ⛔ **No member-app surface.** The member-side block is `11b-17`'s, covered by its own disposition above.
· ⛔ **No new client code.** The page ships ⛔ no `<script>` for this block, so ⛔ no JS is added to
`member-public-web`.

⚠ **THE MEASURABLE COST, STATED RATHER THAN OMITTED:** this branch's `pnpm friction:check` reports
`member-public-web.js_bundle_bytes` **0** ≤ ceiling 153 600 and `member-public-web.page_weight_bytes`
**11 471** ≤ ceiling 512 000, both PASS. ⚠ ⛔ **The 11 471 is the gate's whole-output figure, ⛔ not this
block's own weight**, and ⛔ no per-block delta was measured, so ⛔ none is claimed
([[feedback_record_unattested_no_backfill]]). ⛔ Exceeding a ceiling is **ROUTED**, ⛔ never absorbed.

⭐ **This disposition was written AFTER the implementation commits existed** (`2e287b2e` and the review
patches `b5d84fbb`), ⛔ not against an empty diff — AC-4 diffs **COMMITTED** history, so a declaration
written first passes **vacuously**. ⚠ Verified in the strongest available way: `ci:local`'s
`friction-budget` job **FAILED** on this story's file list (this branch's first push, and again on a
direct re-run) before this block was written, and the failure is what this block answers. ⚠ The story's
own Dev Record reported `ci:local` 34/34 green BEFORE that first commit landed on the branch; the gate
could not see the change until it was committed.

---

**Story 11b.21 disposition (declaration affirmed — ⛔ NO new row, ⛔ no row retired, and ⛔ no row
amended):** the member contributor list (`apps/mobile/components/contributor-list/`, mounted on the
contributors route, the Nominee Console and the home tab's "View contributors" entry) now shows each
contributor's MODE-RESOLVED name and keeps a withheld name's row as `A contributor` / `एक सहकर्मी`
(`#decision-2026-09-19-224`, `2026-09-18-222`).

⭐ **THE RENDER CHANGE ASKS THE MEMBER FOR NOTHING.** A longer name and one more row per withheld contributor
are text in a list the member already reads: ⛔ no field, ⛔ no confirmation, ⛔ no OTP, ⛔ no control. The
placeholder row is announced by the SAME `row_a11y` string as every row (`-224` D5), so a screen-reader
member hears one row per contributor, ⛔ with no new interaction.

⚠⚠ **THE ONE CANDIDATE FRICTION, WEIGHED — AND WHY IT IS ⛔ NOT A ROW.** `-224` D6 stops persisting this
query (`gcTime: 0`) and removes the retired cached entry, because the payload now carries colleagues' FULL
legal names and `-172` recorded an erased name surviving offline in MMKV for up to 7 days. The cost is
real: on a COLD start or OFFLINE, the list shows its loading placeholder instead of the cached list, and the
home tab's "View contributors" entry is ABSENT until the first fetch succeeds (`ViewContributorsEntry`
returns `null` without `data`). ⭐ It is ⛔ not friction in AR-60's sense — ⛔ no step is added that the
member must TAKE; nothing they do changes the outcome, and online the list appears on the first fetch as
it did before a cache existed. It IS a loss of OFFLINE AVAILABILITY, and it is stated here so it cannot be
lost: **paid by** every member opening the list cold or offline; **protects** colleagues who exercised
erasure (their names no longer outlive the API on a handset) and every contributor's full name at rest in
plaintext MMKV. ⛔ If a later review classes a cold-start wait as friction, that is a ROUTED product call
(an `optional` row), ⛔ not something to absorb here.

⚠ **THE MEASURABLE COST:** ⛔ none is claimed. `member-app-native.js_bundle_bytes` is
**`no-op — no measurable build output yet`**; the change adds one small pure module
(`pool-contributors-cache.ts`) and ⛔ no screen. ⛔ Exceeding a ceiling, once one is measurable, is
**ROUTED**, ⛔ never absorbed ([[feedback_record_unattested_no_backfill]]).

⭐ `pnpm friction:check` was run AFTER the implementation commit existed — AC-4 diffs **COMMITTED**
history, so a pre-commit run passes vacuously (the 11b.20 lesson). The result is recorded in the story's
Dev Agent Record.

---

**Story 11b.4a disposition (ONE NEW ROW — the take-down; ⛔ no row retired, ⛔ no row amended):** Story 11b.4a renders the family's
approved memorial on the PUBLIC per-drive Sahyog Vivran page (`apps/public/src/pages/sahyog-vivran/[driveToken].astro`,
`apps/public/src/components/FamilyMemorial.astro`, the photo endpoint `…/[driveToken]/memorial-photo.ts`), adds the helpline's
take-down at the nominee's request, and re-words / adds two lines on the family's outcome screen
(`apps/mobile/app/(memorial)/outcome.tsx` — `outcome.taken_down`, the reworded `outcome.approved_with_omissions`).

⭐⭐ **THE NEW ROW IS THE TAKE-DOWN, AND IT IS A REAL, FORCED STEP.** UX Stance #2 / AR-60 declare **friction** — a step a person is
**made to take**. A family who wants the memorial removed cannot do it in the app: the nominee who sent it phones the helpline,
is called back on the number recorded for them, and only then is the request recorded (`-412` MP7). Anyone else who calls is
listened to and asked to have the nominee call (`-395` item 3; `-411` item 1 — ⛔ no one else even when that nominee has died or
been replaced, a cost the Panel accepted). And for a memorial the Trust approved exactly as written, every smaller fix passes
through the take-down (`-412` MP8 (b), accepted by `-411` item 4). ⇒ the payer is the family, the protected thing is that only the
person who gave the permission takes it back, and the step is forced — there is ⛔ no other route.

⛔ **WHAT ADDS ⛔ NO FRICTION (and so ⛔ no row):** the public page's memorial section is READ, ⛔ never acted on — ⛔ no field, ⛔ no
control, ⛔ no confirmation, ⛔ no `<script>`; the photo loads lazily from the page's own route. The family's outcome screen gains
one sentence for `taken_down` and re-words one (a part left out is ⛔ not marked on the page — `-411` item 3); ⛔ no new step.

⚠ **THE MEASURABLE COST, STATED RATHER THAN OMITTED:** `pnpm friction:check` on this branch reports
`member-public-web.js_bundle_bytes` **0** ≤ ceiling 153 600 and `member-public-web.page_weight_bytes` **11 471** ≤ ceiling 512 000
— byte-identical to the 11b.14 / 11b.22 figure: the section ships ⛔ no extracted CSS (its frame rides inline styles and existing
utilities). ⚠ That metric counts STATIC client assets only; the memorial's DYNAMIC HTML is ⛔ not measured by it — a section is a
heading, one `<p>` per paragraph and (with a photo) a three-element frame, plus the family's own words (at most 6 000 characters —
11b.4 AC7). ⭐ The PHOTO is one re-encoded JPEG (fit 960 × 1200, q82, ⛔ no metadata), measured on two 3000 × 4000 fixtures: a
photo-like image → **21 501 bytes** (900 × 1200); full-frame noise, the worst case for JPEG → **147 903 bytes** — both under the
story's ~250 KB expectation. ⚠ Until an edge cache exists every request re-encodes it (`deferred-work.md`, 11b.4a; Row 41 (p)).

⭐ **THE DYNAMIC HTML, MEASURED (the code review's fix round, 2026-10-27 — AC15):** a real `astro build` of `apps/public` served against a
stub API, `/sahyog-vivran/<token>?lang=en` fetched four times. A drive with ⛔ no memorial: **6 655 B** of HTML. Words only: **+536 B**
(153 B of that is the words themselves). Photo only: **+633 B**. Words and photo: **+926 B** — about **773 B of fixed markup** (the section,
its heading, the paragraph wrappers, the frame and the `<img>`) plus the family's own words, which add their UTF-8 bytes (≤ 6 000
characters, 11b.4 AC7). ⛔ No CSS is added (the static `page_weight_bytes` stayed **11 471** and `js_bundle_bytes` **0**). The figures use the
English heading and a short Devanagari fixture.

⭐ **This disposition was written AFTER the implementation commits existed** (`813c26e9`, `ea1f03e0`, `eeb11b16`, `8d18a529`, `f7b74a2a`) — AC-4 diffs **COMMITTED**
history, so a declaration written first passes **vacuously**. ⚠ `pnpm friction:check` was run on that history FIRST and **FAILED**
(AC-4: member-facing surface touched, `friction-budget.md` unchanged); this block is what that failure answers.

---

**Story 11b.22 disposition (declaration affirmed — ⛔ NO new row, ⛔ no row retired, and ⛔ no row
amended):** the contributor SET-SIZE line on the PUBLIC per-drive Sahyog Vivran page
(`apps/public/src/pages/sahyog-vivran/[driveToken].astro`) now reads `Contributors: N` /
`योगदानकर्ता: N` from its own key, `value.contributor_total`, instead of sharing the confirmed-contribution
EVENT count's `N confirmed` (`#decision-2026-09-19-225`).

⭐⭐ **IT RE-WORDS ONE LINE THE VISITOR ALREADY READS, AND ASKS THEM FOR NOTHING.** UX Stance #2 / AR-60
declare **friction** — a step a person is **made to take**. The change swaps the words on one `<p>`: ⛔ no
field, ⛔ no confirmation, ⛔ no OTP, ⛔ no acknowledgement, ⛔ no wait-state, ⛔ no control, and ⛔ no new
element. Both figures stay on the page; ⛔ neither is dropped. ⇒ ⛔ there is no payer, so there is no row
to write.

⛔ **WHAT THIS DISPOSITION DOES ⛔ NOT TOUCH.** ⛔ No new value is disclosed (the set size was already
rendered); ⛔ no member-app surface; ⛔ no client code (the page ships ⛔ no `<script>` for it).

⚠ **THE MEASURABLE COST, STATED RATHER THAN OMITTED:** this branch's `pnpm friction:check` reports
`member-public-web.js_bundle_bytes` **0** ≤ ceiling 153 600 and `member-public-web.page_weight_bytes`
**11 471** ≤ ceiling 512 000, both PASS — the same whole-output figures as 11b.20, ⛔ not a per-change
delta; ⛔ none is claimed ([[feedback_record_unattested_no_backfill]]).

⭐ **This disposition was written AFTER the implementation commit existed** (`473de3ca`) — AC-4 diffs
**COMMITTED** history, so a declaration written first passes **vacuously**. ⚠ `pnpm friction:check` was
run on that commit FIRST and **FAILED** (AC-4: member-facing surface touched, `friction-budget.md`
unchanged); this block is what that failure answers.

---

**Story 6.18 disposition (code review 2026-09-20 — declaration AFFIRMED and its scope NARROWED; ⛔ NO new row, ⛔ no row retired):** the
2026-09-20 code review changed two member-facing files, `apps/mobile/app/(claim)/nominee-review.tsx`
and `apps/mobile/components/life-events/NomineeForm.tsx`.

⭐⭐ **BOTH CHANGES REMOVE FRICTION THE DECLARED ROW NEVER INTENDED TO CHARGE.** UX Stance #2 / AR-60
declare **friction** — a step a person is **made to take**. Neither change adds a field, a
confirmation, an OTP, a wait-state or a control. What they do:

1. **The English-script gate stopped refusing names it was always meant to accept.** iOS smart
   punctuation rewrites `'` to U+2019 as the filer types, so `D'Souza` — one of the very forms the
   row's own wording contemplates — arrived as `D’Souza` and was refused with *"Please enter the
   name in English"*, with nothing on screen to explain what was wrong with it. A non-breaking space
   in a pasted name did the same. The predicate now accepts those shapes (and the three client forms
   import ONE shared predicate instead of hand-rolling the regex, so the app and the server can no
   longer disagree). ⇒ the declared payer pays **strictly less** than the row already declares.
   ⛔ The row is NOT retired: the friction it describes — a family may not type a Devanagari name —
   is unchanged and still forced. ⛔ And accented Latin letters are still refused, an explicit
   decision (BigDev, 2026-09-20), ⛔ not an oversight.

2. **The "bank details need correcting" banner stopped inviting an edit the server refuses.** A live
   correction record sits at `verifier_approved` / `reversed` / `state_trustee_freeze` — ⛔ none of
   them member-writable. The app was telling a grieving family to correct the details below and
   showing them an editable form; their save came back a generic 409. `-227` cl.10 never asked the
   family to act: it asks the DISTRICT ADMIN to contact them, take the corrected details and send
   the claim back up. Outside the collection window the screen now says that and offers ⛔ no edit.
   ⇒ this REMOVES a forced step (a doomed form submission) rather than adding one, so there is
   ⛔ no payer and ⛔ no row to write.

⛔ **WHAT THIS DISPOSITION DOES ⛔ NOT TOUCH.** ⛔ No new value is disclosed; ⛔ no new member-facing
element; ⛔ no change to what the family must supply (both bank accounts remain mandatory under
`2026-09-19-226` cl.7, which is the claim-filing condition the ruling set and ⛔ not a friction this
review introduced).

⭐ **This disposition was written for changes that are UNCOMMITTED at the time of writing**, so
`pnpm friction:check` reported the AC-4 failure it answers against the working tree. ⚠ AC-4 diffs
**COMMITTED** history ([[project_friction_budget_baseline_ratchet]]), so once these changes land the
gate reads this block; ⛔ no measured delta is claimed for the two mobile files
([[feedback_record_unattested_no_backfill]]).

---

**Story 6.23a disposition (declaration affirmed — ⛔ no new row: a test title only, ⛔ no member-facing change):** the
story's ONE `apps/mobile/` change is the TITLE of one unit test, `apps/mobile/tests/unit/nominee-history-copy.test.ts`
(*"the CORRECTION picker offers only KNOWN relationships …"*), which now records that the proposal-side refusal of
`other` — written as an engineering reading of `-237` cl.2 — has been **ratified by `2026-09-28-261` C1** (`-278` NW11).
⛔ No test body, ⛔ no app code, ⛔ no copy, ⛔ no screen and ⛔ no step a member or a family is made to take changes; the
picker offered ⛔ `other` before and still does not. ⇒ there is ⛔ no payer and ⛔ no row to write, and ⛔ no row is
retired. Everything else Story 6.23a builds (the nominee-change warnings, the warning reason, the late-warning reason
and the Super Admin's reason list) is STAFF-facing (`apps/admin`, `apps/api`, `packages/*`) — ⛔ member-facing nowhere.

⭐ **This disposition was written for changes that are UNCOMMITTED at the time of writing.** ⚠ AC-4 diffs **COMMITTED**
history ([[project_friction_budget_baseline_ratchet]]), so the gate reads this block once the change lands.

---

**Story 6.24a disposition (ONE new row — the closed claim's helpline screen; ⛔ no row retired):** the story's member-facing
changes are `apps/mobile/app/(claim)/closed-helpline.tsx` (new), `app/(claim)/index.tsx`, `lib/claim-entry-gate.ts`,
`lib/fetch-claim-entry-outcome.ts`, `lib/closed-helpline-copy.ts` (new), `lib/death-certificate-view.ts`, `lib/appeal-status.ts`
and their unit tests. Two of them change what a family is made to do:

1. ⭐ **ADDS friction — the new row above.** A filed claim the server reports `claim_closed` (closed because another claim
   for the death won its appeal — `-262` FQ5 A) routes to a calm *"This claim has been closed. Please call the helpline."*
   screen, ⛔ never the filing wizard (RF12 v1.3). Payer: that family. Protects: the death against a further claim minted
   beside the overturned one (`2026-10-08-294` §2 (b)). Forced on the device that holds the pointer.
2. ⭐ **REMOVES friction (⛔ no row).** A pointer claim on which a suspicion refusal STANDS now reads `claim_live: false`, so the
   device that filed it reaches the wizard — the refile `-261` D4 B keeps apart (RF2 v1.1) — instead of the shepherd screen
   of a refused claim.

⛔ **Not friction:** the certificate notice's `closed` status (words only — ⛔ no upload, ⛔ no new step); `appeal-status.ts`'s
`closed` value (⛔ mounted on no screen — `AppealStatusCard` is unmounted, RF14 v1.3). Everything else 6.24a builds (the
wait, the 90-day limit, the reason lock, the console section, the helpline appeal screen) is STAFF-facing (`apps/admin`,
`apps/api`, `packages/*`).

⭐ **Written AFTER the changes were committed**, when the pre-push `ci:local` run reported the AC-4 failure this block answers
(the story's earlier green `friction:check` runs read uncommitted work — [[project_friction_budget_baseline_ratchet]]).
⛔ No measured delta is claimed for the mobile files ([[feedback_record_unattested_no_backfill]]).

**Story 6.30 disposition (⛔ no new row — the link REMOVES friction; "install the app, then open the link again" decided ⛔ not a new declared cost):** the
story's member-facing changes span BOTH apps. `apps/mobile`: `app.config.ts` (replaces `app.json` — the non-production identity
is byte-for-byte the prototype's), `lib/link-target.ts` (new), `lib/session.ts`, `lib/session-context.tsx`, `app/_layout.tsx`,
`app/(auth)/otp.tsx`, `app/+not-found.tsx`, `app/(peer-request)/` (new — the route shell), `components/peer-request/
PeerRequestSlot.tsx` (new) and their tests. `apps/public`: `pages/peer-request.astro` (new — the plain fallback page),
`pages/.well-known/*.ts` (new — two JSON files for the OS verifiers, ⛔ seen by no person), `layouts/PublicShell.astro`
(`hideLanguageToggle`), `lib/peer-request-render.ts`, `lib/well-known.server.ts` and their tests.

1. ⭐ **REMOVES friction (⛔ no row).** A link in a text now opens the app AT the screen it names; a member without a session
   logs in and is RETURNED there (`2026-10-10-312` AL6) instead of landing on the home tab; a member whose 90-day login
   expired now reaches the login screen instead of an error (AL6 (i)); a link the app cannot place shows a calm bilingual
   "this page could not be opened" with "Go to home" and the helpline, instead of the template's English "Oops!" (AL14).
2. ⭐ **The fallback page — decided ⛔ not a new declared cost.** A phone WITHOUT the app sees static words (Hindi first, then
   English): open the app, the request is on its home screen, or install it and open the link again — or call the helpline in
   the message. ⛔ No form, ⛔ no login, ⛔ no field, ⛔ no number asked (Invariant 2; ADR-0022's public shell). The cost "you need
   the app to answer" is ⛔ not introduced here: before 6.30 the link could open nothing at all, and answering only in the app is
   6.27's design (`-303` Q1 A; 6.27 PM21), whose member flow 6.27a declares when it lands. The page adds ⛔ no scoped style
   (it rides `PublicShell`'s stylesheet) ⇒ ~0 bytes of its own beyond the shell.
3. ⛔ **Not friction:** the `/peer-request` route shell (one line + the helpline until 6.27a fills it — ⛔ no step);
   `app.config.ts` (build configuration — ⛔ no member-visible change for any non-production build); the two `.well-known`
   files (read by the OS, never shown).

⛔ No measured delta is claimed for the mobile files ([[feedback_record_unattested_no_backfill]]); the public build's
page-weight run (`apps/public` `pnpm build`, 2026-10-10) reported `aggregate js=0`.

---

**Story 6.28 disposition (declaration AMENDED — the 6.24a closed-claim row's cause widened; ⛔ no new row, ⛔ no row retired):**
the story's member-facing changes are `apps/mobile/app/(claim)/relationship.tsx`, `lib/claim-entry-gate.ts`
(`mayRecordClosedClaimPointer`), the comment-only edits in `app/(claim)/closed-helpline.tsx`, `lib/closed-helpline-copy.ts` and
`lib/death-certificate-view.ts`, and the gate's unit test.

1. ⭐ **The SAME friction, a second cause (the row above, amended).** `2026-10-11-318` Q1 A pays a death ONCE: when another
   claim of the death is already being paid, a family's open claim is CLOSED (OP4), and a NEW filing for such a death is closed
   at the moment it is made (H(ii)). The intake answers `state: 'closed'`; `relationship.tsx` then routes to the SAME calm
   closed screen 6.24a built (⛔ never the consent / document steps — uploads are refused on a closed claim) and records the
   filed-claim pointer only when ⛔ none is on record or the recorded claim reads terminal, so re-entry reaches the screen
   through 6.24a's `claim_closed` bit. Payer: that family (they call the helpline). Protects: the members' second payment
   for one death out of what the other bereaved families receive. Forced. ⛔ No new words — `closed.*` unchanged (Q3 A: ⛔ no
   text either).
2. ⛔ **Not friction:** the comment re-wording (both closure causes named); OP11's removal of the 30-day window makes a later
   filing JOIN the live claim of the death instead of minting a second one — the family sees the existing claim, ⛔ no new step.

Everything else 6.28 builds (the guard, the commit re-check, the closures, the warning, the console section, the banners and
"Close this claim", the inspector's lines) is STAFF-facing (`apps/admin`, `apps/api`, `packages/*`).

⭐ **Written AFTER the changes were committed**, when the story's own `ci:local` run reported the AC-4 failure this block
answers ([[project_friction_budget_baseline_ratchet]]). ⛔ No measured delta is claimed for the mobile files
([[feedback_record_unattested_no_backfill]]); ⛔ not demonstrated on a device (the mobile app has ⛔ no screen-render harness).

---

**Story 6.27a disposition (ONE new row — the neighbour's few short questions; ⛔ no row retired):** the story's member-facing
changes are `apps/mobile/components/peer-request/` (the slot 6.30 left — FILLED — plus `PeerQuestionnaire.tsx`,
`PeerRequestList.tsx`, `PeerRequestEntry.tsx`, `PeerRequestNotOpenable.tsx`, `usePeerRequestQueries.ts`), `lib/peer-request.ts`,
`lib/peer-request-api.ts`, `app/(tabs)/index.tsx` (the home card), `components/panchayat/PanchayatNoticeboard.tsx` (the
notice-strip item beside `<PollsEntry />`) and their tests (`tests/unit/peer-request.test.ts`; `app-link-route-map.test.ts`
amended, ⛔ deleted).

1. ⭐ **The new row (above).** Payer: a member the Trust chose and TEXTED about a reported death. Protects: the Panel's
   check with neighbours (FQ10 A — a signal, ⛔ a gate). Optional: ⛔ nothing forces a neighbour to answer, and only the first
   question is required once they start. ⭐ The design pays the LEAST friction the rulings allow: two or three questions a page,
   saved as they go, a closing note BEFORE Submit (`-304` Q6 A), Submit only locks what is already saved (BigDev 2026-10-10),
   and the helpline is on every page for a neighbour who would rather speak.
2. ⛔ **Not friction:** the home card and the notice-strip item (they appear ONLY when a texted request is open, and say so —
   ⛔ a step); the not-openable state (a calm line + the helpline instead of an error — the friction goes DOWN).
3. ⚠ **DARK until 6.27c:** a member sees ⛔ any of it until the Trust texts them (`send_outcome = 'accepted'` — the server answers
   one 404 otherwise), and 6.27c waits for roster Row 27 — so ⛔ no member pays this row before go-live.

⛔ No measured delta is claimed for the mobile files ([[feedback_record_unattested_no_backfill]]); ⛔ not demonstrated on a device
(the mobile app has ⛔ no screen-render harness).

**2026-10-12 review follow-up (6.27a, working tree):** the same row also covers the member-scoped cache policy in
`components/peer-request/peer-request-cache.ts` and the shared in-memory save editor in
`packages/api-client/src/peer-answer-editor.ts`. Saves are ordered; no extra normal-flow question or confirmation is added.
Leaving with unsaved answers and editing during Submit are blocked so a chosen answer is not lost. A failed Submit offers
Retry with the same key; invalid answers remain visibly unsaved. The helpline similarly waits for its saves and protects a
caller change / route departure while answers remain unresolved. Four new en/hi chrome strings stay under Row 28's existing
human-review hold. The new mobile `peer-questionnaire-render.test.ts` mounts real React with native primitives mocked in
jsdom; this is **not native/device validation or an FR-95 measurement**. No measured delta or device sign-off is claimed.

**Story 6.36a disposition (ONE new row — where the member works; ⛔ no row retired):** the story's member-facing changes are
`apps/mobile/app/(signup)/workplace.tsx` (new — the signup step between KYC and nominees), `lib/wizard-steps.ts` (the step
inserted) and `app/(signup)/kyc.tsx` (its next step), `app/(life-events)/posting.tsx` (REWORKED — Story 3.9's free-text "Posting"
screen became "Workplace": the current workplace, the history and *"I have been transferred"*), `app/(life-events)/index.tsx`
(the hub card's words), `components/workplace/` (new — `WorkplacePicker.tsx`, `useWorkplaceQueries.ts`), `lib/workplace.ts`,
`lib/workplace-i18n.ts`, `lib/idempotency-key.ts` (new — `newIdempotencyKey` MOVED from `lib/peer-request.ts`, re-exported there)
and their tests (`tests/unit/workplace.test.ts`, `tests/unit/workplace-copy.test.ts`).

1. ⭐ **The new row (above).** Payer: every member, once at signup and again at each transfer. Protects: who the Trust asks
   about a member's death — the colleagues at their school or office (`-310` CF4 A), ⛔ strangers from the district. `forced`:
   the signup step is REQUIRED and ⛔ skippable (SW7) — a member who skipped it would have ⛔ colleague to ask. ⭐ The design
   pays the LEAST friction the rule allows: the step ⛔ never BLOCKS a signup (four answers, each valid: a school · an office ·
   *"My workplace isn't listed"* · *"I have retired"*); the search is type-to-find by name OR village under ONE district,
   ⛔ a district → block → school tree of codes nobody knows (SW4); the date is one typed field; and a Pariwar with ⛔
   imported list keeps today's single district box (SW7).
2. ⛔ **Not new friction:** the Life Events screen replaces a screen that already asked for a district on every transfer
   (Story 3.9) — it now asks for the workplace and its date instead, and shows the member their own history.
3. ⚠ **What the member pays that is ⛔ visible here:** a member whose workplace is not on the list waits for a Pariwar Admin's
   suggestion and must confirm it (6.36c builds that question) — until then they have ⛔ workplace for the selection.

⛔ No measured delta is claimed for the mobile files ([[feedback_record_unattested_no_backfill]]); ⛔ not demonstrated on a device
(the mobile app has ⛔ no screen-render harness for these screens — their logic is unit-tested in `lib/workplace.ts`).
`apps/public` is ⛔ touched ⇒ the page-weight baseline is unchanged and is ⛔ ratcheted
([[project_friction_budget_baseline_ratchet]]).

**Story 6.36b — people who know me (the new row above).** Member-facing changes: `app.config.ts` (the `expo-contacts`
plugin and `blockedPermissions`; the prototype fixture), `app/(life-events)/known-people.tsx` and `known-people-find.tsx`
(new), the Life Events hub card, `components/known-people/` (new — the home card and the notice-strip item beside
`<PollsEntry />`), `lib/known-people*.ts`, `lib/phone-normalize.ts`, `lib/trust-name.ts`, `lib/session-context.tsx` (the
caches cleared) and their tests.

1. ⭐ **The new row.** Payer: a member who CHOOSES to name people who know them. Protects: who is asked about the member's
   death when no colleague can be (CF4 A (2)). **`optional`** — ⛔ nothing in signup or the member loop requires it (SW16
   (1): ⛔ a signup step); the member opens it from Life Events. The design pays the LEAST friction the rulings allow: ONE note
   in the app (BigDev's words — `-309`), the system prompt once, the matches already found (⛔ typing numbers), a search box,
   ticks up to the free slots, and ONE tap per invite. Without the permission: iOS's system picker (⛔ permission) or, on
   Android, a typed number (SW13).
2. ⭐ **The named member's side** — *"[Name] has named you as someone who knows them. Do you know him/her?"* with *"[Name]
   will see your answer."* ABOVE the two answers; a request ⛔ answered simply lapses after 30 days. ⛔ No SMS, push or
   WhatsApp — the home card and notice-strip item appear ONLY while a request naming the member is open. Answering is
   `optional`: ⛔ nothing forces an answer.
3. ⚠ **Only an `active` member** may use any of it (one plain message otherwise — AC10); the caps (3 matching requests a
   day, 2,000 numbers in 30 days, 10 asks a day) are refusals a normal member ⛔ meets.
4. ⚠ **Go-live waits for Row 31** (counsel's basis for sending contacts to the Trust — (a); the Play Console contacts
   declaration and Apple's usage string — (d)) — ⛔ a merge blocker.

⛔ No measured delta is claimed for the mobile files ([[feedback_record_unattested_no_backfill]]); ⛔ not demonstrated on a device
(the mobile app has ⛔ no screen-render harness for these screens — typecheck both ways and the pure-logic / mocked-contacts
unit tests only).
⭐ *Annotated 2026-10-15 (6.36b code review round 2; ⛔ a rewrite):* the harness sentence above is STALE — both screens now have
jsdom render tests (`known-people-screen-render`, `known-people-screen-live`, `known-people-find-render`: review R3 / R5 and round
2's P2); what is still ⛔ demonstrated is a DEVICE — native layout and a real screen reader. And (3)'s *"only an `active` member"*
now also leaves out a member whose death has been reported (`2026-10-15-333` call 1) — ⛔ friction for a living member, EXCEPT
one wrongly reported dead: a claim in ANY state keeps them out, even after it is rejected (`-333` call 1's recorded cost).

---

**Story 6.27c disposition (⛔ no new row — the link opens 6.27a's declared request directly; the TEXT itself is the request 6.27a's row already declares; ⛔ no row retired):**
the story's member-facing changes are `apps/mobile/components/peer-request/PeerRequestSlot.tsx` (the `?c=` code wired to the by-link
resolver), `components/peer-request/usePeerRequestQueries.ts` (`usePeerRequestByLinkQuery`), `components/peer-request/peer-request-cache.ts`
(its in-memory key), `lib/peer-request.ts` (`peerRequestSlotView`) and their tests (`tests/unit/peer-request-link.test.ts` new;
`tests/unit/peer-request-slot-render.test.ts` new (review F4); `app-link-route-map.test.ts` amended, ⛔ deleted).

1. ⭐ **REMOVES friction (⛔ no row).** A neighbour who taps the texted link now lands ON that request's questions — before this the
   slot ignored the code and showed the list, so the member had to find and tap the request. ⛔ No new step, field, confirm or wait.
2. ⭐ **The friction being SENT is 6.27a's row, ⛔ a new one.** The text asks *"a few short questions"* (`-303` Q1 A / `-304` Q6 A) —
   the payer (a member the Trust chose and texted), what it protects (the Panel's check with neighbours) and its optionality are
   6.27a's row above; 6.27c only delivers the request, once ever, ⛔ never at night (AC2), and ⛔ never after the claim can take no
   answer (AC3). ⛔ No row is amended: the declared flow is unchanged.
3. ⛔ **Not friction:** a link the app cannot resolve (unknown, another member's, untexted, or a failed call) shows 6.27a's existing
   "could not be opened" state with the helpline and "Done" — ⛔ a new screen, ⛔ a hard error; ⛔ a call is made before the session
   has loaded.
4. ⭐ **Review F4 / round 2 (2026-10-17) — REMOVES friction, with ONE recorded cost (⛔ a new row).** A SECOND texted link tapped while the request screen is open now opens
   THAT link's request (before, a Back on the first suppressed every later link until the screen was left); a by-link call that
   hangs now ends, after the app's read timeout, in the same "could not be opened" state (before, "Loading…" with ⛔ way out). ⚠
   RECORDED (round 2 W9, accepted by BigDev): the second link replaces an OPEN questionnaire WITHOUT its "leave without saving?"
   warning — answers already saved are kept; an unsaved date or a queued save is lost.

⛔ No measured delta is claimed for the mobile files ([[feedback_record_unattested_no_backfill]]) — they add ⛔ asset and one query hook.
⭐ Written for changes UNCOMMITTED at the time of writing; AC-4 reads it once committed ([[project_friction_budget_baseline_ratchet]]).

---

**Story 5.10 disposition (ONE new row — the signup WhatsApp step; ⛔ no row retired, ⛔ row amended):** the story's member-facing
changes are `apps/mobile/app/(signup)/whatsapp.tsx` (new — the signup step between medical and payment), `lib/wizard-steps.ts` (the
step inserted) and `app/(signup)/medical.tsx` (its next step), `components/notifications/OtherPhoneHint.tsx` (new — *"WhatsApp on
another phone?"*), `app/(settings)/notifications.tsx` (that hint in its waiting state; `withTimeout` moved to `lib/with-timeout.ts`),
`packages/i18n/locales/{en,hi}/common.json` (`waSignup.*`, `waOtherPhone.*`) and their tests.

1. ⭐ **The new row (above).** Payer: a new member of a Pariwar whose WhatsApp is switched on — one more signup screen, and for a member
   who leaves the box unticked, one reminder (*"Go back and tick the box"* / *"Continue without WhatsApp"*, equal weight). Protects: a
   WhatsApp yes asked for plainly, never pre-ticked, never bundled with the Terms. `forced`: every such member passes the screen (the
   6.36a `workplace` precedent) — but it ⛔ never BLOCKS signup: leaving the box unticked is a valid answer, the reminder shows at most
   once, and a failure of any call moves the member on. A member of a Pariwar with WhatsApp off, or already on, is passed straight
   through (the label jumps *Step 5 → 7 of 7* — `-375` decision 3's accepted cost).
2. ⛔ **Not new friction:** the app switch after a tick (WhatsApp opens with a pre-filled message the member sends) is Story 5.4's row
   *"member (opting in to WhatsApp notifications …) | … | optional"* — the same request, now also offered at signup; ⛔ amended.
3. ⛔ **Not new friction:** the *"WhatsApp on another phone?"* link is collapsed until tapped and only REMOVES friction for a member
   whose WhatsApp is on another phone (before it, they could not finish at signup).

⛔ No measured delta is claimed for the mobile files ([[feedback_record_unattested_no_backfill]]); ⛔ demonstrated on a device (the
step's render tests mount real React with native primitives mocked in jsdom — ⛔ native layout or a real screen reader).
`apps/public` is ⛔ touched ⇒ the page-weight baseline is unchanged and is ⛔ ratcheted ([[project_friction_budget_baseline_ratchet]]).
⭐ Written for changes UNCOMMITTED at the time of writing; AC-4 reads it once committed.

---

**Story 5.13 disposition (ONE new row — the WhatsApp code on the signup link; ⛔ no row retired, ⛔ row amended):** the story's
member-facing changes are `apps/mobile/app/(signup)/whatsapp.tsx` (the link's choice), `components/notifications/
{OtherPhoneCodeHint,WaCodeEntry,OtherPhoneDetails}.tsx` and `use-wa-code.ts` (new), `components/notifications/OtherPhoneHint.tsx` (the
details extracted, ⛔ behaviour change), `packages/i18n/locales/{en,hi}/common.json` (`waCode.*`) and their tests.

1. ⭐ **The new row (above).** Payer: a member signing up on a phone without their WhatsApp who opens the link and asks for a code — they
   read it on the other phone and type it in. Protects: the registered number proven to have WhatsApp, and the member's own act, before
   WhatsApp is switched on. `optional`: the link is collapsed; nobody must open it, and Continue is always there.
2. ⛔ **Not new friction:** for a member whose Pariwar has ⛔ code route, the link shows 5.10's number + phrase exactly as today (5.10's
   row stands).

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]). `apps/public` is ⛔ touched ⇒ the page-weight baseline is
unchanged and is ⛔ ratcheted. ⭐ Written BEFORE the code exists (Task 0.4); Task 6 confirms the file list and runs `pnpm friction:check`
after the code commit (AC-4 reads COMMITTED history).
⭐ Task 6 (2026-10-21) — the file list CONFIRMED against the code as built (the six mobile files above + the two `common.json`; ⛔ other
member-facing file changed); `pnpm friction:check` runs after the code commit (the story's Debug Log (c)).

**Story 3.3c disposition (ONE new row — the member's own name typed in English letters in the manual-KYC fallback; ⛔ no row retired,
⛔ row amended):** the story's member-facing changes are `apps/mobile/app/(signup)/kyc.tsx` (the manual name: label, inline message,
submit refusal, `maxLength`, error mapping), `apps/mobile/lib/kyc-manual-name.ts` (new, pure) and `packages/i18n/locales/{en,hi}/common.json`
(`kyc.manual_name`, `kyc.manual_name_required` changed; `kyc.manual_name_english` new), with their tests.

1. ⭐ **The new row (in `## The ledger`, after `relative (manual-KYC fallback)`).** Payer: the member — or the relative helping them —
   who must now type the member's own name in English letters, exactly as printed on the Aadhaar, where any script was accepted before.
   Protects: the member's name staying the one English name the claim checks compare against, so ⛔ anyone transliterates at review
   (`-227` cl.1; `-378` decision 6; build decisions `-382`). `forced`: the manual step cannot complete with a name in another script;
   DigiLocker (which carries the printed English name) is the other route. Named separately from the 1.16a / 3.3b row because that row
   covers typing the details at all; this one is the new SCRIPT obligation — 6.18's English-script row sits outside the ledger and the
   gate never counted it, so this one is declared here, where AC-4 reads it.
2. ⛔ **Not new friction:** the DigiLocker path, a member who already types English letters (⛔ change but the label's words), and
   names already stored (⛔ backfill — INPUT-ONLY).

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]). `apps/public` is ⛔ touched ⇒ the page-weight baseline is
unchanged and is ⛔ ratcheted. `pnpm friction:check` runs after the code commit (AC-4 reads COMMITTED history).

**Story 6.35 disposition (ONE new row — the claim-contact step stays in Hindi for a member who chose English; ⛔ no row retired, ⛔
row amended):** the story's member-facing changes are the language screen `apps/mobile/app/(settings)/language.tsx`, its home entry
`apps/mobile/components/settings/LanguageSettingsEntry.tsx` (mounted in `app/(tabs)/index.tsx`), the login-screen switch
(`app/(auth)/login.tsx`), the phone store and sync (`lib/app-language.ts`, `lib/session-context.tsx`, `app/_layout.tsx`), the Hindi pin
on `app/(claim)/contact.tsx`, and seven `language.*` keys in `packages/i18n/locales/{en,hi}/common.json` (Decision `2026-10-23-387`).

1. ⭐ **The new row (in `## The ledger`, after the 3.3c row).** Payer: a member — or the relative filing on the deceased's phone — who
   chose English in the app and files a claim: the claim-contact step (`(claim)/contact.tsx`) still renders in HINDI (LS15 (b)), so the
   claim flow is mixed-language for them. Protects: the agreement evidence the server records (`checkboxTextShown`) being the words the
   person actually SAW, and the Hindi-review gate on WhatsApp agreements keeping its reach, until a story or ruling sets the claimant's
   language (the deferred item *"Senders that ignore the member's chosen language (row 6-35)"*). `forced`: the step cannot be switched.
2. ⛔ **Not new friction:** the language switch itself — it is OPTIONAL (a member who never touches it keeps exactly today's Hindi app,
   I2); the login-screen line and the home entry add one understated control each, ⛔ a step, ⛔ a gate; a failed server record keeps the
   chosen language on screen and shows ONE line (the choice still works on the phone). ⛔ A forced acknowledgement or prompt is added.

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]). `apps/public` is ⛔ touched ⇒ the page-weight baseline is
unchanged and is ⛔ ratcheted.

**Story 6.36e disposition (ONE new row — marking a nominee who is also a member; ⛔ no row retired, ⛔ row amended):** the story's
member-facing changes are `apps/mobile/app/(life-events)/nominees.tsx` and `components/life-events/NomineeForm.tsx` (the mark per nominee —
Life Events ONLY; the signup screen passes ⛔ it), the NEW `app/(life-events)/nominee-link-find.tsx` and `nominee-link-requests.tsx`,
`components/nominee-links/` (new — the home card and the notice-strip item beside 6.36b's), `lib/nominee-links*.ts`,
`lib/nominee-link-i18n.ts`, `lib/session-context.tsx` (the caches cleared), `app/(tabs)/index.tsx` and
`components/panchayat/PanchayatNoticeboard.tsx` (the entry mounted), the `nominee_link` copy (en + hi), and their tests.

1. ⭐ **The new row.** Payer: a member who CHOOSES to mark a nominee as a member. Protects: the five the Trust asks about a reported death
   leaving out the deceased's own nominee by ACCOUNT as well as by number (NE7). **`optional`** — ⛔ nothing in signup or the member loop
   requires it; a member who never marks anyone saves exactly as before. The design pays the LEAST friction the rulings allow: 6.36b's
   contact matching REUSED (one note, one system prompt, ONE match per form session for both nominees — the shared daily budget), a
   kept mark is carried on every re-save WITHOUT asking the nominee again, and the ONE extra question — *"Is this still …?"* — appears
   ONLY when a marked nominee's name or mobile is edited (a swap must ⛔ silently carry a mark onto the wrong person — V3).
2. ⭐ **The marked member's side** — *"[Name] has named you as their nominee in TWT and marked you as a member. Is that you?"* with
   *"[Name] will see your answer."* and *"While this stands, you will not be asked about [Name]'s death."* ABOVE the two answers. ⛔ SMS,
   push or WhatsApp — the card appears ONLY while a mark naming the member is open. Answering is `optional`: an unanswered mark still
   counts (PQ1 A), ⛔ lapses, ⛔ blocks anything.
3. ⚠ **Who may find a member:** an `active` member ⛔ named by a claim (the 6.36b caller rule); the find control is HIDDEN for anyone else,
   while a kept mark still shows and is still kept (V11). New marks are metered (4 a day) — a refusal a normal member ⛔ meets.
4. ⚠ **The Hindi copy is agent-drafted and awaits BigDev's approval** (NE6) — ⛔ a merge blocker for review, a go-live item.

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]); ⛔ demonstrated on a device — the form's mark state has a jsdom
render test (`nominee-form-link-render`) and the pure logic its unit tests; native layout and a real screen reader still need a device.
`apps/public` is ⛔ touched ⇒ the page-weight baseline is unchanged and is ⛔ ratcheted. `pnpm friction:check` runs after the commit
(AC-4 reads COMMITTED history).

**Story 6.36f disposition (declaration affirmed — ⛔ new row, ⛔ row retired, ⛔ row amended; friction REMOVED from row 61's optional path):**
the story's member-facing changes are `apps/mobile/app/(life-events)/nominees.tsx` (an entry card and a MARKS-ONLY mode on the same
screen), the NEW `components/life-events/NomineeMarkControl.tsx` (the mark control EXTRACTED from `NomineeForm.tsx` — the form renders it
unchanged), `lib/nominee-links.ts` (the mode's pure logic), the ten `marks.*` / `save.marks_*` keys of the `nominee_link` copy (en + hi,
approved by BigDev 2026-10-26) and their tests.

1. ⭐ **Why ⛔ new row.** Row 61 (marking a nominee who is also a member — `optional`) already covers WHO pays and WHAT it protects. This
   story takes friction AWAY from that path: before it, changing or removing ONE mark meant retyping every nominee's name,
   relationship and mobile (6.36e's device run: the first save was refused for the UNCHANGED nominee). Now *"Only changing a member
   mark? Do it here without typing your nominees again."* opens a screen of the marks alone; the server keeps the details
   (`2026-10-26-407` MK1–MK12). ⛔ A new step, prompt or wait is added to any flow: the full form is unchanged and stays the only way
   to change a name, relationship, mobile, address or the number of nominees.
2. ⚠ **What the member still meets** — all inherited from row 61 / AR-24, ⛔ new: the `nominee_change` step-up OTP (the Life Events
   save's own gate), the 4-a-day lookup meter for a NEW mark, the pre-save line telling the member the marked person will be asked
   (`-396` Q2 A). Two refusals are new and gate only this PATH, ⛔ the declaration: *"Your nominees changed since you opened this
   screen …"* (the marks reload; save again) and *"Save your nominees first …"* (back to the form).
3. ⚠ **The entry card is hidden** when there is nothing to do (⛔ saved declaration, a rank without a version — pre-0119 data, locked,
   or an `active-in-grace` member with ⛔ mark who may not find one) — ⛔ an offer that ends in a refusal.

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]); ⛔ demonstrated on a device yet — the mode has a jsdom
render test that executes `nominees.tsx` (`nominee-marks-mode-render`) and the pure logic its unit tests; native layout, TalkBack and
VoiceOver still need a device (AC7's device run). `apps/public` is ⛔ touched ⇒ the page-weight baseline is unchanged and is ⛔
ratcheted. `pnpm friction:check` runs after the commit (AC-4 reads COMMITTED history).

**Story 11b.4-talkback disposition (declaration affirmed — ⛔ new row, ⛔ row retired, ⛔ row amended; the TalkBack device session's
fixes, 2026-10-27, branch `fix/talkback-session-2026-10-27`):** the member-facing changes are the four `(memorial)` screens
(`index.tsx`, `write.tsx`, `photo.tsx`, `preview.tsx`), `components/memorial-authorship/useMemorialAnnounce.ts` and
`components/Provider.tsx` (+ the starter's `CurrentToast.tsx`, deleted).

1. ⭐ **Why ⛔ new row.** ⛔ Step, prompt, wait or field is added or removed on any flow. The changes are what a SCREEN READER says:
   each memorial screen now speaks its heading on arrival (T1 — the intro, Write and Preview opened in silence); the two length
   counters are ⛔ live regions any more (T2 — the Write counter was spoken 9 times in 26 typed characters); an English
   "Notifications (F8)" no longer sits in every screen's reading order (T3 — the unused starter toast). Each REMOVES noise or
   silence for a member using TalkBack; ⛔ a payer meets anything new.
2. ⚠ **What stays** — the memorial's own steps (the nominee's code at Send, the permission above Send) are unchanged; the over-limit
   crossing is still announced once (11b.4 T8).

Demonstrated on the Android emulator (TalkBack 15, Hindi; speech from the log with the TTS engine disabled): the three arrivals
spoken, the counter silent while typing, focus after Send on the outcome heading. ⛔ VoiceOver (no Xcode / iPhone). `apps/public` is
⛔ touched ⇒ the page-weight baseline is unchanged and is ⛔ ratcheted.

**Story 409-claim-name disposition (declaration affirmed — ⛔ new row, ⛔ row retired, ⛔ row amended; `2026-10-27-409`):** the
claim-filing screens (`app/(claim)/index.tsx`, `handover-otp.tsx`, `relationship.tsx`, `nominee-review.tsx` — and, after the
branch review, `consent.tsx`, `document.tsx`, `contact.tsx`, `acknowledgement.tsx`: all eight, `-409` amended) now name the member
— *"क्या आप Shanti Devi के परिजन हैं?"* in place of *"… आपके परिजन के परिजन …"* — through a new READ (`lib/use-claim-member-name.ts`,
GET `/api/v1/member/claims/member-name`). ⛔ Step, prompt, wait or field is added: the read runs beside the entry gate, the screens
show the existing fallback until it answers, and a failure keeps the fallback (the flow is ⛔ blocked). ⛔ Payer meets anything new.
Demonstrated on the Android emulator (Hindi): the entry question, the *No* button and the handover heading carry the name; one read
serves the stack. `apps/public` is ⛔ touched.

**Story 5.14 disposition (NEW row — optional; `2026-10-29-417` FS9–FS11):** the Trust's announcement channels ask
(`apps/mobile/components/home/AnnouncementChannelsCard.tsx` on `HomeReminderCard`, mounted directly after `<HomePromptCards />` in
`apps/mobile/app/(tabs)/index.tsx`; the understated `components/notifications/AnnouncementChannelsEntry.tsx` after the Telegram entry;
the screen `app/(settings)/announcement-channels.tsx`) adds ONE optional home card. It is **not gratuitous**: `-390` Q2 A rules that
members ARE asked to join one channel, and FS9 (a) chose the lightest place that is still an ask. It is **optional and bounded** —
shown only while the Pariwar's "channels live" switch is on and a link exists; "Not now", or a link opened from the card or the
settings screen, hides it on that phone for that account with ⛔ expiry (FS10 (a) — ⛔ the 6.36c 30-day re-show, which would be the
nagging the UX spec rules out). It is ⛔ hidden for good: FS10 (a)'s cost line — a member who said "Not now" is re-asked ONCE after a
sign-out (which clears the dismissal for privacy on a shared phone), a reinstall or a new phone (code review G3-P10); ⛔ a step it gates;
the words say joining is a choice and every notice is always in the app. Declared as the NEW row above (`member … — Story 5.14 → a
second way to hear about a pool opening or a last day → optional`). Day one the card renders for ⛔ member: every Pariwar's switch
starts OFF (migration `0190`; roster Row 44). ⛔ A forced row, ⛔ a row retired. `apps/public` is ⛔ touched ⇒ the page-weight baseline
is unchanged and is ⛔ ratcheted.

**Story 11b.5 disposition (declaration affirmed — ⛔ NO new row, ⛔ no row retired, and ⛔ no row amended; `2026-10-29-420`
MV3–MV5):** the family memorial's funeral frame on the public Sahyog Vivran page becomes one component
(`apps/public/src/components/PortraitFrame.astro`, composed by `FamilyMemorial.astro`), its border drawn from the
`border-funeral-frame` token, and the memorial section is SPACED by inline token styles in place of utility classes that rendered
nothing (`apps/public` has ⛔ no Tailwind pipeline). ⛔ No new step, wait, decision or data is asked of anybody; ⛔ nothing is gated —
a visitor reads the same words and sees the same photo, in the same order. ⛔ No `<style>` block is added (Trap 5) ⇒ the page's
`own_bytes` stays **0**: `pnpm --filter @twt/public build` reports `/sahyog-vivran/[driveToken]` `page_weight_bytes` **1397** and the
aggregate **11471**, the same before and after the change (both measured 2026-10-29). ⇒ the page-weight baseline is unchanged and
is ⛔ not ratcheted. Day one nothing renders: the memorial stays dark until launch-gate Row 41 closes.

**Story 6.33 disposition (declaration affirmed — ⛔ NO new row, ⛔ no row retired, ⛔ no row amended; `2026-10-30-421` / `-422`):** the
neighbours' questionnaire on the app (`apps/mobile/components/peer-request/PeerQuestionnaire.tsx`, `PeerRequestSlot.tsx`,
`usePeerRequestQueries.ts`, `lib/peer-request.ts`) is now read from the Trust's reviewed CHAIN of versions (`-304` Q7 / Q8) instead of
code alone. The payer is the one Row 56 already names — the member chosen as one of the five asked about a reported death — and what
they meet is still Row 56's few short questions:
1. ⭐ **A question the Trust adds through the chain is OPTIONAL, always.** The validator refuses a chain question that is not optional
   (QE8 C4) and the API stamps `optional: true` on every staff question; ⛔ a chain question is ever a warning, a flag or a gate (I1 —
   the check with neighbours stays a SIGNAL). A health question waits for counsel's basis and is ⛔ shown until then (QE10). ⚠ Row 56's
   parenthetical lists the Panel's code questions by name; an added optional question is covered by its "a few short questions" and
   its OPTIONAL classification — RECORDED here, ⛔ amended.
2. ⛔ **No new step, wait or prompt.** Each save now carries the version the screen shows (R7). If the Trust changed the questions while
   a neighbour was answering, the next save is refused as stale and the screen RELOADS the new questions, re-saving the neighbour's
   unsent answers to the questions still asked — ⛔ a re-ask of anything already saved. A reload that fails shows the existing
   "could not be loaded — Try again", which retries ONCE at a time and keeps that screen until the retry settles (code review RT4 /
   RF5) — the same exit the screen already had.
3. ⛔ **Dark until go-live:** the neighbours are texted only once 6.27c's sends go live (roster Row 27), and a chain version reaches
   them only once one is made live (roster Row 45) — ⛔ a member pays anything new before then.
`apps/public` is ⛔ touched ⇒ the page-weight baseline is unchanged and is ⛔ ratcheted.

**Story 11b.5a disposition (declaration affirmed — ⛔ NO new row, ⛔ no row retired, ⛔ no row amended; `2026-10-31-426` / `-428` /
`-431`):** the memorial flow gains ONE screen between the photo and the preview — the family list (`apps/mobile/app/(memorial)/family.tsx`,
with `photo.tsx` / `preview.tsx` / `outcome.tsx` and the draft) — and the public memorial gains `<KinshipLattice>`
(`apps/public/src/components/KinshipLattice.astro`). The payer is the one Row 64 already names — the nominee writing the memorial.
⚠ *Corrected 2026-11-01 (code review round 3, RP36 — this paragraph first said the flow was "⛔ heavier"; KL8 records the cost):*
what they meet IS heavier than Row 64's flow: ONE more screen that every nominee passes (both photo-screen exits now lead to it),
costing at least one press — *"Continue without a list"* — even for a family that lists no one; what is ON it is optional, as is,
when a photo is sent, an "In the photo" tick per listed person. The screen itself is NOT optional; the memorial it sits in IS (Row 64's
category is `optional` — a nominee need never write one), so the disposition stands: Row 64's row carries the cost ⇒ ⛔ a new row, and Row 64's own cell is ⛔ amended — this dated entry is the record of the screen (BigDev 2026-11-01, round 3 DN4 b):
1. ⭐ **The list is OPTIONAL, always.** It starts empty, ⛔ pre-filled; *"Continue without a list"* and *"Next"* both go on; ⛔ nothing
   on it is required. A row left half-filled asks the family to finish it or remove it (copy 2.11) — ⛔ a refusal of the Send.
2. ⛔ **No new REQUIRED tick, code or wait** (the optional "In the photo" ticks are the one new tick — above). The guardian declaration (`-426`) is sentence ③ of the permission the nominee ALREADY accepts by
   pressing Send (the v4 text) — the same press, the same handover code Row 64 records. The "In the photo" ticks are optional and
   shown only when a photo is sent.
3. **The public page:** ⛔ no `<style>` block and ⛔ no script are added — the lattice's spacing is inline token styles in the
   server-rendered HTML ⇒ the page's `own_bytes` stays **0** (⛔ re-measured here: the metric facet is a no-op for this surface — see
   above). ⇒ the page-weight baseline is unchanged and is ⛔ ratcheted. A visitor reads the list; ⛔ nothing is asked of them.
4. ⛔ **Dark until go-live:** the memorial stays behind `MEMORIAL_AUTHORSHIP_ENABLED` (off) until launch-gate Row 41 closes, including
   its (r) criteria — rows 11b-5b and 11b-5c `done` — so ⛔ a family pays anything new before then.

**Story 11b.5b disposition (declaration affirmed — ⛔ NO new row, ⛔ no row retired, ⛔ no row amended; `2026-12-10-574` KR7 / KR8,
`-575`):** a named relative may have their own name taken off a memorial's family list through the HELPLINE (`-428` PQ2 B). The act is
the operator's (admin — ⛔ out of this ledger's scope, the Story 10.3 / 6.13 precedent); the two `apps/mobile` changes are what the
nominee READS, and ⛔ nothing new is asked of them:
1. **The outcome screen** (`apps/mobile/app/(memorial)/outcome.tsx`): when the helpline removed a name from the version on the page, one
   line per name (K-1) — and, when that version is an earlier one, a heading (K-9), or a "cannot show just now" line (K-10). Read-only:
   ⛔ no tap, ⛔ no field, ⛔ no gate; Send and Withdraw are untouched (KR7).
2. **"Start from the list I sent"** (`apps/mobile/app/(memorial)/family.tsx`, `components/memorial-authorship/memorial-kinship.ts`): a
   removed name is ⛔ not copied back, and one line says so (K-2). The press is the same press; ⛔ nothing more is required — the family
   may still type the name again (their right; the reviewer is told — `-575` Q1 A).
3. ⛔ **No public-page change:** a removed name leaves the page with ⛔ no trace (`apps/public` ⛔ not touched) ⇒ the page-weight baseline is
   unchanged and ⛔ not ratcheted ([[project_friction_budget_baseline_ratchet]]).
4. ⛔ **Dark until go-live:** behind `MEMORIAL_AUTHORSHIP_ENABLED` (off) until launch-gate Row 41 closes.

**Story 6.39 disposition (Task 8 — declaration affirmed — ⛔ NO new row, ⛔ no row retired, ⛔ no row amended; `2026-11-21-473` Q3 B / Q4 B,
built under `-474` items 4–5):** two family-facing lines change on surfaces the family already reads, and ⛔ anything is asked of them.
1. **The appeal card** (`apps/mobile/components/claim/AppealStatusCard.tsx`, `apps/mobile/lib/appeal-status.ts`): for a claim refused
   because the joining fee was ⛔ paid before the death, the card's first line is *"This claim was not approved: the person was not a
   member of the Trust when they died. If you believe that was a mistake, you can ask us to look at it again."* INSTEAD of the plain
   *"This claim was not approved. …"* — ONE line replaced, ⛔ added. The appeal button, the "no time limit" line and the helpline
   CTA are unchanged; ⛔ a new tap, code, field or wait. Every other refusal is unchanged.
2. **The certificate notice** (`apps/mobile/lib/death-certificate-view.ts`): while staff cannot yet confirm the identity, ONE read-only
   line is added beneath *"The death certificate has been accepted."* — *"We need to confirm a few details before this claim can go
   ahead. Our staff will contact you."* ⛔ A control; ⛔ an upload; the line asks nothing of the family (staff make the contact).
3. ⇒ ⛔ payer: reading a sentence is ⛔ friction under UX Stance #2 (no forced or optional action, no wait the family must sit
   through that was not already there — the claim waited before this line existed; the line only says so). The member-app bundle
   facet is still a no-op (no measurable native build output). ⛔ Dark: nothing is live until roster Row 46 closes.

**Story 12.5b disposition (declaration affirmed — ⛔ NO new row, ⛔ no row retired, ⛔ no row amended; `2026-11-22-489` QE14 / QE15,
`2026-11-22-486` R5; recorded at the code-review follow-up, 2026-11-22):** the story adds member-app CODE, and ⛔ a member-facing surface
that anyone can reach.
1. **The opener** (`apps/mobile/lib/partner-form-link.ts`): `openPartnerForm(url)` calls `Linking.openURL` on the offer's stored partner
   page — the phone's own browser, ⛔ an in-app tab or web view. **The notice copy** (`apps/mobile/lib/marketplace-i18n.ts`, the
   `marketplace` namespace's ONE key `partnerForm.notice`): the Panel's own sentence (R5), *"You are being directed to {partner}'s page,
   where {partner} may ask for your contact information."* Their two unit tests are `apps/mobile/tests/unit/partner-form-link.test.ts`
   and `marketplace-notice-copy.test.ts`.
2. ⛔ Production caller: no screen imports either (I1). The first caller is Story 12.3's offer card, which is ⛔ built; ⛔ a member sees,
   taps or waits on anything from this story.
3. ⇒ ⛔ payer today. ⚠ Owed by Story 12.3, which builds the card that shows the notice and opens the page: whether the notice is a
   read-only line or a step the member must pass (a forced tap before the browser opens) is THAT story's to declare here — a new or
   amended row if it is a forced or optional step, or its own disposition if it is not. The member-app bundle facet is still a no-op (no
   measurable native build output). ⛔ Live: go-live is gated on roster Row 55 (c) and (d).

---

**Story 3.15 disposition (ONE new row — the signup "Did someone help you register?" step; ⛔ no row retired, ⛔ row amended):** the
story's member-facing changes are `apps/mobile/app/(signup)/assisted.tsx` (new — the step between `tc` and `kyc`),
`lib/wizard-steps.ts` (the step inserted), `app/(signup)/tc.tsx` (its next step), `app/(signup)/_layout.tsx` (a comment),
`app/(signup)/payment.tsx` (the optional Reference Code box REMOVED), `packages/i18n/locales/{en,hi}/common.json`
(`signup.assisted.*` added, `payment.reference_code_*` removed) and their tests.

1. ⭐ **The new row (above).** Payer: every new member — one more signup screen with one tap (*No*), or, for a member someone helped,
   a 6-digit code typed once. Protects: the field worker's credit, taken from the member's own answer (Story 13.5 decides it from the
   stored code). `forced`: every new member passes the screen (the 5.10 `whatsapp` / 6.36a `workplace` precedent) — but it ⛔ never
   BLOCKS or delays signup (N1): *No*, *Continue without a code*, an unknown code (retry or continue), and any failure or timeout all
   move the member on; a member whose code is already recorded is passed straight through (the label jumps *Step 1 → 3 of 8* — the
   `-375` accepted cost). The member is told ⛔ about the worker (`-493` A).
2. ⭐ **Friction REMOVED:** the payment step no longer shows the optional Reference Code box and its help line (3.15 DL6) — the
   member reaches the UTR and *Confirm payment* with one field fewer. ⛔ Row existed for it (it was optional and unannounced).

⛔ No measured delta is claimed for the mobile files ([[feedback_record_unattested_no_backfill]]); ⛔ demonstrated on a device (the
step's render tests mount real React with native primitives mocked in jsdom — ⛔ native layout, the Hindi skip label's wrapping, or a
real screen reader). `apps/public` is ⛔ touched ⇒ the page-weight baseline is unchanged and is ⛔ ratcheted
([[project_friction_budget_baseline_ratchet]]). ⭐ Written for changes UNCOMMITTED at the time of writing; AC-4 reads it once committed.

---

**Story 3.15a disposition (⛔ new row, ⛔ row retired, ⛔ row amended — the "Did someone help you register?" step keeps its taps):**
the story's member-facing change is `apps/mobile/app/(signup)/assisted.tsx` (and its render test): the not-found and "6 digits"
lines are plain text SENT to the screen reader once each time the error is set (⛔ a live region — 3.15a V1; a repeat of the same
line carries trailing no-break spaces, because TalkBack drops an announcement identical to one it was sent — review P1, V4), and the
code box is no longer locked while the code is being checked (3.15a W2 (i)).

1. ⛔ **Step added or removed:** the step, its buttons, its copy (⛔ copy key changed) and its order are unchanged; the Story 3.15 row
   (above) stands as written.
2. ⭐ **Friction REMOVED:** a member who mistypes the code no longer has to tap the box again — after the "not found" answer the cursor
   is still in the box with the keyboard up (shown on the Android emulator: `mInputShown=true`, no tap). TalkBack no longer re-reads
   the error on the backspace that starts the correction, and a repeated error is passed to speech again (both shown on the emulator
   with the speech engine off — what TalkBack would say, ⛔ heard audio; speech ON is un-attested).
3. ⚠ **Cost, recorded:** while the code is being checked the box LOOKS editable; an edit there is undone with no message (React Native
   puts the sent code back — shown on the emulator for a single backspace, a run of backspaces, digits typed over a selection and a
   clipboard paste over a selection).

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]). `apps/public` is ⛔ touched ⇒ the page-weight baseline is
unchanged and is ⛔ ratcheted ([[project_friction_budget_baseline_ratchet]]). Written for changes COMMITTED at `40feef55`; AC-4 reads
it once this block is committed.

**Story 3.15b disposition (⛔ new row, ⛔ row retired, ⛔ row amended — taps unchanged):** the story's member-facing change is in
`apps/mobile` only: every direct screen-reader announcement (32 calls in 19 files — signup, claim, life events, memorial, settings,
announcement channels, the noticeboard, the WhatsApp code entry) now goes through one helper, `apps/mobile/lib/announce.ts`, which on
Android sends a repeat of the same text with trailing no-break spaces (V4 — TalkBack does not speak an announcement identical to one
it was already sent); iOS gets the text unchanged. Plus an ESLint fence, a vitest setup file and test updates (all of `apps/mobile/**`
is member-facing for AC-4).

1. ⛔ **Step added or removed:** no screen, button, copy key, route or order changes; what is shown, accepted, refused or stored is
   unchanged. Every existing row stands as written.
2. ⭐ **Friction REMOVED:** a member using TalkBack who presses again and gets the same answer (the same error after a second press,
   the name not in English letters again) is now TOLD again instead of hearing nothing — shown on
   the Android emulator for the KYC name line, the assisted step and a remounted WhatsApp step with the speech engine off (what
   TalkBack would say; the repeat logged with its suffix). The language screen's line was logged with its suffix on a NON-adjacent
   repeat only (two languages alternated; the same language failing twice was not run). With speech ON, BigDev heard the repeats as
   the plain sentence (*"All 3, clean"* — 3.15a's assisted line, 1 and 2 trailing no-break spaces; three or more are un-attested).
   The other call sites are routed and unit-shown only (deferred-work V4, 2026-11-23 lines).
3. ⚠ **Cost, recorded:** ⛔ visible change. A text's FIRST announcement on a later screen may carry trailing no-break spaces left from
   an earlier one (the count is per text, cleared at every sign-in, sign-out and session end) — invisible, and silent where heard
   (1 and 2 spaces; more are un-attested). On the language screen, a member who switches language while the not-recorded line shows
   may now hear it twice on Android (the live region plus the direct send, which used to be dropped as identical) — un-attested with
   speech ON; Story 3.15c's X2 owns the fix.

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]). `apps/public` is ⛔ touched ⇒ the page-weight baseline is
unchanged and is ⛔ ratcheted ([[project_friction_budget_baseline_ratchet]]). Written for changes COMMITTED at `044e62d3`; amended at code review for the session-boundary clear and the language-screen
wording (committed with that patch); AC-4 reads it once this block is committed.

**Story 6.36b-announce-test disposition (declaration affirmed - no new row, no row retired, no row amended; a TEST-ONLY change, 2026-11-25, branch `fix/known-people-find-announce-race`):** the only file changed is `apps/mobile/tests/unit/known-people-find-render.test.ts` - one assertion, now waited for with `waitFor`. It sits under `apps/mobile/`, which AC-4 counts as member-facing for every path, so the gate asks for a declaration; no screen, copy key, route, component or behaviour of the app changes.

1. **Step added or removed:** none. No screen, button, copy key, route, order, field or wait changes; what a member sees, hears, enters or is refused is unchanged. Every existing row stands as written.
2. **Friction added or removed:** none claimed, and no measured delta. The test asserted the matches-count announcement a moment before the screen made it and failed once on CI (`ci.yml` run 45441304530 on `main`, `cdda206a`; the same commit passed on its pull-request run); it now waits for the announcement the screen already makes. Not run on a device: nothing a member meets changed.
3. **Cost:** none. `apps/public` is not touched, so the page-weight baseline is unchanged.

**Story 3.15c disposition (declaration affirmed - no new row, no row retired, no row amended; 2026-11-25, branch `story/3-15c-standing-line-spoken-again-and-language-switch-spoken-once`):** two member-facing lines change WHEN they reach a screen reader - the WhatsApp code form's error line (`components/notifications/WaCodeEntry.tsx`, `use-wa-code.ts`) and the language screen's "not recorded" line (`app/(settings)/language.tsx`). Both are now plain text (role `alert`, no live region), sent once by `announce()` each time they are set. No copy key, route, step, field, order, wait or refusal changes; what is shown, accepted, stored or credited is unchanged.

1. **Step added or removed:** none. Taps unchanged. Every existing row stands as written.
2. **Friction added or removed:** none claimed, and no measured delta. A TalkBack user now hears the code form's `verify_failed` line again when a second Confirm fails the same way (before: silent - device-shown, `Pixel_9`, TTS-off capture), and hears the language screen's line once per failed switch, never on a switch that succeeds (before: twice on a failed switch while it showed, and a false "not recorded" at a successful one - the latter code-inferred, not device-shown). With speech ON, BigDev heard the switch-while-showing line *"Once, clean"*. The `send_failed` repeat is unit-shown only (it needs a real call to Meta). On Android a `send_failed` that arrives with a wait sends two direct announcements back to back (`send_failed`, then `resend_wait`; React Native ignores `queue` there), and their order is un-attested on a device - the old arrangement, a live region beside a direct call, was not device-proven either. On Android TalkBack no longer adds "Alert" after the code form's error line (3.15a accepted the same).
3. **Cost:** the cost Story 3.15b's disposition item 3 left here ("may now hear it twice on Android ... Story 3.15c's X2 owns the fix") is FIXED on the device - a switch while the line showed, failing, was logged once (and heard once with speech ON). On iOS the code form now speaks a re-set error line that it was sent nothing for before (code evidence; VoiceOver un-attested). `apps/public` is not touched, so the page-weight baseline is unchanged. Written for the code committed at `a47e35c3`; AC-4 reads it once this block is committed.

**Story 3.15d disposition (declaration affirmed - no new row, no row retired, no row amended; taps unchanged; 2026-11-25, branch `story/3-15d-remaining-standing-lines-spoken-again-and-a-language-switch-speaks-one-line`):** eight member-facing error lines and one language-switch line change WHEN they reach a screen reader - the address screen's `address_required` / failure line (`app/(life-events)/address.tsx`), the Workplace screen's failed "Show more" (`app/(life-events)/posting.tsx`), four lines of the peer questionnaire (`components/peer-request/PeerQuestionnaire.tsx`: the load-error view's unsaved line, the action notice, the unsaved warning, an unreadable date), the workplace picker's districts error and its failed "Show more" (`components/workplace/WorkplacePicker.tsx`), and the language screen's "not recorded" line when two taps overlap (`app/(settings)/language.tsx`). The eight lines are now plain text (role `alert`, no live region), sent once by `announce()` each time they are set. No copy key, route, step, field, order, wait or refusal changes; what is shown, accepted, stored or credited is unchanged.

1. **Step added or removed:** none. Taps unchanged. Every existing row stands as written.
2. **Friction added or removed:** none claimed, and no measured delta. A TalkBack user now hears each of the eight lines again when the same error is set again while it stays on screen (before: silent - Android sends a live region nothing when its words do not change; code-inferred for these eight, device-shown for the same defect on the code form's `verify_failed` line in 3.15c). A VoiceOver user now hears a re-set line too (before: the second Submit with an empty address field changed no state and so sent nothing) - **a departure from the "iOS unchanged" reading of the 3.15 family, on code evidence; VoiceOver was not run (no iOS device in this repo's passes).** A language switch made while a standing line shows no longer re-speaks that line on iOS (the words changed, so the old effect re-ran) - an improvement. Two language taps inside one write window now speak ONE sentence, in the language on screen, where they spoke two (the first in a language no longer shown) - unit-shown under real and fake timers; **device evidence: none at the time of writing** (the emulator sweep and BigDev's speech-ON listen are recorded separately, with their own dates, and this block is amended by a dated line only if they change what is claimed). On Android TalkBack no longer adds "Alert" after these lines (3.15a and 3.15c accepted the same). A standing unsaved warning that survives the questionnaire's move from its question pages to its closing page is no longer re-spoken there (the line it replaces was, on its remount) - recorded and accepted.
3. **Cost:** the lines are spoken regardless of which screen has focus, as the lines they replace were (a query-driven failure can land while a screen is behind another). `apps/public` is not touched, so the page-weight baseline is unchanged. Written for the code committed at `627caf25`; AC-4 reads it once this block is committed.

*Amendment, 2026-11-25 (same branch, after the emulator sweep - `Pixel_9`, TalkBack ON, TTS-off capture, the pin `9df1818e` against `21fec993`):* device evidence now exists for five of the lines above, and it changes what item 2 may claim. A repeated identical failure was SILENT on the pin and is SPOKEN on this branch at the address screen's empty Submit, the Workplace screen's failed "Show more", the workplace picker's districts error (stale cached districts) and its failed "Show more" - each repeat spoken, plain, with no "Alert" after it (trailing no-break spaces 0 / 1 / 2 on Android's repeats). Two overlapping language taps spoke TWO sentences on the pin (the first in the language no longer shown, 15 s after the first tap) and speak ONE on this branch, in the language on screen. The four peer-questionnaire lines were NOT reached on the device (no peer request seeded) and stay unit-shown only. Speech-ON listening was not done at the time of this amendment. iOS: still no device evidence. Taps unchanged.

*Second amendment, 2026-11-25 (same branch):* BigDev listened with speech ON to the overlapping-language-taps case (two runs, Google TTS, `Pixel_9`) and, asked whether a separate long sentence was heard beyond the headings, answered *"Yes, I heard the long sentence once."* - the one-sentence behaviour, heard once. Which language it was in was not stated. iOS: still no device evidence.

*Third amendment, 2026-11-25 (same branch, code review `bmad-code-review 3.15d`):* the second amendment's "the one-sentence behaviour, heard once" is the recorder's reading, not BigDev's words, and it quotes only the follow-up. The leg ran twice; the one-sentence behaviour is one sentence per run. BigDev's first answer was *"I heard one Hindi sentence when Hindi was tapped and one English sentence when English was tapped."* and the follow-up *"Yes, I heard the long sentence once."* - whether "once" is per run or in all is not stated, so whether the listen attests the fix is OPEN with BigDev. Item 2 rests on the text capture (one sentence on the branch, two on the pin), as the first amendment says. Also from the review: the districts line is no longer spoken twice when the picker reopens over a cached failure (spoken once, at the reopen; the automatic refresh failing too adds nothing; a Retry that fails is spoken - unit evidence; no device run of that change). Taps unchanged; no row touched.

*Fourth amendment, 2026-11-25 (same branch):* the open question in the third amendment is settled by a RE-LISTEN (two valid runs, speech ON, TalkBack, `Pixel_9`; a first attempt where the taps missed the screen is not counted). BigDev, run 1: *"I head two short words "Language" followed by  "भाषा" then after 30s wait heard  "आपकी पसंद इस फ़ोन पर सहेज ली गई है, पर अभी आपके खाते में दर्ज नहीं हो सकी। हम फिर कोशिश करेंगे।""*; run 2: *"same as last time."* - one long sentence per run, in Hindi, the language then on screen. Item 2's W1 claim now rests on the text capture and this listen. iOS: still no device evidence. Taps unchanged; no row touched.

---

**Story 3.17 disposition (⛔ NO new row; ⛔ row retired or amended — friction REMOVED):** the story's member-facing changes are
`apps/mobile/app/(signup)/payment.tsx` (the step's body moved to `components/fee/FeePaymentBody.tsx`; a status read; "Continue without
paying"), `app/(fee)/_layout.tsx` + `app/(fee)/joining-fee.tsx` (new — pay the joining fee at any time, outside the wizard),
`app/_layout.tsx` (the group's root `Stack.Screen`), `app/(tabs)/index.tsx` (one card mounted), `components/fee/*` (new),
`components/lock-in/*` (the widget's line for a member who did not pay), `packages/i18n/locales/{en,hi}/common.json` (13 keys) and their
tests.

1. ⭐ **Friction REMOVED:** while the joining fee is optional (the default — `joining_fee_required` off; `2026-11-28-524`), the payment
   step offers *"Continue without paying"*: a member finishes joining with ⛔ UPI hand-off, ⛔ UTR and ⛔ Confirm. Where the fee is
   required the step is exactly today's (the Story 3.6b disposition stands). The button also shows when the payment cannot load (the
   intent-503 view) and while it loads, so a payment outage no longer stops a member who needs no payment.
2. **The two home cards and the out-of-wizard payment screen add ⛔ friction:** both cards are OPTIONAL affordances a member may ignore
   (⛔ blocking, ⛔ a prompt to answer); "Membership fee" opens the SAME payment body a payer already meets (the Story 3.6b row), now
   reachable later; "Finish joining" only re-opens the last signup step a member left. ⛔ New step, form or required action.

⛔ No measured delta is claimed for the mobile files ([[feedback_record_unattested_no_backfill]]); ⛔ demonstrated on a device yet (the
render tests mount real React with native primitives mocked in jsdom — the device pass is roster Row 59 (c)). `apps/public` is ⛔
touched ⇒ the page-weight baseline is unchanged and ⛔ ratcheted ([[project_friction_budget_baseline_ratchet]]).

*Amendment, 2026-11-28 (same branch, code review of Story 3.17, BigDev's apply-all; the paragraph above is left as written):* its "not
demonstrated on a device yet" is superseded - the device pass RAN on the Android emulator (`Pixel_9`) on 2026-11-28 against a fresh dev-client
build of this branch (roster Row 59 (c), the Story's Debug Log "The device pass", recorded per screen). It covered both payment-step paths
(optional, and the fee required), both home cards, the out-of-wizard payment screen, TalkBack on each new button (label and hint), and the
Hindi layout; the payment step's loading and load-failed views were NOT seen on the device (the code review's R7). It found ONE real friction
defect - after joining, Home still showed the "Finish joining" card (even after a relaunch), because the step went home without refreshing
Home's cached fee-status and lock-in reads - and it was fixed in `0dbbbeff` and re-run on the fixed bundle with a fresh member (the lock-in
widget and the "Membership fee" card showed, "Finish joining" gone). Items 1 and 2 above stand as written. Still no measured delta is claimed
(a device observation of each screen, not a timing). This amendment adds no row and retires or amends none.

*Second amendment, 2026-11-28 (fix-diff review of the same code review's patches; both paragraphs above are left as written):* the device
pass above ran on the build at HEAD `3ff898a1`, BEFORE the review's patches. Those patches change what the payment step shows and does —
Skip is disabled while another action is in flight or a UTR is typed (R1), the skip path has its own error words (R2), going home waits at
most ~2 s for Home's refetches (R6), the three views share one ScrollView (R7), no intro line shows until the fee switch is known (R10),
the visible hint is hidden from TalkBack (R14) and the "Go back" hint is reworded (R40). "Items 1 and 2 above stand as written" is
therefore a claim about the PRE-PATCH screens; the patched ones have not been seen on a device (roster Row 59 (c) records a re-pass as
owed). Friction REMOVED is unchanged by the patches; friction ADDED, if any, would be Skip going disabled with no stated reason while a
UTR is typed (deferred-work, Story 3.17 W14).

*Third amendment, 2026-11-29 (the device re-pass of the patched screens; the paragraphs above are left as written):* the patched payment step
was seen on the Android emulator (roster Row 59 (c), the Story's Debug Log) — all three views, in English and Hindi, and Hindi at font
scale 1.5 — on a build that PREDATES R45 / R50 and the full-screen layout wrapper (the wrapper was seen afterwards in three English
screenshots; R45 / R50 on no device). So "items 1 and 2 above stand as written" is a claim about screens that were looked at, as those
screens were then, with the differences AC 11's annotation lists (the intro waits for the status; the up-to-2 s wait before Home; the labelled
busy spinner) — NOT word for word. Friction ADDED: (a) "Continue without paying" is off while a UTR is being typed or confirmed, with no
stated reason, and it looks the same as an enabled button (W14) — it comes back once a Confirm has failed on the typed UTR (R45 / R50);
(b) Pay and Confirm are disabled, with no visible cue, while Skip is in flight; (c) the intro line is blank AND "Continue without paying" is absent, in all three views, while the status is unread, and both
stay that way if that read hangs (no request timeout, W15); (d) going home waits up to ~2 s for Home's refetches — about 30 ms measured on a
good link (the baseline `891f5529` replaced Home at once). Friction REMOVED: unchanged. MEASURED once: Submit → Home 2.46 s on the patched
build against 2.38 s on the original `HEAD` (a cold-booted emulator, five interleaved trials each) — no difference from the patch; `HEAD`
already awaited the invalidations, so this is not a delta against the pre-story baseline. This amendment adds no row and retires or amends
none.

**Story 3.16 disposition (ONE new row — the documents route; ⛔ row retired or amended; 2026-11-30, branch
`story/3-16-document-upload-identity-when-digilocker-unavailable`):** the KYC step gains a NEW button, *"Send photos of my PAN card
and Aadhaar"*, beside today's typed-in one (`kyc.manual_cta` unchanged, open to everyone — O1). It opens a consent screen (one
unticked box, Continue disabled until it is ticked), three in-app camera steps (PAN card, Aadhaar, face — each with Use / Retake;
the Aadhaar photo is checked on the phone and its first eight digits hidden before the person sees it), the typed name and date,
and a review with Submit. It is OPTIONAL friction: the typed-in route stays one tap away on the consent screen and on the KYC step
(`event_type: optional`). The payer is the member or the relative helping them; what it protects is the identity confirmed from
the photos without a meeting (staff review them; no turnaround is promised), and a full Aadhaar number not being kept — the phone
hides it before the photo is sent, and staff can destroy a photo that still shows it. The KYC step's existing taps,
words and refusals are unchanged; `apps/public` is not touched, so the page-weight baseline is unchanged.

**Story 6.39b disposition (declaration affirmed — ⛔ NO new row, ⛔ no row retired, ⛔ no row amended; `2026-11-28-527` Q1 A / Q3 A,
built under `2026-12-01-535`; 2026-12-01, branch `story/6-39b-joining-wait-at-claim-time`):** ONE family-facing line is added to a
surface the family already reads, and ⛔ anything is asked of them.
1. **The appeal card** (`apps/mobile/components/claim/AppealStatusCard.tsx`, `apps/mobile/lib/appeal-status.ts`): for a claim refused
   because the member died within the joining wait, the card's first line is the DRAFT *"This claim was not approved: the person had
   not yet completed the {days}-day waiting period after joining when they died. If you believe that was a mistake, you can ask us to
   look at it again."* INSTEAD of the plain *"This claim was not approved. …"* — ONE line replaced, ⛔ added (the 6.39 shape). The
   appeal button, the "no time limit" line and the helpline CTA are unchanged; ⛔ a new tap, code, field or wait.
2. ⇒ ⛔ payer: reading a sentence is ⛔ friction under UX Stance #2. The claim's refusal itself (a death within the wait opens ⛔ drive)
   is the Panel's ruling (`-527` Q1 A), ⛔ a step the family takes; it is staff-side (`apps/admin`, `apps/api`). The member-app
   bundle facet is still a no-op. ⛔ Dark: the card is mounted on ⛔ screen (row `6-40`), and the words are ⛔ Panel-approved (roster
   Row 60 (b)); `apps/public` is ⛔ touched, so the page-weight baseline is unchanged.
   ⭐ 2026-12-01 (later) — [`2026-12-01-536`](.decision-log.md#decision-2026-12-01-536) Q1 B: the line the card shows is now *"This claim was not approved: the
   person had not yet completed the waiting period after joining when they died. …"* — ⛔ a number; still ONE line replaced, ⛔
   added; the disposition above is otherwise unchanged.

**Story 12.3 disposition (THREE new rows — the partner's-page step, the interest form, the withdraw confirmation; ⛔ row retired or
amended; `2026-12-01-538` QE14, `2026-12-01-537` Q3 A; 2026-12-01, branch `story/12-3-member-module-shelf-eligibility-filter-scope-filter`):**
this answers the 12.5b disposition's item 3 (*"a new or amended row if it is a forced or optional step"*).
1. **The partner's-page step** (`apps/mobile/app/(offers)/offer/[moduleId]/partner-page.tsx`): the notice is a STEP, ⛔ a line on the
   card — the member taps *Continue* before the browser opens (QE14). Row 1 above.
2. **The interest form** (`apps/mobile/app/(offers)/offer/[moduleId]/interest.tsx`): one screen, one button; ⛔ "once per offer" line
   (`-537` Q2 A). A member with no recorded language makes one extra tap (QE9 — the member chooses; ⛔ a default the Trust picks).
   Row 2 above.
3. **The withdraw confirmation** (`apps/mobile/components/offer-shelf/WithdrawInterest.tsx`): one button + one confirmation — *"as
   easy as agreeing"* (counsel's Q6). Row 3 above.
4. The shelf itself (`components/offer-shelf/OfferShelf.tsx`, mounted on the home below the Trust's own cards) is read-only: ⛔ a form,
   ⛔ a wait; it renders nothing with no offer. The card counts are fire-and-forget (⛔ a wait). The member-app bundle facet is still a
   no-op; `apps/public` is ⛔ touched, so the page-weight baseline is unchanged. ⛔ Live: go-live is gated on roster Row 62
   `module-shelf-live` (and Row 54 / Row 55 by route).

**Story 12.4 disposition (declaration affirmed — ⛔ NO new row, ⛔ no row retired, ⛔ no row amended; `2026-12-02-542` QE3 / QE4 / QE10, `2026-12-02-545`; 2026-12-02, branch `story/12-4-grief-context-module-shelf-suppression`):** the story REMOVES a member-facing surface for a member whose account is frozen or whose death report stands, and adds ⛔ a step, ⛔ a prompt, ⛔ a form, ⛔ a control.
1. **The gate** (`apps/mobile/components/offer-shelf/useOfferSection.ts`, `OfferSection.tsx`, `home-sections-cache.ts`) is a silent read the member never sees and never taps: `GET /api/v1/member/home-sections` → one boolean, on mount, when the home gains focus and when the app returns to the foreground. For a member with offers the home shows the SAME shelf as before — the partner's-page step, the interest form and the withdraw confirmation of Story 12.3's disposition are unchanged.
2. **What changes for a member the Trust shows no offers to:** the offers section, its heading, the interests link and the three offer screens do not exist — nothing is mounted, asked for or cached, and there is ⛔ a placeholder, ⛔ an empty state, ⛔ an "unavailable" line (I3). A scheme link to an offer screen lands on Home (`router.dismissTo('/(tabs)')`) — a navigation, ⛔ a step. That is friction REMOVED, ⛔ added; for such a member the Trust does not market to a grieving family, and absence is the architectural commitment, not cosmetic concealment.
3. **One wait, on a scheme link only:** `app/(offers)/_layout.tsx` renders nothing until the gate's first answer lands (up to the 15 s read timeout), then shows the screen or leaves to Home. A member reaches it only from OUTSIDE the app (a notification or link) — Home's own links open the screens with the gate already answered. Carried as `12.4-W4` (`deferred-work.md`), trigger: Story 11b.8's accessibility audit.
4. ⇒ ⛔ new payer: nothing is asked of the member, so there is no step to name a payer for. The member-app bundle facet is still a no-op (no measurable native build output); `apps/public` is ⛔ touched, so the page-weight baseline is unchanged. ⛔ Live: go-live is gated on roster Row 62 `module-shelf-live`, of which this story is leg (b).

**Story 3.16a disposition (ONE new row — the re-send; ⛔ row retired or amended; `2026-11-29-531` Q1 (b) B, built under `2026-12-02-546`, the words ruled by `2026-12-02-547` Q1 A / Q2 B; 2026-12-03, branch `story/3-16a-resend-unclear-identity-photos`):** a member whose photos staff found unreadable may send new ones from their phone.
1. **The Home card** (`apps/mobile/components/identity-check/IdentityCheckNoticeCard.tsx`): for "the photos could not be read" ONLY, while a re-send is open, the card's how line is the ruled new one and it carries TWO buttons — *"Send new photos"* and the existing *"Ask for help"* — in place of the one-button card. While new photos wait for staff it shows ONE line, *"We have your new photos. Staff will check them."*, and *"Ask for help"*. Every other reason and state renders exactly as before.
2. **The re-send** (`apps/mobile/app/(identity)/send-photos.tsx`, the Story 3.16 flow in `mode="resend"`): the consent screen only when the consent text has changed since the member ticked it (the server reuses a current one), the three camera steps as built, and a review with *"Send these photos"* — ⛔ the name and date step (`-546` O2 (A)), ⛔ the typed-in link (a joined member cannot type their details instead). Every way out returns to Home. It is OPTIONAL friction: a meeting with staff stays open (the card's "Ask for help" and the ruled how line say so), so `event_type: optional`. The payer is the member; what it protects is the identity confirmed from readable photos without a meeting, one set at a time.
3. ⇒ ⛔ new wait: the card's read is the 3.13a read it already makes (one more closed field). The member-app bundle facet is still a no-op; `apps/public` is ⛔ touched, so the page-weight baseline is unchanged. ⛔ Live: go-live is gated on roster Row 61 (a) and (i).

**Story 3.16a-CF1 disposition (declaration affirmed — ⛔ NO new row, ⛔ no row retired, ⛔ no row amended; TEST-ONLY; 2026-12-04, branch
`fix/3-16a-cf1-followups-announce-and-focus-flakes`):** the only `apps/mobile/` path this change touches is a unit test,
`apps/mobile/tests/unit/wa-signup-step-render.test.ts` — the AC8 test now waits for the announcement the signup WhatsApp step already
speaks. ⛔ A screen, component, copy string, route or wait changes, so nothing a member sees, taps or waits for is different, and there
is no payer to name. AC-4 fires on the path touch (conservative by design — it classifies every path under `apps/mobile/`, tests
included); this affirms the ledger was reviewed and no row is warranted. The member-app bundle facet is still a no-op; `apps/public` is
⛔ touched.

**Story 13.3a disposition (TWO new rows — the field worker's sign-in and the member's sign-out question; ⛔ row retired or amended;
`2026-12-06-554`, `2026-12-07-557`, `-558`, `-560`, `-561`; 2026-12-07, branch `story/13-3a-field-worker-sign-in-and-own-code`):**
1. **The field worker's sign-in** (`apps/mobile/app/(auth)/otp.tsx`, `components/field-worker/WorkerPariwarSelect.tsx`): a worker signs in on
   the MEMBER login with the member one-time code (⛔ a new screen, ⛔ a new field). A worker active in more than one Pariwar picks one —
   each row the Pariwar's name and their district — inline on the code screen. ⇒ the first new row (payer: field worker; forced).
2. **The worker's home** (`apps/mobile/app/(field-worker)/field-worker/index.tsx`): read-only — their district, their code, Share, Sign
   out. ⛔ A form, ⛔ a confirm on the worker's sign-out (it is one tap; nothing unsent lives in the worker app). Offline it shows the saved
   code with a line saying so. ⛔ New friction.
3. **The refusal** (`apps/mobile/app/(auth)/field-worker-refused.tsx`): the Panel's one line and one button. It REMOVES a path (a worker who
   is no longer active cannot continue) rather than adding a step — ⛔ a row.
4. **The member's "Sign out"** (`apps/mobile/components/settings/SignOutEntry.tsx`, on Home above withdrawal): a NEW optional action that asks
   first with the approved line. ⇒ the second new row (payer: member; optional — nobody has to sign out). Nothing a member already does
   gains a step. The member-app bundle facet is still a no-op; `apps/public` is ⛔ touched.

**Story 13.3b disposition (⛔ new row, ⛔ row retired or amended; `2026-12-06-555`, `2026-12-07-556`, `2026-12-08-563`, `-564`; 2026-12-08,
branch `story/13-3b-field-worker-people-who-joined`):**
1. **The worker's home** (`apps/mobile/app/(field-worker)/field-worker/index.tsx`): while the Pariwar's `field_worker_people_list` switch
   is on, four READ-ONLY counts, the line "This is not a payment statement." and a "See the people" button. ⛔ A form, ⛔ a confirm, ⛔ a
   step added to anything the worker already does. ⛔ New friction.
2. **The people page** (`apps/mobile/app/(field-worker)/field-worker/people.tsx`): read-only lines (the name in its window, the day the
   person joined, three steps), a "Show more" for the next 25, a Back button; offline it shows the saved first page with a line saying so.
   ⛔ A form, ⛔ a step a worker must pass. ⛔ New friction.
3. **The refusal latch fix** (`apps/mobile/lib/worker-session.ts`, `lib/field-worker-api.ts`, `lib/worker-session-context.tsx`): it REMOVES
   a trap (a stale refusal could bounce "Back to sign in" back to the refusal) — ⛔ a row.
4. **Members:** nothing a member does changes (the list is the worker's; the member's signup, Submit and payment screens are ⛔ touched).
   The snapshot and test files listed by the gate are the worker app's plumbing. ⛔ Payer, ⛔ row.

**Story 13.3c disposition (ONE new row — the worker's cancel question; ⛔ row retired or amended; `2026-12-06-554` item 11, `2026-12-08-565`,
`-566`; 2026-12-08, branch `story/13-3c-field-worker-visit-plan`):**
1. **The visit form** (`apps/mobile/app/(field-worker)/field-worker/visit.tsx`): plan / change / mark done — a date, a kind (four choices), a
   count. It is the worker's OWN optional tool, new in this row; it adds ⛔ a step to anything the worker already did (nobody has to plan a
   visit, and nothing else waits on one). ⛔ A row.
2. **The cancel question** (the same form, `mode=cancel`): *"Cancel this visit? This cannot be undone."* with "Yes, cancel the visit" / "No,
   keep it" — a deliberate extra tap before an act that is final. ⇒ the new row (payer: field worker; optional — nobody has to cancel).
3. **Writes need a network** (the visits screen and the form, AC9 — parent QE8 (A)): while the last read failed offline, the write controls
   are off with a plain line saying why. ⛔ A queued write, so nothing is lost silently; the saved plan stays viewable. It removes a failure
   mode rather than adding a step — ⛔ a row.
4. **The home** (`apps/mobile/app/(field-worker)/field-worker/index.tsx`): a read-only "Your visits" section and one entry button. ⛔ New
   friction. **Members:** nothing a member does changes. ⛔ Payer, ⛔ row.

**Story 13.3d disposition (⛔ new row, ⛔ row retired or amended; `2026-12-07-559` (i)–(iv), `2026-12-09-569`, `-570`, `-571`; 2026-12-09,
branch `story/13-3d-field-worker-and-member-different-numbers`):**
1. **The joining refusal** (`apps/mobile/app/(auth)/field-worker-number.tsx`, reached from `apps/mobile/app/(auth)/otp.tsx`): a number that
   belongs to a field worker who is waiting, working or suspended cannot be used to join; the person sees the Panel's ratified line and one
   button back to the sign-in. The payer is the person whose number is a worker's. It is a READ-ONLY refusal screen — ⛔ a form, ⛔ a
   code, ⛔ a wait, ⛔ a step added to any path that succeeds — the category of Story 3.10's `rejoin-locked.tsx` ("read-only enforcement
   gate, not friction"). The cost it carries (a worker with one phone needs a second number to join while they work; a suspended worker
   waits) is the Panel's, put and ACCEPTED in `-559` and recorded there — ⛔ an author's added step. ⇒ ⛔ a row.
2. **`otp.tsx`'s two branches**: a refused code check or a refused creation now lands on that screen instead of "That code isn't right" or
   the generic signup failure — it REMOVES a mislabel (the code was right). ⛔ A row.
3. **Members and field workers otherwise:** a member's sign-in, a stranger's signup, an ended worker's number and an active worker's sign-in
   are unchanged (`-559` (iii), I12). The officer's refusals are in the admin console (⛔ a mobile surface). ⛔ Payer, ⛔ row.

---

**Story 3.18 disposition (⛔ NEW row, ⛔ row retired or amended — friction REMOVED for the person who stopped part-way; `-579` T2; DL1–DL6; 2026-12-11, branch `story/3-18-return-to-unfinished-joining`):**
the story's member-facing changes are `apps/mobile/components/fee/JoiningFeeHomeCard.tsx` (card (b), "Finish joining", generalised: shown to ANY
member who has not joined and opening the FIRST outstanding step), `components/fee/useJoiningNextStepQuery.ts` and `joining-next-step-cache.ts` (new —
the read behind it), `components/fee/invalidate-joining-reads.ts` (the read refreshed when a member joins), `lib/session-context.tsx` (the read removed
on every account change), `app/(tabs)/index.tsx` (a comment only), `packages/i18n/locales/{en,hi}/common.json` (three `finish_joining.*` keys reworded;
BigDev read the Hindi) and their tests.

1. ⭐ **Friction REMOVED:** before this story a person who stopped before identity had NO way back into joining, and where the joining fee is required
   nobody had one (3.17 F7); a person sent to the last step with an earlier one missing met a "Go back" that returned to Home — a circle (3.17 W10).
   Now Home offers one button, *"Continue joining"*, that opens the step they stopped at.
2. **⛔ Step, form or required action added:** the card is an OPTIONAL affordance a member may ignore (⛔ blocking, ⛔ a prompt to answer, ⛔ a forced
   redirect after sign-in — DL1); it opens screens the member would have met on a first pass, each with its own existing behaviour. The two words
   changed are the card's body and button (the button is the line the Panel was told).
3. **One question can be asked again:** a returning person with ⛔ a recorded helper code is taken to *"Did someone help you register?"* before
   identity — the SAME optional question (equal-weight Yes / No, *"Continue without a code"*) the Story 3.15 row already declares, through its ONE
   writer; a person who answered "No" is asked once more, because "No" records nothing (DL2, BigDev-confirmed 2026-12-11). Only when they choose
   "Continue joining". ⛔ A new row: the question, its copy and its buttons are unchanged.
4. **Accepted cost, not friction in the gate's sense:** the card is hidden while its read refreshes (on every Home focus and foreground, review patch
   R1's guard against offering a stale destination), so a member who has not joined sees it vanish and return and the content below shifts (≈ 341
   px, seen on the emulator for a held read and for the first second after a foreground resume). A joined member never sees it. BigDev ACCEPTED
   it (story review R3a); recorded in deferred-work with triggers (a member / field-worker report; the 11b.8 accessibility audit; any change to R1's guard).

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]). Seen on a device: the build on `Pixel_9` (assisted, medical, fee-required
payment, a shared phone, no card after joining, the Hindi card) and a re-pass of the review-patched build (the destination follows progress made while
Home stayed mounted; joined ⇒ no card). ⛔ Seen: TalkBack (non-blocking, `-568`), an offline read. `apps/public` is ⛔ touched ⇒ the page-weight baseline
is unchanged and ⛔ ratcheted ([[project_friction_budget_baseline_ratchet]]).

---

**Story 13.3f disposition (⛔ new row, ⛔ row retired or amended; `2026-12-10-579` Q1–Q4 A, `2026-12-11-580` C, `2026-12-10-578` Q2 C; 2026-12-11,
branch `story/13-3f-field-worker-joining-checklist`):** the story's mobile changes are the field worker's own app only —
`apps/mobile/app/(field-worker)/field-worker/people.tsx`, `index.tsx`, `lib/field-worker-people-snapshot.ts`, `lib/field-worker-snapshot.ts`,
`lib/field-worker-api.ts` (a comment), `packages/i18n/locales/{en,hi}/field_worker_app.json` and their tests.
1. **The people page:** each read-only line now shows the joining checklist (terms, identity in five words, workplace, nominees, health form
   — whether filled only — the day they joined, the fee with the days left of the 30) instead of three steps. ⛔ A form, ⛔ a confirm, ⛔ a
   step a worker must pass, ⛔ a button added. ⛔ New friction.
2. **The worker's home:** three read-only counts instead of four (the first contribution removed, `-578` Q2 C). ⛔ New friction.
3. **The offline copy:** the same read-only lines from the saved first page; the countdown shows one day less after the copy's IST day.
   ⛔ New friction.
4. **Members:** nothing a member does changes — the checklist READS records the member already wrote (⛔ a member screen, ⛔ a member
   step, ⛔ a member's words touched). ⛔ Payer, ⛔ row.

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]). Seen on a device: `Pixel_9`, Hindi — every checklist state, the
countdown at D+29 / D+30 / D+31, the erased line, the three home counts, and offline the next IST day. ⛔ Seen: TalkBack (non-blocking,
`-568`). `apps/public` is ⛔ touched ⇒ the page-weight baseline is unchanged and ⛔ ratcheted
([[project_friction_budget_baseline_ratchet]]).

**Story 3.14 disposition (⛔ new row, ⛔ row retired or amended; `2026-12-12-582` item 9, `2026-12-12-583`, `2026-12-12-584` Q2 (a)–(d) and Q3 A;
2026-12-12, branch `story/3-14-lock-in-expiry-producer`):** the story's member-facing changes are WORDS and the cards that carry them —
`apps/mobile/components/lock-in/LockInClockWidget.tsx`, `components/identity-check/{IdentityCheckNoticeCard.tsx,useIdentityCheckNoticeQuery.ts}`,
`components/renewal/RenewalStatusWidget.tsx`, `app/(withdrawal)/index.tsx`, `packages/i18n/locales/{en,hi}/common.json` and their tests.
1. **The lock-in card:** a new date label and last sentence (the Panel's words); the explanation is not shown until the fee read settles. ⛔ A
   form, ⛔ a confirm, ⛔ a step added. ⛔ New friction.
2. **The waiting card** (a member whose lock-in ended and whom staff have not yet confirmed): read-only words plus the EXISTING optional "Ask
   for help" button (3.13a's, `-508` Q1 A). ⛔ A forced step. The wait itself is the Panel's ruling (`-584` Q1 A) and the check is Story 3.13's
   route (`-502`) — ⛔ a step this story adds. ⛔ New friction.
3. **The status line, the renewal card and the eight reworded lines:** words only; the renewal card is REMOVED while a Pariwar's fee is
   optional (a CTA fewer). ⛔ New friction.
4. **Leaving the Trust:** the same three screens and the same step-up; a member who never paid reads the explanation without the ₹110 sentence.
   ⛔ A step added or removed. ⛔ New friction.
5. **Q3 A** (a removed member gets none of the Trust's messages or asks) is ⛔ built here — row `3-14b`, which carries its own disposition.

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]). Seen on a device: `Pixel_9`, Hindi — the waiting card, the status
line, the lock-in card's label, the never-paid leaving screens. ⛔ Seen: TalkBack (non-blocking, `-568`). `apps/public` is ⛔ touched ⇒ the
page-weight baseline is unchanged and ⛔ ratcheted ([[project_friction_budget_baseline_ratchet]]).

**Story 6.40 disposition (declaration affirmed, no new row; `2026-12-15-592` items 2–5, 10; 2026-12-15, branch
`story/6-40-family-appeal-card-and-claimant-identity`):** the story MOUNTS an existing card — read-only plus one tap. Files:
`apps/mobile/app/(claim)/shepherd.tsx`, `components/claim/{AppealStatusCard.tsx,AppealStatusSection.tsx,useMemberAppealStatusQuery.ts,member-appeal-status-cache.ts}`,
`lib/{appeal-status.ts,session-context.tsx}`, `packages/i18n/locales/{en,hi}/claim.json` (one copied error line) and their tests.
1. **The claim screen's appeal section:** a read; for a refusal the family may ask about, ONE tap — "Ask for a review" — with ⛔ OTP, ⛔
   step-up, ⛔ confirm (Story 6.16's choice: *"a denied family's right to appeal must be low-friction"*). A live claim shows the screen
   exactly as before. ⛔ New friction.
2. **A refusal on suspicion of a post-death nominee change** (`-239`): the app offers the helpline, ⛔ the button (`-592` item 2) — the
   CHANNEL of the one review, already ruled for the helpline (`-292` RF14 (b); the `-293` text, *"Please call the helpline."*), ⛔ a new
   forced step: before this story ⛔ family could ask in the app at all.
3. **The failed ask:** the already-approved error line under the button and the same button again; ⛔ a step added.

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]). `apps/public` is ⛔ touched ⇒ the page-weight baseline is
unchanged and ⛔ ratcheted ([[project_friction_budget_baseline_ratchet]]).

**Story 6.40a disposition (declaration affirmed, no new row; 2026-12-15, branch `story/6-40a-mounted-annotations`):** comment text only — the `$comment.refused_within_wait` sentence in `packages/i18n/locales/{en,hi}/claim.json` and a comment in `apps/mobile/tests/unit/joining-wait-family-copy-resolves.test.ts` are annotated to say the family's appeal card is mounted (Story 6.40, landed `8b767d88`). ⛔ A word a family sees, ⛔ a step, ⛔ an interaction changed — every translated value is identical to `main` (parsed, both locales); the touched test is a development file. The friction of the card itself is declared in the Story 6.40 block above. ⛔ No measured delta is claimed.

**Story 14.7a disposition (declaration affirmed, no new row; 2026-12-18, branch `story/14-7a-observability-log-contract`):** server-side logging only. The `apps/public` files touched are the Astro middleware that installs the process logger before a page runs (`src/middleware.ts`, `src/lib/logger.server.ts`; it calls `next()` unchanged — ⛔ a header, ⛔ a redirect, ⛔ a page output added), the one `console.warn` in `src/lib/well-known.server.ts` moved to that logger (a LOG line; the endpoint still answers 404 for a variable that does not parse, exactly as before), the server-bundle config (`astro.config.mjs` `noExternal` gains `@twt/logger`; client bundles are untouched), the image's manifest COPY (`Dockerfile`), the dependency and lint preset (`package.json`, `eslint.config.js`) and two development tests. ⛔ A word, ⛔ a step, ⛔ an interaction, ⛔ a field, ⛔ a client script a visitor sees changed — no member or visitor pays anything new, so no row is warranted. One failure mode is named, not a friction: an invalid `LOG_LEVEL` makes the public server refuse requests naming `LOG_LEVEL` (a deploy-time misconfiguration, recorded as `deferred-work.md` 14.7a-D4 (b)), ⛔ a step a visitor takes. ⛔ No measured delta is claimed: the page-weight baseline is unchanged and ⛔ ratcheted — there is no measurable build output yet ([[project_friction_budget_baseline_ratchet]]).

**Story 11b.7 disposition (declaration affirmed, no new row; 2026-12-19, branch `story/11b-7-stat-card-strip-component`):** comment text only. Three `apps/public` comment blocks — `src/lib/sahyog-vivran-render.ts`, `src/pages/sahyog-vivran/[driveToken].astro` (frontmatter comment) and the `<style>` comment in `src/pages/sahyog.astro` — gain a dated pointer saying a Pariwar Sahyog-totals producer now exists for the ADMIN console only (Decision `2026-12-19-614`) and that a public placement is still unruled; the *do not stub* order stands. ⛔ A word, ⛔ a step, ⛔ an interaction, ⛔ a field, ⛔ a client script a visitor sees changed — the strip renders in `apps/admin` only, which is staff-facing, so no member or visitor pays anything new and no row is warranted. ⛔ No measured delta is claimed: the page-weight baseline is unchanged and ⛔ ratcheted ([[project_friction_budget_baseline_ratchet]]).

**Story 11b.8 disposition (declaration affirmed, no new row; 2026-12-19, branch `story/11b-8-real-data-test-gate-accessibility-audit-gate`):** accessibility fixes only — ⛔ a word a sighted visitor reads, ⛔ a field, ⛔ a flow step, ⛔ a client script added. `apps/public`: (1) every `/sahyog` table now scrolls inside its own container at phone width, so the PAGE no longer scrolls sideways at 360 (it did, 820 px, in every populated state); each container is a focusable `region` named by its caption, which adds **one Tab stop per table** for a keyboard visitor — named here as the only cost, ⛔ a step in any journey; (2) the stage explainer's "i" is drawn by CSS (same glyph); (3) Vivran's two top-level sections are `region` landmarks again and its explainer gains a real focus ring; (4) a drawn memorial photo with no description shown carries the approved spoken fallback (BigDev 2026-12-19); (5) an unbroken string wraps instead of overflowing. `apps/mobile`: the noticeboard's seal, skeleton and pinned list are announced correctly; the memorial family screen names each row to a screen reader, says a copy or a removal, and moves focus where a focused control vanished (BigDev-approved spoken-only strings, 2026-12-19). ⛔ No visible step is added for a member. Page weight: `PublicShell.css` grew (the shell rules above) — total about 11,471 → 12,042 bytes, far under the 512,000 ceiling; the baseline-of-record stays 3942 and is ⛔ ratcheted ([[project_friction_budget_baseline_ratchet]]). The new `a11y-axe` CI job and the test harnesses under `apps/public/tests/` and `apps/mobile/tests/` are ⛔ shipped to anyone.
*(2026-12-19, later the same day — Story 11b.8, appended; the block above is kept as written:)* the family screen's focus moves were REVERTED after the emulator pass (`e142b2ce`) — it names each row and says a copy or removal, and ⛔ moves focus; also since: five public pages and the admin reconciliation page draw ONE `main` landmark, the two header-less 11b member routes pad for the status bar, and the admin header nav wraps. Still ⛔ a word, step, field or script a visitor sees added; ⛔ new row.

**Story 11b.5c disposition (declaration affirmed, no new row; 2026-12-19, branch `story/11b-5c-member-app-shows-the-memorial`; `2026-10-31-432` R1 A, `2026-12-19-617` MC6 / MC7 / MC8):** the members' app drive screen (`apps/mobile/components/drive-detail/`) now SHOWS the family memorial — the family's words, their photo with its description, and the family list — directly under the dead member's name, for memorials sent under the v4 permission only. Read-only: ⛔ no tap, ⛔ no field, ⛔ no gate, ⛔ no new screen and ⛔ no new copy key (the public page's own strings are reused). The memorial is fetched beside the drive detail (a second request started together with the first, ⛔ not a step), and its loading, error and absence all render nothing — the drive screen's own states are unchanged. The one cost, named: on a drive with a memorial, a member scrolls past it to reach the facts and the nominee's bank details below it (MC6, accepted with `-432` R1 A's "beside the member's name"). `apps/public`: one TEST file only (`tests/member-drive-detail-field-floor.test.ts` — the floor's four memorial gaps closed), ⛔ shipped to anyone; ⛔ no page, component or style changes, so ⛔ no page-weight change. The baseline-of-record is ⛔ ratcheted ([[project_friction_budget_baseline_ratchet]]).

**Story 11b.5c-CF1 disposition (declaration affirmed, no new row; 2026-12-20, branch `fix/field-worker-people-render-settle-race`):** a test-only change — `apps/mobile/tests/unit/field-worker-people-render.test.ts` waits for the mocked request to finish instead of a fixed 20 ms, and `apps/mobile/tests/unit/wa-signup-step-render.test.ts` waits for the iOS announcement instead of counting it the moment the line appears. ⛔ No screen, ⛔ no copy, ⛔ no flow step, ⛔ no field and ⛔ no tap is added, removed or reordered; the people screen the file renders is ⛔ touched. The gate lists the file because it sits under `apps/mobile`. ⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]); `apps/public` is ⛔ touched ⇒ the page-weight baseline is unchanged and ⛔ ratcheted ([[project_friction_budget_baseline_ratchet]]).

**Story 3.19a disposition (declaration affirmed, no new row; `2026-12-12-586` item 2, `2026-12-13-588` Q4 A, `2026-12-20-619` DL1-DL3 A, `2026-12-23-620`; 2026-12-23, branch `story/3-19a-membership-fee-card-for-a-paid-member-while-the-fee-is-optional`):** the member app now shows a paid member whose paid-for year has ended the same optional "Membership fee" card it already shows a member who has not paid, while a Pariwar's fee is optional. The files are `apps/mobile/components/renewal/{RenewalStatusWidget.tsx,useRenewalStatusQuery.ts}`, `app/(fee)/joining-fee.tsx`, `components/fee/{FeePaymentBody.tsx,invalidate-joining-reads.ts}`, `app/(membership)/index.tsx` with `components/member-status/*`, `app/(renewal)/payment.tsx` (a key constant), `lib/session-context.tsx`, `packages/ui/src/member-status/*`, `packages/i18n/locales/{en,hi}/common.json` (five keys) and their tests; `packages/domain/src/validity-cache/store.ts` is server-side only.
1. **The card:** ONE added optional affordance on Home - read-only words and one "Pay the fee" button that opens the payment screen the member already knows. It is ignorable: ⛔ blocking, ⛔ a form, ⛔ a prompt to answer, ⛔ a push, reminder or message. Where the fee is required the renewal card is unchanged. ⛔ New friction beyond that one optional card, which the Panel ruled (`-586` item 2, `-588` Q4 A).
2. **The payment screen:** a paid member reads the ruled sentence as its intro, and the Confirm hint no longer says "complete signup" (untrue for every member on this screen). Words only. ⛔ A step, field or tap added, removed or reordered.
3. **After paying:** Home's card is gone and the status screen shows the new date without a restart (the app re-reads two values the screen already used); a different member signing in on the same phone no longer sees the previous member's status. ⛔ A step.
4. **The status screen, fee optional only:** a member whose paid-for year has ended no longer sees "Valid through" or "Days remaining until lapse" - two lines REMOVED, ⛔ added. "You are in the renewal grace window" stays for a member who was in grace. ⛔ A warning added.
5. **Not built here:** hiding these cards while a death report stands (`-620`, option A) is row `3-19b`, which carries its own disposition.

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]). Seen on a device (`Pixel_9`, Hindi, 2026-12-23): the card, the payment screen, Home after paying, the status screen before and after, a first-year member (no card) and a fee-required member (the renewal card unchanged) on the first pass; the pay-then-status leg again on the final server code, where it also failed without the server change. ⛔ Seen: TalkBack (non-blocking, `-568`). `apps/public` is ⛔ touched => the page-weight baseline is unchanged and ⛔ ratcheted ([[project_friction_budget_baseline_ratchet]]).

**Story 3.19b disposition (declaration affirmed, no new row; `2026-12-23-620` option A, `2026-12-23-621` DL1-DL4 A and its dated line; 2026-12-23, branch `story/3-19b-home-fee-cards-hidden-while-a-death-report-stands`):** the member app's Home screen no longer shows the three cards that ask for the membership fee (the never-paid "Membership fee" card, the renewal card where the fee is required, the paid-member "Membership fee" card while the fee is optional) from the day a claim for the member's death is filed until a District Admin finds the member alive and innocent. The files are `apps/mobile/components/fee/{useFeeCardsGate.ts,fee-cards-cache.ts,JoiningFeeHomeCard.tsx}`, `components/renewal/RenewalStatusWidget.tsx`, `lib/session-context.tsx` and their tests; the new read (`GET /member/vyawastha-shulk/home-cards`) is server-side.
1. **The three cards, while a death report stands:** REMOVED from Home - three optional affordances taken away, ⛔ added. ⛔ A step, field, tap, prompt, push, reminder or message added; ⛔ new words (the cards are simply absent - `-620` "Not decided here"). The cost the Panel accepted: a living member wrongly reported dead, where the fee is required, has no in-app warning and no button to pay until the finding.
2. **Every member, every Home mount:** the fee cards now appear only after ONE extra read answers (a single request; no spinner, no placeholder - the slot is empty until it answers), and not at all while that read fails, times out or is refused (`-621` DL3 A - a departure in a failure mode, recorded as `3.19b-D2` at landing). ⛔ A step or tap added; the cards' own words, figures, buttons and routes are unchanged.
3. **Not here:** the status screen's lapse / grace lines, the lock-in widget's line and the two payment screens reachable by deep link are unchanged (`-621` DL4 A, `3.19b-D1`).

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]). Seen on a device (`Pixel_9`, Hindi, 2026-12-23, on `2bb93e86e`): each of the three cards shown, then gone after a claim was filed and Home regained focus; card 1 back after the innocent finding and a foreground; no fee card in the frames after a cold start with the report standing; the same claim with the app from before this story still showed the renewal card. ⛔ Seen: TalkBack (non-blocking, `-568`). `apps/public` is ⛔ touched => the page-weight baseline is unchanged and ⛔ ratcheted ([[project_friction_budget_baseline_ratchet]]).

**Story 6.22d disposition (declaration affirmed, no new row; `2026-12-23-622` DL0-DL15 A, the Panel's `2026-12-24-623` Q4 A; 2026-12-24, branch `story/6-22d-fraud-register-refer-impose-lift-and-member-ban`):** a member whose membership a Trust BAN ended reads ONE more sentence where a termination is already explained - *"The Trust has decided you cannot join the Trust again. Only the Trust can lift this. Please call the helpline."* - on the sign-in "terminated" screen (shown only while `termination_access_block` is ON), the status screen's termination line, and the termination notice; the ground is named "financial fraud (…)". The member-app files are `apps/mobile/app/(auth)/{otp.tsx,terminated.tsx}`, `app/_layout.tsx`, `lib/session.ts` (each forwards one `banned` value) and `tests/unit/terminated-surface.test.ts`; the status screen's choice is `packages/ui/src/member-status/*`, the copy `packages/i18n/locales/{en,hi}/common.json` (five keys); everything else is server-side or the admin console.
1. **A banned member's termination copy:** one sentence ADDED to three existing explanations; ⛔ a step, field, tap, prompt, push, reminder or form added; the notice is the termination notice already sent (⛔ a second one - the suspension written in the same act sends none). An ordinary termination's words are byte-identical (a test).
2. **Not here:** joining, sign-up and every other member surface are unchanged - ⛔ a bar at joining (`6.22d-D1`), ⛔ a flag at sign-up (`6.22d-F3`).

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]). ⛔ Seen on a device yet (Row 75's landing leg); the composed Hindi sentences owe BigDev's word-for-word approval before landing. *(2026-12-24: APPROVED as composed — BigDev, "approve as composed"; roster Row 75 (c).)*

**Story 11b.6 disposition (declaration affirmed, no new row; `2026-12-24-625` Q1 A / Q2 B / Q3, `2026-12-24-626`, `2026-12-24-627` IM1-IM11; 2026-12-24, branch `story/11b-6-in-memoriam-roll-consent-governed-revocable-invariant`):** a NEW public page, `/in-memoriam` - a quiet roll of the Pariwar's members who have died, one line each (the name, then district · month and year of death · school / office · designation, each only when present), newest drive first, a district filter and pages. It asks nothing of anyone: ⛔ no form to fill but an optional district search, ⛔ no login, ⛔ no family step (the member's own accepted Terms are the basis - `-160` cl.6: ⛔ no family veto, so ⛔ no family friction either), ⛔ no member-facing change in the app. The one friction a visitor meets is the SAME absence the Sahyog Drive row above already declares - ⛔ no search by a person's name (⛔ no blind index; `11b.6-D2`) - so that row's reasoning EXTENDS to this page and ⛔ no new row is added. The page says nothing about why a name is absent (an empty roll is one neutral line). `/sahyog` and the per-claim Sahyog Vivran page now stop showing a drive once a District Admin records a finding on its claim (`-625` Q4 A, `-626` F2 A) - a disclosure narrowing, ⛔ a step added for anyone. Held empty in production by `IN_MEMORIAM_ENABLED` (off) until roster Rows 73 (f) / 74 (j) are re-run over the page. ⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]); the `a11y-axe` job scanned 6 states × 2 languages × 2 widths of the page with 0 violations (2026-12-24, local).

**Story 3.20 disposition (ONE new row — the signup "Your designation" step; ⛔ no row retired, ⛔ row amended; `2026-12-24-626` F1, `2026-12-24-632` DL2 / DL3 / DL4 A, `2026-12-24-633` Q2 A / Q4 B; 2026-12-24, branch `story/3-20-designation-asked-at-registration`):** the
story's member-facing changes are `apps/mobile/app/(signup)/designation.tsx` (new — the step between `workplace` and `nominees`),
`components/designation/DesignationForm.tsx` (new — shared with Life Events), `lib/wizard-steps.ts` (the step inserted — *"Step N of M"*
is now of 9), `app/(signup)/workplace.tsx` (its next step), `app/(life-events)/designation.tsx` + the hub card on `(life-events)/index.tsx`
(*"My designation"*), `lib/designation.ts`, `lib/designation-i18n.ts`, `packages/i18n/locales/{en,hi}/designation.json` and their tests.

1. ⭐ **The new row (above).** Payer: every new member — one more signup screen, one line typed. Protects: the identity the Trust
   checks and tells apart (`-626` F1). `forced`: every new member passes the screen and it is REQUIRED (`-633` Q2 A) — but anyone can
   answer it (a retired member writes their last post), so it ⛔ blocks a person who will answer; a person who will ⛔ write any
   designation cannot finish joining in the app (the Panel's accepted cost). ⛔ A lock-in step (`evaluateLockInGate` unchanged); the 3.18
   resume rule returns a person to it.
2. **Life Events → *"My designation"*:** an optional screen to change it (a promotion, a correction) — ⛔ asked, ⛔ a reminder; ⛔ new row
   (optional and member-initiated, like the address change).
3. **The field worker's joining checklist** (`app/(field-worker)/field-worker/people.tsx`, `-633` Q5 A): one more READ-ONLY line per
   person, *"Designation given: yes / not yet"*, after the workplace line — ⛔ a tap, ⛔ a field; the worker learns given / not yet only.
   The "Finish joining" card on Home can now open the designation step (3.18's resume rule) — ⛔ a new card.

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]); ⛔ demonstrated on a device yet (the render tests mount real
React with native primitives mocked in jsdom — ⛔ native layout, Hindi wrapping or a real screen reader). `apps/public` is ⛔ touched by
this disposition ⇒ the page-weight baseline is unchanged and is ⛔ ratcheted ([[project_friction_budget_baseline_ratchet]]).

**Story 6.22f disposition (declaration affirmed, no new row; `2026-12-25-635` DL6 A / DL7 A, the Panel's `2026-12-25-637` Q3 (a) A / (b) A; 2026-12-25, branch `story/6-22f-fraud-flag-wait-found-alive-text-and-refile-hold`):** when a member was once found ALIVE and innocent after a claim for their death, a NEW claim for them is held at filing until a District Admin lets one through (`2026-11-21-477` Q8 (c) B, Trustee-ratified). In the member app the person filing then meets the EXISTING "please call the helpline" screen with its own words - *"This claim cannot be filed yet"* / *"A District Admin must check this claim before it can be filed. Please call the helpline."* The files are `apps/mobile/app/(claim)/{relationship.tsx,refile-helpline.tsx}`, `lib/refile-helpline-copy.ts`, `tests/unit/refile-copy-resolves.test.ts` and `packages/i18n/locales/{en,hi}/claim.json` (two keys); everything else is server-side or the admin console.
1. **The family of a member once found alive who has now died:** REAL friction, ruled by the Panel with its cost named (*"the family's claim waits at filing until a District Admin acts"*): the filing is refused, they call the helpline, and they file AGAIN after the release. It protects the living member, whose account a false claim would lock once more. ⛔ Told why (Q3 (b) A).
2. **Every other family:** nothing changes - ⛔ a step, field, tap, prompt, push, reminder or form added; the 6.19c screen's words are untouched.
3. **A flagged claim waits for approval** until a District Admin settles the flag (staff-side); the family is ⛔ told by the app that it waits (⛔ asked of the Panel - recorded in the story). One text goes to the filer when a claim is closed because the member was found alive, in words already registered.

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]). ⛔ Seen on a device yet. `apps/public` is ⛔ touched => the page-weight baseline is unchanged and ⛔ ratcheted.

**Story 13.7 disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; `2026-12-25-640` QE4 A / QE6 A / QE7 A / QE8 A; 2026-12-25, branch `story/13-7-invite-share-sheet`):** the invite adds ⛔ friction to anything a member must do — it is an option nobody is
asked to take (`docs/invite-philosophy.md`). The member-facing changes:

1. **A quiet Home entry, *"Invite a colleague"*** (`components/invite/InviteTeachersEntry.tsx`) — one more line among the settings-style entries, for a
   member who has joined; ⛔ a card, ⛔ a badge, ⛔ a reminder, and ⛔ a request of its own.
2. **The invite screen** (`app/(settings)/invite-teachers.tsx`, `components/invite/`) — the message, then WhatsApp, SMS or Other apps, equal; Back costs
   one tap and asks nothing. Home card (b)'s *Invite* now opens it instead of the phone's share sheet: ⚠ ONE more tap on that path, in exchange for
   seeing the message before choosing how to send it. Optional and member-initiated, so ⛔ a ledger row.
3. **The SMS day cap** — after 100 composer openings in a day the button gives way to *"You've shared enough for today, thanks!"*; the other two ways
   stay. It protects the people who would receive the messages; ⛔ a member meets it in ordinary use.
4. **A wait of at most 3 seconds** for the member's link when the screen opens; without an answer the buttons work with today's message.
5. **The find screen** (`app/(life-events)/known-people-find.tsx`) — unchanged taps; its message gains the link when there is one.
6. **`/invite`** — in the app a plain page with one button to Home; on the public site a static page (`apps/public/src/pages/invite.astro`): ⛔ script, ⛔ form.

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]); the page-weight baseline is unchanged and is ⛔ ratcheted
([[project_friction_budget_baseline_ratchet]]).

**Story 3.17a disposition (declaration affirmed, no new row; `2026-11-27-515` Q3 A, `2026-12-25-641` DL6 A, `2026-12-25-642` Q4 A, `2026-12-25-644` F2 A, `2026-12-25-646`; 2026-12-25, branch `story/3-17a-grace-when-fee-made-required`):** where the Trust makes the membership fee required in a Pariwar, a member who joined without paying is told so on Home and has 90 days to pay. The files are `apps/mobile/components/fee/{useFeeHomeCards.ts,JoiningFeeHomeCard.tsx,FeePaymentBody.tsx}`, `components/renewal/{RenewalStatusWidget.tsx,useRenewalStatusQuery.ts}`, `components/member-status/fee-optional-for-status.ts`, `app/(fee)/joining-fee.tsx`, `app/(renewal)/payment.tsx`, `packages/ui/src/member-status/presenter.ts`, `packages/i18n/locales/{en,hi}/common.json` (nine keys) and their tests.
1. **The card (`fee_due`):** it REPLACES the "Membership fee" card this member already had (never both), with the same button and the same payment screen; only the words change (the days left, the last day, or lapsed). ⛔ A step, a form, a prompt or a push added. The fee itself becoming required is the Panel's act per Pariwar, ⛔ this change.
2. **Friction REMOVED:** paying from that button now returns a member in grace or lapsed to active - before, they paid and stayed lapsed (`3.19-D2`); and the same payment reference typed again is accepted as the payment it is, instead of a generic error.
3. **One new error line:** a payment reference already used by someone else, or by this member for an earlier year, says so and says what to do; before, the generic failure line.
4. **Home:** the fee status and the renewal status are read again on focus and on return to the foreground (two small requests, joined between the two cards; ⛔ a spinner).
5. **The status screen:** a lapsed member who never paid reads "Expired - you can renew" instead of "Pending onboarding".

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]). Seen on a device (`Pixel_9`, Hindi, 2026-12-25): the card with 90 days, on the last day and lapsed; the payment screen from each; the used-reference line; Home after paying from grace and from lapse; the status screen lapsed; no card while a death report stands. ⛔ Seen: TalkBack (non-blocking, `-568`). `apps/public` is ⛔ touched => the page-weight baseline is unchanged and ⛔ ratcheted ([[project_friction_budget_baseline_ratchet]]).

**Story 7.12 disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; `2026-12-26-652` DL3, DL4, DL9; 2026-12-26, branch `story/7-12-pool-open-close-and-settle-producers`):** drives now really open, close and are marked Verified. In `apps/public` only two code comments change (`src/pages/sahyog.astro`, `src/pages/sahyog-vivran/[driveToken].astro`): ⛔ a word, step or script on a page. `apps/mobile` is ⛔ touched. What members and families meet differently comes from the server:

1. **The family a drive is for:** after Day 15 their upload screen stays open until the drive is Verified (before, it would have disappeared at the close). REAL friction, named by DL4 (c): a drive is Verified only once a statement uploaded AFTER the close has been read, so a family that uploaded just before the close uploads ONCE more. It protects the public sentence *"Every contribution has been checked against bank records"*. ⛔ An upload is forced: without one the drive stays Closed.
2. **A member who paid in time:** nothing to do. A payment number entered before the close still counts when the bank statement arrives later.
3. **Fewer messages after the close (DL9):** a mismatch sends ⛔ push and the pending-payment reminders stop, because "retry" could make a member pay twice. Cost: a member whose payment is still unconfirmed sees it in the passbook and is ⛔ told.

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]); the page-weight baseline is unchanged and is ⛔ ratcheted ([[project_friction_budget_baseline_ratchet]]).

**Story 13.7a disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; `2026-12-25-650` option A, `2026-12-26-653`; 2026-12-26, branch `story/13-7a-removed-member-cannot-invite`):** ⛔ friction is added to anything a member must do. The files are `apps/mobile/components/{known-people/useHomePromptsQuery.ts,known-people/useKnownPeopleQueries.ts,home/HomePromptCards.tsx,invite/InviteTeachersEntry.tsx,workplace/InviteColleaguesCard.tsx}`, `lib/home-cards.ts` and `app/(settings)/invite-teachers.tsx`.
1. **A member the Trust has removed** no longer sees *"Invite a colleague"* or *"Invite your colleagues to join"*, and **a person who has ⛔ finished joining** no longer sees the card (the line was already hidden from them, `-640` QE4 A). For both, the invite screen sends them back to Home. They are ⛔ told why (the cost the Panel accepted). A restoration, or finishing joining, brings all of it back.
2. **Every other member:** the same line, card, screen and words. From Home the invite screen opens at once, on the answer Home already holds. Opened by its address with ⛔ answer yet, it shows a spinner first; if that read fails, the existing *"Could not load. Please try again."* with *"Try again"*.
3. **Home and the invite screen** ask again on focus and on return to the front (one small request, joined with one already running; ⛔ a spinner).
4. **Card (b)'s two buttons** can wrap a long label instead of a fixed height.

⛔ No measured delta is claimed ([[feedback_record_unattested_no_backfill]]). Seen on a device (`Pixel_9`, Hindi, 2026-12-26): items 1 and 3, the unchanged screen of item 2 (with the server unreachable too), and item 4 at 2× font, where each label still fitted on one line. ⛔ Seen: item 2's spinner and error line; TalkBack (non-blocking, `-568`). `apps/public` is ⛔ touched => the page-weight baseline is unchanged and ⛔ ratcheted ([[project_friction_budget_baseline_ratchet]]).

**Story 11b.23-CR2 disposition (declaration affirmed, no new row, no row retired, no row amended; a TEST-ONLY change; 2026-12-26, branch `story/11b-23-nominee-name-read-under-the-wrong-encryption-class`):** the one file under `apps/mobile` this story changes is `apps/mobile/tests/unit/drive-list-render.test.ts` - one new test (second code review, 11b.23-CR2-P2) that the members' drive-list row carries the nominee's name on its visible line and in its spoken label. No screen, no copy, no flow step, no field and no tap is added, removed or reordered; `apps/mobile/components/drive-list/MemberDriveList.tsx`, which the test reads, is not touched. The gate lists the file because it sits under `apps/mobile`. What the member SEES does change with this story, through the server and not the app: the row's district line now reads *"{district} · Nominee: {name}"* where it used to show the district alone, because the list now reads the name with the right encryption class (`2026-09-07-205` cl.1, `2026-09-04-190` cl.3). That adds words to a line the member already reads and costs no step. No measured delta is claimed ([[feedback_record_unattested_no_backfill]]). Seen on the emulator (`Pixel_9`, 2026-12-26, the build's pass): Live and Closed rows in Hindi; not seen: a real phone, TalkBack speaking it (non-blocking, `-568`). `apps/public` is not touched => the page-weight baseline is unchanged and not ratcheted ([[project_friction_budget_baseline_ratchet]]).


**Story 6.39c disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; `2026-12-26-656`; 2026-12-26, branch `story/6-39c-lapse-check-at-claim-time-and-the-panel-exception`):** ⛔ friction is added to anything a member or a family must do. The files are `apps/mobile/lib/appeal-status.ts`, `apps/mobile/components/claim/AppealStatusCard.tsx` (a comment) and the public drive page `apps/public/src/pages/sahyog-vivran/[driveToken].astro`.
1. **The family's appeal card:** for a claim refused because the membership had lapsed, one of two lines of the Panel's words stands in place of the plain line. The same button, the same single press.
2. **A claim refused again after a won appeal** shows the existing words of a final no with the existing outside-remedy line, instead of "Good news".
3. **The public drive page** loses a block (how a claim was approved). Nothing is added; the page is smaller. ⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted.
4. **The trustee's page and its two step-up codes** are staff surfaces, outside this budget.

**Story 7.19 disposition (two rows added; 2026-12-27, branch `story/7-19-read-a-statement-from-any-bank`):** the family's statement upload takes a file from any bank. One question goes: the bank is asked only when the claim has accounts at two. Two frictions come, both in the Panel's words (`2026-12-27-683`). ⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted.

**Story 11b.18 disposition (declaration affirmed, no new row, no row retired, no row amended; `2026-12-28-702`, `2026-12-28-703`; 2026-12-28, branch `story/11b-18-drive-target-write-authority-retired-v2`):** the one file under `apps/public` this story changes is a test helper that is not run in CI, `apps/public/tests/web-audit/admin-web-audit.pw.ts` (the admin drive-target page's walk now goes over the two switches). No public page, word, step or script changes, and `apps/mobile` is not touched. Members, families and visitors see exactly what they saw before: the calculated target, only where a Super Admin has turned it on. The page that changes is a staff page, outside this budget. ⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted.

**Story 13.9 disposition (three rows added; ⛔ row retired, ⛔ row amended; `2026-12-26-661`, `2026-12-29-709`; 2026-12-29, branch `story/13-9-field-worker-assisted-registration-draft`):** friction goes down for a person who was helped, and is unchanged for everyone else.
1. **A person who was helped** sees one screen before the terms, then finds the identity, workplace, designation and nominee steps filled in and marked "Please check it". They still press through every step and send each one themselves. One line with "This wasn't me" stands on every step and on Home until Submit.
2. **Everyone else** sees no new screen, word or tap. After a FIRST sign-in the app asks the server once whether a registration was started; each step that could be filled in waits for the same question. Every one of these waits ends at 5 seconds, and on a failure joining goes on as before.
3. **The signup nominee, health and identity steps now scroll** (3.15a V5): the Save button could not be reached on a Pixel 9 before.
4. **Field workers** (a volunteer or paid worker, ⛔ a member) gain four screens behind a switch that is off.
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted.

**Story 7.24 disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; `2026-12-27-677`, `2026-12-29-713`; 2026-12-29, branch `story/7-24-accept-a-16-character-payment-number`):** friction goes down. No step, tap or question is added.
1. **A member who paid by NEFT** can enter the 16-character number their bank gave them; it was refused before. Small letters, spaces at the ends and HDFC's four zeros are put right by the server.
2. **Contribution page:** the box for the number is there as soon as an account is chosen. A family with no UPI ID had no box at all; with one, it came only after the UPI button was pressed. Entering the number is the same declared step as before (Story 8.4).
3. **Both fee screens** say that a number looks wrong before anything is sent. Before, the member was told to try again and failed again. "Continue without paying" stays available.
4. **A failed load** of the payment details shows "Try again" in place of a spinner that never ended.
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted. `apps/public` is ⛔ touched.

**Story 13.6a disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; `2026-12-29-721`, `2026-12-29-722`, `2026-12-29-725`; 2026-12-30, branch `story/13-6a-field-worker-marks-a-person-unreachable`):** ⛔ friction is added to anything a member or a family must do. The files are the field worker's own app only: `apps/mobile/app/(field-worker)/field-worker/people.tsx`, `components/field-worker/PersonReach.tsx`, `lib/{field-worker-api,field-worker-people-snapshot,field-worker-reach}.ts` and their tests.
1. **The field worker** (a volunteer or paid worker, ⛔ a member) gains one OPTIONAL act on a joined person: "Cannot reach this person", then "Yes, tell the Trust" (two presses), and one press to take it back. Nothing is required of them, and nothing about their code or credit changes.
2. **While the list is being read**, the worker's buttons are held for that moment.
3. **The member** presses nothing and is sent no message.
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted. `apps/public` is ⛔ touched.

**Story 6.41 disposition (one row added; ⛔ row retired, ⛔ row amended; `2026-12-28-698`, `2026-12-30-726`; 2026-12-30, branch `story/6-41-helpline-words-for-a-refused-claim`):** one friction comes, on the phone only.

- **Added:** a person who rings to hear why a request was refused reads back a code from their own phone. The Panel chose it and accepted its cost: *"A family whose number has changed hears only the short line, and so does one whose request has no claimant on record."*
- **⛔ Asked of anyone to file, to ask for a review, or to hear where a review stands:** none of these needs a code (DL7, AC8). Before filing the operator asks for the date of death; it can be skipped, and it never holds up the filing.
- **The app:** one more line is READ during a review (why the request was refused); ⛔ step, tap or question is added. ⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted.

**Story 7.22 disposition (one row AMENDED, ⛔ new row, ⛔ row retired; `2026-12-27-674`, `2026-12-27-675`, `2026-12-30-730`; 2026-12-30, branch `story/7-22-polls-approved-by-a-trustee-with-results-members-see`):** friction for a member goes DOWN; voting stays optional, and nothing they hold depends on it.
1. **The amended row** is Story 10.15's (answering a poll): a poll now asks ONE question, by one or more taps, ⛔ a questionnaire with written answers. That a vote cannot be changed is unchanged, and is said before voting.
2. **More to read before voting:** one line under each choice saying what it would mean. That is the point of the poll (`-674` item 7), ⛔ a step.
3. **More members are asked:** everyone who has joined, also while waiting, gets the one message when a poll opens (`-675`). ⛔ No second message at the decision (DL5 A).
4. **After voting** the result, and later the decision, are read on the same screen; nothing has to be pressed for them. A lost answer to a vote ends on the result by itself.
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted. `apps/public` is ⛔ touched.

**Story 13.10 disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; `2026-12-30-733`; 2026-12-30, branch `story/13-10-mobile-screen-tests-stop-failing-at-random`):** ⛔ friction is added to or taken from anything a member, a family or a field worker does. Only test files under `apps/mobile/tests/unit` changed (how five render test files wait for the screen); ⛔ no app file, word or step changed. ⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted.

**Story 7.22-followups disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; `2026-12-30-740`; 2026-12-30, branch `fix/7-22-followups`):** ⛔ step, tap or question is added for a member.
1. **A member:** the bar's arrow on one poll goes back to the list, ⛔ out of polls; membership status and polls show one bar; the claim and joining screens show a title in place of a folder's name.
2. **Staff, ⛔ a row of this ledger:** discarding a poll draft now takes a second press, because a discarded draft cannot be opened again.
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted. `apps/public` is ⛔ touched.

**Story app-opens-on-home disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; 2026-12-30, branch `fix/app-opens-on-home`):** friction for a member goes DOWN. A signed-in member who reopens the app lands on Home, not on the claim screen they then had to leave. ⛔ Step, tap, question or word is added. ⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted. `apps/public` is ⛔ touched.

**Story 6.43 disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; `2026-12-28-699`, `2026-12-30-734`; 2026-12-30, branch `story/6-43-family-says-why-it-appeals-and-can-send-a-paper`):** ⛔ step is added that a family must do. The files are the claim screen only: `apps/mobile/app/(claim)/shepherd.tsx`, `components/claim/{AppealFamilySection,AppealStatusCard,AppealStatusSection}.tsx`, `lib/{use-paper-picker,use-death-certificate-upload,with-timeout}.ts` and their tests.

1. **Asking for a review** is the same one press, with nothing to fill in.
2. **Two OPTIONAL boxes** appear on the same card afterwards, for as long as the review is open: say why, and send a paper. The first line says *"You do not have to."* ⛔ Code, ⛔ question, ⛔ deadline.
3. **By phone**, the person who made the request reads back a code before their words are saved: the check of Story 6.41's row above, for a second purpose. The family can use the app, or say nothing.
4. **The death-certificate screens** share their file picker with the new box; their steps and words are unchanged.
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted. `apps/public` is ⛔ touched.

**Story 6.43-review2 disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; 2026-12-31, the second code review's fixes, after landing):** ⛔ step, word or choice is added. The files are the appeal card's two boxes and the picked-file helpers: `apps/mobile/components/claim/AppealFamilySection.tsx`, `lib/{held-file,use-paper-picker}.ts` and their tests.
1. **A paper** whose answer a proxy lost (520, 522, 524) is now sent once more, as the other gateway errors already are: the payer is a family on a slow or poor line (up to one more upload of 10 MB), and it protects their paper from being reported as not sent. A second file of the same name is no longer taken for the first where the phone states no size.
2. **The words box** counts most emoji as one character, as the server does, and refuses a change that would cut the end of a full text.
3. **A copy written back short** (a nearly full phone) is not sent; the family is told it did not go through, as before. The bank statement upload shares this.
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted. `apps/public` is ⛔ touched.

**Story 7.29 disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; `2026-12-30-741`, `2026-12-30-744`; 2026-12-31, branch `story/7-29-members-are-told-of-a-poll`):** one interruption comes, and it is small on purpose.
1. **The pop-up:** a member who has not voted in an open poll sees it once for that poll, at most one each time the app is opened. It costs ONE press ("Later", or Android's back). ⛔ A row: nothing is asked for, nothing they hold depends on it, and it never comes back for the same poll. The two buttons weigh the same.
2. **⛔ Not shown** right after a vote, on the Shradhanjali tab, over any other page, together with the Trust's own pop-up, or on the phone of a member whose death is reported.
3. **Fewer messages:** a poll no longer sends anything to a member's own WhatsApp, Telegram or SMS (`-744`); the one app notification is in their own language and never comes twice.
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted. `apps/public` is ⛔ touched.

**Story 13.9a disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; `2026-12-30-732`; 2026-12-31, branch `story/13-9a-field-worker-draft-id-photos`):** the work moves from the person to the field worker, and every photo stays optional.
1. **A field worker, starting a registration:** one more box (the mobile number is typed twice, the first time hidden) and one screen FEWER (*"Is this number right?"* is gone). It protects the person whose number would be mistyped: a stranger would get their name.
2. **A field worker, on a registration:** up to three OPTIONAL photos, one press each to open the camera, take, and send. A registration is finished without them; the screen never says one is needed.
3. **The person:** one more list to look at, and one press to use what is on it. In return up to three photos FEWER to take. They can take any photo again, or type their details as before. The consent is theirs to give, one tick, as for their own photos.
4. **Before DigiLocker:** one sentence fewer to read; where a worker's photos are waiting, one line that says so.
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted. `apps/public` is ⛔ touched.

**Story 7.18 disposition (two rows added, ⛔ row retired, ⛔ row amended; `2026-12-31-745`, `-746`, `-747`, `-758`; 2026-12-31, branch `story/7-18-a-late-statement-for-each-family-account`):** the family's statement page asks more of a family than before.
1. **Which account:** where both accounts are at one bank the family now says which one a file is from, by bank and account number. With two banks the bank question stands as before (7.19).
2. **Another statement:** asked only after the drive has closed, for the account or days that are missing, while a payment is not confirmed; and, where every payment is confirmed, only while no statement reaches the last day (`-758`). Staff phone for the same. Nothing is asked while a file waits to be read.
3. **Optional:** from the first day a family may send both accounts' statements, one after the other.
4. **Words:** on a closed drive *"nothing more you need to do"* gives way to *"We will check it now. If we need anything more, you will see it here."*
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted. `apps/public` is ⛔ touched.

**Story 14.9 disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; `2026-12-31-753`; 2026-12-31, branch `story/14-9-the-four-images-start-and-the-public-pages-are-reachable`):** ⛔ step, word or choice is added for a member or a visitor. The files under `apps/public/` are the image's build file and one test: how the public site is built and started, so that its pages can be reached at all.
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted.

**Story 2.8 disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; `2026-12-31-755`, `-756`, `-760`; 2026-12-31, branch `story/2-8-member-notices-are-short-and-the-terms-carry-the-rest`):** ⛔ step, screen or choice is forced on a member, a family or a visitor. What a person reads gets shorter (40 texts). One link, "Terms & Conditions", is added on the app's home page and in the public footer: optional, and nothing waits on it. The data-request tick-box keeps its place; only its help text says when to tick it. One line is taken off the public drive list.
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted.

**Story 7.25 disposition (one row added, ⛔ row retired, ⛔ row amended; `2026-12-31-763`, `-761`, `-762`; 2026-12-31, branch `story/7-25-the-family-can-open-and-send-its-statement`):** a family finds the page for its bank statement by itself.
1. **Asked, optional:** a statement twice a week, by one line on Home and on the page. No reminder is built, and a family that sends none loses nothing.
2. **A step less:** no code is asked for when a statement is sent (`-763`). Until now the page wanted the nominee's code, never asked for it, and said *"try again in a little while"*.
3. **"Try again" only where waiting helps.** Otherwise the page says what to do: call us, choose another file, or nothing more. A page that does not open says so, with a button to try again.
4. **Taken off:** the page's first line, a list that showed another drive's helpers, and two boxes that were not so.
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted. `apps/public` is ⛔ touched.
**Story 6.46 disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; `2026-12-30-728`, `2026-12-31-767`, `2026-12-31-765`; 2026-12-31, branch `story/6-46-helpline-words-for-an-approved-or-closed-request`):** ⛔ step is added to anything a family does today: these answers could not be heard by phone at all.
1. **By phone**, the person who made the request reads back a code before they hear that it was approved, won on review or closed: the check of Story 6.41's row above, for one more purpose. The payer is that person, also when the news is good (`-728` item 2, the cost accepted). Any other caller hears one short line.
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted. `apps/mobile` and `apps/public` are ⛔ touched.
**Story 5.15 disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; `2026-12-31-749`; 2026-12-31, branch `story/5-15-the-app-receives-push-messages`):** one question comes, once in the life of the app on a phone.
1. **The pop-up "Get the Trust's notices":** the payer is a member on Android 13 or later. It costs ONE press ("Not now", or Android's back), or two for a yes (ours, then Android's own). It protects them from missing a drive, a reminder or a decision about their membership. ⛔ A row: nothing they hold depends on the answer, it is never asked again on that phone, and the two buttons weigh the same. ⛔ Asked at signup, where the wizard is long already.
2. **It takes the poll pop-up's place, ⛔ a second one:** in the opening in which it appears, the poll waits for the next.
3. **One more quiet entry on Home** ("App notifications"), a page to read, with one button to the phone's settings. ⛔ Shown on an iPhone, or in a build that cannot receive any.
4. **A tap saves steps:** it opens the poll or the membership page itself, and never takes a member out of a page where they fill something in or pay.
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted. `apps/public` is ⛔ touched.

**Story 14.10 disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; `2026-12-31-766`; 2027-01-01, branch `story/14-10-each-visitor-counts-as-one-visitor`):** no new step, question or words for anybody.
1. **Less friction:** a member or a field worker whose session renewal is refused for too many requests (429) stays signed in. Before, they were signed out and needed a new code by SMS. Renewals also leave the limit of 10 a minute.
2. **Less friction on the public pages and at sign-in:** each visitor has a count of their own, so somebody else's visits no longer close a page or refuse a sign-in, unless they share one address.
3. **The one cost:** while a member's renewal is refused and the stored token is about to lapse or has lapsed, the screens say what they say without a network, although the phone has one. The next call tries again. The payer is that member; it protects the server's request limits, and it replaces a sign-out.
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted. `apps/mobile` and `apps/public` are touched.

**Story 7.23 disposition (one row added, ⛔ row retired, ⛔ row amended; `2027-01-01-777`, `-782`; 2027-01-01, branch `story/7-23-a-real-safety-scan-of-uploaded-files`):** every file a person sends is checked for harmful content before it is stored.
1. **A file not taken** (found harmful, an Excel file with macros, or more than can be checked) is sent again as a fresh copy. The payer is whoever sends it. No new sentence is written: the app shows the nearest approved one, and two do not fit exactly (a refused certificate reads *"You can try again"*, a refused helpdesk file that its type is not supported).
2. **While the check is not working, no file can be sent.** The person is asked to try again later; what they typed and picked stays.
3. **A wait:** the check takes a fraction of a second for most files and a few seconds for very long ones. The member's own identity photo may now wait as long as a field worker's (120 s, was 15 s).
4. **Nothing is added to any flow.** The typed-in identity step's API no longer takes a photo, which the app never sent. A locked file is taken as before.
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted. `apps/mobile` is touched; `apps/public` is ⛔ touched.

**Story 2.9 disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; `2027-01-01-775`; 2027-01-01, branch `story/2-9-the-privacy-policy-has-a-page`):** ⛔ step, screen or choice is added for a member, a family or a visitor. One link to the Privacy Policy, in five places: the foot of every public page, the app's home page, the sign-in page, the terms step of joining, and the claim's consent page. It is optional everywhere: nothing is forced, nothing waits on it, and no agreement is added (DL3 A).
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted.

**Story 6.44 disposition (declaration affirmed, ⛔ new row, ⛔ row retired, ⛔ row amended; `2026-12-16-596`, `2026-12-31-768`, `-769`, `-770`; 2026-12-31, branch `story/6-44-family-claim-status-line-and-request-for-support-word`):** ⛔ step, press or choice is added.
1. **The family's request page** (`apps/mobile/app/(claim)/shepherd.tsx`) starts with the step the request is at, so a family need not call to learn that it was approved. "We need a document from you to go on." asks for ⛔ more than the certificate notice under it asked before; the notice moved up so that its button follows the line.
2. **A family still has to call** where the app says nothing or little: a closed request (the reason is told by phone only), a collection that ended with ⛔ confirmed payment, a member found alive. The payer is that family; the costs were accepted (`-596` item 2, `-768` DL4, DL9, DL10).
3. **Words:** 77 texts say "request for support" for "claim"; seven of them are now under 30 words. The home page's button and four headings may take more room, and the helpline's low-emphasis button wraps ⛔ cuts its words.
⛔ No measured delta is claimed; the baseline is unchanged and ⛔ ratcheted. `apps/public` is ⛔ touched.
