// `account-frozen` governance overlay — Story 3.1 (Task 6; AC5).
//
// `account-frozen` is a DERIVED governance overlay, ORTHOGONAL to the primary member
// lifecycle state machine. It is NOT a `member_lifecycle_state` enum label and is
// NEVER written to `members.state`. A member can be (e.g.) `active` AND `account-frozen`
// simultaneously; both are queryable independently and together. The overlay is
// event-derived and replay-safe:
//   · a `claim.intake_initiated` event with THIS member as the deceased subject
//     → account-frozen = true (since `occurred_at`),
//   · claim-case resolution (`claim.settled` / `claim.denied_no_appeal`, configurable
//     policy) → overlay removed.
// Intended for Module Shelf suppression (Epic 12 Story 12.4 — ⛔ built yet) + future consumers.
//
// ── ⭐ THE SEAM IS LIVE. ⛔ THIS COMMENT USED TO SAY IT WAS NOT. ───────────────
// Claim events live on CLAIM streams (one stream per claim, Story 6.x) and reference
// the deceased member via `payload.deceased_member_id`. `evaluateAccountOverlay` is
// the deterministic evaluator; `getMemberAccountOverlay` is the single query surface.
//
// ⚠ CORRECTED 2026-08-21 (`2026-08-21-145` cl.1). This block previously read:
//     "Story 6.1 does NOT exist yet, so today the query below matches zero rows and
//      the overlay is always not-frozen."
// ⛔ THAT IS NO LONGER TRUE, and it had not been true for some time. Epic 6 shipped:
// `apps/api/src/server.ts` wires `POST /member/claims/intake` to project
// `claim.intake_initiated`, and the helpline intake path emits it too. The overlay
// matches real rows and real members are really frozen.
//
// ⭐ WHAT THE STALE COMMENT COST: Story 11a.3's public Member Directory built its
// roster predicate by reading this module, believed "always not-frozen", and shipped a
// two-conjunct predicate that published DECEASED members to the open internet — full
// legal name decrypted from Tier-1, status pill reading "Active" — for as long as the
// claim stayed open. ⛔ A seam comment that outlives its seam is a FALSE STATEMENT IN
// THE TREE, and this one made a correct-looking predicate wrong. If you wire a new
// consumer to this module, re-read this paragraph before you trust any "not yet" here.
//
// ⚠ THE THREE READERS THAT MUST STAY OBSERVATIONALLY EQUIVALENT (corrected 2026-11-01, Story 6.22 — G20):
//   · `evaluateAccountOverlay` / `getMemberAccountOverlay` below — the per-member evaluator. ⚠ `getMemberAccountOverlay` has
//     ⛔ production caller today (tests only); the Module Shelf (12.4) is unbuilt.
//   · `member/directory-read.ts` → `NOT_ACCOUNT_FROZEN` (the set-based form, for ONE query over a whole page — the PUBLIC
//     Member Directory; it cannot call this per-member evaluator without an N+1).
//     ⚠ Story 12.4b (`2026-12-02-544` Q1 B; `2026-12-03-548` QE4): the directory's exclusion `NOT_DECEASED` is now
//     `NOT_ACCOUNT_FROZEN` AND the claim module's death-report rule. ONLY its `NOT_ACCOUNT_FROZEN` half is the twin that must stay
//     equivalent; the DIRECTORY as a whole also hides a member whose death report stands after the overlay lifted (a settled /
//     denied / closed claim). So a ruling that unfroze a guilty row (6.22 PQ1 A) would flip the evaluator and the frozen list,
//     ⛔ the directory, while that report stands.
//   · `listAccountFrozenMemberIds` below (Story 5.8b, FS4 (d)) — the SAME set-based fold as `NOT_ACCOUNT_FROZEN`, over an explicit
//     member list: the degraded-mode bridge's cycle-open child omits the text for a member whose death has been reported.
//   (`pool/sahyog-vivran-read.ts` only cites the constant in a comment.) ONE test runs all three over the same members
//   (`packages/domain/tests/integration/member/overlay-three-readers.spec.ts`).
// ⭐ "Change one, check the other."
//
// ⭐ THE STICKY FREEZE (Story 6.22 DL13, N7; `2026-11-01-438` item 9 — the ONE home of this mechanism). A claim stream that
// carries `claim.member_found_guilty` (the member, confirmed alive, was found GUILTY of taking part in the false report of
// their own death) reads FROZEN whatever follows it on that stream — `claim.closed`, `claim.denied_no_appeal`,
// `claim.settled`. It cannot be a last-wins freeze: the annotation and the close share one transaction's `now()` and the
// close's higher version wins (a `denied` claim — even one already unfrozen by `claim.denied_no_appeal` — is CLOSABLE, so
// its guilty finding DOES emit that close, after the annotation); and a guilty finding on a claim already `closed` emits
// ⛔ close at all, so the stream's EARLIER close would otherwise stand (R2-14 (a) — `CLAIM_NOT_CLOSABLE_STATES` is
// `settled` / `approved` / `closed`). So: ONE constant (`ACCOUNT_STICKY_FREEZE_EVENT_TYPE`) read by the evaluator (a
// per-stream flag) and ONE SQL fragment (`stickyFrozenMemberSql`) OR-ed into both set-based readers — all three or none
// (the 11a.3 incident is the cost of one reader drifting). `ACCOUNT_UNFREEZE_EVENT_TYPES` is unchanged.
// ⭐ THE PQ1 SWAP POINT: if the Panel rules Q1 A (a guilty member's locks lift), this constant and fragment are REMOVED in
// the SAME change that adds the guilty kind to `claim/death-report.ts`'s leaf — the two flip TOGETHER.

