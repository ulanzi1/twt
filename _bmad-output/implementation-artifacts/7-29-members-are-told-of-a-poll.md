---
baseline_commit: a5c28288e
---

# Story 7.29: Members Are Told of a Poll `[CORRECTIVE / SURFACE]`

Status: done

**Decided:** DL1 to DL10 and the words W1 to W5 (BigDev, `2026-12-30-741`), as amended by `2026-12-30-744`: **a poll is told to a member personally only by an app notification, never by WhatsApp, Telegram or SMS.** Nothing is open. No question for the Trustee Panel (see "Why no Panel question").

<!--
v1.0 (2026-12-30) - CREATED by bmad-create-story 7.29 at a5c28288e (= origin/main, fetched), worktree .claude/worktrees/7-29-members-told-of-a-poll, branch
story/7-29-members-are-told-of-a-poll. Its upstream is origin/main: push the first time with an explicit refspec. No node_modules yet: `pnpm install` in the worktree first.
NUMBERS, seen 2026-12-30 on every local and fetched branch and in every worktree: decision ids: -741 and -744 are this story's, -742 is 14.8's, -743 is 7.27's, next free -745 | migration, permission key, flag, ADR, event type: NONE (0273 is row 6-43's).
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
| F2 | The job also sends a poll's message to a member's own WhatsApp and Telegram. `-744` ends that. **Until F1 is repaired (row `5-15`), the pop-up is what tells members** | `contribution-notify.ts`, `fanOutAlert`, `resolveMemberDeliveryContext` |
| F3 | The job marks EVERY member as taken, then sends one by one. If it dies, pg-boss runs it again, finds everyone taken, and sends nothing | `survey-publish.ts`, `runSurveyPublish` |
| F4 | ⛔ The "already told" marks last **24 hours**, then an hourly clean-up deletes them. A repeated check on a poll open longer would **tell everyone again**. The same fault is recorded, unrepaired, for the contribution message ("F9") | `keyed-store.ts`, `purgeExpiredKeys` |
| F5 | ⛔ The job frees a member's mark when a send *throws* or ends `error`, also when the message may already have gone. Harmless while nothing runs again; with a repeated check it tells them twice | `runSurveyPublish`, the `catch` and the `shouldRetryFanOut` branch |
| F5a | ⛔ The push senders answer `rejected` for EVERY failure, also a timeout after which the message may have arrived. "Rejected" alone does not prove that nothing was sent; only the code in `detail` can | `fcm.ts`, `apns.ts`, `push-errors.ts` |
| F5b | ⛔ `fanOutAlert` first loads the Pariwar's channel settings, and that can fail (a Secret Manager or database fault). Counted as "it began", one fault would mark every member told with nothing sent | `fanOutAlert`, `deps.resolveProviders` |
| F5c | Unreadable phone registrations are dropped with a log line, so a key-service fault looks like "this member has no phone" | `resolvePushTargets` |
| F6 | A job is given up after 15 minutes and started again **while the first still runs**. In a large Pariwar it will take longer than that | pg-boss 12.19.1 defaults; the queue is created with no options |
| F7 | The job would also send for a poll that no trustee approved (published before Story 7.22), which the app shows to nobody | `runSurveyPublish` checks `status` only; `memberPollViewSql` also asks `approved_by_display` and `members-all` |
| F8 | The Hindi title and text are already on every poll; nobody has to write anything new. The member's language can be read for many members at once | `surveys.title_hi`, `body_hi`; `readMemberTextLanguages` |
| F9 | The app reads the polls only on Panchayat and on the polls pages, not when it opens | `usePollsQuery` |
| F10 | A pop-up written by the Trust can already appear on the tabs (Story 10.9). Two at once must not happen | `BannerHost.tsx` |
| F11 | The message skips a member whose death is reported, and a removed member (`-590`, `-584` Q3 A). The app's list does not. A family can file the claim from the dead member's own phone, still signed in as them; **a pop-up built on the list alone could then ask them to vote.** Rare, and not counted. ⚠ Before a claim is filed the system does not know of the death, and nothing prevents it | `resolveSurveyAudienceMemberIds` against `listSurveysForMember` |
| F12 | ⭐ **News has the same gap, and a worse one** (the epic asked). Its job is queued BEFORE the post is saved, so a fast worker can find it "not published" and tell nobody. If queuing a scheduled post fails, **the post is never published**; the comment says a "sweep" heals this, and there is none | `news-blog/handlers.ts`, `schedule` and `publish`; the save is in `multi-tenant/index.ts`, `onSend` |

## Build decisions: ANSWERED 2026-12-30 (`2026-12-30-741`, DL1 to DL4 as amended by `2026-12-30-744`; all are the author's)

