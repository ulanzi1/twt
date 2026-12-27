// The appeal page's English staff words (Story 6.16; rewritten by Story 6.16a). Module-local: admin chrome is ⛔ in @twt/i18n, so the i18n-parity gate is untouched.
//
// S1–S34 are APPROVED word for word (BigDev, `2026-12-27-680` item 6; the numbers are the story's table) — change one only with a new decision. `trusteeDecides` is
// 6.39c's S13 (`2026-12-26-654` item 3) and `externalRemedy` is counsel's wording (`docs/appeal-procedural-fairness/README.md` §4 item 2): both word for word.
// Everything marked ⭐ OWN is this story's own label or sentence, written with the page and shown to BigDev with the story.

/** A count of 1 takes the singular (the story's note under the table). */
const days = (n: number): string => `${n} ${n === 1 ? 'day' : 'days'}`;
const haveVoted = (cast: number): string => (cast === 1 ? 'has voted' : 'have voted');

export const appealEn = {
  // S1
  nav: 'Claim appeals',
  heading: 'Claim appeals',
  // S2
  intro:
    "A family can ask, once, for a refused claim to be looked at again. An appeal has up to three steps: a District Admin's review, a panel vote, and a final decision.",
  // S3
  noAccess: 'You cannot open claim appeals here. District Admins see the appeals of their own district. Pariwar Admins see all of them.',
  // S4
  notLive: 'Appeals cannot be decided in this Pariwar yet, because the legal review is not finished. Families can still ask.',
  // ⭐ OWN
  missingPariwar: 'Missing Pariwar in route — cannot load the page.',
  // S5, S6
  list: {
    for_you: { heading: 'Waiting for you', empty: 'No appeal is waiting for you.' },
    others: { heading: 'Waiting for somebody else', empty: 'No other appeal is open.' },
    // ⭐ OWN — the sentences of the trustees' page, for the same things.
    open: 'Open the appeal',
    claim: 'Claim',
    loading: 'Loading…',
    loadError: 'The list could not be loaded. Reload the page.',
    refreshFailed: 'This list could not be reloaded, so what is shown may be old.',
    retry: 'Reload the list',
    more: 'Show more',
    loadingMore: 'Loading more…',
    moreError: 'The rest of the list could not be loaded. Try again.',
  },
  // ⭐ OWN
  byNumber: { label: 'Open an appeal by its claim number', open: 'Open', invalid: 'That is not a claim number. Copy the whole number.' },
  step: {
    // S7–S11
    review: 'A District Admin has to review it.',
    open_panel: 'A panel has to be chosen.',
    vote: (cast: number, size: number) => `The panel is voting: ${cast} of ${size} ${haveVoted(cast)}.`,
    close_vote: (cast: number, size: number) => `The panel vote can be closed: ${cast} of ${size} ${haveVoted(cast)}.`,
    final_decision: 'The final decision has to be made.',
    // S12
    since: (date: string) => `In this step since ${date}.`,
    late: (date: string, m: number) => `Late: this step started on ${date}, and we aim for ${days(m)}.`,
  },
  // S13 of Story 6.39c, word for word.
  trusteeDecides: "This person's membership had lapsed before the death. Only a trustee can decide this appeal.",
  // S33
  trusteeDecided: 'A trustee decided this appeal.',
  case: {
    // ⭐ OWN
    heading: 'The appeal',
    close: 'Close the appeal',
    loading: 'Loading the appeal…',
    loadError: 'The appeal could not be loaded. Close it and open it again.',
    refreshFailed: 'The appeal could not be reloaded, so what is shown may be old.',
    retry: 'Reload the appeal',
    noAppeal: 'No appeal was made on this claim.',
    // S17
    recorded: 'Opening an appeal is recorded.',
    // S14, S15, S16
    tookPart: 'You already decided or voted on this claim, so you cannot review this appeal. Another District Admin of this district, or a Super Admin, has to.',
    tookPartMark: 'already decided or voted on this claim',
    noDistrict: 'No district is on record for this member, so nobody can review this appeal. Tell the Super Admin.',
    // ⭐ OWN
    member: 'Member who died',
    unknown: 'not on record',
    erased: '(erased)',
    unreadable: '(could not be read just now)',
    refusalHeading: 'Why the claim was refused',
    noRefusal: 'The claim is not refused now.',
    reason: 'Reason',
    otherReason: 'Another reason',
    note: 'Written reasons',
    noNote: 'None were written.',
    votedToRefuse: (name: string) => `${name} voted to refuse it`,
    // S18
    refusedBy: (name: string, date: string) => `Refused by ${name} on ${date}`,
    refusedByPanel: (date: string, approve: number, deny: number) =>
      `Refused by a special-case panel on ${date}: ${approve} voted to approve the claim, ${deny} voted to refuse it`,
    // ⭐ OWN
    stepsHeading: 'What the appeal has decided so far',
    stepName: { '1': "District Admin's review", '2': 'Panel vote', '3': 'Final decision' },
    stepDecision: {
      '1': { reversed: 'Reversed the refusal', advance: 'Did not reverse: passed it to the panel', upheld: 'The refusal stands' },
      '2': { reversed: 'Reversed the refusal', advance: 'Did not reverse: passed it to the final decision', upheld: 'The refusal stands' },
      '3': { reversed: 'Reversed the refusal', advance: 'Did not reverse', upheld: 'The refusal stands' },
    },
    by: (name: string, date: string) => `${name}, ${date}`,
    panelHeading: 'The panel',
    voted: 'has voted',
    notVoted: 'has not voted yet',
    votedFor: { reverse: 'voted to reverse the refusal', deny: 'voted to let the refusal stand' },
    // S32
    notesHidden: "The members' reasons are hidden until the vote is closed. A panel member sees them after voting.",
  },
  form: {
    // S19
    review: { reversed: 'Reverse the refusal', advance: 'Do not reverse: pass it to the panel' },
    // S20
    reviewNote: 'If you do not reverse, the appeal is not over. It goes to a panel.',
    // S21
    disposition: 'Why the refusal is reversed (kept in our records, not shown to the public)',
    dispositions: {
      new_evidence_presented: 'New evidence presented',
      procedural_correction: 'Procedural correction',
      reconsideration_on_merits: 'Reconsideration on merits',
    },
    // S22
    note: 'Your reasons (needed, up to 500 characters; seen only by staff who handle this appeal)',
    // S23, S24
    choosePanel: 'Choose at least two people. The panel cannot be changed after it is opened, only cancelled.',
    tooFew: 'Fewer than two people in this Pariwar can sit on a panel, and it needs two. Ask the Super Admin to add another Pariwar Admin.',
    // S25
    vote: { reverse: 'Reverse the refusal', deny: 'Let the refusal stand' },
    // S26, S27
    closeNote: 'The refusal is reversed only if more than half of the whole panel votes to reverse. Otherwise the appeal goes to the final decision.',
    notVotedYet: (names: string) => `Not voted yet: ${names}. If you close now, each of them counts as not reversing.`,
    // S28
    final: { reversed: 'Reverse the refusal', upheld: 'The refusal stands (this is the last step)' },
    // S31
    changeVote: (choice: string) =>
      `You voted: ${choice}. You can change your vote until the vote is closed. Your new vote and reasons take the place of the old ones.`,
    // ⭐ OWN
    reviewHeading: 'Your review',
    panelHeading: 'Choose the panel',
    you: 'you',
    peopleLoading: 'Loading the names…',
    peopleError: 'The names could not be loaded.',
    peopleRetry: 'Load the names again',
    voteHeading: 'Your vote',
    closeHeading: 'Close the vote',
    cancelHeading: 'Cancel this panel',
    cancelLegend: 'Why is it cancelled?',
    cancelReasons: { wrong_members: 'The wrong people were chosen', member_cannot_act: 'A member cannot act', other: 'Another reason' },
    finalHeading: 'The final decision',
    legend: 'What do you decide?',
    choose: '— choose —',
    submit: { review: 'Save the review', panel: 'Open the panel', vote: 'Save the vote', close: 'Close the vote', cancel: 'Cancel the panel', final: 'Save the final decision' },
    sending: 'Saving…',
    held: { close: 'close the panel vote', final: 'make the final decision' },
    problems: {
      choice: 'Choose what you decide.',
      disposition: 'Choose why the refusal is reversed.',
      note: 'Write your reasons.',
      people: 'Choose at least two people.',
      cancelReason: 'Choose why it is cancelled.',
    },
  },
  externalRemedy:
    'Note: exhausting this internal appeal does NOT waive the claimant’s right to external legal or consumer-forum recourse (district/state consumer commission, civil court).',
  // ⭐ Story 6.24a (`2026-10-07-291` Q1 A) — the 90-day limit on appealing a refusal on suspicion of a post-death nominee change.
  suspicionLimit: { until: 'Can be appealed until {date}.', ended: 'The time to appeal ended on {date}.' },
  // S29
  notice: {
    panelOpened: 'The panel is chosen. Its members can vote now.',
    voteSaved: 'Your vote is saved.',
    reversed: 'The refusal is reversed. The claim goes back to the final vote.',
    passedToPanel: 'Passed on: the appeal goes to the panel.',
    passedToFinal: 'The panel did not reverse it: the appeal goes to the final decision.',
    stands: 'The refusal stands. This was the last step.',
    panelCancelled: 'The panel is cancelled. A new one has to be chosen.',
    closed: 'The refusal is reversed, but another claim for this death is already approved for payment, so this claim is closed.',
  },
  // S30
  unsure: 'We could not tell whether this was saved. The appeal is shown again below as it stands now: check it before you press again.',
  // ⭐ OWN — every code of `translateAppealError` an ADMIN can meet on this page. S34 is the last one.
  errors: {
    'claim.not_found': 'There is no claim with this number in this Pariwar.',
    'appeal.stage_mismatch': 'This appeal has moved to another step. It is shown again below as it stands now.',
    'appeal.no_journey': 'No appeal was made on this claim.',
    'appeal.trustee_decides': "This person's membership had lapsed before the death. Only a trustee can decide this appeal.",
    'appeal.reviewer_conflict': 'You already decided or voted on this claim, so you cannot review this appeal. Another District Admin of this district, or a Super Admin, has to.',
    'appeal.disposition_invalid': 'The votes have changed since you opened this appeal. Close the appeal, open it again, and check the votes.',
    'appeal.disposition_required': 'The votes have changed since you opened this appeal. Close the appeal, open it again, and check the votes.',
    'appeal.not_stage2': 'This appeal is not at the panel step any more. It is shown again below as it stands now.',
    'appeal.panel_session_exists': 'Somebody has already chosen a panel for this appeal. It is shown below.',
    'appeal.panel_too_small': 'A panel needs at least two people.',
    'appeal.panel_too_large': 'That is too many people for one panel.',
    'appeal.panel_member_unauthorized': 'One of the people you chose cannot sit on a panel any more. Close the appeal, open it again, and choose the panel again.',
    'appeal.panel_no_live_session': 'There is no panel for this appeal now. It is shown again below as it stands now.',
    'appeal.panel_session_finalized': 'The panel vote is already closed. The appeal is shown again below as it stands now.',
    'appeal.panel_session_superseded': 'This panel was already cancelled. The appeal is shown again below as it stands now.',
    'appeal.not_on_panel': 'You are not on this panel.',
    'appeal.vote_revision_conflict': 'Your vote was changed at the same moment from somewhere else. The appeal is shown again below: check your vote.',
    'appeal.vote_conflict': 'You already have a saved vote. The appeal is shown again below: check your vote.',
    'appeal.quorum_not_met': 'Not enough members have voted to close the vote.',
    'appeal.panel_cancel_unauthorized': 'Somebody has already voted, so you cannot cancel this panel. A Pariwar Admin on the panel can.',
    'appeal.rationale_storage_invalid': 'Your reasons could not be saved. Make them shorter and try again.',
    'appeal.stream_conflict': 'Somebody else changed this claim at the same moment. The appeal is shown again below as it stands now.',
    'appeal.pending_legal_review': 'Appeals cannot be decided in this Pariwar yet, because the legal review is not finished. Families can still ask.',
    // S34 — the Bank statements page's words.
    'admin.display_name_missing': 'Your account has no display name. Please ask the Super Admin to add one.',
  } as Record<string, string>,
  // ⭐ OWN
  sessionExpired: 'Your session has ended. Sign in again.',
  notAllowed: 'You do not have permission to do this.',
  notAccepted: 'This was not accepted. Check your answers and try again.',
  tooMany: 'Too many requests just now. Wait a minute and try again.',
  // ⭐ OWN — "decisions by one person" (DL7).
  audit: {
    heading: 'Decisions by one person',
    reviewerLabel: 'Person',
    stageLabel: 'Step (optional)',
    allStages: 'All steps',
    choose: '— choose a person —',
    nobody: 'Nobody has decided a step of an appeal here yet.',
    namesError: 'The names could not be loaded. Reload the page.',
    lookup: 'Show the decisions',
    loading: 'Loading…',
    loadError: 'The decisions could not be loaded. Try again.',
    empty: 'This person has decided nothing here in the last 180 days.',
    emptyStep: 'This person has decided nothing at that step here in the last 180 days.',
    overdueBadge: 'Late',
  },
} as const;
