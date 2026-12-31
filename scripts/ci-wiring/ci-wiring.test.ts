// scripts/ci-wiring/ci-wiring.test.ts
//
// Pins the ways ci.yml could silently test LESS than it looks like it does (BigDev 2026-12-26):
//   1. the text-only skip — `changes` decides, `install` is skipped, and every job that needs `install` goes with it;
//   2. the shards of `test` and `integration-tests` — a package in no shard would run nowhere, with a green result;
//   3. the images (Story 14.9) — one that no job builds and starts can be broken for weeks, as three were.
// Runs as a step of ci.yml's `install` job, and in scripts/ci-local.sh. ci.yml is parsed as YAML, never matched as text.
//
// What this does NOT prove: that GitHub skips the dependants of a skipped job (documented behaviour; seen on real runs).

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string): string => fs.readFileSync(path.join(repoRoot, rel), 'utf8');

interface Shard {
  shard: string;
  filters: string;
  args?: string;
}
interface Job {
  needs?: string | string[];
  if?: string;
  strategy?: { 'fail-fast'?: boolean; matrix?: { include?: Shard[]; app?: string[] } };
  steps?: { run?: string }[];
}
const jobs = (parseYaml(read('.github/workflows/ci.yml')) as { jobs: Record<string, Job> }).jobs;
const needsOf = (id: string): string[] => [jobs[id]?.needs ?? []].flat();
const shardsOf = (id: string): Shard[] => jobs[id]?.strategy?.matrix?.include ?? [];
const filtersOf = (s: Shard): string[] => s.filters.split(/\s+/).map((f) => f.replace(/^--filter=/, ''));

const TEXT_GATES = ['dlt-typed-variables', 'friction-budget', 'pii-scrape'];

describe('ci.yml — the text-only skip', () => {
  it('`install` is the switch: it needs `changes` and runs unless the change is text only', () => {
    expect(needsOf('install')).toEqual(['changes']);
    expect(jobs.install?.if).toBe("needs.changes.outputs.text_only != 'true'");
  });

  it('exactly the three gates that read a text file run without `install`; every other job needs it', () => {
    const others = Object.keys(jobs).filter((id) => id !== 'changes' && id !== 'install');
    const withoutInstall = others.filter((id) => !needsOf(id).includes('install'));
    expect(withoutInstall.sort()).toEqual(TEXT_GATES);
    for (const id of TEXT_GATES) expect(needsOf(id), id).toEqual(['changes']);
  });

  it('no other job has an `if:` — `always()` there would run it on a skip, any other condition could hide it', () => {
    const conditional = Object.keys(jobs).filter((id) => id !== 'install' && jobs[id]?.if !== undefined);
    expect(conditional).toEqual([]);
  });
});