| # | Question | **Decided** and its cost | Not chosen and its cost |
|---|---|---|---|
| DL0 | By which way is a member told personally? (`-744`) | **Only by an app notification.** ⛔ No personal WhatsApp, Telegram or SMS message. The Trust's official channels post that a poll is open: row `5-16`, ⛔ not here. Cost: no phone receives a notification until row `5-15` is built | Personal messages on every channel, as built: paid, and not wanted |
| DL1 | How is a lost message found? | **Every 15 minutes the system looks for open polls whose message is not finished, and queues it again.** A mark says who was told, kept until 30 days after the poll ends, only for members with a phone registered. No new table. Cost: a lost message is up to 15 minutes late (30 after a crash) | B: a table of its own for each member and poll. Easier to look into; a migration |
| DL2 | The system stops at the very moment it is sending to one member. Was it sent? Nobody knows | **That member is not sent it again.** The same for a send that timed out. "Never twice" wins. Cost: they may get no message; they still see the pop-up | B: send again. They may get it twice, against the epic |
| DL3 | A member could not be reached. How long do we try? | **At each check during the first 24 hours after the poll opens, then no more, and only where it is certain that nothing was sent:** our side could not read the phone's registration, or could not sign in to the notification service (`-744` dated line, 2026-12-31), or that service answered that it did not take the message. A member with no phone registered does not keep the check going. Cost: a fault longer than a day loses the message for them | B: until the poll ends. Many useless tries |
| DL4 | Someone joins while a poll is already open | **The check is not kept going for them; they see the pop-up.** One who joins before the sending is finished may still get the notification. Cost: one who does not open the app does not learn of it | B: message them too. The check never finishes while a poll is open |
| DL5 | In which language is the message? | **The member's own choice; if they never chose, the Pariwar's language,** as for the text messages (`-404` FS5). Cost: someone who never chose, in a Pariwar set to English, reads English though the app shows them Hindi | B: Hindi and English together. Twice as long; the text is cut at 240 characters |
| DL6 | When does the pop-up appear? | **One each time the app is opened, for the poll that ends first. Never again for that poll once it has appeared,** on that phone, also after signing out and in. Not on the Shradhanjali tab, and not while the Trust's own pop-up is up. Cost: with three open polls it takes three openings; on a second phone it appears once more | B: remember it on the server. Right on every phone; a migration and a new route |
| DL7 | Who gets the pop-up? | **Exactly those who get the message:** not on the phone of a member whose death is reported, nor for a removed member. They still find the polls under Panchayat, as today. Cost: a member wrongly reported dead gets no pop-up until that is corrected | B: everyone who can vote. The message stays silent on that phone, the pop-up asks |
| DL8 | The words | W1 to W5 below | |
| DL9 | News (F12) | **A row of its own, `10-31`; not here.** Cost: until it is built, a news message can be lost and a scheduled post may stay unpublished | B: in this story. About half as much work again, and other rules (news can choose its channels) |
| DL10 | Push messages (F1) | **A row of its own, `5-15`, wanted before go-live:** ask for permission, send the address, open the right page on a tap. Cost: until then this story's message half reaches nobody | B: in this story. Much larger: Firebase and Apple accounts, a permission question to word |

### Words for members: APPROVED (`-741` item 8), use exactly

| # | Where | Hindi | English |
|---|---|---|---|
| W1 | Pop-up, heading | *"एक मतसंग्रह खुला है"* | *"A poll is open"* |
| – | Pop-up, the poll's own title; then the approved *"मतदान की अंतिम तिथि"* / *"Vote until"* with the date and time | (existing) | (existing) |
| W2 | Pop-up, line below | *"आप बाद में पंचायत टैब से भी मत दे सकते हैं।"* | *"You can also vote later, from the Panchayat tab."* |
| W3 | Button | *"अभी मतदान करें"* (was *"अभी मत दें"*; `-741` dated line, 2026-12-31) | *"Vote now"* |
| W4 | Button | *"बाद में"* | *"Later"* |
| W5 | The app notification | the poll's own Hindi title and text | the poll's own English title and text, as today |

## How the epic is read

1. **"No member is told twice"** is about the message. A member who got it may still see the pop-up once.
2. **"Once for each poll"** counts from when it *appears*, not from a press. Android's back button is "Later".
3. **Opening a poll's own page counts as having been asked:** no pop-up for it afterwards.
4. **The message may go at any hour,** as today. This story adds no quiet hours.
5. **"The app is opened"** means a start of the app, or its return after it was really in the background. ⛔ Not a call banner, the control centre or a permission question on an iPhone (`inactive`).

## Policy meaning (AI-10-1)

No predicate that gates a member's access to a benefit is added or changed. `may_ask` (AC 10) gates only an invitation, never the vote. In a member's words: *"If I may vote, the Trust tells me once that a poll is open; if the message
does not reach me, the app still asks me once. Once my death is reported, my phone is not asked to vote."* Not checked against the Niyamavali anew: `-730` found it silent on asking members, and `-590` / `-584` Q3 A already rule whom the message leaves out.

## Why no Panel question

Nobody is owed or shown anything different. The people asked are those the Panel already ruled may be sent the message; the words are a reminder. The open Panel note of 7.22 (does the app say that the trustees decided?) is not touched.

## Acceptance Criteria

**The message**

1. **A message that was never queued is sent.** Given a poll that a trustee approved and that is open, with no job in the queue, when the next check runs, then a job is queued and every member of the audience who has a phone registered is told.
2. **A job that stopped part-way is finished.** Given a job that died after some members, when it runs again, then the members not yet reached are told and those already told are not. At most the ONE member it was busy with is left out (DL2).
3. **Never twice.** This holds when the check runs on a poll open for weeks, after the hourly clean-up of old marks; when two jobs for one poll run at the same time, also after the first one's run mark has expired; and when a send timed out, ended `error` or threw after it began.
4. **It ends.** Once every member with a phone registered has been tried and nobody is left to retry, or 24 hours have passed since the opening and everyone was tried at least once, the poll is finished: the check leaves it alone, and a job still in the queue does nothing (DL3, DL4). Members to retry come after all those not yet tried, and after the 24 hours they are not sent to again.
5. **Only polls a member can open.** No message, from the first job or the check, for a poll that is a draft, waits, was stopped, has ended, has not opened, has no approving trustee, or is not for all members.
6. **A long run stops itself** after 10 minutes and the next check goes on from there; it never relies on being cut off.
7. **Language.** Each member gets the title and text in their own language (DL5). If the title or the text of that language is blank, both come from the other one: a message never mixes two languages. The cut at 240 characters never splits a character. ⛔ Still never a question or a choice in it.
8. **A fault on our side loses nobody.** If the channel settings cannot be loaded, the run ends with one alarm, nobody is marked and the poll is not finished. If our side cannot sign in to the notification service, those members count as not told and are tried again (DL3). Where nothing proves that the message was taken or refused, as in an outage, those members are not sent it again (DL2), and the run says so with one alarm. A check that cannot see all Pariwars says so with one alarm and queues nothing. One poll's failure does not stop the others.
9. **Only an app notification.** For a poll nothing goes to a member's WhatsApp, Telegram or SMS, whatever they agreed to, and their mobile number is not read (`-744`).

**The pop-up**

