// Story 11b.8 (Task 6.1; AC7 (a)(b)(c)(e); DL2) — the web audit legs over the PUBLIC Epic 11b pages, both postures:
//   (i)  AS SHIPPED — deceased names unnamed (`deceasedMemberName: null`), the family memorial absent;
//   (ii) AS NAMED  — deceased names present, the family memorial present (words + photo + kinship).
// Pages: `/sahyog` (Live / Closed / Verified sections + filters) and `/sahyog-vivran/[driveToken]` (contributor list with
// pagination, message block, family memorial in (ii)).
// ⭐ Story 11b.6 — and `/in-memoriam` (the roll: empty as shipped in (i), entries in (ii)).
//
// ⭐ HOW IT RUNS — as `tests/a11y/axe.pw.ts` does: the committed STUB API (`tests/a11y/stub-api.ts`) serves the API-backed
//   pages, the app is built ONCE with Astro's programmatic `build()` into `node_modules/.cache`, and the REAL built server
//   (`dist/server/entry.mjs`, `NODE_ENV=production`) is booted against the stub. Both postures are STUB data (SIMULATED):
//   the stub answers each posture's drive tokens; the server and the browser are real.
// ⭐ Each leg RECORDS into `_bmad-output/research/epic-11b-validation-gates-evidence/web-audit/public/` (+ `results.json`);
//   ⛔ nothing here asserts a leg's outcome — a defect is a finding for the story's register (DL8), ⛔ a red test. The test
//   fails only if the harness could not reach a page.
// ⛔ Synthetic names only (AC12). ⛔ Not in CI (`playwright.web-audit.config.ts`).
// ⛔ No `console` here.

import { spawn, type ChildProcess } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { expect, test, type Browser, type BrowserContextOptions, type Page } from '@playwright/test';

import type { PublicSahyogDriveEntry, PublicSahyogVivranEntry } from '@twt/contracts/src/public-pages/index.ts';

import { VIVRAN_FIXTURES, VIVRAN_TOKENS } from '../a11y/routes.js';
import { startStubApi, type StubApi, type VivranFixture } from '../a11y/stub-api.js';
import { colourStatus, contentOf, keyboardWalk, modeShot, outline, sameContent, tabTo, writeJson, type Mode } from './legs.js';

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, '..', '..');
const repoRoot = join(appRoot, '..', '..');
const EVIDENCE = join(repoRoot, '_bmad-output', 'research', 'epic-11b-validation-gates-evidence', 'web-audit', 'public');

// ─────────────────────────────────────────────────────────────────────────────
// The two postures (stub data — SIMULATED), derived from `tests/a11y/routes.ts`'s Vivran fixtures
// ─────────────────────────────────────────────────────────────────────────────

type Posture = 'i' | 'ii';

function fixture(token: string): Extract<VivranFixture, { kind: 'drive' }> {
  const f = VIVRAN_FIXTURES.get(token);
  if (f?.kind !== 'drive') throw new Error(`routes.ts has no drive fixture ${token}`);
  return f;
}

// (ii): the memorial fixture (named deceased + words + photo + kinship) with the paged fixture's 120 contributors, so the
// contributor list carries its pagination nav. (i): the same drive, unnamed, memorial absent.
const MEMORIAL = fixture(VIVRAN_TOKENS.memorial);
const PAGED = fixture(VIVRAN_TOKENS.paged);
const LIVE = fixture(VIVRAN_TOKENS.live);

const shipped = (d: PublicSahyogVivranEntry): PublicSahyogVivranEntry => ({ ...d, deceasedMemberName: null, familyMemorial: null });

const TOKENS = {
  i: { closed: 'wa-i-closed', live: 'wa-i-live' },
  ii: { closed: 'wa-ii-closed', live: 'wa-ii-live' },
} as const;

const VIVRAN = new Map<string, VivranFixture>([
  [TOKENS.ii.closed, { kind: 'drive', drive: { ...MEMORIAL.drive, confirmedContributionCount: 120 }, contributors: PAGED.contributors }],
  [TOKENS.i.closed, { kind: 'drive', drive: shipped({ ...MEMORIAL.drive, confirmedContributionCount: 120 }), contributors: PAGED.contributors }],
  [TOKENS.ii.live, { kind: 'drive', drive: LIVE.drive, contributors: LIVE.contributors }],
  [TOKENS.i.live, { kind: 'drive', drive: shipped(LIVE.drive), contributors: LIVE.contributors }],
]);

