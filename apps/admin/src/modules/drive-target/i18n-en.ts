// English console-chrome resolver for the drive-target page: who may SEE a drive's target (Story 11b.13; words by Story 11b.18).
//
// The admin console is ENGLISH-FACING — it resolves chrome KEYS locally to English (the
// nominee-bank-masking / directory-publication / banners per-module `i18n-en.ts` precedent). Every
// `apps/admin` module carries one and EVERY one is English-only; admin copy is staff-facing and
// carries ⛔ no en/hi parity obligation.
//
// THE WORDS ARE BIGDEV'S: `2026-12-28-702` DL2, with the sentence for a lost answer changed by `2026-12-28-703` item 1.
// What they must keep saying, because it is true:
//   · ⛔ Nobody types a target in. The system calculates it (`2026-09-07-204` cl.2). ⛔ Never write that somebody "sets" it.
//   · The switches are LIVE. The app's drive list and drive page follow the members' switch; the website's drive list follows the public
//     one. ⛔ Never write that no page shows the target.
//   · Only while a drive is collecting: all three readers give the target to a `live` pool only.
//   · "A few minutes" on the website: that list is cached for up to five (`s-maxage=300`).
//   · After a lost answer the page ⛔ never says that nothing was saved: it does not know. That stays so when the NEXT try is refused.
//   · "This is now the reveal decision of record" ⛔ only while the record on the page IS the saved one.
// ⚠ The five sentences marked (review) were written by the session for the code review of 2026-12-28; BigDev has not confirmed them.

