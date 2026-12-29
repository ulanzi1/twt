// The nominee NAME CHECK surface — Story 6.18 (AC2, AC3, AC9).
//
//   · GET  …/admin/claims/:claimCaseId/nominee-name-check — the two names, side by side.
//   · POST …/admin/claims/:claimCaseId/nominee-name-check — the District Admin's recorded verdict.
//
// `2026-09-19-226` cl.3/cl.5 (Trustee-ratified — Dhiraj Rahul + Kalpana Bharti): the District Admin
// looks at the holder name on each of the claim's two bank accounts beside the nominee(s) the member
// declared, and records whether they match. The system SHOWS; it ⛔ never compares and ⛔ never acts.
//
// ⛔⛔ TRAP 1 — NO COMPARISON HAPPENS IN THIS FILE. The read returns two INDEPENDENT lists; it does
// not pair an account with a nominee, order one by resemblance to the other, or emit any hint. There
// is no `nominee_rank` on an account by design (Story 6.8 D1 — the accounts are a claim-scoped
// payment channel), and nothing here invents one.
//
// ⛔⛔ TRAP 4 — THE PII RULES, which are the reason this route exists on its own key:
//   · The holder name and the filer's note are decrypted ONLY here, under
//     `claim.view_nominee_name_check`, from ONE per-claim read. ⛔ Never across a list.
//   · ⛔ NO name, ⛔ NO hash of a name and ⛔ NO note in any log, event payload, audit line, error
//     body or cache key. The audit line carries ids, ranks, verdicts and reason codes only.
//   · STRICT decrypt helpers, never the `…Soft` sentinel variants: a sentinel string entering a
//     human's name comparison would read as a name and could produce a false verdict. A failure is
//     reported AS a failure (`unreadable`), which is a different fact and must look like one.
//   · The nominee is a SECOND, LIVING Tier-1 subject — not the deceased — so their name is not
//     covered by the claim's own consent posture.