const NAMES = ['Asha Devi', 'Mohan Lal', 'Sita Kumari', 'Ramesh Prasad', 'Kavita Singh', 'Suresh Yadav', 'Geeta Rani', 'Vijay Kumar'];

function closedRow(i: number, token: string, named: boolean, over: Partial<PublicSahyogDriveEntry> = {}): PublicSahyogDriveEntry {
  return {
    deceasedMemberName: named ? (NAMES[i % NAMES.length] ?? 'Asha Devi') : null,
    nomineeName: NAMES[(i + 3) % NAMES.length] ?? 'Mohan Lal',
    poolLetterCode: String.fromCharCode(65 + (i % 26)),
    poolCanonicalIdentifier: `P-2026-10-${String(100 + i)}`,
    publicToken: token,
    status: 'closed',
    closedAt: '2026-10-01T10:00:00.000Z',
    district: 'Patna',
    confirmedContributionCount: 40 + i,
    confirmedPercentage: null,
    amountRaisedInr: 20000 + i * 500,
    fundingOutcome: 'fully_funded',
    ...over,
  };
}

function driveRows(p: Posture): PublicSahyogDriveEntry[] {
  const named = p === 'ii';
  const t = TOKENS[p];
  const live = (i: number, over: Partial<PublicSahyogDriveEntry> = {}): PublicSahyogDriveEntry =>
    closedRow(i, t.live, named, { status: 'live', closedAt: null, fundingOutcome: null, confirmedPercentage: 40, ...over });
  return [
    live(0, { confirmedContributionCount: 120, amountRaisedInr: 60000, confirmedPercentage: 40, driveTargetInr: 150000 }),
    live(1, { confirmedContributionCount: 5, amountRaisedInr: 2500, confirmedPercentage: 3 }),
    closedRow(2, t.closed, named, { fundingOutcome: 'fully_funded' }),
    closedRow(3, t.closed, named, { fundingOutcome: 'under_funded' }),
    closedRow(4, t.closed, named, { fundingOutcome: 'partial' }),
    closedRow(5, t.closed, named, { status: 'verified', fundingOutcome: 'fully_funded' }),
  ];
}

// ─────────────────────────────────────────────────────────────────────────────
// The built server
// ─────────────────────────────────────────────────────────────────────────────

const databaseUrl = process.env['DATABASE_URL'];
let stub: StubApi | undefined;
let outDir: string | undefined;
let server: { origin: string; child: ChildProcess } | undefined;

