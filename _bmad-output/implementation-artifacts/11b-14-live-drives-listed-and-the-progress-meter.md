---
baseline_commit: e33f1924
---

<!--
⭐ BASELINE — `governance(11b.13): D1 RULED`. Carries decisions `2026-09-04-186` … `-196`,
Story 11b.10 closed, the six-story split, and stories A/B/C `ready-for-dev` with zero open decisions.

⚠⛔ **RE-PINNED 2026-09-09 (orphaned-pin sweep) — `aafc08c0` → `e33f1924`.** The old SHA survived only
on `story/11b-10-unguessable-address-and-inbound-path`; its main-line twin `e33f1924` carries a **BYTE-IDENTICAL tree** (`3e4cdaa8`).
⇒ ⭐ the recorded baseline CONTENT is ⛔ unchanged — this fixes only its **reachability**, before
the old branch is pruned and the pin stops resolving entirely.
⛔⛔ **THIS IS ⛔ NOT A RE-VALIDATION.** ⛔ No claim in this file was re-verified; ⛔ no line number
was re-checked. ⭐ Staleness against HEAD is still OWED at this story's next `validate` pass.
-->

# Story 11b.14: **Live Drives Are Listed**, With a Progress Meter and a Participation Headline `[SURFACE]`

Status: done

---

## ⭐⭐ CURRENT STATE — ⛔ READ THIS FIRST, ⛔ NOTHING ELSE, UNTIL IT IS FINISHED

> ⚠ This file carries **seven strata** of superseded-then-restored record, because ⛔ nothing is ever
> deleted here ([[feedback_supersede_never_reinterpret]]). ⭐ Read top-down and you will meet
> *"BLOCKED, ⛔ do not start"* **three times** before you reach *"RULED, build it."*
> ⭐⭐ **This block is the only current statement. Everything below it is the RECORD.**

**✅ RULED — build these.** `D1` (superseded in part) · `D2` · `D3` (closed by construction) ·
`D4` · `D5` · `D6` · `D7` (dissolved by identity). ⭐ **⛔ NO decision is open. ⛔ NO task is blocked.**
⭐ The bar is **`confirmedCount ÷ rosterSize`** — ⛔ exactly what `pool-progress` ships; ⛔ **no
component change.** ⭐ लक्ष्य is the **derived** total `assignedCount × pools.fixed_amount`, gated on
`reveal_to_public` (**default OFF** ⇒ ⛔ nothing renders at launch).

**⏳ OPEN, ⛔ but ⛔ NOT BLOCKING — ⭐ relayed 2026-09-07, ⛔ none of them the dev agent's.**
**(1)** ⛔ ONE sentence on a Live row or **two**? (`D5`'s vs `D6`'s differ ⛔ only in number form.)
**(2)** ⛔ ⛔ no `₹` in any of the four ratified strings. **(3)** ⭐ *"lakh"* / *"हज़ार"* needs a
**rounding rule** and a formatter that exists ⛔ nowhere. **(4)** ⛔ **WHERE** does लक्ष्य render when a
Superadmin switches it on? ⇒ ⭐ **Task 5 stops at the sentence boundary and asks**, ⛔ it does ⛔ not
invent a slot.

**⛔⛔ THE FOUR THINGS THIS STORY OWES THAT ⛔ NO EARLIER DRAFT NAMED — ⭐ found 2026-09-07 (§V2).**
**(a)** ⭐ **Trap 9** — ⛔ SIX shipped sites, ⛔ one of them the **committed public API spec**, assert
the **superseded** meter ruling **by this story's number**. **(b)** ⭐ **Trap 10** — **`11b-3b`**
(`ready-for-dev`) owns the drive-page amount and **`D1(c)` REFUSES** what Task 4 reaches for.
**(c)** ⭐ a **decision-log entry** for the 2026-09-07 rulings — ⛔ they exist in ⛔ **NO** entry
(**Task 0**). **(d)** ⭐ `deferred-work.md:8352`, routed here **BY NAME** at **Task 3**.

**⇒ EXECUTION ORDER: 0 → 2 → 3 → 4 → 5 → 6 → 8 → 7.** ⛔ Task numbers are ⛔ NOT the order and
⛔ cannot be renumbered (cited from outside this file).

---

> ⭐⛔ **⛔ NOT IN `epics.md`'s STORY LIST.** **Story D** of the six-story split (`2026-09-04-195`
> cl.3), following **Trustee-ratified** `-189` cl.2, `-190` cl.6 and `-193` cl.2. ⇒ owes an
> `epics.md` **ANNOTATION** (Task 0).
>
> ⭐⭐ **THIS IS THE STORY THAT RESTORES FR-76.** *"Sahyog Drive — Active + Archive. **Active page
> near-real-time during live alert.**"* — a standing requirement, ⛔ never superseded, ⛔ never built,
> and cited in **⛔ ZERO** implementation records until `-187` found it.
>
> ⭐⭐ **SCOPE EXTENDED 2026-09-05 — this story now also lands the Panel's ruling that the NOMINEE
> NAME goes ON THE INDEX** (11b.12 D2, ruling 2 — Trustee-ratified DR + KB). ⭐ **AC7**, with its own
> governance-first clause, its own 50× decrypt-volume clause, and the record that the value stays
> **unverified until Story 6.18 ships**. ⛔ It is ⛔ not 11b.12's (that story's AC7 forbids it).
>
> ✅⭐ **UNBLOCKED 2026-09-06.** B (`11b-12`) and C (`11b-13`) are both `done`. ⭐ Recorded as a
> DISCHARGE, ⛔ not overwritten ([[feedback_supersede_never_reinterpret]]) — the clause read
> *"⛔⛔ **BLOCKED ON B AND C.** … ⛔ Do ⛔ not start before both land."* B owns the three stage words
> and the shared copy; C owns the rupee target this story's meter measures against. **Both landed.**
> ⚠ Task 0 must clear the same stale text from the sprint row's own comment block.
>
> ⚠⛔⛔ **VALIDATED 2026-09-06 — THREE MORE OPEN QUESTIONS, AND THE BASELINE HAS MOVED 105 FILES.**
> ⭐ **`D4`** — ⛔ AC2 cites `-190` cl.7(b) and **drops cl.7(c)**; C's `revealToPublic` has **⛔ ZERO**
> production readers, and `-196` cl.8 names **THIS STORY** as the target's *"first consumer"*.
> ⭐ **`D5`** — ⛔ AC3's ruled headline **does ⛔ not exist** in B's shared copy, and ⛔ no ruling
> assigns it a surface. ⭐ **AC7's double-absence gap** — deferred to this story **BY NAME** by
> 11b.12's code review. ⇒ see **⚖️ Decisions** and **AC7's open item**; ⛔ none is pre-ruled here.
>
> ⛔⛔ **THE THREE CLAUSES BELOW ARE THE RECORD OF A POSTURE THAT ⛔ NO LONGER HOLDS — ⭐ kept
> verbatim, ⛔ never deleted ([[feedback_supersede_never_reinterpret]]), ⭐ and DISCHARGED by the
> 2026-09-07 rulings recorded at `D3` … `D7`. ⇒ ⛔ **Tasks 3 and 5 are ⛔ NOT blocked.** See CURRENT STATE.**
>
> ⏳⭐⭐ **`D4` AND `D5` ARE ROUTED TO THE TRUSTEE PANEL — 2026-09-07, BigDev's direction.**
> ⇒ `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-09-07-11b14-drive-target-reveal-and-the-unwritten-headline.md`
> ⛔ **BigDev rules neither.** ⚠ **AMENDED 2026-09-07 — ⭐ `D5` NARROWED and ⭐ `D6` ADDED:**
> ✅ **which rows carry which sentence is RESOLVED** (⭐ **Live** → cl.6's headline; ⭐ **Closed ·
> Verified** → `index_line.*`), traced to `-189` **cl.2(e)** — ⛔ withdrawn as a Panel question.
> ⏳ **`D6`** — ⛔ the shipped meter label, rendered **directly above the bar**, is *"{confirmed} of
> **{total}** contributions confirmed"*: ⛔ **it names its denominator**, which `D1(a)` makes the
> target. ⇒ ⛔ **the bar built to hide the target would PRINT it** — ⭐ a different channel from `D3`,
> ⛔ requiring no arithmetic at all.
> ⚠ **Tasks 3 and 5 are BLOCKED until the Panel answers `D4` / `D5` / `D6`.** ⭐ Every other task
> proceeds — ⛔ the escalation blocks the meter's denominator, its label and the copy, ⛔ nothing else.
> ✅⭐ **DISCHARGED 2026-09-07** — the Panel answered all three. ⛔ The sentence stands as the record.
> ⭐ The note rests **only** on ratified text and verified repository state; ⛔ it cites ⛔ no code
> comment, ⛔ no doc-block and ⛔ no story prose as evidence (its §7 lists every check).
> ⚠ **And every `file:line` in this story drifted** — B and C rewrote all of them. Re-anchored below.
>
> ⚠⛔ **ROUTED IN FROM C, 2026-09-06 (11b.13 validation) — `D3`: THE METER RECOVERS THE HIDDEN TARGET
> BY ARITHMETIC, AND ⛔ EVERY TEST EITHER STORY WRITES PASSES ANYWAY.** ⭐ Recorded from C's side
> because **C mints the reveal control this channel bypasses**; ⭐ **BigDev routed the QUESTION here
> unanswered** — ⛔ C decides nothing, ⛔ C narrows nothing. ⇒ **see AC2.**

> ⚠⛔⛔ **RE-VALIDATED 2026-09-07 (`§V2`) — ⭐ THE CODE BASELINE HAS ⛔ NOT MOVED; ⭐ THE GOVERNANCE HAS.**
> ⭐ **⛔ ZERO non-`_bmad-output` files changed between `55e3eee7` and `670750c5`** ⇒ ⭐ every
> `file:line` re-anchored on 2026-09-06 **still holds** (⚠ two corrections below). ⛔ What moved is the
> record: **five days of Panel rulings, ⛔ and TWO governance commits that land AFTER this file's own
> Change Log.** ⇒ ⭐ **four new obligations, ⛔ none of them drift:**
> ⭐ **Trap 9** — ⛔ SIX shipped sites assert the **superseded** meter ruling **by this story's number**,
> and ⛔ one of them is **`openapi/v1.yaml`**, the committed client-facing spec.
> ⭐ **Trap 10** — **`11b-3b`** owns the drive-page amount by a **prior ruling** and **`D1(c)` REFUSES**
> re-deriving it; ⛔ this story named it **ZERO** times across five drafts.
> ⭐ **AC0(b)** — the 2026-09-07 rulings supersede **three Trustee-ratified clauses** and exist in
> ⛔ **NO `.decision-log.md` entry** (its head is `2026-09-06-203`).
> ⭐ **Task 3** — `deferred-work.md:8352` routes a decision here **BY NAME**, ⛔ never picked up.
> ⚠ **Two anchor corrections:** `permissions.ts:1056` is ⛔ **the wrong FILE** (see the table), and
> `sahyog-vivran.ts`'s sentence is at **`:346-347`**, ⛔ not `:345-347`.

## Story

As a visitor who has never heard of this trust,
I want to see a drive that is happening **right now** — how many members have already stepped in, and
how much has reached the family so far —
so that I understand what membership actually does, from the evidence rather than from a claim.

## 📜 Policy meaning (AI-10-1, CONFIRMED BigDev 2026-08-18)

⛔ **⛔ NO PREDICATE THAT GATES A MEMBER'S ACCESS TO A BENEFIT** is introduced or changed. Stated
explicitly, ⛔ not omitted.

⚠ It **widens a LISTING predicate** — `SAHYOG_DRIVE_VISIBLE_POOL_STATES` gains `live`. ⭐ That governs
what a **stranger can see**, ⛔ not what a member may do: ⛔ no eligibility, ⛔ no assignment, ⛔ no
obligation, ⛔ no amount owed changes. ⭐ `-189` cl.3 (*member > public*) is ⛔ not disturbed — story E
gives the member the same three states **without** the public's redactions.

## 🎯 What already EXISTS — ⭐ **RE-VERIFIED LIVE 2026-09-06, ⭐ AND AGAIN 2026-09-07**, ⛔ not assumed

> ⚠⛔ **⛔ EVERY LINE NUMBER IN THE 2026-09-04 TABLE HAD DRIFTED.** B and C rewrote all of these
> files between `aafc08c0` and `55e3eee7` (105 non-`_bmad-output` files). ⭐ The **content** of every
> original citation was correct; ⛔ only the anchors moved — ⚠ except `public-read.ts:481`, whose
> quoted wording was ⛔ **never** what that file says (see its row). ⭐ `pool-progress/` is the ⛔ ONLY
> cited path untouched since baseline.

| Fact | Where — ⭐ **re-anchored 2026-09-06** | Verified |
|---|---|---|
| The index lists `closed` + `settled`; `live` **excluded** | `SAHYOG_DRIVE_VISIBLE_POOL_STATES` (`public-read.ts:102`; the *"ABSENT deliberately"* doc-block `:97-100`) ⚠ was `:89` | ⭐ read |
| ⛔⛔ **The public wire enum has ⛔ ONLY TWO MEMBERS** — and its doc-block **names this story** | `sahyog-drive.ts:80` `z.enum(['closed','verified'])`; `:78` — *"⛔ `live` is ⛔ **NOT** a member here … (Story 11b-14)"* | ⭐ read |
| ⛔⛔ **The state→token map is a TOTAL function, so widening ⛔ FAILS TO COMPILE — ⭐ by design** | `public-read.ts:137-140` `PUBLIC_STATUS_BY_POOL_STATE`; its own `:134-135` states the property | ⭐ read |
| ⚠⛔ **A hand-typed literal-set guard the typecheck ⛔ CANNOT see** | `sahyog.server.ts:210` — a two-literal OR over `r['status']`, hand-written beside the Zod enum rather than derived from it | ⭐ read |
| ⛔⛔ **The section partition is TWO-WAY, and its `else` sweeps everything non-`verified` into "Closed"** | `sahyog-render.ts:341-346` — *"⛔⛔ THE PARTITION LITERAL … Get it wrong and EVERY drive lands in one section"*; the label ternary `:299` | ⭐ read |
| ⭐ Empty sections **already** suppressed | `sahyog.astro:499`, `:552` — `.length > 0` ⚠ was `:461`/`:514`. ⛔ The third at `:602` is **pagination**, ⛔ not a section | ⭐ read |
| ⛔⛔ **The meter's REAL code is `presenter.ts` — `view-model.ts` has ⛔ ZERO executable statements** | `presenter.ts:73-74` (percentage) · `:69` (amount) · `:60-65` (the over-count THROW) · `:34-40` + `:53-56` (operand guards) | ⭐ read |
| ⛔ The shipped meter's denominator is `rosterSize`, ⛔ **NOT** a target | `presenter.ts:73-74` — `rosterSize > 0 ? Math.min(100, Math.round((confirmedCount / rosterSize) * 100)) : 0` | ⭐ read |
| `amountRaisedInr = confirmedCount × fixedAmount` (9.12 **Decision 3**) | `presenter.ts:69`; doc mirror `view-model.ts:60` | ⭐ read |
| ⛔⛔ **The anti-widening test rejects ⛔ ANY new input key — ⛔ not only yellow/pending** | `packages/ui/tests/pool-progress/presenter.test.ts:157-163` (`Record<keyof …, true>`) + `:186-188` (exact-set equality vs a five-element literal) | ⭐ read |
| ⛔ `rosterSize` **and** `fixedAmount` are **REQUIRED** operands; ⛔ there is ⛔ no pre-derived-amount input | `view-model.ts:44-50`; guarded `presenter.ts:53-56` | ⭐ read |
| ⭐ **Exactly ONE production consumer** of the presenter | `apps/mobile/components/active-contribution/ActiveContributionCard.tsx:125` | ⭐ read |
| ⛔ The index row carries ⛔ **NO** `fixedAmount` and ⛔ no amount — ⭐ **but the SQL already selects it** | contract `sahyog-drive.ts` (grepped, absent); ⭐ `public-read.ts:695` `fixedAmount: pools.fixedAmount` | ⭐ read |
| ⛔⛔ **BOTH RUPEE TOTALS ARE QUARANTINED BY NAME ON THE READ PATH** | `public-read.ts:739-743` — *"⛔ Do not widen `SahyogDriveEntry` to carry **either of them, under any name**"*; totals at `:760-761`, where `deliveredTotal` **IS** `amountRaisedInr` | ⭐ read |
| ⛔⛔ The index row's own contract says **"⛔ A count, ⛔ never a sum of amounts"** | `sahyog-drive.ts:149-150` ⚠ was `:133`. ⭐ **Third site: `sahyog-vivran.ts:345-347`** — same sentence, the **drive page** | ⭐ read |
| ⚠ The domain echo is **SHORTER — ⛔ the 2026-09-04 quote was never its text** | `public-read.ts:524` ⚠ was `:481` — *"⛔ A count, ⛔ never a sum, ⛔ never a score."* ⛔ No *"of amounts"*, ⛔ no ordering tail | ⭐ read |
| `/sahyog` is edge-cached **`s-maxage=300`** (browser `max-age=60`) | `sahyog.astro:304` ⚠ was `:295`; the header string is byte-identical | ⭐ read |
| `closedAt` is **nullable** and means *"⛔ no close event yet"* | `sahyog-drive.ts:139-144` ⚠ was `:120-128` | ⭐ read |
| ⚠⛔ **A null date/district ALREADY renders *"Not recorded"* — ⛔ the shipped default, ⛔ not a choice** | `sahyog-render.ts:498-505` — *"the fallback lives HERE, ⛔ not in the template"*; `value.date_unknown` = *"Not recorded"* / *"दर्ज नहीं"*, both locales | ⭐ read |
| ⚠⛔ **Test-pinned copy that goes FALSE the moment AC1 lands** | `sahyog-drive.json` `page.intro` — *"Drives that are still **Live are not listed here**."* / *"जो अभियान अभी जारी हैं वे यहाँ **सूचीबद्ध नहीं** हैं।"*; pinned `sahyog-copy.test.ts:34` | ⭐ read |
| ⛔ Adding a rendered field is a **MATRIX ACT** — `deriveFieldIds` **throws in BOTH directions** | `surface-fields.ts:338` `SAHYOG_DRIVE_ROW_FIELD_IDS` · `:369` `SAHYOG_DRIVE_ROW_SHAPE` · `:59-92` | ⭐ read |
| ⛔⛔ **The Tier-1 allowlist pins (surface, field) PAIRS — ⚠ and forbids its own remedy** | `matrix.ts:398-453`; `:396-397` — *"do NOT 'fix' a failing third entry by appending it here … The gate failing is the gate working."* | ⭐ read |
| ⛔⛔ **C's `revealToPublic` has ⛔ ZERO production readers** — admin write + DB + RLS + CHECK, ⛔ no render | grepped `packages`/`apps`: schema, policy, contract, admin form, API handler ⛔ only. ⇒ **`D4`** | ⭐ read |
| ⭐ C's target resolver — ⛔ **the key path this story consumes, ⛔ never named until now** | `resolveEffectiveDriveTargetInr` (`domain/src/pool/drive-target-policy.ts:169`) · `resolveDriveTargetVisibility` (`:233`) · re-exported `pool/index.ts:53` | ⭐ read |
| ⛔ **⛔ NO formatter produces *"₹19.45 lakh"* or *"16,750"*** | `packages/i18n/src/currency.ts` emits `"₹ 19,45,000"` (space, Indian grouping, ⛔ no word form); ⛔ no shared plain-number formatter; `apps/public/src` has **zero** currency formatting | ⭐ read |
| ⭐ AC7's premise **HOLDS** — the nominee name survived 11b.11 at `tier: public` | `sahyog-vivran.ts:287` + `:383` `.max(2)`; matrix row `public-vs-private-matrix.yaml:970`, exception keyed `2026-09-04-190 cl.2` | ⭐ read |
| ⭐ AC7's `t()`-THROWS correction is **TRUE** | `resolver.ts:39` — `[i18n] missing interpolation param`; pinned `packages/i18n/tests/resolver.test.ts:39-40` | ⭐ read |
| ⛔⛔ **SIX SHIPPED SITES ASSERT THE ⛔ SUPERSEDED METER RULING, ⭐ BY THIS STORY'S NUMBER** | `drive-target.ts:57` + `:75` · `drive-target-ceiling-sync.test.ts:80-83` · `emit-openapi.ts:517-519`, `:2082`, `:2111` · ⛔⛔ **`openapi/v1.yaml:11168`, `:11205`** ⇒ **Trap 9** | ⭐ read |
| ⛔⛔ **`11b-3b` OWNS THE DRIVE-PAGE AMOUNT, AND `D1(c)` REFUSES RE-DERIVING IT** | `11b-3b` **AC3b** (`ready-for-dev`); the refusal is in **code** at `sahyog-vivran-render.ts:40-42` · `surface-fields.ts:431-433` · `[driveToken].astro:36-38`, `:370` ⇒ **Trap 10** | ⭐ read |
| ⛔⛔ **`apps/public` has ⛔ NO `@twt/ui` DEPENDENCY** — ⭐ the fence is a `package.json` fact, ⛔ not prose | `apps/public/package.json` deps = `@twt/contracts` · `@twt/domain` · `@twt/i18n` · `@twt/tokens` · `astro` ⛔ **only** | ⭐ read |
| ⛔⛔ **⛔ NO `2026-09-07` DECISION-LOG ENTRY EXISTS** — ⭐ the head is `2026-09-06-203` | `.decision-log.md` — the four `2026-09-07` hits are ⛔ unrelated (counsel-return dates) ⇒ **AC0(b)** | ⭐ read |
| ⚠⛔ **A THIRD DEFERRAL IS ROUTED HERE BY NAME, AT TASK 3** | `deferred-work.md:8352` — *"a reveal configured for a Pariwar that has ⛔ no target at all … **Trigger:** Story 11b.14 **Task 3**"* | ⭐ read |
| ⚠⛔ **`permissions.ts:1056` IS THE ⛔ WRONG FILE** — ⭐ `contracts`' copy is **38 lines** | real: `packages/domain/src/rbac/permissions.ts:1054` (`manage_drive_target`) · `:1079` (`…_visibility`) · `:650` `PERMISSION_CATALOG_VERSION = 41` | ⭐ read |
| ⭐ **`rosterSize` == `assignedCount` — ⭐ the premise `D7` RESTS ON, ⛔ never stated. ✅ IT HOLDS** | `member_pool_assignments` PK is `(pool_id, member_id)` and is written from the **same** `memberAssignments` `serializePoolSnapshot` receives (`schema/member_pool_assignments.ts:1-18,57`); `rosterSize` is `PoolBindingCandidate.memberIds.length` off that same snapshot (`contribution-binding.ts:388-395,426`) | ⭐ read |
| ⚠ `sahyog-shared.json` holds **TWELVE** keys per locale — ⛔ not *"eleven"*, ⛔ not *"14"* | 3 `stage.*` + 3 `.help` + 2 `stage.explainer.*` + 4 `index_line.*`. ⭐ The **substantive** claim stands: ⛔ **NO headline string exists**, either locale | ⭐ read |
| ⚠ The index **ALREADY** performs up to **50** Tier-1 KMS decrypts per request | `handlers.ts:399` + `:441` — the deceased member's KYC name, bounded by `mapWithConcurrency` | ⭐ read |

## ⛔ THE TEN TRAPS

### Trap 1 — ⛔⛔ THE SHIPPED METER MEASURES THE **WRONG THING** FOR THIS RULING

