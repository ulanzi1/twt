---
baseline_commit: a5c28288e
---

# Story 7.29: Members Are Told of a Poll `[CORRECTIVE / SURFACE]`

Status: ready-for-dev

**Decided:** DL1 to DL10 and the words W1 to W5, all as proposed (BigDev, `2026-12-30-741`). Nothing is open. No question for the Trustee Panel (see "Why no Panel question").

<!--
v1.0 (2026-12-30) - CREATED by bmad-create-story 7.29 at a5c28288e (= origin/main, fetched), worktree .claude/worktrees/7-29-members-told-of-a-poll, branch
story/7-29-members-are-told-of-a-poll. Its upstream is origin/main: push the first time with an explicit refspec. No node_modules yet: `pnpm install` in the worktree first.
NUMBERS, seen 2026-12-30 on every local and fetched branch and in every worktree: decision ids: -741 is this story's, next free -742 | migration, permission key, flag, ADR, event type: NONE (0273 is row 6-43's).
Everything below was READ in the code. Nothing was run or tried, and no repository code was changed. Line numbers drift: re-read the FUNCTION they name.
-->

## Story

As a **member**,
I want to learn that a poll is open even when the first message fails, in my own language,
so that I do not miss the chance to vote.

## Why this story exists

A poll's message is queued once, after a trustee approves it. If queuing fails, or the job stops part-way, nobody notices and nobody is told later. The message is in English only. Row 7-29 was added for this
(`2026-12-30-740` item 3), and for a pop-up in the app (its dated line).

## What was found

| # | Fact | Where |
|---|---|---|
| F1 | ⚠⚠ **No phone receives any push message today, from any part of the system.** The app never asks for permission and never sends its push address to the server: `apps/mobile/lib/push-notifications.ts` is imported by no file. Tapping a message would open nothing either: its link has no reader. The server half is built. **No row was found that owns this** | `apps/api/src/modules/device-token/`; `deferred-work.md`, "The mobile deep-link HANDLER is still absent (D8)" |
| F2 | So a poll's message can arrive only by WhatsApp (where the Pariwar uses it and the member said yes) or Telegram; a poll has no SMS text. **Until F1 is repaired, the pop-up is what tells most members** | `contribution-notify.ts`, `fanOutAlert` |
| F3 | The job marks EVERY member as taken, then sends one by one. If it dies, pg-boss runs it again, finds everyone taken, and sends nothing | `survey-publish.ts`, `runSurveyPublish` |
| F4 | ⛔ The "already told" marks last **24 hours**, then an hourly clean-up deletes them. A repeated check on a poll open longer would **tell everyone again**. The same fault is recorded, unrepaired, for the contribution message ("F9") | `keyed-store.ts`, `purgeExpiredKeys` |
| F5 | ⛔ The job frees a member's mark when a send *throws* or ends `error`, also when the message may already have gone. Harmless while nothing runs again; with a repeated check it tells them twice | `runSurveyPublish`, the `catch` and the `shouldRetryFanOut` branch |
| F6 | A job is given up after 15 minutes and started again **while the first still runs**. In a large Pariwar it will take longer than that | pg-boss 12.19.1 defaults; the queue is created with no options |
| F7 | The job would also send for a poll that no trustee approved (published before Story 7.22), which the app shows to nobody | `runSurveyPublish` checks `status` only; `memberPollViewSql` also asks `approved_by_display` and `members-all` |
| F8 | The Hindi title and text are already on every poll; nobody has to write anything new. The member's language can be read for many members at once | `surveys.title_hi`, `body_hi`; `readMemberTextLanguages` |
| F9 | The app reads the polls only on Panchayat and on the polls pages, not when it opens | `usePollsQuery` |
| F10 | A pop-up written by the Trust can already appear on the tabs (Story 10.9). Two at once must not happen | `BannerHost.tsx` |
| F11 | The message skips a member whose death is reported, and a removed member (`-590`, `-584` Q3 A). The app's list does not. A family can file the claim from the dead member's own phone, still signed in as them; **a pop-up built on the list alone could then ask them to vote.** Rare, and not counted. ⚠ Before a claim is filed the system does not know of the death, and nothing prevents it | `resolveSurveyAudienceMemberIds` against `listSurveysForMember` |
| F12 | ⭐ **News has the same gap, and a worse one** (the epic asked). Its job is queued BEFORE the post is saved, so a fast worker can find it "not published" and tell nobody. If queuing a scheduled post fails, **the post is never published**; the comment says a "sweep" heals this, and there is none | `news-blog/handlers.ts`, `schedule` and `publish`; the save is in `multi-tenant/index.ts`, `onSend` |

