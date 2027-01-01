// Story 11b.8 (Task 3; AC2, AC3; DL3) — the `a11y-axe` CI gate: axe-core over EVERY rendered `apps/public` page, in every
// state its render branches produce, at 360×800 (mobile, touch) and 1280×800. Any violation FAILS the job unless a named,
// owned exemption in `axe-exemptions.json` matches it; an exemption that matches nothing (STALE) fails it too.
//
// ⭐ HOW IT RUNS — the precedent is `tests/integration/public-pages/family-memorial-render.spec.ts` (it runs in CI):
//   `beforeAll` starts the STUB API (`stub-api.ts`), builds the app ONCE with Astro's programmatic `build()` into its own
//   `outDir` under `node_modules/.cache` (an outDir under the OS temp dir cannot resolve the app's packages, and a
//   concurrent `astro build` of `dist/` is ⛔ never raced), and boots the REAL built server (`dist/server/entry.mjs`,
//   `NODE_ENV=production`) TWICE: `main` (every route) and `peer` (the same build with the app-store env, for
//   `/peer-request`'s with-buttons state — the page reads `process.env` at render). ⛔ Never as separate CI steps: the
//   stub's state is set in-process, per case.
// ⭐ THE DB-BACKED ROUTES run on a FRESH RANDOM `PUBLIC_PARIWAR_ID` per run: their EMPTY states are scanned first, then
//   `seed-db.ts` seeds that Pariwar (`pnpm seed:tc` + one clause history + one published post), then the populated states
//   are scanned — so the empty states hold on ANY database, including the shared local `:5433`.
// ⭐ ONE test loops every case (`workers: 1`, `retries: 0`), so exemption STALENESS is computed over the WHOLE run, in the
//   process that saw the results (⛔ never a `globalTeardown`, which runs elsewhere and cannot see them). A case that does
//   not reach its state, or an axe violation, is COLLECTED and the run goes on — the failure at the end lists them all.
// ⭐ `incomplete` (needs-review) results are written to the report (`.cache/a11y/axe-report.json`, git-ignored, uploaded by
//   the CI job) and do ⛔ not fail the job.
// ⛔ No `console` here — this file sits outside the console carve-outs; findings go to the report and the failure message.

import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import AxeBuilder from '@axe-core/playwright';
import { expect, test, type BrowserContextOptions, type Page } from '@playwright/test';

import {
  CASES,
  coverageErrors,
  matrixRoutes,
  stateKey,
  VIVRAN_FIXTURES,
  withLocale,
  type LocaleVariant,
  type Phase,
  type ScanCase,
  type SeedIds,
  type StatusOnlyCase,
} from './routes.js';
import { startStubApi, type StubApi } from './stub-api.js';

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, '..', '..');
const repoRoot = join(appRoot, '..', '..');
const EXEMPTIONS_PATH = join(here, 'axe-exemptions.json');
const REPORT_DIR = join(appRoot, '.cache', 'a11y');

/** DL3's rule set. */
export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

