// The admin MODULE surface's handlers — Story 12.2 (`2026-11-01-433`; Task 5.2; the route table in `routes.ts`).
//
// The FIRST production caller of the Story 12.1 module primitive: author a partner offer as an immutable `draft`, register
// partners, publish (a NON-author, step-up), withdraw, and the reads behind the wizard / detail / list pages.
//
// ── READS ride the scope hook's transaction (`request.scopeTx`) ────────────────────────────────────────
// ── WRITES: the questionnaire `tenantWrite` SHAPE with the memorial COMMIT PLACEMENT (I2) ─────────────────
//   `requireIdempotencyKey` → `releaseHookTx` (commit + detach the hook's READ tx — TR1) → `withIdempotency` (claim; a
//   replay returns the RECORDED result; a failure RELEASES the key) → mint the id(s) (QE13 — INSIDE the claim, so a replay
//   returns the same id) → `openScopeTx` (bare BEGIN = READ COMMITTED; `SET LOCAL ROLE twt_app`) → `try` IMMEDIATELY
//   (TR22 — a pre-check refusal outside it would leak a pooled client holding an open transaction) → the QE18 PRE-CHECKS
//   on that SAME transaction (⛔ audit line on a refusal — TR4) → `audit.withCompensatingAudit(servicePool, …)` whose
//   `mutate` runs the 12.1 command(s) on `scopeTx.client` (TR2) and ENDS with `await closeScopeTx(scopeTx, true)` — the
//   COMMIT inside `mutate`, so a failed COMMIT writes the `_rolled_back` line → `finally { closeScopeTx(scopeTx, false) }`
//   (a no-op once closed) → outer `catch` → `mapModuleError`. ⛔ Statement on `scopeTx` after the in-`mutate` COMMIT.
//   `recordToneReviewSignoff` and the idempotency `recordResult` run AFTER the wrapper returns.
//   ⛔ `displayOf` (the questionnaire twin's fail-closed display-name read): the module commands take ⛔ display name.
//   ⚠ Accepted residual (QE13): an ambiguous COMMIT, or a `recordResult` failure after COMMIT, releases the key and the
//   retry creates a second draft — harmless (a draft reaches nobody); the memorial read-back shape is ⛔ copied. It is NOT
//   harmless for the other three writes (12.2 review RP16 / deferred RD3): a PUBLISH retried after that window answers 409
//   `module.not_draft` for a publish that happened, and the `tone_review.signoff` line (emitted after `tenantWrite` returns)
//   is never written — the durable publication row survives; a WITHDRAW retry answers 409 `module.illegal_transition`; a
//   PARTNER CREATE retry mints a new id and answers 409 `module_partner.name_taken` for a partner that was registered
//   (12.2 review RB8). The key is left claimed with ⛔ result — so a same-key retry, on ANY of the four writes, is 409
//   `module.idempotency_in_progress` ("wait a moment") until the 24 h TTL — when the single, swallowed `release` also
//   fails, AND when the API process dies between the key's claim and its settle (`recordResult` / `release`; RB8). The
//   `takeOver` remedy stays RD3's owner's.
//
// ── Actors (QE14) ──────────────────────────────────────────────────────────────────────────────────────
// Every write is `actor: 'operator'`, `actorId` = the session's `users` id. `trustee_archived` under `operator` is legal.
//
// ⛔ A member is reached by nothing here (I8). ⛔ Copy, a URL or a secret name in an audit line, a log or an error message.

import { createHash, randomUUID } from 'node:crypto';

import {
  AuthorModuleRequest,
  CreateModulePartnerRequest,
  ModuleDetailResponse,
  ModuleListQuery,
  ModuleListResponse,
  ModulePartnerListQuery,
  ModulePartnerListResponse,
  ModulePartnerResponse,
  ModuleScopeOptionsResponse,
  PublishModuleRequest,
  RecordPartnerFormTotalsRequest,
  SetModuleShelfPositionRequest,
  type ModuleShelfPositionResponse,
  type ModuleWithdrawnAfterDeliveryQuery,
  type ModuleWithdrawnAfterDeliveryResponse,
  type AuthorModuleResponse,
  type ModulePartnerFormFiguresDto,
  type PublishModuleResponse,
  type RecordPartnerFormTotalsResponse,
  type WithdrawModuleResponse,
} from '@twt/contracts';
import {
  audit,
  canonicalJsonStringify,
  idempotency,
  ids,
  marketplace,
  schema,
  toneReview,
  type Db,
} from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { z } from 'zod';

import type { AppDeps } from '../../context.js';
import { ApiError, BadRequestError, ConflictError, UnauthorizedError } from '../../http-errors.js';
import type { ScopeTx } from '../../types.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { recordToneReviewSignoff } from '../tone-review/index.js';
import { mapModuleError, type ModuleOperation } from './errors.js';

