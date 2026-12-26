// Persisted-state projector — Story 8.1 (Task 6; AC3/AC5). Twin of pool/project.ts.
//
// THE SINGLE LEGITIMATE WRITER to `alerts.current_state`. In ONE transaction it:
//   1. appends the alert's next lifecycle event to `events_log`,
//   2. replays the full stream → the new lifecycle state,
//   3. writes the cached `alerts.current_state` + `state_event_version` to that result.
// Steps (1) and (3) share the transaction so downstream consumers never see a torn view
// (cache-invalidation invariant — architecture §1.14).
//
// ── Why it inserts into events_log directly (not via @twt/events.appendEvent) ──
// `@twt/events` depends on `@twt/domain`; importing `@twt/events` here would create a
// `domain → events → domain` package cycle that breaks turbo's task graph. Domain DEFINES
// + OWNS the `events_log` table, so inserting into it directly is legitimate. This mirrors
// appendEvent's optimistic-concurrency contract (next version = head + 1; the
// `(stream_id, event_version)` unique index is the backstop → concurrency conflict on a race).
//
// ── The trigger guard ─────────────────────────────────────────────────────────
// Before writing `alerts.current_state` the projector sets `SET LOCAL app.alert_state_writer
// = 'on'` (transaction-scoped). The BEFORE INSERT OR UPDATE trigger on `alerts` (migration
// 0078, AC5) rejects any current_state write while this guard is not 'on'. `SET LOCAL`
// requires a raw pg client, so the projector takes a `pg.PoolClient` — NOT a Drizzle `Db` —
// and binds its own scoped Db to that client.
//
// ── Transaction contract ──────────────────────────────────────────────────────
// MUST be called inside an active transaction with the pariwar scope already set (the
// caller opens BEGIN + setPariwarScope, then calls this). The projector does NOT open or
// commit its own transaction.
//
// ── Idempotent cycle-open (AC2/AC3) ───────────────────────────────────────────
// `mintAndOpenAlert` is the cycle-open driver: it derives the deterministic alert_id,
// short-circuits if the alert already exists (a sequential redelivery), and otherwise
// appends alert.frozen (genesis) → alert.published → alert.live and upserts the projection
// to `live`. A CONCURRENT redelivery races on the genesis (stream_id, event_version=1) slot
// → exactly one wins, the other no-ops. No second alert is ever minted.
//
// ── Reused stream-concurrency detection ───────────────────────────────────────
// `isPoolStreamVersionConflict` / `PoolStreamConcurrencyError` are the GENERIC events_log
// (stream_id, event_version) unique-violation detector + error — already reused by the
// cycle-stream appender (pool/spawn.ts). Reused here for the alert stream (not pool-specific).

import { and, asc, eq, sql } from 'drizzle-orm';
import type pg from 'pg';
import type { z } from 'zod';

import { bindScopedDb } from '../db.js';
import { pariwarId as toPariwarId } from '../ids/index.js';
import type { AlertId, CycleFreezeCommitId, PariwarId } from '../ids/index.js';
import { eventsLog } from '../schema/events_log.js';
import { alerts } from '../schema/alerts.js';
import { PoolStreamConcurrencyError, isPoolStreamVersionConflict } from '../pool/errors.js';
import { CycleFrozenPayloadSchema, type CycleFrozenPayload } from '../pool/cycle-events.js';
import { advanceCyclePools } from '../pool/lifecycle.js';
import { getActiveDegradedMode } from '../degraded-mode/index.js';
import { DEGRADED_MODE_MODES } from '../schema/pariwar_degraded_mode_declarations.js';
import {
  ALERT_EVENT_PAYLOAD_SCHEMAS,
  AlertPublishedPayloadSchema,
  type AlertEventType,
  type AlertFrozenPayload,
} from './events.js';
import { deriveAlertId } from './id.js';
import { type AlertLifecycleState, replayAlertState } from './state.js';

/**
 * The degraded-mode kind that enables the AR-66 cycle-open SMS bridge (AC4). When a
 * declaration of THIS mode is active for the cycle's Pariwar at cycle-open, the emitted
 * `alert.published` carries `time_critical: true` (the AR-18 cost-optimization override
 * Story 8.8's dispatcher + Story 5.8's bridge consume). The v1 degraded-mode kind
 * (degraded-mode/declarations.ts: "v1 `'cycle_open_sms_bridge'`"). Read from the schema's
 * ONE authority tuple (DEGRADED_MODE_MODES), never a hardcoded literal, so a v2 mode rename
 * is a schema change, not a silent drift here.
 */
export const CYCLE_OPEN_SMS_BRIDGE_MODE: string = DEGRADED_MODE_MODES[0];

