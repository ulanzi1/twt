# ADR-0051: List virtualization capability bar — native decided and built (FlashList / FlatList per architecture §4.6); the web library is open until the first admin or public list must render more than the 200-row server clamp

> **Status:** ratified
> **Date:** 2026-12-17 (date entered current status; drafted and ratified the same day)
> **Author:** BigDev (Solo Builder). Drafted by the session under Story 14.7, on BigDev's build decisions recorded in `.decision-log.md` Decision `2026-12-17-603` (author-commit).
> **Ratifying trustees:** Dhiraj Rahul (Trustee 1) + Kalpana Bharti (Trustee 2) — **relayed by BigDev, 2026-12-17**: *"by DR and KB"*, *"Q1 A, Q2 A"* (the Panel note `trustee-panel-routing-note-2026-12-17-14-7-capability-bar-adrs.md`, Item 1 option A, *"Sign off all four as written …"*). ⚠ The initials DR + KB are expanded by this log's convention. ⛔ No consent sheet was written; the evidence is the relay, recorded as given. Logged in `.decision-log.md` Decision `2026-12-17-604`.
> **Supersedes:** —
> **Superseded by:** —

> ✅ **RATIFIED 2026-12-17** (Decision `2026-12-17-604`, relayed). The text below is the version sent to the Panel (`b1cf758d`) and is kept as written — including its own `drafted` / ⛔-ratified wording, which described it at drafting; this banner and the header are the only changes. ⛔ Web library chosen.

> ⚠ **`drafted`, ⛔ ratified.** This ADR fills the adr-index slot `ADR-NNNN-list-virtualization-per-surface`. ⛔ Web
> library is chosen and ⛔ dependency is added. Bar (e) of the register
> [ADR-0048](ADR-0048-ar-69-capability-bar-register.md).

## Context

Architecture §4.6 (*"List virtualization — platform requirement"*): *"Every list whose row count can exceed the
visible viewport uses virtualization."* Native: FlatList tuned below a threshold, FlashList above it (the Shradhanjali
contributor scroll is the canonical case); the threshold comes from the P0-5 native-stack validation. *"On web:
TanStack Virtual or react-virtuoso — chosen in an ADR. Architectural commitment is the property (no list renders the
full set into the DOM/native view); library choice is implementation."* UX-DR80: long lists *"render without jank on
target devices via virtualization"*, with 10k mobile / 50k desktop virtualization contracts. The freeze table's Fluid
A row: *"UX-DR80 platform requirement frozen; library open"*.

### Capability bars are vendor-neutral

**Capability bars are acceptance criteria for future ADRs and are intentionally vendor-neutral.** Named libraries
appear only under **Alternatives considered**.

### Current v1 implementation status

At `819a757a` (re-grepped 2026-12-17):

- **Native — DECIDED (§4.6) and BUILT.** `@shopify/flash-list ^2.0.2` (`apps/mobile/package.json`) is used by five
  non-test components: `app/(life-events)/known-people-find.tsx`, `components/contributor-list/PoolContributorList.tsx`,
  `components/drive-list/MemberDriveList.tsx`, `components/shradhanjali/ShradhanjaliSahyogVivran.tsx`,
  `components/workplace/WorkplacePicker.tsx`. React Native `FlatList` is used in three: `app/(helpdesk)/index.tsx`,
  `app/(polls)/index.tsx`, `components/yogdaan-bahi/YogdaanBahi.tsx`.
- **Web — OPEN.** ⛔ virtualization library in `apps/admin` or `apps/public`. Admin member-search
  (`apps/admin/src/modules/member-status/MemberSearchResults.tsx`) is ⛔ virtualized and is bounded by a real server
  clamp — the contract's `.max(200)` (`packages/contracts/src/members/validity.ts`) and the domain's `MAX_LIMIT = 200`
  (`packages/domain/src/member/search-read.ts`); deferred-work `CR-4.7-D11`. The audit-integrity `HistoryTable.tsx`
  records *"Not virtualized: 30 rows"*.
