# ADR-0052: The fraud register ban's Pariwar Admin email — a fourth caller of ADR-0040's Q2 and one new identity read (Q5), amending ADR-0040's amendment of ADR-0009 §5

> **Status:** drafted
> **Date:** 2026-12-24 (date entered current status)
> **Author:** BigDev (Solo Builder)
> **Ratifying trustees:** — (⛔ none yet; its ratification is a go-live gate — roster Row 75 leg (d), *"and its ADR recorded"* — ⛔ a merge fence, the ADR-0040 / ADR-0043 / ADR-0045 precedent)
> **Supersedes:** — (⛔ not a whole-ADR supersession: this ADR AMENDS ADR-0040's amendment in its body — the ADR-0004 / ADR-0040 / ADR-0043 / ADR-0045 in-body form; ADR-0040 stays `ratified`)
> **Superseded by:** —
> **2026-12-24 (dated line):** the two departures this ADR names — the `due` state and the never-emailed-after-the-cutoff rule — are CONFIRMED AS BUILT by the author (BigDev: *"confirm both outbox choices as built"*; Decision `2026-12-24-624`, author-commit). ⛔ A ratification: the Status stays `drafted` until the Panel ratifies it (roster Row 75 leg (d)).

## Context

- **The ruling.** [`-480`](../../.decision-log.md#decision-2026-11-21-480) F5 B told the Panel that, when a ban ends a membership in
  another Pariwar, *"One admin per Pariwar"* is told. The Panel's [`-623`](../../.decision-log.md#decision-2026-12-24-623) Q6 A
  (Trustee-ratified, DR + KB) WIDENED it by name: *every Pariwar Admin of another affected Pariwar is emailed and sees who and when,
  ⛔ why*. Story 6.22d's build decision [`-622`](../../.decision-log.md#decision-2026-12-23-622) DL10 A (author-commit) chose the
  channel: a NEW outbox in 0187's shape, rows written in the imposing transaction, a NEW recipients read, a NEW `apps/jobs` child and
  *"a NEW ADR … amending ADR-0040, the fence widened ENTRY BY ENTRY"* ⇒ this ADR.
- **The recipients are staff users.** Each outbox row holds a `users.id` (a Pariwar Admin of the told Pariwar). The address lives only
  in `admin_credentials.email_ciphertext` (Tier-1, ⛔ never plaintext).
- **ADR-0040, ADR-0043 and ADR-0045 close the set of identity read paths.** ADR-0045: *"beyond Q1-Q4 as named in ADR-0040, ADR-0043 and
  this ADR, and Q2's three named callers (6.25's child, 11b.4a's child, this child), a further path is a new ADR."* The ban email needs
  (i) a FOURTH caller of Q2 and (ii) a different eligibility read — the recipients are chosen at the act (⛔ a claim's refusal chain, so
  ⛔ Q1; ⛔ "any approver", so ⛔ Q3; ⛔ a notice row's named recipient with district grants, so ⛔ Q4).
- **The fence.** `apps/jobs/tests/staff-email-identity-read-fence.test.ts` enforces ADR-0040 / ADR-0043 / ADR-0045 with exact
  allow-lists and per-module projection rules. A new eligibility module escapes the projection rules unless the fence names it.
- **Deadline:** none for the build. Go-live is roster Row 75 leg (d): *"the other-Pariwar email can be delivered: the provider
  configuration and pre-flight its new outbox needs are in place in production (the sweep HOLDS every email otherwise — RE7), and its
  ADR recorded"* — ⛔ a merge fence.

## Decision

**The ban email is sent by a 6.25-shaped sweep in `apps/jobs` through the existing staff-email port (ADR-0040's providers, config and
failure classes, unchanged), and ADR-0040's amendment is AMENDED to admit exactly one more Q2 caller and one more query site.**

> **Amendment — ADR-0052 (Story 6.22d, `-622` DL10 A, 2026-12-24) of ADR-0040's amendment of ADR-0009 §5, effective when this ADR is
> ratified:**
> - **Q2 — a fourth caller.** `readAdminEmailCiphertext(db, userId)` (unchanged: ONLY `email_ciphertext`, ONE `user_id`) may also be
>   called by the ban email child, `apps/jobs/src/scheduler/fraud-ban-pariwar-admin-emails.ts`, AFTER its claiming transaction commits;
>   the decrypt happens in that child (`decryptAdminEmail`) and the plaintext exists only in its memory until the provider call — ⛔
>   logged, ⛔ stored, ⛔ in a `detail` or an alarm.
> - **Q5 — the ban email's Pariwar Admin eligibility fragment.** In `packages/domain/src/fraud-register/pariwar-admin-email-read.ts`
>   (`fraudBanPariwarAdminEmailEligibleSql`): for ONE `user_id` and ONE Pariwar, `users.status = 'active'` AND `EXISTS (SELECT 1 FROM
>   admin_credentials … WHERE user_id = that id)` AND a `role_grants` row of that user in that Pariwar with `role = 'pariwar_admin'`,
>   `scope_dimension = 'pariwar'` and `scope_value = pariwar_id::text` (a case-sensitive text compare, as RBAC binds — Q4's). It
>   projects ⛔ identity column. ONE fragment, used in two places: the imposing transaction's recipient read (driven by that Pariwar's
>   `role_grants` rows — the ids it inserts are the GRANTS' `user_id`s, ⛔ an identity column) and the child's re-check under the row lock
>   (it only REMOVES a recipient; ⛔ adds one).
> - **The fence widens in the same change as each new site**, every new allow-list entry citing ADR-0052: the Q5 module joins the
>   `admin_credentials` reader allow-list with projection rules of its own (exactly one `SELECT 1 FROM admin_credentials`, the table
>   named once, ⛔ joined, the alias `fa_ac` unique to Q5); the child joins the `decryptAdminEmail` caller allow-list and the
>   `readAdminEmailCiphertext` caller allow-list. The envelope-context allow-list is ⛔ widened (the child does not name the context).
> Everything else in ADR-0040, ADR-0043 and ADR-0045 stands unchanged. **The set is CLOSED:** beyond Q1-Q5 as named in ADR-0040,
> ADR-0043, ADR-0045 and this ADR, and Q2's four named callers (6.25's child, 11b.4a's child, 13.1g's child, this child), a further path
> is a new ADR.

**The Q-2 rule — 13.1g's (ADR-0045), on this outbox:**

> Every `due` row is emailed — EXCEPT one that expires under the held-backlog cutoff (3 IST days: `suspicionStaffEmailReclaimCutoff`,
> 00:00 IST of today − 2): (i) a row still `due` (⛔ claimed) by the cutoff — the email system was held (the provider unconfigured or
> failing pre-flight) or the sweep did not run — is intentionally NEVER emailed; (ii) a send still `attempting` 3 IST days after its
> first claim (parked time not counted) is given up as `error` / `exhausted:attempting_three_days` (it may have gone). Either way the
> fraud register page still shows the ban to that Pariwar's staff (`-622` DL14, PQ6 A).

Load-bearing details:

- **The words** (`-622` DL10 A — BigDev's; `-480` left them unruled): one plain-text ENGLISH email (an admin email), fixed, ⛔ variable.
  Subject *"A Trust ban has ended a membership in your Pariwar"*; body *"A Trust ban has ended a membership in your Pariwar. Open the
  fraud register in the admin console to see who."* ⛔ The member's name, ⛔ a reason (PQ6 A: *"who and when, ⛔ why"* — and the email
  carries neither who nor when), ⛔ a link, ⛔ a date. ⇒ ⛔ `ADMIN_APP_ORIGIN` dependency (11b.4a's form).
- **The outbox** `fraud_ban_pariwar_admin_emails` (migration 0243) mirrors `memorial_takedown_approver_emails` (0187) — its columns,
  states, guard trigger, column grants and CHECKs — keyed UNIQUE NULLS NOT DISTINCT `(pariwar_id, ban_id, recipient_user_id)`, so a
  Pariwar Admin is emailed about a ban at most once, ever. `pariwar_id` is the Pariwar being TOLD (⛔ the ban's origin). FK `ban_id` →
  `fraud_register_bans` ON DELETE CASCADE (the `claims` → bans teardown stays whole). ⛔ Pariwar Admin who can be emailed ⇒ ONE
  `(pariwar, ban, NULL)` `no_target` row, `no_pariwar_admin` (0187's MP11 form); the register page is then the only telling.
- **⚠ The one departure from 0187 / 0206 — the state `due`.** Both earlier outboxes are CREATED by their sweep at the first claim; this
  one is written by the IMPOSING transaction (DL10 A), before any sweep runs. A row starts `due`; the claim moves it `due → attempting`,
  or `due → skipped` / `skipped:not_eligible` (0206's) when Q5 now fails. The guard trigger treats `due` as unfinished and lets that one
  claim move `aging_since` forward, so the give-up's 3 IST days run from the first attempt as 0206's do. `twt_app`'s INSERT grant
  leaves out `claimed_at` / `claimed_by_job`: it writes only `due` and `no_target` rows.
- **The write** (`recordFraudBanPariwarAdminEmails`, `packages/domain/src/fraud-register/pariwar-admin-email.ts`) runs in the imposing
  transaction while it is re-scoped to the told Pariwar (DL5 A / DL15 A), AFTER the origin scope wrote the ban's keys. Its precondition
  (explicit predicates): a `member_id` key of the ban names that Pariwar AND that Pariwar is ⛔ the origin — else it throws (⛔ the origin
  is told by email). ONCE per (told Pariwar, ban): a Pariwar already holding any row for the ban gets ⛔ more (a second impose attempt
  writes none; recipients are frozen at the act — ⛔ a claim freeze, ⛔ a late email beside a `no_target` row).
- **The sweep** (every 15 minutes IST, 6.25's / 13.1g's constants): due = a `due` row created at or after the cutoff, plus every
  `attempting` row. A held run claims ⛔ row and parks in-flight rows.
- **The DB role — 13.1g's, stated so it is not inferred.** The child runs on the jobs pool inside `withPariwarScope`, which sets
  `app.pariwar_id` and ⛔ role: on a BYPASSRLS login RLS does ⛔ separate Pariwars there. The guard is an explicit `pariwar_id` predicate
  on EVERY child statement. 0243 grants `twt_app` only; **no production login holds the privileges the sweep needs today** — on the
  outbox (cross-Pariwar for the selector, park and give-up) and on `users`, `admin_credentials`, `role_grants` (Q2, Q5) — and this ADR
  grants none: Q2 / Q5 are identity reads inside this amendment's ratification (roster Row 24 (b)), and the posture is roster Row 26's
  (`jobs-db-role`). Every tick first checks it can read across Pariwars (`canReadAcrossPariwars`) — false ⇒ one `rls_bound_role` alarm,
  nothing done; a `42501` ⇒ one alarm carrying the code. The WRITE runs in the API's imposing transaction as `twt_app` (0243's INSERT
  policy and column grant; `role_grants`' read policy in the told Pariwar's scope; `users` / `admin_credentials` are global to `twt_app`
  since 0005). **RE-EXAMINE this bypass when** roster Row 26 chooses the jobs login's posture, or any child statement loses its explicit
  `pariwar_id` predicate.

## Alternatives considered

- **The register page only (DL10 B)** — rejected by `-622`: it does not "tell" (contradicts `-480` F5 B as widened by `-623` Q6 A).
- **Reuse 6.25's `claim_suspicion_staff_emails`** — rejected (`-622` G17): it is claim-shaped (`claim_case_id NOT NULL`, a `-239`
  vocabulary, recipients frozen on a claim's refusal chain).
- **Let the sweep derive the rows, as 0187 / 0206 do** — rejected: DL10 A writes them in the imposing transaction, so the recipients
  are those of the act and the telling commits or rolls back with the ban. Hence the `due` state.
- **Put Q5 in `staff-email-identity-read.ts` or Q3's / Q4's module** — rejected: each module's projection rules count exactly one
  `SELECT 1`; a sibling module with its own named rules keeps each count exact (ADR-0045's reason).
- **One Pariwar Admin per Pariwar (`-480` F5 B as put; PQ6 B)** — rejected by the Panel (`-623` Q6 A).

## Consequences

- **Security.** One more caller of an existing single-column read; one more existence test against `admin_credentials` and a grant match
  for a known `user_id`. ⛔ No identity column is projected by Q5; the address is decrypted only in the child, with ⛔ no KMS audit line
  (as every jobs decrypt — ADR-0040). The email names no one; the mail provider learns that SOME membership in the recipient's Pariwar
  was ended by a Trust ban (the subject), and ⛔ which Pariwar (⛔ link, ⛔ id in the text) — less than 6.25's / 13.1g's emails disclose.
- **Operational.** Rides ADR-0040's provisioning (roster Row 24). An email outage, or a stopped sweep, of 3+ IST days loses those rows'
  emails by design (the Q-2 rule's cutoff is 00:00 IST of today − 2 — `-522` S2 A's reading of "3 IST days" applies here too); the held
  run's alarm is the signal; the register page keeps every ban. Go-live (roster Row 75 leg (d)) also needs Row 26 closed with this
  sweep's steps in its list and Row 24 (b) extended to Q5.
- **Migration / pivot.** A further identity read path, a further Q2 caller, or a move to `twt_auth`, is a new ADR.

## References

- [Source: `.decision-log.md`, Decisions 2026-12-23-622 DL10 A (and DL5 / DL14 / DL15), 2026-12-24-623 Q6 A, 2026-11-21-480 F5 B, 2026-11-12-463, 2026-11-27-522 S2 A]
- [Source: `docs/adr/ADR-0040-staff-email-transport.md`] — the amended amendment; Q1 / Q2
- [Source: `docs/adr/ADR-0043-memorial-takedown-approver-email.md`] — Q3; the outbox shape (0187)
- [Source: `docs/adr/ADR-0045-field-worker-move-notice-email.md`] — Q4; the Q-2 rule; this ADR's form
- [Source: `docs/adr/ADR-0009-admin-authentication.md` §5] — the original clause
- [Source: `_bmad-output/implementation-artifacts/6-22d-fraud-register-refer-impose-lift-and-member-ban.md`] — owning Story (AC10, DL10)
- [Source: `docs/launch-gate-inventory/inventory-roster.md`, Rows 24, 26, 75 (d)] — the go-live gates
- [Source: `docs/knowledge-transfer/adr-index.md`] — the live index row (⏳ owed: a NEW Section A row and its reconciliation, per `README.md` §7)

## Changelog

| Date | Status flip | Author | Notes |
|---|---|---|---|
| 2026-12-24 | (initial draft) | BigDev (Solo Builder) | Authored under Story 6.22d (Decision `2026-12-23-622` DL10 A; the Panel's `2026-12-24-623` Q6 A). |
