> **⚠ PENDING LEGAL REVIEW PER STORY 0.13 ⚠**
>
> **This appeal procedural-fairness specification is authored but NOT yet cleared for go-live. The
> internal 3-stage appeal flow is GATED OFF per Pariwar by the `pariwar_appeal_config.legal_review_status`
> config (fail-closed default `pending_legal_review`) until legal counsel returns and the items in §4 are
> resolved. Flipping the config to `cleared` is the go-live action — tracked SEPARATELY from implementation
> completion ([[feedback_closure_language_precision]]: "resolved via deferral" ≠ "closed by edit" ≠ "not
> addressed").**

# Appeal Procedural-Fairness Specification (FR-43A / Story 6.16)

The internal 3-stage claim-denial appeal flow — **Stage 1** (a District Admin reviewer who is **not** the
original verifier/decider) → **Stage 2** (a State Trustee panel vote) → **Stage 3** (Trustee discretion,
final) — with a reversed denial emitting the `claim.reversed` publish hook for Sahyog Vivran (Epic 11b). ⚠ 2026-12-26 (`2026-12-26-656` item 11): no public page reads it; an appeal is not published.

This document is the procedural-fairness spec section the Story 0.13 legal-counsel engagement reviews before
the flow may go LIVE. It carries the structurally-visible PENDING-LEGAL-REVIEW marker above (the Story 0.4
comms-template marker discipline). The substantive machine contract lives in code; this doc is the
counsel-facing narrative + the go-live gate.

## 1. The ladder (ratified design, D-A–D-H)

| Stage | Actor | Outcomes (v1) | On reverse | On non-reverse |
| --- | --- | --- | --- | --- |
| **1** | District Admin reviewer (≠ original verifier / state-trustee decider / R9 voter — D-D) | `reversed` \| `advance` | → `reversed` + `claim.reversed` hook | → `appeal_stage_2` (auto-advance, D-C) |
| **2** | State Trustee **panel** (≥2 members, D-B) | `reversed` \| `advance` | strict reverse-majority → `reversed` + hook | tie / sub-majority → `appeal_stage_3` (D-C) |
| **3** | Trustee discretion (**final**) | `reversed` \| `upheld` | → `reversed` + hook | `upheld` → `denied` + `claim.denied_no_appeal` (freeze cleared) |

- **No claimant-facing deadline (D-E).** The claimant may initiate an appeal on a `denied` claim **at any
  time** — the PRD's "no formal time limit … grief-aware" rule. There is NO `AppealWindowExpiredError` and NO
  elapsed-time gate on the right to initiate or continue.
  ⚠ **Narrowed 2026-10-07 (`2026-10-07-291` Q1 A, Trustee-ratified) for ONE reason:** a refusal on suspicion of a
  post-death nominee change (`post_death_nominee_change`) can be appealed within **90 days** of the refusal only —
  then 409 `appeal.suspicion_refusal_time_limit_passed`. Every other refusal: unchanged. (Story 6.24, RF14.)
- **⚠ One refusal does not use the ladder (2026-12-26, `2026-12-25-644` F3 A and `2026-12-26-656` Q2 A, Trustee-ratified; Story 6.39c).** Where the membership had LAPSED before the death, the family's one appeal goes to ONE trustee of the Pariwar, never to stages 1–3 (409 `appeal.trustee_decides`). The
  trustee must hold their own Trustee Panel account, must not have refused the claim, recorded its membership check or filed the appeal, and confirms they are not related to the family. They ask the family before a final answer, write their reasons, and choose: allow an exception (only for a death
  within 90 days of the lapse, for a reason the member could not control, with the proof described), refuse for good (`upheld_final`), or send the membership check back. Every trustee can see every decision. A family whose appeal was already spent on another refusal is still looked at once by a trustee
  (Q3 (a)). It waits for the same go-live gate (§3). For counsel: one person, not a panel, gives the final internal answer here.
- **⭐ What a family may say and send, and who may read it (Story 6.43; [`-699`](../../.decision-log.md#decision-2026-12-28-699) Q3 to Q5 and [`-737`](../../.decision-log.md#decision-2026-12-30-737), Trustee-ratified; [`-734`](../../.decision-log.md#decision-2026-12-30-734), [`-735`](../../.decision-log.md#decision-2026-12-30-735), [`-738`](../../.decision-log.md#decision-2026-12-30-738), author-commit).** Asking for a review stays one press. While
  the review is open the family may write why, and send a paper, in the app; both are optional, and nothing sent decides anything by itself. By phone, only the person who made the request can be written down, after a code to their phone. A paper can be handed to any District Admin of the member's district
  who did not refuse the claim; where every one of them refused, to a Super Admin who took no part (not on an appeal about a lapse).
  - **Who opens it:** the person or panel deciding the step now, the trustee who decides about a lapse, and, after a won review, whoever votes on the claim again. Nobody after the last answer. Each opening is recorded.
  - **⛔ Whoever refused the claim** never opens it, at any step, and is ⛔ told whether anything was sent. They are ⛔ barred from deciding steps 2 or 3 by this: that is §4 item 1.
  - **A final no waits** until every text and paper the family sent has been opened. The final vote after a won review has ⛔ such a wait.
  - **A full Aadhaar number on a paper** is darkened by the first reader who sees it: the last 4 digits stay, the first copy is deleted.
  - **Both sides:** whoever decides anew also sees the earlier refusal and each step of the review, and whether an inspector visited.
- **Exactly one appeal journey per claim, ever (D-F).** Enforced by an unconditional `UNIQUE (claim_case_id)`
  on `claim_appeals`. After a Stage-3 uphold the claim is NOT re-appealable.
- **Trust-side per-stage SLA (D-H).** Each stage carries a configurable, Pariwar-scoped SLA duration,
  computed AT READ TIME (never a cron/new event; never a gate). A breach surfaces as a flag on the audit
  query + an "overdue appeals" admin indicator + context for Story 0.7's response-time SLA framework. It is
  internal/trust-side ONLY and NEVER blocks the claimant.

## 2. Public accountability without PII (D-A reconciliation)

> ⚠ **WITHDRAWN 2026-12-26 (`2026-12-26-656` item 11, Trustee-ratified; `-655`; Story 6.39c AC13), for every claim.** The public page of a drive says nothing about a refusal, an appeal, its stage, date or reason, a panel or an exception: an approved claim looks the same whatever way it was
> approved. The stage, the disposition tag and the `claim.reversed` event stay as internal records. The text below is kept as the record of what was built until then.

PRD §4.6 asks for the reversal's decision + rationale + reviewer identity to be public on Sahyog Vivran. This
is **reconciled, not implemented verbatim** — publishing the Tier-1 rationale ciphertext or an individually
identifying reviewer name would leak PII / encrypted content and expose reviewers to targeting. Instead:

- the reviewer selects a bounded, **NON-PII `disposition_category`** enum tag at decision time
  (`new_evidence_presented` | `procedural_correction` | `reconsideration_on_merits` — v1 taxonomy);
- the `claim.reversed` publish-hook event carries `reversed_at_stage` (1|2|3) + `disposition_category` ONLY —
  never rationale text, never a reviewer identity;
- accountability is conveyed via **stage + body**, never a named individual:
  *"Reversed at Stage {N} ({District Admin reviewer | State Trustee panel | Trustee}) — {disposition_category}"*.

## 3. The go-live gate mechanism (D-G)

- **Config:** `pariwar_appeal_config.legal_review_status` — an enum `pending_legal_review` (fail-closed
  default) | `cleared`. Absent config row ⇒ treated as `pending_legal_review` (fail-closed).
- **Enforcement:** every ADMIN stage-adjudication write (`stage1`, `stage2/{open,vote,finalize,cancel}`,
  `stage3`) checks the config INSIDE its scope-tx (`assertAppealFlowLive`) and fails closed with a
  `503 appeal.pending_legal_review` until the flag is `cleared`. **Initiate is deliberately NOT gated** — a
  claimant's right to FILE an appeal must not be blocked by a trust-side config; the gate protects the
  ADJUDICATION, not the filing.
- **Flip procedure:** counsel returns → any counsel-flagged issue is addressed under the supersession
  schema (a `legal-counsel-revision-YYYY-MM-DD.md` patch file in this directory + the prior body preserved in
  a `superseded-YYYY-MM-DD.md` snapshot, the Story 0.4 discipline) → THEN, per Pariwar, an authorized operator
  sets `legal_review_status = 'cleared'`. The flip is the go-live action, tracked separately from
  implementation completion.
- **⚠ Our own conditions, besides counsel's (author-commit [`-680`](../../.decision-log.md#decision-2026-12-27-680) item 3, 2026-12-27). ALL are true before a Pariwar is set to `cleared`:**
  1. Row `6-16a` (the staff screen) is `done`: the next bullet.
     (2026-12-27: **MET** — reviewed and landed on `main`, PR #430; the row is `done`. Conditions 2 to 5 are still open. Before the switch also settle `6.16a-CR-W4`: a panel vote, close or cancel names no panel.)
  2. Admin step-up codes are really delivered (deferral R4). Today they are only logged, so in production nobody could close a panel vote or make a final decision.
  3. At least two people can sit on an appeal panel in that Pariwar.
  4. Each district has a second person who can review Stage 1: another District Admin there, or a Super Admin with a grant in that Pariwar. The first District Admin has normally decided the claim already, for or against, and is barred.
  5. Row `6-42` (the family is told the outcome of its appeal) is `done`.
     (2026-12-29: **MET in code** — Story 6.42 sends one fixed text when a review is answered. ⛔ No text goes out until both its DLT templates are approved and their ids set; roster Row 82 carries that and its other conditions.)
  6. Row `6-48` (those who decide a claim can open its papers) is `done`. (Added 2026-12-30, author-commit [`-736`](../../.decision-log.md#decision-2026-12-30-736).)
  7. Row `6-49` (the reviewers can send an inspector before a final no) is `done`: the Panel ruled it (`2026-12-30-737` Q6). (Added 2026-12-30, author-commit [`-738`](../../.decision-log.md#decision-2026-12-30-738) item 4.)
- **⚠ The first of them (2026-12-26, author-commit [`-662`](../../.decision-log.md#decision-2026-12-26-662)):** the staff screen must work first. Story 6.16's screen has no address in the admin app and cannot ask for the step-up code
  that closing the Stage 2 vote and deciding Stage 3 need. Row `6-16a-claim-appeal-screen-staff-can-use` is `done` before any Pariwar is set to `cleared`. (An appeal about a lapse has its own page, Story 6.39c.)

## 4. Counsel-review items (MUST be resolved before go-live)

1. **The Stage-2/3 conflict-exclusion open question (D-D scope note).** v1 enforces the reviewer-conflict
   exclusion (reviewer ∉ original verifier ∪ original state-trustee decider ∪ R9 panel voters) at **Stage 1
   only**. Whether Stages 2 and 3 also require conflict-exclusion is a documented open procedural-fairness
   question for counsel — NOT enforced in v1.
2. **The CPA-2019 no-judicial-challenge-mitigation disclosure (AC7/AC4, D-G).** The member surface and the
   Stage-3-uphold outcome copy MUST state that exhausting the internal appeal does NOT waive the claimant's
   right to external legal/consumer-forum recourse (district/state consumer commission, civil court —
   architecture's regulatory cross-reference table names this against FR-43A specifically). Counsel confirms
   the exact disclosure wording.
3. **The D-A `disposition_category` taxonomy + its public wording template.** Counsel confirms that no
   category/stage/timing combination could re-identify a reviewer or leak rationale, and ratifies the public
   wording template Epic 11b renders.
   ⚠ **2026-12-26 (`2026-12-26-656` item 11, Trustee-ratified):** there is no public wording any more — the public page says nothing about an appeal. Counsel is
   not asked to ratify a template. The category taxonomy stays, as an internal record; the question about re-identifying a reviewer stands for that record.
4. **What a family writes and sends with its review (Story 6.43; added 2026-12-30).** How long the texts and papers are kept and who deletes them, whether the family must be given a notice, and what the Trust does about a paper that shows a full Aadhaar number until somebody opens it:
   `_bmad-output/planning-artifacts/counsel-question-2026-12-30-6-43-what-a-family-sends.md` (SENT 2026-12-30, ⛔ answered). Roster Row 80 (d) holds the retention half.

## 5. Closure status (per [[feedback_closure_language_precision]])

- **Closed by edit:** the appeal state machine (Story 6.1), the write-paths + routes + surfaces (Story 6.16),
  the `claim.reversed` publish hook, the reviewer-conflict enforcement, the SLA read model, and this spec doc
  — all authored.
- **Resolved via explicit deferral:** the §4 counsel-review items — tracked here, gating go-live via the
  `legal_review_status` config; NOT built into a code workflow (a tracked doc + go-live gate, the Story 0.13
  pattern).
- **Not addressed:** none (this state must not occur; it triggers an open question).
