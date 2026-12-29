// Story 6.42 (Task 7) — the ANSWER TEXT's sweep and child against the live DB (AC1, AC3, AC5, AC7–AC11; `2026-12-28-699`, `2026-12-29-711`,
// `2026-12-29-712`). Own-committing, an INJECTED clock, a fake SMS gateway and a capturing queue. ⭐ ISOLATED: every test runs in a Pariwar of its OWN
// (`pariwarAllowlist`) — a held answer writes ⛔ row, so it stays due for every later sweep of a shared one. ⭐ REAL envelopes: the numbers and the KYC
// name are encrypted under the SAME fake-KMS deps the child decrypts with. WHICH events are answers and WHO is texted is the domain spec's
// (`answer-notice.spec.ts`, through the real writers); here a claim is refused by the projector + its live decision row.

import { randomUUID } from 'node:crypto';

import { SmsSendError, substituteDltValues, type Msg91PreflightResult, type SmsAppClient, type SmsGatewayMessage } from '@twt/channels';
import { bindScopedDb, claim, encryption, ids, member as memberDomain, nominee, schema } from '@twt/domain';
import type { JobEnvelope } from '@twt/queue';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildJobsEncryptionDeps } from '../src/deps.js';
import { ClaimCorrectionTransientError } from '../src/scheduler/claim-correction-reminders.js';
import type { ClaimDltSmsPreflight } from '../src/scheduler/claim-dlt-sms-send.js';
import {
  runAnswerNoticeChild,
  runAnswerNoticeSweep,
  type AnswerNoticeChildResult,
  type AnswerNoticePayload,
  type AnswerNoticeSweepResult,
  type ClaimAnswerNoticeDeps,
} from '../src/scheduler/claim-answer-notices.js';
import { CLAIM_ANSWER_SMS_TEMPLATES } from '../src/scheduler/claim-answer-sms-templates.js';
import { smsMemberName } from '../src/scheduler/sms-member-name.js';
import { captureLogs } from './_captured-logs.js';
import { cleanupClaims, encryptField, onOwnTx } from './_claim-correction-seed.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const HELPLINE = '1800123456';
const TEMPLATE_ID = '64b0c0ffee0123456789a642';
const NAME = 'Ramesh Kumar Sharma';
const FILER = '9876504444';
const NOMINEE = '9876505555';
const SMS_QUEUE = 'claim.answer.notice.sms';
const DAY = 86_400_000;
const enc = buildJobsEncryptionDeps('claim-answer-notice-live-pepper');

const EN = (name: string) => `There is an answer on the request for support for ${name}. Please open the app or call the helpline ${HELPLINE}.`;
const HI = (name: string) => `${name} के लिए किए गए सहायता के अनुरोध पर हमारा उत्तर आ गया है। कृपया ऐप खोलें या हेल्पलाइन ${HELPLINE} पर कॉल करें।`;