## Build decisions: ANSWERED 2026-12-30, A for all (`2026-12-30-741`; all are the author's)

| # | Question | **Decided (A)** and its cost | Not chosen (B) and its cost |
|---|---|---|---|
| DL1 | How is a lost message found? | **Every 15 minutes the system looks for open polls whose message is not finished, and queues it again.** The "already told" marks are kept until 30 days after the poll ends. No new table. Cost: a lost message is up to 15 minutes late (30 after a crash); one small row per member and poll is kept that long | B: a table of its own for each member and poll. Easier to look into; a migration, and the same number of rows |
| DL2 | The system stops at the very moment it is sending to one member. Was it sent? Nobody knows | **That member is not sent it again.** "Never twice" wins. Cost: one member per crash may get no message; they still see the pop-up | B: send again. They may get it twice, against the epic |
| DL3 | A member could not be reached (a fault on our side, or no way to reach them). How long do we try? | **At each check during the first 24 hours after the poll opens, then no more.** Cost: a fault longer than a day loses the message for them | B: until the poll ends. Many useless tries |
| DL4 | Someone joins while a poll is already open | **No message; they see the pop-up.** Cost: one who does not open the app does not learn of it | B: message them too. The check never finishes while a poll is open and reads all members each time |
| DL5 | In which language is the message? | **The member's own choice; if they never chose, the Pariwar's language,** as for the text messages (`-404` FS5). Cost: someone who never chose, in a Pariwar set to English, reads English though the app shows them Hindi | B: Hindi and English together. Twice as long; the text is cut at 240 characters |
| DL6 | When does the pop-up appear? | **One each time the app is opened, for the poll that ends first. Never again for that poll once it has appeared,** on that phone, also after signing out and in. Not on the Shradhanjali tab, and not while the Trust's own pop-up is up. Cost: with three open polls it takes three openings; on a second phone it appears once more | B: remember it on the server. Right on every phone; a migration and a new route |
| DL7 | Who gets the pop-up? | **Exactly those who get the message:** not on the phone of a member whose death is reported, nor for a removed member. They still find the polls under Panchayat, as today. Cost: a member wrongly reported dead gets no pop-up until that is corrected | B: everyone who can vote. The message stays silent on that phone, the pop-up asks |
| DL8 | The words | W1 to W5 below | |
| DL9 | News (F12) | **A row of its own; not here.** Cost: until it is built, a news message can be lost and a scheduled post may stay unpublished | B: in this story. About half as much work again, and other rules (news can choose its channels) |
| DL10 | Push messages (F1) | **A row of its own, wanted before go-live:** ask for permission, send the address, open the right page on a tap. Cost: until then this story's message half reaches only WhatsApp and Telegram | B: in this story. Much larger: Firebase and Apple accounts, a permission question to word |

### Words for members: APPROVED (`-741` item 8), use exactly

| # | Where | Hindi | English |
|---|---|---|---|
| W1 | Pop-up, heading | *"एक मतसंग्रह खुला है"* | *"A poll is open"* |
| – | Pop-up, the poll's own title; then the approved *"मतदान की अंतिम तिथि"* / *"Vote until"* with the date and time | (existing) | (existing) |
| W2 | Pop-up, line below | *"आप बाद में पंचायत टैब से भी मत दे सकते हैं।"* | *"You can also vote later, from the Panchayat tab."* |
| W3 | Button | *"अभी मत दें"* | *"Vote now"* |
| W4 | Button | *"बाद में"* | *"Later"* |
| W5 | The message (push, WhatsApp, Telegram) | the poll's own Hindi title and text | the poll's own English title and text, as today |

## How the epic is read

1. **"No member is told twice"** is about the message. A member who got it may still see the pop-up once.
2. **"Once for each poll"** counts from when it *appears*, not from a press. Android's back button is "Later".
3. **Opening a poll's own page counts as having been asked:** no pop-up for it afterwards.
4. **The message may go at any hour,** as today. This story adds no quiet hours.

## Policy meaning (AI-10-1)

