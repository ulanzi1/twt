// Module Marketplace typed domain errors — Story 12.1 (QE13). Twin of helpdesk/errors.ts + pool/errors.ts.
//
// Every failed guard throws ONE of these with no event appended and the row unchanged (AC5). The domain
// functions carry ⛔ HTTP; the 12.2 / 12.3 / 12.6 routes map them (⛔ API error-mapper entry in 12.1).
//
// Only the direct-write set (`ModuleStateDirectWriteError` + its code + its message prefix + its
// detector) is surfaced at the @twt/domain TOP level — the pool trio shape — so a future error-mapping
// middleware imports the class AND the code constant directly. Everything else is reached through the
// `marketplace` namespace.

import type { ZodError, ZodIssue } from 'zod';

import type { ErrorResponseShape } from '../errors.js';

// ── The DB trigger's direct-write rejection (I1 / I2 / I3) ─────────────────────────────────────────

/** Namespaced error code for a rejected direct write to `marketplace_modules`. */
export const MODULE_STATE_DIRECT_WRITE_CODE = 'module.state_direct_write_rejected';

/**
 * The trigger's RAISE message prefix (migration 0193). The trigger uses the default `RAISE EXCEPTION`
 * SQLSTATE `P0001`, which is generic, so the prefix is the discriminator. Keep IN SYNC with the trigger
 * DDL — every RAISE in `marketplace_modules_reject_unguarded_state_write()` starts with it.
 */
export const MODULE_STATE_DIRECT_WRITE_MESSAGE_PREFIX = 'marketplace_modules direct write rejected';

/** The SQLSTATE the trigger RAISEs with. */
const MODULE_STATE_DIRECT_WRITE_SQLSTATE = 'P0001';

/**
 * A write to `marketplace_modules` was rejected by the DB trigger: an unguarded INSERT / UPDATE, a
 * guarded write that changed an immutable content column, or a guarded write that broke I3. Reachable
 * from the projector only if the guard was not set — a bug. A BEFORE trigger that RAISEs aborts its own
 * statement, so it cannot write an audit line; the catching boundary owns that.
 */
export class ModuleStateDirectWriteError extends Error {
  public readonly name = 'ModuleStateDirectWriteError';
  public readonly code = MODULE_STATE_DIRECT_WRITE_CODE;

  public constructor(public readonly detail: string) {
    super(`${MODULE_STATE_DIRECT_WRITE_MESSAGE_PREFIX}: ${stripDirectWritePrefix(detail)}`);
  }

  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: {},
        request_id: requestId,
      },
    };
  }
}

interface PgErrorLike {
  code?: string;
  message: string;
  constraint?: string;
  /** pg's `DatabaseError` always carries it (the server's required `S` field); a Node system error never does. */
  severity?: string;
}

/**
 * Walk an error's `.cause` chain (drizzle wraps the pg error, possibly more than once) and return the
 * first link carrying a string SQLSTATE `code` — or, with `pgShaped`, the first link that also carries pg's
 * `severity`, so a wrapper with its own string `code` does not hide the pg error below it (review R4-4). A local
 * copy of the `contribution/write.ts` `uniqueViolationConstraint` walker's SHAPE (G16) — that one is private and is
 * ⛔ refactored here.
 */
function findPgError(err: unknown, pgShaped = false): PgErrorLike | null {
  let cur: unknown = err;
  for (let depth = 0; depth < 8 && cur !== null && cur !== undefined; depth += 1) {
    if (typeof cur === 'object') {
      const c = cur as { code?: unknown; message?: unknown; constraint?: unknown; severity?: unknown };
      if (typeof c.code === 'string' && typeof c.message === 'string' && (!pgShaped || typeof c.severity === 'string')) {
        return {
          code: c.code,
          message: c.message,
          ...(typeof c.constraint === 'string' ? { constraint: c.constraint } : {}),
          ...(typeof c.severity === 'string' ? { severity: c.severity } : {}),
        };
      }
    }
    cur = (cur as { cause?: unknown }).cause;
  }
  return null;
}

