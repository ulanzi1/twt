---
title: '3.16a-CF1 (1) — the register page test waits for the heading to take focus'
type: 'bugfix'
created: '2026-12-04'
status: 'done'
route: 'one-shot'
---

## Intent

**Problem:** `field-worker-register-page.test.tsx` ("a 201 shows the returned field_worker_id … the heading takes focus") read `document.activeElement` straight after `await findByTestId('fw-register-done')`. The page focuses that heading in an effect that runs after the commit, so on a loaded machine the read ran first and saw `<body>` (red on `main`'s `ci.yml`, runs `47084007477` and `47195942818`).

**Approach:** Test-only. Wait for the focus with `waitFor`, the shape `field-worker-register-previous.test.tsx` already uses, and write the assertion as `expect(document.activeElement).toBe(heading)` so a failure prints the right way round (the record had read the old backwards message as "saw the `<h2>` instead of `<body>`").

**Evidence:** Idle, the old assertion passed 400 / 400. With every core busy (16 spinners on 8 cores), it failed in 2 of 3 runs of 150 repeats, with CI's exact message; the `waitFor` form passed 3 of 3 (450 repeats). With the page's `focus()` call removed, the new test still fails (waits ~1 s, then `expected <body> to be <h2>`). The mechanism — the effect running after `findBy…` resolves — is inferred from this, not traced in React.

**Not done:** `3.16a-CF1` is NOT closed. Its item (2) (`apps/mobile/tests/unit/wa-signup-step-render.test.ts` AC8) is untouched, and (1)'s "Closed by" waits for `main`'s CI after this lands. About 7 other admin tests read `activeElement` synchronously right after a `findBy…` (heuristic scan; some focus from click handlers and are not exposed) — not audited.

## Suggested Review Order

**The fix**

- The one changed assertion: waits for focus, argument order corrected, comment states the evidence and what is only inferred.
  [field-worker-register-page.test.tsx:142](../../apps/admin/tests/field-worker-register-page.test.tsx#L142)

**What it waits for**

- The effect that focuses the heading once `done` is set — passive, so it runs after the commit.
  [RegisterFieldWorkerPage.tsx:58](../../apps/admin/src/modules/field-workers/RegisterFieldWorkerPage.tsx#L58)

**The precedent it follows**

- The same wait, added after one red in a full-suite run, for the "not registered yet" line.
  [field-worker-register-previous.test.tsx:95](../../apps/admin/tests/field-worker-register-previous.test.tsx#L95)
