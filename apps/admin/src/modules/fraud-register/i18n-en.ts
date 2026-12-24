// Story 6.22d (AC11) — the fraud register page's copy. The admin app is English-only.
//
// ⚠ The microcopy gate fails the words for a money paper trail in admin code, comments and test ids: say "death claim".

import type { FraudBanStatus, FraudBanStepKind } from '@twt/contracts';

export const fraudRegisterEn = {
  nav: 'Fraud register',
  heading: 'Fraud register',
  intro:
    'Bans for financial fraud: a Pariwar Admin refers a guilty finding, a Trustee Panel member imposes or declines the ban, and only the Super Admin can lift it.',
  loading: 'Loading the fraud register…',
  noAccess: 'Your account cannot open the fraud register in this Pariwar.',
  loadError: 'The fraud register could not be loaded. Please try again.',
  // CR2-P12 — the re-read after an act failed: the page shows what it last had.
  refreshFailed: 'The list could not be refreshed, so what is shown may be out of date.',
  retry: 'Try again',

  awaiting: {
    heading: 'Awaiting referral',
    empty: 'No guilty finding is waiting to be referred.',
    status: 'Awaiting referral',
    found: (when: string, who: string) => `Found guilty on ${when} by ${who}`,
    claim: (id: string) => `Death claim ${id}`,
    refer: 'Refer for a ban',
  },

  // 6.22d-CR1-P2 — WHO a row is about: a membership of THIS Pariwar links to its member page (that page's own permission and audit
  // apply); one of another Pariwar (the origin sees every membership its ban keyed) is named by id and Pariwar, unlinked.
  member: {
    foundGuilty: 'Member found guilty:',
    ended: 'Memberships this ban ended that you can see:',
    here: (memberId: string) => `Member ${memberId}`,
    elsewhere: (memberId: string, pariwarId: string) => `Member ${memberId} (Pariwar ${pariwarId})`,
  },

  bans: {
    heading: 'Bans',
    empty: 'No ban has been referred in this Pariwar.',
    claim: (id: string) => `Death claim ${id}`,
    otherPariwar: 'This ban was made in another Pariwar. Its reasons are shown only there.',
    appealAllowed: 'Appeal allowed — awaiting the Super Admin',
    impose: 'Impose the ban',
    decline: 'Decline the ban',
    lift: 'Lift the ban',
  },

  /** The ban's status word. */
  status: {
    referred: 'Referred — awaiting the Trustee Panel',
    imposed: 'Imposed',
    declined: 'Declined',
    lifted: 'Lifted',
  } satisfies Record<FraudBanStatus, string>,

  /** Each step of the chain. */
  step: {
    referred: 'Referred',
    imposed: 'Imposed',
    imposition_declined: 'Declined',
    lifted: 'Lifted',
  } satisfies Record<FraudBanStepKind, string>,
  // `who` is absent outside the origin Pariwar (CR2-P19, `-623` Q6 A: the dates, ⛔ who acted).
  stepBy: (who: string | undefined, when: string) => (who === undefined ? `on ${when}` : `by ${who} on ${when}`),

  /** A step's reasons, in the origin Pariwar only. */
  reasonsLabel: 'Reasons',
  reasonsErased: 'The reasons were erased.',
  reasonsUnreadable: 'The reasons could not be read.',

  form: {
    reasonsLabel: 'Reasons',
    reasonsHint: 'Required, up to 4000 characters. Stored encrypted; shown only in this Pariwar.',
    referHeading: 'Refer this finding for a ban',
    imposeHeading: 'Impose the ban',
    declineHeading: 'Decline the ban',
    liftHeading: 'Lift the ban',
    immediateReasonLabel: 'Why end each membership now, by the immediate-termination route (up to 4000 characters)',
    // AC4 (`-099` Q4.2, Q4.4) — worded from EACH affected Pariwar's own dwell policy (6.22d-CR1-P5); ⛔ a hard-coded number (no
    // number when unprovisioned). One number for every affected Pariwar ⇒ the one sentence; different numbers ⇒ one line per Pariwar.
    confirmImmediate:
      'Each membership is suspended and ended in the same act. The waiting period after a suspension is still open and will not be waited for: you are using the immediate-termination route.',
    confirmImmediateWithDays: (days: number): string =>
      `Each membership is suspended and ended in the same act. The ${days}-day waiting period after a suspension is still open and will not be waited for: you are using the immediate-termination route.`,
    confirmImmediatePerPariwar:
      'Each membership is suspended and ended in the same act. The waiting period after a suspension is still open in each Pariwar listed below and will not be waited for: you are using the immediate-termination route.',
    // Every membership is already ended or already past its own waiting period: no waiting period is skipped (6.22d-CR1-P5 review).
    confirmImmediateNoneOpen:
      'No membership is inside its waiting period: each is already ended or already past it. The ban still ends them all in this one act, by the immediate-termination route.',
    waitingPeriodItem: (where: string, days: number | null): string =>
      days === null ? `${where}: no waiting period is set` : `${where}: a ${days}-day waiting period`,
    thisPariwar: 'This Pariwar',
    otherPariwar: (pariwarId: string): string => `Pariwar ${pariwarId}`,
    pastDwellIntro:
      'Already suspended, and already past the waiting period (these end without the immediate-termination route being needed):',
    pastDwellItem: (memberId: string, pariwarId: string): string => `Member ${memberId} (Pariwar ${pariwarId})`,
    send: {
      refer: 'Refer',
      impose: 'Impose the ban',
      decline: 'Decline the ban',
      lift: 'Lift the ban',
    },
    cancel: 'Cancel',
    sending: 'Sending…',
    problems: {
      reasons: 'Write the reasons for this step.',
      immediateReason: (min: number) => `Write why each membership is being ended now (at least ${min} characters).`,
      confirmImmediate: 'Tick the box to confirm you are using the immediate-termination route.',
      tooLong: (max: number) => `Keep this to ${max} characters or fewer.`,
    },
  },

  /** What a held write is, in the admin's words (the step-up panel names it). */
  held: {
    impose: 'impose the ban',
    decline: 'decline the ban',
    lift: 'lift the ban',
  },

  /** The status line after an act. */
  notice: {
    refer: 'The finding was referred for a ban.',
    // CR2-P9 — what the response says: a replay wrote nothing; an impose counts what it ENDED (it may only have listed the rest).
    replayed: 'This step had already been recorded; nothing new was written.',
    imposeCounts: (ended: number, listed: number): string =>
      ended === listed
        ? `The ban was imposed. ${ended} ${ended === 1 ? 'membership was' : 'memberships were'} ended.`
        : `The ban was imposed. ${ended} of ${listed} memberships were ended by this act; the rest had already ended.`,
    decline: 'The ban was declined.',
    lift: 'The ban was lifted. A membership it ended is not restored by the lift.',
  },

  /** The account lacks the act's key here (403 `authz.forbidden`). */
  forbiddenAct: 'Your account cannot take this step in this Pariwar.',
  /** Any refusal without its own sentence. */
  genericError: 'The step could not be recorded. Please try again.',

  /** A refusal code → a plain sentence. */
  errors: {
    'fraud_ban.finding_not_found': 'This guilty finding could not be found. The page has been refreshed.',
    'fraud_ban.ban_not_found': 'This ban could not be found. The page has been refreshed.',
    'fraud_ban.already_referred': 'This finding has already been referred. The page has been refreshed.',
    'fraud_ban.subject_has_open_ban': 'This member already has a ban that is open. The page has been refreshed.',
    'fraud_ban.already_decided': 'This ban has already been imposed or declined. The page has been refreshed.',
    'fraud_ban.not_imposed': 'Only an imposed ban can be lifted. The page has been refreshed.',
    'fraud_ban.already_lifted': 'This ban has already been lifted. The page has been refreshed.',
    'fraud_ban.actor_excluded': 'You took part in this case, so another person must take this step.',
    'fraud_ban.memberships_changed': 'A membership changed while the ban was being recorded. Nothing was saved. Please try again.',
    'fraud_ban.step_conflict': 'This step was already recorded with different details. Close the form and start again.',
    'fraud_ban.missing_reasons': 'Write the reasons for this step.',
    'fraud_ban.missing_display': 'Your account has no display name, so the step cannot be recorded. Ask the Super Admin to set one.',
    // CR2-P3 — what the server actually sends (the handlers rethrow the account's own refusal); a retry can never work.
    'admin.display_name_missing': 'Your account has no display name, so the step cannot be recorded. Ask the Super Admin to set one.',
    'fraud_ban.concurrent': 'Someone else changed this member at the same moment. Nothing was saved. Please try again.',
    // The impose route runs the moderation route's own text checks.
    'member_moderation.escalation_required': 'Both parts of the escalation test and the immediate-termination reason must be filled in, and long enough.',
    'member_moderation.escalation_restatement': 'The two parts of the escalation test must say different things.',
    'member_moderation.rationale_required': 'Write the reasons for this step.',
  } as Record<string, string>,
} as const;
