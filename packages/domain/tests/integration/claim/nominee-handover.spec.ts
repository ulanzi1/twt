// Story 6.22c, Task 4 — the person found gets ⛔ filing code, and what they could still use ends with the finding (AC8; DL9; PQ3 (c), ruled A).
// Live DB. The send and the verify over HTTP are the API's spec (`handover-otp-nominee-finding.spec.ts`).

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  CLAIM_HANDOVER_STEP_UP_ACTION,
  readCertificateRecipients,
  resolveClaimNomineeRecipient,
  withHandoverHold,
} from '../../../src/claim/index.js';
import { bindScopedDb } from '../../../src/db.js';
import { listNomineeDeclarationVersions } from '../../../src/nominee/declaration-history.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { seedClaimContact, seedNomineeDetermination } from '../_helpers.js';
import { emitClaim } from './_one-payment-fixtures.js';
import { PID, asked, determinedClaim, found, raise, review, seedTrustee, told, versionsOf, type Client } from './_nominee-finding-fixtures.js';

const recipient = (client: Client, mid: string) => resolveClaimNomineeRecipient(bindScopedDb(client), PID, mid as never);

/** A live step-up, an unused code and a USED one, as the member's handover leaves them. */
async function openDoor(client: Client, mid: string) {
  await client.query(`INSERT INTO member_step_up_elevations (member_id, action_context, elevated_until) VALUES ($1, $2, now() + interval '5 minutes'), ($1, 'nominee_change', now() + interval '5 minutes')`, [mid, CLAIM_HANDOVER_STEP_UP_ACTION]);
  for (const consumed of [null, new Date()]) {
    await client.query(
      `INSERT INTO member_auth_otps (mobile_blind_index, member_id, intent, action_context, otp_hash, expires_at, consumed_at) VALUES ($1, $2, 'step_up', $3, 'h', now() + interval '3 minutes', $4)`,
      [`handover:${mid}`, mid, CLAIM_HANDOVER_STEP_UP_ACTION, consumed],
    );
  }
}
async function door(client: Client, mid: string) {
  const { rows } = await client.query<{ stepup: number; other: number; codes: number }>(
    `SELECT (SELECT count(*)::int FROM member_step_up_elevations WHERE member_id = $1 AND action_context = $2) AS stepup,
            (SELECT count(*)::int FROM member_step_up_elevations WHERE member_id = $1 AND action_context <> $2) AS other,
            (SELECT count(*)::int FROM member_auth_otps WHERE member_id = $1 AND consumed_at IS NULL) AS codes`,
    [mid, CLAIM_HANDOVER_STEP_UP_ACTION],
  );
  return rows[0];
}

