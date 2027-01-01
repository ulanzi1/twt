// Story 11b.8 (Task 5.3; AC5, AC6; DL4, DL6) — THE REAL DATA TEST HARNESS: the BUILT public site, in a throttled Chromium, over
// the seeded world the launcher (`apps/api/tests/real-data-test/real-data-world.test.ts`) serves.
//
// Run (⛔ not per-PR CI): start the launcher for a posture, then
//   REAL_DATA_POSTURE=i DATABASE_URL=<the same throwaway database> pnpm --filter @twt/public test:real-data
// It reads `manifest-<posture>.json`, builds `apps/public` once (Astro's programmatic `build()` into `node_modules/.cache`, the
// `family-memorial-render.spec.ts` recipe), boots the built server with `PUBLIC_PARIWAR_ID` = the seeded Pariwar and
// `PUBLIC_API_ORIGIN` = the launcher's API, measures, writes the records + a results JSON beside the manifest, and finally
// writes the launcher's DONE-FILE so it closes (`REAL_DATA_KEEP_API=1` suppresses that, for a harness-only re-run).
//
// ⭐ DL4 — the measurement profile, an EMULATED STAND-IN on a developer machine, ⛔ not the canonical validation device:
//   Lighthouse's mobile DevTools-throttling preset over CDP — HTTP RTT 562.5 ms, down 1,474.56 Kbps, up 675 Kbps (CDP takes
//   BYTES/s: Kbps × 1024 / 8), CPU 4×; viewports 360×800 DPR 2 (mobile, touch) and 1280×800 DPR 1 under the same throttle;
//   a NEW CONTEXT per run (cold cache); 5 runs per page; the MEDIAN. ⚠ The throttle covers the browser ↔ SSR hop only — the
//   SSR → API hop is local and unthrottled, and names decrypt on the in-process fake KMS.
// ⭐ The pass rule (per page × viewport × posture):
//   1. TIME TO LIST — navigation start → the page's LAST record row present AND a frame painted after it (a STRUCTURAL
//      selector — ⛔ no test ids: `apps/public/src` carries none and this harness adds none) — median ≤ 4,000 ms; 2,500–4,000
//      AMBER (recorded, ⛔ a fail). LCP, long tasks and transfer bytes are RECORDED, ⛔ budgeted.
//   2. No horizontal page scroll at 360 (`scrollWidth <= 360`) — the 200-character names included.
//   3. EVERY RECORD REACHABLE — walking every page's `rel="next"` link yields EXACTLY the manifest's expected sequence (row
//      identity on `/sahyog` = the drive link's token; on Vivran = the position in the ruled order, its name compared).
// ⭐ Records: `buildRecord` / `recordEvidence` (`@twt/measured-validation`, deep-imported — its index loads `@twt/domain`) as DL4
//   fills them; the record's own `pass` is `p95 < budgetMs` (≈ the slowest of 5, strict) and is ⛔ DL4's verdict, which is
//   computed separately and written beside each record in the results JSON.
// ⭐ AC6 — S1–S6 run for REACHABILITY (the behavioural half is Row 73 (c), people); S4 (DL6 (d)) and S5's in-page back link
//   (DL6 (e)) are recorded AS OBSERVED.
// ⛔ A breach is recorded as it came out — COLLECTED (`breach()`), so the run keeps measuring every page, and the LAST test
//   fails with the whole list (a mid-run failure in serial mode would skip every later measurement); ⛔ never re-run until green.

import { execSync, spawn, type ChildProcess } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { cpus, loadavg } from 'node:os';
import { fileURLToPath } from 'node:url';

import { expect, test, type Browser, type BrowserContextOptions, type Page } from '@playwright/test';
import { buildRecord, recordEvidence, type BenchmarkRecord } from '@twt/measured-validation/src/evidence.ts';
import { gitCommit } from '@twt/measured-validation/src/provenance.ts';

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, '..', '..');
const repoRoot = join(appRoot, '..', '..');
// ⚠ EXACTLY `i` or `ii` (unset = `i`): a typo used to run posture (i) and record it as valid (code review 2026-12-19).
const POSTURE_RAW = process.env['REAL_DATA_POSTURE'] ?? 'i';
if (POSTURE_RAW !== 'i' && POSTURE_RAW !== 'ii') throw new Error(`REAL_DATA_POSTURE must be exactly "i" or "ii", got ${JSON.stringify(POSTURE_RAW)}`);
const POSTURE = POSTURE_RAW === 'ii' ? 'ii' : 'i';
const MANIFEST_DIR = join(repoRoot, '_bmad-output', 'research', 'epic-11b-validation-gates-evidence', 'real-data');
/** Where records + results go — the evidence folder, unless a dry run points elsewhere. */
const OUT_DIR = process.env['REAL_DATA_OUT'] ?? MANIFEST_DIR;
const RUNS = Number(process.env['REAL_DATA_RUNS'] ?? 5);
if (!Number.isInteger(RUNS) || RUNS < 1) throw new Error(`REAL_DATA_RUNS must be a whole number >= 1, got ${JSON.stringify(process.env['REAL_DATA_RUNS'])}`);

/** DL4's profile — versioned evidence; every record names it. */
const PROFILE = {
  name: 'lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)',
  source: 'Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)',
  latencyMs: 562.5,
  downloadKbps: 1474.56,
  uploadKbps: 675,
  downloadBytesPerSec: (1474.56 * 1024) / 8,
  uploadBytesPerSec: (675 * 1024) / 8,
  cpuSlowdownRate: 4,
  cache: 'cold (a new browser context per run)',
  runsPerPage: RUNS,
  statistic: 'median of the runs',
  network: 'Network.emulateNetworkConditions (CDP)',
  cpu: 'Emulation.setCPUThrottlingRate (CDP)',
  scope: 'browser <-> SSR hop only; SSR -> API is local and unthrottled',
} as const;

