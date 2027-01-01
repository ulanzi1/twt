// The suspicion notice SMS copy ↔ the registered DLT text — the LOCKSTEP (Story 6.24b, Task 3.3; AC7b; `2026-10-08-295`
// RB1, RB4, RB6, RB16). The 6.19 test's shape (`claim-correction-sms-templates.test.ts`), ⛔ its D33 name assertion: these
// texts NAME the member because the Panel's ratified words do (the D33 carve-out). For all three messages in both locales:
// the REAL `t()` (⛔ never a stub) renders EXACTLY the registered text with each variable as `{#var#}`; each variable lands
// once, in the order of the Panel's words; the request sheet carries the same text and key; the en words are the Panel's,
// byte for byte (+ `{helpline}` in the two that keep it); ⛔ no deadline threat (RB16 — `appeal_notice`'s `{date}` slot alone
// exempt, asserted with a NON-digit marker); and `$comment.suspicion_sms` says in BOTH locales that the Hindi was reviewed
// (Row 23 closed, `2027-01-01-788`).
// ⭐ Story 6.37e rework (`2026-10-22-379` Q1 A / Q2 A): the name is TWO boxes, `{member1}{member2}` (the shared slots of
// `sms-member-boxes.ts`); `appeal_notice` carries ⛔ helpline (*"Please call the helpline."*). Every message has three variables.
// ⭐ Story 6.34 (AC3; TV2 / TV4 / TV13): every entry DECLARES its slots' TRAI types — the shape check passes (incl.
// `appeal_notice`'s three variables), the slot names are the i18n `{param}`s in order (both locales), a render through
// the real `t()` keyed by slot NAME places each marker in slot order, and the sheet's row (found by config key) lists the
// same types and the MSG91 `##name##` form.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { checkDltTemplateShape, needsUnicode } from '@twt/channels';
import { t } from '@twt/i18n';
import { describe, expect, it } from 'vitest';

import {
  DLT_VAR,
  SUSPICION_NOTICE_SMS_MESSAGES,
  SUSPICION_NOTICE_SMS_TEMPLATES,
  formatAppealUntil,
  renderSuspicionNoticeSms,
  suspicionNoticeDltConfigKey,
  type SuspicionNoticeSmsMessage,
} from '../src/scheduler/suspicion-notice-sms-templates.js';
import { MEMBER_BOX_SLOTS } from '../src/scheduler/sms-member-boxes.js';

import { expectRegisteredTextRow, i18nParamNames, msg91Form, sheetRowByConfigKey } from './_dlt-template-sheet.js';

const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf-8');
const SHEET = read('../../../docs/launch-gate-inventory/dlt-template-requests-6-19.md');
const CLAIM_JSON = {
  en: JSON.parse(read('../../../packages/i18n/locales/en/claim.json')) as Record<string, string>,
  hi: JSON.parse(read('../../../packages/i18n/locales/hi/claim.json')) as Record<string, string>,
};

/** RB16 — the 6.19 deny-list, COPIED WHOLE (6.19's test keeps its copy private and AC9b keeps that file unchanged).
 * "day(s)", "within", "last date / chance", "urgent", "immediately", "deadline", "otherwise". Substrings, ⛔ never `\b`. */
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

/** THE deadline-threat assertion (T6, S4) — 6.19's helper, copied whole. Throws on a threat. */
function assertNoDeadlineThreat(body: string, label: string): void {
  expect(body.toLowerCase(), label).not.toMatch(/\bdays?\b|urgent|last chance|within|deadline/);
  expect(body, label).not.toMatch(/[०-९]/); // UX-DR73 — ⛔ Devanagari digits
  for (const term of HINDI_DEADLINE_TERMS) expect(body, `"${term}" in ${label}`).not.toContain(term);
}

/** The Panel's words (FQ7 B, `-291` Q2 B, `-293` item 1 B / `-379` Q2 A), `[member]` as two `{#var#}`, `[date]` as one, + the
 * helpline slot in the two that keep it. */
const PANEL_EN: Record<SuspicionNoticeSmsMessage, string> = {
  refusal_notice: 'A request for support for {#var#}{#var#} could not go ahead. Please call the helpline {#var#}.',
  closed_notice: 'Your request for support for {#var#}{#var#} has been closed. Please call the helpline {#var#}.',
  appeal_notice: 'The request for support for {#var#}{#var#} could not go ahead. It can be appealed until {#var#}. Please call the helpline.',
};

