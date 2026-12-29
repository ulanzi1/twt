// Module-local English copy for the verifier console (Story 6.10) — the ground-inspection / helpline
// precedent: console chrome copy lives HERE, NOT in @twt/i18n runtime keys, so the i18n-parity gate
// stays untouched (this admin surface is English-facing; there is no member-app locale parity to hold).

import type { ApprovalWarningKind, DeathCertificateRegisterCheck, VerifierConsolePacket } from '@twt/contracts';

type SuspicionRefusalAppealPosition = VerifierConsolePacket['suspicionRefusal']['keptApartFrom'][number]['appeal'];
type SuspicionAppealWaitReason = NonNullable<VerifierConsolePacket['suspicionRefusal']['finalApprovalWaits']>;

/** Mirrors `VerificationDecisionStrip`'s own `reviseBlocked` prop union (re-review 2026-10-05). */
type ReviseBlockedReason = 'warning_approval_final' | 'warnings_not_current' | 'unavailable';

export const verifierConsoleEn = {
  shell: {
    title: 'Verifier console',
    claimLabel: 'Claim',
    memberLabel: 'Deceased member',
    stateLabel: 'Claim state',
    readOnlyBadge: 'Read-only',
    decisionSlotEmpty: 'Decision controls are not available on this screen.',
    skipToDecision: 'Skip to decision',
  },
  scope: {
    activeLabel: 'Active Pariwar',
    switchLabel: 'Switch Pariwar',
    switchHelp: 'Switching clears the current claim and opens the selected Pariwar.',
  },
  sections: {
    identity: 'Deceased member & validity',
    concealment: 'Concealment review',
    documents: 'Document parity (OCR)',
    peerMesh: 'Peer-mesh responses',
    groundInspection: 'Ground inspection',
    priorComments: 'Prior verifier comments',
    precedents: 'Recent in-scope precedents',
    shepherd: 'Assigned shepherd (family contact)',
  },
  states: {
    empty: 'No records yet.',
    unavailable: 'Temporarily unavailable — this signal could not be loaded. Try again shortly.',
    notAvailableYet: 'Not available yet — this signal is provided by a later release.',
    loading: 'Loading signals…',
    forbidden: "You don't have access to this claim from your current scope — try switching Pariwar, or contact your administrator.",
  },
  concealment: {
    flagged: 'Flagged for concealment review',
    notFlagged: 'No concealment flag',
    notEvaluated: 'Concealment review not yet evaluated',
    indicatorOnly: 'Presence indicator only — full detail is reviewed by the State Trustee.',
    clauseVersionLabel: 'Rule version (R14)',
    // The PROMINENT banner shown above all signals when the claim is flagged (AC1). It must NEVER read as
    // a denial — the claim routes to the State Trustee for an explicit decision; it is never auto-denied.
    bannerTitle: 'Concealment review required',
    bannerBody:
      'This claim is flagged for concealment review. It is NOT auto-denied — it routes to the State Trustee for an explicit uphold/override decision.',
  },
  // The verifier concealment-linkage assessment control (Story 6.15, AC7) — records the human judgement
  // (linked | not_linked | unable_to_determine). A review annotation; it flags/routes, it never decides.
  concealmentAssessment: {
    heading: 'Concealment linkage assessment',
    help: 'Record whether an undeclared IMA-listed condition appears linked to the death. This is a review annotation — it never decides the claim (the State Trustee decides).',
    kindLabel: 'Assessment',
    kindPlaceholder: 'Select an assessment…',
    kinds: {
      linked: 'Linked — undeclared condition appears linked to the death',
      not_linked: 'Not linked — no linkage found',
      unable_to_determine: 'Unable to determine',
    },
    noteLabel: 'Note (optional)',
    notePlaceholder: 'Optional context for this assessment (encrypted).',
    noteEncryptedNote: 'Stored encrypted; never shown on audit lines.',
    submit: 'Record assessment',
    processing: 'Recording…',
    kindRequiredError: 'Select an assessment before recording.',
  },
  validity: {
    validityLabel: 'Validity',
    valid: 'Valid',
    invalid: 'Not valid',
    standingLabel: 'Standing',
    active: 'Active',
    inactive: 'Not active',
    specialFlags: 'Special flags',
    // ⭐ Story 6.39c (S12; DL13) — this panel is worked out for TODAY and can mislead on a claim.
    todayNotDayOfDeath: "This shows the member's standing today, not on the day of death. For a claim, see the membership check.",
  },
  identity: {
    dateOfBirthLabel: 'Date of birth',
  },
  shepherd: {
    nameLabel: 'Shepherd',
    roleLabel: 'Role',
    note: 'The family’s named point of contact. Read-only — being shepherd grants no adjudication power.',
  },
  peerMesh: {
    responders: 'Distinct responders',
    pinged: 'Pinged peers',
    noResponseNote: 'A non-response is an absence — it is never counted as a denial.',
    confirmed: 'Confirmed',
    denied: 'Denied',
    unknown: 'Unknown',
    annotationsNotAvailableYet: 'Verifier annotations — not available yet; this signal is provided by a later release.',
    // ⭐ Story 6.27a (PM13) — the 72-hour line, each neighbour's send status (EVERY value of the ping's column), and the
    // answers' provenance. English only (F22). ⛔ A neighbour's answer never refuses a claim — the line says so.
    window: {
      pending: (until: string) => `Still open until ${until}`,
      // Second-pass review S39 — between the 72-hour expiry and the window worker's count (⛔ "open until" a past time).
      counting: 'The 72 hours have passed — the answers are being counted',
      sufficient: '3 or more answers',
      insufficient_responses_fallback: 'Fewer than 3 answers in 72 hours — the ground inspection is the main check',
      skipped: 'No neighbour could be chosen',
    },
    sendStatus: {
      not_sent: 'Not sent yet',
      attempting: 'Sending',
      accepted: 'Text sent',
      rejected_invalid_number: 'Text could not be delivered',
      rejected_unreachable: 'Text could not be delivered',
      no_target: 'Not texted',
      error: 'Text failed',
      skipped_superseded: 'Not texted — the claim had moved on',
    },
    submitted: 'Submitted',
    notSubmitted: 'Not submitted yet',
    noAnswerYet: 'No answer yet',
    savedApp: 'answered in the app',
    savedHelpline: 'recorded by the helpline',
    changed: (n: number) => (n === 1 ? 'changed 1 time' : `changed ${n} times`),
    couldNotShow: 'Could not be shown just now',
    noName: 'No name on record',
    // ⭐ Story 6.36 (SW24; `-308`, `-326` BD1 A) — where each person came from (⛔ shown for a 6.6 selection — `null`).
    source: { workplace: 'Chosen from the workplace', named_by_member: 'Named by the member' },
    // ⭐ Story 6.36 (SW20; `-331` SC1 A; `-339` RF1 C) — a refile can use an earlier filing, excluding lifted claims.
    // ⭐ Story 6.36d (ND7; `2026-10-23-384` Q2 A ratified the warning, ⛔ its wording — the author's): "or their nominees".
    recentChangeBeforeFiling: "The member's workplace, the people they named or their nominees changed in the 90 days before the filing used to choose whom to ask.",
    callbackMobile: 'May be phoned on',
    // Story 6.27b (`-328` read with `-329`) — the Super Admin sees a texted neighbour's number whatever they answered:
    // ⛔ "may be phoned" beside a "No".
    callbackMobileSuperAdmin: 'Mobile',
    signalNote: "A neighbour's answer is a signal to weigh beside the ground inspection — it never refuses a claim on its own.",
    // Story 6.27b (PM13's flags; AC8) — ⛔ a date in any of these words (the answer above shows it).
    warningFlag: {
      has_died: '⚠ Says the member has not died',
      death_date: '⚠ More than a day from the date on the accepted death certificate',
      unknown: 'Warning could not be checked just now',
    },
    // ⭐ Story 6.27d (R5, R4a; AC6) — the inspector's discrepancy, story-minted English (⛔ ruled copy): which questions the
    // inspector was shown as differing at completion, and the family's re-told answers, each with its author.
    inspectionDiscrepancy: {
      heading: "The ground inspector's re-check with the family",
      shown: (completedAt: string, shownAt: string) => `Visit completed ${completedAt} · result recorded ${shownAt}`,
      noDifference: 'No difference from the neighbours was shown to the inspector.',
      // ⭐ Story 6.32 (AC6) — + ③ / ④ (a per-key TABLE — TR12: every compared key has a label, a test pins it).
      question: {
        has_died: 'Whether the member has died',
        death_date: 'The date of death',
        death_cause: 'How the member died',
        death_illness: 'Which illness',
      },
      label: 'Recorded after the difference was shown',
      by: (author: string, at: string) => `${author}, ${at}`,
      noNote: 'No note recorded',
      noteUnavailable: 'This note could not be shown',
    },
    // ⭐ Story 6.32 (`2026-10-28-413` IQ7 (A); AC8, AC10) — the FAMILY's answers at the ground inspection, beside the
    // neighbours' (the SAME audience). Context only — the words say so (`-304` Q3 A: ⛔ a warning, ⛔ a flag).
    familyAccount: {
      heading: "The family's answers at the ground inspection",
      contextOnly: 'Background only — never a reason to hold, flag or refuse the claim.',
      visit: (completedAt: string) => `Visit completed ${completedAt}`,
      visitUndated: 'Visit completed',
      letter: "The head of the school or office's letter",
      letterValue: { collected: 'Collected', not_collected: 'Not collected', not_recorded: 'Not recorded' },
      unavailable: 'This answer could not be shown',
      // ⭐ Second review S22 (BigDev: "S22 A") — a claim approved on an INHERITED inspection: a pointer, ⛔ the answers.
      // Patch review — the console's own form for the source ("Claim:" + the id as code), and ⛔ "recorded on that claim" (it
      // read as a place the approver can open — the refused claim is ⛔ at an approving step).
      inheritedFrom: "This claim relies on the ground inspection of the refused claim; the family's answers were recorded at that inspection. Claim:",
    },
  },
  // ⭐ Story 6.27b (BD4, `2026-10-13-327` decision 2) — ONE neutral block for an approver whose own ground visit on the claim
  // is pending: ⛔ a kind, ⛔ a count, ⛔ a word about neighbours (any of those would tell an inspector a neighbour answered).
  ownVisitPending:
    'A ground visit on this claim is assigned to you and is not finished. It must be completed, or given to someone else, before you can approve.',
  // ⭐ Story 6.27b code review round 2 (X2; `@twt/contracts` `withheld-note.ts`) — a staff NOTE withheld from this reader,
  // said in words on EVERY surface (⛔ never an empty note, a blank or a dash, which would read as "they wrote nothing").
  // `own_visit` — the reader's own ground visit on the claim is pending: ⛔ a word about neighbours or about what the note
  // says. `check_failed` — the hide check itself failed: the console's existing could-not-be-shown words (⛔ "hidden").
  noteWithheld: {
    own_visit: 'Not shown while a ground visit on this claim is assigned to you.',
    // Review Y4 — a CROSS-CLAIM list (the console's recent precedents, the R9 votes-by-trustee transcript): the visit is
    // on THAT claim, ⛔ the one on screen.
    own_visit_other_claim: 'Not shown while a ground visit on that claim is assigned to you.',
    check_failed: 'Could not be shown just now',
  },
  // Story 6.27b (PM24) — the later approvers' on-demand disclosure of the neighbours' answers. English only (F22).
  neighboursPanel: {
    toggle: "Neighbours' answers",
    loading: 'Loading the neighbours’ answers…',
    ready: 'The neighbours’ answers are ready.',
    notAtStep: 'Nothing to show at this step',
  },
  // Story 6.11 — the decision strip (approve/deny/escalate + reason-code + rationale + audit trail).
  decision: {
    heading: 'Verification decision',
    approve: 'Approve',
    deny: 'Deny',
    escalate: 'Escalate to State Trustee',
    revise: 'Revise decision',
    approveShortcut: '1',
    denyShortcut: '2',
    escalateShortcut: '3',
    reasonLabel: 'Reason code',
    reasonPlaceholder: 'Select a reason…',
    rationaleLabel: 'Rationale (brief)',
    rationalePlaceholder: 'Add a brief rationale…',
    rationaleEncryptedNote: 'This note is encrypted and access-controlled — visible only to authorized reviewers.',
    rationaleRequiredNote: 'A rationale is required for a Deny and for the "Other" reason.',
    rationaleMaxNote: 'Up to 500 characters.',
    otherOptionLabel: 'Other (specify)',
    submit: 'Submit decision',
    processing: 'Submitting…',
    confirmTitle: 'Confirm this decision',
    confirmBody: 'This action is recorded and attributed to you. It cannot be undone here.',
    confirmYes: 'Confirm',
    confirmCancel: 'Cancel',
    historicalNote: 'This claim is resolved — the decision is shown for reference and cannot be changed here.',
    reasonRequiredError: 'Select a reason code before submitting.',
    rationaleRequiredError: 'A rationale is required for this decision.',
    submitError: 'The decision could not be submitted. Please try again.',
    stepUpRequired: 'A fresh step-up verification is required to revise a decision.',
    displayNameMissing: 'Your account has no display name configured — contact an administrator to enable adjudication.',
    decisionConflict: 'This claim was already updated — reload to see the latest state before trying again.',
  },
  // ── Story 6.23a — the nominee-change WARNINGS (`-261` D1, `-262` FQ2 / FQ8 A, `-264` FQ12, `-277` Q3 B) ──────
  // ⛔ No string here says a version "is suspicious", "should be discarded", or that the claim is refused: a warning is
  // information, and approving over it needs a warning reason and a note (NW6). ⛔ No microcopy vocabulary term.
  approvalWarnings: {
    // Story 6.26b (RD10) — kind-neutral: the warnings are no longer only about a nominee change.
    heading: 'Warnings on this claim',
    kindLine: {
      post_death_version: 'A nominee version is dated on or after the date of death on the accepted death certificate.',
      recent_nominee_change: 'A nominee was named or changed within 90 days before the first claim for this death was filed.',
      // Story 6.26b (GI11 [b]) — ⛔ no date in any of these words (AC9b): the console's inspector lines show the dates.
      inspection_death_date_differs:
        'A date of death recorded at the ground inspection differs from the date on the accepted death certificate.',
      original_certificate_mismatch:
        'The inspector found that the original death certificate does not match the copy this claim relies on.',
      // `-289` L1 — the warning stands for THIS certificate even if a later check of it was recorded as matching.
      register_check_mismatch: 'The government death register was recorded as not matching this death certificate.',
      // Story 6.28 (OP5, OP10) — ⛔ the other claim's id, filer, nominee or state here (the console's OP14 section shows it
      // by reference).
      other_claim_for_death: 'Another claim for this death has been filed and is not closed.',
      // Story 6.27b (PM9) — ⛔ no date, ⛔ no neighbour's name: the neighbours' answers section shows which answer.
      peer_says_not_died: 'A member the Trust asked about this death answered that the member has not died.',
      peer_death_date_differs:
        'A member the Trust asked about this death gave a date of death more than a day from the date on the accepted death certificate.',
    } satisfies Record<ApprovalWarningKind, string>,
    stripIntro:
      'You may still approve. Choose a warning reason and write a note saying why — the claim is not refused, and your approval reason above stays as it is.',
    pickerLabel: 'Warning reason',
    pickerHelp: 'Each reason was written by the Super Admin. Read when to use it before you choose.',
    whenToUse: 'When to use',
    builtIn: 'Built in',
    addedBy: (name: string, date: string) => `Added by ${name} on ${date}`,
    replaces: (label: string) => `Replaces “${label}”`,
    selected: (label: string) => `Chosen warning reason: ${label}`,
    noneChosen: 'No warning reason chosen yet.',
    reasonRequiredError: 'Choose a warning reason before approving.',
    noteRequiredError: 'Write a note saying why you approve despite the warnings.',
    confirmWarnings: 'Warnings shown',
    confirmReason: 'Warning reason',
    unavailable: 'The warnings on this claim could not be read, so approval is unavailable until they load. Reload to try again.',
    reviseBlocked: {
      warning_approval_final:
        'This claim shows a warning (or one has already been answered), so this approval is final and its reason and note stay as written.',
      warnings_not_current:
        'Revising returns once the nominee determination is recorded again against the accepted death certificate.',
      unavailable: 'The warnings on this claim could not be read, so revising is unavailable until they load. Reload to try again.',
    } satisfies Record<ReviseBlockedReason, string>,
    // The District Admin's answer to a warning that appeared AFTER the approval (NW14 — its own record).
    late: {
      heading: 'A warning appeared after the approval',
      intro:
        'Record a warning reason and a note for the warnings that appeared after the District Admin approved. Earlier notes stay as written; this adds a new one.',
      uncovered: (n: number) => (n === 1 ? '1 warning appeared after the approval.' : `${n} warnings appeared after the approval.`),
      // The AC's clause VERBATIM (*"a late reason recorded by the approver cannot clear their own approval"* — `-279` A1:
      // it fails to count ONLY for its own recorder's approval), then a PERMISSIVE tail that holds for every viewer, ⛔ not
      // only the approver (code review round 4 — BigDev *"1"*; round 3's "yours is still needed" over-corrected).
      ownCannotClear:
        'Another person has answered these warnings, but a late reason recorded by the approver cannot clear their own approval. You may record your own reason and note.',
      noteLabel: 'Your note',
      submit: 'Record the reason and note',
      processing: 'Recording…',
      recorded: 'Your reason and note are recorded.',
      // The panel's OWN fallback — ⛔ never the decision strip's "The decision could not be submitted" (code review round 3).
      submitError: 'The reason and note could not be recorded. Reload the claim to see its latest state.',
    },
    errors: {
      warningReasonRequired: 'This claim shows a warning — choose a warning reason and write a note to approve it. The claim is not refused.',
      warningReasonUngrounded: 'This claim shows no warning — approve it without a warning reason.',
      warningReasonUnavailable: 'That warning reason was replaced or is no longer on the list — please choose again.',
      lateNothingUncovered: 'Every warning that appeared after the approval is already answered by your own record.',
      lateDeterminationRequired: 'Record the nominee determination against the accepted death certificate first — the warnings are not known until then.',
      lateNoApproval: 'This claim has no live District Admin approval for a late reason to answer.',
      lateNotRecordable: 'A late reason cannot be recorded in this claim’s current state.',
      lateMissingDisplay: 'Your account has no display name configured — contact an administrator before recording a late reason.',
      // Story 6.23b — the WAIT (`-277` Q3 B) and R9's per-vote refusal (`-279` A2). ⛔ Never "try again", ⛔ never a refusal.
      lateWarningReasonRequired:
        'This claim is waiting for the District Admin to record a reason for a warning that appeared after their approval. It is not refused.',
      approveVotesNeedWarningReason: (n: number) =>
        n === 1
          ? 'One approve vote does not answer every warning now showing on this claim — that voter must revise their vote with a warning reason. The claim is not refused.'
          : `${n} approve votes do not answer every warning now showing on this claim — each of those voters must revise their vote with a warning reason. The claim is not refused.`,
      // Code review 2026-10-06 (P37) — the `vote_ids`-missing fallback: never guess a count.
      approveVotesNeedWarningReasonUnknownCount:
        'Some approve votes do not answer every warning now showing on this claim — each of those voters must revise their vote with a warning reason. The claim is not refused.',
    },
    // ⭐ Story 6.23b (EA7) — the LATER approvers' surfaces (the final vote, an escalation, an R9 vote, the Super Admin, "no
    // correction needed"): the same kind lines and picker as the District Admin's, these words around them.
    later: {
      intro: 'You may still approve. Choose a warning reason and write a note saying why — the claim is not refused.',
      // The WAIT, shown BEFORE the approve control (⛔ a 409 the screen did not explain).
      waits:
        'This claim is waiting for the District Admin to record a reason for a warning that appeared after their approval, so approval is unavailable until they do. It is not refused.',
      // `-279` A1 — the person the wait holds can ⛔ not clear it.
      ownReasonExcluded:
        'A late reason you recorded cannot clear your own approval — someone else who can approve claims here (the District Admin, another Pariwar Admin or the Super Admin) and who is not approving it themselves must record theirs.',
      ownReasonExcludedR9:
        'A late reason recorded by an approve voter on this panel, or by the person finalizing it, cannot clear this approval — someone else who can approve claims here (the District Admin, another Pariwar Admin or the Super Admin) must record theirs.',
      // RD11 — one approve vote's own reason does not answer every current warning.
      voteMustBeRevised: 'This approve vote does not answer every warning now showing — it must be revised with a warning reason before the outcome can be finalized.',
      // D27's approve — its OWN note, ⛔ the Keep note (Trap 4).
      approveNoteLabel: 'Your note for this approval (required with a warning reason)',
      // Code review 2026-10-06 — a warning shows, approving is NOT blocked, but the Pariwar's reason list came back
      // empty. Without this, the picker renders zero options and Approve is stuck with no explanation on screen.
      // Code review round 2: DEFENSIVE — ⛔ not reachable today (the built-in generic is always first in the list, and the list
      // is read with the warnings, so an empty one comes only with `available: false`). Round 1's words ("⛔ none configured
      // … ask a Super Admin to add one") described a state the system cannot be in.
      // Round 3: ⛔ never "approving is unavailable" — the branch does ⛔ not disable Approve; it says only what it knows.
      noOptionsConfigured: 'The warning reasons could not be loaded. Reload the page before approving.',
    },
  },
  // ── Story 6.18 — the nominee NAME CHECK (`2026-09-19-226` cl.3/cl.5) ──────────────────────
  // ⛔ NO match hint, NO score, NO diff wording anywhere in this block: the console SHOWS two lists
  // and RECORDS a human judgement. The only "highlight" is `approvedWithDifference`, which reports
  // what the District Admin themselves recorded (AC8).
  nameCheck: {
    heading: 'Nominee name check',
    intro:
      "Read the name on each bank account beside the nominee(s) the member declared, then record whether they match. The system does not compare them.",
    loading: 'Loading the names…',
    loadError: 'The names could not be loaded.',
    // ⭐ The on-demand disclosure, shared by the Pariwar Admin's card and the R9 panel. These were
    // three hard-coded English literals inside `R9CasePanel`, bypassing this table entirely.
    disclosureToggle: 'Check nominee names',
    accountsHeading: 'Name on the bank account',
    nomineesHeading: 'Nominee the member declared',
    accountLabel: 'Account',
    nomineeLabel: 'Nominee',
    filerNote: 'Note from the filer',
    noAccounts: 'No bank accounts have been given for this claim yet.',
    // ⭐ "needed", not "missing"/"rejected" — cl.7 makes the claim WAIT, never be refused (AC6).
    bankDetailsMissing:
      'This claim needs both bank accounts before it can be checked or approved. It waits until they are added — it is not refused.',
    noNominees: 'The member declared no nominees.',
    unreadable: 'Could not be read',
    anonymized: 'Removed at this person’s request',
    declaredAt: 'Nominees declared',
    filedAt: 'Claim filed',
    recordedBy: 'Checked by',
    notYetChecked: 'No name check has been recorded for this claim yet.',
    // ⭐ A DIFFERENT SENTENCE FROM `notYetChecked`, and the difference is the point (code review
    // 2026-09-20). A stale check is ⛔ not an absent one: a colleague did the work and a correction
    // invalidated it. Telling them "nobody has checked" erases that and reads as an accusation.
    checkStale:
      'A name check was recorded, but the bank details or the declared nominees have changed since. It no longer applies — please read the names again and record a fresh check.',
    // ⚠ The blocked reason when the District Admin's OWN recorded verdict is what blocks the
    // approval. The generic `approveBlocked` told them to "record the name check" for a claim on
    // which they had already recorded one — which reads as the console not having noticed.
    approveBlockedSentBack:
      'You recorded that a name does not match, so this claim cannot be approved. Have the bank details corrected, then record the name check again. The claim stays open and is not denied.',
    recordedVerdicts: 'What was recorded',
    // ⚠ The name-check errors have their OWN table: routing them through the DECISION table meant
    // every one of them read "The decision could not be submitted. Please try again." — wrong about
    // what happened, and wrong about what to do next.
    errorStale:
      'The bank details or the declared nominees changed while you were looking. Read the names again — they have been reloaded — and record a fresh check.',
    errorInvalid: 'That check could not be recorded. Choose a verdict for each account, and a reason for any clerical difference.',
    errorForbidden: 'You do not have permission to record the name check for this claim.',
    errorGeneric: 'The name check could not be completed. Please try again.',
    statusUnavailable:
      'The name-check status could not be read just now — this is not a statement about the claim. Reload before approving.',
    checkNotRecordableHere:
      'A name check cannot be recorded while the claim is in this state.',
    approvedWithDifference: 'Approved with a name difference',
    verdictLabel: 'Verdict for account',
    verdictPlaceholder: 'Select…',
    reasonLabel: 'Reason for account',
    reasonPlaceholder: 'Select a reason…',
    verdictRequired: 'Record a verdict for each account before submitting.',
    reasonRequired: 'Select the reason for the clerical difference before submitting.',
    sentBackHint:
      'This will send the claim back to be corrected. The claim stays open and is not denied.',
    submit: 'Record the name check',
    returnedHeading: 'Returned to you for correction',
    returnedBy: 'Returned by',
    returnNote: 'Their note',
    // ⭐ "Re-submitted" is DERIVED — it becomes true once the details were corrected and you checked
    // again. There is no button: checking again IS the re-submission.
    resubmitted: 'Corrected and re-checked — this is back with the Pariwar Admin.',
    awaitingCorrection:
      'Contact the claimant, have the bank details corrected, then record the name check again. The claim stays open.',
    approveBlocked:
      'Record the nominee name check before approving. If the bank details were corrected, the earlier check no longer applies and the names need checking again.',
    verdicts: {
      matches: 'Matches the declared nominee',
      clerical_difference: 'Clerical difference (accept with a reason)',
      does_not_match: 'Does not match — send back for correction',
    },
    reasons: {
      initial: 'An initial',
      married_name: 'A married name',
      bank_shortened_name: "The bank's shortened name",
    },
  },
  // ── Story 6.18 (AC11) — the District Admin's correction queue ───────────────────────
  // ⛔ Every string here says "returned"/"correct", ⛔ never "rejected", "denied" or "failed".
  correctionQueue: {
    heading: 'Claims waiting for a correction',
    intro:
      'Claims the Pariwar Admin sent back to you, and claims where you recorded that a name does not match. Contact the claimant, have the bank details corrected, then open the claim and record the name check again. None of these claims has been refused.',
    loading: 'Loading…',
    loadError: 'The list could not be loaded.',
    // Code review 2026-09-23c — a 403 is ⛔ not an outage, and must not read like one.
    forbidden: 'You do not have access to this Pariwar’s correction queue.',
    empty: 'Nothing is waiting for a correction.',
    badgeReturned: 'returned by the Pariwar Admin',
    badgeSentBackByCheck: 'you recorded: does not match',
    badgeAccountsMissing: 'bank details not yet given',
    // ⭐ Story 6.39c (S16; DL8a) — a trustee sent the membership check back.
    lapseRecheckLine: 'A trustee asked for a new membership check: the dates may be wrong. Open the claim and record the check again.',
    // ⭐ Story 6.39d (T12 — `2026-12-29-718` item 4, approved word for word) — added to the line above.
    lapseRecheckFeeEnteredLine:
      "A yearly fee was entered after the lapse. Ask the finance officer to look for it on the Trust's bank statement before you record the check.",
    returnedBy: 'Returned by',
    note: 'Their note',
    open: 'Open the claim',
    // ⭐ Story 6.23b (EA10; `-279` A4) — the claim you approved shows a warning that appeared after your approval: the
    // final approval WAITS for your reason and note (recorded on the claim). ⛔ Not a correction, ⛔ not a refusal.
    badgeLateWarning: 'a late warning awaits your reason',
    // Code review round 2 (BigDev "1") — the late-warning check FAILED and the claim is listed on the cheap candidate
    // test alone: it MAY wait (`late_warning_uncovered_count: null`). ⛔ Never "0 warnings" for an unknown.
    badgeLateWarningUncounted: 'a late warning may await your reason',
    lateWarningLine: (n: number | null) =>
      n === null
        ? 'A warning may have appeared after your approval — it could not be checked just now. Open the claim to see whether the final approval waits for your reason and note. The claim is not refused.'
        : n === 1
        ? 'A warning appeared after your approval. The final approval waits until you record a reason and a note for it — open the claim to record them. The claim is not refused.'
        : `${n} warnings appeared after your approval. The final approval waits until you record a reason and a note for them — open the claim to record them. The claim is not refused.`,
    // Invariant 7 — the late-warning check could ⛔ not run: ⛔ never read as "nothing waiting".
    lateWarningsUnavailable:
      'Late warnings could not be checked just now, so this list may not be complete. A claim marked "may await your reason" may already be answered — open it to see. Reload to try again.',
  },
  // ── Story 6.20 — the nominee declaration HISTORY (AC3, AC4, AC7, AC8, AC13, D14) ─────────────
  // ⛔⛔ No string here says a version "changed after the death", "is suspicious" or "should be
  // discarded" — the timeline shows two dates per version and the District Admin decides (invariant 1).
  // ⚠ AMENDED by `2026-09-28-261` D1 (built by Story 6.23a): *"changed after the death"* is superseded — the timeline
  // now shows a WARNING on a version dated on or after the death (`warning.post_death_version`). ⛔ "Is suspicious",
  // "should be discarded", a pre-selected mark and a sort by warning stay banned; the District Admin still decides.
  // ⚠ "correction" here is a NOMINEE-DECLARATION correction — ⛔ never the bank-detail "correction"
  // of `correctionQueue` above; the copy names which one every time (D7).
  nomineeDeclaration: {
    heading: 'Nominee declaration history',
    intro:
      'Every version of the nominees this member declared, oldest first. Using the date on the accepted death certificate, mark each version: a change made before that day stands; a change on that day or later is discarded.',
    loading: 'Loading the declaration history…',
    loadError: 'The declaration history could not be loaded.',
    status: {
      effective: 'Determined — the declaration in force at the death is settled.',
      undetermined: 'Not yet determined. A claim cannot be approved until you record a determination.',
      unversioned: 'This declaration has no recorded history and cannot be determined. Please contact support.',
      empty: 'Determined — no version stands. A claim cannot be approved with nobody standing.',
      incoherent: 'The standing versions do not form a valid declaration. Please redetermine.',
      // Story 6.22c (copy 2) — the same words as the approval wait.
      person_unconfirmed:
        'Waiting — a District Admin or the Super Admin must say whether this nominee is the person found to have taken part.',
      // Story 6.22c (copy 9c).
      succession: 'No nominee is left who can be paid. A trustee agreed to pay a person who proved succession.',
    },
    columns: {
      rank: 'Nominee',
      version: 'Version',
      recordedAt: 'Recorded',
      effectiveAt: 'Counts as of',
      source: 'How',
      relationship: 'Relationship',
      details: 'Details',
    },
    rankLabel: { 1: 'Primary', 2: 'Second' } as Record<number, string>,
    // The ratified English labels for the twenty relationship codes (`-257`; fifteen under `-237` cl.1) —
    // the same wording the member app shows (`packages/i18n/locales/en/common.json` `nominees.relationship_*`). ⛔ Never a raw code.
    relationshipLabels: {
      spouse: 'Spouse',
      mother: 'Mother',
      father: 'Father',
      son: 'Son',
      daughter: 'Daughter',
      brother: 'Brother',
      sister: 'Sister',
      uncle: 'Uncle',
      aunt: 'Aunt',
      cousin: 'Cousin',
      niece_nephew: 'Niece / Nephew',
      grandchild: 'Grandchild',
      sister_in_law: 'Sister-in-law',
      daughter_in_law: 'Daughter-in-law',
      brother_in_law: 'Brother-in-law',
      son_in_law: 'Son-in-law',
      mother_in_law: 'Mother-in-law',
      father_in_law: 'Father-in-law',
      grandparent: 'Grandparent',
      other: 'Other',
    } as Record<string, string>,
    kindVacated: 'Removed (no nominee at this rank)',
    // ⭐ Story 6.23a (NW10; `-261` D1, `-262` FQ1 / FQ8 A) — a warning line per flagged version, the date-not-known
    // line, and an applied correction's label. ⚠ The label's words are RATIFIED copy (`-262` FQ1) — VERBATIM, ⛔ never
    // re-cased or paraphrased (Trap 12).
    warning: {
      post_death_version: 'Warning: dated on or after the date of death on the accepted certificate',
      // `null` ⇔ the anchor could ⛔ not be read (the server then judges ⛔ no such warning — kept total, ⛔ never a crash).
      recent_nominee_change: (firstFiled: string | null) =>
        `Warning: named or changed within 90 days before the first claim for this death was filed${firstFiled === null ? '' : ` (${firstFiled})`}`,
      dateNotKnown:
        'The date of death is not known yet (no accepted death certificate, or its date cannot be read), so a warning for a version dated on or after the death cannot be shown.',
      anchorUnavailable:
        'The date the first claim for this death was filed could not be read just now, so a warning for a nominee named or changed within 90 days before it cannot be shown. Reload to try again.',
    },
    correctionLabel: (districtAdmin: string, pariwarAdmin: string) =>
      `corrected after the death — approved by ${districtAdmin} and ${pariwarAdmin}`,
    source: { member: 'By the member', correction: 'Approved correction' } as Record<string, string>,
    showDetails: 'Show names and numbers',
    detailsAudited: 'Opening the details is recorded in the audit trail.',
    detailsLoading: 'Loading the details…',
    detailsError: 'The names and numbers could not be loaded. Try again.',
    detailsMissing: 'Some versions were added after the details were opened. Show them to see their names and numbers.',
    unreadable: 'Could not be read',
    anonymized: 'Erased at the member’s request',
    lastDetermination: 'Last determined by',
    lastCertificateDate: 'Certificate date it used',
    lastNote: 'Its note',
    earlier: {
      heading: 'Earlier claims for the same death (read-only)',
      intro: 'Each claim is determined on its own. These are shown for reference only — nothing here is copied into your marks.',
      claim: 'Claim',
      decidedBy: 'Determined by',
      stands: 'stand',
      discarded: 'discarded',
    },
    determine: {
      heading: 'Record the determination',
      certificateDate: 'Date of death on the certificate',
      // Story 6.21a (D8) — the date is READ-ONLY: it is the date of death the District Admin ACCEPTED on the
      // certificate. Changing it means reviewing the certificate again — which also needs a fresh name check.
      certificateDateHelp:
        'This is the date of death accepted on the death certificate. To change it, review the certificate again — after that, record the determination and the nominee name check again.',
      certificateNotAccepted:
        'Accept the death certificate first. The determination uses the date of death on the accepted certificate.',
      // Story 6.21a review fix — distinct from `certificateNotAccepted`: a certificate WAS accepted, but its
      // stored date could not be read (an RTBF sentinel or a decrypt failure) — never taken on trust.
      certificateDateUnreadable:
        'The accepted certificate’s date could not be read right now. Try again, or review the certificate again if this continues.',
      // `2026-09-26-246` §2 — the date was ERASED (RTBF), permanently: ⛔ not "try again".
      certificateDateErased:
        "The accepted certificate’s date was erased at the member's request, so no determination can be checked against it. Contact support.",
      stands: 'Stands',
      discarded: 'Discarded',
      markLegend: 'Mark this version',
      note: 'Your note',
      noteHelp: 'Say what you checked. The note is required and is kept with the determination.',
      submit: 'Record the determination',
      incomplete: 'Accept the death certificate, mark every version and write a note before recording.',
      incompleteHint: 'To record, the death certificate must be accepted; then mark every version and write a note.',
      notRecordable: 'A determination cannot be recorded while the claim is in this state.',
      recorded: 'The determination was recorded.',
      refused: {
        inconsistent_mark:
          'A mark does not agree with the certificate date: a version dated before that day stands, and one dated on or after it is discarded.',
        stale_watermark: 'The declaration changed while you were looking at it. Reload and look again.',
        stale_supersession: 'Someone else recorded a determination meanwhile. Reload and look again.',
        missing_item: 'Every version needs a mark.',
        incoherent_rank_set: 'Only the second nominee would stand. Please check the marks.',
        unversioned: 'This declaration has no recorded history and cannot be determined.',
        invalid_certificate_date: 'That is not a real calendar date.',
        not_recordable: 'A determination cannot be recorded while the claim is in this state.',
        unknown_version: 'A marked version is not part of this declaration. Reload and look again.',
        duplicate_mark: 'A version was marked twice. Reload and mark each version once.',
        too_many_versions: 'This declaration has more versions than one determination can judge. Please contact support.',
        missing_note: 'Write a note before recording.',
        missing_display: 'Your account has no display name, so a determination cannot be attributed to you. Ask a Super Admin to set it.',
        not_found: 'This claim could not be found. Reload the page.',
        concurrent: 'The claim changed at the same moment. Reload and try again.',
        // Story 6.21a (D8)
        certificate_not_accepted:
          'The death certificate is not accepted (or it was reviewed again). Review the certificate, then record the determination.',
        certificate_date_mismatch:
          'The date differs from the one accepted on the death certificate. Reload — the form uses the accepted date.',
        certificate_date_unreadable:
          'The date accepted on the death certificate cannot be read, so the determination cannot be checked against it. Try again; if it keeps happening, contact support.',
        // `2026-09-26-246` §2 — ERASED, not unreadable: retrying will never help, so the copy must ⛔ not say "try again".
        certificate_date_anonymized:
          "The date accepted on the death certificate was erased at the member's request, so the determination cannot be checked against it. Trying again will not help — contact support.",
      } as Record<string, string>,
      forbidden: 'Only the District Admin can record a determination.',
      // Shown in place of the form to a viewer who may read the history but not determine (a verifier).
      notPermitted: 'Only the District Admin records the determination. You can read the history here.',
      invalid: 'Something in the form is not in the expected shape. Check the date and the note, then try again.',
      sessionExpired: 'Your session has ended. Sign in again, then retry.',
      refusedGeneric: 'The determination could not be recorded.',
    },
    corrections: {
      heading: 'Nominee corrections (not bank details)',
      intro:
        'A genuine mistake in a nominee’s details can be corrected after a claim: the District Admin approves first, then the Pariwar Admin — two different people, each with a note. A nominee whose relationship is “Other” cannot be corrected.',
      none: 'No nominee correction has been requested.',
      loading: 'Loading the correction requests…',
      loadError: 'The correction requests could not be loaded. Try again.',
      gated: 'Correction requests show names and numbers, so they load only when you choose to see them.',
      showGated: 'Show the correction requests',
      mobile: 'Mobile',
      address: 'Address',
      daNote: 'District Admin’s note',
      paNote: 'Pariwar Admin’s note',
      declinedAt: { district_admin: 'Declined by the District Admin', pariwar_admin: 'Declined by the Pariwar Admin' } as Record<string, string>,
      decided: 'Your decision was recorded.',
      // Family 13(d) — the outcome is ANNOUNCED, ⛔ not just "recorded" (code review 2026-09-24b).
      decidedApproved: 'Your approval was recorded.',
      decidedDeclined: 'Your decline was recorded.',
      // Metadata only — shown BEFORE the reveal, so "is one waiting?" costs no decrypt (D10).
      pendingCount: (da: number, pa: number) =>
        da + pa === 0
          ? 'No correction request is waiting.'
          : `${da} waiting for the District Admin, ${pa} waiting for the Pariwar Admin.`,
      retry: 'Try again',
      // Shown instead of Approve/Decline to a viewer who may read but not decide this step.
      decideNotPermitted: 'Only the District Admin decides these requests.',
      forRequest: (rank: string, raisedAt: string) => `the ${rank} nominee request raised ${raisedAt}`,
      target: 'On record',
      proposed: 'Requested',
      relationship: 'Relationship',
      raisedVia: { helpline: 'Raised by the helpline', member_app: 'Raised by the family in the app' } as Record<string, string>,
      raiseNote: 'Why it was requested',
      step: {
        da_pending: 'Waiting for the District Admin',
        pa_pending: 'Waiting for the Pariwar Admin',
        applied: 'Approved and applied',
        declined: 'Declined',
      } as Record<string, string>,
      approve: 'Approve',
      decline: 'Decline',
      note: 'Your note',
      noteRequired: 'A note is required to approve or decline.',
      decidedBy: 'Decided by',
      refused: {
        same_approver: 'The two approvals must come from two different people.',
        step_conflict: 'This request has already moved on. Reload to see where it is.',
        relationship_other: 'The nominee’s relationship is “Other”, so no correction can be made.',
        target_not_standing: 'The version this request corrects no longer stands. Redetermine first.',
        outside_state_window: 'A nominee correction cannot be made while the claim is in this state.',
        open_correction_exists: 'This nominee already has a correction waiting.',
        no_standing_version: 'Nothing stands for this nominee yet. Record the determination first.',
        raiser_cannot_approve: 'The person who raised a request cannot also decide it.',
        version_conflict: 'Another change to this nominee landed at the same moment. Reload and try again.',
        missing_note: 'A note is required to approve or decline.',
        missing_display: 'Your account has no display name, so this cannot be attributed to you. Ask a Super Admin to set it.',
        not_found: 'This request could not be found on this claim. Reload the page.',
        claim_not_found: 'This claim could not be found. Check the claim reference.',
        concurrent: 'The declaration changed at the same moment. Reload and try again.',
      } as Record<string, string>,
      forbidden: 'You do not hold the permission for this step.',
      invalid: 'Check the details: the name in English letters and a 10-digit mobile number.',
      // A DECISION's schema refusal is about the note — ⛔ never the raise form's name/mobile wording.
      invalidDecision: 'Check your note, then try again.',
      sessionExpired: 'Your session has ended. Sign in again, then retry.',
      refusedGeneric: 'The request could not be completed.',
      raise: {
        heading: 'Request a nominee correction for the family',
        rank: 'Which nominee',
        name: 'Correct name (in English)',
        relationshipLabel: 'Relationship to the member',
        mobile: 'Mobile number',
        address: 'Address (optional)',
        note: 'What was entered incorrectly',
        submit: 'Send the request',
        incomplete: 'Enter the name, relationship, mobile number and a note.',
        nameEnglish: 'Enter the name in English letters.',
        mobileInvalid: 'Enter a 10-digit mobile number.',
        sent: 'The request was sent to the District Admin.',
        // The claim comes from the SELECTED, read-back member (BigDev 2026-09-24b) — ⛔ no typed reference.
        needMember: 'Select the member above and confirm the caller’s identity to request a nominee correction.',
        claimsLoading: 'Looking up this member’s claims…',
        claimsError: 'This member’s claims could not be loaded. Try again.',
        noClaim: 'This member has no open claim, so there is nothing to correct against.',
        pickClaim: 'This member has more than one open claim. Choose the one the caller is asking about:',
        claimOption: (state: string, filedAt: string) => `Claim filed ${filedAt} — ${state}`,
      },
    },
    refusals: {
      heading: 'Claims refused on suspicion of a nominee change',
      intro:
        'Claims a District Admin refused because the nominee was changed on or after the date on the death certificate. The refusal can be appealed once. This list is for your information — nothing here waits for your approval.',
      loading: 'Loading…',
      loadError: 'The list could not be loaded.',
      forbidden: 'You do not have access to this list.',
      empty: 'No claim has been refused on this ground.',
      refusedBy: 'Refused by',
      note: 'Their note',
      claim: 'Claim reference',
      state: 'Claim now',
      // ⛔ Never the raw state code (AC12's posture).
      claimStateLabels: {
        intake_pending: 'Being filed',
        intake_converged: 'Being filed',
        documents_pending: 'Waiting for documents',
        verification_in_progress: 'Being verified',
        verifier_review: 'With the verifier',
        verifier_approved: 'Approved by the verifier',
        state_trustee_freeze: 'With the State Trustee',
        state_trustee_approved: 'Approved by the State Trustee',
        approved: 'Approved',
        denied: 'Refused',
        appeal_stage_1: 'Under appeal (stage 1)',
        appeal_stage_2: 'Under appeal (stage 2)',
        appeal_stage_3: 'Under appeal (stage 3)',
        reversed: 'Refusal reversed on appeal',
        settled: 'Settled',
        // Story 6.24a (`2026-10-07-292` RF4) — staff words for the new terminal state. ⭐ Story 6.28 (OP10) — NEUTRAL: TRUE
        // for both closures (another claim won its suspicion appeal, or another claim of the death is paid) while the
        // holding claim stands; `closedHolderRefused` below once it was refused / closed.
        closed: 'Closed — another claim for this death goes ahead',
      } as Record<string, string>,
      // ⭐ Story 6.28 (OP10; Q3 A's promise) — a closed claim whose HOLDING claim was since refused / closed (the read's
      // `closed_holder_refused`): the family may file again.
      closedHolderRefused: 'Closed — the other claim for this death was later refused; the family may file again',
      // ⭐ Story 6.22 (DL10 (iii) / (v); BigDev reviewed the words verbatim) — a closed claim whose member was FOUND ALIVE (its
      // own investigation's finding, or that of the claim holding it). WINS over `closedHolderRefused`.
      closedMemberAlive: 'Closed — the member was found alive',
    },
    // The same 409 met on a TRUSTEE surface (the cycle freeze, R9 voting) — the State Trustee cannot
    // determine; they need to know the District Admin must (e.g. after a correction superseded it).
    trusteeApprovalGate:
      'This claim is waiting for the District Admin to determine which nominee declaration was in force at the death (for example, after an approved nominee correction). It cannot go forward until they do.',
    // The trustee surfaces' wording BY REASON (code review 2026-09-24b) — `never_determined` keeps the text above.
    trusteeApprovalGateByReason: {
      empty_declaration:
        'The District Admin’s determination leaves no nominee standing, so this claim cannot go forward as it is. The District Admin must look at it again.',
      unversioned: 'This claim’s nominee declaration has no recorded history and cannot be determined. Please contact support.',
      incoherent: 'The District Admin must redetermine this claim’s nominees before it can go forward.',
      // Story 6.22c (copy 2, 5).
      person_unconfirmed:
        'Waiting — a District Admin or the Super Admin must say whether this nominee is the person found to have taken part.',
      no_honest_nominee: 'No nominee is left who can be paid. The helpline can record a person who proves succession.',
    } as Record<string, string>,
    approvalGate: {
      never_determined: 'Not yet determined. Open the nominee declaration history below and record a determination before approving.',
      empty_declaration: 'The determination leaves nobody standing, so this claim cannot be approved. Check the marks in the nominee declaration history below.',
      unversioned: 'This declaration has no recorded history and cannot be determined. Please contact support.',
      incoherent: 'The standing versions do not form a valid declaration. Redetermine in the nominee declaration history below.',
      // Story 6.22c (copy 2, 5).
      person_unconfirmed:
        'Waiting — a District Admin or the Super Admin must say whether this nominee is the person found to have taken part.',
      no_honest_nominee: 'No nominee is left who can be paid. The helpline can record a person who proves succession.',
    } as Record<string, string>,
    inheritedInspection: 'Carried over from the refused claim',
    postDeathRefusalUngrounded:
      'This refusal needs a nominee determination that marks a version as discarded. Record the determination in the nominee declaration history first.',
  },
  // Story 6.11 — reason-code display labels (bounded domain enum).
  // ⚠ MOVED HERE 2026-09-22 (code review): this line sat above the Story 6.18 `nameCheck` block,
  // so it described the wrong object and `reasonCodes` had ⛔ no comment of its own.
  reasonCodes: {
    r5_d_natural_death: 'R5(d) — natural death confirmed',
    r8_90pct_met: 'R8 — 90% standing threshold met',
    concealment_flag_override: 'Concealment flag reviewed — overridden',
    concealment_flag_uphold: 'Concealment flag reviewed — upheld',
    // Story 6.20 (D14, `2026-09-21-239`) — the District Admin's refusal on suspicion. Staff copy.
    post_death_nominee_change: 'Nominee changed on or after the date of death — refused on suspicion (appealable once)',
    // Story 6.39 (DL9, `2026-11-21-472` DL12) — deny only, and only while the membership check found it. Staff copy.
    // ⭐ Story 3.17 (DL11 item 4; `-524` item 9, amending `-476`) — the label covers a member judged by the day of Submit too.
    // The reason CODE is unchanged.
    fee_paid_after_death: 'Fee paid, or Submit pressed, after the death',
    // ⭐ Story 6.39b (DL10 item 5 — `2026-12-01-535` item 2, approved word for word) — deny only, and only while the membership
    // check found the death within the joining wait. The ONE label map (the cycle-freeze page's `trusteeReasonCodeLabel` reads it).
    died_within_joining_wait: 'Died within the joining wait',
    // ⭐ Story 6.39c (S7 — `2026-12-26-654` item 3) — deny only, and only while the membership check shows the lapse.
    lapsed_before_death: 'Membership lapsed before the death',
    r9_routed_to_voting: 'R9 — routed to State-Trustee voting',
    other: 'Other (specify)',
  },
  // Story 6.11 — the audit-trail entry (semantic verb, attribution, reason, timestamp).
  audit: {
    heading: 'Decision trail',
    approvedBy: 'Approved by',
    deniedBy: 'Denied by',
    closedBy: 'Closed by',
    escalatedBy: 'Escalated by',
    revisedBy: 'Revised by',
    supersededNote: 'Superseded by a later revision',
    revisionOfNote: 'Revision of an earlier decision',
    empty: 'No decisions recorded yet.',
    unattributed: 'Unattributed',
  },
  // ── Story 6.21a — the death certificate's clear-date rule (D10) ────────────────────────────────
  // `2026-09-20-235` Y: only a certificate with a clear date is acceptable. `-236` BB: a rejection asks the
  // family for another, and the claim is ⛔ never refused for it. ⛔ No string here says the system judged
  // the date — the District Admin types it and decides (invariant 1). The OCR reading is labelled as a
  // MACHINE reading every time it appears.
  // ⭐ Story 6.26a (GI9 / GI10 / GI11) — the ground inspection's approval WAIT (`-263` FQ9 A): every approval waits
  // until the claim's ground inspection is complete; a refusal never waits; ⛔ the claim is never refused for it.
  // ⭐ Story 6.24a (`2026-10-07-292` RF10, RF13; `-261` D4 B, `-262` FQ5 A) — kept apart from a claim refused on suspicion,
  // and the FINAL-approval wait. STAFF words: the other claim by its reference only — ⛔ no name, ⛔ no note.
  suspicionRefusal: {
    heading: 'An earlier claim for this death',
    keptApart: 'Kept apart from an earlier claim for this death that was refused on suspicion',
    claim: 'claim',
    appeal: {
      not_filed: 'its appeal not yet filed — it can be appealed until',
      time_limit_passed: 'the time to appeal it ended on',
      open: 'its appeal is being decided',
      upheld_final: 'its refusal was upheld on appeal',
    } satisfies Record<SuspicionRefusalAppealPosition, string>,
    waits: {
      appeal_not_filed: "Final approval will wait for that claim's appeal — not yet filed.",
      appeal_open: "Final approval will wait for that claim's appeal — being decided.",
    } satisfies Record<SuspicionAppealWaitReason, string>,
    // ⛔ Never "its appeal is decided": `time_limit_passed` also means ⛔ no wait, and ⛔ no appeal was ever filed
    // (code review round 2, 2026-10-08) — true of BOTH no-wait positions (upheld at stage 3, or the 90 days ended).
    noWait: 'Final approval does not wait for it — it can no longer be appealed.',
    // Third person — the console is read by more than the District Admin (a Super Admin included).
    districtAdminNotHeld: "The District Admin's approval does not wait for it.",
    unavailable: 'Whether this claim is kept apart from a refused claim could not be checked just now.',
    // The FINAL approvers' 409 (`cycle_freeze.` / `r9_voting.` / `verifier_decision.` `suspicion_appeal_pending`).
    approvalGate: {
      appeal_not_filed:
        'This claim cannot be finally approved yet: an earlier claim for this death was refused on suspicion and can still be appealed (for 90 days from the refusal). It is not refused.',
      appeal_open:
        'This claim cannot be finally approved yet: an earlier claim for this death was refused on suspicion and its appeal is being decided. It is not refused.',
    } satisfies Record<SuspicionAppealWaitReason, string>,
    // The server's details are missing or unknown — ⛔ never assert either reason (code review round 2, 2026-10-08).
    approvalGateUnknown:
      'This claim cannot be finally approved yet: another claim for this death was refused on suspicion and its appeal is not yet decided. It is not refused.',
    // `reasonLocked`'s `{held}` when the server sends ⛔ no reference.
    anotherClaim: 'another claim',
    // RF13 — the revise strip's refusal. `{held}` — "claim <reference>" (RF10's "claim reference only" convention —
    // ⛔ no name, ⛔ no note) or, server details missing, the grammatical fallback "another claim" (`reasonLockedMessage`
    // builds this phrase — ⛔ never a bare reference spliced in, which would read as "while  for this death..."); AC2b's
    // rule holds through `approved`/`settled`/`denied`, ⛔ only released once that claim is `closed` — "still open" would
    // wrongly read as "released once decided".
    reasonLocked:
      'This refusal’s reason cannot be changed while {held} for this death has not been closed — its 90-day appeal limit stands.',
  },
  // ⭐ Story 6.28 (OP14 (a)) — the other claims for this death. STAFF-ONLY: each by its REFERENCE only (⛔ no name, ⛔ no note,
  // ⛔ no date value — the dates are compared by the server, never shown).
  otherClaimsForDeath: {
    heading: 'Other claims for this death',
    unavailable: 'The other claims for this death could not be checked just now.',
    claim: 'Claim',
    filed: 'filed',
    via: 'via',
    andMore: (n: number) => `and ${n} more`,
    stage: {
      open: 'open',
      passed_final_vote: 'passed the final vote',
      paid: 'paid',
      refused: 'refused',
      under_appeal: 'under appeal',
      // ⭐ Code review chunk 3/4 round 2 — ITS OWN label, ⛔ "under appeal": a reversed claim's appeal is OVER
      // (won) — it is routed back toward a fresh vote and can be closed the instant another claim of the death
      // is paid, which "under appeal" would wrongly suggest is still pending/protected.
      reversed: 'reversed — awaiting a new vote',
      closed: 'closed',
    } satisfies Record<VerifierConsolePacket['otherClaimsForDeath']['claims'][number]['stage'], string>,
    channel: { member_app: 'the member app', helpline: 'the helpline', trustee_initiated: 'a trustee' } satisfies Record<
      VerifierConsolePacket['otherClaimsForDeath']['claims'][number]['channels'][number],
      string
    >,
    deathDate: {
      same: 'same date of death',
      different: 'a different date of death',
      not_accepted: 'date not yet accepted',
      not_comparable: 'date not comparable',
    } satisfies Record<VerifierConsolePacket['otherClaimsForDeath']['claims'][number]['deathDate'], string>,
    likelySameFamily: 'Likely the same family filing twice.',
    differentDates: 'Two different dates of death are claimed for this death.',
  },
  // ⭐ Story 6.28 (`2026-10-11-319` OP2, OP14 (c)) — one payment per death. STAFF words: the claim is STOPPED, ⛔ never
  // "refused"; the other claim is ⛔ never named here (the 409 carries ⛔ no id — `details: {}`).
  onePaymentPerDeath: {
    // The FINAL approvers' 409 (`cycle_freeze.` / `r9_voting.` / `closure.` / `verifier_decision.` `death_already_finally_approved`).
    approvalGate: 'Another claim for this death has already passed the final vote. This claim cannot be finally approved.',
    // OP14 (b) — the banner on every approval surface (and, banner only, the District Admin's console). `{ref}` — the other
    // claim's SHORT REFERENCE (⛔ a name, ⛔ an id).
    bannerVoted: (ref: string) =>
      `Another claim for this death (claim ${ref}) has passed the final vote. This claim cannot be finally approved, and may be closed when that payment is made.`,
    bannerPaid: (ref: string) => `Another claim for this death (claim ${ref}) has been paid. This claim should be closed.`,
    closeAction: 'Close this claim',
    closed: 'Closed — another claim for this death goes ahead.',
    // Code review round 3 (`2026-10-12-320` D2 A) — neutral: a claim may wait on its OWN appeal (OP4 (b)) as well as on
    // another claim's appeal or refusal (OP4 (c)–(d)).
    notClosed: 'Not closed — it waits on an appeal or a refusal.',
    // The action also closes the death's OTHER closable claims (Q1 A) — said, with the count (⛔ never their ids).
    othersClosed: (n: number) => (n === 1 ? '1 other claim for this death was closed.' : `${n} other claims for this death were closed.`),
    busy: 'Busy — try again in a moment.',
    closeFailed: 'The claim could not be closed just now.',
  },
  groundInspectionGate: {
    complete: 'The ground inspection is complete for approval.',
    approveBlocked: {
      no_completed_inspection:
        'Approval waits for the ground inspection: no inspector has completed a visit for this claim yet. The claim is not refused.',
      certificate_check_required:
        'Approval waits for an inspector to see the original of the current death certificate — a short visit or an office check. The claim is not refused.',
      unavailable:
        'Whether the ground inspection is complete could not be checked. Reload the page — approval stays unavailable until it can be checked.',
    } as Record<string, string>,
    trusteeApprovalGate: {
      no_completed_inspection: 'This claim is waiting for its ground inspection. It is not refused.',
      certificate_check_required:
        'This claim is waiting for an inspector to see the original of its current death certificate. It is not refused.',
    } as Record<string, string>,
    // GI10 — what the console shows per assignment.
    record: {
      own: 'This claim',
      inherited: 'Carried over',
      verdict: { matches: 'Original matches the copy', does_not_match: 'Original does NOT match the copy' } as Record<string, string>,
      comparedAgainst: {
        current: 'compared with the current certificate',
        earlier: 'compared with an earlier certificate',
        unknown: 'compared certificate could not be checked',
      } as Record<string, string>,
      deathDate: {
        family_statement: "Date of death (the family's word)",
        original_certificate: 'Date printed on the original',
      } as Record<string, string>,
      deathTime: 'Time of death',
      deathTimeUnknown: 'not known',
      unreadable: 'could not be read',
      // Story 6.26b (GI10 [b]; `-288` K2, `-289` L3/L4; RD18) — the date line's comparison with the accepted certificate,
      // and the two warnings. ⛔ No date in any of these words (AC9b). "Just now" is said ONLY of a read that failed.
      dateDiffers: 'differs from the certificate',
      dateDiffersWarning: 'Warning: differs from the accepted death certificate',
      dateDiffersWarningInherited: 'Warning: differs from the accepted death certificate (given on an earlier claim)',
      dateNotIndexed: 'Could not be compared with the certificate',
      dateUnknown: 'Whether this differs from the certificate could not be checked just now',
      mismatchWarning: 'Warning: the original does not match the copy this claim relies on',
      mismatchUnknown: 'Whether this is a warning could not be checked just now',
      photosOriginal: 'Original certificate',
      photosSite: 'Site',
    },
  },
  // ── Story 6.39 — the staff MEMBERSHIP CHECK before any drive (`2026-10-31-424` Q1 (a) C, `2026-10-31-430` Q1 B). ⭐ The
  // lines marked DL12 are the copy BigDev approved word for word in author-commit `2026-11-21-472` — ⛔ reword them
  // without a new decision. The rest are the control's own labels, written to match. ⛔ No date in any of these words:
  // the two dates are VALUES the control shows beside them. ──
  membershipCheck: {
    heading: 'Membership check',
    // ⭐ Story 3.17 (DL11 item 3; Decision `2026-11-28-524` item 9, amending `-472` DL12's line) — true whether the member paid
    // or pressed Submit.
    intro:
      'Before any drive opens, check that the member joined (paid the joining fee, or pressed Submit) before the date of death — and, if nobody has checked the identity the member typed in, that the person who died is the member. If you cannot confirm it yet, the claim waits. It is not refused.',
    show: 'Open the membership check',
    hide: 'Close the membership check',
    audited: 'Opening it shows the date of death from the accepted certificate. Each look is recorded.',
    loading: 'Loading the membership check…',
    loadError: 'The membership check could not be loaded. Close it and open it again.',
    // Story 3.17 (DL11 item 3, `-524` item 9) — "the day the member joined": true for a payer and a Submit-joiner alike.
    needsCertificate: 'Accept the death certificate first. The membership check compares its date of death with the day the member joined.',
    windowClosed: 'A membership check can no longer be recorded on this claim.',
    // The gate, as this console's approve-blocked line (P1). DL12.
    approveBlocked: {
      not_checked: 'Membership check needed before approval.',
      stale: 'The certificate changed since the membership check — check again.',
      // Story 6.39a (DL7); ⭐ Story 6.39d (T4 — `2026-12-29-718` item 4, approved word for word): true for either fee. ⚠ ⛔ compile-enforced (a `Record<string,string>`): the
      // `toEqual` pins in `membership-check.test.tsx` enforce it — a miss would read as `not_checked`.
      bank_date_recorded: "The finance officer recorded the bank's date for a fee — check again.",
      identity_not_confirmed: "The person's identity has not been confirmed.",
      fee_after_death:
        // Story 3.17 (DL11 items 4-5; `-524` item 9, amending `-474` item 3 / `-472` DL12).
        'The membership check found the member had not joined (paid the joining fee, or pressed Submit) before the date of death on the certificate. No drive can open for this claim — deny it with the reason "Fee paid, or Submit pressed, after the death".',
      // ⭐ Story 6.39b (DL10 items 2 and 1a — `2026-12-01-535` item 2, approved word for word). ⚠ ⛔ compile-enforced: the
      // `toEqual` pin in `membership-check.test.tsx` (with `unavailable`) catches a miss.
      wait_not_checked: 'This membership check was recorded before the joining wait was checked — check again.',
      within_joining_wait:
        'The membership check found the member died within the joining wait. No drive can open for this claim — deny it with the reason "Died within the joining wait".',
      // ⭐ Story 6.39c (S4, S1 — `2026-12-26-654` item 3, approved word for word). ⚠ ⛔ compile-enforced, as above.
      lapse_not_checked: 'This membership check was recorded before lapses were checked — check again.',
      lapsed_before_death:
        'The membership check found the membership had lapsed before the death. No drive can open for this claim — deny it with the reason "Membership lapsed before the death".',
      unavailable:
        'Whether the membership check has passed could not be checked. Reload the page — approval stays unavailable until it can be checked.',
    } as Record<string, string>,
    // The same 409 on the CYCLE-FREEZE page (the final vote). DL12.
    finalVoteGate: {
      not_checked: 'Membership check needed before approval.',
      stale: 'The certificate changed since the membership check — check again.',
      // Story 6.39a (DL7); ⭐ Story 6.39d (T4 — `2026-12-29-718` item 4, approved word for word): true for either fee. ⚠ ⛔ compile-enforced (a `Record<string,string>`): the
      // `toEqual` pins in `membership-check.test.tsx` enforce it — a miss would read as `not_checked`.
      bank_date_recorded: "The finance officer recorded the bank's date for a fee — check again.",
      identity_not_confirmed: "The person's identity has not been confirmed.",
      fee_after_death:
        // Story 3.17 (DL11 items 4-5).
        'The membership check found the member had not joined (paid the joining fee, or pressed Submit) before the date of death on the certificate. No drive can open for this claim — refuse it in the final vote with the reason "Fee paid, or Submit pressed, after the death".',
      // ⭐ Story 6.39b (DL10 items 2 and 1b — `-535` item 2, approved word for word).
      wait_not_checked: 'This membership check was recorded before the joining wait was checked — check again.',
      within_joining_wait:
        'The membership check found the member died within the joining wait. No drive can open for this claim — refuse it in the final vote with the reason "Died within the joining wait".',
      // ⭐ Story 6.39c (S4, S2).
      lapse_not_checked: 'This membership check was recorded before lapses were checked — check again.',
      lapsed_before_death:
        'The membership check found the membership had lapsed before the death. No drive can open for this claim — refuse it in the final vote with the reason "Membership lapsed before the death".',
    } as Record<string, string>,
    // The same 409 on the R9 panel — ⛔ instruction: the R9 denial does not take the reason. DL12.
    r9Gate: {
      not_checked: 'Membership check needed before approval.',
      stale: 'The certificate changed since the membership check — check again.',
      // Story 6.39a (DL7); ⭐ Story 6.39d (T4 — `2026-12-29-718` item 4, approved word for word): true for either fee. ⚠ ⛔ compile-enforced (a `Record<string,string>`): the
      // `toEqual` pins in `membership-check.test.tsx` enforce it — a miss would read as `not_checked`.
      bank_date_recorded: "The finance officer recorded the bank's date for a fee — check again.",
      identity_not_confirmed: "The person's identity has not been confirmed.",
      // Story 3.17 (DL11 item 5).
      fee_after_death:
        'The membership check found the member had not joined (paid the joining fee, or pressed Submit) before the date of death on the certificate. No drive can open for this claim.',
      // ⭐ Story 6.39b (DL10 items 2 and 1c — `-535` item 2, approved word for word). ⛔ Instruction: the R9 denial does not take it.
      wait_not_checked: 'This membership check was recorded before the joining wait was checked — check again.',
      within_joining_wait: 'The membership check found the member died within the joining wait. No drive can open for this claim.',
      // ⭐ Story 6.39c (S4, S3). ⛔ Instruction: the R9 denial does not take the reason.
      lapse_not_checked: 'This membership check was recorded before lapses were checked — check again.',
      lapsed_before_death: 'The membership check found the membership had lapsed before the death. No drive can open for this claim.',
    } as Record<string, string>,
    passed: 'The membership check has passed.',
    // The fee half — the comparison the system made. DL12.
    feeHeading: 'Joining fee and date of death',
    dateOfDeath: 'Date of death on the accepted certificate',
    feePaidOn: 'Joining fee paid on',
    feeOutcome: {
      before_death: 'Paid before the death',
      same_day: 'Paid on the day of death',
      after_death: 'Paid after the death',
    } as Record<string, string>,
    feeComputed: 'The system compares the two dates. You cannot change the result.',
    // ⭐ Story 3.17 (DL11 item 3; `-524` item 9) — a member who joined WITHOUT paying (`fee_date_source: 'submitted'`) is judged by
    // the day they pressed Submit (`-515` Q2 A, `-522` F4 A). These replace the fee heading, the "paid on" line and the outcome
    // lines for such a check; ⛔ the no-payment line and ⛔ either finance-officer note (that officer's list never shows it).
    submitHeading: 'Joining and date of death',
    submitPressedOn: 'Submit pressed on',
    submitOutcome: {
      before_death: 'Submit before the death',
      same_day: 'Submit on the day of death',
      after_death: 'Submit after the death',
    } as Record<string, string>,
    submitAfterDeathNote:
      'No drive can open for this claim. Record the check, then deny the claim with the reason "Fee paid, or Submit pressed, after the death".',
    noFeeReceipt:
      "The record of the member's joining fee cannot be identified, so the membership check cannot be recorded. Please tell the Super Admin.",
    feeAfterDeathNote:
      // Story 3.17 (DL11 item 4) — the quoted label moves with it.
      'No drive can open for this claim. Record the check, then deny the claim with the reason "Fee paid, or Submit pressed, after the death".',
    // Story 6.39a (DL11 — `2026-11-27-510`, amending `-474` item 3 for the one case the Panel changed): a blocking outcome
    // from the RECORDED date. Record-the-check FIRST (the finance officer can act only on a recorded check — DL5). A blocking
    // outcome from the BANK's date keeps `feeAfterDeathNote` above, unchanged.
    feeAfterDeathNoteRecorded:
      'No drive can open for this claim on the recorded date. Record the check. If the member may have paid before the death, then ask the finance officer to check the Trust\'s bank statement before you deny; otherwise deny the claim with the reason "Fee paid, or Submit pressed, after the death".',
    // ⭐ Story 6.39a, K1-P (`2026-11-27-513` item 1, approved word for word) — when the bank's date DECIDES the outcome (`fee_date_source`
    // is `bank`), under the outcome line: the "paid on" line above it keeps the RECORDED date (DL6), so say which date the result rests on.
    feeBankDateResultNote: "This result uses the bank's date shown below, not the date the fee was recorded.",
    // Story 6.39a (DL11) — when the bank's date is used. `{date}` and `{name}` are VALUES (the record's date and who recorded it).
    feeBankDateUsed: "The Trust's bank statement shows the payment arrived on {date} (recorded by {name}).",
    // ⭐ Story 6.39a (`2026-11-27-512` D1, approved word for word) — a bank date was CONSIDERED but is ⛔ earlier than the recorded
    // date, so the recorded date is used. Under a blocking outcome TODAY's note shows with it (⛔ the record-first note).
    feeBankDateNotEarlier:
      "The Trust's bank statement shows the payment arrived on {date} (recorded by {name}) — not earlier than the recorded date, so the recorded date is used.",
    // ⭐ Story 6.39b (DL10 items 3, 4, 6 — `2026-12-01-535` item 2, approved word for word). `{days}` and `{lastDay}` are VALUES
    // (the member's own wait length; its last day, Indian calendar) — the SERVER computed both (N3).
    joiningWaitOutcome: {
      wait_completed: 'Joining wait: over before the death (the wait was {days} days; its last day was {lastDay}).',
      within_wait: 'Joining wait: the member died within it (the wait was {days} days; its last day was {lastDay}).',
    } as Record<string, string>,
    // Shown ONLY when `wait_blocks_approval` (⛔ on the outcome — TR11: a death on the joining day is the FEE's).
    joiningWaitNote:
      'The system compares the two dates. You cannot change the result. Record the check; the claim then cannot be approved, and the first approver or the final voter can refuse it with the reason "Died within the joining wait".',
    joiningWaitUnreadable: "The member's joining wait could not be read. Please tell the Super Admin.",
    // ⭐ Story 6.39c (S5, S6, S10, S11 — `2026-12-26-654` item 3, approved word for word). `{date}` and `{days}` are VALUES the SERVER computed.
    lapseOutcome: {
      not_lapsed: 'Membership: not lapsed on the day of death.',
      lapsed: 'Membership: lapsed on {date}, {days} days before the death.',
      lapsed_one_day: 'Membership: lapsed on {date}, the day before the death.',
    },
    // Shown ONLY when `lapse_blocks_approval` — the server's word, after the fee and the wait.
    lapseNote:
      'The system works this out from the member\'s record. You cannot change the result. Record the check; the claim then cannot be approved, and the first approver or the final voter can refuse it with the reason "Membership lapsed before the death".',
    // ⭐ Story 6.39d (T5, T5a, T5b, T6, T6a — `2026-12-29-718` item 4, approved word for word): the bank's date for a yearly fee. `{…}` are VALUES the SERVER gave.
    // Which of the two "it does not help" lines shows is decided by the bank date against the day of death, ⛔ by what the answer rests on.
    lapseLiftedByBank:
      "Membership: not lapsed on the day of death. The app recorded a lapse on {lapsed}, but the Trust's bank statement shows the yearly fee arrived on {date} (recorded by {name}).",
    lapseBankDateTooLate:
      "The Trust's bank statement shows the yearly fee arrived on {date} (recorded by {name}). The lapse still stands: the money came on or after the day of death.",
    lapseBankDateRanOut:
      "The Trust's bank statement shows the yearly fee arrived on {date} (recorded by {name}). The year it paid for, and the three months after it, ended before the death. The 90 days for an exception are counted from {lapsed}.",
    // A yearly fee was entered after the lapse and no recorded bank date has looked at it (`-720`): these REPLACE `lapseNote`, whose words would have the claim refused first.
    lapseFeeEnteredNote:
      "A yearly fee was entered on {date}, after the lapse. Record this check. Then ask the finance officer to look for it on the Trust's bank statement before anyone refuses the claim.",
    lapseFeeEnteredSecondRoundNote:
      "A yearly fee was entered on {date}, after the lapse. Ask the finance officer to look for it on the Trust's bank statement first. Record this check again only after they have looked.",
    lapseUnreadable: "The member's record of fees and lapses could not be read. Please tell the Super Admin.",
    lapseExceptionAllowed: 'A trustee allowed an exception on {date}. The lapse no longer stops this claim.',
    // The identity half — the details on record. DL12 for the first two routes.
    identityHeading: 'Identity',
    kycRouteLabel: 'How the identity was recorded',
    kycRoute: {
      typed_in_unchecked: 'Typed in at joining, never checked',
      digilocker: 'Checked through DigiLocker',
      trustee_verified: 'Typed in at joining, checked by staff',
      unverified: 'Not checked',
      no_record: 'No identity record',
      // Story 3.16 (DL12 (g), AC 18) — typed in AND photos sent, not yet checked. Approved as drafted (O6, 2026-11-29, `-532`).
      documents_unchecked: 'Photos uploaded, not yet checked',
    } as Record<string, string>,
    recordName: 'Name on record',
    recordDateOfBirth: 'Date of birth on record',
    recordPosting: 'Latest posting',
    // Story 3.20 (`2026-12-24-633` Q3 B) — approved by BigDev as drafted (2026-12-24).
    recordDesignation: 'Designation',
    recordUnknown: 'not on record',
    identityNotRequired: 'This identity is already checked. There is nothing to judge.',
    identityLegend: 'Is the person on the death documents the member on record?',
    // The advisory criterion — staff judge; this is a guide, not a rule (DL8).
    identityCriterion:
      'Confirm when it is the same person: the name and the age or date of birth on the documents agree with the record, or a difference is explained by the documents or the ground inspection.',
    identityOutcome: {
      confirmed: 'Yes — confirmed',
      not_confirmed: 'Cannot confirm yet',
    } as Record<string, string>,
    reasonLegend: 'Why can it not be confirmed?',
    reasons: {
      name_differs: 'The name differs',
      age_or_birth_date_differs: 'The age or date of birth differs',
      document_unreadable: 'A document cannot be read',
      other: 'Another reason',
    } as Record<string, string>,
    note: 'Note',
    noteHelpRequired: 'Required. Say what differs, so the next person knows what to look for.',
    noteHelpOptional: 'Optional.',
    notConfirmedHelp: 'The claim waits until a later check confirms the identity. It is not refused.',
    documentsHeading: 'The death documents on this claim',
    documentsNone: 'No document is on this claim yet.',
    documentLabel: {
      death_certificate: 'Death certificate',
      hospital_record: 'Hospital record',
      ground_inspection_photo: 'Ground inspection photo',
      original_certificate_photo: 'Ground inspection — the original certificate',
    } as Record<string, string>,
    submit: 'Record the membership check',
    incompleteIdentity: 'Choose whether the identity is confirmed.',
    incompleteNotConfirmed: 'Choose a reason and write a note.',
    recorded: 'The membership check is recorded.',
    liveHeading: 'Recorded check',
    liveBy: 'by',
    liveOn: 'on',
    liveIdentity: {
      not_required: 'Identity already checked',
      confirmed: 'Identity confirmed',
      not_confirmed: 'Identity not confirmed',
    } as Record<string, string>,
    refused: {
      stale: 'The certificate changed since the membership check was opened. It has been reloaded — check again.',
      concurrent: 'The claim changed while the check was being recorded. It has been reloaded — check again.',
      check_changed: 'The membership check on this claim changed since you opened it. It has been reloaded — check again.',
      no_fee_receipt:
        "The record of the member's joining fee cannot be identified, so the membership check cannot be recorded. Please tell the Super Admin.",
      // Story 3.17 (DL11 item 3, `-524` item 9).
      certificate_not_accepted: 'Accept the death certificate first. The membership check compares its date of death with the day the member joined.',
      certificate_date_unreadable: 'The date of death on the accepted certificate cannot be read. Review the certificate again.',
      window_closed: 'A membership check can no longer be recorded on this claim.',
      invalid_outcome: 'The identity answer does not fit this claim. It has been reloaded — check again.',
      not_found: 'This claim could not be found.',
      // Story 6.39a (DL11 — `2026-11-27-510`, approved word for word).
      bank_date_changed: "The finance officer recorded the bank's date since you opened this check. It has been reloaded — check again.",
      same_person: "You recorded the bank's date on this claim, so another person must record this check.",
      // Story 6.39b (DL10 item 6 — `2026-12-01-535` item 2, approved word for word).
      joining_wait_unreadable: "The member's joining wait could not be read. Please tell the Super Admin.",
      // Story 6.39c (S10).
      lapse_unreadable: "The member's record of fees and lapses could not be read. Please tell the Super Admin.",
    } as Record<string, string>,
    sessionExpired: 'Your session has ended. Sign in again, then record the check.',
    forbidden: 'You do not have permission to record the membership check on this claim.',
    refusedGeneric: 'The membership check could not be recorded.',
    // The deny reason's guard (DL9). DL12.
    // Story 3.17 (DL11 item 6; `-524` item 9, amending `-476`).
    feePaidAfterDeathNotShown:
      'This reason can be used only when the membership check found the fee was not paid before the date of death, or — for a member judged by the day of Submit — that Submit was on or after the date of death.',
    // ⭐ Story 6.39b (DL10 item 7 — `-535` item 2, approved word for word) — the twin guard's refusal.
    diedWithinJoiningWaitNotShown: 'This reason can be used only while the membership check shows the member died within the joining wait.',
    // ⭐ Story 6.39c (S8, S14, S15, S18, S17, S9 — `2026-12-26-654` item 3, approved word for word) — keyed by the API code's last part.
    lapseGuard: {
      lapsed_before_death_not_shown: 'This reason can be used only while the membership check shows the membership had lapsed before the death.',
      lapse_reason_required: 'The membership check shows the membership had lapsed before the death. Use the reason "Membership lapsed before the death".',
      lapse_reason_required_escalation:
        'The membership check shows the membership had lapsed before the death. Approve the escalation, then refuse the claim in the final vote with the reason "Membership lapsed before the death".',
      lapse_reason_after_appeal: 'The reason cannot be changed to this one after an appeal.',
      lapse_recheck_pending: 'A trustee asked for a new membership check. The District Admin must record it first.',
      lapse_exception_undecided: 'This family has already used its appeal. A trustee must first decide whether to make an exception.',
      // `2026-12-26-665` — approved word for word.
      membership_check_needed_to_refuse: 'The District Admin must record the membership check before this refusal. It shows whether the membership had lapsed before the death.',
    } as Record<string, string>,
  },
  deathCertificate: {
    heading: 'Death certificate review',
    intro:
      'Accept the death certificate only if it shows a clear, possible date of death — you type that date yourself. Otherwise reject it: the family is asked for another certificate, and the claim is never refused for this.',
    statusLabel: 'Death certificate',
    status: {
      missing: 'No certificate to review — the family needs to send it again',
      not_reviewed: 'Not reviewed yet',
      accepted: 'Accepted',
      rejected: 'Rejected — the family is asked for another certificate',
    } as Record<string, string>,
    decidedBy: 'by',
    decidedAt: 'on',
    noToken: 'This certificate has no upload record and cannot be reviewed. Ask the family to send it again.',
    reasons: {
      no_date_of_death: 'No date of death on the certificate',
      date_of_death_unclear: 'The date of death is unclear',
      date_of_death_in_future: 'The date of death is in the future',
    } as Record<string, string>,
    accept: 'Accept the certificate',
    reject: 'Reject the certificate',
    acceptHeading: 'Accept the death certificate',
    rejectHeading: 'Reject the death certificate',
    dateLabel: 'Date of death, as written on the certificate',
    dateHelp: 'Type the date yourself. The OCR reading beside it is only a machine reading of the scan.',
    ocrLabel: 'Read by OCR (a machine reading, not your entry)',
    ocrNone: 'OCR could not read a date',
    reasonLegend: 'Why can the certificate not be accepted?',
    // ── Story 6.26b (GI8; `-262` FQ8 B) — the government death register (CRS) check. ⛔ Nothing pre-selected; "could not
    // be checked online" is ALWAYS an allowed answer (`-263` FQ11), so it never stops a claim on its own. ──
    registerCheckLegend: "Did you check this certificate on the government's online death register (CRS)?",
    registerCheckHelp:
      'Look the certificate up on the government death register. If the register could not be checked online, choose that — it is always an allowed answer.',
    registerChecks: {
      matches: 'Checked — the register matches the certificate',
      does_not_match: 'Checked — the register does not match the certificate',
      could_not_check: 'Could not be checked online',
    } satisfies Record<DeathCertificateRegisterCheck, string>,
    registerCheckLabel: 'Government register',
    registerCheckNotRecorded: 'register check not recorded',
    note: 'Your note',
    noteHelp: 'Say what you checked. The note is required and is kept with the review.',
    submitAccept: 'Record the acceptance',
    submitReject: 'Record the rejection',
    cancel: 'Cancel',
    // Story 6.26b (RD31) — names the register check.
    incompleteAccept: 'Enter the date of death, record the government death register check and write a note before recording.',
    incompleteReject: 'Choose a reason and write a note before recording.',
    recorded: 'The review was recorded.',
    redetermineHint:
      'After a new review, record the nominee determination again and then the nominee name check — approval waits for both.',
    refused: {
      invalid_date: 'That is not a real calendar date.',
      accept_future_date: 'That date is after today, so it cannot be a date of death. Reject the certificate instead.',
      reason_on_accept: 'An accepted certificate carries no rejection reason.',
      missing_reason: 'Choose why the certificate cannot be accepted.',
      date_on_reject: 'A rejected certificate carries no date.',
      // Story 6.26b (GI8; RD11) — the map is `Record<string, string>`, so these are added by hand (⛔ forced by typecheck).
      register_check_required: 'Record whether the certificate was checked on the government death register before accepting it.',
      register_check_not_allowed: 'A rejected certificate carries no register check.',
      missing_note: 'Write a note before recording.',
      missing_display:
        'Your account has no display name, so a review cannot be attributed to you. Ask a Super Admin to set it.',
      stale_certificate: 'A newer certificate was sent while you were looking. Reload and review the new one.',
      stale_supersession: 'Someone else reviewed this certificate meanwhile. Reload and look again.',
      not_reviewable: 'A certificate cannot be reviewed while the claim is in this state.',
      no_certificate: 'There is no certificate to review. Reload the page.',
      not_found: 'This claim could not be found. Reload the page.',
      concurrent: 'The claim changed at the same moment. Reload and try again.',
    } as Record<string, string>,
    refusedGeneric: 'The review could not be recorded. Please try again.',
    forbidden: 'Only the District Admin can review the death certificate.',
    sessionExpired: 'Your session has ended. Sign in again.',
    invalid: 'Something in the form is not in the expected shape. Check the date and the note, then try again.',
    // The approval gate (D7) — on the District Admin's console, worded by the server's reason.
    approveBlocked: {
      no_certificate: 'No death certificate has been sent yet. Approval waits for one with a clear date.',
      // The document section failed to load — ⛔ never "none was sent" (unavailable is not none).
      unavailable:
        "The death certificate's status could not be loaded. Reload the page — approval stays unavailable until it can be checked.",
      not_reviewed: 'Review the death certificate before approving.',
      rejected: 'The death certificate was rejected; the family has been asked for another. Approval waits for it.',
      determination_stale:
        'The death certificate was reviewed again after the nominee determination. Record the determination and the name check again.',
    } as Record<string, string>,
    // The same gate on a TRUSTEE surface (the cycle freeze, R9 voting) — the District Admin acts, not them.
    trusteeApprovalGate: {
      no_certificate: 'This claim is waiting for a death certificate with a clear date. It is not refused.',
      not_reviewed: 'This claim is waiting for the District Admin to review the death certificate.',
      rejected: 'This claim is waiting for the family to send another death certificate. It is not refused.',
      determination_stale:
        'This claim is waiting for the District Admin to record the nominee determination again against the accepted certificate.',
    } as Record<string, string>,
    history: {
      show: 'Show every certificate sent',
      hide: 'Hide the certificates',
      audited: 'Opening them shows the recorded dates and notes, and is recorded in the audit trail.',
      loading: 'Loading the certificates…',
      error: 'The certificates could not be loaded. Try again.',
      empty: 'No certificate has been sent.',
      truncated: 'Only the most recent certificates are listed. Older ones are kept, but are not shown here.',
      current: 'Current certificate',
      earlier: 'Earlier certificate',
      channel: { member_app: 'Sent by the family (app)', helpline: 'Sent by the helpline' } as Record<string, string>,
      uploadedAt: 'Sent',
      open: 'Open the certificate',
      previewUnavailable: 'The certificate image could not be loaded right now',
      notReviewed: 'Not reviewed',
      acceptedDate: 'Accepted date of death',
      superseded: { re_reviewed: 'Reviewed again later', replaced: 'A newer certificate was sent' } as Record<string, string>,
      unreadable: 'Could not be read',
      // `2026-09-26-246` §2 — erased at the member's request (RTBF): permanent, ⛔ not a fault.
      anonymized: "Erased at the member's request",
    },
  },
  // Story 6.19a (D14) — the approval gate's `…claim_contact_required` 409, worded by its REASON. Staff copy,
  // English-only. ⛔ Never a denial: the claim WAITS, and the helpline can add what is missing in this state.
  claimContact: {
    approvalGate: {
      no_record:
        'This claim is waiting: the family has not yet given the nominees’ postal addresses and their agreement to be contacted. The helpline can add them. The claim is not denied.',
      agreement_withdrawn:
        'This claim is waiting: the family’s agreement to be contacted is missing or withdrawn. The helpline can record it again. The claim is not denied.',
      nominee_address_missing:
        'This claim is waiting: a postal address is missing for a nominee in force at the death. The helpline can add it. The claim is not denied.',
      claimant_details_missing:
        'This claim is waiting: the claimant’s details are missing — which nominee they are, or their name, mobile, address and relationship to each nominee. The helpline can add them. The claim is not denied.',
    } as Record<string, string>,
  },
} as const;

