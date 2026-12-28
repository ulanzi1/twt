// Story 11b.8 (Task 6.2; AC7 (a)(b)(c)(d); DL2) — the web audit legs over the ADMIN Epic 11b routes, with ONE axe scan each.
//
// ⭐ HOW IT RUNS — ⛔ self-contained it is NOT: it needs
//   (1) a seeded API on 127.0.0.1:3300 — the memory-only launcher recipe ([[project_admin_browser_pass_launcher]]: an UNCOMMITTED,
//       env-guarded vitest spec under `apps/api/tests/integration/` that seeds ONE fresh random Pariwar with synthetic names,
//       mints admin sessions per role through the REAL passkey routes, and writes `sessions.json` + `stepup.json` into
//       `WEB_AUDIT_DIR`) — ⛔ never committed;
//   (2) the REAL `apps/admin` Vite dev server on :3401 with `/api` proxied to :3300 (a wrapper config under the git-ignored
//       `.cache/` that merges the real `vite.config.ts`).
//   Without `WEB_AUDIT_DIR/sessions.json` the test is SKIPPED with that reason (⛔ never reported as a run).
// ⭐ Data: SEEDED through the real API stack on a throwaway local database (REAL code paths, SYNTHETIC rows). The browser,
//   the SPA and the API are real; zoom / vision deficiency are EMULATED.
// ⭐ Each route: (a) keyboard walk + visible focus, (b) aria snapshot outline, (c) 150% zoom + deuteranopia + protanopia
//   screenshots at 360 and 1280 + the colour-status DOM check, (d) ONE `@axe-core/playwright` scan (wcag2a/aa, wcag21a/aa);
//   then the NON-trustee-only operator journey, keyboard only, where the page has one. Recorded into
//   `_bmad-output/research/epic-11b-validation-gates-evidence/web-audit/admin/` (+ `results.json`); ⛔ nothing asserts a leg.
// ⛔ No `console` here.

import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import AxeBuilder from '@axe-core/playwright';
import { test, type Browser, type BrowserContextOptions, type Page } from '@playwright/test';

import { colourStatus, keyboardWalk, modeShot, outline, tabTo, writeJson, type Mode } from './legs.js';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, '..', '..', '..', '..');
const EVIDENCE = join(repoRoot, '_bmad-output', 'research', 'epic-11b-validation-gates-evidence', 'web-audit', 'admin');
const DIR = process.env['WEB_AUDIT_DIR'] ?? '';
const ORIGIN = process.env['WEB_AUDIT_ADMIN_ORIGIN'] ?? 'http://localhost:3401';
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

interface Sessions {
  pariwarId: string;
  pendingSubmissionId: string;
  poolWithOpenRequest: string;
  poolShownWithKinship: string;
  sessions: Record<string, string>;
}

const sessionsFile = join(DIR, 'sessions.json');
const readSessions = (): Sessions => JSON.parse(readFileSync(sessionsFile, 'utf8')) as Sessions;

