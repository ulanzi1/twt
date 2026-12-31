// The claim-correction SMS copy ↔ the registered DLT text — the LOCKSTEP (Story 6.19b, AC3, AC11b "the message"; D32,
// D33; the `dpdpa-consent-copy` / `claim-contact-copy` precedent). A DLT gateway rejects any content that does not
// byte-match its registered template, so for BOTH messages in BOTH locales: the REAL `t()` (⛔ never a stub) renders
// EXACTLY the registered text when each variable is the `{#var#}` token; the request sheet carries the same text; and
// the body is name-free, carries the reference and the helpline number, and ⛔ no deadline. ⭐ Each variable renders
// with its OWN marker (a swap fails), and the Hindi deny-list is matched as substrings (`\b` is ASCII-only).

// ⭐ Story 6.34 (AC3; TV2 / TV4 / TV13): every entry DECLARES its slots' TRAI types — the shape check passes, the slot
// names are the i18n `{param}`s in order (both locales), a render through the real `t()` keyed by slot NAME places each
// marker in slot order, and the sheet's row (found by config key) lists the same types and the MSG91 `##name##` form.

import { checkDltTemplateShape } from '@twt/channels';
import { t } from '@twt/i18n';
import { describe, expect, it } from 'vitest';

import {
  CLAIM_CORRECTION_SMS_TEMPLATES,
  DLT_VAR,
  claimCorrectionHelplineConfigKey,
  renderClaimCorrectionSms,
} from '../src/scheduler/claim-correction-sms-templates.js';

import { CLAIM_CATALOG, SHEET, expectRegisteredTextRow, i18nParamNames, msg91Form, sheetRowByConfigKey } from './_dlt-template-sheet.js';

/** Deadline-threat terms in Hindi (S4 / T6) — "day(s)", "within", "last date / chance", "urgent", "immediately",
 * "deadline", "otherwise". Substrings, ⛔ never `\b`-anchored (see the test). */
const HINDI_DEADLINE_TERMS = [
  'दिन',
  'भीतर',
  'के अंदर',
  'अंतिम',
  'आखिरी',
  'आख़िरी',
  'तुरंत',
  'अत्यावश्यक',
  'जल्द से जल्द',
  'समय सीमा',
  'समय-सीमा',
  'अन्यथा',
  'वरना',
] as const;

/**
 * THE deadline-threat assertion every body runs through (T6, S4) — ONE helper, so the liveness test below exercises
 * the SAME code the per-template test does (⛔ a re-implementation that could drift). Throws on a threat.
 */
function assertNoDeadlineThreat(body: string, label: string): void {
  expect(body.toLowerCase(), label).not.toMatch(/\bdays?\b|urgent|last chance|within|deadline/);
  expect(body, label).not.toMatch(/[०-९]/); // UX-DR73 — ⛔ Devanagari digits
  // ⚠ The HINDI deny-list is matched as SUBSTRINGS, ⛔ never with `\b`: JavaScript's `\b` is ASCII-only, so it can
  // never fire between Devanagari letters — a `\b`-anchored Hindi pattern passes every body vacuously.
  for (const term of HINDI_DEADLINE_TERMS) expect(body, `"${term}" in ${label}`).not.toContain(term);
}

const CASES = (['reminder', 'closure_notice', 'certificate_reminder'] as const).flatMap((message) =>
  (['hi', 'en'] as const).map((locale) => ({ message, locale })),
);

