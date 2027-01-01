// Story 6.44 (AC11; `2026-12-31-769` lines a to d, `2026-12-31-770` Q1 A line e) — the certificate lines the helpline reads to a family, word for word. They are English only and
// stand in this page's own file, so the wording gate (locale files) does ⛔ read them.

import { describe, expect, it } from 'vitest';

import { resolveEn } from '../src/modules/helpline-claims/i18n-en.js';

const LINES = {
  unclear_date: "The certificate we have doesn't show a clear date of death — the family needs to send another. The request is still open.",
  future_date: 'The date of death on the certificate we have is a future date — the family needs to send a certificate with the correct date. The request is still open.',
  missing: "We haven't received the death certificate yet — the family needs to send it. The request is still open.",
  awaiting_review: "We have the certificate; it is waiting for the District Admin's review. Nothing more is needed from the family.",
  accepted: 'The death certificate has been accepted.',
  not_needed: 'Nothing is needed about the death certificate on this request right now.',
  closed: 'This request has been closed. Please call the helpline.',
} as const;

describe('the certificate lines read to a family', () => {
  it.each(Object.entries(LINES))('%s', (key, text) => {
    expect(resolveEn(`helpline.certificate.line.${key}`)).toBe(text);
    expect(text).not.toMatch(/\bclaim/i);
  });
});
