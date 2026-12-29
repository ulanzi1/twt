// The ANSWER TEXT's SMS TEMPLATE REGISTRY — Story 6.42 (Task 1.2; AC7; `2026-12-28-699` Q1 A / Q2 A, Trustee-ratified). A SIBLING of
// `suspicion-notice-sms-templates.ts`, ⛔ a fourth message there (its table, its purposes and its once-ever rule are other texts').
//
// ONE text, the same words for an approval, a refusal and an answered review: it says that there is an answer, ⛔ what it is. Templates 29 (hi) and
// 30 (en) of `docs/launch-gate-inventory/dlt-template-requests-6-19.md`.
// ⭐ BOTH languages are the PANEL'S, byte for byte (`{member}` is sent as its two boxes). Other words go back to the Panel first (`2026-10-17-349`).
// ⚠ A missing template id or helpline number fails CLOSED in the shared core (`claim-dlt-sms-send.ts`); the sweep checks the config FIRST and holds.

import { DLT_VAR, type DltSlot } from '@twt/channels';
import { t, type Locale } from '@twt/i18n';

import { MEMBER_BOX_SLOTS } from './sms-member-boxes.js';

export type ClaimAnswerSmsLocale = Extract<Locale, 'hi' | 'en'>;

/** Both locales — the config check asks for both: a claim's own is known only under its lock. */
export const CLAIM_ANSWER_SMS_LOCALES = ['hi', 'en'] as const satisfies readonly ClaimAnswerSmsLocale[];

export interface ClaimAnswerSmsTemplate {
  /** The `claim.json` key (namespace `claim`). */
  readonly copyKey: string;
  /** The config / Secret-Manager NAME of the DLT template id (resolved at send time). */
  readonly dltTemplateIdConfigKey: string;
  /** The content registered with TRAI, each variable written `{#var#}`, in text order. */
  readonly registeredText: string;
  /** The declared variables, in text order. */
  readonly slots: readonly DltSlot[];
}

export interface ClaimAnswerSmsVars {
  readonly member1: string;
  readonly member2: string;
  readonly helpline: string;
}

/** The DLT variable token (the ONE vocabulary's, re-exported for the lockstep test). */
export { DLT_VAR };

const HELPLINE: DltSlot = { name: 'helpline', type: 'cbn', maxLength: 14, label: 'helpline number' };

/** The Secret Manager name of the text's DLT template id. */
export function claimAnswerDltConfigKey(locale: ClaimAnswerSmsLocale): string {
  return `sms.dlt.template_id.claim_answer_notice.${locale}`;
}

const entry = (locale: ClaimAnswerSmsLocale, registeredText: string): ClaimAnswerSmsTemplate => ({
  copyKey: 'answer_sms.notice',
  dltTemplateIdConfigKey: claimAnswerDltConfigKey(locale),
  registeredText,
  slots: [...MEMBER_BOX_SLOTS, HELPLINE],
});

export const CLAIM_ANSWER_SMS_TEMPLATES: Readonly<Record<ClaimAnswerSmsLocale, ClaimAnswerSmsTemplate>> = {
  hi: entry('hi', '{#var#}{#var#} के लिए किए गए सहायता के अनुरोध पर हमारा उत्तर आ गया है। कृपया ऐप खोलें या हेल्पलाइन {#var#} पर कॉल करें।'),
  en: entry('en', 'There is an answer on the request for support for {#var#}{#var#}. Please open the app or call the helpline {#var#}.'),
};

/** Render the text through the REAL `t()` — what the gateway byte-matches. A missing variable THROWS. */
export function renderClaimAnswerSms(locale: ClaimAnswerSmsLocale, vars: ClaimAnswerSmsVars): string {
  return t(CLAIM_ANSWER_SMS_TEMPLATES[locale].copyKey, { member1: vars.member1, member2: vars.member2, helpline: vars.helpline }, { locale, namespace: 'claim' });
}
