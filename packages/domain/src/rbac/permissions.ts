// Permission-key type + versioned catalog — Story 1.8 substrate (AC-1).
//
// KEY-FORMAT RECONCILIATION. Permission keys follow the `<resource>.<action>`
// convention — `claim.approve`, `member.suspend`, `pariwar.provision`,
// `audit.export`, `audit.verify`. This is the canonical form per architecture
// §2.6 L1479 and EVERY concrete key in the artifacts. It RECONCILES the epic's
// literal `verb.resource` wording (epics.md L1127), which is backwards relative
// to all grounded examples — the epic's token-ORDER is the error; the concept (a
// verb acting on a resource) is preserved. Ratified in ADR-0008 +
// Decision 2026-06-11-044 + a correct-course note against epics.md L1127.
//
// ⚠ DO NOT confuse permission keys (imperative verb — what a role MAY do) with
// EVENT names (past-tense — what HAPPENED: `claim.approved`, `member.suspended`,
// `alert.published`, `niyamavali.amended`). Event names are `packages/events`
// territory (the eventsLog.event_type column); permission keys live here.
//
// The catalog is VERSIONED and APPEND-ONLY / extensible, with one exception: a key may be
// REMOVED by a recorded decision. Story 11b.18 did it once (`2026-12-28-702`); that is not a
// general permission to remove keys. Most resources' endpoints
// land in later epics (claims keys at Epic 6, members at Epic 3, pools at Epic 7,
// audit at 1.10/1.11) — the catalog grows per-epic; it is NOT exhaustive at 1.8.
// Seed EXACTLY the keys the artifacts reference; do NOT manufacture keys for
// resources whose endpoints don't exist (that would create dead/wrong keys
// downstream code must reconcile).

import type { Brand } from '../ids/index.js';

/**
 * A validated permission key of the canonical `<resource>.<action>` shape:
 * lowercase, exactly one dot, `[a-z_]+` on each side. Branded (compile-time
 * phantom property, mirroring `packages/domain/src/ids/`) so a raw string can
 * never be silently passed where a validated `PermissionKey` is expected. At
 * runtime a `PermissionKey` IS a plain string.
 */
export type PermissionKey = Brand<'PermissionKey'>;

/**
 * The canonical `<resource>.<action>` matcher: lowercase letters/DIGITS/underscores,
 * a single dot, no leading/trailing/double dots. Mirrors the `_common/errors.ts`
 * `<domain>.<action>` namespacing convention and the contracts-layer regex
 * (packages/contracts/src/rbac/permissions.ts) — keep the two in lockstep.
 *
 * ⚠ Story 6.14 WIDENED this to allow DIGITS (`[a-z0-9_]`, was `[a-z_]`). The R9
 * panel-voting key `claim.r9_vote` (D-B/AC6) carries a rule number (`r9`) that the
 * original letters-only pattern rejected — the FIRST permission key to reference a
 * numbered niyamavali rule. Digits were always legal in the ADJACENT vocabularies
 * (reason codes like `r9_special_case`, clause ids like `niy.special-death.r9`), so
 * this closes an accidental gap rather than loosening a deliberate constraint. Case,
 * the single-dot shape, and the no-leading/trailing/double-dot rules are unchanged.
 */
export const PERMISSION_KEY_REGEX = /^[a-z0-9_]+\.[a-z0-9_]+$/;

/** Thrown when the permission-key smart constructor receives a malformed string. */
export class InvalidPermissionKeyError extends Error {
  public readonly name = 'InvalidPermissionKeyError';
  public constructor(public readonly received: string) {
    super(
      `[rbac] permission key must match <resource>.<action> ` +
        `(${PERMISSION_KEY_REGEX.source}); received ${JSON.stringify(received)}`,
    );
  }
}

/**
 * Smart constructor: validates the `<resource>.<action>` shape and returns a
 * branded `PermissionKey`, throwing `InvalidPermissionKeyError` on failure
 * (mirrors `uuidBrand` / `InvalidBrandedIdError` in `ids/index.ts`). Membership
 * in `PERMISSION_CATALOG` is a SEPARATE check (`isCatalogKey`) — this validates
 * shape only, so downstream stories can construct their own keys before adding
 * them to the catalog.
 */
export function permissionKey(value: string): PermissionKey {
  if (!PERMISSION_KEY_REGEX.test(value)) {
    throw new InvalidPermissionKeyError(value);
  }
  return value as PermissionKey;
}

/**
 * Catalog version. Bumped when keys are added/removed (append-only in practice —
 * the catalog grows per-epic; one key was ever removed, by a recorded decision, at Story 11b.18). Downstream consumers may pin/assert a minimum.
 * Bumped 1 → 2 at Story 2.6 (added `tc.publish` + `tc.approve`).
 * Bumped 2 → 3 at Story 4.6 (added `member.view_validity` — the FR-12A Member
 * Validity read key; the reuse-check confirmed no existing `member.*` key signals a
 * READ: `member.suspend`/`member.moderate` are both WRITE actions).
 * Bumped 3 → 4 at Story 4.8 code review (added `validity.invalidate_cache` — the
 * emergency "invalidate all" action is a WRITE distinct from the READ-only
 * `member.view_validity` it was provisionally gated on; reusing a read key for a
 * tenant-wide mutating action let any validity-reading role trigger it).
 * Bumped 4 → 5 at Story 5.3 (added `pariwar.configure_channels` — the FR-72
 * per-Pariwar WhatsApp Business config write, a PARIWAR-WIDE config action gating
 * the WA config/template admin endpoints; granted to `pariwar_admin` (+ super_admin),
 * exactly like `validity.invalidate_cache` — a `pariwar`-ceiling-or-broader role).
 * Bumped 5 → 6 at Story 5.8 (added `pariwar.declare_degraded_mode` — the AR-20
 * degraded-mode declaration WRITE gating the declare/revoke admin endpoints; a
 * PARIWAR-WIDE governance action granted to `pariwar_admin` (+ super_admin), same
 * ceiling rationale as `pariwar.configure_channels`. KEY-FORMAT RECONCILIATION: the
 * epic AC's two-dot `pariwar.degraded_mode.declare` VIOLATES PERMISSION_KEY_REGEX;
 * the single-dot `pariwar.declare_degraded_mode` (ADR-0008 <resource>.<action>) is
 * the correct key. The two-dot form survives only as the audit ACTION, whose regex
 * permits multiple dots).
 * Bumped 6 → 7 at Story 6.3 (added `claim.file` — the helpline/operator claim-INTAKE WRITE
 * key gating the freeze-firing `POST …/admin/claims/intake`. Distinct from `claim.approve`
 * (the verifier/trustee APPROVAL action, Story 6.10/6.11): a role that may FILE a claim on a
 * caller's behalf is not necessarily one that may APPROVE it. Granted to `helpline_operator`
 * (+ super_admin, which derives the full catalog); the trustee-initiated filing path is later).
 * Bumped 7 → 9 at Story 6.7 (added TWO keys for the ground-inspection admin surface — FR-40):
 * `claim.conduct_ground_inspection` (the schedule/findings/complete/photo/refusal action) and
 * `claim.override_ground_inspection` (the D6 supervisor override — act on an assignment you are
 * NOT the assigned inspector of; granted to `pariwar_admin` (+ super_admin)). KEY-FORMAT
 * RECONCILIATION mirrors Story 5.8's `pariwar.declare_degraded_mode`: the epic AC's two-dot
 * `claim.ground_inspection.conduct` VIOLATES PERMISSION_KEY_REGEX; the single-dot
 * `<resource>.<action>` form (ADR-0008) is correct.
 *
 * ── ✅ D1 RECONCILIATION — SHIPPED at Story 6.17. block_admin HOLDS the conduct key. ───────────
 * PRD FR-40 names block- AND district-level admins as ground-inspection actors. Story 6.7 shipped
 * `district_admin` ONLY and recorded `block_admin` DEFERRED. That deferral was MISCLASSIFIED, and
 * this block records both halves of the correction: why no resolver was ever going to fix it, and
 * what actually did.
 *
 * ── ⛔ THIS IS RANK ORDER (FAMILY A). NO RESOLVER EVER LIFTED IT, AND NONE DOES NOW. ────────────
 * This block previously said the gap was DEFERRED to Story 1.18's geo-tree resolver, "which a
 * resolver GENUINELY fixes: block→parent-district is same-tree ancestry with the target strictly
 * narrower." ⭐ THAT PREMISE WAS INVERTED, and Story 1.18 found it while implementing the resolver:
 * the parent district is not narrower, it is the PARENT, hence BROADER. Traced:
 *
 *   GEO_RANK: state 2 < district 3 < block 4   (lower = BROADER)
 *   grant {block,'Block-1'} → gRank 4;  target {district,'Patna'} → tRank 3
 *   scope.ts `if (tRank < gRank) return false`  →  3 < 4  →  DENIED, before any resolver runs.
 *
 * And the alternative — issuing a district-scoped grant to a block admin — fails the OTHER line:
 * `scopeWithinCeiling('district','block')` reads CEILING_RANK and is a pure numeric compare with no
 * resolver parameter at all → 3 >= 4 → false. Both denial paths are resolver-free. A resolver
 * answers "is X beneath Y" and can only ever NARROW; this needs the opposite. See `scope.ts`
 * §RANK-ORDER for the canonical explanation.
 *
 * ⇒ RE-CLASSIFIED as Family A at Story 1.18 (Decision `2026-08-12-102`), and it STAYS Family A.
 * The rank-order pin in `check.test.ts` is unmodified and still passes. Story 6.17 ROUTED AROUND
 * it; it did not lift it.
 *
 * ── ✅ WHAT ACTUALLY SHIPPED: a different GATE, not a resolver (Story 6.17) ─────────────────────
 * `claim_ground_inspections` gained a NULLABLE `block` column (migration `0102`) and the
 * authorization DIMENSION became a property of the ROW (Decision `2026-08-13-104`, D2):
 *   · `block != null` → the conduct key is checked at `dimension: 'block'`, which authorizes BOTH
 *     actors — `block_admin` by EXACT-NODE match (`gRank === tRank` → value compare) and
 *     `district_admin` by district→block ANCESTRY (`gRank 3 < tRank 4` → the Story 1.18 resolver).
 *   · `block == null` → checked at `dimension: 'district'`, byte-identically to Story 6.7.
 * ⛔ NOT an unconditional block gate: that would make every pre-6.17 row unreachable AND revoke
 * `district_admin` in every Pariwar with no published tree — which, with no writer surface anywhere
 * in the repo and no code default geography (ADR-0038), is every Pariwar.
 * ⛔ NOT an OR of two checks: strictly wider than either gate, and it would deliver the ancestry
 * outcome while deleting the ancestry mechanism.
 * ⛔ NO FALLBACK when the tree is absent (D6) — absence must DENY, never widen.
 * ⛔ `block_admin`'s `scopeCeiling` stays `'block'`; no district-scoped grant is ever issued to it.
 * ⛔ `claim.override_ground_inspection` is NOT extended to `block_admin` (D8) — the D6 supervisor
 * override is a pariwar-ceiling authority ABOVE the inspector, and re-gating the CONDUCT key says
 * nothing about it.
 *
 * ⛔ The old ACCEPTANCE CONDITION — "enable block_admin when the authorization layer can resolve a
 * block grant through verified block→district ancestry" — was REMOVED, not merely reworded, at
 * Story 1.18: it promised something this model cannot do at any point in the future, and a
 * condition that can never be met is worse than no condition, because it reads as pending work
 * forever. ⛔ Do not resurrect it.
 *
 * `field_worker` is likewise DEFERRED to Epic 12 (its `self` scopeCeiling + the dispatch/
 * assignment substrate that would let a field worker act on an arbitrary claim land there).
 *
 * Bumped 9 → 11 at Story 6.8 code review (added TWO keys, replacing an initial `claim.file`
 * reuse): `claim.manage_nominee_bank` (the tier-1 ordinary bank-account collection/edit action,
 * spanning `intake_converged` through `verifier_review`) and `claim.correct_nominee_bank` (the D3
 * tier-2 post-approval correction at `verifier_approved` — audited, reason-required). The initial
 * implementation gated BOTH actions on the pre-existing `claim.file` intake-filing key; review
 * found this a semantic-scope mismatch (`claim.file`'s own doc comment scopes it to "the
 * freeze-firing POST …/admin/claims/intake" — a single one-time action, not a multi-state
 * collection window plus a distinct post-approval correction), and inconsistent with THIS epic's
 * own precedent: Story 6.7 minted two new keys for its two new claim-admin actions rather than
 * reusing `claim.file`. Mirrors the 6.7 `claim.conduct_ground_inspection` /
 * `claim.override_ground_inspection` split — one key for the routine action, one for the
 * escalated/supervisory action — see roles.ts for the grant rationale.
 */