No predicate that gates a member's access to a benefit is added or changed. `may_ask` (AC 9) gates only an invitation, never the vote. In a member's words: *"If I may vote, the Trust tells me once that a poll is open; if the message
does not reach me, the app still asks me once. Once my death is reported, my phone is not asked to vote."* Not checked against the Niyamavali anew: `-730` found it silent on asking members, and `-590` / `-584` Q3 A already rule whom the message leaves out.

## Why no Panel question

Nobody is owed or shown anything different. The people asked are those the Panel already ruled may be sent the message; the words are a reminder. The open Panel note of 7.22 (does the app say that the trustees decided?) is not touched.

## Acceptance Criteria

**The message**

1. **A message that was never queued is sent.** Given a poll that a trustee approved and that is open, with no job in the queue, when the next check runs, then a job is queued and every member of the audience is told.
2. **A job that stopped part-way is finished.** Given a job that died after some members, when it runs again, then the members not yet reached are told and those already told are not. At most the ONE member it was busy with is left out (DL2).
3. **Never twice.** This holds when the check runs on a poll open for weeks, after the hourly clean-up of old marks; when two jobs for one poll run at the same time; when a send ended `error` or threw after it began; and when only the Telegram copy went.
4. **It ends.** Once everyone in the audience has been tried and nobody is left to retry, or 24 hours have passed since the opening and everyone was tried at least once, the check leaves that poll alone (DL3, DL4).
5. **Only polls a member can open.** No message, from the first job or the check, for a poll that is a draft, waits, was stopped, has ended, has not opened, has no approving trustee, or is not for all members.
6. **A long run stops itself** after 10 minutes and the next check goes on from there; it never relies on being cut off.
7. **Language.** Each member gets the title and text in their own language (DL5). If that side is blank, the other one. The cut at 240 characters never splits a character. ⛔ Still never a question or a choice in it.
8. **A check that cannot see all Pariwars says so** with one alarm and queues nothing; one poll's failure does not stop the others.

**The pop-up**

9. **The server says whether this member may be asked:** `may_ask` on the member's list of polls. `false` when their death is reported, when they are removed, or when they have not joined. It gives no reason. The list itself is unchanged.
10. **It appears** for a signed-in member when a main tab is in front, `may_ask` is true, and there is a poll they have not voted in and were not yet asked about on this phone. It shows W1, the poll's title, the last date, W2, and two buttons of equal weight.
11. **"Vote now"** closes it and opens that poll's own page. **"Later"** and Android's back close it. ⛔ No choice and no vote inside it.
12. **Once.** It never appears again for that poll and that member on that phone, also after the app was closed, or after signing out and in. Another member on the same phone is asked for themselves.
13. **One each time the app is opened** (a return from the background counts), for the open poll that ends first. Not directly after a vote.
14. **It does not appear** over any page above the tabs, on the Shradhanjali tab, while the Trust's own pop-up is up or still loading, on an old answer, after the poll's end, or when the polls could not be read (nothing is said then). If another page comes in front, it closes.
15. **It can be read and used** at font size 2.0 and with a screen reader in both languages: the heading is announced once, focus cannot leave it, nothing is cut off.

## Tasks / Subtasks

- [ ] **Task 0: before any code**
  - [x] 0.1 BigDev answered DL1 to DL10 and W1 to W5: `2026-12-30-741`, committed alone.
  - [x] 0.2 Rows `10-31` (news) and `5-15` (push messages) added to `epics.md` and `sprint-status.yaml`, backlog; `deferred-work.md` points at them.
  - [ ] 0.3 `git fetch`; rebase if main moved; `pnpm install`; re-read F3 to F7 in the code.
- [ ] **Task 1: domain, `packages/domain/src/surveys/read.ts`** (AC 1, 4, 5, 9)
  - [ ] 1.1 `isNoticeDue(row, now)`, PURE: open (`isSurveyOpen`), `approvedByDisplay` not null, `audienceScope === 'members-all'`. Used by the job at its start and before each send.
  - [ ] 1.2 `listSurveysOwedNotice(db, at, limit)`: published, approved, `members-all`, `valid_from <= at < valid_until`, and `NOT EXISTS` a `completed` key `survey.notice.done:<survey_id>`. Oldest `valid_from` first, `clampLimit` (cap 500). ⚠ Cross-Pariwar on the service connection: write the DELIBERATE note as on `listSurveysWaitingFor`. `twt_service` already holds SELECT on both tables (0272, 0013).
  - [ ] 1.3 `mayBeAskedToVote(db, pariwarId, memberId)`: `SURVEY_VOTER_STATES` + `noStandingDeathReportSql` + `notRemovedSql`, the SAME three conjuncts and literal `"members"."…"` qualifiers as `resolveSurveyAudienceMemberIds`. ⛔ No second copy of a rule.