export interface ProjectAlertStateInput {
  /** The alert id == the events_log stream_id (caller-supplied; == the stream head). */
  alertId: AlertId;
  /** The cycle boundary (cycle_freeze_commits.commit_id — no `cycles` table). */
  cycleId: CycleFreezeCommitId;
  /** Tenant scope (must match `app.pariwar_id` set on the transaction). */
  pariwarId: PariwarId;
  /** N — the cycle's pool count (copied from cycle.frozen). Written on the genesis INSERT. */
  poolCount: number;
  /** WHO minted the alert (the trustee attestation actor_id from cycle.frozen). Written on
   *  the genesis INSERT; NON-PII, text NOT NULL (mirrors cycle_freeze_commits.actor_id). */
  createdByActor: string;
  /** One of the 5 `alert.*` event types. */
  eventType: AlertEventType;
  /** Event payload — validated against the event's strict Zod schema before insert. */
  payload: unknown;
  /** events_log.actor_id — NULL = system (the cycle-open trigger is a system actor). */
  actorId: string | null;
  /** Optional explicit event UUID for idempotent re-append; DB default otherwise. */
  eventId?: string;
  /** The freeze-transition audit anchor (AC1). Threaded to `alerts.audit_id` on the first row. */
  auditId?: string;
}

export interface ProjectAlertStateResult {
  eventId: string;
  eventVersion: number;
  /** The replay-derived lifecycle state now cached in `alerts.current_state`. */
  state: AlertLifecycleState;
}

/**
 * Append an alert lifecycle event and project the new state into `alerts.current_state`,
 * atomically. Returns the appended event's id/version + the new state.
 *
 * @throws ZodError                    if `payload` fails the event's strict schema.
 * @throws PoolStreamConcurrencyError  on a `(stream_id, event_version)` race.
 */
export async function projectAlertState(
  client: pg.PoolClient,
  input: ProjectAlertStateInput,
): Promise<ProjectAlertStateResult> {
  // (0) Fail-fast payload validation (defense-in-depth alongside the JSONB column). Guarded
  // lookup — a future caller may reach this with an untyped/typo'd string; an unguarded index
  // would throw an opaque "cannot read properties of undefined" instead of a diagnosable error.
  const payloadSchema: z.ZodTypeAny | undefined = ALERT_EVENT_PAYLOAD_SCHEMAS[input.eventType];
  if (!payloadSchema) {
    throw new Error(`[projectAlertState] unknown alert event type: ${String(input.eventType)}`);
  }
  const parsedPayload = payloadSchema.parse(input.payload) as { actor: string };

  // Every alert.* payload carries the §1.14 audit-shape `actor` field. Cross-check it against
  // the caller-supplied `actorId` so the audit-shape's attribution can never silently disagree
  // with the durable `events_log.actor_id` column — NULL means system (the docstring's contract).
  const isSystemActor = parsedPayload.actor === 'system';
  const hasNullActorId = input.actorId === null;
  if (isSystemActor !== hasNullActorId) {
    throw new Error(
      `[projectAlertState] actor/actorId mismatch: payload.actor='${parsedPayload.actor}' requires actorId ` +
        `${isSystemActor ? '=== null' : '!== null'}, got ${input.actorId === null ? 'null' : `'${input.actorId}'`}`,
    );
  }

  const db = bindScopedDb(client);

  // (1) Determine the next version from the current stream head (event_version-ordered — the
  //     monotonic authority), then append.
  const existing = await db
    .select()
    .from(eventsLog)
    .where(eq(eventsLog.streamId, input.alertId))
    .orderBy(asc(eventsLog.eventVersion));

  // (1a) Genesis guards — the first event on an alert's stream MUST be alert.frozen, and
  // alert.frozen is ONLY ever a genesis event. Together these forbid both (i) creating an
  // alerts row directly in a non-initial state with no genesis event and (ii) re-appending a
  // second alert.frozen onto an existing stream (a duplicate-genesis corruption). The normal
  // idempotent-redelivery path never reaches (ii): mintAndOpenAlert short-circuits first.
  if (existing.length === 0 && input.eventType !== 'alert.frozen') {
    throw new Error(
      `[projectAlertState] first event for a new alert stream must be 'alert.frozen', got '${input.eventType}'`,
    );
  }
  if (existing.length > 0 && input.eventType === 'alert.frozen') {
    throw new Error(
      `[projectAlertState] 'alert.frozen' is a genesis-only event; the alert stream ${input.alertId} already has ${String(existing.length)} event(s)`,
    );
  }

  // (1b) Cross-validate the flat genesis-identity input fields against the SAME values embedded
  // (and Zod-validated) in the alert.frozen payload — a caller passing mismatched copies would
  // otherwise produce an alerts row that permanently disagrees with its own genesis event.
  if (input.eventType === 'alert.frozen') {
    const frozen = parsedPayload as unknown as AlertFrozenPayload;
    const mismatches: string[] = [];
    if (input.cycleId !== frozen.cycle_id) mismatches.push('cycleId');
    if (input.pariwarId !== frozen.pariwar_id) mismatches.push('pariwarId');
    if (input.poolCount !== frozen.pool_count) mismatches.push('poolCount');
    if (input.createdByActor !== frozen.attestation.actor_id) mismatches.push('createdByActor');
    if (mismatches.length > 0) {
      throw new Error(`[projectAlertState] alert.frozen input/payload mismatch on: ${mismatches.join(', ')}`);
    }
  }

  const nextVersion = (existing.at(-1)?.eventVersion ?? 0) + 1;

  let inserted;
  try {
    const rows = await db
      .insert(eventsLog)
      .values({
        ...(input.eventId !== undefined ? { eventId: input.eventId } : {}),
        streamId: input.alertId,
        eventType: input.eventType,
        payload: input.payload,
        eventVersion: nextVersion,
        actorId: input.actorId,
        pariwarId: input.pariwarId,
      })
      .returning();
    inserted = rows[0];
  } catch (err) {
    if (isPoolStreamVersionConflict(err)) {
      throw new PoolStreamConcurrencyError(input.alertId, nextVersion);
    }
    throw err;
  }
  if (!inserted) throw new Error('[projectAlertState] event insert returned no row');

  // (2) Replay the full stream (existing + the new event, same event_version order) → new state.
  const newState = replayAlertState([...existing, inserted]);

  // (3) Write the state cache under the trigger guard. INSERT on the first event (the BEFORE
  //     INSERT trigger requires the guard too — migration 0078); UPDATE thereafter.
  await client.query("SET LOCAL app.alert_state_writer = 'on'");
  try {
    await db
      .insert(alerts)
      .values({
        alertId: input.alertId,
        cycleId: input.cycleId,
        pariwarId: input.pariwarId,
        poolCount: input.poolCount,
        currentState: newState,
        stateEventVersion: inserted.eventVersion,
        createdByActor: input.createdByActor,
        ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
      })
      .onConflictDoUpdate({
        target: alerts.alertId,
        set: {
          currentState: newState,
          stateEventVersion: inserted.eventVersion,
          updatedAt: sql`now()`,
        },
      });
  } finally {
    // Reset the guard immediately (defense-in-depth) — it is also tx-scoped, so a
    // rollback/commit clears it regardless. Best-effort only: if the upsert above already
    // aborted the transaction, this query can itself throw (25P02); swallow that so it never
    // masks the real error the caller needs to see (the Story 6.1 review finding).
    try {
      await client.query("SET LOCAL app.alert_state_writer = 'off'");
    } catch {
      // transaction already aborted — guard clears on rollback regardless.
    }
  }

  return {
    eventId: inserted.eventId,
    eventVersion: inserted.eventVersion,
    state: newState,
  };
}

