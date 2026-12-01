// packages/contracts/src/member-offers/dto.ts
//
// THE MEMBER'S PARTNER OFFERS — the member transport DTOs (Story 12.3, Task 4; Decision `2026-12-01-538` QE2, QE5, QE7, QE8, QE9,
// QE12 A, QE15, QE17; `-537` Q2 A). Snake_case wire, `.strict()` throughout, ⛔ `@twt/domain` import (the bundle boundary).
//
// Routes (every one member-session, per-member rate-limited, `Cache-Control: private, no-store`):
//   GET  /api/v1/member/offers?cursor&limit                     — the shelf page
//   GET  /api/v1/member/offers/:moduleId/interest-form          — the four details + digest (`trust_sends` only)
//   POST /api/v1/member/offers/:moduleId/interest               — show interest (Idempotency-Key) → 201 { shown_at }
//   POST /api/v1/member/offers/:moduleId/partner-page           — the partner's page URL, after the re-check (`partner_form` only)
//   POST /api/v1/member/offers/counts                           — card counts, fire-and-forget → 204
//   GET  /api/v1/member/offers/interests?cursor&limit           — the member's interests (also on ended offers)
//   POST /api/v1/member/offers/interests/:moduleId/withdraw     — withdraw an interest (Idempotency-Key) → 200
//
// ⛔ ON ANY RESPONSE (I1, I8): a URL (except the partner page's own response), a secret name, a capacity, places left, branding, a
// partner id, a lead id, an offer date, a delivery status. The only dates are the member's own interest dates — IST `YYYY-MM-DD`.

import { z } from 'zod';

import { Cursor } from '../_common/pagination.js';
import { UuidString } from '../_common/primitives.js';

/** An IST calendar date `YYYY-MM-DD` (the server computes it in SQL; the app shows it DD-MM-YYYY). */
export const MemberOfferDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a date YYYY-MM-DD');
export type MemberOfferDate = z.output<typeof MemberOfferDate>;

/** The two ways an offer works (`-484` Q1 C). ⚠ By-value twin of the domain's `MARKETPLACE_MODULE_LEAD_ROUTES`. */
export const MEMBER_OFFER_LEAD_ROUTES = ['trust_sends', 'partner_form'] as const;
export const MemberOfferLeadRoute = z.enum(MEMBER_OFFER_LEAD_ROUTES);
export type MemberOfferLeadRoute = z.output<typeof MemberOfferLeadRoute>;

/** The languages a member may choose for the partner (`hi | en`). ⚠ By-value twin of the domain's `LEAD_PREFERRED_LANGUAGES`. */
export const MEMBER_OFFER_LANGUAGES = ['hi', 'en'] as const;
export const MemberOfferLanguage = z.enum(MEMBER_OFFER_LANGUAGES);
export type MemberOfferLanguage = z.output<typeof MemberOfferLanguage>;

// ── The shelf (QE2) ────────────────────────────────────────────────────────────────────────────

/** Page-size bounds (QE2). ⚠ By-value twins of the domain's `SHELF_PAGE_DEFAULT_LIMIT` / `SHELF_PAGE_MAX_LIMIT`. */
export const MEMBER_OFFERS_PAGE_DEFAULT = 10;
export const MEMBER_OFFERS_PAGE_MAX = 20;
/** The longest cursor the server builds or accepts. ⚠ By-value twin of the domain's `SHELF_CURSOR_MAX_LENGTH`. */
export const MEMBER_OFFERS_CURSOR_MAX = 256;

/** `GET /api/v1/member/offers?cursor&limit` — `cursor` is the previous page's `next_cursor`. */
export const MemberOffersQuery = z
  .object({
    limit: z.coerce.number().int().positive().max(MEMBER_OFFERS_PAGE_MAX).optional(),
    cursor: Cursor.max(MEMBER_OFFERS_CURSOR_MAX).optional(),
  })
  .strict();
export type MemberOffersQuery = z.output<typeof MemberOffersQuery>;

/** The member's own interest in a `trust_sends` offer: the dates only (`-537` Q2 A). */
export const MemberOfferInterestDates = z.object({ shown_at: MemberOfferDate, withdrawn_at: MemberOfferDate.nullable() }).strict();
export type MemberOfferInterestDates = z.output<typeof MemberOfferInterestDates>;

