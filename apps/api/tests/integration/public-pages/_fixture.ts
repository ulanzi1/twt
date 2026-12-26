// The PUBLIC Sahyog Drive's integration fixture — extracted from `sahyog-drive.spec.ts` by Story 11b.8 (Task 5.1) so the
// Real Data Test seeder (`apps/api/tests/real-data-test/real-data-world.test.ts`) builds its 300+-drive world through the SAME
// helper the spec proves, ⛔ not a second copy that can drift. Extracted BEHAVIOUR-NEUTRAL: with none of the new options set,
// every write below is byte-for-byte what the spec's module-local `seedDrives` wrote (a fresh `randomUUID()` Pariwar, every
// close at `now() - interval '2 days'`, every posting at `now() - interval '10 days'`, `pool_index = poolIds.length`, a fresh
// `cycle_id` per pool, ⛔ no nominee bank row unless one of the three nominee options below is passed).
//
// ⭐ The options Story 11b.8 added (DL5 — the world must look like a Pariwar's real history, ⛔ one cycle closed in one instant):
//   · `opts.pariwarId` — seed INTO an existing Pariwar (chunked calls build one world). The clause-pinning T&C version is then
//     REUSED when one already exists for the Pariwar (the partial unique index allows ONE in-force version per Pariwar);
//   · per drive `closedAt` — the close/settle event's instant, with the district posting back-dated 10 days BEFORE it
//     (`DECEASED_DISTRICT` is frozen as of the close: a posting after it renders "Not recorded");
//   · per drive `cycleId` + `poolIndex` — the pool index runs PER CYCLE (A, B, C …), ⛔ not one counter across the world;
//   · `nomineeName` (already present — Story 11b.14) is the nominee's account-holder name, a real Tier-1 ciphertext — since
//     Story 11b.23 (2026-12-26) under the class the ONLY real writer uses (`claim_nominee_bank`, `encryptNomineeBankField`).
//     Before that it was `member_kyc`, a value production can never hold, and it hid that both drive lists read the wrong class.
// Explicit values only. Live DB (callers guard with `describe.skipIf`).

import { randomUUID } from 'node:crypto';

import { encryption, ids, kyc, member as memberDomain, pool, schema } from '@twt/domain';

import { encryptNomineeBankField } from '../../../src/modules/claims/nominee-bank-crypto.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import type { TestApp } from '../_setup.js';

// ⭐⭐ MIGRATED BY STORY 11b.9 — the fixtures now seed the basis the surface ACTUALLY reads.
// 11b.1 made a name render by inserting a `sahyog_drive_publication` consent row (the family's
// claim-time tick-box). `2026-08-28-160` cl.3-5 DE-AUTHORISED that: the authority is the DECEASED
// MEMBER'S OWN valid `tc_acceptance` whose accepted T&C version PINS the post-death publication
// clause. ⇒ these fixtures seed a T&C version + the clause + the pin + the acceptance.
// ⛔ NO TEST HERE HARDCODES THE CLAUSE-ID LITERAL — it comes from
// `pool.SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID`, so counsel's final value (story D3) is a one-line
// change in the domain and ⛔ zero changes here.
// ⚠ A clause row is test-database-only (`pool/public-read.ts`, beside the constant): ⛔ never in a real environment.

/** What `nomineeCiphertextCorrupt` stores: not an envelope, so no class and no key can read it. */
export const CORRUPT_NOMINEE_CIPHERTEXT = 'not-a-valid-ciphertext';

