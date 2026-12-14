# Trustee Panel routing note — who switches on rules for trust-paid help, and whether they may be locked out until then

> **Status: WRITTEN 2026-12-12, ⛔ SENT.** Written for Story 14.5 (the final check of the rule-type safeguard, FR-100), at BigDev's choice
> during the story's validation (D7: *"Panel note (Recommended)"*).
> ⭐ **Nothing is live.** The system is not in production.
> **Before it is sent, one thing is owed:** the commands in E4 are run on the tip the note is sent from; an empty result is a finding.
> E4 was run at writing (2026-12-12, on `ef148492` + this file): every command returned what its comment expects; two commands were
> corrected after a first run (a quote that added emphasis the log does not carry; a count that included comment lines).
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

> ## ⏳ AWAITING PANEL RULING
>
> ⛔ **Nothing is recorded here yet.** When the Panel rules, transcribe it into this block **and** into `.decision-log.md` as a new
> decision id. ⭐ Everything below is then kept **unedited** as the question **as it was put** ([[feedback_supersede_never_reinterpret]]).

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
the switch has no owner — and, today, a Pariwar admin with permission to amend the Niyamavali can pick *"Reserve (trust-paid)"* in the
draft form and publish such a rule; the system would then apply it to members like any pool rule.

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
- **T2 — the safeguard's history has gaps.** The check has run on GitHub since 29 July with no failure ever recorded; for the weeks
  GitHub ran nothing (11 June – 28 July, the 30 July day), the record is the developer's own local runs — the same gaps you were told of for
  the sibling safeguard (Story 14.4).

---

# What is at stake right now

- **Live today:** nothing. The system is not in production.
- **Blocked:** nothing. The lock is built now, because it enforces what you ratified in June; if you choose Q2 B it is taken out before
  the story closes. Only the story's records of this change wait for your answer.
- **If nothing is decided:** the record keeps naming Story 14.5 for a switch it cannot flip, and the lock stands on our reading alone.

---

# How much to trust this note

- **Earlier versions of this question:** none. On 21 August (`-144`) you said a NEW kind of rule label was not authorised; that was a
  different question (a third label for publication clauses), and it is not relied on here.
- **Corrected in this note:** the story first treated both changes as the author's to record. A check against this template's gate
  (which gives a change to ratified text to the Panel) moved them here before the note was written.
- **Still uncertain:** whether you see the launch's two steps (Q2 A) as a change at all — the June record says the switch is "never a
  gate code change", and lifting the lock is a database change, not a change to the check. We have treated it as a change, to be safe.

---

# In plain English

In June you agreed that the first version of the app would only carry rules about the members' shared pool, and that rules for help paid
by the Trust itself — accident assistance — would be switched on later, deliberately, with trustee sign-off. The record named Story 14.5
to flip that switch. But accident assistance has not been planned, so 14.5 cannot flip it; we suggest the switch belongs to the future
accident-assistance launch, marked as unassigned until someone plans it. We also found that, today, an admin could publish a trust-paid
rule through the draft form by choosing it from a list. We suggest locking that out until the launch, which means the launch will have to
lift the lock as well as flip the switch.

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
grep -n 'value="reserve"' apps/admin/src/modules/niyamavali-admin/DraftForm.tsx
grep -n 'benefitMechanism' apps/api/src/modules/rules/index.ts
grep -n 'benefitMechanism ?? prior' packages/domain/src/niyamavali/write.ts
grep -c "'niy\." packages/domain/seed/niyamavali-v1-clauses.sql                    # expect 23 rules
grep -vE '^\s*--' packages/domain/seed/niyamavali-v1-clauses.sql | grep -c "'pool'"  # expect 23 (comment lines excluded)
grep -c "'reserve'" packages/domain/seed/niyamavali-v1-clauses.sql                  # expect 0
```