const CASES = SUSPICION_NOTICE_SMS_MESSAGES.flatMap((message) => (['hi', 'en'] as const).map((locale) => ({ message, locale })));

const MEMBER1 = '\u0001MEMBER1\u0001';
const MEMBER2 = '\u0004MEMBER2\u0004';
const DATE = '\u0003DATE\u0003';
const HELP = '\u0002HELPLINE\u0002';

describe('the suspicion notice SMS templates (RB1 — three messages × both locales)', () => {
  it.each(CASES)('⭐ $message / $locale — the real t() renders EXACTLY the registered DLT text', ({ message, locale }) => {
    const template = SUSPICION_NOTICE_SMS_TEMPLATES[message][locale];
    const dated = message === 'appeal_notice';
    // ⭐ DISTINCT markers per variable — one shared token would let a swap pass.
    const rendered = renderSuspicionNoticeSms(message, locale, dated ? { member1: MEMBER1, member2: MEMBER2, date: DATE } : { member1: MEMBER1, member2: MEMBER2, helpline: HELP });
    // The two boxes side by side, box 1 first, nothing between them.
    expect(rendered.split(MEMBER1 + MEMBER2)).toHaveLength(2);
    const third = dated ? DATE : HELP;
    expect(rendered.split(third)).toHaveLength(2);
    expect(rendered.indexOf(MEMBER2)).toBeLessThan(rendered.indexOf(third));
    expect(rendered.replace(MEMBER1, DLT_VAR).replace(MEMBER2, DLT_VAR).replace(third, DLT_VAR)).toBe(template.registeredText);
    // The slot count — three variables in every message.
    expect(template.registeredText.split(DLT_VAR)).toHaveLength(4);
  });

  it.each(CASES)('⭐ $message / $locale — the request sheet carries the SAME registered text', ({ message, locale }) => {
    const template = SUSPICION_NOTICE_SMS_TEMPLATES[message][locale];
    // The WHOLE "Registered text" row, numbered as the main table numbers this config key (Story 6.34 code reviews
    // 2 / 3) — ⛔ a substring: extra words around the text in the row BigDev copies into SmartPing would never match a send.
    const { number } = sheetRowByConfigKey(template.dltTemplateIdConfigKey);
    expectRegisteredTextRow(number, template.registeredText);
  });

  it.each(CASES)('$message / $locale — the config key is the sheet\'s (RB4)', ({ message, locale }) => {
    const key = SUSPICION_NOTICE_SMS_TEMPLATES[message][locale].dltTemplateIdConfigKey;
    expect(key).toBe(`sms.dlt.template_id.suspicion_notice.${message}.${locale}`);
    expect(key).toBe(suspicionNoticeDltConfigKey(message, locale));
    expect(SHEET).toContain(key);
  });

  it.each(SUSPICION_NOTICE_SMS_MESSAGES)('⭐ %s / en — the Panel\'s words, byte for byte (+ `{helpline}` where kept)', (message) => {
    expect(SUSPICION_NOTICE_SMS_TEMPLATES[message].en.registeredText).toBe(PANEL_EN[message]);
  });

  it.each(CASES)('⛔ $message / $locale — every variable filled, the member (and the helpline where kept) carried, ⛔ no deadline threat (RB16)', ({ message, locale }) => {
    // ⭐ `appeal_notice`'s `{date}` is the ONE exemption (the Panel's "until [date]") — rendered with a NON-digit marker so
    // the rest of the body is still held to the deny-list.
    const body = renderSuspicionNoticeSms(message, locale, { member1: 'Ramesh ', member2: 'Kumar', helpline: '+911800123456', date: 'DATEMARK' });
    expect(body).toContain('Ramesh Kumar');
    if (message === 'appeal_notice') {
      expect(body).toContain('DATEMARK');
      expect(body).not.toContain('+911800123456'); // `-379` Q2 A — ⛔ number in the appeal-date text
    } else expect(body).toContain('+911800123456');
    expect(body).not.toMatch(/\{\w+\}/);
    assertNoDeadlineThreat(body.replace('+911800123456', 'HELPLINE'), `the ${locale} ${message}`);
  });

  it.each([
    ['a Hindi "within N days"', ' 7 दिनों के भीतर अपील करें।'],
    ['a Hindi "last date"', ' अंतिम तिथि।'],
    ['a Hindi "immediately"', ' तुरंत संपर्क करें।'],
    ['Devanagari digits', ' ७'],
    ['an English "within 7 days"', ' Reply within 7 days.'],
  ])('the deny-list is LIVE — the SAME assertion THROWS on %s written into a real Hindi body', (_label, threat) => {
    const clean = renderSuspicionNoticeSms('appeal_notice', 'hi', { member1: 'X', member2: 'W', date: 'Z' });
    assertNoDeadlineThreat(clean, 'clean');
    expect(() => assertNoDeadlineThreat(`${clean}${threat}`, 'threatened')).toThrow();
  });

  it('`appeal_notice` without a date THROWS (⛔ a text with a blank date)', () => {
    expect(() => renderSuspicionNoticeSms('appeal_notice', 'en', { member1: 'X', member2: 'W', helpline: 'Y' })).toThrow();
  });

  it.each(['refusal_notice', 'closed_notice'] as const)('`%s` without a helpline THROWS (⛔ a text with a blank number)', (message) => {
    expect(() => renderSuspicionNoticeSms(message, 'en', { member1: 'X', member2: 'W' })).toThrow();
  });

  it.each(CASES)('⭐ Story 6.34 — $message / $locale declares typed slots (TV4) and passes the shape check', ({ message, locale }) => {
    const template = SUSPICION_NOTICE_SMS_TEMPLATES[message][locale];
    const date = { name: 'date', type: 'alphanumeric', maxLength: 10, label: 'last date to appeal (DD-MM-YYYY)' };
    const helpline = { name: 'helpline', type: 'cbn', maxLength: 14, label: 'helpline number' };
    expect(template.slots).toEqual([...MEMBER_BOX_SLOTS, message === 'appeal_notice' ? date : helpline]);
    expect(checkDltTemplateShape(template.registeredText, template.slots)).toEqual([]);
    // the SMS type follows the TEXT — every Hindi text is Unicode, every English one GSM-7
    expect(needsUnicode(template.registeredText)).toBe(locale === 'hi');
  });

  it.each(CASES)('⭐ Story 6.34 — $message / $locale: the slot names ARE the i18n params, in order (TV13)', ({ message, locale }) => {
    const template = SUSPICION_NOTICE_SMS_TEMPLATES[message][locale];
    const value = CLAIM_JSON[locale][template.copyKey];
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
    const template = SUSPICION_NOTICE_SMS_TEMPLATES[message][locale];
    const row = sheetRowByConfigKey(template.dltTemplateIdConfigKey);
    expect(row.types).toEqual(template.slots.map((s) => s.type));
    expect(row.msg91).toBe(msg91Form(template.registeredText, template.slots));
  });

  it.each(['en', 'hi'] as const)('⭐ `$comment.suspicion_sms` says who reviewed the Hindi, and the "not yet" marker is gone (Row 23) — %s (F27: ⛔ no other gate reads it)', (locale) => {
    expect(CLAIM_JSON[locale]['$comment.suspicion_sms']).toContain('HUMAN-REVIEWED by BigDev on 2027-01-01');
    expect(CLAIM_JSON[locale]['$comment.suspicion_sms']).not.toContain('NOT YET HUMAN-REVIEWED');
  });
});

describe('formatAppealUntil — RB6: `DD-MM-YYYY`, Latin digits, a pure reorder', () => {
  it.each([
    ['2026-10-08', '08-10-2026'],
    ['2026-12-31', '31-12-2026'],
    ['2027-01-01', '01-01-2027'],
    ['2028-02-29', '29-02-2028'],
  ])('%s ⇒ %s', (input, out) => {
    expect(formatAppealUntil(input)).toBe(out);
  });

  it('⛔ anything but a calendar date string THROWS', () => {
    for (const bad of ['', '2026-1-8', '08-10-2026', '2026-10-08T00:00:00Z']) expect(() => formatAppealUntil(bad)).toThrow();
  });
});
