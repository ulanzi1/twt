---
baseline_commit: c86fe164b
---
# Story 13.7a: A Member the Trust Has Removed Cannot Invite from the App

Status: ready-for-dev

<!-- v1.0 — 2026-12-26 by bmad-create-story in worktree `.claude/worktrees/13-7a-removed-member-cannot-invite`, branch
`story/13-7a-removed-member-cannot-invite`, on `origin/main` `c86fe164b`. NOT validated by a second pass.

NUMBERS (read 2026-12-26 over the local worktrees — RE-READ before every commit; the later lander renumbers):
  · Decisions: 6.22c's branch holds `-651`, 7.12's holds `-652`; `-653` is THIS story's entry (committed, not pushed) => next >= `-654`.
  · Ledger letter: `2026-12-26k` is on `main`; this story's creation is `2026-12-26l`.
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
the card, and a restored member would not get them back, until the app is restarted.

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
- **BD5 — Home re-reads the prompts when it gains focus and when the app returns to the front.** The shape is `useJoiningNextStepQuery`'s: the foreground listener lives inside the focus effect.
- **BD6 — card (b)'s two buttons get the wrapping shape** (13.7-CR2-W1; its trigger is this change too).

### Costs, named (none of them a silent gap)

1. An answer already held as `true` stays in use while a re-read is running, and while re-reads keep failing (offline). A member removed in that time can still
   send until one read succeeds. This is the cost `-621` accepted for the fee cards.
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
the card away, and a restoration brings both back. A second call joins a read already running. There is no read before the session has loaded, and none while
the workplace question's answer is in flight. A failed re-read keeps the last answer.

**AC6 — the invite screen.** It asks the server again when it opens.
- `canInvite: true` → exactly today's screen, words and channels.
- `canInvite: false` → no preview, no channel buttons, no message; while the screen is focused it leaves for Home with `dismissTo('/(tabs)')`. If the answer was already known when the
  screen opened, `POST …/invite-link` is not called.
- An answer that turns from `true` to `false` while the screen is open does the same.
- No answer yet → the labelled spinner. Failed with no data → the existing error line (announced) and *"Try again"*, which stays mounted and disabled while the retry runs.

**AC7 — nothing else moves.** `invite-link.ts`, the find screen, the `/invite` landing, `lib/invite-share.ts`, the field worker's message and every word in `known_people.json` / `workplace.json` are unchanged.

## Tasks / Subtasks

- [ ] **Task 0 — decisions first (before any code)**
  - [x] 0.1 Q1 is answered (A) and recorded with BD1–BD6 as author-commit `2026-12-26-653`, committed ALONE (`970cab726`). Re-read the number before landing.
  - [ ] 0.2 `pnpm install` in this worktree (it has no `node_modules`).
- [ ] **Task 1 — domain (AC1, AC2)** — `packages/domain/src/member/known-people-prompts.ts`
  - [ ] 1.1 Add `readonly canInvite: boolean` to `KnownPeoplePrompts`; `canInvite: false` in `NONE` (no member row in this Pariwar).
  - [ ] 1.2 In the `me` CTE add ``${notRemovedSql(sql`m.pariwar_id`, sql`m.member_id`)} AS can_invite``. AND `m.state NOT IN (NOT_JOINED_STATES)` (Q1 A) — import the constant from
        `joining-next-step.ts`, ⛔ retype the two states, and check that the import makes no runtime cycle. Add `me.can_invite` to the outer SELECT and `can_invite` to the row type; return `canInvite: row.can_invite === true`.
  - [ ] 1.3 Import `notRemovedSql` by relative path from `./moderation/removed.js`, ⛔ the `moderation/index.ts` barrel (`removed.ts` header: cycles).
  - [ ] 1.4 Correct the header: the workplace flags still do not depend on removal; `canInvite` does (`-650`).
- [ ] **Task 2 — contract and API (AC1)**
  - [ ] 2.1 `packages/contracts/src/members/known-people.ts`: `canInvite: z.boolean()` in `KnownPeoplePromptsResponse` (strict); say in its doc that `false` never says why.
  - [ ] 2.2 `apps/api/src/modules/known-people/handlers.ts`: pass `canInvite` in `prompts()` (the mapping is written field by field). Correct the comments there and in `routes.ts`, whose
        *"Re-examination trigger"* asks for a look whenever a flag is added: `canInvite` is not a people-who-know-me flag, it discloses nothing about another person, and it is gated inside the read.
  - [ ] 2.3 `openapi/v1.yaml` does not list this route today. Run the emit script and commit only what it changes (expected: nothing).
