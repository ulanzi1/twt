---
baseline_commit: d897cebbf
---

# Story 5.15: The App Receives Push Messages `[CORRECTIVE / SURFACE]`

Status: done

**Decided:** DL1 to DL9 and the words W1 to W10 (BigDev, `2026-12-31-749`), all as proposed. The two files from Google (Task 0.2) are on BigDev's Mac, ⛔ in the repository. No question for the Trustee Panel (see "Why no Panel question").

<!--
v1.0 (2026-12-31) - CREATED by bmad-create-story 5.15 at d897cebbf (= origin/main, fetched), worktree .claude/worktrees/5-15-app-receives-push, branch
story/5-15-the-app-receives-push-messages. Its upstream is origin/main: push the first time with an explicit refspec. No node_modules yet: `pnpm install` in the worktree first.
NUMBERS, seen 2026-12-31 on every local and fetched branch and in every worktree: -749 is this story's; -745 to -748 are on other branches | roster row: 83 is the highest, 84 is free |
migration, permission key, flag, event type: NONE (0274 is row 7-27's). ADR: none new; ADR-0027 gets a dated note (Task 2.5).
Everything below was READ in the code, in the installed library or in the makers' documentation. Nothing was run or tried. Line numbers drift: re-read the FUNCTION they name.
v1.2 (2026-12-31) - VALIDATED against the code and the installed library at the same commit. origin/main has since moved by row 7-27; no file named here changed there.
-->

## Story

As a **member**,
I want the Trust's messages to reach my phone and open the right page,
so that I hear of what concerns me without opening the app to look.

## Why this story exists

The server can send push messages since Story 5.2. The app never asks for permission and never sends its push address, so no member receives any. A tap would open nothing. Row 5-15 was added for this (`2026-12-30-741` item 10), wanted before go-live.

## What was found

| # | Fact | Where |
|---|---|---|
| F1 | The server half is there: `POST /api/v1/member/device-tokens` stores the address encrypted, one active address for each member and platform. **Nothing calls it**, and the API client has no method for it | `device-token.routes.ts`, `upsertActiveToken` |
| F2 | ⚠⚠ **A push that Google accepts ends the ladder: no WhatsApp and no SMS follows.** Google is expected to accept a message also for a phone whose notifications are switched off, since its answer speaks of the address and not of the screen (⚠ not found in its documentation; Task 7 tries it). So an address registered without permission would silence every message to that member | `fanOutAlert`, `sendPushRung`; `isAlertSmsFallbackEligible` |
| F3 | ⚠⚠ **When the server has no Firebase key, its stand-in push sender answers "accepted" to everything.** Harmless today, as nobody has an address. Once phones register, a missing key would stop WhatsApp and SMS for every one of them, with nothing sent and no alarm | `resolvePushProviders`, `fixture-push.ts` |
| F4 | ⚠⚠ **iPhone: the app would get the wrong kind of address.** `expo-notifications` returns Apple's own address there; our server sends through Firebase, which needs a Firebase address. On Android it returns the Firebase address. An iPhone needs a second library and an Apple developer account | `PushTokenModule.swift` and `.kt` (55.0.25); ADR-0027 |
| F5 | The old helper `lib/push-notifications.ts` is a prototype and is imported by no file. It prefers an *Expo* address, which our server cannot use, and refuses every emulator, though one with Google Play works | that file |
| F6 | Android 13 and later shows the permission question only after a notification channel exists, and after two refusals never again. Android 12 and earlier asks nothing: notifications are on. ⚠ **On Android 13 "never asked" is reported as `denied` with `canAskAgain: true`,** ⛔ never as `undetermined`; and `granted` can be true while notifications are off: read `status` | Expo documentation; `NotificationPermissionsModule.kt` |
| F7 | The link in a message (`twt://p/<pariwar>/<resource>/<id>`) is not a link of the phone: it travels as data (`data.deepLink`). The app reads it on a tap, also when the tap starts the app | `fcm.ts`; `ExpoNotificationLifecycleListener.kt`, `NotificationSerializer.java` |
| F8 | ⛔ **Three links name the wrong page or none.** The day 5, 10, 13 and 14 contribution reminders say `renewals`, the membership fee. A poll and a moderation notice say `announcements/<alert id>`, from which the app cannot find the poll | `deepLinkTargetForAlert`, `buildSurveyAlert`, `moderation-notify.ts` |
| F9 | An address belongs to the installed app, not to the person. If A signs out and B signs in, A's messages still go to that phone until the address is deleted. `unregisterForNotificationsAsync()` deletes it at Google; the next send should then be refused as `registration-token-not-registered`, the server marks the address dead and goes on to WhatsApp (⚠ expected, not proven; Task 7 tries it) | `PushTokenModule.kt`; `isUnrecoverableTokenRejection` |
| F10 | Every registration costs two key-service calls and one line in the audit chain, which has one global lock | `device-token.handlers.ts`, `register` |
| F11 | ⚠⚠ **Contribution messages are not held back when a member's death is reported.** The architecture requires it (§3.4, "Lifecycle-driven dispatch suppression"); the hook exists and nothing is plugged in. So a family that holds the phone could be reminded to pay. Known for SMS (roster Row 40 (g)); with this story it becomes real for push. Polls and news already leave these members out | `boot.ts`, `contributionNotifyDeps`; `listAccountFrozenMemberIds` |
| F12 | A helpdesk reply sends no push: the live API only writes a log line. Claim status and new modules have no sender. **What members will receive:** a drive opening, its reminders, a payment confirmed or not matched, news, polls, moderation notices | `consoleHelpdeskReplyNotifier` |
| F13 | The notification icon in the config is the full app icon. Android draws only its outline: a grey square | `app.config.ts` |
| F14 | ⚠⚠ **The library's `getDevicePushTokenAsync()` keeps a FAILED answer for as long as the app runs:** its promise is dropped only after a success. One failure without internet, and every later call fails at once until the app is started anew | `getDevicePushTokenAsync.js` |
| F15 | ⚠⚠ **Android's permission question looks like leaving the app:** React Native reports `background`, then `active`. The poll pop-up counts that as a new opening and would come right after "Turn on" | `AppStateModule.kt` (`onHostPause`); `PollPrompt`, `newPollOpening` |
| F16 | ⚠ **An old tap can come again.** The library reads the tap from what started the app's window, and Android hands the same start over again when it closed the app in the background and the member reopens it from the recent apps (⚠ expected, not proven; Task 7 tries it) | `ExpoNotificationLifecycleListener.kt`, `onCreate` |
| F17 | No code reads the app's config today, and `expo-constants` is not in `apps/mobile/package.json`. The lockfile holds TWO versions of it, 55.0.17 and 56.0.17. The config is read again by the Android build itself (`createExpoConfig`), not only by `expo prebuild` | `package.json`, `pnpm-lock.yaml`, `get-app-config-android.gradle` |

## Build decisions: ANSWERED 2026-12-31 (`2026-12-31-749`; all are the author's)

| # | Question | **Decided** and its cost | Not chosen and its cost |
|---|---|---|---|
| DL1 | iPhones? (F4) | **Android now; iPhones get a row of their own, `5-17`.** Cost: until it is built an iPhone member gets no app notification; WhatsApp and SMS go to them as today | B: both here. A second library, an Apple developer account (paid yearly), a real iPhone; none can be tested today |
| DL2 | How is the member asked? | **One pop-up on Home, once for each member on each phone, with "Turn on" and "Not now" of equal weight; only "Turn on" brings Android's own question.** Cost: one more pop-up; who presses "Not now" must find the settings page by themselves | B: a quiet card on Home. No interruption; many will not see it, and push is the main channel. C: Android's question at once. A refusal there is nearly final (F6) |
| DL3 | Android 12 and earlier, where the phone asks nothing? | **The phone is registered without a pop-up.** Cost: these members were never asked; they can switch it off in the phone's settings | B: the same pop-up. Everyone is asked; "Not now" must then be remembered as a refusal, a second kind of "off" |
| DL4 | How does a member switch it off? | **In the phone's settings; our page shows the state and opens them. No switch of our own.** Cost: the change reaches our server only when the app is next opened (Known limits) | B: a switch in the app too. Two switches that can disagree |
| DL5 | When does a phone lose its address? | **One rule: a phone has an address only while a member is signed in AND notifications are on. Otherwise it is deleted at Google, at once or at the next opening of the app.** Cost: signed out without internet, the phone can still get that member's messages until the app is opened again | B: the server also strikes the address. A migration and a new route; no help without internet either |
| DL6 | How often does the app send its address? | **When it changed or the member changed, else once a day.** Cost: with two Android phones, only the one that registered last gets messages, up to a day after switching | B: at every opening. Heavy on the audit lock on the day a drive opens (F10) |
| DL7 | What does a tap open? | **A poll: that poll. A moderation notice: the membership page. All else: Home, where the drive's card stands first.** Never out of a page where something is being filled in. Cost: news opens Home, because the app has no page for a post | B: a page for each. New pages |
| DL8 | On a locked screen? | **The phone's own setting decides; we mark the messages "private".** Cost: on a phone set to show everything, a reminder or a moderation notice can be read by whoever picks it up | B: always hide the text. Every message then says only that the app has one |
| DL9 | Messages to a member reported dead? (F11) | **A row of its own, `5-18`, and a go-live line: no real push before it is built.** Cost: one more row before go-live | B: in this story. It changes WhatsApp and SMS too, and what a wrongly reported member receives |

### Words for members: APPROVED (`-749` item 10), use exactly

| # | Where | Hindi | English |
|---|---|---|---|
| W1 | Pop-up, heading | *"ट्रस्ट की सूचनाएँ पाएँ"* | *"Get the Trust's notices"* |
| W2 | Pop-up, text | *"आपके योगदान, नए सहयोग और आपकी सदस्यता की सूचनाएँ इस फ़ोन पर आएँगी। आप इन्हें फ़ोन की सेटिंग में कभी भी बंद कर सकते हैं।"* | *"Notices about your contributions, new support drives and your membership will come to this phone. You can turn them off at any time in the phone's settings."* |
| W3 | Button | *"चालू करें"* | *"Turn on"* |
| W4 | Button | *"अभी नहीं"* | *"Not now"* |
| W5 | Home entry and page title | *"ऐप की सूचनाएँ"* | *"App notifications"* |
| W6 | Page, on | *"इस फ़ोन पर सूचनाएँ चालू हैं।"* | *"Notifications are on for this phone."* |
| W7 | Page, off | *"इस फ़ोन पर सूचनाएँ बंद हैं।"* | *"Notifications are off for this phone."* |
| W8 | Page, button | *"फ़ोन की सेटिंग खोलें"* | *"Open the phone's settings"* |
| W9 | Page, not connected yet | *"यह फ़ोन अभी जुड़ नहीं सका। ऐप अगली बार खुलने पर फिर कोशिश करेगा।"* | *"This phone could not be connected yet. The app will try again the next time it is opened."* |
| W10 | The channel's name in Android's settings | *"ट्रस्ट की सूचनाएँ"* | *"Notices from the Trust"* |

## How the epic is read

1. **"Agrees"** means Android's own permission. Where Android does not ask, it means that notifications are not switched off (DL3).
2. **"Reaches that phone"** is Google's part once it accepted the message. Battery savers can hide it; nothing here can prove that it was seen.
3. **"Shares the phone"** means one signed-in member at a time.
4. **"The accounts it needs"**: a Google account with a Firebase project (free) now; an Apple developer account for row `5-17`.

## Policy meaning (AI-10-1)

No predicate that gates a member's access to a benefit is added or changed. In a member's words: *"If I allow it, the Trust's notices come to my phone; if I do not, they come as they did before, and nothing else changes for me."* Not checked against the Niyamavali: it changes by which way an already ruled message arrives.

## Why no Panel question

What is sent, to whom and in which words was ruled before. Push as the main channel is ratified (§3.4, ADR-0027), and so is who gets an SMS when the app could not reach them (`-390` Q1 B). DL9 only carries out what §3.4 already requires. ⚠ If row `5-18` finds that a wrongly reported member would lose notices they are owed, THAT is the Panel's.

## Acceptance Criteria

**Asking and registering (Android)**

1. **The pop-up** appears for a signed-in member on a main tab when Android can still ask, this member was not yet asked on this phone, and the build can receive push. It comes once: never again after it appeared, also after signing out and in. It has W1 to W4, and Android's back is "Not now".
2. **It does not appear** on Android 12 or earlier, on an iPhone, on the Shradhanjali tab, over another page, or together with the Trust's own pop-up or the poll pop-up. It goes before the poll pop-up; the poll keeps its turn for the next opening. ⚠ Coming back from Android's own question is not an opening (F15).
3. **"Turn on"** closes it and shows Android's question; after a yes the phone is registered at once. **"Not now"** closes it and asks Android nothing.
4. **With notifications on, the phone is registered** for the signed-in member: at sign-in, at a start of the app, on return from the background and when Google changes the address; at most once a day while nothing changed (DL6). A failure is silent and is tried again at the next opening, ⛔ not only after a new start of the app (F14).
5. **Without permission no address is registered.** A permission that could not be READ changes nothing: ⛔ it is not "off". When the member switches notifications off, or only our channel, the address is deleted at the next opening, and WhatsApp and SMS reach them again as before.

**One phone, one member**

6. **After signing out, being removed or an ended session,** the address is deleted at Google and the notices still on the screen are cleared. If deleting fails, it is tried at each opening until it succeeds.
7. **Another member on the same phone** is registered only after the first one's address is gone. ⛔ Never both, also when the app was killed in between.
8. **A field worker's sign-in** registers nothing.

**A tap**

9. **A tap opens the page** of DL7, whether the app was closed, in the background or in front. Once: not again at the next start, on return, or from the recent apps (F16).
10. **Signed out:** the login comes first, then the page. **Another Pariwar's link, an unknown or broken one:** Home, no error.
11. **A tap never takes a member out of a page where they fill something in or pay.** The app comes to the front and stays there.
12. **The links name the right page:** a contribution reminder no longer says "membership fee"; a poll carries its id; a moderation notice says membership. ⛔ The link holds no name, number, reason or amount.

**The server**

13. **No Firebase key, no "accepted".** Without the key a push is refused with a reason of its own, in production one alarm is raised for each start of the jobs service, and the ladder goes on to WhatsApp and SMS. A poll's notice is then tried again as in Story 7.29 (DL3 there).
14. **Nothing else about sending changes:** who, when, which words, in which order.

**Everything**

15. **The page "App notifications"** shows on or off as the phone says at that moment, also on return from the settings; with only our channel blocked it says off. While the phone is being connected it does not say that it could not be. It can be read and used at font size 2.0 and with a screen reader in both languages. On an iPhone the entry is hidden.
16. **The address is written nowhere** in a log, an error or a report, on the phone or the server.
17. **A build without the Firebase file works as today:** no pop-up, no entry, no error.

## Tasks / Subtasks

- [x] **Task 0: before any code**
  - [x] 0.1 BigDev answered DL1 to DL9 and the words (`2026-12-31-749`). ⚠ Commit the decision alone, before the other records and before any code.
  - [x] 0.2 **BigDev, at Google:** (a) create a Firebase project for TESTS with the Android package `org.teacherswelfaretrust.p0prototype` and download `google-services.json`; (b) create a service-account key that may send messages. ⛔ Neither file goes into the repository or into a chat: BigDev puts them in a folder of their choice and names the path. The production project waits for the app's real name (Row 29 (a)).
  - [x] 0.3 Rows `5-17` (iPhones) and `5-18` (reported dead) are in `epics.md` and `sprint-status.yaml`, backlog; roster Row 84 is written.
  - [x] 0.4 `git fetch`; rebase if main moved; `pnpm install`; re-read F2, F3, F8, F11 and F14 to F17 in the code.
- [x] **Task 1: the links** (AC 12), `packages/contracts/src/`
  - [x] 1.1 `alerts/alert.ts`: `alert_published` gets an OPTIONAL `opens`: `{ resource: 'polls' | 'membership', resource_id: uuid | null }`, `.strict()`. Its enum lives there, ⛔ not imported from `deep-links/` (an import cycle).
  - [x] 1.2 `deep-links/deep-link.ts`: `DeepLinkResource` gains `polls` and `membership`. `alert_published` with `opens` ⇒ that target; without ⇒ `announcements`, as today. `deadline_reminder` without `pool_id` ⇒ `contributions`, id `null`; ⛔ no longer `renewals`. `renewals` stays in the list: an old message may carry it.
  - [x] 1.3 `buildSurveyAlert` sets `opens` to the poll; `moderation-notify.ts` to `membership`, id `null`. News and the drive opening set nothing. ⛔ `render.ts` is not edited.
  - [x] 1.4 Correct what becomes false: the header of `deep-link.ts`, `deep-links/README.md` ("No consumer exists yet"), the comments on `renewals` in `alert.ts`, `contribution-loop-templates.ts` and `contribution-notify-triggers.ts`, and the "KNOWN LIMITATION" in the header of `moderation-notify.ts` (its link now names membership; the category stays `alert_published`).
- [x] **Task 2: the server without a key** (AC 13), `packages/channels/src/`
  - [x] 2.1 `resolvePushProviders`: no key ⇒ two providers (`fcm`, `apns`, scope `global`) that answer `rejected`, detail `transient:push_not_provisioned`. ⛔ Not `unrecoverable_token`: that would strike good addresses. `createPushProviders(null)` and `DEFAULT_PROVIDER_REGISTRY` stay: tests and other callers use them.
  - [x] 2.2 `contribution-providers.ts`: one error line at the start of the jobs service when `PUSH_FIREBASE_SA_SECRET_NAME` is missing or empty (compose passes an unset variable as `''`), only when `NODE_ENV` is `production`, in the shape of the MSG91 line in `buildSmsGatewayClients`. A name whose secret turns out BLANK is refused like a missing one and gets one such line too, when it is first read. A Secret Manager fault still throws.
  - [x] 2.3 `survey-publish.ts`: `PUSH_NOT_SENT_CODES` gains `push_not_provisioned`: it is certain that nothing was sent.
  - [x] 2.4 `infra/dokploy/compose.yaml`, jobs service: the variable `PUSH_FIREBASE_SA_SECRET_NAME`, a NAME only, beside the MSG91 ones and in their shape.
  - [x] 2.5 `docs/adr/ADR-0027-push-provider-selection.md`, one dated note, its text unchanged: (a) for the messages of the jobs service a missing key now REFUSES, no longer the stand-in that logs; (b) it rejected "Android only"; this story is Android FIRST, the iPhone half is row `5-17`, held by roster Row 84 (e). ⛔ The headers of `contribution-providers.ts` and `provider-composition.ts` say "absent ⇒ fixture push" in several places: correct them.
- [x] **Task 3: the build,** `apps/mobile/app.config.ts` (AC 17)
  - [x] 3.1 When the env `GOOGLE_SERVICES_JSON` (a file path) is set: `android.googleServicesFile` and `extra.pushAndroid: true`. Unset ⇒ neither key, so the config stays equal to the committed fixture. Every variant reads the same variable. ⚠ Set it for `expo prebuild` AND for the Android build after it (F17): without it in the second, the file is there and `pushAndroid` is not.
  - [x] 3.2 `scripts/check-app-config.mjs`: add the variable to `cleanEnv`, and one case with it. `.gitignore`: `google-services.json`. ⛔ Never commit it.
  - [x] 3.3 A notification icon: white on transparent, 96 × 96, from the app's own mark; show it to BigDev in Task 7. ⚠ The fixture then changes by that one path, on purpose.
  - [x] 3.4 `package.json`: `expo-constants`, `~55.0.17` (⛔ not 56, F17). ONE small file `lib/push-available.ts` reads it: `Platform.OS === 'android' && Constants.expoConfig?.extra?.pushAndroid === true`. Everything else asks that file, so a test replaces one module.
- [x] **Task 4: the address, new `apps/mobile/lib/push-registration.ts`** (AC 4 to 8, 16)
  - [x] 4.1 Delete `lib/push-notifications.ts`. ⛔ Nothing of it is reused: no Expo address, no `Device.isDevice`, no test messages. Its type cast was for another version. `task-10-execution-runbook.md` §6.5 names the file: one dated line there.
  - [x] 4.2 `packages/api-client`: `registerPushDevice({ platform, token })`, with the session. ⚠ This client has no timeout: wrap the call in `withTimeout(…, CALL_TIMEOUT_MS)`.
  - [x] 4.3 **One function `reconcile()`, one at a time** (a queue: a second call runs after the first). Everything it touches is injected, so it is tested without a phone.
    - `notificationsOn()`: permission `status === 'granted'` (⛔ not the field `granted`, F6) and our channel's importance is not `NONE`. Three answers: on, off, **could not be read**. The page (5.4) asks the same function.
    - `wanted` = `push-available`, a signed-in MEMBER, and on. ⛔ Never decided while the session is still loading. **Could not be read ⇒ stop and change nothing:** taken for "off" it would delete a good address.
    - ⭐ **The address is read from the phone's own module,** `requireOptionalNativeModule('ExpoPushTokenManager')` from `expo` (as in `modules/aadhaar-gate`), its `getDevicePushTokenAsync()`: a string on Android. ⛔ Not the library's function of that name (F14).
    - ⭐ **Every call into the phone's library is in `withTimeout(…, CALL_TIMEOUT_MS)`,** a deletion too. A call that never ends would hold the queue, and with it the next member (AC 7). Timed out = failed.
    - The phone keeps a note, MMKV `push.registered.v1`: `{ memberId, token, at }`. ⚠ It holds the address in clear; Google's library keeps it in the app's own storage too. ⛔ Never logged.
    - **Not wanted:** a note is there ⇒ `unregisterForNotificationsAsync()`; success ⇒ drop the note; failure ⇒ keep it.
    - **Wanted, the note names another member:** delete first, as above; if that fails, stop here (AC 7).
    - **Wanted:** read the address. Same member, same address and less than 24 hours ⇒ done. Else write the note with `at: null` BEFORE the call, then register, then set `at`. ⭐ The order matters: an app killed in between must still know that an address may be registered. An `at` in the future counts as old.
    - After every wait, ask again who is signed in; changed ⇒ stop, the next run repairs it.
    - It says how the last run ended (running, done, failed) to whoever listens: the page needs it (5.4).
  - [x] 4.4 `usePushRegistration()` in `app/_layout.tsx`, beside `useRootGuard()`: runs `reconcile` when the session is loaded or changes, on `active` after a real `background`, and from `addPushTokenListener`; `askPhone()` (5.2) runs it too. ⚠ That listener also fires at every read of the address: act only when the address differs from the note, or it never ends. When the member changes to nobody: `dismissAllNotificationsAsync()`. ⛔ `session-context.tsx` is not edited: every way a session ends goes through its `session`.
  - [x] 4.5 The channel `default` (the name the config already gives): made before any question, named W10 in the app's language and named again when that changes. Importance `DEFAULT`: a sound, no window over what the member is doing. ⚠ Android never lets an app change that later. `lockscreenVisibility: PRIVATE` (DL8). `fcm.ts` adds `android.notification.visibility: 'private'`.
  - [x] 4.6 `setNotificationHandler` once, when the root layout is loaded: shown also while the app is in front, no badge.
- [x] **Task 5: the pop-up and the page** (AC 1 to 3, 15)
  - [x] 5.1 `components/notifications/PushPrompt.tsx`, in `(tabs)/_layout.tsx` beside `<PollPrompt />`. Copy its shape: RN `Modal`, `useIsFocused`, not on `shradhanjali`, wait for the Trust's own pop-up, the button recipe, a `Text` as the heading (⛔ `H2` cuts Hindi). It shows only when `!granted && status !== 'granted' && canAskAgain` (F6): with `granted` true and notifications off, Android shows no question and "Turn on" would do nothing. ⛔ Not `'undetermined'`: Android never answers that here.
  - [x] 5.2 `lib/push-prompt-memory.ts`: MMKV `push.asked.v1.<memberId>`, and in memory for a phone that cannot store it, as `poll-prompt-memory.ts`. Written when it APPEARS. ⛔ Not cleared at sign-out. The same file holds the note "the phone is asking", in memory only. ⛔ It imports nothing of the notification library: `PollPrompt` reads it, and its tests load it for real.
    - **`askPhone()`, in `push-registration.ts`, is the ONE way to ask Android,** for the pop-up and the page: it sets that note, asks, drops the note also when that throws, then runs `reconcile()`.
  - [x] 5.3 **Before the poll:** `PollPrompt` waits while this one is up or not yet decided; when it was shown, the poll's turn of this opening is used (`takePollTurn`). ⭐ While "the phone is asking", its listener takes a `background` for nothing, so the return is no opening (F15). ⛔ `takePollTurn` after the question is not enough: the return clears it. ⚠ Undecided must end: a permission read that fails or takes over 5 s counts as "no pop-up". ⚠ `poll-prompt-render.test.ts` renders `PollPrompt` alone: it must still ask there.
  - [x] 5.4 `app/(settings)/app-notifications.tsx` and an entry on Home in the shape of the WhatsApp one, in a file of its own, `components/notifications/AppNotificationsEntry.tsx`, DIRECTLY ABOVE `<LanguageSettingsEntry />`. ⛔ Not between that and the WhatsApp entry: two tests hold those together. On ⇒ W6; off ⇒ W7. Android can still ask (the test of 5.1) ⇒ W3, through `askPhone()`; else W8 (`Linking.openSettings()`). On, no run is going on and the note has no `at` ⇒ W9 as well. ⛔ Not W9 while it is still connecting. Could not be read ⇒ neither W6 nor W7, only W8. Read again on focus and on return.
  - [x] 5.5 W1 to W10 in `common.json`, `hi` and `en`, under `appNotifications.*`.
- [x] **Task 6: the tap, new `apps/mobile/lib/push-tap.ts`** (AC 9 to 11)
  - [x] 6.1 `pageForLink(uri, pariwarId)`, PURE, on `parseDeepLink`: `polls` with a UUID ⇒ `/(polls)/<id>`; `membership` ⇒ `/(membership)`; `tickets` with a UUID ⇒ `/(helpdesk)/<id>`; everything else, another Pariwar, `null` ⇒ Home. ⚠ `parseDeepLink` does not decode or check an id: check the UUID here (the open item on it in `deferred-work.md` belongs to this story).
  - [x] 6.2 `usePushTap()` in the root layout: `getLastNotificationResponse()` once at the start, then the listener. Keep the link in memory, call `clearLastNotificationResponse()` at once. Both can bring the same tap, and Android can bring an old one again after the app was closed (F16): the identifier of the last tap taken is kept in MMKV `push.tap.v1`, written when it is taken up; the same one again is nothing.
  - [x] 6.3 It goes when a member is signed in and the screen in front is in this list: `(tabs)`, `(polls)/index`, `(membership)/index`, `(settings)`, `(contribution)` except `pay`, `(helpdesk)/index`. ⛔ Not one poll (chosen answers), ⛔ not `(membership)/appeal` nor one ticket (written text). ⚠ `useSegments()` gives a group's index as the group alone, `['(polls)']`, and one poll as `['(polls)', '[surveyId]']`: seen in the tests' mocks, check it on the emulator. On any other member page the tap is dropped (AC 11). In `(auth)` and on `index` it waits: so the login comes first, with ⛔ no change to `link-target.ts` or `otp.tsx`.
  - [x] 6.4 Home: nothing to do on a tab other than showing the first tab; from a page above, `router.dismissTo('/(tabs)')`. ⛔ Not `push`: a second Home. Another page: `router.push`. A sign-out drops a waiting link.
  - [x] 6.5 ⚠ A departure from `architecture.md` §4.7 item 2, to be said in the header of `push-tap.ts`: for another Pariwar's link it wants an offer to change over. The app has one Pariwar for each sign-in and nothing to change over to, so Home opens.
  - ⚠ Changed by the code review (2026-12-31): 6.1, a `tickets` link opens Home (`-749` item 7); 6.3, a tap no longer leaves a `(membership)` page or `(contribution)/yogdaan`: each has a form (AC 11).
- [x] **Task 7: emulator pass** (Pixel with Google Play, a NEW dev build with the Firebase file; ⚠ check the Mac's load first). A real message through `createFcmProvider` with the test project. Seen with own eyes: the pop-up in both languages and at font 2.0; both buttons; Android's question; a message with the app closed, behind and in front; the tap to a poll, to membership and to Home; a sign-out, then a message to the first member that does NOT arrive; a second member; notifications switched off, then opening the app; no poll pop-up right after Android's question (F15); a registration that fails without internet and works on return to the running app (F14); after a tap, the app closed by Android (`adb shell am kill`) and reopened from the recent apps: the tap does not come again (F16); the icon. **Write down what Google answers** for (a) an address whose phone has notifications switched off, and (b) a deleted address: F2, F9 and DL5 rest on it. If (b) is accepted, stop and ask: the server must then strike the address too (DL5 B). BigDev looks at the pop-up and at a message in the tray. TalkBack does not block landing (`-568`).
- [x] **Task 8: tests, gates, records**
  - [x] 8.1 The tests of the next section. ⛔ On the test server, never on the Mac.
  - [x] 8.2 `friction-budget.md`: a heading `**Story 5.15 disposition (…):**` and a row or the reason why none. CI reads committed history.
  - [x] 8.3 Lint and typecheck of everything, then the root gates (`microcopy:test`, survey-advisory with the changed poll files, i18n parity, `app-config:check`, friction). The full `ci:local` once, after the code review. ⭐ The full gate is GitHub's run on the pull request (ADR-0047), ⛔ a `ci:local` on top: PR #464, run `53046316575`, 57/57 on attempt 2.
  - [x] 8.4 `deferred-work.md`: close D8, the `twt://` consumer item and "`parseDeepLink` accepts pairings…" (Task 6.1 checks the id), for Android; **KD-4** (notices still on the phone of a member reported dead) goes to row `5-18`; "Duplicated … `fcm.ts` and `apns.ts`": its trigger is met, one field in one file, left as it is, one dated line; the items below. `epics.md`, sprint row, ledger. `third-party-dependency-inventory.md`: what is set up now.

### Review Findings

Code review 2026-12-31 (`976855e96..82f846888`, code and tests; Blind Hunter, Edge Case Hunter, Acceptance Auditor). Read only: no test run, nothing seen on a device.

- [x] [Review][Defer] (high) An old phone keeps the member "reached": left signed in and not opened while the member uses an iPhone, or an Android that registers nothing, it stays `active`, Google accepts, and no WhatsApp or SMS follows. [packages/domain/src/device-token/registration.ts:44] — deferred to row `5-19`, required before go-live (`-772` item 1: this story does not change sending)
- [x] [Review][Patch] (medium) Any unusable Firebase key is treated as no key (`-772` item 2): a name with no secret behind it, or a secret that is not a usable service-account key, refuses push, logs one error line and lets WhatsApp and SMS go on. Another fault in reading the secret still throws. [packages/channels/src/composition/provider-composition.ts:397, apps/jobs/src/scheduler/contribution-providers.ts]
- [x] [Review][Patch] (low) Turn Firebase auto-init off (`-772` item 3): it makes an address at every start of the app, also signed out. A small config plugin, a new dev build and an emulator check. [apps/mobile/app.config.ts] Seen on the emulator (below).
- [x] [Review][Patch] (medium) A message that arrives with the app in front goes to the library's own channel, "Miscellaneous", at high importance (a banner over the page; our channel's settings do not apply). `fcm.ts` sends no `channelId`; send `default` and update the exact-message test. Read in the library source (55.0.25). [packages/channels/src/providers/fcm.ts:33]
- [x] [Review][Patch] (medium) The next member can see the last member's notices: A signs out without internet, notices keep arriving, B signs in. The tray is cleared only on a change from a member; clear it also when `forget()` succeeds for a note that is not the signed-in member's. [apps/mobile/lib/push-registration.ts:113]
- [x] [Review][Patch] (medium) A tap that leads Home closes a page with a chosen answer: `(membership)` and `(contribution)/yogdaan` hold the personal-event form (AC 11, DL7). Task 6.3 listed them as safe; `push-tap.test.ts` changes with it. [apps/mobile/lib/push-tap.ts:39]
- [x] [Review][Patch] (low) A `tickets` link opens the ticket, though `-749` item 7 says all but a poll and a moderation notice opens Home. Nothing sends such a push today (F12). Follow the decision (Task 6.1 asked for the branch). [apps/mobile/lib/push-tap.ts:33]
- [x] [Review][Patch] (low) The Home entry has a fixed height of 40, which can cut Hindi at a large font (not seen on a device). [apps/mobile/components/notifications/AppNotificationsEntry.tsx:19]
- [x] [Review][Patch] (low) A later build made without `extra.pushAndroid` never deletes an address registered by an earlier one: `once()` returns before it reads the note. Needs a build set up wrongly (Task 3.1). [apps/mobile/lib/push-registration.ts:105]
- [x] [Review][Patch] (low) Records: the header still says the two files from Google are needed and Task 7 cannot be done; the File List leaves out `.decision-log.md` and `inventory-roster.md`. [this file]

**The fixes were read by the same three layers before the commit** (2026-12-31). Taken from that round: the tray is cleared also AFTER the deletion; the wiring of the unusable-key line and a secret that is there got tests; the channel's name is tied to the app's by a test; sentences in ADR-0027, Row 84, `epics.md` and `deferred-work.md` corrected. Left as limits, not patched:
- A build WITHOUT the Firebase file cannot delete an earlier address (Google's library refuses without it). The `extra.pushAndroid` fix works where the file is in the build.
- ⚠ AC 11 is not met in one case: a tap can still close a form page that lies UNDER the page in front (Yogdaan Bahi or membership, then "Talk to someone", then a notice that leads Home), and the chosen answer is lost. Put to BigDev, not answered; recorded, ⛔ accepted by anyone. `deferred-work.md`.
- A Firebase secret that answers "permission denied", or a disabled version, still throws (`-772` item 2 as worded): the jobs service's messages then go out on no channel. Row 84 (a) says so.


The changes made after that round were read by the Acceptance Auditor alone (2027-01-01): nothing above low.

**Tests of the fixes** (test server): app 4,629 passed, channels 473 (4 skipped), the affected jobs files 219; typecheck, lint and `app-config:check` passed. With the fixes taken out, 20 of the new or changed tests fail; the others guard what must not change. The whole jobs suite had 6 failures in 4 cycle-close files, also without the fixes (the New Year; fixed on `main` by `8104dce19`); after the rebase it passed, 2,924 tests.

**Emulator check of the fixes** (Pixel 9, Android 15, 2027-01-01; a new dev build of the rebased code with the test Firebase project; API on the test server): signed out, and signed in before permission, the app has NO address file; it appears only after "Allow". A real message with the app in front used the channel `default` (importance 3), with no banner and no "Miscellaneous" channel. The Home entry reads in full in Hindi at font 2.0. ⛔ Not tried on a device: the tap on the membership and Yogdaan Bahi pages, a `tickets` link, the last member's tray at the next sign-in, a later build's deletion, an unusable key; a real phone.

**Last review, three fresh readers (2027-01-01):** one fault that would have failed CI, from the story's first feature commit: `scripts/deploy-settings` still excepted `PUSH_FIREBASE_SA_SECRET_NAME` for jobs, which `compose.yaml` passes. The exception is removed and compose passes the name in the `NAME:` form (unset stays unset; Task 2.4). Everything else was low.

Dismissed (11): switched off and not opened (DL4, accepted); two Android phones (DL6, accepted); other senders still on the accepting stand-in (only the jobs service sends, and every worker gets the real resolver); Android's question never answering (no path shown); a dead "Turn on" on Android 12 (the library answers `canAskAgain` false when off); a timed-out deletion (the next send is refused and falls back); the private module name (chosen, F14); a blank secret held until restart (the documented posture); meaningless `opens` pairs (nothing makes them); `extra` replaced (nothing else sets it); the poll turn of a member who replaces another (trivial).

## Tests

| AC | Test (each new one is seen to fail without its fix) |
|---|---|
| 1 to 3 | Real `t()` in both languages; one leg for each clause of AC 2; back is "Not now"; a write that throws; a second member is asked for themselves; the poll does not follow in the same opening, ⭐ nor when `background` and `active` come while Android asks (F15), and does in the next. Android's question throws: the next real return is an opening again |
| 1, 5 | Android's real answers: `denied` + `canAskAgain: true` (never asked) ⇒ the pop-up; `denied` + `false` ⇒ none; `granted: true` with `status: 'denied'` ⇒ not registered, no pop-up, and the page offers W8. The permission or the channel cannot be read ⇒ nothing is deleted, nothing registered |
| 4, 5 | `reconcile`: first time; the same day (no call); after 24 h; a changed address; a clock set back; the server fails, then works; permission taken away; only the channel blocked. ⭐ The address cannot be read once, then can, in the SAME run of the app (F14). ⭐ A read and a deletion that never end: the next run still comes. A yes to Android registers without a return from the background |
| 6, 7 | ⭐ Killed after the note and before the call; killed after the call and before `at`; the deletion fails ⇒ the second member is NOT registered, and is at the next opening; the member changes during each wait; two runs started at once |
| 6 | Signing out, a refused refresh and a removal through the REAL session provider each delete the address and clear the tray |
| 15 | On, off, only the channel blocked, connecting (no W9), failed (W9), could not be read; on return from the settings |
| 8, 17 | A field worker; a build without the file: the library is never asked for an address |
| 9 to 11 | One tap from both sources: one page. Cold start: waits for the session and for `index` to leave. Signed out, then in. Another member's sign-in. `pay`, the claim, the signup, one poll, the appeal and one ticket: stays. ⭐ The same tap after a new start of the app: nothing (F16). Home from a page above: one Home |
| 12 | `deep-links.test.ts`: every category; `format` and `parse` agree for the new ones; an `opens` with an unknown field is refused. A live poll run: the provider receives `polls/<survey id>` |
| 13 | ⭐ Through `createContributionProviderResolver` and `fanOutAlert`: no key, a member with an address, WhatsApp and SMS ⇒ the next rung sends; the address stays `active`. A poll without a key: nobody marked told. The error line: in production once, for a missing, an empty and a blank key; elsewhere none |
| 14 | The existing suites of contribution, news, polls and moderation, with only the changes named below |
| 16 | The error of a failed call and every log line of these files, with a known address: it is not in them |

⚠ **Existing tests that must change, on purpose:**
- `packages/contracts/tests/deep-links.test.ts`: `deadline_reminder` without a pool is no longer `renewals`.
- `packages/channels/tests/provider-composition.test.ts` and `contribution-provider-resolver.test.ts`, `apps/jobs/tests/contribution-providers.test.ts`: "no key" is a refusal, no longer the fixture. The last one also expects NO error line in production with only MSG91 set: it now sets the push name too. `ai-8-3-ladder-armor-live.test.ts` keeps its negative leg: it uses `createPushProviders(null)`.
- `packages/channels/tests/providers.test.ts`: the exact Android message gains `visibility`.
- `apps/jobs/tests/survey-publish.test.ts` and the moderation tests, where they compare a whole alert.
- `apps/jobs/tests/survey-notice-live.test.ts`: the exact list of `PUSH_NOT_SENT_CODES` gains one.
- `apps/mobile/tests/unit/root-guard-worker.test.ts` and `top-bar-titles-render.test.ts` load the real `app/_layout.tsx` with a `react-native` that has only `useColorScheme`: each replaces `lib/push-registration` and `lib/push-tap`. ⛔ Neither may be loaded for real there.
- `apps/mobile/tests/unit/offer-section-render.test.ts` draws the WHOLE Home: it replaces the new entry's file.
- `apps/mobile/tests/fixtures/app-config-prototype.json`: the icon's path only.

## Dev Notes

### What must not break
- `dispatch`, `cascade`, `render.ts`, `fanOutAlert` and `shouldRetryFanOut` stay as they are.
- `link-target.ts` keeps its one reader (`otp.tsx`); the root guard and `app/index.tsx` stay as they are.
- `<LanguageSettingsEntry />` stays directly above `<NotificationSettingsEntry />` (`language-source-pins`, `announcement-channels-source-pins`), and `<PollPrompt />` on a line of its own (`poll-prompt-memory.test.ts`).
- `<BannerHost />` stays above `<Tabs` (a test reads the file as text). The poll pop-up keeps every rule of Story 7.29 except the one turn of AC 2 and the return from Android's question.
- An old app gets a new link: `parseDeepLink` answers `null` ⇒ Home. A new app gets an old link ⇒ Home.

### Do not
- ⛔ Expo's push service, `expo-server-sdk`, `@react-native-firebase/*` (row `5-17`), topics, badges, quiet hours, counting taps (the UX names it an anti-measure).
- ⛔ A registration for the admin app. ⛔ A push for helpdesk replies (F12). ⛔ A switch of our own (DL4).
- ⛔ A question at signup: that wizard is long already.

### Known limits
- **Switched off, and the app not opened since:** Google still accepts, so WhatsApp and SMS stay away until the app is opened (F2, DL4). No sign of this reaches our server.
- **A new phone set up from a backup:** Android may bring over the note that this app has asked, and then says that it cannot ask again (expected, not tried). The pop-up does not come; the page still opens the settings.
- One registration for each member and day is one line in the audit chain for each (F10).
- After the app was removed, Google may still accept messages for a while (not measured).
- "Reached" means accepted by Google, as Story 8.8 has it; `-390` was ruled on that footing.
- The family of a member whose death is reported can see the pop-up on that phone. It asks for nothing of theirs.
- One Firebase project serves all Pariwars (deferred, AI-8-3).

- **Since the code review:** a build without the Firebase file cannot delete an earlier address; a tap can close a form page that lies under the page in front.

### Roster Row 84 `app-notifications-live` (blocks no merge; the roster's text counts)
(a) the production Firebase project, for the app's real package name (Row 29 (a)); its file in the EAS production build, its key in Secret Manager, the NAME set for the jobs service. (b) Row `5-18` landed (F11); Row 40 (g) waits for the same control. (c) A message seen on a real Android phone from a production build, app closed, on a phone with a battery saver. (d) The privacy notice names Google as receiver of the phone's address and the text of the notices. (e) `5-17` landed, or BigDev records that iPhone members start without app notifications. (f) `5-19` landed (`-772` item 1).

### New items for `deferred-work.md`
- **Helpdesk replies are not sent as a push** (F12). Trigger: the first complaint, or the story that gives the API member keys.
- **News opens Home** (DL7). Trigger: a page for a news post in the app.
- **Google is moving from these addresses to installation ids.** Ours still work. Trigger: an upgrade of `expo-notifications` or `firebase-admin`.

### Library facts (installed: `expo-notifications` 55.0.25, Expo 55, React Native 0.83.6)
- The address: Firebase's on Android, Apple's on iOS. Reading it rejects without the Firebase file, and also fires the token listener. The library's own function for it is ⛔ not used (F14).
- Nothing new is installed: `expo-constants` is there already and is only named (Task 3.4). ⚠ The Firebase file is baked in at `expo prebuild`: the installed dev client cannot receive anything; a new build is needed. `/android` is git-ignored output.
- After a tap in the tray the link is in `response.notification.request.content.data.deepLink`, on a cold start too.

### Files
| File | Change |
|---|---|
| `packages/contracts/src/alerts/alert.ts`, `deep-links/deep-link.ts`, `README.md` | Task 1 |
| `apps/jobs/src/scheduler/survey-publish.ts`, `moderation-notify.ts`, `contribution-providers.ts` | Tasks 1, 2 |
| `packages/channels/src/composition/provider-composition.ts`, `providers/index.ts`, `providers/fcm.ts` | Tasks 2, 4.5 |
| `infra/dokploy/compose.yaml` | Task 2 |
| `docs/adr/ADR-0027-push-provider-selection.md` | one dated note |
| `apps/mobile/app.config.ts`, `.gitignore`, `package.json` (and the lockfile), `scripts/check-app-config.mjs`, `assets/images/` | Task 3 |
| `apps/mobile/lib/push-available.ts`, `push-registration.ts`, `push-prompt-memory.ts`, `push-tap.ts` | NEW |
| `apps/mobile/lib/push-notifications.ts` | DELETED |
| `packages/api-client/src/index.ts` | one method |
| `apps/mobile/components/notifications/PushPrompt.tsx`, `AppNotificationsEntry.tsx`, `app/(settings)/app-notifications.tsx` | NEW |
| `apps/mobile/app/_layout.tsx`, `(tabs)/_layout.tsx`, `(tabs)/index.tsx`, `components/polls/PollPrompt.tsx` | Tasks 4 to 6 |
| `packages/i18n/locales/{hi,en}/common.json` | W1 to W10 |

### References
- Decisions: `2026-12-31-749` · `2026-12-30-741` item 10 · `-744` · `-390` Q1 B · `-394` · `-568` · `-065` (ADR-0027)
- `architecture.md` §3.3 (push, rotation of addresses), §3.4 (channels, suppression), §4.7 (landing checks: signed in, Pariwar, permission)
- Stories 5.2, 8.8, AI-8-3 (`provider-composition.ts`), 7.29 (`PollPrompt`), 6.30 (`link-target.ts`)
- UX: *"Push-notification → deep link → single-purpose screen"*; "calm is the default state"
- [Expo notifications](https://docs.expo.dev/versions/latest/sdk/notifications/) · [Firebase: managing registrations](https://firebase.google.com/docs/cloud-messaging/manage-tokens) · [Firebase on Apple platforms](https://firebase.google.com/docs/cloud-messaging/ios/get-started.md)

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), 2026-12-31.

### Debug Log References

- All tests ran on the test server, in this story's own folder and database. New tests: `push-registration` (36), `push-registration-render` (16), `push-prompt-render` (31), `app-notifications-render` (14), `push-tap` (42), `push-device-client` (4), `push-without-a-key-live` (3), and legs in the existing files.
- **Seen to fail without the fix:** 66 deliberate breakages, 57 in the app and 9 on the server. The first round left 8 of the app's alive: 7 got a new or sharper test; the eighth was a second check that did nothing, and was taken out. All are caught now.
- Whole app suite: 4,578 passed. Contracts 2,193, channels 470, i18n 163, api-client 83, jobs without a database 1,911, API unit tests 1,829 passed. One failure on the way: the hash pin on `provider-composition.ts` in `claim-contact-ladder-whatsapp.test.ts` (not named in this story); taken again with its reason, as earlier stories did.
- Gates on the committed branch: friction, i18n, microcopy, survey-advisory, DLT variables; before the commit: app-config, openapi determinism. All passed.
- ⛔ Not run: the full `ci:local` (once, after the code review: Task 8.3). After the rebase: the whole app suite again (4,618), API unit tests, the touched jobs suites, typecheck and lint of app, API and jobs, and the gates: passed.

### Completion Notes List

- **Built, and seen working with real messages.** BigDev looked at pictures of the pop-up (also in large letters), of a message in the tray and of the settings page, 2026-12-31: *"They are fine"*. The code review ran after that, and the story is landed (Change Log 3.0).
- **For the reviewer:** rebased 2026-12-31 onto main `976855e96`; the story's diff is `976855e96..HEAD`, ⛔ not from `baseline_commit`, which is older than the rebase. (Rebased again 2027-01-01: the story's commits are those on the branch that `main` does not have.) One conflict in code: Home, beside Story 2.8's terms link.
- **Seen on the emulator (Pixel 9, Android 15, 2026-12-31), a dev build with a PLACEHOLDER Firebase file; taps were started through `adb` as Google's library hands them over, ⛔ by a real message:**
  - The pop-up in Hindi and English, and in Hindi at font 2.0; both buttons; it comes before an open poll. Android's question: after a yes, a no and a second no. **F15 holds:** no poll follows, from the pop-up or from the page, and it comes at the next real return.
  - The page: on, off with "Turn on", off with the phone's settings (after a second no), only our channel blocked, and W9, since the placeholder can register nothing. Font 2.0 in Hindi. The channel has its name (W10) in Android's settings.
  - A tap with the app closed, behind and in front: the poll, membership, Home (from another tab and from a page above; one Home). On the appeal it stays. Signed out: the login, then the page. `useSegments()` answers as Task 6.3 says.
  - ⚠ **F16 is true, and one identifier was not enough:** the app's window keeps the tap that STARTED it. Started by one tap, tapped again while running, closed by Android and reopened from the recent apps: the FIRST poll opened again (seen twice). Fixed: the phone remembers the last 50 taps (`push.tap.v1`, identifiers only). Seen again with the fix: Home.
  - Two things that are as they are: Back at the login closes the app's window, and a waiting tap is lost with it. Android sets the channel's lock-screen setting itself and ignores ours; the message's own `visibility` carries DL8.
- **With the real test project (Firebase `twt-push-test`; Pixel 9 emulator, Android 15, 2026-12-31 late evening; messages sent through `createFcmProvider`, code rebased onto main `976855e96`):**
  - A message arrives with the app behind, in front and closed; the tap opens the poll or the membership page each time. The icon in the tray is the circles, no grey square.
  - ⭐ **What Google answers. (a) Notifications switched off, the app not opened since: `accepted`, and nothing shows.** So F2 is true. **(b) A deleted address: refused, `registration-token-not-registered`,** which our server strikes. So F9 is true and **DL5 stays as decided** (B is not needed).
  - Notifications off, then the app opened: the address is deleted. Allowed again: a new address, and the server retired the old one.
  - Signed out with two notices in the tray: the tray is cleared, and a message to the first member is refused by Google. The second member signs in on the same phone and is registered without a question (the phone had allowed it already): only their message arrives, and it opens their own page.
  - F14 to the end, by accident too: the emulator could not look up names, Google Play services answered `SERVICE_NOT_AVAILABLE` again and again, the page said W9; when the connection was back, the SAME run of the app registered on return.
  - ⚠ A tap took 7 to 12 seconds to show its page, look-ups included: a debug build on a Mac short of memory. ⛔ Not measured on a real build (roster Row 84 (c)).
  - ⛔ Not tried: a real phone, a battery saver, TalkBack.
  - The service-account key stayed on BigDev's Mac. Neither file is in the repository.
- **One departure from Task 4.3, in the direction of AC 6 and 7:** an address noted for ANOTHER member is deleted before the permission is read. As written, a permission that cannot be read would have kept the first member's address on the second member's phone. The member's own address is still never touched then (AC 5).
- **A note nobody can read** counts as another member's: deleted first, then the member is registered.
- **The poll and this pop-up know of each other through `push-prompt-memory.ts`:** the poll waits while this one is undecided or up. A poll still on the screen from an earlier opening keeps this one away until the next.
- **A tap on the membership notice with that page in front** opens no second one.
- **The staff push for claim corrections** (`claim-correction-reminders.ts`) uses the same providers: without a key it is now recorded as not accepted, no longer as accepted. No staff device is registered, so nobody gets less.
- **`expo-constants` is named in `package.json`:** the lockfile then drops the second version of it (56.0.17), which only `expo-router` had used.
- **The notification icon** is the three circles of the app's placeholder mark; the app has no mark of its own yet (`5.15-D4`).

### File List

- `apps/jobs/src/boot.ts` (changed)
- `apps/jobs/src/scheduler/contribution-notify-triggers.ts` (changed)
- `apps/jobs/src/scheduler/contribution-providers.ts` (changed)
- `apps/jobs/src/scheduler/moderation-notify.ts` (changed)
- `apps/jobs/src/scheduler/survey-publish.ts` (changed)
- `apps/jobs/tests/_survey-notice-world.ts` (changed)
- `apps/jobs/tests/claim-contact-ladder-whatsapp.test.ts` (changed)
- `apps/jobs/tests/contribution-providers.test.ts` (changed)
- `apps/jobs/tests/moderation-notify.test.ts` (changed)
- `apps/jobs/tests/push-without-a-key-live.test.ts` (new)
- `apps/jobs/tests/survey-notice-live.test.ts` (changed)
- `apps/jobs/tests/survey-publish.test.ts` (changed)
- `apps/mobile/.gitignore` (changed)
- `apps/mobile/app.config.ts` (changed)
- `apps/mobile/app/(settings)/app-notifications.tsx` (new)
- `apps/mobile/app/(tabs)/_layout.tsx` (changed)
- `apps/mobile/app/(tabs)/index.tsx` (changed)
- `apps/mobile/app/_layout.tsx` (changed)
- `apps/mobile/assets/images/notification-icon.png` (new)
- `apps/mobile/components/notifications/AppNotificationsEntry.tsx` (new)
- `apps/mobile/components/notifications/PushPrompt.tsx` (new)
- `apps/mobile/components/notifications/WordsButton.tsx` (new)
- `apps/mobile/components/polls/PollPrompt.tsx` (changed)
- `apps/mobile/lib/push-available.ts` (new)
- `apps/mobile/lib/push-notifications.ts` (deleted)
- `apps/mobile/lib/push-prompt-memory.ts` (new)
- `apps/mobile/lib/push-registration.ts` (new)
- `apps/mobile/lib/push-tap.ts` (new)
- `apps/mobile/package.json` (changed)
- `apps/mobile/scripts/check-app-config.mjs` (changed)
- `apps/mobile/tests/fixtures/app-config-prototype.json` (changed)
- `apps/mobile/tests/unit/_phone.ts` (new)
- `apps/mobile/tests/unit/app-config.test.ts` (changed)
- `apps/mobile/tests/unit/app-notifications-render.test.ts` (new)
- `apps/mobile/tests/unit/offer-section-render.test.ts` (changed)
- `apps/mobile/tests/unit/push-prompt-render.test.ts` (new)
- `apps/mobile/tests/unit/push-registration-render.test.ts` (new)
- `apps/mobile/tests/unit/push-registration.test.ts` (new)
- `apps/mobile/tests/unit/push-tap.test.ts` (new)
- `apps/mobile/tests/unit/root-guard-worker.test.ts` (changed)
- `apps/mobile/tests/unit/top-bar-titles-render.test.ts` (changed)
- `docs/adr/ADR-0027-push-provider-selection.md` (changed)
- `docs/knowledge-transfer/third-party-dependency-inventory.md` (changed)
- `docs/native-stack-validation/task-10-execution-runbook.md` (changed)
- `friction-budget.md` (changed)
- `infra/dokploy/compose.yaml` (changed)
- `packages/api-client/src/index.ts` (changed)
- `packages/api-client/tests/push-device-client.test.ts` (new)
- `packages/channels/src/composition/provider-composition.ts` (changed)
- `packages/channels/src/index.ts` (changed)
- `packages/channels/src/providers/fcm.ts` (changed)
- `packages/channels/src/providers/index.ts` (changed)
- `packages/channels/tests/contribution-provider-resolver.test.ts` (changed)
- `packages/channels/tests/provider-composition.test.ts` (changed)
- `packages/channels/tests/providers.test.ts` (changed)
- `packages/contracts/src/alerts/alert.ts` (changed)
- `packages/contracts/src/alerts/contribution-loop-templates.ts` (changed)
- `packages/contracts/src/deep-links/README.md` (changed)
- `packages/contracts/src/deep-links/deep-link.ts` (changed)
- `packages/contracts/tests/deep-links.test.ts` (changed)
- `packages/i18n/locales/en/common.json` (changed)
- `packages/i18n/locales/hi/common.json` (changed)
- `pnpm-lock.yaml` (changed)
- `apps/mobile/plugins/with-push-auto-init-off.js` (new), `apps/mobile/tests/unit/push-auto-init.test.ts` (new)
- `_bmad-output/`: this file, `sprint-status.yaml`, `deferred-work.md`, `epics.md` (changed)
- `.decision-log.md` (changed: `-749`, `-772`)
- `docs/launch-gate-inventory/inventory-roster.md` (changed: Row 84)

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-31 | 1.0 | Created by `bmad-create-story 5.15`. DL1 to DL9 and W1 to W10 proposed, not answered |
| 2026-12-31 | 1.1 | Answered, all as proposed (`-749`). Rows 5-17 and 5-18 and roster Row 84 added |
| 2026-12-31 | 1.2 | Validated by reading: 9 must-fix and 7 smaller points, all applied (BigDev, "all"). F14 to F17 are new. No answer and no member word changed |
| 2026-12-31 | 1.3 | Tasks 1 to 6 built and tested; Task 7 waits for the two files from Google |
| 2026-12-31 | 1.4 | Emulator pass without Google; one fault found and fixed: an old tap came back after a newer one (F16) |
| 2026-12-31 | 2.0 | Rebased; Task 7 done with real messages, but for BigDev's look; Google's two answers bear out F2, F9 and DL5. Status: review |
| 2026-12-31 | 2.1 | BigDev looked at the pictures: fine. Task 7 closed |
| 2027-01-01 | 2.2 | Code review: 1 finding to row `5-19`, 2 decided (`-772`), 9 patches applied and read again; 11 dismissed. Emulator check of the three fixes done; rebased onto `8104dce19` (the New Year test fix), the whole jobs suite 2,924 passed |
| 2027-01-01 | 3.0 | LANDED: PR #464, fast-forward `38b82f5e0..93350adde`, 17 commits. PR run `53046316575` 57/57 on attempt 2 (attempt 1: one admin test, in `field-worker-appeals.test.tsx`, a file this story does not touch, failed once and passed on the re-run). Main's run `53050716406` 57/57 on attempt 1. Row review -> done. ⛔ Not live: nothing is in production; roster Row 84 (a) to (f) |
