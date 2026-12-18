# ADR-0048: The AR-69 capability-bar register — five substrate choices, each with its v1 status, pivot path, decision deadline and what the trustees must see before a vendor is chosen; ADR-0010 and ADR-0036 amended by reference

> **Status:** ratified
> **Date:** 2026-12-18 (date entered current status; drafted and ratified 2026-12-17 (`-604`); back under trustee review 2026-12-18 (`-606`); ratified again 2026-12-18 (`-607`) by the same two trustees named below)
> **Author:** BigDev (Solo Builder). Drafted by the session under Story 14.7, on BigDev's build decisions recorded in `.decision-log.md` Decision `2026-12-17-603` (author-commit).
> **Ratifying trustees:** Dhiraj Rahul (Trustee 1) + Kalpana Bharti (Trustee 2) — **relayed by BigDev, 2026-12-17**: *"by DR and KB"*, *"Q1 A, Q2 A"* (the Panel note `trustee-panel-routing-note-2026-12-17-14-7-capability-bar-adrs.md`, Item 1 option A, *"Sign off all four as written …"*). ⚠ The initials DR + KB are expanded by this log's convention. ⛔ No consent sheet was written; the evidence is the relay, recorded as given. Logged in `.decision-log.md` Decision `2026-12-17-604`. **Signed again 2026-12-18** (after `-606` item 1 superseded the 2026-12-17 sign-off), relayed by BigDev: *"by DR and KB"*, *"Q1 A, Q2 A, Q3 A"* (the re-send note `trustee-panel-routing-note-2026-12-18-14-7-resend-four-documents.md`, Question 2 option A) — Decision `2026-12-18-607`.
> **Supersedes:** —
> **Superseded by:** —

> ✅ **RATIFIED AGAIN 2026-12-18** (Decision `2026-12-18-607`, Trustee-ratified, DR + KB, relayed: *"Q1 A, Q2 A, Q3 A"*). Signed as it stands at `f7ea6abf` — the body as written, the banners and Changelog rows, and the `## Corrections (dated)` section at the bottom — after the re-send note `trustee-panel-routing-note-2026-12-18-14-7-resend-four-documents.md` explained it in plain words. Binding from 2026-12-18. ⛔ Vendor chosen. The ⏪ banner below is kept as the record of the review. ⚠ **2026-12-18 (code review round 2):** *"Signed as it stands at `f7ea6abf`"* is BY REFERENCE — the re-send note's Question 2 A, *"as they stand"*; whether the four files went with the note is ⛔ recorded (`-607` Status).

> ⏪ **BACK UNDER TRUSTEE REVIEW 2026-12-18** (Decision `2026-12-18-606` item 1, Trustee-ratified, relayed: *"Q1 B"*). The Panel answered that the protection sentence its 2026-12-17 sign-off rested on was not clear to them, so that sign-off (`-604` item 1) no longer stands: this ADR is `under-trustee-review` until two trustees sign it again, and it is re-sent to them in plain words. ⛔ In force meanwhile. The ✅ banner below is kept as the record of 2026-12-17. Dated corrections are at the bottom (Decision `2026-12-18-606` item 3, *"Q3 A"*).

> ✅ **RATIFIED 2026-12-17** (Decision `2026-12-17-604`, relayed). The text below is the version sent to the Panel (`b1cf758d`) and is kept as written — including its own `drafted` / ⛔-ratified wording, which described it at drafting; this banner and the header are the only changes. The by-reference amendments of ADR-0010 and ADR-0036 (the (a) and (c) subsections) and the shared rules are now in force; this entry is also the ≥2-trustee acknowledgement Row 72's `deferred-per-named-criteria` disposition needs.

> ⚠ **`drafted`, ⛔ ratified.** Nothing in this file is trustee-ratified. The capability bars it points to are
> "frozen" only when this ADR AND the bar's own ADR are `ratified` (see **"Frozen" means ratified** below).
> ⛔ **No vendor is chosen by this ADR.** It amends two RATIFIED ADRs — ADR-0010 and ADR-0036 — **by
> reference only**: ⛔ a word of either is edited.

## Context