describe.skipIf(!hasDatabase)('Story 6.22c — the filing code after a finding (live DB)', { timeout: 30000 }, () => {
  setupLiveDb();

  it('⛔ finding ⇒ `latest` (today’s path); rank 1 found ⇒ the survivor; nobody left ⇒ nobody; set aside ⇒ `latest` again', async () => {
    const c = await determinedClaim();
    const v = await versionsOf(c.mid);
    expect(await recipient(c.client, c.mid)).toEqual({ kind: 'latest' });
    const r = await raise(c);
    expect(await recipient(c.client, c.mid)).toEqual({ kind: 'latest' });
    await found(c, r.investigationId);
    expect(await recipient(c.client, c.mid)).toEqual({ kind: 'survivor', versionId: v.get('2:1') });
    const two = await raise(c, 2);
    await found(c, two.investigationId);
    expect(await recipient(c.client, c.mid)).toEqual({ kind: 'none', because: 'survivor' });
    const trustee = await seedTrustee(c.client);
    for (const x of [r, two]) {
      await told(c, x.investigationId, x.rootVersionId);
      await asked(c, x.investigationId, x.rootVersionId);
      await review(c, x.investigationId, x.rootVersionId, 'set_aside', trustee);
    }
    // Cleared: the person can be sent a NEW code (the ruling's own words).
    expect(await recipient(c.client, c.mid)).toEqual({ kind: 'latest' });
  });

  it('⭐ the finding names whoever has the code now ⇒ the step-up and every UNUSED code end; ⛔ anything else of the member’s', async () => {
    const c = await determinedClaim();
    await openDoor(c.client, c.mid);
    const r = await raise(c);
    expect(await door(c.client, c.mid)).toEqual({ stepup: 1, other: 1, codes: 1 });
    await found(c, r.investigationId);
    expect(await door(c.client, c.mid)).toEqual({ stepup: 0, other: 1, codes: 0 });
  });

  it('a finding against the OTHER nominee, or "did not", interrupts nobody', async () => {
    const c = await determinedClaim();
    await openDoor(c.client, c.mid);
    const one = await raise(c, 1);
    await found(c, one.investigationId, 'not_took_part');
    const two = await raise(c, 2);
    await found(c, two.investigationId);
    expect(await door(c.client, c.mid)).toEqual({ stepup: 1, other: 1, codes: 1 });
  });

  it('⭐ with every claim of the death DENIED the person found still gets ⛔ code (`-649` Q3 (c), Q7; DL9 (2) as read on 2026-12-26)', async () => {
    const c = await determinedClaim();
    const v = await versionsOf(c.mid);
    const r = await raise(c);
    await found(c, r.investigationId);
    await emitClaim(c.client, PID, c.cid, c.mid, 'verifier_review', 'denied', 'claim.verifier_denied', { actor: 'operator' });
    expect(await recipient(c.client, c.mid)).toEqual({ kind: 'survivor', versionId: v.get('2:1') });
  });

  it('⭐ …and a number corrected since that claim was determined is the one the code goes to, ⛔ the number it replaced', async () => {
    const c = await determinedClaim();
    const v = await versionsOf(c.mid);
    const r = await raise(c);
    await found(c, r.investigationId);
    await emitClaim(c.client, PID, c.cid, c.mid, 'verifier_review', 'denied', 'claim.verifier_denied', { actor: 'operator' });
    // A 6.20 correction of the survivor's entry, as an approved correction writes it.
    const all = await listNomineeDeclarationVersions(getTx().tx, PID, c.mid as never);
    const survivor = all.find((x) => x.versionId === v.get('2:1'))!;
    const [corrected] = await getTx()
      .tx.insert(schema.memberNomineeVersions)
      .values({
        memberId: c.mid as never, pariwarId: PID, rank: 2, versionNo: 2, declarationId: randomUUID(), kind: 'declared', source: 'correction',
        nameCiphertext: 'enc:v1:n', relationship: survivor.relationship, mobileCiphertext: 'enc:v1:corrected', addressCiphertext: null,
        splitPct: survivor.splitPct, recordedAt: new Date(), effectiveAt: survivor.effectiveAt, correctsVersionId: survivor.versionId,
      })
      .returning();
    expect(await recipient(c.client, c.mid)).toEqual({ kind: 'survivor', versionId: corrected!.versionId });
  });

  it('⭐ …an OPEN claim that still names the version before a correction sends to the corrected number too', async () => {
    const c = await determinedClaim();
    const v = await versionsOf(c.mid);
    const r = await raise(c);
    await found(c, r.investigationId);
    const all = await listNomineeDeclarationVersions(getTx().tx, PID, c.mid as never);
    const survivor = all.find((x) => x.versionId === v.get('2:1'))!;
    // A correction made on ANOTHER claim leaves this one's determination naming the version before it.
    const [corrected] = await getTx()
      .tx.insert(schema.memberNomineeVersions)
      .values({
        memberId: c.mid as never, pariwarId: PID, rank: 2, versionNo: 2, declarationId: randomUUID(), kind: 'declared', source: 'correction',
        nameCiphertext: 'enc:v1:n', relationship: survivor.relationship, mobileCiphertext: 'enc:v1:corrected', addressCiphertext: null,
        splitPct: survivor.splitPct, recordedAt: new Date(), effectiveAt: survivor.effectiveAt, correctsVersionId: survivor.versionId,
      })
      .returning();
    expect(await recipient(c.client, c.mid)).toEqual({ kind: 'survivor', versionId: corrected!.versionId });
  });

  it('…and with nobody left, a denied claim sends a code to ⛔ nobody', async () => {
    const c = await determinedClaim(1);
    const r = await raise(c);
    await found(c, r.investigationId);
    await emitClaim(c.client, PID, c.cid, c.mid, 'verifier_review', 'denied', 'claim.verifier_denied', { actor: 'operator' });
    expect(await recipient(c.client, c.mid)).toEqual({ kind: 'none', because: 'survivor' });
  });

  it('a failed statement under the send’s hold leaves ⛔ lock on the pooled connection', async () => {
    const c = await determinedClaim();
    const held = async () =>
      (await c.client.query<{ n: number }>("SELECT count(*)::int AS n FROM pg_locks WHERE locktype = 'advisory' AND mode = 'ShareLock' AND pid = pg_backend_pid()")).rows[0]!.n;
    await expect(
      withHandoverHold(c.client, PID, c.mid as never, () => c.client.query('SELECT no_such_column FROM claims'), { inTransaction: true }),
    ).rejects.toThrow(/no_such_column/);
    // The transaction is usable again, and the lock is gone.
    expect(await held()).toBe(0);
  });

  it('AC8 — the certificate reminder drops the person found by their ROOT; the survivor keeps their own letter', async () => {
    const c = await determinedClaim();
    await seedNomineeDetermination(c.client, PID, c.cid);
    await seedClaimContact(c.client, PID, c.cid);
    const people = async () => (await readCertificateRecipients(bindScopedDb(c.client), PID, c.cid)).people.map((p) => [p.personKey, p.position]);
    const before = await people();
    expect(before).toHaveLength(2);
    const v = await versionsOf(c.mid);
    const r = await raise(c);
    await found(c, r.investigationId);
    expect(await people()).toEqual(before.filter(([k]) => k !== `nominee:${v.get('1:1')}`));
  });
});
