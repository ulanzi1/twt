// English console-chrome resolver for the ground-inspection module (Story 6.7, Task 6).
//
// The admin console is ENGLISH-FACING — it resolves chrome KEYS locally to English (the shipped
// helpline-claims / member-status i18n-en.ts precedent). We deliberately do NOT wire the admin
// console into the @twt/i18n runtime toggle for chrome, so this module adds NO new @twt/i18n locale
// keys and does NOT trip the i18n-parity gate (ground inspection is an admin surface, not member-facing).

const EN: Record<string, string> = {
  'gi.title': 'Ground Inspection',
  'gi.subtitle':
    'Schedule a physical verification assignment, record findings, upload photos, and complete or record a refusal. Ground inspection runs alongside the peer mesh — both signals, not either.',
  'gi.claim.label': 'Claim case id',
  'gi.district.label': 'District (your jurisdiction)',
  'gi.block.label': 'Block (optional)',
  // (review fix, code review 2026-08-13) Previously implied a district admin reaching a block row via
  // a published tree was a normal, reachable operating condition. No Pariwar can currently publish a
  // geo tree in production at all (Story 1.18 shipped no writer surface — Escalation 2) — the ancestry
  // path is DECLARED, NOT PRODUCTION-ACTIVE. Restated so the hint does not overpromise a capability no
  // real operator can trigger today.
  'gi.block.hint': 'Leave blank to work at district level. Naming a block authorizes the assignment at the block level instead — a block admin reaches it directly. A district admin can only reach a block-tagged assignment once their Pariwar publishes a geo tree placing that block under their district; no Pariwar can do that yet.',
  'gi.locator.exactlyOne': 'Load by district OR by block — fill in exactly one.',
  'gi.load': 'Load assignments',
  // Story 6.28 (OP14 (d)) — the other claims of this death, for the inspector. Information only — ⛔ a gate.
  'gi.otherClaims.count': 'Other claims for this death: {n}',
  'gi.otherClaims.claim': 'Claim {ref} — {stage}',
  // ⭐ Code review chunk 3/4 — `count` above is the TOTAL; `claims` is capped (OP14 (a)'s `OTHER_CLAIMS_FOR_DEATH_CAP`,
  // reused here). Without this, an inspector could see "Other claims: 25" above a list of only 20 with no explanation.
  'gi.otherClaims.more': 'and {n} more',
  'gi.otherClaims.visitedElsewhere': 'Another claim for this death has already had a visit.',
  'gi.otherClaims.alreadyVisited':
    'This family was already visited for another claim with the same date of death — check before sending a second visit.',
  'gi.otherClaims.stage.open': 'open',
  'gi.otherClaims.stage.passed_final_vote': 'passed the final vote',
  'gi.otherClaims.stage.paid': 'paid',
  'gi.otherClaims.stage.refused': 'refused',
  'gi.otherClaims.stage.under_appeal': 'under appeal',
  'gi.otherClaims.stage.reversed': 'reversed — awaiting a new vote',
  'gi.otherClaims.stage.closed': 'closed',
  'gi.empty': 'No ground-inspection assignments for this claim under this jurisdiction yet — the absence of a completed inspection is itself a signal the verifier must acknowledge.',
  // Schedule form
  'gi.schedule.heading': 'Schedule a new assignment',
  // (review fix, code review 2026-08-13) DISTINCT from `gi.district.label` / `gi.block.label` above —
  // once a scope is loaded, the scope-load form and this ScheduleForm are both on screen, and reusing
  // the same label text gave two simultaneously-visible inputs the SAME accessible name (an a11y
  // regression and a `getByLabelText` collision).
  'gi.schedule.district': 'Assignment district',
  'gi.schedule.block': 'Assignment block (optional)',
  'gi.schedule.stage': 'Inspection stage',
  'gi.schedule.siteType': 'Site type',
  'gi.schedule.inspector': 'Assigned inspector (actor id)',
  'gi.schedule.scheduledAt': 'Scheduled date & time',
  'gi.schedule.location': 'Exact address / landmark / site detail (encrypted)',
  'gi.schedule.familyContact': 'Family contact (encrypted)',
  'gi.schedule.notes': 'Notes (encrypted)',
  // ⭐ Story 6.27e (AC5; Trustee-ratified `2026-11-27-521` C — the words RATIFIED AS PUT, byte for byte; the apostrophe is
  // the straight U+0027 of the decision log — ⛔ "fix" it to U+2019: changing the words is the Panel's). Shown ALWAYS
  // (`2026-11-29-530` VB4 (A)) under every box that writes the briefing: the schedule form's notes and the card's update box.
  'gi.schedule.notesWarning': "The person you are sending has not seen the neighbours' answers. Do not repeat them here.",
  'gi.schedule.submit': 'Schedule assignment',
  'gi.schedule.pending': 'Scheduling…',
  'gi.schedule.otherRequiresLocation': "Site type 'other' requires a location description.",
  'gi.schedule.blockImmutable': 'A reschedule cannot move the assignment to a different block.',
  // Assignment card
  'gi.card.status': 'Status',
  'gi.card.inspector': 'Inspector',
  'gi.card.stage': 'Stage',
  'gi.card.site': 'Site',
  'gi.card.district': 'District',
  'gi.card.block': 'Block',
  'gi.card.blockNone': 'District level (no block)',
  'gi.card.photos': 'Photos',
  'gi.card.scheduledAt': 'Scheduled',
  // ⭐ Story 6.27e (AC6; `-530` VB5 (A)) — the visit note on the card, as the server returns it (the box's word).
  'gi.card.notes': 'Notes',
  // ⭐ Story 6.27e (AC11; `-530` VB6 (A)) — the scheduler's briefing update, and its refusals in words (⛔ the raw code).
  'gi.briefing.label': 'Update briefing',
  'gi.briefing.save': 'Save briefing',
  'gi.briefing.pending': 'Saving…',
  'gi.briefing.saved': 'Briefing updated.',
  // ⭐ Code review (2026-11-29) R2 — the briefing changed on the server under an edited draft.
  'gi.briefing.changedElsewhere':
    'This briefing was changed since you started editing. The current briefing is shown above. Saving will replace it with your text.',
  'gi.briefing.useCurrent': 'Use the current briefing',
  'gi.briefing.error.briefing_not_scheduler': 'Only the person who scheduled this visit can update its briefing.',
  'gi.briefing.error.briefing_not_editable': 'Someone has written over the briefing on this visit, so it can no longer be updated here.',
  'gi.briefing.error.not_active': 'This visit is no longer scheduled, so its briefing cannot be updated.',
  'gi.briefing.error.not_allowed': 'This claim is no longer open for ground-inspection changes, so the briefing cannot be updated.',
  // Actions
  'gi.action.uploadPhoto': 'Upload photo',
  'gi.action.uploadPending': 'Uploading…',
  'gi.action.caption': 'Caption (optional, encrypted)',
  'gi.action.complete': 'Complete inspection',
  'gi.action.completePending': 'Completing…',
  'gi.action.completeNeedsPhoto': 'At least one photo is required to complete.',
  'gi.action.refuse': 'Record refusal',
  'gi.action.refusePending': 'Recording…',
  'gi.refuse.disposition': 'Disposition',
  'gi.refuse.reason': 'Reason',
  'gi.refuse.note': 'Mandatory reason note (encrypted)',
  // ⭐ Story 6.26a (GI4 / GI5 / GI12) — the original certificate, the dates, the certificate check
  'gi.photo.kind': 'What the photo shows',
  'gi.photo.kind.site': 'The site',
  'gi.photo.kind.original_certificate': 'The original death certificate',
  'gi.card.photosOriginal': 'Original certificate photos',
  'gi.card.photosSite': 'Site photos',
  'gi.card.verdict': 'Original vs the copy we hold',
  'gi.card.verdict.matches': 'Matches the copy',
  'gi.card.verdict.does_not_match': 'Does NOT match the copy',
  'gi.card.deathDate.family_statement': "Date of death (the family's word)",
  'gi.card.deathDate.original_certificate': 'Date printed on the original',
  'gi.card.deathTime': 'Time of death',
  'gi.card.deathTimeUnknown': 'Not known',
  'gi.stage.certificate_check': 'Certificate check (the original only)',
  'gi.compare.open': 'Compare with the certificate we hold',
  'gi.compare.pending': 'Opening…',
  'gi.compare.heading': 'The certificate the family uploaded — hold the original beside it',
  'gi.compare.view': 'Open the uploaded certificate',
  'gi.compare.needed': 'Open the uploaded certificate before you record whether the original matches it.',
  'gi.verdict.legend': 'Does the original match the uploaded copy?',
  'gi.verdict.matches': 'It matches',
  'gi.verdict.does_not_match': 'It does not match',
  'gi.date.family': "Date of death the family gives (required)",
  'gi.date.printed': 'Date of death printed on the original (required)',
  'gi.time.family': 'Time of death the family gives (24h, leave blank if not known)',
  'gi.action.completeNeedsOriginalPhoto': 'Upload at least one photo of the original death certificate before completing.',
  // Narrow review 2026-10-07 — worded neutrally: the photo may be of an EARLIER certificate, or the Compare may be the
  // stale one (the family replaced the certificate since) — either way the two must meet.
  'gi.action.completeNeedsComparedOriginalPhoto':
    'No photo of the original was taken against the certificate you compared. Compare again, then photograph the original the family now holds.',
  // Narrow review 2026-10-07 — the UPLOAD's own words: the photo was ⛔ not recorded, and it must be RE-TAKEN.
  'gi.photo.certificateChanged':
    'The family has replaced the certificate since you compared it, so this photo was not recorded. Compare again, then photograph the original the family now holds.',
  'gi.photo.compareFirst':
    'Open "Compare with the certificate we hold" first — a photo of the original is recorded against the certificate you compared.',
  'gi.refuse.originalNotProduced': 'The family did not produce the original certificate',
  // The new 409s, in words (Story 6.26a).
  'gi.error.original_certificate_required': 'Record the original certificate first: a photo of it, whether it matches, and the copy you compared it with.',
  'gi.error.certificate_changed': 'The family has replaced the certificate since you opened it. Open the new one and compare again.',
  'gi.error.no_current_certificate': 'This claim has no uploaded death certificate to compare the original with yet.',
  'gi.error.death_date_required': 'Record the date of death before completing.',
  'gi.error.death_date_in_future': 'The date of death cannot be after today.',
  'gi.error.invalid_death_facts': 'The date or time of death is not valid.',
  // ⭐ Story 6.27d (AC4) — the inspector's discrepancy screen. The two screens and the two per-question lines are RULED
  // copy, VERBATIM from 6.27a PM25 (a) (⛔ edit them); the rest is story-minted English.
  'gi.discrepancy.none': 'Thank you, your response has been recorded. No further action needed.',
  'gi.discrepancy.found':
    "Thank you, your response has been recorded. We found the family's answers don't match the neighbours' observations. Please ask the family again, in your own words, without mentioning anyone else's answer, and record their response in the note next to each question.",
  'gi.discrepancy.has_died': "The family reported that the member has died. A neighbour's answer differs.",
  'gi.discrepancy.death_date': "The family said: {familyDeathDate}. A neighbour's answer differs.",
  // ⭐ Story 6.32 (AC7; story-minted, AC7's words) — ③ / ④: the FAMILY's answer in the option's English words; ⛔ who, ⛔ how many.
  'gi.discrepancy.death_cause': "The family said: {familyAnswer}. A neighbour's answer differs.",
  'gi.discrepancy.death_illness': "The family said: {familyAnswer}. A neighbour's answer differs.",
  'gi.discrepancy.region': 'Result of your visit',
  'gi.discrepancy.show': 'Show the result',
  'gi.discrepancy.loading': 'Loading the result…',
  'gi.discrepancy.retry': 'Try again',
  'gi.discrepancy.refreshFailed': 'The result could not be refreshed. The last recorded information is still shown.',
  'gi.discrepancy.noteLabel': "The family's answer, in their words",
  'gi.discrepancy.save': 'Save note',
  'gi.discrepancy.saving': 'Saving…',
  'gi.discrepancy.saved': 'Note recorded.',
  'gi.discrepancy.recorded': 'Recorded',
  'gi.discrepancy.recordedBy': 'Recorded by {author}',
  'gi.discrepancy.noteUnavailable': 'This note could not be shown',
  // ⭐ Story 6.27d code review round 3 (story-minted) — R3-3: a 201 the re-read did not confirm; R3-13: the viewer unknown
  // because the session could not be fetched.
  'gi.discrepancy.notConfirmed': 'The note could not be confirmed as recorded. It is back in the box — please save it again.',
  // Story 6.27d (AC6) — the note write's 409s, in words (story-minted). Used ONLY by the note box (code review round 2,
  // R2-2): `not_allowed` is the module-wide window code, so these are ⛔ on the page-wide error list.
  'gi.discrepancy.error.not_allowed': 'This claim is no longer open for notes on the visit.',
  'gi.discrepancy.error.own_ground_visit_pending': 'Your own ground visit on this claim is not finished yet — finish it before recording a note.',
  'gi.discrepancy.error.discrepancy_note_exists': 'A note on this question is already recorded.',
  // ⭐ Story 6.32 (AC7, IQ8 (A), IQ9; story-minted) — the inspector's questions for the family. The QUESTIONS' words come
  // from the server (`inspector_questions.*`, en + hi); these are the panel's chrome.
  'gi.questionnaire.region': 'Questions for the family',
  'gi.questionnaire.optional':
    'These questions are optional. If you cannot ask them, or the family cannot say, complete the visit anyway — the original-certificate checks are what hold an approval.',
  'gi.questionnaire.hindi': 'Read aloud (Hindi):',
  'gi.questionnaire.loading': 'Loading the questions…',
  'gi.questionnaire.loadFailed': 'The questions could not be loaded.',
  'gi.questionnaire.retryLoad': 'Try again',
  'gi.questionnaire.state.saved': 'Saved',
  'gi.questionnaire.state.saving': 'Saving…',
  'gi.questionnaire.state.retrying': 'Not saved — retrying',
  'gi.questionnaire.state.failed': 'Not saved',
  'gi.questionnaire.retry': 'Try saving again',
  'gi.questionnaire.unavailable': 'This answer could not be shown just now.',
  'gi.questionnaire.unsaved': 'Some answers are not saved yet. Stay on this page until they are.',
  'gi.questionnaire.error.answer_invalid': 'This answer cannot be saved.',
  'gi.questionnaire.error.not_active': 'This visit is no longer open for answers.',
  // Story 6.33 (R7 (v)) — the visit's pinned version cannot be answered (it failed a check); ⛔ retried.
  'gi.questionnaire.error.version_unreadable': 'These questions cannot be answered just now. Please tell the Super Admin.',
  'gi.questionnaire.error.not_allowed': 'This claim is no longer open for answers on the visit.',
  // ⭐ Story 6.32 second code review (S1, S4, S12, S21; story-minted) — an answer that will ⛔ be saved can be given up by
  // name; another viewer asks for the questions; a completion the record no longer allows is said.
  'gi.questionnaire.error.stale':
    'This answer could not be saved: an earlier answer changed or could not be read. Check that answer, or discard the unsaved answers.',
  'gi.questionnaire.loadDenied': 'Only the inspector for this visit, or someone allowed to act for them, can see these questions.',
  'gi.questionnaire.discard': 'Discard the unsaved answers',
  'gi.questionnaire.show': 'Show the questions for the family',
  // ⭐ Story 6.32 code review R1 / R5 (story-minted) — answers ⛔ saved yet are kept: leaving, loading another claim and
  // completing wait for them; each save state is announced.
  'gi.questionnaire.leave.blocked': 'Please wait until these answers are saved before leaving this page — or discard them.',
  'gi.questionnaire.announce': '{question}: {state}',
  'gi.load.unsavedAnswers': 'Answers on an open visit are not saved yet. Wait until they are saved, or discard them, then load another claim.',
  'gi.action.completeWaitingForAnswers':
    'Some answers to the family\'s questions are not saved yet. The visit will be completed as soon as they are saved — or complete it without them.',
  'gi.action.completeWithoutUnsaved': 'Complete without the unsaved answers',
  'gi.action.completeStopWaiting': 'Do not complete yet',
  'gi.action.completeNotSentAfterWait': 'The visit was not completed: the record above is no longer ready. Finish it, then complete the visit.',
  // Result / errors (Story 6.27d removed `gi.result.completed` — it was never rendered; a completed FULL visit's
  // discrepancy screen carries the completion's words, and a certificate check shows its recorded card as before)
  'gi.result.scheduled': 'Assignment scheduled.',
  'gi.result.refused': 'Refusal recorded — the claim is escalated to the verifier.',
  'gi.result.photoUploaded': 'Photo uploaded.',
  'gi.error.generic': 'The action could not be completed.',
};

/** Resolve a console-chrome key to English (loud-ish fallback: return the key if unmapped). */
export function resolveEn(key: string): string {
  return EN[key] ?? key;
}
