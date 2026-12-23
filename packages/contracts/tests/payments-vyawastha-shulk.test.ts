// Story 3.17 (R37; code review 2026-11-28) — the optional-fee wire shapes, at the contract level (contracts tests run OUTSIDE
// `tsc`: a fixture that drifts from a schema fails here at runtime, nowhere else).
//
//   · `POST /member/vyawastha-shulk/submit` — the request is an EMPTY `.strict()` object: a body with any key is refused;
//   · `GET …/status` — `feeOptional` is REQUIRED (a boolean, ⛔ optional): the payment step reads it to decide whether to
//     offer "Continue without paying";
//   · the Submit RESPONSE — `lockInEntered` and `outstanding` agree (entered ⇒ nothing outstanding; not entered ⇒ at least one
//     step named), and `outstanding` carries the four PRE-payment steps only: Submit evaluates no payment, so it names none.

import { describe, expect, it } from 'vitest';

import {
  LockInGateStep,
  VyawasthaShulkHomeCardsResponse,
  VyawasthaShulkStatusResponse,
  VyawasthaShulkSubmitRequest,
  VyawasthaShulkSubmitResponse,
} from '../src/index.js';

describe('Story 3.17 — the Submit request', () => {
  it('is an EMPTY strict object: `{}` parses, a body with any key is refused', () => {
    expect(VyawasthaShulkSubmitRequest.safeParse({}).success).toBe(true);
    for (const body of [{ pay: false }, { utr: '123456789012' }, { tr: 'x' }, { feeOptional: true }]) {
      expect(VyawasthaShulkSubmitRequest.safeParse(body).success, JSON.stringify(body)).toBe(false);
    }
  });

  it('is not satisfied by a missing or non-object body', () => {
    for (const body of [undefined, null, 'x', []]) {
      expect(VyawasthaShulkSubmitRequest.safeParse(body).success, String(body)).toBe(false);
    }
  });
});

describe('Story 3.17 — the status response carries `feeOptional`', () => {
  const status = { paid: false, lockInEntered: false, outstanding: ['nominees'], feeOptional: true };

  it('parses with `feeOptional`, both ways round', () => {
    expect(VyawasthaShulkStatusResponse.safeParse(status).success).toBe(true);
    expect(VyawasthaShulkStatusResponse.safeParse({ ...status, feeOptional: false }).success).toBe(true);
    expect(VyawasthaShulkStatusResponse.safeParse({ ...status, validThrough: '2027-01-01T00:00:00.000Z' }).success).toBe(true);
  });

  it('⭐ REQUIRES `feeOptional` — a boolean, not optional, not a string', () => {
    const without: Record<string, unknown> = { ...status };
    delete without['feeOptional'];
    expect(VyawasthaShulkStatusResponse.safeParse(without).success).toBe(false);
    for (const bad of ['true', 1, null, undefined]) {
      expect(VyawasthaShulkStatusResponse.safeParse({ ...status, feeOptional: bad }).success, String(bad)).toBe(false);
    }
  });

  it('stays `.strict()`', () => {
    expect(VyawasthaShulkStatusResponse.safeParse({ ...status, extra: 1 }).success).toBe(false);
  });
});

describe('Story 3.17 — the Submit response', () => {
  /** The paths of the issues a parse reports — so a leg proves WHICH rule refused. */
  const refusedAt = (input: unknown): string[] => {
    const r = VyawasthaShulkSubmitResponse.safeParse(input);
    return r.success ? [] : r.error.issues.map((i) => i.path.join('.'));
  };

  it('parses an entered member (nothing outstanding, the snapshot optional) and a member with steps outstanding', () => {
    expect(VyawasthaShulkSubmitResponse.safeParse({ lockInEntered: true, lockInDaysAtJoin: 30, outstanding: [] }).success).toBe(true);
    expect(VyawasthaShulkSubmitResponse.safeParse({ lockInEntered: true, outstanding: [] }).success).toBe(true); // already joined: no snapshot echoed
    expect(VyawasthaShulkSubmitResponse.safeParse({ lockInEntered: false, outstanding: ['nominees', 'tc'] }).success).toBe(true);
  });

  it('⭐ `lockInEntered: true` with a step outstanding is refused — on `outstanding`', () => {
    expect(refusedAt({ lockInEntered: true, outstanding: ['nominees'] })).toEqual(['outstanding']);
    expect(refusedAt({ lockInEntered: true, lockInDaysAtJoin: 30, outstanding: ['kyc', 'tc'] })).toEqual(['outstanding']);
  });

  it('⭐ `lockInEntered: false` with NO step named is refused — on `outstanding` (the member would be told nothing)', () => {
    expect(refusedAt({ lockInEntered: false, outstanding: [] })).toEqual(['outstanding']);
  });

  it('`outstanding` is the four PRE-payment steps and nothing else — Submit names no payment step', () => {
    expect([...LockInGateStep.options]).toEqual(['kyc', 'nominees', 'medical', 'tc']);
    for (const step of LockInGateStep.options) {
      expect(VyawasthaShulkSubmitResponse.safeParse({ lockInEntered: false, outstanding: [step] }).success, step).toBe(true);
    }
    for (const bad of ['payment', 'receipt', 'fee']) {
      expect(VyawasthaShulkSubmitResponse.safeParse({ lockInEntered: false, outstanding: [bad] }).success, bad).toBe(false);
    }
  });

  it('stays `.strict()`, with `lockInEntered` required', () => {
    expect(VyawasthaShulkSubmitResponse.safeParse({ lockInEntered: true, outstanding: [], receipt: {} }).success).toBe(false);
    expect(VyawasthaShulkSubmitResponse.safeParse({ outstanding: [] }).success).toBe(false);
  });
});

describe('Story 3.19b — the home-cards response is ONE frozen boolean', () => {
  it('has the key set EXACTLY [feeCards]', () => {
    expect(Object.keys(VyawasthaShulkHomeCardsResponse.shape)).toEqual(['feeCards']);
    expect(VyawasthaShulkHomeCardsResponse.safeParse({ feeCards: true }).success).toBe(true);
    expect(VyawasthaShulkHomeCardsResponse.safeParse({ feeCards: false }).success).toBe(true);
  });

  it('refuses an extra key (strict: a new key is a NEW endpoint)', () => {
    for (const body of [{ feeCards: true, reason: 'death' }, { feeCards: false, deathReportStands: true }]) {
      expect(VyawasthaShulkHomeCardsResponse.safeParse(body).success, JSON.stringify(body)).toBe(false);
    }
  });

  it('refuses a missing or non-boolean feeCards', () => {
    for (const body of [{}, { feeCards: 'true' }, { feeCards: 1 }, { feeCards: null }, null]) {
      expect(VyawasthaShulkHomeCardsResponse.safeParse(body).success, JSON.stringify(body)).toBe(false);
    }
  });
});