const EN: Record<string, string> = {
  // ── Page chrome ─────────────────────────────────────────────────────────────
  'driveTarget.header.title': 'Drive target: who may see it',
  'driveTarget.header.subtitle':
    "The system works out each drive's target: the number of members assigned to it, times the amount each member gives. Nobody types it in. This page decides who may see it.",

  // ── The standing notice: rendered ALWAYS, above the switches ────────────────
  'driveTarget.notice.heading': 'Hidden until it is turned on',
  'driveTarget.notice.body':
    'Members and the public do not see the target unless a Super Admin turns it on here. It is shown only while a drive is collecting.',

  // ── The switches (super_admin only) ─────────────────────────────────────────
  // ⛔ Rendered only when the SERVER answers the read. A pariwar_admin gets a 403 there and sees `reveal.notHeld` instead.
  'driveTarget.reveal.heading': 'Who may see the target',
  'driveTarget.reveal.loading': 'Checking whether you hold the reveal control…',
  'driveTarget.reveal.intro':
    'The two switches are separate. You can show the target to members without showing it to the public.',
  'driveTarget.reveal.unconfigured':
    'No decision has been recorded for this Pariwar, so the target is hidden from everyone.',
  'driveTarget.reveal.where':
    "Members see it in the app, in the list of drives and on each drive's page. The public sees it in the list of drives on the website. A change can take a few minutes to show on the website.",
  'driveTarget.reveal.notHeld':
    'Only a Super Admin can decide who may see the target, so there is nothing for you to change here.',
  'driveTarget.reveal.members': 'Members of this Pariwar may see the target',
  'driveTarget.reveal.public': 'Anyone on the internet may see the target',
  // ⭐⭐ The ONE refused combination (`2026-09-04-189` cl.3), stated in the form rather than only
  // discovered as a 422. ⚠ It is ONE-WAY: revealing to members without revealing publicly is the
  // ordinary case and is never refused.
  'driveTarget.reveal.orderHint':
    'The public can never be shown more than members are. If you want the target public, members must be able to see it too.',
  'driveTarget.reveal.orderInvalid':
    'The target cannot be public while it is hidden from members. Turn on the members switch as well, or turn off the public switch.',
  'driveTarget.reveal.rationaleLabel': 'Reason for this decision',
  'driveTarget.reveal.rationaleHint':
    'Required. Recorded permanently against your name in the audit trail. A decision about what the public can see is not recorded as a bare value change.',
  'driveTarget.reveal.submit': 'Save this decision',
  'driveTarget.reveal.submitPending': 'Saving…',
  'driveTarget.reveal.lastChangedBy': 'Last changed by',
  'driveTarget.reveal.lastRationale': 'Reason given',
  'driveTarget.reveal.updatedAt': 'Last changed',
  'driveTarget.form.rationaleRequired': 'A reason is required before you can save this change.',
  'driveTarget.form.rationaleTooLong': 'That reason is too long — keep it under 2000 characters.',
  'driveTarget.form.blockedNeedsRationale': 'Enter a reason for this change to continue.',
  // ⚠ A NON-403 failure on the read (a transient server error, a dropped connection). ⛔ NOT the ordinary 403 a Pariwar Admin gets.
  'driveTarget.reveal.loadError':
    'The reveal controls could not be loaded. This is not a permissions problem — the request to the server failed. Try again; if it keeps failing, reload the page.',
  'driveTarget.reveal.retry': 'Try again',
  'driveTarget.reveal.offline':
    'Waiting for a connection — the reveal controls will appear as soon as you are back online.',
  'driveTarget.reveal.stale':
    'These switches could not be refreshed just now, so they may be out of date. Reload before changing them.',
  'driveTarget.reveal.changedUnderEdit':
    'Someone else changed the reveal switches while you were editing. What you have chosen has been kept — reload to see theirs before saving.',

  // ── Outcome copy ────────────────────────────────────────────────────────────
  'driveTarget.result.revealSaved': 'Saved. This is now the reveal decision of record.',
  // (review) The save is confirmed, but the page has not read the current record since.
  'driveTarget.result.savedNotRead': 'Your change was saved.',
  // (review) The save is confirmed, and the record read after it is another one.
  'driveTarget.result.savedThenReplaced':
    'Your change was saved, but a newer decision has been recorded since. The newer one is shown above.',
  // ⚠ No answer, or a gateway's 502 / 503 / 504. The bank-masking page's sentence (Story 11b.24).
  'driveTarget.error.noConnection':
    'We could not reach the server, so we do not know whether your change was saved. Try again without changing anything: it will not be saved twice.',
  // (review) Said BEFORE the reason when a try is refused while an earlier one is still unsettled.
  'driveTarget.error.earlierUnknown': 'We still do not know whether your earlier save went through.',
  // (review) The two refusals below claim "not saved" in their usual words; these do not.
  'driveTarget.error.sessionExpiredEarlierUnknown':
    'Your session has expired. Copy anything you have typed, then sign in again and check what is recorded here — reloading this page will take you to the sign-in screen.',
  'driveTarget.error.displayNameMissingEarlierUnknown':
    'Your user record has no display name set, and every change to this setting is recorded against the person who made it. Ask an administrator to add a display name to your account, then try again.',
  'driveTarget.error.forbidden':
    'Your account cannot change this. Only a Super Admin can decide who may see the target.',
  'driveTarget.error.displayNameMissing':
    'Your change was not saved because your user record has no display name set. Every change to this setting is recorded against the person who made it, so a name is required before you can save. Ask an administrator to add a display name to your account, then try again.',
  // ⚠ A 409 from the `Idempotency-Key`: this same request is still being saved. ⛔ Not "someone else changed this".
  'driveTarget.error.idempotencyInProgress':
    'Your last save is still being processed. Wait a few seconds and press Save again.',
  'driveTarget.error.invalid':
    'Nothing was saved. Check that you gave a reason and that it is under 2000 characters.',
  'driveTarget.error.visibilityInvalid':
    'The target cannot be revealed to the public while it is hidden from members — that would show the public more than a member of this Pariwar. Nothing was saved.',
  'driveTarget.error.unexpected':
    'Something went wrong on the server and the change may not have been saved. Reload the page to check the current values before trying again.',
  'driveTarget.error.notYours':
    'This Pariwar is not one you have access to. That is different from lacking this particular permission — check the address, or ask an administrator to grant you access to this Pariwar.',
  'driveTarget.error.sessionExpired':
    'Your session has expired, so nothing was saved. Copy anything you have typed, then sign in again — reloading this page will take you to the sign-in screen.',
  'driveTarget.error.idempotencyKeyInvalid':
    'The request could not be identified safely, so it was refused rather than risk applying twice. Press Save again. If it keeps happening, raise it with the platform team — this is a fault in the request, not in what you typed.',
};

export function resolveEn(key: string): string {
  const copy = EN[key];
  if (copy === undefined) {
    // ⚠⛔ THE FALLBACK USED TO BE SILENT (`EN[key] ?? key`), and `t()` feeds `aria-label`s —
    // so a typo'd key became a literal accessible name announced to a screen reader as
    // *"driveTarget.reveal.heading"*, with ⛔ no console warning and ⛔ no test that would catch it
    // (code review Pass 2 / G3). The key is still returned so a missing string can ⛔ never crash
    // the console, but it is ⛔ no longer silent.
    console.warn(`[drive-target i18n] missing copy key: ${key}`);
    return key;
  }
  return copy;
}
