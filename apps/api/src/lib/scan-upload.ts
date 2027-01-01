// The ONE step between a file somebody sends and the store that keeps it — Story 7.23 (AC2 to AC6; DL2, DL3, `2027-01-01-777`).
//
// Every upload asks `scanUpload` with the bytes it is about to STORE (a photo after its hidden data is stripped and it is turned), and puts what comes back.
// ⭐ It cannot be forgotten: the stores in `AppDeps` take only `CheckedBytes`, and only this file makes them. ⛔ A cast to `CheckedBytes` anywhere else
// (fenced by tests/unit/scan-upload-fence.test.ts).
//
//   clean                          → the same bytes, as `CheckedBytes`
//   refused                        → one audit line, and the door's own 4xx
//   not finished, or no scanner    → one audit line, and a 503 (DL3: nothing is stored that was not checked)
//
// ⭐ The reason stands in the line's LOCATOR: the sink keeps `context` only as a hash (F13). ⚠ A locator with a capital letter or over 128 characters is dropped
// without a word, so ids are lower-cased here.
// ⛔ In the line and in the log: the file's name, its content, its key in the store, a mobile.
// ⚠ ONE breaker for all doors (`deps.fileScannerCall`), and only a scanner that does not answer moves it: the adapter throws for that alone (AC6).
// ⚠ It may take 37 s. Some callers hold a database connection meanwhile (F14, deferred-work).

import type { FileScanVerdict, FileScanner } from '@twt/contracts';
import type { FastifyRequest } from 'fastify';

import type { AuthAuditEventType } from '../audit/audit-sink.js';
import type { AppDeps } from '../context.js';
import { ServiceUnavailableError, type ApiError } from '../http-errors.js';
import { emitAuthAudit } from '../modules/auth/shared/audit.js';
import { ResilientCall } from '../modules/reconciliation/resilience.js';

declare const checked: unique symbol;
/** Bytes that may be stored. */
export type CheckedBytes = Uint8Array & { readonly [checked]: true };

/**
 * A store that takes only checked bytes. ⭐ It is ⛔ the port: `put` is a PROPERTY in each port and here, so the compiler refuses to hand this store to code
 * typed with the port, which could put any bytes. A method would be compared both ways and let it through (fenced by tests/unit/scan-upload-fence.test.ts).
 */
export type CheckedOnly<S extends { put: (key: string, bytes: Uint8Array, opts: never) => Promise<void> }> = Omit<S, 'put'> & {
  put: (key: string, bytes: CheckedBytes, opts: Parameters<S['put']>[2]) => Promise<void>;
};

/** What staff read when the scan refuses a file, and when a file could not be stored: the sentences approved for statements (S1, S2). Three pages print them. */
export const FILE_REFUSED_MESSAGE = 'This file was refused by the safety scan. Get a fresh copy and try again.';
export const FILE_NOT_STORED_MESSAGE = 'The file could not be stored just now. Nothing was added. Try again in a few minutes.';

/** ⛔ Retried: a second try would double the wait. The adapter's own 2 s and 35 s end before this does. */
export const createFileScannerCall = (): ResilientCall => new ResilientCall('file-scanner', { attempts: 1, timeoutMs: 40_000 });

interface Outcome {
  readonly event: AuthAuditEventType;
  /** The line's locator, up to the reason. */
  readonly at: string;
  readonly error: () => ApiError;
}
/** One place where a file comes in: what is written and answered when it is refused, and when it could not be checked. */
export interface UploadDoor {
  readonly actorId: string;
  readonly pariwarId: string;
  readonly refused: Outcome;
  readonly unavailable: Outcome;
}

export type UploadDoorName =
  | 'claim_paper'
  | 'succession_paper'
  | 'appeal_paper'
  | 'correction_letter'
  | 'closure_letter'
  | 'certificate_letter'
  | 'inspection_photo'
  | 'helpdesk_file'
  | 'identity_photo'
  | 'draft_identity_photo'
  | 'memorial_photo';

/**
 * The door of an upload that has no event types of its own (all but the bank statement and the payment screenshot). `record` names what the file is for, so
 * that staff can find whose it was: `claim:<id>`, `registration-draft:<id>`. Without it the actor is the member.
 */
export function uploadDoor(
  name: UploadDoorName,
  who: { readonly actorId: string; readonly pariwarId: string; readonly record?: `${'claim' | 'registration-draft'}:${string}` },
  refused: () => ApiError,
): UploadDoor {
  const at = `${who.record === undefined ? '' : `${who.record}:`}upload:${name}`;
  return {
    actorId: who.actorId,
    pariwarId: who.pariwarId,
    refused: { event: 'upload.file_refused', at, error: refused },
    unavailable: { event: 'upload.scanner_unavailable', at, error: () => new ServiceUnavailableError(FILE_NOT_STORED_MESSAGE, 'upload.scanner_unavailable') },
  };
}

type Scanned = { readonly outcome: 'down'; readonly err: unknown } | FileScanVerdict;

async function ask(deps: { readonly fileScanner: FileScanner; readonly fileScannerCall: ResilientCall }, bytes: Uint8Array): Promise<Scanned> {
  try {
    return await deps.fileScannerCall.run(() => deps.fileScanner.scan(bytes));
  } catch (err) {
    return { outcome: 'down', err };
  }
}

/** Check one file. Returns the same bytes, which may now be stored; throws the door's refusal, or its 503. */
export async function scanUpload(deps: AppDeps, request: FastifyRequest, bytes: Uint8Array, door: UploadDoor): Promise<CheckedBytes> {
  const scanned = await ask(deps, bytes);
  const line = (outcome: Outcome, reason: string, more: Record<string, unknown> = {}): string => {
    const locator = `${outcome.at}:${reason}`.toLowerCase();
    emitAuthAudit(deps, request, outcome.event, {
      actorId: door.actorId,
      pariwarId: door.pariwarId,
      resourceLocator: locator,
      context: { reason, byte_size: bytes.byteLength, ...more },
    });
    return locator;
  };
  switch (scanned.outcome) {
    case 'clean':
      return bytes as CheckedBytes;
    case 'refused': {
      const at = line(door.refused, scanned.reason, { signature: scanned.signature });
      request.log.warn({ at, reason: scanned.reason, signature: scanned.signature }, '[upload] the safety scan refused a file');
      throw door.refused.error();
    }
    case 'unfinished': {
      const at = line(door.unavailable, 'unfinished');
      request.log.error({ at, detail: scanned.detail, byteSize: bytes.byteLength }, '[upload] the safety scan did not finish a file');
      throw door.unavailable.error();
    }
    case 'down': {
      const at = line(door.unavailable, 'down');
      request.log.error({ at, err: scanned.err }, '[upload] the file scanner does not answer');
      throw door.unavailable.error();
    }
    default: {
      const never: never = scanned;
      throw new Error(`[upload] an answer of the safety scan nobody handles: ${String(never)}`);
    }
  }
}

/** Bytes the server itself drew (the darkened copy of a family's paper). ⛔ Never for anything a person sent. */
export const madeByServer = (bytes: Uint8Array): CheckedBytes => bytes as CheckedBytes;
