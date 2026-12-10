// "Is this worker's number a member's?" — the officer side of "one number, one role" — Story 13.3d (Task 4.1, Task 5.1; `2026-12-07-559`
// (ii) / (iv), Trustee-ratified; the extent `2026-12-09-571` Q1 A — ANY membership, ever, any Pariwar; QD3 A, QD5 A; I2, I5, I7, I9).
//
// Four routes ask it: the registration (the TYPED number), the undo and the allowed appeal (the worker's STORED number, decrypted), and —
// Story 13.3e — the new-number route (the TYPED new number: `memberHoldsNumber`, the fifth path under the lock — I8). Each:
//   the MEMBER blind index of the canonical number (one KMS HMAC) → `lockNumberRole` on the scope transaction (BEFORE the read of the other
//   side and before every row lock or write of the path — I9) → `member.memberNumberHeld` on the SERVICE pool (a new statement after the
//   lock — under READ COMMITTED it sees a racing signup's committed member).
// Fail closed (I5): a KMS failure, a decrypt failure or a failing service-pool read propagates with its existing class (F23) and the act
// does not proceed. ⛔ A plaintext, a ciphertext or a hash in any log line, event, audit payload or error body (I8).
//
// ⭐ A RECORDED VARIANCE (QD5 A, `2026-12-09-569`): the undo / appeal decrypt runs INSIDE the audited `mutate` with the scope transaction
// held — the decrypt helper's placement note (`packages/domain/src/field-worker/crypto.ts`) says "after … released any transaction".
// Accepted: a rare officer act, its intent line already written, and the registration route already holds its transaction across KMS calls.
// ⭐ DELIBERATE (code review 2026-12-09; checklist family 9) — three departures from the normal posture, all on purpose: (1) the membership
// read crosses Pariwars on the service pool (the reason and the re-examination triggers are in `packages/domain/src/member/number-held.ts`);
// (2) the decrypt runs with the scope transaction held (above). Why (2): QD5 chose it over decrypting in `prepare` (option B), which would
// duplicate the pre-read chain or decrypt for an officer outside the district; the cost it accepted is that a KMS round trip holds a pooled
// connection. ⛔ Re-examine (2) when: a KMS decrypt on this path is seen holding the transaction long enough to show as a lock wait on the
// number-role lock or the worker row, or the decrypt helper's placement note (`packages/domain/src/field-worker/crypto.ts`) is revised.
// (3) an appeal HEARER (a Pariwar Admin or the Trustee Panel — a Pariwar-level grant, not a district: F22) causes the worker's stored number
// to be decrypted, with the district taken from the worker's OWN row; the hearer is never shown it. ⛔ Re-examine (3) when a response, a log
// line or an audit line on the appeal path could carry that number or a hash of it.
// ⛔ A worker login table here (the identity-query-path fence, TR7): `member_identities` is read through `@twt/domain` only.

import { encryption, fieldWorker, member, type ids } from '@twt/domain';
import type pg from 'pg';

import type { AppDeps } from '../../context.js';
import { lockNumberRole } from '../auth/shared/number-role-lock.js';
import { decryptFieldWorkerField, memberNumberIndexFor } from './field-worker-crypto.js';

/**
 * The typed or stored number (a NORMALISED E.164): hash it as a member's, take the number-role lock on `client`, then read whether ANY
 * membership holds it. True ⇒ the caller refuses with `FieldWorkerNumberBelongsToMemberError`.
 */
export async function memberHoldsNumber(deps: AppDeps, client: pg.PoolClient, e164: string): Promise<boolean> {
  const memberIndex = await memberNumberIndexFor(e164, deps.encryption);
  await lockNumberRole(client, memberIndex);
  return member.memberNumberHeld(deps.servicePool, memberIndex);
}

type ScopeClients = { readonly client: pg.PoolClient; readonly tx: Parameters<typeof fieldWorker.getFieldWorkerSealedIdentity>[0] };

/**
 * Story 13.3e (Task 3.1) — the BOOLEAN core: does a member hold the worker's STORED number? Read on the scope transaction with the district
 * from the worker row the pre-read loaded (an appeal hearer has no district grant — F22), decrypted, normalised — then `memberHoldsNumber`
 * (the number-role lock, then the membership read). Called inside `mutate`, BEFORE the domain command (QD5 A). A stored value that cannot be
 * read or does not normalise (e.g. scrubbed by the eight-year removal — 13.1e) is `FieldWorkerIdentityUnreadableError` (500): never decided
 * on doubt (AC7). ONE implementation: the undo refuses on `true` (`assertStoredNumberNotAMembers`); the allowed decision RECORDS the appeal
 * as allowed and waiting for a new number on `true` (`-571` item 2).
 */
export async function storedNumberHeldByMember(
  deps: AppDeps,
  scopeTx: ScopeClients,
  pariwarId: ids.PariwarId,
  worker: { readonly fieldWorkerId: ids.FieldWorkerId; readonly district: string },
): Promise<boolean> {
  const sealed = await fieldWorker.getFieldWorkerSealedIdentity(scopeTx.tx, pariwarId, worker.fieldWorkerId, { district: worker.district });
  if (sealed === null) throw new fieldWorker.FieldWorkerGenesisMissingError(worker.fieldWorkerId);
  const plain = await decryptFieldWorkerField(sealed.mobileCiphertext, pariwarId, deps.encryption);
  const e164 = encryption.normalizeMobile(plain);
  // 'envelope' is the closest stage in the union: a malformed or tampered envelope fails EARLIER, in the decrypt helper; only a validly sealed
  // value that is not a number reaches here.
  if (e164 === null) throw new fieldWorker.FieldWorkerIdentityUnreadableError('envelope');
  return memberHoldsNumber(deps, scopeTx.client, e164);
}

/**
 * The undo (13.3d AC5; Story 13.3e I12 — unchanged behaviour, the Panel's `-573` Q1 A: the undo on a member's number stays refused, the
 * worker appeals): `storedNumberHeldByMember`; held ⇒ throws `FieldWorkerNumberBelongsToMemberError`.
 */
export async function assertStoredNumberNotAMembers(
  deps: AppDeps,
  scopeTx: ScopeClients,
  pariwarId: ids.PariwarId,
  worker: { readonly fieldWorkerId: ids.FieldWorkerId; readonly district: string },
): Promise<void> {
  if (await storedNumberHeldByMember(deps, scopeTx, pariwarId, worker)) throw new fieldWorker.FieldWorkerNumberBelongsToMemberError();
}
