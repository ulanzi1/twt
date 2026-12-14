// Story 14.5 Leg 2 — historical REPLAY of the benefit-mechanism check (a) (attested by nobody at the time).
// One-off, kept OUT of the repo's gates. Modelled on Story 14.4's `fr-100-schema-diff-verification-evidence/scripts/replay.ts`.
//
// Runs TODAY's pure `extractFromSqlInserts` + `validateRuleRecords` (scripts/benefit-mechanism/lib.ts) with TODAY's
// `benefit-mechanism.yaml` over the tree of each given commit, read with `git ls-tree -z` + `git show <sha>:<path>`
// (NO checkout of the shared tree). It is NOT the checker that ran then, and NOT CI history.
//
// File selection = check.ts's: every flat `packages/domain/migrations/*.sql`, plus every file matching the config's
// `rule_sources.seed_globs` + `fixture_globs` (glob → regex exactly as check.ts `resolveGlobs`; dot-dirs and
// node_modules skipped). Only `.sql` rule-source files are parsed (JSON seeds: none exist on any tree replayed —
// the script reports a count so that stays checkable).
//
// Usage (from the REPO ROOT — it reads ./benefit-mechanism.yaml and runs git there):
//   pnpm exec tsx _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/scripts/replay.ts <sha> [<sha> ...]
// Env: REPLAY_CONTROL=append  append ONE synthetic SqlFile to the tree's files:
//                             INSERT INTO clause_versions (clause_id, version, benefit_mechanism) VALUES ('ctl.synthetic-reserve', 1, 'reserve');
//                             → must yield exactly one finding while v1_only is true (proves the validator path can fire).
//      REPLAY_CONTROL=mutate  flip the FIRST `'pool'` literal inside the first seed file's clause_versions INSERT to
//                             `'reserve'` (in memory) → must yield one finding (proves the REAL seed's tuples are extracted
//                             and the tag column is paired correctly, not just a synthetic one-liner).
// Output: one JSON line per sha. Per-sha errors are caught and printed as {sha, error} (14.4-R3-D1: no per-sha handling).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import {
  extractFromSqlInserts,
  formatFinding,
  parseBenefitMechanismConfig,
  validateRuleRecords,
  type SqlFile,
} from '../../../../scripts/benefit-mechanism/lib.ts';

const repo = process.cwd();
if (!fs.existsSync(path.join(repo, 'benefit-mechanism.yaml'))) {
  throw new Error('run from the repo root (benefit-mechanism.yaml not found in cwd)');
}
const config = parseBenefitMechanismConfig(fs.readFileSync(path.join(repo, 'benefit-mechanism.yaml'), 'utf8'));
const control = process.env.REPLAY_CONTROL ?? '';
if (!['', 'append', 'mutate'].includes(control)) throw new Error(`unknown REPLAY_CONTROL=${control}`);
const git = (...a: string[]): string => execFileSync('git', a, { cwd: repo, encoding: 'utf8', maxBuffer: 1 << 30 });

// check.ts resolveGlobs' glob → regex, verbatim in behaviour.
function globRe(glob: string): RegExp {
  return new RegExp(
    '^' +
      glob
        .replace(/[.+^${}()|[\]\\]/g, '\\$&')
        .replace(/\*\*\//g, '§§')
        .replace(/\*\*/g, '§§')
        .replace(/\*/g, '[^/]*')
        .replace(/\?/g, '[^/]')
        .replace(/§§/g, '(?:.*/)?') +
      '$',
  );
}
const ruleGlobs = [...config.ruleSources.seedGlobs, ...config.ruleSources.fixtureGlobs].map(globRe);
const noDotDirs = (p: string) => !p.split('/').some((seg) => seg === 'node_modules' || seg.startsWith('.'));

for (const sha of process.argv.slice(2)) {
  try {
    const all = git('ls-tree', '-r', '-z', '--name-only', sha).split('\0').filter(Boolean);
    const migPaths = all.filter((p) => /^packages\/domain\/migrations\/[^/]+\.sql$/.test(p));
    const rulePaths = all.filter((p) => noDotDirs(p) && ruleGlobs.some((re) => re.test(p))).sort();
    const seedSql = rulePaths.filter((p) => p.endsWith('.sql'));
    const seedJson = rulePaths.filter((p) => p.endsWith('.json'));
    const read = (p: string): SqlFile => ({ path: p, text: git('show', `${sha}:${p}`) });
    const migFiles = migPaths.map(read);
    const seedFiles = seedSql.map(read);

    let controlNote: string | null = null;
    if (control === 'append') {
      seedFiles.push({
        path: '<synthetic control>',
        text: "INSERT INTO clause_versions (clause_id, version, benefit_mechanism) VALUES ('ctl.synthetic-reserve', 1, 'reserve');\n",
      });
      controlNote = 'appended one synthetic clause_versions tuple tagged reserve';
    } else if (control === 'mutate') {
      const f = seedFiles[0];
      if (!f) throw new Error('mutate control needs a tree with a seed file');
      const ins = f.text.search(/INSERT\s+INTO\s+(?:"?\w+"?\.)?"?clause_versions"?/i);
      const at = ins < 0 ? -1 : f.text.indexOf("'pool'", ins);
      if (at < 0) throw new Error(`no 'pool' literal after a clause_versions INSERT in ${f.path}`);
      f.text = f.text.slice(0, at) + "'reserve'" + f.text.slice(at + "'pool'".length);
      controlNote = `flipped the first 'pool' literal after the first clause_versions INSERT in ${f.path} (line ${f.text.slice(0, at).split('\n').length}) to 'reserve'`;
    }

    const fromMig = extractFromSqlInserts(migFiles, config);
    const fromSeed = extractFromSqlInserts(seedFiles, config);
    const records = [...fromMig, ...fromSeed];
    const findings = validateRuleRecords(records, config);
    const tags: Record<string, number> = {};
    for (const r of records) {
      const k = r.benefit_mechanism === undefined ? '<missing>' : String(r.benefit_mechanism);
      tags[k] = (tags[k] ?? 0) + 1;
    }
    console.log(JSON.stringify({
      sha: git('rev-parse', '--short=8', `${sha}^{commit}`).trim(),
      arg: sha,
      date: git('show', '-s', '--format=%cI', sha).trim(),
      control: controlNote,
      v1_only: config.v1Only,
      v1_permitted: config.v1Permitted,
      migrations_sql: migFiles.length,
      rule_source_sql: seedSql,
      rule_source_json: seedJson.length,
      records: records.length,
      records_from_migrations: fromMig.length,
      records_from_rule_sources: fromSeed.length - (control === 'append' ? 1 : 0),
      tags,
      findings: findings.map(formatFinding),
    }));
  } catch (err) {
    console.log(JSON.stringify({ sha, error: err instanceof Error ? err.message : String(err) }));
  }
}
