// Story 14.4 Leg 2 — historical REPLAY (attested by nobody at the time).
// One-off, kept OUT of the repo's gates. Runs TODAY's pure scanners (scripts/schema-diff/lib.ts, post-10.12
// literal/comment masking) and TODAY's registry over the tree of each given commit, read with `git cat-file`
// (no checkout of the shared tree). It is NOT the scanner that ran then, and NOT CI history.
// Usage (from the REPO ROOT — it reads ./fr-100-non-add.yaml and runs git there):
//   pnpm exec tsx _bmad-output/research/fr-100-schema-diff-verification-evidence/scripts/replay.ts <sha> [<sha> ...]
// Env: REPLAY_CONTROL=1    swap forbidden_column -> member_id  (hits via the drizzle SNAPSHOT path, from 0013 on)
//      REPLAY_CONTROL=sql  swap forbidden_table  -> claim_nominee_bank_accounts (migration 0056 — absent from the
//                          0020 snapshot, so a hit can only come from the raw `.sql` DDL path)
//      REPLAY_SUMMARY=1    print {sha, findings: <count>, first: [<first finding>]} instead of the full record
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import {
  parseFr100Config,
  scanColumns,
  scanEndpoints,
  scanTables,
  scanZodSchemas,
  formatFinding,
  type SqlFile,
  type TsFile,
} from '../../../../scripts/schema-diff/lib.ts';

const repo = process.cwd();
const rawConfig = fs.readFileSync(path.join(repo, 'fr-100-non-add.yaml'), 'utf8');
// CONTROL (REPLAY_CONTROL=1): swap the column pattern for one that MUST hit, proving the harness reads
// each commit's tree and the scanners fire. Never used for the real replay.
const control = process.env.REPLAY_CONTROL;
const config = parseFr100Config(control === '1'
  ? rawConfig.replace(/forbidden_column: \S+/, 'forbidden_column: member_id')
  : control === 'sql'
    ? rawConfig.replace(/forbidden_table: \S+/, 'forbidden_table: claim_nominee_bank_accounts')
    : rawConfig);
const git = (...a: string[]): string => execFileSync('git', a, { cwd: repo, encoding: 'utf8', maxBuffer: 1 << 30 });

function readAt(sha: string, paths: string[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const p of paths) out.set(p, git('show', `${sha}:${p}`));
  return out;
}

for (const sha of process.argv.slice(2)) {
  const ls = git('ls-tree', '-r', '--name-only', sha, '--', 'packages/domain/migrations', 'apps/api/src',
    'packages/contracts/src').split('\n').filter(Boolean);
  // Same file selection as check.ts: flat migrations/*.sql, meta/<n>_snapshot.json (highest n),
  // every .ts under apps/api/src and packages/contracts/src (no dot-dirs / node_modules).
  const sqlPaths = ls.filter((p) => /^packages\/domain\/migrations\/[^/]+\.sql$/.test(p));
  const snaps = ls.map((p) => /^packages\/domain\/migrations\/meta\/(\d+)_snapshot\.json$/.exec(p))
    .filter((m): m is RegExpExecArray => m !== null).sort((a, b) => Number(b[1]) - Number(a[1]));
  const tsOk = (p: string, root: string) => p.startsWith(root + '/') && p.endsWith('.ts')
    && !p.split('/').some((seg) => seg === 'node_modules' || seg.startsWith('.'));
  const apiPaths = ls.filter((p) => tsOk(p, 'apps/api/src'));
  const conPaths = ls.filter((p) => tsOk(p, 'packages/contracts/src'));

  const sql = readAt(sha, sqlPaths);
  const sqlFiles: SqlFile[] = sqlPaths.map((p) => ({ path: p, text: sql.get(p)! }));
  const snapshot = snaps.length ? JSON.parse(git('show', `${sha}:${snaps[0][0]}`)) : null;
  const api = readAt(sha, apiPaths);
  const con = readAt(sha, conPaths);
  const apiFiles: TsFile[] = apiPaths.map((p) => ({ path: p, text: api.get(p)! }));
  const conFiles: TsFile[] = conPaths.map((p) => ({ path: p, text: con.get(p)! }));

  const findings = [
    ...scanTables(snapshot, sqlFiles, config),
    ...scanColumns(snapshot, sqlFiles, config),
    ...scanEndpoints(apiFiles, config),
    ...scanZodSchemas(conFiles, config),
  ];
  // Summary is an explicit output transform for the control transcript (not a different scanner).
  console.log(JSON.stringify(process.env.REPLAY_SUMMARY === '1' ? {
    sha, findings: findings.length, first: findings.slice(0, 1).map(formatFinding),
  } : {
    sha, snapshot: snaps[0]?.[0]?.split('/').pop() ?? null, sql: sqlFiles.length, api: apiFiles.length,
    contracts: conFiles.length, findings: findings.map(formatFinding),
  }));
}