// Bumped 11 → 12 at Story 6.9 (added ONE key): `claim.manage_dpdpa_consent` (the claim-time DPDPA
// consent REVOCATION action — a later withdrawal/management action, semantically NOT filing). The
// RECORD path reuses `claim.file` (consent capture is part of intake), so no key for it; only the
// REVOKE path mints a dedicated key, exactly the 6.8 lesson that replaced a `claim.file` reuse for a
// distinct management action with its own semantically-scoped key. Granted to `helpline_operator` +
// `pariwar_admin` (mirroring the `claim.manage_nominee_bank` grant shape) — see roles.ts.
// Bumped 12 → 13 at Story 6.10 (added ONE key): `claim.verify` — the verifier-console READ key gating
// the bounded compound read-model route (GET …/admin/claims/:claimCaseId/verifier-console). A READ key,
// DISTINCT from the pre-existing `claim.approve` WRITE (the 6.11 adjudication action): a role that may
// READ a claim's signals to verify standing is not necessarily one that may APPROVE it (the 4.6
// `member.view_validity` read-key precedent + the 6.7/6.8/6.9 "don't reuse a write key for a distinct
// action" lesson). Checked at `dimension: 'district'` against the deceased member's server-derived
// posting district. Granted to `district_admin` + `verifier` (both `district` ceiling; derives to
// `super_admin`). NOT `state_trustee` (D3a — a `state`-ceiling grant cannot satisfy a district-dimension
// check WITHOUT a geo resolver). ✅ RESOLVED at Story 1.18: `state`→`district` IS same-tree ancestry
// with the target strictly narrower, and the resolver that answers it now EXISTS
// (`geoTree.createGeoTreeResolver` over a published `geo_tree_versions` document, ADR-0038). A
// `state_trustee` grant reaches a district-dimension check ⇔ its Pariwar has published a tree
// placing that district beneath that state. ⛔ NOTE WHAT DID NOT CHANGE: no grant was added and no
// key was re-keyed — `state_trustee` still is not granted this key. The resolver changed what a
// state-held grant CAN reach, not who holds what. A Pariwar with no published tree behaves exactly
// as before. See roles.ts for the grant rationale.
// Bumped 13 → 14 at Story 6.12 (added ONE key): `claim.assign_shepherd` — the R6 MANUAL shepherd
// reassignment WRITE key gating `POST …/admin/claims/:claimCaseId/shepherd/reassign`. FR-41 requires an
// ordinary administrative reassignment/correction path that the AR-61 automatic fallback alone does not
// provide. Checked at `dimension: 'district'` against the deceased member's SERVER-DERIVED posting
// district (the 6.10/6.11 pattern). DISTINCT from `claim.approve` + `claim.verify` (being able to route
// the family's contact ≠ adjudicating the ₹50L claim — AC6; the "don't reuse a write key for a distinct
// action" lesson). Granted to `district_admin` + `pariwar_admin` + `super_admin` (see roles.ts).
// Bumped 14 → 15 at Story 6.13 (added ONE key): `cycle.freeze` — the State-Trustee cycle-freeze
// (bulk-approval) WRITE key gating the FIRST state_trustee-facing surface (GET/POST
// …/admin/cycle-freeze/{pending,decision,commit}). A PARIWAR-WIDE bulk action (the freeze commits the
// Pariwar's pending cycle) → checked at `dimension: 'pariwar'` (value = scopeTx.pariwarId, resolvable
// TODAY — the validity.invalidate_cache / pariwar.configure_channels pariwar-wide-key precedent), granted
// to `pariwar_admin` + `super_admin`.
// ── D-B RECONCILIATION — direct `state_trustee` authorization is RANK-ORDER BLOCKED ─────────────
// The story's actor is the "State Trustee", but a `state`-ceiling role CANNOT satisfy a `pariwar`-dimension
// check (`scopeWithinCeiling('pariwar','state')` is false) NOR hold a `pariwar` grant, and there is no
// Pariwar→state geo data. So v1 gates on `pariwar_admin` acting as Trustee-Lite.
// ⛔ RANK-ORDER BLOCK (scope.ts §RANK-ORDER) — no geo-tree resolver can lift this: `pariwar` is BROADER than `state`
// (CEILING_RANK 1 vs 2), so a state-ceiling grant is asking to act ABOVE its own ceiling. This was
// previously written as 'DEFERRED to the Epic-3 geo-tree resolver' — a promise Epic 3 could never have
// kept. Corrected by Story 10.18. NO inert state_trustee grant is seeded.
// ⛔ THE REAL CONDITION is not a resolver: it is a pariwar-ceiling actor. Story 10.18 supplies one —
// `trustee_panel` (Niyamavali §8.7, Decision `2026-08-10-096`) — for moderation. A state_trustee could
// only gate these keys if its `scopeCeiling` itself changed, which is freeze row 9 and needs an ADR.
// Bumped 15 → 16 at Story 6.14 (D-B; added ONE key): `claim.r9_vote` — the R9 special-case panel-voting
// WRITE key gating the R9 voting surface (GET/POST …/admin/r9-voting/*). Checked at `dimension: 'pariwar'`
// (value = scopeTx.pariwarId — the cycle.freeze / validity.invalidate_cache pariwar-wide-key precedent; NO
// server-derived district). Granted to `pariwar_admin` + `super_admin`. Direct `state_trustee` authorization
// is ⛔ RANK-ORDER BLOCK (scope.ts §RANK-ORDER) — no geo-tree resolver can lift this (a `state`-ceiling grant can never satisfy a
// pariwar-dimension check — `scopeWithinCeiling` is a pure numeric compare); v1 actor = pariwar_admin-as-
// Trustee-Lite. A DELIBERATE deferral, documented so it never reads as an oversight. NO inert state_trustee
// grant is seeded. The FINALIZE route is ADDITIONALLY step-up-gated (`r9_finalize`) — a route concern, not a
// permission key. The panel-membership eligibility check (every panel actor must hold THIS key) is the
// domain write-path's `assertPanelAuthorized`, distinct from the requester's own route gate.
// Bumped 16 → 19 at Story 6.16 (the LAST story of Epic 6; added THREE keys for the internal 3-stage appeal):
// `claim.appeal_review` — the Stage-1 District-Admin reviewer WRITE key. Gates
// `POST …/admin/claims/:claimCaseId/appeal/stage1`. Checked at `dimension: 'district'` against the deceased
// member's SERVER-DERIVED posting district (the 6.10/6.11/6.12 verifier-decision precedent). Granted to
// `district_admin` (+ super_admin). The D-D reviewer-conflict (reviewer ≠ original verifier/state-trustee/R9
// voter) is enforced in the domain write-path + the handler — a SEPARATE concern from this route gate.
// `claim.appeal_vote` — the Stage-2 State-Trustee panel-voting WRITE key. Gates
// `POST …/admin/claims/:claimCaseId/appeal/stage2/{open,vote,finalize,cancel}`. Checked at
// `dimension: 'pariwar'` (value = scopeTx.pariwarId — the claim.r9_vote / cycle.freeze pariwar-wide-key
// precedent). Granted to `pariwar_admin` (+ super_admin). Also the panel-membership eligibility credential:
// openAppealPanel validates EVERY panel member holds it @ pariwar (assertPanelAuthorized). The FINALIZE route
// ADDS an `appeal_stage2_finalize` step-up (a route concern, not a key).
// `claim.appeal_final` — the Stage-3 Trustee discretion WRITE key. Gates
// `POST …/admin/claims/:claimCaseId/appeal/stage3`. Checked at `dimension: 'pariwar'` (RESOLVED, v1 — a
// global-scope Trustee escalation is a future extension). Granted to `pariwar_admin` (+ super_admin). The
// DECIDE route is step-up-gated (`appeal_stage3_decide`). Direct `state_trustee` gating for the pariwar-
// dimension keys is ⛔ RANK-ORDER BLOCK (scope.ts §RANK-ORDER) — no geo-tree resolver can lift this (the 6.13/6.14 Trustee-Lite precedent); v1 actor
// = pariwar_admin-as-Trustee-Lite. NO inert state_trustee grant is seeded. The member-facing INITIATE route
// needs NO admin key — it is a claimant-or-operator action (member session, or an operator with the helpline
// capability under AR-61).
// Bumped 19 → 21 at Story 7.5 (added TWO keys for the FR-15 fixed-amount schedule surface):
// `pool.fixed_amount_set` — the STANDARD (90-day-notice) fixed-amount change WRITE key. Gates
// `GET/POST …/admin/pool-fixed-amount` + `POST …/admin/pool-fixed-amount/schedule`. Checked at
// `dimension: 'pariwar'` (value = scopeTx.pariwarId — the cycle.freeze / claim.r9_vote pariwar-wide-key
// precedent; the fixed amount is a PARIWAR-WIDE policy). Granted to `pariwar_admin` (+ super_admin).
// `pool.fixed_amount_emergency` — the EMERGENCY adjustment override WRITE key. Gates
// `POST …/admin/pool-fixed-amount/emergency` (ADDITIONALLY step-up-gated at the route — governance posture
// equivalent to R9: step-up + recorded trustee attestation + auditability, WITHOUT the R9 voting lifecycle).
// Also `dimension: 'pariwar'`; granted to `pariwar_admin` (+ super_admin). v1 actor = pariwar_admin-as-
// Trustee-Lite; direct `state_trustee` gating is ⛔ RANK-ORDER BLOCK (scope.ts §RANK-ORDER) — no geo-tree resolver can lift this
// (the 6.13/6.14 Trustee-Lite precedent — a `state`-ceiling grant can never satisfy a pariwar check). NO
// inert state_trustee grant is seeded. A DELIBERATE deferral, documented so it never reads as an oversight.
// Bumped 21 → 22 at Story 9.8 (added ONE key for the reconciliation review queue — the trustee
// ADJUDICATION surface): `reconciliation.review` — the READ + four action WRITEs (confirm/reject/
// facilitate-recovery/review-and-reverse) gate. Gates `GET/POST …/admin/reconciliation-review/*`. Checked
// at `dimension: 'pariwar'` (value = scopeTx.pariwarId — the cycle.freeze / claim.r9_vote pariwar-wide-key
// precedent; a reconciliation review queue is PARIWAR-WIDE, not district-derived — unlike the 6.10 verifier
// console, there is NO server-derived district). Granted to `pariwar_admin` (Trustee-Lite) + `super_admin`
// (auto-derived) + `finance_officer` (the FR-50 "designated reconciliation reviewer"). Direct
// `state_trustee` authorization is ⛔ RANK-ORDER BLOCK (scope.ts §RANK-ORDER) — no geo-tree resolver can lift this (a `state`-ceiling grant
// can never satisfy a pariwar-dimension check; the 6.13/6.14 Trustee-Lite precedent). NO inert
// state_trustee grant is seeded. A DELIBERATE deferral, documented so it never reads as an oversight. Each
// action is ADDITIONALLY step-up-gated at the route (distinct action contexts) — a route concern, not a key.
// Dated 2026-12-19 (Story 11b.7 DL4, Decision `2026-12-19-614`): `reconciliation.review` ALSO gates
// GET …/admin/sahyog-totals (the Pariwar's confirmed-contribution totals — the same governed truth, read in
// aggregate; the 10.7 Decision 6 reuse precedent). Comment only — ⛔ no new key, ⛔ no version bump.
// Bumped 22 → 23 at Story 10.3 (added ONE key): `helpdesk.create` — the helpdesk ticket-create WRITE key
// gating the EXISTING 10.1 create route (POST …/p/:pariwarId/helpdesk/tickets, the operator call-to-ticket
// surface). Closes the RBAC gap 10.1's chunk-4 review and 10.2's Dev Notes explicitly re-deferred to
// "Story 10.3/10.4 — whichever touches that route next" (10.3 touches it). Checked at `dimension: 'pariwar'`
// (value = scopeTx.pariwarId — the reconciliation.review / cycle.freeze pariwar-wide-key precedent; a
// helpdesk ticket is Pariwar-scoped and the tenant IS the target, resolvable TODAY with no geo-tree, unlike
// the district-derived claim.verify). Granted to `helpline_operator` (the SM-1 C3 actor) + `pariwar_admin`
// (both `pariwar` ceiling); `super_admin` auto-derives. `district_admin` is DEFERRED — a `district`-ceiling
// grant can NEVER satisfy a pariwar-dimension check (scopeContains denies a target broader than the grant;
// the ceiling check also forbids a district_admin from holding a pariwar-scoped grant), so granting it would
// seed an INERT/false capability — the exact [[project_rbac_geo_scope_containment]] asymmetry the
// state_trustee-at-pariwar deferrals already encode (cycle.freeze/reconciliation.review). NOT step-up-gated —
// helpdesk create is NOT a freeze-firing action and is NOT in the AR-24 step-up list (unlike the 6.3 claim
// intake). This is the FIRST helpdesk key (the roles.ts "Helpdesk keys land Epic 10" comment made true).
// Bumped 23 → 24 at Story 10.4 (added ONE key): `helpdesk.respond` — the helpdesk responder-console
// READ + all transition/reply route gate (the queue read, the admin detail, pick-up/reply/resolve).
// Gates `GET/POST …/p/:pariwarId/helpdesk/{queue,tickets/:ticketId,tickets/:ticketId/{pick-up,reply,resolve}}`.
// DISTINCT from 10.3's `helpdesk.create` (filing ≠ responding — a role that may file a ticket on a caller's
// behalf is not necessarily one that RESPONDS to the Pariwar's queue; the 6.10/6.11 read/write key-separation
// lesson). Checked at `dimension: 'pariwar'` (value = scopeTx.pariwarId — the helpdesk.create /
// reconciliation.review / cycle.freeze pariwar-wide-key precedent; a helpdesk ticket is Pariwar-scoped, the
// tenant IS the target, resolvable TODAY with no geo-tree). Granted to the roles the DEFAULT routing policy
// routes tickets to (registry.ts DEFAULT_ROUTING_POLICY): `helpline_operator`, `finance_officer`, `it_cell`,
// `pariwar_admin` (all `pariwar` ceiling); `super_admin` auto-derives. `district_admin` is DEFERRED — a
// `district`-ceiling grant can NEVER satisfy a pariwar-dimension check (scopeContains denies a target broader
// than the grant; the ceiling check also forbids a district_admin from holding a pariwar-scoped grant), so
// granting it would seed an INERT/false capability — the EXACT [[project_rbac_geo_scope_containment]] asymmetry
// 10.3's `helpdesk.create` deferral already encodes. NO inert district_admin grant is seeded. NOT step-up-gated
// (helpdesk responding is NOT freeze-firing / not in AR-24 — the 10.3 helpdesk.create rule stands). The SECOND
// helpdesk key. ACCEPTANCE CONDITION: district_admin helpdesk-respond may be enabled only if a helpdesk ticket
// gains a server-derived district AND the gate moves to `dimension: 'district'` — not by widening a pariwar gate.
// Bumped 24 → 25 at Story 10.5 (added ONE key): `news.manage` — the News/Blog admin WRITE + READ gate. Gates
// every admin news route (GET/POST/PATCH …/p/:pariwarId/news[/…] — list/create/update/submit/approve/schedule/
// publish + detail). Checked at `dimension: 'pariwar'` (value = scopeTx.pariwarId — the helpdesk.create /
// reconciliation.review / cycle.freeze pariwar-wide-key precedent; a News/Blog post is Pariwar-scoped and the
// tenant IS the target, resolvable TODAY with no geo-tree). ONE key (not a split author/review pair): BOTH the
// author and the reviewer hold it, and the author≠reviewer fairness rule is an IDENTITY check at the API layer
// (Decision 2), NOT a capability tier. Granted to `pariwar_admin` (the tenant's content-authoring authority) +
// `super_admin` (auto-derived). `media_comms` is NOT granted in v1 (PO-confirmed 2026-07-30: pariwar_admin only;
// media_comms stays dormant until a follow-up grant). `district_admin` is DEFERRED — a `district`-ceiling grant
// can NEVER satisfy a pariwar-dimension check (scopeContains denies a target broader than the grant; the ceiling
// check also forbids a district_admin from holding a pariwar-scoped grant), so granting it would seed an
// INERT/false capability — the EXACT [[project_rbac_geo_scope_containment]] asymmetry 10.3/10.4's helpdesk keys
// already encode. NO inert district_admin grant is seeded. NOT step-up-gated (news publish is NOT freeze-firing /
// not in AR-24). The public read surface (apps/public) is UNAUTHENTICATED (FR-74) and never touches this key.
// ACCEPTANCE CONDITION: district_admin news-manage may be enabled only if a post gains a server-derived district
// AND the gate moves to `dimension: 'district'` — not by widening a pariwar gate to a role that cannot satisfy it.
// Bumped 25 → 26 at Story 10.7 (added ONE key): `member.export_roster` — the reports-library member-roster-EXPORT
// READ key (Decision 6). Gates the member-roster report template (a Tier-3-clear + masked-Aadhaar CSV/JSON export).
// DISTINCT from the single-member `member.view_validity` view (exporting a district's-worth of masked roster rows is
// a distinct read authority from viewing one member's validity — the 4.6 read-key-separation precedent). This is a
// district-CAPABLE key: granted to `district_admin` (checked at `dimension: 'district'` against the actor's OWN
// district — an exact-node match the `district` scopeCeiling makes meaningful; NO geo-tree needed, so NOT DEFERRED
// unlike the pariwar-dimension helpdesk/news keys) + `pariwar_admin` (a pariwar grant sees the whole tenant) +
// `super_admin` (auto). This is what makes the reports library's district scope-narrowing (Decision 3) demonstrable.
// The other two v1 seed templates REUSE existing keys (audit_log_query → `audit.export`; contribution_rate_by_district
// → `reconciliation.review`) — no umbrella `reports.generate` key (Decision 6). The DEFERRED `reports.view_pii`-class
// decrypt-if-permitted capability (Decision 2 seam) is NOT minted here — v1 masks, so no PII-decrypt key exists yet.
// Bumped 26 → 27 at Story 10.8 (added TWO keys): `feature_flag.view` + `feature_flag.flip` — the FR-58C
// feature-flag inventory READ and the flag-FLIP WRITE (Decision 7). TWO keys, deliberately NOT one
// `feature_flag.manage` umbrella: prd.md:892 requires the inventory be visible to "Pariwar Admin role and
// above" — a TRANSPARENCY property ("no secret flags") — while flipping a flag is a GOVERNANCE AUTHORITY.
// The visibility requirement is deliberately BROADER than the write requirement, and a single umbrella key
// would collapse "everyone who can see" into "everyone who can flip", destroying exactly the property
// FR-58C names. So: `feature_flag.view` → pariwar_admin + auditor (read-only oversight is the auditor's whole
// role, and an auditor who cannot see which flags are live cannot audit a flag-gated behaviour change);
// `feature_flag.flip` → pariwar_admin only. super_admin auto-derives both.
// BOTH are `dimension: 'pariwar'` (value = scopeTx.pariwarId — the helpdesk.create / news.manage precedent):
// a flag override is a per-TENANT record, and the global catalog rows are a service-pool/seed path that no
// tenant-scoped grant reaches at all. district_admin DEFERRED for BOTH — a district-ceiling grant can never
// satisfy a pariwar-dimension check, so granting it would seed an INERT/false capability (the
// [[project_rbac_geo_scope_containment]] asymmetry that 10.3 / 10.4 / 10.5's pariwar-dimension keys already
// encode; contrast 10.7's `member.export_roster`, which is district-DIMENSION and therefore genuinely
// district-capable). ACCEPTANCE CONDITION: district_admin feature-flag access may be enabled only if a flag
// override gains a server-derived district scope AND the gate moves to `dimension: 'district'` — never by
// widening a pariwar gate to a role that cannot satisfy it. NOT step-up-gated (a flag flip is not
// freeze-firing / not in AR-24); its accountability comes from the mandatory `rationale` + the §1.5
// hash-chain audit line on every flip (AC3), not from re-authentication.
// Bumped 27 → 28 at Story 10.9 (added ONE key): `banner.manage` — the FR-58B Banner/Popup admin WRITE +
// READ gate. Gates every admin banner route (GET/POST/PATCH …/p/:pariwarId/banners[/…] — list/create/
// update/publish/retract + detail). Checked at `dimension: 'pariwar'` (value = scopeTx.pariwarId — the
// helpdesk.create / news.manage / feature_flag.* pariwar-wide-key precedent; a banner is Pariwar-scoped
// and the tenant IS the target, resolvable TODAY with no geo-tree). ONE key, not a `banner.view`/
// `banner.manage` split: UNLIKE 10.8's flags there is no transparency property forcing the read to be
// broader than the write (nothing in FR-58B says a banner inventory must be visible to a role that may
// not author one), so a split would be capability surface with no requirement behind it — the 10.5
// one-key posture, not the 10.8 two-key one. Granted to `pariwar_admin` (the tenant's content-authoring
// authority, the same holder as `news.manage`) + `super_admin` (auto-derived). `district_admin` is
// DEFERRED — a `district`-ceiling grant can NEVER satisfy a pariwar-dimension check (scopeContains
// denies a target broader than the grant; the ceiling check also forbids a district_admin from holding
// a pariwar-scoped grant), so granting it would seed an INERT/false capability — the EXACT
// [[project_rbac_geo_scope_containment]] asymmetry 10.3 / 10.4 / 10.5 / 10.8's pariwar-dimension keys
// already encode (contrast 10.7's `member.export_roster`, which is district-DIMENSION and therefore
// genuinely district-capable). NO inert district_admin grant is seeded. NOT step-up-gated (publishing a
// banner is NOT freeze-firing and is NOT in the AR-24 step-up list; its accountability is the mandatory
// non-author tone-review sign-off + the §1.5 audit line on every create/edit/publish/retract).
// The MEMBER routes (`GET/POST …/p/:pariwarId/member/banners[…]`) deliberately touch NO key at all —
// they are `requireMemberSession`-gated with the member JWT as the tenancy authority (the 10.2
// member-helpdesk precedent), so a member never needs, and can never hold, an RBAC grant.
// ACCEPTANCE CONDITION: district_admin banner-manage may be enabled only if a banner gains a
// server-derived district AND the gate moves to `dimension: 'district'` — never by widening a pariwar
// gate to a role that cannot satisfy it.
// Bumped 28 → 29 at Story 10.12 (added TWO keys): `pariwar.view_custom_fields` +
// `pariwar.manage_custom_fields` — the FR-54 per-Pariwar custom-field definition READ and the
// publish/retire WRITE (+ the member value read/write). Gates every route under
// …/p/:pariwarId/custom-fields. They join the existing `pariwar.*` family (pariwar.configure_channels /
// declare_degraded_mode / amend_rule / provision) because what is being configured IS the Pariwar's own
// data shape — not a member, a claim or a pool.
// TWO keys, deliberately NOT one `pariwar.manage_custom_fields` umbrella — the 10.8 doctrine applies
// with full force: "⚠ THE READ/WRITE KEY SPLIT IS THE POINT … If these ever collapse to one key, the
// transparency property goes with it." A custom-field definition set is the tenant's DATA CONTRACT:
// anyone auditing what a Pariwar collects about its members must be able to READ the definitions
// without holding the authority to change them. So: `pariwar.view_custom_fields` → pariwar_admin +
// auditor (a Pariwar-authored field is exactly the kind of runtime-declared data collection an auditor
// exists to see, and one whose PII tier they must be able to check); `pariwar.manage_custom_fields` →
// pariwar_admin only. super_admin auto-derives both.
// BOTH are `dimension: 'pariwar'` (value = scopeTx.pariwarId — the helpdesk.create / news.manage /
// feature_flag.* / banner.manage pariwar-wide-key precedent): a custom-field definition is a per-TENANT
// record, the tenant IS the target, and it is resolvable TODAY with no geo-tree.
// ⚠ `district_admin` is NOT granted, and this is the re-learned finding, not an omission. A
// `district`-ceiling grant can NEVER satisfy a pariwar-dimension check (scopeContains denies a target
// broader than the grant; the ceiling check also forbids a district_admin from holding a pariwar-scoped
// grant), so granting it would seed an INERT/false capability — the exact
// [[project_rbac_geo_scope_containment]] asymmetry recorded at Story 10.3 and re-encoded at 10.4 / 10.5 /
// 10.8 / 10.9. `state_trustee` is excluded for the SAME structural reason in the other direction (its
// 'state' ceiling is BROADER than 'pariwar', and containment is asymmetric in EITHER direction).
// NOT step-up-gated (publishing a field definition is not freeze-firing and is not in the AR-24 list);
// accountability is the §1.5 hash-chain audit line on every publish/retire plus the append-only
// registry row itself, which is a stronger record than a re-authentication prompt.
// ACCEPTANCE CONDITION for district_admin: a custom-field definition gains a server-derived district AND
// the gate moves to `dimension: 'district'` — never by widening a pariwar gate to a role that cannot
// satisfy it.
// ── Bumped 29 → 30 at Story 10.18 (added ZERO keys) ──────────────────────────────────────────────
// ⚠ THIS IS A DELIBERATE DEVIATION FROM EVERY PRIOR BUMP IN THIS CHANGELOG, and it is recorded as a
// deviation rather than taken silently. All 29 prior bumps MINTED A PERMISSION KEY. This one mints a
// ROLE — `trustee_panel`, the 13th seeded bundle (Story 10.18, Niyamavali §8.7, Decision
// `2026-08-10-096`) — and reuses the existing `member.moderate` key. **`PERMISSION_CATALOG.keys` stays
// at 40**, and `permissions.test.ts`'s `toHaveLength(40)` is unchanged; if that number ever moves in
// this story, a key was minted and the story has exceeded its scope.
// WHY BUMP AT ALL, when no key changed: the catalog version is the version of the CAPABILITY MODEL, not
// a count of keys. A consumer caching authorization decisions keyed on `catalogVersion` must see the
// model move when a new role can hold an existing key — otherwise a `trustee_panel` grant resolves
// against a cache built when no such role existed. `epics.md`'s instruction ("the catalog bumps … with
// the seeded role") is unconditional and does not condition the bump on a key being minted.
// ⚠ The consequence a later reader must not mis-derive: **catalog version is no longer a proxy for key
// count.** Before 10.18 the two moved together, so `version - 1 ≈ keys` was accidentally close enough to
// look like an invariant. It is not one, and from here the two diverge permanently.
// NO new key, NO new handle, NO route change, NO migration (`role_grants.role` is plain `text`, not a
// pgEnum, precisely so the seeded set can change without one).
// Bumped 30 → 31 at Story 10.19 (added `member.restore_terminated` — restoring a TERMINATED member
// is an act of the Trustee Panel under Niyamavali §8.4, ratified as Q1 option (a) in Decision
// `2026-08-10-097` clause 1). This bump is a RETURN TO THE NORMAL SHAPE after 10.18's deliberate
// deviation above: it mints a key, so `PERMISSION_CATALOG.keys` moves 40 → 41 and
// `permissions.test.ts`'s length assertion moves with it. The reuse-check that ruled out
// `member.moderate` is recorded at the key itself.
// ── Bumped 31 → 32 at Story 6.17 (added ZERO keys) ───────────────────────────────────────────────
// The SECOND bump in this changelog that mints no permission key — and it applies, verbatim, the
// rule 10.18 wrote down above: **the catalog version is the version of the CAPABILITY MODEL, not a
// count of keys. A consumer caching authorization decisions keyed on `catalogVersion` must see the
// model move WHEN A NEW ROLE CAN HOLD AN EXISTING KEY** — otherwise a `block_admin` conduct grant
// resolves against a cache built when no such holder existed. Story 6.17 grants the EXISTING
// `claim.conduct_ground_inspection` key to the EXISTING `block_admin` role (Decision
// `2026-08-13-104`, D5), so the model moves and the key set does not.
// ⛔ **`PERMISSION_CATALOG.keys` stays at 41**, and `permissions.test.ts`'s `toHaveLength(41)` is
// unchanged; if that number moves in this story, a key was minted and the story exceeded its scope.
// ⚠ SUPERSEDED AS A STANDING RULE BY STORY 10.21 ([[feedback_supersede_never_reinterpret]] — superseded
// in place, not deleted). The sentence above was **Story 6.17's own scope bound**, correct for 6.17 and
// never a standing invariant of this catalog. Story 10.21 mints `member.data_rights`, so the count moves
// 41 → 42 legitimately. Read the line above as historical: it constrained 6.17, and it constrains nothing
// after it.
// ⛔ NO new key, NO new role, NO route addition, NO migration to `role_grants` (`role` is plain
// `text`). The migration this story DOES carry (`0102`) adds a column to `claim_ground_inspections`
// — a RESOURCE attribute, not a capability one.
// ── Bumped 32 → 33 at Story 10.21 (added ONE key) ────────────────────────────────────────────────
// `member.data_rights` — the off-portal DPDPA FULFILMENT key (Niyamavali §8.4's "identity-verified
// administrative process"). A RETURN TO THE NORMAL SHAPE after 6.17's key-less bump: it mints a key, so
// `PERMISSION_CATALOG.keys` moves 41 → 42 and `permissions.test.ts`'s length assertion moves with it.
// ⚠ This is the bump that supersedes 6.17's "stays at 41" scope note above.
// ── Bumped 33 → 34 at Story 10.22 (added ONE key) ────────────────────────────────────────────────
// `member.decide_moderation_appeal` — DECIDING a moderation appeal under Niyamavali §8.8 (Decision
// `2026-08-15-121` clause 14). Mints a key, so `PERMISSION_CATALOG.keys` moves 42 → 43 and
// `permissions.test.ts`'s length assertion moves with it.
// ⚠ Catalog version is NOT a proxy for key count — 10.18 and 6.17 both bumped while minting zero keys.
// Move the length assertion only when a key is actually minted, as it is here.
// ── Bumped 34 → 35 at Story 10.13 (added ZERO keys) ─────────────────────────────────────────────
// `trustee_panel`, an EXISTING role, gains the EXISTING `pool.fixed_amount_set` +
// `pool.fixed_amount_emergency` keys (Decision `2026-08-16-123` clause 1 — the Deed vests amount-fixing
// in the BOARD, Cl. 10(b)/20(c) + Niyamavali §4.2, and Story 7.5 shipped it on `pariwar_admin` alone).
// So the CAPABILITY MODEL moves and the key set does not: `PERMISSION_CATALOG.keys` stays at 43 and
// `permissions.test.ts`'s `toHaveLength(43)` is UNCHANGED. This is the THIRD application of that rule
// (10.18 minted a role and no key; 6.17 gave an existing role an existing key) — and the third proof
// that catalog version is not a proxy for key count.
// ⚠ `pariwar_admin` RETAINS both keys — concurrent, not exclusive (§8.7). This is the first
// `trustee_panel` grant that is NOT exclusive to that bundle; see roles.ts for why that distinction
// is load-bearing against the 10.19/10.22 notes.
// ⛔ NO new key, NO new role, NO migration. `pool.fixed_amount_emergency` additionally becomes the
// emergency attesting-panel eligibility credential (clause 2) — a consumer of the key, not a change to it.
// ── Bumped 35 → 36 at Story 10.15 (added ONE key: 43 → 44) ─────────────────────────────────────
// `survey.manage` — the FR-58 Survey/Poll admin WRITE + READ gate. Gates every admin survey route
// (GET/POST/PATCH …/p/:pariwarId/surveys[/…] — list/create/update/send/take back/discard + detail + the
// aggregate + the free-text read; since Story 7.22 ⛔ not approving or stopping, which are `survey.approve`'s). Checked at `dimension: 'pariwar'` (value = scopeTx.pariwarId — the
// helpdesk.create / news.manage / feature_flag.* / banner.manage pariwar-wide-key precedent; a survey
// is Pariwar-scoped, the tenant IS the target, and it is resolvable TODAY with no geo-tree).
// ⭐ BOTH NUMBERS SAID EXPLICITLY, because catalog version is NOT a proxy for key count (10.18, 6.17
// and 10.13 each bumped the version while minting ZERO keys): the version moves 35 → 36 AND
// `PERMISSION_CATALOG.keys` moves 43 → 44, so `permissions.test.ts`'s length assertion moves too.
// ONE key (until Story 7.22 added `survey.approve`, `2026-12-27-674`), not a `survey.view`/`survey.manage` split: UNLIKE 10.8's flags there is no transparency
// property forcing the read broader than the write — nothing in FR-58 says a survey inventory or its
// results must be visible to a role that may not author one. A split would be capability surface with
// no requirement behind it (the 10.5/10.9 one-key posture, not the 10.8 two-key one).
// ⚠ The read this key gates includes the AGGREGATE and the UNATTRIBUTED FREE TEXT. That is not a
// widening: the free-text projection carries no member id, no row id and no ordinal (Story 10.15
// LBD-3), so holding this key confers no ability to learn who said what. If a "who answered" view is
// ever wanted it is a NEW key on a NEW story with a DPDPA consent question attached — ⛔ never a
// widening of this one.
// Granted to `pariwar_admin` (the tenant's content-authoring authority, the same holder as
// `news.manage` and `banner.manage`) + `super_admin` (auto-derived). `state_trustee` is excluded for
// the containment asymmetry in the other direction. `district_admin` is DEFERRED — a
// `district`-ceiling grant can NEVER satisfy a pariwar-dimension check (scopeContains denies a target
// broader than the grant; the ceiling check also forbids a district_admin from holding a
// pariwar-scoped grant), so granting it would seed an INERT/false capability — the EXACT
// [[project_rbac_geo_scope_containment]] asymmetry 10.3 / 10.4 / 10.5 / 10.8 / 10.9's
// pariwar-dimension keys already encode. NO inert district_admin grant is seeded.
// NOT step-up-gated (publishing a survey is NOT freeze-firing and is NOT in the AR-24 step-up list;
// its accountability is the approval of a trustee who did not write it (Story 7.22) + the §1.5 hash-chain audit line
// on every create/edit/send/approve/stop, plus a `survey.responses_viewed` line on every free-text read).
// The MEMBER routes (`GET/POST …/p/:pariwarId/member/surveys[…]`) deliberately touch NO key at all —
// they are `requireMemberSession`-gated with the member JWT as the tenancy authority (the 10.2
// member-helpdesk / 10.9 member-banner precedent), so a member never needs, and can never hold, an
// RBAC grant to answer a survey.
// ACCEPTANCE CONDITION: district_admin survey-manage may be enabled only if a survey gains a
// server-derived district AND the gate moves to `dimension: 'district'` — never by widening a pariwar
// gate to a role that cannot satisfy it.
// ── Bumped 36 → 37 at Story 11a.1 (added ONE key: 44 → 45) ──────────────────────────────────────
// `pariwar.manage_public_name_presentation` — the per-Pariwar PUBLIC-NAME PRESENTATION MODE write
// key (`full_name` | `shielded_name`). Checked at `dimension: 'pariwar'` (value = scopeTx.pariwarId
// — the helpdesk.create / news.manage / feature_flag.* / banner.manage / survey.manage precedent).
//
// ⭐ THE INTERESTING PART IS WHO DOES **NOT** HOLD IT: `pariwar_admin` is DELIBERATELY EXCLUDED,
// and that exclusion is the ruling rather than an oversight. Every other pariwar-dimension content
// key in this catalog (news.manage, banner.manage, survey.manage, pariwar.manage_custom_fields)
// names `pariwar_admin` as its sole non-super_admin holder, because those are the tenant's own
// content and its own data shape. This one is not: Decision `2026-08-19-136` cl.3 states that
// changing the public name form is a GOVERNED ACT, ⛔ "not a casual Pariwar-Admin toggle" — the
// authority that ruled full names would be published is the Trustee Panel, so the authority to
// change that form is theirs too. `super_admin` (which carries the whole catalog) is therefore the
// ONLY holder, mirroring `2026-08-19-133` cl.2's reservation of directory-attribute creation and
// material redefinition to Super Admin / the Trustee Panel.
// ⛔ Granting this to pariwar_admin "for symmetry" with the other content keys would reverse a
// ratified ruling by way of a catalog edit. It requires its own Panel decision, not a tidy-up.
//
// `district_admin` DEFERRED and `state_trustee` excluded for the usual structural reason, in both
// directions: a `district` ceiling can never satisfy a pariwar-dimension check, and a `state`
// ceiling is broader than the gate's dimension — either grant would be INERT
// ([[project_rbac_geo_scope_containment]]).
// NOT step-up-gated. Accountability is the REQUIRED rationale + actor + display snapshot on the
// config row and the §1.5 hash-chain audit line (kyc/presentation-policy.ts refuses a write
// carrying neither). ⛔ No self-serve admin toggle UI ships in Story 11a.1.
// The PUBLIC read (apps/public, unauthenticated) touches NO key — it reads the resolved mode to
// render a name, exactly as it reads any other public config.
// ACCEPTANCE CONDITION for pariwar_admin: a Panel ruling superseding `-136` cl.3. ⛔ Never a
// consistency argument from the neighbouring keys.
// ── Bumped 37 → 38 at Decision 2026-08-21-145 cl.5 — added ONE key: 45 → 46 ─────────
// `pariwar.manage_directory_publication` — the per-Pariwar DIRECTORY-PUBLICATION kill switch write
// key. Checked at `dimension: 'pariwar'` (value = scopeTx.pariwarId — the
// pariwar.manage_public_name_presentation precedent, same mechanism, same reasoning).
// ⭐ Granted to `super_admin` ONLY — this is a legal/privacy kill switch tied to DPDPA review
// status (`-136` cl.5, still open) and a Niyamavali amendment still in draft, not a tenant content
// preference. NOT step-up-gated; accountability is the required rationale + actor + display
// snapshot + §1.5 audit line, which the write path refuses to skip. The unauthenticated public
// read touches NO key. district_admin / state_trustee excluded (inert in both directions, the
// usual [[project_rbac_geo_scope_containment]] reason).
// ⭐ THE ADMIN UI SHIPS AT STORY 10.30 (Decision `2026-08-21-148`): a super_admin reads and flips
// this switch from `/p/$pariwarId/directory-publication`, both directions, with a required
// rationale — ⛔ no database access, which `2026-08-21-147` cl.1(c) withdrew as an acceptable answer.
// ⛔⛔ AND THE SWITCH IS **STILL NOT AN OPERATIONAL CONTROL** — Decision `2026-08-21-146` cl.5
// (Trustee-ratified). ⚠ Read that as its own sentence: what changed is that a UI now EXISTS; what
// did ⛔ NOT change is the switch's status. The "therefore" that once joined them is the part that
// broke. That status turns on the ≥2-trustee ratification launch-gate Row 17 requires — ⛔ NOT on
// the UI existing — and until that Decision lands the row stays `open` and the public Member
// Directory ⛔ may not go live. ⛔ Direct database manipulation still MUST NOT be described as
// normal manual operation. ⚠ This is a DIRECTIVE, ⛔ not the "ungated by UI, mirroring 11a.1's
// posture" framing that stood here — 11a.1's posture was not ruled on; this one was.
// ── Bumped 38 → 39 at Story 11b.3a / Decision 2026-09-02-183 cl.1-3 — added ONE key: 46 → 47 ──
// `pariwar.manage_nominee_bank_masking` — the per-Pariwar NOMINEE-BANK MASKING SCHEDULE write key.
// Checked at `dimension: 'pariwar'` (value = scopeTx.pariwarId — the
// pariwar.manage_public_name_presentation / pariwar.manage_directory_publication precedent, same
// mechanism, same reasoning).
//
// ⭐ Granted to `super_admin` ONLY, and that is a RULING rather than an authoring choice.
// `2026-09-02-178` (Trustee Panel, Dhiraj Rahul + Kalpana Bharti): `2026-08-28-160` cl.10(b)'s
// *"Trust-Admin controlled, per Pariwar"* spoke to **AUTHORITY** and means the **TRUST**, ⛔ NOT a
// Pariwar Admin. `2026-08-19-136` cl.3's two-axis separation is FOLLOWED, ⛔ not departed from: the
// knob is **per-Pariwar in SCOPE, central in AUTHORITY** — exactly like the public-name control, so
// the two are now ALIGNED rather than divergent.
// ⛔⛔ `pariwar_admin` is **FORECLOSED**. Granting it "for symmetry" with the neighbouring
// pariwar-dimension content keys is precisely the *"reverse a ratified ruling by way of a catalog
// edit"* move the presentation key's own note warns about — it would need its own Panel decision.
// ⛔ NOT district_admin / state_trustee — inert in both directions (a district ceiling cannot satisfy
// a pariwar check; a state ceiling is broader than the gate) [[project_rbac_geo_scope_containment]].
//
// ⚠⛔ A NEW KEY, ⛔ NOT AN OVERLOAD OF `pariwar.manage_public_name_presentation` — `2026-09-02-183`
// cl.1. The two are the same CLASS under the same AUTHORITY (`-178` cl.2) but are DIFFERENT GOVERNED
// ACTS: the form a member's name takes on a public page, versus how long a family's bank account
// number stays visible after a drive closes. One key meaning two unrelated things is the drift a
// catalog exists to prevent, and that key's doc-block forbids widening it "for symmetry".
// ⭐ They CROSS-REFERENCE (see the note above this one) — that is the correct relationship.
//
// NOT step-up-gated. Accountability is the REQUIRED rationale + actor + display snapshot on the
// schedule row + the §1.5 hash-chain audit line, which
// `packages/domain/src/claim/nominee-bank-masking-policy.ts` refuses to skip. The UNAUTHENTICATED
// public read (apps/public → apps/api) touches NO key: it resolves the effective window to decide a
// projection, exactly as it reads any other public config.
// ⭐ THE ADMIN UI SHIPS WITH THE KEY, at `/p/$pariwarId/nominee-bank-masking` (Story 11b.3a AC5) —
// ⚠ the project's FIRST self-serve presentation-toggle UI (11a.1 shipped none, by design).
// ⚠⛔ AND A CHANGE IS ⛔ NOT IMMEDIATE: the public page is edge-cacheable at `s-maxage=300`, so the
// previous projection — which may be a FULL ACCOUNT NUMBER — keeps being served from every warm PoP
// for up to five minutes. ⛔ Direct SQL is NOT the operational fallback.
// ACCEPTANCE CONDITION for pariwar_admin: a Panel ruling superseding `2026-09-02-178`. ⛔ Never a
// consistency argument from the neighbouring keys.
// ── Bumped 39 → 41 at Story 11b.13 / Decision 2026-09-06-203 — added TWO keys: 47 → 49 ──────────
// The per-Pariwar DRIVE TARGET pair. `2026-09-04-190` cl.7 (Trustee-ratified — Dhiraj Rahul +
// Kalpana Bharti) splits SETTING the target (cl.7(a), the Pariwar Admin) from REVEALING it
// (cl.7(c), the Super Admin), and `2026-09-04-191` cl.4 makes it a RUPEE figure.
//   · `pariwar.manage_drive_target`            — pariwar-dimension. `pariwar_admin` + super_admin.
//   · `pariwar.manage_drive_target_visibility` — pariwar-dimension. ⛔ `super_admin` ONLY.
// +1 PER KEY (the `feature_flag.view`/`.flip` and `pariwar.view_custom_fields`/`.manage_custom_fields`
// two-key precedent), so the count moves 47 → 49 — ⛔ not 48.
//
// ⚠⛔ THE `41` WAS COMPUTED FROM A LIVE READ, ⛔ NOT TRANSCRIBED. Story 6.18 (`ready-for-dev`) bumps
// this SAME counter. `permissions.ts:598` read 39 on 2026-09-06 with 6.18 unlanded ⇒ 39 + 2 = 41.
// ⭐ What `2026-09-06-203` cl.2 rules is **+2 from the live value**; whichever story lands second
// takes the next numbers. ⛔ Do not hard-code 40 in either direction.
//
// ⛔⛔ WHY TWO KEYS AND NOT ONE (D1). cl.7 splits two DIFFERENT GOVERNED ACTS under DIFFERENT
// AUTHORITIES. Under one key granted to both roles, with the reveal route additionally checking the
// role, that split would live inside a HANDLER — where ⛔ no catalog reader, no Panel member and no
// auditor can see it. Under two it is visible HERE. One key meaning two unrelated things is the
// drift a catalog exists to prevent (`2026-09-02-183` cl.1), and the key immediately above forbids
// widening itself "for symmetry" on exactly that ground.
//
// ⭐⭐ AND THE PART A READER WILL OTHERWISE MIS-FILE — WHY GRANTING `pariwar_admin` HERE IS ⛔ NOT
// THE MOVE THE KEY IMMEDIATELY ABOVE FORECLOSES.
// `pariwar.manage_nominee_bank_masking` says in terms that granting `pariwar_admin` "for symmetry"
// with the neighbouring pariwar-dimension content keys is the *"reverse a ratified ruling by way of
// a catalog edit"* move, with **a Panel ruling** as its acceptance condition.
//   (1) That condition IS met on its own terms — `-190` cl.7(a) is a Panel ruling naming the
//       Pariwar Admin as the setter. ⛔ This is NOT a consistency argument from the neighbours.
//   (2) ⭐ But the real ground is NARROWER, and it is the one that matters: BOTH foreclosing
//       precedents govern **DISCLOSURE**. The public-name mode decides WHAT a public page shows;
//       the masking window decides HOW LONG it keeps showing it. `2026-09-02-178` correctly put
//       that authority centrally.
//       ⇒ **SETTING the drive target discloses ⛔ NOTHING.** `-190` cl.7(b) makes the figure
//         invisible to members and to the public, and Story 11b.13 renders it NOWHERE. A Pariwar
//         Admin recording what their own drive needs to raise changes nothing any reader can see.
//       ⇒ **REVEALING it IS a disclosure act — and cl.7(c) keeps that super_admin-only**, which is
//         why the visibility key's grant is byte-identical in shape to the two keys above.
//   ⇒ `2026-08-19-136` cl.3's two-axis rule is FOLLOWED, ⛔ not departed from: this control is
//     per-Pariwar in SCOPE, Pariwar-Admin in OPERATIONAL authority, and CENTRAL in DISCLOSURE
//     authority.
// ⛔⛔ THEREFORE `2026-09-02-178` STANDS UNTOUCHED and the masking key's `pariwar_admin` FORECLOSURE
// STANDS UNTOUCHED. A future story wanting `pariwar_admin` on THAT key still needs its own Panel
// ruling — ⛔ this bump is NOT a precedent for it, because the ground here is "the act discloses
// nothing", ⛔ never "the neighbouring keys should match".
//
// ⛔ NOT district_admin / state_trustee on either key — inert in both directions (a district ceiling
// cannot satisfy a pariwar check; a state ceiling is broader than the gate)
// [[project_rbac_geo_scope_containment]]. NEITHER is step-up-gated; accountability is the required
// rationale + actor + display snapshot + §1.5 audit line on the versioned schedule row.
// ⚠ THE SUBSTRATE SPLITS TOO (D2, `-203` cl.5): `pariwar_drive_target_schedule` (versioned,
// pariwar_admin-written) and `pariwar_drive_target_visibility` (super_admin-written, both flags), so
// the pariwar_admin write path ⛔ CANNOT NAME A REVEAL-FLAG COLUMN AT ALL.
// ── Bumped 41 → 43 at Story 6.18 / Decision 2026-09-20-228 — added TWO keys: 49 → 51 ────────────
// The NOMINEE NAME CHECK pair. `2026-09-19-226` (Trustee-ratified — Dhiraj Rahul + Kalpana Bharti)
// cl.3 makes the DISTRICT ADMIN the checker of the name on a claim's two bank accounts against the
// nominee(s) the member declared; cl.1 makes the HELPLINE OPERATOR responsible for the match at
// FILING; cl.5 rules the system ⛔ NEVER acts on a mismatch — it only SHOWS two names to a person,
// whose recorded judgement is the only signal that ever exists.
//   · `claim.view_nominee_name_check` — district-dimension. `district_admin` + `verifier` +
//     `pariwar_admin` + `helpline_operator` (+ derived super_admin).
//   · `claim.check_nominee_name`      — district-dimension. ⛔ `district_admin` ONLY (+ super_admin).
// +1 PER KEY (the `feature_flag.view`/`.flip` and `pariwar.manage_drive_target`/`…_visibility`
// two-key precedent), so the count moves 49 → 51 — ⛔ not 50.
//
// ⚠⛔ THE `43` WAS COMPUTED FROM A LIVE READ, ⛔ NOT TRANSCRIBED — the rule the note immediately
// above states about this very story. `permissions.ts` read **41** with **49** keys on 2026-09-20
// (`git diff 5f8d27a0..HEAD -- packages` empty) ⇒ 41 + 2 = 43, 49 + 2 = 51. ⚠ The 2026-09-07
// drive-target note records a PENDING FIRST KEY REMOVAL (`pariwar.manage_drive_target`, unconsumed
// after 11b.14 ruled the figure DERIVES itself) that collides with this bump — it is ⛔ STILL
// UNLANDED and awaiting BigDev's choice of vehicle, so it takes the next numbers from 43/51, ⛔ not
// the other way round. Whichever lands second reads live again.
//
// ⛔⛔ WHY TWO KEYS AND NOT ONE. The READ and the JUDGEMENT are different authorities, and `-226`
// splits them explicitly: cl.1 gives the helpline operator the duty to make sure the names match at
// filing (so they MUST be able to see both), while cl.3 reserves the REVIEW of a mismatch to the
// District Admin. Under one key, either the helpline operator could record the Trust's verdict, or
// the operator could not see the names they are accountable for. The `feature_flag.view`/`.flip`
// ground is exactly this: the visibility requirement is deliberately BROADER than the write
// requirement, and an umbrella key collapses the two. It is also the 6.10/6.11
// `claim.verify`-read/`claim.approve`-write separation applied one level down.
//
// ⭐ WHY `pariwar_admin` AND `helpline_operator` ARE ⛔ NOT INERT HERE — the question
// [[project_rbac_geo_scope_containment]] forces, and the reason this differs from 10.3's refusal to
// seed district_admin on a pariwar gate. The asymmetry runs ONE WAY: a NARROWER grant cannot satisfy
// a BROADER check. These keys are checked at `dimension: 'district'` — the NARROW end — and
// `scope.ts:286-288` states it outright: *"A pariwar-ceiling grant covers every geo target within the
// (already active-Pariwar-filtered) tenant"* ⇒ `return true`. So a `pariwar`-ceiling role passes a
// district-dimension check and both grants are LIVE capabilities, ⛔ not seeded falsehoods.
// ⚠ THE ONE HOLE, RECORDED: `scope.ts:235` fails closed on a null target value, so a claim whose
// deceased member has ⛔ no derivable posting district is unreachable for EVERY holder of these keys,
// pariwar-ceiling ones included. That is the pre-existing `claim.verify` behaviour (6.10), ⛔ not
// something this story introduces or fixes.
//
// ⛔ NOT `state_trustee` on EITHER key — the 6.10 `claim.verify` disposition is unchanged and is
// followed, ⛔ not re-litigated: a `state`-ceiling grant reaches a district target only where the
// Pariwar has published a tree carrying that edge (ADR-0038, Story 1.18), and Story 6.10 declined the
// grant even after that resolver shipped, because reachability moved and role composition did not.
// ⭐ `-226` cl.5 names DA / PA / Super Admin as the audience for the HIGHLIGHT and names the District
// Admin alone as the checker; the State Trustee is in neither list.
// ⛔ AND `claim.verify` IS NOT WIDENED to cover this read. It gates the verifier CONSOLE's bounded
// compound read; the names are a Tier-1 decrypt of a SECOND living subject (the nominee) on its own
// route, and folding them under `claim.verify` would hand every console reader a nominee's plaintext
// name as a side effect of reading claim signals. A new key is the only way that stays visible here.
// ── Bumped 43 → 47 at Story 6.20 / Decision 2026-09-21-241 §2 — added FOUR keys: 51 → 55 ──────────
// The nominee-declaration history keys. `2026-09-20-235` Y makes the DISTRICT ADMIN decide which
// declaration versions stand against the certificate date; `-236` Z makes a genuine-mistake correction
// need TWO approvals in order (District Admin, then Pariwar Admin); `-237` cl.3 (CC2) lets the HELPLINE
// OPERATOR raise one on the family's behalf. +1 PER KEY (the 6.18 two-key precedent) ⇒ 43 + 4 = 47 and
// 51 + 4 = 55, both READ LIVE on 2026-09-23 at `36129696` (⛔ not transcribed from `-241`, which read
// them at `1359b9e3`). `defaultRoleBundles` stays 13 — ⛔ no new role.
//   (1) `claim.determine_nominee_declaration` — district-dimension, `district_admin` (+ super_admin).
//   (2) `claim.approve_nominee_correction_district` — district-dimension, `district_admin`.
//   (3) `claim.approve_nominee_correction_pariwar` — pariwar-dimension, `pariwar_admin`.
//   (4) `claim.raise_nominee_correction` — pariwar-dimension, `helpline_operator`.
// ⚠ THE AUTHORITY IS SPLIT: `-236` consequence 2 authorises only (2) and (3) (*"Two new permission keys
// are likely owed for the correction's two steps"*); (1) and (4) rest on `-195` cl.2 alone, each with
// its reuse-check below and in `-241` §2.
// ⭐ The timeline READ reuses `claim.view_nominee_name_check` — same four holders, same class of
// living-subject PII (a nominee's decrypted details) ⇒ ⛔ no fifth key.
// ⛔ NOT `state_trustee` on any of the four: the pariwar keys are RANK-ORDER BLOCKED for it (scope.ts),
// and the district keys follow the 6.10 `claim.verify` disposition.
// ── Bumped 47 → 48 at Story 6.21a / Decision 2026-09-25-244 (D13) — added ONE key: 55 → 56 ─────────
// `claim.review_death_certificate` — the District Admin's ACCEPT / REJECT verdict on a claim's death
// certificate (`2026-09-20-235` Y: *"only certificate with clear date is acceptable"*). District-dimension,
// `district_admin` (+ super_admin, derived — ⛔ no explicit grant). Minted IN `-244` (the `-195` cl.2
// discipline), ⛔ never inside the build. 47 / 55 were READ LIVE on 2026-09-25 at `e4b565d9`. The history
// read reuses `claim.verify` (its holders already see the certificate and its OCR date) ⇒ ⛔ no second key.
// `defaultRoleBundles` stays 13 — ⛔ no new role. ⛔ NOT `state_trustee` (the 6.10 disposition).
// ── Bumped 48 → 49 at Story 6.19b / Decision 2026-09-28-265 §2 (keys (1) and (7)) — added TWO keys: 56 → 58 ────
// Minted IN `-265` (the `-195` cl.2 discipline — decided in the author-commit, minted by the slice that uses them),
// ONE bump for both (the 6.18 two-key precedent). 48 / 56 were READ LIVE on 2026-09-29 at `1dbc9248` (⛔ not
// transcribed from `-265`'s forecast, read at `0751cdd0`). `defaultRoleBundles` stays 13 — ⛔ no new role.
//   (1) `claim.record_correction_letter` — district-dimension, `district_admin` (+ derived super_admin).
//   (7) `claim.change_correction_must_act` — district-dimension, `district_admin` (+ derived super_admin).
// ⛔ NOT `state_trustee` on either (the 6.10 `claim.verify` disposition). 6.19c mints (2)–(6) + (8) at 49 → 50.
// ── Bumped 49 → 50 at Story 6.19c / Decision 2026-09-28-265 §2 (keys (2)–(6) and (8)) — added SIX keys: 58 → 64 ────
// Minted IN `-265` (the `-195` cl.2 discipline), ONE bump for all six (the 6.18 two-key precedent). 49 / 58 were READ
// LIVE on 2026-10-01 at `f079dc56` (6.19c Task 0 — ⛔ not transcribed from `-265`'s forecast). `defaultRoleBundles`
// stays 13 — ⛔ no new role. The names are the developer's (D8: *"Names are the developer's"*).
//   (2) `claim.request_correction_closure`    — district-dimension, `district_admin` (+ derived super_admin).
//   (3) `claim.decide_correction_closure`     — pariwar-dimension, `pariwar_admin` (+ derived super_admin).
//   (4) `claim.decide_escalated_closure`      — pariwar-dimension, `super_admin` ONLY (⛔ no `roles.ts` const — the
//                                               drive-target precedent: super_admin derives every catalog key).
//   (5) `claim.review_escalated_closure`      — pariwar-dimension, `super_admin` ONLY (likewise).
//   (6) `claim.confirm_refile`                — PER-REQUEST dimension (`district` for `district_admin`, `pariwar` for
//                                               `helpline_operator` — the `resolveQueueScopeStash` precedent).
//   (8) `claim.record_no_correction_needed`   — district-dimension, `district_admin` (+ derived super_admin).
// ⛔ NOT `state_trustee` on any (the 6.10 `claim.verify` disposition; the pariwar keys are RANK-ORDER BLOCKED for it).
// ⭐ A direction RESPONSE needs ⛔ no key (D8): the actor must be the NAMED directee AND hold
// `claim.view_nominee_name_check` — an identity check, ⛔ a capability.
//
// ⭐ Story 6.23a (NW17; author-commit `2026-10-04-278`) — 50 → 51, ONE key: `approval_warning_reason.manage`
// (pariwar-dimension; `super_admin` ONLY — it derives every catalog key, so `roles.ts` gets ⛔ no const: *"⛔ Do not
// 'complete the pair'"*). The Super Admin adds a WARNING REASON to their Pariwar's list, or replaces one with a newer
// one — ⛔ never edits, ⛔ never deletes. REUSE CHECK — ⛔ no existing key fits: `niyamavali.*` is the MEMBER-VISIBLE
// rulebook's review workflow, `pariwar.amend_rule` amends rule clauses; the reason list is staff tooling with its own
// append-only shape. `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 6.36c (author-commit `2026-10-14-330` SW9 A / SW16; built to `2026-10-16-342`) — 51 → 52, THREE keys (65 → 68),
// ONE bump (the 6.18 two-key precedent). 51 / 65 READ LIVE at `301d96d8` (⛔ transcribed). All pariwar-dimension:
//   · `workplace.manage` — `super_admin` ONLY (derived — ⛔ no `roles.ts` const; the `approval_warning_reason.manage`
//     precedent): the Super Admin ADDS an office or a school the import missed, and renames / delists / relists a STAFF row.
//     ONLY the Super Admin adds (SW9 A; `-133` cl.2's posture applied by analogy — ⛔ a ruling on this list).
//   · `workplace.review` — `pariwar_admin` (+ derived super_admin): the *"isn't listed"* queue — SUGGEST a listed entry
//     in the request's district, or close an entry that names ⛔ real workplace. A suggestion decides ⛔ nothing: only
//     the MEMBER's *"Yes"* writes a posting (I2).
//   · `known_people.run_campaign` — `pariwar_admin` (+ derived super_admin): start / end a short campaign that shows an
//     in-app card; it sends ⛔ nothing to any phone (`-307` §2 item 4).
// REUSE CHECK — ⛔ no existing key fits: `approval_warning_reason.manage` is a claim-approval list; `pariwar.manage_*` are
// presentation / rule keys; `banner.manage` is a two-person-published text banner (⛔ the campaign's carrier).
// ⛔ NOT `district_admin`, `state_trustee`, `block_admin` on any (inert in both directions —
// [[project_rbac_geo_scope_containment]]). `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 11b.4 (author-commit `2026-10-24-398` MA7; ratified core `-391` Confirm 1 A) — 52 → 53, ONE key (68 → 69):
// `memorial.review` — pariwar-dimension; `trustee_panel` (+ derived super_admin). The Trustee Panel reads a family's memorial
// (every version, the history view), approves it, leaves parts out (each with one of MA6's four reasons) or says no, and may
// withdraw its own approval (MA16). ⛔ There is ⛔ no edit: no act and no input field carries the family's words. REUSE CHECK —
// ⛔ no existing key fits: `member.moderate` sanctions a MEMBER (the family author is ⛔ not one — Trap 1), `news.manage` is an
// editor. ⛔ NOT `pariwar_admin` (Confirm 1 chose the Panel role over the Trustee-Lite reading of "trustees"), ⛔ NOT
// `state_trustee` / `district_admin` (a state/district-ceiling grant is INERT on a pariwar-dimension key —
// [[project_rbac_geo_scope_containment]]). `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 11b.4a (author-commit `2026-10-27-412` §2 — MP6; ⛔ not covered by the `-210` cl.2 delegation) — 53 → 54, ONE key
// (69 → 70): `memorial.takedown` — pariwar-dimension; `helpline_operator` (+ derived super_admin). The helpline records a
// nominee's take-down request AFTER calling them back (MP7) and decides it: `taken_down` withdraws every un-withdrawn version
// (admin step-up `memorial_takedown`), `kept` / `superseded` change nothing public. ⚠ A DEPARTURE from the 10.21 pattern
// (`-107` cl.1b: *"The Helpdesk Operator may intake / verify / route but may NOT execute"* — a DPDPA data-rights ruling), on
// the authority of `-392` item 4 (Trustee-ratified, kept by `-395`): *"removed within 7 days, by the helpline operator"*.
// REUSE CHECK — ⛔ no existing key fits: `memorial.review` is the Trust's act (the Panel), `claim.manage_dpdpa_consent` revokes
// a consent row, `helpdesk.respond` writes a ticket. `defaultRoleBundles` stays 13 — ⛔ no new role.
// ⭐ Story 11b.5b (author-commit `2026-12-10-574` KR4 (a); `-428` PQ2 B, `-575`) — the SAME key also lets the helpline remove ONE
// name from a memorial's family list at that named person's own request (a narrower public-page change than the take-down; the
// admin step-up `memorial_takedown_kinship_removal`, its own context). ⛔ No new key, `PERMISSION_CATALOG_VERSION` unchanged.
//
// ⭐ Story 5.8b (author-commit `2026-10-28-415` FS17 (a); Panel `2026-10-28-414` Q1 A: *"build a switch that can be turned on/off
// by Superadmin"*) — 54 → 55, ONE key (70 → 71): `degraded_mode.switch_bridge_sms` — global-dimension; `super_admin` ONLY
// (derived — ⛔ no `roles.ts` const: the `approval_warning_reason.manage` precedent, *"⛔ Do not 'complete the pair'"*). The Super
// Admin turns the bridge's cycle-open TEXT on or off for every Pariwar, with a required reason; the declaration itself stays
// `pariwar.declare_degraded_mode`'s. REUSE CHECK — ⛔ no existing key fits: `pariwar.declare_degraded_mode` is held by
// `pariwar_admin` too (the Panel named the Super Admin), `feature_flag.flip` likewise (`-415` FS17 (c)). 54 / 70 READ LIVE at
// `64e01121`. `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 6.33 (author-commit `2026-10-30-421` QE6 (A); the Panel's chain `2026-10-10-304` Q7 / Q8; the Trustee-Lite reading
// RATIFIED by `2026-10-30-422` Q1 A) — 55 → 56, THREE keys (71 → 74), ONE bump:
//   · `questionnaire.propose` — pariwar-dimension; `pariwar_admin` (+ derived super_admin): read the Pariwar's versions and
//     PROPOSE a new version of the neighbours' or the inspector's questionnaire, and WITHDRAW one's own proposal.
//   · `questionnaire.approve` — pariwar-dimension; `pariwar_admin` (+ derived super_admin) ACTING AS TRUSTEE-LITE for the
//     ruled "State Trustee" step (the 6.13 `cycle.freeze` / 6.14 `claim.r9_vote` posture, `-305` §1 (c)): APPROVE (with the
//     Hindi and classification ticks) or RETURN a proposal. ⭐ The approver MAY be the author (`-304`'s reading: *"a Pariwar
//     Admin's proposal or their own"*) — the second person is the Super Admin at make-live; ⛔ a distinct-approver rule (Q8 A,
//     ⛔ taken).
//   · `questionnaire.publish` — GLOBAL-dimension (`requireGlobalPermission`); `super_admin` ONLY (derived — ⛔ a `roles.ts`
//     const, the `degraded_mode.switch_bridge_sms` precedent): make a version live for one Pariwar or all, modify at
//     make-live, add a question directly and make it live, revert a Pariwar — *"No additional Permission required for
//     Superadmin"* (`-304` Q7 / Q8) is automatic.
// REUSE CHECK — ⛔ no existing key fits: `survey.*` are member surveys (a different instrument, ⛔ a claim's evidence),
// `niyamavali.*` the rulebook's draft → publish, `approval_warning_reason.manage` a claim-approval list. ⛔ NOT `state_trustee`
// on any: its `state` ceiling can ⛔ never satisfy a `pariwar`-dimension check — an INERT grant (scope.ts §RANK-ORDER;
// [[project_rbac_geo_scope_containment]]); ⛔ NOT `trustee_panel` (the trust-wide Panel as per-version approver is Q8 B,
// ⛔ taken). `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 12.2 (author-commit `2026-11-01-433` QE2; `-210` cl.2 puts a key OUTSIDE the delegated enum-mint class, so it is
// recorded there with its holder set) — 56 → 57, ONE key (74 → 75): `module.manage` — pariwar-dimension; `pariwar_admin`
// (+ derived super_admin). Gates every Story 12.2 module route: author a partner offer as a `draft`, register a partner,
// publish (a NON-author, with step-up — the key doubles as the surface's tone-review key, the `banner.manage` /
// `news.manage` variance) and withdraw. Any module may target the whole Pariwar, so only Pariwar-wide authority may author
// one. ⛔ NOT `district_admin` / `state_trustee` (a narrower grant is INERT against a pariwar key — scope.ts §RANK-ORDER),
// ⛔ NOT `trustee_panel`. ACCEPTANCE CONDITION for a narrower grant (recorded, ⛔ built): a module gains a server-derived geo
// scope AND the gate moves to that dimension, checking EVERY scope value with `rbac.checkPermission` + the request's tree
// resolver. 56 / 74 READ LIVE at `36b489c9` (v57 was contested by 14-3 / 6-39 / 6-22 — none had committed it).
// `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 6.22 (author-commit `2026-11-01-438` item 5; `-210` keeps a key OUTSIDE the delegated enum-mint class, so both
// are recorded there with their holder sets) — 57 → 58, TWO keys (75 → 77), ONE bump: the fraud register's investigation.
//   · `claim.flag_fraud` — PARIWAR-dimension (the house shape for a pariwar-ceiling operator key: `claim.file`,
//     `claim.raise_nominee_correction`; ⛔ resolver); `helpline_operator` (+ derived super_admin). Gates the flag AND the
//     helpline's per-member list of the claims naming a member (DL5). `-238` cl. 3 *"operator flags"*.
//   · `claim.record_fraud_finding` — DISTRICT-dimension (the deceased's server-derived posting district —
//     `resolveNomineeNameCheckDistrict()`); `district_admin` (+ derived super_admin); step-up `FRAUD_FINDING_STEP_UP_CONTEXT`.
//     Gates the finding (innocent / guilty), the District Admin's work-list, and the console read's note un-withholding.
//     `-238` cl. 3 *"District Admin verifies and confirms"*.
// `super_admin` derives BOTH — the domain refuses the same ACTOR for the flag and the finding
// (`fraud_investigation.finder_is_flagger`), which also bites one person granted both roles. 57 / 75 READ LIVE at `91ea2c81`
// (v58 contested by 6.39 / 14-3 — neither had committed it). `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 13.1 (the Panel's ruling `2026-11-03-441` Q1 A — *"District Admin may add a field worker … Pariwar Admin will
// fill in"*; the key's per-act SHAPE and `district` dimension are the author-commit `2026-11-03-442` QE10; a `-059` B(3)
// field-worker permission, ratified with its feature set) — 58 → 59, ONE key (77 → 78): `field_worker.register` —
// DISTRICT-dimension (the target is the worker's REPORTING district from the request body — QE9 / QE17; a `district`
// grant covers ONLY its own district, a `pariwar` grant every in-tenant district — scope.ts rule 5); `district_admin` (the
// Panel's primary manager — its own district) and `pariwar_admin` (the fill-in — any district) (+ derived super_admin).
// Gates the ONE route that registers a worker and allocates their attribution code. ⛔ NOT `state_trustee` (its bundle
// lacks it — with a geo tree a state grant CAN reach a district target, so the refusal is the bundle, ⛔ inertness), ⛔ NOT
// `trustee_panel` (not ruled), ⛔ NOT the `field_worker` role (its own-read key is Story 13.3's, C1). Every OTHER field-worker
// act gets its own key from the story that builds its route (13.1a approval / code read; 13.1c move / suspend / reactivate
// / terminate; 13.1d move requests). REUSE CHECK — ⛔ `pariwar.provision`, `member.moderate` / `member.suspend`,
// `module.manage`, `workplace.manage`, `known_people.run_campaign`. 58 / 77 READ LIVE at `268d86b5` (⚠ 14-3 holds a `<CAT>`
// placeholder — the bump is +1 from whatever `main` holds when this lands). `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 13.1a (author-commit `2026-11-04-446` AD6, BigDev's Q-2 "yes"; WHO approves is the Panel's `2026-11-03-443` Q4 A;
// each a `-059` B(3) field-worker permission — built on the default, the Panel's NON-BLOCKING confirm outstanding, roster
// Row 48 leg (i)) — 59 → 60, THREE keys (78 → 81), ONE bump: `field_worker.approve` (approve a registered worker — records
// `kyc_completed` + `activated` in one transaction; `pariwar_admin` ONLY), `field_worker.read_code` (read an ACTIVE worker's
// attribution code by hand, audited) and `field_worker.view` (the worker list with decrypted names, one worker's identity with
// the mobile; audited) — the last two `district_admin` (own district) and `pariwar_admin` (any district). All three
// DISTRICT-dimension (the target is the worker's CURRENT reporting district, read by a pre-gate loader; the list gates at
// `pariwar` when no district is named — AD4) (+ derived super_admin). ⛔ NOT `state_trustee` (its bundle lacks them),
// `trustee_panel`, `helpline_operator`, nor the `field_worker` role (its own-read key is 13.3's). The THIRD key exists because
// the reads need a gate: `register` conflates adding with seeing, `read_code` seeing people with seeing codes, `approve` would
// lock the District Admin out of their own workers. REUSE CHECK — ⛔ `field_worker.register` (adds a worker), `member.*`
// (members), `module.manage`, `workplace.manage`, `known_people.run_campaign`, `pariwar.provision`. 59 / 78 READ LIVE at
// `99a01805` (⚠ 14-3 holds a `<CAT>` placeholder — +1 / +3 from whatever `main` holds when this lands). `defaultRoleBundles`
// stays 13 — ⛔ no new role.
//
// ⭐ Story 13.1c (author-commit `2026-11-07-453` AD5, BigDev's Q-5 A; CONFIRMED as built by the Panel, `2026-11-07-454` Q7 A:
// "Move: the Pariwar Admin only. Suspend, reactivate, end and read the history: the District Admin of the worker's current
// district, and the Pariwar Admin"; each a `-059` B(3) field-worker permission — roster Row 50 (a) MET) — 60 → 61, FIVE keys
// (81 → 86), ONE bump: `field_worker.move` (move a worker to another REPORTING district directly — `field_worker.posted`;
// `pariwar_admin` ONLY, the Panel's `-443` Q1 A), `field_worker.suspend`, `field_worker.reactivate`, `field_worker.terminate`
// (the lifecycle acts) and `field_worker.read_log` (read a worker's whole event stream) — the last four `district_admin` (own
// district) and `pariwar_admin` (any). All five DISTRICT-dimension (the target is the worker's CURRENT reporting district, read
// by the pre-gate loader) (+ derived super_admin). One key per act (13.1 QE10). ⛔ NOT `state_trustee`, `trustee_panel`,
// `helpline_operator`, nor the `field_worker` role. REUSE CHECK — ⛔ `field_worker.register` (adds; `postFieldWorker` REFUSES
// it), `field_worker.view` (the log is a separate read the Panel confirmed apart), `member.suspend` / `member.moderate`
// (members). 60 / 81 READ LIVE at `bb4d8620`. `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 13.1d (author-commit `2026-11-08-458` AD5; CONFIRMED as built by the Panel, `2026-11-08-459` Q1 A: "Ask: a District
// Admin of either end. Answer: a District Admin of the other end, never the one who asked. Settle: the Pariwar Admin. Read: the
// District Admins of either end, and the Pariwar Admin."; each a `-059` B(3) field-worker permission — roster Row 51 (a) MET) —
// 61 → 62, FOUR keys (86 → 90), ONE bump: `field_worker.request_move` (open a move request from either end, and withdraw it) and
// `field_worker.answer_move_request` (accept or refuse one from the other end — the acceptance moves the worker, so it is the
// SECOND entry of `FIELD_WORKER_MOVE_PERMISSION_KEYS`) — `district_admin` ONLY; `field_worker.settle_move_request` (close a
// request that has gone to the Pariwar Admin) — `pariwar_admin` ONLY; `field_worker.read_move_requests` (the request list and
// one request's detail) — `district_admin` (either end) and `pariwar_admin` (any). All four DISTRICT-dimension (+ derived
// super_admin). ⛔ `pariwar_admin` for request / answer (it moves directly — `field_worker.move`). REUSE CHECK — ⛔
// `field_worker.move` (the DIRECT move, Pariwar Admin only — `-454` Q7 A, unchanged), `field_worker.view` / `.read_log` (a
// worker the reader manages; the officer at the other end does not), `workplace.manage` (members' postings). 61 / 86 READ LIVE
// at `43deb5d2`. `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 13.1f (author-commit `2026-11-16-464` AD10, BigDev's Q-1 A and Q-4 A; each a `-059` B(3) field-worker permission built on
// the default, its confirm Question 5 of the Panel note — roster Row 52 (a); `-210` cl. 2 authorises none of them) — 62 → 63, FOUR keys
// (90 → 94), ONE bump: `field_worker.undo_ending` (undo an ending made by mistake — `field_worker.ending_undone`; `pariwar_admin` ONLY,
// the Panel's `-454` Q1 A "The Pariwar Admin may undo"); `field_worker.hear_ending_appeal` (lodge, decide and withdraw an appeal the
// PARIWAR ADMIN hears — a District Admin's ending; `pariwar_admin`); `field_worker.hear_ending_appeal_as_panel` (the same for an appeal
// the TRUSTEE PANEL hears — a Pariwar Admin's or a super admin's ending; `trustee_panel` ONLY, never acted on from a `global` grant —
// a SEPARATE key so the record shows the Panel acted, the 10.22 reason); `field_worker.read_ending_appeals` (the appeal list, the
// eligible list and one worker's appeals) — `district_admin` (the worker's district), `pariwar_admin`, `trustee_panel`. All four
// DISTRICT-dimension (+ derived super_admin). REUSE CHECK — ⛔ `field_worker.terminate` (the opposite act), `member.restore_terminated`
// / `member.decide_moderation_appeal` (members), `field_worker.read_log` (the worker's stream, not the appeal's). 62 / 90 READ LIVE at
// `5ede00c4`. `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 14.3 (author-commit `2026-11-20-467` DL3) — 63 → 64, ONE key (94 → 95): `breach.manage` — the trust-wide personal data
// breach register (`/api/v1/data-protection/…`): open an incident, append an entry, read the list / one incident / the signals /
// the members-on-record count. Read AND write under the one key. GLOBAL-dimension (`requireGlobalPermission`); `super_admin` ONLY
// (derived — ⛔ a `roles.ts` const, the 5.8b / 6.33 precedent). ⛔ `dpo` role, ⛔ `auditor` grant (`2026-08-14-106` item 8 stands).
// `-059` B(3) names Finance Officer / Media-Comms / Field Worker / Helpline Operator additions — this key is granted to none of
// them; `-210` cl. 2 authorises no key and is not relied on. REUSE CHECK — ⛔ `audit.verify` (the integrity page; a breach record is
// not an audit read), ⛔ `member.data_rights` (one member's rights request, pariwar-dimension). 63 / 94 READ LIVE at `a7c99c6a`.
// `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 6.39 (author-commit `2026-11-21-472` DL7) — 64 → 65, ONE key (95 → 96): `claim.check_membership` — the District
// Admin's MEMBERSHIP CHECK before any drive (`2026-10-31-424` Q1 (a) C: an identity nobody has checked *"is checked first, by
// staff"*; `2026-10-31-430` Q1 B: *"staff compare the date of death on the certificate with the date the fee was paid"*). Gates
// the preview read AND the write (`GET` / `POST …/admin/claims/:claimCaseId/membership-check`). DISTRICT-dimension, against the
// deceased's server-derived posting district; `district_admin` (+ derived super_admin). "Staff" is the Panel's word; WHICH staff
// is the author's (`-472` DL7) — the person who already accepts the certificate. `-210` cl. 2 authorises no key and is not relied
// on. REUSE CHECK — ⛔ `claim.review_death_certificate` (admitting a DOCUMENT; a separate act deserves its own grant and audit,
// and a later separation of duties needs it), ⛔ `claim.approve` (approving a CLAIM — and a verifier holds it), ⛔ `claim.verify`
// (a verifier holds it; the check is the District Admin's), ⛔ `claim.record_fraud_finding` (an investigation's outcome).
// 64 / 95 READ LIVE at `9f5e2c84`. `defaultRoleBundles` stays 13 — ⛔ no new role. ⛔ NOT `state_trustee` (the 6.10 disposition).
//
// ⭐ Story 3.13 (author-commit `2026-11-25-501` DL6, amended by `2026-11-25-503` DL6a) — 65 → 66, TWO keys (96 → 98), ONE bump:
//   · `member.validate_identity` — staff CHECK a typed-in identity while the member is alive (PRD FR-2's "trustee validation";
//     `2026-11-25-502` Q1 A: an original photo ID, in person or on a video call). Gates the identity-check DETAIL (the KYC name,
//     date of birth and photo — one audited view) and the RECORD (confirmed / not confirmed). `district_admin` (against the
//     member's server-derived CURRENT posting district) and `pariwar_admin` (any district — the Trustee-Lite who acts for "the
//     trustee" in v1) (+ derived super_admin). The gate's DIMENSION moves with the caller (a member with no posting is checkable
//     only by a pariwar-ceiling caller — a fixed district gate would refuse everyone, `scope.ts` `scopeContains`).
//   · `member.reveal_mobile_for_identity_check` — the member's FULL mobile, ONE press at a time, every showing audited (⛔ the
//     number in the line), ONLY while the member is awaiting a check ("for this purpose" — `-502` Q3 B, widened by the Panel to
//     field workers, verifiers, helpline operators and Block Admins). Also READS the queue (⛔ PII on it). `district_admin`,
//     `pariwar_admin`, `verifier` (district ceiling) and `helpline_operator` (pariwar ceiling) (+ derived super_admin).
//     ⛔ `field_worker` (no worker login when this was written; Story 13.3a's worker app holds `self` keys only) and ⛔ `block_admin` (a member has ⛔ block — `member-geo/resolve.ts`
//     `no-member-attribute`, permanent; a block grant could never satisfy a district or pariwar check) — an INERT grant is
//     refused (the house rule); both DEFERRED (`deferred-work.md` PQ3a / PQ3b) and the Panel TOLD (`-503`, R3).
// "Trustee" is the PRD's word; WHICH staff is the author's (`-501` DL6) — the Panel saw who checks in the note it ruled. `-210`
// cl. 2 authorises no key and is not relied on. REUSE CHECK — ⛔ `claim.check_membership` (death-time, claim-keyed), ⛔
// `member.moderate` (a sanction), ⛔ `member.view_validity` (a read of coverage — and it shows a MASKED mobile only). 65 / 96
// READ LIVE at `74839891`. `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 6.39a (author-commit `2026-11-27-510` DL8) — 66 → 67, ONE key (98 → 99): `claim.record_fee_bank_date` — the
// Trust's finance officer RECORDS the date the Trust's own bank statement shows a claim's joining fee arrived, matched to the
// joining payment by its reference (`2026-11-21-473` Q2 B: *"Staff may use the bank's date when the Trust's own bank
// statement shows the money arrived before the death"*; the edges ruled `2026-11-27-511`). Gates the finance officer's list
// (`GET …/admin/fee-bank-dates`, PARIWAR-dimension) and the record (`POST …/admin/claims/:claimCaseId/fee-bank-date`,
// DISTRICT-dimension against the deceased's server-derived posting district — a `pariwar` grant satisfies it, `scopeContains`
// rule 5 — and behind a FRESH step-up, `FEE_BANK_DATE_STEP_UP_CONTEXT`). `finance_officer` ONLY (ceiling `pariwar`)
// (+ derived super_admin). "Staff" is the Panel's word; WHICH staff is the author's (`-474` item 1; `-510` DL8 — a MATCH: the
// role that already reviews payment references against bank statements, FR-50). ⭐ N7: ⛔ granted to any role holding
// `claim.check_membership`, `claim.approve`, `cycle.freeze` or `claim.r9_vote` (pinned from the bundles in `roles.test.ts`);
// the membership-check writer also refuses the PERSON who recorded the date (`membership_check.same_person`). `-210` cl. 2
// authorises no key and is not relied on. REUSE CHECK — ⛔ `reconciliation.review` (the POOL's nominee-account statement
// review, 9.8 — a different statement and a different act), ⛔ `claim.check_membership` (the District Admin's DECISION — the
// same hand would type the date AND decide), ⛔ `helpdesk.respond` (a ticket reply). 66 / 98 READ LIVE at `6536b8bb`.
// `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 13.3a (author-commit `2026-12-06-554` item 1 / QE14; CONFIRMED by the Panel, `2026-12-06-555` Q3 A: *"Confirm all three, as
// being built, each limited to the worker's OWN data and held by field workers only"* — under `-059` B(3)) — 67 → 68, THREE keys
// (99 → 102), ONE bump: `field_worker.self_read` (the worker reads their OWN home — district and code, `GET /api/v1/field-worker/me`),
// `field_worker.self_read_members` (the people who joined with their code — row 13-3b; NO route in 13.3a) and `field_worker.self_plan`
// (their own visit plan — row 13-3c; NO route in 13.3a). All `self`-dimension (the worker's own registration id); the `field_worker`
// role ONLY (ceiling `self`) (+ derived super_admin, harmless — an admin cannot present a worker token). REUSE CHECK — ⛔
// `field_worker.read_code` / `.view` (officers' reads of OTHER people's records, district-dimension). 67 / 99 READ LIVE at `d113a879`.
// `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 13.3e (the Panel's `2026-12-09-571` item 2 — "Pariwar Admin will be able to edit the number in case of appeal and number is
// being allocated to member" — as WIDENED by the Panel's `2026-12-09-573` Q3 B: "A super admin too, as for the four undo and appeal
// permissions"; the author's `-572` QE2 A) — 68 → 69, ONE key (102 → 103): `field_worker.give_new_number` — give a worker whose appeal
// was allowed while their number belonged to a member a NEW number on the SAME record, which restores them (`field_worker.ending_undone`,
// cause `appeal_allowed_new_number`; `POST …/field-workers/:fieldWorkerId/new-number`). DISTRICT-dimension (the worker's district — a
// `pariwar` grant covers it); `pariwar_admin` (+ derived super_admin — KEPT, ⛔ a global-grant refusal: `-573` Q3 B). `-059` B(3)
// satisfied for BOTH holders by `-573` (Trustee-ratified, DR + KB). REUSE CHECK — ⛔ `field_worker.undo_ending` (a slip's undo: a
// different act, a different cause, and it never changes a number), ⛔ `field_worker.hear_ending_appeal` / `_as_panel` (deciding the
// appeal — the hearer may be the Panel, which never edits a number), ⛔ `field_worker.register` (a NEW record, a new code). 68 / 102 READ
// LIVE at `5af5d54d`. `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 13.4 ("Members brought in"; the author's `2026-12-10-576` QE1 B / RP1; BOTH keys and their holders CONFIRMED by the Panel's
// `2026-12-10-577` Q3 A — `-059` B(3) SATISFIED; the per-member lines' readers are the Panel's `2026-11-27-522` F3 A) — 69 → 70, TWO keys
// in ONE bump (103 → 105): `field_worker.read_brought_in` — the per-member lines of the members a worker brought in, and the code-allocation
// flags — `pariwar_admin` (+ derived super_admin); `field_worker.read_brought_in_counts` — the counts page (worker names + counts, by
// district) — `pariwar_admin` AND `district_admin` (own district: the route gates a `?district=` view at the DISTRICT dimension, the whole
// Pariwar at the `pariwar` dimension) (+ derived super_admin). REUSE CHECK — ⛔ `field_worker.view` (names only, ⛔ member lines, ⛔ counts),
// ⛔ `field_worker.read_code` (a worker's code), ⛔ `member.lookup` (does not exist; the epic's drill-down gate, superseded by F3 A —
// `-523` item 2). 69 / 103 READ LIVE at `ad83cdd8`. `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 14.1 (the disaster window, FR-98; AUTHOR-COMMIT `2026-12-15-594` items 5 and 7 — BigDev's DL5 "One key" and DL7 "Super Admin
// only", on BigDev's own author-commit authority: precedent `-228` cl.1, `-421` QE6; `-210` cl.2 cited ONLY to show a key is outside the
// enum delegation) — 70 → 71, ONE key (105 → 106): `disaster.declare` — propose, confirm (a DIFFERENT account), withdraw (pending) and end
// (active) a disaster window; checked at `dimension: 'pariwar'`. ⭐ HOLDER — as built by 14.1 it was an INTERIM; Story 14.1a (below)
// REPLACES it: `pariwar_admin` holds the key now, the Trustee Panel having ruled PQ4 B (Decision `2026-12-16-595` item 5; roster Row 68
// (d)). The 14.1 residual — two derived-`super_admin` accounts activating a window with nothing recorded — is NARROWED by 14.1a (N1): a
// window rests on a recorded Panel decision that a database trigger checks on every ORDINARY write by any role, the owner included. ⚠ A
// trigger is not a lock: a table owner who disables it, or a superuser who sets `session_replication_role = 'replica'`, still gets
// past it, and the `activated_has_decision` CHECK is `NOT VALID` (docs/disaster-window/README.md rule 6). REUSE CHECK — ⛔
// `cycle.freeze` (the commit the window throttles — a different act; its holders are a found fact, `-305` §1 (c), ⛔ authority over a new act), ⛔
// `pariwar.declare_degraded_mode` (degraded infrastructure, one signer — a different posture). 70 / 105 READ LIVE at `8edd47c2`.
// `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 14.1a (PQ4 B — Decision `2026-12-16-595` item 5, Trustee-ratified: "The Panel decides and records it; two Pariwar Admins then
// carry it out; ending also takes two"; the build in the AUTHOR-COMMIT `2026-12-16-598`, BigDev — DL2 "D-two", DL11 A) — 71 → 72 in ONE
// bump for TWO capability-model changes (the model moves "WHEN A NEW ROLE CAN HOLD AN EXISTING KEY" — roster Row 70 (b)): (1) the
// EXISTING `disaster.declare` is granted to `pariwar_admin` (pariwar dimension) — propose / confirm a pacing window on a recorded
// decision, and propose / confirm / withdraw its early end; (2) ONE new key (106 → 107): `disaster.record_decision` — record, confirm (a
// DIFFERENT trustee account), withdraw and revoke the Panel's decision; `trustee_panel` (pariwar dimension) (+ derived super_admin).
// Holding a key only ADMITS the routes: the domain (and the 0240 triggers) let an account sign only through a `pariwar_admin` grant at
// that Pariwar, and record only through a `trustee_panel` grant — a `super_admin` derives both keys and does neither. This REPLACES
// `-594` DL7 (b)'s "Super Admin only" interim BY NAME (`-595` item 7). REUSE CHECK — ⛔ `disaster.declare` for the record (the recorder
// and the carrier would collapse into one — DL2 B), ⛔ `memorial.review` (a different act). 71 / 106 READ LIVE at `32161a84`.
// `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 6.22d (the fraud register's MEMBER BAN — the sanction `-238` cl. 2–5, `-240` cl. 5, `-477` Q5 A; the build in the AUTHOR-COMMIT
// `2026-12-23-622` DL3 A, BigDev, outside `-210` cl. 2's delegation — the `-438` item 5 / `-598` item 12 precedent; the Panel's `-623`
// ruled the edges) — 72 → 76 as RECORDED in `-622` ("FOUR NEW PERMISSION KEYS (CATALOG 72 → 76)"), FOUR keys (107 → 111), all checked
// at `dimension: 'pariwar'`: `member.refer_fraud_ban` — the Pariwar Admin REFERS a ban on a guilty finding (`pariwar_admin`; no step-up);
// `member.impose_fraud_ban` — a Trustee Panel member IMPOSES or DECLINES it (`trustee_panel` ONLY; step-up `fraud_ban_impose`);
// `member.lift_fraud_ban` — the Super Admin LIFTS it (⛔ role bundle — `super_admin` derives it, as other Super-Admin-only keys do; step-up
// `fraud_ban_lift`); `member.view_fraud_bans` — the register page (`pariwar_admin`, `trustee_panel`; ⛔ `district_admin`: a district
// ceiling never passes a pariwar check). Holding a key only ADMITS the routes: the domain lets an account refer only through a
// `pariwar_admin` grant AT the finding's Pariwar and impose / decline only through a `trustee_panel` grant there (`holdsPariwarRole` —
// a derived / global `super_admin` holds both keys and is refused), and never by a person who took an earlier part (DL4). REUSE CHECK —
// ⛔ `member.moderate` (B: a Pariwar Admin could impose — `-240` cl. 5), ⛔ `member.restore_terminated` (a restore, not a lift),
// ⛔ `claim.record_fraud_finding` (the finding, not the sanction). 72 / 107 READ LIVE at `2962f5d28`. `defaultRoleBundles` stays 13 —
// ⛔ no new role.
//
// ⭐ Story 13.6 (the patterns to check about a field worker's code — FR-86; AUTHOR-COMMIT `2026-12-24-628` QE6 A, one key per act as 13.1
// QE10; the holders CONFIRMED by the Panel, `2026-12-24-630` Q4 A — the `-059` B (3) confirm, roster Row 76 (b)) — 76 → 77 in ONE bump,
// TWO keys (111 → 113): `field_worker.read_signals` — the queue, its open count and a worker's patterns (counts, the worker's name and,
// once reviewed, the finding and its note); `field_worker.review_signal` — record what the officer found (`open → reviewed`, once). Both
// at the DISTRICT dimension (a worker's CURRENT district through `perWorker`; the queue through the list gate — a named district, or the
// whole Pariwar at `pariwar`); held by `district_admin` (own district) and `pariwar_admin` (any) (+ derived super_admin) — `-454` Q7 A's
// holders. REUSE CHECK — ⛔ `field_worker.view` (names only — a pattern adds counts and, once reviewed, a judgement: PQ5), ⛔
// `field_worker.read_brought_in_counts` (the 13.4 page — a different disclosure, F3 A), ⛔ `field_worker.read_log` (the worker's stream — a
// pattern is ⛔ an event, I1), ⛔ `member.moderate` (member subjects only — F9), ⛔ `field_worker.suspend` / `.terminate` (a review DOES
// nothing to the worker — I1). 76 / 111 READ LIVE at `8c84557cb`. `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 6.22f (the fraud flag closed as "the death is real" — `2026-11-21-480` F1 A; AUTHOR-COMMIT `2026-12-25-638` item 1, DL10 A; the
// WHO is the Panel's, `2026-12-25-637` Q2) — 77 → 78 in ONE bump, ONE key (113 → 114): `claim.close_fraud_flag` — close a claim's fraud
// flag as "the death is real" (step-up `fraud_flag_close`), and see that work on the list. DISTRICT dimension (the deceased's server-derived
// posting district); `district_admin` (own district) and `pariwar_admin` (+ derived super_admin). ⚠ Holding it only ADMITS a Pariwar
// Admin: the domain lets them close ONLY where the district's ONLY active District Admin flagged or re-opened the claim
// (`pariwarAdminMayCloseSql`), judged in the write's transaction — else 409 `district_admin_available`. REUSE CHECK — ⛔
// `claim.record_fraud_finding` (it would let a Pariwar Admin find a member innocent or guilty: `-637` ⛔ covers that), ⛔ `claim.flag_fraud`
// (raising a doubt is ⛔ ending one). The one-time re-open (`-639`) reuses `claim.record_fraud_finding` (DL12), ⛔ this key.
// 77 / 113 READ LIVE at `59edbdc04`. `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 6.22c (a nominee who took part in a fraud, and payment on proof of succession — `2026-09-21-240` cl. 4; AUTHOR-COMMIT `2026-12-25-648`
// item 8, DL7 A; the WHO is the Panel's, `2026-12-25-649` Q1, Q3, Q4) — 78 → 79 in ONE bump, FIVE keys (114 → 119):
// `claim.raise_nominee_doubt` — raise a doubt about a nominee (DISTRICT dimension: a District Admin's own district, and the helpline's
// Pariwar-wide grant contains it); checked at `pariwar` it is the HELPLINE's alone, and gates their record of the calls (told, ⛔ reached, a
// review asked for); `helpline_operator`, `district_admin`. `claim.record_nominee_finding` — the finding and the "same person?" answer
// (DISTRICT, step-up `nominee_finding`); `district_admin` (+ derived super_admin: `-649` Q1 (a)). `claim.record_succession_claim` — record a
// person who proves succession, their papers and who gives way (`pariwar`); `helpline_operator`. `claim.decide_nominee_review` (step-up
// `nominee_review`) and `claim.authorise_succession_payment` (step-up `succession_decision`) — `pariwar`; `trustee_panel` ONLY. Those two only
// ADMIT: the domain lets an account act only through a `trustee_panel` grant AT this Pariwar (`holdsPariwarRole` — a derived `super_admin` is
// refused) and never one who had a part in the finding (or, for a payment, in its review or the record). REUSE CHECK — ⛔ `claim.flag_fraud` /
// `claim.record_fraud_finding` (they were ruled for whether the MEMBER is alive; reuse would hand that power to another act without a
// ruling), ⛔ `claim.approve` (⛔ an approval), ⛔ `member.impose_fraud_ban` (a sanction on a member). 78 / 114 READ LIVE at `a4e6ae200`.
// `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 6.39c (one trustee decides about a lapsed membership — `2026-12-25-644` F3 A, `2026-12-26-656` Q2 A; AUTHOR-COMMIT `2026-12-26-654`, DL10) — 79 → 80
// in ONE bump, ONE key (119 → 120): `claim.decide_lapse_exception` — the trustees' list and one case, the claimant's number (step-up `lapse_exception_contact`),
// and the decision (step-up `lapse_exception`). PARIWAR dimension; `trustee_panel` ONLY. It only ADMITS: the domain lets an account decide only through a
// `trustee_panel` grant AT this Pariwar (`holdsPariwarRole` — a derived `super_admin` is refused) and never one who had a part in the refusal. REUSE CHECK — ⛔
// `claim.appeal_vote` / `claim.appeal_review` (the ordinary ladder, whose holders the ruling takes this away from), ⛔ `claim.authorise_succession_payment` /
// `claim.decide_nominee_review` (other questions; a holder of one was never asked about this). 79 / 119 READ LIVE at `305baea30`. `defaultRoleBundles` stays 13.
//
// ⭐ Story 11b.18 (nobody sets a drive's target by hand — `2026-09-07-204` cl.2 and cl.10, Trustee-ratified; AUTHOR-COMMIT `2026-12-28-702` DL1, `-703`) — 80 → 81,
// ONE key FEWER (120 → 119): the FIRST KEY EVER REMOVED. `pariwar.manage_drive_target` (`pariwar_admin` + derived super_admin) let a Pariwar Admin type in a
// drive's target. The system calculates the target (assigned members × the pool's fixed amount) and nothing read the typed one, so the key named a power that did
// not exist. Removed, ⛔ not deprecated: `DEPRECATED_KEY_SUCCESSOR` needs a successor key and there is none. Nothing to clean up: a grant stores a ROLE, ⛔ never
// a key. `pariwar.manage_drive_target_visibility` (who may SEE the target; `super_admin` ONLY) stays. 80 / 120 READ LIVE at `f2c87d4a7`. `defaultRoleBundles` stays 13.
//
// ⭐ Story 13.9 (a field worker starts a registration; the Panel's `2026-12-29-709` Q3 A CONFIRMS it, under `-059` B(3)) — 81 → 82, ONE key (119 → 120):
// `field_worker.self_register` — the worker starts, fills in, lists and stops their OWN drafts, and searches workplaces while doing so. `self`-dimension; the
// `field_worker` role ONLY (+ derived super_admin, harmless: an admin cannot present a worker token). It reads back nothing stored but a name and which
// sections are filled. REUSE CHECK — ⛔ `field_worker.self_plan` (their own visits: nobody else's details), ⛔ `field_worker.self_read_members` (a read, of
// people who are members). 81 / 119 READ LIVE at `3dc7b5ffe`. `defaultRoleBundles` stays 13 — ⛔ no new role.
//
// ⭐ Story 7.21 (two trustees decide the contribution amount — Trustee-ratified `2026-12-27-673` Q1 A, Q2 A; AUTHOR-COMMIT `2026-12-29-707`) — 82 → 83, ZERO keys
// (120 stays): `pariwar_admin` LOSES `pool.fixed_amount_set` and `pool.fixed_amount_emergency`; `trustee_panel` keeps both (+ derived `super_admin`, whom the domain
// and migration 0269 refuse by GRANT). Supersedes `2026-08-16-123` cl.1 in part: the two keys are no longer held concurrently. A role that loses a key is a
// capability-model change, so the version moves. 82 / 120 READ LIVE at `d13a64aab`. `defaultRoleBundles` stays 13.
// ⭐ Story 6.39d (a yearly fee paid before the death but entered after it — `2026-12-26-656` item 12; AUTHOR-COMMIT `2026-12-29-718` DL7 A, DL9) — 83 → 84, ONE
// key (120 → 121): `claim.enter_renewal_reference` — write down the payment reference the family gives, while a lapse holds the claim. DISTRICT dimension;
// `district_admin` and `trustee_panel` (+ derived super_admin); ⛔ `finance_officer`, who must find the reference on the bank statement. It changes no claim and
// proves nothing by itself; while the family's appeal waits the domain also asks for the trustee's office. REUSE CHECK — ⛔ `claim.check_membership` (a trustee
// never records the check), ⛔ `claim.decide_lapse_exception` (a District Admin decides no exception), ⛔ `claim.record_fee_bank_date` (the other half of the two
// people). 83 / 120 READ LIVE at `a3fd2406a` (rebased over row 7-21). `defaultRoleBundles` stays 13.
// ⭐ Story 13.6a (a field worker says they cannot reach a person; the Panel's `2026-12-29-722` Q1 B confirms the WHO and Q2 A the number, `-721` QE5 A the
// shape) — 84 → 85, FOUR keys, ONE bump (121 → 125). `field_worker.self_ask_reach_check` — the worker tells the Trust, and takes it back; `self`-dimension,
// the `field_worker` role ONLY. `field_worker.read_reach_checks` (the officers' list and its open count), `field_worker.close_reach_check` (record one of three
// closed answers, once) and `member.reveal_mobile_for_reach_check` (the person's full number, one audited press at a time, only while the question is open) —
// district-dimension, by the WORKER's current district; `pariwar_admin` (any) and `district_admin` (own) (+ derived super_admin). REUSE CHECK — ⛔
// `field_worker.self_read_members` and `field_worker.read_brought_in` (both confirmed by the Panel as READS of a stated thing, and a District Admin does not hold
// the second), ⛔ `member.reveal_mobile_for_identity_check` (ruled for that purpose alone, `-502` Q3 B). 84 / 121 READ LIVE at `731c4e896`, renumbered at the
// rebase over rows 7-21 and 6.39d. `defaultRoleBundles` stays 13 — ⛔ no new role.
// ⭐ Story 7.22 (a trustee approves every poll and two trustees decide after it; the WHO `2026-12-27-674` S2 A, S3 A; AUTHOR-COMMIT `2026-12-30-730` DL9 A) — 85 → 86,
// ONE key (125 → 126): `survey.approve` — OPENS the polls page for a trustee, and admits the routes that approve a poll, send it back, stop it, and
// enter, approve or withdraw a decision. PARIWAR dimension; `trustee_panel` only (+ derived super_admin, whom the domain and 0272's triggers refuse: who may ACT
// is a `trustee_panel` grant at that Pariwar). REUSE CHECK — ⛔ `survey.manage` (it WRITES polls, and the Panel was told that the Pariwar Admin does; a trustee
// holding it could write one and another approve it). 85 / 125 READ LIVE at `c329403c9`. `defaultRoleBundles` stays 13 — ⛔ no new role.
export const PERMISSION_CATALOG_VERSION = 86 as const;

