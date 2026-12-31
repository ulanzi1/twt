---
baseline_commit: 6c196196e
---

# Story 2.8: Member Notices Are Short, and the Terms Carry the Rest `[GOVERNANCE]`

Status: done

**Landed 2026-12-31:** PR #459 by fast-forward, `4898bfcb3..feb2a1d69`, 16 commits; the pull request's CI run 52986682293 and `main`'s run 52989700525, both 57/57. Part 3 (6 texts) is not built: it is row `2-8a` (DL4).

**Decided:** DL1 to DL9 and the 32 texts of Part 1 (BigDev, `2026-12-31-755`), and the 8 texts of Part 2 (the Trustee Panel, `2026-12-31-756`: 1 A, 2 B, 3 A). **All 40 are built in this story. Nothing is open for the build.** The counsel question (6 texts, Part 3) is written, not recorded as sent; it does not hold up the build (DL4).

<!--
v1.0 (2026-12-31) - CREATED by bmad-create-story 2.8 at 6c196196e (= origin/main, fetched), worktree .claude/worktrees/2-8-short-notices, branch
story/2-8-member-notices-are-short-and-the-terms-carry-the-rest. Its upstream is origin/main: push the first time with an explicit refspec. No node_modules yet: `pnpm install` in the worktree first.
NUMBERS, seen 2026-12-31 on every local and fetched branch and in every worktree: this story's decision is -755; the later lander renumbers. Migration, permission key, flag, ADR, event type: NONE.
Everything below was READ. No test, build or gate was run, and no code or wording file was changed.
v1.1 (2026-12-31) - DL1 to DL9 and Part 1 decided (-755); row 2-9 minted; the Panel note and the counsel question written, not sent.
v1.2 (2026-12-31) - the Panel ruled (-756): Part 2 is built with Part 1. The leaving pages name no amount and carry the sentence of 2 B.
Three files belong together: this story; the words, _bmad-output/planning-artifacts/2-8-words-for-bigdev-2026-12-31.md; who approved each text and which test pins it, 2-8-long-texts-trace.md beside this file.
-->

## Story

As a **member**,
I want to be told only what I need at the moment I choose, in a few plain words,
so that the app stays easy to use and I can still read the full terms when I want to.

## Why this story exists

BigDev at the Epic 12 retrospective: long notices everywhere may turn members away, and showing one does not free the Trust from its duty (AI-12-1). Nothing in the tone guide limits length today.

## What was found

| # | Fact | Where |
|---|---|---|
| F1 | 105 of 2,388 English texts are over 25 words, as the retro counted. **45 of them have 26 to 30 words; 60 have more than 30** | `packages/i18n/locales/en/*.json`, `$` keys left out |
| F2 | ⛔ **After joining, a member cannot open the terms again.** The app shows them once, in the joining steps, and links to them nowhere. The public site has a `/terms` page, and no page links to it | `apps/mobile/app/(signup)/tc.tsx`; `apps/mobile/lib/public-site.ts`; `PublicShell.astro` |
| F3 | ⛔ **There is no privacy policy page**, in the app or on the site, and no row owns one. BigDev, `2026-11-20-469`: the policy and the terms are published at go-live | `apps/public/src/pages/` |
| F4 | The terms are a draft in the private repository; nothing is published. By a word search, the draft says nothing yet about leaving by choice, its 12 months, or what happens to the history | `docs/legal-corpus-location.md` |
| F5 | The Panel approved the words, or part of them, of 22 of the 105, and ruled the substance of 15 more | the trace file |
| F6 | ⚠ The Panel ruled that families read *"request for support"*, not *"claim"* (`2026-12-16-596` Q3 B). Row `6-44` will change those texts, after counsel's review. Eight of the 60 longest are among them, two of them SMS texts | `claim.json` |
| F7 | ⛔ **Some of these texts are untrue.** (a) Leaving: the history "is anonymised later" - only if the member asks for it. (b) The public list says a family may choose whether the name is shown; the Panel ended that (`2026-08-28-160` cl. 6). (c) Three payment texts say *"Tap 'Get help'"*; the button there is *"Call us"*. (d) *"Cannot be corrected later"* for the relationship "Other" is true only once a claim is filed | words file; `sahyog.astro`, `consent.note` |
| F8 | One text says the same thing twice in one flow: the leaving pages, the personal-event page and its thank-you, the identity card and the photo pages it opens | |
| F9 | Changing some words breaks something that is not a test: `kyc_documents.consent_*` is a consent with a version (everyone would be asked again); the SMS texts are written on the DLT template sheet, not yet submitted | trace file, Part 2 |
| F10 | Two branches add texts now: 5.15 (none over 30) and 7.18 (one of 32, `nominee-console:upload.fallback.body_closed`) | |

## Build decisions: ANSWERED 2026-12-31, all as proposed (`2026-12-31-755`)