export interface MintAndOpenAlertInput {
  /** The `cycle.frozen` payload (the cycle-open trigger loaded it from the cycle stream). */
  cycleFrozenPayload: CycleFrozenPayload;
  /** The AR-18 cost-optimization override (AC4): `true` iff a `cycle_open_sms_bridge`
   *  degraded-mode declaration is active for the cycle's Pariwar at cycle-open. The caller
   *  (the apps/jobs worker / apps/api service) resolves this via getActiveDegradedMode.
   *  Defaults to `false`. Carried onto the emitted `alert.published` payload. */
  timeCritical?: boolean;
  /** Optional freeze-transition audit anchor threaded onto `alerts.audit_id`. */
  auditId?: string;
}

export interface MintAndOpenAlertResult {
  readonly alertId: AlertId;
  /** `false` on the idempotent no-op path (the alert was already minted by a prior/concurrent
   *  delivery of the same cycle.frozen). */
  readonly minted: boolean;
  /** The alert's current lifecycle state after this call (`live` on the mint path; the
   *  existing state on the no-op path). */
  readonly state: AlertLifecycleState;
}

/** The audit `trigger` on every event the cycle-open writes, on the alert's stream and on its pools'. */
const CYCLE_OPEN_TRIGGER = 'cycle.frozen:cycle_open';

/**
 * Open every pool of the cycle that is still `spawned` — Story 7.12 (AC1). A member is asked to pay the moment the alert is `live`, so
 * the drive is open at that same moment: this runs in the alert's own transaction, after the alert's events.
 * ⛔ A pool count that differs from the alert's is a defect, ⛔ opened around.
 */
async function openCyclePools(client: pg.PoolClient, cf: CycleFrozenPayload): Promise<void> {
  const result = await advanceCyclePools(client, {
    pariwarId: cf.pariwar_id as PariwarId,
    cycleId: cf.cycle_id as CycleFreezeCommitId,
    from: 'spawned',
    eventType: 'pool.opened_for_contributions',
    trigger: CYCLE_OPEN_TRIGGER,
  });
  if (result.total !== cf.pool_count) {
    throw new Error(
      `[mintAndOpenAlert] cycle ${cf.cycle_id}: found ${String(result.total)} pool(s), but its pool_count is ${String(cf.pool_count)} — refusing to open the cycle`,
    );
  }
}

