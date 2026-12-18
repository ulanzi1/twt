// The member's offer shelf — Story 12.3 (Task 2; Decision `2026-12-01-538` QE1–QE4, QE6, QE25; carrying out 12.1's C1 / C9 / C12).
//
// WHO SEES, AND MAY ACT ON, A PARTNER OFFER. This file is the ONE place that rule lives (I2): the shelf list, every act's re-check and
// the counts batch all call the same pure predicate (`isOfferForMember`) over the same context (`loadMemberAudienceContext`), and the
// list and the counts share the same offerable SQL (`OFFERABLE_MODULE_SQL`). A second copy anywhere is a defect (the API's grep fence).
//
// ── The meaning evaluated (Policy meaning, AI-10-1; the story's member sentence) ─────────────────────────────────────────────────────
//   · Offerable (12.1 C1, `-427` QE7): `active`, `valid_from <= now() < valid_until` (half-open — the DB's `now()`, TR5), and uncapped
//     or `slots_remaining > 0`. This filter STAYS the member-facing gate (Story 12.6 QE10, I1): the archive sweep archives an
//     ended or full offer only on its next 5-minute tick, waits while a send is pending (QE11 (B)), and refuses under an RLS-bound
//     login — so between an offer's end and its archive it is still `active`, and is filtered HERE (KC-3).
//   · Audience (`-429`'s visibility meanings): `members-all` is the whole Pariwar; `state` / `district` match the member's level BYTE FOR
//     BYTE (⛔ trim, ⛔ case fold, ⛔ normalisation — TR4) and any typed absence denies; zero clauses restrict nothing beyond scope; each
//     `member_state_in` clause must hold; an unparseable stored filter reaches NOBODY (fail-closed, one warning, ⛔ member id).
//   · `withdrawn` / `anonymized` never see an offer, whatever the clauses say (C9).
//   · QE25 (the author's NEW conjunct — amends `-427` QE9 and `-429`'s visibility meaning by name): a `trust_sends` offer is hidden from
//     a member with no name on record — the form could not show the four details `-484` Q3 A requires, and the seal would refuse.
//   · The standing stops (`readMemberStandingP2toP5` — erased, withdrawn, terminated, frozen, death reported; ⛔ a copy, G6): the member
//     sees no offer and can act on none (QE6). The caller returns an empty page or a uniform 404 (QE7).
//
// ⚠ The shelf filter is NOT an authorization (C9): `checkMemberMayUseOffer` re-runs the same rule on the server before every act.
// ⚠ It does NOT apply the offerable rule (QE4, TR29): the domain commands refuse a closed offer themselves AFTER answering a replay, so
//   a retry of a submit that took the last place still answers its first result.
// ⚠ Every function here runs on the caller's SCOPED transaction (`openScopeTx` — `app.pariwar_id` set, READ COMMITTED): the frozen-overlay
//   read needs the GUC (TR3). ⛔ `withCompensatingAudit` in the domain (12.2 I11).

import type pg from 'pg';

import { getLogger } from '@twt/logger';

import type { Db } from '../db.js';
import { loadGeoTree } from '../geo-tree/registry.js';
import type { MemberId, ModuleId, PariwarId } from '../ids/index.js';
import { resolveMemberGeoNode } from '../member-geo/resolve.js';
import type { MemberGeoNode } from '../member-geo/types.js';
import { getCurrentMemberState, memberExists } from '../member/read.js';
import { clampLimit } from '../pagination.js';
import type { MemberLifecycleState } from '../schema/members.js';
import {
  SHELF_POSITION_MAX,
  SHELF_POSITION_MIN,
  SHELF_UNPOSITIONED_SENTINEL,
} from '../schema/marketplace_module_shelf_positions.js';
import type { MarketplaceModuleLeadRoute } from '../schema/marketplace_modules.js';
import { ModuleCursorInvalidError, ModuleGenesisMissingError } from './errors.js';
import { EligibilityFilterV1Schema, ScopeFilterV1Schema } from './filters.js';
import { readMemberStandingP2toP5, type MemberStandingStop } from './lead-handoff.js';
import { isPgTimestamptzText } from './read.js';

