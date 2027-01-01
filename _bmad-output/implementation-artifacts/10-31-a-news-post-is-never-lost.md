---
baseline_commit: 8011fe805
---

# Story 10.31: A News Post Is Never Lost `[CORRECTIVE]`

Status: done

**Decided:** DL0 to DL6 and the staff words W1 to W6 (BigDev, `2026-12-31-752`), all as proposed. The audiences "role" and "cohort" leave the staff page (`-752`, dated line, item 9). Nothing is open. No question for the Trustee Panel (see "Why no Panel question"). Story 5.15 has landed: nothing holds the build.

<!--
v1.0 (2026-12-31) - CREATED by bmad-create-story 10.31 at 8180aa809 (= origin/main, fetched the same day), worktree .claude/worktrees/10-31-news-never-lost, branch
story/10-31-a-news-post-is-never-lost, no upstream: push the first time with an explicit refspec. No node_modules yet: `pnpm install` in the worktree first.
NUMBERS, seen on every local and fetched branch and in every worktree: decision ids: -752 is this story's | migration: 0276 is the highest (2027-01-01), 0277 is free |
rows: 10-32 is added by this story; 5-17 to 5-19 and 10-33 to 10-35 are on main | permission key, flag, ADR, event type, roster row: NONE.
Everything below was READ in the code. Nothing was run or tried, and no repository code was changed. Line numbers drift: re-read the FUNCTION they name.
v1.1 (2026-12-31) - DL0 to DL6 and W1 to W6 answered, all as proposed (`2026-12-31-752`, committed alone). Row 5-16 widened, row 10-32 added.
v1.2 (2027-01-01) - VALIDATED by bmad-create-story validate 10.31 and rebased onto main 8011fe805 (backup/10-31-pre-rebase-2027-01-01). 12 findings, all applied, and "role" /
"cohort" off the page (BigDev, "aa"). Read in the code; nothing was run.
-->

## Story

As a **Pariwar Admin**,
I want a news post to be published on time and its message to reach everyone it is for,
so that a fault nobody sees does not keep news from members.

## Why this story exists

A news post depends on one job, queued once. If queuing fails, a scheduled post is never published. If the job runs too early or stops part-way, members are not told, and nobody notices. Row 10-31 was added for this (`2026-12-30-741` item 9). Story 7.29 repaired the same fault for polls and is on main: **this story uses its machinery, it does not write a second one.**

## What was found

| # | Fact | Where |
|---|---|---|
| F1 | **A scheduled post whose job was never queued is never published.** The code says a "sweep" heals this; there is none | `news-blog/handlers.ts`, `schedule` |
| F2 | **The job is queued BEFORE the post is saved.** The save happens in `onSend`, after the handler. A fast worker finds the post "not published" and tells nobody, for good. The audit line is also written before the save, so it can stand for a change that was never made | `handlers.ts`, `publish`, `schedule`; `multi-tenant/index.ts` |
| F3 | The job marks EVERY member as taken, then sends one by one. If it dies, the next run finds everyone taken and sends nothing | `news-publish.ts`, `runNewsPublish` |
| F4 | ⛔ The marks last **24 hours**. A repeated check would tell everyone again. It can happen today too: the API lets a *scheduled* post be published by hand, and its old job then fires days later (the staff page does not offer this) | `NEWS_PUBLISH_MEMBER_IDEMPOTENCY_TTL_SECONDS`; `status.ts` |
| F5 | ⛔ The job frees a member's mark when a send throws or ends unsent, also when the message may have gone | `runNewsPublish`, the `catch` and the `shouldRetryFanOut` branch |
| F6 | ⚠⚠ **The app has no page for news, and the server has no route a member could read it by.** A post for members exists for them ONLY as the message: its title and the first 240 characters. Nobody can read the rest, or read it again. Story 10.5 left the page out because the link in the message would open one (2026-07-30); that page was never built. The PRD asks for it (FR-51, "member feeds"). A tap on it opens Home (Story 5.15, on main) | no `news` in `apps/mobile`; `news-blog/routes.ts` is staff only; `lib/push-tap.ts`, `pageForLink` |
| F7 | ⚠⚠ **News for "all members" leaves out everyone who is still waiting.** It goes to `active` and `active-in-grace` only. A new Pariwar's members are all in `lock-in`, so its first news would reach nobody. Polls had the same fault; Story 7.22 repaired it there. The comment claims the same list as "valid" members, but that list has `lock-in` in it | `NEWS_DISPATCH_MEMBER_STATES`; `SURVEY_VOTER_STATES`; `VALID_STATES` |
| F8 | Staff can tick four ways of sending. **SMS never sends:** no words are registered for news. WhatsApp is tried only when no app notification went. Telegram goes in addition, to members who linked it | `NewsPage.tsx`; `fanOutAlert`, `smsRung` |
| F9 | The message is in English only, though the Hindi is required for every post to all members | `buildNewsAlert` |
| F10 | The PRD wants a scheduled publication audited like one by hand. **The job writes no audit line** | FR-51; `runNewsPublish` |
| F11 | ⛔ **The service login that the jobs run on has no right on `news_posts`.** Migration 0085 granted it to `twt_app` only, and `withPariwarScope` does not change the role. With `twt_service`'s rights alone, neither the job nor a check can read a post. ⚠ The role alone does not pass row security either: its only policies are for `twt_app`. The jobs login has `BYPASSRLS` of its own | `0085`; `db.ts`, `setPariwarScope`; `boot.ts`, `SERVICE_DATABASE_URL` |
| F12 | A `public` post is on the website and is sent to nobody. `role` and `cohort` reach nobody either: members have no such attribute. Known since 10.5 and 1.19. The staff page offers both all the same. A `state` name that is mistyped also reaches nobody, with only an info line in the log | `resolveAudienceMemberIds`; `NewsPage.tsx` |
| F13 | A post scheduled far ahead is safe in the queue: pg-boss keeps a job until its start plus 14 days | pg-boss `plans.js`, `keep_until` |
| F14 | **The jobs for news run one at a time,** and one telling may take 10 minutes. A post of another Pariwar whose time has come waits behind it | `registerNewsPublishWorker`; pg-boss `manager.js`, `localConcurrency = 1` |