describe('the claim-correction SMS templates (D32 — all three messages × both locales; Story 6.19d adds `certificate_reminder`)', () => {
  it.each(CASES)('⭐ $message / $locale — the real t() renders EXACTLY the registered DLT text', ({ message, locale }) => {
    const template = CLAIM_CORRECTION_SMS_TEMPLATES[message][locale];
    // ⭐ DISTINCT markers per variable — one shared token would let a swapped `{reference}` / `{helpline}` pass.
    const REF = '\u0001REFERENCE\u0001';
    const HELP = '\u0002HELPLINE\u0002';
    const rendered = renderClaimCorrectionSms(message, locale, { reference: REF, helpline: HELP });
    // Each variable lands exactly ONCE, and in the registered ORDER — reference first, helpline second.
    expect(rendered.split(REF)).toHaveLength(2);
    expect(rendered.split(HELP)).toHaveLength(2);
    expect(rendered.indexOf(REF)).toBeLessThan(rendered.indexOf(HELP));
    // With each marker put back as the DLT token, the text is byte-identical to the registered one.
    expect(rendered.replace(REF, DLT_VAR).replace(HELP, DLT_VAR)).toBe(template.registeredText);
    // Exactly the two slots.
    expect(template.registeredText.split(DLT_VAR)).toHaveLength(3);
  });

  it.each(CASES)('⭐ $message / $locale — the request sheet carries the SAME registered text', ({ message, locale }) => {
    const template = CLAIM_CORRECTION_SMS_TEMPLATES[message][locale];
    // The WHOLE "Registered text" row, numbered as the main table numbers this config key (Story 6.34 code reviews
    // 2 / 3) — ⛔ a substring: extra words around the text in the row BigDev copies into SmartPing would never match a send.
    const { number } = sheetRowByConfigKey(template.dltTemplateIdConfigKey);
    expectRegisteredTextRow(number, template.registeredText);
  });

  it.each(CASES)('$message / $locale — the config key is the sheet\'s (D7)', ({ message, locale }) => {
    const key = CLAIM_CORRECTION_SMS_TEMPLATES[message][locale].dltTemplateIdConfigKey;
    expect(key).toBe(`sms.dlt.template_id.claim_correction.${message}.${locale}`);
    expect(SHEET).toContain(key);
  });

  it.each(CASES)('⛔ $message / $locale — name-free, reference + helpline, ⛔ no deadline threat (T6, S4)', ({ message, locale }) => {
    const body = renderClaimCorrectionSms(message, locale, { reference: '3F2A9C1E', helpline: '+911800123456' });
    expect(body).toContain('3F2A9C1E');
    expect(body).toContain('+911800123456');
    expect(body).not.toMatch(/\{\w+\}/); // every variable filled
    assertNoDeadlineThreat(body, `the ${locale} ${message}`);
  });

  it.each([
    ['a Hindi "within N days"', ' 7 दिनों के भीतर उत्तर दें।'],
    ['a Hindi "immediately"', ' तुरंत संपर्क करें।'],
    ['a Hindi "otherwise"', ' अन्यथा अनुरोध बंद होगा।'],
    ['Devanagari digits', ' ७'],
    ['an English "within 7 days"', ' Reply within 7 days.'],
  ])('the deny-list is LIVE — the SAME assertion THROWS on %s written into a real Hindi body', (_label, threat) => {
    const threatened = `${renderClaimCorrectionSms('reminder', 'hi', { reference: 'X', helpline: 'Y' })}${threat}`;
    // The clean body passes the very helper that must reject the threatened one.
    assertNoDeadlineThreat(renderClaimCorrectionSms('reminder', 'hi', { reference: 'X', helpline: 'Y' }), 'clean');
    expect(() => assertNoDeadlineThreat(threatened, 'threatened')).toThrow();
  });

  it('⭐ the reminder asks the family to CALL — ⛔ never "update in the app" (a returned claim is never member-editable)', () => {
    const en = renderClaimCorrectionSms('reminder', 'en', { reference: 'X', helpline: 'Y' });
    expect(en).toContain('call the helpline');
    expect(en).toContain('District Admin will contact you');
    expect(en.toLowerCase()).not.toContain('app');
  });

  it('⭐ the closure notice says it cannot be appealed and a new request goes through the helpline (`-254`; Story 6.44 left the District Admin out, `2026-12-31-769` text 46)', () => {
    const en = renderClaimCorrectionSms('closure_notice', 'en', { reference: 'X', helpline: 'Y' });
    expect(en).toContain('cannot be appealed');
    expect(en).toContain('Call the helpline on Y to file a new request.');
  });

  it('⭐ Story 6.19d — the certificate reminder states the REQUIREMENT every certificate must meet (`-236` BB), ⛔ never why one was refused', () => {
    for (const locale of ['en', 'hi'] as const) {
      const body = renderClaimCorrectionSms('certificate_reminder', locale, { reference: 'X', helpline: 'Y' });
      // ⛔ No refusal reason — the reasons 6.21a records (no date / unclear / a future date).
      expect(body.toLowerCase()).not.toMatch(/reject|refus|not accepted|unclear|future|missing/);
      expect(body).not.toMatch(/अस्वीकार|अस्पष्ट|भविष्य/);
    }
    const en = renderClaimCorrectionSms('certificate_reminder', 'en', { reference: 'X', helpline: 'Y' });
    expect(en).toContain('clearly shows the date of death');
    expect(en).toContain('we still need');
    expect(en).not.toContain('Your request is still open.'); // Story 6.44 (`2026-12-31-769` text 47): the app says it, on the page the text sends them to
    // ⭐ The house words (`-244` §3 call 7): तिथि and प्रमाणपत्र.
    const hi = renderClaimCorrectionSms('certificate_reminder', 'hi', { reference: 'X', helpline: 'Y' });
    expect(hi).toContain('तिथि');
    expect(hi).toContain('प्रमाणपत्र');
  });

  it('⭐ the three registered English texts, byte for byte (Story 6.19d AC9; the words are Story 6.44\'s, `2026-12-31-769`)', () => {
    expect(CLAIM_CORRECTION_SMS_TEMPLATES.reminder.en.registeredText).toBe(
      "Request for support {#var#}: your family's bank details need correcting. Please call the helpline on {#var#}, or the District Admin will contact you. Your request is still open.",
    );
    expect(CLAIM_CORRECTION_SMS_TEMPLATES.closure_notice.en.registeredText).toBe(
      'Request for support {#var#} was closed because the corrected bank details did not reach us. This cannot be appealed. Call the helpline on {#var#} to file a new request.',
    );
    expect(CLAIM_CORRECTION_SMS_TEMPLATES.certificate_reminder.en.registeredText).toBe(
      'Request for support {#var#}: we still need a death certificate that clearly shows the date of death. Please send it in the app, or call the helpline on {#var#}.',
    );
  });

  it.each(CASES)('⭐ Story 6.34 — $message / $locale declares typed slots (TV4) and passes the shape check', ({ message, locale }) => {
    const template = CLAIM_CORRECTION_SMS_TEMPLATES[message][locale];
    expect(template.slots).toEqual([
      { name: 'reference', type: 'alphanumeric', maxLength: 8, label: 'claim reference' },
      { name: 'helpline', type: 'cbn', maxLength: 14, label: 'helpline number' },
    ]);
    expect(checkDltTemplateShape(template.registeredText, template.slots)).toEqual([]);
  });

  it.each(CASES)('⭐ Story 6.34 — $message / $locale: the slot names ARE the i18n params, in order (TV13)', ({ message, locale }) => {
    const template = CLAIM_CORRECTION_SMS_TEMPLATES[message][locale];
    const value = CLAIM_CATALOG[locale][template.copyKey];
    expect(value, `${locale}/claim.json ${template.copyKey}`).toBeTypeOf('string');
    expect(i18nParamNames(value as string)).toEqual(template.slots.map((s) => s.name));
    // The real t(), params keyed by SLOT NAME — a wrong name throws (a missing param); the markers land in slot order.
    const marker = (name: string): string => `\u0001${name}\u0001`;
    const params = Object.fromEntries(template.slots.map((s) => [s.name, marker(s.name)]));
    const rendered = t(template.copyKey, params, { locale, namespace: 'claim' });
    const positions = template.slots.map((s) => rendered.indexOf(marker(s.name)));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    const back = template.slots.reduce((out, s) => out.replace(marker(s.name), DLT_VAR), rendered);
    expect(back).toBe(template.registeredText);
  });

  it.each(CASES)('⭐ Story 6.34 — $message / $locale: the sheet row lists the same types in order and the MSG91 form (TV8)', ({ message, locale }) => {
    const template = CLAIM_CORRECTION_SMS_TEMPLATES[message][locale];
    const row = sheetRowByConfigKey(template.dltTemplateIdConfigKey);
    expect(row.types).toEqual(template.slots.map((s) => s.type));
    expect(row.msg91).toBe(msg91Form(template.registeredText, template.slots));
  });

  it('`-269` §5 — ONE helpline key PER PARIWAR, lower-case id', () => {
    expect(claimCorrectionHelplineConfigKey('AAAAAAAA-1111-2222-3333-444444444444')).toBe(
      'sms.claim_correction.helpline_number.aaaaaaaa-1111-2222-3333-444444444444',
    );
  });
});
