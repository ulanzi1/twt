// The PUBLIC In Memoriam roll route — live DB (Story 11b.6, Task 4; AC1 (iv)(v), AC2, AC3, AC12).
//
// ⭐ Through the REAL route: the go-live hold, the per-Pariwar switch, the abuse counter, the domain read, the bounded
// Tier-1 decrypts (a real fake-KMS envelope per field), the erasure sentinel, the name form, the month-year reduction.
// ⚠ DAY-ONE EMPTY IS CORRECT: every presence leg seeds the clause pin AND a visible pool itself (⛔ no producer opens a
// drive, PREMISE 5). ⚠ Every absence leg is preceded by a presence control.

import { randomUUID } from 'node:crypto';

import { PublicInMemoriamResponse } from '@twt/contracts';
import { encryption, member as memberDomain } from '@twt/domain';
import { captureLogger } from '@twt/logger';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { encryptDeathCertificateReviewField } from '../../../src/modules/claims/death-certificate-crypto.js';
import { monthYearOf } from '../../../src/modules/public-pages/handlers.js';
import { __resetDirectoryAbuseCounters } from '../../../src/modules/public-pages/index.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';
import { seedDrives, setMode, setPublicationEnabled } from './_fixture.js';

const ROUTE = (pariwarId: string, qs = ''): string => `/api/v1/p/${pariwarId}/public-pages/in-memoriam${qs}`;
const EMPTY = '{"items":[],"hasMore":false}';

/** Run raw SQL as the suite's superuser (RLS bypassed), committed. */
async function exec(t: TestApp, text: string, params: unknown[]): Promise<void> {
  const c = await t.pool.connect();
  try {
    await c.query(text, params);
  } finally {
    c.release();
  }
}

/** The drive claim's CURRENT certificate, ACCEPTED with `date` (a real Tier-1 envelope). */
async function seedAcceptedCertificate(t: TestApp, pariwarId: string, claimCaseId: string, memberId: string, date: string) {
  const docId = randomUUID();
  const uploadId = randomUUID();
  const key = `pariwar/${pariwarId}/claim/${claimCaseId}/death_certificate/${docId}/${uploadId}`;
  await exec(
    t,
    `INSERT INTO claim_documents (claim_document_id, claim_case_id, pariwar_id, document_type, storage_object_key,
       content_type, byte_size, parity_outcome, parity_flags, ocr_confidence, verifier_review_required)
     VALUES ($1, $2, $3, 'death_certificate', $4, 'application/pdf', 1024, 'match', '{}'::jsonb, 0.9, false)`,
    [docId, claimCaseId, pariwarId, key],
  );
  await exec(
    t,
    `INSERT INTO claim_death_certificate_uploads (upload_id, claim_case_id, pariwar_id, deceased_member_id, claim_document_id,
       storage_object_key, content_type, byte_size, channel, uploaded_by_actor_id, uploaded_at, parity_outcome, parity_flags, ocr_confidence)
     VALUES ($1, $2, $3, $4, $5, $6, 'application/pdf', 1024, 'member_app', NULL, now(), 'match', '{}'::jsonb, 0.9)`,
    [uploadId, claimCaseId, pariwarId, memberId, docId, key],
  );
  const ct = await encryptDeathCertificateReviewField(date, pariwarId, t.deps.encryption);
  await exec(
    t,
    `INSERT INTO claim_death_certificate_reviews (claim_case_id, pariwar_id, deceased_member_id, upload_id, verdict,
       accepted_date_ciphertext, register_check, note_ciphertext, decided_by_actor_id, decided_by_display)
     VALUES ($1, $2, $3, $4, 'accepted', $5, 'matches', $6, $7, 'Test District Admin')`,
    [claimCaseId, pariwarId, memberId, uploadId, ct, 'enc:v1:note', randomUUID()],
  );
}

