// Ground-inspection admin routes — Story 6.7 (Task 5; AC1–AC6).
//
// Thirteen scope-gated admin routes under /api/v1/p/:pariwarId/admin/claims (Story 6.32 corrected the count — it said
// "Seven" while there were ten; +2 for the inspector's questionnaire; Story 6.27f — it said "Twelve" once 6.27e's
// briefing update made thirteen). Per-endpoint hook chains
// DIFFER (AC6 — NOT one uniform chain): all share [requireAdminSession, scopeResolutionHook,
// requirePermissionHook('claim.conduct_ground_inspection', { resolveDimension, resolveValue })],
// but the LOCATOR SOURCE differs — `schedule` reads it from the request BODY, `read` from the
// query, and every id-addressed verb from the assignment ROW (loaded + stashed by
// `resolveGroundInspectionAssignment` so the sync resolvers can read it).
// The inspector-identity guard (D6) for complete/refusal/findings/photos is enforced IN the handler
// (it needs the assignment row + the override permission check), not as a separate chain link.
//
// ── ⭐ STORY 6.27f — THE LOADER BINDS THE VISIT TO THE CLAIM IN THE URL (6.27e-D3; `-533` items 2–3) ──
// Every id-addressed verb runs `resolveGroundInspectionAssignment`, so the binding lives THERE, once, for all eleven:
// a visit whose own claim is not the URL's claim is the SAME 404 `ground_inspection.not_found` as a missing visit,
// answered BEFORE the conduct gate (a mismatch is indistinguishable from a miss) and before the row is stashed. The
// URL claim is compared through `ids.claimId` (it lower-cases), never raw — the operator types the claim id. The
// loader is tagged `GROUND_INSPECTION_VISIT_LOADER`; `ground-inspection-route-table.spec.ts` proves every route under
// `…/ground-inspection/` carries it. ⛔ Re-add a per-handler binding: the route-by-route pattern is what left five open.
//
// ── ⭐ STORY 6.17 — THE GATE DIMENSION IS A PROPERTY OF THE ROW, NOT OF THE ROUTE ───────────────
// Decision `2026-08-13-104`, D2. A locator carrying a `block` is checked at `dimension: 'block'`;
// one carrying none is checked at `dimension: 'district'`, byte-identically to Story 6.7. Both
// halves are resolved per request INSIDE the hook closure (`resolveDimension` + `resolveValue`),
// because `requirePermissionHook`'s plain `dimension` option is captured once at construction time
// and one route registration serves both row shapes.
//   ⛔ NOT an unconditional block gate — that would make every pre-6.17 row unreachable AND revoke
//      district_admin in every Pariwar with no published tree (i.e. every Pariwar: there is no
//      writer surface and no code default geography, ADR-0038). It would ship as a total outage.
//   ⛔ NOT an OR of two checks — strictly wider than either gate, and it would deliver the ancestry
//      outcome while deleting the ancestry mechanism.
//   ⛔ NO FALLBACK when the tree is absent (D6) — a block-tagged row in a treeless Pariwar DENIES
//      the district_admin ancestry path. Absence must DENY, never widen: a grant-on-absence rule
//      makes the absence of data widen authorization and makes publishing a tree narrow it. There
//      is deliberately no code below that inspects `request.geoTree` to decide a dimension.
//   ⛔ The resolvers stay SYNCHRONOUS and do NO I/O — `rbac.hasPermission` is a pure predicate
//      (ADR-0008 Decision 8), and the row is already stashed on `request.groundInspection`.

import { GroundInspectionSaveAnswerRequest } from '@twt/contracts';
import { claim, schema as domainSchema, ids, type rbac } from '@twt/domain';
import type { FastifyInstance, FastifyRequest, preHandlerHookHandler } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import type { AppDeps } from '../../context.js';
import { NotFoundError, UnauthorizedError } from '../../http-errors.js';
import { scopeResolutionHook } from '../../middleware/scope-resolution/index.js';
import { requireAdminSession } from '../auth/shared/session-guard.js';
import { requirePermissionHook } from '../rbac/index.js';
import { createGroundInspectionHandlers } from './claims.ground-inspection.handlers.js';

const TAG = 'ground-inspection';
const CONDUCT_KEY = 'claim.conduct_ground_inspection';

// ── Zod request schemas (enum tuples derived from the ONE domain source — no drift) ──

const StageEnum = z.enum(domainSchema.GROUND_INSPECTION_STAGES);
const SiteTypeEnum = z.enum(domainSchema.GROUND_INSPECTION_SITE_TYPES);
const RefusalReasonEnum = z.enum(domainSchema.GROUND_INSPECTION_REFUSAL_REASONS);