## Build decisions: ANSWERED 2026-12-31 (`2026-12-31-752`; all are the author's)

| # | Question | **Decided** and its cost | Not chosen and its cost |
|---|---|---|---|
| DL0 | By which way is a member told of news personally? (`2026-12-30-744` item 4) | **Only by an app notification, as for polls.** The four tick boxes become one. Changes FR-51's choice of channels, by name. Cost: no phone receives one until row `5-15` is live, no iPhone until `5-17`. A member who said yes to WhatsApp gets no news there, although the app tells them *"When an app notification does not reach you, TWT will send the notice on WhatsApp instead"* (already so for polls) | B: keep WhatsApp and Telegram, chosen for each post. About half as much work again: "never twice" must then hold over three ways of sending. WhatsApp messages are paid |
| DL1 | Do the Trust's official channels carry news? | **Yes, but only posts for the public: the title and a link to the website. Built in row `5-16`, which is widened; ⛔ not here.** Cost: nothing appears there until `5-16` is built; news for members only is never there, because anyone can follow the channels | B: news never goes there. Less work; followers do not hear of it |
| DL2 | A scheduled post is found late, for example after the system was down | **It is published as soon as it is found, however late, and members are told then.** Normally that is at most 15 minutes. Cost: after a long outage, "meeting tomorrow" can come out after the meeting | B: more than a day late, it waits for staff to decide. A new button and new words |
| DL3 | How long does the system go on telling members? | **7 days from publication; a member who was certainly not reached is tried again during the first 24 hours** (as polls). The marks are kept 30 days. Cost: if the jobs service is down for more than 7 days after a publication, the rest are not told | B: without end. The marks would have to be kept for ever |
| DL4 | Who gets news "for all members"? (F7) | **Everyone who has joined, also during the waiting period: the same people as for polls.** Still ⛔ removed members and those reported dead (ruled, `-584`, `-590`). The same for a post for one state. Cost: people whose identity is not checked yet, and those whose fee has lapsed, get the Trust's news too | B: as today. In a new Pariwar nobody gets news until the first waiting periods end |
| DL5 | Where does a member read the whole post? (F6) | **A row of its own, `10-32`: a page for news in the app, wanted before go-live.** Cost: until it is built, members read only the notification; the staff page says so (W3) | B: in this story. New pages, a new route, words for members; about twice the work. C: no page; the 240 characters are all there is |
| DL6 | Language, and "never twice" | **Exactly as polls:** the member's own language, else the Pariwar's; a member who may already have got the message is not sent it again. Cost: that member may get none | B: other rules than for polls. Two kinds of behaviour to explain |

### Words for staff (English page): APPROVED (`-752` item 8), use exactly

| # | Where | Words |
|---|---|---|
| W1 | The one tick box, ticked for a new post | *"Send members an app notification"* |
| W2 | Under it, for a public post (the box is hidden) | *"A public post appears on the website. No member is notified."* |
| W3 | Under it, for every other post, until row `10-32` is built | *"The app has no page for news yet. Members read only the notification: the title and about the first 240 characters."* |
| W4 | Page introduction, replaces the one that speaks of "the chosen channels" | *"Write announcements for members. A different admin reviews every post before it can be published."* |
| W5 | When it is not known whether a press was saved | *"We do not know whether this was saved. Refresh the page and look at the post before you try again."* |
| W6 | Heading over the box, replaces "Channels" | *"Notification"* |

⛔ No new words for members: the message is the post's own title and text.

## How the epic is read

1. **"When the system next checks"** is every 15 minutes, as for polls.
2. **"Those not yet told are told, and no member is told twice":** where the two conflict, never twice wins (DL6).
3. **"Everyone it is for"** is the audience the author chose, as DL4 reads it.
4. **The time of publication** (`published_at`) is when it really happened, not when it was planned.

## Policy meaning (AI-10-1)

No predicate that gates a member's access to a benefit is added or changed. DL4 widens who receives the Trust's general news. In a member's words: *"Once I have joined, the Trust's news for all members comes to me, also while I am still waiting. If the Trust removed me, or my death is reported, it does not."* The two exceptions were ruled by the Panel (`-584` Q3 A, `-590`) and stay. Not checked against the Niyamavali: no benefit depends on it.

## Why no Panel question

§0 was applied. By which way a message goes, and that a fault is repaired, are the author's; `-744` decided the same for polls. DL4 is the nearest to the Panel: it changes who hears the Trust's news. No ruling is moved: the Panel ruled only whom news leaves OUT, and that stays. No one is owed or refused anything, and nothing about a person is disclosed. BigDev was told that none of the questions is the Panel's, and approved. DL1's line for the Panel is carried by row `5-16`.

## Acceptance Criteria

**Published on time**

1. **A scheduled post whose job was lost is published.** Given a scheduled post whose time has come, with no job in the queue, when the next check runs, then it is published and its members are told. This holds for every audience, also `public`. Telling the members of one post never holds up the publication of another by more than the one run that is already at work (F14).
2. **Never before its time, and once.** A job or check that comes before the planned time does nothing. Two at once publish once.
3. **Saved first.** The API queues the job and writes the audit line only after the post is saved. If it cannot be known whether it was saved, the answer says so (503, W5), and no line is written.
4. **A publication by the system has its audit line,** `news.published`, without a person's name in it.

