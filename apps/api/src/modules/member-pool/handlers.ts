// My Pool home-card read handlers — Story 8.2 (Task 2; AC1/AC2/AC4/AC6).
//
// ONE route: GET /api/v1/member/active-contribution — the read seam that drives the topmost
// home-screen <ActiveContributionCard>. The FIRST Epic-8 SURFACE and the first live consumer of
// Story 8.1's `alerts.current_state='live'` projection. A thin server-authoritative compound read
// over data that ALREADY EXISTS (member state × live alert × assigned-pool snapshot × claim
// deceased-member name × schedule) — NO write path, NO new event, NO schema change.
//
// ── Module naming (D1) ──────────────────────────────────────────────────────────────────────────────
// A SIBLING `member-pool/` module (not folded into `member-home/`): `member-home` was explicitly
// built to "avoid premature coupling with the Epic-8 My Pool surface that eventually replaces this
// widget" — a sibling is the ratified intent. Mirrors member-home's thin no-`repo.ts` shape.
//
// ── Presentation, not lifecycle (D2) — the card resolves nothing client-side ──────────────────────────
// Eligibility (active + live + assigned), days-remaining, letter-code-vs-name, confirmed count,
// the staged fixed-amount transition (Story 8.15) — ALL computed HERE and returned as a flat card model. The client just renders +
// self-suppresses on `{ assigned:false }`. It reads `alerts.current_state`; it never transitions it.
//
// ── Fail-soft (AC1) — every degrade is `{ assigned:false }`, never a 500 ──────────────────────────────
// Not `active`, no live alert, unassigned, an unresolvable/absent deceased name, or ANY thrown error
// in the pipeline → `{ assigned:false }` (the widget renders null, home content below untouched). The
// only propagating error is the 401 (no member session) — resolved BEFORE the tx opens.
//
// ── Days-remaining is a 15-day SEAM Story 8.9 refines (D5) ────────────────────────────────────────────
// There is NO canonical cycle deadline in the substrate (`cycle.frozen` carries only `committed_at`).
// 8.2 computes a BOUNDED placeholder window: `committed_at + CYCLE_WINDOW_DAYS` (leap-safe `setDate`,
// the member-home clock precedent), clamped ≥0. Story 8.9 (calendar-aware close-of-cycle, Bihar
// holiday windows) REPLACES this with the authoritative close date. NO holiday/close-of-cycle policy here.
//
// ── Deceased-member name (D11) — member-session decrypt, NOT the admin path ───────────────────────────
// The name lives ONLY as `member_kyc_profiles.nameCiphertext` (Tier-1). It is decrypted HERE at the
// member-session-gated read layer (NOT behind the admin `member.view_validity` path), split to
// `firstName + lastInitial` (PII shield), and only those two parts cross the wire — never full names,
// never ciphertext. DPDPA consent-gating does NOT apply (working assumption, Dev Agent Record): 6.9's
// consent primitive gates claim-processing/disbursement on the deceased's data, not a contributor's
// own home read of the family they are already assigned to support.

import {
  alert as alertDomain,
  contribution as contributionDomain,
  ids,
  kyc as kycDomain,
  member as memberDomain,
  notifications,
  pool as poolDomain,
  type Db,
} from '@twt/domain';
import type {
  ActiveContributionCardResponse,
  AmountTransition,
  ConfirmedContributorRow,
  ContributionHistoryResponse,
  ContributionHistoryRow,
  ContributionNoteFacts,
  MemberDriveDetailParams,
  MemberDriveDetailResponse,
  MemberDriveListQuery,
  MemberDriveListResponse,
  MemberDriveNomineeAccountView,
  MissedCycleEntry,
  PoolContributorListResponse,
} from '@twt/contracts';
import {
  NOMINEE_BANK_DECRYPT_FAILED_SENTINEL,
  satisfiesMemberDriveDetailLivePairing,
  satisfiesMemberDriveLiveRowPairing,
} from '@twt/contracts';
// Story 8.8 (Task 6; D5) — the cycle-window arithmetic now lives beside the tone gradient in
// @twt/contracts so the card and the deadline-reminder sweep cannot drift. Re-exported below.
import { computeDaysRemaining as contributionLoopComputeDaysRemaining } from '@twt/contracts';
import { t } from '@twt/i18n';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { NotFoundError, UnauthorizedError } from '../../http-errors.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { decryptNomineeBankField, decryptNomineeBankFieldSoft } from '../claims/nominee-bank-crypto.js';
import { decryptKycField } from '../kyc/kyc-crypto.js';
import { DIRECTORY_DECRYPT_CONCURRENCY, mapWithConcurrency } from '../kyc/bounded-decrypt.js';
import {
  KmsOutageError,
  normalisePublicName,
  withKmsOutageClassification,
} from '../kyc/name-render.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { contributionNoteFilename, resolveContributionNoteFacts } from './contribution-note.js';
import { NOTE_I18N_NAMESPACE, renderContributionNoteHtml } from './note-template.js';
import {
  cycleRefFromCommittedAt,
  resolveCuratedPoolName,
  resolvePoolIdentity,
  resolvePoolNamePresentationModeForRequest,
  type ResolvedPoolIdentity,
} from './pool-identity.js';

const UNASSIGNED: ActiveContributionCardResponse = { assigned: false };

/**
 * Days-remaining in the bounded contribution window (D5 SEAM) — PURE + unit-testable. `committedAt +
 * CYCLE_WINDOW_DAYS` using LEAP-SAFE `setDate` arithmetic (handles month/year rollover — the
 * member-home clock precedent; a fixed-ms add does NOT), then `ceil((windowEnd − now)/day)`, clamped
 * ≥0. Story 8.9 (calendar-aware close-of-cycle) replaces this fixed window with the authoritative close.
 *
 * ── RELOCATED to @twt/contracts by Story 8.8 (Task 6; D5) — this is now a re-export ────────────────
 * The deadline-reminder sweep must compute the member's position in the cycle from the SAME arithmetic
 * this card uses, or the push a member gets on day D could disagree with the card they open on day D
 * (the coherence invariant). `apps/jobs` cannot import `apps/api`, so `CYCLE_WINDOW_DAYS` +
 * `computeDaysRemaining` moved to `packages/contracts/src/alerts/contribution-loop-templates.ts`
 * alongside `selectToneGradientKey`. Behaviour is identical and this name is unchanged, so the existing
 * handler tests still bind to it. Story 8.9 replaces the window for BOTH consumers at once.
 */
export const computeDaysRemaining = contributionLoopComputeDaysRemaining;

