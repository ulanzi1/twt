// Story 14.1 — the disaster-window admin copy (staff-facing; ⛔ family-facing words — those are the Panel's ruling of 2026-12-16, Decision `-596`, roster Row 69).
// Plain words: what the window does (paces how many approved claims are committed each month) and what it is built not to do.

import {
  DISASTER_WINDOW_FORM_CAP_MAX,
  DISASTER_WINDOW_FORM_CAP_MIN,
  DISASTER_WINDOW_FORM_DURATION_MONTHS_MAX,
  DISASTER_WINDOW_FORM_DURATION_MONTHS_MIN,
  DISASTER_WINDOW_FORM_LABEL_MAX,
  DISASTER_WINDOW_FORM_LABEL_MIN,
  DISASTER_WINDOW_FORM_REASON_MAX,
  DISASTER_WINDOW_FORM_REASON_MIN,
  DISASTER_WINDOW_FORM_START_BACKDATE_MINUTES,
  DISASTER_WINDOW_FORM_START_LEAD_DAYS,
} from '@twt/contracts';

export const disasterWindowEn = {
  nav: 'Disaster window',
  title: 'Disaster window',
  intro:
    'In a mass-casualty event, a disaster window sets at most a number of approved claims to be committed into a cycle each month. ' +
    'Approved claims beyond that number stay approved and are left for a later commit — so those families’ collections open later. ' +
    'A window does not approve a claim, skip a check, or change what members are asked to give. Two different accounts must sign: ' +
    'one proposes, another confirms.',
  // The Trustee Panel ruled on 2026-12-16 (Decisions `-595`, `-596`): a capped hold (PQ0 B), first filed first served (PQ1 B), no longest
  // wait (PQ3 A). Who declares and ends (PQ4 B) is ruled but NOT built (roster Row 70) — the line says what is true until it is.
  interim:
    'The Trustee Panel has ruled that a window may hold families’ collections back to later months, that waiting families are served ' +
    'first filed, first served, and that there is no longest wait. It has also ruled that the Panel decides and records each window, ' +
    'two Pariwar Admins carry it out, and ending takes two — that is not built yet. Until it is, only a Super Admin can declare, and one ' +
    'account can end a window.',
  noAccess: 'You do not have access to disaster windows in this Pariwar.',
  loadError: 'The disaster windows could not be loaded.',
  propose: {
    heading: 'Propose a window',
    label: 'What happened (a short name)',
    cap: 'Most claims committed per month',
    months: 'For how many months',
    startsAt: 'Starts (India time; leave empty for now)',
    reason: 'Why',
    submit: 'Propose',
  },
  pending: {
    heading: 'Waiting for a second account',
    proposedBy: 'Proposed by',
    confirm: 'Confirm',
    withdraw: 'Withdraw',
    ownProposal: 'You proposed this window — a different account must confirm it.',
    stale: 'This proposal is more than 7 days old and can no longer be confirmed. Withdraw it, or propose again below — a new proposal closes this one.',
    identityUnknown: 'Checking who you are signed in as — Confirm appears once that is known.',
  },
  active: {
    heading: 'Window in force',
    headingScheduled: 'Window confirmed, not started',
    scheduled: 'Confirmed — starts',
    cap: 'At most',
    perMonth: 'approved claim(s) committed per month',
    until: 'Until',
    endsAt: 'Ends at',
    endsAtBy: { ended_early: 'Ended early at', superseded: 'Replaced by a newer window at', expired: 'Expired at' } as Record<string, string>,
    endReason: 'Why end it now',
    end: 'End this window',
  },
  history: {
    heading: 'All windows',
    empty: 'No disaster window has been proposed in this Pariwar.',
    full: (n: number) => `Showing the latest ${n} windows — older ones are not listed, and a window in force is shown only if it is among them.`,
  },
  notice: {
    propose: 'Proposed — waiting for a second account to confirm it.',
    confirm: 'Confirmed — the window is now in force (or starts at its start time).',
    withdraw: 'Withdrawn.',
    end: 'Ended.',
  } as Record<string, string>,
  // ⭐ Built from the contract's constants — a hand-typed "3–120" would lie the day a bound moves.
  problems: {
    label: `Give the event a short name (${DISASTER_WINDOW_FORM_LABEL_MIN}–${DISASTER_WINDOW_FORM_LABEL_MAX} characters).`,
    cap: `The most claims committed per month is a whole number from ${DISASTER_WINDOW_FORM_CAP_MIN} to ${DISASTER_WINDOW_FORM_CAP_MAX}.`,
    months: `The window runs a whole number of months, from ${DISASTER_WINDOW_FORM_DURATION_MONTHS_MIN} to ${DISASTER_WINDOW_FORM_DURATION_MONTHS_MAX}.`,
    startsAt: 'The start time is not a valid date and time.',
    startsPast: `The start time cannot be more than ${DISASTER_WINDOW_FORM_START_BACKDATE_MINUTES} minutes in the past.`,
    startsFar: `The start time cannot be more than ${DISASTER_WINDOW_FORM_START_LEAD_DAYS} days ahead.`,
    reason: `Say why (${DISASTER_WINDOW_FORM_REASON_MIN}–${DISASTER_WINDOW_FORM_REASON_MAX} characters).`,
    endReason: `Say why you are ending it (${DISASTER_WINDOW_FORM_REASON_MIN}–${DISASTER_WINDOW_FORM_REASON_MAX} characters).`,
  },
  status: {
    pending: 'waiting for a second account',
    stale: 'too old to confirm',
    withdrawn: 'withdrawn',
    scheduled: 'confirmed, not started',
    active: 'in force',
    ended: 'ended',
  } as Record<string, string>,
  stepUp: {
    heading: 'Step-up verification',
    prompt: 'This needs step-up verification.',
    again: 'The verification did not take effect — please verify again.',
    resend: 'After you verify, exactly what you submitted is sent again.',
    cancel: 'Cancel',
    send: 'Send verification code',
    code: 'Enter code',
    verify: 'Verify and continue',
  },
  banner: {
    label: 'Disaster windows in force',
    truncated: 'More Pariwars have a disaster window in force than are listed here.',
    error: 'Could not check whether a disaster window is in force — reload the page. Until then, assume one may be.',
    more: (n: number) => `…and ${n} more.`,
    line: (pariwar: string, cap: number, until: string) =>
      `Pariwar ${pariwar}: at most ${cap} approved claim(s) committed per month, until ${until}.`,
  },
  errors: {
    'disaster_window.same_signer': 'A different account must confirm this window.',
    'disaster_window.pending_exists': 'A proposal is already waiting for a second account — confirm or withdraw it first.',
    'disaster_window.proposal_stale': 'This proposal is more than 7 days old and can no longer be confirmed.',
    'disaster_window.not_pending': 'This proposal is no longer waiting for confirmation.',
    'disaster_window.not_active': 'Only a confirmed window can be ended.',
    'disaster_window.already_ended': 'This window’s end is already set.',
    'disaster_window.display_name_missing': 'Set your display name before signing.',
    'disaster_window.not_found': 'This window was not found in this Pariwar.',
  } as Record<string, string>,
};