export interface SeedDriveSpec {
  legalName: string;
  district?: string;
  // ⭐ Story 11b.14 — `'spawned'` added so the PURE DENY can be asserted at the READ. ⚠ It cannot
  // be reached by UPDATE: `pools.current_state` is projector-only (7.1 AC5), so it is SEEDED.
  poolState?: 'closed' | 'settled' | 'live' | 'spawned';
  /** Give the deceased member the full publication basis (acceptance + pinned clause). */
  authorised?: boolean;
  /** Seed the acceptance as granted-then-REVOKED (which must read exactly like never-granted). */
  revoked?: boolean;
  /**
   * ⛔ Seed the RETIRED `sahyog_drive_publication` consent, granted and valid — and ⛔ nothing else.
   * ⭐ The de-authorisation proof: this must name NOTHING on its own (story D2).
   */
  retiredConsentOnly?: boolean;
  canonicalIdentifier?: string;
  /** Story 11b.10 — pin the drive's PUBLIC ADDRESS token (default: a fresh unique one). */
  publicToken?: string;
  /**
   * ⭐⭐ Story 11b.14 (AC7(b)) — the NOMINEE's account-holder name, stored as a REAL Tier-1
   * ciphertext so `handlers.ts`'s decrypt branch actually EXECUTES. Encrypted with `encryptNomineeBankField`, the real
   * writer's own helper (class `claim_nominee_bank`) — ⛔ never `encryptKycField` (Story 11b.23), except when
   * {@link nomineeNameWrongClass} asks for exactly that value.
   *
   * ⚠⛔ **IT DID ⛔ NOT EXIST UNTIL THE 2026-09-07 REVIEW.** `SeedDriveSpec` carried ⛔ no nominee
   * option at all, so every drive in this suite had `nomineeAccountHolderNameCiphertext === null`,
   * the `if (… !== null)` branch was ⛔ NEVER entered, and the AC7(b) p95 below measured the
   * **PRE-STORY** index while reporting itself as the post-story figure. ⛔ Leave this unset and
   * the decrypt is ⛔ not exercised at the API level at all.
   *
   * ⭐ Unset (the default) is the 6.8 **AC3** ABSENCE SIGNAL: bank details were never collected, so ⛔ no bank row is
   * written. ⚠ Unless a failure option below is set: either one writes a bank row ON ITS OWN, with or without this name.
   * ⭐ `'\u0000invalid'` is ⛔ not special-cased here — pass {@link nomineeCiphertextCorrupt} to
   * exercise the *"OMIT THE NAME, ⛔ KEEP THE ROW"* arm.
   */
  nomineeName?: string;
  /**
   * ⭐ Store an UNDECRYPTABLE ciphertext, to exercise the ruled failure posture: the row SURVIVES
   * and ⛔ only the name is omitted (`handlers.ts` — *"OMIT THE NAME, KEEP THE ROW"*).
   * ⚠ It writes a bank row even when {@link nomineeName} is unset, holding {@link CORRUPT_NOMINEE_CIPHERTEXT}; a name passed with it is
   * ⛔ not stored, and it wins over {@link nomineeNameWrongClass}.
   */
  nomineeCiphertextCorrupt?: boolean;
  /**
   * Story 11b.23 — encrypt the SAME name as `member_kyc` (`encryptKycField`), a value the real writer can never produce.
   * ⛔ It exists ONLY for that story's AC 4(b): both drive lists must show NO name for it. Never use it to make a name appear.
   * ⚠ It writes a bank row even when {@link nomineeName} is unset (a default name is then encrypted).
   */
  nomineeNameWrongClass?: boolean;
  /**
   * ⭐ Story 11b.8 — the close/settle event's instant (default: `now() - interval '2 days'`, the extracted behaviour). The
   * district posting is then back-dated to 10 days BEFORE this instant (default: `now() - interval '10 days'`). Ignored for a
   * `live` / `spawned` pool, which has ⛔ no close event.
   */
  closedAt?: Date;
  /** ⭐ Story 11b.8 — the pool's cycle (default: a fresh `randomUUID()` per pool, the extracted behaviour). */
  cycleId?: string;
  /** ⭐ Story 11b.8 — the 0-based index WITHIN the cycle (default: `poolIds.length`, the extracted behaviour). */
  poolIndex?: number;
}

export interface SeededDrives {
  readonly pariwarId: string;
  /** In `drives` order. */
  readonly poolIds: string[];
  /** The deceased member of each drive, in `drives` order. */
  readonly memberIds: string[];
  /** The approved claim of each drive, in `drives` order. */
  readonly claimCaseIds: string[];
}