| # | Question | **Decided** and its cost | Not chosen and its cost |
|---|---|---|---|
| DL1 | Which texts are gone through? | **The 60 over 30 words, and four shorter ones that are untrue or must match one of them. The other texts of 26 to 30 words count as "about 25" and stay.** Cost: some of those could be shorter | B: all 105. About twice the reading for you, for one to five words each |
| DL2 | How does it stay short? | **The rule in the guides, and a small check in the existing wording gate: an English text over 30 words fails unless it is on a list with a reason.** The list is also this story's record of what was kept and why. Cost: one line for each long text a later story needs | B: the rule only. Nobody notices the next long text |
| DL3 | Texts that say "claim" (F6) | **Row 6-44 shortens them when it changes the word.** Cost: they stay long until then | B: here. You, the Panel and counsel read the same lines twice |
| DL4 | The Panel's and counsel's texts | **One Panel note (8 texts) and one short counsel question (6 texts), sent after you have read the words. This story lands without waiting; what is unanswered then moves to a new row `2-8a`.** Cost: the longest text, 87 words, is not shortened at once; it is not sent today either (its switch is off) | B: wait for both. Nothing lands for weeks |
| DL5 | What moves to the terms? | **Nothing, in this story.** Every fact a member needs stays on the screen, said once; what goes is repeats, comfort and words that are untrue. The words file names each. Cost: a few texts stay at 30 to 50 words | B: move facts to the terms. Not possible until they are published and say them (F4) |
| DL6 | The link to the terms (F2) | **Two links: "Terms & Conditions" on the app's home page beside Language, and in the footer of every public page.** Both open the public page. Cost: until the terms are published that page says there are none | B: a row of its own. The rule then points to a link that does not exist |
| DL7 | The untrue line on the public list (F7 b) | **It is taken off the page.** Cost: the page no longer explains whose choice the name is; the terms must | B: a new true sentence. It is what the Trust tells families, so perhaps the Panel's |
| DL8 | The words | **Part 1 of the words file, 32 texts** | |
| DL9 | The privacy policy page (F3) | **A new row `2-9`, needed before go-live: publish the policy like the terms, and link it beside them.** Cost: one more row | B: leave it to go-live. Several go-live rows ask for a published policy and nothing can show it |

## How the epic is read

1. **"Member-facing"** includes families, nominees and public visitors. ⛔ Not staff, not a field worker's own pages.
2. **"About 25 words"** is counted in English; Hindi needs about a fifth more and is not counted. The check fires over 30.
3. **"Kept with a reason"** is a line in the list of DL2.
4. **"Nothing leaves a screen before the terms really say it"** is about facts. Repeats, comfort and untrue words may go; the words file names every one, so BigDev decides with open eyes.
5. **"The review checklist"** is both: the one for wording (`docs/tone-review-checklist.md`) and the one for code (`_bmad/custom/load-bearing-invariant-checklist.md`).

## Policy meaning (AI-10-1)

No predicate that gates a member's access to a benefit is added or changed. Only words, two links and a check on word count.

## Acceptance Criteria

**The rule**

1. **Both guides say it.** `docs/tone-guide.md` §1 and `docs/tone-review-checklist.md` §1 carry the rule text below, and the code checklist has it as family 18.
2. **A new long text is noticed.** Given a text of a member-facing namespace with more than 30 English words that is not on the list, when the `i18n-parity` job runs, then it fails and names the key, its count and the list.
3. **The list stays true.** The job fails when a listed text no longer exists, when it now has 30 words or fewer, and when a reason is empty. Exactly 30 words passes. `$` keys and admin-facing namespaces are not counted.

**The words**

4. **Every text over 30 words is dealt with:** it carries its approved shorter words, or it is on the list with its reason. No third kind.
5. **Only approved words are built,** letter for letter, in both languages: Part 1 as `-755` (four of them as `-760`), Part 2 as the table in `-756`, both now; Part 3 only after counsel's answer and BigDev's.
6. **The three kinds stay on the screen:** agreeing to share details, what costs money, what cannot be undone. No text loses such a fact.
7. **Texts that belong together change together** (Dev Notes), and the sentences the Panel approved inside a Part 1 text stay letter for letter.
8. **No screen says what is untrue** of F7 after this story.

**The way to the terms**

9. **In the app** a signed-in member finds "Terms & Conditions" on the home page, in their language. It opens the public terms page in that language; if the phone cannot open it, nothing breaks. A screen reader calls it a link.
10. **On the public site** every page's footer links to the terms, in the language of the page.

## Tasks / Subtasks