const IDEMPOTENCY_TTL_SECONDS = 24 * 60 * 60;

const toPariwarId = ids.pariwarId;
const toModuleId = ids.moduleId;
const toPartnerId = ids.partnerId;

/** Shown where an admin's display name is not recorded — NEVER a 500 (AC8). */
export const UNNAMED_ADMIN_LABEL = 'An admin (name not recorded)';

/** QE8 — 12.2 writes the all-null branding bundle (⛔ logo upload, ⛔ accent colour). */
const EMPTY_BRANDING_BUNDLE = { version: 1, logo_object_key: null, accent_color_hex: null } as const;

type ModuleRow = schema.MarketplaceModule;

// TOTAL (12.2 review RP10): the shape can be an admin's raw, not yet domain-validated body, and the canonical encoder throws
// on a non-finite number (`1e999` parses to Infinity and passes `z.number()`) or an absurdly deep nesting. A throw here
// happens while the audit-intent arguments are built — a 500 with no audit line where the domain's own parse answers 422 —
// so an unencodable shape hashes to a fixed marker instead and the domain gets to refuse it.
function payloadHash(shape: Record<string, unknown>): string {
  let canonical: string;
  try {
    canonical = canonicalJsonStringify(shape);
  } catch {
    canonical = canonicalJsonStringify({ unhashable: true });
  }
  return createHash('sha256').update(canonical, 'utf8').digest('hex');
}

function iso(d: Date): string {
  return d.toISOString();
}

// A publication tick as STORED (12.2 review RB1): the response states what the row holds, never a hard-coded `true`. The
// row's CHECKs make a false tick unstorable, so a false one here is a broken invariant — a 500, never a `true` it did not read.
function storedTick(value: boolean, column: string): true {
  if (value !== true) throw new Error(`[marketplace] a publication row holds ${column} = ${String(value)} — its CHECK should forbid it`);
  return value;
}

function toSummary(m: ModuleRow): z.input<typeof ModuleListResponse>['items'][number] {
  return {
    module_id: m.moduleId,
    partner_id: m.partnerId,
    name_en: m.nameEn,
    name_hi: m.nameHi,
    current_state: m.currentState,
    archive_reason: m.archiveReason,
    valid_from: iso(m.validFrom),
    valid_until: iso(m.validUntil),
    slot_capacity: m.slotCapacity,
    slots_remaining: m.slotsRemaining,
    created_at: iso(m.createdAt),
  };
}

/** Story 12.5b (QE12 (A), QE13 (A)) — the floored figures, snake_case on the wire. The floor was applied by the domain (I4). */
function toFiguresDto(f: marketplace.PartnerFormFigures): z.input<typeof ModulePartnerFormFiguresDto> {
  const fig = (x: marketplace.FlooredFigure) => ({ figure: x.figure, below_floor: x.belowFloor });
  const kinds = (k: Readonly<Record<marketplace.PartnerFormCountKind, marketplace.FlooredFigure>>) => ({
    card_shown: fig(k.card_shown),
    card_opened: fig(k.card_opened),
    went_to_partner: fig(k.went_to_partner),
    came_back: fig(k.came_back),
  });
  // RD1 (Decision `2026-11-22-490` (1)) — the all-days figures carry `withheld` (the domain decided it; the DTO re-checks it).
  const total = (x: marketplace.CountTotalFigure) => ({ ...fig(x), withheld: x.withheld });
  return {
    counts: {
      card_shown: total(f.counts.card_shown),
      card_opened: total(f.counts.card_opened),
      went_to_partner: total(f.counts.went_to_partner),
      came_back: total(f.counts.came_back),
    },
    days: f.days.map((d) => ({ day: d.day, counts: kinds(d.kinds) })),
    partner_totals: f.partnerTotals.map((t) => ({
      totals_id: t.totalsId,
      period_start: t.periodStart,
      period_end: t.periodEnd,
      entered_at: iso(t.enteredAt),
      stages: t.stages.map((s) => ({ order: s.order, label: s.label, figure: s.figure, below_floor: s.belowFloor })),
    })),
  };
}

function toPartnerResponse(p: schema.MarketplacePartner): z.input<typeof ModulePartnerResponse> {
  return {
    partner_id: p.partnerId,
    display_name_en: p.displayNameEn,
    display_name_hi: p.displayNameHi,
    created_at: iso(p.createdAt),
  };
}

