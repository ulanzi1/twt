// The field worker's LOGIN index — Story 13.3a (Task 1.2; `2026-12-06-554` item 5 as amended by `2026-12-07-557`).
//
// A worker signs in on the member login (`2026-12-07-558`) BEFORE any Pariwar is known, so their number cannot be found through
// `field_workers.mobile_blind_index` (that hash binds the worker's REAL Pariwar into its input). This is a SECOND keyed hash of the
// same NORMALISED E.164 number, under its own class (`field_worker_login`) and a FIXED namespace — the `mobileBlindIndex` /
// `mobileBlindIndexMany` shape (member-fields.ts). ⭐ The namespace is set INSIDE both helpers: a caller can NEVER pass a Pariwar
// into the hash (footgun #78 — the batch form takes the real Pariwar only for its ONE audit line, `audit.pariwarId`).
//
// TR37 — ONE normalisation for every caller: the registration route, the member verify and the backfill all pass
// `normalizeMobile`'s output (`+91XXXXXXXXXX`). These helpers do NOT normalise — the registration route has already normalised
// (and refused a bad number with a 422) and the verify has a canonical number before it ever gets here.
//
// ⛔ NEVER log the input; ⛔ never put the hash in an event payload or an audit context.

import { blindIndex, blindIndexMany } from './blind-index.js';
import { FIELD_WORKER_LOGIN_FIELD_CLASS, FIELD_WORKER_LOGIN_NAMESPACE, type FieldCryptoDeps } from './field-classes.js';

/** The login hash of ONE already-canonical E.164 mobile. One KMS HMAC (one KMS audit row when a hook is installed). */
export function fieldWorkerLoginIndex(e164: string, enc: FieldCryptoDeps): Promise<string> {
  return blindIndex(FIELD_WORKER_LOGIN_FIELD_CLASS, e164, { pariwarId: FIELD_WORKER_LOGIN_NAMESPACE }, enc.kms, enc.hmacKeyRef);
}

/**
 * The login hashes of many already-canonical mobiles, in order — the backfill's batch path: bounded KMS concurrency and ONE audit
 * line for the batch, attributed to `audit.pariwarId` with `audit.purpose`. Each element equals `fieldWorkerLoginIndex` of the same
 * number, whatever `audit.pariwarId` is (the hash's namespace is fixed). ⛔ Never call it inside a transaction.
 */
export function fieldWorkerLoginIndexMany(
  e164s: readonly string[],
  enc: FieldCryptoDeps,
  audit: { readonly pariwarId: string; readonly purpose: string },
): Promise<string[]> {
  return blindIndexMany(
    FIELD_WORKER_LOGIN_FIELD_CLASS,
    e164s,
    { pariwarId: FIELD_WORKER_LOGIN_NAMESPACE },
    enc.kms,
    enc.hmacKeyRef,
    audit,
  );
}
