// Barrel for the claim-lifecycle module — Story 6.1.
// Re-exported from @twt/domain as the `claim` namespace (see ../index.ts) so
// consumers call `claim.getClaimStateAt(...)` / `claim.projectClaimState(...)` /
// `claim.CLAIM_EVENT_PAYLOAD_SCHEMAS`. Mirrors the `member/` module shape.

export * from './state.js';
export * from './events.js';
export * from './project.js';
export * from './read.js';
export * from './errors.js';
// Story 6.4 — the Intake Convergence Point (ICP): tryConverge + the merge/override writers +
// the read accessors + the shared intakeAdvisoryLockKey (Story 6.28 OP11 removed the 30-day window).
export * from './icp.js';
// Story 6.5 — death-cert OCR + parity: the claim_documents read accessors + the pure
// parity-check (evaluateParity + normalization).
export * from './documents.js';
export * from './parity.js';
// Story 6.6 — peer-mesh deterministic 5-nearest selection: the pure engine + metric
// registry, the candidate-snapshot + selection/ping/response reads, and the persistence +
// annotation-event writers (selection, ping intents, response recording, AR-61 disposition).
export * from './peer-mesh.js';
export * from './peer-mesh-metric-registry.js';
export * from './peer-mesh-read.js';
export * from './peer-mesh-persist.js';
// Story 6.27a (PM7, PM8, PM11, PM12) — the neighbours' reply: save (as they go) / submit, `peerMeshReplyState` (row 6-31),
// the has_died → event mapping, and the member's / helpline's reads. ⛔ No decrypt (the handler's).
export * from './peer-mesh-reply.js';
// Story 6.7 — ground inspection: the assignment/photo persistence writers (schedule/reschedule/
// findings/photo/complete/refusal — row-lock + idempotency + write-path guards) + the read
// accessor (getClaimGroundInspection — ciphertext AS STORED; the AC5 absence-is-a-signal read).
export * from './ground-inspection-persist.js';
export * from './ground-inspection-read.js';
// Story 6.27d — the inspector's discrepancy comparison: the rule table, the ONE per-answer predicate (shared with 6.27b's
// warnings) and the answers fragment. Its writers live in `ground-inspection-persist.ts` (beside `lockClaimInWindow`).
export * from './inspection-discrepancy.js';
// Story 6.32 — the inspector's questionnaire for the family: the save (lock assignment → claim; ⛔ KMS) and the reads (the
// visit's live answers; the claim's family account for the ONE approvers' assembler — IQ7).
export * from './ground-inspection-questionnaire.js';
export * from './answer-code-index.js';
// Story 6.26a (GI1 / GI2) — the ground-inspection approval conjunct: ONE pure predicate over ONE read, used by
// the approval gate and the verifier console's "why it waits" section.
export * from './ground-inspection-approval.js';
// Story 6.26a (Task 2.1, `-283` A1) — the R9 queue predicate, once (a SQL fragment + the per-claim read).
export * from './r9-routing.js';
// Story 6.27a (PM8, Task 1) — the ANSWER WINDOW, once (the pure decision, the per-claim read, the SQL twin); 6.26a's
// `isClaimInGroundInspectionWindow` is a re-export of it.
export * from './answer-window.js';
// Story 6.8 — claim-time nominee bank: the latest-wins dual-account writer
// (recordClaimNomineeBankAccounts — claim row-lock + D3 collectable-window guard + delete-then-
// insert both rows + the claim.nominee_bank_recorded identity annotation) + the read accessor
// (getClaimNomineeBankAccountsCiphertext — ciphertext AS STORED; the AC3 absence-is-a-signal read for Epic 7/9).
export * from './nominee-bank-persist.js';
export * from './nominee-bank-read.js';
export * from './nominee-name-check.js';
export * from './nominee-name-check-read.js';
export * from './correction-queue-read.js';
// Story 6.27b (BD4, `-327` decision 2) — a hidden actor cannot approve; the ONE hide predicate as a shared fragment.
export * from './approver-own-visit.js';
export * from './nominee-name-check-persist.js';
// Story 6.20 — the nominee declaration in force AT THE DEATH: the claim-filed LOCK + the Story-6-22
// findings it consumes (D3, AC2, D17(c)), the EFFECTIVE declaration accessor + its bulk form + the pure
// D6 cutoff (D5), and the District Admin's DETERMINATION writer (D4). ⛔ `nominee-effective.ts` never
// imports `events.ts` (T5(b)).
export * from './nominee-lock.js';
export * from './nominee-person.js';
export * from './nominee-vote-undo.js';
export * from './nominee-finding-approval.js';
export * from './nominee-investigation-persist.js';
export * from './nominee-handover.js';
export * from './nominee-investigation-read.js';
export * from './succession-persist.js';
export * from './death-report.js';
// Story 6.39c — a trustee's decision on a lapse: the reads, the two guards that keep others from deciding first, and the ONE writer.
export * from './lapse-exception-read.js';
export * from './lapse-exception-persist.js';
export * from './lapse-claimant-read.js';
export * from './death-report-lock.js';
export * from './intake-door.js';
export * from './nominee-effective.js';
export * from './nominee-determination-persist.js';
// Story 6.21a — the death certificate's clear-date rule: the LEAF (the current-certificate snapshot, the D6
// upload predicate, D16's replacement trigger and the D7 approval conjunct), the District Admin's review
// writer, and the reads (the accepted review for 6.20's determination; the on-demand history).
export * from './review-window.js';
export * from './death-certificate-approval.js';
export * from './death-certificate-review-persist.js';
export * from './death-certificate-review-read.js';
// Story 6.19a — the claim CONTACT RECORD: the reads, the correction chain (W4a) and the D14 approval check
// (a leaf the three approval writers import), and the W1–W9 writer + its windows (which imports
// `state-trustee-decision-persist.ts` for `TRUSTEE_ROUTABLE_STATES` — so the check ⛔ never imports the writer).
export * from './claim-contact-agreement-copy.js';
export * from './claim-contact-check.js';
export * from './claim-contact-persist.js';
export * from './claim-contact-whatsapp-basis.js';
// Story 6.19b — the correction-return chase: the schedule (pure), the reminder decrypt + number hash, and the mark /
// runs / ONE resolver (6.19c calls the mark writer, the run opener, end-run and the resolver — ⛔ never re-derives).
export * from './correction-schedule.js';
export * from './correction-crypto.js';
export * from './correction-chase.js';
export * from './correction-reminder-record.js';
export * from './correction-letter.js';
export * from './correction-chase-read.js';
// Story 6.19c — the closure, the Super Admin's review / directions / decision, "no correction needed" (NEW module —
// ⛔ imported by correction-chase.ts or state-trustee-decision-persist.ts, S-T1).
export * from './correction-closure.js';
export * from './correction-closure-read.js';
export * from './closure-letter.js';
export * from './correction-closure-jobs.js';
// Story 6.19c (AC15) — the re-file guard after a closure for no response.
export * from './refile-guard.js';
// Story 6.19d — the replacement-certificate reminder: its schedule (the Panel's 25 days), its runs + planner +
// recipients (the contact record's people — CR6), its reminder record, and the ONE letter per person per claim.
// ⛔ Imported by nothing in 6.19b / 6.19c / 6.21a (`2026-10-03-276` CR14).
export * from './certificate-reminder-schedule.js';
export * from './certificate-reminder.js';
export * from './certificate-reminder-record.js';
export * from './certificate-letter.js';
export * from './certificate-reminder-read.js';
// Story 6.37c — the DELIVERY LADDER (a reminder REPORTED undelivered is followed up — the same reminder twice more, then a
// call or a letter — `-350` / `-351`): its pure rules (the read-time B1 mapping, the start, the ends, the step gate,
// the ask), its leaf reads (the chase readers and the closure gate read ladders through them — ⛔ a cycle), and its
// record (the CAS moves, the ladder SMS's re-check under each chase's lock, the ask's writer). ⛔ Decides nothing.
export * from './contact-ladder.js';
export * from './contact-ladder-read.js';
export * from './contact-ladder-record.js';
export * from './contact-ladder-whatsapp-delivery.js';
export * from './contact-ladder-whatsapp-record.js';
// Story 6.37c (LD10) — the District Admin's CALL RECORD (both chases): the checks (D30, the recipient set, LD11's nominee
// gate), the writer under both chase locks (a reached call ends the person's running ladders), the list, the reveal's read.
export * from './contact-call.js';
export * from './admin-directory.js';
// Story 6.20 (D7) — the genuine-mistake CORRECTION: raise, District Admin step, Pariwar Admin step (applies).
export * from './nominee-correction-persist.js';
// Story 6.20 (D14, AC13) — the `-239` refusal's two reads: the Pariwar Admin's read surface and the
// derived ground-inspection inheritance source. The refusal itself is the shipped verifier denial.
export * from './nominee-refusal-read.js';
// Story 6.24a (`2026-10-07-292` RF1, RF5, RF14, RF15) — "a suspicion refusal STANDS", once: the fragment, the per-death
// read, the FINAL-approval wait, the 90-day appeal limit and the per-death keys. Read-only (⛔ never reaches `events.ts`).
export * from './suspicion-refusal.js';
// Story 6.28 (`2026-10-11-319` OP1) — "one payment per death", once: the three state lists, the fragments (another finally
// approved / payment-committed / open claim of the death) and the thin reads. Read-only (⛔ never reaches `events.ts`).
export * from './one-payment-per-death.js';
// Story 6.24a (RF6) — the CLOSURE writer (`closeClaimsHeldBySuspicionAppeal`, called by the three reversal writers) and the
// per-death reversal key; and the two leaves it needs without an import cycle (`appeal-lock.ts` is re-exported through
// `appeal-persist.ts`, `appeal-panel-session.ts` through `appeal-panel-persist.ts`).
export * from './suspicion-refusal-persist.js';
// Story 6.22f — the fraud flag's standing (ONE definition), the approval conjunct it feeds, the approvers' line and DL10's rule. A LEAF.
export * from './fraud-flag-approval.js';
// Story 6.22 — the fraud register's investigation: the helpline operator's flag and the District Admin's finding; Story 6.22f — the
// close as "the death is real" and the one-time re-open.
export * from './fraud-investigation-persist.js';
// Story 6.39 — the staff membership check before any drive (`2026-10-31-424` Q1 (a) C, `2026-10-31-430` Q1 B): the
// import-free fee-date / death-date comparison (the API handler calls it — it opens the certificate's date); the
// LEAF approval conjunct + the ONE state function (all six approval sites, the cycle-freeze commit's re-check, the
// deny-reason guard, the console's packet section); the reads (the joining receipt, the live check); the writer.
export * from './fee-death-date.js';
export * from './joining-wait.js';
export * from './membership-check-approval.js';
export * from './membership-check-read.js';
export * from './membership-check-persist.js';
// Story 6.39a — the finance officer's bank date: the reads (live record, the two-section list) and the writer.
export * from './fee-bank-date-read.js';
export * from './fee-bank-date-persist.js';
export * from './renewal-reference-persist.js';
// Story 6.24b (`2026-10-08-295` RB8, RB10) — the SUSPICION NOTICES' domain half: the three selectors, the claim-row lock and
// its re-check, the recipients (`readRefusedFilerRecipient`) and the notice-row claim / finalise / expire helpers. A WRITE
// module (⛔ an NW1 entry); ⛔ nothing here decrypts.
export * from './suspicion-notice.js';
// Story 6.42 — the ANSWER NOTICE's domain half: the one definition of an answer, the due selector, the claim-row lock and its re-check, the
// hold park, the give-up and the notice row's claim / finalise. A WRITE module; ⛔ nothing here decrypts.
export * from './answer-notice.js';
// Story 6.41 — who the claimant of a request is now (shared by the answer notice and the helpline's code), and what the records say before a family files. READ
// modules; ⛔ nothing here decrypts.
export * from './claimant-recipient.js';
export * from './prefile-outlook.js';
// Story 6.46 — what the helpline can tell a family whose answer is ⛔ a refusal: approved, a won review, a closed request. READ only.
export * from './helpline-answer.js';
// Story 6.44 — which of the five steps a family's request is at. READ only.
export * from './request-step.js';
// Story 6.27c — the neighbours' text: the detail grammar, the locked begin, the replacement, the sweep's reads (`-311` PM1 / PM4 / PM5).
export * from './peer-mesh-request.js';
// Story 6.31 — the neighbours' WhatsApp reminder: the locked begin, the marker, the finalise / park, the sweep's reads (0171).
export * from './peer-mesh-wa-reminder.js';
// Story 6.36d (`2026-10-23-386`) — the deceased's nominee mobiles as login blind indexes (decrypt + HMAC OUTSIDE any tx), and
// the selection's anchor cut the send-time children read them by.
export * from './peer-mesh-nominees.js';
// Story 6.25 (`2026-10-09-299` RE1–RE5, RE8, RE11) — the STAFF EMAIL of a `-239` refusal: the sweep's domain half (selector,
// give-up, claiming transaction, compare-and-set) and ADR-0040's two identity-data reads (Q1 recipients, Q2 the address ciphertext).
export * from './suspicion-staff-email.js';
export * from './staff-email-identity-read.js';
// Story 6.23a — the nominee-change WARNINGS and the ONE approval rule over them (NW1–NW6), the WARNING-REASON LIST
// (NW16, NW17), and the District Admin's reason for a LATE warning (NW14). ⛔ `approval-warnings.ts` and
// `approval-warning-reasons.ts` never reach `events.ts`, `nominee-name-check.ts` or `nominee-lock.ts` (NW1).
export * from './approval-warning-reasons.js';
export * from './approval-warnings.js';
export * from './approval-warnings-persist.js';
// Story 11b.3a (AC3, AC4, AC5) — the per-Pariwar NOMINEE-BANK MASKING schedule: the PURE projection
// + predicate, and the governed schedule accessor. ⛔ Neither ever touches a bank row: cl.10(g)
// keeps the complete details in the protected internal record and masking is a PROJECTION.
export * from './nominee-bank-masking.js';
export * from './nominee-bank-masking-policy.js';
// Story 6.10 — the verifier-console prior-decisions + recent-precedents reads (sections (e)/(f)) +
// the 6.11 decision-read-model dependency contract (VerifierDecisionRecord) + the pure ordering /
// latest-3-exclude-current helpers. Producer-gated: returns `not_available_yet` until Story 6.11 (D6).
export * from './verifier-console-read.js';
// Story 6.11 — verifier DECISION-METADATA vocabulary: the bounded reason-code + outcome pgEnums/tuples
// and the SINGLE outcome↔reason-code compatibility source of truth (REASON_CODE_OUTCOME_COMPAT +
// isReasonCodeValidForOutcome), consumed by BOTH the contract superRefine and the domain write-path (AC8).
export * from './verifier-decision.js';
// Story 6.11 — the decision read model producer queries (getPriorVerifierDecisions /
// getRecentInScopePrecedents) + the atomic adjudication/supersession writers + write-path guards.
export * from './verifier-decision-persist.js';
// Story 6.12 — shepherd assignment writers + candidate resolver: the scope-respecting workload-balanced
// contactable candidate pool (resolveShepherdCandidates), the automatic first-assignment (assignShepherd
// — advisory lock + pre-write idempotency + candidate pick), the manual/fallback reassignment
// (reassignShepherd — self-assignment guard + atomic supersession + re-emit), the live-assignment read +
// the manual-path contactability resolver, and the typed write-path guards. Claim-scoped (not top-level).
export * from './shepherd-assign-persist.js';
// Story 6.12 — the LIVE-shepherd read (getLiveShepherd) consumed by the member card (AC3) + the admin
// verifier-console shepherd section (AC6). Scope-safe; returns the display + contact snapshot or null.
export * from './shepherd-read.js';
// Story 6.13 — State-Trustee cycle-freeze DECISION-METADATA vocabulary: the phase/outcome/reason-code
// pgEnums/tuples + the trustee-scoped compat/required rules (TRUSTEE_REASON_CODE_OUTCOME_COMPAT +
// isTrusteeReasonCodeValidForOutcome + trusteeReasonCodeRequiredForOutcome), consumed by BOTH the contract
// superRefine and the domain write-path (D-F). Trustee-scoped names (the 6.11 verifier-decision.ts owns the
// generic names).
export * from './state-trustee-decision.js';
// Story 6.13 — the four atomic cycle-freeze write paths (voteOnFrozenClaim / routeToR9 / resolveEscalation /
// commitCycleFreeze — DB-only, the trigger is the handler's job), the compound pending read model, and the
// typed write-path guards. Claim-scoped (not top-level).
export * from './state-trustee-decision-persist.js';
// Story 14.1 (AC6) — the cycle-freeze commit's per-claim re-checks as ONE shared, lock-free function (the commit calls it under
// its locks; the pending preview without). `getLiveReturnRow` stays module-internal.
export {
  COMMIT_RECHECK_SKIPS,
  type CommitRecheckClaim,
  type CommitRecheckSkip,
  recheckCommitCandidate,
} from './commit-recheck.js';
export * from './cycle-freeze-read.js';
// Story 6.14 — R9 special-case voting: the bounded vocabulary (vote / voting_requirement / session-outcome
// pgEnums + tuples), the allowed-clause set (R9_VOTING_CLAUSE_IDS + isR9VotingClauseId), and the PURE,
// DATA-driven derivations (deriveVotingRequirement / r9QuorumFor / computeR9Outcome — panel-size denominator).
export * from './r9-voting.js';
// Story 6.14 — the four atomic R9 voting write paths (openR9VotingSession / castR9Vote / finalizeR9Outcome /
// cancelR9VotingSession — advisory-locked per claim; finalize is the sole lifecycle-changer via
// projectClaimState) + the queue/panel/votes-by-trustee read models + the typed write-path guards.
export * from './r9-voting-persist.js';
// Story 6.16a — the last refusal lets the dead member's account go (a leaf: the three refusal writers call it).
export * from './last-refusal.js';
export * from './r9-voting-read.js';
// Story 6.15 — concealment-flagged claim path: the tri-state verifier concealment-linkage assessment
// vocabulary (linked | not_linked | unable_to_determine — the human-supplied claim.concealed_ima_condition_linked
// fact, D-D), the assessment write path (recordConcealmentAssessment — advisory-locked; atomic supersession +
// the same-tx claim.concealment_assessed identity event, D-E) + the live/bulk read accessors, and the
// tri-state concealment PRODUCER (assessClaimConcealment / assessClaimConcealmentBulk — reads the assessment,
// invokes the reviewed engine R14 eval; flag-surface-only, never derived from redacted validity flags — D10).
export * from './concealment-assessment.js';
export * from './concealment-assessment-persist.js';
export * from './concealment-review.js';
// Story 6.16 — internal 3-stage appeal (the LAST story of Epic 6): the appeal vocabulary (five pgEnums + the
// FROZEN computeAppealOutcome tally helper + the panel bounds + the Tier-1 ciphertext boundary + the D-H SLA
// config shape), the reviewer-conflict/exhaustion/SLA-status derivations (appeal-eligibility.ts), and the
// write-paths: Stage-1/3 single-decider (appeal-persist.ts) + the Stage-2 panel (appeal-panel-persist.ts —
// the R9 pattern MINUS the clause registry). All emit the pre-defined Story 6.1 appeal events via
// projectClaimState + the new claim.reversed publish hook (D-A); the reducer stays TOTAL.
// ⚠ Since Story 6.39c (2026-12-26) no public page reads `claim.reversed`; the event stays as a record.
export * from './appeal.js';
export * from './appeal-eligibility.js';
export * from './appeal-persist.js';
export * from './appeal-panel-persist.js';
// Story 6.16a — whose turn it is on an appeal, and when a step is late (pure; the list, the case and the Trustee worklist).
export * from './appeal-work.js';
export * from './appeal-read.js';
// Story 6.43 — what a family writes and sends with its review: who refused the claim and the staff pages' mark, who may open it, and the writers.
export * from './appeal-family-sent.js';
export * from './appeal-family.js';
export * from './appeal-family-persist.js';
