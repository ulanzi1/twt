// The fraud register ban's Pariwar Admin email — its IDENTITY-DATA READ (Story 6.22d, AC10; DL10 A — `2026-12-23-622`; the Panel's
// `2026-12-24-623` Q6 A; ADR-0052's amendment of ADR-0040's amendment of ADR-0009 §5). ⭐ Q5 — the ONLY query site ADR-0052 adds:
//
//   · Q5 — `fraudBanPariwarAdminEmailEligibleSql`: may ONE `user_id` be emailed that a ban ended a membership in ONE Pariwar?
//          `users.status = 'active'` AND an admin login exists (the ONLY place the address is held — ⛔ no login ⇒ ⛔ no email) AND a
//          `pariwar_admin` grant of that user in that Pariwar scoped `pariwar` to it — the case-sensitive TEXT compare RBAC binds on
//          (`scope_value = pariwar_id::text`, Q4's). It projects ⛔ identity column — it is a boolean over the id it was given. ONE
//          fragment, used by BOTH the imposing transaction's recipient read (driven by that Pariwar's `role_grants` rows — the ids are
//          the grants', ⛔ an identity column) and the sweep child's re-check (it only REMOVES: the recipient is the row's).
//          Narrowings, by construction: a `super_admin` (⛔ a `global` grant) is ⛔ emailed; a Pariwar Admin whose `pariwar` grant
//          names another Pariwar is ⛔ emailed. ⛔ Claim freeze (6.25's Q1 freezes on a claim's refusal; a ban has no claim refusal).
//   · Q2 (ADR-0040) — `readAdminEmailCiphertext` (`../claim/staff-email-identity-read.ts`) is REUSED, ⛔ copied: ADR-0052 admits the
//          ban email child as its FOURTH caller.
//
// ⚠ Fenced by `apps/jobs/tests/staff-email-identity-read-fence.test.ts` (exact allow-lists + this module's own projection rules): a
// projected column, a second credentials read, a JOIN, or a new reader elsewhere turns it red — and is a new ADR.

import { type SQL, sql } from 'drizzle-orm';

/**
 * ⭐ Q5 — a boolean SQL expression. Each argument is a raw SQL expression (a bound parameter, or an outer column): the user and the
 * Pariwar being told. Aliases `fa_u` / `fa_ac` / `fa_g` are unique to this fragment.
 */
export function fraudBanPariwarAdminEmailEligibleSql(userId: SQL, pariwarId: SQL): SQL {
  return sql`EXISTS (
    SELECT 1 FROM users fa_u
     WHERE fa_u.id = ${userId}
       AND fa_u.status = 'active'
       AND EXISTS (SELECT 1 FROM admin_credentials fa_ac WHERE fa_ac.user_id = fa_u.id)
       AND EXISTS (
         SELECT 1 FROM role_grants fa_g
          WHERE fa_g.user_id = fa_u.id
            AND fa_g.pariwar_id = ${pariwarId}
            AND fa_g.role = 'pariwar_admin'
            AND fa_g.scope_dimension = 'pariwar'
            AND fa_g.scope_value = fa_g.pariwar_id::text
       )
  )`;
}