export function createMemberPoolHandlers(deps: AppDeps) {
  /** Read the authenticated member's (memberId, pariwarId) or fail 401. */
  function memberCtx(request: FastifyRequest): { memberIdStr: string; pariwarIdStr: string } {
    const memberIdStr = request.requestContext.actorId;
    const pariwarIdStr = request.requestContext.pariwarId;
    if (!memberIdStr || !pariwarIdStr) {
      throw new UnauthorizedError('Authentication required', 'auth.session_required');
    }
    return { memberIdStr, pariwarIdStr };
  }

  return {
    /**
     * GET /api/v1/member/active-contribution — the My Pool card's server-authoritative read. Returns
     * the fully-resolved assigned card ONLY for an `active` member assigned to a pool whose cycle
     * alert is `live`; `{ assigned:false }` (self-suppression) for every other case, incl. any error.
     */
    async activeContribution(request: FastifyRequest): Promise<ActiveContributionCardResponse> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const memberId = ids.memberId(memberIdStr);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const now = deps.clock();

      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const result = await resolveCard(deps, scopeTx.tx, request, {
          memberId,
          pariwarId,
          now,
        });
        ok = true;
        return result;
      } catch (err) {
        // Fail-soft (AC1): the widget self-suppresses on ANY error rather than showing an error wall.
        // Log it (an integrity error / decrypt failure is worth investigating) but return absence.
        request.log.error({ err, memberId: memberIdStr }, 'active-contribution: fail-soft to unassigned');
        ok = true; // the scope tx did no writes — a clean close is correct
        return UNASSIGNED;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },

    /**
     * GET /api/v1/member/pool-contributors — the Live Contributor List's server-authoritative read (Story
     * 8.3). Returns the pool identity + the RECONCILIATION-CONFIRMED contributor rows (first-name +
     * last-initial, PII-shielded; legitimately EMPTY until Epic 9's `contribution.confirmed` producer
     * lands) + the AGGREGATE pending signal (count + percentage, NO member identity — D3) ONLY for an
     * `active` member assigned to a pool whose cycle alert is `live`; `{ assigned:false }` (self-suppress)
     * for every other case, incl. any error (fail-soft — never a 500, the 8.2 posture).
     * ⚠ SUPERSEDED 2026-09-19 by Story 11b.21 / `-222` (`#decision-2026-09-19-224`): each row is
     * `{ name: string | null }` — the MODE-RESOLVED name, at parity with the public page (`-189` cl.3) —
     * and a withheld name is KEPT in position as `{ name: null }`. The fail-soft now also catches a KMS
     * OUTAGE and a profile-read fault (D4), so a systemic fault never renders as N placeholders.
     */
    async poolContributors(request: FastifyRequest): Promise<PoolContributorListResponse> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const memberId = ids.memberId(memberIdStr);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const now = deps.clock();

      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const result = await resolveContributorList(deps, scopeTx.tx, request, {
          memberId,
          pariwarId,
          now,
        });
        ok = true;
        return result;
      } catch (err) {
        // Fail-soft (AC1): the view self-suppresses on ANY error rather than showing an error wall.
        request.log.error({ err, memberId: memberIdStr }, 'pool-contributors: fail-soft to unassigned');
        ok = true; // the scope tx did no writes — a clean close is correct
        return CONTRIBUTOR_LIST_UNASSIGNED;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },

    /**
     * GET /api/v1/member/contribution-history — the Yogdaan Bahi's server-authoritative read (Story 8.6).
     * A member's OWN self-view (FR-12A): the member's attested contributions, newest-first, each fully
     * resolved server-side (date, deceased-family identity, pool letter/name/canonical, cycle ref,
     * snapshotted amount, the honestly-derived five-state status, the Contribution-Note seam) + the
     * running-tally `totalInr`. Member-session-gated + PII-shielded. Fail-soft: an unresolvable row is
     * OMITTED (never a blank), and a whole-read failure degrades to `{ rows: [], totalInr: 0 }` (the empty
     * passbook — the `active-contribution` fail-soft posture; never a 500).
     */
    async contributionHistory(request: FastifyRequest): Promise<ContributionHistoryResponse> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const memberId = ids.memberId(memberIdStr);
      const pariwarId = ids.pariwarId(pariwarIdStr);

      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const result = await resolveHistory(deps, scopeTx.tx, request, { memberId, pariwarId });
        ok = true;
        return result;
      } catch (err) {
        request.log.error({ err, memberId: memberIdStr }, 'contribution-history: fail-soft to empty passbook');
        ok = true; // the scope tx did no writes — a clean close is correct
        return HISTORY_EMPTY;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },

    /**
     * GET /api/v1/member/contribution-note/:contributionId — the Yogdaan Pratigya PDF (Story 8.7).
     * Renders the member's OWN Contribution Note for ONE contribution, server-authoritatively, and
     * returns the PDF BYTES. Generated on demand and persisted NOWHERE (D2/AC7): every input is
     * event-derived, so there is no stale artifact, no object-key lifecycle, and no divergence between
     * a stored copy and the truth.
     *
     * DELIBERATELY NOT FAIL-SOFT (unlike every sibling read in this module). An unresolvable Note is a
     * 404 (unknown contribution / not the caller's / unresolvable pool identity) and a render failure
     * propagates as a 5xx — never a blank or partially-rendered PDF. A defective artifact is worse than
     * no artifact: the member would forward it believing it says something.
     */
    async contributionNote(request: FastifyRequest, reply: FastifyReply): Promise<void> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const memberId = ids.memberId(memberIdStr);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const { contributionId } = request.params as { contributionId: string };

      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let facts: ContributionNoteFacts | null;
      let ok = false;
      try {
        facts = await resolveContributionNoteFacts(deps, scopeTx.tx, request, {
          memberId,
          pariwarId,
          contributionId,
          now: deps.clock(),
        });
        ok = true;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }

      // 404 covers BOTH "no such contribution" and "not yours" — indistinguishable to the caller by
      // design (D9): a distinguishable response would confirm the existence of another member's
      // contribution id. Note that STATUS is not part of this decision (D3(a)) — a yellow/red/grey Note
      // is just as generatable as a green one; what varies is what the artifact SAYS, never whether it
      // exists.
      if (facts === null) {
        throw new NotFoundError('Contribution Note not found', 'contribution_note.not_found');
      }

      // The render is OUTSIDE the scope tx: it is the expensive step and holds no DB resources.
      // Story 8.11 (AC4): the Pariwar helpline number printed on the PDF footer is threaded as a plain
      // arg — no ContributionNoteFacts/contract change. Review finding (2026-07-25): no clean
      // server-side source is provisioned anywhere (no env-var/config entry), so — per AC4's own
      // fallback — `renderContributionNoteHtml` is called with no helpline arg and prints the
      // AC4-mandated `[PENDING — Epic 10 …]` token rather than a fabricated number. Per-Pariwar
      // resolution via the Story-10.x helpdesk routing registry is a declared forward seam
      // (deferred-work.md) — that story provisions a real source and passes it here.
      const html = renderContributionNoteHtml(facts);
      // The SAME `note.title` i18n key the template's own <title> tag and <h1> render (AC1) — not a
      // second, hardcoded copy of the string, which would (a) drift out of sync with the real title and
      // (b) sit outside microcopy.yaml's `code_globs` vocabulary-gate coverage of the template source.
      const bytes = await deps.contributionNotePdfRenderer.render(html, {
        title: `${t('note.title', undefined, { namespace: NOTE_I18N_NAMESPACE, locale: 'hi' })} — ${t('note.title', undefined, { namespace: NOTE_I18N_NAMESPACE, locale: 'en' })}`,
      });

      // The filename carries no prohibited transactional term (AC1 — the vocabulary register binds the
      // `Content-Disposition` too, not only the visible copy).
      await reply
        .type('application/pdf')
        .header('content-disposition', `attachment; filename="${contributionNoteFilename(facts.contributionId)}"`)
        // A Note reflects live reconciliation state and must never be served from an intermediary cache.
        .header('cache-control', 'no-store')
        .send(Buffer.from(bytes));
    },

    /**
     * `GET /api/v1/member/drive-list` — the MEMBER'S DRIVE LIST (Story 11b.15; AC2, AC3, AC7, AC8b).
     * Every Sahyog Drive in the member's OWN Pariwar at `live` · `closed` · `settled`, paginated,
     * newest-first with the live drive at the top.
     *
     * ⭐⭐ **THE SCOPE COMES FROM THE SESSION, AND THERE IS ⛔ NO `pariwarId` PARAMETER TO PASS.**
     * `2026-09-04-196` scopes this list to the member's own Pariwar and **family 12** forbids
     * scoping a member read by a client-supplied id — so the contract has no such field and the
     * value is read from `request.requestContext` here. ⛔ Do ⛔ not add one "for admin reuse": an
     * admin view of another Pariwar's drives is a different surface with a different authority.
     *
     * ⚠⛔⛔ **DELIBERATELY ⛔ NOT FAIL-SOFT AT THE ROUTE LEVEL — AND THIS IS THE ONE READ IN THIS
     * MODULE THAT ISN'T.** Its three siblings degrade to a self-suppressing shape (`{ assigned:false
     * }`, the empty passbook), which is right for a widget that can honestly render nothing. ⛔ It is
     * wrong here, for a reason **AC6 makes structural**: this surface ratifies **empty**, **loading**
     * and **error** as three DISTINCT reachable states and requires each to be ANNOUNCED. ⇒ if a
     * read failure degraded to `items: []`, the error state would be **unreachable by construction**
     * — a dead branch no test could enter — and the member would be told *"your Pariwar has run no
     * drives"* when the truth is *"we could not load them"*. ⭐ That is a FALSE statement to a
     * member about their own Pariwar, and this codebase already refuses the shape elsewhere (*"the
     * honest render for 'no expectation was ever set' is SILENCE"*, ⛔ never something false).
     * ⇒ a failure at THIS level (the scope tx, either domain read, the presentation-mode read)
     * propagates, the route 5xxs, and the client renders its ruled error state.
     *
     * ⚠⛔ **AND THE EXCEPTION IS NAMED, ⛔ NOT LEFT IMPLICIT — [Review][Decision] resolved 2026-09-09,
     * code review of this story.** A single name's decrypt (the deceased member's, a `member_kyc`
     * field; the nominee's, a `claim_nominee_bank` field — corrected by Story 11b.23) is caught
     * INDIVIDUALLY inside `resolveDriveList`'s bounded map and downgraded to `null` for that ONE field, with a warn log — the row SURVIVES. ⭐ **This is the deliberate, narrower
     * fail-soft exception to the rule above, ⛔ not a contradiction of it**: the route/read failure
     * this doc-block promises 5xxs stays fail-loud (a failed list/count query, a failed
     * presentation-mode read, or the transaction aborting); an individual field's decrypt failure
     * never widens into a page-level failure, because the AC3 floor is about which DRIVES a member
     * can see, and dropping the whole page over one bad ciphertext envelope would take working rows
     * down with a broken one. See the matching per-field `catch` blocks below.
     */
    async driveList(request: FastifyRequest): Promise<MemberDriveListResponse> {
      const { pariwarIdStr } = memberCtx(request);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const now = deps.clock();

      // [Review][Patch] — code review of 11b-15-member-drive-list-fourth-tab, FOURTH pass
      // (2026-09-10): was a hand-declared `{ page?: number; limit?: number }`, drifting silently
      // from the actual route schema if it ever changes shape. ⭐ Cast to the CONTRACT's own
      // inferred type instead — the same convention `apps/api/src/modules/public-pages/handlers.ts`
      // already uses for its two paginated routes (`request.query as PublicSahyogDriveQuery` etc.).
      const query = request.query as MemberDriveListQuery;
      const page = query.page ?? 1;
      const limit = query.limit ?? poolDomain.MEMBER_DRIVE_LIST_PAGE_SIZE_DEFAULT;

      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const result = await resolveDriveList(deps, scopeTx.tx, request, {
          pariwarId,
          page,
          limit,
          now,
        });
        ok = true;
        return result;
      } finally {
        // ⚠ `ok` stays false on a throw ⇒ the scope tx rolls back. This read performs ⛔ no writes,
        // so either close is correct for the DATA; the difference is only that a rollback records
        // the request as failed, which is what we want when the caller is about to get a 5xx.
        await closeScopeTx(scopeTx, ok);
      }
    },

    /**
     * ⭐⭐ GET /api/v1/member/drive-detail/:driveToken — **THE MEMBER'S VIEW OF ONE DRIVE**
     * (Story 11b.17; AC1–AC5, AC8). ⭐ This is the route that makes `2026-09-04-190` **cl.3** true:
     * *"a logged-in member sees the complete banking information."*
     *
     * ⚠⛔⛔ **IT IS ⛔ NOT FAIL-SOFT AT THE ROUTE LEVEL, AND ⛔ NOT A 404-FOR-ANYTHING-THAT-BROKE.**
     * ⭐ `null` from the domain read — which collapses *"no such drive"* / *"not visible at this
     * surface's predicate"* / *"malformed token"* / *"real drive, wrong token"* / *"another Pariwar's
     * drive"* — is a **404**, deliberately indistinguishable. ⛔⛔ **A RESPONSE THAT DISTINGUISHES
     * THEM IS AN ENUMERATION ORACLE**, and *"real drive, wrong token"* answering differently from
     * *"no such drive"* is the one most likely to be "improved" into a 403.
     *
     * ⚠⛔ **ONE PRECISION ON *"malformed token"*, ⛔ SO THE SENTENCE ABOVE IS ⛔ NOT READ AS ABSOLUTE**
     * (2026-09-14; the twin of the `emit-openapi.ts` correction). ⭐ A token of **VALID LENGTH** that
     * names nothing reaches the domain read and 404s through this very path — ⭐ that is the oracle
     * property and it HOLDS. ⚠ A token **OVER 200 characters** is rejected by the route's `params`
     * schema (`MemberDriveDetailParams`) with a **400**, ⛔ before this handler runs. ⇒ ⭐ that 400 is
     * a **SHAPE rejection** disclosing ⛔ nothing about which drives exist, ⛔ not an oracle — but it
     * is a real, reachable non-404, so ⛔ do ⛔ not claim *"every malformed token is a 404"*.
     * ⛔⛔ **AND DO ⛔ NOT "FIX" IT BY TIGHTENING THE PARAM SCHEMA** — a charset/format regex would make
     * every malformed token a **400** and re-introduce exactly the shape distinction AC3 forbids.
     * ⚠ Anything else that throws **5xxs**, loudly — a failed read, a failed presentation-mode read,
     * an aborted transaction. ⭐ The deliberate, NARROWER fail-soft exception is per-FIELD (below).
     *
     * ⛔⛔ **THE SCOPE BOUNDARY IS ENFORCED SERVER-SIDE (AC3), ⛔ NEVER BY HIDING A FIELD THE RESPONSE
     * ALREADY CARRIED.** ⭐ Three layers, and the first is structural: this route carries ⛔ **NO
     * `:pariwarId` parameter** — the scope comes from `request.requestContext.pariwarId`
     * (family 12) — the domain read carries `pariwar_id` as an **EXPLICIT PREDICATE**, and
     * `claim_nominee_bank_accounts` runs RLS **FORCE**d under `SET LOCAL app.pariwar_id`. ⇒ another
     * Pariwar's drive is ⛔ **not addressable at all**, so AC3's boundary lands on a **404**, ⛔ not a
     * 200 with absent keys ([[feedback_trace_reachability_before_escalating]]).
     *
     * ⭐⭐ **AC5 — EXACTLY ONE AUDIT LINE, PER DETAIL OPEN. ⛔ NOT ONE PER COORDINATE READ.**
     * ⚠⛔ **A NAMED DEPARTURE from the anonymous public precedent** (`writeAppealReversalDisclosureAudit` (removed by Story 6.39c)
     * writes `actorId: null` and says *"⛔ Do not widen this to log every request"*): this line is
     * **ATTRIBUTED** and it is on a **HIGH-VOLUME** browsing path, and both are argued at AC5 rather
     * than claimed as inheritance. ⭐ It names the member, the drive (by its **CANONICAL IDENTIFIER**
     * — ⛔ **never** the public token, which would write a live public ADDRESS into the durable audit
     * chain) and the instant.
     *
     * ⚠⛔⛔ **THE REAL WRITE VOLUME, SIZED RATHER THAN ASSUMED — `-199` Consequence 2 SAYS *"a write
     * on every detail open"*, SINGULAR, AND THAT IS WRONG IN THE STORY'S FAVOUR.**
     * `packages/domain/src/encryption/envelope.ts` fires `auditHook('decryptDek', …)` on **EVERY**
     * `decryptTier1` and there is ⛔ **NO DEK cache** (each ciphertext embeds its own DEK);
     * `createKmsAuditHook` (`apps/api/src/audit/audit-log-sink.ts`) routes each into the **SAME**
     * global-chain writer. ⇒ per detail open: **1** (deceased name) + **3 × accounts rendered** +
     * AC5's own line = **≈8** with both accounts (`-213` cl.1 rules both in) — and ⛔ **SEVEN of those
     * eight are INVISIBLE**, emitted by the crypto layer, ⛔ not by this function.
     * ⭐⭐ **AND IT IS ⛔ NOT NEW — story E ALREADY DOES THIS, SHIPPED**: its list decrypts two names
     * PER ROW, so routine browsing already takes the deployment-wide
     * `pg_advisory_xact_lock(AUDIT_CHAIN_LOCK_KEY)` today. ⇒ a **PRE-EXISTING condition this surface
     * AMPLIFIES**, ⛔ not a defect it introduces — ⭐ though it IS the first surface where a Tier-1
     * READ is the ordinary path. ⚠⛔ ⛔ Do ⛔ not "optimise" it by dropping the KMS hook: that hook is
     * the **FR-47** record of *which key opened which field*, and removing it to buy throughput trades
     * a **crypto audit obligation** for latency.
     *
     * ⛔⛔ **NOTHING DECRYPTED IS EVER LOGGED, AUDITED OR PUT IN AN EVENT PAYLOAD** — ⛔ not a holder
     * name, ⛔ not an account number, ⛔ not an IFSC. The audit context is the canonical identifier and
     * a COUNT.
     */
    async driveDetail(request: FastifyRequest): Promise<MemberDriveDetailResponse> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const now = deps.clock();
      // ⭐ The route's `params` schema has already parsed this — cast to the CONTRACT's own inferred
      // type rather than a hand-declared shape, the convention `public-pages/handlers.ts` uses for its
      // paginated routes and the member LIST adopted at its fourth review pass. ⛔ A hand-declared
      // `{ driveToken: string }` drifts silently if the route schema ever changes shape.
      const { driveToken } = request.params as MemberDriveDetailParams;

      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const result = await resolveDriveDetail(deps, scopeTx.tx, request, {
          memberIdStr,
          pariwarId,
          pariwarIdStr,
          driveToken,
          now,
        });
        ok = true;
        return result;
      } finally {
        // ⚠ `ok` stays false on a throw ⇒ the scope tx rolls back. This read performs ⛔ no writes, so
        // either close is correct for the DATA; a rollback simply records the request as failed.
        // ⭐ The AC5 audit line rides `deps.auditSink`, ⛔ not this transaction, so it is ⛔ not lost
        // by the rollback of a request that DID hand coordinates to a human before failing later.
        await closeScopeTx(scopeTx, ok);
      }
    },
  };
}

/**
 * Resolve ONE page of the member's drive list.
 *
 * ⭐ The domain read returns CIPHERTEXT for both names; the FORM decision and the decrypt happen
 * here, at the member-session-gated boundary, and ⛔ nowhere else.
 */
