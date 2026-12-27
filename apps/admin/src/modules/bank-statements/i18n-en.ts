// The Bank statements page — staff copy (Story 7.14; DL1). ENGLISH-ONLY, like all staff copy.
//
// ⚠ `microcopy.yaml` scans all of `apps/admin/src/**`, comments and test ids included.
// `{name}`, `{drive}`, `{bank}`, `{date}` … are VALUES, filled by `fill`.

export const bankStatementsEn = {
  nav: 'Bank statements',
  heading: 'Bank statements',
  intro:
    'Every open or closed drive, and the statements added to it. After a drive closes, one more statement is needed before it can be verified.',
  checkingSession: 'Checking your session…',
  redirecting: 'Redirecting to sign in…',
  loading: 'Loading…',
  loadError: 'The list could not be loaded.',
  forbidden: 'You do not have permission to see bank statements.',
  empty: 'No drive is open or being checked.',
  truncated: 'The list is cut short. The drives that need something most urgently are shown first.',
  formGone: 'The list changed while this form was open, so it was closed. Nothing was sent.',
  nameUnavailable: 'Name unavailable',
  drive: '{name} · {drive}',
  open: 'Open',
  closedOn: 'Closed on {date}',
  banks: 'The family’s banks',
  noBanks: 'No bank account is recorded.',
  noStatements: 'No statement has been added yet.',
  missing: {
    failed: 'A statement cannot be read. Someone must decide about it.',
    after_close: 'Needs a statement added after the drive closed.',
    unread: 'A statement is waiting to be read.',
  },
  statement: '{bank} · added {date} by {who}',
  byFamily: 'the family',
  byStaff: 'staff',
  status: {
    set_aside: 'Set aside',
    read: 'Read',
    empty: 'Opened, but no payments could be read from it',
    needs_transcription: 'Waiting for staff to read it by hand',
    failed: 'Cannot be read',
    waiting: 'Waiting to be read',
  },
  rows: '{count} payments and other lines',
  failedOnce: 'It could not be read on {first}. It will be tried again.',
  failedTwice: 'It could not be read on {first}, and again on {last}.',
  setAsideBy: '{reason}. Set aside on {date} by {who}.',
  someone: 'a member of staff',
  /** Statements from before Story 7.19 name their bank by one of these codes; later ones by its own name. */
  bankNotRecorded: 'Bank not recorded',
  bankNames: {
    sbi: 'State Bank of India',
    pnb: 'Punjab National Bank',
    bob: 'Bank of Baroda',
    boi: 'Bank of India',
    cooperative: 'Bihar State Cooperative Bank',
  } as Record<string, string>,
  close: 'Close',
  back: 'Back',
  add: {
    open: 'Add a bank statement',
    bank: 'Which bank is the statement from?',
    choose: 'Choose a bank…',
    file: 'The statement file (Excel, CSV, text or PDF)',
    next: 'Continue',
    confirm: 'Add this file to {name}’s drive ({drive}), as a statement from {bank}? A file added to the wrong drive cannot be taken back yet.',
    confirmNoBank: 'Add this file to {name}’s drive ({drive})? A file added to the wrong drive cannot be taken back yet.',
    submit: 'Add the statement',
    sending: 'Adding the statement…',
    prompts: {
      bank: 'Choose the bank.',
      file: 'Choose the file.',
    },
    parsed: 'Added. {read} lines were read and {skipped} were skipped. It will be checked shortly.',
    fallback: 'The file was added, but the system could not be sure that it read it correctly. It now waits to be read by hand.',
    refused: {
      'reconciliation.no_live_pool': 'This drive has been verified meanwhile, so it takes no more statements.',
      'reconciliation.too_large': 'This file is too large. The limit is 5 MB.',
      'reconciliation.file_quarantined': 'This file was refused by the safety scan. Get a fresh copy and try again.',
      'reconciliation.empty': 'This file is empty.',
      'reconciliation.no_file': 'Choose the file.',
      'reconciliation.not_a_statement_file':
        'This is a photo, a scanned page or another kind of file that cannot be read. Nothing was added. Ask the family for the file their bank gives them: Excel, CSV, text or PDF.',
      'reconciliation.file_locked':
        'This file is locked with a password. Nothing was added. Never ask the family for the password. Ask them to send the file in the app, where they can type it themselves.',
      'reconciliation.bank_required': 'The family has accounts at different banks. Choose which one the statement is from.',
      'reconciliation.bank_not_on_claim': 'The family’s banks have changed meanwhile. Nothing was added. Open the form again and choose the bank.',
      'reconciliation.storage_unavailable': 'The file could not be stored just now. Nothing was added. Try again in a few minutes.',
      'reconciliation.append_contention': 'This drive is busy just now. Nothing was added. Try again in a few minutes.',
    } as Record<string, string>,
    lost: 'The connection was lost, so the file may have been added. The list has been reloaded: look for it there before you try again.',
  },
  setAside: {
    open: 'Set this statement aside',
    legend: 'Why is it being set aside?',
    reasons: {
      stored_file_missing: 'The stored file is missing',
      file_unreadable: 'The file cannot be read',
      good_copy_added: 'A good copy has been added',
    },
    confirm:
      'This cannot be undone. The statement will no longer hold the drive back, and it cannot serve as the statement from after the close: the family or staff must still add a good one.',
    submit: 'Set it aside',
    prompt: 'Choose a reason.',
    done: 'The statement has been set aside.',
    refused: {
      'reconciliation.statement_not_failed': 'This statement has not failed on two different days, so it cannot be set aside yet.',
      'reconciliation.statement_already_read': 'This statement has been read meanwhile, so it cannot be set aside.',
      'reconciliation.statement_rows_saved': 'The payments in this statement are already saved, so it cannot be set aside.',
      'reconciliation.statement_drive_settled': 'This drive has been verified meanwhile, so its statements can no longer change.',
      'reconciliation.statement_not_found': 'This statement could not be found.',
      'reconciliation.statement_busy': 'This drive is busy just now. Nothing was changed. Try again in a few minutes.',
      'admin.display_name_missing': 'Your account has no display name. Please ask the Super Admin to add one.',
    } as Record<string, string>,
    lost: 'The connection was lost, so the statement may have been set aside. The list has been reloaded.',
  },
  sessionExpired: 'Your session has ended. Sign in again.',
  notAllowed: 'You do not have permission to do this.',
  invalid: 'The request was not accepted. Reload the page and try again.',
} as const;

/** Fill `{key}` slots with VALUES. A replacer function, so a value's `$&` is never read as a pattern. */
export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (slot, key: string) => values[key] ?? slot);
}
