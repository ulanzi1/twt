// Story 6.24b (Task 5.5; AC9b, invariant 7) — the suspicion notices ⛔ never refuse, close, approve or decide a claim, and
// ⛔ never emit a claim event. 6.19d's form (`claim-certificate-reminder-no-decision.test.ts`): a runtime spy CANNOT see
// this (an ESM namespace export is ⛔ interceptable — the sweep calls the domain module-internally), so the fence reads the
// SOURCE of every module of this story — the jobs sweep + child, the shared send core, the sibling registry, the
// domain's notice module and (Story 6.37e) the name fallback `sms-member-name.ts` — and refuses any decision writer's or event emitter's NAME, 6.24a's writers included, AND a
// WRITE to a decision / event / claim table in the forms this codebase writes (the domain module writes raw SQL — a name
// fence alone would pass an `INSERT INTO events_log`): raw `INSERT INTO` / `UPDATE [ONLY]` / `DELETE FROM [ONLY]` /
// `MERGE INTO` / `TRUNCATE`, schema-qualified or quoted, a Drizzle `.insert(` / `.update(` / `.delete(` on the table
// through ANY namespace, and ANY write whose table is INTERPOLATED (`${…}` — it cannot be checked, so it is refused).
// ⚠ Its LIMIT, stated (code review round 2): it reads these five modules only — ⛔ the helpers they call (each is that
// helper's own story's fence) — and a write hidden behind a string the module builds at runtime is ⛔ seen.
// Comments stripped: the doc-blocks name them to forbid them.
// ⭐ POSITIVE CONTROL: the child's claiming transaction IS referenced (⛔ a vacuous fence); a writer PLANTED into a copy of
// each REAL module — one per pattern, each asserted caught BY THAT PATTERN — IS caught by the same `violationsOf`; and the
// table list is checked against the schema's exports (⛔ a misspelt table that matches nothing).

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const read = (rel: string) => readFileSync(path.join(repoRoot, rel), 'utf-8');
const stripComments = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/.*$/gm, '');

const NOTICE_MODULES = [
  'apps/jobs/src/scheduler/claim-suspicion-notices.ts',
  'apps/jobs/src/scheduler/claim-dlt-sms-send.ts',
  'apps/jobs/src/scheduler/suspicion-notice-sms-templates.ts',
  'packages/domain/src/claim/suspicion-notice.ts',
  // Story 6.37e (Task 1.2) — a module of the notice path that 6.37e owns, ⛔ a called helper (`peer-mesh-sms-templates.ts` stays off).
  'apps/jobs/src/scheduler/sms-member-name.ts',
  // Story 6.42 (DL12) — the name steps moved out of the suspicion child; and the answer text's own modules, under the SAME fence.
  'apps/jobs/src/scheduler/claim-sms-deceased-name.ts',
  'apps/jobs/src/scheduler/claim-answer-notices.ts',
  'apps/jobs/src/scheduler/claim-answer-sms-templates.ts',
  'packages/domain/src/claim/answer-notice.ts',
] as const;

