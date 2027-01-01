// The correction CLOSURE's STAFF copy — Story 6.19c (AC8c). ENGLISH-ONLY (staff copy is English-only, D11).
//
// ⚠ `microcopy.yaml` scans ALL of `apps/admin/src/**`, comments included: the urgency and moderation-advice phrases it
// forbids stay out of this file and every component that renders it. Every refusal is in plain words (AC8c): "too
// early", "not everyone reached yet", "the family has sent corrected details", "staff must act", "already with the
// Super Admin". ⛔ No name, ⛔ no number, ⛔ no address appears in any of it.

export const correctionClosureEn = {
  /** Why a closure request would refuse now — the queue column's line (AC6's codes). */
  blocker: {
    no_live_return: 'This claim is not waiting for a correction.',
    escalated: 'Already with the Super Admin.',
    request_pending: 'A closure request is waiting for the Pariwar Admin.',
    not_family_action: 'Staff must act — only the family’s silence can close a claim.',
    too_early: 'Too early — the family has not had 90 days since the reminders began.',
    claim_routed_to_r9: 'Routed to R9 — it cannot be closed here.',
    claim_corrected: 'The family has sent corrected details.',
    ladder_running: 'A follow-up is still open for someone the network said a text did not reach.',
    not_reached: 'Not everyone reached yet.',
    claim_contact_required: 'The family’s contact details or their agreement are missing — the helpline can add them.',
    number_unverified: 'A family member’s number could not be checked just now — try again in a minute.',
  } as Record<string, string>,
  state: {
    requested: 'Closure requested',
    lapsed: 'An earlier closure request no longer stands',
    escalated: 'With the Super Admin',
    under_review: 'Under review by the Super Admin',
    closed: 'Closed for no response',
    refused: 'Refused by the Super Admin',
    approved: 'Approved by the Super Admin',
  } as Record<string, string>,
  origin: {
    declined_closure: 'A closure the Pariwar Admin declined',
    staff_case: 'A staff case at day 90',
  } as Record<string, string>,
  role: { nominee: 'nominee', claimant: 'claimant' } as Record<string, string>,
  /** The District Admin's column on the correction queue (AC8c). */
  column: {
    heading: 'Closure for no response',
    day: 'Family reminders: day',
    ready: 'Every person was reached and 90 days have passed — you may ask the Pariwar Admin to close this claim.',
    // Code review patch (2026-10-02): an empty `roles` string (the server sent `not_reached.roles: []`) now drops
    // the parenthetical instead of rendering "still to be reached ()".
    notReached: (count: number, roles: string) => (roles === '' ? `${count} still to be reached.` : `${count} still to be reached (${roles}).`),
    requestedBy: 'requested by',
    requestNote: 'Why you are asking (required)',
    request: 'Ask the Pariwar Admin to close this claim',
    requested: 'Closure requested — the Pariwar Admin decides.',
    noteRequired: 'Write a note saying why.',
    noCorrection: {
      heading: 'No correction needed',
      help: 'Record that the claim needs no correction. It takes effect only with a passing name check recorded after it; the Pariwar Admin then approves or keeps it sent back.',
      note: 'Why no correction is needed (required)',
      submit: 'Record “no correction needed”',
      recorded: 'Recorded — staff must act until the Pariwar Admin decides.',
    },
  },
  /** The Pariwar Admin's closure decisions (key (3)) and D27. */
  strip: {
    nav: 'Closure decisions',
    heading: 'Closure decisions',
    intro: 'District Admins ask here for a claim to be closed because the family did not respond. Approving CLOSES the claim — it cannot be appealed. Declining sends it to the Super Admin.',
    empty: 'Nothing is waiting for a closure decision.',
    loading: 'Loading…',
    loadError: 'The list could not be loaded.',
    forbidden: 'Your access does not cover closure decisions in this Pariwar.',
    askedBy: 'asked by',
    recordedBy: 'recorded by',
    note: 'Their note',
    familyRunDay0: 'Family reminders began',
    approve: 'Approve the closure',
    decline: 'Decline — send to the Super Admin',
    // Code review patch (2026-10-02): ONE label, accurate for either outcome of the SAME shared textarea — the
    // dead `approveNote` key (never wired in; approve always rendered this same label regardless) is gone.
    declineNote: 'Your note (required before you decline; optional before you approve)',
    noteRequired: 'Write a note saying why you are declining.',
    shortcuts: 'Shortcuts: 1 approves, 2 declines (when the note box is not focused).',
    approved: 'Approved — the claim is closed.',
    declined: 'Declined — the claim is now with the Super Admin.',
    kind: {
      closure_request: 'Closure requested',
      no_correction_needed: '“No correction needed” recorded',
    } as Record<string, string>,
    noCorrection: {
      checkedAfter: 'A passing name check was recorded after it.',
      notChecked: 'A passing name check after the record is still needed before you can approve.',
      held: 'This claim is with the Super Admin — only the Super Admin can decide it now.',
      approve: 'Approve the claim',
      keep: 'Keep it sent back',
      keepMustAct: 'Who must act',
      keepFamily: 'The family',
      keepStaff: 'Staff',
      keepNote: 'Why (required)',
      approved: 'Approved.',
      kept: 'Kept sent back.',
    },
  },
  /** The Super Admin's held claims (keys (5), (4)). */
  escalation: {
    nav: 'Escalated claims',
    heading: 'Claims with the Super Admin',
    intro: 'While a claim is here, only the Super Admin decides it. Directions ask for a record — never a decision.',
    pickPariwar: 'Choose a Pariwar',
    pariwarId: 'Pariwar id',
    open: 'Open',
    empty: 'No claim is with the Super Admin in this Pariwar.',
    loading: 'Loading…',
    loadError: 'The list could not be loaded.',
    forbidden: 'Only a Super Admin can see these claims.',
    escalatedAt: 'escalated',
    underReviewSince: 'under review since',
    openDirections: 'directions waiting for a response',
    notes: 'Notes',
    requestNote: 'The District Admin’s request',
    pariwarNote: 'The Pariwar Admin’s decline',
    reviewNote: 'Your review note',
    marks: 'Who must act — history',
    returnMark: 'at the return',
    directions: 'Directions',
    response: 'Response',
    noResponse: 'No response yet.',
    resubmitted: 'The family has corrected the details and the claim is resubmitted — it can be approved through the full checks or refused; it cannot be closed.',
    familyPartDone: 'The family has sent the corrected details; a fresh name check is still to come.',
    nameCheck: 'Name check',
    nameCheckState: {
      passing: 'current and passing',
      never_checked: 'never checked',
      stale: 'out of date',
      does_not_match: 'recorded as not matching',
      accounts_missing: 'the two bank accounts are not both on record',
      undetermined: 'the nominee declaration in force is not yet determined',
    } as Record<string, string>,
    approvePath: {
      name_waived_251: 'Approving here waives the name check only — every other check still applies.',
      full_gate: 'Approving here runs every check, the name check included.',
    } as Record<string, string>,
    review: 'Hold under review',
    reviewNoteLabel: 'Review note (required)',
    reviewed: 'Held under review.',
    direct: {
      heading: 'Direct an admin',
      actor: 'The admin’s user id',
      // Code review patch (2026-10-02): a distinct message for the actor field's own missing-value alert.
      actorRequired: 'Say which admin you are directing.',
      role: 'Their role',
      district_admin: 'District Admin',
      pariwar_admin: 'Pariwar Admin',
      kind: 'What you ask for',
      restart_family_reminders: 'Restart the family’s reminders',
      other: 'Something else (say what)',
      text: 'The direction (required)',
      // ⭐ Story 6.27e (AC5 (b); Trustee-ratified `2026-11-27-521` C — the words RATIFIED AS PUT, byte for byte; the
      // apostrophe is the straight U+0027 of the decision log, ⛔ this file's usual U+2019: changing the words is the
      // Panel's). Shown ALWAYS under the direction box (`2026-11-29-530` VB4 (A)).
      textWarning: "The person you are sending has not seen the neighbours' answers. Do not repeat them here.",
      submit: 'Record the direction',
      recorded: 'Direction recorded.',
    },
    decide: {
      heading: 'Decide',
      decision: 'Decision',
      close: 'Close for no response',
      refuse: 'Refuse for another reason',
      approve: 'Approve despite the name',
      reason: 'Reason (required)',
      refusalCode: 'Refusal reason code (required for a refusal)',
      note: 'Note (required)',
      submit: 'Record the decision',
      decided: 'Decision recorded.',
      staffCaseNoClose: 'A staff case cannot be closed for no response.',
      reasons: {
        family_silent_after_reached: 'The family was reached and did not respond',
        claim_not_payable: 'The claim is not payable',
        name_difference_accepted: 'The name difference is accepted',
        details_verified: 'The details were verified',
        other: 'Another reason (say what in the note)',
      } as Record<string, string>,
      refusalCodes: {
        standing_not_met: 'Standing not met',
        documents_insufficient: 'Documents insufficient',
        other: 'Other',
      } as Record<string, string>,
    },
  },
  /** The named directee's inbox (D18). */
  inbox: {
    nav: 'Directions to me',
    heading: 'Directions from the Super Admin',
    intro: 'Record what you did. A response is a record — the Super Admin decides the claim.',
    empty: 'No direction is waiting for your response.',
    loading: 'Loading…',
    loadError: 'The list could not be loaded.',
    stillHeld: 'The claim is still with the Super Admin.',
    decided: 'The claim has since been decided — your response is still recorded.',
    response: 'What you did (required)',
    submit: 'Record the response',
    responded: 'Response recorded.',
  },
  /** The closure letters owed (`-274` 2, key (1)). */
  letters: {
    nav: 'Closure letters',
    heading: 'Closure letters to post',
    intro: 'For each person below the closure could not be sent by text: their number is known not to work.',
    // Story 6.44 (`2027-01-01-786` item 1) — what a FAMILY reads says "request for support", ⛔ "claim".
    mustSay: 'The letter must say: (1) the request for support was closed because the family did not respond, and (2) a new request can be filed through the helpline or the District Admin.',
    empty: 'No closure letter is owed.',
    loading: 'Loading…',
    loadError: 'The list could not be loaded.',
    closedOn: 'closed on',
    days: 'days since the closure',
    posted: 'posted',
    delivered: 'delivered',
    overdue: 'No delivery recorded within 14 days of posting.',
    notYetPosted: 'Not yet posted.',
    showAddress: 'Show the address (asks for a fresh code)',
    code: 'The code we sent you',
    postedOn: 'Posting date',
    tracking: 'Tracking number',
    record: 'Record the posted letter',
    recorded: 'Letter recorded.',
    // Code review patch (2026-10-02): the posting/delivery buttons are clickable, ⛔ silently disabled — a
    // missing field is SAID on click.
    postRequired: 'Enter the posting date and the tracking number.',
    deliveredOn: 'Delivery date',
    screenshot: 'Delivery screenshot',
    recordDelivery: 'Record the delivery',
    deliveryRecorded: 'Delivery recorded.',
    deliverRequired: 'Enter the delivery date and add the screenshot.',
    viewScreenshot: 'View the screenshot',
  },
  /** The helpline's re-file confirmation (D19, key (6)). */
  refile: {
    heading: 'A new claim needs a confirmation first',
    body: 'This death’s last claim was closed because the family did not respond. Record the caller’s confirmation that they want to file again, with a note — then file the claim.',
    note: 'The confirmation (required)',
    submit: 'Record the confirmation',
    recorded: 'Confirmation recorded — you can file the claim now.',
    // ⭐ Story 6.22f (DL7) — the member was found alive after an earlier claim: text only, ⛔ form (a District Admin's act). `heldBody` is
    // APPROVED word for word (`2026-12-25-635`).
    heldHeading: 'This claim cannot be filed yet',
    heldBody: (claimId: string) =>
      `A District Admin must let this claim through before it can be filed — the member was found alive after an earlier claim. Give them this claim id: ${claimId}.`,
  },
  /** `-273` §7 — the highlight on a Super Admin approval made without a current passing name check. */
  highlight: {
    approved_without_passing_check: 'Approved without a current passing name check',
    approved_despite_name_mismatch: 'Approved despite a name mismatch',
  } as Record<string, string>,
  errors: {
    forbidden: 'Your access does not cover this.',
    sessionExpired: 'Your session has ended — sign in again.',
    rateLimited: 'Too many tries — wait a moment.',
    saveFailed: 'This could not be saved. Try again.',
  },
};