// ── The audience context (resolved ONCE per request — the 10.9 D4 shape) ─────────────────────────────────────────────────────────────

/** Everything the pure predicate needs about the member. ⛔ a `Db` handle: the predicate stays pure and synchronous (no N+1). */
export interface MemberAudienceContext {
  /** The REPLAYED lifecycle state (`members.state` is a projected cache — G5). */
  readonly memberState: MemberLifecycleState;
  /** The member's geography, every level typed-absent on its own (Story 1.19). */
  readonly geo: MemberGeoNode;
  /** QE25 — the member has a `member_kyc_profiles` row (whose name is NOT NULL). */
  readonly hasNameOnRecord: boolean;
}

/** Why a member may use no offer at all: not a member of this Pariwar (P0), or a standing stop (P2–P5). */
export type MemberOfferStop = 'member_not_in_pariwar' | MemberStandingStop;

export type MemberAudienceContextResult =
  | { readonly ok: true; readonly ctx: MemberAudienceContext }
  | { readonly ok: false; readonly stop: MemberOfferStop };

/**
 * Load the member's audience context ONCE: P0 `memberExists` FIRST (TR1 — `getCurrentMemberState` defaults to `pending-kyc` for an empty
 * stream), then the shared standing reader (`fieldsGone: false` — no sealed envelope on this path, as `openPartnerFormVisit` passes;
 * TR2), then the replayed state, the geo (the in-force tree at the DB clock, `resolveMemberGeoNode`) and QE25's one EXISTS read.
 * Runs on the caller's scoped transaction (TR3).
 */
export async function loadMemberAudienceContext(
  db: Db,
  client: Pick<pg.PoolClient, 'query'>,
  input: { readonly pariwarId: PariwarId; readonly memberId: MemberId },
): Promise<MemberAudienceContextResult> {
  const P = input.pariwarId.toLowerCase() as PariwarId;
  const M = input.memberId.toLowerCase() as MemberId;
  if (!(await memberExists(db, P, M))) return { ok: false, stop: 'member_not_in_pariwar' };
  const stop = await readMemberStandingP2toP5(db, client, P, M, { fieldsGone: false });
  if (stop !== null) return { ok: false, stop };
  const memberState = await getCurrentMemberState(db, M);
  const at = (await client.query<{ at: Date }>('SELECT clock_timestamp() AS at')).rows[0]?.at ?? new Date();
  const tree = await loadGeoTree(db, P, at);
  const geo = await resolveMemberGeoNode(db, P, M, tree, at);
  const named = await client.query<{ ok: boolean }>(
    'SELECT EXISTS (SELECT 1 FROM member_kyc_profiles WHERE pariwar_id = $1 AND member_id = $2) AS ok',
    [P, M],
  );
  return { ok: true, ctx: { memberState, geo, hasNameOnRecord: named.rows[0]?.ok === true } };
}

// ── The pure predicate (QE1) ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Where the one fail-closed warning goes (an unparseable stored filter). ⛔ member id, ⛔ module id in it (I7). */
export interface ShelfLogger {
  warn(message: string, context?: Record<string, unknown>): void;
}

const defaultShelfLogger: ShelfLogger = {
  warn(message, context) {
    getLogger().warn({ component: 'module-shelf', ...context }, message);
  },
};

/** The lifecycle states that never see an offer, whatever a filter says (C9). */
const NEVER_IN_AUDIENCE: ReadonlySet<MemberLifecycleState> = new Set<MemberLifecycleState>(['withdrawn', 'anonymized']);

/**
 * PURE: is the member in the audience a module's two STORED filters describe? `scopeFilter` / `eligibilityFilter` are the raw jsonb
 * values — parsed here with the write-time schemas, so a row the grammar refuses (a hand-edited one, a two-clause filter — v1 allows each
 * kind once) reaches NOBODY. ⛔ Never async, ⛔ never a query (the caller resolved `ctx` once).
 */