10. **The server says whether this member may be asked:** `may_ask` on the member's list of polls. `false` when their death is reported, when they are removed, or when they have not joined. It gives no reason. The list itself is unchanged.
11. **It appears** for a signed-in member when a main tab is in front, `may_ask` is true, and there is a poll they have not voted in and were not yet asked about on this phone. It shows W1, the poll's title, the last date, W2, and two buttons of equal weight.
12. **"Vote now"** closes it and opens that poll's own page. **"Later"** and Android's back close it. ⛔ No choice and no vote inside it.
13. **Once.** It never appears again for that poll and that member on that phone, also after the app was closed, or after signing out and in, or when the phone could not store it (then: not again while the app runs). Another member on the same phone is asked for themselves, also right after the first one signed out.
14. **One each time the app is opened** (reading 5), for the open poll that ends first. Not directly after a vote.
15. **It does not appear** over any page above the tabs, on the Shradhanjali tab, while the Trust's own pop-up is up or still loading, on an old answer, after the poll's end, or when the polls could not be read (nothing is said then). If another page comes in front, it closes. If its poll was stopped, ended or voted in while the app was away, it closes on the return, and the next open poll may be asked.
16. **It can be read and used** at font size 2.0 and with a screen reader in both languages: the heading is said once, focus cannot leave it, nothing is cut off.

## Tasks / Subtasks

- [x] **Task 0: before any code**
  - [x] 0.1 BigDev answered DL1 to DL10 and W1 to W5 (`2026-12-30-741`), then the way of sending (`2026-12-30-744`); each committed alone.
  - [x] 0.2 Rows `10-31` (news), `5-15` (push messages) and `5-16` (polls on the official channels) are in `epics.md` and `sprint-status.yaml`, backlog.
  - [x] 0.3 `git fetch`; rebase if main moved; `pnpm install`; re-read F3 to F7 in the code.
- [x] **Task 1: domain** (AC 1, 4, 5, 10), `packages/domain/src/surveys/read.ts` unless named
  - [x] 1.1 `isNoticeDue(row, now)`, PURE: open (`isSurveyOpen`), `approvedByDisplay` not null, `audienceScope === 'members-all'`. Used by the job at its start and before each send.
  - [x] 1.2 `listSurveysOwedNotice(db, at, limit)`: published, approved, `members-all`, `valid_from <= at < valid_until`, and `NOT EXISTS` a `completed` key `survey.notice.done:<survey_id>`. Oldest `valid_from` first, `clampLimit` (cap 500). ⚠ Cross-Pariwar on the service connection: write the DELIBERATE note as on `listSurveysWaitingFor`. `twt_service` already holds SELECT on both tables (0272, 0013).
  - [x] 1.3 **One rule for who is told.** Take the three conditions of `resolveSurveyAudienceMemberIds` (`SURVEY_VOTER_STATES`, `noStandingDeathReportSql`, `notRemovedSql`, with their literal `"members"."…"` qualifiers) into ONE private helper, used by both of its queries and by the new `mayBeAskedToVote(db, pariwarId, memberId)`.
  - [x] 1.4 `listMembersWithActiveDevice(db, pariwarId, memberIds)` in `device-token/registration.ts`: which of these members have an `active` registration (`principal_type = 'member'`), one query, the array bound as in `readMemberTextLanguages`. ⛔ No decryption.