/**
 * ⚠ What was BUILT: `HEAD` plus any UNCOMMITTED change under the measured sources (a story branch is worked by several
 * sessions; a FIX-HERE edit may be on disk, uncommitted). Recorded on every record, so a number is never attributed to a
 * commit it was ⛔ not measured on.
 */
function treeState(): { dirtyPaths: string[]; diffSha256: string | null } {
  try {
    const paths = ['apps/public/src', 'apps/api/src', 'packages'];
    const status = execSync(`git status --porcelain -- ${paths.join(' ')}`, { cwd: repoRoot, encoding: 'utf-8' });
    const diff = execSync(`git diff HEAD -- ${paths.join(' ')}`, { cwd: repoRoot, encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024 });
    const dirtyPaths = status.split('\n').filter((l) => l.trim() !== '');
    return { dirtyPaths, diffSha256: dirtyPaths.length === 0 ? null : createHash('sha256').update(diff).digest('hex') };
  } catch {
    return { dirtyPaths: ['<git unavailable>'], diffSha256: null };
  }
}
let TREE = treeState();
/** `HEAD` at the moment the public server was BUILT — ⛔ at the end of the run (a commit can land mid-run). */
let BUILT_FROM = gitCommit();

const BUDGET_MS = 4000;
const AMBER_FROM_MS = 2500;

type ViewportKey = '360' | '1280';
const VIEWPORTS: readonly { key: ViewportKey; width: number; options: BrowserContextOptions }[] = [
  { key: '360', width: 360, options: { viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
  { key: '1280', width: 1280, options: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } },
];

/** ⭐ STRUCTURAL selectors over shipped markup — ⛔ no test ids. */
const SAHYOG_ROW = 'table.sahyog__table > tbody > tr';
const VIVRAN_ROW = 'section[aria-labelledby="sv-contributors-heading"] > ul > li';
const NEXT_LINK = 'a[rel="next"]';
const SECTION_OF: Record<string, string> = { live: 'sahyog-live-title', closed: 'sahyog-active-title', verified: 'sahyog-archive-title' };

interface DriveRow {
  readonly token: string;
  readonly status: 'live' | 'closed' | 'settled';
  readonly district: string;
  readonly closedDayIst: string | null;
  readonly canonicalIdentifier: string;
  readonly deceasedName: string;
  readonly nomineeName: string;
}
interface Manifest {
  readonly posture: 'i' | 'ii';
  readonly runId: string;
  readonly pariwarId: string;
  readonly apiOrigin: string;
  readonly dbVersion: string | null;
  readonly boot: Record<string, unknown>;
  readonly counts: Record<string, number>;
  readonly expected: {
    readonly sahyog: { readonly pageSize: number; readonly tokens: string[] };
    readonly sections: Record<string, 'live' | 'closed' | 'verified'>;
    readonly filters: { readonly key: string; readonly query: Record<string, string>; readonly tokens: string[] }[];
    readonly vivran: { readonly token: string; readonly pageSize: number; readonly contributors: (string | null)[] };
  };
  readonly scenarios: {
    readonly s1: { readonly deceasedName: string; readonly drives: DriveRow[] };
    readonly s2: { readonly deceasedName: string; readonly district: string; readonly drives: DriveRow[] };
    readonly s3: { readonly drive: DriveRow; readonly findBy: Record<string, string> };
    readonly s4: { readonly token: string; readonly duplicates: { name: string; positions: number[] }[] };
    readonly s5: { readonly drive: DriveRow; readonly listQuery: Record<string, string> };
    readonly s6: { readonly live: string; readonly closed: string; readonly verified: string };
  };
  readonly doneFile: string;
}

/** One list the harness walks and times: its first URL, the expected identities, and how a page's rows are read. */
interface ListSpec {
  readonly key: string;
  readonly kind: 'sahyog' | 'vivran';
  readonly firstUrl: string;
  readonly expected: readonly (string | null)[];
  readonly pageSize: number;
}

interface WalkedPage {
  readonly url: string;
  readonly status: number;
  readonly rows: { id: string; section: string | null; text: string }[];
}

interface Sample {
  readonly status: number;
  readonly ttlMs: number | null;
  readonly ttlDomMs: number | null;
  readonly lcpMs: number | null;
  readonly longTaskTotalMs: number;
  readonly longTaskCount: number;
  readonly transferBytes: number;
  readonly rowCount: number;
  readonly lastRowId: string | null;
  readonly scrollWidth: number;
}

interface PageResult {
  readonly list: string;
  readonly pageNo: number;
  readonly url: string;
  readonly viewport: ViewportKey;
  readonly expectedRows: number;
  readonly samples: Sample[];
  readonly medianMs: number | null;
  readonly verdict: {
    readonly rule1: 'GREEN' | 'AMBER' | 'RED';
    readonly rule2: boolean | null;
    readonly rule3: boolean;
    readonly overall: 'GREEN' | 'AMBER' | 'RED';
    readonly reasons: string[];
  };
  readonly lcpMedianMs: number | null;
  readonly longTaskTotalMedianMs: number;
  readonly transferBytesMedian: number;
  readonly scrollWidthMax: number;
  /** ⚠ The machine's 1-minute load average before / after this page's runs — other work on a shared developer machine. */
  readonly loadAvg1m: { readonly before: number; readonly after: number; readonly cpus: number };
  /** The SSR → API request for this page, timed directly (unthrottled, 3 samples) — attribution, ⛔ a rule. */
  readonly apiDirect: { readonly url: string; readonly statuses: number[]; readonly medianMs: number };
  readonly record: BenchmarkRecord;
}

const median = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)]!;
};
const nearestRank = (xs: readonly number[], p: number): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]!;
};
const qs = (q: Record<string, string>): string => {
  const s = new URLSearchParams(q).toString();
  return s === '' ? '' : `?${s}`;
};
/** The DOM order of one `/sahyog` page: the API page re-split into Live / Closed / Verified (the sections partition each page). */
function domOrder(tokens: readonly string[], sections: Manifest['expected']['sections']): string[] {
  return (['live', 'closed', 'verified'] as const).flatMap((s) => tokens.filter((t) => sections[t] === s));
}

