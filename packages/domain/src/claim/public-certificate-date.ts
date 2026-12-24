// The CURRENT ACCEPTED death-certificate review's date, as CIPHERTEXT — a correlated SQL fragment for the public
// In Memoriam roll (Story 11b.6, AC2 (iii); Trustee-ratified `2026-12-24-625` Q3 — "month and year of death").
//
// ⭐ WHY THIS LIVES IN `claim/` AND ⛔ NOT BESIDE THE ROLL IN `pool/public-read.ts`: the pool engine is category-agnostic
// and the `pool-support-category-invariant` gate fails on the death token anywhere under `pool/` (comments included,
// case-insensitive). The certificate is a claim fact, so its fragment is a claim module's — exported under a name that
// carries no category token, and imported by the roll.
//
// ⭐ "CURRENT ACCEPTED" is the 6.21a definition, ⛔ re-derived nowhere: the review is LIVE (`superseded_at IS NULL`),
// its verdict is `accepted`, and it judged the CURRENT upload ({@link currentDeathCertificateUploadIdSql}, the one
// definition `death-certificate-approval.ts` owns). An approved claim may have NONE (`claim/approval-warnings.ts` reads
// it as "or `null`") ⇒ the fragment is NULL and the roll shows ⛔ no date for that member (⛔ never a placeholder).
//
// ⛔ NO DECRYPT HERE — the domain never decrypts. The API decrypts it per listed entry, ONLY after the publication basis
// held in SQL, and reduces the `YYYY-MM-DD` plaintext to `YYYY-MM` before anything leaves the process: the DAY is ⛔ never
// sent (`-625` item 5).
//
// ⚠ It correlates to the BARE table name `"claims"` ([[project_epic6_drizzle_correlated_subquery_bug]]): the consumer must
// select from `claims` UNALIASED. Its own tables carry their own aliases (`dcr`), so no inner name can shadow the outer one.

import { sql } from 'drizzle-orm';

import { currentDeathCertificateUploadIdSql } from './death-certificate-approval.js';

export const ACCEPTED_CERTIFICATE_DATE_CIPHERTEXT = sql<string | null>`(
    SELECT dcr.accepted_date_ciphertext
      FROM claim_death_certificate_reviews dcr
     WHERE dcr.pariwar_id = "claims"."pariwar_id"
       AND dcr.claim_case_id = "claims"."claim_case_id"
       AND dcr.superseded_at IS NULL
       AND dcr.verdict = 'accepted'
       AND dcr.upload_id = ${currentDeathCertificateUploadIdSql(sql`"claims"."pariwar_id"`, sql`"claims"."claim_case_id"`)}
     LIMIT 1
  )`;