export function isMemberInModuleAudience(
  ctx: MemberAudienceContext,
  scopeFilter: unknown,
  eligibilityFilter: unknown,
  logger: ShelfLogger = defaultShelfLogger,
): boolean {
  if (NEVER_IN_AUDIENCE.has(ctx.memberState)) return false;
  const scope = ScopeFilterV1Schema.safeParse(scopeFilter);
  if (!scope.success) {
    logger.warn('stored module filter unparseable — reaches nobody', { filter: 'scope' });
    return false;
  }
  const eligibility = EligibilityFilterV1Schema.safeParse(eligibilityFilter);
  if (!eligibility.success) {
    logger.warn('stored module filter unparseable — reaches nobody', { filter: 'eligibility' });
    return false;
  }
  if (!inScope(ctx.geo, scope.data)) return false;
  return eligibility.data.clauses.every((clause) => {
    switch (clause.kind) {
      case 'member_state_in':
        return (clause.states as readonly string[]).includes(ctx.memberState);
      default: {
        // A new clause kind must add its own arm here; until it does, it reaches nobody (fail-closed). ⚠ `return false`, ⛔ the
        // `never`-typed value (a truthy string at runtime would PASS `.every` and reach everybody — code review P10).
        const _exhaustive: never = clause.kind;
        void _exhaustive;
        return false;
      }
    }
  });
}

function inScope(geo: MemberGeoNode, scope: ReturnType<typeof ScopeFilterV1Schema.parse>): boolean {
  switch (scope.scope) {
    case 'members-all':
      return true;
    case 'state':
    case 'district': {
      const level = scope.scope === 'state' ? geo.state : geo.district;
      // ⛔ BYTE-IDENTICAL: `includes` is `===` on strings — case-sensitive, untrimmed, un-normalised (TR4).
      return level.available && scope.values.includes(level.value);
    }
    default: {
      // Fail-closed: an unknown scope reaches nobody (⛔ return the `never`-typed value — a truthy object would reach everybody).
      const _exhaustive: never = scope;
      void _exhaustive;
      return false;
    }
  }
}

/** What the predicate reads off an offer: its route and its two stored filters. */
export interface OfferAudienceFields {
  readonly leadRoute: MarketplaceModuleLeadRoute;
  readonly scopeFilter: unknown;
  readonly eligibilityFilter: unknown;
}

/** The ONE rule (I2): in the audience AND, for a `trust_sends` offer, a name on record (QE25). The list, the re-check and the counts. */
export function isOfferForMember(ctx: MemberAudienceContext, offer: OfferAudienceFields, logger: ShelfLogger = defaultShelfLogger): boolean {
  if (!isMemberInModuleAudience(ctx, offer.scopeFilter, offer.eligibilityFilter, logger)) return false;
  return offer.leadRoute !== 'trust_sends' || ctx.hasNameOnRecord;
}

// ── Offerable (QE2 — the ONE SQL fragment, alias `m`) ────────────────────────────────────────────────────────────────────────────────

/**
 * The offerable rule IN SQL over `marketplace_modules m`, against the DB's `now()` (the transaction start — TR5): `active`, inside the
 * half-open window, and uncapped or with a place left. The list and the counts batch splice this; ⛔ another spelling anywhere.
 */
export const OFFERABLE_MODULE_SQL =
  "m.current_state = 'active' AND m.valid_from <= now() AND now() < m.valid_until AND (m.slot_capacity IS NULL OR m.slots_remaining > 0)";

// ── The shelf cursor (QE2) ───────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A keyset position on the shelf order: `COALESCE(position, 10000)`, the EXACT `valid_from::text` (µs — ⛔ a JS `Date`), the id. */
export interface ShelfCursor {
  readonly position: number;
  readonly validFromExact: string;
  readonly moduleId: ModuleId;
}

/** The longest shelf cursor `decodeShelfCursor` accepts (a server-built one is ~120 characters). */
export const SHELF_CURSOR_MAX_LENGTH = 256;

const LOWER_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const BASE64URL = /^[A-Za-z0-9_-]+$/;

/** The opaque cursor: base64url (⛔ padding) of the CANONICAL `{"p":…,"v":…,"m":…}`. */
export function encodeShelfCursor(c: ShelfCursor): string {
  return Buffer.from(JSON.stringify({ p: c.position, v: c.validFromExact, m: c.moduleId }), 'utf8').toString('base64url');
}

