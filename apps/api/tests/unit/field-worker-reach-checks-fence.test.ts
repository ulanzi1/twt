// Story 13.6a (Task 7.3; AC9 (b); I1, I2) — NOTHING THAT DECIDES CREDIT, PAY, COVER OR ELIGIBILITY READS A REACH CHECK, and a check writes nothing else. Two
// source fences (no DB; the live half is AC9 (a), `packages/domain/tests/integration/field-worker/reach-check.spec.ts`):
//   I2 — the files under `apps/*/src`, `packages/*/src` and the phone's own folders that NAME the store (its table, its modules, its functions, its routes, its keys)
//        are EXACTLY the reviewed list below, and none is under payment, the code registry, a pool, the validity cache, `member/`, signup or commission — so a
//        future pay story (13.5) that reads one fails here until a person decides it.
//   I1 — the store's own module holds three write statements, each on its own table, and no event writer.
// ⚠ A textual tripwire: a name built at run time escapes it. Comments are stripped (they cite the rule).

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { stripComments } from './_strip-comments.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const read = (f: string): string => stripComments(readFileSync(join(ROOT, f), 'utf8'));

function walk(dir: string): string[] {
  let names: string[];
  try {
    names = readdirSync(dir);
  } catch {
    return [];
  }
  return names.flatMap((name) => {
    if (name === 'node_modules' || name === 'dist') return [];
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return walk(p);
    return /\.(ts|tsx|js|mjs)$/.test(name) && !name.endsWith('.d.ts') ? [relative(ROOT, p)] : [];
  });
}

/** Every spelling: `field_worker_reach_checks`, `fieldWorkerReachChecks`, `readMemberReachChecks`, `reach-check`, `fw.reach`, `FieldWorkerSelfReach`, `PersonReach`,
 *  and a line's own `reach` (`AttributedReach`, `line.reach.state`): whoever reads that reads a check. */
const NAMES_A_CHECK = /reach[_-]?checks?|field-worker-reach|\bfw\.reach|SelfReach|\bPersonReach\b|LineForReach|people\.reach_|ReachActScope/i;
/** A READ of a line's composed `reach`. */
const READS_A_LINE = /AttributedReach|\.reach\b|\breach\??\.(?:state|askedOn|mayAsk)\b/i;
/** The bank statement reader has its own `Deposit.reach` (Story 7.17) and opens no database: only the NAMES are looked for there. */
const OWN_REACH = /^packages\/bank-parsers\//;
const namesACheck = (f: string, src: string): boolean => NAMES_A_CHECK.test(src) || (!OWN_REACH.test(f) && READS_A_LINE.test(src));

const ALLOWED = [
  // The officers' page (reads + two presses, all through the API).
  'apps/admin/src/api/client.ts',
  'apps/admin/src/api/hooks.ts',
  'apps/admin/src/modules/field-workers/FieldWorkerNav.tsx',
  'apps/admin/src/modules/field-workers/ReachCheckItem.tsx',
  'apps/admin/src/modules/field-workers/ReachChecksPage.tsx',
  'apps/admin/src/modules/field-workers/derive.ts',
  'apps/admin/src/modules/field-workers/i18n-en.ts',
  'apps/admin/src/modules/field-workers/index.ts',
  'apps/admin/src/router.tsx',
  'apps/admin/src/routes/FieldWorkerReachChecksRoute.tsx',
  // The API — the worker's two acts, the officers' four routes, their error rows.
  'apps/api/src/modules/field-worker-self/index.ts',
  'apps/api/src/modules/field-worker-self/people.ts',
  'apps/api/src/modules/field-worker-self/reach-checks.ts',
  'apps/api/src/modules/field-worker/errors.ts',
  'apps/api/src/modules/field-worker/reach-check-handlers.ts',
  'apps/api/src/modules/field-worker/routes.ts',
  // The worker's phone.
  'apps/mobile/app/(field-worker)/field-worker/people.tsx',
  'apps/mobile/components/field-worker/PersonReach.tsx',
  'apps/mobile/lib/field-worker-api.ts',
  'apps/mobile/lib/field-worker-people-snapshot.ts',
  'apps/mobile/lib/field-worker-reach.ts',
  // The client and the wire.
  'packages/api-client/src/index.ts',
  'packages/contracts/src/data-export/data-export.ts',
  'packages/contracts/src/field-workers/index.ts',
  'packages/contracts/src/field-workers/reach-checks.ts',
  'packages/contracts/src/field-workers/self.ts',
  // The domain — the store, the worker's line, the member's download, the schema, the policies, the keys.
  'packages/domain/src/data-export/assemble.ts',
  'packages/domain/src/field-worker/errors.ts',
  'packages/domain/src/field-worker/index.ts',
  'packages/domain/src/field-worker/reach-check.ts',
  'packages/domain/src/member-attribution/index.ts',
  'packages/domain/src/member-attribution/read.ts',
  'packages/domain/src/policies/field-worker-reach-checks-rls.ts',
  'packages/domain/src/policies/index.ts',
  'packages/domain/src/rbac/permissions.ts',
  'packages/domain/src/rbac/roles.ts',
  'packages/domain/src/schema/field_worker_reach_checks.ts',
  'packages/domain/src/schema/index.ts',
].sort();