async function resolveDriveList(
  deps: AppDeps,
  tx: Db,
  request: FastifyRequest,
  ctx: {
    readonly pariwarId: ReturnType<typeof ids.pariwarId>;
    readonly page: number;
    readonly limit: number;
    readonly now: Date;
  },
): Promise<MemberDriveListResponse> {
  const { pariwarId, page, limit, now } = ctx;
  const offset = (page - 1) * limit;

  // [Review][Patch] — code review of 11b-15-member-drive-list-fourth-tab (2026-09-09), AMENDED in the
  // SECOND review pass: this was `Promise.all`. ⚠⛔ **THE FIRST PASS'S "protocol-multiplexing footgun"
  // FRAMING WAS UNVERIFIED, AND IS CORRECTED HERE** ([[feedback_negative_claims_checkable_in_repo]] —
  // checked, not assumed): `pg`'s `Client` queues queries issued on one connection and executes them
  // in ORDER regardless of how they're invoked, so two queries fired via `Promise.all` on the SAME
  // client were never actually unsafe or truly concurrent — `Promise.all` here bought no real latency
  // win in the first place, and this change is not a correctness fix. ⭐ Kept sequential anyway
  // because it says plainly what `pg` was already doing, rather than implying a parallelism this
  // client can't provide. ⛔⛔ **THE REAL, STILL-OPEN GAP:** pool state can change BETWEEN the two
  // statements under READ COMMITTED (this tx opens no stronger isolation level, matching every other
  // multi-statement read in this module), so `total` can disagree with `rows` with no snapshot
  // pinning — sequential execution does ⛔ NOT close this, and neither did `Promise.all`. ⭐ Recorded
  // as a disclosed, pre-existing, NOT-fixed-by-this-patch gap in `deferred-work.md`, ⛔ not silently
  // absorbed — the finding's own remediation text ("combine into one query or pin an explicit
  // snapshot") was not applied here; that is real follow-up work, not done in this pass.
  const rows = await poolDomain.listMemberPariwarDrives(tx, pariwarId, { limit, offset, now });
  const total = await poolDomain.countMemberPariwarDrives(tx, pariwarId);

  // ⭐ Story 8.16 — the presentation MODE, read ONCE for the whole page. The mode is per-PARIWAR and
  // this request serves exactly one Pariwar, so a read per row could only ever return the same
  // answer. `2026-09-02-181` cl.2 rules it an INPUT, ⛔ never a read inside a resolver.
  const presentationMode = await resolvePoolNamePresentationModeForRequest(tx, pariwarId);

  // ⭐ ONE bounded fan-out for BOTH Tier-1 decrypts, ⛔ never two passes and ⛔ never `Promise.all`
  // across ROWS. `DIRECTORY_DECRYPT_CONCURRENCY` caps in-flight KMS round-trips; the helper preserves
  // INPUT ORDER, which is what makes "page N is the same page N on every request" true.
  //
  // [Review][Patch] — code review of 11b-15-member-drive-list-fourth-tab (2026-09-09): the row
  // callback below runs up to TWO KMS decrypts concurrently via its own `Promise.all` (see below) —
  // ⇒ with `mapWithConcurrency` bounding ROWS at the full `DIRECTORY_DECRYPT_CONCURRENCY`, the
  // WORST-CASE in-flight KMS call count is `DIRECTORY_DECRYPT_CONCURRENCY × 2`, not
  // `DIRECTORY_DECRYPT_CONCURRENCY` — a cap this constant exists to enforce. ⭐ Halved here so the cap
  // holds even when every row on the page carries both ciphertexts.
  // ⚠⛔ [Review][Patch] — THIRD pass: this comment used to end *"a row with only one [ciphertext]
  // (the common case — many drives have no nominee bank account yet) still gets full parallelism
  // between rows"*. ⛔ THAT WAS FALSE — the halving is UNCONDITIONAL, so the common case runs at HALF
  // the row concurrency (4 of 8) and the sentence described a bound ⛔ nobody wrote. ⭐ The honest
  // trade is stated instead: a fixed, predictable ceiling is preferred to a per-row dynamic bound,
  // because the cap protects a SHARED external system and a bound that varies with page content is
  // one nobody can reason about at the KMS. ⛔ Do ⛔ not "restore" the lost parallelism without
  // raising the global cap deliberately.
  const items = await mapWithConcurrency(
    rows,
    Math.max(1, Math.floor(DIRECTORY_DECRYPT_CONCURRENCY / 2)),
    async (row) => {
    // [Review][Patch] — code review of 11b-15-member-drive-list-fourth-tab (2026-09-09): AC3's floor
    // rests on `confirmedPercentage`/`driveTargetInr` being populated on a `live` row and absent/null
    // everywhere else — `satisfiesMemberDriveLiveRowPairing` NAMES that invariant, and nothing
    // enforced it before a row reached the wire. ⭐ Checked HERE, before either name decrypt, using the
    // raw domain row's own fields — the fields this predicate reads are already on `row`, so there is
    // no reason to pay for two KMS round-trips on a row this check is about to reject anyway.
    //
    // ⚠⛔ **FAIL-LOUD, ⛔ NOT THE NARROWER PER-FIELD EXCEPTION** — [Review][Decision] resolved
    // 2026-09-09 (SECOND review pass): this is a STRUCTURAL fault (a domain-layer defect shipping a
    // malformed row), categorically different from a name decrypt failure. A decrypt failure is an
    // external system's transient fault that self-heals on retry and carries no information the
    // Panel has ruled sensitive; a pairing violation means the DOMAIN itself produced a row
    // `confirmedPercentage`/`driveTargetInr` gating was supposed to prevent — e.g. a `closed` row
    // leaking a live-only percentage, which is EXACTLY the roster-size-recovery channel
    // `2026-09-08-207` cl.1 closed. ⛔ Dropping just the bad row (the per-field pattern) would hide
    // that channel reopening rather than surface it — 5xx-ing the request is what gets it into
    // monitoring/alerts immediately, rather than silently shipping degraded-but-plausible data.
    // ⚠ CORRECTED 2026-12-26 (Story 11b.23, second code review) — "a decrypt failure is ... transient ... self-heals on retry" is
    // NOT ALWAYS TRUE, and the sentence above is kept only as the 2026-09-09 reasoning. A value read with the wrong field class
    // fails on every retry: the nominee's name on this very list did, from 11b.15 until 11b.23, and looked like "no bank details".
    // The per-name posture below (omit the name, keep the row) stands; what does not stand is reading a `null` name as proof of a
    // passing fault.
    // [Review][Patch] — THIRD pass: `driveTargetInr`'s null → ABSENT translation is written ⛔ ONCE
    // and reused by the wire entry below. ⚠ It used to appear TWICE — here and at the spread — so
    // changing one would have made the guard validate a shape the wire does ⛔ not carry.
    // ⭐ AND THE `as MemberDriveListEntry` CAST IS GONE: the predicate now takes a `Pick` of exactly
    // the three fields it reads, so this literal type-checks on its own merits and a fourth field
    // added to the predicate BREAKS THE BUILD here instead of silently arriving `undefined`.
    const driveTargetForWire = row.driveTargetInr === null ? undefined : row.driveTargetInr;
    if (
      !satisfiesMemberDriveLiveRowPairing({
        status: row.status,
        confirmedPercentage: row.confirmedPercentage,
        driveTargetInr: driveTargetForWire,
      })
    ) {
      request.log.error(
        { poolId: row.poolId, status: row.status },
        'drive-list: row violates the live-only confirmedPercentage/driveTargetInr pairing',
      );
      throw new Error(
        `member-drive-list: row for pool ${row.poolId} violates satisfiesMemberDriveLiveRowPairing`,
      );
    }

    // ── The DECEASED family's name AND the NOMINEE's name ─────────────────────────────────────
    // [Review][Patch] — code review of 11b-15-member-drive-list-fourth-tab (2026-09-09): the two
    // decrypts below used to `await` sequentially — one full KMS round-trip, THEN the second —
    // roughly doubling the per-row decrypt latency across a page for no reason: the two ciphertexts
    // are independent and neither result depends on the other. ⭐ `Promise.all` here is the SAME
    // bounded-fan-out discipline the surrounding `mapWithConcurrency` call already applies across
    // ROWS, now applied across the two independent decrypts WITHIN one row — halved above so the two
    // levels of fan-out together stay inside the ONE global cap.
    const [deceasedMemberName, nomineeName] = await Promise.all([
      (async (): Promise<string | null> => {
        // ⚠⛔⛔ **⛔ NO PUBLICATION-BASIS GATE HERE, AND ITS ABSENCE IS RULED** — `2026-09-04-198`
        // **cl.1**: the member path takes the configured **FORM** and ⛔ NOT the publication
        // **BASIS**. ⇒ ⭐ a member sees a name ALWAYS, including on a drive where the basis is
        // unsatisfied and the public page names nobody. ⛔ Do ⛔ not "harden" this by conjoining
        // `NAME_PUBLICATION_AUTHORISED` — that would be a REGRESSION, and it is the exact question
        // Task 1b ruled.
        if (row.deceasedNameCiphertext === null) return null;
        // [Review][Patch] — code review of 11b-15-member-drive-list-fourth-tab, FOURTH pass
        // (2026-09-10): the `catch` below used to wrap the decrypt call AND every line after it
        // (the sentinel check, `resolveMemberFacingDeceasedName`, `.trim()`). A genuine bug in any
        // of THOSE — not the decrypt — would be swallowed here and logged as a "decrypt failed"
        // warning, contradicting this very function's own fail-loud doc-block for structural
        // faults. ⇒ the `catch` is narrowed to the decrypt call ONLY; everything downstream of a
        // successful decrypt runs outside it and a bug there throws, same as it does everywhere
        // else in this handler.
        let storedName: string;
        try {
          storedName = await decryptKycField(row.deceasedNameCiphertext, pariwarId, deps.encryption);
        } catch (err) {
          // ⭐ OMIT THE NAME, ⛔ KEEP THE ROW. ⚠⛔ This is AC3's floor in the fail-soft: the PUBLIC
          // index keeps a nameless row, so dropping one here would show a member LESS than a
          // stranger — the `-189` cl.3 inversion this story exists to prevent. ⛔ It is also the
          // deliberate INVERSE of the Yogdaan Bahi, which omits such a row (there a row with no
          // name has no purpose; here it still carries the drive). ⭐ THE DELIBERATE, NARROWER
          // fail-soft EXCEPTION named in this function's own doc-block above: ONE field degrades,
          // ⛔ never the page.
          request.log.warn(
            { err, poolId: row.poolId },
            'drive-list: deceased name decrypt failed — omitting the NAME, keeping the row',
          );
          return null;
        }
        // ⭐⛔ `resolveMemberFacingDeceasedName`, ⛔ NEVER `resolvePublicMemberName`. The two share
        // the stored mode and the form rule and differ ⛔ only in ABSENCE behaviour: the public
        // omits a mononym under `shielded_name` (a privacy protection on a directory), the member
        // SHOWS it (omitting a member's own drive row would be a functional regression — `8-16`
        // Trap 5). ⛔ And ⛔ never a literal name form: `2026-08-19-136` cl.1 fails any build
        // whose name form cannot be changed without a code change.
        // ⭐⭐ THE ERASURE BACKSTOP — [Review][Decision→Patch], code review of
        // 11b-15-member-drive-list-fourth-tab (2026-09-09), THIRD pass, ruled by BigDev.
        // ⚠⛔⛔ **`anonymizeMember` OVERWRITES `name_ciphertext` IN PLACE WITH AN *ENCRYPTED*
        // `[anonymized]` SENTINEL** (`member/anonymize.ts:70,107`) and RETAINS the row ⇒ the
        // decrypt SUCCEEDS and the sentinel would render VERBATIM where a family name belongs.
        // ⛔ ⛔ NEITHER arm of `resolveMemberFacingDeceasedName` filters it: `full_name` returns it
        // as-is, and `shielded_name`'s MONONYM arm returns it too (`splitFirstNameLastInitial`
        // yields a NON-EMPTY `firstName`) ⇒ the `.trim() || null` guard below does ⛔ not catch it
        // either, and the ratified a11y sentence would read *"[anonymized], Closed. 12
        // contributions confirmed."*
        // ⭐⭐ **THIS IS ⛔ NOT A NEW RULE — IT IS AN UNSWEPT ONE.** `pool-contributors`, ⭐ IN THIS
        // SAME FILE, has carried this exact backstop all along (`fullName ===
        // memberDomain.ANONYMIZED_SENTINEL`, further down), under a doc-block calling it *"the
        // ONLY check in this path that is snapshot-independent"*. ⇒ reachability is ⛔ not
        // hypothetical: the codebase already defends it unconditionally, TOCTOU-style, *"whatever
        // the batched state read decided"*.
        // ⚠⛔ **THE REMEDY DIVERGES FROM THAT SIBLING DELIBERATELY, AND ⛔ MUST NOT BE "ALIGNED".**
        // `pool-contributors` OMITS the row — a contributor can be dropped. Here the erased member
        // ⭐ IS the drive: omitting the row would hide a WHOLE DRIVE from every member of the
        // Pariwar and put `total` at odds with what is shown. ⇒ the drive stays, the NAME goes —
        // the row falls through this surface's existing, already-tested nameless path
        // (`poolLetterCode` visible, `row.a11y.no_family` announced).
        // ⛔ And ⛔ do ⛔ not "repair" this by rendering a marker row — the sibling's own warning.
        // ⚠ ANNOTATED 2026-09-19 (Story 11b.21, `#decision-2026-09-19-224`): `pool-contributors` no longer
        //   OMITS the row — after `2026-09-18-222` it KEEPS it as `{ name: null }` (a placeholder), and its
        //   batched state read is gone (D7). The two surfaces now converge: the ROW stays, the NAME goes.
        if (storedName === memberDomain.ANONYMIZED_SENTINEL) {
          request.log.warn(
            { poolId: row.poolId },
            'drive-list: erasure sentinel reached the decrypt — rendering the drive NAMELESS (state read was stale)',
          );
          return null;
        }
        const resolved = notifications.resolveMemberFacingDeceasedName(presentationMode, storedName);
        // ⚠ `.trim() || null`, ⛔ not `=== ''` — a whitespace-only name passes the contract's
        // `.min(1)`, arrives TRUTHY so the client's fallback never fires, and renders a visually
        // BLANK row where the design says otherwise (the 11a.3 finding).
        return resolved.trim() || null;
      })(),
      (async (): Promise<string | null> => {
        // ── The NOMINEE's name (Trustee-ratified `2026-09-07-205` cl.1, `pii_tier: 1`) ─────────
        // ⚠⛔ IT RIDES THE **SAME** BOUNDED MAP, ⛔ never a second pass. ⭐ ONE extra `decryptDek`
        // per row that has an account — ⛔ not two: this LIST row renders the holder name in a
        // SUMMARY slot with room for ⛔ no second value, so the domain read returns exactly ONE
        // ciphertext and decrypting the second would be a Tier-1 decrypt with ⛔ no authorising
        // purpose ON THIS SURFACE.
        // ⚠⛔⛔ **THE OLD GROUND — *"EQUAL destinations for the SAME nominee"* — IS ⛔ FALSE AND IS
        // SUPERSEDED** (`#decision-2026-09-13-215`): `claim_nominee_bank_accounts` carries ⛔ no FK to
        // `member_nominees`, ⛔ no `nominee_rank` and ⛔ no holder-name-must-match rule (DDL `0056`)
        // ⇒ the accounts are a **claim-scoped payment channel** and two DIFFERING holder names are a
        // **LEGITIMATE STATE**. ⭐ The one-decrypt BEHAVIOUR here stays CORRECT (`-215` §4) — ⛔ only
        // its justification changes. ⚠ The DETAIL surface decrypts both, and that is ⛔ not a reversal. ⛔⛔ THERE IS ⛔ NO SECOND GATE ON IT, AND THAT IS RULED:
        // `-190` cl.2 published the nominee name and `-205` cl.9 records that narrowing it by
        // claim OUTCOME would be a NEW suppression rule ⛔ nobody has ruled. ⛔ Do ⛔ not invent one
        // here.
        if (row.nomineeAccountHolderNameCiphertext === null) return null;
        // [Review][Patch] — code review of 11b-15-member-drive-list-fourth-tab, FOURTH pass
        // (2026-09-10): narrowed to match the deceased-name IIFE above — the `catch` covers ONLY
        // the decrypt call, not `.trim()`.
        let decrypted: string;
        try {
          decrypted = await decryptNomineeBankField(
            row.nomineeAccountHolderNameCiphertext,
            pariwarId,
            deps.encryption,
          );
        } catch (err) {
          request.log.warn(
            { err, poolId: row.poolId },
            'drive-list: nominee name decrypt failed — omitting the NAME, keeping the row',
          );
          return null;
        }
        return decrypted.trim() || null;
      })(),
    ]);

    const entry = {
      deceasedMemberName,
      nomineeName,
      poolLetterCode: poolDomain.poolLetterCode(row.poolIndex),
      poolCanonicalIdentifier: row.poolCanonicalIdentifier,
      publicToken: row.publicToken,
      status: row.status,
      closedAt: row.driveClosedAt === null ? null : row.driveClosedAt.toISOString(),
      // ⚠ `.trim() || null`, ⛔ not `=== ''` — same reason as the names above.
      district: row.district?.trim() || null,
      confirmedContributionCount: row.confirmedContributionCount,
      confirmedPercentage: row.confirmedPercentage,
      // ⭐⭐ लक्ष्य — ⚠⛔ **SPREAD, ⛔ NOT ASSIGNED**: the key is **ABSENT** when the Pariwar has not
      // revealed the figure to MEMBERS, ⛔ never `null` (the 11b.11 shape, mirroring the public
      // index exactly). ⭐ `resolveDriveTargetVisibility`'s absent-row default is FAIL-CLOSED ⇒
      // ⛔ absent for every Pariwar at launch, and ⛔ that is correct rather than a gap.
      ...(driveTargetForWire === undefined ? {} : { driveTargetInr: driveTargetForWire }),
      // ⭐ Returned from the domain read's own `deliveredTotal`; ⛔⛔ no second `× fixedAmount` here
      // ([[project_amount_raised_canonical_producer]]).
      amountRaisedInr: row.amountRaisedInr,
      fundingOutcome: row.fundingOutcome,
    };

    return entry;
    },
  );

  return { items, page, limit, total };
}

/**
 * ⭐⭐ Resolve ONE drive's member-facing detail — Story 11b.17.
 *
 * ⭐ The domain read returns **CIPHERTEXT** for the deceased name and for all three Tier-1 coordinates
 * on each account; the FORM decision, the decrypt and the AUDIT LINE happen **HERE**, at the
 * member-session-gated boundary, and ⛔ nowhere else.
 */