/**
 * Decode a shelf cursor STRICTLY, in JS, BEFORE any SQL — the `decodeModuleCursor` discipline (canonical base64url, fatal UTF-8 with the
 * BOM kept, exactly the keys `p`, `v`, `m` in order, the canonical JSON text), plus: `p` an integer in `[1, 10000]` (a real position or
 * the unpositioned sentinel), `v` a `timestamptz` text with every field in range, `m` a lower-case UUID.
 *
 * @throws ModuleCursorInvalidError
 */
export function decodeShelfCursor(s: unknown): ShelfCursor {
  const fail = (reason: string): never => {
    throw new ModuleCursorInvalidError(reason);
  };
  if (typeof s !== 'string' || s.length < 1 || s.length > SHELF_CURSOR_MAX_LENGTH) fail('length');
  const str = s as string;
  if (!BASE64URL.test(str) || str.length % 4 === 1) fail('alphabet');
  const bytes = Buffer.from(str, 'base64url');
  if (bytes.toString('base64url') !== str) fail('not canonical base64url');
  let text = '';
  try {
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    fail('not utf-8');
  }
  let obj: unknown;
  try {
    obj = JSON.parse(text);
  } catch {
    fail('not json');
  }
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) fail('not an object');
  const rec = obj as Record<string, unknown>;
  const keys = Object.keys(rec);
  if (keys.length !== 3 || keys[0] !== 'p' || keys[1] !== 'v' || keys[2] !== 'm') fail('keys');
  const { p, v, m } = rec;
  if (typeof p !== 'number' || typeof v !== 'string' || typeof m !== 'string') fail('field types');
  if (text !== JSON.stringify({ p, v, m })) fail('not canonical json');
  const position = p as number;
  if (!Number.isInteger(position) || position < SHELF_POSITION_MIN || position > SHELF_UNPOSITIONED_SENTINEL) fail('position');
  if (!isPgTimestamptzText(v as string)) fail('valid_from');
  if (!LOWER_UUID.test(m as string)) fail('module id');
  return { position, validFromExact: v as string, moduleId: m as ModuleId };
}

// ── The shelf page (QE2, QE6, QE15, QE25) ────────────────────────────────────────────────────────────────────────────────────────────

/** A member's own interest in a `trust_sends` offer: the IST dates it was shown and (if so) withdrawn — ⛔ delivery (I8). */
export interface ShelfInterest {
  /** `YYYY-MM-DD`, the handoff's `created_at` in IST, computed in SQL. */
  readonly shownAt: string;
  /** `YYYY-MM-DD`, the consent's `revoked_at` in IST, or null. */
  readonly withdrawnAt: string | null;
}

/** One shelf card — the FIELD PICK (I1): ⛔ a URL, a secret name, a capacity, places left, branding, a partner id, a lead id, a date. */
export interface ShelfItem {
  readonly moduleId: ModuleId;
  readonly leadRoute: MarketplaceModuleLeadRoute;
  readonly partnerNameEn: string;
  readonly partnerNameHi: string;
  readonly nameEn: string;
  readonly nameHi: string;
  readonly descriptionEn: string;
  readonly descriptionHi: string;
  /** `trust_sends` only; null when the member has shown no interest (and always for `partner_form`). */
  readonly interest: ShelfInterest | null;
}

export interface ShelfPage {
  readonly items: readonly ShelfItem[];
  readonly nextCursor: string | null;
  /** The member has at least one `trust_sends` interest (any offer, ended ones too) — the home link shows only then (QE15). */
  readonly hasInterests: boolean;
}

/** Default and maximum page sizes (QE2). */
export const SHELF_PAGE_DEFAULT_LIMIT = 10;
export const SHELF_PAGE_MAX_LIMIT = 20;
/** Candidates read per batch, and the most batches one page reads before it returns what it has with a cursor (⛔ a silent cut). */
export const SHELF_CANDIDATE_BATCH = 50;
export const SHELF_MAX_BATCHES = 10;

/** The empty page every standing refusal answers (QE6) — it says nothing about why. */
export const EMPTY_SHELF_PAGE: ShelfPage = Object.freeze({ items: Object.freeze([]) as readonly ShelfItem[], nextCursor: null, hasInterests: false });

