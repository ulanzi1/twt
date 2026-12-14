# Trustee Panel routing note — who switches on rules for trust-paid help, and whether they may be locked out until then

> **Status: WRITTEN 2026-12-12; REFRESHED 2026-12-14; SENT 2026-12-14 — BigDev reports it sent.** ⚠ Recorded on BigDev's word: the channel, the time
> and whether the text sent is the text committed in `311e62ec` are ⛔ NOT recorded here. **RULED the same day — Q1 A, Q2 A, Decision `-591`** (see the
> block below). The lock this note asks about LANDED on `main` the same day as `1ff8d88a` (PR #395, 2026-12-14 16:54Z) — the body below is
> kept as committed at `311e62ec`, where it says the lock is "not yet landed". Written for Story 14.5 (the final check of
> the rule-type safeguard, FR-100), at BigDev's choice during the story's validation (D7: *"Panel note (Recommended)"*).
> ⭐ **Nothing is live.** The system is not in production.
> **E4 re-run 2026-12-14** on the story branch (`05a3da9d`) and on `origin/main` (`d57ef856`): every command returned what its comment
> expects (three commands are expected to differ between the two — marked in E4). Two commands were corrected at the first writing (a
> quote that added emphasis the log does not carry; a count that included comment lines) and two more at the refresh (an expectation for
> "later rulings" that was written before it was run, and a control count that was a guess — both fixed by running them). No ruling since 12 December touches this
> question (the newest entries, to `-590`, are about other stories).
> **What changed since the first writing — and why you may read the lock in two tenses:** the lock this note asks about is now **built on
> the story's branch** (reviewed twice, full local check 42 of 42) but **not yet landed**; on the version that is current today the draft
> form still offers *"Reserve (trust-paid)"*. Every "today" below says which.
> This note carries ⛔ member-facing or worker-facing words, so there is ⛔ Hindi to read before sending.

## §0 — the gate

**It is the Panel's:** on 21 June you ratified a design record (ADR-0015, `-059`) that says two things this note asks you to change: that
Story 14.5 is the story that switches on rules for trust-paid help, and that switching them on needs only that one switch. Changing a
ratified clause is yours ([[feedback_supersede_never_reinterpret]]).

**Stripped of every reference, the question reads:** *"the Trust has not planned the launch of accident assistance, so who switches on
its rules, and until then may we stop anyone from publishing one by accident?"* It is a question about what the Trust has committed to,
⛔ about code.

**What is ⛔ asked (ours, decided):** how the lock is built (a database rule plus a clear error message), and the checks on the history of
the safeguard. Both are recorded in the story.

---

> ## ✅ RULED 2026-12-14 — Q1 A, Q2 A (Decision [`2026-12-14-591`](../../.decision-log.md#decision-2026-12-14-591))
>
> **By DR and KB (Dhiraj Rahul, Kalpana Bharti), relayed by BigDev — verbatim as relayed: *"by DR and KB / Q1 A, Q2 A"*.**
> - **Q1 A** — the switch for rules for trust-paid help belongs to **the accident-assistance launch, by its own trustee-signed record; owner
>   not yet named.** Story 14.5 closes without the switch.
> - **Q2 A** — **the lock stands**; the system refuses a trust-paid rule from anyone, and the launch must lift the lock as well as flip the switch.
>
> **What the ruling does ⛔ cover** (`-591` item 5): who launches accident assistance, or when; any power for an admin to author `reserve`
> rules (none is granted); the PRD FR-100 sentence; Decision `-144` cl.1; **T1 and T2 below were *told*, ⛔ asked — they stand as told.**
> **What it supersedes:** ADR-0015 §6's assignment of the flip to Story 14.5, and — in part — its Migration-path sentence ("the flip alone admits
> `reserve`"). ADR-0015's own text is ⛔ edited. The lock was built, and landed on `main` as `1ff8d88a`, **before** this ruling.
>
> ⭐ Everything below is kept **unedited** as the question **as it was put** — including its statement that the lock is "not yet landed"
> ([[feedback_supersede_never_reinterpret]]).

---

# The question

**In one sentence:** the Niyamavali rules in the system are of two kinds — rules about the members' shared contribution pool, and rules
for help paid from the Trust's own funds (accident assistance, Durghatana Sahayata) — and you ratified that the first version carries only
the first kind; (Q1) who switches on the second kind, now that the story you named cannot, and (Q2) may we lock the second kind out
until then, which means the launch must lift the lock as well as flip the switch?

**Why it cannot be decided without you:** both answers change the words of a design record you ratified on 21 June. Q1 moves a step you
assigned to a named story. Q2 changes what that record says the launch needs.

## The one fact that decides it

**Accident assistance has no launch story.** Nothing in the plan builds it, so the story you named (14.5) has nothing to switch on, and
the story the record names for the launch's trustee sign-off (14.7) covers five other subjects and not this one. Until a launch exists,
the switch has no owner — and, on the version that is current today, a Pariwar admin with permission to amend the Niyamavali can pick
*"Reserve (trust-paid)"* in the draft form and publish such a rule; the system would then apply it to members like any pool rule. (The lock
this note asks about is built on the story's branch and not yet landed.)

---

# What you are choosing between

**Q1 — who switches on rules for trust-paid help**

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **The accident-assistance launch, by its own trustee-signed record — owner not yet named.** Story 14.5 closes without the switch. *(Our suggestion.)* | Nothing now. | The step has no named owner until someone plans the launch; it is recorded as unassigned, so it cannot be forgotten silently. |
| **B** | **Story 14.5 stays open until accident assistance launches.** | Nothing now. | The story — and the closing of Epic 14 — waits on a launch nobody has planned. |
| **C** | **Story 14.5 flips the switch now.** | A trust-paid rule could be published in the first version. | Contradicts your 21 June ruling that the first version carries only pool rules. Shown for completeness; we do ⛔ suggest it. |

**Q2 — may rules for trust-paid help be locked out until the launch**

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Lock them out.** The system refuses a trust-paid rule from anyone, with a clear message; the *"Reserve (trust-paid)"* choice leaves the draft form. The launch must lift the lock as well as flip the switch. *(Our suggestion.)* | A Pariwar admin can no longer pick *"Reserve (trust-paid)"*. Members see nothing different: every rule today is a pool rule. | The launch becomes two steps, not one, so the record's "one switch" sentence changes. |
| **B** | **No lock.** Keep today's protection — a check of the rule files when code changes. | Nothing changes. | A rule nobody ratified can be published through the screens, and the system would apply it to members. |

**Our reading: Q1 A and Q2 A** — **because** they keep exactly what you ratified in June (the first version carries only pool rules; the
second kind is switched on deliberately, with trustee sign-off) and make it true for every route, not only for the files a check reads. ⚠
If you prefer the record unchanged, Q2 B keeps it word for word, at the cost of the open route.

---

# Told — ⛔ asked

- **T1 — an existing rule's kind is frozen.** We also stop an amendment from turning an existing pool rule into a trust-paid one (or back).
  In the first version this changes nothing anyone can see — every rule is a pool rule. It is recorded as a first-version safeguard that
  the accident-assistance design may keep or lift; ⛔ a permanent rule.
- **T2 — the safeguard's history has gaps.** Since 29 July the check has run on GitHub on 569 runs and has never failed there (8 runs
  were cancelled, each replaced seconds later by one that passed). Before that, GitHub ran nothing from 11 June to 28 July; the stand-in
  record is the developer's own local-run ledger, and it says the check ran for **51 of the 105 changes merged in those weeks**, says
  nothing for 52, and 2 more are vouched for after the fact. Two shorter stretches also had no run: 29–31 July (three changes were merged
  with none) and 12–20 November (nothing was merged). These are the same kind of gaps you were told of for the sibling safeguard (Story 14.4).

---

# What is at stake right now

- **Live today:** nothing. The system is not in production. (On the current version the *"Reserve (trust-paid)"* choice is still in the
  draft form; no trust-paid rule exists — every rule is a pool rule.)
- **Blocked:** nothing. The lock is built now, on the story's branch, because it enforces what you ratified in June; if you choose Q2 B it
  is taken out before the story closes. Only the story's records of this change wait for your answer.
- **If nothing is decided:** the record keeps naming Story 14.5 for a switch it cannot flip, and the lock stands on our reading alone.

---

# How much to trust this note

- **Earlier versions of this question:** none. On 21 August (`-144`) you said a NEW kind of rule label was not authorised; that was a
  different question (a third label for publication clauses), and it is not relied on here.
- **Corrected in this note:** the story first treated both changes as the author's to record. A check against this template's gate
  (which gives a change to ratified text to the Panel) moved them here before the note was written. **Corrected again on 14 December,
  before sending:** (1) T2 first said the weeks GitHub ran nothing are covered by *"the developer's own local runs"* — a review of the
  story's evidence showed that record covers about half of those changes, and it now says so with the numbers (51 / 52 / 2); (2) the
  "today" sentences were true of the version current on 12 December and are now split between what is current and what the branch builds;
  (3) the code evidence (E3) is kept as first written and a second list (E3b) added for the branch. Two full reviews of the build found
  nothing that changes either question or either option.
- **Still uncertain:** whether you see the launch's two steps (Q2 A) as a change at all — the June record says the switch is "never a
  gate code change", and lifting the lock is a database change, not a change to the check. We have treated it as a change, to be safe.

---

# In plain English

In June you agreed that the first version of the app would only carry rules about the members' shared pool, and that rules for help paid
by the Trust itself — accident assistance — would be switched on later, deliberately, with trustee sign-off. The record named Story 14.5
to flip that switch. But accident assistance has not been planned, so 14.5 cannot flip it; we suggest the switch belongs to the future
accident-assistance launch, marked as unassigned until someone plans it. We also found that, on the version current today, an admin could publish
a trust-paid rule through the draft form by choosing it from a list. We suggest locking that out until the launch, which means the launch will have to
lift the lock as well as flip the switch. The lock is already built, waiting to land; if you would rather not have it, we take it out.

Nothing is live. If this summary and the evidence below disagree, the evidence is the record.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> **ADR-0015** (ratified by Decision `2026-06-21-059`, *"Ratified (engineering substrate)"*, light-touch), **Context:** *"**v1 ships only
> `pool`-tagged rules** (R5, R7, R8, R9, R10, …)."*
>
> **ADR-0015 §6:** *"**Story 14.5** … records the **final verification** … and confirms the gate persists post-v1 as a permanent
> governance gate — then **flips `v1_only: false`** at v2 / Durghatana Sahayata activation (new `reserve` rules are greenfield Niyamavali
> additions per Story 2.3; v1 `pool` rules stay replay-identical; the flip = a trustee-attested ADR per Story 14.7). 1.16d installs; 14.5
> closes."*  ← **Q1** supersedes the flip's assignment to 14.5 and the pointer to 14.7.
>
> **ADR-0015 Consequences, Security / governance:** *"it keeps Durghatana Sahayata's v2 `reserve` activation a deliberate,
> trustee-attested config flip rather than an accidental untagged-rule landing."*
>
> **ADR-0015 Consequences, Migration / pivot path:** *"The v2 `reserve` activation is admitted via `v1_only: false` in
> `benefit-mechanism.yaml` (trustee-attested ADR per Story 14.7), never a gate code change."*  ← **Q2 A** changes "admitted via `v1_only:
> false`" (the flip alone) to the flip plus dropping the CHECK constraints.
>
> **PRD FR-100 (§4.15):** *"All v1 death-support rules (R5, R7, R8, R9, R10, etc.) tag as `pool`. No v1 rules tag as `reserve` yet — the
> value exists in the enum so Durghatana Sahayata can be added later without re-tagging existing rules."*

## E2 — What is NOT ratified

- **Who launches accident assistance, and when.** ⛔ Story in `epics.md` or `sprint-status.yaml` builds it (rows 14-1…14-7 only).
- **Story 14.7's scope does ⛔ include the flip.** Its five capability bars are Edge/WAF, DigiLocker KYC, feature-flag vendor,
  observability, virtualisation. And `packages/domain/src/feature-flags/capability-bar.ts` `FROZEN_BEHAVIOUR_MARKERS` refuses any bar entry
  naming `benefit_mechanism` (freeze row 12) — so "a capability-bar update" cannot carry it.
- **Any power for an admin to author `reserve` rules.** No ruling grants it; the *"Reserve (trust-paid)"* option is Story 2.4's
  engineering default (its Open Question 4).
- **Decision `2026-08-21-144` cl.1** (*"⛔ **A `benefit_mechanism` widening is NOT authorised by this entry**"*) is about a NEW enum value
  for a publication clause — ⛔ this question.

## E3 — What the code actually does (at `ef148492`)

- `apps/admin/src/modules/niyamavali-admin/DraftForm.tsx` renders `<option value="reserve">Reserve (trust-paid)</option>` on the create arm;
  the route is mounted unconditionally.
- `apps/api/src/modules/rules/index.ts` stores `body.benefitMechanism` on create-draft and PUT, and publish passes
  `draft.benefitMechanism` to `createClause` / `amendClause` — ⛔ check on the value. `packages/domain/src/niyamavali/{drafts,write}.ts`
  store it as given (`amendClause`: `input.benefitMechanism ?? prior.benefitMechanism`).
- The database: `benefit_mechanism` enum `('pool','reserve')`, `NOT NULL`, ⛔ CHECK on the value (`0014`, `0015`, `0071`); the
  immutability trigger (`0015`) covers `payload` / `clause_id` / `version` only.
- Consumers (`niyamavali-engine`, `validity-service`, the public render) pass the value through — ⛔ filter by mechanism. *Inference:* a
  published `reserve` rule would be evaluated like a `pool` rule.
- `BENEFIT_MECHANISM_V1_ONLY` / `v1_only` is read only by the CI gate (`scripts/benefit-mechanism/`) — ⛔ at runtime.
- The seed: 23 rules in `packages/domain/seed/niyamavali-v1-clauses.sql`, all `'pool'`.

## E3b — What the code does on the story's branch (traced 2026-12-14 at `05a3da9d`; code `342aef09` and earlier)

- The draft form no longer offers the trust-paid choice (`git grep 'value="reserve"'` on the branch: no hit; on `origin/main`: 1 hit, line 196).
- A trust-paid value on a new rule is refused with a designed message (HTTP 422, code `niyamavali.benefit_mechanism_not_permitted`); an
  amendment that tries to change a rule's kind is refused likewise (`niyamavali.benefit_mechanism_immutable`) — both before anything is
  written, and the publish step checks **before** the audit line is written, so a refused publish leaves no audit line.
- The database refuses it too: three named CHECKs (`clause_versions`, `clause_drafts`, `pools`, migration `0238`) and the immutability
  trigger now also covers the rule's kind. Migration `0238` also refuses to apply, with a message naming the table and count, in any
  environment that already holds a non-pool row; none is known.
- The CI gate and the code share one pinned list of what v1 may write; `v1_only` stays `true`, so nothing here flips the switch.
- Full local check (`ci:local`) 42 of 42 at `265c76a8` on a fresh database; two earlier runs that day were red for a test-database name, not code.

## E4 — Commands to re-verify every claim

```
grep -n '^### Decision 2026-06-21-059' .decision-log.md
grep -n 'ADR-0015 benefit-mechanism-tag-ci-gate' .decision-log.md
grep -n 'v1 ships only\|flips `v1_only: false`\|deliberate,\|admitted via `v1_only' docs/adr/ADR-0015-benefit-mechanism-tag-ci-gate.md
grep -n 'No v1 rules tag as `reserve` yet' _bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md
grep -n 'widening is NOT authorised by this entry' .decision-log.md                  # expect 1 hit (-144 cl.1)
grep -n '^### Story.*Durghatana' _bmad-output/planning-artifacts/epics.md         # expect NO output: no launch story (the negative claim)
grep -n '^  14-' _bmad-output/implementation-artifacts/sprint-status.yaml          # expect rows 14-1 … 14-7 only
grep -n "benefit_mechanism" packages/domain/src/feature-flags/capability-bar.ts
git grep -n 'value="reserve"' origin/main -- apps/admin/src/modules/niyamavali-admin/DraftForm.tsx   # expect 1 hit (the live form)
git grep -n 'value="reserve"' HEAD -- apps/admin/src/modules/niyamavali-admin/DraftForm.tsx          # expect NO output on the branch (the lock)
git grep -n 'assertDraftBenefitMechanismPublishable' origin/main -- apps/api/src/modules/rules/index.ts  # expect NO output (no guard live)
git grep -n 'assertDraftBenefitMechanismPublishable' HEAD -- apps/api/src/modules/rules/index.ts          # expect 1 hit (the publish precondition)
git grep -n 'benefitMechanism ?? prior' origin/main -- packages/domain/src/niyamavali/write.ts   # expect 1 hit (E3: stored as given, live)
git grep -c 'benefit_mechanism_v1_ck' origin/main -- packages/domain/migrations   # expect NO output (no CHECK live)
git grep -c 'benefit_mechanism_v1_ck' HEAD -- packages/domain/migrations          # expect 1 file (0238)
# negative-claim CONTROL for the 'no launch story' line above: the same pattern must match real stories
grep -c '^### Story 14' _bmad-output/planning-artifacts/epics.md                  # expect 7 (so an empty Durghatana result is not a typo)
# later rulings (the log is newest-first; read the top of origin/main's)
git show origin/main:.decision-log.md | sed -n '1,314p' | grep -n -i 'ADR-0015\|Story 14\.5\|trust-paid'   # expect NO output (an empty result here is the claim)
git show origin/main:.decision-log.md | sed -n '1,314p' | grep -c '^### Decision 2026-12-1[2-3]'                # CONTROL: expect 9 at `d57ef856` (lines 1-314 end at the first 2026-12-11 entry; a moved log changes both numbers — re-derive, do not trust)
grep -c "'niy\." packages/domain/seed/niyamavali-v1-clauses.sql                    # expect 23 rules
grep -vE '^\s*--' packages/domain/seed/niyamavali-v1-clauses.sql | grep -c "'pool'"  # expect 23 (comment lines excluded)
grep -c "'reserve'" packages/domain/seed/niyamavali-v1-clauses.sql                  # expect 0
```
