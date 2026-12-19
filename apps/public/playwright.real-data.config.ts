// Story 11b.8 (Task 5.3; AC5, AC6; DL4) — the Playwright config of the REAL DATA TEST harness
// (`pnpm --filter @twt/public test:real-data`, with `REAL_DATA_POSTURE=i|ii`).
//
// ⛔ NOT part of per-PR CI: it needs the seeded API the Real Data world launcher
//   (`apps/api/tests/real-data-test/real-data-world.test.ts`) starts and its manifest — the harness fails loudly without them.
// ⭐ `testDir: 'tests/real-data-test'` + `testMatch: /\.pw\.ts$/` — ⛔ never collected by `test:a11y` (its own `testDir`) nor
//   by `vitest run` (which includes `*.test.ts` / `tests/integration/**/*.spec.ts` only).
// ⭐ `workers: 1`, `fullyParallel: false`, `retries: 0`: the measurements are sequential by design (one cold context per run,
//   one CPU throttle at a time), and a retry would re-run a breach until it went green — DL4 / AC5 forbid that.
// ⭐ Output under `.cache/real-data/` (git-ignored by the root `.cache/` rule).
// ⛔ No `console` here: this file sits outside the console carve-outs.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/real-data-test',
  testMatch: /\.pw\.ts$/,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  forbidOnly: Boolean(process.env['CI']),
  // Every page × 5 cold throttled runs × 2 viewports in one posture: hours, ⛔ minutes.
  timeout: 4 * 60 * 60_000,
  expect: { timeout: 30_000 },
  outputDir: '.cache/real-data/test-results',
  reporter: [['list']],
  use: { browserName: 'chromium', headless: true, actionTimeout: 15_000, navigationTimeout: 120_000, trace: 'off', screenshot: 'off', video: 'off' },
});