interface CandidateRow {
  module_id: string;
  lead_route: MarketplaceModuleLeadRoute;
  scope_filter: unknown;
  eligibility_filter: unknown;
  name_en: string;
  name_hi: string;
  description_en: string;
  description_hi: string;
  partner_name_en: string;
  partner_name_hi: string;
  sort_position: number;
  valid_from_exact: string;
  shown_at: string | null;
  withdrawn_at: string | null;
}

/** The member's own interest per module: the handoff row (one per lead; ⛔ more than one per member per module — `-427` QE8). */
const INTEREST_JOIN = `
  LEFT JOIN LATERAL (
    SELECT to_char(h.created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS shown_at,
           to_char(c.revoked_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS withdrawn_at
      FROM marketplace_lead_handoffs h
      LEFT JOIN consent_records c ON c.pariwar_id = h.pariwar_id AND c.consent_id = h.consent_id
     WHERE h.pariwar_id = m.pariwar_id AND h.module_id = m.module_id AND h.member_id = $2
     ORDER BY h.created_at ASC, h.lead_id ASC
     LIMIT 1
  ) i ON true`;

const SORT_KEY = `COALESCE(sp.position, ${String(SHELF_UNPOSITIONED_SENTINEL)})`;

/**
 * QE2 — one page of the shelf for the session member: the offerable modules of this Pariwar (SQL), in the curated order (positions, then
 * `valid_from`, then id — a keyset compared IN SQL on the exact triple; ⛔ `NULLS LAST`, which breaks a row-value compare — TR37), each
 * kept only if {@link isOfferForMember} says so. The FILL LOOP reads candidates in batches until the page holds `limit + 1` or the
 * candidates run out; at {@link SHELF_MAX_BATCHES} it returns what it has WITH a `nextCursor` (the next call continues — ⛔ a silent cut,
 * footgun #62 (e)). A standing refusal returns {@link EMPTY_SHELF_PAGE} (QE6). `after` MUST come from {@link decodeShelfCursor}.
 */
export async function listShelfModulesForMember(
  db: Db,
  client: Pick<pg.PoolClient, 'query'>,
  input: {
    readonly pariwarId: PariwarId;
    readonly memberId: MemberId;
    readonly limit?: number;
    readonly after?: ShelfCursor;
    readonly logger?: ShelfLogger;
  },
): Promise<ShelfPage> {
  const P = input.pariwarId.toLowerCase() as PariwarId;
  const M = input.memberId.toLowerCase() as MemberId;
  const loaded = await loadMemberAudienceContext(db, client, { pariwarId: P, memberId: M });
  if (!loaded.ok) return EMPTY_SHELF_PAGE;
  const limit = clampLimit(input.limit, { default: SHELF_PAGE_DEFAULT_LIMIT, cap: SHELF_PAGE_MAX_LIMIT });
  const batch = clampLimit(SHELF_CANDIDATE_BATCH, { default: SHELF_CANDIDATE_BATCH, cap: SHELF_CANDIDATE_BATCH });
  const kept: CandidateRow[] = [];
  let after: ShelfCursor | undefined = input.after;
  let lastScanned: CandidateRow | undefined;
  let exhausted = false;
  for (let n = 0; n < SHELF_MAX_BATCHES && kept.length <= limit; n += 1) {
    const params: unknown[] = [P, M, batch];
    let keyset = '';
    if (after !== undefined) {
      params.push(after.position, after.validFromExact, after.moduleId);
      keyset = `AND (${SORT_KEY}, m.valid_from, m.module_id) > ($4::int, $5::timestamptz, $6::uuid)`;
    }
    const { rows } = await client.query<CandidateRow>(
      `SELECT m.module_id, m.lead_route, m.scope_filter, m.eligibility_filter, m.name_en, m.name_hi, m.description_en, m.description_hi,
              pr.display_name_en AS partner_name_en, pr.display_name_hi AS partner_name_hi,
              ${SORT_KEY} AS sort_position, m.valid_from::text AS valid_from_exact, i.shown_at, i.withdrawn_at
         FROM marketplace_modules m
         JOIN marketplace_partners pr ON pr.pariwar_id = m.pariwar_id AND pr.partner_id = m.partner_id
         LEFT JOIN marketplace_module_shelf_positions sp ON sp.pariwar_id = m.pariwar_id AND sp.module_id = m.module_id
         ${INTEREST_JOIN}
        WHERE m.pariwar_id = $1 AND ${OFFERABLE_MODULE_SQL} ${keyset}
        ORDER BY ${SORT_KEY} ASC, m.valid_from ASC, m.module_id ASC
        LIMIT $3`,
      params,
    );
    for (const row of rows) {
      lastScanned = row;
      const offer = { leadRoute: row.lead_route, scopeFilter: row.scope_filter, eligibilityFilter: row.eligibility_filter };
      if (isOfferForMember(loaded.ctx, offer, input.logger)) kept.push(row);
      if (kept.length > limit) break;
    }
    if (rows.length < batch) {
      exhausted = true;
      break;
    }
    if (lastScanned !== undefined) after = cursorOf(lastScanned);
  }
  const page = kept.slice(0, limit);
  let nextCursor: string | null = null;
  if (kept.length > limit) {
    nextCursor = encodeShelfCursor(cursorOf(page[page.length - 1]!));
  } else if (!exhausted && lastScanned !== undefined) {
    // The batch cap: continue after the last candidate READ (kept or not).
    nextCursor = encodeShelfCursor(cursorOf(lastScanned));
  }
  const has = await client.query<{ ok: boolean }>(
    'SELECT EXISTS (SELECT 1 FROM marketplace_lead_handoffs WHERE pariwar_id = $1 AND member_id = $2) AS ok',
    [P, M],
  );
  return { items: page.map(toShelfItem), nextCursor, hasInterests: has.rows[0]?.ok === true };
}