Epics.md Story 14.7 asks that five substrate choices be *"explicitly ADR-tracked with acceptance-criteria-frozen
specifications"*, and that each ADR carry four fields: *"current v1 implementation status, pivot-readiness
pathway, decision deadline (when does the deferral close?), trustee-attestation requirements for the eventual
selection"*. The five are (a) edge / WAF, (b) the KYC provider abstraction, (c) the feature-flag tool,
(d) observability, (e) the list-virtualization library.

### Capability bars are vendor-neutral

**Capability bars are acceptance criteria for future ADRs and are intentionally vendor-neutral.** (architecture.md
§5.8a and §Deferred Decisions, feature-flag block — quoted verbatim.) A bar states OUTCOMES; a named vendor appears
only among candidates, never in a bar property.

### Where the five come from — and what the epic got wrong

- **Only two of the five are in AR-69.** AR-69's eleven-item backlog names Edge/WAF and the feature-flag tool. The
  KYC port, observability and virtualization come from epics.md's "Architectural Freeze Boundaries": frozen row 13
  (*"DigiLocker integration behind provider-interface abstraction"*) and "A. ADR-deferred substrate choices"
  (feature-flag vendor *"Capability bar frozen per Sprint Change Proposal Item 9; vendor open"*; observability
  *"AR-31 surface frozen; vendor open"*; virtualization *"UX-DR80 platform requirement frozen; library open"*). The
  Sprint Change Proposal 2026-05-27's own "Five capability bars" are a DIFFERENT five (IAM isolation, Edge/WAF,
  feature-flag tool, pool-spawn capacity, public-page composition); its other three keep their own AR-69 slots and
  are ⛔ this register's.
- **Two of the five are SELECTED, ⛔ deferred.** ADR-0010 (Cloudflare) was ratified 2026-06-21 (Decision
  `2026-06-21-057`); ADR-0036 (in-house flags) was ratified 2026-08-01 (Decision `2026-08-01-070`) and says of itself
  *"This is a **selection**, not a deferral"*. The epic's *"vendor selection deferred"* for (c) is false.
- **Edge/WAF is Sprint Change Proposal Item 10, ⛔ Item 6.** Item 10 is *"Cloudflare ↔ DPDPA Edge/WAF"*; Item 6 is the
  FR-100 back-prove. The same mis-citation sits in the epic's Story 14.7, its Story 1.13 AC, and the RATIFIED
  ADR-0010 (its Context and References cite *"Sprint Change Proposal Item 6"*). ADR-0010 is ⛔ edited; this ADR
  records the correction for it **by reference** (Decision below, item (a)).
- **ADR-0010 and ADR-0036 lack some of the epic's four fields.** ADR-0010 has a pivot path (its Consequences →
  *"Migration / pivot path"*) but no decision-deadline field, no trustee-attestation requirement for a SUCCESSOR
  vendor, and no statement that `infra/cloudflare/` is authored but ⛔ applied. ADR-0036 has a v1 status, a pivot path
  and revisit triggers, but no ⛔-deadline statement and an attestation rule only for properties 2, 4 and 7.
  Ratified text is never edited ([[feedback_supersede_never_reinterpret]]); the missing fields are supplied here and
  the ratified ADRs amended by reference — the ADR-0039 → ADR-0008 precedent (an ADR amending a ratified ADR by
  reference, *"⛔ **Not edited.**"*, itself ratified, Decision `2026-08-19-138`).

### Current v1 implementation status

Per bar, in the Decision table below — what is BUILT and RUNNING at `819a757a` (`origin/main`, 2026-12-17), ⛔ what
the architecture intends. Every claim was re-grepped when this file was written (Story 14.7 Task 2).

### Decision deadline

Per bar, in the Decision table. The register as a whole is watched to go-live by launch-gate roster Row 72
`ar-69-capability-bar-adrs` (see **How a row closes**).

## Decision

**One register, five rows. Each row carries the epic's four fields for one bar, points to the ADR(s) that hold the
bar itself, and names its Row 72 leg. Three bars — (b), (d), (e) — get new capability-bar ADRs (ADR-0049, ADR-0050,
ADR-0051); the other two — (a), (c) — are already ratified selections, and this register supplies only the fields
their ADRs lack.**

### Capability bar

