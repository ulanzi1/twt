// Story 13.9 (QE12 A, AC5) and Story 13.9a (AC13) — the three settings of registration drafts, off unless exactly "1"; and the worker routes' guards. DB-free.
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
  ['REGISTRATION_DRAFT_PHOTOS_ENABLED', 'registrationDraftPhotosEnabled'],
] as const)('%s', (name, key) => {
  it('is on for "1", and off when it is not set or is anything else', () => {
    expect(loadConfig({ ...base, [name]: '1' })[key]).toBe(true);
    expect(loadConfig(base)[key]).toBe(false);
    for (const v of ['', '0', 'true', 'yes', ' 1']) expect(loadConfig({ ...base, [name]: v })[key], v).toBe(false);
  });
});

describe('the worker’s registration routes', () => {
  const dir = join(dirname(fileURLToPath(import.meta.url)), '../../src/modules/field-worker-self');
  const parse = (name: string, text = readFileSync(join(dir, name), 'utf8')) => ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true);
  /** Every route a file registers, on `r` or straight on `app`. */
  function routesOf(source: ts.SourceFile): ts.CallExpression[] {
    const routes: ts.CallExpression[] = [];
    const visit = (n: ts.Node): void => {
      if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && /^(?:r|app)$/.test(n.expression.expression.getText()) && /^(get|post|put|patch|delete|route|all)$/.test(n.expression.name.text)) routes.push(n);
      ts.forEachChild(n, visit);
    };
    visit(source);
    return routes;
  }
  const guarded = (r: ts.CallExpression): boolean => /^route\(/.test(r.arguments[1]?.getText() ?? '');

  it('every one is made by `route(…)`: the switch, the worker’s session, the `self_register` hook, a limit per worker', () => {
    const [registrations, photos] = [routesOf(parse('registrations.ts')), routesOf(parse('registration-photos.ts'))];
    expect(registrations.length).toBe(6); // start, the four sections (one registration in a helper), stop, the list, two workplace reads
    expect(photos.length).toBe(1); // Story 13.9a — the upload
    expect([...registrations, ...photos].filter((r) => !guarded(r)).map((r) => r.getText())).toEqual([]);
    // `route` is the shared one, in both files, and it is where the switch, the session, the permission and the limit are.
    for (const name of ['registrations.ts', 'registration-photos.ts']) {
      const text = parse(name).getText();
      expect(text, name).toMatch(/const \{[^}]*\broute\b[^}]*\} = createRegistrationRouteSupport\(deps\);/);
      expect(text, name).not.toMatch(/preHandler:|onRequest:/);
    }
    const code = parse('registration-support.ts').getText();
    expect(code).toMatch(/onRequest: switchHook,\s*preHandler: \[session, permission\]/);
    expect(code.match(/preHandler:/g)).toHaveLength(1);
    expect(code).toContain("requirePermissionHook(deps, FIELD_WORKER_SELF_REGISTER_KEY,");
    expect(code).toContain("export const FIELD_WORKER_SELF_REGISTER_KEY = 'field_worker.self_register'");
  });

  it('CONTROL — a route made without `route(…)` is seen', () => {
    const plant = (text: string) => routesOf(parse('plant.ts', text)).filter((r) => !guarded(r)).length;
    expect(plant("r.post(`${BASE}/x`, { preHandler: [session] }, h)")).toBe(1);
    expect(plant("app.post('/x', h)")).toBe(1);
    expect(plant('r.post(`${BASE}/x`, route(write(), {}), h)')).toBe(0);
  });
});