/** Every writer that DECIDES (or asks for a decision on) a claim, every claim-event emitter, and 6.24a's writers. */
const FORBIDDEN = [
  'requestCorrectionClosure',
  'decideCorrectionClosure',
  'decideEscalatedClosure',
  'approveNoCorrectionNeeded',
  'keepNoCorrectionNeeded',
  'recordNoCorrectionNeeded',
  'placeClosureUnderReview',
  'recordClosureDirection',
  'voteOnFrozenClaim',
  'returnToDistrictAdmin',
  'routeToR9',
  'resolveEscalation',
  'adjudicateClaim',
  'reviseDecision',
  'finalizeR9Outcome',
  'commitCycleFreeze',
  'writeCorrectionMark',
  'recordDeathCertificateReview',
  'recordNomineeDetermination',
  // ⭐ Story 6.22 (code review 2026-11-02, RB10) — the fraud register's writers: the files this fence scans ⛔ flag, ⛔ find, ⛔ release a member.
  // ⚠ Scope (patch-diff review PD13): only the files listed above. No fence reads `apps/jobs` as a whole, so ANOTHER job calling these writers would not be seen.
  'flagClaimForFraudInvestigation',
  'recordFraudFinding',
  'recordMemberInnocenceFinding',
  'recordMemberGuiltFinding',
  'closeClaimOnFraudFinding',
  // ⭐ Story 6.22f (TR12) — the close as "the death is real" and the one-time re-open: STAFF acts.
  'closeFraudFlagAsDeathConfirmed',
  'reopenFraudFlag',
  // ⭐ Story 6.22c (AC16) — a nominee's investigation and payment on proof of succession: every one is a named PERSON's act.
  'raiseNomineeDoubt',
  'recordNomineeFinding',
  'recordNomineeDisqualificationFinding',
  'answerNomineePerson',
  'recordNomineeTold',
  'recordNomineeNotReached',
  'recordNomineeReviewAsked',
  'decideNomineeReview',
  'recordSuccessionClaim',
  'addSuccessionProof',
  'recordSuccessionYield',
  'authoriseSuccession',
  'declineSuccession',
  'withdrawSuccession',
  // ⭐ Story 6.39c — ONE trustee decides about a lapsed membership (`2026-12-25-644` F3 A).
  'decideLapseException',
  // ⭐ Story 6.22d (`-622` DL10 A; ADR-0052) — the fraud register BAN's writers: the files this fence scans ⛔ refer, ⛔ impose, ⛔ decline, ⛔ lift a ban.
  'referFraudBan',
  'recordFraudBanImposed',
  'declineFraudBan',
  'liftFraudBan',
  // ⭐ Story 6.39 — the membership check's writer.
  'recordMembershipCheck',
  // ⭐ Story 6.39a — the finance officer's bank-date writer (a STAFF act — ⛔ a job ever records one).
  'recordFeeBankDate',
  'projectClaimState',
  'appendEvent',
  // ⭐ 6.24a — the closure, the appeal writers and the reversal key (the notices READ RF1 and the closing event, ⛔ more).
  'closeClaimsHeldBySuspicionAppeal',
  'acquireSuspicionReversalLock',
  'initiateAppeal',
  'reviewAppealStage1',
  'finalizeAppealOutcome',
  'decideAppealStage3',
  'acquireIntakeLock',
  'intakeAdvisoryLockKey',
] as const;