async function resolveDriveDetail(
  deps: AppDeps,
  tx: Db,
  request: FastifyRequest,
  ctx: {
    readonly memberIdStr: string;
    readonly pariwarId: ReturnType<typeof ids.pariwarId>;
    readonly pariwarIdStr: string;
    readonly driveToken: string;
    readonly now: Date;
  },
): Promise<MemberDriveDetailResponse> {
  const { memberIdStr, pariwarId, pariwarIdStr, driveToken, now } = ctx;

  // ⚠⛔⛔ **A NUL BYTE IN THE TOKEN IS A 404, ⛔ NOT A 500 — AND THIS GUARD IS ⛔ NOT DECORATION.**
  // ⭐ VERIFIED LIVE (2026-09-14 Group-B review): `MemberDriveDetailParams` is `.min(1).max(200)` with
  // ⛔ NO charset guard, so a percent-encoded NUL decodes to a 1-character string that PASSES the route
  // schema and is bound into `eq(pools.publicToken, …)`. Postgres then raises
  // `22021 invalid byte sequence for encoding "UTF8": 0x00` — a THROW, ⛔ not a `null` return — so it
  // escapes the `row === null` mapping below, rolls the scope tx back and 500s. ⚠ ⛔ Any authenticated
  // member could fire it at will, on the path whose own doc-block promises a 404 for a malformed token.
  // ⛔⛔ **THE FIX IS DELIBERATELY ⛔ NOT A TIGHTER PARAM REGEX.** A charset/format constraint on
  // `MemberDriveDetailParams` would turn every malformed token into a **400** and re-introduce the
  // shape distinction AC3 forbids ⇒ ⭐ the guard belongs HERE, answering the SAME 404 as every other
  // unresolvable address ([[feedback_closure_language_precision]] — ⛔ a 404 for a different reason is
  // still the same answer, and that is the point).
  // ⚠ A public token is 22 chars of base64url (`public-token.ts`) ⇒ ⛔ nothing legitimate carries a NUL.
  if (driveToken.includes('\u0000')) {
    throw new NotFoundError('Drive not found', 'member_drive_detail.not_found');
  }

  const row = await poolDomain.readMemberDriveDetail(tx, pariwarId, driveToken, { now });
  // ⭐⭐ FIVE CASES, ⛔ ONE ANSWER — see the accessor's doc-block. ⛔⛔ Do ⛔ NOT split them into
  // distinguishable responses: *"real drive, wrong token"* answering differently from *"no such
  // drive"* would confirm which addresses name something, i.e. it would hand back exactly the
  // enumeration signal Story 11b.10's token was introduced to remove. ⛔ And ⛔ NOT a 403 for the
  // cross-Pariwar case — a 403 is itself the oracle (family 12; the helpdesk 404-not-403 precedent,
  // [[project_helpdesk_member_surface_102]]).
  if (row === null) {
    throw new NotFoundError('Drive not found', 'member_drive_detail.not_found');
  }

  // ⭐ Story 8.16 — the presentation MODE, read ONCE. The mode is per-PARIWAR and this request serves
  // exactly one drive in one Pariwar. `2026-09-02-181` cl.2 rules it an INPUT, ⛔ never a read inside
  // a resolver.
  const presentationMode = await resolvePoolNamePresentationModeForRequest(tx, pariwarId);

  // ⚠⛔ **THE PAIRING IS CHECKED BEFORE ANY KMS ROUND TRIP**, on the raw domain row's own fields — the
  // member LIST's own third-pass shape. ⛔ There is no reason to pay for eight decrypts on a payload
  // this check is about to reject.
  // ⚠⛔ **FAIL-LOUD, ⛔ NOT THE NARROWER PER-FIELD EXCEPTION.** A pairing violation means the DOMAIN
  // produced a payload `confirmedPercentage`/`driveTargetInr` gating was supposed to prevent — a
  // `closed` drive leaking a live-only percentage is EXACTLY the roster-size-recovery channel
  // `2026-09-08-207` cl.1 closed, and a `closed` drive leaking लक्ष्य is the DISCLOSURE defect
  // `-211` Consequence 4 names. ⛔ Degrading silently would HIDE that channel reopening rather than
  // surface it.
  // ⭐ The `null → ABSENT` translation is written ⛔ ONCE and reused by the response below; it used to
  // appear twice on the sibling surface, so changing one made the guard validate a shape the wire did
  // ⛔ not carry.
  const driveTargetForWire = row.driveTargetInr === null ? undefined : row.driveTargetInr;
  if (
    !satisfiesMemberDriveDetailLivePairing({
      status: row.status,
      confirmedPercentage: row.confirmedPercentage,
      driveTargetInr: driveTargetForWire,
    })
  ) {
    request.log.error(
      { poolId: row.poolId, status: row.status },
      'drive-detail: payload violates the live-only confirmedPercentage/driveTargetInr pairing',
    );
    throw new Error(
      `member-drive-detail: pool ${row.poolId} violates satisfiesMemberDriveDetailLivePairing`,
    );
  }

  // ── The DECEASED family's name ────────────────────────────────────────────────────────────────
  const deceasedMemberName = await resolveDetailDeceasedName(deps, request, {
    pariwarId,
    poolId: row.poolId,
    presentationMode,
    ciphertext: row.deceasedNameCiphertext,
  });

  // ── ⭐⭐ THE NOMINEE'S COMPLETE, UNMASKED BANKING COORDINATES ─────────────────────────────────
  // ⚠⛔ **BOTH ACCOUNTS, AND IT IS ⛔ NOT A REVERSAL OF THE LIST'S ONE-DECRYPT RULE** (`-213` cl.1):
  // that rule governs the HOLDER NAME, which the list renders in a SUMMARY slot with room for ⛔ no
  // second value ⇒ a second decrypt buys ⛔ nothing THERE.
  // ⚠⛔⛔ **⛔ NOT because it is *"the SAME nominee"* twice — that ground is FALSE**
  // (`#decision-2026-09-13-215`: ⛔ no FK, ⛔ no `nominee_rank`, ⛔ no match rule ⇒ two DIFFERING holder
  // names are a LEGITIMATE state). ⛔ Do ⛔ not restore the equality reading.
  // ⭐ Here `accountNumber` and `ifsc` **DIFFER** per account ⇒ the second decrypt
  // returns information the first does ⛔ not carry, under the purpose `-199` already granted — and
  // the money **can have gone to both** (*"EQUAL payment destinations, the donor's choice"*), so
  // rendering one would be **incomplete by construction**.
  // ⛔⛔ The list's and the pay screen's one-decrypt behaviour is CORRECT and is ⛔ not touched.
  //
  // ⚠ `Promise.all` across at most TWO accounts × THREE fields — ⛔ no `mapWithConcurrency` cap is
  // owed: `DIRECTORY_DECRYPT_CONCURRENCY` exists to bound a PAGE of rows, and this surface's bound is
  // structural, ⛔ not a policy number.
  // ⚠⛔ **THE BOUND IS THE `CHECK`, ⛔ NOT THE COMPOSITE PK** (corrected 2026-09-14). This comment read
  // *"the composite PK admits at most two accounts"* — ⛔ FALSE: a PK on `(claim_case_id, account_rank)`
  // admits **one row per distinct rank**, i.e. as many rows as the column's domain allows. ⭐ What
  // actually bounds it is `claim_nominee_bank_accounts_account_rank_check` —
  // `CHECK (account_rank IN (1, 2))` (`migrations/0056`) — a **DIFFERENT OBJECT**, and the one a future
  // widening would touch. ⚠ The conclusion (⛔ no cap owed) is unchanged; ⛔ the cited reason was wrong,
  // and a reader widening the CHECK would have found the PK sentence still literally true.
  const fieldLog = (rank: number, field: string) => (err: unknown) =>
    request.log.error(
      { err, account_rank: rank, field, poolId: row.poolId },
      'drive-detail: nominee-account field decrypt failed — sentinel',
    );

  const nomineeAccounts: MemberDriveNomineeAccountView[] = await Promise.all(
    row.nomineeAccounts.map(async (account): Promise<MemberDriveNomineeAccountView> => {
      const [accountHolderName, accountNumber, ifsc] = await Promise.all([
        decryptNomineeBankFieldSoft(
          account.accountHolderNameCiphertext,
          pariwarIdStr,
          deps.encryption,
          fieldLog(account.accountRank, 'accountHolderName'),
        ),
        decryptNomineeBankFieldSoft(
          account.accountNumberCiphertext,
          pariwarIdStr,
          deps.encryption,
          fieldLog(account.accountRank, 'accountNumber'),
        ),
        decryptNomineeBankFieldSoft(
          account.ifscCiphertext,
          pariwarIdStr,
          deps.encryption,
          fieldLog(account.accountRank, 'ifsc'),
        ),
        // ⛔⛔ **THERE IS ⛔ NO FOURTH DECRYPT HERE, AND THAT IS RULED.** The `nominee-accounts`
        // handler performs one for the VPA under `2026-09-10-212` **cl.2** — ⭐ that clause put the
        // UPI ID on the **PAYMENT screen**, option (D), and ⛔ explicitly ⛔ NOT on this page, on
        // ⛔ any drive, in ⛔ any stage. ⭐ The domain read does ⛔ not even project `vpaCiphertext`,
        // so there is ⛔ nothing here to decrypt — the exclusion is STRUCTURAL, ⛔ not remembered.
      ]);
      return {
        rank: account.accountRank,
        accountHolderName,
        accountNumber,
        ifsc,
        // ⚠⛔ **`bank_name` IS `text NOT NULL` WITH ⛔ NO NON-EMPTY CHECK ⇒ `''` IS REACHABLE**, and
        // `''` is the exact value that once 500'd the whole public transparency page against a
        // `z.string().min(1)`. ⚠ `.trim()` is the EMPTINESS TEST only: a whitespace-only value satisfies
        // `.min(1)`, so there is no 500, but it renders VISUALLY BLANK (the 11a.3 `district` lesson).
        // ⛔ The value is ⛔ not trimmed on the way OUT, so a bank name with real leading/trailing
        // spacing is shown as stored.
        //
        // ⭐⭐ **`null`, ⛔ NOT THE SENTINEL — `#decision-2026-09-14-217` cl.2 (Trustee-ratified, DR + KB),
        // option (B).** An unrecorded bank name OMITS ITS ROW, exactly as `branch` below already does.
        // ⚠⛔⛔ **THIS LINE USED TO SHIP `NOMINEE_BANK_DECRYPT_FAILED_SENTINEL` AND THAT WAS A FALSE
        // STATEMENT** (Group-B review finding, 2026-09-14): `bank_name` is ⛔ **never encrypted**, so the
        // sentinel reported a **crypto failure that did not happen** — and `fieldLog` ⛔ never fires on
        // this branch, so a blank data-entry field was **indistinguishable from a KMS fault in the UI
        // AND in the logs**. ⭐ The `branch` arm eight lines below stated the governing rule all along:
        // *"a sentinel here would report a failure that did not happen."*
        // ⛔⛔ The three Tier-1 coordinates ABOVE keep the sentinel — ⭐ for them the failure is REAL.
        bankName: account.bankName.trim().length > 0 ? account.bankName : null,
        // ⚠⛔⛔ **`branch` IS ⛔ NOT `bankName`'s TWIN — ⛔ DO ⛔ NOT WRITE ONE GUARD FOR BOTH.** The
        // column is GENUINELY NULLABLE ⇒ a `null` is an **ORDINARY ABSENT OPTIONAL**, ⛔ not a fault
        // and ⛔ not a decrypt failure. ⭐ The surface **OMITS THE ROW**; a sentinel here would report
        // a failure that did not happen. ⚠ `.trim() || null` (⛔ not `=== ''`) for the same reason
        // the names take it: a whitespace-only branch passes `.min(1)` and renders blank.
        branch: account.branch === null ? null : account.branch.trim() || null,
      };
    }),
  );

  // ── ⭐⭐ AC5 — EXACTLY ONE AUDIT LINE, PER DETAIL OPEN ───────────────────────────────────────
  // ⛔ **NOT one per coordinate read** — AC4 renders FIVE coordinates × TWO accounts = TEN of those,
  // and a per-coordinate rule would take the deployment-wide advisory lock ten times on the ordinary
  // browsing path (≈17 lines per open instead of ≈8). ⭐ ONE line, ONE open.
  // ⚠⛔ **A NAMED DEPARTURE** from `writeAppealReversalDisclosureAudit` (removed by Story 6.39c)'s anonymous posture — see the
  // handler's doc-block; this is ATTRIBUTED and HIGH-VOLUME, and both halves are argued rather than
  // inherited.
  // ⛔⛔ **THE CONTEXT NAMES THE CANONICAL IDENTIFIER, ⛔ NEVER THE PUBLIC TOKEN** — a token in the
  // durable audit chain *"would additionally write a live public ADDRESS"* there. ⚠ AC8 deliberately
  // puts that same token on a member's SCREEN; the rule fenced here is *"⛔ not in the DURABLE AUDIT
  // CHAIN"*, ⛔ not *"⛔ nowhere"*, and the asymmetry is survivable because `rotatePoolPublicToken`
  // exists. ⛔ Do ⛔ not "reconcile" the two.
  // ⛔ And ⛔ NEVER a decrypted coordinate, in any field, ever.
  // ⚠⛔⛔ **`resourceLocator` IS WHAT MAKES AC5 TRUE — ⛔ `context` ALONE DOES ⛔ NOT.**
  // ⭐ `audit_log_entries` has ⛔ **NO context column**: `authEventToAuditInput` SHA-256-HASHES
  // `event.context` into `request_payload_hash` (`audit-log-sink.ts`), and the locator otherwise
  // defaults to the constant `user:<actorId>`. ⇒ ⛔ **WITHOUT THE LINE BELOW, TWO OPENS BY THE SAME
  // MEMBER OF TWO DIFFERENT FAMILIES' DRIVES PRODUCE BYTE-IDENTICAL DURABLE ROWS** and the chain
  // cannot answer *"which family's coordinates did this member read"* — the ⛔ one question AC5 and
  // Trap 2 exist to make answerable. ⚠ That is exactly how this shipped, and the covering test could
  // ⛔ not see it because it asserts the IN-MEMORY `CapturingAuditSink`, which retains `context`
  // (2026-09-14 Group-B review finding).
  // ⚠ The file already stated the mechanism 100 lines above the new sink entry — *"THE LINE IS A
  // COUNTER, ⛔ NOT A FORENSIC RECORD … ⛔ Never describe this event as carrying the query context"*
  // (`audit-sink.ts`) — ⭐ the claim, ⛔ not the sink, was the thing that was wrong.
  // ⭐ `writeAppealReversalDisclosureAudit` (removed by Story 6.39c) (`public-pages/handlers.ts`) is the precedent AC5 itself
  // names, and IT uses a real locator; this line adopts the same half it had dropped.
  //
  // ⛔⛔ **LOWERCASED DELIBERATELY, ⛔ NOT COSMETICALLY.** `RESOURCE_LOCATOR_PATTERN` is
  // `/^[a-z0-9][a-z0-9:_.-]{0,127}$/` — a bare `P-2026-09-001` **FAILS the guard** and is DISCARDED
  // back to `user:<actorId>` **with only a console line** ⇒ the fix would look applied and ⛔ not be.
  // ⚠⛔ ⛔ NEVER the public token here — a live public ADDRESS in the durable chain is what AC5
  // forbids; ⭐ the CANONICAL IDENTIFIER is the operational key and carries ⛔ no address.
  // ⛔ And ⛔ NEVER a decrypted coordinate, in any field, ever.
  emitAuthAudit(deps, request, 'member_drive_detail.coordinates_viewed', {
    actorId: memberIdStr,
    pariwarId: pariwarIdStr,
    resourceLocator: `pool:${row.poolCanonicalIdentifier.toLowerCase()}`,
    context: {
      pool_canonical_identifier: row.poolCanonicalIdentifier,
      nominee_accounts: nomineeAccounts.length,
    },
  });

  return {
    poolLetterCode: poolDomain.poolLetterCode(row.poolIndex),
    poolCanonicalIdentifier: row.poolCanonicalIdentifier,
    publicToken: row.publicToken,
    deceasedMemberName,
    // ⚠ `.trim() || null`, ⛔ not `=== ''` — a whitespace-only name passes the contract's `.min(1)`,
    // arrives TRUTHY so the client's fallback never fires, and renders a visually BLANK line (11a.3).
    // ⭐ The NOMINEE name on this surface is the account holder's, decrypted above; the wire field is
    // the FIRST account's, matching the member list's own `nomineeName` semantics and the public
    // page's single `nominee_account_holder_name`. ⛔ It carries ⛔ NO gate, and that is RULED
    // (`-190` cl.2 published it; `-205` cl.9 records that narrowing it by claim OUTCOME would be a
    // NEW suppression rule ⛔ nobody has ruled).
    // ⭐ THE SURFACES ARE SYMMETRIC: the public index, the member LIST, the public drive page and this one all read the first
    // account's holder name under `claim_nominee_bank`, the class the only writer uses. The `member ≥ public` comparison compares
    // this field. ⚠ 2026-12-26 (Story 11b.23): until then the two lists read it as `member_kyc`, so they showed no name on any
    // real drive. This surface was always correct.
    // ⚠⛔ A decrypt-failure SENTINEL is ⛔ NOT a name — it is surfaced per-account above, and the
    // summary field reports ABSENCE rather than shipping the sentinel where a name belongs.
    nomineeName: resolveSummaryNomineeName(nomineeAccounts),
    status: row.status,
    closedAt: row.driveClosedAt === null ? null : row.driveClosedAt.toISOString(),
    district: row.district?.trim() || null,
    confirmedContributionCount: row.confirmedContributionCount,
    confirmedPercentage: row.confirmedPercentage,
    // ⭐⭐ लक्ष्य — ⚠⛔ **SPREAD, ⛔ NOT ASSIGNED**: the key is **ABSENT** when withheld, ⛔ never
    // `null` (the 11b.11 shape, `-205` cl.9). ⭐ `resolveDriveTargetVisibility`'s absent-row default is
    // FAIL-CLOSED ⇒ ⛔ absent for every Pariwar at launch, and ⛔ that is CORRECT rather than a gap.
    ...(driveTargetForWire === undefined ? {} : { driveTargetInr: driveTargetForWire }),
    // ⭐ Returned from the domain read's own `deliveredTotal`; ⛔⛔ no second `× fixedAmount` here
    // ([[project_amount_raised_canonical_producer]]).
    amountRaisedInr: row.amountRaisedInr,
    fundingOutcome: row.fundingOutcome,
    nomineeAccounts,
  };
}

