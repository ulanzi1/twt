// Dedicated OTP DLT template registry — Story 5.9 (AC2; Task 1).
//
// The AR-56 "DLT-transactional (PE/OE) registration for OTP-SMS / step-up-OTP-SMS" surface — DISTINCT from
// Story 5.6's per-category transactional registry (`sms-dlt-registry.ts`, which deliberately EXCLUDED
// `step_up_otp`: "OTP delivery is Story 5.9, on its OWN rate budget (never this transactional path)"). OTP
// delivery is a DIRECT, time-critical single-recipient send (never a `dispatch` fan-out) on the OTP rate
// budget (`otp_rate_buckets`), never the transactional `sms_rate_buckets`.
//
// ── TWO templates, keyed by intent (BigDev decision 2026-07-07) ────────────────────────────────────────
// `login` and `step_up` are SEPARATELY TRAI-registered OTP DLT-transactional templates — each with its own
// NAME pointer + TTL wording (login 5 min, step-up 3 min — the committed TTLs, R2). A category ABSENT here is
// not OTP-eligible; the two intents are the whole v1 set.
//
// ── ⭐ Story 6.41 — the helpline's code, one template per language (`2026-12-30-726` items 4, 12, 15, 17) ─────────────────
// `helpline_hi` / `helpline_en` (sheet templates 31 / 32) carry the code a caller reads back to the operator: "Do not share" would be wrong
// there. The operator picks the language. ⚠ OPTIONAL in production, ⛔ like the two above: the API's boot check and the jobs pre-flight
// (`sms-otp-preflight.ts`) name login and step_up ONLY, so a missing helpline id never stops a login; the send itself then answers 503.
//
// ── Credential NAMEs, never values (AI-4-3(c)) ────────────────────────────────────────────────────────
// This registry stores the CONFIG-KEY NAME pointer (`dltTemplateIdConfigKey`), NEVER the TRAI-assigned
// template id itself — the composition/deps layer resolves the NAME → the real id from global config /
// Secret Manager at send time (mirror `pariwar_wa_config.access_token_secret_name` + the 5.6
// `dltTemplateIdConfigKey` discipline). The registered content template TEXT + version live in code
// (code-reviewed, byte-matching each TRAI registration per the Story 0.1 runbook / AR-56) so a content
// drift is a reviewable one-line edit; the gateway byte-matches `body` against its OWN registered copy.
//
// ── The single variable slot = the 6-digit OTP code (mirror 5.6's single-`{{1}}` DLT shape) ─────────────
// `{#var#}` marks the ONE variable slot the rendered SMS body fills with the code. The OTP code is a SECRET:
// it appears ONLY in the outbound SMS body, NEVER in a log / audit / render-hash / the `step_up_otps` row.
// Story 6.34 (TV3; `-313`, `-322` C5): the slot is TYPED numeric (TRAI Annexure-I) and NAMED `otp` (TV13) —
// declared in `slots`, ⛔ in the text: on STPL's SmartPing portal the text keeps the untyped marker and the type
// is selected beside it (registration sheet templates 15 / 16, category Transactional). The marker is the ONE
// vocabulary's (`dlt-variables.ts`) — ⚠ never "tidy" it into a typed tag: `renderOtpBody` would stop inserting
// the code and the SMS would go out with ⛔ code. `version` stays 1 — the registered text is unchanged.

import { DLT_VAR, type DltSlot } from './dlt-variables.js';

/** The OTP text — selects one of the separately-registered OTP DLT templates. */
export type OtpIntent = 'login' | 'step_up' | 'helpline_hi' | 'helpline_en';

/** One registered OTP DLT-transactional template (per intent). */
export interface OtpDltTemplate {
  /**
   * The global config / Secret-Manager NAME pointer the deps layer resolves → the TRAI-assigned OTP DLT
   * template id at send time. NEVER the id itself (never hardcoded/logged/audited — AI-4-3(c)).
   */
  readonly dltTemplateIdConfigKey: string;
  /**
   * The registered content-template TEXT (the TRAI-approved scaffolding). `{#var#}` marks the single
   * variable slot the rendered SMS body fills with the 6-digit code. Lives in code so a drift from the TRAI
   * registration is a reviewable edit; the gateway byte-matches against its OWN registered copy of this text.
   */
  readonly contentTemplate: string;
  /** The template version (bumped when the registered content text changes). */
  readonly version: number;
  /** The declared variables, in text order (Story 6.34 TV3) — ONE numeric slot named `otp`. */
  readonly slots: readonly DltSlot[];
}

/** The variable-slot marker the rendered body substitutes the code into — the ONE vocabulary's marker. */
const OTP_VAR_SLOT = DLT_VAR;

/** The OTP's one variable: the 6-digit code, typed numeric (`-322` C5). */
const OTP_SLOTS: readonly DltSlot[] = [{ name: 'otp', type: 'numeric', maxLength: 6, label: 'OTP code' }];

/**
 * The OTP DLT template registry — separately-registered templates keyed by intent (BigDev 2026-07-07; the helpline's two, Story 6.41).
 * Each carries its own NAME pointer + committed TTL wording (login 5 min, step-up 3 min — R2; the helpline's code 5 min).
 * Typed as a TOTAL map over `OtpIntent` so a missing intent is a compile error (all are always present).
 */
export const OTP_DLT_TEMPLATE_REGISTRY: Readonly<Record<OtpIntent, OtpDltTemplate>> = {
  login: {
    dltTemplateIdConfigKey: 'sms.dlt.template_id.otp_login',
    contentTemplate: `${OTP_VAR_SLOT} is your TWT login code. Valid 5 min. Do not share.`,
    version: 1,
    slots: OTP_SLOTS,
  },
  step_up: {
    dltTemplateIdConfigKey: 'sms.dlt.template_id.otp_step_up',
    contentTemplate: `${OTP_VAR_SLOT} is your TWT verification code. Valid 3 min. Do not share.`,
    version: 1,
    slots: OTP_SLOTS,
  },
  helpline_hi: {
    dltTemplateIdConfigKey: 'sms.dlt.template_id.otp_helpline.hi',
    contentTemplate: `TWT: हेल्पलाइन से आपकी बातचीत का कोड ${OTP_VAR_SLOT} है। इसे केवल उसी कॉल पर बताएँ। कॉल आपने नहीं की, तो किसी को न बताएँ। 5 मिनट तक मान्य।`,
    version: 1,
    slots: OTP_SLOTS,
  },
  helpline_en: {
    dltTemplateIdConfigKey: 'sms.dlt.template_id.otp_helpline.en',
    contentTemplate: `TWT: ${OTP_VAR_SLOT} is the code for your call with our helpline. Tell it to the helpline on that call. If you did not call us, tell nobody. Valid 5 min.`,
    version: 1,
    slots: OTP_SLOTS,
  },
};

/**
 * Resolve the registered OTP DLT template for a delivery intent. Total over `OtpIntent` — always returns a
 * template (never `null`, unlike the per-category `resolveDltTemplate`, which returns `null` for
 * non-SMS-eligible categories). The step-up adapter selects `step_up`; the login-OTP delivery selects `login`.
 */
export function resolveOtpTemplate(intent: OtpIntent): OtpDltTemplate {
  return OTP_DLT_TEMPLATE_REGISTRY[intent];
}

/**
 * Render the outbound OTP SMS body: substitute the 6-digit code into the template's single variable slot.
 * The code is a SECRET — it appears ONLY in the returned body (the outbound SMS), never in a log/audit.
 */
export function renderOtpBody(template: OtpDltTemplate, code: string): string {
  return template.contentTemplate.replace(OTP_VAR_SLOT, code);
}