/**
 * Drop the trigger's own prefix (and the separator after it) from a RAISE message, so the class's message
 * carries the prefix ONCE — the trigger's messages already start with it.
 */
function stripDirectWritePrefix(detail: string): string {
  return detail.startsWith(MODULE_STATE_DIRECT_WRITE_MESSAGE_PREFIX)
    ? detail.slice(MODULE_STATE_DIRECT_WRITE_MESSAGE_PREFIX.length).replace(/^[\s:—-]+/, '')
    : detail;
}

/**
 * The text of the pg error on `err`'s cause chain — ⛔ the drizzle wrapper's own message, which is
 * `Failed query: <sql>` + `params: <every bound value>` (drizzle-orm ≥ 0.44). An error that leaves this
 * module as a `message` must carry the pg text only, never the bound manifest. With no pg error on the chain
 * it falls back to the INNERMOST error's message (a plain `Error`, a test double), for the same reason.
 */
export function pgMessageOf(err: unknown): string {
  const pgErr = findPgError(err);
  if (pgErr !== null) return pgErr.message;
  let innermost: unknown = err;
  for (let depth = 0; depth < 8; depth += 1) {
    const next = innermost instanceof Error ? (innermost as { cause?: unknown }).cause : undefined;
    if (!(next instanceof Error)) break;
    innermost = next;
  }
  return innermost instanceof Error ? innermost.message : String(innermost);
}

/**
 * The SQLSTATE of the pg error on `err`'s cause chain, or null. `findPgError` accepts any link with a string
 * `code`, so a Node system error would otherwise read as one: the walk takes the first pg-SHAPED link — a string
 * `severity` (review R3-5; the five-character test alone (RP8) still let `EPIPE` / `EPERM` / `EBUSY` through) — and
 * walks PAST a coded link without one (review R4-4); its code must be five upper-case alphanumerics.
 */
export function pgSqlstateOf(err: unknown): string | null {
  const code = findPgError(err, true)?.code;
  return code !== undefined && /^[0-9A-Z]{5}$/.test(code) ? code : null;
}

/** The violated constraint name of a 23505 anywhere on the cause chain, or null. */
export function uniqueViolationConstraint(err: unknown): string | null {
  const pgErr = findPgError(err);
  if (pgErr === null || pgErr.code !== '23505') return null;
  return pgErr.constraint ?? null;
}

/** True iff `err` is the `marketplace_modules` trigger rejection (SQLSTATE `P0001` + the prefix). */
export function isModuleStateDirectWriteError(err: unknown): boolean {
  const pgErr = findPgError(err);
  return (
    pgErr !== null &&
    pgErr.code === MODULE_STATE_DIRECT_WRITE_SQLSTATE &&
    pgErr.message.startsWith(MODULE_STATE_DIRECT_WRITE_MESSAGE_PREFIX)
  );
}

// ── Constraint names the projector maps (QE8). Keep IN SYNC with schema/events_log.ts + migration 0193. ──

/** `events_log (stream_id, event_version)` — the stream-version backstop. */
export const STREAM_VERSION_CONSTRAINT = 'events_log_stream_id_event_version_uq';
/** One `module.lead_submitted` per (module, member) — migration 0193. */
export const MODULE_LEAD_MEMBER_CONSTRAINT = 'module_lead_member_uq';
/**
 * A `lead_id` is globally unique across every `module.lead_submitted` — migration 0193. DELIBERATE (checklist
 * family 9): global, not per-Pariwar, because a lead id is a caller-minted idempotency key and a reuse is a
 * 23505 whichever tenant holds it. ⭐ RE-EXAMINE if Story 12.3 lets a CLIENT choose the `lead_id`: a reused id
 * would then be a cross-tenant collision oracle — derive it server-side, or key `(pariwar_id, lead_id)`.
 */
