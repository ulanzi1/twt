// scripts/claim-adjudication-human-actor-invariant/check.ts
//
// claim-adjudication-human-actor-invariant CI gate (Story 6.10 AC4/AC5, D5): every claim-ADJUDICATION
// route composes the HUMAN-actor guard chain [requireAdminSession, scopeResolutionHook,
// requirePermissionHook(...)] and carries NO machine/service/system/null-actor path. Structured AST scan
// of the route-registration files in the explicit COVERAGE SET below — NOT a git-diff (mirror
// claim-state-invariant / claim-canonical-id-invariant; NO fetch-depth: 0).
//
// ⚠ Epic-5 retro H-1 heed ([[feedback_mechanization_split_commitment]] — "you can build the gate and
// still miss the target"): the COVERAGE SET must AIM at where adjudication routes live. Story 6.10 ships
// ONE (the READ-ONLY verifier console — the console read is itself a claim-adjudication-adjacent route
// that MUST require a human actor). Story 6.11 MUST ADD its approve/deny/escalate routes here as they
// land — an unlisted adjudication route is invisible to this gate. A coverage entry that matches NO
// route in its file is a FAILURE (missing coverage), never a silent skip (no silent cap —
// [[feedback_closure_language_precision]]). The gate's teeth are proven by the inline known-bad fixtures
// in lib.test.ts regardless of whether real routes exist.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { type AdjudicationFinding, formatFinding, scanAdjudicationRoutes } from './lib.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../..');

/**
 * The explicit coverage set: each claim-adjudication route-registration file + the path substrings that
 * identify its adjudication routes. Story 6.11 appends its approve/deny/escalate route file + substrings.
 */
interface CoverageEntry {
  file: string;
  pathSubstrings: string[];
  owner: string;
  /**
   * The METHODS this entry expects to find, e.g. `['get', 'post']`.
   *
   * ⚠⚠ WITHOUT THIS THE GATE PASSED ON A SINGLE MATCH (code review 2026-09-20). An entry was
   * satisfied as soon as ONE route in the file matched its substrings — so deleting, renaming or
   * failing to resolve the OTHER route (the WRITE, on the entries that have one) left the gate
   * green while its coverage silently halved. Naming the expected methods makes that a failure.
   */
  expectedMethods: string[];
}