export type VerifierConsoleCopy = typeof verifierConsoleEn;

/**
 * An AC8 clerical reason CODE as words — the ONE lookup every surface uses (the District Admin's
 * panel and console, both R9 surfaces, the Pariwar Admin's card). ⛔ Never a name.
 *
 * ⚠ Falls back to the code itself for an unknown value — ⛔ never the string `undefined` — and
 * reads OWN keys only, so a code like `constructor` cannot resolve to an inherited function
 * (code review 2026-09-23; `PendingCaseCard` kept a hand-copied table that had already drifted
 * in case).
 */
export function nameDifferenceReasonLabel(code: string): string {
  const reasons: Record<string, string> = verifierConsoleEn.nameCheck.reasons;
  return Object.hasOwn(reasons, code) ? reasons[code]! : code;
}

/**
 * ⭐ Story 6.23b (AC11; the `deferred-work.md` item routed here) — a verifier reason code AS WORDS on a trustee's card,
 * from the SAME table the District Admin's dropdown reads; an unknown code falls back to the code itself, ⛔ never blank.
 */
export function verifierReasonCodeLabel(code: string): string {
  const codes: Record<string, string> = verifierConsoleEn.reasonCodes;
  return Object.hasOwn(codes, code) ? codes[code]! : code;
}