- [ ] **Task 3 — Home (AC3, AC4, AC5)**
  - [ ] 3.1 `apps/mobile/components/known-people/useKnownPeopleQueries.ts`: extract the query's options once, and add two hooks beside `useKnownPeoplePromptsQuery`, which stays as it is for `posting.tsx` and `nominees.tsx`:
        - `useKnownPeoplePromptsAnswer()` — watches only: the SAME options with `enabled: false`. ⚠ It must carry `KNOWN_PEOPLE_CACHE_OPTIONS`: a watcher with the default `gcTime` (7 days) would let the answer be written to the phone's disk cache.
        - `useHomePromptsQuery(paused: boolean)` — the query plus BD5's re-read: `useFocusEffect` → `refetch({ cancelRefetch: false })`, with the `AppState` listener inside the effect. Guard on `ready` (TanStack's `refetch` ignores `enabled`) and on `paused` through a ref.
  - [ ] 3.2 `components/home/HomePromptCards.tsx`: use `useHomePromptsQuery(answering)` (declare `answering` before it). Reason for the pause: a re-read must not take the workplace question off the screen while its answer is in flight, or `onBusyChange(false)` may never arrive and *"Not now"* stays disabled.
  - [ ] 3.3 `lib/home-cards.ts`: `if (p.hasWorkplace && p.canInvite)`.
  - [ ] 3.4 `components/invite/InviteTeachersEntry.tsx`: add `useKnownPeoplePromptsAnswer().data?.canInvite !== true` to the early return, and update the header (three answers now, still no request). ⛔ `useFocusEffect`, `AppState` or `refetch(` in this file: a test pins their absence.
  - [ ] 3.5 BD6: both buttons in `components/workplace/InviteColleaguesCard.tsx` take the house wrapping shape (`height="auto"`, `minH={56}`, `py="$2"`, `noTextWrap`, `accessible`, `accessibilityLabel`, a `<Text shrink={1} text="center">` child), as in `InviteLandingSlot.tsx`.
