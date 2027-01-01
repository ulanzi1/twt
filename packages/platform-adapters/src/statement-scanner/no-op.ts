// Two stand-in scanners — Story 9.3, renamed by Story 7.23. ⛔ Neither looks at a file. The real one is ./clamd.ts; ./resolve.ts decides which one a process uses.

import type { FileRefusalReason, FileScanVerdict, FileScanner } from '@twt/contracts';

/** Lets everything pass: local work and CI's ordinary tests. ⛔ Never in production (`resolveFileScanner`). */
export function createNoOpFileScanner(): FileScanner {
  return {
    async scan(): Promise<FileScanVerdict> {
      return { outcome: 'clean' };
    },
  };
}

/** Refuses everything, or only what `flagIf` picks: for the tests of what happens to a refused upload. */
export function createRejectingFileScanner(
  opts: { readonly reason?: FileRefusalReason; readonly signature?: string; readonly flagIf?: (bytes: Uint8Array) => boolean } = {},
): FileScanner {
  return {
    async scan(bytes): Promise<FileScanVerdict> {
      if (opts.flagIf && !opts.flagIf(bytes)) return { outcome: 'clean' };
      return { outcome: 'refused', reason: opts.reason ?? 'harmful', signature: opts.signature ?? 'Test-Signature' };
    },
  };
}
