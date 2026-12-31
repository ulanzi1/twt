# Story 2.8: who approved each text over 25 words

Read-only trace, 2026-12-31, at `6c196196e`, by three agents of the create-story session. **Nothing was run.** Line numbers drift: re-read the function or key they name.
The session re-read the rulings that decide the Panel group (`-508`, `-547`, `-584`, `-623`, `-683`, `-596`, `-422`), `-081` item 5 and the pins its proposed words touch; the other cells stand on the agents' reading.
Lines about the draft legal texts are shortened here, because this repository is public.

# Trace A — 36 `common` texts over 25 words: reader, provenance, pins, kind, law

Read-only trace at `6c196196e` (branch `records/epic-12-retrospective`), 2026-12-31. No test, build or gate was run. No wording is proposed.

**How to read it**
- **V** = verified by opening the cited file, commit or decision. **I** = inferred.
- Decision ids are short: `-584` = `2026-12-12-584`. Full ids are in the provenance notes.
- Path shorthands: `M/` = `apps/mobile/`, `T/` = `apps/mobile/tests/unit/`, `J/` = `apps/jobs/`. Catalogue lines are in `packages/i18n/locales/{en,hi}/common.json` (same line in both).
- Class: PANEL / PANEL-CONTENT / BIGDEV / AGENT/STORY / UNCLEAR.
- "PANEL (part)": the Panel ratified one sentence inside the text; the other sentences were not ratified. It counts as PANEL.
- Pins for every key: en/hi key parity (`packages/i18n/tests/parity.test.ts`) and the tone gate over the whole namespace (`scripts/microcopy/common.test.ts`, `microcopy.yaml` copy_globs). No gate pins text length. The microcopy tests pin no sentence of these 36.

**Counts:** PANEL 12 · PANEL-CONTENT 6 · BIGDEV 8 · AGENT/STORY 8 · UNCLEAR 2 = 36.

## Table