export const MODULE_LEAD_ID_CONSTRAINT = 'module_lead_id_uq';
/**
 * The `marketplace_modules` primary key — a genesis on an already-authored `module_id`. DELIBERATE (checklist
 * family 9, review R3-3): this key, like `STREAM_VERSION_CONSTRAINT`, ignores RLS, so a genesis under one Pariwar
 * with a `module_id` that exists under ANOTHER is `ModuleGenesisAlreadyExistsError` — an existence signal across
 * tenants. Accepted because the `module_id` is minted by the caller's own server code (QE15), never chosen by a
 * client. ⭐ RE-EXAMINE if Story 12.2 lets a CLIENT choose the `module_id`: derive it server-side, or the
 * "already exists" answer becomes a cross-tenant oracle (the `MODULE_LEAD_ID_CONSTRAINT` note, for `lead_id`).
 */
export const MODULE_PKEY_CONSTRAINT = 'marketplace_modules_pkey';

// ── Lifecycle + projector ──────────────────────────────────────────────────────────────────────────

/**
 * The requested transition does not apply to the module's current state (the reducer would return
 * `null` — QE6). `projectModuleTransition` refuses to append it. ⚠ A lead is a LEGAL same-state event
 * (`active → active`), so legality is `nextModuleState(...) !== null`, ⛔ `toState !== fromState` (TR1).
 */
export class ModuleIllegalTransitionError extends Error {
  public readonly name = 'ModuleIllegalTransitionError';
  public constructor(
    public readonly moduleId: string,
    public readonly fromState: string,
    public readonly eventType: string,
  ) {
    super(`event '${eventType}' does not apply to module ${moduleId} in state '${fromState}' — refusing to append`);
  }
}

/**
 * A `(stream_id, event_version)` conflict on a module TRANSITION. Under the row lock (I10) it is reachable only
 * when the locked row's version disagrees with the stream head (drift — the projector's head check), and drift
 * is deterministic. At genesis the same 23505 is `ModuleGenesisAlreadyExistsError`, ⛔ this class (review R3-12).
 * `submitModuleLead` retries it at most `MAX_LEAD_APPEND_ATTEMPTS` times before letting it propagate — a
 * backstop that re-reads the same drift; there is no repair path yet (review RVD2).
 */
export class ModuleStreamConcurrencyError extends Error {
  public readonly name = 'ModuleStreamConcurrencyError';
  public constructor(
    public readonly moduleId: string,
    public readonly attemptedVersion: number,
  ) {
    super(`module stream ${moduleId} concurrency conflict at event_version ${String(attemptedVersion)}`);
  }
}

/** True iff `err` is the `events_log (stream_id, event_version)` unique violation. */
export function isModuleStreamVersionConflict(err: unknown): boolean {
  return uniqueViolationConstraint(err) === STREAM_VERSION_CONSTRAINT;
}

/** A genesis on a non-empty stream / an already-authored `module_id` (TR2). Also what
 *  `projectModuleTransition` throws for `module.authored`. */
export class ModuleGenesisAlreadyExistsError extends Error {
  public readonly name = 'ModuleGenesisAlreadyExistsError';
  public constructor(public readonly moduleId: string) {
    super(`module ${moduleId} already has a genesis — module.authored is first-and-only`);
  }
}

/** A transition against a module that has no row in this Pariwar (never authored, or another tenant's). */
export class ModuleGenesisMissingError extends Error {
  public readonly name = 'ModuleGenesisMissingError';
  public constructor(public readonly moduleId: string) {
    super(`module ${moduleId} has no row in this Pariwar — a transition was requested before its genesis`);
  }
}

/**
 * The `marketplace_modules` row write itself failed or matched no row (a typed wrapper). The message carries
 * the pg text only (`pgMessageOf` — ⛔ drizzle's "Failed query … params", which would hold the bound manifest),
 * and `sqlstate` keeps the underlying SQLSTATE (40P01, 42501, 23514, …) readable without walking `.cause`.
 */
