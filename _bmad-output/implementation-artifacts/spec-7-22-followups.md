---
title: '7.22 follow-ups: console and app repairs, two random test failures, row 7-29'
type: 'bugfix'
created: '2026-12-30'
status: 'done'
baseline_commit: 'e80e67cb4' # a4d3f57bd before the rebase onto af6629436
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Story 7.22's review and passes left small faults open (`deferred-work.md`), and two tests from other stories fail at random.

**Approach:** One branch, no story row, repairs each; a backlog row `7-29` is added for the poll notice. Decision `2026-12-30-740` holds the four approved staff sentences.

## Boundaries & Constraints

**Always:** staff words exactly as in `-740`; admin copy goes through `i18n-en.ts`; every repair gets a test seen to fail without it; `env -u DATABASE_URL` before any non-database test.

**Top-bar titles (hi / en):** `(claim)` दावा / Claim · `(signup)` पंजीकरण / Registration · `(membership)` सदस्यता स्थिति / Membership status (already in the app).

**Ask First:** any word not listed here or in `-740`; any server change beyond the threshold bound.

**Never:** change how the notice is sent (row 7-29); add a pop-up; add a migration; raise a test's time limit to hide its slowness.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected | Error Handling |
|---|---|---|---|
| Bar arrow on one poll | opened from the list | back to the list | N/A |
| Bar arrow, opened from a notification | no list behind | same as the screen's own back button | N/A |
| Decision withdrawn | Withdraw succeeds | status line: "The decision has been withdrawn." | refusal shown as today |
| Empty filtered or later page | 0 items, filter or offset set | "No polls to show here." | first unfiltered page keeps today's words |
| Question typed, no type | Save | "Pick the type of poll first." | nothing sent |
| Discard draft | press once | asks "Discard this draft? It cannot be opened again."; confirm is "Discard draft" | "Go back" keeps the draft |
| Huge threshold | above 2147483647 | refused as a validation error | never a 500 |
| Sign out, then sign in | same browser tab | nothing read by the earlier person is shown | failed sign-out drops nothing |

</frozen-after-approval>

## Code Map

- `apps/mobile/app/_layout.tsx` -- root stack; `(claim)`, `(signup)`, `(membership)`, `(polls)` are unlisted, so the bar shows the folder name
- `apps/mobile/app/(polls)/` -- `_layout.tsx` sets the outer title; `index.tsx` and `[surveyId].tsx` hide inner headers
- `apps/mobile/app/(offers)/_layout.tsx` -- pattern: a group with its own headers
- `apps/admin/src/routes/RootLayout.tsx` (`onLogout`, drops three keys) and `routes/LoginPage.tsx` (`onSuccess`, ~139)
- `apps/admin/src/modules/surveys/` -- `PollDecision`, `SurveysPage`, `derive.ts`, `SurveyEditor`, `shared.tsx` (`AskFirst`), `i18n-en.ts`
- `packages/contracts/src/surveys/dto.ts` -- `response_threshold`, lines 162 and 183; `openapi/v1.yaml` is generated
- `apps/admin/tests/bank-statements.test.tsx` -- ~468, focus read without waiting
- `packages/platform-adapters/tests/identity-document-storage/adapters.test.ts` -- ~118, three module reloads inside one 5 s test

## Tasks & Acceptance

**Execution:**
- [x] `apps/mobile/app/_layout.tsx` (or the group layouts), `packages/i18n/locales/{en,hi}` -- titles for the three groups
- [x] `apps/mobile/app/(polls)/` -- the bar arrow does what the screen's back does
- [x] `RootLayout.tsx`, `LoginPage.tsx` -- drop every cached read but the session's, after checking no screen relies on one surviving; sign-in too, for a session that expired
- [x] `apps/admin/src/modules/surveys/` -- the four sentences; `AskFirst` for discard
- [x] `dto.ts` -- upper bound on both fields; regenerate OpenAPI
- [x] `bank-statements.test.tsx` -- wait for the focus
- [x] `adapters.test.ts` -- one storage instance, `download` mocked per call, no reload
- [x] `sprint-status.yaml`, `epics.md` -- row `7-29`: unsent poll notice is found and sent; notice also in Hindi; a pop-up ("Vote now" / "Later", once per poll, main tabs, words not yet approved; `-740` dated line)
- [x] `friction-budget.md`, `deferred-work.md` -- disposition; mark closed items

