// The answer text's copy ↔ the registered DLT text — the LOCKSTEP (Story 6.42, Task 1.5; AC7; `2026-12-28-699` Q1 A / Q2 A, Trustee-ratified).
// `suspicion-notice-sms-templates.test.ts`'s shape: the REAL `t()` (⛔ a stub) renders EXACTLY the registered text with each variable as
// `{#var#}`; the slots are typed, in order, and are the i18n params; the request sheet's row carries the same text, types and MSG91 form. ⭐ The
// Panel ruled BOTH languages: the two sentences are pinned here as literals, byte for byte.

import { checkDltTemplateShape, needsUnicode } from '@twt/channels';
import { t } from '@twt/i18n';
import { describe, expect, it } from 'vitest';

import { CLAIM_ANSWER_SMS_TEMPLATES, DLT_VAR, claimAnswerDltConfigKey, renderClaimAnswerSms } from '../src/scheduler/claim-answer-sms-templates.js';
import { MEMBER_BOX_SLOTS } from '../src/scheduler/sms-member-boxes.js';

import { CLAIM_CATALOG, expectRegisteredTextRow, i18nParamNames, msg91Form, sheetRowByConfigKey } from './_dlt-template-sheet.js';

const LOCALES = ['hi', 'en'] as const;

/** `-699` Q1 A as ruled, both languages — `{member}` and `{helpline}` as the Panel read them. */
const RULED = {
  en: 'There is an answer on the request for support for {member}. Please open the app or call the helpline {helpline}.',
  hi: '{member} के लिए किए गए सहायता के अनुरोध पर हमारा उत्तर आ गया है। कृपया ऐप खोलें या हेल्पलाइन {helpline} पर कॉल करें।',
} as const;

describe('the answer text (Story 6.42 — one message, both languages)', () => {
  it.each(LOCALES)('⭐ %s — the copy IS the Panel\'s sentence, `{member}` sent as its two boxes', (locale) => {
    expect(CLAIM_CATALOG[locale]['answer_sms.notice']).toBe(RULED[locale].replace('{member}', '{member1}{member2}'));
  });

  it.each(LOCALES)('⭐ %s — the registered text IS the Panel\'s sentence with `{#var#}` for each variable', (locale) => {
    expect(CLAIM_ANSWER_SMS_TEMPLATES[locale].registeredText).toBe(
      RULED[locale].replace('{member}', `${DLT_VAR}${DLT_VAR}`).replace('{helpline}', DLT_VAR),
    );
  });

  it.each(LOCALES)('⭐ %s — the real t() renders EXACTLY the registered text (distinct markers, in slot order)', (locale) => {
    const vars = { member1: '\u0001M1\u0001', member2: '\u0002M2\u0002', helpline: '\u0003H\u0003' };
    const rendered = renderClaimAnswerSms(locale, vars);
    expect(rendered.split(vars.member1 + vars.member2)).toHaveLength(2);
    expect(rendered.split(vars.helpline)).toHaveLength(2);
    expect(rendered.replace(vars.member1, DLT_VAR).replace(vars.member2, DLT_VAR).replace(vars.helpline, DLT_VAR)).toBe(
      CLAIM_ANSWER_SMS_TEMPLATES[locale].registeredText,
    );
  });

  it.each(LOCALES)('%s — a real name and number: ⛔ a placeholder left, ⛔ an outcome, a reason, an amount, a date or a claim number', (locale) => {
    const body = renderClaimAnswerSms(locale, { member1: 'Ramesh ', member2: 'Kumar', helpline: '+911800123456' });
    expect(body).toContain('Ramesh Kumar');
    expect(body).toContain('+911800123456');
    expect(body).not.toMatch(/\{\w+\}/);
    expect(body.replace('+911800123456', '')).not.toMatch(/[0-9०-९₹]/);
    expect(body).not.toMatch(/approv|refus|denied|reject|review|appeal|claim|स्वीकृत|अस्वीकार|अपील|दावा/i);
  });

  it.each(LOCALES)('%s — typed slots, the shape check, and the slot names ARE the i18n params in order', (locale) => {
    const template = CLAIM_ANSWER_SMS_TEMPLATES[locale];
    expect(template.slots).toEqual([...MEMBER_BOX_SLOTS, { name: 'helpline', type: 'cbn', maxLength: 14, label: 'helpline number' }]);
    expect(checkDltTemplateShape(template.registeredText, template.slots)).toEqual([]);
    expect(needsUnicode(template.registeredText)).toBe(locale === 'hi');
    expect(i18nParamNames(CLAIM_CATALOG[locale][template.copyKey]!)).toEqual(template.slots.map((s) => s.name));
    expect(t(template.copyKey, { member1: 'A', member2: 'B', helpline: 'C' }, { locale, namespace: 'claim' })).toContain('AB');
  });

  it.each(LOCALES)('⭐ %s — the request sheet: its key, its types, its MSG91 form and its registered text', (locale) => {
    const template = CLAIM_ANSWER_SMS_TEMPLATES[locale];
    expect(template.dltTemplateIdConfigKey).toBe(`sms.dlt.template_id.claim_answer_notice.${locale}`);
    expect(template.dltTemplateIdConfigKey).toBe(claimAnswerDltConfigKey(locale));
    const row = sheetRowByConfigKey(template.dltTemplateIdConfigKey);
    expect(row.types).toEqual(template.slots.map((s) => s.type));
    expect(row.msg91).toBe(msg91Form(template.registeredText, template.slots));
    expectRegisteredTextRow(row.number, template.registeredText);
  });

  it.each(LOCALES)('%s — `$comment.answer_sms` names the ruling (the words are the Panel\'s, in both languages)', (locale) => {
    expect(CLAIM_CATALOG[locale]['$comment.answer_sms']).toContain('2026-12-28-699');
  });
});
