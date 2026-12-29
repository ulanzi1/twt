// The people who entered the worker's code — Story 13.3b (Task 2.2; AC2, AC5, AC6, AC8, AC9; I1–I7; QB2 (A), QB5 (A); decisions
// `2026-12-06-555` item 1 + consequence 1, `2026-12-07-556` item 1, `2026-12-08-563`, `2026-12-08-564`).
//
//   `GET /api/v1/field-worker/me/members?cursor=&limit=` — the worker's people page: a keyset page of 25 (`limit` 1–25, the repo's
//   forced-pagination invariant — a variance from the story's AC2 "cursor only", recorded), each line the JOINING CHECKLIST (Story
//   13.3f, DL7): `{ attributionId, name, joinedOn, termsAccepted, identity, workplaceGiven, designationGiven (3.20), nomineesGiven, healthFormFilled, fee,
//   feeDaysLeft, removed }` (the strict contract; `removed` — the Trust has removed the person, `-581` C, DL8). The FIRST worker route that DECRYPTS.
//
// The order (each step before the next):
//   1. the guard and the permission hook (`index.ts` — `field_worker.self_read_members` on `self` with the guard's worker id);
//   2. the SWITCH (`people-switch.ts`, on `serviceDb` outside the scope tx): off or unreadable ⇒ 404 `field_worker.people_unavailable`,
//      no read, no decrypt, no audit line beyond the guard's (fail closed);
//   3. the code through 13.2's door with the guard's worker id (parent I3 — ⛔ a parameter); none ⇒ the EMPTY page (I2): no
//      `member_attribution` read, no decrypt, still the read's one audit line naming no id;
//   4. the anchor check and the page in the worker's scope transaction (`memberAttribution.pageAttributedForCode` — the name
//      CIPHERTEXT only for lines inside their window, I3); a bad cursor is 400 before any audit line. 13.3f DL3 — the photos route's
//      switch (`isManualFallbackEnabled`, the 3.16a seam) is resolved INSIDE the scope transaction, once per member state on the page and
//      only for a person the identity rule would otherwise send to "new photos needed"; a lookup failure degrades to the seam's own
//      config default (it never throws);
//   5. `releaseHookTx` — the scope transaction ends BEFORE any KMS call (TR17); `request.scopeTx` is never touched after it;
//   6. `audit.withCompensatingAudit` — the intent line is written FIRST (I7: actor = the worker's user id, role `field_worker`, the
//      locator names the attribution ids whose name is released, in page order), THEN the decrypts run in `mutate` with bounded
//      concurrency (`DIRECTORY_DECRYPT_CONCURRENCY`, ≤ 25 a page — `-555` consequence 1's "batched", read as bounded concurrency in
//      `-563`). ONE chained line per read and ⛔ `emitAuthAudit` for the same act.
// QB5 (A) — a decrypt failure fails the WHOLE page (⛔ a nameless line, which would read as "the window closed"): the key service
//   unavailable ⇒ 503 `field_worker.decrypt_unavailable`; a stored name that cannot be read ⇒ 500 `field_worker.identity_unreadable`
//   (logged by class and stage only). The member-name decrypt is classified the KYC way (`withKmsOutageClassification`). The CODES are
//   the field-worker module's (`-447` item 4 keeps them apart); the messages are this route's. Either way `withCompensatingAudit` writes
//   `field_worker.self_members_read_rolled_back`.
// I5 — the stored name, display whitespace collapsed, the same for EVERY line (⛔ shortened, ⛔ initialled, ⛔ the deceased transform —
//   a line must not reveal a death by the shape of its name). A decrypted `[anonymized]` (an erasure racing the read) is `null`, ⛔ a
//   failure (defence in depth behind the SQL's erasure rule).
// ⛔ A name, a code or a member id in any log line, error or audit field other than the locator's attribution ids.