const COVERAGE_SET: readonly CoverageEntry[] = [
  {
    // Story 6.27b (PM24; `2026-10-10-310` CF2) — the APPROVERS' read of the neighbours' answers (one GET). The SAME
    // decision-support section the verifier console shows, for a later approver: [requireAdminSession,
    // scopeResolutionHook, requirePermissionHook(cycle.freeze, pariwar)] — an authenticated human actor on every read.
    file: 'apps/api/src/modules/claims/claims.peer-answers.routes.ts',
    pathSubstrings: ['peer-answers'],
    owner: 'Story 6.27b',
    expectedMethods: ['get'],
  },
  {
    // Story 6.27a (PM12) — the helpline records the answers of a neighbour who phones. ENROLLED (⛔ never owed): every
    // route composes 6.3's full chain [requireAdminSession, scopeResolutionHook, requirePermissionHook(claim.file),
    // requireStepUp(claim_file)] — the operator is the human actor on the record (`saved_by_actor_id`, the event's actor).
    // Second-pass review S12: every route now sits under the caller (`helpline/members/:memberId/peer-requests…`).
    file: 'apps/api/src/modules/claims/claims.peer-request.helpline.routes.ts',
    pathSubstrings: ['helpline/members'],
    owner: 'Story 6.27a',
    expectedMethods: ['get', 'put', 'post'],
  },
  {
    // Story 6.10 — the READ-ONLY verifier console (one GET). A ₹50L-stakes decision-support read that
    // MUST require an authenticated human actor + district scope (the runtime is the real control; this
    // gate is the structural defense-in-depth).
    file: 'apps/api/src/modules/claims/claims.verifier-console.routes.ts',
    pathSubstrings: ['verifier-console'],
    owner: 'Story 6.10',
    expectedMethods: ['get'],
  },
  {
    // Story 6.11 — the FIRST verifier WRITE surface (approve/deny/escalate + step-up-gated revise).
    // Both routes MUST compose the human-actor chain [requireAdminSession, scopeResolutionHook,
    // requirePermissionHook(claim.approve, district)] — the runtime is the real control, this gate is
    // the structural defense-in-depth. `verifier-decision` matches BOTH the base + the /revise path.
    // Story 6.23a (NW14) adds the third — the late-warning reason (`verifier-decision/late-warning-reason`).
    file: 'apps/api/src/modules/claims/claims.verification-decision.routes.ts',
    pathSubstrings: ['verifier-decision'],
    owner: 'Story 6.11',
    expectedMethods: ['post', 'post', 'post'],
  },
  {
    // Story 6.12 — the R6 manual shepherd reassignment WRITE. A human-actor write (routing the family's
    // ₹50L-stakes contact) MUST compose [requireAdminSession, scopeResolutionHook,
    // requirePermissionHook(claim.assign_shepherd, district)] — never a system/service actor. The
    // AUTOMATIC assignment + AR-61 fallback are pg-boss workers (actor: 'system'), not HTTP routes, and
    // are correctly outside this HTTP-route gate.
    file: 'apps/api/src/modules/claims/claims.shepherd.routes.ts',
    pathSubstrings: ['shepherd/reassign'],
    owner: 'Story 6.12',
    expectedMethods: ['post'],
  },
  {
    // Story 6.13 — the State-Trustee cycle-freeze (bulk-approval) surface: the pending list + per-claim
    // decision + the step-up-gated commit. Every route MUST compose the human-actor chain
    // [requireAdminSession, scopeResolutionHook, requirePermissionHook(cycle.freeze, pariwar)] — the FIRST
    // state_trustee-facing adjudication surface, extending the Story 6.10 AC5 human-attribution invariant
    // to the trustee layer (AC7). `cycle-freeze` matches the pending / decision / commit paths. NO
    // system-decided actor may reach any cycle-freeze adjudication endpoint.
    file: 'apps/api/src/modules/claims/claims.cycle-freeze.routes.ts',
    pathSubstrings: ['cycle-freeze'],
    owner: 'Story 6.13',
    // Story 6.28 (OP14 (b)) — + POST …/cycle-freeze/claims/:claimCaseId/close-for-paid-death ("Close this claim").
    expectedMethods: ['get', 'post', 'post', 'post'],
  },
  {
    // Story 6.14 — the R9 special-case voting panel surface: the queue + per-claim panel + open/vote/finalize/
    // cancel + votes-by-trustee. Every route MUST compose the human-actor chain [requireAdminSession,
    // scopeResolutionHook, requirePermissionHook(claim.r9_vote, pariwar)] — the CONSUMER end of the 6.13
    // routeToR9 seam + the FIRST claim-flow read of the niyamavali registry. The finalize route ADDS an
    // r9_finalize step-up AFTER the permission hook (an extra hook, not a machine actor). NO system-decided
    // actor may reach any R9 voting endpoint. `r9-voting` matches all seven paths.
    file: 'apps/api/src/modules/claims/claims.r9-voting.routes.ts',
    pathSubstrings: ['r9-voting'],
    owner: 'Story 6.14',
    expectedMethods: ['get', 'get', 'get', 'post', 'post', 'post', 'post'],
  },
  {
    // Story 6.15 — the verifier concealment-linkage assessment WRITE. Recording the human-supplied
    // claim.concealed_ima_condition_linked fact is a ₹50L-stakes review annotation that MUST compose the
    // human-actor chain [requireAdminSession, scopeResolutionHook, requirePermissionHook(claim.verify,
    // district)] — never a system/service actor. A verifier annotates; the State Trustee alone decides
    // (D-B). `concealment-assessment` matches the single record/revise path.
    file: 'apps/api/src/modules/claims/claims.concealment-assessment.routes.ts',
    pathSubstrings: ['concealment-assessment'],
    owner: 'Story 6.15',
    expectedMethods: ['post'],
  },
  {
    // Story 6.16 — the internal 3-stage appeal ADJUDICATION routes: Stage-1 review (district-gated), the
    // Stage-2 panel open/vote/finalize/cancel (pariwar-gated; finalize step-up-gated), Stage-3 decision
    // (pariwar-gated + step-up), and the decisions-by-reviewer audit query. Every one MUST compose the
    // human-actor chain [requireAdminSession, scopeResolutionHook, requirePermissionHook(...)] — these are
    // high-stakes adjudication operations (NOT because each emits a lifecycle event: stage-2 vote/cancel emit
    // none — the 6.14 R9 precedent).
    // ⭐ Story 6.16a — and every ADMIN read of an appeal: the CASE (it now decrypts the dead member's name and the staff's
    // notes), the two lists, and the two people-by-name reads. `admin/claims/:claimCaseId/appeal` also matches the operator's
    // on-behalf filing (`claim.file`): it is ⛔ adjudication, but it has the full chain, so it is COVERED, ⛔ left out as
    // this comment used to say. ⛔ Never a bare `/appeal`: it would match the member's own routes
    // (/member/claims/:id/{appeal,status}, memberSession), which are a claimant's act and stay out on purpose.
    file: 'apps/api/src/modules/claims/claims.appeal.routes.ts',
    pathSubstrings: ['admin/claims/:claimCaseId/appeal', 'appeal/cases', 'appeal/reviewers', 'appeal/decisions-by-reviewer'],
    owner: 'Story 6.16',
    // ⭐ Story 6.43 — and what a FAMILY sends with its review, under `…/appeal/family`: 4 reads (who takes a paper in, everything sent, one paper, one page of it) and
    // 4 writes (the helpline's code and its words, a paper taken in by hand, a darkening). The app's own two stay out, as the member's filing does.
    expectedMethods: [...Array<'get'>(9).fill('get'), ...Array<'post'>(11).fill('post')],
  },
  {
    // Story 6.18 — the nominee NAME CHECK read + write (one GET + one POST on the same path).
    // BOTH are adjudication-adjacent and BOTH must require a human actor + district scope.
    // ⭐ The WRITE is the sharper case: `2026-09-19-226` cl.3/cl.5 make a NAMED HUMAN — the District
    // Admin — the only authority who may record whether the nominee's name matches, and cl.5 forbids
    // the SYSTEM acting on a mismatch at all. A machine/service actor recording that verdict would
    // be precisely the thing the ruling rules out, so the structural guard matters here as much as
    // the runtime one.
    // ⭐ The READ is listed for the 6.10 reason and one of its own: it decrypts the Tier-1 name of a
    // SECOND, LIVING subject (the nominee), so an unauthenticated or non-human path to it would
    // disclose a living person's name, not just a claim signal.
    file: 'apps/api/src/modules/claims/claims.nominee-name-check.routes.ts',
    // ⭐ THREE routes: the per-claim names READ, the per-claim CHECK write, and — added by the
    // 2026-09-20 review — the District Admin's CORRECTION QUEUE list. The queue is a list of claims
    // waiting for a correction; it decrypts the Pariwar Admin's return note, so it needs the same
    // authenticated-human chain as its siblings.
    pathSubstrings: ['nominee-name-check', 'under-correction'],
    owner: 'Story 6.18',
    expectedMethods: ['get', 'get', 'post'],
  },
  {
    // ⭐ Story 6.20 — the nominee declaration HISTORY. TEN routes, all admin (incl. the Pariwar Admin's
    // queue of corrections awaiting step 2, and — code review 2026-09-24b — the helpline's read of the
    // SELECTED member's live claims, which the raise now takes its claim from): the timeline + the
    // on-demand DECRYPTED snapshots (a second living subject's Tier-1 details), the District Admin's
    // DETERMINATION (which declaration governs who is paid), the corrections list (decrypted target +
    // proposal), the helpline RAISE, the two APPROVAL steps (the Pariwar Admin's APPLIES the change),
    // and the Pariwar Admin's `-239` refusal read surface. Every one needs the authenticated-HUMAN chain.
    // ⛔ The family's raise through the app is in `claims.routes.ts` (NON_ADJUDICATION — a member route).
    file: 'apps/api/src/modules/claims/claims.nominee-declaration.routes.ts',
    pathSubstrings: ['nominee-declaration', 'nominee-determination', 'nominee-corrections', 'nominee-refusals'],
    owner: 'Story 6.20',
    expectedMethods: ['get', 'get', 'get', 'get', 'get', 'get', 'post', 'post', 'post', 'post'],
  },
  {
    // ⭐ Story 6.21a (D9) — the death certificate's clear-date rule. THREE routes, all admin: the District
    // Admin's ACCEPT / REJECT review (which decides whether the claim can be approved at all — `-235` Y),
    // the on-demand HISTORY (every upload, with the DECRYPTED accepted dates and notes), and — Story 6.21b
    // (D5) — the helpline operator's read of a selected member's live claims + their status. All three need
    // the authenticated-HUMAN chain. `death-certificate` matches all three paths.
    file: 'apps/api/src/modules/claims/claims.death-certificate.routes.ts',
    pathSubstrings: ['death-certificate'],
    owner: 'Story 6.21a',
    expectedMethods: ['post', 'get', 'get'],
  },
  {
    // ⭐ Story 6.19a — the claim CONTACT RECORD's admin routes. THREE: the helpline's WRITE (a second living
    // subject's Tier-1 address and the claimant's details, and the agreement that gates approval — D14), the
    // PRESENCE-only read (what the approval check will ask for), and the operator's PLAINTEXT read-back. Every one
    // needs the authenticated-HUMAN chain. ⛔ The family's own write is in `claims.routes.ts` (a member route).
    file: 'apps/api/src/modules/claims/claims.contact.routes.ts',
    pathSubstrings: ['/contact'],
    owner: 'Story 6.19a',
    expectedMethods: ['post', 'get', 'get'],
  },
  {
    // ⭐ Story 6.19b — the correction-return CHASE's District Admin routes. FIVE: the change of WHO MUST ACT (key (7) —
    // it decides whom the system chases, `-258`), the posted-letter record and its delivery + screenshot (key (1) —
    // the evidence 6.19c's "reached" and closure gates read), the letter form's ADDRESS read (a second living
    // subject's Tier-1 plaintext, step-up) and the screenshot's signed read. Every one needs the authenticated-HUMAN
    // chain. `/correction/` matches all five paths. ⭐ Story 6.37c (LD10) — + TWO: the CALL RECORD (key (1) — a reached call
    // counts as reaching the family for the closure, and ends their delivery ladders) and the call form's NUMBER read
    // (a living subject's Tier-1 plaintext, step-up). `/correction/` matches them too (`…/correction/calls…`).
    file: 'apps/api/src/modules/claims/claims.correction-chase.routes.ts',
    pathSubstrings: ['/correction/'],
    owner: 'Story 6.19b',
    expectedMethods: ['post', 'post', 'post', 'get', 'get', 'post', 'get'],
  },
  {
    // ⭐ Story 6.19c — the correction CLOSURE's District Admin and Pariwar Admin routes. ELEVEN: the closure REQUEST
    // (key (2)) and the Pariwar Admin's DECISION (key (3) — the second refusal, ⛔ appealable, or the escalation), their
    // queue; "no correction needed" (key (8)) and D27's approve / `-260` G2's keep (`cycle.freeze` — a final approval);
    // the closure letter's list, record, delivery + screenshot, address (step-up) and screenshot read (key (1)). Every one
    // needs the authenticated-HUMAN chain — ⛔ no job ever decides (invariant 1). `/correction/` matches all eleven.
    file: 'apps/api/src/modules/claims/claims.correction-closure.routes.ts',
    pathSubstrings: ['/correction/'],
    owner: 'Story 6.19c',
    expectedMethods: ['post', 'post', 'get', 'post', 'post', 'get', 'get', 'get', 'post', 'post', 'post'],
  },
  {
    // ⭐ Story 6.19c — the Super Admin's review and decision (keys (5), (4) — `super_admin` only: close / refuse /
    // approve, the hold under review, the directions) and the named directee's inbox and response (the identity check).
    // SEVEN; `/correction/` matches all seven.
    file: 'apps/api/src/modules/claims/claims.correction-escalation.routes.ts',
    pathSubstrings: ['/correction/'],
    owner: 'Story 6.19c',
    expectedMethods: ['get', 'get', 'post', 'post', 'post', 'get', 'post'],
  },
  {
    // ⭐ Story 6.19c — the RE-FILE CONFIRMATION (key (6), D19): the person's recorded decision that lets ONE new claim
    // be minted for a death closed for no response. Its own file (⛔ the unscanned helpline / convergence files).
    file: 'apps/api/src/modules/claims/claims.refile-confirmation.routes.ts',
    pathSubstrings: ['refile-confirmation'],
    owner: 'Story 6.19c',
    expectedMethods: ['post'],
  },
  {
    // ⭐ Story 6.19d — the REPLACEMENT-CERTIFICATE reminder's District Admin routes (key (1), `2026-10-03-276` CR11). FIVE:
    // the "Certificate reminders" list, the ONE posted letter (`-275` Q1) and its delivery + screenshot, the letter form's
    // ADDRESS read (a second living subject's Tier-1 plaintext, step-up) and the screenshot's signed read (the same
    // step-up). Every one needs the authenticated-HUMAN chain — ⛔ no job ever decides (invariant 1).
    // `certificate-reminders` matches all five. ⭐ Story 6.37c (LD10) — + TWO: the CALL RECORD and its step-up NUMBER read
    // (`…/certificate-reminders/calls…`).
    file: 'apps/api/src/modules/claims/claims.certificate-reminder.routes.ts',
    pathSubstrings: ['certificate-reminders'],
    owner: 'Story 6.19d',
    expectedMethods: ['get', 'post', 'post', 'get', 'get', 'post', 'get'],
  },
  {
    // ⭐ Story 6.22 — the fraud register's investigation. FIVE: the helpline operator's FLAG and their per-member claims
    // list, the District Admin's FINDING (step-up) — it closes a family's claim — the console read (decrypting the notes
    // for a finding-key holder) and the District Admin's work-list. Every one needs the authenticated-HUMAN chain — ⛔ no
    // job ever flags or finds (`-261` D3 A: ⛔ a bare system "alive" mark). ⭐ Story 6.22f — + TWO writes: the CLOSE ("the death is real")
    // and the one-time RE-OPEN, each a person's step-up act. `fraud-investigation` matches all seven.
    file: 'apps/api/src/modules/claims/claims.fraud-investigation.routes.ts',
    pathSubstrings: ['fraud-investigation'],
    owner: 'Story 6.22',
    expectedMethods: ['post', 'get', 'post', 'get', 'post', 'post', 'get'],
  },
  {
    // ⭐ Story 6.22c — a nominee who may have taken part in a fraud, and payment on proof of succession. NINETEEN: the investigation's seven acts
    // (raise, finding, answer, told, not reached, review asked, review), its read for three readers and the work-list; and succession's list,
    // record, paper upload, giving way, authorise, decline, withdraw and the read of one paper. Every one needs the authenticated-HUMAN chain —
    // the Panel ruled PEOPLE for each (`2026-12-25-649` Q1, Q3, Q4): ⛔ no job ever raises, finds, reviews, authorises or declines.
    file: 'apps/api/src/modules/claims/claims.nominee-investigation.routes.ts',
    pathSubstrings: ['nominee-investigation', 'nominee-work', 'succession'],
    owner: 'Story 6.22c',
    expectedMethods: ['post', 'post', 'post', 'post', 'post', 'post', 'post', 'get', 'get', 'get', 'get', 'get', 'post', 'post', 'post', 'post', 'post', 'post', 'get'],
  },
  {
    // ⭐ Story 6.39c — ONE trustee's decision about a lapsed membership. FOUR: the list and the case (it opens names, both dates and earlier reasons), the
    // claimant's number (step-up) and the decision (step-up). The Panel ruled a trustee who writes reasons (`2026-12-25-644` F3 A): ⛔ no job ever decides.
    // `lapse-exception` matches all four.
    file: 'apps/api/src/modules/claims/claims.lapse-exception.routes.ts',
    pathSubstrings: ['lapse-exception'],
    owner: 'Story 6.39c',
    expectedMethods: ['get', 'get', 'get', 'post'],
  },
  {
    // ⭐ Story 6.22d — the fraud register's MEMBER BAN. FIVE: the register read (it DECRYPTS the reasons in the origin Pariwar), the
    // Pariwar Admin's REFER, a Trustee Panel member's IMPOSE (it ENDS every membership the person holds) and DECLINE (step-up), and
    // the Super Admin's LIFT (step-up). Every one needs the authenticated-HUMAN chain — the Panel ruled three different PEOPLE's
    // recorded acts (`-240` cl. 5, `-477` Q5 A, `-623`): ⛔ no job ever refers, imposes, declines or lifts. Outside `claims/`, so
    // named here explicitly (AC9). `fraud-register` matches all five.
    file: 'apps/api/src/modules/fraud-register/routes.ts',
    pathSubstrings: ['fraud-register'],
    owner: 'Story 6.22d',
    expectedMethods: ['get', 'post', 'post', 'post', 'post'],
  },
  {
    // ⭐ Story 6.39 — the staff MEMBERSHIP CHECK before any drive (`2026-10-31-424` Q1 (a) C, `2026-10-31-430` Q1 B). TWO:
    // the PREVIEW (it opens the accepted certificate's date of death beside the joining fee's date) and the WRITE (the
    // District Admin records the check — the approval gate waits on it at all six sites). Both need the
    // authenticated-HUMAN chain — the Panel ruled a STAFF check: ⛔ no job ever records one. `membership-check` matches both.
    file: 'apps/api/src/modules/claims/claims.membership-check.routes.ts',
    pathSubstrings: ['membership-check'],
    owner: 'Story 6.39',
    expectedMethods: ['get', 'post'],
  },
  {
    // Story 6.39a (DL10) — the finance officer's BANK DATE for a joining fee recorded after the death (`-473` Q2 B): the
    // LIST of claims held on their fee and the RECORD (behind a fresh step-up). Both need the authenticated-HUMAN chain —
    // the Panel ruled "staff … record that they did, with a reason": ⛔ no job ever records one. `fee-bank-date` matches both
    // paths (`/admin/fee-bank-dates` and `/admin/claims/:claimCaseId/fee-bank-date`).
    file: 'apps/api/src/modules/claims/claims.fee-bank-date.routes.ts',
    pathSubstrings: ['fee-bank-date'],
    owner: 'Story 6.39a',
    expectedMethods: ['get', 'post'],
  },
  {
    // ⭐ Story 6.39d — staff ENTER the payment reference a family gives for a yearly fee, while a lapse holds the claim (`2026-12-29-718` DL7 A). ONE. It
    // needs the authenticated-HUMAN chain: the person who enters it may not record its bank date (DL9), so ⛔ no job ever enters one.
    file: 'apps/api/src/modules/claims/claims.renewal-reference.routes.ts',
    pathSubstrings: ['renewal-reference'],
    owner: 'Story 6.39d',
    expectedMethods: ['post'],
  },
];

