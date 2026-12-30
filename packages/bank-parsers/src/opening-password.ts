// Which password opens this file? — Story 7.17 (AC2). For the person who downloads a locked file: ⛔ only the ONE that opens it is ever handed out.

import { StatementReaderBusyError } from './open-file.js';
import { withStatement } from './read-file.js';

/**
 * `locked: false`: it opens without a password; a PDF with only an owner's lock is such a file. `password: null` on a locked file: none of these opens
 * it. ⚠ Throws `StatementReaderBusyError` when nothing is known: no thread came free, or the limits ended the try before the file was open.
 */
export async function statementPasswordFor(bytes: Uint8Array, passwords: () => Promise<readonly string[]>): Promise<{ readonly locked: boolean; readonly password: string | null }> {
  return withStatement(bytes, passwords, (file) => {
    if (file.outcome === 'not_opened') throw new StatementReaderBusyError(); // ⛔ never "we have no password that opens it"
    if (file.outcome === 'locked') return { locked: true, password: null };
    // `limits`: ended after it was open, or a file that shows no sign of a lock.
    const password = file.outcome === 'refused' ? null : file.password;
    return { locked: password !== null, password };
  });
}