import type { FieldWorkerSelfPeoplePage, FieldWorkerSelfPeopleQuery } from '@twt/contracts';
import { audit, encryption, fieldWorker, ids, member as memberDomain, memberAttribution } from '@twt/domain';
import { getLogger } from '@twt/logger';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { ApiError } from '../../http-errors.js';
import { payloadHash, releaseHookTx } from '../field-worker/write-support.js';
import { readAttributionCodeForRequest } from '../field-worker/attribution-code-access.js';
import { DIRECTORY_DECRYPT_CONCURRENCY, mapWithConcurrency } from '../kyc/bounded-decrypt.js';
import { isManualFallbackEnabled } from '../kyc/manual-fallback-seam.js';
import { KmsOutageError, withKmsOutageClassification } from '../kyc/name-render.js';
import { peopleListOnOrClosed } from './people-switch.js';

/** The audit action of one people read (chained; ⛔ an `AuthAuditEventType`). */
export const PEOPLE_READ_ACTION = 'field_worker.self_members_read';

/** 404 — the switch is off in the worker's Pariwar, or could not be read (fail closed). */
export function peopleUnavailableError(): ApiError {
  return new ApiError(404, 'field_worker.people_unavailable', 'The list of people is not available here');
}

/** The key service failed while a name was being read (QB5 — 503, retry helps). */
class PeopleNameServiceUnavailableError extends Error {
  public readonly name = 'PeopleNameServiceUnavailableError';
}

/** A stored name could not be read (QB5 — 500, an integrity incident; retry never helps). */
class PeopleNameUnreadableError extends Error {
  public readonly name = 'PeopleNameUnreadableError';
  public constructor(public readonly stage: string) {
    super('a stored name could not be read');
  }
}

/** Map this route's errors; rethrow anything else unchanged (the central mapper answers 500). ⛔ Returns. */
export function mapPeopleError(err: unknown): never {
  if (err instanceof ApiError) throw err;
  if (err instanceof fieldWorker.FieldWorkerCursorInvalidError) {
    throw new ApiError(400, 'field_worker.cursor_invalid', 'The list position is not valid — start the list again');
  }
  if (err instanceof PeopleNameServiceUnavailableError) {
    throw new ApiError(503, 'field_worker.decrypt_unavailable', 'The names cannot be read just now — please try again shortly');
  }
  if (err instanceof PeopleNameUnreadableError) {
    // An integrity incident, meant to be loud: logged by class and stage only (⛔ a member, ⛔ a code).
    getLogger().error({ component: 'field-worker-self', stage: err.stage }, 'a stored name could not be read');
    throw new ApiError(500, 'field_worker.identity_unreadable', 'A stored name cannot be read. Tell the maintainer.');
  }
  throw err;
}

/** I5 — the stored name, display whitespace collapsed; the erasure placeholder is `null`. */
function displayName(stored: string): string | null {
  if (stored === memberDomain.ANONYMIZED_SENTINEL) return null;
  return stored.trim().replace(/\s+/g, ' ');
}