- [x] **Task 0: before any code**
  - [x] 0.1 BigDev answered DL1 to DL9 and Part 1: `2026-12-31-755`, committed alone. It names the earlier approvals it changes.
  - [x] 0.2 `git fetch`; rebase if main moved; run the count of F1 again; look at new long texts of other branches (F10).
  - [x] 0.3 Row `2-9` (privacy policy page) is in `epics.md` and `sprint-status.yaml`, backlog; 6-44 has its dated line. Row `2-8a` only at landing, if something is unanswered (DL4).
  - [x] 0.4 The Panel note, sent and RULED 2026-12-31: `2026-12-31-756`, committed alone. ⚠ Both leaving pages (paid and never paid) carry the history line of 2 B.
  - [x] 0.5 The counsel question is WRITTEN: `_bmad-output/planning-artifacts/counsel-question-2026-12-31-2-8-shorter-messages.md`. ⛔ Not sent.
- [x] **Task 1: the rule** (AC 1)
  - [x] 1.1 The rule text into tone guide §1 and one checkbox into checklist §1, linked to each other. ⚠ The guide says each checklist item maps to one of its dimensions: keep it inside "Voice", ⛔ no fifth dimension. §5's table: the length check joins the "Automated floor" row.
  - [x] 1.2 Family 18 in the code checklist, with the "Extended" line at the top as for 14 to 17.
- [x] **Task 2: the check** (AC 2, 3), `packages/i18n/scripts/`
  - [x] 2.1 `lib.ts`, pure: `checkLength({ en, classification, longTexts })`. Words = `value.trim().split(/\s+/)`. Skip keys starting with `$` and namespaces that `resolveClassification` calls admin-facing.
  - [x] 2.2 `packages/i18n/long-texts.json`: `{ "<namespace>:<key>": "<reason>" }`. ⛔ Not inside `locales/`, where every file is read as wording.
  - [x] 2.3 `check-parity.ts` runs it after the parity check and prints both kinds before it exits. ⛔ No new CI job, no new script name. ⚠ Add `long-texts.json` to the `inputs` of `i18n:check-parity` in `turbo.json`: it is not among them, and a cached pass would hide a change.
  - [x] 2.4 Tests, both directions (AI-11b-6): 31 words unlisted fails; 30 passes; 31 listed passes; listed and gone fails; listed and 30 fails; empty reason fails; `$` key and admin-facing pass. One test over the real files.
  - [x] 2.5 Fill the list from the table below.