/** Seed a Pariwar with drives, each with a real encrypted deceased-member name. */
export async function seedDrives(
  t: Pick<TestApp, 'deps'>,
  drives: SeedDriveSpec[],
  opts: { pariwarId?: string } = {},
): Promise<SeededDrives> {
  const pariwarId = opts.pariwarId ?? randomUUID();
  const scopeTx = await openScopeTx(t.deps, pariwarId);
  const poolIds: string[] = [];
  const memberIds: string[] = [];
  const claimCaseIds: string[] = [];
  /** The Pariwar's single effective, clause-pinning T&C version — minted on first need. */
  let pinnedTcVersionId: string | null = null;
  try {
    if (opts.pariwarId !== undefined) {
      // ⭐ Story 11b.8 — a chunked seed calls this more than once into ONE Pariwar: REUSE the clause-pinning T&C version a
      // previous call minted (the partial unique index allows ONE in-force version per Pariwar). ⛔ Never reached by a fresh
      // Pariwar, so the extracted behaviour is unchanged.
      const existing = await scopeTx.client.query<{ tc_version_id: string }>(
        `SELECT pc.tc_version_id
           FROM terms_and_conditions_pinned_clauses pc
           JOIN clause_versions cv ON cv.clause_version_id = pc.clause_version_id
          WHERE pc.pariwar_id = $1 AND cv.clause_id = $2
          LIMIT 1`,
        [pariwarId, pool.SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID],
      );
      pinnedTcVersionId = existing.rows[0]?.tc_version_id ?? null;
    }
    const pid = ids.pariwarId(pariwarId);
    for (const d of drives) {
      const memberId = randomUUID();
      const claimCaseId = randomUUID();
      const poolId = randomUUID();
      const closedAtIso = d.closedAt?.toISOString() ?? null;

      await scopeTx.client.query(
        `INSERT INTO members (member_id, pariwar_id, state, state_event_version)
         VALUES ($1, $2, 'active', 1)`,
        [memberId, pariwarId],
      );
      await scopeTx.tx.insert(schema.memberKycProfiles).values({
        memberId: ids.memberId(memberId),
        pariwarId: pid,
        nameCiphertext: await encryption.encryptKycField(d.legalName, pariwarId, t.deps.encryption),
        dobCiphertext: await encryption.encryptKycField('1970-01-15', pariwarId, t.deps.encryption),
        verificationStrength: 'aadhaar_kyc',
        source: 'digilocker',
      });
      if (d.district !== undefined) {
        await scopeTx.client.query(
          // ⚠ BACK-DATED at Story 11b.3, ⛔ and this is not cosmetic. `DECEASED_DISTRICT` is FROZEN
          // AS OF THE DRIVE'S CLOSE INSTANT ("the Archive section is a permanent record", the
          // 2026-08-26 review finding), so a posting created AFTER the close is correctly EXCLUDED.
          // Once the fixture began seeding a real close event (see above), a `now()` posting fell on
          // the wrong side of that boundary and every district assertion went null.
          // ⭐ The freeze is the PRODUCT behaviour working; the fixture is what was wrong.
          // ⭐ Story 11b.8 — with a per-drive `closedAt`, the posting is 10 days before THAT instant.
          `INSERT INTO member_postings (posting_id, member_id, pariwar_id, district, is_retirement, created_at)
           VALUES ($1, $2, $3, $4, false, COALESCE($5::timestamptz, now()) - interval '10 days')`,
          [randomUUID(), memberId, pariwarId, d.district, closedAtIso],
        );
      }
      await scopeTx.client.query("SET LOCAL app.claim_state_writer = 'on'");
      await scopeTx.client.query(
        `INSERT INTO claims (claim_case_id, pariwar_id, deceased_member_id, intake_channels,
                             current_state, state_event_version)
         VALUES ($1, $2, $3, ARRAY['member_app']::claim_intake_channel[], 'approved', 1)`,
        [claimCaseId, pariwarId, memberId],
      );
      await scopeTx.client.query("SET LOCAL app.claim_state_writer = 'off'");

      await scopeTx.client.query("SET LOCAL app.pool_state_writer = 'on'");
      await scopeTx.client.query(
        // ⚠ `public_token` (Story 11b.10) is NOT NULL with a GLOBAL unique index. The seed derives
        // it from a fresh UUID purely for suite-wide collision-freedom; ⛔ the PRODUCTION mint is
        // CSPRNG-random and is ⛔ never derived from any pool fact (D2).
        `INSERT INTO pools (pool_id, pariwar_id, cycle_id, claim_case_id, pool_index,
                            pool_canonical_identifier, support_category, benefit_mechanism,
                            fixed_amount, current_state, state_event_version, public_token)
         VALUES ($1, $2, $3, $4, $5, $6, 'death_support', 'pool', 100, $7, 1, $8)`,
        [
          poolId,
          pariwarId,
          d.cycleId ?? randomUUID(),
          claimCaseId,
          d.poolIndex ?? poolIds.length,
          d.canonicalIdentifier ?? `P-2026-08-${randomUUID().slice(0, 6)}`,
          d.poolState ?? 'closed',
          d.publicToken ?? `tok-${randomUUID()}`,
        ],
      );
      await scopeTx.client.query("SET LOCAL app.pool_state_writer = 'off'");

      // ⭐⭐ THE NOMINEE'S BANK ROW — Story 11b.14 (AC7). ⛔ Seeded ONLY when asked, so the default
      // shape (no bank details) stays the 6.8 AC3 absence signal every other test in this file
      // relies on. ⭐ The holder name is a REAL Tier-1 ciphertext (or a deliberately corrupt one),
      // so the handler's decrypt runs for real rather than being skipped by a null.
      if (d.nomineeName !== undefined || d.nomineeCiphertextCorrupt === true || d.nomineeNameWrongClass === true) {
        const holderName = d.nomineeName ?? 'Sunita Devi Sharma';
        const holderCiphertext =
          d.nomineeCiphertextCorrupt === true
            ? CORRUPT_NOMINEE_CIPHERTEXT
            : d.nomineeNameWrongClass === true
              ? await encryption.encryptKycField(holderName, pariwarId, t.deps.encryption)
              : await encryptNomineeBankField(holderName, pariwarId, t.deps.encryption);
        await scopeTx.client.query(
          `INSERT INTO claim_nominee_bank_accounts
             (claim_case_id, pariwar_id, account_rank, account_holder_name_ciphertext,
              account_number_ciphertext, ifsc_ciphertext, bank_name, branch)
           VALUES ($1, $2, 1, $3, $4, $5, 'Test Bank', 'Test Branch')`,
          [claimCaseId, pariwarId, holderCiphertext, 'ct-acct-1', 'ct-ifsc-1'],
        );
      }

      // ⭐⭐ THE CLOSE/SETTLE EVENT — ADDED AT STORY 11b.3, AND ITS ABSENCE WAS A REAL DEFECT.
      // ⚠⛔ These fixtures previously seeded pools with ⛔ NO `pool.closed` / `pool.settled` event at
      // all, so `driveClosedAt` was `null` on EVERY row and the handler's
      // `row.driveClosedAt.toISOString()` branch was ⛔ NEVER EXECUTED. ⇒ the suite was green over a
      // branch it could not reach, while `GET /sahyog` returned **HTTP 500 for every real closed
      // drive in production** — the raw `sql` fragment hands back an ISO STRING, not the `Date` its
      // declared type claims (`pool/public-read.ts` `coerceDriveInstant`).
      // ⛔ Do NOT remove this insert to "simplify a fixture": it is what makes the whole suite
      // exercise the shipped code path rather than a null-only sub-path of it.
      const closeEventType = (d.poolState ?? 'closed') === 'settled' ? 'pool.settled' : 'pool.closed';
      // ⚠ A `live` or `spawned` pool has ⛔ no close/settle event — that is the whole point of both.
      if ((d.poolState ?? 'closed') !== 'live' && (d.poolState ?? 'closed') !== 'spawned') {
        await scopeTx.client.query(
          `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id, occurred_at)
           VALUES ($1, $2, '{}'::jsonb, 1, $3, COALESCE($4::timestamptz, now() - interval '2 days'))`,
          [poolId, closeEventType, pariwarId, closedAtIso],
        );
      }

      if (d.authorised === true || d.revoked === true) {
        // ⭐ ONE effective T&C version PER PARIWAR, minted lazily — ⛔ not one per member.
        // `terms_and_conditions_versions_pariwar_current_uq` is a PARTIAL UNIQUE index allowing at
        // most ONE open-ended (currently-in-force) version per Pariwar, so a per-member version
        // would 23505 the moment two members in one Pariwar were authorised. ⚠ It is also what
        // production looks like: a Pariwar has one effective T&C and MANY members accept it.
        // ⇒ what varies per member is the ACCEPTANCE row, which is exactly where the basis lives.
        if (pinnedTcVersionId === null) {
          pinnedTcVersionId = randomUUID();
          const clauseVersionId = randomUUID();
          await scopeTx.client.query(
            `INSERT INTO terms_and_conditions_versions
               (tc_version_id, pariwar_id, version, body_markdown, body_html_rendered,
                effective_from, legal_review_status)
             VALUES ($1, $2, 1, '# Terms', '<h1>Terms</h1>', now() - interval '1 day', 'approved')`,
            [pinnedTcVersionId, pariwarId],
          );
          await scopeTx.client.query(
            `INSERT INTO clause_versions
               (clause_version_id, clause_id, pariwar_id, version, effective_date, payload,
                benefit_mechanism)
             VALUES ($1, $2, $3, 1, now() - interval '1 day', '{}'::jsonb, 'pool')`,
            [clauseVersionId, pool.SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID, pariwarId],
          );
          await scopeTx.client.query(
            `INSERT INTO terms_and_conditions_pinned_clauses
               (tc_version_id, clause_version_id, pariwar_id)
             VALUES ($1, $2, $3)`,
            [pinnedTcVersionId, clauseVersionId, pariwarId],
          );
        }
        // The acceptance, exactly as `member-terms.handlers.ts` writes it: the SERVER-resolved
        // `tc_version_id` goes in `consent_artifact_ref`. ⛔ If that writer ever stores anything
        // else there, the predicate returns false for every member — silently.
        await scopeTx.client.query(
          `INSERT INTO consent_records (pariwar_id, subject_id, consent_type, consent_artifact_ref,
                                        granted_via_actor, consent_payload, granted_at, revoked_at)
           VALUES ($1, $2, 'tc_acceptance', $3, 'member_self', '{}'::jsonb,
                   now() - interval '1 day', $4)`,
          [pariwarId, memberId, pinnedTcVersionId, d.revoked === true ? new Date() : null],
        );
      }

      if (d.retiredConsentOnly === true) {
        // ⛔ The 11b.1 gate, granted and valid — and DE-AUTHORISED. It must name nothing.
        await scopeTx.client.query(
          `INSERT INTO consent_records (pariwar_id, subject_id, consent_type, granted_via_actor,
                                        consent_payload, granted_at, revoked_at)
           VALUES ($1, $2, 'sahyog_drive_publication', 'member_self', '{}'::jsonb,
                   now() - interval '1 day', NULL)`,
          [pariwarId, memberId],
        );
      }
      poolIds.push(poolId);
      memberIds.push(memberId);
      claimCaseIds.push(claimCaseId);
    }
    await closeScopeTx(scopeTx, true);
  } catch (err) {
    await closeScopeTx(scopeTx, false);
    throw err;
  }
  return { pariwarId, poolIds, memberIds, claimCaseIds };
}

