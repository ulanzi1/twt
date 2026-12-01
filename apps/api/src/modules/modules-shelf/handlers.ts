// THE MEMBER'S PARTNER OFFERS — the member handlers (Story 12.3, Task 5; Decision `2026-12-01-538` QE2, QE4–QE13, QE15, QE17;
// carrying out 12.5's seam QE18 as amended by `-489`, `-484` Q3 A / Q7 A, `-486` R4 A / R5, `-537` Q2 A / Q3 A).
//
// ── RLS ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// `requireMemberSession` sets (actorId, pariwarId) and opens ⛔ scope tx; each step opens its OWN short scoped transaction (`openScopeTx` —
// `twt_app`, the Pariwar GUC, READ COMMITTED) and hands the domain `(scopeTx.tx, scopeTx.client)` (G6 — the standing reader needs both).
//
// ── The interest submit, in order (QE5; the 503 `offer_busy` leg is a unit mapping of a hand-built error, ⛔ a live leg) ───────────────────────────────────────────────────────────────────────────
//   1. the body is shape-checked by the route schema; an `Idempotency-Key` is required; the lead id is DERIVED (G8b — `lead-id.ts`);
//   2. QE4's re-check in a short scoped tx BEFORE the key store is touched — so a member stopped since a recorded attempt gets the 404,
//      ⛔ the old 201 (the known-people R6 order); then the claim on `member-offers.interest:<pariwar>:<member>:<module>:<key>` (the
//      MODULE is in it: the store does ⛔ fingerprinting — TR33);
//   3. holding the claim, `checkModuleLeadAllowed` with the derived id (a `replayed` answers 201 with ⛔ seal), and the stored details read
//      in the SAME short tx, which COMMITS;
//   4. the details opened (decrypted) with ⛔ transaction, the digest (a keyed HMAC bound to the member and the offer — `-539`) recomputed — a mismatch is 409 `details_changed`;
//   5. the seal — ⛔ transaction open (TR6);
//   6. `withCompensatingAudit` (`module.lead_submitted`) → inside it a second (`module.lead_handoff_recorded`) → inside that ONE scoped
//      READ COMMITTED tx: the standing re-read (a death report between 2 and here ⇒ 404 and both `_rolled_back` lines — TR13),
//      `submitModuleLead` FIRST (a replay writes nothing more), `recordConsent`, `recordLeadHandoff` with the module of the lead just
//      written; COMMIT inside the inner `mutate`;
//   7. `shown_at` read after the COMMIT (an IST date from SQL), recorded, 201.
//
// ── QE13 — logs ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Every route runs at `logLevel: 'warn'` (no `info` request line carries the URL). Every handler runs inside `guarded`: a typed refusal
// passes through; anything else is logged as `{ route, error: <class name> }` (⛔ ids, ⛔ message) and answered by `OffersInternalError`.

import { createHash, randomUUID } from 'node:crypto';

import {
  type MemberOfferCountsRequest,
  type MemberOfferInterestFormResponse,
  type MemberOfferInterestRequest,
  type MemberOfferInterestResponse,
  type MemberOfferInterestsQuery,
  type MemberOfferInterestsResponse,
  type MemberOfferPartnerPageResponse,
  type MemberOffersQuery,
  type MemberOffersResponse,
  type MemberOfferWithdrawResponse,
} from '@twt/contracts';
import { audit, consent, idempotency, ids, marketplace, type Db } from '@twt/domain';
import { t } from '@twt/i18n';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { ApiError, UnauthorizedError } from '../../http-errors.js';
import type { ScopeTx } from '../../types.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import {
  OffersInternalError,
  cursorInvalid,
  detailsChanged,
  idempotencyInProgress,
  idempotencyKeyRequired,
  languageNotExpected,
  languageRequired,
  mapLeadCommandError,
  mapLeadRefusal,
  offerNotFound,
  routeMismatch,
} from './errors.js';
import { deriveLeadId } from './lead-id.js';

