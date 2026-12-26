---
baseline_commit: e34e308eb
---
# Story 13.7a: A Member the Trust Has Removed Cannot Invite from the App

Status: done

<!-- v1.0 — 2026-12-26 by bmad-create-story in worktree `.claude/worktrees/13-7a-removed-member-cannot-invite`, branch
`story/13-7a-removed-member-cannot-invite`, on `origin/main` `c86fe164b`. v1.2 — validated by a second pass, 2026-12-26 (read from the code; no tests run).

NUMBERS (read 2026-12-26 over the local worktrees — RE-READ before every commit; the later lander renumbers):
  · Decisions: 6.22c's branch holds `-651`, 7.12's holds `-652`; `-653` is THIS story's entry (committed, not pushed) => next >= `-654`.
  · Ledger letter: `2026-12-26k` is on `main`; this story holds `2026-12-26l`, `m`, `n`, `s` and `aj`.
  · Migration: none. Roster row: none. Permission key: none. Member words: none new.

Glyph: `⛔` NEGATES the words after it (repo convention). Cite `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` and the
roster by id / row key, never by line number. -->

## Story

As **the Trust**,
I want **the app to stop offering "Invite a colleague" to a member the Trust has removed, and to offer it again if they are restored**,
so that **nobody who is no longer part of the Trust asks others to join it in the Trust's own words.**

## The ruling (quote it, do not paraphrase)

`2026-12-25-650`, **Trustee-ratified** (DR + KB), option A as put:

> *"**A removed member cannot invite from the app.** The Home line "Invite a colleague" and the Home card "Invite your colleagues to join" are not
> shown to them, and the invite screen gives them nothing to send. If the Trust restores them, all of it comes back."*

- **Accepted cost, as put:** *"They are not told why it has gone. A member who was removed wrongly loses it until they are restored. It cannot stop a
  person from writing their own message to a colleague; it only stops the app from helping."*
- **"Removed"** is `-584`'s recorded reading: moderation status `terminated`; a restoration ends it.
- **Not covered by the ruling, so not changed here:** a SUSPENDED member · the news feed, survey list and fee cards (`-618` Q3 A) · what a link holder
  is told about an inviter later removed (13.7-C1, Story 13.8) · a field worker's own code message (`lib/field-worker-share.ts`) · a member whose death
  is reported (`-640` QE11 A) · any words telling the member why.

## Policy meaning (AI-10-1)

This story CHANGES a predicate on what a member can do. In the member's terms:

> **"If the Trust removes you, the app no longer offers you a way to invite colleagues. If the Trust takes you back, it does again. If you are only
> suspended, nothing changes. And you can invite once you have finished joining."**

**Checked against the Niyamavali (2026-12-26): consistent.** The termination clause ends *"all membership privileges and authenticated member access"*
while keeping the record. It does not name inviting; the rule comes from `-650`, not from the Niyamavali (a rulebook, not ratified text). A suspension is
not a termination, and the suspended half is pinned by a test (AC2).

## What is true today (traced on `c86fe164b`)

| Place | Today, for a removed member | This story |
|---|---|---|
| Home line — `components/invite/InviteTeachersEntry.tsx` | Shown: checks only "has joined" and "no death report" | Hidden |
| Home card (b) — `lib/home-cards.ts` `applicableCards` | Shown when `hasWorkplace`; that flag does not depend on removal, nor on having joined | Hidden, for both |
| Invite screen — `app/(settings)/invite-teachers.tsx` | Opens; the message without a link can be sent | Nothing to send; goes back to Home |
| The personal link — `packages/domain/src/member/invite-link.ts` | Already refused (`isInvitingMember` → `isMemberRemoved`) | Unchanged |
| Find screen, "Not members yet — invite" — `app/(life-events)/known-people-find.tsx` | Already unreachable: the contacts match answers 403 (`isKnownPeopleUser`) | Unchanged |

These are the only two callers of `lib/invite-share.ts` (`InviteChannels.tsx` and the find screen), so there is no fourth place.

⚠ **A trap in the existing design.** Home's prompts are read when Home mounts and after some writes, and **never again**: the app wires no
`focusManager`, and `lib/query-client.ts` turns the re-reads off. An app process can live for days. Without AC5, a removed member would keep the line and
the card, and a restored member would not get them back, until the app is restarted. The invite screen has the same gap: it would ask once, on opening, and every
message sent takes the member out to WhatsApp and back.

## Decisions

### Q1 — ANSWERED A by BigDev, 2026-12-26 (`2026-12-26-653` item 1)

**Asked:** should Home card (b) and the invite screen also be closed to someone who has not finished joining? This is deferred item **13.7-C5** (owner
BigDev; trigger *"the next change to the home cards"*). The Home line is already hidden from them (`-640` QE4 A), but the card still reached them once they had
given a workplace, with a message saying *"here we … help each other"*.

- **A — CHOSEN.** `canInvite` = has joined AND is not removed. The card, the screen and the line follow one rule. *Cost, accepted:* a person part-way
  through joining no longer sees that card until they finish.
