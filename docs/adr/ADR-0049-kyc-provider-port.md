# ADR-0049: The KYC provider port — `KycProvider` as the control for frozen row 13; a second provider is an adapter + a `deps.ts` wiring change + a flag flip, ⛔ a flip alone; ⛔ second provider chosen

> **Status:** ratified
> **Date:** 2026-12-18 (date entered current status; drafted and ratified 2026-12-17 (`-604`); back under trustee review 2026-12-18 (`-606`); ratified again 2026-12-18 (`-607`) by the same two trustees named below)
> **Author:** BigDev (Solo Builder). Drafted by the session under Story 14.7, on BigDev's build decisions recorded in `.decision-log.md` Decision `2026-12-17-603` (author-commit).
> **Ratifying trustees:** Dhiraj Rahul (Trustee 1) + Kalpana Bharti (Trustee 2) — **relayed by BigDev, 2026-12-17**: *"by DR and KB"*, *"Q1 A, Q2 A"* (the Panel note `trustee-panel-routing-note-2026-12-17-14-7-capability-bar-adrs.md`, Item 1 option A, *"Sign off all four as written …"*). ⚠ The initials DR + KB are expanded by this log's convention. ⛔ No consent sheet was written; the evidence is the relay, recorded as given. Logged in `.decision-log.md` Decision `2026-12-17-604`. **Signed again 2026-12-18** (after `-606` item 1 superseded the 2026-12-17 sign-off), relayed by BigDev: *"by DR and KB"*, *"Q1 A, Q2 A, Q3 A"* (the re-send note `trustee-panel-routing-note-2026-12-18-14-7-resend-four-documents.md`, Question 2 option A) — Decision `2026-12-18-607`.
> **Supersedes:** —
> **Superseded by:** —

> ✅ **RATIFIED AGAIN 2026-12-18** (Decision `2026-12-18-607`, Trustee-ratified, DR + KB, relayed: *"Q1 A, Q2 A, Q3 A"*). Signed as it stands at `f7ea6abf` — the body as written, the banners and Changelog rows, and the `## Corrections (dated)` section at the bottom — after the re-send note `trustee-panel-routing-note-2026-12-18-14-7-resend-four-documents.md` explained it in plain words. Binding from 2026-12-18. ⛔ Vendor chosen. The ⏪ banner below is kept as the record of the review. ⚠ **2026-12-18 (code review round 2):** *"Signed as it stands at `f7ea6abf`"* is BY REFERENCE — the re-send note's Question 2 A, *"as they stand"*; whether the four files went with the note is ⛔ recorded (`-607` Status).

> ⏪ **BACK UNDER TRUSTEE REVIEW 2026-12-18** (Decision `2026-12-18-606` item 1, Trustee-ratified, relayed: *"Q1 B"*). The Panel answered that the protection sentence its 2026-12-17 sign-off rested on was not clear to them, so that sign-off (`-604` item 1) no longer stands: this ADR is `under-trustee-review` until two trustees sign it again, and it is re-sent to them in plain words. ⛔ In force meanwhile. The ✅ banner below is kept as the record of 2026-12-17. Dated corrections are at the bottom (Decision `2026-12-18-606` item 3, *"Q3 A"*).

> ✅ **RATIFIED 2026-12-17** (Decision `2026-12-17-604`, relayed). The text below is the version sent to the Panel (`b1cf758d`) and is kept as written — including its own `drafted` / ⛔-ratified wording, which described it at drafting; this banner and the header are the only changes. ⛔ Second provider chosen.

> ⚠ **`drafted`, ⛔ ratified.** This ADR records a port that is already BUILT; it changes ⛔ code. `KycProvider`,
> `provider-registry.ts` and the `kyc_provider_selection` flag are byte-identical to `819a757a`, and the flag stays
> `off`. Bar (b) of the register [ADR-0048](ADR-0048-ar-69-capability-bar-register.md).

## Context