- [x] **Task 3: the words of Parts 1 and 2** (AC 4 to 8)
  - [x] 3.1 Both locale files, 40 texts, copied from the words file (its `<br>` is a line break; the leaving pages keep today's empty lines before and after the list). ⛔ No own improvements: a wish is a question to BigDev.
  - [x] 3.2 The tests that hold old words (table below, rows 1 and 2). ⚠ `$comment`s and test titles that name `-508`, `-547` or `-584` for these words gain `-756`. ⛔ Never loosen one to pass: replace the old words by the new ones.
  - [x] 3.3 Take off `sahyog-drive:consent.note`: the line and its comment in `sahyog.astro`, its style, the key in both languages, and its entries in `sahyog-copy.test.ts` and `sahyog-empty-section.test.ts`. Close the item in `deferred-work.md`.
  - [x] 3.4 `nominee_link.json`: its `$comment` still says the Hindi awaits approval; it was approved 2026-10-24. Correct it.
  - [x] 3.5 `docs/policies/out-of-band-contributions.md` §6 and §7: name this story as the one that changed Screen 3; check that what §6 quotes is still there.
- [x] **Task 4: the links** (AC 9, 10)
  - [x] 4.1 `termsUrl(locale)` in `apps/mobile/lib/public-site.ts`, like `publicSiteHomeUrl`.
  - [x] 4.2 `components/settings/TermsEntry.tsx`, the look of `LanguageSettingsEntry`, label `t('tc.title')` (exists in both languages), `accessibilityRole="link"`, `Linking.openURL` in a `try` as in `LockInClockWidget`. On the home tab directly under `LanguageSettingsEntry`.
  - [x] 4.3 `PublicShell.astro` footer: a link to `/terms?lang=<locale>`, label `terms:page_title`.
  - [x] 4.4 Tests: the address in both languages; a failed open does not throw; the footer link is there in both languages, and the a11y job stays green.
- [ ] **Task 5: Part 3, if counsel answers before landing** (AC 5) ⚠ **DEFERRED, not built:** counsel had not answered at landing. Owner: row `2-8a` (`2026-12-31-755` DL4).
  - [ ] 5.1 Record the answer first, alone. Then the words, their tests, and the list (texts that fall to 30 or fewer leave it).
- [x] **Task 6: proof**
  - [x] 6.1 Tests on the server `twt-test`, ⛔ never on the Mac. Touched packages first; the full `ci:local` once, after the code review. ⚠ BigDev, 2026-12-31: a green CI run on the pull request answers the full run; record its id here. **Run 52986682293 on `feb2a1d69`: 57/57.**
  - [x] 6.2 Emulator, Hindi and English, font 1.0 and 2.0: the home page with the new link, the identity card, the leaving pages, a nominee page, a payment that did not match. The public footer in a browser. ⚠ Unticked at the code review and ticked again after the second pass (Debug Log): the identity card at en 2.0 and the payment at hi 2.0 and en 2.0 are now seen.
  - [x] 6.3 `docs/tone-review-checklist.md`, the ad-hoc table: one row for these words. BigDev did not write them and may sign; until then it says NONE.

### Review Findings

Code review 2026-12-31 (`6c196196e..5f833ba9a`; Blind Hunter, Edge Case Hunter, Acceptance Auditor; nothing was run on the Mac).

- [x] [Review][Patch] `helpdesk:new.staff_mediation_help` gives the wrong condition and drops a sharing fact (AC 6) [high] — decided (BigDev, 2026-12-31, option 1). "Tick this only if you tried and could not" is wrong because the box is ticked when the request is filed (`2026-08-15-120` D2), and "will then help you" no longer says staff handle the records. New words, en: "You normally open your records yourself, with a code sent to your phone. If you cannot get that code, tick this and a staff member will open them for you." hi: "आम तौर पर आप अपने फ़ोन पर आए कोड से अपने रिकॉर्ड स्वयं खोलते हैं। अगर आपको वह कोड न मिल सके, तो इसे चुनिए। तब कोई कर्मचारी आपके लिए रिकॉर्ड खोलेगा।"
- [x] [Review][Patch] The two ended-membership notices name the page again [low] — decided (BigDev, 2026-12-31, option 2). `moderation.notice.terminated.body_access_retained` and `.body_banned_access_retained`, en: "ask for a review there" becomes "ask for a review from your membership status page". hi: "वहीं समीक्षा माँग सकते हैं" becomes "अपने सदस्यता स्थिति पृष्ठ से समीक्षा माँग सकते हैं". The first goes to 34 words and needs a `long-texts.json` line; the ban lines stay letter for letter.
- [x] [Review][Patch] `contribution:wrong_pool.body`, Hindi [low] — decided (BigDev, 2026-12-31, option 2). "हम इसे अपने-आप नहीं बदल सकते।" becomes "हम इसे अपने-आप दूसरे पूल में नहीं ले जा सकते।"
- [x] [Review][Patch] The terms link is likely announced as a button: tamagui's `Button` sets `role="button"` by default, and `role` wins (the fix is `role="link"`; the missing `accessible={true}` first reported here is set by the library on native) (AC 9, family 13 REAL GAP; read in source, not checked on a device). The unit test mocks tamagui and cannot see it [`apps/mobile/components/settings/TermsEntry.tsx:27`] [medium]
- [x] [Review][Patch] After the rebase the length check fails: `nominee-console:upload.fallback.body_closed` (32 words, from Story 7.18, its last sentence `-746` Q2 A) has no line. Add the line when rebasing, not before [`packages/i18n/long-texts.json`] [medium]
- [x] [Review][Patch] Two reasons say the SMS texts are registered with the telecom system. They are not: the DLT sheet is NOT STARTED. The same claim is in F9 and in the list table above (family 18, "a real reason") [`packages/i18n/long-texts.json:6`] [low]
- [x] [Review][Patch] Six reasons say "With counsel", and the question is not recorded as sent. Say that they wait for counsel's answer [`packages/i18n/long-texts.json:18`] [low]
- [x] [Review][Patch] Task 6.2 is ticked, but the identity card at en 2.0 and the payment that did not match at hi 2.0 and en 2.0 were not seen (family 16). See them or say so on the task [this file, Task 6.2] [low]
- [x] [Review][Defer] Other links built on tamagui's `Button` are likely announced as "button" too [`apps/mobile/components/sahyog-vivran/SahyogVivranEntry.tsx:113`] — deferred, pre-existing

**The fix (family 14).** The 8 patches were read by a second reader who did not write them (a fresh review agent), who asked for two corrections (the `body_closed` reason, the comment in `TermsEntry.tsx`) and some record edits, then read those too: nothing left. Tests on `twt-test`, a fresh clone: build, the parity and length gate, i18n, mobile (201 files), mobile type check and lint, `moderation-notify`, public, the wording gates and their tests - all passed. With `role="link"` taken out, `terms-entry.test.ts` fails in both languages. Not run: the database suites (the PR's CI run). The emulator and TalkBack followed (Debug Log, second pass).

**Rebased twice**, commit by commit, decision entries byte for byte: onto `origin/main` `2cdcda6a5` during the review (backup `backup/2-8-pre-rebase-2026-12-31`), and onto `4898bfcb3` (14.9) for the pull request (backup `backup/2-8-pre-rebase2-2026-12-31`). The review ran on the first column's ids. Commit messages that cite ledger `bj` mean the line now lettered `cg`.

| Reviewed | After the first | After the second |
|---|---|---|
| `e3ae56c26` | `d7e149d9c` | `654f8aaa5` |
| `56d718d9d` | `509d3dc4c` | `e0aaa041d` |
| `f6756a8eb` | `e3b704794` | `13456b073` |
| `0cc07048c` | `f3cd63527` | `bd98105a0` |
| `2efcc3424` | `14a78b65b` | `fac615f3a` |
| `d85b07ee4` | `84bb44171` | `08c790c34` |
| `af6c190f0` | `46b9a97bb` | `c8b10b317` |
| `fbfa4f391` | `91de8c67f` | `725a3426b` |
| `5c1865b41` | `30bdcce15` | `63a375aa1` |
| `5f833ba9a` | `9e98a645e` | `0c5843138` |
| `e90e34954` | `2947a1d62` | `6265a6def` |
| `e79b98523` | `38751ac47` | `fa68ced8a` |
| - | `c4abf7b60` | `fde52363c` |
| - | `64cb9c67c` | `5851c1112` |
| - | `12643a9a0` | `28ea5911f` |

## The rule text (Task 1)

> **Short notices.** Say it once, where the choice is made, in about 25 English words. The terms carry the rest, behind a link.
> - **Three kinds stay on the screen:** agreeing to share details, anything that costs money, anything that cannot be undone.
> - **Before adding a notice, ask:** do the terms already say it clearly? Would building the protection remove the need for it?
> - **Nothing leaves a screen before the terms really say it.** A notice never replaces the Trust's own duty.
> - **Words the Panel approved** change only by a new Panel decision. A notice the law requires is checked with counsel first.
> - A text over 30 words needs a line, with its reason, in `packages/i18n/long-texts.json`.

Checkbox: *"Each notice is said once, where the choice is made, in about 25 English words; sharing details, money and what cannot be undone are still on the screen."*

Family 18: *"**Short member notices (AI-12-1)** - a story that adds or changes a member's notice says it once, in about 25 words, and removes no fact about sharing details, money or what cannot be undone. A new line in `long-texts.json` has a real reason, not 'needed'."*

## The list of long texts (Task 2.5)

After Parts 1 and 2 it has 33 lines; after Part 3, 31. After the code review and the rebase it has 35, and after Part 3 will have 33 (`-760`; 7.18's text). Reasons, to be written per key:

| Texts | Reason |
|---|---|
| `claim:appeal.refused_not_member`, `.refused_within_wait`, `.refused_lapsed`, `.refused_lapsed_within_90`, `claim:nominee.bank.correction_needed_staff`, `claim:refile.body` | Row 6-44 changes these words (`-596` Q3 B); four are the Panel's |
| `claim:correction_sms.closure_notice`, `claim:certificate_sms.reminder` | SMS text written on the DLT template sheet (not yet submitted); row 6-44 changes it |
| `claim:peer_request_questions.closing_note` | The Panel's words, locked (`-304` Q6 A, `-422` Q2 (a) A) |
| `nominee-console:upload.refused.body` | The Panel's words (`-683` Q1 A); a family needs each part of it |
| `common:auth.terminated_body_banned`, `common:memberStatus.detail.moderationTerminatedBanned`, `common:moderation.notice.terminated.body_banned_access_retained` | Ends with the Panel's 20 words on the ban (`-623` Q4 A), which cannot be undone by the member |
| `common:announcementChannels.body_both` | 31 words; its ending is fixed with its two siblings (`-417` FS8) |
| `common:rtbf.ack_body` | No screen shows it. ⚠ Partly untrue: whoever builds the erasure screen rewrites it, with counsel |
| `common:memberStatus.rule.rule.no_exemption` | No member's screen shows it |
| `contribution:close_of_cycle.holiday_aware.body`, `.body_a11y` | No screen shows them |
| `contribution:out_of_band.helpline.acknowledge.script`, `.clarify.script`, `.boundary.instruction` | For staff; no screen shows them yet |
| `contribution:suspension_disclosure.lock_in.a11y` | The Panel assigns who corrects it (`2026-08-07-088` item 7); its switch is off |
| `common:identity_check.notice.how`, `.how_details`, `.how_resend`, `common:withdrawal.ack_body`, `.ack_body_unpaid` | The Panel's shorter words (`-756`); leaving costs money and cannot be undone |
| Part 3, all six | Wait for counsel's answer |
| `common:moderation.notice.terminated.body_access_retained` | Names the Membership status page (`-760`) |
| `nominee-console:upload.fallback.body_closed` | From Story 7.18: who reads the file and where the family sees more; the last sentence is the Panel's (`-746` Q2 A) |

## Dev Notes

### Texts that change together

- `auth.terminated_body_with_reason` + the ban line = `auth.terminated_body_banned` (a test compares them, both languages). The same shape for `moderation.notice.terminated.*` and `memberStatus.detail.moderationTerminated*`.
- `nominees.relationship_other_warning` = `field_worker_app:registration_nominees.relationship_other_warning`.
- `nominees.changes_stop_notice` and `nominees.locked_body` must agree and ⛔ promise nothing: no "no longer", "never", "permanent", "for now" (tested, also in Hindi).
- `form.will_ask` and `form.will_ask_no_name`; `note.body` and `note.body_no_name`.
- Part 2: `withdrawal.ack_body` without its fee line = `withdrawal.ack_body_unpaid`, line break included. ⛔ No amount in either page: the fee can change, and the tests `t/withdrawal-unpaid-words` and `t/ruled-copy-q2-resolves` cut the line by its old words with "₹110"; `identity_check.notice.how` and `.how_resend` end with the same two halves of one sentence.

### Tests that hold today's words

`t` = `apps/mobile/tests/unit`. The trace file has the rest.

| Part | Test | What it holds |
|---|---|---|
| 1 | `t/terminated-surface.test.ts` | wants "verified your identity"; the new words keep "code was correct" only |
| 1 | `packages/i18n/tests/known-people-copy.test.ts` | the whole intro, en and hi |
| 1 | `packages/i18n/tests/nominee-link-copy.test.ts`; `t/nominee-form-link-render.test.ts` | the "will ask" lines |
| 1, no change expected | `t/nominee-history-copy`, `t/ruled-copy-q2-resolves` (the Panel's middle sentences), `apps/jobs/tests/moderation-notify`, `t/memorial-screens-render`, `scripts/microcopy/memorial`, `apps/public/tests/members-copy`, `scripts/microcopy/out-of-band` | the proposed words were compared with the fragments of the first six that the session read; ⛔ not run |
| 2 | `t/identity-check-notice-copy`, `t/identity-check-notice-card`, `t/withdrawal-unpaid-words`, `t/ruled-copy-q2-resolves`, `t/joining-fee-home-card` | whole texts, en and hi |
| 3 | `nominee-link-copy`, `t/wa-signup-copy-keys`, `t/wa-signup-step-render`, `moderation-notify` | clauses and banned words |

### Do not

- ⛔ Change `kyc_documents.consent_*`, any SMS or WhatsApp template text, `claim:contact.agreement`, the memorial permission (`authorisation-copy.ts`) or the partner consent: stored consents and the DLT request sheet name those exact words.
- ⛔ Shorten a text by cutting it on the screen ("read more"). A hidden fact is not told.
- ⛔ Build an in-app page for the terms. The public page is the one place (`public-site.ts` says why).
- ⛔ Touch `claim.json` beyond `ack.body` (DL3). `nominee.bank.note_help` has 29 words and is only a screen-reader hint: it stays.
- The word gate also reads these files: "receipt", "report", "invoice", "user", "customer", "donor" fail in copy (`microcopy.yaml`).

### Existing pieces to use

`resolveClassification` and the finding format in `packages/i18n/scripts/lib.ts`; `publicSiteOrigin` in `public-site.ts`; `LanguageSettingsEntry` for the look. ⛔ No new library, package, ADR, migration or flag. No library question came up, so nothing was looked up on the web.

### From earlier stories

- 2.1: the parity gate splits a pure `lib.ts` from an impure `check-*.ts`; keep that split. 2.2: a passing gate never replaces a person's tone review.
- Epic 12 retro: a fix after the review is read by someone else (family 14); `done` only after landing (family 16).
- Epic 2 retro: a gate is only as strong as what it really checks. Word count is not clarity; the checkbox is for that.

## Found, not part of this story

⛔ None of these has a row. BigDev says which should have one.

1. **The notices that a membership has ended give no date.** The Panel's list has "Effective date" (`2026-08-10-097` cl. 2); only the sign-in page shows it.
2. **After the 12 months a member who left still cannot join again**: sign-up refuses the number (`deferred-work.md`, W2). The leaving pages promise the 12 months.
3. **The iPhone's camera question has 42 English words**, and no Hindi (`apps/mobile/app.config.ts`). Outside the wording files, so the check does not see it.
4. **The memorial permission has 243 English words.** It is a consent with a version; shortening it means a new version and the Panel's rulings behind it.

## Go-live

No new row. The terms, when published, must say what F4 names. BigDev takes that to counsel with the draft.

## References

- `_bmad-output/planning-artifacts/epics.md`, Story 2.8 and Story 6.44
- `_bmad-output/implementation-artifacts/epic-12-retro-2026-12-31.md` §2, §7
- `docs/tone-guide.md`, `docs/tone-review-checklist.md`, `docs/policies/out-of-band-contributions.md`
- `.decision-log.md`: `2026-12-31-755`, `2026-12-31-760`, `2026-08-28-160`, `2026-11-20-469`, `2026-11-26-508`, `2026-12-02-547`, `2026-12-12-584`, `2026-12-16-596`, `2026-12-24-623`, `2026-12-27-683`

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), 2026-12-31.

### Implementation Plan

- `checkLength` is a second pure function beside `checkParity` in `lib.ts`; `check-parity.ts` prints both kinds of finding and then exits. The list is read from `long-texts.json`, which is now one of the turbo inputs.
- The 40 texts were copied by a script from the words file; the 8 of the Panel were taken from the table in `-756`, which keeps the empty lines of the leaving pages. The script first compared every "Today" text with the locale file: no difference.
- A public page in both languages (`/invite`, `/peer-request`) gets one terms link for each language. The address is built from the language alone, because those two addresses carry a code.

### Debug Log References

- **Task 0.2:** `origin/main` was at `6c196196e` when the build began, so no rebase. Count again: 2,388 / 105 / 60. Other branches: only 7.18's `nominee-console:upload.fallback.body_closed` (32) is new and over 30. ⚠ `origin/main` moved during the build (Story 6.45 landed): rebase before the pull request.
- **Red first:** the length tests, the terms entry and the footer link failed before the code. The tests that held old words were changed in the same step as the words, so for those no red run was made.
- **Mutants of `checkLength`:** 16. 15 were caught at once; one (`inherit-ns`) survived a weak case, the case was corrected and it is caught.
- **The cache:** with a line taken out of `long-texts.json`, turbo ran the check again (cache miss) and it failed, naming `rtbf.ack_body`, 54 words and the list.
- **Test server `twt-test`, no database:** the unit tests of all 22 packages passed (mobile 4,447; admin 4,172; domain 5,197; contracts 2,186; api 1,913; jobs 1,902; public 887; i18n 177). Type check and lint of the whole workspace, the wording gates, the friction check and the OpenAPI check passed. The tests that need a database were skipped here; they run in the full `ci:local` after the code review.
- **`a11y-axe`** (its own database and its own build): 1 test over every public route and state, passed; ⛔ new exemption.
- **Public footer, Chromium at 360 px, built site:** the link is on all ten addresses opened (terms hi / en, rules, blog, in memoriam, members, the drive list, `/invite`, `/peer-request`, a page that does not exist), in the page's language, and nothing scrolls sideways. In memoriam, members and the drive list were seen only in their "not available" state. From `/invite?c=…` the link opens the terms page without the code and without a referrer.
- **Emulator (Pixel_9, a made-up member, the real API on the server).** ⚠ Answered by a stand-in, ⛔ by the API: the identity notice, the payment that did not match, and "has paid" on the leaving page.

| Screen | hi 1.0 | hi 2.0 | en 1.0 | en 2.0 |
|---|---|---|---|---|
| Home, "Terms & Conditions" under Language | seen | seen | seen | seen |
| Identity card | details do not match | new photos (lower half) | new photos | not seen |
| Leaving page | never paid | paid, and the confirm page | paid | paid |
| Nominee page, the change notice | seen | seen | seen | seen |
| Payment ₹50 over | seen | not seen | seen | not seen |

  Nothing of the new words is cut. The link opened `https://twt.org/…` in the phone's browser; that browser then hung at its own first start, so the page itself was not seen on the phone. **Not seen:** the locked nominee page (the app kept its earlier answer), TalkBack (not run, `-568`).
- **Seen, ⛔ from this story:** at font 2.0 the "g" of "Language" and its neighbours, the text in the nominee's name box and the top of some Hindi headings are cut.

- **Emulator, second pass (code review, after the fixes, rebased code; the real API from `twt-test`).** ⚠ Answered by a stand-in, ⛔ by the API: the identity notice and both payment cases.

| Seen | hi 1.0 | hi 2.0 | en 1.0 | en 2.0 |
|---|---|---|---|---|
| Data-request tick-box, the `-760` words | seen | seen | seen | seen |
| Wrong-pool payment (Hindi is `-760`) | seen | seen | seen | not seen |
| Amount-mismatch payment (₹50 over) | - | seen | - | seen |
| Identity card | seen | seen | seen | seen |

  Nothing of the story's words is cut. **TalkBack** (Google TTS off, so the log holds the words): "नियम एवं शर्तें. Link"; the entry above it, "भाषा / Language. Button". ⛔ **Not seen:** the two ended-membership notices of `-760` - no screen of the app shows them (the jobs app sends them); the locked nominee page. The link was not opened again.
- **Seen, ⛔ from this story:** the data-request subcategory is shown as the raw word `dpdpa-data-rights`; the form has two buttons both called "Add a file"; at font 2.0 the title box's example text is cut and the tab names are shortened.

### Completion Notes List

- 2026-12-31, create-story: ultimate context engine analysis completed - comprehensive developer guide created.
- 2026-12-31, dev-story: Tasks 0 to 4, 6.2 and 6.3 are done (⚠ 6.2 unticked at the code review). AC 1 to 4 and 6 to 10 are met; AC 5 is met for Parts 1 and 2.
- **Open, by the story's own design:** Task 5 (counsel has not answered; the question is not recorded as sent; what is unanswered at landing becomes row `2-8a`, DL4) and the second half of 6.1 (the full `ci:local`, once, after the code review).
- `long-texts.json` has 33 lines, as predicted. Its reasons for Part 3 say "with counsel". (⚠ Dated at the code review: 35 lines; the six say they wait for counsel's answer.)
- The four texts the Panel ruled for the leaving pages and the lock-in card are now also pinned word for word in both languages (`ruled-copy-q2-resolves.test.ts`).
- Beyond the task list, in comments and documents only: five code comments that quoted old words, `docs/ux/empty-skeleton-error-inventory.md` and `packages/i18n/README.md`.
- The tone review is recorded as owed: reviewer NONE.

### File List

`_bmad-output/implementation-artifacts/`: this file, `sprint-status.yaml`, `deferred-work.md`

- mod  _bmad/custom/load-bearing-invariant-checklist.md
- mod  apps/api/src/modules/member-moderation-appeals/routes.ts
- mod  apps/mobile/app/(claim)/acknowledgement.tsx
- mod  apps/mobile/app/(membership)/index.tsx
- mod  apps/mobile/app/(tabs)/index.tsx
- mod  apps/mobile/app/(withdrawal)/index.tsx
- mod  apps/mobile/components/settings/LanguageSettingsEntry.tsx
- new  apps/mobile/components/settings/TermsEntry.tsx
- mod  apps/mobile/lib/public-site.ts
- mod  apps/mobile/tests/unit/announcement-channels-source-pins.test.ts
- mod  apps/mobile/tests/unit/identity-check-notice-copy.test.ts
- mod  apps/mobile/tests/unit/joining-fee-home-card.test.ts
- mod  apps/mobile/tests/unit/language-source-pins.test.ts
- mod  apps/mobile/tests/unit/nominee-form-link-render.test.ts
- mod  apps/mobile/tests/unit/offer-section-render.test.ts
- mod  apps/mobile/tests/unit/ruled-copy-q2-resolves.test.ts
- mod  apps/mobile/tests/unit/terminated-surface.test.ts
- new  apps/mobile/tests/unit/terms-entry.test.ts
- mod  apps/mobile/tests/unit/withdrawal-unpaid-words.test.ts
- mod  apps/public/src/layouts/PublicShell.astro
- mod  apps/public/src/pages/sahyog.astro
- new  apps/public/tests/public-shell-terms-link.test.ts
- mod  apps/public/tests/sahyog-copy.test.ts
- mod  apps/public/tests/sahyog-empty-section.test.ts
- mod  docs/policies/out-of-band-contributions.md
- mod  docs/tone-guide.md
- mod  docs/tone-review-checklist.md
- mod  docs/ux/empty-skeleton-error-inventory.md
- mod  packages/i18n/README.md
- mod  packages/i18n/locales/en/claim.json
- mod  packages/i18n/locales/en/common.json
- mod  packages/i18n/locales/en/contribution.json
- mod  packages/i18n/locales/en/field_worker_app.json
- mod  packages/i18n/locales/en/helpdesk.json
- mod  packages/i18n/locales/en/known_people.json
- mod  packages/i18n/locales/en/members.json
- mod  packages/i18n/locales/en/memorial.json
- mod  packages/i18n/locales/en/nominee_link.json
- mod  packages/i18n/locales/en/pool-onboarding.json
- mod  packages/i18n/locales/en/sahyog-drive.json
- mod  packages/i18n/locales/hi/claim.json
- mod  packages/i18n/locales/hi/common.json
- mod  packages/i18n/locales/hi/contribution.json
- mod  packages/i18n/locales/hi/field_worker_app.json
- mod  packages/i18n/locales/hi/helpdesk.json
- mod  packages/i18n/locales/hi/known_people.json
- mod  packages/i18n/locales/hi/members.json
- mod  packages/i18n/locales/hi/memorial.json
- mod  packages/i18n/locales/hi/nominee_link.json
- mod  packages/i18n/locales/hi/pool-onboarding.json
- mod  packages/i18n/locales/hi/sahyog-drive.json
- new  packages/i18n/long-texts.json
- mod  packages/i18n/scripts/check-parity.ts
- mod  packages/i18n/scripts/lib.ts
- mod  packages/i18n/tests/known-people-copy.test.ts
- new  packages/i18n/tests/long-texts.test.ts
- mod  packages/i18n/tests/nominee-link-copy.test.ts
- mod  turbo.json

## Change Log

| Date | Change |
|---|---|
| 2026-12-31 | Story 2.8 built: 40 shorter texts, the length check, the rule in the guides, the links to the terms. Status: review. |
| 2026-12-31 | Code review: four texts changed (`2026-12-31-760`), the terms link says it is a link, the list has 35 lines; rebased onto `origin/main` `2cdcda6a5`. |
| 2026-12-31 | LANDED on main (PR #459, `4898bfcb3..feb2a1d69`, run 52986682293 57/57). Status: done. Row `2-8a` minted for the 6 texts waiting for counsel. |