export function createPeopleHandler(deps: AppDeps) {
  return async function people(request: FastifyRequest, reply: FastifyReply) {
    const scopeTx = request.scopeTx!;
    const fieldWorkerId = ids.fieldWorkerId(request.fieldWorker!.fieldWorkerId);
    const pariwarId = ids.pariwarId(scopeTx.pariwarId);
    const actorId = request.requestContext.actorId!;
    const traceId = request.requestContext.traceId ?? null;
    const q = request.query as FieldWorkerSelfPeopleQuery;
    try {
      // 2 — the switch, fail closed.
      if (!(await peopleListOnOrClosed(deps, pariwarId, request.log))) throw peopleUnavailableError();

      // 3 — the worker's code through the door; 4 — the page in the scope transaction.
      const held = await readAttributionCodeForRequest(request, scopeTx, { fieldWorkerId });
      const page: memberAttribution.AttributedPage =
        held === null
          ? { lines: [], nextCursor: null }
          : await memberAttribution.pageAttributedForCode(scopeTx.client, {
              pariwarId,
              code: held.code,
              ...(q.cursor === undefined ? {} : { cursor: q.cursor }),
              ...(q.limit === undefined ? {} : { limit: q.limit }),
              // 13.3f DL3 — `true` = the photos route is CLOSED for that state (the seam's "manual fallback" answer, inverted).
              resolveRouteClosed: async (memberState) =>
                !(await isManualFallbackEnabled(deps, scopeTx.tx, {
                  pariwarId,
                  memberState,
                  onError: (err) => request.log.warn({ err }, 'field-worker people: manual-fallback flag lookup failed, using config default'),
                })),
            });

      // 5 — end the scope transaction before any KMS call.
      await releaseHookTx(request);

      const named = page.lines.filter((l) => l.nameCiphertext !== null).map((l) => l.attributionId);
      const allIds = page.lines.map((l) => l.attributionId);
      const enc = withKmsOutageClassification(deps.encryption);
      // 6 — the durable line first, then the decrypts.
      const out = await audit.withCompensatingAudit(deps.servicePool, {
        auditIntent: {
          pariwarId,
          actorId,
          actorRole: 'field_worker',
          action: PEOPLE_READ_ACTION,
          // I7 — "who saw this person's name" is answerable from the row: the attribution ids whose name is released, in page order
          // (≤ 25 UUIDs — 993 characters with the prefix, under the 1,024 cap). The suffix is omitted when no name is released.
          resourceLocator: named.length === 0 ? `field_worker/${fieldWorkerId}` : `field_worker/${fieldWorkerId}/member_attribution/${named.join(',')}`,
          // ⛔ `undefined` anywhere in the shape (one constant hash).
          requestPayloadHash: payloadHash({ cursor: q.cursor ?? null, limit: q.limit ?? null, attribution_ids: allIds, named }),
          traceId,
        },
        mutate: async (): Promise<FieldWorkerSelfPeoplePage> => {
          const names = await mapWithConcurrency(page.lines, DIRECTORY_DECRYPT_CONCURRENCY, async (l) => {
            if (l.nameCiphertext === null) return null;
            let stored: string;
            try {
              stored = await encryption.decryptKycField(l.nameCiphertext, pariwarId, enc);
            } catch (e) {
              if (e instanceof KmsOutageError) throw new PeopleNameServiceUnavailableError('key service unavailable', { cause: e });
              throw new PeopleNameUnreadableError(e instanceof Error ? e.name : 'unknown');
            }
            return displayName(stored);
          });
          return {
            items: page.lines.map((l, n) => ({
              attributionId: l.attributionId,
              name: names[n] ?? null,
              joinedOn: l.joinedOn,
              // 13.3f (DL7) — mapped by hand: the checklist, ⛔ anything else the domain line might grow.
              termsAccepted: l.termsAccepted,
              identity: l.identity,
              workplaceGiven: l.workplaceGiven,
              designationGiven: l.designationGiven, // Story 3.20 (`-633` Q5 A) — given / not yet, ⛔ the value
              nomineesGiven: l.nomineesGiven,
              healthFormFilled: l.healthFormFilled,
              fee: l.fee,
              feeDaysLeft: l.feeDaysLeft,
              removed: l.removed,
              // Story 13.6a — mapped by hand; ⛔ what the officer found. The domain already empties it on a nameless line (I3); the second half is for the
              // erasure that races this read, whose name comes back `null` only here, after the decrypt.
              reach:
                (names[n] ?? null) === null
                  ? { state: 'none' as const, askedOn: null, mayAsk: false }
                  : { state: l.reach.state, askedOn: l.reach.askedOn, mayAsk: l.reach.mayAsk },
            })),
            nextCursor: page.nextCursor,
          };
        },
      });
      return reply.header('Cache-Control', 'no-store').send(out);
    } catch (err) {
      return mapPeopleError(err);
    }
  };
}