epics.md's "Architectural Freeze Boundaries" frozen row 13: *"DigiLocker integration behind provider-interface
abstraction"* — *"Provider implementation is fluid via feature flag (FR-2 + FR-58C); abstraction itself is frozen so
a provider swap is a single-module change."* (AR-43.) ⛔ ADR has covered that abstraction until now: ADR-0026
(ratified, Decision `2026-07-08-065`) is DigiLocker's **signature policy** only, and ADR-0036 mentions the port only
as a flag revisit trigger. ⛔ adr-index slot existed for it; this ADR is a new Section A row.

### Capability bars are vendor-neutral

**Capability bars are acceptance criteria for future ADRs and are intentionally vendor-neutral.** The bar below
states outcomes; named providers appear only under **Alternatives considered**.

### Current v1 implementation status

At `819a757a` (re-grepped 2026-12-17):

- **The port is BUILT.** `export interface KycProvider` in `packages/contracts/src/kyc/provider.ts` — three methods:
  `initiate(memberId, intent)`, `verifyAndPullProfile(callback)`, `getStatus(…)`. ⚠ `packages/digilocker` does ⛔
  exist (Story 3.3a recorded the relocation); architecture §3.8 names yet another location
  (`apps/api/modules/digilocker/`). The tree is the authority.
- **One real provider.** DigiLocker's adapter: `apps/api/src/modules/kyc/providers/digilocker/` (client, mapper,
  signature, staleness policy). Its signature checks are ADR-0026's.
- **The registry and the flag seam.** `apps/api/src/modules/kyc/provider-registry.ts` reads
  `KYC_PROVIDER_SELECTION_FLAG` (`kyc_provider_selection`, `packages/domain/src/feature-flags/registry.ts`: state
  `off`, `deadBy: '2027-06-30'`, its comment *"No forcing deadline (this is standing infrastructure, not a one-shot
  cutover) — a six-month standing-review horizon"*). The flag is admitted in `governance_boundary.yaml` as
  `provider_selection` and kept *"declared, not production-active"* (the trustee condition on Decisions
  `2026-08-01-069` / `-070`).
- **The swap is ⛔ live, and a flag flip alone swaps nothing.** `alternateProviderKey` is set nowhere in
  `apps/api/src/deps.ts` (only in `apps/api/tests/unit/kyc-provider.test.ts`). The only other registered builder is
  the dev/CI `fixtureKycProvider` (`apps/api/src/modules/kyc/providers/fixture.ts` — the sole provider when DigiLocker
  is not configured), deliberately ⛔ flag-selectable. The registry's own header records two limits: a flip selects
  nothing until `deps.ts` wires a second provider; and a BOOLEAN flag chooses between TWO providers only.
- **The epic's swap sentence is false as stated.** Story 3.3a's AC — *"When a new provider implementation lands in
  `packages/digilocker/providers/` Then the feature flag (FR-58C) flips the active provider; no consumer code
  changes"* — names a path that does not exist and omits the `deps.ts` change (annotated in epics.md under Decision
  `-603`, ⛔ rewritten).
- **Manual fallback.** A manual-KYC path exists behind `config.digilocker.manualFallbackEnabled` (env
  `KYC_MANUAL_FALLBACK_ENABLED`, default `true`). ⚠ The flag `kyc_manual_fallback` is ⛔ that fallback — it is the
  FR-2 CUTOVER flag: ENABLED for a cohort it HIDES the manual-fallback CTA, i.e. DigiLocker becomes hard-mandatory.
  At `819a757a` it is `off`, `deadBy: '2026-12-31'`.

### Decision deadline

The first real need for a second provider (AR-43). Plus a REVIEW — ⛔ a forcing deadline — at the flag's `deadBy`
**2027-06-30**, at which the author may re-date it. ⚠ Retiring `kyc_provider_selection` from the feature-flag
capability bar would NARROW the ratified `-069` / `-070` admission — that is the Panel's, ⛔ an author's review outcome.