/**
 * The grounded v1 seed keys (architecture + epic + PRD references only — see file
 * header). Deliberately sparse: most resources' endpoints land in later epics, so
 * their keys are added by the owning story. `as const` preserves the literal
 * union for type-level reasoning.
 */
export const SEED_PERMISSION_KEYS = [
  'claim.approve',
  // Story 6.3 — the helpline/operator claim-INTAKE WRITE key. Gates the freeze-firing
  // POST /p/:pariwarId/admin/claims/intake (the operator files a claim on a bereaved
  // caller's behalf). Distinct from `claim.approve` (verifier/trustee APPROVAL, 6.10/6.11):
  // filing an intake ≠ approving the claim. Granted to `helpline_operator` (+ super_admin).
  'claim.file',
  // Story 6.7 — the FR-40 ground-inspection ACTION key. Gates the admin
  // schedule/reschedule/findings/complete/refusal/photo endpoints (checked at
  // `dimension: 'district'` against the assignment's OWN stored district). Granted to
  // `district_admin` ONLY in v1 (block_admin DEFERRED — see the D1-reconciliation note above:
  // a block-scoped grant cannot satisfy a district-dimension check). ⚠ The epic AC's two-dot
  // `claim.ground_inspection.conduct` VIOLATES PERMISSION_KEY_REGEX — this single-dot
  // `<resource>.<action>` form (ADR-0008) is correct, the exact 5.8
  // `pariwar.declare_degraded_mode` reconciliation. `field_worker` grant deferred to Epic 12.
  'claim.conduct_ground_inspection',
  // Story 6.7 — the D6 supervisor-OVERRIDE key. Lets a holder author evidence
  // (complete/findings/photo/refusal) on a ground-inspection assignment they are NOT the
  // assigned inspector of, checked at the assignment's district when acting_actor ≠
  // inspector_actor_id. Never implicit, never "any district admin". Granted to
  // `pariwar_admin` (+ super_admin) — a supervisor above the district inspector.
  'claim.override_ground_inspection',
  // ⚠ DEPRECATED at Story 10.18 — SUCCESSOR: `member.moderate`. NOT REMOVED.
  // The key STAYS enforceable and all four existing grants are honoured; removal is a separate,
  // later catalog bump taken only once no live grant references it (no story owns that yet — see
  // the deprecation block below). It is checked by ZERO production call sites today: the moderation
  // routes gate on `member.moderate`. Machine-readable via `DEPRECATED_PERMISSION_KEYS` /
  // `isDeprecatedKey()` below — a comment cannot fail CI, and AC6 requires an assertion.
  'member.suspend',
  'member.moderate',
  // Story 10.19 — restoring a TERMINATED member, which Niyamavali §8.4 makes an act of the Trustee
  // Panel and not the ordinary §8.3 "Trustee discretion" by which a SUSPENDED member is restored.
  // Ratified as Q1 option (a), Decision `2026-08-10-097` clause 1 — the discharge of a question on
  // its SECOND deposit.
  //
  // ── The reuse-check, recorded because this catalog requires one ────────────────────────────────
  // `member.moderate` CANNOT express this: `pariwar_admin` and `trustee_panel` both hold it
  // (roles.ts:255, :591), which is exactly the indistinguishability Story 10.18 existed to end. A
  // check on it would pass for either holder, so the Panel-exclusivity §8.4 now states would be
  // enforced by convention alone — the condition 10.18 closed, reopened one story later.
  // `member.suspend` is DEPRECATED and points at `member.moderate`. No other `member.*` key names a
  // restoration authority. ⇒ a new key is the only faithful expression.
  //
  // ⚠ EXCLUSIVITY IS THE POINT, and it is narrow. This gates ONLY `restore` FROM `terminated`.
  // Restoring a SUSPENDED member stays on the single-actor `member.moderate` path — §8.3 is
  // untouched, and Panel authority under Part 8 remains CONCURRENT everywhere else (§8.7; Decision
  // `2026-08-10-096` clause 3). Widening this key's check site would silently convert a concurrent
  // authority into an exclusive one across all of Part 8.
  'member.restore_terminated',
  // Story 10.22 — DECIDING a moderation appeal under Niyamavali §8.8, ratified by Decision
  // `2026-08-15-121` clause 14 (Q8 option (a): "create a separate permission for deciding moderation
  // appeals"). ⚠ The Panel ruled THAT a key be minted, not WHICH — this NAME is `[Author-committed]`
  // (`2026-08-15-121` clause 18).
  // ⚠ The routing note proposed `member.moderation_appeal.decide`. That name is INVALID under this
  // catalog's own shape rule: `PERMISSION_KEY_REGEX` (`^[a-z0-9_]+\.[a-z0-9_]+$`) admits exactly ONE
  // dot, so `permissionKey()` throws on a three-segment key. Corrected to the `<resource>.<verb>_<object>`
  // shape `member.restore_terminated` already uses. Recorded rather than silently swapped, because the
  // note's name is quoted in a committed governance artifact.
  //
  // ── The reuse-check, recorded because this catalog requires one ────────────────────────────────
  // `member.moderate` CANNOT express this, and the reason is the whole point of §8.8: it is held by
  // `pariwar_admin` (roles.ts:262) AND `trustee_panel` (roles.ts:636), so a check on it cannot
  // distinguish the APPELLATE authority from the authority that DECIDED. That is precisely the
  // indistinguishability Story 10.18 existed to end, and reusing it here would reopen it at the one
  // call site where the separation is the entire mechanism.
  // `verifier` (roles.ts:519) also holds `member.moderate`, but as a documented, deliberately-INERT
  // grant (`district` ceiling; Decision `2026-08-10-096` clause 7) — it could not satisfy a
  // `pariwar`-dimension check either, so it is not an alternative.
  // `member.restore_terminated` is the wrong key in the other direction: it gates PERFORMING a
  // restore, and §8.8 makes an allowed appeal DIRECT one rather than perform it. Gating the appeal on
  // it would merge the two acts the ruling separates.
  // `member.suspend` is DEPRECATED and points at `member.moderate`. ⇒ a new key is the only faithful
  // expression.
  //
  // ⛔ `state_trustee` and `district_admin` CANNOT hold this key, and not by oversight: GEO_RANK
  // (scope.ts:59-70) makes `pariwar` = 1 broader than `state` = 2, and `scopeWithinCeiling` is a PURE
  // NUMERIC COMPARE with no resolver parameter, so `1 >= 2` is false. A grant to either would be
  // INERT ON ARRIVAL — the Story 10.3 lesson. Story 1.18's resolver has landed and does not change
  // this; the constraint is the ordering, not the absence.
  'member.decide_moderation_appeal',
  // Story 10.21 — the off-portal DPDPA data-rights FULFILMENT key. Gates the identity-verified
  // administrative process Niyamavali §8.4 requires for a member whose authenticated access has ended:
  // building the access/portability artifact off-session, and executing erasure, on a member with NO
  // session. Checked at `dimension: 'pariwar'` (a data-rights request is Pariwar-scoped and the tenant IS
  // the target — the `helpdesk.create` / `helpdesk.respond` pariwar-wide-key precedent).
  //
  // ── The separation this key EXISTS to express (AC3) ────────────────────────────────────────────────
  // Filing a data-rights request and EXECUTING it on a member with no session are different authorities.
  // Intake rides the existing `helpdesk.create` (Story 10.3), which `helpline_operator` holds.
  // ⛔ `helpline_operator` is deliberately NOT granted this key: the operator FILES but does not EXECUTE.
  //
  // ⛔ `district_admin` is NOT granted — a district-ceiling grant cannot satisfy a `pariwar`-dimension
  // check. This is the ALREADY-RULED containment result recorded for `helpdesk.respond`
  // ([[project_rbac_geo_scope_containment]]), not an oversight. Do not "fix" it.
  // ⛔ `state_trustee` is NOT granted, for the SAME structural reason in the other direction (its `state`
  // ceiling is BROADER than `pariwar`, and containment is asymmetric in EITHER direction).
  // ⛔ No `dpo` role is minted. FR-99 activates at the MeitY threshold and DPO appointment is OQ-7 (open);
  // minting a bundle for an unconstituted body seeds an INERT capability (the Story 10.18 lesson). The
  // DPO is the intended future holder of this key — recorded here as a comment, not as a bundle.
  // ⚠ CORRECTION 2026-11-20 (Story 14.3, `2026-11-20-467` DL1) — the lines above are kept as written. Their conclusion (⛔ `dpo`
  // role) STANDS on its other grounds (OQ-7 open; an unconstituted body). Their premise "FR-99 activates at the MeitY threshold" is
  // corrected FOR BREACH REPORTING: DPDP Act s.8(6) + Rules 2025 Rule 7 bind every Data Fiduciary from commencement; only the DPO
  // waits on a Significant-Data-Fiduciary notification (s.10), and there is no numeric threshold. See `breach.manage` below.
  //
  // ⭐ SETTLED — Decision `2026-08-14-109` clause 7 RULED Escalation 10 (raised by `2026-08-14-107`):
  // *"NO DPDPA ACTION INHERENTLY REQUIRES TRUSTEE PANEL AUTHORITY"* — not access, not portability, not
  // correction, and not erasure of a terminated member; its adjacency to the Panel-exclusive
  // `member.restore_terminated` does not carry Panel exclusivity across. Story 10.21's AC-R3 closed
  // with a recorded disposition and NO code changes.
  // ⛔ Do NOT grant this key to `trustee_panel` — the exclusion is now RULED ("ruled: not required"),
  // not pending a ruling, and reversing it would require SUPERSEDING `109`
  // ([[feedback_supersede_never_reinterpret]]). The Trustee Panel holds governance authority and no
  // operational queue: `trustee_panel` (roles.ts) holds no helpdesk capability at all.
  // STEP-UP: gated behind a DISTINCT step-up context (`DATA_RIGHTS_STEP_UP_CONTEXT`), so no other
  // elevation satisfies it and vice-versa.
  'member.data_rights',
  // Story 4.6 — the FR-12A Member Validity READ key. Distinct from the write-oriented
  // `member.suspend`/`member.moderate` (a caller that may READ a member's validity is not
  // necessarily one that may suspend/moderate them, and vice-versa). Granted to the
  // read-capable FR-46 roles in roles.ts; the member's own self-call is authorized via the
  // `self` scope dimension, not this key.
  'member.view_validity',
  // Story 4.8 code review — the emergency "invalidate all" WRITE action (POST
  // .../admin/validity-cache/invalidate-all). Distinct from the READ-only
  // `member.view_validity` it was provisionally gated on. Granted to `pariwar_admin`
  // (+ super_admin) — a PARIWAR-WIDE action needs a `pariwar`-ceiling-or-broader
  // role; `state_trustee`'s narrower `state` ceiling cannot satisfy it regardless.
  'validity.invalidate_cache',
  // Story 5.3 — the FR-72 per-Pariwar WhatsApp Business config WRITE (POST/PUT the WA number, toggle,
  // credential NAME, and per-category template mapping). A PARIWAR-WIDE config action → granted to
  // `pariwar_admin` (+ super_admin), the exact `validity.invalidate_cache` posture (a `pariwar`-ceiling-
  // or-broader role; `state_trustee`'s narrower `state` ceiling cannot satisfy it).
  'pariwar.configure_channels',
  // Story 5.8 — the AR-20 degraded-mode declaration WRITE (POST declare / revoke the cycle-open SMS bridge).
  // A PARIWAR-WIDE governance action → granted to `pariwar_admin` (+ super_admin), the exact
  // `pariwar.configure_channels` posture (a `pariwar`-ceiling-or-broader role; `state_trustee`'s narrower
  // `state` ceiling cannot satisfy it). ⚠ The epic AC's two-dot `pariwar.degraded_mode.declare` VIOLATES
  // PERMISSION_KEY_REGEX — this single-dot `<resource>.<action>` form (ADR-0008) is correct; the two-dot
  // form survives only as the audit ACTION (`pariwar.degraded_mode.declared`).
  'pariwar.declare_degraded_mode',
  'pariwar.amend_rule',
  'pariwar.provision',
  'niyamavali.amend',
  'niyamavali.review',
  // Story 2.6 — T&C version registry (the create + approve trustee endpoints DO
  // exist, so these keys are grounded, not speculative).
  'tc.publish',
  'tc.approve',
  'audit.export',
  'audit.verify',
  // Story 6.8 code review — the tier-1 ordinary nominee-bank collection/edit ACTION key (replaces
  // an initial `claim.file` reuse — see the PERMISSION_CATALOG_VERSION 9→11 note above). Gates the
  // helpline `POST`/`GET …/admin/claims/:claimCaseId/nominee-bank` routes. Granted to
  // `helpline_operator` (+ super_admin).
  'claim.manage_nominee_bank',
  // Story 6.8 code review — the D3 tier-2 post-approval CORRECTION key (verifier_approved window,
  // reason-required, audited). A distinct, more-privileged action from ordinary collection — the
  // 6.7 conduct/override split precedent. Checked INSIDE the handler (not the route preHandler,
  // since the tier is only knowable after reading the claim's locked state) — mirrors
  // `claim.override_ground_inspection`'s `resolveInspectorOverride` pattern in
  // claims.ground-inspection.handlers.ts. Granted to `helpline_operator` (unchanged capability —
  // the original `claim.file` reuse let any claim.file holder correct) AND `pariwar_admin` (a
  // supervisor-escalation grant, same rationale as claim.override_ground_inspection; a pure
  // pariwar_admin still cannot reach the route without ALSO holding a manage-nominee-bank grant).
  'claim.correct_nominee_bank',
  // Story 6.9 (D5a) — the claim-time DPDPA consent REVOCATION action key. Gates the helpline
  // `POST …/admin/claims/:claimCaseId/dpdpa-consent/revoke` route. Distinct from `claim.file` (which
  // gates the RECORD path, since consent capture IS part of filing): a revocation is a LATER
  // withdrawal/management action performed by an operator who is not filing anything — reusing
  // `claim.file` would reproduce the exact semantic-scope mismatch the 6.8 review corrected. Granted
  // to `helpline_operator` + `pariwar_admin` (the `claim.correct_nominee_bank` /
  // `claim.override_ground_inspection` grant shape — NOT the helpline_operator-only
  // `claim.manage_nominee_bank` shape).
  'claim.manage_dpdpa_consent',
  // Story 6.10 — the verifier-console READ key. Gates the bounded compound read-model route
  // GET …/admin/claims/:claimCaseId/verifier-console (checked at `dimension: 'district'` against the
  // deceased member's SERVER-DERIVED latest posting district — the client never submits the authz
  // district). Distinct from `claim.approve` (the 6.11 WRITE): reading a claim's signals to verify
  // standing ≠ approving it (the 4.6 `member.view_validity` read-key precedent). Granted to
  // `district_admin` + `verifier` ONLY (+ derived `super_admin`) — NOT `state_trustee` (D3a: a
  // `state`-ceiling grant could not satisfy a district-dimension check without a resolver proving
  // state→district ancestry). ✅ RESOLVED at Story 1.18 — that resolver now exists (ADR-0038), so a
  // state-held grant reaches a district target wherever the Pariwar has published a tree containing
  // that edge. ⛔ Still no `state_trustee` grant for this key: the resolver changed reachability, not
  // role composition. ⚠ The 6.7 block_admin case was NOT the same deferral and is NOT resolved by
  // this — it is rank order (see the `claim.conduct_ground_inspection` block above). See roles.ts.
  'claim.verify',
  // Story 6.18 (AC1, Decision `2026-09-20-228`) — the NOMINEE-NAME READ key. Gates
  // GET …/admin/claims/:claimCaseId/nominee-name-check, which returns the holder name on each of the
  // claim's two bank accounts beside the nominee(s) the deceased member DECLARED, plus the filer's
  // note. Checked at `dimension: 'district'` against the deceased member's SERVER-DERIVED posting
  // district (the `claim.verify` precedent — the client never submits the authz district).
  // ⛔ DISTINCT from `claim.verify`, which was deliberately NOT widened to cover this: the console
  // key gates claim SIGNALS, while this decrypts a Tier-1 name belonging to a SECOND living subject
  // (the nominee), and no one should acquire a nominee's plaintext name as a side effect of reading
  // a claim. ⛔ DISTINCT from `claim.check_nominee_name` below, which records the verdict: seeing the
  // two names and being the Trust's judge of whether they match are different authorities
  // (`2026-09-19-226` cl.1 vs cl.3 — the `feature_flag.view`/`.flip` read/write split).
  // Granted to `district_admin` + `verifier` (they already read the console) + `pariwar_admin` (cl.4
  // makes their approval FINAL, so they must see what they are approving) + `helpline_operator`
  // (⭐ cl.1 gives THEM the duty to make sure the names match at filing — the grant is the duty)
  // (+ derived super_admin). ⛔ NOT `state_trustee` — see the version-bump note above.
  // ⭐ REUSED, ⛔ NOT WIDENED — Story 6.19a (D8's reuse-check, `2026-09-28-265` §2): it also gates
  // GET …/admin/claims/:claimCaseId/contact, the claim CONTACT RECORD's PRESENCE-only read (which nominee
  // versions still need an address, which claimant side is set, the agreement live/revoked). ⛔ PRESENCE ONLY,
  // and deliberately: the rationale above forbids acquiring a second living subject's plaintext "as a side
  // effect", and the contact record holds the nominees' and the claimant's addresses and the claimant's name
  // and mobile. ⇒ the PLAINTEXT read-back is under `claim.file` (the helpline operator, who re-types these
  // fields) and 6.19b's letter form reads an address under its OWN key. ⛔ No catalog bump.
  'claim.view_nominee_name_check',
  // Story 6.18 (AC1, Decision `2026-09-20-228`) — the NOMINEE-NAME CHECK WRITE key. Gates
  // POST …/admin/claims/:claimCaseId/nominee-name-check, the District Admin's RECORDED judgement per
  // account (`matches` | `clerical_difference` + a selected reason | `does_not_match`). Checked at
  // `dimension: 'district'`, the same server-derived district as the read key.
  // ⭐ Granted to `district_admin` ONLY (+ derived super_admin), and that is a RULING, not an author
  // default: `2026-09-19-226` cl.3 — *"Mismatch is reviewed by District Admin"* — and cl.5 —
  // *"District Admin cannot proceed unless reason for name mismatch is selected."*
  // ⛔ NOT `verifier`, ⛔ NOT `pariwar_admin`, ⛔ NOT `helpline_operator`: all three hold the READ key
  // above and none of them is the checker. The helpline operator's cl.1 duty is discharged at FILING
  // (they see both names and submit matching accounts); letting them ALSO record the Trust's verdict
  // would collapse cl.1 into cl.3 and let the filer clear their own work. The Pariwar Admin's cl.4
  // authority is the FINAL APPROVAL, exercised through `cycle.freeze`, ⛔ not a second check.
  // ⛔ NOT `state_trustee` — see the version-bump note above.
  // ACCEPTANCE CONDITION for any further holder: a Panel ruling superseding `-226` cl.3. ⛔ Never a
  // consistency argument from the read key's four holders.
  'claim.check_nominee_name',
  // Story 6.20 (D4, D8(1), Decision `2026-09-21-241` §2) — the District Admin's nominee DETERMINATION:
  // enter the death-certificate date and mark each declaration version `stands` | `discarded`
  // (`2026-09-20-235` Y). Gates POST …/admin/claims/:claimCaseId/nominee-determination. Checked at
  // `dimension: 'district'` against the deceased's SERVER-DERIVED posting district.
  // ⛔ Cannot reuse `claim.check_nominee_name`: that records a NAME verdict; this records WHICH
  // DECLARATION GOVERNS — a different judgement, record and table. Rests on `-195` cl.2 alone.
  // Granted to `district_admin` ONLY (+ derived super_admin) — `-235` Y names the District Admin.
  'claim.determine_nominee_declaration',
  // Story 6.20 (D7, D8(2)) — STEP 1 of a nominee correction: the District Admin approves or declines a
  // raised genuine-mistake correction (`2026-09-20-236` Z — *"first District Admin then Pariwar
  // Admin"*). District-dimension, `district_admin`. ⛔ Cannot reuse (1): a determination and an approval
  // of somebody else's proposed change are distinct acts, and D7 requires the two approvers be
  // DIFFERENT people. Authorised by `-236` consequence 2.
  'claim.approve_nominee_correction_district',
  // Story 6.20 (D7, D8(3)) — STEP 2: the Pariwar Admin approves (and thereby APPLIES) or declines.
  // Pariwar-dimension, `pariwar_admin`. ⛔ Cannot reuse (2): a different dimension and holder.
  // ⚠ Direct `state_trustee` gating is RANK-ORDER BLOCKED, so the Pariwar dimension is the available
  // shape. Authorised by `-236` consequence 2.
  'claim.approve_nominee_correction_pariwar',
  // Story 6.20 (D7, D8(4), CC2 — `2026-09-21-237` cl.3) — RAISE a nominee correction on the family's
  // behalf. Pariwar-dimension, `helpline_operator`. ⛔ Cannot reuse (2) or (3): raising is ⛔ not
  // approving, and ⛔ the District Admin never raises alone (CC2). The FAMILY's own raise through the
  // member app is a `memberSession` route and needs ⛔ no key. Rests on `-195` cl.2 alone.
  'claim.raise_nominee_correction',
  // Story 6.21a (D13, Decision `2026-09-25-244`) — the District Admin's death-certificate REVIEW: ACCEPT
  // (entering the date of death themselves) or REJECT (one of three reasons) the claim's current
  // certificate (`2026-09-20-235` Y; a rejection ⛔ never denies — `-236` BB). Gates POST
  // …/admin/claims/:claimCaseId/death-certificate/review, checked at `dimension: 'district'` against the
  // deceased's SERVER-DERIVED posting district. Reuse-check:
  //   · ⛔ not `claim.determine_nominee_declaration` — that judges WHICH DECLARATION governs, ⛔ not whether a
  //     document is admissible;
  //   · ⛔ not `claim.approve` — approving a CLAIM ≠ admitting a DOCUMENT (and a verifier holds it);
  //   · ⛔ not `claim.check_nominee_name` — a NAME verdict.
  // Granted to `district_admin` ONLY (+ derived super_admin).
  'claim.review_death_certificate',
  // Story 6.19b (key (1) of `2026-09-28-265` §2) — RECORD A POSTED LETTER to a person the correction reminders could
  // ⛔ not reach (`-230` 3, `-231` D, `-252` cl.2): the posting date and tracking number, then the delivery date and a
  // screenshot; AND read THAT person's postal address inside the letter form (step-up, one audit line per reveal).
  // Gates POST …/admin/claims/:claimCaseId/correction/letters(+/:letterId/delivery), GET …/letters/address and the
  // screenshot's signed read, checked at `dimension: 'district'` against the deceased's SERVER-DERIVED posting district.
  // Reuse-check (`-265` §2): ⛔ not `claim.check_nominee_name` — that records a NAME verdict, ⛔ not evidence of a
  // posting; ⛔ not `claim.view_nominee_name_check` — a read held by FOUR roles whose rationale forbids acquiring a
  // second living subject's plaintext "as a side effect" (the address is exactly that, so it gets its own key and
  // its own step-up). Granted to `district_admin` ONLY (+ derived super_admin).
  // ⭐ REUSED (⛔ no catalog bump): by Story 6.19c for the five closure-letter routes (`-274` 2), and by Story 6.19d for
  // the "Certificate reminders" list and the ONE certificate letter per person per claim — record, delivery, the address
  // and the screenshot (each behind a fresh step-up) — under `2026-10-03-276` CR11: the same act (a posted letter and
  // THAT person's address inside the letter form, `-265` §2), the same holder.
  'claim.record_correction_letter',
  // Story 6.19b (key (7) of `2026-09-28-265` §2) — CHANGE WHO MUST ACT on a returned claim (`2026-09-27-258`: the
  // family, or staff), with a REQUIRED note. The mark decides whom the system CHASES — a switch to `family` starts the
  // family's 90 days that day; a switch to `staff` stops the family's reminders at once. Gates POST
  // …/admin/claims/:claimCaseId/correction/must-act, checked at `dimension: 'district'`. Reuse-check: ⛔ not (1) —
  // recording evidence of a letter is ⛔ deciding whom to chase; ⛔ not `cycle.freeze` — the RETURN's own key is the
  // Pariwar Admin's (pariwar-dimension), and `-258` gives the change to the District Admin; ⛔ not 6.19c's (2) — a
  // chase change ⛔ asks for no refusal. Granted to `district_admin` ONLY (+ derived super_admin).
  'claim.change_correction_must_act',
  // Story 6.19c (key (2) of `2026-09-28-265` §2) — REQUEST A CLOSURE for no response (`-231` A/B: the system reminds,
  // the District Admin REQUESTS, the Pariwar Admin decides). Gates POST …/admin/claims/:claimCaseId/correction/closure
  // /request, checked at `dimension: 'district'`. Reuse-check: ⛔ not (1) — recording evidence of a letter is ⛔ asking
  // for a refusal; ⛔ not (7) — a chase change asks for ⛔ no refusal. Granted to `district_admin` ONLY (+ super_admin).
  'claim.request_correction_closure',
  // Story 6.19c (key (3)) — DECIDE A CLOSURE REQUEST: approve (the D1 chain — the SECOND refusal, ⛔ appealable) or
  // decline with a REQUIRED note (→ escalated to the Super Admin, `-232` H). Gates POST …/correction/closure/decision,
  // checked at `dimension: 'pariwar'`. Reuse-check: ⛔ not `cycle.freeze` — the vote decides a resubmitted or ordinary
  // claim; this decides a request for a refusal that is ⛔ never appealable. Granted to `pariwar_admin` ONLY
  // (+ super_admin).
  'claim.decide_correction_closure',
  // Story 6.19c (key (4)) — DECIDE AN ESCALATED CLAIM (D17, `-260` G1, `-273` §4/§8/§10): close (a declined-closure
  // origin only), refuse for another reason, or approve — on a declined closure despite the name problem (`-251`),
  // on a staff case only with a current passing check. Gates POST …/correction/closure/super-admin-decision, checked at
  // `dimension: 'pariwar'`. Reuse-check: ⛔ not (3) — the `-251` narrowing is confined to the Super Admin. ⭐ Granted to
  // `super_admin` ONLY — ⛔ no `roles.ts` const (the drive-target precedent: `super_admin` derives every catalog key).
  'claim.decide_escalated_closure',
  // Story 6.19c (key (5)) — HOLD AN ESCALATED CLAIM UNDER REVIEW AND DIRECT the named Pariwar Admin / District Admin
  // (`-256` cl.1/cl.3, D18). Gates POST …/correction/closure/review and …/directions, checked at `dimension:
  // 'pariwar'`. Reuse-check: ⛔ not (4) — holding and directing decide nothing (`-256`). `super_admin` ONLY (⛔ no const).
  'claim.review_escalated_closure',
  // Story 6.19c (key (6)) — CONFIRM A RE-FILE after a closure for no response (`-254`: only through a PERSON, with a
  // note). Gates POST …/admin/claims/:claimCaseId/refile-confirmation, checked PER REQUEST — `district` for a
  // `district_admin`, `pariwar` for a `helpline_operator` (the `resolveQueueScopeStash` precedent). Reuse-check: ⛔ not
  // `claim.file` — `-254` requires a person's recorded confirmation WITH A NOTE, a distinct act from filing. Granted
  // to `district_admin` AND `helpline_operator` (+ super_admin).
  'claim.confirm_refile',
  // Story 6.19c (key (8)) — RECORD "NO CORRECTION NEEDED" on a returned claim (D27, `-258`): a District Admin record
  // with a REQUIRED note, valid only with a current passing name check recorded after it; it sets the mark to `staff`
  // and puts the claim before the Pariwar Admin. Gates POST …/correction/no-correction-needed, checked at `dimension:
  // 'district'`. Reuse-check: ⛔ not (7) — it starts an APPROVAL path (D27), ⛔ only a chase change. Granted to
  // `district_admin` ONLY (+ super_admin).
  'claim.record_no_correction_needed',
  // Story 6.12 (R6) — the MANUAL shepherd reassignment WRITE key. Gates
  // `POST …/admin/claims/:claimCaseId/shepherd/reassign` (checked at `dimension: 'district'` against the
  // deceased member's SERVER-DERIVED posting district — the client never submits the authz district).
  // DISTINCT from `claim.approve` + `claim.verify`: being assigned/able-to-reassign the family's human
  // contact grants NO adjudication power (AC6) — the 6.10/6.11 read/write-key-separation lesson. The
  // automatic assignment (AC1) + AR-61 fallback (AC4) are `actor: 'system'` and need no key; only the
  // human-initiated correction path does. Granted to `district_admin` + `pariwar_admin` + `super_admin`.
  'claim.assign_shepherd',
  // Story 6.13 (D-B) — the State-Trustee cycle-freeze (bulk-approval) WRITE key. Gates the FIRST
  // state_trustee-facing surface (GET/POST …/admin/cycle-freeze/{pending,decision,commit}). Checked at
  // `dimension: 'pariwar'` (value = scopeTx.pariwarId — the validity.invalidate_cache /
  // pariwar.configure_channels pariwar-wide-key precedent; NO server-derived district). Granted to
  // `pariwar_admin` + `super_admin`. Direct `state_trustee` authorization is RANK-ORDER BLOCKED (scope.ts
  // geo-tree resolver (see the version-bump note above — a `state`-ceiling grant cannot satisfy a
  // §RANK-ORDER — no resolver can lift it; the 6.7/6.10 precedent). v1 actor = pariwar_admin-as-
  // Trustee-Lite. A DELIBERATE deferral, documented so it never reads as an oversight.
  'cycle.freeze',
  // Story 6.14 (D-B) — the R9 special-case panel-voting WRITE key. Gates the R9 voting surface
  // (GET/POST …/admin/r9-voting/{queue,:claimCaseId,open,vote,finalize,cancel,votes-by-trustee}). Checked at
  // `dimension: 'pariwar'` (value = scopeTx.pariwarId — the cycle.freeze pariwar-wide-key precedent; NO
  // server-derived district). Granted to `pariwar_admin` + `super_admin`. Direct `state_trustee` gating is
  // RANK-ORDER BLOCKED, scope.ts §RANK-ORDER (the 6.13 D-B precedent). This key is ALSO the panel-membership
  // eligibility credential: openR9VotingSession validates EVERY panel_actor_ids member holds it @ pariwar
  // (assertPanelAuthorized). The finalize route ADDS an r9_finalize step-up (a route concern, not a key).
  'claim.r9_vote',
  // Story 6.16 — the Stage-1 District-Admin appeal-reviewer WRITE key. Gates
  // POST …/admin/claims/:claimCaseId/appeal/stage1 (checked at `dimension: 'district'` against the deceased
  // member's SERVER-DERIVED posting district — the 6.10/6.11/6.12 precedent). Granted to `district_admin`
  // (+ super_admin). The D-D reviewer-conflict exclusion (reviewer ≠ original decider) is a domain/handler
  // concern, distinct from this route gate.
  'claim.appeal_review',
  // Story 6.16 — the Stage-2 State-Trustee appeal panel-voting WRITE key. Gates
  // POST …/admin/claims/:claimCaseId/appeal/stage2/{open,vote,finalize,cancel} (checked at
  // `dimension: 'pariwar'` — the claim.r9_vote precedent). Granted to `pariwar_admin` (+ super_admin). Also
  // the panel-membership eligibility credential (openAppealPanel's assertPanelAuthorized). Finalize ADDS an
  // `appeal_stage2_finalize` step-up (a route concern).
  'claim.appeal_vote',
  // Story 6.16 — the Stage-3 Trustee discretion (final) WRITE key. Gates
  // POST …/admin/claims/:claimCaseId/appeal/stage3 (checked at `dimension: 'pariwar'` — RESOLVED v1; a
  // global-scope escalation is a future extension). Granted to `pariwar_admin` (+ super_admin). The route is
  // step-up-gated (`appeal_stage3_decide`). Direct state_trustee gating RANK-ORDER BLOCKED (§RANK-ORDER).
  'claim.appeal_final',
  // Story 7.5 (FR-15; Story 7.21) — enter a first or a normal change of the contribution amount, approve one, withdraw any
  // (`POST …/admin/pool-fixed-amount/proposals/…`), and read the page (as does `cycle.freeze`). Checked at `dimension: 'pariwar'`. Held by
  // `trustee_panel` ONLY (+ derived super_admin). ⚠ It only ADMITS: the domain asks for a `trustee_panel` grant AT the Pariwar.
  'pool.fixed_amount_set',
  // Story 7.5 (FR-15; Story 7.21) — enter or approve an EMERGENCY change (each step-up-gated at the route). The same dimension, holders and
  // limit as the key above.
  'pool.fixed_amount_emergency',
  // Story 9.8 (FR-50) — the reconciliation review-queue READ + four action WRITEs (confirm/reject/
  // facilitate-recovery/review-and-reverse) gate. Gates GET/POST …/admin/reconciliation-review/* (the queue,
  // the case detail, and the four action routes). Checked at `dimension: 'pariwar'` (value = scopeTx.pariwarId
  // — the cycle.freeze / claim.r9_vote pariwar-wide-key precedent; the review queue is Pariwar-wide, NOT
  // district-derived). Granted to `pariwar_admin` (Trustee-Lite) + `finance_officer` (the "designated
  // reconciliation reviewer") + super_admin (auto-derived). Direct `state_trustee` gating RANK-ORDER BLOCKED
  // (Trustee-Lite; see the version-bump note). Each action is ADDITIONALLY step-up-gated (a route concern).
  // Dated 2026-12-19 (Story 11b.7 DL4, Decision `2026-12-19-614`): ALSO gates GET …/admin/sahyog-totals — the
  // Pariwar's confirmed-contribution totals, the same governed truth read in aggregate (the 10.7 Decision 6
  // reuse precedent). Comment only — ⛔ no new key, ⛔ no version bump.
  'reconciliation.review',
  // Story 10.3 (SM-1 C3) — the helpdesk ticket-create WRITE key. Gates the EXISTING 10.1 create route
  // (POST …/p/:pariwarId/helpdesk/tickets — the operator call-to-ticket surface), closing the RBAC gap
  // 10.1's chunk-4 review and 10.2's Dev Notes re-deferred here. Checked at `dimension: 'pariwar'` (value =
  // scopeTx.pariwarId — the reconciliation.review / cycle.freeze pariwar-wide-key precedent; the helpdesk
  // ticket is Pariwar-scoped, the tenant IS the target, resolvable TODAY with no geo-tree). Granted to
  // `helpline_operator` (the SM-1 C3 actor) + `pariwar_admin` (both `pariwar` ceiling); super_admin
  // auto-derives. `district_admin` is DEFERRED (a district-ceiling grant can't satisfy a pariwar check —
  // an inert grant; see the version-bump note + roles.ts). The FIRST helpdesk key. NOT step-up-gated.
  'helpdesk.create',
  // Story 10.4 — the helpdesk RESPONDER-console READ + transition/reply gate (the queue, the admin detail,
  // pick-up/reply/resolve). Gates GET/POST …/p/:pariwarId/helpdesk/{queue,tickets/:ticketId,…}. Checked at
  // `dimension: 'pariwar'` (value = scopeTx.pariwarId — the helpdesk.create precedent). DISTINCT from
  // helpdesk.create (filing ≠ responding). Granted to the default-policy target roles: helpline_operator +
  // finance_officer + it_cell + pariwar_admin (all `pariwar` ceiling); super_admin auto-derives.
  // district_admin DEFERRED (a district-ceiling grant can't satisfy a pariwar check — an inert grant; see the
  // version-bump note + roles.ts). The SECOND helpdesk key. NOT step-up-gated.
  'helpdesk.respond',
  // Story 10.5 (FR-51) — the News/Blog admin WRITE + READ gate (list/create/update/submit/approve/schedule/
  // publish + detail). Checked at `dimension: 'pariwar'` (value = scopeTx.pariwarId — the helpdesk.create /
  // reconciliation.review pariwar-wide-key precedent). ONE key (Decision 2): both author and reviewer hold it;
  // the author≠reviewer rule is an IDENTITY check at the API, not a capability split. Granted to `pariwar_admin`
  // (+ super_admin auto). media_comms NOT granted in v1 (PO-confirmed pariwar_admin-only). district_admin DEFERRED
  // (a district-ceiling grant can't satisfy a pariwar check — inert; see the version-bump note + roles.ts). NOT
  // step-up-gated. The public read (apps/public) is unauthenticated and never touches this key.
  'news.manage',
  // Story 10.7 (FR-58A) — the reports-library member-roster-EXPORT READ key. Gates the member_roster report
  // template (a Tier-3-clear + masked-Aadhaar roster CSV/JSON). Checked at `dimension: 'district'` against the
  // actor's OWN resolved scope (an exact-node match — the `district` scopeCeiling makes it meaningful with NO
  // geo-tree). DISTINCT from `member.view_validity` (exporting a district roster ≠ viewing one member's validity;
  // the 4.6 read-key-separation precedent). Granted to `district_admin` (district scope → sees their district) +
  // `pariwar_admin` (pariwar scope → sees the whole tenant); super_admin auto-derives. The FIRST truly district-
  // capable read key that is NOT deferred (contrast the pariwar-dimension helpdesk/news keys whose district_admin
  // grant would be inert). The other two v1 templates REUSE `audit.export` (audit-log) + `reconciliation.review`
  // (contribution-rate) — no umbrella key (Decision 6).
  'member.export_roster',
  // Story 10.8 (FR-58C) — the feature-flag INVENTORY READ key. Gates GET /api/v1/global/feature-flags
  // (catalog) + GET /api/v1/p/:pariwarId/feature-flags (this tenant's effective flags with global-vs-override
  // provenance) + the flag version history. Checked at `dimension: 'pariwar'` (value = scopeTx.pariwarId — the
  // helpdesk.create / news.manage precedent). Granted to `pariwar_admin` (prd.md:892: "flag inventory is
  // visible to Pariwar Admin role and above") + `auditor` (read-only oversight — an auditor who cannot see
  // which flags are live cannot audit a flag-gated behaviour change); super_admin auto-derives. district_admin
  // DEFERRED (a district-ceiling grant can't satisfy a pariwar check — inert; see the version-bump note +
  // roles.ts). DELIBERATELY BROADER than feature_flag.flip — that asymmetry IS the "no secret flags" property.
  'feature_flag.view',
  // Story 10.8 (FR-58C) — the feature-flag FLIP WRITE key. Gates POST …/p/:pariwarId/feature-flags/:flagKey/
  // versions (create a new immutable version row: state change / cohort change / rollback). Checked at
  // `dimension: 'pariwar'`. Granted to `pariwar_admin` ONLY (+ super_admin auto) — NOT auditor: read-only
  // oversight must not carry a production-behaviour-changing authority. NARROWER than feature_flag.view by
  // design (Decision 7). Every flip carries a REQUIRED bounded `rationale` + a §1.5 hash-chain audit line
  // (AC3). NOT step-up-gated. district_admin DEFERRED for the same inert-grant reason.
  'feature_flag.flip',
  // Story 10.9 (FR-58B) — the Banner/Popup admin WRITE + READ key. Gates every admin banner route
  // (GET/POST/PATCH …/p/:pariwarId/banners[/…] — list/create/update/publish/retract + detail). Checked at
  // `dimension: 'pariwar'` (value = scopeTx.pariwarId — the helpdesk.create / news.manage / feature_flag.*
  // precedent). ONE key, not a view/manage split: unlike 10.8's flags there is no transparency property
  // forcing the read broader than the write (the 10.5 one-key posture). Granted to `pariwar_admin` (the same
  // content-authoring authority that holds news.manage); super_admin auto-derives. district_admin DEFERRED (a
  // district-ceiling grant can't satisfy a pariwar check — inert; see the version-bump note + roles.ts). NOT
  // step-up-gated; accountability is the non-author tone-review sign-off + the §1.5 audit line. The MEMBER
  // banner routes touch NO key — they are member-session-gated (the 10.2 precedent).
  'banner.manage',
  // Story 10.15 (FR-58), Story 7.22 — WRITE polls: list, read, create, edit, send for approval, take back, discard, and read the results and the
  // unattributed written answers of an old poll. Checked at `dimension: 'pariwar'`. Granted to `pariwar_admin`; super_admin auto-derives.
  // ⛔ It publishes nothing: a TRUSTEE approves every poll (`2026-12-27-674` S2 A), with `survey.approve` below. The gated read includes the results, and
  // that is not a widening: no projection carries a member id. district_admin DEFERRED and state_trustee excluded (inert either way; see the version-bump
  // note + roles.ts). ⚠ A poll is ADVISORY: this key authorises ASKING, never deciding anything by the answers. The MEMBER routes touch NO key.
  'survey.manage',
  // Story 7.22 (`2026-12-30-730` DL9 A) — a trustee's key to the polls page: read, approve, send back, stop, decide. `trustee_panel` only (+ derived super_admin).
  // ⚠ It ADMITS; who may act is a `trustee_panel` grant at that Pariwar, asked by the domain and by 0272's triggers.
  'survey.approve',
  // Story 10.12 (FR-54) — the per-Pariwar custom-field DEFINITION READ key. Gates
  // GET …/p/:pariwarId/custom-fields/definitions (in-force + history) and
  // GET …/p/:pariwarId/custom-fields/members/:memberId/values. Checked at `dimension: 'pariwar'` (value
  // = scopeTx.pariwarId — the helpdesk.create / news.manage / feature_flag.* / banner.manage precedent).
  // Granted to `pariwar_admin` + `auditor` — a Pariwar-authored field is runtime-declared data
  // collection, and an auditor who cannot read the definitions cannot check what a tenant collects or
  // what PII tier it declared. super_admin auto-derives. DELIBERATELY BROADER than
  // pariwar.manage_custom_fields (the 10.8 read/write-split doctrine). district_admin DEFERRED (a
  // district-ceiling grant can't satisfy a pariwar check — inert; see the version-bump note + roles.ts).
  'pariwar.view_custom_fields',
  // Story 10.12 (FR-54) — the per-Pariwar custom-field WRITE key. Gates
  // POST …/p/:pariwarId/custom-fields/definitions/:hostEntity/:fieldKey/versions (publish OR retire —
  // one route, because retirement IS a version) and
  // PUT …/p/:pariwarId/custom-fields/members/:memberId/values. Checked at `dimension: 'pariwar'`.
  // Granted to `pariwar_admin` ONLY (+ super_admin auto) — NOT auditor: read-only oversight must never
  // carry the authority to change the tenant's data contract. NARROWER than pariwar.view_custom_fields
  // by design. Every publish runs the frozen-governance fence + the PII-tier gate and carries a §1.5
  // hash-chain audit line. NOT step-up-gated. district_admin DEFERRED for the same inert-grant reason.
  'pariwar.manage_custom_fields',
  // Story 11a.1 (FR-74 / FR-75) — the per-Pariwar PUBLIC-NAME PRESENTATION MODE write key. Gates the
  // `full_name` ⇄ `shielded_name` flip that governs how every member's name renders on the
  // unauthenticated public Member Directory. Checked at `dimension: 'pariwar'` (value =
  // scopeTx.pariwarId — the news.manage / banner.manage / survey.manage precedent).
  // ⭐ Granted to `super_admin` ONLY — ⛔ NOT `pariwar_admin`, which holds every other pariwar-
  // dimension content key. Decision `2026-08-19-136` cl.3: this is a GOVERNED ACT, "not a casual
  // Pariwar-Admin toggle"; the Trustee Panel ruled that full names are published, so the authority
  // to change that form sits with them. See the version-bump note above — the exclusion IS the
  // ruling, and re-granting it "for symmetry" would reverse a ratified decision by catalog edit.
  // district_admin DEFERRED / state_trustee excluded (inert in both directions). NOT step-up-gated;
  // accountability is the required rationale + actor + display snapshot + §1.5 audit line. The
  // unauthenticated public read touches NO key.
  'pariwar.manage_public_name_presentation',
  // Code review, Story 11a.3 (2026-08-21, D3) — the per-Pariwar DIRECTORY-PUBLICATION kill switch
  // write key. Checked at `dimension: 'pariwar'`, mirroring the presentation key immediately
  // above. Granted to `super_admin` ONLY — see the version-bump note above for the ruling.
  'pariwar.manage_directory_publication',
  // Story 11b.3a (2026-09-02, D8(i) at Decision `2026-09-02-183`) — the per-Pariwar NOMINEE-BANK
  // MASKING SCHEDULE write key. Checked at `dimension: 'pariwar'`, mirroring the two keys immediately
  // above. Granted to `super_admin` ONLY — `2026-09-02-178` ruled `2026-08-28-160` cl.10(b)'s
  // "Trust-Admin controlled" speaks to AUTHORITY and means the Trust; `pariwar_admin` is FORECLOSED.
  // ⭐ A NEW key, ⛔ not an overload of `pariwar.manage_public_name_presentation` — same class, same
  // authority, DIFFERENT governed act. See the version-bump note above for the full reasoning.
  'pariwar.manage_nominee_bank_masking',
  // ── Story 11b.13 (2026-09-06, D1 at Decision `2026-09-06-203`) — the DRIVE-TARGET REVEAL key ───
  // The per-Pariwar DRIVE TARGET VISIBILITY key: flips `reveal_to_members` / `reveal_to_public` on
  // `pariwar_drive_target_visibility`. Checked at `dimension: 'pariwar'`.
  //
  // ⭐⭐ `super_admin` ONLY. REVEALING the target is a DISCLOSURE ACT, and `2026-09-04-190` cl.7(c) reserves it to the Trust — the
  // same shape and the same ground as `pariwar.manage_public_name_presentation` and `pariwar.manage_nominee_bank_masking`
  // (`2026-09-02-178`). There is ⛔ no key for SETTING the target: the system calculates it (`2026-09-07-204` cl.2), and the one
  // Story 11b.13 minted beside this key was removed at Story 11b.18.
  //
  // ⚠ TWO INDEPENDENT FLAGS, ⛔ not one. cl.7(c) makes reveal-to-members and reveal-to-public
  // separate switches, and `2026-09-04-189` cl.3 (member ≥ public) forbids ONE of the four
  // combinations — public-revealed while members are not — which is REFUSED at the write path AND
  // by a DB CHECK, ⛔ never merely documented.
  // ⛔ NOT `pariwar_admin` (cl.7(c)). ⛔ NOT district_admin / state_trustee — inert in both
  // directions. NOT step-up-gated; accountability is the REQUIRED rationale + actor + display
  // snapshot + §1.5 audit line, which `packages/domain/src/pool/drive-target-policy.ts` refuses to skip.
  'pariwar.manage_drive_target_visibility',
  // Story 6.23a (NW16, NW17) — the per-Pariwar WARNING-REASON LIST: GET the list (active + history), ADD a reason, and
  // REPLACE one with a newer one (both writes step-up-gated). pariwar-dimension; `super_admin` ONLY (derived — ⛔ no
  // `roles.ts` const). ⛔ There is ⛔ no edit and ⛔ no delete route: a reason is ⛔ never edited or deleted, and
  // every past approval keeps the words it chose (`-278` NW16; BigDev 2026-10-04).
  'approval_warning_reason.manage',
  // Story 6.36c (`2026-10-14-330` SW9 A) — the Pariwar's WORKPLACE LIST: GET (the list — also open to `workplace.review`,
  // the suggest picker searches it), ADD an office or a missing school, RENAME / DELIST / RELIST a STAFF row (an imported
  // row is the import's — `-342` call 4). Every write step-up-gated. pariwar-dimension; `super_admin` ONLY (derived —
  // ⛔ no `roles.ts` const). ⛔ Never a delete: a delisted entry stays on every posting that names it (6.36a I3).
  'workplace.manage',
  // Story 6.36c (SW9 A) — the *"my workplace isn't listed"* QUEUE: GET the open requests, SUGGEST a listed entry in the
  // request's district (the MEMBER confirms — ⛔ a staff act never sets or creates a workplace), CLOSE an entry that names
  // ⛔ real workplace. Writes step-up-gated. pariwar-dimension; `pariwar_admin` (+ derived super_admin).
  'workplace.review',
  // Story 6.36c (SW16 (5) as narrowed by `-342` call 1) — a people-who-know-me CAMPAIGN: start (an IST window of ≤ 30
  // days, ⛔ overlapping an open one), end, list. It shows a card in the app and sends ⛔ nothing — ⛔ step-up (recorded).
  // pariwar-dimension; `pariwar_admin` (+ derived super_admin).
  'known_people.run_campaign',
  // Story 11b.4 (`2026-10-24-398` MA7, `-391` Confirm 1 A) — the family memorial's REVIEW: the queue, a version with its whole
  // chain (the history view), the decision (approve · approve with parts left out · not approved — ⛔ no edit), and the
  // withdrawal of the Trust's own approval (MA16). pariwar-dimension; `trustee_panel` (+ derived super_admin).
  'memorial.review',
  // Story 11b.4a (`2026-10-27-412` MP6) — the helpline's TAKE-DOWN of a family memorial at the nominee's request: a deceased
  // member's drives with a memorial, the drive view (the recorded nominee's name and mobile — call them back, MP7), the open
  // requests, record a request, decide it (`taken_down` step-up-gated). pariwar-dimension; `helpline_operator` (+ derived
  // super_admin).
  'memorial.takedown',
  // Story 5.8b (`2026-10-28-415` FS17 (a); Panel `2026-10-28-414` Q1 A) — turn the degraded-mode cycle-open SMS bridge's TEXT on
  // or off, Trust-wide, with a required reason. global-dimension (`requireGlobalPermission`); `super_admin` ONLY (derived —
  // ⛔ `roles.ts` const).
  'degraded_mode.switch_bridge_sms',
  // Story 6.33 (`2026-10-30-421` QE6 (A)) — PROPOSE a new version of a questionnaire (and withdraw one's own); read the
  // Pariwar's versions. pariwar-dimension; `pariwar_admin` (+ derived super_admin).
  'questionnaire.propose',
  // Story 6.33 (QE6 (A); `-422` Q1 A) — APPROVE (both ticks) or RETURN a proposal — the ruled "State Trustee" step, performed
  // by `pariwar_admin` as Trustee-Lite (the approver MAY be the author). pariwar-dimension; `pariwar_admin` (+ derived
  // super_admin).
  'questionnaire.approve',
  // Story 6.33 (QE6 (A), QE7) — MAKE LIVE for one Pariwar or all, modify at make-live, add directly, revert a Pariwar.
  // global-dimension (`requireGlobalPermission`); `super_admin` ONLY (derived — ⛔ `roles.ts` const).
  'questionnaire.publish',
  // Story 12.2 (`2026-11-01-433` QE2) — author, publish (a non-author, step-up) and withdraw a partner module; register a
  // partner. pariwar-dimension; `pariwar_admin` (+ derived super_admin). Doubles as the surface's tone-review key.
  'module.manage',
  // Story 6.22 (`2026-11-01-438` item 5) — the helpline operator FLAGS a death claim as possibly about a LIVING member, and
  // lists the claims naming a member they have found and read back. pariwar-dimension; `helpline_operator`. REUSE CHECK —
  // ⛔ `claim.file` (filing a claim is ⛔ doubting one), ⛔ `claim.raise_nominee_correction` (a different act and record).
  'claim.flag_fraud',
  // Story 6.22 (`2026-11-01-438` item 5) — the District Admin's FINDING (innocent / guilty) on a flagged claim, with step-up;
  // their work-list; the console's note un-withholding. district-dimension; `district_admin`. REUSE CHECK — ⛔ `claim.verify`
  // (the console's READ key, which a verifier holds too), ⛔ `claim.approve` (a finding is ⛔ an approval or a denial),
  // ⛔ `claim.review_death_certificate` (a certificate verdict is ⛔ an investigation's outcome).
  'claim.record_fraud_finding',
  // Story 13.1 (`2026-11-03-441` Q1 A; `-442` QE10) — REGISTER a field worker (the person a 6-digit attribution code belongs
  // to) and allocate their code. district-dimension (the worker's reporting district, from the body — QE9);
  // `district_admin` (own district) and `pariwar_admin` (any district — the fill-in) (+ derived super_admin). ⚠ The same
  // string is also the genesis event's `trigger` payload value (QE6) — a permission key and an event value; keep them apart.
  'field_worker.register',
  // Story 13.1a (`2026-11-04-446` AD6; WHO is `-443` Q4 A) — APPROVE a registered worker (`pending_kyc` → `active`: records
  // `kyc_completed` and `activated` in ONE transaction). district-dimension (the worker's current district); `pariwar_admin`
  // ONLY (+ derived super_admin).
  'field_worker.approve',
  // Story 13.1a (AD6, AD8) — READ an ACTIVE worker's attribution code by hand, to read it out to them; one audit line per read.
  // district-dimension; `district_admin` (own district) and `pariwar_admin` (any) (+ derived super_admin).
  'field_worker.read_code',
  // Story 13.1a (AD6, AD9) — SEE field workers: the list (decrypted names, ≤ 25 a page) and one worker's identity (+ the
  // mobile); one audit line per read. district-dimension (the list: `pariwar` when no district is named); `district_admin`
  // (own district) and `pariwar_admin` (any) (+ derived super_admin).
  'field_worker.view',
  // Story 13.1c (`2026-11-07-453` AD5; WHO is `-443` Q1 A, confirmed `-454` Q7 A) — MOVE a worker to another REPORTING district
  // directly (`field_worker.posted`). district-dimension (the worker's current district; a Pariwar grant covers both ends);
  // `pariwar_admin` ONLY (+ derived super_admin). The ONE entry of `FIELD_WORKER_MOVE_PERMISSION_KEYS` (13.1d appends).
  'field_worker.move',
  // Story 13.1c (AD5; `-454` Q7 A) — SUSPEND an active worker (`under_review` | `at_worker_request`). district-dimension;
  // `district_admin` (own district) and `pariwar_admin` (any) (+ derived super_admin).
  'field_worker.suspend',
  // Story 13.1c (AD5; `-454` Q7 A) — REACTIVATE a suspended worker. district-dimension; `district_admin` (own district) and
  // `pariwar_admin` (any) (+ derived super_admin).
  'field_worker.reactivate',
  // Story 13.1c (AD5, AD2 — Q-1 C, `-453`; `-454` Q7 A) — END a worker (`left_voluntarily` | `inactive` | `registered_in_error`
  // | `died` | `conduct` | `fraud_confirmed` — the last two Story 13.6, `2026-12-24-628` QE7 A; ⚠ ⛔ used on a real worker before
  // roster Row 76 (a) / (c) — Row 50's dated line). district-dimension; `district_admin` (own district) and `pariwar_admin` (any) (+ derived super_admin). ⚠ Not used
  // on a real worker before row 13-1f's undo and appeal record are built (roster Row 50 (f), `-455`).
  'field_worker.terminate',
  // Story 13.1c (AD5, AD7; `-441` "Keep the full log of field worker") — READ a worker's whole event stream. district-dimension;
  // `district_admin` (own district) and `pariwar_admin` (any) (+ derived super_admin). No decrypt, no audit line (AD7).
  'field_worker.read_log',
  // Story 13.1d (`2026-11-08-458` AD5; WHO is `-443` Q1 A, confirmed `-459` Q1 A) — OPEN a move request from either end (the
  // end the officer holds), and WITHDRAW one they opened. district-dimension; `district_admin` ONLY (+ derived super_admin).
  'field_worker.request_move',
  // Story 13.1d (AD5, AD4) — ACCEPT or REFUSE a pending request, from the OTHER end (never the opener). The acceptance moves the
  // worker (`field_worker.posted`), so this is the SECOND entry of `FIELD_WORKER_MOVE_PERMISSION_KEYS`. district-dimension (the
  // request's counterpart district); `district_admin` ONLY (+ derived super_admin).
  'field_worker.answer_move_request',
  // Story 13.1d (AD5, AD8) — CLOSE a request that has gone to the Pariwar Admin (`escalated`); settling by a direct move is
  // `field_worker.move`. district-dimension; `pariwar_admin` ONLY (+ derived super_admin).
  'field_worker.settle_move_request',
  // Story 13.1d (AD5, AD10; `-460`) — READ move requests: the list (decrypted names, one audit line a page) and one request's
  // detail (the worker's name and work history, one audit line a view). district-dimension (either end); `district_admin`
  // (either end) and `pariwar_admin` (any) (+ derived super_admin).
  'field_worker.read_move_requests',
  // Story 13.1f (`2026-11-16-464` AD6, AD10; `-454` Q1 A) — UNDO an ending made by mistake (`field_worker.ending_undone`, the worker as
  // they were, the same code). district-dimension (the worker's district); `pariwar_admin` ONLY (+ derived super_admin).
  'field_worker.undo_ending',
  // Story 13.1f (AD9, AD10) — LODGE, DECIDE and WITHDRAW an appeal heard by the Pariwar Admin (a District Admin's ending; AD8).
  // district-dimension; `pariwar_admin` (+ derived super_admin — Panel note Q4 (c)).
  'field_worker.hear_ending_appeal',
  // Story 13.1f (AD9, AD10; Q-1 A, Q-4 A) — the same for an appeal heard by the TRUSTEE PANEL. district-dimension; `trustee_panel`
  // ONLY. A super admin derives it but the commands refuse it from a `global` grant (the Panel acts as itself).
  'field_worker.hear_ending_appeal_as_panel',
  // Story 13.1f (AD13) — READ the appeals: the list and the eligible list (decrypted names, one audit line a page) and one worker's
  // appeals (no decrypt). district-dimension; `district_admin` (own district), `pariwar_admin`, `trustee_panel` (+ derived super_admin).
  'field_worker.read_ending_appeals',
  // Story 14.3 (`2026-11-20-467` DL3) — the personal data breach register, read AND write: `POST /api/v1/data-protection/breaches`,
  // `POST …/breaches/:incidentId/entries`, and the list / detail / signals / members-on-record reads. GLOBAL-dimension; `super_admin`
  // ONLY (derived). ⛔ `dpo` role, ⛔ `auditor`. The future Data Protection Officer is the intended holder — recorded here as a
  // comment, not as a bundle (as beside `member.data_rights`).
  'breach.manage',
  // Story 6.39 (`2026-11-21-472` DL7) — the MEMBERSHIP CHECK before any drive: the District Admin records, on the claim,
  // that the joining fee was paid BEFORE the date of death (a fee on the day counts as after — `-473` Q1 B; the system
  // compares the two dates; they see both) and — when
  // nobody has checked the identity the member typed in — that the person who died is the member. Gates the preview read
  // (it opens the certificate's date of death, audited) and the write. District-dimension; `district_admin` ONLY
  // (+ derived super_admin). A failing check never denies — the claim waits.
  'claim.check_membership',
  // Story 3.13 (`2026-11-25-501` DL6) — staff check a typed-in identity in life: the detail (the KYC name, date of birth and
  // photo, one audited view) and the record (confirmed / not confirmed). `district_admin` (the member's current posting
  // district) and `pariwar_admin` (any) (+ derived super_admin). The dimension moves with the caller.
  'member.validate_identity',
  // Story 3.13 (`2026-11-25-503` DL6a; `-502` Q3 B widened) — the member's full mobile to ARRANGE that check, one audited press
  // at a time, only while the check is awaited; also reads the queue. `district_admin`, `pariwar_admin`, `verifier`,
  // `helpline_operator` (+ derived super_admin). ⛔ `field_worker` / `block_admin` (deferred — an inert grant is refused).
  'member.reveal_mobile_for_identity_check',
  // Story 6.39a (`2026-11-27-510` DL8) — the finance officer records the BANK's date for a joining fee recorded after the death,
  // matched to the joining payment by its reference (`-473` Q2 B). The list (pariwar) and the record (district, step-up).
  // `finance_officer` ONLY (+ derived super_admin); ⛔ any role that decides the claim (N7).
  'claim.record_fee_bank_date',
  // Story 13.3a (`2026-12-06-554` QE14; the Panel's `-555` Q3 A) — the FIELD WORKER's own data, `self`-dimension, the `field_worker`
  // role ONLY (+ derived super_admin). `self_read`: the worker's own home (district + code). `self_read_members`: the people who joined
  // with their code (row 13-3b). `self_plan`: their own visit plan (row 13-3c). Only `self_read` has a route in 13.3a.
  'field_worker.self_read',
  'field_worker.self_read_members',
  'field_worker.self_plan',
  // Story 13.3e (`2026-12-09-571` item 2, widened by `-573` Q3 B; `-572` QE2 A) — give a worker whose appeal was ALLOWED while their number
  // belonged to a member a NEW number on the SAME record, restoring them. district-dimension; `pariwar_admin` (+ derived super_admin —
  // the Panel's Q3 B). Appended at the END (the field-worker block's latest key) — ⛔ a reorder of the keys above.
  'field_worker.give_new_number',
  // Story 13.4 (`2026-12-10-576` RP1; confirmed by the Panel's `-577` Q3 A) — the "Members brought in" page. `read_brought_in`: the
  // per-member lines (F3 A's readers) + the code-allocation flags — `pariwar_admin` (+ derived super_admin). `read_brought_in_counts`: the
  // counts page — `pariwar_admin` + `district_admin` (own district) (+ derived super_admin). Appended at the END — ⛔ a reorder.
  'field_worker.read_brought_in',
  'field_worker.read_brought_in_counts',
  // Story 14.1 (`2026-12-15-594` items 5, 7) — propose / confirm / withdraw a pacing window. pariwar-dimension. Story 14.1a (`-595`
  // item 5, PQ4 B; `-598`): held by `pariwar_admin` (+ derived super_admin) — the window rests on a recorded Panel decision and its early
  // end takes two accounts (end proposals). Appended at the END — ⛔ a reorder.
  'disaster.declare',
  // Story 14.1a (`-595` item 5, PQ4 B: "The Panel decides and records it"; `-598` DL2 "D-two") — record / confirm (a DIFFERENT trustee) /
  // withdraw / revoke the Trustee Panel's pacing decision. pariwar-dimension; `trustee_panel` (+ derived super_admin, refused by the
  // domain). Appended at the END — ⛔ a reorder.
  'disaster.record_decision',
  // Story 6.22d (`2026-12-23-622` DL3 A; the sanction `-238` cl. 2–5, `-240` cl. 5, `-477` Q5 A; `-623`) — the fraud register's member
  // ban: refer (`pariwar_admin`), impose / decline (`trustee_panel` ONLY), lift (⛔ bundle — derived `super_admin`), view (`pariwar_admin`,
  // `trustee_panel`). pariwar-dimension; the domain refuses a derived / global `super_admin` at refer and impose (`holdsPariwarRole`).
  // Appended at the END — ⛔ a reorder.
  'member.refer_fraud_ban',
  'member.impose_fraud_ban',
  'member.lift_fraud_ban',
  'member.view_fraud_bans',
  // Story 13.6 (`2026-12-24-628` QE6 A; the holders confirmed, `-630` Q4 A) — the patterns to check about a worker's code. `read_signals`:
  // the queue, its open count, a worker's patterns; `review_signal`: record a finding (once). district-dimension; `district_admin` (own
  // district) + `pariwar_admin` (any) (+ derived super_admin). Appended at the END — ⛔ a reorder.
  'field_worker.read_signals',
  'field_worker.review_signal',
  // Story 6.22f (`2026-12-25-638` item 1; the WHO `-637` Q2) — close a claim's fraud flag as "the death is real". district-dimension;
  // `district_admin` + `pariwar_admin` (+ derived super_admin); the domain narrows the Pariwar Admin to the one ruled case. Appended at
  // the END — ⛔ a reorder.
  'claim.close_fraud_flag',
  // Story 6.22c (`2026-12-25-648` item 8; the WHO `-649` Q1, Q3, Q4) — see the catalog note above. Appended at the END — ⛔ a reorder.
  'claim.raise_nominee_doubt',
  'claim.record_nominee_finding',
  'claim.record_succession_claim',
  'claim.decide_nominee_review',
  'claim.authorise_succession_payment',
  // Story 6.39c (`2026-12-26-654` DL10; the WHO `2026-12-25-644` F3 A) — see the catalog note above. Appended at the END — ⛔ a reorder.
  'claim.decide_lapse_exception',
  // Story 13.9 (`2026-12-29-709` Q3 A) — see the catalog note above. Appended at the END — ⛔ a reorder.
  'field_worker.self_register',
  // Story 6.39d (`2026-12-29-718` DL7 A, DL9) — see the catalog note above. Appended at the END — ⛔ a reorder.
  'claim.enter_renewal_reference',
  // Story 13.6a (`2026-12-29-722` Q1 B, Q2 A; `-721` QE5 A) — see the catalog note above. Appended at the END — ⛔ a reorder.
  'field_worker.self_ask_reach_check',
  'field_worker.read_reach_checks',
  'field_worker.close_reach_check',
  'member.reveal_mobile_for_reach_check',
] as const;

