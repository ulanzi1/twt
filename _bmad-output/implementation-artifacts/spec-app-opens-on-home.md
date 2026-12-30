---
title: 'The app opens on Home, not on the claim screen'
type: 'bugfix'
created: '2026-12-30'
status: 'done'
baseline_commit: 'c05eda1bc'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A signed-in member who reopens the app lands on the claim screen. The app starts at the path "/", eleven route groups have an `index` screen that answers to it, and the router takes the first by file order, `(claim)`.

**Approach:** Give "/" one owner of its own: a root `index` screen that sends on to the tabs. The login guard keeps deciding who sees what.

## Boundaries & Constraints

**Always:** every link the app already uses opens the same screen as before; the proof runs the router's own matching on the real list of files.

**Ask First:** renaming or moving any existing screen; any change to the login guard.

**Never:** new words; a change to the claim screens; a change to deep links.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected | Error Handling |
|---|---|---|---|
| Reopen, signed-in member | no link | Home | N/A |
| Reopen, signed out | no link | login, as today | N/A |
| Reopen, field worker | no link | the worker's home, as today | N/A |
| Opened by a link to a screen | poll, peer request | that screen | N/A |
| Any in-app link to a group | `/(claim)`, `/(polls)`, … | the same screen as before | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/app/_layout.tsx` -- root stack and `useRootGuard` (read, not changed, apart from one screen entry)
- `apps/mobile/app/*/index.tsx` -- the eleven screens that answer to "/"
- `node_modules/expo-router/build/fork/getStateFromPath-forks.js` -- `matchForEmptyPath`; equal matches keep file order
- `node_modules/expo-router/build/link/linking.js` -- `getInitialURL` falls back to the root path when no link opened the app

## Tasks & Acceptance

**Execution:**
- [x] `apps/mobile/app/index.tsx` -- redirect to `/(tabs)`
- [x] `apps/mobile/app/_layout.tsx` -- list `index` with its bar hidden
- [x] `apps/mobile/tests/unit/` -- "/" opens the root index, and every group link opens what it opened before; seen to fail without the new file
- [x] `friction-budget.md` (heading `**Story <one-word-id> disposition`), `deferred-work.md`, a sprint-ledger line

**Acceptance Criteria:**
- Given a signed-in member, when the app is started with no link, then Home is shown.

## Design Notes

Matching checked outside the app before this plan: on main "/" opens `(claim) > index`; with a root `index` it opens that, and the thirteen group and screen links tried open exactly what they did. Not chosen: renaming ten `index` screens (many links change), or rewriting only the launch link (an in-app "/" would still go to the claim screen).

## Verification

**Commands:**
- `env -u DATABASE_URL pnpm turbo run test lint typecheck --filter=@twt/mobile` -- expected: pass
- `env -u DATABASE_URL pnpm friction:check` after committing -- expected: pass
- CI on the pull request -- expected: every job green

**Manual checks:**
- Android emulator: reopen signed in (Home), reopen signed out (login), open a link to a poll (the poll).

## Spec Change Log

- 2026-12-30, review (patches, no loopback). The launch screen **steps back** in place of the planned redirect or `dismissTo`: a redirect left two Homes, `dismissTo` would clear every screen above the tabs. It waits for both session reads, has no animation, and comments that said "/" opens the claim screen are corrected. ⚠ Unchanged and pre-existing: while the app runs, expo-router gives "/" to the current section's own `index` first.

## Device pass

Android emulator, Hindi, development build, on the reviewed code: signed out, a fresh start shows login and one Back leaves the app; signed in, reopening shows Home and one Back leaves the app; a link to a poll opens it; a recorded cold start goes launch screen, blank, Home, with nothing sliding in. ⛔ Not run: iOS, a release build, a field-worker sign-in.

## Landing

2026-12-30: PR #449 LANDED on main by fast-forward, `c05eda1bc..1eaa9eeba`, 2 commits, `scripts/land.sh 449`; PR run `52795900822` 53/53 on attempt 1; `main`'s run `52798940686` 53/53 on attempt 2 (attempt 1: `test (bank-parsers)`, two 5,000-deposit tests of Story 7.17 over their limits; this change touches no file of that package). Not live: nothing is deployed.

## Suggested Review Order

**The fix**

- One owner for "/": it waits, then steps back
  [`app/index.tsx:19`](../../apps/mobile/app/index.tsx#L19)

- Listed with no bar and no animation
  [`app/_layout.tsx:259`](../../apps/mobile/app/_layout.tsx#L259)

**Proof**

- The router's own matching over the real files
  [`_router-match.cjs:39`](../../apps/mobile/tests/unit/_router-match.cjs#L39)

- Every group link opens what it opened before
  [`launch-route.test.ts:40`](../../apps/mobile/tests/unit/launch-route.test.ts#L40)

- Waits, steps back once, moves nothing when covered
  [`launch-route.test.ts:100`](../../apps/mobile/tests/unit/launch-route.test.ts#L100)