/**
 * ⭐ Story 6.28 (OP10, code review chunk 3/4) — a claim's staff-facing state label, following its HOLDING claim
 * when it is `closed` AND that holder was itself later refused/closed (the neutral "may file again" copy) —
 * else the plain state label, or a dash for an unknown state. Factored out of the identical copy-pasted ternary
 * at four render sites (`HelplineAppeal`, `HelplineCertificateReplacement`, `HelplineClaimContact`,
 * `NomineeRefusalsRoute`).
 */
export function closedClaimStateLabel(closedHolderRefused: boolean, claimState: string, closedMemberAlive: boolean): string {
  const t = verifierConsoleEn.nomineeDeclaration.refusals;
  const labels: Record<string, string> = t.claimStateLabels;
  // ⭐ Story 6.22 (DL10 (iii)) — "found alive" WINS: the member being alive is the truth of every claim for that death.
  if (closedMemberAlive) return t.closedMemberAlive;
  return closedHolderRefused ? t.closedHolderRefused : labels[claimState] ?? '—';
}

/**
 * ⭐ Story 6.22 — the fraud investigation's console panel and the District Admin's work-list (DL7, DL10 (i) / (iv)). English
 * only (admin copy is per module). ⛔ Never a raw code: every refusal has its words here.
 */