type ViewportKey = '360' | '1280';
const VIEWPORTS: readonly { key: ViewportKey; options: BrowserContextOptions }[] = [
  { key: '360', options: { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
  { key: '1280', options: { viewport: { width: 1280, height: 800 } } },
];

// ─────────────────────────────────────────────────────────────────────────────
// Exemptions (AC3)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * The `deferredWorkId` form — STORY-QUALIFIED: `<story-key>-<ID>` (`11b.8-RD6`, `3.13a-R2-W1`) or a `CR-` id
 * (`CR-11b.2a-2P-W2`). A bare `RD6` / `W1` is REJECTED as ambiguous (bare ids repeat across `deferred-work.md` sections).
 * ⚠ The FORM only: the job ⛔ never reads `deferred-work.md` (the docs-only CI filter skips `_bmad-output/**`); the author
 * of an entry checks the id exists in that file when the entry is written (AC3).
 */
export const DEFERRED_WORK_ID = /^(?:CR-)?[0-9]+[a-z]?\.[0-9]+[a-z]?-[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/;

export interface Exemption {
  readonly rule: string;
  readonly route: string;
  /** The report's state key — `populated`, or `populated [hi]` for the `?lang=hi` variant. */
  readonly state: string;
  readonly viewport: ViewportKey | 'both';
  /** The axe node target, joined with a space (as the report prints it). */
  readonly selector: string;
  readonly deferredWorkId: string;
  readonly reason: string;
}

const EXEMPTION_KEYS = ['rule', 'route', 'state', 'viewport', 'selector', 'deferredWorkId', 'reason'] as const;

/** Parse and validate the exemptions file; every malformed entry is an error (⛔ silently dropped). */
function loadExemptions(): { exemptions: Exemption[]; errors: string[] } {
  const errors: string[] = [];
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(EXEMPTIONS_PATH, 'utf8'));
  } catch (err) {
    return { exemptions: [], errors: [`axe-exemptions.json is not readable JSON: ${err instanceof Error ? err.message : String(err)}`] };
  }
  if (!Array.isArray(raw)) return { exemptions: [], errors: ['axe-exemptions.json must be a JSON array'] };
  const exemptions: Exemption[] = [];
  raw.forEach((entry: unknown, i) => {
    const at = `axe-exemptions.json[${String(i)}]`;
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return void errors.push(`${at}: not an object`);
    const e = entry as Record<string, unknown>;
    const extra = Object.keys(e).filter((k) => !(EXEMPTION_KEYS as readonly string[]).includes(k));
    if (extra.length > 0) errors.push(`${at}: unknown key(s) ${extra.join(', ')}`);
    for (const k of EXEMPTION_KEYS) {
      if (typeof e[k] !== 'string' || (e[k] as string).trim() === '') errors.push(`${at}: \`${k}\` is missing or empty`);
    }
    if (typeof e['viewport'] === 'string' && !['360', '1280', 'both'].includes(e['viewport'])) {
      errors.push(`${at}: \`viewport\` must be "360", "1280" or "both" — got ${JSON.stringify(e['viewport'])}`);
    }
    if (typeof e['deferredWorkId'] === 'string' && !DEFERRED_WORK_ID.test(e['deferredWorkId'])) {
      errors.push(
        `${at}: \`deferredWorkId\` ${JSON.stringify(e['deferredWorkId'])} is not a story-qualified deferred-work id ` +
          '(`<story-key>-<ID>` such as `11b.8-RD6`, or `CR-…`) — a bare id is ambiguous',
      );
    }
    if (errors.every((m) => !m.startsWith(at))) exemptions.push(e as unknown as Exemption);
  });
  return { exemptions, errors };
}

// ─────────────────────────────────────────────────────────────────────────────
// The built server(s)
// ─────────────────────────────────────────────────────────────────────────────

interface Booted {
  readonly origin: string;
  readonly child: ChildProcess;
}

/**
 * A port the OS says is free NOW (bind 0, read it, close). ⚠ Replaces `4800 + random(600)`, which let `main` and `peer` draw the SAME
 * port about once in 600 runs: the second server died of EADDRINUSE while the readiness probe was answered by the first, and the
 * store-buttons state was then scanned against `main`'s environment (code review 2026-12-19). `main` is already listening when `peer`
 * asks, so the OS never hands `peer` its port.
 */
function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      const port = typeof address === 'object' && address !== null ? address.port : 0;
      probe.close(() => (port > 0 ? resolve(port) : reject(new Error('the OS gave no free port'))));
    });
  });
}

