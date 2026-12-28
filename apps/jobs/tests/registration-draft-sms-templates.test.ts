// The text of a started registration ↔ the registered DLT text (Story 13.9; templates 27 and 28; `2026-12-26-661`): the real `t()`, the sheet, the shape.

import { checkDltTemplateShape, DLT_VAR } from '@twt/channels';
import { describe, expect, it } from 'vitest';

import { REGISTRATION_DRAFT_SMS_LOCALES, REGISTRATION_DRAFT_SMS_TEMPLATES, renderRegistrationDraftSms, WORKER_NAME_SLOTS } from '../src/scheduler/registration-draft-sms-templates.js';
import { smsMemberName } from '../src/scheduler/sms-member-name.js';
import { expectRegisteredTextRow, FIELD_WORKER_CATALOG, i18nParamNames, msg91Form, sheetRowByConfigKey } from './_dlt-template-sheet.js';

const ORDINAL = { hi: 27, en: 28 } as const;

describe.each(REGISTRATION_DRAFT_SMS_LOCALES)('template %s', (locale) => {
  const template = REGISTRATION_DRAFT_SMS_TEMPLATES[locale];

  it('passes the shape check; two boxes for the WORKER’s name; its config key', () => {
    expect(checkDltTemplateShape(template.registeredText, template.slots)).toEqual([]);
    expect(template.slots).toBe(WORKER_NAME_SLOTS);
    for (const slot of WORKER_NAME_SLOTS) expect(slot.label).toMatch(/^worker name/);
    expect(template.dltTemplateIdConfigKey).toBe(`sms.dlt.template_id.field_worker.registration_started.${locale}`);
  });

  it('the real t() gives exactly the registered text; the sheet carries the same row', () => {
    expect(renderRegistrationDraftSms(locale, [DLT_VAR, DLT_VAR])).toBe(template.registeredText);
    expect(i18nParamNames(FIELD_WORKER_CATALOG[locale][template.copyKey]!)).toEqual(['worker1', 'worker2']);
    const row = sheetRowByConfigKey(template.dltTemplateIdConfigKey);
    expect(row.number).toBe(ORDINAL[locale]);
    expect(row.types).toEqual(['alphanumeric', 'alphanumeric']);
    expect(row.msg91).toBe(msg91Form(template.registeredText, template.slots));
    expectRegisteredTextRow(ORDINAL[locale], template.registeredText);
  });

  it('says who started it and that it goes in 30 days (`-522` D2 A); the name reads whole across the two boxes; no link', () => {
    const name = smsMemberName('Ramesh Kumar Sharma');
    if (name.kind === 'too_long') throw new Error('unreachable');
    const text = renderRegistrationDraftSms(locale, name.boxes);
    expect(text).toContain(' Ramesh Kumar Sharma ');
    expect(text).toContain('30');
    expect(text).not.toMatch(/https?:|www\./);
  });
});