This register states ⛔ capability-bar property of its own. The bars are: (a) architecture §5.8a's six properties,
demonstrated by ADR-0010; (b) ADR-0049's; (c) architecture §Deferred Decisions' seven feature-flag properties,
demonstrated by ADR-0036; (d) ADR-0050's; (e) ADR-0051's.

**Selected:** ⛔ chosen by this ADR. Rows (a) and (c) record selections ratified elsewhere (Cloudflare, ADR-0010;
in-house flags, ADR-0036); rows (b), (d), (e) are ⛔ chosen.

### The register

| Bar | Source | ADR(s) — status | Current v1 implementation status (at `819a757a`) | Pivot-readiness pathway | Decision deadline | Trustee attestation for a selection | Vendor | Row 72 leg |
|---|---|---|---|---|---|---|---|---|
| **(a) Edge / WAF** | architecture §5.8a; AR-33, AR-52; Sprint Change Proposal **Item 10** | ADR-0010 `ratified` (`-057`); ADR-0048 `drafted` | `@twt/edge` BUILT: `createCloudflareTurnstileVerifier` is built in `apps/api/src/deps.ts`; `EdgeProvider` is a documentation-only aggregate, used nowhere outside the package. `infra/cloudflare/` Terraform AUTHORED, ⛔ APPLIED (⛔ state file, ⛔ backend block, ⛔ apply in any workflow; README *"authored-but-not-applied"*; deferred-work D1-1.13 *"STAYS GATED on provisioning"*); `enable_bot_management` and `enable_logpush` default `false` | ADR-0010 Consequences → *"Migration / pivot path"* (cited, ⛔ restated); successor slot `ADR-NNNN-cloudflare-pivot` stays reserved (its trigger has ⛔ fired) | **Selection: none** — re-opened only by ADR-0010's own triggers (DPDPA rejection; a vendor-trust or cost signal; trustee judgment). **Apply:** the existing provisioning gate D1-1.13 — ⛔ a new obligation | *supplied here* — the shared rule below | **selected** (Cloudflare) | (a) |
| **(b) KYC provider port** | epics frozen row 13; AR-43; FR-58C | ADR-0049 `drafted`; ADR-0048 `drafted`; signature policy ADR-0026 `ratified` (`-065`) | Port BUILT (`KycProvider`, `packages/contracts/src/kyc/provider.ts`); DigiLocker adapter in `apps/api/src/modules/kyc/providers/digilocker/`; the registry reads `kyc_provider_selection` (`off`). The swap is ⛔ LIVE: ⛔ `alternateProviderKey` is set in `deps.ts`; a flag flip alone swaps nothing | ADR-0049 → *Pivot / migration path* | The first real need for a second provider; plus a REVIEW (⛔ a forcing deadline) at the flag's `deadBy` **2027-06-30** | the shared rule below — a KYC provider RECEIVES personal data ⇒ clause (iii) applies | DigiLocker in use; second provider **open** | (b) |
| **(c) Feature flags** | architecture §Deferred Decisions (feature-flag block); Sprint Change Proposal Item 9; FR-58C | ADR-0036 `ratified` (`-070`); ADR-0048 `drafted` | In-house subsystem BUILT and shipped (Story 10.8); ONE live consumer (the FR-2 manual-fallback cutover); three admitted behaviours *"declared, not production-active"* (the `-069` / `-070` condition) | ADR-0036 Consequences → *"Migration / pivot path"* (cited) | **None** — re-opened only by ADR-0036's four trustee revisit triggers (experimentation, multi-region, large-scale percentage rollouts, advanced analytics) and its engineering triggers | *supplied here* — the shared rule below, alongside (⛔ replacing) ADR-0036's *"Any successor must still demonstrate properties 2, 4, and 7"* | **selected** (in-house) | (c) |
| **(d) Observability** | architecture §5.6; AR-31; §4.13 | ADR-0050 `drafted`; ADR-0048 `drafted` | §5.6's managed stack is CHOSEN in architecture and ⛔ BUILT: Fastify's default logger in `apps/api` (⛔ redaction, the request id ⛔ bound to the logger); `apps/jobs` has ⛔ logger (raw `console.*`); ⛔ metric, ⛔ trace emitter; ⛔ crash reporting | ADR-0050 → *Pivot / migration path* | **Log contract: before go-live** (sprint row `14-7a-observability-log-contract`, Row 72 leg (g)). Tracing and crash reporting: post-launch — the first production incident logs cannot explain, or **2027-06-30**, whichever is first | the shared rule below — every observability vendor RECEIVES data ⇒ clause (iii) applies | **open** | (d), (g) |
| **(e) List virtualization** | architecture §4.6; UX-DR80 | ADR-0051 `drafted`; ADR-0048 `drafted` | Native DECIDED (§4.6) and BUILT: `@shopify/flash-list ^2.0.2` in five components, RN `FlatList` in three. Web: ⛔ library in `apps/admin` or `apps/public`; admin member-search is server-clamped at 200 rows (deferred-work `CR-4.7-D11`) | ADR-0051 → *Pivot / migration path* | Web: the first admin or public list that must render more than the 200-row server clamp (`CR-4.7-D11`'s re-trigger) — ⛔ date. Native: ⛔ open | the shared rule below (clauses (i), (ii), (iv); a client-side library receives ⛔ member data) | native **selected** (§4.6); web **open** | (e) |

### (a) — what this register supplies for ADR-0010 (amended by reference)

*Supplied here; ADR-0010 is ⛔ edited (amended by reference, the ADR-0039 → ADR-0008 precedent).*

1. **Applied vs authored.** ADR-0010 selects Cloudflare and records its Terraform; it does not say the Terraform is
   ⛔ applied. At `819a757a` it is not (table row (a)). "Selected" ≠ "applied".
2. **Decision deadline.** None for the selection; ADR-0010's triggers stand. Applying `infra/cloudflare/` is the
   existing provisioning gate (deferred-work D1-1.13).
3. **Trustee attestation for a successor vendor.** The shared rule below. Edge processing touches members' traffic,
   so clause (iii) — counsel's review of the data flow and a Panel ruling on the disclosure — applies to any successor,
   as it did to Cloudflare (`-057`).
4. **Citation correction.** Where ADR-0010 cites *"Sprint Change Proposal Item 6"*, read **Item 10** (*"Cloudflare ↔
   DPDPA Edge/WAF"*). The ratified text is left as it is.

### (c) — what this register supplies for ADR-0036 (amended by reference)

*Supplied here; ADR-0036 is ⛔ edited (amended by reference, the ADR-0039 → ADR-0008 precedent).*

1. **Decision deadline.** None. ADR-0036 is a selection; it is re-opened only by its own revisit triggers.
2. **Trustee attestation for a successor.** The shared rule below, in addition to ADR-0036's own *"Any successor must
   still demonstrate properties 2, 4, and 7"* (which stands).

### The rules shared by all five (stated once here; each bar ADR cites them)

1. **Trustee attestation for an eventual selection** (Decision `-603` item 5). A selection is a NEW ADR that:
   **(i)** demonstrates every bar property against SHIPPED code, ⛔ vendor claims (the ADR-0036 precedent);
   **(ii)** is ratified by ≥2 trustees; **(iii)** where the vendor RECEIVES personal data (crash reports, traces,
   logs, a KYC provider, edge traffic), additionally carries counsel's review of the data flow (the ADR-0010 /
   `-057` precedent) and a Panel ruling on the disclosure — and ⛔ Tier-1 PII reaches an observability vendor in any
   case (this RESTATES architecture §4.13, *"never log Tier 1 PII fields (per §2.7)"*; it is ⛔ a new rule);
   **(iv)** supersedes or amends the bar ADR by its own text, ⛔ by editing it.
2. **"Frozen" means ratified** (Decision `-603` item 7). There is ⛔ new ADR status. A bar is
   "acceptance-criteria-frozen" when its bar ADR AND this register are `ratified`. Each bar ADR's **Selected:** line
   exists so that "ratified" is never read as "vendor chosen". `docs/adr/README.md` is ⛔ edited.
3. **Watching** (Decision `-603` item 2). The register is reviewed wherever and whenever the ratified monthly
   launch-gate roster review happens (Decisions `2026-06-05-031` Q15.3, `2026-07-05-064` R4) — ⛔ a new meeting, and
   ⛔ a claim that the Trustee Panel holds a standing monthly meeting. The closing rule stays the readiness
   supplement's: *"First sprint that touches each ADR scope closes it; no scheduled batch."*

### How a row closes

Roster Row 72 carries one leg per bar, (a)–(e), plus (f) the Panel's answer to Story 14.7's sign-off note and (g) the
log contract built. A leg (a)–(e) is MET when every ADR that carries that bar's four fields is `ratified` — its bar
ADR AND this register — ⛔ when a vendor is chosen. ⛔ Leg is met at creation, (a) and (c) included: their ADRs are
ratified, the fields supplied here are not. Once (a)–(g) are met, the intended disposition is
`deferred-per-named-criteria`, each open selection then a post-launch obligation against its own deadline above. That
disposition needs a Decision entry *"with ≥2-trustee acknowledgement + deferral rationale"*
(`docs/launch-gate-inventory/closure-criteria-rubric.md`); the Panel's ruling on the sign-off note's item 1 is that
instrument, and each bar's reversion trigger is its deadline above.

### What this ADR is ⛔

- ⛔ A vendor choice — for any bar.
- ⛔ An edit of ADR-0010, ADR-0026 or ADR-0036 — they are amended by reference only.
- ⛔ A new ADR status, ⛔ a knowledge-transfer pack component.
- ⛔ The home of: the FR-100 schema-diff allowlist extension (Story 14.4's hand-off — it needs its own
  trustee-attested ADR when a v2 need arises); the `v1_only` flip (Decision `2026-12-14-591`); a `jsonb-limits` gate
  (Decision `2026-08-07-084` item 5); the Sprint Change Proposal's other three bars; ADR-0034's open portions;
  ADR-0044 / ADR-0046's sign-off; the integration-vs-standalone monthly-review meeting ADR slot.
- ⛔ A decision to retire `kyc_provider_selection` from the feature-flag capability bar — that would narrow the ratified
  `-069` / `-070` admission and is the Panel's.

## Alternatives considered

- **Five ADRs, one per bar, with thin capability-bar ADRs over ADR-0010 and ADR-0036** — Rejected: two ADRs per bar for
  (a) and (c), duplicating ratified text.
- **One combined ADR for all five** — Rejected: five unrelated decisions ratified all-or-nothing, and a later vendor
  choice for one bar would supersede a document that also governs four others.
- **A register file in the knowledge-transfer pack** (`docs/knowledge-transfer/`) — Rejected: a file that SUPPLIES
  decision fields for two ratified ADRs is substantive content, against the pack's README §4 invariants 1 and 7, and
  adding a component to the pack ratified as a unit needs trustee re-attestation under its README §5; an unratified
  register is also a weaker amendment-by-reference than the ADR precedent.
- **A new `frozen-pending-selection` ADR status** — Rejected: it edits `docs/adr/README.md`, a ratified framework file
  (Decision `2026-07-05-064` R2), which is the Panel's.

## Consequences

- **Operational** — The roster review now carries Row 72. Go-live waits on the Panel ratifying this ADR and
  ADR-0049–0051 (legs (a)–(f)) and on the log-contract build (leg (g)).
- **Security** — Any future vendor that would RECEIVE members' data comes back to counsel and the Panel first (shared
  rule (iii)).