// Structured findings are a BOUNDED, non-PII enum map (AC2 / Dev Notes "Notes model"): a fixed
// key set, each a `yes | no | unclear` verdict — NOT a free `record(string, unknown)` sink (that
// would let free-text PII into a plaintext jsonb column the console + logs treat as safe). Re-tune
// the SET by editing this DATA, never by branching logic on it.
const FINDING_KEYS = ['residence_confirmed', 'neighbours_confirmed', 'death_confirmed_visually', 'documents_seen'] as const;
const StructuredFindings = z.record(z.enum(FINDING_KEYS), z.enum(['yes', 'no', 'unclear'])).optional();

/** The scheduling attributes (shared by schedule + reschedule; the replacement's attrs on reschedule). */
const ScheduleBody = z
  .object({
    district: z.string().min(1),
    // Story 6.17 — OPTIONAL. Present ⇒ the assignment is gated at `dimension: 'block'`; absent ⇒ at
    // `dimension: 'district'`, exactly as before. ⛔ Stored byte-as-supplied: no `.trim()`, no
    // case-folding — `geo-tree/resolver.ts` made that exact commitment for that exact reason, and a
    // route that case-folded while the tree did not would resolve `Bihar ⊇ patna` but not
    // `Patna ⊇ patna` within ONE request. ⛔ Immutable on reschedule (D3).
    block: z.string().min(1).optional(),
    inspectionStage: StageEnum,
    inspectionSiteType: SiteTypeEnum,
    // Story 6.27b code review round 2 (V2) — trimmed here (a blank id is a 400), lower-cased by the writer's ONE normaliser.
    inspectorActorId: z.string().trim().min(1),
    scheduledAt: z.string().datetime(),
    // Plaintext PII — the route encrypts before insert (never persisted/logged in the clear).
    locationDetail: z.string().min(1).nullish(),
    familyContact: z.string().min(1).nullish(),
    notes: z.string().min(1).nullish(),
    // Bounded non-PII findings map.
    structuredFindings: StructuredFindings,
  })
  .strict();

const FindingsBody = z
  .object({
    structuredFindings: StructuredFindings,
    notes: z.string().min(1).nullish(),
  })
  .strict();

/** ⭐ Story 6.27e (AC11; `2026-11-29-530` VB6 (A)) — the scheduler's briefing update: text required (⛔ clearing a briefing). */
const BriefingBody = z
  .object({
    notes: z.string().min(1),
  })
  .strict();

/**
 * ⭐ Story 6.26a (GI4 / GI5) — the completion body gains the inspector's original-certificate record and the date of
 * death. Each new field is OPTIONAL in the SCHEMA on purpose: a MISSING item is the writer's typed 409
 * (`ground_inspection.original_certificate_required` / `…death_date_required`), which names what is missing; only a
 * MALFORMED value is a 400 here (an unreal calendar date, a time ⛔ not `HH:MM` 24h).
 */
const CompleteBody = z
  .object({
    structuredFindings: StructuredFindings,
    notes: z.string().min(1).nullish(),
    originalCertificateVerdict: z.enum(domainSchema.GROUND_INSPECTION_CERTIFICATE_VERDICTS).nullish(),
    // The CURRENT certificate's token (= its upload id — the uuid the console already calls `certificateToken`).
    comparedCertificateToken: z.string().uuid().nullish(),
    // The family's date on a full visit; the date printed on the original on a certificate check.
    deathDate: z
      .string()
      .refine((v) => claim.isRealCalendarDate(v), { message: 'deathDate must be a real YYYY-MM-DD date' })
      .nullish(),
    // The family's time (`HH:MM`, 24h) — omitted / null = "not known". ⛔ Refused on a certificate check (409-free:
    // the writer's 400). The pattern is the domain's ONE definition.
    deathTime: z.string().regex(claim.DEATH_TIME_PATTERN, 'deathTime must be HH:MM (24h)').nullish(),
  })
  .strict();

/**
 * ⭐ Story 6.27d (AC6) — the family's re-told answer to ONE differing question. `note` is `.min(1)` with ⛔ no `.max` —
 * exactly as `CompleteBody.notes` (there is ⛔ no visit-notes limit to copy). ⭐ Code review round 2 (R2-15): ⛔ a blank
 * note either — a note is ONE per (assignment, question) and append-only, so whitespace would fill the slot for good and the
 * family's real answer could ⛔ be recorded. The text is stored AS TYPED (⛔ trimmed); only the refusal looks past spaces.
 * ⭐ Round 3 (R3-10): "blank" = ⛔ VISIBLE character — `trim()` keeps the default-ignorable code points (U+200B, U+2060,
 * U+FEFF, the variation selectors, the Hangul fillers …) and the Braille blank, which fill the slot just as invisibly
 * (`\p{Cf}` missed some and refused a few visible signs — the fix-diff review). The admin's Save uses the SAME predicate.
 */
