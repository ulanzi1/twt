// Story 3.16 (AC 11; DL7 (i), (a2), (e)) — the identity photos' sweep on a live DB (own-committing; each leg in its own Pariwar):
//   · (e)  `signup_not_finished` — a SUBMITTED set 31 days old of a `pending-fee` person is marked; a 29-day-old one is left;
//   · (a2) `draft_abandoned` — an UNSUBMITTED set 31 days old of a member in `lock-in` (who joined another way) is marked, and of
//          a person still in `pending-kyc`; a 29-day-old one is left;
//   · ⛔ a SUBMITTED set of a member in `lock-in` or later — and termination changes nothing (PQ3);
//   · under a standing death report the mark is refused and the copy stays held;
//   · the selection runs unlocked — a person who reaches `lock-in`, or uploads a fresh copy, after the selection keeps every copy;
//   · a destroyed row whose object delete keeps failing ⛔ stops the row behind it, and is reported once a day old;
//   · every query the sweep sends that touches the photo tables names `pariwar_id` (Trap 5 — the jobs login is BYPASSRLS).

import { randomUUID } from 'node:crypto';

import { claim, encryption, ids, member as memberDomain, withPariwarScope } from '@twt/domain';
import pg from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { buildJobsEncryptionDeps } from '../src/deps.js';
import { runIdentityDocumentSweep } from '../src/identity-document-sweep.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const enc = buildJobsEncryptionDeps('identity-document-sweep-live-pepper');
const KINDS = ['pan_card', 'aadhaar_masked', 'selfie'] as const;

// The selection is UNLOCKED: a hook lets a leg change the facts between the selection and the marks (footgun #74 (a)).
const hook = vi.hoisted(() => ({ afterSelect: null as null | (() => Promise<void>) }));
vi.mock('@twt/domain', async (importActual) => {
  const actual = await importActual<typeof import('@twt/domain')>();
  return {
    ...actual,
    kyc: {
      ...actual.kyc,
      selectIdentityDocumentSweepCandidates: async (...a: Parameters<typeof actual.kyc.selectIdentityDocumentSweepCandidates>) => {
        const out = await actual.kyc.selectIdentityDocumentSweepCandidates(...a);
        if (hook.afterSelect !== null) await hook.afterSelect();
        return out;
      },
    },
  };
});

type State = 'pending-kyc' | 'pending-fee' | 'lock-in';