/** Set the Pariwar's public-name presentation mode through the GOVERNED write path. */
export async function setMode(
  t: Pick<TestApp, 'deps'>,
  pariwarId: string,
  mode: 'full_name' | 'shielded_name',
): Promise<void> {
  const scopeTx = await openScopeTx(t.deps, pariwarId);
  try {
    await kyc.setPublicNamePresentationMode(scopeTx.tx, {
      pariwarId: ids.pariwarId(pariwarId),
      mode,
      changedByActor: null,
      changedByDisplay: null,
      rationale: 'test fixture — the public name form must be changeable with NO code change',
      auditId: randomUUID(),
    });
    await closeScopeTx(scopeTx, true);
  } catch (err) {
    await closeScopeTx(scopeTx, false);
    throw err;
  }
}

/** Pull the Pariwar's public publication through the GOVERNED write path (D3(a): ONE switch). */
export async function setPublicationEnabled(
  t: Pick<TestApp, 'deps'>,
  pariwarId: string,
  enabled: boolean,
): Promise<void> {
  const scopeTx = await openScopeTx(t.deps, pariwarId);
  try {
    await memberDomain.setDirectoryPublicationEnabled(scopeTx.tx, {
      pariwarId: ids.pariwarId(pariwarId),
      enabled,
      changedByActor: null,
      changedByDisplay: null,
      rationale: 'test fixture — the per-Pariwar public-surface kill switch',
      auditId: randomUUID(),
    });
    await closeScopeTx(scopeTx, true);
  } catch (err) {
    await closeScopeTx(scopeTx, false);
    throw err;
  }
}