/**
 * ⭐ The drive's summary nominee name — the FIRST account's holder name, or `null`.
 *
 * ⚠⛔ **A DECRYPT SENTINEL IS ⛔ NOT A NAME.** `decryptNomineeBankFieldSoft` returns a DISTINCT
 * `[unavailable — could not be shown]` string rather than throwing, which is right for the per-account
 * block (the member is choosing between two accounts and needs to know which field failed) — ⛔ but
 * shipping it in the drive's summary *name* slot would put a bracketed error string where the
 * bereaved family's nominee belongs, and the `member ≥ public` comparison would then compare a
 * sentinel against a real public name. ⇒ ⭐ the summary reports **ABSENCE**, which is a state this
 * field already has (`null` = the claim's bank details were ⛔ never collected, 6.8 AC3).
 *
 * ⚠ `.trim() || null` — a whitespace-only plaintext passes `.min(1)` and renders visually BLANK.
 */
function resolveSummaryNomineeName(
  accounts: readonly MemberDriveNomineeAccountView[],
): string | null {
  const first = accounts[0];
  if (first === undefined) return null;
  if (first.accountHolderName === NOMINEE_BANK_DECRYPT_FAILED_SENTINEL) return null;
  return first.accountHolderName.trim() || null;
}

/**
 * ⭐ The DECEASED family's name for the detail — decrypted, form-resolved, erasure-backstopped.
 *
 * ⛔⛔ **`resolveMemberFacingDeceasedName`, ⛔ NEVER `resolvePublicMemberName`.** The two share the
 * stored mode and the form rule and differ ⛔ only in **ABSENCE** behaviour: the public **OMITS** a
 * mononym under `shielded_name` (a privacy protection on a directory, failing CLOSED to `''`), the
 * member **SHOWS** it. ⇒ reusing the public one would **DROP A MEMBER'S OWN DRIVE** (`8-16` Trap 5).
 * ⚠ The warning lives in the DOMAIN file `packages/domain/src/pool/member-drive-list.ts`, ⛔ **not**
 * the contracts file of the same basename — footgun #1 sitting inside the very rule that warns about
 * it.
 *
 * ⚠⛔⛔ **⛔ NO PUBLICATION-BASIS GATE, AND ITS ABSENCE IS RULED** — `2026-09-04-198` **cl.1**: the
 * member path takes the configured **FORM** and ⛔ **NOT** the publication **BASIS**. ⇒ a member sees
 * a name ALWAYS, including on a drive where the basis is unsatisfied and the public page names
 * nobody. ⛔ Do ⛔ not "harden" this by conjoining `NAME_PUBLICATION_AUTHORISED` — that would be a
 * REGRESSION.
 *
 * ⭐⭐ **THE ERASURE BACKSTOP (AC11).** `anonymizeMember` overwrites `name_ciphertext` **IN PLACE**
 * with an *encrypted* `[anonymized]` sentinel and **RETAINS** the row ⇒ the decrypt **SUCCEEDS** and
 * the sentinel would render **VERBATIM** where a family name belongs. ⛔ ⛔ NEITHER arm of
 * `resolveMemberFacingDeceasedName` filters it, and the `.trim() || null` guard does ⛔ not catch it
 * either. ⚠⛔ **THE REMEDY DIVERGES BY SURFACE AND ⛔ MUST NOT BE "ALIGNED"**: `pool-contributors`
 * OMITS the row, because a contributor can be dropped; here the erased member ⭐ **IS** the drive, so
 * the **DRIVE STAYS and the NAME GOES** — the drive-list's remedy, ⛔ not the contributor list's.
 * ⛔ And ⛔ do ⛔ not "repair" it by rendering a marker.
 * ⚠ ANNOTATED 2026-09-19 (Story 11b.21): `pool-contributors` no longer OMITS the row — it keeps it as
 * `{ name: null }` (`2026-09-18-222`). The remedies now agree: the row stays, the name goes.
 *
 * ⭐ **THE NARROWER FAIL-SOFT EXCEPTION, DELIBERATELY:** a failed decrypt omits the NAME and ⛔ keeps
 * the DRIVE. ⚠ The `catch` wraps the **decrypt call ONLY** — a bug downstream of a successful decrypt
 * throws, same as everywhere else in this module (the member list's fourth-pass narrowing).
 */
async function resolveDetailDeceasedName(
  deps: AppDeps,
  request: FastifyRequest,
  args: {
    readonly pariwarId: ReturnType<typeof ids.pariwarId>;
    readonly poolId: string;
    readonly presentationMode: Parameters<
      typeof notifications.resolveMemberFacingDeceasedName
    >[0];
    readonly ciphertext: string | null;
  },
): Promise<string | null> {
  const { pariwarId, poolId, presentationMode, ciphertext } = args;
  if (ciphertext === null) return null;

  let storedName: string;
  try {
    storedName = await decryptKycField(ciphertext, pariwarId, deps.encryption);
  } catch (err) {
    request.log.warn(
      { err, poolId },
      'drive-detail: deceased name decrypt failed — omitting the NAME, keeping the DRIVE',
    );
    return null;
  }

  if (storedName === memberDomain.ANONYMIZED_SENTINEL) {
    request.log.warn(
      { poolId },
      'drive-detail: erasure sentinel reached the decrypt — rendering the drive NAMELESS (state read was stale)',
    );
    return null;
  }

  const resolved = notifications.resolveMemberFacingDeceasedName(presentationMode, storedName);
  // ⚠ `.trim() || null`, ⛔ not `=== ''` — a whitespace-only name passes the contract's `.min(1)`,
  // arrives TRUTHY so the client's fallback never fires, and renders a visually BLANK line (11a.3).
  return resolved.trim() || null;
}

const CONTRIBUTOR_LIST_UNASSIGNED: PoolContributorListResponse = { assigned: false };

/**
 * The Live Contributor List pipeline (Story 8.3; AC1/AC2/AC5/AC6). Reuses steps (1)-(5) via
 * {@link resolveMemberLivePool} (shared with the 8.2 card), then:
 *   (6) `listConfirmedContributorsForPool` → the CONFIRMED member IDs (confirmed-only; empty today — D2),
 *   (7) decrypt each confirmed member's OWN KYC name (member-session layer, D4) → first+last-initial,
 *       ⚠ SUPERSEDED 2026-09-19 by Story 11b.21 / `-222`: → the MODE-RESOLVED name, or `null` for a
 *       withheld one; every confirmed row is KEPT, in producer order (`#decision-2026-09-19-224`),
 *   (8) `computePendingAggregate` (roster − confirmed — the AGGREGATE signal, D3),
 *   (9) pool identity (letter code + curated name fallback, reused from the 8.2 card).
 * Throws on any malformed/absent input — the caller fail-softs to `{ assigned:false }`.
 */