/**
 * The redelivery arm (AC1): the alert already exists. While it is `live`, open any pool still `spawned`; once `closed` / `settled`,
 * touch nothing. ⭐ The alert row is LOCKED and its state re-read, so a close running at the same moment cannot leave a pool opened
 * under a closed alert.
 */
async function openPoolsOnRedelivery(client: pg.PoolClient, cf: CycleFrozenPayload, alertId: AlertId): Promise<AlertLifecycleState> {
  const [locked] = await bindScopedDb(client)
    .select({ currentState: alerts.currentState })
    .from(alerts)
    .where(eq(alerts.alertId, alertId))
    .for('update');
  if (!locked) throw new Error(`[mintAndOpenAlert] alert ${alertId} disappeared while its redelivery was running`);
  if (locked.currentState === 'live') await openCyclePools(client, cf);
  return locked.currentState;
}

/**
 * The cycle-open driver (AC3): mint the cycle's canonical alert and drive it to `live`.
 * Derives `alert_id = deriveAlertId(cycle_id)`, then — in the caller's transaction — appends
 * the genesis `alert.frozen` → `alert.published` → `alert.live` and upserts the projection to
 * `live`. Idempotent: a sequential redelivery short-circuits at the existence check; a
 * concurrent redelivery races on the genesis (stream_id, event_version=1) slot → exactly one
 * wins, the other no-ops. No second alert is ever minted (AC2).
 *
 * The alert.frozen genesis copies `cycle_id`, `pariwar_id`, `pool_count`, `pool_ids`, and the
 * trustee `attestation` from the cycle.frozen payload (never reconstructed). The alert.published
 * carries `time_critical` (AC4). The alert lifecycle actor is `system` (events_log.actor_id =
 * null); `alerts.created_by_actor` records the freeze committer's attestation actor_id.
 *
 * ⭐ Story 7.12 — the cycle's POOLS open in the same transaction (`spawned → live`), on the mint and on a redelivery that finds the
 * alert `live`. One failing pool therefore stops the whole cycle opening; the job retries.
 */
export async function mintAndOpenAlert(
  client: pg.PoolClient,
  input: MintAndOpenAlertInput,
): Promise<MintAndOpenAlertResult> {
  const { cycleFrozenPayload: cf } = input;
  const alertId = deriveAlertId(cf.cycle_id);
  const db = bindScopedDb(client);

  // (1) Fast-path idempotency: the alert row already exists → no-op (sequential redelivery).
  const existingAlert = await db
    .select({ currentState: alerts.currentState })
    .from(alerts)
    .where(eq(alerts.alertId, alertId));
  if (existingAlert[0]) {
    return { alertId, minted: false, state: await openPoolsOnRedelivery(client, cf, alertId) };
  }

  const cycleId = cf.cycle_id as CycleFreezeCommitId;
  const pariwarId = cf.pariwar_id as PariwarId;
  const createdByActor = cf.attestation.actor_id;
  const timeCritical = input.timeCritical ?? false;

  // Genesis alert.frozen payload — the cycle identity + pool set + attestation copied VERBATIM
  // from cycle.frozen (never reconstructed — [[feedback_record_unattested_no_backfill]]).
  const frozenPayload: AlertFrozenPayload = {
    from_state: 'draft',
    to_state: 'frozen',
    trigger: CYCLE_OPEN_TRIGGER,
    actor: 'system',
    cycle_id: cf.cycle_id,
    pariwar_id: cf.pariwar_id,
    pool_count: cf.pool_count,
    pool_ids: cf.pool_ids,
    attestation: cf.attestation,
  };

  const common = {
    alertId,
    cycleId,
    pariwarId,
    poolCount: cf.pool_count,
    createdByActor,
    actorId: null,
    ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
  } as const;

  // (2) Genesis: draft → frozen (creates the alerts row). ONLY this append can legitimately race
  // a concurrent redelivery (it is the sole insert competing for the stream's event_version=1
  // slot — the fast-path existence check above means at most one caller ever gets past it). The
  // catch is scoped to this call alone (Review Finding) so a conflict at the published/live steps
  // below — which should be structurally unreachable once genesis has committed this caller as
  // the stream's sole writer — is never misdiagnosed as the same idempotent no-op and silently
  // masked; it propagates as a real error instead.
  // Code review 2026-10-28 (third pass): under a SAVEPOINT — the lost slot is a 23505, which aborts
  // the caller's transaction, so without it the `raced` read below failed (25P02) and this branch
  // never returned ([[project_domain_limit_clamp_and_savepoint_retry]]).
  await client.query('SAVEPOINT alert_genesis');
  try {
    await projectAlertState(client, { ...common, eventType: 'alert.frozen', payload: frozenPayload });
    await client.query('RELEASE SAVEPOINT alert_genesis');
  } catch (err) {
    // A concurrent redelivery raced past the fast-path existence check: the genesis append lost
    // the (stream_id, event_version=1) slot → another delivery already minted this alert. No-op.
    if (isPoolStreamVersionConflict(err) || err instanceof PoolStreamConcurrencyError) {
      // A failed rollback (a broken connection) must not replace the conflict as the cause.
      await client.query('ROLLBACK TO SAVEPOINT alert_genesis').catch(() => {
        throw err;
      });
      const raced = await db
        .select({ currentState: alerts.currentState })
        .from(alerts)
        .where(eq(alerts.alertId, alertId));
      if (raced[0]) return { alertId, minted: false, state: await openPoolsOnRedelivery(client, cf, alertId) };
    }
    throw err;
  }

  // (3) frozen → published (carries the AR-18 time_critical signal, AC4).
  await projectAlertState(client, {
    ...common,
    eventType: 'alert.published',
    payload: {
      from_state: 'frozen',
      to_state: 'published',
      trigger: CYCLE_OPEN_TRIGGER,
      actor: 'system',
      time_critical: timeCritical,
    },
  });
  // (4) published → live (contribution window open — the ratified D10 extension).
  const live = await projectAlertState(client, {
    ...common,
    eventType: 'alert.live',
    payload: {
      from_state: 'published',
      to_state: 'live',
      trigger: CYCLE_OPEN_TRIGGER,
      actor: 'system',
    },
  });
  // (5) Story 7.12 — the cycle's pools open with it. AFTER the alert's own events, so the loser of a double run stops at the alert.
  await openCyclePools(client, cf);
  return { alertId, minted: true, state: live.state };
}

