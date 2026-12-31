// A poll's notice is not lost, and nobody gets it twice — Story 7.29 (AC 1 to 9; `2026-12-30-741` DL1 to DL5, `2026-12-30-744`). Live DB.

import { randomUUID } from 'node:crypto';

import { createDb, encryption, idempotency, ids, schema, surveys, withPariwarScope, type CreatedDb } from '@twt/domain';
import type { QueueClient } from '@twt/queue';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { resolveMemberDeliveryContext } from '../src/scheduler/contribution-notify.js';
import { runSurveyNoticeSweep } from '../src/scheduler/survey-notice-sweep.js';
import { PUSH_NOT_SENT_CODES, runSurveyPublish, type SurveyPublishPayload } from '../src/scheduler/survey-publish.js';
import { DAY, HOUR, enc, from, world, type Answer } from './_survey-notice-world.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const RATE = 'transient:messaging/message-rate-exceeded';
/** Something a test waits for, ⛔ a timer. */
const barrier = () => {
  let open!: () => void;
  const opened = new Promise<void>((resolve) => (open = resolve));
  return { open, opened };
};

describe.skipIf(!DATABASE_URL)('the notice of a poll (live DB)', { timeout: 30_000 }, () => {
  let created: CreatedDb;
  beforeAll(() => {
    created = createDb(DATABASE_URL!, { ssl: false });
  });
  afterAll(async () => {
    await created.pool.end();
  });

  describe('AC 1, 4, 8 — the check', () => {
    type Sends = { mock: { calls: unknown[][] } };
    const queuedFor = (send: Sends, surveyId: string) =>
      send.mock.calls.map((c) => c[1] as { pariwarId: string; payload: SurveyPublishPayload }).filter((e) => e.payload.surveyId === surveyId);
    const sweep = async (now?: Date) => {
      const send = vi.fn<(...args: unknown[]) => Promise<string>>(async () => 'id');
      const alarms: string[] = [];
      await runSurveyNoticeSweep({ pool: created.pool, db: created.db, onAlarm: (m) => alarms.push(m), ...(now ? { now: () => now } : {}) }, { send } as unknown as Pick<QueueClient, 'send'>);
      return { send, alarms };
    };

    it('⭐ a poll whose job was never queued is queued, and its members are told; then the check leaves it alone', async () => {
      const w = world(created);
      await w.member(['p1']);
      const surveyId = await w.poll();
      const { send } = await sweep();
      const [job, ...more] = queuedFor(send, surveyId);
      expect(more).toEqual([]);
      expect(job!.pariwarId).toBe(w.pariwarId);
      expect(send.mock.calls.find((c) => (c[1] as typeof job)!.payload.surveyId === surveyId)![0]).toBe('survey.publish');
      expect(await runSurveyPublish({ notify: w.notify }, job!.payload, job!.pariwarId)).toMatchObject({ told: 1, finished: true });
      expect(w.times('p1')).toBe(1);
      expect(queuedFor((await sweep()).send, surveyId)).toEqual([]);
    });

    it('⛔ not one that is unapproved, stopped, ended, not open yet, or for one state only', async () => {
      const w = world(created);
      const due = await w.poll();
      const stopped = await w.poll();
      await w.stop(stopped);
      const not = {
        stopped,
        unapproved: await w.poll({ approvedByDisplay: null }),
        ended: await w.poll({ validFrom: from(-DAY), validUntil: from(-HOUR) }),
        later: await w.poll({ validFrom: from(HOUR) }),
        state: await w.poll({ audienceScope: 'state', audienceScopeValue: 'Bihar' }),
      };
      const { send } = await sweep();
      expect(queuedFor(send, due)).toHaveLength(1);
      for (const [why, id] of Object.entries(not)) expect(queuedFor(send, id), why).toEqual([]);
    });
  });

  describe('AC 2 — a job that stopped part-way', () => {
    it('⭐ the next run tells those not reached, and nobody else', async () => {
      const w = world(created);
      const [done, busy] = [await w.member(['done']), await w.member(['busy'])];
      await w.member(['left']);
      const surveyId = await w.poll();
      // What a run that died leaves: one member told, one it was busy with, and its own run mark, which has expired.
      const before = idempotency.createKeyedStore(created.pool, { clock: () => from(-20 * 60_000) });
      await before.claim(w.markKey(surveyId, done), 40 * DAY / 1000);
      await before.recordResult(w.markKey(surveyId, done), { delivered: true });
      await before.claim(w.markKey(surveyId, busy), 40 * DAY / 1000);
      await before.claim(`survey.notice.run:${surveyId}`, 15 * 60);
      expect(await w.run(surveyId)).toMatchObject({ told: 1, toRetry: 0, finished: true });
      expect(w.sent.map((s) => s.address)).toEqual(['left']);
      expect(await w.isFinished(surveyId)).toBe(true);
    });

    it('a run that died between the two writes of "finished": the next one records it', async () => {
      const w = world(created);
      const surveyId = await w.poll();
      await idempotency.createKeyedStore(created.pool).claim(surveys.surveyNoticeDoneKey(surveyId), 3600);
      expect(await w.run(surveyId)).toMatchObject({ finished: true });
      expect(await w.isFinished(surveyId)).toBe(true);
    });

    it('members past the first 500 are reached; one without a phone gets no mark', async () => {
      const w = world(created);
      const without = Array.from({ length: 520 }, () => ids.memberId(randomUUID()));
      await withPariwarScope(created.pool, w.pariwarId, (db) =>
        db.insert(schema.members).values(without.map((memberId) => ({ memberId, pariwarId: ids.pariwarId(w.pariwarId), state: 'active' as const, stateEventVersion: 1 }))),
      );
      await w.member(['last']);
      const surveyId = await w.poll();
      expect(await w.run(surveyId)).toMatchObject({ memberCount: 521, told: 1, finished: true });
      expect(w.times('last')).toBe(1);
      expect(await w.mark(surveyId, without[0]!)).toBeNull();
    });
  });

  describe('AC 3 — never twice', () => {
    it('⭐ after the clean-up of old marks, on a poll that is still open', async () => {
      const w = world(created);
      await w.member(['told']);
      const lost = await w.member(['lost']);
      const surveyId = await w.poll({ validFrom: from(-26 * HOUR) });
      await w.unreadable(lost, null); // so the poll is NOT finished: else that would hide what is tested here
      expect(await w.run(surveyId, () => from(-25 * HOUR))).toMatchObject({ told: 1, toRetry: 1, finished: false });
      await w.cleanUp(surveyId);
      // The note of the one not reached outlives the clean-up too: else they would again count as never tried.
      expect((await created.pool.query('SELECT 1 FROM idempotency_keys WHERE key = $1', [w.retryKey(surveyId, lost)])).rowCount).toBe(1);
      await w.unreadable(lost, 'lost');
      // 23 hours after the opening by the job's clock: still time to try the one not reached.
      expect(await w.run(surveyId, () => from(-3 * HOUR))).toMatchObject({ told: 1, finished: true });
      expect([w.times('told'), w.times('lost')]).toEqual([1, 1]);
    });

    it('⭐ two jobs at once: the second finds the first at work and does nothing', async () => {
      const w = world(created);
      await w.member(['p1']);
      const surveyId = await w.poll();
      const [sending, go] = [barrier(), barrier()];
      w.hooks.onSend = () => (sending.open(), go.opened);
      const first = w.run(surveyId);
      await sending.opened;
      expect(await w.run(surveyId)).toEqual({ notified: false, reason: 'running' });
      go.open();
      expect(await first).toMatchObject({ told: 1, finished: true });
      expect(w.times('p1')).toBe(1);
    });

    it('⭐⭐ two jobs at once after the first one\'s run mark has expired: one message for each member', async () => {
      const w = world(created);
      await w.member(['p1']);
      await w.member(['p2']);
      await w.member(['p3']);
      const surveyId = await w.poll();
      const [sending, go] = [barrier(), barrier()];
      let held = false;
      w.hooks.onSend = () => {
        if (held) return undefined; // the second run's sends
        held = true;
        sending.open();
        return go.opened;
      };
      const first = w.run(surveyId);
      await sending.opened;
      await created.pool.query(`UPDATE idempotency_keys SET expires_at = now() - interval '1 minute' WHERE key = $1`, [`survey.notice.run:${surveyId}`]);
      expect(await w.run(surveyId)).toMatchObject({ told: 2 });
      go.open();
      expect(await first).toMatchObject({ told: 1 });
      expect(['p1', 'p2', 'p3'].map(w.times)).toEqual([1, 1, 1]);
    });

    it.each<[string, Record<string, Answer>]>([
      ['the sending threw', { a: 'throws' }],
      ['a timeout', { a: 'transient:app/network-timeout' }],
      ['an unknown answer', { a: 'transient:unknown' }],
      ['an internal error', { a: 'transient:messaging/internal-error' }],
      ['one phone timed out, the other was refused for certain', { a: 'transient:app/network-timeout', b: RATE }],
      ['the same the other way round', { a: RATE, b: 'transient:app/network-timeout' }],
      ['one phone got it, the other was refused', { a: 'accepted', b: RATE }],
    ])('⭐ %s: that member is not sent it again', async (_why, phones) => {
      const w = world(created);
      const m = await w.member(Object.keys(phones));
      for (const [phone, answer] of Object.entries(phones)) w.answers.set(phone, answer);
      const surveyId = await w.poll();
      expect(await w.run(surveyId)).toMatchObject({ told: 1, toRetry: 0, finished: true });
      expect(await w.mark(surveyId, m)).not.toBeNull();
      // Nothing proves that it arrived: said, once. When one phone took it, nothing to say.
      const said = w.alarms.filter((a) => a.includes('may not have been told'));
      expect(said).toHaveLength(Object.values(phones).includes('accepted') ? 0 : 1);
      // Also when the poll is NOT finished, so that it is the member's own mark which holds.
      await created.pool.query('DELETE FROM idempotency_keys WHERE key = $1', [surveys.surveyNoticeDoneKey(surveyId)]);
      await w.run(surveyId);
      for (const phone of Object.keys(phones)) expect(w.times(phone)).toBe(1);
    });
  });

  describe('AC 4 — it ends', () => {
    it.each<[string, Answer | null]>([
      ['a refusal that proves nothing was sent', RATE],
      ['a sign-in the push service refused', 'transient:app/invalid-credential'],
      ['a registration that cannot be read', null],
    ])('⭐ %s: tried again at 23 hours, given up at 25', async (_why, answer) => {
      const w = world(created);
      await w.passport('hi');
      const m = await w.member(['p1']);
      if (answer === null) await w.unreadable(m, null);
      else w.answers.set('p1', answer);
      const opened = from(-HOUR);
      const surveyId = await w.poll({ validFrom: opened });
      const after = (hours: number) => () => new Date(opened.getTime() + hours * HOUR);
      for (const hours of [1, 23]) {
        expect(await w.run(surveyId, after(hours))).toMatchObject({ told: 0, toRetry: 1, finished: false });
        expect(await w.mark(surveyId, m)).toBeNull();
      }
      const sends = w.sent.length;
      expect(await w.run(surveyId, after(25))).toMatchObject({ told: 0, toRetry: 1, finished: true });
      expect(w.sent).toHaveLength(sends); // ⛔ not sent to once more
      expect(w.alarms).toHaveLength(3);
      expect(w.alarms[2]).toContain('not tried again');
      expect(await w.run(surveyId, after(26))).toEqual({ notified: false, reason: 'finished' });
      expect(w.sent).toHaveLength(sends);
    });

    it('⭐ once the service takes messages again, the member is told, once', async () => {
      const w = world(created);
      await w.member(['p1']);
      w.answers.set('p1', RATE);
      const surveyId = await w.poll();
      await w.run(surveyId);
      w.answers.clear();
      expect(await w.run(surveyId)).toMatchObject({ told: 1, finished: true });
      await w.run(surveyId);
      expect(w.times('p1')).toBe(2); // the refused one, and the one that went
    });

    it('a phone that is gone for good is not waited for', async () => {
      const w = world(created);
      await w.member(['p1']);
      w.answers.set('p1', 'unrecoverable_token:messaging/registration-token-not-registered');
      expect(await w.run(await w.poll())).toMatchObject({ toRetry: 0, finished: true });
    });

    it('⭐ a finished poll: a job still in the queue tells nobody, also not one who joined since', async () => {
      const w = world(created);
      await w.member(['p1']);
      const surveyId = await w.poll();
      await w.run(surveyId);
      await w.member(['joined-later']);
      expect(await w.run(surveyId)).toEqual({ notified: false, reason: 'finished' });
      expect(w.sent.map((s) => s.address)).toEqual(['p1']);
    });

    it('⭐ also one that another run finishes just before this one takes the run mark', async () => {
      const w = world(created);
      await w.member(['p1']);
      const surveyId = await w.poll();
      const runKey = `survey.notice.run:${surveyId}`;
      let other: unknown;
      const bound = (target: object, name: string | symbol): unknown => {
        const value: unknown = Reflect.get(target, name);
        return typeof value === 'function' ? value.bind(target) : value;
      };
      // The first query that names the run mark waits until another whole run has come and gone.
      const pool = new Proxy(created.pool, {
        get: (target, name) =>
          name !== 'connect'
            ? bound(target, name)
            : async () =>
                new Proxy(await target.connect(), {
                  get: (client, what) =>
                    what !== 'query'
                      ? bound(client, what)
                      : async (...args: unknown[]) => {
                          if (other === undefined && Array.isArray(args[1]) && args[1][0] === runKey) {
                            other = 'at work';
                            other = await w.run(surveyId);
                          }
                          return (client.query as (...a: unknown[]) => unknown).apply(client, args);
                        },
                }),
      });
      expect(await runSurveyPublish({ notify: { ...w.notify, pool } }, { surveyId }, w.pariwarId)).toEqual({ notified: false, reason: 'finished' });
      expect(other).toMatchObject({ told: 1, finished: true });
      expect(w.times('p1')).toBe(1);
    });
  });

  it('⭐ AC 6 — after 10 minutes the run stops between two members; it is not finished, and the next one goes on', async () => {
    const w = world(created);
    await w.member(['p1']);
    await w.member(['p2']);
    const surveyId = await w.poll();
    let late = 0;
    w.hooks.onSend = () => (late = 10 * 60_000);
    expect(await w.run(surveyId, () => from(late))).toMatchObject({ told: 1, stopped: 'budget', finished: false });
    expect(await w.isFinished(surveyId)).toBe(false);
    expect(await w.run(surveyId)).toMatchObject({ told: 1, finished: true });
    expect([w.times('p1'), w.times('p2')]).toEqual([1, 1]);
  });

  it('⭐⭐ AC 4, 6 — members to try again come after those not yet tried: retries never fill a run ahead of them', async () => {
    const w = world(created);
    await w.passport('hi');
    await w.member(['p1']);
    await w.member(['p2']);
    w.answers.set('p1', RATE);
    w.answers.set('p2', RATE);
    const surveyId = await w.poll();
    let late = 0;
    w.hooks.onSend = () => (late += 10 * 60_000); // each send uses a whole run
    const clock = () => from(late);
    expect(await w.run(surveyId, clock)).toMatchObject({ toRetry: 1, stopped: 'budget', finished: false });
    expect(await w.run(surveyId, clock)).toMatchObject({ toRetry: 1, stopped: 'budget', finished: false });
    expect(w.sent.map((s) => s.address).sort()).toEqual(['p1', 'p2']);
    // Both are now to try again; after 24 hours nobody is, and the poll is finished.
    expect(await w.run(surveyId, () => from(24 * HOUR))).toMatchObject({ told: 0, toRetry: 2, finished: true });
    expect(w.sent).toHaveLength(2);
  });

  it('a run that outlived its own run mark leaves it: by then it may be another run\'s', async () => {
    const w = world(created);
    await w.member(['p1']);
    const surveyId = await w.poll();
    const held = async () => (await created.pool.query('SELECT 1 FROM idempotency_keys WHERE key = $1', [`survey.notice.run:${surveyId}`])).rowCount;
    let late = 0;
    w.hooks.onSend = () => (late = 16 * 60_000);
    expect(await w.run(surveyId, () => from(late))).toMatchObject({ told: 1, finished: true });
    expect(await held()).toBe(1);

    const other = await w.poll();
    w.hooks.onSend = undefined;
    await w.run(other);
    expect((await created.pool.query('SELECT 1 FROM idempotency_keys WHERE key = $1', [`survey.notice.run:${other}`])).rowCount).toBe(0);
  });

  describe('AC 5 — only polls a member can open', () => {
    it.each<[string, Partial<typeof schema.surveys.$inferInsert>, string]>([
      ['no approving trustee', { approvedByDisplay: null }, 'not-due'],
      ['for one state only', { audienceScope: 'state', audienceScopeValue: 'Bihar' }, 'not-due'],
      ['not open yet', { validFrom: from(HOUR) }, 'not-due'],
      ['ended', { validFrom: from(-DAY), validUntil: from(-HOUR) }, 'ended'],
      ['a draft', { status: 'draft', approvedByDisplay: null, publishedAt: null }, 'not-published'],
    ])('⛔ %s', async (_why, over, reason) => {
      const w = world(created);
      await w.member(['p1']);
      expect(await w.run(await w.poll(over))).toEqual({ notified: false, reason });
      expect(w.sent).toEqual([]);
      expect(await w.run(await w.poll())).toMatchObject({ told: 1 }); // the same Pariwar, a poll that is due
    });

    it('⭐ stopped while the notice goes out: not sent to the rest, and not finished', async () => {
      const w = world(created);
      await w.member(['p1']);
      await w.member(['p2']);
      const surveyId = await w.poll();
      w.hooks.onSend = () => w.stop(surveyId);
      expect(await w.run(surveyId)).toMatchObject({ told: 1, stopped: 'poll', finished: false });
      expect(w.sent).toHaveLength(1);
    });

    it('⭐ nor is one that ENDS while its notice is going out', async () => {
      const w = world(created);
      await w.member(['p1']);
      await w.member(['p2']);
      const surveyId = await w.poll({ validUntil: from(5 * 60_000) });
      let later = 0;
      w.hooks.onSend = () => (later = 5 * 60_000);
      expect(await w.run(surveyId, () => from(later))).toMatchObject({ told: 1, stopped: 'poll' });
      expect(w.sent).toHaveLength(1);
    });
  });

  describe('AC 7 — the language', () => {
    it.each<['hi' | 'en', string]>([
      ['hi', 'श'],
      ['en', 'T'],
    ])('⭐ each member gets their own; who never chose gets the Pariwar\'s (%s)', async (locale, title) => {
      const w = world(created);
      await w.passport(locale);
      await w.member(['chose-hi'], { preferredLocale: 'hi', preferredLocaleSetAt: new Date() });
      await w.member(['chose-en'], { preferredLocale: 'en', preferredLocaleSetAt: new Date() });
      await w.member(['never']);
      await w.run(await w.poll());
      expect(Object.fromEntries(w.sent.map((s) => [s.address, `${s.title}/${s.body}`]))).toEqual({
        'chose-hi': 'श/ब',
        'chose-en': 'T/B',
        never: title === 'T' ? 'T/B' : 'श/ब',
      });
      expect(w.alarms).toEqual([]);
    });

    it('⭐ Story 5.15 (AC 12) — the message a phone gets opens THIS poll', async () => {
      const w = world(created);
      await w.member(['p1']);
      const surveyId = await w.poll();
      await w.run(surveyId);
      expect(w.sent.map((s) => s.deepLink)).toEqual([`twt://p/${w.pariwarId}/polls/${surveyId}`]);
    });

    it('a Pariwar with no default language: a member\'s own choice holds, the rest get Hindi, and one alarm for the whole run', async () => {
      const w = world(created);
      await w.member(['p1']);
      await w.member(['p2']);
      await w.member(['chose-en'], { preferredLocale: 'en', preferredLocaleSetAt: new Date() });
      await w.run(await w.poll());
      expect(Object.fromEntries(w.sent.map((s) => [s.address, s.title]))).toEqual({ p1: 'श', p2: 'श', 'chose-en': 'T' });
      expect(w.alarms).toHaveLength(1);
    });
  });

  it('⭐ AC 8 — the channel settings cannot be loaded: nobody is marked, one alarm, not finished; the next run tells everyone', async () => {
    const w = world(created);
    await w.passport('hi');
    const members = [await w.member(['p1']), await w.member(['p2'])];
    const surveyId = await w.poll();
    w.hooks.settings = () => {
      throw new Error('Secret Manager');
    };
    expect(await w.run(surveyId)).toMatchObject({ told: 0, stopped: 'settings', finished: false });
    expect(await Promise.all(members.map((m) => w.mark(surveyId, m)))).toEqual([null, null]);
    expect(w.alarms).toHaveLength(1);
    let loads = 0;
    w.hooks.settings = () => (loads += 1);
    expect(await w.run(surveyId)).toMatchObject({ told: 2, finished: true });
    expect(loads).toBe(1); // once per run, ⛔ once per member
  });

  it('⭐ AC 9 — a member with a WhatsApp yes, Telegram and a mobile number gets one app notification and nothing else; the number is not read', async () => {
    const w = world(created);
    const [pariwarId, m] = [ids.pariwarId(w.pariwarId), await w.member(['p1'])];
    await created.db.insert(schema.pariwarWaConfig).values({ pariwarId, enabled: true });
    await created.db.insert(schema.pariwarTelegramConfig).values({ pariwarId, enabled: true });
    await created.pool.query(
      `INSERT INTO member_wa_opt_in (pariwar_id, member_id, state, verification_phrase, mobile_blind_index, matched_at) VALUES ($1, $2, 'ACTIVE', $3, $4, now())`,
      [pariwarId, m, `TWT-${randomUUID().slice(0, 8).toUpperCase()}`, 'a'.repeat(64)],
    );
    await created.pool.query(
      `INSERT INTO member_telegram_opt_in (pariwar_id, member_id, state, verification_code, chat_id, matched_at) VALUES ($1, $2, 'ACTIVE', $3, '555', now())`,
      [pariwarId, m, `TWT-${randomUUID().slice(0, 8).toUpperCase()}`],
    );
    const mobileCiphertext = await encryption.encryptMobile('+919999999999', enc);
    await withPariwarScope(created.pool, w.pariwarId, (db) =>
      db.insert(schema.memberIdentities).values({ memberId: ids.memberId(m), pariwarId, mobileCiphertext, mobileBlindIndex: randomUUID().replace(/-/g, '').repeat(2) }),
    );
    // The fixture is real: the other messages of the Trust would reach this member on all four ways.
    const all = await withPariwarScope(created.pool, w.pariwarId, (db) => resolveMemberDeliveryContext(db, enc, w.pariwarId, m, new Date()));
    expect([all.targets.push.length, all.targets.whatsapp?.channel, all.targets.sms?.channel, all.targets.telegram?.channel]).toEqual([1, 'whatsapp', 'sms', 'telegram']);

    const surveyId = await w.poll();
    // ⚠ The phone refuses it, so that a next way would be tried if there were one.
    w.answers.set('p1', 'unrecoverable_token:messaging/registration-token-not-registered');
    await w.run(surveyId);
    expect(w.sent.map((s) => s.channel)).toEqual(['push']);
    expect(w.hooks.decrypts).toBe(1); // the phone's registration
  });

  it('AC 3 — the list of refusals that prove nothing was sent, exact', () => {
    expect([...PUSH_NOT_SENT_CODES].sort()).toEqual([
      'app/invalid-credential',
      'messaging/authentication-error',
      'messaging/device-message-rate-exceeded',
      'messaging/message-rate-exceeded',
      'messaging/mismatched-credential',
      'messaging/server-unavailable',
      'messaging/third-party-auth-error',
      'push_not_provisioned', // Story 5.15: no key, so no request was made
    ]);
  });
});