/**
 * ⭐⭐ ROUTE FILES DELIBERATELY NOT IN `COVERAGE_SET`, each with the reason it is out.
 *
 * ⚠⚠ WHY THIS EXISTS. Until now `COVERAGE_SET` was a hand-maintained list with ⛔ no reconciliation
 * against the filesystem and ⛔ no floor. Two silent failures followed from that: **deleting an
 * entry kept the gate GREEN over a smaller set**, and **a brand-new `claims.*.routes.ts` was simply
 * invisible** — the gate reported success without ever having looked at it. A gate that cannot
 * notice what it is not looking at is not a gate ([[feedback_gate_scope_semantic_coverage]]).
 *
 * ⇒ every `claims.*.routes.ts` must now appear in EXACTLY ONE of three lists. An unclassified file
 *   is a HARD FAILURE, so adding a route file forces a deliberate decision about it.
 */
const NON_ADJUDICATION_ROUTES: readonly { file: string; why: string }[] = [
  {
    file: 'apps/api/src/modules/claims/claims.routes.ts',
    why: 'MEMBER-app routes (memberSession, no :pariwarId): there is no admin human-actor chain to assert. Member authorisation is claim-ownership, enforced in the handlers and covered by the member E2E specs.',
  },
  {
    file: 'apps/api/src/modules/claims/claims.peer-request.member.routes.ts',
    why: "Story 6.27a (PM11) — a chosen NEIGHBOUR answers questions about a reported death (memberSession, the member's own TEXTED ping): ⛔ an adjudication — the only event is an identity annotation that moves ⛔ no claim. Authorisation is the ping's member + `send_outcome = 'accepted'`, enforced in the domain read (one indistinguishable 404) and covered by the route spec.",
  },
];