describe.skipIf(!hasDatabase)('Story 3.16 — the identity photos’ sweep (live DB, own-committing)', { timeout: 120_000 }, () => {
  let pool: pg.Pool;
  const pariwars: string[] = [];
  /** Every SQL text the sweep's pool sent (the Trap 5 leg). */
  const sent: string[] = [];
  /** Object keys the storage stub must fail on; every successful delete is recorded. */
  const failing = new Set<string>();
  const deleted: string[] = [];
  const alarms: string[] = [];
  const storage = {
    delete: async (key: string) => {
      if (failing.has(key)) throw new Error('storage unavailable');
      // ⛔ another test file's rows (the retry half is cross-tenant): only this file's keys "exist".
      if (!pariwars.some((p) => key.startsWith(`sweep-test/${p}/`))) throw new Error('not this test’s object');
      deleted.push(key);
    },
  };
  const run = () => runIdentityDocumentSweep({ pool, storage, encryption: enc, alarm: (l) => alarms.push(l) });

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 4 });
    pool.on('connect', (client) => {
      const original = client.query.bind(client) as (...a: unknown[]) => unknown;
      (client as unknown as { query: (...a: unknown[]) => unknown }).query = (...a: unknown[]) => {
        const first = a[0];
        sent.push(typeof first === 'string' ? first : ((first as { text?: string } | undefined)?.text ?? ''));
        return original(...a);
      };
    });
  });
  beforeEach(() => {
    hook.afterSelect = null;
    failing.clear();
    deleted.length = 0;
    alarms.length = 0;
  });
  afterAll(async () => {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      const members = (await c.query<{ id: string }>('SELECT member_id AS id FROM members WHERE pariwar_id::text = ANY($1)', [pariwars])).rows.map((r) => r.id);
      const claims = (await c.query<{ id: string }>('SELECT claim_case_id AS id FROM claims WHERE pariwar_id::text = ANY($1)', [pariwars])).rows.map((r) => r.id);
      for (const t of ['member_identity_documents', 'member_identity_document_sets', 'claims', 'members']) {
        await c.query(`DELETE FROM ${t} WHERE pariwar_id::text = ANY($1)`, [pariwars]);
      }
      await c.query('DELETE FROM events_log WHERE pariwar_id::text = ANY($1) AND stream_id::text = ANY($2)', [pariwars, [...members, ...claims]]);
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
      await pool.end();
    }
  }, 60_000);

  interface Seeded {
    readonly pariwarId: string;
    readonly memberId: string;
    readonly setId: string;
    readonly docs: Record<(typeof KINDS)[number], string>;
    readonly keys: Record<(typeof KINDS)[number], string>;
  }

  async function keyCiphertext(key: string, pariwarId: string): Promise<string> {
    const ct = await encryption.encryptTier1(
      Buffer.from(key, 'utf-8'),
      { pariwarId, fieldClass: encryption.MEMBER_IDENTITY_DOCUMENT_FIELD_CLASS },
      enc.kms,
      enc.kekRef,
    );
    return encryption.serializeEnvelope(ct);
  }

  /** A person in `state` with one set of the three photos captured `ageDays` ago; `submitted` stamps the set the same age. */
  async function seed(opts: { state: State; ageDays: number; submitted: boolean; terminated?: boolean }): Promise<Seeded> {
    const pariwarId = randomUUID();
    pariwars.push(pariwarId);
    const memberId = randomUUID();
    const docs = {} as Seeded['docs'];
    const keys = {} as Seeded['keys'];
    const setId = await withPariwarScope(pool, pariwarId, async (_db, client) => {
      const mid = ids.memberId(memberId);
      const pid = ids.pariwarId(pariwarId);
      const ev = (eventType: string, payload: Record<string, unknown>) =>
        memberDomain.projectMemberState(client, { memberId: mid, pariwarId: pid, eventType: eventType as never, payload: payload as never, actorId: memberId });
      await ev('member.signup_initiated', { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' });
      if (opts.state !== 'pending-kyc') {
        await ev('member.kyc_manual_fallback', { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual', actor: 'member', reason: 'documents_uploaded' });
      }
      if (opts.state === 'lock-in') {
        await ev('member.vyawastha_shulk_paid', { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'vyawastha_shulk_paid', actor: 'member', utr: `UTR-${randomUUID()}`, amount_inr: 100 });
      }
      const at = `now() - make_interval(days => ${opts.ageDays})`;
      const set = await client.query<{ set_id: string }>(
        `INSERT INTO member_identity_document_sets (pariwar_id, member_id, submitted_at) VALUES ($1, $2, ${opts.submitted ? at : 'NULL'}) RETURNING set_id`,
        [pariwarId, memberId],
      );
      for (const kind of KINDS) {
        const documentId = randomUUID();
        const key = `sweep-test/${pariwarId}/${documentId}`;
        await client.query(
          `INSERT INTO member_identity_documents (document_id, pariwar_id, member_id, set_id, kind, storage_object_key_ciphertext, byte_size, captured_at)
           VALUES ($1, $2, $3, $4, $5, $6, 100, ${at})`,
          [documentId, pariwarId, memberId, set.rows[0]!.set_id, kind, await keyCiphertext(key, pariwarId)],
        );
        docs[kind] = documentId;
        keys[kind] = key;
      }
      return set.rows[0]!.set_id;
    });
    if (opts.terminated === true) {
      await withPariwarScope(pool, pariwarId, async (_db, client) => {
        const v = Number((await client.query<{ v: number }>(`SELECT max(event_version)::int AS v FROM events_log WHERE stream_id = $1`, [memberId])).rows[0]!.v);
        for (const [i, type] of ['member.moderation.suspended', 'member.moderation.terminated'].entries()) {
          await client.query(`INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id) VALUES ($1, $2, '{}'::jsonb, $3, NULL, $4)`, [
            memberId,
            type,
            v + 1 + i,
            pariwarId,
          ]);
        }
      });
    }
    return { pariwarId, memberId, setId, docs, keys };
  }

  async function rows(s: Seeded) {
    return (
      await pool.query<{ kind: string; destroyed_reason: string | null; object_deleted: boolean; key_kept: boolean }>(
        `SELECT kind, destroyed_reason, object_deleted_at IS NOT NULL AS object_deleted, storage_object_key_ciphertext IS NOT NULL AS key_kept
           FROM member_identity_documents WHERE pariwar_id = $1 AND member_id = $2 ORDER BY kind`,
        [s.pariwarId, s.memberId],
      )
    ).rows;
  }
  const allHeld = (r: Awaited<ReturnType<typeof rows>>) => r.every((x) => x.destroyed_reason === null && x.key_kept && !x.object_deleted);
  const allGone = (r: Awaited<ReturnType<typeof rows>>, reason: string) =>
    r.length === 3 && r.every((x) => x.destroyed_reason === reason && x.object_deleted && !x.key_kept);

  it('⭐ (e) a SUBMITTED set 31 days old of a `pending-fee` person → `signup_not_finished`, objects deleted; 29 days old → held', async () => {
    const old = await seed({ state: 'pending-fee', ageDays: 31, submitted: true });
    const young = await seed({ state: 'pending-fee', ageDays: 29, submitted: true });
    await run();
    expect(allGone(await rows(old), 'signup_not_finished')).toBe(true);
    expect(deleted).toEqual(expect.arrayContaining(Object.values(old.keys)));
    expect(allHeld(await rows(young))).toBe(true);
  });

  it('⭐ (a2) an UNSUBMITTED set 31 days old → `draft_abandoned` for a `lock-in` member AND a `pending-kyc` person; 29 days old → held', async () => {
    const joinedAnotherWay = await seed({ state: 'lock-in', ageDays: 31, submitted: false });
    const stillPendingKyc = await seed({ state: 'pending-kyc', ageDays: 31, submitted: false });
    const young = await seed({ state: 'lock-in', ageDays: 29, submitted: false });
    await run();
    expect(allGone(await rows(joinedAnotherWay), 'draft_abandoned')).toBe(true);
    expect(allGone(await rows(stillPendingKyc), 'draft_abandoned')).toBe(true);
    expect(allHeld(await rows(young))).toBe(true);
  });

  it('⭐ ⛔ a SUBMITTED set of a member in `lock-in` (however old) — and termination changes nothing (PQ3)', async () => {
    const member = await seed({ state: 'lock-in', ageDays: 400, submitted: true });
    const terminated = await seed({ state: 'lock-in', ageDays: 400, submitted: true, terminated: true });
    await run();
    expect(allHeld(await rows(member))).toBe(true);
    expect(allHeld(await rows(terminated))).toBe(true);
  });

  it('⭐ under a standing death report the mark is REFUSED — every copy stays held', async () => {
    const s = await seed({ state: 'lock-in', ageDays: 31, submitted: false });
    await withPariwarScope(pool, s.pariwarId, (_db, client) =>
      claim.projectClaimState(client, {
        claimCaseId: ids.claimId(randomUUID()),
        pariwarId: ids.pariwarId(s.pariwarId),
        deceasedMemberId: ids.memberId(s.memberId),
        intakeChannels: ['helpline'],
        claimantActorId: null,
        eventType: 'claim.intake_initiated' as never,
        payload: { from_state: null, to_state: 'intake_pending', trigger: 'seed', actor: 'system', deceased_member_id: s.memberId, intake_channel: 'helpline', claimant_actor_id: null } as never,
        actorId: null,
      } as never),
    );
    const result = await run();
    expect(allHeld(await rows(s))).toBe(true);
    expect(result.refusedDeathReported).toBeGreaterThanOrEqual(1);
  });

  it('⭐ the facts change AFTER the selection: a person who reaches `lock-in` keeps the submitted set; a fresh upload keeps the draft', async () => {
    const pays = await seed({ state: 'pending-fee', ageDays: 31, submitted: true });
    const retakes = await seed({ state: 'lock-in', ageDays: 31, submitted: false });
    hook.afterSelect = async () => {
      hook.afterSelect = null;
      await withPariwarScope(pool, pays.pariwarId, (_db, client) =>
        memberDomain.projectMemberState(client, {
          memberId: ids.memberId(pays.memberId),
          pariwarId: ids.pariwarId(pays.pariwarId),
          eventType: 'member.vyawastha_shulk_paid' as never,
          payload: { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'vyawastha_shulk_paid', actor: 'member', utr: `UTR-${randomUUID()}`, amount_inr: 100 } as never,
          actorId: pays.memberId,
        }),
      );
      // A retake: the earlier selfie replaced and a fresh one captured now (DL7 (a) — the upload handler's own mark).
      await withPariwarScope(pool, retakes.pariwarId, async (_db, client) => {
        await client.query(`UPDATE member_identity_documents SET destroyed_at = clock_timestamp(), destroyed_reason = 'replaced_before_submit' WHERE document_id = $1`, [retakes.docs.selfie]);
        await client.query(
          `INSERT INTO member_identity_documents (pariwar_id, member_id, set_id, kind, storage_object_key_ciphertext, byte_size) VALUES ($1, $2, $3, 'selfie', $4, 100)`,
          [retakes.pariwarId, retakes.memberId, retakes.setId, await keyCiphertext(`sweep-test/${retakes.pariwarId}/fresh`, retakes.pariwarId)],
        );
      });
    };
    const result = await run();
    expect(allHeld(await rows(pays))).toBe(true);
    const r = await rows(retakes);
    expect(r.filter((x) => x.destroyed_reason === null)).toHaveLength(3); // the two old copies and the fresh selfie
    expect(r.some((x) => x.destroyed_reason === 'draft_abandoned')).toBe(false);
    expect(result.skipped).toBeGreaterThanOrEqual(2);
  });

  it('⭐ (i) a row whose object delete keeps failing ⛔ blocks the row behind it; reported once destroyed over a day', async () => {
    const stuck = await seed({ state: 'lock-in', ageDays: 2, submitted: true });
    const behind = await seed({ state: 'lock-in', ageDays: 2, submitted: true });
    // Destroyed (a withdrawal's shape — the object left to the sweep): the stuck one two days ago, the other just now.
    await pool.query(
      `UPDATE member_identity_documents SET destroyed_at = now() - interval '2 days', destroyed_reason = 'member_withdrew' WHERE pariwar_id = $1 AND kind = 'pan_card'`,
      [stuck.pariwarId],
    );
    await pool.query(`UPDATE member_identity_documents SET destroyed_at = clock_timestamp(), destroyed_reason = 'member_withdrew' WHERE pariwar_id = $1 AND kind = 'pan_card'`, [
      behind.pariwarId,
    ]);
    failing.add(stuck.keys.pan_card);
    await run();
    const s = (await rows(stuck)).find((x) => x.kind === 'pan_card')!;
    expect(s).toMatchObject({ destroyed_reason: 'member_withdrew', object_deleted: false, key_kept: true });
    expect((await rows(behind)).find((x) => x.kind === 'pan_card')).toMatchObject({ object_deleted: true, key_kept: false });
    expect(alarms.filter((l) => l.includes(stuck.docs.pan_card))).toHaveLength(1);
    expect(alarms.join('\n')).not.toContain(stuck.keys.pan_card); // ⛔ the key in a log line
    // The next run tries it again (the backoff is the cadence) — and now it succeeds.
    failing.clear();
    await run();
    expect((await rows(stuck)).find((x) => x.kind === 'pan_card')).toMatchObject({ object_deleted: true, key_kept: false });
  });

  it('⭐ Trap 5 — every query the sweep sent to the photo tables names `pariwar_id`', async () => {
    await seed({ state: 'pending-fee', ageDays: 31, submitted: true });
    sent.length = 0;
    await run();
    const touching = sent.filter((q) => /member_identity_document/.test(q));
    expect(touching.length).toBeGreaterThanOrEqual(4); // ⛔ vacuous: the selection, the re-read, the mark, the deleted record, the retry read
    const blind = touching.filter((q) => !/pariwar_id/.test(q));
    expect(blind).toEqual([]);
  });
});
