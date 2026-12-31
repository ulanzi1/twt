// English console-chrome resolver for the helpline-claims module (Story 6.3, Task 6; AC6).
//
// The admin console is ENGLISH-FACING — it resolves chrome KEYS locally to English (the
// shipped member-status/i18n-en.ts precedent). We deliberately do NOT wire the admin console
// into the @twt/i18n runtime toggle just for chrome. The ONE exception is the READ-BACK
// SUGGESTED TEXT (what the operator voices to the caller): that is available BILINGUALLY via
// the shared @twt/i18n `claim` namespace (`readBackScript` below), so the operator can voice
// the Hindi phrasing to a Hindi-speaking caller — AC6's "console English, read-back bilingual".

import { t } from '@twt/i18n';

const EN: Record<string, string> = {
  // ── Story 6.27a (PM12) — "Requests to confirm a death" (second-pass review S41: the panel's copy lives HERE, with the
  // module's, ⛔ inline). The QUESTION words are the server's (the served definition, English).
  'helpline.peer.title': 'Requests to confirm a death',
  'helpline.peer.intro':
    'Read each question to the caller and record their answer. Every answer is saved as you go. Only staff who check the claim see these answers — never the family.',
  'helpline.peer.stepup.prompt': "Confirm with your step-up code to see this caller's requests.",
  'helpline.peer.stepup.button': 'Confirm with a code',
  'helpline.peer.load.failed': 'The requests could not be loaded just now.',
  'helpline.peer.load.retry': 'Try again',
  'helpline.peer.about': 'About {member}',
  'helpline.peer.about.fallback': 'a member',
  'helpline.peer.unavailable': 'Could not be shown just now.',
  'helpline.peer.date.save': 'Save the date',
  'helpline.peer.date.unsaved': 'A date was typed but not saved — press "Save the date", or clear it.',
  'helpline.peer.date.clear': 'Clear the date',
  'helpline.peer.submit': 'Submit',
  'helpline.peer.submitted': 'Sent — the answers are locked.',
  'helpline.peer.saving': 'Saving…',
  'helpline.peer.saved': 'Saved',
  'helpline.peer.notSaved': 'Not saved — please try again.',
  'helpline.peer.retry': 'Retry saving',
  'helpline.peer.discard': 'Discard the unsaved answer',
  'helpline.peer.leave.blocked': 'Please finish saving these answers before leaving.',
  'helpline.peer.caller.blocked':
    "Please finish saving this caller's answers before changing callers — or discard the unsaved answer.",
  // Story 6.38 code review round 3 — a change of caller attempted while the claim is still being filed.
  'helpline.intake.changeHeld':
    'The claim is still being filed for this caller — please wait for it to finish before changing callers.',
  'helpline.peer.failure.noLongerOpen': 'This request is no longer open.',
  'helpline.peer.failure.submitted': 'These answers were already sent.',
  'helpline.peer.failure.notFound': 'This request could not be opened.',
  'helpline.peer.failure.invalid': 'That answer could not be saved — please choose again.',
  // Story 6.33 (R7 (v)) — the reply's pinned version cannot be answered (it failed a check).
  'helpline.peer.failure.versionUnreadable': 'These questions cannot be answered just now. Please tell the Super Admin.',
  // Story 6.33 (R7, review RV8) — the questions changed under a save; the card reads them again, keeping the answers.
  'helpline.peer.reload.updating': 'The questions have changed — updating them…',
  'helpline.peer.reload.failed': 'The questions have changed but could not be updated just now. Your answers are kept.',
  'helpline.peer.reload.retry': 'Try again',
  'helpline.peer.outcome': 'Request about {member}: {outcome}',
  // Console chrome
  'helpline.title': 'Helpline Operator Console',
  'helpline.subtitle':
    'File a claim on a bereaved caller’s behalf. Look up the member, read their details back to confirm, then submit the intake under your operator attribution.',
  'helpline.pane.lookup': 'Member lookup',
  'helpline.pane.readback': 'Read-back & intake',
  'helpline.call.sticky': 'Call in progress',
  // Selection / lookup guidance
  'helpline.select.prompt': 'Look up and select the deceased member to begin the read-back.',
  'helpline.nomatch.hint':
    'No match? There is no name/date search and no stub claim in v1 — escalate to a supervisor or advise the caller to use the app.',
  // Relationship
  'helpline.relationship.label': 'Caller’s relationship to the deceased',
  'helpline.relationship.placeholder': 'Select the relationship…',
  // Submit / gate
  'helpline.submit': 'File the claim (submit intake)',
  'helpline.submit.pending': 'Filing…',
  'helpline.submit.gateHint':
    'The identity read-back must be confirmed before the claim can be filed.',
  // Post-intake
  'helpline.result.created': 'Claim filed. The member’s account is now in memorial/frozen state.',
  'helpline.result.exists':
    'A claim already exists for this member — the existing claim was returned (no second claim was created).',
  // Story 6.28 (OP10) — a filing for a death already paid on another claim is closed at once (H(ii)). Staff-only words.
  'helpline.result.closed': 'Closed — another claim for this death goes ahead.',
  'helpline.result.routeForVerification':
    'Next: route the case for verification. The claim is at intake_pending.',
  // Escalation (AR-61)
  'helpline.escalate': 'Escalate to supervisor',
  'helpline.escalate.held':
    'Case held for supervisor. The claim (if any) stays at intake_pending until the supervisor resolves it.',
  // Deep-link handover seam (Decision #4 — flagged, non-functional)
  'helpline.handover.seam': 'Convert to member-app handover',
  'helpline.handover.comingSoon':
    'Coming soon — the deep-link handover to the member app is not built in this release. Use “route for verification” for now.',
  // Step-up (the operator’s own admin step-up — §2.2)
  'helpline.stepup.required': 'A fresh step-up verification is required to file a claim.',
  'helpline.stepup.request': 'Send step-up code',
  'helpline.stepup.otpLabel': 'Enter the step-up code',
  'helpline.stepup.verify': 'Verify & elevate',
  'helpline.stepup.elevated': 'Step-up verified — you can now file the claim.',
  'helpline.stepup.region': 'Step-up verification',
  // Read-back card chrome
  'helpline.readback.confirm': 'Caller confirmed',
  'helpline.readback.correct': 'Caller corrected — update',
  'helpline.readback.correctionPlaceholder': 'Note the correction the caller gave…',
  'helpline.readback.addCorrection': 'Add correction',
  'helpline.readback.correctionLog': 'Corrections noted',
  'helpline.readback.ariaLabel.identity': 'Identity read-back',
  'helpline.readback.ariaLabel.nominee': 'Nominee read-back',

  // ── Story 6.18 (AC6/AC7) — the bank-details section (`2026-09-19-226` cl.1/cl.2/cl.7) ──
  // English-only by design: admin console chrome stays OUT of @twt/i18n and the member-facing
  // parity gate (this module's own convention).
  'helpline.bank.heading': 'Bank accounts for the support amount',
  // ⭐ The duty, stated to the person cl.1 actually names.
  'helpline.bank.duty':
    "Two accounts are required before this claim can be approved. Check that the name on each account is the nominee the member declared — the names are shown below once you save. If a name differs only in form (an initial, a married name, the bank's short form), record it and add a note for the District Admin.",
  'helpline.bank.primary': 'Account 1 (main)',
  'helpline.bank.secondary': 'Account 2 (backup)',
  'helpline.bank.holder': "Account holder's name (in English)",
  'helpline.bank.number': 'Account number',
  'helpline.bank.ifsc': 'IFSC code',
  'helpline.bank.note': 'Note for the District Admin (optional)',
  'helpline.bank.submit': 'Save both accounts',
  'helpline.bank.recorded': 'Both accounts are saved. Check the two names below.',
  'helpline.bank.namesLoading': 'Loading the names…',
  'helpline.bank.namesOnAccounts': 'Name on the bank account',
  'helpline.bank.namesDeclared': 'Nominee the member declared',
  'helpline.bank.noNominees': 'The member declared no nominees.',
  'helpline.bank.unreadable': 'Could not be read',
  'helpline.bank.anonymized': 'Removed at this person\u2019s request',
  'helpline.bank.incomplete': "Fill in both accounts — the holder's name, the account number and the IFSC.",
  'helpline.bank.englishRequired': 'Please enter the account holder\u2019s name in English.',
  'helpline.bank.accountInvalid': 'An account number is 9–18 digits.',
  'helpline.bank.ifscInvalid': 'That IFSC does not look right (for example SBIN0000001).',
  'helpline.bank.duplicate':
    'The two accounts must be different — a second account is what lets the amount through if the first one fails.',
  // ⭐ AC6 — the claim WAITS for the accounts; it is never refused for the want of them.
  'helpline.bank.required': 'This claim needs both bank accounts before the District Admin can check it.',
  // Code review 2026-09-23b — the status read is what `recorded` is DERIVED from; while it is loading
  // or has failed, the card must ⛔ not present "nothing on file" (first-entry form, no correction
  // reason) for a claim that may already hold two accounts.
  'helpline.bank.statusLoading': 'Checking which bank details are already on file…',
  'helpline.bank.statusError':
    'The bank details on file could not be read just now. Try again before entering any — this claim may already have accounts saved.',
  // Code review 2026-09-23c — a failed REFRESH of a status already read: the card stays, with this beside it.
  'helpline.bank.statusRefreshError':
    'The bank details could not be refreshed just now. What is shown may be out of date — try again.',
  'helpline.bank.retry': 'Try again',
  // ── The CORRECTION path (code review 2026-09-20, D4) ─────────────────────────────
  // `-226` cl.1 puts the duty of making sure the names match on THIS operator, and `-227` cl.11
  // makes them the one who types the corrected details after the District Admin has called the
  // family. ⛔ None of this copy says "rejected" or "denied": the claim is open throughout.
  'helpline.bank.correct': 'Correct these bank details',
  'helpline.bank.cancelCorrection': 'Cancel',
  'helpline.bank.submitCorrection': 'Save the corrected accounts',
  'helpline.bank.correctionReason': 'Why are you correcting these? (recorded)',
  'helpline.bank.correctionReasonRequired':
    'Say why you are correcting the accounts already on file — it is recorded against this claim.',
  'helpline.bank.correctionNeeded':
    'These bank details need correcting. Take the corrected account details from the family and save them here — the claim stays open and has not been refused.',
  'helpline.bank.namesError':
    'The two names could not be loaded, so they have not been checked. Do not treat this as "the names match".',

  // ── Story 6.21b (D5) — the helpline's death-certificate replacement surface ──────
  // English-only console chrome (the module convention). The STATUS read-out lines, the "sent" line and
  // the refusal lines are `2026-09-26-249` §6 VERBATIM (plus `-244` D4's three family lines). The rest —
  // the heading, loading/error/empty/pick/upload/refresh chrome and the generic refusal — is ordinary
  // author-written console chrome, ⛔ not a §6 line.
  'helpline.certificate.heading': 'Death certificate',
  'helpline.certificate.needMember': 'Select the member and confirm the read-back to see their death-certificate status.',
  'helpline.certificate.claimsLoading': 'Loading claims…',
  'helpline.certificate.claimsError': 'The claims could not be loaded just now.',
  'helpline.certificate.retry': 'Try again',
  'helpline.certificate.noClaim': 'There is no open claim for this member right now.',
  'helpline.certificate.pickClaim': 'Pick the claim',
  'helpline.certificate.upload': 'Send a new certificate',
  'helpline.certificate.uploading': 'Sending…',
  'helpline.certificate.sentProcessing': 'The certificate was sent and is being processed. Refresh in a minute.',
  'helpline.certificate.refresh': 'Refresh',
  // The D4 read-out lines (`-249` §6) — spoken by the operator, verbatim.
  'helpline.certificate.line.unclear_date':
    "The certificate we have doesn't show a clear date of death — the family needs to send another. The request is still open.",
  'helpline.certificate.line.future_date':
    'The date of death on the certificate we have is a future date — the family needs to send a certificate with the correct date. The request is still open.',
  'helpline.certificate.line.missing':
    "We haven't received the death certificate yet — the family needs to send it. The request is still open.",
  'helpline.certificate.line.awaiting_review':
    "We have the certificate; it is waiting for the District Admin's review. Nothing more is needed from the family.",
  'helpline.certificate.line.accepted': 'The death certificate has been accepted.',
  'helpline.certificate.line.not_needed': 'Nothing is needed about the death certificate on this request right now.',
  // ⭐ Story 6.24a (`2026-10-07-292` RF12) — a CLOSED claim: the family's own words (⛔ no reason, ⛔ no other claim).
  'helpline.certificate.line.closed': 'This request has been closed. Please call the helpline.',
  // ⭐ Story 6.24a (`2026-10-07-292` RF14 (b)) — the helpline APPEAL card: the operator files an appeal FOR THE FAMILY
  // (AR-61) through the existing on-behalf route. Staff chrome in English; the line read to the family is bilingual
  // (`appealReadBack` — the shared @twt/i18n `claim` namespace).
  'helpline.appeal.heading': 'Appeal a refused claim',
  'helpline.appeal.needMember': 'Select the member and confirm the read-back to see their refused claims.',
  'helpline.appeal.loading': 'Loading refused claims…',
  'helpline.appeal.error': 'The refused claims could not be loaded just now.',
  'helpline.appeal.retry': 'Try again',
  'helpline.appeal.none': 'This member has no refused claim.',
  'helpline.appeal.state.can_appeal': 'Can be appealed.',
  'helpline.appeal.state.under_appeal': 'Under appeal — it is being decided.',
  'helpline.appeal.state.time_limit_passed': 'The time to appeal has ended.',
  'helpline.appeal.state.already_appealed': 'Already appealed — the appeal has been decided.',
  'helpline.appeal.state.not_appealable': 'This claim cannot be appealed.',
  'helpline.appeal.readBack': 'Read to the family',
  'helpline.appeal.file': 'File an appeal for the family',
  'helpline.appeal.filing': 'Filing…',
  'helpline.appeal.filed': 'The appeal was filed. It is now under appeal.',
  'helpline.appeal.refusal.time_limit_passed': 'The time to appeal this refusal has ended — it can no longer be appealed.',
  'helpline.appeal.refusal.generic': 'The appeal could not be filed just now.',
  // ⭐ Story 6.41 (`2026-12-30-726` item 18) — the helpline's code: the staff sentences. What is READ to a family is the shared `claim` namespace's (`familyLine`).
  'helpline.code.read': 'Read to the caller',
  'helpline.code.toTell': 'To tell the reason, send a code to the person who made the request.',
  'helpline.code.toTellBeforeFiling': 'To say what it is, send a code to the nominee.',
  'helpline.code.language': 'Language of the text',
  'helpline.code.language.hi': 'Hindi',
  'helpline.code.language.en': 'English',
  'helpline.code.send': 'Send a code',
  'helpline.code.sending': 'Sending…',
  'helpline.code.sendAgain': 'Send a new code',
  'helpline.code.sent': 'Sent to the number ending {last4}. Do not read this number out.',
  'helpline.code.nobody.refusal': 'No code can be sent for this request. Read the short line.',
  'helpline.code.nobody.prefile': 'No code can be sent for this request. Read only the line above.',
  'helpline.code.field': 'Code the caller reads out',
  'helpline.code.check': 'Check the code',
  'helpline.code.checking': 'Checking…',
  'helpline.code.wrong': 'That code is not right, or it is no longer valid.',
  'helpline.code.sixDigits': 'The code has six digits.',
  'helpline.code.notAvailable.refusal': 'Codes cannot be sent just now. Read the short line.',
  'helpline.code.notAvailable.prefile': 'Codes cannot be sent just now. Read only the line above.',
  'helpline.code.sendFailed': 'The code could not be sent. Try again.',
  'helpline.code.tooMany': 'Too many codes or tries for this request. Wait 15 minutes, then try again.',
  'helpline.code.checkFailed': 'That could not be checked just now. Try again.',
  'helpline.code.noReason': 'No reason is given for this kind of refusal.',
  'helpline.prefile.heading': 'Before you file',
  'helpline.prefile.intro': 'Ask for the date of death, then check our records before you file.',
  'helpline.prefile.date': 'Date of death',
  'helpline.prefile.check': 'Check our records',
  'helpline.prefile.checked': 'Checked for a death on {date}.',
  'helpline.prefile.nothing': 'There is nothing to read out. You can file now.',
  'helpline.prefile.future': 'The date of death is after today. Check it with the caller.',
  // Story 6.41, code review 2026-12-30.
  'helpline.prefile.tooMany': 'Too many checks for this member. Wait 15 minutes, then try again.',
  'helpline.code.changed': 'This request has changed.',
  'helpline.code.sentAgain': 'A new code was sent. Only the new one works.',
  // Story 6.46 (`2026-12-31-765`, S1 to S8) — an answer that is ⛔ a refusal. What is READ to a family is the shared `claim` namespace's.
  'helpline.answer.heading': 'Answer on a request for support',
  'helpline.answer.needMember': 'Select the member and confirm the read-back to see whether there is an answer.',
  'helpline.answer.loading': 'Looking for an answer…',
  'helpline.answer.error': 'The answers could not be loaded just now.',
  'helpline.answer.none': 'There is nothing to read out here for this member. Refused requests are in the next card.',
  'helpline.answer.filed': 'Request filed {date}',
  'helpline.answer.toTell': 'To tell the answer, send a code to the person who made the request.',
  'helpline.answer.noName': "The request was closed. The line to read out needs the member's name, and no name is on record.",
  // ⭐ Story 6.22 (DL5, DL10 (ii)) — the helpline FLAGS a claim that may be about a member who is alive.
  'helpline.fraud.heading': 'Someone says this member is alive',
  'helpline.fraud.intro':
    'If a caller says the member named in a claim is alive, flag that claim. A District Admin then finds out, and records a finding or confirms the death is real.',
  'helpline.fraud.needMember': 'Select the member and confirm the read-back to see the claims that name them.',
  'helpline.fraud.loading': 'Loading the claims…',
  'helpline.fraud.error': 'The claims could not be loaded just now.',
  'helpline.fraud.retry': 'Try again',
  'helpline.fraud.none': 'No claim names this member.',
  'helpline.fraud.status.none': 'Not flagged',
  'helpline.fraud.status.flagged': 'Flagged — waiting for a District Admin',
  'helpline.fraud.status.found': 'A finding is recorded',
  // ⭐ Story 6.22f — APPROVED word for word (`2026-12-25-635`; `-638`, dated line).
  'helpline.fraud.status.closed': 'Closed — the death was confirmed',
  'helpline.fraud.status.reopened': 'Doubt opened again — waiting for a District Admin',
  // Where the district's only District Admin raised the doubt or opened it again (`waits_on`). APPROVED — `2026-12-25-635`, dated line, its 67–68.
  'helpline.fraud.status.flagged.pariwar_admin_or_super_admin': 'Flagged — waiting for the Pariwar Admin or the Super Admin',
  'helpline.fraud.status.reopened.pariwar_admin_or_super_admin': 'Doubt opened again — waiting for the Pariwar Admin or the Super Admin',
  'helpline.fraud.state.closed': 'Closed',
  'helpline.fraud.flag': 'Flag this claim',
  'helpline.fraud.noteLabel': 'What did the caller say? (required)',
  'helpline.fraud.noteHelp': 'Write who called and what they said. This note is kept with the claim.',
  'helpline.fraud.submit': 'Flag for investigation',
  'helpline.fraud.submitting': 'Flagging…',
  'helpline.fraud.cancel': 'Cancel',
  'helpline.fraud.noteRequired': 'Write a note before flagging.',
  'helpline.fraud.flagged': 'The claim is flagged. A District Admin will look into it.',
  'helpline.fraud.refusal.already_flagged': 'This claim is already flagged.',
  'helpline.fraud.refusal.generic': 'The claim could not be flagged just now.',
  'helpline.fraud.refusal.claim_not_found': 'This claim could not be found.',
  // A retriable 409 (a claim-stream race): the flag's step id is kept, so sending it again cannot flag twice.
  'helpline.fraud.refusal.concurrent': 'The claim changed while it was being flagged. Send it again — it cannot be flagged twice.',
  // The open form's step id is already spent — fixed by Cancel + re-open, which mints a new one.
  'helpline.fraud.refusal.step_conflict': 'This form was already used for another step. Cancel it and open the form again.',
  // PERMANENT until the Super Admin acts — a retry cannot succeed.
  'helpline.fraud.refusal.display_name_missing': 'Your account has no display name yet, so it cannot flag a claim. Ask the Super Admin.',
  // Any 403 (the operator's key revoked since the page loaded): a retry cannot succeed (R2-7).
  'helpline.fraud.refusal.forbidden': 'You can no longer act on this claim here. Reload the page.',
  // The refusal lines (C6) — never a raw error code.
  'helpline.certificate.refusal.certificate_accepted':
    "This claim's death certificate has already been accepted. Another one can't be sent.",
  'helpline.certificate.refusal.certificate_awaiting_review':
    "A death certificate is already waiting to be reviewed. Another one can't be sent until it has been.",
  'helpline.certificate.refusal.upload_not_allowed': "This claim can't take a new certificate in its current state.",
  // `-249` §6 records ONE line for both 413 and 415 — verbatim, ⛔ never two author-written variants.
  'helpline.certificate.refusal.fileRejected': 'That file is too large or not a supported type. Send a JPEG, PNG or PDF.',
  // Story 7.23 — the words approved for statements.
  'helpline.certificate.refusal.fileRefused': 'This file was refused by the safety scan. Get a fresh copy and try again.',
  'helpline.certificate.refusal.generic': "The certificate couldn't be sent. Please try again.",
  // ── Story 6.19a (AC1 / AC8a) — the claim CONTACT RECORD card. English staff chrome; the AGREEMENT itself is read
  // aloud from the shared `claim` namespace (`contact.agreement`) in the caller's language.
  'helpline.contact.heading': 'Contact details and the family’s agreement',
  // Story 6.37d (WS2 (iii)): the agreement is the CLAIMANT's own (`2026-10-20-367` decisions 2 / 17) — it no longer
  // covers the nominees, so the duty line names the caller as the claimant.
  'helpline.contact.duty':
    'Before the claim can be approved the family must give a postal address for each nominee and say who the claimant is, and the caller, as the claimant, must agree to be contacted. You can add anything missing here, at any point before approval.',
  'helpline.contact.needMember': 'Select the member and confirm the read-back to see their claim’s contact details.',
  'helpline.contact.claimsLoading': 'Loading the member’s claims…',
  'helpline.contact.claimsError': 'The member’s claims could not be loaded.',
  'helpline.contact.retry': 'Try again',
  'helpline.contact.noClaim': 'This member has no open claim.',
  'helpline.contact.pickClaim': 'Which claim?',
  'helpline.contact.presenceLoading': 'Loading what is on file…',
  'helpline.contact.presenceError': 'What is on file could not be loaded.',
  'helpline.contact.mode.full': 'You can enter or change these details.',
  'helpline.contact.mode.add_only':
    'This claim has been verified: you can only add what is missing. A detail already on file cannot be changed here.',
  'helpline.contact.mode.not_writable': 'Contact details cannot be recorded for this claim in its current state.',
  'helpline.contact.complete': 'Everything the approval needs is on file.',
  'helpline.contact.agreement.live': 'The family’s agreement to be contacted is on file.',
  // Story 6.42 (`2026-12-29-714`) — live, but an earlier claimant's: the one now on file is ⛔ texted.
  'helpline.contact.agreement.other_claimant':
    'The agreement on file was given by an earlier claimant. The claimant now on file has not agreed to be contacted, so no text will tell them when there is an answer. If an answer was given and no text went out, it may not be sent later, so please call the claimant.',
  'helpline.contact.agreementAskAgain': 'Read the agreement aloud to the claimant now on file. Tick the box only if they are the one on the call.',
  'helpline.contact.agreement.revoked': 'The family’s agreement to be contacted was withdrawn — ask for it again.',
  'helpline.contact.agreement.none': 'The family has not yet agreed to be contacted.',
  'helpline.contact.nomineeLabel': 'Nominee {rank}',
  'helpline.contact.addressOnFile': 'address on file',
  'helpline.contact.addressMissing': 'address missing',
  'helpline.contact.carried': '(given for an earlier version of this nominee)',
  'helpline.contact.relationshipOnFile': 'relationship on file',
  'helpline.contact.relationshipMissing': 'relationship missing',
  'helpline.contact.claimant.nominee': 'The claimant is one of the nominees.',
  'helpline.contact.claimant.claimant': 'The claimant is not a nominee — their own details are recorded.',
  'helpline.contact.claimant.none': 'Nobody has said who the claimant is yet.',
  'helpline.contact.showDetails': 'Show the details on file (to read them back)',
  'helpline.contact.detailsLoading': 'Loading the details…',
  'helpline.contact.detailsError': 'The details could not be loaded.',
  'helpline.contact.detailsAudited': 'Opening these details is recorded in the audit trail.',
  'helpline.contact.claimantHeading': 'Claimant',
  'helpline.contact.language': 'Language the caller hears (and the text messages use)',
  'helpline.contact.language.hi': 'Hindi',
  'helpline.contact.language.en': 'English',
  'helpline.contact.addressFor': 'Postal address — nominee {rank}',
  'helpline.contact.claimantQuestion': 'Who is making the claim?',
  'helpline.contact.claimantChoice.unchanged': 'Leave as it is',
  'helpline.contact.claimantChoice.nominee': 'One of the nominees',
  'helpline.contact.claimantChoice.someone_else': 'Someone else',
  'helpline.contact.whichNominee': 'Which nominee?',
  'helpline.contact.claimantField.name': 'Claimant’s name (any script)',
  'helpline.contact.claimantField.mobile': 'Claimant’s mobile number',
  'helpline.contact.claimantField.address': 'Claimant’s postal address',
  'helpline.contact.relationshipQuestion': 'The claimant is nominee {rank}’s … (for example: the claimant is their son)',
  'helpline.contact.agreementHeading': 'The family’s agreement',
  'helpline.contact.readAloud': 'Read this aloud to the caller, in their language, before ticking the box.',
  'helpline.contact.agreedLabel': 'The caller heard this and agreed',
  'helpline.contact.save': 'Save the contact details',
  'helpline.contact.saving': 'Saving…',
  'helpline.contact.saved': 'Saved.',
  'helpline.contact.savedAgreementIgnored':
    'Saved. The agreement was already on file, so the tick was not recorded again.',
  // Story 6.37d (WS2 (iii), WS3): the agreement on file is v1 (texts and post only) — the tick did not move the
  // claim onto the new wording, so the claimant gets ⛔ WhatsApp on it.
  'helpline.contact.savedAgreementIgnoredEarlierWording':
    'Saved. The agreement was already on file, so the tick was not recorded again (the agreement on file is the earlier wording).',
  'helpline.contact.nothingToSave': 'Nothing to save — fill in a detail or tick the agreement.',
  'helpline.contact.claimantIncomplete': 'Give the claimant’s name, mobile number and postal address.',
  'helpline.contact.claimantNomineeRequired': 'Pick which nominee the claimant is.',
  'helpline.contact.stepUpRequired': 'A fresh step-up verification is needed to save — use the step-up panel above, then save again.',
  'helpline.contact.hideDetails': 'Hide the details',
  'helpline.contact.missingUnknown': 'The approval is still waiting on this claim’s contact details.',
  'helpline.contact.refusal.forbidden': 'You do not have permission to save these details.',
  'helpline.contact.refusal.not_writable': 'Contact details cannot be recorded for this claim in its current state.',
  'helpline.contact.refusal.add_only':
    'That detail is already on file and this claim has been verified, so it cannot be changed here. Only missing details can be added.',
  'helpline.contact.refusal.awaiting_determination':
    'A nominee correction is waiting for the District Admin’s new determination. Try again once it is recorded.',
  'helpline.contact.refusal.agreement_required': 'The first save must include the family’s agreement — read it aloud and tick the box.',
  'helpline.contact.refusal.nominee_set_mismatch':
    'The first save needs an address for every nominee shown, and only those nominees. Reload and try again.',
  'helpline.contact.refusal.claimant_required': 'The first save must say who the claimant is.',
  'helpline.contact.refusal.address_required': 'A nominee with no address on file needs an address before a relationship can be added.',
  'helpline.contact.refusal.not_found': 'This claim could not be found.',
  'helpline.contact.refusal.invalid': 'Some details are not valid — check the mobile number and that each address is filled in.',
  'helpline.contact.refusal.generic': 'The details could not be saved. Try again.',
  // ── Story 6.38 (DL9; `2026-10-30-423` Q3 B, reading 3; `2026-10-31-424` Q1 (b) B, Q3 B) — the claim door refused. The
  // OPERATOR is told why (so a mistyped search can be re-checked before the call ends); the CALLER is told only the
  // general reason (`tellCaller`). ⛔ A membership number exists — the search is by member ID or mobile.
  'helpline.intake.refused.not_joined':
    'This person signed up but never finished joining — their identity check was not done. A claim cannot be filed. Read back to the caller the member ID or mobile number you searched with, to check it.',
  'helpline.intake.refused.left': 'This member had left the Trust. A claim cannot be filed. Read back to the caller the member ID or mobile number you searched with, to check it.',
  'helpline.intake.refused.removed': 'This member had been removed from the Trust. A claim cannot be filed. Read back to the caller the member ID or mobile number you searched with, to check it.',
  'helpline.intake.refused.erased': "This member's record was erased at their request. A claim cannot be filed. Read back to the caller the member ID or mobile number you searched with, to check it.",
  // ⭐ Story 3.17 (DL11 item 1; Decision `2026-11-28-524` item 9, amending Story 6.38's line) — `pending-fee` now means "never
  // finished joining" (a payer with steps outstanding stays there too; no app button is labelled "Submit").
  'helpline.intake.refused.not_paid': 'This person gave their details but never finished joining. A claim cannot be filed. Read back to the caller the member ID or mobile number you searched with, to check it.',
  'helpline.intake.refused.tellCaller':
    'If the details are right, tell the caller: the person was not a member of the Trust when they died, so a request for support cannot be filed.',
};