/**
 * Load a cycle's `cycle.frozen` payload from its event stream (stream_id = cycle_id). Returns
 * the parsed, schema-validated payload, or `null` when the cycle has no `cycle.frozen` yet (a
 * cycle-open trigger fired for an unfrozen cycle — a race the caller decides how to handle).
 * RLS-scoped by the caller's transaction. Reads the durable event, never reconstructs it
 * ([[feedback_record_unattested_no_backfill]]).
 */
export async function loadCycleFrozenPayload(
  db: ReturnType<typeof bindScopedDb>,
  cycleId: string,
): Promise<CycleFrozenPayload | null> {
  const rows = await db
    .select({ payload: eventsLog.payload })
    .from(eventsLog)
    .where(and(eq(eventsLog.streamId, cycleId), eq(eventsLog.eventType, 'cycle.frozen')))
    .orderBy(asc(eventsLog.eventVersion))
    .limit(1);
  if (!rows[0]) return null;
  // Review Finding: a corrupt/malformed stored payload should fail with a diagnosable message,
  // not an opaque raw ZodError bubbling into pg-boss's indefinite retry loop.
  try {
    return CycleFrozenPayloadSchema.parse(rows[0].payload);
  } catch (err) {
    throw new Error(`[loadCycleFrozenPayload] malformed cycle.frozen payload for cycle ${cycleId}: ${String(err)}`);
  }
}

export interface OpenCycleAlertInput {
  /** The cycle boundary (== cycle_freeze_commits.commit_id == the cycle stream_id). */
  cycleId: string;
  /** Optional freeze-transition audit anchor threaded onto `alerts.audit_id`. */
  auditId?: string;
}

export interface OpenCycleAlertResult extends MintAndOpenAlertResult {
  /** `true` iff the AR-18 SMS-bridge signal was set (a `cycle_open_sms_bridge` declaration
   *  was active for the Pariwar at the cycle-freeze instant). Carried onto alert.published. */
  readonly timeCritical: boolean;
}

/**
 * The cycle's PERSISTED `alert.published.time_critical`, or `null` while the alert is unpublished. Filters `pariwar_id` itself (the
 * sweep's pool bypasses RLS).
 */
async function readPublishedTimeCritical(
  db: ReturnType<typeof bindScopedDb>,
  cycleId: string,
  pariwarId: string,
): Promise<boolean | null> {
  const published = await db
    .select({ payload: eventsLog.payload })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.streamId, deriveAlertId(cycleId)),
        eq(eventsLog.pariwarId, pariwarId),
        eq(eventsLog.eventType, 'alert.published'),
      ),
    )
    .orderBy(asc(eventsLog.eventVersion))
    .limit(1);
  return published[0] ? AlertPublishedPayloadSchema.parse(published[0].payload).time_critical : null;
}