/** One shelf card — exactly the field pick (I1; the contracts test pins the key set). */
export const MemberOfferShelfItem = z
  .object({
    module_id: UuidString,
    lead_route: MemberOfferLeadRoute,
    partner_name_en: z.string(),
    partner_name_hi: z.string(),
    name_en: z.string(),
    name_hi: z.string(),
    description_en: z.string(),
    description_hi: z.string(),
    /** `trust_sends` only; null when the member has shown no interest (always null on a `partner_form` card). */
    interest: MemberOfferInterestDates.nullable(),
  })
  .strict();
export type MemberOfferShelfItem = z.output<typeof MemberOfferShelfItem>;

/** `GET /api/v1/member/offers` — ⛔ `has_more`: `next_cursor: null` ends the list (the house shape; QE2's recorded variance). */
export const MemberOffersResponse = z
  .object({
    items: z.array(MemberOfferShelfItem),
    next_cursor: Cursor.max(MEMBER_OFFERS_CURSOR_MAX).nullable(),
    /** The home link "Offers you showed interest in" shows only when true (QE15). */
    has_interests: z.boolean(),
  })
  .strict();
export type MemberOffersResponse = z.output<typeof MemberOffersResponse>;

// ── The interest form and submit (QE5, QE8, QE9) ───────────────────────────────────────────────

/** The details digest: an HMAC-SHA-256 (hex, 64 lower-case characters) bound to the member and the offer — Decision `2026-12-01-539` item 2. */
export const MemberOfferDetailsDigest = z.string().regex(/^[0-9a-f]{64}$/, 'must be a 64-character lower-case hex digest');

/** The four details exactly as they would be sent (the name WHOLE; a NULL district is shown as "not recorded"). */
export const MemberOfferDetails = z
  .object({
    full_name: z.string(),
    mobile: z.string(),
    district: z.string().nullable(),
    /** Null when the member never chose — the form then requires a choice (QE9). */
    preferred_language: MemberOfferLanguage.nullable(),
  })
  .strict();
export type MemberOfferDetails = z.output<typeof MemberOfferDetails>;

/** `GET …/:moduleId/interest-form` — the offer's and partner's names, the four details, their digest, and whether a language must be chosen. */
export const MemberOfferInterestFormResponse = z
  .object({
    module_id: UuidString,
    name_en: z.string(),
    name_hi: z.string(),
    partner_name_en: z.string(),
    partner_name_hi: z.string(),
    details: MemberOfferDetails,
    details_digest: MemberOfferDetailsDigest,
    language_choice_required: z.boolean(),
  })
  .strict();
export type MemberOfferInterestFormResponse = z.output<typeof MemberOfferInterestFormResponse>;

/**
 * `POST …/:moduleId/interest` (Idempotency-Key header required) — ⛔ a lead id (the server derives it — G8b), ⛔ the details (the
 * server re-reads them; only the digest travels). `preferred_language` ONLY when the form said `language_choice_required` (else 400).
 * `locale` is the language the screen RENDERED the consent words in (code review 2026-12-01, P6): the server renders the consent text
 * it records from THIS, ⛔ from its own copy of the member's language, so the record says what the member was shown.
 */
export const MemberOfferInterestRequest = z
  .object({
    details_digest: MemberOfferDetailsDigest,
    agreed: z.literal(true),
    preferred_language: MemberOfferLanguage.optional(),
    locale: MemberOfferLanguage,
  })
  .strict();
export type MemberOfferInterestRequest = z.output<typeof MemberOfferInterestRequest>;

/** 201 — the IST date the interest was recorded (a first write and a replay answer the same). */
export const MemberOfferInterestResponse = z.object({ shown_at: MemberOfferDate }).strict();
export type MemberOfferInterestResponse = z.output<typeof MemberOfferInterestResponse>;

// ── The partner's page (QE11) ──────────────────────────────────────────────────────────────────

/** `POST …/:moduleId/partner-page` — body `{}`. */
export const MemberOfferPartnerPageRequest = z.object({}).strict();
/** The stored page, byte for byte — the ONLY response that carries a URL. Never cached by the app. */
export const MemberOfferPartnerPageResponse = z.object({ url: z.string().min(1) }).strict();
export type MemberOfferPartnerPageResponse = z.output<typeof MemberOfferPartnerPageResponse>;

// ── Counts (QE12 A) ────────────────────────────────────────────────────────────────────────────