| # | Key (en words; line) | Reader and when seen | Class and source | Pins and siblings | Kind | LAW? |
|---|---|---|---|---|---|---|
| 1 | `auth.terminated_body` (28; L16) | `M/app/(auth)/terminated.tsx:75`. Removed member, sign-in refused, no ground sent. **Not reachable today** (flag off, note F1). V | **PANEL-CONTENT** `-097` cl.2, cl.8. Words: commit `b5d8783c5`, Story 10.19 | `T/terminated-surface.test.ts:123,148-150` (must match "verified your identity", "code was correct") | NONE | no |
| 2 | `auth.terminated_body_with_reason` (33; L17) | same `:74`, ground known. Not reachable today. V | **PANEL-CONTENT** `-097` cl.2 (the ground must be carried), cl.8. Words as #1 | `terminated-surface.test.ts:124,175`; **`:184` = #3 must equal this text + " " + the ban line, en and hi** | NONE | no |
| 3 | `auth.terminated_body_banned` (53; L18) | same `:74`, member banned for fraud. Not reachable today. V | **PANEL (part)** `-623` Q4 A: the ban line. Rest = #2. Whole text: BigDev "approve as composed" 2026-12-24 (roster Row 75 (c)) | `terminated-surface.test.ts:126,175,184` (ban line verbatim en + hi) | NONE | no |
| 4 | `auth.terminated_further_communication` (26; L20) | same `:90`, second paragraph, only if the server sends the element. Not reachable today. V | **PANEL-CONTENT** `-097` cl.2 ("Further communication") + cl.9 (§8.4 statutory rights). Words Story 10.19 | `terminated-surface.test.ts:104,128,157-158` (must name the helpline; must not say portal / download / sign in) | NONE | **yes** |
| 5 | `kyc_documents.consent_alternative` (27; L51) | `M/components/identity-documents/ConsentStep.tsx:25`. Consent screen before ID photos, while joining. Hidden in re-send mode (`:47`). V | **BIGDEV** `-532` O6 / item 13 ("Approve as drafted"); story 3-16 `:793`, equal en + hi | **Hash pin** `T/identity-documents-consent-pin.test.ts:48-56`: any change needs a new `IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION` (`packages/contracts/src/kyc/identity-documents.ts` and `packages/domain/src/kyc/identity-documents.ts`) in the same commit; people holding only the old version are asked again. Also `identity-documents-flow-render.test.ts:1183` | **SHARE** | **yes** |
| 6 | `nominees.relationship_other_warning` (32; L118) | `M/components/life-events/NomineeForm.tsx:285`. When "Other" is tapped as relationship (joining; Life Events). V | **AGENT/STORY** 6.20 AC12, commit `51e217ee3`. The RULE is the Panel's (`-237` cl.2, `-257`, `-261` C1 / N2); that the member must be told is not in it | `T/nominee-history-copy.test.ts:85` (resolves only). **Twin** `field_worker_app.json:210` `registration_nominees.relationship_other_warning` (same first sentence) | **IRREVERSIBLE** | no |
| 7 | `nominees.changes_stop_notice` (43; L119) | `NomineeForm.tsx:239`. Top of the nominee form, always (joining; Life Events). V | **AGENT/STORY** 6.20, reworded `23777561c` as "align" work under BigDev's option (a), exact words not quoted to them. Rules: `-234` V, W; `-237` | `nominee-history-copy.test.ts:86,170-175` (no "no longer" / "never" / "permanent"). Must agree with #8. Field-worker key of the same name (`:204`) has different words | IRREVERSIBLE (the lock) | no |
| 8 | `nominees.locked_body` (43; L121) | `M/app/(life-events)/nominees.tsx:452`; spoken with `locked_title` at `:184`. After a claim is filed for the member. V | **BIGDEV**: 6.20 review finding `:848`, option (a), the English quoted in full, "Resolved (BigDev 2026-09-24): option (a)". No decision-log id | `nominee-history-copy.test.ts:88,162-168` (must name the helpline; no "for now", "open again", "no longer", "never", "permanent") | NONE | no |
| 9 | `nominee_correction.submitted_body` (29; L133) | `M/app/(life-events)/nominee-correction.tsx:156`. After a correction request is sent. V | **AGENT/STORY** 6.20, `51e217ee3`. Order of approval is the Panel's (`-236` Z: "first District Admin then Pariwar Admin") | `nominee-history-copy.test.ts:100` (resolves only) | NONE | no |
| 10 | `lock_in.rationale` (38; L230) | `M/components/lock-in/LockInClockWidget.tsx:117`. Home card during lock-in, payers only. V | **PANEL** `-584` Q2 (a): last sentence as put; the note quoted the first two and said they stay "unchanged" | `T/joining-fee-home-card.test.ts:486-491` (whole English, last Hindi sentence). Sibling `lock_in.rationale_unpaid` | MONEY (mentions the fee; no charge is made here) | no |
| 11 | `identity_check.notice.how` (45; L300) | `M/components/identity-check/IdentityCheckNoticeCard.tsx:98` (waiting card) and by reason, `identity-check-notice-keys.ts:12-18`. Home, identity not confirmed. V | **PANEL** `-508` Q1 A + item 3; used again by `-584` Q2 (b) A and `-531` | **Verbatim en + hi** `T/identity-check-notice-copy.test.ts:44,79`; `identity-check-notice-card.test.ts:90-98,410,479`. Its last sentence must equal the tail of #14 (`copy.test.ts:145-150`) | NONE | no |
| 12 | `identity_check.notice.how_not_reached` (40; L301) | `identity-check-notice-keys.ts:14`. Home, staff could not reach the member. V | **PANEL** `-508` Q2 (ii) + item 3 | Verbatim en + hi `copy.test.ts:46,81,102` | NONE | no |
| 13 | `identity_check.notice.how_details` (61; L302) | `identity-check-notice-keys.ts:11`. Home, details did not match. V | **PANEL** `-508` Q2 (ii) + item 3 | Verbatim en + hi `copy.test.ts:48,83,99` | NONE | **maybe** |
| 14 | `identity_check.notice.how_resend` (68; L304) | `identity-check-notice-keys.ts:28`, `IdentityCheckNoticeCard.tsx` ResendCard. Home, photos unreadable. V | **PANEL** `-547` Q1 A, words approved as written, en + hi | Verbatim en + hi `copy.test.ts:54,88,110,145-150`; `card.test.ts:405` | NONE (the consent to share is its own screen, #5) | **maybe** |
| 15 | `lifeEvents.error_death_reported` (27; L340) | `M/lib/death-report-copy.ts:17`: address `address.tsx:69`, medical `medical.tsx:84,99`, workplace picker `:202` and question `:122`, designation. A save is refused after a death report. V | **BIGDEV** `-425` DL19 and "Hindi is fine"; story 6-38 `:512`, equal en + hi. The rule is the Panel's (`-424` Q2 (b) A) | Key only: `T/designation-step-render.test.ts:177,354`, `designation.test.ts:61`, `workplace-suggestion-question.test.ts:129,309`, `designation-life-events-render.test.ts:146`. Sibling `withdrawal.error_death_reported` (L368). Server messages say it again (`life-events/handlers.ts:194`, `medical.handlers.ts:145`) | NONE | no |
| 16 | `withdrawal.ack_body` (53; L344) | `M/app/(withdrawal)/index.tsx:130`. First screen of leaving, member who paid. V | **UNCLEAR, leans PANEL** (note P3). Words: `e11a1beb2`, Story 3.10 from the epic; no approval recorded | **#17 must equal this minus the ₹110 line**: en `T/withdrawal-unpaid-words.test.ts:65`, hi `T/ruled-copy-q2-resolves.test.ts:77-84` | **MONEY + IRREVERSIBLE** | **maybe** |
| 17 | `withdrawal.ack_body_unpaid` (44; L345) | same `:130`, member who never paid. V | **PANEL** `-584` Q2 (c1): "without the ₹110 sentence (its other sentences unchanged)" | as #16; `withdrawal-unpaid-words.test.ts:66-70` (no "₹110") | **IRREVERSIBLE** | maybe |
| 18 | `withdrawal.confirm_body` (27; L360) | same `:201`. Last screen before leaving, member who paid. V | **UNCLEAR, leans PANEL** (note P3). Words Story 3.10 | Render only: `withdrawal-unpaid-words.test.ts:80-107`. Sibling `confirm_body_unpaid` is pinned verbatim en + hi (`:67,70`) and is Panel text | **MONEY + IRREVERSIBLE** | **maybe** |
| 19 | `rtbf.ack_body` (54; L377) | **No reader.** No file in `apps/` or `packages/ui` uses it, and no commit in `apps/` ever did (`git log -S`). The erasure screens were never built. V | **AGENT/STORY** 3.12, `cea8dd06e` | none. Siblings `rtbf.entry_hint` (L375), `rtbf.done_body` (L385) carry the same untrue claim | **IRREVERSIBLE** | **yes** |
| 20 | `waSignup.box_hint` (42; L481) | `M/app/(signup)/whatsapp.tsx:288`. Under the WhatsApp tick box, while joining. V | **BIGDEV** `-375` SB5: "as BigDev wrote and reviewed them"; story 5-10 `:500`, equal en + hi | `T/wa-signup-copy-keys.test.ts:54` + bans "miss", "settings", "also get/receive/send"; `wa-signup-step-render.test.ts:221` | **SHARE** (agreeing to messages) | **yes** |
| 21 | `waSignup.popup_body` (31; L483) | same `:350`. Pop-up when Continue is pressed unticked. V | **BIGDEV** `-375` SB4, SB5; equal en + hi | `wa-signup-copy-keys.test.ts:61` + same bans; `step-render.test.ts:327`. Last sentence also in `waSignup.intro` | SHARE (same choice) | **yes** |
| 22 | `moderation.notice.suspended.body` (33; L532) | `J/src/scheduler/moderation-notify.ts:82`. **A sent notice** (push body and in-app), at suspension. V | **AGENT/STORY** 10.10, `65fb33b86`. §8.4a (`-097` cl.10) says suspension needs "Notice", not what it says | `J/tests/moderation-notify.test.ts:187-224` (reason filled in, bodies differ). Promise repeated in comments `member-moderation-appeals/handlers.ts:331`, `routes.ts:98` | NONE | no |
| 23 | `moderation.notice.terminated.body` (67; L534) | `moderation-notify.ts:86`. Notice at removal, **only when sign-in is blocked; not sent today** (F1). V | **PANEL-CONTENT** `-097` cl.2, cl.9; appeal route `-121` (§8.8) through 10.22 AC3 | `moderation-notify.test.ts:255-258` (must name the helpline; no "sign in as usual"), `:343`. **#25 = this + ban line** | NONE | **yes** |
| 24 | `moderation.notice.terminated.body_access_retained` (47; L535) | `moderation-notify.ts:133`. **The removal notice sent today.** V | **PANEL-CONTENT** `-097` cl.2 and cl.12; words 10.19 `6fa845f02`, 10.22 `dc5f8655c` | `moderation-notify.test.ts:267` (must say "sign in as usual"), `:343`. **#26 = this + ban line** | NONE | no |
| 25 | `moderation.notice.terminated.body_banned` (87; L536) | `moderation-notify.ts:143`. Ban notice, sign-in blocked; not sent today. V | **PANEL (part)** `-623` Q4 A: the ban line; rest = #23. BigDev "approve as composed" (Row 75 (c)) | `moderation-notify.test.ts:326-337` (ban line verbatim en, first sentence hi) | NONE | **yes** |
| 26 | `moderation.notice.terminated.body_banned_access_retained` (67; L537) | `moderation-notify.ts:144`. Ban notice while sign-in still works (today's variant). V | **PANEL (part)** `-623` Q4 A; rest = #24. BigDev as #25 | as #25 | NONE | no |
| 27 | `moderation.appeal.intro` (29; L539) | `M/app/(membership)/appeal.tsx:219`. Top of the review request form. V | **AGENT/STORY** 10.22, `dc5f8655c`. The rule is the Panel's (`-121` cl.3; §8.8: heard by a member "who did not take part") | none found | NONE | **maybe** |
| 28 | `moderation.appeal.outcome.allowed` (26; L547) | `moderation-notify.ts:103` (**sent notice**) and `appeal.tsx` "previous determination" box (key built from the outcome). V | **PANEL-CONTENT** `-121`, §8.8: the member "shall be given ... on determination, a reasoned outcome"; "an allowed appeal directs ... does not itself undo it" | none on the words. Sibling `outcome.upheld` | NONE | **maybe** |
| 29 | `moderation.appeal.externalRecourse` (28; L548) | `appeal.tsx:135,149,275`. Review form, after sending, and when one is open. V | **AGENT/STORY** 10.22 AC3. The Panel ratified the rule (§8.8 "External recourse is not barred"), not a duty to tell | none found. Same message, other words: `claim.json:122` `appeal.external_remedy` | NONE | **yes** |
| 30 | `memberStatus.detail.moderationSuspended` (39; L557) | `M/app/(membership)/index.tsx:87` through `packages/ui/src/member-status/presenter.ts:469`. Status page while suspended. V | **PANEL (part)** `-584` Q2 (d), line d3: the middle sentence. Rest 10.10 | **Middle sentence verbatim en + hi** `T/ruled-copy-q2-resolves.test.ts:44-48`; "cover" banned in the whole catalogue (same file). Admin has its own words (`apps/admin/src/modules/member-status/i18n-en.ts:74`) | NONE | no |
| 31 | `memberStatus.detail.moderationTerminated` (33; L558) | same `:87`, presenter `:468`. Status page after removal, while sign-in still works. V | **PANEL (part)** `-584` Q2 (d), line d4: the middle sentence | `ruled-copy-q2-resolves.test.ts:49-53`. #32 = this + ban line | NONE | no |
| 32 | `memberStatus.detail.moderationTerminatedBanned` (53; L559) | same `:87`, presenter `:467`. Status page after a ban. V | **PANEL (part)** `-623` Q4 A (ban line) + `-584` d4. BigDev as #25 | No test pins this sentence directly. Admin `i18n-en.ts:79` | NONE | no |
| 33 | `memberStatus.rule.rule.no_exemption` (42; L572) | **No member screen shows it.** `ruleExplanations` is read only by `apps/admin/src/modules/member-status/MemberStatusPanel.tsx:129-137`, which uses its own English. V | **AGENT/STORY** 10.26, `fe21dd6fa`. The rule is the Panel's (`2026-08-06-080`, R7(G)) | `packages/ui/tests/member-status/presenter.test.ts:277` (key name) | NONE | no |
| 34 | `announcementChannels.body_both` (31; L587) | `M/components/announcement-channels/useAnnouncementChannelsQuery.ts:70`. Home card once per device, and Settings. Nothing shows until a Pariwar's channels are on. V | **BIGDEV** `-417` FS8, "Hindi is fine, I reviewed it"; equal en + hi. That joining is a request is the Panel's (`-390` Q2 A) | `T/announcement-channels-copy-keys.test.ts:120-126`: **must end** "is your choice — every notice is always in this app." (hi: its own ending); bans must / required / miss / lose / Settings. #34–36 change together | NONE | no |
| 35 | `announcementChannels.body_whatsapp` (28; L588) | same `:71`, WhatsApp link only. V | **BIGDEV** `-417` FS8 | as #34 | NONE | no |
| 36 | `announcementChannels.body_telegram` (28; L589) | same `:72`, Telegram link only. V | **BIGDEV** `-417` FS8 | as #34 | NONE | no |

## Provenance notes

**P1 — `2026-08-10-097` (Trustee-ratified, Story 10.19).** cl.2: *"The notice carries Decision, Ground (a resolved label), Effective date and Further communication meanwhile."* cl.8: a removed member must be prevented from entering *"while still being able to see a dedicated termination notice and public trust content"*. cl.9 (§8.4): *"Any statutory rights of access, correction, portability or erasure shall be exercised through an identity-verified administrative process designated by the Trust."* cl.10 (§8.4a): the notice is *"self-contained"*. No sentence of the member texts was put to the Panel. The 10.19 note named the key and the defect only.

**P2 — `2026-12-24-623` Q4 A (Trustee-ratified).** *"The member reads: '…ended on the grounds of financial fraud (…)' and 'The Trust has decided you cannot join the Trust again. Only the Trust can lift this. Please call the helpline.'"* The entry says: *"The ENGLISH words are ratified. The Hindi … was approved word for word by BigDev … ⛔ by the Panel."* The line stands in four keys (#3, 25, 26, 32).

**P3 — `2026-12-12-584` (Trustee-ratified, Story 3.14), relayed as "Q2 (a) suggestion ok, (b) A, (c) suggestion is ok, (d) suggestion is fine".**
- (a) *"Once the lock-in has ended and the Trust has confirmed who you are, your family can receive your colleagues' support."* The note quotes the first two sentences and says *"The rest of the explanation is unchanged"*.
- (c1) *"the explanation without the ₹110 sentence (its other sentences unchanged) … Members who paid: unchanged."* The note's "Today" column quotes only *"Your ₹110 Vyawastha Shulk will not be refunded."* and *"…the ₹110 is forfeited…"*. So #17 is ruled by reference. For #16 and #18 the Panel accepted "unchanged" without the whole text being shown: a reader could call that approval or not, hence UNCLEAR. In practice #16 cannot change (beyond its ₹110 line) without changing #17, which is ruled. BigDev should decide whether #16 and #18 go in the Panel note; the safe course is to include them.
- (d3), (d4): the middle sentences of #30 and #31.
- Later entries checked: `-586` narrows (c2) only; `-620` narrows (d1) only; `-650` adds to item 3. None touches these texts.

**P4 — `2026-11-26-508` (Trustee-ratified, Story 3.13a).** Item 3, *"The words — as written"*, all nine rows, en + hi. The entry marks this "by reading": the Panel chose the options and gave no change; it did not say "words approved". The full texts of #11–13 are in the note (checked by script, en + hi).

**P5 — `2026-12-02-547` Q1 A (Trustee-ratified, Story 3.16a).** *"Approve the words as written"*; the whole #14 is quoted in the entry, en + hi.

**P6 — `2026-08-15-121` (Trustee-ratified, §8.8).** Clause 21: *"The words are the author's; the rules they state are the Panel's"* (said of §8.8 itself). The app texts #23, 24, 27–29 were written in `dc5f8655c` and no one is recorded as approving them.

**P7 — author-commit.** `-532` (O6), `-425` (DL19), `-375` (SB4, SB5), `-417` (FS8; `-418` and `-419` amend it but not these words). The catalogue comment at L585 says any later change to an announcementChannels word re-opens BigDev's Hindi review (go-live Row 44 (c)). Row 38 (a) does the same work for the waSignup words. L369 says "go-live row needed" for the death-reported lines.

**Superseding decisions.** For every id above I searched the later part of the log for "supersedes / amends / narrows" with that id. Nothing found replaces any of these words. A decision that changes a rule without citing the id would not be found this way.

## Law notes

| Key | Answer | Source |
|---|---|---|
| #4, 23, 25 | yes | Data-rights route after removal: `-097` cl.9 (§8.4 statutory rights, DPDPA row of §8.4a); the off-portal route `-127` cl.6 |
| #5 | yes | *"The consent text is also counsel's before go-live"* (`-532` item 13; story 3-16 `:780`; roster Row 61 (b), open) |
| #19 | yes | *"Statutory copy ⇒ counsel + the Story-2.4 amendment workflow + a non-author tone review"* (`.decision-log.md:24595`) |
| #20, 21 | yes | Roster Row 38 (b): counsel's view on "the box and the reminder", DPDPA §5 notice and §6(4) ease of withdrawal. #20 is the line that says how to stop |
| #29 | yes | Deed Clause 26, R10(E); consumer law (CPA 2019) by analogy only. `docs/appeal-procedural-fairness/moderation-appeal.md` item 4: *"Counsel confirms the exact wording"* |
| #13 | maybe | `-508` item 2: open question on the correction duty, DPDP Act s.12(2), counsel not asked |
| #14 | maybe | Aadhaar masking rule; `-531` Q4 leaves Aadhaar Act s.8A(4)(b) with counsel. No source says this line itself is a legal notice |
| #16, 17, 18 | maybe | The refund line is on the legal repository's list for counsel; the retained-history and rejoin lines touch erasure |
| #27, 28 | maybe | `moderation-appeal.md` items 1–2: counsel to confirm the review design meets natural justice; no question on these words |

## Findings

**F1 — four sign-in texts and two notices are not in use today.** `termination_access_block` is off by default and its switch-on is the Panel's own act (`-127` cl.6, authorised, not done). Until then `resolveSessionDenial` returns before the ban or removal is read (`termination-block-seam.ts:223`), so #1–4 never appear and #23, #25 are never sent. After the switch the reverse holds: #24, #26 stop, and a removed member can no longer reach #31, #32. I read the code default and the log; I did not read any live flag table.

**F2 — dead texts.** #19 (no screen) and #33 (no member screen).

**F3 — words that are not true, or not always.**
1. #19: *"stays on record as 'an anonymous member'"*. Recorded as false since 2026-08-30 (`.decision-log.md:24595`; `deferred-work.md:14467`): an erased member is left out of the list. Still not corrected.
2. #16, 17, 18: history *"is anonymised later"*. `anonymizeMember` has two callers, the member's erasure request (`apps/api/src/modules/rtbf/handlers.ts:158`) and the staff route (`member-data-rights/handlers.ts:1260`). No job does it. It happens only if someone asks, and the app has no erasure screen.
3. #16, 17, 18: 12 months. After 12 months sign-up is still refused, `auth.member_already_exists` (`signup.handlers.ts:157-173`; `deferred-work.md:11568` W2). The sentence is literally true but suggests a return that is not built. "Same identity" today means the same mobile number in the same Pariwar.
4. #1–3: *"your code was correct"*. The same screen is also opened by a background token refresh (`M/app/_layout.tsx:173-182`), where no code was typed. Only once the switch is on.
5. #6: *"cannot be corrected later"*. True only after a claim is filed. Before that a member may change any nominee (`-234` V, X; #7 says so on the same form).
6. #10: the fee *"is held"* does not match how the draft terms (private repository) describe the fee. The Panel saw this sentence and left it.
7. #28: §8.8 promises a *"reasoned outcome"*; the message gives the outcome and no reasons (by design, comment at `moderation-notify.ts:94-96`).
8. #35, #34: "also posted on WhatsApp" is true only while an admin posts by hand (Row 44 notes).

**F4 — a requirement the text may not meet.** `-097` cl.2 lists "Effective date". The removal notices #23–26 carry no date. The sign-in screen does (`auth.terminated_effective`).

**F5 — a language fault.** #20 English: *"will open with pre-composed short message"* (article missing), as BigDev wrote it.

**F6 — the terms.** By a word search only, the draft terms (private repository) say nothing yet about leaving by choice, its 12 months, or what happens to the history.

## Groups that must change together

- #2 → #3 (test equality). #23 → #25, #24 → #26, #31 → #32 (same text + ban line; not pinned by a test, but written that way and approved "as composed").
- The ban line: #3, 25, 26, 32, plus literals in `terminated-surface.test.ts` and `moderation-notify.test.ts`.
- #16 ↔ #17 (test equality, both languages).
- #11 ↔ #14 (last sentence, byte for byte); #11 is also the second line of the waiting card (`-584` Q2 (b) A).
- #34, 35, 36 (one ending, both languages).
- #6 ↔ `field_worker_app.json:210`.
- #5 → consent version in contracts and domain, and the hash.
- #7 ↔ #8 (must agree).

## Not checked

Live flag state and live data; whether other catalogues say the same things in different words (only identical English sentences of 45+ characters were compared by script); `docs/legal/privacy-policy.md`.

---

# Trace B: who approved the words (40 texts), read-only, 2026-12-31, branch records/epic-12-retrospective

Legend. Class: PANEL / PANEL-CONTENT / BIGDEV / AGENT. Decision ids are short: `-698` = `2026-12-28-698`; full id at first use in the "Ids" list below.
V = opened and read; I = inferred. Unless marked I, readers, decisions and pins were opened. `t` = apps/mobile/tests/unit. No test was run.
IA = _bmad-output/implementation-artifacts.

**Two facts that touch many rows**
1. `2026-12-16-596` item 3 (Q3 B, Trustee-ratified): families read *"Request for support" / "सहायता का अनुरोध"*, not *"claim" / "दावा"*. Item 4 amends `-536`'s two sentences by name (that word only). The swap in the other family strings is the session's reading, not a ruling. NOT BUILT: row `6-44` backlog; roster Row 69 open, leg (a) = counsel reviews the swap, leg (b) = BigDev reads the Hindi. Marked **[W]** below. The two lapse lines were ratified AFTER it (`-656`, 26 Dec) still saying "claim".
2. `packages/i18n/tests/helpline-refusal-copy.test.ts` and `statement-refusal-copy.test.ts` read the ratified words out of `.decision-log.md` itself. New words need a new entry AND the test pointed at it.

## claim (20)

| Key | Reader and moment | Class and source | Pins / siblings | Kind | LAW |
|---|---|---|---|---|---|
| entry.question_no_name **[W]** | apps/mobile/app/(claim)/index.tsx:35. First claim screen, member's name unavailable | **BIGDEV** `2026-10-27-410` (en + hi in its table; "no Panel question"). Sentences 2-3 come from Story 6.2 / epics.md:3141 | t/claim-member-name.test.ts:110,112 verbatim en + hi. Sibling `entry.question` shares sentences 2-3 | NONE | no |
| nominee.bank.note_help | (claim)/nominee-review.tsx:354. `accessibilityHint` ONLY: spoken by a screen reader on the optional note box, never visible | **AGENT** c7cc195fc, Story 6.18 AC7. `-226` cl.2 permits the note, not these words | t/nominee-name-copy-resolves.test.ts:36 (resolves, hi differs from en) | NONE | no |
| nominee.bank.correction_needed_staff **[W]** | (claim)/nominee-review.tsx:504. Claim sent back for bank correction, family must act. The sibling `correction_needed` is never reached for a returned claim (IA/6-19b:261) | **AGENT** e7712c24c, 2d9f5bdfb, Story 6.18. `-227` cl.2 rules the process (District Admin contacts, corrects, re-submits), not that the family is told so | nominee-name-copy-resolves.test.ts:38. Siblings `correction_needed`, `being_checked` (en of `being_checked` IS Panel, `-258` detail 3) | NONE | no |
| ack.body | (claim)/acknowledgement.tsx:45. Right after the claim is filed | **AGENT** 420ab857f, Story 6.2 task text; source UX spec :1561 | none found (comment at acknowledgement.tsx:3) | NONE | no |
| readback.identity.script **[W]** | STAFF SPEAK IT. apps/admin helpline-claims/i18n-en.ts:432, HelplineClaimPage.tsx:262, ReadBackCard.tsx:66,69. Operator reads to caller before filing | **AGENT** 19051cabb, Story 6.3 | no wording pin found. Sibling `readback.nominee.script` | NONE | no |
| appeal.refused_not_member **[W]** | Mobile AppealStatusCard.tsx:50 (on (claim)/shepherd.tsx:77), refused family opens its claim. STAFF also read it: RefusalLines.tsx:25, after a right code | **PANEL** `2026-11-21-473` Q3 B: *"the person was not a member of the Trust when they died"* (from `-424` Q3 B). Rest of the English and the Hindi: BigDev `-474` item 4. The whole line was put before the Panel in the 6.41 note as the line the claimant hears; `-698` Q1 D took that option | t/panel-473-family-copy-resolves.test.ts:17,22 verbatim; :56 no digit or "fee". helpline-refusal-copy.test.ts:45: `appeal.reason_not_member` must equal its first sentence, so CHANGE BOTH. Second sentence shared with `appeal.eligible` | NONE | maybe: Row 69 (a) |
| appeal.refused_within_wait **[W]** | Same two readers (RefusalLines.tsx:26) | **PANEL** `2026-12-01-536` item 1 Q1 B, whole sentence: *"the person had not yet completed the waiting period after joining when they died"*, deliberately without the number of days. AMENDED by `-596` item 4 (claim to request), not built | t/joining-wait-family-copy-resolves.test.ts:22,23 verbatim, :48 no digit, :56 must end with `appeal.eligible`'s second sentence. `appeal.reason_within_wait` = first sentence | NONE | maybe: Row 69 (a) |
| appeal.refused_lapsed **[W]** | Same (RefusalLines.tsx:27). Death more than 90 days after the lapse | **PANEL** `2026-12-26-656` item 13 (W1 B), "Line 1", en + hi in the entry's table | t/appeal-status-section-render.test.ts:146,150 verbatim. `appeal.reason_lapsed` = first sentence of BOTH lapse lines | NONE | maybe: Row 69 (a) |
| appeal.refused_lapsed_within_90 **[W]** | Same (RefusalLines.tsx:28). Death within 90 days of the lapse | **PANEL** `-656` item 13, "Line 2": *"or if something they could not control stopped them from paying"* | same test :147,151. Shares `appeal.reason_lapsed` | NONE | maybe: Row 69 (a) |
| appeal.external_remedy | AppealStatusCard.tsx:95, after a final no, under `appeal.upheld_final`. STAFF also read it: RefusalLines.tsx:47 | **PANEL (must be shown; words not ruled)** `-656` item 14: *"the line about seeking help outside, which the app already shows after a final no, is shown below it."* Words: agent, 0ddf52270, Story 6.16 AC7 | t/appeal-status-section-render.test.ts:249 and admin helpline-caller-code.test.tsx:112,302 (through `t()`, no literal) | NONE | **yes**: 6.16 D-G / AC7 (CPA-2019 external-remedy disclosure, counsel must cover before go-live); Row 9 (forum) open |
| contact.help **[W]** | (claim)/contact.tsx:252. Filer enters nominees' addresses, above the agreement tick | **AGENT** a779bfaf4, Story 6.19a. Left unchanged by 6.37d WS2 (IA/6-37d:476,484) | no wording pin found. Beside `contact.agreement` (versioned, byte-identical registry), which must NOT change with it | SHARE | **yes (open)**: counsel, Rows 18 and 19; `-367` item 19 records the DPDPA s.5 notice gap as a risk |
| correction_sms.reminder **[W]** | SMS, and the WhatsApp body. apps/jobs claim-correction-sms-templates.ts:59,66; claim-contact-wa-templates.ts:25. Bank details sent back, reminder schedule | **PANEL-CONTENT** `-229` (reminders sent and recorded), `-230` cl.1, narrowed by `-258`. Words agent, Story 6.19b; Hindi accepted by BigDev 2026-10-01 (Row 20 closed) | DLT templates 1-2: registeredText :62,69; sheet docs/launch-gate-inventory/dlt-template-requests-6-19.md:149-150,207-208; tests claim-correction-sms-templates.test.ts:142, claim-contact-ladder-whatsapp.test.ts:229,235; Meta body wa-templates.ts:35-36 | NONE | no (sending is gated by Rows 18, 19) |
| correction_sms.closure_notice **[W]** | SMS. claim-correction-sms-templates.ts:75,82. Claim closed after day 90 with no response | **PANEL-CONTENT** `2026-10-01-274` item 5: letter *"saying the claim was closed and how to file again through the helpline or the District Admin"* (ruled for the LETTER); `-231` A: the closure is not appealable; `-260` G3 leaves this notice standing. Words agent, 6.19b; Hindi accepted by BigDev 2026-10-01 | DLT templates 3-4: registeredText :78,85; sheet :151-152,209-210; claim-correction-sms-templates.test.ts:145 | IRREVERSIBLE | no |
| certificate_sms.reminder **[W]** | SMS, and WhatsApp. claim-correction-sms-templates.ts:92,99; wa-templates.ts:26. Certificate rejected or never sent | **PANEL-CONTENT** `2026-09-27-259` items 1, 3, 4. `-275` says the wording is Story 6.19d's; `-276` CR7 author-commit (one wording, no reason) | DLT templates 5-6: registeredText :95,102; sheet :153-154,223-224; claim-certificate-reminders-live.test.ts:355; claim-contact-ladder-whatsapp.test.ts:231,237; Meta body :39-40. Hindi not reviewed (Row 21 open) | NONE | no |
| refile.body **[W]** | (claim)/refile-helpline.tsx:32 via lib/refile-helpline-copy.ts:13. Family files again after a closure for silence | **AGENT** cece3fec4, Story 6.19c; Hindi accepted by BigDev 2026-10-01. `-254` (Panel) rules only the route: a new claim needs a person's confirmation | t/refile-copy-resolves.test.ts:46-48 (must say helpline, no "appeal", no date) | IRREVERSIBLE (the closure) | no |
| cannot_file.body **[W]** | (claim)/cannot-file.tsx:28 via lib/cannot-file-copy.ts:11. Claim refused at the door | **PANEL** for the reason: `2026-10-31-424` Q3 B, one reason for every case, *"the person was not a member of the Trust when they died"*. Frame, second sentence, Hindi: BigDev `-425` DL10 | t/cannot-file-copy-resolves.test.ts:33,35 (no specific reason, no "appeal"). Same reason clause as `refused_not_member` | NONE | no |
| suspicion_staff_email.body | STAFF ONLY, EMAIL to each Pariwar Admin. apps/jobs suspicion-staff-email-templates.ts:27,39. Refusal on suspicion | **PANEL-CONTENT** `2026-09-28-262` FQ3 A: email saying *"a claim was refused on suspicion of a nominee change — open the list"*, *"no names and no note"*; exact wording left open. Words BigDev `-299`. Row 25 Hindi review open | apps/jobs/tests/staff-email-client.test.ts:372-378 (partly literal). Subject key is a sibling | NONE | no |
| peer_request_questions.closing_note | Mobile PeerQuestionnaire.tsx:529 (:402 spoken), neighbour's last page before Submit. STAFF also see it: HelplinePeerRequests.tsx:487 | **PANEL** `2026-10-10-304` Q6 A: *"and the closing note before Submit, as put"* (note 6-27-the-neighbours-questions:61, word for word). LOCKED by `2026-10-30-422` Q2 (a) A: *"a clearer wording or a typo fix ... waits for a Panel decision"*. `-328` leaves it unchanged. Hindi agent, not reviewed (Row 28) | packages/domain/tests/questionnaires/questionnaires.test.ts:409 verbatim en. Lock in questionnaires/validator.ts:201: new words mean a reviewed new code version | SHARE | maybe: Row 27 (counsel's basis for the request) |
| inspector_questions.closing_note | STAFF READ IT TO THE FAMILY. apps/admin ground-inspection/QuestionnairePanel.tsx:509-510 (en, then hi). End of the visit | **AGENT** 51c3029f9; the 6.32 story gave only a "-style" draft (IA/6-32:263). `-413` IQ9 (BigDev) approved the key set, not this sentence. Substance rests on `-304` Q3 A / Q4 A (*context only, never a warning or flag*). `-422` locks "the Panel's own" closing note; this one was never put, but the validator lock applies in code (I) | ground-inspection-questionnaire.test.ts:81 (key only) | NONE | maybe: Row 42 (a) (family's health answers) |
| appeal_helpline.short_line | STAFF READ IT to any caller. RefusalLines.tsx:51, before a code | **PANEL** `2026-12-28-698` item 1, en + hi word for word. Already says "request for support" | helpline-refusal-copy.test.ts:21 reads it from the log entry, letter for letter | NONE | no |


## known_people (1)

| Key | Reader and moment | Class and source | Pins | Kind | LAW |
|---|---|---|---|---|---|
| intro | apps/mobile/app/(life-events)/known-people.tsx:150. Member opens "people who know me" | **BIGDEV** `2026-10-24-402` item 1 (en in full; removes the order of asking on purpose) | packages/i18n/tests/known-people-copy.test.ts:108,111 verbatim en + hi | SHARE | maybe: `-402` "Cost": whether the purpose line is adequate is counsel's question, Row 31 (j) |

## members (3), public /members page

| Key | Reader and moment | Class and source | Pins | Kind | LAW |
|---|---|---|---|---|---|
| not_published_body | apps/public/src/pages/members.astro:94,245. Visitor, directory has nobody published | **AGENT** 14625269e, Story 11a.2. No log or story hit for the wording | apps/public/tests/members-copy.test.ts:30,109,120 (exists, differs from the other states) | NONE | no |
| invalid_request_body | members.astro:109. Bad page number in the address | **AGENT** 1bc46e01d, Story 11a.2 review | members-copy.test.ts:45-74 (`{max}` filled, no stray brace); members-render.test.ts:50,251 use a shorter stand-in | NONE | no |
| unavailable_body | members.astro:96,227. API down | **AGENT** 0cb2766b2, Story 11a.3 review | members-copy.test.ts:32,110 | NONE | no |

## memorial (9). Server switch MEMORIAL_AUTHORSHIP_ENABLED is off by default; Row 41 open

| Key | Reader and moment | Class and source | Pins | Kind | LAW |
|---|---|---|---|---|---|
| family.where_shown | (memorial)/family.tsx:182. Nominee lists the family | **PANEL-CONTENT** `2026-10-23-391` item 2: *"the family is told exactly where it will appear"*; `2026-10-31-428` item 1 rider adds members in the app. Words BigDev (Q-copy-2 row 2.3, 2026-10-31; en changed 2026-11-01, DN2) | t/memorial-screens-render.test.ts:3696 (through `t()`) | SHARE | maybe: `-428` leaves the list to counsel |
| family.children_guardian | family.tsx:181, same screen | **BIGDEV** Q-copy-2 row 2.4A, *"all copy approved"* 2026-10-31. Mirrors the declaration ruled in `2026-10-31-426` AQ1 A: *"I am their parent or lawful guardian, or I have their parent's or guardian's agreement"*; `-426` leaves exact wording and screens to the author. Shorter words must not narrow or widen who may declare | same test :3695 | SHARE | **yes (open)**: DPDPA s.9, `-426` consequence 4 |
| family.in_photo_hint | family.tsx:185, only when a photo is being sent | **BIGDEV** Q-copy-2 row 2.24. Truth rests on `-426` item 4 ((b)1: ticks not shown) | no direct pin found | SHARE | no |
| handover.send_failed | HandoverCodePanel.tsx:84 (:61 spoken). Nominee's code SMS failed | **AGENT** b3656233a, Story 11b.4; Hindi accepted by BigDev 2026-10-25 (tone-review checklist) | memorial-screens-render.test.ts:798,3370,3462,3501 (through `t()`). Spoken joined to `handover.resend_note` | NONE | no |
| handover.no_nominee | HandoverCodePanel.tsx:80 (:59 spoken). No nominee phone to send to | **AGENT**, same | :537,806 | NONE | no |
| send.nominee_unresolved | memorial-copy.ts:30, on Send refused `memorial.nominee_unresolved` | **AGENT**, same. Near-copy of `handover.no_nominee`: change together | none found. API message handlers.ts:624 repeats the first clause | NONE | no |
| outcome.approved_with_omissions | (memorial)/outcome.tsx:159. Nominee reads the Trust's answer | **PANEL-CONTENT** `-391` item 4: family is *"told in the app what was left out"* and why; `2026-10-27-411` PC1 B: no mark on the page. Words BigDev `-412` item 6 | memorial-screens-render.test.ts:644-650: en must match /nothing marks where it was/, hi /कोई निशान नहीं/; no "like this" | NONE | no |
| outcome.taken_down | outcome.tsx:162. After a helpline take-down | **BIGDEV** `-412` item 6. "May write again" rests on `-411` PC2 A | :618,628-632: must say nominee and "write again"; never "removed by the Trust", "deleted", "immediate" | NONE | no |
| outcome.earlier_approval_stands | outcome.tsx:127,165. Newest version withdrawn or refused, older one stands | **BIGDEV** `2026-10-24-400` item 2 (told so), wording edited in `2026-10-25-405` | scripts/microcopy/memorial.test.ts:171,186-191 (en "new version" + "helpline"; hi नया संस्करण, हेल्पलाइन); render test :2021 hi must contain स्वीकृत. Sibling `..._helpline_only` shares sentence 1 | NONE | no |

## nominee-console (4)

| Key | Reader and moment | Class and source | Pins | Kind | LAW |
|---|---|---|---|---|---|
| takeover.body | NomineeConsole.tsx:172. Nominee inactive for N days, drive not closed | **AGENT** 3ffd8c0fa, Story 9.1. `2026-12-26-652` dated line 2 (BigDev) hides it after the close, "no new wording" | none found | NONE | no |
| upload.fallback.body | BankStatementUpload.tsx:473. Statement stored but not readable | **AGENT** 68225d44e, Story 9.3 (epics: 24-48h). Quoted to the Panel as a fact in the 7-17 note; `-692` rules who reads it, not this line | none found | NONE | no |
| upload.refused.body | BankStatementUpload.tsx:313. Photo or scan refused | **PANEL** `2026-12-27-683` Q1 A, en + hi word for word: *"We cannot check a photo or a scanned page..."* | packages/i18n/tests/statement-refusal-copy.test.ts:31 reads the log; t/bank-statement-upload-render.test.ts:115. One block with `.title` and `.paper` | NONE | no |
| upload.password.kept | BankStatementUpload.tsx:346. Locked statement, password screen | **PANEL** `-683` Q2 A, en + hi word for word. It carries the consent: *"The family agrees by typing it, not by a separate act."* | same test :32. One block with `.title`, `.ask`, `.never`, `.wrong` | SHARE | maybe: `-692` says the family is told staff see the password in counsel's Claim Terms |

## sahyog-drive (2), sahyog-vivran (1), public pages

| Key | Reader and moment | Class and source | Pins | Kind | LAW |
|---|---|---|---|---|---|
| sahyog-drive:page.intro | apps/public/src/pages/sahyog.astro:116. Top of the drive list | **AGENT** 70dc4a953, Story 11b.14. That commit's title says "the Panel's own words", but its body says this line was rewritten by the session because the old one had gone false | apps/public/tests/sahyog-copy.test.ts:34 (exists); sahyog-stage-vocabulary.test.ts:117 (no payout words); `$comment`: no stage name here | NONE | no |
| sahyog-drive:consent.note | sahyog.astro:917. Under the list when it has drives | **AGENT** 4598ad704, Story 11b.1. **FALSE TODAY**: `2026-08-28-160` cl.6 [Trustee-ratified] *"NO FAMILY VETO OVER THE MEMBER'S OWN NAME"* | sahyog-copy.test.ts:79 (exists) | SHARE | maybe: `-160` is the DPDPA basis for the name |
| sahyog-vivran:collecting.body | sahyog-vivran/[driveToken].astro:206,674. Page of a live drive | **BIGDEV** D3, 2026-09-05, exact wording in IA/11b-12:679-685 (story-level; no decision-log id found). A review reverted a one-word drift from it | sahyog-vivran-copy.test.ts:392 (no estimate, no "so far", no %); sahyog-stage-vocabulary.test.ts:73,101 (exempted for संग्रह) | NONE | no |

## Counts
PANEL 10 · PANEL-CONTENT 6 · BIGDEV 7 · AGENT 17 · UNCLEAR 0 = 40. No text is about MONEY. No dead key.

## Ids
-160 2026-08-28 · -226 2026-09-19 · -227, -229, -230, -231 2026-09-20 · -254, -258, -259, -260 2026-09-27 · -262 2026-09-28 · -274 2026-10-01 · -275, -276 2026-10-03 · -299 2026-10-09 · -304 2026-10-10 · -328 2026-10-13 · -367 2026-10-20 · -391 2026-10-23 · -400, -402 2026-10-24 · -405 2026-10-25 · -410, -411, -412 2026-10-27 · -413 2026-10-28 · -422 2026-10-30 · -424, -425, -426, -428 2026-10-31 · -473, -474 2026-11-21 · -536 2026-12-01 · -596 2026-12-16 · -652, -656 2026-12-26 · -683 2026-12-27 · -692, -698 2026-12-28

## Possibly untrue, not proven
- ack.body: "nothing more you need to do" beside `certificate.missing_body` ("Please upload it") on a claim filed without a certificate; "2-3 weeks" beside `-596`'s "never a date" (ruled for the status line only); "field worker" is now Epic 13's recruiter role while an inspector makes the visit (I).
- takeover.body: shown from an inactivity count alone (apps/api nominee-console/handlers.ts:148); the pool enters a staff review list, but nothing checks that anyone is working on it (I).
- family.in_photo_hint opens "If you added a photo" but is rendered only when there is one.
- contact.help names text and post; the claimant may also get WhatsApp and calls (IA/6-37d:484).

---

# Trace C — who approved the long texts (contribution, nominee_link, pool-onboarding, field_worker, field_worker_app, helpdesk) + texts outside the catalogs

Read-only trace, 2026-12-31, branch `records/epic-12-retrospective`. `[O]` = I opened the source; `[I]` = inferred. `-NNN` = suffix of a `.decision-log.md` id.
Paths: `M/` = apps/mobile, `log` = .decision-log.md, `IA/` = _bmad-output/implementation-artifacts, `PA/` = _bmad-output/planning-artifacts.
Every `contribution` / `pool-onboarding` text is also scanned by `microcopy.yaml` tone rules (`pnpm microcopy:check`); every key by i18n en/hi parity. Those are rule checks, not pins of the words.

## Part 1

Counts (29): PANEL 0 · PANEL-CONTENT 3 · BIGDEV 12 · AGENT/STORY 14 · UNCLEAR 0.
No sentence among the 29 was found quoted as ratified by the Panel.

### contribution

| Key | 1. Reader + screen | 2. Provenance of the words | 3. Pins / siblings | 4. Kind · LAW? |
|---|---|---|---|---|
| amount_mismatch.body | Member. `M/components/self-verify/SelfVerifySurface.tsx:71`, inside the My Pool card (`ActiveContributionCard.tsx:311,334`): payment amount did not match [O] | **AGENT/STORY** — Story 7.7 (IA/7-7…:71), commit 3d15f5139; basis UX-DR55 / FR-36 [O] | No test holds the words. Siblings `.title`; parallel to `amount_mismatch_over.body`, `wrong_pool.body` | NONE (about a payment already made) · no |
| amount_mismatch_over.body | Member. Same surface `:70`: paid more than the fixed amount [O] | **BIGDEV** — Story 9.11 (scope "LOCKED by BigDev"); BigDev edited the Hindi in `bb77a53c2` and accepted it, docs/tone-review-checklist.md:232 (2026-08-31). No decision id. English is the story's [O] | Key + `{amount}` pinned, not the words: M/tests/unit/self-verify-surface-render.test.ts:88-97 [O] | NONE (it promises help to recover money) · no |
| close_of_cycle.holiday_aware.body | **NOBODY — unused.** No renderer in apps/ or packages/; Story 8.9 AC5 calls it a "seam" [O] | **AGENT/STORY** — Story 8.9, 6bc130b38 [O] | scripts/microcopy/contribution.test.ts:193-223 uses the KEY with planted text, not these words. Twin `body_a11y` | NONE · no |
| close_of_cycle.holiday_aware.body_a11y | **Unused** (as above) [O] | **AGENT/STORY** — same [O] | Twin of `.body`: change together | NONE · no |
| no_statement_entry.body | Member. SelfVerifySurface.tsx:73. **Not reachable today** [I]: the matcher never writes this reason (apps/jobs/src/matcher/matcher-worker.ts:49,552 [O]) and the staff list derives it without an event (packages/domain/src/reconciliation/reconciliation-review-read.ts:26 [O]) | **AGENT/STORY** — Story 9.7, 89f67464e [O] | No words pinned. Quotes the button `selfVerify.upload_photo_cta` ("Send a screenshot of your payment"): keep equal | NONE · no |
| out_of_band.helpline.acknowledge.script | **STAFF ONLY, spoken to a member; and unrendered** — no code reads `out_of_band.*`; the policy says the console is Epic 10's [O] | **BIGDEV** — docs/policies/out-of-band-contributions.md ("Author-committed 2026-07-24 by BigDev"), text by Story 8.10; BigDev's tone pass `bb77a53c2` covered `out_of_band.*`. No decision id. A non-author review is still owed (policy header) [O] | scripts/microcopy/out-of-band.test.ts:181-193: ≥6 `out_of_band.helpline.*` keys must exist and pass the blame rule. Policy §5 names the keys; policy §7: change by a story that NAMES the document | NONE · no |
| out_of_band.helpline.boundary.instruction | **STAFF ONLY, never spoken; unrendered** [O] | **BIGDEV** — same [O] | Same; policy §4(b) and §5.4 rest on this key | NONE · no |
| out_of_band.helpline.clarify.script | **STAFF ONLY, spoken; unrendered** [O] | **BIGDEV** — same; cites Niyamavali R7 [O] | Same | MONEY (contribution still expected) · no |
| personal_event.intro | Member. M/components/member-status/PersonalEventAssertion.tsx:144; Membership screen and Yogdaan Bahi: opening the personal-event form [O] | **AGENT/STORY** — Story 10.26 AC7, fe21dd6fa [O] | No words pinned (M/tests/unit/missed-cycle-section.test.ts:223-232 pins the namespace only) | NONE · no |
| personal_event.before_you_record | Member. Same file `:157`: before pressing Record [O] | **BIGDEV** — BigDev edited both languages in `bb77a53c2`, accepted (checklist:232). That it is told BEFORE recording is Story 10.26 AC7, not the Panel; the RULE is the Panel's (R7(G), 2026-08-06-080) [O] | No words pinned. `recorded_body` refers back to it ("As noted before you recorded it") | IRREVERSIBLE (a member cannot un-assert, 2026-08-06-081 item 5; the text does not say so) · no |
| personal_event.recorded_body | Member. Same file `:101`: after recording [O] | **AGENT/STORY** — Story 10.26 [O] | Depends on `before_you_record` | NONE · no |
| selfVerify.uploaded.body | Member. SelfVerifySurface.tsx:214: screenshot sent, awaiting staff [O] | **AGENT/STORY** — Story 9.7 [O] | Title pinned by key only (:71). A screen reader hears `selfVerify.uploaded_a11y`, which leaves out "nothing more to do" | NONE · no |
| suspension_disclosure.a11y | Member, **screen reader only**. M/components/active-contribution/SuspensionDisclosure.tsx, shown on the pay screen (`pay.tsx:412,449`): suspended member about to pay [O] | **BIGDEV** — the sentence is D4-a of IA/moderation-model-decision-brief.md:299-318, adopted in PA/sprint-change-proposal-2026-08-04.md ("Approved 2026-08-04 by BigDev"), Story 10.16 AC1. No decision id; tone review submitted, not signed off [O] | It is `title` + `what_it_does` + `what_it_does_not_buy` joined: change together. Key names pinned in packages/ui/tests/contribution-disclosure/presenter.test.ts | MONEY · no (rulebook: Niyamavali §8 "Withdrawn during suspension") |
| suspension_disclosure.lock_in.a11y | Member, screen reader only; same component. **Dark**: needs flag `restoration_discipline_imposition`, default off (packages/domain/src/feature-flags/registry.ts:214) [O] | **PANEL-CONTENT** — Trustee-ratified **2026-08-07-088 item 7**: the sentence is untrue for some members and a fix is owed; "the disclosure's trigger must NOT be narrowed"; "a copy change requires a Story 2.2 tone sign-off … assigned by the Panel, not absorbed by the implementer". Words: Story 10.16 [O] | **Words pinned**: presenter.test.ts:389-394 ("counts toward completing your restoration", in `what_it_does` and `a11y`). Sibling strings change together | MONEY · no |
| suspension_disclosure.package_no_consecutive_requirement | Member. Same component, `degradedRestorationKey`: no count applies [O] | **AGENT/STORY** — Story 10.25 D4, 252bb2e98 [O] | Key only | NONE · no |
| suspension_disclosure.package_unavailable | Member. Same component: count cannot be worked out [O] | **AGENT/STORY** — Story 10.16 AC4; that an honest line shows is BigDev's D1-B [O] | Key only | NONE · no |
| wrong_pool.body | Member. SelfVerifySurface.tsx:66: payment went to another pool [O] | **AGENT/STORY** — Story 7.6, 0d103d7fe; near-verbatim from epics.md:5143 (UX-DR55) [O] | First sentence is a "permitted" fixture in scripts/microcopy/out-of-band.test.ts:131-135 (not a comparison with the catalog) | NONE · no |
| missed_cycle.section_note | Member. M/components/yogdaan-bahi/MissedCycleSection.tsx:85 (Yogdaan Bahi): cycles with no matched payment [O] | **PANEL-CONTENT** — Trustee-ratified **2026-08-07-086**: Q2 (copy "must never imply 'missed' is permanent or irredeemable"), Q3 (a distinct state for causes the system cannot see). Words: Story 10.27 AC2; BigDev's tone pass accepted them (checklist:232) [O] | No words pinned. `section_a11y`, `state_a11y` carry the same claims | NONE · no (counsel is owed on the Niyamavali note, not on this text) |

### Others

| Key | 1. Reader + screen | 2. Provenance | 3. Pins / siblings | 4. Kind · LAW? |
|---|---|---|---|---|
| field_worker:sms.registration_started | The person being registered: **an SMS**, to a number a field worker typed. apps/jobs/src/scheduler/registration-draft-sms-templates.ts:22,58. Not live [O] | **PANEL-CONTENT** — Trustee-ratified **2026-11-27-522 D2 A**: "One text to the person when a registration is started for them, naming the worker and saying it is deleted in 30 days unless they finish it". Words: BIGDEV **2026-12-26-661**, first and second dated lines. -709 changed other parts of D2 A, not this sentence; the SMS was quoted to the Panel for information (note 2026-12-26, :256) [O] | **Byte-exact**: registration-draft-sms-templates.ts:41-46; apps/jobs/tests/registration-draft-sms-templates.test.ts; docs/launch-gate-inventory/dlt-template-requests-6-19.md rows 27/28 (:175-176,:409). Not yet submitted | IRREVERSIBLE (deletion) · **yes** — telecom (DLT) registration; counsel Row 78 (b) on texting a non-member |
| field_worker_app:registration.stop_confirm | **FIELD WORKER only**. M/app/(field-worker)/field-worker/registrations/draft.tsx:126, also spoken at :44: before stopping a draft [O] | **BIGDEV** — **-661** fifth dated line approves the Hindi ("hindi is ok"); the English was on the same list (PA/13-9-screen-words-for-bigdev-2026-12-29.md:125), with no separate English answer recorded [O] | No words pinned | IRREVERSIBLE · maybe — Row 78 (b) (erasing a draft, DPDP s.8(7)) |
| helpdesk:new.staff_mediation_help | Member. M/app/(helpdesk)/new.tsx:292: only for a data-rights request [O] | **AGENT/STORY** — Story 10.29, 2d5b98ec9; the surface is BigDev's 2026-08-15-120 D2. The GATE behind it is the Panel's (2026-08-14-113 cl.1, 2026-08-15-116) but neither rules that the member must be told this [O] | None found | SHARE · **maybe** — the DPDP right to one's own data (-113, -116) |
| nominee_link:form.will_ask | Member. M/components/life-events/NomineeMarkControl.tsx:70: a new nominee mark, before saving [O] | **BIGDEV** — **2026-10-26-408 item 2**: "This line is part of the decision: a change to it that drops the 'this same mark' limit needs a new entry." Kept by -401 [O] | **Exact words**: packages/i18n/tests/nominee-link-copy.test.ts:105-114 (en exact, hi clause); M/tests/unit/nominee-form-link-render.test.ts:320 | SHARE · maybe (as note.body) |
| nominee_link:form.will_ask_no_name | Same, no saved name [O] | **BIGDEV** — -408 item 2 [O] | Same test :108-114; twin | SHARE · maybe |
| nominee_link:note.body | Member. M/app/(life-events)/nominee-link-find.tsx:259: before the app reads contacts [O] | **BIGDEV** — wording chosen 2026-10-24, Hindi APPROVED the same day (IA/6-36e…:1012-1016; no log id). Facts told rest on Panel rulings **2026-10-24-396** Q2 A and **2026-10-10-310** CF5 A, which leave the words to the author ("the exact words either side sees … the author's") [O] | **Exact clauses en+hi**: nominee-link-copy.test.ts:91-124 and the `{trust_name}` tests; twin | SHARE · **yes** — counsel's written basis and a privacy-policy line, roster Row 31 (j) (-396) |
| nominee_link:note.body_no_name | Same, no Trust name configured [O] | **BIGDEV** — same [O] | Same test; twin | SHARE · **yes** |
| nominee_link:marks.intro | Member. M/app/(life-events)/nominees.tsx:482: marks-only screen [O] | **BIGDEV** — **2026-10-26-407** MK9 ("reviewed hi/en, it's fine, record it") [O] | **Verbatim en+hi**: nominee-link-copy.test.ts:156-175, "edit only with a new approval" | NONE · no |
| pool-onboarding:screen2.body2 | Member. M/components/pool-onboarding/PoolOnboardingTutorial.tsx:55: tutorial, screen 2 [O] | **AGENT/STORY** — Story 7.10, 53173dafe [O] | None found | NONE · no |
| pool-onboarding:screen3.body | Member. Same file :56: tutorial, screen 3 [O] | **AGENT/STORY** — Story 8.10, 3c7ef4195; substance is BigDev's policy document (as above), §6 lists the screen; non-author review owed [O] | out-of-band.test.ts:171-179 (tone rule only). Change route: policy §7 | NONE · no |
| pool-onboarding:screen3.body2 | Same screen [O] | **AGENT/STORY** — same; policy §6 quotes "your pool assignment stays as it is" [O] | Same | NONE · no |

The `$comment` in `nominee_link.json` (en, hi) still says the Hindi "AWAITS BigDev's approval"; IA/6-36e…:1016 records it approved 2026-10-24.

## Part 2 — text outside packages/i18n/locales

Words = whole text, English / Hindi. "Versioned" = a stored record cites the version; never edit it, only add one.

| Source | Who reads it | Longest, words | >25? | Approved by | Versioned? |
|---|---|---|---|---|---|
| packages/domain/src/memorial/authorisation-copy.ts:91-190 | Nominee, above Send | current v4: 243 / 296 (longest sentence 49 / 68); v1 103/114, v2 165/193, v3 168/199 | YES | Words: BigDev, -431 (KL7, KL16) for v4; -405 for v3. Content: Panel -391, -393, -395, -426, -428, -432 | **YES** (`authorisation_copy_version`). Any shortening = v5. Go-live gated, Row 41 |
| packages/domain/src/claim/claim-contact-agreement-copy.ts:28-44 | Claimant, tick box | v2 current 19 / 24; v1 23 / 27 | en no | Words BigDev -367 dec. 2; the four channels are the Panel's (-352 Q1 B, -368 Q2 A) | **YES** (`copyVersion`). Duplicate: `claim.json` `contact.agreement`. Counsel: Row 18 |
| apps/api/src/modules/claims/dpdpa-consent-copy.ts:47-88 | Family: only `claim_time_dpdpa` is live; three others are evidence for old rows | live 23 / 26; retired up to 29 / 36 | live en no; retired YES | Story 6.9; retirement -160, -162 (as cited in the file) | Stored word for word as `checkboxTextShown`, no version id. Duplicate: `claim.json` `dpdpa.processing`, must match |
| packages/domain/seed/niyamavali-v1-clauses.sql:121 (`ack_text_en/hi`), shown through apps/api/src/modules/medical/medical.handlers.ts:184 | Member at signup: hiding an illness | 34 / 50 | YES | Text is in epics.md:1937 and Story 3.5 AC2; no approval of the words found | **YES** (consent cites the clause version). Pin: apps/api/tests/integration/medical/medical-disclose.spec.ts:73 uses its own fixture |
| M/app.config.ts:107 (camera), :116 (contacts) | Member, **iOS system prompts**, English only | camera 42; contacts 28 | YES | Story 3.16 DL3 / Story 6.36b AC11; no approval of these words found. Contacts basis: Panel -310 CF5 A | No. Pins: M/tests/unit/app-config.test.ts:80-105 and the config fixture |
| apps/jobs/src/scheduler/claim-correction-sms-templates.ts | Family, SMS | closure 35 / 44; certificate 34 / 34; reminder 29 / 31 | YES | Words the story's; Hindi of reminder and closure accepted by BigDev 2026-10-01 | No; byte-exact to `claim.json` + DLT sheet |
| apps/jobs/src/scheduler/claim-contact-wa-templates.ts | Claimant, WhatsApp | 34 / 34; 29 / 31 | YES | Same words as the SMS (-367 WS9) | No; must equal the SMS words + Meta template |
| apps/jobs/src/scheduler/peer-mesh-sms-templates.ts; peer-mesh-wa-templates.ts | Neighbour, SMS; WhatsApp | 21 / 28; 25 / 32 | en no, hi yes | **Panel** -379 Q2 A, -381 PQ1 A (SMS en); -303 Q1 A, -304 Q6 A (reminder) | No; DLT / Meta |
| apps/jobs/src/scheduler/suspicion-notice-sms-templates.ts | Nominee or refused person, SMS | 18 / 24 | no | **Panel** (en) -262 FQ7 B, -291 Q2 B, -293 item 1 B, -379 | No; DLT |
| apps/jobs/src/scheduler/claim-answer-sms-templates.ts | Family, SMS | 20 / 23 | no | **Panel**, both languages, -699 Q1 A, Q2 A | No; DLT |
| apps/jobs/src/scheduler/contribution-sms-templates.ts | Member, SMS | 21 / 24 | no | BigDev -389, -415 (reach: Panel -390, -414) | No; DLT |
| apps/jobs/src/scheduler/field-worker-code-sms-templates.ts; registration-draft-sms-templates.ts | Field worker; the person registered | 20 / 24; 28 / 34 | second YES | BigDev -450; -661 (Part 1) | No; DLT |
| packages/channels/src/otp-sms-template.ts | Member; helpline caller | login, step-up 12; helpline 30 / 28 | helpline YES | Login/step-up BigDev 2026-07-07; helpline BigDev -726 items 17 | No; DLT 31, 32 |
| apps/api/src/modules/member-pool/note-template.ts:139,370; contribution-note.ts:79-80 | Member: the Contribution Note file | placeholder 7; default Trust name | no | Story 8.11 AC4 | No. Body words come from `contribution:note.*` |
| M/components/shradhanjali/* incl. sample-data.ts, and M/app/(tabs)/_layout.tsx | Member: the "Shradhanjali" tab | made-up biography, Hindi | n/a | Prototype (P0-5) | No |

Version ids kept in code for text that lives IN the catalogs — changing the words needs a new version:
- `common:kyc_documents.consent_*` ↔ `identity-document-storage-2026-11-29` (packages/domain/src/kyc/identity-documents.ts:40, twin in packages/contracts/src/kyc/identity-documents.ts:32). Draft behind Row 61.
- `marketplace:interestForm.partnerTerms` / `.consent` ↔ `interestForm.consent@2026-12-01-537` (apps/api/src/modules/modules-shelf/handlers.ts:74). Words approved by the **Panel**, -537 Q3 A.

Kept in the database, not code: rule clauses, Terms and Conditions, news, polls, partner offers, and staff-written questionnaire questions. The legal drafts are in docs/legal/.
Letters (closure-, certificate-, correction-letter.ts), WhatsApp and Telegram reply processors: opened by string extraction; no reader-facing sentence found in them. Push wording is in the catalogs. Every email found goes to staff.
Staff strings live in apps/admin/src/modules/*/i18n-en.ts, apps/api/src/modules/claims/*-message.ts, the staff email templates in apps/jobs, and staff keys inside `claim.json` / `field_worker.json`.

Method limit for Part 2: a script listed non-comment Hindi lines and English strings of 14+ words in apps/ and packages/ (admin and tests left out), and I read the likely files. I did not read all 1,378 English hits; most are error or log lines. I did not prove that no API error message is ever shown raw in the app; a search for `.message` in mobile screens found none.