import { and, asc, inArray, lte, type SQL, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { MemberId } from '../ids/index.js';
import { eventsLog } from '../schema/events_log.js';

/** The claim event that FREEZES the deceased member's account (Story 6.1 contract). */
export const ACCOUNT_FREEZE_EVENT_TYPE = 'claim.intake_initiated';

/** Claim-resolution events that REMOVE the overlay (configurable policy, Story 6.x). */
/** Story 6.24a (`2026-10-07-292` RF4) adds `claim.closed` — the closed claim's stream resolves; the account stays frozen
 *  while ANY other stream (the reversed claim) is unresolved. */
export const ACCOUNT_UNFREEZE_EVENT_TYPES = ['claim.settled', 'claim.denied_no_appeal', 'claim.closed'] as const;

/**
 * ⭐ Story 6.22 (DL13) — the claim event that makes its stream's freeze STICKY: a stream carrying it reads frozen whatever
 * follows (see the header). The payload carries `deceased_member_id` (`ClaimMemberFoundGuiltyPayloadSchema`).
 */
export const ACCOUNT_STICKY_FREEZE_EVENT_TYPE = 'claim.member_found_guilty';

/** The last-wins fold's types (freeze + unfreeze) — the set-based readers' IN-list. ⛔ The sticky type: it is a separate leg. */
const FREEZE_FOLD_EVENT_TYPES = [ACCOUNT_FREEZE_EVENT_TYPE, ...ACCOUNT_UNFREEZE_EVENT_TYPES];

/** Every overlay-relevant claim event type the per-member evaluator reads (the fold's + the sticky one). */
const OVERLAY_EVENT_TYPES = [...FREEZE_FOLD_EVENT_TYPES, ACCOUNT_STICKY_FREEZE_EVENT_TYPE];

/**
 * ⭐ Story 6.22 (DL13) — the set-based STICKY leg, ONCE: does a `claim.member_found_guilty` event at or before `at` name the
 * member (`memberIdText` — a text SQL expression)? `scope` adds a tenant predicate on the alias `sticky_e` where the caller's
 * reader needs one (`listAccountFrozenMemberIds` — its pool bypasses RLS). OR-ed into `NOT_ACCOUNT_FROZEN` and
 * `listAccountFrozenMemberIds`; the evaluator's per-stream flag is its pure twin.
 */
export function stickyFrozenMemberSql(memberIdText: SQL, at: Date, scope?: SQL): SQL {
  return sql`EXISTS (
      SELECT 1
        FROM events_log sticky_e
       WHERE sticky_e.event_type = ${ACCOUNT_STICKY_FREEZE_EVENT_TYPE}
         AND lower(sticky_e.payload ->> 'deceased_member_id') = lower(${memberIdText})
         AND sticky_e.occurred_at <= ${at}${scope === undefined ? sql`` : sql` AND ${scope}`}
    )`;
}

/** A minimal claim-lifecycle event the overlay evaluator folds over. */
export interface AccountOverlayEventInput {
  readonly type: string;
  readonly occurredAt: Date;
  /**
   * The claim stream (claim_case_id) this event belongs to (Story 6.4 — AGGREGATE overlay).
   * Optional: DB-free unit tests / single-claim callers may omit it, in which case all events
   * fold into ONE aggregate group (identical to the pre-6.4 last-wins behaviour). When present,
   * the evaluator folds per-claim and the account is frozen iff ANY claim stream is currently
   * frozen — so a single claim's settle/deny can never clear a freeze that ANOTHER claim (e.g. an
   * ICP-overridden separate case, Story 6.4) still needs.
   */
  readonly streamId?: string;
}

/** The derived overlay verdict. NOT a member lifecycle state. */
export interface AccountOverlay {
  /** True iff an active (unresolved) claim case names this member as the deceased. */
  accountFrozen: boolean;
  /** When the current freeze began (the freezing event's `occurred_at`), else null. */
  frozenSince: Date | null;
}

/** The sentinel group key for events with no `streamId` (single-claim / DB-free callers). */
const DEFAULT_STREAM_KEY = '__default__';

/**
 * Deterministic, replay-safe evaluator: fold an ORDERED list of overlay-relevant claim events
 * into the overlay verdict. Pure (no I/O, no clock). Exposed so Epic 6 / Epic 12 can evaluate
 * without re-implementing claim-existence logic.
 *
 * ── AGGREGATE over claim streams (Story 6.4) ──────────────────────────────────
 * Each claim stream is folded independently (a freeze sets that claim's overlay; a resolution
 * clears it; the last applicable event PER STREAM wins). The account is then frozen iff ANY
 * claim stream is currently frozen — the aggregate. `frozenSince` is the EARLIEST still-active
 * freeze instant (the account has been continuously frozen since then). This makes the freeze
 * correct when more than one claim exists for one deceased member (ICP override, Story 6.4): a
 * single claim's `settled`/`denied_no_appeal` no longer clears a freeze another claim still
 * needs. Events with no `streamId` fold into one group → identical to the pre-6.4 last-wins
 * behaviour (single-claim callers + DB-free unit tests are unaffected).
 *
 * ⭐ Story 6.22 (DL13) — a stream that has seen {@link ACCOUNT_STICKY_FREEZE_EVENT_TYPE} stays frozen whatever follows; its
 * `frozenSince` stays the stream's last FREEZE instant (the intake), or the sticky event's own instant when the fold saw
 * ⛔ freeze on that stream.
 */
export function evaluateAccountOverlay(
  events: readonly AccountOverlayEventInput[],
): AccountOverlay {
  // Per-claim last-wins fold (events arrive in a deterministic total order), plus the sticky flag.
  const perStream = new Map<
    string,
    { frozen: boolean; since: Date | null; lastFreezeAt: Date | null; stickyAt: Date | null }
  >();
  for (const e of events) {
    const key = e.streamId ?? DEFAULT_STREAM_KEY;
    const s = perStream.get(key) ?? { frozen: false, since: null, lastFreezeAt: null, stickyAt: null };
    if (e.type === ACCOUNT_FREEZE_EVENT_TYPE) {
      s.frozen = true;
      s.since = e.occurredAt;
      s.lastFreezeAt = e.occurredAt;
    } else if (e.type === ACCOUNT_STICKY_FREEZE_EVENT_TYPE) {
      if (s.stickyAt === null) s.stickyAt = e.occurredAt;
    } else if ((ACCOUNT_UNFREEZE_EVENT_TYPES as readonly string[]).includes(e.type)) {
      s.frozen = false;
      s.since = null;
    } else {
      continue;
    }
    perStream.set(key, s);
  }

  // Aggregate: frozen iff ANY claim stream is currently frozen (or sticky); frozenSince = earliest active.
  let accountFrozen = false;
  let frozenSince: Date | null = null;
  for (const s of perStream.values()) {
    const since = s.frozen && s.since !== null ? s.since : s.stickyAt !== null ? (s.lastFreezeAt ?? s.stickyAt) : null;
    if (since !== null) {
      accountFrozen = true;
      if (frozenSince === null || since < frozenSince) frozenSince = since;
    }
  }
  return { accountFrozen, frozenSince };
}

/**
 * The single query surface (AC5): the `account-frozen` overlay for a member as of
 * `atTimestamp`. Loads the overlay-relevant claim events naming this member as the
 * deceased (bounded by the instant), in a deterministic total order, then folds them.
 *
 * Ordered by (occurred_at, stream_id, event_version) for a stable total order across
 * potentially multiple claim streams (event_version is per-stream, so it cannot be the
 * sole key here — unlike the single-stream getMemberStateAt). Returns not-frozen today
 * (no claim source exists — Story 6.1); lights up unchanged when claim events land.
 */
export async function getMemberAccountOverlay(
  db: Db,
  memberId: MemberId,
  atTimestamp: Date,
): Promise<AccountOverlay> {
  const rows = await db
    .select()
    .from(eventsLog)
    .where(
      and(
        inArray(eventsLog.eventType, OVERLAY_EVENT_TYPES),
        sql`lower(${eventsLog.payload} ->> 'deceased_member_id') = lower(${memberId}::text)`,
        lte(eventsLog.occurredAt, atTimestamp),
      ),
    )
    .orderBy(asc(eventsLog.occurredAt), asc(eventsLog.streamId), asc(eventsLog.eventVersion));

  return evaluateAccountOverlay(
    // streamId (= claim_case_id) makes the fold AGGREGATE over multiple claims for one member
    // (Story 6.4): the freeze survives until the LAST associated claim reaches a terminal state.
    rows.map((r) => ({ type: r.eventType, occurredAt: r.occurredAt, streamId: r.streamId })),
  );
}

/**
 * ⭐ Story 5.8b (FS4 (d), `2026-10-28-415`; I10) — the SET-BASED form over an explicit member list: which of `memberIds` are under
 * the `account-frozen` overlay at `at`. ONE query (the bridge's cycle-open child calls it once per job, ⛔ per member).
 *
 * ⛔ A SECOND POLICY: it is `directory-read.ts`'s `NOT_ACCOUNT_FROZEN` fold — per (deceased member, claim stream) the LATEST overlay
 * event wins (`DISTINCT ON` led by its own expression, else 42P10), and a member is frozen iff ANY of their streams' latest event
 * is the freeze — observationally equivalent to {@link evaluateAccountOverlay} ("change one, check the other"). Returned ids are
 * lower-cased. ⚠ TENANT PREDICATE IN THE SQL (code review 2026-10-28 (second pass)): the bridge's caller runs on the jobs pool,
 * which BYPASSES RLS, so the read filters `pariwar_id` to the caller's `withPariwarScope` GUC (`app.pariwar_id`) itself — read
 * WITHOUT `missing_ok`, so an unscoped call FAILS LOUD (⛔ an empty set, which would read as "no one frozen").
 */
export async function listAccountFrozenMemberIds(
  db: Db,
  memberIds: readonly string[],
  at: Date,
): Promise<ReadonlySet<string>> {
  if (memberIds.length === 0) return new Set();
  const ids = sql.param(memberIds.map((m) => m.toLowerCase()));
  const result = await db.execute<{ member_id: string }>(sql`
    SELECT DISTINCT latest_per_claim.member_id
      FROM (
        SELECT DISTINCT ON (lower(e.payload ->> 'deceased_member_id'), e.stream_id)
               lower(e.payload ->> 'deceased_member_id') AS member_id,
               e.event_type AS latest_type
          FROM events_log e
         WHERE e.pariwar_id = current_setting('app.pariwar_id')::uuid
           AND e.event_type IN (${sql.join(FREEZE_FOLD_EVENT_TYPES.map((t) => sql`${t}`), sql`, `)})
           AND lower(e.payload ->> 'deceased_member_id') = ANY(${ids}::text[])
           AND e.occurred_at <= ${at}
         ORDER BY lower(e.payload ->> 'deceased_member_id'), e.stream_id, e.occurred_at DESC, e.event_version DESC
      ) latest_per_claim
     WHERE latest_per_claim.latest_type = ${ACCOUNT_FREEZE_EVENT_TYPE}
    UNION
    -- ⭐ Story 6.22 — the STICKY leg (a guilty finding keeps the stream frozen whatever followed it).
    SELECT asked.member_id
      FROM unnest(${ids}::text[]) AS asked(member_id)
     WHERE ${stickyFrozenMemberSql(sql`asked.member_id`, at, sql`sticky_e.pariwar_id = current_setting('app.pariwar_id')::uuid`)}
  `);
  return new Set((result.rows ?? []).map((r) => r.member_id));
}