import {
  claim as claimDomain,
  encryption,
  clampLimit,
  cycleCalendar,
  ids,
  member as memberDomain,
  nominee as nomineeDomain,
  rbac,
} from '@twt/domain';
import type {
  ClaimsUnderCorrectionResponse,
  CorrectionChaseSummaryDto,
  NomineeNameCheckAccount,
  NomineeNameCheckDeclaredNominee,
  NomineeNameCheckCurrent,
  NomineeNameCheckRequest,
  NomineeNameCheckResponse,
  NomineeNameCheckWriteResponse,
  ReadableName,
  ReadableNomineeName,
} from '@twt/contracts';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import {
  AdminDisplayNameMissingError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../../http-errors.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { geoTreeResolverForRequest, loadActorGrants } from '../rbac/index.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { toContactCallDto, toContactLadderFollowUpDto } from './contact-ladder-dto.js';
import { closureStateDto } from './correction-closure-dto.js';
import { decryptNomineeBankField } from './nominee-bank-crypto.js';
import { decryptFindingField, toReadable } from './nominee-finding-crypto.js';
import { decryptTrusteeRationale } from './state-trustee-decision-crypto.js';
import { readClaimsHiddenFromReader, withheldNote, withheldReasonOn } from './hidden-reader-notes.js';
import { decryptNomineeField } from '../nominee/nominee-crypto.js';

/** The AC2 READ key — gates seeing the two names. */
export const NOMINEE_NAME_CHECK_VIEW_KEY = 'claim.view_nominee_name_check';
/** The AC3 WRITE key — gates recording the verdict. District Admin ONLY (`-226` cl.3). */
export const NOMINEE_NAME_CHECK_WRITE_KEY = 'claim.check_nominee_name';

/**
 * The RTBF sentinel `member/anonymize.ts` writes as an ENCRYPTED value. It decrypts SUCCESSFULLY to
 * this literal, so it can only be recognised after decryption — which is exactly why the DTO needs a
 * third state. ⛔ Rendering it as a name would present *"[anonymized]"* as the person the member
 * nominated.
 *
 * ⚠ IMPORTED, ⛔ NOT RE-SPELLED (code review 2026-09-20). This was a local `'[anonymized]'` literal;
 * every sibling handler imports the domain constant, and the WRITER owns the value. A change there
 * would have left this surface silently presenting the sentinel as a person's name.
 */
const ANONYMIZED_SENTINEL = memberDomain.ANONYMIZED_SENTINEL;

/**
 * Decrypt one Tier-1 field for this authorized surface, mapping a failure to `unreadable`.
 *
 * ⚠ The caught error is logged WITHOUT the ciphertext and WITHOUT any decrypted fragment — a decrypt
 * failure must not become the channel through which a name reaches the logs.
 */
async function readName(
  decrypt: () => Promise<string>,
  log: FastifyRequest['log'],
  what: string,
  claimCaseId: string,
): Promise<ReadableName> {
  try {
    const value = await decrypt();
    // ⚠ AN EMPTY DECRYPT IS A FAILURE, ⛔ not a person with no name (code review 2026-09-20). A
    // corrupt or legacy envelope can decrypt cleanly to `''`; reporting `{state:'readable', value:''}`
    // renders as a blank line that a District Admin reads as *"there is no name on this account"* —
    // a fact, and the wrong one. The soft decrypt helper already treats empty as a failure; this
    // matches it.
    if (value === '') {
      log.warn(
        { what, claimCaseId },
        'nominee-name-check: field decrypted to an empty string; returning unreadable',
      );
      return { state: 'unreadable' };
    }
    return { state: 'readable', value };
  } catch (err) {
    log.warn(
      { err: err instanceof Error ? err.name : 'unknown', what, claimCaseId },
      'nominee-name-check: field decrypt failed; returning unreadable',
    );
    return { state: 'unreadable' };
  }
}

/** Map a recorded domain check onto the wire shape. ⛔ Carries no name. */
function toCurrentCheck(
  check: claimDomain.RecordedNomineeNameCheck,
  actorDisplay: string,
): NomineeNameCheckCurrent {
  return {
    checked_at: check.checkedAt.toISOString(),
    checked_by_actor_display: actorDisplay,
    nominee_declaration_token: check.nomineeDeclarationToken,
    accounts: check.accounts.map((a) => ({
      account_rank: a.accountRank,
      account_updated_at: a.accountUpdatedAt,
      verdict: a.verdict,
      clerical_reason: a.clericalReason,
    })),
    passing: claimDomain.nomineeNameCheckPasses(check),
  };
}

/** Translate the domain write-path guards to stable 4xx codes (AC3). */
function translateNameCheckError(err: unknown): never {
  if (err instanceof claimDomain.NomineeNameCheckNotRecordableError) {
    throw new ConflictError(
      'The nominee name check cannot be recorded for this claim in its current state',
      'nominee_name_check.not_recordable',
      { state: err.currentState },
    );
  }
  if (err instanceof claimDomain.NomineeBankAccountsRequiredError) {
    // ⛔ NOT a denial and NOT a refusal of the claim — `-226` cl.7: the claim WAITS until both
    // accounts are given. The message says so, because an operator reading "required" could
    // otherwise reasonably conclude the claim is being rejected.
    throw new ConflictError(
      'This claim needs both bank accounts before it can be checked — it waits until they are added',
      'nominee_name_check.bank_details_required',
      { live_account_count: err.liveAccountCount },
    );
  }
  if (err instanceof claimDomain.NomineeNameCheckStaleError) {
    throw new ConflictError(
      'The bank details or the declared nominees changed after the names were read — please look again',
      'nominee_name_check.stale',
    );
  }
  if (err instanceof claimDomain.NomineeNameCheckInvalidError) {
    // ⚠ 400, ⛔ NOT 409 — the submission was never well-formed, so *"please look again"* would be
    // the wrong instruction. The boundary schema normally catches these; this fires when a
    // non-route caller (or a schema regression) reaches the domain with an incoherent verdict pair,
    // duplicate ranks, or no actor display name.
    throw new BadRequestError(
      'The nominee name check submission is not valid',
      'nominee_name_check.invalid',
      { detail: err.detail },
    );
  }
  if (err instanceof claimDomain.ClaimStreamConcurrencyError) {
    // ⛔ NOT a 500. `recordNomineeNameCheck` calls `projectClaimState`, which raises this on a
    // `(stream_id, event_version)` race. The sibling decision handlers have always mapped it to a
    // 409; this one ended at `throw err` and surfaced as an unexplained server error.
    // ⚠ Reachability is narrow — the claim row lock serialises every lock-holding writer, so it
    // needs an appender that skips the lock — but the sibling set should agree.
    throw new ConflictError(
      'Another change to this claim landed at the same moment — please try again',
      'nominee_name_check.stream_conflict',
    );
  }
  throw err;
}

/**
 * The domain errors this route is prepared to explain — and therefore the ONLY ones whose name may
 * ride the `…_rejected` audit line (code review 2026-09-20).
 *
 * ⚠ WHY A CLOSED VOCABULARY. The rejected line used to carry `err.name` for EVERY throw, so a DB
 * outage, a KMS failure or a plain bug wrote its internal class name into the audit stream as if it
 * were a governance outcome. An audit reader cannot tell *"the District Admin was refused"* from
 * *"the server fell over"* if both look the same. Anything unrecognised is recorded as
 * `unexpected_error` — true, and ⛔ not a leak of our internals.
 */
const AUDITED_REJECTION_REASONS = new Set([
  'NomineeNameCheckNotRecordableError',
  'NomineeBankAccountsRequiredError',
  'NomineeNameCheckStaleError',
  'NomineeNameCheckInvalidError',
  'ClaimStreamConcurrencyError',
]);

function auditedRejectionReason(err: unknown): string {
  const name = err instanceof Error ? err.name : 'unknown';
  return AUDITED_REJECTION_REASONS.has(name) ? name : 'unexpected_error';
}

export function createNomineeNameCheckHandlers(deps: AppDeps) {
  return {
    NOMINEE_NAME_CHECK_VIEW_KEY,
    NOMINEE_NAME_CHECK_WRITE_KEY,

    /**
     * GET — the two names, the filer's note, the dates, and the current check if there is one.
     *
     * The route chain [adminSession, scope, resolveDistrict, requirePermission(view, district)] has
     * already enforced an authenticated HUMAN actor + tenant + district scope. This handler
     * assembles the packet and emits the AUDITED read line. It emits ⛔ no `claim.*` event and takes
     * ⛔ no decision.
     */
    async getNomineeNameCheck(request: FastifyRequest): Promise<NomineeNameCheckResponse> {
      const scopeTx = request.scopeTx;
      const actorId = request.requestContext.actorId;
      const district = request.nomineeNameCheckDistrict;
      if (!scopeTx || !actorId) {
        throw new UnauthorizedError('Authentication required', 'auth.session_required');
      }
      if (district == null) {
        // Defensive: the district preHandler + the permission gate should already have denied.
        throw new ForbiddenError('Authorization required', 'auth.forbidden');
      }
      const { claimCaseId } = request.params as { claimCaseId: string };
      const pariwarId = ids.pariwarId(scopeTx.pariwarId);
      const cid = ids.claimId(claimCaseId);

      const claimRow = await claimDomain.getClaimCase(scopeTx.tx, pariwarId, cid);
      if (!claimRow) throw new NotFoundError('Claim not found', 'claim.not_found');

      const accountRows = await claimDomain.getClaimNomineeBankAccountsCiphertext(
        scopeTx.tx,
        pariwarId,
        cid,
      );
      // ⭐ Story 6.20 (AC5, site C) — ONE read feeding TWO outputs: the effective as-at-death declaration
      // gives BOTH the token and the names below (they can never go stale relative to each other). The
      // names are resolved by VERSION ID from the history — ⛔ never from the current `member_nominees`
      // rows, which after a post-death change are the WRONG nominee (`-234` consequence 3).
      const effective = await claimDomain.getEffectiveNomineeDeclaration(scopeTx.tx, pariwarId, cid);
      const effectiveVersions = await nomineeDomain.getNomineeVersionsByIds(
        scopeTx.tx,
        pariwarId,
        effective.entries.map((e) => e.versionId),
      );

      // ── The bank side. ⛔ Account number, raw IFSC and VPA are NEVER read here. ──
      const accounts: NomineeNameCheckAccount[] = [];
      for (const row of accountRows) {
        const holderName = await readName(
          () => decryptNomineeBankField(row.accountHolderNameCiphertext, scopeTx.pariwarId, deps.encryption),
          request.log,
          'holder_name',
          claimCaseId,
        );
        const note =
          row.nameDifferenceNoteCiphertext == null
            ? null
            : await readName(
                () =>
                  decryptNomineeBankField(
                    row.nameDifferenceNoteCiphertext as string,
                    scopeTx.pariwarId,
                    deps.encryption,
                  ),
                request.log,
                'name_difference_note',
                claimCaseId,
              );
        accounts.push({
          account_rank: row.accountRank as 1 | 2,
          account_updated_at: row.updatedAt.toISOString(),
          holder_name: holderName,
          name_difference_note: note,
        });
      }

      // ── The declared-nominee side — the EFFECTIVE set. ⛔ No mobile, ⛔ no address. ──
      const declaredNominees: NomineeNameCheckDeclaredNominee[] = [];
      for (const entry of effective.entries) {
        const row = effectiveVersions.find((v) => v.versionId === entry.versionId);
        // A standing version is always `declared` (a tombstone empties its rank), so a name is present.
        if (!row || row.nameCiphertext === null || row.relationship === null) {
          throw new Error('nominee-name-check: an effective version could not be read back');
        }
        const nameCiphertext = row.nameCiphertext;
        let nomineeName: ReadableNomineeName;
        const read = await readName(
          () => decryptNomineeField(nameCiphertext, scopeTx.pariwarId, deps.encryption),
          request.log,
          'nominee_name',
          claimCaseId,
        );
        if (read.state === 'readable' && read.value === ANONYMIZED_SENTINEL) {
          // ⭐ Decrypted fine — but it is the RTBF sentinel, not a name. Reported as its own state.
          nomineeName = { state: 'anonymized' };
        } else {
          nomineeName = read;
        }
        declaredNominees.push({
          // The EFFECTIVE rank and the DERIVED split (D17(a)/(c)) — ⛔ never the version's stored split.
          rank: entry.rank,
          split_pct: entry.splitPct,
          relationship: row.relationship,
          nominee_name: nomineeName,
        });
      }

      // ⭐ Story 6.22c (AC7, AC13; copy 7, 8) — a finding against a nominee stands: BOTH accounts must be this one person's. ⛔ A computed
      // comparison: the name is shown beside the two the bank holds, and the District Admin reads them (N3).
      const findingStands = effective.liveFindingIds.length > 0;
      let onlyPersonToPay: NomineeNameCheckResponse['only_person_to_pay'] = null;
      const successor = findingStands ? await claimDomain.getAuthorisedSuccessor(scopeTx.tx, pariwarId, cid) : null;
      if (successor !== null) {
        const name = await toReadable(request, 'successor_name', () =>
          decryptFindingField(successor.nameCiphertext, encryption.CLAIM_SUCCESSION_FIELD_CLASS, scopeTx.pariwarId, deps.encryption),
        );
        onlyPersonToPay = { kind: 'successor', name };
      } else if (findingStands && declaredNominees.length === 1) {
        onlyPersonToPay = { kind: 'nominee', name: declaredNominees[0]!.nominee_name };
      }

      // ── The tokens and the two plain dates (⛔ no highlight, ⛔ no derived warning) ──
      const declarationToken = effective.token;
      const nomineeDeclaredAt =
        effective.entries.length === 0
          ? null
          : new Date(Math.max(...effective.entries.map((e) => e.effectiveAt.getTime()))).toISOString();

      // ── The current check, if it is still current (AC3). `null` also covers "went stale". ──
      const recorded = await claimDomain.getLatestNomineeNameCheck(scopeTx.tx, pariwarId, cid);
      const liveAccountRefs = accountRows.map((r) => ({
        accountRank: r.accountRank,
        updatedAt: r.updatedAt,
      }));
      const recordedIsCurrent =
        recorded !== null &&
        claimDomain.isNomineeNameCheckCurrent(recorded, liveAccountRefs, declarationToken);
      const currentCheck = recordedIsCurrent && recorded ? toCurrentCheck(recorded, recorded.checkedByActorDisplay) : null;
      // ⭐ "Somebody checked, and then the details moved" is a DIFFERENT fact from "nobody has
      // checked" — and the console showed the same sentence for both until this was added.
      const latestCheckIsStale = recorded !== null && !recordedIsCurrent;

      // ── The Pariwar Admin's live RETURN (AC11), shown where the District Admin acts ──
      // `-227` cl.10 asks the District Admin to get the discrepancy corrected and re-check; the note
      // saying WHAT to correct belongs beside the names they are about to re-read.
      const returnRow = await claimDomain.getLiveCorrectionReturn(scopeTx.tx, pariwarId, cid);
      // ⭐ Story 6.27b code review round 2 (V6 — AC7's D1 B + V1 A) — the return note is a staff note on this claim: WITHHELD
      // from a reader whose own ground visit here is pending (`hidden-reader-notes.ts`; ONE statement, only when a return
      // exists; a failed read withholds). X2 — `{ state: 'withheld', reason }` (⛔ never decrypted, ⛔ never an empty note).
      const returnNoteWithheld =
        returnRow === undefined
          ? null
          : withheldReasonOn(
              await readClaimsHiddenFromReader(scopeTx.client, scopeTx.tx, scopeTx.pariwarId, [claimCaseId], actorId, {
                label: 'name_check_return_note_own_visit_pending',
                log: request.log,
              }),
              claimCaseId,
            );
      const correctionReturn =
        returnRow === undefined
          ? null
          : {
              returned_at: returnRow.decidedAt.toISOString(),
              returned_by_actor_display: returnRow.actorDisplay,
              note: returnNoteWithheld !== null
                ? withheldNote(returnNoteWithheld)
                : returnRow.rationaleCiphertext === null
                  ? ({ state: 'unreadable' } as const)
                  : await readName(
                      () =>
                        decryptTrusteeRationale(
                          returnRow.rationaleCiphertext as string,
                          scopeTx.pariwarId,
                          deps.encryption,
                        ),
                      request.log,
                      'correction_return_note',
                      claimCaseId,
                    ),
              // ⭐ DERIVED — ⛔ no resubmit route and ⛔ no new key. The District Admin re-checking IS
              // the resubmission, and this reuses the very predicate the Pariwar Admin's vote reads,
              // so the console can never say "resubmitted" while the vote still refuses.
              resubmitted: await claimDomain.isReturnedClaimResubmitted(
                scopeTx.tx,
                pariwarId,
                cid,
                claimRow.deceasedMemberId,
                returnRow.decidedAt,
              ),
            };

      // AUDITED read — NON-PII context ONLY (Trap 4). ⛔ No name, ⛔ no hash, ⛔ no note.
      emitAuthAudit(deps, request, 'admin_nominee_name_check.read', {
        actorId,
        pariwarId: scopeTx.pariwarId,
        // ⭐ NAMES THE CLAIM — this line exists to record WHO looked at a living person's Tier-1
        // name and ON WHICH CLAIM. Without a locator the row defaulted to `user:<actorId>` and the
        // second half of that sentence was missing.
        resourceLocator: `claim:${claimCaseId.toLowerCase()}`,
        context: {
          claim_case_id: claimCaseId,
          district,
          deceased_member_id: claimRow.deceasedMemberId,
          account_ranks: accountRows.map((r) => r.accountRank),
          declared_nominee_count: effective.entries.length,
          // Story 6.20 (AC5) — which declaration was shown: the effective one, or a fail-closed state.
          declaration_status: effective.status,
        },
      });

      return {
        claim_case_id: claimCaseId,
        claim_state: claimRow.currentState,
        deceased_member_id: claimRow.deceasedMemberId,
        accounts,
        // ⭐ Said explicitly, never inferred from an empty array (AC2/AC6).
        accounts_complete: accountRows.length === 2,
        declared_nominees: declaredNominees,
        declaration_status: effective.status,
        only_person_to_pay: onlyPersonToPay,
        must_say_no_account_of_found_person: findingStands,
        nominee_declaration_token: declarationToken,
        nominee_declared_at: nomineeDeclaredAt,
        claim_filed_at: claimRow.createdAt.toISOString(),
        current_check: currentCheck,
        latest_check_is_stale: latestCheckIsStale,
        correction_return: correctionReturn,
        // ⭐ Story 6.19c (`-273` §7) — shown to the District Admin too (all three roles).
        approval_name_highlight: await claimDomain.readApprovalNameHighlight(scopeTx.tx, pariwarId, cid),
      };
    },

    /**
     * GET …/admin/claims/under-correction — the District Admin's CORRECTION QUEUE (AC11).
     *
     * ⚠⚠ THE SCOPE FILTER IS THE AUTHORIZATION BOUNDARY HERE, and it is worth being explicit
     * about why it looks different from every sibling route. A per-claim route resolves ONE
     * district and the RBAC hook refuses the whole request; a LIST has no single district to gate
     * on. So the route gate proves the caller holds `claim.view_nominee_name_check` somewhere in
     * this Pariwar, and every ROW is then tested with `rbac.hasPermission` for THAT KEY at the row's
     * district — the SAME predicate the per-claim gate evaluates, so the two cannot drift apart.
     * A District Admin for Patna sees Patna's returned claims and ⛔ not Vaishali's; a
     * `pariwar`-ceiling holder (pariwar_admin, super_admin) sees all of them, exactly as that
     * ceiling already implies ([[project_rbac_geo_scope_containment]]).
     * ⚠⚠ IT WAS RAW `rbac.scopeContains` OVER EVERY GRANT UNTIL 2026-09-23b, and this comment called
     * that "the SAME predicate". It was not: `hasPermission` also requires the grant's ROLE to carry
     * the key and the grant to sit within its role's ceiling. A District Admin who ALSO held any
     * key-less wider grant (`auditor`/`finance_officer` at `pariwar`, `state_trustee` at `state`)
     * saw every district's returned claims — and their decrypted return notes.
     * ⭐ The test runs INSIDE the domain read, BEFORE its page limit (`isVisible`), so a District
     * Admin's own rows are never crowded out by rows they cannot see.
     * ⛔ A row whose district cannot be resolved (`null`) is DROPPED, ⛔ never shown: an unresolved
     * locator fails closed, which is what `hasPermission` itself does with a null target.
     */
    async getClaimsUnderCorrection(request: FastifyRequest): Promise<ClaimsUnderCorrectionResponse> {
      const scopeTx = request.scopeTx;
      const actorId = request.requestContext.actorId;
      if (!scopeTx || !actorId) {
        throw new UnauthorizedError('Authentication required', 'auth.session_required');
      }
      const pariwarId = ids.pariwarId(scopeTx.pariwarId);
      const grants = request.scopeGrants ?? (await loadActorGrants(scopeTx, actorId));
      const geoTree = geoTreeResolverForRequest(request);

      const limit = (request.query as { limit?: number } | undefined)?.limit;
      const escalatedOnly = (request.query as { escalated?: string } | undefined)?.escalated === 'true';
      const isVisible = (row: { readonly district: string | null }): boolean =>
        rbac.hasPermission(
          grants,
          NOMINEE_NAME_CHECK_VIEW_KEY,
          { dimension: 'district', value: row.district, pariwarId: scopeTx.pariwarId },
          { resolver: geoTree },
        );
      // ⭐ `escalated` has no DB-side predicate (it's derived per-claim from the chase resolver, not a queue
      // column), so filtering it AFTER the caller's page would silently drop escalations that fall outside a
      // small page — escalated rows are systematically NOT the newest returns (escalation fires at
      // found-dead+13). Scan the queue's full bounded space when filtering, then slice to the requested page.
      // ⭐ Story 6.23b (EA10) — the late-warning arm runs under a raw SAVEPOINT in the domain read; when it could ⛔ not
      // be read the returned claims still list and the response SAYS so (⛔ never "none waiting" — invariant 7).
      let lateWarningsUnavailable = false;
      const visible = await claimDomain.listClaimsUnderCorrection(scopeTx.tx, pariwarId, {
        limit: escalatedOnly ? claimDomain.CORRECTION_QUEUE_MAX_LIMIT : limit,
        isVisible,
        // ⭐ Story 6.27b (PM25 (c), Task 4.2) — a claim whose neighbours' section is hidden from THIS reader (their own
        // ground visit pending) ⛔ lists them a neighbour-only late warning (a DISPLAY filter; the gate reads every key).
        hidePeerKindsForActor: actorId,
        onLateWarningsUnavailable: () => {
          if (!lateWarningsUnavailable) {
            request.log.warn({ pariwarId: scopeTx.pariwarId }, 'correction-queue: the late-warning arm could not be read; returned claims still list');
          }
          lateWarningsUnavailable = true;
        },
      });

      const today = cycleCalendar.istDateOf(deps.clock());
      // ⭐ ONE row's chase summary, degraded per ROW where that is safe. With `withCrypto` it hashes each chased
      // person's CURRENT number so the per-person status resets on a 6.20 correction (AC3). ⚠ What holds is NARROWER
      // than "never a 500": a non-database fault in the crypto read degrades only its row (below), as does any
      // non-database fault in the escalated scan (its own catch); a DATABASE error (it has aborted the shared scope
      // tx) and any throw from the no-crypto read itself still fail the whole request (a 500).
      //   · A per-person HASH fault (an unreadable mobile envelope, a KMS blip) is caught INSIDE the read model and
      //     surfaces as `numberUnverified` — logged here (claim id only); the row still shows, its affected people
      //     read the old number's history. ⛔ Not on the wire (the DTO is unchanged); the letter routes fail CLOSED
      //     on the same fault (503 `correction_letter.number_unverified`).
      //   · A DATABASE error is rethrown AT ONCE: it has aborted the shared scope tx, so a retry could only fail with
      //     25P02 and bury the real SQLSTATE.
      //   · Any OTHER throw is logged (`err.name` + `err.code`, ids only) and the row is retried WITHOUT crypto.
      const chaseSummaryOf = async (
        claimCaseId: string,
        withCrypto: boolean,
      ): Promise<claimDomain.CorrectionChaseSummary> => {
        // Story 6.37c (LD11) — the nominee-call switch (the api config's ONE env var) reaches the ask — ⛔ read in the domain.
        const read = (opts: { readonly crypto?: typeof deps.encryption }) =>
          claimDomain.readCorrectionChaseSummary(scopeTx.tx, pariwarId, ids.claimId(claimCaseId), today, {
            ...opts,
            nomineeCallsCleared: deps.config.claimNomineeCallsCleared,
          });
        if (!withCrypto) return read({});
        let summary: claimDomain.CorrectionChaseSummary;
        try {
          summary = await read({ crypto: deps.encryption });
        } catch (err) {
          if (isDatabaseError(err)) throw err;
          request.log.warn(
            { err: err instanceof Error ? err.name : 'unknown', code: errorCodeOf(err), claimCaseId },
            'correction-queue: chase summary failed with crypto; retrying without the current-number hash',
          );
          return read({});
        }
        if (summary.numberUnverified) {
          request.log.warn(
            { claimCaseId },
            "correction-queue: a chased person's current number could not be hashed; their status reads the old number's history",
          );
        }
        return summary;
      };

      // ⭐ Escalated filter FIRST, decrypt SECOND. `escalated` is derived from the chase's reminder rows (⛔ no number
      // needed), so the 200-row scan reads each summary WITHOUT crypto, filters and slices to the page, and ONLY the
      // rows returned are then summarised with crypto, have their return note decrypted and get a `queue_note_read`
      // line — ⛔ never a Tier-1 decrypt or an audit line for a row the caller is not shown.
      let rows: ReadonlyArray<(typeof visible)[number]> = visible;
      if (escalatedOnly) {
        if (visible.length >= claimDomain.CORRECTION_QUEUE_MAX_LIMIT) {
          // The bounded scan (200) was fully consumed — a Pariwar with MORE under-correction claims than
          // that could have real escalations past the scan boundary that this view can never surface.
          request.log.warn(
            { pariwarId: scopeTx.pariwarId, scanned: visible.length },
            'correction-queue escalated filter: the bounded scan may be omitting escalations',
          );
        }
        // ⭐ A per-row catch: a NON-database fault in one row's summary is logged (claim id + error name / code, ids
        // only) and that row reads as ⛔ not escalated — the filter shows the rest. A database error is rethrown (it
        // has aborted the shared scope tx; every later row would fail with 25P02 and bury its SQLSTATE).
        const flags = await Promise.all(
          visible.map(async (row) => {
            try {
              return (await chaseSummaryOf(row.claimCaseId, false)).escalated;
            } catch (err) {
              if (isDatabaseError(err)) throw err;
              request.log.warn(
                { err: err instanceof Error ? err.name : 'unknown', code: errorCodeOf(err), claimCaseId: row.claimCaseId },
                "correction-queue escalated filter: a row's chase summary failed; the row is treated as not escalated",
              );
              return false;
            }
          }),
        );
        rows = visible
          .filter((_, i) => flags[i] === true)
          .slice(0, clampLimit(limit, { default: claimDomain.CORRECTION_QUEUE_DEFAULT_LIMIT, cap: claimDomain.CORRECTION_QUEUE_MAX_LIMIT }));
      }

      // ⭐ Story 6.27b code review round 2 (V6 — AC7's D1 B + V1 A) — each row's return note is WITHHELD (`null`, ⛔ never
      // decrypted, ⛔ not a placeholder) on a claim whose neighbours' section is hidden from THIS reader: ONE set-based
      // statement over EVERY returned row (`hidden-reader-notes.ts`); a failed read withholds them all. Y3 — a hidden
      // reader's row carries `withheld` note or ⛔ note, so presence ⛔ signals.
      const hiddenClaims = await readClaimsHiddenFromReader(
        scopeTx.client,
        scopeTx.tx,
        scopeTx.pariwarId,
        rows.map((r) => r.claimCaseId),
        actorId,
        { label: 'correction_queue_own_visit_pending', log: request.log },
      );
      const returnNoteShown = (row: (typeof rows)[number]) => row.returnNoteCiphertext !== null && withheldReasonOn(hiddenClaims, row.claimCaseId) === null;
      const items = await Promise.all(
        rows.map(async (row) => ({
          claim_case_id: row.claimCaseId,
          deceased_member_id: row.deceasedMemberId,
          claim_state: row.currentState,
          claim_filed_at: row.claimFiledAt.toISOString(),
          returned_at: row.returnedAt?.toISOString() ?? null,
          returned_by_actor_display: row.returnedByActorDisplay,
          // X2 / Y3 — withheld ⇒ `{ state: 'withheld', reason }` whatever the ciphertext (⛔ never decrypted); else ⛔ note ⇒ `null`.
          return_note:
            withheldReasonOn(hiddenClaims, row.claimCaseId) !== null
              ? withheldNote(withheldReasonOn(hiddenClaims, row.claimCaseId)!)
              : !returnNoteShown(row)
              ? null
              : await readName(
                  () =>
                    decryptTrusteeRationale(
                      row.returnNoteCiphertext as string,
                      scopeTx.pariwarId,
                      deps.encryption,
                    ),
                  request.log,
                  'correction_return_note',
                  row.claimCaseId,
                ),
          sent_back_by_check: row.sentBackByCheck,
          accounts_complete: row.accountsComplete,
          // ⭐ Story 6.19b (AC8b, D33) — the short reference the family's SMS carries, and the correction chase.
          short_reference: claimDomain.claimShortReference(row.claimCaseId),
          correction_chase: correctionChaseDto(await chaseSummaryOf(row.claimCaseId, true)),
          // ⭐ Story 6.19c (AC8c) — the closure state and why a request would refuse now, through the SAME checks the
          // request writer runs (`readClosureReadiness` — ⛔ a second copy that could drift).
          correction_closure: closureStateDto(
            await claimDomain.readClosureReadiness(scopeTx.tx, pariwarId, ids.claimId(row.claimCaseId), deps.clock(), {
              crypto: deps.encryption,
            }),
          ),
          // ⭐ Story 6.23b (EA10) — the District Admin's approval waits on their reason for a late warning.
          late_warning_awaiting_reason: row.lateWarningAwaitingReason,
          // ⭐ Story 6.22c (AC7) — both accounts must be checked again after a finding against a nominee.
          recheck_after_finding: row.recheckAfterFinding,
          // ⭐ Story 6.39c (DL8a) — a trustee sent the membership check back.
          lapse_recheck: row.lapseRecheck,
          lapse_recheck_fee_entered: row.lapseRecheckFeeEntered,
          late_warning_uncovered_count: row.lateWarningUncoveredCount,
        })),
      );

      // AUDITED — who looked at the correction queue, and how much of it they could see.
      // ⛔ NON-PII: counts and ids only, ⛔ no name and ⛔ no note.
      emitAuthAudit(deps, request, 'admin_nominee_name_check.queue_read', {
        actorId,
        pariwarId: scopeTx.pariwarId,
        context: { visible_count: items.length },
      });
      // ⭐ ONE LINE PER DECRYPTED RETURN NOTE, locating its claim (BigDev 2026-09-23b, option 1).
      // The `queue_read` line above says the queue was opened; ⛔ it cannot say whose notes were
      // shown (its context is only hashed). The per-claim read of the same note leaves a
      // claim-locatable line, so this surface now does too. ⛔ NON-PII: ids + district, never the note.
      // ⭐ Over the RETURNED rows only (`rows`, ⛔ not the escalated scan's `visible`) — a line for a note the
      // caller was never shown is a false audit trail.
      for (const row of rows) {
        if (!returnNoteShown(row)) continue; // ⛔ a line for a note never decrypted (⛔ ciphertext, or withheld — V6)
        emitAuthAudit(deps, request, 'admin_nominee_name_check.queue_note_read', {
          actorId,
          pariwarId: scopeTx.pariwarId,
          resourceLocator: `claim:${row.claimCaseId.toLowerCase()}`,
          context: { claim_case_id: row.claimCaseId, district: row.district },
        });
      }

      return { pariwar_id: scopeTx.pariwarId, items, late_warnings_unavailable: lateWarningsUnavailable };
    },

    /**
     * POST — the District Admin records the per-account verdict.
     *
     * Opens its OWN scope tx (a WRITE), so the domain writer's claim lock and its token re-validation
     * run in one transaction with the event append.
     */
    async postNomineeNameCheck(
      request: FastifyRequest,
      reply: FastifyReply,
    ): Promise<NomineeNameCheckWriteResponse> {
      const outerScopeTx = request.scopeTx;
      const actorId = request.requestContext.actorId;
      const district = request.nomineeNameCheckDistrict;
      if (!outerScopeTx || !actorId) {
        throw new UnauthorizedError('Authentication required', 'auth.session_required');
      }
      if (district == null) throw new ForbiddenError('Authorization required', 'auth.forbidden');

      const { claimCaseId } = request.params as { claimCaseId: string };
      const body = request.body as NomineeNameCheckRequest;

      // R5 — the acting District Admin's display name is resolved SERVER-SIDE and snapshotted; the
      // request never carries an actor identity ([[project_admin_display_name_attribution]]).
      //
      // ⭐⭐ A MISSING NAME BLOCKS THE CHECK, BEFORE THE TRANSACTION OPENS (D3 = option A, code
      // review 2026-09-20). It used to be `?? ''`, which was never passed to the writer at all: the
      // 201 carried a real name, the event carried none, and every later read of that check showed
      // `—`. The whole design rests on *a NAMED HUMAN read the two names*, so an unattributable
      // check is worse than no check — it looks like a judgement someone made. The sibling handlers
      // already throw here; this one now matches them ([[project_admin_display_name_attribution]]).
      const resolvedDisplay = await getDisplayName(deps.pool, actorId);
      if (resolvedDisplay == null || resolvedDisplay.trim() === '') {
        throw new AdminDisplayNameMissingError(actorId);
      }
      const actorDisplay = resolvedDisplay;

      const scopeTx = await openScopeTx(deps, outerScopeTx.pariwarId);
      let ok = false;
      let result: Awaited<ReturnType<typeof claimDomain.recordNomineeNameCheck>> | undefined;
      let failure: unknown;
      try {
        result = await claimDomain.recordNomineeNameCheck(scopeTx.client, {
          claimCaseId: ids.claimId(claimCaseId),
          pariwarId: ids.pariwarId(outerScopeTx.pariwarId),
          nomineeDeclarationToken: body.nominee_declaration_token,
          accounts: body.accounts.map((a) => ({
            accountRank: a.account_rank,
            accountUpdatedAt: a.account_updated_at,
            verdict: a.verdict,
            clericalReason: a.clerical_reason ?? null,
          })),
          ...(body.no_account_of_found_person !== undefined ? { noAccountOfFoundPerson: body.no_account_of_found_person } : {}),
          actorId,
          actorDisplay,
          actor: 'operator',
        });
        ok = true;
      } catch (err) {
        failure = err;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }

      // ⭐⭐ THE AUDIT LINES ARE EMITTED AFTER THE TRANSACTION IS CLOSED, AND THAT IS THE WHOLE
      // POINT OF THIS SHAPE (code review 2026-09-20). They used to sit INSIDE the `try`, under a
      // comment that said "Post-commit" — but `closeScopeTx` runs in the `finally`, i.e. AFTER them.
      // Two ways that lied:
      //   · a COMMIT that failed still wrote a `nominee_name_checked` line for a check that never
      //     landed, and no `_rejected` line (the `finally` runs after the `catch`);
      //   · anything that threw after `ok = true` wrote `_rejected` for a check that DID commit.
      // The cycle-freeze and verification-decision handlers already emitted after the `finally`;
      // this one is now consistent with them, and each line means what it says.
      if (failure !== undefined || result === undefined) {
        // Fail-closed AND audited (the 6.11 `decision_rejected` posture) — a refused check attempt
        // still leaves a trail. ⛔ The error context carries no name and no note.
        emitAuthAudit(deps, request, 'admin_claim.nominee_name_check_rejected', {
          actorId,
          pariwarId: outerScopeTx.pariwarId,
          // ⭐ NAMES THE CLAIM. `emitAuthAudit` HASHES `context` into `request_payload_hash` and
          // `audit_log_entries` has no context column, so without a locator the row read
          // `user:<actorId>` and an auditor could not tell WHICH claim was refused.
          resourceLocator: `claim:${claimCaseId.toLowerCase()}`,
          context: {
            claim_case_id: claimCaseId,
            district,
            reason: auditedRejectionReason(failure),
          },
        });
        return translateNameCheckError(failure);
      }

      // Post-commit sink line. NON-PII: ranks, verdicts and reason codes — ⛔ never a name.
      emitAuthAudit(deps, request, 'admin_claim.nominee_name_checked', {
        actorId,
        pariwarId: outerScopeTx.pariwarId,
        resourceLocator: `claim:${claimCaseId.toLowerCase()}`,
        context: {
          claim_case_id: claimCaseId,
          district,
          verdicts: body.accounts.map((a) => ({
            account_rank: a.account_rank,
            verdict: a.verdict,
            clerical_reason: a.clerical_reason ?? null,
          })),
        },
      });

      void reply.status(201);
      return {
        claim_case_id: claimCaseId,
        claim_state: result.claimState,
        checked_at: result.check.checkedAt.toISOString(),
        event_version: result.eventVersion,
        // ⭐ Read back off the RECORDED check, ⛔ not off the local variable — so the 201 and every
        // later GET are the same snapshot, from the same payload.
        current_check: toCurrentCheck(result.check, result.check.checkedByActorDisplay),
      };
    },
  };
}

/** An error's own `code` when it is a string (a SQLSTATE, a Node / gRPC code), else `null` — logged, ⛔ never a message. */
function errorCodeOf(err: unknown): string | null {
  const code = (err as { code?: unknown } | null)?.code;
  return typeof code === 'string' || typeof code === 'number' ? String(code) : null;
}

/**
 * A Postgres SQLSTATE: five characters of digits / upper-case letters (`23505`, `25P02`, `40P01`, `HV00B`) — ⭐ with at
 * least one digit (every SQLSTATE has one), so an all-letter Node errno (`EPIPE`, `EPERM`) is ⛔ not mistaken for one;
 * and ⛔ never starting with `E`: a Node errno can carry a digit (`E2BIG`), and ⛔ no SQLSTATE class starts with `E`
 * (Postgres' classes are `00`–`72`, `F0`, `HV`, `P0`, `XX`) — so any `E` + four characters is read as an errno.
 */
const SQLSTATE = /^(?!E)(?=.*\d)[0-9A-Z]{5}$/;

/**
 * Story 6.19b (fourth pass) — is this a DATABASE error? Walks `err` and its `.cause` chain (drizzle wraps the pg error
 * in a `DrizzleQueryError` whose own `code` is undefined): a 5-character SQLSTATE `code`, or a `DatabaseError` by
 * name. ⚠ pg's own `DatabaseError` sets `name` to the protocol message name (`'error'`), so the SQLSTATE leg is the
 * one that catches it — the server always sends one. A dropped connection carries ⛔ no SQLSTATE; the no-crypto retry
 * then fails on the same dead connection and propagates.
 */
export function isDatabaseError(err: unknown): boolean {
  let node: unknown = err;
  for (let depth = 0; depth < 5 && node !== null && typeof node === 'object'; depth += 1) {
    const candidate = node as { name?: unknown; code?: unknown; cause?: unknown };
    if (candidate.name === 'DatabaseError') return true;
    if (typeof candidate.code === 'string' && SQLSTATE.test(candidate.code)) return true;
    node = candidate.cause;
  }
  return false;
}

/** Story 6.19b (AC8b) — the queue's chase summary DTO. ⛔ No name, ⛔ no number, ⛔ no note. */
function correctionChaseDto(s: claimDomain.CorrectionChaseSummary): CorrectionChaseSummaryDto {
  return {
    return_decision_id: s.returnDecisionId,
    must_act: s.mark?.mustAct ?? null,
    must_act_set_by: s.mark?.setByActorDisplay ?? null,
    must_act_set_at: s.mark?.setAt.toISOString() ?? null,
    run: s.run
      ? { kind: s.run.kind, day0: s.run.day0, day_count: s.run.dayCount, open: s.run.open, ended_on: s.run.endedOn, next_reminder_on: s.run.nextReminderOn }
      : null,
    cannot_remind: s.cannotRemind,
    claimant_unresolved: s.claimantUnresolved,
    awaiting_check: s.awaitingCheck,
    people: s.people.map((p) => ({
      person_key: p.personKey,
      role: p.role,
      rank: p.rank,
      status: p.status,
      found_dead_on: p.foundDeadOn,
      reminders_accepted: p.remindersAccepted,
      // Story 6.37c (LD12) — the delivery ladder.
      follow_up: toContactLadderFollowUpDto(p.followUp),
      unreachable_reason: p.unreachableReason,
      reported_undelivered: p.reportedUndelivered,
      ask: p.ask,
      calls: p.calls.map(toContactCallDto),
      letters: p.letters.map((l) => ({
        letter_id: l.letterId,
        person_key: p.personKey,
        sequence: l.sequence as 1 | 2,
        posted_on: l.postedOn,
        delivered_on: l.deliveredOn,
        overdue: l.overdue,
        has_screenshot: l.hasScreenshot,
        counts_toward_limit: l.countsTowardLimit,
      })),
    })),
    escalated: s.escalated,
  };
}