// ── Story 12.4 — is there an offers section for this member right now? (`2026-12-02-542` QE1 B, QE2) ─────────────────────────────

/** The gate's logger: it runs on every home focus, so 12.3's per-call `console.warn` for an unparseable filter is dropped here (QE2). */
const QUIET_SHELF_LOGGER: ShelfLogger = { warn() {} };

/**
 * QE1 B — `true` only when the member's offers section would show something: a first shelf page with an offer on it, or an interest of
 * the member's own (any offer, ended ones too). A standing stop (erased, withdrawn, terminated, frozen, death reported — G4) answers
 * `false` from inside {@link listShelfModulesForMember} BEFORE any `marketplace_` read (AC3), so a stopped member's answer is
 * byte-identical to that of a member with nothing to show (uniform withholding). ONE call into 12.3 — ⛔ a second standing rule, ⛔ a
 * direct overlay read, ⛔ a copy of the death-report SQL (I2). `nextCursor` is ⛔ counted: an empty capped first page answers `false`
 * (12.3-W1, inherited — nothing changes on screen, the shelf already renders nothing for it). Runs on the caller's scoped transaction.
 */
export async function readOfferSectionPresence(
  db: Db,
  client: Pick<pg.PoolClient, 'query'>,
  input: { readonly pariwarId: PariwarId; readonly memberId: MemberId; readonly logger?: ShelfLogger },
): Promise<boolean> {
  const page = await listShelfModulesForMember(db, client, {
    pariwarId: input.pariwarId,
    memberId: input.memberId,
    limit: 1,
    logger: input.logger ?? QUIET_SHELF_LOGGER,
  });
  return page.items.length > 0 || page.hasInterests;
}

function cursorOf(row: CandidateRow): ShelfCursor {
  return { position: Number(row.sort_position), validFromExact: row.valid_from_exact, moduleId: row.module_id as ModuleId };
}

function toShelfItem(row: CandidateRow): ShelfItem {
  return {
    moduleId: row.module_id as ModuleId,
    leadRoute: row.lead_route,
    partnerNameEn: row.partner_name_en,
    partnerNameHi: row.partner_name_hi,
    nameEn: row.name_en,
    nameHi: row.name_hi,
    descriptionEn: row.description_en,
    descriptionHi: row.description_hi,
    interest:
      row.lead_route === 'trust_sends' && row.shown_at !== null ? { shownAt: row.shown_at, withdrawnAt: row.withdrawn_at } : null,
  };
}