async function resolveContributorList(
  deps: AppDeps,
  tx: Db,
  request: FastifyRequest,
  ctx: ResolveCtx,
): Promise<PoolContributorListResponse> {
  const { pariwarId } = ctx;

  // Steps (1)-(5): the shared assigned-live-pool resolution.
  const chosen = await resolveMemberLivePool(tx, request, ctx);
  if (chosen === null) return CONTRIBUTOR_LIST_UNASSIGNED;
  const { pool, poolCount, cycleId } = chosen;

  // (6) The CONFIRMED contributors — sources EXCLUSIVELY from `contribution.confirmed` (AC1/AC4). The
  //     confirmed-only guard is in the domain read (no status/state param). LIVE since Story 9.4/9.5 —
  //     the Epic-9 matcher is the producer (`reconciliation/matcher-write.ts` → `appendConfirmedContribution`).
  const confirmed = await contributionDomain.listConfirmedContributorsForPool(tx, {
    pariwarId,
    cycleId,
    poolId: pool.poolId,
  });

  // ⭐ Story 11b.21 — the presentation MODE, read ONCE for the whole list (`2026-09-02-181` cl.2: an
  // INPUT, ⛔ never a read inside a resolver). The same stored per-Pariwar mode the public Sahyog Vivran
  // route reads, with the same `full_name` fallback ⇒ the two surfaces can ⛔ not diverge by mode.
  const presentationMode = await resolvePoolNamePresentationModeForRequest(tx, pariwarId);

  // ⭐ Story 11b.21 (`#decision-2026-09-19-224` D4) — KMS failures CLASSIFIED: INVALID_ARGUMENT is a
  // fault of ONE envelope (⇒ that row's `{ name: null }`); anything else is an OUTAGE (`KmsOutageError`)
  // and is re-thrown below, so it reaches `poolContributors`' fail-soft (`{ assigned:false }`). ⛔ A
  // systemic fault must ⛔ never render as N placeholders — a member would read that as mass erasure.
  const outageAwareEncryption = withKmsOutageClassification(deps.encryption);

  // ⚠ SUPERSEDED 2026-09-19 by Story 11b.21 / `-222` (`#decision-2026-09-19-224` D7): step (6a) — the
  // ONE batched `memberDomain.getCurrentMemberStates` read and the `representable` pre-filter that
  // OMITTED erased contributors before the decrypt (Story 11b.2a, `-169` cl.1/cl.4) — is DELETED.
  // ⭐ Two reasons, both recorded at `-224`:
  //   · `-222` cl.1 KEEPS a withheld contributor's row in the producer's position, so filtering here
  //     would destroy the row's position — the exact drop `-222` supersedes.
  //   · ⛔ Keeping erased rows but still SKIPPING their decrypt would make erasure the ONE cause that
  //     costs ZERO KMS calls, while a corrupt envelope or the decrypted sentinel costs one. That timing
  //     difference identifies WHICH rows are erased, and `-222` cl.2 says ⛔ NOTHING may disclose WHICH.
  // ⇒ every row with a profile goes through the SAME single decrypt, and an erased row is caught by the
  // decrypted-plaintext sentinel below — which `-170` already made THE guarantee (the state read was
  // *"an OPTIMIZATION, ⛔ never the guarantee"*). The public route works the same way.
  // ⚠ Residual, inherited and ⛔ not closed: a contributor with ⛔ no KYC profile row (or a null
  // ciphertext) still costs ZERO KMS calls (`deferred-work.md`, 11b-3b sixth pass — now covering this
  // route too).

  // (7) Resolve each confirmed member's OWN KYC name (member-session layer, D4 — NOT the admin path)
  //     → the MODE-RESOLVED name, or `null`. The decrypt is BOUNDED-CONCURRENCY (Story 11b.2a AC3 /
  //     D4(a)) — the bound and its helper are SHARED with the public-directory render.
  //     ⛔ NEVER a plaintext-name cache at rest ([[project_validity_cache_failopen_pattern]]).
  // ⭐⭐ STORY 11b.21 / `-222` cl.1–cl.3: THE ROW IS KEPT AND THE *NAME* IS WHAT IS WITHHELD. ⇒ every
  //     withheld arm below returns `{ name: null }`, ⛔ never `null`, and the result is ⛔ not filtered.
  //     ⛔⛔ AND ⛔ NO ARM MAY SIGNAL *WHICH* CAUSE IT WAS: ⛔ not a field, ⛔ not an ordering, ⛔ not a
  //     log line that reaches a client. Erasure, the sentinel, no profile, a failed decrypt and an
  //     empty-after-normalise name are byte-identical on the wire. The client renders the ruled
  //     placeholder (`A contributor` / `एक सहकर्मी`) from ONE key (`-224` D1).
  //     ⚠ SUPERSEDED (quoted, ⛔ not deleted): *"THE D5 ERASURE OMISSION … An RTBF'd member's public
  //     contributor representation DISAPPEARS: ⛔ no marker, ⛔ no placeholder"* — the placeholder half
  //     of `-169` cl.1 is superseded on this surface by `-222` cl.3. RTBF still removes the NAME, and
  //     ⛔ the retained legal records are ⛔ never used to restore it.
  // ⭐ Review round 2 (2026-09-19): the LAWFUL withheld arms are COUNTED here and logged ONCE per request
  //   (below) — ⛔ never one line per row. The logger defaults to `info` (`server.ts:90`) and every pool
  //   member polls every 60 s, so a per-row line (even at `info`) is volume ∝ members × withheld rows AND
  //   names an erased (RTBF) member each time. The counts carry ⛔ no member id. Faults (decrypt failure,
  //   resolver failure) stay a per-row `warn`: they are the alarm, and there are none in a healthy pool.
  // ⚠ THE COUNTS ARE THE LAWFUL CAUSES ONLY. A fault row also renders `{ name: null }` but is in ⛔ NO
  //   counter, so `noProfile + erased + emptyAfterNormalise` does ⛔ not reconcile with the unnamed rows
  //   whenever a fault exists, and the line is silent when the only unnamed rows are faults — their
  //   per-row `warn` is the signal. (Recorded at the round-3 review; the message says so.)
  const withheldByCause = { noProfile: 0, erased: 0, emptyAfterNormalise: 0 };
  const confirmedRows = await mapWithConcurrency(
    confirmed,
    DIRECTORY_DECRYPT_CONCURRENCY,
    async (contributor): Promise<ConfirmedContributorRow> => {
      // ⛔⛔ NEVER re-check state with a per-row `getCurrentMemberState` here. That is one FULL
      //     event-stream replay per row, and it does NOT close the race it appears to: under this tx's
      //     READ COMMITTED isolation the state read and the ciphertext read take DIFFERENT snapshots
      //     (`-170`). The erasure is caught at the PLAINTEXT instead (see below).
      //
      // ⭐⭐ THE PROFILE READ SITS *OUTSIDE* THE `try` — ANY FAILURE OF IT IS AN OUTAGE, ⛔ NEVER A
      //     PLACEHOLDER (Story 11b.21, `-224` D4; the public route's fifth-review-pass precedent). A
      //     dropped connection carries ⛔ no SQLSTATE (`Connection terminated unexpectedly`,
      //     `ECONNRESET`), and every failing statement ABORTS this scope tx ⇒ ⛔ no DB fault here is
      //     ever about one member. It propagates, `mapWithConcurrency` rejects, and `poolContributors`
      //     fail-softs to `{ assigned:false }`. ⛔ Do ⛔ not move it back inside a `try`.
      //     ⚠ SUPERSEDED (quoted, ⛔ not deleted): the per-row catch that *"fail[ed] CLOSED and per-row:
      //     an unreadable profile omits THIS row"*, with its `isAbortedTransaction` re-throw (combined
      //     review, 2026-09-01). With the read uncaught, an aborted transaction propagates like any
      //     other error, so the helper had ⛔ no caller left and was removed.
      const kycProfile = await kycDomain.getMemberKycProfile(tx, pariwarId, contributor.memberId);
      if (!kycProfile || kycProfile.nameCiphertext === null) {
        // A lawful absence (no name to show), ⛔ not a fault. The row is KEPT (`-222` cl.1) and still
        // counts toward `confirmedCount` for the pending math below.
        // ⚠ COUNTED, ⛔ not logged per row (review round 2) — see `withheldByCause` above.
        withheldByCause.noProfile += 1;
        return { name: null };
      }
      let storedName: string;
      try {
        storedName = await decryptKycField(kycProfile.nameCiphertext, pariwarId, outageAwareEncryption);
      } catch (err) {
        // ⚠ `err` IS logged whole in this arm (below), ⛔ unlike the resolver arm — a RECORDED CHOICE (review
        //   round 3), ⛔ not an accident: this `catch` covers the decrypt call ONLY, and a KMS / GCM failure
        //   happens BEFORE any plaintext exists, so its message cannot echo a stored name. The resolver arm
        //   runs AFTER the decrypt, on the plaintext, which is why it logs the error's NAME only.
        // ⭐⭐ A KMS OUTAGE IS ⛔ NOT A BAD ROW — RE-THROW IT (`-224` D4), to the handler's fail-soft.
        if (err instanceof KmsOutageError) throw err;
        // What remains is a fault of THIS stored name (KMS rejected the envelope, the envelope did
        // ⛔ not parse, the data failed its GCM tag) ⇒ the unnamed row, identical to every other cause.
        request.log.warn({ err, memberId: contributor.memberId }, 'pool-contributors: confirmed contributor name decrypt failed — rendering the row unnamed');
        return { name: null };
      }
      // ⭐⭐ THE ERASURE GUARANTEE — and the ONLY check in this path that is snapshot-independent
      //     (`-170`). `anonymizeMember` overwrites `name_ciphertext` with an ENCRYPTED `[anonymized]`
      //     sentinel (`ANONYMIZED_SENTINEL`), so the decrypt SUCCEEDS and the sentinel would otherwise
      //     render verbatim where a contributor's name belongs. ⛔ IMPORTED, never a re-typed literal.
      //     ⭐ Since `-224` D7 this is the ONLY erasure check on this path (the batched state read is
      //     gone), exactly as on the public route.
      if (storedName === memberDomain.ANONYMIZED_SENTINEL) {
        // ⚠ COUNTED, ⛔ not logged per row — erasure is a lawful state, ⛔ not a fault, and a per-row line
        //   would name the erased member on every poll (see `withheldByCause` above).
        withheldByCause.erased += 1;
        return { name: null };
      }
      // ⭐ Story 11b.21 (`-224` D3) — the MODE-RESOLVED name, at parity with the public page (`-189` cl.3).
      //   · ⛔ NEVER `kyc.resolvePublicMemberName` here — it OMITS a mononym under `shielded_name`
      //     (`-181`'s trap); the member side shows it (an extension of `-181` to contributors).
      //   · ⚠⛔ BUT the member resolver does ⛔ no token cleaning, and the public one does — so it is
      //     fed the public route's CLEANED tokens (`publicNameTokens`: bidi controls and edge invisibles
      //     stripped, tokens with no letter or digit dropped). Without it `"Rajesh \u200bSharma"` gave
      //     the member `"Rajesh \u200b."` against the public `"Rajesh S."` — the member saw LESS.
      //   · ⚠⛔ `normalisePublicName`, ⛔ never a bare `.trim()` — an invisible-only or bidi-only
      //     name must be `null`, ⛔ never a blank row (the 11b-20 review finding).
      // ⚠ SUPERSEDED (quoted, ⛔ not deleted): *"`splitFirstNameLastInitial(fullName)` … return
      //   { firstName, lastInitial }"* — the Story 8.3 PII-shielded form, which showed the member LESS
      //   than the public page (`-221` Axis A).
      // ⭐⭐ THE RESOLVER IS INSIDE A `try`, ⛔ NOT AFTER THE DECRYPT'S (review 2026-09-19). The public
      //     route records this exact asymmetry as *"not defensible either way round"* (`public-pages/
      //     handlers.ts`, second review pass): a throw on ONE pathological stored name would otherwise
      //     propagate to `poolContributors`' fail-soft and blank the WHOLE list to `{ assigned:false }`.
      //     ⇒ it is a fault of THIS name ⇒ the unnamed row, identical to every other cause (`-222` cl.1),
      //     ⛔ never an outage. The decrypt's `KmsOutageError` re-throw above is ⛔ untouched.
      let name: string | null;
      try {
        name = normalisePublicName(
          notifications.resolveMemberFacingDeceasedName(
            presentationMode,
            kycDomain.publicNameTokens(storedName).join(' '),
          ),
        );
      } catch (err) {
        // ⚠ The error's NAME only, ⛔ never `err` itself (review round 2): this code has just handled the
        //   DECRYPTED stored name, and an error message that echoes its input would put a person's name in
        //   a log. The signal is the ACTION and the error class, never the subject.
        request.log.warn(
          { errorName: err instanceof Error ? err.name : typeof err, memberId: contributor.memberId },
          'pool-contributors: confirmed contributor name resolution failed — rendering the row unnamed',
        );
        return { name: null };
      }
      if (name === null) withheldByCause.emptyAfterNormalise += 1;
      return { name };
    },
  );
  // ⭐ ONE line per request, counts by cause, ⛔ no member id (review round 2). Only when something LAWFUL was
  //   withheld, so a healthy pool logs nothing. ⛔ It never reaches a client (`-222` cl.2). ⚠ It counts the
  //   lawful causes only — a fault row is in ⛔ no counter (see `withheldByCause`).
  if (withheldByCause.noProfile + withheldByCause.erased + withheldByCause.emptyAfterNormalise > 0) {
    request.log.info(
      { withheld: withheldByCause, confirmedCount: confirmed.length },
      'pool-contributors: lawful withheld rows rendered unnamed (counts by cause; faults are logged per row, not counted here)',
    );
  }
  // ⭐ `mapWithConcurrency` writes each result at its own INPUT index, so the rows keep the domain
  // read's deterministic contributor order — ⛔ never completion order. ⛔ No filter (`-222` cl.1).
  // ⚠ SUPERSEDED (quoted, ⛔ not deleted): *"`resolved.filter((row) => row !== null)`"* — the drop.
  const rows: ConfirmedContributorRow[] = confirmedRows;

  // (8) AGGREGATE pending (D3) — `rosterSize − confirmedCount`, NOT attested-derived. `confirmedCount` is
  //     the CONFIRMED-SET size (the truth), independent of how many rows we could decrypt OR represent, so
  //     the aggregate never misstates confirmation.
  //     ⛔⛔ TWO QUANTITIES ON TWO AXES, AND THEY MUST NEVER SUBTRACT FROM EACH OTHER (Decision
  //     2026-08-30-169 cl.6). `pool.rosterSize` here is the FROZEN pool snapshot — the FINANCIAL
  //     denominator, the frozen-roster invariant below. It is ⛔ NOT "contributors currently eligible for
  //     public representation": re-defining it as that makes `pending` UNDERSTATE (pool of 10, 4 confirmed,
  //     one RTBF'd ⇒ 9−4=5 where 6 genuinely have not confirmed) and fires the clamp so that a CONFIRMED
  //     contribution vanishes from the member-visible meter. `confirmedCount` is `confirmed.length` — the
  //     pre-omission set — precisely so an RTBF'd contributor keeps counting.
  const pending = contributionDomain.computePendingAggregate({
    rosterSize: pool.rosterSize,
    confirmedCount: confirmed.length,
  });

  // (9) Pool identity — the member-facing letter code always; the curated Mahabharata name when configured
  //     (else null → letter-code fallback). Reuses the 8.2 card's `resolveCuratedPoolName`.
  const letterCode = poolDomain.poolLetterCode(pool.poolIndex);
  const name = await resolveCuratedPoolName(tx, pariwarId, poolCount, pool.poolIndex, request);

  return {
    assigned: true,
    pool: { letterCode, name, canonicalIdentifier: pool.poolCanonicalIdentifier },
    confirmed: rows,
    pending: { count: pending.pendingCount, percentage: pending.pendingPercentage },
  };
}

export interface ResolveCtx {
  readonly memberId: ReturnType<typeof ids.memberId>;
  readonly pariwarId: ReturnType<typeof ids.pariwarId>;
  readonly now: Date;
}

/** The member's assigned pool in the soonest-closing live cycle (D7) + the window anchor + N. */
export interface ChosenLivePool {
  readonly committedAt: Date;
  /**
   * Story 8.15 (Review round 2 RD2) — the live cycles that sort AFTER this one in the D7 order
   * (`committed_at`, then `cycle_id`), member-assignment NOT yet checked. Pure — from the candidates already
   * read, no extra query here. The card reads the member's assignment in them (round 3 RD3): the first one
   * they are in IS their next cycle, already at its own snapshot, and `next_cycle` names that pool's amount
   * iff it differs from this one's. ⚠ A cycle the member is NOT in is not their next cycle and never counts
   * (they could otherwise be never told — not on this card, not on a later one, since D5's first-cycle note
   * counts other members' pools).
   */
  readonly laterLiveCycleIds: ReadonlyArray<
    Awaited<ReturnType<typeof alertDomain.listLiveAlertsForPariwar>>[number]['cycleId']
  >;
  readonly poolCount: number;
  readonly cycleId: Awaited<ReturnType<typeof alertDomain.listLiveAlertsForPariwar>>[number]['cycleId'];
  /**
   * The alert stream id for the chosen live cycle (Story 8.4). The alert is 1:1 with the cycle
   * (`deriveAlertId(cycle_id)`), and `listLiveAlertsForPariwar` already carries it, so it is surfaced here
   * rather than re-derived — the UPI-intent path needs it to compute `deriveContributionReference({ memberId,
   * alertId })` and to append the `contribution.utr-attested` claim on the alert stream.
   */
  readonly alertId: Awaited<ReturnType<typeof alertDomain.listLiveAlertsForPariwar>>[number]['alertId'];
  readonly pool: Extract<
    Awaited<ReturnType<typeof poolDomain.resolveAssignedPoolWithRosterForMember>>,
    { assigned: true }
  >;
}

/**
 * Steps (1)-(5) shared by BOTH member-pool reads (the 8.2 card + the 8.3 contributor list): find the
 * `active` member's assigned pool in the SOONEST-CLOSING (`D7`) live cycle they are assigned in, with its
 * roster size. Returns `null` (⇒ the caller returns its own `{ assigned:false }`) when the member is not
 * `active`, no cycle is `live`, or the member is unassigned in every live cycle. Per-candidate fail-soft:
 * a bad freeze commit / one cycle's binding-integrity error is SKIPPED so it cannot hide a legitimate
 * assignment in another live cycle. Throws only on an unexpected DB error — the caller fail-softs.
 */
export async function resolveMemberLivePool(
  tx: Db,
  request: FastifyRequest,
  ctx: ResolveCtx,
): Promise<ChosenLivePool | null> {
  const { memberId, pariwarId, now } = ctx;

  // (1) The member must be `active` (Epic 3 lifecycle) — else the surface does not apply.
  const state = await memberDomain.getMemberStateAt(tx, memberId, now);
  if (state !== 'active') return null;

  // (2) The Pariwar's OPEN contribution cycles — alerts whose cached current_state is `live`.
  const liveAlerts = await alertDomain.listLiveAlertsForPariwar(tx, pariwarId);
  if (liveAlerts.length === 0) return null;

  // (3) Resolve each live cycle's committed_at (the window anchor + the D7 tie-break key), dropping
  //     any cycle whose freeze commit is unreadable (fail-soft, not a throw for the whole surface).
  const candidates: Array<{ readonly alert: (typeof liveAlerts)[number]; readonly committedAt: Date }> = [];
  for (const alert of liveAlerts) {
    const committedAt = await poolDomain.getCycleFreezeCommittedAt(tx, alert.cycleId);
    if (committedAt !== null) candidates.push({ alert, committedAt });
  }
  if (candidates.length === 0) return null;

  // (4) D7 tie-break: prefer the SOONEST-CLOSING cycle. The window length is constant, so earliest
  //     `committed_at` = earliest close; ties by cycle_id ascending. Single-pool is the default.
  candidates.sort((a, b) => {
    const byClose = a.committedAt.getTime() - b.committedAt.getTime();
    if (byClose !== 0) return byClose;
    return a.alert.cycleId < b.alert.cycleId ? -1 : a.alert.cycleId > b.alert.cycleId ? 1 : 0;
  });

  // (5) The member's assigned pool in the soonest-closing cycle they are assigned in. Iterate in
  //     tie-break order and take the FIRST assignment.
  for (const [index, candidate] of candidates.entries()) {
    let resolution: Awaited<ReturnType<typeof poolDomain.resolveAssignedPoolWithRosterForMember>>;
    try {
      resolution = await poolDomain.resolveAssignedPoolWithRosterForMember(
        tx,
        pariwarId,
        candidate.alert.cycleId,
        memberId,
      );
    } catch (err) {
      // A binding-integrity error on ONE cycle must not hide a legitimate assignment in another
      // live cycle (the same per-candidate fail-soft discipline step 3 applies to a bad freeze commit).
      request.log.warn({ err, cycleId: candidate.alert.cycleId }, 'member-pool: cycle binding unresolved — skipping candidate');
      continue;
    }
    if (resolution.assigned) {
      return {
        committedAt: candidate.committedAt,
        laterLiveCycleIds: candidates.slice(index + 1).map((c) => c.alert.cycleId),
        poolCount: candidate.alert.poolCount,
        cycleId: candidate.alert.cycleId,
        alertId: candidate.alert.alertId,
        pool: resolution,
      };
    }
  }
  return null;
}

/**
 * ⭐ Story 8.15 (AC1, D3, D8) — the card's staged fixed-amount transition, or `null`.
 *
 *  · Both reads are anchored at `max(C, now)` (Review round 2 RD1; superseding D3's as-of-C anchor, which
 *    Review D1 had kept). The upcoming change feeds the DATED stages (`scheduled` / `next_month`); anchored
 *    at C, the LIMIT-1 read could return a row already in force and HIDE a real future change behind it.
 *    `excludeAmount` = the pool's own amount, filtered in SQL (D6).
 *  · `next_cycle` (Trap 4) is decided from the amount IN FORCE at the anchor (Review D1, Option A), ⛔ not
 *    from the nearest row: with two changes inside one live window the next cycle carries the LATER one,
 *    and a backdated emergency (`effective_from ≤ C`) is invisible to any read after C. The `max` keeps an
 *    app clock behind the DB's `committed_at` from resolving the PREVIOUS row. ⭐ When the member is already
 *    ASSIGNED in a later live cycle, that pool IS their next cycle (rounds 2–3, RD2/RD3): `next_cycle` fires
 *    iff ITS amount differs from this pool's and names it — never the in-force amount. A later cycle they
 *    are NOT in never counts. The assignment reads run only when a later live cycle exists, inside this
 *    same `try`.
 *  · `now` (= `deps.clock()`, D9) is a DATA anchor, ⛔ not only a label: it splits "in force" from "future"
 *    — consistent with `daysRemaining` on the card.
 *  · Fail-soft PER FIELD (D8): a throw → `null` + a warn, ⛔ never `{ assigned:false }`.
 */
