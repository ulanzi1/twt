// The one text of a started registration — Story 13.9 (AC5; `2026-11-27-522` D2 A; the words `2026-12-26-661`). Sheet templates 27 (hi) and 28 (en).
//
// To the number the field worker typed, who may be anyone. It names the WORKER, in two boxes of 30 letters (`sms-member-name.ts` cuts and, above 60,
// shortens). ⛔ The name typed for the person: a mistyped number must not reveal one. The language is the Pariwar's default (`-450` Q-1).
// ⚠ Its own slot names: the shared pair is labelled "deceased member name".
// The registered text is `field_worker.json`'s `sms.registration_started`, proven through the real `t()` in
// `apps/jobs/tests/registration-draft-sms-templates.test.ts`, with the sheet. The ids stay UNSET until roster Row 78 says so.

import type { DltSlot } from '@twt/channels';
import { t } from '@twt/i18n';

import { MEMBER_BOX_MAX } from './sms-member-boxes.js';

export const REGISTRATION_DRAFT_SMS_LOCALES = ['hi', 'en'] as const;
export type RegistrationDraftSmsTemplateLocale = (typeof REGISTRATION_DRAFT_SMS_LOCALES)[number];

export const WORKER_NAME_SLOTS: readonly [DltSlot, DltSlot] = [
  { name: 'worker1', type: 'alphanumeric', maxLength: MEMBER_BOX_MAX, label: 'worker name — first part' },
  { name: 'worker2', type: 'alphanumeric', maxLength: MEMBER_BOX_MAX, label: 'worker name — second part' },
];

const COPY_KEY = 'sms.registration_started';

export interface RegistrationDraftSmsTemplate {
  readonly copyKey: string;
  readonly dltTemplateIdConfigKey: string;
  readonly registeredText: string;
  readonly slots: readonly DltSlot[];
}

const entry = (locale: RegistrationDraftSmsTemplateLocale, registeredText: string): RegistrationDraftSmsTemplate => ({
  copyKey: COPY_KEY,
  dltTemplateIdConfigKey: `sms.dlt.template_id.field_worker.registration_started.${locale}`,
  registeredText,
  slots: WORKER_NAME_SLOTS,
});

export const REGISTRATION_DRAFT_SMS_TEMPLATES: Readonly<Record<RegistrationDraftSmsTemplateLocale, RegistrationDraftSmsTemplate>> = {
  hi: entry(
    'hi',
    'TWT: फील्ड वर्कर {#var#}{#var#} ने आपका रजिस्ट्रेशन शुरू किया है। इसे पूरा करने या मना करने के लिए इसी नंबर से TWT ऐप खोलें। 30 दिन में पूरा न होने पर हटा दिया जाएगा।',
  ),
  en: entry(
    'en',
    'TWT: field worker {#var#}{#var#} started a registration for you. Open the TWT app with this number to finish or refuse it. Deleted in 30 days if not finished.',
  ),
};

/** The text as sent. A missing key throws: a crash, ⛔ a final. */
export function renderRegistrationDraftSms(locale: RegistrationDraftSmsTemplateLocale, boxes: readonly [string, string]): string {
  return t(COPY_KEY, { worker1: boxes[0], worker2: boxes[1] }, { locale, namespace: 'field_worker' });
}