const VIEWPORTS: Record<'360' | '1280', BrowserContextOptions> = {
  '360': { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  '1280': { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
};
const zoomed = (vp: '360' | '1280'): BrowserContextOptions => {
  const o = VIEWPORTS[vp];
  return { ...o, viewport: { width: Math.round(o.viewport!.width / 1.5), height: Math.round(o.viewport!.height / 1.5) }, deviceScaleFactor: (o.deviceScaleFactor ?? 1) * 1.5 };
};

interface RouteSpec {
  readonly key: string;
  readonly route: string;
  readonly role: string;
  readonly holders: string;
  readonly trusteeOnly: boolean;
  readonly path: (s: Sessions) => string;
  /** A selector that proves the page reached its populated state. */
  readonly ready: string;
  readonly journey?: (page: Page, s: Sessions) => Promise<Record<string, unknown>>;
}

async function open(browser: Browser, opts: BrowserContextOptions, role: string, path: string, ready: string) {
  const s = readSessions();
  const context = await browser.newContext({ ...opts, locale: 'en-IN' });
  await context.addCookies([{ name: 'twt_admin_sid', value: s.sessions[role] ?? '', domain: 'localhost', path: '/', httpOnly: true, secure: false, sameSite: 'Lax' }]);
  const page = await context.newPage();
  await page.goto(`${ORIGIN}${path}`, { waitUntil: 'networkidle' });
  await page.locator(ready).first().waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(300);
  return { context, page };
}

async function stepUpCode(before: number): Promise<string> {
  for (let i = 0; i < 50; i += 1) {
    const j = JSON.parse(readFileSync(join(DIR, 'stepup.json'), 'utf8')) as { count: number; code: string | null };
    if (j.count > before && j.code !== null) return j.code;
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('no step-up code arrived');
}
const stepUpCount = (): number => (JSON.parse(readFileSync(join(DIR, 'stepup.json'), 'utf8')) as { count: number }).count;
const focusedName = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    return el === null ? '' : `${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') ?? el.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 80)}"`;
  });

const ROUTES: RouteSpec[] = [
  {
    key: 'memorial-reviews',
    route: '/p/$pariwarId/memorial-reviews',
    role: 'trustee_panel',
    holders: 'memorial.review → trustee_panel',
    trusteeOnly: true,
    path: (s) => `/p/${s.pariwarId}/memorial-reviews`,
    ready: 'main h1',
  },
  {
    key: 'memorial-review-detail',
    route: '/p/$pariwarId/memorial-reviews/$submissionId',
    role: 'trustee_panel',
    holders: 'memorial.review → trustee_panel',
    trusteeOnly: true,
    path: (s) => `/p/${s.pariwarId}/memorial-reviews/${s.pendingSubmissionId}`,
    ready: 'main h1',
  },
  {
    key: 'memorial-takedowns',
    route: '/p/$pariwarId/memorial-takedowns',
    role: 'helpline_operator',
    holders: 'memorial.takedown → helpline_operator',
    trusteeOnly: false,
    path: (s) => `/p/${s.pariwarId}/memorial-takedowns`,
    ready: '[data-testid="takedown-open-table"]',
    // Open the drive with the open request from the list, keyboard only, and come back by the in-page link.
    journey: async (page, s) => {
      const out: Record<string, unknown> = {};
      const n = await tabTo(page, (d) => d.tag === 'a' && (d.href ?? '').includes(`/memorial-takedowns/${s.poolWithOpenRequest}`));
      out['openRequestLinkAfterTabs'] = n;
      if (n < 0) return out;
      await page.keyboard.press('Enter');
      await page.waitForURL(new RegExp(`/memorial-takedowns/${s.poolWithOpenRequest}`));
      await page.locator('[data-testid="takedown-drive"] h1').waitFor();
      out['opened'] = new URL(page.url()).pathname;
      out['focusAfterOpen'] = await focusedName(page);
      const back = await tabTo(page, (d) => d.tag === 'a' && /memorial-takedowns$/.test(d.href ?? ''), 250, false);
      out['backLinkAfterTabs'] = back;
      if (back > 0) {
        await page.keyboard.press('Enter');
        await page.waitForURL(/memorial-takedowns$/);
        out['returned'] = new URL(page.url()).pathname;
      }
      out['completed'] = back > 0;
      return out;
    },
  },
  {
    key: 'memorial-takedown-drive',
    route: '/p/$pariwarId/memorial-takedowns/$poolId',
    role: 'helpline_operator',
    holders: 'memorial.takedown → helpline_operator',
    trusteeOnly: false,
    path: (s) => `/p/${s.pariwarId}/memorial-takedowns/${s.poolShownWithKinship}`,
    ready: '[data-testid="takedown-kinship-removal"]',
    journey: async (page) => {
      const out: Record<string, unknown> = {};
      // (1) Kinship removal of the LAST entry, keyboard only, with the real step-up (code read from the launcher's capture).
      const entriesBefore = await page.locator('[data-testid^="takedown-kinship-entry-"]').count();
      out['kinshipEntriesBefore'] = entriesBefore;
      let n = await tabTo(page, (d) => d.tag === 'button' && /Remove at this person/.test(d.name));
      for (let k = 1; k < entriesBefore && n > 0; k += 1) n = await tabTo(page, (d) => d.tag === 'button' && /Remove at this person/.test(d.name), 10, false);
      out['removeButtonReached'] = n > 0;
      await page.keyboard.press('Enter');
      await page.locator('[data-testid="takedown-kinship-confirm"]').waitFor();
      out['focusAfterRemove'] = await focusedName(page);
      await tabTo(page, (d) => d.tag === 'button' && /Remove at this person/.test(d.name), 10, false);
      out['confirmFocused'] = await focusedName(page);
      const before = stepUpCount();
      await page.keyboard.press('Enter');
      const stepUp = page.locator('[data-testid="takedown-kinship-step-up"]');
      const needed = await stepUp.waitFor({ timeout: 5000 }).then(() => true, () => false);
      out['stepUpShown'] = needed;
      if (needed) {
        out['focusOnStepUp'] = await focusedName(page);
        await page.keyboard.press('Enter'); // Send the code (focus starts on Send)
        const code = await stepUpCode(before);
        await tabTo(page, (d) => d.tag === 'input', 5, false);
        await page.keyboard.type(code);
        await tabTo(page, (d) => d.tag === 'button' && /verify|confirm/i.test(d.name), 5, false);
        out['verifyFocused'] = await focusedName(page);
        await page.keyboard.press('Enter');
      }
      await page
        .waitForFunction((b) => document.querySelectorAll('[data-testid^="takedown-kinship-entry-"]').length === b - 1, entriesBefore, { timeout: 10_000 })
        .catch(() => undefined);
      out['kinshipEntriesAfter'] = await page.locator('[data-testid^="takedown-kinship-entry-"]').count();
      out['kinshipStatus'] = (await page.locator('[data-testid="takedown-kinship-status"]').innerText()).trim();
      out['focusAfterRemoval'] = await focusedName(page);
      out['kinshipRemovalCompleted'] = out['kinshipEntriesAfter'] === entriesBefore - 1;
      // (2) Record the take-down request: tick, time, submit.
      const tick = await tabTo(page, (d) => d.tag === 'input' && /called the nominee back/i.test(d.name));
      out['checkboxAfterTabs'] = tick;
      await page.keyboard.press('Space');
      out['checked'] = await page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.checked ?? null);
      await page.keyboard.press('Tab');
      out['timeFocused'] = await focusedName(page);
      out['timeValueBefore'] = await page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.value ?? null);
      // The datetime-local segments are separate Tab stops (date parts first); the 4th is the hour — one hour back.
      for (let k = 0; k < 3; k += 1) await page.keyboard.press('Tab');
      await page.keyboard.press('ArrowDown');
      out['timeValue'] = await page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.value ?? null);
      const submit = await tabTo(page, (d) => d.tag === 'button' && /Record the request/.test(d.name), 10, false);
      out['submitAfterTabs'] = submit;
      await page.keyboard.press('Enter');
      const recorded = await page
        .locator('[data-testid="takedown-decide"]')
        .waitFor({ timeout: 10_000 })
        .then(() => true, () => false);
      out['requestRecorded'] = recorded;
      out['alertsAfterRecord'] = (await page.locator('[role="alert"]').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
      out['focusAfterRecord'] = await focusedName(page);
      out['requestsListItems'] = await page.getByRole('region', { name: 'Requests' }).getByRole('listitem').count();
      out['completed'] = out['kinshipRemovalCompleted'] === true && recorded;
      return out;
    },
  },
  {
    key: 'reconciliation-review-totals-strip',
    route: '/p/$pariwarId/reconciliation-review (Sahyog totals strip)',
    role: 'pariwar_admin',
    holders: 'reconciliation.review → pariwar_admin + finance_officer',
    trusteeOnly: false,
    path: (s) => `/p/${s.pariwarId}/reconciliation-review`,
    // ⚠ The page has NO h1 (observed) — readiness is the strip's own region.
    ready: 'h2:has-text("Sahyog totals for this Pariwar")',
  },
  {
    key: 'drive-target',
    route: '/p/$pariwarId/drive-target',
    role: 'super_admin',
    holders: 'pariwar.manage_drive_target_visibility → super_admin',
    trusteeOnly: false,
    path: (s) => `/p/${s.pariwarId}/drive-target`,
    ready: '#dt-reveal-rationale',
    journey: async (page) => {
      const out: Record<string, unknown> = {};
      // The members' switch comes first; Space turns it over. ⛔ The public switch alone would be refused by the form.
      out['switchAfterTabs'] = await tabTo(page, (d) => d.type === 'checkbox');
      out['switchFocused'] = await focusedName(page);
      const members = page.getByTestId('drive-target-reveal-members');
      if (!(await members.isChecked())) await page.keyboard.press('Space');
      out['membersOn'] = await members.isChecked();
      await tabTo(page, (d) => d.tag === 'textarea', 5, false);
      await page.keyboard.type('Synthetic web-audit rationale, keyboard only.');
      const submit = await tabTo(page, (d) => d.tag === 'button' && !/sign out/i.test(d.name), 10, false);
      out['submitAfterTabs'] = submit;
      out['submitFocused'] = await focusedName(page);
      const resp = page.waitForResponse((r) => r.url().includes('/admin/drive-target/visibility') && r.request().method() === 'PUT', { timeout: 10_000 }).catch(() => null);
      await page.keyboard.press('Enter');
      const r = await resp;
      out['putStatus'] = r?.status() ?? null;
      await page.waitForTimeout(800);
      out['focusAfterSave'] = await focusedName(page);
      out['statusText'] = (await page.locator('[role="status"]').allInnerTexts()).map((x) => x.trim()).filter(Boolean).slice(0, 5);
      out['completed'] = r?.status() === 200;
      return out;
    },
  },
  {
    key: 'nominee-bank-masking',
    route: '/p/$pariwarId/nominee-bank-masking',
    role: 'super_admin',
    holders: 'pariwar.manage_nominee_bank_masking → super_admin',
    trusteeOnly: false,
    path: (s) => `/p/${s.pariwarId}/nominee-bank-masking`,
    ready: '#nbm-rationale',
    journey: async (page) => {
      const out: Record<string, unknown> = {};
      out['radioAfterTabs'] = await tabTo(page, (d) => d.type === 'radio');
      out['radioFocused'] = await focusedName(page);
      // Arrow keys move between the radios of one group (and select).
      await page.keyboard.press('ArrowUp');
      out['radioAfterArrow'] = await page.evaluate(() => {
        const r = document.querySelector('input[type="radio"]:checked') as HTMLInputElement | null;
        return r === null ? null : `${r.value} (${r.labels?.[0]?.innerText.trim() ?? ''})`;
      });
      const daysEnabled = await page.locator('#nbm-days').isEnabled().catch(() => false);
      out['daysEnabled'] = daysEnabled;
      if (!daysEnabled) {
        await page.keyboard.press('ArrowDown');
        out['radioAfterSecondArrow'] = await page.evaluate(() => (document.querySelector('input[type="radio"]:checked') as HTMLInputElement | null)?.value ?? null);
      }
      if (await page.locator('#nbm-days').isEnabled().catch(() => false)) {
        await tabTo(page, (d) => d.tag === 'input' && d.type === 'text', 5, false);
        await page.keyboard.press('ControlOrMeta+A');
        await page.keyboard.type('45');
      }
      await tabTo(page, (d) => d.tag === 'textarea', 5, false);
      await page.keyboard.type('Synthetic web-audit rationale, keyboard only.');
      const submit = await tabTo(page, (d) => d.tag === 'button' && !/sign out/i.test(d.name), 10, false);
      out['submitAfterTabs'] = submit;
      out['submitFocused'] = await focusedName(page);
      const resp = page.waitForResponse((r) => r.url().includes('/nominee-bank-masking/schedule') && r.request().method() === 'PUT', { timeout: 10_000 }).catch(() => null);
      await page.keyboard.press('Enter');
      const r = await resp;
      out['putStatus'] = r?.status() ?? null;
      await page.waitForTimeout(800);
      out['focusAfterSave'] = await focusedName(page);
      out['completed'] = r?.status() === 200;
      return out;
    },
  },
];