// ── The C9 re-check (QE4) ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The field-picked offer an act needs (⛔ a URL, a secret, a capacity — the act's own domain command reads what it needs). */
export interface OfferForAct {
  readonly moduleId: ModuleId;
  readonly leadRoute: MarketplaceModuleLeadRoute;
  readonly partnerNameEn: string;
  readonly partnerNameHi: string;
  readonly nameEn: string;
  readonly nameHi: string;
}

/** Why an act is refused before its command runs. Every one answers the same 404 at the API (QE7). */
export type MemberOfferRefusal = MemberOfferStop | 'not_found' | 'not_in_audience';

export type MemberMayUseOfferResult =
  | { readonly ok: true; readonly offer: OfferForAct }
  | { readonly ok: false; readonly refusal: MemberOfferRefusal };

/**
 * QE4 — may THIS member act on THIS offer? P0, the standing stops, the module row (ANY state — ⛔ the offerable rule, TR29), then
 * {@link isOfferForMember}. The same context loader and predicate as the list (I2). Runs on the caller's scoped transaction.
 */
export async function checkMemberMayUseOffer(
  db: Db,
  client: Pick<pg.PoolClient, 'query'>,
  input: { readonly pariwarId: PariwarId; readonly moduleId: ModuleId; readonly memberId: MemberId; readonly logger?: ShelfLogger },
): Promise<MemberMayUseOfferResult> {
  const P = input.pariwarId.toLowerCase() as PariwarId;
  const moduleId = input.moduleId.toLowerCase() as ModuleId;
  const loaded = await loadMemberAudienceContext(db, client, { pariwarId: P, memberId: input.memberId });
  if (!loaded.ok) return { ok: false, refusal: loaded.stop };
  const { rows } = await client.query<{
    lead_route: MarketplaceModuleLeadRoute;
    scope_filter: unknown;
    eligibility_filter: unknown;
    name_en: string;
    name_hi: string;
    partner_name_en: string;
    partner_name_hi: string;
  }>(
    `SELECT m.lead_route, m.scope_filter, m.eligibility_filter, m.name_en, m.name_hi,
            pr.display_name_en AS partner_name_en, pr.display_name_hi AS partner_name_hi
       FROM marketplace_modules m
       JOIN marketplace_partners pr ON pr.pariwar_id = m.pariwar_id AND pr.partner_id = m.partner_id
      WHERE m.pariwar_id = $1 AND m.module_id = $2`,
    [P, moduleId],
  );
  const m = rows[0];
  if (m === undefined) return { ok: false, refusal: 'not_found' };
  const offer = { leadRoute: m.lead_route, scopeFilter: m.scope_filter, eligibilityFilter: m.eligibility_filter };
  if (!isOfferForMember(loaded.ctx, offer, input.logger)) return { ok: false, refusal: 'not_in_audience' };
  return {
    ok: true,
    offer: {
      moduleId,
      leadRoute: m.lead_route,
      partnerNameEn: m.partner_name_en,
      partnerNameHi: m.partner_name_hi,
      nameEn: m.name_en,
      nameHi: m.name_hi,
    },
  };
}

// ── The counts batch's check (QE12 A) ────────────────────────────────────────────────────────────────────────────────────────────────

/** The most module ids one counts batch may name (QE5's `≤ 20`). */
export const SHELF_COUNTS_MAX_MODULES = 20;

/**
 * QE12 A — of `moduleIds`, which may this member's app count against? Checked ONCE per batch: the standing (a stop ⇒ the empty set —
 * the batch is skipped silently, QE6), then per module the route (`partner_form` only — KB-8), OFFERABLE (`countPartnerFormEvent` does
 * not check `active`, so a stale app could otherwise count an ended offer) and {@link isOfferForMember}. ⛔ Refusal reasons: the batch
 * carries no member-meaningful answer. Ids must be lower-case UUIDs already (the caller drops the rest in JS — TR12).
 */