/**
 * ⭐ Story 5.8b (FS10 (a), I9; `2026-10-28-415`) — THE freeze-instant degraded-mode read, ONE function for its two callers:
 * {@link openCycleAlert} (the primary path) and the cycle-open notify RECOVERY SWEEP (`apps/jobs`), so a recovered cycle is bridged
 * exactly as its first pass was. It loads the cycle's `cycle.frozen` payload and then:
 *   · once the cycle's alert is PUBLISHED, returns that `alert.published` event's own `time_critical` — the persisted answer
 *     (code review 2026-10-28 (second pass)). Re-deriving it could differ: a declaration written AFTER the freeze but backdated
 *     within the declare route's grace (or its auto-revoke of the earlier one) changes what the window read answers, and the sweep
 *     would then bridge members of an alert published un-bridged (or the reverse);
 *   · ONLY before the first publish, re-derives it: the Pariwar's degraded-mode state AT the freeze `committed_at` (durable +
 *     deterministic — ⛔ a notify-time `now()` read, ⛔ `cycle_freeze_commits`, a different source). A declaration revoked AFTER the
 *     freeze still bridges the cycle (the read predicate is `revoked_at IS NULL OR > at`).
 * BigDev's 2026-10-28 third-review decision (a) — supersedes FS10 (a) in part (FS10 re-derived on every call; it rejected
 * persisting). `null` ⇔ the cycle has no `cycle.frozen` event. Runs on the caller's scoped `db`.
 */
export async function resolveCycleOpenTimeCritical(
  db: ReturnType<typeof bindScopedDb>,
  cycleId: string,
): Promise<{ readonly cycleFrozenPayload: CycleFrozenPayload; readonly timeCritical: boolean } | null> {
  const cf = await loadCycleFrozenPayload(db, cycleId);
  if (!cf) return null;
  const persisted = await readPublishedTimeCritical(db, cycleId, cf.pariwar_id);
  if (persisted !== null) return { cycleFrozenPayload: cf, timeCritical: persisted };
  const committedAt = new Date(cf.attestation.committed_at);
  const active = await getActiveDegradedMode(db, toPariwarId(cf.pariwar_id), committedAt);
  return { cycleFrozenPayload: cf, timeCritical: active?.mode === CYCLE_OPEN_SMS_BRIDGE_MODE };
}

/**
 * The COMPOSED cycle-open orchestration (AC3/AC4) — the ONE definition the apps/jobs
 * cycle-open worker AND the apps/api alert.service call (the shepherd-hook "one definition,
 * both call sites" discipline). In the caller's scoped transaction it:
 *   1. loads the cycle's `cycle.frozen` payload (throws if absent — a cycle-open trigger
 *      only fires AFTER the freeze, so a missing payload is a real defect, not a no-op),
 *   2. resolves the AR-18 `time_critical` signal via {@link resolveCycleOpenTimeCritical}:
 *      re-derived ONLY before the first publish (the Pariwar's degraded-mode state AT the
 *      cycle-freeze `committed_at`; a `cycle_open_sms_bridge` declaration ⇒ true); after it, the
 *      persisted `alert.published.time_critical` (BigDev's 2026-10-28 third-review decision (a),
 *      superseding FS10 (a) in part),
 *   3. mints + drives the alert to `live` via {@link mintAndOpenAlert} (idempotent). On
 *      `minted: false` — a redelivery, or a concurrent first pass that lost the genesis slot — it
 *      returns the persisted value, not its own derivation (code review 2026-10-28 (third pass)).
 *      ⚠ One ordering is NOT covered: a first pass past the fast path whose stream read lands after
 *      the winner commits throws `'alert.frozen' is a genesis-only event` (⛔ a conflict) — retried
 *      by the job (the next attempt takes the fast path), a 500 on the api; ⛔ a wrong value
 *      (`alert-stream-concurrency.spec.ts` documents the window).
 *
 * The caller opens BEGIN + setPariwarScope and passes the raw client; this does NOT open or
 * commit its own transaction.
 */
export async function openCycleAlert(
  client: pg.PoolClient,
  input: OpenCycleAlertInput,
): Promise<OpenCycleAlertResult> {
  const db = bindScopedDb(client);

  // AC4 — the SMS-bridge signal. Before the first publish: the Pariwar's degraded-mode state at
  // the cycle-freeze committed_at (durable + deterministic; a live now()-read would break replay).
  // A cycle_open_sms_bridge declaration active at that instant ⇒ time_critical: true. After it:
  // the persisted answer. Story 5.8b — the read is `resolveCycleOpenTimeCritical`, shared with the
  // recovery sweep (BigDev's 2026-10-28 third-review decision (a), superseding FS10 (a) in part).
  const resolved = await resolveCycleOpenTimeCritical(db, input.cycleId);
  if (!resolved) {
    throw new Error(
      `[openCycleAlert] no cycle.frozen event on cycle stream ${input.cycleId} — the cycle-open trigger fires only after the freeze; refusing to mint an alert for an unfrozen cycle`,
    );
  }
  const { cycleFrozenPayload: cf, timeCritical } = resolved;

  const result = await mintAndOpenAlert(client, {
    cycleFrozenPayload: cf,
    timeCritical,
    ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
  });
  if (result.minted) return { ...result, timeCritical };
  // Code review 2026-10-28 (third pass) — ⛔ this call's derivation once another delivery published: a first pass that read before
  // the winner committed (then hit the fast path, or lost the genesis slot) may have derived differently. The mint is ONE
  // transaction, so an existing alert has its `alert.published`; a missing one is a defect, ⛔ guessed.
  const persisted = await readPublishedTimeCritical(db, input.cycleId, cf.pariwar_id);
  if (persisted === null) {
    throw new Error(`[openCycleAlert] alert ${result.alertId} exists but has no alert.published — refusing to guess time_critical`);
  }
  return { ...result, timeCritical: persisted };
}