- B — refused. `canInvite` = is not removed; 13.7-C5 stays open.

It is BigDev's, not the Panel's: nothing ratified gives an invite to a person who has not joined, and `-650` does not cover them.

### Build decisions made here (the author's; BigDev may overturn any of them)

- **BD1 — one new fact, `canInvite`, on the Home prompts read** (`GET /api/v1/member/known-people/prompts`). Home already makes that read, it answers 200
  to any member session, and the card is already built from it. ⛔ Put on `POST …/invite-link`: that answer is `null` for every reason and must never say
  which (its contract), and it writes a row. ⛔ Put on the fee cards' read: a different question.
- **BD2 — `hasWorkplace` keeps its meaning.** The card's condition becomes `hasWorkplace && canInvite`. ⛔ Make `hasWorkplace` false for a removed member.
- **BD3 — the invite screen sends a removed member back to Home, without words.** The ruling adds no words and accepts that they are not told.
- **BD4 — no answer means nothing to send.** The screen offers the channels only on `canInvite === true`. While the answer is loading it shows the
  spinner; if the read failed with no earlier answer, it shows the existing *"Could not load. Please try again."* and *"Try again"*. In practice an ordinary member
  sees neither: they come from Home, which already holds the answer, and that answer survives a failed re-read — so inviting offline still works.
- **BD5 — Home AND the invite screen re-read the prompts when they gain focus and when the app returns to the front** (`-653`, dated line), through ONE hook. The shape is `useJoiningNextStepQuery`'s: the foreground listener lives inside the focus effect.
- **BD6 — card (b)'s two buttons get the wrapping shape** (13.7-CR2-W1; its trigger is this change too).

### Costs, named (none of them a silent gap)

1. An answer already held as `true` stays in use while a re-read is running, while re-reads keep failing (offline), and while the screen simply stays in front (nothing
   asks again until the member leaves the app or the screen). A member removed in that time can still send until one read succeeds. This is the kind of cost `-621` accepted for the fee cards.
2. A member removed while the find screen's list is already on their screen can still tap *Invite* there until they leave it.
3. A message already handed to WhatsApp, SMS or another app cannot be called back.

## Acceptance Criteria

**AC1 — the server's one answer.** `GET …/known-people/prompts` carries `canInvite: boolean`. It is `false` for a member who is removed, for a person who has not finished joining (`NOT_JOINED_STATES` — Q1 A), and
for a member row that is not in the session's Pariwar. "Removed" is the ONE predicate, `notRemovedSql` (`moderation/removed.ts`). ⛔ A second copy of "terminated". ⛔ A second query: it is a
column of the existing `me` CTE. The answer never says why.

**AC2 — who is unchanged.** `canInvite` is `true` for a member who was never moderated, who is SUSPENDED, or who was removed and then RESTORED. No other prompts flag changes for anyone.
A withdrawn member, a member in renewal grace and a member with a standing death report get the same `canInvite` as any other member who was not removed: their own rules (`-640` QE4, QE5, QE11) are not touched.

**AC3 — the Home line.** *"Invite a colleague"* shows only when its two existing conditions hold AND the prompts answer says `canInvite: true`. Loading, or failed with no data: not
shown. It makes no request of its own; it watches the answer Home's card container reads.

**AC4 — the Home card.** Card (b) applies only when `hasWorkplace && canInvite`. For a removed member with a workplace, Home shows no reminder card in its place. Every other card, the order and the dismissals are unchanged.

**AC5 — it changes without a restart.** When Home gains focus, or the app returns to the front with Home focused, the prompts are read again. So a removal takes the line and
the card away, and a restoration brings both back. A second call joins a read already running. There is no read before the session has loaded, and Home STARTS none while
the workplace question's answer is in flight (that answer re-reads the prompts itself when it settles). A failed re-read keeps the last answer.

**AC6 — the invite screen.** It asks the server again when it opens, when it gains focus and when the app returns to the front with it focused (BD5).
- `canInvite: true` → exactly today's screen, words and channels.
- `canInvite: false` → no preview, no channel buttons, no message; while the screen is focused it leaves for Home with `dismissTo('/(tabs)')`. If the answer was already known when the
  screen opened, `POST …/invite-link` is not called.
- An answer that turns from `true` to `false` while the screen is open does the same. A re-read in flight, or one that failed, leaves the channels as they are: they are ⛔ remounted.
- No answer yet → the labelled spinner. Failed with no data → the existing error line (announced) and *"Try again"*, which stays mounted and disabled while the retry runs.

**AC7 — nothing else moves.** `invite-link.ts`, the find screen, the `/invite` landing, `lib/invite-share.ts`, the field worker's message and every word in `known_people.json` / `workplace.json` are unchanged.

## Tasks / Subtasks

- [x] **Task 0 — decisions first (before any code)**
  - [x] 0.1 Q1 is answered (A) and recorded with BD1–BD6 as author-commit `2026-12-26-653`, committed ALONE (`970cab726`). Re-read the number before landing.
  - [x] 0.2 `pnpm install` in this worktree (it has no `node_modules`).