const modes: Mode[] = ['zoom150', 'deuteranopia', 'protanopia'];
const results: Record<string, unknown> = {};

test.afterAll(() => {
  if (!existsSync(sessionsFile)) return;
  // A filtered re-run (WEB_AUDIT_ONLY) MERGES over the previous results; each entry keeps its own `ranAt`.
  let previous: Record<string, unknown> = {};
  try {
    previous = (JSON.parse(readFileSync(join(EVIDENCE, 'results.json'), 'utf8')) as { results: Record<string, unknown> }).results;
  } catch {
    previous = {};
  }
  Object.assign(results, { ...previous, ...results });
  writeJson(EVIDENCE, 'results.json', {
    story: '11b.8',
    task: '6.2 (AC7 (a)(b)(c)(d))',
    ranAt: new Date().toISOString(),
    data: 'SEEDED through the real API on a throwaway local database (one fresh random Pariwar, synthetic names): REAL code paths, SYNTHETIC rows',
    stack: 'REAL apps/api (buildServer, FakeWebAuthn passkey sign-in through the real routes) on :3300 + REAL apps/admin Vite dev server (/api proxied) + REAL Chromium; zoom / vision deficiency EMULATED',
    axeTags: AXE_TAGS,
    results,
  });
});

test('web audit — admin 11b routes', async ({ browser }) => {
  test.skip(!existsSync(sessionsFile), `needs the launcher's ${sessionsFile} (WEB_AUDIT_DIR) — see the header`);
  test.setTimeout(30 * 60_000);
  mkdirSync(EVIDENCE, { recursive: true });
  const only = (process.env['WEB_AUDIT_ONLY'] ?? '').split(',').filter(Boolean);
  for (const spec of ROUTES.filter((x) => only.length === 0 || only.includes(x.key))) {
    const s = readSessions();
    const path = spec.path(s);
    const r: Record<string, unknown> = { ranAt: new Date().toISOString(), route: spec.route, role: spec.role, holders: spec.holders, trusteeOnly: spec.trusteeOnly, state: 'REAL stack, SYNTHETIC seeded data' };
    results[spec.key] = r;
    try {
      // (a)(b)(c-dom)(d) at 1280
      {
        const { context, page } = await open(browser, VIEWPORTS['1280'], spec.role, path, spec.ready);
        r['h1'] = (await page.locator('main h1').first().innerText({ timeout: 2000 }).catch(() => '(no h1)')).trim();
        const walk = await keyboardWalk(page, 300, { dir: EVIDENCE, prefix: `${spec.key}.focus` });
        writeJson(EVIDENCE, `${spec.key}.focus-1280.json`, walk);
        r['a_keyboard'] = {
          stops: walk.forward.length,
          cycled: walk.cycled,
          shiftTabMatchesReverse: walk.backwardMatchesReverse,
          noVisibleIndicator: walk.noVisibleIndicator.map((x) => `${String(x.i)} ${x.tag} "${x.name}" (${x.outline})`),
          lowContrastIndicator: walk.lowContrastIndicator.map((x) => `${String(x.i)} ${x.tag} "${x.name}" (${x.outline}; ${String(x.outlineContrast)}:1)`),
          file: `${spec.key}.focus-1280.json`,
        };
        const o = await outline(page, join(EVIDENCE, `${spec.key}.aria-1280.yml`));
        r['b_outline'] = { ...o, file: `${spec.key}.aria-1280.yml` };
        const cs = await colourStatus(page);
        r['c_colourStatus'] = { chromaticCount: cs.chromatic.length, colourOnly: cs.colourOnly, chromatic: cs.chromatic };
        const axe = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
        r['d_axe'] = {
          violations: axe.violations.flatMap((v) =>
            v.nodes.map((n) => ({ rule: v.id, impact: v.impact ?? null, help: v.help, selector: n.target.map((x) => (Array.isArray(x) ? x.join(' >>> ') : String(x))).join(' '), html: n.html.slice(0, 300), summary: (n.failureSummary ?? '').replace(/\s+/g, ' ').slice(0, 400) })),
          ),
          incomplete: axe.incomplete.map((v) => ({ rule: v.id, nodes: v.nodes.length })),
          passes: axe.passes.length,
        };
        await context.close();
      }
      // (c) modes at 360 and 1280
      const shots: Record<string, unknown>[] = [];
      for (const vp of ['360', '1280'] as const) {
        for (const mode of modes) {
          const { context, page } = await open(browser, mode === 'zoom150' ? zoomed(vp) : VIEWPORTS[vp], spec.role, path, spec.ready);
          const file = `${spec.key}.${mode}-${vp}.png`;
          const shot = await modeShot(context, page, mode, join(EVIDENCE, file));
          shots.push({ mode, viewport: vp, cssViewportWidth: page.viewportSize()?.width, file, scrollWidth: shot.scrollWidth, clientWidth: shot.clientWidth, horizontalOverflow: shot.scrollWidth > shot.clientWidth, overflowingElements: shot.wide, deficiencyResetToNone: shot.deficiencyReset });
          await context.close();
        }
      }
      r['c_modes'] = shots;
      // The operator journey, keyboard only (LAST — it changes the data).
      if (spec.journey !== undefined) {
        const { context, page } = await open(browser, VIEWPORTS['1280'], spec.role, path, spec.ready);
        try {
          r['journey'] = await spec.journey(page, s);
        } catch (err) {
          r['journey'] = { completed: false, error: err instanceof Error ? err.message.split('\n').slice(0, 4).join(' ') : String(err) };
        }
        await context.close();
      } else {
        r['journey'] = spec.trusteeOnly ? 'n/a — trustee-only screen (DL2); no operator journey required' : 'n/a — read-only surface';
      }
    } catch (err) {
      r['error'] = err instanceof Error ? err.message.split('\n').slice(0, 6).join(' ') : String(err);
    }
  }
  // The strip under the OTHER holder: finance_officer reaches the same strip.
  {
    const s = readSessions();
    try {
      const { context, page } = await open(browser, VIEWPORTS['1280'], 'finance_officer', `/p/${s.pariwarId}/reconciliation-review`, 'h2:has-text("Sahyog totals for this Pariwar")');
      results['reconciliation-review-totals-strip.finance_officer'] = {
        role: 'finance_officer',
        stripText: (await page.getByRole('region', { name: 'Sahyog totals for this Pariwar' }).innerText()).replace(/\s+/g, ' ').trim(),
        axe: (await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze()).violations.map((v) => `${v.id} ×${String(v.nodes.length)}`),
      };
      await context.close();
    } catch (err) {
      results['reconciliation-review-totals-strip.finance_officer'] = { error: err instanceof Error ? err.message.slice(0, 300) : String(err) };
    }
  }
});