/**
 * ⚠ ADMIN claim-route files that SHOULD be enrolled and are not yet. This is recorded DEBT, ⛔ not
 * an exemption: the gate prints them on every run so the number cannot quietly grow. Enrolling one
 * means giving it `pathSubstrings` + `expectedMethods`, which is a deliberate act per file.
 */
const ENROLMENT_OWED: readonly { file: string; why: string }[] = [
  {
    file: 'apps/api/src/modules/claims/claims.helpline.routes.ts',
    why: "Story 6.8/6.18 D4 — the helpline nominee-bank write, which D4's third branch made STATE-INDEPENDENT. Owed enrolment.",
  },
  {
    file: 'apps/api/src/modules/claims/claims.ground-inspection.routes.ts',
    why: 'Story 6.7/6.17 — the block-dimension ground-inspection gate. Owed enrolment.',
  },
  {
    file: 'apps/api/src/modules/claims/claims.convergence.routes.ts',
    why: 'Story 6.4 — the intake convergence point. Owed enrolment.',
  },
];

/** Every `claims.*.routes.ts` on disk must be classified. Returns the unclassified ones. */
function unclassifiedRouteFiles(): string[] {
  const dir = path.join(repoRoot, 'apps/api/src/modules/claims');
  const onDisk = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.routes.ts'))
    .map((f) => `apps/api/src/modules/claims/${f}`);
  const classified = new Set<string>([
    ...COVERAGE_SET.map((e) => e.file),
    ...NON_ADJUDICATION_ROUTES.map((e) => e.file),
    ...ENROLMENT_OWED.map((e) => e.file),
  ]);
  return onDisk.filter((f) => !classified.has(f));
}