- **Performance / Cost** — None from this ADR.
- **Failure modes accepted** — The register is watched only as often as the roster review happens; one monthly review
  is on record (2026-07-05). A reader of ADR-0010 or ADR-0036 must know to look here — the adr-index rows for both say
  so.

### Pivot / migration path

This register is replaced row by row: a selection ADR for a bar amends this register's row by its own text (shared
rule (iv)). When every row is closed — selected and ratified, or dispositioned — a successor ADR may supersede this one.

### Trustee attestation for the eventual selection

The shared rule above (clauses (i)–(iv)), stated once here and cited by ADR-0049, ADR-0050 and ADR-0051.

## References

- [Source: epics.md, Story 14.7; AR-69; "Architectural Freeze Boundaries" frozen row 13 and "A. ADR-deferred substrate choices"]
- [Source: architecture.md §5.8a (Edge / WAF capability bar); §Deferred Decisions (feature-flag capability bar); §5.6; §4.6; §4.13]
- [Source: `_bmad-output/planning-artifacts/sprint-change-proposal-2026-05-27.md` — Item 9, Item 10, Handoff "Five capability bars"]
- [Source: `_bmad-output/planning-artifacts/implementation-readiness-supplement-2026-05-29.md` — the AR-69 closing rule]
- [Source: `.decision-log.md`, Decisions `2026-12-17-603` (this ADR's authoring), `2026-06-21-057`, `2026-07-08-065`, `2026-08-01-069`, `2026-08-01-070`, `2026-08-01-071`, `2026-06-05-031`, `2026-07-05-064`, `2026-08-19-138`, `2026-12-14-591`, `2026-08-07-084`]
- [ADR-0010](ADR-0010-edge-waf-cloudflare-turnstile.md) · [ADR-0026](ADR-0026-digilocker-signature-policy.md) · [ADR-0036](ADR-0036-feature-flag-tool-selection.md) · [ADR-0039](ADR-0039-pariwar-specific-hierarchical-scope-dimensions.md) (the amend-by-reference precedent)
- [ADR-0049](ADR-0049-kyc-provider-port.md) · [ADR-0050](ADR-0050-observability-capability-bar.md) · [ADR-0051](ADR-0051-list-virtualization-capability-bar.md)
- [Source: `docs/launch-gate-inventory/inventory-roster.md` — Row 72 `ar-69-capability-bar-adrs`; Row 12]
- [Source: `docs/launch-gate-inventory/closure-criteria-rubric.md` — `deferred-per-named-criteria`]
- [Source: `docs/knowledge-transfer/adr-index.md`] — the live index row for this ADR
- Memory: [[feedback_architecture_vs_adr_boundary]] — discipline anchor
- Memory: [[feedback_supersede_never_reinterpret]] — why ADR-0010 and ADR-0036 are amended by reference

---

## Changelog

| Date | Status flip | Author | Notes |
|---|---|---|---|
| 2026-12-17 | (initial draft) | BigDev (Solo Builder) | Authored under Story 14.7, Decision `2026-12-17-603` (author-commit). ⛔ Ratified; ⛔ under trustee review until the Story 14.7 sign-off note is sent. |
| 2026-12-17 | drafted → ratified | DR + KB (Dhiraj Rahul + Kalpana Bharti), relayed by BigDev | **Ratified.** The Panel note `trustee-panel-routing-note-2026-12-17-14-7-capability-bar-adrs.md` (sent 2026-12-17) answered Item 1 **A** — *"Sign off all four as written, and accept that the app may go live with the open choices still open, each tracked to its deadline on the launch checklist"*. `.decision-log.md` Decision `2026-12-17-604`. Body kept as written; ⛔ vendor chosen. |
| 2026-12-18 | ratified → under-trustee-review | DR + KB (Dhiraj Rahul + Kalpana Bharti), relayed by BigDev | **Back under trustee review.** The corrections note `trustee-panel-routing-note-2026-12-17-14-7-review-corrections.md` (and its plain-language version) answered *"Q1 B,  Q2 B , keep 1,3,4 , we don't need lawyer for engineering work. Q3 A"*. `.decision-log.md` Decision `2026-12-18-606`. Body kept as written; dated corrections added at the bottom (item 3). ⛔ vendor chosen. |
| 2026-12-18 | under-trustee-review → ratified | DR + KB (Dhiraj Rahul + Kalpana Bharti), relayed by BigDev | **Ratified again.** The re-send note `trustee-panel-routing-note-2026-12-18-14-7-resend-four-documents.md` (sent 2026-12-18) answered *"Q1 A, Q2 A, Q3 A"*. `.decision-log.md` Decision `2026-12-18-607`. Body kept as written; ⛔ vendor chosen. |

---

## Corrections (dated)

Added under Decision `2026-12-18-606` item 3 (Trustee-ratified, *"Q3 A"*: *"Allow dated correction lines at the bottom of each of the four documents; every word you signed stays"*). Every earlier word of this file is kept; where a line above and a line here disagree, the line here says what is true on its date.

- **2026-12-18 — status.** Ratified 2026-12-17 (`-604`); on 2026-12-18 the Panel answered that the sentence its sign-off rested on was not clear to them (`-606` item 1), so that sign-off no longer stands. This file is `under-trustee-review` — ⛔ in force — until two trustees sign it again. Read every `drafted` / *"⛔ ratified"* / *"Nothing in this file is trustee-ratified"* wording above as **under trustee review, not in force** (⛔ as "ratified").
- **2026-12-18 — "the version sent".** The ✅ banner says the text is *"the version sent to the Panel (`b1cf758d`)"*. `b1cf758d` is the version COMMITTED before the note was sent; whether the text that reached the trustees equals it is ⛔ recorded (`-604` Status; `-606` Status).
- **2026-12-18 — the register's status cells.** In **The register** table, read ADR-0048, ADR-0049, ADR-0050 and ADR-0051 as `under-trustee-review`; ADR-0010 (`-057`), ADR-0036 (`-070`) and ADR-0026 (`-065`) stay `ratified`, unchanged.
- **2026-12-18 — (a) and (c), the amendments of ADR-0010 and ADR-0036 by reference.** ⛔ In force while this file is under review (`-606` item 1); ADR-0010 and ADR-0036 are read as ratified, without them. The Panel's answer on the four lines put to it (`-606` item 2, *"keep 1,3,4"*): **(a) item 1** (applied vs authored), **(a) item 4** (*"Item 6"* read as Item 10) and **(c) item 2** (the successor rule alongside ADR-0036's properties 2, 4, 7) are ACCEPTED; **(a) item 3** (a successor edge vendor needs counsel's review and a Panel ruling) is REJECTED — *"we don't need lawyer for engineering work"* — and is to be withdrawn by a short document two trustees sign, sent with the re-send. (a) item 2 and (c) item 1 were ⛔ among the four lines and are untouched.
- **2026-12-18 — shared rule (iii) is UNCHANGED by that answer.** It still names *"edge traffic"* among the data a vendor receives. Rejecting (a) item 3 removes its restatement for the edge vendor, ⛔ the rule; the Panel's reason is ⛔ read as narrowing rule (iii) (`-606` item 2 ⚠). Whether a future edge vendor needs counsel is put to the Panel in the re-send.
- **2026-12-18 — Consequences, "Operational".** *"Go-live waits on the Panel ratifying this ADR and ADR-0049–0051 (legs (a)–(f)) and on the log-contract build (leg (g))"* is true again from 2026-12-18 (legs (a)–(f) OPEN again — roster Row 72), and go-live also waits on leg (h) (`-605`).
- **2026-12-18 — ratified again.** Decision `2026-12-18-607` (Q2 A): signed again by DR + KB, relayed, as this file stood at `f7ea6abf`. The status line above (*"under-trustee-review — not in force"*) was true from `-606` until `-607`; from `-607` this file is `ratified` and binding.
- **2026-12-18 — (a) item 3 WITHDRAWN** (Decision `2026-12-18-607` item 3, Q3 A — Annex 1 of the re-send note, signed, transcribed verbatim in `-607`). Read section (a) without item 3. Every other word stands: (a) items 1, 2, 4 and section (c) are in force again as amendments by reference of ADR-0010 and ADR-0036. The requirement item 3 restated is unchanged and still binds: a replacement of the website-protection company needs counsel's review and a Panel ruling — shared rule (iii), Decisions `2026-06-05-034` item 5 and `2026-06-21-057` (`-607` item 1, Q1 A).
- **2026-12-18 — read with `-607` (code review round 2).** The two lines above on **the register's status cells** and **Consequences, "Operational"** were true from `-606` until `-607`. From `-607`: the status cells read ADR-0048, ADR-0049, ADR-0050 and ADR-0051 as `ratified`; legs (a)–(f) are MET again (roster Row 72) and go-live waits on legs (g) and (h). In **How a row closes**, *"Once (a)–(g) are met"* reads (a)–(h), as the signed 2026-12-18 "Operational" line above already says (leg (h), `-605`), and *"the Panel's ruling on the sign-off note's item 1"* reads Decision `2026-12-18-607` item 2 (the re-send note's Question 2 A) — `-604` item 1 was superseded by `-606`.