- [ ] **Task 2: the job, `apps/jobs/src/scheduler/survey-publish.ts`** (AC 2 to 7)
  - [ ] 2.1 Build the store with the job's clock: `createKeyedStore(pool, { clock })`. ⚠ Today it uses the real clock while tests inject one; a TTL counted from `valid_until` then goes negative and `claim` throws.
  - [ ] 2.2 **One run at a time:** claim `survey.notice.run:<surveyId>` for 15 minutes; if taken, return `{ notified: false, reason: 'running' }`. `release` it in a `finally`.
  - [ ] 2.3 **Marks that outlive the poll:** the TTL of `survey.publish:<alert>:<member>` is `valid_until − now + 30 days`. ⚠ The key's shape stays.
  - [ ] 2.4 **Mark just before each send, ⛔ all first.** Walk the audience in chunks of 500: read which keys exist (`key = ANY($1)`, exact keys, any status), skip those, read the languages of the rest once (`readMemberTextLanguages`; `null` ⇒ `DEFAULT_LOCALE` and one alarm), then per member: `isNoticeDue` again, claim, send, record.
  - [ ] 2.5 **When a mark is given back** (F5): only if (a) it failed BEFORE `fanOutAlert` was called, or (b) `shouldRetryFanOut` says so AND no trail entry is `error` AND `telegramMirrored` is false. Everything else is recorded, or stays pending, and counts as told. ⛔ Do not edit `shouldRetryFanOut`: others use it. This narrows `-394` item 1 for polls (`-741`).
  - [ ] 2.6 **Budget:** after 10 minutes stop between two members and return. ⛔ Never hold a transaction across a send: the pool has 2 connections.
  - [ ] 2.7 **Finished:** when the whole audience was walked and (no mark was given back OR `now >= valid_from + 24 h`), claim and record `survey.notice.done:<surveyId>` with the same TTL. ⚠ A crash between the two leaves it `pending`: the next run finds `already_claimed` and must still record it. ⛔ Not when stopped by the budget or because the poll was stopped or ended.
  - [ ] 2.8 `buildSurveyAlert(survey, memberId, now, locale)`: `title_hi`/`body_hi` for `hi`, blank side ⇒ the other. Correct the comments that call Hindi a "seam", and "no sweep" in this file, `boot.ts` and `packages/queue/src/index.ts` ("⛔ nothing sends the notice again …").
- [ ] **Task 3: the check, new `apps/jobs/src/scheduler/survey-notice-sweep.ts`** (AC 1, 8)
  - [ ] 3.1 `runSurveyNoticeSweep(deps, boss)`: `canReadAcrossPariwars` first (false ⇒ one alarm, end); `listSurveysOwedNotice`; one `boss.send(SURVEY_PUBLISH, envelope)` each, in its own try/catch; alarm at a full batch; one info line. Copy the shape of `runContributionNotifyRecoverySweep`, ⛔ not its `LIKE` count and ⛔ not its 300 s keys.
  - [ ] 3.2 `QUEUE_NAMES.SURVEY_NOTICE_SWEEP = 'survey.notice.sweep'`; register beside `registerSurveyPublishWorker`; cron `*/15 * * * *`, IST, env `SURVEY_NOTICE_SWEEP_CRON` with the 5-field check in `main()`.
  - [ ] 3.3 The API's queuing at approval stays as it is: it is the fast way, the check is the safety net.
- [ ] **Task 4: API and contract** (AC 9)
  - [ ] 4.1 `MemberSurveyListResponse` gets `may_ask: z.boolean()` with a line that `false` never says why. The handler asks `mayBeAskedToVote` in the same read. Re-emit `openapi/v1.yaml`. ⚠ The schema is `.strict()`: every fixture of this answer needs the field, and contracts tests are outside `tsc`.