async function bootServer(outDir: string, env: Record<string, string>): Promise<Booted> {
  const port = await freePort();
  // ⚠ The app-store env is stripped from `main` (and set only on `peer`) whatever the parent shell carries.
  const base = { ...process.env };
  for (const k of ['APP_STORE_URL_ANDROID', 'APP_STORE_URL_IOS', 'APP_DISPLAY_NAME', 'PUBLIC_PARIWAR_ID']) delete base[k];
  const child = spawn('node', [join(outDir, 'server', 'entry.mjs')], {
    cwd: appRoot,
    env: { ...base, ...env, HOST: '127.0.0.1', PORT: String(port), NODE_ENV: 'production', EDGE_AUTH_SECRET: 'made-up-for-this-test-0123456789abcdef' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stderr = '';
  child.stderr?.on('data', (d: Buffer) => (stderr += d.toString()));
  child.stdout?.resume();
  // ⭐ The child's own exit is watched: a server that died (a port taken, a bad env) must ⛔ read as ready because ANOTHER process
  // answers on its port.
  const life: { exited: number | null } = { exited: null }; // a holder, ⛔ a `let`: TypeScript would narrow a closure-assigned `let` to `null`
  child.once('exit', (code) => (life.exited = code ?? -1));
  const origin = `http://127.0.0.1:${String(port)}`;
  let ready = false;
  for (let i = 0; i < 80 && !ready; i += 1) {
    if (life.exited !== null) throw new Error(`the built public server exited (${String(life.exited)}) before it came up at ${origin}: ${stderr.slice(0, 2000)}`);
    try {
      // `/404` is DB-independent by design — it answers 404 the moment the server listens.
      ready = (await fetch(`${origin}/404`)).status < 500;
    } catch {
      ready = false;
    }
    // ⭐ Back off on a 5xx too — a server that answers 500 while it boots would otherwise burn every try in a tight loop.
    if (!ready) await new Promise((r) => setTimeout(r, 250));
  }
  // ⛔ Fail LOUD — a server that never came up must ⛔ not read as N unrelated failures.
  if (ready && life.exited !== null) throw new Error(`the built public server exited (${String(life.exited)}) at ${origin}: ${stderr.slice(0, 2000)}`);
  if (!ready) {
    child.kill();
    throw new Error(`the built public server did not come up at ${origin}: ${stderr.slice(0, 2000)}`);
  }
  return { origin, child };
}

/**
 * Seed the run's Pariwar through `seed-db.ts` in a CHILD `tsx` process (it imports `@twt/domain`, which Playwright's loader
 * cannot load — see that file). Its last stdout line is the `SeedIds` JSON. ⛔ Fail LOUD with its output.
 */
function seedRunPariwar(pariwarId: string, url: string): SeedIds {
  // ⚠ `NODE_ENV` is reset: Astro's programmatic `build()` sets `process.env.NODE_ENV = 'production'` in THIS process, and a
  // child inheriting it makes `resolveConnectionString` (`pnpm seed:tc`) go to Secret Manager instead of `DATABASE_URL`.
  const env: NodeJS.ProcessEnv = { ...process.env, DATABASE_URL: url, NODE_ENV: 'test' };
  delete env['GOOGLE_APPLICATION_CREDENTIALS'];
  delete env['DRIZZLE_FORCE_SECRET_MANAGER'];
  const run = spawnSync('pnpm', ['exec', 'tsx', join(here, 'seed-db.ts'), pariwarId], { cwd: repoRoot, env, encoding: 'utf8' });
  // ⚠ `run.error` FIRST: a spawn that failed (no `pnpm`) leaves `stdout` / `stderr` null, and the real cause is only on `error`.
  if (run.error) throw new Error(`seed-db.ts could not start: ${run.error.message}`.slice(0, 4000));
  const last = (run.stdout ?? '').trim().split('\n').pop() ?? '';
  if (run.status !== 0) throw new Error(`seed-db.ts failed (exit ${String(run.status)}): ${run.stderr ?? ''}${run.stdout ?? ''}`.slice(0, 4000));
  const parsed = JSON.parse(last) as Partial<SeedIds>;
  if (typeof parsed.clauseId !== 'string' || typeof parsed.postId !== 'string') throw new Error(`seed-db.ts printed no seed ids: ${last}`);
  return { clauseId: parsed.clauseId, postId: parsed.postId };
}

// ─────────────────────────────────────────────────────────────────────────────
// The run
// ─────────────────────────────────────────────────────────────────────────────

const databaseUrl = process.env['DATABASE_URL'];
const runPariwarId = randomUUID();

let stub: StubApi | undefined;
let main: Booted | undefined;
let peer: Booted | undefined;
let outDir: string | undefined;

test.beforeAll(async () => {
  // ⛔ NOT a skip: a gate that skips when its database is missing is green with nothing scanned.
  if (databaseUrl === undefined || databaseUrl === '') {
    throw new Error('DATABASE_URL is required — the public pages read Postgres (`getDb()` throws without it), and the DB-backed routes are seeded.');
  }
  stub = await startStubApi(VIVRAN_FIXTURES);
  const cacheDir = join(appRoot, 'node_modules', '.cache');
  mkdirSync(cacheDir, { recursive: true });
  outDir = mkdtempSync(join(cacheDir, 'a11y-axe-'));
  const { build } = await import('astro');
  await build({ root: appRoot, outDir, logLevel: 'error' });
  const env = { PUBLIC_API_ORIGIN: stub.origin, PUBLIC_PARIWAR_ID: runPariwarId };
  main = await bootServer(outDir, env);
  peer = await bootServer(outDir, {
    ...env,
    // Synthetic store links on the hosts `peer-request-render.ts` accepts.
    APP_STORE_URL_ANDROID: 'https://play.google.com/store/apps/details?id=org.example.a11yscan',
    APP_STORE_URL_IOS: 'https://apps.apple.com/app/id0000000000',
    APP_DISPLAY_NAME: 'TWT',
  });
});

test.afterAll(async () => {
  main?.child.kill();
  peer?.child.kill();
  await stub?.close();
  if (outDir !== undefined) rmSync(outDir, { recursive: true, force: true });
});

interface Finding {
  readonly route: string;
  readonly state: string;
  readonly viewport: ViewportKey;
  readonly rule: string;
  readonly impact: string | null;
  readonly selector: string;
  readonly html: string;
  readonly summary: string;
  readonly exemptedBy: number | null;
}

function selectorOf(target: readonly (string | readonly string[])[]): string {
  return target.map((t) => (Array.isArray(t) ? t.join(' >>> ') : String(t))).join(' ');
}

test('a11y-axe — every rendered public route × state × viewport has no unexempted WCAG 2.1 A/AA violation', async ({ browser }, testInfo) => {
  test.setTimeout(30 * 60_000);
  const problems: string[] = [];
  const findings: Finding[] = [];
  const incomplete: Omit<Finding, 'exemptedBy'>[] = [];
  const scanned: { route: string; state: string; viewport: ViewportKey; url: string }[] = [];

  // ── 1. The route list is derived; the cases cover it in both directions ──
  problems.push(...coverageErrors(matrixRoutes(), CASES).map((m) => `coverage: ${m}`));

  // ── 2. The exemptions are well-formed ──
  const { exemptions, errors: exemptionErrors } = loadExemptions();
  problems.push(...exemptionErrors);
  const exemptionHits = exemptions.map(() => 0);

  const s = stub!;
  let seed: SeedIds | null = null;

  const scanOne = async (page: Page, c: ScanCase, viewport: ViewportKey, locale: LocaleVariant): Promise<void> => {
    const state = stateKey(c.state, locale);
    const label = `${c.route} · ${state} · ${viewport}`;
    s.state.directory = c.stub?.directory ?? { kind: 'rows', rows: [] };
    s.state.drive = c.stub?.drive ?? { kind: 'rows', rows: [] };
    s.state.memoriam = c.stub?.memoriam ?? { kind: 'rows', rows: [] };
    s.requests.length = 0;
    const origin = c.server === 'peer' ? peer!.origin : main!.origin;
    const path = typeof c.path === 'function' ? c.path(seed!) : c.path;
    const url = `${origin}${withLocale(path, locale)}`;
    try {
      const response = await page.goto(url, { waitUntil: 'load' });
      expect(response?.status(), 'HTTP status').toBe(c.status);
      if (c.consumes !== null) {
        expect(s.requests.some((r) => r.endpoint === c.consumes), `the page consumed the stub's ${c.consumes} endpoint`).toBe(true);
      }
      await expect(page.locator('html'), 'the document language').toHaveAttribute('lang', locale === 'hi' || c.route === '/peer-request' || c.route === '/invite' ? 'hi' : 'en');
      await c.reached(page);
    } catch (err) {
      problems.push(`[${label}] did not reach its state at ${url}: ${err instanceof Error ? err.message.split('\n').slice(0, 6).join(' ') : String(err)}`);
      return;
    }
    // Story 11b.8 (DL4 rule 2; WCAG 1.4.10 Reflow; deferred-work 11b-20 code review — "A 200-character unspaced nominee holder
    // name overflows the message-block table at phone width"): EVERY state — the long-names ones (200-character synthetic names,
    // one unspaced) included — must not scroll the PAGE sideways at 360. A data table wider than the screen scrolls inside its
    // own labelled, focusable container (WCAG 1.4.10's two-dimensional exception), ⛔ the page. axe does ⛔ not judge overflow, so
    // this is asserted here, beside the scan.
    if (viewport === '360') {
      const overflow = await page.evaluate(() => {
        const width = document.documentElement.scrollWidth;
        // The DEEPEST elements whose right edge passes the viewport — named so a red says where, ⛔ only that.
        const wide = Array.from(document.body.querySelectorAll('*'))
          .filter((el) => el.getBoundingClientRect().right > 361 && !Array.from(el.children).some((ch) => ch.getBoundingClientRect().right > 361))
          .slice(0, 4)
          .map((el) => `${el.tagName.toLowerCase()}${el.className ? `.${String(el.className).split(' ')[0]}` : ''}`);
        // The widest table's columns (header text + width) — a table is the usual cause on these pages.
        const table = Array.from(document.querySelectorAll('table')).sort((a, b) => b.scrollWidth - a.scrollWidth)[0];
        const columns = table
          ? Array.from(table.querySelectorAll('thead th')).map((th) => `${(th.textContent ?? '').trim().slice(0, 18)}=${Math.round(th.getBoundingClientRect().width)}`)
          : [];
        return { width, wide, columns };
      });
      if (overflow.width > 360) {
        problems.push(`[${label}] scrolls sideways at 360: document scrollWidth ${overflow.width} (widest: ${overflow.wide.join(', ')}; columns: ${overflow.columns.join(' | ')})`);
      }
    }
    // Story 11b.8 (Task 6 web audit, AC7 (b)) — exactly ONE `main` landmark per page. The shell draws `<main class="shell-main">`;
    // a page that drew its own `<main>` inside it gave a screen reader two "main" landmarks. axe's own rules for this are
    // best-practice, ⛔ WCAG-tagged, so the scan above does ⛔ not catch it — asserted here, on every route and state.
    const mains = await page.locator('main, [role="main"]').count();
    if (mains !== 1) problems.push(`[${label}] has ${String(mains)} main landmarks (expected exactly 1)`);
    const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    scanned.push({ route: c.route, state, viewport, url: withLocale(path, locale) });
    for (const v of results.violations) {
      for (const node of v.nodes) {
        const selector = selectorOf(node.target);
        const hit = exemptions.findIndex(
          (e) => e.rule === v.id && e.route === c.route && e.state === state && (e.viewport === 'both' || e.viewport === viewport) && e.selector === selector,
        );
        if (hit >= 0) exemptionHits[hit] = (exemptionHits[hit] ?? 0) + 1;
        findings.push({
          route: c.route,
          state,
          viewport,
          rule: v.id,
          impact: v.impact ?? null,
          selector,
          html: node.html,
          summary: node.failureSummary ?? v.help,
          exemptedBy: hit >= 0 ? hit : null,
        });
      }
    }
    for (const v of results.incomplete) {
      for (const node of v.nodes) {
        incomplete.push({ route: c.route, state, viewport, rule: v.id, impact: v.impact ?? null, selector: selectorOf(node.target), html: node.html, summary: node.failureSummary ?? v.help });
      }
    }
  };

  const checkStatusOnly = async (c: StatusOnlyCase): Promise<void> => {
    const url = `${main!.origin}${c.path}`;
    try {
      const res = await fetch(url, { redirect: 'manual' });
      await res.body?.cancel();
      expect(res.status, `${c.route} · ${c.state}: HTTP status`).toBe(c.status);
      if (c.location !== undefined) expect(res.headers.get('location'), `${c.route} · ${c.state}: Location`).toBe(c.location);
    } catch (err) {
      problems.push(`[${c.route} · ${c.state}] ${err instanceof Error ? err.message.split('\n').slice(0, 6).join(' ') : String(err)}`);
    }
  };

  const runPhase = async (phase: Phase): Promise<void> => {
    const scans = CASES.filter((c): c is ScanCase => c.kind === 'scan' && c.phase === phase);
    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({ ...vp.options, locale: 'en-IN' });
      const page = await context.newPage();
      // ⚠ The HTTP cache OFF: most pages send `public, max-age=60`, so a second case on the SAME URL (`/members` with a new
      // stub state) would be answered from the browser cache — the stub never consulted, the OLD state scanned under the
      // new name. (The `consumes` assertion caught exactly that on the first run.)
      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      for (const c of scans) for (const locale of c.locales) await scanOne(page, c, vp.key, locale);
      await context.close();
    }
    for (const c of CASES) if (c.kind === 'status-only' && c.phase === phase) await checkStatusOnly(c);
  };

  // ── 3. Empty DB states first, then the state-independent ones, then seed, then the populated DB states ──
  await runPhase('db-empty');
  await runPhase('any');
  seed = seedRunPariwar(runPariwarId, databaseUrl!);
  await runPhase('db-seeded');

  // ── 4. Every stub body passed its contract schema ──
  problems.push(...s.errors.map((m) => `stub: ${m}`));

  // ── 5. Violations not exempted, and STALE exemptions (computed over the whole run) ──
  const unexempted = findings.filter((f) => f.exemptedBy === null);
  for (const f of unexempted) problems.push(`[${f.route} · ${f.state} · ${f.viewport}] axe ${f.rule} (${f.impact ?? 'n/a'}) at \`${f.selector}\`: ${f.summary.replace(/\s+/g, ' ')}`);
  exemptions.forEach((e, i) => {
    if ((exemptionHits[i] ?? 0) === 0) {
      problems.push(`axe-exemptions.json[${String(i)}] is STALE — it matched no violation this run (${e.rule} · ${e.route} · ${e.state} · ${e.viewport} · ${e.selector}); remove it`);
    }
  });

  // ── 6. The report (git-ignored; uploaded by the CI job) ──
  mkdirSync(REPORT_DIR, { recursive: true });
  const reportPath = join(REPORT_DIR, 'axe-report.json');
  writeFileSync(
    reportPath,
    `${JSON.stringify(
      {
        tags: AXE_TAGS,
        pariwarId: runPariwarId,
        scans: scanned.length,
        scanned,
        violations: findings,
        exemptions: exemptions.map((e, i) => ({ ...e, hits: exemptionHits[i] ?? 0 })),
        incomplete,
        problems,
      },
      null,
      2,
    )}\n`,
  );
  await testInfo.attach('axe-report.json', { path: reportPath, contentType: 'application/json' });

  expect(scanned.length, 'non-vacuity: scans ran').toBeGreaterThan(0);
  expect(problems, `${String(problems.length)} problem(s) — the report is ${reportPath}`).toEqual([]);
});