`pool-progress` — the component `-187` found *"was built to land here"* — fills its bar with
**`confirmedCount / rosterSize`** (`presenter.ts:73-74`): a **participation** ratio. `-191` cl.4
rules the bar fills against a **RUPEE target** (story C's per-Pariwar figure).

⇒ ⛔ **the component does ⛔ NOT have the shape the ruling requires.** ⚠ And its `confirmedCount >
rosterSize` **THROW** (`presenter.ts:60-65`) does ⛔ not translate: `amountRaised > target` is an
**ordinary, happy** state (more members gave than the target assumed), ⛔ not an impossible one.
⇒ **D1**.

⚠⛔ **AND ⛔ THREE MECHANICAL BLOCKS SIT BETWEEN D1(a) AND A GREEN BUILD — ⛔ verified 2026-09-06,
⛔ none of them named at authoring:**

1. ⛔⛔ **THE ANTI-WIDENING TEST REJECTS ⛔ ANY NEW INPUT KEY, ⛔ not only a yellow/pending operand.**
   `packages/ui/tests/pool-progress/presenter.test.ts:157-163` is
   `const INPUT_KEYS: Record<keyof PoolProgressCardInput, true> = { … }` — **five keys** — and
   `:186-188` asserts `Object.keys(INPUT_KEYS).sort()` **equals a hard-coded five-element literal**.
   ⇒ adding `targetInr?: number` — ⭐ **optional or not** — fails the **typecheck** at `:157`
   (missing key), and fixing that fails the **runtime** assertion at `:186`. ⚠ The banned-name loop
   at `:189-191` is only the *secondary* check. ⛔ `view-model.ts:15`'s *"the anti-widening unit test
   rejects it"* is true of **ANY** widening. ⇒ **Task 3 must update BOTH halves and RECORD the
   relaxation as deliberate**, keeping the banned-name loop intact.
2. ⛔ **`rosterSize` IS A REQUIRED OPERAND AND THERE IS ⛔ NO ROSTERLESS INPUT.** `presenter.ts:53-56`
   guards all five unconditionally; a public caller with no roster cannot pass `rosterSize: 0`,
   because any non-zero `confirmedCount` (AC3's 16,750) then **throws** at `:60-65`. ⚠ The
   `rosterSize > 0` branch at `:73-75` guards only divide-by-zero and is ⛔ never reached.
3. ⛔ **`fixedAmount` IS ALSO REQUIRED, AND THERE IS ⛔ NO PRE-DERIVED-AMOUNT INPUT.** `amountRaisedInr`
   is **computed** at `:69` from `confirmedCount × fixedAmount`. ⇒ D1(a) must decide whether the
   public mode takes `fixedAmount` (and derives) or takes an amount (and a new mode).

⭐ **THE ⛔ ONLY PRODUCTION CONSUMER IS `ActiveContributionCard.tsx:125`** — D1's *"member card
UNCHANGED"* is safe, ⚠ but `apps/mobile/tests/unit/self-verify-surface-render.test.ts:129-149` reads
that call site **as a string** and asserts its shape by regex. ⭐ Add it to Task 7's list.

### Trap 2 — ⚠⛔ THE INDEX ROW'S OWN CONTRACT FORBIDS A SUM. ⛔ CHECK WHAT THAT IS BEFORE OVERRIDING IT

`sahyog-drive.ts:149-150` (⚠ **was cited as `:133`; re-anchored 2026-09-06**): *"⛔ A count, ⛔ never a
sum of amounts, and ⛔ never a score: nothing orders by it, and no 'most-supported' view is offered at
any tier **(AC5)**."*

⚠⛔ **READ THE PROVENANCE, ⛔ do not assume either way.** 11b.1's **AC5** — *"remembrance, not
analytics"*, *"this story's load-bearing commitment, per user direction"* — prohibits, in terms:
**leaderboards · rankings · gamification · social-performance metrics · popularity metrics**. ⛔ It
does ⛔ **not** name a sum. ⇒ *"never a sum of amounts"* is the **author's extension** of AC5, adjacent
to the ordering clause that AC5 genuinely supports.

⭐ `-190` cl.6 (**Trustee-ratified**) puts *"₹19.45 lakh"* on the drive headline, and `-189` cl.5
already recorded that this *"puts a RUPEE FIGURE on a public page for the first time … the boundary is
newly crossed and is recorded as such."* ⇒ the Panel has ruled the amount. ⚠ **What is ⛔ NOT ruled is
WHETHER IT GOES ON THE INDEX ROW** — where that sentence lives. ⇒ **D2**.

⚠⛔⛔ **AND THE SENTENCE LIVES AT ⛔ THREE SITES, ⛔ NOT TWO — ⭐ found 2026-09-06:**

| Site | Text | In D2's scope? |
|---|---|---|
| `sahyog-drive.ts:149-150` | the full sentence + the ordering tail | ⭐ **YES** — the index row |
| `public-read.ts:524` | ⚠ **SHORTER** — *"⛔ A count, ⛔ never a sum, ⛔ never a score."* ⛔ no *"of amounts"*, ⛔ no ordering tail | ⭐ **YES** — ⚠ was mis-cited as `:481` **and mis-quoted**; a literal-string edit will ⛔ not find the quoted text |
| ⭐ **`sahyog-vivran.ts:345-347`** | the same sentence, on the **DRIVE PAGE** | ⭐ **YES** — ⛔ D2 rules the amount renders on the drive page **too**, so the amendment reaches here. ⛔ Unnamed at authoring |

⛔⛔ **AND A FOURTH SITE IS ⛔ NOT PROSE — IT IS AN OPERATIVE PROHIBITION ON THE READ PATH.**
`public-read.ts:739-743`:

> *"⭐ THE TARGET IS QUARANTINED HERE AND NOWHERE ELSE. Both totals are whole INR … and BOTH DIE ON
> THIS LINE … ⛔ Do not widen `SahyogDriveEntry` to carry **either of them, under any name**."*

⚠ The two totals are computed at `:760-761`, and **`deliveredTotal = confirmedContributionCount ×
r.fixedAmount` IS `amountRaisedInr`** — ⭐ the identical arithmetic. ⇒ **Task 4's preferred option is
prohibited BY NAME at the exact line it must cross.** ⛔ D2 supersedes it, ⭐ but only if the story
says so: **amend and NAME `:739-743` too**, ⛔ never edit past it silently.
⭐ **Good news for Task 4:** `fixedAmount` is **already selected** at `public-read.ts:695`, so ⛔ no
read-shape change is needed to compute the amount server-side.

⛔ Whatever D2 rules, the surviving half of AC5 is **untouched**: ⛔ nothing orders by the figure, ⛔ no
"most-supported" view, ⛔ no ranking, ⛔ no comparison **between** drives.

### Trap 3 — ⚠⛔ FR-76 SAYS *"NEAR-REAL-TIME"*. THE PAGE IS CACHED FOR **FIVE MINUTES**

`sahyog.astro:304` (⚠ was `:295`) — `public, max-age=60, s-maxage=300`. ⇒ a live drive's meter is up
to **five minutes** stale at every warm PoP, and up to a minute in the browser.

⚠ The house reading of *"near-real-time"* is **polling, ⛔ never a push socket** (8.3 D6; 9.1). ⛔ But
polling ⛔ cannot outrun a shared cache. ⇒ either the figure is accepted as ~5 minutes behind — ⭐ which
*"and counting"* arguably already concedes — or this route's cache policy changes, which is ⛔ **not**
a tuning knob (it is the same class as the rate tier). ⭐ **State the staleness; ⛔ do not silently
shorten the cache.**

### Trap 4 — ⛔ A LIVE DRIVE HAS ⛔ NO CLOSE DATE — ⚠ AND THE FORBIDDEN STRING IS THE SHIPPED DEFAULT

`closedAt` is nullable and means *"⛔ no close event yet"*. ⇒ every `live` row carries `null`, and the
index's **"Closed on"** column has nothing to show for the whole new section.

⛔ Do ⛔ not render *"not recorded"* — that is the **announced-omission** shape AC5 forbids and
`visibleSahyogColumns()` (`sahyog-render.ts:470`) exists to prevent.

⚠⛔⛔ **AND THAT IS ⛔ NOT A HYPOTHETICAL — ⭐ IT IS WHAT SHIPS TODAY, BY DEFAULT.**
`sahyog-render.ts:503-505` already does `valueOf: (row) => row.driveClosedAt ?? labels.dateUnknown`,
and `value.date_unknown` is *"Not recorded"* / *"दर्ज नहीं"* in **both** locales. ⭐ Its own comment:
*"⚠ The 'not recorded' fallback lives **HERE**, ⛔ not in the template."* ⇒ Trap 4 is an **EDIT at a
named site**, ⛔ not merely a decision to record. ⭐ Recommendation unchanged: **the Live section does
⛔ not carry that column at all.**

⚠ **AND ⛔ ONE MORE FIELD HAS ⛔ NO MEANING FOR A LIVE DRIVE.** `SahyogDriveRow.closeOfCycleFraming`
(`surface-fields.ts:~281`) is *"Pool-Reality #2 framing copy. ⛔ Contains NO target, percentage or
shortfall, by construction"* — a **close-of-cycle** sentence on a drive that has ⛔ not closed. ⛔ Its
producer is `fundingOutcome`, which is `null` for a drive with no assigned count and is meaningless
mid-drive. ⇒ **decide it with the date column**, ⛔ do not let it render a closing sentence over a
running drive.

### Trap 5 — ⚠ LISTING A LIVE DRIVE **PUBLISHES ITS ADDRESS**

`-186`: a published link publishes the page's address. `live` drives were the **last** case where the
unguessable address did full work — precisely because ⛔ nothing linked to them.

⭐ **This is ruled and its sting is already drawn:** `-190` cl.1 took the banking coordinates **off**
the public drive page (story **A**), so what a published live address now reaches is the nominee's
name and the drive facts — ⛔ not account numbers. ⚠ ⛔ Do ⛔ not re-open it; ⭐ do **state** it in the
story record, as `-189` cl.1 requires of this whole surface.

⭐⭐ **AND CITE `2026-09-05-200`, ⛔ NOT `-186` ALONE** — a **Trustee ratification landed AFTER this
story's baseline** and answers the reachability question head-on: *"yes, a collecting drive's page
should be reachable by the public"* (**A1**, DR + KB) and *"It doesn't change anything. Phone-app
member should reach the page."* (**A2**). ⭐ Its cl.4 makes the member-app path *"a **RATIFIED
PROPERTY**, ⛔ NOT AN IMPLEMENTATION DETAIL."* ⇒ Trap 5's disposition is **stronger**, ⛔ not weaker.

### Trap 6 — ⛔⛔ WIDENING THE LISTING PREDICATE IS **FIVE** ARTEFACTS — ⛔ TWO OF THEM FAIL **SILENTLY**, AND ONE IS A ROUTING NOTE ADDRESSED TO THIS STORY, **IN CODE**

⚠ The 2026-09-04 AC1 spoke only of `SAHYOG_DRIVE_VISIBLE_POOL_STATES`. ⛔ That is one of five:

1. ⭐ **`SAHYOG_DRIVE_VISIBLE_POOL_STATES`** (`public-read.ts:102`) gains `live`; amend the
   `:97-100` doc-block that calls `live` *"ABSENT deliberately"* — ⭐ **amend and NAME**.
2. ⛔⛔ **`PublicSahyogDriveStatus`** (`sahyog-drive.ts:80`) is `z.enum(['closed','verified'])` and
   must gain `'live'`. ⭐⭐ **ITS DOC-BLOCK AT `:78` IS A ROUTING NOTE TO THIS STORY:** *"⛔ `live` is
   ⛔ **NOT** a member here — the index does ⛔ not list live drives (**Story 11b-14**)."* ⚠ 11b.12's
   own **AC7** left it deliberately (*"⛔ `live` is ⛔ NOT added to the public index enum — ⭐ that is
   **story D**"*), and `epics.md:5136` annotation (vii) says the same.
3. ⭐ **`PUBLIC_STATUS_BY_POOL_STATE`** (`public-read.ts:137-140`) is
   `Record<SahyogDriveVisiblePoolState, SahyogDriveStatus>` — a **TOTAL** function. ⭐ Its own
   `:134-135`: *"widening the visible set without minting a public word **fails to compile**."*
   ⇒ ⭐ **the compile break is the mechanism WORKING** — expect it, ⛔ do not route around it.
4. ⚠⛔ **`sahyog.server.ts:210`** — a **hand-typed literal-set guard** the typecheck ⛔ cannot see:
   `r['status'] === 'closed' || r['status'] === 'verified'`. ⭐ 11b.12's Files table:
   *"miss it and `/sahyog` serves its **OUTAGE** page to everyone."* ⚠ `deferred-work.md` names its
   trigger as *"the next story that touches either public-pages status guard"* — ⭐ **that is D**.
   Pinned end-to-end by `apps/public/tests/sahyog-serves.test.ts:62-75`, derived from `.options`.

⛔⛔ **AND THE RENDER PARTITION IS A FIFTH, AND IT FAILS SILENTLY.** `sahyog-render.ts:341-346`:
`if (item.status === 'verified') archiveRows.push(displayRow); else activeRows.push(displayRow);` —
⭐ its own comment reads *"⛔⛔ **THE PARTITION LITERAL** … Get it wrong and EVERY drive lands in one
section."* ⇒ **with `live` admitted and the partition untouched, every live drive renders inside the
"Closed drives" section** — and `:299`'s ternary
(`row.status === 'verified' ? labels.statusArchive : labels.statusActive`) **labels it "Closed"**.
⚠ ⛔ No test catches this: `sahyog-empty-section.test.ts` asserts the two *existing* sections only.
⇒ Task 5 owns `sections.live`, its label key, its caption and its guard.

### Trap 7 — ⛔⛔ TWO CLASSIFICATION GATES STAND BETWEEN THIS STORY AND ANY NEW RENDERED FIELD — AND ONE FORBIDS ITS OWN REMEDY

⚠ **AC3's `amountRaisedInr` and AC7's nominee name are ⛔ each a MATRIX ACT**, ⛔ not field additions.

- ⭐ **`apps/public/src/lib/surface-fields.ts`** — a new key on `SahyogDriveRow` needs an entry in
  **`SAHYOG_DRIVE_ROW_FIELD_IDS`** (`:338`) **and** in **`SAHYOG_DRIVE_ROW_SHAPE`** (`:369`).
  ⭐ `deriveFieldIds` (`:59-92`) **throws in BOTH directions** — a model key with no mapping, or a
  mapping with no model key, fails the build. Its own doc: *"⭐ That is the mechanism WORKING, ⛔ not
  an obstacle to route around."*
- ⛔⛔ **`packages/contracts/src/public-pages/matrix.ts:398-453` — `RULED_TIER1_PUBLIC_EXCEPTIONS`.**
  ⚠ It pins **(surface, field) PAIRS**. The nominee name is allowlisted **only** as
  `sahyog-vivran.nominee_account_holder_name`; ⛔ `sahyog-drive.nominee_account_holder_name` is
  **NOT** on it, so the refinement fails the matrix parse.
  ⚠⛔⛔ **AND THE FILE PRE-EMPTIVELY FORBIDS THE OBVIOUS FIX**, at `:396-397`:
  > *"⛔ ADDING TO THIS LIST IS A RULING, NEVER A CODE CHANGE. Each entry cites the decision that
  > authorised it … ⚠ And do NOT 'fix' a failing third entry by appending it here — that inverts the
  > control. **The gate failing is the gate working.**"*
  ⇒ ⭐ **this is why AC7(a)'s decision-log entry comes FIRST**: the entry supplies the decision id the
  map row must cite. ⛔ A dev who appends without one has done exactly what the file forbids
  ([[project_helpdesk_default_policy_version_trap]] — a gate whose prescribed remedy is unsafe).

### Trap 8 — ⚠⛔ SHIPPED, TEST-PINNED COPY GOES **FALSE** THE MOMENT AC1 LANDS

`sahyog-drive.json` `page.intro`, **both locales**, ends:
*"Drives that are still **Live are not listed here**."* / *"जो अभियान अभी जारी हैं वे यहाँ
**सूचीबद्ध नहीं** हैं।"* — ⛔ pinned by `apps/public/tests/sahyog-copy.test.ts:34`.

⇒ AC1 makes a **Trustee-visible public sentence** untrue. ⭐ Task 5 owns rewriting it in **both**
locales. ⚠ **And a third section needs `section.*.title` + `table.caption.*`** — ⛔ but
`sahyog-drive.json`'s own `$comment` forbids re-adding a stage **NAME** to that file (*"two sources
is exactly how 'Active' came to mean two different things"*, `-193` cl.3). ⇒ the Live section's
heading must **compose** B's `sahyog-shared:stage.live` with a section noun, ⛔ never restate the word.

### Trap 9 — ⛔⛔ SIX SHIPPED SITES ASSERT THE **SUPERSEDED** METER RULING, ⭐ BY THIS STORY'S NUMBER — AND ⛔ ONE OF THEM IS THE **COMMITTED PUBLIC API SPEC**

⚠ Story **C** shipped, `done` and merged, while `D1(a)` still ruled a **rupee** denominator. ⭐ It wrote
that ruling into its code **naming this story**, ⛔ so the 2026-09-07 supersession leaves six live
sites asserting something false about **11b.14** specifically:

| Site | What it says today | Why it is now FALSE |
|---|---|---|
| `packages/contracts/src/drive-target/drive-target.ts:57` | *"Story 11b.14's meter is `amountRaisedInr / target`, so a **₹0** target is a **DIVISION BY ZERO**"* | ⛔ the meter is `confirmedCount ÷ rosterSize` and ⛔ **never divides by the target** |
| `drive-target.ts:75` | *"`configured: false` … which Story 11b.14's ruling [renders as ⛔ no bar]"* | ⛔ the bar **always renders** (`D1`'s successor) |
| `packages/contracts/tests/drive-target-ceiling-sync.test.ts:80-83` | a **TEST NAME + comment**: *"⛔ REFUSES 0 — a division by zero **for the meter**"* | ⭐ the **assertion** stays correct (`.positive()` is right); ⛔ its **stated ground** is gone |
| `packages/contracts/scripts/emit-openapi.ts:517-519` | *"Story 11b.14's meter divides by it"* | ⛔ it does not |
| `emit-openapi.ts:2082`, `:2111` | *"which Story 11b.14 renders as NO progress bar at all"* · *"(Story 11b.14 divides by it …)"* | ⛔ both false |
| ⛔⛔ **`openapi/v1.yaml:11168`, `:11205`** | ⭐ **the COMMITTED, CLIENT-FACING SPEC**, carrying both sentences verbatim | ⛔ false, ⭐ and **published** |

⚠⛔⛔ **AND `v1.yaml:11205` CARRIES A THIRD SUPERSEDED STATEMENT** — *"the **SAME** target for every
drive in the Pariwar (Decision `2026-09-04-189` cl.2(d))"*. ⭐ `D7` superseded cl.2(d) **as to the
VALUE** on 2026-09-07: लक्ष्य is now **per-drive** (`assignedCount × fixedAmount`).

⭐⭐ **THE SPEC IS GENERATED, ⛔ NOT HAND-EDITED.** `emit-openapi.ts` is the source and
`packages/contracts/scripts/check-openapi-determinism.ts` pins the pair ⇒ ⭐ **amend the emitter, then
REGENERATE `v1.yaml`**; ⛔ never edit the YAML directly, ⛔ never leave the two out of step.

⚠⛔ **AND `AC6` — *"⛔ Nothing else moves"* — WOULD FORBID ALL SIX.** ⇒ ⭐ **AC6 is amended and NAMED**
(see AC6), ⛔ not read around. ⇒ **Task 6 owns them.** ⭐ `11b-13` is ⛔ **NOT** amended
retrospectively and stays `done` — ⛔ it was ⛔ not wrong when it shipped; ⭐ this is a **supersession**,
⛔ never a defect (the `670750c5` boundary, applied a second time).

### Trap 10 — ⛔⛔ `11b-3b` OWNS THE DRIVE-PAGE AMOUNT BY A **PRIOR RULING**, AND `D1(c)` **REFUSES** WHAT TASK 4 REACHES FOR

⚠⛔ **⛔ THIS STORY NAMED `11b-3b` ⛔ ZERO TIMES ACROSS FIVE DRAFTS.** ⭐ It is
`11b-3b-sahyog-vivran-named-identity-render-layer`, **`ready-for-dev`** — ⛔ authored, ⛔ **not built**.

⭐ **`D1(b)`** (`2026-09-02-176`, on Story 11b.3) **MOVED the rupee amount to `11b-3b`**, whose **AC3b**
rules the figure is `derivePoolProgressCardViewModel(...).amountRaisedInr` consumed **UNCHANGED**, and
lifts the `@twt/ui` fence **there**. ⛔⛔ **And `D1(c)` is REFUSED, in code, at four sites:**

> *"⛔⛔ `confirmedCount × fixedAmount` written anywhere in this diff is **D1(c)**, which is
> **REFUSED** — ⛔ it forks the canonical definition of a money figure into a second site."*
> — and, widened: *"⭐ a second multiplication **anywhere in this app** is the defect"*
> (`surface-fields.ts:431-433`; also `sahyog-vivran-render.ts:40-42`, `[driveToken].astro:36-38`, `:370`)

⚠⛔ **THREE CONSEQUENCES, ⛔ none of them optional:**

1. ⛔⛔ **`D2`'s DRIVE-PAGE HALF IS ⛔ NOT THIS STORY'S TO BUILD.** `D2` rules the amount renders on
   **BOTH** surfaces; ⭐ the **index** row is D's, ⛔ **the drive page is `11b-3b`'s**, by a ruling
   three days older. ⇒ ⭐ **Task 6 still AMENDS the `sahyog-vivran.ts:346-347` sentence** (the
   amendment is D2's and reaches every site), ⛔ but **Task 4/5 render ⛔ NOTHING on the drive page** —
   ⭐ **DEFERRED TO `11b-3b`**, a story key that **exists** in `sprint-status.yaml`
   ([[project_r7_fact_producer_unbuilt]]). ⚠ `sahyog-vivran.ts:352` already says so:
   *"at **11b.3b** this page will read 'N confirmed' beside FEWER than N named"*.
2. ⚠⛔ **THE INDEX AMOUNT IS ⛔ NOT A SECOND MULTIPLICATION — ⭐ SAY SO, ⛔ do not let a dev discover
   `D1(c)` mid-diff and stop.** ⭐ `public-read.ts:761` **already computes** `deliveredTotal =
   confirmedContributionCount × r.fixedAmount` for `classifyCycleOutcome`. ⇒ ⭐ **RETURN THAT VALUE**;
   ⛔ do ⛔ **not** write a new `× fixedAmount` anywhere, and ⛔ **never** in `apps/public`, where the
   refusal is scoped *"anywhere in this app"*.
3. ⛔⛔ **`apps/public` CANNOT CONSUME THE CANONICAL PRODUCER — ⭐ the fence is a `package.json`
   FACT.** Its deps are `@twt/contracts` · `@twt/domain` · `@twt/i18n` · `@twt/tokens` · `astro`,
   ⛔ **no `@twt/ui`**. ⇒ ⛔ lifting it is **`11b-3b`'s act**, ⛔ not D's (AC6).

⚠⛔⛔ **AND `11b-3b` HAS ALREADY RECORDED THE PERCENTAGE AS ⛔ UNAUTHORISED.** Its AC3b:
*"⛔⛔ **ONLY `amountRaisedInr` IS AUTHORISED.** The presenter also emits **`confirmedPercentage`**,
`isComplete`, `meterFillTokenRole` … ⛔ **not** authorised by `D1(b)` … ⛔ **It needs its own
decision**."* ⇒ ⚠ **AC2 ships a server-computed `confirmedPercentage` on the public wire.** ⭐ On the
**INDEX** that is squarely `-189` cl.2(b)'s ratified bar and is ⛔ not in `11b-3b`'s scope — ⭐ but the
two stories now hold **opposite postures on adjacent contracts**, and ⛔ neither knew of the other.
⇒ ⭐ **RECORD IT** in the story and in `11b-3b`'s Task 0 annotation; ⛔ do ⛔ not silently diverge.

---

## Acceptance Criteria

### AC0 — Governance first
Task 0 writes the `epics.md` annotation — ⭐ **including that FR-76 is now RESTORED and that
`epics.md:4872`'s AC parenthetical (*"currently-live pools (closed but not yet settled)"*) is
**SUPERSEDED** by `-189` cl.2** — flips the sprint row, and lands in a `governance:` commit before any
code.

⚠⛔ **RE-ANCHORED 2026-09-06: the parenthetical is at `:4872`, ⛔ not `:4865`.** Three Task-0
annotation blocks (11b.11 · 11b.12 · 11b.13, 52 lines) landed above it after this story's baseline;
`:4865` is now a blank line inside the same AC block. ⚠ **The sprint row's own comment carries the
same stale `:4865`** — ⭐ fix both. ⭐ FR-76 itself is verified unmoved at **`epics.md:160`**, and
⭐ 11b.14 is still **ABSENT** from Epic 11b's story list (it appears only *inside* those three
annotation blocks, at `:5150` / `:5168` / `:5172`).

**And** ⭐ Task 0 clears the **discharged** *"BLOCKED ON B AND C"* text from the sprint row.

⚠⛔⛔ **AND THE SPRINT ROW CARRIES FOUR MORE STALE STATEMENTS, ⛔ NOT ONE — ⭐ verified 2026-09-07.**
⭐ Its comment block still publishes, as current: **(i)** *"⛔⛔ **BLOCKED ON B (11b-12) AND C
(11b-13)**"* — ⛔ discharged; **(ii)** `epics.md:4865` — ⛔ re-anchored to **`:4872`**; **(iii)** *"✅
**D1 + D2 BOTH RULED** ⇒ ⛔ **ZERO open decisions**"* together with D1's *"`pool-progress` gains an
**OPTIONAL rupee denominator**"* and *"⭐⭐ **⛔ NO TARGET ⇒ ⛔ NO BAR** — headline figures only"* —
⛔ **both SUPERSEDED 2026-09-07**; **(iv)** D2's anchors *"`sahyog-drive.ts:133` + `public-read.ts:481`"*
— ⛔ **both wrong**, and `:481`'s quoted wording was **never** that file's text.
⇒ ⭐ **Task 0 amends all four, ⛔ and NAMES each prior text**, ⛔ never overwrites
([[feedback_supersede_never_reinterpret]]).

### ⛔⛔ AC0(b) — THE 2026-09-07 RULINGS EXIST IN ⛔ **NO** DECISION-LOG ENTRY

⚠⛔ **⛔ VERIFIED, ⛔ not assumed:** `.decision-log.md`'s head is **`2026-09-06-203`**, and a repo-wide
scan returns **⛔ no `2026-09-07` decision** (its four `2026-09-07` hits are unrelated counsel-return
dates). ⇒ ⭐ **five days of Panel rulings live ⛔ ONLY in this story file and the sprint ledger.**

**Then** ⛔ **a `.decision-log.md` entry is written in Task 0's `governance:` commit**, recording —
⛔ each with the **prior text NAMED** — that:

- ⛔ **`2026-09-04-191` cl.4** (*Trustee-ratified*: *"THE PROGRESS BAR FILLS AGAINST A **RUPEE**
  TARGET"*) is **SUPERSEDED**: the bar measures **contributors** (`D1` / `D3`)
- ⛔ **`-189` cl.2(d)** (*"Superadmin-settable, **PER-PARIWAR** … the **SAME** target for every
  drive"*) is **SUPERSEDED as to the VALUE**; ⭐ its *"enable switch"* half **survives** (`D7`)
- ⛔ **`-190` cl.7(a)** (*"the **PARIWAR ADMIN** sets the target, from day 1"*) is **SUPERSEDED** —
  ⭐ there is ⛔ **no setter** (`D7`)
- ⭐ **`-190` cl.7(b) and cl.7(c) STAND**, ⛔ undisturbed — ⭐ the ruling replaced the value's
  **SOURCE**, ⛔ never the **visibility rule**

**And** ⚠ **`-203` cites `-191` cl.4 as what it implements** ⇒ ⛔ it now rests, in part, on a
superseded clause and carries ⛔ **no forward pointer**. ⭐ The new entry supplies one.
**And** ⛔ ⛔ **no code lands before it** — ⭐ the same discipline **AC7(a)** already imposes on the
matrix row, applied to the ruling that reshaped the whole story
([[feedback_governance_commits_precede_implementation]]).

### AC1 — `live` drives are LISTED
`SAHYOG_DRIVE_VISIBLE_POOL_STATES` gains `live`; the index renders a **Live** section using story B's
vocabulary (`sahyog-shared:stage.live`, ⭐ shipped in both locales); the three sections keep the
existing `.length > 0` suppression pattern.
**And** ⛔ `spawned` remains excluded, ⛔ unchanged.
**And** ⚠⛔ **ALL FIVE ARTEFACTS OF TRAP 6 MOVE TOGETHER** — the predicate (`public-read.ts:102`), the
**wire enum** (`sahyog-drive.ts:80`), the **total map** (`public-read.ts:137-140`, ⭐ where the
compile break is expected), the **`.server.ts` literal-set guard** (`:210`, ⛔ invisible to the
typecheck), and the **render partition + label ternary** (`sahyog-render.ts:341-346`, `:299`).
⛔ Widening the predicate alone renders every live drive **inside "Closed drives", labelled "Closed"**.

⚠⛔ **CLARIFYING THE 2026-09-04 GUARD CLAUSE, WHICH READ AS ITS OWN OPPOSITE.** It said *"⛔ do ⛔ not
add another guard"*. ⭐ That means **ONE guard per section, ⛔ never two guards on one section** — the
property `sahyog-empty-section.test.ts:135-139` pins (`toHaveLength(2)` on each split = exactly one
occurrence each). ⛔ It does ⛔ **NOT** forbid the Live section's own `sections.live.length > 0`, which
AC1 **requires**. ⚠ And the third `.length > 0` at `sahyog.astro:602` is **pagination links** — ⛔ not
a section guard, ⛔ do not count it.

### AC2 — Each drive carries a PROGRESS METER
✅⭐⭐ **THE DENOMINATOR IS THE ROSTER, ⛔ NOT THE RUPEE TARGET — DR + KB, 2026-09-07.** *"Progress bar
should show the % of contributor already contributed in that pool."* ⇒ **`confirmedCount ÷
rosterSize`**, ⭐ which is **exactly what `pool-progress` ships today** — ⛔ no component change.
⇒ ⛔ **`2026-09-04-191` cl.4 is SUPERSEDED** (it ruled a rupee target); ⭐ `-190` cl.6's
**participation-first** headline is ⛔ undisturbed. ⇒ ⭐⭐ **`D3` is CLOSED by construction.**
⛔ The wire carries the **percentage only**, ⛔ never `rosterSize`.

✅⭐⭐ **AND लक्ष्य IS THE DERIVED TOTAL — DR + KB, 2026-09-07: *"Use the derived total."*** ⇒
**`assignedCount × pools.fixed_amount`**, ⛔ never a typed figure. ⇒ ⛔ **`-189` cl.2(d)** (per-Pariwar,
same for every drive) and **`-190` cl.7(a)** (the Pariwar Admin sets it) are **SUPERSEDED**; ⭐ cl.7(b)
and **cl.7(c) STAND** — the figure is still gated on `reveal_to_public`, `super_admin`-only,
**default OFF** ⇒ ⛔ nothing renders at launch. ⭐ **`D7` is dissolved by identity.**
**And** ⚠ a **zero-assignee** pool renders ⛔ **NO लक्ष्य** — ⭐ silence, ⛔ never `₹0` (the guard the read
path already applies to `fundingOutcome` at `public-read.ts:757`).
**And** ⛔ ⛔ **no new admin surface, ⛔ no write path, ⛔ no migration** — ⭐ the figure is a read-time
product of two values **already selected on this query** (`assignedCount` `:703`, `fixedAmount` `:695`).

Per `-189` cl.2(b) and D1's shape. **And** ⛔ **THE TARGET IS ⛔ NOT DISPLAYED** (`-190` cl.7(b)) —
⛔ no number, ⛔ no "of ₹X", ⛔ no percentage label that lets it be inferred by arithmetic.
**And** where story C's target is **unset** — the default for every Pariwar — the meter renders per
D1's fallback, ⛔ never a guessed denominator
**And** ⭐ where story C's target is **set**, it is consumed **SERVER-SIDE ONLY** — ⛔ the value never
reaches a response body (C's **AC6**)
**And** ⚠⛔ **`D3` IS ANSWERED BEFORE THE METER IS WIRED** (below) — ⛔ not after.
**And** ⚠⛔⛔ **`D6` IS ANSWERED BEFORE THE METER IS WIRED** — ⭐ the shipped meter's own label,
rendered directly above the bar, is *"{confirmed} of **{total}** contributions confirmed"*: ⛔ **it
names its denominator.** ⇒ under `D1(a)` that `{total}` **is the target**, printed, in both locales.
⚠ This AC's ban reads *"no percentage label that lets it be **inferred by arithmetic**"* — ⛔ the
shipped label needs ⛔ no arithmetic. ⇒ **see `D6`.**
**And** ⚠⛔⛔ **`D4` IS ANSWERED BEFORE THE METER IS WIRED** — ⭐ **this AC quotes ⛔ HALF of
`-190` cl.7.** cl.7(b) makes the target invisible **by default**; **cl.7(c)** rules *"⭐ **ONLY A
SUPERADMIN may make it visible**, and **separately for member and for public**"* — and `-196` cl.8
names **this story** as the target's *"first consumer, **server-side**"*. ⇒ **as written, AC2 forbids
the render cl.7(c) exists to authorise.** ⛔ Not decided here. ⇒ **see `D4`.**

✅⭐⭐ **ALL THREE ARE ⛔ NO LONGER OPEN — RESOLVED 2026-09-07 (DR + KB); ⭐ the clauses above stand as
the RECORD.** ⭐ **`D3`** closed by construction · ⭐ **`D4`** ruled (build the reveal here, gated,
default OFF) · ⭐ **`D6`** ruled (the `{total}` label is **REMOVED**; the bar is `aria-hidden` and the
ruled sentence beneath carries the meaning). ⇒ ⛔ **Task 3 is ⛔ NOT blocked.**

⚠⛔⛔ **AND ONE POSTURE THIS AC NOW HOLDS THAT A SIBLING HAS RECORDED AS ⛔ UNAUTHORISED — ⭐ stated,
⛔ not slid past (Trap 10).** This AC ships a **server-computed `confirmedPercentage`** on the public
wire. ⭐ On the **INDEX** that is `-189` **cl.2(b)**'s ratified bar and is ⛔ outside `11b-3b`'s scope.
⚠ ⛔ But `11b-3b` **AC3b** records, for the **drive page**: *"⛔⛔ **ONLY `amountRaisedInr` IS
AUTHORISED** … the presenter also emits **`confirmedPercentage`** … ⛔ **not** authorised by `D1(b)`
… ⛔ **It needs its own decision**."* ⇒ ⭐ **the two stories hold opposite postures on adjacent
contracts and ⛔ neither knew of the other.** ⛔ D does ⛔ **not** decide `11b-3b`'s question; ⭐ it
**records** the divergence here and in `11b-3b`'s Task 0 annotation.
**And** ⭐ **the percentage is computed from `assignedCount`** (`public-read.ts:703`), ⛔ never from a
`rosterSize` the public read does not carry — ⭐ and the two are the **same number** (see AC2's
identity note under `D7`).

#### ✅✅ D3 — **CLOSED BY CONSTRUCTION, 2026-09-07 (DR + KB).** ⛔ Not mitigated — ⭐ the channel no longer exists

> ✅⭐⭐ **THE PANEL'S ANSWER:** *"Progress bar should show the % of contributor already contributed in
> that pool."* ⇒ the bar's width is **`confirmedCount ÷ rosterSize`**. ⇒ dividing the published amount
> by the published fill now returns the **ROSTER SIZE**, ⛔ **not the rupee target**. ⇒ ⭐⭐ **the hidden
> figure is ⛔ no longer derivable from the page at all.** ⛔ No quantising, ⛔ no banding, ⛔ no
> accept-and-record — ⭐ all three options are **moot**.
> ⚠ **Consequence, recorded ⛔ not asked:** a participation percentage ⛔ cannot be shown without the
> **roster size** becoming derivable — ⭐ inherent to the ruling. ⛔ Build decision: **the wire carries
> the PERCENTAGE only**, ⛔ never `rosterSize`, computed server-side (minimum disclosure).
> ⛔ 11b.1 AC5 is untouched — ⛔ nothing orders by it.

#### ⏳⚠⛔ D3 — the escalation record (superseded by the answer above)

> ⏳⭐ **ESCALATED, ⛔ NOT RULED.** ⇒ routing note **§15**. ⭐ Routed to BigDev from Story C on
> 2026-09-06; ⭐ BigDev escalates it now that the Panel is available.
> ⚠⛔ **AND THE 2026-09-07 RULINGS DO ⛔ NOT CLOSE IT — ⭐ computed, ⛔ not assumed.** Against a hidden
> ₹50 lakh target with the bar drawn to the nearest whole percent, a reader recovers it to
> **± 17.1%** at 3% fill · **± 3.0%** at 17% · **± 1.3%** at 39% · **± 0.6%** at 90% ⇒ ⭐⭐ **it
> SHARPENS as the drive fills.** ⛔⛔ **And the cut-off ruling does ⛔ NOT mitigate it:** writing
> *"₹19.45 lakh"* instead of exact rupees moves the band by **< 1/1000** ⇒ ⭐ **the band is set by the
> BAR's rounding, ⛔ never the amount's** — ⇒ ⛔ coarsening the money is ⛔ not a lever, ⭐ only the bar is.
> ⭐ Interlock: where `revealToPublic` is ON for a Pariwar, ⛔ nothing is hidden and `D3` does ⛔ not
> arise for it.

#### ⚠⛔ D3 — the original record, **OPEN, ROUTED IN FROM STORY C 2026-09-06.**

⭐ **The channel.** This AC's ban is on a *"percentage **label** that lets it be inferred by
arithmetic"*. ⛔ **The bar's own GEOMETRY is that percentage** — `pool-progress`'s view model exposes
`confirmedPercentage` as an integer 0–100, and D1 makes its denominator C's target. ⚠ **AC3 publishes
`amountRaisedInr`.** ⇒ any reader computes

> `target ≈ amountRaisedInr ÷ (confirmedPercentage ÷ 100)`

to within the rounding band, **from two figures this story publishes on purpose**.

⛔⛔ **AND THE TESTS ARE BLIND TO IT BY CONSTRUCTION.** This story's Task 7 asserts *"the target is
⛔ NOWHERE in any response"*; C's **AC6** asserts the same. ⭐ Both are **TOKEN** assertions and both
**PASS** — while the hidden figure is publicly derivable. ⚠ ⛔ A green scan proves nothing here
([[feedback_gate_scope_semantic_coverage]]).

⚠ ⭐ **It is a consequence of a RATIFIED COMBINATION, ⛔ not a defect in any one ruling.** `-189`
cl.2(b) ruled the bar, cl.2(c) + `-190` cl.7(b) hid the target, `-190` cl.6 published the amount —
⛔ the Panel ruled them together. ⇒ ⛔ **do ⛔ not re-litigate any of the three.**

**The three options, ⛔ none pre-ruled:**

- **(i) QUANTIZE / BAND the rendered fill** so the divisor is ⛔ not recoverable (coarse buckets, or a
  qualitative band). ⭐ Keeps the ratified bar; ⚠ costs fidelity, and the banding rule becomes copy.
- **(ii) ACCEPT and RECORD** it as a ratified consequence, with a stated re-examination trigger.
  ⭐ Zero build; ⚠ it makes C's reveal switches **decorative on the public axis** — ⛔ say so out loud
  if this is chosen, ⛔ never silently.
- **(iii) ESCALATE** to the Panel as a disclosure the combination produces and that they have ⛔ never
  been shown as a single question.

⚠⛔ **WHATEVER IS CHOSEN, C's AC3 REVEAL SWITCHES ARE ⛔ NOT THE ANSWER** — they gate the **NUMBER**,
and this channel ⛔ never carries the number.

### AC3 — The headline is PARTICIPATION-FIRST, and it is the ruled sentence
`-190` cl.6, option (B): *"16,750 members have stood with this family — ₹19.45 lakh, and counting"*, in
both locales, from story B's shared copy where the stage words appear.

⚠⛔⛔ **⛔ THAT SENTENCE IS ⛔ NOT THE ONE TO BUILD — ⭐ SUPERSEDED 2026-09-07, ⛔ kept as the record.**
⭐ The Panel **gave the wording**, in **both** languages, at `D5` — ⛔ and this AC's line is a **THIRD**
variant, differing from both. ⇒ ⭐⭐ **`D5`'s pair is the ⛔ ONLY normative text**; ⛔ this line is
historical, and ⛔ **`D6`'s** lakh-form variant is the ⛔ open **follow-up (1)**, ⛔ not a rival.
⚠ ⛔ Building from **this** line ships a sentence the Panel replaced
([[feedback_spec_edits_must_propagate_to_tasks]]).

✅⭐⭐ **AND IT IS THE ⛔ LIVE-ROW SENTENCE ⛔ ONLY — RESOLVED 2026-09-07, see `D5`.**
⭐ **Live** rows take this headline (`-190` cl.6, adopting the wording delegated at `-189` **cl.2(e)**,
inside *"A COLLECTING DRIVE IS LISTED"*). ⭐ **Closed** and **Verified** rows take
`sahyog-shared:index_line.*` (Trustee-ratified 2026-09-05, against an index that listed
`closed` + `settled` **only**). ⇒ ⛔ **AC7's `index_line.*` render is ⛔ NOT a Live-row render** —
⚠ and cl.6's sentence has ⛔ **no `{nominee_name}` slot**, so *"does a Live row carry the nominee name,
and where?"* is an **open consequence** recorded at `D5`. ⛔ Do ⛔ not assume either way.

⚠⛔⛔ **AND THE STRING ITSELF STILL DOES ⛔ NOT EXIST — ⭐ VERIFIED 2026-09-06. ⇒ `D5`, OPEN. ⛔ DO ⛔ NOT MINT ONE.**
`sahyog-shared.json` holds **eleven** keys: three stage words, three `.help`, two explainer, and the
four `index_line.*`. ⛔ **No participation headline of any shape**, and `"and counting"` / `"lakh"`
appear **⛔ NOWHERE** in `packages/i18n/locales/`. ⚠ Following this AC literally means **D mints its
own** — ⭐ recreating the exact two-source defect `-193` cl.3 exists to close, on a **Trustee-ratified
line**. ⭐ 11b.12's own AC9 predicted this failure in terms. ⇒ **see `D5`.**

⚠ **AND THE FIGURES ARE ⛔ NOT A CONSTRAINT.** `-190` cl.6 says so itself, immediately under the
sentence: *"⚠ The Panel's earlier illustrative figures are ⛔ **not** a constraint: 'ignore the
arithmetic in example, math was not done properly.'"* (restated by `-199`). ⇒ *"16,750 … ₹19.45 lakh"*
is **the TEMPLATE**, ⛔ never the numbers.

⚠⛔ **AND ⛔ NO FORMATTER PRODUCES EITHER FIGURE.** `packages/i18n/src/currency.ts` `formatCurrency`
emits `"₹ 19,45,000"` — ⭐ Indian grouping, ⛔ a space after `₹`, ⛔ **no word form**; *"lakh"* appears
only in its comments. There is ⛔ no shared plain-number formatter (`number.ts` exports only
`toHindiNumeral` / `toGregorianNumeral`), and `apps/public/src` performs **zero** currency formatting
today. ⭐⭐ **AND THE HINDI ARM IS A TRAP:** `currency.ts:10-15` records the **amendment-A2** contract
— money is **OPERATIONAL** data and renders **LATIN**, so a Hindi surface calls
`formatCurrency(amount, 'en')`; the `'hi'` arm *"exists only for the narrow ceremonial-prose case"*.
⚠ ⛔ A dev will reach for it because this line reads as prose. ⇒ **the Hindi headline takes LATIN
numerals**, and rounding to *"19.45 lakh"* is a **decision nobody has ruled** — ⭐ and it feeds
**`D3` option (i)**, because a coarsened amount changes what the division recovers.
**And** the two figures are **internally consistent** — `amountRaisedInr = confirmedCount ×
fixedAmount` by ruled identity (9.12 D3) ⇒ ⛔ the member count beside the amount is the **confirmed
contributor count**, ⛔ never the roster.
**And** ⛔ ⛔ **NO written pitch** (`-190` cl.8): ⛔ no sentence about what a member pays or what a family
receives, ⛔ no projection, ⛔ no "coverage". ⭐ **The arithmetic is SHOWN, ⛔ never ASSERTED.**

### AC4 — The staleness is STATED
Per Trap 3, the story record states how far behind the figure can be, and ⛔ the cache policy is
**unchanged** by this story.

### AC5 — 11b.1's AC5 survives
⛔ Nothing orders by the amount or the count · ⛔ no "most-supported" view · ⛔ no ranking · ⛔ no
comparison **between** drives · ⛔ no badge, streak or achievement.
**And** ⭐ **⛔ no comparison-to-target framing** (7.8 Pool-Reality #2) — ⭐ which is exactly what
`-189` cl.2(c)'s hidden target delivers, and AC2 pins.

### AC6 — ⛔ Nothing else moves
⛔ No stage word invented here (**B**) · ⛔ no target authority (**C**) · ⛔ no member surface (**E/F**) ·
⛔ no rate tier · ⛔ no cache policy · ⛔ no `spawned`.

⚠⛔ **AMENDED 2026-09-05 — THE *"⛔ no bank field"* CLAUSE IS NARROWED, ⛔ not deleted.** ⭐ It used to
read *"⛔ No bank field (**A**)"*. **AC7** now orders **exactly one** — the **nominee name**, on the
Panel's ruling of 2026-09-05. ⇒ the clause is restated with the exception **named**:

> ⛔ **NO nominee-bank value crosses EXCEPT the ruled `nominee_account_holder_name` (AC7).**
> ⛔ No account number, ⛔ no last-4, ⛔ no IFSC, ⛔ no VPA, ⛔ no bank, ⛔ no branch — ⭐ keys **ABSENT**,
> ⛔ never `null`.

⚠⛔⛔ **AMENDED AGAIN 2026-09-07 — ⭐ *"⛔ Nothing else moves"* WOULD FORBID THE SIX SITES TRAP 9 FOUND.**
⭐ Those sites assert a **superseded ruling about THIS STORY, by number**, and ⛔ one is the committed
`openapi/v1.yaml`. ⛔ Leaving them is ⛔ not neutrality — it publishes a false statement about D.
⇒ the clause is restated with the exception **named**:

> ⛔ **NOTHING ELSE MOVES, EXCEPT the SIX sites that name Story 11b.14 and describe a ruling that
> ⛔ no longer holds** (Trap 9; **Task 6**). ⭐ Those are **amended and NAMED**, ⛔ never deleted.
> ⛔ ⛔ **NO behaviour changes with them** — ⭐ `.positive()` **stays**, the ceiling stays, the
> `configured` flag stays; ⛔ **only the stated GROUND moves.**
> ⛔ **AND `11b-13` IS ⛔ NOT AMENDED RETROSPECTIVELY** and stays `done` — ⛔ it was ⛔ not wrong when
> it shipped ⇒ ⭐ a **SUPERSESSION**, ⛔ never a defect (`670750c5`'s boundary, applied twice).

⚠⛔ **AND ONE THING AC6 NOW EXPLICITLY WITHHOLDS (Trap 10):** ⛔ **⛔ NO drive-page render.**
⭐ `D2` rules the amount onto **both** surfaces, ⛔ but the **drive page belongs to `11b-3b`** by
`D1(b)` (`2026-09-02-176`) ⇒ ⭐ **DEFERRED TO `11b-3b`** — a story key that **exists** in
`sprint-status.yaml`. ⛔ D amends the drive page's *prose* (Task 6) and renders ⛔ nothing there.
⛔ **And D does ⛔ not lift the `@twt/ui` fence** — ⭐ that is `11b-3b`'s act.

⭐ Recorded as an amendment with its previous text, ⛔ not silently overwritten
([[feedback_supersede_never_reinterpret]]) — ⚠ and because an AC that **forbids** what another AC
**orders** ships the contradiction ([[feedback_spec_edits_must_propagate_to_tasks]]).

### AC7 — ⭐⭐ THE NOMINEE NAME REACHES THE INDEX — **Trustee-ratified 2026-09-05 (DR + KB)**

> ⭐⛔ **ADDED TO THIS STORY BY BigDev, 2026-09-05**, on the Panel's ruling *"add the nominee name on
> the index"* (Story 11b.12 **D2**, note §10.2 ruling 2). ⛔ It is ⛔ **NOT** 11b.12's — that story's
> **AC7** forbids touching any field tier, listing predicate or wire shape. ⭐ It lands **here**
> because D already extends the index wire, the read and the matrix.

**Given** the Panel was shown the **bulk-harvest** property and **ACCEPTED it** (note §9.4)
**Then** the public index row carries the **nominee name** — the value already at `tier: public` on
the drive page as `nomineeBankAccounts[].accountHolderName` (`-190` cl.2)
**And** it renders under the ruled public label **"Nominee Name"** — ⛔ *"Account holder"* may ⛔ **not**
be used (`-190` cl.2)
**And** ⭐ **FULL name form** — `-190` cl.2 ruled the LABEL and ⛔ not the FORM; the Panel ruled the
**form** on 2026-09-05 ⇒ ⭐ `deferred-work.md` **(h) `D-nominee-name-form`** is **CLOSED BY RULING**
**And** ⛔ the index line's `{nominee_name}` token (11b.12's ratified copy) is **rendered** by this
story — ⭐ 11b.12 **authored** it, ⛔ left it dark, exactly as it did `{amount}`
**And** ⚠ an **absent** nominee name **drops its clause** — the Panel's *"omit the clause"* rule

> ✅⭐⭐ **11b.12 HAS SHIPPED THE COPY. THE KEY PATHS, WRITTEN IN BY NAME (11b.12 Task 2b, 2026-09-06)
> — ⛔ CONSUME THESE, ⛔ DO ⛔ NOT MINT YOUR OWN.**
>
> Namespace **`sahyog-shared`** (`packages/i18n/locales/{en,hi}/sahyog-shared.json`), registered in
> `catalog.ts`. ⭐ All four variants exist in **both** locales, verbatim from routing note **§9.2**:
>
> | Key | Renders when |
> |---|---|
> | `index_line.full` | all of `{amount}` `{nominee_name}` `{family_name}` `{district_name}` present |
> | `index_line.no_nominee` | ⛔ no nominee name |
> | `index_line.no_family` | ⛔ no consented family name |
> | `index_line.no_district` | ⛔ no posting row |
>
> ⭐ **RULING 3 (`§10.2`), IMPLEMENTED AS FOUR STRINGS, ⛔ NOT EIGHT:** an absent token drops its
> clause — ⛔ no combinatorial cross-product. ⇒ pick the ONE variant naming the absent token.
>
> ⛔⛔ **AND `no_family` DROPS THE DISTRICT CLAUSE TOO — ⛔ THIS IS ⛔ NOT A BUG TO "FIX".**
> *"who served in {district_name} district"* / *"जनपद … में कार्यरत"* modifies the **DECEASED
> MEMBER**. Keep it while dropping `{family_name}` and the sentence attributes the posting district
> to the **NOMINEE** — a factual claim about a named private individual that the data does ⛔ not
> support. ⚠ Pinned by `packages/i18n/tests/sahyog-shared-dark-copy.test.ts`.
>
> ⚠⛔ **AND ⛔ ONE CORRECTION TO A PREMISE THIS STORY MAY HAVE INHERITED.** 11b.12's AC9 states that
> *"`t()` interpolates an unsupplied token to nothing"* ⇒ *"an empty rupee figure"*. ⛔ **That is
> FALSE in this codebase** — ⭐ checked at `packages/i18n/src/resolver.ts:36-42`, `t()` **THROWS**
> `[i18n] missing interpolation param`. ⇒ rendering one of these lines before **every** token is
> supplied is a **500 / the outage arm**, ⛔ not a silently-blank figure. ⭐ Louder, ⛔ but this
> story must still supply `{amount}` **and** `{nominee_name}` **together with** the two nullable
> tokens, or pick the right variant.
**And** ⛔ ⛔ **NO** other nominee-bank value crosses: ⛔ no account number, ⛔ no last-4, ⛔ no IFSC,
⛔ no VPA, ⛔ no bank, ⛔ no branch. ⭐ The keys are **ABSENT**, ⛔ never `null` (the 11b.11 shape).

#### ⚠⛔⛔ AC7 OPEN ITEM — **THE FOUR VARIANTS ARE ⛔ NOT TOTAL, AND THIS STORY WAS NAMED AS THEIR OWNER**

⭐ **DEFERRED TO THIS STORY BY NAME**, by 11b.12's code review (`deferred-work.md`, post-baseline):

> *"**AC9's four dark-copy variants have no defined behavior for simultaneous multi-token absence.**
> … it becomes live only when **Story D (`11b-14` AC7/Task 8)** wires up variant selection against
> real data. **Deferred to that story: either confirm the double-absence case is unreachable in
> production data, or extend the ruling/variant set before wiring the render.**"*

⛔⛔ **AC7's *"pick the ONE variant naming the absent token"* assumes AT MOST ONE is absent. ⛔ Two
combinations have ⛔ NO renderable variant at all** — ⭐ verified against the shipped strings:

| Absent together | `no_nominee` needs | `no_family` needs | `no_district` needs | Result |
|---|---|---|---|---|
| **nominee + family** | `{family_name}` ✗ | `{nominee_name}` ✗ | both ✗ | ⛔ **no variant** |
| **nominee + district** | `{district_name}` ✗ | `{nominee_name}` ✗ | `{nominee_name}` ✗ | ⛔ **no variant** |

⚠⛔ **AND THE FAILURE IS A 500 FOR THE WHOLE PAGE, ⛔ NOT A BLANK ROW** — `t()` throws
(`resolver.ts:39`), so one such row takes `/sahyog` down for everyone.

⛔⛔ **AND BOTH ARE DEFAULT-SHAPED, ⛔ not exotic:** `family_name` is `null` whenever name publication
is **not authorised** — ⭐ the fail-closed day-one posture (`handlers.ts:431`); `nominee_name` is
`null` when bank details were never collected (the 6.8 AC3 absence signal) **or** when the decrypt
fails (`handlers.ts:717-720`); `district` is `null` with no posting row. ⇒ a drive with no bank
details, for a family that has not authorised publication, **has ⛔ no renderable line today.**

**Then** ⛔ **⛔ THIS IS ANSWERED BEFORE THE RENDER IS WIRED** (Task 8) — either (i) the double-absence
case is **demonstrated unreachable in production data**, or (ii) the variant set / ruling is
**extended**. ⛔ Neither is pre-ruled here, ⭐ and (ii) is a **copy** act that belongs with `D5`'s
answer, ⛔ not a code fallback invented at the render site.

#### ⚠⛔ AC7 — ⛔ THE GUARD THIS STORY FALSIFIES, AND WHAT ITS AUTHOR SAID TO DO INSTEAD

`packages/i18n/tests/sahyog-shared-dark-copy.test.ts` holds **two** assertions AC7 is guaranteed to
break — ⭐ and the first carries its own successor instruction:

> *"⛔ ⛔ NO source file resolves an `index_line.*` key"* — ⭐ *"**WHEN STORY D LANDS:** D renders these
> keys and this assertion becomes false BY DESIGN. **⛔ Do ⛔ not delete it then — NARROW it** to
> *'⛔ never rendered without both tokens supplied'*."*

and a second that reads `sahyog-drive.ts` **as text** and asserts it does ⛔ not match
`/nomineeName|nominee_name/` — ⭐ precisely what AC7 orders.

**Then** ⛔ **NARROW both, ⛔ never delete either**, and say so in the story record.

#### AC7(a) — ⛔ GOVERNANCE BEFORE CODE, ⛔ and it is ⛔ NOT covered by AC0's annotation

**Then** a **decision-log entry** records the ruling as a **NEW public Tier-1 exposure on a NEW
SURFACE** — ⚠⛔ `-190` cl.2 ruled **ONE DRIVE'S PAGE** and ⛔ **does NOT auto-widen to the index**
([[feedback_supersede_never_reinterpret]])
**And** `public-vs-private-matrix.yaml` gains the row (or the surface scope) — ⛔ a matrix that does
⛔ not name the surface leaves the exposure undeclared
**And** ⛔ ⛔ **no code lands before both.**

⚠⛔⛔ **THE YAML IS ⛔ ONE OF THREE, AND IT IS THE ⛔ ONLY ONE THAT IS ⛔ NOT ENFORCING CODE** —
⭐ verified 2026-09-06 (Trap 7):

1. ⭐ **`packages/contracts/public-pages/public-vs-private-matrix.yaml`** — the `sahyog-drive` surface
   is at `:472`, its nine field ids from `:511`. ⭐ **⛔ No nominee field today — AC7(a)'s "genuinely
   absent" is CONFIRMED.**
2. ⛔⛔ **`packages/contracts/src/public-pages/matrix.ts:398-453` — `RULED_TIER1_PUBLIC_EXCEPTIONS`.**
   ⚠ It pins **(surface, field) PAIRS**, and the nominee name is allowlisted **only** as
   `sahyog-vivran.nominee_account_holder_name`. ⇒ `sahyog-drive.nominee_account_holder_name` fails
   the refinement. ⚠⛔ **AND `:396-397` FORBIDS APPENDING WITHOUT A RULING** — *"ADDING TO THIS LIST
   IS A RULING, NEVER A CODE CHANGE … do NOT 'fix' a failing third entry by appending it here … The
   gate failing is the gate working."* ⇒ ⭐ **the decision-log entry above supplies the id this map
   row cites** — that is exactly why it comes first, and the story must say so.
3. ⛔ **`apps/public/src/lib/surface-fields.ts`** — `SAHYOG_DRIVE_ROW_FIELD_IDS` (`:338`) **and**
   `SAHYOG_DRIVE_ROW_SHAPE` (`:369`); `deriveFieldIds` **throws in both directions**.
   ⚠ **AC3's `amountRaisedInr` owes the same three**, ⛔ not only AC7's name.

**And** ⚠ **`public-vs-private-matrix.yaml:127-136` is AMENDED AND NAMED** — it still reads
*"**THE NAME FORM FOR `nominee_account_holder_name` IS ⛔ NOT RULED** … ⭐ ROUTED to
`deferred-work.md` (`D-nominee-name-form`) … ⛔ The gap is RECORDED, ⛔ not closed by silence."*
⭐ The Panel **ruled the form on 2026-09-05** (full name) and `deferred-work.md:349` already reads
**CLOSED BY RULING**. ⇒ ⛔ leaving that paragraph standing publishes a false open gap
([[feedback_supersede_never_reinterpret]]).

#### AC7(b) — ⚠⛔ THE DECRYPT VOLUME STEPS UP — ⭐ **RE-MEASURED 2026-09-06**, and the remedy CORRECTED

⚠ **Verified, ⛔ not estimated:**

| Surface | Tier-1 decrypts per request |
|---|---|
| Drive page (today) | **1-2** — one drive, `.max(2)` accounts (`sahyog-vivran.ts:383`; the handler's own *"⭐⛔ IT IS NOW AT MOST TWO"*, `handlers.ts:634-636`) |
| ⚠⛔ **Index — TODAY, ⛔ already** | ⭐ **up to 50** — the deceased member's KYC name, one per consented row (`handlers.ts:399`, `:441`) |
| **Index (this AC)** | ⚠ **up to 150** — 50 name decrypts **+** 50 rows × 2 accounts |

⚠⛔⛔ **THE 2026-09-04 FRAMING WAS WRONG IN BOTH DIRECTIONS, AND THE CORRECTION MATTERS.** It read
*"THE DECRYPT VOLUME IS A ⛔ 50× STEP CHANGE (1-2 → up to 100)"*. ⭐ **The baseline is ⛔ not 1-2 —
this index already performs up to 50 Tier-1 KMS decrypts per request.** ⇒ the step is **50 → ~150, a
3×**, ⛔ not a 0→100 novelty. ⭐ Recorded as an amendment, ⛔ not overwritten.

**Then** the decrypt reuses the **BOUNDED-CONCURRENCY** discipline **already installed on this exact
call path** — `mapWithConcurrency(rows, DIRECTORY_DECRYPT_CONCURRENCY, …)`,
`DIRECTORY_DECRYPT_CONCURRENCY = 8` (`apps/api/src/modules/kyc/bounded-decrypt.ts:28`)
**And** ⚠⛔⛔ **⛔ NOT "BATCHED" — ⭐ THE 2026-09-04 CLAUSE ORDERED SOMETHING THAT ⛔ CANNOT BE BUILT.**
It read *"the decrypt is **BATCHED** — ⛔ never an N+1 per row"*. ⭐ **Envelope encryption gives every
stored value its own DEK**, so there is ⛔ no shared secret to decrypt once and reuse — stated at this
very index, `handlers.ts:386-387`: *"⭐ ONE KMS `decryptDek` ROUND-TRIP PER CONSENTED ROW … there is
no shared secret to decrypt once and reuse."* ⇒ ⛔ a batch does not exist; **bounded concurrency is
the house remedy**, and it is already here. ⭐ Amended and NAMED, ⛔ not deleted
([[project_epic6_drizzle_correlated_subquery_bug]]'s sibling lesson still holds for the **join**:
a per-row read looks fine in a DB-free test)
**And** ⚠ `public-read.ts` joins ⛔ **no** nominee table today ⇒ this adds a **join per row**; it is a
**read-shape change**, ⛔ not a field addition
**And** the **decrypt-failure posture is LIST-SHAPED** — ⛔ one bad row must ⛔ **not** 500 the page.
⭐⭐ **AND THIS IS ⛔ NOT AN OPEN ENGINEERING PROBLEM — ⭐ IT IS A SETTLED PRECEDENT ~50 LINES FROM
WHERE THE CODE GOES:** `handlers.ts:449-456` — *"⭐ **OMIT THE NAME, ⛔ KEEP THE ROW** … ⛔ Letting
this throw would 500 the ENTIRE page for the whole Pariwar over one bad row."* ⇒ **copy it**, ⛔ do
⛔ not re-derive a posture
**And** a **measured** p95 check is run and recorded ([[project_measured_validation_framework]])
**And** ⚠ **the two page-size caps are ⛔ NOT the same constant, and nothing pins them equal** — the
request bound is `PUBLIC_SURFACE_PAGE_SIZE_CAP` (`_common/pagination.ts:26`, applied
`sahyog-drive.ts:203`), the domain clamp is `SAHYOG_DRIVE_PAGE_SIZE_CAP` (`public-read.ts:224`,
applied `:715-718`). ⭐ Both are **50** today, so *"150"* holds — ⛔ on an **unpinned coincidence**
**And** ⚠ the surface is `edge_cacheable` at `s-maxage=300` — ⭐ **⛔ NOT a new posture** (the drive
page already serves this decrypted name cached), ⛔ but it means a masking or consent flip is ⛔ **not
immediate** here either, and that must be **stated where the decrypt is**.

#### AC7(c) — ⚠ THE VALUE IS STILL UNVERIFIED UNTIL **6.18** SHIPS

**Then** the story records that the published name is **unverified today** — ⛔ no FK, ⛔ no match rule
(6.8 **D1**), and ⛔ nobody in the approval chain can read it (`D5-subject` (ii))
**And** it names **Story 6.18** — commissioned by the same 2026-09-05 ruling — as what closes that
**And** ⛔ ⛔ **it does ⛔ NOT add a join or a match rule** to "fix" it here (`D5-subject` (i) forbids it)
**And** ⛔ this story is ⛔ **not** blocked on 6.18 — ⭐ the Panel ruled the exposure **knowing** the
value is unverified, and that is recorded, ⛔ not re-litigated.

---

## ⚖️ Decisions

### ✅ D1 — **RULED (a) by BigDev, 2026-09-04: EXTEND THE CANONICAL PRODUCER, and render ⛔ NO BAR without a target.** What does the bar fill against?

> ⭐⭐ **THE RULING.** `packages/ui/src/pool-progress` gains an **OPTIONAL rupee denominator**.
> ⭐ **ONE canonical producer is preserved** — 9.12 Decision 3's whole point — with two modes:
>
> | Consumer | Denominator | Source |
> |---|---|---|
> | Member card (`<ActiveContributionCard>`) | `rosterSize` | ⛔ **UNCHANGED** |
> | Public drive surfaces | the Pariwar's **rupee target** | story **C** |
>
> ⚠⛔ **THE THROW IS RE-SCOPED, ⛔ NOT REMOVED.** `confirmedCount > rosterSize` stays an **impossible
> state** and keeps throwing on the roster path. ⛔ But `amountRaisedInr > target` is an **ORDINARY,
> HAPPY** state — more members gave than the target assumed — and ⛔ must ⛔ NEVER throw. ⭐ It clamps
> the bar at 100% (the existing `min(100, …)`) and the **headline figure stays the real amount**,
> ⛔ never the clamped one.
>
> ⭐⭐ **⛔ NO TARGET ⇒ ⛔ NO BAR.** With story C's target unset — **the default for every Pariwar** —
> the surface renders the **headline figures only**. ⛔ Never a guessed denominator, ⛔ never
> `rosterSize` silently substituted for a target the Trust has ⛔ not set. ⚠ ⇒ on day one, after C
> ships and before any Pariwar Admin acts, **⛔ no bar renders anywhere** — ⭐ that is correct, ⛔ not a
> gap, and the story must ⛔ not "fix" it.

> ✅⚠⛔⛔ **SUPERSEDED IN PART 2026-09-07 (DR + KB) — ⭐ THE DENOMINATOR IS ⛔ NOT A RUPEE TARGET.**
> *"Progress bar should show the % of contributor already contributed in that pool."* ⇒ ⛔ this
> **supersedes `2026-09-04-191` cl.4** (*Trustee-ratified*: *"THE PROGRESS BAR FILLS AGAINST A RUPEE
> TARGET"*), which itself closed `-190` follow-up (ii)'s *"rupees or contributors?"*. ⭐ The Panel now
> takes **contributors**. ⭐ Recorded as a **SUPERSESSION with the prior text named**, ⛔ never a
> re-reading ([[feedback_supersede_never_reinterpret]]).
>
> ⭐⭐ **⇒ `D1(a)`'s BUILD IS ⛔ NO LONGER NEEDED. THE SHIPPED COMPONENT ALREADY DOES THIS**
> (`presenter.ts:73-74` — `min(100, round(confirmedCount / rosterSize × 100))`). ⇒ **Trap 1's three
> mechanical blocks are ⛔ ALL MOOT:** ⛔ no new input key ⇒ the **anti-widening test is untouched** ·
> ⭐ `rosterSize` **is** the denominator ⇒ ⛔ no rosterless-input problem · ⛔ `fixedAmount` unchanged
> from the shipped path. ⭐ **And the `confirmedCount > rosterSize` THROW is CORRECT AS SHIPPED** —
> ⛔ it needed re-scoping only for the rupee path, which is gone.
> ⚠ **`D1`'s *"⛔ no target ⇒ ⛔ no bar"* is superseded too** — ⭐ a roster always exists, so **the bar
> always renders**. ⭐ Its successor is narrower: *"⛔ no target ⇒ ⛔ no **Expected** figure"*.
> ⚠ Edge case: a pool with **zero assignees** renders a **0% bar** (`rosterSize > 0 ? … : 0`), ⛔ not
> an error.
>
> ⚠⛔ **THE 2026-09-06 AMENDMENT BELOW IS NOW HISTORICAL** — ⭐ kept because it records what the rupee
> path would have cost, ⛔ not deleted:
>
> ⚠⛔⛔ **AMENDED 2026-09-06 — THE RULING STANDS; ⛔ THREE MECHANICAL BLOCKS WERE ⛔ NOT KNOWN WHEN IT
> WAS MADE** (Trap 1, verified): **(1)** the anti-widening test rejects **ANY** new input key, ⛔ not
> only a yellow/pending operand — `presenter.test.ts:157-163` + `:186-188` — so `targetInr?` fails
> typecheck **then** fails the assertion; **(2)** `rosterSize` is a **required** operand and there is
> ⛔ no rosterless input (`rosterSize: 0` + a non-zero `confirmedCount` **throws**); **(3)**
> `fixedAmount` is required and `amountRaisedInr` is **derived**, so there is ⛔ no pre-derived-amount
> input. ⇒ ⭐ **D1(a) is still the ruling**, ⛔ but Task 3 owns all three, and must **RECORD the
> anti-widening relaxation as deliberate** while keeping the banned-name loop (`:189-191`) intact.
>
> ⭐ **AND `-203` cl.6 NARROWS THE "NO TARGET ⇒ NO BAR" FALLBACK, ⛔ post-baseline:** *"D's ruled
> '⛔ no target ⇒ ⛔ no bar' covers **UNSET**, ⛔ not **zero-and-set** … ⇒ **strictly positive**, at the
> contract boundary ⛔ **and** at the DB."* ⇒ ⭐ the ₹0 division-by-zero is unreachable **by C's CHECK
> constraints**, ⛔ not by any guard this story writes — ⛔ do not add a redundant one.

⭐ Trap 1: the shipped component divides by **`rosterSize`**; `-191` cl.4 rules a **rupee target**.

- **(a) Extend `pool-progress`** with an optional rupee denominator, keeping `rosterSize` for its
  existing member-app consumer. ⭐ One component, two modes. ⚠ Its `> rosterSize` THROW must ⛔ not
  fire on `amountRaised > target`, which is an **ordinary** state here.
- **(b) A separate public presenter**, leaving `pool-progress` untouched. ⭐ ⛔ No risk to the shipped
  member card. ⚠ Two meters to keep honest — and the 9.12 ruling named **one canonical producer**.
- **(c) Fill against `rosterSize`** on the public surface too, and let story C's target govern ⛔ only
  the (hidden) reveal. ⭐ Zero component change; ⚠ ⛔ but it contradicts `-191` cl.4 as written.

⚠ **And the sub-question either way: with ⛔ NO target set — the default for every Pariwar — what
renders?** ⭐ Recommendation: **the headline figures only, ⛔ no bar**. ⛔ Never a guessed denominator,
⛔ never `rosterSize` silently substituted for a target the Trust has not set.

⇒ **AC2 is UNBLOCKED.**

### ✅ D2 — **RULED (b) by BigDev, 2026-09-04: BOTH SURFACES, and the *"never a sum"* sentence is AMENDED.** Where does the amount render?

> ⭐⭐ **THE RULING.** The amount renders on **BOTH** the index row and the drive page.
> ⇒ `packages/contracts/src/public-pages/sahyog-drive.ts:149-150` is **AMENDED** (⚠ **re-anchored
> 2026-09-06 — the ruling said `:133`**), and `packages/domain/src/pool/public-read.ts:524` with it
> (⚠ **the ruling said `:481` AND quoted text that file has never carried**). ⭐ **Plus the two sites
> the ruling did not know about:** `sahyog-vivran.ts:345-347` and `public-read.ts:739-743`.
>
> ⚠⛔ **AMENDED AS AN AMENDMENT — ⛔ NAMED, ⛔ NEVER DELETED.** The replacement must state: what the
> sentence said (*"⛔ never a sum of amounts"*); that it was an **AUTHOR'S EXTENSION** of 11b.1 **AC5**,
> which prohibits **leaderboards · rankings · gamification · social-performance · popularity metrics**
> and ⛔ does ⛔ **not** name a sum; and that `-190` cl.6 (Trustee-ratified) put the figure on the
> surface, with `-189` cl.5 recording the rupee boundary as **newly crossed**.
> ⭐ **This epic has logged THREE claims that outlived what they described** (`-187`, `-188`, `-192`).
> ⛔ Silently deleting a fourth is the **same failure wearing the opposite sign.**
>
> ⭐⭐ **THE SURVIVING HALF OF AC5 IS ⛔ NOT TOUCHED, AND MUST STAY ENFORCED:** ⛔ nothing orders by the
> amount or the count · ⛔ no *"most-supported"* view at any tier · ⛔ no ranking · ⛔ no comparison
> **between** drives. ⚠ AC5 pins it; ⛔ the amendment ⛔ narrows the sentence, it does ⛔ not repeal it.

> ⚠⛔⛔ **AMENDED 2026-09-06 — THE RULING STANDS; ⛔ IT NAMED TWO SITES AND THERE ARE FOUR**
> (Trap 2, verified). ⭐ Its anchors are re-pinned: `sahyog-drive.ts:149-150` (⚠ was `:133`) ·
> `public-read.ts:524` (⚠ was `:481`, **and the quoted wording was never that file's text** — it is
> *"⛔ A count, ⛔ never a sum, ⛔ never a score."*, with ⛔ no *"of amounts"* and ⛔ no ordering tail).
> ⭐ **THIRD SITE: `sahyog-vivran.ts:345-347`** — the same sentence on the **drive page**, which this
> very decision rules the amount renders on. ⛔⛔ **FOURTH SITE, AND IT IS ⛔ NOT PROSE:**
> `public-read.ts:739-743` quarantines **both** rupee totals *"under any name"*, and `:760-761`'s
> `deliveredTotal` **IS** `amountRaisedInr` — ⇒ **Task 4's preferred option is prohibited by name at
> the line it must cross.** ⭐ D2 supersedes it, ⛔ but only by **amending and NAMING** it too.

⭐ Trap 2: the index row's contract says *"⛔ never a sum of amounts"*; the Panel ruled the amount.

- **(a) Drive page only.** ⛔ The index keeps counts. ⭐ The `sahyog-drive.ts:149-150` sentence stands
  untouched. ⚠ But a visitor scanning the list sees ⛔ no money — and `-190` cl.8's whole mechanism is
  that **the UI carries the understanding**, which is weakest where people actually land.
- **(b) ⭐ BOTH.** ⚠ Requires amending `sahyog-drive.ts:149-150` — ⭐ **AMEND and NAME it**, ⛔ never delete:
  the sentence was an **author's extension** of AC5 (which prohibits ranking, ⛔ not sums), and
  `-190` cl.6 + `-189` cl.5 ruled the figure. ⛔ The ordering/most-supported half of AC5 stays.
- **(c) Index only.** ⛔ Incoherent — the drive page is where a reader who clicked wants the detail.

⇒ **AC3 is UNBLOCKED** *as to WHERE the amount renders*. ⚠⛔ **THE 2026-09-04 CLAIM THAT FOLLOWED —
*"Story D now has ⛔ ZERO open decisions"* — IS ⛔ SUPERSEDED, ⛔ not deleted.** ⭐ Three questions are
now **OPEN**: **`D3`** (routed in from C, 2026-09-06), **`D4`** and **`D5`** (below, this validation).
⭐ B and C have both landed, so the story is **UNBLOCKED on its siblings** and **BLOCKED on its own
decisions** — ⛔ the opposite posture from 2026-09-04.

---

### ✅⚠ D4 — **ANSWERED by the Trustee Panel (DR + KB), 2026-09-07** — ⭐ the switches ARE meant to show the number. ⏳ **ONE FOLLOW-UP OPEN: *when*, and *where*

> ✅⭐⭐ **THE PANEL'S ANSWER, VERBATIM:** *"of course the switches are meant to show the number one
> day."*
>
> ⇒ ⭐⭐ **§6.1 option (ii) — *"a built-ahead authority owed no surface"* — IS REFUSED.** The reveal is
> ⛔ not decorative and ⛔ not reserved; it is intended to reach a screen. ⭐ The 2026-09-07 note's
> **INFERENCE (A)** (*"it is a gap"*) is the correct reading, and **(B)** is closed.
> ⭐ ⇒ `revealToPublic` / `revealToMembers` are **owed a consumer**, and the shipped test that asserts
> the switch is inert (`public-pages/sahyog-drive.spec.ts`) is ⛔ **not** a permanent property — it is
> **correct-until-that-consumer-ships**, and owes a **narrowing** when it does, ⛔ never a deletion.
>
> ⏳⚠⛔ **WHAT IS ⛔ NOT YET ANSWERED — ⭐ *"one day"* is ⛔ not a story.** ⛔ Does **THIS** story build
> it, or a named later one? ⚠ A deferral naming an epic expires unowned; it must name a **story key
> that exists in `sprint-status.yaml`** ([[project_r7_fact_producer_unbuilt]]).
> ⚠⛔⛔ **AND `D6`'s ANSWER REMOVED THE SLOT THE NUMBER WOULD HAVE APPEARED IN.** The old label named
> `{total}`; ⭐ the Panel's new label names ⛔ **no denominator at all**. ⇒ **when a Superadmin turns
> the public switch ON, ⛔ WHERE does the target render?** ⛔ Not decided; ⛔ do not invent a slot.
> ⇒ **follow-up 4, relayed 2026-09-07.**

> ⏳⭐ **ESCALATED, ⛔ NOT RULED.** ⇒ `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-09-07-11b14-drive-target-reveal-and-the-unwritten-headline.md` **§1 Q1, §3, §6.1.**
> ⭐ **Why the Panel and ⛔ not BigDev:** cl.7(c) reserves the reveal to a Superadmin and `-196` cl.8
> calls it *"a **DISCLOSURE ACT**"*. ⇒ deciding, on our own reading, either to **perform** it (put a
> rupee target on a public page) or to **make it permanently unperformable** is exactly the class of
> act the Panel has reserved ([[feedback_supersede_never_reinterpret]]).
> ⚠ **The three options below go to the Panel as they stand** — ⛔ none is pre-ruled, and the note
> states the case in both directions (its §5).

⭐⭐ **THE FINDING.** AC2 states, flatly and unconditionally, *"⛔ **THE TARGET IS ⛔ NOT DISPLAYED**
(`-190` cl.7(b))"*. ⛔ **That is HALF of cl.7.** Verbatim:

> **7. ⭐ THE TARGET — WHO SETS IT AND WHO MAY REVEAL IT ARE SPLIT.**
>   - **(b)** it is ⛔ **NOT visible** to member or public;
>   - **(c)** ⭐ **ONLY A SUPERADMIN may make it visible**, and **separately for member and for public**.

⇒ cl.7(b) is the **DEFAULT STATE**; cl.7(c) is an **AUTHORITY TO CHANGE IT**. ⭐ And `-196` cl.8 names
the consumer: *"⛔ does ⛔ not render the target anywhere (**Story D is its first consumer,
server-side**)"*.

⛔⛔ **WHAT C ACTUALLY SHIPPED, AND WHAT READS IT — ⭐ grepped live 2026-09-06:**

| Artefact | Where | Readers |
|---|---|---|
| `DriveTargetVisibility.revealToPublic` | `domain/src/pool/drive-target.ts:84` | — |
| `resolveDriveTargetVisibility` | `drive-target-policy.ts:233` | ⛔ **tests only** |
| `DEFAULT_DRIVE_TARGET_VISIBILITY` (fail-closed, frozen) | `drive-target.ts:122-124` | — |
| `pariwar_drive_target_visibility` + `…_member_ge_public` CHECK | migration `0115:104,143` | — |
| `pariwar.manage_drive_target_visibility` — ⭐ **`super_admin` ONLY, "a disclosure act"** | ⚠ **`packages/domain/src/rbac/permissions.ts:1079`** — ⛔ **⛔ NOT `permissions.ts:1056`**, which was the **wrong FILE**: `packages/contracts/src/rbac/permissions.ts` is **38 lines** and holds ⛔ no keys. ⭐ Sibling `pariwar.manage_drive_target` at `:1054`; `PERMISSION_CATALOG_VERSION = 41` at `:650` | — |
| Admin reveal form | `apps/admin/.../RevealSwitchesForm.tsx` | writes ⛔ only |

⇒ ⛔⛔ **`revealToPublic` has ⛔ ZERO production readers.** A governed, disclosure-classed,
`super_admin`-gated control with a DB table, an RLS policy, a two-layer CHECK and an admin form
**renders nothing, anywhere.** ⚠ And story **E** does the same on the member axis — `11b-15:116`
reads *"⛔ no target (story **C** keeps it hidden)"*, with ⛔ no `revealToMembers` branch either.
⇒ **as the split stands, `-190` cl.7(c) has ⛔ no consumer in any of the seven stories.**

⚠⛔ **THIS IS ⛔ NOT A RE-LITIGATION OF cl.7(b).** The default is right and stays. The question is
whether **D is the story that makes cl.7(c) reachable**, given `-196` cl.8 says it is.

**The three options, ⛔ none pre-ruled:**

- **(i) HONOUR cl.7(c) HERE.** AC2 gains a reveal-conditional: `resolveDriveTargetVisibility(...)`
  server-side, and where `revealToPublic` is `true` the figure renders. ⭐ Closes the dead control and
  makes C's `super_admin` key mean something. ⚠ Costs: a second render path, a second copy string, and
  the AC2/AC5 *"⛔ no comparison-to-target framing"* line needs a carve-out for the revealed case.
  ⚠⛔ **And it ⛔ does NOT dissolve `D3`** — it narrows it to Pariwars with `revealToPublic: false`.
- **(ii) DEFER cl.7(c) EXPLICITLY, WITH A NAMED SUCCESSOR.** ⭐ Zero build here; ⛔ but it must be a
  **story key that exists in `sprint-status.yaml`** — ⚠ a deferral naming an *epic* expires unowned
  ([[project_r7_fact_producer_unbuilt]]). ⛔ And it must say **out loud** that C's reveal switches
  stay decorative on **both** axes until it ships, ⛔ never silently.
- **(iii) ESCALATE.** ⭐ The Panel split *setting* from *revealing* deliberately, on the `-136` cl.3
  shape, and made revealing **`super_admin`-only** because it is *"a disclosure act"*. ⚠ That a
  ratified disclosure authority has **no consumer in the programme built to serve it** is arguably
  theirs to hear as one question — ⛔ they have never been shown it.

⚠ ⛔ **WHATEVER IS CHOSEN, SAY IT IN THE STORY RECORD.** ⭐ 11b.13's own review already flagged this
shape once — *"123 tests for a control that renders nothing"* — and ⛔ shipping D without answering
makes it permanent.

---

### ✅ D5 — **ANSWERED 2026-09-07.** ✅ The stage split is **RESOLVED BY PROVENANCE**; ✅ the Panel **GAVE THE LIVE SENTENCE**, in both languages. ⏳ Three follow-ups open

> ✅⭐⭐ **THE SURFACE HALF IS ⛔ NO LONGER OPEN — BigDev supplied the reading, 2026-09-07.**
> ⛔ The two sentences are ⛔ not two surfaces; ⭐ **they are two STAGES of the same list:**
>
> | Row stage | Sentence | Source |
> |---|---|---|
> | **Live** | *"16,750 members have stood with this family — ₹19.45 lakh, and counting"* | `-190` cl.6, completing `-189` **cl.2(e)** |
> | **Closed · Verified** | `sahyog-shared:index_line.*` | Trustee-ratified 2026-09-05 |
>
> ⭐⭐ **THE EVIDENCE IS PROVENANCE, ⛔ NOT TENSE.** `-190` cl.6 does ⛔ not stand alone — it **adopts
> the wording delegated at `-189` cl.2(e)**, and cl.2 is titled *"**(Q2) — YES: A COLLECTING DRIVE IS
> LISTED**"*. cl.2(e): *"the surface shows the amount raised AND the number of contributors — the
> Panel's own example: **'19.45 lakh and counting, by 43k members'**, with the exact wording
> **delegated to BigDev**."* ⇒ ⭐ cl.6 is the **LIVE-row** sentence by construction.
> ⭐ And the index line was ratified against an index listing **`closed` + `settled` ONLY** — ⛔ `live`
> is ⛔ not listed today and **this story is what adds it** ⇒ ⛔ it could ⛔ not have been ruled about a
> live row. ⚠ It also occupies the **close-of-cycle** sentence's slot, which is structurally
> meaningless for a drive that has not closed (⭐ Trap 4's `closeOfCycleFraming` point, arrived at from
> the other direction).
>
> ⚠⛔ **AND ONE 2026-09-06 CLAIM IS WITHDRAWN AS OVER-STATED** — that the index line *"carries no
> member count ⇒ cannot satisfy participation-first"*. ⭐ The 11b.12 routing note **§7.1(7)** records
> the constraint it was written under: *"**The confirmed count is ⛔ ALREADY on the same row.** ⇒ ⛔
> don't restate a number."* ⇒ the omission is **deliberate**; the count is a **column**, and the row
> as a whole is participation-bearing. ⛔ Named, ⛔ not deleted ([[feedback_supersede_never_reinterpret]]).
>
> ⚠⛔ **ONE CONSEQUENCE FOR AC7 — ⭐ recorded, ⛔ not resolved.** `index_line.*` is the sentence that
> carries the **nominee name**, ⭐ and it is now **Closed · Verified only**. ⛔ cl.6's Live sentence has
> ⛔ no `{nominee_name}` slot. ⇒ **does a LIVE row carry the nominee name at all, and if so where?**
> ⚠ `-190` cl.2 and the 2026-09-05 ruling 2 say *"on the index"* ⛔ without qualifying a stage.
> ⛔ Do ⛔ not assume either way at Task 8.
>
> ✅⭐⭐ **THE REMAINDER IS ANSWERED — the Trustee Panel (DR + KB) GAVE THE WORDING, 2026-09-07,
> in BOTH languages.** ⇒ ⭐ §6.2 option **(iii)**; ⛔ the *"delegated to BigDev"* route was ⛔ not taken,
> and ⭐ **the Hindi rider is discharged — a Hindi sentence now exists where cl.6 had English only.**
>
> > **EN:** *19,45,000 and counting, by 43,000 colleagues—and still going strong!*
> > **HI:** *43,000 सहकर्मियों द्वारा 19,45,000 का योगदान अभी तक... योगदान जारी है!*
>
> ⭐ **Both use LATIN numerals in the Hindi** — ⭐ consistent with the **amendment-A2** contract
> (`currency.ts:10-15`: money is OPERATIONAL data and renders Latin). ⛔ No ruling needed; ⭐ the
> Panel's own wording already complies.
> ⭐ **And *"colleagues"* / *"सहकर्मियों"* matches the shipped `index_line.*` exactly** — ⛔ cl.6's
> earlier *"members"* is superseded by this wording, and the two stages now speak in one voice.
>
> ⏳⚠⛔ **THREE FOLLOW-UPS TRAVEL WITH IT** — ⭐ see `D6`: **(1)** ⛔ this sentence is the **same
> sentence** as `D6`'s bar label, differing ⛔ only in number form (`19,45,000` vs `19.45 lakh`;
> `43,000` vs `43 हज़ार`) ⇒ **ONE sentence on a Live row, or two?** **(2)** ⛔ ⛔ no `₹`.
> **(3)** ⭐ the word-forms need a rounding rule and a formatter that ⛔ does not exist.
>
> ⏳ **The 2026-09-07 note's Q2 record.** ⇒ `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-09-07-11b14-drive-target-reveal-and-the-unwritten-headline.md` **§0, §1 Q2, §6.2.**
> ⛔ **The Live sentence exists in ⛔ NO file, in either language.** ⚠ ⭐ And the authorship may ⛔ not
> be the Panel's at all: `-189` **cl.2(e)** says *"the exact wording **delegated to BigDev**"*, and
> cl.6 then adopted option (B) as its shape. ⇒ the note asks only **who writes it** — BigDev outright,
> BigDev drafting for confirmation, or the Panel giving the wording. ⭐ **⛔ Three narrow options,
> ⛔ not a ruling on substance.**
> ⚠⛔ **Two riders travel with it either way.** ⛔ **No HINDI was ever ratified** for cl.6 — the adopted
> sentence is English only, on a bilingual public page. ⚠ And the amount: `formatCurrency` **executed**
> gives `"₹ 19,45,000"`; ⛔ *"₹19.45 lakh"* needs a **word-form and a rounding rule**, ⛔ neither of
> which exists — ⭐ and rounding feeds **`D3`**.

⭐⭐ **THE FINDING — TWO HALVES.**

**(a) ⛔ THE STRING DOES ⛔ NOT EXIST.** AC3 orders the headline *"from story B's shared copy where the
stage words appear"*. B is `done`. `sahyog-shared.json` — ⭐ **verified, both locales** — holds
**TWELVE** keys: `stage.live` · `stage.closed` · `stage.verified` · three `.help` ·
`stage.explainer.summary` · `stage.explainer.a11y` · the four `index_line.*`. ⛔ **No headline.**
⚠ **⛔ The count was wrong TWICE and is corrected here** — ⛔ *"eleven"* (this line, which then
enumerates twelve) and ⛔ *"14 keys"* (Change Log **0.5**). ⭐ **⛔ The SUBSTANTIVE claim is unaffected
and re-verified 2026-09-07: ⛔ NO headline string exists, in EITHER locale.**
And `"and counting"` / `"lakh"` appear **⛔ NOWHERE** under `packages/i18n/locales/`. ⚠ The nearest
strings are `close-of-cycle.json:3,7` — *"… Every hand **stood with this family**."* — ⛔ a different
namespace, and semantically a **CLOSED-cycle outcome**, the opposite of *"and counting"*.
⇒ ⛔ following AC3 literally means **D mints its own** — ⭐ exactly the two-source defect `-193` cl.3
exists to close, on a **Trustee-ratified** line, and ⭐ 11b.12's own AC9 predicted it in terms.

**(b) ⚠⛔ AND ⛔ NO RULING ASSIGNS IT A SURFACE.** `-190` cl.6 rules *"THE DRIVE **HEADLINE**"* —
**singular**. Meanwhile B **did** ship a Trustee-ratified, money-bearing **index** line
(`index_line.full`), and **D2** rules the amount renders on **BOTH** surfaces, and **AC7** makes D
render `index_line.*` on the index. ⇒ **two ratified sentences, and the story says which goes where
⛔ nowhere.** ⚠ They are ⛔ not interchangeable:

| | AC3's headline | B's `index_line.full` |
|---|---|---|
| Leads with | ⭐ **PARTICIPATION** — *"16,750 members have stood with this family"* | ⭐ **THE AMOUNT** — *"{amount} contributed by colleagues …"* |
| Member count | ⭐ present (the **confirmed contributor** count) | ⛔ **absent entirely** |
| Names a person | ⛔ no | ⭐ yes — `{nominee_name}` |
| Exists in the repo | ⛔ **NO** | ⭐ yes, both locales |

**The four options, ⛔ none pre-ruled:**

- **(i) THE INDEX LINE IS THE ONLY SENTENCE.** ⭐ Zero copy minted; the ratified string already exists
  and AC7 already renders it. ⚠ ⛔ But AC3's *"PARTICIPATION-FIRST"* ruling is then ⛔ not satisfied —
  the index line carries ⛔ no member count at all.
- **(ii) TWO SENTENCES, TWO SURFACES** — the index row takes `index_line.*`, the **drive page** takes
  the participation headline. ⭐ Reads coherently and matches cl.6's singular *"drive headline"*.
  ⚠ Costs: the headline must still be **authored and ratified** (it does not exist), and D would be
  minting Trustee-ratified copy — ⛔ which is what (iv) exists for.
- **(iii) BOTH ON THE INDEX ROW.** ⚠ Two money sentences on one row; ⛔ likely rejected on
  `-190` cl.8's *"the UI carries the understanding"* grounds, ⛔ but not ruled out.
- **(iv) ROUTE THE COPY BACK.** ⭐ The string is **Trustee-ratified content**; B owned the shared
  source and did not ship it. ⇒ author it into `sahyog-shared` under a governance commit **with the
  Panel's wording**, ⛔ never invented at the render site.

⚠⛔ **AND WHICHEVER IS CHOSEN, AC3'S FIGURES ARE ⛔ NOT CONSTRAINTS** — `-190` cl.6 says so itself
(*"ignore the arithmetic in example"*), and ⛔ **no formatter produces either form** (AC3, verified):
`formatCurrency` emits `"₹ 19,45,000"`, ⛔ never *"₹19.45 lakh"*; there is ⛔ no shared plain-number
formatter; and the **amendment-A2** contract requires **LATIN** numerals for money in the Hindi
surface (`currency.ts:10-15`). ⇒ **the answer to D5 carries a formatting decision with it.**

---

### ✅⚠ D6 — **RULED by the Trustee Panel (DR + KB), 2026-09-07** — ⛔ the *"412 of 500"* label is **REMOVED**; ⭐ the bar carries a **participation sentence** instead

> ✅⭐⭐ **THE PANEL'S ANSWER, VERBATIM:** *"Around bar above or below do not show '412 of 500
> contributions confirmed.' Instead it would show —"*
>
> > **HI:** *43 हज़ार सहकर्मियों द्वारा 19.45 लाख का योगदान अभी तक... योगदान जारी है!*
> > **EN:** *19.45 lakh and counting, by 43,000 colleagues—and still going strong!*
>
> ⇒ ⭐⭐ **§6.3 option (i) — a label naming ⛔ NO denominator.** ⛔ `active_contribution.progress` and
> `active_contribution.progress_a11y` are ⛔ **NOT** rendered on the public surface. ⭐ The
> target-printing channel `D6` found is **CLOSED** — ⛔ the label no longer names `{total}`.
> ⚠ **The cost the Panel accepted, recorded:** the bar's **width** now means something the words do
> ⛔ not explain (§6.3(i)). ⛔ Not re-opened.
> ⚠ ⭐ **`D3` is MOVED, ⛔ not closed** — a **coarsened** *"19.45 lakh"* weakens recovery by division
> materially, ⛔ but only if the **exact** figure does ⛔ not also render on the same row. ⇒ that
> depends on **follow-up 1**.
>
> ⏳⚠⛔ **THREE FOLLOW-UPS, ⛔ none of them a re-litigation** — ⭐ all relayed 2026-09-07:
> **(1)** this sentence and `D5`'s are the **same sentence in two number forms** ⇒ is there ⛔ ONE
> sentence on a Live row (around the bar), or **two**? **(2)** ⛔ ⛔ **⛔ NO `₹` APPEARS IN ANY OF THE
> FOUR RATIFIED STRINGS.** **(3)** ⭐ *"lakh"* / *"हज़ार"* is a **word-form that exists ⛔ NOWHERE** in
> this product and needs a **rounding rule**.

⭐⭐ **THE FINDING.** BigDev asked what renders above and below the bar to tell a reader what it is.
⚠ We read the shipped render in order at
`apps/mobile/components/active-contribution/ActiveContributionCard.tsx` and resolved every key to its
**actual string in both locales** — ⛔ not to its doc-block:

| Position | Line | Key | The actual string |
|---|---|---|---|
| above the bar | `:234-236` | `active_contribution.days_a11y` | *"{days} days remaining in this cycle"* / *"इस चक्र में {days} दिन शेष"* |
| ⛔⛔ **directly above the bar** | `:256` | `active_contribution.progress` | ⛔ *"**{confirmed} of {total}** contributions confirmed"* / *"**{total} में से {confirmed}** अंशदान पुष्ट"* |
| on the bar (screen reader) | `:263` | `active_contribution.progress_a11y` | *"{confirmed} of {total} contributions confirmed so far"* |
| below the bar | `:272` | `pool_progress.amount_raised` | *"Raised so far"* / *"अब तक जुटाई गई राशि"* |
| below that | `:281` | — | `formatInr(amountRaisedInr)` |

⛔⛔ **THE LABEL STATES BOTH OPERANDS, INCLUDING THE DENOMINATOR.** On the member card `{total}` is
`rosterSize` — *"412 of 500 contributions confirmed"*. ⚠ **`D1(a)` makes the public denominator the
rupee TARGET**, and `progressLabelKey` is emitted by the **same presenter** as the percentage. ⇒ ⛔
rendering the shipped label unchanged **prints the hidden target — as a number, in words, in both
languages, directly above the bar.**

⚠ ⭐ **THIS IS A DIFFERENT CHANNEL FROM `D3`.** `D3` is the target **recovered by division** from the
fill geometry. ⛔ This is ⛔ not a recovery — ⭐ **it is the number itself, printed.** ⚠ AC2's ban is
worded as *"⛔ no percentage **label** that lets it be inferred by arithmetic"* — ⛔ the shipped label
does ⛔ not require arithmetic.

⚠⛔ **AND DELETING THE LABEL IS ⛔ NOT OBVIOUSLY RIGHT EITHER.** `-190` cl.8 rules *"**THE UI CARRIES
THE UNDERSTANDING**"* and *"the arithmetic is SHOWN, ⛔ never ASSERTED."* ⭐ A bar with ⛔ no label is a
coloured rectangle — it shows nothing and asserts nothing. ⇒ the public bar needs **copy that says
what it measures without naming what it measures against**, ⛔ and ⛔ no such string exists in either
locale.

**The four options, ⛔ none pre-ruled** (routing note **§6.3**):

- **(i) A LABEL NAMING ⛔ NO DENOMINATOR** — e.g. the confirmed count and the amount only. ⚠ Cost: the
  bar's **width** then means something the words ⛔ do not explain.
- **(ii) ⛔ NO LABEL — the bar is decorative.** ⭐ Leaks nothing; ⚠ ⛔ carries no understanding.
- **(iii) ⛔ NO BAR on the public surface.** ⚠ This **narrows `-189` cl.2(b)** (*"each carries a
  progress bar"*) ⇒ ⛔ we do ⛔ not propose it; ⭐ it is listed because it retires **D6 and D3 together**.
- **(iv) THE LABEL NAMES THE TARGET WHERE THE TARGET IS REVEALED** — ⭐ available ⛔ only if **`D4`**
  is answered as option (i).

⭐⭐ **`D6` INTERLOCKS WITH `D4`.** ⚠ If the Superadmin's public reveal reaches the screen, then for a
Pariwar with the switch **ON** the shipped label is ⛔ **not** a leak — it names a figure that Pariwar
chose to publish. ⇒ **`D6` then applies only to Pariwars with the reveal OFF.** ⛔ Answer them
together, ⛔ not independently.

---

### ✅✅ D7 — **DISSOLVED BY IDENTITY, 2026-09-07 (DR + KB): *"Use the derived total."*** ⛔ Not ruled away — ⭐ arithmetically impossible

> ✅⭐⭐ **लक्ष्य = `assignedCount × pools.fixed_amount`** — the drive's **own** expected contribution,
> ⛔ never typed by anyone. ⇒ `amount / लक्ष्य = (confirmed × fA) / (roster × fA) = confirmed / roster`
> **= the bar**. ⭐ Verified numerically (16,700 · ₹300 · 6,485): both **38.8323%**.
> ⇒ ⛔ **the bar and लक्ष्य CANNOT disagree**, for any drive, at any value. ⭐ The three options below
> are **moot**. ⭐ And the bar now reads correctly **both ways at once** — the share of colleagues who
> have contributed **and** the share of the expected amount raised, ⭐ because they are one number.
>
> ⭐⭐ **THE PREMISE THE IDENTITY RESTS ON — ⛔ NEVER STATED, ✅ AND IT HOLDS (verified 2026-09-07).**
> ⚠ The arithmetic writes *"roster"* on both sides, ⛔ but the two sides have **different producers**:
> the bar's `rosterSize` is `PoolBindingCandidate.memberIds.length` — *"the member count in the pool's
> **LATEST ASSIGNMENT SNAPSHOT**"* (`contribution-binding.ts:388-395`, `:426`) — while लक्ष्य's
> `assignedCount` is a **live** `count(*)` over `member_pool_assignments` (`public-read.ts:488`,
> `:703`). ⇒ ⛔ **if they could diverge, `D7` would ⛔ NOT be dissolved** and the public bar would
> disagree with the member card for the same pool.
> ✅⭐ **THEY CANNOT.** `member_pool_assignments`' PK is **`(pool_id, member_id)`** — *"ONE ROW PER
> (member, pool) AT FREEZE"* — and its rows are written *"from the **SAME** `memberAssignments` value
> that `serializePoolSnapshot` receives … **NEVER** a naive re-run of `assignMembersToPools`"*
> (`schema/member_pool_assignments.ts:1-18`, `:57`). ⇒ ⭐ **one source, one count, no version fan-out.**
> ⛔ Do ⛔ not re-derive either side, and ⛔ do ⛔ not add a reconciling guard — ⭐ **state the identity
> in the code comment** where the percentage is computed, so the next reader does not re-open it.
>
> ⚠⛔⛔ **TWO MORE TRUSTEE-RATIFIED CLAUSES SUPERSEDED — ⭐ named, ⛔ never re-read:**
> ⛔ **`-189` cl.2(d)** (*"a **Superadmin-settable, PER-PARIWAR** value, **the SAME target for every
> drive in that Pariwar**"*) — **superseded as to the VALUE**; ⭐ its *"enable switch"* half **survives**.
> ⛔ **`-190` cl.7(a)** (*"the **PARIWAR ADMIN** sets the target, **from day 1**"*) — **superseded**;
> ⭐ there is ⛔ **no setter**.
>
> ⭐ **WHAT SURVIVES — cl.7(b) and cl.7(c) STAND.** The ruling replaces the **VALUE's source**, ⛔ not
> the **VISIBILITY rule**. ⇒ ⭐ `D4`/§13.2 is undisturbed: the figure is gated on
> `reveal_to_public`, **`super_admin`-only, default OFF** ⇒ ⛔ **no लक्ष्य renders at launch**.
> ⚠ Its meaning shifts slightly and is stated: the switch now reveals **what the drive needs**, ⛔ no
> longer *"the Trust's aim"*.
>
> ⚠⛔ **AND HALF OF STORY C IS NOW UNCONSUMED** — see the story's Dev Notes. ⭐ Handled by the `-190`
> cl.4 precedent: **RETAIN, ⛔ do not delete, ⭐ and STATE the status change.**

### ⛔ D7 — the original record (superseded above)

⭐ A consequence of two rulings a day apart, ⛔ neither of them wrong: ⭐ the bar is now
**`confirmedCount ÷ rosterSize`** (people), and **`Expected ₹X lakh`** — shown ⛔ only where a
Superadmin has switched it on — is a **rupee** figure the Pariwar Admin sets **independently**.

| | Target ≈ roster × `fixedAmount` | Target set **LOWER** |
|---|---|---|
| Bar (people) | 39% | **39%** |
| Progress against *"Expected"* (money) | ~39% — ⭐ they agree | ⚠ **78%** — ⛔ they contradict |

⇒ ⚠ a reader could see a bar at **39%** beside *"Expected ₹25 lakh"* on a drive that has already
raised **78%** of it. ⭐ **Three options, ⛔ none pre-ruled:** **(i)** drop *"Expected"* — the bar ⛔ no
longer tracks it · **(ii)** keep both, ⭐ accepting they answer different questions · **(iii)** express
the expected figure in **people**.
⭐⭐ **⛔ NOTHING IS BLOCKED:** the switch is **OFF** (`D4`) ⇒ ⛔ no *"Expected"* renders at launch.
⇒ **Task 8 may ship without it**; ⛔ answer `D7` before any Pariwar switches on.

---

## ⚠ What this story does ⛔ NOT do

⚠⛔ **AND IT DOES ⛔ NOT RULE `D3`, `D4` OR `D5`** — ⭐ all three are recorded **OPEN** and are
BigDev's (any of them may escalate). ⛔ The dev agent resolves ⛔ none of them.

✅⭐⭐ **DISCHARGED 2026-09-07 — ⭐ the sentence stands as the record.** ⛔ **⛔ NO decision is open.**
`D3` closed by construction · `D4` · `D5` · `D6` ruled by the Panel · `D7` dissolved by identity.
⚠ **What remains for BigDev is ⛔ not a decision but FOUR FOLLOW-UPS** (CURRENT STATE) — ⛔ none blocks
a task, ⭐ and **follow-up 4** (*where does लक्ष्य render when the switch is ON?*) is the ⛔ only one the
dev agent can walk into: ⇒ ⭐ **Task 3 builds the GATE and ⛔ stops at the slot**; ⛔ it invents none.

⚠⛔⛔ **AND TWO THINGS IT DOES ⛔ NOT BUILD THAT AN EARLIER DRAFT IMPLIED IT WOULD:**
⛔ **⛔ NO drive-page amount render** — ⭐ `11b-3b`'s, by `D1(b)` (Trap 10, AC6). ⭐ D amends that
page's **prose** only.
⛔ **⛔ NO retirement of `pariwar.manage_drive_target`** — ⭐ **`11b-18-drive-target-write-authority-retired`**'s,
ruled 2026-09-07 and cut to its **own branch** (Dev Notes). ⛔ A `PERMISSION_CATALOG_VERSION` bump is a
**catalog act** and AC6 forbids it here.

⛔ It does ⛔ not build the target, its keys or its admin surface (**C**) · ⛔ not invent stage words
(**B**) · ⛔ not touch bank fields (**A**) · ⛔ not build any member surface (**E/F**) · ⛔ not change
the cache policy or the rate tier · ⛔ not list `spawned` · ⛔ not add ordering, ranking or any
cross-drive comparison · ⛔ not publish a written pitch (`-190` cl.8).

---

## Tasks / Subtasks

> ⚠⛔ **THE NUMBERS ARE ⛔ NOT THE ORDER, AND THEY ⛔ CANNOT BE RENUMBERED.** Task **8** is cited by
> name from outside this file — `deferred-work.md` routes the double-absence gap to
> *"Story D (`11b-14` **AC7/Task 8**)"* — and `D3` / `-203` cl.8 cite **Task 7**. ⇒ ⭐ **execution
> order is 0 → 2 → 3 → 4 → 5 → 6 → 8 → 7**, with **Task 7 (Tests) LAST**. ⛔ Do not renumber.

- [x] **Task 0 — GOVERNANCE FIRST** (AC0) — annotate `epics.md` (⭐ FR-76 **restored**, verified at
      `epics.md:160`; the **`:4872`** AC parenthetical **superseded** — ⚠ ⛔ **not `:4865`**, which is
      now a blank line); flip the sprint row **and clear its discharged *"BLOCKED ON B AND C"* text
      and its stale `:4865`**; ⛔ one `governance:` commit, ⛔ no code.
- [x] **Task 1 — RULE D1 AND D2** — ✅ **BOTH RULED 2026-09-04.** D1: extend the canonical producer
      with an optional rupee denominator; re-scope (⛔ do not remove) the THROW; ⛔ **no target ⇒ no
      bar**. D2: **both surfaces**, and the *"never a sum"* sentence **amended as an amendment**.
      ⚠⛔ **BOTH CARRY 2026-09-06 AMENDMENTS** — D1 gains three mechanical blocks it did not know
      about; D2 gains **two more sites** (four, not two). ⭐ Re-read both before Task 3 / Task 6.
- [x] **Task 1b — ⚠⛔ ROUTE `D4` AND `D5` TO THE PANEL** — ✅ **DONE 2026-09-07.** ⇒ `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-09-07-11b14-drive-target-reveal-and-the-unwritten-headline.md`
      ⭐ Built on ratified text and verified repository state **only**; ⛔ ⛔ no code comment, doc-block
      or story prose used as evidence (§7 lists every check, re-runnable).
- [x] **Task 1c — ✅ THE PANEL ANSWERED. ⛔ NOTHING IS BLOCKED.** ⭐ `D3` closed by construction ·
      `D4` · `D5` · `D6` ruled · `D7` dissolved (2026-09-07). ⇒ ⛔ **Tasks 3 and 5 proceed.** ⚠ Four
      follow-ups travel on (CURRENT STATE) — ⛔ none blocks a task. ⭐ The clause below is the record:
- [x] **Task 1c — ⏳ AWAIT THE PANEL** — ⛔ **BLOCKING Task 3 (`D4`, `D6`) and Task 5 (`D5`).**
      ⛔ ⛔ **No code on the meter's denominator or its LABEL before `D4` / `D6`; ⛔ no headline copy
      written, authored or translated before `D5`.** ⭐ Every other task proceeds meanwhile.
      ⭐ ✅ **`D5`'s surface half is already RESOLVED** — Live → cl.6's headline; Closed · Verified →
      `index_line.*`. ⭐ Task 5 may build **against that split** today; ⛔ only the Live **string** waits.
- [x] **Task 2 — The listing predicate** (AC1, **Trap 6**) — ⚠⛔ **FIVE artefacts, ⛔ not one:**
  - [x] `SAHYOG_DRIVE_VISIBLE_POOL_STATES` (`public-read.ts:102`) gains `live`; amend the `:97-100`
        doc-block that calls it *"ABSENT deliberately"* — ⭐ **amend and name**, ⛔ never overwrite.
  - [x] `PublicSahyogDriveStatus` (`sahyog-drive.ts:80`) gains `'live'`; ⭐ **amend `:78`, which is a
        routing note naming this story.** ⛔ `spawned` stays a PURE DENY.
  - [x] `PUBLIC_STATUS_BY_POOL_STATE` (`public-read.ts:137-140`) gains the mapping — ⭐ **the compile
        break is the gate WORKING** (`:134-135`), ⛔ not an obstacle.
  - [x] `sahyog.server.ts:210`'s hand-typed literal-set guard — ⚠ ⛔ **the typecheck cannot see it**;
        miss it and `/sahyog` serves its **OUTAGE** page to everyone. Pinned `sahyog-serves.test.ts`.
  - [x] `sahyog-render.ts:341-346` partition + `:299` label ternary — ⛔ **both are two-way today**;
        leave them and every live drive renders under **"Closed drives", labelled "Closed"**.
- [x] **Task 3 — The meter** (AC2, per D1) — including the **no-target** path and re-scoping the THROW.
  - [x] ✅ **`D3` CLOSED 2026-09-07 — ⛔ the three options are MOOT.** ⭐ With a **roster** denominator
        the division returns the roster size, ⛔ not the target. ⛔ Nothing to quantize or band.
  - [x] ✅ **`D6` RULED 2026-09-07** — ⛔ the *"412 of 500"* label is REMOVED; the bar carries the ruled
        sentence and, **⛔ only where `revealToPublic` is true**, **लक्ष्य** to its right.
        ⚠⛔ **⛔ *"Expected ₹X lakh"* IS THE SUPERSEDED WORDING** (v0.7, when the figure was a
        Pariwar-Admin-set rupee target). ⭐ v0.9 replaced both the **label** (**लक्ष्य**) and the
        **source** (the **derived** `assignedCount × fixedAmount`). ⛔ Do ⛔ not build from the old
        phrase. ⏳ ⚠ **AND ⛔ WHERE it renders is FOLLOW-UP 4, ⛔ unanswered** ⇒ ⭐ **build the GATE,
        ⛔ stop at the slot, ⛔ invent none.**
        ⚠⛔ **AND `active_contribution.progress_a11y` IS ⛔ NOT RENDERED EITHER** — it carries the same
        `{confirmed} of {total}` shape and would name the denominator to a screen reader. ⇒ ⭐ the bar
        is `aria-hidden`; the sentence beneath carries the meaning.
  - [x] ✅ **`D4` RULED 2026-09-07** — ⭐ build the reveal HERE, gated on `resolveDriveTargetVisibility`;
        ⛔ default OFF ⇒ ⛔ nothing renders at launch. ⭐ **NARROW** (⛔ never delete) the inert-switch
        assertion in `apps/api/tests/integration/public-pages/sahyog-drive.spec.ts`, and add the ON case.
  - [x] ⭐ **The bar's motion — RULED (A):** CSS `@keyframes` on width, `animation-fill-mode: both`,
        ⛔ no JS; `prefers-reduced-motion: reduce` renders it static; **Live rows only**.
  - [x] ✅ **DISCHARGED — ⛔ the clause below CONTRADICTED the ruled subtask above it** and is kept
        as the record only ([[feedback_supersede_never_reinterpret]]). ⇒ ⭐ **`D4` is RULED: build it.**
        *(record)* ⏳ *"AND `D4` — ⛔ WITH THE PANEL since 2026-09-07. Whether the meter honours
        `-190` cl.7(c)'s public reveal, defers it by a named successor story key, or narrows it to
        members. ⛔ Not the dev agent's call, ⛔ and no longer BigDev's."*
  - [x] ⚠⛔⛔ **ANSWER `deferred-work.md:8352` — ⛔ ROUTED HERE BY NAME, ⭐ WITH THIS TASK AS ITS
        TRIGGER, ⛔ and never picked up until now.** ⇒ *"**A reveal can be configured for a Pariwar
        that has ⛔ no target at all.** `setDriveTargetVisibility` never reads the schedule table …
        `resolveDriveTargetVisibility` can report **revealed** while `resolveEffectiveDriveTargetInr`
        reports `null` … it becomes a live decision **the first consumer must make**. **Trigger:**
        Story 11b.14 **Task 3**."* ⭐ **`D4` MAKES THIS STORY THAT FIRST CONSUMER** ⇒ ⛔ it can ⛔ no
        longer be deferred. ⭐ **The 2026-09-07 answer narrows it to near-nothing and that must be
        WRITTEN DOWN, ⛔ not left implicit:** लक्ष्य is now **DERIVED** (`assignedCount × fixedAmount`)
        ⇒ ⛔ the schedule row is ⛔ not consulted, so *"revealed with no target"* resolves to
        **revealed with the DERIVED total** — ⛔ never a blank, ⛔ never `₹0`. ⚠ ⭐ **The ⛔ ONLY
        residual absence is a ZERO-ASSIGNEE pool** ⇒ ⭐ **render ⛔ NO लक्ष्य — silence** (AC2; the
        posture `public-read.ts:756` already applies to `fundingOutcome`). ⛔ Do ⛔ not invent a
        placeholder, and ⛔ do ⛔ not read `pariwar_drive_target_schedule` to "check".
  - [x] ✅ **The anti-widening gate is ⛔ NOT touched** — ⭐ 2026-09-07 removed the new input key.
        ⛔ Do ⛔ **not** edit `presenter.test.ts`.
  - [x] ✅ **The `rosterSize` / `fixedAmount` operand problems are MOOT** — ⭐ the shipped shape **is**
        the ruled shape. ⭐ The `confirmedCount > rosterSize` THROW is **correct as shipped**; ⛔ do
        ⛔ not re-scope it.
  - [x] ⭐ Consume **`resolveDriveTargetVisibility`** BY NAME (`drive-target-policy.ts:233`) — ⭐ the
        **VISIBILITY GATE ONLY**. ⚠⛔ **The BAR does ⛔ NOT consume the target at all.**
        ⛔⛔ **AND ⛔ DO ⛔ NOT CALL `resolveEffectiveDriveTargetInr` — ⭐ v0.9 REMOVED ITS ROLE.**
        ⚠ An earlier draft of this subtask ordered *"`resolveDriveTargetVisibility` **then**
        `resolveEffectiveDriveTargetInr`"* — ⛔ written when लक्ष्य was the Pariwar-Admin's typed figure.
        ⭐ **लक्ष्य is now DERIVED** from two values already on this query (`assignedCount` `:703`,
        `fixedAmount` `:695`) ⇒ ⛔ the schedule resolver has **⛔ NO CONSUMER** — ⭐ exactly as the Dev
        Notes table says. ⚠ ⛔ Calling it would ⛔ re-introduce the setter `-190` cl.7(a)'s supersession
        removed, ⛔ and would make this story disagree with its own Dev Notes
        ([[feedback_spec_edits_must_propagate_to_tasks]]). ⛔ Do ⛔ not re-read
        `pariwar_drive_target_schedule` directly either.
  - [x] ⛔ **The wire carries the PERCENTAGE only**, ⛔ never `rosterSize` — computed server-side.
        ⚠ `assignedCount` is quarantined at `public-read.ts:703` / `:739-743`; ⛔ do ⛔ not widen it.
- [x] **Task 4 — The wire** (AC3, **Trap 2**) — the index row needs what the headline consumes.
      ⚠⛔⛔ **BEFORE ANYTHING: `public-read.ts:739-743`'s QUARANTINE IS NOW *FULLY* SUPERSEDED.** It
      reads *"⛔ Do not widen `SahyogDriveEntry` to carry **either of them, under any name**"* — and
      ⭐ **BOTH now cross**: `deliveredTotal` (`:761`) as the ruled **amount**, `expectedTotal`
      (`:760`) as **लक्ष्य** (2026-09-07). ⇒ ⭐ **amend and NAME it**, ⛔ never edit past it —
      ⚠ D2's discipline, applied a **second** time to the same comment. ⭐ `fixedAmount` is **already selected** at
      `:695`, so ⛔ no read-shape change is needed. ⚠ Prefer sending the **derived** amount over
      exposing `fixedAmount`; ⭐ ⛔ do not add both.
      ⛔⛔ **AND ⛔ HOW YOU DERIVE IT IS RULED — ⭐ `D1(c)` REFUSES A SECOND MULTIPLICATION (Trap 10).**
      ⭐ `public-read.ts:761` **already computes** `deliveredTotal = confirmedContributionCount ×
      r.fixedAmount` for `classifyCycleOutcome`. ⇒ ⭐⭐ **RETURN THAT VALUE.** ⛔ Do ⛔ **not** write a
      new `× fixedAmount` anywhere, ⛔ and ⛔ **NEVER** in `apps/public`, where the refusal is scoped
      *"a second multiplication **anywhere in this app** is the defect"* (`surface-fields.ts:431-433`).
      ⚠⛔ **AND ⛔ NO DRIVE-PAGE FIELD** — ⭐ `sahyog-vivran`'s amount is **`11b-3b`'s** by `D1(b)`;
      ⛔ this task widens the **INDEX** row only.
  - [x] ⛔ **The new field is a MATRIX ACT** (Trap 7) — `SAHYOG_DRIVE_ROW_FIELD_IDS`
        (`surface-fields.ts:338`) **and** `SAHYOG_DRIVE_ROW_SHAPE` (`:369`) **and** the YAML row.
        `deriveFieldIds` throws in **both** directions.
- [x] **Task 5 — Render + copy** (AC1, AC3, AC5, **Traps 4 and 8**) — the Live section; the headline
      in both locales **per `D5`'s answer**; ⛔ no ordering affordance anywhere.
  - [x] ✅⭐ **BUILD THE STAGE SPLIT — ⛔ this half is RESOLVED, ⛔ not waiting.** **Live** rows take
        cl.6's headline; **Closed · Verified** rows take `sahyog-shared:index_line.*`. ⚠ ⛔ Do ⛔ not
        render `index_line.*` on a Live row.
  - [x] ✅⭐⭐ **`D5`'s REMAINDER IS ANSWERED — ⭐ THE PANEL GAVE THE WORDING, IN BOTH LANGUAGES.**
        ⇒ ⭐ **author `D5`'s EN + HI pair into `sahyog-shared` under a `governance:` commit** (option
        (iv)) — ⛔ never invented at the render site, ⛔ never translated by the dev agent.
        ⚠⛔ **⛔ AC3's *"16,750 members have stood with this family…"* IS ⛔ NOT THE STRING** — ⭐ it is
        a **third**, superseded variant (see AC3). ⛔ Build from `D5`.
        ⏳ ⚠ **THREE FOLLOW-UPS TRAVEL WITH IT AND ARE ⛔ UNANSWERED** — **(1)** ⛔ ONE sentence on a
        Live row or **two** (`D5`'s `19,45,000` vs `D6`'s `19.45 lakh`)? **(2)** ⛔ ⛔ no `₹` in any
        ratified string. **(3)** ⭐ the word-forms need a **rounding rule** and a formatter that
        exists ⛔ nowhere. ⇒ ⭐ **land the string; ⛔ STOP at the number form and ASK.**
  - [x] ⛔ **Rewrite `page.intro` in BOTH locales** — it says *"Drives that are still **Live are not
        listed here**"* / *"जो अभियान अभी जारी हैं वे यहाँ **सूचीबद्ध नहीं** हैं।"*, pinned by
        `sahyog-copy.test.ts:34`. AC1 makes it **false**.
  - [x] ⛔ Add the Live section's `section.*.title` + `table.caption.*` — ⚠ **without re-adding a
        stage NAME to `sahyog-drive.json`** (its `$comment` forbids it, `-193` cl.3); compose
        `sahyog-shared:stage.live` instead.
  - [x] ⛔ **Trap 4 — the "Closed on" column.** `sahyog-render.ts:503-505` **already** renders
        *"Not recorded"* for a null date. ⭐ Recommendation: the Live section does ⛔ not carry the
        column. ⚠ **And decide `closeOfCycleFraming`** — a close-of-cycle sentence over a running drive.
  - [x] ⛔ Number/currency formatting per `D5` — ⭐ **LATIN numerals in Hindi** (amendment-A2,
        `currency.ts:10-15`); ⛔ never the `'hi'` Devanagari arm for a money figure.
- [x] **Task 6 — The prose that must move** (AC0, AC4, Traps 2, 3, 5) — ⛔ **Amend and NAME; ⛔ never
      delete.** ⚠ **FOUR sites, ⛔ not two:** `sahyog-drive.ts:149-150` · `public-read.ts:524`
      (⚠ **the 2026-09-04 quote was never its text**) · `sahyog-vivran.ts:346-347` (the drive page —
      ⚠ **`:346-347`, ⛔ not `:345-347`**; `:345` is the doc-block opener) · `public-read.ts:739-743`
      (the quarantine).
  - [x] ⛔⛔ **AND SIX MORE THAT NAME THIS STORY AND DESCRIBE A RULING THAT ⛔ NO LONGER HOLDS**
        (**Trap 9**; AC6's named exception). ⭐ **Amend and NAME; ⛔ never delete; ⛔ change ⛔ NO
        behaviour** — `.positive()`, the ceiling and the `configured` flag all **STAY**; ⛔ only the
        stated **ground** moves:
        `drive-target.ts:57` · `:75` · `drive-target-ceiling-sync.test.ts:80-83` (⭐ the **assertion**
        is correct — ⛔ rewrite only its name/comment) · `emit-openapi.ts:517-519`, `:2082`, `:2111`.
  - [x] ⛔⛔ **THEN REGENERATE `openapi/v1.yaml`** — ⭐ `:11168` and `:11205` carry both sentences
        **verbatim in the committed, client-facing spec**, and `:11205` also restates the
        **superseded** `-189` cl.2(d) (*"the SAME target for every drive"*). ⛔ **⛔ Never hand-edit the
        YAML**; ⭐ amend `emit-openapi.ts` and re-emit, then let
        `packages/contracts/scripts/check-openapi-determinism.ts` prove the pair is in step.
  - [x] ⭐ **RECORD the divergence with `11b-3b`** (Trap 10) — ⛔ the percentage posture, and that the
        drive-page amount stays **`11b-3b`'s**. ⛔ Do ⛔ not amend `11b-3b`'s file from here. **And** state the **staleness** (Trap 3,
      `sahyog.astro:304`); state the **address-publication** consequence (Trap 5) **citing
      `2026-09-05-200`**, ⛔ not `-186` alone.
- [x] **Task 8 — The nominee name on the index** (AC7) — ⚠ **AC7(a) FIRST: the decision-log entry
      and the matrix row, in a `governance:` commit, ⛔ before any code.**
  - [x] ⛔ **THREE matrix artefacts, ⛔ not one** (Trap 7) — the YAML row; **`matrix.ts:398-453`
        `RULED_TIER1_PUBLIC_EXCEPTIONS`** (⚠ it pins **(surface, field) PAIRS**, and `:396-397`
        forbids appending **without a ruling** — ⭐ the decision entry supplies the id it cites);
        and `surface-fields.ts:338` + `:369`.
  - [x] ⛔ **Amend and NAME `public-vs-private-matrix.yaml:127-136`** — it still says the name FORM
        is *"⛔ NOT RULED"*; the Panel ruled it 2026-09-05.
  - [x] ⚠⛔ **ANSWER THE DOUBLE-ABSENCE OPEN ITEM** — ⛔ deferred to this story **by name**. Either
        demonstrate it unreachable in production data, or extend the variant set. ⛔ `t()` throws ⇒
        **one bad row 500s the whole page**.
  - [x] ⭐ **BOUNDED-CONCURRENCY** decrypt (`mapWithConcurrency` + `DIRECTORY_DECRYPT_CONCURRENCY`),
        ⛔ **NOT "batched"** — ⚠ per-value DEKs mean ⛔ no batch exists (`handlers.ts:386-387`).
  - [x] ⭐ **Copy the list-shaped failure posture** from `handlers.ts:449-456` — *"OMIT THE NAME,
        ⛔ KEEP THE ROW"*. ⛔ Do ⛔ not re-derive one.
  - [x] ⛔ **NARROW, ⛔ never delete**, the two assertions in
        `packages/i18n/tests/sahyog-shared-dark-copy.test.ts` this AC falsifies — ⭐ the test's own
        author left the successor property in writing.
  - [x] Then: the contract field, the render under **"Nominee Name"**, the omit-the-clause rule, and
        the **measured** p95. ⛔ **NO** other bank value crosses (keys ABSENT, ⛔ never `null`).
        ⛔ **NO** join or match rule to `member_nominees` (AC7(c)).
- [x] **Task 7 — Tests** — ⭐ **RUNS LAST**, despite the number. A `live` drive appears **in the Live
      section, labelled with B's word**; `spawned` does ⛔ not; the target is ⛔ NOWHERE in any
      response (AC2 — ⚠ ⛔ **and a green token scan proves nothing here; see `D3`**); headline figures
      are internally consistent (AC3); ⛔ no ordering parameter is accepted; the empty-section
      suppression still holds **for three sections**; the scrape-test identity set updated.
  - [x] ⛔ **Also on the list, ⛔ none named at authoring:** `apps/public/tests/sahyog-copy.test.ts`
        (page.intro + the third section's keys) · `apps/public/tests/sahyog-serves.test.ts` (derives
        from `PublicSahyogDriveStatus.options`) · `apps/public/tests/sahyog-empty-section.test.ts`
        (⚠ its stage loop and its exactly-one-guard-each assertion) ·
        `packages/ui/tests/pool-progress/presenter.test.ts` (the anti-widening gate) ·
        `apps/mobile/tests/unit/self-verify-surface-render.test.ts` (⚠ a **source-scan** gate on the
        member call site) · `packages/i18n/tests/sahyog-shared-dark-copy.test.ts` (narrow, ⛔ not delete) ·
        ⭐ **`packages/contracts/tests/drive-target-ceiling-sync.test.ts`** (⚠ its **test NAME** cites
        the superseded meter — ⭐ the assertion stays, the name moves) · ⭐ **the OpenAPI determinism
        check** (`check-openapi-determinism.ts`), which **fails** until `v1.yaml` is re-emitted.
  - [x] ⭐ **Execute them** against `twt-test-pg` `:5433` — ⛔ *"written but not run"* is ⛔ not attested.
- [x] **Task 9 — The friction-budget disposition** — ⚠ 11b.11, 11b.12 and 11b.13 each landed one and
      this story had ⛔ none. ⭐ Written **AFTER** the code commit (the 11b.12 pattern); ⛔ AC-4 diffs
      **COMMITTED** history ([[project_friction_budget_baseline_ratchet]]).


### Review Findings

> ⭐ **Code review 2026-09-07** — three adversarial layers (Blind Hunter · Edge Case Hunter ·
> Acceptance Auditor) against the branch diff vs `origin/main` (34 code files, +2,938/−136).
> ⚠ Every finding below was **re-verified against the code by the reviewer**, ⛔ not accepted from a
> layer's report ([[feedback_verify_before_committing_governance_claims]]).

#### ⏳ Decisions needed

> ✅✅ **ALL FIVE ANSWERED — Trustee-ratified (DR + KB), 2026-09-07.** ⇒ recorded at
> **`2026-09-07-206`**; routed by
> `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-09-07-11b14-code-review-five-questions.md`.
> ⭐ **⛔ NO decision remains open — ⭐ all five are now PATCHES.**
>
> | Q | Ruling | What moves |
> |---|---|---|
> | **Q1** | **(A)** ⭐ the bar **prints `82%`** | `-204` cl.5's `aria-hidden` **consequence NARROWED**; ⛔ its refusal of *"412 of 500"* **STANDS** |
> | **Q2** | **(A)** ⭐ nominee name **ratified as built**, all three stages | `-205` cl.1's *"through `index_line.*`"* **DESCRIPTION amended**; ⛔ its ruling stands |
> | **Q3** | **(B)** ⭐ **exact** below ₹1 lakh | routing-note §13.5 **NARROWED** — the lakh/crore form begins at ₹1,00,000 |
> | **Q4** | **(B)** ⭐ a **Panel-authored zero-state pair**, both languages | `-204` cl.6 **⛔ not superseded** — ⭐ **SUPPLEMENTED** at the zero boundary |
> | **Q5** | **(A)** ⭐ live drives **always listed** | ⭐ **NEW** — ⛔ no prior ruling reached it |
>
> ⚠⛔ **AND ⛔ NONE OF THE FIVE WAS A DEFECT IN A RULING** — ⭐ `Q1`/`Q3`/`Q4` were rulings **correct for
> the case in front of them** meeting a case they did ⛔ not describe; `Q2` was a question `D5` left
> **explicitly open**; `Q5` was ⛔ never addressed. ⇒ the Panel **EXTENDED**, ⛔ did not reconsider.
>
> ⭐ **The prior routing text is kept below as the RECORD** ([[feedback_supersede_never_reinterpret]]):
> *"⭐⭐ ALL FIVE ROUTED TO THE TRUSTEE PANEL — 2026-09-07, ⛔ none answered by the reviewer or the dev
> agent … ⛔ NOTHING IS BLOCKED … the patch set below is INDEPENDENT of all five and may proceed."*

- [x] [Review][Decision → PATCH] ✅ **RULED (A), `-206` cl.1 — the bar PRINTS `82%`.** **The bar's fill is announced to no assistive technology** — checklist family **13(d)**, a REAL GAP triaged at AC severity. `sahyog.astro` renders `<div class="sahyog__meter" aria-hidden="true">`; a sighted visitor perceives the proportion, a screen-reader visitor gets only the participation sentence, which carries the **amount and the count but never the proportion**. ⭐ `-189` cl.2(b) ratifies the bar as a reachable rendered state. ⚠ This is a **ruled and recorded** cost, ⛔ not an oversight — `-204` cl.5 removed `{confirmed} of {total}` precisely because it named the hidden denominator, and records the cost verbatim. ⛔ But no successor a11y string exists, and ⛔ the dev agent may ⛔ not mint one. ⇒ **the Panel owes a percentage-only announcement** (a proportion names ⛔ no denominator) **or an explicit ruling that the bar stays silent.**
- [x] [Review][Decision → PATCH] ✅ **RULED (A), `-206` cl.2 — ratified as built; `-205` cl.1's DESCRIPTION amended.** **The nominee's name renders on LIVE rows, and `D5` left that question OPEN** — `sahyog-render.ts:835-843` drops only `drive_closed_at`, `close_of_cycle_framing` and `drive_index_line` for `stage === 'live'`, so `nominee_account_holder_name` renders on a **still-collecting** drive. ⚠ `D5` says in terms: *"does a Live row carry the nominee name, and where? — ⛔ Do ⛔ not assume either way."* ⭐ `-205` cl.1 says *"the public Sahyog Drive INDEX row carries the nominee's name"* with ⛔ no stage qualification, which **partly** covers it. ⛔ But the rationale lives ⛔ only in a test title. ⇒ a **new Tier-1 public exposure on an open drive** was settled by the builder. **Ratify it or narrow it.**
- [x] [Review][Decision → PATCH] ✅ **RULED (B), `-206` cl.3 — EXACT below ₹1 lakh.** **A revealed लक्ष्य below ₹1 lakh renders `₹ 0 lakh`** — the exact output **AC2** forbids (*"silence, ⛔ never `₹0`"*). `formatSahyogTargetAmount` (`sahyog-render.ts:618`) is unconditionally short-form **by ruling** (*"Expected figure always in Lakh or Crore"*), and `formatCurrencyShort` has ⛔ no sub-lakh floor. `resolveDriveTargetForPublic` guards ⛔ only `assignedCount <= 0`. ⇒ 3 assignees × `fixed_amount` ₹100 — **the story's own API fixture** — renders `₹ 0 lakh`; ₹15,000 renders `₹ 0.15 lakh`. ⚠ Latent at launch (reveal default OFF); live the moment a Superadmin flips a small Pariwar. ⇒ **the Panel owes the sub-lakh form** — silence, an exact form, or a floor.
- [x] [Review][Decision → PATCH] ✅ **RULED (B), `-206` cl.4 — a Panel-authored zero-state PAIR (the no-name variant is what stops a 500).** **A live drive with zero confirmed contributions renders *"₹ 0 and counting, by 0 colleagues—and still going strong!"*** — `sahyog-render.ts:419-421` calls `participationLine` for **every** live row with ⛔ no zero guard, and the ratified EN string is `'{amount} and counting, by {count} colleagues—and still going strong!'`. ⚠ That is the **ordinary state on day one of every drive**, on a surface that takes silence at zero everywhere else (`fundingOutcome → null`, लक्ष्य → `null`). ⛔ Suppressing it is ⛔ not free: the bar is `aria-hidden`, so a suppressed sentence leaves the row saying **nothing at all**. ⇒ **Panel copy question, ⛔ not a builder's call.**
- [x] [Review][Decision → PATCH] ✅ **RULED (A), `-206` cl.5 — live drives are EXEMPT and always listed.** **Any close-date filter silently drops the entire Live section** — `public-read.ts:854-857`'s `closedFrom`/`closedTo` conjuncts compare `DRIVE_CLOSED_AT`, which is **structurally NULL** for every live row ⇒ both comparisons fail and the Live section vanishes with ⛔ no explanatory copy (`emptyFiltered*` never fires, because archive rows remain). ⚠ Both behaviours are defensible — a live drive **has** no close date. ⇒ **a product ruling**, ⛔ not a patch.

#### 🔧 Patches

- [x] [Review][Patch] ✅ **FIXED 2026-09-08** — `(DRIVE_CLOSED_AT IS NULL) DESC` leads the sort; the false comment is **amended and NAMED**; ⭐ pinned by a live-DB test that **FAILS on the pre-fix code** (verified by revert). ⛔⛔ **LIVE DRIVES SORT BEHIND EVERY ARCHIVED DRIVE — the Live section is absent from page 1** [`packages/domain/src/pool/public-read.ts:955`] — `.orderBy(sql\`${DRIVE_CLOSED_AT(now)} DESC NULLS LAST\`, desc(pools.poolId))`. ⚠⛔ **The comment directly above it is now FALSE:** *"the predicate already restricts to closed/settled pools, so a null `driveClosedAt` here is a data anomaly."* **AC1 falsified that** — every `live` row is structurally null, and `NULLS LAST` therefore sorts live drives **after every closed and settled drive**. ⇒ once a Pariwar has more than one page of history, `sections.live` is **empty on page 1** while the template places the Live section **first, deliberately**. ⭐⭐ **This is a SIXTH Trap-6 artefact that ⛔ no draft of this story named**, and it defeats **FR-76** — the requirement the whole story exists to land. ⇒ lead with `(DRIVE_CLOSED_AT IS NULL) DESC`, and amend the stale comment ⛔ rather than deleting it.
- [x] [Review][Patch] ✅ **FIXED 2026-09-08** — scale-first (`(amount * 100) / divisor`); ⭐ pinned by the four named mismatches **and a whole-range property test**, all of which **FAIL on the pre-fix code** (verified by revert). **`formatCurrencyShort` under-states the ruled money figure — float truncation** [`packages/i18n/src/currency.ts:108`] — `Math.floor((amount / divisor) * 100)` divides in IEEE-754 **before** scaling, so a value whose exact hundredth is integral truncates one hundredth **low**. ⭐ **Executed, ⛔ not reasoned: 570 mismatches** in a ₹10L–₹10Cr sweep. ₹10,03,000 → `₹ 10.02 lakh`; ₹10,20,000 → `₹ 10.19 lakh`; ₹2,01,000 → `₹ 2 lakh` (the fraction vanishes); ₹1,13,00,000 → `₹ 1.12 crore` — ⚠ **an error of ₹1,00,000 in the crore band.** ⇒ integer-first: `Math.floor((amount * 100) / divisor)`. ⚠ Every value in `currency-short.test.ts` is float-exact, so the suite is **green on a broken function**.
- [x] [Review][Patch] ✅ **FIXED 2026-09-08** — all five checked (`amountRaisedInr`, `confirmedPercentage`, `nomineeName`, `driveTargetInr` absent-vs-null, and `district` length); ⭐ `sahyog-serves.test.ts`'s fixture FAILED FIRST because it did not model a real row. **The `.astro` structural validator was ⛔ not widened for the five new row fields** [`apps/public/src/lib/sahyog.server.ts:170-229`] — the only edit was adding `'live'` to the status literal set. `amountRaisedInr`, `confirmedPercentage`, `driveTargetInr`, `nomineeName` and the `district` length go unchecked, though this module's own comment justifies length-checking the others because *"a bare `typeof` check … defeated this module's own ⛔ NEVER THROWS guarantee one function later."* ⇒ on a rolling deploy where `apps/public` ships ahead of `apps/api`: an absent `amountRaisedInr` reaches `formatCurrency(undefined)` which **throws in unguarded frontmatter ⇒ a 500 for the whole page**, ⛔ not the outage page the module promises; `driveTargetInr: null` (rather than absent) passes the `!== undefined` guard at `sahyog-render.ts:427` into `formatCurrencyShort(null)` ⇒ another 500; an absent `nomineeName` reads as **present** to `selectIndexLineVariant` and renders *"…for , nominee of Late X"*.
- [x] [Review][Patch] ✅ **FIXED 2026-09-08** — the page now asks `visibilityOf(…, percentFieldId, …)`; ⭐ the field's FIRST consumer is `-206` cl.1's printed figure. **`drive_progress_percentage` is a governed matrix field with ⛔ NO visibility gate** [`apps/public/src/pages/sahyog.astro`] — declared at `public-vs-private-matrix.yaml:789` and `surface-fields.ts:413`, but a repo-wide grep returns **⛔ zero `visibilityOf(…, 'drive_progress_percentage', …)` calls**; the bar rides `drive_participation_line`'s column verdict instead. ⚠⛔ **This is the identical defect the page guards for `drive_status` at `:468` with an explicit throw** — and this story edited that very guard's comment without adding the equivalent for the field it introduced. ⇒ flipping the tier to `authenticated_member` suppresses **⛔ NOTHING** and the tier-leak gate stays **GREEN**.
- [x] [Review][Patch] ✅ **FIXED 2026-09-08** — `Math.floor`; ⭐ 199/200 is 99. ⚠ TWO shipped assertions reversed by it and are **amended with prior text kept**. **`Math.round` paints a full bar on an incomplete drive** [`packages/domain/src/pool/public-read.ts:604`] — `Math.min(100, Math.round((confirmed / assigned) * 100))`. 199 of 200 → `99.5` → **`100`**: a visually complete bar and a wire value of `100` on a drive still collecting, beside *"and counting"*. At the other end 1/300 → `0` — an empty bar beside a sentence naming a contributor. ⇒ `Math.floor`, matching the *"⛔ never overstate"* posture ruled two files over.
- [x] [Review][Patch] ✅ **FIXED 2026-09-08** — the read is stage-gated to `live`, and the quarantine comment that claimed the opposite is **amended and NAMED**. **`driveTargetInr` is serialized on Closed and Verified rows, and the quarantine comment says it is not** [`apps/api/src/modules/public-pages/handlers.ts:470`, `packages/domain/src/pool/public-read.ts:1005-1007`] — `resolveDriveTargetForPublic` gates on `revealToPublic` and `assignedCount > 0` but ⛔ **not on stage**; the handler spreads the key for **every** row. ⛔ Only the renderer gates on `status === 'live'` (`sahyog-render.ts:427`). ⇒ the governed figure sits in the **JSON payload** of rows whose ruled slot is Live-only — invisible in HTML, present to anyone reading the API. ⚠⛔ **And the load-bearing quarantine comment states the opposite in terms:** *"`expectedTotal` … ⛔ it does ⛔ not reach a response body."* ⭐ Contained at launch ⛔ only because the switch is default-OFF for every Pariwar.
- [x] [Review][Patch] ✅ **FIXED 2026-09-08** — `fixedAmount <= 0` returns `null`, the same silence a zero-assignee pool already gets. **A `fixed_amount` of `0` 500s the route** [`packages/domain/src/pool/public-read.ts:637-638`] — `pools.fixed_amount` carries ⛔ no positivity CHECK (migration 0115 says so). `resolveDriveTargetForPublic` returns `assignedCount * 0 === 0`, the handler spreads it (`0 !== null`), and the contract is `z.number().int().positive().optional()` ⇒ **Zod response validation fails ⇒ 500.** ⇒ guard `fixedAmount <= 0` alongside the existing `assignedCount <= 0`.
- [x] [Review][Patch] ✅ **FIXED 2026-09-08** — `SeedDriveSpec` gained `nomineeName`; ⭐ the p95 now measures **20** decrypts (7.2ms) and ASSERTS every row decrypted. ⭐ THREE new API tests cover the decrypt, the absence signal, and the *omit-the-name-keep-the-row* arm. ⚠⛔ **AC7(b)'s p95 measures the PRE-STORY index — the nominee decrypt it names is ⛔ never seeded** [`apps/api/tests/integration/public-pages/sahyog-drive.spec.ts:1071-1120`] — the test seeds ten drives with `authorised: true`, which is the **deceased-member** name basis. ⭐ `SeedDriveSpec` (`:36-54`) has **⛔ no nominee-account option at all**, and this file is ⛔ **not** among those touching `claim_nominee_bank_accounts` ⇒ `nomineeAccountHolderNameCiphertext` is `null` for all ten rows and `handlers.ts`'s `if (… !== null)` decrypt branch **⛔ never executes**. ⇒ the **`5.6ms` figure in the Dev Agent Record attests the volume this story did ⛔ NOT add**, and the *"50 → up to 100 decrypts"* claim is **unmeasured**. ⚠⛔ **And ⛔ no API-level test exercises the new decrypt at all** — neither a decrypted name reaching the wire nor the loudly-documented *"omit the name, keep the row"* catch; `nomineeName` appears in the exact-key-set assertion ⛔ only as a `null`. ⭐ The domain read **is** covered (`sahyog-drive-public-read.spec.ts` seeds the ciphertext); ⛔ the decrypt is not. ⇒ **seed a nominee row and re-measure, or record the figure as un-attested** ([[feedback_record_unattested_no_backfill]]) — ⛔ never both.
- [x] [Review][Patch] ✅ **CORRECTED 2026-09-08** — a table in `-204` names where each was in fact answered; ⭐ prior text kept verbatim. ⛔ A RECORD fix, ⛔ not a ruling. **`2026-09-07-204` cl.12 publishes four already-ruled items as OPEN, and the code implements them** [`.decision-log.md`] — cl.12 records as *"⏳ open"*: where लक्ष्य renders, one-sentence-or-two, whether a `₹` appears, and the rounding rule. ⭐ All four were answered by the Panel in the routing note **§12.1 answers 1-4 / §13.4 / §13.5 / §17.1**, committed at `93410cda` — **⛔ before** the Task-0 entry at `4966ebc6`. The shipped copy implements the §12/§13 answers while citing cl.6, which does ⛔ not contain them. ⇒ the permanent record says four things are undecided that the surface has **already decided**. ⚠ The Dev Agent Record diagnoses this staleness in the story header, ⛔ then reproduces it in the decision log.
- [x] [Review][Patch] ✅ **FIXED 2026-09-08** — membership-by-identity replaces the sum; the header test now pins the ACCESSOR and proves the drop against the other stage; the ₹10-lakh boundary is pinned (`>=` vs `>`); and the `sahyog-shared` live-row keys now resolve through the REAL `t()`, including that `zero_line.full` THROWS without its token. **Four tests assert strictly less than their names claim** [`apps/public/tests/sahyog-live-section.test.ts`] — (a) *"the header and the cells are dropped TOGETHER — ⛔ never a blank column under a label"* only loops `expect(col.headerLabel).toBeTruthy()`; it ⛔ never touches `valueOf` and would pass unchanged if headers and cells **did** diverge. (b) *"appears in EXACTLY ONE section"* asserts ⛔ only `live.length + active.length + archive.length === 3` — a row duplicated into two sections while another vanished still sums to 3, and duplication under contradictory headings is the **named historical defect** this test claims to pin; assert per-section membership by `publicToken` ([[project_live_db_test_gotchas]]). (c) the ruled **₹10-lakh boundary** is pinned by ⛔ nothing — `formatSahyogLiveAmount` / `formatSahyogTargetAmount` are referenced by ⛔ no test, though the doc-block insists *"THE TEST IS `>=`, ⛔ NOT `>`"*; flipping it is a green build. (d) the two new **`sahyog-shared`** keys (`live_line`, `drive_target`), resolved on **every** Live row, are ⛔ never resolved through the real `t()` in any test — ⚠ precisely the *"`{{max}}` vs `{max}`"* defect class that made `/members` throw on every request at 11a.2.
- [x] [Review][Patch] ✅ **FIXED 2026-09-08** — the `else` catch-all named and the real protection located; *"just below"* → ABOVE; the dead `?? ''` fallbacks removed so an absent token returns SILENCE, ⛔ never a holed sentence; the लक्ष्य wrapper moved INSIDE its matrix verdict; `district` length-checked; the duplicate multiplication left with a note. **Six comment/dead-code inaccuracies in load-bearing prose** — (a) `sahyog-render.ts:493-497` and `:401-406` **both** end in an `else`/final arm mapping an unknown token to **Closed**, while the comment at `:493-494` claims *"⛔ no `else` catch-all"* — the real protection is `sahyog.server.ts:212`'s literal set, ⛔ not where the comment says; (b) `handlers.ts:71` says `nomineeName` is *"resolved just below the base object"* — it is resolved **above** it; (c) the `?? ''` fallbacks at `sahyog.astro:1114,1134,1144,1150` are **dead today** (`selectIndexLineVariant` guarantees non-null) and would convert a loud `t()` throw into *"…for , nominee of Late X"* — ⛔ inverting the ruled failure mode; (d) the `drive_target` `<p>` wrapper at `:701-710` sits **outside** its `MatrixField`'s visibility verdict ⇒ an empty wrapper a scraper can diff — the exact shape `visibleSahyogColumns` exists to prevent; (e) `district === ''` is ⛔ not length-checked at `sahyog.server.ts:214` though `publicToken` and `poolCanonicalIdentifier` are ⇒ *"who served in  district"*; (f) `assignedCount * fixedAmount` is written **twice** (`public-read.ts:638` and inline at `:1033`) ⇒ ⛔ no behavioural difference today, ⚠ the two can drift.

#### 🔧 Patches — ⭐ **FIVE MORE, descending from `2026-09-07-206`** (⛔ none was a review finding; ⭐ each is a RULING to build)

- [x] [Review][Patch] ✅ **BUILT 2026-09-08** — visible text beside the bar, LATIN in both locales, ⛔ no i18n key; the bar stays `aria-hidden` and ⛔ no `progressbar` role is minted. ⭐⭐ **`-206` cl.1 — THE BAR PRINTS `82%`** [`apps/public/src/pages/sahyog.astro`, `apps/public/src/lib/sahyog-render.ts`] — render `confirmedPercentage` as **visible text** beside the bar. ⭐ **LATIN numerals in BOTH locales** — it is `formatCount`-class **operational data** (amendment-A2) ⇒ ⛔ **no new i18n key, ⛔ no translation, ⛔ no locale arm.** ⭐ The bar's `aria-hidden` **STAYS** (the decorative div carries no role); ⛔ the figure sits **outside** it as real text, so ⛔ one string serves both senses. ⚠⛔ **`-204` cl.5's refusal of `active_contribution.progress` / `.progress_a11y` is ⛔ UNCHANGED** — ⛔ neither key may be resolved here, ⛔ ever. ⭐ It renders under the existing `drive_progress_percentage` matrix id (⇒ ⭐ **this is what finally gives that field a consumer** — see the un-gated-field patch above).
- [x] [Review][Patch] ✅ **BUILT 2026-09-08** — exact below ₹1,00,000, lakh/crore at and above; ⭐ a PROPERTY test proves ⛔ no reachable target renders a zero word-form. ⭐⭐ **`-206` cl.3 — लक्ष्य IS EXACT BELOW ₹1 LAKH** [`packages/i18n/src/currency.ts`, `apps/public/src/lib/sahyog-render.ts:618`] — `formatSahyogTargetAmount` gains the boundary: **below ₹1,00,000 → `formatCurrency` exact** (`₹ 300`); **at and above → `formatCurrencyShort`** (`₹ 8 lakh`). ⚠⛔ **§13.5's *"always Lakh or Crore"* is NARROWED, ⛔ not deleted** — ⭐ amend the doc-block **naming** the prior text, and ⛔ keep its *"⛔ do ⛔ not align the two rules"* warning, which still holds **above** the boundary. ⛔ `₹ 0 lakh` must ⛔ never render again — ⭐ pin it.
- [x] [Review][Patch] ✅ **BUILT 2026-09-08** — both ratified strings landed in `sahyog-shared` (⛔ neither invented nor translated here); the render branches on the **COUNT**; ⭐ **both** arms pinned, including the `no_family` arm that stops the 500. ⭐⭐ **`-206` cl.4 — THE ZERO-STATE PAIR** [`packages/i18n/locales/{en,hi}/sahyog-shared.json`, `apps/public/src/lib/sahyog-render.ts`, `apps/public/src/pages/sahyog.astro`] — **TWO** Trustee-ratified strings, ⛔ neither invented nor translated here: `zero_line.full` (*"Late {family_name}'s family awaits your support."* / *"स्व० {family_name} का परिवार आपके सहयोग की प्रतीक्षा कर रहा है।"*) and `zero_line.no_family` (*"Family awaits your support."* / *"परिवार आपके सहयोग की प्रतीक्षा कर रहा है।"*). ⭐ A Live row with `confirmedContributionCount === 0` renders the zero pair **instead of** `live_line`. ⛔⛔ **THE VARIANT CHOICE IS LOAD-BEARING, ⛔ NOT COSMETIC** — `deceasedMemberName` is **`.nullable()`** and **`t()` THROWS** on an unsupplied token ⇒ ⛔ resolving `zero_line.full` on an unconsented drive **500s the WHOLE PAGE**. ⭐ Same shape as `selectIndexLineVariant`; ⭐ pin **both** arms.
- [x] [Review][Patch] ✅ **BUILT 2026-09-08** — both conjuncts exempt `current_state = 'live'`; ⭐ pinned on `closedFrom` **and** `closedTo`, both **FAILING on the pre-fix code** (verified by revert). ⭐⭐ **`-206` cl.5 — A CLOSE-DATE FILTER ⛔ NEVER HIDES A LIVE DRIVE** [`packages/domain/src/pool/public-read.ts:853-858`] — the `closedFrom` / `closedTo` conjuncts gain a **live exemption**, because `DRIVE_CLOSED_AT` is **structurally NULL** for a live pool and NULL fails **both** comparisons. ⭐ Exempt on **`pools.current_state = 'live'`**, ⛔ not on `IS NULL` — ⚠ the two differ for a pool whose close event is **after the injected `now`**, and the ruling is about **live drives**, ⛔ not about missing dates.
- [x] [Review][Patch] ✅ **DONE 2026-09-08** — the matrix YAML prose amended and NAMED; ⛔ no behaviour changed. ⭐ **`-206` cl.2 — AMEND `-205` cl.1's DESCRIPTION AT ITS CODE SITES** [`packages/contracts/public-pages/public-vs-private-matrix.yaml`, `packages/contracts/src/public-pages/matrix.ts`] — ⛔ **⛔ NO behaviour changes**: the nominee name **already** renders on all three stages and that is now **RULED**. ⭐ What moves is the **stated ground** — any prose saying the name renders *"through `index_line.*`"* is **amended and NAMED**, because on a Live row `index_line.*` is ⛔ not rendered at all and the name renders as its **own cell**. ⛔ Amend, ⛔ never overwrite ([[feedback_supersede_never_reinterpret]]).

#### ✅ Review closure — ⭐ **16 of 16 patches applied, 2026-09-08**

> ⭐⭐ **⛔ NO review finding remains open.** ⭐ 5 decisions ruled (`2026-09-07-206`) · ⭐ 16 patches
> applied · ⏸ 2 deferred with named triggers · ⭐ 1 dismissed.
>
> ⚠⛔ **EVERY new test was run against the PRE-FIX code and CONFIRMED to FAIL** — ⛔ a test green on
> both sides pins nothing, which is the defect class this review reported **four** times. ⭐ Verified
> by reverting the source: **3** domain live-DB tests, **5** currency tests, and
> `sahyog-serves.test.ts`, which failed first because its fixture did not model a real API row.
>
> **Attested, ⛔ not asserted** — live DB `twt-test-pg` `:5433`:
> `turbo typecheck` **20/20** · `turbo lint` **20/20** · `@twt/domain` **3333** (269 files, serial) ·
> `@twt/contracts` **1104** · `@twt/public` **546** · `@twt/api` public-pages **71** ·
> `contracts:check-openapi-determinism` ✓.
>
> ⭐ **AC7(b) RE-MEASURED, and the prior figure is NAMED as vacuous:** the recorded **5.6ms** was
> taken over ten drives whose nominee ciphertext was `null` — ⛔ the decrypt branch never ran, so it
> measured the **pre-story** index. ⇒ ⭐ **7.2ms** (n=30, 10 drives × **2** decrypts = 20; median
> 5.3ms, max 9.7ms), and the test now **ASSERTS** every row came back decrypted.
> ⚠ **The limit still stands:** the harness uses `_setup.ts`'s local encryption provider ⇒ ⛔ **not**
> production KMS latency ([[project_measured_validation_framework]]).
>
> ⚠⛔ **AND ONE CORRECTION TO THIS STORY'S OWN RECORD:** the Debug Log's DSN
> (`postgresql://twt_dev_app@127.0.0.1:5433/twt_dev`) carries ⛔ **no password** and fails SASL.
> ⭐ The working one is documented at `packages/domain/src/test-utils/integration-setup.ts:34` —
> `twt_dev_app:devpass`. ⛔ Copying the story's version does ⛔ not run the suite.

#### ⏸ Deferred

- [x] [Review][Defer] **The Trap-10 divergence is recorded ONE-SIDEDLY** [`packages/contracts/src/public-pages/sahyog-drive.ts`] — deferred, cross-story. ⚠ **AC2 orders** the `confirmedPercentage` divergence recorded *"here **and in `11b-3b`'s Task 0 annotation"*; **Task 6 forbids** it: *"⛔ Do ⛔ not amend `11b-3b`'s file from here."* ⭐ The dev correctly followed the **Task** ([[feedback_spec_edits_must_propagate_to_tasks]]) ⇒ a reader of `11b-3b` still meets **AC3b**'s *"it needs its own decision"* with ⛔ no pointer back to D's opposite posture. ⇒ **`11b-3b`'s own Task 0 owes the back-reference** ([[feedback_circular_deferral_between_sibling_stories]]).
- [x] [Review][Defer] **`amountRaisedInr` has ⛔ no matrix field id of its own** [`apps/public/src/lib/surface-fields.ts`] — deferred, pre-existing shape. `SAHYOG_DRIVE_ROW_FIELD_IDS` gains five ids, ⛔ none naming the rupee figure; it is disclosed ⛔ only *inside* `drive_participation_line` and `drive_index_line`, both `pii_tier: 3`. ⭐ Defensible — the display row ⛔ never carries the raw number, so `deriveFieldIds` cannot throw. ⚠ But the tier-leak scan classifies **the sentence**, ⛔ not the figure the sentence contains.

#### 🔁 Code review — Chunk A (data & logic layer), 2026-09-08

> ⭐ **Second pass, narrowed to the data/logic slice** — `packages/domain/src/pool/public-read.ts`
> + specs, `packages/contracts/**`, `openapi/v1.yaml`, `packages/i18n/**`, the public-vs-private
> matrix (21 files). Three adversarial layers (Blind Hunter · Edge Case Hunter · Acceptance
> Auditor) against the branch diff vs `main`; every finding re-verified against the working tree
> ([[feedback_verify_before_committing_governance_claims]]). ⛔ The `apps/public` render surface and
> `apps/api` handlers are a **separate chunk, ⛔ not yet reviewed**.
>
> ⭐⭐ **Theme: the 2026-09-07 pass fixed a bug in one file and left the parallel instance in
> another.** `formatCurrencyShort`'s divide-first was fixed — `driveConfirmedPercentage`'s was not.
> `resolveDriveTargetForPublic` gained a `fixedAmount <= 0` guard — `amountRaisedInr` / `expectedTotal`
> did not. `-206` cl.1 / cl.3 amended the render doc-blocks — the matrix YAML and the i18n
> `$comment`s still carry the superseded text.

- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — integer-first (`Math.floor((confirmed * 100) / assigned)`); comment amended and NAMED. Domain suite 3333 green. **`driveConfirmedPercentage` divides before scaling — the public bar understates by a whole point** [`packages/domain/src/pool/public-read.ts:613`] — `Math.min(100, Math.floor((confirmedContributionCount / assignedCount) * 100))` divides in IEEE-754 first, so `(29, 100)` returns **28**, `(57, 100)` → 56, `(29, 50)` → 57 (Edge Hunter: 40 such pairs for denominators ≤ 1000). The identical bug was fixed in `formatCurrencyShort` on 2026-09-07 (scale-first), and this function's own comment cites that fix as the posture it shares — the ordering was never applied here. ⇒ `Math.min(100, Math.floor((confirmedContributionCount * 100) / assignedCount))`. ⚠ `-206` cl.1 now prints this figure as visible text beside the bar, so the wrong number is on screen. Every pair in `sahyog-drive-listing-predicate.test.ts` is float-exact ⇒ the suite is green on the bug.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — `deliveredTotal = Math.max(0, …)`; `fundingOutcome` guard widened to `assignedCount === 0 || r.fixedAmount <= 0`; comments name the review finding. Domain suite 3333 green. **`amountRaisedInr` and `expectedTotal` are unguarded for `fixed_amount <= 0`; only `resolveDriveTargetForPublic` got the 2026-09-07 guard** [`packages/domain/src/pool/public-read.ts:1026`, `:1099`] — `pools.fixed_amount` carries ⛔ no positivity CHECK (migration 0115). `deliveredTotal = confirmedContributionCount * r.fixedAmount` → a negative `fixed_amount` yields a negative `amountRaisedInr`, which `z.number().int().nonnegative()` rejects ⇒ **500 for the whole Pariwar index** — the exact failure mode the target-path guard was added to prevent. `fixed_amount === 0` ⇒ `amountRaisedInr: 0` (semantically false) and `expectedTotal = assignedCount * 0 = 0` ⇒ `classifyCycleOutcome(0 >= 0)` returns a non-null vacuous `fully_funded` on a live drive — the `assignedCount === 0` guard beside it does not cover this input. ⇒ extend the `fixedAmount <= 0` treatment (silence / null, as the target path does) to the amount and the classification.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — description amended and NAMED per `-206` cl.1; contracts 1104 green. ⚠ **Chunk-B follow-up:** `apps/public/tests/integration/public-pages/scrape-test.spec.ts:959-960` repeats the same stale claim in a *test comment* — flag it in the Chunk B review. **Matrix YAML `drive_progress_percentage` description still says "the value never renders as text" — superseded by `-206` cl.1** [`packages/contracts/public-pages/public-vs-private-matrix.yaml:810-813`] — the description reads *"IT IS A NUMBER, ⛔ NOT COPY — the BAR'S WIDTH is the disclosure and the value never renders as text … no a11y string names a hidden figure."* `-206` cl.1 (BUILT, this branch) renders `confirmedPercentage` as **visible text beside the bar, under this exact matrix id**. The sibling `-206` cl.2 amendment *was* applied to `nominee_account_holder_name` in this file; this one was missed. ⇒ amend-and-name per [[feedback_supersede_never_reinterpret]] ([[feedback_closure_language_precision]]) — machine-read governance artifact.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — both `$comment.drive_target` strings amended and NAMED per `-206` cl.3 (exact below ₹1 lakh, short form at/above); i18n 95 green, JSON valid. **i18n `$comment.drive_target` (en + hi) still states the "always lakh/crore" rule superseded by `-206` cl.3** [`packages/i18n/locales/en/sahyog-shared.json:16`, `packages/i18n/locales/hi/sahyog-shared.json:16`] — both read *"`{amount}` is ALWAYS the short lakh/crore form … a ₹8,00,000 target renders ₹8 lakh"*. `-206` cl.3 narrowed this: below ₹1,00,000 the target renders the exact form (`₹ 300`), lakh/crore only at and above. The cl.3 patch amended `formatSahyogTargetAmount`'s doc-block but not these two `$comment` sites ⇒ a dev verifying against the shared-copy comment builds to the wrong rule. Amend-and-name.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — `formatCurrencyShort` now throws for `amount > 0 && amount < LAKH` (`0` left as-is deliberately); 3 new pinned test cases; i18n green. **`formatCurrencyShort` has no sub-₹1-lakh floor — renders `₹ 0 lakh` for any amount below ₹1,00,000** [`packages/i18n/src/currency.ts:122-129`] — `formatCurrencyShort(300, 'en')` → `"₹ 0 lakh"`; `formatCurrencyShort(15000, 'en')` → `"₹ 0.15 lakh"`. `-206` cl.3 put the boundary in the chunk-B wrapper (`formatSahyogTargetAmount`), so the acute bug is handled upstream and the pin lives there — but the primitive itself still states a false zero for a non-zero figure, and it already throws for the two other precondition violations (negative, non-finite). ⇒ throw (or handle exactly) for `amount < LAKH`. `currency-short.test.ts`'s property sweep starts at exactly ₹1 lakh; the whole sub-lakh band is untested.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — `resolveDriveTargetForPublic` returns `null` when `assignedCount * fixedAmount > MAX_DRIVE_TARGET_INR` (imported from the domain's own `drive-target.js`, no new package boundary); comment reconciled. Domain 3333 green, typecheck clean. **Derived `driveTargetInr` bypasses the `MAX_DRIVE_TARGET_INR` sanity ceiling that the admin setter enforces** [`packages/contracts/src/public-pages/sahyog-drive.ts` (`driveTargetInr` field), `packages/domain/src/pool/public-read.ts:654`] — `DriveTargetInr` (the setter) is `.positive().max(MAX_DRIVE_TARGET_INR)` (₹10 crore, "data-sanity ceiling"); the derived public field is only `.positive().optional()` and `resolveDriveTargetForPublic` returns `assignedCount * fixedAmount` unclamped. A large revealed pool (e.g. 5,000 × ₹30,000 = ₹15 crore) renders above the ceiling, and `currency.ts:126`'s `amount * 100` overflow-safety argument explicitly rests on "`MAX_DRIVE_TARGET_INR` is ₹10 crore" — an assumption the derived path bypasses. ⇒ clamp in the resolver (null / silence above the ceiling, consistent with the rest of the target path) and reconcile the `currency.ts` comment.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — doc-block softened: "share a DENOMINATOR and cannot drift on the ratio" + an explicit "can differ by one point, by ruling" note; prior overclaim NAMED. No code change; typecheck clean. **`driveConfirmedPercentage` doc-block claims it "CANNOT disagree" with the member card, but the bar floors and the card rounds** [`packages/domain/src/pool/public-read.ts:584-590`] — the block asserts *"IT IS THE SAME NUMBER AS THE SHIPPED MEMBER CARD'S (`min(100, round(…))`) … the public bar and the member card ⛔ CANNOT disagree for the same pool. ⛔ Do ⛔ not add a reconciling guard."* Same denominator (`rosterSize == assignedCount`), but `(2, 3)` → card `round(66.6) = 67`, bar `floor(66.6) = 66`. The `Math.floor` is ruled ("never overstate") and correct; the identity claim in the comment is not. ⇒ soften to "same denominator; may differ by ≤1 point by rounding direction". ⚠ If the Panel intends member == public exactly on this row, that is a separate escalation, not a code fix.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — YAML `decision:` and the `public-pages.test.ts` expected string both now `2026-09-07-205 cl.1`, matching `matrix.ts` and the `sahyog-vivran` sibling's precision. Contracts 1104 green. **Decision-id for the new allowlist exception is inconsistent — `2026-09-07-205 cl.1` in `matrix.ts`, `2026-09-07-205` in the YAML and the test** [`packages/contracts/src/public-pages/matrix.ts:361`, `packages/contracts/public-pages/public-vs-private-matrix.yaml` (`nominee_account_holder_name` on `sahyog-drive`), `packages/contracts/tests/public-pages.test.ts:520`] — the refinement only checks `(surface, field)` key membership, so nothing breaks — but the sibling `sahyog-vivran` entry carries `2026-09-04-190 cl.2` consistently in all three, and the surrounding comments make a point of naming *"every pair with its decision id"*. ⇒ align the YAML `decision:` and the test string to `2026-09-07-205 cl.1`.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — `formatCurrencyShort` now guards `!Number.isInteger` and `amount >= 1e15` (parity with `formatCurrency` / `formatCount`); 1 new pinned test case. i18n green. **`formatCurrencyShort` does not validate integer input, unlike its sibling `formatCount`** [`packages/i18n/src/currency.ts:83-93`] — guards `!Number.isFinite` and `< 0` only; `formatCount` also guards `!Number.isInteger`. The "scale first, `amount * 100` is EXACT" correctness claim rests on "callers pass integer paise-free rupees", unenforced, and there is no upper-range guard (`formatCurrency` throws at `≥ 1e15`). ⇒ add `Number.isInteger` + an upper bound for parity.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — `ct-nominee-rank-2-` added to the banned-substring list, with a comment on why (the `ORDER BY account_rank ASC LIMIT 1` read). Domain live-DB suite 3333 green. **Test "reads ONLY the holder name" does not exclude the rank-2 ciphertext** [`packages/domain/tests/integration/pool/sahyog-drive-public-read.spec.ts`] — the banned-substring list is `['ct-acct-', 'ct-ifsc-', 'Test Bank', 'Test Branch']`; the fixture seeds `accountHolderNameCiphertext = ct-nominee-rank-2-<poolId>` for the second account but the test never asserts `ct-nominee-rank-2-` is absent. A regression returning the rank-2 name (or both concatenated) is only partly caught. ⇒ add the assertion.
- [x] [Review][Defer] **Offset pagination + live-first ordering can duplicate or drop rows across pages when a drive goes live mid-pagination** [`packages/domain/src/pool/public-read.ts:1007` (offset), `:1059` (order-by)] — deferred, inherent to offset pagination (the same pattern the directory surfaces use). Live rows now sort first and are the volatile part of the list, so a new `live` row shifts every subsequent row down one. Proper fix = cursor pagination (out of scope). Trigger to revisit: a cursor-pagination pass on the public list surfaces.
- [x] [Review][Defer] **Contract `nomineeName: z.string().min(1).nullable()` 500s on a decrypted-but-empty name** [`packages/contracts/src/public-pages/sahyog-drive.ts` (`nomineeName` field)] — deferred to the Chunk B (`apps/api`) review. The decrypt lives in `apps/api/src/modules/public-pages/handlers.ts`; a ciphertext that decrypts to `""` / whitespace is neither `null` nor a throw and fails `.min(1)` ⇒ response-validation 500 for the whole page. The "omit the name, keep the row" posture wants `"" → null` normalization at the decrypt site. Trigger: the Chunk B review.
- [x] [Review][Defer] **`sahyog-drive.json` `section.active.title` / `section.archive.title` / `table.caption.*` hardcode stage names beside the new compliant `section.live.title`** [`packages/i18n/locales/en/sahyog-drive.json`, `hi` mirror] — deferred, pre-existing strings not introduced by this story. The file's own `$comment` warns *"two sources is exactly how 'Active' came to mean two different things"*; `section.live.title` correctly sources `{stage}` from `sahyog-shared` while its siblings do not. Trigger: any story that touches the section-title copy.

#### 🔁 Code review — Chunk B (public/API surface), 2026-09-08

> ⭐ **The other half of the 2026-09-08 review** — `apps/api/src/modules/public-pages/handlers.ts` + its
> integration spec, `apps/public/src/**` (`sahyog-render.ts`, `sahyog.server.ts`, `surface-fields.ts`,
> `sahyog.astro`), `apps/public/tests/**` (14 files, ~2,962 diff lines). Three adversarial layers;
> every finding re-verified against the working tree. ⭐ The Auditor's read: *"a careful, heavily-tested
> implementation — every headline AC obligation is met."* Findings are two product questions plus
> hardening of the never-throw validator and gate coverage.

- [x] [Review][Decision → PATCH] ✅ **RULED (A) — Trustee Panel (DR + KB) 2026-09-08, Decision `2026-09-08-207` cl.1. APPLIED same day.** `confirmedPercentage` becomes a **Live-row datum**: contract `.nullable()`, domain read gated on `r.currentState === 'live'`, `sahyog.server.ts` validator accepts `null`. An archived drive's roster size can ⛔ no longer be recovered from the JSON route. ⛔ `2026-09-07-206` cl.1 NOT reversed — the Live-row `82%` still crosses. Contracts 1104 · domain 3333 · public 547 · api 1219 green; OpenAPI deterministic. **`confirmedPercentage` is on the JSON wire for Closed and Verified rows — the matrix rules it "null on Closed and Verified"** [`apps/api/src/modules/public-pages/handlers.ts:465`, `packages/contracts/src/public-pages/sahyog-drive.ts:245`, `packages/domain/src/pool/public-read.ts:1041`] — the contract is `z.number().int().min(0).max(100)` (non-nullable, always present); the domain read computes it unconditionally; the handler spreads it for every row. The render layer nulls it for non-live rows (`toDisplayRow: row.status === 'live' ? … : null`) and the Chunk-A `drive_progress_percentage` matrix description says *"⛔ LIVE rows only; `null` on Closed and Verified"* and *"THE DENOMINATOR ITSELF NEVER CROSSES THE WIRE"*. On the wire, a closed/verified row carries `confirmedContributionCount` **and** `confirmedPercentage` ⇒ `assignedCount ≈ round(count / pct × 100)` — the pool roster size — is recoverable for every archived drive by hitting the JSON route. The recoverability is ruled *acceptable for live rows* (`2026-09-07-204` cl.1); the matrix says null for archived rows and the code does not do it. **Options: (a)** gate the field to live-only on the wire — contract → `.min(0).max(100).nullable()`, domain read gates it like `driveTargetInr`, render simplifies (matches the matrix, touches contract + domain + handler + validator + several tests); **(b)** accept always-present and amend the matrix's "null on Closed and Verified" line — AC2's own text says "AC2 ships a server-computed `confirmedPercentage` on the public wire" with no stage qualifier, and the roster-recovery is already accepted for live rows.
- [x] [Review][Decision → PATCH] ✅ **RULED (B) — Trustee Panel (DR + KB) 2026-09-08, Decision `2026-09-08-207` cl.2. APPLIED same day.** A `closed` / `verified` row with `amountRaisedInr === 0` renders ⛔ **no `index_line.*` sentence** — silence, the same posture `2026-09-07-205` cl.6 gives this sentence. ⛔ Option A (a bespoke zero-state pair) declined; ⛔ Option C (accept "₹ 0 contributed…") declined. One branch in `driveIndexLine` (`|| row.amountRaisedInr === 0`); ⛔ no new copy. Public 547 green (control test pins the funded row still renders). **A Closed/Verified drive that raised ₹0 renders "₹ 0 contributed by colleagues for [named nominee], nominee of Late [named family], who served in [district] district"** [`apps/public/src/lib/sahyog-render.ts:443-446`, `:461-465`, `formatSahyogLiveAmount:638-645`] — the live path has a `confirmedContributionCount === 0` branch that swaps in the Panel-authored zero-state pair (`zero_line.*`, `-206` cl.4, authored specifically to avoid "₹ 0 and counting"). The Closed/Verified path (`driveIndexLine` → `selectIndexLineVariant` → `index_line.full`) has **no** zero-state analogue: `amountRaisedInr: 0` → `formatCurrency(0, 'en')` → `"₹ 0"` interpolated beside two named private individuals on a public page. Reachable and fully contract-valid (a closed drive whose assignees never confirmed a contribution). **Options: (a)** Panel authors a Closed/Verified zero-state string; **(b)** rule "₹ 0 contributed" acceptable for a genuinely-unfunded closed drive; **(c)** suppress the sentence for `amountRaisedInr === 0` on Closed/Verified rows (silence, like the double-absence case). The dev agent may not mint the copy — needs a ruling.

- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — `Number.isInteger` + range on `confirmedContributionCount` (≥0), `amountRaisedInr` (≥0), `confirmedPercentage` (0–100), `driveTargetInr` (int >0); astro meter-fill clamped 0–100. `@twt/public` 546 green, typecheck clean. **`isSahyogDriveResponse` guards the new numeric fields with `typeof === 'number'` only — no `Number.isInteger` / range, so a malformed body 500s the page instead of the outage arm** [`apps/public/src/lib/sahyog.server.ts:218`, `:233-237`] — the validator's whole purpose is "never throw, serve the outage page". Chunk A hardened `formatCount` (throws non-integer) and `formatCurrencyShort` (throws non-integer, `>= 1e15`, sub-₹1-lakh). Now an out-of-contract body (rolling deploy / proxy rewrite — the module's stated threat model) with `confirmedContributionCount: 12.5` → `formatCount` throws in astro frontmatter → **HTTP 500 for every visitor**; `confirmedPercentage: -5` → `--sahyog-meter-fill:-5%` → `width:auto` → a **full bar** + a `"-5%"` label; `driveTargetInr: 0` → `"Expected: ₹ 0"` on a revealed row. ⇒ add `Number.isInteger` + range checks: `confirmedContributionCount` (≥0), `amountRaisedInr` (≥0), `confirmedPercentage` (int, 0–100), `driveTargetInr` (int, >0); + clamp the astro meter-fill to 0–100 as defense-in-depth. The validator comment (`:223-232`) already claims these "fall to the OUTAGE arm here" — they don't yet.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — validator `deceasedMemberName` / `district` / `nomineeName` → `.trim().length > 0`; handler `deceasedMemberName` → `name.trim() || null` (matches the district/nominee posture). `@twt/api` 1219 green. **Validator name/district length checks are `.length > 0`, not `.trim().length > 0`; the API's `deceasedMemberName` normalization is `=== ''`, not `.trim()`** [`apps/public/src/lib/sahyog.server.ts:184`, `:217`, `:236`; `apps/api/src/modules/public-pages/handlers.ts:530`] — the Chunk-A-era pass hardened `district` against `''` because "an empty district renders 'who served in  district' inside a ratified sentence". A whitespace-only `deceasedMemberName` / `district` / `nomineeName` still passes (`'   '.length > 0` is true) and `selectIndexLineVariant` treats `'   ' !== null` as present ⇒ "…nominee of Late    , who served in     district." and `zeroLine('   ')` → "Late    's family awaits your support." ⇒ change the three validator checks to `.trim().length > 0` and the handler's `name === '' ? null : name` to `name.trim() || null` (matching the nominee/district posture already in the handler).
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — `sahyog-serves.test.ts` `driveRow` now varies `closedAt`/`fundingOutcome` by status (real live shape through the validator); `scrape-test.spec.ts` fixture gains a `status: 'live'` row so the render-and-scrape path produces the live section (2 count assertions updated 2→3, 1→2). Green. **No test renders-and-scrapes a `live` row — the live-section markup is verified only by string-reading `sahyog.astro`** [`apps/public/tests/sahyog-serves.test.ts` (fixture hardcodes `fundingOutcome: 'fully_funded'` for every status), `apps/public/tests/integration/public-pages/scrape-test.spec.ts` (fixture has no `status: 'live'`)] — a real live row has `closedAt: null` + `fundingOutcome: null`; neither test passes that shape through `isSahyogDriveResponse` or the render pipeline. The one test type that would catch a scraper-diffable empty wrapper or a style-attribute leak in the new `--sahyog-meter-fill` / `aria-hidden` bar / target `<p>` markup never exercises it — and this branch explicitly fixed one such empty-wrapper leak. ⇒ add a real live-row fixture to `sahyog-serves.test.ts` (through the validator) and a `status: 'live'` row to the `scrape-test.spec.ts` fixture (through the render).
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — `sahyog-copy.test.ts` prohibition scan now resolves `sahyog-shared:live_line` / `drive_target` / `zero_line.full` / `zero_line.no_family` into the scanned blob; all pass (ratified copy). **The AC5 "no comparison-to-target framing" copy scan does not cover the four new `sahyog-shared` strings this story renders** [`apps/public/tests/sahyog-copy.test.ts:140-159`] — the banned-term (`/donor/`, `/receipt/`, …) and comparison-framing (`/fell short/`, `/shortfall/`, `/\d+% of the target/`, `/लक्ष्य से कम/`) regexes run over the `sahyog-drive` namespace `KEYS` + the composed Live titles only. `sahyog-shared:live_line`, `drive_target` ("Expected: ₹50 lakh"), `zero_line.full`, `zero_line.no_family` — all rendered on this surface every request — are exercised only by the token-resolution describe (`:180+`), which asserts absence of stray braces, not wording. ⇒ resolve the four `sahyog-shared` strings (with sample tokens) into the scanned blob.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — doc-block amended and NAMED per `-206` cl.1. **`surface-fields.ts` `driveProgressPercentage` doc-block still says "the value never renders as text" — the Chunk-A twin of the matrix / i18n `$comment` amendments** [`apps/public/src/lib/surface-fields.ts` (doc-block above `readonly driveProgressPercentage`)] — `-206` cl.1 renders it as visible text via `percentLabelOf`. Amend-and-name per [[feedback_supersede_never_reinterpret]].
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — comment amended per `-206` cl.1 (the Chunk-A explicitly-deferred item). **`scrape-test.spec.ts` field-set comment repeats the same stale "it never renders as text" claim — the item the Chunk-A pass explicitly deferred here** [`apps/public/tests/integration/public-pages/scrape-test.spec.ts` (field-set assertion comment, ~L959)] — flagged in the Chunk-A P4 finding: *"Chunk-B follow-up: repeats the same stale claim in a test comment."* Amend-and-name.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — `meter` doc-block + `sahyog-live-section.test.ts` comment now state the coupling is one-directional (own verdict can suppress; `drive_participation_line` verdict also suppresses via `visibleSahyogColumns`). **`meter`'s "governed by its OWN matrix field id" is only half true — the reverse coupling is silent** [`apps/public/src/lib/sahyog-render.ts` (`SahyogColumn.meter` doc-block), `apps/public/tests/sahyog-live-section.test.ts:371`] — the Chunk-A pass added `visibilityOf(…, percentFieldId, …)` so the `drive_progress_percentage` verdict *can* suppress the bar+percentage. But `meter` rides the `drive_participation_line` column, and `visibleSahyogColumns` drops the whole column (bar + printed percentage) when `drive_participation_line` is not visible — regardless of the `drive_progress_percentage` verdict. Fail-safe direction, but the doc-block / test comment assert two-way independence. ⇒ state the coupling is one-directional.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — collapsed the byte-identical `else if (closed)` / `else` into one named residual `else`; comment corrected. `@twt/public` 546 green. **`buildSahyogView`'s section split has a redundant arm and a comment that overclaims it** [`apps/public/src/lib/sahyog-render.ts:533-536`] — `if (live) …; else if (verified) …; else if (item.status === 'closed') activeRows.push(x); else activeRows.push(x);` — the `closed` arm and the residual `else` are byte-identical, while the comment (`:519-531`) says *"an explicit three-arm switch … the residual arm is NAMED"*. ⇒ collapse to a single residual `else` with a comment that names it honestly as "closed + any unknown token → the Closed section".
- [x] [Review][Defer] **`nominee✗ family✓ district✗` → `selectIndexLineVariant` returns `null` → an empty "About this drive" cell on a row whose name cell IS populated** [`apps/public/src/lib/sahyog-render.ts:263-266`] — deferred, ruled. `2026-09-07-205` cl.6 rules silence for both double-absence combinations, knowing they are reachable. The concern (an empty summary cell on a *consented, name-shown* row correlates with two data-absence facts rather than a suppressed name) is outside the ruling's stated enumeration-signal rationale but does not override it. Trigger: a render-level test of the populated-name + empty-summary-cell row, or a Panel revisit of cl.6.
- [x] [Review][Defer] **Shared `indexLine` test stubs model only one of the two double-absence combinations as `null`** [`apps/public/tests/scrape-test.spec.ts`, `sahyog-empty-section.test.ts`, `sahyog-render.test.ts`, `sahyog-live-section.test.ts`] — deferred, test-fidelity. The real `selectIndexLineVariant` returns `null` for nominee+family AND nominee+district; the shared stub returns `null` only for nominee+family. Production code is correct; a test relying on these stubs to model the nominee+district "render nothing" path exercises a stub that returns a string. Trigger: any test that needs the nominee+district silence path.
- [x] [Review][Defer] **AC7(b) perf test: `SANITY_CEILING_MS = 5000` for a 10-row local-provider page won't catch an N+1, and `percentile(sorted, 95)` with `ITERATIONS = 30` computes `Math.floor(0.95 × 30) = 28` (the 29th sample)** [`apps/api/tests/integration/public-pages/sahyog-drive.spec.ts` (AC7(b) describe)] — deferred, test-quality nit on a test the Chunk-A pass already re-measured (7.2ms, n=30). The threshold and the off-by-one are harmless in tandem (the ceiling is loose enough that the inflated p95 still passes). Trigger: a real perf-regression scare on this route, or a KMS-latency harness.

#### 🔁 Code review — THIRD pass, the post-ruling delta, 2026-09-08

> ⭐ **Scope: `64510a7b..587c3bf5`, code only** (20 files, 714 lines) — the ONLY code on this branch
> the two prior passes could ⛔ not have seen: the Panel's `2026-09-08-207` cl.1/cl.2 patches plus the
> 18 Chunk A/B fixes applied on top. Three adversarial layers (Blind Hunter · Edge Case Hunter ·
> Acceptance Auditor, the last carrying the AI-6-5 load-bearing-invariant lens). ⭐ Every finding
> re-verified against the working tree ([[feedback_verify_before_committing_governance_claims]]);
> **6 of the Blind Hunter's 14 were dismissed as false positives on that verification.**
>
> ⭐⭐ **THE RULINGS THEMSELVES ARE CORRECT.** cl.1 is genuinely `null` off-Live and genuinely a number
> on Live across all seven artefacts (contract · domain · handler · validator · render · matrix ·
> openapi); cl.2's guard catches exactly the ruled case with a real negative control; `-206` cl.1 is
> ⛔ NOT reversed; and ⛔ none of the four prohibitions (migration / permission key / admin surface /
> i18n key) was breached. **13 of the 18 Chunk A/B findings landed correctly and all six deferrals
> were honestly carried forward.**
>
> ⚠⛔⛔ **WHAT THIS PASS FOUND IS A SHORTFALL OF EVIDENCE, ⛔ NOT OF CORRECTNESS — ⭐ and one recorded
> closure that is FALSE.** Three behaviour changes (the scale-first percentage, the ₹10-crore ceiling,
> the whole validator hardening **including cl.1's own `null` branch**) shipped with ⛔ NO test that
> would fail if they were reverted — ⭐ **executed: all eleven pinned pairs in
> `sahyog-drive-listing-predicate.test.ts` return identically under the OLD divide-first expression;
> `(29,100)`, the case the fix's own comment cites, is ⛔ not pinned.** And **B5's recorded closure
> asserts live-section markup coverage the test builder ⛔ structurally cannot produce** —
> `scrape-test.spec.ts:922` calls `visibleSahyogColumns` with **two** arguments, so `stage` defaults to
> `'closed'` and `all.filter((c) => c.meter === undefined)` strips the meter column entirely.
>
> ✅⭐⭐ **ALL 15 PATCHES APPLIED AND VERIFIED, 2026-09-08.** ⭐ The four escalated decisions were
> ruled by BigDev (⛔ ⛔ none went to the Panel — cl.1's `fundingOutcome` twin was **accepted as a
> known channel**, ⛔ not routed) and every one became a patch. ⭐ **Verified live, ⛔ not asserted:**
> `@twt/i18n` **95** · `@twt/public` **563** · `@twt/contracts` **1104** · `@twt/domain` **3335**
> (live DB `:5433`) · `@twt/api` **1219** (live DB `:5433`) · `typecheck` clean on all five ·
> `lint` clean on four · `openapi/v1.yaml` re-emitted **deterministic, ⛔ no drift**.
> ⚠⛔ **THE TWO PINS WERE CHECKED AGAINST THEIR OWN REVERT, ⛔ not merely run:** `(29,100)` returns
> **28** under the divide-first expression and **29** under the shipped one, and `129_700_000` is
> above the OLD `MAX_DRIVE_TARGET_INR` ceiling ⇒ ⭐ both new assertions FAIL if the fix is undone,
> which is precisely what the eleven pre-existing pairs could ⛔ not do.
> ⚠ **`ci:local` (34 jobs) has ⛔ NOT been re-run in this pass** — it runs on `git push`
> ([[project_friction_budget_baseline_ratchet]]); five of the fifteen patches change runtime
> behaviour, so it is owed before merge.

- [x] [Review][Decision] ✅ **RESOLVED (BigDev, 2026-09-08) — option (a): SUPPRESS THE LIVE SENTENCE TOO.** ⇒ becomes a patch: the live branch renders `null` at `amountRaisedInr === 0 && confirmedContributionCount > 0`. ⚠⛔ Recorded as **EXTENDING `2026-09-08-207` cl.2 by the same reasoning** (a ₹0 money sentence is silence), ⛔ **NOT** as a new ruling and ⛔ not as a reinterpretation of `-206` cl.4, whose count-keyed `zero_line.*` is untouched ([[feedback_supersede_never_reinterpret]]). ⛔ No new copy. **A `live` drive with a non-positive `pools.fixed_amount` now renders *"₹ 0 and counting, by 41 colleagues—and still going strong!"*** [`packages/domain/src/pool/public-read.ts:1058`, `apps/public/src/lib/sahyog-render.ts:445-452`] — the `Math.max(0, …)` clamp added in THIS commit is what creates the state, and `toDisplayRow`'s own comment (`:442`) says *"a zero amount with a nonzero count is a state this surface does ⛔ not model"*. cl.2's silence was applied to `driveIndexLine` only; the LIVE branch keys its zero-state on the COUNT (`-206` cl.4), which is 41. ⛔ Not patchable without a ruling: routing it to `zero_line.*` would render *"Late X's family awaits your support"* for a drive with 41 contributors. Reachability is LOW (needs a non-positive `fixed_amount`, which no writer produces — but there is ⛔ no DB CHECK). **Options:** (a) suppress the live sentence at `amountRaisedInr === 0 && count > 0`; (b) return `null`/omit the row from the read; (c) accept and record.
- [x] [Review][Decision] ✅ **RESOLVED (BigDev, 2026-09-08) — option (b): ACCEPT AND RECORD AS A KNOWN CHANNEL.** ⛔ `fundingOutcome` is **NOT** gated off-Live (that would remove the archived funding outcome from the public page, which ⛔ no ruling authorises), and it is ⛔ **not** escalated. ⭐ Roster size is a headcount naming ⛔ no individual — the same argument the Panel weighed in ruling (A). ⇒ becomes a patch: the doc-block is narrowed to name the **division** channel and the `fundingOutcome` channel is **RECORDED OPENLY** beside it ([[feedback_record_unattested_no_backfill]]). **The archived-roster-size channel is ⛔ NOT closed — `fundingOutcome` still recovers it, without division** [`packages/domain/src/pool/public-read.ts:735-739`] — `classifyCycleOutcome` is `deliveredTotal >= expectedTotal` ⟺ `confirmedCount >= assignedCount`, so `fundingOutcome: 'fully_funded'` on an archived row means `assignedCount === confirmedContributionCount` **exactly**, and the count is on the same row. cl.1 closed the **division** channel; this one was ⛔ never put to the Panel. **Options:** (a) route to the Panel as a cl.1 follow-up; (b) accept and record as a known channel (the sentence must still be narrowed either way — see the paired patch).
- [x] [Review][Decision] ✅ **RESOLVED (BigDev, 2026-09-08) — option (b): A SEPARATE, HIGHER CEILING FOR THE DERIVED FIGURE.** ⭐ The derived figure has different bounds than a typed one. ⇒ becomes a patch: a distinct constant sized for real `assignedCount × fixedAmount` products, with `MAX_DRIVE_TARGET_INR` left ⛔ untouched as the **admin setter's** ceiling. ⚠ `formatCurrencyShort`'s overflow-safety argument must be re-anchored to the NEW constant, ⛔ not left citing the old one. **`MAX_DRIVE_TARGET_INR` (₹10 crore) was authored as a ceiling on an ADMIN-TYPED figure; it now silently suppresses लक्ष्य for a legitimately large Pariwar** [`packages/domain/src/pool/public-read.ts:673`] — the derived figure is `assignedCount × fixedAmount`, both independently legitimate (per-member cap is ₹1 crore; assignee counts are unbounded). 6,485 assignees × ₹20,000 exceeds it. After a `super_admin` flips `reveal_to_public` ON the render is **byte-identical to the fail-closed default** — ⛔ no log, ⛔ no diagnostic, ⛔ no way to tell "not revealed" from "revealed but over ceiling". Meanwhile `amountRaisedInr` has ⛔ no equivalent bound, so the same page can print *"₹ 12 crore and counting"* beside a silent लक्ष्य. **Options:** (a) a separate, higher ceiling for the derived figure; (b) keep the ceiling, add a diagnostic; (c) accept and record.
- [x] [Review][Decision] ✅ **RESOLVED (BigDev, 2026-09-08) — RECORD A DEPLOY-ORDER CONSTRAINT.** ⭐ **BigDev's wording, verbatim:** *"Because `confirmedPercentage` widens from `number` to `number | null`, `apps/public` must be compatible with the nullable wire shape BEFORE `apps/api` serving that shape reaches production. API-first deployment is PROHIBITED unless the deployment system is separately verified to provide atomic cross-app rollout. The older public consumer rejects `null` and can render the outage page for archived rows. `apps/public` must ⛔ not be deployed EXPECTING the nullable shape while an older API is incapable of supplying it, unless the public consumer handles BOTH shapes."* ⭐ The shipped guard (`sahyog.server.ts:243`) DOES accept both shapes (`null` OR integer 0-100), so the second half is satisfied as built. ⇒ becomes a patch: record the constraint on the story and flag it for the runbook. **Deploy ordering: `apps/api` reaching production ahead of `apps/public` serves the OUTAGE page to 100% of visitors** [`packages/contracts/src/public-pages/sahyog-drive.ts:254`, `apps/public/src/lib/sahyog.server.ts:243`] — cl.1 makes `confirmedPercentage` `number → number | null`, a breaking wire change in the api-ahead direction. A not-yet-updated `apps/public` still runs `typeof === 'number'` and rejects the `null` every `closed`/`verified` row now carries ⇒ `bad_response` for the whole page. The surrounding comment reasons only about the *public-ahead-of-api* direction. **Options:** (a) record a deploy-order constraint in the story/runbook; (b) confirm the two apps deploy atomically and dismiss.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — `scrape-test.spec.ts` is now STAGE-AWARE (`liveColumns` at `stage: 'live'`, partitioned by `view.sections.live` — ⛔ not by a `status` the DISPLAY row does not carry) and emits the meter block; a new test PINS `sahyog__meter`, `--sahyog-meter-fill:82%`, `sahyog__meter-pct` and the ABSENCE of `sahyog__meter-target`. **B5's recorded closure is FALSE — the added `live` fixture row renders ⛔ none of the markup it names** [`apps/public/tests/integration/public-pages/scrape-test.spec.ts:922`] — `visibleSahyogColumns(labels, isVisible)` takes `stage = 'closed'` by default (`sahyog-render.ts:800`), whose arm is `all.filter((c) => c.meter === undefined)` (`:951`) — stripping the ONLY column carrying `meter`. The builder then maps `c.valueOf(row)` and ⛔ never touches `col.meter`, so ⛔ no bar, ⛔ no `--sahyog-meter-fill`, ⛔ no `percentLabelOf`, ⛔ no target `<p>` can appear under any fixture. The live participation sentence — the one live-row string that can carry the deceased member's name via `zero_line.full` — is still ⛔ never scanned by `detectNakedPii`. ⇒ pass `'live'` as the third argument (or build a second live column set) and assert the meter markup.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — `driveRow` now varies `confirmedPercentage` by status, and ELEVEN new tests in `sahyog-serves.test.ts` drive the guard: the archived `null` SERVES, a `live`+`null` and an archived+number are BOTH rejected, and eight out-of-contract numbers fall to the OUTAGE arm. **cl.1's `null` branch is exercised by ⛔ NO test in the repository** [`apps/public/tests/sahyog-serves.test.ts:54` + four sibling fixtures] — the same hunk taught `driveRow` to vary `closedAt` and `fundingOutcome` by status under the banner *"the fixture must model a REAL API row"*, and left `confirmedPercentage: 12` hardcoded one line above, in the commit that made a number on a `closed`/`verified` row impossible. Grep confirms ⛔ nothing anywhere passes `confirmedPercentage: null` into the public app. Had the guard been written without its `=== null` arm, `/sahyog` would serve the OUTAGE page to every visitor of every Pariwar with a closed drive — with a green typecheck and three green suites. Same fixture staleness at `sahyog-render.test.ts:102`, `sahyog-live-section.test.ts:95`, `sahyog-empty-section.test.ts:98`, `scrape-test.spec.ts:866,885`. ⇒ vary `confirmedPercentage` by status and add a `null`-through-the-validator case.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — `(29,100)→29`, `(57,100)→57`, `(29,50)→58` pinned (all three DIFFER under divide-first); the derived ceiling pinned AT, ABOVE and at the two realistic products that the old ₹10-crore bound wrongly suppressed; and the identity test now computes SCALE-FIRST like the function it checks. **Three Chunk-A behaviour changes ship with ⛔ no test that fails on revert** [`packages/domain/tests/pool/sahyog-drive-listing-predicate.test.ts:87-107,144-168`] — (a) **scale-first**: all eleven pinned pairs are float-exact and return identically under the old divide-first expression; `(29,100)`, `(57,100)`, `(29,50)` — the cases the finding itself named — are ⛔ not pinned. The sibling fix in `formatCurrencyShort` did the opposite and pinned its mismatching values by name. (b) **the ₹10-crore ceiling** (`public-read.ts:673`) has ⛔ no test, at or over the boundary. (c) **the `fixedAmount <= 0` guards** (`:1058`, `:1141`) have ⛔ no fixture — grep over `packages/domain/tests` returns only `500`/`999`. ⚠ *"Domain suite 3333 green"* is true and proves ⛔ nothing about any of the three. Also: the identity test at `:140-144` computes divide-first and compares it to the now-multiply-first function — it asserts a property that is ⛔ no longer universally true.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — two-sided bounds on `amountRaisedInr` and `driveTargetInr` (`< 9e13`, the formatter's own limit), and the stage⇄nullability pairing is now CROSS-CHECKED against `status` — `live` requires an integer 0-100, everything else requires `null`. The overclaiming comment is amended and named. **`isSahyogDriveResponse` has ⛔ no UPPER bound, and ⛔ no `status`↔`null` cross-check — its own comment claims otherwise** [`apps/public/src/lib/sahyog.server.ts:240-251`] — the hunk concludes *"⇒ ⭐ every out-of-contract number falls to the OUTAGE arm"*, but a body carrying `amountRaisedInr: 1e15` passes (integer ✓, `>= 0` ✓) and then **throws inside `formatCurrencyShort`** (`currency.ts:104`), inside `buildSahyogView`, which the `.astro` frontmatter calls unguarded ⇒ a 500 — the exact outcome the hunk was written to close. Separately the guard accepts `status: 'live'` **with** `confirmedPercentage: null`, which cl.1 says cannot exist; that row then renders a live drive with the bar absent while the लक्ष्य `<p>` survives (they are independently-gated siblings). ⇒ add upper bounds mirroring `1e15`/`MAX_DRIVE_TARGET_INR`, and cross-check the stage↔nullability pairing.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — narrowed to *"BY DIVISION"*, and the `fundingOutcome` channel is RECORDED OPENLY beside it with the arithmetic spelled out — per BigDev's ruling to accept it as a known channel. **The new `confirmedPercentage` doc-block overstates what cl.1 closed** [`packages/domain/src/pool/public-read.ts:735-739`] — it says, unconditionally, *"an archived drive's roster size can ⛔ no longer be recovered from the JSON route"*. The `fundingOutcome` channel above is still open. ⭐ Two other comments in the same commit ARE correctly channel-scoped (`:1073-1076`, and the domain spec at `:214-216`) — this one is not. ⇒ narrow it to name the **division** channel, per [[feedback_negative_claims_checkable_in_repo]]. (Independent of the paired Decision — the claim is false as written today either way.)
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — the bound is now `9e13` (executed: `1e14 × 100` ALREADY exceeds `MAX_SAFE_INTEGER`), and the stale justification is amended-and-named — it bounded only the target path while the other caller passes an unbounded `amountRaisedInr`. **A6's *"comment reconciled"* did not happen, and the new `1e15` bound is ~2 orders too loose for its own stated property** [`packages/i18n/src/currency.ts:100-106,142-144`] — the pre-existing comment still reads *"`MAX_DRIVE_TARGET_INR` is ₹10 crore ⇒ ⛔ the product cannot exceed 1e11"*, but that binds only the *target* path; the other live caller is `formatSahyogLiveAmount` passing `amountRaisedInr`, whose contract is `.int().nonnegative()` — unbounded. And the new guard's comment says *"past this, `amount * 100` leaves the safe-integer range"* while **`1e14 × 100 = 1e16` already exceeds `MAX_SAFE_INTEGER` (9.007e15)** — executed. A sound bound is ≈`9e13`.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — discharged as **"Closed by pre-existing code"** with the original text kept verbatim; `64510a7b:handlers.ts:437` is cited as the proof. **`deferred-work.md` publishes a false open gap — the defect it describes ⛔ does not exist and never did on this branch** [`_bmad-output/implementation-artifacts/deferred-work.md:8424-8430`] — the entry claims *"Contract `nomineeName` 500s on a decrypted-but-empty name … nothing in Chunk A normalizes `"" → null`"*. ⭐ Verified: `git show 64510a7b:apps/api/.../handlers.ts:437` already contains `nomineeName = decrypted.trim() || null` — the normalisation predates this branch. Its stated trigger (*"the Chunk B code review"*) has since fired without discharging it. ⇒ discharge the entry, naming why ([[feedback_closure_language_precision]] — *"Closed by [pre-existing code]"*, ⛔ not *"Resolved via deferral"*).
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — disclosed in `deferred-work.md` with the sibling table's constraints, `assertPositiveAmount`, and the unreachability-through-any-shipped-writer argument all named, plus a re-trigger. **AI-6-5 family 5 (DB-level backstops) — REAL GAP: three app-layer guards stand in for a CHECK that is neither added nor DISCLOSED** [`packages/domain/src/pool/public-read.ts:661,1052,1137`] — all three are justified in-code by *"`pools.fixed_amount` carries ⛔ no positivity CHECK (migration 0115)"*, stated three times. `grep fixed_amount deferred-work.md` returns ⛔ no entry for the missing constraint. ⚠ The migration is legitimately out of scope for a review-patch commit; **the disclosure is not** ([[feedback_record_unattested_no_backfill]]). ⛔ `2026-09-08-207`'s *"NO migration"* binds cl.1/cl.2 only and does ⛔ not cover this. ⇒ add the deferred-work entry with a named trigger. *(Triaged at full acceptance severity per the AI-6-5 lens — ⛔ never downgraded to a note.)*
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — extracted as an exported `clampMeterFill` (⛔ `Number.isFinite` first), the dead `Number()` dropped, and pinned by five behaviour assertions plus a source check that the page USES the shared clamp. **The astro meter clamp does not handle `NaN` — the one value that passes its own guard and produces the FULL bar it claims to prevent** [`apps/public/src/pages/sahyog.astro:714`] — the enclosing guard is `typeof col.meter.fillOf(row) === 'number'`, and `typeof NaN === 'number'`. `Math.max(0, Math.min(100, NaN))` is `NaN` ⇒ `--sahyog-meter-fill:NaN%`; a custom property accepts any token at parse time so the `var(…, 0%)` fallback (`:994`) does ⛔ not fire, `width: NaN%` is invalid at computed-value time ⇒ `auto` ⇒ a full bar. The comment frames the clamp as defence-in-depth *"regardless"*, and `regardless` is where it fails. ⚠ Also: `Number(...)` inside the clamp is **dead** — the `typeof === 'number'` guard already precedes it. ⚠ And the clamp has ⛔ no assertion in `sahyog-live-section.test.ts:382-402`, a describe that pins every sibling property by source regex. ⇒ `Number.isFinite(v) ? clamp(v) : 0`, drop the `Number()`, pin it.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — an isolating `{amountRaisedInr: 0, confirmedContributionCount: 12}` case added, plus its mirror; a rewrite of the guard onto the count now FAILS. **The new ₹0-silence test's control varies two inputs, so the guard could be rewritten on the wrong field and stay green** [`apps/public/tests/sahyog-render.test.ts:314-344`] — both assertion cases pass `{ amountRaisedInr: 0, confirmedContributionCount: 0 }`; the control passes `{ amountRaisedInr: 1200 }` with the default count. Rewrite the guard as `row.confirmedContributionCount === 0` and all three still pass — yet that predicate renders *"₹ 0 contributed by colleagues for {nominee}, nominee of Late {family}"* for a closed drive with confirmations and a corrupt `fixed_amount`, the exact sentence cl.2 forbids. ⇒ add a `{ amountRaisedInr: 0, confirmedContributionCount: 12 }` case.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — a `settled` drive is now SEEDED and its `confirmedPercentage` asserted `null` — the third stage is tested, ⛔ not merely claimed. **The domain spec's comment asserts `verified`; only `closed` is seeded and asserted** [`packages/domain/tests/integration/pool/sahyog-drive-public-read.spec.ts:214-220`] — *"A number on the `live` row; `null` on `closed` **and `verified`**"*. `verified` (from `settled`) is ⛔ never seeded in this test. It holds by construction (`=== 'live'`), so this is a comment defect ⛔ not a behaviour defect. ⇒ seed the `verified` row or narrow the comment.
- [x] [Review][Defer] **The लक्ष्य `<p>` escapes both of the meter's gates — a live row with a suppressed or null fill renders "Expected: ₹ 8 lakh" with ⛔ no bar and ⛔ no percentage** [`apps/public/src/pages/sahyog.astro:706-726` vs `:760-770`] — deferred, unreachable at launch. The two blocks are adjacent siblings in the same `<td>` with ⛔ no shared conditional: the meter is gated on `typeof fillOf === 'number' && visibilityOf(percentFieldId)`, the target independently on `targetOf !== null && visibilityOf(targetFieldId)`. The bare-target framing is what `-189` cl.2(c) resolved Pool-Reality #2 **by making invisible**. `reveal_to_public` is default-OFF, so ⛔ nothing renders at launch. The doc-block added this commit documents the coupling as one-directional and fail-safe but does ⛔ not mention that the target escapes both gates. **Trigger:** the first Pariwar to switch `reveal_to_public` ON — the same act `$comment.drive_target` already names as where Pool-Reality #2 is met.
- [x] [Review][Defer] **`formatCurrencyShort(0)` still returns `₹ 0 lakh` on the exported primitive** [`packages/i18n/src/currency.ts:117`] — deferred, ⛔ no current consumer. The guard is `amount > 0 && amount < LAKH`, deliberately exempting `0`. ⭐ Verified: both call sites are gated above the thresholds (`formatSahyogLiveAmount` at `>= 1_000_000`, `formatSahyogTargetAmount` at `>= 100_000`), so ⛔ neither the throw nor the `0` hole is reachable from production today — and the comment's *"the zero-state copy never routes through here"* is TRUE. But the function is exported from `@twt/i18n` as a shared primitive, and the next consumer gets a false-zero unit form back with ⛔ no error. **Trigger:** the second consumer of `formatCurrencyShort` (a Vivran page, a mobile card, a report).
- [x] [Review][Defer] **`isSahyogDriveResponse` trims to TEST but passes the UNTRIMMED value through** [`apps/public/src/lib/sahyog.server.ts:184,217,248`] — deferred, cosmetic and out-of-band. `"Kanpur "` passes `.trim().length > 0` and renders *"who served in Kanpur  district."* inside Panel-ratified copy — the same defect class the adjacent comment cites as the reason the check exists. ⭐ The API side DOES normalise (`handlers.ts:530`), so this bites only a body this API did not produce — which is precisely this module's threat model. **Trigger:** any real version-skew incident on `/sahyog`, or a normalise-at-the-boundary pass on the validator.


#### 🔁 Code review — FOURTH pass, the applied fix-set, 2026-09-08

> ⭐ **Scope: `git diff HEAD`, code only** (12 files, 759 lines) — ⭐ the THIRD pass's own 15 patches,
> reviewed adversarially before they are committed. Three layers. ⛔ ⛔ **This pass reviewed the
> reviewer's work, and it found a BLOCKER in it.**
>
> ⭐⭐ **WHAT HELD.** All 15 patches landed. Rulings **(1)**, **(2)** and **(3)** are implemented
> exactly as BigDev ruled and ⛔ no wider — `-206` cl.4's count-keyed `zero_line.*` is byte-untouched
> and still pinned, `fundingOutcome` was ⛔ not gated off-Live and its channel is recorded with
> **arithmetic verified true**, and `MAX_DRIVE_TARGET_INR` is unchanged in value and in **all six**
> of its consumers (validator, DB CHECK generator, contract, admin form, admin copy, sync test).
> ⭐ Nine of the eleven `✅ APPLIED` notes are fully accurate, and — ⭐ **checked by executing the
> reverts, ⛔ not by reading them** — every claim of test strength survives: divide-first returns
> **28 / 56 / 57** where scale-first returns **29 / 57 / 58**; `129_700_000` is `null` under the old
> ₹10-crore bound; `1e14 × 100` exceeds `MAX_SAFE_INTEGER` while `9e13 × 100` does not.
> ⭐ The `nomineeName` discharge was called *"a model of the closure-language discipline."*
>
> ⛔⛔ **WHAT FAILED IS RULING (4), AND IT FAILED BECAUSE OF PATCH (4).** The `status` cross-check and
> the deploy-order record were applied in the SAME fix-set without being reconciled against each
> other. ⇒ ⭐ the record asserts a property the patch beside it destroys.
>
> ✅⭐⭐ **BLOCKER RESOLVED AND ALL 16 PATCHES APPLIED, 2026-09-08.** ⭐ BigDev ruled option **(a)** —
> the archived arm is **TOLERANT** (`null` OR an integer 0-100) while `live` stays STRICT. ⇒ ⭐ the
> escape clause holds, the deploy record is TRUE as written, the patch is back inside cl.1's letter,
> and ⛔ only API-first remains prohibited. ⚠ The test asserting *"an ARCHIVED row carrying a NUMBER
> is REJECTED"* is **INVERTED** and now pins the escape clause by name.
> ⭐ **Verified live:** `@twt/i18n` **97** · `@twt/public` **566** · `@twt/contracts` **1104** ·
> `@twt/domain` **3335** (live DB `:5433`) · `@twt/api` **1219** (live DB `:5433`) · typecheck clean
> on all five · lint clean on four · `openapi/v1.yaml` ⛔ no drift.
> ⚠ **`ci:local` is still owed on push** — this pass changed runtime behaviour in four more places
> (the tolerant arm, the count ceiling, the clamped label, `formatCurrency`'s bound).

- [x] [Review][Decision] ✅⭐⭐ **RESOLVED (BigDev, 2026-09-08) — option (a): RELAX THE ARCHIVED ARM.** ⇒ becomes a patch: a `closed`/`verified` row tolerates `null` **OR** an integer 0-100; a `live` row still STRICTLY requires an integer 0-100. ⭐ **THIS RESTORES BigDev's ESCAPE CLAUSE VERBATIM** (*"unless the public consumer handles BOTH shapes"*) ⇒ a newer `apps/public` runs correctly against an older API, the deploy record becomes TRUE as written, and ⛔ only API-first stays prohibited. ⭐ It also brings the patch back inside `-207` cl.1's letter — *"the validator **accepts the `null`**"*, ⛔ never *"rejects the number"* — dissolving the widening finding. ⭐ The `live`+`null` rejection is KEPT: it is the half that closes the bare-लक्ष्य framing, and ⛔ no API version has ever produced it. ⚠ The test asserting *"an ARCHIVED row carrying a NUMBER is REJECTED"* is INVERTED to assert TOLERANCE, and named as the deploy escape clause it now pins. **BLOCKER — THE DEPLOY-ORDER RECORD IS FALSE AS BUILT, AND THE FIX-SET'S OWN GREEN TEST IS THE DISPROOF** [`apps/public/src/lib/sahyog.server.ts:265-269`; record at `deferred-work.md:8493` and this story's third-pass block] — ⭐ BigDev's ruling turns on an escape clause: *"…unless the public consumer handles **BOTH shapes**."* ⚠⛔ That means the **VERSION** pair (`number` and `null`), ⛔ **not** the per-stage pair. ⛔⛔ The cross-check patch makes the new consumer **REJECT** an archived row carrying a number — and ⭐ **verified live: `git show 64510a7b:packages/domain/src/pool/public-read.ts:1041` shows the pre-cl.1 producer emitting `confirmedPercentage` UNCONDITIONALLY**, so that is exactly what an older `apps/api` serves. ⇒ a newer `apps/public` against an older API takes the `else` arm, requires `=== null`, fails `.every()`, and serves the OUTAGE page to **100% of visitors** of every Pariwar holding a closed drive. ⛔⛔ **The record nonetheless states, in TWO places, *"a newer `apps/public` runs correctly against an older API"* ⇒ the binding constraint is the FIRST half only.** ⭐ The disproof is in the same commit: `sahyog-serves.test.ts` — *"an ARCHIVED row carrying a NUMBER is REJECTED"* — is precisely the old API's body, and it is **green**. ⚠ Compounding it: `-207` cl.1's *"WHAT MOVES, precisely"* authorises only *"the never-throw validator **accepts the `null`**"* — ⛔ it does ⛔ **not** authorise rejecting the number ⇒ the patch is **WIDER than the ruling** and is recorded nowhere as a widening. ⚠ And the surface is edge-cached `s-maxage=300`, so a cached pre-cl.1 body outlives the API deploy by up to five minutes. **Options: (a)** relax the archived arm to tolerate `null` OR an integer 0-100 — ⭐ restores BigDev's escape clause verbatim, keeps the `live`+`null` rejection that closes the bare-लक्ष्य hole, and brings the patch back inside cl.1's letter; **(b)** keep the strict pairing, amend BOTH records to say **both** rollout directions are breaking ⇒ cl.1's merge requires the atomic cross-app rollout BigDev said must be *"separately verified"*.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — `satisfiesLiveRowPercentagePairing` added to `@twt/contracts` — ⭐ a PREDICATE, ⛔ deliberately NOT a `superRefine`: attaching it to the entry would make an archived row carrying a number a contract violation, ⛔ the exact strictness BigDev ruled out. The contract stays TOLERANT; the invariant is now said ONCE for the producer that must guarantee it. **AI-6-5 family 4 — REAL GAP: the contract expresses only the UNCONDITIONAL half of a CONDITIONAL invariant** [`packages/contracts/src/public-pages/sahyog-drive.ts:254`] — `z.number().int().min(0).max(100).nullable()` says *"a number or null"*; cl.1 says *"null **unless** `live`"*. ⇒ the producer enforces the condition, the consumer now enforces it strictly, and ⛔ **nothing shared expresses it** — a contract-VALID body (`closed` + a number) is rejected downstream with a whole-page outage. ⭐ The numeric bounds beside it are the counter-example of how to do it right: `domain 1e10 → consumer 9e13 → formatter throws ≥9e13` is monotone and safe. ⇒ express the pairing once (a `superRefine`), or accept it and say so. *(Triaged at full acceptance severity per the AI-6-5 lens.)*
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — asserted as the `<b>`'s CONTENT plus an explicit ⛔ never-empty-wrapper check. **`expect(SAHYOG_HTML).toContain('82%')` is a TAUTOLOGY — the test whose stated purpose is *"pin the markup so the claim cannot rot again"* cannot detect the printed figure vanishing** [`apps/public/tests/integration/public-pages/scrape-test.spec.ts:1067-1070`] — ⭐ executed: `'--sahyog-meter-fill:82%'.includes('82%')` is `true`, and line 1067 already asserts that style attribute. The sibling assertion checks `class="sahyog__meter-pct"`, but the builder emits the `<b>` wrapper **OUTSIDE** the output ⇒ make `percentLabelOf` return `null` and all three assertions still pass. ⚠⛔ **`-206` cl.1's visible figure — the one live-row string the ruling is about — is UNPINNED.** ⇒ assert the `<b>…</b>` CONTENT.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — `percentLabelOf` now routes through `clampMeterFill` — ⭐ BOTH renderings of the figure go through the one function, so the bar and the text can ⛔ no longer disagree. **The printed percentage is UNCLAMPED and UNVALIDATED while the bar beside it is clamped — they now render CONTRADICTORY values** [`apps/public/src/lib/sahyog-render.ts:909-910` (`percentLabelOf`), consumed at `sahyog.astro:730-736`] — both sit behind the single `typeof fillOf(row) === 'number'` guard, but only the bar goes through `clampMeterFill`. ⇒ `-5` renders a **0% bar beside the words "-5%"**; `150` renders a **full bar beside "150%"**; `NaN` renders a 0% bar beside **`NaN%`** as ratified visible copy. ⚠⛔ `clampMeterFill` was added under the premise *"this keeps the CSS honest **regardless**"* — ⭐ it makes a consistently-wrong cell INTERNALLY CONTRADICTORY, and enforces the *"never overstate"* posture on the **decorative** half while leaving the half a reader actually reads unguarded.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — `formatCurrency`'s bound lowered `1e15 → 9e13` with the sibling relationship NAMED rather than deleted. **⛔ `formatCurrency` carries the IDENTICAL `amount * 100` overflow at the OLD `1e15` bound — and the patch DELETED the cross-reference instead of propagating the fix** [`packages/i18n/src/currency.ts:40,46`] — ⭐ verified: `formatCurrency` is guarded at `Math.abs(amount) >= 1e15` and its body is `Math.round(Math.abs(amount) * 100) / 100`. The removed comment read *"UPPER BOUND, **like {@link formatCurrency}**"* — ⇒ the sibling still silently corrupts across `[9.007e13, 1e15)`, and the one line that pointed a reader at it is gone. ⚠ It is a LIVE caller: `formatSahyogLiveAmount`'s exact-below-₹10-lakh arm.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — `currency-short.test.ts` gains a `1e14` REJECTION (⭐ the value the OLD `1e15` bound ACCEPTED, asserted against `MAX_SAFE_INTEGER` in-test) AND an ACCEPTING case just under the bound; `sahyog-serves.test.ts` gains `1e14` cases on both money fields. **⛔ NEITHER new `9e13` bound is pinned by a DISCRIMINATING value — the fix ships with the exact defect this whole review is named after** [`packages/i18n/tests/currency-short.test.ts:48-51`; `apps/public/tests/sahyog-serves.test.ts`] — ⭐ executed: the `it.each` cases use `1e15`, which is rejected by the OLD bound **and** the new one ⇒ they pin the bound's EXISTENCE, ⛔ never its VALUE. `1e14` is the discriminating value and appears **nowhere**; there is ⛔ no accepting case just under the bound; and `currency-short.test.ts` asserts only `NaN` and `-1` ⇒ ⛔ **reverting `9e13 → 1e15` leaves the entire i18n suite GREEN.** ⚠ The invariant *validator ≤ formatter* is now **three bare literals in two packages** with ⛔ no shared constant and ⛔ no sync gate.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — header corrected to describe the table as a REGRESSION FENCE over the whole numeric surface, ⛔ not a list of newly closed holes; the genuinely new arms are named. **The `it.each` header overstates its own coverage 4× — six of the eight cases assert PRE-EXISTING behaviour** [`apps/public/tests/sahyog-serves.test.ts:160-176`] — the header claims *"⛔ every one of these previously PASSED the guard and then THREW"*. ⭐ Checked against the pre-image: `12.5`, `1200.5`, `-5`, `101`, `driveTargetInr: 0` and the whitespace district were **all already rejected** by guards predating this pass (`driveTargetInr: 0` by the pre-existing `> 0`, ⛔ not by the new bound the label implies). ⭐ Only the two `1e15` cases are new — ⚠ and per the finding above, even those pin nothing.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — bounded `< 1e9`, with the executed `"1e,+21"` evidence recorded — ⭐ the one field whose formatter RENDERS garbage rather than throwing. **`confirmedContributionCount` was left ONE-SIDED while both money fields were made two-sided — and its formatter does ⛔ not throw, so garbage RENDERS** [`apps/public/src/lib/sahyog.server.ts:219-220`] — ⭐ executed: `confirmedContributionCount: 1e21` passes `Number.isInteger`, and `formatCount` → `groupIndian(String(1e21))` returns **`"1e,+21"`**, interpolated into the ratified `live_line` sentence. ⚠⛔ Worse than the OUTAGE arm the block's own comment promises, because it renders **silently**. ⇒ bound it, and consider tightening the money bounds to plausible ranges rather than the formatter's limit (`driveTargetInr: 8e13` currently publishes as a real figure).
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — `clampMeterFill` moved ABOVE the लक्ष्य doc-block ⇒ that ruling text is reattached to `formatSahyogTargetAmount`. **⛔ I INSERTED `clampMeterFill` BETWEEN A RATIFIED DOC-BLOCK AND THE FUNCTION IT DOCUMENTS** [`apps/public/src/lib/sahyog-render.ts:677-707`] — ⭐ `formatSahyogTargetAmount`'s JSDoc — carrying `-206`/§13.5's *"⚠⛔⛔ THE ₹10-LAKH CUT-OFF DOES ⛔ NOT APPLY HERE … ⛔ do ⛔ not 'align' them — **the divergence is the ruling**"* — now documents a **meter clamp** by adjacency, and `formatSahyogTargetAmount` has ⛔ **no** doc-block in any hover/IDE view. ⚠ `sahyog-render.ts:206` still `{@link}`s a function whose docs are gone. ⛔ Outside P9's stated scope, and the typecheck is blind to it.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — posture restated precisely: a non-finite fill renders `0`; an out-of-range NUMBER is clamped INTO range (`150 → 100`) — ⭐ the two "too large" inputs deliberately diverge, and that is now said. **`clampMeterFill`'s doc-block contradicts its own second line** [`apps/public/src/lib/sahyog-render.ts:686-701`] — it concludes *"a non-finite fill renders **0%**, ⛔ never a full bar: the *never overstate* posture … carried to the last place the number can be corrupted."* ⛔ The next statement is `Math.min(100, fill)`, which maps `150 → 100` — **a full bar**, i.e. an overstatement, for an out-of-contract value. ⇒ the two "too large" inputs render OPPOSITE bars (`Infinity → 0%`, `150 → 100%`). ⭐ The behaviour is right; the stated posture does ⛔ not describe it.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — the charge narrowed to the half that IS the defect, and the inherited `1e9`/`1e11` slip carried forward FLAGGED (₹10 crore is `1e8`). **The `currency.ts` amend mischaracterises its prior text and reproduces an order-of-magnitude slip without naming it** [`packages/i18n/src/currency.ts:150-153`] — it says the prior justification *"named the WRONG CONSTANT"*; ⭐ only the **second** half of that charge is the defect (`MAX_DRIVE_TARGET_INR` was correct for the target path when written; what was wrong is that it covered ⛔ only one of two callers). ⚠ And the preserved verbatim quote contains *"₹10 crore ⇒ the product cannot exceed 1e9 × 100 = 1e11"* — ⛔ ₹10 crore is `1e8`, ⛔ not `1e9` — carried forward **unflagged** in a codebase where a comment's arithmetic is load-bearing.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — corrected to ₹10.0001 crore, with the superseded figure named. **My own doc arithmetic is wrong** [`packages/domain/src/pool/drive-target.ts`] — *"100,001 × ₹1,000 is ₹10 crore **exactly**"* is false: that product is `100_001_000` = ₹10.0001 crore. ⭐ `100,000 × ₹1,000` is ₹10 crore exactly. ⚠ The asserted test VALUE (`100_001_000`) is right; only the prose is wrong.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — refreshed to `:665` / `:1078` / `:1161`; the deploy record's `:243` corrected to `:265-283`. **The family-5 disclosure cites PRE-PATCH line numbers** [`deferred-work.md:8492`] — cited `public-read.ts:661, :1052, :1137`; actual post-patch locations are **`:665`**, **`:1078`**, **`:1161`** — the same ~+20-line shift the disclosure's own commit introduced. ⭐ Every other factual claim in the entry was independently verified true (`0071:59` no CHECK; `0075:46` / `0077:14` sibling CHECKs; `0115:26` states the absence). ⚠ Same class: the deploy record cites `sahyog.server.ts:243`, which is comment text — the predicate is at **`:265-269`**.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — scoped to the fill INTERPOLATION itself and asserted to contain `clampMeterFill` and ⛔ no `Math.` / `Number(`. ⚠ Executed: a blanket `/Math\.min\(100/` FAILED against the explanatory COMMENT beside the clamp — ⭐ exactly how a guard gets deleted rather than fixed. **The anti-regression regex forbids only the EXACT prior spelling** [`apps/public/tests/sahyog-live-section.test.ts`] — `not.toMatch(/Math\.min\(100,\s*Number\(/)` ⇒ re-inlining `Math.max(0, Math.min(100, col.meter.fillOf(row)))` — ⭐ **the NaN-propagating form the whole fix exists to eliminate** — matches neither the negative regex nor breaks the positive one. ⇒ `not.toMatch(/Math\.min\(100/)`.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — the assertion is now a HAND-COMPUTED expected value (`38`) plus the two fixture identities — ⛔ no formula, in either ordering, appears on that line. **The identity test now MIRRORS the implementation — an independent oracle was replaced with a restatement** [`packages/domain/tests/pool/sahyog-drive-listing-predicate.test.ts`] — the assertion recomputes `Math.floor((amount * 100) / target)`, the function's own formula. ⛔ It can no longer detect an ordering error, a truncation-mode error, or a shared misconception — ⭐ only a gross wiring failure. ⚠ **The divide-first form it replaced was an INDEPENDENT computation, which is exactly how the original bug was caught.** ⇒ assert against a fixed expected value, ⛔ not a recomputation.
- [x] [Review][Patch] ✅ **APPLIED 2026-09-08** — all four corrected — the three `apps/public` fixtures derive the field from status (explicit overrides still win), and the scrape fixture's `closed` / `verified` rows are `null`. **Four fixtures still carry a wire shape this same pass made IMPOSSIBLE** [`scrape-test.spec.ts:867,887`; `sahyog-render.test.ts:102`; `sahyog-live-section.test.ts:95`; `sahyog-empty-section.test.ts:98`] — the P2 finding named five stale fixtures; ⭐ **only `sahyog-serves.test.ts`'s was fixed.** The scrape fixture still ships `status: 'closed', confirmedPercentage: 12` and `status: 'verified', confirmedPercentage: 0` — bodies the validator patched in this very diff now REJECTS outright. ⛔ Not a runtime defect (these call `buildSahyogView` directly, bypassing the validator), ⚠ but the render suites now model un-producible rows.
- [x] [Review][Defer] **`MAX_DERIVED_DRIVE_TARGET_INR` asserts a cross-package obligation in PROSE where its sibling has it MECHANIZED** [`packages/domain/src/pool/drive-target.ts`] — deferred, ⛔ no consumer yet at risk. Its doc says *"⛔ do ⛔ not raise this without re-checking that bound"*; ⛔ nothing enforces it, while `MAX_DRIVE_TARGET_INR` has **two** gates (`drive-target-ceiling-sync.test.ts` + a live-DB CHECK-definition assertion). A later story raising it to `1e14` silently corrupts `formatCurrencyShort` **and** trips its `9e13` guard ⇒ a 500. **Trigger:** any change to `MAX_DERIVED_DRIVE_TARGET_INR`, or the mechanization pass 11b.8 already owes.
  *⭐ **2026-12-19 — Story 11b.8 (`-615`, DL8): RE-OWNED** — 11b.8's mechanization pass was accessibility only; this bound is `11b.8-D18` (owner BigDev) — its dated line in `deferred-work.md` and the register in `_bmad-output/research/epic-11b-validation-gates.md` §7.*
- [x] [Review][Defer] **Raising the ceiling RELOCATED the indistinguishability rather than removing it** [`packages/domain/src/pool/public-read.ts`] — deferred, **ruled**. The doc names the harm precisely (*"byte-identical to the fail-closed default, with ⛔ no log"*) and the fix changes the constant while adding ⛔ no diagnostic ⇒ the same silence now begins at ₹1,000 crore. ⭐ BigDev chose option **(b)** (a higher ceiling) over option **(a)** (keep the ceiling, add a diagnostic) with both on the table ⇒ ⛔ this is the ruled trade, ⛔ not an oversight. **Trigger:** the first Pariwar whose derived लक्ष्य is suppressed, or an operability pass on the public read.
- [x] [Review][Defer] **The accepted-open `fundingOutcome` channel has ⛔ no re-trigger and reaches ⛔ no ledger** [`packages/domain/src/pool/public-read.ts:744-758`] — deferred, disclosure-shape only. ⭐ It is recorded openly and its arithmetic is verified true, ⚠ but unlike **both** other disclosures in this same fix-set it carries no **Re-trigger** and is absent from `deferred-work.md`. `-207` cl.1's rationale reads *"so the feed, the page and the note all say the same thing"* — with this channel open the note and the wire diverge again, and ⛔ nothing schedules a revisit. **Trigger:** any revisit of cl.1's channel closure.
- [x] [Review][Defer] **The fourth seeded pool doubles a 3-hex identifier collision against a unique index** [`packages/domain/tests/integration/pool/sahyog-drive-public-read.spec.ts`] — deferred, flake-rate only. `seedDrive` mints `P-2026-08-${randomUUID().slice(0,3)}` = 4,096 values against `pools_pariwar_canonical_identifier_uq`; three draws ≈ 0.073%, four ≈ 0.146% ⇒ a `23505` failing the test for a reason unrelated to what it asserts. **Trigger:** the first observed collision, or a widening of `seedDrive`'s identifier entropy.

---

## Dev Notes

### This story is where FR-76 finally lands

⭐ It is ⛔ not a feature request. **FR-76 has been a standing, un-superseded requirement since the
PRD** (`epics.md:160`), cited in ⛔ zero implementation records, discovered only because BigDev asked
*"who decided a collecting drive is a solicitation?"*. ⇒ Task 0's annotation is the **repair of a
five-month gap**, and it should read that way.

### ✅ The decisions are the whole story — ⛔ and ⛔ NONE is open (⭐ the heading below is the record)

✅⭐⭐ **DISCHARGED 2026-09-07.** ⭐ `D3` closed by construction · `D4` · `D5` · `D6` ruled · `D7`
dissolved. ⇒ ⛔ **⛔ no task is blocked.** ⚠ **Four follow-ups** travel on (CURRENT STATE) — ⛔ none
blocks a task; ⭐ **follow-up 4** is the only one a dev can walk into ⇒ **build the gate, ⛔ stop at
the slot.** ⚠ ⭐ **What replaced them is ⛔ not simpler:** Task 2 is still **five artefacts** across
three packages, ⛔ two failing **silently**; ⭐ **Task 6 now also repairs SIX sites that describe this
story falsely, ⛔ one of them the published API spec** (Trap 9); ⭐ **Task 4 must ⛔ not write the
multiplication `D1(c)` refuses** (Trap 10); and ⭐ **Task 0 owes a decision-log entry that does
⛔ not exist** (AC0(b)).

#### ⛔ (Superseded, left as the record) *"there are now THREE open, ⛔ not zero"*

⭐ Tasks 2 and 5 look mechanical and ⛔ are not: Task 2 is **five artefacts** across three packages,
two of which fail **silently**. **D3, D4 and D5 are ⛔ none of them the dev agent's** — one decides a
disclosure channel, one decides whether a ratified `super_admin` authority has a consumer at all, and
one decides where Trustee-ratified copy comes from. ⚠ ⛔ **No meter before `D4`. ⛔ No copy before `D5`.**

### ⚠⛔ What the **2026-09-07** validation (`§V2`) changed — ⛔ so it is ⛔ not re-discovered

⭐ **⛔ ZERO code drift** (⛔ 0 non-`_bmad-output` files between `55e3eee7` and `670750c5`) ⇒ ⛔ this
pass found ⛔ **no** stale anchor from B or C. ⭐ What it found is **governance the file had outrun**:

- ⛔⛔ **Trap 9** — six shipped sites, ⛔ one the **published spec**, describe **this story** by number
  and describe it **falsely**. ⇒ ⭐ **AC6 amended**, **Task 6** owns the repair + the re-emit.
- ⛔⛔ **Trap 10** — **`11b-3b`** owns the drive-page amount by `D1(b)`, and **`D1(c)` REFUSES** a
  second multiplication *"anywhere in this app"*. ⇒ ⭐ `D2`'s drive-page half **deferred by key**;
  ⭐ Task 4 **returns `deliveredTotal`**; ⛔ the `@twt/ui` fence is ⛔ not lifted here.
- ⛔⛔ **AC0(b)** — ⛔ **no `2026-09-07` decision-log entry exists** while three Trustee-ratified
  clauses stand superseded. ⇒ ⭐ Task 0 writes it **before any code**.
- ⚠ **`deferred-work.md:8352`** — routed here **BY NAME**, **Task 3** its trigger, ⛔ never picked up.
- ⚠ **Three self-contradictions** inside the task list, ⭐ all resolved with the prior text **kept**.
- ⚠ **AC3 ordered a headline the Panel replaced** ⇒ ⭐ `D5`'s pair is the ⛔ only normative text.
- ✅ **`D7`'s unstated premise verified** — `rosterSize == assignedCount`, ⭐ by construction.
- ⚠ **Anchors corrected:** `permissions.ts:1056` (⛔ wrong FILE) · `sahyog-vivran.ts:346-347` ·
  `sahyog-shared.json` = **12** keys.

### ⚠ What the 2026-09-06 validation changed, so it is ⛔ not re-discovered

⭐ Every `file:line` re-anchored (B and C moved 105 files) · `public-read.ts:481` was **mis-quoted**,
⛔ not merely drifted · D2 reaches **four** sites · D1(a) hits a **hard test gate** · AC7(b)'s
*"batched"* remedy **cannot be built** and its baseline was **50, not 1-2** · Traps 6-8 are new ·
`D4` / `D5` are new · AC7 gains the **double-absence** open item routed here by name.

### ⚠⛔ Half of Story C is now UNCONSUMED — ⭐ retain and STATE, ⛔ do not delete

⭐ The 2026-09-07 *"use the derived total"* ruling leaves part of `11b-13` (`done`, shipped) with
⛔ no consumer. ⭐ Stated plainly, ⛔ not buried:

| Story C artefact | Status after 2026-09-07 |
|---|---|
| `pariwar_drive_target_visibility` + its `member_ge_public` CHECK + RLS | ⭐ **LIVE** — gates लक्ष्य |
| `pariwar.manage_drive_target_visibility` (`super_admin`) | ⭐ **LIVE** |
| `pariwar_drive_target_schedule` (the value; versioned, ₹ ceiling, positivity CHECKs) | ⛔ **NO CONSUMER** |
| `pariwar.manage_drive_target` (`pariwar_admin`), minted at `PERMISSION_CATALOG_VERSION` **41** (`domain/src/rbac/permissions.ts:1054`, version at `:650`) | ⛔ **GATES NOTHING** ⇒ ✅ **RULED RETIRED**, and the act belongs to **`11b-18`** |
| `resolveEffectiveDriveTargetInr` · `setDriveTargetSchedule` · the admin **target** form | ⛔ **NO CONSUMER** |

⭐⭐ **THE HOUSE PRECEDENT IS EXACT AND WE FOLLOW IT** — `-190` **cl.4**, on the masking window:
*"We may use it in future. ⛔ Do ⛔ not delete … ⚠⛔ **BUT ITS STATUS CHANGES AND MUST BE STATED:** …
it has ⛔ no public consumer. ⛔ Do ⛔ not describe it as a live control on any Trustee-facing material
until it has one."*
⇒ ⭐ **RETAIN; ⛔ delete nothing; ⭐ and STATE the status change** at the schedule table, the resolver,
the admin route **and** the permission catalog entry.
⏳ ⛔ **ONE ITEM ⛔ NOT OURS:** `pariwar.manage_drive_target` is a **minted key that now gates nothing**
— ⛔ un-minting moves `PERMISSION_CATALOG_VERSION`, a **catalog act**. ⭐ Default applied:
**retain-and-state**; ⛔ retire it only on BigDev's word.

✅⚠⛔⛔ **BigDev GAVE THE WORD — 2026-09-07, ⛔ AFTER this file's v0.9 Change Log entry. ⭐ The default
above is ⛔ OVERRIDDEN, ⛔ not merely satisfied** (commits `4a9fd5ae`, `670750c5`).

> ⭐ **RULED: the key is RETIRED — ⛔ REMOVED, ⛔ not deprecated.** ⚠ Deprecation is **unavailable**:
> `domain/src/rbac/permissions.ts:1150` requires *"Every deprecated key MUST name one"* successor
> (typed `DEPRECATED_KEY_SUCCESSOR`), ⛔ and this key has **none** — ⭐ the figure now derives itself.
> ⇒ ⭐ **the project's first removal.** ⭐ Safe by construction: `check.ts:156-159` —
> *"Unknown / malformed key → **deny**"* ⇒ a route left gating a removed key **fails closed**.
> ⭐ `pariwar_drive_target_schedule` is **KEPT** (the `-190` cl.4 precedent) — ⛔ no migration, ⛔ no drop.

⛔⛔ **AND ⛔ IT IS ⛔ NOT THIS STORY'S — ⭐ IT HAS ITS OWN VEHICLE, ⛔ ON ANOTHER BRANCH.**
⇒ **`11b-18-drive-target-write-authority-retired`**, minted `ready-for-dev` and cut from `main`
**⛔ deliberately NOT stacked on this branch**, so it can land independently. ⛔ Its row and its story
file are ⛔ **not in this tree** — ⚠ expect a **ledger merge** on `sprint-status.yaml`, ⛔ not a
conflict of substance. ⭐ Grounds, ⛔ both binding: it un-ships ~1,000 lines across five packages of a
**`done`, merged** story, and ⭐ **this story's AC6 is *"Nothing else moves"***.
⚠⛔ **AND THE CATALOG-VERSION TRAP TRAVELS WITH IT, ⛔ not with us:** the next version is **READ LIVE**,
⛔ never transcribed — Story **6.18** bumps the same counter and whichever lands second takes the next
numbers (`permissions.test.ts:54`). ⛔ Do ⛔ not write `42` anywhere in **this** story.
⭐ **Until `11b-18` lands, the retain-and-state STATEMENT still applies:** the key and its substrate are
described as **unconsumed**, ⛔ never as a live control on any Trustee-facing material.

### Testing standards

Live-DB integration under `apps/api/tests/integration/public-pages/`; copy and presenter assertions as
units. ⚠ Assert **membership and explicit values**, ⛔ never counts over the shared fixture
([[project_live_db_test_gotchas]]).

### References

⚠ ⭐ **All code anchors below re-verified live 2026-09-06 against HEAD `55e3eee7`.**

- `.decision-log.md#decision-2026-09-04-189` cl.2, cl.5 · `-190` cl.2, **cl.6, cl.7(b), cl.7(c)**,
  cl.8 · `-191` cl.4 · `-193` cl.2 · **`-196` cl.8** (*"Story D is its first consumer, server-side"*)
  · **`-200`** (Trustee-ratified reachability) · **`-203` cl.6** (⛔ `0` is not a legal target)
- `.decision-log.md#decision-2026-09-04-187` — FR-76's provenance and the un-built requirement
- `packages/ui/src/pool-progress/presenter.ts:34-40,60-65,69,73-75` — ⭐ **the meter's real code**
  (`view-model.ts:36-67` is its **doc mirror**, with ⛔ zero executable statements)
- `packages/ui/tests/pool-progress/presenter.test.ts:157-163,186-188` — the anti-widening gate
- `packages/contracts/src/public-pages/sahyog-drive.ts:80` (the two-member enum), `:78` (⭐ the
  routing note naming this story), `:139-144` (`closedAt`), `:149-150` (*"never a sum of amounts"*)
- `packages/contracts/src/public-pages/sahyog-vivran.ts:345-347` — ⭐ **the third site**
- `packages/contracts/src/public-pages/matrix.ts:396-397,398-453` — `RULED_TIER1_PUBLIC_EXCEPTIONS`
- `packages/domain/src/pool/public-read.ts:97-100,102` (the predicate + its doc-block), `:137-140`
  (the total map), `:524` (the domain echo), `:695` (`fixedAmount` already selected), **`:739-743`**
  (the quarantine), `:760-761` (`deliveredTotal` = `amountRaisedInr`)
- `packages/domain/src/pool/drive-target-policy.ts:169,233` — ⭐ **C's resolvers, the key paths**
- `apps/public/src/lib/surface-fields.ts:59-92,338,369` · `sahyog-render.ts:299,341-346,470,498-505`
  · `sahyog.server.ts:210` · `apps/public/src/pages/sahyog.astro:304,499,552`
- `apps/api/src/modules/public-pages/handlers.ts:386-387,399,431,441,449-456,634-636,717-720`
- `packages/i18n/src/resolver.ts:39` · `src/currency.ts:10-15` · `locales/{en,hi}/sahyog-shared.json`
  · `tests/sahyog-shared-dark-copy.test.ts`
- `_bmad-output/planning-artifacts/epics.md:160` (FR-76), `:4872` (the superseded parenthetical)
- ⏳ `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-09-07-11b14-drive-target-reveal-and-the-unwritten-headline.md` — **the `D4` / `D5` escalation**

⚠⛔ **ADDED 2026-09-07 (`§V2`) — ⭐ the anchors ⛔ no earlier draft carried:**

- ⛔⛔ **Trap 9 — the six superseded sites:** `packages/contracts/src/drive-target/drive-target.ts:57`,
  `:75` · `packages/contracts/tests/drive-target-ceiling-sync.test.ts:80-83` ·
  `packages/contracts/scripts/emit-openapi.ts:517-519`, `:2082`, `:2111` ·
  ⛔⛔ **`openapi/v1.yaml:11168`, `:11205`** (the committed spec) ·
  `packages/contracts/scripts/check-openapi-determinism.ts` (⭐ what fails until re-emitted)
- ⛔⛔ **Trap 10 — `11b-3b`'s ownership + `D1(c)`:**
  `_bmad-output/implementation-artifacts/11b-3b-sahyog-vivran-named-identity-render-layer.md`
  **AC3b** (⭐ `ready-for-dev`) · the in-code refusal at
  `apps/public/src/lib/sahyog-vivran-render.ts:40-42` · `apps/public/src/lib/surface-fields.ts:431-433`
  · `apps/public/src/pages/sahyog-vivran/[driveToken].astro:36-38`, `:370` ·
  `packages/contracts/src/public-pages/sahyog-vivran.ts:352` (⭐ *"at **11b.3b** …"*) ·
  `apps/public/package.json` (⭐ **⛔ no `@twt/ui` dependency** — the fence, as a fact)
- ⛔ **AC0(b):** `.decision-log.md` — ⭐ head is **`2026-09-06-203`**; ⛔ **⛔ NO `2026-09-07` entry**
- ⚠ **Task 3's third deferral:** `_bmad-output/implementation-artifacts/deferred-work.md:8352`
  (⭐ *"**Trigger:** Story 11b.14 **Task 3**"*) — ⚠ its sibling at `:8327` is AC7's, already carried
- ⭐ **The permission catalog, CORRECTED:** `packages/domain/src/rbac/permissions.ts:1054`
  (`manage_drive_target`), `:1079` (`…_visibility`), `:650` (`PERMISSION_CATALOG_VERSION = 41`),
  `:1150` (⭐ the successor requirement that makes deprecation unavailable) ·
  `packages/domain/src/rbac/check.ts:156-159` (⭐ removal is **fail-closed**)
- ⭐ **`D7`'s identity premise, VERIFIED:** `packages/domain/src/schema/member_pool_assignments.ts:1-18`,
  `:57` (⭐ PK `(pool_id, member_id)`, ⛔ never a re-run) ·
  `packages/domain/src/pool/contribution-binding.ts:388-395`, `:426` (⭐ `rosterSize`'s producer) ·
  `packages/domain/src/pool/public-read.ts:488`, `:703` (⭐ `ASSIGNED_MEMBER_COUNT`)
- ⭐ **The retirement, ruled ⛔ AFTER v0.9:** commits **`4a9fd5ae`**, **`670750c5`** ⇒ story
  **`11b-18-drive-target-write-authority-retired`** (⛔ **not in this tree** — its own branch)

## Dev Agent Record

### Agent Model Used

`claude-opus-5` (Claude Code, `bmad-dev-story`). Baseline `aafc08c0`; implemented from `dac8fb58`.

### Debug Log References

⭐ **Executed, ⛔ not asserted.** Live DB: `twt-test-pg` `:5433`
(`postgresql://twt_dev_app@127.0.0.1:5433/twt_dev`).

- ⭐ `bash scripts/ci-local.sh` with `DATABASE_URL` set — **`integration-tests` GREEN** (the whole
  live-DB suite). ⚠ Two jobs failed on the first pass and both are recorded rather than quietly
  fixed: **`lint`** (an unused `_locale` on `formatCount`) and **`friction-budget`** (AC-4, which
  diffs **COMMITTED** history — it could ⛔ not pass until Task 9's block was committed).
- ⚠⛔ **NINE live-DB failures under PARALLEL invocation, ⛔ ZERO serially** — `nominee-bank-masking`,
  `member-helpdesk`, `concealment-assessment`, `member-renewal-lifecycle`, `reports-export`. ⭐ Each
  re-run with `--fileParallelism=false` **passes**. ⇒ the known shared-`PARIWAR_A` artifact
  ([[project_ci_local_concurrency_oversubscription]]), ⛔ **not a regression from this story**, and
  ⛔ not re-diagnosed.
- ⭐ `turbo run typecheck` — **20/20**. `turbo run lint` — clean after the `formatCount` fix.
- ⭐ `contracts:check-openapi-determinism` — **✓**, after `emit-openapi.ts` was amended and
  `openapi/v1.yaml` **re-emitted** (⛔ never hand-edited).
- ⭐ **AC7(b)'s measured p95: `5.6ms`** (n=30, 10 consented drives; median 5.0ms, max 5.9ms).
  ⚠ **Limit stated:** the harness uses `_setup.ts`'s local encryption provider ⇒ ⛔ **not** production
  KMS latency ([[project_measured_validation_framework]]). ⭐ The gate is that it RUNS and the figure
  is RECORDED (the 4.6 D3-A precedent), ⛔ not an SLO.
- ⚠ `pools.current_state` **rejected a direct `UPDATE`** to `spawned` (projector-only, 7.1 AC5) —
  ⭐ the guard working; the fixture SEEDS the state instead.

### Completion Notes List

#### ⭐ Where the story's own record was out of date, and where I nearly built the wrong thing

⚠⛔⛔ **THE STORY FILE'S `CURRENT STATE` BLOCK CARRIED FOUR *"OPEN, NOT BLOCKING"* FOLLOW-UPS THAT
WERE ⛔ ALREADY RULED.** I began to escalate them to BigDev; ⭐ BigDev sent me back to the record, and
all four are answered in the routing note at **§12.1/§12.2, §13.4, §13.5, §14.1 and §18.5** —
ONE sentence per Live row · the `₹` **appears** · TRUNCATE at exactly ten lakh with trailing zeros
trimmed · and **लक्ष्य's slot is named** (*"right top or right of progress bar"*).
⇒ ⭐ **the file's summary had outrun its own source.** ⛔ Recorded here because the same shape will
recur: a story file that carries seven strata of superseded record can be current in its §12 and
stale in its header at the same time.

⚠⛔ **AND ONE CONSEQUENCE I HAD TO CORRECT MID-BUILD.** On the header's reading I had written
लक्ष्य as *"resolved server-side, ⛔ never reaching a response body"* and told the handler ⛔ not to
serialize it. ⭐ §13.2 rules the opposite — `revealToPublic` is *"read by the public Live row"* and
the shipped inert-switch test gains an **ON** mirror. ⇒ the doc-block and the handler were corrected
before the commit landed.

#### ⭐ What the decisions actually cost, and what they refunded

- ⭐⭐ **`D1(a)`'s BUILD DISSOLVED.** The 2026-09-07 ruling makes the bar `confirmedCount ÷
  rosterSize` — ⭐ **exactly what `pool-progress` already ships** ⇒ ⛔ **no component change**, ⛔ no new
  input key, ⭐ the anti-widening gate **untouched**, and the `confirmedCount > rosterSize` THROW
  **correct as shipped**. ⛔ Trap 1's three mechanical blocks were all moot.
- ⭐⭐ **`D7` DISSOLVED BY IDENTITY, and I verified the premise it rests on rather than trusting it.**
  `rosterSize == assignedCount` holds because `member_pool_assignments`' PK is `(pool_id, member_id)`
  and its rows are written from the **same** `memberAssignments` value `serializePoolSnapshot`
  receives. ⇒ ⛔ the two producers **cannot** diverge; the identity is asserted in a unit test.
- ⚠⛔ **AC7(b)'s DECRYPT VOLUME IS WRONG A SECOND TIME, and I corrected it AGAIN.** 2026-09-04 said
  *"50× (1-2 → 100)"* — false in both directions. 2026-09-06 corrected it to *"50 → ~150"* — ⚠ also
  wrong: it assumed **both** accounts are decrypted, but the two are **EQUAL destinations for the
  SAME nominee**, so the read returns **ONE** ciphertext. ⇒ ⭐ **the true step is 50 → up to 100.**
  ⛔ Decrypting the second would be a Tier-1 decrypt with **no authorising purpose**.

#### ⚠⛔ The three decisions I made that the story left to the builder

1. ⭐⭐ **THE DOUBLE-ABSENCE CASE (AC7's open item) — RULED: SILENCE.** Its two offered options are
   one **FALSE** and one **FORBIDDEN**: *"demonstrate it unreachable"* fails (a drive with no bank
   details for a family that has not authorised publication has ⛔ no renderable line **today**), and
   *"extend the variant set"* is a **COPY ACT on Trustee-ratified text**. ⇒ where ⛔ no ratified
   variant fits, the row renders **⛔ NO SENTENCE** — ⛔ no placeholder, ⛔ no partial sentence, ⛔ no
   marker. ⭐ Recorded at `2026-09-07-205` cl.6; the copy extension is left **open with a named
   trigger**, ⛔ never *"resolved"*.
2. ⭐ **THE `₹` SPACING.** The routing note writes `₹19.45 lakh`; the shipped `formatCurrency` writes
   `₹ 19,45,000`. ⚠ Both forms appear on the **same page** — Closed rows exact, Live rows short — so
   two spacings would be the *"two money formats"* defect the follow-up warned of. ⇒ ⭐ ONE house
   form, `₹ ` with a space, stated at the formatter.
3. ⭐ **`page.intro` NAMES ⛔ NO STAGE WORD AT ALL.** It had to be rewritten (it said *"Drives that are
   still **Live are not listed here**"*). ⚠ Restating the three words there is exactly the two-source
   pressure `-193` cl.3 exists to close, and the section headings + `stage.*.help` already carry them.
   ⇒ ⭐ the redundancy that went stale is **removed**, ⛔ not re-created.

#### ⭐ Assertions that reversed by ruling — ⛔ ELEVEN of them, ⛔ none deleted

⭐ Every one is **NARROWED or AMENDED with its prior text kept verbatim**, and several came out
**STRICTER**:
`sahyog-vivran-read.test.ts` (*"strictly wider"* → the reference check, which is stronger at equal
membership) · `sahyog-drive-link-a11y.test.ts` (⭐ its own comment demanded the author of a third
table *"decide deliberately"* — the decision is recorded in the test) · `sahyog-render.test.ts`'s AC4
quarantine and its sort-affordance loop (⚠ which would have gone **VACUOUS** — it scanned one stage,
and `meter` sits only on the Live set) · the two field-set censuses (9 → 14) · the Tier-1-public
exception ledger (3 → 4) and the index's Tier-1-at-`public` set (1 → 2) · **both**
`sahyog-shared-dark-copy.test.ts` assertions (⭐ the first's author left the successor property **in
writing**) · and three live-DB cases.

#### ⚠⛔ What is deliberately NOT here

- ⛔ **⛔ NO drive-page render.** `D2` rules the amount onto both surfaces; the drive page is
  **`11b-3b`'s** by `2026-09-02-176` D1(b), and `D1(c)` **REFUSES** a second multiplication *"anywhere
  in this app"*. ⇒ this story amends that page's **prose** and renders ⛔ nothing on it, and ⛔ does not
  lift the `@twt/ui` fence.
- ⛔ **⛔ NO `pariwar.manage_drive_target` retirement** — a **catalog act**, vehicle **`11b-18`**, on
  its own branch. ⛔ `PERMISSION_CATALOG_VERSION` is untouched and `42` appears ⛔ nowhere here.
- ⛔ **⛔ NO `apps/mobile` file changed**, and `@twt/ui`'s `pool-progress` is **untouched**.
- ⏳ **The `11b-3b` `confirmedPercentage` divergence is RECORDED from this side only** — 11b.14 decides
  ⛔ nothing for that story and ⛔ does not edit its file.

### File List

#### Governance (⛔ no code)
- `.decision-log.md` — **`2026-09-07-204`** (the meter, लक्ष्य, three superseded ratified clauses,
  `-203`'s missing forward pointer), **`2026-09-07-205`** (the nominee name on the index),
  **`2026-09-07-206`** (the five code-review answers), and **`2026-09-08-207`** (the second review's
  two rulings — `confirmedPercentage` off the wire for archived rows; ₹0-closed-drive silence).
- `_bmad-output/planning-artifacts/epics.md` — Story D annotated; FR-76 recorded **restored**;
  `:4872`'s AC parenthetical recorded **superseded**.
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-09-07-11b14-code-review-five-questions.md`
  · `…-2026-09-08-11b14-code-review-two-questions.md` — the two code-review escalations, each with a
  recorded Panel-ruling outcome section.
- `_bmad-output/implementation-artifacts/sprint-status.yaml` — row `in-progress → done`; **four** stale
  statements in its comment block amended and named; `last_updated` ledger (Task 0, then the
  2026-09-07 / 2026-09-08 review passes and the `-207` rulings).
- `_bmad-output/implementation-artifacts/deferred-work.md` — the `deferred-work.md:8352` reveal
  question **answered**; the double-absence item **answered**; the two 2026-09-08 review passes'
  6 deferred items with named triggers.
- `friction-budget.md` — Story 11b.14 disposition (Task 9).

> ⭐ **The 2026-09-08 reviews (Chunk A + Chunk B) and the `-207` rulings AMENDED the source and test
> files already listed below — ⛔ no new source file, ⛔ no new test file.** The `Review Findings`
> section carries every finding and its disposition; Change Log `2.1` summarises. Notable amendments:
> `public-read.ts` (integer-first percentage, `fixed_amount <= 0` guard, `MAX_DRIVE_TARGET_INR`
> ceiling, Q1/A stage-gate) · `currency.ts` (sub-₹1-lakh + integer + upper-bound throws) ·
> `sahyog.server.ts` (integer/range hardening, `.trim()` checks, `confirmedPercentage` null) ·
> `sahyog-render.ts` (Q2/B `driveIndexLine` ₹0 silence; one-directional coupling note) ·
> `sahyog-drive.ts` (`confirmedPercentage` → `.nullable()`) · matrix YAML + `sahyog-shared.json`
> ×2 (amend-and-name of `-206`-superseded prose).

#### Domain
- `packages/domain/src/pool/public-read.ts` — predicate + vocabulary + total map (+
  `publicStatusForPoolState`); `driveConfirmedPercentage`; `resolveDriveTargetForPublic`;
  `NOMINEE_ACCOUNT_HOLDER_NAME_CIPHERTEXT`; `deliveredTotal` hoisted; the quarantine amended.

#### Contracts
- `packages/contracts/src/public-pages/sahyog-drive.ts` — `live` on the enum; `confirmedPercentage`,
  `driveTargetInr` (optional), `amountRaisedInr`, `nomineeName`; the *"never a sum"* amendment.
- `packages/contracts/src/public-pages/sahyog-vivran.ts` — the same amendment + the `11b-3b` fence.
- `packages/contracts/src/public-pages/matrix.ts` — the fourth `RULED_TIER1_PUBLIC_EXCEPTIONS` pair.
- `packages/contracts/public-pages/public-vs-private-matrix.yaml` — four new fields; the stale
  *"name form NOT RULED"* paragraph amended.
- `packages/contracts/src/drive-target/drive-target.ts` · `scripts/emit-openapi.ts` · `openapi/v1.yaml`
  (**re-emitted**) — Trap 9.

#### API
- `apps/api/src/modules/public-pages/handlers.ts` — the nominee decrypt inside the existing bounded
  map; the three new fields serialized; `driveTargetInr` **spread** (key ABSENT, ⛔ never `null`).

#### i18n
- `packages/i18n/src/currency.ts` (`formatCurrencyShort`, `formatCount`) · `src/index.ts` ·
  `locales/{en,hi}/sahyog-drive.json` · `locales/{en,hi}/sahyog-shared.json`.

#### Public web
- `apps/public/src/lib/sahyog-render.ts` — three-way partition + label; `SahyogSectionStage`;
  the two ruled amount formatters; `selectIndexLineVariant`; the meter column; Trap 4.
- `apps/public/src/lib/surface-fields.ts` — five new model fields + their matrix ids.
- `apps/public/src/lib/sahyog.server.ts` — the hand-typed literal-set guard.
- `apps/public/src/pages/sahyog.astro` — the Live section, the bar + its ruled motion, लक्ष्य,
  the index-line resolver, the staleness + address-publication statements.

#### Tests (new)
- `packages/domain/tests/pool/sahyog-drive-listing-predicate.test.ts`
- `packages/i18n/tests/currency-short.test.ts`
- `apps/public/tests/sahyog-live-section.test.ts`
- `apps/public/tests/sahyog-nominee-index-line.test.ts`

#### Tests (amended / narrowed — ⛔ none deleted)
- `packages/domain/tests/pool/sahyog-vivran-read.test.ts`
- `packages/domain/tests/integration/pool/sahyog-drive-public-read.spec.ts`
- `packages/contracts/tests/drive-target-ceiling-sync.test.ts` · `tests/public-pages.test.ts`
- `packages/i18n/tests/sahyog-shared-dark-copy.test.ts`
- `apps/api/tests/integration/public-pages/sahyog-drive.spec.ts`
- `apps/public/tests/sahyog-render.test.ts` · `sahyog-copy.test.ts` · `sahyog-empty-section.test.ts`
  · `sahyog-drive-link-a11y.test.ts` · `tests/integration/public-pages/scrape-test.spec.ts`

## Change Log

| Date | Version | Description | Author |
|---|---|---|---|
| 2026-09-08 | 2.1 | ✅⭐⭐ **SECOND CODE REVIEW (two chunks) + TWO PANEL RULINGS — APPLIED.** ⭐ Chunk A (data/logic) + Chunk B (public/API), three adversarial layers each. **28 findings**: **18 patches applied**, **6 deferred**, **~13 dismissed**, **2 escalated → ruled**. ⚠⛔⛔ **THEME: the 2026-09-07 pass fixed a bug in one file and left the twin in another** — `driveConfirmedPercentage` still divided-before-scaling (fixed: integer-first); `amountRaisedInr` / `expectedTotal` unguarded for `fixed_amount <= 0` (fixed: `Math.max(0,…)` + classification guard); the matrix YAML `drive_progress_percentage` desc and both `sahyog-shared` `$comment.drive_target` strings still carried `-206`-superseded text (amended-and-named). ⭐ `formatCurrencyShort` gained a sub-₹1-lakh throw + integer/upper-bound guards; `isSahyogDriveResponse` gained `Number.isInteger` + range checks (a malformed body now falls to the OUTAGE arm, ⛔ not a 500) + `.trim()` name/district checks; a real `live`-row fixture landed in `sahyog-serves.test.ts` and `scrape-test.spec.ts`; the AC5 copy scan extended to the four new `sahyog-shared` strings; `buildSahyogView`'s redundant section-split arm collapsed. ⭐⭐ **PANEL RULING — `2026-09-08-207` (DR + KB):** **(cl.1 / Q1 → A)** `confirmedPercentage` LEAVES THE PUBLIC WIRE for `closed` / `verified` rows — a **Live-row datum** end to end (contract `.nullable()`, read path gated on `currentState === 'live'`, validator accepts `null`) ⇒ an archived drive's roster size can ⛔ no longer be recovered from the JSON route. ⛔ `2026-09-07-206` cl.1 **NOT reversed** — the Live-row `82%` still crosses. **(cl.2 / Q2 → B)** a `closed` / `verified` drive with `amountRaisedInr === 0` renders ⛔ **NO `index_line.*` sentence** — SILENCE, the same posture `2026-09-07-205` cl.6 gives this sentence; ⛔ Option A (a bespoke zero-state pair) declined, ⛔ Option C (accept *"₹ 0 contributed…"*) declined. One `driveIndexLine` branch, ⛔ no new copy. ⚠ **⛔ NO migration, ⛔ no new key, ⛔ no new admin surface.** Governance committed FIRST (decision entry + routing-note outcome + story bullets). Verified: `@twt/contracts` **1104** · `@twt/domain` **3333** · `@twt/public` **547** · `@twt/api` **1219** (live DB `:5433`) · typecheck + lint clean · `openapi/v1.yaml` deterministic. | BigDev + Claude |
| 2026-09-07 | 2.0 | ✅⭐⭐ **IMPLEMENTED — ALL TASKS COMPLETE; STATUS → `review`.** ⭐ Execution order **0 → 2 → 3 → 4 → 5 → 6 → 8 → 7 → 9**, as the file required. ⚠⛔⛔ **THE FIRST THING THIS PASS FOUND WAS THAT THE FILE'S OWN `CURRENT STATE` BLOCK WAS STALE:** its four *"OPEN, ⛔ not blocking"* follow-ups were **ALREADY RULED** in the routing note (**§12.1/§12.2, §13.4, §13.5, §14.1, §18.5**) — ⭐ ONE sentence per Live row · the **`₹` appears** · **TRUNCATE** at *exactly* ten lakh, trailing zeros trimmed · and **लक्ष्य's slot is NAMED** (*"right top or right of progress bar"*). ⇒ ⛔ nothing was escalated; ⭐ everything was built from the ratified record. ⚠ **One consequence had to be corrected mid-build:** on the header's reading लक्ष्य had been written as *"server-side, ⛔ never reaching a response body"* — ⭐ **§13.2 rules the opposite** (`revealToPublic` is *"read by the public Live row"*), and the doc-block and handler were corrected before the commit landed. ⭐⭐ **GOVERNANCE FIRST, TWICE:** **`2026-09-07-204`** (the meter measures **contributors**; लक्ष्य is the **derived** total; ⛔ **THREE** Trustee-ratified clauses superseded — `-191` cl.4, `-189` cl.2(d), `-190` cl.7(a); `-203`'s missing forward pointer supplied) and **`2026-09-07-205`** (the nominee name on the **INDEX** — ⛔ a **SECOND** ruling, ⛔ never an inheritance, because the allowlist pins **(surface, field) PAIRS**). ⭐ `epics.md` annotated: **FR-76 RESTORED**, `:4872`'s parenthetical **superseded**. ⭐⭐ **`D1(a)`'s BUILD DISSOLVED** — the ruling makes the bar exactly what `pool-progress` already ships ⇒ ⛔ **no component change**, ⛔ no new input key, ⭐ the anti-widening gate **untouched**, the THROW **correct as shipped**; ⛔ Trap 1's three blocks all moot. ⭐ **`D7`'s unstated premise VERIFIED** (`rosterSize == assignedCount`, by PK and one writer) and pinned as a test. ⛔⛔ **TRAP 6's FIVE ARTEFACTS MOVED TOGETHER** — and the two that fail silently both **FIRED FIRST**: `sahyog-serves.test.ts` caught the `.server.ts` literal-set drift exactly as its comment predicts, and the three-way partition is what stops every live drive rendering under *"Closed drives", labelled "Closed"*. ⛔⛔ **TRAP 9's SIX SITES REPAIRED**, `openapi/v1.yaml` **RE-EMITTED** (⛔ never hand-edited), ⛔ **no behaviour moved** and ⛔ `11b-13` **NOT** amended retrospectively. ⛔⛔ **TRAP 10 HONOURED** — `deliveredTotal` **hoisted, ⛔ not duplicated**; ⛔ **no drive-page render**; ⛔ the `@twt/ui` fence **not lifted**; the `confirmedPercentage` divergence **RECORDED** from this side only. ⭐⭐ **THREE DECISIONS THE STORY LEFT TO THE BUILDER, ⛔ all recorded:** **(1)** the **double-absence** case — its two offered options are one **FALSE** (it is demonstrably reachable) and one **FORBIDDEN** (extending ratified copy) ⇒ ⭐ **RULED SILENCE** (`-205` cl.6), with the copy extension left **open under a named trigger**; **(2)** ⭐ **ONE house `₹` spacing**, because both money forms appear on the **same page**; **(3)** ⭐ `page.intro` now names **⛔ no stage word at all** — the redundancy that went stale is **removed**, ⛔ not re-created. ⚠⛔ **ELEVEN SHIPPED ASSERTIONS REVERSED BY RULING — ⛔ NONE DELETED**, several **stricter** afterwards; ⭐ two carried their own successor instruction in writing, and ⭐ one (the sort-affordance loop) would have gone **VACUOUS** because it scanned a single stage. ⚠ **AC7(b)'s decrypt framing corrected a SECOND time** — ⛔ not *"1-2 → 100"*, ⛔ not *"50 → 150"*, ⭐ **50 → up to 100**: the two accounts are EQUAL destinations for the SAME nominee. ⭐ **Measured p95 RECORDED: `5.6ms`**, with its local-provider limit **stated**. ✅ **`ci:local` green** — `integration-tests` included (**5,553** tests across eight packages at `--concurrency=1`); ⚠ nine parallel-run failures re-verified as the known shared-`PARIWAR_A` artifact, ⛔ not a regression. ⭐ Task 9's friction disposition: ⛔ **NO new row** — the story only ever **gives** — with the measured `page_weight_bytes` rise **3942 → 11229** stated and the baseline ⛔ **not** ratcheted. | BigDev + Claude |
| 2026-09-07 | 1.0 | ⚠⛔⛔ **RE-VALIDATED (`bmad-create-story validate`) — 16 FINDINGS, ⛔ ZERO ROWS MOVE, ⛔ NO CODE.** ⭐ **⛔ ZERO non-`_bmad-output` files changed between `55e3eee7` and `670750c5`** ⇒ ⭐ every 2026-09-06 anchor **re-verified and still true** (⚠ two corrections). ⛔ What moved is the **record**. ⭐⭐ **A `CURRENT STATE` block now heads the file** — ⛔ a reader met *"BLOCKED, do not start"* **three times** before reaching *"RULED, build it"*; ⛔ nothing deleted, ⭐ the strata kept below it. ⛔⛔ **TRAP 9 — SIX SHIPPED SITES ASSERT THE SUPERSEDED METER RULING BY THIS STORY'S NUMBER**, and ⛔ one is the **committed client-facing spec**: `drive-target.ts:57`/`:75` · `drive-target-ceiling-sync.test.ts:80-83` (a **test NAME**) · `emit-openapi.ts:517-519`/`:2082`/`:2111` · ⛔⛔ **`openapi/v1.yaml:11168`/`:11205`**, which **also** restates the superseded `-189` cl.2(d). ⇒ ⭐ **AC6 amended and NAMED** so *"Nothing else moves"* stops forbidding the repair; **Task 6** owns it; ⭐ the emitter is amended and `v1.yaml` **re-emitted**, ⛔ never hand-edited; ⛔ **behaviour changes NOWHERE** (`.positive()` stays) and ⛔ **`11b-13` is NOT amended retrospectively** — ⭐ a supersession, ⛔ never a defect. ⛔⛔ **TRAP 10 — `11b-3b` (`ready-for-dev`) OWNS THE DRIVE-PAGE AMOUNT BY `D1(b)` (`2026-09-02-176`), AND `D1(c)` REFUSES WHAT TASK 4 REACHED FOR** — *"a second multiplication **anywhere in this app** is the defect"*, written into **four** `apps/public` sites; ⛔ this story named `11b-3b` **ZERO** times across five drafts. ⇒ ⭐ `D2`'s **drive-page half DEFERRED to `11b-3b`** (⭐ a key that **exists** in `sprint-status.yaml`); ⭐ **Task 4 RETURNS `deliveredTotal` (`:761`), ⛔ never a new multiplication**; ⛔ D does ⛔ not lift the `@twt/ui` fence (⭐ `apps/public` has **no** `@twt/ui` dep — a `package.json` fact); ⚠ and the **`confirmedPercentage` divergence** with `11b-3b` AC3b (*"⛔ not authorised … needs its own decision"*) is **RECORDED**, ⛔ not silently taken. ⛔⛔ **AC0(b) ADDED — THE 2026-09-07 RULINGS EXIST IN ⛔ NO DECISION-LOG ENTRY** (its head is `2026-09-06-203`): ⭐ three **Trustee-ratified** clauses (`-191` cl.4 · `-189` cl.2(d) · `-190` cl.7(a)) are superseded with ⛔ no entry and ⛔ no forward pointer, ⚠ while `-203` cites `-191` cl.4 as what it implements. ⇒ ⭐ **the entry lands in Task 0's `governance:` commit, before any code.** ⚠⛔ **`deferred-work.md:8352` — A THIRD DEFERRAL ROUTED HERE BY NAME WITH TASK 3 AS ITS TRIGGER**, ⛔ never picked up; ⭐ `D4` makes this story its *"first consumer"* ⇒ answered inline: लक्ष्य is **derived**, so *"revealed with no target"* resolves to the derived total, ⭐ and the ⛔ only residual absence is a **zero-assignee** pool ⇒ **silence**. ⚠⛔ **THREE CONTRADICTIONS RESOLVED, ⛔ prior text kept:** Task 3 held **both** *"`D4` RULED — build it"* **and** *"`D4` — with the Panel, not the dev agent's call"*; Task 3 ordered consuming **`resolveEffectiveDriveTargetInr`** while the Dev Notes declare it **NO CONSUMER** (⛔ v0.9 removed its role — ⭐ the visibility resolver **only**); Task 3 still said *"Expected ₹X lakh"* where AC2 says **लक्ष्य** from a **derived** source. ⚠⛔ **AC3 STILL ORDERED A HEADLINE THE PANEL REPLACED** — ⭐ a **third** wording, live beside `D5`'s ratified pair and `D6`'s lakh-form ⇒ ⭐ **`D5` is the ⛔ only normative text**; Task 5 authors it under governance and ⛔ **STOPS at the number form**. ⭐ **Task 1c DISCHARGED · *"THREE open"* DISCHARGED · the 4 follow-ups carried as ⛔ non-blocking.** ⚠⛔ **`pariwar.manage_drive_target` IS RULED RETIRED** (`4a9fd5ae`/`670750c5`, ⛔ **after** v0.9) — ⭐ the `-190` cl.4 retain-and-state default is **OVERRIDDEN**, and the vehicle is **`11b-18-drive-target-write-authority-retired`** on its **own branch**; ⛔ **not** this story (AC6). ⭐ **Sprint row: FOUR stale statements**, ⛔ not one — the discharged BLOCK, `:4865`, *"ZERO open decisions"* + D1's superseded *"optional rupee denominator"* / *"NO TARGET ⇒ NO BAR"*, and D2's wrong `:133`/`:481`. ⚠ **Anchor corrections:** `permissions.ts:1056` is the ⛔ **wrong FILE** (contracts' copy is **38 lines**) ⇒ `domain/src/rbac/permissions.ts:1054`/`:1079`, version **41** at `:650`; `sahyog-vivran.ts` is **`:346-347`**; `sahyog-shared.json` holds **TWELVE** keys (⛔ not 11, ⛔ not 14) — ⭐ the substantive *"no headline exists"* claim **re-verified**. ✅⭐ **AND `D7`'s UNSTATED PREMISE IS VERIFIED AND WRITTEN DOWN:** `rosterSize == assignedCount` holds by construction — PK `(pool_id, member_id)`, written from the **same** `memberAssignments` `serializePoolSnapshot` receives ⇒ ⛔ the two producers **cannot** diverge, ⭐ so the dissolution is sound. | BigDev + Claude |
| 2026-09-07 | 0.9 | ✅✅⭐⭐ **RULED (DR + KB): *"Use the derived total."*** ⛔ Zero rows move; ⛔ no code. ⭐ **लक्ष्य = `assignedCount × pools.fixed_amount`** — the drive's own expected contribution, ⛔ never typed by anyone. ✅✅ **`D7` IS DISSOLVED BY IDENTITY, ⛔ not ruled away:** `amount / लक्ष्य = (confirmed × fA) / (roster × fA) = confirmed / roster` **= the bar** ⇒ ⛔ they **cannot** disagree, for any drive at any value (⭐ verified: 16,700 · ₹300 · 6,485 → both **38.8323%**). ⭐ The bar now reads correctly **both ways at once**. ⚠⛔⛔ **TWO MORE TRUSTEE-RATIFIED CLAUSES SUPERSEDED — ⭐ named, ⛔ never re-read:** **`-189` cl.2(d)** (*"Superadmin-settable, PER-PARIWAR … the SAME target for every drive"*) superseded **as to the VALUE**, ⭐ its *"enable switch"* half survives; **`-190` cl.7(a)** (*"the PARIWAR ADMIN sets the target from day 1"*) superseded — ⭐ there is ⛔ **no setter**. ⭐ **cl.7(b)/(c) STAND** — the ruling replaces the **VALUE's source**, ⛔ not the **visibility rule** ⇒ `D4`/§13.2 undisturbed: gated on `reveal_to_public`, `super_admin`-only, **default OFF** ⇒ ⛔ **nothing renders at launch**; ⚠ the switch's meaning shifts to revealing **what the drive needs**, ⛔ no longer *"the Trust's aim"*. ⛔⛔ **AND `public-read.ts:739-743`'s QUARANTINE IS NOW *FULLY* SUPERSEDED** — **both** totals cross (`deliveredTotal` as the amount, `expectedTotal` as लक्ष्य) ⇒ ⭐ amend and NAME it, ⚠ D2's discipline a **second** time on the same comment. ⭐ **⛔ No new admin surface, ⛔ no write path, ⛔ no migration** — both operands are **already selected on this query** (`:703`, `:695`). ⚠ **Zero-assignee ⇒ ⛔ NO लक्ष्य** — ⭐ silence, ⛔ never `₹0`. ⚠⛔ **COST: half of Story C is now UNCONSUMED** (`pariwar_drive_target_schedule`, `pariwar.manage_drive_target` at catalog v41, the resolver, the admin target form) ⇒ ⭐ **RETAIN and STATE**, per the `-190` cl.4 masking-window precedent; ⏳ retiring the minted key is a **catalog act** and awaits BigDev. ✅ **लक्ष्य** confirmed as the Hindi label. | BigDev + Claude |
| 2026-09-07 | 0.8 | ✅✅⭐⭐ **`D3` ANSWERED AND CLOSED BY CONSTRUCTION; ⚠⛔ A TRUSTEE-RATIFIED CLAUSE IS SUPERSEDED; ⏳ `D7` OPENS.** ⛔ Zero rows move; ⛔ no code. ✅ **(DR + KB):** *"Progress bar should show the % of contributor already contributed in that pool."* ⚠⛔⛔ **THIS SUPERSEDES `2026-09-04-191` cl.4 — itself Trustee-ratified (DR + KB):** *"THE PROGRESS BAR FILLS AGAINST A **RUPEE** TARGET."* ⭐ `-190` follow-up (ii) framed exactly this binary (*"rupees or contributors?"*); cl.4 took rupees, ⭐ the Panel now takes contributors — ⛔ same Panel, three days later, ⭐ a legitimate change on a question the record shows was always two-sided. ⭐ **Recorded as a SUPERSESSION with the prior text named**, ⛔ never a re-reading. ⭐ cl.4's other half — the participation-first headline — is ⛔ undisturbed. ✅✅ **`D3` IS CLOSED BY CONSTRUCTION, ⛔ not mitigated** — the bar is `confirmedCount ÷ rosterSize`, so dividing amount by fill returns the **ROSTER SIZE**, ⛔ not the target ⇒ ⭐⭐ **the hidden figure is ⛔ no longer derivable at all**; ⛔ all three escalated options are MOOT. ⭐⭐ **AND `D1(a)`'s COSTS FALL AWAY** — the shipped `pool-progress` **already does this** (`presenter.ts:73-74`) ⇒ Trap 1's three blocks are ⛔ ALL MOOT: ⛔ no new input key ⇒ **the anti-widening test is UNTOUCHED** · ⭐ `rosterSize` IS the denominator · ⛔ `fixedAmount` unchanged; ⭐ **the `confirmedCount > rosterSize` THROW is CORRECT AS SHIPPED.** ⚠ `D1`'s *"no target ⇒ no bar"* is superseded — ⭐ the bar **always renders**; successor: *"no target ⇒ no **Expected** figure"*; ⚠ a zero-assignee pool renders a **0% bar**, ⛔ not an error. ⚠ **One consequence recorded ⛔ not asked:** a participation % ⛔ cannot be shown without **roster size** becoming derivable — ⭐ inherent to the ruling ⇒ ⛔ we will ⛔ not ask the Panel to re-decide it. ⭐ **Build decision: the wire carries the PERCENTAGE ONLY**, ⛔ never `rosterSize`. ⏳ **`D7` OPENS** — ⛔ the bar counts **people** while *"Expected"* counts **rupees**, set independently ⇒ a bar at **39%** can sit beside *"Expected ₹25 lakh"* on a drive that has raised **78%** of it. ⭐⭐ ⛔ **Nothing is blocked** — the switch is OFF, so ⛔ no *"Expected"* renders at launch. | BigDev + Claude |
| 2026-09-07 | 0.7 | ✅⭐⭐ **`D4` · `D5` · `D6` ALL CLOSED; the bar's motion RULED. ⚠⛔ `D3` REMAINS OPEN.** ⛔ Zero rows move; ⛔ no code. ✅ **`D4` (DR + KB):** *"expected figure shows only when Trust switches on. And it should be turned off."* ⇒ ⛔ `-190` cl.7(b)/(c) **STAND, ⛔ not superseded**, and ⭐⭐ **`revealToPublic` acquires a CONSUMER, built in THIS story**, gated, default fail-closed ⇒ ⛔ **what launches shows ⛔ no expected figure anywhere**. ⭐ The shipped inert-switch test is **NARROWED** ("absent while OFF" + a mirror for ON), ⛔ never deleted. ⭐ **Pool-Reality #2 is CONDITIONAL, ⛔ not live** — with the switch OFF the bar carries ⛔ no visible target, which IS cl.2(c)'s own resolution; ⛔ not withdrawn, ⭐ **recorded against the switch** so whoever first flips it meets it first. ⚠ `-189` cl.3 likewise: story **E** owes members the figure ⛔ only on that condition. ⚠ **THE CUT-OFF MOVED** — *"at **Exactly** ten lakh"* supersedes *"exceeds"* ⇒ the test is **`>=`**; ₹10,00,000 renders **₹10 lakh**. ⭐ **The TARGET follows a DIFFERENT rule** — *"always in Lakh or Crore"* ⇒ a ₹8,00,000 target renders **₹8 lakh**. ⛔ Two rules, DELIBERATE — ⛔ do not "align" them. ✅ **The bar's motion — RULED (A) by BigDev:** grows from nothing on load, then **holds still**; ⛔ no ripple, ⛔ no repeating shine. ⭐ Ground: `s-maxage=300` ⇒ a moving bar would assert money is arriving while a visitor watches. ⭐ CSS-only, `prefers-reduced-motion` static, **Live rows only**. ⚠⛔ **AND ONE CONSEQUENCE DECIDED, ⛔ not asked:** `active_contribution.progress_a11y` carries the SAME `{confirmed} of {total}` shape as the label `D6` removed and would name the denominator to assistive tech ⇒ ⭐ **the bar is `aria-hidden`; the ruled sentence beneath carries the meaning.** ⏳ **Hindi for *"Expected"* asked TWICE, ⛔ unanswered** ⇒ building **लक्ष्य** as a STATED assumption, ⛔ revocable. ⭐ Three more declared, ⛔ not silent: `₹` on the target · lakh→crore at ₹1 crore · trailing zeros trimmed. ⚠⛔⛔ **`D3` IS ⛔ NOT CLOSED AND ITS SHAPE BARELY MOVED** — the target stays hidden by default, the fill is a rendered integer percentage of `amount / target`, and ⛔ **below ₹10 lakh the amount renders EXACTLY** ⇒ `target ≈ ₹8,55,000 ÷ 0.17` recovers to ~**±3%**, a band set by the PERCENTAGE's rounding, ⛔ not the amount's; above ₹10 lakh the two-place cut costs only ~±0.03% ⇒ ⭐ **the cut-off barely helps.** ⇒ ⛔ **`D3` still BLOCKS Task 3.** | BigDev + Claude |
| 2026-09-07 | 0.6 | ✅⏳⭐⭐ **`D5` NARROWED — BigDev supplied the reading and the record backs it; and `D6` OPENED and ROUTED.** ⛔ Zero rows move; ⛔ no code. ✅ **THE TWO RATIFIED SENTENCES ARE TWO STAGES, ⛔ NOT TWO SURFACES:** **Live** rows take `-190` cl.6's *"…and counting"* headline; **Closed · Verified** rows take `sahyog-shared:index_line.*`. ⭐ **The evidence is PROVENANCE, ⛔ not tense** — cl.6 adopts the wording **delegated at `-189` cl.2(e)**, and cl.2 is titled *"(Q2) — YES: A COLLECTING DRIVE IS LISTED"*, with the Panel's own example *"19.45 lakh and counting, by 43k members"*; and the 2026-09-05 index line was ratified against an index listing **`closed` + `settled` ONLY** — ⛔ `live` is unlisted and **this story adds it** — while occupying the **close-of-cycle** slot, which is structurally null for an unclosed drive. ⇒ ⛔ **the "which surface" question is WITHDRAWN from the Panel.** ⚠⛔ **AND ONE 2026-09-06 CLAIM IS WITHDRAWN AS OVER-STATED** — that the index line *"carries no member count ⇒ cannot satisfy participation-first"*; the 11b.12 note **§7.1(7)** shows the omission was **deliberate** (*"the confirmed count is ALREADY on the same row ⇒ don't restate a number"*) and the count is a **column**. ⚠ **Open consequence recorded, ⛔ not resolved:** `index_line.*` is what carries the **nominee name**, and it is now Closed · Verified only, while cl.6's Live sentence has ⛔ no `{nominee_name}` slot ⇒ **does a Live row carry it, and where?** ⏳⛔⛔ **`D6` — THE BAR'S OWN LABEL NAMES ITS DENOMINATOR.** Read from the shipped render (`ActiveContributionCard.tsx:234-281`) with every key resolved to its **actual string in both locales**: directly above the bar sits `active_contribution.progress` = *"{confirmed} of **{total}** contributions confirmed"* / *"{total} में से {confirmed} अंशदान पुष्ट"*. ⇒ under `D1(a)` that `{total}` **IS the target** ⇒ ⛔ **the bar built to hide it would PRINT it, in words, in both languages.** ⚠ ⭐ A **different channel from `D3`** — ⛔ no arithmetic required — and AC2's ban (*"no percentage label that lets it be **inferred by arithmetic**"*) ⛔ does not reach it. ⚠ ⛔ Deleting the label is ⛔ not obviously right either: cl.8 rules *"the UI carries the understanding"*, and an unlabelled bar carries none. ⭐ Four options recorded, ⛔ none pre-ruled; ⭐ **`D6` interlocks with `D4`** — a revealed target makes the shipped label lawful for that Pariwar. ⇒ **Tasks 3 and 5 stay blocked; ⭐ Task 5 may build the stage SPLIT today — ⛔ only the Live STRING waits.** | BigDev + Claude |
| 2026-09-07 | 0.5 | ⏳⭐⭐ **`D4` AND `D5` ROUTED TO THE TRUSTEE PANEL — ⛔ BigDev rules neither; ⛔ zero rows move; ⛔ no code.** ⇒ `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-09-07-11b14-drive-target-reveal-and-the-unwritten-headline.md` ⭐ **Q1 (`D4`):** did `-190` cl.7(c)'s *"ONLY A SUPERADMIN may make it visible, separately for member and for public"* mean the figure would actually appear — and is D, which `-196` cl.8 names *"its first consumer"*, the story that makes it so? ⛔ The switch is built, governed, `super_admin`-gated and DB-constrained, and **every** non-test reference to it is definition, storage, write path or admin API — ⛔ **zero readers in any member- or public-facing render**; `resolveEffectiveDriveTargetInr` and `resolveDriveTargetVisibility` have ⛔ **zero production callers**; `apps/public/src` and `apps/mobile` contain ⛔ **zero** references to the target in any form; and a **shipped test** sets `reveal_to_public = true` and then asserts seven target tokens are absent — ⭐ the programme has already codified that the switch changes nothing. Story **E** repeats the omission on the member axis ⇒ ⛔ cl.7(c) has ⛔ no consumer on either axis it names. ⭐ **Q2 (`D5`):** cl.6 adopted a headline in the Panel's words; both `sahyog-shared.json` files hold **14 keys** and ⛔ none is a headline, and `"and counting"` / `"lakh"` / `"have stood with"` / `"members have stood"` each return ⛔ **0 files** across the entire locale corpus. ⚠ A **second** ratified money sentence (the 2026-09-05 index line) IS shipped, carries ⛔ no member count, and ⛔ nothing says which surface takes which. ⭐ `formatCurrency` **executed**: `"₹ 19,45,000"` (en) / `"₹ १९,४५,०००"` (hi) — ⛔ never `"₹19.45 lakh"`. ⭐⭐ **The note rests on ratified text and verified repository state ONLY** — ⛔ ⛔ no code comment, doc-block or story prose is used as evidence, and §7 lists every check so each claim is re-runnable; ⚠ the two coherent readings are labelled **INFERENCE** and argued in both directions (§5). ⇒ **Task 3 and Task 5 BLOCKED; every other task proceeds.** | BigDev + Claude |
| 2026-09-06 | 0.4 | ⚠⛔⛔ **VALIDATED (`bmad-create-story validate`) — 26 FINDINGS, TWO NEW OPEN DECISIONS, ⛔ ZERO ROWS MOVE.** ⭐ Three adversarial passes over a baseline that had moved **105 non-`_bmad-output` files**. ⛔ **`D4` OPEN** — AC2 quotes `-190` cl.7(b) and **drops cl.7(c)**; C's `revealToPublic` has ⛔ **ZERO** production readers (admin write + DB + RLS + CHECK + `super_admin` key, ⛔ no render anywhere), and `-196` cl.8 names **this story** as the target's *"first consumer"*. Story **E** repeats it on the member axis ⇒ ⛔ cl.7(c) has ⛔ no consumer in the whole split. ⛔ **`D5` OPEN** — AC3's ruled headline **does ⛔ not exist** in B's shared copy (`"and counting"` / `"lakh"` appear ⛔ nowhere under `locales/`), ⛔ no ruling assigns it a surface, and ⛔ no formatter produces either figure. ⭐ **AC7 gains the double-absence open item**, routed here **BY NAME** by 11b.12's code review — two combinations have ⛔ NO variant and `t()` **throws** ⇒ a **500 for the whole page**. ⚠ **Traps 6-8 added:** widening the predicate is **five** artefacts (⛔ two fail silently — every live drive would render under *"Closed drives"*); **two matrix gates**, one of which **forbids its own remedy**; and **test-pinned copy in both locales goes FALSE**. ⚠ **D1 amended** — the anti-widening test rejects ⛔ ANY new input key, and `rosterSize`/`fixedAmount` are required. ⚠ **D2 amended** — **four** sites, ⛔ not two, including `public-read.ts:739-743`, which prohibits Task 4's preferred option **by name**. ⚠ **AC7(b) corrected** — *"batched"* ⛔ cannot be built (per-value DEKs) and the baseline was **50, not 1-2** ⇒ **3×**, ⛔ not 50×. ⭐ **Every `file:line` re-anchored**; `public-read.ts:481` was **mis-quoted**, ⛔ not merely drifted. ⭐ Header blocker **DISCHARGED** (B and C both `done`). ⛔ Zero rows move; ⛔ no code. | BigDev + Claude |
| 2026-09-04 | 0.2 | ✅ **D1 + D2 RULED.** D1: extend the canonical producer (optional rupee denominator), re-scope the THROW, ⛔ **no target ⇒ no bar**. D2: **both surfaces**, `sahyog-drive.ts:133` **amended and NAMED**, AC5's ordering half untouched. ⇒ ⛔ zero open decisions; ⚠ still blocked on **B** and **C**. | BigDev + Claude |
| 2026-09-04 | 0.1 | Created from `-195` cl.3 (story **D**). ⚠ **D1 and D2 are OPEN.** ⭐ Findings at authoring: the shipped meter divides by **`rosterSize`, ⛔ not a target**; the index contract says **"⛔ never a sum of amounts"** and that sentence is an **author's extension** of 11b.1 AC5, ⛔ not AC5 itself; and `/sahyog` is cached **5 minutes** against FR-76's *"near-real-time"*. | BigDev + Claude |
| 2026-09-06 | 0.3 | ⚠⛔ **`D3` ROUTED IN FROM STORY C (11b.13 validation), QUESTION OPEN — ⛔ blocks Task 3's denominator wiring.** The meter recovers C's **hidden** target by division: D1 makes `confirmedPercentage`'s denominator the target, AC3 publishes `amountRaisedInr`, ⇒ `target ≈ amount ÷ pct`. ⛔⛔ **And both stories' *"the target is nowhere in any response"* tests PASS anyway** — they are TOKEN assertions and the channel is DERIVED. ⭐ A consequence of a **ratified combination** (`-189` cl.2(b)+(c) + `-190` cl.6/cl.7(b)), ⛔ not a defect in any one ruling, ⛔ not re-litigated. Three options recorded in **AC2**, ⛔ **none pre-ruled**: quantize/band · accept-and-record · escalate. ⚠ C's reveal switches are ⛔ **not** the answer — they gate the NUMBER, and this channel never carries it. ⛔ Zero rows move; ⛔ no code. | BigDev + Claude |
| 2026-09-05 | 0.2 | ⭐⭐ **SCOPE EXTENDED — AC7 + Task 8: the NOMINEE NAME goes ON THE INDEX**, Trustee-ratified 2026-09-05 (Dhiraj Rahul + Kalpana Bharti) on Story 11b.12's D2 (ruling 2). ⭐ Landed **here** rather than in B because 11b.12's own AC7 forbids touching any field tier, listing predicate or wire shape, and D already extends the index wire, read and matrix. ⭐ It renders 11b.12's dark `{nominee_name}` token — ⛔ the same pattern as `{amount}`. ⚠⛔ **THREE SUB-CLAUSES, all load-bearing:** **(a)** a decision-log entry **AND** a matrix row **BEFORE any code** — `-190` cl.2 ruled **ONE DRIVE'S PAGE** and ⛔ does NOT auto-widen to the index; **(b)** the decrypt volume is a **50× step change** (1-2 → up to 100 per request) ⇒ **batched** decrypt, a **list-shaped** failure posture, and a **measured** p95 — ⚠ edge-caching is ⛔ NOT a new posture, but the flip-latency must be stated at the decrypt; **(c)** the value stays **UNVERIFIED until Story 6.18 ships**, recorded ⛔ not re-litigated — the Panel ruled the exposure knowing it, and ⛔ NO join or match rule may be added here (`D5-subject` (i)). ⭐ `deferred-work.md` **(h) `D-nominee-name-form`** is **CLOSED BY RULING** — the Panel ruled the FORM (full name), which `-190` cl.2 had left open. | BigDev + Claude |