/** The tables a notice must ⛔ write: the claim, every decision / vote / appeal / review / determination table, the event log. */
const DECISION_TABLE_NAMES = [
  'claims',
  'claim_verifier_decisions',
  'claim_appeals',
  'claim_appeal_decisions',
  'claim_appeal_panel_sessions',
  'claim_appeal_panel_votes',
  'claim_state_trustee_decisions',
  'claim_r9_voting_sessions',
  'claim_r9_votes',
  'claim_death_certificate_reviews',
  'claim_correction_closures',
  'claim_ground_inspections',
  // ⭐ Story 6.22 — the fraud investigation's flag and finding steps, and the member finding that carries the release.
  'claim_fraud_investigation_steps',
  'claim_nominee_findings',
  // ⭐ Story 6.22d (`-622` DL10 A; ADR-0052) — the fraud register BAN, its append-only steps and its keys (0241).
  'fraud_register_bans',
  'fraud_register_ban_steps',
  'fraud_register_ban_keys',
  // ⭐ Story 6.39 — the staff membership check before any drive: a STAFF act (`-424` Q1 (a) C) — ⛔ a job ever records one.
  'claim_membership_checks',
  // ⭐ Story 6.39c — a trustee's decision about a lapsed membership: a PERSON's act — ⛔ a job ever records one.
  'claim_lapse_exceptions',
  // ⭐ Story 6.39a — the finance officer's bank date for a joining fee: a STAFF act (`-473` Q2 B) — ⛔ a job ever records one.
  'claim_fee_bank_dates',
  'cycle_freeze_commits',
  'nominee_determinations',
  'nominee_determination_items',
  'events_log',
] as const;
const camel = (t: string) => t.replace(/_([a-z0-9])/g, (_m, c: string) => c.toUpperCase());
const TABLES = DECISION_TABLE_NAMES.join('|');
const TABLES_TS = DECISION_TABLE_NAMES.map(camel).join('|');
/** `[schema.]table`, either part optionally quoted — `public.events_log`, `"public"."claims"`, `claims`. */
const QUALIFIED = `(?:"?\\w+"?\\.)?"?(?:${TABLES})"?\\b`;
const FORBIDDEN_WRITES = {
  insert: new RegExp(`\\bINSERT\\s+INTO\\s+${QUALIFIED}`, 'i'),
  update: new RegExp(`\\bUPDATE\\s+(?:ONLY\\s+)?${QUALIFIED}`, 'i'), // ⚠ `… FOR UPDATE` (the claim-row lock) does ⛔ match
  delete: new RegExp(`\\bDELETE\\s+FROM\\s+(?:ONLY\\s+)?${QUALIFIED}`, 'i'),
  merge: new RegExp(`\\bMERGE\\s+INTO\\s+${QUALIFIED}`, 'i'),
  truncate: new RegExp(`\\bTRUNCATE\\s+(?:TABLE\\s+)?(?:ONLY\\s+)?${QUALIFIED}`, 'i'),
  drizzle: new RegExp(`\\.(?:insert|update|delete)\\(\\s*(?:[\\w$]+\\.)?(?:${TABLES_TS})\\b`),
  interpolated: /\b(?:INSERT\s+INTO|UPDATE(?:\s+ONLY)?|DELETE\s+FROM(?:\s+ONLY)?|MERGE\s+INTO|TRUNCATE(?:\s+TABLE)?)\s+\$\{/i,
} as const;
type WriteForm = keyof typeof FORBIDDEN_WRITES;

/** Every forbidden NAME or WRITE form in `src` (comments stripped) — ONE function for the fence and its positive control. */
function violationsOf(src: string): string[] {
  const code = stripComments(src);
  const forms = (Object.keys(FORBIDDEN_WRITES) as WriteForm[]).filter((k) => FORBIDDEN_WRITES[k].test(code));
  return [...FORBIDDEN.filter((name) => code.includes(name)), ...forms];
}

describe('⛔ invariant 7 — the suspicion notices call ⛔ decision writer and emit ⛔ claim event', () => {
  for (const rel of NOTICE_MODULES) {
    it(`${rel} names ⛔ decision writer or event emitter and WRITES ⛔ decision / event table (comments stripped)`, () => {
      expect(violationsOf(read(rel)), `${rel} must not decide or emit`).toEqual([]);
    });
  }

  it('⭐ POSITIVE CONTROL — the fence is ⛔ vacuous: the child references its claiming transaction, and a writer planted into each REAL module IS caught', () => {
    expect(stripComments(read('apps/jobs/src/scheduler/claim-suspicion-notices.ts'))).toContain('beginSuspicionNotice(');
    expect(stripComments(read('packages/domain/src/claim/suspicion-notice.ts'))).toContain('export async function beginSuspicionNotice(');
    expect(stripComments(read('apps/jobs/src/scheduler/claim-answer-notices.ts'))).toContain('beginAnswerNotice(');
    expect(stripComments(read('packages/domain/src/claim/answer-notice.ts'))).toContain('export async function beginAnswerNotice(');
    // ONE plant per form — and each must be caught BY ITS OWN pattern (⛔ incidentally by another).
    const plants: readonly (readonly [string, string])[] = [
      ['closeClaimsHeldBySuspicionAppeal', 'await claim.closeClaimsHeldBySuspicionAppeal(client, input);'],
      ['insert', 'await client.query(`INSERT INTO public.events_log (stream_id) VALUES ($1)`, [id]);'],
      ['update', "await client.query(`UPDATE ONLY \"public\".\"claims\" SET current_state = 'closed' WHERE claim_case_id = $1`, [id]);"],
      ['delete', 'await client.query(`DELETE FROM claim_appeal_panel_votes WHERE claim_case_id = $1`, [id]);'],
      ['merge', 'await client.query(`MERGE INTO claim_verifier_decisions d USING x ON true WHEN MATCHED THEN DO NOTHING`);'],
      ['truncate', 'await client.query(`TRUNCATE TABLE nominee_determinations`);'],
      // ⭐ Story 6.22 (RB10) — the fraud register: each writer by NAME, and the two tables by WRITE form.
      ['flagClaimForFraudInvestigation', 'await claim.flagClaimForFraudInvestigation(client, input);'],
      ['recordFraudFinding', 'await claim.recordFraudFinding(client, input);'],
      ['recordMemberInnocenceFinding', 'await claim.recordMemberInnocenceFinding(client, input);'],
      ['recordMemberGuiltFinding', 'await claim.recordMemberGuiltFinding(client, input);'],
      ['closeClaimOnFraudFinding', 'await closeClaimOnFraudFinding(client, input);'],
      // ⭐ Story 6.22f (TR12) — the close and the re-open, each by NAME.
      ['closeFraudFlagAsDeathConfirmed', 'await claim.closeFraudFlagAsDeathConfirmed(client, input);'],
      ['reopenFraudFlag', 'await claim.reopenFraudFlag(client, input);'],
      // ⭐ Story 6.22c — each by NAME.
      ['raiseNomineeDoubt', 'await claim.raiseNomineeDoubt(client, input);'],
      ['recordNomineeFinding', 'await claim.recordNomineeFinding(client, input);'],
      ['recordNomineeDisqualificationFinding', 'await claim.recordNomineeDisqualificationFinding(client, input);'],
      ['answerNomineePerson', 'await claim.answerNomineePerson(client, input);'],
      ['recordNomineeTold', 'await claim.recordNomineeTold(client, input);'],
      ['recordNomineeNotReached', 'await claim.recordNomineeNotReached(client, input);'],
      ['recordNomineeReviewAsked', 'await claim.recordNomineeReviewAsked(client, input);'],
      ['decideNomineeReview', 'await claim.decideNomineeReview(client, input);'],
      ['recordSuccessionClaim', 'await claim.recordSuccessionClaim(client, input);'],
      ['addSuccessionProof', 'await claim.addSuccessionProof(client, input);'],
      ['recordSuccessionYield', 'await claim.recordSuccessionYield(client, input);'],
      ['authoriseSuccession', 'await claim.authoriseSuccession(client, input);'],
      ['declineSuccession', 'await claim.declineSuccession(client, input);'],
      ['withdrawSuccession', 'await claim.withdrawSuccession(client, input);'],
      ['decideLapseException', 'await claim.decideLapseException(client, input);'],
      ['insert', 'await client.query(`INSERT INTO claim_nominee_findings (finding_id) VALUES ($1)`, [id]);'],
      ['update', 'await client.query(`UPDATE claim_fraud_investigation_steps SET note_ciphertext = $1`, [x]);'],
      // ⭐ Story 6.22d (DL10 A) — the ban: each writer by NAME, and its three tables by WRITE form.
      ['referFraudBan', 'await fraudRegister.referFraudBan(client, input);'],
      ['recordFraudBanImposed', 'await fraudRegister.recordFraudBanImposed(client, input);'],
      ['declineFraudBan', 'await fraudRegister.declineFraudBan(client, input);'],
      ['liftFraudBan', 'await fraudRegister.liftFraudBan(client, input);'],
      ['insert', 'await client.query(`INSERT INTO fraud_register_ban_steps (step_id) VALUES ($1)`, [id]);'],
      ['insert', 'await client.query(`INSERT INTO fraud_register_ban_keys (ban_id) VALUES ($1)`, [id]);'],
      ['update', 'await client.query(`UPDATE fraud_register_bans SET subject_member_id = $1`, [x]);'],
      ['drizzle', 'await db.insert(schema.fraudRegisterBans).values(row);'],
      // ⭐ Story 6.39 — the membership check: its writer by NAME, and its table by WRITE form.
      ['recordMembershipCheck', 'await claim.recordMembershipCheck(client, input);'],
      ['insert', 'await client.query(`INSERT INTO claim_membership_checks (claim_case_id) VALUES ($1)`, [id]);'],
      // ⭐ Story 6.39a — the bank date: its writer by NAME, and its table by WRITE form.
      ['recordFeeBankDate', 'await claim.recordFeeBankDate(client, input);'],
      ['insert', 'await client.query(`INSERT INTO claim_fee_bank_dates (claim_case_id) VALUES ($1)`, [id]);'],
      ['drizzle', 'await db.insert(claimNomineeFindings).values(row);'],
      ['drizzle', 'await db.insert(s.claimVerifierDecisions).values(row);'],
      ['drizzle', 'await tx.update(claims).set({ currentState: "closed" });'],
      ['drizzle', 'await db.delete(schema.eventsLog);'],
      ['interpolated', 'await db.execute(sql`UPDATE ${schema.claims} SET current_state = ${s}`);'],
    ];
    for (const rel of NOTICE_MODULES) {
      for (const [form, plant] of plants) {
        expect(violationsOf(`${read(rel)}\n${plant}\n`), `${rel} + ${plant}`).toContain(form);
      }
      // …and a COMMENTED plant is ⛔ caught (the doc-blocks may name what they forbid).
      expect(violationsOf(`${read(rel)}\n// ${plants[1]![1]}\n`)).toEqual([]);
    }
  });

  it('⭐ the table list is REAL — every name is a table the schema exports (⛔ a misspelling that silently matches nothing)', () => {
    for (const t of DECISION_TABLE_NAMES) {
      expect(Object.keys(schema), t).toContain(camel(t));
    }
  });
});