- [ ] **Task 5: the pop-up, new `apps/mobile/components/polls/PollPrompt.tsx`** (AC 10 to 15)
  - [ ] 5.1 `lib/poll-prompt-memory.ts`: MMKV key `polls.asked.v1.<memberId>`, a JSON list of poll ids; the shape of `announcement-channels-dismissal.ts` with its injectable storage; a broken value reads as empty. When written, drop ids no longer in the list just read (only if that list was complete). ⛔ Not cleared at sign-out (DL6): say so in `session-context.tsx` beside the two that are. It holds ids only, no words.
  - [ ] 5.2 `pollToAsk(items, mayAsk, asked, now)` in `components/polls/copy.ts`, PURE: `to_vote`, `valid_until > now`, not asked, earliest `valid_until` first, then `survey_id`.
  - [ ] 5.3 `<PollPrompt />` in `app/(tabs)/_layout.tsx`, after `<Tabs>` inside the `YStack`. Reads `usePollsQuery()`; reads again on focus and on return from the background (the pattern of `useOfferSection.ts`). Decide only on an answer that arrived after that moment.
  - [ ] 5.4 In front: `useIsFocused()` from `@react-navigation/native` (in this layout it speaks of the root Stack) and the last `useSegments()` entry is not `shradhanjali`. ⚠ The tabs stay mounted under every page, and after a fresh sign-in there are TWO mounted Homes: without the focus test it appears twice.
  - [ ] 5.5 After the Trust's pop-up: read `useMemberBannersQuery(pariwarId)`; wait while it is loading or `data.popup` is set; an error counts as none. ⛔ `BannerHost.tsx` is not edited.
  - [ ] 5.6 RN `Modal` as in `app/(signup)/whatsapp.tsx` (`transparent`, `onRequestClose`, safe-area padding, `ScrollView`). ⛔ Not BannerHost's overlay: Android's back does not close it. Buttons by the recipe of `[surveyId].tsx` (`height="auto" minH={48} noTextWrap`, own `<Text shrink={1}>`), ⛔ not `height={56}`.
  - [ ] 5.7 Write the memory when it APPEARS, and keep the id in state too, so a failed write cannot show it twice in one run. The poll's own page writes it as well (reading 3) and uses up this opening's turn, so nothing pops up right after a vote.
  - [ ] 5.8 "Vote now": close first, then `router.push('/(polls)/<id>')`. Heading through `useAnnounceOnChange`; ⛔ no live region, ⛔ no `setAccessibilityFocus` (it lands on the wrong control on a device).
  - [ ] 5.9 W1 to W4 in `packages/i18n/locales/{hi,en}/polls.json`, read by `usePollT`.
- [ ] **Task 6: tests** (next section), then lint, typecheck and the root gates (`microcopy:test`, the survey-advisory gate, openapi determinism, i18n parity).
- [ ] **Task 7: emulator pass** (Pixel, seeded API): the pop-up in Hindi and English, font 2.0, TalkBack, Android back, cold start, sign-out and in, a second member. BigDev looks first. TalkBack does not block landing (`-568`).
- [ ] **Task 8: records.** `epics.md` 7.29; `deferred-work.md`: close "The notice … can be lost for good", "A job that dies part-way …" and 7.22-D2 for polls only; add the new items below. Sprint row and ledger.

## Tests

| AC | Test (each new one is seen to fail without its fix) |
|---|---|
| 1, 8 | Live DB: a due poll with no job is queued; the done one, the unapproved one, the stopped, ended and not-yet-open ones are not. ⚠ The check touches every Pariwar: assert on own ids, never on counts. A fake login without cross-Pariwar reads: one alarm, no send |
| 2 | Three members; the send of the second kills the run (throw out of the loop, no `finally` work simulated by leaving the run key and expiring it). The next run tells the third, not the first or second |
| 3 | ⭐ The poll is open 40 days: run, move the clock 25 hours, run `purgeExpiredKeys`' statement for own keys, run again: nobody twice. Two runs at once (a barrier, not a timer): one send each. A provider that accepts and then throws: no second send. Telegram went, the rest failed: no second send |
| 4 | A member whose key service fails: tried again at 23 h, not at 25 h; then done. Budget reached: not done |
| 5 | `approved_by_display` NULL and a `state` poll: no send (positive control beside it) |
| 7 | Chose `en`, chose `hi`, never chose × Pariwar `hi` and `en`; a blank Hindi title; a cut inside a Devanagari cluster and an emoji |
| 9 | Death reported, released as found alive, removed, suspended, not joined; the list has the same items either way; the body names no reason |
| 10-14 | `poll-prompt-render.test.ts`: real `t()` in both languages, `Modal` and `AppState` mocks from `wa-signup-step-render.test.ts`. One leg per clause of AC 14; two mounted copies, one focused: one pop-up; a write that throws; member B after member A |
| 12 | `poll-prompt-memory.test.ts`: sign-out does not clear it; broken JSON |

