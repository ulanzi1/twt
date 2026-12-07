// Story 13.3a — two source pins (no DB):
//   · TR38 (ADR-0009 §5 / ADR-0040, read by `2026-12-07-558` item 5): every query of `users`, `role_grants`, `field_worker_logins` this
//     story adds lives in `src/modules/auth/`. The worker's login tables are named in code ONLY there, and the worker's home module and
//     the officers' field-worker module never query the three identity tables.
//   · I11 — nothing money: no `₹`, "commission", "earned", "pending payment", "qualified", "credit" or "payment" in this row's server code
//     or DTOs (comments stripped — they cite the crediting predicate by name). The allow-list is EMPTY (13-3b adds its own line by name).

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const API_SRC = join(ROOT, 'apps/api/src');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.ts') ? [p] : [];
  });
}

/** Strip block and line comments (a URL's `//` inside a string is not in these files' code). */
function code(file: string): string {
  return readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

const rel = (p: string) => relative(ROOT, p);

describe('TR38 — the worker identity queries live in apps/api/src/modules/auth', () => {
  it('the worker login tables are named in code only under modules/auth/', () => {
    const naming = walk(API_SRC)
      .filter((f) => /\b(field_worker_logins|field_worker_refresh_tokens|field_worker_login_index)\b/.test(code(f)))
      .map(rel)
      .sort();
    expect(naming.length).toBeGreaterThan(0);
    for (const f of naming) expect(f, f).toMatch(/^apps\/api\/src\/modules\/auth\//);
  });

  it('the worker home module and the officers’ field-worker module never query users / role_grants / field_worker_logins', () => {
    const IDENTITY_SQL = /\b(FROM|JOIN|INTO|UPDATE)\s+(users|role_grants|field_worker_logins)\b/i;
    const files = [...walk(join(API_SRC, 'modules/field-worker-self')), ...walk(join(API_SRC, 'modules/field-worker'))];
    expect(files.length).toBeGreaterThan(0);
    const offenders = files.filter((f) => IDENTITY_SQL.test(code(f))).map(rel);
    expect(offenders).toEqual([]);
  });

  it('the pin has teeth: the pattern flags a planted query', () => {
    expect(/\b(FROM|JOIN|INTO|UPDATE)\s+(users|role_grants|field_worker_logins)\b/i.test("await c.query('SELECT 1 FROM role_grants')")).toBe(true);
  });
});

describe('I11 — nothing money in this row’s server code and DTOs', () => {
  const MONEY = /₹|commission|earned|pending payment|qualified|credit|payment/i;
  const ROW_FILES = [
    ...walk(join(API_SRC, 'modules/field-worker-self')),
    ...walk(join(API_SRC, 'modules/auth/field-worker')),
    join(API_SRC, 'modules/auth/shared/field-worker-session-guard.ts'),
    join(ROOT, 'packages/contracts/src/field-workers/self.ts'),
  ];

  it('no money word in code (comments stripped); the allow-list is EMPTY', () => {
    const offenders = ROW_FILES.filter((f) => MONEY.test(code(f))).map(rel);
    expect(offenders).toEqual([]);
  });

  it('the scan has teeth', () => {
    expect(MONEY.test("export const x = 'pending payment';")).toBe(true);
  });
});