## Decision

**`KycProvider` (`packages/contracts/src/kyc/provider.ts`) is the control for frozen row 13. A provider is
swappable by adding an adapter, wiring it in `deps.ts` and flipping a flag — ⛔ by a change to any KYC handler or
contract — and ⛔ by a flag flip alone. ⛔ Second provider is chosen by this ADR.**

### Capability bar

Any KYC provider, and any change to the port, must demonstrate against shipped code:

1. **Swappable without touching consumers.** Adding a provider is a new adapter behind `KycProvider` + a `deps.ts`
   wiring change + a flag flip; ⛔ KYC handler, route or `@twt/contracts` KYC type changes.
2. **Signature integrity.** Every provider's result passes ADR-0026's signature policy, or a ratified equivalent of
   its own, before any profile field is trusted.
3. **DPDPA posture unchanged.** The pulled profile keeps its Tier classification and residency; a provider adds ⛔ new
   personal-data class to what TWT stores.
4. **Degrades to manual.** A provider failure leaves the member a path to complete KYC manually while the manual
   fallback is enabled; ⛔ provider outage locks a member out of joining. (Demonstrated by the selection ADR — ⛔
   asserted here for every failure path.)
5. **Auditable selection.** Which provider served a member's KYC is determinable after the fact; a provider switch is a
   reviewed, audited change (a flag-state change emits its audit line, ADR-0036 property 4).
6. **Bounded selection.** Selecting among MORE than two providers needs a value-carrying selection (the boolean flag
   cannot name one of three) — a reviewed extension of the flag predicate, ⛔ a provider name encoded in a cohort
   `values` array.

**Selected:** ⛔ chosen. DigiLocker is the one real provider in use; a second provider is open.

## Alternatives considered

- **Setu / Surepass-style KYC aggregators** (architecture §3.8 names them) — **Deferred**, ⛔ rejected: no second-provider
  need exists today. Re-considered at the deadline above.
- **No port — call DigiLocker directly** — Rejected: frozen row 13 and AR-43 commit the abstraction; it is already
  built.
- **Registering the fixture provider as the flag-selectable alternate** — Rejected (as the code records): pointing a
  production provider flip at a test double is worse than an honestly inert seam.

## Consequences

- **Operational** — None until a second provider is wired. The `deadBy` review (2027-06-30) is on the flag registry's
  own horizon.
- **Security** — A second provider RECEIVES members' identity data: counsel and a Panel ruling are required before it
  is chosen (ADR-0048 shared rule (iii)).
- **Performance / Cost** — None from this ADR.
- **Failure modes accepted** — Until a second provider is wired, a DigiLocker outage is met only by the manual fallback.

### Pivot / migration path

To add a provider: (1) write its adapter behind `KycProvider`; (2) register its builder and set
`alternateProviderKey` in `deps.ts`; (3) add the enabled-path test; (4) flip `kyc_provider_selection` for a cohort
(an audited flag change). A THIRD provider first needs the flag to stop being boolean (named here, ⛔ built). A
selection ADR amends this one by its own text.

### Trustee attestation for the eventual selection

ADR-0048's shared rule, clauses (i)–(iv). A KYC provider RECEIVES personal data, so clause (iii) — counsel's review of
the data flow and a Panel ruling on the disclosure — always applies.

## References