/**
 * ⭐ A route file must land in EXACTLY ONE of the three classification lists (code review
 * 2026-09-22). `unclassifiedRouteFiles()` unions them through a `Set`, which silently absorbs a
 * file listed in TWO lists at once — e.g. both "no chain needed" (`NON_ADJUDICATION_ROUTES`) and
 * "owed enrolment" (`ENROLMENT_OWED`) — rather than flagging the contradiction. Returns the files
 * classified more than once.
 */
function duplicateClassifiedFiles(): string[] {
  const all = [
    ...COVERAGE_SET.map((e) => e.file),
    ...NON_ADJUDICATION_ROUTES.map((e) => e.file),
    ...ENROLMENT_OWED.map((e) => e.file),
  ];
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const f of all) {
    if (seen.has(f)) duplicates.add(f);
    seen.add(f);
  }
  return [...duplicates];
}

function main(): void {
  console.log(
    'claim-adjudication-human-actor-invariant gate — adjudication routes require a HUMAN actor chain (Story 6.10 AC4/AC5)\n',
  );

  const findings: AdjudicationFinding[] = [];
  const missingCoverage: string[] = [];

  // ⭐ ANTI-VACUITY FLOOR. Without it, deleting an entry shrinks the gate's scope in silence and it
  // still reports success. Raise this DELIBERATELY when enrolling, ⛔ never to make the gate quiet.
  const COVERAGE_FLOOR = 25; // Story 6.39d raised it 24 → 25 (claims.renewal-reference.routes.ts). Story 6.39c raised it 23 → 24 (claims.lapse-exception.routes.ts). Story 6.22c raised it 22 → 23 (claims.nominee-investigation.routes.ts). Story 6.22d raised it 21 → 22 (fraud-register/routes.ts — outside claims/, named explicitly). Story 6.39a raised it 20 → 21 (claims.fee-bank-date.routes.ts). Story 6.39 raised it 19 → 20 (claims.membership-check.routes.ts). Story 6.22 raised it 16 → 19 — to the set's LIVE length (claims.fraud-investigation.routes.ts; the set held 18 at `91ea2c81` while the floor lagged at 16 — two earlier enrolments never raised it). Story 6.19d raised it 15 → 16 (claims.certificate-reminder.routes.ts). Story 6.19c raised it 12 → 15 (claims.correction-closure / claims.correction-escalation / claims.refile-confirmation .routes.ts). Story 6.19b raised it 11 → 12 (claims.correction-chase.routes.ts). Story 6.19a raised it 10 → 11 (claims.contact.routes.ts). Story 6.21a raised it 9 → 10 (claims.death-certificate.routes.ts). Story 6.20 raised it 8 → 9 (claims.nominee-declaration.routes.ts). ⚠ The count was 8 at 2026-09-21 — a first draft guessed 9 and the floor caught it.
  if (COVERAGE_SET.length < COVERAGE_FLOOR) {
    missingCoverage.push(
      `COVERAGE_SET has ${COVERAGE_SET.length} entries but the floor is ${COVERAGE_FLOOR} — an entry was ` +
        'deleted. Restore it, or lower the floor in the same commit with a reason.',
    );
  }

  // ⭐ RECONCILE AGAINST THE FILESYSTEM. A new `claims.*.routes.ts` is a hard failure until someone
  // classifies it — which is the whole point: the gate must notice what it is not looking at.
  for (const f of unclassifiedRouteFiles()) {
    missingCoverage.push(
      `${f} — UNCLASSIFIED claim route file. Add it to COVERAGE_SET (with pathSubstrings + ` +
        'expectedMethods), or to NON_ADJUDICATION_ROUTES / ENROLMENT_OWED with a stated reason.',
    );
  }

  // ⭐ A route file classified in more than one list is a contradiction (e.g. both "no chain
  // needed" and "owed enrolment"), not a harmless duplicate — flag it rather than let the `Set`
  // union in `unclassifiedRouteFiles()` silently absorb it (code review 2026-09-22).
  for (const f of duplicateClassifiedFiles()) {
    missingCoverage.push(
      // ⚠ "more than once", ⛔ not "in more than one list" (code review 2026-09-23) — a file listed
      // twice in the SAME list trips this too, and the old wording sent the reader to the wrong fix.
      `${f} — CLASSIFIED MORE THAN ONCE across COVERAGE_SET / NON_ADJUDICATION_ROUTES / ` +
        'ENROLMENT_OWED (in two lists, or twice in one). A route file must be classified exactly once.',
    );
  }

  for (const entry of COVERAGE_SET) {
    const abs = path.join(repoRoot, entry.file);
    if (!fs.existsSync(abs)) {
      missingCoverage.push(`${entry.file} (${entry.owner}) — file not found`);
      continue;
    }
    const src = fs.readFileSync(abs, 'utf8');
    const { findings: fileFindings, matchedPaths, matchedMethods, unresolved } = scanAdjudicationRoutes(
      entry.file,
      src,
      entry.pathSubstrings,
    );
    findings.push(...fileFindings);

    // ⚠ A route this gate could not statically resolve is a COVERAGE FAILURE, ⛔ not a shrug.
    for (const u of unresolved) {
      missingCoverage.push(
        `${entry.file} (${entry.owner}) — ${u.method.toUpperCase()} at line ${u.line} has a NON-LITERAL path; ` +
          'this gate cannot scan it. Register the route with a plain string literal.',
      );
    }

    if (matchedPaths.length === 0) {
      missingCoverage.push(
        `${entry.file} (${entry.owner}) — no route matched [${entry.pathSubstrings.join(', ')}]`,
      );
    } else {
      // ⭐ EXACTLY the expected method multiset — so a deleted or renamed sibling route cannot hide
      // behind a surviving one. Compared as SORTED multisets: order of registration is irrelevant,
      // but the count of each method is not.
      const got = [...matchedMethods].sort().join(',');
      const want = [...entry.expectedMethods].sort().join(',');
      if (got !== want) {
        missingCoverage.push(
          `${entry.file} (${entry.owner}) — expected methods [${want}] but scanned [${got}]. ` +
            'A route was added, removed or renamed: update expectedMethods deliberately, never to make the gate quiet.',
        );
      }
      console.log(`▸ ${entry.owner}: ${matchedPaths.length} adjudication route(s) scanned in ${entry.file}`);
      for (const p of matchedPaths) console.log(`    · ${p}`);
    }
  }
  console.log('');

  if (missingCoverage.length > 0) {
    console.error('▸ Missing coverage (a listed adjudication route was not found — fix the coverage set or the route):');
    for (const m of missingCoverage) console.error(`  ✗ ${m}`);
    console.error('');
  }

  if (ENROLMENT_OWED.length > 0) {
    console.log(`▸ Enrolment owed (${ENROLMENT_OWED.length} admin claim-route file(s) not yet scanned):`);
    for (const e of ENROLMENT_OWED) console.log(`    · ${e.file} — ${e.why}`);
    console.log('');
  }

  console.log('▸ Findings');
  if (findings.length === 0 && missingCoverage.length === 0) {
    console.log('  ✓ every covered adjudication route composes the human-actor chain (no machine/service actor)\n');
    console.log('✓ claim-adjudication-human-actor-invariant gate passed');
    return;
  }

  for (const f of findings) console.error(`  ✗ ${formatFinding(f)}`);
  console.error(
    `\n✗ claim-adjudication-human-actor-invariant gate FAILED with ${findings.length} finding(s)` +
      `${missingCoverage.length ? ` + ${missingCoverage.length} missing-coverage error(s)` : ''}.\n` +
      '  Every claim-adjudication route MUST require an authenticated HUMAN actor: the chain\n' +
      '  [requireAdminSession, scopeResolutionHook, requirePermissionHook(...)] with NO machine/service\n' +
      '  actor. This is the structural defense-in-depth behind the runtime control (Story 6.10 AC4/AC5).\n' +
      '  See scripts/claim-adjudication-human-actor-invariant/README.md.',
  );
  process.exit(1);
}

try {
  main();
} catch (err: unknown) {
  console.error(
    `\n✗ claim-adjudication-human-actor-invariant gate ERRORED: ${err instanceof Error ? err.message : String(err)}`,
  );
  process.exit(1);
}
