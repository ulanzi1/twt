// Story 14.1 — the disaster-window admin copy (staff-facing; ⛔ family-facing words — those are the Panel's ruling of 2026-12-16, Decision `-596`, roster Row 69).
// Plain words: what the window does (paces how many approved claims are committed each month) and what it is built not to do.

import {
  DISASTER_DECISION_FORM_PERIOD_LEAD_DAYS,
  DISASTER_DECISION_FORM_PERIOD_MONTHS_MAX,
  DISASTER_DECISION_FORM_REF_MAX,
  DISASTER_DECISION_FORM_REF_MIN,
  DISASTER_DECISION_FORM_REVOKE_REASON_MAX,
  DISASTER_DECISION_FORM_REVOKE_REASON_MIN,
  DISASTER_DECISION_FORM_SUMMARY_MAX,
  DISASTER_DECISION_FORM_SUMMARY_MIN,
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

import type { DisasterAct } from '../../api/hooks.js';

export const disasterWindowEn = {
  nav: 'Disaster window',
  title: 'Disaster window',
  intro:
    'In a mass-casualty event, a disaster window sets at most a number of approved claims to be committed into a cycle each month. ' +
    'Approved claims beyond that number stay approved and are left for a later commit — so those families’ collections open later. ' +
    'A window does not approve a claim, skip a check, or change what members are asked to give.',
  // The Trustee Panel ruled on 2026-12-16 (Decisions `-595`, `-596`, `-597`): a capped hold (PQ0 B), first filed first served (PQ1 B), no
  // longest wait (PQ3 A), and who declares and ends (PQ4 B) — built by Story 14.1a (the author's build decisions, `-598`).
  interim:
    'The Trustee Panel has ruled that a window may hold families’ collections back to later months, that waiting families are served ' +
    'first filed, first served, and that there is no longest wait. Every window rests on a decision the Trustee Panel records here — one ' +
    'trustee records it, another confirms it. Two different Pariwar Admin accounts then carry it out: one proposes the window, another ' +
    'confirms it. Ending a window early also takes two different Pariwar Admin accounts.',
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
    decision: 'The Trustee Panel decision it rests on',
    decisionOption: (ref: string, cap: number, until: string) => `${ref} — at most ${cap} families a month, until ${until}`,
    ownDecisionsOnly:
      'The decisions in force were recorded or confirmed by this account, so it cannot also sign a window on them — a different Pariwar ' +
      'Admin account must propose the window.',
    noDecision:
      'No Trustee Panel decision is in force for a new window. The Trustee Panel records one on this page — one trustee records it, ' +
      'another confirms it — and then it can be picked here. Each decision can carry one window.',
  },
  pending: {
    heading: 'Waiting for a second account',
    proposedBy: 'Proposed by',
    confirm: 'Confirm',
    withdraw: 'Withdraw',
    ownProposal: 'You proposed this window — a different account must confirm it.',
    restsOnMine: 'This window rests on a decision this account recorded or confirmed, so a different Pariwar Admin account must confirm it.',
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
    proposeEnd: 'Propose to end this window',
    endHint: 'Ending takes two different Pariwar Admin accounts: you propose it, another account confirms it. Until then the window stays in force.',
    endProposedBy: (who: string, reason: string) => `Ending proposed by ${who}: “${reason}”. The window stays in force until a different account confirms.`,
    endStale: 'This proposal to end is more than 7 days old and can no longer be confirmed. Withdraw it, or propose the end again.',
    ownEndProposal: 'You proposed ending this window — a different account must confirm it.',
    confirmEnd: 'Confirm the end',
    withdrawEnd: 'Withdraw the proposal to end',
    endedBy: (proposer: string, confirmer: string) => `Ended by two accounts: proposed by ${proposer}, confirmed by ${confirmer}.`,
  },
  decisions: {
    heading: 'Trustee Panel decisions',
    intro:
      'A window rests on a decision the Trustee Panel records here: one trustee records it, a different trustee confirms it, and only ' +
      'then is it in force. Pariwar Admins can read these; only Trustee Panel accounts can record, confirm, withdraw or revoke them.',
    empty: 'No Trustee Panel decision has been recorded in this Pariwar.',
    loadError: 'The Trustee Panel decisions could not be loaded.',
    line: (ref: string, status: string, cap: number, from: string, until: string) =>
      `${ref} — ${status} · at most ${cap} families a month · from ${from} until ${until}`,
    recordedBy: 'Recorded by',
    confirmedBy: 'confirmed by',
    confirm: 'Confirm this decision',
    withdraw: 'Withdraw',
    ownDecision: 'You recorded this decision — a different trustee must confirm it.',
    revoke: 'Revoke this decision',
    revokeReason: 'Why revoke it',
    revokeHint: 'Revoking stops new windows resting on it. A window already in force is ended by two Pariwar Admin accounts.',
    status: {
      pending: 'waiting for a second trustee',
      stale: 'too old to confirm',
      withdrawn: 'withdrawn',
      revoked: 'revoked',
      scheduled: 'confirmed, not yet in force',
      live: 'in force',
      expired: 'past its dates',
    } as Record<string, string>,
  },
  record: {
    heading: 'For the Trustee Panel: record a decision',
    ref: 'The Panel’s own reference (its minute or resolution number)',
    cap: 'Most families a month a window may open',
    from: 'In force from (India time)',
    until: 'In force until (India time)',
    summary: 'What the Panel decided',
    submit: 'Record the decision',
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
    propose_end: 'Ending proposed — waiting for a different account to confirm it. The window stays in force until then.',
    confirm_end: 'Ended — two accounts signed.',
    withdraw_end: 'The proposal to end was withdrawn. The window stays in force.',
    record_decision: 'Decision recorded — waiting for a different trustee to confirm it.',
    confirm_decision: 'Decision confirmed — it is in force within its dates.',
    withdraw_decision: 'Decision withdrawn.',
    revoke_decision: 'Decision revoked — no new window can rest on it.',
    // ⭐ COMPLETE by construction: a new act kind without its words is a compile error, ⛔ an empty announcement.
  } satisfies Record<DisasterAct['kind'], string>,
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
    decision: 'Pick the Trustee Panel decision this window rests on.',
    ref: `Give the Panel’s reference (${DISASTER_DECISION_FORM_REF_MIN}–${DISASTER_DECISION_FORM_REF_MAX} characters).`,
    decisionCap: `The most families a month is a whole number from ${DISASTER_WINDOW_FORM_CAP_MIN} to ${DISASTER_WINDOW_FORM_CAP_MAX}.`,
    from: 'The “in force from” time is not a valid date and time.',
    until: 'The “in force until” time is not a valid date and time, or is not after “in force from”.',
    capOverDecision: (max: number) => `The Trustee Panel decision allows at most ${max} families a month — ask for ${max} or fewer.`,
    outlastsDecision: 'The window would run past the dates of the Trustee Panel decision — shorten it, or pick a decision in force for longer.',
    dates1970: 'The dates must be in 1970 or later.',
    untilPast: 'The “in force until” time has already passed.',
    untilFar: `A decision can be in force at most ${DISASTER_DECISION_FORM_PERIOD_LEAD_DAYS} days and ${DISASTER_DECISION_FORM_PERIOD_MONTHS_MAX} months.`,
    summary: `Say what the Panel decided (${DISASTER_DECISION_FORM_SUMMARY_MIN}–${DISASTER_DECISION_FORM_SUMMARY_MAX} characters).`,
    revokeReason: `Say why it is revoked (${DISASTER_DECISION_FORM_REVOKE_REASON_MIN}–${DISASTER_DECISION_FORM_REVOKE_REASON_MAX} characters).`,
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
    // Story 14.1a — the recorded decision and the two-account end.
    'disaster_decision.not_live': 'The Trustee Panel decision this window rests on is not in force — it is not confirmed yet, was withdrawn or revoked, or is outside its dates.',
    'disaster_window.recorder_cannot_sign': 'A trustee who recorded or confirmed the Panel’s decision cannot also sign a window resting on it.',
    'disaster_window.cap_exceeds_decision': 'The Panel’s decision allows fewer families a month — lower the number.',
    'disaster_window.outlasts_decision': 'This window would run past the end of the Panel’s decision — shorten it or start it earlier.',
    'disaster_window.decision_already_used': 'This Panel decision already has a window resting on it — a new window needs a new decision.',
    'disaster_window.not_pariwar_admin': 'Only a Pariwar Admin of this Pariwar can sign a disaster window.',
    'disaster_window.end_proposal_not_found': 'This proposal to end was not found in this Pariwar.',
    'disaster_window.end_pending_exists': 'Ending this window is already proposed — confirm or withdraw that first.',
    'disaster_window.end_not_open': 'This proposal to end is no longer waiting for confirmation.',
    'disaster_window.end_proposal_stale': 'This proposal to end is more than 7 days old — propose the end again.',
    'disaster_window.end_same_signer': 'A different account must confirm ending this window.',
    'disaster_decision.invalid': 'A field of the decision is out of range.',
    'disaster_decision.not_found': 'This decision was not found in this Pariwar.',
    'disaster_decision.not_trustee': 'Only a Trustee Panel account of this Pariwar can record, confirm, withdraw or revoke a Panel decision.',
    'disaster_decision.self_confirm': 'A different trustee must confirm this decision.',
    'disaster_decision.stale': 'This decision was recorded more than 7 days ago and can no longer be confirmed — record it again.',
    'disaster_decision.not_pending': 'This decision is no longer waiting for confirmation.',
    'disaster_decision.not_revocable': 'Only a confirmed decision that is not already revoked can be revoked.',
    'disaster_decision.duplicate_ref': 'A decision with this Panel reference is already recorded here — use the Panel’s own, distinct reference.',
  } as Record<string, string>,
  /** A 403 on a decision write: the signed-in account is not one of the Panel's. */
  panelOnly: 'Only a Trustee Panel account of this Pariwar can do this.',
  /** A 403 on a window write: the signed-in account is not a Pariwar Admin here. */
  carriersOnly: 'Only a Pariwar Admin account of this Pariwar can do this.',
};