/**
 * The API request the page's SSR makes for this URL — timed DIRECTLY (unthrottled, from this process) so a slow page can
 * be attributed: the browser ↔ SSR hop (throttled) or the SSR → API hop (local). The page's own mapping is mirrored:
 * `/sahyog` forwards `page` + `limit` (25) + the filters, the dates widened to IST day bounds; Vivran forwards `page`.
 */
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
function apiUrlFor(kind: ListSpec['kind'], pageUrl: string): string {
  const u = new URL(pageUrl, 'http://x');
  const page = u.searchParams.get('page') ?? '1';
  if (kind === 'vivran') {
    const token = u.pathname.replace(/^\/sahyog-vivran\//, '');
    return `${manifest.apiOrigin}/api/v1/p/${manifest.pariwarId}/public-pages/sahyog-vivran/${token}?page=${page}`;
  }
  const q = new URLSearchParams({ page, limit: '25' });
  for (const k of ['district', 'poolCode']) {
    const v = u.searchParams.get(k);
    if (v) q.set(k, v);
  }
  const from = u.searchParams.get('closedFrom');
  const to = u.searchParams.get('closedTo');
  if (from) q.set('closedFrom', new Date(new Date(`${from}T00:00:00.000Z`).getTime() - IST_OFFSET_MS).toISOString());
  if (to) q.set('closedTo', new Date(new Date(`${to}T23:59:59.999Z`).getTime() - IST_OFFSET_MS).toISOString());
  return `${manifest.apiOrigin}/api/v1/p/${manifest.pariwarId}/public-pages/sahyog-drive?${q.toString()}`;
}
async function timeApi(url: string, n = 3): Promise<{ statuses: number[]; medianMs: number }> {
  const statuses: number[] = [];
  const ms: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const t0 = performance.now();
    const r = await fetch(url).catch(() => null);
    if (r !== null) await r.arrayBuffer();
    ms.push(performance.now() - t0);
    statuses.push(r?.status ?? 0);
  }
  return { statuses, medianMs: Number(median(ms).toFixed(1)) };
}

let manifest: Manifest;
let origin: string;
let child: ChildProcess | undefined;
let outDir: string | undefined;
let lists: ListSpec[] = [];
const walks = new Map<string, Map<ViewportKey, { pages: WalkedPage[]; rule3: boolean; problems: string[] }>>();
const results: PageResult[] = [];

