// Story 6.22c — the staff words for a nominee who may have taken part in a fraud, and for payment on proof of succession.
//
// ⭐ The HINDI is what the operator READS OUT, and is APPROVED word for word (`2026-12-25-648` dated lines; `2026-12-26-651`). ⛔ Edit it, ⛔ translate
// it. The screens are English, as the rest of the admin app is.
// ⛔ Say on any call WHY the other nominee is paid (H2a), ⛔ who told us.

import type { NomineeFindingLine, NomineeFindingWaitReason, NomineeInvestigationStep, NomineeReviewState, NomineeWorkKind, SuccessionPersonView } from '@twt/contracts';

const DECIDER: Record<'district_admin' | 'super_admin', string> = { district_admin: 'A District Admin', super_admin: 'The Super Admin' };

export const nomineeFindingEn = {
  nav: 'Nominees and fraud',
  heading: 'Doubts about a nominee',
  show: 'Show',
  hide: 'Hide',
  audited: 'Opening this is recorded in the audit trail.',
  loading: 'Loading…',
  loadError: 'This could not be loaded just now. Try again.',
  forbidden: 'You do not have access to this.',
  refreshError: 'This could not be refreshed. What you see is how it stood when it was last loaded.',
  unreadable: 'Could not be read',
  anonymized: 'Removed at this person’s request',
  withheld: 'A note is on file. It is shown only to the people who decide.',
  note: 'Note',

  // ── The approval waits (copy 1–5b), the same words on every approval surface ──
  wait: {
    nominee_investigation_open: (w: { waitsOn: 'district_admin' | 'super_admin' | null }) =>
      `Waiting — staff are looking into whether a nominee took part in a fraud. ${DECIDER[w.waitsOn ?? 'district_admin']} must decide.`,
    nominee_person_unconfirmed: () => 'Waiting — a District Admin or the Super Admin must say whether this nominee is the person found to have taken part.',
    nominee_review_period: (w: { endsOn: string | null }) =>
      w.endsOn === null ? 'Waiting — the nominee has not been told yet.' : `Waiting — the nominee may ask for a review until ${w.endsOn}.`,
    nominee_review_undecided: () => 'Waiting — a Trustee Panel member must decide the review.',
    relatives_disagree: () => 'More than one relative has come forward. They must agree, or bring a court’s paper.',
  } satisfies Record<NomineeFindingWaitReason, (w: { waitsOn: 'district_admin' | 'super_admin' | null; endsOn: string | null }) => string>,
  recheckRequired: 'A nominee was found to have taken part. The District Admin must check both accounts again first.',

  // ── The final-vote line (copy 9a–9c) ──
  finalVote: {
    none: null,
    other_nominee_paid: 'One nominee was found to have taken part in a fraud. The other nominee receives the whole amount.',
    // The first sentence of the approved line, alone: two nominees are being paid, so the second sentence is ⛔ true.
    found_two_paid: 'One nominee was found to have taken part in a fraud.',
    // NEW with the code review of 2026-12-26; approved by BigDev the same day (`2026-12-25-648` dated line).
    not_settled: 'A nominee was found to have taken part in a fraud. Who is to be paid is not settled yet.',
    nobody_left: 'No nominee is left who can be paid.',
    successor_paid: 'A trustee agreed to pay a person who proved succession.',
    unavailable: 'Whether a nominee was found to have taken part could not be read just now. Reload before approving.',
  } satisfies Record<NomineeFindingLine, string | null>,

  // ── The name check (copy 7, 8) ──
  nameCheck: {
    onlyNominee: (name: string) => `Only ${name} is to be paid. Both accounts must be in this person’s name.`,
    onlyNomineeUnreadable: 'Only the nominee who is left is to be paid. Both accounts must be in this person’s name.',
    successor: 'Both accounts must be in the name of the person the trustee agreed to pay.',
    successorName: 'The person to pay',
    tick: 'Neither account is in the name of the person found to have taken part',
    tickNeeded: 'Say whether either account is in the name of the person found to have taken part. If one is, choose “Does not match” for it.',
  },
  recheckBadge: 'Check both accounts again — a nominee was found to have taken part',

  // ── Who is to be paid now ──
  standing: {
    heading: 'Who is to be paid now',
    declared: (rank: number) => `Nominee ${rank}`,
    found: 'Found to have taken part. Receives nothing from this claim.',
    tellApart: 'Staff must still say whether this is the person found to have taken part. Nobody is paid until they do.',
    whole: 'Receives the whole amount.',
    declaredShare: 'Receives the share the member declared.',
    nobody: 'No nominee is left who can be paid.',
    undetermined: 'The nominees in place at the death have not been determined yet.',
  },

  // ── The same block on a REFUSED claim (Story 6.45; S1–S5 approved by BigDev, `2026-12-31-748`): ⛔ promise that a text goes out ──
  onRefused: {
    tellApart: 'Staff must still say whether this is the person found to have taken part. This claim stays refused either way.',
    differentPersonDone: 'Recorded: a different person. This claim stays refused.',
    answerIntro: 'Your answer counts on every claim for this death, also a later one.',
    nobodyPaid: 'This claim is refused, so nobody is paid on it.',
    claimCommitted: 'The payment for this death was already approved on another claim, so this can no longer be recorded.',
  },

  step: {
    raised: 'Doubt raised',
    found_took_part: 'Found: took part in the fraud',
    found_not_took_part: 'Found: did not take part',
    version_same_person: 'Another entry is the same person',
    version_different_person: 'Another entry is a different person',
    nominee_told: 'The nominee was told',
    nominee_not_reached: 'The nominee could not be reached on three days',
    review_asked: 'The nominee asked for a review',
    review_upheld: 'Review: the finding stays',
    review_set_aside: 'Review: the finding was removed',
  } satisfies Record<NomineeInvestigationStep, string>,
  callDates: 'Days called',

  investigation: {
    outcome: { open: 'Being looked into', took_part: 'Found to have taken part', not_took_part: 'Found not to have taken part' },
    setAside: 'The finding was removed on review',
    otherClaim: 'Raised on another claim for this death. It counts here too.',
    waitsOn: (who: 'district_admin' | 'super_admin') => `${DECIDER[who]} must decide.`,
    youRaisedIt: 'You raised this doubt, so somebody else must decide it.',
    toldReason: 'What the nominee is told',
    samePerson: 'also entered as',
    none: 'No doubt about a nominee has been raised.',
  },
  review: {
    not_told: 'Not told yet. The 15 days have not started.',
    may_ask: (endsOn: string) => `May ask for a review until ${endsOn}.`,
    asked: 'Asked for a review. A Trustee Panel member must decide it.',
    upheld: 'The review is over. The finding stays.',
    set_aside: 'The review is over. The finding was removed.',
    days_over: 'The 15 days are over. No review was asked for.',
  } satisfies Record<Exclude<NomineeReviewState, 'may_ask'>, string> & { may_ask: (endsOn: string) => string },

  // ── The acts ──
  form: {
    noteLabel: 'Your note',
    noteHelp: 'What you know and how you know it. Only the people who decide can read it.',
    optionalNoteLabel: 'Note (optional)',
    incomplete: 'Fill in every field before you go on.',
    sending: 'Saving…',
    unknown: 'We could not tell whether this was saved. Check before you do anything else. It will not be saved twice.',
    check: 'Check now',
    tooMany: 'Too many tries. Wait a minute, then try again.',
    notSaved: 'This was not saved. Check what you entered and try again.',
    sessionExpired: 'Your session has ended. Sign in again, then retry.',
    displayNameMissing: 'Your account has no display name configured — contact an administrator.',
  },
  raise: {
    legend: (name: string) => `Raise a doubt about ${name}`,
    intro: 'The claim will wait until a different person decides. Nothing is taken from the nominee yet.',
    submit: 'Raise the doubt',
    done: 'The doubt is recorded. The claim now waits for a decision.',
  },
  finding: {
    legend: 'Decide this doubt',
    intro: 'If the nominee took part, they receive nothing from this claim, and they may ask once for a review.',
    outcomeLabel: 'What did you find?',
    outcomes: { took_part: 'Took part in the fraud', not_took_part: 'Did not take part' },
    toldLabel: 'The reason the nominee will hear (in Hindi)',
    toldHelp: 'One or two sentences. The helpline reads them out word for word. Do not say who told us, and do not name another person.',
    submit: 'Record what you found',
    done: { took_part: 'Recorded. The helpline will now tell the nominee.', not_took_part: 'Recorded. This doubt no longer holds the claim.' },
  },
  answer: {
    legend: (name: string) => `Is ${name} the person found to have taken part?`,
    label: 'Your answer',
    answers: { same_person: 'Yes, the same person', different_person: 'No, a different person' },
    submit: 'Record your answer',
    done: { same_person: 'Recorded. This entry receives nothing either.', different_person: 'Recorded. This person can be paid.' },
  },
  told: {
    legend: 'Record this call',
    submit: 'I read this out to the person',
    done: 'Recorded. The person may ask for a review for 15 days.',
  },
  notReached: {
    legend: 'Three calls, nobody reached',
    intro: 'Use this only after calls on three different days did not reach the person. The third call must be today.',
    dates: ['First day', 'Second day', 'Third day (today)'],
    submit: 'Record three failed calls',
    done: 'Recorded. The 15 days start today.',
  },
  reviewAsked: { legend: 'The person asks for a review', submit: 'Record that they asked for a review', done: 'Recorded. A Trustee Panel member will decide.' },
  reviewDecision: {
    legend: (name: string) => `Decide the review ${name} asked for`,
    intro: 'Read the doubt and the finding above. There is one review only.',
    label: 'Your decision',
    decisions: { upheld: 'The finding stays', set_aside: 'Remove the finding. This person is a nominee again.' },
    submit: 'Record your decision',
    done: { upheld: 'Recorded. The finding stays.', set_aside: 'Recorded. The person is a nominee again, and both accounts must be checked again.' },
  },
  againApprove: (n: number) => (n === 1 ? 'A claim that had passed the final vote must be approved again.' : `${n} claims that had passed the final vote must be approved again.`),

  refusal: {
    claim_not_found: 'This claim is no longer on record. Reload the page.',
    investigation_not_found: 'This doubt is no longer on record. Reload the page.',
    missing_note: 'Write a note before you go on.',
    missing_told_reason: 'Write the reason the nominee will hear.',
    not_trustee: 'Only a Trustee Panel member of this Pariwar can do this.',
    finder_is_raiser: 'You raised this doubt, so somebody else must decide it.',
    answerer_is_raiser: 'You raised this doubt, so somebody else must answer.',
    reviewer_had_a_part: 'You had a part in this finding, so another trustee must decide the review.',
    step_conflict: 'This was already used for something else. Reload the page and start again.',
    step_superseded: 'Something newer has been recorded since. Reload the page.',
    claim_committed: 'This claim’s drive has already been opened, so this can no longer be recorded here.',
    claim_not_open: 'This claim is not open, so this cannot be recorded.',
    claim_not_in_window: 'This claim is not at a stage where this can be recorded.',
    not_determined: 'The nominees in place at the death have not been determined yet. That comes first.',
    not_a_standing_nominee: 'This person is not a nominee in place on this claim.',
    person_unconfirmed: 'First, staff must say whether this is the person found to have taken part.',
    already_raised: 'A doubt about this person is already open.',
    already_found: 'This person was already found to have taken part.',
    already_decided: 'Somebody has already decided this doubt. Reload the page.',
    not_found_took_part: 'This person was not found to have taken part, so there is nothing to record.',
    nothing_to_answer: 'There is nothing left to answer here. Reload the page.',
    already_told: 'It is already recorded that this person was told. Reload the page.',
    not_told_yet: 'Record first that this person was told.',
    review_days_over: 'The 15 days are over, so a review can no longer be asked for.',
    review_already_asked: 'This person has already asked for their one review.',
    review_not_asked: 'This person has not asked for a review.',
    review_already_decided: 'This review has already been decided. Reload the page.',
    missing_display: 'Your account has no display name configured — contact an administrator.',
    nominee_already_raised_twice: 'A doubt about this person has already been raised twice for this death. It cannot be raised again.',
    failed_calls_invalid: 'Give three different days. The last one must be today.',
    concurrent: 'The claim changed while you were saving. Reload the page and try again.',
  } as Record<string, string>,

  // ── The work-list ──
  work: {
    intro: 'What is waiting for you about a nominee and a fraud, or about paying a person who proves succession.',
    empty: 'Nothing is waiting for you.',
    truncated: 'There is more waiting than this list can show. Finish some of these first.',
    since: 'waiting since',
    claim: 'Claim',
    openConsole: 'Open the claim',
    notYours: 'You had a part in this, so somebody else must do it.',
    kinds: {
      decide: 'Decide whether a nominee took part in a fraud',
      identify: 'Say whether another entry is the person found',
      tell: 'Call the nominee and tell them what was found',
      review: 'Decide a nominee’s review',
      find_successor: 'No nominee is left: record a person who proves succession',
      authorise: 'Decide whether to pay a person who proves succession',
      // The approved final-vote words, reused: the row where the yes can still be taken back.
      authorised: 'A trustee agreed to pay a person who proved succession.',
    } satisfies Record<NomineeWorkKind, string>,
  },
  helpline: { heading: 'Nominees and fraud', intro: 'Raise a doubt about a nominee, record the calls, or record a person who proves succession.', needMember: 'Select the member and confirm the read-back first.', none: 'No claim names this member.' },

  // ── Proof of succession ──
  succession: {
    heading: 'A person who proves succession',
    none: 'Nobody has been recorded.',
    recordLegend: 'Record a person who proves succession',
    recordIntro: 'Only when no nominee is left who can be paid.',
    name: 'Full name, in English letters',
    mobile: 'Mobile number',
    address: 'Postal address',
    relationship: 'Relationship to the member',
    relationshipPick: 'Select…',
    notFoundTick: 'I have checked that this is not a person found to have taken part',
    submit: 'Record this person',
    done: 'The person is recorded. Add their papers next.',
    status: {
      recorded: 'Recorded. A trustee has not decided yet.',
      authorised: 'A trustee agreed to pay this person.',
      declined: 'Not agreed for now. They may bring more papers and ask again.',
      withdrawn: 'The agreement was taken back.',
      void: 'The nominees changed after the trustee agreed, so that agreement no longer counts.',
    } satisfies Record<SuccessionPersonView['status'], string>,
    papers: 'Papers',
    noPapers: 'No papers yet.',
    paper: (n: number, on: string) => `Paper ${n}, added ${on}`,
    getPaper: (n: number) => `Get paper ${n}`,
    openPaper: (n: number) => `Open paper ${n} (the link works for two minutes)`,
    paperError: 'This paper could not be opened just now. Try again.',
    addPaper: 'Add a paper (photo or PDF)',
    upload: 'Add this paper',
    uploading: 'Adding…',
    uploaded: 'The paper is added.',
    disagree: 'More than one relative has come forward. They must agree, or bring a court’s paper.',
    givesWay: {
      legend: 'This person no longer asks to be paid',
      to: 'Who is to be paid instead?',
      basis: 'Why?',
      bases: { agrees: 'They agree that the other person is paid', court_paper: 'A court’s paper decides it' },
      submit: 'Record this',
      done: 'Recorded.',
      line: (basis: 'agrees' | 'court_paper') => (basis === 'agrees' ? 'Agreed that another person is paid.' : 'A court’s paper decided that another person is paid.'),
    },
    youHadAPart: 'You had a part in the finding or its review, so another trustee must decide.',
    authorise: { legend: 'Agree to pay this person', submit: 'Agree to pay', done: 'Recorded. Both accounts must now be in this person’s name.' },
    decline: {
      legend: 'Do not agree for now',
      missing: 'What was missing or unclear (in Hindi)',
      missingHelp: 'One sentence. The helpline reads it out word for word. Your own note is never shown to the helpline.',
      submit: 'Do not agree for now',
      done: 'Recorded. The helpline will tell the person what was missing.',
    },
    withdraw: { legend: 'Take the agreement back', submit: 'Take the agreement back', done: 'Recorded. The agreement no longer counts.' },
    toldMissing: 'What the person is told',
    refusal: {
      claim_not_found: 'This claim is no longer on record. Reload the page.',
      person_not_found: 'This person is no longer on record. Reload the page.',
      missing_note: 'Write a note before you go on.',
      missing_told_missing: 'Write the sentence the person will hear.',
      not_confirmed: 'Confirm that this is not a person found to have taken part. If it is, they cannot be recorded.',
      not_trustee: 'Only a Trustee Panel member of this Pariwar can do this.',
      trustee_had_a_part: 'You had a part in the finding or its review, so another trustee must decide.',
      honest_nominee_stands: 'A nominee is still in place, so nobody else can be paid.',
      review_running: 'The nominee’s review is not over yet. Wait until it is.',
      relatives_disagree: 'More than one relative has come forward. They must agree, or bring a court’s paper.',
      no_proof: 'Add at least one paper first.',
      missing_display: 'Your account has no display name configured — contact an administrator.',
      id_conflict: 'This was already used for something else. Reload the page and start again.',
      claim_committed: 'This claim’s drive has already been opened, so this can no longer be recorded here.',
      claim_not_in_window: 'This claim is not at a stage where this can be recorded.',
      not_determined: 'The nominees in place at the death have not been determined yet. That comes first.',
      person_unconfirmed: 'First, staff must say whether a nominee is the person found to have taken part.',
      no_finding: 'No nominee was found to have taken part, so a person cannot be recorded this way.',
      investigation_open: 'A doubt about a nominee is still being looked into. Wait until it is decided.',
      review_undecided: 'The nominee’s review is not decided yet. Wait until it is.',
      already_authorised: 'A trustee has already agreed to pay this person. Reload the page.',
      another_authorised: 'A trustee has already agreed to pay another person on this claim.',
      already_declined: 'A trustee has already decided about this person. Reload the page.',
      already_withdrawn: 'This agreement was already taken back. Reload the page.',
      authorisation_void: 'The nominees changed after the trustee agreed, so that agreement no longer counts.',
      not_authorised: 'No trustee has agreed to pay this person, so there is nothing to take back.',
      not_waiting: 'This person is no longer waiting for a decision. Reload the page.',
      already_gave_way: 'It is already recorded that this person no longer asks to be paid.',
      paper_unavailable: 'This paper can no longer be opened.',
      paper_not_found: 'This paper is no longer on record. Reload the page.',
      concurrent: 'The claim changed while you were saving. Reload the page and try again.',
      too_large: 'This file is too large.',
      unsupported_media_type: 'Add a photo (JPEG or PNG) or a PDF.',
      file_refused: 'This file was refused by the safety scan. Get a fresh copy and try again.',
      no_file: 'Choose a file first.',
      empty: 'This file is empty.',
    } as Record<string, string>,
  },
  contact: {
    authorisedPerson: 'The person the trustee agreed to pay (their details are copied from that record)',
    refusal: {
      no_authorised_person: 'No trustee has agreed to pay a person on this claim.',
      authorised_person_unreadable: 'This person’s details can no longer be read.',
    } as Record<string, string>,
  },
  calls: {
    readOut: 'Read this out',
    heading: 'What to say on the call',
    beforeNote: 'If it is anybody else, say only this and nothing about the claim. It counts as a failed call.',
    number: 'Number to call',
    ifAsked: 'If they ask why',
    toOther: 'Call the other nominee',
    noReason: 'The reason could not be read. Do not make this call. Tell the District Admin.',
  },
} as const;

