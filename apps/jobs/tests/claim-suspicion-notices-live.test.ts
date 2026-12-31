// The SUSPICION NOTICES — the sweep and the child against the live DB (Story 6.24b, Task 5.4; AC7b; `2026-10-07-292` RF11 /
// RF12, `2026-10-07-293` item 1 B, `2026-10-08-295` RB3, RB5, RB10, RB12, RB13, RB15, RB18). Own-committing (the sweep
// reads COMMITTED rows across tenants), an INJECTED clock, a fake SMS gateway and a capturing queue. ⭐ ISOLATED: every
// sweep runs with `pariwarAllowlist` = this suite's own random Pariwars — and every test that asserts a HELD alarm runs in
// a Pariwar of its OWN (`isolated()`): a held claim writes ⛔ row, so it stays due for every later sweep of a shared
// Pariwar, and the alarm samples only five ids. ⭐ REAL envelopes: the nominee / claimant mobiles
// and the deceased's KYC name are encrypted under the SAME fake-KMS deps the child decrypts with. Assertions key on OUR
// claim ids (membership, ⛔ never counts of the shared tables).
// ⭐ Story 6.29 (`2026-10-10-302` RN2–RN5, RN10): each hold kind PARKS a crash-left row of its (purpose, Pariwar) — ⛔ given up
// however old — while an UN-held scope's row is given up in the SAME runs; once the hold clears the child re-claims and sends; every
// gateway class finalises with a BUILT detail (⛔ a raw code — a phone number — in the row, an alarm or a thrown error).
//
// The world of one death: v1 — nominee A (…1111), declared BEFORE the death; v2 — nominee B (…2222), declared AFTER it.
// A refused claim's determination (a raw row — a NULL `death_certificate_review_id` is trusted as effective, RF9) marks
// v1 `stands` / v2 `discarded`; the refusal is `-239` (the projector + its live decision row).

import { randomUUID } from 'node:crypto';

import {
  createMsg91PreflightMemo,
  SmsSendError,
  substituteDltValues,
  type Msg91PreflightEntry,
  type Msg91PreflightResult,
  type SmsAppClient,
  type SmsGatewayMessage,
} from '@twt/channels';
import { bindScopedDb, claim, encryption, ids, nominee, schema } from '@twt/domain';
import type { JobEnvelope } from '@twt/queue';
import pg from 'pg';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { buildJobsEncryptionDeps } from '../src/deps.js';
import { ClaimCorrectionTransientError } from '../src/scheduler/claim-correction-reminders.js';
import type { ClaimDltSmsPreflight } from '../src/scheduler/claim-dlt-sms-send.js';
import {
  SUSPICION_NOTICE_SWEEP_PURPOSES,
  runSuspicionNoticeChild,
  runSuspicionNoticeSweep,
  type ClaimSuspicionNoticeDeps,
  type SuspicionNoticePayload,
} from '../src/scheduler/claim-suspicion-notices.js';
import { smsMemberName } from '../src/scheduler/sms-member-name.js';
import { SUSPICION_NOTICE_SMS_TEMPLATES, formatAppealUntil, renderSuspicionNoticeSms } from '../src/scheduler/suspicion-notice-sms-templates.js';
import { cleanupClaims, encryptField, onOwnTx } from './_claim-correction-seed.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const PARIWAR = randomUUID();
/** A second Pariwar whose name mode is `shielded_name` (`-181`). */
const SHIELDED = randomUUID();
const HELPLINE = '1800123456'; // Story 6.34 — a digits-only callback number (`-322` C1); `+91…` is the warning leg's
const NAME = 'Ramesh Kumar Sharma';
const A = '9876501111';
const B = '9876502222';
const CLAIMANT = '9876503333';
const enc = buildJobsEncryptionDeps('claim-suspicion-notice-live-pepper');
const DAY = 86_400_000;
const BEFORE_DEATH = new Date('2026-01-10T06:00:00.000Z');
const AFTER_DEATH = new Date('2026-06-01T06:00:00.000Z');
const SMS_QUEUE = 'claim.suspicion.notice.sms';
const DA = 'd2d2d2d2-0000-4000-8000-0000000000da';

type Purpose = SuspicionNoticePayload['purpose'];

/**
 * ⭐ AC5 (ii) — the "values rebuild the body" oracle runs INSIDE the fake `send`, where the core would catch an assertion's throw
 * as an ordinary provider error (review round 2 P14) — so a miss is RECORDED there and asserted after every test, ⛔ thrown.
 */
const oracleMisses: string[] = [];
afterEach(() => {
  const misses = oracleMisses.splice(0);
  expect(misses, 'the named values rebuild the body').toEqual([]);
});