async function resolveAmountTransition(
  tx: Db,
  request: FastifyRequest,
  input: {
    pariwarId: ResolveCtx['pariwarId'];
    memberId: ResolveCtx['memberId'];
    committedAt: Date;
    poolFixedAmount: number;
    now: Date;
    laterLiveCycleIds: ChosenLivePool['laterLiveCycleIds'];
  },
): Promise<AmountTransition | null> {
  try {
    const anchor = new Date(Math.max(input.committedAt.getTime(), input.now.getTime()));
    const upcoming = await poolDomain.resolveUpcomingFixedAmountChange(tx, input.pariwarId, anchor, {
      excludeAmount: input.poolFixedAmount,
    });
    // Review D1 (Option A): the amount IN FORCE at the anchor decides `next_cycle` — the next cycle
    // snapshots whatever is in force at ITS commit, and `upcoming` is only the nearest FUTURE row.
    const inForceNow = await poolDomain.resolveEffectiveFixedAmountRow(tx, input.pariwarId, anchor);
    // Review rounds 2–3 (RD2/RD3): the member's OWN next pool, if a later live cycle already holds them —
    // then "the next cycle" is that pool, at its own snapshot. Read only when a later live cycle exists.
    // A binding-integrity throw for one later cycle makes the answer UNRESOLVED (no `next_cycle`; dated
    // stages and the first-cycle note stand) — ⛔ never a blank line; the same per-candidate fail-soft as
    // step (5). (A SQL error aborts the tx instead: the next read fails and the catch below drops the line.)
    let memberNextLivePool: { readonly fixedAmount: number } | 'unresolved' | null = null;
    for (const cycleId of input.laterLiveCycleIds) {
      let later: Awaited<ReturnType<typeof poolDomain.resolveAssignedPoolWithRosterForMember>>;
      try {
        later = await poolDomain.resolveAssignedPoolWithRosterForMember(tx, input.pariwarId, cycleId, input.memberId);
      } catch (err) {
        request.log.warn({ err, cycleId }, 'active-contribution: later cycle binding unresolved — no next-cycle line');
        memberNextLivePool = 'unresolved';
        break;
      }
      if (later.assigned) {
        memberNextLivePool = { fixedAmount: later.fixedAmount };
        break;
      }
    }
    const staged = {
      poolFixedAmount: input.poolFixedAmount,
      poolCommittedAt: input.committedAt,
      now: input.now,
      upcoming:
        upcoming === null
          ? null
          : { effectiveFrom: upcoming.effectiveFrom, fixedAmount: upcoming.fixedAmount, changeType: upcoming.changeType },
      inForceNow: inForceNow === null ? null : { fixedAmount: inForceNow.fixedAmount },
      memberNextLivePool,
    };
    // Review P3: the first-cycle read (up to three queries) only matters when no upcoming stage wins (D7).
    const isFirstCycle =
      poolDomain.selectUpcomingStage(staged) === null
        ? await poolDomain.resolveFirstCycleUnderAmount(tx, input.pariwarId, {
            committedAt: input.committedAt,
            poolFixedAmount: input.poolFixedAmount,
          })
        : false;
    const selected = poolDomain.selectFixedAmountTransition({ ...staged, isFirstCycle });
    return selected === null ? null : toContractAmountTransition(selected);
  } catch (err) {
    request.log.warn({ err }, 'active-contribution: amount-transition read failed — showing no transition line');
    return null;
  }
}

/**
 * The domain stage → the wire, mapped EXPLICITLY per stage (footgun #1: same-named shapes drift). The
 * contract is `.strict()` and the route serialises through the Zod type provider, so a stray key here is
 * a 500, ⛔ not the D8 fail-soft — the map must be exact.
 */
function toContractAmountTransition(t: poolDomain.FixedAmountTransition): AmountTransition {
  switch (t.stage) {
    case 'scheduled':
    case 'next_month':
      return { stage: t.stage, effectiveOn: t.effectiveOn, newAmount: t.newAmount };
    case 'next_cycle':
      return { stage: 'next_cycle', newAmount: t.newAmount };
    case 'first_cycle':
      return { stage: 'first_cycle' };
  }
}

/** The pipeline body (AC1-AC6). Throws on any malformed/absent input — the caller fail-softs to absence. */
async function resolveCard(
  deps: AppDeps,
  tx: Db,
  request: FastifyRequest,
  ctx: ResolveCtx,
): Promise<ActiveContributionCardResponse> {
  const { pariwarId, now } = ctx;

  // Steps (1)-(5): the shared assigned-live-pool resolution (member active × live cycle × assigned pool).
  const chosen = await resolveMemberLivePool(tx, request, ctx);
  if (chosen === null) return UNASSIGNED;

  const { pool, committedAt, poolCount, cycleId } = chosen;

  // (6) Days-remaining — the D5 SEAM (pure, leap-safe; see computeDaysRemaining). Server-authoritative
  //     — the client never re-derives the window.
  const daysRemaining = computeDaysRemaining(committedAt, now);

  // (6a) The CONFIRMED-count for the progress meter (Story 9.5 Task 1a — AC2 audit fix). Sources the SAME
  //      `listConfirmedContributorsForPool` the 8.3 contributor list uses (confirmed-only + reversal
  //      backing-out, D2/AC3), so the card's `confirmedCount` and the contributor list can never disagree.
  //      This was hardcoded `0` before Story 9.4 shipped the producer; without this the home-screen meter
  //      would read "0 of N confirmed" forever even as real contributions confirm. Yellow never reaches
  //      this count (the domain read hard-filters `contribution.confirmed` — epics.md:2912,2939-2941).
  const confirmed = await contributionDomain.listConfirmedContributorsForPool(tx, {
    pariwarId,
    cycleId,
    poolId: pool.poolId,
  });
  if (confirmed.length > pool.rosterSize) {
    request.log.warn(
      { poolId: pool.poolId, confirmedCount: confirmed.length, rosterSize: pool.rosterSize },
      'active-contribution: confirmed count exceeds roster size — clamping',
    );
  }
  const clampedConfirmedCount = Math.min(confirmed.length, pool.rosterSize);

  // (7)-(8) The per-pool IDENTITY — the deceased family name in the Pariwar's chosen form (AC2 — NOT
  //     the nominee) + the letter code + the curated Mahabharata name (else null → letter-code fallback).
  //     Resolved by the SHARED resolver reused by the Yogdaan Bahi history handler (D6), so a pool renders
  //     card-identical family/letter/name in the card and the passbook. `null` (unresolvable claim/KYC/name)
  //     → fail-soft to `{ assigned:false }` (no undignified blank card).
  //
  //     ⭐ Story 8.16 — the presentation MODE is read ONCE HERE and passed IN, never read inside the
  //     resolver (`2026-09-02-181` cl.2). One card, one pool, one read: the "RESOLVED ONCE PER REQUEST,
  //     NEVER PER ROW" discipline the public-pages handlers already state.
  const presentationMode = await resolvePoolNamePresentationModeForRequest(tx, pariwarId);
  const identity = await resolvePoolIdentity(deps, tx, request, pariwarId, presentationMode, {
    claimCaseId: pool.claimCaseId,
    poolIndex: pool.poolIndex,
    poolCanonicalIdentifier: pool.poolCanonicalIdentifier,
    fixedAmount: pool.fixedAmount,
    poolCount,
  });
  if (identity === null) return UNASSIGNED;

  // ⭐⭐ STORY 11b.10 (AC4, D4) — THE DRIVE'S PUBLIC ADDRESS, SERVER-RETURNED. The My Pool tab's
  // Sahyog Vivran entry opens `/sahyog-vivran/[driveToken]` with this value, and the client
  // ⛔ NEVER derives an address from `poolId` or the canonical identifier — that would re-create D2's
  // guessability inside the client, where nothing server-side could bound it
  // (`public-site.ts` already states the same discipline for `clauseId`).
  //
  // ⚠ A TARGETED SINGLE-ROW READ, ⛔ not a widening of `AssignedPoolRef` / `PoolBindingCandidate`:
  // those types are shared across Epic 8's and Epic 9's contribution paths, and threading one
  // public-surface field through them would push this story's concern into every consumer of the
  // assignment binding. ⛔ Do not "optimise" it into those types.
  //
  // ⛔ FAIL-SOFT TO `UNASSIGNED`, and ⛔ NOT to a card with a missing link. `pools.public_token` is
  // NOT NULL with every pre-existing row backfilled (0114), so `null` here means the pool row is
  // gone — the same class of unresolvable state `identity === null` above already answers this way.
  // ⭐ THIS IS WHAT KEEPS THE ENTRY AND THE CARD SUPPRESSING IN **LOCK-STEP** (D4): an entry that
  // outlived its card would be a dead link on the member's home screen.
  //
  // ═════════════════════════════════════════════════════════════════════════════════════════════
  // ⭐⭐ AI-10-1 — WHAT THIS PREDICATE MEANS TO THE MEMBER, IN ONE SENTENCE (review 2026-09-04)
  // ═════════════════════════════════════════════════════════════════════════════════════════════
  // ⭐ **"A member whose pool has no public address cannot contribute from the app at all."**
  //
  // ⚠⛔ SAY IT PLAINLY BECAUSE IT IS SEVERE: this is ⛔ not a missing link — returning `UNASSIGNED`
  // suppresses the WHOLE `<ActiveContributionCard />`, so the member loses the contribute CTA, the
  // UPI reference, the fixed amount and the progress meter. ⇒ a COSMETIC precondition (a public
  // address, which exists for STRANGERS to reach a memorial page) would be gating a member's access
  // to the contribution benefit itself. ⛔ That is exactly the AI-10-1 shape — the 10.10 conjunction
  // that turned every suspension into a de-facto permanent ban, and ⛔ no CI gate can see it.
  //
  // ⭐⭐ IT IS ACCEPTABLE ⛔ ONLY BECAUSE THE BRANCH IS UNREACHABLE, AND THE GROUND IS ⛔ NOT THE
  // `NOT NULL` CONSTRAINT — that would only mean the column is never null, ⛔ not that this READ
  // never returns null. The real ground is two facts together:
  //   (1) the runtime role `twt_app` holds `INSERT, SELECT, UPDATE` on `pools` and ⛔ **NO DELETE**
  //       (0071; verified live 2026-09-04) ⇒ a pool row ⛔ cannot be removed by the application; and
  //   (2) this read runs in the **SAME scope-tx** that already resolved `pool` a few lines above,
  //       against the same `pariwarId` ⇒ the row it needs was ALREADY VISIBLE in this transaction's
  //       snapshot, and ⛔ nothing can make it vanish between the two reads.
  // ⇒ `null` here is a genuine can't-happen, ⛔ not a state a real member can fall into.
  //
  // ⚠⛔ IF EITHER FACT CHANGES — a `DELETE` grant on `pools`, or this read moving OUT of the pool's
  // scope-tx — this fail-soft becomes REACHABLE and ⛔ must be re-argued, ⛔ not re-derived. The
  // safer shape then is `sahyogVivranToken` OPTIONAL on the card with the ENTRY self-suppressing,
  // which keeps the money path alive and loses only the memorial link. ⛔ Do not make that change
  // silently in the other direction either.
  const sahyogVivranToken = await poolDomain.readPoolPublicToken(tx, pariwarId, ids.poolId(pool.poolId));
  if (sahyogVivranToken === null) {
    request.log.warn(
      { poolId: pool.poolId },
      'active-contribution: no public address token — fail-soft to unassigned',
    );
    return UNASSIGNED;
  }

  // (9) The MEMBER'S OWN yellow-pill state (Story 8.4, AC4) — has THIS member self-attested a UTR for this
  //      cycle? A per-member self-state (via the member's deterministic tr on the alert stream), NOT an
  //      aggregate: it is DELIBERATELY separate from `progress` (which stays confirmed-only). Yellow never
  //      pollutes the meter (epics.md:2939-2941).
  const memberTr = poolDomain.deriveContributionReference({ memberId: ctx.memberId, alertId: chosen.alertId });
  const attested = await contributionDomain.hasAttestedContribution(tx, {
    pariwarId,
    alertId: chosen.alertId,
    tr: memberTr,
  });

  // (9a) Story 9.7 (AC1) — the member's OWN unresolved-mismatch state (red). Reuses the self-verify read
  //       (member-scoped, D1), so the card flips to <StatusPill status="red"> + links the recovery entry
  //       when the Story 9.4 matcher rejected a found deposit. A mismatch OUTRANKS attested (red is the more
  //       specific, actionable signal); a confirmed member is never `mismatch` (the read supersedes a stale
  //       mismatch with a live confirmation). Like `attested`, this is a per-member self-state that NEVER
  //       reaches the confirmed-only meter (epics.md:2939-2941).
  // Resilient: a self-verify read failure degrades to "no mismatch shown" (the card still renders its
  // yellow/none state) rather than fail-softing the WHOLE card to `{ assigned:false }` — a transient
  // recovery-read hiccup must not blank the member's My Pool card.
  let selfVerify: Awaited<ReturnType<typeof contributionDomain.resolveMemberSelfVerifyState>> = {
    mismatch: false,
    reason: null,
    screenshotUploaded: false,
    status: 'default',
    overpayment: null,
  };
  try {
    selfVerify = await contributionDomain.resolveMemberSelfVerifyState(tx, {
      pariwarId,
      memberId: ctx.memberId,
      poolId: ids.poolId(pool.poolId),
    });
  } catch (err) {
    request.log.warn({ err, poolId: pool.poolId }, 'active-contribution: self-verify read failed — showing no mismatch');
  }
  const myContribution: 'none' | 'attested' | 'mismatch' = selfVerify.mismatch
    ? 'mismatch'
    : attested
      ? 'attested'
      : 'none';

  // (10) ⭐ Story 8.15 — the staged fixed-amount transition (UX-DR25). The card's CURRENT amount stays
  //      the SNAPSHOTTED pool.fixedAmount (8.2 D3); this is context, never the ask.
  //      ⚠⛔ THESE ARE THE LAST DB READS IN THE TRANSACTION, AND MUST STAY LAST (D8). `tx` is a real
  //      Postgres transaction: a SQL error here aborts it, and any LATER statement would fail with
  //      25P02 — blanking the whole card to `{ assigned:false }` despite the wrap. A decorative line
  //      must never hide the contribute CTA. ⛔ Add no DB read after this; if one is ever needed, run
  //      these under `underSavepoint` (claims/later-approval-warnings.ts) instead.
  const amountTransition = await resolveAmountTransition(tx, request, {
    pariwarId,
    committedAt,
    poolFixedAmount: pool.fixedAmount,
    now,
    memberId: ctx.memberId,
    laterLiveCycleIds: chosen.laterLiveCycleIds,
  });

  return {
    assigned: true,
    // (Story 9.7) The member's own live pool id — carried so the red-card "Fix this" + yellow "Trouble with
    // UTR?" entries can reach the <SelfVerifySurface> read/upload (GET/POST /member/self-verify/:poolId).
    poolId: pool.poolId,
    poolLetterCode: identity.poolLetterCode,
    poolName: identity.poolName,
    poolCanonicalIdentifier: identity.poolCanonicalIdentifier,
    // ⭐ Story 11b.10 — the drive's PUBLIC ADDRESS. See the read above for why it is server-returned.
    sahyogVivranToken,
    deceasedDisplayName: identity.deceasedDisplayName,
    fixedAmount: identity.fixedAmount,
    daysRemaining,
    // (AC4) confirmed-only meter: numerator is `contribution.confirmed`-derived (live confirmations, minus
    // any trustee-reversed ones — Story 9.5 Task 1a wired this to the real read). There is NO attested/
    // pending field: yellow (Story 8.4) is intent, not confirmed money, and is STRUCTURALLY unable to reach
    // the meter (epics.md:2912,2939-2941).
    // Clamped to rosterSize (Review fix): the frozen-roster invariant means this should never fire, but a
    // confirmed count exceeding the roster is an integrity anomaly worth logging rather than rendering
    // a nonsensical "X of Y" with X>Y.
    progress: { confirmedCount: clampedConfirmedCount, rosterSize: pool.rosterSize },
    amountTransition,
    // (AC4 / Story 9.7 AC1) The member's OWN self-state — yellow (attested) or RED (mismatch) — separate
    // from the confirmed-only meter above. `mismatchReason` carries the machine reason-code ONLY when the
    // state is `mismatch` (the surface maps it to dignified empathy copy for the Journey-1 entry), else null.
    myContribution,
    mismatchReason: myContribution === 'mismatch' ? selfVerify.reason : null,
  };
}

