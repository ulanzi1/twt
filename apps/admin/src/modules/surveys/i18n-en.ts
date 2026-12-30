// English console-chrome resolver for the polls page (Story 10.15, Task 8; the words are Story 7.22's DL8, `2026-12-30-730`: S1 to S21).
//
// The admin console is ENGLISH-FACING — it resolves chrome KEYS locally to English. The poll's OWN bilingual copy (title, description, question, choices) is
// member-facing CONTENT, authored in the editor and validated in the domain — NOT this chrome.
//
// ── ⛔ THE WORD `quorum` DOES NOT APPEAR IN THIS FILE, AND MUST NOT (LBD-1) ───────────────────
// In this project `quorum` already names the TRUSTEE quorum (trust-deed.md:227, Deed Cl. 19) and members hold no governance vote. Nor does any string here say
// that a poll decides: a poll asks for views, and two TRUSTEES decide after it (`2026-12-27-674` S3 A). `survey-advisory-invariant` is the automated floor.

const EN: Record<string, string> = {
  // S1
  'survey.title': 'Polls',
  'survey.subtitle': 'Ask members about a choice the Trust faces. A trustee must approve every poll before members see it.',
  'survey.advisoryNotice': "A poll asks for members' views. It decides nothing. After it ends two trustees decide, and members see their decision.",
  // S18 · S15
  'survey.noAccess': 'Only the Pariwar Admin and the trustees of this Pariwar can open this page.',
  'survey.onlyTrustee': 'Only a trustee of this Pariwar can approve a poll, stop it, or decide after it.',

  'survey.new': 'New poll',
  'survey.filter.all': 'All polls',
  'survey.list.empty': 'No polls yet. Write the first one.',
  // `-740`: a filter or a later page with nothing on it.
  'survey.list.none': 'No polls to show here.',
  'survey.list.error': 'Could not load the polls. Try refreshing the page.',
  'survey.page.prev': 'Previous',
  'survey.page.next': 'Next',

  // S6 — where a poll stands
  'survey.state.draft': 'Draft',
  'survey.state.waiting': 'Waiting for a trustee',
  'survey.state.scheduled': 'Approved, opens later',
  'survey.state.open': 'Open',
  'survey.state.endedUndecided': 'Ended, not decided',
  'survey.state.decided': 'Decided',
  'survey.state.stopped': 'Stopped',
  'survey.state.discarded': 'Discarded',
  // S21 — the filter knows no decision, and one word for both ends
  'survey.state.ended': 'Ended',
  'survey.state.closed': 'Stopped or discarded',

  'survey.error.windowRequired': 'Enter both an open-from and an open-until date before saving.',
  'survey.error.thresholdInvalid': 'Votes hoped for must be a whole number of 1 or more, or left blank.',

  // S2
  'survey.type.heading': 'Type of poll',
  // `-740`: a draft with a question and no type.
  'survey.type.missing': 'Pick the type of poll first.',
  'survey.type.single_choice': 'Single choice: a member picks one',
  'survey.type.multi_choice': 'Multiple choice: a member can pick one or more',
  'survey.hint.never': 'Never about a particular member, family or claim.',
  'survey.hint.four': 'Usually up to four choices.',

  'survey.field.title': 'Title (English)',
  'survey.field.body': 'Description (English)',
  'survey.field.titleHi': 'Title (Hindi)',
  'survey.field.bodyHi': 'Description (Hindi)',
  'survey.field.validFrom': 'Open from',
  'survey.field.validUntil': 'Open until',
  'survey.field.responseThreshold': 'Votes hoped for (optional)',

  'survey.questions.heading': 'Question',
  'survey.question.text': 'Question (English)',
  'survey.question.textHi': 'Question (Hindi)',
  'survey.option.add': 'Add a choice',
  'survey.option.remove': 'Remove this choice',
  'survey.option.text': 'Choice (English)',
  'survey.option.textHi': 'Choice (Hindi)',
  // S3
  'survey.option.meaning': 'What it would mean for members and for families, in one line (English)',
  'survey.option.meaningHi': 'What it would mean for members and for families, in one line (Hindi)',
  // Only on a poll from before Story 7.22.
  'survey.question.type.free_text': 'Written answer',

  'survey.action.create': 'Save draft',
  'survey.action.save': 'Save',
  'survey.action.cancel': 'Cancel',
  'survey.action.backToList': 'Back to polls',
  'survey.action.goBack': 'Go back',
  // S4 · S5
  'survey.action.send': 'Send for approval',
  'survey.action.takeBack': 'Take back to edit',
  'survey.action.discard': 'Discard draft',
  // `-740`: asked before it; the button that confirms is "Discard draft" again.
  'survey.action.discardAsk': 'Discard this draft? It cannot be opened again.',
  'survey.waiting': 'Waiting for a trustee to approve it. To change it, take it back first.',

  // S7 · S8 · S9
  'survey.approve.check':
    'Check two things: each choice is something the Trust can really do, and nobody can be recognised in it. When only a few members vote, some may guess how others voted.',
  'survey.approve.button': 'Approve this poll',
  'survey.approve.confirm': 'Approve? Every member who has joined can vote from {from} until {until}. Nothing can be changed afterwards.',
  'survey.approve.confirmNow': 'Approve? Every member who has joined can vote from now until {until}. Nothing can be changed afterwards.',
  'survey.approve.yes': 'Yes, approve',
  'survey.sendBack.button': 'Send it back',
  'survey.sendBack.field': 'What should change? (the writer reads it)',
  'survey.sendBack.returned': 'Sent back by {name}: {note}',

  // S10
  'survey.stop.button': 'Stop this poll because of a mistake',
  'survey.stop.field': 'What was the mistake? (staff only)',
  'survey.stop.confirm': 'Stop it for good? It leaves the app, its votes do not count, and no decision follows.',
  'survey.stop.yes': 'Yes, stop it',
  'survey.stop.done': '{name}: {note}',

  // S11 · S12
  'survey.decision.heading': "The trustees' decision",
  'survey.decision.intro': 'Members will read it. It changes nothing by itself: a contribution amount, for example, is still set on its own page.',
  'survey.decision.choices': 'One of the choices',
  'survey.decision.other': 'Something else',
  'survey.decision.otherText': 'Your decision in one sentence (English)',
  'survey.decision.otherTextHi': 'Your decision in one sentence (Hindi)',
  'survey.decision.reason': 'This is not the choice with the most votes. Say why in one sentence; every member can read it, so name nobody (English)',
  'survey.decision.reasonHi': 'This is not the choice with the most votes. Say why in one sentence; every member can read it, so name nobody (Hindi)',
  'survey.decision.send': 'Send to a second trustee',
  // The members' own line (`polls` M8), so that the second trustee reads the reason as they will.
  'survey.decision.reasonHeading': 'This is not the choice with the most votes. The reason:',
  // S13 · S14
  'survey.decision.waiting': 'Waiting for a second trustee. Entered by {name} on {date}.',
  'survey.decision.approve': 'Approve this decision',
  'survey.decision.confirm': 'Approve? Members see it at once, and it cannot be changed.',
  'survey.decision.yes': 'Yes, approve',
  'survey.decision.withdraw': 'Withdraw it',
  // `-740`
  'survey.decision.withdrawn': 'The decision has been withdrawn.',
  'survey.decision.enteredByYou': 'Another trustee must approve this. You cannot approve what you entered yourself.',
  'survey.decision.done': 'Entered by {name}, approved by {other}, {date}',

  // S16 — refusals
  'survey.refused.outOfDate': 'This poll has changed since you opened it. Look at it again.',
  'survey.refused.ownPoll': 'A trustee who did not write this poll must approve it.',
  'survey.refused.endPassed': 'The end date has passed. Send it back so that the writer can set a new one.',
  'survey.refused.endPassedWriter': 'The end date has passed. Set a new one before you send it.',
  'survey.refused.notEnded': 'This poll has not ended yet.',
  'survey.refused.decisionExists': 'There is already a decision on this poll.',
  'survey.refused.decisionWaiting': 'A decision is waiting. Withdraw it first.',
  'survey.refused.decided': 'This poll has been decided. It can no longer be stopped.',
  'survey.refused.firstTrusteeLeft': 'The person who entered this is no longer a trustee of this Pariwar. Withdraw it and enter it again.',
  'survey.refused.reasonRequired': 'Say why, in English and in Hindi: this is not the choice with the most votes.',
  'survey.refused.reasonNotOwed': 'No reason is needed for this decision. Look at the result again.',
  // S21
  'survey.refused.window': 'The end must be after the start.',
  'survey.refused.bilingual': 'Fill in the title and the description in English and in Hindi first.',
  'survey.refused.questionnaire':
    'The question and every choice need text in English and in Hindi, and every choice a line saying what it would mean. A poll has 2 to 10 choices.',
  // Added during the build, approved by BigDev (`-730`, fourth dated line): the answer to a press was lost, and the page has read the poll again.
  'survey.refused.noConnection': 'We could not reach the server, so we do not know whether this was saved. Look at the poll again before you try once more.',

  // S17
  'survey.line.label': 'Polls',
  'survey.line.approve': "{name}: a poll is waiting for a trustee's approval.",
  'survey.line.decide': '{name}: a poll has ended. Two trustees must decide.',
  'survey.line.approve_decision': '{name}: a decision on a poll is waiting for your approval.',
  'survey.line.link': 'Open the polls page',
  'survey.line.error': 'We could not check the polls. Reload the page.',

  'survey.results.heading': 'Results',
  'survey.results.loading': 'Loading results…',
  'survey.results.error': 'Could not load the results. Try refreshing the page.',
  'survey.results.noResponses': 'Nobody has voted yet.',
  'survey.results.answeredCount': 'votes',
  // ⭐ LBD-3 in the UI: "we cannot tell you who chose what" is a DESIGN PROPERTY, not a missing feature.
  'survey.results.aggregateNote': 'These are counts of votes. No screen shows how a particular member voted.',
  // The written answers of a poll from before Story 7.22.
  'survey.results.showFreeText': 'Show written answers',
  'survey.results.hideFreeText': 'Hide written answers',
  'survey.results.freeTextEmpty': 'No written answers to this question yet.',
  'survey.results.anonymityNote':
    'Written answers are shown without any indication of who wrote them, and they are listed in no fixed order. There is no way to see how a particular member answered — this surface cannot show that, by design.',
  'survey.results.exportNote': 'Written answers cannot be exported.',

  // S20
  'survey.hint.bilingual': 'Everything members read must be in English and in Hindi before you can send the poll.',
  'survey.hint.author': 'A trustee who did not write this poll must approve it.',
  'survey.hint.frozen': 'This poll is approved. Nothing in it can be changed, not even its dates.',
  'survey.hint.terminal': 'This poll was stopped or discarded. It cannot be opened again. To ask again, write a new one.',
  'survey.hint.responseThreshold': 'This only shows how many took part. The poll opens and ends the same way whether or not this number is reached.',
  'survey.hint.oneResponse': 'Each member votes once. A vote cannot be changed.',
};

export function resolveEn(key: string, values: Readonly<Record<string, string | number>> = {}): string {
  // ⚠ A function as the replacement: a name and a note are text people typed, and `$&` in a replacement STRING would be read as a pattern.
  return (EN[key] ?? key).replace(/\{(\w+)\}/g, (whole, name: string) => (name in values ? String(values[name]) : whole));
}