/** Resolve a console-chrome key to English (loud-ish fallback: return the key if unmapped). */
export function resolveEn(key: string, params?: Record<string, string>): string {
  const text = EN[key] ?? key;
  return params ? text.replace(/\{(\w+)\}/g, (m, k: string) => params[k] ?? m) : text;
}

/**
 * ⭐ Story 6.24a (RF14 (b)) — the line the operator READS to the family about a refusal's appeal date, in BOTH English
 * and Hindi (the `readBackScript` precedent): "Can be appealed until {date}." / "The time to appeal ended on {date}.".
 */
export function appealReadBack(kind: 'until' | 'ended', date: string): { en: string; hi: string } {
  const key = kind === 'until' ? 'appeal_helpline.until' : 'appeal_helpline.ended';
  return {
    en: t(key, { date }, { locale: 'en', namespace: 'claim' }),
    hi: t(key, { date }, { locale: 'hi', namespace: 'claim' }),
  };
}

/** One line the operator reads out, in both languages. */
export interface SpokenLine {
  readonly en: string;
  readonly hi: string;
}

/** ⭐ Story 6.41 — a line of the shared `claim` namespace (the family's words, the Panel's), in English AND Hindi. */
export function familyLine(key: string, params?: Record<string, string>): SpokenLine {
  return { en: t(key, params, { locale: 'en', namespace: 'claim' }), hi: t(key, params, { locale: 'hi', namespace: 'claim' }) };
}

