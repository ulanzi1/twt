// The English staff words about what a FAMILY sends with its review (Story 6.43). Module-local: admin chrome is ⛔ in @twt/i18n.
//
// S1–S30 are APPROVED word for word (`2026-12-30-734` item 13; S11, S12 and S14's last sentence `-738`; S28 `-735`): change one only with a new decision.
// Everything marked ⭐ OWN was written during the build and is APPROVED too (the dated line on `-734`): the same rule.

const inApp = (canSendInApp: boolean, can: string, cannot: string): string => (canSendInApp ? can : cannot);

export const appealFamilyEn = {
  // S1
  heading: 'What the family told us',
  // S2
  recorded: 'The family may write to us or send papers during its review. Opening this is recorded.',
  // S3
  open: 'Open what the family sent',
  // S4
  notAReader: 'What a family sends with its review is open only to the people who decide the review, and to those who vote on the request after it.',
  // S5
  refusedBefore: 'You refused this claim before, so you cannot open what the family may have sent with its review.',
  // S6
  switchedOff: 'This cannot be opened until appeals are switched on in this Pariwar.',
  // S7
  nothing: 'The family has not sent anything.',
  // S24
  sentOn: (date: string) => `The family sent something on ${date}.`,
  // S8
  words: { app: (date: string) => `Written in the app on ${date}`, phone: (name: string, date: string) => `Told by phone and written down by ${name} on ${date}` },
  // S9
  paper: { app: (date: string) => `Sent from the app on ${date}`, staff: (name: string, date: string) => `Taken in by ${name} on ${date}` },
  // S10
  openPaper: 'Open this paper',
  linkLasts: 'The link works for two minutes.',
  // S11, S12
  darken: {
    start: 'This paper shows a full Aadhaar number',
    draw: 'Draw a box over the first 8 digits. Leave the last 4.',
    confirm: 'Darken it for good? The first copy is deleted and cannot be brought back.',
    done: (name: string, date: string) => `An Aadhaar number on this paper was darkened by ${name} on ${date}.`,
    waiting: 'The first copy could not be deleted yet. Press again.',
    // ⭐ OWN
    loading: 'Drawing the paper…',
    page: (n: number, of: number) => `Page ${n} of ${of}`,
    before: 'Previous page',
    next: 'Next page',
    addBox: 'Add a box with the keyboard',
    keys: 'Arrow keys move a box. Shift with an arrow key changes its size.',
    box: (n: number) => `Box ${n}`,
    remove: (n: number) => `Take box ${n} away`,
    look: 'I have covered it',
    yes: 'Darken it for good',
    back: 'Go back to the boxes',
    stop: 'Stop, and change nothing',
    sending: 'Darkening…',
    again: 'Try to delete the first copy again',
    noBox: 'Draw a box first.',
    changed: 'Somebody else has just darkened this paper. This is the new picture: look at it first.',
    notDrawable: 'This paper cannot be shown as a picture here, so it cannot be darkened. Tell the Super Admin.',
    busy: 'Other papers are being drawn just now. Try again in a minute.',
    failed: 'The picture could not be loaded. Try again.',
    reload: 'Load the picture again',
    picture: (n: number) => `The paper, page ${n}`,
  },
  // S13
  unread: 'The family has sent something you have not opened. Open it, and each paper in it, before you give a final no.',
  // S14, S15, S16, S22, S23
  takeIn: {
    open: 'Take in a paper from the family',
    how: 'Take a photo or choose a file, then give the paper back. If it shows an Aadhaar number, cover the first 8 digits first. You cannot open it here afterwards unless you decide this review.',
    member: (name: string) => `Member who died: ${name}. Check with the family that this is the right person.`,
    // Each first sentence stands alone where there is nobody to name (the story's rule), with S16 after it.
    refusedFirst: 'You refused this claim before, so you cannot take this paper.',
    notYouFirst: "Only a District Admin of this member's district can take this paper.",
    givenTo: (names: string) => `It can be given to: ${names}.`,
    nobody: (canSendInApp: boolean) =>
      `No District Admin of this district can take this paper. ${inApp(
        canSendInApp,
        'The family can send it in the app, on the phone where the request was made.',
        'This request was not made in the app, so the family cannot send it there either.',
      )}`,
    // ⭐ OWN
    file: 'The photo or file',
    save: 'Save the paper',
    noFile: 'Choose a photo or a file first.',
    full: 'No more papers can be taken in for this review.',
    notReadable: 'This file could not be opened. Choose a photo or a PDF.',
    tooLarge: 'This file is too large. Choose a smaller one.',
    // The words approved for statements (Story 7.23).
    fileRefused: 'This file was refused by the safety scan. Get a fresh copy and try again.',
  },
  // S17, S18, S25, S26, S27
  phone: {
    before: 'Only the person who made the request can tell us by phone. Before you start, check that they have their phone with them: you will send it a code at the end.',
    how: 'Read this to the caller, write down what they say, and read it back to them before you save. You cannot open it again.',
    /** `superAdmin` — a Super Admin is among those named: the story's rule, the number goes "to them". */
    papers: (canSendInApp: boolean, names: string, claim: string, superAdmin: boolean) =>
      `${inApp(
        canSendInApp,
        `A paper can be sent in the app, on the phone where the request was made, or given to: ${names}.`,
        `A paper can be given to: ${names}.`,
      )} Ask the caller not to send an Aadhaar card. Pass this claim number to ${superAdmin ? 'them' : 'the District Admin'}: ${claim}.`,
    /** `null` — it is not known here whether the app can open the claim: ⛔ a guess. */
    noCode: (canSendInApp: boolean | null) =>
      `No code can be sent for this request, so nothing can be written down by phone.${
        canSendInApp === null
          ? ''
          : inApp(
              canSendInApp,
              ' The family can write in the app, on the phone where the request was made.',
              ' This request was not made in the app, so the family cannot write there either.',
            )
      }`,
    wrongCode: 'That code is not right. Nothing was saved, and the words are still here.',
    // ⭐ OWN
    open: 'The caller wants to say why, or has a paper',
    close: 'Close this',
    words: 'What the caller says',
    limit: (max: string) => `Up to ${max} characters.`,
    empty: 'Write down what the caller says first.',
    code: 'When you have read it back, send the code.',
    full: 'No more can be written down by phone for this review.',
  },
  // S19, S20, S21
  saved: 'Saved.',
  paperSaved: 'The paper is saved.',
  unsure: 'We could not tell whether this was saved. Press again: it is never saved twice.',
  finished: 'This review is finished, so nothing can be added.',
  // S28
  afterWonAppeal: 'This claim was refused before, and a review changed that.',
  seeBoth: 'See the refusal and the review',
  // S29, S30
  visit: { on: (date: string) => `An inspector visited on ${date}.`, none: 'No inspector has visited.' },
  // {names}: each with the office (the story's rule).
  office: { district_admin: 'District Admin', super_admin: 'Super Admin' },
  // ⛔ OWN and ⛔ among the 42: the sentence the bank-statement pages already show.
  noDisplayName: 'Your account has no display name. Please ask the Super Admin to add one.',
  // ⭐ OWN
  loading: 'Loading…',
  loadError: 'This could not be loaded. Try again.',
  gone: 'This paper can no longer be opened.',
  sending: 'Saving…',
  sessionExpired: 'Your session has ended. Sign in again.',
  notAllowed: 'You do not have permission to do this.',
  notAccepted: 'This was not accepted. Reload the page and try again.',
  tooMany: 'Too many requests just now. Wait a minute and try again.',
} as const;