async function bootServer(dir: string, env: Record<string, string>): Promise<{ origin: string; child: ChildProcess }> {
  const port = 5400 + Math.floor(Math.random() * 500);
  const base = { ...process.env };
  for (const k of ['APP_STORE_URL_ANDROID', 'APP_STORE_URL_IOS', 'APP_DISPLAY_NAME', 'PUBLIC_PARIWAR_ID']) delete base[k];
  const child = spawn('node', [join(dir, 'server', 'entry.mjs')], {
    cwd: appRoot,
    env: { ...base, ...env, HOST: '127.0.0.1', PORT: String(port), NODE_ENV: 'production', EDGE_AUTH_SECRET: 'made-up-for-this-test-0123456789abcdef' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stderr = '';
  child.stderr?.on('data', (d: Buffer) => (stderr += d.toString()));
  child.stdout?.resume();
  const origin = `http://127.0.0.1:${String(port)}`;
  for (let i = 0; i < 80; i += 1) {
    try {
      if ((await fetch(`${origin}/404`)).status < 500) return { origin, child };
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  child.kill();
  throw new Error(`the built public server did not come up at ${origin}: ${stderr.slice(0, 2000)}`);
}

test.beforeAll(async () => {
  test.setTimeout(10 * 60_000);
  if (databaseUrl === undefined || databaseUrl === '') throw new Error('DATABASE_URL is required (the public pages read Postgres).');
  stub = await startStubApi(VIVRAN);
  const cacheDir = join(appRoot, 'node_modules', '.cache');
  mkdirSync(cacheDir, { recursive: true });
  outDir = mkdtempSync(join(cacheDir, 'web-audit-'));
  const { build } = await import('astro');
  await build({ root: appRoot, outDir, logLevel: 'error' });
  server = await bootServer(outDir, { PUBLIC_API_ORIGIN: stub.origin, PUBLIC_PARIWAR_ID: randomUUID(), DATABASE_URL: databaseUrl });
  mkdirSync(EVIDENCE, { recursive: true });
});

test.afterAll(async () => {
  server?.child.kill();
  await stub?.close();
  if (outDir !== undefined) rmSync(outDir, { recursive: true, force: true });
  writeJson(EVIDENCE, 'results.json', {
    story: '11b.8',
    task: '6.1 (AC7 (a)(b)(c)(e))',
    ranAt: new Date().toISOString(),
    data: 'SIMULATED — the committed stub API (tests/a11y/stub-api.ts) with fixtures derived from tests/a11y/routes.ts; synthetic names only',
    server: 'REAL — the app built with Astro programmatic build() and its dist/server/entry.mjs booted with NODE_ENV=production',
    browser: 'REAL Chromium (Playwright 1.60, headless); zoom / vision deficiency / reduced motion / forced colours are EMULATED',
    postures: {
      i: 'as shipped — deceasedMemberName null on every drive, familyMemorial null (SIMULATED via stub)',
      ii: 'as named — deceased names present, family memorial with words + photo + kinship (SIMULATED via stub)',
    },
    results,
  });
});

const VIEWPORTS: Record<'360' | '1280', BrowserContextOptions> = {
  '360': { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  '1280': { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
};

function zoomed(vp: '360' | '1280'): BrowserContextOptions {
  const o = VIEWPORTS[vp];
  return { ...o, viewport: { width: Math.round(o.viewport!.width / 1.5), height: Math.round(o.viewport!.height / 1.5) }, deviceScaleFactor: (o.deviceScaleFactor ?? 1) * 1.5 };
}

const results: Record<string, unknown> = {};

async function open(browser: Browser, opts: BrowserContextOptions, path: string, media?: Parameters<Page['emulateMedia']>[0]) {
  const context = await browser.newContext({ ...opts, locale: 'en-IN' });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (media !== undefined) await page.emulateMedia(media);
  const res = await page.goto(`${server!.origin}${path}`, { waitUntil: 'load' });
  expect(res?.status(), `${path} HTTP status`).toBe(200);
  return { context, page };
}

interface PageSpec {
  readonly key: string;
  readonly path: string;
  readonly reached: (p: Page) => Promise<void>;
}

function pagesFor(p: Posture): PageSpec[] {
  return [
    {
      key: 'sahyog',
      path: '/sahyog',
      reached: async (pg) => {
        await expect(pg.locator('#sahyog-live-title')).toHaveCount(1);
        await expect(pg.locator('#sahyog-archive-title')).toHaveCount(1);
      },
    },
    // ⭐ Story 11b.6 (AC11) — the In Memoriam roll. Posture (i), AS SHIPPED, is the EMPTY roll (⛔ no basis anywhere ⇒ nobody
    // is listed — the roll has ⛔ no unnamed line); posture (ii), AS NAMED, lists the stub's entries. A go-live leg (Rows
    // 73 (f) / 74 (j)) — recorded, ⛔ not asserted.
    {
      key: 'in-memoriam',
      path: '/in-memoriam',
      reached: async (pg) => {
        if (p === 'i') await expect(pg.locator('p.memoriam__empty')).toHaveCount(1);
        else await expect(pg.locator('ul.memoriam__list > li')).not.toHaveCount(0);
      },
    },
    {
      key: 'sahyog-vivran',
      path: `/sahyog-vivran/${TOKENS[p].closed}`,
      reached: async (pg) => {
        await expect(pg.locator('#sv-contributors-heading')).toHaveCount(1);
        if (p === 'ii') await expect(pg.locator('main img')).not.toHaveCount(0);
      },
    },
  ];
}

const modes: Mode[] = ['zoom150', 'deuteranopia', 'protanopia'];

for (const posture of ['i', 'ii'] as const) {
  test(`web audit — public 11b pages, posture (${posture})`, async ({ browser }) => {
    stub!.state.drive = { kind: 'rows', rows: driveRows(posture) };
    stub!.state.memoriam = {
      kind: 'rows',
      rows:
        posture === 'i'
          ? []
          : [
              { name: 'Asha Devi', district: 'Patna', deathMonthYear: '2026-03', workplaceName: 'Govt. Middle School, Patna' },
              { name: 'Mohan Lal', district: 'Gaya' },
            ],
    };
    for (const spec of pagesFor(posture)) {
      const id = `${spec.key}.posture-${posture}`;
      const r: Record<string, unknown> = { path: spec.path, posture, state: 'SIMULATED (stub API)' };
      results[id] = r;

      // ── (a) keyboard walk + (b) outline + colour-status — at 1280 ──
      {
        const { context, page } = await open(browser, VIEWPORTS['1280'], spec.path);
        await spec.reached(page);
        const walk = await keyboardWalk(page, 250, { dir: EVIDENCE, prefix: `${id}.focus` });
        writeJson(EVIDENCE, `${id}.focus-1280.json`, walk);
        r['a_keyboard'] = {
          stops: walk.forward.length,
          cycled: walk.cycled,
          shiftTabMatchesReverse: walk.backwardMatchesReverse,
          noVisibleIndicator: walk.noVisibleIndicator.map((s) => `${String(s.i)} ${s.tag} "${s.name}" (${s.outline})`),
          lowContrastIndicator: walk.lowContrastIndicator.map((s) => `${String(s.i)} ${s.tag} "${s.name}" (${s.outline}; ${String(s.outlineContrast)}:1)`),
          file: `${id}.focus-1280.json`,
        };
        const o = await outline(page, join(EVIDENCE, `${id}.aria-1280.yml`));
        r['b_outline'] = { ...o, file: `${id}.aria-1280.yml` };
        const cs = await colourStatus(page);
        r['c_colourStatus'] = { chromaticCount: cs.chromatic.length, colourOnly: cs.colourOnly, chromatic: cs.chromatic };

        // Explainer: Enter, Space, Escape on the <summary> (keyboard focus reached by Tab).
        const presses = await tabTo(page, (d) => d.tag === 'summary');
        const openState = async (): Promise<boolean> => page.evaluate(() => (document.activeElement?.closest('details') as HTMLDetailsElement | null)?.open ?? false);
        const explainer: Record<string, unknown> = { reachedAfterTabs: presses };
        if (presses > 0) {
          explainer['initial'] = await openState();
          await page.keyboard.press('Enter');
          explainer['afterEnter'] = await openState();
          await page.keyboard.press('Space');
          explainer['afterSpace'] = await openState();
          await page.keyboard.press('Space');
          explainer['afterSecondSpace'] = await openState();
          await page.keyboard.press('Escape');
          explainer['afterEscape'] = await openState();
          explainer['focusStillOnSummary'] = await page.evaluate(() => document.activeElement?.tagName === 'SUMMARY');
        }
        r['a_explainer'] = explainer;
        await context.close();
      }

      // ── S5 + the Enter-on-a-drive-link journey (only from /sahyog) ──
      if (spec.key === 'sahyog') {
        const start = '/sahyog?district=Patna&lang=hi';
        const { context, page } = await open(browser, VIEWPORTS['1280'], start);
        const s5: Record<string, unknown> = { start };
        const n = await tabTo(page, (d) => d.tag === 'a' && (d.href ?? '').startsWith('/sahyog-vivran/'));
        s5['driveLinkReachedAfterTabs'] = n;
        if (n > 0) {
          await Promise.all([page.waitForURL(/\/sahyog-vivran\//), page.keyboard.press('Enter')]);
          s5['afterEnter'] = new URL(page.url()).pathname + new URL(page.url()).search;
          await page.goBack({ waitUntil: 'load' });
          s5['browserBack'] = {
            url: new URL(page.url()).pathname + new URL(page.url()).search,
            filtersKept: page.url().includes('district=Patna'),
            langKept: page.url().includes('lang=hi'),
            how: 'page.goBack() — Playwright cannot press the browser-chrome Back shortcut; the history entry is the same one Alt+Left / Cmd+[ uses',
          };
          await tabTo(page, (d) => d.tag === 'a' && (d.href ?? '').startsWith('/sahyog-vivran/'));
          await Promise.all([page.waitForURL(/\/sahyog-vivran\//), page.keyboard.press('Enter')]);
          const back = await tabTo(page, (d) => d.tag === 'a' && (d.href ?? '').startsWith('/sahyog') && !(d.href ?? '').startsWith('/sahyog-vivran'));
          s5['inPageBackLinkReachedAfterTabs'] = back;
          if (back > 0) {
            await Promise.all([page.waitForURL(/\/sahyog(\?|$)/), page.keyboard.press('Enter')]);
            s5['inPageBackLink'] = {
              url: new URL(page.url()).pathname + new URL(page.url()).search,
              filtersKept: page.url().includes('district=Patna'),
              langKept: page.url().includes('lang=hi'),
            };
          }
        }
        r['a_s5_backPaths'] = s5;
        await context.close();
      }

      // ── (c) 150% zoom + vision deficiencies, at 360 and 1280 ──
      const shots: Record<string, unknown>[] = [];
      for (const vp of ['360', '1280'] as const) {
        for (const mode of modes) {
          const { context, page } = await open(browser, mode === 'zoom150' ? zoomed(vp) : VIEWPORTS[vp], spec.path);
          await spec.reached(page);
          const file = `${id}.${mode}-${vp}.png`;
          const shot = await modeShot(context, page, mode, join(EVIDENCE, file));
          shots.push({ mode, viewport: vp, cssViewportWidth: page.viewportSize()?.width, file, scrollWidth: shot.scrollWidth, clientWidth: shot.clientWidth, horizontalOverflow: shot.scrollWidth > shot.clientWidth, overflowingElements: shot.wide, deficiencyResetToNone: shot.deficiencyReset });
          await context.close();
        }
      }
      r['c_modes'] = shots;
      // WCAG 1.4.10 Reflow's own threshold: 320 CSS px (1280 at 400%). Measured, ⛔ no screenshot.
      {
        const { context, page } = await open(browser, { viewport: { width: 320, height: 256 }, deviceScaleFactor: 4 }, spec.path);
        await spec.reached(page);
        r['c_reflow320'] = await page.evaluate(() => {
          const cw = document.documentElement.clientWidth;
          const wide = Array.from(document.body.querySelectorAll('*'))
            .filter((el) => el.getBoundingClientRect().right > cw + 1 && !Array.from(el.children).some((ch) => ch.getBoundingClientRect().right > cw + 1))
            .filter((el) => el.closest('[role="region"][tabindex]') === null)
            .slice(0, 5)
            .map((el) => `${el.tagName.toLowerCase()}${typeof (el as HTMLElement).className === 'string' && (el as HTMLElement).className ? `.${(el as HTMLElement).className.split(' ')[0] ?? ''}` : ''} (right ${String(Math.round(el.getBoundingClientRect().right))})`);
          return { clientWidth: cw, scrollWidth: document.documentElement.scrollWidth, horizontalOverflow: document.documentElement.scrollWidth > cw, overflowingElements: wide };
        });
        await context.close();
      }

      // ── (e) equivalence: reduced motion and forced colours vs the default ──
      const variants = [
        { name: 'default', media: undefined },
        { name: 'reducedMotion', media: { reducedMotion: 'reduce' as const } },
        { name: 'forcedColors', media: { forcedColors: 'active' as const } },
      ];
      const content: Record<string, Awaited<ReturnType<typeof contentOf>>> = {};
      const journeys: Record<string, string> = {};
      for (const v of variants) {
        const { context, page } = await open(browser, VIEWPORTS['1280'], spec.path, v.media);
        await spec.reached(page);
        content[v.name] = await contentOf(page);
        // The completed journey, keyboard only: from /sahyog open a drive and come back by the in-page link; from Vivran,
        // go back to the list by the in-page link and open the first drive again.
        const steps: string[] = [];
        const toDrive = async (): Promise<void> => {
          const n = await tabTo(page, (d) => d.tag === 'a' && (d.href ?? '').startsWith('/sahyog-vivran/'));
          if (n < 0) return void steps.push('no drive link reachable');
          await Promise.all([page.waitForURL(/\/sahyog-vivran\//), page.keyboard.press('Enter')]);
          steps.push(`opened ${new URL(page.url()).pathname} (h1 "${(await page.locator('h1').first().innerText()).trim()}")`);
        };
        const toList = async (): Promise<void> => {
          const n = await tabTo(page, (d) => d.tag === 'a' && (d.href ?? '').startsWith('/sahyog') && !(d.href ?? '').startsWith('/sahyog-vivran'));
          if (n < 0) return void steps.push('no back link reachable');
          await Promise.all([page.waitForURL(/\/sahyog(\?|$)/), page.keyboard.press('Enter')]);
          steps.push(`returned to ${new URL(page.url()).pathname} (${String(await page.locator('section[aria-labelledby^="sahyog-"] table tbody tr').count())} rows)`);
        };
        if (spec.key === 'sahyog') {
          await toDrive();
          await toList();
        } else {
          await toList();
          await toDrive();
        }
        journeys[v.name] = steps.join(' → ');
        await context.close();
      }
      const rm = sameContent(content['default']!, content['reducedMotion']!);
      const fc = sameContent(content['default']!, content['forcedColors']!);
      r['e_equivalence'] = {
        reducedMotion: { sameContent: rm.same, diff: rm.diff, sameJourney: journeys['reducedMotion'] === journeys['default'] },
        forcedColors: { sameContent: fc.same, diff: fc.diff, sameJourney: journeys['forcedColors'] === journeys['default'] },
        journeys,
        linkCount: content['default']!.links.length,
        mainTextChars: content['default']!.mainText.length,
      };
    }
    expect(stub!.errors, 'every stub body passed its contract schema').toEqual([]);
  });
}