// ── Yogdaan Bahi contribution-history pipeline (Story 8.6) ──────────────────────────────────────────────
//
// The shared per-pool identity resolver (D6) + the cycle-ref helper moved to `pool-identity.ts` when
// Story 8.7 added the Contribution Note as their THIRD consumer — same implementation, one home, no
// circular import between the handler and the Note resolver.

/**
 * The empty passbook — a whole-read fail-soft (AC5-adjacent).
 *
 * ⚠ Story 10.27 widened the response with `missedCycles`, and this sentinel carries `[]` for it
 * DELIBERATELY: a whole-read failure must not assert to the member that they have missed nothing. `[]`
 * on this surface means "render nothing" (the section is ABSENT), never "you are clear" — the same
 * posture absent projection coverage produces (D5).
 *
 * ⛔ NOT the zero-attested-rows path any more. A member who has attested nothing but HAS a missed
 * cycle is exactly this story's primary population, so `resolveHistory` no longer returns this
 * constant for them — see the early return below.
 */
const HISTORY_EMPTY: ContributionHistoryResponse = { rows: [], totalInr: 0, missedCycles: [] };

/**
 * The Yogdaan Bahi pipeline (Story 8.6; AC1/AC2/AC3/AC6). Lists the member's OWN attested contributions
 * (domain read, with the derived status), then resolves each row's identity IDENTICALLY to the My Pool
 * card (D6 shared resolver) + the cycle ref, per-pool memoized (ONE deceased-name decrypt per DISTINCT
 * pool — the D5 decrypt-cost note; NO cache built). An unresolvable row (missing pool/claim/KYC/name) is
 * OMITTED (never a blank/error row); `totalInr` sums the rendered rows. Throws only on an unexpected DB
 * error — the caller fail-softs to the empty passbook.
 */
async function resolveHistory(
  deps: AppDeps,
  tx: Db,
  request: FastifyRequest,
  ctx: { readonly memberId: ReturnType<typeof ids.memberId>; readonly pariwarId: ReturnType<typeof ids.pariwarId> },
): Promise<ContributionHistoryResponse> {
  const { memberId, pariwarId } = ctx;

  // Story 10.27 — resolved FIRST and with its OWN fail-soft, so neither collection can empty the
  // other: a missed-cycle read failure must never blank the attested passbook, and an unresolvable
  // passbook must never suppress the member's own missed cycles.
  const missedCycles = await resolveMissedCycles(deps, tx, request, ctx);

  // The attested-history half owns its OWN fail-soft boundary too, mirroring `resolveMissedCycles`'s.
  // Without this try/catch, any throw below would propagate to the outer handler's catch, which
  // returns the shape-only `HISTORY_EMPTY` sentinel — discarding `missedCycles` even though it was
  // already resolved successfully above. Story 10.27's own invariant ("neither collection can empty
  // the other") requires that this half's failure preserve it.
  try {
    const entries = await contributionDomain.listMemberContributionHistory(tx, { pariwarId, memberId });
    // ⛔ NOT `HISTORY_EMPTY`. A member who has attested nothing but has ≥1 missed cycle is this story's
    // PRIMARY population; returning the constant here would silently defeat the whole surface for them.
    if (entries.length === 0) return { rows: [], totalInr: 0, missedCycles };

    // ⭐ Story 8.16 — the presentation MODE, read ONCE for the whole passbook and closed over by
    // `resolveRowIdentity` below. The mode is per-PARIWAR and this request serves exactly one Pariwar,
    // so a read per pool (let alone per row) could only ever return the same answer. This is STRICTER
    // than the resolver's own "not inside" fence and is the right place for it: the memo below is
    // per-pool, and hanging the mode read off it would make the read count track the pool count.
    const presentationMode = await resolvePoolNamePresentationModeForRequest(tx, pariwarId);

    // Per-DISTINCT-pool memo: one identity decrypt + one pool-context load per pool (D5/D6). `null` marks a
    // pool whose identity is unresolvable (its rows are omitted) — cached so we do not re-attempt per row.
    const identityByPool = new Map<string, (ResolvedPoolIdentity & { cycleRef: string }) | null>();

    async function resolveRowIdentity(poolId: ReturnType<typeof ids.poolId>): Promise<(ResolvedPoolIdentity & { cycleRef: string }) | null> {
      const cached = identityByPool.get(poolId);
      if (cached !== undefined) return cached;

      const poolCtx = await poolDomain.getPoolContributionContext(tx, pariwarId, poolId);
      if (poolCtx === null) {
        identityByPool.set(poolId, null);
        return null;
      }
      const identity = await resolvePoolIdentity(deps, tx, request, pariwarId, presentationMode, {
        claimCaseId: poolCtx.claimCaseId,
        poolIndex: poolCtx.poolIndex,
        poolCanonicalIdentifier: poolCtx.poolCanonicalIdentifier,
        fixedAmount: poolCtx.fixedAmount,
        poolCount: poolCtx.poolCount,
      });
      if (identity === null) {
        identityByPool.set(poolId, null);
        return null;
      }
      // The cycle ref (freeze month) — its own point read, memoized under the pool (pools in one cycle share it).
      const committedAt = await poolDomain.getCycleFreezeCommittedAt(tx, poolCtx.cycleId);
      const cycleRef = committedAt === null ? poolCtx.poolCanonicalIdentifier : cycleRefFromCommittedAt(committedAt);
      const resolved = { ...identity, cycleRef };
      identityByPool.set(poolId, resolved);
      return resolved;
    }

    const rows: ContributionHistoryRow[] = [];
    let totalInr = 0;
    for (const entry of entries) {
      const identity = await resolveRowIdentity(entry.poolId);
      if (identity === null) {
        // An unresolvable pool/claim/KYC/name — OMIT the row (never an undignified blank), log the anomaly.
        request.log.warn({ poolId: entry.poolId, contributionId: entry.contributionId }, 'contribution-history: row identity unresolvable — omitting');
        continue;
      }
      rows.push({
        contributionId: entry.contributionId,
        date: entry.attestedAt.toISOString(),
        deceasedDisplayName: identity.deceasedDisplayName,
        poolLetterCode: identity.poolLetterCode,
        poolName: identity.poolName,
        poolCanonicalIdentifier: identity.poolCanonicalIdentifier,
        cycleRef: identity.cycleRef,
        amountInr: identity.fixedAmount,
        status: entry.status,
        // (Story 8.7 D3(a), RATIFIED) `noteAvailable` is a RESOLVABILITY predicate, NOT a status
        // predicate. A Note exists iff the row resolves to a real artifact — the contribution is the
        // caller's own AND `resolvePoolIdentity` succeeded (claim → deceased member → KYC name decrypt).
        // At THIS point in the loop that is exactly true: the `identity === null` omission above has
        // already dropped every unresolvable row. Hence the literal `true`.
        //
        // NO STATUS TERM BELONGS IN THIS EXPRESSION. A yellow/red/grey row with resolvable identity gets
        // a Note; a green row whose identity is unresolvable does not. Status and availability are
        // ORTHOGONAL: availability decides WHETHER a Note exists, `deriveContributionStatus` decides what
        // it SAYS (and gates the UTR + the सत्यापित stamp inside the artifact). Letting status narrow
        // availability would ship the feature dark — green is unreachable until Epic 9's producer lands.
        noteAvailable: true,
      });
      totalInr += identity.fixedAmount;
    }

    return { rows, totalInr, missedCycles };
  } catch (err) {
    request.log.error({ err, memberId }, 'contribution-history: attested rows fail-soft to empty, preserving missed cycles');
    return { rows: [], totalInr: 0, missedCycles };
  }
}

/**
 * The MISSED-CYCLE half of the passbook response — Story 10.27 (AC1/AC4/AC6; D1/D3/D5).
 *
 * ⚖ A READ, and only a read. It records nothing, emits no event, sends no notification (Q6:
 * DISPLAY-ONLY) and reaches no trustee-facing surface (Q5 — see the fence at the Trustee-Lite
 * consumer). Filing an R7(G) assertion from this section changes none of these rows.
 *
 * ── What it resolves, and what it deliberately does NOT ──────────────────────────────────────────
 * The domain read returns raw anchors (cycle UUID, pool id, close instant); this resolves them to the
 * member-facing cycle reference + pool shortform, memoized per DISTINCT pool and per DISTINCT cycle.
 * ⚠ It does NOT call `resolvePoolIdentity`: no deceased-family name is resolved and no Tier-1
 * ciphertext is decrypted on this path. That is a DESIGN decision, not an optimisation — naming a
 * bereaved family beside "no matched contribution recorded" pairs a person with an absence, which is
 * the reading D1 exists to prevent. The saved decrypt is a side benefit.
 *
 * ── Fail-soft, in two layers ─────────────────────────────────────────────────────────────────────
 *   · A row whose pool context is unresolvable is OMITTED (the passbook's own posture — never a blank
 *     entry the member cannot act on).
 *   · Any thrown error degrades the whole section to `[]`, which the surface renders as ABSENT. The
 *     attested passbook is unaffected, because this runs outside its resolution.
 * Both degrade toward SILENCE. On this surface that is the safe direction: `[]` says nothing, whereas
 * a partial or error state would be a statement the member reads as being about them.
 *
 * Runs on the CALLER'S scope transaction (RLS is fail-closed on `app.pariwar_id`); it never opens its
 * own. Ownership is the authenticated member, resolved from the session — never client-supplied.
 */
async function resolveMissedCycles(
  deps: AppDeps,
  tx: Db,
  request: FastifyRequest,
  ctx: { readonly memberId: ReturnType<typeof ids.memberId>; readonly pariwarId: ReturnType<typeof ids.pariwarId> },
): Promise<MissedCycleEntry[]> {
  const { memberId, pariwarId } = ctx;
  try {
    // The coverage gate (D5) lives INSIDE this read: absent coverage returns zero rows, so the section
    // is absent rather than asserting a clean record the fact layer has refused to reason about.
    const missed = await contributionDomain.listMemberMissedCycles(tx, { pariwarId, memberId }, deps.clock());
    if (missed.length === 0) return [];

    // Per-DISTINCT-pool and per-DISTINCT-cycle memos — pools in one cycle share a freeze month, and a
    // member's missed cycles cluster. Pre-fetched CONCURRENTLY (distinct pools/cycles are independent
    // reads); the row loop below stays synchronous so ordering and omission logic are untouched.
    const distinctPoolIds = [...new Set(missed.map((row) => row.poolId))];
    const distinctCycleIds = [...new Set(missed.map((row) => row.cycleId))];

    const poolCtxById = new Map<string, Awaited<ReturnType<typeof poolDomain.getPoolContributionContext>>>(
      await Promise.all(
        distinctPoolIds.map(
          async (poolId) => [poolId, await poolDomain.getPoolContributionContext(tx, pariwarId, ids.poolId(poolId))] as const,
        ),
      ),
    );
    // ⚠ Only the RESOLVED freeze month is memoized by cycle. The fallback used per-row below is derived
    // from THAT row's pool's canonical identifier, and two pools can share a cycle — caching a fallback
    // under the cycle id would hand pool B the identifier belonging to pool A, i.e. a wrong reference on
    // the one field the member reads out to Madad. `null` here means "asked, and the cycle has no
    // resolvable freeze instant".
    const cycleRefById = new Map<string, string | null>(
      await Promise.all(
        distinctCycleIds.map(async (cycleId) => {
          const committedAt = await poolDomain.getCycleFreezeCommittedAt(tx, cycleId);
          return [cycleId, committedAt === null ? null : cycleRefFromCommittedAt(committedAt)] as const;
        }),
      ),
    );

    const entries: MissedCycleEntry[] = [];
    for (const row of missed) {
      const poolCtx = poolCtxById.get(row.poolId) ?? null;
      if (poolCtx === null) {
        request.log.warn({ poolId: row.poolId }, 'missed-cycles: pool context unresolvable — omitting');
        continue;
      }

      const cycleRef = cycleRefById.get(row.cycleId) ?? undefined;

      let poolLetterCode: string;
      try {
        poolLetterCode = poolDomain.poolLetterCode(poolCtx.poolIndex);
      } catch (err) {
        // A negative/non-integer pool index is a data-integrity anomaly, not a member-facing state.
        request.log.warn({ err, poolId: row.poolId }, 'missed-cycles: pool letter code unresolvable — omitting');
        continue;
      }

      entries.push({
        // ⛔ D4 — the cycle's UUID, under a DISTINCT name. `cycleRef` beside it is the DISPLAY string.
        // The R7(G) assertion request types its own `cycleRef` as a UUID; sending the freeze month
        // there is a Zod rejection at best and corrupted provenance at worst.
        cycleId: row.cycleId,
        // The fallback is THIS pool's canonical identifier (it already carries `P-YYYY-MM-###`), so
        // the member still has a reference they can read out to Madad — never a blank cycle label,
        // and never a sibling pool's.
        cycleRef: cycleRef ?? poolCtx.poolCanonicalIdentifier,
        poolLetterCode,
        poolCanonicalIdentifier: poolCtx.poolCanonicalIdentifier,
      });
    }
    // Most-recent-cycle-first is guaranteed by the domain read's explicit ORDER BY; the omissions
    // above preserve it.
    return entries;
  } catch (err) {
    // `log.error` (not `.warn`), matching every other fail-soft catch in this module (`:130`, `:164`,
    // `:702`) — a genuine read failure here degrades to the SAME `[]` a member with nothing missed
    // sees, so this is the one signal that distinguishes a regression from a clean record.
    request.log.error({ err, memberId }, 'missed-cycles: fail-soft to an absent section');
    return [];
  }
}