/** Story 6.21b (D5) — the pick-a-claim radio label, mirroring the nominee-correction `claimOption` precedent. */
export function certificateClaimOption(stateLabel: string, createdAt: string): string {
  return `${stateLabel} — filed ${createdAt}`;
}

/**
 * The BILINGUAL read-back suggested text (AC6). Resolves the shared @twt/i18n `claim`-namespace
 * read-back script in BOTH English and Hindi so the operator can voice the Hindi phrasing to a
 * Hindi-speaking caller. The member value(s) are injected at render only (never persisted).
 */
export function readBackScript(
  variant: 'identity' | 'nominee',
  params: { name: string; count?: number },
): { en: string; hi: string; titleEn: string } {
  const key = variant === 'identity' ? 'readback.identity.script' : 'readback.nominee.script';
  const titleKey = variant === 'identity' ? 'readback.identity.title' : 'readback.nominee.title';
  // Both scripts template {name}; the nominee script also templates {count}.
  const tParams = { name: params.name, count: params.count ?? 0 };
  return {
    en: t(key, tParams, { locale: 'en', namespace: 'claim' }),
    hi: t(key, tParams, { locale: 'hi', namespace: 'claim' }),
    titleEn: t(titleKey, undefined, { locale: 'en', namespace: 'claim' }),
  };
}