export const fraudInvestigationEn = {
  heading: 'Investigation — is the member alive?',
  show: 'Show the investigation',
  hide: 'Hide the investigation',
  // Honest for EVERY viewer: a District Admin's look decrypts and is recorded; anyone else is shown a placeholder and nothing is recorded.
  audited: 'If you may read the staff notes, opening this shows them, and each look is recorded.',
  loading: 'Loading the investigation…',
  loadError: 'The investigation could not be loaded just now.',
  refreshError: 'The investigation could not be refreshed just now. What is shown may be out of date.',
  notFlagged: 'This claim has not been flagged. The helpline flags a claim when someone says the member is alive.',
  step: {
    flagged: 'Flagged by the helpline',
    found_innocent: 'Finding: innocent — the member was not part of the false claim',
    found_guilty: 'Finding: guilty — the member took part in the false claim',
    // ⭐ Story 6.22f — the close as "the death is real", and the one-time re-open.
    death_confirmed: 'The death was confirmed as real',
    reopened: 'The doubt was opened again',
    death_reconfirmed: 'The death was confirmed as real again',
  } as Record<string, string>,
  by: 'by',
  on: 'on',
  proof: 'Confirmed alive',
  aliveConfirmation: {
    in_person: 'in person',
    video_call: 'by video call',
    ground_inspection: 'at a ground inspection',
  } as Record<string, string>,
  note: 'Note',
  noteWithheld: 'Only a District Admin for this district can read the notes.',
  noteAnonymized: 'This note was removed when the member’s data was erased.',
  noteUnreadable: 'This note could not be shown just now.',
  youFlagged: 'You flagged this claim, so someone else must record the finding or confirm the death is real.',
  youReopened: 'You opened this doubt again, so someone else must confirm the death is real. You can still record a finding.',
  // `youReopened`'s FIRST sentence alone, for a re-opener who may ⛔ record the finding (they also flagged the claim) — review round 2, CR2-P8.
  youReopenedNoFinding: 'You opened this doubt again, so someone else must confirm the death is real.',
  // ── Story 6.22f ──
  // The approvers' line, APPROVED word for word: `waiting` — `2026-12-25-635` (its line 4); `waitingReopened`, `closed` and `closedAgain` —
  // `2026-12-25-638` and its dated line.
  approver: {
    waiting: 'Waiting — a District Admin must record a finding or confirm the death is real.',
    waitingReopened: (reopened: string) =>
      `Waiting — the doubt was opened again on ${reopened}. A District Admin must record a finding, or the death must be confirmed again.`,
    closed: (flagged: string, name: string, closed: string) => `Flagged by the helpline on ${flagged}; ${name} confirmed the death is real on ${closed}.`,
    closedAgain: (flagged: string, reopened: string, name: string, closed: string) =>
      `Flagged by the helpline on ${flagged}; opened again on ${reopened}; ${name} confirmed the death is real on ${closed}.`,
    found: 'A finding is recorded on this claim.',
    unavailable: 'Whether this claim is flagged could not be loaded just now, so it cannot be approved. Reload the page.',
    // ⭐ Review round 2, CR2-D1 — where `waiting` is ⛔ true. APPROVED word for word (`2026-12-25-635`, dated line: its lines 58–60).
    // An OPEN flag on a claim that is ⛔ awaiting approval (approved, settled, refused, closed): nothing waits (`-637` Q1 A).
    notAwaiting: (flagged: string) => `Flagged by the helpline on ${flagged}. The investigation is still open. This claim is not waiting for approval.`,
    // The district's ONLY District Admin flagged the claim: ⛔ District Admin can act (DL10; `-637` Q2).
    waitingNoDistrictAdmin:
      'Waiting — the only District Admin for this district raised the doubt. The Pariwar Admin or the Super Admin must confirm the death is real, or the Super Admin must record a finding.',
    // … and after a re-open (`-639` rule 6): that District Admin flagged it or opened it again, so they cannot CONFIRM. ⛔ Who may record
    // the finding — the re-opener may, the flagger may ⛔.
    waitingReopenedNoDistrictAdmin: (reopened: string) =>
      `Waiting — the doubt was opened again on ${reopened}. This district’s only District Admin cannot confirm the death, so the Pariwar Admin or the Super Admin must confirm it again, or a finding must be recorded.`,
    // A district with ⛔ active District Admin at all: only the Super Admin can act (`6.22f-D5`). APPROVED — that dated line's 65–66.
    waitingSuperAdminOnly: 'Waiting — this district has no District Admin. The Super Admin must record a finding or confirm the death is real.',
    waitingReopenedSuperAdminOnly: (reopened: string) =>
      `Waiting — the doubt was opened again on ${reopened}. This district has no District Admin, so the Super Admin must record a finding or confirm the death again.`,
  },
  close: {
    legend: 'Confirm the death is real',
    intro: 'Use this only when you have checked that the member has died. The claim stops waiting and goes on to approval.',
    // `intro`'s FIRST sentence alone, for a claim that is not awaiting approval (nothing "goes on to approval"). Both approved — `2026-12-25-635`, dated line.
    introNotAwaiting: 'Use this only when you have checked that the member has died.',
    noteLabel: 'How did you confirm it? (required)',
    submit: 'Confirm the death is real',
    incomplete: 'Write how you confirmed the death.',
    done: 'Recorded: the death is real. The claim no longer waits.',
    // `done`'s FIRST sentence alone, for a claim that is not awaiting approval (it was ⛔ waiting) — review round 2, CR2-P9.
    doneNotAwaiting: 'Recorded: the death is real.',
    blocked: {
      certificate_not_accepted: 'The death certificate must be accepted first.',
      inspection_not_complete: 'The ground inspection must be complete first.',
    } as Record<string, string>,
    refusal: {
      'fraud_investigation.already_closed': 'The death is already confirmed on this claim.',
      'fraud_investigation.certificate_not_accepted': 'The death certificate must be accepted first.',
      'fraud_investigation.inspection_not_complete': 'The ground inspection must be complete first.',
      'fraud_investigation.closer_is_flagger': 'You flagged this claim, so someone else must confirm the death is real.',
      'fraud_investigation.closer_is_reopener': 'You opened this doubt again, so someone else must confirm the death is real.',
      'fraud_investigation.district_admin_available': 'A District Admin for this district can act on this claim, so they must confirm the death.',
      // The claim was this Pariwar Admin's and someone else has ended the doubt: the words of any act that is no longer theirs (`refusalForbidden`).
      'fraud_investigation.no_longer_yours': 'You can no longer act on this claim here. Reload the page.',
    } as Record<string, string>,
  },
  // `submit`, `intro`, `closerCannot` and `alreadyReopened` are APPROVED word for word (`2026-12-25-638`, dated line).
  reopen: {
    legend: 'Open this doubt again',
    intro: (closed: string) =>
      `The death was confirmed on ${closed}. If you now have reason to think the member is alive, you can open the doubt again, once. The claim will wait until it is settled.`,
    noteLabel: 'Why do you think the member may be alive? (required)',
    submit: 'Open this doubt again',
    incomplete: 'Write why the doubt should be opened again.',
    done: 'The doubt is open again. The claim waits until it is settled.',
    closerCannot: 'You confirmed this death, so someone else must open the doubt again.',
    alreadyReopened: 'This doubt has already been opened again once. If the member is alive, a District Admin can still record a finding.',
    refusal: {
      'fraud_investigation.reopener_is_closer': 'You confirmed this death, so someone else must open the doubt again.',
      'fraud_investigation.already_reopened':
        'This doubt has already been opened again once. If the member is alive, a District Admin can still record a finding.',
      'fraud_investigation.not_closed_as_real': 'This doubt is not closed, so it cannot be opened again.',
      'fraud_investigation.claim_not_awaiting_approval': 'This claim is no longer waiting for approval, so the doubt cannot be opened again.',
    } as Record<string, string>,
  },
  // ⭐ Story 6.22f (DL7) — the hold on a new claim, on the claim the member was found alive on. `intro` and `submit` are APPROVED word for word
  // (`2026-12-25-635`); the rest was the author's staff copy, approved by BigDev the same day (that entry's dated line).
  release: {
    intro: 'The member was found alive on this claim. A new claim for them cannot be filed until you let it through.',
    noteLabel: 'Why should a new claim be allowed? (required)',
    submit: 'Let one new claim through',
    submitting: 'Recording…',
    incomplete: 'Write why a new claim should be allowed.',
    done: 'Recorded: one new claim can now be filed for this member.',
    waiting: 'One new claim has been let through. It has not been filed yet.',
    generic: 'This could not be recorded just now. Reload the page to see whether a new claim has been let through.',
    refusal: {
      'refile_confirmation.already_confirmed': 'One new claim has already been let through and not filed yet.',
      'refile_confirmation.not_most_recent': 'The member has since been found alive on a later claim. Let the new claim through there.',
      'refile_confirmation.district_admin_only': 'Only a District Admin for this district can let a new claim through.',
      'refile_confirmation.role_not_recordable': 'Only a District Admin for this district can let a new claim through.',
      'refile_confirmation.not_closed': 'This claim does not hold a new claim back. Reload the page.',
      'refile_confirmation.not_found': 'This claim could not be found.',
      'admin.display_name_missing': 'Your account has no display name yet, so it cannot record this. Ask the Super Admin.',
    } as Record<string, string>,
  },
  // Shared by the close and the re-open (each form looks in its own words first).
  stepRefusal: {
    'fraud_investigation.not_flagged': 'This claim has not been flagged.',
    'fraud_investigation.already_found': 'A finding is already recorded on this claim.',
    'fraud_investigation.step_conflict': 'This form was already used for another step. Reload the page and try again.',
    'fraud_investigation.missing_note': 'Write a note first.',
    'fraud_investigation.claim_not_found': 'This claim could not be found.',
    'fraud_investigation.concurrent': 'The claim changed while this was being recorded. Check it and send the form again — it cannot be recorded twice.',
    'fraud_investigation.missing_display': 'Your account has no display name yet, so it cannot record this. Ask the Super Admin.',
    'admin.display_name_missing': 'Your account has no display name yet, so it cannot record this. Ask the Super Admin.',
  } as Record<string, string>,
  stepSubmitting: 'Recording…',
  stepGeneric: 'This could not be recorded just now.',
  stepReplayed: 'It had already been recorded, so nothing new was written.',
  stepCheckHelp: 'This sends the same step again. If it was already recorded, you are told so; it is never recorded twice.',
  // Said in a live region after a lost response, once the refreshed steps show the step. APPROVED — `2026-12-25-635`, dated line, its line 63.
  stepNowRecorded: 'This step is now recorded.',
  // Beside "Hide" while a close or re-open is unresolved (hiding would drop the step). APPROVED — the same dated line, its line 64.
  hideBlocked: 'Finish the step below before hiding this.',
  form: {
    legend: 'Record the finding',
    intro:
      'Record a finding only after the member has been confirmed alive. A finding closes the claim unless it is already approved or paid, and only one is ever recorded.',
    // Shown BEFORE the write when the claim is `approved` / `settled` (N5): the finding stands but does not stop the claim.
    committedWarning:
      'This claim is already approved or paid. A finding will be recorded, but it will not stop the claim — it may still be paid.',
    outcomeLegend: 'Finding',
    outcome: {
      innocent: 'Innocent — the member was not part of it',
      guilty: 'Guilty — the member took part in it',
    } as Record<string, string>,
    aliveLegend: 'How was the member confirmed alive?',
    noteLabel: 'Note (required)',
    noteHelp: 'Say who saw the member, where and when. This note is kept with the claim.',
    submit: 'Record the finding',
    // Restates the chosen outcome on the irreversible button (RC1).
    submitOutcome: { innocent: 'Record: found innocent', guilty: 'Record: found guilty' } as Record<string, string>,
    submitting: 'Recording…',
    incomplete: 'Choose a finding, how the member was confirmed alive, and write a note.',
  },
  result: {
    // Each names the OUTCOME recorded (RC1) — a guilty finding must never read like a release.
    closedInnocent: 'Recorded: found innocent. The claim is closed.',
    closedGuilty: 'Recorded: found guilty. The claim is closed.',
    committedInnocent: 'Recorded: found innocent. This claim was already approved or paid, so it was NOT closed and it may still be paid.',
    committedGuilty: 'Recorded: found guilty. This claim was already approved or paid, so it was NOT closed and it may still be paid.',
    alreadyClosedInnocent: 'Recorded: found innocent. This claim was already closed.',
    alreadyClosedGuilty: 'Recorded: found guilty. This claim was already closed.',
    notClosedInnocent: 'Recorded: found innocent. This claim was not closed.',
    notClosedGuilty: 'Recorded: found guilty. This claim was not closed.',
    // Decision `-438` item 6 (the declared narrowing, put to the Panel as PQ1): a guilty member stays locked.
    guiltyStaysLocked: 'The member’s record stays locked.',
    // `replayed: true` — the server already held this finding; what was submitted this time was not written.
    replayed: 'This finding had already been recorded, so the first submission stands and nothing new was written.',
    closedPlain: 'Closed',
    otherClaims: 'Other claims still keep this member’s death recorded:',
    noOtherClaims: 'No other claim keeps this member’s death recorded.',
  },
  refusal: {
    'fraud_investigation.finder_is_flagger': 'You flagged this claim, so another District Admin must record the finding.',
    'fraud_investigation.finder_is_closer': 'You confirmed this death, so another District Admin must record the finding.',
    'fraud_investigation.not_flagged': 'This claim has not been flagged, so a finding cannot be recorded yet.',
    'fraud_investigation.already_found': 'A finding is already recorded on this claim.',
    'fraud_investigation.step_conflict': 'This form was already used for another step. Reload the page and try again.',
    'fraud_investigation.missing_note': 'Write a note before recording the finding.',
    'fraud_investigation.missing_alive_confirmation': 'Choose how the member was confirmed alive.',
    'fraud_investigation.claim_not_found': 'This claim could not be found.',
    // A retriable 409 (a claim-stream race): the form keeps the same ids, so sending it again cannot record a second finding.
    'fraud_investigation.concurrent': 'The claim changed while the finding was being recorded. Check it and send the form again — it cannot be recorded twice.',
    'fraud_investigation.missing_display': 'Your account has no display name yet, so it cannot record a finding. Ask the Super Admin.',
    'admin.display_name_missing': 'Your account has no display name yet, so it cannot record a finding. Ask the Super Admin.',
  } as Record<string, string>,
  refusalGeneric: 'The finding could not be recorded just now.',
  // Any 403 other than the step-up (a grant revoked, or the claim moved district, since the page loaded): a retry cannot succeed (R2-7).
  refusalForbidden: 'You can no longer act on this claim here. Reload the page.',
  // R2-3 — a failure that says nothing about whether the finding was written (a lost response, a 5xx).
  lostResponse: {
    // Replaces the generic line once the refreshed investigation shows a finding.
    nowRecorded: 'A finding is now recorded on this claim. Check what was recorded to see the result.',
    checkHelp: 'This sends the same finding again. If it was already recorded, you are shown what was recorded; it is never recorded twice.',
    check: 'Check what was recorded',
  },
  workList: {
    nav: 'Flagged claims',
    heading: 'Claims flagged for investigation',
    intro: 'The helpline flagged these claims because someone says the member is alive. Open one to record a finding or confirm the death is real.',
    loading: 'Loading flagged claims…',
    loadError: 'The flagged claims could not be loaded just now.',
    forbidden: 'Only a District Admin or a Pariwar Admin can see this list.',
    empty: 'No flagged claim is waiting for you.',
    flaggedOn: 'Flagged on',
    reopenedOn: 'opened again on',
    filedOn: 'claim filed on',
    open: 'Open the claim',
    // Story 6.22f — a Pariwar Admin looks back at the deaths they confirmed (`2026-12-25-638`, dated line).
    confirmed: {
      heading: 'Deaths you confirmed',
      on: 'you confirmed on',
      // What happened SINCE (a re-open uses `reopenedOn`), and a list that was cut. APPROVED — `2026-12-25-635`, dated line, its lines 69–70.
      foundLater: 'a finding was recorded later',
      newest: (shown: number) => `Showing your newest ${shown}.`,
    },
    // Story 6.22f (H6) — a claim whose finding is recorded has left this list; the helpline passes on its id.
    byId: {
      label: 'Open a claim by its id',
      help: 'Use this when the helpline gives you a claim id — for example, to let a new claim through.',
      invalid: 'That is not a claim id. Check it and try again.',
      submit: 'Open',
    },
  },
} as const;
