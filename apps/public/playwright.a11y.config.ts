// Story 11b.8 (Task 3.2; AC2; DL3) — the Playwright config of the `a11y-axe` CI job (`pnpm --filter @twt/public test:a11y`).
//
// ⭐ `testDir: 'tests/a11y'` + `testMatch: /\.pw\.ts$/` — the job collects ONLY the axe suite (⛔ the Real Data harness, which
//   has its own config), and `*.pw.ts` stays out of `vitest run` (`vitest.config.ts` includes `*.test.ts` and
//   `tests/integration/**/*.spec.ts` only — ⛔ never name a Playwright file `*.test.ts`).
// ⭐ `workers: 1`, `fullyParallel: false`, `retries: 0`: ONE test loops every case, so exemption staleness is computed over
//   the WHOLE run in one process; a retry would re-run a red scan until it went green.
// ⭐ Output under `.cache/a11y/` (git-ignored by the root `.cache/` rule) — ⛔ Playwright's default `test-results/` is not.
// ⛔ No `console` here: this file sits outside the console carve-outs.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/a11y',
  testMatch: /\.pw\.ts$/,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  forbidOnly: Boolean(process.env['CI']),
  // The build + two server boots run in `beforeAll`; the one test sets its own (longer) timeout.
  timeout: 10 * 60_000,
  // The pages are server-rendered with no client script: a state is there on `load` or not at all.
  expect: { timeout: 3_000 },
  outputDir: '.cache/a11y/test-results',
  reporter: [['list']],
  use: { browserName: 'chromium', headless: true, trace: 'off', screenshot: 'off', video: 'off' },
});
