// Story 14.1 — the disaster-window admin copy (staff-facing; ⛔ family-facing words — those are the Panel's PQ2 / Story 14.2).
// Plain words: what the window does (paces how many approved claims are committed each month) and what it never does.

export const disasterWindowEn = {
  nav: 'Disaster window',
  title: 'Disaster window',
  intro:
    'In a mass-casualty event, a disaster window sets at most a number of approved claims to be committed into a cycle each month. ' +
    'Approved claims beyond that number stay approved and are committed in a later month. It never approves a claim, skips a ' +
    'check, or changes any amount. Two different accounts must sign: one proposes, another confirms.',
  interim:
    'Who may declare or end a window, the order waiting families are served, and whether there is a longest wait are before the ' +
    'Trustee Panel. Until they rule, the order is “first filed, first served”.',
  noAccess: 'You do not have access to disaster windows in this Pariwar.',
  loadError: 'The disaster windows could not be loaded.',
  propose: {
    heading: 'Propose a window',
    label: 'What happened (a short name)',
    cap: 'Most claims committed per month',
    months: 'For how many months',
    startsAt: 'Starts (leave empty for now)',
    reason: 'Why',
    submit: 'Propose',
  },
  pending: {
    heading: 'Waiting for a second account',
    proposedBy: 'Proposed by',
    confirm: 'Confirm',
    withdraw: 'Withdraw',
    ownProposal: 'You proposed this window — a different account must confirm it.',
    stale: 'This proposal is more than 7 days old and can no longer be confirmed. Withdraw it or propose again.',
  },
  active: {
    heading: 'Window in force',
    scheduled: 'Confirmed — starts',
    cap: 'At most',
    perMonth: 'approved claim(s) committed per month',
    until: 'Until',
    endsAt: 'Ends early at',
    endReason: 'Why end it now',
    end: 'End this window',
  },
  history: { heading: 'All windows', empty: 'No disaster window has been proposed in this Pariwar.' },
  status: {
    pending: 'waiting for a second account',
    stale: 'too old to confirm',
    withdrawn: 'withdrawn',
    scheduled: 'confirmed, not started',
    active: 'in force',
    ended: 'ended',
  } as Record<string, string>,
  stepUp: {
    prompt: 'This needs step-up verification.',
    send: 'Send verification code',
    code: 'Enter code',
    verify: 'Verify and continue',
  },
  banner: {
    label: 'Disaster windows in force',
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