export class ModulePersistError extends Error {
  public readonly name = 'ModulePersistError';
  /** The SQLSTATE of the underlying pg failure, or null when the cause is not a pg error (e.g. a 0-row UPDATE). */
  public readonly sqlstate: string | null;
  public constructor(
    public readonly moduleId: string,
    public readonly cause: unknown,
  ) {
    super(`failed to persist module row ${moduleId}: ${pgMessageOf(cause)}`);
    this.sqlstate = pgSqlstateOf(cause);
  }
}

/**
 * The caller's inputs are inconsistent: an actor / actorId mismatch, a `member` actor on a non-lead event,
 * a lead whose actor is not the member (I11), `trustee_archived` under the `system` actor (RV8), flat inputs
 * that disagree with the payload, a TRANSITION payload that fails its schema, or a genesis payload that fails
 * its schema (a programming error — the manifest was already parsed) (review R3-8).
 */
export class ModuleProjectorInputError extends Error {
  public readonly name = 'ModuleProjectorInputError';
  public constructor(
    message: string,
    public readonly cause?: unknown,
  ) {
    super(message);
  }
}

/** `parseModuleManifest` rejected its input. Wraps the ZodError (⛔ thrown bare). */
export class ModuleManifestInvalidError extends Error {
  public readonly name = 'ModuleManifestInvalidError';
  public readonly issues: readonly ZodIssue[];
  public constructor(public readonly zodError: ZodError) {
    super(
      `module manifest is invalid: ${zodError.issues
        .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
        .join('; ')}`,
    );
    this.issues = zodError.issues;
  }
}

/** The archive reason's own rule does not hold (QE6) — e.g. `valid_until_reached` before `valid_until`. */
export class ModuleArchiveReasonNotSatisfiedError extends Error {
  public readonly name = 'ModuleArchiveReasonNotSatisfiedError';
  public constructor(
    public readonly moduleId: string,
    public readonly reason: string,
    public readonly detail: string,
  ) {
    super(`module ${moduleId} cannot be archived for '${reason}': ${detail}`);
  }
}

// ── Lead + window refusals (QE6 / QE7 / QE8) ───────────────────────────────────────────────────────

/** A lead on a module that is not `active`. */
export class ModuleNotActiveError extends Error {
  public readonly name = 'ModuleNotActiveError';
  public constructor(
    public readonly moduleId: string,
    public readonly state: string,
  ) {
    super(`module ${moduleId} is '${state}', not active — it accepts no leads`);
  }
}

/** DB `now()` is outside the window a command requires (authoring, scheduling, activating, a lead). */
export class ModuleOutsideWindowError extends Error {
  public readonly name = 'ModuleOutsideWindowError';
  public constructor(
    public readonly moduleId: string,
    public readonly operation: string,
    public readonly now: Date,
    public readonly validFrom: Date,
    public readonly validUntil: Date,
  ) {
    super(
      `module ${moduleId}: '${operation}' refused at ${now.toISOString()} for the window ` +
        `[${validFrom.toISOString()}, ${validUntil.toISOString()})`,
    );
  }
}

/** A capped module has no places left. It stays `active` until the archive sweep archives it `slot_capacity_exhausted` (Story 12.6; QE7, C2). */
export class ModuleSlotsExhaustedError extends Error {
  public readonly name = 'ModuleSlotsExhaustedError';
  public constructor(public readonly moduleId: string) {
    super(`module ${moduleId} has no places left`);
  }
}

/** The member already registered interest in this module under a different `lead_id` (QE8 (iii)). */
export class ModuleLeadAlreadySubmittedError extends Error {
  public readonly name = 'ModuleLeadAlreadySubmittedError';
  public constructor(
    public readonly moduleId: string,
    public readonly memberId: string,
  ) {
    super(`member ${memberId} has already registered interest in module ${moduleId}`);
  }
}