/** How long a write's claim is held — headroom over a seal (one KMS call) and a short write. */
const IDEMPOTENCY_TTL_SECONDS = 300;
/**
 * How long a COMPLETED write's stored answer stays replayable (P2, code review 2026-12-01). The app reuses its key on an unknown outcome,
 * and that retry can come minutes later; `claim()` reclaims only an expired PENDING row, so a completed row that had expired answered
 * `already_claimed` with no stored result — a 409 "in progress" for a request that finished — until the hourly purge. The answer holds
 * only `{ status, body }` (an IST date), ⛔ a detail, a name or a URL.
 */
const IDEMPOTENCY_REPLAY_TTL_SECONDS = 24 * 60 * 60;
/** The consent copy's version: the words `-537` Q3 A approved. ⚠ Bump whenever `interestForm.partnerTerms` / `.consent` change. */
export const INTEREST_CONSENT_COPY_VERSION = 'interestForm.consent@2026-12-01-537';
/** The ONE kind order the counts bump in, each in its own transaction (R2W2). */
const COUNT_KIND_ORDER = ['card_shown', 'card_opened', 'came_back'] as const;
const LOWER_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const NO_STORE = 'private, no-store';

/** A replayable result (the status AND the body). ⛔ A detail, a name or a URL is EVER stored here (`idempotency_keys.result`). */
interface StoredResult<B> {
  readonly status: number;
  readonly body: B;
}

/** The consent text the member saw, rendered by the REAL `t()` (QE8; AC4): the partner's-terms line, then the consent sentence. */
export function renderInterestConsentText(locale: 'hi' | 'en', partner: string): string {
  const opts = { namespace: 'marketplace', locale } as const;
  return `${t('interestForm.partnerTerms', { partner }, opts)} ${t('interestForm.consent', { partner }, opts)}`;
}