// ── Story 8.14 — the close-of-cycle emitter (the `live → closed` producer) ────

/**
 * The `alert.closed` audit `trigger` string. `alert/events.ts`'s `auditShape` docstring names this
 * exact literal as the close-of-cycle caller's value; exported so the emitter and its tests read the
 * ONE spelling rather than two hand-typed copies.
 */
export const CLOSE_OF_CYCLE_TRIGGER = 'cron:close_of_cycle';

export interface CloseCycleAlertInput {
  /** The cycle boundary (== cycle_freeze_commits.commit_id == the cycle stream_id). */
  cycleId: string;
  /**
   * The FR-22 hard Day-15 close instant, computed by the CALLER (`apps/jobs`) as the cycle-freeze
   * `attestation.committed_at` + `CYCLE_WINDOW_DAYS`.
   *
   * ⛔ It is a PARAMETER, not a derivation, because `@twt/domain` MUST NOT import `@twt/contracts`
   * (turbo cycle — errors.ts:41) and `CYCLE_WINDOW_DAYS` lives there. This function therefore never
   * re-derives the instant, never reads a wall clock, and never hardcodes the window length —
   * "is this cycle due to close?" is decided entirely by the caller (Story 8.14 AC3 / D3).
   */
  closeAt: Date;
}

export interface CloseCycleAlertResult {
  readonly alertId: AlertId;
  /** `false` on the idempotent no-op path (the alert was already `closed`/`settled`). */
  readonly closed: boolean;
  /** The alert's lifecycle state after this call. */
  readonly state: AlertLifecycleState;
  /** Story 7.12 — pools THIS call moved `live → closed`. */
  readonly poolsClosed: number;
  /**
   * Story 7.12 — pools still `spawned` under the alert this call closed: ⛔ closed, and ⛔ opened in order to be closed (their drive
   * was never open). Possible only in development data older than 7.12. The sweep ALARMS on a non-zero count.
   */
  readonly poolsStillSpawned: number;
}

/**
 * Close a cycle's alert — the `live → closed` transition (Story 8.14; FR-22).
 *
 * ⚠ Story 8.1 authored the `alert.closed` reducer arm, payload schema and registry entry and assigned
 * the EMITTER forward; Story 8.9 assumed it already existed. Neither built it, so for four stories
 * five consumers read a fact that could not exist. THIS is that emitter's domain half.
 *
 * It adds no write path: the transition goes through the same {@link projectAlertState} the cycle-open
 * trigger uses (append + replay + the `app.alert_state_writer`-guarded projection upsert, all in the
 * caller's transaction), so `alerts.current_state` stays projector-only.
 *
 * The not-`live` precondition is deliberately ASYMMETRIC:
 *   · `closed` / `settled` → an idempotent no-op SUCCESS. A redelivered or double-scheduled close
 *     must not throw; the transition has already happened.
 *   · `draft` / `frozen` / `published` → an ERROR. A cycle whose contribution window never opened
 *     cannot close, and silently succeeding would fabricate a closure the members never lived through.
 *
 * ⚠ `events_log.occurred_at` remains the DB default (the RECORDING instant), not `closeAt`. Passing a
 * back-dated `occurred_at` would require modifying `projectAlertState`, which AC1 freezes — and every
 * other alert lifecycle event records when it was written, not when it became due. The sweep runs
 * hourly, so the two differ by at most one tick, and every downstream consumer of the close instant
 * (`contribution/facts.ts`, the review-queue ordering) uses it for windowing and
 * ordering, never as the member-facing deadline — that stays `committed_at + CYCLE_WINDOW_DAYS`,
 * untouched by this story (AC5).
 * ⭐ Story 7.12 (W3) — one tick can cross midnight, and the matcher asked "was this deposit made in time?" of the recording day. The
 * payload now carries `close_at`, and the matcher's window reads that; `occurred_at` is unchanged for everyone else.
 *
 * Runs on the CALLER's transaction/client (the {@link openCycleAlert} contract) — it does NOT open or
 * commit its own.
 *
 * @throws Error                       when the cycle has no alert, the alert is pre-`live`, or
 *                                     `closeAt` is not anchored to this cycle's own freeze.
 * @throws PoolStreamConcurrencyError  when a concurrent close won the `(stream_id, event_version)`
 *                                     slot. The caller treats that as benign — the other worker
 *                                     already closed this alert (AC4).
 * @throws PoolLifecycleAppendRetryExhaustedError  when a POOL's stream stayed busy (Story 7.12) — ⛔ benign: nothing closed.
 */