/** The `lead_id` is already used — for a different member here, or on another module (QE8 (ii)). */
export class ModuleLeadDuplicateError extends Error {
  public readonly name = 'ModuleLeadDuplicateError';
  public constructor(
    public readonly moduleId: string,
    public readonly leadId: string,
  ) {
    super(`lead id ${leadId} is already used — refused on module ${moduleId}`);
  }
}

// ── Story 12.2 refusals (`2026-11-01-433` QE18) ────────────────────────────────────────────────────
// Typed, ⛔ HTTP — the 12.2 route's `mapModuleError` maps them (404 / 409 / 422 / 400). The first four are PRE-CHECKS:
// the route raises them on its write transaction BEFORE the audit wrapper, so a refusal writes ⛔ audit line (TR4).

/** The manifest names a partner that is not registered in THIS Pariwar (→ 422 `module.partner_unknown`). */
export class ModulePartnerUnknownError extends Error {
  public readonly name = 'ModulePartnerUnknownError';
  public constructor(public readonly partnerId: string) {
    super(`partner ${partnerId} is not registered in this Pariwar`);
  }
}

/**
 * A `state` audience was requested where the Pariwar's geo tree in force has ⛔ `state` node — or there is ⛔ tree at all
 * (`-429` C11: the wizard refuses `state` scope where there is no tree) (→ 422 `module.state_scope_requires_geo_tree`).
 */
export class ModuleScopeRequiresGeoTreeError extends Error {
  public readonly name = 'ModuleScopeRequiresGeoTreeError';
  public constructor() {
    super('a state audience needs a published geo tree with states');
  }
}

/**
 * One or more audience values are not a recorded place of this Pariwar: ⛔ a `state` / `district` node of the tree in
 * force, or (with ⛔ tree) ⛔ a listed workplace district (QE5; → 422 `module.scope_value_unknown`). `values` are the
 * admin's own input, ⛔ PII.
 */
export class ModuleScopeValueUnknownError extends Error {
  public readonly name = 'ModuleScopeValueUnknownError';
  public constructor(
    public readonly scope: 'state' | 'district',
    public readonly values: readonly string[],
  ) {
    super(`${String(values.length)} ${scope} value(s) are not a recorded place of this Pariwar`);
  }
}

/** A partner display name breaks the QE12 rules (→ 422 `module_partner.name_invalid`). Wraps the ZodError's issues. */
export class ModulePartnerNameInvalidError extends Error {
  public readonly name = 'ModulePartnerNameInvalidError';
  public readonly issues: readonly ZodIssue[];
  public constructor(public readonly zodError: ZodError) {
    super(
      `partner display name is invalid: ${zodError.issues
        .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
        .join('; ')}`,
    );
    this.issues = zodError.issues;
  }
}

/** A list cursor failed the STRICT decode (QE16, as amended) — raised in JS BEFORE any SQL (→ 400 `module.cursor_invalid`). */
export class ModuleCursorInvalidError extends Error {
  public readonly name = 'ModuleCursorInvalidError';
  public constructor(public readonly reason: string) {
    super(`module list cursor is invalid: ${reason}`);
  }
}

// ── Story 12.5 — the lead-handoff transport (`2026-11-21-483`) ──────────────────────────────────────
// Typed, ⛔ HTTP: 12.5 has ⛔ route. 12.3's lead route (the seam's caller) maps the ones it can meet; the sweep classifies the rest.
// ⛔ A member field, a URL or a secret in any message (I8) — ids and field NAMES only.

/**
 * The fields failed the allow-list (AC2): a key outside it, a missing one, a blank or over-long value, a mobile `normalizeMobile`
 * rejects. `fields` are the failing FIELD NAMES only — ⛔ a value (I8).
 */
export class LeadHandoffFieldsInvalidError extends Error {
  public readonly name = 'LeadHandoffFieldsInvalidError';
  public readonly fields: readonly string[];
  public constructor(fields: readonly string[]) {
    super(`lead member fields are invalid: ${fields.length === 0 ? '(root)' : [...new Set(fields)].join(', ')}`);
    this.fields = fields;
  }
}