describe('ci.yml — the shards cover every package', () => {
  it('`test`: `rest` excludes exactly the packages the other shards name, each named once', () => {
    const shards = shardsOf('test');
    const rest = shards.filter((s) => s.shard === 'rest');
    expect(rest).toHaveLength(1);
    const named = shards.filter((s) => s.shard !== 'rest').flatMap(filtersOf);
    expect(named.length).toBeGreaterThan(0);
    expect(new Set(named).size).toBe(named.length);
    expect(filtersOf(rest[0]!).sort()).toEqual(named.map((p) => `!${p}`).sort());
    expect(shards.filter((s) => s.args !== undefined)).toEqual([]);
  });

  it('`integration-tests`: the shards are exactly the packages with DB-gated specs, and the set ci-local.sh runs', () => {
    const files = execFileSync(
      'git',
      ['grep', '-l', 'hasDatabase', '--', ':(glob)packages/**/*.spec.ts', ':(glob)packages/**/*.test.ts', ':(glob)apps/**/*.spec.ts', ':(glob)apps/**/*.test.ts'],
      { cwd: repoRoot, encoding: 'utf8' },
    );
    const dirs = new Set(files.trim().split('\n').map((f) => f.split('/').slice(0, 2).join('/')));
    const gated = [...dirs].map((d) => (JSON.parse(read(`${d}/package.json`)) as { name: string }).name).sort();
    const sharded = [...new Set(shardsOf('integration-tests').flatMap(filtersOf))].sort();
    expect(sharded).toEqual(gated);

    const local = read('scripts/ci-local.sh').split('\n').filter((l) => /^\s*run "integration-tests"\s/.test(l));
    expect(local).toHaveLength(1);
    expect([...local[0]!.matchAll(/--filter=(\S+?)(?=[\s"])/g)].map((m) => m[1]).sort()).toEqual(gated);
  });

  it('`integration-tests`: a package in several shards is split into parts 1/n … n/n; any other appears once, whole', () => {
    const byPackage = new Map<string, (string | undefined)[]>();
    for (const s of shardsOf('integration-tests')) {
      for (const p of filtersOf(s)) byPackage.set(p, [...(byPackage.get(p) ?? []), s.args]);
    }
    for (const [pkg, args] of byPackage) {
      const n = args.length;
      const want = n === 1 ? [undefined] : args.map((_, i) => `-- --shard=${i + 1}/${n}`);
      expect([...args].sort(), pkg).toEqual(want);
    }
  });

  it('both jobs pass the matrix to turbo, keep going when one shard fails, and integration stays one package at a time', () => {
    const turbo = (id: string): string[] => (jobs[id]?.steps ?? []).map((s) => s.run ?? '').filter((r) => r.includes('turbo run test'));
    expect(turbo('test')).toEqual(['pnpm turbo run test --concurrency=4 ${{ matrix.filters }}']);
    expect(turbo('integration-tests')).toEqual(['pnpm turbo run test --concurrency=1 ${{ matrix.filters }} ${{ matrix.args }}']);
    for (const id of ['test', 'integration-tests']) expect(jobs[id]?.strategy?.['fail-fast'], id).toBe(false);
  });
});

describe('ci.yml — every image is built and started (Story 14.9)', () => {
  const runs = (id: string): string[] => (jobs[id]?.steps ?? []).map((s) => s.run ?? '').filter((r) => r !== '');

  it('`image` has one job for each app with a Dockerfile: the same four a deployment builds', () => {
    const files = execFileSync('git', ['ls-files', 'apps/*/Dockerfile'], { cwd: repoRoot, encoding: 'utf8' }).trim().split('\n');
    const apps = files.map((file) => file.split('/')[1]!).sort();
    expect(apps).toEqual(['admin', 'api', 'jobs', 'public']);
    expect([...(jobs.image?.strategy?.matrix?.app ?? [])].sort()).toEqual(apps);
    expect(jobs.image?.strategy?.['fail-fast']).toBe(false);
    const staging = (parseYaml(read('.github/workflows/deploy-staging.yml')) as { jobs: Record<string, Job> }).jobs;
    expect([...(staging['build-and-push']?.strategy?.matrix?.app ?? [])].sort()).toEqual(apps);
  });

  it('it builds before anything is installed, so the image can take nothing from the runner, and then starts it', () => {
    expect(runs('image')).toEqual([
      'docker build -f "apps/${{ matrix.app }}/Dockerfile" -t "twt-check/${{ matrix.app }}:check" .',
      'pnpm install --frozen-lockfile',
      'bash scripts/image-check/check.sh "${{ matrix.app }}"',
    ]);
  });

  it('⛔ the stand-in for Google is in no image: only the check mounts it', () => {
    for (const app of ['admin', 'api', 'jobs', 'public']) {
      const runtime = read(`apps/${app}/Dockerfile`).split(/^# -+ runtime.*$/m)[1]?.replace(/^#.*$/gm, '');
      expect(runtime, app).toBeDefined();
      expect(runtime, app).not.toMatch(/image-check|scripts|COPY \. /);
    }
  });

  it('the settings test runs beside this one', () => {
    expect(runs('install')).toEqual(['pnpm install --frozen-lockfile', 'pnpm ci-wiring:test', 'pnpm deploy-settings:test']);
    expect(read('scripts/ci-local.sh')).toMatch(/^run "deploy-settings" +"pnpm deploy-settings:test"$/m);
  });
});

describe('a unit test that reads a text file still runs on a text-only change', () => {
  it('the ruled words are compared with the decision log in the pii-scrape job', () => {
    const line = /@twt\/i18n exec vitest run ([^"\\]+)/.exec(JSON.stringify(jobs['pii-scrape']))?.[1]?.split(' ');
    // Every test there that reads the log, found by what it reads: one that is added and forgotten here fails (6.41's was).
    const dir = 'packages/i18n/tests';
    const readers = fs.readdirSync(path.join(repoRoot, dir)).filter((f) => f.endsWith('.test.ts') && read(`${dir}/${f}`).includes('.decision-log.md'));
    expect(readers).toEqual(expect.arrayContaining(['helpline-answer-copy.test.ts', 'helpline-refusal-copy.test.ts', 'statement-page-copy.test.ts', 'statement-refusal-copy.test.ts', 'status-line-copy.test.ts']));
    expect(line).toEqual(expect.arrayContaining(readers.map((f) => `tests/${f}`)));
  });
});

describe('scripts/ci-text-only.sh — which files are text', () => {
  const ask = (...files: string[]): string =>
    execFileSync('bash', [path.join(repoRoot, 'scripts/ci-text-only.sh')], { input: files.join('\n'), encoding: 'utf8' }).trim();
  const ROSTER = 'docs/launch-gate-inventory/inventory-roster.md';

  it.each([
    ['a landing record', [ROSTER, '_bmad-output/implementation-artifacts/sprint-status.yaml']],
    ['the decision log', ['.decision-log.md']],
    ['the friction ledger', ['friction-budget.md']],
  ])('%s is text', (_, files) => expect(ask(...files)).toBe('true'));

  it.each([
    ['code beside text', [ROSTER, 'apps/api/src/server.ts']],
    ['the DLT sheet that apps/jobs tests read', [ROSTER, 'docs/launch-gate-inventory/dlt-template-requests-6-19.md']],
    ['the friction YAML', ['friction-budget.yaml']],
    ['the workflow itself', ['.github/workflows/ci.yml']],
    ['a file whose name only contains .md', ['apps/api/src/a.md.ts']],
    // Story 2.9 (AC 7) — a new policy text is published by these two files: every check must run on them. ⛔ Named `.md` they would be "text".
    ['a privacy policy', ['apps/public/src/privacy-policy/v1.hi.markdown', 'apps/public/src/privacy-policy/v1.en.markdown']],
    ['one of its files beside the decision log', ['.decision-log.md', 'apps/public/src/privacy-policy/v2.en.markdown']],
    ['an empty list', []],
  ])('%s is not text only', (_, files) => expect(ask(...files)).toBe('false'));
});

describe('scripts/ci-changes.sh — what the change is compared with', () => {
  let dir: string;
  const at: Record<string, string> = {};
  const git = (...args: string[]): string =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], {
      cwd: path.join(dir, 'repo'),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  const commit = (name: string, file: string): void => {
    fs.writeFileSync(path.join(dir, 'repo', file), name);
    git('add', '.');
    git('commit', '-q', '-m', name);
    at[name] = git('rev-parse', 'HEAD');
  };
  // `lastGreen` is what the fake `gh` answers; 'FAIL' makes it exit 1
  const run = (event: string, head: string, lastGreen = ''): string => {
    git('checkout', '-q', '--detach', head);
    const r = spawnSync('bash', [path.join(repoRoot, 'scripts/ci-changes.sh')], {
      cwd: path.join(dir, 'repo'),
      encoding: 'utf8',
      env: {
        PATH: `${path.join(dir, 'bin')}:${process.env.PATH}`,
        GITHUB_EVENT_NAME: event,
        GITHUB_REPOSITORY: 'o/r',
        GITHUB_REF_NAME: 'main',
        FAKE_GREEN: lastGreen,
      },
    });
    expect(r.status).toBe(0);
    return r.stdout.trim();
  };

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ci-changes-'));
    fs.mkdirSync(path.join(dir, 'bin'));
    fs.mkdirSync(path.join(dir, 'repo'));
    fs.writeFileSync(path.join(dir, 'bin/gh'), '#!/bin/sh\n[ "$FAKE_GREEN" = FAIL ] && exit 1\necho "$FAKE_GREEN"\n', { mode: 0o755 });
    git('init', '-q', '-b', 'main');
    commit('base', 'a.ts');
    commit('code', 'a.ts');
    commit('text', '.decision-log.md');
    git('mv', 'a.ts', 'a.md');
    git('commit', '-q', '-m', 'renamed');
    at.renamed = git('rev-parse', 'HEAD');
    // a pull request's merge commit whose branch is [code, then text], and one whose branch is text alone
    git('checkout', '-q', '--detach', at.base!);
    git('merge', '-q', '--no-ff', '-m', 'pr', at.text!);
    at.prCodeThenText = git('rev-parse', 'HEAD');
    git('checkout', '-q', '--detach', at.code!);
    git('merge', '-q', '--no-ff', '-m', 'pr', at.text!);
    at.prText = git('rev-parse', 'HEAD');
  });
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('push: text on top of code that PASSED is text only', () => {
    expect(run('push', at.text!, at.code)).toBe('text_only=true');
  });
  it('push: text on top of code whose run did NOT pass still runs everything', () => {
    expect(run('push', at.text!, at.base)).toBe('text_only=false');
  });
  it('push: no successful run, a failed query, an unknown commit, or a re-run of the same commit runs everything', () => {
    for (const green of ['', 'FAIL', 'f'.repeat(40), at.text!]) expect(run('push', at.text!, green), green).toBe('text_only=false');
  });
  it('push: code renamed to a `.md` name is not text', () => {
    expect(run('push', at.renamed!, at.text)).toBe('text_only=false');
  });
  it('pull_request: the WHOLE pull request counts, not its latest commit', () => {
    expect(run('pull_request', at.prCodeThenText!)).toBe('text_only=false');
    expect(run('pull_request', at.prText!)).toBe('text_only=true');
  });
  it('any other event, or a pull request checkout that is not a merge commit, runs everything', () => {
    expect(run('workflow_dispatch', at.text!, at.code)).toBe('text_only=false');
    expect(run('pull_request', at.text!)).toBe('text_only=false');
  });
});

describe('one Node everywhere', () => {
  // Story 7.19 (code review): the reader of bank statements asks a thread how much memory it uses (Node 22.16), and PDF.js wants 22.13. CI ran 22.12 while
  // the images ran whatever `node:22` was that day: the reader would have ended the server in one of them.
  const version = read('.nvmrc').trim();
  const least = [22, 16];

  it('.nvmrc names an exact version that can read a bank statement, and `engines` asks for no less', () => {
    expect(version).toMatch(/^\d+\.\d+\.\d+$/);
    const [major, minor] = version.split('.').map(Number) as [number, number];
    expect(major > least[0]! || (major === least[0] && minor >= least[1]!)).toBe(true);
    expect((JSON.parse(read('package.json')) as { engines: { node: string } }).engines.node).toBe(`>=${least.join('.')}.0`);
  });

  it('every workflow and every image uses that version', () => {
    const files = execFileSync('git', ['ls-files', '.github/workflows', '*Dockerfile'], { cwd: repoRoot, encoding: 'utf8' }).trim().split('\n');
    const found = files.flatMap((file) =>
      [...read(file).matchAll(/node-version: *['"]?([^\s'"]+)|^FROM node:([^\s-]+)/gm)].map((m) => `${file} ${m[1] ?? m[2]}`),
    );
    expect(found.length).toBeGreaterThan(40);
    expect(found.filter((f) => !f.endsWith(` ${version}`))).toEqual([]);
  });
});
