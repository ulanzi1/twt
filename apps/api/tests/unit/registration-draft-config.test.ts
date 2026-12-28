// Story 13.9 (QE12 A, AC5) — the two settings of registration drafts, off unless exactly "1"; and the worker routes' guards. DB-free.
// The integration suite turns both on: it cannot show what a deploy that forgets them does.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { loadConfig } from '../../src/config.js';

const base = {
  NODE_ENV: 'test',
  SESSION_SECRET: 's'.repeat(64),
  WEBAUTHN_EXPECTED_ORIGIN: 'http://localhost:3000',
  WEBAUTHN_RP_ID: 'localhost',
  ARGON2_PEPPER_SECRET_NAME: 'pepper',
} as NodeJS.ProcessEnv;

describe.each([
  ['REGISTRATION_DRAFTS_ENABLED', 'registrationDraftsEnabled'],
  ['REGISTRATION_DRAFT_SMS_READY', 'registrationDraftSmsReady'],
] as const)('%s', (name, key) => {
  it('is on for "1", and off when it is not set or is anything else', () => {
    expect(loadConfig({ ...base, [name]: '1' })[key]).toBe(true);
    expect(loadConfig(base)[key]).toBe(false);
    for (const v of ['', '0', 'true', 'yes', ' 1']) expect(loadConfig({ ...base, [name]: v })[key], v).toBe(false);
  });
});

describe('the worker’s registration routes', () => {
  const file = join(dirname(fileURLToPath(import.meta.url)), '../../src/modules/field-worker-self/registrations.ts');
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const routes: ts.CallExpression[] = [];
  const visit = (n: ts.Node): void => {
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.expression.getText() === 'r' && /^(get|post|put|patch|delete|route|all)$/.test(n.expression.name.text)) routes.push(n);
    ts.forEachChild(n, visit);
  };
  visit(source);

  it('every one is made by `route(…)`: the switch, the worker’s session, the `self_register` hook, a limit per worker', () => {
    expect(routes.length).toBe(6); // start, the four sections (one registration in a helper), stop, the list, two workplace reads
    for (const r of routes) expect(r.arguments[1]!.getText()).toMatch(/^route\(/);
    const code = source.getText();
    expect(code).toMatch(/onRequest: switchHook,\s*preHandler: \[session, permission\]/);
    expect(code.match(/preHandler:/g)).toHaveLength(1);
    expect(code).toContain("requirePermissionHook(deps, FIELD_WORKER_SELF_REGISTER_KEY,");
    expect(code).toContain("export const FIELD_WORKER_SELF_REGISTER_KEY = 'field_worker.self_register'");
  });
});