⚠ **Existing tests that must change, on purpose:** `apps/jobs/tests/survey-publish.test.ts` seeds a window in the past (`2026-09-30`). With 2.3 and the tests' own real-clock store, those marks read as expired. Seed the window from the real clock. "A poll stopped while its notice is going
out" counts recorded results and stays true; "their claims available for redelivery" stays true for a member with nothing to send to (2.5 (b)).

## Dev Notes

### What must not break
- One audience rule: `resolveSurveyAudienceMemberIds` stays the only source of who is told; the job writes nothing to `surveys`.
- A poll stopped or ended while its message goes out is not sent to the rest (Story 7.22).
- Polls stay out of the phone's 7-day store (`gcTime: 0`). `PollsEntry` shares the query and must render as before.
- `banner-host-render.test.ts` reads `(tabs)/_layout.tsx` as text: `<BannerHost />` stays above `<Tabs`.

### Do not
- ⛔ Repair the contribution message's F9 or news here. ⛔ Send members in parallel. ⛔ A new alert category. ⛔ Let the sweep send by itself: one path sends.
- ⛔ A repair for polls the OLD job already sent: their marks are gone after 24 hours, so a poll still open when this first runs would be sent again. Nothing is deployed, so there is none. If that changes before landing, stop and ask.
- ⛔ `quorum` or "the poll decides" anywhere in a scanned file: the survey-advisory gate reads `components/polls`, `app/(polls)`, `polls.json` and the domain folder. Its list does not cover the job files or `(tabs)/_layout.tsx`.

### New items for `deferred-work.md`
- **Large Pariwar:** members are sent to one after another. Not measured. At 4 lakh members it would take many runs. Trigger: a Pariwar above about 10,000 members, or the first measured run over an hour.
- **WhatsApp:** the text goes into a template with one fixed language code per Pariwar; a Hindi text may stand in an English template. Trigger: the first Pariwar that turns WhatsApp on.

### Files
| File | Change |
|---|---|
| `packages/domain/src/surveys/read.ts`, `index.ts` | three functions |
| `apps/jobs/src/scheduler/survey-publish.ts` | Task 2 |
| `apps/jobs/src/scheduler/survey-notice-sweep.ts` | NEW |
| `apps/jobs/src/boot.ts`, `packages/queue/src/index.ts` | register, name, comments |
| `packages/contracts/src/surveys/dto.ts`, `openapi/v1.yaml`, `apps/api/src/modules/surveys/member-handlers.ts` | `may_ask` |
| `apps/mobile/components/polls/PollPrompt.tsx`, `apps/mobile/lib/poll-prompt-memory.ts` | NEW |
| `apps/mobile/components/polls/copy.ts`, `app/(tabs)/_layout.tsx`, `app/(polls)/[surveyId].tsx`, `lib/session-context.tsx` (comment) | Task 5 |
| `packages/i18n/locales/{hi,en}/polls.json` | W1 to W4 |

### References
- Decisions: `2026-12-30-741` · `2026-12-30-740` and its dated line · `-730` (DL5) · `-674` · `-675` · `-590` · `-584` Q3 A · `-613` DL8 · `-394` item 1 · `-404` FS5 · `-387` LS11 · `-568`
- Story 7.22 (`7-22-polls-approved-by-a-trustee-with-results-members-see.md`), its two deferred findings on the notice · Story 10.9 (`BannerHost`) · Story 12.4 (`useOfferSection`: offers are hidden on a phone whose member is reported dead)
- UX: `ux-design-specification.md` Pattern 2 says modals are for irreversible actions only. **This pop-up departs from it, by BigDev's request** (`-740`, dated line); hence once only, two equal buttons, no urgency
- `docs/runbooks/job-queue-operations.md` §3: how to stop a cron that runs away

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-30 | 1.0 | Created by `bmad-create-story 7.29`. DL1 to DL10 and W1 to W5 proposed, not answered |
| 2026-12-30 | 1.1 | Answered, all as proposed (`-741`). F11, DL7 and the policy sentence say plainly when the pop-up could reach a family, and what the rule cannot prevent. Rows 10-31 and 5-15 added |
