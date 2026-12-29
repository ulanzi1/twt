// OTP DLT template registry — Story 5.9 (AC2; Task 6 unit).
// DB-FREE unit tests: the pure per-intent OTP DLT template registry + body renderer.

import { describe, expect, it } from 'vitest';

import {
  checkDltTemplateShape,
  OTP_DLT_TEMPLATE_REGISTRY,
  renderOtpBody,
  resolveDltTemplate,
  resolveOtpTemplate,
} from '../src/index.js';

describe('OTP DLT template registry (Story 5.9)', () => {
  it('resolves TWO templates keyed by intent, each with its own NAME pointer', () => {
    const login = resolveOtpTemplate('login');
    const stepUp = resolveOtpTemplate('step_up');
    // Distinct NAME pointers (separately TRAI-registered — BigDev 2026-07-07).
    expect(login.dltTemplateIdConfigKey).toBe('sms.dlt.template_id.otp_login');
    expect(stepUp.dltTemplateIdConfigKey).toBe('sms.dlt.template_id.otp_step_up');
    expect(login.dltTemplateIdConfigKey).not.toBe(stepUp.dltTemplateIdConfigKey);
    expect(login.version).toBeGreaterThanOrEqual(1);
    expect(stepUp.version).toBeGreaterThanOrEqual(1);
  });

  it('carries the two committed TTLs in the registered wording (login 5 min, step-up 3 min — R2)', () => {
    expect(resolveOtpTemplate('login').contentTemplate).toContain('5 min');
    expect(resolveOtpTemplate('step_up').contentTemplate).toContain('3 min');
  });

  it('renders the 6-digit code into the single variable slot', () => {
    const body = renderOtpBody(resolveOtpTemplate('login'), '048213');
    expect(body).toContain('048213');
    // The slot marker is fully substituted (no residual template syntax).
    expect(body).not.toContain('{#var#}');
    expect(body).toBe('048213 is your TWT login code. Valid 5 min. Do not share.');
  });

  it('renders the step_up template exactly — byte-match the registered copy (Story 5.9 review)', () => {
    // The gateway byte-matches `body` against its OWN registered copy (module doc comment) — an exact
    // assertion here, not a substring check, so a wording drift fails the test rather than slipping through.
    const body = renderOtpBody(resolveOtpTemplate('step_up'), '048213');
    expect(body).toBe('048213 is your TWT verification code. Valid 3 min. Do not share.');
  });

  it('⭐ Story 6.41 — the helpline code has one template per language, each with its own key; ⛔ "Do not share" (the caller reads it out)', () => {
    const hi = resolveOtpTemplate('helpline_hi');
    const en = resolveOtpTemplate('helpline_en');
    expect(hi.dltTemplateIdConfigKey).toBe('sms.dlt.template_id.otp_helpline.hi');
    expect(en.dltTemplateIdConfigKey).toBe('sms.dlt.template_id.otp_helpline.en');
    expect(new Set(Object.values(OTP_DLT_TEMPLATE_REGISTRY).map((t) => t.dltTemplateIdConfigKey)).size).toBe(4);
    expect(en.contentTemplate).not.toMatch(/share/i);
    // The code lives 5 minutes (`HELPLINE_CODE_TTL_MS`): the text says so in both languages.
    expect(en.contentTemplate).toContain('5 min');
    expect(hi.contentTemplate).toContain('5 मिनट');
  });

  it('the NAME pointer is the config KEY, never a TRAI id — no digits-only id text baked in', () => {
    for (const t of Object.values(OTP_DLT_TEMPLATE_REGISTRY)) {
      expect(t.dltTemplateIdConfigKey).toMatch(/^sms\.dlt\.template_id\./);
    }
  });

  it("is DISTINCT from the 5.6 transactional registry — resolveDltTemplate('step_up_otp') stays null", () => {
    // 5.6 deliberately excluded step_up_otp from the transactional path; 5.9 must NOT re-add it there.
    expect(resolveDltTemplate('step_up_otp')).toBeNull();
  });
});

describe('the OTP templates are typed (Story 6.34 — AC2; TV3)', () => {
  // The registered texts as of Story 5.9 — 6.34 changes ⛔ a character of them (SmartPing keeps the marker).
  const REGISTERED = {
    login: '{#var#} is your TWT login code. Valid 5 min. Do not share.',
    step_up: '{#var#} is your TWT verification code. Valid 3 min. Do not share.',
    // Story 6.41 — approved by BigDev, both languages (`2026-12-30-726` item 17).
    helpline_hi: 'TWT: हेल्पलाइन से आपकी बातचीत का कोड {#var#} है। इसे केवल उसी कॉल पर बताएँ। कॉल आपने नहीं की, तो किसी को न बताएँ। 5 मिनट तक मान्य।',
    helpline_en: 'TWT: {#var#} is the code for your call with our helpline. Tell it to the helpline on that call. If you did not call us, tell nobody. Valid 5 min.',
  } as const;

  it('the table above names every registered OTP text', () => {
    expect(Object.keys(REGISTERED).sort()).toEqual(Object.keys(OTP_DLT_TEMPLATE_REGISTRY).sort());
  });

  for (const intent of ['login', 'step_up', 'helpline_hi', 'helpline_en'] as const) {
    it(`${intent}: the text is unchanged, one numeric slot named otp (≤ 6), shape clean, version 1`, () => {
      const t = resolveOtpTemplate(intent);
      expect(t.contentTemplate).toBe(REGISTERED[intent]);
      expect(t.slots).toEqual([{ name: 'otp', type: 'numeric', maxLength: 6, label: 'OTP code' }]);
      expect(checkDltTemplateShape(t.contentTemplate, t.slots)).toEqual([]);
      expect(t.version).toBe(1);
    });

    it(`${intent}: the rendered body carries the code (leading zero kept) and ⛔ marker residue`, () => {
      const body = renderOtpBody(resolveOtpTemplate(intent), '048213');
      expect(body).toContain('048213');
      expect(body).not.toContain('{#');
      expect(body).toBe(REGISTERED[intent].replace('{#var#}', '048213'));
    });
  }
});