export async function filterCountableOffers(
  db: Db,
  client: Pick<pg.PoolClient, 'query'>,
  input: { readonly pariwarId: PariwarId; readonly memberId: MemberId; readonly moduleIds: readonly ModuleId[]; readonly logger?: ShelfLogger },
): Promise<ReadonlySet<ModuleId>> {
  const ids = [...new Set(input.moduleIds.map((id) => id.toLowerCase()))].slice(0, SHELF_COUNTS_MAX_MODULES);
  if (ids.length === 0) return new Set();
  const loaded = await loadMemberAudienceContext(db, client, { pariwarId: input.pariwarId, memberId: input.memberId });
  if (!loaded.ok) return new Set();
  const { rows } = await client.query<{ module_id: string; lead_route: MarketplaceModuleLeadRoute; scope_filter: unknown; eligibility_filter: unknown }>(
    `SELECT m.module_id, m.lead_route, m.scope_filter, m.eligibility_filter
       FROM marketplace_modules m
      WHERE m.pariwar_id = $1 AND m.module_id = ANY($2::uuid[]) AND m.lead_route = 'partner_form' AND ${OFFERABLE_MODULE_SQL}`,
    [input.pariwarId.toLowerCase(), ids],
  );
  const out = new Set<ModuleId>();
  for (const r of rows) {
    const offer = { leadRoute: r.lead_route, scopeFilter: r.scope_filter, eligibilityFilter: r.eligibility_filter };
    if (isOfferForMember(loaded.ctx, offer, input.logger)) out.add(r.module_id as ModuleId);
  }
  return out;
}

// ── The curated position (QE3 A) ─────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * QE3 A — set (UPSERT) an offer's shelf position, by the Pariwar's admins. `position` must be an integer in `[1, 9999]` (RangeError
 * otherwise — the route validates first; the CHECK is the backstop). The module must be this Pariwar's (RLS makes another Pariwar's
 * invisible) — else {@link ModuleGenesisMissingError}. Any state: a position on a draft is kept for when it goes live. `updated_at` is
 * the DB clock. ⛔ audit wrapper here (12.2 I11) — the route's `auditId` is stored on the row.
 */
export async function setModuleShelfPosition(
  client: Pick<pg.PoolClient, 'query'>,
  input: {
    readonly pariwarId: PariwarId;
    readonly moduleId: ModuleId;
    readonly position: number;
    readonly actorId: string;
    readonly auditId: string;
  },
): Promise<void> {
  if (!Number.isInteger(input.position) || input.position < SHELF_POSITION_MIN || input.position > SHELF_POSITION_MAX) {
    throw new RangeError(`setModuleShelfPosition: position must be an integer in [${String(SHELF_POSITION_MIN)}, ${String(SHELF_POSITION_MAX)}]`);
  }
  const P = input.pariwarId.toLowerCase();
  const moduleId = input.moduleId.toLowerCase();
  const found = await client.query('SELECT 1 FROM marketplace_modules WHERE pariwar_id = $1 AND module_id = $2', [P, moduleId]);
  if (found.rows.length === 0) throw new ModuleGenesisMissingError(moduleId);
  await client.query(
    `INSERT INTO marketplace_module_shelf_positions (module_id, pariwar_id, position, set_by_actor_id, audit_id)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (module_id) DO UPDATE
        SET position = EXCLUDED.position, set_by_actor_id = EXCLUDED.set_by_actor_id, audit_id = EXCLUDED.audit_id,
            updated_at = clock_timestamp()`,
    [moduleId, P, input.position, input.actorId, input.auditId],
  );
}

/** QE3 A — the offer's shelf position, or null (unpositioned — it follows every positioned offer). For the admin detail page. */
export async function getModuleShelfPosition(
  client: Pick<pg.PoolClient, 'query'>,
  input: { readonly pariwarId: PariwarId; readonly moduleId: ModuleId },
): Promise<number | null> {
  const { rows } = await client.query<{ position: number }>(
    'SELECT position FROM marketplace_module_shelf_positions WHERE pariwar_id = $1 AND module_id = $2',
    [input.pariwarId.toLowerCase(), input.moduleId.toLowerCase()],
  );
  return rows[0]?.position ?? null;
}
