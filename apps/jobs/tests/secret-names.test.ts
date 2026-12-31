// Story 14.9 (AC4.3, F9) — every dotted name the code asks Google Secret Manager for can be created there. DB-free.
//
// Google allows letters, digits, "-" and "_" in a secret's name, 255 at most. Our setting names have dots; `secretManagerName`
// turns each into "-" at the one place that asks Google. ⛔ Two of our names must not become the same one.

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { OTP_DLT_TEMPLATE_REGISTRY, SMS_DLT_TEMPLATE_REGISTRY, waTemplateConfigKey, type WaTemplatePurpose } from '@twt/channels';
import { secretManagerName } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { CLAIM_ANSWER_SMS_TEMPLATES } from '../src/scheduler/claim-answer-sms-templates.js';
import { CLAIM_CORRECTION_SMS_TEMPLATES, claimCorrectionHelplineConfigKey } from '../src/scheduler/claim-correction-sms-templates.js';
import { CONTRIBUTION_SMS_TEMPLATES } from '../src/scheduler/contribution-sms-templates.js';
import { FIELD_WORKER_CODE_SMS_TEMPLATES } from '../src/scheduler/field-worker-code-sms-templates.js';
import { PEER_MESH_REQUEST_SMS_TEMPLATES } from '../src/scheduler/peer-mesh-sms-templates.js';
import { REGISTRATION_DRAFT_SMS_TEMPLATES } from '../src/scheduler/registration-draft-sms-templates.js';
import { SUSPICION_NOTICE_SMS_TEMPLATES } from '../src/scheduler/suspicion-notice-sms-templates.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const PARIWAR = 'AAAAAAAA-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const GOOGLES_RULE = /^[A-Za-z0-9_-]{1,255}$/;

/** Every `dltTemplateIdConfigKey` in a registry, however deep it stands. */
function templateKeys(node: unknown): string[] {
  if (node === null || typeof node !== 'object') return [];
  return Object.entries(node).flatMap(([key, value]) => (key === 'dltTemplateIdConfigKey' ? [value as string] : templateKeys(value)));
}

/** The purposes are a type only, so they are read from its source. */
function waPurposes(): WaTemplatePurpose[] {
  const source = readFileSync(path.join(ROOT, 'packages/channels/src/wa-template-config-key.ts'), 'utf8');
  const union = /export type WaTemplatePurpose =([^;]+);/.exec(source)?.[1] ?? '';
  return [...union.matchAll(/'([^']+)'/g)].map((m) => m[1] as WaTemplatePurpose);
}

const names = [
  ...[
    OTP_DLT_TEMPLATE_REGISTRY,
    SMS_DLT_TEMPLATE_REGISTRY,
    CLAIM_ANSWER_SMS_TEMPLATES,
    CLAIM_CORRECTION_SMS_TEMPLATES,
    CONTRIBUTION_SMS_TEMPLATES,
    FIELD_WORKER_CODE_SMS_TEMPLATES,
    PEER_MESH_REQUEST_SMS_TEMPLATES,
    REGISTRATION_DRAFT_SMS_TEMPLATES,
    SUSPICION_NOTICE_SMS_TEMPLATES,
  ].flatMap(templateKeys),
  claimCorrectionHelplineConfigKey(PARIWAR),
  ...waPurposes().flatMap((purpose) => (['en', 'hi'] as const).map((locale) => waTemplateConfigKey(purpose, locale, PARIWAR))),
];

/** Every such name written in the source, its `${…}` places open. */
function writtenInSource(): { file: string; text: string }[] {
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return entry.name === 'node_modules' || entry.name === 'dist' ? [] : files(full);
      return entry.name.endsWith('.ts') ? [full] : [];
    });
  return ['apps/api/src', 'apps/jobs/src', 'packages/channels/src', 'packages/domain/src']
    .flatMap((dir) => files(path.join(ROOT, dir)))
    .flatMap((file) =>
      [...readFileSync(file, 'utf8').replace(/^\s*(\/\/|\*|\/\*).*$/gm, '').matchAll(/(['"`])((?:sms\.dlt|sms\.claim_correction\.helpline_number|wa\.template)\.[^'"`\s]+)\1/g)].map((m) => ({
        file: path.relative(ROOT, file),
        text: m[2]!,
      })),
    );
}

describe('the names the servers ask Google Secret Manager for', () => {
  it('there are names, and the ones that stopped the api are among them', () => {
    expect(names.length).toBeGreaterThan(30);
    expect(waPurposes()).toHaveLength(4);
    expect(names).toEqual(expect.arrayContaining(['sms.dlt.template_id.otp_login', 'sms.dlt.template_id.otp_step_up']));
  });

  it('⛔ no name written in the source is missing from this list', () => {
    const written = writtenInSource();
    expect(written.length).toBeGreaterThan(10);
    const unknown = written.filter(({ text }) => {
      const form = new RegExp(`^${text.split(/\$\{[^}]*\}/).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+')}$`);
      return !names.some((name) => form.test(name));
    });
    expect(unknown).toEqual([]);
  });

  it('each one fits the rule of Google once its dots are gone, and none did before', () => {
    expect(names.filter((name) => !GOOGLES_RULE.test(secretManagerName(name)))).toEqual([]);
    expect(names.filter((name) => GOOGLES_RULE.test(name))).toEqual([]);
  });

  it('no two become the same', () => {
    const different = new Set(names);
    expect(new Set([...different].map(secretManagerName)).size).toBe(different.size);
  });
});