/** Every page of a list, its URL, its expected row count and its expected LAST row (DOM order). */
function pagesOf(list: ListSpec): { url: string; expectedRows: number; lastId: string | null }[] {
  const n = Math.max(1, Math.ceil(list.expected.length / list.pageSize));
  return Array.from({ length: n }, (_, i) => {
    const u = new URL(list.firstUrl, 'http://x');
    if (i > 0) u.searchParams.set('page', String(i + 1));
    const slice = list.expected.slice(i * list.pageSize, (i + 1) * list.pageSize);
    const dom = list.kind === 'sahyog' ? domOrder(slice as string[], manifest.expected.sections) : slice;
    const last = dom.at(-1);
    // ⚠ An unnamed contributor's row reads as the placeholder, ⛔ a name: the last-row check is then skipped (null).
    return { url: u.pathname + u.search, expectedRows: slice.length, lastId: last === undefined ? null : last };
  });
}
const scenarios: Record<string, unknown> = {};
/** Every rule / scenario that did ⛔ not hold — collected, written to the results, and failed on by the LAST test. */
const breaches: string[] = [];
function breach(label: string, ok: boolean, detail = ''): void {
  if (!ok) breaches.push(detail === '' ? label : `${label} — ${detail}`);
}
const startedAt = Date.now();

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  test.setTimeout(15 * 60_000);
  const manifestPath = join(MANIFEST_DIR, `manifest-${POSTURE}.json`);
  if (!existsSync(manifestPath)) throw new Error(`no manifest at ${manifestPath} — start the Real Data world launcher first`);
  manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as Manifest;
  // ⛔ A stale manifest (its API gone) must fail LOUD, ⛔ read as every page timing out.
  const probe = await fetch(`${manifest.apiOrigin}/api/v1/p/${manifest.pariwarId}/public-pages/sahyog-drive`).catch(() => null);
  if (probe === null || probe.status !== 200) throw new Error(`the launcher's API at ${manifest.apiOrigin} is not serving (manifest ${manifest.runId})`);
  if (!process.env['DATABASE_URL']) throw new Error('DATABASE_URL must be set (the built server reads the Pariwar passport from it)');
  mkdirSync(OUT_DIR, { recursive: true });

  const cacheDir = join(appRoot, 'node_modules', '.cache');
  mkdirSync(cacheDir, { recursive: true });
  outDir = mkdtempSync(join(cacheDir, `real-data-${POSTURE}-`));
  // ⭐ Provenance captured AT BUILD TIME: the commit and any uncommitted source diff the server is built from.
  BUILT_FROM = gitCommit();
  TREE = treeState();
  const { build } = await import('astro');
  await build({ root: appRoot, outDir, logLevel: 'error' });

  const port = 4800 + Math.floor(Math.random() * 400);
  child = spawn('node', [join(outDir, 'server', 'entry.mjs')], {
    cwd: appRoot,
    env: {
      ...process.env,
      PUBLIC_API_ORIGIN: manifest.apiOrigin,
      PUBLIC_PARIWAR_ID: manifest.pariwarId,
      HOST: '127.0.0.1',
      PORT: String(port),
      NODE_ENV: 'production',
      EDGE_AUTH_SECRET: 'made-up-for-this-test-0123456789abcdef',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stderr = '';
  child.stderr?.on('data', (d: Buffer) => (stderr += d.toString()));
  origin = `http://127.0.0.1:${String(port)}`;
  let ready = false;
  for (let i = 0; i < 80 && !ready; i += 1) {
    try {
      ready = (await fetch(`${origin}/sahyog`)).status === 200;
    } catch {
      ready = false;
    }
    if (!ready) await new Promise((r) => setTimeout(r, 250));
  }
  if (!ready) throw new Error(`the built server did not come up at ${origin}: ${stderr.slice(0, 2000)}`);

  const e = manifest.expected;
  lists = [
    { key: '/sahyog', kind: 'sahyog', firstUrl: '/sahyog', expected: e.sahyog.tokens, pageSize: e.sahyog.pageSize },
    ...e.filters.map((f): ListSpec => ({ key: `/sahyog?${f.key}`, kind: 'sahyog', firstUrl: `/sahyog${qs(f.query)}`, expected: f.tokens, pageSize: e.sahyog.pageSize })),
    { key: `/sahyog-vivran/${e.vivran.token}`, kind: 'vivran', firstUrl: `/sahyog-vivran/${e.vivran.token}`, expected: e.vivran.contributors, pageSize: e.vivran.pageSize },
  ];
});

test.afterAll(async () => {
  const resultsPath = join(OUT_DIR, `results-${POSTURE}.json`);
  writeFileSync(
    resultsPath,
    JSON.stringify(
      {
        story: '11b.8',
        kind: 'real-data-test-results',
        posture: POSTURE,
        manifestRunId: manifest?.runId ?? null,
        pariwarId: manifest?.pariwarId ?? null,
        gitCommit: gitCommit(),
        builtFromCommit: BUILT_FROM,
        tree: TREE,
        recordedAt: new Date().toISOString(),
        durationMs: Date.now() - startedAt,
        profile: PROFILE,
        boot: manifest?.boot ?? null,
        budgetMs: BUDGET_MS,
        amberFromMs: AMBER_FROM_MS,
        rule3: Object.fromEntries(
          [...walks.entries()].map(([k, v]) => [k, Object.fromEntries([...v.entries()].map(([vp, w]) => [vp, { pages: w.pages.length, rows: w.pages.reduce((n, p) => n + p.rows.length, 0), rule3: w.rule3, problems: w.problems }]))]),
        ),
        pages: results.map(({ record, ...rest }) => ({ ...rest, recordMetric: record.metric, recordPass: record.pass })),
        scenarios,
        breaches,
      },
      null,
      2,
    ) + '\n',
    'utf-8',
  );
  child?.kill();
  if (outDir) rmSync(outDir, { recursive: true, force: true });
  if (manifest && process.env['REAL_DATA_KEEP_API'] !== '1') writeFileSync(manifest.doneFile, `${new Date().toISOString()} ${manifest.runId}\n`, 'utf-8');
});

/** Read one page's record rows: `/sahyog` → the drive token + its section; Vivran → the row's text. */
async function readRows(page: Page, kind: ListSpec['kind']): Promise<WalkedPage['rows']> {
  return page.evaluate(
    ({ kind, sahyogRow, vivranRow }) => {
      if (kind === 'sahyog') {
        return Array.from(document.querySelectorAll(sahyogRow)).map((tr) => {
          const href = tr.querySelector('a[href^="/sahyog-vivran/"]')?.getAttribute('href') ?? '';
          const token = decodeURIComponent(href.replace(/^\/sahyog-vivran\//, '').replace(/\?.*$/, ''));
          const section = tr.closest('section')?.getAttribute('aria-labelledby') ?? null;
          return { id: token, section, text: (tr.textContent ?? '').replace(/\s+/g, ' ').trim() };
        });
      }
      return Array.from(document.querySelectorAll(vivranRow)).map((li) => {
        const text = (li.textContent ?? '').replace(/\s+/g, ' ').trim();
        return { id: text, section: null, text: li.innerHTML };
      });
    },
    { kind, sahyogRow: SAHYOG_ROW, vivranRow: VIVRAN_ROW },
  );
}

/** Rule 3 — walk every `rel="next"` link from the first page, collecting the record identities. */
async function walk(browser: Browser, vp: (typeof VIEWPORTS)[number], list: ListSpec): Promise<{ pages: WalkedPage[]; rule3: boolean; problems: string[] }> {
  const context = await browser.newContext(vp.options);
  const page = await context.newPage();
  const pages: WalkedPage[] = [];
  const problems: string[] = [];
  try {
    let url: string | null = list.firstUrl;
    for (let i = 0; url !== null && i < 220; i += 1) {
      const res = await page.goto(`${origin}${url}`, { waitUntil: 'load', timeout: 60_000 });
      const rows = await readRows(page, list.kind);
      pages.push({ url, status: res?.status() ?? 0, rows });
      // ⚠ Read straight off the LOADED document — ⛔ a locator wait, whose timeout under load once read as "no next page"
      // and cut a walk short.
      url = await page.evaluate((sel) => document.querySelector(sel)?.getAttribute('href') ?? null, NEXT_LINK);
    }
  } finally {
    await context.close();
  }
  // Compare against the expected sequence.
  let unnamedLabel: string | null = null;
  if (list.kind === 'sahyog') {
    for (const [i, p] of pages.entries()) {
      if (p.status !== 200) problems.push(`page ${String(i + 1)} answered ${String(p.status)}`);
      const exp = domOrder(list.expected.slice(i * list.pageSize, (i + 1) * list.pageSize) as string[], manifest.expected.sections);
      const got = p.rows.map((r) => r.id);
      if (JSON.stringify(exp) !== JSON.stringify(got)) problems.push(`page ${String(i + 1)}: expected ${String(exp.length)} rows [${exp.slice(0, 3).join(',')}…] got ${String(got.length)} [${got.slice(0, 3).join(',')}…]`);
      for (const r of p.rows) {
        const want = SECTION_OF[manifest.expected.sections[r.id] ?? ''];
        if (want !== r.section) problems.push(`row ${r.id} sits in section ${String(r.section)}, expected ${String(want)}`);
      }
    }
    const all = pages.flatMap((p) => p.rows.map((r) => r.id));
    const seen = new Set<string>();
    for (const id of all) {
      if (seen.has(id)) problems.push(`row ${id} REPEATED at a page seam`);
      seen.add(id);
    }
    for (const id of list.expected) if (id !== null && !seen.has(id)) problems.push(`row ${id} LOST`);
  } else {
    const got = pages.flatMap((p) => p.rows);
    if (got.length !== list.expected.length) problems.push(`expected ${String(list.expected.length)} contributor rows, walked ${String(got.length)}`);
    for (const [i, want] of list.expected.entries()) {
      const row = got[i];
      if (row === undefined) break;
      if (want === null) {
        unnamedLabel ??= row.id;
        if (row.id !== unnamedLabel) problems.push(`position ${String(i)}: expected the unnamed placeholder (${unnamedLabel}), got ${row.id}`);
        if (list.expected.includes(row.id)) problems.push(`position ${String(i)}: the placeholder reads as a NAME (${row.id})`);
      } else if (row.id !== want) {
        problems.push(`position ${String(i)}: expected ${want}, got ${row.id}`);
      }
    }
    for (const [i, p] of pages.entries()) if (p.status !== 200) problems.push(`page ${String(i + 1)} answered ${String(p.status)}`);
  }
  return { pages, rule3: problems.length === 0, problems };
}

/** One cold, throttled run of one page. */
async function measureOnce(browser: Browser, vp: (typeof VIEWPORTS)[number], url: string, kind: ListSpec['kind'], expectedRows: number): Promise<Sample> {
  const context = await browser.newContext(vp.options);
  await context.addInitScript(
    ({ selector, count }) => {
      const st = { ttl: null as number | null, ttlDom: null as number | null, lcp: null as number | null, longTasks: [] as number[] };
      (window as unknown as { __rd: typeof st }).__rd = st;
      const check = (): void => {
        if (st.ttlDom !== null) return;
        if (document.querySelectorAll(selector).length >= count) {
          st.ttlDom = performance.now();
          mo.disconnect();
          // ⭐ "Rendered": the first animation frame AFTER the last row is in the DOM.
          requestAnimationFrame(() => {
            st.ttl = performance.now();
          });
        }
      };
      const mo = new MutationObserver(check);
      mo.observe(document, { childList: true, subtree: true });
      document.addEventListener('DOMContentLoaded', check);
      try {
        new PerformanceObserver((l) => {
          for (const e of l.getEntries()) st.lcp = e.startTime;
        }).observe({ type: 'largest-contentful-paint', buffered: true });
      } catch {
        // LCP unsupported — recorded as null.
      }
      try {
        new PerformanceObserver((l) => {
          for (const e of l.getEntries()) st.longTasks.push(e.duration);
        }).observe({ type: 'longtask', buffered: true });
      } catch {
        // long tasks unsupported — recorded as 0.
      }
    },
    { selector: kind === 'sahyog' ? SAHYOG_ROW : VIVRAN_ROW, count: expectedRows },
  );
  const page = await context.newPage();
  try {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: PROFILE.latencyMs,
      downloadThroughput: PROFILE.downloadBytesPerSec,
      uploadThroughput: PROFILE.uploadBytesPerSec,
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: PROFILE.cpuSlowdownRate });
    const res = await page.goto(`${origin}${url}`, { waitUntil: 'load', timeout: 120_000 });
    const status = res?.status() ?? 0;
    await page
      .waitForFunction(() => (window as unknown as { __rd: { ttl: number | null } }).__rd.ttl !== null, undefined, { timeout: 60_000 })
      .catch(() => undefined);
    await page.waitForTimeout(250);
    const m = await page.evaluate(
      ({ kind, sahyogRow, vivranRow }) => {
        const st = (window as unknown as { __rd: { ttl: number | null; ttlDom: number | null; lcp: number | null; longTasks: number[] } }).__rd;
        const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
        const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
        const rows = Array.from(document.querySelectorAll(kind === 'sahyog' ? sahyogRow : vivranRow));
        const last = rows.at(-1);
        const lastRowId =
          last === undefined
            ? null
            : kind === 'sahyog'
              ? decodeURIComponent((last.querySelector('a[href^="/sahyog-vivran/"]')?.getAttribute('href') ?? '').replace(/^\/sahyog-vivran\//, '').replace(/\?.*$/, ''))
              : (last.textContent ?? '').replace(/\s+/g, ' ').trim();
        return {
          ttl: st.ttl,
          ttlDom: st.ttlDom,
          lcp: st.lcp,
          longTaskTotal: st.longTasks.reduce((a, b) => a + b, 0),
          longTaskCount: st.longTasks.length,
          transfer: (nav?.transferSize ?? 0) + resources.reduce((a, r) => a + (r.transferSize ?? 0), 0),
          rowCount: rows.length,
          lastRowId,
          scrollWidth: document.documentElement.scrollWidth,
        };
      },
      { kind, sahyogRow: SAHYOG_ROW, vivranRow: VIVRAN_ROW },
    );
    return {
      status,
      ttlMs: m.ttl,
      ttlDomMs: m.ttlDom,
      lcpMs: m.lcp,
      longTaskTotalMs: m.longTaskTotal,
      longTaskCount: m.longTaskCount,
      transferBytes: m.transfer,
      rowCount: m.rowCount,
      lastRowId: m.lastRowId,
      scrollWidth: m.scrollWidth,
    };
  } finally {
    await context.close();
  }
}

test('rule 3 — every record reachable through the surface\'s own paging (both viewports)', async ({ browser }) => {
  test.setTimeout(30 * 60_000);
  for (const list of lists) {
    const byVp = new Map<ViewportKey, { pages: WalkedPage[]; rule3: boolean; problems: string[] }>();
    for (const vp of VIEWPORTS) {
      const w = await walk(browser, vp, list);
      byVp.set(vp.key, w);
      breach(`rule 3 — ${list.key} @${vp.key}`, w.problems.length === 0, w.problems.slice(0, 5).join('; '));
    }
    walks.set(list.key, byVp);
  }
});

test('AC6 — S1–S6 reachability (S4 and S5\'s in-page back link recorded as observed)', async ({ browser }) => {
  test.setTimeout(20 * 60_000);
  const s = manifest.scenarios;
  const unfiltered = walks.get('/sahyog')?.get('360');
  const rowOf = (token: string) => unfiltered?.pages.flatMap((p) => p.rows).find((r) => r.id === token) ?? null;
  const context = await browser.newContext(VIEWPORTS[0]!.options);
  const page = await context.newPage();
  const tokensAt = async (q: Record<string, string>): Promise<{ status: number; rows: WalkedPage['rows'] }> => {
    const res = await page.goto(`${origin}/sahyog${qs(q)}`, { waitUntil: 'load' });
    return { status: res?.status() ?? 0, rows: await readRows(page, 'sahyog') };
  };
  try {
    // S1 — same full name, different districts: both reachable; the district filter separates them.
    const [a, b] = s.s1.drives as [DriveRow, DriveRow];
    const s1A = await tokensAt({ district: a.district });
    const s1B = await tokensAt({ district: b.district });
    const s1 = {
      bothReachableUnfiltered: rowOf(a.token) !== null && rowOf(b.token) !== null,
      rowText: [rowOf(a.token)?.text ?? null, rowOf(b.token)?.text ?? null],
      deceasedNameShown: [rowOf(a.token)?.text.includes(s.s1.deceasedName) ?? false, rowOf(b.token)?.text.includes(s.s1.deceasedName) ?? false],
      districtFilterSeparates:
        s1A.rows.some((r) => r.id === a.token) && !s1A.rows.some((r) => r.id === b.token) && s1B.rows.some((r) => r.id === b.token) && !s1B.rows.some((r) => r.id === a.token),
    };
    breach('S1 both rows reachable', s1.bothReachableUnfiltered);
    breach('S1 the district filter separates them', s1.districtFilterSeparates);
    scenarios['S1'] = s1;

    // S2 — same name, same district: the district shows both; the pool code and the closed date each separate them.
    const [c, d] = s.s2.drives as [DriveRow, DriveRow];
    const both = await tokensAt({ district: s.s2.district });
    const byCodeC = await tokensAt({ poolCode: c.canonicalIdentifier });
    const byCodeD = await tokensAt({ poolCode: d.canonicalIdentifier });
    const byDayC = await tokensAt({ closedFrom: c.closedDayIst!, closedTo: c.closedDayIst! });
    const byDayD = await tokensAt({ closedFrom: d.closedDayIst!, closedTo: d.closedDayIst! });
    const only = (rows: WalkedPage['rows'], yes: string, no: string) => rows.some((r) => r.id === yes) && !rows.some((r) => r.id === no);
    const s2 = {
      sameDistrictShowsBoth: both.rows.some((r) => r.id === c.token) && both.rows.some((r) => r.id === d.token),
      poolCodeSeparates: only(byCodeC.rows, c.token, d.token) && only(byCodeD.rows, d.token, c.token),
      closedDateSeparates: only(byDayC.rows, c.token, d.token) && only(byDayD.rows, d.token, c.token),
      rowText: [rowOf(c.token)?.text ?? null, rowOf(d.token)?.text ?? null],
    };
    breach('S2 the district shows both', s2.sameDistrictShowsBoth);
    breach('S2 the pool code separates them', s2.poolCodeSeparates);
    breach('S2 the closed date separates them', s2.closedDateSeparates);
    scenarios['S2'] = s2;

    // S3 — find a drive by district + closed date (+ the nominee name on the row); in posture (i) the deceased name is absent.
    const found = await tokensAt(s.s3.findBy);
    const row3 = found.rows.find((r) => r.id === s.s3.drive.token) ?? null;
    const s3 = {
      status: found.status,
      reachable: row3 !== null,
      rowsOnFilteredPage: found.rows.length,
      nomineeNameShown: row3?.text.includes(s.s3.drive.nomineeName) ?? false,
      deceasedNameShown: row3?.text.includes(s.s3.drive.deceasedName) ?? false,
      rowText: row3?.text ?? null,
    };
    breach('S3 the drive is found by district + closed date', s3.reachable);
    scenarios['S3'] = s3;

    // S4 — two contributors share a full name: both rows present; is anything in the DOM telling them apart? (DL6 (d))
    const vivranWalk = walks.get(`/sahyog-vivran/${s.s4.token}`)?.get('360');
    const flat = vivranWalk?.pages.flatMap((p, pi) => p.rows.map((r, ri) => ({ ...r, page: pi + 1, indexOnPage: ri }))) ?? [];
    const s4 = s.s4.duplicates.map((dup) => {
      const rows = dup.positions.map((pos) => flat[pos] ?? null);
      return {
        name: dup.name,
        positions: dup.positions,
        pages: rows.map((r) => r?.page ?? null),
        bothPresent: rows.every((r) => r !== null && r.id === dup.name),
        rowMarkupIdentical: rows[0] !== null && rows[1] !== null && rows[0]!.text === rows[1]!.text,
      };
    });
    const s4Indistinguishable = s4.every((x) => x.bothPresent && x.rowMarkupIdentical);
    breach('S4 both same-named rows reachable', s4.every((x) => x.bothPresent));
    scenarios['S4'] = {
      pairs: s4,
      observed: s4Indistinguishable
        ? 'the two same-named contributor rows carry identical markup (a name and nothing else) — they cannot be told apart from the page (DL6 (d))'
        : 'the same-named rows differ in markup',
      dl6d: s4Indistinguishable ? 'OBSERVED — per DL6 (d): RUN — FAILED (behavioural criterion 1, "Identify the correct record"); remedy is a disclosure change, ROUTED (Panel)' : 'not observed',
    };

    // S5 — a wrong drive opened from a filtered list: browser Back keeps the filters; the in-page back link (DL6 (e)).
    const listUrl = `/sahyog${qs(s.s5.listQuery)}`;
    await page.goto(`${origin}${listUrl}`, { waitUntil: 'load' });
    const listHtmlLang = await page.evaluate(() => document.documentElement.lang);
    const link = page.locator(`${SAHYOG_ROW} a[href^="/sahyog-vivran/${encodeURIComponent(s.s5.drive.token)}"]`).first();
    const linkPresent = (await link.count()) > 0;
    let s5: Record<string, unknown> = { linkPresent };
    if (linkPresent) {
      // ⚠ A pointer click first (a tap at 360). If another cell INTERCEPTS it — an overlap a person's finger meets too — that
      // is RECORDED, and the link is then activated from the keyboard (focus + Enter), a path every visitor also has.
      let clickIntercepted: string | null = null;
      try {
        await Promise.all([page.waitForURL(/\/sahyog-vivran\//, { timeout: 15_000 }), link.click({ timeout: 5_000 })]);
      } catch (err) {
        const ansi = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');
        clickIntercepted = String((err as Error).message).replace(ansi, '').split('\n').find((l) => l.includes('intercepts pointer events'))?.trim() ?? String((err as Error).message).split('\n')[0]!;
        await link.focus();
        await Promise.all([page.waitForURL(/\/sahyog-vivran\//, { timeout: 30_000 }), page.keyboard.press('Enter')]);
      }
      const driveUrl = page.url();
      await page.goBack({ waitUntil: 'load' });
      const back = new URL(page.url());
      const rowsAfterBack = await readRows(page, 'sahyog');
      const districtInput = await page.locator('#f-district').inputValue({ timeout: 5000 }).catch(() => null);
      // The in-page back link: the first `/sahyog` link inside <main> (`[driveToken].astro` — a bare `href="/sahyog"`). ⚠ Selected by
      // its href, ⛔ by its depth: `17350a0e` moved the page's wrapper from a `<main>` to a `<div>` inside the shell's one `<main>`, and
      // `main > p:first-of-type > a` stopped matching (the uncaught click below then killed S5 and S6 never ran).
      await page.goto(driveUrl, { waitUntil: 'load' });
      const backLink = page.locator('main a[href="/sahyog"]').first();
      const backHref = await backLink.getAttribute('href', { timeout: 5000 }).catch(() => null);
      await Promise.all([page.waitForURL(/\/sahyog(\?|$)/, { timeout: 30_000 }), backLink.click({ timeout: 10_000 })]);
      const afterLink = new URL(page.url());
      const afterLinkLang = await page.evaluate(() => document.documentElement.lang);
      s5 = {
        linkPresent,
        listUrl,
        listHtmlLang,
        pointerClickOnDriveLinkAt360: clickIntercepted === null ? 'navigated' : `INTERCEPTED — ${clickIntercepted}; activated with the keyboard instead`,
        driveUrl: driveUrl.replace(origin, ''),
        browserBack: {
          url: back.pathname + back.search,
          filtersKept: Object.entries(s.s5.listQuery).every(([k, v]) => back.searchParams.get(k) === v),
          rowStillListed: rowsAfterBack.some((r) => r.id === s.s5.drive.token),
          districtInputValue: districtInput,
        },
        inPageBackLink: {
          href: backHref,
          landedOn: afterLink.pathname + afterLink.search,
          filtersKept: Object.entries(s.s5.listQuery).filter(([k]) => k !== 'lang').every(([k, v]) => afterLink.searchParams.get(k) === v),
          langKept: afterLink.searchParams.get('lang') === s.s5.listQuery['lang'],
          htmlLangAfter: afterLinkLang,
        },
      };
      breach('S5 browser Back keeps the filters', (s5['browserBack'] as { filtersKept: boolean }).filtersKept);
      breach('S5 the row is still listed after Back', (s5['browserBack'] as { rowStillListed: boolean }).rowStillListed);
      const inPage = s5['inPageBackLink'] as { filtersKept: boolean; langKept: boolean };
      s5['dl6e'] =
        !inPage.filtersKept || !inPage.langKept
          ? `OBSERVED — per DL6 (e): the in-page back link drops ${[!inPage.filtersKept ? 'the filters' : null, !inPage.langKept ? '?lang=hi' : null].filter(Boolean).join(' and ')}; RUN — FAILED, RE-OWNED (a behaviour change, not a markup fix)`
          : 'not observed — the in-page back link kept the filters and the language';
    }
    breach('S5 the drive link is on the filtered list', linkPresent);
    scenarios['S5'] = s5;

    // S6 — status at a glance: the section each kind of row sits in.
    const s6 = Object.fromEntries(
      (['live', 'closed', 'verified'] as const).map((k) => {
        const r = rowOf(s.s6[k]);
        return [k, { token: s.s6[k], section: r?.section ?? null, expected: SECTION_OF[k], ok: r?.section === SECTION_OF[k] }];
      }),
    );
    for (const k of ['live', 'closed', 'verified'] as const) breach(`S6 the ${k} row sits under its section`, (s6[k] as { ok: boolean }).ok);
    scenarios['S6'] = s6;
  } finally {
    await context.close();
  }
});

for (const vp of VIEWPORTS) {
  test(`rules 1–2 — time to list at ${vp.key} (${String(RUNS)} cold throttled runs per page, median)`, async ({ browser }) => {
    test.setTimeout(4 * 60 * 60_000);
    const sha = BUILT_FROM;
    for (const list of lists) {
      const w = walks.get(list.key)?.get(vp.key);
      if (w === undefined) throw new Error(`no walk for ${list.key} @${vp.key} — the rule-3 test must run first`);
      // ⭐ The pages are derived from the MANIFEST (the expected set size and the shared `pageHref` rule: `page` added to the
      // first URL's query), ⛔ from the walk — a walk cut short by a transient 503 must ⛔ not shrink what is timed.
      for (const [i, walked] of pagesOf(list).entries()) {
        const expectedRows = walked.expectedRows;
        const loadBefore = loadavg()[0]!;
        const apiUrl = apiUrlFor(list.kind, walked.url);
        const apiDirect = { url: apiUrl.replace(manifest.apiOrigin, ''), ...(await timeApi(apiUrl)) };
        const samples: Sample[] = [];
        for (let r = 0; r < RUNS; r += 1) samples.push(await measureOnce(browser, vp, walked.url, list.kind, expectedRows));
        const lastExpected = walked.lastId;
        const okRuns = samples.filter((x) => x.status === 200 && x.ttlMs !== null && x.rowCount === expectedRows && (lastExpected === null || x.lastRowId === lastExpected));
        const reasons: string[] = [];
        if (okRuns.length !== samples.length) reasons.push(`${String(samples.length - okRuns.length)} of ${String(samples.length)} runs did not reach the page's rows state (status / row count / last row)`);
        // ⚠ A run that never reached its rows counts as the slowest possible (Infinity) — ⛔ never dropped.
        const ttls = samples.map((x) => (okRuns.includes(x) ? x.ttlMs! : Number.POSITIVE_INFINITY));
        const med = median(ttls);
        const rule1: PageResult['verdict']['rule1'] = !Number.isFinite(med) || med > BUDGET_MS ? 'RED' : med > AMBER_FROM_MS ? 'AMBER' : 'GREEN';
        if (rule1 === 'RED') reasons.push(`median time to list ${Number.isFinite(med) ? med.toFixed(0) : '∞'} ms > ${String(BUDGET_MS)} ms`);
        const scrollMax = Math.max(...samples.map((x) => x.scrollWidth));
        const rule2 = vp.key === '360' ? scrollMax <= vp.width : null;
        if (rule2 === false) reasons.push(`horizontal page scroll at 360: scrollWidth ${String(scrollMax)}`);
        const rule3 = w.rule3;
        if (!rule3) reasons.push(`rule 3 failed for ${list.key}: ${w.problems.slice(0, 3).join('; ')}`);
        const overall: PageResult['verdict']['overall'] = rule1 === 'RED' || rule2 === false || !rule3 ? 'RED' : rule1 === 'AMBER' ? 'AMBER' : 'GREEN';
        const finite = ttls.filter(Number.isFinite);
        const metric = `real-data-test.time-to-list ${list.key.startsWith('/sahyog-vivran/') ? '/sahyog-vivran/[driveToken]' : list.key} page=${String(i + 1)} viewport=${vp.key} posture=${POSTURE}`;
        const record = buildRecord({
          metric,
          config: {
            n: expectedRows,
            m: list.expected.length,
            concurrency: 1,
            iterations: RUNS,
            warmup: 0,
            cryptoAdapter: 'dev-fake-kms',
            env: JSON.stringify({ profile: PROFILE, viewport: VIEWPORTS.find((v) => v.key === vp.key)!.options, posture: POSTURE, page: walked.url, boot: manifest.boot, pariwarId: manifest.pariwarId, manifestRunId: manifest.runId, uncommittedSourceDiffSha256: TREE.diffSha256 }),
            dbVersion: manifest.dbVersion,
          },
          gitCommit: sha,
          results: {
            p50: Number(med.toFixed(1)),
            p95: Number(nearestRank(ttls, 95).toFixed(1)),
            p99: Number(nearestRank(ttls, 99).toFixed(1)),
            count: finite.length,
          },
          budgetMs: BUDGET_MS,
          recordedAt: new Date().toISOString(),
        });
        recordEvidence(join(OUT_DIR, `records-${POSTURE}.md`), record);
        const lcps = samples.map((x) => x.lcpMs).filter((x): x is number => x !== null);
        results.push({
          list: list.key,
          pageNo: i + 1,
          url: walked.url,
          viewport: vp.key,
          expectedRows,
          samples,
          medianMs: Number.isFinite(med) ? Number(med.toFixed(1)) : null,
          verdict: { rule1, rule2, rule3, overall, reasons },
          lcpMedianMs: lcps.length > 0 ? Number(median(lcps).toFixed(1)) : null,
          longTaskTotalMedianMs: Number(median(samples.map((x) => x.longTaskTotalMs)).toFixed(1)),
          transferBytesMedian: median(samples.map((x) => x.transferBytes)),
          scrollWidthMax: scrollMax,
          loadAvg1m: { before: Number(loadBefore.toFixed(2)), after: Number(loadavg()[0]!.toFixed(2)), cpus: cpus().length },
          apiDirect,
          record,
        });
        breach(`rule 1 — ${walked.url} @${vp.key}: median ${Number.isFinite(med) ? med.toFixed(0) : '∞'} ms`, rule1 !== 'RED', reasons.join('; '));
        if (rule2 !== null) breach(`rule 2 — ${walked.url} @360: scrollWidth ${String(scrollMax)}`, rule2);
      }
    }
  });
}

test('the verdict — every collected breach (rules 1–3, S1–S6) fails here, after every page was measured', () => {
  expect(breaches).toEqual([]);
});