/** The three kinds the app reports. ⚠ By-value twin of the domain's `PARTNER_FORM_COUNT_KINDS` minus `went_to_partner`. */
export const MEMBER_OFFER_COUNT_KINDS = ['card_shown', 'card_opened', 'came_back'] as const;
export const MemberOfferCountKind = z.enum(MEMBER_OFFER_COUNT_KINDS);
export type MemberOfferCountKind = z.output<typeof MemberOfferCountKind>;
/** At most this many events in one batch. ⚠ By-value twin of the domain's `SHELF_COUNTS_MAX_MODULES`. */
export const MEMBER_OFFER_COUNTS_MAX = 20;

/**
 * `POST /api/v1/member/offers/counts` — fire-and-forget. `module_id` is a plain bounded string: a non-UUID, unknown, `trust_sends` or
 * out-of-audience id is SKIPPED by the server (⛔ a 4xx — the batch carries no member-meaningful refusal). 204, no body.
 */
export const MemberOfferCountsRequest = z
  .object({
    events: z
      .array(z.object({ module_id: z.string().max(64), kind: MemberOfferCountKind }).strict())
      .min(1)
      .max(MEMBER_OFFER_COUNTS_MAX),
  })
  .strict();
export type MemberOfferCountsRequest = z.output<typeof MemberOfferCountsRequest>;

// ── Interests and withdraw (QE15, QE17) ────────────────────────────────────────────────────────

/** Page-size bounds. ⚠ By-value twins of the domain's `INTERESTS_PAGE_DEFAULT_LIMIT` / `INTERESTS_PAGE_MAX_LIMIT`. */
export const MEMBER_OFFER_INTERESTS_PAGE_DEFAULT = 20;
export const MEMBER_OFFER_INTERESTS_PAGE_MAX = 50;

/** `GET /api/v1/member/offers/interests?cursor&limit`. */
export const MemberOfferInterestsQuery = z
  .object({
    limit: z.coerce.number().int().positive().max(MEMBER_OFFER_INTERESTS_PAGE_MAX).optional(),
    cursor: Cursor.max(MEMBER_OFFERS_CURSOR_MAX).optional(),
  })
  .strict();
export type MemberOfferInterestsQuery = z.output<typeof MemberOfferInterestsQuery>;

/** One of the member's interests — keyed by the OFFER (⛔ lead id), dates only. */
export const MemberOfferInterestView = z
  .object({
    module_id: UuidString,
    offer_name_en: z.string(),
    offer_name_hi: z.string(),
    partner_name_en: z.string(),
    partner_name_hi: z.string(),
    shown_at: MemberOfferDate,
    withdrawn_at: MemberOfferDate.nullable(),
  })
  .strict();
export type MemberOfferInterestView = z.output<typeof MemberOfferInterestView>;

export const MemberOfferInterestsResponse = z
  .object({ items: z.array(MemberOfferInterestView), next_cursor: Cursor.max(MEMBER_OFFERS_CURSOR_MAX).nullable() })
  .strict();
export type MemberOfferInterestsResponse = z.output<typeof MemberOfferInterestsResponse>;

/** `POST …/interests/:moduleId/withdraw` (Idempotency-Key header required) — body `{}`. */
export const MemberOfferWithdrawRequest = z.object({}).strict();
/** 200 — withdrawn (also when it already was — idempotent). The app re-reads the list for the date. */
export const MemberOfferWithdrawResponse = z.object({ withdrawn: z.literal(true) }).strict();
export type MemberOfferWithdrawResponse = z.output<typeof MemberOfferWithdrawResponse>;

// ── Errors (QE7) ───────────────────────────────────────────────────────────────────────────────

/**
 * The codes the member routes answer, in the marketplace's `module.*` prefix. ⭐ ONE refusal (`offerNotFound`, 404) for EVERY "you may
 * not use this offer" reason — not found, not offerable, outside the window, no places, not in the audience, and every standing stop
 * (frozen, death reported, left, removed, erased): a per-reason code would tell a frozen member's phone that it is frozen.
 */
export const MEMBER_OFFERS_ERROR_CODES = {
  offerNotFound: 'module.offer_not_found',
  offerRouteMismatch: 'module.offer_route_mismatch',
  interestAlreadyShown: 'module.interest_already_shown',
  detailsChanged: 'module.details_changed',
  offerBusy: 'module.offer_busy',
  cursorInvalid: 'module.cursor_invalid',
  idempotencyKeyRequired: 'module.idempotency_key_required',
  idempotencyInProgress: 'module.idempotency_in_progress',
} as const;
export type MemberOffersErrorCode = (typeof MEMBER_OFFERS_ERROR_CODES)[keyof typeof MEMBER_OFFERS_ERROR_CODES];