/** The literal union of the v1 seed keys (extends per-epic as keys are added). */
export type SeedPermissionKey = (typeof SEED_PERMISSION_KEYS)[number];

/**
 * The versioned, append-only permission-key registry (a key may be removed only by a
 * recorded decision; Story 11b.18 did it once). A single coherent catalog
 * (AC-1) keyed by `catalogVersion`; `keys` is the validated, deduplicated set.
 * GROWS PER-EPIC — adding a resource's keys is a one-line append in the owning
 * story (no schema migration; this is pure-domain metadata).
 */
export interface PermissionCatalog {
  readonly catalogVersion: number;
  readonly keys: readonly PermissionKey[];
}

/** The catalog — the grounded seed keys, each validated through the constructor. */
export const PERMISSION_CATALOG: PermissionCatalog = {
  catalogVersion: PERMISSION_CATALOG_VERSION,
  keys: SEED_PERMISSION_KEYS.map(permissionKey),
};

/** O(1) membership set over the catalog keys (used by the fail-closed guard). */
const CATALOG_KEY_SET: ReadonlySet<string> = new Set(PERMISSION_CATALOG.keys);

/**
 * Is `key` an enumerated catalog key? The fail-closed guard (`check.ts`) treats a
 * non-catalog key as UNKNOWN → deny. Accepts a raw string so callers needn't
 * pre-validate; a malformed string is simply not in the set → `false`.
 */