/**
 * The stored fields cannot be read — retry never helps (→ W8 `failed_delivery:fields_unreadable`). `stage` says WHERE, the
 * `field-worker/crypto.ts` split: `envelope` (not an envelope), `key_rejected` (the key service refused THIS envelope — gRPC 3;
 * the same reading `-449` records, un-attested against the live service), `authentication` (the key unwrapped but the AES-GCM
 * tag failed — tampered, or sealed for another lead), `schema` (it opened, but is not a `SealedLeadMemberFieldsV1`).
 */
export class LeadHandoffFieldsUnreadableError extends Error {
  public readonly name = 'LeadHandoffFieldsUnreadableError';
  public constructor(public readonly stage: 'envelope' | 'key_rejected' | 'authentication' | 'schema') {
    super(`the lead's stored member fields cannot be read (${stage})`);
  }
}

/** The key service, or the way to it, failed — retry helps (→ W6 `held:kms_unavailable`). */
export class LeadHandoffDecryptUnavailableError extends Error {
  public readonly name = 'LeadHandoffDecryptUnavailableError';
  public constructor() {
    super("the lead's member fields could not be decrypted: the key service is unavailable");
  }
}

/**
 * `recordLeadHandoff` refused the consent (AC2): it is not a `module_lead_handoff` consent, it is for another subject or
 * another Pariwar, it is revoked, or its `consent_artifact_ref` is not this `lead_id`. A caller bug — 12.3 records the consent
 * for THIS lead in the same transaction (QE18). `reason` is a closed word.
 */
export class LeadHandoffConsentInvalidError extends Error {
  public readonly name = 'LeadHandoffConsentInvalidError';
  public constructor(
    public readonly leadId: string,
    public readonly reason: 'not_found' | 'wrong_type' | 'wrong_subject' | 'member_not_in_pariwar' | 'revoked' | 'wrong_artifact',
  ) {
    super(`lead ${leadId}: the consent cannot back this handoff (${reason})`);
  }
}

/**
 * A handoff row for this `lead_id`, or one backed by this `consent_id`, already exists (a 23505, rolled back to the savepoint so the
 * caller's transaction stays usable — 12.1 TR3). With QE18's order (submit first, write nothing on a replay) it is a caller bug.
 */
export class LeadHandoffAlreadyRecordedError extends Error {
  public readonly name = 'LeadHandoffAlreadyRecordedError';
  public constructor(
    public readonly leadId: string,
    public readonly constraint: 'lead_id' | 'consent_id',
  ) {
    super(`lead ${leadId}: a handoff is already recorded for this ${constraint}`);
  }
}

/** W13 refused: the row's member fields are gone (cancelled, erased, or purged after 30 days), so there is nothing to re-send. */
export class LeadHandoffFieldsGoneError extends Error {
  public readonly name = 'LeadHandoffFieldsGoneError';
  public constructor(public readonly leadId: string) {
    super(`lead ${leadId}: the member fields are gone — it cannot be re-sent`);
  }
}

/** W13 refused: the row is not `failed_delivery` (or not this Pariwar's) — only a failed lead is requeued. */
export class LeadHandoffNotRequeueableError extends Error {
  public readonly name = 'LeadHandoffNotRequeueableError';
  public constructor(public readonly leadId: string) {
    super(`lead ${leadId}: only a failed handoff can be re-sent`);
  }
}

// ── Story 12.5b — the partner's-own-form route (`2026-11-22-489`) ────────────────────────────────────
// Typed, ⛔ HTTP here. ⛔ A member field or a URL in any message — ids and words only (TR8: a visit's member is never paired with its
// offer in a message that could reach a log).

/** Where a `partner_form` offer was asked to pass a member on (QE4 (a)–(d)). */
export type ModuleLeadRouteOperation = 'lead' | 'projector' | 'seal' | 'record';