- **The fps figures are a MEASUREMENT, ⛔ a budget.** The 60 fps target / 30 fps minimum is the UX specification's P5
  native-stack-validation criterion (*"Shradhanjali contributor scroll at 200+ entries … on the older entry-level
  Android device"*); its cells in `docs/native-stack-validation/measurement-template.md` are still
  `_PENDING-MEASUREMENT_`. ⛔ fps assertion exists in code or CI. `friction-budget.yaml` measures bytes only
  (`critical_render_path_ms` deferred).
- §4.6 states ⛔ accessibility requirement for lists.

### Decision deadline

**Web:** the first admin or public list that must render more than the 200-row server clamp — `CR-4.7-D11`'s
re-trigger, *"when result pages grow past the clamp or a virtualization dependency is approved"*. ⛔ date.
**Native:** ⛔ open (§4.6). Its fps MEASUREMENT stays P5's (native-stack validation), ⛔ this ADR's.

## Decision

**Native list virtualization is decided by architecture §4.6 and built. The web library is ⛔ chosen; whichever is
chosen later must meet the bar below, demonstrated against shipped code.**

### Capability bar

1. **The §4.6 property.** ⛔ list renders its full row set into the DOM or native view; the rendered row count is
   bounded by the viewport plus a fixed overscan.
2. **Size.** UX-DR80's contracts — 10k rows on mobile, 50k on desktop — scroll without jank on the target devices.
3. **Frame rate, as P5 measures it.** 60 fps target / 30 fps minimum at 200+ entries on the entry-level Android device
   — a measurement criterion, ⛔ asserted as met by this ADR.
4. **Accessibility.** Keyboard navigation and focus retention across recycled rows; a screen reader announces the
   row's position and the list's size; TalkBack / VoiceOver reading order is unchanged by recycling; any limit on
   find-in-page is disclosed on the surface.
5. **Server-rendering safe** for `apps/public` (renders a meaningful first page without client JavaScript errors).
6. **Bundle cost inside `friction-budget.yaml`.** Adding the library keeps every budgeted bundle inside its ceiling.

**Selected:** native — FlashList above the §4.6 threshold, tuned FlatList below it (architecture §4.6, ⛔ re-decided
here); web — ⛔ chosen.

## Alternatives considered

- **TanStack Virtual** (web) — **Deferred**: headless; meets the property; chosen only when the deadline fires, under
  ADR-0048's shared rule.
- **react-virtuoso** (web) — **Deferred**, same reason.
- **Pagination instead of virtualization on web** — Kept as today's mechanism while every admin list is clamped at 200
  rows; it is ⛔ a substitute once a list must show more.

## Consequences

- **Operational** — None until the deadline fires.
- **Security** — A client-side library receives ⛔ member data beyond what the page already holds; clause (iii) of
  ADR-0048's shared rule does ⛔ apply.
- **Performance** — Native already virtualizes; web lists stay bounded by the server clamp.
- **Cost** — A new web dependency spends bundle budget (property 6).
- **Failure modes accepted** — Until a web library lands, an admin list that grows past the clamp must paginate.

### Pivot / migration path

Admin lists isolate the row component and the selection contract from the list body (`CR-4.7-D11` records this), so
the body can be swapped for a virtualized renderer without touching rows or callers. A selection ADR amends this one
by its own text; changing library later supersedes that selection ADR.

### Trustee attestation for the eventual selection

ADR-0048's shared rule — clauses (i), (ii) and (iv): demonstrated against shipped code, ratified by ≥2 trustees,
amending this ADR by its own text. Clause (iii) does ⛔ apply unless a candidate sends data off the device.

## References

- [Source: architecture.md §4.6 (list virtualization — platform requirement); §5.15]
- [Source: epics.md, UX-DR80; "Architectural Freeze Boundaries" Fluid A; Story 14.7]
- [Source: `_bmad-output/planning-artifacts/ux-design-specification.md` — P5 list performance]
- [Source: `docs/native-stack-validation/measurement-template.md` — the P5 cells]
- [Source: `_bmad-output/implementation-artifacts/deferred-work.md` — `CR-4.7-D11`]
- [Source: `.decision-log.md`, Decision `2026-12-17-603`]
- [ADR-0048](ADR-0048-ar-69-capability-bar-register.md) — the register
- Code: `apps/mobile/package.json`; `apps/admin/src/modules/member-status/MemberSearchResults.tsx`; `packages/contracts/src/members/validity.ts`; `packages/domain/src/member/search-read.ts`; `friction-budget.yaml`
- [Source: `docs/knowledge-transfer/adr-index.md`] — slot `ADR-NNNN-list-virtualization-per-surface` (filled)
- Memory: [[feedback_architecture_vs_adr_boundary]] — discipline anchor

---

## Changelog

| Date | Status flip | Author | Notes |
|---|---|---|---|
| 2026-12-17 | (initial draft) | BigDev (Solo Builder) | Authored under Story 14.7, Decision `2026-12-17-603` (author-commit). ⛔ Ratified. |
| 2026-12-17 | drafted → ratified | DR + KB (Dhiraj Rahul + Kalpana Bharti), relayed by BigDev | **Ratified.** The Panel note `trustee-panel-routing-note-2026-12-17-14-7-capability-bar-adrs.md` (sent 2026-12-17) answered Item 1 **A** — *"Sign off all four as written, and accept that the app may go live with the open choices still open, each tracked to its deadline on the launch checklist"*. `.decision-log.md` Decision `2026-12-17-604`. Body kept as written; ⛔ vendor chosen. |