export function isCatalogKey(key: string): key is PermissionKey {
  return CATALOG_KEY_SET.has(key);
}

// ── DEPRECATION (Story 10.18) ─────────────────────────────────────────────────────────────────────
// ⚠ THIS STORY INVENTS THIS CONVENTION. Before 10.18 there was no way to mark a permission key
// deprecated: `SEED_PERMISSION_KEYS` is a flat `as const` tuple of bare string literals with all
// semantics in `//` comments, `PermissionCatalog` is `{ catalogVersion, keys }`, and `RoleBundle` is
// `{ role, permissions, scopeCeiling }`. There was nowhere to hang a flag.
//
// WHY A SIBLING TUPLE rather than restructuring the keys into objects: `SEED_PERMISSION_KEYS` being a
// flat literal tuple is load-bearing — `SeedPermissionKey` derives from it, `PERMISSION_CATALOG.keys`
// maps over it, `permissions.test.ts` compares against it, and the contracts `PermissionCatalogSchema`
// mirrors its shape. Turning it into an object array would break all four. This addition is purely
// additive and breaks nothing.
//
// WHY MACHINE-READABLE: `epics.md:3741-3743` asks for BOTH a declaration-site note AND "a CI assertion
// [that] fails if a new grant appears". A comment satisfies the first and cannot satisfy the second.
// The holder-set gate in `tests/rbac/roles.test.ts` reads this tuple.
//
// ⛔ DEPRECATED ≠ REMOVED. A deprecated key stays in the catalog, stays enforceable, and its existing
// grants stay honoured. Deprecation forbids only NEW grants. Removal is a separate, later catalog bump.