const HAS_VISIBLE_CHAR = /[^\p{White_Space}\p{Default_Ignorable_Code_Point}\u2800]/u;
const DiscrepancyNoteBody = z
  .object({
    questionKey: z.enum(domainSchema.INSPECTION_DISCREPANCY_QUESTION_KEYS),
    note: z.string().min(1).refine((s) => HAS_VISIBLE_CHAR.test(s), { message: 'note must not be blank' }),
  })
  .strict();

const RefusalBody = z
  .object({
    disposition: z.enum(['photo_refused', 'evidence_unavailable']),
    refusalReason: RefusalReasonEnum,
    // The mandatory encrypted reason note (PII) — the route encrypts before insert.
    reasonNote: z.string().min(1),
  })
  .strict();

const ClaimParam = z.object({ pariwarId: z.string().uuid(), claimCaseId: z.string().uuid() }).strict();
/** Story 6.32 — the questionnaire save addresses ONE question by its stable key. */
const AnswerParam = z
  .object({
    pariwarId: z.string().uuid(),
    claimCaseId: z.string().uuid(),
    ground_inspection_id: z.string().uuid(),
    questionKey: z.string().regex(/^[a-z][a-z0-9_]*$/),
  })
  .strict();
/** Id-addressed verbs carry the pariwar + claim + assignment id in the path. */
const InspectionParam = z
  .object({ pariwarId: z.string().uuid(), claimCaseId: z.string().uuid(), ground_inspection_id: z.string().uuid() })
  .strict();
/**
 * AC5 read locator — Story 6.17 (D4): EXACTLY ONE of `district` / `block`.
 *
 * The route required `?district=` before this story, which a `block_admin` can never satisfy (its
 * `block` scopeCeiling cannot reach a district-dimension check). Now the gate resolves its dimension
 * from whichever locator the operator supplied.
 * ⛔ BOTH ⇒ 400, never a silent precedence rule — a request that names two jurisdictions has not
 *    said which one it is asking authorization for.
 * ⛔ NEITHER ⇒ 400 — it must never degrade into "return every assignment on the claim"; that is the
 *    6.10 console's cross-district view, reached through a different key.
 */
const ReadQuery = z
  .object({ district: z.string().min(1).optional(), block: z.string().min(1).optional() })
  .strict()
  .refine((q) => (q.district === undefined) !== (q.block === undefined), {
    message: 'Supply exactly one of `district` or `block`',
  });

/**
 * Marks the visit-loader preHandler. `ground-inspection-route-table.spec.ts` (Story 6.27f AC3) introspects the route
 * table for it, so a route under `…/ground-inspection/` that forgets the loader — and with it the claim binding — fails
 * CI. The `ADMIN_SESSION_GUARD` shape.
 */
export const GROUND_INSPECTION_VISIT_LOADER = Symbol('twt.groundInspectionVisitLoader');

/**
 * PreHandler: load the id-addressed assignment (tenant-scoped) + stash it on `request.groundInspection`
 * so `requirePermissionHook`'s (synchronous) resolveValue can read the assignment's OWN district (D6)
 * and the handler can reuse the row. Runs AFTER scope-resolution (needs request.scopeTx). A miss → 404.
 *
 * ⭐ Story 6.27f (6.27e-D3, `-533` item 2) — it BINDS the visit to the claim in the URL: a visit whose own claim is
 * another is the SAME 404 as a miss (6.32 R4 / S2 and 6.27e R1 bound six routes one by one; this binds all eleven).
 * The URL claim goes through `ids.claimId` — it lower-cases, so an upper-case claim id is the same claim (6.27e-D1).
 * ⛔ Stash before the check: a later hook reading `request.groundInspection` would see the other claim's visit.
 *
 * ⚠ Cost, chosen on purpose (UB1; `ground-inspection.spec.ts` AC2 pins it): the 404 answers BEFORE the conduct gate, so a
 * caller whose grants in the Pariwar do not cover the visit's district (AC2's `district_admin` of another district) gets this
 * silent 404 and no `authz.denied` line for a mismatched claim, and the gate's 403 for a matching pair — such a caller,
 * holding both ids, can tell whether the visit is that claim's. (A caller with no grant in the Pariwar never reaches the
 * loader: the scope hook answers first.) Re-examine if a route ever needs a mismatch AUDITED as a denied attempt: the check
 * would move AFTER the gate as a new hook, and the chain order that `ground-inspection-route-table.spec.ts` pins (length 4,
 * positions 0–3) would change with it.
 */