/**
 * ⭐ THE SEND GUARD (Story 12.5b QE4; I2). A `partner_form` offer never passes a member on: ⛔ `module.lead_submitted`, ⛔ sealed
 * envelope, ⛔ handoff row. Thrown by `submitModuleLead`, `projectModuleTransition`, `sealLeadMemberFields` and
 * `recordLeadHandoff` — so a Story 12.3 bug fails LOUDLY and never sends quietly. The database trigger
 * `marketplace_lead_handoffs_route_guard` (0216) is the backstop behind all four.
 */
export class ModuleLeadRouteRefusedError extends Error {
  public readonly name = 'ModuleLeadRouteRefusedError';
  public readonly code = 'module.lead_route_partner_form';
  public constructor(
    public readonly moduleId: string,
    public readonly operation: ModuleLeadRouteOperation,
  ) {
    super(`module ${moduleId} uses the partner's own page — it never passes a member on (refused at ${operation})`);
  }
}

/**
 * Why `openPartnerFormVisit` refused (Story 12.5b QE11), in its order: the offer (`not_found`, `not_partner_form`, `not_active`,
 * `outside_window`), then the member — R4 A's narrow side and C9's belt-and-braces (12.3 still re-checks scope, eligibility and
 * suppression first). ⛔ A member id in the message (TR8).
 */
export const PARTNER_FORM_VISIT_REFUSALS = [
  'not_found',
  'not_partner_form',
  'not_active',
  'outside_window',
  'member_not_in_pariwar',
  'member_erased',
  'member_withdrawn',
  'member_terminated',
  'account_frozen',
  'death_reported',
] as const;
export type PartnerFormVisitRefusal = (typeof PARTNER_FORM_VISIT_REFUSALS)[number];

export class PartnerFormVisitRefusedError extends Error {
  public readonly name = 'PartnerFormVisitRefusedError';
  public constructor(public readonly reason: PartnerFormVisitRefusal) {
    super(`the partner's page was not opened: ${reason}`);
  }
}

/** A partner-form operation on a `trust_sends` offer (Story 12.5b — the counts, the totals: 409 `module.not_partner_form`). */
export class ModuleNotPartnerFormError extends Error {
  public readonly name = 'ModuleNotPartnerFormError';
  public readonly code = 'module.not_partner_form';
  public constructor(public readonly moduleId: string) {
    super(`module ${moduleId} does not use the partner's own page`);
  }
}

/**
 * A partner's totals entry whose period overlaps ANOTHER period already entered for the offer (Story 12.5b review R2P17, from R2D1) — 409
 * `module.partner_form_totals_overlap`. The same period again is a correction and is allowed; a period that shares a day with a different
 * one is not, because two overlapping periods let a figure below 5 be worked out by subtraction (`-486` R3 B: "totals below 5 are not
 * shown"). It carries the existing period's dates (the admin's own entry — ⛔ a member, ⛔ a figure).
 */
export class PartnerFormTotalsOverlapError extends Error {
  public readonly name = 'PartnerFormTotalsOverlapError';
  public readonly code = 'module.partner_form_totals_overlap';
  public constructor(
    public readonly moduleId: string,
    public readonly existingPeriodStart: string,
    public readonly existingPeriodEnd: string,
  ) {
    super(`module ${moduleId}: the period overlaps ${existingPeriodStart}..${existingPeriodEnd}`);
  }
}

/** The partner's totals failed their shape (Story 12.5b QE12): `issues` carry PATHS and messages — ⛔ a value. */
export class PartnerFormTotalsInvalidError extends Error {
  public readonly name = 'PartnerFormTotalsInvalidError';
  public readonly issues: readonly { readonly path: readonly (string | number)[]; readonly message: string }[];
  public constructor(error: ZodError) {
    super(`the partner's totals are invalid: ${error.issues.map((i) => i.path.join('.') || '(root)').join(', ')}`);
    this.issues = error.issues.map((i) => ({ path: [...i.path], message: i.message }));
  }
}
