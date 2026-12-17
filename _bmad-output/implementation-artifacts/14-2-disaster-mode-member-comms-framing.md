---
baseline_commit: efbd2b84137aba857fd102b09a8a5242b9287299
---

<!--
PINNED: `main` `efbd2b84` = `origin/main` (`git fetch origin` 2026-12-17, at authoring — Story 14.1a's landing records). Stories 14.1 (`c4d45670`,
PR #399) and 14.1a (`148ebf90`, PR #400) are LANDED. Authored in its OWN worktree
`/Users/dev/Developer/projects/TWT/.claude/worktrees/14-2-disaster-mode-comms`, branch `story/14-2-disaster-mode-member-comms-framing` (upstream
UNSET — push with an explicit refspec, [[project_story_branch_upstream_is_main]]). The main checkout was ⛔ switched. `ListAgents` at authoring: no
peer session. No `14-2` branch or story file existed anywhere (`git branch -a --list '*14-2*'`, `git worktree list`). Re-locate every code cite
by FUNCTION, ⛔ by line number — line numbers rot.

§0 GATE (the routing template `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md` applied FIRST):
· FOUND (no ruling needed): ⛔ Panel ruling covers what CONTRIBUTING MEMBERS are told during a disaster window. `-595` / `-596` / `-597` rule the
  HELD FAMILY's words and who declares; the 2026-12-15 held-family note's E2 says FR-98's copy line is *"about members asked to give (Story 14.2),
  ⛔ the held family"*; `-594` (author-commit) says *"Member-comms framing is Story 14.2's."* FR-98 and the epic ACs are spec prose, ⛔ ratified.
· THE AUTHOR's (BigDev answers at Task 0.2): WHERE the window is read, at WHAT instant, how a failed read behaves, which messages carry new words,
  where the templates live, how the build stays dark, how the words sit in the renderer's frame — DL1–DL10. None changes WHO is told, WHEN, or on
  WHICH channel under the recommended options (DL4 C and DL5 B would — each is marked the Panel's if chosen).
· THE PANEL's (WRITTEN at Task 0.5 as ONE note with two questions, ⛔ sent — BigDev sends; NON-BLOCKING for the build, BLOCKING for go-live via
  roster Row 71): PQ1 — whether members keep getting every contribution reminder during a window (in gentler words) or some are paused: it decides
  whether a member is TOLD before a missed contribution counts against them (Niyamavali R7(G), Trustee-ratified `-080`: no exemption) ⇒ ⛔ a TL line
  ([[feedback_told_line_must_not_carry_panel_choice]]). PQ2 — the WORDS, and whether members are told that the Trust is opening families' pools
  month by month. It is the Panel's because the continuity line DISCLOSES the Trust's pacing to members (template §0 — what the Trust discloses, to
  whom) — in a push AND, under DL6 A, in an in-app banner. Precedent on wording alone is mixed (`-584` Q2 and `-596` Q3 B went to the Panel;
  `-417` FS8 and `-415` were BigDev's), so the disclosure is the ground, ⛔ the grief context alone; counsel's review charter also names this copy.
  ⚠ Both PQs are shown the words AS A MEMBER RECEIVES THEM — in HINDI (G6), inside the renderer's fixed English reminder frame (G19).
· The build is PQ1 A (every reminder on its day — the status quo cadence), so building it decides nothing for PQ1. For PQ2 the build is A2 (the line
  only when the cycle's commit held a family back — G21). Under DL8 C (recommended) no new word reaches a member until Row 71 (a)–(d) are met; under PQ2 A
  the cycle-open predicate becomes `disaster_window_id` non-null (DL1), and under B or C the continuity key is removed or re-worded — in the
  follow-up under DL8 C, in this story under DL8 A (a cost, ⛔ a decision made here).
· Today's MECHANICAL stop is deferral R4 (`deferred-work.md`; roster Row 68 (c)): admin step-up is ⛔ delivered in production, so ⛔ cycle can be
  committed and ⛔ window declared there. Once R4 closes, Row 68 is the only guard on declaring a window, and it is paper, ⛔ a mechanism (DL8).

GLYPH REGISTER: `⛔` negates the word it precedes; `⭐` emphasis / action (a ⭐ STOP is a stop); `⚠` a hazard. Never write a `file:NNN` pointer
into `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` or `inventory-roster.md` (growing / prepend-structured files): cite the decision
id + item, the item's phrase, or the row key. ⛔ Niyamavali text is quoted beyond a phrase — cited by section and paraphrased (private corpus, git-ignored copy at
`/Users/dev/Developer/projects/TWT/docs/legal/niyamavali.md`; DRAFT, ⛔ ratified — [[feedback_niyamavali_rulebook_not_spec]]).

NUMBERS — ⛔ claimed by this file. At the pin: decision top `2026-12-16-598` (next free `-599`); migration top `0240` (this story needs ⛔
migration — DL8); roster highest Row 70 (next 71); `PERMISSION_CATALOG_VERSION` 72 (this story mints ⛔ key); feature flags 8 (this story adds ⛔
flag — DL8). "Row 71" anywhere below means `<ROW>` (a forecast — next free at the pin). Placeholders `<DEC>` `<ROW>` — READ LIVE at Task 0.1 and again before each commit (a peer story can take them).

LETTERS: G = found facts (G1–G22); DL = build decisions (DL1–DL10, ⏳ BigDev answers at Task 0.2); PQ = Panel questions (PQ1–PQ2); N = invariants
(N1–N7); TR = traps (TR1–TR15); AC1–AC9. Re-checked at v1.2 (2026-12-17): `origin/main` still `efbd2b84`; decision top `-598` on every local
branch and worktree; roster top Row 70; ledger letter `2026-12-17c` used only by this branch. A bare `DLn` is THIS story's; Story 14.1's are written `-594 DLn`, 14.1a's `-598 DLn`.
-->

# Story 14.2: During a disaster window, members are asked to contribute in gentler words — and still get every message, on the same days, with every fact in it

Status: done

> **WHAT THIS STORY IS, IN ONE PARAGRAPH.** Story 14.1 lets the Trust pace how many families' pools open each month when many members die
> at once (a *disaster window*). FR-98's second consequence is that *"member-facing copy explicitly de-emphasizes urgency in disaster windows"*.
> This story makes the contribution-loop push messages (the cycle-open announcement and the day-10 / day-13 / day-14 reminders) use **gentler
> words while a window is active at that Pariwar** — no countdown, no *"final day"*, no Hindi *"…अपेक्षित है"* (*"is expected"*), and — in the
> opening message of a cycle whose commit held a family back — one line telling members that families' pools are being opened month by month.
> The reminders reach only members who have ⛔ yet given or attested (G20), so their words thank no one. ⭐ **The load-bearing promise is that the window changes WORDS ONLY**: every member
> who would get a message still gets it, on the same day, on the same channel, with the same facts (the pool, the amount, the closing date, "not
> recorded yet"); nothing is paused, hidden, delayed or skipped, and a missed contribution counts exactly as it always does. ONE CI-gated file in
> `apps/jobs` decides the words — for a cycle-open from the cycle's own freeze-commit record, for a reminder from the window active at the sweep; a
> failed read falls back to the ordinary words, ⛔ silence. Under DL8 C (recommended) this story builds the decision and writes the words, and
> the words reach members only through a small follow-up once roster Row 71 (a)–(d) are met.
> ⛔ Family-facing words (the five-step line, *Document needed*, *request for support* — roster Row 69, a separate story). ⛔ Any text (SMS)
> wording — DLT-registered texts only (G3). ⛔ The Trust's channel posts. ⛔ A new close-of-cycle message (none exists — G2). ⛔ The My Pool card
> or any member read of the window (DL6). ⛔ Pausing or thinning the reminder cadence (PQ1 — only if the Panel chooses it). ⛔ The throttle, the
> declaration, the decision record (14.1 / 14.1a).

**What already ships and this story REUSES — rebuild none of it:**

- **The disaster-window reads** — `disasterWindow.getActiveDisasterWindow(db, pariwarId, at)` (`packages/domain/src/disaster-window/active.ts`):
  "active" is COMPUTED at `at` (activated ≤ at, ⛔ withdrawn, `effective_from ≤ at < expires_at`, `ended_at` NULL or > at), binds `pariwar_id`
  explicitly (*"Story 14.2's jobs … run on a BYPASSRLS / service connection"*), returns the row or `null`. `events.ts` (its header): consumers
  decide "active?" from this read, ⛔ from the `disaster.declared` / `disaster.ended` stream — an `expired` end may be emitted late or never (`-594` DL8).
- **The grant** — `0239`: `GRANT SELECT ON "pariwar_disaster_windows" TO twt_service`, written *for* this story's dispatcher; `0240` the same on
  the decisions / end-proposal tables. ⛔ New grant or migration is needed for the window read (DL8). ⚠ `cycle_freeze_commits` has ⛔ `twt_service`
  grant at all (G22) — a pre-existing gap the jobs already depend on, ⛔ this story's to fix.
- **The freeze-commit record of the window** (Story 14.1, `0239`) — `cycle_freeze_commits.disaster_window_id` / `disaster_budget_before` /
  `held_claim_ids`: written at the commit's one instant when a window applied (ALL NULL on the no-window path — CHECK
  `cycle_freeze_commits_disaster_all_or_none_ck`; `held_claim_ids` empty when nothing was held), LOCKED after insert. `docs/disaster-window/README.md`:
  replay and audit *"never re-derive that from 'now'"*. The parent's `cycleId` IS that row's `commit_id` (G21, DL1).
- **The contribution-loop senders** (Story 8.8) — `apps/jobs/src/scheduler/contribution-notify-triggers.ts`: `runContributionNotifyParent`
  (cycle-open: one child per pool), `runDeadlineReminderSweep` (daily `'30 9 * * *'` IST, `live` alerts cross-tenant, send-days 5 / 10 / 13 / 14),
  `runContributionNotifyChild` (`alertFor` → `buildCycleOpenAlert` / `buildDeadlineReminderAlert`), all funnelling into `fanOutAlert`
  (`contribution-notify.ts`: degraded bridge → cost optimisation → push → WhatsApp → SMS ladder + Telegram mirror).
- **The template registry pattern** — `packages/contracts/src/alerts/contribution-loop-templates.ts`: `CONTRIBUTION_LOOP_TEMPLATE_KEYS`
  (`satisfies Record<DeadlineReminderSendDay, ContributionLoopTemplateEntry>`, `band` DERIVED from `selectToneGradientKey`), `CYCLE_OPEN_TEMPLATE_KEYS`,
  re-exported by `packages/contracts/src/alerts/index.ts`; its unit test `packages/contracts/tests/contribution-loop-templates.test.ts`.
- **The copy** — `packages/i18n/locales/{en,hi}/contribution.json` (`notify.cycle_open.*`, `notify.deadline.day_N.*`), resolved through `t()`
  (throws on a missing key or param); the `microcopy` gate scans `contribution.json` in both locales (`microcopy.yaml` `scope.copy_globs` — read the
  LIST, ⛔ the header, footgun #22 (a)).
- **The CI gate** — `scripts/disaster-mode-invariant/` (`lib.ts` `REACH_ALLOWLIST`, `NO_SWITCH_ROOTS`, `NO_MONEY_ROOTS`; `README.md` names
  *"Story 14.2's `apps/jobs` dispatcher"* as the expected extension, *"14.2 adds it, with its own review"*).
- **The in-app trust-wide notice lane** — Story 10.9 banners (operator-authored, tone-review-gated `apps/api/src/modules/banners/`), read by
  members at `GET /api/v1/p/:pariwarId/member/banners` and rendered by the mobile `BannerHost` and the Panchayat noticeboard (Story 11a.5) — the
  continuity notice INSIDE the app is a runbook step on this lane (DL6), ⛔ new code — and only if the Panel answers PQ2 A or A2.

## Story

As Sushil — a member asked to contribute while the Trust is pacing many families' pools after a disaster,
I want the Trust's contribution messages to stop pressing me (no countdown, no "your contribution is expected") while still telling me plainly which
pool is open, what the contribution is, when the cycle closes and whether mine is recorded — and to tell me why pools are opening month by
month,
so that I am informed without being pressured during community grief, and I never miss a fact I need because the Trust went quiet.

## The rulings and records this story builds on

| Source | Key (verbatim, abridged) | Status |
|---|---|---|
| PRD FR-98 | *"Member-facing copy explicitly de-emphasizes urgency in disaster windows."* | Spec prose — ⛔ ratified |
| `epics.md` AR-66; architecture cross-cutting #19 | *"member-comms framing de-emphasizes urgency"* | Spec prose |
| Epic AC, Story 14.2 | *"Pool A is open for contributions whenever you can"*; *"deadline-reminder cadence is softened or paused"*; *"close-of-cycle framing acknowledges the disaster context dignifiedly"*; templates in *"`packages/contracts/alerts/disaster-mode-templates`"*; ⛔ acceptable: *"silent suppression of cycle-open notifications … hiding pool progress or eligibility … framing that implies the trust has 'paused' … silence that reads as abandonment"* | Spec prose — "or paused" is PQ1; the path drops `src/` (DL7) |
| UX spec, Primary Emotional Goals #3 (the MEMBER's — *"Agency without anxiety"*) | *"without the system manufacturing urgency … The pool deadline is shown but not theatricalized"* — the same goal says *"The lock-in clock counts down calmly"* | Spec — grounds keeping the date and dropping the urgency words; it does ⛔ forbid a calm countdown, so dropping day 13's countdown rests on FR-98, ⛔ on the UX spec (AC3) |
| UX spec, Experience Principles #4 | *"no countdowns under emotional load, no penalties under grief"* — scoped to *"The bereaved-family surface (Ravi-mode, Sunita-mode …)"* | Spec — the FAMILY's surface, ⛔ a contributing member's; its *"no penalties under grief"* half bears on PQ1 and is shown to the Panel in the note's evidence |
| `2026-12-15-594` (author-commit) | *"Member-comms framing is Story 14.2's"*; DL8 *"consumers decide 'active?' from `getActiveDisasterWindow(at)`, ⛔ the event stream"* | Author-commit — the routing to this story |
| `2026-12-16-595` (Trustee-ratified) | PQ0 B a capped hold; PQ1 B first filed first served; PQ3 A no limit (*"A family can wait many months with nothing to point to"*) | Ratified — nothing here orders member copy; PQ3 A means the continuity line must ⛔ promise a date |
| `2026-12-16-596` (Trustee-ratified) | the held family's five-step line + *Document needed*; *"request for support" / "सहायता का अनुरोध"* ⛔ *"claim" / "दावा"*; item 6 (g) *"the disaster window's own build — unchanged"* | Ratified — Row 69's, ⛔ this story's; the vocabulary shapes AC5 |
| `2026-12-16-597`, `-598` | two Pariwar Admins may lift a window early; the recorded-decision build | Ratified / author-commit — a window can END mid-cycle ⇒ DL1's instant |
| `2026-12-12-583` item 1 (author-commit, BigDev) — read WHOLE | "cover / coverage" → *"साथियों का सहयोग"* in every member line, AND *"⛔ 'the Trust's support' (true, but BigDev's choice is the colleagues')"* — BigDev: *"Not Trust's support although it's true"* | Author-commit vocabulary — binds the continuity line (AC5: ⛔ "the Trust's support" / "the Trust is supporting") |
| `-584` Q2 (d) | *"the eight lines (d1)–(d8) as written in the note — 'your colleagues' support' / 'साथियों का सहयोग' for 'cover'"* | Trustee-ratified — EIGHT specific lines, ⛔ a vocabulary rule for new copy; the rule for NEW lines is `-583` item 1 (author-commit). A precedent for AC5, ⛔ a ratified rule over this copy |
| `-584` Q3 A; `-589` / `-590` | a removed member gets none of the Trust's news, surveys, RENEWAL reminders or asks (`-584` Q3 A); a member named by a standing death report gets no news, surveys or RENEWAL reminders (`-589` / `-590`) | Ratified — renewal reminders, ⛔ contribution reminders; the recipient sets of every message are UNCHANGED by this story (N1) |
| Epic 14 intro / Story 14.1's statement (`epics.md`) | *"without ever silently suspending audit / consent / validity / reconciliation / claim governance"* | Spec — what PQ1's ONE FACT rests on for "eligibility keeps running" |
| The 2026-12-15 held-family note, option B | *"the member-messages story, 14.2, is where they would be written"* (the held family's words) | Told to the Panel; MOVED — `-596` item 5 sent the family's words to a new story (roster Row 69, G15). Recorded here so the boundary does ⛔ read as a dropped promise |
| `docs/legal-counsel-engagement/review-scope-charter.md` | in counsel's scope: *"Disaster-handling slow-roll copy per FR-98 — never-panic + per-pool-amount-not-raised-reactively"* | Engagement charter — a Row 71 leg |
| `docs/tone-review-checklist.md` § Publish routing | *"Push-notification template"* is a governed surface (human, non-author sign-off) | Story 2.2 process — a Row 71 leg (no code gate exists for i18n push copy — G13) |
| Roster Row 68 | *"owned by other rows, ⛔ legs here: member-comms framing during a window (Story 14.2, FR-98's second consequence); the `apps/jobs` dispatcher's read of the window (Story 14.2, a named extension of the `disaster-mode-invariant` reach allowlist)"* | The routing to this story |
| Roster Row 69 | *"owned by other rows, ⛔ legs here: … Story 14.2's member-comms framing during a window"*; notes *"A held family reads step 3 … there is no 'held' state"* | The boundary — this story ⛔ touches family words |
| Niyamavali §3.1 R7(G) — `2026-08-06-080` (Trustee Panel ratifies R7(F) and R7(G) into §3.1) and `-081` (R7(G) activated in the rules engine) | a member asserting a personal event (their own bereavement, illness, caregiving) for a missed contribution gets ⛔ exemption — the assertion is recorded and carries no relief (`-080`: *"an asserted personal event → no exemption"*) | ⭐ Trustee-ratified clause — PQ1's deciding fact; it speaks to a member's OWN event, ⛔ to a disaster window as such |
| Niyamavali (draft) §3.3, §1.2, §1.3, §4.5 | consequences touch standing and eligibility, ⛔ money; contribution is voluntary; the contribution window is defined; ⛔ shortfall framing | DRAFT rulebook — paraphrased |
| Deferred item "8-8 … The `deadline_reminder` renderer wraps producer copy in HARDCODED ENGLISH scaffolding" (`deferred-work.md`) | `render.ts` builds every reminder as heading *"Deadline reminder"* + *"{subject} — due {deadline_display}"* | Open deferral — G19 / DL10 |

⛔ **No ruling covers** (grepped at the pin — the PQ note's E4 carries the commands): what members are told during a window; whether reminders may
be paused or thinned in a window; whether members are told that families' pools are being paced; any disaster-mode wording.

## 📜 Policy meaning (AI-10-1) — PROPOSED, ⛔ ratified

**This story introduces ⛔ predicate that gates a member's access to a benefit, and changes none** (as BUILT — DL4 A, PQ1 A): it changes the
WORDS of up to four push messages while a window is active; who receives each message, on which day and channel, every eligibility rule, the
contribution amount and the closing date are untouched (N1). ⚠ "Every message, on the same days" is PQ1 A — a Panel choice, so the sentence below
is PROPOSED, the Panel's to confirm, ⛔ a told line. If the Panel rules PQ1 B or C (pausing reminders), the story WOULD change what a member is
told before a missed contribution counts against their standing: the decision entry that transcribes that ruling replaces this sentence (⛔ an edit
of `<DEC>`), and the change it needs is built under Row `<ROW>` (a).

**In the member's terms (ONE sentence — as built under PQ1 A / PQ2 A2, both RULED by the Panel on 2026-12-17, `-600`; the sentence itself is the author's, recorded in `-599`):** *"When the Trust is opening families' pools month by month after
a disaster, its contribution messages to you use gentler words — but you get every message you would otherwise get, on the same days, with the same
pool, amount and closing date, and a contribution you miss counts exactly as it always does."*

**Checked against the Niyamavali:** §3.1 R7(G) is a TRUSTEE-RATIFIED clause (`-080`, activated `-081`): a personal event, bereavement included, does
⛔ excuse a missed contribution — CONSISTENT with PQ1 A and the deciding fact AGAINST pausing. The rest is ⚠ a READ OF THE DRAFT, ⛔ a check against
ratified text — BigDev said on 2026-12-16 *"Niyamavali is not ready"* (`-598`); the git-ignored draft was read 2026-12-17 (private corpus,
paraphrased): §3.3 (consequences touch standing and eligibility)
— ⛔ touched; §1.2 (contribution is voluntary, ⛔ a debt) — CONSISTENT with "when you can"; §1.3 (the contribution window) — ⛔ moved; §4.5 (⛔
shortfall framing) — a CONSTRAINT on the words (AC5). Result: ⛔ clause conflicts with the build; one clause decides PQ1's honest cost. Task 0.4
re-reads it when the text is ready — ⛔ a blocker ([[feedback_record_unattested_no_backfill]]).

⚠ **Added at the code review, 2026-12-17 (CR1-P5) — what "RULED" covers here.** The Panel's answer was *"Q1 A, Q2 A2"* (`-600`). Option A2 names *"the gentler words"* and
the note's tables show them, but `-600`'s own *"How much to trust this entry"* says that item 3 — *the words as put are ruled with A2* — is the session's reading of
that option, ⛔ a separate answer on the words. So PQ1 A and PQ2 A2 (WHO is told WHAT, and WHEN the pacing line is added) are ruled; the exact wording of every
disaster word is ⛔ separately approved — BigDev's Hindi read of the FINAL strings (leg (b) was a read of the note's table, ⛔ of the words as they will be written), counsel (c) and a non-author tone review (d) still stand between those words and a member.

## ⭐ FOUND FACTS (traced at the pin — re-verify by FUNCTION)

- **G1 — the everyday cycle-open words are ALREADY the epic's "whenever you can".** `notify.cycle_open.body` = *"In support of {family}'s family.
  This cycle's contribution is {amount}. Contribute when you can."* / *"… जब सुविधा हो, तब योगदान करें।"*; day 5 = *"{pool} — your pool is open;
  contribute when you can"*. ⇒ the disaster change is ⛔ "soften the cycle-open" (it is soft) — it is the CONTINUITY line (AC2) and the day-10 / 13 /
  14 reminders (AC3), where the everyday words carry a countdown (*"{days} days remaining"*), *"today is the final day"*, and — in the HINDI only —
  *"आपका योगदान … अपेक्षित है"* (*"your contribution … is expected"*; the English day 14 already says *"if you're able"*).
- **G2 — ⛔ close-of-cycle MESSAGE is sent to members today.** Story 8.14's `close-cycle-alert.ts` only transitions the alert `live → closed`; the
  domain `closeOfCycle.selectCloseOfCycleFraming` (`packages/domain/src/close-of-cycle/framing.ts`) has ⛔ app caller; `classifyCycleOutcome` feeds
  the drive PAGES only. The nearest close messages are the day-14 reminder (to NON-contributors only — G20) and the channel `last_day` post ⇒ DL5.
- **G3 — texts (SMS) are DLT-registered words only.** `apps/jobs/src/scheduler/contribution-sms-templates.ts`: `deadline_not_recorded` (day 10),
  `payment_not_matched`, `payment_not_confirmed`, `cycle_open_bridge`; template ids unset (roster Row 40 (a)). An operator blocks any text not
  matching its DLT template ([[project_dlt_only_approved_text_is_delivered]]) ⇒ a disaster SMS variant is a new DLT registration, ⛔ a code change
  (DL4 — out of scope).
- **G4 — Story 5.7's cost optimisation never runs in production.** `contribution-notify.ts` resolves `costToggleEnabled: false` (*"FAIL-SAFE …
  until Epic 10's FR-58C flag subsystem lands"*); the flag `wa_cost_optimization` is *"NOT WIRED"* (`feature-flags/registry.ts`). ⇒ the epic's
  *"5.7 persists"* is satisfied by ⛔ touching its inputs — ⛔ claim it is active (AC6).
- **G5 — Story 5.8's degraded bridge is decided from `time_critical` frozen at the cycle's `committed_at`** (`degradedModeActiveFor(alert)` reads
  `alert.time_critical`; `openCycleAlert` sets it; ⛔ re-read at send time, for replay determinism). ⇒ the bridge stays available only if this story
  never changes `time_critical` or the `sms` block (N1, AC6).
- **G6 — push copy is always Hindi** (`contributionNotifyDeps` in `boot.ts` sets ⛔ `locale` ⇒ the child's `deps.locale ?? DEFAULT_LOCALE`; the
  deferred item "Senders that ignore the member's chosen language (row 6-35)", `-387` LS11); WhatsApp and the Telegram mirror render the same
  `Alert`; texts use the member's language. ⭐ So the HINDI words are what every member receives today — the English disaster words reach ⛔ member
  until LS11 is fixed. The disaster keys inherit this — ⛔ fixed here.
- **G7 — ⛔ member-facing read of a disaster window exists** (admin routes only; ⛔ hit in `apps/mobile`). The My Pool card
  (`GET /api/v1/member/active-contribution`, `ActiveContributionCardResponse` `.strict()`) applies the tone gradient on the device ⇒ DL6.
- **G8 — the gate.** Leg (i) "reach" fires on any import specifier matching `/disaster[-_]window/i` or any identifier / string matching
  `/disaster[_-]?(window|throttle|budget)/i` outside `REACH_ALLOWLIST`. ⇒ a file that calls `disasterWindow.getActiveDisasterWindow` MUST be
  allowlisted; a contracts file named `disaster-mode-templates.ts` with `DISASTER_MODE_*` names does ⛔ trigger it (README says so), nor does a
  payload field `disasterFraming`. ⚠ `lib.test.ts` plants `apps/jobs/src/disaster-dispatch.ts` as the POSITIVE control (expected RED) — TR1.
  Legs (iii) no-switch and (iv) no-money cover ⛔ `apps/jobs` today.
- **G9 — the jobs database.** `boot.ts` connects with `SERVICE_DATABASE_URL` (the BYPASSRLS service login) through small pools (`max: 2` for the
  domain pool — [[project_jobs_pool_two_connection_starvation]]); `withPariwarScope(pool, pariwarId, fn)` (`packages/domain/src/db.ts`) opens a
  transaction, sets the scope GUC and commits. `twt_service` holds SELECT on the window table (`0239`).
- **G10 — a failed query aborts its transaction.** Inside one `withPariwarScope` callback, a thrown window read rolls back the WHOLE callback (the
  candidates read with it). ⇒ the window read runs in its OWN `withPariwarScope` call (or behind a SAVEPOINT — [[project_domain_limit_clamp_and_savepoint_retry]])
  so its failure can only change the words, ⛔ cost the send (TR3).
- **G11 — the cycle-open instant.** The parent fan-out is enqueued post-commit by the cycle-open worker AND by an hourly recovery sweep; the parent
  does ⛔ read `committed_at` today. The cycle's `committed_at` (read elsewhere by `poolDomain.getCycleFreezeCommittedAt(db, cycleId)`,
  `packages/domain/src/pool/spawn.ts`; NOT NULL, and the parent's `cycleId` IS the commit's id) is the instant the 5.8 bridge and the 14.1
  throttle both key on — and the throttle RECORDS its window on that same row (G21).
- **G12 — the reminder instant.** `runDeadlineReminderSweep` computes `cycleDay` from `committed_at` and the sweep's `now`; each child carries
  `cycleDay` and `deadlineAtIso` on its envelope and renders from them (a retry renders the same words).
- **G13 — tone review for push copy is HUMAN.** The `toneReview` code gate covers runtime-published copy (banners, news, rules, surveys, partner
  modules); code-shipped i18n push copy has ⛔ code gate — `docs/tone-review-checklist.md` lists *"Push-notification template"* as a governed surface
  and records each review as a row. The automated floor is the `microcopy` lint.
- **G14 — microcopy patterns the new words must clear** (in `contribution.json`, both locales): scarcity (`only N days left`), panic (`URGENT`),
  pool-reality (`shortfall`, `fell short`, `target missed`, `लक्ष्य से कम` …), pressure (`final reminder|notice`, `last chance`, `act now`,
  `don't delay`, `falling behind`, `जल्दी कर`, `तुरंत कर`, `अभी कर`, `देर न कर` …), out-of-band blame. ⛔ Copy the list from here — read
  `microcopy.yaml` itself.
- **G15 — Row 69 is a separate, unbuilt story** (⛔ story file, ⛔ sprint row): the held family's words. A held family reads step 3, the same as
  any approved family — there is ⛔ "held" state for this story to read or name.
- **G16 — ⛔ rival owner.** `grep -rl "disaster" _bmad-output/implementation-artifacts/*.md` at the pin also hits 0-13, 1-9, 2-1, 5-7, 5-8, 8-1,
  8-4, 8-6, 8-7 and 11a-5 — every one an unrelated use (common "disaster", the 5.8 bridge, AR-66); ⛔ story besides 14.1 / 14.1a owns member words
  or cadence in a window, and ⛔ story re-works `render.ts`. Story 8.1's AC4 *"Degraded-mode cycle-open (AR-66 disaster handling)"* is the 5.8
  degraded bridge (`time_critical`), ⛔ the disaster window.
- **G17 — routing comments left FOR this story** (footgun #9): `0239` (c) and its activation-guard note (*"RE-EXAMINE when … Story 14.2's
  `apps/jobs` dispatcher … is granted UPDATE"* — it is ⛔: SELECT only); `0240` the same SELECT posture; `active.ts` — `listActiveDisasterWindows`'
  `'all'` DELIBERATE block, trigger *"(a) Story 14.2's `apps/jobs` dispatcher starts calling this"*; `events.ts` (consumers read `getActiveDisasterWindow`);
  `scripts/disaster-mode-invariant/README.md` (the expected extension); `docs/disaster-window/README.md` (*"Member-facing framing during a window
  … is Story 14.2's"*; *"⛔ change member-facing messages or their cadence — Story 14.2"*).
- **G18 — the deferred items that name this story's surface** (`deferred-work.md`): `14.1-R2-W1` re-triggers on *"a second writer of this table (a
  Story 14.2 role with INSERT)"* — this story writes ⛔ (SELECT only), so it does ⛔ fire; `14.1-CR3-W1` (the admin banner names a Pariwar by its raw
  UUID) re-triggers on *"the first declaration against a real Pariwar (roster Row 68), or any story that touches the active read"* — this story CALLS
  `getActiveDisasterWindow` unchanged and adds ⛔ staff surface, so it is recorded as CONSIDERED and ⛔ addressed, with that reason (Task 8.4) —
  ⛔ "not fired" (a caller arguably "touches" the read).
- **G19 — ⭐⭐ the renderer wraps EVERY reminder in fixed English** (`packages/channels/src/render.ts`, `content()`, the `deadline_reminder` arm):
  heading *"Deadline reminder"*, line `` `${subject} — due ${deadline_display}` ``; WhatsApp is `heading. line`. The cycle-open arm
  (`alert_published`) is 100% producer copy. Recorded as the open deferred item "8-8 … HARDCODED ENGLISH scaffolding" (a frozen surface for 8.8).
  ⇒ a member in a window receives, e.g., title *"Deadline reminder"* and body *"{subject} — due {date}"*: the subject words must read well BEFORE
  *"— due {display}"* and must ⛔ repeat the date, and what BigDev and the Panel are shown is the RENDERED text (the words table) — DL10. With G6,
  what a member actually reads is a HINDI subject inside that English frame (e.g. *"… — due आज, {date}"* on day 14).
- **G20 — ⭐⭐ the reminders reach only members who have NOT acted.** `runContributionNotifyChild` calls `resolveReminderSuppressions` for EVERY
  `deadline_reminder` child: a member with a `contribution.confirmed` OR a `contribution.utr-attested` for the pool is skipped (its doc-block:
  *"telling them 'please contribute' is factually wrong"*). ⇒ days 5 / 10 / 13 / 14 go only to members who have ⛔ yet given or attested; the
  members who DID give get ⛔ day-14 message at all. A disaster reminder must ⛔ thank its reader (they have not given — thanks read as a guilt lever),
  and ⛔ reminder can carry a close-of-cycle acknowledgement to contributors (DL5).
- **G21 — the freeze commit already RECORDS the window.** `cycle_freeze_commits.disaster_window_id` / `held_claim_ids` (schema
  `packages/domain/src/schema/cycle_freeze_commits.ts`) are written by the commit (`claim/state-trustee-decision-persist.ts`) at its one instant
  whenever a window applied — `held_claim_ids` empty when nothing was held — and are LOCKED after insert. ⇒ the cycle-open framing READS that row
  (DL1 A) instead of re-deriving the window at `committed_at`: one read, the authoritative record, replay-stable, and ⛔ disagreement with the
  throttle that paced the cycle. `held_claim_ids` non-empty is also the one TRUE condition for the continuity line (a commit that held no family
  back paced ⛔ one — PQ2 A2). ⚠ Both column names match the reach regex (`disaster[_-]?window`, and the schema field `disasterWindowId`) ⇒ the
  read lives ONLY in the allowlisted jobs file (the schema dir is already allowlisted).
- **G22 — `twt_service` holds ⛔ grant on `cycle_freeze_commits`** (`grep -l cycle_freeze_commits packages/domain/migrations/*.sql | xargs grep -l
  twt_service` ⇒ only `0239`, whose `twt_service` lines are the WINDOW tables). The jobs ALREADY read the table (`runDeadlineReminderSweep` and
  `assignable-roster.ts` through `getCycleFreezeCommittedAt`); the live-DB harness connects as a superuser (TR10), so nothing in CI can show it. Whether the production jobs login
  can read it is a PRE-EXISTING question (production login provisioning is ⛔ in the repo) — recorded as a deferred item (Task 8.3 (v)), ⛔ fixed
  here (⛔ migration — DL8); the AC4 login-shape leg therefore covers the WINDOW read only; the commit-row read's LOGIC is proven by unit tests and by
  the superuser live leg, and whether the production login can read the table is ⛔ shown (deferred item (v)).

## ⭐ THE INVARIANTS

- **N1 — WORDS ONLY.** For the same database state and clock, the jobs enqueued with a window active and without one are IDENTICAL in every field
  but `disasterFraming` (alert, cycle, pool, members, `cycleDay`, `deadlineAtIso`, `timeCritical`), and each built `Alert` is identical in
  `alert_id`, `pariwar_id`, `member_id`, `alert_category`, `time_critical`, `provenance_refs.pool_id`, `created_at`, `created_by_actor`,
  `payload_data.deadline_at` and `payload_data.sms` (present / absent and its contents) — only `payload_data.body` (cycle-open) and
  `payload_data.subject` / `payload_data.deadline_display` (reminders) may differ. ⇒ ⛔ message is paused, skipped, delayed, re-routed or added;
  the 5.7 inputs and the 5.8 bridge are untouched by construction.
- **N2 — EVERY FACT STAYS, PER MESSAGE.** Each disaster value carries the facts its everyday value carries: cycle-open body — the family and the
  amount (`{family}`, `{amount}`); day 10 — the pool and *"not recorded yet"*; day 13 — the pool, and the closing DATE in the display (the countdown
  number goes; the date stays, in the `deadline_display` the renderer appends after *"— due"*, G19); day 14 — the pool and the family (the date
  stays in the everyday *"Today, {date}"* display). ⛔ Word says or implies the Trust has paused, stopped, closed or is unavailable (epic ⛔ (c)).
- **N3 — A FAILED READ IS THE ORDINARY WORDS, ⛔ SILENCE.** If the window read throws, the message goes out in the everyday words and an alarm is
  logged — ⛔ a retry that delays the send, ⛔ a skip. An envelope with ⛔ `disasterFraming` field (enqueued before deploy) renders the everyday words.
- **N4 — ONE READER, PER PARIWAR, AT A STATED INSTANT.** The window is read in exactly ONE `apps/jobs` file (allowlisted): for a cycle-open from
  the cycle's own `cycle_freeze_commits` row (G21), for a reminder through `getActiveDisasterWindow(db, pariwarId, now)` with the Pariwar bound
  explicitly — ⛔ `listActiveDisasterWindows('all')`, ⛔ the event stream, ⛔ a cache, ⛔ an env / config / flag switch (gate legs (iii) / (iv)
  extended to the file). The instants are DL1's.
- **N5 — DECIDED AT ENQUEUE, RENDERED FROM THE ENVELOPE.** The parent / sweep decides `disasterFraming` once per alert and stamps it on every child;
  the child and the builders read only the envelope (render stays a pure function of the payload — Epic 5's renderer contract). A retry renders the
  same words.
- **N6 — FAMILY WORDS UNTOUCHED.** ⛔ Edit to `claim.json`, the family's status surfaces or any `-596` string; the new member words never say "claim"
  / "दावा" (nor "request for support" — that phrase is for the family's own request) and never name or count held families.
- **N7 — DARK UNTIL ROW 71.** ⛔ Flag and ⛔ switch. Under DL8 C (recommended) the `DISASTER_MODE_*` registries point at the EVERYDAY keys in this
  story — a window changes ⛔ word a member reads — and the Row 71 follow-up re-points them once Row 71 (a)–(d) are met: dark by construction, and
  Row 68 (declaring a window) is ⛔ tied to copy approval. (Under DL8 A the words render whenever a window is active, and Row 68 leg (f) is the
  only stop once R4 closes.) The words are PROPOSED until the Panel, BigDev's Hindi read, counsel and the tone-review row are recorded.

## ⏳ BUILD DECISIONS — DL1–DL10 (the AUTHOR's; BigDev answers at Task 0.2 — recommended option FIRST)

> Recorded verbatim in the Debug Log and as decision `<DEC>` (author-commit) BEFORE any code ([[feedback_governance_commits_precede_implementation]]).
> Invariants N1–N7 hold for the recommended options; re-read them after Task 0.2.

- **DL1 — the instant and the source.** **A ⭐** cycle-open: READ the cycle's own `cycle_freeze_commits` row (the parent's `cycleId` is its
  `commit_id`) — `disasterFraming` = `held_claim_ids` non-empty (PQ2 A2, as built; under PQ2 A it would be `disaster_window_id` non-null) — the
  record the throttle wrote at the commit's one instant, LOCKED after insert, so it is replay-stable across the recovery sweep's re-runs and can
  ⛔ disagree with the throttle that paced the cycle (G21; the README's *"never re-derive that from 'now'"*). The cycle-open disaster body differs
  from the everyday one ONLY by the continuity line (G1), so this one bit is all the cycle-open needs. Reminders: the window active at the sweep's
  `now` through `getActiveDisasterWindow` (a reminder describes the present — a window ended mid-cycle restores the everyday words the next day).
  *Cost:* within one cycle the cycle-open push and a later reminder can carry different framings (a window declared or ended in between) — each is
  true when sent; the commit-row read is on a table `twt_service` has ⛔ grant on (G22 — the same table the jobs already read). **B** cycle-open
  re-derived with `getActiveDisasterWindow(at = committed_at)` (v1.1's recommendation) — *Cost:* re-derives what the commit already recorded (a
  second read, and the README says ⛔ re-derive); it cannot tell whether any family was held, so PQ2 A2 is unbuildable and the line overstates in a
  quiet window. **C** both at send-time `now` — *Cost:* a recovery-sweep re-run of a cycle-open fan-out could frame differently from the first run
  for members not yet sent. **D** both from the commit row — *Cost:* a window declared mid-cycle never softens that cycle's day-13 / 14 reminders;
  an ended window keeps softening them.
- **DL2 — where the read lives.** **A ⭐** ONE new file `apps/jobs/src/scheduler/disaster-framing.ts` exporting two functions, each its own
  `withPariwarScope` call (G10), each try/catch ⇒ `false` + `onAlarm` (N3), with `context` = the caller + alert id (+ cycle day) for the alarm line:
  `resolveCycleOpenFraming(deps: { pool: pg.Pool; onAlarm?: (m: string) => void }, pariwarId: string, cycleId: string, context: string): Promise<boolean>`
  (through ONE new domain read, `claim.getCycleFreezeDisasterHold(db, ids.pariwarId(pariwarId), ids.cycleFreezeCommitId(cycleId))`, added to the
  already-allowlisted `packages/domain/src/claim/cycle-freeze-read.ts` beside Story 14.1's throttle preview — Pariwar bound explicitly; it reports
  "⛔ row" distinctly from "a no-window row"; ⛔ row ⇒ `false` + alarm, a data defect; the domain home lets a live-DB spec use the throttle
  fixtures in a rolled-back transaction — AC4) and `resolveReminderFraming(deps, pariwarId: string, at: Date, context: string): Promise<boolean>`
  (`disasterWindow.getActiveDisasterWindow(db, ids.pariwarId(pariwarId), at) !== null`); the file is added to `REACH_ALLOWLIST` and to
  `NO_SWITCH_ROOTS` / `NO_MONEY_ROOTS`. *Cost:* one more allowlisted file, one extra short transaction per alert per tick on the `max: 2` pool
  (serial, after the existing reads; the sweep scans ≤ 500 alerts). **B** a helper inside `packages/domain/src/disaster-window/` — *Cost:* jobs
  still name the module (`disasterWindow.…`) ⇒ the jobs file needs the allowlist entry anyway; nothing saved.
- **DL3 — a failed read.** **A ⭐** the everyday words + `onAlarm` (N3). *Cost:* during a database blip a member in a window can get the everyday
  (firmer) words for one message. **B** throw ⇒ the pg-boss retry — *Cost:* the reminder is DELAYED (and the day-14 one can miss its day) —
  contradicts N1. **C** assume a window (soft words on failure) — *Cost:* every Pariwar gets disaster words during a blip, a false statement that
  the Trust is in a disaster.
- **DL4 — which messages change.** **A ⭐** PUSH (and the WhatsApp ladder, which carries the same producer strings) for: cycle-open BODY (+ the
  continuity line, only when the commit held a family back — DL1 A / PQ2 A2; title unchanged); day-10, day-13, day-14 reminder SUBJECTS (to
  members who have ⛔ yet acted — G20); day-13 DISPLAY (date without the countdown). Day 5 keeps its words
  (already *"contribute when you can"*); day-14 display keeps *"Today, {date}"*. ⛔ Texts (G3), ⛔ channel posts (already *"If you are able"*; their
  words are `-417` FS8's and in Story 5.14's counsel leg), ⛔ confirmed / mismatch / pending-match notices (about the member's own payment), ⛔ news /
  surveys. *Cost:* the day-10 TEXT (to a member the app could not reach) keeps *"Please contribute."* during a window — recorded as a follow-up row
  candidate (a DLT registration), ⛔ built. **B** A + texts — *Cost:* needs DLT-registered disaster texts first (Row 40 (a) is still open: ⛔ template
  id is set for ANY text). **C** reminders only, ⛔ continuity line — ⚠ **the Panel's if chosen** (it is PQ2 B — whether members are told; ⛔ a DL to
  answer here).
- **DL5 — close-of-cycle.** **A ⭐** ⛔ new message, and the epic's *"close-of-cycle framing acknowledges the disaster context dignifiedly"* is
  recorded as ⛔ MET by this story — a named variance of spec prose (⛔ ratified), with a deferred item (Task 8.3 (vi)). The day-14 disaster words
  drop *"final day"* and the Hindi *"…अपेक्षित है"* and thank ⛔ one: day 14 reaches only members who have ⛔ yet given or attested (G20), so a
  thank-you there reads as a guilt lever, and the members who DID give receive ⛔ day-14 message to carry it. *Cost:* in a window, contributors get
  ⛔ acknowledgement at the close of a cycle — exactly as in every cycle today; the epic line stays open. **B** a NEW close-of-cycle push at Day 15
  to the members who contributed (or to every member) — *Cost:* a new message every cycle to a set of members (that is what members are TOLD — the
  Panel's if chosen, a PQ in the note, ⛔ built here), a new emitter, Story 7.8's close-of-cycle templates unwired today, and its own tone-review
  surface (the checklist's *"Close-of-cycle framing"*). **C** (v1.1's recommendation, now REJECTED) put the acknowledgement on the day-14 reminder —
  *Cost:* it thanks only people who have ⛔ given (G20).
- **DL6 — the app.** **A ⭐** ⛔ app change: the My Pool card keeps its own tone gradient (its countdown is a fact the member pulled, ⛔ a push), and
  the continuity notice INSIDE the app is a RUNBOOK step — CONDITIONAL on the Panel answering PQ2 A or A2 (the banner tells every member the same
  thing the continuity line does — a told-line, so it rides PQ2; under PQ2 B or C the runbook says ⛔ banner): a Pariwar Admin posts a banner
  through the existing banners lane (Story 10.9; tone-reviewed; the PQ2-approved words; ⛔ the window's free-text `disaster_label`) — under PQ2 A
  when the window is confirmed, under PQ2 A2 when a cycle commit in the window first holds a family back (the cycle-freeze page's commit
  result says *"The disaster window held N approved claim(s) back"*) — and removes it when the window ends — written into `docs/disaster-window/README.md` (AC8). *Cost:* the day-13 push drops the
  countdown while the card may say *"3 days remaining"* — both true; the banner depends on a person doing the runbook step. **B** a
  member read of the window (a field on the `.strict()` card response + mobile) — *Cost:* a new member-facing disclosure surface, `apps/api` member
  module and `apps/mobile` in the gate's allowlist, a new member contract field — a story of its own.
- **DL7 — where the templates live.** **A ⭐** a key registry `packages/contracts/src/alerts/disaster-mode-templates.ts`
  (`DISASTER_MODE_CYCLE_OPEN_TEMPLATE_KEYS`, `DISASTER_MODE_REMINDER_TEMPLATE_KEYS` — the latter `satisfies Record<DeadlineReminderSendDay,
  ContributionLoopTemplateEntry>` with `band` DERIVED from `selectToneGradientKey`, so the card / push band coherence holds), re-exported from
  `alerts/index.ts`; the WORDS in `packages/i18n/locales/{en,hi}/contribution.json` under `notify.disaster.*` (scanned by `microcopy`) — under
  DL8 C written by the Row 71 follow-up, the registries pointing at the everyday keys until then. The epic's
  `packages/contracts/alerts/disaster-mode-templates` drops `src/` — recorded as a variance. *Cost:* none beyond the variance. **B** a separate i18n
  namespace — *Cost:* a new namespace must be added to `microcopy.yaml` `copy_globs` (or the gate is blind to it — [[feedback_gate_scope_semantic_coverage]]).
- **DL8 — dark, how.** ⛔ Migration and ⛔ new grant under every option. **C ⭐** split the landing: THIS story builds the reads, the envelope
  field, the builders' selection and the `DISASTER_MODE_*` registries — with every registry entry pointing at the EVERYDAY keys — and records the
  words (Task 0.3 / the note / `<DEC>`); a small follow-up (a backlog row Task 0.6 adds, gated on Row 71 (a)–(d)) adds the `notify.disaster.*`
  words in both locales, re-points the registries, and lands AC5 (b). Row 68 is ⛔ amended. *Cost:* a second landing; until it, a window changes
  ⛔ word (the read and the stamping run, observable only as `disasterFraming` on the envelope); the word-selection legs of AC2 / AC3 land with the
  follow-up. **A** one landing, ⛔ flag: the words render whenever a window is active; Row 71 records the go-live legs and Row 68 gains leg (f)
  *"Row 71 met"* (ALL FIVE → ALL SIX). *Cost:* ⚠ the FIRST REAL WINDOW cannot be declared until Row 71 is met — the Panel's PQ1 + PQ2 answers,
  counsel, the tone review and BigDev's Hindi read — so an unanswered COPY question blocks the Panel-ratified pacing power (`-595` PQ0 B) in a real
  disaster; and once R4 closes, Row 68 (f) is paper, ⛔ a mechanism. **B** a feature flag default off — *Cost:* a flag on the window path (the
  gate's spirit is ⛔ switch decides pacing or framing); a new flag is a CAPABILITY-BAR entry in `governance_boundary.yaml` — a Trustee
  attestation, an `allow` entry, a `count` bump and a re-pinned `EXPECTED_BAR_HASH` — plus a ninth flag pinned off.
- **DL9 — the envelope.** **A ⭐** `ContributionNotifyChildPayload` gains `readonly disasterFraming?: boolean` (absent ⇒ `false`, N3); the builders
  take a REQUIRED `disasterFraming: boolean` input (so every call site decides — a compile error, ⛔ a silent default, at any new caller). *Cost:*
  every direct builder call outside `src` gains the field — at the pin: `apps/jobs/tests/contribution-notify-triggers.test.ts`,
  `apps/jobs/tests/alert-sms-send-live.test.ts` and `apps/api/tests/integration/announcement-channels.spec.ts` (`apps/api/tsconfig.json` includes
  `tests/**`, so the API spec must change — AC6's one `apps/api` carve-out); re-grep `buildCycleOpenAlert\|buildDeadlineReminderAlert` at Task 4.
  **B** an optional builder input defaulting `false` — *Cost:* a future caller silently sends everyday words in a window.
- **DL10 — the renderer's English frame (G19).** **A ⭐** leave `render.ts` untouched (Epic 5's surface; the open 8-8 deferral) and write the
  disaster SUBJECTS to read well before *"— due {display}"*, with ⛔ date in a subject (the display already carries it); the words table shows the
  FULLY RENDERED title and body; the Panel note says plainly that *"Deadline reminder"* and *"— due"* stay in English in every reminder, in and out
  of a window. *Cost:* the title of every reminder, in a window too, is the English *"Deadline reminder"* — a deadline word on the message FR-98
  asks to de-emphasise; FR-98 is met only in the body. **B** a renderer change: the `deadline_reminder` arm takes a producer-supplied heading and
  connector (re-trigger of the 8-8 deferral) — *Cost:* `packages/channels` and every reminder's EVERYDAY wording change too (in and out of a
  window — a change of what every member reads, so the new everyday heading goes in the PQ2 note as well), AC6 widened, the channel renderer tests
  rewritten; a story-sized change of its own.

## ✅ PANEL QUESTIONS — PQ1–PQ2 — RULED 2026-12-17: PQ1 A, PQ2 A2 (`-600`, Trustee-ratified, DR + KB). The text below is the question as planned; the note `trustee-panel-routing-note-2026-12-17-14-2-member-words-in-a-window.md` is the question as put

- **PQ1 — during a window, does every member still get every contribution reminder (in gentler words), or are some paused?**
  ONE FACT: a contribution a member misses during a disaster still counts against their standing exactly as at any other time — the Panel's own
  R7(G) (`-080`: *"an asserted personal event → no exemption"* — a member's OWN bereavement gives ⛔ relief), and Story 14.1 is built
  *"without ever silently suspending audit / consent / validity / reconciliation / claim governance"* — so a paused reminder is a missed
  contribution the member was ⛔ told about.
  | | Option | What changes for a person | Cost |
  |---|---|---|---|
  | **A ⭐ (built)** | Every reminder, same days, gentler words | Members are told exactly as often as today | A member who has ⛔ yet given or attested still gets up to four reminders a cycle while grieving (members who have given get none — G20) |
  | **B** | Keep day 5 and day 10 ("not recorded yet"); pause day 13 and day 14 | Two fewer messages a cycle | A member who had not given by day 10 gets ⛔ closing-date reminder; a skip can follow with nothing more said |
  | **C** | Pause every reminder during a window (the cycle-open message still goes) | Only the opening message | Members who forget miss the cycle silently; skips and lock-ins follow (R7) — the epic's own "silence that reads as abandonment" |
  ⚠ The evidence names a fourth shape — pausing reminders AND not counting a missed contribution during a window — as ⛔ an option: it suspends an
  eligibility rule, which Story 14.1's invariant forbids and the Niyamavali does not provide for; it would be a rule change, ⛔ a messages choice.
- **PQ2 — the words, and whether members are told the Trust is pacing families' pools (in the opening push, and in an in-app banner a Pariwar
  Admin posts — DL6).** The proposed HINDI first (what every member receives — G6) and the English beside it, AS RENDERED (tables below, AFTER
  BigDev has read the Hindi — Task 0.3), with the renderer's fixed English *"Deadline reminder"* / *"— due"* shown and named (G19, DL10).
  ONE FACT: the continuity line tells members of the Pariwar that families' pools are being opened month by month — it promises ⛔ date (`-595`
  PQ3 A: no longest hold) — and it is TRUE only when the cycle's commit actually held a family back: a window whose monthly cap is never reached
  holds ⛔ family back.
  | | Option | What changes for a person | Cost |
  |---|---|---|---|
  | **A2 ⭐ (built)** | The gentler words; the continuity line ONLY in the opening message of a cycle whose commit held at least one family back (and the runbook banner from that point) | Members are told why pools come month by month, only when that is what is happening | In a window that holds no one back, members get the gentler reminders with ⛔ explanation |
  | **A** | The gentler words WITH the continuity line whenever a window is active (and the banner from confirmation) | Members know a window is active | In a window that holds nobody back, the line overstates — it says families are being paced when none is |
  | **B** | The gentler words WITHOUT the continuity line, ⛔ banner | Less pressure, ⛔ explanation | Members may see fewer pools with no reason given — the epic's "silence that reads as abandonment" |
  | **C** | ⛔ change (the everyday words, which already say "when you can") | Nothing changes | Day 13 keeps its countdown and the Hindi day 14 its *"…अपेक्षित है"* — FR-98's line is unmet |
  ⚠ The note also shows (evidence, ⛔ a question) that the epic's *"close-of-cycle framing acknowledges the disaster context"* is ⛔ met (DL5 A) —
  and offers DL5 B as a third question ONLY if BigDev chooses it at Task 0.2.

### The proposed words (PROPOSED — ⛔ approved; BigDev reads the Hindi at Task 0.3 BEFORE the note is written; edits recorded in the Debug Log)

**The new keys (the words a producer resolves; under DL8 C they are written by the Row 71 follow-up):**

| Key (`contribution` namespace) | Everyday words (unchanged) | Disaster words — Hindi (what members receive — G6) | Disaster words — English |
|---|---|---|---|
| `notify.disaster.cycle_open.body` (only when the commit held a family back — PQ2 A2) | HI *"{family} के परिवार के सहयोग हेतु। इस चक्र का अंशदान {amount} है। जब सुविधा हो, तब योगदान करें।"* / EN *"In support of {family}'s family. This cycle's contribution is {amount}. Contribute when you can."* | *"{family} के परिवार के सहयोग हेतु। इस चक्र का अंशदान {amount} है। जब सुविधा हो, तब योगदान करें। इस कठिन समय में परिवारों के पूल महीने-दर-महीने खोले जा रहे हैं।"* | *"In support of {family}'s family. This cycle's contribution is {amount}. Contribute when you can. At this difficult time, families' pools are being opened month by month."* |
| `notify.disaster.deadline.day_10.subject` | HI *"{pool} — आपका योगदान अभी दर्ज नहीं हुआ है"* / EN *"{pool} — your contribution is not recorded yet"* | *"{pool} — आपका योगदान अभी दर्ज नहीं हुआ है; जब सुविधा हो, तब योगदान करें"* | *"{pool} — your contribution is not recorded yet; contribute when you can"* |
| `notify.disaster.deadline.day_13.subject` | HI *"{pool} — इस चक्र में {days} दिन शेष"* / EN *"{pool} — {days} days remaining in this cycle"* | *"{pool} — आपका पूल अभी खुला है; जब सुविधा हो, तब योगदान करें"* | *"{pool} — your pool is still open; contribute when you can"* |
| `notify.disaster.deadline.day_13.display` | HI *"{date} ({days} दिन शेष)"* / EN *"{date} ({days} days remaining)"* | *"{date}"* | *"{date}"* |
| `notify.disaster.deadline.day_14.subject` | HI *"{pool} — आज इस चक्र का अंतिम दिन है; आपका योगदान {family} के परिवार के सहयोग हेतु अपेक्षित है"* / EN *"{pool} — today is the final day of this cycle; if you're able, please contribute to support {family}'s family"* | *"{pool} — आपका पूल अभी खुला है; यदि संभव हो, तो आप {family} के परिवार के सहयोग हेतु योगदान कर सकते हैं"* | *"{pool} — your pool is still open; if you are able, you can contribute in support of {family}'s family"* |

Wording notes for BigDev's read (Task 0.3): the continuity line uses the house noun *पूल* / *pool* (⛔ a new noun such as "collections" / "सहयोग संग्रह") and
⛔ repeats *सहयोग* (the opening sentence already carries it once); it names ⛔ supporter, so it cannot be read as the colleagues pacing the pools
(`-583` item 1's *"साथियों का सहयोग"* stays the word for support wherever support is named). Day 14 says ⛔ thank-you (G20) and puts *"if you are able"*
on the ASK, ⛔ on a fact (⛔ *"your contribution supports …"* / *"… होगा"*). Days 13 and 14 share *"आपका पूल अभी खुला है"*; the day-14 display
*"आज, {date}"* is what tells the two apart.

**What a member RECEIVES in a window** (push title / body; WhatsApp = *"title. body"*; G19 — the reminder title and *"— due"* are the renderer's
fixed English under DL10 A; `{date}` is the producer's operational date). ⭐ Every member receives the HINDI column today (G6); the English locale
column reaches ⛔ member until LS11 is fixed. Reminders reach only members who have ⛔ yet given or attested (G20).

| Message | Title | Body — Hindi (what members receive) | Body — English locale |
|---|---|---|---|
| Cycle-open (commit held a family back) | *"आपका पूल खुल गया — {pool}"* (unchanged) | the Hindi `notify.disaster.cycle_open.body` above | the English body above, title *"Your pool is open — {pool}"* |
| Cycle-open (window active, ⛔ family held) | unchanged | the everyday body (PQ2 A2) | the everyday body |
| Day 5 | *"Deadline reminder"* | *"{pool} — आपका पूल खुला है; जब सुविधा हो, तब योगदान करें — due {date}"* (unchanged) | *"{pool} — your pool is open; contribute when you can — due {date}"* (unchanged) |
| Day 10 | *"Deadline reminder"* | *"{pool} — आपका योगदान अभी दर्ज नहीं हुआ है; जब सुविधा हो, तब योगदान करें — due {date}"* (+ the day-10 TEXT, unchanged, DL4) | *"{pool} — your contribution is not recorded yet; contribute when you can — due {date}"* |
| Day 13 | *"Deadline reminder"* | *"{pool} — आपका पूल अभी खुला है; जब सुविधा हो, तब योगदान करें — due {date}"* (⛔ countdown) | *"{pool} — your pool is still open; contribute when you can — due {date}"* |
| Day 14 | *"Deadline reminder"* | *"{pool} — आपका पूल अभी खुला है; यदि संभव हो, तो आप {family} के परिवार के सहयोग हेतु योगदान कर सकते हैं — due आज, {date}"* | *"{pool} — your pool is still open; if you are able, you can contribute in support of {family}'s family — due Today, {date}"* |

Unchanged during a window (the registry points at the everyday keys): `notify.cycle_open.title`, `notify.deadline.day_5.*`,
`notify.deadline.day_10.display`, `notify.deadline.day_14.display`. ⚠ ⛔ Word names the disaster, its type or its free-text label (an admin wrote
it, ⛔ tone-reviewed; it may name a place or a cause), counts families, says "claim" / "दावा", thanks the reader (G20), says "the Trust's support" /
"the Trust is supporting" (`-583` item 1 — the support is the COLLEAGUES'), or promises a date.

## Acceptance Criteria

> Written for DL8 C (recommended). Legs marked **[words]** need the `notify.disaster.*` words and the re-pointed registries: they land in the Row
> 71 follow-up under DL8 C, and in THIS story under DL8 A. Under DL8 C the builders' registry choice has ⛔ observable output in this story (both
> registries resolve the everyday words) — ⛔ claim a mutant of it "proven RED" here; the follow-up's [words] legs are its proof.

1. **AC1 — words only (N1, the load-bearing invariant).** Given the same database state and a FIXED clock (`deps.now`), when the cycle-open parent
   fan-out and the deadline-reminder sweep run once with a window active at the Pariwar and once without, then the enqueued child envelopes are
   equal in every field but `disasterFraming` (and the active run ASSERTS `disasterFraming: true` was stamped — else the two runs are equal
   vacuously). Running the CHILD once with each envelope (the parent builds ⛔ alerts), the built `Alert`s are equal in `alert_id`, `pariwar_id`,
   `member_id`, `alert_category`, `time_critical`, `provenance_refs.pool_id`, `created_at`, `created_by_actor`, `payload_data.deadline_at` and
   `payload_data.sms` (present / absent and its contents) — differing at most in `payload_data.body` (cycle-open) or `payload_data.subject` /
   `payload_data.deadline_display` (reminders). A test asserts this field-by-field for cycle-open, each of days 5 / 10 / 13 / 14 (day 10 WITH its
   text block), and a bridged (`timeCritical: true`) cycle-open; a mutant that drops a member, skips a day or flips `time_critical` under a window
   is RED.
2. **AC2 — cycle-open (DL1 A, PQ2 A2).** Given a cycle whose `cycle_freeze_commits` row records a window (`disaster_window_id` set) AND a non-empty
   `held_claim_ids`, when the parent fans out, then every child carries `disasterFraming: true`. A row with `disaster_window_id` set and an EMPTY
   `held_claim_ids`, a no-window row (all three NULL), a missing row, or a failed read ⇒ `false` (the last two with an alarm). The recovery sweep's
   re-run of the same parent stamps the same value (the row is locked after insert). **[words]** a `true` child's push body is
   `notify.disaster.cycle_open.body`, title unchanged; a `false` child's is the everyday body.
3. **AC3 — reminders (DL1 A).** Given a live alert on a send-day, when the sweep runs at `now` with a window ACTIVE at that Pariwar at `now`
   (activated, ⛔ withdrawn, `effective_from ≤ now < expires_at`, ⛔ ended), then that alert's children carry `disasterFraming: true`; a window that is
   pending, withdrawn, scheduled (`effective_from > now`), expired, ended before `now`, or at ANOTHER Pariwar ⇒ `false`. The suppression of members
   who have acted (G20) is unchanged. The day-14 channel `last_day` post is enqueued exactly as today. The disaster reminder registry's every
   entry's `band` equals `selectToneGradientKey(day)` (the card / push coherence test extended to it). **[words]** the subjects are the
   `notify.disaster.deadline.day_{10,13,14}.subject` words, day 13's display is the date with ⛔ countdown, and day 5 / the day-10 display / the
   day-14 display are the everyday words.
4. **AC4 — the reads (DL2 A, DL3 A, DL9 A).** The window is read ONLY in `apps/jobs/src/scheduler/disaster-framing.ts` (`resolveCycleOpenFraming`,
   `resolveReminderFraming`), each in its OWN `withPariwarScope` call, AFTER the fan-out's existing reads; a thrown read returns `false` and calls
   `onAlarm` with the context (caller + alert id) and the Pariwar — and the send proceeds (a test makes each read throw and asserts the same jobs are
   enqueued with `disasterFraming: false`). A child envelope with ⛔ `disasterFraming` field builds exactly as `false`. The commit-row read is ONE
   domain accessor, `getCycleFreezeDisasterHold`, added to the already-allowlisted `packages/domain/src/claim/cycle-freeze-read.ts` (Pariwar bound
   explicitly; reports "⛔ row" distinctly from "a no-window row"). A live-DB spec in `packages/domain/tests/integration/disaster-window/` (rolled-back
   transaction; the `_fixtures.ts` and `throttle.spec.ts` set-ups) proves: (a) `getActiveDisasterWindow` AS THE PRODUCTION JOBS LOGIN'S SHAPE — a role
   created in the transaction `NOLOGIN BYPASSRLS IN ROLE twt_service` and `SET LOCAL ROLE` to it (the pattern of
   `packages/domain/tests/integration/rls/degraded-bridge-sms-switch-policy-regression.spec.ts` AC12), ⛔ `SET ROLE twt_service` (the bare group is
   NOBYPASSRLS and the table is FORCE RLS with policies only `TO twt_app` — it sees ⛔ row, so every "⇒ false" leg would pass vacuously) — for:
   active ⇒ found; pending / withdrawn / scheduled / ended / other-Pariwar ⇒ ⛔ found; `at ≥ expires_at` ⇒ ⛔ found; plus the CONTROL leg: the bare
   `twt_service` group sees ⛔ row; (b) `getCycleFreezeDisasterHold` on a throttled commit that held a claim, a throttled commit that held none, a
   no-window commit, a missing id and another Pariwar's commit — run as the harness's superuser (`twt_service` has ⛔ grant on that table — G22; ⛔
   a login-shape leg for it). The jobs functions are unit-tested with the domain reads mocked (TR3).
5. **AC5 — the templates and the words (DL7 A).** (a) `packages/contracts/src/alerts/disaster-mode-templates.ts` exports the two registries (the
   reminder one `satisfies Record<DeadlineReminderSendDay, ContributionLoopTemplateEntry>`, bands derived), re-exported from `alerts/index.ts`; under
   DL8 C every entry points at the EVERYDAY keys (a test pins that, so the follow-up's re-point is a visible diff). (b) **[words]** the five new keys
   exist in `en` AND `hi` `contribution.json` with the words BigDev approved at Task 0.3 (the table above until then); a copy test resolves EVERY
   disaster key through the REAL `t()` in both locales with the builder's real params (⛔ a transcribed fixture —
   [[feedback_stub_must_call_not_transcribe]]) and asserts ⛔ stray `{` / `}`, ⛔ `₹₹`, ⛔ "claim" / "दावा" / "request for support" / "सहायता का
   अनुरोध", ⛔ "Trust's support" / "Trust is supporting" / "ट्रस्ट का सहयोग" (`-583` item 1), ⛔ "thank" / "धन्यवाद" (G20), ⛔ `{days}` and ⛔
   `{date}` in any disaster SUBJECT (the renderer appends the date after *"— due"*, G19), and the facts of N2 PER KEY — cycle-open body: family +
   amount; day 10: pool + "not recorded"; day 13: pool (+ the date in its display); day 14: pool + family; a rendered-body test in
   `apps/jobs/tests/` (the real builder, then `render` imported from `@twt/channels`, as `contribution-notify-live.test.ts` does — ⛔ a test in
   `packages/channels`, which cannot import `apps/jobs` and is AC6-frozen) asserts the RENDERED day-13 / day-14 bodies, Hindi AND English, equal the
   words table's "what a member receives" rows (the date exactly once); `pnpm microcopy:test && pnpm microcopy:check` is green, and planting
   `URGENT` in one new Hindi AND one new English value turns it RED (revert after).
6. **AC6 — unchanged (N1, N6).** ⛔ Diff to: `contribution-sms-templates.ts` and every `sms.*` value; `channel_post.*` and the announcement-channel
   poster; the confirmed / mismatch / pending-match builders; `contribution-notify.ts` (`fanOutAlert`, `evaluateCostOptimization` inputs,
   `degradedModeActiveFor`); `resolveReminderSuppressions`; `packages/channels` (`render.ts` — DL10 A); the My Pool card contract and
   `apps/mobile`; `apps/api` source (its ONE change is the builder call in `apps/api/tests/integration/announcement-channels.spec.ts` — DL9);
   `claim.json` and any family surface; `packages/domain` behaviour other than the ONE new read `getCycleFreezeDisasterHold`
   (`packages/domain/src/disaster-window/` — comments only, Task 7.3). This also keeps the epic's preserved clauses — nominee identity per matrix
   tier, and Validity Service signals that a member can check at any time — untouched (⛔ code on those paths). The README and the story say 5.7
   is ⛔ active in production (G4) — ⛔ claim it "persists" as a live behaviour.
7. **AC7 — the gate (G8).** `REACH_ALLOWLIST` gains exactly `apps/jobs/src/scheduler/disaster-framing.ts`; `NO_SWITCH_ROOTS` and `NO_MONEY_ROOTS`
   gain it too; `lib.test.ts` keeps its positive control on `apps/jobs/src/disaster-dispatch.ts` UNCHANGED and still RED, and gains (i) a leg that
   the new file is allowed, (ii) a leg that a SIBLING `apps/jobs/src/scheduler/contribution-notify-triggers.ts` naming `disasterWindow` is still
   FOUND (the allowlist is the one file, ⛔ the directory), (iii) a leg that the new file reading `process.env` is FOUND by leg (iii); each new leg's
   mutant is RED. With the new file STAGED (`check.ts` scans `git ls-files` — an unstaged file is silently skipped), `pnpm disaster-mode:test &&
   pnpm disaster-mode:check` (the root scripts; `ci-local.sh` runs the same pair) is green at the tip; the README's "expected extension" paragraph
   becomes "the extension, added by Story 14.2" (what it reads, at which instant, that it decides words only). ⚠ The positive control's TITLE says
   *"(14.2 adds it, with review)"* — keep the test unchanged (its path is still un-allowlisted) and add a one-line comment that 14.2 added a
   DIFFERENT file.
8. **AC8 — the runbook and the docs (DL6 A).** `docs/disaster-window/README.md` gains a section *"What members are told during a window"*: what
   changes (the words of up to four push messages — and, under DL8 C, ⛔ word until the Row 71 follow-up), what does ⛔ (who, when, channels,
   texts, channel posts, the card, eligibility; reminders still reach only members who have ⛔ acted), the sources and instants (DL1), the
   renderer's fixed English frame (G19), that ⛔ close-of-cycle acknowledgement exists (DL5), and the runbook step — ONLY IF the Panel answered PQ2
   A or A2 (until then the section says the step is ⏳ awaiting the Panel): a Pariwar Admin posts a continuity banner through the banners lane
   (tone-reviewed; ⛔ the free-text label; the words approved with PQ2) — under A on confirmation, under A2 when a commit first holds a family
   back — and removes it when the window ends — ⛔ a requirement the system enforces, stated as such. Its *"⛔ change member-facing messages or
   their cadence — Story 14.2"* line is updated to say what 14.2 did (words, ⛔ cadence).
9. **AC9 — records.** Before any code: decision `<DEC>` (author-commit — DL1–DL10 as answered, the Policy meaning AS PROPOSED, Row 71, and under DL8
   A Row 68 leg (f) / under DL8 C the follow-up row); the Panel note (PQ1 + PQ2, from the template, ⛔ sent); roster Row `<ROW>`
   `disaster-window-member-words` with legs (a) the Panel's PQ1 + PQ2 answers and any change they need BUILT, (b) BigDev has read the Hindi (dated
   line — Task 0.3), (c) counsel has reviewed the words (review-scope charter; asked-or-accepted shape as `-419`), (d) a non-author reviewer's
   sign-off for the disaster push templates recorded in `docs/tone-review-checklist.md` § *"Ad-hoc copy-review record (surfaces with no publish
   endpoint yet)"* (Task 8.5 writes the row as OWED, un-attested — in this story, or under DL8 C in the follow-up, as `<DEC>` records), (e) the words landed (under DL8 C: the follow-up; under DL8 A: this
   story). Under DL8 A ONLY, Row 68's closure criteria are amended BY NAME in `<DEC>` — leg (f) *"Row `<ROW>` met"* added and *"ALL FIVE"* →
   *"ALL SIX"* — the way `-597` item 5 added leg (e); ⛔ an unrecorded edit of the row. At the end: `deferred-work.md` items per Task 8.3;
   `14.1-R2-W1` recorded NOT fired and `14.1-CR3-W1` recorded considered-⛔-addressed, each with its reason; the sprint-status ledger.

## Tasks / Subtasks

- [ ] **Task 0 — Preflight (STOP conditions first)** (AC9) — 0.1–0.3, 0.5, 0.6 done 2026-12-17 (Debug Log); 0.4 owed
  - [x] 0.1 `git fetch origin`; `git merge-base --is-ancestor efbd2b84 HEAD` (footgun #11); `git log efbd2b84..origin/main` — READ every new
    decision, routing note and `_bmad-output` diff for a ruling on member words in a window, Row 69's story, or a change to `active.ts`,
    `cycle-freeze-read.ts`, the throttle's commit columns or the gate (footguns #4, #6, #15, #23). READ LIVE: decision top (`<DEC>`), roster top
    (`<ROW>`), `PERMISSION_CATALOG_VERSION` (must stay 72), flags (8), `git worktree list` and every branch's `.decision-log.md` (a peer story can
    take the numbers). ⭐ STOP if a Panel ruling now covers member words in a window — re-plan from it.
  - [x] 0.2 Put DL1–DL10 to BigDev (AskUserQuestion, recommended first); record the answers VERBATIM in the Debug Log; re-read N1–N7, the ACs'
    [words] split and the Policy meaning against them. Any answer marked *"the Panel's if chosen"* (DL4 C, DL5 B) ⇒ a PQ in the note, ⛔ built.
    DL10 B ⇒ re-plan (it changes every reminder's everyday words — the new heading goes into the PQ2 note). DL8 A ⇒ the [words] legs, Task 2 and
    Task 6.3 land in this story, and Row 68 leg (f) is added in `<DEC>`; DL8 C ⇒ Task 0.6 adds the follow-up row. DL1 B or C ⇒ PQ2 A2 is unbuildable (neither reads `held_claim_ids`):
    drop it from the note and re-word PQ2's ONE FACT.
  - [x] 0.3 Put the Hindi table in front of BigDev ([[user_bigdev_reads_hindi_member_copy]]) — EVERY Hindi value beside its English, the wording
    notes, AND the "what a member receives" table (the English frame around the Hindi); record edits verbatim and a dated Row `<ROW>` (b) line.
    ⛔ Write "Hindi reviewed" before they have read it. Any edit re-runs AC5 (b)'s assertions (⛔ `{date}` in a subject; ⛔ "Trust's support";
    ⛔ thanks).
  - [ ] 0.4 Niyamavali: if BigDev says the text is now ready, re-read §3.1 R7(G), §3.3, §1.2, §1.3, §4.5 and update the Policy meaning's check line;
    else leave it as the dated draft read (⛔ backfill).
  - [x] 0.5 WRITE the Panel note `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-<dd>-14-2-member-words-in-a-window.md` from the
    TEMPLATE (plain question, ONE fact, options with honest costs, stakes, trust section, plain English, THEN evidence E1–E4 with re-run commands).
    Its "Blocked" / "If nothing is decided" lines say what DL8 decided: under C, ⛔ window waits on the note; under A, the first real window waits
    on Row 71. The evidence shows the reminder audience (G20), the epic's unmet close-of-cycle line (DL5) and UX Principle #4's *"no penalties under
    grief"* (family-scoped). ⛔ Send it — BigDev sends ([[feedback_shown_to_panel_means_sent]]).
  - [x] 0.6 Governance commits FIRST, on the story branch: decision `<DEC>`; roster Row `<ROW>` (+ Row 68 leg (f) under DL8 A only); under DL8 C a
    `backlog` sprint row for the words follow-up (key minted in `<DEC>`); the note. ⚠ `.decision-log.md` is newest-first — prepend; if the write is
    refused, ask once ([[project_decision_log_writes_user_inserted]]).
- [x] **Task 1 — the template registry** (AC5 (a), AC3)
  - [x] 1.1 `packages/contracts/src/alerts/disaster-mode-templates.ts`: `DISASTER_MODE_CYCLE_OPEN_TEMPLATE_KEYS` and
    `DISASTER_MODE_REMINDER_TEMPLATE_KEYS` (`band: selectToneGradientKey(day)`; `as const satisfies Record<DeadlineReminderSendDay,
    ContributionLoopTemplateEntry>`). Under DL8 C every entry points at the EVERYDAY keys. The [words] shape (this story under DL8 A, the follow-up
    under C): cycle-open `{ titleKey: CYCLE_OPEN_TEMPLATE_KEYS.titleKey, bodyKey: 'notify.disaster.cycle_open.body' }`; day 5 → the everyday entry;
    10 → disaster subject + everyday display; 13 → disaster subject + disaster display; 14 → disaster subject + everyday display. Doc-block: what
    changes, N1, DL7's path variance, DL8's state. ⛔ An identifier or string matching `/disaster[_-]?(window|throttle|budget)/i` in this file (it
    would need the allowlist — G8).
  - [x] 1.2 Re-export from `packages/contracts/src/alerts/index.ts`; extend `packages/contracts/tests/contribution-loop-templates.test.ts` (or a sibling
    `disaster-mode-templates.test.ts`): registry total over the send days, bands equal `selectToneGradientKey`, and the keys each entry points at
    pinned (under DL8 C: the everyday keys). ⚠ Contracts tests sit outside `tsc` ([[project_contracts_tests_outside_tsc]]) — run vitest, ⛔ only
    typecheck.
- [ ] **Task 2 — the words [words]** (AC5 (b)) — this story under DL8 A; the Row 71 follow-up under DL8 C — ⏭ ⛔ DONE HERE: DL8 C (`-599` item 8) moves it to `14-2a-disaster-mode-member-words-switch-on` (gated on Row 71 (a)–(d)); left unchecked on purpose
  - [ ] 2.1 Add the five keys to `packages/i18n/locales/en/contribution.json` and `hi/contribution.json` (alphabetical position as the file keeps
    it; hand-format — Prettier is ⛔ enforced, ⛔ `--write`, [[project_prettier_not_enforced]]); the words are Task 0.3's. ⚠ Hindi `{family}` /
    `{pool}` / `{amount}` / `{date}` tokens must match the English exactly; amounts stay Latin numerals (amendment A2 — `formatCurrency(…, 'en')`).
  - [ ] 2.2 Run the i18n parity / key tests the package already has (`ls packages/i18n/tests`) and the `microcopy` gate; plant `URGENT` in one new
    value per locale ⇒ RED, revert.
- [x] **Task 3 — the reads + the gate** (AC4, AC7)
  - [x] 3.1 `packages/domain/src/claim/cycle-freeze-read.ts`: `getCycleFreezeDisasterHold(db, pariwarId, commitId)` — one row by `commit_id` AND
    `pariwar_id`, returning ⛔ row distinctly from the no-window row, and the held count (`cardinality(held_claim_ids)` or the array length); a
    literal `.limit(1)` (the `domain-accessor-invariants` gate needs `clampLimit` only for a dynamic limit). Exported through the existing
    `claim/index.ts` barrel.
  - [x] 3.2 `apps/jobs/src/scheduler/disaster-framing.ts` per DL2 A: `resolveCycleOpenFraming(deps, pariwarId, cycleId, context)` (⇒ a found row
    with held count > 0) and `resolveReminderFraming(deps, pariwarId, at, context)` (⇒ `disasterWindow.getActiveDisasterWindow(db,
    ids.pariwarId(pariwarId), at) !== null`) — each its own `withPariwarScope`, each catch ⇒ alarm + `false`; ⛔ row ⇒ alarm + `false`. Doc-block:
    N3, N4, DL1, why each read is its own transaction (G10), that it reads ⛔ `'all'` (so `active.ts`'s trigger (a) does ⛔ fire), the gate entry.
  - [x] 3.3 `scripts/disaster-mode-invariant/lib.ts`: the jobs file into `REACH_ALLOWLIST`, `NO_SWITCH_ROOTS`, `NO_MONEY_ROOTS`; `lib.test.ts` legs
    per AC7 with mutants; README per AC7. `git add` the new files, THEN run `pnpm disaster-mode:test` and `pnpm disaster-mode:check` (TR15).
- [x] **Task 4 — the builders** (AC1–AC3)
  - [x] 4.1 `buildCycleOpenAlert` and `buildDeadlineReminderAlert` (`contribution-notify-triggers.ts`) take a REQUIRED `disasterFraming: boolean`;
    choose `DISASTER_MODE_*` vs everyday keys from it BEFORE the single `Alert.parse({ ...envelope(input), alert_category: … })` (TR14 — a pin
    reads the 15 lines above `alert_category: 'alert_published'`); ⛔ other line changes (params, `sms` block, `time_critical`, category — N1).
    Re-grep the call sites (`buildCycleOpenAlert\|buildDeadlineReminderAlert` across `apps` and `packages`) and update each test caller DL9 names.
  - [x] 4.2 `ContributionNotifyChildPayload` gains `readonly disasterFraming?: boolean`; `alertFor` passes `p.disasterFraming ?? false` to both
    builders. ⛔ The pending-match / confirmed / mismatch builders.
- [x] **Task 5 — deciding it at enqueue** (AC2, AC3, AC4)
  - [x] 5.1 `runContributionNotifyParent`: AFTER the candidates read (unchanged, in its own scope call),
    `resolveCycleOpenFraming(deps, pariwarId, p.cycleId, \`cycle_open:${p.alertId}\`)` — its own scope call, ⛔ inside the candidates' callback (a
    throw there rolls the candidates read back and retries the whole fan-out — TR3); stamp `disasterFraming` on every `enqueuePoolBatch` payload.
  - [x] 5.2 `runDeadlineReminderSweep`: once per alert row, AFTER `isDeadlineReminderSendDay` passes and the existing reads,
    `resolveReminderFraming(deps, row.pariwar_id, now, \`deadline_reminder:${row.alert_id}:${cycleDay}\`)`; stamp it on every child of that alert.
    ⛔ Change to the `last_day` post enqueue, the ordering, the limit or the per-alert / per-pool try/catch.
  - [x] 5.3 ⚠ Pool pressure: the extra scope call is serial on the jobs domain pool (`max: 2`) — ⛔ run it in `Promise.all` with another scope call
    ([[project_jobs_pool_two_connection_starvation]]).
- [ ] **Task 6 — tests** (AC1–AC5) — left unchecked on purpose (code review CR2-P5): 6.1 and 6.2 are done; 6.3 (the words' copy test) moved to `14-2a` under DL8 C
  - [x] 6.1 `apps/jobs/tests/contribution-notify-triggers.test.ts` (fake deps, the file's existing pattern, `deps.now` fixed): AC1's field-by-field
    equality for cycle-open (plain and bridged) and each send-day (day 10 with the text block), the Alerts built by running the CHILD with each
    envelope; AC2 / AC3 stamping; AC4's throwing reads; an envelope without the field. ⚠ That file's `@twt/domain` mock spreads the ACTUAL module
    and its `withPariwarScope` stub hands `{ marker: 'db' }` to the callback — the real reads throw on it, so every test would silently take the
    failure path (`false` + an extra alarm) and AC1's "window active" run would equal the "no window" run (VACUOUS). ⇒ mock the framing SEAM with a
    FACTORY: `vi.mock('../src/scheduler/disaster-framing.js', () => ({ resolveCycleOpenFraming: vi.fn(async () => false), resolveReminderFraming:
    vi.fn(async () => false) }))` (an automock returns `undefined`, ⛔ `false`), reset the default in `beforeEach` (`vi.clearAllMocks()` keeps an
    implementation an earlier test set); AC1's active run sets `true` and ASSERTS it was stamped; existing tests that count `onAlarm` calls stay
    unchanged (the default returns `false` WITHOUT an alarm). A separate unit file tests `disaster-framing.ts` itself with `@twt/domain`'s `withPariwarScope`,
    `claim.getCycleFreezeDisasterHold` and `disasterWindow.getActiveDisasterWindow` mocked (one scope call per read; a throw ⇒ `false` + one alarm
    naming the context; ⛔ row ⇒ `false` + alarm). Each new leg's mutant RED (say "proven RED" only for legs
    actually mutated — [[feedback_say_proven_red_only_for_legs_actually_mutated]]).
  - [x] 6.2 The live-DB spec of AC4 in `packages/domain/tests/integration/disaster-window/` (read the harness first — `_fixtures.ts`, `throttle.spec.ts`,
    the degraded-bridge AC12 spec; the live-DB conventions in [[index_ci_and_db_tests]]): ONE rolled-back transaction per test on the test client;
    windows via `seedDisasterActors` / `recordLiveDecision` / `declareWindow` (a recorded decision first and `pariwar_admin`-granted signers —
    `0240` checks them for every actor — TR11); throttled commits as `throttle.spec.ts` makes them; (a) `CREATE ROLE <unique> NOLOGIN BYPASSRLS IN
    ROLE twt_service` + `SET LOCAL ROLE` inside the transaction, then `getActiveDisasterWindow` on the test client for every window state and the
    bare-group control (TR10); (b) `getCycleFreezeDisasterHold` as the superuser (G22). ⚠ ROLE STATE: `throttle.spec.ts`'s `freshScope()` → `enterAppScope` leaves the
    client on `SET LOCAL ROLE twt_app`, and the fixtures' `asOwner` lifts only `twt_app` — so seed every fixture and commit FIRST, then `RESET ROLE`.
    Leg (b) runs as the superuser after that reset (under `twt_app`, RLS would hide the other Pariwar's row and that leg would pass vacuously even
    with the accessor's `pariwar_id` binding removed). Leg (a): `CREATE ROLE` as the superuser, `SAVEPOINT`, `SET LOCAL ROLE <login>`, the reads,
    `ROLLBACK TO SAVEPOINT`, then `SET LOCAL ROLE twt_service` for the control (the AC12 spec's sequence); ⛔ seed after `SET LOCAL ROLE <login>`. ⛔ Call the jobs `resolve*` functions here (they open their
    own connection through `withPariwarScope`, whose `BEGIN … COMMIT … release()` would COMMIT a test transaction handed to it — TR3) and ⛔ import
    the domain fixtures from `apps/jobs` (⛔ precedent; `rootDir: "."` ⇒ TS6059). "Expired" = `at ≥ expires_at`, "scheduled" = `at <
    effective_from` (⛔ clock travel). ⚠ Read `today` from the DB for IST/UTC date windows ([[project_ist_vs_utc_test_date_window]]); test-only DDL
    ⛔ on shared tables ([[project_test_only_ddl_use_pg_temp_clone]]).
  - [ ] 6.3 ⏭ ⛔ DONE HERE — DL8 C moves it to `14-2a-…` with Task 2 (left unchecked on purpose). **[words]** The copy test of AC5 (b) through the real `t()` in both locales, and the RENDERED-body test in `apps/jobs/tests/` (build the
    alert with the real builder, `render` it with `@twt/channels`' export, compare with the "what a member receives" table, Hindi and English — the
    date exactly once; TR13).
- [x] **Task 7 — docs and routing comments** (AC7, AC8)
  - [x] 7.1 `docs/disaster-window/README.md` per AC8.
  - [x] 7.2 `scripts/disaster-mode-invariant/README.md` per AC7.
  - [x] 7.3 `packages/domain/src/disaster-window/active.ts` — the `listActiveDisasterWindows` DELIBERATE block: record that 14.2 landed reading
    PER PARIWAR (`getActiveDisasterWindow`), so trigger (a) has ⛔ fired; ⛔ code change. `events.ts` — ⛔ change needed (its sentence is now true).
    ⛔ Edit `0239` / `0240` (applied migrations are FROZEN, comments included — the `twt_service` re-examination is recorded in the decision instead:
    no dispatcher-own role exists, the jobs login reads through `twt_service`, SELECT only).
- [ ] **Task 8 — the gates and the records** (AC6, AC9) — left unchecked on purpose (code review CR1-P4): 8.1's `ci:local` leg did ⛔ run GREEN (RED 42 / 43 — see 8.1); the other legs are done
  - [x] 8.1 `git diff efbd2b84 --stat` and confirm AC6's ⛔-touched list holds; `pnpm -w typecheck`, the jobs / contracts / i18n / domain unit
    suites, the domain live spec, the gate, `microcopy`, ESLint per package cwd ([[project_eslint_config_per_package_cwd]]); `ci:local` before
    review (ADR-0047 local mirror — read [[index_ci_and_db_tests]] for the known machine-state reds).
    ⚠ **What ran, honestly (code review CR1-P4):** every leg above ran GREEN EXCEPT `ci:local`, which ran ONCE on the dev tree and was RED 42 / 43 (seven
    `apps/admin` tests timing out at 5 s under load 12–17, in a package this story does ⛔ touch); the admin package ALONE and the `test (unit)` job's own
    command GREEN. ⛔ A second full `ci:local` run — before or after the review's patches; ⛔ GitHub `ci.yml`. The box is `[x]` for the legs that ran; ⛔ read it as a green mirror.
  - [x] 8.2 Story Change Log, File List, Completion Notes (what was NOT done and why: texts, channel posts, card, close-of-cycle acknowledgement,
    the banner is a runbook step, and under DL8 C the words).
  - [x] 8.3 `deferred-work.md`: (i) the day-10 text keeps *"Please contribute."* in a window (a DLT registration — re-trigger: Row 40 (a) met, or the
    Panel asks); (ii) the card's countdown vs the softened day-13 push (DL6 cost — re-trigger: a member read of the window); (iii) push copy ignores
    the member's chosen language (G6, the existing LS11 item — cite it, ⛔ a duplicate); (iv) the English reminder frame stays in a window (DL10
    cost — a dated line on the existing 8-8 item, Task 8.4); (v) `twt_service` holds ⛔ grant on `cycle_freeze_commits` while the jobs read it
    (G22 — pre-existing; re-trigger: the production jobs login is provisioned, or any login-shape spec of a jobs read of that table); (vi) the
    epic's *"close-of-cycle framing acknowledges the disaster context dignifiedly"* is ⛔ met (DL5 A — re-trigger: a close-of-cycle message to
    contributors is built, or the Panel asks).
  - [x] 8.4 `14.1-R2-W1`: a dated line "NOT fired by Story 14.2" (SELECT only, ⛔ INSERT). `14.1-CR3-W1`: a dated line "CONSIDERED by Story 14.2,
    ⛔ addressed" (14.2 calls the active read unchanged and returns a boolean to jobs; it adds ⛔ staff surface where a Pariwar name would show).
    The 8-8 "HARDCODED ENGLISH scaffolding" item: a dated line that 14.2's disaster subjects are written for the frame and the frame stays (DL10).
  - [x] 8.5 `docs/tone-review-checklist.md` § *"Ad-hoc copy-review record (surfaces with no publish endpoint yet)"*: a row for the five disaster
    push keys (en + hi), reviewer and date ⏳ OWED, un-attested (the 11b.4 precedent) — Row `<ROW>` (d) is met only when a non-author reviewer fills
    it. (Under DL8 C the words land in the follow-up, so this row may be written there instead — say which in `<DEC>`.)
  - [x] 8.6 Sprint-status: row → `review` and ONE combined ledger entry (safe prepend — [[project_sprint_status_safe_prepend]]; cite by row block,
    ⛔ line).

### Review Findings

`bmad-code-review 14.2` (BigDev), 2026-12-17, branch diff `origin/main...33ea4b52` (`efbd2b84` = the story's `baseline_commit`; 23 files, +2154 / -25; code, tests and gate 15 files, +894 / -21), whole diff in one pass, three layers (Blind Hunter, Edge Case Hunter, Acceptance Auditor + the AI-6-5 checklist lens). 31 raw findings -> 24 after merging duplicates: 0 decision-needed, 8 patch, 1 defer, 15 dismissed. Triage read the code at each location; severity is the reviewer's, not the layers'. The Panel-routing gate (template section 0) was applied first: nothing here is about what members are told or owed, so nothing is routed. **All 8 patches APPLIED 2026-12-17 (BigDev: "Apply every patch") — the code, tests and gate are COMMITTED as `a458158a` (BigDev: "commit and then re-run"); the records are the commit after it.** Where each landed: P1 the gate matcher `WINDOW_IDENTIFIER` + a `lib.test.ts` `(ii)` / `(ii-b)` pair + the gate README; P2 the contracts test header, the WIRING legs in `contribution-notify-triggers.test.ts` (leg (c) WAS built here and did ⛔ move to `14-2a`) and the Debug Log correction (MJ9 and four siblings KILLED; ML4 still survives); P3 the two AC4 real-throw legs, the alarm-sink leg, the two TR3 scope-depth legs and the live-spec leg's title; P4 Task 8 / 8.1, the File List, the Change Log (v1.5); P5 Row 71 (a)'s dated line and the Policy-meaning paragraph; P6 roster Row 26's and Row 71 (e)'s dated lines and `14.2-D-5`; P7 `alarmOf` in `disaster-framing.ts`; P8 the parent's info line and the sweep's TICK counter (a log, ⛔ a durable store; made per-alert at round 2, CR2-P3). Each new leg proven RED by an applied mutant (see the Debug Log) [CORRECTED at round 2 (CR2-P5): the sweep's TR3 leg and the jobs end-to-end sink leg were proven RED only at round 2; the four siblings are "the four the review named", ⛔ "recorded as surviving" — `2026-12-17f` recorded only MJ9 and ML4]. ⛔ Re-run: the live domain spec, `ci:local`, GitHub CI.

**Confirmed by the review (what held):** the window changes words only (candidates are read before the framing read and nothing filters on it; the registries swap i18n keys and nothing else); a failed read falls back to the everyday words plus an alarm; the build is dark (no locale diff, both registries on the everyday keys); the gate extension is exactly one file in each of the three lists; tenant binding holds (a cross-Pariwar commit id reads `missing`); redelivery is covered by construction (the commit row is locked after insert, the per-member claim key is the day or `cycle_open`).

- [x] [Review][Patch] **The gate cannot see `getCycleFreezeDisasterHold`, so "ONE `apps/jobs` file reads a window" is half enforced** (medium; blind + edge, proven). `WINDOW_IDENTIFIER` (`/disaster[_-]?(window|throttle|budget)/i`) and `DISASTER_WINDOW_NAME` match none of `claim.getCycleFreezeDisasterHold` / `CycleFreezeDisasterHold`. `lib.test.ts` (the Story 14.2 AC7 block) plants that accessor as the THIRD line of its `READS` fixture and expects `['reach','reach']` — the two findings come from the import and the `getActiveDisasterWindow` line, so the new read is unflagged and the test encodes the blind spot. A second `apps/jobs` file calling the accessor, or the allowlist entry dropped, leaves the gate green. Fix: add the accessor name to the identifier matcher(s) (the three domain files that define / export it are already in `REACH_ALLOWLIST` / `NO_SWITCH_ROOTS` / `NO_MONEY_ROOTS` — re-check each after the change), add a `lib.test.ts` leg planting the accessor in a sibling jobs file that must be found, and make the existing fixture assert all three lines. [scripts/disaster-mode-invariant/lib.ts — `WINDOW_IDENTIFIER`, `DISASTER_WINDOW_NAME`; lib.test.ts — the 14.2 (AC7) block]
- [x] [Review][Patch] **Nothing proves the builders choose the disaster registry, and the record understates what survives** (medium; blind + auditor, closure honesty, family 10). Under DL8 C every `DISASTER_MODE_*` entry equals the everyday key, so a swapped ternary, a child that hard-codes `false`, a child that never passes the flag, or a builder that ignores `input.disasterFraming` all produce identical words and no test can fail. The ledger line and Change Log v1.4 name TWO survivors (MJ9, ML4); at least these four more survive, and the Debug Log mentions the key-choice blind spot only inside the MJ9 bullet. Worse, `packages/contracts/tests/disaster-mode-templates.test.ts` (header) says the jobs-suite proves "that the jobs pick these registries" and no jobs test references `DISASTER_MODE_*`. Fix: (a) correct that comment to say the proof does not exist yet and is owed by `14-2a`; (b) append a dated line naming the surviving mutants beside MJ9 / ML4 in the Debug Log and Change Log (append, ⛔ edit the ledger line); (c) add a wiring leg in `contribution-notify-triggers.test.ts` that makes the two registries DISTINGUISHABLE for the test (a `vi.mock` of the contracts registry pointing the disaster entry at another real key) and asserts the child's built text follows `disasterFraming` — if that proves heavier than it looks, (a) and (b) alone close the honesty gap and (c) moves to `14-2a`'s first task, said so. [packages/contracts/tests/disaster-mode-templates.test.ts; apps/jobs/tests/contribution-notify-triggers.test.ts; the story's Debug Log + Change Log]
- [x] [Review][Patch] **Two test names overclaim, and the ordering leg does not pin TR3** (low-medium; blind + auditor). (1) "AC4 — a framing that resolved `false` after a failed read still enqueues every child" mocks the seam to `false` and asserts the fan-out — nothing throws in it, so it is the plain `false` case; AC4 asks for a read that throws with the same jobs enqueued and `disasterFraming: false`. (2) The order leg compares `listCycleBindingCandidates.invocationCallOrder < resolve*Framing.invocationCallOrder`; a framing call placed INSIDE the candidates callback would still pass, so TR3 ("own scope call, not inside the candidates callback") is unpinned. (3) `framing-reads.spec.ts` leg "withdrawn => not found" cannot fail on `withdrawn_at IS NULL` (`activated_at IS NOT NULL` already excludes it) — recorded as `14.2-D-7`, but the name still overclaims. Fix: add one leg per caller (parent, sweep) that uses the REAL resolver with a pool whose `connect` rejects and asserts the same children are enqueued with `disasterFraming: false` and one alarm; pin TR3 by asserting the framing call is NOT made while the candidates callback runs; rename leg (3) to what it proves. [apps/jobs/tests/contribution-notify-triggers.test.ts; packages/domain/tests/integration/disaster-window/framing-reads.spec.ts]
- [x] [Review][Patch] **Task 8.1 reads as if `ci:local` passed, the Task 8 box disagrees with its children, and the File List is short** (low-medium; auditor, closure honesty). 8.1 is `[x]` and includes "`ci:local` before review", but `ci:local` was RED 42/43 (admin 5 s timeouts only; the admin package alone and the unit job alone GREEN; no second full run). Task 8 is `[ ]` with 8.1-8.6 all `[x]` and no "left unchecked on purpose" note (Task 2 and 6.3 have one), while Change Log v1.4 and the commit message say "Tasks 1, 3-8 [x]". The File List omits `.decision-log.md`, `docs/launch-gate-inventory/inventory-roster.md` and the Panel note, all in the diff; Change Log row 1.4 sits before 1.3. Fix: annotate 8.1 with what actually ran; tick Task 8 or say why not; add the three files; reorder the row. [this story file — Tasks 8 / 8.1, File List, Change Log]
- [x] [Review][Patch] **Row 71 (a) is "MET (ruled)" on "the words as put", and Decision `-600` itself calls that part the session's reading** (low-medium; blind + auditor, closure language). `-600`'s "How much to trust this entry" says item 3 (the words as put are ruled with A2) "is the session's reading of an option that names *the gentler words*, ⛔ a separate answer on the words". The Panel note's A2 option does name the gentler words and the note's tables show them, so (a) MET is defensible — but (a) feeds the go-live gate, and the caveat is not on the row or in the story's Policy-meaning section, which says RULED. Fix: carry `-600`'s own sentence onto Row 71 (a)'s dated line and onto the Policy-meaning paragraph (append; the closure-criteria text stays unedited — the house style is dated lines that supersede). [docs/launch-gate-inventory/inventory-roster.md — Row 71 (a); this story — Policy meaning]
- [x] [Review][Patch] **The grant gap behind the cycle-open read is not tied to a go-live row** (low; blind + auditor). `getCycleFreezeDisasterHold` reads `cycle_freeze_commits`; `twt_service` holds no grant on it and the live-DB harness is a superuser, so nothing in CI shows the production jobs login can read it (`14.2-D-5`, honest and accurate). The dependency is PRE-EXISTING and fail-safe (the existing close-cycle alert and the deadline sweep already read the table; this read falls back to the everyday words plus an alarm), and a migration was ruled out (`-599` item 8) — so this is NOT a defect in the build. The leak is that the A2 line (the one new thing the Panel ruled members are told) can never reach anyone if the login cannot read the table, and Row 71 (a)-(e) could all be met with `14-2a` switching words on regardless. Fix: append a dated line to roster Row 26 `jobs-db-role` (the "joins this row's list" pattern: one more read of `cycle_freeze_commits` on the jobs login) and a one-line pointer from Row 71 (e) and `14.2-D-5` to it. No criterion is edited; no grant is made here. [docs/launch-gate-inventory/inventory-roster.md — Row 26, Row 71 (e); deferred-work.md — `14.2-D-5`]
- [x] [Review][Patch] **A throwing alarm sink breaks "never throws"** (low; blind + auditor). Both resolvers call `alarm(...)` INSIDE their `catch`; if the injected `onAlarm` throws (a paging transport failing once real alerting is wired), the resolver throws, and neither `runContributionNotifyParent` nor `runDeadlineReminderSweep` guards the call — a framing blip becomes a skipped fan-out or a skipped alert, which N3 / DL3 A rule out. The default sink (`console.warn`) cannot throw, so it is latent today. Fix: call the sink through a one-line guard that swallows its own throw (fall back to `console.warn`), plus one leg with a throwing `onAlarm`. [apps/jobs/src/scheduler/disaster-framing.ts — `alarmOf`, both `catch` blocks]
- [x] [Review][Patch] **The framing decision is not logged anywhere durable** (low; edge). The answer is stamped only in queue job payloads (which are purged); the parent's and the sweep's `console.info` lines do not carry it. After `14-2a`, the only trace of "which words did this cycle / reminder use" is the failure alarm. Fix: add `disasterFraming` to the two enqueue info lines. Words-only (N1) — it changes no behaviour. [apps/jobs/src/scheduler/contribution-notify-triggers.ts — `runContributionNotifyParent` and `runDeadlineReminderSweep` info lines]
- [x] [Review][Defer] **A cycle-open framing read that fails once cannot be repaired, and it covers every member of the Pariwar** (edge, proven) — deferred, decided: `-599` DL3 A rules a failure is the everyday words plus an alarm, ⛔ a retry, and today it costs nothing (dark, DL8 C). It becomes a real cost only when `14-2a` switches the words on: one blip then costs the whole Pariwar's cycle-open the Panel-ruled line, with no later chance (the per-member claim key is the cycle). The commit row is locked after insert, so one bounded in-process retry would be safe. Entered as `14.2-CR1-W1` with a re-trigger at `14-2a`'s Task 1 — ⛔ a change to DL3 A here ([[feedback_supersede_never_reinterpret]]). [apps/jobs/src/scheduler/disaster-framing.ts — `resolveCycleOpenFraming`]

**Dismissed (15), with the reason, so a later reader does not re-raise them:** per-alert reminder read without a within-tick cache (cost 4 in `-599`, accepted; the comment forbids a cache because `ended_at` can move); no timeout on a hung read (the same exposure as every read in these two sweeps — the pool's, not this story's); cycle-open and reminders use different predicates, and the in-app notice is a person-run step (PQ2 A2 and DL1 A as ruled — each message true when sent); a story in `review` that delivers no FR-98 behaviour and a window that can be declared before the words (`-599` DL8 C, Row 68 amended, BigDev); the tone-review row and the Hindi sign-off weaker than implied (recorded un-attested, Row 71 (b) is BigDev's read of the note's table and (d) is OPEN); alarm design cannot tell a defect from an outage (the two messages say which; one alarm per failure is the intent); `disasterFraming` optional on the child payload (an old queued job must read as `false` — N3, and tested); ledger line length and the `ci:local` RED (disclosed; the substance is in the Task 8.1 patch above); the reminder framed at the sweep's `now` for a child delivered later (decided at enqueue by N5); the gate's legs (iii) / (iv) tests "thin" (the legs exist, the new file is held to both, verified); `disaster-mode-templates.ts` naming and four hand-copied entries (DL7 A recorded; the equality test is the single-source check); JS clock vs database clock for the window instant (the sweep's `now` drives every other read in it); the framing read running with zero candidates (unproven reachable; one cheap transaction, no change to any word); the Policy-meaning sentence in the present tense while the build is dark (`docs/disaster-window/README.md` states today's truth plainly); the "recovery sweep re-run stamps the same value" has no test (holds by construction — the locked commit row; a test over a mocked seam would be vacuous).

#### Review Findings — round 2 (the review of the patches, `bmad-code-review 14.2` re-run, 2026-12-17)

Branch diff `33ea4b52..6316fbf0` (the round-1 patches: code `a458158a`, records `6316fbf0`; 13 files, +326 / -24; code, tests and gate 9 files, +266 / -20), three layers again. About 31 raw findings -> 17: 0 decision-needed, 6 patch, 2 defer, 9 dismissed. The Panel-routing gate was applied first: nothing here is about what members are told or owed. **Held:** all 8 round-1 patches are delivered as described; N1, DL3 A (no retry, no skip, no delay) and the dark build (DL8 C) hold; no round-1 dismissal is re-opened; the gate's widened matcher flags no file that must stay clean (every file carrying the accessor name is allowlisted, a test file, or markdown); the `redirected` helper reaches the module instance the builders read, and restores in `finally`; the new real-resolver legs are not vacuous. **All 6 patches APPLIED 2026-12-17 (BigDev: "Apply every patch") — the code, tests and gate COMMITTED as `2edf1b9f` (BigDev: "commit and open PR"); the records are the commit after it.** Where each landed: P1 the three WIRING legs (6 tests) in `contribution-notify-triggers.test.ts`; P2 the AC4 legs and this file's `@twt/domain` mock; P3 `runDeadlineReminderSweep` (the counter after the enqueue loop, one `deadline-reminder-framed` line), the parent's comment, three legs; P4 `try` / `finally` on every new spy; P5 this story's Task 6, v1.4 row, Debug Log, Policy-meaning paragraph and Change Log v1.6, roster Row 26, `14.2-D-5`'s pointer, ledger `2026-12-17h`; P6 the comment on `DISASTER_WINDOW_NAME` and `lib.test.ts` `(ii-c)`. Every new or changed leg proven RED (the round-2 Debug Log bullet). ⛔ Re-run: the live domain spec, `ci:local`, GitHub CI.

- [x] [Review][Patch] **The WIRING legs prove one key per registry and one send day, and the child leg asserts "differs", not "equals"** (medium; blind + edge + auditor). Cycle-open: only `bodyKey` is redirected, so a builder that takes the body from the disaster entry and the title from the everyday one passes. Reminder: only day 13's `subjectKey` — the `displayKey`, and days 5 / 10 / 14, are never redirected, so a hard-coded `[13]` index or a wrong display key passes. The child leg asserts `.not.toBe(everydayBody)`, which an empty string or a placeholder also satisfies (the builder-level legs correctly use `toBe`). The records say two of the five named mutants (a reminder builder that ignores the flag; a child that never passes the flag) were not applied, only their siblings. The contracts test header says "the second IS proven" — true only for what is covered. Fix: loop the four send days (redirect each day's `subjectKey` at another real subject), redirect day 13's `displayKey` and the cycle-open `titleKey` too, make the child leg assert `toBe` the redirected text, then APPLY the two missing mutants and record all of them. [apps/jobs/tests/contribution-notify-triggers.test.ts — the three WIRING legs; the Debug Log]
- [x] [Review][Patch] **The "real throw" legs rely on an incidental TypeError, and "ONE alarm" is filtered** (medium; blind + edge). The two AC4 legs let the real resolver call the real `claim` / `disasterWindow` reads on the stubbed `{ marker: 'db' }` handle, which throws only because that handle has no query builder — the exact trap the file's header says made the seam mock necessary. If the stub ever gains a builder, the legs change meaning and still pass. The alarm count is taken after `filter(m => m.includes('disaster-framing'))`, so a second, differently worded alarm is dropped, and the total is never asserted. Fix: add the two domain reads (`claim.getCycleFreezeDisasterHold`, `disasterWindow.getActiveDisasterWindow`) to this file's `@twt/domain` mock as `vi.fn()`s, reject them with a NAMED error in the real-resolver legs, assert the alarm text carries that error, and assert the TOTAL `onAlarm` call count is 1. [apps/jobs/tests/contribution-notify-triggers.test.ts — `runParent('real')` / `runSweep('real')` and the two AC4 legs]
- [x] [Review][Patch] **The sweep counter counts an alert that sent nothing, and the info lines are called a "durable trace" and cannot say which alert** (low-medium; blind + edge + auditor). `if (disasterFraming) disasterFramedAlerts += 1` runs right after the resolver, so an alert with no candidate pools, or whose every enqueue failed, still counts as "sent in the gentler words". The line is an aggregate (the finding asked for the per-alert answer), the comment calls stdout logging "the one durable trace", and `disasterFraming: false` is the same value for "no window", "no held family" and "the read failed" (only the alarm, which carries the alert id, tells the last apart). Fix: count an alert only once at least one pool is enqueued; log one `info` line per alert that WAS framed (alert id, send day); reword the comments to "a log line, not a durable store; `false` includes a fallback — the alarm names it". [apps/jobs/src/scheduler/contribution-notify-triggers.ts — `runDeadlineReminderSweep`, `runContributionNotifyParent`; their tests]
- [x] [Review][Patch] **The new tests restore their `console` spies after the assertions, not in `finally`** (low; edge). One failed assertion leaves `console.warn` / `console.info` silenced for the rest of the file (`beforeEach` only clears calls), so a later failure reads as a different one. Fix: `try` / `finally` around the spy in every new leg that spies. [apps/jobs/tests/contribution-notify-triggers.test.ts, apps/jobs/tests/disaster-framing.test.ts — the round-1 sink, info-line and AC4 legs]
- [x] [Review][Patch] **Closure honesty in the round-1 records** (low-medium; auditor + blind). (a) "Each new leg proven RED by an applied mutant" is claimed for the sweep's TR3 leg, but only the parent's framing call was moved inside a scope call; and the unguarded-sink mutant was run BEFORE the jobs end-to-end sink leg existed, so "3 legs RED" is the old count (reading says 4) — run both now and record the true numbers. (b) The ledger, Change Log v1.5 and the Debug Log say the four siblings were "recorded as surviving"; `2026-12-17f` recorded only MJ9 and ML4 — reword to "the four the review named". (c) Change Log v1.4, the dev-complete ledger and its commit message still say "Tasks 1, 3-8 [x]", and Task 6 is `[ ]` with no "left unchecked on purpose" note (only 6.3 says why) — annotate both, appending, never rewriting the old claim. (d) The gate count is stated on two bases (dev log "30 / 30" = `lib.test.ts` only; now "36 / 36" = 31 + 5 in `ci-wiring.test.ts`) — say so. (e) The P8 "where it landed" text does not say the sweep's line is a tick counter, and P2 says "(c) was built, ⛔ moved" where it was built and did not move — reword both. (f) The Row 26 line asserts the grant facts and says "since Story 8.8" — the jobs' first read of `cycle_freeze_commits` is `apps/jobs/src/assignable-roster.ts` (Story AI-7-2); add "read from the migrations at `33ea4b52`, 2026-12-17" and fix the story reference. (g) The Policy-meaning paragraph lists (b) among the checks that "still stand" while (b) is MET on the note's table — say (b) was BigDev's read of the note's table, not of the final strings. [the story file; sprint-status ledger `2026-12-17g`; inventory-roster.md — Row 26; deferred-work.md — `14.2-D-5`]
- [x] [Review][Patch] **Leg (ii)'s matcher was left alone and the record does not say why** (low; blind + auditor). Round 1's finding said "matcher(s)"; only `WINDOW_IDENTIFIER` changed, so `DISASTER_WINDOW_NAME` (leg ii, used for prohibited roots and text scans) still misses the accessor. This is safe by construction — a file under a prohibited root is also outside `REACH_ALLOWLIST`, so leg (i) finds it first — but nothing says so, and a reader sees an inconsistency. Fix: a comment on `DISASTER_WINDOW_NAME` saying exactly that, and one `lib.test.ts` leg planting the accessor under a prohibited root and asserting it is FOUND. [scripts/disaster-mode-invariant/lib.ts, lib.test.ts]
- [x] [Review][Defer] **Every alarm site outside the framing resolvers is still unguarded against a throwing or async-rejecting sink** (edge + auditor) — deferred, pre-existing and dormant: `boot.ts` leaves `onAlarm` unwired (it logs), so no such sink exists today; the sweep's per-alert `catch` alarm and the parent's own alarms predate this story. The round-1 guard closes the class only for the framing resolvers, as its comment says. Entered as `14.2-CR2-W1` with a re-trigger when real alerting is wired to `onAlarm`. [apps/jobs/src/scheduler/contribution-notify-triggers.ts — `runDeadlineReminderSweep` catch, `runContributionNotifyParent`]
- [x] [Review][Defer] **Leg (i) does not scan template-literal head / middle / tail text, and it matches by name, not by module path** (edge) — deferred, pre-existing class: the README already lists run-time-built names as "not seen"; a computed key such as ``claim[`getCycleFreezeDisasterHold${''}`]`` or a namespace import of `claim/cycle-freeze-read` consumed through `Object.values` evades the gate for EVERY window name, not just the new one. A deliberate evasion, nothing in the repo does it. Entered as `14.2-CR2-W2` with a re-trigger at the next time the gate is extended. [scripts/disaster-mode-invariant/lib.ts — `findModuleUses`]

**Dismissed (9), with the reason:** a throwing sink degrades to `console.warn`, the channel it protects, and `String(err)` of an exotic throwable can itself throw (the guard matches the default sink; real throws are Errors); `redirected` depends on the registries staying un-frozen and a typo'd key restores `undefined` (the control legs would fail loudly if the redirect did not take; no such key exists); a timed-out test's `finally` could run during the next one (the bodies are fully mocked and resolve in microtasks; `fileParallelism` is off); Row 71's new line "re-opens a ruling" (it carries `-600`'s own sentence and edits no criterion — round 1's P5); `14.2-CR1-W1`'s re-trigger "comes after harm" (its re-trigger is `14-2a`'s FIRST task, which precedes the switch-on); the overloaded `⛔` glyph (the story header defines the register: `⛔` negates the word it precedes, so "⛔ Re-run" means not re-run); Task 8.1 staying `[x]` (round 1's P4, the house convention: the box is for the legs that ran, with the note); the contracts header citing a test file by name (the contracts package cannot enforce it; the legs now carry the claim); the `/i` flag matching a lowercase `cyclefreezedisasterhold` in unrelated strings (no such string exists).

## Dev Notes

### Traps

- **TR1 — the gate's positive control.** `lib.test.ts` plants `apps/jobs/src/disaster-dispatch.ts` and EXPECTS it to be found. ⛔ Name your file that,
  and ⛔ allowlist `apps/jobs/src/` or `apps/jobs/src/scheduler/` as a directory — the control (and AC7 (ii)) must stay RED.
- **TR2 — the reach regex is broad.** An identifier like `disasterWindowActive`, a plain string `'disaster_window'` or a template literal WITHOUT
  `${}` naming it, in any non-allowlisted file (the triggers file included), fails leg (i). ⚠ A template literal WITH `${}` is ⛔ scanned (a gate gap
  — `findModuleUses` reads plain strings and no-substitution templates only): ⛔ rely on it; keep every window name inside the one allowlisted file
  regardless. Name the payload field `disasterFraming` and the log prefix `[jobs] disaster-framing` (neither matches).
- **TR3 — a read error inside a shared transaction; a scope call over someone else's transaction.** Putting either read inside the parent's
  existing `withPariwarScope` callback means its error rolls back and FAILS the candidates read — the whole fan-out throws and retries (a DELAY,
  against N1/N3): own scope call, or a SAVEPOINT. And `withPariwarScope` runs `BEGIN … COMMIT … release()` on whatever client its pool hands
  out — given a test's open client it COMMITS the test's transaction and releases a client the test still owns; ⛔ pass it an adapter over a test
  client (AC4's live spec calls the domain reads on the test client instead).
- **TR4 — the cycle-open source is the cycle's COMMIT ROW, ⛔ a re-derivation.** `getCycleFreezeDisasterHold` reads what the throttle recorded at the
  commit's one instant (G21); ⛔ call `getActiveDisasterWindow` at `committed_at`, at the alert's `published_at` or at `now` for a cycle-open. A
  window activated after the commit, or a commit that held no family back, does ⛔ frame that cycle's opening message — tested (AC2).
- **TR5 — `ended_at` can move.** A superseding confirm REWRITES the old window's `ended_at` to `greatest(now, new.effective_from)` (`-594` / 14.1
  v1.2). The reminder read at the sweep's `now` sees the window as it is then; ⛔ write logic that caches "active" across alerts or ticks.
- **TR6 — `t()` throws on a missing key or param.** The day-13 disaster DISPLAY uses `{date}`, ⛔ `{days}`; ⛔ disaster SUBJECT uses `{date}` or
  `{days}` (G19). The builder's params object carries `pool` / `family` / `days` / `date` (reminders) and `pool` / `family` / `amount`
  (cycle-open), so an extra param is harmless but a MISSING token in either locale is a 500-class failure for the whole child job. The real-`t()`
  copy test is the guard (AC5 (b)).
- **TR7 — Hindi tokens.** A Hindi value whose `{family}` is spelled differently, or that adds `₹` before the pre-formatted `{amount}` (*"a literal ₹
  would ship ₹₹"*), passes typecheck and ships broken copy. The copy test asserts ⛔ `₹₹` and ⛔ stray braces in both locales.
- **TR8 — the microcopy gate is a regex floor, ⛔ a tone review.** Green proves only that no listed pattern matched
  ([[feedback_gate_scope_semantic_coverage]]); the human sign-off is Row `<ROW>` (d).
- **TR9 — fixtures.** `disasterFraming` becomes a required builder input (DL9 A): every direct builder call — the three test files DL9 names,
  `apps/api`'s spec included — must pass it. ⛔ Make it optional to quiet the compiler.
- **TR10 — the role the read runs as.** The live-DB harness connects as a superuser; production jobs connect as a BYPASSRLS login that inherits
  `twt_service`. ⛔ Model it with `SET ROLE twt_service`: the NOLOGIN group is NOBYPASSRLS and the window table is FORCE RLS with policies only
  `TO twt_app`, so the group sees ⛔ row — every "⇒ false" leg passes vacuously and "active ⇒ true" goes RED. Create the login shape inside the
  test's transaction (`CREATE ROLE <unique> NOLOGIN BYPASSRLS IN ROLE twt_service` + `SET LOCAL ROLE`, as the degraded-bridge AC12 spec does —
  footgun #83 (b) is this trap) and keep the bare-group leg as the CONTROL (AC4). ⚠ This shape cannot be used for `cycle_freeze_commits`:
  `twt_service` has ⛔ grant there (G22), so that read is proven as the superuser and the gap is a deferred item.
- **TR11 — 0240 checks signers for every actor.** A fixture that inserts a window directly without a recorded decision and `pariwar_admin` grants
  for its signers is refused by the database — use `packages/domain/tests/integration/disaster-window/_fixtures.ts` (`seedDisasterActors`,
  `recordLiveDecision`, `declareWindow`); and a commit row naming a window needs that window (FK `cycle_freeze_commits_disaster_window_fk`) — make
  throttled commits the way `throttle.spec.ts` does.
- **TR12 — the words are PROPOSED.** ⛔ Write "approved", "ratified" or "reviewed" anywhere (code doc-block, README, i18n `$comment`, PR text) until
  the Row `<ROW>` leg that says so is recorded ([[feedback_record_unattested_no_backfill]]).
- **TR13 — the English frame (G19).** The renderer appends *"— due {deadline_display}"* to every reminder subject and titles it *"Deadline
  reminder"*. A disaster subject carrying `{date}` renders the date TWICE; a subject that ends in a full stop renders *"…. — due …"*. Write subjects
  as one clause, test the RENDERED body in `apps/jobs/tests/` (AC5 (b)), and ⛔ edit `render.ts` under DL10 A.
- **TR14 — a source pin on the cycle-open builder.** `apps/jobs/tests/alert-published-producers.test.ts` excuses `buildCycleOpenAlert` only if
  `...envelope(input)` appears within the 15 lines above `alert_category: 'alert_published'`. Keep ONE `Alert.parse({ ...envelope(input),
  alert_category: 'alert_published', … })` and pick the keys BEFORE it — ⛔ a key-selection block between the two lines, ⛔ two `Alert.parse`
  branches.
- **TR15 — the gate scans TRACKED files.** `scripts/disaster-mode-invariant/check.ts` scans `git ls-files`; run before `git add`, a new file is
  silently skipped and the check is green over nothing. Stage the new files first (Task 3.3).

### Architecture compliance

- Epic 8 owns trigger logic + copy templates; Epic 5 owns delivery (the Epic 8 header) — this story touches only Epic 8's triggers and templates and
  leaves `fanOutAlert` (Epic 5) untouched.
- Render is a pure function of the immutable payload (Story 8.8 AC) — N5.
- The disaster-window invariant (14.1): disaster mode *"modifies communication pacing, queue rollover semantics, and operational urgency framing
  only"* and must ⛔ suspend consent / validity / audit — this story is FRAMING only; it writes ⛔ row, ⛔ audit line, ⛔ event.
- Multi-tenancy: every read binds `pariwar_id` explicitly on the BYPASSRLS service pool (`active.ts` header); ⛔ cross-tenant read.

### Library / framework

⛔ New dependency. Drizzle, pg-boss, Vitest, the repo's `t()` and the domain barrel are used exactly as the neighbouring code uses them — copy the
call shapes from `contribution-notify-triggers.ts` and `active.ts`, ⛔ from memory.

### File structure

- NEW: `packages/contracts/src/alerts/disaster-mode-templates.ts`; `apps/jobs/src/scheduler/disaster-framing.ts` and its unit test file;
  `packages/domain/tests/integration/disaster-window/<name>.spec.ts` (AC4's live spec); (optional)
  `packages/contracts/tests/disaster-mode-templates.test.ts`; the Panel note. **[words]** a rendered-body test in `apps/jobs/tests/`.
- UPDATE: `packages/contracts/src/alerts/index.ts`; `packages/domain/src/claim/cycle-freeze-read.ts` (`getCycleFreezeDisasterHold`);
  `apps/jobs/src/scheduler/contribution-notify-triggers.ts`; `apps/jobs/tests/contribution-notify-triggers.test.ts`;
  `apps/jobs/tests/alert-sms-send-live.test.ts` and `apps/api/tests/integration/announcement-channels.spec.ts` (the builder's new required input
  only — DL9); `scripts/disaster-mode-invariant/{lib.ts,lib.test.ts,README.md}`; `docs/disaster-window/README.md`;
  `docs/tone-review-checklist.md` (the owed row); `packages/domain/src/disaster-window/active.ts` (comment only); `.decision-log.md`;
  `docs/launch-gate-inventory/inventory-roster.md`; `_bmad-output/implementation-artifacts/deferred-work.md`; `sprint-status.yaml`.
  **[words]** `packages/i18n/locales/{en,hi}/contribution.json`.
- ⛔ TOUCH: AC6's list (`packages/channels` included — the render test lives in `apps/jobs`); migrations `0239` / `0240`.

### Testing standards

Unit with fake deps for the stamping and N1 equality (the framing seam mocked with a factory — Task 6.1), and a fake-pool unit file for
`disaster-framing.ts`; one domain live-DB spec for the two reads (window states under the login shape; the commit-row read as superuser); the gate's
`lib.test.ts` legs with mutants; **[words]** the real-`t()` copy test in both locales, the rendered-body test, `microcopy` planted-violation sanity.
Name what each green proves and what it does ⛔ ([[feedback_gate_scope_semantic_coverage]]) — under DL8 C, ⛔ green in this story proves the words.

### Previous story intelligence (14.1 / 14.1a)

- Re-locate cites by function; the 14.1 reviews found exact-but-wrong-function cites and path-keyed gate legs that saw nothing through barrels —
  the gate now keys on identifiers (G8).
- 14.1a changed the live-DB fixtures: a window needs a recorded decision and `pariwar_admin`-granted signers (TR11).
- Both stories' landing records separate "built" from "go-live" ([[project_not_in_production_merge_is_not_golive]]) — Row `<ROW>` is this story's
  go-live gate; under DL8 C this story's landing closes ⛔ leg — (e) is the words follow-up's.
- Recent commits are records-heavy (`records(14.1a): …`); governance commits precede code; land by fast-forward ([[feedback_land_prs_by_fast_forward]]).

### References

- `_bmad-output/planning-artifacts/epics.md` — Epic 14 intro, Story 14.2, AR-66; Stories 8.8, 5.7, 5.8, 2.2.
- `_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md` — FR-98; §2.1 (Sushil).
- `_bmad-output/planning-artifacts/ux-design-specification.md` — Primary Emotional Goals #3 (the member's); Experience Principles #4 (the family's);
  the My Pool tone gradient.
- `_bmad-output/planning-artifacts/architecture.md` — Cross-Cutting Concerns #19; §1.4 job classes.
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-15-14-1-held-family-told.md` (E2) and
  `…-2026-12-16-14-1-family-told-followup-and-status-tracker.md` — the family / member boundary.
- `.decision-log.md` — `-594`, `-595`, `-596`, `-597`, `-598`, `-583`, `-584`, `-589`, `-590`, `-415`, `-417`, `-419`, `-080`, `-081`, `-387` (LS11).
- `docs/launch-gate-inventory/inventory-roster.md` — Rows 40, 68, 69, 70; `deferred-work.md` — R4, `14.1-R2-W1`, `14.1-CR3-W1`, the 8-8 frame item.
- Code: `packages/domain/src/schema/cycle_freeze_commits.ts` (the disaster columns), `packages/domain/src/claim/state-trustee-decision-persist.ts`
  (where they are written), `packages/domain/src/claim/cycle-freeze-read.ts`, `apps/jobs/src/scheduler/contribution-notify-triggers.ts`
  (`resolveReminderSuppressions` — G20), `apps/jobs/tests/alert-published-producers.test.ts` (TR14).
- `docs/disaster-window/README.md`; `scripts/disaster-mode-invariant/`; `docs/tone-review-checklist.md`; `docs/tone-guide.md`;
  `docs/legal-counsel-engagement/review-scope-charter.md`; `microcopy.yaml`.
- `_bmad-output/implementation-artifacts/14-1-…md`, `14-1a-…md`, `8-14-close-of-cycle-emitter.md`.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`) — `bmad-dev-story 14.2`, 2026-12-17.

### Debug Log References

- **Task 0.2 — DL1–DL10 answered (BigDev, 2026-12-17, verbatim: *"all recommended, prepare note"*):** DL1 A, DL2 A, DL3 A, DL4 A, DL5 A, DL6 A,
  DL7 A, DL8 C, DL9 A, DL10 A — the v1.2 recommended options, as put in the session's list. ⛔ Recorded as a decision yet (`<DEC>`, Task 0.6).
  Consequences per Task 0.2: DL8 C ⇒ the [words] legs, Task 2 and Task 6.3 go to the Row 71 follow-up and Row 68 is ⛔ amended; DL1 A ⇒ PQ2 A2
  stays buildable; ⛔ answer is "the Panel's if chosen".
- **Task 0.5 — the Panel note DRAFTED (2026-12-17):** `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-17-14-2-member-words-in-a-window.md`
  (Q1 = PQ1, Q2 = PQ2). Its E4 commands were run once at drafting; one returned EMPTY (a quote-mark mismatch on `-583`) and was fixed. ⏳ Task 0.3
  (BigDev's Hindi read) is ⛔ done; the note is ⛔ sent.
- **Task 0.3 — BigDev read the Hindi (2026-12-17), verbatim: *"Hindi ok"*** — the note's words table (Hindi beside English, the "what a member
  receives" rows in the English frame); ⛔ edits. Roster Row 71 (b) MET by a dated line.
- **Task 0.5 — the note SENT** (BigDev, 2026-12-17, verbatim: *"note sent"*; the channel and time ⛔ recorded) — the text committed unedited in
  `d603a32b`.
- **The Panel RULED (2026-12-17), relayed verbatim: *"by DR and KB / Q1 A, Q2 A2"*** ⇒ Decision `-600` (Trustee-ratified): PQ1 A, PQ2 A2 — the
  options this story builds; ⛔ change needed beyond the planned build. Roster Row 71 (a) MET.
- **Task 0.6 — governance committed FIRST:** `d603a32b` — Decisions `-599` (`<DEC>`, author-commit: DL1–DL10 as answered) and `-600`, and the
  note as sent. Then the records commit: the note's status + RULED block; roster Row 71 (`<ROW>` = 71) and a dated line on Row 68 (⛔ a new
  leg — DL8 C); sprint row `14-2a-disaster-mode-member-words-switch-on` (`backlog`, the words follow-up); ledger `2026-12-17e`. Numbers re-read
  live before writing: decision top `-598`, roster top Row 70, ledger top `2026-12-17d`, on every local and remote-tracking branch.
- **Task 0.4 — ⛔ done:** BigDev has ⛔ said the Niyamavali text is ready; the Policy meaning's check stays the dated draft read (⛔ backfill).
- **Tasks 1, 3–8 — `bmad-dev-story 14.2`, 2026-12-17** (own worktree; `git fetch origin`: `origin/main` still `efbd2b84`; `ListAgents`: no peer
  session). `pnpm install --frozen-lockfile` in the worktree (it had no `node_modules`; ⛔ new dependency). Own throwaway DB `twt-14-2-pg`
  (:5501, `postgres:16.16-alpine`, migrated fresh) for the live spec; ⛔ :5432 for any recorded result. ⚠ ONE run of the live spec went to the
  shell's :5432 database by mistake (an `export` does not survive between tool calls) — rolled-back transactions only, it failed on that
  database's older schema, and nothing from it is recorded as a result.
- **Gate legs (AC7) — 4 mutants APPLIED, all RED:** the reach entry removed (2 `lib.test` legs RED, and `disaster-mode:check` RED naming
  `disaster-framing.ts:29` / `:84`); the DIRECTORY allowlisted instead of the file (the sibling leg RED); the file dropped from `NO_SWITCH_ROOTS`
  (leg iii RED); dropped from `NO_MONEY_ROOTS` (leg iv RED). The positive control on `apps/jobs/src/disaster-dispatch.ts` unchanged and still
  FOUND. The new files were STAGED before `disaster-mode:check` (TR15).
- **Jobs legs (AC1–AC4) — mutants APPLIED to `contribution-notify-triggers.ts`, each RED in `contribution-notify-triggers.test.ts`:** the parent
  stops stamping (4 RED); the sweep stamps `false` (4 RED); the parent drops a member under a window (2 RED); the parent flips `time_critical`
  under a window (2 RED); the sweep skips day 13 under a window (1 RED); the reminder builder drops the day-10 text block under a window (1 RED);
  the reminder builder flips `time_critical` under a window (4 RED); the cycle-open builder drops the bridge block under a window (1 RED); the
  framing read moved BEFORE the candidates read (1 RED). ⛔ RED by design: the child reading an absent field as `true` (MJ9) — under DL8 C both
  registries resolve the same words, so the builders' key choice has ⛔ observable output in this story (the story's AC note); the follow-up's
  [words] legs prove it.
- **`disaster-framing.ts` legs — mutants APPLIED, each RED in `disaster-framing.test.ts`:** `heldCount >= 0`; `kind === 'window'` alone (PQ2 A
  instead of A2); a missing row with ⛔ alarm; a rethrow on a cycle-open failure (3 RED); the reminder read at `new Date()` instead of `at`;
  a rethrow on a reminder failure (2 RED); an alarm without the context; the commit id built OUTSIDE the try.
- **Contracts registry legs — mutants APPLIED, each RED:** day 13's subject re-pointed early (3 RED); a hand-typed wrong band (2 RED); the
  cycle-open body re-pointed early (3 RED).
- **Live spec (AC4) — mutants APPLIED, run on :5501:** `getCycleFreezeDisasterHold` without its `pariwar_id` binding (RED — the cross-Pariwar
  leg, as the superuser); `heldCount` always 0 (RED); a no-window row reported as a window (RED); `active.ts` without its Pariwar binding (RED);
  `active.ts` with an inclusive expiry (RED). ⛔ RED: `active.ts` without `withdrawn_at IS NULL` (ML4) — a withdrawn window was never activated,
  so `activated_at IS NOT NULL` excludes it too; recorded as deferred item `14.2-D-7`, ⛔ claimed as proven.
- **Checks on the tree:** `pnpm typecheck` (turbo) GREEN 20 / 20; ESLint clean on every touched file in `apps/jobs`, `apps/api` (the spec),
  `packages/contracts`, `packages/domain` (per-package cwd); `scripts/` cannot be linted from the root in this checkout (the root
  `eslint.config.js` cannot resolve `@twt/eslint-config-twt` there — pre-existing; CI's `lint` job runs per package and does ⛔ cover
  `scripts/`); `pnpm microcopy:test` 446 / 446 and `microcopy:check` GREEN (no copy changed); `pnpm disaster-mode:test` 30 / 30 and
  `disaster-mode:check` GREEN; jobs `contribution-notify-triggers.test.ts` 190 / 190 (21 new), `disaster-framing.test.ts` 12 / 12; contracts
  `disaster-mode-templates.test.ts` 12 / 12 + `contribution-loop-templates.test.ts` unchanged; the live spec 2 / 2 on :5501.
- **AC6 — `git diff efbd2b84 --stat`:** ⛔ change to `packages/channels`, `contribution-notify.ts`, `contribution-sms-templates.ts`, the
  announcement-channel poster, `apps/mobile`, `apps/api/src`, any locale file or migration; `apps/api`'s one change is the builder call in
  `tests/integration/announcement-channels.spec.ts`; `packages/domain` behaviour changes only by `getCycleFreezeDisasterHold` (+ a comment in
  `active.ts`).
- **`ci:local` (ADR-0047 local mirror) on the working tree (new files staged, ⛔ committed), a FRESH `twt-14-2-ci` (:5502,
  `postgres:16.16-alpine`):** RED 42 / 43 — `test (unit)`: 7 `apps/admin` tests in 6 files, every one *"Test timed out in 5000ms"*, in a
  package this story does ⛔ touch (load 12–17 during the run); turbo then stopped the other packages' unit runs. Every other job GREEN, the
  live-DB `integration-tests` included (domain 639 files / 10,023 tests, jobs 111 / 2,544, api 312 / 4,254). Then, alone: `apps/admin` 123 /
  2,869 GREEN; the `test (unit)` job's own command (`env -u DATABASE_URL pnpm turbo run test --concurrency=4`) GREEN, 37 / 37 tasks. ⛔ A
  second full `ci:local` run; GitHub `ci.yml` ⛔ run (⛔ pushed). After the run, on BigDev's instruction (*"some stale docker coantiners are
  running remove that"*), 17 containers of LANDED stories (13.3f, 13.4, 14.1, 14.1a, 14.5, 3.14, 3.14a, 3.18) and `twt-14-2-ci` were
  removed; `twt-test-pg` (:5433) and `twt-14-2-pg` (:5501) kept.
- **Code review patches, 2026-12-17 (`bmad-code-review 14.2`, CR1-P1…P8) — applied, committed as `a458158a`; every NEW leg proven RED by an applied mutant:**
  the gate (CR1-P1: `getCycleFreezeDisasterHold` matched by name) — the matcher reverted ⇒ 2 `lib.test` legs RED; the alarm guard (CR1-P7) — the sink
  returned unguarded ⇒ 3 legs RED [CORRECTED at round 2: the jobs end-to-end sink leg did not exist at that run; with it the unguarded sink fails 4 — see the round-2 bullet]; the real-throw AC4 legs (CR1-P3) — the resolver rethrowing ⇒ 3 jobs legs + 7 framing legs RED; the TR3 pin — the parent's
  framing call moved inside a scope call ⇒ RED; the info lines (CR1-P8) — the field dropped / the counter not incremented ⇒ 2 RED; the WIRING legs
  (CR1-P2) — five mutants, each RED: the cycle-open builder ignoring the flag, the cycle-open builder's ternary swapped, the reminder builder's ternary swapped,
  the child hard-coding `false`, the child reading an ABSENT field as `true`.
  ⭐ **CORRECTION of the paragraph above (jobs legs):** it recorded the child reading an absent field as `true` (MJ9) as RED "by design" — surviving — and said the
  builders' key choice had no observable output. That was true of the tree it describes and is ⛔ true now: the WIRING legs redirect a disaster entry at another real
  key for one run (restored in `finally`), so MJ9 and the four sibling survivors the review named (a swapped builder ternary, a builder that ignores the flag, a child
  that hard-codes `false`, a child that never passes the flag) are all KILLED. ⛔ Still surviving, as recorded: ML4 (`14.2-D-7`). ⛔ Proven by these legs: the
  WORDS (`14-2a`'s [words] legs) — only that the flag picks the registry. The contracts test's header said the jobs suite proved the registry choice while no jobs
  test did; it now points at these legs.
  Checks on the patched tree: jobs `typecheck` GREEN; ESLint clean (per package cwd) on the touched files in `apps/jobs`, `packages/contracts`, `packages/domain`;
  `disaster-mode:test` 36 / 36 (31 `lib.test.ts` + 5 `ci-wiring.test.ts`; the dev-complete line's "30 / 30" counted `lib.test.ts` alone) and `disaster-mode:check` GREEN; jobs `contribution-notify-triggers.test.ts` 199 / 199 (+9), `disaster-framing.test.ts` 15 / 15 (+3);
  the jobs package without a database 71 files / 1,678 tests passed, 40 files skipped; the contracts package 111 files / 2,024 tests. ⛔ Re-run: the live domain spec
  (the only change in it is a test TITLE), `ci:local`, GitHub CI.
- **Code review round 2, 2026-12-17 (`bmad-code-review 14.2` re-run on `33ea4b52..6316fbf0`, CR2-P1…P6) — applied; every new / changed leg proven RED:**
  WIRING (CR2-P1) — 6 legs (cycle-open title + body swapped; each send day's subject and display redirected ONE key at a time; the child for cycle-open and every day, `true` / `false` / absent), 11 mutants applied, each RED: the cycle-open builder ignoring the flag (2 legs), its ternary swapped (2), the reminder builder's ternary swapped (5), the reminder builder ignoring the flag (5), the child hard-coding `false` (1), the child never passing the flag at the cycle-open site (1) and at the reminder site (1), the child reading an ABSENT field as `true` (MJ9, 1), the disaster registry indexed by a hard-coded day (4), the cycle-open title taken from the everyday registry (2), the reminder display taken from the everyday registry (3). AC4 (CR2-P2) — the two real-resolver legs reject `getCycleFreezeDisasterHold` / `getActiveDisasterWindow` (mocked in this file's `@twt/domain`) with a NAMED error and assert the TOTAL alarm count is 1 and its text: the resolvers rethrowing ⇒ 10 legs RED (3 jobs + 7 framing). Sink guard — the unguarded sink ⇒ 4 legs RED (3 `disaster-framing.test.ts` + the jobs end-to-end leg), ⛔ the 3 recorded at round 1. The sweep's TR3 leg — the framing call moved inside a scope call ⇒ RED (the parent's was round 1). Counter and lines (CR2-P3) — the counter ignoring whether anything was enqueued ⇒ RED; the per-alert `deadline-reminder-framed` line dropped ⇒ RED; the parent's info line without the field ⇒ RED. Gate (CR2-P6) — the identifier matcher reverted ⇒ 3 `lib.test.ts` legs RED ((ii), (ii-b), (ii-c)). ⛔ Not mutated: the `finally` restores of the spies (CR2-P4 — a failure-path property; none of the legs can fail in a way that distinguishes it).
  Checks on the patched tree: jobs `typecheck` GREEN; ESLint clean on the four touched jobs files (per package cwd); `disaster-mode:test` 37 / 37 (32 `lib.test.ts` + 5 `ci-wiring.test.ts`) and `disaster-mode:check` GREEN; jobs `contribution-notify-triggers.test.ts` 203 / 203 and `disaster-framing.test.ts` 15 / 15; the jobs package without a database 71 files / 1,682 tests passed, 40 files skipped. ⛔ Re-run: the contracts package (no file in it changed this round), the live domain spec, `ci:local`, GitHub CI.

### Completion Notes List

- Ultimate context engine analysis completed - comprehensive developer guide created (2026-12-17, `bmad-create-story 14.2`).
- **What was built (DL8 C — dark by construction):** ONE allowlisted jobs file, `apps/jobs/src/scheduler/disaster-framing.ts`, decides per
  alert whether a contribution-loop push should use the gentler disaster-mode keys — a cycle-open from the cycle's OWN commit row (a window
  applied AND held a family back — PQ2 A2) through the new domain read `claim.getCycleFreezeDisasterHold`; a reminder from the window active
  at the sweep's `now` through `disasterWindow.getActiveDisasterWindow` — each in its own scope call, any failure ⇒ `false` + an alarm. The
  parent and the sweep stamp `disasterFraming` on every child job; the child passes it to the two builders, which now REQUIRE it and pick
  `DISASTER_MODE_*` vs the everyday registry from it. The `DISASTER_MODE_*` registries (`packages/contracts/src/alerts/disaster-mode-templates.ts`)
  point at the EVERYDAY keys, so ⛔ word a member reads changes in this story. The gate allowlists the one file (and holds it to legs iii / iv);
  the docs say what members are told during a window and the banner runbook step (PQ2 A2).
- **What was NOT done, and why:** the words (`notify.disaster.*` in both locales), the re-pointed registries and the [words] legs (Task 2,
  Task 6.3, AC2 / AC3 / AC5 (b)'s [words] parts) — DL8 C moves them to `14-2a-disaster-mode-member-words-switch-on`, gated on roster Row 71
  (a)–(d); texts (DLT — `14.2-D-1`); the Trust's channel posts; the My Pool card (`14.2-D-2`); a close-of-cycle acknowledgement (`14.2-D-6`,
  the epic line recorded unmet); the banner is a runbook step a person takes, ⛔ enforced; Task 0.4 (the Niyamavali read) — OWED, un-attested,
  ⛔ backfilled. Roster Row 71 (c) counsel and (d) the tone review stay open (the (d) row is written in `docs/tone-review-checklist.md` as
  OWED — `-599` did ⛔ say whether this story or the follow-up writes it; written here, un-attested).
- **Deferred items:** `14.2-D-1` … `14.2-D-7` in `deferred-work.md`; dated lines on `14.1-R2-W1` (NOT fired), `14.1-CR3-W1` (considered, ⛔
  addressed) and the 8-8 English-frame item.

### File List

- `apps/jobs/src/scheduler/disaster-framing.ts` (NEW)
- `apps/jobs/src/scheduler/contribution-notify-triggers.ts`
- `apps/jobs/tests/disaster-framing.test.ts` (NEW)
- `apps/jobs/tests/contribution-notify-triggers.test.ts`
- `apps/jobs/tests/alert-sms-send-live.test.ts` (the builders' new required input only)
- `apps/api/tests/integration/announcement-channels.spec.ts` (the builder's new required input only — AC6's carve-out)
- `packages/contracts/src/alerts/disaster-mode-templates.ts` (NEW)
- `packages/contracts/src/alerts/index.ts`
- `packages/contracts/tests/disaster-mode-templates.test.ts` (NEW)
- `packages/domain/src/claim/cycle-freeze-read.ts` (`getCycleFreezeDisasterHold`)
- `packages/domain/src/disaster-window/active.ts` (comment only)
- `packages/domain/tests/integration/disaster-window/framing-reads.spec.ts` (NEW)
- `scripts/disaster-mode-invariant/lib.ts`
- `scripts/disaster-mode-invariant/lib.test.ts`
- `scripts/disaster-mode-invariant/README.md`
- `docs/disaster-window/README.md`
- `docs/tone-review-checklist.md`
- `docs/launch-gate-inventory/inventory-roster.md` (Row 71; the code review's dated lines on Rows 71 and 26)
- `.decision-log.md` (Decisions `-599`, `-600`)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-17-14-2-member-words-in-a-window.md` (the note, as sent, and its RULED block)
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/implementation-artifacts/14-2-disaster-mode-member-comms-framing.md`

## Change Log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-17 | Created by `bmad-create-story 14.2` at `efbd2b84`, in its own worktree. Three read-only research passes (governance; code substrate; planning docs) plus spot-checks of the load-bearing code claims (the cost toggle, the gate's positive control, the everyday copy, the sweep and the child builders, the jobs DB wiring). DL1–DL9 and PQ1–PQ2 PROPOSED; ⛔ code, ⛔ decision entry, ⛔ Panel note, ⛔ roster row yet. |
| 1.1 | 2026-12-17 | One fresh-context checklist validation (checklist + footgun list + code re-trace), its three criticals spot-checked in the repo before applying; 3 critical / 8 should-fix / 9 low — ALL applied. CRITICAL: (C1) the live-DB leg under `SET ROLE twt_service` could not pass — the group is NOBYPASSRLS on a FORCE-RLS table with `twt_app`-only policies (every "false" leg vacuous) and `withPariwarScope` opens its own connection that cannot see rolled-back fixtures ⇒ AC4 / TR10 / Task 6.2 now model the BYPASSRLS login (`NOLOGIN BYPASSRLS IN ROLE twt_service`, the degraded-bridge AC12 pattern) with a bare-group control and committed fixtures or a client adapter; (C2) `render.ts` wraps every reminder as *"Deadline reminder"* + *"{subject} — due {display}"* (the open 8-8 deferral) — new G19, DL10, TR13; the day-13 / 14 subjects rewritten as single clauses with ⛔ date; a "what a member receives" table; a rendered-body test in AC5; (C3) the continuity line said *"the Trust is supporting"*, which `-583` item 1 rejects (*"Not Trust's support although it's true"*) and the story had half-quoted — reworded to the colleagues' support, `-583` labelled author-commit, an AC5 assertion added. Should-fix: DL9's test callers include `alert-sms-send-live.test.ts` and `apps/api`'s `announcement-channels.spec.ts` (AC6 carve-out); R7(G) is Trustee-ratified (`-080`, `-081`) ⛔ draft; Task 5.1 reads `committed_at` in its own scope under the framing catch; Task 6.1 mocks the framing seam (the harness's `{marker:'db'}` would make AC1 vacuous); `resolveDisasterFraming` takes a `context` for the alarm; the DL6 banner rides PQ2 (conditional on A) and DL4 C is the Panel's; PQ2's one fact states the line can overstate in a quiet window. Low: `-598` DL9 mis-cite → `events.ts` header / `-594` DL8; TR11 fixtures path; TR2's gate gap (templates with `${}`); "is expected" is Hindi-only; `-584` Q3 A / `-589` / `-590` scope stated; Row 68 leg (f) by amendment in `<DEC>` (ALL FIVE → SIX); Row 71 (d) names the ad-hoc copy-review section and Task 8.6 writes the owed row; `14.1-CR3-W1` "considered, ⛔ addressed" (⛔ "not fired"); the positive control's title note. The sprint row is flipped `backlog → ready-for-dev` with the story commit. |
| 1.2 | 2026-12-17 | Second checklist validation: three fresh-context verifiers (code claims; governance; premise / reachability), their top findings spot-checked in the repo before applying; 3 critical / 11 should-fix / 13 low — ALL applied (BigDev: "all"). CRITICAL: (C1) the reminders reach only members who have NOT given or attested (`resolveReminderSuppressions`, new G20) — v1.1's day-14 "thank you for standing with every family" went only to non-contributors, so DL5 is re-ranked (A: ⛔ close-of-cycle acknowledgement, the epic line recorded as ⛔ met + deferred item (vi); v1.1's day-14 placement now rejected option C), the day-14 words re-written without thanks, PQ1 A's cost corrected, AC5 (b) asserts ⛔ thanks; (C2) Task 6.2's "pool adapter over the test's client" would COMMIT the test transaction (`withPariwarScope` runs BEGIN / COMMIT / release) and `apps/jobs` cannot import the domain fixtures ⇒ the live spec moves to `packages/domain/tests/integration/disaster-window/` (rolled-back tx, the AC12 login shape) and the jobs functions get fake-pool unit tests (AC4, TR3, TR10); (C3) the rendered-body test cannot live in `packages/channels` (it cannot import `apps/jobs`; AC6 freezes it) ⇒ `apps/jobs/tests/` with `render` from `@twt/channels`. SHOULD-FIX: DL1 re-ranked — the cycle-open reads the freeze commit's own `disaster_window_id` / `held_claim_ids` (new G21) through ONE new domain read `getCycleFreezeDisasterHold` in the allowlisted `claim/cycle-freeze-read.ts`, ⛔ a re-derivation at `committed_at` (v1.1's A, now B), which also gives PQ2 a truthful option A2 (the continuity line only when the commit held a family back — now the built option); DL8 re-ranked — new C (recommended): build the reads and the stamping with the registries pointing at the everyday keys, the words in a Row 71 follow-up, Row 68 NOT amended — because A ties the first real window to copy approval (ACs carry a [words] split); the receives table is Hindi-first (G6); the Policy meaning is PROPOSED and replaced by the ruling's own entry, ⛔ at Task 0.2; §0's "the Panel's every time" claim (false — `-417` FS8, `-415`) re-grounded on the disclosure; `-584` Q2 (d) = eight ratified lines, ⛔ a rule; `-584` Q3 A's "renewal" restored; Task 0.1's `⛔ STOP` (inverted) → `⭐ STOP`, the header's double negative re-worded; TR6 (DISPLAY, ⛔ subject, carries `{date}`); the wording (one सहयोग, the house noun पूल, "if you are able" on the ask) with notes for Task 0.3; Task 6.1's mock needs a factory and a `beforeEach` default; TR14 (the `alert-published-producers` 15-line pin). LOW: AC1 / N1 use the real Alert paths, a fixed `deps.now`, Alerts from running the child; N2 / AC5 facts per key; both resolver signatures carry `context`; TR15 (the gate scans tracked files — stage first); the `scheduled` window state in AC3 / AC4; `committed_at` null is ⛔ a path (the read is gone); G16's grep restated; the 12-15 note's "14.2 writes the family words" recorded as moved (`-596` item 5); UX Principle #4 scoped to the family and Emotional Goals #3 quoted whole (a calm countdown is ⛔ forbidden — dropping day 13's rests on FR-98); R7(G) is a member's OWN event; 14.1's invariant quoted; the epic's preserved clauses mapped in AC6; the close-of-cycle tone surface named under DL5 B; "decides nothing" costed; Task 8.5 / 8.6 and TR12 / TR13 re-ordered. NEW (found while applying): `twt_service` holds ⛔ grant on `cycle_freeze_commits`, which the jobs already read (G22 — pre-existing; deferred item (v); the commit-row read is proven as superuser, ⛔ under the login shape). THEN one fresh-context re-validate of this rewrite (the whole file + the diff, every new claim re-traced in code): 0 high / 3 medium / 8 low, all the pass's own, ALL applied — the live spec's ROLE STATE (`throttle.spec.ts` leaves the client on `twt_app`: seed first, `RESET ROLE`, the AC12 SAVEPOINT sequence — else leg (b) passes vacuously under RLS); AC9 (d) pointed at Task 8.6 (now sprint-status) → 8.5; a `⭐` that inverted §0's "⛔ the grief context alone"; AC4's stray TR14; DL6's hold is shown by the commit result (`cycle-freeze-held-count`), ⛔ the preview; DL1 B OR C makes A2 unbuildable; "Row 71 (a)–(d)" ⛔ "Row 71 met" under DL8 C (circular); §0's PQ2 consequence line completed; "Row 71" declared a `<ROW>` forecast; G22's "proven" narrowed to the read's logic; Task 6.1's unit file mocks the domain reads. ⛔ Code, ⛔ decision entry, ⛔ Panel note yet. |
| 1.3 | 2026-12-17 | Task 0 governance (BigDev): DL1–DL10 answered *"all recommended"*; the Hindi read (*"Hindi ok"*); the Panel note written, SENT (*"note sent"*) and RULED the same day — *"by DR and KB / Q1 A, Q2 A2"*. Committed FIRST as `d603a32b` (Decisions `-599` author-commit and `-600` Trustee-ratified, the note unedited); then the records: the note's status + RULED block, roster Row 71 (legs (a), (b) MET; (c) counsel, (d) tone review, (e) the words landed — open) and a dated line on Row 68 (⛔ new leg — DL8 C), sprint row `14-2a-disaster-mode-member-words-switch-on` (`backlog`), ledger `2026-12-17e`. Tasks 0.1–0.3, 0.5, 0.6 [x]; 0.4 (Niyamavali) owed. The PQ heading and the Policy meaning's label say RULED; ⛔ other text changed — the build is the planned PQ1 A / PQ2 A2. ⛔ Code. |
| 1.4 | 2026-12-17 | `bmad-dev-story 14.2` — Tasks 1, 3–8 built and checked (DL8 C: dark by construction): the `DISASTER_MODE_*` registries on the everyday keys; `claim.getCycleFreezeDisasterHold`; ONE allowlisted jobs file `disaster-framing.ts` (the commit-row read for a cycle-open — PQ2 A2; the active-window read at the sweep's `now` for a reminder; any failure ⇒ the everyday words + an alarm); the parent and the sweep stamp `disasterFraming` on every child; the builders REQUIRE it; the gate allowlists the one FILE (legs iii / iv too); the docs' *What members are told during a window* + the banner runbook step; deferred `14.2-D-1`…`D-7` + dated lines on `14.1-R2-W1`, `14.1-CR3-W1`, the 8-8 frame item; the OWED tone-review row (Row 71 (d)). Mutants applied and RED as listed in the Debug Log; two NAMED survivors (MJ9 by design under DL8 C; ML4 → `14.2-D-7`). `ci:local` RED 42 / 43 on admin 5 s timeouts only, then admin alone and the unit job alone GREEN. ⛔ Done: Task 2 / 6.3 (the words — `14-2a`), Task 0.4 (Niyamavali — owed). Status → review. ⛔ Committed. [CORRECTED at 1.5 / 1.6: Task 6 and Task 8 are `[ ]` on purpose — 6.3 moved to `14-2a`; 8.1's `ci:local` ran RED 42 / 43 — so "Tasks 1, 3–8 [x]" above is ⛔ the state of the boxes.] |
| 1.5 | 2026-12-17 | `bmad-code-review 14.2` (BigDev) — three layers over the whole branch diff (`efbd2b84...33ea4b52`): 31 raw findings -> 24: 0 decision-needed, 8 patch, 1 defer, 15 dismissed. PATCHES applied (code committed as `a458158a`, the records in the commit after it): the gate sees `getCycleFreezeDisasterHold` by name; the alarm sink is guarded (a throwing sink no longer breaks "never throws"); AC4's legs run the REAL resolver against a read that throws, and a TR3 leg pins the framing call outside every scope call; WIRING legs make the registry choice observable (MJ9 and four sibling mutants now KILLED — the 1.4 line naming two survivors is corrected in the Debug Log); the parent's and the sweep's info lines carry the framing; Task 8 / 8.1 say what `ci:local` actually did; the File List is complete; Row 71 (a) and the Policy-meaning section carry `-600`'s own caveat on "the words as put"; Rows 26 and 71 and `14.2-D-5` point at the grant gap. DEFERRED: `14.2-CR1-W1` (a cycle-open framing read that fails once cannot be repaired — re-trigger `14-2a`'s first task). ⛔ A decision entry, a Panel note, a change to DL3 A. Row stays `review` (the project marks `done` at landing). |
| 1.6 | 2026-12-17 | `bmad-code-review 14.2` re-run on the round-1 patches (`33ea4b52..6316fbf0`, three layers): ~31 raw -> 17: 0 decision-needed, 6 patch (ALL APPLIED), 2 defer (`14.2-CR2-W1`, `14.2-CR2-W2`), 9 dismissed. PATCHED: the WIRING legs now cover the cycle-open title AND body, every send day's subject and display (one key at a time) and the child's flag, asserting EXACT text — 11 mutants RED, including the two never applied before (a reminder builder ignoring the flag; a child that never passes it) and a hard-coded day index; the AC4 real-resolver legs reject the two domain reads with a NAMED error and assert the TOTAL alarm count; the sweep counts an alert only once a pool is enqueued, and logs one `deadline-reminder-framed` line per framed alert; the new tests restore their `console` spies in `finally`; the round-1 records are corrected (the unguarded sink fails 4 legs, not 3; the sweep's TR3 leg is now mutation-proven; Task 6 / v1.4 note; gate-count basis; Row 26's grant facts dated and "since Story 8.8" fixed); `DISASTER_WINDOW_NAME` left alone ON PURPOSE, said so in `lib.ts`, with a leg. Row stays `review`. |
| 1.7 | 2026-12-17 | **LANDED on `main` by fast-forward** — PR #401, `efbd2b84..0b69714d`, fast-forward, 10 commits, SHAs unchanged; merged 2026-12-17 07:41:30Z (13:11 IST) by `ulanzi1`; `ci.yml` on the PR tip: run `49998473760`, 43/43 on attempt 1 — the live-DB legs included; `main` run `50002969958` on the landed tip: 43/43 on attempt 1; `code-escrow-mirror` red on that push (run `50002969961`), as on every push to `main`; `scripts/land.sh 401` run by the session on BigDev's instruction (*"land when ci is green"*), after a dry run of all five checks. Status `review` → `done`. The LANDING records, written by the landing-records commit: roster Row 71 (a dated line — the framing is on `main` and DARK; (c), (d), (e) stay open), Row 68 (a dated line — its named jobs-read leg is built; the words are Row 71's), `deferred-work.md` (a landing section: nothing Closed by Story 14.2; every `14.2-*` item stays open), `epics.md` (the LANDED line), ledger `2026-12-17i`. ⛔ Owed: Task 0.4 (the Niyamavali read — NOT DONE, un-attested; Status `done` records the landing, ⛔ that check); roster Row 71 (c) counsel, (d) the non-author tone review, (e) the words landed; the `cycle_freeze_commits` grant gap (`14.2-D-5`, roster Row 26); admin step-up in production (R4). Not a go-live: no window can be declared in production. |