- [x] **Task 1 — domain (AC1, AC2)** — `packages/domain/src/member/known-people-prompts.ts`
  - [x] 1.1 Add `readonly canInvite: boolean` to `KnownPeoplePrompts`; `canInvite: false` in `NONE` (no member row in this Pariwar).
  - [x] 1.2 In the `me` CTE add ONE column, whole:
        ``(m.state NOT IN (${notJoined}) AND ${notRemovedSql(sql`m.pariwar_id`, sql`m.member_id`)}) AS can_invite``, with `notJoined` built from `NOT_JOINED_STATES` by `sql.join`, as `terminal` is.
        Import the constant from `./joining-next-step.js`, ⛔ retype the two states. No new import cycle: only the `member/index.ts` barrel imports this file, and `invite-link.ts` already imports both.
        Add `me.can_invite` to the outer SELECT and `can_invite: boolean` to the row type; return `canInvite: row.can_invite === true`.
  - [x] 1.3 Import `notRemovedSql` by relative path from `./moderation/removed.js`, ⛔ the `moderation/index.ts` barrel (`removed.ts` header: cycles).
  - [x] 1.4 Correct the header: the workplace flags still do not depend on removal; `canInvite` does (`-650`).
- [x] **Task 2 — contract and API (AC1)**
  - [x] 2.1 `packages/contracts/src/members/known-people.ts`: `canInvite: z.boolean()` in `KnownPeoplePromptsResponse` (strict); say in its doc that `false` never says why.
  - [x] 2.2 `apps/api/src/modules/known-people/handlers.ts`: pass `canInvite` in `prompts()` (the mapping is written field by field). Correct the comments there and in `routes.ts`, whose
        *"Re-examination trigger"* asks for a look whenever a flag is added: `canInvite` is not a people-who-know-me flag, it discloses nothing about another person, and it is gated inside the read.
  - [x] 2.3 `openapi/v1.yaml` does not list this route today. Run the emit script and commit only what it changes (expected: nothing).