- [x] **Task 2: the job, `apps/jobs/src/scheduler/survey-publish.ts`** (AC 2 to 9)
  - [x] 2.1 Build the store with the job's clock: `createKeyedStore(pool, { clock })`. ⚠ Today it uses the real clock while tests inject one; a TTL counted from `valid_until` then goes negative and `claim` throws.
  - [x] 2.2 **At the start, in this order:** the poll is there and `isNoticeDue`; one run at a time: claim `survey.notice.run:<surveyId>` for 15 minutes, `release` it in a `finally`; then, ⚠ UNDER that mark, it is not finished (`inspect('survey.notice.done:<surveyId>')` is `completed` ⇒ stop): read before it, a run could walk a poll that another finished a moment earlier. `reason` keeps `not-found`, `not-published` and `ended`, and gains `not-due`, `finished` and `running`.
  - [x] 2.3 **Marks that outlive the poll:** the TTL of `survey.publish:<alert>:<member>` is `valid_until − now + 30 days`. ⚠ The key's shape stays.
  - [x] 2.4 Walk the audience in chunks of 500. For each chunk read, once: who has a phone (1.4), and of those, who has a mark (`key = ANY($1)`, exact keys, any status), and the languages of the rest (`readMemberTextLanguages`; `null`, a Pariwar with no passport ⇒ each member's own choice by `readMemberChosenLanguages`, `DEFAULT_LOCALE` for those who never chose, and one alarm per run). ⛔ No mark and no other work for a member without a phone. **Order:** a member counted "to retry" gets the note `survey.notice.retry:<alert>:<member>` (the TTL of 2.3). Members with that note come after the whole audience was walked for those without it, and only before `valid_from + 24 h`; later they are only counted.
  - [x] 2.5 **Load the channel settings once per run,** just before the first member who has a phone: `resolveProviders({ pariwarId, category: 'alert_published' })`, or `DEFAULT_PROVIDER_REGISTRY` when the dependency is absent. If it throws: one alarm, stop, not finished (AC 8). Hand `fanOutAlert` a `resolveProviders` that returns this result, so it cannot fail there (F5b). Wrap its `push` providers so that `send` also notes each answer (`status`, `detail`, or `threw`).
  - [x] 2.6 **For each member, in this order:** (1) in one scoped transaction, `isNoticeDue` again (no ⇒ stop the run) and `notifications.resolvePushTargets`; (2) no target though a phone is registered (F5c), or this read threw ⇒ ⛔ no mark, count "to retry"; (3) claim the mark; (4) `fanOutAlert` with ONLY the push targets: `whatsapp`, `sms` and `telegram` are `null`, `costToggleEnabled: false`, `lastEngagementAt: null`; (5) 2.7. ⛔ Not `resolveMemberDeliveryContext`: it reads the mobile number (AC 9).
  - [x] 2.7 **When a mark is given back** (`release`, count "to retry"): only if every noted answer is `rejected`, each `detail` is `unrecoverable_token:…` or `transient:` plus a code of `PUSH_NOT_SENT_CODES`, and at least one is the latter. The list, exact: `messaging/message-rate-exceeded`, `messaging/device-message-rate-exceeded`, `messaging/server-unavailable`, `messaging/third-party-auth-error`, `messaging/authentication-error`, `messaging/mismatched-credential`, and since the code review `app/invalid-credential` (our side could not sign in; `-744` dated line, 2026-12-31). ⛔ Every other code (network errors, timeouts, `internal-error`, `unknown`), `error` and a throw count as told: recorded, or left pending with an alarm. When no phone `accepted` and not every phone is gone for good, the member is counted, and the run ends with one alarm. ⛔ `shouldRetryFanOut` is not asked for polls any more and is not edited: others use it (`-744` item 5).
  - [x] 2.8 **Budget:** after 10 minutes stop between two members and return. ⛔ Never hold a transaction across a send: the pool has 2 connections.
  - [x] 2.9 **Finished:** when the whole audience was walked and (nobody is "to retry" OR `now >= valid_from + 24 h`), claim and record `survey.notice.done:<surveyId>` with the TTL of 2.3. ⚠ A crash between the two leaves it `pending`: the next run finds `already_claimed` and must still record it. ⛔ Not when stopped by the budget, by 2.5, or because the poll was stopped or ended.
  - [x] 2.10 `buildSurveyAlert(survey, memberId, now, locale)`: the title and text of that language, or both of the other when either is blank (AC 7). Cut at the last whole character within 239 code points (`Intl.Segmenter`, grapheme), then "…".
  - [x] 2.11 Correct what becomes false: "seam" for Hindi, "every resolved target is used", the alarm text that cites `-394`, "no sweep" in this file, `boot.ts` and `packages/queue/src/index.ts` ("⛔ nothing sends the notice again …").
- [x] **Task 3: the check, new `apps/jobs/src/scheduler/survey-notice-sweep.ts`** (AC 1, 8)
  - [x] 3.1 `runSurveyNoticeSweep(deps, boss)`: `canReadAcrossPariwars` first (false ⇒ one alarm, end); `listSurveysOwedNotice`; one `boss.send(SURVEY_PUBLISH, envelope)` each, in its own try/catch; alarm at a full batch; one info line. Copy the shape of `runContributionNotifyRecoverySweep`, ⛔ not its `LIKE` count and ⛔ not its 300 s keys.
  - [x] 3.2 `QUEUE_NAMES.SURVEY_NOTICE_SWEEP = 'survey.notice.sweep'`; register beside `registerSurveyPublishWorker`; cron `*/15 * * * *`, IST, env `SURVEY_NOTICE_SWEEP_CRON` with the 5-field check in `main()`.
  - [x] 3.3 The API's queuing at approval stays as it is: it is the fast way, the check is the safety net.
- [x] **Task 4: API and contract** (AC 10)
  - [x] 4.1 `MemberSurveyListResponse` gets `may_ask: z.boolean()` with a line that `false` never says why. The handler asks `mayBeAskedToVote` in the same read. Re-emit `openapi/v1.yaml`. ⚠ The schema is `.strict()`: every fixture of this answer needs the field, and contracts tests are outside `tsc`.
- [x] **Task 5: the pop-up, new `apps/mobile/components/polls/PollPrompt.tsx`** (AC 11 to 16)
  - [x] 5.1 `lib/poll-prompt-memory.ts`: MMKV key `polls.asked.v1.<memberId>`, a JSON list of poll ids; the shape of `announcement-channels-dismissal.ts` with its injectable storage; a broken value reads as empty. When the pop-up writes it, drop ids no longer in the list just read (only if that list was complete). ⛔ Not cleared at sign-out (DL6): say so in `session-context.tsx` beside the two that are. It holds ids only, no words.
    **The same file holds, in memory (module level, by member id), what this run of the app knows:** the ids asked (for when the phone cannot store them) and whether this opening's turn is used, with `newOpening()` to give every member a new turn. ⛔ Not in a component's state: the pop-up, the poll's page and a second mounted Home must share it, and member B must not find A's turn used (AC 13, 14).
  - [x] 5.2 `pollToAsk(items, mayAsk, asked, now)` in `components/polls/copy.ts`, PURE: `to_vote`, `valid_until > now`, not asked, earliest `valid_until` first, then `survey_id`.
  - [x] 5.3 `<PollPrompt />` in `app/(tabs)/_layout.tsx`, after `<Tabs>` inside the `YStack`. Reads `usePollsQuery()`; reads again on focus and on return from the background (the pattern of `useOfferSection.ts`). ⚠ A new turn only when `active` follows `background`, as `left` in `app/(signup)/whatsapp.tsx`, ⛔ not on every `active` (reading 5). Decide only on an answer to a request sent after that moment: one already on its way is cancelled and sent anew, ⛔ never cancelled only (the card on Panchayat shares it). ⛔ Not while the app is in the background. A pop-up left up while the app was away is checked against a new answer (AC 15).
  - [x] 5.4 In front: `useIsFocused()` from `@react-navigation/native` (in this layout it speaks of the root Stack) and the last `useSegments()` entry is not `shradhanjali`. ⚠ The tabs stay mounted under every page, and after a fresh sign-in there are TWO mounted Homes: without the focus test it appears twice.
  - [x] 5.5 After the Trust's pop-up: read `useMemberBannersQuery(pariwarId)`; wait while it is loading or `data.popup` is set; an error counts as none. ⛔ `BannerHost.tsx` is not edited.
  - [x] 5.6 RN `Modal` as in `app/(signup)/whatsapp.tsx` (`transparent`, `onRequestClose`, safe-area padding, `ScrollView`). ⛔ Not BannerHost's overlay: Android's back does not close it. Buttons by the recipe of `[surveyId].tsx` (`height="auto" minH={48} noTextWrap`, own `<Text shrink={1}>`), ⛔ not `height={56}`.
  - [x] 5.7 Write the memory (5.1, both halves) and use the turn when it APPEARS. The poll's own page does the same for its poll (reading 3), so nothing pops up right after a vote.
  - [x] 5.8 "Vote now": close first, then `router.push('/(polls)/<id>')`. Heading through `useAnnounceOnChange`. ⚠ `whatsapp.tsx` notes, un-attested, that the window itself may read the heading too: listen on the emulator (Task 7), and if it is said twice, take the announcement out. ⛔ No live region, ⛔ no `setAccessibilityFocus` (it lands on the wrong control on a device).
  - [x] 5.9 W1 to W4 in `packages/i18n/locales/{hi,en}/polls.json`, read by `usePollT`.
- [x] **Task 6: tests and gates**
  - [x] 6.1 The tests of the next section.
  - [x] 6.2 `scripts/survey-advisory-invariant/check.ts`: add `survey-notice-sweep.ts`, `apps/mobile/lib/poll-prompt-memory.ts` and `apps/mobile/app/(tabs)/_layout.tsx` to `SCAN_PATHS`. The gate does not see a file that is not listed.
  - [x] 6.3 `friction-budget.md`: a heading `**Story 7.29 disposition (…):**` that says what the pop-up asks of a member and why no row, or a new row. Without either, CI refuses a change under `apps/mobile`. The gate reads committed history.
  - [x] 6.4 Lint and typecheck over the whole repository, then the root gates (`microcopy:test`, survey-advisory, openapi determinism, i18n parity, friction budget).
- [x] **Task 7: emulator pass** (Pixel, seeded API): the pop-up in Hindi and English, font 2.0, TalkBack, Android back, cold start, sign-out and in, a second member. BigDev looks first. TalkBack does not block landing (`-568`).
- [x] **Task 8: records.** `epics.md` 7.29; `deferred-work.md`: close "The notice … can be lost for good", "A job that dies part-way …" and 7.22-D2 for polls only; add the new items below. Sprint row and ledger.

### Review Findings

Code review 2026-12-31 (`bmad-code-review`, two chunks, three reviewers each, `main` 4de35a6e2..e4fd5f737; read only, ⛔ no test run). 2 decision (both answered, "1A 2A", now patches), 14 patch in all, 1 defer, 27 dismissed.

- [x] [Review][Patch] **High (decided 1A, dated line on `-744`). A revoked push key marks everyone told, with nothing sent and no alarm** — count `app/invalid-credential` as not sent: add it to `PUSH_NOT_SENT_CODES` and to Task 2.7's list (AC 8) [apps/jobs/src/scheduler/survey-publish.ts:80-87]
- [x] [Review][Patch] Medium (decided 2A, dated line on `-741`). W3 in Hindi becomes "अभी मतदान करें": the words, the story's W3 row and the tests that pin them [packages/i18n/locales/hi/polls.json]
- [x] [Review][Patch] Medium. Members to retry are walked first at every run; once they fill the 10 minutes, those behind them are never tried and the poll never finishes; no `ORDER BY` (AC 4, AC 6, DL3) [apps/jobs/src/scheduler/survey-publish.ts:313-335,404]
- [x] [Review][Patch] Medium. An unproven `rejected` (network error, unknown code) counts as told with no alarm: a whole outage is silent [apps/jobs/src/scheduler/survey-publish.ts:383-394]
- [x] [Review][Patch] Medium. No test fails if `<PollPrompt />` is taken out of the tabs layout (AC 11) [apps/mobile/app/(tabs)/_layout.tsx:102]
- [x] [Review][Patch] Low. A released member is sent to once more after 24 hours; the Tests row says "not at 25 h" and its test expects the try (DL3) [apps/jobs/src/scheduler/survey-publish.ts:404; apps/jobs/tests/survey-notice-live.test.ts:201]
- [x] [Review][Patch] Low. "Finished" is not read again after the run mark is claimed: a run can walk a poll finished a moment before (AC 4) [apps/jobs/src/scheduler/survey-publish.ts:268-272]
- [x] [Review][Patch] Low. A Pariwar with no passport gives EVERYONE the default, also a member who chose English, and the alarm says otherwise (AC 7) [apps/jobs/src/scheduler/survey-publish.ts:325-329]
- [x] [Review][Patch] Low. A pop-up left up while the app was away still says "A poll is open" for a poll since stopped or ended (AC 15) [apps/mobile/components/polls/PollPrompt.tsx:57,103]
- [x] [Review][Patch] Low. `refetch({ cancelRefetch: false })` can decide on a request sent before the app was away (Task 5.3, AC 15) [apps/mobile/components/polls/PollPrompt.tsx:59]
- [x] [Review][Patch] Low. An answer arriving while the app is in the background records a poll as asked, unseen (AC 13) [apps/mobile/components/polls/PollPrompt.tsx:59-70]
- [x] [Review][Patch] Low. `left` is a local of an effect that re-subscribes, so an opening can be missed on an iPhone (AC 14) [apps/mobile/components/polls/PollPrompt.tsx:83-94]
- [x] [Review][Patch] Low. The sign-out leg cannot fail for a multi-line import, and its comment names a test that says nothing of polls (AC 13) [apps/mobile/tests/unit/poll-prompt-memory.test.ts:52-57]
- [x] [Review][Patch] Low. Records and comments: "lost for good" is marked FIXED though its audit-lines half is not; the 10.15 large-Pariwar line has no 12-31 note; `queue.ts:9` still names `resolveMemberDeliveryContext` [_bmad-output/implementation-artifacts/deferred-work.md:18231; apps/api/src/modules/surveys/queue.ts:9]
- [x] [Review][Defer] The Trust's show-once pop-up or banner vanishes a moment after it appears; the poll pop-up can then take its place [apps/mobile/components/banners/BannerHost.tsx] — deferred, pre-existing (Story 10.9)

## Tests

| AC | Test (each new one is seen to fail without its fix) |
|---|---|
| 1, 8 | Live DB: a due poll with no job is queued; the finished one, the unapproved one, the stopped, ended and not-yet-open ones are not. ⚠ The check touches every Pariwar: assert on own ids, never on counts. A login without cross-Pariwar reads: one alarm, no send |
| 8 | ⭐ `resolveProviders` throws: no mark, one alarm, not finished; the next run tells everyone |
| 2 | Three members with phones. Put in place what a dead run leaves: the first one's mark `completed`, the second's `pending`, the run mark `pending` and expired. The run tells the third only, and the poll is finished |
| 3 | ⭐ **After the clean-up:** the first run's clock is 25 hours in the past and one member's registration cannot be read, so the poll is NOT finished (else the finished mark hides what is tested). Run `purgeExpiredKeys`' statement for own keys, run again now: nobody twice |
| 3 | **Two runs at once, two legs,** each with a barrier, ⛔ a timer: (a) the second finds the run mark and does nothing; (b) the run mark has expired, both walk: one send for each member. Leg (b) is what proves the member's own mark |
| 3 | A provider that throws after it took the message; `transient:app/network-timeout`; `transient:unknown`: no second send. With two phones: one timed out and one `message-rate-exceeded`: no second send |
| 4 | `message-rate-exceeded`, and a registration that cannot be read: tried again at 23 h, not at 25 h; then finished. The same for `app/invalid-credential`. Only `unrecoverable_token`: finished at once. A finished poll: a job still in the queue tells nobody, also not one who joined since; also when another run finishes it just before this one takes the run mark. Budget reached: not finished. ⭐ Every send uses a whole run and is refused: the second run tries the member not yet tried, not the first one again |
| 3, 8 | An answer that proves nothing: one alarm for the run; none when one of the member's phones took the message |
| 5 | `approved_by_display` NULL and a `state` poll: no send (positive control beside it) |
| 7 | Chose `en`, chose `hi`, never chose × Pariwar `hi` and `en` (⚠ seed the Pariwar's passport row, or those who never chose fall to the default); no passport: a member's own choice holds; a blank Hindi title with a Hindi text; a cut inside a Devanagari cluster and an emoji |
| 9 | A member with a WhatsApp yes, Telegram and a mobile number: one push, nothing else, and the number is never decrypted |
| 10 | Death reported, released as found alive, removed, suspended, not joined; the list has the same items either way; the body names no reason |
| 11-15 | `poll-prompt-render.test.ts`: real `t()` in both languages, `Modal` and `AppState` mocks from `wa-signup-step-render.test.ts`. One leg per clause of AC 15; two mounted copies, one focused: one pop-up, also when focus then moves to the other; a write that throws; member B after member A in one run; `inactive` then `active`: no new turn; `background` then `active`: a new turn; a vote, then back on a tab: none. Left up while the app was away: its poll stopped or voted in ⇒ it goes; the read fails ⇒ it stays until the last date. A request sent before the app was away, also the first of all; an answer that comes in the background; `background`, `inactive`, `active`: the turn is not lost. The first request sent anew while a page comes in front: the polls are read all the same |
| 11 | `poll-prompt-memory.test.ts`: `<PollPrompt />` stands in the tabs' layout |
| 13 | `announcement-channels-signout.test.ts`: signing out, through the real session provider, does not clear it. `poll-prompt-memory.test.ts`: broken JSON |

⚠ **Existing tests that must change, on purpose:**
- `apps/jobs/tests/survey-publish.test.ts`. **Its dates:** `NOW` and the window are fixed in the past; with 2.1 and 2.3 their marks read as expired by the tests' own real-clock store. Take all three from the real clock. **"Nor is one that ENDS while its notice is going out"** counts how often the clock is read (`asked <= 2`); the job now reads it more often: move the clock from the send, not from a count. **Members need a registered phone,** no longer a mobile number: "a poll stopped while its notice is going out" too. **"R4: persists the SMS non-send reason"** loses its subject: replace it by the leg of AC 9. `buildSurveyAlert` takes a language.
- `apps/api/tests/integration/surveys/surveys.spec.ts`: two exact `{ items: [], next_offset: null }`.
- `apps/mobile/tests/unit/polls-screens-render.test.ts`: its list fixtures need `may_ask`, and the poll's page now loads `lib/mmkv`: mock it, as `wa-signup-step-render.test.ts` does.

## Dev Notes

### What must not break
- One audience rule: `resolveSurveyAudienceMemberIds` stays the only source of who is told; the job writes nothing to `surveys`.
- News, the contribution messages and moderation notices send as before: ⛔ no change to `fanOutAlert`, `resolveMemberDeliveryContext` or `shouldRetryFanOut`.
- A poll stopped or ended while its message goes out is not sent to the rest (Story 7.22).
- Polls stay out of the phone's 7-day store (`gcTime: 0`). `PollsEntry` shares the query and must render as before.
- `banner-host-render.test.ts` reads `(tabs)/_layout.tsx` as text: `<BannerHost />` stays above `<Tabs`.

### Do not
- ⛔ Repair the contribution message's F9 or news here. ⛔ Send members in parallel. ⛔ A new alert category. ⛔ Let the sweep send by itself: one path sends. ⛔ Post to the official channels: row `5-16`.
- ⛔ A repair for polls the OLD job already sent: their marks are gone after 24 hours, so a poll still open when this first runs would be sent again. Nothing is deployed, so there is none. If that changes before landing, stop and ask.
- ⛔ `quorum` or "the poll decides" anywhere in a scanned file: the survey-advisory gate reads `components/polls`, `app/(polls)`, `polls.json`, the domain folder, `survey-publish.ts`, `boot.ts` and the queue file, and with 6.2 the new ones.

### Known limits
- Google's own library repeats a send by itself after a broken connection (up to 4 times). "Never twice" is about what this system does.
- The channel settings are loaded for all channels together, so a broken WhatsApp or Telegram setting of a Pariwar also holds back its poll notifications, with an alarm at each run. It is so for every message today.
- A push key that stays broken for more than 24 hours after a poll opens still loses that poll's message, with an alarm at each run (`-744` dated line). The pop-up is not affected.
- No migration gives the jobs login the right to read `members` or `member_device_tokens`. That is so for every member message today and belongs to roster Row 26 (the jobs login's role). The check itself needs only the two tables of 1.2.

### New item for `deferred-work.md`
- **Large Pariwar:** members with a phone are sent to one after another. Not measured. Trigger: a Pariwar with more than about 10,000 registered phones, or the first measured run over an hour.

### Files
| File | Change |
|---|---|
| `packages/domain/src/surveys/read.ts`, `index.ts` | three functions, one shared condition |
| `packages/domain/src/device-token/registration.ts`, `index.ts` | who has a phone |
| `packages/domain/src/member/preferred-locale.ts` | each member's own choice, for a Pariwar with no passport |
| `apps/jobs/src/scheduler/survey-publish.ts` | Task 2 |
| `apps/jobs/src/scheduler/survey-notice-sweep.ts` | NEW |
| `apps/jobs/src/boot.ts`, `packages/queue/src/index.ts` | register, name, comments |
| `packages/contracts/src/surveys/dto.ts`, `openapi/v1.yaml`, `apps/api/src/modules/surveys/member-handlers.ts` | `may_ask` |
| `apps/mobile/components/polls/PollPrompt.tsx`, `apps/mobile/lib/poll-prompt-memory.ts` | NEW |
| `apps/mobile/components/polls/copy.ts`, `app/(tabs)/_layout.tsx`, `app/(polls)/[surveyId].tsx`, `lib/session-context.tsx` (comment) | Task 5 |
| `packages/i18n/locales/{hi,en}/polls.json` | W1 to W4 |
| `scripts/survey-advisory-invariant/check.ts`, `friction-budget.md` | Task 6 |

### References
- Decisions: `2026-12-30-744` · `2026-12-30-741` · `2026-12-30-740` and its dated line · `-730` (DL5) · `-674` · `-675` · `-590` · `-584` Q3 A · `-613` DL8 · `-394` item 1 · `-404` FS5 · `-387` LS11 · `-568`
- Story 7.22 (`7-22-polls-approved-by-a-trustee-with-results-members-see.md`), its two deferred findings on the notice · Story 10.9 (`BannerHost`) · Story 12.4 (`useOfferSection`: offers are hidden on a phone whose member is reported dead)
- UX: `ux-design-specification.md` Pattern 2 says modals are for irreversible actions only. **This pop-up departs from it, by BigDev's request** (`-740`, dated line); hence once only, two equal buttons, no urgency
- `docs/runbooks/job-queue-operations.md` §3: how to stop a cron that runs away

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`)

### Implementation Plan

- **Four keys, no table.** A mark for each member, one for a member a run could not reach, one for the run, one for "finished" (`survey-publish.ts`, header). A member is marked just before THEIR send, so a run that dies leaves out one member.
- **The order of a run (code review):** members not yet tried first, then, during the first 24 hours, those a run could not reach. So retries never fill a run ahead of those nobody has tried (Task 2.4, 2.9, AC 4, AC 6).
- **The pop-up decides on the answer it asked for** (`PollPrompt.tsx`, `ask`): it reads the polls when nothing is in the way, and a page or the Trust's pop-up that comes in between makes that answer count for nothing.

**Built otherwise than a task says, each to the same end:**
- 5.3: "an answer that arrived after that moment" was first a comparison of times. Two events in one millisecond decided it wrongly in the tests. Now the read's own answer is used.
- 5.7: the poll's own page uses the turn when it is LEFT, not when it opens. Using it at the start had no effect a test could see, and did not cover the app being away in between.
- 5.6: the heading is a `Text`, as on the poll screens. `H2` cut off the top of "है" (seen on the emulator).
- 2.4: the geography is no longer loaded: a notice is due only for a poll for all members, which needs none.
- Added to 2.2: a run that lasted longer than its own mark does not drop it, since by then it may be another run's.

### Debug Log References

- **Mutants, on the test server.** The job: 19, all killed (`survey-notice-live`, `survey-publish`). The pop-up, its memory and the poll's page: 23, all killed. Two were not at first: a redundant check, removed, and legs that waited too short a time to test anything, repaired. ⚠ Not mutated: the domain reads, the check itself and the API field.
- **Mutants of the code review's fixes** (2026-12-31): the job 9, on the test server, all killed; one of them needed a new test ("finished" read before the run mark). The pop-up, its layout line and the sign-out: each new test fails on the code before its fix. The second validation found one more fault by reading (a first read cancelled and not sent again leaves the card on Panchayat empty): shown by a test, then fixed.
- **Emulator pass** (Pixel_9, the installed dev client, JS from this branch; the API and a throwaway database on the test server). Seen: right after sign-in, the poll that ends first, W1 to W4 exact; Android's back; the next poll after leaving and returning; none on Shradhanjali, then one on Panchayat; "Vote now", a vote, and none on going back; none after a cold start; a second member asked right after the first signed out, and the first not asked again; the phone holds ids only; font 2.0 in Hindi and English, nothing cut; none with the death reported and a new poll open, one after the claim was taken away.
- **BigDev looked** at the pop-up on the emulator (2026-12-31, Hindi, font 1.0). Asked "Is the pop-up fine as it is?": *"yes"*. Both looks are from BEFORE the code review: the Hindi button then said "अभी मत दें".
- **Second look, after the code review** (2026-12-31, the same emulator, at `fce4dd339`). Seen: "अभी मतदान करें" on one line at font 1.0 and 2.0, nothing cut; a pop-up whose poll was stopped while the app was away goes on the return, and the next open poll is asked; one whose poll is still open stays. BigDev looked (Hindi, font 1.0). Asked "Is the pop-up fine with the new button?": *"yes"*. Also seen, not repaired: changing the phone's text size while a pop-up is up starts the screen anew, and the pop-up of the next poll takes its place; the first is still under Panchayat.
- **Not run:** TalkBack (`-568`, `7.29-D3`); an iPhone. **Not seen on a phone:** the message itself (F1).

### Completion Notes List

- **Full `ci:local`** on the test server at `e60396888`: 44 of 45. Red: `lint` (unused names in one app test), fixed in `6b5970b81`. After it only app files changed (that test, and the pop-up's heading). At the last code commit `081e7f7a5`: lint and typecheck of every package 42 of 42, all 4,380 app tests, and the microcopy, survey-advisory, friction and i18n gates green. ⚠ The whole run was not repeated there.
- **Rebased onto main `4de35a6e2`** (2026-12-31; Story 6.43, 43 commits; no poll code in them). The commit ids above are from before it: `e60396888` is now `32d5d377f`, `6b5970b81` is `521555945`, `081e7f7a5` is `7e78f3d4f`. Ten commits before and after, each with the same changed lines. Run on the result: build, migration 0273, lint and typecheck 42 of 42, unit tests 39 of 39 packages, this story's live-database suites (domain 132, jobs 392 with news and contribution messages, API 28), six root gates. ⛔ Not run on it: the full `ci:local`; that comes once, after the code review.
- **After the code review** (`b5ccfa388`, on the test server): lint and typecheck 42 of 42; live-database suites domain 132, jobs 396 (with news and contribution messages), API 28; all 4,425 app tests; six root gates. The unit tests of every package ran before the last test-only and pop-up changes: 38 of 39 packages, `bank-parsers` red once under load (a `limits` answer in its 5,000-deposit test, not this story's code) and 375 of 375 when run alone. 
- **Full `ci:local`** (2026-12-31, on the test server, a fresh database, at `f94d862b1`): 45 of 45, on the first run.
- **A second reader** read the last pop-up fix and the two new tests and found nothing wrong in them, and one older fault: a session that ends while the polls are read again left the OLD answer, which could use up a poll's one pop-up though it never appeared. Shown by a test, fixed (`3156c1a46`, after that full run); on it, lint and typecheck of the app and all 4,426 app tests green.
- **Rebased onto main `731494375`** (2026-12-31; the second review of Story 6.43, three commits; no poll code in them). 16 commits before and after, each with the same changed lines. Commit ids above are from before it: `b5ccfa388` is now `005faaaa0`, `fce4dd339` is `93c5ae1b7`, `f94d862b1` is `4191c0313`, `3156c1a46` is `23eea33b5`. On the result: lint and typecheck of the app and the jobs, all app tests, the live suites of this story and of 6.43's changed job, four gates: green.
- No phone receives the message until row `5-15` is built. Until then the pop-up is what tells members.
- The jobs login still needs the right to read `members` and `member_device_tokens` (roster Row 26). The check says so with one alarm each time if it cannot read across Pariwars.

### File List

- `.decision-log.md`
- `_bmad-output/implementation-artifacts/7-29-members-are-told-of-a-poll.md`
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/planning-artifacts/epics.md`
- `apps/api/src/modules/surveys/member-handlers.ts`
- `apps/api/src/modules/surveys/queue.ts`
- `apps/api/tests/integration/surveys/surveys.spec.ts`
- `apps/jobs/src/boot.ts`
- `apps/jobs/src/scheduler/survey-notice-sweep.ts` (new)
- `apps/jobs/src/scheduler/survey-publish.ts`
- `apps/jobs/tests/_survey-notice-world.ts` (new)
- `apps/jobs/tests/survey-notice-live.test.ts` (new)
- `apps/jobs/tests/survey-notice-sweep.test.ts` (new)
- `apps/jobs/tests/survey-publish.test.ts`
- `apps/mobile/app/(polls)/[surveyId].tsx`
- `apps/mobile/app/(tabs)/_layout.tsx`
- `apps/mobile/components/polls/PollPrompt.tsx` (new)
- `apps/mobile/components/polls/copy.ts`
- `apps/mobile/lib/poll-prompt-memory.ts` (new)
- `apps/mobile/lib/session-context.tsx`
- `apps/mobile/tests/unit/announcement-channels-signout.test.ts`
- `apps/mobile/tests/unit/poll-prompt-memory.test.ts` (new)
- `apps/mobile/tests/unit/poll-prompt-render.test.ts` (new)
- `apps/mobile/tests/unit/polls-screens-render.test.ts`
- `friction-budget.md`
- `openapi/v1.yaml`
- `packages/contracts/src/surveys/dto.ts`
- `packages/domain/src/device-token/index.ts`
- `packages/domain/src/device-token/registration.ts`
- `packages/domain/src/member/preferred-locale.ts`
- `packages/domain/src/surveys/index.ts`
- `packages/domain/src/surveys/read.ts`
- `packages/domain/tests/integration/device-token/device-token.spec.ts`
- `packages/domain/tests/integration/surveys/poll-notice.spec.ts` (new)
- `packages/domain/tests/surveys/notice.test.ts` (new)
- `packages/i18n/locales/en/polls.json`
- `packages/i18n/locales/hi/polls.json`
- `packages/queue/src/index.ts`
- `scripts/survey-advisory-invariant/check.ts`

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-30 | 1.0 | Created by `bmad-create-story 7.29`. DL1 to DL10 and W1 to W5 proposed, not answered |
| 2026-12-30 | 1.1 | Answered, all as proposed (`-741`). F11, DL7 and the policy sentence say plainly when the pop-up could reach a family, and what the rule cannot prevent. Rows 10-31 and 5-15 added |
| 2026-12-30 | 1.2 | Validated (`bmad-create-story validate 7.29`; read only, nothing run). By `-744` a poll is told personally only by an app notification; WhatsApp, Telegram and SMS go, and the official channels get row `5-16`. Fixed: a settings fault no longer marks everyone told; the job itself stops at a finished poll; a mark is given back only for codes that prove nothing was sent; one shared turn for the pop-up, for each member; the tests that go red are named; two CI gates added. ACs 9 to 15 are now 10 to 16 |
| 2026-12-31 | 1.3 | Built (`bmad-dev-story 7.29`). Tasks 1 to 6 and 8 done; Task 7 waits for BigDev's look. Found by the emulator and fixed: the heading was cut off in Hindi. New items `7.29-D1` to `D3` |
| 2026-12-31 | 1.4 | BigDev looked at the pop-up: *"yes"*. Task 7 done; status review |
| 2026-12-31 | 1.5 | Rebased onto main `4de35a6e2`; checks green on the result. Records only |
| 2026-12-31 | 1.6 | Code review (`bmad-code-review 7.29`): 2 decisions answered "1A 2A" (dated lines on `-741` and `-744`), 14 patches applied, 1 item deferred (Story 10.9). W3 in Hindi changed; members to retry come after those not yet tried |
| 2026-12-31 | 1.7 | Validated again after the review (`bmad-create-story validate 7.29`): 9 points, all applied (BigDev: "yes"). The tasks, ACs 4, 8, 15, DL3, tests, limits and file list say what the code does since the review; the job's new tests are proven by mutants; one fault in the pop-up fixed. Status stays review |
| 2026-12-31 | 1.8 | BigDev looked at the pop-up with the new button: *"yes"*. Records only |
| 2026-12-31 | 1.9 | Full `ci:local` 45 of 45. A second reader's finding fixed (a session that ends while the polls are read). Rebased onto main `731494375` |
| 2026-12-31 | 2.0 | PR #452 LANDED on main by fast-forward, `731494375..00d7321cc`, 17 commits, `scripts/land.sh 452`; PR run `52917854168` 53/53 on attempt 1; `main`'s run `52919978197` 53/53 on attempt 1. `code-escrow-mirror` red as on every push (unset secret). Row done. ⚠ Not live: nothing is deployed, and no phone receives the notification until row `5-15` is built |