**Members are told**

5. **A message that was never sent is sent.** Given a post published less than 7 days ago whose message is not finished, and no job, when the next check runs, then every member of its audience with a phone registered is told.
6. **A job that stopped part-way is finished.** Those not yet reached are told, those already told are not. At most the ONE member it was busy with is left out.
7. **Never twice.** Also after the hourly clean-up of old marks; with two jobs at once, also after the first one's run mark has expired; after a send that timed out, ended `error` or threw; and when an old job fires weeks after the post was published by hand (F4).
8. **It ends.** Once everyone with a phone has been tried and nobody is left to try again, or after 24 hours when everyone was tried at least once, it is finished. More than 7 days after publication nothing is sent.
9. **Only an app notification.** Nothing goes to a member's WhatsApp, Telegram or SMS, also for an old post that had those ticked, and their mobile number is not read. Without the tick nobody is told, and the post is published all the same.
10. **To whom:** everyone who has joined (DL4), for all members or for one state; ⛔ not a removed member, ⛔ not one whose death is reported, ⛔ not one who has not joined or has left. A post for one state that reaches nobody raises one alarm.
11. **In the member's language** (DL6). If the title or text of that language is blank, both come from the other one. The cut at 240 characters never splits a character.
12. **A fault on our side loses nobody:** as Story 7.29 AC 8. A check that cannot see all Pariwars says so with one alarm and queues nothing. One post's failure does not stop the others.

**The staff page**

13. One tick box (W1) in place of four, with W2 or W3 under it. An old draft that had WhatsApp, SMS or Telegram ticked can still be saved. The audience list offers `public`, `members-all` and `state` only; a draft that already has `role` or `cohort` still shows it. When it is not known whether a press was saved, W5 is the ONLY text in the error box.

**Polls**

14. **Nothing changes for polls.** Their existing tests pass with ⛔ no edit.

## Tasks / Subtasks

- [x] **Task 0: before any code**
  - [x] 0.1 BigDev answered DL0 to DL6 and W1 to W6 (`2026-12-31-752`), committed alone. It names what it moves: FR-51's choice of channels, `-744` item 4, `-394` item 1, and 10.5's decision that no page is built.
  - [x] 0.2 Row `5-16` is widened and row `10-32` added (backlog), in `epics.md` and `sprint-status.yaml`; FR-51 has a dated note.
  - [x] 0.3 Story 5.15 is on main. Its `PUSH_NOT_PROVISIONED_CODE` and `opens` are in `survey-publish.ts`: the first moves to the core with its list, the second stays in `buildSurveyAlert`.
  - [x] 0.4 `git fetch`; rebase if main moved; `pnpm install`; re-read F2, F3, F7 and F11 in the code; take the next free migration number again (0277 below).