export async function closeCycleAlert(
  client: pg.PoolClient,
  input: CloseCycleAlertInput,
): Promise<CloseCycleAlertResult> {
  const alertId = deriveAlertId(input.cycleId);
  const db = bindScopedDb(client);

  // (1) Resolve the alert for the cycle via the 8.1 deterministic identity — never a new id scheme.
  const rows = await db
    .select({
      currentState: alerts.currentState,
      cycleId: alerts.cycleId,
      pariwarId: alerts.pariwarId,
      poolCount: alerts.poolCount,
      createdByActor: alerts.createdByActor,
    })
    .from(alerts)
    .where(eq(alerts.alertId, alertId));
  const alert = rows[0];
  if (!alert) {
    throw new Error(
      `[closeCycleAlert] no alert for cycle ${input.cycleId} (expected alert ${alertId}) — a cycle whose alert was never minted has no window to close`,
    );
  }

  // (2) The idempotent no-op arm — a redelivery of an already-closed (or settled) alert.
  if (alert.currentState === 'closed' || alert.currentState === 'settled') {
    return { alertId, closed: false, state: alert.currentState, poolsClosed: 0, poolsStillSpawned: 0 };
  }
  // (3) The error arm — pre-`live` means the contribution window never opened.
  if (alert.currentState !== 'live') {
    throw new Error(
      `[closeCycleAlert] alert ${alertId} (cycle ${input.cycleId}) is '${alert.currentState}', not 'live' — a cycle whose contribution window never opened cannot close`,
    );
  }

  // (4) D3 — the close instant must be anchored to THIS cycle's durable attestation. The domain
  // cannot recompute `committed_at + CYCLE_WINDOW_DAYS` (no `@twt/contracts` import), so this check is
  // a MINIMAL sanity guard only: `closeAt` must be after the freeze. It catches an instant anchored to
  // the wrong cycle (a freeze that hasn't happened yet from this cycle's perspective) or a grossly
  // stale/reversed value, but it does NOT verify `closeAt` actually sits near `committed_at +
  // CYCLE_WINDOW_DAYS` — any positive offset from the freeze passes. The caller (`apps/jobs`) remains
  // the sole authority for computing the real Day-15 boundary; this guard is a floor, not a window check.
  const cf = await loadCycleFrozenPayload(db, input.cycleId);
  if (!cf) {
    throw new Error(
      `[closeCycleAlert] no cycle.frozen event on cycle stream ${input.cycleId} — the close instant cannot be validated against an attestation that does not exist`,
    );
  }
  const committedAt = new Date(cf.attestation.committed_at);
  if (!(input.closeAt.getTime() > committedAt.getTime())) {
    throw new Error(
      `[closeCycleAlert] close instant ${input.closeAt.toISOString()} is not after cycle ${input.cycleId}'s freeze ${committedAt.toISOString()} — closeAt must postdate the freeze it is closing (this is a minimal sanity floor, not a Day-15 window check)`,
    );
  }

  // (5) The transition, through the EXISTING projector. `actorId: null` = system — the same posture
  // the cycle-open trigger uses (the alert lifecycle is time/cycle-driven, never a person's act).
  const projected = await projectAlertState(client, {
    alertId,
    cycleId: alert.cycleId,
    pariwarId: alert.pariwarId,
    poolCount: alert.poolCount,
    createdByActor: alert.createdByActor,
    eventType: 'alert.closed',
    payload: {
      from_state: 'live',
      to_state: 'closed',
      trigger: CLOSE_OF_CYCLE_TRIGGER,
      actor: 'system',
      close_at: input.closeAt.toISOString(),
    },
    actorId: null,
  });

  // (6) Story 7.12 (AC2) — the cycle's open pools close in the SAME transaction, so `pool.closed` and `alert.closed` carry one
  // `occurred_at`. AFTER the alert's event: the loser of a double run stops at the alert.
  const moved = await advanceCyclePools(client, {
    pariwarId: alert.pariwarId,
    cycleId: alert.cycleId,
    from: 'live',
    closeAt: input.closeAt,
    eventType: 'pool.closed',
    trigger: CLOSE_OF_CYCLE_TRIGGER,
  });

  return {
    alertId,
    closed: true,
    state: projected.state,
    poolsClosed: moved.advanced,
    poolsStillSpawned: moved.byState.spawned,
  };
}