/** The member's posting at a school (back-dated a year — before any drive instant). */
async function seedSchoolPosting(t: TestApp, pariwarId: string, memberId: string, district: string, school: string) {
  const wp = randomUUID();
  await exec(t, `INSERT INTO workplace_districts (pariwar_id, district) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [pariwarId, district]);
  await exec(
    t,
    `INSERT INTO workplaces (workplace_id, pariwar_id, kind, name, district, source, created_by_actor_id)
     VALUES ($1, $2, 'school', $3, $4, 'staff', $5)`,
    [wp, pariwarId, school, district, randomUUID()],
  );
  await exec(
    t,
    `INSERT INTO member_postings (posting_id, member_id, pariwar_id, district, is_retirement, workplace_id, created_at)
     VALUES ($1, $2, $3, $4, false, $5, now() - interval '5 days')`,
    [randomUUID(), memberId, pariwarId, district, wp],
  );
}

describe.skipIf(!hasDatabase)('public In Memoriam route (Story 11b.6)', { timeout: 30000 }, () => {
  beforeEach(() => {
    __resetDirectoryAbuseCounters();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('PRESENCE + the exact key set: the full name and the district; ⛔ no id, token, ciphertext, count', async () => {
    const t = await createTestApp();
    try {
      const { pariwarId } = await seedDrives(t, [{ legalName: 'Rajesh Kumar Sharma', district: 'Lucknow', poolState: 'live', authorised: true }]);
      const res = await t.app.inject({ method: 'GET', url: ROUTE(pariwarId) });
      expect(res.statusCode).toBe(200);
      const body = PublicInMemoriamResponse.parse(res.json());
      expect(body).toEqual({ items: [{ name: 'Rajesh Kumar Sharma', district: 'Lucknow' }], hasMore: false });
      expect(Object.keys(res.json() as object).sort()).toEqual(['hasMore', 'items']);
    } finally {
      await teardown(t);
    }
  });

  it('the widened line (`-625` Q3): the month and year of death (⛔ the DAY never crosses) and the school, from the same posting', async () => {
    const t = await createTestApp();
    try {
      const { pariwarId, claimCaseIds, memberIds } = await seedDrives(t, [{ legalName: 'Sita Devi', poolState: 'closed', authorised: true }]);
      await seedSchoolPosting(t, pariwarId, memberIds[0]!, 'Jaipur', 'Govt. Sr. Sec. School, Sanganer');
      await seedAcceptedCertificate(t, pariwarId, claimCaseIds[0]!, memberIds[0]!, '2026-03-14');
      // The fixture closed the drive 2 days ago; the posting is 5 days old ⇒ it is the posting as at the close.
      const res = await t.app.inject({ method: 'GET', url: ROUTE(pariwarId) });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toEqual({
        items: [{ name: 'Sita Devi', district: 'Jaipur', deathMonthYear: '2026-03', workplaceName: 'Govt. Sr. Sec. School, Sanganer' }],
        hasMore: false,
      });
      expect(res.body).not.toContain('2026-03-14');
      expect(res.body).not.toContain('14');
    } finally {
      await teardown(t);
    }
  });

  // ⭐ Code review round 1, CR1-P2: `.trim()` leaves Unicode format controls in place. The staff workplace validator and
  // the DB accept an all-zero-width name and an interior bidi override (`workplaces_name_check` trims only spaces;
  // `member_postings.district` has no check), so the first build shipped a blank-looking detail, or one that reordered
  // the details beside it. ⭐ The visible-text normaliser the names use (`normalisePublicName`) now runs on both details:
  // nothing visible ⇒ the key is ABSENT; bidi embedding / override / isolate controls removed; the joiners KEPT.
  it('⭐ the details are VISIBLE text: an invisible-only workplace is absent, bidi overrides are removed, joiners are kept (CR1-P2)', async () => {
    const t = await createTestApp();
    try {
      const ZWJ_NAME = 'प्रज्‍ञा विद्यालय';
      const { pariwarId, memberIds } = await seedDrives(t, [
        { legalName: 'Asha Verma', district: 'Jaipur', poolState: 'live', authorised: true },
        { legalName: 'Bina Rao', district: 'Ko‮ta', poolState: 'live', authorised: true },
        { legalName: 'Chhaya Jain', district: 'Ajmer', poolState: 'live', authorised: true },
      ]);
      await seedSchoolPosting(t, pariwarId, memberIds[0]!, 'Jaipur', '​');
      await seedSchoolPosting(t, pariwarId, memberIds[1]!, 'Ko‮ta', 'Govt.‮ School⁦ Sanganer');
      await seedSchoolPosting(t, pariwarId, memberIds[2]!, 'Ajmer', ZWJ_NAME);
      const res = await t.app.inject({ method: 'GET', url: ROUTE(pariwarId) });
      expect(res.statusCode).toBe(200);
      const byName = new Map(
        PublicInMemoriamResponse.parse(res.json()).items.map((i) => [i.name, i] as const),
      );
      // ⛔ An invisible-only workplace is an ABSENT key — ⛔ never a blank segment. The district (presence) stays.
      expect(byName.get('Asha Verma')).toEqual({ name: 'Asha Verma', district: 'Jaipur' });
      // ⛔ No bidi control crosses — neither in the district nor in the workplace; the visible letters are kept.
      expect(byName.get('Bina Rao')).toEqual({ name: 'Bina Rao', district: 'Kota', workplaceName: 'Govt. School Sanganer' });
      expect(res.body).not.toMatch(/[‪-‮⁦-⁩]/u);
      // ⭐ A legitimate joiner is part of the spelling ⇒ shipped byte-for-byte.
      expect(byName.get('Chhaya Jain')).toEqual({ name: 'Chhaya Jain', district: 'Ajmer', workplaceName: ZWJ_NAME });
    } finally {
      await teardown(t);
    }
  });

  // ⭐ Story 3.20 (AC7; `-627` item 14's read) — the designation recorded at or before the drive's close, through the SAME visible-text
  // normaliser as the other details. Seeded RAW (as the superuser — the app rule would have normalised it already), so the
  // handler's own normalisation is what is tested.
  it('⭐ Story 3.20 — the designation on the wire (the drive-close instant); invisible-only ⇒ absent; bidi removed; joiners kept', async () => {
    const t = await createTestApp();
    try {
      const ZWJ = String.fromCharCode(0x200d);
      const ZWSP = String.fromCharCode(0x200b);
      const RLO = String.fromCharCode(0x202e);
      const PRAGYA = `प्रज्${ZWJ}ञा प्रधानाध्यापक`;
      const { pariwarId, memberIds } = await seedDrives(t, [
        { legalName: 'Asha Verma', district: 'Jaipur', poolState: 'closed', authorised: true },
        { legalName: 'Bina Rao', district: 'Kota', poolState: 'live', authorised: true },
        { legalName: 'Chhaya Jain', district: 'Ajmer', poolState: 'live', authorised: true },
        { legalName: 'Divya Singh', district: 'Alwar', poolState: 'live', authorised: true },
      ]);
      const designate = (memberId: string, designation: string, ago: string) =>
        exec(
          t,
          `INSERT INTO member_designations (designation_id, member_id, pariwar_id, designation, created_at) VALUES ($1, $2, $3, $4, now() - $5::interval)`,
          [randomUUID(), memberId, pariwarId, designation, ago],
        );
      // Asha: a value as at the close (5 days old), and a NEWER one recorded after the drive closed (1 day — the fixture closes 2 days ago).
      await designate(memberIds[0]!, 'सहायक अध्यापक', '5 days');
      await designate(memberIds[0]!, 'प्रधानाध्यापक', '1 day');
      await designate(memberIds[1]!, `Head${RLO} Teacher`, '5 days');
      await designate(memberIds[2]!, `${ZWSP}${ZWSP}`, '5 days');
      await designate(memberIds[3]!, PRAGYA, '5 days');
      const res = await t.app.inject({ method: 'GET', url: ROUTE(pariwarId) });
      expect(res.statusCode).toBe(200);
      const byName = new Map(PublicInMemoriamResponse.parse(res.json()).items.map((i) => [i.name, i] as const));
      expect(byName.get('Asha Verma')).toEqual({ name: 'Asha Verma', district: 'Jaipur', designation: 'सहायक अध्यापक' });
      expect(byName.get('Bina Rao')).toEqual({ name: 'Bina Rao', district: 'Kota', designation: 'Head Teacher' });
      expect(byName.get('Chhaya Jain')).toEqual({ name: 'Chhaya Jain', district: 'Ajmer' });
      expect(byName.get('Divya Singh')).toEqual({ name: 'Divya Singh', district: 'Alwar', designation: PRAGYA });
    } finally {
      await teardown(t);
    }
  });

  it('Story 7.12 (AC7; DL7) — marking a drive Verified does ⛔ not change the district shown with it', async () => {
    const t = await createTestApp();
    try {
      const { pariwarId, poolIds, memberIds } = await seedDrives(t, [
        { legalName: 'Sita Devi', district: 'Lucknow', poolState: 'closed', authorised: true }, // closed two days ago
      ]);
      const roll = async () => PublicInMemoriamResponse.parse((await t.app.inject({ method: 'GET', url: ROUTE(pariwarId) })).json()).items;
      const before = await roll();
      expect(before).toEqual([{ name: 'Sita Devi', district: 'Lucknow' }]);
      // Corrected yesterday — after the close. Then the drive settles today, which is after the correction.
      await exec(
        t,
        `INSERT INTO member_postings (member_id, pariwar_id, district, created_at) VALUES ($1, $2, 'Kanpur', now() - interval '1 day')`,
        [memberIds[0]!, pariwarId],
      );
      expect(await roll()).toEqual(before);
      await exec(
        t,
        `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, 'pool.settled', '{}'::jsonb, 2, $2)`,
        [poolIds[0]!, pariwarId],
      );
      expect(await roll()).toEqual(before);
    } finally {
      await teardown(t);
    }
  });

  it('`-625` Q2 B — the Pariwar’s name form: shielded ⇒ first name + initial; a MONONYM under it is LEFT OUT, shown whole under full name', async () => {
    const t = await createTestApp();
    try {
      const { pariwarId } = await seedDrives(t, [
        { legalName: 'Rajesh Kumar Sharma', poolState: 'live', authorised: true },
        { legalName: 'Kamla', poolState: 'live', authorised: true },
      ]);
      const full = (await t.app.inject({ method: 'GET', url: ROUTE(pariwarId) })).json() as PublicInMemoriamResponse;
      expect(full.items.map((i) => i.name).sort()).toEqual(['Kamla', 'Rajesh Kumar Sharma']);
      await setMode(t, pariwarId, 'shielded_name');
      const shielded = (await t.app.inject({ method: 'GET', url: ROUTE(pariwarId) })).json() as PublicInMemoriamResponse;
      expect(shielded.items.map((i) => i.name)).toEqual(['Rajesh S.']);
    } finally {
      await teardown(t);
    }
  });

  it('⛔ the erasure sentinel and an undecryptable name are LEFT OUT — ⛔ never a blank or placeholder line; the rest stay', async () => {
    const t = await createTestApp();
    try {
      const { pariwarId, memberIds } = await seedDrives(t, [
        { legalName: 'Asha Verma', poolState: 'live', authorised: true },
        { legalName: 'Erased Person', poolState: 'live', authorised: true },
        { legalName: 'Corrupt Envelope', poolState: 'live', authorised: true },
      ]);
      await exec(t, `UPDATE member_kyc_profiles SET name_ciphertext = $1 WHERE member_id = $2`, [
        await encryption.encryptKycField(memberDomain.ANONYMIZED_SENTINEL, pariwarId, t.deps.encryption),
        memberIds[1],
      ]);
      await exec(t, `UPDATE member_kyc_profiles SET name_ciphertext = 'not-a-valid-ciphertext' WHERE member_id = $1`, [memberIds[2]]);
      const res = await t.app.inject({ method: 'GET', url: ROUTE(pariwarId) });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toEqual({ items: [{ name: 'Asha Verma' }], hasMore: false });
      expect(res.body).not.toContain('anonymized');
    } finally {
      await teardown(t);
    }
  });

  it('⭐ the FOUR empty causes answer the IDENTICAL bytes — the hold off, the switch off, the inert Pariwar, nobody listed', async () => {
    const off = await createTestApp({ env: { IN_MEMORIAM_ENABLED: '0' } });
    const t = await createTestApp();
    try {
      expect(off.deps.config.inMemoriamEnabled).toBe(false);
      expect(t.deps.config.inMemoriamEnabled).toBe(true);
      const listed = await seedDrives(t, [{ legalName: 'Asha Verma', poolState: 'live', authorised: true }]);
      // PRESENCE first: the same Pariwar names Asha on the ON app.
      expect((await t.app.inject({ method: 'GET', url: ROUTE(listed.pariwarId) })).json()).toEqual({
        items: [{ name: 'Asha Verma' }],
        hasMore: false,
      });
      const holdOff = await off.app.inject({ method: 'GET', url: ROUTE(listed.pariwarId) });
      const pulled = await seedDrives(t, [{ legalName: 'Asha Verma', poolState: 'live', authorised: true }]);
      await setPublicationEnabled(t, pulled.pariwarId, false);
      const switchOff = await t.app.inject({ method: 'GET', url: ROUTE(pulled.pariwarId) });
      const inert = await seedDrives(t, [{ legalName: 'Asha Verma', poolState: 'live' }]);
      const inertRes = await t.app.inject({ method: 'GET', url: ROUTE(inert.pariwarId) });
      const nobody = await t.app.inject({ method: 'GET', url: ROUTE(randomUUID()) });
      for (const r of [holdOff, switchOff, inertRes, nobody]) {
        expect(r.statusCode).toBe(200);
        expect(r.body).toBe(EMPTY);
      }
    } finally {
      await teardown(off);
      await teardown(t);
    }
  });

  it('AC12 — the inert state is LOGGED (server only) and the response bytes are the same with and without the log', async () => {
    const t = await createTestApp();
    const cap = captureLogger();
    const restore = cap.install();
    try {
      const inert = await seedDrives(t, [{ legalName: 'Asha Verma', poolState: 'live' }]);
      // Pinned, but nobody accepted ⇒ empty for a PER-MEMBER reason ⇒ ⛔ no inert line.
      const pinned = await seedDrives(t, [
        { legalName: 'Pinned Holder', poolState: 'spawned', authorised: true },
        { legalName: 'Never Accepted', poolState: 'live' },
      ]);
      cap.clear();
      const a = await t.app.inject({ method: 'GET', url: ROUTE(inert.pariwarId) });
      expect(cap.find('in-memoriam: PROVISIONING-INERT')).toHaveLength(1);
      cap.clear();
      const b = await t.app.inject({ method: 'GET', url: ROUTE(pinned.pariwarId) });
      expect(cap.find('in-memoriam: PROVISIONING-INERT')).toHaveLength(0);
      expect(a.body).toBe(EMPTY);
      expect(b.body).toBe(EMPTY);
      expect(a.body).not.toContain('INERT');
    } finally {
      restore();
      await teardown(t);
    }
  });

  it('AC3 — paging: `hasMore` from the look-ahead; past the end is 200 empty; ⛔ no total', async () => {
    const t = await createTestApp();
    try {
      const { pariwarId } = await seedDrives(t, [
        { legalName: 'Asha Verma', poolState: 'live', authorised: true },
        { legalName: 'Bina Rao', poolState: 'live', authorised: true },
      ]);
      const p1 = (await t.app.inject({ method: 'GET', url: ROUTE(pariwarId, '?limit=1&page=1') })).json() as PublicInMemoriamResponse;
      const p2 = (await t.app.inject({ method: 'GET', url: ROUTE(pariwarId, '?limit=1&page=2') })).json() as PublicInMemoriamResponse;
      const p3 = await t.app.inject({ method: 'GET', url: ROUTE(pariwarId, '?limit=1&page=3') });
      expect(p1.items).toHaveLength(1);
      expect(p1.hasMore).toBe(true);
      expect(p2.items).toHaveLength(1);
      expect(p2.hasMore).toBe(false);
      expect(new Set([p1.items[0]!.name, p2.items[0]!.name])).toEqual(new Set(['Asha Verma', 'Bina Rao']));
      expect(p3.statusCode).toBe(200);
      expect(p3.body).toBe(EMPTY);
    } finally {
      await teardown(t);
    }
  });

  it('AC3 — the district filter (exact, trimmed, case-folded)', async () => {
    const t = await createTestApp();
    try {
      const { pariwarId } = await seedDrives(t, [
        { legalName: 'Asha Verma', district: 'Jaipur', poolState: 'live', authorised: true },
        { legalName: 'Bina Rao', district: 'Kota', poolState: 'live', authorised: true },
      ]);
      const r = (await t.app.inject({ method: 'GET', url: ROUTE(pariwarId, '?district=%20jaipur%20') })).json();
      expect(r).toEqual({ items: [{ name: 'Asha Verma', district: 'Jaipur' }], hasMore: false });
    } finally {
      await teardown(t);
    }
  });

  // ── Code review round 2, CR2-P3 — a KMS outage is ⛔ never served (and edge-cached) as an empty roll ──────────────
  // ⚠ The handler's doc-block promises it for BOTH decrypts (the name, then the month and year); until this round no
  // test drove either, so deleting either `throw err` left the suite green. ⭐ Each outage leg sits beside a per-envelope
  // control: gRPC `INVALID_ARGUMENT` (3) is KMS rejecting THIS envelope ⇒ the entry / the date is left out, the page is 200.

  it('⭐ a KMS OUTAGE on the NAME decrypt refuses the page — ⛔ never `{ items: [], hasMore: false }`; a per-envelope rejection (code 3) leaves the entry out', async () => {
    const t = await createTestApp();
    try {
      const { pariwarId } = await seedDrives(t, [
        { legalName: 'Asha Verma', poolState: 'live', authorised: true },
        { legalName: 'Bina Rao', poolState: 'live', authorised: true },
      ]);
      // CONTROL: the same two entries answer 200 with both names.
      const ok = await t.app.inject({ method: 'GET', url: ROUTE(pariwarId) });
      expect(ok.statusCode).toBe(200);
      expect((ok.json() as PublicInMemoriamResponse).items).toHaveLength(2);
      // The per-envelope control: ONE name's envelope is rejected (code 3) ⇒ that entry is left out, the other stays, 200.
      vi.spyOn(t.deps.encryption.kms, 'decryptDek').mockRejectedValueOnce(
        Object.assign(new Error('3 INVALID_ARGUMENT: aad mismatch'), { code: 3 }),
      );
      const perEnvelope = await t.app.inject({ method: 'GET', url: ROUTE(pariwarId) });
      expect(perEnvelope.statusCode).toBe(200);
      expect((perEnvelope.json() as PublicInMemoriamResponse).items).toHaveLength(1);
      vi.restoreAllMocks();
      // THE OUTAGE: ONE of two decrypts meets UNAVAILABLE (gRPC 14) ⇒ the page is refused.
      const nameOutage = vi
        .spyOn(t.deps.encryption.kms, 'decryptDek')
        .mockRejectedValueOnce(Object.assign(new Error('14 UNAVAILABLE: kms'), { code: 14 }));
      const outage = await t.app.inject({ method: 'GET', url: ROUTE(pariwarId) });
      // ⭐ CR3-P3: the 500 is the KMS outage's — the spy WAS consumed — and it is an error body, ⛔ never a roll.
      expect(nameOutage).toHaveBeenCalled();
      expect(outage.statusCode).toBe(500);
      expect(outage.json()).not.toHaveProperty('items');
      expect(outage.body).not.toContain('Asha');
      expect(outage.body).not.toContain('Bina');
    } finally {
      await teardown(t);
    }
  });

  it('⭐ a KMS OUTAGE on the DATE decrypt refuses the page — ⛔ never a quiet "no date"; a per-envelope rejection (code 3) leaves only the date out', async () => {
    const t = await createTestApp();
    try {
      const { pariwarId, claimCaseIds, memberIds } = await seedDrives(t, [{ legalName: 'Sita Devi', poolState: 'closed', authorised: true }]);
      await seedAcceptedCertificate(t, pariwarId, claimCaseIds[0]!, memberIds[0]!, '2026-03-14');
      // CONTROL: the date shows.
      const ok = await t.app.inject({ method: 'GET', url: ROUTE(pariwarId) });
      expect(ok.json()).toEqual({ items: [{ name: 'Sita Devi', deathMonthYear: '2026-03' }], hasMore: false });

      let failedAt = 0;
      /** Let the first `decryptDek` (the name) through; fail the SECOND (the date) with `err`. */
      const failTheSecond = (err: Error): void => {
        const real = t.deps.encryption.kms.decryptDek.bind(t.deps.encryption.kms);
        let n = 0;
        failedAt = 0;
        vi.spyOn(t.deps.encryption.kms, 'decryptDek').mockImplementation(async (...a: Parameters<typeof real>) => {
          n += 1;
          if (n === 2) {
            failedAt = n;
            throw err;
          }
          return real(...a);
        });
      };
      // The per-envelope control: the date's envelope is rejected ⇒ the NAME stays, the date is absent, 200.
      failTheSecond(Object.assign(new Error('3 INVALID_ARGUMENT: aad mismatch'), { code: 3 }));
      const perEnvelope = await t.app.inject({ method: 'GET', url: ROUTE(pariwarId) });
      expect(perEnvelope.statusCode).toBe(200);
      expect(perEnvelope.json()).toEqual({ items: [{ name: 'Sita Devi' }], hasMore: false });
      vi.restoreAllMocks();
      // THE OUTAGE on the date ⇒ the page is refused.
      failTheSecond(Object.assign(new Error('14 UNAVAILABLE: kms'), { code: 14 }));
      const outage = await t.app.inject({ method: 'GET', url: ROUTE(pariwarId) });
      // ⭐ CR3-P3: the injected failure WAS reached (the second decrypt, the date's — the per-envelope control above uses the
      // SAME mechanism and shows the name staying), and the answer is an error body, ⛔ never a roll.
      expect(failedAt).toBe(2);
      expect(outage.statusCode).toBe(500);
      expect(outage.json()).not.toHaveProperty('items');
      expect(outage.body).not.toContain('Sita');
    } finally {
      await teardown(t);
    }
  });

  // ── Code review round 2, CR2-P4 — the abuse counter is WIRED to the roll, on its OWN partition (IM6) ─────────────
  it('⭐ the abuse rules RUN ON THE ROLL — a deep page emits `directory.abuse_suspected` named `in-memoriam:`; a first page emits nothing', async () => {
    const t = await createTestApp();
    try {
      const { pariwarId } = await seedDrives(t, [{ legalName: 'Asha Verma', poolState: 'live', authorised: true }]);
      const headers = { 'x-forwarded-for': '203.0.113.91' };
      // CONTROL: an ordinary first read trips nothing.
      const first = await t.app.inject({ method: 'GET', url: ROUTE(pariwarId, '?page=1'), headers });
      expect(first.statusCode).toBe(200);
      expect(t.auditSink.ofType('directory.abuse_suspected')).toHaveLength(0);
      // A deep page is a SIGNAL, ⛔ not a block: still 200, and the locator leads with the SURFACE.
      const deep = await t.app.inject({ method: 'GET', url: ROUTE(pariwarId, '?page=90'), headers });
      expect(deep.statusCode).toBe(200);
      const lines = t.auditSink.ofType('directory.abuse_suspected');
      expect(lines.length).toBeGreaterThanOrEqual(1);
      expect(lines[0]?.resourceLocator).toMatch(/^in-memoriam:deep_page_access:p90:l\d+$/);
      // ⛔ Its own partition: nothing was counted under the directory or the drive index.
      expect(lines.some((l) => /^(member-directory|sahyog-drive):/.test(String(l.resourceLocator)))).toBe(false);
      // ⛔ One deep request is a POSITION signal, ⛔ not pagination velocity (`-145` cl.4 split the two) — the rate rule did not fire.
      expect(lines.some((l) => String(l.resourceLocator).includes('rapid_pagination'))).toBe(false);
    } finally {
      await teardown(t);
    }
  });

  it('AC3 — refusals: an unknown parameter, `format=csv`, `name`, a limit over the cap, a page past the horizon ⇒ 400', async () => {
    const t = await createTestApp();
    try {
      const pariwarId = randomUUID();
      for (const qs of ['?format=csv', '?all=1', '?name=Asha', '?limit=51', '?page=201', '?page=0', '?sort=district']) {
        const r = await t.app.inject({ method: 'GET', url: ROUTE(pariwarId, qs) });
        expect(r.statusCode, qs).toBe(400);
      }
      expect((await t.app.inject({ method: 'GET', url: ROUTE(pariwarId, '?limit=50&page=200') })).statusCode).toBe(200);
    } finally {
      await teardown(t);
    }
  });

  it('`monthYearOf` keeps the month and year and refuses anything that is not a real `YYYY-MM-DD`', () => {
    expect(monthYearOf('2026-03-14')).toBe('2026-03');
    expect(monthYearOf(' 2025-12-31 ')).toBe('2025-12');
    for (const bad of ['2026-13-01', '2026-03', '14-03-2026', '2026-3-14', '', 'garbage', '2026-03-32']) {
      expect(monthYearOf(bad), bad).toBeNull();
    }
  });
});