- [x] **Task 1: domain**, `packages/domain` (AC 1, 5, 8, 10)
  - [x] 1.1 Migration `0277`, by hand, with its `_journal.json` entry (`when` later than 0276's 1798287540000, else it is skipped without a word; ⛔ touch `OLD_MIGRATIONS`, Story 14.13): `GRANT SELECT ON "news_posts" TO twt_service` and `GRANT UPDATE ("status", "published_at", "updated_at")` to the same. Nothing else. ⛔ `db:generate`.
  - [x] 1.2 `news-blog/audience.ts`: `NEWS_DISPATCH_MEMBER_STATES` becomes the list of `SURVEY_VOTER_STATES` (import it from `../surveys/audience.js`, ⛔ copy it). Both arms use it already. Correct the header: who is left out, and that no "news feed" exists (F6).
  - [x] 1.3 New `news-blog/notice.ts`, PURE: `isScheduledPostDue(row, now)` (`scheduled`, and its time is at most ONE minute ahead: the queue goes by the database's clock, the job by its own) and `isNewsNoticeDue(row, now)`: `published`, `channels` holds `push`, audience `members-all` or `state`, `now < published_at + 7 days`. ⛔ No `published_at <= now`: the API writes it by its own clock, and a job whose clock is a moment behind would find the post "not due" and leave it for 15 minutes. Plus `newsNoticeDoneKey(postId)` = `news.notice.done:<post>`.
  - [x] 1.4 `listNewsPostsOwed(db, at, limit)`, in `news-blog/read.ts`: due scheduled posts (`scheduled_publish_at <= at`) of EVERY audience first, then published ones as 1.3 with `NOT EXISTS` a `completed` done key; oldest first; `clampLimit`, cap 500. Returns the ids, and `scheduledPublishAt` for a post still to be published, else `null` (4.1 needs it). Shape and the DELIBERATE cross-Pariwar note: `listSurveysOwedNotice`. ⚠ The literal `"news_posts"."post_id"` in the subquery.
- [x] **Task 2: one shared core, new `apps/jobs/src/scheduler/member-notice.ts`** (AC 6 to 9, 11, 12, 14)
  - [x] 2.1 **MOVE** out of `survey-publish.ts`, unchanged in behaviour: the run mark, `tellAudience`, `recordFinished`, `notingPushAnswers`, `nothingWasSent`, `PUSH_NOT_SENT_CODES`, `isGone`, the cut, the choice of language, the budget and retry constants. `runMemberNotice(deps, spec)` takes what differs: a name for alarms, the Pariwar and subject id, the four keys, the start of the 24 hours, how long marks are kept, `readAudience`, `buildAlert(memberId, locale)` and `stillDue(db)` (asked before each send).
  - [x] 2.2 `survey-publish.ts` keeps `whyNotDue`, `buildSurveyAlert`, `deriveSurveyAlertId` and its registration, calls the core, and goes on exporting every name the tests import (`nothingWasSent`, `PushAnswer`, `PUSH_NOT_SENT_CODES`, `runSurveyPublish`, the constants). ⛔ The poll keys keep their exact spelling. ⛔ Edit no poll test. Run the poll suites now, before Task 3.
  - [x] 2.3 ⚠ `buildSurveyAlert` and `buildNewsAlert` stay in their own files: `alert-published-producers.test.ts` looks for the literal there.
- [x] **Task 3: the news job, `apps/jobs/src/scheduler/news-publish.ts`** (AC 1, 2, 4 to 11)
  - [x] 3.1 **First publish.** In one scoped transaction: read the post; if `isScheduledPostDue`, `newsBlog.publish`. If that throws `NewsPostStateError`, another run was first: read again and go on. After the COMMIT, and only if THIS run published: `audit.writeAuditEntry(pool, …)`, action `news.published`, `actorId: null`, in the shape of `emitTransitionAudit`; a failure is an alarm, ⛔ not a stop.
  - [x] 3.1a **Then make way (F14).** A job with `mode: 'scheduled'` never tells, ⛔ also not when it found the post already published (its own job and one from the check can both come): if `isNewsNoticeDue`, it queues a `NEWS_PUBLISH` job with `mode: 'immediate'`, at normal priority, and ends. If that cannot be queued, it tells in this run. `runNewsPublish` takes the queue as an optional dependency (`registerNewsPublishWorker` passes `boss`); without it, it tells at once.
  - [x] 3.2 **Tell.** `isNewsNoticeDue`, else end with a `reason`; else `runMemberNotice` with: member key `news.publish:<alert>:<member>` (its shape stays), `news.notice.retry:…`, `news.notice.run:<post>`, the done key of 1.3; the 24 hours from `published_at`; marks until `published_at + 30 days`. ⚠ The run mark protects the telling, not the publishing: a second job must still be able to publish.
  - [x] 3.3 `readAudience`: as today, `loadGeoTree` and `resolveAudienceMemberIds` in one scoped read, tree and instant together. ⚠ Load the tree for `state` posts only. A `state` post whose audience is empty: one alarm with the post and the state's name, in the run that finishes it.
  - [x] 3.4 `buildNewsAlert(post, memberId, now, locale)`: the copy of that language by the core's rule. ⛔ `opens`: a tap opens Home (5.15 DL7) until row `10-32`; `opens` has no value for news.
  - [x] 3.5 `mode` decides one thing only: whether this job may tell (3.1a). Publishing goes by the post's state, in both modes; the two reasons `not-scheduled` and `not-published` stay. Remove `restrictTargetsToChannels`, the 24-hour constant and the use of `resolveMemberDeliveryContext`. Rewrite the file header.
- [x] **Task 4: the check, new `apps/jobs/src/scheduler/news-sweep.ts`** (AC 1, 5, 12)
  - [x] 4.1 Copy `survey-notice-sweep.ts`: `canReadAcrossPariwars` first; `listNewsPostsOwed`; one `NEWS_PUBLISH` job each, in its own try/catch, `mode: 'scheduled'` with `priority: 1` for a post still to be published, `mode: 'immediate'` without a priority for one to be told of; alarm at a full batch. ⛔ It publishes and sends nothing itself. One alarm for each scheduled post found more than 5 minutes late, with how late.
  - [x] 4.2 `QUEUE_NAMES.NEWS_SWEEP = 'news.sweep'`; register in `boot.ts` directly after `registerNewsPublishWorker`; cron `*/15 * * * *`, IST, env `NEWS_SWEEP_CRON` with the 5-field check in `main()`. Add `NEWS_SWEEP_CRON` to the list in `scripts/deploy-settings/exceptions.ts`, beside `SURVEY_NOTICE_SWEEP_CRON`: without it the gate `deploy-settings` is red.
- [x] **Task 5: the API** (AC 3, 13)
  - [x] 5.1 `news-blog/handlers.ts`, `schedule` and `publish` only: act, project the answer, `commitScopeTx(deps.pool, scopeTx)`, then the audit line, then the queue: the order of `write` and `approve` in `surveys/handlers.ts`. `unknown` ⇒ `CommitOutcomeUnknownError('news.outcome_unknown')`. A failed queuing is a warning; its text no longer says "the native delay heals". In `news-blog/queue.ts` the `scheduled` job gets `priority: 1`. ⛔ The other four acts stay as they are.
  - [x] 5.2 `contracts/news-blog/dto.ts`: the two requests take `channels: z.array(z.literal('push')).max(1)`. ⛔ The response, `NEWS_CHANNELS` and the column keep all four: old rows hold them. In `packages/contracts/scripts/emit-openapi.ts` add the 503 (`news.outcome_unknown`) to the schedule and publish routes. Re-emit `openapi/v1.yaml`.
- [x] **Task 6: the staff page**, `apps/admin/src/modules/news-blog` (AC 13)
  - [x] 6.1 W1 to W6. `loadIntoEditor` keeps only `push` of an old post's channels, else saving an old draft is refused with a 400. For a public post the box is hidden and `channels` is sent empty; ⚠ changing the audience back shows it ticked again, also for a public draft that was saved with `[]` and is loaded later: an empty list says "not ticked" only on a post that is ⛔ public.
  - [x] 6.2 `news.outcome_unknown` ⇒ W5 INSTEAD of the server's message. ⚠ `ErrorBanner` prints `error.message` above the guidance, and `CommitOutcomeUnknownError` says *"send the same request again"*: the opposite of W5. ⚠ The box shows the error of the LAST press: today `actionError` takes the first of six mutations that has one, and an older refusal would hide W5. Reset the others before each press.
  - [x] 6.3 The audience list: `public`, `members-all`, `state`; `role` or `cohort` only when the loaded post has it. ⛔ The contract, the API and `NEWS_AUDIENCE_SCOPES` do not change.
- [x] **Task 7: tests and gates**
  - [x] 7.1 The tests of the next section, ⛔ on the test server only (`twt-test`), never on the Mac.
  - [x] 7.2 `scripts/survey-advisory-invariant/check.ts`: add `member-notice.ts` to `SCAN_PATHS`; poll code now lives there.
  - [x] 7.3 Lint and typecheck of the whole repository; root gates (microcopy, survey-advisory, domain-accessor, openapi determinism, deploy-settings, migrations).
  - [x] 7.4 The staff page in Chromium and WebKit. BigDev looks at it.
- [x] **Task 8: records.** `epics.md` 10.31 and 10.5 (its lines on `channels[]`, "per-post selectable", and "on selected channels": a dated note, ⛔ an edit); `deferred-work.md`: the news half of "No `try`/`catch` around the pg-boss job loop …", and the new items below. Correct what becomes false in `packages/queue/src/index.ts` (NEWS_PUBLISH), `apps/api/src/context.ts` (`NewsPublishEnqueuer`, `newsPublishQueue`), `news-blog/queue.ts`, `boot.ts`, `schema/news_posts.ts`, and the header of `survey-publish.ts` ("SIMPLER THAN `news-publish.ts`"). Sprint row and ledger.

### Review Findings

Code review 2027-01-01 (`bmad-code-review 10.31`), `main...3ef37e279`, code and tests; three layers, none failed. Read in the code; nothing was run. 2 decisions (answered "1A 2A", now patches), 4 patches, 2 deferred, 8 dismissed.

- [x] [Review][Patch] **Medium. The app promises a WhatsApp message that news no longer sends, and nothing tracks it** — `waSignup.intro`: *"When an app notification does not reach you, TWT will send the notice on WhatsApp instead. You will also find all the notifications in app."* Before this story news did try WhatsApp (F8); now it does not, and the app has no page for news (F6). Polls already do the same. `-752` "Not covered" says this was never put to BigDev in a question. No sprint row or deferred item holds it [`packages/i18n/locales/en/common.json:507`] — **Decided 2027-01-01 (BigDev, "1A"):** add a backlog row, wanted before go-live, to make the sentence match what is sent. The row also settles whether the Panel must approve the new words. ⛔ The sentence is not changed here.
- [x] [Review][Patch] **Low. The staff page still names "role / cohort"** — the label *"Audience selector (state / role / cohort)"* is shown for every post for one state, although `-752` item 9 took both audiences off the page. New words for staff need approval [`apps/admin/src/modules/news-blog/i18n-en.ts:21`] — **Decided 2027-01-01 (BigDev, "2A"):** the label reads *"State name"* for a state post; a draft that already has `role` or `cohort` keeps the label it has.
- [x] [Review][Patch] **Medium. W5 is not shown when no answer comes, the answer cannot be read, or a gateway answers (502, 503, 504)** — only `news.outcome_unknown` gets it; a dropped connection shows the browser's *"Failed to fetch"*, and staff may press again (AC 13). `isOutcomeUnknown` in `api/client.ts` already names these cases and other staff pages use it [`apps/admin/src/modules/news-blog/NewsPage.tsx`, `ErrorBanner`]
- [x] [Review][Patch] **Low. A later press hides the failure of an earlier one** — while Publish is still on its way, Save can be pressed (each button is disabled only by its own action); the box then never shows how Publish ended, also not W5. Fix: no action button while any action is on its way [`apps/admin/src/modules/news-blog/NewsPage.tsx`, `actionError`, `ActionButton`]
- [x] [Review][Patch] **Low. No test holds the API's `priority: 1`** — required by the Tests table (F14 row); the API tests use a capturing queue, so deleting it from the real enqueuer leaves all green. As `apps/api/tests/unit/survey-publish-enqueuer.test.ts` [`apps/api/src/modules/news-blog/queue.ts`]
- [x] [Review][Patch] **Low. "Known limits" names too few of the tables the jobs login cannot read** — it names `members` and `member_device_tokens`; the telling reads more, and no migration grants them to `twt_service` (nine in all, listed there). Correct the line and add a dated line on roster Row 26 [this file, "Known limits"; `docs/launch-gate-inventory/inventory-roster.md`, Row 26]
- [x] [Review][Defer] **Medium. A first try more than 24 hours after publication, which fails through our own fault, ends the notice with nobody told** [`apps/jobs/src/scheduler/member-notice.ts:371`] — deferred: it follows DL3 and AC 8; it needs two faults together
- [x] [Review][Defer] **Low. Large Pariwars: waiting jobs for news pile up, and no alarm says who was left out after 7 days** [`apps/jobs/src/scheduler/news-sweep.ts:54`] — deferred with `10.31-D1`: the same pattern as polls

Dismissed: a second send at the first start for posts the old job sent (the story's "Do not": nothing is deployed, else stop and ask) · a lost audit line (declared in "Known limits") · Markdown shown as typed (`10.31-D2`) · old `role` / `cohort` / SMS-only drafts that tell nobody (AC 9, AC 13) · sweep tests on a re-used database · publishing up to one minute early (Task 1.3) · a title of spaces only · two files missing from the File List.

**Applied 2027-01-01** (BigDev, "1"): all six. The fix diff was read by a second agent before the commit; it found no fault in the code, and two tables missing from the list (added, then the list was proved on the server). Tried on `twt-test`: the four new groups of tests each fail without their fix (4 mutants, 4 caught); staff console 4,258 tests in 161 files green; typecheck and lint of `apps/admin` and `apps/api`, `microcopy:check` and `i18n:check` green. ⛔ Not run: the full gate (the pull request's CI does that), a browser pass of the changed page.

## Tests

| AC | Test (each new one is seen to fail without its fix) |
|---|---|
| 1, 5, 12 | Live DB, `news-sweep`: a due scheduled post with no job, `members-all` and `public`: published, the first one's members told; a published, unfinished one: told. ⛔ Not queued: scheduled for later, draft, submitted, approved, finished, published 8 days ago, without the tick, `public` already published. ⚠ The check touches every Pariwar: assert on own ids, never on counts. A login without cross-Pariwar reads: one alarm, no job |
| 1 | ⭐ **A login shaped as production's jobs** (`CREATE ROLE … NOLOGIN BYPASSRLS IN ROLE twt_service`, then `SET LOCAL ROLE`; the way of `packages/domain/tests/integration/rls/statement-file-passwords-policy-regression.spec.ts`): it reads `news_posts` and updates the three columns, ⛔ not the title (42501). Without 0277 this is red. ⛔ Not `SET ROLE twt_service` itself: with the grant it finds no rows and raises no error |
| 1 | ⭐ F14: a `scheduled` job publishes, queues one `immediate` job and sends nothing itself, also when it finds the post already published; with no queue, or one that throws, it tells. The sweep and the API send a post still to be published with `priority: 1`, the others without |
| 1, 12 | DB-free, as `apps/jobs/tests/survey-notice-sweep.test.ts`: the refusal, one failure among others, a full batch, the cron, the order in `boot.ts`, the alarm for a late post. `listNewsPostsOwed`: as `packages/domain/tests/integration/surveys/poll-notice.spec.ts` |
| 2 | A job 10 minutes early: not published. 30 seconds early: published. Two jobs at once, with a barrier, ⛔ a timer: one publication, one audit line, one message each |
| 3 | API: the capturing queue reads the post from ANOTHER connection inside `enqueuePublish`: it is already `published` / `scheduled`. The queue throws: 200, and the post stands. Lost COMMIT answer (as `apps/api/tests/integration/settings/lost-commit-answer.spec.ts` does it): 503, no line, no job |
| 4 | One line for a scheduled post, `actor_id` null, no title in it; none from a run that found it published |
| 6 | What a dead run leaves (first member `completed`, second `pending`, the run mark expired): only the third is told, then finished |
| 7 | ⭐ After the clean-up: first run 25 hours ago with one registration unreadable, so it is NOT finished; run the clean-up for own keys; run again: nobody twice. ⭐ Published by hand 40 days ago, all marks gone, the old scheduled job fires: nobody |
| 8 | `message-rate-exceeded`: tried again at 23 h, not at 25 h. Not finished on day 8: nothing is sent |
| 9 | A post with all four ticked, a member with WhatsApp yes, Telegram and a mobile number: one push, nothing else, the number never decrypted. Only `whatsapp` ticked: published, nobody told |
| 10 | `lock-in`, `pending-valid`, `active`, `active-in-grace`, `lapsed-unpaid`: told. `pending-kyc`, `pending-fee`, `withdrawn`, `anonymized`, removed, reported dead: not. The same for a `state` post, one member in another state beside it |
| 11 | Chose `en`, chose `hi`, never chose × Pariwar `hi` and `en`; a `state` post with no Hindi: English for all; a cut inside a Devanagari cluster |
| 13 | The page: one box; the public post; an old draft with `['push','sms']` saves with `['push']`; W5 on a 503, and ⛔ the server's "send the same request again", also after an earlier refused press; a public draft saved with `[]`, loaded and changed to `members-all`, is ticked; the audience list with and without an old `role` draft |
| 5 | A post whose `published_at` is 5 seconds ahead of the job's clock: told |
| 10 | A `state` post with a state that is not in the tree: nobody, one alarm, finished |
| 14 | `survey-publish.test.ts`, `survey-notice-live.test.ts`, `survey-notice-sweep.test.ts`, `push-without-a-key-live.test.ts`: `git diff` empty, all green |

Reuse `_survey-notice-world.ts` (members with phones, a push service that answers what the test says): give it a `news(...)` maker, ⛔ do not copy the file.

⚠ **Existing tests that must change, on purpose:**
- `apps/jobs/tests/news-publish.test.ts`: `NOW` is fixed at 2026-08-01, more than 7 days ago, and `scheduledPublishAt` must be past: take both from the real clock. **"AC8: publishes to a REAL …"** asserts that a member without a phone has their mark released: such a member now has none. **"R4 …"** loses its subject: replace it by AC 9's. `buildNewsAlert` takes a language.
- `packages/domain/tests/integration/news-blog/news-blog.spec.ts` ("members-all = active/in-grace") and `member-geo/news-blog-state-audience.spec.ts` ("excludes unreachable lifecycle states"): `lapsed-unpaid` moves to the told side, `lock-in` and `pending-valid` are added.
- `packages/contracts/tests/news-blog.test.ts` and `apps/api/tests/integration/news-blog/news-blog.spec.ts` (`draftBody`): requests with `['push', 'sms']`.
- `apps/admin/tests/news-page.test.tsx`: no case breaks; the new page cases go here.

## Dev Notes

### What must not break
- Polls (AC 14). Contribution messages and moderation notices: ⛔ no change to `fanOutAlert`, `resolveMemberDeliveryContext`, `shouldRetryFanOut` or `fanOutAlertToMembers`.
- Author ≠ reviewer, the tone review, the Hindi rule, the permission `news.manage`: untouched.
- The public website reads `news_posts` through `listPublishedPublicPosts` only: untouched.
- ⛔ Never hold a transaction across a send: the jobs pool has 2 connections.

### Do not
- ⛔ A second copy of 7.29's sending code. ⛔ A table for marks. ⛔ A new alert category. ⛔ A stop, cancel or edit for a published or scheduled post. ⛔ A page for news in the app (row `10-32`). ⛔ Post to the official channels (row `5-16`).
- ⛔ A repair for posts the OLD job already sent. Their marks are gone after 24 hours, so a post less than 7 days old when this first runs would be sent again. Nothing is deployed, so there is none. If that changes before landing, stop and ask.
- ⛔ `quorum` or "the poll decides" in `member-notice.ts` (7.2).

### Known limits
- No phone receives anything until row `5-15` is live (Android), `5-17` (iPhones). Until row `10-32`, a member who has no phone registered never learns of a post for members.
- A process that dies between the COMMIT of a publication and its audit line, or that never gets the answer to that COMMIT, leaves no line: the post is published and told, ⛔ recorded. As for every act that commits first.
- An old phone that stays signed in still counts as reached: row `5-19`, before go-live.
- No migration gives the jobs login the right to read nine tables the telling reads: `members`, `member_device_tokens`, `claims`, `claim_nominee_findings`, `member_postings`, `geo_tree_versions`, `pariwar_wa_config`, `pariwar_wa_templates` and `pariwar_telegram_config` (the last three also for news, which sends only app notifications). Roster Row 26 owns that. 0277 covers `news_posts` only. (Found by the code review, 2027-01-01, on a test server, as a `BYPASSRLS` login in `twt_service`, for a post for one state with WhatsApp and Telegram on.)
- Google's own library repeats a send after a broken connection; a push key broken for more than 24 hours loses the message, with an alarm each run. Both as for polls (7.29).
- Alarms go to the log only; there is no other place yet (`deferred-work.md`, "No real alerting sink").

### New items for `deferred-work.md`
- **10.31-D1 — a large Pariwar:** as `7.29-D1`, now for news too; the 7 days bound it. Trigger: the same.
- **10.31-D2 — Markdown marks show as typed** (`#`, `**`) in the notification and on the public page, though the staff page says "Markdown". Trigger: row `10-32`, which must render the text.
- **10.31-D3 — the staff page does not show when a scheduled post will come out, and a scheduled post cannot be stopped.** Trigger: BigDev asks, or the first wrong post scheduled.
- **10.31-D4 — members are not told of a `public` post** (F12). Trigger: row `10-32`.

### Files
| File | Change |
|---|---|
| `packages/domain/migrations/0277_news-posts-jobs-login.sql`, `meta/_journal.json` | NEW |
| `packages/domain/src/news-blog/notice.ts` | NEW |
| `packages/domain/src/news-blog/{read,audience,index}.ts` | the check's read, who is told |
| `apps/jobs/src/scheduler/member-notice.ts`, `news-sweep.ts` | NEW |
| `apps/jobs/src/scheduler/{survey-publish,news-publish}.ts` | use the core |
| `apps/jobs/src/boot.ts`, `packages/queue/src/index.ts` | register, name, comments |
| `apps/api/src/modules/news-blog/{handlers,queue}.ts`, `apps/api/src/context.ts` | saved first; comments |
| `packages/contracts/src/news-blog/dto.ts`, `packages/contracts/scripts/emit-openapi.ts`, `openapi/v1.yaml` | requests take `push` only; the 503 |
| `apps/admin/src/modules/news-blog/{NewsPage.tsx,derive.ts,i18n-en.ts}` | W1 to W6; the audience list |
| `scripts/survey-advisory-invariant/check.ts`, `scripts/deploy-settings/exceptions.ts` | Tasks 7.2, 4.2 |

### Project structure
No new package, library or version. The core sits beside its two users in `apps/jobs/src/scheduler`; it is extracted now because the second user exists.

### References
- Decisions: **`2026-12-31-752`** and its dated line · `2026-12-30-744` item 4 · `2026-12-30-741` item 9 · `-394` item 1 · `-390` Q2 A · `-584` Q3 A · `-590` · `-674` S4 and `-675` (who has joined) · `-404` FS5 (language)
- `epics.md` Stories 10.31, 10.5, 5.16 · PRD FR-51 · architecture §3.4
- **Story 7.29** (`7-29-members-are-told-of-a-poll.md`): its Tasks 2 and 3, Review Findings and Known limits are the design of this one. Its review found: retries walked first starve those not yet tried; an outage that proves nothing must raise an alarm; "finished" must be read UNDER the run mark. All three are in the code that moves: keep them
- Story 5.15 (on main), DL7 and F2; `-749`, `-772` · Story 14.13 (on main): `packages/domain/scripts/apply-migrations.ts`, what a migration may hold · Story 10.5, Decision 5 and "PO decisions applied"
- `docs/runbooks/job-queue-operations.md` §3: how to stop a cron that runs away

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), 2027-01-01.

### Debug Log References

- All tests ran on the test server (`twt-test`, `~/work-10-31`, own Postgres containers). None ran on the Mac.
- Before Task 3: the four poll suites on the moved core, unedited: green (81 tests with the producers' scan).
- Each new test was seen to fail without its fix: 58 mutants, 58 caught (jobs 33, domain 14, API 4, staff page 7). One survived the first run (an alarm for an empty Pariwar); `news-publish.test.ts` now asserts that there is none.

- **The full gate** (`ci-local.sh`'s jobs as parallel streams, each database stream on its own Postgres, in a clean folder): 49 jobs passed; four did not, all on a server with a load of 45 to 70, much of it from these streams. Repeated: `determinism-replay` and `channels-determinism` at a load of 11 to 13, green in about 10 seconds each (limit 90); the unit run 39 of 39 tasks; the two domain files `answer-notice.spec.ts` and `lock-in-expiry.spec.ts` alone, 54 of 54. The domain suite as a whole was not repeated: 12,108 of 12,110 in the one run. After it, one comment line in `audience.ts` was put back.
- `answer-notice.spec.ts` fails when it runs longer than one second before line 906: recorded in `deferred-work.md`. Not touched here.

### Implementation Plan

- `member-notice.ts` is the sending code of Story 7.29, moved. `survey-publish.ts` and `news-publish.ts` each give it a spec: keys, start of the 24 hours, how long marks are kept, who is told, the words, and whether the notice is still due.
- Publishing goes by the post's state in both modes. `mode` only says whether the job may tell.
- The check queues jobs and does nothing else.

### Completion Notes List

- **Migration 0277** grants `twt_service` SELECT and UPDATE of three columns on `news_posts`. Tried under a login shaped as production's jobs: it finds, reads and publishes a post; every other column, INSERT and DELETE answer 42501.
- **Departure from 6.2, same result:** the page remembers which button was pressed last and shows that answer, instead of resetting the other five. A reset of one that is still on its way would offer its button again.
- **The W5 text** is the only text in the box for `news.outcome_unknown`; the server's own sentence is never shown.
- **7.4:** the page was walked against the real API in Chromium and WebKit, 17 checks in each, all passed. The lost answer and the refusal before it were made up at the browser; the saving, the old drafts and a publication were real. BigDev looked at the pictures and said yes (2027-01-01).
- **Tried once with the real pg-boss** (a throwaway test, deleted): one post being told, one waiting to be told, and one late. The check queued the late one; it was published as soon as the running job ended, before the waiting one was told, and every member was told once.
- **Not tried:** a real phone, and the whole jobs service under its real login (roster Row 26).
- No new dependency, permission, flag, event or roster row.

### File List

NEW
- `packages/domain/migrations/0277_news-posts-jobs-login.sql`
- `packages/domain/src/news-blog/notice.ts`
- `packages/domain/tests/news-blog/notice.test.ts`
- `packages/domain/tests/integration/news-blog/news-owed.spec.ts`
- `apps/jobs/src/scheduler/member-notice.ts`
- `apps/jobs/src/scheduler/news-sweep.ts`
- `apps/jobs/tests/news-notice-live.test.ts`
- `apps/jobs/tests/news-sweep.test.ts`
- `apps/api/tests/integration/news-blog/news-saved-first.spec.ts`
- `apps/api/tests/unit/news-publish-enqueuer.test.ts` (code review)

CHANGED
- `_bmad-output/implementation-artifacts/10-31-a-news-post-is-never-lost.md`
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/planning-artifacts/epics.md`
- `apps/admin/src/modules/news-blog/NewsPage.tsx`
- `apps/admin/src/modules/news-blog/derive.ts`
- `apps/admin/src/modules/news-blog/i18n-en.ts`
- `apps/admin/tests/news-page.test.tsx`
- `apps/api/src/context.ts`
- `apps/api/src/modules/news-blog/handlers.ts`
- `apps/api/src/modules/news-blog/queue.ts`
- `apps/api/tests/integration/news-blog/news-blog.spec.ts`
- `apps/jobs/src/boot.ts`
- `apps/jobs/src/scheduler/news-publish.ts`
- `apps/jobs/src/scheduler/survey-publish.ts`
- `apps/jobs/tests/_survey-notice-world.ts`
- `apps/jobs/tests/news-publish.test.ts`
- `docs/launch-gate-inventory/inventory-roster.md` (code review)
- `openapi/v1.yaml`
- `packages/contracts/scripts/emit-openapi.ts`
- `packages/contracts/src/news-blog/dto.ts`
- `packages/contracts/tests/news-blog.test.ts`
- `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/news-blog/audience.ts`
- `packages/domain/src/news-blog/index.ts`
- `packages/domain/src/news-blog/read.ts`
- `packages/domain/src/schema/news_posts.ts`
- `packages/domain/tests/integration/member-geo/news-blog-state-audience.spec.ts`
- `packages/domain/tests/integration/news-blog/news-blog.spec.ts`
- `packages/queue/src/index.ts`
- `scripts/deploy-settings/exceptions.ts`
- `scripts/survey-advisory-invariant/check.ts`

### Change Log

- 2027-01-01: built by `bmad-dev-story` (Tasks 1 to 8); ready-for-dev -> in-progress -> review.
- 2027-01-01: code review (`bmad-code-review`): 2 decisions (`-752`, dated line, items 10 and 11), 6 patches applied, 2 deferred; row 5-20 added. The row stays review until the code is on `main`.
- 2027-01-01: PR #466 opened. ⚠ Lines above that say "not pushed" or "not landed" were true when written.
- 2027-01-01: **LANDED** on `main` by fast-forward (`scripts/land.sh 466`), `8011fe805..fc28b45ec`, 10 commits. PR run `53095974703` and main's run `53097794237`, both 57 of 57. Status `done`. ⛔ Not shown: a real phone; the jobs service under its production login (nine tables, roster Row 26); the staff page in a browser as the code review changed it.
