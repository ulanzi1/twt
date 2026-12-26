// Barrel for the member-lifecycle module — Story 3.1.
// Re-exported from @twt/domain as the `member` namespace (see ../index.ts) so
// consumers call `member.getMemberStateAt(...)` / `member.projectMemberState(...)` /
// `member.getMemberAccountOverlay(...)`. Mirrors the `consent/` module shape.

export * from './state.js';
export * from './events.js';
export * from './project.js';
export * from './read.js';
// Story 4.7 — the AR-65 admin member-search compound read model: the projector-exclusive projection
// refresh (search-projection.ts) + the scope-respecting search/read accessor (search-read.ts).
export * from './search-projection.js';
export * from './search-read.js';
// Story 3.19 — THE membership year (anchor, anniversaries, paid-through fold) + its as-of reader (`-585`, `-587`, `-588`).
export * from './membership-year.js';
// Story 3.17a — when a grace ENDS (recorded on `member.grace_entered`), the one definition the tick and the status read share.
export * from './renewal-grace.js';
// Story 6.39c — had the membership LAPSED on the day the person died? The claim's membership check asks; the renewal rules answer.
export * from './lapse-at-death.js';
// Story 14.6 — the FR-100 Vyawastha Shulk back-prove: the ONE reader + the ONE fold, as of a settled past instant, with a proof (`-601`). DARK.
export * from './vyawastha-shulk-back-prove.js';
// Story 3.8 — the canonical vyawastha_shulk renewal-status read (the FR-12A surface) + pure derive seam.
export * from './renewal-read.js';
// Story 3.8 — the renewal-lifecycle scheduler tick (the FIRST emitter of grace transitions + reminders).
export * from './renewal-scheduler.js';
// Story 3.6a — the signup flow's member_identities writer (insertMemberIdentity + duplicate guard).
export * from './identity-write.js';
// Story 3.6b — the registry-backed lock-in-policy resolver + the snapshot-column writer (lock-in.ts)
// and the 5-condition lock-in entry gate (lock-in-gate.ts; AC2).
export * from './lock-in.js';
export * from './lock-in-gate.js';
// Story 3.14 — the lock-in expiry tick (the first emitter of `member.lock_in_expired`; `apps/jobs` calls it).
export * from './lock-in-expiry.js';
// Story 3.18 — the step a person who has not joined stopped at (ONE rule over the gate's one read; DL2).
export * from './joining-next-step.js';
export * from './overlay.js';
// Story 6.35 — the member's chosen app language (the ONE writer, behind PUT /api/v1/member/language) + its read.
export * from './preferred-locale.js';
// Story 3.9 — Life Events address + posting history accessors (append-only write + latest read).
export * from './address.js';
export * from './posting.js';
// Story 3.20 — a member's designation: the rule (free text, normalised), the append-only write and the reads (DL2 A).
export * from './designation.js';
// Story 13.7 — a member's invite link: the ONE opaque code, created on first use for a member who has one to give (QE5 A, QE11 A).
export * from './invite-link.js';
// Story 6.36a — where each member works: the list reads, the *"isn't listed"* request writer, the posting history.
export * from './workplace.js';
// Story 11a.3 — the PUBLIC Member Directory roster read (the FIRST directory read in the repo:
// listMemberIdsForPariwar / listMemberStatesForPariwar are unbounded whole-Pariwar sets, and
// getMemberPostingLatest is per-member — none of them is a directory read).
export * from './directory-read.js';
// Code review, Story 11a.3 (2026-08-21, D3) — the per-Pariwar directory-publication kill switch.
export * from './directory-publication.js';
// Story 10.26 — the personal-event assertion: the write + the as-of existential reads (no table).
export * from './personal-event.js';
// Story 3.10 — voluntary-withdrawal record write + in-scope read (the rejoin-lock read is folded into
// the signup repo's cross-tenant resolveMembersByMobile, NOT here).
export * from './withdrawal.js';
// Story 6.36b — PEOPLE WHO KNOW ME: contact matching (positions only), the named-people writers and lists, the counters,
// the ONE matching / asking eligibility predicate, the erasure arm and the export reads.
export * from './known-people.js';
// Story 6.36c — keeping the lists full: the Super Admin's list, the Pariwar Admin's queue and suggestion, the member's
// answer (through the ONE posting writer), the people-who-know-me campaigns, and the home prompts (ONE read).
export * from './workplace-admin.js';
export * from './known-people-campaigns.js';
export * from './known-people-prompts.js';
// Story 3.12 — RTBF field-level anonymization core (the inverse of data-export/assemble.ts) + the
// display-time member-name resolver seam that renders "an anonymous member" for anonymized members.
export * from './anonymize.js';
// Story 10.21 — the ONE RTBF legality predicate, shared by both erasure callers so they cannot diverge.
export * from './rtbf-legality.js';
// Story 3.13 — staff check a typed-in identity in life: the writer (death lock FIRST), the DL4 eligibility rule, the
// queue and the detail (ciphertext as stored). Transport-free.
export * from './identity-validation.js';
export * from './display-name.js';
export * from './errors.js';
// Story 13.3d — "is this number a member's?" (any membership, any state, any Pariwar — `-571` Q1 A): ONE predicate for the API's officer
// routes and the jobs number-overlap check.
export * from './number-held.js';
// Story 10.10 — member moderation (suspend / terminate / restore). A NESTED namespace
// (`member.moderation.*`), not a flat re-export: it is a SECOND, orthogonal event-derived state
// machine on the member's own stream (Decision 1), and keeping it namespaced makes that separation
// visible at every call site — `member.getMemberStateAt` (lifecycle) vs
// `member.moderation.getMemberModerationOverlay` (overlay) can never be mistaken for each other.
export * as moderation from './moderation/index.js';
// Story 10.23 — restoration discipline (the §3.1 R7 lock-in). NESTED for the same reason moderation
// is, and the namespacing carries extra weight here: this is the THIRD member-scoped clock in the
// codebase, alongside the lifecycle machine and the JOINING lock-in (`member.lock-in.ts`). Those two
// discipline clocks are INDEPENDENT and run CONCURRENTLY (Decision `2026-08-06-079` — "one clock
// never absorbs the other"), so `member.getLockInStatus` (joining) and
// `member.restorationDiscipline.getMemberRestorationDiscipline` (restoration) reading identically at
// a call site would be the first step toward subsuming one into the other.
export * as restorationDiscipline from './restoration-discipline/index.js';
