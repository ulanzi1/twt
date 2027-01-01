# DLT Template Registration Requests — every SMS template (first opened for Story 6.19)

**Status:** ⛔ **NOT STARTED** (recorded 2026-09-28, [Decision 2026-09-28-265](../../.decision-log.md#decision-2026-09-28-265) §4). BigDev in session:
*"Record as not started."* ⛔ Only BigDev can submit these on the TRAI DLT portal.

**What it gates:** the **real** sends of Stories 6.19b, 6.19c and 6.19d — ⛔ never a build. A missing template id fails **closed and loud**
(the send is recorded `error`, an alarm fires), ⛔ never falling back to a fixture that reports `accepted` (shared spec T13).
Go-live is additionally gated on counsel's M and S (`inventory-roster.md` rows 18, 19).
⭐ **Templates 7–12** (Story 6.24b — the three texts of a refusal on suspicion of a post-death nominee change) gate the **real** sends of
Story 6.24b's suspicion notices, and are gated on **`inventory-roster.md` rows 22 and 23** (counsel's basis for the three texts, the
privacy-policy purpose, the Panel's answer to `2026-10-08-295` §8 Confirm 2 and — `2026-10-09-297` §1 — the sweep's alarm reaching a
named owner; and the Hindi human review) — ⛔ **not** on rows 18 / 19,
whose closure must ⛔ never be read as clearing 7–12. ⛔ **Do not provision the ids of 7–12 until Row 22 closes.**

⭐ **Templates 15–16** (the login and step-up OTP — Story 5.9's, typed by Story 6.34) gate EVERY login: an OTP template the operator
refuses means ⛔ nobody can log in. They are tracked by **`inventory-roster.md` Row 30** (`sms-dlt-templates-typed-and-registered`),
which also waits for row `6-37-msg91-sms-gateway-adapter` (`2026-10-10-314`).
⭐ **Templates 13–14** (Story 6.27c — the once-ever text to each of the five neighbours chosen for a reported death, `2026-10-10-303` Q1 A
as amended by `2026-10-10-304` Q6 A) gate the **real** sends of Story 6.27c, and are gated on **`inventory-roster.md` Row 27** (ALL EIGHT
conditions, incl. counsel's basis and Row 31) **and Row 28** (the Hindi human review). ⛔ **Do not provision the ids of 13–14 until Row 27
closes — and ⛔ the Hindi 13 until Row 28 does too** (a reviewed change re-registers it) — unset, the 6.27c sweep HOLDS every Pariwar
whose language's id is unset (`config:dlt_template_id_missing:<locale>`) and ⛔ no neighbour's slot is used up.

📌 *Dated note, 2026-10-23 (Story 6.35 Task 0.4; [`-387`](../../.decision-log.md#decision-2026-10-23-387)):* once row 6-35 is `done` on `main` the hold above becomes per
RECIPIENT (`-387` LS10 (b)): an unset id (or a failed pre-flight) for ONE locale makes only the neighbours whose language it is WAIT —
⛔ texted in the other language, ⛔ the Pariwar held; both locales unusable still holds the Pariwar. Kept as written.

⭐ *Dated note, 2026-11-06 (Story 13.1b, [`-450`](../../.decision-log.md#decision-2026-11-06-450)):* **templates 25–26** (one text to a newly approved field worker, carrying their code) gate the
**real** sends of Story 13.1b, and are gated on **`inventory-roster.md` Row 49** (`field-worker-code-sms-live`), ALL of it. ⛔ **Do not provision the ids of 25–26 until Row 49 says so.**
Unset, every due row ends `config:dlt_template_id_missing`, the admin list reads "not delivered" and an officer reads the code to the worker on request. ⛔ It never sends later (`-450` Q-4).
BigDev, 2026-11-06, verbatim: *"Trust will be registered. It's not yet registered."* Read as the answer to whether a Principal Entity registration exists (the reply could instead mean the Trust's own legal registration), no Principal Entity registration exists and no template on this sheet can be submitted yet (Row 30's dated line).

⭐ *Dated note, 2026-12-26 (Story 13.9, [`-661`](../../.decision-log.md#decision-2026-12-26-661)):* **templates 27–28** (one text to a person when a field worker starts a registration for them, naming the worker) gate the
**real** sends of Story 13.9, and are gated on **`inventory-roster.md` Row 78** (`field-worker-registration-drafts-live`), ALL of it. ⛔ **Do not provision the ids of 27–28 until Row 78 says so.**
Unset, a due row ends `error` and alarms; it never sends later. The API refuses to start a registration until `REGISTRATION_DRAFT_SMS_READY` is on — set it together with the ids. ⛔ Built yet.

⭐ *Dated note, 2026-12-29 (Story 6.42, [`-699`](../../.decision-log.md#decision-2026-12-28-699), [`-711`](../../.decision-log.md#decision-2026-12-29-711)):* **templates 29–30** (one text to a family when there is an answer on its request) gate the
**real** sends of Story 6.42, and are gated on **`inventory-roster.md` Row 82** (`claim-answer-text-live`), ALL of it. ⛔ **Do not provision the ids of 29–30 until Row 82 says so.**
Unset, the daily sweep HOLDS: nothing is sent, no new row is written (but the one skip row of a refusal on suspicion), and every answer still due is sent once both ids are set.

⭐ *Dated note, 2026-12-30 (Story 6.41, [`-726`](../../.decision-log.md#decision-2026-12-30-726)):* **templates 31–32** (the code a caller reads back to the helpline) gate only the helpline's code. Tracked by a dated line on **`inventory-roster.md` Row 60**.
Each language stands alone. Unset, the operator is told that codes cannot be sent and reads the short line; ⛔ no login and ⛔ no start of the API depends on them.

**Why it is started early:** DLT content-template registration has an external lead time, per template, per locale. Hindi is Unicode — a
shorter per-segment length.

## Where and how we register (Story 6.34, `2026-10-10-313` TV1 / TV8)

- **The portal:** the PE registers on **STPL's SmartPing** DLT portal (`smartping.live` — Satzilio Telecom Pvt Ltd, ex-V-Con / Videocon;
  BigDev, 2026-10-10). **The gateway** that sends: **MSG91**, *"for now"* (`2026-10-10-314`).
- **The text keeps its untyped variable marker**, exactly as each template's *Registered text* below shows it. On SmartPing a variable's
  TYPE is ⛔ written into the text: after entering the text, click *Add variable* and, for each variable IN ORDER, pick its type from the
  portal's options and enter a sample value (STPL's own manual). The column *"Variable types"* in *The templates owed* below is what to pick, in order.
- ⛔ **Never type a typed tag into the text** — e.g. the numeric tag with braces around it (the Jio / Vi in-text form). On SmartPing it
  would be registered as literal text, and ⛔ a single send would ever match it. (This sheet spells every type WITHOUT braces, by house
  rule — copy the text cells, never this prose.)
- ⚠ The exact LABELS in SmartPing's tagging section are only in the manual's images (and STPL's manual predates the 18 Nov 2025 list) —
  record a screenshot and match this sheet's type words to them before the first submission (`inventory-roster.md` Row 30 (a)).
- **The MSG91 template** is the same text with `##<name>##` in place of each variable, in order (the *"MSG91 template"* column in *The templates owed* below); MSG91's template must
  equal the DLT-approved content, and row 6-37's adapter sends `{ <name>: value }` from these names.
- **Setting up each template in MSG91** (Story 6.37, `2026-10-17-345`; ADR-0041; roster Row 32 (d)) — only AFTER the operator approved
  it on SmartPing: (1) create the template in MSG91 from its *"MSG91 template"* cell, copied exactly; (2) enter its DLT template id (the
  19-digit TE id SmartPing issued) and the sender id mapped to the PE; (3) choose the SMS type — **Unicode for every Hindi template
  AND for template 14**, Normal for the other English ones. ⚠ Template 14's fixed English is GSM-7 since Story 6.37e's rework (its em dash
  became a comma — `2026-10-22-379` Q2 A), but its NAME values may be Devanagari (a KYC name; row 3-3c is independent) and ⛔ written
  MSG91 rule or device proof shows a Unicode value delivered intact on a Normal template — so 14 stays Unicode (Story 6.37e code review
  R1; the pre-flight passes a GSM-7 text on a UNICODE template with the logged note `sms_type_unicode_for_gsm7`). Templates 8, 10 and 12
  carry the same name variables and stay Normal as before — an OPEN question (roster Row 32 (d); `deferred-work.md`). ⚠ *Dated note,
  2026-10-28 (Story 5.8b, [`-415`](../../.decision-log.md#decision-2026-10-28-415) FS15 (a)):* **template 24 (en) is Unicode too**, like 14 — its family-name values may be
  Devanagari — so 23 AND 24 are both Unicode. *Dated note, 2026-11-06 (Story 13.1b):* template 25 (hi) is Unicode and template 26 (en) is Normal: its only variable is digits. *Dated note, 2026-12-26 (Story 13.9):* templates 27 AND 28 are both Unicode, like 23–24: the worker's name may be Devanagari (*dated note, 2026-12-29, Story 6.42:* templates 29 AND 30 are both Unicode too, like 14 and 23–24: the member's name may be Devanagari) (*dated note, 2026-12-30, Story 6.41:* template 31 (hi) is Unicode and template 32 (en) is Normal: the only variable is digits); (4) mark the version
  **default**; (5) leave MSG91's URL shortener OFF and put the app-link domain on its *"Skip URL"* list (the adapter also sends
  `short_url` "0"); (6) put MSG91's OWN template id (24 characters, ⛔ the DLT TE id) into the template's config key — ⚠ for the
  two OTP templates (15, 16) only, until row 6-37b (delivery reports) is `done`: ⛔ a claim-text id (1–14) is set before then, even
  with its MSG91 template created (roster Row 32 (i)). The platform reads
  every template back from MSG91 before using it (the pre-flight) — a template whose text, type or DLT id differs is held or alarmed.
  ⚠ Before (7): choose the pre-flight key per roster Row 32 note (6.1) — a SEPARATE template-read key (a different value, its
  secret name in `SMS_GATEWAY_PREFLIGHT_KEY_SECRET_NAME`) until MSG91 confirms in writing that an SMS-only key may read templates (S3).
  (7) Once the two OTP templates (15, 16) are set, prove the pre-flight from the DEPLOYED jobs process (roster Row 32 (e)): inside the
  jobs container run `node --import tsx apps/jobs/src/sms-otp-preflight-cli.ts` (Story 14.9: the image runs from its source). ⚠ Only that run is the evidence — a run from a checkout
  (`pnpm --filter @twt/jobs sms:preflight`) leaves from another IP (IP security is on) and, off production, reads a local key, so it
  proves neither the jobs key nor its egress (roster Row 32 note (6.3)). It only READS the two templates from MSG91 — ⛔ a text is sent —
  prints ONE JSON line for both (⛔ the key, ⛔ a template id, ⛔ a text; it carries each version's sender id) and exits 0 only when both
  pass; keep that line as Row 32 (e)'s jobs evidence. The api proves the same two templates at boot. ⛔ Set a claim-text id (1–14) to get a jobs proof — Row 32 (i).

## The variable types (TRAI Direction of 18 Nov 2025, Annexure-I)

| Type | Holds | Ceiling | Source of the ceiling |
|---|---|---|---|
| numeric | digits only (a leading zero — e.g. an OTP `048213` — is ⛔ addressed by any primary source; Row 30 (d) asks) | 40 | Vi's manual |
| alphanumeric | letters and digits; special characters *"allowed in scrubbing"* (TRAI; Jio permits; Vi's example value has spaces; only MSG91's paraphrase says *"no special characters"*); ⛔ source addresses Devanagari | 40 | TRAI (regulation (k) says 30 — a conflict, Row 30 (d)) |
| url | a URL validated against a whitelisted CTA | 120 | Vi's manual |
| urlott | an OTT / app URL validated against a whitelisted CTA | 120 | Vi's manual |
| cbn | a callback number validated against a whitelisted CTA — digits only, ⛔ `+`, ⛔ spaces | 3–14 | Vi's manual (Jio: *"Not Applicable"*) |
| email | an email address (regex) | 40 | Vi's manual |

⛔ There is no date type: a date is alphanumeric (numeric refuses the hyphen). Every ceiling lives as ONE constant in
`packages/channels/src/dlt-variables.ts` — a portal answer moves one number.

## Shape rules (TCCCPR 2nd Amendment, 12 Feb 2025; the Feb 2023 and Nov 2025 Directions)

- **At most three variables**; a third only *"in case of exigency"* — with a justification line. Since Story 6.37e's rework **every one
  of templates 7–14 carries three, because the name needs two boxes** (`2026-10-22-379` Q1 A — one 30-letter box would cost a long-named
  member's family the text). **Templates 7–10**: *"the helpline number is the only action the text asks for — `2026-09-28-262` FQ7 B,
  `2026-10-07-291` Q2 B"*. **Templates 11–12**: *"the last date to appeal is the substance of the notice — `2026-10-07-293` item 1 B"*.
  **Templates 13–14**: *"the link IS the request — without it the neighbour cannot reach the questions — `2026-10-10-303` Q1 A"*. The
  helpline number left 11–14 to make room for the second box (`-379` Q2 A). **Templates 23–24** (Story 5.8b, dated 2026-10-28):
  *"`-180` Q1: the family's full name on the cycle-open SMS; the name needs two boxes (`-379` Q1 A's shape, extended to this text by
  `2026-10-28-414` Q2 A)"* — the pool name is the first variable, the two name boxes the second and third.
  **Templates 29–30** (Story 6.42, dated 2026-12-29): *"the text says that there is an answer and ⛔ what it is, so calling the helpline is the only thing a family that asked by phone can do —
  `2026-12-28-699` Q1 A; the name needs two boxes (`-379` Q1 A's shape)"*.
- **⛔ Two variables side by side** — separated only by a space, a comma or other punctuation — unless both are alphanumeric. Templates
  7–14 put the two name boxes side by side with NOTHING between them — both alphanumeric, so allowed (`checkDltTemplateShape` agrees); whether
  the operator's scrubber and MSG91 accept it (and a value that begins or ends with a space) is roster Row 30 (d) — ⛔ insert a separator:
  it would change the Panel's words.
- **≥ 30 % of the template fixed**, counted against every variable at its ceiling — formally a condition of the more-than-three-variables
  clause, applied here to EVERY template (the conservative reading). Every template 1–16 passes (lowest: 13–14 — 14 (en) at 34.7 %, 13 (hi) at 40.0 %; then 7–12 at 44–60 %; 1–6 and 15–16 at 87–91 % —
  re-derived 2026-10-22 with the checker's own arithmetic for Story 6.37e's two 30-letter boxes). Templates 23–24: 24 (en) at 48.3 %,
  23 (hi) at 48.9 % (the real `checkDltTemplateShape` on Story 5.8b's words, 2026-10-27; re-run on the registry at Story 5.8b Task 7). Templates 25–26 (Story 13.1b, dated 2026-11-06): 94–95 %, one variable of six digits.
  Templates 27–28 (Story 13.9, dated 2026-12-26): 27 (hi) 71.7 %, 28 (en) 70.6 %; two name boxes side by side, both alphanumeric (the real `checkDltTemplateShape`, no problem found).
  Templates 29–30 (Story 6.42, dated 2026-12-29): 29 (hi) 56.9 %, 30 (en) 55.9 % (the real `checkDltTemplateShape`, no problem found). 30 ends `… helpline <variable>.`, as 8 and 10 do (Row 30 (d)'s question below).
  Templates 31–32 (Story 6.41, dated 2026-12-30): 31 (hi) 95.3 %, 32 (en) 95.8 %, one variable of six digits (the real `checkDltTemplateShape`, no problem found).
  ⭐ Templates 1–12, their words changed (Story 6.44, dated 2026-12-31; this replaces their figures above): 1–6 at 86.0–88.5 %, 7–12 at 49.7–62.6 % (the real `checkDltTemplateShape`, no problem found).
- **⛔ Another type for `{member}` / `{date}`** — the claim texts' words are ratified; a type that needs a different text (a date type, a
  shorter name) is a text change and goes back through the §0 gate.
  ⚠ *Dated note, 2026-10-22 (row 6-37e, [`2026-10-22-377`](../../.decision-log.md#decision-2026-10-22-377)):* the shorter name form for an over-long name (`-359` / `-362` B —
  "Ramesh S." only when the full name does not fit) WENT through the §0 gate (the Panel ruled it) and needs ⛔ type or text change —
  it is a VALUE of the same alphanumeric `{member}` variable. Its full stop is asked at Row 30 (d) with the date's hyphen.
  ⚠ *Dated note, 2026-10-22 ([`2026-10-22-380`](../../.decision-log.md#decision-2026-10-22-380)) — ⛔ a word above edited:* the `-377` note above is SUPERSEDED by [`2026-10-22-379`](../../.decision-log.md#decision-2026-10-22-379) Q1 A — ⛔ "Ramesh S."; the name travels in two 30-letter alphanumeric variables side by side, whole whenever it fits 60, shortened above 60 by the Panel's rule (titles dropped, then initials from the front, ⛔ never the last word); only a name that still does not fit is refused / `no_target:name_too_long`. The rows and rules change with the code.
- ⚠ *"A variable cannot be the last word"* (MSG91's FAQ — secondary, undated): templates 8 and 10 end `… helpline <variable>.` (a
  final full stop) — asked at Row 30 (d). Since Story 6.37e's rework 12 and 14 end in words (`-379` Q2 A). ⭐ Since Story 6.44 template 6 ends the same way as 8 and 10 (`… on <variable>.`): the same question.
- Each registry's unit test runs `checkDltTemplateShape` over every entry; the CI gate `dlt-typed-variables` keeps every variable typed.

## ⛔ Not registrable — the five alert categories (Story 6.34 TV6)

`deadline_reminder`, `contribution_confirmed`, `contribution_mismatch`, `claim_status_change`, `helpdesk_reply`
(`packages/channels/src/sms-dlt-registry.ts`): each was ONE whole-body variable — 0 % fixed and unbounded, ⛔ registrable. They are kept
listed and DARK. ⚠ **Provisioning their ids (`sms.dlt.template_id.<category>`) does NOTHING** — the per-member SMS fallback stays off until
a later story writes fixed wording (en + hi) for each, with its own §0.

⭐ *Dated note, 2026-10-23 (Story 5.11, [`2026-10-23-389`](../../.decision-log.md#decision-2026-10-23-389); reach [`2026-10-23-390`](../../.decision-log.md#decision-2026-10-23-390) Q1 B) — ⛔ a word above edited:*
that later story is 5.11, and its fixed wording is keyed by MESSAGE, ⛔ by category — three notices about a member's own contribution,
templates **17–22** below (`apps/jobs/src/scheduler/contribution-sms-templates.ts`). The five category entries above stay DARK and unused
by the alert SMS rung; provisioning `sms.dlt.template_id.<category>` still does NOTHING. A pool opening and the last day are ⛔ texted
(the Trust's announcement channels).

## The templates owed (1–6: Story 6.19; 7–12: Story 6.24b; 13–14: Story 6.27c; 15–16: the OTP, Story 5.9 — typed by Story 6.34)

| # | Message | Locale | Owning story | Config key (D7) | Variable types — select in SmartPing's tagging section, in order | MSG91 template (`##name##` per variable — TV13) |
|---|---|---|---|---|---|---|
| 1 | Correction-return reminder | hi | 6.19b | `sms.dlt.template_id.claim_correction.reminder.hi` | 1 alphanumeric (claim reference, ≤ 8) · 2 cbn (helpline number, ≤ 14) | सहायता का अनुरोध ##reference##: आपके परिवार के बैंक विवरण ठीक किए जाने हैं। कृपया हेल्पलाइन ##helpline## पर कॉल करें, या ज़िला प्रशासक आपसे संपर्क करेंगे। आपका अनुरोध अब भी खुला है। |
| 2 | Correction-return reminder | en | 6.19b | `sms.dlt.template_id.claim_correction.reminder.en` | 1 alphanumeric (claim reference, ≤ 8) · 2 cbn (helpline number, ≤ 14) | Request for support ##reference##: your family's bank details need correcting. Please call the helpline on ##helpline##, or the District Admin will contact you. Your request is still open. |
| 3 | Closure notice | hi | 6.19b builds (D32, `2026-09-29-266` §5); 6.19c sends | `sms.dlt.template_id.claim_correction.closure_notice.hi` | 1 alphanumeric (claim reference, ≤ 8) · 2 cbn (helpline number, ≤ 14) | सहायता का अनुरोध ##reference## बंद कर दिया गया है, क्योंकि ठीक किए गए बैंक विवरण हमें नहीं मिले। इसके विरुद्ध अपील नहीं की जा सकती। नया अनुरोध दर्ज करने के लिए हेल्पलाइन ##helpline## पर कॉल करें। |
| 4 | Closure notice | en | 6.19b builds (D32); 6.19c sends | `sms.dlt.template_id.claim_correction.closure_notice.en` | 1 alphanumeric (claim reference, ≤ 8) · 2 cbn (helpline number, ≤ 14) | Request for support ##reference## was closed because the corrected bank details did not reach us. This cannot be appealed. Call the helpline on ##helpline## to file a new request. |
| 5 | Replacement-certificate reminder | hi | 6.19d | `sms.dlt.template_id.claim_correction.certificate_reminder.hi` | 1 alphanumeric (claim reference, ≤ 8) · 2 cbn (helpline number, ≤ 14) | सहायता का अनुरोध ##reference##: हमें अब भी ऐसा मृत्यु प्रमाणपत्र चाहिए जिसमें मृत्यु की तिथि स्पष्ट हो। कृपया ऐप से भेजें या हेल्पलाइन ##helpline## पर कॉल करें। |
| 6 | Replacement-certificate reminder | en | 6.19d | `sms.dlt.template_id.claim_correction.certificate_reminder.en` | 1 alphanumeric (claim reference, ≤ 8) · 2 cbn (helpline number, ≤ 14) | Request for support ##reference##: we still need a death certificate that clearly shows the date of death. Please send it in the app, or call the helpline on ##helpline##. |
| 7 | Suspicion refusal notice (`-262` FQ7 B) | hi | 6.24b | `sms.dlt.template_id.suspicion_notice.refusal_notice.hi` | 1 alphanumeric (deceased member name — first part, ≤ 30) · 2 alphanumeric (deceased member name — second part, ≤ 30) · 3 cbn (helpline number, ≤ 14) | ##member1####member2## के लिए किया गया सहायता का एक अनुरोध आगे नहीं बढ़ सका। कृपया हेल्पलाइन ##helpline## पर कॉल करें। |
| 8 | Suspicion refusal notice (`-262` FQ7 B) | en | 6.24b | `sms.dlt.template_id.suspicion_notice.refusal_notice.en` | 1 alphanumeric (deceased member name — first part, ≤ 30) · 2 alphanumeric (deceased member name — second part, ≤ 30) · 3 cbn (helpline number, ≤ 14) | A request for support for ##member1####member2## could not go ahead. Please call the helpline ##helpline##. |
| 9 | Closure after an allowed appeal (`-291` Q2 B); and a claim closed by a fraud finding, to the person who filed (`-477` Q8 (a) A, `-635` — 6.22f) | hi | 6.24b | `sms.dlt.template_id.suspicion_notice.closed_notice.hi` | 1 alphanumeric (deceased member name — first part, ≤ 30) · 2 alphanumeric (deceased member name — second part, ≤ 30) · 3 cbn (helpline number, ≤ 14) | ##member1####member2## के लिए सहायता का आपका अनुरोध बंद कर दिया गया है। कृपया हेल्पलाइन ##helpline## पर कॉल करें। |
| 10 | Closure after an allowed appeal (`-291` Q2 B); and a claim closed by a fraud finding, to the person who filed (`-477` Q8 (a) A, `-635` — 6.22f) | en | 6.24b | `sms.dlt.template_id.suspicion_notice.closed_notice.en` | 1 alphanumeric (deceased member name — first part, ≤ 30) · 2 alphanumeric (deceased member name — second part, ≤ 30) · 3 cbn (helpline number, ≤ 14) | Your request for support for ##member1####member2## has been closed. Please call the helpline ##helpline##. |
| 11 | The refused person's appeal date (`-293` item 1 B, `-379` Q2 A) | hi | 6.24b | `sms.dlt.template_id.suspicion_notice.appeal_notice.hi` | 1 alphanumeric (deceased member name — first part, ≤ 30) · 2 alphanumeric (deceased member name — second part, ≤ 30) · 3 alphanumeric (last date to appeal, `DD-MM-YYYY`, ≤ 10) | ##member1####member2## के लिए किया गया सहायता का अनुरोध आगे नहीं बढ़ सका। इसके विरुद्ध ##date## तक अपील की जा सकती है। कृपया हेल्पलाइन पर कॉल करें। |
| 12 | The refused person's appeal date (`-293` item 1 B, `-379` Q2 A) | en | 6.24b | `sms.dlt.template_id.suspicion_notice.appeal_notice.en` | 1 alphanumeric (deceased member name — first part, ≤ 30) · 2 alphanumeric (deceased member name — second part, ≤ 30) · 3 alphanumeric (last date to appeal, `DD-MM-YYYY`, ≤ 10) | The request for support for ##member1####member2## could not go ahead. It can be appealed until ##date##. Please call the helpline. |
| 13 | Request to each of the five neighbours (`-303` Q1 A, `-304` Q6 A, `-379` Q2 A) | hi | 6.27c | `sms.dlt.template_id.peer_mesh.request.hi` | 1 alphanumeric (deceased member name — first part, ≤ 30) · 2 alphanumeric (deceased member name — second part, ≤ 30) · 3 url (app link to the questions, ≤ 120) | हमें बताया गया है कि ##member1####member2## का निधन हो गया है। यदि आप उन्हें जानते थे, तो कृपया कुछ प्रश्नों के उत्तर दें: ##link##, या हमें कॉल करें। |
| 14 | Request to each of the five neighbours (`-303` Q1 A, `-304` Q6 A, `-379` Q2 A) | en | 6.27c | `sms.dlt.template_id.peer_mesh.request.en` | 1 alphanumeric (deceased member name — first part, ≤ 30) · 2 alphanumeric (deceased member name — second part, ≤ 30) · 3 url (app link to the questions, ≤ 120) | We have been told that ##member1####member2## has died. If you knew them, please answer a few questions: ##link##, or call us. |
| 15 | OTP — login (5 min) | en | 5.9; typed by 6.34 | `sms.dlt.template_id.otp_login` | 1 numeric (OTP code, ≤ 6) | ##otp## is your TWT login code. Valid 5 min. Do not share. |
| 16 | OTP — step-up (3 min) | en | 5.9; typed by 6.34 | `sms.dlt.template_id.otp_step_up` | 1 numeric (OTP code, ≤ 6) | ##otp## is your TWT verification code. Valid 3 min. Do not share. |
| 17 | Contribution not recorded yet — day 10 (`-389` FS1 (d)) | hi | 5.11 | `sms.dlt.template_id.contribution.deadline_not_recorded.hi` | 1 alphanumeric (pool name or letter code, ≤ 30) · 2 alphanumeric (cycle close date, `DD-MM-YYYY`, ≤ 10) | TWT: पूल ##pool## में आपका योगदान अभी दर्ज नहीं हुआ है। यह चक्र ##date## को बंद होगा। कृपया योगदान करें। |
| 18 | Contribution not recorded yet — day 10 (`-389` FS1 (d)) | en | 5.11 | `sms.dlt.template_id.contribution.deadline_not_recorded.en` | 1 alphanumeric (pool name or letter code, ≤ 30) · 2 alphanumeric (cycle close date, `DD-MM-YYYY`, ≤ 10) | TWT: your contribution to pool ##pool## is not recorded yet. This cycle closes on ##date##. Please contribute. |
| 19 | Payment not matched — every mismatch reason (`-389` FS1 (d)) | hi | 5.11 | `sms.dlt.template_id.contribution.payment_not_matched.hi` | — (no variable) | TWT: आपके भुगतान का मिलान अभी नहीं हो पाया है। इसे ठीक करने में हम आपकी मदद करेंगे। कृपया ऐप देखें। |
| 20 | Payment not matched — every mismatch reason (`-389` FS1 (d)) | en | 5.11 | `sms.dlt.template_id.contribution.payment_not_matched.en` | — (no variable) | TWT: we could not match your payment yet. We will help you sort it out. Please see the app. |
| 21 | Payment still not confirmed — pending match, escalated (`-389` FS1 (d)) | hi | 5.11 | `sms.dlt.template_id.contribution.payment_not_confirmed.hi` | 1 alphanumeric (pool name or letter code, ≤ 30) | TWT: पूल ##pool## के लिए आपके भुगतान की पुष्टि अब तक नहीं हो पाई है। कृपया ऐप में जाँचें या फिर से प्रयास करें। |
| 22 | Payment still not confirmed — pending match, escalated (`-389` FS1 (d)) | en | 5.11 | `sms.dlt.template_id.contribution.payment_not_confirmed.en` | 1 alphanumeric (pool name or letter code, ≤ 30) | TWT: we still have not been able to confirm your payment for pool ##pool##. Please check or retry in the app. |
| 23 | Degraded-mode cycle-open bridge — a cycle opens on a declared Pariwar (`-414` Q1 A, `-415` FS1 (a)) | hi | 5.8b | `sms.dlt.template_id.contribution.cycle_open_bridge.hi` | 1 alphanumeric (pool name or letter code, ≤ 30) · 2 alphanumeric (family name — first part, ≤ 30) · 3 alphanumeric (family name — second part, ≤ 30) | TWT: आपका पूल ##pool## खुल गया है, ##member1####member2## के परिवार के सहयोग हेतु। सुविधानुसार ऐप खोलकर योगदान करें। |
| 24 | Degraded-mode cycle-open bridge — a cycle opens on a declared Pariwar (`-414` Q1 A, `-415` FS1 (a)) | en | 5.8b | `sms.dlt.template_id.contribution.cycle_open_bridge.en` | 1 alphanumeric (pool name or letter code, ≤ 30) · 2 alphanumeric (family name — first part, ≤ 30) · 3 alphanumeric (family name — second part, ≤ 30) | TWT: your pool ##pool## is open, in support of ##member1####member2##'s family. Please open the app to contribute. |
| 25 | A newly approved field worker's code (`-442`, `-450`) | hi | 13.1b | `sms.dlt.template_id.field_worker.code.hi` | 1 numeric (attribution code, ≤ 6) | TWT: फील्ड वर्कर के रूप में आपको स्वीकृति मिल गई है। आपका कोड ##code## है। जिन शिक्षकों को आप जोड़ें, उन्हें यह कोड दें। |
| 26 | A newly approved field worker's code (`-442`, `-450`) | en | 13.1b | `sms.dlt.template_id.field_worker.code.en` | 1 numeric (attribution code, ≤ 6) | TWT: you are approved as a field worker. Your code is ##code##. Give this code to the teachers you introduce. |
| 27 | A field worker started a registration for you (`-522` D2 A, `-661`) | hi | 13.9 | `sms.dlt.template_id.field_worker.registration_started.hi` | 1 alphanumeric (worker name — first part, ≤ 30) · 2 alphanumeric (worker name — second part, ≤ 30) | TWT: फील्ड वर्कर ##worker1####worker2## ने आपका रजिस्ट्रेशन शुरू किया है। इसे पूरा करने या मना करने के लिए इसी नंबर से TWT ऐप खोलें। 30 दिन में पूरा न होने पर हटा दिया जाएगा। |
| 28 | A field worker started a registration for you (`-522` D2 A, `-661`) | en | 13.9 | `sms.dlt.template_id.field_worker.registration_started.en` | 1 alphanumeric (worker name — first part, ≤ 30) · 2 alphanumeric (worker name — second part, ≤ 30) | TWT: field worker ##worker1####worker2## started a registration for you. Open the TWT app with this number to finish or refuse it. Deleted in 30 days if not finished. |
| 29 | There is an answer on a request for support: approved, refused, or its review answered (`-699` Q1 A, Q2 A) | hi | 6.42 | `sms.dlt.template_id.claim_answer_notice.hi` | 1 alphanumeric (deceased member name — first part, ≤ 30) · 2 alphanumeric (deceased member name — second part, ≤ 30) · 3 cbn (helpline number, ≤ 14) | ##member1####member2## के लिए किए गए सहायता के अनुरोध पर हमारा उत्तर आ गया है। कृपया ऐप खोलें या हेल्पलाइन ##helpline## पर कॉल करें। |
| 30 | There is an answer on a request for support: approved, refused, or its review answered (`-699` Q1 A, Q2 A) | en | 6.42 | `sms.dlt.template_id.claim_answer_notice.en` | 1 alphanumeric (deceased member name — first part, ≤ 30) · 2 alphanumeric (deceased member name — second part, ≤ 30) · 3 cbn (helpline number, ≤ 14) | There is an answer on the request for support for ##member1####member2##. Please open the app or call the helpline ##helpline##. |
| 31 | The code for a call with the helpline (5 min) (`-698`, `-726`) | hi | 6.41 | `sms.dlt.template_id.otp_helpline.hi` | 1 numeric (OTP code, ≤ 6) | TWT: हेल्पलाइन से आपकी बातचीत का कोड ##otp## है। इसे केवल उसी कॉल पर बताएँ। कॉल आपने नहीं की, तो किसी को न बताएँ। 5 मिनट तक मान्य। |
| 32 | The code for a call with the helpline (5 min) (`-698`, `-726`) | en | 6.41 | `sms.dlt.template_id.otp_helpline.en` | 1 numeric (OTP code, ≤ 6) | TWT: ##otp## is the code for your call with our helpline. Tell it to the helpline on that call. If you did not call us, tell nobody. Valid 5 min. |

⚠ A template registered before the wording is final must be re-registered if a word changes: the send must match the registered text
exactly. ⭐ **Templates 1–4's wording is now written (Story 6.19b, 2026-09-30)** — below; ⭐ **5–6's too (Story 6.19d, 2026-10-03)** — below them;
⭐ **and 7–12's (Story 6.24b, 2026-10-08)** — below those; ⭐ **and 13–14's (Story 6.27c, 2026-10-16)** — below those.
⭐ *Dated note, 2026-10-23 (Story 5.11):* templates **17–22** (the three contribution notices, `-389` FS1 (d)) were added after 16 — their
wording is the section after 15–16's. The heading above is kept as written.
⭐ *Dated note, 2026-10-28 (Story 5.8b):* templates **23–24** (the degraded-mode cycle-open bridge, `-415` FS1 (a)) were added after 22 —
their wording is the section after 17–22's.

⭐ *Dated note, 2026-11-06 (Story 13.1b):* templates **25–26** (a newly approved field worker's code, `-450`) were added after 24, Hindi first, as every pair since 13–14.
⭐ *Dated note, 2026-12-26 (Story 13.9):* templates **27–28** (a field worker started a registration for you, `-661`) were added after 26, Hindi first.
⭐ *Dated note, 2026-12-29 (Story 6.42):* templates **29–30** (there is an answer on a request for support, `-699`) were added after 28, Hindi first.
⭐ *Dated note, 2026-12-30 (Story 6.41):* templates **31–32** (the helpline's code, `-726`) were added after 30, Hindi first.

## The wording of templates 1–4 (Story 6.19b — the text to register)

The two variables, in order: **(1) the claim's short reference** — the first 8 hex characters of the claim id, upper-cased, the same
string the District Admin's correction queue shows (D33(a)); **(2) the Pariwar's helpline number** (D33(b), per Pariwar — `-269` §5).
⛔ No name, ⛔ no bank detail, ⛔ no reason, ⛔ no deadline. The copy lives in `packages/i18n/locales/{en,hi}/claim.json`
(`correction_sms.reminder`, `correction_sms.closure_notice`); the registry is `apps/jobs/src/scheduler/claim-correction-sms-templates.ts`,
and `apps/jobs/tests/claim-correction-sms-templates.test.ts` proves the real `t()` renders EXACTLY the text below and that this sheet
carries it. ⚠ The **Hindi** is agent-authored and ⛔ not yet human-reviewed — its review is a go-live gate (`-267` §6,
`inventory-roster.md`); a reviewed change means re-registering.
⭐ *Dated 2027-01-01 (Story 6.44):* the sentence about the review is out of date. BigDev read the first Hindi on 2026-10-01 (row 20, closed) and
the words below on 2026-12-31 (`2026-12-31-769`).

| # | Registered text |
|---|---|
| 1 | सहायता का अनुरोध {#var#}: आपके परिवार के बैंक विवरण ठीक किए जाने हैं। कृपया हेल्पलाइन {#var#} पर कॉल करें, या ज़िला प्रशासक आपसे संपर्क करेंगे। आपका अनुरोध अब भी खुला है। |
| 2 | Request for support {#var#}: your family's bank details need correcting. Please call the helpline on {#var#}, or the District Admin will contact you. Your request is still open. |
| 3 | सहायता का अनुरोध {#var#} बंद कर दिया गया है, क्योंकि ठीक किए गए बैंक विवरण हमें नहीं मिले। इसके विरुद्ध अपील नहीं की जा सकती। नया अनुरोध दर्ज करने के लिए हेल्पलाइन {#var#} पर कॉल करें। |
| 4 | Request for support {#var#} was closed because the corrected bank details did not reach us. This cannot be appealed. Call the helpline on {#var#} to file a new request. |

## The wording of templates 5–6 (Story 6.19d — the text to register)

The same two variables in the same order — the claim's short reference, then the Pariwar's helpline number (`claimCorrectionHelplineConfigKey`,
per Pariwar). ⭐ **One wording for both causes** (a certificate the District Admin could not accept, or ⛔ none received once the claim is
being checked — `-259` detail 3): it states the requirement every certificate must meet (a clear date of death, `-236` BB) and ⛔ never why
one was refused. ⛔ No name, ⛔ no deadline. The copy is `certificate_sms.reminder` in `packages/i18n/locales/{en,hi}/claim.json`; the
registry entry is `certificate_reminder` (`2026-10-03-276` CR7). ⚠ The **Hindi** is agent-authored and ⛔ not yet human-reviewed — go-live
gate **row 21** (`inventory-roster.md`, `certificate-reminder-hindi-human-review`); a reviewed change means re-registering.
⭐ *Dated 2027-01-01 (Story 6.44):* BigDev read the Hindi below on 2026-12-31 (`2026-12-31-769`); whether that closes row 21 is BigDev's to say.

| # | Registered text |
|---|---|
| 5 | सहायता का अनुरोध {#var#}: हमें अब भी ऐसा मृत्यु प्रमाणपत्र चाहिए जिसमें मृत्यु की तिथि स्पष्ट हो। कृपया ऐप से भेजें या हेल्पलाइन {#var#} पर कॉल करें। |
| 6 | Request for support {#var#}: we still need a death certificate that clearly shows the date of death. Please send it in the app, or call the helpline on {#var#}. |

## The wording of templates 7–12 (Story 6.24b — the text to register)

⛔ **Do not provision the ids of 7–12 until Row 22 closes** (`inventory-roster.md`, `suspicion-notice-counsel-basis`): every deploy before
then is a dev / staging deploy, where these ids stay unset and every send fails closed. ⭐ **Set each id only after the operator confirms
that template's approval** — a provider-side template fault after the sweep's config check (`dlt_template_not_approved`, `auth`) is a FINAL
`error`, and for a once-ever notice that uses up its only slot (`2026-10-08-295` RB12, edge ii).

⭐ Since Story 6.44 they say "request for support" for "claim" (`2026-12-31-770` Q1 A), every other word as it was.
The en words are the Trustee Panel's, verbatim (`-262` FQ7 B, `-291` Q2 B, `-293` item 1 B — its *"Please call the helpline."* returned to
by `2026-10-22-379` Q2 A), with ONE addition in 7–10: the Pariwar's helpline number after *"Please call the helpline"* — 6.19's
per-Pariwar key (`claimCorrectionHelplineConfigKey`), the number the Panel told the family to call; 11–12 carry ⛔ number (`-379` Q2 A).
The variables, in order: **(1)–(2) the member's name** in the Pariwar's mode-resolved form (`-181`), across TWO alphanumeric boxes side by
side, ≤ 30 each — whole whenever it fits 60, shortened above 60 by the Panel's rule (titles dropped, then initials from the front, ⛔ never
the last word), and a name that still does not fit refused (`value_too_long` + alarm), ⛔ truncated (`-379` Q1 A;
`apps/jobs/src/scheduler/sms-member-name.ts`); then **(3)** for 7–10 **the helpline number**, for 11–12 **the last date to appeal**,
`DD-MM-YYYY`, Latin digits in BOTH locales (RB6).
⭐ **Two carve-outs from 1–6's rules, recorded in `2026-10-08-295`:** (a) **D33** — 7–12 **name the member**, because the Panel's ratified
texts do; 1–6 stay name-free (D33 is ⛔ not weakened). (b) **S4 / T6** — ⛔ no deadline threat in 7–12 EXCEPT 11–12's date slot (the Panel's
*"until [date]"*, RB16). ⛔ No other person is named; ⛔ nobody is accused. The copy is `suspicion_sms.*` in
`packages/i18n/locales/{en,hi}/claim.json`; the registry is `apps/jobs/src/scheduler/suspicion-notice-sms-templates.ts`, and
`apps/jobs/tests/suspicion-notice-sms-templates.test.ts` proves the real `t()` renders EXACTLY the text below and that this sheet carries
it. ⚠ The **Hindi** is agent-authored and ⛔ not yet human-reviewed — go-live gate **row 23** (`suspicion-notice-hindi-human-review`); a
reviewed change means re-registering.
⚠ *Dated note, 2026-10-22 (row 6-37e, [`2026-10-22-377`](../../.decision-log.md#decision-2026-10-22-377)):* **(1) the member's name** above is the mode-resolved form WHEN IT FITS the
40-code-point slot; a name that does not fit is sent in the shorter form — first name and the surname's initial ("Ramesh S.", the
Pariwar's existing shielded form) — per [`2026-10-18-359`](../../.decision-log.md#decision-2026-10-18-359) B. Only a name that still
does not fit is refused (`value_too_long` + alarm), ⛔ never truncated. ⛔ Text or type change.

⚠ *Dated note, 2026-10-22 ([`2026-10-22-380`](../../.decision-log.md#decision-2026-10-22-380)) — ⛔ a word above edited:* the `-377` note above is SUPERSEDED by [`2026-10-22-379`](../../.decision-log.md#decision-2026-10-22-379) Q1 A — ⛔ "Ramesh S."; the name travels in two 30-letter alphanumeric variables side by side, whole whenever it fits 60, shortened above 60 by the Panel's rule (titles dropped, then initials from the front, ⛔ never the last word); only a name that still does not fit is refused / `no_target:name_too_long`. The rows and rules change with the code.

| # | Registered text |
|---|---|
| 7 | {#var#}{#var#} के लिए किया गया सहायता का एक अनुरोध आगे नहीं बढ़ सका। कृपया हेल्पलाइन {#var#} पर कॉल करें। |
| 8 | A request for support for {#var#}{#var#} could not go ahead. Please call the helpline {#var#}. |
| 9 | {#var#}{#var#} के लिए सहायता का आपका अनुरोध बंद कर दिया गया है। कृपया हेल्पलाइन {#var#} पर कॉल करें। |
| 10 | Your request for support for {#var#}{#var#} has been closed. Please call the helpline {#var#}. |
| 11 | {#var#}{#var#} के लिए किया गया सहायता का अनुरोध आगे नहीं बढ़ सका। इसके विरुद्ध {#var#} तक अपील की जा सकती है। कृपया हेल्पलाइन पर कॉल करें। |
| 12 | The request for support for {#var#}{#var#} could not go ahead. It can be appealed until {#var#}. Please call the helpline. |

## The wording of templates 13–14 (Story 6.27c — the text to register)

⛔ **Do not provision the ids of 13–14 until Row 27 closes** (`inventory-roster.md`, `peer-mesh-request-counsel-basis` — ALL EIGHT
conditions) **— and ⛔ the Hindi 13 until Row 28 closes too** (`peer-mesh-request-hindi-human-review`). ⭐ **Set each id only after the operator confirms that template's approval** — a provider-side template fault after the
child's config check is a FINAL `error`, and for a once-ever request that uses up that neighbour's only slot (`2026-10-10-311` PM16).

The en words are the Trustee Panel's (`-303` Q1 A, *"two"* amended to *"a few"* by `-304` Q6 A, the ending narrowed to *"…[link], or call
us."* by `2026-10-22-379` Q2 A — ⛔ helpline number, the dash a comma), with *"a few questions"* for the earlier *"a few short
questions"* (BigDev's words, ratified by `2026-10-22-381` PQ1 A — the TEXT only; the WhatsApp reminder keeps "short"). The routing note's *"TWT:"*
prefix is dropped — the DLT header names the sender (`-311` PM3's author reading). The variables, in order: **(1)–(2) the member's name**
in the Pariwar's mode-resolved form (`-181`), across TWO alphanumeric boxes side by side, ≤ 30 each — whole whenever it fits 60, shortened
above 60 by the Panel's rule; a name that still does not fit is ⛔ texted (`no_target:name_too_long`), ⛔ never truncated (`-379` Q1 A);
**(3) the app link** `https://<domain>/peer-request?c=<code>` (Story 6.30 — the URL-whitelisting section below). ⭐ The **D33** carve-out applies as for 7–12 (the ruled text names the member); ⛔ no deadline word, ⛔ no claim, money, family,
nominee, claimant or reporter. The copy is `peer_mesh_sms.request` in `packages/i18n/locales/{en,hi}/claim.json`; the registry is
`apps/jobs/src/scheduler/peer-mesh-sms-templates.ts`, and `apps/jobs/tests/peer-mesh-sms-templates.test.ts` proves the real `t()` renders
EXACTLY the text below and that this sheet carries it. The LANGUAGE is the Pariwar's default until row 6-35 lets members choose
(`-310` CF1 A). ⚠ The **Hindi** is the `-303` routing block's Hindi draft with "दो" (two) replaced by "कुछ" (a few) — word for word otherwise, ⛔ an
independent translation (corrected 2026-10-17, 6.27c review round 2; PM3's "never copied" clause superseded by `2026-10-17-344`) — and ⛔
not yet human-reviewed —
go-live gate **Row 28** (`peer-mesh-request-hindi-human-review`); a reviewed change means re-registering.
⚠ *Dated note, 2026-10-22 (row 6-37e, [`2026-10-22-377`](../../.decision-log.md#decision-2026-10-22-377)):* *"a name longer than 40 characters is ⛔ texted"* above is SUPERSEDED in part by
[`2026-10-18-362`](../../.decision-log.md#decision-2026-10-18-362) B — such a name is sent in the shorter form ("Ramesh S."), and
`no_target:name_too_long` remains only for a name that still does not fit; ⛔ never truncated. ⛔ Text or type change.

📌 *Dated note, 2026-10-23 (Story 6.35 Task 0.4; [`-387`](../../.decision-log.md#decision-2026-10-23-387)):* row 6-35 lets members choose — the language becomes the
RECIPIENT's choice, else the Pariwar's default, once it is `done` on `main`. Kept as written.

⚠ *Dated note, 2026-10-22 ([`2026-10-22-380`](../../.decision-log.md#decision-2026-10-22-380)) — ⛔ a word above edited:* the `-377` note above is SUPERSEDED by [`2026-10-22-379`](../../.decision-log.md#decision-2026-10-22-379) Q1 A — ⛔ "Ramesh S."; the name travels in two 30-letter alphanumeric variables side by side, whole whenever it fits 60, shortened above 60 by the Panel's rule (titles dropped, then initials from the front, ⛔ never the last word); only a name that still does not fit is refused / `no_target:name_too_long`. The rows and rules change with the code.

| # | Registered text |
|---|---|
| 13 | हमें बताया गया है कि {#var#}{#var#} का निधन हो गया है। यदि आप उन्हें जानते थे, तो कृपया कुछ प्रश्नों के उत्तर दें: {#var#}, या हमें कॉल करें। |
| 14 | We have been told that {#var#}{#var#} has died. If you knew them, please answer a few questions: {#var#}, or call us. |

## The wording of templates 15–16 (Story 5.9 — the OTP; typed by Story 6.34)

Category **Transactional** (the 2025 regulation: *"OTP from … apps login"*). ONE variable: the 6-digit code, typed numeric, named `otp`.
The TTL wording is the code's real life (login 5 min, step-up 3 min); since Story 6.34 the claim-handover code (a 3-minute step-up code)
is sent with template 16. ⚠ The brand *"TWT"* is the working title and the texts are English-only — a re-registration when the Trust's
name is fixed or a Hindi OTP is added. The registry is `packages/channels/src/otp-sms-template.ts`; prod refuses to start with either id
blank.

| # | Registered text |
|---|---|
| 15 | {#var#} is your TWT login code. Valid 5 min. Do not share. |
| 16 | {#var#} is your TWT verification code. Valid 3 min. Do not share. |

## The wording of templates 17–22 (Story 5.11 — the text to register)

⛔ **Do not provision the ids of 17–22 until roster Row 40 (`member-alert-sms-fallback-live`) says so** — set each id only after the operator
confirms that template's approval (`-349` decision 1's shape, applied here by `2026-10-23-389`). Until row 5-11b sends, a set id does
nothing: a lit, eligible member's SMS rung ends `sms_send_not_wired`. ⚠ *Annotated 2026-10-25 (Story 5.11b, [`2026-10-25-404`](../../.decision-log.md#decision-2026-10-25-404)):* row 5-11b's send is
DECIDED — once it lands, a set id SENDS a real text, so this "does nothing" no longer holds; set an id only per Row 40 (a), and only after
the deploy order Row 40 records (migration → api → jobs). ⚠ *Annotated 2026-10-25 (code review of Story 5.11b):* the send is now BUILT — on branch `story/5-11b-alert-sms-real-send`, in review, ⛔ merged; the "DECIDED" above is the state at Task 0.4. Row 40 now has a leg (g) (the lifecycle-suppression hook) that also gates the first real send, an id is seen by the sender within 5 minutes of being set, and a template that is unset or malformed raises ONE recurring alarm per key per 5 minutes while an eligible member exists.

Three notices about a member's OWN contribution, texted only when the app (and WhatsApp, where used) could not reach the member
(`2026-10-23-390` Q1 B): **17–18** day 10, the contribution not recorded yet; **19–20** a payment not matched (ONE text for every mismatch
reason); **21–22** a payment still not confirmed (the pending-match ESCALATED tier). ⛔ A pool opening and the cycle's last day are
texted — they are for the Trust's announcement channels (`-390` Q2 A; row 5-14). The words are the author's, en + hi reviewed and corrected
by BigDev on 2026-10-23 (Story 5.11 Debug Log (a); roster Row 40 (b)); *"TWT:"* is the only name (the DLT header carries the sender —
`-389` FS16 (b)). The variables, in order: **`{pool}`** — the curated pool name when it fits 30 characters and, in an English text, is all
GSM-7, else the pool's letter code (`-389` FS13 (a): the curated name is the Hindi name, so an English text names the pool by its letter;
⚠ *superseded 2026-10-23 by `-394` item 2* — trimmed, ≤ 30 UTF-16 units, no control character, and in English basic GSM-7 only, no
extension characters);
**`{date}`** — the cycle's close date, `DD-MM-YYYY`. ⛔ No text carries a member's name, an amount or a link. ⚠ **19–20 have NO variable**
— 6.37's adapter refuses a send with no values until row 5-11b changes it (⚠ *annotated 2026-10-25,* [`2026-10-25-404`](../../.decision-log.md#decision-2026-10-25-404) *§2:* 5.11b makes a
zero-variable template sendable on this path — `values: []` — while a send with NO values field stays refused). The copy is `sms.*` in
`packages/i18n/locales/{en,hi}/contribution.json`; the registry is `apps/jobs/src/scheduler/contribution-sms-templates.ts`, and
`apps/jobs/tests/contribution-sms-templates.test.ts` proves the real `t()` renders EXACTLY the text below and that this sheet carries it.
Every one passes the shape rules with at most two variables (⛔ an exigency line is owed); the lowest fixed share is 17 (hi) at 68.7 %.
In MSG91 (setup step (3) above): **Unicode for 17, 19, 21; Normal for 18, 20, 22** — an English value is GSM-7 by FS13 (the letter code or a
GSM-7 name; the date) — under `-394` item 2, basic GSM-7 only (⚠ *corrected 2026-10-24*: "ASCII" was wrong — basic GSM-7 has é, Ä, £). The language each member gets is row 5-11b's (⚠ *annotated 2026-10-25,* [`2026-10-25-404`](../../.decision-log.md#decision-2026-10-25-404) *FS5 (a):* the member's chosen language, else the
Pariwar's; never the other one — so each message needs BOTH its en and hi ids).

| # | Registered text |
|---|---|
| 17 | TWT: पूल {#var#} में आपका योगदान अभी दर्ज नहीं हुआ है। यह चक्र {#var#} को बंद होगा। कृपया योगदान करें। |
| 18 | TWT: your contribution to pool {#var#} is not recorded yet. This cycle closes on {#var#}. Please contribute. |
| 19 | TWT: आपके भुगतान का मिलान अभी नहीं हो पाया है। इसे ठीक करने में हम आपकी मदद करेंगे। कृपया ऐप देखें। |
| 20 | TWT: we could not match your payment yet. We will help you sort it out. Please see the app. |
| 21 | TWT: पूल {#var#} के लिए आपके भुगतान की पुष्टि अब तक नहीं हो पाई है। कृपया ऐप में जाँचें या फिर से प्रयास करें। |
| 22 | TWT: we still have not been able to confirm your payment for pool {#var#}. Please check or retry in the app. |

## The wording of templates 23–24 (Story 5.8b — the text to register)

⛔ **Do not provision the ids of 23–24 until roster Row 43 (`degraded-bridge-sms-live`) says so** — set each id only after the operator
confirms that template's approval (`-349` decision 1's shape). Even with an id set, nothing is sent until a Super Admin turns the bridge's
switch ON (Row 43 (i); [`2026-10-28-414`](../../.decision-log.md#decision-2026-10-28-414) Q1's condition) and a trustee has declared the Pariwar degraded.

ONE text per member assigned to a pool, once per cycle opening, ONLY on a Pariwar a trustee has declared degraded (Story 5.8) and only for a
cycle that opens while the declaration stands (`-414` Q1 A; [`2026-10-28-415`](../../.decision-log.md#decision-2026-10-28-415)); ⛔ to a member whose own death has been reported
(FS4 (d)). The words are BigDev's pool-open words — Story 5.11's *"CHANNEL DRAFT"*, reviewed and corrected by BigDev in session on
2026-10-23 — verbatim; whether that review discharges the Hindi review is Row 43 (b), ⛔ assumed. *"TWT:"* is the only sender name. The
variables, in order: **`{pool}`** — the same rule as 17–22 (`-394` item 2: the curated name, trimmed, ≤ 30 UTF-16 units, no control
character, and in English basic GSM-7 only — else the letter code); **`{member1}{member2}`** — the family's name in the Pariwar's
presentation mode (`-180` Q1, `-181`), across TWO alphanumeric boxes side by side, ≤ 30 each, whole whenever it fits 60 and shortened above
60 by the Panel's rule (titles dropped, then initials from the front, ⛔ never the last word — `-379` Q1 A, extended to this text by `-414`
Q2 A); a name that still does not fit is ⛔ texted (one alarm per job, ⛔ never truncated). ⛔ No amount, date or link. Three variables —
the exigency line is under "Shape rules". The copy is `sms.cycle_open_bridge` in `packages/i18n/locales/{en,hi}/contribution.json`; the
registry is `apps/jobs/src/scheduler/contribution-sms-templates.ts` (beside 17–22), and `apps/jobs/tests/contribution-sms-templates.test.ts`
proves the real `t()` renders EXACTLY the text below and that this sheet carries it (Story 5.8b Task 1 / 8). In MSG91 (setup step (3)):
**Unicode for BOTH 23 and 24** (FS15 (a); whether a Unicode value is delivered intact is roster Row 32 (d)'s open question — AC10). The language each member gets is their own choice, else the Pariwar's — so both ids are needed.

| # | Registered text |
|---|---|
| 23 | TWT: आपका पूल {#var#} खुल गया है, {#var#}{#var#} के परिवार के सहयोग हेतु। सुविधानुसार ऐप खोलकर योगदान करें। |
| 24 | TWT: your pool {#var#} is open, in support of {#var#}{#var#}'s family. Please open the app to contribute. |

## The wording of templates 25–26 (Story 13.1b — the text to register)

⛔ **Do not provision the ids of 25–26 until roster Row 49 (`field-worker-code-sms-live`) says so** — set each id only after the operator
confirms that template's approval (`-349` decision 1's shape). A worker approved before the id is set gets ⛔ this text later: the row ends
`error`, and the by-hand read is the recovery (`-450` Q-4).

ONE text per registration, to the number on the worker's application, once a Pariwar Admin has approved them and only while they are still
`active` at the send; ⛔ sent again on request (`-450` Q-3). A district move sends nothing; a new registration is a new worker, a new code and a
new text. The words are BigDev's, answered 2026-11-06 (`-450` Q-2). *"TWT:"* is the only name. ⛔ No name (a mistyped number must not reveal
one), ⛔ a link, ⛔ a helpline, ⛔ a word implying employment, pay or commission. The Hindi still needs its review, the term for "field worker"
included (Row 49 (b)): it has no precedent in the app's Hindi. One variable, **`code`**: six digits, typed numeric. ⚠ One code in ten begins
with `0`: whether the provider keeps it is Row 49 (e), and the device proof uses such a code (Row 49 (g)). The copy is `sms.code` in
`packages/i18n/locales/{en,hi}/field_worker.json`; the registry is `apps/jobs/src/scheduler/field-worker-code-sms-templates.ts`, and
`apps/jobs/tests/field-worker-code-sms-templates.test.ts` proves the real `t()` renders EXACTLY the text below and that this sheet carries it.
In MSG91 (setup step (3)): **25 Unicode, 26 Normal**. The language is the Pariwar's default (`-450` Q-1), so an id unset for that language
ends the row; it is ⛔ texted in the other.

| # | Registered text |
|---|---|
| 25 | TWT: फील्ड वर्कर के रूप में आपको स्वीकृति मिल गई है। आपका कोड {#var#} है। जिन शिक्षकों को आप जोड़ें, उन्हें यह कोड दें। |
| 26 | TWT: you are approved as a field worker. Your code is {#var#}. Give this code to the teachers you introduce. |

## The wording of templates 27–28 (Story 13.9 — the text to register)

⛔ **Do not provision the ids of 27–28 until roster Row 78 (`field-worker-registration-drafts-live`) says so** — set each id only after the operator
confirms that template's approval (`-349` decision 1's shape), and turn on the API's `REGISTRATION_DRAFT_SMS_READY` with them.

ONE text per started registration, to the number the field worker typed ([`-522`](../../.decision-log.md#decision-2026-11-27-522) D2 A, Trustee-ratified: it names the worker and says the
registration is deleted in 30 days unless finished). ⛔ Sent for a registration already accepted, stopped or gone. The words are BigDev's, English and Hindi, 2026-12-26
([`-661`](../../.decision-log.md#decision-2026-12-26-661), dated lines). *"TWT:"* is the only name for the Trust. ⛔ The person's name (a mistyped number must not reveal it), ⛔ a link, ⛔ a helpline.
Two variables side by side, **`worker1`** and **`worker2`**: the worker's name in two 30-letter boxes, by `smsMemberName`'s rule (whole up to 60, else shortened; one that still does not
fit ends the row `name_too_long`). The shared slot labels say "deceased member name", so these are new names. In MSG91 (setup step (3)): **27 and 28 both Unicode**. The language is the
Pariwar's default; it is ⛔ texted in the other. ⛔ Built yet: the copy keys and the registry come with Story 13.9 Task 6, whose test must prove the real `t()` renders EXACTLY the text below.

| # | Registered text |
|---|---|
| 27 | TWT: फील्ड वर्कर {#var#}{#var#} ने आपका रजिस्ट्रेशन शुरू किया है। इसे पूरा करने या मना करने के लिए इसी नंबर से TWT ऐप खोलें। 30 दिन में पूरा न होने पर हटा दिया जाएगा। |
| 28 | TWT: field worker {#var#}{#var#} started a registration for you. Open the TWT app with this number to finish or refuse it. Deleted in 30 days if not finished. |

## The wording of templates 29–30 (Story 6.42 — the text to register)

⛔ **Do not provision the ids of 29–30 until roster Row 82 (`claim-answer-text-live`) says so** — set BOTH ids together, each only after the operator confirms that template's
approval (`-349` decision 1): one missing id holds both languages.

ONE text each time a request for support is approved or refused, and when a review is answered. ⭐ The same words for every answer, and ⭐ **BOTH languages are the Trustee Panel's**
([`-699`](../../.decision-log.md#decision-2026-12-28-699) Q1 A, Q2 A; who gets it in two rare cases, [`-712`](../../.decision-log.md#decision-2026-12-29-712)). It says that there is an answer, ⛔ what it is:
⛔ an outcome, a reason, an amount, a date or a claim number. The member's name in the two 30-letter boxes of 7–14, by `smsMemberName`'s rule. The language is the claim contact record's own.
In MSG91 (setup step (3)): **29 and 30 both Unicode**. Its test (`claim-answer-sms-templates.test.ts`) proves the real `t()` renders EXACTLY the text below.

| # | Registered text |
|---|---|
| 29 | {#var#}{#var#} के लिए किए गए सहायता के अनुरोध पर हमारा उत्तर आ गया है। कृपया ऐप खोलें या हेल्पलाइन {#var#} पर कॉल करें। |
| 30 | There is an answer on the request for support for {#var#}{#var#}. Please open the app or call the helpline {#var#}. |

## The wording of templates 31–32 (Story 6.41 — the text to register)

Category **Transactional**, as 15–16. ONE variable: the 6-digit code, typed numeric, named `otp`. The operator sends it to the claimant (after a refusal) or to the nominee (before filing), in the language they
choose, and the person reads the code back on the call. So it says to tell the helpline, ⛔ *"Do not share"*, and to tell nobody if they did not call. It names ⛔ no one, ⛔ no request and ⛔ no reason.
The words are BigDev's ([`-726`](../../.decision-log.md#decision-2026-12-30-726) item 17), ⛔ the Panel's. The registry is `packages/channels/src/otp-sms-template.ts` (`helpline_hi`, `helpline_en`).
In MSG91 (setup step (3)): **31 Unicode, 32 Normal**.

| # | Registered text |
|---|---|
| 31 | TWT: हेल्पलाइन से आपकी बातचीत का कोड {#var#} है। इसे केवल उसी कॉल पर बताएँ। कॉल आपने नहीं की, तो किसी को न बताएँ। 5 मिनट तक मान्य। |
| 32 | TWT: {#var#} is the code for your call with our helpline. Tell it to the helpline on that call. If you did not call us, tell nobody. Valid 5 min. |

## The per-Pariwar helpline number (D33(b), `-269` §5)

| Config key | Holds | Unset ⇒ |
|---|---|---|
| `sms.claim_correction.helpline_number.<pariwarId>` (the Pariwar's id, lower-case) | that Pariwar's helpline number, as printed in the SMS | **that Pariwar's** sends fail closed (`error` + alarm) — ⛔ never another Pariwar's number, ⛔ never a default |

⚠ *Dated note, 2026-10-22 (Story 6.37e code review round 2, P4; [`-379`](../../.decision-log.md#decision-2026-10-22-379) Q2 A, `-380` decision 6):* "as printed in the SMS" is true of templates 1–10 ONLY — templates 11–14 no longer print the number (the appeal-date text says *"Please call the helpline."*; the neighbours' text *"…, or call us."*). The key is STILL required for their sends (`-380` decision 6): a missing key fails CLOSED in the shared send core — the sweep and the child check the config first, so no once-ever slot is spent — although no number would be printed. Provision it for every Pariwar, as for 1–10. *Dated note, 2026-12-29 (Story 6.42):* templates 29–30 print it too.

⭐ **The helpline is a callback-number variable (cbn) — write it DIGITS ONLY** (Story 6.34, `2026-10-12-322` C1): toll-free `1800` /
`1860` + digits (8–13 in all); a landline `0` + STD code + number; a mobile `91` + 10 digits — ⛔ `+`, ⛔ spaces, ⛔ dashes (a country code
belongs in fixed text, and these texts' words are ratified). The SAME number must be whitelisted as a CBN CTA with the operator.
⚠ A value that is set but ⛔ in that form is still SENT exactly as written — ⛔ held, ⛔ refused — and the job logs a warning naming the
Pariwar and the purpose; once operators enforce tags, the operator rejects those texts until staff fix the number. ⇒ the control is
provisioning: `inventory-roster.md` Row 30 (c) — every Pariwar's number checked and whitelisted before any template id is set.

⛔ No server-side helpline number exists today (`deferred-work.md`, the 8.11 helpline-number item) — each Pariwar's key must be provisioned
before its first real send. Status: ⛔ **none provisioned** (2026-09-30).

## The cost per message (`-255` consequence 2)

Each reminder is ONE transactional DLT SMS per person per slot — at most **22** slots per 90-day run (the Panel's days, `-250` #5), per
person reached (each effective nominee, plus the claimant when they are none of them); a mark switch back to the family opens a new run.
Rendered with an 8-character reference and a 10-digit helpline number (re-derived 2026-10-12 for a digits-only number — Story 6.34; a
13-character `+91…` number added 3 characters and ⛔ no segment): the English reminder is 181 characters (**2 GSM segments**),
the Hindi reminder 174 characters of Unicode (**3 segments** at 67 per concatenated part); the closure notice is 172 (en, 2 segments) and
188 (hi, 3 segments — 4 until Story 6.44), sent at most once per person (all four counted again 2026-12-31 for Story 6.44's words). ⇒ a Hindi reminder costs about **1.5×** an English one (3 segments against 2). ⚠ The per-segment price is the
gateway's and is ⛔ not recorded here (⛔ no contract exists yet).

⭐ **The certificate reminder (templates 5–6, Story 6.19d):** ONE transactional DLT SMS per **contact-record person** per slot (CR6 — each
nominee person on the contact record, plus the claimant block; one text per NUMBER per slot) — at most **25** slots per rejected
certificate (the 22 correction days to day 84, then days 120, 150 and 180 — `-259` cl.1, `-260` G6); a second rejected certificate
(`-260` G5) starts a new 25. Rendered with an 8-character reference and a 10-digit helpline number: the English reminder is 164
characters (**2 GSM segments**), the Hindi 153 characters of Unicode (**3 segments**) (counted again 2026-12-31, Story 6.44).

⭐ **The suspicion notices (templates 7–12, Story 6.24b):** ONE transactional DLT SMS per claim per purpose, **EVER** (the notice table's
UNIQUE) — a refused claim's notice (7–8) and its refused person's appeal date (11–12), and a closed claim's notice (9–10); refusals are
rare. ⚠ Delivery is at-least-once (a timeout or crash after a gateway accept may send a second — recorded, ⛔ never hidden). Rendered with
a 19-character name, a 10-digit helpline number and a 10-character date (re-derived 2026-10-22 for Story 6.37e's rework — the name in two
boxes, ⛔ number in 11–12; counted again 2026-12-31 for Story 6.44's words): 8 and 10 are 102 characters (**1 GSM segment**), 12 is 130 (**1**); 7 is 113 and
9 is 108 characters of Unicode (**2 segments** each), and 11 is 146 (**3** — 2 until Story 6.44). With a 60-character name (the longest sent whole): 8 and 10 are 143
(**1** each) and 12 is 171 (**2** — 1 until Story 6.44); 7 is 154, 9 is 149 and 11 is 187 (**3** each).

⭐ **The request to the five neighbours (templates 13–14, Story 6.27c):** ONE transactional DLT SMS per neighbour, **EVER** (a ping's
send is begun once — the CAS from ⛔ begun), at most five TEXTS per reported death (a neighbour skipped at send time is replaced by the next eligible one — a
replacement skipped in turn is replaced again — so the TEXTS never exceed the original selection; the ping ROWS may exceed five). Rendered with a 19-character name and a 55-character
link (`https://` + a 19-character domain + `/peer-request?c=` + the 12-character code) — re-derived 2026-10-22 for Story 6.37e's rework
(two name boxes; ⛔ helpline; the dash a comma; *"a few questions"*): 14 (en) is now **GSM-7** — the em dash was its only non-GSM-7
character — 170 characters (**2 segments** at 153 per part); 13 (hi) is 194 characters of Unicode (**3 segments** at 67 per part). With a
60-character name: en 211 (**2**), hi 235 (**4**); at the registered ceilings (a 60-character name, a 120-character link) en 276 (**2**)
and hi 300 (**5**) — so per text **en 2, hi 3–5 segments**. ⚠ **Qualified by the code review (R1), 2026-10-22:** the en figures are
GSM-7 sizes, true ONLY if a text whose characters are all GSM-7 is sent as GSM-7. Template 14 is PROVISIONED Unicode (step (3) above), and
whether MSG91 sends an all-GSM-7 text on a UNICODE template as GSM-7 is ⛔ known — sent as Unicode, en is 170 (**3**), 211 (**4**), 276
(**5**) at 67 per part, so per text **en 2–5**; a Devanagari name value makes the text Unicode whatever the type. ⚠ Before the rework the English was Unicode too (198 characters, **3
segments** — `-303` Q1 A's em dash), and the Panel was told only the Hindi's *"likely THREE segments"* (`-311` PM3) — the words were
ruled, so it was recorded, ⛔ "fixed" by editing the text; the FYI is written into the 6.37e PQ1 routing note (`deferred-work.md`, BF24).
A shorter domain or name can drop a segment.

⭐ **The contribution notices (templates 17–22, Story 5.11):** ONE transactional DLT SMS per member per notice, and only to a member the
app (and WhatsApp, where used) could not reach (`2026-10-23-390` Q1 B) — day 10 at most once per cycle (and only while the member's
contribution is still not recorded), a payment not matched once per mismatch reason, a payment still not confirmed at most once ever per
alert. Rendered at the LONGEST values (a 30-character pool value, a 10-character date): 18 (en) is 134 characters (**1 GSM segment**), 17
(hi) 128 of Unicode (**2 segments**); 20 (en) 91 (**1**), 19 (hi) 99 (**2**); 22 (en) 131 (**1**), 21 (hi) 133 (**2**). With a one-letter
pool code: 18 is 105, 17 is 99, 22 is 102, 21 is 104 — the same segments. ⇒ per unreached member who has not contributed by day 10, **1 en
/ 2 hi segments per cycle**, +1 / +2 per payment problem. ⚠ At 4L members the count of unreached members is ⛔ known; the per-segment
price is ⛔ recorded (roster Row 40 (d)).

**Cost bound, 2026-10-23 (review R5, then round 2 D2 (b) — Decision `2026-10-23-394` item 2):** R5 found that FS13 as first
written (≤ 30 code points, "all GSM-7") let a pool value make these texts longer than the figures above — GSM-7 extension
characters cost two septets (a 30-caret name made 18 = 164 and 22 = 161 septets, two parts) and a supplementary-plane letter costs
two UTF-16 units (30 of them made 17 = 158 and 21 = 163 units, three parts). ⭐ `-394` item 2 closes that at the source: the pool
value is the curated name only when trimmed, ≤ 30 UTF-16 units, with ⛔ control character (any locale) and, for en, basic GSM-7
only (⛔ extension table) — else the letter code. ⇒ The figures above ARE the longest values again: **1 en / 2 hi parts** per notice. The
approved wording is unchanged. `apps/jobs/tests/sms-segment-cost.test.ts` renders the real strings and pins these figures.

⭐ **The degraded-mode cycle-open bridge (templates 23–24, Story 5.8b — dated 2026-10-28):** ONE transactional DLT SMS per member
assigned to a pool, per cycle opening, ONLY on a Pariwar a trustee has declared degraded and only while the Super Admin switch is ON
(`2026-10-28-414` Q1 A). Both are Unicode (FS15). Rendered at the LONGEST values (a 30-character pool value, a 60-letter name): 24 (en)
is 174 characters and 23 (hi) 176 (**3 Unicode segments** each); at typical values (a 12–15-character pool, an 18–25-letter name)
114–126 (**2 segments**) — computed from the story's words on 2026-10-28 and PINNED from the real registry by its OWN `it` in
`sms-segment-cost.test.ts` (Story 5.8b Task 7, 2026-10-28): 24 (en) is 174 with a Latin OR a Devanagari family name (a Latin one would
be 2 parts sent GSM-7; provisioned Unicode it is 3). ⇒ per member per bridged cycle, **≈ 2 segments, 3 at most** — and ONE declaration texts
a whole Pariwar each cycle while it stands. ⚠ The per-segment price is ⛔ recorded (Row 40 (d); Row 43 (e)).

⭐ **A field worker's code (templates 25–26, Story 13.1b — dated 2026-11-06):** ONE DLT SMS per worker, ever (`-450` AD15); its category (Transactional or Service) is roster Row 49 (a)'s to record, not assumed here (code review CB55). Rendered with a 6-digit
code: 26 (en) is 107 characters, GSM-7, **1 segment**; 25 (hi) is 118 characters, Unicode, **2 segments** (67 per part). The Trust bears it (`-450` Q-3). PINNED from the
real registry by its own `it` in `sms-segment-cost.test.ts`. ⚠ The per-segment price is ⛔ recorded (Row 49 (h)).

⭐ **A started registration (templates 27–28, Story 13.9 — dated 2026-12-26):** ONE DLT SMS per started registration (at most 15 a day per field worker, `-661` QE7). Both Unicode. The fixed words are 152
characters (hi) and 144 (en): **3 segments** with a name of up to 30 letters, **4** with one of 60 (212 / 204 characters; 67 per part). COMPUTED from the words, ⛔ pinned: Story 13.9 Task 6 adds the
`it` to `sms-segment-cost.test.ts`. The Trust bears it. Its category (Transactional or Service) is ⛔ assumed: the person has no relationship with the Trust yet (roster Rows 49 (a) and 78 (d)).

⭐ **There is an answer (templates 29–30, Story 6.42 — dated 2026-12-29):** ONE DLT SMS per answer on a request: most requests get one; a refusal that is reviewed and then approved gets three.
Both Unicode. With a 19-character name and a 10-digit helpline number: 29 (hi) is 127 characters, 30 (en) is 123 — **2 segments** each; with a 60-character name 168 and 164 — **3** each
(67 per part). PINNED in `sms-segment-cost.test.ts`. ⚠ Delivery is at-least-once (a crash after a gateway accept may send a second; recorded). The Trust bears it.

⭐ **The helpline's code (templates 31–32, Story 6.41 — dated 2026-12-30):** ONE DLT SMS per code the operator sends, at most five in 15 minutes for one request. 31 (hi) is 129 characters, Unicode, **2 segments** (67 per part);
32 (en) is 144 characters, GSM-7, **1 segment**. PINNED in `sms-segment-cost.test.ts`. The Trust bears it.

## URL whitelisting (Story 6.30, -312 AL3)

⭐ Since 1 Oct 2024 (TRAI) an SMS carrying a URL that is ⛔ not whitelisted against the sender's header is REJECTED. Only the FIXED part of
a URL is whitelisted; a dynamic part is allowed only AFTER the `?` (*"dynamic paths before the query string are currently not supported"*
— the providers' docs) ⇒ Story 6.30's link is `https://<domain>/peer-request?c=<code>` (the code in the query, ⛔ never a path segment).

| Whitelist entry | Used by | Status |
|---|---|---|
| `https://<domain>/peer-request?` (the Trust's domain, once registered — `inventory-roster.md` Row 29 (b)) | Story 6.27c's text to the five neighbours (`2026-10-10-303` Q1 A); row 6-31's WhatsApp reminder carries the same link | ⛔ **not submitted** — the domain is ⛔ not yet set |

- **Subdomains are whitelisted separately** — `www.<domain>` is ⛔ not covered by `<domain>`; whitelist exactly the host the link uses.
- ⚠ **The DLT category** for a URL entry (and whether it rides the content template or a separate URL registration) is ⛔ not yet confirmed
  with the provider — confirm before submitting.
- ⛔ No shortener (AL3) — the URL is whitelisted as the Trust's own domain; a redirect hop would also break the app link.
- The template that carries the link has a `{#var#}` slot typed url (`2026-10-10-311` PM3), validated against the whitelisted
  `https://<domain>/peer-request?` — row 6-34 (`2026-10-12-322` C3). (A fixed URL with a code variable would change PM3's slots — its own
  author-commit.)
- Closing this is Row 29 (f).

## If DLT rejects a template, or approves it only with different words (`2026-10-17-349`)

**Until a template is approved, its id stays unset — and no claim flow that sends it runs in production** (roster Row 30 note (8)).
An unset id is not a safe idle state: on the correction, closure and certificate paths every send then ends as an error and spends its
slot, the family is neither reached nor offered a letter, and a suspicion appeal text can be lost after 90 days (`deferred-work.md`,
*"A template DLT has not approved"*).

When STPL / SmartPing rejects a template or asks for different words:

| Template | Whose words | What happens |
|---|---|---|
| 7–14, English | the Trustee Panel's, verbatim | The proposed new words go back to the Panel through a routing note BEFORE the template's id is set. Nothing is sent with words the Panel has not seen. (A standing delegation — registering the nearest accepted wording and reporting afterwards — is not in place; it is raised with the first such case, `-349` decision 4.) |
| 1–6, 15–16, English | the author's | The author re-words it to DLT's requirement and re-registers it. |
| every Hindi text (⛔ 29: the Panel's; ⛔ 31: BigDev's; see their rows) | the author's, under a review row | The author re-words it; the new Hindi goes back through its review row (Rows 20, 21, 23, 28) before it is re-registered. |
| 17–22, English and Hindi | the author's; en + hi reviewed by BigDev 2026-10-23 | A rejection goes back to the author, who re-words it to DLT's requirement; the new words go back through roster Row 40 (b) (a changed word re-opens the review) before it is re-registered. |
| 23–24, English and Hindi | BigDev's words (the pool-open words reviewed 2026-10-23), ⛔ the Panel's — the Panel ruled that the text is sent (`-414`), ⛔ its words | A rejection goes back to BigDev, who re-words it to DLT's requirement; the new Hindi goes back through Row 43 (b) before it is re-registered. A change that drops or splits the family's name goes back through the §0 gate (`-180` Q1). |
| 25–26, English and Hindi | BigDev's (`-450` Q-2), ⛔ the Panel's | A rejection goes back to BigDev, who re-words it to DLT's requirement; the new Hindi goes back through roster Row 49 (b) before it is re-registered. No claim flow depends on it: until an approved id is set the by-hand read stands. |
| 27–28, English and Hindi | BigDev's (`-661`), ⛔ the Panel's — the Panel ruled that the text is sent, that it names the worker and that it says 30 days (`-522` D2 A), ⛔ its words | A rejection goes back to BigDev, who re-words it to DLT's requirement and reads the new Hindi (Row 78 (e)) before it is re-registered. A change that drops the worker's name or the 30 days goes back through the §0 gate. Until an approved id is set no registration can be started for someone. |
| **29–30, English AND Hindi** | the Trustee Panel's, verbatim, in BOTH languages (`2026-12-28-699`) | The proposed new words, in either language, go back to the Panel through a routing note BEFORE the template's id is set. Nothing is sent with words the Panel has not seen. ⛔ The author re-words neither. |
| 31–32, English and Hindi | BigDev's (`-726` item 17), ⛔ the Panel's | A rejection goes back to BigDev, who re-words it to DLT's requirement and reads the new Hindi before it is re-registered. Until an approved id is set the operator reads the short line. |

In every case: record the rejection, the new words and the approval in the Record below, update the wording section above and the
copy in `packages/i18n/locales/{en,hi}/` to the approved words, and set the id only after the operator confirms the approval.

## Record

| Date | Template(s) | Action | By | Reference |
|---|---|---|---|---|
| 2026-09-28 | 1–6 | ⛔ Not started — recorded as owed | BigDev | — |
| 2026-09-30 | 1–4 | ⭐ Wording and `{#var#}` slots written (Story 6.19b, D32); 3–4 now BUILT by 6.19b (6.19c sends); the per-Pariwar helpline keys added (`-269` §5). ⛔ Still not submitted | Story 6.19b | `claim-correction-sms-templates.ts` |
| 2026-10-03 | 5–6 | ⭐ Wording, `{#var#}` slots and config keys written (Story 6.19d, `2026-10-03-276` CR7, CR13); its cost line added. ⛔ Still not submitted | Story 6.19d | `claim-correction-sms-templates.ts` |
| 2026-10-08 | 7–12 | ⭐ Wording, `{#var#}` slots and config keys written (Story 6.24b, `2026-10-08-295` RB1, RB4, RB11); its cost line added. ⛔ Still not submitted. ⛔ **Do not provision the ids of 7–12 until Row 22 closes**; set each id only after the operator confirms that template's approval | Story 6.24b | `suspicion-notice-sms-templates.ts` |
| 2026-10-10 | URL `https://<domain>/peer-request?` | ⭐ The URL-whitelisting section written (Story 6.30, `2026-10-10-312` AL3). ⛔ Not submitted — the domain is ⛔ not yet set (Row 29 (b)); the DLT category to be confirmed with the provider | Story 6.30 | § URL whitelisting |
| 2026-10-12 | 1–12, 15, 16 | ⭐ Variable TYPES declared for every template (the column to select in SmartPing's tagging section) and the MSG91 `##name##` form (Story 6.34, `2026-10-10-313` TV8, `-314` TV13, `-322` C1 / C3); OTP templates 15–16 added (Transactional, numeric `otp`); where-and-how, types, shape-rules and helpline sections; the five alert categories listed as ⛔ registrable; the cost lines re-derived for a digits-only helpline; the URL bullet answered. ⛔ Still not submitted — Row 30 | Story 6.34 | `dlt-variables.ts`; the three registries |
| 2026-10-16 | 13–14 | ⭐ Wording, typed `{#var#}` slots (alphanumeric · url · cbn), config keys and the MSG91 form written (Story 6.27c, `2026-10-10-303` Q1 A, `-304` Q6 A, `-311` PM3 / PM16); their three-variable justification, the *"lowest"* line and a cost line (BOTH locales Unicode) added. ⛔ Still not submitted. ⛔ **Do not provision the ids of 13–14 until Row 27 closes**; set each id only after the operator confirms that template's approval | Story 6.27c | `peer-mesh-sms-templates.ts` |
| 2026-10-17 | 1–16 | ⭐ The rejection procedure written (*"If DLT rejects a template …"*, `2026-10-17-349`): ids stay unset until approved; no claim flow live in production with its template unapproved (Row 30 note (8)); Panel wording (7–14 English) back to the Panel before its id is set. ⛔ Still nothing submitted | BigDev | `2026-10-17-349` |
| 2026-10-22 | 7–14 | ⭐ Story 6.37e rework (`2026-10-22-379` Q1 A / Q2 A; `2026-10-22-380`): the member's name in TWO alphanumeric variables side by side (`{#var#}{#var#}`, ≤ 30 each; MSG91 `##member1####member2##`); 11–14 lose the helpline variable (11–12 *"Please call the helpline."*, 13–14 *"…, or call us."*); 13–14 *"a few questions"* (BigDev's words — routed as `-380` PQ1, ratified by `-381` PQ1 A); 14 (en) is Normal (GSM-7). The three-variable justifications, the side-by-side, lowest-share and last-word lines, the MSG91 SMS-type step and the cost lines re-derived. ⛔ Still not submitted — nothing to re-register | Story 6.37e | `sms-member-boxes.ts`; `sms-member-name.ts`; the two registries |
| 2026-10-22 | 14 (and 8, 10, 12) | ⭐ Story 6.37e code review R1 (BigDev: *"14 back to Unicode"*): the row above's *"14 (en) is Normal (GSM-7)"* is true of the fixed TEXT only — template 14 is PROVISIONED **Unicode** (MSG91 setup step (3)), because a name value may be Devanagari and ⛔ rule or proof shows a Unicode value delivered intact on a Normal template; the 13–14 cost lines qualified (en 2–5). 8, 10 and 12 stay Normal as before — an OPEN question, recorded in roster Row 32 (d) and `deferred-work.md`, ⛔ decided. No text, slot or code change | Story 6.37e | `sms-preflight.ts` (unchanged — a GSM-7 text on a UNICODE template passes with a note) |
| 2026-10-23 | 17–22 | ⭐ Wording, typed `{#var#}` slots (alphanumeric `pool` ≤ 30 · alphanumeric `date` ≤ 10; none on 19–20), config keys `sms.dlt.template_id.contribution.<message>.<locale>` and the MSG91 form written (Story 5.11, `2026-10-23-389` FS1 (d), FS4 (a), FS13 (a), FS16 (b); reach `2026-10-23-390` Q1 B); their cost line, rejection line and the TV6 note added. ⛔ Still not submitted. ⛔ **Do not provision the ids of 17–22 until roster Row 40 says so**; set each id only after the operator confirms that template's approval | Story 5.11 | `contribution-sms-templates.ts` |
| 2026-10-28 | 23–24 | ⭐ Wording, typed `{#var#}` slots (alphanumeric `pool` ≤ 30 · alphanumeric `member1` / `member2` ≤ 30 each), config keys `sms.dlt.template_id.contribution.cycle_open_bridge.<locale>`, the MSG91 form, the exigency line, the fixed shares and a cost line written (Story 5.8b Task 0.4; `2026-10-28-414` Q1 A / Q2 A; `2026-10-28-415` FS1 (a), FS15 (a) — BOTH Unicode). ⛔ Not submitted — Row 43. Segment figures to be pinned from the real registry at Story 5.8b Task 7 | Story 5.8b | `contribution-sms-templates.ts` (Task 1) |
| 2026-10-28 | 23–24 | Segment figures PINNED from the real registry (Story 5.8b Task 7): 24 (en) 174 with a Latin or a Devanagari family name, 23 (hi) 176 — 3 Unicode parts each at the longest values; 114–126 (2 parts) at typical values. The cost paragraph above says so. ⛔ Not submitted — Row 43 | Story 5.8b | `apps/jobs/tests/sms-segment-cost.test.ts` |
| 2026-11-06 | 25–26 | ⭐ Wording, the typed slot (numeric `code` ≤ 6), config keys `sms.dlt.template_id.field_worker.code.<locale>`, the MSG91 form, the cost line (26: 107 characters, 1 part; 25: 118 characters, 2 parts) and a rejection row written (Story 13.1b; BigDev's words, `-450` Q-2). ⛔ Not submitted: BigDev, 2026-11-06, *"Trust will be registered. It's not yet registered."* | Story 13.1b | `field-worker-code-sms-templates.ts`; roster Row 49 |
| 2026-12-26 | 27–28 | ⭐ Wording, the two typed slots (alphanumeric `worker1` / `worker2` ≤ 30 each), config keys `sms.dlt.template_id.field_worker.registration_started.<locale>`, the MSG91 form, the fixed shares, the cost line (3 parts, 4 at the longest name) and a rejection row written (Story 13.9 Task 0.5; BigDev's words, `-661`). ⛔ Submitted: the Trust is ⛔ registered yet | Story 13.9 | registry file with Task 6; roster Row 78 |
| 2026-12-29 | 29–30 | ⭐ Wording (the Panel's, both languages, `-699`), the typed slots (alphanumeric `member1` / `member2` ≤ 30 each · cbn `helpline` ≤ 14), config keys `sms.dlt.template_id.claim_answer_notice.<locale>`, the MSG91 form, the fixed shares, the three-variable justification, the cost line (2 parts, 3 at the longest name) and a rejection row written (Story 6.42). ⛔ Submitted: the Trust is ⛔ registered yet | Story 6.42 | `claim-answer-sms-templates.ts`; roster Row 82 |
| 2026-12-30 | 31–32 | ⭐ Wording, the typed slot (numeric `otp` ≤ 6), config keys `sms.dlt.template_id.otp_helpline.<locale>`, the MSG91 form, the fixed shares, the cost line (31: 2 parts; 32: 1 part) and a rejection row written (Story 6.41; BigDev's words, `-726`). ⛔ Submitted: the Trust is ⛔ registered yet | Story 6.41 | `otp-sms-template.ts`; roster Row 60 |
| 2026-12-31 | 1–12 | ⭐ The WORDS changed, "request for support" / "सहायता का अनुरोध" for "claim" / "दावा" (`2026-12-16-596` Q3 B): 1–6 `2026-12-31-769` (3–6 also shorter), 7–12 `2026-12-31-770` Q1 A (the word only). Slots, order, types and config keys as before; MSG91 column, fixed shares and cost lines counted again. ⛔ **Submit 1–12 with the words above only.** ⛔ Submitted before: nothing has to be registered again | Story 6.44 | `claim-correction-sms-templates.ts`, `suspicion-notice-sms-templates.ts` |