/**
 * Catalog keys that are deprecated in favour of a successor. The key remains in
 * `SEED_PERMISSION_KEYS` and `PERMISSION_CATALOG` — this marks intent, not absence.
 *
 * ⚠ Adding a key here does NOT remove it, does NOT revoke existing grants, and does NOT stop it being
 * enforced. It records that no NEW grant should be added, and gives CI something to assert over.
 */
export const DEPRECATED_PERMISSION_KEYS = [
  // Story 10.18 — superseded by `member.moderate`, the key the moderation routes actually gate on
  // (`apps/api/src/modules/member-moderation/routes.ts`). `member.suspend` has ZERO production call
  // sites and predates the moderation surface; its four grants are honoured but frozen.
  'member.suspend',
] as const satisfies readonly SeedPermissionKey[];

/** The literal union of deprecated keys. */
export type DeprecatedPermissionKey = (typeof DEPRECATED_PERMISSION_KEYS)[number];

/** The successor each deprecated key defers to. Every deprecated key MUST name one. */
export const DEPRECATED_KEY_SUCCESSOR: Readonly<Record<DeprecatedPermissionKey, SeedPermissionKey>> = {
  'member.suspend': 'member.moderate',
};

const DEPRECATED_KEY_SET: ReadonlySet<string> = new Set(DEPRECATED_PERMISSION_KEYS);

/**
 * Is `key` a deprecated catalog key? Accepts a raw string so callers needn't pre-validate.
 *
 * ⚠ This is NOT an authorization predicate and must never gate a check — a deprecated key is still
 * enforceable, and treating `isDeprecatedKey(k)` as "deny" would silently revoke live grants. It exists
 * for CI assertions, tooling, and admin-surface affordances (e.g. hiding a key from a grant picker).
 */
export function isDeprecatedKey(key: string): key is DeprecatedPermissionKey {
  return DEPRECATED_KEY_SET.has(key);
}