const DECIDES = /\/(payment|attribution-code|pool|validity-cache|member|contribution|vyawastha-shulk|signup|claim)\/|commission|qualif|signup/;

/** file → source, for every scanned file (the scan is a pure function over this, so a planted reader can be added to it). */
function tree(): Record<string, string> {
  const roots = ['apps', 'packages'].flatMap((top) => readdirSync(join(ROOT, top)).map((d) => join(ROOT, top, d, 'src')));
  const mobile = ['app', 'components', 'lib'].map((d) => join(ROOT, 'apps/mobile', d));
  return Object.fromEntries([...roots, ...mobile].flatMap(walk).map((f) => [f, read(f)]));
}
const naming = (t: Record<string, string>): string[] => Object.keys(t).filter((f) => namesACheck(f, t[f]!)).sort();

describe('Story 13.6a — nothing that decides reads a reach check (I2)', () => {
  const t = tree();

  it('the files that name one are EXACTLY the reviewed list, and none of them decides credit, pay, cover or eligibility', () => {
    expect(Object.keys(t).length).toBeGreaterThan(1000); // non-vacuity
    expect(naming(t)).toEqual(ALLOWED);
    for (const f of ALLOWED) expect(f, f).not.toMatch(DECIDES);
  });

  it('teeth: a planted reader in each of those places is caught, by the table, a function, a type, a key or a route', () => {
    const plants: Record<string, string> = {
      'packages/domain/src/payment/worker-pay.ts': "await client.query('SELECT count(*) FROM field_worker_reach_checks WHERE field_worker_id = $1')",
      'packages/domain/src/attribution-code/brought-in-pay.ts': 'const n = await countOpenReachChecks(client, input);',
      'packages/domain/src/pool/x.ts': 'db.select().from(schema.fieldWorkerReachChecks)',
      'packages/domain/src/validity-cache/x.ts': 'const x: FieldWorkerReachCheckOutcome = y;',
      'packages/domain/src/member/x.ts': "import { listReachChecks } from '../field-worker/reach-check.js';",
      'apps/jobs/src/commission.ts': "holdsPermission('field_worker.read_reach_checks')",
      'apps/api/src/modules/signup/x.ts': 'fetch(`/api/v1/p/${p}/field-workers/reach-checks/count`)',
      'apps/api/src/modules/pay/x.ts': 'if (line.nameShown && (await memberAttribution.readAttributedLineForReach(c, i))) {}',
      'packages/domain/src/payment/from-the-line.ts': "const unreachable = page.lines.filter((l) => l.reach.state === 'looked_into');",
      'packages/domain/src/payment/destructured.ts': "const { reach } = line; if (reach?.mayAsk) {}",
      'packages/bank-parsers/src/reads-the-store.ts': "await client.query('SELECT 1 FROM field_worker_reach_checks')",
    };
    for (const [f, src] of Object.entries(plants)) {
      expect(naming({ ...t, [f]: stripComments(src) }), f).toContain(f);
    }
    // controls: a comment, and ordinary uses of the word
    for (const src of ['// field_worker_reach_checks is never read here', "const m = 'we could not reach the server'; const reachable = true;", 'the breach checklist', 'interface ClosurePersonReach {}']) {
      expect(naming({ 'x.ts': stripComments(src) }), src).toEqual([]);
    }
  });
});

describe('Story 13.6a — a check never acts (I1)', () => {
  /** Every write verb's target in the module's SQL. */
  const writes = (src: string): string[] => [...src.matchAll(/\b(INSERT\s+INTO|UPDATE|DELETE\s+FROM|MERGE\s+INTO|TRUNCATE)\s+([a-z_]+)/g)].map((m) => `${m[1]!.replace(/\s+/g, ' ')} ${m[2]!}`);
  const store = read('packages/domain/src/field-worker/reach-check.ts');

  it('the store writes its own table, three times, and nothing else; ⛔ a projector, ⛔ a drizzle write, ⛔ a lifecycle command but the lock', () => {
    expect(writes(store)).toEqual(['INSERT INTO field_worker_reach_checks', 'UPDATE field_worker_reach_checks', 'UPDATE field_worker_reach_checks']);
    expect(store).not.toMatch(/\.(insert|update|delete)\(\s*(?!token)|project[A-Z]|events_log|eventsLog/);
    expect([...store.matchAll(/import \{([^}]*)\} from '\.\/commands\.js'/g)].map((m) => m[1]!.trim())).toEqual(['lockFieldWorkerRow']);
    expect(writes(`${store}\nawait client.query('UPDATE field_workers SET district = $1')`)).toContain('UPDATE field_workers'); // teeth
  });

  it('the two API modules write through the store only', () => {
    for (const f of ['apps/api/src/modules/field-worker-self/reach-checks.ts', 'apps/api/src/modules/field-worker/reach-check-handlers.ts']) {
      expect(writes(read(f)), f).toEqual([]);
      expect(read(f), f).not.toMatch(/suspendFieldWorker|terminateFieldWorker|projectMember|\.(insert|update)\(/);
    }
  });
});
