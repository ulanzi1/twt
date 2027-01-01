// Which safety scan a process uses — Story 7.23 (AC7), by the rule of the missing buckets (../bucket-storage/resolve.ts, Story 14.9):
//
//   · `FILE_SCANNER_ADDRESS` is set (`host:port`)  → ClamAV there. An address that cannot be read stops the start and names the setting;
//   · not set, `NODE_ENV=production`               → ⛔ the scanner that lets everything pass: one that never answers, so every upload is refused with a 503
//                                                    ("try again"), and one line at the start that says so;
//   · not set, anywhere else (dev, CI)             → everything passes.
//
// A production process without it still starts: it serves everything else.
// ⛔ Never build the refusing one as a `Proxy`: `await` asks an object for `then`.

import type { FileScanner } from '@twt/contracts';

import { isProduction } from '../bucket-storage/rule.js';
import { createClamdScanner } from './clamd.js';
import { createNoOpFileScanner } from './no-op.js';

export type FileScannerEnv = Readonly<Record<string, string | undefined>>;

const SETTING = 'FILE_SCANNER_ADDRESS';

function addressOf(text: string): { readonly host: string; readonly port: number } {
  const parts = /^([A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?):(\d{1,5})$/.exec(text);
  const port = Number(parts?.[2]);
  if (parts === null || port < 1 || port > 65_535) throw new Error(`[config] ${SETTING} must be host:port, such as clamav:3310`);
  return { host: parts[1]!, port };
}

/** @param report takes one line for the error log: at the start when production has no scanner, and later when the scanner's signatures are old. */
export function resolveFileScanner(env: FileScannerEnv, report: (line: string) => void): FileScanner {
  const address = env[SETTING]?.trim(); // blanks only are ⛔ an address
  if (address) return createClamdScanner({ ...addressOf(address), report });
  if (!isProduction(env)) return createNoOpFileScanner();
  report(`boot: ${SETTING} is NOT set in production — every upload of a file is refused until it is, because none can be checked`);
  return { scan: () => Promise.reject(new Error(`[file-scanner] ${SETTING} is not set — no file can be checked by this process`)) };
}