function resolveGroundInspectionAssignment(): preHandlerHookHandler {
  const loader: preHandlerHookHandler = async function preHandler(request: FastifyRequest): Promise<void> {
    const scopeTx = request.scopeTx;
    if (!scopeTx) throw new UnauthorizedError('Authentication required', 'auth.session_required');
    const { claimCaseId, ground_inspection_id } = request.params as { claimCaseId: string; ground_inspection_id: string };
    const found = await claim.getGroundInspectionById(
      scopeTx.tx,
      ids.pariwarId(scopeTx.pariwarId),
      ids.groundInspectionId(ground_inspection_id),
    );
    if (!found || found.inspection.claimCaseId !== ids.claimId(claimCaseId)) {
      throw new NotFoundError('Ground inspection not found', 'ground_inspection.not_found');
    }
    request.groundInspection = found.inspection;
  };
  // Tag the returned handler so the route-table test can recognise it.
  Object.defineProperty(loader, GROUND_INSPECTION_VISIT_LOADER, { value: true, enumerable: false });
  return loader;
}

export function registerGroundInspectionRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createGroundInspectionHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const adminSession = requireAdminSession(deps);
  const scope = scopeResolutionHook(deps);
  const resolveAssignment = resolveGroundInspectionAssignment();

  // ── The locator resolvers (synchronous — read the already-validated body / query / stashed row) ──
  //
  // ⭐ ONE RULE, APPLIED AT THREE SOURCES (Story 6.17, D2): a locator with a block is a BLOCK
  // locator; one without is a DISTRICT locator. `blockAware` turns any "{ district, block }" source
  // into the (dimension, value) pair the gate needs, so the rule is written ONCE and cannot drift
  // between the body, the row and the query.
  type Locator = { district?: string | null; block?: string | null };

  const blockAware = (from: (request: FastifyRequest) => Locator | undefined) => ({
    resolveDimension: (request: FastifyRequest): rbac.ScopeDimension =>
      from(request)?.block != null ? 'block' : 'district',
    resolveValue: (request: FastifyRequest): string | null => {
      const loc = from(request);
      // A null value fails closed in the domain predicate — an unresolved locator never allows.
      return (loc?.block != null ? loc.block : loc?.district) ?? null;
    },
  });

  const fromBody = (request: FastifyRequest): Locator | undefined => request.body as Locator | undefined;
  // The assignment ROW — the authoritative locator for every id-addressed verb. This is the row the
  // `resolveGroundInspectionAssignment` preHandler already loaded, so reading it costs no I/O.
  const fromRow = (request: FastifyRequest): Locator | undefined => request.groundInspection;
  const fromQuery = (request: FastifyRequest): Locator | undefined => request.query as Locator | undefined;

  const conductFromBody = requirePermissionHook(deps, CONDUCT_KEY, blockAware(fromBody));
  const conductFromRow = requirePermissionHook(deps, CONDUCT_KEY, blockAware(fromRow));
  const conductFromQuery = requirePermissionHook(deps, CONDUCT_KEY, blockAware(fromQuery));

  // AC1 — schedule (district from the request body).
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/ground-inspection',
    {
      schema: { params: ClaimParam, body: ScheduleBody, tags: [TAG] },
      preHandler: [adminSession, scope, conductFromBody],
    },
    h.schedule,
  );

  // AC1/D5 — reschedule (district from the target assignment row; district-authority op, no inspector guard).
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/ground-inspection/:ground_inspection_id/reschedule',
    {
      schema: { params: InspectionParam, body: ScheduleBody, tags: [TAG] },
      preHandler: [adminSession, scope, resolveAssignment, conductFromRow],
    },
    h.reschedule,
  );

  // AC2 — record findings (district from row; + inspector guard in the handler).
  r.patch(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/ground-inspection/:ground_inspection_id',
    {
      schema: { params: InspectionParam, body: FindingsBody, tags: [TAG] },
      preHandler: [adminSession, scope, resolveAssignment, conductFromRow],
    },
    h.recordFindings,
  );

  // ⭐ Story 6.27e (AC11; `2026-11-29-530` VB6 (A)) — the visit's SCHEDULER updates its briefing while it is `scheduled`
  // (district / block from the row — the existing conduct gate, ⛔ a new key; the scheduler check is the writer's, under the
  // row lock). ⛔ Idempotency-Key: the same text twice is the same state (findings has none either).
  r.put(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/ground-inspection/:ground_inspection_id/briefing',
    {
      schema: { params: InspectionParam, body: BriefingBody, tags: [TAG] },
      preHandler: [adminSession, scope, resolveAssignment, conductFromRow],
    },
    h.updateBriefing,
  );

  // AC3 — upload one photo (multipart; district from row; + inspector guard in the handler).
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/ground-inspection/:ground_inspection_id/photos',
    {
      schema: {
        params: InspectionParam,
        tags: [TAG],
        consumes: ['multipart/form-data'],
      },
      preHandler: [adminSession, scope, resolveAssignment, conductFromRow],
    },
    h.uploadPhoto,
  );

  // AC4 — complete (district from row; + inspector guard + mandatory-photo in the handler/writer).
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/ground-inspection/:ground_inspection_id/complete',
    {
      schema: { params: InspectionParam, body: CompleteBody, tags: [TAG] },
      preHandler: [adminSession, scope, resolveAssignment, conductFromRow],
    },
    h.complete,
  );

  // ⭐ Story 6.26a (GI4) — the inspector is SHOWN the claim's CURRENT uploaded certificate, to compare with the original
  // they hold: the token, content type and a 300 s signed URL. Gated exactly as the other id-addressed verbs (the
  // row's dimension), PLUS the D6 inspector guard in the handler (the assigned inspector, or an override holder).
  r.get(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/ground-inspection/:ground_inspection_id/certificate',
    {
      schema: { params: InspectionParam, tags: [TAG] },
      preHandler: [adminSession, scope, resolveAssignment, conductFromRow],
    },
    h.certificate,
  );

  // ⭐ Story 6.27d (AC5) — the inspector's RE-READ of their discrepancy result (+ ALL the assignment's notes). Gated as
  // `complete` (the row's dimension) PLUS the D6 identity guard in the handler (the assigned inspector, or an override
  // holder); the hidden check is the handler's.
  r.get(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/ground-inspection/:ground_inspection_id/discrepancy',
    {
      schema: { params: InspectionParam, tags: [TAG] },
      preHandler: [adminSession, scope, resolveAssignment, conductFromRow],
    },
    h.discrepancy,
  );

  // ⭐ Story 6.27d (AC6) — the family's re-told answer, ONE per differing question. Gated as `complete`; the identity guard,
  // the window, the hidden refusal and the showing are the handler's / writer's.
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/ground-inspection/:ground_inspection_id/discrepancy-notes',
    {
      schema: { params: InspectionParam, body: DiscrepancyNoteBody, tags: [TAG] },
      preHandler: [adminSession, scope, resolveAssignment, conductFromRow],
    },
    h.recordDiscrepancyNote,
  );

  // ⭐ Story 6.32 (IQ10; AC3) — the inspector's questionnaire for the family: the served definition + the inspector's own
  // answers, and the save of ONE answer. Gated as `complete` (the row's dimension) PLUS the D6 identity guard in the handler
  // (the assigned inspector, or an override holder); the window, `scheduled` and ⛔ a certificate check are the writer's.
  r.get(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/ground-inspection/:ground_inspection_id/questionnaire',
    {
      schema: { params: InspectionParam, tags: [TAG] },
      preHandler: [adminSession, scope, resolveAssignment, conductFromRow],
    },
    h.questionnaire,
  );
  r.put(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/ground-inspection/:ground_inspection_id/questionnaire/answers/:questionKey',
    {
      schema: { params: AnswerParam, body: GroundInspectionSaveAnswerRequest, tags: [TAG] },
      preHandler: [adminSession, scope, resolveAssignment, conductFromRow],
    },
    h.saveQuestionnaireAnswer,
  );

  // AC4a — refusal disposition (district from row; + inspector guard in the handler).
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/ground-inspection/:ground_inspection_id/refusal',
    {
      schema: { params: InspectionParam, body: RefusalBody, tags: [TAG] },
      preHandler: [adminSession, scope, resolveAssignment, conductFromRow],
    },
    h.refuse,
  );

  // AC5 — read the claim's assignments under ONE locator: `?district=` OR `?block=`, exactly one
  // (Story 6.17, D4). The gate resolves its dimension from whichever was supplied.
  r.get(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/ground-inspection',
    {
      schema: { params: ClaimParam, querystring: ReadQuery, tags: [TAG] },
      preHandler: [adminSession, scope, conductFromQuery],
    },
    h.read,
  );
}