- [x] **Task 3 — Home (AC3, AC4, AC5)**
  - [x] 3.1 `apps/mobile/components/known-people/useKnownPeopleQueries.ts`: extract the prompts query's options into one exported helper. `useKnownPeoplePromptsQuery` stays as it is for `posting.tsx` and `nominees.tsx`. Add
        `useKnownPeoplePromptsAnswer()` — watches only: the SAME options with `enabled: false`. ⚠ It must carry `KNOWN_PEOPLE_CACHE_OPTIONS`: a watcher with the default `gcTime` (7 days) would let the answer be written to the phone's disk cache.
  - [x] 3.1a NEW FILE `apps/mobile/components/known-people/useHomePromptsQuery.ts` — `useHomePromptsQuery(paused = false)`: the query plus BD5's re-read, `useFocusEffect` → `refetch({ cancelRefetch: false })`, with the `AppState` listener inside the effect.
        Guard on the session being ready (TanStack's `refetch` ignores `enabled`) and on `paused` through a ref. ⛔ Put it in `useKnownPeopleQueries.ts`: that module would then import `expo-router` and `react-native`, and
        `known-people-hooks`, `known-people-requests-pages` and `nominee-links-hooks` (`tests/unit`) load it for real with neither mocked.
  - [x] 3.2 `components/home/HomePromptCards.tsx`: use `useHomePromptsQuery(answering)` (declare `answering` before it). Reason for the pause: a re-read that lands mid-answer can take the workplace question off the screen, and the
        next card then shows with *"Not now"* disabled until the answer ends. It is only until then (`answer()` always ends in `onBusyChange(false)`, unmounted or not), and nothing is lost by waiting: the answer re-reads the prompts itself.
        A re-read already running when the member presses is ⛔ stopped (accepted).
  - [x] 3.3 `lib/home-cards.ts`: `if (p.hasWorkplace && p.canInvite)`.
  - [x] 3.4 `components/invite/InviteTeachersEntry.tsx`: add `useKnownPeoplePromptsAnswer().data?.canInvite !== true` to the early return, and update the header (three answers now, still no request). ⛔ `useFocusEffect`, `AppState` or `refetch(` anywhere in this file, its COMMENTS included: a test scans the raw source.
  - [x] 3.5 BD6: both buttons in `components/workplace/InviteColleaguesCard.tsx` take the house wrapping shape (`height="auto"`, `minH={56}`, `py="$2"`, `noTextWrap`, `accessible`, `accessibilityLabel`, a `<Text shrink={1} text="center">` child), as in `InviteLandingSlot.tsx`.
- [x] **Task 4 — the invite screen (AC6)** — `app/(settings)/invite-teachers.tsx`
  - [x] 4.1 Read `useHomePromptsQuery()` in the screen (never paused). It shares Home's key, so a held answer shows at once, `staleTime: 0` re-asks on opening, and it re-asks when the member comes back from WhatsApp. Home underneath is not focused, so it does not ask too.
  - [x] 4.2 Decide on `data?.canInvite`, ⛔ `status` or `isError` alone (TanStack keeps `data` through a failed re-read). Mount `<InviteChannels/>` only on `true`: its hook is what calls `POST …/invite-link`.
  - [x] 4.3 On `false`: render nothing to send, and call `router.dismissTo('/(tabs)')` from a `useFocusEffect` (⛔ a plain effect: a copy of the screen underneath another would pop the wrong one). ⛔ `'/'`: it resolves to `(claim)/index`. Precedent: `app/(identity)/send-photos.tsx`.
  - [x] 4.4 Loading: `<Spinner accessibilityLabel={t('loading')} />`. Failed with no data: `AnnouncedText kind="error"` with `t('error.load')`, and a `t('retry')` button. ⚠ A retry of a query with no data resets it to `pending`, so a row keyed on `isError` disappears under the finger: hold a local `retrying` flag (the find screen's shape).
- [x] **Task 5 — tests** (table below), then mutate every leg you call "proven RED".
- [x] **Task 6 — verify.** Root gates outside turbo (`pnpm microcopy:check`, `microcopy:test`, `friction:check`, `friction:test`); `env -u DATABASE_URL pnpm turbo run lint typecheck test`; the live-DB legs on a throwaway `postgres:16.16-alpine`; the emulator pass (run it, do not ask):
      a person who has not finished joining, with a workplace → no card; removed member with a workplace → no line, no card, the screen opened by its address goes to Home; restore them, send the app to the back and bring it to the front → both return (⛔ press *"Not now"* on card (b) before this: it hides the card for 30 days on that phone); removed while the invite screen is open, go to WhatsApp and come back → Home; a suspended member unchanged; card (b) in Hindi at 2× font. Record what was and was not seen.
- [x] **Task 7 — records**
  - [x] 7.1 `deferred-work.md`: dated lines on 13.7-Q1 (built), 13.7-C5 (closed by Q1 A, once built) and 13.7-CR2-W1 (done). Existing text is not rewritten.
  - [x] 7.2 `epics.md`: a dated line under Story 13.7 naming `-650` and this row.
  - [x] 7.3 `docs/invite-philosophy.md`: one line under "What the app never does" — it never offers inviting to a member the Trust has removed. `friction-budget.md`: a disposition (no new friction).
  - [x] 7.4 Update the header of `moderation/removed.ts`: its list of readers gains the invite. Then the ledger and the row.

### Review Findings

`bmad-code-review 13.7a`, 2026-12-26, on the branch rebased onto `origin/main` `e34e308eb`. Three read-only layers (Blind Hunter, Edge Case
Hunter, Acceptance Auditor with the load-bearing-invariant checklist). No decision for BigDev or the Panel. All six are low.

- [x] [Review][Patch] A re-read on focus or return to front replaces the "Could not load" line and "Try again" with the spinner; only the button's own retry holds the row (AC6, Task 4.4) [`apps/mobile/app/(settings)/invite-teachers.tsx:51`]
- [x] [Review][Patch] The loading spinner's label is on a View that is not an accessibility element, so it is never announced; `app/(signup)/assisted.tsx` passes `accessible` for this reason (checklist family 13 (a)) [`apps/mobile/app/(settings)/invite-teachers.tsx:76`]
- [x] [Review][Patch] The header still reads "Invite a colleague" for a removed member (spinner, error, and before leaving), against the completion note that they see no invitation flash by [`apps/mobile/app/(settings)/invite-teachers.tsx:86`]
- [x] [Review][Patch] The Home comment above the invite line says "Home's own two reads"; there are three, and it is also absent for a removed member [`apps/mobile/app/(tabs)/index.tsx:137`]
- [x] [Review][Patch] The disposition says a person who has not finished joining no longer sees "Invite a colleague"; that line was already hidden from them (`-640` QE4 A) [`friction-budget.md`, Story 13.7a item 1]
- [x] [Review][Patch] The records cite commit SHAs from before the rebase (`970cab726`, `5f609efcf`, `537801be4`) with no SHA map, and do not say the recorded runs were on the old base; the NUMBERS block omits ledger letter `s` [this file; `sprint-status.yaml`]

**Over the fix diff** (the same three layers on the patches; everything low), all applied:

- [x] [Review][Patch] The new re-read legs asserted the button and not the error line, so hiding the line passed them.
- [x] [Review][Patch] The `Stack.Screen` mock could not tell `title: undefined` (the header shows the route name) from `''`.
- [x] [Review][Patch] The first fix showed and spoke a failure from BEFORE the screen opened (the query is Home's too) while the screen's own read ran; the row now counts from `openedAt`.
- [x] [Review][Patch] Task 4.4 says to hold a local `retrying` flag. **Dated note, 2026-12-26:** the flag is gone. The row stands on `isError` or a failure counted since the screen opened (`errorUpdateCount`, which survives TanStack's reset to `pending`), and the button is disabled on `isFetching`, so it covers the hook's own re-reads as well as the button's.
- [x] [Review][Defer] The link spinner `invite-waiting` has a label and no `accessible` [`apps/mobile/components/invite/InviteChannels.tsx`] — deferred, from Story 13.7 (13.7a-CR-W1).
  **Dated line, 2026-12-26:** fixed in this story after all (BigDev: *"yes, add it to the PR"*), `c5a77ae74`; the leg goes red without it.

**Dismissed, 11:** a member named by a death claim still sees card (b) (`-640` QE11 A: *"today's card and message stay"*) · `canInvite` is `true` for a withdrawn member (AC2, `-653`) · the strict schema across versions (Dev Notes; nothing is live) · an answer held as `true` (cost 1) · an endless spinner when signed out (the root guard goes to the login) · the screen reads while Home is paused (Task 4.1) · a paused read is dropped (every outcome of the answer re-reads) · a re-read can change the card under a finger (only when the server's state changed; BD5) · the entry needs the card container to fetch (Home always draws both) · one read per focus (Dev Notes) · a return to the front joins a read already running (AC5).

**What was run.** On the rebased tree, before the patches: lint; typecheck 21 / 21; mobile 4 060; API 1 721 + the fence = 1 722 (`DATABASE_URL` unset); the microcopy and friction gates. One whole `turbo run lint typecheck test` stopped at 74 / 79 for lack of memory, so the rest ran one package at a time. After the patches: mobile typecheck and lint, mobile 4 063, `microcopy:check`, `friction:check`; 8 mutants over the patched screen, all red. ⛔ Run: the admin and jobs unit tests, any live-database leg, and the emulator — the header title and the spinner's label were ⛔ seen on a device.

### SHA map (rebase onto `origin/main` `e34e308eb`, 2026-12-26)

The records above and the sprint-status lines written before this review cite the branch's commits as they were on `c86fe164b`. The diffs are unchanged (checked file by file; the `-653` entry byte-identical). `baseline_commit` was `c86fe164b`.

| Before | After |
|---|---|
| `970cab726` | `9460246c6` |
| `2d551f556` | `78475921d` |
| `5f609efcf` | `fd2f36230` |
| `814331776` | `2b42796e3` |
| `537801be4` | `2453b23d1` |
| `c431b0889` | `f50bf2f02` |

## Tests

| File | Legs |
|---|---|
| `packages/domain/tests/integration/member/known-people-prompts.spec.ts` (live DB) | Extend the 3.14b leg: removed → `canInvite: false` with `hasWorkplace: true`; suspended → `true`; removed then restored → `true`; never moderated → `true`; another Pariwar's member → `false`. ⚠ About a dozen legs compare the WHOLE object with `{ ...NONE, … }` and now need `canInvite: true`: add one named base for "a member", ⛔ loosen them to `toMatchObject`. The `withdrawn` / `anonymized` leg says "all false"; `canInvite` is `true` there (AC2), so retitle it. Q1 A: `pending-kyc` and `pending-fee`, each WITH a workplace posting → `canInvite: false`, `hasWorkplace: true` |
| `apps/api/tests/integration/known-people/known-people.spec.ts` | In the 3.14b leg: `canInvite` `true` before, `false` after the removal, `true` after a `member.moderation.restored` event; the suspended member `true`. Q1 A over HTTP: the leg that loops over `pending-fee`, `lock-in`, `active-in-grace`, `withdrawn` also asserts `canInvite` — `false` for `pending-fee`, `true` for the other three |
| `apps/api/tests/integration/workplaces/workplaces.spec.ts` | The exact-body prompts leg gains `canInvite: true` |
| `packages/contracts/tests/members-workplace-curation.test.ts`, `packages/api-client/tests/workplace-curation-client.test.ts` | The exact key set and the fixtures; a body without `canInvite` is refused |
| `apps/mobile/tests/unit/home-cards.test.ts` | `hasWorkplace` with `canInvite: false` → no card; with `true` → `invite`; all flags with `canInvite: false` → the order without `invite`. `NONE` gains `canInvite: false`, `ALL` gains `true`, and the "each flag alone" leg's `hasWorkplace` case needs `canInvite: true` |
| `apps/mobile/tests/unit/home-prompt-cards-render.test.ts` | Card (b) absent on `canInvite: false`. This file mocks the hooks AND all of TanStack Query, so it can prove what is drawn and ⛔ the re-read. Mock `useHomePromptsQuery` at its new path, recording the `paused` it is given: `true` while an answer is in flight, `false` once it settles. The legs that expect card (b) (`hasWorkplace: true`: the failed background refetch, the order, *(b) "Invite"*) need `canInvite: true` |
| **NEW** `apps/mobile/tests/unit/home-prompts-query.test.ts` | `useHomePromptsQuery` against a REAL query client, in the harness of `fee-cards-gate.test.ts` (Sets of focus effects and foreground listeners; the app's own query defaults). ⚠ That harness's `focus()` starts the effect again without ending the last one: here the foreground listener lives INSIDE the effect, so end it first (blur, then focus), or a stale listener outlives the blur. Focus and foreground each re-read once; a second call joins a running read; none while `paused`, none before the session is ready, none from the foreground while blurred; a failed re-read keeps the answer; `useKnownPeoplePromptsAnswer` asks for nothing and leaves the query out of the disk cache |
| `apps/mobile/tests/unit/offer-section-render.test.ts` | It draws the WHOLE Home, mocks `useKnownPeopleQueries` without the new export, and does ⛔ mock the invite line: add `vi.mock('../../components/invite/InviteTeachersEntry', …)` returning `null`, as for the other widgets. No other change |
| `apps/mobile/tests/unit/invite-teachers-render.test.ts` | Entry: absent on no answer and on `false`, present on `true`, no prompts request of its own (`enabled: [false]`), and the watched query keeps `gcTime: 0` (not dehydrated). Screen: cached `false` → `dismissTo('/(tabs)')`, no channel button, zero link requests; cached `true`, then the server says `false` → channels go and it leaves; `true` with a failing re-read → channels stay; no data and failing → the error line and the retry, which works; not focused → no navigation; `true` → `false` on focus and on foreground → it leaves; a re-read in flight → the WhatsApp button is the SAME element. ⚠ Four traps in this file: (1) `mock.focus` and `mock.foreground` keep ONE listener each, and the screen's would displace the SMS cap's, so *"re-read on focus / foreground"* would stop testing the cap: keep Sets, with blur (and blur before every focus, as in `home-prompts-query.test.ts`); (2) every existing screen and entry leg needs `canInvite: true` SEEDED with `client.setQueryData(knownPeoplePromptsKey('p', 'm'), …)` and also answered by a mocked `lib/known-people-api` (the screen re-asks at once); (3) `useRouter` returns a new object on every render: make it ONE constant object with `dismissTo`, or a leave effect that depends on it runs again on every render; (4) a failing read is retried twice (1 s, then 2 s), so advance the fake clock past 3 s before expecting the error line |
| `apps/mobile/tests/unit/workplace-screen-render.test.ts` | The fixture gains the field |

- **Hold the read open** when asserting "it changed": a mock that resolves at once never lets React see the state in between, so the leg passes with its guard deleted.
- **Mutants that must go RED:** `notRemovedSql` dropped from `can_invite`; `&& p.canInvite` dropped from the card; the entry's condition dropped; the screen mounting `<InviteChannels/>` unconditionally; the focus re-read removed; the foreground re-read removed; the pause removed (in the hook, and `answering` not passed by Home); the screen on the plain query instead of the re-reading one; the `NOT_JOINED_STATES` condition dropped.

## Dev Notes

- **New files (two):** `components/known-people/useHomePromptsQuery.ts` and its test `home-prompts-query.test.ts`. **Files changed (UPDATE):** `known-people-prompts.ts`, `moderation/removed.ts` (comment only), `contracts/…/known-people.ts`, `api/…/known-people/{handlers,routes}.ts`, `useKnownPeopleQueries.ts`, `HomePromptCards.tsx`, `home-cards.ts`, `InviteTeachersEntry.tsx`, `InviteColleaguesCard.tsx`, `invite-teachers.tsx`, and the tests above.
- **Must be preserved:** the entry's place and quiet look (13.7 AC1); the preview being the text sent (13.7 AC3); the 3-second link wait; `HomePromptCards`' outcome line, which is cleared on blur AND on focus and must survive a re-read while Home stays focused; My Pool as the topmost card.
- **Fences you will meet:** `apps/api/tests/unit/moderation-removed-fence.test.ts` counts every spelling of "terminated" in source (calling `notRemovedSql` adds none); `invite-no-dark-patterns.test.ts` scans `components/invite/*`, the screen and card (b), and fails on any new timer; `known-people-copy-keys.test.ts` resolves the screen's `t('…')` keys.
- **The prompts schema is strict on both sides.** An app built before this change refuses the new answer, and an app built after it refuses an old server's: in both cases Home simply shows no reminder card. Nothing is live, so they ship together; after go-live a change like this needs an order of release.
- **After a fresh sign-in two Homes can be mounted.** Only the focused one re-reads on focus and foreground (BD5), which is why the listener sits inside the focus effect.
- **The sign-in switch** (`termination_access_block`, `-127`) is off today. Once it is on, a removed member cannot sign in at all. This story does not depend on it.
- **Other open branches** (6.22c, 7.12, 13.9 — committed work, read 2026-12-26) change none of these source files. `openapi/v1.yaml` is changed by 6.22c.
- **The read is cheap:** at most 120 a minute per member (`READ_RATE_MAX`), and each focus or return to the front costs one.
- **No library is added or upgraded**, so no version research was done. TanStack Query `^5.101.0`, expo-router `~55.0.17`, React Native `0.83.6` as installed.

### From Story 13.7

- Its reviews found that legs which "proved" something survived their mutants, mostly because two states were drawn in one tick. Run the mutants.
- Its emulator pass once saw the invite screen stay on its spinner after a live font-size change (13.7-CR2-O1, not reproduced). This story adds a second spinner state to that screen: if you see it again, note which spinner it was.

### References

- `.decision-log.md`: `2026-12-26-653`, `2026-12-25-650`, `2026-12-25-640` (QE4, QE5, QE11), `2026-12-12-584` item 3, `2026-12-19-618` item 3, `2026-12-23-621`
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-25-13-7-removed-member-invites.md` (E3; its E4 command for `home-cards.ts` stops matching once Task 3.3 lands — expected)
- `_bmad-output/implementation-artifacts/13-7-invite-share-sheet-with-v1-caps-fr-87-v1-m-promotion.md`; `3-14b-removed-member-receives-no-messages-or-asks.md`; `6-36c-workplace-list-curation-and-prompts.md`
- `deferred-work.md`: 13.7-Q1, 13.7-C5, 13.7-CR2-W1, 13.7-CR2-O1

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), Claude Code, `bmad-dev-story 13.7a`, 2026-12-26.

### Debug Log References

- **Red first (server):** before the code, the domain spec failed 12 of 19 on the live database, each for the missing `canInvite`.
- **Server legs (live, a throwaway `postgres:16.16-alpine`):** `known-people-prompts.spec.ts` 19 / 19; API `known-people`, `workplaces`, `member-offers` 65 / 65; the "removed" source fence green.
  `packages/domain/tests/integration/member` as a whole: 537 of 538. The one red, `import-workplaces.spec.ts` (a CLI leg this story does not touch), was a 30 s timeout on an overloaded machine; that spec run alone is 14 / 14.
- **Mutants: 20, all RED** (each applied alone, its suites run, the file restored). Server: `notRemovedSql` dropped; the `NOT_JOINED_STATES` condition dropped. Mobile: the card without `canInvite`; the entry
  without it, and shown while loading; the channels mounted without a `true`; the focus re-read, the foreground re-read and the pause removed; `answering` not passed by Home; the screen on the plain query; the
  session guard removed; a re-read that cancels a running one; the watcher with the default `gcTime`, and asking for itself; leaving from a plain effect; not leaving; the retry row keyed on `isError`; an error
  deciding over held data; a second failure not spoken again.
- **Repo-wide:** `turbo run test` 39 / 39 tasks, `DATABASE_URL` unset (mobile 4 060, admin 3 199, API 1 721). `turbo run lint typecheck` 41 / 42: the one red was an unused variable in this story's own contract test, fixed;
  that file then linted clean and passed (the whole run was ⛔ repeated). `microcopy:check` / `:test`, `friction:check` / `:test` green, `friction:check` again on the committed code. `openapi/v1.yaml`: the emit changed nothing.
- ⛔ Run: the full `ci:local` and the whole live-DB job (left to the PR's CI).
- **Emulator pass, 2026-12-26** (`Pixel_9`, Hindi; the installed dev client on this worktree's bundle, checked by a marker; a real API and the throwaway database; ONE member signed up through the real routes and moved by
  real events; the app ⛔ restarted before the font leg). SEEN:
  - not finished joining, with a workplace ⇒ no line, no card; the invite screen opened by its address ⇒ Home;
  - joining finished, the app sent to the back and brought to the front ⇒ the line and the card;
  - suspended ⇒ both still there, and the invite screen as before;
  - removed while the invite screen was open, out through WhatsApp (the browser) and back ⇒ Home, no line, no card;
  - removed, the screen opened by its address ⇒ Home;
  - restored, back to the front ⇒ both return; removed again on Home ⇒ both go; restored, another tab and back ⇒ both return on focus alone;
  - card (b) in Hindi at 2× font: title and both button labels whole. Each label fitted on ONE line, so a label actually wrapping was ⛔ seen;
  - the server unreachable, the screen opened from Home ⇒ the message and all three channels.
  - ⛔ Seen on the device: the spinner and *"Could not load"* row (unit legs only); that ⛔ link request is sent for a removed member (the API log did ⛔ show that route at all — unit legs only); TalkBack (non-blocking, `-568`).
    13.7-CR2-O1 did ⛔ appear again; its trigger (a live font switch with the invite screen open) was ⛔ tried.

### Completion Notes List

- **One server answer, `canInvite`** (joined and ⛔ removed), on `GET …/known-people/prompts`: one column of the existing `me` CTE through `notRemovedSql` and `NOT_JOINED_STATES`. `hasWorkplace` and every other flag are unchanged.
- **Home:** the line and card (b) follow it. `useHomePromptsQuery` re-reads on focus and on return to the front, joins a running read, asks nothing before the session is ready, and pauses while the workplace question's answer is in flight.
- **The invite screen** uses the same hook: `true` ⇒ today's screen; `false` ⇒ nothing drawn and back to Home, without words, only while focused; no answer ⇒ the spinner, or the line and *"Try again"*.
- **The heading and the line under it are drawn only on `true`,** so a removed member who opens the address does not see an invitation flash by. AC6 names the preview, channels and message; this is the same rule for the two lines above them.
- **A second failed retry is spoken again** (the line is remounted), as on the channels' own failure line. ⛔ In the ACs; small, and the house shape.
- **Card (b)'s buttons** take the wrapping shape (BD6). `kt('card.add_people')` is read once because `known-people-copy-keys.test.ts` pins the exact list of calls.
- **Test harness:** in the two files that drive focus, a CHANGED focus effect runs only while focused, as in expo-router's own source. Without that, the "not focused ⇒ no navigation" leg fails against correct code.
- No migration, permission key, roster row, library or member word.

### File List

New:
- `apps/mobile/components/known-people/useHomePromptsQuery.ts`
- `apps/mobile/tests/unit/home-prompts-query.test.ts`

Changed — code:
- `packages/domain/src/member/known-people-prompts.ts`
- `packages/domain/src/member/moderation/removed.ts` (comment only)
- `packages/contracts/src/members/known-people.ts`
- `apps/api/src/modules/known-people/handlers.ts`
- `apps/api/src/modules/known-people/routes.ts` (comment only)
- `apps/mobile/components/known-people/useKnownPeopleQueries.ts`
- `apps/mobile/components/home/HomePromptCards.tsx`
- `apps/mobile/components/invite/InviteTeachersEntry.tsx`
- `apps/mobile/components/workplace/InviteColleaguesCard.tsx`
- `apps/mobile/lib/home-cards.ts`
- `apps/mobile/app/(settings)/invite-teachers.tsx`

Changed — tests:
- `packages/domain/tests/integration/member/known-people-prompts.spec.ts`
- `packages/contracts/tests/members-workplace-curation.test.ts`
- `packages/api-client/tests/workplace-curation-client.test.ts`
- `apps/api/tests/integration/known-people/known-people.spec.ts`
- `apps/api/tests/integration/workplaces/workplaces.spec.ts`
- `apps/mobile/tests/unit/home-cards.test.ts`
- `apps/mobile/tests/unit/home-prompt-cards-render.test.ts`
- `apps/mobile/tests/unit/invite-teachers-render.test.ts`
- `apps/mobile/tests/unit/offer-section-render.test.ts`
- `apps/mobile/tests/unit/workplace-screen-render.test.ts`

Changed — records:
- `docs/invite-philosophy.md`, `friction-budget.md`
- `_bmad-output/planning-artifacts/epics.md`
- `_bmad-output/implementation-artifacts/deferred-work.md`, `sprint-status.yaml`, this file

## Change Log

- **v1.0 — 2026-12-26** — created via `bmad-create-story 13.7a`. Q1 open (BigDev). Not validated by a second pass; no code, no tests run.
- **v1.1 — 2026-12-26** — BigDev answered Q1: A (`2026-12-26-653`). `canInvite` also requires having joined; AC1, the policy sentence, Tasks 0.1, 1.2, 6, 7.1 and the tests changed with it. 13.7-C5 closes when this is built.
- **v1.2 — 2026-12-26** — validated by a second pass (`bmad-create-story validate 13.7a`; BigDev: *"all"*). The re-reading hook gets its own file and its own test; the invite screen re-checks too (BD5 widened, `-653` dated line); the reason for the pause corrected; four test files' traps named, `offer-section-render` among them; Q1 A gets an HTTP leg; Task 1.2's SQL written whole. No code, no tests run.
- **v1.3 — 2026-12-26** — built via `bmad-dev-story 13.7a`: Tasks 0–7 done, code in `537801be4`; 20 mutants red; the emulator pass run. Row in-progress -> review. Not pushed, not landed.
- **v1.4 — 2026-12-26** — `bmad-code-review 13.7a` on the branch rebased onto `e34e308eb` (BigDev: *"rebase first"*, then option 1): 0 decisions, 6 patches applied, then 4 from the fix diff; 1 deferred (13.7a-CR-W1); 11 dismissed; SHA map; the fixes are `527d91da4`. Row stays review. Not landed.
- **v1.5 — 2026-12-26** — 13.7a-CR-W1 fixed on PR #423 (BigDev), `c5a77ae74`: the invite link's loading spinner is `accessible`. Mobile 4 063, typecheck, lint, microcopy and friction green; no second review round for the one property; not seen on a device.
- **v1.6 — 2026-12-26** — LANDED on main by fast-forward (BigDev: *"land when ci is green, push the records and pull main"*): PR #423, `e34e308eb..fb6a7a114`, 10 commits, with `scripts/land.sh 423`. CI `ci.yml` 52 / 52 on the PR tip (run 51927157752) and 52 / 52 on the push to main (run 51928556436); `code-escrow-mirror` failed as on every push. Row review -> done. ⛔ Not seen on a device since the emulator pass: the two review changes to the invite screen (the header, the spinners' labels).