- [Source: epics.md, "Architectural Freeze Boundaries" frozen row 13; Story 3.3a; Story 14.7]
- [Source: architecture.md §3.8 (KYC provider location, superseded in practice by the tree); §2.8]
- [Source: `.decision-log.md`, Decisions `2026-12-17-603`, `2026-07-08-065`, `2026-08-01-069`, `2026-08-01-070`]
- [ADR-0026](ADR-0026-digilocker-signature-policy.md) — signature policy · [ADR-0036](ADR-0036-feature-flag-tool-selection.md) — the flag subsystem · [ADR-0048](ADR-0048-ar-69-capability-bar-register.md) — the register
- Code: `packages/contracts/src/kyc/provider.ts`; `apps/api/src/modules/kyc/provider-registry.ts`; `apps/api/src/deps.ts`; `apps/api/src/modules/kyc/providers/`; `packages/domain/src/feature-flags/registry.ts`; `governance_boundary.yaml`
- [Source: `_bmad-output/implementation-artifacts/deferred-work.md` — *"Provider SELECTION among 3+ KYC providers needs a value-carrying flag predicate"*]
- [Source: `docs/knowledge-transfer/adr-index.md`] — the live index row for this ADR
- Memory: [[feedback_architecture_vs_adr_boundary]] — discipline anchor

---

## Changelog

| Date | Status flip | Author | Notes |
|---|---|---|---|
| 2026-12-17 | (initial draft) | BigDev (Solo Builder) | Authored under Story 14.7, Decision `2026-12-17-603` (author-commit). ⛔ Ratified. |
| 2026-12-17 | drafted → ratified | DR + KB (Dhiraj Rahul + Kalpana Bharti), relayed by BigDev | **Ratified.** The Panel note `trustee-panel-routing-note-2026-12-17-14-7-capability-bar-adrs.md` (sent 2026-12-17) answered Item 1 **A** — *"Sign off all four as written, and accept that the app may go live with the open choices still open, each tracked to its deadline on the launch checklist"*. `.decision-log.md` Decision `2026-12-17-604`. Body kept as written; ⛔ vendor chosen. |
| 2026-12-18 | ratified → under-trustee-review | DR + KB (Dhiraj Rahul + Kalpana Bharti), relayed by BigDev | **Back under trustee review.** The corrections note `trustee-panel-routing-note-2026-12-17-14-7-review-corrections.md` (and its plain-language version) answered *"Q1 B,  Q2 B , keep 1,3,4 , we don't need lawyer for engineering work. Q3 A"*. `.decision-log.md` Decision `2026-12-18-606`. Body kept as written; dated corrections added at the bottom (item 3). ⛔ vendor chosen. |
| 2026-12-18 | under-trustee-review → ratified | DR + KB (Dhiraj Rahul + Kalpana Bharti), relayed by BigDev | **Ratified again.** The re-send note `trustee-panel-routing-note-2026-12-18-14-7-resend-four-documents.md` (sent 2026-12-18) answered *"Q1 A, Q2 A, Q3 A"*. `.decision-log.md` Decision `2026-12-18-607`. Body kept as written; ⛔ vendor chosen. |

---

## Corrections (dated)

Added under Decision `2026-12-18-606` item 3 (Trustee-ratified, *"Q3 A"*: *"Allow dated correction lines at the bottom of each of the four documents; every word you signed stays"*). Every earlier word of this file is kept; where a line above and a line here disagree, the line here says what is true on its date.

- **2026-12-18 — status.** Ratified 2026-12-17 (`-604`); on 2026-12-18 the Panel answered that the sentence its sign-off rested on was not clear to them (`-606` item 1), so that sign-off no longer stands. This file is `under-trustee-review` — ⛔ in force — until two trustees sign it again. Read every `drafted` / *"⛔ ratified"* / *"Nothing in this file is trustee-ratified"* wording above as **under trustee review, not in force** (⛔ as "ratified").
- **2026-12-18 — "the version sent".** The ✅ banner says the text is *"the version sent to the Panel (`b1cf758d`)"*. `b1cf758d` is the version COMMITTED before the note was sent; whether the text that reached the trustees equals it is ⛔ recorded (`-604` Status; `-606` Status).
- **2026-12-18 — ratified again.** Decision `2026-12-18-607` (Q2 A): signed again by DR + KB, relayed, as this file stood at `f7ea6abf`. The status line above (*"under-trustee-review — not in force"*) was true from `-606` until `-607`; from `-607` this file is `ratified` and binding.