**Acceptance Criteria:**
- Given any screen of claim, joining, membership or polls, when it is shown, then the top bar never shows a bracketed folder name.

## Verification

**Commands:**
- `env -u DATABASE_URL pnpm turbo run test lint typecheck --filter=@twt/admin --filter=@twt/mobile --filter=@twt/contracts --filter=@twt/platform-adapters --filter=@twt/i18n --continue` -- expected: all pass
- `env -u DATABASE_URL pnpm microcopy:check && env -u DATABASE_URL pnpm survey-advisory:check` -- expected: pass
- the OpenAPI determinism check -- expected: pass
- CI on the pull request -- expected: every job green

**Manual checks:**
- Emulator, Hindi, font 1.0 and 2.0: the top bar and its arrow on the four groups.

## Spec Change Log

- 2026-12-30, review (patches, no loopback). The Code Map's `(offers)` pattern was built first and dropped: on iOS the first screen of a nested stack has no arrow. `(membership)` and `(polls)` now have no `_layout.tsx`; their screens sit in the root stack. Also: the session read is emptied at sign-out and at sign-in; the withdrawn line goes once any other decision exists; "No polls to show here." only for a list that was read; the discard question closes when the draft changes.

## Device pass

Android emulator, Hindi, font 1.0 and 2.0, development build: claim, joining, membership status, polls list and one poll each show one titled bar; the arrow on a poll goes to the list, then to Panchayat, as the phone's Back does. ⛔ Not run: iOS, TalkBack, a release build.

## Landing

2026-12-30: PR #448 LANDED on main by fast-forward, `af6629436..ccac91ee0`, 6 commits, `scripts/land.sh 448`; PR run `52783719365` 53/53 on attempt 1; `main`'s run `52786928069` 53/53 on attempt 1. Not live: nothing is deployed.

## Suggested Review Order

**App: one bar, native arrow**

- No group layout for membership or polls, so the arrow works on both platforms
  [`app/_layout.tsx:264`](../../apps/mobile/app/_layout.tsx#L264)

- Claim and joining get a title in place of the folder name
  [`app/_layout.tsx:261`](../../apps/mobile/app/_layout.tsx#L261)

- The only new member words
  [`hi/common.json:601`](../../packages/i18n/locales/hi/common.json#L601)

**Console: one tab, two people**

- Sign-out drops every read, the session's too
  [`hooks.ts:59`](../../apps/admin/src/api/hooks.ts#L59)

- Sign-in empties them, and waits for the session
  [`hooks.ts:71`](../../apps/admin/src/api/hooks.ts#L71)

- Leaves the page first, so nothing asks again
  [`RootLayout.tsx:79`](../../apps/admin/src/routes/RootLayout.tsx#L79)

- The one place sign-in uses it
  [`LoginPage.tsx:140`](../../apps/admin/src/routes/LoginPage.tsx#L140)

**Polls console: the four sentences**

- Said only while no other decision exists
  [`PollPanel.tsx:91`](../../apps/admin/src/modules/surveys/PollPanel.tsx#L91)

- Only of a list that was read
  [`SurveysPage.tsx:82`](../../apps/admin/src/modules/surveys/SurveysPage.tsx#L82)

- Asks before discarding; asks afresh if the draft changes
  [`DraftForm.tsx:88`](../../apps/admin/src/modules/surveys/DraftForm.tsx#L88)

- The type is named as what is missing
  [`derive.ts:193`](../../apps/admin/src/modules/surveys/derive.ts#L193)

**Contract**

- The column's own limit
  [`dto.ts:145`](../../packages/contracts/src/surveys/dto.ts#L145)

**Tests**

- Waits for the focus
  [`bank-statements.test.tsx:469`](../../apps/admin/tests/bank-statements.test.tsx#L469)

- One mock and one import; no reload inside a test
  [`adapters.test.ts:23`](../../packages/platform-adapters/tests/identity-document-storage/adapters.test.ts#L23)

- One tab, two people
  [`session-reads-reset.test.tsx:119`](../../apps/admin/tests/session-reads-reset.test.tsx#L119)

- Every group is titled or hidden
  [`top-bar-titles-render.test.ts:81`](../../apps/mobile/tests/unit/top-bar-titles-render.test.ts#L81)