export function createMarketplaceHandlers(deps: AppDeps) {
  const idempotencyStore = idempotency.createKeyedStore(deps.pool);

  function readCtx(request: FastifyRequest): { pariwarId: string; actorId: string; tx: Db } {
    const scopeTx = request.scopeTx;
    const actorId = request.requestContext.actorId;
    if (!scopeTx || !actorId) throw new UnauthorizedError('Authentication required', 'auth.session_required');
    return { pariwarId: scopeTx.pariwarId, actorId, tx: scopeTx.tx };
  }

  function requireIdempotencyKey(request: FastifyRequest): string {
    const raw = request.headers['idempotency-key'];
    const key = typeof raw === 'string' ? raw.trim() : '';
    if (key === '' || key.length > 200) throw new BadRequestError('An Idempotency-Key header is required', 'module.idempotency_key_required');
    return key;
  }

  /** The scope-resolution hook's READ transaction ends BEFORE the write opens its own (the questionnaire twin's copy). */
  async function releaseHookTx(request: FastifyRequest): Promise<void> {
    const hookTx = request.scopeTx;
    if (!hookTx?.scopeSet) return;
    hookTx.scopeSet = false;
    await closeScopeTx(hookTx, true).catch(() => undefined);
    // Detached, so nothing later in this request can reach a client that is back in the pool.
    request.scopeTx = undefined;
  }

  /** Claim the key; a replay returns the RECORDED response; a claim with ⛔ result yet is 409 in progress. */
  async function withIdempotency<T>(idemKey: string, run: () => Promise<T>): Promise<T> {
    const outcome = await idempotencyStore.claim(idemKey, IDEMPOTENCY_TTL_SECONDS);
    if (outcome === 'already_claimed') {
      const stored = await idempotencyStore.getResult(idemKey);
      if (stored !== null) return stored as T;
      throw new ConflictError('A request with this Idempotency-Key is already in progress — please wait and retry', 'module.idempotency_in_progress');
    }
    let settled = false;
    try {
      const out = await run();
      await idempotencyStore.recordResult(idemKey, (out ?? { done: true }) as unknown as Record<string, unknown>);
      settled = true;
      return out;
    } finally {
      if (!settled) await idempotencyStore.release(idemKey).catch(() => undefined);
    }
  }

  interface WriteCtx {
    readonly scopeTx: ScopeTx;
    readonly pariwarId: string;
    readonly actorId: string;
    readonly traceId: string | null;
  }

  /**
   * A tenant write (I2): claim → its own scope transaction → `run` (pre-checks, then `audited`) → ROLLBACK if `run` did
   * not COMMIT. `namespace` builds the key's prefix (QE13 — the store is global, so tenant operations are namespaced).
   */
  async function tenantWrite<T>(
    request: FastifyRequest,
    op: ModuleOperation,
    namespace: (pariwarId: string, actorId: string) => string,
    run: (ctx: WriteCtx) => Promise<T>,
  ): Promise<T> {
    const scopeTx0 = request.scopeTx;
    const actorId = request.requestContext.actorId;
    if (!scopeTx0 || !actorId) throw new UnauthorizedError('Authentication required', 'auth.session_required');
    const pariwarId = scopeTx0.pariwarId;
    const traceId = request.requestContext.traceId ?? null;
    const key = requireIdempotencyKey(request);
    await releaseHookTx(request);
    return withIdempotency(`${namespace(pariwarId, actorId)}:${key}`, async () => {
      const scopeTx = await openScopeTx(deps, pariwarId);
      try {
        return await run({ scopeTx, pariwarId, actorId, traceId });
      } catch (err) {
        return mapModuleError(err, op);
      } finally {
        await closeScopeTx(scopeTx, false); // a no-op once `audited` committed
      }
    });
  }

  /** The audit pairing around the mutation, COMMITTING inside `mutate` (I2 — the memorial placement). */
  async function audited<T>(
    ctx: WriteCtx,
    intent: { action: string; resourceLocator: string; hashShape: Record<string, unknown> },
    mutate: (auditId: string) => Promise<T>,
  ): Promise<T> {
    return audit.withCompensatingAudit(deps.servicePool, {
      auditIntent: {
        pariwarId: ctx.pariwarId,
        actorId: ctx.actorId,
        actorRole: null,
        action: intent.action,
        resourceLocator: intent.resourceLocator,
        requestPayloadHash: payloadHash(intent.hashShape),
        traceId: ctx.traceId,
      },
      mutate: async ({ auditId }) => {
        const out = await mutate(auditId);
        await closeScopeTx(ctx.scopeTx, true); // COMMIT — inside `mutate`, so a failed COMMIT writes the compensating line
        return out;
      },
    });
  }

  async function displayNameOrLabel(actorId: string | null): Promise<string> {
    if (actorId === null) return UNNAMED_ADMIN_LABEL;
    return (await getDisplayName(deps.pool, actorId)) ?? UNNAMED_ADMIN_LABEL;
  }

  // ── Reads ─────────────────────────────────────────────────────────────────────────────────────────────

  async function list(request: FastifyRequest) {
    const { pariwarId, tx } = readCtx(request);
    const q = request.query as z.output<typeof ModuleListQuery>;
    let after: marketplace.ModuleListCursor | undefined;
    try {
      // STRICT decode in JS BEFORE any SQL (QE16 as amended) — a malformed cursor is 400, ⛔ a 500 (TR19).
      after = q.cursor === undefined ? undefined : marketplace.decodeModuleCursor(q.cursor);
    } catch (err) {
      return mapModuleError(err, 'read');
    }
    const page = await marketplace.pageModulesForPariwar(tx, toPariwarId(pariwarId), {
      ...(q.state !== undefined ? { state: q.state } : {}),
      ...(q.limit !== undefined ? { limit: q.limit } : {}),
      ...(after !== undefined ? { after } : {}),
    });
    return { items: page.items.map(toSummary), next_cursor: page.nextCursor } satisfies z.input<typeof ModuleListResponse>;
  }

  async function get(request: FastifyRequest) {
    const { pariwarId, actorId, tx } = readCtx(request);
    const pid = toPariwarId(pariwarId);
    const mid = toModuleId((request.params as { moduleId: string }).moduleId);
    const m = await marketplace.getModule(tx, pid, mid);
    if (m === null) throw new ApiError(404, 'module.not_found', 'This offer was not found');
    const [partner, authorId, publication, leadCount, figures] = await Promise.all([
      marketplace.getPartner(tx, pid, m.partnerId),
      marketplace.getModuleAuthorActorId(tx, pid, mid),
      marketplace.getModulePublication(tx, pid, mid),
      marketplace.countModuleLeads(tx, pid, mid),
      // Story 12.5b — the figures of a `partner_form` offer only (QE18: ⛔ counters for a `trust_sends` one).
      m.leadRoute === 'partner_form' ? marketplace.listPartnerFormFigures(tx, pid, mid) : Promise.resolve(null),
    ]);
    // The FK guarantees a same-Pariwar partner; a missing one is a broken invariant.
    if (partner === null) throw new Error(`[marketplace] module ${mid} names a partner this Pariwar does not hold`);
    const [authorDisplay, reviewerDisplay] = await Promise.all([
      displayNameOrLabel(authorId),
      publication === null ? Promise.resolve(null) : displayNameOrLabel(publication.reviewedByActorId),
    ]);
    const body: z.input<typeof ModuleDetailResponse> = {
      module_id: m.moduleId,
      pariwar_id: m.pariwarId,
      partner_id: m.partnerId,
      partner_display_name_en: partner.displayNameEn,
      partner_display_name_hi: partner.displayNameHi,
      name_en: m.nameEn,
      name_hi: m.nameHi,
      description_en: m.descriptionEn,
      description_hi: m.descriptionHi,
      eligibility_filter: m.eligibilityFilter,
      scope_filter: m.scopeFilter,
      valid_from: iso(m.validFrom),
      valid_until: iso(m.validUntil),
      slot_capacity: m.slotCapacity,
      slots_remaining: m.slotsRemaining,
      lead_route: m.leadRoute,
      lead_handoff_url: m.leadHandoffUrl,
      lead_handoff_signing_key_secret_name: m.leadHandoffSigningKeySecretName,
      partner_form_url: m.partnerFormUrl,
      branding_bundle: {
        version: 1,
        logo_object_key: (m.brandingBundle.logo_object_key as string | null | undefined) ?? null,
        // `?? null` like its sibling (12.2 review RB2): a stored bundle without the key reads as null, never a strict-DTO 500.
        accent_color_hex: (m.brandingBundle.accent_color_hex as string | null | undefined) ?? null,
      },
      current_state: m.currentState,
      archive_reason: m.archiveReason,
      created_at: iso(m.createdAt),
      updated_at: iso(m.updatedAt),
      author_display_name: authorDisplay,
      // Fails CLOSED: an unknown author reads as the viewer's own, so the UI never offers Publish for it (QE9).
      authored_by_viewer: authorId === null || authorId === actorId,
      publication:
        publication === null
          ? null
          : {
              published_event_type: publication.publishedEventType,
              reviewer_display_name: reviewerDisplay ?? UNNAMED_ADMIN_LABEL,
              reviewed_at: iso(publication.reviewedAt),
              hindi_reviewed: storedTick(publication.hindiReviewed, 'hindi_reviewed'),
              partner_agreement_confirmed: storedTick(publication.partnerAgreementConfirmed, 'partner_agreement_confirmed'),
              tone_signoff_content_hash: publication.toneSignoffContentHash,
              lead_route: publication.leadRoute,
            },
      lead_count: leadCount,
      partner_form_figures: figures === null ? null : toFiguresDto(figures),
    };
    return body;
  }

  async function scopeOptions(request: FastifyRequest) {
    const { pariwarId, tx } = readCtx(request);
    // `deps.clock()` — the clock the scope hook loaded its tree with (QE5).
    const o = await marketplace.listModuleScopeOptions(tx, toPariwarId(pariwarId), deps.clock());
    const opt = (x: marketplace.ModuleScopeOption) => ({
      value: x.value,
      state: x.state,
      usable: x.usable,
      unusable_reason: x.unusableReason,
    });
    return {
      geo_tree_version: o.geoTreeVersion,
      states: o.states.map(opt),
      districts: o.districts.map(opt),
      district_source: o.districtSource,
      districts_truncated: o.districtsTruncated,
    } satisfies z.input<typeof ModuleScopeOptionsResponse>;
  }

  async function listPartners(request: FastifyRequest) {
    const { pariwarId, tx } = readCtx(request);
    const q = request.query as z.output<typeof ModulePartnerListQuery>;
    const rows = await marketplace.listPartnersForPariwar(tx, toPariwarId(pariwarId), {
      ...(q.limit !== undefined ? { limit: q.limit } : {}),
    });
    return { items: rows.map(toPartnerResponse) } satisfies z.input<typeof ModulePartnerListResponse>;
  }

  // ── Writes ────────────────────────────────────────────────────────────────────────────────────────────

  async function createPartner(request: FastifyRequest, reply: FastifyReply) {
    const body = request.body as z.output<typeof CreateModulePartnerRequest>;
    const out = await tenantWrite(
      request,
      'partner',
      (p, a) => `module_partner.create:${p}:${a}`,
      async (ctx) => {
        // PRE-CHECK (QE18): the PURE name parse, BEFORE the wrapper — a refused name writes ⛔ audit line.
        const names = marketplace.parsePartnerDisplayNames({
          displayNameEn: body.display_name_en,
          displayNameHi: body.display_name_hi,
        });
        const partnerId = toPartnerId(randomUUID());
        return audited(
          ctx,
          {
            action: 'module_partner.created',
            resourceLocator: marketplace.partnerResourceLocator(partnerId),
            hashShape: { display_name_en: names.displayNameEn, display_name_hi: names.displayNameHi },
          },
          async (auditId) =>
            toPartnerResponse(
              await marketplace.createPartner(ctx.scopeTx.client, {
                ...names,
                pariwarId: toPariwarId(ctx.pariwarId),
                partnerId,
                actorId: ctx.actorId,
                auditId,
              }),
            ),
        );
      },
    );
    return reply.code(201).send(out);
  }

  async function author(request: FastifyRequest, reply: FastifyReply) {
    const body = request.body as z.output<typeof AuthorModuleRequest>;
    const out = await tenantWrite(
      request,
      'author',
      (p, a) => `module.author:${p}:${a}`,
      async (ctx): Promise<AuthorModuleResponse> => {
        const pid = toPariwarId(ctx.pariwarId);
        const db = ctx.scopeTx.tx;
        // PRE-CHECKS on the WRITE transaction (QE18) — ⛔ audit line on a refusal.
        // (1) The partner is registered in THIS Pariwar (the DTO already guaranteed a UUID — TR19).
        if ((await marketplace.getPartner(db, pid, toPartnerId(body.partner_id))) === null) {
          throw new marketplace.ModulePartnerUnknownError(body.partner_id);
        }
        // (2) C11 (QE5): only a WELL-FORMED filter is checked here; a malformed one is left to the manifest parse
        // inside the wrapper (422 `module.manifest_invalid`). `at` = this transaction's DB `now()` (TR3).
        const scope = marketplace.ScopeFilterV1Schema.safeParse(body.scope_filter);
        if (scope.success) {
          const now = await ctx.scopeTx.client.query<{ now: Date }>('SELECT now() AS now');
          await marketplace.assertScopeValuesRecorded(db, pid, scope.data, now.rows[0]!.now);
        }
        const moduleId = toModuleId(randomUUID());
        const manifest: Record<string, unknown> = { ...body, branding_bundle: EMPTY_BRANDING_BUNDLE };
        return audited(
          ctx,
          { action: 'module.authored', resourceLocator: marketplace.moduleResourceLocator(moduleId), hashShape: manifest },
          async (auditId) => {
            await marketplace.authorModule(ctx.scopeTx.client, {
              pariwarId: pid,
              moduleId,
              auditId,
              actor: 'operator',
              actorId: ctx.actorId,
              manifest,
            });
            return { module_id: moduleId, state: 'draft' };
          },
        );
      },
    );
    return reply.code(201).send(out);
  }

  async function publish(request: FastifyRequest) {
    const mid = toModuleId((request.params as { moduleId: string }).moduleId);
    const ticks = request.body as z.output<typeof PublishModuleRequest>;
    const locator = marketplace.moduleResourceLocator(mid);
    let signoff: { reviewedBy: string; contentHash: string; pariwarId: string; traceId: string | null } | null = null;
    const out = await tenantWrite(
      request,
      'publish',
      (p, a) => `module.publish:${p}:${a}:${mid}`,
      async (ctx): Promise<PublishModuleResponse> => {
        const pid = toPariwarId(ctx.pariwarId);
        const db = ctx.scopeTx.tx;
        // PRE-READ on the WRITE transaction (TR3): it and the command see the SAME `now()`, so the schedule / activate
        // choice cannot drift. ⛔ Lock here — the command takes it.
        const nowRes = await ctx.scopeTx.client.query<{ now: Date }>('SELECT now() AS now');
        const now = nowRes.rows[0]!.now;
        const m = await marketplace.getModule(db, pid, mid);
        if (m === null) throw new marketplace.ModuleGenesisMissingError(mid); // another Pariwar's id, or unknown → 404
        if (m.currentState !== 'draft') throw new ApiError(409, 'module.not_draft', 'Only a draft can be published');
        if (now.getTime() >= m.validUntil.getTime()) {
          throw new ApiError(409, 'module.window_ended', 'The offer window has already ended');
        }
        // Story 12.5b (QE6 (A); `-486` R1 A) — the PUBLISHER chooses the route again; it must be the manifest's (immutable). A
        // mismatch is refused HERE, before the audit wrapper: ⛔ write, ⛔ audit line. The remedy is Withdraw + a corrected copy.
        if (ticks.lead_route !== m.leadRoute) {
          throw new ApiError(
            409,
            'module.lead_route_mismatch',
            'The way this offer works was set when it was written and cannot be changed — withdraw it and have a corrected copy written',
            { offer_lead_route: m.leadRoute },
          );
        }
        // The tone gate (Story 2.2 / ADR-0019 invariant (b)): the publisher is NEVER the author (QE9, I4).
        const authorId = await marketplace.getModuleAuthorActorId(db, pid, mid);
        const partner = await marketplace.getPartner(db, pid, m.partnerId);
        if (partner === null) throw new Error(`[marketplace] module ${mid} names a partner this Pariwar does not hold`);
        const contentHash = marketplace.moduleToneContentHash(m, partner);
        const gate =
          authorId === null
            ? null // TR21: `reviewedBy === null` is never true, so the pure gate alone would let a null author through
            : toneReview.evaluateToneReviewGate({
                signoff: { reviewedBy: ctx.actorId, resourceLocator: locator, contentHash },
                authoredBy: authorId,
                resourceLocator: locator,
              });
        if (gate === null || !gate.allowed) {
          const denial: toneReview.ToneReviewDenial =
            gate === null
              ? { reason: 'signoff-missing', resourceLocator: locator, authoredBy: 'unknown', reviewedBy: null }
              : gate.denial;
          // `pariwarId` passed EXPLICITLY — the hook's `request.scopeTx` is gone after `releaseHookTx`.
          deps.toneReviewAuditSink.emit({
            type: 'tone_review.publish_blocked',
            actorId: ctx.actorId,
            pariwarId: ctx.pariwarId,
            ...(ctx.traceId !== null ? { traceId: ctx.traceId } : {}),
            resourceLocator: locator,
            context: {
              reason: gate === null ? 'author-unknown' : denial.reason,
              authoredBy: authorId,
              reviewedBy: ctx.actorId,
            },
            at: deps.clock(),
          });
          throw new toneReview.ToneReviewRequiredError(denial);
        }
        // QE7 (A): a future start SCHEDULES (the 5-minute sweep activates it); otherwise it goes live now.
        const publishedEventType = now.getTime() < m.validFrom.getTime() ? 'module.scheduled' : 'module.activated';
        const result = await audited(
          ctx,
          {
            action: publishedEventType, // the audit action equals the event type (12.1 QE3)
            resourceLocator: locator,
            hashShape: { module_id: mid, content_hash: contentHash, ...ticks },
          },
          async (auditId): Promise<PublishModuleResponse> => {
            const base = { pariwarId: pid, moduleId: mid, auditId, actor: 'operator' as const, actorId: ctx.actorId };
            if (publishedEventType === 'module.scheduled') await marketplace.scheduleModule(ctx.scopeTx.client, base);
            else await marketplace.activateModule(ctx.scopeTx.client, base);
            await marketplace.recordModulePublication(ctx.scopeTx.client, {
              module: m,
              publishedEventType,
              reviewedBy: ctx.actorId,
              hindiReviewed: true,
              partnerAgreementConfirmed: true,
              contentHash,
              auditId,
              // The publisher's choice (QE6 (A)) — equal to the module's by the pre-check AND by the composite FK (I8).
              leadRoute: ticks.lead_route,
            });
            return {
              module_id: mid,
              state: publishedEventType === 'module.scheduled' ? 'scheduled' : 'active',
              published_event_type: publishedEventType,
            };
          },
        );
        signoff = { reviewedBy: ctx.actorId, contentHash, pariwarId: ctx.pariwarId, traceId: ctx.traceId };
        return result;
      },
    );
    // AFTER the wrapper returned and the transaction COMMITTED (I2): the success line. A replay records ⛔ second one.
    if (signoff !== null) {
      const s: { reviewedBy: string; contentHash: string; pariwarId: string; traceId: string | null } = signoff;
      recordToneReviewSignoff(deps, {
        reviewedBy: s.reviewedBy,
        resourceLocator: locator,
        contentHash: s.contentHash,
        pariwarId: s.pariwarId,
        ...(s.traceId !== null ? { traceId: s.traceId } : {}),
      });
    }
    return out;
  }

  async function withdraw(request: FastifyRequest) {
    const mid = toModuleId((request.params as { moduleId: string }).moduleId);
    return tenantWrite(
      request,
      'withdraw',
      (p, a) => `module.withdraw:${p}:${a}:${mid}`,
      async (ctx): Promise<WithdrawModuleResponse> =>
        audited(
          ctx,
          { action: 'module.archived', resourceLocator: marketplace.moduleResourceLocator(mid), hashShape: { module_id: mid } },
          async (auditId) => {
            // Any `module.manage` holder — the author included; ⛔ step-up (QE10, the banner `retract` precedent).
            await marketplace.archiveModule(ctx.scopeTx.client, {
              pariwarId: toPariwarId(ctx.pariwarId),
              moduleId: mid,
              auditId,
              actor: 'operator',
              actorId: ctx.actorId,
              reason: 'trustee_archived',
            });
            return { module_id: mid, state: 'archived' };
          },
        ),
    );
  }

  /**
   * ⭐ Story 12.5b (QE12 (A); `-486` R3 B) — record the partner's OWN totals for one period, entered by staff (`module.manage`).
   * PRE-CHECKS before the wrapper (⛔ audit line on a refusal): the shape (422 `module.partner_form_totals_invalid`), the module is
   * in this Pariwar (404), is a `partner_form` offer (409 `module.not_partner_form`) and the period overlaps no DIFFERENT one (409
   * `module.partner_form_totals_overlap`, R2P17). Audited `module.partner_form_totals_recorded`
   * on `module/<id>` — it names ⛔ member. ⛔ An inbound partner route: staff type in what the partner sent (the 12.5 boundary
   * fence is unchanged — I10).
   */
  async function recordTotals(request: FastifyRequest, reply: FastifyReply) {
    const mid = toModuleId((request.params as { moduleId: string }).moduleId);
    const body = request.body as z.output<typeof RecordPartnerFormTotalsRequest>;
    const out = await tenantWrite(
      request,
      'totals',
      (p, a) => `module.partner_form_totals:${p}:${a}:${mid}`,
      async (ctx): Promise<RecordPartnerFormTotalsResponse> => {
        const parsed = marketplace.PartnerFormTotalsInputSchema.safeParse(body);
        if (!parsed.success) throw new marketplace.PartnerFormTotalsInvalidError(parsed.error);
        const m = await marketplace.getModule(ctx.scopeTx.tx, toPariwarId(ctx.pariwarId), mid);
        if (m === null) throw new marketplace.ModuleGenesisMissingError(mid);
        if (m.leadRoute !== 'partner_form') throw new marketplace.ModuleNotPartnerFormError(mid);
        // Review R2P17: a period overlapping a DIFFERENT one is refused BEFORE the audit line (a refusal writes none); the command repeats
        // the check under the offer's lock, so two concurrent entries cannot both pass.
        const clash = await marketplace.findOverlappingTotalsPeriod(
          ctx.scopeTx.client,
          toPariwarId(ctx.pariwarId),
          mid,
          parsed.data.period_start,
          parsed.data.period_end,
        );
        if (clash !== null) throw new marketplace.PartnerFormTotalsOverlapError(mid, clash.periodStart, clash.periodEnd);
        return audited(
          ctx,
          // Review RP2: the hash is of the validated, FLOORED entry (⛔ the raw body) — the line is permanent and the hash unkeyed, so a raw
          // below-5 figure could be recovered from its five candidates. Every figure 0–4 now gives the same line.
          {
            action: 'module.partner_form_totals_recorded',
            resourceLocator: marketplace.moduleResourceLocator(mid),
            hashShape: { module_id: mid, ...marketplace.partnerFormTotalsAuditShape(parsed.data) },
          },
          async (auditId) => {
            const r = await marketplace.recordPartnerFormTotals(ctx.scopeTx.client, {
              pariwarId: toPariwarId(ctx.pariwarId),
              moduleId: mid,
              totals: body,
              enteredByActorId: ctx.actorId,
              auditId,
            });
            return { totals_id: r.totalsId, stages: r.stages };
          },
        );
      },
    );
    return reply.code(201).send(out);
  }

  // ── Story 12.3 (`2026-12-01-538` QE3 A, QE16 A) — the curated shelf position, the staff signal ──────────────────────────────────

  /** GET …/modules/:moduleId/shelf-position — the position, or null (unpositioned — it follows every positioned offer). */
  async function getShelfPosition(request: FastifyRequest): Promise<ModuleShelfPositionResponse> {
    const { pariwarId, tx } = readCtx(request);
    const mid = toModuleId((request.params as { moduleId: string }).moduleId);
    if ((await marketplace.getModule(tx, toPariwarId(pariwarId), mid)) === null) return mapModuleError(new marketplace.ModuleGenesisMissingError(mid), 'read');
    const client = request.scopeTx!.client;
    return { position: await marketplace.getModuleShelfPosition(client, { pariwarId: toPariwarId(pariwarId), moduleId: mid }) };
  }

  /**
   * PUT …/modules/:moduleId/shelf-position (`module.manage`, Idempotency-Key, audited `module.shelf_position_set`, UPSERT) — QE3 A. The
   * module must be this Pariwar's (404 otherwise, ⛔ audit line); any state (a position set on a draft waits for it to go live). ⚠ The
   * control sits with `pariwar_admin` (`module.manage`), ⛔ a trustee — the epic's "partner-trustee-curated" variance, recorded in `-538`.
   */
  async function setShelfPosition(request: FastifyRequest): Promise<ModuleShelfPositionResponse> {
    const mid = toModuleId((request.params as { moduleId: string }).moduleId);
    const { position } = request.body as z.output<typeof SetModuleShelfPositionRequest>;
    return tenantWrite(
      request,
      'position',
      (p, a) => `module.shelf_position:${p}:${a}:${mid}`,
      async (ctx): Promise<ModuleShelfPositionResponse> => {
        if ((await marketplace.getModule(ctx.scopeTx.tx, toPariwarId(ctx.pariwarId), mid)) === null) throw new marketplace.ModuleGenesisMissingError(mid);
        return audited(
          ctx,
          { action: 'module.shelf_position_set', resourceLocator: marketplace.moduleResourceLocator(mid), hashShape: { module_id: mid, position } },
          async (auditId) => {
            await marketplace.setModuleShelfPosition(ctx.scopeTx.client, {
              pariwarId: toPariwarId(ctx.pariwarId),
              moduleId: mid,
              position,
              actorId: ctx.actorId,
              auditId,
            });
            return { position };
          },
        );
      },
    );
  }

  /**
   * GET …/modules/:moduleId/withdrawn-after-delivery?limit — QE16 A: this offer's interests withdrawn AFTER the details were sent — the lead
   * and two dates, ⛔ member name. WHO on staff tells the partner stays `-484` "not covered" and Row 54 (e).
   */
  async function withdrawnAfterDelivery(request: FastifyRequest): Promise<ModuleWithdrawnAfterDeliveryResponse> {
    const { pariwarId, tx } = readCtx(request);
    const mid = toModuleId((request.params as { moduleId: string }).moduleId);
    const q = request.query as ModuleWithdrawnAfterDeliveryQuery;
    if ((await marketplace.getModule(tx, toPariwarId(pariwarId), mid)) === null) return mapModuleError(new marketplace.ModuleGenesisMissingError(mid), 'read');
    const rows = await marketplace.listInterestsWithdrawnAfterDelivery(request.scopeTx!.client, {
      pariwarId: toPariwarId(pariwarId),
      moduleId: mid,
      ...(q.limit !== undefined ? { limit: q.limit } : {}),
    });
    return { items: rows.map((r) => ({ lead_id: r.leadId, delivered_on: r.deliveredOn, withdrawn_on: r.withdrawnOn })) };
  }

  return {
    list,
    get,
    scopeOptions,
    listPartners,
    createPartner,
    author,
    publish,
    withdraw,
    recordTotals,
    getShelfPosition,
    setShelfPosition,
    withdrawnAfterDelivery,
  };
}
