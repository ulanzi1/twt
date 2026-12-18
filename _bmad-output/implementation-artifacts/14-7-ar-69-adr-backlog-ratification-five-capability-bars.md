---
baseline_commit: 819a757a
---

<!--
PINNED: `819a757a` = `origin/main` (`git fetch origin` 2026-12-17, at authoring — Story 14.6's landing records). Authored in its OWN
worktree `/Users/dev/Developer/projects/TWT/.claude/worktrees/14-7-adr-backlog`, branch
`story/14-7-ar-69-adr-backlog-ratification-five-capability-bars` (upstream UNSET — first push with an explicit refspec,
[[project_story_branch_upstream_is_main]]). ⛔ Peer branch or worktree for 14.7 existed (`git branch -a`, `git worktree list`). Every
`apps/` / `packages/` / `docs/` claim below was traced at `819a757a` by two read-only passes (code + architecture; governance record) and the
load-bearing ones re-checked by hand. Re-locate by FUNCTION, ⛔ by line number — line numbers rot.

§0 GATE (the routing template's, applied FIRST — `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md`): WHAT a
capability bar says, which vendors meet it and when a choice is due are the AUTHOR's (engineering) — decided by BigDev at Task 0.2 and
recorded as an author-commit. What is NOT the author's: (i) RATIFYING an ADR (the ADR lifecycle, `docs/adr/README.md`, needs ≥2 trustees);
(ii) CLOSING a launch-gate row (roster README §4 invariant 14, ≥2 trustees — though `-500`, an AUTHOR-COMMIT, closed Row 56 where its
Panel legs were already ruled) and DEFERRING one (`closure-criteria-rubric.md` § `deferred-per-named-criteria`: *"ratifying
`.decision-log.md` Decision entry with ≥2-trustee acknowledgement + deferral rationale"*); (iii) any future vendor that RECEIVES a member's
personal data (a disclosure — the Panel's under §0, with counsel); (iv) NARROWING a ratified admission (e.g. retiring
`kyc_provider_selection` from the bar, `-069` / `-070`). (i) and (ii) are SIGN-OFFS, put as one NON-BLOCKING note (PQ1, Task 6) on the
ADR-0043 / ADR-0045 precedent (`-519`); (iii) and (iv) are ⛔ asked now — no vendor is chosen and no admission retired by this story —
(iii) is WRITTEN INTO each ADR as an attestation requirement for the eventual selection (DL5), (iv) is named as the Panel's in `<ADR-K>`.
⚠ (v.1.1) Mobile CRASH REPORTING before go-live would be a (iii) question — which is why DL4 (d) keeps it OFF the go-live path.

GLYPH REGISTER: `⛔` negates the word it precedes; `⭐` emphasis / recommended; `⚠` a hazard. ⛔ No `file:NNN` into `.decision-log.md`,
`deferred-work.md`, `sprint-status.yaml` or `inventory-roster.md` (newest-first / growing files): cite the decision id, the item's phrase or
the row key.

NUMBERS (⛔ claimed by this file — each is "the next free AT THE COMMIT THAT TAKES IT"; the value in brackets is only the value at
authoring): newest decision on every ref `2026-12-17-602` ⇒ `<DEC>` [`-603`]. Roster: highest Row 71 ⇒ `<ROW>` [Row 72]. ADRs: highest
`ADR-0047` ⇒ `<ADR-R>` [ADR-0048] (the AR-69 capability-bar register, v1.1), `<ADR-K>` [ADR-0049] (KYC provider port), `<ADR-O>`
[ADR-0050] (observability), `<ADR-V>` [ADR-0051] (list virtualization) — numbered in the order they are committed. ⛔ peer ref or worktree
claimed any of them at validate (all 310 refs + 9 worktrees scanned, 2026-12-17). Ledger: newest `2026-12-17o` ⇒ this creation's line
`2026-12-17p`, the validate pass's `2026-12-17q`. ⛔ Migration,
⛔ permission-catalog bump, ⛔ flag, ⛔ route, ⛔ member copy.

LETTERS: **G** = found facts (G1–G16); **DL** = build decisions (DL1–DL9, PROPOSED — BigDev answers at Task 0.2); **PQ** = Panel sign-off
note (PQ1); **TR** = traps; **AC1–AC10**.
-->

# Story 14.7: AR-69 ADR Backlog — Five Capability Bars Written Down as Acceptance Criteria, Their Deadlines Named, and Their Closure Tracked at Go-Live

Status: done

## Story

As **the Solo Builder and the Trustee Panel**,
I want **each of the five deferred-or-selected substrate choices (edge/WAF, the KYC provider port, feature flags, observability, list
virtualization) to have ONE place that states its capability bar as acceptance criteria, what v1 actually runs today, how we would move off
it, WHEN the open choice must be made, and what the trustees must see before a vendor is chosen**,
so that **v1 can go live with the open choices still open — honestly labelled, each with a deadline and an owner on the launch-gate roster —
and no future vendor choice is made silently, in a commit, or by whoever happens to need it first**.

## 📜 Policy meaning (AI-10-1)

**This story introduces ⛔ predicate that gates a member's access to a benefit, and changes ⛔ existing one.** It writes ADRs, an index,
roster and planning records only; ⛔ code path changes. (Checked: the KYC provider port it documents is NOT changed — `KycProvider`,
`provider-registry.ts` and the `kyc_provider_selection` flag stay byte-identical, and the flag stays `off`.) ⛔ Niyamavali read needed —
nothing here is a rule about members.

## The sources this story builds on

| Source | Key (verbatim, abridged) | Status |
|---|---|---|
| epics.md Story 14.7 | five bars (a)–(e); *"each ADR carries: current v1 implementation status, pivot-readiness pathway, decision deadline …, trustee-attestation requirements for the eventual selection"*; *"reviewed in the standing trustee panel meeting at least monthly until all five close"*; *"the ADR backlog closure status is a launch-gate item; v1 can launch with deferred-but-acceptance-criteria-frozen ADRs"* | planning text — ⚠ several sentences are FALSE against the tree (G1–G9, DL6) |
| epics.md AR-69 | 11-item ADR backlog (cloud provider, IAM isolation, Edge/WAF, feature-flag tool, OTP thresholds, public-page composition, pool-spawn primitive, bank-statement schema, pool snapshot, audit mirror, matcher) | ⚠ names only TWO of the story's five (G2) |
| epics.md "Architectural Freeze Boundaries" | frozen row 13 *"DigiLocker integration behind provider-interface abstraction"*; "Fluid A. ADR-deferred substrate choices": analytics, feature-flag (*"\*Capability bar\* frozen per Sprint Change Proposal Item 9; vendor open"*), observability (*"AR-31 surface frozen; vendor open"*), virtualization | the story's real source for bars (b), (d), (e) |
| architecture.md §Deferred Decisions; feature-flag capability bar; §5.8a; §5.6; §4.6; §5.15 | *"Capability bars are acceptance criteria for future ADRs and are intentionally vendor-neutral."* (§5.8a and the feature-flag block). §5.6: Cloud Monitoring + Cloud Logging managed; Grafana + Loki self-hosted audit read; *"SaaS (distributed tracing): Sentry / Honeycomb / Grafana Cloud Traces — chosen in ADR"*; crash reporting *"chosen in ADR"*. §4.6: *"On web: TanStack Virtual or react-virtuoso — chosen in an ADR. Architectural commitment is the property (no list renders the full set into the DOM/native view)"* | architecture (properties) |
| `docs/adr/README.md` · `_adr-template.md` · `docs/knowledge-transfer/adr-index.md` | lifecycle `slot-reserved-pre-write → drafted → under-trustee-review → ratified → superseded`; ratified = ≥2 trustees; README's "Index symmetry note" H2 (it has ⛔ numbered sections): *"also update the corresponding row"*; the SAME-commit + tally-reconciliation practice is `adr-index.md`'s own dated notes (the ADR-0044 / ADR-0047 notes) | ratified framework (KT pack, `-064` R2) |
| `2026-06-21-057` | ADR-0010 (Cloudflare edge/WAF) ratified; counsel *"acceptable as designed"*; the `packages/edge` abstraction + pivot path *"remain the recorded reversibility surface"* | Trustee-ratified |
| `2026-07-08-065` | ADR-0026 (DigiLocker **signature policy**) ratified — ⛔ the provider abstraction | Trustee-ratified |
| `2026-08-01-069` / `-070` | ADR-0036 ratified with three amendments: *"An in-house implementation is the appropriate solution for the current scale and governance requirements of TWT. The decision should be revisited if future requirements (e.g. experimentation, multi-region operation, large-scale percentage rollouts, or advanced analytics) materially exceed …"*; the bar admissions ratified with the condition that `kyc_provider_selection` (and two others) stay *"declared, not production-active"* until a real consumer ships | Trustee-ratified, with a binding condition |
| `2026-08-01-071` | ADR-0032–0035 ratified; its CONTEXT paragraph (⛔ a ruling clause) records that Story 14.7's ACs *"govern five \*vendor-selection-pending\* capability bars and do not name these four"* — their header citation of 14.7 was *"a placeholder for 'ratify later, in a batch'"* | Trustee-ratified — those four are ⛔ 14.7's. ⚠ `<DEC>` must ⛔ read as superseding this Context's description of the five (it is context, ⛔ a clause) |
| `2026-12-14-591` | supersedes ADR-0015 §6's flip assignment; *"the pointer to Story 14.7 for the attestation falls with it (14.7 does not carry it)"* | Trustee-ratified — the `v1_only` flip is ⛔ 14.7's |
| `2026-06-05-031` Q15.3 · `2026-07-05-064` R4 | launch-gate roster monthly review: *"Monthly cadence confirmed; recurring monthly until all rows close-or-defer-with-ADR per AC-1."*; `monthly-review-cadence-protocol.md` §4: *"Integrated with the standing Trustee Panel meeting if such a meeting exists at monthly cadence; standalone meeting otherwise. Integration vs. standalone is an Open ADR slot per `README.md` §7 item 4."* (roster README §7 item 4; `-015`: *"Monthly-review meeting cadence integration with Trustee Panel standing meetings ADR — Open ADR slot"*); the same protocol quotes Story 0.15 AC-1's *"standing-Trustee-Panel-meeting integration is the format"* | Trustee-ratified cadence — for the ROSTER; the meeting FORMAT is an OPEN slot |
| `2026-08-07-084` item 5 | names *"(Story 14.4 FR-100 schema-diff continuous gate, Story 14.7 ADR backlog ratification)"* as precedented homes for a future `jsonb-limits` gate — ⛔ commissioned | Trustee-ratified pointer, ⛔ an obligation (DL8) |
| Story 14.4 (`14-4-…md`, done) | names 14.7 as *"the home of 'extending the allowlist'"* (the 1.16c FR-100 schema-diff allowlist) and records it *"not yet possible: 14.7 is `backlog`"* | story record — a pointer, ⛔ a ruling (DL8) |
| implementation-readiness supplement 2026-05-29 | AR-69 ADRs: *"First sprint that touches each ADR scope closes it; no scheduled batch."* (the same row heads them *"9 deferred ADRs (AR-69)"* while AR-69 lists 11) | planning (DL2) |
| architecture §4.13 | *"never log Tier 1 PII fields (per §2.7)"* | architecture — the SOURCE of DL5's no-Tier-1 rule (⛔ minted here) |

## ⭐ THE INVARIANTS

- **N1 — Ratified text is never edited.** ADR-0010, ADR-0026 and ADR-0036 are `ratified`: ⛔ a word of them changes. Where the epic's four
  fields are missing from them, the missing field is written in the NEW register / ADR that cites them, and the ratified ADR is amended BY
  REFERENCE only (the ADR-0039 → ADR-0008 precedent) ([[feedback_supersede_never_reinterpret]]).
- **N2 — Nothing is claimed ratified that is not.** Every file this story writes is `drafted`. ⛔ "ratified", ⛔ "frozen by the Panel", ⛔
  `under-trustee-review` until the note is SENT ([[feedback_shown_to_panel_means_sent]], [[feedback_record_unattested_no_backfill]]).
  ⚠ **2026-12-18 (code review round 2):** N2 bound the files the BUILD wrote. Status changes since are the Panel's rulings applied as records (`-604`, `-606`, `-607`) — ⛔ a claim by this story.
- **N3 — Honest v1 status.** Each "current v1 implementation status" states what is BUILT and RUNNING at the pin, ⛔ what the architecture
  intends (TR2). "Selected" ≠ "applied": Cloudflare is selected and ratified, and its Terraform is ⛔ applied (G4).
- **N4 — Vendor-neutral bars.** A capability bar states OUTCOMES, ⛔ vendor features; each new ADR carries the disclaimer *"Capability bars
  are acceptance criteria for future ADRs and are intentionally vendor-neutral."* ([[feedback_architecture_vs_adr_boundary]]). Named
  vendors appear only under "Candidates considered", never in the bar.
- **N5 — No vendor is chosen here.** Where a choice is open, the ADR's Decision is the bar + criteria + deadline + attestation, and its
  "Selected" line reads ⛔ chosen. Choosing one is a later ADR (DL5).
- **N6 — No code moves.** ⛔ file under `apps/`, `packages/`, `scripts/`, `infra/`, ⛔ `governance_boundary.yaml` (its golden hash
  `EXPECTED_BAR_HASH` would go red), ⛔ `package.json` / lockfile changes.

## Found facts (traced 2026-12-17 at `819a757a`)

**The epic against the tree**
- **G1 — Bars (a) and (c) are SELECTED, ⛔ deferred.** ADR-0010 (Cloudflare) `ratified` 2026-06-21 (`-057`); ADR-0036 (in-house flags on the
  primary Cloud SQL platform) `ratified` 2026-08-01 (`-070`) — its own text: *"This is a **selection**, not a deferral"*. ⇒ the epic's
  *"vendor selection deferred"* for (c) is FALSE; for (a) the epic never said deferred, but AR-69's *"Edge/WAF selection contingent on legal
  review"* was discharged by `-057`.
- **G2 — Three of the five are ⛔ in AR-69.** AR-69 names Edge/WAF and the feature-flag tool; the KYC port, observability and
  virtualization come from the freeze table (frozen row 13; Fluid A). The SCP 2026-05-27's own *"Five capability bars"* (Handoff table) are a
  DIFFERENT five: IAM isolation §2.10a, Edge/WAF §5.8a, feature-flag tool, pool-spawn capacity §5.11, public-page composition. ⇒ the epic's
  five are the story's scope (DL1); the SCP's other three stay with their own AR-69 slots, ⛔ this story's.
- **G3 — "Sprint Change Proposal Item 6" for Edge/WAF is FALSE.** Edge/WAF is SCP **Item 10** (*"Cloudflare ↔ DPDPA Edge/WAF"*); Item 6 is
  the FR-100 back-prove (Story 14.6's; listed only under "Out of scope (deferred to IR)"). Item 9 (feature flags) is correct. ⚠ The same
  mis-citation is in epics Story 1.13's AC (*"(Sprint Change Proposal Item 6 / AR-52)"*) AND in the RATIFIED ADR-0010 (Context and
  References) — ADR-0010 is ⛔ edited (N1); `<ADR-R>` records the correction for it by reference; Story 1.13 gets a DL6 annotation.
- **G4 — Edge/WAF, built:** `packages/edge` (`@twt/edge`) exports `TurnstileVerifier` (`src/turnstile.ts`) and a documentation-only
  `EdgeProvider { turnstile }` aggregate (its JSDoc: "forward-looking", "documents the seam"; ⛔ used outside the package); ONE consuming
  app, `apps/api`: `deps.ts` builds `createCloudflareTurnstileVerifier`; `modules/auth/shared/turnstile.ts` re-exports the TYPES and
  `noopTurnstileVerifier` (⛔ the builder). WAF rules, Bot Management and Logpush are Terraform in `infra/cloudflare/` (`waf.tf`,
  `observability.tf`, `turnstile.tf`, `zone.tf`, …) — ⛔ APPLIED: ⛔ state file, ⛔ backend block, ⛔ `terraform apply` in any workflow, the
  README says *"authored-but-not-applied"* (deferred-work D1-1.13 *"STAYS GATED on provisioning"*; `enable_bot_management` false by default).
  ADR-0010 has a pivot path (Alternatives / Consequences: *"A vendor pivot changes `packages/edge` …"*, triggers: DPDPA rejection,
  vendor-trust or cost signal, trustee judgment) but ⛔ trustee-attestation requirements for a SUCCESSOR provider and ⛔ an explicit
  "applied vs authored" status line. Reserved slot: `ADR-NNNN-cloudflare-pivot` (adr-index) — stays reserved (its trigger has ⛔ fired).
- **G5 — KYC: `packages/digilocker` does ⛔ exist** (Story 3.3a recorded the relocation). The port is `export interface KycProvider`
  (`packages/contracts/src/kyc/provider.ts` — `initiate`, `verifyAndPullProfile`, `getStatus`); DigiLocker's adapter is
  `apps/api/src/modules/kyc/providers/digilocker/`; the registry `apps/api/src/modules/kyc/provider-registry.ts` reads
  `KYC_PROVIDER_SELECTION_FLAG`. Architecture §3.8 names yet another location (`apps/api/modules/digilocker/`).
- **G6 — The provider swap is ⛔ live, and a flip alone swaps nothing.** `kyc_provider_selection` (`packages/domain/src/feature-flags/
  registry.ts`) is `off`, `deadBy: '2027-06-30'` (*"a six-month standing-review horizon"*); admitted in `governance_boundary.yaml`
  (`provider_selection`) and labelled *"DECLARED, NOT PRODUCTION-ACTIVE"* (`-069` / `-070` condition). `alternateProviderKey` is never set
  in `deps.ts` (set only in `apps/api/tests/unit/kyc-provider.test.ts`); the only other REGISTERED builder is the dev/CI
  `fixtureKycProvider` (`apps/api/src/modules/kyc/providers/fixture.ts`, registered in `deps.ts` — the sole provider when DigiLocker is not
  configured), ⛔ flag-selectable; `provider-registry.ts`'s header records the two limits (a flip selects nothing
  until `deps.ts` wires a second provider; a boolean flag chooses between TWO providers only). ⇒ Story 3.3a's AC *"When a new provider
  implementation lands in `packages/digilocker/providers/` Then the feature flag (FR-58C) flips the active provider; no consumer code
  changes"* is FALSE as stated (wrong path; and a `deps.ts` wiring change is needed). **⛔ ADR covers the `KycProvider` port** — ADR-0026 is the
  signature policy only; ADR-0036 mentions it only as a flag re-trigger. ⛔ adr-index slot exists for it.
- **G7 — Observability: the managed stack is CHOSEN in architecture, ⛔ BUILT; only tracing / crash is open.** §5.6 picks Cloud Monitoring
  + Cloud Logging (managed) and Grafana + Loki (self-hosted audit read); defers tracing and crash SaaS to an ADR. In the tree: ⛔
  OpenTelemetry, ⛔ Sentry, ⛔ `@google-cloud/logging`, ⛔ `prom-client`, ⛔ direct `pino` in any `apps/*` / `packages/*` `package.json`
  (grepped; `@opentelemetry/api` sits in `pnpm-lock.yaml` only as drizzle-orm's optional peer, ⛔ imported). `apps/api/src/server.ts`
  builds Fastify with a ternary ending `{ level: process.env['LOG_LEVEL'] ?? 'info' }` (test: `false`, or `{ level: 'trace', stream }`) —
  ⛔ `redact`, ⛔ `genReqId`, ⛔ `requestIdHeader`, ⛔ `childLoggerFactory`, ⛔ serializers, ⛔ mixin anywhere in `apps/api/src`. The
  `x-request-id` trace id lives in async-local storage (`apps/api/src/middleware/request-context/`), is echoed in the response header, the
  error envelopes and audit rows, but is ⛔ BOUND to the request logger: every `request.log` line carries only Fastify's own internal
  `reqId` (unrelated to `x-request-id`), and FIVE error-path call sites pass `traceId` by hand (`error-mapping/index.ts` ×3, including the
  "unhandled error" line; `life-events/handlers.ts` ×2). `apps/jobs` has ⛔ logger at all — raw `console.*` (~214 calls); `apps/api/src`
  also has ~58 `console.*`. The raw-logger ban is a TODO (`packages/eslint-config-twt/index.js`, "TODO Story 1.10"). ⛔ metric or trace
  emitter in `apps/api` or `apps/jobs`; none of §5.6's capacity-planning metrics exist; ⛔ mobile / web crash reporting (⛔
  `ErrorUtils.setGlobalHandler`, ⛔ `window.onerror`, ⛔ report endpoint). Edge Logpush Terraform exists, gated off (`enable_logpush`
  default false, `count = … ? 1 : 0`). Reserved slots: `ADR-NNNN-observability-stack-split`, `ADR-NNNN-saas-tracing-crash-provider`.
  Deferred-work records AR-64 automatic rollback *"KNOWINGLY UNBUILT"* for want of a metrics package.
- **G8 — Virtualization: native is CHOSEN and in use; web is open.** `@shopify/flash-list ^2.0.2` (`apps/mobile/package.json`) is used by
  `known-people-find`, `PoolContributorList`, `MemberDriveList`, `ShradhanjaliSahyogVivran`, `WorkplacePicker` (exactly these five, non-test);
  RN `FlatList` is USED in exactly THREE non-test files — `app/(helpdesk)/index.tsx`, `app/(polls)/index.tsx`,
  `components/yogdaan-bahi/YogdaanBahi.tsx` (each via `FlatListAny`); ~15 more mention "FlatList" in comments only (⛔ count them) — §4.6's
  FlatList-below / FlashList-above rule. ⛔ virtualization library in `apps/admin` or `apps/public`; `MemberSearchResults.tsx`
  (`apps/admin/src/modules/member-status/`; server clamp real: contract `.max(200)` in `packages/contracts/src/members/validity.ts`, domain
  `MAX_LIMIT = 200` + `clampLimit` in `packages/domain/src/member/search-read.ts`) and `HistoryTable.tsx` (`audit-integrity/`, "Not
  virtualized: 30 rows") say they are ⛔ virtualized (deferred-work `CR-4.7-D11`, re-trigger in full: *"when result pages grow past the clamp
  or a virtualization dependency is approved"*). Reserved slot: `ADR-NNNN-list-virtualization-per-surface`.
- **G9 — The fps figures are a measurement, ⛔ a budget anywhere.** UX-DR80 says *"render without jank"* + 10k mobile / 50k desktop; the
  60 fps / 30 fps figure is the UX spec's P5 native-stack-validation criterion (Shradhanjali at 200+ entries), whose cells are still
  `_PENDING-MEASUREMENT_` in `docs/native-stack-validation/measurement-template.md`. `friction-budget.yaml` measures bytes only
  (`critical_render_path_ms` deferred). ⛔ fps assertion in code or CI. §4.6 states ⛔ accessibility requirement for lists.

**The governance record**
- **G10 — ⛔ ruling decides the observability vendor or the web virtualization library.** ⛔ ruling on the KYC port as an ADR. (`-047`
  DD-5 built a "provider-fluid observability sink" PORT for the integrity checker — ⛔ a vendor ruling; `<ADR-O>` may cite it as prior art.)
- **G11 — ⛔ ruling says the Trustee Panel holds a standing monthly meeting.** The ratified monthly cadence is the LAUNCH-GATE ROSTER review
  (`-031` Q15.3; `-064` R4). Its protocol quotes Story 0.15 AC-1's *"standing-Trustee-Panel-meeting integration is the format"*, then
  hedges *"if such a meeting exists"* and leaves integration-vs-standalone an OPEN ADR slot (roster README §7 item 4; `-015`). ⚠ Only ONE
  monthly review is recorded (`docs/launch-gate-inventory/meeting-minutes/2026-07-05.md`; the engagement-ledger §4 log has one row). The
  epic's *"reviewed in the standing trustee panel meeting at least monthly"* presumes a meeting the record does not show — ⇒ DL2.
  (Observed, ⛔ fixed here — [[feedback_gap_analysis_observational]].)
- **G12 — The readiness supplement's rule is the opposite of a SCHEDULED batch:** *"First sprint that touches each ADR scope closes it; no
  scheduled batch."* — ADR-0010, -0026, -0032–0036 were each AUTHORED at the first story that touched them; ⚠ but RATIFIED in batches
  where convenient (`-065` ratified five at once incl. ADR-0026; `-071` ratified ADR-0032–0035 together). Only ADR-0010 and ADR-0036 were
  ratified alone.
- **G13 — `docs/adr/README.md` has ⛔ "deferred" or "acceptance-criteria-frozen" status.** The roster's nearest disposition is
  `deferred-per-named-criteria` (roster README §4 invariant 6) — ⚠ which `closure-criteria-rubric.md` says needs a ratifying Decision entry
  *"with ≥2-trustee acknowledgement + deferral rationale"* AND a reversion trigger; ⛔ roster row has ever held it.
- **G14 — Roster Row 12 is stale.** `feature-flag-tool-selection-p1-conditional` still reads `conditional-escalation-pending-predicate`, its
  `closure_evidence_link` says ADR-0036 *"(status `drafted`)"*, and its own text names *"Ratification of ADR-0036 (`drafted` → `ratified`)"*
  as *"the event that disposes this row"* — which happened 2026-08-01 (`-070`); it also says *"discharge is the trustees' act, not the
  author's."* ⛔ flipped since. Two readings: (i) the ≥2-trustee act already happened (`-070`), so an author-commit could record the close
  on the `-500` precedent; (ii) the row's own words reserve discharge to the trustees. ⭐ The story takes (ii) — the more protective — and
  asks it as PQ1 item 2; (i) is named in `<DEC>` as the rejected reading.
- **G15 — Stale pointers to 14.7:** epics.md Story 14.4's last AC still routes 1.16c gate-allowlist extensions *"trustee-attested ADR +
  capability bar update per Story 14.7"*, and the done Story 14.4 file calls 14.7 *"the home of 'extending the allowlist'"* — the FR-100
  schema-diff allowlist is ⛔ one of the epic's five bars (⚠ v1.0 wrongly said "⛔ 14.7's since `-591`" — `-591` covers ONLY ADR-0015 §6's
  `v1_only` flip and names ⛔ 1.16c, 14.4 or `payout_destinations`); architecture §Gap Analysis *"Feature-flag tool selection (P1)"* still
  says *"The specific tool is deferred per §Deferred Decisions"* (selected 2026-08-01); `-084` item 5 names 14.7 as a precedented home for a
  `jsonb-limits` gate (⛔ commissioned; ⛔ one of the five).
- **G16 — ADR sign-off shape since November:** a routing-note agenda item, relayed *"by DR and KB"* (`-499`, `-519`), ⛔ consent sheet.
  Trustees: Dhiraj Rahul (DR) + Kalpana Bharti (KB), quorum ≥2. ⚠ ADR-0044 and ADR-0046 are still `drafted` — ⛔ this story's (⛔ bundle
  them into PQ1).

## Build decisions — PROPOSED (BigDev answers at Task 0.2; ⭐ = recommended)

**DL1 — The shape of the five.** (⚠ RE-RANKED at validate v1.1: v1.0's ⭐ put the register in `docs/knowledge-transfer/` — that is now
option D, see its cost.)
- ⭐ **A — A register ADR + three capability-bar ADRs.** NEW `docs/adr/<ADR-R>-ar-69-capability-bar-register.md` (`drafted`): one table row
  per bar (a)–(e) carrying the epic's four fields + the bar's source + its ADR(s) + its roster leg. For bars (a) and (c) it SUPPLIES the
  fields the RATIFIED ADR-0010 / ADR-0036 lack and AMENDS THEM BY REFERENCE — the exact ADR-0039 → ADR-0008 precedent (an ADR amending a
  ratified ADR by reference, *"⛔ **Not edited.**"*, itself ratified, `-138`) (N1); it also records ADR-0010's "Item 6" mis-citation (G3).
  Bars (b), (d), (e) get NEW ADRs `<ADR-K>`, `<ADR-O>`, `<ADR-V>` (`drafted`), each pointed to from `<ADR-R>`. Its Decision is the five bars'
  shared rules (DL3 leg semantics, DL5 attestation, DL7 "frozen" meaning) stated ONCE. *Cost:* four ADRs to ratify instead of three; a
  reader of ADR-0010 / ADR-0036 must know to look at `<ADR-R>` (the adr-index rows for 0010 / 0036 get an "amended by reference by
  `<ADR-R>`" note, the ADR-0008 row's shape).
- **B — Five ADRs, one per bar**, (a)/(c) as thin "capability-bar" ADRs over the ratified ones. *Cost:* two ADRs per bar for (a)/(c),
  duplicating ratified text.
- **C — One combined ADR for all five.** *Cost:* five unrelated decisions ratified all-or-nothing; a later vendor choice for one bar
  supersedes a document that also governs four others.
- **D — (v1.0's ⭐) a register file in the KT pack** (`docs/knowledge-transfer/capability-bar-register.md`) + three ADRs. *Cost:* it
  collides with the RATIFIED KT pack's own invariants — KT README §4 invariant 1 (the pack *"is a reader's map … it does NOT re-author
  content"*) and invariant 7 (*"No substantive ADR content authored in `docs/adr/` by the KT pack"*) — a file that SUPPLIES decision fields
  for two ratified ADRs is substantive content; AND adding an eighth component to the pack ratified as a unit (`kt-pack-ledger.md` §2,
  DR + KB 2026-07-05) needs trustee re-sign under KT README §5 (*"≥1 trustee re-attestation for minor edits; ≥2 for material edits"*) —
  ⛔ "co-sign required? No" is available under §5's text; and an unratified register is a weaker amend-by-reference than the ADR precedent.

**DL2 — "Reviewed monthly until all five close".**
- ⭐ **A — Ride the ratified ROSTER review.** The backlog becomes Row `<ROW>` (DL3); it is reviewed wherever and whenever the roster is
  (`-031`, `-064` R4) — ⛔ new meeting, ⛔ claim that a standing monthly Panel meeting exists (G11), ⛔ touch the OPEN integration-vs-standalone
  ADR slot (roster README §7 item 4 — it stays open). The supplement's *"first sprint that
  touches it closes it"* (G12) stays the CLOSING rule; the roster review is the WATCHING rule. G11's one-recorded-review is recorded in the
  row's notes, ⛔ remedied here. *Cost:* the review is only as regular as the roster review, which the record shows lapsed after July.
- **B — Ask the Panel to commit to a monthly review of the backlog** (a second PQ). *Cost:* asks trustees for a standing obligation for five
  engineering choices; §0 says the choices are the author's.
- **C — Drop the cadence**, rely on G12 + each ADR's deadline. *Cost:* departs from the epic's AC with nothing watching the deadlines.

**DL3 — The launch-gate item.**
- ⭐ **A — ONE new Row `<ROW>` `ar-69-capability-bar-adrs`** (appended under `<DEC>`, an author-commit — the house practice: Row 71 under
  `-599` item 11, Row 63 under `-543`), legs (a)–(e) one per bar, plus leg (f) PQ1's sign-off. A leg is MET when EVERY ADR that carries its
  bar's four epic fields is `ratified` — ⛔ when its vendor is chosen: (a) / (c) need ADR-0010 / ADR-0036 (ratified) AND `<ADR-R>` (which
  supplies their deadline + attestation fields) ⇒ ⛔ MET at creation (v1.0 said they were — the four fields would have been unratified);
  (b) / (d) / (e) need `<ADR-K>` / `<ADR-O>` / `<ADR-V>` AND `<ADR-R>`. Legs are marked MET by dated lines when the ratifying entry exists
  (the Row 70 practice). Target: before go-live. Intended disposition once (a)–(f) are met: `deferred-per-named-criteria` — each open
  selection then tracked as a POST-LAUNCH obligation against its own ADR deadline (the epic's *"v1 can launch with
  deferred-but-acceptance-criteria-frozen ADRs"*). ⚠ That disposition needs a Decision entry *"with ≥2-trustee acknowledgement + deferral
  rationale"* and a reversion trigger (`closure-criteria-rubric.md`) ⇒ PQ1 item 1 asks for exactly that acknowledgement, and its ruling
  entry is the instrument; the reversion trigger per bar = its DL4 deadline. Blocks ⛔ build and ⛔ merge
  ([[project_not_in_production_merge_is_not_golive]]). Row 12 (G14) gets a DATED note only — the disposing event happened; the close is
  asked as PQ1 item 2 (G14 reading (ii)) — ⛔ flipped by the story. *Cost:* one more open row before go-live; go-live now waits on the
  Panel ratifying four ADRs.
- **B — Five rows.** *Cost:* five rows for one obligation; the roster already has 71.
- **C — No row; the register alone.** *Cost:* contradicts the epic's AC; nothing at go-live checks the backlog.

**DL4 — Decision deadlines (each stated in its ADR / register row as a TRIGGER and, where one exists, a DATE).**

| Bar | What is open | ⭐ Proposed deadline |
|---|---|---|
| (a) Edge/WAF | ⛔ choice open (Cloudflare ratified). Open: the APPLY of `infra/cloudflare/` | Selection: none — re-opened only by ADR-0010's named triggers. Apply: before go-live — ⛔ a new obligation, the existing provisioning gate (D1-1.13) cited |
| (b) KYC port | a second provider; wiring it | the first real AR-43 second-provider need; plus a REVIEW (⛔ a forcing deadline) at the flag's `deadBy` **2027-06-30** — the registry's own comment: *"No forcing deadline (this is standing infrastructure, not a one-shot cutover) — a six-month standing-review horizon"*. At that review the author may re-date it; ⚠ RETIRING the flag from the bar would NARROW the ratified `-069` / `-070` admission ⇒ the Panel's (§0 (iv)), ⛔ decided here (v1.0 offered "retired from the bar" as a deadline outcome — struck) |
| (c) Feature flags | ⛔ choice open (in-house ratified) | none — re-opened only by ADR-0036's four revisit triggers |
| (d) Observability | tracing + crash provider; AND the log contract (redaction, the request id BOUND to every line, a logger for `apps/jobs`) is unbuilt | ⭐ **A (v1.1) — before go-live for the LOG CONTRACT only** (`apps/api` + `apps/jobs`; ⛔ vendor needed — it is our own logger config and the platform's existing log sink; a production incident must be diagnosable); crash reporting and tracing: post-launch, the first of: the first production incident that logs cannot explain, or **2027-06-30**. **B** — all post-launch. *Cost:* go-live with `apps/jobs` on raw `console.*` and no redaction list. **C** — v1.0's ⭐: log contract AND `apps/mobile` crash reporting before go-live. *Cost:* crash reporting sends member device data to a vendor ⇒ a vendor SELECTION ADR (against N5's "⛔ chosen here"), counsel's read and a Panel DISCLOSURE ruling (§0 (iii), DL5 (iii)) all land on the go-live path, and PQ1 does ⛔ ask that question — under C a second Panel question must be written and go-live waits for it (or C is scoped to on-device / self-hosted reporting, which is itself a design to specify). |
| ↳ if (d) = A or C | a go-live obligation needs a BUILD, ⛔ only a date | `<DEC>` mints a backlog row (`14-7a-observability-log-contract` under A; `14-7a-observability-log-contract-and-crash-reporting` under C) (the `14-2a` / `-599` DL8 precedent) and Row `<ROW>` gains leg (g) *"the log contract is built"* (under C: *"… and mobile crash reporting is built, after the Panel's disclosure ruling"*), owner BigDev. ⛔ built by 14.7. Under B, ⛔ row is minted |
| (e) Virtualization (web) | the web library | the first admin / public list that must render more than the 200-row server clamp (`CR-4.7-D11`'s re-trigger) — ⛔ date. Native: ⛔ open (FlashList / FlatList per §4.6); its fps MEASUREMENT stays P5's (native-stack-validation) |

**DL5 — Trustee-attestation requirements for an eventual selection (one rule, stated once in `<ADR-R>` and cited by every bar ADR).** A selection
is a NEW ADR that (i) demonstrates each bar property against SHIPPED code, ⛔ vendor claims (the ADR-0036 precedent); (ii) is ratified by ≥2
trustees; (iii) where the vendor RECEIVES personal data (crash reports, traces, logs, a KYC provider), additionally carries counsel's review
of the data flow (the ADR-0010 / `-057` precedent) and a Panel ruling on the disclosure (§0) — ⛔ Tier-1 PII to any observability vendor
in any case (⛔ minted here: it RESTATES architecture §4.13 *"never log Tier 1 PII fields (per §2.7)"* — cite that); (iv) supersedes or
amends this ADR by its own text, ⛔ by editing it. Stated ONCE in `<ADR-R>`'s Decision; each bar ADR cites it. ⭐ A. (B — (i)+(ii) only, counsel when someone asks.
*Cost:* a vendor receiving member data could be chosen with no legal read.)

**DL6 — The FALSE epic sentences (G1, G3, G5, G6, G9, G15).** ⭐ **A — ANNOTATE, ⛔ rewrite** (the `-467` convention: *"each get a DATED
ANNOTATION, never a rewrite"*): a dated `⚠ ANNOTATED (<DEC>) — ⛔ not rewritten` line under Story 14.7 (G1, G2, G3, G5, G9), under Story
3.3a (G6's swap sentence), under Story 1.13's AC (G3's "Item 6"), under Story 14.4's last AC (G15 — citing the done Story 14.4 file's own
hand-off and DL8, ⛔ `-591`), and under architecture's Gap-Analysis feature-flag paragraph (G15). The author-commit `<DEC>` supersedes the
epic's 14.7 sentences by name (the `-601` convention: *"SUPERSEDES THE UNMEETABLE SENTENCES OF THE EPIC's STORY 14.6 (UNRATIFIED SPEC
PROSE)"*) — they are planning text, ⛔ ratified policy (⛔ decision ratifies epics.md; the architecture paragraphs annotated here — the
Gap-Analysis feature-flag paragraph, §5.6, §4.6 — carry ⛔ ratification either; only §1.7 (`-083`) and §3.4 (with ADR-0029) do, and are ⛔
touched). *Cost:* the epic stays wrong in its body; a reader must read the annotation. (B — rewrite in place. *Cost:* erases what the epic
said, the history `-467` keeps.)

**DL7 — "Acceptance-criteria-frozen" as a status.** ⭐ **A — ⛔ new lifecycle state.** A capability-bar ADR is an ordinary ADR whose Decision
is the bar + criteria + deadline + attestation, its "Selected:" line ⛔ chosen. "Frozen" = that ADR `ratified` AND `<ADR-R>` `ratified`
(it carries the shared deadline / attestation rules — DL3). `<ADR-R>`'s column says
`bar frozen (ratified)` / `bar drafted` and `vendor: selected / open`. *Cost:* "ratified" can be misread as "vendor chosen" — the
"Selected:" line exists to stop that. (B — add a `frozen-pending-selection` status to `docs/adr/README.md`. *Cost:* edits a ratified framework
file (KT pack, `-064` R2) — the Panel's.)

**DL8 — Things that point at 14.7 but are ⛔ its.** ⭐ Record each, ⛔ carry it: `-591` (the `v1_only` flip — `-591` itself already says
14.7 does ⛔ carry it; nothing to annotate); Story 14.4 / epics 14.4's last AC (extending the 1.16c FR-100 schema-diff allowlist via
*"trustee-attested ADR + capability bar update per Story 14.7"* — ⛔ one of the five bars; DL6 annotation: the allowlist extension needs its
OWN trustee-attested ADR when a v2 need arises, homed nowhere yet — observed, ⛔ homed here); `-071` (the
bank-statement ADRs — nothing to do); `-084` item 5 (`jsonb-limits` gate — a dated line on its deferred-work item: *"14.7 did ⛔ build it;
⛔ one of its five bars; still uncommissioned"*); ADR-0034's unauthored KYC / death-certificate / Note-PDF portions (⛔ touched); ADR-0044 /
ADR-0046 sign-off (⛔ bundled); the SCP's other three bars (IAM isolation, pool-spawn capacity, public-page composition — their AR-69 slots
stand untouched).

**DL9 — What each new ADR says (content; the dev writes from this).**
- **`<ADR-R>` AR-69 capability-bar register** — a NEW Section A row in adr-index (⛔ slot exists). Context: AR-69, the freeze table,
  the epic's five, G1–G3 (incl. ADR-0010's "Item 6" mis-citation, corrected here by reference). Decision: the five-row table (DL1 A); the
  shared rules stated ONCE — leg semantics (DL3), the attestation rule (DL5), "frozen" = ratified (DL7), the deadlines (DL4); for (a)/(c)
  the SUPPLIED fields with *"ADR-0010 / ADR-0036 ⛔ edited — amended by reference (the ADR-0039 → ADR-0008 precedent)"*. ⛔ capability-bar
  text of its own for (b)/(d)/(e) — it points to their ADRs.
- **`<ADR-K>` KYC provider port** — records the BUILT port (G5) as the control for frozen row 13: the `KycProvider` contract (three methods),
  the registry, the flag seam and its two recorded limits (G6), the signature policy by reference to ADR-0026. Bar (outcomes): a provider is
  swappable by adding an adapter + a `deps.ts` wiring change + a flag flip, ⛔ a change to any KYC handler or contract; every provider's
  result passes ADR-0026's signature policy or its own ratified equivalent; DPDPA posture of the pulled profile (Tier classification
  unchanged); a failure degrades to the manual-fallback path (`config.digilocker.manualFallbackEnabled`, env `KYC_MANUAL_FALLBACK_ENABLED`,
  default true). ⚠ `kyc_manual_fallback` is ⛔ the fallback — it is the CUTOVER flag (ENABLED hides the fallback, i.e. DigiLocker becomes
  hard-mandatory) and its `deadBy` is `2026-12-31`; cite it under that name only, and re-read its state + `deadBy` at the commit (it may have
  moved). Pivot: a successor provider per DL5; a THIRD
  provider needs the flag to stop being boolean (named, ⛔ built). States plainly that "flip only" swapping is NOT true today.
- **`<ADR-O>` observability** — flips `ADR-NNNN-saas-tracing-crash-provider` in place (it is the narrower, exact slot) and annotates
  `ADR-NNNN-observability-stack-split` as PARTLY filled (the managed / self-hosted halves remain architecture §5.6's, ⛔ built — the ADR-0041
  "partly filled, ⛔ flipped" precedent). Bar: a LOG CONTRACT (structured JSON from EVERY process — `apps/api` and `apps/jobs`; the request
  id BOUND to every line of a request, ⛔ passed by hand; a redaction list covering Tier-1 / Tier-2 fields; ⛔ PII in a log message by
  construction; levels), a METRIC contract (the §5.6 capacity metrics named, ⛔
  built), a TRACE contract (sampling bounded, the request id as the trace id), crash reporting for `apps/mobile` with PII scrubbing on device;
  outcome properties for any vendor: India-region or DPDPA-compatible processing, retention ≤ the per-class policy, export without lock-in,
  cost bounded by sampling. Candidates (⛔ chosen): Sentry, Honeycomb, Grafana Cloud Traces, OpenTelemetry-to-Cloud-Trace. v1 status: G7,
  verbatim-honest.
- **`<ADR-V>` list virtualization** — flips `ADR-NNNN-list-virtualization-per-surface`. Records native as DECIDED by §4.6 and BUILT (G8)
  and web as open. Bar: §4.6's property (no list renders the full set into the view); UX-DR80's sizes (10k mobile / 50k desktop) without
  jank; the fps targets as P5's measurement criteria (60 fps / 30 fps entry-level Android) — ⛔ asserted as met; accessibility: keyboard
  navigation and focus retention across recycled rows, screen-reader row count / position, TalkBack / VoiceOver reading order unchanged by
  recycling, find-in-page limits disclosed; SSR-safe for `apps/public`; bundle cost inside `friction-budget.yaml`. Candidates (⛔ chosen):
  TanStack Virtual, react-virtuoso.

## Panel sign-off note — PQ1 (NON-BLOCKING; ⛔ gates the build or a merge; gates Row `<ROW>` leg (f))

Written at Task 6 FROM THE TEMPLATE (`trustee-panel-routing-note-YYYY-MM-DD-14-7-capability-bar-adrs.md`), ⛔ sent by the story. Shape:
the ADR sign-off precedent (`-519`), §0 applied — ⛔ engineering choice is put. Items: **1** — sign off `<ADR-R>`, `<ADR-K>`, `<ADR-O>`,
`<ADR-V>` as capability bars with their vendors left OPEN (`<ADR-R>` incl. the fields it supplies for ADR-0010 / ADR-0036), and accept that
v1 may go live with them open, each tracked to its deadline (DL4) at Row `<ROW>` — the ruling entry on item 1 is the *"≥2-trustee
acknowledgement + deferral rationale"* `deferred-per-named-criteria` needs (DL3); **2** — close Row 12 (its own disposing event — ADR-0036's
ratification — happened 2026-08-01, `-070`; its own text reserves discharge to the trustees, G14 (ii)). ⛔ item on crash reporting or any
vendor (under DL4 (d) = C a SEPARATE question is owed — DL4). THE ONE FACT: *no vendor is
being chosen; the trustees are agreeing what any future choice must prove, and that any vendor that would receive members' data comes back
to them first.* Plain language; ⛔ member copy ⇒ ⛔ Hindi needed. The note is "shown to the Panel" only once BigDev sends it.

## Acceptance Criteria

> ⚠ **2026-12-17 (code review P2) — read against v1.3 and `-605`.** AC4's *"108 / 6 / 0 / 44 / 2"*, AC5's *"legs all OPEN"* and AC7's *"PQ1 written, ⛔ sent"* describe the state at v1.2 and are kept as written. Final: the adr-index tallies **160 = 108 / 2 / 0 / 48 / 2** (v1.3, `-604`); Row 72 legs (a)–(f) MET, (g) widened and (h) added by `-605` (both open); PQ1 was SENT and RULED (`-604`). The Change Log rows 1.3 and 1.4 carry the same.
> ⚠ **2026-12-18 (code review round 2, P10) — read against v1.5–v1.9.** The *"Final"* above was true at v1.4. Since: `-606` sent ADR-0048–0051 back (`under-trustee-review`; Row 72 (a)–(f) OPEN) and `-607` signed them again — the tally is again **160 = 108 / 2 / 0 / 48 / 2**, Row 72 (a)–(f) MET under **`-607` item 2** (⛔ `-604`), ADR-0048 (a) item 3 withdrawn; (g) and (h) open, read per `-608`. Two more notes were written (the corrections note's plain version; the re-send note — SENT, RULED `-607`).

1. **The register ADR (DL1 A).** `docs/adr/<ADR-R>-ar-69-capability-bar-register.md` (`Status: drafted`) carries a table of exactly five
   rows (a)–(e). Each row carries: the bar's source (architecture § / freeze row / AR), its ADR(s) with status, **current v1 implementation
   status** (BUILT and RUNNING at the pin, N3 — (a) says the Terraform is ⛔ applied; (b) says the swap is ⛔ live; (d) says the log contract
   is ⛔ built), **pivot-readiness pathway**, **decision deadline** (DL4 as answered), **trustee-attestation requirements** (DL5 as answered),
   "vendor: selected / open", and its Row `<ROW>` leg. Rows (a) and (c) cite ADR-0010 / ADR-0036 and supply ONLY the fields those lack,
   marked *"supplied here; ADR-0010 / ADR-0036 is ⛔ edited (amended by reference, the ADR-0039 → ADR-0008 precedent)"*. ⛔ new file under
   `docs/knowledge-transfer/` other than the `adr-index.md` edit (KT README §4 invariants 1 and 7 — DL1 D's cost).
2. **Three new capability-bar ADRs (DL9).** `docs/adr/<ADR-K>-kyc-provider-port.md`, `<ADR-O>-observability-capability-bar.md`,
   `<ADR-V>-list-virtualization-capability-bar.md`, each from `_adr-template.md`, `Status: drafted`, `Ratifying trustees: —`. ⚠ The template
   has the header fields (Status, Date, Author, Ratifying trustees, Supersedes, Superseded by) and SIX H2s — Context, Decision, Alternatives
   considered, Consequences, References, Changelog — and its Decision text says *"The specific provider / library … selected"*, which N5
   contradicts. ⇒ KEEP all six H2s, and ADD, as H3s: under **Context** — the vendor-neutral disclaimer (N4), **Current v1 implementation
   status** with file paths, **Decision deadline**; under **Decision** — **Capability bar** (numbered OUTCOME properties) and the
   "Selected:" line REPLACING the template's "selected" sentence (`⛔ chosen` for open ones); under **Consequences** — **Pivot / migration
   path** and **Trustee attestation for the eventual selection** (DL5). Alternatives considered = the candidates with
   rejection-or-deferral reasons.
3. **Ratified ADRs untouched (N1).** `git diff 819a757a -- docs/adr/ADR-0010-* docs/adr/ADR-0026-* docs/adr/ADR-0036-*` is EMPTY.
4. **adr-index updated in the SAME commit as the ADR files** (`docs/adr/README.md`'s "Index symmetry note" + the adr-index ADR-0037 note's same-commit rule). `ADR-NNNN-saas-tracing-crash-provider` and
   `ADR-NNNN-list-virtualization-per-surface` FLIPPED in place to `<ADR-O>` / `<ADR-V>` `drafted`; `ADR-NNNN-observability-stack-split`
   annotated *"partly filled by `<ADR-O>`; ⛔ flipped"*; `<ADR-R>` and `<ADR-K>` NEW Section A rows; the ADR-0010 and ADR-0036 rows get an
   *"amended by reference by `<ADR-R>`"* note (status cell unchanged); `ADR-NNNN-cloudflare-pivot` untouched. The breakdown
   table and a new dated ledger note are RE-COUNTED (`grep -cE '^\| ADR-'` and a per-status tally BY THE STATUS COLUMN — ⚠ a naive
   ``grep -c '`drafted`'`` returns 3 at the pin, because the ADR-0039 row's text mentions "ADR-0038 (`drafted`)"), ⛔ added — the expected result at the pin
   is 160 rows = 108 `slot-reserved-pre-write` + 6 `drafted` + 0 + 44 `ratified` + 2 `superseded` (pre-edit 158 = 110 / 2 / 0 / 44 / 2,
   verified at the pin by validate v1.1 and agreeing with the index's own breakdown table; re-verify FIRST at the commit; if it disagrees,
   record the drift, ⛔ absorb it — the 2026-10-18 precedent).
5. **Roster Row `<ROW>` (DL3 A).** Appended in the house shape (`## Row N — …` heading, the "Appended … under Decision `<DEC>`" blockquote
   with *"It blocks no build and no merge"*, `### Row N — \`ar-69-capability-bar-adrs\``, the eleven fields: gate_name,
   architecture_source_line, owner, support, closure_criteria, target_date, current_status, closure_evidence_link,
   missed_target_escalation_log, cross_story_discharge_path, notes); legs (a)–(f) ALL `⏳ OPEN` at creation (⛔ leg MET — under DL1 A every
   leg needs `<ADR-R>` ratified, DL3); `closure_criteria` names the intended `deferred-per-named-criteria` disposition and its ≥2-trustee
   instrument (PQ1 item 1's ruling) and a reversion trigger per bar. Leg (g) only if DL4 (d) = A or C. Notes record G11 (one monthly review
   recorded; the meeting-format ADR slot still open) as an observation. ⚠ ⛔ `{…}` braces in any `| n |` table cell (TR4b). Row 12 gets ONE
   dated note (G14), ⛔ a status flip.
6. **Decision `<DEC>` (author-commit) committed ALONE, FIRST** ([[feedback_governance_commits_precede_implementation]]): DL1–DL9 as answered,
   verbatim BigDev quote; the epic sentences superseded BY NAME (DL6); the `14-7a-…` backlog key minted only if DL4 (d) = A or C; Row
   `<ROW>` appended (DL3); G14's rejected reading (i) named; "Not decided here": any vendor; crash reporting before go-live (unless DL4 (d)
   = C, then routed as its own Panel question); retiring `kyc_provider_selection` (Panel's, §0 (iv)); ADR-0044 / ADR-0046; the SCP's other
   three bars; the 1.16c allowlist extension (Story 14.4); the `v1_only` flip (`-591`); the `jsonb-limits` gate (`-084` item 5); a standing
   Panel meeting and the meeting-format ADR slot (G11). ⛔ "Supersedes" a ratified clause — and ⛔ reads `-071`'s Context description of
   the five as superseded.
7. **PQ1 written, ⛔ sent** — from the template, §0 recorded at its top, one fact first, options with honest costs, E1–E4 evidence with
   re-verify commands that were RUN (an empty grep is a finding). The ⏳ block says awaiting. ⛔ ADR is set `under-trustee-review` by this
   story (N2).
8. **Annotations (DL6 A):** epics.md (Story 14.7, Story 3.3a's swap AC, Story 1.13's "Item 6" AC, Story 14.4's last AC), architecture.md (Gap-Analysis feature-flag
   paragraph; §5.6 and §4.6 one-line pointers to `<ADR-O>` / `<ADR-V>`); `deferred-work.md`: a dated line on `CR-4.7-D11` (its re-trigger now
   names `<ADR-V>`), on the AR-64 rollback item (names `<ADR-O>`'s metric contract), on the `-084` item-5 `jsonb-limits` item (DL8). ⛔ body text rewritten.
9. **No code (N6).** `git diff 819a757a --stat -- apps packages scripts infra .github governance_boundary.yaml pnpm-lock.yaml
   pnpm-workspace.yaml package.json '**/package.json' friction-budget.yaml microcopy.yaml` is EMPTY (⚠ `'**/package.json'` alone does ⛔
   match the ROOT `package.json`). `pnpm lint` and `pnpm microcopy:check` are unaffected (TR4: verified at the pin that the gate scans ⛔
   `docs/**`, `_bmad-output/**` or `*.md` — run it anyway as a control).
10. **Records:** sprint-status row `14-7-…` and the ledger line; the story's Completion Notes list every number actually minted (`<DEC>`,
    `<ROW>`, the four ADR numbers) and every claim re-verified at the commit that took it.

## Tasks / Subtasks

- [x] **Task 0 — Governance FIRST (records only)** (AC: 6)
  - [x] 0.1 Re-read live: `git fetch origin`; rebase onto `origin/main` if it moved; newest decision on every ref (`-602` at authoring);
    highest roster row (71); highest ADR file (0047) and every story branch's story file for a claimed ADR number; adr-index pre-edit tally
    (AC4); `git branch --show-current` before every commit ([[feedback_concurrent_review_agents_mutate_tree]]).
  - [x] 0.2 BigDev answers DL1–DL9 (one round; the ⭐ options as put; DL4's table row by row). Record verbatim here (Debug Log) and in `<DEC>`.
    Re-rank if an answer changes another DL ([[feedback_re_rank_options_after_validate_findings]]).
  - [x] 0.2b (n/a — every answer was the ⭐, see Debug Log) If ANY answer is not the ⭐ option, AMEND this story to the recorded answers BEFORE Task 1 — every AC, Task, DL9 bullet and PQ1
    item that hard-codes the ⭐ (grep the option's OLD wording across the whole file, ⛔ just the DL — e.g. DL1 ≠ A rewrites AC1 / AC4's
    arithmetic / AC5's leg rule / Task 1; DL4 (d) = C adds a second Panel question). Bump the Change Log.
  - [x] 0.3 Draft `<DEC>` in the scratchpad; insert above the newest `^### Decision ` heading (anchor on line start — the preamble quotes the
    heading shape); verify additive-only and byte-identical to the draft; commit ALONE: `governance(author): Story 14.7 — <DEC> …`
    ([[project_decision_log_writes_user_inserted]] — if refused, ask once with the staged path).
  - [x] 0.4 ⛔ Niyamavali read (Policy-meaning note: ⛔ member predicate).
  - [x] 0.5 (moved to Task 6 — PQ1 is written after the ADRs exist so the note cites final text; committed with the records, ⛔ before them.)
- [x] **Task 1 — The register ADR** (AC: 1) — `docs/adr/<ADR-R>-ar-69-capability-bar-register.md` from `_adr-template.md` (AC2's section
  rule applies): Context (AR-69, the freeze table, this story, `<DEC>`, G1–G3); Decision = the five-row table + the shared rules (DL9
  `<ADR-R>`); a "What this ADR is ⛔" paragraph (⛔ a vendor choice; (a)/(c) amended by reference only, ⛔ edited); a "How a row closes"
  paragraph (DL3 / DL5). ⛔ file under `docs/knowledge-transfer/` except `adr-index.md` (Task 3). ⚠ Observation only (⛔ fixed, ⛔
  back-filled — [[feedback_record_unattested_no_backfill]]): `kt-pack-ledger.md` §4 has ⛔ Pack-revision row at the pin although
  `adr-index.md` (a pack component) has been revised dozens of times and KT README §5 asks re-attestation for any post-sign-off edit — record
  it in Row `<ROW>`'s notes; ⛔ add a §4 row for this story's index edit unless BigDev says so at Task 0.2 (then it becomes a PQ1 item, ⛔
  claimed).
- [x] **Task 2 — The three bar ADRs** (AC: 2, 3) — copy `_adr-template.md`; write per DL9; every "v1 status" claim re-grepped at the commit
  (G5–G9 commands in E4 of PQ1). ⛔ vendor in a bar property (N4).
- [x] **Task 3 — adr-index** (AC: 4) — flip / annotate / add the rows; RE-COUNT by the Status column; dated ledger note in the house shape
  (the ADR-0037 note states the same-commit rule; the ADR-0044 / ADR-0047 notes are the models). Same commit as Task 1's and Task 2's files.
- [x] **Task 4 — Roster** (AC: 5) — Row `<ROW>` + Row 12's dated note.
- [x] **Task 5 — Annotations + deferred-work** (AC: 8).
- [x] **Task 6 — PQ1** (AC: 7) — write the note (Panel sign-off note section); run every E4 command; paste outputs' gist; any empty result
  is written up as a finding.
- [x] **Task 7 — Checks + records** (AC: 3, 9, 10) — the two `git diff` emptiness checks; `pnpm lint`; the microcopy gate; markdown links in
  the new files resolve (relative paths from `docs/adr/` and `docs/knowledge-transfer/`); sprint-status row `ready-for-dev → in-progress →
  review` and ledger lines; Completion Notes; File List. ⛔ `ci:local` needed for a docs-only diff, but the PR's `ci.yml` run is still the
  landing gate (ADR-0047 cl.1).

## Dev Notes

### Traps

- **TR1 — Editing a ratified ADR "just to add the missing field".** ⛔ (N1, AC3). The register exists so you never need to.
- **TR2 — Writing the architecture's intent as v1 status.** §5.6 says Cloud Logging + Cloud Monitoring; the tree has Fastify's default
  logger in `apps/api` and raw `console.*` in `apps/jobs` (⛔ logger at all), and nothing else. Status = what `grep` finds. The same for
  Cloudflare: authored Terraform ≠ applied. ⚠ And ⛔ overstate the negative: the request id IS on five hand-written error lines — "⛔ bound
  to the logger", ⛔ "on no log line".
- **TR3 — "Ratified" / "frozen" leaking into a status cell.** Everything is `drafted` (N2). ⛔ Row `<ROW>` leg is MET at creation — not
  even (a)/(c): their ADR-0010 / ADR-0036 are ratified, but the fields `<ADR-R>` supplies for them are not (DL3; v1.0 said otherwise).
- **TR4 — The microcopy gate scans more than copy** ([[project_microcopy_gate_scans_admin_code]]): words like "report" / "receipt" fail in
  some scanned paths. Verified at the pin by reading `microcopy.yaml`'s LISTS (⛔ its header): `code_globs` = `apps/admin/src/**` + named
  mobile / api files + one domain file; `copy_globs` = `packages/i18n/locales/{hi,en}/*.json`; ⛔ `docs/**`, ⛔ `_bmad-output/**`, ⛔ `*.md`
  (`scripts/microcopy/check.ts` says so too). ⇒ out of scope; run `pnpm microcopy:check` as a control only.
- **TR4b — CI path filters and the roster's DLT gate.** `ci.yml` skips docs-only pushes (`!**/*.md`, `!docs/**`, `!_bmad-output/**`) but
  RE-INCLUDES `.decision-log.md` (pii-scrape), `friction-budget.md` and `docs/launch-gate-inventory/**` (dlt-typed-variables) ⇒ this story's
  PR WILL run `ci.yml` because it touches the log and the roster. ⚠ `dlt-typed-variables` rule (i) scans roster table lines matching
  `| <n> |` for braced tags other than `{#var#}` — keep `{…}` out of Row `<ROW>`'s table cells. ⛔ gate scans `docs/adr/*.md` or
  `adr-index.md` (no markdown lint, no link checker) — so the AC4 arithmetic and Task 7's link check are the ONLY checks on those files.
- **TR5 — Markdown that closes a JSDoc** ([[project_markdown_emphasis_closes_jsdoc]]) — irrelevant here (⛔ code), unless a snippet is pasted
  into a code comment. Don't.
- **TR6 — adr-index arithmetic.** The index has drifted three times (its own notes say so). Re-derive by grep before AND after; ⛔ add.
- **TR7 — Vendor names in bars.** "Must support Sentry-style breadcrumbs" is a vendor feature; "a crash report carries the last N user
  actions with PII removed on device" is an outcome ([[feedback_architecture_vs_adr_boundary]] sharpening).
- **TR8 — Asking the Panel to pick a vendor or an engineering threshold.** §0: ⛔. PQ1 is sign-offs only.
- **TR9 — Line-number cites into growing files** (decision log, roster, deferred-work, sprint-status) — cite ids / row keys / phrases.
- **TR10 — Public repo.** ⛔ trustee contact details, ⛔ counsel correspondence, ⛔ private-corpus text in any file; trustee names appear
  only as already recorded in ratified entries.

### What this story does ⛔ do

Choose any vendor; apply Cloudflare Terraform; build a log contract, metrics, tracing or crash reporting; add a web virtualization library;
wire a second KYC provider, flip or retire `kyc_provider_selection`; change `governance_boundary.yaml`; ratify anything; flip Row 12; mark
any Row `<ROW>` leg MET; sign off ADR-0044 / ADR-0046; edit ADR-0010 / ADR-0026 / ADR-0036; add a file to the KT pack; touch the SCP's other
AR-69 slots, ADR-0034's open portions, the 1.16c allowlist, the `v1_only` flip, a `jsonb-limits` gate or the meeting-format ADR slot.

⚠ **2026-12-18 (code review round 2):** the build did none of these. The story's later RECORDS applied Panel rulings — ADR-0048–0051 ratified (`-604`, `-607`), Row 12 closed (`-604`), Row 72 legs (a)–(f) marked MET (`-604`, `-607`) — and author-commits widened Row 72 ((g), (h): `-605`, `-608`). ⛔ Vendor chosen; ⛔ Terraform applied.

### Previous story intelligence (14.6, 14.5, 14.3)

- 14.6: the epic's premise was unbuildable as written; the story named it, proved it, and superseded the epic sentences by an author-commit
  (`-601`) — the same move as DL6 here. Task 0 committed the decision ALONE first; landing via PR + `scripts/land.sh` (fast-forward), `ci.yml`
  at the exact tip is the gate (ADR-0047), `code-escrow-mirror` red on every main push is expected.
- 14.5: found that 14.7 does ⛔ carry the `v1_only` flip (its note E2; ratified `-591`).
- 14.3 (the nearest GOVERNANCE analogue): a NON-BLOCKING PQ written ⛔ sent; numbers as placeholders re-derived at the commit that takes them
  — peers reserve the same numbers in story files.
- Recent main CI flakes (not this story's): the GCS `getBytes` 5000 ms leg; `field-worker-people-render` offline legs — rerun the failed job.

### Latest technical information

⛔ library or vendor is chosen, so ⛔ version is pinned. The ADRs name CANDIDATES without versions. Versions, current docs (Context7) and
pricing belong to the later selection ADR (DL5 (i)), which demonstrates the bar against shipped code. The one installed library cited,
`@shopify/flash-list ^2.0.2`, is recorded as it stands in `apps/mobile/package.json` — ⛔ upgraded.

### Project Structure Notes

- New: `docs/adr/<ADR-R>-ar-69-capability-bar-register.md`; `docs/adr/<ADR-K>-kyc-provider-port.md`;
  `docs/adr/<ADR-O>-observability-capability-bar.md`; `docs/adr/<ADR-V>-list-virtualization-capability-bar.md`;
  `_bmad-output/planning-artifacts/trustee-panel-routing-note-<date>-14-7-capability-bar-adrs.md`.
- Updated: `docs/knowledge-transfer/adr-index.md` (⛔ other KT-pack file — DL1 D);
  `docs/launch-gate-inventory/inventory-roster.md`; `_bmad-output/planning-artifacts/epics.md`; `_bmad-output/planning-artifacts/architecture.md`;
  `_bmad-output/implementation-artifacts/deferred-work.md`; `.decision-log.md`; `sprint-status.yaml`; this file.
- ADR file naming: the numbered files use upper-case `ADR-00NN-<kebab>.md` (0003 onward), though the README's convention text says
  lower-case `adr-NNNN-` (only 0001/0002 follow it) — follow the 0003–0047 practice; ⛔ rename anything.

### References

- epics.md — Story 14.7; AR-69; AR-31; AR-52; "Architectural Freeze Boundaries" (frozen row 13; Fluid A); UX-DR80; Story 1.13; Story 3.3a;
  Story 14.4 (+ the done `14-4-…md` file's 14.7 hand-off).
- architecture.md — §Deferred Decisions (feature-flag capability bar); §5.8a; §5.6; §4.6; §5.15; §3.8; §4.13; §Gap Analysis "Feature-flag tool
  selection (P1)".
- sprint-change-proposal-2026-05-27.md — Item 9 (feature flags), Item 10 (Edge/WAF), Handoff "Five capability bars".
- implementation-readiness-supplement-2026-05-29.md — the AR-69 closing rule.
- `docs/adr/README.md`, `_adr-template.md`, ADR-0010, ADR-0026, ADR-0036, ADR-0039 (amend-by-reference precedent), ADR-0041 (partly-filled
  slot precedent), ADR-0047 (landing gate).
- `docs/knowledge-transfer/adr-index.md`; `docs/launch-gate-inventory/inventory-roster.md` (Row 12; Row 71 shape) + README §4;
  `monthly-review-cadence-protocol.md`.
- Decisions `-015`, `-031`, `-047`, `-057`, `-064`, `-065`, `-069`, `-070`, `-071`, `-083`, `-084`, `-138`, `-467`, `-499`, `-500`, `-519`,
  `-543`, `-591`, `-598`, `-599`, `-601`.
- `docs/launch-gate-inventory/closure-criteria-rubric.md` (`deferred-per-named-criteria`); `docs/knowledge-transfer/README.md` §4 (invariants
  1, 7), §5 (re-sign); `kt-pack-ledger.md` §2, §4.
- Code (read-only): `packages/edge/src/turnstile.ts`; `packages/contracts/src/kyc/provider.ts`; `apps/api/src/modules/kyc/provider-registry.ts`;
  `apps/api/src/deps.ts`; `packages/domain/src/feature-flags/registry.ts`; `governance_boundary.yaml`; `apps/api/src/server.ts`;
  `apps/api/src/middleware/request-context/`; `apps/mobile/package.json`; `apps/admin/src/modules/member-status/MemberSearchResults.tsx`;
  `friction-budget.yaml`; `docs/native-stack-validation/measurement-template.md`; `infra/cloudflare/`.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 14.7`, 2026-12-17.

### Debug Log References

- **Task 0.2 — BigDev's answers, 2026-12-17** (three rounds of `AskUserQuestion` in the validate session, after v1.1 at `f55081b2`; each
  answer is the option label BigDev selected, verbatim):
  - DL1 — *"Register ADR + 3 ADRs (Recommended)"* ⇒ ⭐ A.
  - DL2 — *"Ride the roster review (Recommended)"* ⇒ ⭐ A.
  - DL3 — *"One new roster row (Recommended)"* ⇒ ⭐ A.
  - DL4 (d) — *"Log contract before go-live (Recommended)"* ⇒ ⭐ A (mints `14-7a-observability-log-contract` + Row `<ROW>` leg (g) at
    `<DEC>`).
  - DL4 (a) (b) (c) (e) — *"Accept all four (Recommended)"*.
  - DL5 — *"Full rule (Recommended)"* ⇒ ⭐ A.
  - DL6 — *"Annotate, don't rewrite (Recommended)"* ⇒ ⭐ A.
  - DL7 — *"No new status (Recommended)"* ⇒ ⭐ A.
  - DL8 — *"Record each, carry none (Recommended)"*.
  - DL9 — *"Accept as proposed (Recommended)"*.
  - Row 12 (G14) — *"Ask trustees in PQ1 (Recommended)"* ⇒ reading (ii), PQ1 item 2.
  - KT §4 log (Task 1) — *"Observe only (Recommended)"* ⇒ ⛔ §4 row, ⛔ PQ1 item 3.
  - ⇒ every answer is the ⭐ option ⇒ Task 0.2b: ⛔ amendment needed. ⛔ `<DEC>` written yet (Task 0.3).
- **Task 0.1 re-read (dev-story, 2026-12-17)** — `git fetch origin`: `origin/main` = `819a757a` (unmoved; ⛔ rebase). Across every local
  and remote-tracking ref: newest decision `-603` (this story's, `82a58cba`); ⛔ `docs/adr/ADR-0048`…`0059` file and ⛔ other story file
  naming ADR-0048–0051; highest roster row 71. adr-index pre-edit, BY THE STATUS COLUMN: 158 = 110 / 2 / 0 / 44 / 2 — agrees with the
  breakdown table. ⚠ The index's *"Rows by section"* line is STALE (Section A = 39 stated, 61 actual; Section L unlisted) — recorded in
  the dated note, ⛔ fixed.
- **G4–G9 re-grepped at the commit that wrote each ADR** — all held, two counts restated by an exact command: non-test `console.*` calls
  are about 135 in `apps/jobs/src` and about 75 in `apps/api/src` (`git ls-files … | grep -vE '\.test\.|/tests?/|__tests__' | xargs grep -c
  "console\."`); the story's "~214 / ~58" counted differently — the ADR states the new figures with that scope. `kyc_manual_fallback`
  re-read: `off`, `deadBy: '2026-12-31'` (unmoved).
  - **2026-12-17 (code review P2) — the "about 135 / about 75" above DID NOT reproduce.** Re-counted with `git ls-files … | grep -vE '\.test\.|/tests?/|__tests__' | grep -E '\.tsx?$' | xargs grep -o 'console\.[a-z]*' | wc -l`: **234** in `apps/jobs/src` (59 files) and **85** in `apps/api/src`; the reviewers' different filters gave 214 / ~62. `grep -c` returns a count PER FILE, so the command as written above could never have produced a total. The ADR-0050 text is ratified and unchanged; its correction is the Panel's (review finding D1).
- **2026-12-17 — PQ1 SENT** by BigDev, verbatim *"note sent"* (after `b1cf758d`; channel, time and sent text ⛔ recorded). Recorded in the note's header and Row 72 leg (f) — ⛔ met, awaiting ruling. ADR-0048–0051 stay `drafted` (the `-519` practice — ADRs go `drafted` → `ratified` on the ruling; ⛔ interim `under-trustee-review` flip, the index's count of that status stays 0).
- **2026-12-17 — PQ1 RULED** — BigDev relayed, verbatim, *"by DR and KB"* / *"Q1 A, Q2 A"* (Q1 / Q2 read as the note's Item 1 / Item 2). Recorded as `2026-12-17-604` (Trustee-ratified), committed ALONE (`8c0f6f1f`), then the records: ADR-0048–0051 headers → `ratified` + banner + Changelog row (bodies unchanged — `git diff b1cf758d` shows only those lines); adr-index four rows → `ratified`, 0010 / 0036 pointers "in force", breakdown 160 = 108 / 2 / 0 / 48 / 2 re-counted by status column; roster Row 72 (a)–(f) MET, (g) OPEN; Row 12 `closed` with a supersession marker; the note's RULED block (every original line kept); an epics dated line. ADR-0010 / ADR-0036 files ⛔ edited.
- ⚠ A shell variable named `path` clobbered zsh's `$path` during the link check (every command "not found") — re-run with other names;
  ⛔ a finding about the files.

### Completion Notes List

- 2026-12-17 — created by `bmad-create-story 14.7` (Ultimate context engine analysis completed - comprehensive developer guide created).
- 2026-12-17 — validated (v1.1): see the Change Log row; DL1 and DL4 (d) re-ranked — BigDev answers all DLs at Task 0.2.
- 2026-12-17 — BUILT by `bmad-dev-story 14.7` (v1.2). **Numbers actually minted** (each re-read on every ref at the commit that took
  it): `<DEC>` = **`2026-12-17-603`** (`82a58cba`, committed ALONE, first); `<ADR-R>` = **ADR-0048**, `<ADR-K>` = **ADR-0049**, `<ADR-O>` =
  **ADR-0050**, `<ADR-V>` = **ADR-0051** (`322e12d5`); `<ROW>` = **Row 72**; sprint row **`14-7a-observability-log-contract`** (`backlog`,
  per `-603` item 4); ledger lines `2026-12-17r`.
  - **Later minted (added at the code review, P2):** `-604` (`2026-12-17-604`, Trustee-ratified, committed ALONE `8c0f6f1f`, records `dc761c4d`) and `-605` (`2026-12-17-605`, author-commit, committed ALONE `804f624a`, records `a63271a2`); ledger lines `2026-12-17s`, `t`, `u`, `v`.
  - **Later minted (added at code review round 2, P10):** `-606` (`2026-12-18-606`, Trustee-ratified, committed ALONE `700cebfa`, records `f7ea6abf`), `-607` (`2026-12-18-607`, Trustee-ratified, ALONE `93b5f6cd`, records `6e6d6ffe`) and `-608` (`2026-12-18-608`, author-commit, ALONE `b504afbe`, records in the round-2 records commit); ledger lines `2026-12-17w`, `x`, `2026-12-18a`, `b`, `c`, `d`, `e`.
- **AC1** — `docs/adr/ADR-0048-ar-69-capability-bar-register.md` (`drafted`): a five-row table (a)–(e) carrying source, ADR(s) + status,
  v1 status (Terraform ⛔ applied; KYC swap ⛔ live; log contract ⛔ built), pivot path, deadline (DL4 as answered), attestation (DL5),
  vendor selected / open, Row 72 leg; (a) / (c) subsections marked *"supplied here; … ⛔ edited (amended by reference …)"*, incl. the
  "Item 6" → Item 10 correction; the shared rules (attestation, "frozen" = ratified, watching) stated once; "How a row closes"; "What
  this ADR is ⛔". ⛔ New file under `docs/knowledge-transfer/` (only `adr-index.md` edited).
- **AC2** — ADR-0049 / 0050 / 0051 from `_adr-template.md`, `drafted`, `Ratifying trustees: —`; all six H2s kept; H3s added: Context →
  vendor-neutral disclaimer, Current v1 implementation status (paths), Decision deadline; Decision → Capability bar (numbered outcome
  properties) + the "Selected:" line (⛔ chosen for open ones); Consequences → Pivot / migration path, Trustee attestation for the
  eventual selection. Vendors only under Alternatives considered.
- **AC3** — `git diff 819a757a -- docs/adr/ADR-0010-* ADR-0026-* ADR-0036-*` EMPTY (also `README.md`, `_adr-template.md`).
- **AC4** — same commit `322e12d5`: `saas-tracing-crash-provider` → ADR-0050 and `list-virtualization-per-surface` → ADR-0051 flipped in
  place (`drafted`); `observability-stack-split` annotated *"partly filled by ADR-0050; ⛔ flipped"*; ADR-0048 / ADR-0049 new Section A
  rows (after ADR-0047); ADR-0010 / ADR-0036 rows' cross-link cells gained the "amended by reference by ADR-0048" note (status cells
  unchanged); `cloudflare-pivot` untouched. RE-COUNTED: `grep -cE '^\| ADR-'` = 160; by status column 108 / 6 / 0 / 44 / 2 — the
  expected result; breakdown table and a dated note updated.
- **AC5** — Row 72 appended in the house shape (heading, blockquote with *"It blocks no build and no merge"*, eleven fields), legs
  (a)–(g) ALL `⏳ OPEN` (leg (g) because DL4 (d) = A), `closure_criteria` names `deferred-per-named-criteria`, its ≥2-trustee instrument
  (PQ1 item 1) and a reversion trigger per bar; notes record G11 and the KT §4 observation; ⛔ braces (the DLT gate green). Row 12: one
  dated line, ⛔ status flip.
- **AC6** — `-603` committed alone, first (before this session; verified at Task 0.1).
- **AC7** — `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-17-14-7-capability-bar-adrs.md` from the template: §0 at
  the top, ⏳ awaiting block, one fact first, options with costs for both items, E1–E4; every E4 command RUN at `322e12d5`, results
  written after each (four EMPTY results written up as findings or as the expected-empty check). ⛔ Sent; ⛔ ADR set
  `under-trustee-review`.
- **AC8** — annotated (⛔ rewritten): epics.md Story 14.7 (the superseded sentences by name), Story 3.3a's swap AC, Story 1.13's "Item 6"
  AC, Story 14.4's last AC; architecture.md Gap-Analysis feature-flag paragraph + one-line pointers in §5.6 and §4.6; deferred-work dated
  lines on `CR-4.7-D11`, the AR-64 rollback item, the `-084` item-5 `jsonb-limits` item.
- **AC9** — `git diff 819a757a --stat -- apps packages scripts infra .github governance_boundary.yaml pnpm-lock.yaml pnpm-workspace.yaml
  package.json '**/package.json' friction-budget.yaml microcopy.yaml` EMPTY. Controls: `pnpm lint` 20/20 tasks green;
  `pnpm microcopy:check` green; also `pnpm dlt-typed-variables:check` (the roster) and `pnpm pii:check` (the log) green. (`pnpm install
  --frozen-lockfile` was run in the worktree to get `node_modules`; ⛔ lockfile change.)
- **AC10** — sprint row `ready-for-dev → in-progress → review`; ledger `2026-12-17r`; this list.
- ⛔ Tests added: the story is records-only (N6) — its checks are AC3 / AC4's arithmetic / AC9 and the link check (every new link and
  `.decision-log.md` anchor in the ADRs, adr-index, epics, architecture, deferred-work and roster resolves).
- Landing: the PR's `ci.yml` run at the exact tip is the gate (ADR-0047 cl.1); the PR WILL run `ci.yml` (it touches `.decision-log.md`
  and the roster, TR4b). PQ1 is sent when BigDev chooses — until then Row 72 leg (f) stays open.

### File List

- `.decision-log.md` (Decisions `2026-12-17-603`, `82a58cba`; `2026-12-17-604`, `8c0f6f1f`; `2026-12-17-605`, `804f624a`; `2026-12-18-606`, `700cebfa`; `2026-12-18-607`, `93b5f6cd`; `2026-12-18-608`, `b504afbe`)
- `docs/adr/ADR-0048-ar-69-capability-bar-register.md` (new)
- `docs/adr/ADR-0049-kyc-provider-port.md` (new)
- `docs/adr/ADR-0050-observability-capability-bar.md` (new)
- `docs/adr/ADR-0051-list-virtualization-capability-bar.md` (new)
- `docs/knowledge-transfer/adr-index.md`
- `docs/launch-gate-inventory/inventory-roster.md`
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-17-14-7-capability-bar-adrs.md` (new)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-17-14-7-review-corrections.md` (new — the code review's D1–D3, `a63271a2`, SENT `1fd20e7c`)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-17-14-7-review-corrections-plain.md` (new — the plain-words version, `5c07d8ac`, WRITTEN; answered `-606`, which version was read ⛔ recorded)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-18-14-7-resend-four-documents.md` (new — `a4dc8efd`, SENT `0290acb2`, RULED `-607`)
- `_bmad-output/planning-artifacts/epics.md`
- `_bmad-output/planning-artifacts/architecture.md`
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/implementation-artifacts/14-7-ar-69-adr-backlog-ratification-five-capability-bars.md`

### Review Findings

> Code review ROUND 2, 2026-12-18 (`bmad-code-review 14.7`; WHOLE branch `main...HEAD` = `819a757a..6e6d6ffe`, 16 files, +2552/-11, by BigDev's choice over the post-round-1 delta; review_mode `full`; Blind Hunter + Edge Case Hunter + Acceptance Auditor in parallel, all read-only). Raw: Blind 18, Edge 14, Auditor 12 (+ verified-holding: each of `-603`..`-607` committed ALONE before its records; ADR bodies untouched — only header / banner / Changelog / `## Corrections (dated)` edits, the last first under `-606` Q3 A; `git diff f7ea6abf 0290acb2 -- docs/adr/` and `git diff b1cf758d 9c141426 -- docs/adr/` EMPTY; adr-index re-tallied by Status at main / 322e12d5 / dc761c4d / f7ea6abf / HEAD = 158 / 160 / 160 / 160 / 160 matching every breakdown; AC3 / AC9 no code; console counts 234 / 85 reproduce; every added `#decision-` anchor resolves). Every finding below re-checked in the repo before rating. **2 decision-needed (both the AUTHOR's — §0 gate: they widen what go-live waits on, -605's shape; ⛔ Panel's), 10 patch, 4 defer (14.7-CR2-W1..W4), 8 dismissed.** Checklist family 10 (closure honesty): REAL GAP — carried by P4 + P10. Family 11: covered by construction (no predicate). Others untouched.

- [x] [Review][Decision] **RESOLVED 2026-12-18 -> option 1 (BigDev: *"D6 1, D7 1"*), author-commit [`-608`](../../.decision-log.md#decision-2026-12-18-608) (`b504afbe`); Row 72 records applied with the patches.** **D6 (medium) — Row 72 leg (h) does not carry what `-605` decided, and edge-only ingress is on no leg.** `-605` item 2: *"this leg requires the WAF and Turnstile edge ADR-0010 ratified to be live"*; the roster's (h) says only *"`infra/cloudflare/` is APPLIED … evidenced by a recorded apply"*; the re-send note told the Panel go-live waits for *"website protection being switched on"*. An apply with the origin still directly reachable (`D2-1.13`, the GCP edge-only-ingress side, a deploy item) meets (h) as worded, and nothing re-opens (h) if the edge is switched off before go-live. Options: **(a)** widen (h): applied AND WAF + Turnstile enforcing AND the origin reachable only through the edge (`D2-1.13`) — evidenced by a recorded apply plus a recorded refused direct-origin request (widening, safe — `-605` item 3's reasoning); **(b)** copy only `-605`'s own sentence into (h) by a dated line, `D2-1.13` stays a deploy item (cost: the WAF is bypassable at go-live and no launch-gate row says so); **(c)** (b) + a new leg (i) for `D2-1.13`. ⭐ Recommend (a).
- [x] [Review][Decision] **RESOLVED 2026-12-18 -> option 1 (BigDev: *"D6 1, D7 1"*), author-commit [`-608`](../../.decision-log.md#decision-2026-12-18-608) (`b504afbe`); Row 72 records applied with the patches.** **D7 (medium) — Row 72 leg (g) has no defined evidence.** (h) names its evidence (a recorded apply); (g) — ADR-0050 contract 1, items 1.1–1.5 (`-605`) — names none, and 1.5 (*"lines in the platform's log sink with a per-class retention"*) needs a deployed sink. (g) could be marked MET when `14-7a` merges, before a line reaches any sink — or never. Options: **(a)** MET = `14-7a` landed AND a recorded line from `apps/api` and from `apps/jobs` seen in the production sink with retention set (go-live then waits on the production environment existing, not on members using it); **(b)** MET = `14-7a` landed with its ACs passing, the sink proven in a non-production environment (cost: 1.5 unproven where it binds); **(c)** (a) for 1.5, (b) for 1.1–1.4. ⭐ Recommend (a).

- [x] [Review][Patch] **APPLIED 2026-12-18 as dated annotations (existing text kept).** **P3 (medium) — Roster Row 72 contradicts itself after `-605` / `-606` / `-607`** — a dated line, ⛔ rewrite: `closure_criteria` *"ALL SEVEN"* (eight since `-605`); *"Intended disposition once (a)–(g) are met"* directly under *"applied when (a)–(h) are met"*; *"(a)–(f) — MET 2026-12-17 under `-604`"* and *"the Panel's ruling on the note's item 1 is that instrument"* with no `-606` / `-607` pointer (the instrument is now `-607` item 2); (f) defined as the answer to the 2026-12-17 note — read as answered by the re-send's Q2 (`-606` item 1 made the re-send the continuation of that item); `owner` and `cross_story_discharge_path` omit (h); gate_name / header omit (h). [`docs/launch-gate-inventory/inventory-roster.md` Row 72]
- [x] [Review][Patch] **APPLIED 2026-12-18 as dated annotations (existing text kept).** **P4 (medium) — The four `-607` banners state *"Signed as it stands at `f7ea6abf`"* as fact; `-607` Status says whether the files went with the note is ⛔ recorded (the D2 pattern).** Append to each banner: signed BY REFERENCE (Q2 A *"as they stand"*); whether the files were attached is ⛔ recorded (`-607` Status). The banners were written after the signature (records commit `6e6d6ffe`), ⛔ signed text. [`docs/adr/ADR-0048..0051` banner]
- [x] [Review][Patch] **APPLIED 2026-12-18 as dated annotations (existing text kept).** **P5 (low-medium) — ADR-0048's Corrections section leaves two `-606` lines uncountermanded, and "How a row closes" still reads (a)–(g) / the sign-off note's item 1.** The `-607` line rescinds only *"the status line above"*; *"the register's status cells … `under-trustee-review`"* and *"Consequences, 'Operational' … legs (a)–(f) OPEN again"* stand, same date, no tie-break. One dated line (under `-606` Q3 A's grant, as the `-607` records already used it): status cells read `ratified` from `-607`; Operational (a)–(f) MET again; "How a row closes" reads (a)–(h) and its instrument is `-607` item 2. ⛔ Body edit. [`docs/adr/ADR-0048-ar-69-capability-bar-register.md` Corrections]
- [x] [Review][Patch] **APPLIED 2026-12-18 as dated annotations (existing text kept).** **P6 (low-medium) — The "Ratifying trustees" header of all four ADRs cites only the `-604` relay, which `-606` superseded.** The Date line says *"by the same two trustees named below"*; the line below names the dead instrument. Append *"; signed again 2026-12-18, relayed *"Q1 A, Q2 A, Q3 A"* (the re-send note) — Decision `2026-12-18-607`"*. Header, the envelope the status / date edits already used. [ADR-0048..0051 line 6]
- [x] [Review][Patch] **APPLIED 2026-12-18 as dated annotations (existing text kept).** **P7 (low-medium) — epics Story 14.7's `-607` line re-ratifies ADR-0048 only** (copied from the Gap-Analysis line); its `-606` line above leaves ADR-0049–0051 `under-trustee-review` and Row 72 (a)–(f) OPEN. Add a dated line: all four `ratified` again; Row 72 (a)–(f) MET again; (g) (h) open. [`_bmad-output/planning-artifacts/epics.md` Story 14.7 block]
- [x] [Review][Patch] **APPLIED 2026-12-18 as dated annotations (existing text kept).** **P8 (low) — The earlier notes have no forward pointer.** The PQ1 note's ✅ block reads *"signed off … `ratified` … (a)–(f) met"* (`grep -c 606` = `grep -c 607` = 0); both corrections notes end at `under-trustee-review` / *"withdrawal document … owed"* (`grep -c 607` = 0). One dated pointer line each. Also the plain note's *"returns line 76"* — 78 at its own commit `5c07d8ac`, 58 at `b1cf758d` (committed before the note was sent; the sent text ⛔ recorded): a dated line with the measured numbers. [the three 2026-12-17 notes]
- [x] [Review][Patch] **APPLIED 2026-12-18 as dated annotations (existing text kept).** **P9 (medium) — The re-send note (as sent, body ⛔ edited) needs a dated "read with" line in its header** for four things a later reader would otherwise take as the Panel's footing: (1) *"three need no lawyer at any point … the system logs (built by us)"* — and `-607` item 1 repeats it — while ADR-0048 rule (iii) names *"logs"* and ADR-0050 1.5 lands lines in the platform sink: it is true of OUR logger; any outside log / monitoring company is under rule (iii), and the platform sink's classification is `14.7-CR1-W4`; (2) the DPDP sentence (*"only under a proper contract (s.8(2)), and the lawyer is how we check that contract"*): the Act requires the contract, ⛔ a lawyer — recorded only in `-607` Status; Q1 A only kept rulings already in force, so the effect is nil; (3) E4's *"line 30738"* is stale (the decision log grows; the house rule is anchor by id); (4) *"no engineers' symbols … above the EVIDENCE line"* was checked for ⛔ only — the ⏳ / ✅ headings are glyphs. ⛔ Panel question: whether BigDev mentions (1)/(2) to DR / KB is BigDev's. [`trustee-panel-routing-note-2026-12-18-14-7-resend-four-documents.md` header]
- [x] [Review][Patch] **APPLIED 2026-12-18 as dated annotations (existing text kept).** **P10 (medium) — The story's own records stop at `-605` (AC10; the P2 gap again).** File List: add `-606` (`700cebfa`), `-607` (`93b5f6cd`), `…review-corrections-plain.md`, `…2026-12-18-14-7-resend-four-documents.md`; Completion Notes "Later minted": `-606` (records `f7ea6abf`), `-607` (records `6e6d6ffe`); ledger lines through `2026-12-18d`; a Change Log row for the plain-words note (`5c07d8ac`, ledger `2026-12-17x`); dated pointers on the AC section's "Final: … (`-604`)" line, N2 (*"Every file this story writes is `drafted`"*) and "What this story does ⛔ do" (ratify / flip Row 12 / mark a leg MET — the story's RECORDS did, on Panel rulings). [story file]
- [x] [Review][Patch] **APPLIED 2026-12-18 as dated annotations (existing text kept).** **P11 (low) — adr-index: the ADR-0048 row does not mention (a) item 3 WITHDRAWN** (only the ADR-0010 row does), **and the ADR-0050 row still gives (g) as three items** (*"structured JSON …, the request id …, a Tier-1 / Tier-2 redaction list"*) — `-605` widened it to 1.1–1.5. Dated pointers. [`docs/knowledge-transfer/adr-index.md` rows ADR-0048, ADR-0050]
- [x] [Review][Patch] **APPLIED 2026-12-18 as dated annotations (existing text kept).** **P12 (low) — `deferred-work` D1-1.13 (and D2-1.13) carry no pointer to Row 72 (h).** D1-1.13 still reads as a deploy-execution item only (`grep` "Row 72" / "605" on it = 0). Dated pointer line(s) — wording per D6's answer. [`_bmad-output/implementation-artifacts/deferred-work.md` D1-1.13, D2-1.13]

- [x] [Review][Defer] **14.7-CR2-W1 — Shared rule (iii)'s *"edge traffic"* is attributed to `-603` item 5, whose list is *"(crash reports, traces, logs, a KYC provider)"*.** Present since the drafted ADR (`322e12d5`); ratified twice (`-604`, `-607`); `-606` item 2's ⚠ and Annex 1 lean on it. The edge vendor's counsel requirement does not rest on it alone (`-034` item 5, `-057` item 1 stand — `-607` item 1). — deferred: ratified text; correct the attribution in an ADR-0048 successor.
- [x] [Review][Defer] **14.7-CR2-W2 — The ADR lifecycle has no `ratified → under-trustee-review` transition, nor a "partly withdrawn" state.** `docs/adr/README.md` runs forward only; `-606` calls its use *"the author's mapping"*; Annex 1 is not an ADR, so ADR-0048's header (`Superseded by: —`) and index Status cannot show the withdrawal. — deferred: a README / lifecycle amendment, on the next reversal.
- [x] [Review][Defer] **14.7-CR2-W3 — `-606` Q3 A (*"Allow dated correction lines at the bottom of each of the four documents"*) has no stated limit.** Status / pointer corrections sit inside it (the `-607` records, P5); a line that changes what a signed sentence MEANS, appended after a signature, would be a reading of ratified text and is the Panel's. — deferred: the line is drawn here; re-trigger: the first correction line that is not a status or pointer.
- [x] [Review][Defer] **14.7-CR2-W4 — The re-send note's plain summary, which `-607` item 2 ⚠ records as part of what was signed, overstates two things:** *"A second provider can be added later without rebuilding the app"* (ADR-0049: an adapter + a `deps.ts` change + a flag flip — a server deploy) and crash records scrubbed on the phone written as present (ADR-0050 contract 4, unbuilt). The signed ADRs govern; the note says *"the documents are what you sign"*. — deferred: note-shape for the next Panel note; ⛔ re-send.

> **Dismissed (8):** Annex 1 / `-607` "consistent" as a reinterpretation of `-606` Q2 B (the Panel was ASKED, Q1, with "nothing changes in practice" in option A's text — the remedy the supersede-never-reinterpret rule prescribes); the re-send's paraphrase of `-034` item 5 (it cut AGAINST the suggested option; the Panel took the suggestion); ADR-0049–0051 Corrections naming a *"Nothing in this file is trustee-ratified"* phrase they lack (a vacuous read-instruction, harmless); *"every open choice has a deadline"* (the note's table showed each area's real deadline / trigger, and the open choices listed each have one; the metric contract is `14.7-CR1-W2`); ADR-0051 pagination "contradiction" (interim until a library lands vs ⛔ a long-term substitute — consistent; round-1 text); the re-send note's template departures (a sent note; next note's shape — its stale line cite is in P9); the adr-index ADR-0010 / ADR-0036 `⏪ ⛔ in force` cells (engineer-facing, under the glyph register); *"names and mobile numbers never go to a monitoring company"* (ADR-0050 contract 1.3 redacts Tier-1 AND Tier-2, and line 101: anything reaching a vendor passes contracts 1–4's redaction first).

> **2026-12-17 — D1 / D2 / D3 note SENT** by BigDev (*"note sent"*; channel, time and sent text ⛔ recorded). SENT, ⛔ ruled: D1, D2, D3 stay OPEN until the Panel answers; nothing was written ahead of the ruling ([[feedback_record_unattested_no_backfill]]).
>
> **2026-12-18 — D1 / D2 / D3 RULED** by the Panel ([`-606`](../../.decision-log.md#decision-2026-12-18-606), relayed by BigDev: *"by DR and KB"* / *"Q1 B,  Q2 B , keep 1,3,4 , we don't need lawyer for engineering work. Q3 A"*). Which version of the note was read (sent or plain) is ⛔ recorded. Owed: the re-send of ADR-0048–0051 in plain words, with the line-2 withdrawal document and the shared-rule (iii) question. Row stays `review`.
>
> **2026-12-18 — the re-send RULED** ([`-607`](../../.decision-log.md#decision-2026-12-18-607), relayed: *"by DR and KB"* / *"Q1 A, Q2 A, Q3 A"*): ADR-0048–0051 `ratified` again; Row 72 (a)–(f) MET again, (g) and (h) open; ADR-0048 (a) item 3 withdrawn; a Cloudflare replacement still needs counsel. Nothing left owed to the Panel by this review.

> Code review 2026-12-17 (`bmad-code-review 14.7`; branch diff `main...HEAD` = `819a757a..dc761c4d`, 13 files, +1622/-11; review_mode `full`; Blind Hunter + Edge Case Hunter + Acceptance Auditor in parallel, all read-only, tree clean afterwards). Raw: Blind 15, Edge 11, Auditor 7 (+ verified-holding list: AC3/AC9 empty diffs, AC4 160 = 108/2/0/48/2 tallied by Status, links, -603/-604 committed alone, code claims). Every finding below was re-checked in the repo before rating. 5 decision-needed (D4, D5 RESOLVED -> `-605`; D1, D2, D3 open — the Panel's, in `trustee-panel-routing-note-2026-12-17-14-7-review-corrections.md`, written, not sent), 2 patch (open), 6 defer, 5 dismissed. The Panel-routing gate was applied: none of the decisions below is the Panel's EXCEPT D3 (and D2 if the answer is "went out raw"), which are about what the trustees were TOLD.

- [x] [Review][Decision] **RESOLVED 2026-12-18 -> the Panel's Item 1 B (*"Q1 B"*: the protection was not clear; `-604` item 1 superseded; ADR-0048–0051 `under-trustee-review`; re-send in plain words OWED), Trustee-ratified [`-606`](../../.decision-log.md#decision-2026-12-18-606) (`700cebfa`); records alongside.** **D2 (high) — What DR and KB actually READ is unrecorded, and the note's protective sentences carry the engineer-only `⛔` negation glyph; the ADR banners and `-604` assert "the version sent" / "byte-identical to the version sent" anyway.** Verified: the note's "plain language" Item 1 option A cell reads "Later, ⛔ supplier who would receive members' data can be chosen without coming back to you with the lawyer's view" (read without the story's GLYPH REGISTER it says the opposite of what is meant); `-604` "How much to trust" says "The ADR text signed is byte-identical to the version sent (the `git diff` above)" while its own Status and the note's SENT line say what was sent is NOT recorded (the `git diff` compares `b1cf758d` with `9c141426`, two COMMITTED files, never the sent text). Same fact decides both: what text/rendering reached the trustees. Options: (a) BigDev states it went out rendered in plain words (glyphs not raw) -> a correcting dated Decision (the `-602`-over-`-601` shape; `-604` not edited) changing "byte-identical to the version sent" to "byte-identical to the committed file at `b1cf758d`"; (b) it went out raw -> the ruling's basis for the protective clause is in doubt -> re-send Item 1 in plain words (fold in D3) and record the re-confirmation; (c) BigDev cannot say -> record "un-attested" and treat as (b). Cost of (b)/(c): one more trustee round-trip; cost of (a): none beyond a correcting entry. Recommend: BigDev answers the fact first.
- [x] [Review][Decision] **RESOLVED 2026-12-18 -> the Panel's Item 2 B, *"keep 1,3,4"* (line 2 = ADR-0048 (a) item 3 REJECTED, *"we don't need lawyer for engineering work"*; withdrawal document OWED with the re-send; shared rule (iii) ⛔ read as narrowed — asked in the re-send), Trustee-ratified [`-606`](../../.decision-log.md#decision-2026-12-18-606).** **D3 (medium) — The note never told the Panel that ratifying ADR-0048 AMENDS two already-ratified ADRs (0010, 0036) by reference, corrects ADR-0010's "Item 6" citation, or changes the successor-attestation rule — yet `-604` item 1 says those amendments "take effect" and the adr-index says "in force from 2026-12-17".** Verified: `grep -n amend` on the note hits only E1's history of ADR-0036; ADR-0048's title and banner DO say it ("ADR-0010 and ADR-0036 amended by reference"), so the signed TEXT carries it; the QUESTION as put does not. Story PQ1 item 1 specified "incl. the fields it supplies for ADR-0010 / ADR-0036". Panel-gate: a change to what two ratified ADRs say is the Panel's, not the reviewer's. Options: (a) accept as signed — the ADR title is the disclosure; record that reading in a dated line; (b) send DR/KB a one-sentence plain-words addendum ("signing 0048 also adds these fields to the ratified 0010 and 0036; neither file is edited") and record the acknowledgement (cheap; bundle with D2(b) if that applies); (c) hold the two amendments out of force until acknowledged (adr-index "in force" lines reverted by a dated line). Recommend (b).
- [x] [Review][Decision] **RESOLVED 2026-12-18 -> the Panel's Item 3 A — dated `## Corrections (dated)` sections added at the bottom of ADR-0048–0051 (status, "the version sent", the register's status cells, ADR-0050's counts re-run: 234 / 85), Trustee-ratified [`-606`](../../.decision-log.md#decision-2026-12-18-606).** **D1 (medium) — Ratified ADR bodies contradict their own status; correct them how?** Verified: ADR-0049 body still opens "`drafted`, ⛔ ratified. ... changes ⛔ code"; ADR-0048 (and per the reviewers 0050/0051) carry "Nothing in this file is trustee-ratified", a register table whose status column reads "ADR-0048 `drafted`", "Go-live waits on the Panel ratifying this ADR", and a Changelog first row "under trustee review until the ... note is sent". The banner discloses it ("kept as written — including its own `drafted` wording"), but the register is the document that defines "frozen" (bar ADR AND ADR-0048 `ratified`) and its own status cells cannot show that. Also ADR-0050's console figures ("about 135 / about 75") do not reproduce: re-counted at review with `grep -o 'console\.[a-z]*'` over non-test `.ts`/`.tsx`: 234 call sites in `apps/jobs/src` and 85 in `apps/api/src` (the Auditor's different filter gave 214 / ~62; the story's original "~214 / ~58" was nearer than the ADR either way) — either way the ADR's figures are off. Options: (1) leave — the banner suffices (cost: a reader or parser of the register gets wrong state; the console figure stays wrong in ratified text); (2) an additive ERRATA row in each ADR's Changelog (body untouched) mapping each stale statement to today's state and carrying the measured console counts (cost: a ratified file is touched, additively — the ratification itself touched only header/banner/Changelog, so this is the same envelope; needs BigDev's say that Changelog-only errata do not re-open ratification); (3) a successor ADR (cost: heaviest, needs >=2 trustees again). Recommend (2).
- [x] [Review][Decision] **RESOLVED 2026-12-17 -> option (a) (BigDev: "D4 a, D5 a"), author-commit [`-605`](../../.decision-log.md#decision-2026-12-17-605) (`804f624a`); Row 72 / `14-7a` records applied alongside.** **D4 (medium) — Row 72 leg (g) / sprint row `14-7a` are narrower than ADR-0050's log contract, and `(g)` is what releases go-live.** Verified: ADR-0050 contract 1 has five sub-items (1.1 structured JSON from api AND jobs, no raw `console.*` in a deployed path; 1.2 request id bound to every line; 1.3 redaction list; 1.4 levels with a production default, a level change needs a code change; 1.5 lines land in the platform's log sink with per-class retention); (g) and `14-7a` name three (structured logs from api + jobs, a redaction list, request id bound). (g) can be MET and the deferral applied with 1.4 / 1.5 / the console ban unmet; 1.5 leans on a "platform's existing log sink" while ADR-0050's own Context says the managed stack is not built. Options: (a) widen (g) to "contract 1 items 1.1-1.5" (go-live then waits on the sink); (b) keep three and say in a dated Row 72 line that 1.4/1.5 are post-go-live obligations under ADR-0050 (cost: the ratified ADR says contract 1 is "before go-live" — a mismatch to reconcile by errata, see D1); (c) split (g) into (g1) the three + (g2) 1.4/1.5 with their own dates. `-604` acknowledged the deferral "applied once leg (g) is met", so the Panel's acknowledgement was given against the CURRENT wording of (g) — widening is safe, narrowing is not. Recommend (a) or (c).
- [x] [Review][Decision] **RESOLVED 2026-12-17 -> option (a) (BigDev: "D4 a, D5 a"), author-commit [`-605`](../../.decision-log.md#decision-2026-12-17-605) (`804f624a`); Row 72 / `14-7a` records applied alongside.** **D5 (medium) — Applying `infra/cloudflare/` (WAF, Bot Management, Logpush) is not on Row 72 and not on any go-live gate.** Verified: the Cloudflare Terraform is authored-but-not-applied (no state file, backend block or apply step; `enable_logpush` / `enable_bot_management` default false); ADR-0048 row (a) hands "Apply" to "the existing provisioning gate D1-1.13 — ⛔ a new obligation", which the roster (ADR-0010 closure notes) calls "a deploy-execution item, not a launch-gate-inventory decision gate"; story DL4 (a) said "Apply: before go-live" and the register dropped it. The note tells trustees the edge supplier is "already chosen and signed" and puts "authored, not applied" only under E3 ("for the record, not for the meeting"). Pre-dates this story (the Terraform was never applied), but this story is where "frozen / ratified" first reads as "done". Options: (a) add a Row 72 leg "(h) infra/cloudflare applied" before go-live (go-live waits on it; cost: one more leg, the Panel's acknowledgement then covers a leg it did not see — widening, safe); (b) leave it at D1-1.13 and add a dated sentence to Row 72 naming D1-1.13 as the tracker (cost: still no launch-gate row holds it); (c) leave as is, and defer. Recommend (a).

- [x] [Review][Patch] **APPLIED 2026-12-17 as dated annotations (existing text kept).** **P1 (low-medium) — Stale `drafted` / "asked" statuses outside the ADRs after `-604`: add dated "RATIFIED `-604`" annotation lines (annotate, not rewrite — the house convention).** Architecture: Gap-Analysis annotation ("closing roster Row 12 is asked of the Panel", ADR-0048 `drafted`), §4.6 pointer (ADR-0051 `drafted`), §5.6 pointer (ADR-0050 `drafted`); epics: Story 3.3a and 1.13 annotations (`drafted`), Story 14.7 block ("all `drafted`" — the dated RATIFIED line is below it, fine, but the others lack one); deferred-work: `CR-4.7-D11` / AR-64 / jsonb-limits lines; roster: Row 12 dated line ("Closed here ... asked"), Row 72 `closure_criteria` (a)-(e) "OPEN ... (`drafted`)" vs `current_status` "(a)-(f) MET" — a dated line, not an edit; the routing note's ⏳ block still says "Nothing is recorded here yet" while the RULED block sits above it — add a one-line pointer inside the ⏳ block (template says transcribe INTO it; the RULED block above is kept). [architecture.md; epics.md; deferred-work.md; inventory-roster.md Rows 12, 72; trustee-panel-routing-note-2026-12-17-14-7-capability-bar-adrs.md]
- [x] [Review][Patch] **APPLIED 2026-12-17 as dated annotations (existing text kept).** **P2 (low) — The story file's own records were not brought to the final state (AC10).** File List cites only `-603` / `82a58cba` (add `-604` `8c0f6f1f` and `dc761c4d`); Completion Notes "Numbers actually minted" omits `-604`; AC4 still expects "108 / 6 / 0 / 44 / 2" and AC5 / AC7 read "all OPEN / not sent" (v1.3 supersedes them in the Change Log only — add a dated "superseded by v1.3" pointer on each, not a rewrite); the Debug Log's console-count line (and the story's Found-facts "~214 / ~58") should state the MEASURED counts and say the ADR's "about 135 / about 75" did not reproduce. [story file]

- [x] [Review][Defer] **W1 — Post-launch deadlines and reversion triggers have no detector, owner, or consequence.** ADR-0050 / ADR-0049 dates (2027-06-30) can fall due before go-live (go-live is undated); (b)'s "REVIEW ... at which the author may re-date it" is unbounded and sits beside `-604`'s statement that ratified deadlines change by a new ADR; the registry's `deadBy` is a signal the quarterly audit reads, not enforced in code; after Row 72 is deferred, a fired reversion trigger blocks nothing and no one is named to flip the row; the note's "every open choice has a named deadline" is true only of some bars ((a) / (c) are "None", (e) is a trigger, the metric contract has no date). — deferred: design gap in ratified text, fixable only by a successor ADR / roster-review item; the sent note cannot be edited.
- [x] [Review][Defer] **W2 — Metric contract and AR-64's automatic rollback have no date, owner or reversion trigger.** ADR-0050: "with the managed stack's provisioning, ⛔ a new date here; AR-64's automatic rollback stays blocked on it"; Row 12 is closed and its note says AR-64 is "carried as risk in `deferred-work.md`, NOT absorbed". v1 goes live with no error-rate signal and no tripwire for that. — deferred: accepted by `-603`/`-604` as written; needs its own dated item.
- [x] [Review][Defer] **W3 — "frozen" and "MET" are undefined across amendment / supersession; the >=2-trustee acknowledgement is bound to ADR text as of 2026-12-17 with no re-check when (g) is applied.** A leg is MET when its bar ADR AND ADR-0048 are `ratified`; nothing says how it reads while an amending selection ADR is `drafted`, or after the bar ADR is `superseded` (outside "ratified"); rows (a) / (c) (deadline "None") never close, so "when every row is closed a successor may supersede" has no endpoint; if an ADR is amended or a deadline re-dated between now and (g), the deferral is applied under an acknowledgement of different text; (g) never landing leaves Row 72 `open` indefinitely (only go-live blocked). — deferred: an ADR-0048 successor / roster-review item.
- [x] [Review][Defer] **W4 — "RECEIVES personal data" (rule (iii)) has no threshold, and the platform log sink is outside it.** Contract 1.3 allows internal ids in logs; contract 4 sends "device class and last N user actions" (N undefined); Tier-3 fields and pseudonymous ids are not classified; Cloud Logging (contract 1.5) receives these logs but is "chosen in architecture", so no counsel / Panel step covers it; (c)'s row says "the shared rule below" without saying whether a hosted flag service receiving Pariwar context triggers (iii). — deferred: needs counsel + a Panel ruling when the first such vendor is proposed (the rule's own mechanism).
- [x] [Review][Defer] **W5 — ADR-0051's web trigger is only "a list that must render more than the 200-row server clamp"; bar property 1 is already unmet by shipped admin member-search.** CR-4.7-D11's re-trigger was "when result pages grow past the clamp OR a virtualization dependency is approved" — the ADR keeps only the first half; `HistoryTable` ("Not virtualized: 30 rows") and any web list with a different clamp are missed; the server clamp (`.max(200)`, `MAX_LIMIT = 200`) makes the stated trigger near-unreachable until the clamp itself moves; up to 200 plain rows already render. — deferred: ratified text; a web list change is the re-trigger.
- [x] [Review][Defer] **W6 — ADR-0048 rule (iii) says the no-Tier-1-PII-to-an-observability-vendor rule "RESTATES architecture §4.13; it is ⛔ a new rule"; §4.13's text is "never log Tier 1 PII fields (per §2.7)".** "Never reaches a vendor" also covers traces and crash reports and is stronger than a logging rule. — deferred: low; ratified wording, note in the successor.

> **Dismissed (5):** E4's "Terraform never applied" inferred from an absent state file (the line is labelled a FINDING and the infra README's "authored-but-not-applied" is the positive evidence; D5 carries the substance); "DigiLocker ... in use" wording (a description of the built provider, not a go-live claim); the "Q1 A, Q2 A" -> Items 1 / 2 mapping as an inference (disclosed in `-604` "How much to trust"; the note has exactly two items in that order); `ratified` on ADR-0050 / ADR-0051 although they select no vendor (DL7 declined a new status; the "Selected:" line carries it and the register says so); Item 1 bundling "sign off" with "accept go-live with open choices" (the ruling "A" covered both, the note's option cost is stated, no harm shown — the template's mixed-question rule is a note-shape point for the NEXT note).

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-17 | 1.0 | Created by `bmad-create-story 14.7` at `819a757a` in its own worktree: two read-only research passes (code + architecture; governance), load-bearing claims re-checked by hand. Found: (a)/(c) already ratified selections; (b) has ⛔ ADR and its swap is ⛔ live; (d) only tracing/crash open, and nothing of §5.6 built; (e) native decided, web open; three of the five are ⛔ in AR-69; SCP Item 6 mis-cited (Item 10); ⛔ standing monthly Panel meeting on record; Row 12 stale. DL1–DL9 PROPOSED; PQ1 sign-off note planned (NON-BLOCKING). Status ready-for-dev. |
| 2026-12-17 | 1.1 | Validated by `bmad-create-story validate 14.7` at the same pin (`819a757a` = `origin/main`, ancestor): two read-only verifiers (code; governance) + author pass, top findings spot-checked. ⚠ v1.0 row above kept verbatim; its "(b) … its swap is ⛔ live" holds, its implied "request id ⛔ on log lines" (G7) did not. CORRECTED: G4 (the re-export is types + no-op; Terraform unapplied — evidence named); G6 (`fixtureKycProvider` is a registered src builder); G7 (request id ⛔ BOUND to the logger but on five hand-written error lines; `apps/jobs` has ⛔ logger; Logpush gated off); G8 (RN FlatList used in 3 files, ⛔ ~17; clamp evidence; CR-4.7-D11 full re-trigger); G3 (+ Story 1.13 and ADR-0010 carry the same "Item 6"); G11 (meeting format is an open ADR slot); G12 (ratified in batches); G13/G14 (rubric's ≥2-trustee deferral; `-500` reading named); G15 (`-591` ⛔ the 14.4 allowlist). RE-RANKED: DL1 ⭐ → a register ADR `<ADR-R>` (v1.0's KT-pack register = option D, against KT invariants 1/7 + §5 re-sign); DL3 legs (a)/(c) ⛔ MET at creation; DL4 (b) a review date, retirement the Panel's; DL4 (d) ⭐ → log contract only before go-live (v1.0's ⭐ = C: crash reporting would put a vendor choice, counsel and a Panel disclosure ruling on the go-live path). PQ1 item 1 now covers `<ADR-R>` and is the rubric's ≥2-trustee instrument. AC1/2/4/5/6/8/9/10, Tasks 0–3/6, TR2–TR4b, scope and references updated; Task 0.2b (amend to answers) added. ADR placeholders 0048–0051; adr-index target 160 = 108/6/0/44/2. Status stays ready-for-dev. |
| 2026-12-17 | 1.2 | Built by `bmad-dev-story 14.7` (pin `819a757a`, unmoved): `-603` (first, alone) → four `drafted` ADRs 0048–0051 + adr-index in one commit (158 → 160) → roster Row 72 (legs (a)–(g) open) + Row 12 dated line → `14-7a-observability-log-contract` minted → dated annotations (epics, architecture, deferred-work) → PQ1 written, ⛔ sent. ⛔ Code; ratified ADRs untouched; lint / microcopy / DLT / PII gates green. Status review. |
| 2026-12-17 | 1.3 | PQ1 sent (`9c141426`) and RULED: `-604` (Trustee-ratified, DR + KB, relayed *"Q1 A, Q2 A"*) — ADR-0048–0051 `ratified`, vendors open; Row 72 (a)–(f) MET, (g) open; Row 12 closed. Records only; Status stays review. |
| 2026-12-17 | 1.4 | Code review (`bmad-code-review 14.7`, three layers, read-only): 5 decision-needed, 2 patch, 6 defer (14.7-CR1-W1..W6), 5 dismissed. D4 A + D5 A answered and recorded as `-605` (`804f624a`): Row 72 (g) widened to all five sub-items of ADR-0050 contract 1, (h) `infra/cloudflare/` applied added. D1 / D2 / D3 — the Panel's — written as `trustee-panel-routing-note-2026-12-17-14-7-review-corrections.md`, SENT (`1fd20e7c`), not ruled. P1 / P2 applied as dated annotations (stale `drafted` / "asked" pointers; this file's File List, minted numbers, AC pointer, console counts). Status stays review. |
| 2026-12-18 | 1.5 | D1 / D2 / D3 RULED by the Panel — `-606` (Trustee-ratified, DR + KB, relayed; committed alone as `700cebfa`): Q1 B — `-604` item 1 superseded, ADR-0048–0051 `ratified` → `under-trustee-review` (banner + header + Changelog row each), adr-index 4 rows + breakdown (`under-trustee-review` 0→4, `ratified` 48→44, total 160), roster Row 72 (a)–(f) OPEN again and the deferral acknowledgement gone; Row 12 stays closed. Q2 B *"keep 1,3,4"* — ADR-0048 (a) item 3 rejected (*"we don't need lawyer for engineering work"*), withdrawal document owed; shared rule (iii) ⛔ read as narrowed. Q3 A — `## Corrections (dated)` at the bottom of the four ADRs (console counts re-run 234 / 85). Both notes' ⏳ blocks filled (insertion). OWED: the plain-words re-send note. Status stays review. |
| 2026-12-18 | 1.6 | Re-send note WRITTEN, NOT sent (`-606` items 1–2): `trustee-panel-routing-note-2026-12-18-14-7-resend-four-documents.md` — the four documents in plain words (one shared rule, a five-area table, lines kept / removed, going live with open choices), Q1 the lawyer for a website-protection replacement (FOUND while writing: line 2 repeated the Panel's own `-034` item 5 *"ADR-NNNN-Cloudflare-pivot … counsel-co-signed"* and `-057`'s new-sub-processor clause — so A keep / B drop, superseding those for that company only / C decide each time), Q2 sign the four again, Q3 sign Annex 1 (the line-2 withdrawal, wording per Q1). No stop-sign glyph above its EVIDENCE line. Status stays review. |
| 2026-12-18 | 1.7 | Re-send note SENT by BigDev (*"note sent"*; channel, time, attachments and sent text NOT recorded) — SENT line in its header, body unedited. Q1–Q3 OPEN until the Panel rules; ADR-0048–0051 stay `under-trustee-review`; Row 72 (a)–(h) open. Status stays review. |
| 2026-12-18 | 1.8 | Re-send RULED — `-607` (Trustee-ratified, DR + KB, relayed *"Q1 A, Q2 A, Q3 A"*; committed alone `93b5f6cd`): ADR-0048–0051 `under-trustee-review` → `ratified` (banner, header, Changelog row, dated Corrections line; ADR-0048's also records (a) item 3 WITHDRAWN by Annex 1); adr-index 4 rows + ADR-0010 / ADR-0036 pointers + breakdown (`under-trustee-review` 4→0, `ratified` 44→48, total 160; the `-606` note moved below the `-604` note into date order, text unchanged); roster Row 72 (a)–(f) MET again, `-607` item 2 the deferral acknowledgement, (g) (h) open; dated pointers in architecture / epics / deferred-work; the re-send note's ✅ block. Status stays review (marked done at landing). |
| 2026-12-18 | 1.9 | Code review ROUND 2 (`bmad-code-review 14.7`, whole branch `main...6e6d6ffe`, three layers, read-only): 2 decision-needed — D6 1 + D7 1 → `-608` (author-commit, committed ALONE `b504afbe`): Row 72 (h) widened to the edge actually protecting (applied, WAF / Turnstile enforcing, edge-only ingress `D2-1.13`), (g)'s evidence named (production-sink lines, retention set); 10 patch (P3–P12) applied as dated annotations; 4 defer (`14.7-CR2-W1..W4`); 8 dismissed. ⚠ The plain-words corrections note (`5c07d8ac`, ledger `2026-12-17x`) had no Change Log row; recorded here. The PATCH diff was reviewed before commit (one read-only reviewer): 10 findings, all fixed in the same commit. Status stays review (marked done at landing). |
| 2026-12-18 | 1.10 | **LANDED on `main` by fast-forward** — PR #403, `819a757a..a0f1349b`, fast-forward, 21 commits, SHAs unchanged; merged 2026-12-18 08:08:23Z (13:38 IST) by `ulanzi1`; `ci.yml` on the PR tip: run `50250060461`, 43/43 on attempt 1; `main` run `50254036388` on the landed tip: 43/43 on attempt 1; `code-escrow-mirror` red on that push (run `50254036366`), as on every push to `main`; `scripts/land.sh 403` run by the session on BigDev's instruction (*"push and open the PR, land when CI is green"*), after a dry run of all five checks. Records only (⛔ code). Row `14-7` review → done; Status done. Still open after landing: Row 72 legs (g) (`14-7a-observability-log-contract`, `backlog`) and (h) (`D1-1.13` + `D2-1.13`) — go-live waits on both; `14.7-CR1-W1..W6`, `14.7-CR2-W1..W4`. Merge ≠ go-live. |
