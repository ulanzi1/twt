// Barrel for the member-geo module — Story 1.19.
//
// Re-exported from @twt/domain as the `memberGeo` namespace (see ../index.ts) so consumers call
// `memberGeo.resolveMemberGeoNode(...)` / `memberGeo.districtsBeneathState(...)`.
//
// ── ⛔ WHY THIS ROOT IS **NOT** ON `governance_boundary.yaml`'s PROHIBITED LIST ─────────────────
// `packages/domain/src/geo-tree` IS listed (prohibition (d) — *"the resolver's answers ARE
// authorization decisions"*), and `packages/domain/src/rbac` is listed too. This module is
// DELIBERATELY NOT admitted, and the non-admission is RECORDED rather than left to a passing scan
// (Decision `2026-08-13-103`, D1):
//
//   A member-attribution read is **not an authorization decision today**. It answers *"which
//   audience is this member in"*, which no permission check consults. Folding it under a
//   prohibition it does not earn would make the prohibition MEAN LESS, not more.
//
// ⚠ *A green scan over an UNLISTED root proves the root is unlisted, not that the behaviour is
// admissible* — the gate's own README (`:169-174`), and the exact lesson Story 1.18's AC7 paid for.
// Which is why the answer is written down in BOTH directions.
//
// ── ⭐ THE RE-TRIGGER — STANDING, AND MECHANIZED ELSEWHERE ──────────────────────────────────────
// **The first authorization or routing consumer of `resolveMemberGeoNode` requires reassessment.**
// At that moment a flag that could weaken this read becomes a config-shaped privilege switch, and
// this root must be admitted. The named triggers are recorded in their OWN `epics.md` sections,
// because a marker pointing at a story whose text never mentions the obligation is how an inherited
// deferral goes unnoticed:
//   · ✅ **Story 6.17 — EVALUATED 2026-08-13; DID NOT FIRE. Discharged, not pending.** ⛔ The bullet
//     is kept rather than deleted: a deleted trigger is indistinguishable from a forgotten one.
//     6.17's AC1 offered a genuine either/or, and it resolved to the COLUMN arm (Decision
//     `2026-08-13-104`, D1) — `claim_ground_inspections` gained a `block text` supplied at schedule
//     time. The derive-via-1.19 arm was closed on evidence, not preference: `liftDistrictThroughTree`
//     types `block` PERMANENTLY absent (`no-member-attribute` — ancestry walks UP, block sits BELOW
//     district), no member block attribute exists at any layer, and even if one did it would be the
//     WRONG VALUE, because an inspection's jurisdiction is the SITE's and not the member's. ⇒ the
//     story creates NO authorization consumer of `resolveMemberGeoNode`, the obligation does not
//     bind, and this root stays off the prohibited list. ⛔ Note what a green `governance-boundary`
//     run proved about that: nothing. The root is unlisted, so the scan was always going to pass —
//     which is exactly why the non-firing is written HERE and in the decision log instead.
//   · ✅ **Story 10.15 — EVALUATED 2026-08-17; DID NOT FIRE. Discharged, not pending.** ⛔ The
//     bullet is kept rather than deleted, for the same reason 6.17's is: a deleted trigger is
//     indistinguishable from a forgotten one. 10.15 consumes `resolveMemberGeoNode` twice — the
//     member survey READ (`surveys/read.ts` `listOpenSurveysForMember`, gone with Story 7.22) and the publish FAN-OUT
//     (`surveys/read.ts` `resolveSurveyAudienceMemberIds`, via the pure `liftDistrictThroughTree`) —
//     so the trigger genuinely had to be evaluated rather than assumed inapplicable.
//     It does not fire, and the reason is the one this file's own header states (`:10-14`): a
//     member-attribution read is **not an authorization decision**. It answers *"which audience is
//     this member in"*, which no permission check consults. A survey audience is the SAME CLASS OF
//     CONSUMER as the 10.9 banner audience: it selects who is SHOWN something and who is NOTIFIED;
//     it grants nothing, gates no permission check, and cannot widen anyone's authority. The survey
//     admin gate is `survey.manage` at `dimension: 'pariwar'`, checked against `scopeTx.pariwarId`
//     with no geo involved at all — the geo read and the authorization decision never meet.
//     ⇒ the story creates NO authorization consumer, the obligation does not bind, and this root
//     stays off the prohibited list. ⛔ Note what a green `governance-boundary` run proved about
//     that: nothing. The root is unlisted, so the scan was always going to pass — which is exactly
//     why the non-firing is written HERE rather than inferred from a passing gate.
//   · ✅ **Story 12.3 — EVALUATED 2026-12-01; DID NOT FIRE. Discharged, not pending** (Decision `2026-12-01-538` QE26; BigDev:
//     "QE26 agree"). ⛔ The bullet is kept for the same reason as the two above. 12.3 consumes `resolveMemberGeoNode` twice, both
//     through `marketplace/shelf.ts` `loadMemberAudienceContext`: the member's offer SHELF (who is SHOWN a partner offer — the 10.9 /
//     10.15 class of consumer) and the C9 RE-CHECK before every act (the interest form, the submit, the partner's page, the counts),
//     which REFUSES an act on the member's geo — so it had to be evaluated, not assumed. It does not fire. The AUTHORIZATION limb: a
//     partner offer is not something the Trust owes (`-429` A7); the refusal grants nothing, no permission check consults it, and the
//     routes are authorized by the member session alone — the geo read and the authorization decision never meet. The ROUTING limb:
//     the re-check decides whether the member's OWN act (sending their details to a partner they chose) is open to them by audience;
//     no case, queue or staff assignment follows the member's district — it is not a routing of work by geo. ⇒ no authorization or
//     routing consumer, the obligation does not bind, this root stays off the prohibited list. ⛔ A green `governance-boundary` run
//     proves nothing about that (the root is unlisted) — which is why the non-firing is written HERE. ⚠ 12.3 does ⛔ discharge
//     Story 10.4's trigger below (`-538` QE26; code review 2026-12-01): it stays the sole standing trigger.
//   · ⭐ **Story 10.4** — `helpdesk_tickets.member_scope_context` geo enrichment. **THE SOLE
//     STANDING TRIGGER.** ⛔ Do not read any of the three discharges above (6.17, 10.15, 12.3) as discharging this one.

// The primitive, its pure half, and the audience-selection district-set read.
export * from './resolve.js';
// The typed-absence contract (a LEAF module — see its header on the import-cycle trap).
export * from './types.js';
