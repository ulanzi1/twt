// Story 11b.8 (Task 6; AC7; Row 74 (j)) — the Playwright config of the WEB AUDIT legs a machine can run
// (`pnpm --filter @twt/public exec playwright test -c playwright.web-audit.config.ts`).
//
// ⛔ NOT part of per-PR CI: the legs RECORD (focus lists, outlines, screenshots, equivalence) into the evidence folder; they
//   are re-runnable evidence, ⛔ a gate. The admin half needs a seeded API launcher that is ⛔ never committed (see the spec).
// ⭐ `testDir: 'tests/web-audit'` + `testMatch: /\.pw\.ts$/` — ⛔ never collected by `test:a11y` or `test:real-data` (their own
//   `testDir`s) nor by `vitest run`.
// ⭐ `workers: 1`, `fullyParallel: false`, `retries: 0`: sequential walks; a retry would hide a flaky result.
// ⭐ Output under `.cache/web-audit/` (git-ignored by the root `.cache/` rule).
// ⛔ No `console` here: this file sits outside the console carve-outs.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/web-audit',
  testMatch: /\.pw\.ts$/,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  forbidOnly: Boolean(process.env['CI']),
  timeout: 30 * 60_000,
  expect: { timeout: 10_000 },
  outputDir: '.cache/web-audit/test-results',
  reporter: [['list']],
  use: { browserName: 'chromium', headless: true, actionTimeout: 15_000, navigationTimeout: 60_000, trace: 'off', screenshot: 'off', video: 'off' },
});