- [ ] **Task 4 — the invite screen (AC6)** — `app/(settings)/invite-teachers.tsx`
  - [ ] 4.1 Read `useKnownPeoplePromptsQuery()` in the screen. It shares Home's key, so a held answer shows at once and `staleTime: 0` re-asks on opening.
  - [ ] 4.2 Decide on `data?.canInvite`, ⛔ `status` or `isError` alone (TanStack keeps `data` through a failed re-read). Mount `<InviteChannels/>` only on `true`: its hook is what calls `POST …/invite-link`.
  - [ ] 4.3 On `false`: render nothing to send, and call `router.dismissTo('/(tabs)')` from a `useFocusEffect` (⛔ a plain effect: a copy of the screen underneath another would pop the wrong one). ⛔ `'/'`: it resolves to `(claim)/index`. Precedent: `app/(identity)/send-photos.tsx`.
  - [ ] 4.4 Loading: `<Spinner accessibilityLabel={t('loading')} />`. Failed with no data: `AnnouncedText kind="error"` with `t('error.load')`, and a `t('retry')` button. ⚠ A retry of a query with no data resets it to `pending`, so a row keyed on `isError` disappears under the finger: hold a local `retrying` flag (the find screen's shape).
- [ ] **Task 5 — tests** (table below), then mutate every leg you call "proven RED".
- [ ] **Task 6 — verify.** Root gates outside turbo (`pnpm microcopy:check`, `microcopy:test`, `friction:check`, `friction:test`); `env -u DATABASE_URL pnpm turbo run lint typecheck test`; the live-DB legs on a throwaway `postgres:16.16-alpine`; the emulator pass (run it, do not ask):
      a person who has not finished joining, with a workplace → no card; removed member with a workplace → no line, no card, the screen opened by its address goes to Home; restore them, send the app to the back and bring it to the front → both return; a suspended member unchanged; card (b) in Hindi at 2× font. Record what was and was not seen.
- [ ] **Task 7 — records**
  - [ ] 7.1 `deferred-work.md`: dated lines on 13.7-Q1 (built), 13.7-C5 (closed by Q1 A, once built) and 13.7-CR2-W1 (done). Existing text is not rewritten.
  - [ ] 7.2 `epics.md`: a dated line under Story 13.7 naming `-650` and this row.
  - [ ] 7.3 `docs/invite-philosophy.md`: one line under "What the app never does" — it never offers inviting to a member the Trust has removed. `friction-budget.md`: a disposition (no new friction).
  - [ ] 7.4 Update the header of `moderation/removed.ts`: its list of readers gains the invite. Then the ledger and the row.

## Tests

| File | Legs |
|---|---|
| `packages/domain/tests/integration/member/known-people-prompts.spec.ts` (live DB) | Extend the 3.14b leg: removed → `canInvite: false` with `hasWorkplace: true`; suspended → `true`; removed then restored → `true`; never moderated → `true`; another Pariwar's member → `false`. ⚠ About a dozen legs compare the WHOLE object with `{ ...NONE, … }` and now need `canInvite: true`: add one named base for "a member", ⛔ loosen them to `toMatchObject`. The `withdrawn` / `anonymized` leg says "all false"; `canInvite` is `true` there (AC2), so retitle it. Q1 A: `pending-kyc` and `pending-fee`, each WITH a workplace posting → `canInvite: false`, `hasWorkplace: true` |
| `apps/api/tests/integration/known-people/known-people.spec.ts` | In the 3.14b leg: `canInvite` `true` before, `false` after the removal, `true` after a `member.moderation.restored` event; the suspended member `true` |
| `apps/api/tests/integration/workplaces/workplaces.spec.ts` | The exact-body prompts leg gains `canInvite: true` |
| `packages/contracts/tests/members-workplace-curation.test.ts`, `packages/api-client/tests/workplace-curation-client.test.ts` | The exact key set and the fixtures; a body without `canInvite` is refused |
| `apps/mobile/tests/unit/home-cards.test.ts` | `hasWorkplace` with `canInvite: false` → no card; with `true` → `invite`; all flags with `canInvite: false` → the order without `invite` |
| `apps/mobile/tests/unit/home-prompt-cards-render.test.ts` | Card (b) absent on `canInvite: false`. Focus and foreground each re-read once; none while an answer is in flight; none before the session is ready. ⚠ The mocks need the new hook and an `AppState` in the `react-native` mock; test the re-read against a REAL query client, ⛔ a mocked hook, which would prove nothing |
| `apps/mobile/tests/unit/invite-teachers-render.test.ts` | Entry: absent on no answer and on `false`, present on `true`, no prompts request of its own (`enabled: [false]`), and the watched query keeps `gcTime: 0` (not dehydrated). Screen: cached `false` → `dismissTo('/(tabs)')`, no channel button, zero link requests; cached `true`, then the server says `false` → channels go and it leaves; `true` with a failing re-read → channels stay; no data and failing → the error line and the retry, which works; not focused → no navigation. ⚠ Every existing screen and entry leg must now seed `canInvite: true`; mock `lib/known-people-api`, and add `dismissTo` to the router mock |
| `apps/mobile/tests/unit/workplace-screen-render.test.ts` | The fixture gains the field |

- **Hold the read open** when asserting "it changed": a mock that resolves at once never lets React see the state in between, so the leg passes with its guard deleted.
- **Mutants that must go RED:** `notRemovedSql` dropped from `can_invite`; `&& p.canInvite` dropped from the card; the entry's condition dropped; the screen mounting `<InviteChannels/>` unconditionally; the focus re-read removed; the foreground re-read removed; the pause removed; the `NOT_JOINED_STATES` condition dropped.

## Dev Notes

- **Files changed (UPDATE), none new:** `known-people-prompts.ts`, `moderation/removed.ts` (comment only), `contracts/…/known-people.ts`, `api/…/known-people/{handlers,routes}.ts`, `useKnownPeopleQueries.ts`, `HomePromptCards.tsx`, `home-cards.ts`, `InviteTeachersEntry.tsx`, `InviteColleaguesCard.tsx`, `invite-teachers.tsx`, and the tests above.
- **Must be preserved:** the entry's place and quiet look (13.7 AC1); the preview being the text sent (13.7 AC3); the 3-second link wait; `HomePromptCards`' outcome line, which is cleared on blur AND on focus and must survive a re-read while Home stays focused; My Pool as the topmost card.
- **Fences you will meet:** `apps/api/tests/unit/moderation-removed-fence.test.ts` counts every spelling of "terminated" in source (calling `notRemovedSql` adds none); `invite-no-dark-patterns.test.ts` scans `components/invite/*`, the screen and card (b), and fails on any new timer; `known-people-copy-keys.test.ts` resolves the screen's `t('…')` keys.
- **The prompts schema is strict on both sides.** An app built before this change refuses the new answer, and an app built after it refuses an old server's: in both cases Home simply shows no reminder card. Nothing is live, so they ship together; after go-live a change like this needs an order of release.
- **After a fresh sign-in two Homes can be mounted.** Only the focused one re-reads (BD5), which is why the listener sits inside the focus effect.
- **The sign-in switch** (`termination_access_block`, `-127`) is off today. Once it is on, a removed member cannot sign in at all. This story does not depend on it.
- **Other open branches** (6.22c, 7.12, 13.9 — committed work, read 2026-12-26) change none of these source files. `openapi/v1.yaml` is changed by 6.22c.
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

### Debug Log References

### Completion Notes List

### File List

## Change Log

- **v1.0 — 2026-12-26** — created via `bmad-create-story 13.7a`. Q1 open (BigDev). Not validated by a second pass; no code, no tests run.
- **v1.1 — 2026-12-26** — BigDev answered Q1: A (`2026-12-26-653`). `canInvite` also requires having joined; AC1, the policy sentence, Tasks 0.1, 1.2, 6, 7.1 and the tests changed with it. 13.7-C5 closes when this is built.
