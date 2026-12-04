---
title: '3.16a-CF1 follow-ups — three tests wait for an effect that runs after the commit'
type: 'bugfix'
created: '2026-12-04'
status: 'done'
route: 'one-shot'
---

## Intent

**Problem:** Three open items after 3.16a-CF1 (1): (2) the mobile `wa-signup-step-render` AC8 test (red on `main` twice); the `field-worker-find-page` CR6 "hidden tab" test (red once); and seven admin tests that read `activeElement` right after a `findBy…` (unaudited). Each reads state that an EFFECT sets after the commit the test waited for, so the read can run first.

**Approach:** Test-only, two files, three waits. Wait for the announcement (`waitFor`), and wait for focus at two reads in the find-page file. The audit is done by measurement, not by reading: a scratch probe that lags React's scheduler (below) is run over both suites.

**Evidence, per item** (all local; nothing here is a `main` result):

| Item | Before | After |
|---|---|---|
| AC8 (mobile) | red on `main`: iOS leg run `46238068819`, android leg run `47084007477` attempt 2 (legs read from the job logs). Under full CPU load 3 of 3 runs failed on both legs; the probe fails it at 5, 15 and 40 ms. | 3 of 3 loaded runs passed (720 repeats); passes at 5, 15, 40 ms; file 80/80. `settle()` (the file's own idiom) does NOT fix it — the probe fails it at every lag. |
| CR6 find page, the hide read | red on `main` once: run `46927410134` attempt 1. Probe fails it at 5 ms (the exact line CI's message names). | passes at 5, 15, 40 ms; 3 runs of 1,500 idle repeats (see the commit); file 71/71. |
| CR6 find page, the Hide read | never red on `main`; the probe finds it at 5, 15 and 40 ms (`expected <body> to be <button>`). | passes at 5, 15, 40 ms. |
| the seven listed admin sites | not audited | none fails at 5, 15 or 40 ms. |

Both mutants (the page stops focusing Hide; the page stops returning focus to Show) fail all three CR6 focus tests; with the screen's announce call removed AC8 fails on both legs.

**The mechanism, as far as it is shown.** For the CR6 hide read, a trace (temporary logging, removed) under the lag shows: the tab hides while focus is still `<body>`; React flushes the pending "shown" effect (focus to Hide) and renders idle; `act` returns with focus on `<body>`; the test reads; THEN the idle effect that returns focus to Show runs. So the page recovers — it is the read that is early, not a product gap. The AC8 and Hide-read mechanism (a post-commit effect lagging `findBy…`) is read from the code and reproduced by the probe; it is not traced through React's internals.

**Not done — found by the probe, not fixed, not audited:**
- Admin, at 40 ms: 17 tests in 10 files fail and none is a focus read — `correction-chase-forms` (569, 588), `fee-bank-dates` 592, `field-worker-actions` 664, `fraud-investigation` 920, `ground-inspection-discrepancy` (795, 870, 895, 911, 940), `ground-inspection-page` (413, 436), `ground-inspection-questionnaire` 647, `memorial-takedown` 965, `nominee-bank-masking-page` 323, `nominee-declaration-route` 311 (and one test the parser could not place).
- Mobile, at 40 ms: 33 tests in 7 files fail, almost all `expected "spy" to be called with…` — the same announce-after-commit race: `known-people-find-render` (12), `known-people-screen-render` (8), `wa-signup-step-render` (7 more, in the `settle()`-based tests around lines 656–784), `assisted-step-render` (3), `home-prompt-cards-render`, `language-screen-render`, `nominee-link-find-render` (1 each). Baseline (no lag): 3,095 / 3,095. `ask()` in the AC8 file still resolves on the DOM node, not on the announcement, and is used by about 30 tests.
- The probe models ONE thing (React's `setImmediate` scheduler lagging timers). Zero failures under it is not proof of no flake; other kinds of timing are not covered.

## Probe recipe (scratch; not committed)

A setup file loaded before React, and a config that merges the package's own config with it:

```ts
// tests/zz-slow-scheduler-setup.ts  (apps/mobile: tests/unit/zz-slow-scheduler-setup.ts)
const ms = Number(process.env.SLOW_SCHED_MS ?? '5');
const realSetTimeout = globalThis.setTimeout.bind(globalThis);   // the REAL one: a test that installs fake timers must not freeze React
const realClearTimeout = globalThis.clearTimeout.bind(globalThis);
const g = globalThis as unknown as Record<string, unknown>;
g.setImmediate = (fn: (...a: unknown[]) => void, ...args: unknown[]) => realSetTimeout(() => fn(...args), ms);
g.clearImmediate = (id: ReturnType<typeof setTimeout>) => realClearTimeout(id);
```

`zz-vitest.slow.config.ts`: `mergeConfig(base, defineConfig({ test: { setupFiles: [<the setup file>] } }))`; run `SLOW_SCHED_MS=5 npx vitest run -c zz-vitest.slow.config.ts`. React's scheduler takes `setImmediate` when the module loads, so the override must come first. Calibration: the probe fails the pre-fix register-page test (`3782e31c^`), the pre-fix CR6 test and the pre-fix AC8 test at the lines CI named, and passes the fixed ones.

## Suggested Review Order

**The announcement wait (mobile)**

- The one changed assertion: waits for the box's announcement instead of reading it at once.
  [wa-signup-step-render.test.ts:589](../../apps/mobile/tests/unit/wa-signup-step-render.test.ts#L589)

- Where the announcement is spoken: an effect after the commit that shows the box.
  [whatsapp.tsx:185](../../apps/mobile/app/(signup)/whatsapp.tsx#L185)

**The focus waits (admin)**

- The "hidden tab" read: waits for the focus to return to Show, keeping the hide-right-after-show interleaving.
  [field-worker-find-page.test.tsx:840](../../apps/admin/tests/field-worker-find-page.test.tsx#L840)

- The Hide read: waits for focus to reach Hide after the digits appear.
  [field-worker-find-page.test.tsx:795](../../apps/admin/tests/field-worker-find-page.test.tsx#L795)

- The effect both reads wait on: Hide takes focus when shown, Show gets it back when idle.
  [CodeReveal.tsx:85](../../apps/admin/src/modules/field-workers/CodeReveal.tsx#L85)