describe.skipIf(!hasDatabase)('Story 6.24b — the suspicion notices (live DB, own-committing)', { timeout: 60000 }, () => {
  let pool: pg.Pool;
  const claims: string[] = [];
  const members: string[] = [];

  beforeAll(async () => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 8, ssl: false, connectionTimeoutMillis: 5000 });
    pool.on('error', (err) => console.error('[claim-suspicion-notices-live] idle client error:', err.message));
    await pool.query(`INSERT INTO pariwar_public_name_presentation (pariwar_id, mode) VALUES ($1, 'shielded_name')`, [SHIELDED]);
  });
  afterAll(async () => {
    try {
      // ⚠ BEFORE `cleanupClaims` — it deletes members with FK triggers off (replica role), which would orphan these.
      await pool.query('DELETE FROM member_kyc_profiles WHERE member_id = ANY($1::uuid[])', [members]);
      await pool.query('DELETE FROM pariwar_public_name_presentation WHERE pariwar_id = $1', [SHIELDED]);
      await cleanupClaims(pool, claims, members);
    } finally {
      await pool.end();
    }
  });

  // ── the world ───────────────────────────────────────────────────────────────────────────────────────────────

  interface Death {
    readonly pariwarId: string;
    readonly mid: string;
    readonly v1: string;
    readonly v2: string;
  }

  /** The deceased: a member row, the KYC name (REAL envelope), v1 (pre-death, A) and v2 (post-death, B). */
  async function seedDeath(opts: { pariwarId?: string; kycName?: string | null } = {}): Promise<Death> {
    const pariwarId = opts.pariwarId ?? PARIWAR;
    const mid = ids.memberId(randomUUID());
    const pid = ids.pariwarId(pariwarId);
    members.push(mid);
    const v = await onOwnTx(pool, pariwarId, async (client) => {
      const db = bindScopedDb(client);
      await db.insert(schema.members).values({ memberId: mid, pariwarId: pid, state: 'active', stateEventVersion: 1 }).onConflictDoNothing();
      if (opts.kycName !== null) {
        await db.insert(schema.memberKycProfiles).values({
          memberId: mid,
          pariwarId: pid,
          nameCiphertext: await encryption.encryptKycField(opts.kycName ?? NAME, pariwarId, enc),
          dobCiphertext: await encryption.encryptKycField('1950-01-01', pariwarId, enc),
          verificationStrength: 'self_declared',
          source: 'manual',
        });
      }
      for (const [mobile, at] of [
        [A, BEFORE_DEATH],
        [B, AFTER_DEATH],
      ] as const) {
        const row = {
          rank: 1 as const,
          splitPct: 100 as const,
          relationship: 'spouse',
          nameCiphertext: await encryptField('Nominee', pariwarId, 'member_nominee', enc),
          mobileCiphertext: await encryptField(mobile, pariwarId, 'member_nominee', enc),
          addressCiphertext: null,
        };
        await nominee.replaceMemberNominees(db, { memberId: mid, pariwarId: pid, nominees: [row] });
        await nominee.appendMemberDeclarationVersions(db, {
          memberId: mid,
          pariwarId: pid,
          plan: nominee.planDeclarationVersions(await nominee.getNomineeVersionHeads(db, pid, mid), [1]),
          nominees: [row],
          recordedAt: at,
          eventVersion: null,
        });
      }
      return nominee.listNomineeDeclarationVersions(db, pid, mid);
    });
    return { pariwarId, mid, v1: v.find((x) => x.effectiveAt.getTime() === BEFORE_DEATH.getTime())!.versionId, v2: v.find((x) => x.effectiveAt.getTime() === AFTER_DEATH.getTime())!.versionId };
  }

  /** A claim of the death driven (events) to `documents_pending` or `verifier_review`. */
  async function claimOf(d: Death, to: 'documents_pending' | 'verifier_review'): Promise<string> {
    const cid = ids.claimId(randomUUID());
    claims.push(cid);
    await onOwnTx(pool, d.pariwarId, async (client) => {
      const emit = (from: string | null, next: string, eventType: string, extra: Record<string, unknown> = {}) =>
        claim.projectClaimState(client, {
          claimCaseId: cid,
          pariwarId: ids.pariwarId(d.pariwarId),
          deceasedMemberId: ids.memberId(d.mid),
          intakeChannels: ['member_app'],
          claimantActorId: null,
          eventType: eventType as never,
          payload: { from_state: from, to_state: next, trigger: 'test', actor: 'system', ...extra } as never,
          actorId: null,
        });
      await emit(null, 'intake_pending', 'claim.intake_initiated', { deceased_member_id: d.mid, intake_channel: 'member_app', claimant_actor_id: null });
      await emit('intake_pending', 'intake_converged', 'claim.intake_converged');
      await emit('intake_converged', 'documents_pending', 'claim.documents_received');
      if (to === 'verifier_review') {
        await emit('documents_pending', 'verification_in_progress', 'claim.peer_mesh_pinged', {
          selected_member_ids: [randomUUID()], metric_id: 'district_cohort_v1', metric_version: 1,
        });
        await emit('verification_in_progress', 'verifier_review', 'claim.verifier_reviewing');
      }
    });
    return cid;
  }

  /** A determination of `cid` (a raw row — 0119-era, trusted as effective): `marks` default v1 stands / v2 discarded. */
  async function determine(d: Death, cid: string, marks?: Record<string, 'stands' | 'discarded'>): Promise<void> {
    await onOwnTx(pool, d.pariwarId, async (client) => {
      await client.query(`UPDATE nominee_determinations SET superseded_at = now(), superseded_reason = 'redetermined' WHERE claim_case_id = $1 AND superseded_at IS NULL`, [cid]);
      const { rows } = await client.query<{ determination_id: string }>(
        `INSERT INTO nominee_determinations (claim_case_id, pariwar_id, deceased_member_id, certificate_date_ciphertext, note_ciphertext, decided_by_actor_id, decided_by_display)
         VALUES ($1, $2, $3, 'enc:v1:certificate-date', 'enc:v1:note', 'da', 'Anita (District Admin)') RETURNING determination_id`,
        [cid, d.pariwarId, d.mid],
      );
      for (const [versionId, mark] of Object.entries(marks ?? { [d.v1]: 'stands', [d.v2]: 'discarded' })) {
        await client.query(`INSERT INTO nominee_determination_items (determination_id, version_id, pariwar_id, mark) VALUES ($1, $2, $3, $4)`, [rows[0]!.determination_id, versionId, d.pariwarId, mark]);
      }
    });
  }

  /** Refuse `cid` (in `verifier_review`) — `-239` unless `reason` — the projector + its LIVE decision row. */
  async function refuse(d: Death, cid: string, opts: { reason?: string; decidedAt?: Date } = {}): Promise<void> {
    await onOwnTx(pool, d.pariwarId, async (client) => {
      await claim.projectClaimState(client, {
        claimCaseId: ids.claimId(cid), pariwarId: ids.pariwarId(d.pariwarId), deceasedMemberId: ids.memberId(d.mid),
        intakeChannels: ['member_app'], claimantActorId: null, eventType: 'claim.verifier_denied',
        payload: { from_state: 'verifier_review', to_state: 'denied', trigger: 'test', actor: 'operator' } as never, actorId: DA,
      });
      await client.query(
        `INSERT INTO claim_verifier_decisions (claim_case_id, pariwar_id, outcome, reason_code, rationale_ciphertext, actor_id, actor_display, decided_at)
         VALUES ($1, $2, 'denied', $3, 'enc:v1:r', 'da', 'Anita (District Admin)', $4)`,
        [cid, d.pariwarId, opts.reason ?? 'post_death_nominee_change', opts.decidedAt ?? new Date()],
      );
    });
  }

  /** S: a claim of the death, determined (v1 stands / v2 discarded) and refused `-239`. */
  async function refusedS(d: Death, opts: { decidedAt?: Date; determined?: boolean } = {}): Promise<string> {
    const s = await claimOf(d, 'verifier_review');
    if (opts.determined !== false) await determine(d, s);
    await refuse(d, s, { decidedAt: opts.decidedAt });
    return s;
  }

  async function reviseOff(d: Death, cid: string, reason = 'other'): Promise<void> {
    await onOwnTx(pool, d.pariwarId, async (client) => {
      const { rows } = await client.query<{ decision_id: string }>(
        `UPDATE claim_verifier_decisions SET superseded_at = clock_timestamp() WHERE claim_case_id = $1 AND superseded_at IS NULL RETURNING decision_id`,
        [cid],
      );
      await client.query(
        `INSERT INTO claim_verifier_decisions (claim_case_id, pariwar_id, outcome, reason_code, rationale_ciphertext, actor_id, actor_display, supersedes_decision_id)
         VALUES ($1, $2, 'denied', $3, 'enc:v1:r', 'da', 'Anita (District Admin)', $4)`,
        [cid, d.pariwarId, reason, rows[0]!.decision_id],
      );
    });
  }

  async function openAppeal(d: Death, cid: string): Promise<void> {
    await onOwnTx(pool, d.pariwarId, (client) =>
      claim.initiateAppeal(client, { claimCaseId: ids.claimId(cid), pariwarId: ids.pariwarId(d.pariwarId), initiatedByActor: randomUUID(), initiatedOnBehalf: true, actor: 'operator' }),
    );
  }

  /** Allow S's appeal at stage 1 (the REAL writers) — RF6 closes the death's other closable claims. */
  async function allowAppeal(d: Death, cid: string): Promise<void> {
    await openAppeal(d, cid);
    await onOwnTx(pool, d.pariwarId, (client) =>
      claim.reviewAppealStage1(client, {
        claimCaseId: ids.claimId(cid), pariwarId: ids.pariwarId(d.pariwarId), decision: 'reversed', dispositionCategory: 'reconsideration_on_merits',
        reviewerActorId: randomUUID(), reviewerDisplay: 'Another District Admin', rationaleCiphertext: claim.prepareAppealCiphertext('enc:v1:appeal'), actor: 'operator',
      }),
    );
  }

  /** A contact record — a nominee-claimant linked to `linked`, or the claimant block (a REAL claimant mobile). */
  async function contact(d: Death, cid: string, opts: { linked?: string | null; locale?: 'hi' | 'en' } = {}): Promise<void> {
    const linked = opts.linked ?? null;
    await onOwnTx(pool, d.pariwarId, async (client) => {
      const db = bindScopedDb(client);
      const [agreement] = await db
        .insert(schema.consentRecords)
        .values({
          subjectId: ids.memberId(d.mid), pariwarId: ids.pariwarId(d.pariwarId), consentType: 'claim_contact_agreement', consentArtifactRef: cid,
          grantedViaActor: 'member_self', consentPayload: { checkboxTextShown: 'fixture', locale: 'en' }, grantedAt: new Date(Date.now() - 60_000),
        })
        .returning({ consentId: schema.consentRecords.consentId });
      await db.insert(schema.claimContacts).values({
        claimCaseId: ids.claimId(cid), pariwarId: ids.pariwarId(d.pariwarId), deceasedMemberId: ids.memberId(d.mid),
        claimantNomineeVersionId: linked as never,
        claimantNameCiphertext: linked === null ? await encryptField('Claimant', d.pariwarId, 'claim_contact', enc) : null,
        claimantMobileCiphertext: linked === null ? await encryptField(CLAIMANT, d.pariwarId, 'claim_contact', enc) : null,
        claimantAddressCiphertext: linked === null ? await encryptField('Address', d.pariwarId, 'claim_contact', enc) : null,
        agreementConsentId: agreement!.consentId, contactLocale: opts.locale ?? 'hi', recordedByActor: 'fixture', recordedVia: 'member_app',
      });
    });
  }

  // ── the harness ─────────────────────────────────────────────────────────────────────────────────────────────

  interface Harness {
    deps: ClaimSuspicionNoticeDeps;
    enqueued: { queue: string; data: JobEnvelope<SuspicionNoticePayload> }[];
    sent: SmsGatewayMessage[];
    alarms: string[];
    config: Record<string, string | null>;
    setNow: (d: Date) => void;
    configured: { value: boolean };
  }
  /** A fresh Pariwar of the test's OWN — its sweeps see ⛔ other test's held claims. */
  const isolated = (): string => randomUUID();

  function harness(o: { gateway?: (m: SmsGatewayMessage) => Promise<string>; config?: Record<string, string | null>; resolveConfig?: (key: string) => Promise<string | null>; allow?: readonly string[]; preflight?: ClaimDltSmsPreflight } = {}): Harness {
    const enqueued: Harness['enqueued'] = [];
    const sent: SmsGatewayMessage[] = [];
    const alarms: string[] = [];
    const config: Record<string, string | null> = { ...(o.config ?? {}) };
    const configured = { value: true };
    let now = new Date();
    const smsAppClient: SmsAppClient = {
      isConfigured: () => configured.value,
      messaging: () => ({
        send: (m) => {
          sent.push(m);
          // ⭐ Story 6.37 AC5 (ii) — every send's named values rebuild its body through one of the six registered texts.
          const rebuilt = Object.values(SUSPICION_NOTICE_SMS_TEMPLATES)
            .flatMap((byLocale) => Object.values(byLocale))
            // Story 6.37e rework: every message now has THREE slots — match by slot NAMES too (`substituteDltValues` throws on a
            // name mismatch, which would surface as the core's `unknown:unknown`).
            .some(
              (e) =>
                e.slots.length === m.values.length &&
                e.slots.every((slot, i) => slot.name === m.values[i]?.name) &&
                m.body === substituteDltValues(e.registeredText, e.slots, m.values),
            );
          if (!rebuilt) oracleMisses.push(m.body); // recorded, ⛔ thrown into the core's catch (P14)
          return (o.gateway ?? (() => Promise.resolve(`gw-${randomUUID()}`)))(m);
        },
      }),
    };
    const deps: ClaimSuspicionNoticeDeps = {
      pool,
      encryption: enc,
      smsAppClient,
      resolveConfig:
        o.resolveConfig ??
        (async (key) => {
          if (key in config) return config[key]!;
          if (key.startsWith('sms.dlt.template_id.suspicion_notice.')) return '64b0c0ffee0123456789a051';
          if (key.startsWith('sms.claim_correction.helpline_number.')) return HELPLINE;
          return null;
        }),
      now: () => now,
      onAlarm: (m) => alarms.push(m),
      pariwarAllowlist: [...(o.allow ?? [PARIWAR, SHIELDED])],
      ...(o.preflight !== undefined ? { smsPreflight: o.preflight } : {}),
    };
    return { deps, enqueued, sent, alarms, config, configured, setNow: (d) => (now = d) };
  }
  const boss = (h: Harness) =>
    ({
      send: (queue: string, data: object) => {
        h.enqueued.push({ queue, data: data as JobEnvelope<SuspicionNoticePayload> });
        return Promise.resolve(randomUUID());
      },
    }) as unknown as Parameters<typeof runSuspicionNoticeSweep>[1];
  const childrenFor = (h: Harness, cid: string, purpose?: Purpose) =>
    h.enqueued.filter((e) => e.queue === SMS_QUEUE && e.data.payload.claimCaseId === cid && (purpose === undefined || e.data.payload.purpose === purpose));
  /** Sweep, then run every enqueued child of OUR claims (each a fresh job). Returns the child results. */
  async function tick(h: Harness, mine: readonly string[]) {
    h.enqueued.length = 0;
    await runSuspicionNoticeSweep(h.deps, boss(h));
    const out = [];
    for (const e of h.enqueued.filter((x) => mine.includes(x.data.payload.claimCaseId))) {
      out.push({ payload: e.data.payload, result: await runSuspicionNoticeChild(h.deps, e.data, randomUUID()) });
    }
    return out;
  }
  async function rowsOf(cid: string) {
    const { rows } = await pool.query<{ purpose: string; outcome: string; detail: string | null; recipient_version_id: string | null; recipient_number_hash: string | null; attempt_count: number; first_detail: string | null }>(
      `SELECT purpose, outcome, detail, recipient_version_id, recipient_number_hash, attempt_count, first_detail FROM claim_suspicion_notices WHERE claim_case_id = $1 ORDER BY purpose`,
      [cid],
    );
    return rows;
  }
  const textsTo = (h: Harness, mobile: string) => h.sent.filter((m) => m.to.endsWith(mobile));

  // ── (a) FQ7 B — the nominee in place at the death ────────────────────────────────────────────────────────────

  it('⭐ Story 6.34 (`-322` C1) — a helpline that is ⛔ a callback number: every notice is SENT exactly as today, ONE warning per send THAT PRINTS THE NUMBER, ⛔ held', async () => {
    // Story 6.37e rework (`2026-10-22-380` decision 6): the appeal-date text (`-379` Q2 A) carries ⛔ number ⇒ ⛔ warning for it. It is
    // sent here too (a contact, ⛔ an appeal filed), so a warning left unconditional turns this leg RED.
    const d = await seedDeath();
    const s = await refusedS(d);
    await contact(d, s, { linked: null });
    const h = harness({ config: { [`sms.claim_correction.helpline_number.${PARIWAR}`]: '+911800123456' } });
    await tick(h, [s]);
    const a = h.sent.filter((m) => m.body.includes('अनुरोध आगे नहीं बढ़ सका') && m.to.endsWith(A));
    expect(a).toHaveLength(1);
    expect(a[0]!.body).toBe(`${NAME} के लिए किया गया सहायता का एक अनुरोध आगे नहीं बढ़ सका। कृपया हेल्पलाइन +911800123456 पर कॉल करें।`); // ⛔ normalised
    const appeal = textsTo(h, CLAIMANT);
    expect(appeal).toHaveLength(1);
    expect(appeal[0]!.body).not.toContain('+911800123456');
    expect((await rowsOf(s)).find((r) => r.purpose === 'refusal_appeal_notice')).toMatchObject({ outcome: 'accepted' });
    const warnings = h.alarms.filter((x) => x.includes('not a callback number'));
    expect(warnings).toHaveLength(h.sent.filter((m) => m.values.some((v) => v.name === 'helpline')).length); // one per send that prints it
    expect(warnings.filter((x) => x.includes('suspicion notice (suspicion_refusal)'))).toHaveLength(1);
    expect(warnings.filter((x) => x.includes('suspicion notice (refusal_appeal_notice)'))).toEqual([]);
    for (const w of warnings) {
      expect(w).toContain(PARIWAR);
      expect(w).not.toContain('+911800123456'); // ⛔ the number itself
    }
    expect((await rowsOf(s)).find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome: 'accepted', detail: null, attempt_count: 1 });
    // AC6 (rework review R2) — the name and each box only in the texts: ⛔ a payload, an alarm or a row (built after the last tick).
    const out = smsMemberName(NAME);
    if (out.kind === 'too_long') throw new Error('fixture does not fit');
    const blob = JSON.stringify({ enqueued: h.enqueued, alarms: h.alarms, rows: await rowsOf(s) });
    for (const token of [NAME, 'Ramesh', ...out.boxes]) expect(blob).not.toContain(token);
  });

  it('⭐ (a) ONE row + ONE text to A (…1111), Hindi, the FULL name, the helpline; a second run sends ⛔ nothing; ⛔ plaintext anywhere', async () => {
    const d = await seedDeath();
    const s = await refusedS(d);
    const h = harness();
    await tick(h, [s]);
    const a = h.sent.filter((m) => m.body.includes('अनुरोध आगे नहीं बढ़ सका') && m.to.endsWith(A));
    expect(a).toHaveLength(1);
    expect(a[0]!.body).toBe(`${NAME} के लिए किया गया सहायता का एक अनुरोध आगे नहीं बढ़ सका। कृपया हेल्पलाइन ${HELPLINE} पर कॉल करें।`);
    expect(textsTo(h, B)).toEqual([]);
    const rows = await rowsOf(s);
    expect(rows.find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome: 'accepted', recipient_version_id: d.v1, attempt_count: 1 });
    expect(rows.find((r) => r.purpose === 'suspicion_refusal')!.recipient_number_hash).toMatch(/.+/);
    // ⛔ plaintext — the queue payloads, the alarms and the rows.
    const blob = JSON.stringify({ enqueued: h.enqueued, alarms: h.alarms, rows });
    for (const secret of [A, B, CLAIMANT, NAME, 'Ramesh']) expect(blob).not.toContain(secret);
    // A second run: ⛔ text.
    const before = h.sent.length;
    await tick(h, [s]);
    expect(h.sent.length).toBe(before);
  });

  it('⭐ 6.37b DR3 / AC1 — the suspicion notice carries CRQID `sn` + its OWN notice row id', async () => {
    const d = await seedDeath();
    const s = await refusedS(d);
    const h = harness();
    await tick(h, [s]);
    const { rows } = await pool.query<{ notice_id: string; outcome: string }>(
      'SELECT notice_id, outcome FROM claim_suspicion_notices WHERE claim_case_id = $1',
      [s],
    );
    // Every text sent is one ACCEPTED row (a `no_target` row sends nothing).
    const sentRows = rows.filter((r) => r.outcome === 'accepted');
    expect(sentRows.length).toBeGreaterThan(0);
    expect(h.sent.map((m) => m.correlationId).sort()).toEqual(sentRows.map((r) => `sn${r.notice_id.replace(/-/g, '')}`).sort());
  });

  it('⭐ (a) the SHIELDED name mode (`-181`) — "Ramesh S."', async () => {
    const d = await seedDeath({ pariwarId: SHIELDED });
    const s = await refusedS(d);
    const h = harness();
    await tick(h, [s]);
    expect(textsTo(h, A).some((m) => m.body.startsWith('Ramesh S. के लिए'))).toBe(true);
    expect(h.sent.some((m) => m.body.includes('Kumar'))).toBe(false);
  });

  it('(a) a refusal revised away AFTER the sweep enqueued but BEFORE the child ⇒ ⛔ text, ⛔ row (a FRESH claim)', async () => {
    const d = await seedDeath();
    const s = await refusedS(d);
    const h = harness();
    await runSuspicionNoticeSweep(h.deps, boss(h));
    const [child] = childrenFor(h, s, 'suspicion_refusal');
    await reviseOff(d, s);
    expect(await runSuspicionNoticeChild(h.deps, child!.data, randomUUID())).toEqual({ status: 'skipped', reason: 'not_due' });
    expect((await rowsOf(s)).filter((r) => r.purpose === 'suspicion_refusal')).toEqual([]);
    expect(h.sent).toEqual([]);
  });

  it('(a) a revision away and BACK ⛔ never re-texts', async () => {
    const d = await seedDeath();
    const s = await refusedS(d);
    const h = harness();
    await tick(h, [s]);
    const once = textsTo(h, A).length;
    await reviseOff(d, s);
    await reviseOff(d, s, 'post_death_nominee_change');
    await tick(h, [s]);
    expect(textsTo(h, A).length).toBe(once);
  });

  it('(a) `no_target` — ⛔ effective determination; the erasure sentinel as the mobile; an ERASED name; ⛔ text for any', async () => {
    const h = harness();
    const d1 = await seedDeath();
    const undetermined = await refusedS(d1, { determined: false });
    const d2 = await seedDeath();
    const sentinel = await refusedS(d2);
    await onOwnTx(pool, PARIWAR, async (c) =>
      c.query('UPDATE member_nominee_versions SET mobile_ciphertext = $2 WHERE version_id = $1', [d2.v1, await encryptField('[anonymized]', PARIWAR, 'member_nominee', enc)]),
    );
    const d3 = await seedDeath({ kycName: '[anonymized]' });
    const erased = await refusedS(d3);
    await tick(h, [undetermined, sentinel, erased]);
    const of = async (cid: string) => (await rowsOf(cid)).find((r) => r.purpose === 'suspicion_refusal');
    expect(await of(undetermined)).toMatchObject({ outcome: 'no_target', detail: 'no_target:not_effective' });
    expect(await of(sentinel)).toMatchObject({ outcome: 'no_target', detail: 'no_target:no_sendable_number' });
    expect(await of(erased)).toMatchObject({ outcome: 'no_target', detail: 'name:erased' });
    expect(h.sent.some((m) => m.body.includes('[anonymized]'))).toBe(false);
    expect(h.sent.filter((m) => m.body.includes('एक अनुरोध आगे नहीं बढ़ सका'))).toEqual([]);
  });

  // ── (c) `-293` item 1 B — the refused person ──────────────────────────────────────────────────────────────────

  it('⭐ (c) a NON-nominee filer ⇒ their contact mobile, in the claim\'s `contact_locale` (en), with the last date to appeal (DD-MM-YYYY)', async () => {
    const d = await seedDeath();
    const decidedAt = new Date(Date.now() - 5 * DAY);
    const s = await refusedS(d, { decidedAt });
    await contact(d, s, { linked: null, locale: 'en' });
    const h = harness();
    await tick(h, [s]);
    const until = claim.suspicionRefusalAppealUntil(decidedAt);
    const ddmmyyyy = `${until.slice(8, 10)}-${until.slice(5, 7)}-${until.slice(0, 4)}`;
    expect(textsTo(h, CLAIMANT).map((m) => m.body)).toEqual([
      `The request for support for ${NAME} could not go ahead. It can be appealed until ${ddmmyyyy}. Please call the helpline.`, // `-379` Q2 A — ⛔ number
    ]);
    expect((await rowsOf(s)).find((r) => r.purpose === 'refusal_appeal_notice')).toMatchObject({ outcome: 'accepted', recipient_version_id: null });
  });

  it('⭐ (c) a nominee-filer linked to the POST-DEATH version ⇒ B; the TRUE nominee as refused filer gets BOTH texts', async () => {
    const h = harness();
    const d = await seedDeath();
    const changer = await refusedS(d);
    await contact(d, changer, { linked: d.v2 });
    const d2 = await seedDeath();
    const own = await refusedS(d2);
    await contact(d2, own, { linked: d2.v1 });
    await tick(h, [changer, own]);
    // The changer's claim: (a) to A, (c) to B — Hindi (`contact_locale` hi).
    expect((await rowsOf(changer)).map((r) => [r.purpose, r.outcome, r.recipient_version_id])).toEqual([
      ['refusal_appeal_notice', 'accepted', d.v2],
      ['suspicion_refusal', 'accepted', d.v1],
    ]);
    // The true nominee filed: (a) AND (c) both reach her (v1 for both).
    expect((await rowsOf(own)).map((r) => [r.purpose, r.recipient_version_id])).toEqual([
      ['refusal_appeal_notice', d2.v1],
      ['suspicion_refusal', d2.v1],
    ]);
    expect(h.sent.some((m) => m.to.endsWith(B) && m.body.includes('तक अपील की जा सकती है'))).toBe(true);
  });

  it('(c) an appeal FILED before the sweep ⇒ ⛔ text, ⛔ row; 90 days passed ⇒ ⛔ text, ⛔ row; ⛔ contact ⇒ `no_target`', async () => {
    const h = harness();
    const d1 = await seedDeath();
    const appealed = await refusedS(d1);
    await contact(d1, appealed);
    await openAppeal(d1, appealed);
    const d2 = await seedDeath();
    const passed = await refusedS(d2, { decidedAt: new Date(Date.now() - 100 * DAY) });
    await contact(d2, passed);
    const d3 = await seedDeath();
    const nobody = await refusedS(d3);
    await tick(h, [appealed, passed, nobody]);
    expect(childrenFor(h, appealed, 'refusal_appeal_notice')).toEqual([]);
    expect(childrenFor(h, passed, 'refusal_appeal_notice')).toEqual([]);
    expect((await rowsOf(appealed)).filter((r) => r.purpose === 'refusal_appeal_notice')).toEqual([]);
    expect((await rowsOf(passed)).filter((r) => r.purpose === 'refusal_appeal_notice')).toEqual([]);
    expect((await rowsOf(nobody)).find((r) => r.purpose === 'refusal_appeal_notice')).toMatchObject({ outcome: 'no_target', detail: 'no_target:no_contact_record' });
    expect(textsTo(h, CLAIMANT)).toEqual([]);
  });

  it('(c) a second run sends ⛔ nothing; a revision away and BACK (a new chain, a new 90 days) ⛔ never re-texts (`-293`)', async () => {
    const d = await seedDeath();
    const s = await refusedS(d);
    await contact(d, s, { linked: null });
    const h = harness();
    await tick(h, [s]);
    expect(textsTo(h, CLAIMANT)).toHaveLength(1);
    await tick(h, [s]);
    expect(textsTo(h, CLAIMANT)).toHaveLength(1);
    await reviseOff(d, s);
    await reviseOff(d, s, 'post_death_nominee_change');
    await tick(h, [s]);
    expect(childrenFor(h, s, 'refusal_appeal_notice')).toEqual([]);
    expect(textsTo(h, CLAIMANT)).toHaveLength(1);
    expect((await rowsOf(s)).filter((r) => r.purpose === 'refusal_appeal_notice')).toMatchObject([{ outcome: 'accepted', attempt_count: 1 }]);
  });

  it('(c) a refusal revised away AFTER the sweep enqueued but BEFORE the child ⇒ ⛔ text, ⛔ row (a FRESH claim)', async () => {
    const d = await seedDeath();
    const s = await refusedS(d);
    await contact(d, s, { linked: null });
    const h = harness();
    await runSuspicionNoticeSweep(h.deps, boss(h));
    const [child] = childrenFor(h, s, 'refusal_appeal_notice');
    await reviseOff(d, s);
    expect(await runSuspicionNoticeChild(h.deps, child!.data, randomUUID())).toEqual({ status: 'skipped', reason: 'not_due' });
    expect((await rowsOf(s)).filter((r) => r.purpose === 'refusal_appeal_notice')).toEqual([]);
    expect(textsTo(h, CLAIMANT)).toEqual([]);
  });

  // ── (b) `-291` Q2 B — the closure text ─────────────────────────────────────────────────────────────────────────

  it('⭐ (b) R closed BEFORE its own determination ⇒ texted at S\'s as-of rank 1 (A); S re-determined to the post-death nominee afterwards ⇒ STILL A', async () => {
    const d = await seedDeath();
    const s = await refusedS(d);
    const r = await claimOf(d, 'documents_pending');
    await allowAppeal(d, s);
    // S (reversed — in the review window) re-determined so that its LIVE rank 1 is v2 (B).
    await determine(d, s, { [d.v1]: 'stands', [d.v2]: 'stands' });
    const h = harness();
    await tick(h, [r, s]);
    const closure = h.sent.filter((m) => m.body.includes('बंद कर दिया गया है'));
    expect(closure).toHaveLength(1);
    expect(closure[0]!.to.endsWith(A)).toBe(true);
    expect(closure[0]!.body).toBe(`${NAME} के लिए सहायता का आपका अनुरोध बंद कर दिया गया है। कृपया हेल्पलाइन ${HELPLINE} पर कॉल करें।`);
    expect((await rowsOf(r)).find((x) => x.purpose === 'closed_after_appeal')).toMatchObject({ outcome: 'accepted', recipient_version_id: d.v1 });
    // A second run: ⛔ second closure text (the finished row).
    await tick(h, [r, s]);
    expect(h.sent.filter((m) => m.body.includes('बंद कर दिया गया है'))).toHaveLength(1);
  });

  // ── (d) Story 6.22f (AC7, AC8; `2026-11-21-477` Q8 (a) A) — the filer, when the member was found alive ─────────────────
  /** Flag `cid`, then record the finding (the REAL writers) — the claim closes. */
  async function foundAlive(d: Death, cid: string, outcome: 'innocent' | 'guilty'): Promise<void> {
    await onOwnTx(pool, d.pariwarId, async (client) => {
      const actor = (actorId: string) => ({
        claimCaseId: ids.claimId(cid), pariwarId: ids.pariwarId(d.pariwarId), stepId: ids.claimFraudInvestigationStepId(randomUUID()),
        noteCiphertext: 'enc:v1:n', actorId, actorDisplay: 'Asha Devi', actor: 'operator' as const,
      });
      await claim.flagClaimForFraudInvestigation(client, actor(randomUUID()));
      await claim.recordFraudFinding(client, { ...actor(randomUUID()), outcome, aliveConfirmation: 'in_person', findingId: ids.claimNomineeFindingId(randomUUID()) });
    });
  }

  it('⭐ (d) every purpose is SWEPT — the hand list equals the full set (a purpose left out compiles and is ⛔ sent)', () => {
    expect([...SUSPICION_NOTICE_SWEEP_PURPOSES].sort()).toEqual([...schema.SUSPICION_NOTICE_PURPOSES].sort());
  });

  it.each([
    ['innocent', 'en', 'Your request for support for Ramesh Kumar Sharma has been closed. Please call the helpline 1800123456.'],
    ['guilty', 'hi', 'Ramesh Kumar Sharma के लिए सहायता का आपका अनुरोध बंद कर दिया गया है। कृपया हेल्पलाइन 1800123456 पर कॉल करें।'],
  ] as const)('⭐ (d) found %s ⇒ swept end to end: ONE registered `closed_notice` text to the FILER in `%s`; a second run sends ⛔', async (outcome, locale, words) => {
    const own = isolated();
    const d = await seedDeath({ pariwarId: own });
    const c = await claimOf(d, 'verifier_review');
    await contact(d, c, { linked: null, locale });
    await foundAlive(d, c, outcome);
    const h = harness({ allow: [own] });
    expect(await tick(h, [c])).toEqual([{ payload: { claimCaseId: c, purpose: 'closed_member_alive' }, result: { status: 'sent', outcome: 'accepted' } }]);
    expect(h.sent.map((m) => m.body)).toEqual([words]);
    expect(textsTo(h, CLAIMANT)).toHaveLength(1);
    expect(await rowsOf(c)).toMatchObject([{ purpose: 'closed_member_alive', outcome: 'accepted', detail: null, attempt_count: 1 }]);
    expect(await tick(h, [c])).toEqual([]);
    expect(h.sent).toHaveLength(1);
  });

  it.each(['hi', 'en'] as const)('⭐ (d) RB12 — the `%s` template id UNSET ⇒ HELD: ⛔ child, ⛔ row, the alarm names the claim; set ⇒ sent next run', async (missing) => {
    const own = isolated();
    const d = await seedDeath({ pariwarId: own });
    const c = await claimOf(d, 'verifier_review');
    await contact(d, c, { linked: null });
    await foundAlive(d, c, 'innocent');
    const key = SUSPICION_NOTICE_SMS_TEMPLATES.closed_notice[missing].dltTemplateIdConfigKey;
    const h = harness({ allow: [own], config: { [key]: null } });
    expect(await tick(h, [c])).toEqual([]);
    expect(await rowsOf(c)).toEqual([]);
    expect(h.alarms.some((a) => a.includes('closed_member_alive') && a.includes(c))).toBe(true);
    h.config[key] = '64b0c0ffee0123456789a051';
    expect(await tick(h, [c])).toMatchObject([{ result: { status: 'sent' } }]);
    expect(h.sent).toHaveLength(1);
  });

  it('(d) ⛔ contact record, or an ERASED name ⇒ `no_target`, ⛔ text', async () => {
    const own = isolated();
    const a = await seedDeath({ pariwarId: own });
    const ca = await claimOf(a, 'verifier_review');
    await foundAlive(a, ca, 'innocent');
    const b = await seedDeath({ pariwarId: own, kycName: '[anonymized]' });
    const cb = await claimOf(b, 'verifier_review');
    await contact(b, cb, { linked: null });
    await foundAlive(b, cb, 'innocent');
    const h = harness({ allow: [own] });
    await tick(h, [ca, cb]);
    expect(h.sent).toEqual([]);
    expect(await rowsOf(ca)).toMatchObject([{ outcome: 'no_target', detail: 'no_target:no_contact_record' }]);
    expect(await rowsOf(cb)).toMatchObject([{ outcome: 'no_target', detail: 'name:erased' }]);
  });

  it('⭐ RB18 — a closed claim filed by the POST-DEATH nominee ⇒ a `no_target` row + ONE alarm, ⛔ text; silent on the second run', async () => {
    const d = await seedDeath();
    const s = await refusedS(d);
    const r = await claimOf(d, 'documents_pending');
    await contact(d, r, { linked: d.v2 });
    await allowAppeal(d, s);
    const h = harness();
    await tick(h, [r]);
    expect((await rowsOf(r)).find((x) => x.purpose === 'closed_after_appeal')).toMatchObject({ outcome: 'no_target', detail: 'excluded:claimant_discarded_version' });
    expect(h.alarms.filter((a) => a.includes(r) && a.includes('excluded_claimant'))).toHaveLength(1);
    expect(h.sent).toEqual([]);
    h.alarms.length = 0;
    await tick(h, [r]);
    expect(h.alarms.filter((a) => a.includes(r))).toEqual([]);
    expect(h.sent).toEqual([]);
  });

  it('(b) the true nominee\'s OWN claim, itself `-239`-refused, closed ⇒ texted (her own determination, linked to v1)', async () => {
    const d = await seedDeath();
    const s = await refusedS(d);
    const hers = await refusedS(d);
    await contact(d, hers, { linked: d.v1 });
    await allowAppeal(d, s);
    const h = harness();
    await tick(h, [hers]);
    expect((await rowsOf(hers)).find((x) => x.purpose === 'closed_after_appeal')).toMatchObject({ outcome: 'accepted', recipient_version_id: d.v1 });
  });

  it('(b) TWO claims of one death closed by the SAME reversal ⇒ two texts to one number (deliberate — once per closed claim)', async () => {
    const d = await seedDeath();
    const s = await refusedS(d);
    const r1 = await claimOf(d, 'documents_pending');
    const r2 = await claimOf(d, 'documents_pending');
    await allowAppeal(d, s);
    const h = harness();
    await tick(h, [r1, r2]);
    expect(h.sent.filter((m) => m.to.endsWith(A) && m.body.includes('बंद कर दिया गया है'))).toHaveLength(2);
  });

  it('(b) R undetermined AND S\'s as-of ⛔ effective ⇒ `no_target:closed_no_determination` + ONE alarm', async () => {
    const d = await seedDeath();
    const s = await refusedS(d, { determined: false });
    const r = await claimOf(d, 'documents_pending');
    await allowAppeal(d, s);
    const h = harness();
    await tick(h, [r]);
    expect((await rowsOf(r)).find((x) => x.purpose === 'closed_after_appeal')).toMatchObject({ outcome: 'no_target', detail: 'no_target:closed_no_determination' });
    expect(h.alarms.filter((a) => a.includes(r) && a.includes('closed_no_determination'))).toHaveLength(1);
  });

  // ── RB12 — a missing config never uses up the slot ──────────────────────────────────────────────────────────

  it('⭐ the template id UNSET (as shipped) ⇒ the sweep enqueues ⛔ child, writes ⛔ row, ONE end-of-run alarm naming the claim; set ⇒ sent next run', async () => {
    const own = isolated();
    const d = await seedDeath({ pariwarId: own });
    const s = await refusedS(d);
    const h = harness({ config: { 'sms.dlt.template_id.suspicion_notice.refusal_notice.hi': null }, allow: [own] });
    await tick(h, [s]);
    expect(childrenFor(h, s, 'suspicion_refusal')).toEqual([]);
    expect((await rowsOf(s)).filter((r) => r.purpose === 'suspicion_refusal')).toEqual([]);
    expect(h.alarms.filter((a) => a.includes('HELD') && a.includes(s))).toHaveLength(1);
    delete h.config['sms.dlt.template_id.suspicion_notice.refusal_notice.hi'];
    await tick(h, [s]);
    expect((await rowsOf(s)).find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome: 'accepted' });
  });

  it('`appeal_notice` with ONE locale\'s id unset ⇒ held (both are checked — its locale is known only under the lock)', async () => {
    const own = isolated();
    const d = await seedDeath({ pariwarId: own });
    const s = await refusedS(d);
    await contact(d, s, { locale: 'hi' });
    const h = harness({ config: { 'sms.dlt.template_id.suspicion_notice.appeal_notice.en': null }, allow: [own] });
    await tick(h, [s]);
    expect(childrenFor(h, s, 'refusal_appeal_notice')).toEqual([]);
    expect((await rowsOf(s)).filter((r) => r.purpose === 'refusal_appeal_notice')).toEqual([]);
  });

  it.each([
    ['the helpline number missing', (h: Harness, own: string) => (h.config[`sms.claim_correction.helpline_number.${own}`] = null)],
    ['the gateway unconfigured', (h: Harness) => (h.configured.value = false)],
  ])('%s ⇒ held, ⛔ row, the alarm', async (_label, gap) => {
    const own = isolated();
    const d = await seedDeath({ pariwarId: own });
    const s = await refusedS(d);
    const h = harness({ allow: [own] });
    gap(h, own);
    await tick(h, [s]);
    expect(childrenFor(h, s)).toEqual([]);
    expect(await rowsOf(s)).toEqual([]);
    expect(h.alarms.some((a) => a.includes('HELD') && a.includes(s))).toBe(true);
  });

  it('a TRANSIENT Secret Manager fault ⇒ held too (⛔ a slot spent on it), and RB12\'s end-of-run alarm names the claim', async () => {
    const own = isolated();
    const d = await seedDeath({ pariwarId: own });
    const s = await refusedS(d);
    const h = harness({
      resolveConfig: async (key) => {
        if (key.startsWith('sms.dlt.template_id.suspicion_notice.')) throw Object.assign(new Error('unavailable'), { code: 14 });
        return HELPLINE;
      },
      allow: [own],
    });
    await tick(h, [s]);
    expect(childrenFor(h, s)).toEqual([]);
    expect(await rowsOf(s)).toEqual([]);
    expect(h.alarms.filter((a) => a.includes('HELD') && a.includes(s))).toHaveLength(1);
  });

  it.each([
    ['EMPTY', true, false],
    ['set while NODE_ENV is production', false, true],
  ])('the Pariwar allowlist %s ⇒ the sweep REFUSES — ⛔ give-up, ⛔ enqueue, ONE alarm', async (_label, empty, production) => {
    const own = isolated();
    const d = await seedDeath({ pariwarId: own });
    const s = await refusedS(d);
    const h = harness({ allow: empty ? [] : [own] });
    const before = process.env['NODE_ENV'];
    if (production) process.env['NODE_ENV'] = 'production';
    try {
      expect(await runSuspicionNoticeSweep(h.deps, boss(h))).toMatchObject({ scannedClaims: 0, enqueued: 0, finalisedStuck: 0 });
    } finally {
      if (before === undefined) delete process.env['NODE_ENV'];
      else process.env['NODE_ENV'] = before;
    }
    expect(h.enqueued).toEqual([]);
    expect(h.alarms.filter((a) => a.includes('REFUSED'))).toHaveLength(1);
    expect(await rowsOf(s)).toEqual([]);
  });

  it('config VANISHING between the sweep\'s check and the child\'s ⇒ `held_config`, ⛔ row, an alarm', async () => {
    const own = isolated();
    const d = await seedDeath({ pariwarId: own });
    const s = await refusedS(d);
    const h = harness({ allow: [own] });
    await runSuspicionNoticeSweep(h.deps, boss(h));
    const [child] = childrenFor(h, s, 'suspicion_refusal');
    h.config['sms.dlt.template_id.suspicion_notice.refusal_notice.hi'] = null;
    expect(await runSuspicionNoticeChild(h.deps, child!.data, randomUUID())).toMatchObject({ status: 'held_config' });
    expect((await rowsOf(s)).filter((r) => r.purpose === 'suspicion_refusal')).toEqual([]);
    expect(h.alarms.some((a) => a.includes('HELD') && a.includes(s))).toBe(true);
  });

  // ── Story 6.37 (MG5) — the MSG91 pre-flight joins RB12's hold ─────────────────────────────────────────────────
  const PASS: Msg91PreflightResult = { ok: true, notes: [] };
  /** A memo answering `answer(call, entry)` — counting every read (1-based). */
  function scripted(answer: (call: number, entry: Msg91PreflightEntry) => Msg91PreflightResult): ClaimDltSmsPreflight & { calls: () => number } {
    let n = 0;
    return {
      memo: {
        get: (entry) => {
          n += 1;
          return Promise.resolve(answer(n, entry));
        },
      },
      readsWithSendKey: true,
      calls: () => n,
    };
  }

  it.each([
    ['a template fault (content_mismatch)', { ok: false, transient: false, reason: 'content_mismatch' } as const, 'config:sms_preflight_content_mismatch'],
    ['a transient with ⛔ usable pass', { ok: false, transient: true, reason: 'transient' } as const, 'config:sms_preflight_transient'],
  ])('⭐ 6.37 AC9 (a) — %s HOLDS: ⛔ child, ⛔ row (⛔ slot used); ONE alarm per purpose naming the key + reason, ⛔ the id', async (_l, verdict, code) => {
    const own = isolated();
    const d = await seedDeath({ pariwarId: own });
    const s = await refusedS(d);
    const h = harness({ allow: [own], preflight: scripted(() => verdict) });
    await tick(h, [s]);
    expect(childrenFor(h, s)).toEqual([]);
    expect(await rowsOf(s)).toEqual([]);
    expect(h.sent).toEqual([]);
    const key = 'sms.dlt.template_id.suspicion_notice.refusal_notice.hi';
    expect(h.alarms.filter((a) => a.includes(`${code}:${key}`) && a.includes('suspicion_refusal notices are HELD'))).toHaveLength(1);
    expect(JSON.stringify(h.alarms)).not.toContain('64b0c0ffee0123456789a051');
    expect(JSON.stringify(h.alarms)).not.toMatch(/9876501111|9876503333/);
  });

  it('⭐ 6.37 AC9 (a) — the child\'s race guard reads the memo too: a template that broke after the sweep ⇒ `held_config`, ⛔ row', async () => {
    const own = isolated();
    const d = await seedDeath({ pariwarId: own });
    const s = await refusedS(d);
    let broken = false;
    const h = harness({ allow: [own], preflight: scripted(() => (broken ? { ok: false, transient: false, reason: 'dlt_id_missing' } : PASS)) });
    await runSuspicionNoticeSweep(h.deps, boss(h));
    const [child] = childrenFor(h, s, 'suspicion_refusal');
    broken = true;
    expect(await runSuspicionNoticeChild(h.deps, child!.data, randomUUID())).toEqual({
      status: 'held_config',
      reason: 'config:sms_preflight_dlt_id_missing:sms.dlt.template_id.suspicion_notice.refusal_notice.hi',
    });
    expect(await rowsOf(s)).toEqual([]);
  });

  it('⭐ 6.37 AC9 (a2) — a fault first seen IN THE CORE (after the race guard) ⇒ final `preflight_<reason>` STORED (the 0155 grammar) + alarm, ⛔ sent', async () => {
    const own = isolated();
    const d = await seedDeath({ pariwarId: own });
    const s = await refusedS(d);
    let calls = 0;
    let armed = false;
    const h = harness({
      allow: [own],
      preflight: {
        memo: { get: () => Promise.resolve(armed && ++calls === 2 ? { ok: false, transient: false, reason: 'sms_type_needs_unicode' } : PASS) },
        readsWithSendKey: true,
      },
    });
    await runSuspicionNoticeSweep(h.deps, boss(h));
    const [child] = childrenFor(h, s, 'suspicion_refusal');
    armed = true; // call 1 = the child's race guard (passes), call 2 = the core
    expect(await runSuspicionNoticeChild(h.deps, child!.data, randomUUID())).toMatchObject({ status: 'sent', outcome: 'error' });
    expect((await rowsOf(s)).find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({
      outcome: 'error',
      detail: 'dlt_template_not_approved:preflight_sms_type_needs_unicode',
    });
    expect(h.sent).toEqual([]);
    expect(h.alarms.some((a) => a.includes('dlt_template_not_approved:preflight_sms_type_needs_unicode') && a.includes(s))).toBe(true);
  });

  // ── Story 6.37e rework (`2026-10-22-379` Q1 A) — the name WHOLE up to 60 across two boxes; shortened only above 60 ───────────

  /** A KYC name over the OLD 40-code-point slot (45), ≥ 2 words, with a DISTINCTIVE token (AC6's name assertion). */
  const LONG_NAME = 'Ramesh Kumar Venkatanarayana Subramaniam Iyer';
  /** The Panel's own example (65) — shortened to "K V Satya …" (55). */
  const PANEL_NAME = 'Kumar Venkata Satya Narayana Murthy Subrahmanyam Swaminathan Iyer';
  const boxesOf = (m: SmsGatewayMessage | undefined) => ['member1', 'member2'].map((n) => m?.values.find((v) => v.name === n)?.value);
  const chosen = (name: string) => {
    const out = smsMemberName(name);
    if (out.kind === 'too_long') throw new Error('fixture does not fit');
    return out;
  };
  /** AC6 — ⛔ the name, its shortened form or a box value in a payload, an alarm or a row. */
  const expectNameNowhere = (blob: string, token: string, out: { name: string; boxes: readonly [string, string] }) => {
    expect(blob).not.toContain(token);
    expect(blob).not.toContain(out.name);
    for (const box of out.boxes) expect(blob).not.toContain(box);
  };

  it('⭐ 6.37 review round 2 P2 — FLIPPED twice (`-379` Q1 A): a 45-code-point name ⇒ the REFUSAL notice SENT with the WHOLE name across two boxes', async () => {
    // Was: final `value_too_long` + alarm, ⛔ sent (6.37 Debug Log (o)); then "Ramesh S." (6.37e v1, superseded). The refusal
    // assertions live in the ONE-word leg below.
    const own = isolated();
    expect([...LONG_NAME].length).toBe(45);
    const out = chosen(LONG_NAME);
    expect(out).toMatchObject({ kind: 'full', name: LONG_NAME });
    const d = await seedDeath({ pariwarId: own, kycName: LONG_NAME });
    const s = await refusedS(d);
    const h = harness({ allow: [own] });
    await tick(h, [s]);
    const rows = await rowsOf(s);
    expect(rows.find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome: 'accepted', detail: null, attempt_count: 1 });
    const [member1, member2] = out.boxes;
    const body = renderSuspicionNoticeSms('refusal_notice', 'hi', { member1, member2, helpline: HELPLINE });
    const msg = h.sent.find((m) => m.body === body);
    expect(msg?.to.endsWith(A)).toBe(true);
    expect(boxesOf(msg)).toEqual([member1, member2]);
    expect(member1 + member2).toBe(LONG_NAME);
    expect(h.alarms.filter((a) => a.includes('value_too_long'))).toEqual([]);
    expectNameNowhere(JSON.stringify({ enqueued: h.enqueued, alarms: h.alarms, rows }), 'Venkatanarayana', out);
  });

  it('⭐ 6.37e rework (`-379` Q1 A) — the CLOSED notice (`-291` Q2 B) of a 45-code-point name is SENT WHOLE across two boxes', async () => {
    const own = isolated();
    const out = chosen(LONG_NAME);
    const d = await seedDeath({ pariwarId: own, kycName: LONG_NAME });
    const s = await refusedS(d);
    const r = await claimOf(d, 'documents_pending');
    await allowAppeal(d, s);
    const h = harness({ allow: [own] });
    await tick(h, [r, s]);
    const rows = await rowsOf(r);
    expect(rows.find((x) => x.purpose === 'closed_after_appeal')).toMatchObject({ outcome: 'accepted', detail: null, recipient_version_id: d.v1 });
    const [member1, member2] = out.boxes;
    const body = renderSuspicionNoticeSms('closed_notice', 'hi', { member1, member2, helpline: HELPLINE });
    const msg = h.sent.find((m) => m.body === body);
    expect(msg?.to.endsWith(A)).toBe(true);
    expect(boxesOf(msg)).toEqual([member1, member2]);
    expectNameNowhere(JSON.stringify({ enqueued: h.enqueued, alarms: h.alarms, rows: [...rows, ...(await rowsOf(s))] }), 'Venkatanarayana', out);
  });

  it('⭐ 6.37e rework (`-379` Q1 A / Q2 A) — the refused person\'s APPEAL notice of a 45-code-point name is SENT WHOLE, with its date and ⛔ helpline', async () => {
    const own = isolated();
    const out = chosen(LONG_NAME);
    const d = await seedDeath({ pariwarId: own, kycName: LONG_NAME });
    const decidedAt = new Date(Date.now() - 5 * DAY);
    const s = await refusedS(d, { decidedAt });
    await contact(d, s, { linked: null }); // `contact_locale` 'hi'
    const h = harness({ allow: [own] });
    await tick(h, [s]);
    const rows = await rowsOf(s);
    expect(rows.find((x) => x.purpose === 'refusal_appeal_notice')).toMatchObject({ outcome: 'accepted', detail: null, recipient_version_id: null });
    const date = formatAppealUntil(claim.suspicionRefusalAppealUntil(decidedAt));
    const [member1, member2] = out.boxes;
    const body = renderSuspicionNoticeSms('appeal_notice', 'hi', { member1, member2, date });
    const msg = h.sent.find((m) => m.body === body);
    expect(msg?.to.endsWith(CLAIMANT)).toBe(true);
    // exactly the template's slots — ⛔ `helpline` (a stray one would be `values_mismatch` at the core)
    expect(msg?.values.map((v) => v.name).sort()).toEqual(['date', 'member1', 'member2']);
    expect(boxesOf(msg)).toEqual([member1, member2]);
    expect(msg?.values.find((v) => v.name === 'date')?.value).toBe(date);
    expectNameNowhere(JSON.stringify({ enqueued: h.enqueued, alarms: h.alarms, rows }), 'Venkatanarayana', out);
  });

  it('⭐ 6.37e rework — the Panel\'s 65-letter example ⇒ SENT with "K V Satya … Iyer" (55) across two boxes', async () => {
    const own = isolated();
    const out = chosen(PANEL_NAME);
    expect(out).toMatchObject({ kind: 'shortened', name: 'K V Satya Narayana Murthy Subrahmanyam Swaminathan Iyer' });
    const d = await seedDeath({ pariwarId: own, kycName: PANEL_NAME });
    const s = await refusedS(d);
    const h = harness({ allow: [own] });
    await tick(h, [s]);
    const rows = await rowsOf(s);
    expect(rows.find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome: 'accepted', detail: null });
    const [member1, member2] = out.boxes;
    const msg = h.sent.find((m) => m.body === renderSuspicionNoticeSms('refusal_notice', 'hi', { member1, member2, helpline: HELPLINE }));
    expect(msg?.to.endsWith(A)).toBe(true);
    expect((boxesOf(msg) as string[]).join('')).toBe(out.name);
    expectNameNowhere(JSON.stringify({ enqueued: h.enqueued, alarms: h.alarms, rows }), 'Subrahmanyam', out);
  });

  it('⭐ 6.37e rework — a name with TITLES above 60 ⇒ SENT with the titles dropped, ⛔ initials', async () => {
    const own = isolated();
    const name = 'Shri Late Venkatanarayana Ramaswamy Subramaniam Iyengar Ji';
    const out = chosen('Dr. ' + name);
    expect([...('Dr. ' + name)].length).toBeGreaterThan(60);
    expect(out).toMatchObject({ kind: 'shortened', name: 'Venkatanarayana Ramaswamy Subramaniam Iyengar' });
    const d = await seedDeath({ pariwarId: own, kycName: 'Dr. ' + name });
    const s = await refusedS(d);
    const h = harness({ allow: [own] });
    await tick(h, [s]);
    const rows = await rowsOf(s);
    expect(rows.find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome: 'accepted', detail: null });
    const [member1, member2] = out.boxes;
    const msg = h.sent.find((m) => m.body === renderSuspicionNoticeSms('refusal_notice', 'hi', { member1, member2, helpline: HELPLINE }));
    expect(msg?.to.endsWith(A)).toBe(true);
    expect(msg?.body).not.toMatch(/Shri|Late|Dr\.| Ji /);
    expectNameNowhere(JSON.stringify({ enqueued: h.enqueued, alarms: h.alarms, rows }), 'Venkatanarayana', out);
  });

  it('⭐ 6.37e — a ONE-word name that cannot fit even shortened (75) keeps TODAY\'s outcome: final `value_too_long` (MG3) STORED + alarm, ⛔ sent', async () => {
    // `-379` Q1 A (4): *"If it still does not fit … no text, as today — the family's text raises an alarm."* — the P2 assertions, moved.
    const own = isolated();
    const oneWord = 'Venkatanarayana'.repeat(5);
    expect([...oneWord].length).toBe(75);
    expect(smsMemberName(oneWord)).toEqual({ kind: 'too_long' });
    const d = await seedDeath({ pariwarId: own, kycName: oneWord });
    const s = await refusedS(d);
    const h = harness({ allow: [own] });
    await tick(h, [s]);
    const rows = await rowsOf(s);
    expect(rows.find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({
      outcome: 'error',
      detail: 'dlt_template_not_approved:value_too_long',
    });
    expect(h.sent).toEqual([]);
    expect(h.alarms.some((a) => a.includes('dlt_template_not_approved:value_too_long') && a.includes(s))).toBe(true);
    const blob = JSON.stringify({ enqueued: h.enqueued, alarms: h.alarms, rows });
    expect(blob).not.toContain('Venkatanarayana');
  });

  it('⭐ 6.37 AC9 (c) / (d) — a PASS proceeds; ONE process memo ⇒ ONE MSG91 read per template however many claims and children (counted)', async () => {
    const own = isolated();
    const claims = [];
    for (let i = 0; i < 3; i += 1) claims.push(await refusedS(await seedDeath({ pariwarId: own })));
    const read = new Map<string, number>();
    const memo = createMsg91PreflightMemo({
      check: (entry) => (read.set(entry.text, (read.get(entry.text) ?? 0) + 1), Promise.resolve(PASS)),
      clock: () => Date.now(),
      passTtlMs: 60 * 60 * 1000,
      faultTtlMs: 5 * 60 * 1000,
      transientTtlMs: 60_000,
    });
    const h = harness({ allow: [own], preflight: { memo, readsWithSendKey: true } });
    await tick(h, claims);
    for (const cid of claims) expect((await rowsOf(cid)).find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome: 'accepted' });
    // the sweep reads each purpose's templates (refusal hi, closed hi + en — en since Story 6.22f, appeal hi + en) ONCE; the children's guards and sends are hits
    // FIVE templates: the two-locale purposes add `appeal_notice` en and (Story 6.22f) `closed_notice` en to the three Hindi ones.
    expect([...read.values()]).toEqual([1, 1, 1, 1, 1]);
    await tick(h, claims);
    expect([...read.values()]).toEqual([1, 1, 1, 1, 1]);
  });

  it('⚠ edge (i) — config vanishing between the child\'s check and the SEND ⇒ `error` + alarm (the shared core\'s fail-closed)', async () => {
    const d = await seedDeath();
    const s = await refusedS(d);
    let templateReads = 0;
    const h = harness({
      resolveConfig: async (key) => {
        if (key === 'sms.dlt.template_id.suspicion_notice.refusal_notice.hi') return ++templateReads <= 2 ? 'TPL' : null;
        if (key.startsWith('sms.dlt.template_id.suspicion_notice.')) return 'TPL';
        return HELPLINE;
      },
    });
    await runSuspicionNoticeSweep(h.deps, boss(h)); // read 1
    const [child] = childrenFor(h, s, 'suspicion_refusal');
    await runSuspicionNoticeChild(h.deps, child!.data, randomUUID()); // read 2 (the guard), read 3 (the core) ⇒ null
    expect((await rowsOf(s)).find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome: 'error', detail: 'config:dlt_template_id_missing' });
    expect(h.alarms.some((a) => a.includes('config:dlt_template_id_missing') && a.includes(s))).toBe(true);
  });

  // ── the provider classification, the reclaim and the give-up ──────────────────────────────────────────────────

  // SYNTHETIC MSG91 codes (Story 6.37 MG7): 202 = invalid mobile; a `carrier_reject` has ⛔ synchronous MSG91 code, so it is
  // a pre-classified synthetic error.
  const gatewayError = (code: string, status: number): SmsSendError =>
    code === 'CARRIER_REJECT'
      ? new SmsSendError('x', null, status, { errorClass: 'carrier_reject', code: 'synthetic' })
      : new SmsSendError('x', code, status);

  it.each([
    ['202', 200, 'rejected_invalid_number'],
    ['CARRIER_REJECT', 400, 'rejected_unreachable'],
  ])('%s ⇒ %s (final)', async (code, status, outcome) => {
    const d = await seedDeath();
    const s = await refusedS(d);
    const h = harness({ gateway: () => Promise.reject(gatewayError(code, status)) });
    await tick(h, [s]);
    expect((await rowsOf(s)).find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome });
  });

  it('a 503 ⇒ TRANSIENT: the row stays `attempting` (detail noted) and the child THROWS for a pg-boss retry', async () => {
    const d = await seedDeath();
    const s = await refusedS(d);
    const h = harness({ gateway: () => Promise.reject(new SmsSendError('x', 'X', 503)) });
    await runSuspicionNoticeSweep(h.deps, boss(h));
    const [child] = childrenFor(h, s, 'suspicion_refusal');
    await expect(runSuspicionNoticeChild(h.deps, child!.data, 'job-503')).rejects.toBeInstanceOf(ClaimCorrectionTransientError);
    expect((await rowsOf(s)).find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome: 'attempting', detail: expect.stringMatching(/^api_unavailable:/) });
  });

  it('⭐ `-297` §2 — a crash-left row whose re-check now FAILS ⇒ `error` / `exhausted:recheck_…` + the alarm naming the detail (a text may have gone)', async () => {
    const own = isolated();
    const d = await seedDeath({ pariwarId: own });
    const s = await refusedS(d);
    const today = new Date();
    // "Crash": the claiming transaction commits (detail NULL), the child dies — maybe AFTER the gateway accepted.
    await onOwnTx(pool, own, (client) =>
      claim.beginSuspicionNotice(client, { pariwarId: ids.pariwarId(own), claimCaseId: ids.claimId(s), purpose: 'suspicion_refusal', jobId: 'crashed', now: today }),
    );
    await reviseOff(d, s);
    const h = harness({ allow: [own] });
    h.setNow(new Date(today.getTime() + DAY));
    const out = await tick(h, [s]);
    expect(out.find((o) => o.payload.purpose === 'suspicion_refusal')?.result).toEqual({ status: 'skipped', reason: 'recheck_failed' });
    expect((await rowsOf(s)).find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome: 'error', detail: 'exhausted:recheck_not_standing' });
    const alarm = h.alarms.filter((a) => a.includes(s) && a.includes('a text may have gone'));
    expect(alarm).toHaveLength(1);
    expect(alarm[0]).toContain('(exhausted:recheck_not_standing)');
    expect(h.sent).toEqual([]);
  });

  it('⭐ `-298` — a crash-left row whose name is ERASED before attempt 2 ⇒ `no_target` (`name:erased`) + ONE "prior attempt may have sent" alarm; a FIRST-attempt `no_target` ⛔ alarms so', async () => {
    const own = isolated();
    const d = await seedDeath({ pariwarId: own });
    const s = await refusedS(d);
    const fresh = await seedDeath({ pariwarId: own, kycName: '[anonymized]' });
    const first = await refusedS(fresh);
    const today = new Date();
    await onOwnTx(pool, own, (client) =>
      claim.beginSuspicionNotice(client, { pariwarId: ids.pariwarId(own), claimCaseId: ids.claimId(s), purpose: 'suspicion_refusal', jobId: 'crashed', now: today }),
    );
    // Between the attempts the deceased's KYC name is erased (an RTBF).
    await pool.query('UPDATE member_kyc_profiles SET name_ciphertext = $2 WHERE member_id = $1', [d.mid, await encryption.encryptKycField('[anonymized]', own, enc)]);
    const h = harness({ allow: [own] });
    h.setNow(new Date(today.getTime() + DAY));
    await tick(h, [s, first]);
    expect((await rowsOf(s)).find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome: 'no_target', detail: 'name:erased', attempt_count: 2 });
    expect(h.alarms.filter((a) => a.includes(s) && a.includes('a prior attempt was claimed and may have sent'))).toHaveLength(1);
    // The first-attempt `no_target` (erased before any attempt): ⛔ such alarm.
    expect((await rowsOf(first)).find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome: 'no_target', detail: 'name:erased', attempt_count: 1 });
    expect(h.alarms.filter((a) => a.includes(first) && a.includes('prior attempt'))).toEqual([]);
    expect(h.sent).toEqual([]);
  });

  it('⭐ RB3 — a crash after the claiming commit is RECLAIMED by the next day\'s run (attempt 2); one left three IST days is GIVEN UP', async () => {
    const d = await seedDeath();
    const s = await refusedS(d);
    const d2 = await seedDeath();
    const s2 = await refusedS(d2);
    const today = new Date();
    // "Crash": the claiming transaction commits, the child dies before sending.
    for (const cid of [s, s2]) {
      await onOwnTx(pool, PARIWAR, (client) =>
        claim.beginSuspicionNotice(client, { pariwarId: ids.pariwarId(PARIWAR), claimCaseId: ids.claimId(cid), purpose: 'suspicion_refusal', jobId: 'crashed', now: today }),
      );
    }
    const h = harness();
    // Tomorrow — s is re-selected (an `attempting` row), a NEW job takes it over past the lease, and sends.
    h.setNow(new Date(today.getTime() + DAY));
    await tick(h, [s]);
    expect((await rowsOf(s)).find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome: 'accepted', attempt_count: 2 });
    // s2 is never retried by a child here; three IST days on, the give-up finalises it.
    h.setNow(new Date(today.getTime() + 3 * DAY));
    h.alarms.length = 0;
    await runSuspicionNoticeSweep(h.deps, boss(h));
    expect((await rowsOf(s2)).find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome: 'error', detail: 'exhausted:attempting_three_days' });
    expect(h.alarms.some((a) => a.includes('gave up') && a.includes(s2))).toBe(true);
  });

  // ── Story 6.29 (`2026-10-10-302`) — the hold park, the post-hold send, the built detail ─────────────────────────

  /** A crash: the claiming transaction commits at `at`, the child dies before sending (`attempting`, `detail` NULL). */
  async function crash(pariwarId: string, cid: string, purpose: Purpose, at: Date): Promise<void> {
    const out = await onOwnTx(pool, pariwarId, (client) =>
      claim.beginSuspicionNotice(client, { pariwarId: ids.pariwarId(pariwarId), claimCaseId: ids.claimId(cid), purpose, jobId: 'crashed', now: at }),
    );
    expect(out).toMatchObject({ kind: 'begun' });
  }
  async function parkedOf(cid: string, purpose: Purpose) {
    const { rows } = await pool.query<{ outcome: string; claimed_by_job: string; parked_at: Date | null; attempt_count: number; detail: string | null }>(
      `SELECT outcome, claimed_by_job, parked_at, attempt_count, detail FROM claim_suspicion_notices WHERE claim_case_id = $1 AND purpose = $2`,
      [cid, purpose],
    );
    return rows[0]!;
  }

  type HoldCase = {
    readonly label: string;
    /** The purpose the hold covers (the held crash-left row's). */
    readonly held: Purpose;
    /** The un-held scope sharing the run — ⛔ for the gateway (it holds every purpose). */
    readonly unheld: 'other_purpose' | 'other_pariwar' | null;
    readonly hold: (h: Harness, own: string) => void;
    readonly clear: (h: Harness, own: string) => void;
  };
  const templateKey = 'sms.dlt.template_id.suspicion_notice.refusal_notice.hi';
  let failTemplate = false;
  let failHelplineOf: string | null = null;
  const HOLD_CASES: readonly HoldCase[] = [
    { label: 'the gateway unconfigured', held: 'suspicion_refusal', unheld: null, hold: (h) => (h.configured.value = false), clear: (h) => (h.configured.value = true) },
    { label: "the purpose's template-id read FAILING in Secret Manager", held: 'suspicion_refusal', unheld: 'other_purpose', hold: () => (failTemplate = true), clear: () => (failTemplate = false) },
    {
      label: "the purpose's template id MISSING in ONE locale (`appeal_notice` en)",
      held: 'refusal_appeal_notice',
      unheld: 'other_purpose',
      hold: (h) => (h.config['sms.dlt.template_id.suspicion_notice.appeal_notice.en'] = null),
      clear: (h) => delete h.config['sms.dlt.template_id.suspicion_notice.appeal_notice.en'],
    },
    {
      label: "the Pariwar's helpline MISSING",
      held: 'suspicion_refusal',
      unheld: 'other_pariwar',
      hold: (h, own) => (h.config[`sms.claim_correction.helpline_number.${own}`] = null),
      clear: (h, own) => delete h.config[`sms.claim_correction.helpline_number.${own}`],
    },
    { label: "the Pariwar's helpline lookup FAILING", held: 'suspicion_refusal', unheld: 'other_pariwar', hold: (_h, own) => (failHelplineOf = own), clear: () => (failHelplineOf = null) },
  ];

  it.each(HOLD_CASES)('⭐ RN2 — $label ⇒ the crash-left row is PARKED (⛔ given up past three days), the un-held scope\'s row IS given up; the hold clears ⇒ re-claimed and SENT', async (c) => {
    const own = isolated();
    const other = isolated();
    const h = harness({
      allow: [own, other],
      resolveConfig: async (key) => {
        if (failTemplate && key === templateKey) throw Object.assign(new Error('unavailable'), { code: 14 });
        if (failHelplineOf !== null && key === `sms.claim_correction.helpline_number.${failHelplineOf}`) throw Object.assign(new Error('denied'), { code: 7 });
        if (key in h.config) return h.config[key]!;
        if (key.startsWith('sms.dlt.template_id.suspicion_notice.')) return '64b0c0ffee0123456789a051';
        if (key.startsWith('sms.claim_correction.helpline_number.')) return HELPLINE;
        return null;
      },
    });
    const t0 = new Date();
    const d = await seedDeath({ pariwarId: own });
    const heldClaim = await refusedS(d);
    if (c.held === 'refusal_appeal_notice') await contact(d, heldClaim, { linked: null });
    await crash(own, heldClaim, c.held, t0);
    // ⭐ A held-scope row ALREADY past three days when the hold's first sweep runs (sweeps were missed) — parked, ⛔ given up.
    const od = await seedDeath({ pariwarId: own });
    const oldHeld = await refusedS(od);
    if (c.held === 'refusal_appeal_notice') await contact(od, oldHeld, { linked: null });
    const fourDaysAgo = new Date(t0.getTime() - 4 * DAY);
    await pool.query(
      `INSERT INTO claim_suspicion_notices (pariwar_id, claim_case_id, purpose, outcome, claimed_at, claimed_by_job, created_at, aging_since)
       VALUES ($1, $2, $3, 'attempting', $4, 'crashed', $4, $4)`,
      [own, oldHeld, c.held, fourDaysAgo],
    );
    let unheld: { cid: string; purpose: Purpose } | null = null;
    if (c.unheld === 'other_purpose') {
      const purpose: Purpose = c.held === 'suspicion_refusal' ? 'refusal_appeal_notice' : 'suspicion_refusal';
      const ud = await seedDeath({ pariwarId: own });
      const cid = await refusedS(ud);
      if (purpose === 'refusal_appeal_notice') await contact(ud, cid, { linked: null });
      await crash(own, cid, purpose, t0);
      unheld = { cid, purpose };
    } else if (c.unheld === 'other_pariwar') {
      const ud = await seedDeath({ pariwarId: other });
      const cid = await refusedS(ud);
      await crash(other, cid, 'suspicion_refusal', t0);
      unheld = { cid, purpose: 'suspicion_refusal' };
    }
    try {
      c.hold(h, own);
      // Four HELD daily sweeps (⛔ children — the un-held row's would send): day 1 parks; ⛔ give-up of the held row by day 4.
      for (let day = 1; day <= 4; day += 1) {
        h.setNow(new Date(t0.getTime() + day * DAY));
        await runSuspicionNoticeSweep(h.deps, boss(h));
      }
      expect(await parkedOf(heldClaim, c.held)).toMatchObject({ outcome: 'attempting', claimed_by_job: claim.SUSPICION_NOTICE_PARKED_BY, detail: null });
      expect((await parkedOf(heldClaim, c.held)).parked_at!.getTime()).toBe(t0.getTime() + DAY); // day 1's park, ⛔ re-parked
      expect(h.alarms.filter((a) => a.includes('newly PARKED') && a.includes(heldClaim))).toHaveLength(1);
      expect(h.alarms.some((a) => a.includes('gave up') && a.includes(heldClaim))).toBe(false);
      expect(await parkedOf(oldHeld, c.held)).toMatchObject({ outcome: 'attempting', claimed_by_job: claim.SUSPICION_NOTICE_PARKED_BY });
      if (unheld !== null) {
        expect(await parkedOf(unheld.cid, unheld.purpose)).toMatchObject({ outcome: 'error', detail: 'exhausted:attempting_three_days' });
        expect(h.alarms.some((a) => a.includes('gave up') && a.includes(unheld!.cid))).toBe(true);
      }
      expect(h.sent).toEqual([]);
    } finally {
      c.clear(h, own);
    }
    // ⭐ The hold clears: the next run's child re-claims the parked row at once — the locked re-check still holds — and SENDS.
    h.setNow(new Date(t0.getTime() + 5 * DAY));
    await tick(h, [heldClaim]);
    expect(await parkedOf(heldClaim, c.held)).toMatchObject({ outcome: 'accepted', claimed_by_job: expect.not.stringMatching(/sweep:held/), attempt_count: 2 });
    // ONE text for the held purpose (its recipient — A for (a), the claimant for (c)); the claim's OTHER purpose, never held, may
    // be due in its own right.
    expect(textsTo(h, c.held === 'refusal_appeal_notice' ? CLAIMANT : A)).toHaveLength(1);
  });

  it.each([
    ['202', 200, 'rejected_invalid_number', 'invalid_number:202', false],
    ['CARRIER_REJECT', 400, 'rejected_unreachable', 'carrier_reject:synthetic', false],
    ['400', 200, 'error', 'dlt_template_not_approved:400', true],
    ['201', 200, 'error', 'auth:201', true],
    ['9876543210', 400, 'error', 'unknown:unknown', true],
    [' +91 98765 43210', 418, 'error', 'unknown:unknown', true],
    ['E999', 400, 'error', 'unknown:E999', true],
  ] as const)('⭐ RN4 / RN5 — gateway %s (%i) ⇒ %s with the BUILT detail %s — the finalise lands (⛔ a CHECK failure after a send)', async (code, status, outcome, detail, alarmed) => {
    const d = await seedDeath();
    const s = await refusedS(d);
    const h = harness({ gateway: () => Promise.reject(gatewayError(code, status)) });
    await tick(h, [s]);
    expect((await rowsOf(s)).find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome, detail });
    const mine = h.alarms.filter((a) => a.includes(s));
    expect(mine.some((a) => a.includes(`${detail} for the`))).toBe(alarmed);
    expect(JSON.stringify(h.alarms)).not.toMatch(/9876543210|98765 43210/);
  });

  it('⭐ RN5 — a NON-gateway throw ⇒ `error` / `unknown:unknown` + alarm; a send TIMEOUT ⇒ transient `api_unavailable:timeout`', async () => {
    const d = await seedDeath();
    const s = await refusedS(d);
    const h = harness({ gateway: () => Promise.reject(new Error('socket hang up 9876543210')) });
    await tick(h, [s]);
    expect((await rowsOf(s)).find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome: 'error', detail: 'unknown:unknown' });
    const d2 = await seedDeath();
    const s2 = await refusedS(d2);
    const h2 = harness({ gateway: () => new Promise<string>(() => undefined) });
    (h2.deps as { sendTimeoutMs?: number }).sendTimeoutMs = 50;
    await runSuspicionNoticeSweep(h2.deps, boss(h2));
    const [child] = childrenFor(h2, s2, 'suspicion_refusal');
    await expect(runSuspicionNoticeChild(h2.deps, child!.data, 'job-timeout')).rejects.toBeInstanceOf(ClaimCorrectionTransientError);
    expect((await rowsOf(s2)).find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome: 'attempting', detail: 'api_unavailable:timeout' });
  });

  it.each([
    ['306', 200, 'api_unavailable:306'],
    ['9876543210', 429, 'rate_limited:unknown'],
    ['+91 98765 43210', 503, 'api_unavailable:unknown'],
  ] as const)('⭐ RN5 — a TRANSIENT %s (%i) ⇒ the note stores %s; the thrown error and the alarms carry the BUILT detail', async (code, status, detail) => {
    const d = await seedDeath();
    const s = await refusedS(d);
    const h = harness({ gateway: () => Promise.reject(new SmsSendError('x', code, status)) });
    await runSuspicionNoticeSweep(h.deps, boss(h));
    const [child] = childrenFor(h, s, 'suspicion_refusal');
    const err = await runSuspicionNoticeChild(h.deps, child!.data, 'job-t').then(
      () => null,
      (e: unknown) => e as Error,
    );
    expect(err).toBeInstanceOf(ClaimCorrectionTransientError);
    expect(err!.message).toContain(detail);
    expect(err!.message).not.toMatch(/9876543210|98765 43210/);
    expect((await rowsOf(s)).find((r) => r.purpose === 'suspicion_refusal')).toMatchObject({ outcome: 'attempting', detail });
  });
});