export function createModulesShelfHandlers(deps: AppDeps) {
  const enc = deps.encryption;
  const store = idempotency.createKeyedStore(deps.pool);

  function memberCtx(request: FastifyRequest): { memberId: ids.MemberId; pariwarId: ids.PariwarId } {
    const memberIdStr = request.requestContext.actorId;
    const pariwarIdStr = request.requestContext.pariwarId;
    if (!memberIdStr || !pariwarIdStr) throw new UnauthorizedError('Authentication required', 'auth.session_required');
    return { memberId: ids.memberId(memberIdStr.toLowerCase()), pariwarId: ids.pariwarId(pariwarIdStr.toLowerCase()) };
  }

  function requireIdempotencyKey(request: FastifyRequest): string {
    const raw = request.headers['idempotency-key'];
    const key = typeof raw === 'string' ? raw.trim() : '';
    if (key === '' || key.length > 200) throw idempotencyKeyRequired();
    return key;
  }

  /** Run `fn` in its OWN short scoped transaction; committed on success, rolled back on a throw. */
  async function inScope<T>(pariwarId: string, fn: (scopeTx: ScopeTx) => Promise<T>): Promise<T> {
    const scopeTx = await openScopeTx(deps, pariwarId);
    let ok = false;
    try {
      const out = await fn(scopeTx);
      ok = true;
      return out;
    } finally {
      await closeScopeTx(scopeTx, ok);
    }
  }

  /** QE13 — map every error: a typed answer passes; anything else is logged WITHOUT ids and answered by `OffersInternalError`. */
  async function guarded<T>(request: FastifyRequest, route: string, fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (err) {
      if (err instanceof ApiError) throw err;
      const mapped = mapLeadCommandError(err);
      if (mapped !== null) throw mapped;
      request.log.error({ route, error: err instanceof Error ? err.name : typeof err }, '[modules-shelf] unexpected error');
      throw new OffersInternalError();
    }
  }

  /** The claim → run → record envelope (the known-people shape). A failure releases the claim so a retry reaches the domain again. */
  async function idempotent<B>(storeKey: string, run: () => Promise<StoredResult<B>>): Promise<StoredResult<B>> {
    const claim = await store.claim(storeKey, IDEMPOTENCY_TTL_SECONDS);
    if (claim === 'already_claimed') {
      const stored = (await store.getResult(storeKey)) as StoredResult<B> | null;
      if (stored && typeof stored.status === 'number') return stored;
      throw idempotencyInProgress();
    }
    let settled = false;
    try {
      const result = await run();
      settled = true;
      await store
        .recordResult(storeKey, result as unknown as Record<string, unknown>, { extendTtlSeconds: IDEMPOTENCY_REPLAY_TTL_SECONDS })
        .catch(() => undefined);
      return result;
    } finally {
      if (!settled) await store.release(storeKey).catch(() => undefined);
    }
  }

  const moduleOf = (request: FastifyRequest): ids.ModuleId =>
    ids.moduleId((request.params as { moduleId: string }).moduleId.toLowerCase());

  return {
    /** GET /api/v1/member/offers — the shelf page (QE2); a standing stop answers the empty page (QE6). */
    async shelf(request: FastifyRequest, reply: FastifyReply): Promise<MemberOffersResponse> {
      void reply.header('cache-control', NO_STORE);
      return guarded(request, 'shelf', async () => {
        const { memberId, pariwarId } = memberCtx(request);
        const q = request.query as MemberOffersQuery;
        let after: marketplace.ShelfCursor | undefined;
        try {
          after = q.cursor === undefined ? undefined : marketplace.decodeShelfCursor(q.cursor);
        } catch {
          throw cursorInvalid();
        }
        const page = await inScope(pariwarId, (s) =>
          marketplace.listShelfModulesForMember(s.tx, s.client, { pariwarId, memberId, limit: q.limit, after }),
        );
        return {
          items: page.items.map((i) => ({
            module_id: i.moduleId,
            lead_route: i.leadRoute,
            partner_name_en: i.partnerNameEn,
            partner_name_hi: i.partnerNameHi,
            name_en: i.nameEn,
            name_hi: i.nameHi,
            description_en: i.descriptionEn,
            description_hi: i.descriptionHi,
            interest: i.interest === null ? null : { shown_at: i.interest.shownAt, withdrawn_at: i.interest.withdrawnAt },
          })),
          next_cursor: page.nextCursor,
          has_interests: page.hasInterests,
        };
      });
    },

    /**
     * GET /api/v1/member/offers/:moduleId/interest-form — QE4, then `checkModuleLeadAllowed` with a THROW-AWAY id (TR11: the form is ⛔
     * served to a member who already showed interest), then the stored details, opened after the commit; the digest; the language.
     */
    async interestForm(request: FastifyRequest, reply: FastifyReply): Promise<MemberOfferInterestFormResponse> {
      void reply.header('cache-control', NO_STORE);
      return guarded(request, 'interest-form', async () => {
        const { memberId, pariwarId } = memberCtx(request);
        const moduleId = moduleOf(request);
        const { offer, stored } = await inScope(pariwarId, async (s) => {
          const check = await marketplace.checkMemberMayUseOffer(s.tx, s.client, { pariwarId, moduleId, memberId });
          if (!check.ok) throw offerNotFound();
          if (check.offer.leadRoute !== 'trust_sends') throw routeMismatch();
          const allowed = await marketplace.checkModuleLeadAllowed(s.tx, {
            pariwarId,
            moduleId,
            memberId,
            leadId: ids.moduleLeadId(randomUUID()), // a throw-away id: the form never writes (TR11)
          });
          if (!allowed.ok) throw mapLeadRefusal(allowed.refusal);
          const read = await marketplace.readStoredLeadFormDetails(s.client, { pariwarId, memberId });
          if (read === null) throw offerNotFound();
          return { offer: check.offer, stored: read };
        });
        const details = await marketplace.openLeadFormDetails(stored, pariwarId, enc);
        return {
          module_id: moduleId,
          name_en: offer.nameEn,
          name_hi: offer.nameHi,
          partner_name_en: offer.partnerNameEn,
          partner_name_hi: offer.partnerNameHi,
          details,
          details_digest: await marketplace.leadDetailsDigest(details, { pariwarId, memberId, moduleId }, enc),
          language_choice_required: details.preferred_language === null,
        };
      });
    },

    /** POST /api/v1/member/offers/:moduleId/interest — the seam, in 12.5's order (the header). 201 `{ shown_at }`. */
    async interest(request: FastifyRequest, reply: FastifyReply): Promise<MemberOfferInterestResponse> {
      void reply.header('cache-control', NO_STORE);
      const result = await guarded(request, 'interest', async () => {
        const { memberId, pariwarId } = memberCtx(request);
        const moduleId = moduleOf(request);
        const body = request.body as MemberOfferInterestRequest;
        const key = requireIdempotencyKey(request);
        const leadId = ids.moduleLeadId(deriveLeadId(pariwarId, memberId, moduleId, key));
        // (2) QE4 BEFORE the store.
        const offer = await inScope(pariwarId, async (s) => {
          const check = await marketplace.checkMemberMayUseOffer(s.tx, s.client, { pariwarId, moduleId, memberId });
          if (!check.ok) throw offerNotFound();
          if (check.offer.leadRoute !== 'trust_sends') throw routeMismatch();
          return check.offer;
        });
        return idempotent<MemberOfferInterestResponse>(`member-offers.interest:${pariwarId}:${memberId}:${moduleId}:${key}`, async () => {
          // (3) the domain pre-check with the DERIVED id, and the stored details, in one short tx.
          const pre = await inScope(pariwarId, async (s) => {
            const allowed = await marketplace.checkModuleLeadAllowed(s.tx, { pariwarId, moduleId, memberId, leadId });
            if (!allowed.ok) throw mapLeadRefusal(allowed.refusal);
            if (allowed.replayed) {
              const shownAt = await marketplace.readMemberLeadShownAt(s.client, { pariwarId, memberId, leadId });
              if (shownAt === null) throw new OffersInternalError();
              return { replayed: true as const, shownAt };
            }
            const stored = await marketplace.readStoredLeadFormDetails(s.client, { pariwarId, memberId });
            if (stored === null) throw offerNotFound();
            return { replayed: false as const, stored };
          });
          if (pre.replayed) return { status: 201, body: { shown_at: pre.shownAt } };
          // (4) open after the commit; the digest; the language.
          const details = await marketplace.openLeadFormDetails(pre.stored, pariwarId, enc);
          if ((await marketplace.leadDetailsDigest(details, { pariwarId, memberId, moduleId }, enc)) !== body.details_digest) throw detailsChanged();
          if (details.preferred_language === null && body.preferred_language === undefined) throw languageRequired();
          if (details.preferred_language !== null && body.preferred_language !== undefined) throw languageNotExpected();
          const language = details.preferred_language ?? body.preferred_language!;
          // QE8 / P6 (code review 2026-12-01): the consent words are recorded in the language the SCREEN rendered them in — the body's
          // `locale` — ⛔ the server's copy of the member's language (`details.preferred_language`, null until a language PUT lands),
          // which can differ from what the phone showed. The partner's name follows the same language, as the form showed it.
          const displayLocale = body.locale;
          const partner = displayLocale === 'hi' ? offer.partnerNameHi : offer.partnerNameEn;
          const consentPayload = {
            version: 1,
            checkboxTextShown: renderInterestConsentText(displayLocale, partner),
            copyVersion: INTEREST_CONSENT_COPY_VERSION,
            locale: displayLocale,
            details_digest: body.details_digest,
          };
          // (5) the seal — ⛔ transaction open.
          const sealedFields = await marketplace.sealLeadMemberFields(deps.pool, enc, {
            pariwarId,
            moduleId,
            leadId,
            fields: { full_name: details.full_name, mobile: details.mobile, district: details.district, preferred_language: language },
          });
          // (6) the two audit intents, then ONE scoped READ COMMITTED transaction.
          const intent = (action: string) => ({
            pariwarId,
            actorId: memberId,
            actorRole: null,
            action,
            resourceLocator: marketplace.moduleResourceLocator(moduleId),
            requestPayloadHash: createHash('sha256').update(`${moduleId}:${leadId}`, 'utf8').digest('hex'),
            traceId: request.requestContext.traceId ?? null,
          });
          await audit.withCompensatingAudit(deps.servicePool, {
            auditIntent: intent('module.lead_submitted'),
            mutate: ({ auditId: leadAuditId }) =>
              audit.withCompensatingAudit(deps.servicePool, {
                auditIntent: intent('module.lead_handoff_recorded'),
                mutate: async ({ auditId: handoffAuditId }) => {
                  const s = await openScopeTx(deps, pariwarId);
                  try {
                    const stop = await marketplace.readMemberOfferStop(s.tx, s.client, { pariwarId, memberId });
                    if (stop !== null) throw offerNotFound();
                    const submitted = await marketplace.submitModuleLead(s.client, {
                      pariwarId,
                      moduleId,
                      leadId,
                      memberId,
                      auditId: leadAuditId,
                      actor: 'member',
                      actorId: memberId, // the SESSION's member (TR8)
                    });
                    if (!submitted.replayed) {
                      const granted = await consent.recordConsent(s.tx as Db, {
                        pariwarId,
                        subjectId: memberId,
                        consentType: marketplace.LEAD_HANDOFF_CONSENT_TYPE,
                        consentArtifactRef: leadId,
                        grantedViaActor: 'member_self',
                        consentPayload,
                        auditId: leadAuditId,
                      });
                      await marketplace.recordLeadHandoff(s.client, {
                        pariwarId,
                        leadId,
                        moduleId, // the module of the lead JUST written, in this transaction (12.5 K-1)
                        memberId,
                        consentId: granted.consentId,
                        sealedFields,
                        auditId: handoffAuditId,
                      });
                    }
                    await closeScopeTx(s, true);
                  } finally {
                    await closeScopeTx(s, false); // a no-op once committed
                  }
                },
              }),
          });
          // (7) shown_at after the commit.
          const shownAt = await inScope(pariwarId, (s) => marketplace.readMemberLeadShownAt(s.client, { pariwarId, memberId, leadId }));
          if (shownAt === null) throw new OffersInternalError();
          return { status: 201, body: { shown_at: shownAt } };
        });
      });
      void reply.status(result.status);
      return result.body;
    },

    /** POST /api/v1/member/offers/:moduleId/partner-page — QE4 (`partner_form` only), then the visit; `{ url }` byte for byte (QE11). */
    async partnerPage(request: FastifyRequest, reply: FastifyReply): Promise<MemberOfferPartnerPageResponse> {
      void reply.header('cache-control', NO_STORE);
      return guarded(request, 'partner-page', async () => {
        const { memberId, pariwarId } = memberCtx(request);
        const moduleId = moduleOf(request);
        return inScope(pariwarId, async (s) => {
          const check = await marketplace.checkMemberMayUseOffer(s.tx, s.client, { pariwarId, moduleId, memberId });
          if (!check.ok) throw offerNotFound();
          if (check.offer.leadRoute !== 'partner_form') throw routeMismatch();
          try {
            const visit = await marketplace.openPartnerFormVisit(s.client, { pariwarId, moduleId, memberId });
            return { url: visit.partnerFormUrl };
          } catch (err) {
            if (err instanceof marketplace.PartnerFormVisitRefusedError) throw offerNotFound();
            throw err;
          }
        });
      });
    },

    /**
     * POST /api/v1/member/offers/counts — QE12 A. Checked ONCE (standing, route, offerable, audience — `filterCountableOffers`); each bump
     * in its OWN short transaction, kinds in a fixed order, modules sorted (R2W2 — never two bumps in one transaction). A non-UUID, unknown,
     * `trust_sends` or out-of-audience id is skipped silently; a failed bump is dropped. 204.
     */
    async counts(request: FastifyRequest, reply: FastifyReply): Promise<void> {
      void reply.header('cache-control', NO_STORE);
      await guarded(request, 'counts', async () => {
        const { memberId, pariwarId } = memberCtx(request);
        const events = (request.body as MemberOfferCountsRequest).events.filter((e) => LOWER_UUID.test(e.module_id));
        if (events.length === 0) return;
        const countable = await inScope(pariwarId, (s) =>
          marketplace.filterCountableOffers(s.tx, s.client, { pariwarId, memberId, moduleIds: events.map((e) => ids.moduleId(e.module_id)) }),
        );
        for (const kind of COUNT_KIND_ORDER) {
          // AC6 / P7: ONE bump per (offer, kind) per report — a body naming the same pair twice counts it once.
          const modules = [...new Set(events.filter((e) => e.kind === kind && countable.has(ids.moduleId(e.module_id))).map((e) => e.module_id))].sort();
          for (const m of modules) {
            await inScope(pariwarId, (s) => marketplace.countPartnerFormEvent(s.client, { pariwarId, moduleId: ids.moduleId(m), kind })).catch(
              () => undefined,
            );
          }
        }
      });
      await reply.status(204).send();
    },

    /** GET /api/v1/member/offers/interests — the member's interests (also on ended offers); a standing stop answers the empty page. */
    async interests(request: FastifyRequest, reply: FastifyReply): Promise<MemberOfferInterestsResponse> {
      void reply.header('cache-control', NO_STORE);
      return guarded(request, 'interests', async () => {
        const { memberId, pariwarId } = memberCtx(request);
        const q = request.query as MemberOfferInterestsQuery;
        let after: marketplace.ModuleListCursor | undefined;
        try {
          after = q.cursor === undefined ? undefined : marketplace.decodeModuleCursor(q.cursor);
        } catch {
          throw cursorInvalid();
        }
        const page = await inScope(pariwarId, (s) => marketplace.listMemberLeadInterests(s.tx, s.client, { pariwarId, memberId, limit: q.limit, after }));
        return {
          items: page.items.map((i) => ({
            module_id: i.moduleId,
            offer_name_en: i.offerNameEn,
            offer_name_hi: i.offerNameHi,
            partner_name_en: i.partnerNameEn,
            partner_name_hi: i.partnerNameHi,
            shown_at: i.shownAt,
            withdrawn_at: i.withdrawnAt,
          })),
          next_cursor: page.nextCursor,
        };
      });
    },

    /**
     * POST /api/v1/member/offers/interests/:moduleId/withdraw — QE17. The standing stop and "an interest exists" BEFORE the claim and the
     * audit wrapper (a refusal writes ⛔ audit line); then `withCompensatingAudit` (`module.lead_interest_withdrawn`) around the revoke.
     */
    async withdraw(request: FastifyRequest, reply: FastifyReply): Promise<MemberOfferWithdrawResponse> {
      void reply.header('cache-control', NO_STORE);
      const result = await guarded(request, 'withdraw', async () => {
        const { memberId, pariwarId } = memberCtx(request);
        const moduleId = moduleOf(request);
        const key = requireIdempotencyKey(request);
        await inScope(pariwarId, async (s) => {
          if ((await marketplace.readMemberOfferStop(s.tx, s.client, { pariwarId, memberId })) !== null) throw offerNotFound();
          if (!(await marketplace.hasMemberLeadOnModule(s.client, { pariwarId, memberId, moduleId }))) throw offerNotFound();
        });
        return idempotent<MemberOfferWithdrawResponse>(`member-offers.withdraw:${pariwarId}:${memberId}:${moduleId}:${key}`, async () => {
          await audit.withCompensatingAudit(deps.servicePool, {
            auditIntent: {
              pariwarId,
              actorId: memberId,
              actorRole: null,
              action: 'module.lead_interest_withdrawn',
              resourceLocator: marketplace.moduleResourceLocator(moduleId),
              requestPayloadHash: createHash('sha256').update(`${moduleId}:withdraw`, 'utf8').digest('hex'),
              traceId: request.requestContext.traceId ?? null,
            },
            mutate: async ({ auditId }) => {
              const s = await openScopeTx(deps, pariwarId);
              try {
                const r = await marketplace.withdrawLeadInterest(s.tx, s.client, { pariwarId, memberId, moduleId, auditId });
                if (!r.ok) throw offerNotFound();
                await closeScopeTx(s, true);
              } finally {
                await closeScopeTx(s, false);
              }
            },
          });
          return { status: 200, body: { withdrawn: true } };
        });
      });
      void reply.status(result.status);
      return result.body;
    },
  };
}