describe.skipIf(!hasDatabase)('Story 6.42 — the answer text (live DB, own-committing)', { timeout: 60_000 }, () => {
  let pool: pg.Pool;
  const claims: string[] = [];
  const members: string[] = [];

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 8, ssl: false, connectionTimeoutMillis: 5000 });
    pool.on('error', () => undefined);
  });
  afterAll(async () => {
    try {
      await pool.query('DELETE FROM member_kyc_profiles WHERE member_id = ANY($1::uuid[])', [members]);
      await cleanupClaims(pool, claims, members);
    } finally {
      await pool.end();
    }
  });

  interface World {
    readonly pid: string;
    readonly mid: string;
    readonly cid: string;
  }

  /** A claim refused by the District Admin, with its contact record: filed by the nominee (`by: 'nominee'`) or by somebody else. */
  async function refused(
    o: { pid?: string; reason?: string; kycName?: string | null; by?: 'other' | 'nominee' | 'nobody'; locale?: 'hi' | 'en'; mobile?: string } = {},
  ): Promise<World> {
    const pid = o.pid ?? randomUUID();
    const mid = ids.memberId(randomUUID());
    const cid = ids.claimId(randomUUID());
    members.push(mid);
    claims.push(cid);
    const pariwarId = ids.pariwarId(pid);
    await onOwnTx(pool, pid, async (client) => {
      const db = bindScopedDb(client);
      await db.insert(schema.members).values({ memberId: mid, pariwarId, state: 'active', stateEventVersion: 1 });
      if (o.kycName !== null) {
        await db.insert(schema.memberKycProfiles).values({
          memberId: mid, pariwarId, nameCiphertext: await encryption.encryptKycField(o.kycName ?? NAME, pid, enc),
          dobCiphertext: await encryption.encryptKycField('1950-01-01', pid, enc), verificationStrength: 'self_declared', source: 'manual',
        });
      }
      const row = {
        rank: 1 as const, splitPct: 100 as const, relationship: 'spouse', nameCiphertext: await encryptField('Nominee', pid, 'member_nominee', enc),
        mobileCiphertext: await encryptField(NOMINEE, pid, 'member_nominee', enc), addressCiphertext: null,
      };
      await nominee.replaceMemberNominees(db, { memberId: mid, pariwarId, nominees: [row] });
      const [version] = await nominee.appendMemberDeclarationVersions(db, {
        memberId: mid, pariwarId, plan: nominee.planDeclarationVersions(await nominee.getNomineeVersionHeads(db, pariwarId, mid), [1]), nominees: [row],
        recordedAt: new Date('2026-01-10T06:00:00.000Z'), eventVersion: null,
      }).then(() => nominee.listNomineeDeclarationVersions(db, pariwarId, mid));
      const emit = (from: string | null, to: string, eventType: string, extra: Record<string, unknown> = {}) =>
        claim.projectClaimState(client, {
          claimCaseId: cid, pariwarId, deceasedMemberId: mid, intakeChannels: ['member_app'], claimantActorId: null, eventType: eventType as never,
          payload: { from_state: from, to_state: to, trigger: 'test', actor: 'system', ...extra } as never, actorId: null,
        });
      await emit(null, 'intake_pending', 'claim.intake_initiated', { deceased_member_id: mid, intake_channel: 'member_app', claimant_actor_id: null });
      await emit('intake_pending', 'intake_converged', 'claim.intake_converged');
      await emit('intake_converged', 'documents_pending', 'claim.documents_received');
      await emit('documents_pending', 'verification_in_progress', 'claim.peer_mesh_pinged', { selected_member_ids: [randomUUID()], metric_id: 'district_cohort_v1', metric_version: 1 });
      await emit('verification_in_progress', 'verifier_review', 'claim.verifier_reviewing');
      await emit('verifier_review', 'denied', 'claim.verifier_denied', { actor: 'operator' });
      await client.query(
        `INSERT INTO claim_verifier_decisions (claim_case_id, pariwar_id, outcome, reason_code, rationale_ciphertext, actor_id, actor_display)
         VALUES ($1, $2, 'denied', $3, 'enc:v1:r', 'da', 'Anita (District Admin)')`,
        [cid, pid, o.reason ?? 'other'],
      );
      if (o.by === 'nobody') return;
      const [agreement] = await db
        .insert(schema.consentRecords)
        .values({
          subjectId: mid, pariwarId, consentType: 'claim_contact_agreement', consentArtifactRef: cid, grantedViaActor: 'member_self',
          consentPayload: { checkboxTextShown: 'fixture', locale: 'en' }, grantedAt: new Date(Date.now() - 60_000),
        })
        .returning({ consentId: schema.consentRecords.consentId });
      const block = o.by !== 'nominee';
      await db.insert(schema.claimContacts).values({
        claimCaseId: cid, pariwarId, deceasedMemberId: mid, claimantNomineeVersionId: block ? null : version!.versionId,
        claimantNameCiphertext: block ? await encryptField('Claimant', pid, 'claim_contact', enc) : null,
        claimantMobileCiphertext: block ? await encryptField(o.mobile ?? FILER, pid, 'claim_contact', enc) : null,
        claimantAddressCiphertext: block ? await encryptField('Address', pid, 'claim_contact', enc) : null,
        agreementConsentId: agreement!.consentId, contactLocale: o.locale ?? 'hi', recordedByActor: 'fixture', recordedVia: 'member_app',
      });
    });
    return { pid, mid, cid };
  }

  /** The family's review, won at step 1, through the REAL writers. */
  async function reviewWon(w: World): Promise<void> {
    const base = { claimCaseId: ids.claimId(w.cid), pariwarId: ids.pariwarId(w.pid) };
    await onOwnTx(pool, w.pid, (client) => claim.initiateAppeal(client, { ...base, initiatedByActor: randomUUID(), initiatedOnBehalf: true, actor: 'operator' }));
    await onOwnTx(pool, w.pid, (client) =>
      claim.reviewAppealStage1(client, {
        ...base, decision: 'reversed', dispositionCategory: 'reconsideration_on_merits', reviewerActorId: randomUUID(), reviewerDisplay: 'Another District Admin',
        rationaleCiphertext: claim.prepareAppealCiphertext('enc:v1:appeal'), actor: 'operator',
      }),
    );
  }

  interface Harness {
    deps: ClaimAnswerNoticeDeps;
    enqueued: { queue: string; data: JobEnvelope<AnswerNoticePayload> }[];
    sent: SmsGatewayMessage[];
    alarms: string[];
    /** `null` = unset; an Error = a Secret Manager fault. */
    config: Record<string, string | null | Error>;
    configured: { value: boolean };
    setNow: (d: Date) => void;
  }
  function harness(pid: string, o: { gateway?: (m: SmsGatewayMessage) => Promise<string>; preflight?: ClaimDltSmsPreflight } = {}): Harness {
    const h = { enqueued: [], sent: [], alarms: [], config: {}, configured: { value: true } } as unknown as Harness;
    let now = new Date();
    const smsAppClient: SmsAppClient = {
      isConfigured: () => h.configured.value,
      messaging: () => ({
        send: (m) => {
          h.sent.push(m);
          return (o.gateway ?? (() => Promise.resolve(`gw-${randomUUID()}`)))(m);
        },
      }),
    };
    h.setNow = (d) => (now = d);
    h.deps = {
      pool,
      encryption: enc,
      smsAppClient,
      resolveConfig: (key) => {
        const v = h.config[key];
        if (v instanceof Error) return Promise.reject(v);
        if (key in h.config) return Promise.resolve(v as string | null);
        if (key.startsWith('sms.dlt.template_id.claim_answer_notice.')) return Promise.resolve(TEMPLATE_ID);
        if (key === `sms.claim_correction.helpline_number.${pid}`) return Promise.resolve(HELPLINE);
        return Promise.resolve(null);
      },
      now: () => now,
      onAlarm: (m) => h.alarms.push(m),
      pariwarAllowlist: [pid],
      ...(o.preflight !== undefined ? { smsPreflight: o.preflight } : {}),
    };
    return h;
  }
  const boss = (h: Harness) =>
    ({
      send: (queue: string, data: object) => {
        h.enqueued.push({ queue, data: data as JobEnvelope<AnswerNoticePayload> });
        return Promise.resolve(randomUUID());
      },
    }) as unknown as Parameters<typeof runAnswerNoticeSweep>[1];
  /** Sweep, then run every enqueued child as a fresh job. */
  async function tick(h: Harness): Promise<{ swept: AnswerNoticeSweepResult; results: AnswerNoticeChildResult[] }> {
    h.enqueued.length = 0;
    const swept = await runAnswerNoticeSweep(h.deps, boss(h));
    const results: AnswerNoticeChildResult[] = [];
    for (const e of h.enqueued) results.push(await runAnswerNoticeChild(h.deps, e.data, randomUUID()));
    return { swept, results };
  }
  const rowsOf = async (cid: string) =>
    (
      await pool.query<{ notice_id: string; outcome: string; detail: string | null; first_detail: string | null; attempt_count: number; claimed_by_job: string | null; recipient_number_hash: string | null; provider_message_id: string | null }>(
        `SELECT notice_id, outcome, detail, first_detail, attempt_count, claimed_by_job, recipient_number_hash, provider_message_id
           FROM claim_answer_notices WHERE claim_case_id = $1 ORDER BY answer_event_version`,
        [cid],
      )
    ).rows;
  /** Every place a secret could leak, but the text itself. */
  const leaks = async (h: Harness, cid: string, logs = '') => JSON.stringify({ q: h.enqueued, a: h.alarms, r: await rowsOf(cid) }) + logs;

  it.each([
    ['hi', 'other', FILER, HI],
    ['en', 'nominee', NOMINEE, EN],
  ] as const)('⭐ a refused request (%s, filed by: %s) ⇒ ONE row, ONE text to its claimant, the Panel’s words; a second run ⇒ nothing; ⛔ a name or a number anywhere else', async (locale, by, mobile, words) => {
    const w = await refused({ locale, by });
    const h = harness(w.pid);
    const logs = captureLogs();
    let text = '';
    try {
      const { swept, results } = await tick(h);
      expect(swept).toMatchObject({ scanned: 1, enqueued: 1, suspicionSkipped: 0, heldForConfig: 0 });
      expect(results).toEqual([{ status: 'sent', outcome: 'accepted' }]);
      text = logs.text();
    } finally {
      logs.restore();
    }
    expect(h.enqueued[0]).toMatchObject({ queue: SMS_QUEUE, data: { pariwarId: w.pid, payload: { claimCaseId: w.cid } } });
    expect(Object.keys(h.enqueued[0]!.data.payload).sort()).toEqual(['answerEventVersion', 'claimCaseId']);
    expect(h.sent).toHaveLength(1);
    const [m] = h.sent;
    expect(m!.to.endsWith(mobile)).toBe(true);
    expect(m!.body).toBe(words(NAME));
    const template = CLAIM_ANSWER_SMS_TEMPLATES[locale];
    expect(m!.body).toBe(substituteDltValues(template.registeredText, template.slots, m!.values));
    const [row] = await rowsOf(w.cid);
    expect(row).toMatchObject({ outcome: 'accepted', detail: null, attempt_count: 1 });
    expect(m!.correlationId).toBe(`an${row!.notice_id.replace(/-/g, '')}`);
    expect(row!.provider_message_id).toMatch(/^gw-/);
    expect(row!.recipient_number_hash).toMatch(/.+/);
    expect(h.alarms).toEqual([]);
    for (const secret of [NAME, 'Ramesh', FILER, NOMINEE]) expect(await leaks(h, w.cid, text)).not.toContain(secret);
    expect((await tick(h)).swept).toMatchObject({ scanned: 0, enqueued: 0 });
    expect(h.sent).toHaveLength(1);
  });

  it('⭐ DL3 / `-699` Q2 A — refused and reviewed between two runs ⇒ TWO identical texts; a review answered after a run ⇒ one more', async () => {
    const two = await refused();
    await reviewWon(two);
    const h = harness(two.pid);
    await tick(h);
    expect(h.sent.map((m) => m.body)).toEqual([HI(NAME), HI(NAME)]);
    const later = await refused();
    const g = harness(later.pid);
    await tick(g);
    await reviewWon(later);
    await tick(g);
    expect(g.sent.map((m) => m.body)).toEqual([HI(NAME), HI(NAME)]);
    expect((await rowsOf(later.cid)).map((r) => r.outcome)).toEqual(['accepted', 'accepted']);
  });

  it('⭐ DL14 — a refusal on suspicion swept while the config is HELD ⇒ its skip row, ⛔ a child; the reason revised and the config set ⇒ still nothing', async () => {
    const w = await refused({ reason: 'post_death_nominee_change' });
    const plain = await refused({ pid: w.pid });
    const h = harness(w.pid);
    h.config['sms.dlt.template_id.claim_answer_notice.hi'] = null;
    const { swept } = await tick(h);
    expect(swept).toMatchObject({ scanned: 2, enqueued: 0, suspicionSkipped: 1, heldForConfig: 1 });
    expect(await rowsOf(w.cid)).toMatchObject([{ outcome: 'skipped_superseded', detail: 'skipped:suspicion_refusal' }]);
    expect(await rowsOf(plain.cid)).toEqual([]);
    await onOwnTx(pool, w.pid, async (client) => {
      const { rows } = await client.query<{ id: string }>(`UPDATE claim_verifier_decisions SET superseded_at = clock_timestamp() WHERE claim_case_id = $1 AND superseded_at IS NULL RETURNING decision_id AS id`, [w.cid]);
      await client.query(
        `INSERT INTO claim_verifier_decisions (claim_case_id, pariwar_id, outcome, reason_code, rationale_ciphertext, actor_id, actor_display, supersedes_decision_id)
         VALUES ($1, $2, 'denied', 'other', 'enc:v1:r', 'da', 'Anita (District Admin)', $3)`,
        [w.cid, w.pid, rows[0]!.id],
      );
    });
    delete h.config['sms.dlt.template_id.claim_answer_notice.hi'];
    const { swept: next } = await tick(h);
    expect(next).toMatchObject({ scanned: 1, enqueued: 1, suspicionSkipped: 0 });
    expect(h.enqueued.map((e) => e.data.payload.claimCaseId)).toEqual([plain.cid]);
    expect(await rowsOf(w.cid)).toHaveLength(1);
  });

  // ── the hold (AC10) ─────────────────────────────────────────────────────────────────────────────────────────

  const preflight = (verdict: () => Msg91PreflightResult): ClaimDltSmsPreflight => ({ memo: { get: () => Promise.resolve(verdict()) }, readsWithSendKey: true });
  const PASS: Msg91PreflightResult = { ok: true, notes: [] };

  /** Each cause of a hold, as what breaks the config; `null` = the pre-flight stub does it. */
  const HOLDS: readonly (readonly [string, ((h: Harness, pid: string) => void) | null])[] = [
    ['the Hindi template id is unset', (h) => void (h.config['sms.dlt.template_id.claim_answer_notice.hi'] = null)],
    ['the English template id is blank (the claim is Hindi)', (h) => void (h.config['sms.dlt.template_id.claim_answer_notice.en'] = '  ')],
    ['the Pariwar has no helpline number', (h, pid) => void (h.config[`sms.claim_correction.helpline_number.${pid}`] = null)],
    ['Secret Manager fails', (h, pid) => void (h.config[`sms.claim_correction.helpline_number.${pid}`] = new Error('boom'))],
    ['the gateway is not configured', (h) => void (h.configured.value = false)],
    ['a template fails its pre-flight', null],
  ];
  it.each(HOLDS)('⭐ HELD — %s: ⛔ child, ⛔ new row, a crashed row parked and ⛔ given up, ONE alarm; fixed ⇒ both are sent', async (_label, breakIt) => {
    const w = await refused();
    const crashed = await refused({ pid: w.pid });
    let broken = true;
    const h = harness(w.pid, breakIt === null ? { preflight: preflight(() => (broken ? { ok: false, transient: false, reason: 'content_mismatch' } : PASS)) } : {});
    breakIt?.(h, w.pid);
    const t0 = new Date(Date.now() - 6 * DAY);
    const [v] = (await pool.query<{ v: string }>(`SELECT event_version::text AS v FROM events_log WHERE stream_id = $1 AND event_type = 'claim.verifier_denied'`, [crashed.cid])).rows;
    await pool.query(
      `INSERT INTO claim_answer_notices (pariwar_id, claim_case_id, answer_event_version, outcome, claimed_at, claimed_by_job, aging_since) VALUES ($1, $2, $3, 'attempting', $4, 'dead', $5)`,
      [w.pid, crashed.cid, v!.v, t0, new Date(Date.now() - DAY)],
    );
    const { swept } = await tick(h);
    expect(swept).toMatchObject({ enqueued: 0, heldForConfig: 2, parkedForConfig: 1, finalisedStuck: 0 });
    expect(await rowsOf(w.cid)).toEqual([]);
    expect((await rowsOf(crashed.cid))[0]).toMatchObject({ outcome: 'attempting', claimed_by_job: 'sweep:held' });
    expect(h.sent).toEqual([]);
    expect(h.alarms.filter((a) => a.includes('answer text(s) HELD'))).toHaveLength(1);
    expect(h.alarms.filter((a) => a.includes('newly PARKED'))).toHaveLength(1);
    expect(JSON.stringify(h.alarms)).not.toContain(TEMPLATE_ID);
    // Ten days later, still held: the parked row is ⛔ given up.
    h.setNow(new Date(Date.now() + 10 * DAY));
    expect((await tick(h)).swept).toMatchObject({ parkedForConfig: 0, finalisedStuck: 0 });
    broken = false;
    h.config = {};
    h.configured.value = true;
    expect((await tick(h)).swept).toMatchObject({ enqueued: 2, heldForConfig: 0, finalisedStuck: 0 });
    expect(h.sent).toHaveLength(2);
    expect(await rowsOf(w.cid)).toMatchObject([{ outcome: 'accepted', attempt_count: 1 }]);
    expect(await rowsOf(crashed.cid)).toMatchObject([{ outcome: 'accepted', attempt_count: 2 }]);
  });

  it('the child asks the config again: it broke after the sweep ⇒ `held_config`, ⛔ row', async () => {
    const w = await refused();
    const h = harness(w.pid);
    await runAnswerNoticeSweep(h.deps, boss(h));
    h.config['sms.dlt.template_id.claim_answer_notice.en'] = null;
    expect(await runAnswerNoticeChild(h.deps, h.enqueued[0]!.data, 'job')).toEqual({ status: 'held_config', reason: 'config:dlt_template_id_missing:en' });
    expect(await rowsOf(w.cid)).toEqual([]);
    expect(h.sent).toEqual([]);
  });

  it('⭐ NOT held, still `attempting` after three IST days ⇒ given up (`error`) + ONE alarm', async () => {
    const w = await refused();
    const h = harness(w.pid, { gateway: () => Promise.reject(new SmsSendError('down', null, 503)) });
    await runAnswerNoticeSweep(h.deps, boss(h));
    await expect(runAnswerNoticeChild(h.deps, h.enqueued[0]!.data, 'job-1')).rejects.toBeInstanceOf(ClaimCorrectionTransientError);
    h.setNow(new Date(Date.now() + 4 * DAY));
    h.alarms.length = 0;
    expect(await runAnswerNoticeSweep(h.deps, boss(h))).toMatchObject({ finalisedStuck: 1, scanned: 0 });
    expect(await rowsOf(w.cid)).toMatchObject([{ outcome: 'error', detail: 'exhausted:attempting_three_days', first_detail: 'api_unavailable:http_503' }]);
    expect(h.alarms.filter((a) => a.includes('gave up') && a.includes(w.cid))).toHaveLength(1);
  });

  // ── the attempt (AC3) ───────────────────────────────────────────────────────────────────────────────────────

  it('⭐ a transient failure throws and keeps ONE row; the SAME job’s retry sends it (attempt 2, the first detail kept)', async () => {
    const w = await refused();
    let down = true;
    const h = harness(w.pid, { gateway: () => (down ? Promise.reject(new SmsSendError(`no answer from ${FILER}`, null, 503)) : Promise.resolve('gw-ok')) });
    await runAnswerNoticeSweep(h.deps, boss(h));
    const err = await runAnswerNoticeChild(h.deps, h.enqueued[0]!.data, 'job-1').then(
      () => null,
      (e: unknown) => e as Error,
    );
    expect(err).toBeInstanceOf(ClaimCorrectionTransientError);
    expect(err!.message).not.toContain(FILER);
    expect(await rowsOf(w.cid)).toMatchObject([{ outcome: 'attempting', detail: 'api_unavailable:http_503' }]);
    down = false;
    expect(await runAnswerNoticeChild(h.deps, h.enqueued[0]!.data, 'job-1')).toEqual({ status: 'sent', outcome: 'accepted' });
    expect(await rowsOf(w.cid)).toMatchObject([{ outcome: 'accepted', attempt_count: 2, first_detail: 'api_unavailable:http_503' }]);
  });

  it('⭐ five children of ONE answer at once ⇒ ONE row and ONE text', async () => {
    const w = await refused();
    const h = harness(w.pid);
    await runAnswerNoticeSweep(h.deps, boss(h));
    const results = await Promise.all(Array.from({ length: 5 }, (_, i) => runAnswerNoticeChild(h.deps, h.enqueued[0]!.data, `job-${String(i)}`)));
    expect(results.filter((r) => r.status === 'sent')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'skipped')).toHaveLength(4);
    expect(h.sent).toHaveLength(1);
    expect(await rowsOf(w.cid)).toHaveLength(1);
  });

  it('⭐ AC4 — a crashed attempt whose agreement was since taken back ⇒ `error` + a "may have gone" alarm, ⛔ sent', async () => {
    const w = await refused();
    const h = harness(w.pid, { gateway: () => Promise.reject(new SmsSendError('down', null, 503)) });
    await runAnswerNoticeSweep(h.deps, boss(h));
    await runAnswerNoticeChild(h.deps, h.enqueued[0]!.data, 'job-1').catch(() => undefined);
    await pool.query(`UPDATE consent_records SET revoked_at = now() WHERE consent_id = (SELECT agreement_consent_id FROM claim_contacts WHERE claim_case_id = $1)`, [w.cid]);
    h.setNow(new Date(Date.now() + DAY));
    h.sent.length = 0;
    await tick(h);
    expect(h.sent).toEqual([]);
    expect(await rowsOf(w.cid)).toMatchObject([{ outcome: 'error', detail: 'exhausted:recheck_agreement_not_live' }]);
    expect(h.alarms.filter((a) => a.includes('may have gone') && a.includes(w.cid))).toHaveLength(1);
  });

  // ── who and what (AC5, AC8) ─────────────────────────────────────────────────────────────────────────────────

  it.each([
    ['no contact record', { by: 'nobody' }, 'no_target:no_contact_record'],
    ['a number that cannot be texted', { mobile: '12345' }, 'no_target:no_sendable_number'],
    ['no name on record', { kycName: null }, 'name:none'],
    ['an erased name', { kycName: memberDomain.ANONYMIZED_SENTINEL }, 'name:erased'],
  ] as const)('⭐ %s ⇒ `no_target`, ONE alarm, ⛔ text, and the next run leaves it', async (_label, opts, detail) => {
    const w = await refused(opts);
    const h = harness(w.pid);
    expect((await tick(h)).results).toEqual([{ status: 'no_target', reason: detail }]);
    expect(await rowsOf(w.cid)).toMatchObject([{ outcome: 'no_target', detail }]);
    expect(h.alarms.filter((a) => a.includes(w.cid) && a.includes(detail))).toHaveLength(1);
    expect(h.sent).toEqual([]);
    expect((await tick(h)).swept).toMatchObject({ scanned: 0 });
  });

  it('⭐ AC8 — a name of 60 goes WHOLE across the two boxes; a longer one shortened; one that cannot fit ⇒ refused before any send + an alarm', async () => {
    const whole = 'Ramesh Kumar Venkatanarayana Subramaniam Ramachandran Iyerss'; // 60
    expect([...whole]).toHaveLength(60);
    const long = `Shri ${whole} Sharma`;
    const short = smsMemberName(long);
    if (short.kind !== 'shortened') throw new Error('fixture');
    for (const [name, printed] of [
      [whole, whole],
      [long, short.name],
    ] as const) {
      const w = await refused({ kycName: name, locale: 'en' });
      const h = harness(w.pid);
      await tick(h);
      expect(h.sent.map((m) => m.body)).toEqual([EN(printed)]);
      expect(await leaks(h, w.cid)).not.toContain('Venkatanarayana');
    }
    const never = 'X'.repeat(75);
    const w = await refused({ kycName: never });
    const h = harness(w.pid);
    expect((await tick(h)).results).toEqual([{ status: 'sent', outcome: 'error' }]);
    expect(h.sent).toEqual([]);
    expect(await rowsOf(w.cid)).toMatchObject([{ outcome: 'error', detail: 'dlt_template_not_approved:value_too_long' }]);
    expect(h.alarms.filter((a) => a.includes('value_too_long'))).toHaveLength(1);
    expect(await leaks(h, w.cid)).not.toContain('XXXX');
  });

  it('a gateway refusal that quotes the number ⇒ ⛔ the number in the row or an alarm; a helpline that is ⛔ a callback number ⇒ sent, ONE warning', async () => {
    const w = await refused();
    const h = harness(w.pid, { gateway: () => Promise.reject(new SmsSendError(`bad ${FILER}`, null, 400, { errorClass: 'invalid_number', code: `91${FILER}` })) });
    await tick(h);
    expect(await rowsOf(w.cid)).toMatchObject([{ outcome: 'rejected_invalid_number', detail: 'invalid_number:unknown' }]);
    expect(await leaks(h, w.cid)).not.toContain(FILER);
    const other = await refused();
    const g = harness(other.pid);
    g.config[`sms.claim_correction.helpline_number.${other.pid}`] = '+911800123456';
    await tick(g);
    expect(g.sent).toHaveLength(1);
    expect(g.alarms.filter((a) => a.includes('not a callback number'))).toHaveLength(1);
  });

  it('the test-only allowlist: EMPTY ⇒ refused; two Pariwars never see each other', async () => {
    const w = await refused();
    const h = harness(w.pid);
    expect(await runAnswerNoticeSweep({ ...h.deps, pariwarAllowlist: [] }, boss(h))).toMatchObject({ scanned: 0 });
    expect(h.alarms.some((a) => a.includes('REFUSED'))).toBe(true);
    const elsewhere = harness(randomUUID());
    expect((await tick(elsewhere)).swept).toMatchObject({ scanned: 0 });
  });
});