/** What the operator SAYS. `{…}` of the approved lines are arguments; `/` stays, for the operator's own form. */
export const nomineeCallsHi = {
  /** A name that could ⛔ be read is a BLANK for the operator to fill, in Hindi — ⛔ the screen's English "could not be read" in a sentence said aloud. */
  blank: { name: '(नाम)', member: '(सदस्य का नाम)' },
  before: (name: string) => `नमस्ते। मैं (अपने ट्रस्ट का नाम) की हेल्पलाइन से बोल रहा/रही हूँ। क्या मेरी बात ${name} जी से हो रही है?`,
  wrongPerson: 'कोई बात नहीं, मैं बाद में फ़ोन करूँगा/करूँगी।',
  h1: (member: string, reason: string, date: string) =>
    `मैं स्वर्गीय ${member} जी के दावे के बारे में बात कर रहा/रही हूँ। इस दावे की जाँच हुई है। हमारे अधिकारियों ने तय किया है कि इस दावे में हुई धोखाधड़ी में आप शामिल थे। जाँच में यह पाया गया है: ${reason} इसलिए इस दावे की राशि आपको नहीं मिलेगी। अगर आप इससे सहमत नहीं हैं, तो आप एक बार इसकी समीक्षा माँग सकते हैं। एक ट्रस्टी, जो इस जाँच में शामिल नहीं थे, इसे दोबारा देखेंगे। इसके लिए आपको ${date} तक इसी हेल्पलाइन पर बताना होगा। आप चाहें तो अभी भी बता सकते हैं।`,
  /** ⭐ `approved` — the claim is already approved or settled: the last sentence is then ⛔ true and is ⛔ read (`-648`, dated line 2026-12-26). */
  h2: (member: string, approved = false) =>
    `मैं स्वर्गीय ${member} जी के दावे के बारे में बात कर रहा/रही हूँ। अब इस दावे की पूरी राशि आपको दी जानी है। इसके लिए दोनों बैंक खाते आपके ही नाम के होने चाहिए, इसमें हम आपकी मदद करेंगे।${approved ? '' : ' दावा अभी मंज़ूर नहीं हुआ है, उसके बाकी चरण पूरे होने हैं।'}`,
  h2a: 'इसका कारण हम नहीं बता सकते।',
  h3: 'आपने समीक्षा माँगी थी। एक ट्रस्टी ने इसे दोबारा देखा है। निर्णय वही रहेगा: इस दावे की राशि आपको नहीं मिलेगी। इसकी अब और समीक्षा नहीं होगी।',
  h4: 'आपने समीक्षा माँगी थी। एक ट्रस्टी ने इसे दोबारा देखा है और पहले का निर्णय हटा दिया है। आप फिर से इस दावे के नॉमिनी हैं। ज़रूरत होने पर आपको नया कोड भेजा जाएगा। आपको जो परेशानी हुई, उसका हमें खेद है।',
  h5: (member: string, missing: string) =>
    `स्वर्गीय ${member} जी के दावे के लिए आपने जो काग़ज़ दिए थे, उन्हें एक ट्रस्टी ने देखा है। इन काग़ज़ों पर अभी मंज़ूरी नहीं मिली है। इसकी वजह यह है: ${missing} आप और काग़ज़ देकर दोबारा कह सकते हैं।`,
  h6: (member: string, approved = false) =>
    `स्वर्गीय ${member} जी के दावे के लिए एक ट्रस्टी ने आपको भुगतान की मंज़ूरी दी है। दोनों बैंक खाते आपके ही नाम के होने चाहिए।${approved ? '' : ' दावे के बाकी चरण अभी पूरे होने हैं, और तब तक यह मंज़ूरी वापस भी ली जा सकती है।'}`,
  h7: 'इस दावे के लिए एक से ज़्यादा रिश्तेदारों ने हमसे कहा है। राशि एक ही व्यक्ति को दी जा सकती है। जब तक आप सब सहमत नहीं होते, या अदालत का काग़ज़ नहीं आता, तब तक यह दावा रुका रहेगा।',
  h8: 'आपको भुगतान की जो मंज़ूरी दी गई थी, वह वापस ले ली गई है। आप और काग़ज़ देकर दोबारा कह सकते हैं।',
} as const;
