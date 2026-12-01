// Story 12.3 (Task 4; AC2 I1 key set, AC4, AC6, AC7; QE5, QE7) — the member offer DTOs, and their by-value twins drift-guarded against
// @twt/domain (this test never ships, so it may import the domain — the bundle boundary binds `src/` only).

import { marketplace, schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import {
  MEMBER_OFFER_COUNTS_MAX,
  MEMBER_OFFER_COUNT_KINDS,
  MEMBER_OFFER_INTERESTS_PAGE_DEFAULT,
  MEMBER_OFFER_INTERESTS_PAGE_MAX,
  MEMBER_OFFER_LANGUAGES,
  MEMBER_OFFER_LEAD_ROUTES,
  MEMBER_OFFERS_CURSOR_MAX,
  MEMBER_OFFERS_ERROR_CODES,
  MEMBER_OFFERS_PAGE_DEFAULT,
  MEMBER_OFFERS_PAGE_MAX,
  MemberOfferCountsRequest,
  MemberOfferInterestFormResponse,
  MemberOfferInterestRequest,
  MemberOfferInterestView,
  MemberOfferShelfItem,
  MemberOffersQuery,
  MemberOffersResponse,
} from '../src/member-offers/index.js';
import {
  MODULE_SHELF_POSITION_MAX,
  MODULE_SHELF_POSITION_MIN,
  MODULE_WITHDRAWN_AFTER_DELIVERY_MAX,
  ModuleWithdrawnAfterDeliveryItem,
  SetModuleShelfPositionRequest,
} from '../src/modules/index.js';

const ITEM = {
  module_id: '0f8fad5b-d9cb-469f-a165-70867728950e',
  lead_route: 'trust_sends',
  partner_name_en: 'HDFC',
  partner_name_hi: 'एचडीएफसी',
  name_en: 'Home loan',
  name_hi: 'गृह ऋण',
  description_en: 'About',
  description_hi: 'विवरण',
  interest: { shown_at: '2026-12-01', withdrawn_at: null },
};

describe('the shelf item — exactly the field pick (I1)', () => {
  it('the key set is exactly these nine', () => {
    expect(Object.keys(MemberOfferShelfItem.shape).sort()).toEqual(
      ['description_en', 'description_hi', 'interest', 'lead_route', 'module_id', 'name_en', 'name_hi', 'partner_name_en', 'partner_name_hi'].sort(),
    );
    expect(MemberOfferShelfItem.parse(ITEM)).toEqual(ITEM);
  });

  it.each(['partner_form_url', 'lead_handoff_url', 'slot_capacity', 'slots_remaining', 'branding_bundle', 'partner_id', 'lead_id', 'valid_from', 'valid_until', 'status'])(
    'a %s on an item is refused (.strict())',
    (key) => {
      expect(MemberOfferShelfItem.safeParse({ ...ITEM, [key]: 'x' }).success).toBe(false);
    },
  );

  it('the interest carries the two dates only; a datetime is refused', () => {
    expect(MemberOfferShelfItem.safeParse({ ...ITEM, interest: { shown_at: '2026-12-01T10:00:00Z', withdrawn_at: null } }).success).toBe(false);
    expect(MemberOfferShelfItem.safeParse({ ...ITEM, interest: { shown_at: '2026-12-01', withdrawn_at: null, status: 'delivered' } }).success).toBe(false);
  });

  it('the page has no has_more (next_cursor null ends it); the interest view carries no lead id', () => {
    expect(Object.keys(MemberOffersResponse.shape).sort()).toEqual(['has_interests', 'items', 'next_cursor']);
    expect(Object.keys(MemberOfferInterestView.shape)).not.toContain('lead_id');
  });
});

describe('requests', () => {
  it('the shelf query bounds limit (1–20) and the cursor (≤ 256)', () => {
    expect(MemberOffersQuery.parse({ limit: '5' })).toEqual({ limit: 5 });
    expect(MemberOffersQuery.safeParse({ limit: '21' }).success).toBe(false);
    expect(MemberOffersQuery.safeParse({ limit: '0' }).success).toBe(false);
    expect(MemberOffersQuery.safeParse({ cursor: 'a'.repeat(257) }).success).toBe(false);
  });

  it('the interest request: agreed must be true; ⛔ lead id; ⛔ details; the digest is 64 hex', () => {
    const ok = { details_digest: 'a'.repeat(64), agreed: true, locale: 'hi' as const };
    expect(MemberOfferInterestRequest.parse(ok)).toEqual(ok);
    // P6: the rendered locale is REQUIRED and is one of the two languages — the server records the consent words from it.
    expect(MemberOfferInterestRequest.parse({ ...ok, locale: 'en' }).locale).toBe('en');
    const { locale: _omitted, ...noLocale } = ok;
    void _omitted;
    expect(MemberOfferInterestRequest.safeParse(noLocale).success).toBe(false);
    expect(MemberOfferInterestRequest.safeParse({ ...ok, locale: 'fr' }).success).toBe(false);
    expect(MemberOfferInterestRequest.safeParse({ ...ok, locale: null }).success).toBe(false);
    expect(MemberOfferInterestRequest.parse({ ...ok, preferred_language: 'hi' })).toEqual({ ...ok, preferred_language: 'hi' });
    expect(MemberOfferInterestRequest.safeParse({ ...ok, agreed: false }).success).toBe(false);
    expect(MemberOfferInterestRequest.safeParse({ ...ok, lead_id: '0f8fad5b-d9cb-469f-a165-70867728950e' }).success).toBe(false);
    expect(MemberOfferInterestRequest.safeParse({ ...ok, full_name: 'x' }).success).toBe(false);
    expect(MemberOfferInterestRequest.safeParse({ ...ok, details_digest: 'A'.repeat(64) }).success).toBe(false);
    expect(MemberOfferInterestRequest.safeParse({ ...ok, preferred_language: 'fr' }).success).toBe(false);
  });

  it('counts: 1–20 events; a non-UUID module id passes the SHAPE (the server skips it, ⛔ a 400); an unknown kind is refused', () => {
    expect(MemberOfferCountsRequest.safeParse({ events: [{ module_id: 'not-a-uuid', kind: 'card_shown' }] }).success).toBe(true);
    expect(MemberOfferCountsRequest.safeParse({ events: [] }).success).toBe(false);
    expect(MemberOfferCountsRequest.safeParse({ events: Array.from({ length: 21 }, () => ({ module_id: 'x', kind: 'card_shown' })) }).success).toBe(false);
    expect(MemberOfferCountsRequest.safeParse({ events: [{ module_id: 'x', kind: 'went_to_partner' }] }).success).toBe(false);
  });

  it('the form response is SHAPE only: a null language with a required choice parses — and so does a null language with NO required choice; the PAIRING is the server\'s (pinned live in the API spec, AC4 / QE9)', () => {
    const form = {
      module_id: ITEM.module_id,
      name_en: 'n',
      name_hi: 'n',
      partner_name_en: 'p',
      partner_name_hi: 'p',
      details: { full_name: 'रीना कुमारी सिंह', mobile: '+919876543210', district: null, preferred_language: null },
      details_digest: 'b'.repeat(64),
      language_choice_required: true,
    };
    expect(MemberOfferInterestFormResponse.parse(form)).toEqual(form);
    // The schema does NOT tie the two fields together (a refine would take `.shape` away from the drift guards), so this also parses:
    const unpaired = { ...form, language_choice_required: false };
    expect(MemberOfferInterestFormResponse.parse(unpaired)).toEqual(unpaired);
  });

  it('admin: the position is an integer 1–9999; the staff item carries the lead and two dates only', () => {
    expect(SetModuleShelfPositionRequest.safeParse({ position: 0 }).success).toBe(false);
    expect(SetModuleShelfPositionRequest.safeParse({ position: 10_000 }).success).toBe(false);
    expect(SetModuleShelfPositionRequest.safeParse({ position: 1.5 }).success).toBe(false);
    expect(SetModuleShelfPositionRequest.parse({ position: 9999 })).toEqual({ position: 9999 });
    expect(Object.keys(ModuleWithdrawnAfterDeliveryItem.shape).sort()).toEqual(['delivered_on', 'lead_id', 'withdrawn_on']);
  });

  it('admin (`-540`, code review P35): `delivered_on` is null for a lead that MAY have been sent; a withdrawn day stays required', () => {
    const lead_id = ITEM.module_id;
    expect(ModuleWithdrawnAfterDeliveryItem.parse({ lead_id, delivered_on: null, withdrawn_on: '2026-12-01' }).delivered_on).toBeNull();
    expect(ModuleWithdrawnAfterDeliveryItem.parse({ lead_id, delivered_on: '2026-11-30', withdrawn_on: '2026-12-01' }).delivered_on).toBe('2026-11-30');
    expect(ModuleWithdrawnAfterDeliveryItem.safeParse({ lead_id, delivered_on: '30-11-2026', withdrawn_on: '2026-12-01' }).success).toBe(false);
    expect(ModuleWithdrawnAfterDeliveryItem.safeParse({ lead_id, delivered_on: null, withdrawn_on: null }).success).toBe(false);
    expect(ModuleWithdrawnAfterDeliveryItem.safeParse({ lead_id, withdrawn_on: '2026-12-01' }).success).toBe(false);
  });
});

describe('QE7 — the error codes', () => {
  it('are the marketplace module.* codes, one refusal for every "may not use this offer" reason', () => {
    expect(MEMBER_OFFERS_ERROR_CODES).toEqual({
      offerNotFound: 'module.offer_not_found',
      offerRouteMismatch: 'module.offer_route_mismatch',
      interestAlreadyShown: 'module.interest_already_shown',
      detailsChanged: 'module.details_changed',
      offerBusy: 'module.offer_busy',
      cursorInvalid: 'module.cursor_invalid',
      idempotencyKeyRequired: 'module.idempotency_key_required',
      idempotencyInProgress: 'module.idempotency_in_progress',
    });
  });
});

describe('drift guards against @twt/domain', () => {
  it('routes, languages and count kinds', () => {
    expect([...MEMBER_OFFER_LEAD_ROUTES]).toEqual([...schema.MARKETPLACE_MODULE_LEAD_ROUTES]);
    expect([...MEMBER_OFFER_LANGUAGES]).toEqual([...marketplace.LEAD_PREFERRED_LANGUAGES]);
    expect([...MEMBER_OFFER_COUNT_KINDS]).toEqual(schema.PARTNER_FORM_COUNT_KINDS.filter((k) => k !== 'went_to_partner'));
  });

  it('page sizes, the cursor bound, the counts bound, the position range and the staff list bound', () => {
    expect([MEMBER_OFFERS_PAGE_DEFAULT, MEMBER_OFFERS_PAGE_MAX]).toEqual([marketplace.SHELF_PAGE_DEFAULT_LIMIT, marketplace.SHELF_PAGE_MAX_LIMIT]);
    expect([MEMBER_OFFER_INTERESTS_PAGE_DEFAULT, MEMBER_OFFER_INTERESTS_PAGE_MAX]).toEqual([
      marketplace.INTERESTS_PAGE_DEFAULT_LIMIT,
      marketplace.INTERESTS_PAGE_MAX_LIMIT,
    ]);
    expect(MEMBER_OFFERS_CURSOR_MAX).toBe(marketplace.SHELF_CURSOR_MAX_LENGTH);
    expect(MEMBER_OFFERS_CURSOR_MAX).toBe(marketplace.MODULE_CURSOR_MAX_LENGTH);
    expect(MEMBER_OFFER_COUNTS_MAX).toBe(marketplace.SHELF_COUNTS_MAX_MODULES);
    expect([MODULE_SHELF_POSITION_MIN, MODULE_SHELF_POSITION_MAX]).toEqual([schema.SHELF_POSITION_MIN, schema.SHELF_POSITION_MAX]);
    expect(MODULE_WITHDRAWN_AFTER_DELIVERY_MAX).toBe(marketplace.WITHDRAWN_AFTER_DELIVERY_MAX_LIMIT);
  });

  it('a server-built shelf cursor fits the bound', () => {
    const c = marketplace.encodeShelfCursor({
      position: 10_000,
      validFromExact: '2026-12-01 10:00:00.123456+05:30',
      moduleId: ITEM.module_id as never,
    });
    expect(c.length).toBeLessThan(MEMBER_OFFERS_CURSOR_MAX);
    expect(MemberOffersResponse.shape.next_cursor.safeParse(c).success).toBe(true);
  });
});
