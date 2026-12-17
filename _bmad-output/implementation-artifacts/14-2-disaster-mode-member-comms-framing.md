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
  ([[feedback_told_line_must_not_carry_panel_choice]]). PQ2 — the WORDS themselves, and whether every member of the Pariwar is told that the Trust
  is opening families' collections month by month (a disclosure about the Trust's pacing, to every member — in a push AND, under DL6 A, in an
  in-app banner) — member-facing wording for a grief context has been the Panel's every time (`-596` Q3 B, `-414`, `-416`), and counsel's review
  charter names this copy. ⚠ Both PQs are shown the words AS A MEMBER RECEIVES THEM — inside the renderer's fixed English reminder frame (G19).
· The build is option A of each PQ — A keeps every reminder on its day (the status quo cadence), so building it decides nothing for the Panel; only
  the WORDS are new, and they are dark in production until Row 71 (no window can be declared there until Row 68 anyway).

GLYPH REGISTER: `⛔` negates the word it precedes; `⭐` emphasis / action; `⚠` a hazard. ⛔ No `file:NNN` into `.decision-log.md`,
`deferred-work.md`, `sprint-status.yaml` or `inventory-roster.md` (growing / prepend-structured files): cite the decision id + item, the item's
phrase, or the row key. ⛔ Niyamavali text is quoted beyond a phrase — cited by section and paraphrased (private corpus, git-ignored copy at
`/Users/dev/Developer/projects/TWT/docs/legal/niyamavali.md`; DRAFT, ⛔ ratified — [[feedback_niyamavali_rulebook_not_spec]]).

NUMBERS — ⛔ claimed by this file. At the pin: decision top `2026-12-16-598` (next free `-599`); migration top `0240` (this story needs ⛔
migration — DL8); roster highest Row 70 (next 71); `PERMISSION_CATALOG_VERSION` 72 (this story mints ⛔ key); feature flags 8 (this story adds ⛔
flag — DL8). Placeholders `<DEC>` `<ROW>` — READ LIVE at Task 0.1 and again before each commit (a peer story can take them).

LETTERS: G = found facts (G1–G19); DL = build decisions (DL1–DL10, ⏳ BigDev answers at Task 0.2); PQ = Panel questions (PQ1–PQ2); N = invariants
(N1–N7); TR = traps (TR1–TR13); AC1–AC9. A bare `DLn` is THIS story's; Story 14.1's are written `-594 DLn`, 14.1a's `-598 DLn`.
-->

# Story 14.2: During a disaster window, members are asked to contribute in gentler words — and still get every message, on the same days, with every fact in it

Status: ready-for-dev

> **WHAT THIS STORY IS, IN ONE PARAGRAPH.** Story 14.1 lets the Trust pace how many families' collections open each month when many members die
> at once (a *disaster window*). FR-98's second consequence is that *"member-facing copy explicitly de-emphasizes urgency in disaster windows"*.
> This story makes the contribution-loop push messages (the cycle-open announcement and the day-10 / day-13 / day-14 reminders) use **gentler
> words while a window is active at that Pariwar** — no countdown, no *"final day"*, no Hindi *"…अपेक्षित है"* (*"is expected"*), plus a thank-you
> and one line that tells members families' collections are being opened month by month with their colleagues' support. ⭐ **The load-bearing promise is that the window changes WORDS ONLY**: every member
> who would get a message still gets it, on the same day, on the same channel, with the same facts (the pool, the amount, the closing date, "not
> recorded yet"); nothing is paused, hidden, delayed or skipped, and a missed contribution counts exactly as it always does. A CI-gated, one-file
> read of the window in `apps/jobs` decides the words; a failed read falls back to the ordinary words, ⛔ silence.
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
  the decisions / end-proposal tables. ⛔ New grant or migration is needed (DL8).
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
  continuity notice INSIDE the app is a runbook step on this lane (DL6), ⛔ new code — and only if the Panel answers PQ2 A.

## Story

As Sushil — a member asked to contribute while the Trust is pacing many families' collections after a disaster,
I want the Trust's contribution messages to stop pressing me (no countdown, no "your contribution is expected") while still telling me plainly which
pool is open, what the contribution is, when the cycle closes and whether mine is recorded — and to tell me why collections are opening month by
month,
so that I am informed without being pressured during community grief, and I never miss a fact I need because the Trust went quiet.

## The rulings and records this story builds on

| Source | Key (verbatim, abridged) | Status |
|---|---|---|
| PRD FR-98 | *"Member-facing copy explicitly de-emphasizes urgency in disaster windows."* | Spec prose — ⛔ ratified |
| `epics.md` AR-66; architecture cross-cutting #19 | *"member-comms framing de-emphasizes urgency"* | Spec prose |
| Epic AC, Story 14.2 | *"Pool A is open for contributions whenever you can"*; *"deadline-reminder cadence is softened or paused"*; *"close-of-cycle framing acknowledges the disaster context dignifiedly"*; templates in *"`packages/contracts/alerts/disaster-mode-templates`"*; ⛔ acceptable: *"silent suppression of cycle-open notifications … hiding pool progress or eligibility … framing that implies the trust has 'paused' … silence that reads as abandonment"* | Spec prose — "or paused" is PQ1; the path drops `src/` (DL7) |
| UX spec, Experience Principles #4 | *"no countdowns under emotional load, no penalties under grief"*; Emotional Goals #3 *"The pool deadline is shown but not theatricalized"* | Spec — grounds dropping the day-13 countdown while keeping the date (AC3) |
| `2026-12-15-594` (author-commit) | *"Member-comms framing is Story 14.2's"*; DL8 *"consumers decide 'active?' from `getActiveDisasterWindow(at)`, ⛔ the event stream"* | Author-commit — the routing to this story |
| `2026-12-16-595` (Trustee-ratified) | PQ0 B a capped hold; PQ1 B first filed first served; PQ3 A no limit (*"A family can wait many months with nothing to point to"*) | Ratified — nothing here orders member copy; PQ3 A means the continuity line must ⛔ promise a date |
| `2026-12-16-596` (Trustee-ratified) | the held family's five-step line + *Document needed*; *"request for support" / "सहायता का अनुरोध"* ⛔ *"claim" / "दावा"*; item 6 (g) *"the disaster window's own build — unchanged"* | Ratified — Row 69's, ⛔ this story's; the vocabulary shapes AC5 |
| `2026-12-16-597`, `-598` | two Pariwar Admins may lift a window early; the recorded-decision build | Ratified / author-commit — a window can END mid-cycle ⇒ DL1's instant |
| `2026-12-12-583` item 1 (author-commit, BigDev) — read WHOLE | "cover / coverage" → *"साथियों का सहयोग"* in every member line, AND *"⛔ 'the Trust's support' (true, but BigDev's choice is the colleagues')"* — BigDev: *"Not Trust's support although it's true"* | Author-commit vocabulary — binds the continuity line (AC5: ⛔ "the Trust's support" / "the Trust is supporting") |
| `-584` Q2 (d) | *"your colleagues' support"* | ⭐ Trustee-ratified vocabulary — AC5 |
| `-584` Q3 A; `-589` / `-590` | a removed member gets none of the Trust's news, surveys, reminders or asks (`-584` Q3 A); a member named by a standing death report gets no news, surveys or RENEWAL reminders (`-589` / `-590`) | Ratified — they do ⛔ speak to contribution reminders; the recipient sets of every message are UNCHANGED by this story (N1) |
| `docs/legal-counsel-engagement/review-scope-charter.md` | in counsel's scope: *"Disaster-handling slow-roll copy per FR-98 — never-panic + per-pool-amount-not-raised-reactively"* | Engagement charter — a Row 71 leg |
| `docs/tone-review-checklist.md` § Publish routing | *"Push-notification template"* is a governed surface (human, non-author sign-off) | Story 2.2 process — a Row 71 leg (no code gate exists for i18n push copy — G13) |
| Roster Row 68 | *"owned by other rows, ⛔ legs here: member-comms framing during a window (Story 14.2, FR-98's second consequence); the `apps/jobs` dispatcher's read of the window (Story 14.2, a named extension of the `disaster-mode-invariant` reach allowlist)"* | The routing to this story |
| Roster Row 69 | *"owned by other rows, ⛔ legs here: … Story 14.2's member-comms framing during a window"*; notes *"A held family reads step 3 … there is no 'held' state"* | The boundary — this story ⛔ touches family words |
| Niyamavali §3.1 R7(G) — `2026-08-06-080` (Trustee Panel ratifies R7(F) and R7(G) into §3.1) and `-081` (R7(G) activated in the rules engine) | a member asserting a personal event (bereavement, illness, caregiving) for a missed contribution gets ⛔ exemption — the assertion is recorded and carries no relief | ⭐ Trustee-ratified clause — PQ1's deciding fact |
| Niyamavali (draft) §3.3, §1.2, §1.3, §4.5 | consequences touch standing and eligibility, ⛔ money; contribution is voluntary; the contribution window is defined; ⛔ shortfall framing | DRAFT rulebook — paraphrased |
| Deferred item "8-8 … The `deadline_reminder` renderer wraps producer copy in HARDCODED ENGLISH scaffolding" (`deferred-work.md`) | `render.ts` builds every reminder as heading *"Deadline reminder"* + *"{subject} — due {deadline_display}"* | Open deferral — G19 / DL10 |

⛔ **No ruling covers** (grepped at the pin — the PQ note's E4 carries the commands): what members are told during a window; whether reminders may
be paused or thinned in a window; whether members are told that families' collections are being paced; any disaster-mode wording.

## 📜 Policy meaning (AI-10-1) — PROPOSED, ⛔ ratified

**This story introduces ⛔ predicate that gates a member's access to a benefit, and changes none** (under the recommended DL4 A / PQ1 A): it changes
the WORDS of four push messages while a window is active; who receives each message, on which day and channel, every eligibility rule, the
contribution amount and the closing date are untouched (N1). ⚠ If the Panel chooses PQ1 B or C (pausing reminders), the story WOULD change what a
member is told before a missed contribution counts against their standing — this note must then be re-written at Task 0.2 and the sentence below
replaced.

**In the member's terms (ONE sentence):** *"When the Trust is opening families' collections month by month after a disaster, its contribution
messages to you use gentler words — but you get every message you would otherwise get, on the same days, with the same pool, amount and closing
date, and a contribution you miss counts exactly as it always does."*

**Checked against the Niyamavali:** §3.1 R7(G) is a TRUSTEE-RATIFIED clause (`-080`, activated `-081`): a personal event, bereavement included, does
⛔ excuse a missed contribution — CONSISTENT with PQ1 A and the deciding fact AGAINST pausing. The rest is ⚠ a READ OF THE DRAFT, ⛔ a check against
ratified text — BigDev said on 2026-12-16 *"Niyamavali is not ready"* (`-598`); the git-ignored draft was read 2026-12-17 (private corpus,
paraphrased): §3.3 (consequences touch standing and eligibility)
— ⛔ touched; §1.2 (contribution is voluntary, ⛔ a debt) — CONSISTENT with "when you can"; §1.3 (the contribution window) — ⛔ moved; §4.5 (⛔
shortfall framing) — a CONSTRAINT on the words (AC5). Result: ⛔ clause conflicts with the build; one clause decides PQ1's honest cost. Task 0.4
re-reads it when the text is ready — ⛔ a blocker ([[feedback_record_unattested_no_backfill]]).

## ⭐ FOUND FACTS (traced at the pin — re-verify by FUNCTION)

- **G1 — the everyday cycle-open words are ALREADY the epic's "whenever you can".** `notify.cycle_open.body` = *"In support of {family}'s family.
  This cycle's contribution is {amount}. Contribute when you can."* / *"… जब सुविधा हो, तब योगदान करें।"*; day 5 = *"{pool} — your pool is open;
  contribute when you can"*. ⇒ the disaster change is ⛔ "soften the cycle-open" (it is soft) — it is the CONTINUITY line (AC2) and the day-10 / 13 /
  14 reminders (AC3), where the everyday words carry a countdown (*"{days} days remaining"*), *"today is the final day"*, and — in the HINDI only —
  *"आपका योगदान … अपेक्षित है"* (*"your contribution … is expected"*; the English day 14 already says *"if you're able"*).
- **G2 — ⛔ close-of-cycle MESSAGE is sent to members today.** Story 8.14's `close-cycle-alert.ts` only transitions the alert `live → closed`; the
  domain `closeOfCycle.selectCloseOfCycleFraming` (`packages/domain/src/close-of-cycle/framing.ts`) has ⛔ app caller; `classifyCycleOutcome` feeds
  the drive PAGES only. The nearest close messages are the day-14 reminder and the channel `last_day` post ⇒ DL5.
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
- **G6 — push copy is always Hindi** (`deps.locale` unset in `boot.ts` ⇒ `DEFAULT_LOCALE`; the deferred item "Senders that ignore the member's
  chosen language (row 6-35)"); texts use the member's language. The disaster keys inherit this — ⛔ fixed here.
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
- **G11 — the cycle-open instant.** The parent fan-out is enqueued post-commit by the cycle-open worker AND by an hourly recovery sweep; the cycle's
  `committed_at` is read by `poolDomain.getCycleFreezeCommittedAt(db, cycleId)` (`packages/domain/src/pool/spawn.ts`) — the instant the 5.8 bridge
  and the 14.1 throttle both key on.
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
- **G16 — ⛔ rival owner.** `grep -rl "disaster" _bmad-output/implementation-artifacts/*.md` at the pin: only 14.1, 14.1a and this story; Story 8.1's
  AC4 *"Degraded-mode cycle-open (AR-66 disaster handling)"* is the 5.8 degraded bridge (`time_critical`), ⛔ the disaster window.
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
  *"— due {display}"* and must ⛔ repeat the date, and what BigDev and the Panel are shown is the RENDERED text (the words table) — DL10.

## ⭐ THE INVARIANTS

- **N1 — WORDS ONLY.** For the same database state and clock, the jobs enqueued with a window active and without one are IDENTICAL in every field
  but `disasterFraming` (alert, cycle, pool, members, `cycleDay`, `deadlineAtIso`, `timeCritical`), and each built `Alert` is identical in
  `alert_category`, recipient, `time_critical`, `sms` block, `pool_id` / deep link and `deadline_at` — only `title` / `body` (cycle-open) and
  `subject` / `deadlineDisplay` (reminders) may differ. ⇒ ⛔ message is paused, skipped, delayed, re-routed or added; the 5.7 inputs and the 5.8
  bridge are untouched by construction.
- **N2 — EVERY FACT STAYS.** The disaster words for each message carry the same facts as the everyday words: the pool, the family it supports, the
  contribution amount (cycle-open), *"not recorded yet"* (day 10), the closing DATE (days 13 / 14 — the countdown number goes; the date stays, in
  the `deadline_display` the renderer appends after *"— due"*, G19),
  and ⛔ word that says or implies the Trust has paused, stopped, closed or is unavailable (epic ⛔ (c)).
- **N3 — A FAILED READ IS THE ORDINARY WORDS, ⛔ SILENCE.** If the window read throws, the message goes out in the everyday words and an alarm is
  logged — ⛔ a retry that delays the send, ⛔ a skip. An envelope with ⛔ `disasterFraming` field (enqueued before deploy) renders the everyday words.
- **N4 — ONE READER, PER PARIWAR, AT A STATED INSTANT.** The window is read in exactly ONE `apps/jobs` file (allowlisted), through
  `getActiveDisasterWindow(db, pariwarId, at)` with the Pariwar bound explicitly — ⛔ `listActiveDisasterWindows('all')`, ⛔ the event stream, ⛔ a
  cache, ⛔ an env / config / flag switch (gate legs (iii) / (iv) extended to the file). The instant is DL1's.
- **N5 — DECIDED AT ENQUEUE, RENDERED FROM THE ENVELOPE.** The parent / sweep decides `disasterFraming` once per alert and stamps it on every child;
  the child and the builders read only the envelope (render stays a pure function of the payload — Epic 5's renderer contract). A retry renders the
  same words.
- **N6 — FAMILY WORDS UNTOUCHED.** ⛔ Edit to `claim.json`, the family's status surfaces or any `-596` string; the new member words never say "claim"
  / "दावा" (nor "request for support" — that phrase is for the family's own request) and never name or count held families.
- **N7 — DARK UNTIL ROW 71.** ⛔ Flag and ⛔ switch: the words render only while a window is active, and ⛔ window can be declared in production
  until Row 68 (whose new leg (f) points at Row 71). The words are PROPOSED until the Panel, BigDev's Hindi read, counsel and the tone-review row
  are recorded.

## ⏳ BUILD DECISIONS — DL1–DL10 (the AUTHOR's; BigDev answers at Task 0.2 — recommended option FIRST)

> Recorded verbatim in the Debug Log and as decision `<DEC>` (author-commit) BEFORE any code ([[feedback_governance_commits_precede_implementation]]).
> Invariants N1–N7 hold for the recommended options; re-read them after Task 0.2.

- **DL1 — the instant.** **A ⭐** cycle-open: the window active at the cycle's `committed_at` (the instant the 5.8 bridge and the 14.1 throttle key
  on — stable across the recovery sweep's re-runs); reminders: the window active at the sweep's `now` (a reminder describes the present — a window
  ended mid-cycle restores the everyday words the next day). *Cost:* within one cycle the cycle-open push and a later reminder can carry different
  framings (a window declared or ended in between) — each is true when sent. **B** both at send-time `now` — *Cost:* a recovery-sweep re-run of
  a cycle-open fan-out could frame differently from the first run for members not yet sent. **C** both at `committed_at` — *Cost:* a window
  declared mid-cycle never softens that cycle's day-13 / 14 reminders; an ended window keeps softening them.
- **DL2 — where the read lives.** **A ⭐** ONE new file `apps/jobs/src/scheduler/disaster-framing.ts` exporting
  `resolveDisasterFraming(deps: { pool: pg.Pool; onAlarm?: (m: string) => void }, pariwarId: string, at: Date, context: string): Promise<boolean>`
  (`context` = the alert id + the caller, for the alarm line — AC4) — its own `withPariwarScope` call (G10), `getActiveDisasterWindow(db, ids.pariwarId(pariwarId), at) !== null`, try/catch ⇒ `false` + alarm (N3); added to
  `REACH_ALLOWLIST` and to `NO_SWITCH_ROOTS` / `NO_MONEY_ROOTS`. *Cost:* one more allowlisted file, one extra short transaction per alert per tick on
  the `max: 2` pool (serial, after the existing reads). **B** a helper inside `packages/domain/src/disaster-window/` — *Cost:* jobs still name the
  module (`disasterWindow.…`) ⇒ the jobs file needs the allowlist entry anyway; nothing saved.
- **DL3 — a failed read.** **A ⭐** the everyday words + `onAlarm` (N3). *Cost:* during a database blip a member in a window can get the everyday
  (firmer) words for one message. **B** throw ⇒ the pg-boss retry — *Cost:* the reminder is DELAYED (and the day-14 one can miss its day) —
  contradicts N1. **C** assume a window (soft words on failure) — *Cost:* every Pariwar gets disaster words during a blip, a false statement that
  the Trust is in a disaster.
- **DL4 — which messages change.** **A ⭐** PUSH (and the WhatsApp ladder, which carries the same producer strings) for: cycle-open BODY (+ the
  continuity line; title unchanged); day-10, day-13, day-14 reminder SUBJECTS; day-13 DISPLAY (date without the countdown). Day 5 keeps its words
  (already *"contribute when you can"*); day-14 display keeps *"Today, {date}"*. ⛔ Texts (G3), ⛔ channel posts (already *"If you are able"*; their
  words are `-417` FS8's and in Story 5.14's counsel leg), ⛔ confirmed / mismatch / pending-match notices (about the member's own payment), ⛔ news /
  surveys. *Cost:* the day-10 TEXT (to a member the app could not reach) keeps *"Please contribute."* during a window — recorded as a follow-up row
  candidate (a DLT registration), ⛔ built. **B** A + texts — *Cost:* needs DLT-registered disaster texts first (Row 40 (a) is still open: ⛔ template
  id is set for ANY text). **C** reminders only, ⛔ continuity line — ⚠ **the Panel's if chosen** (it is PQ2 B — whether members are told; ⛔ a DL to
  answer here).
- **DL5 — close-of-cycle.** **A ⭐** ⛔ new message: the epic's *"close-of-cycle framing acknowledges the disaster context dignifiedly"* lands on the
  day-14 reminder (the last message of a cycle — G2), which thanks members for standing with every family. *Cost:* the epic's phrase is met on the
  nearest existing message, ⛔ a close-of-cycle message. **B** a NEW close-of-cycle push to every member of the Pariwar at Day 15 — *Cost:* a new
  message to every member every cycle (that is what members are TOLD — the Panel's if chosen), a new emitter, Story 7.8's templates unwired today.
- **DL6 — the app.** **A ⭐** ⛔ app change: the My Pool card keeps its own tone gradient (its countdown is a fact the member pulled, ⛔ a push), and
  the continuity notice INSIDE the app is a RUNBOOK step — CONDITIONAL on the Panel answering PQ2 A (the banner tells every member the same thing
  the continuity line does — a told-line, so it rides PQ2; under PQ2 B or C the runbook says ⛔ banner): when a window is confirmed, a Pariwar
  Admin posts a banner through the existing banners lane (Story 10.9; tone-reviewed; the PQ2-approved words; ⛔ the window's free-text
  `disaster_label`) and removes it when the window ends — written into `docs/disaster-window/README.md` (AC8). *Cost:* the day-13 push drops the
  countdown while the card may say *"3 days remaining"* — both true; the banner depends on a person doing the runbook step. **B** a
  member read of the window (a field on the `.strict()` card response + mobile) — *Cost:* a new member-facing disclosure surface, `apps/api` member
  module and `apps/mobile` in the gate's allowlist, a new member contract field — a story of its own.
- **DL7 — where the templates live.** **A ⭐** a key registry `packages/contracts/src/alerts/disaster-mode-templates.ts`
  (`DISASTER_MODE_CYCLE_OPEN_TEMPLATE_KEYS`, `DISASTER_MODE_REMINDER_TEMPLATE_KEYS` — the latter `satisfies Record<DeadlineReminderSendDay,
  ContributionLoopTemplateEntry>` with `band` DERIVED from `selectToneGradientKey`, so the card / push band coherence holds), re-exported from
  `alerts/index.ts`; the WORDS in `packages/i18n/locales/{en,hi}/contribution.json` under `notify.disaster.*` (scanned by `microcopy`). The epic's
  `packages/contracts/alerts/disaster-mode-templates` drops `src/` — recorded as a variance. *Cost:* none beyond the variance. **B** a separate i18n
  namespace — *Cost:* a new namespace must be added to `microcopy.yaml` `copy_globs` (or the gate is blind to it — [[feedback_gate_scope_semantic_coverage]]).
- **DL8 — dark, how.** **A ⭐** ⛔ flag, ⛔ migration, ⛔ new grant: the words appear only while a window is active, and ⛔ window can be declared in
  production until Row 68; Row 71 records the go-live legs and Row 68 gains leg (f) *"Row 71 met"*. *Cost:* if Row 68 closes before Row 71, the
  PROPOSED words would ship — Row 68 (f) is what stops that. **B** a feature flag default off — *Cost:* a flag on the window path (the gate's spirit
  is ⛔ switch decides pacing or framing) + `governance_boundary.yaml` allow entry + a ninth flag pinned off.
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

## ⏳ PANEL QUESTIONS — PQ1–PQ2 (ONE note, WRITTEN at Task 0.5 from the template, ⛔ sent — BigDev sends; non-blocking for the build)

- **PQ1 — during a window, does every member still get every contribution reminder (in gentler words), or are some paused?**
  ONE FACT: a contribution a member misses during a disaster still counts against their standing exactly as at any other time — the Panel's own
  R7(G) (`-080`): a personal event, bereavement included, gives ⛔ exemption; and Story 14.1 keeps every eligibility rule running in a window — so
  a paused reminder is a missed contribution the member was ⛔ told about.
  | | Option | What changes for a person | Cost |
  |---|---|---|---|
  | **A ⭐ (built)** | Every reminder, same days, gentler words | Members are told exactly as often as today | Members still get four reminders a cycle while grieving |
  | **B** | Keep day 5 and day 10 ("not recorded yet"); pause day 13 and day 14 | Two fewer messages a cycle | A member who had not given by day 10 gets ⛔ closing-date reminder; a skip can follow with nothing more said |
  | **C** | Pause every reminder during a window (the cycle-open message still goes) | Only the opening message | Members who forget miss the cycle silently; skips and lock-ins follow (R7) — the epic's own "silence that reads as abandonment" |
  ⚠ The evidence names a fourth shape — pausing reminders AND not counting a missed contribution during a window — as ⛔ an option: it suspends an
  eligibility rule, which Story 14.1's invariant forbids and the Niyamavali does not provide for; it would be a rule change, ⛔ a messages choice.
- **PQ2 — the words, and whether members are told the Trust is pacing families' collections (in the opening push, and in an in-app banner a
  Pariwar Admin posts — DL6).** The proposed English and Hindi AS RENDERED (table below, AFTER BigDev has read the Hindi — Task 0.3), with the
  renderer's fixed English *"Deadline reminder"* / *"— due"* shown and named (G19, DL10).
  ONE FACT: the continuity line tells EVERY member of the Pariwar that families' collections are being opened month by month — it promises ⛔ date
  (`-595` PQ3 A: no longest hold), and it can be UNTRUE in a quiet window: a window whose monthly cap is never reached holds ⛔ family back, yet the
  line still goes out while the window is active.
  | | Option | What changes for a person | Cost |
  |---|---|---|---|
  | **A ⭐ (built)** | The gentler words WITH the continuity line (and the runbook banner) | Members know why collections come month by month | Every member learns families are being paced; in a window that holds nobody back, the line overstates |
  | **B** | The gentler words WITHOUT the continuity line, ⛔ banner | Less pressure, ⛔ explanation | Members see fewer collections with no reason given — the epic's "silence that reads as abandonment" |
  | **C** | ⛔ change (the everyday words, which already say "when you can") | Nothing changes | Day 13 keeps its countdown and the Hindi day 14 its *"…अपेक्षित है"* — FR-98's line is unmet |

### The proposed words (PROPOSED — ⛔ approved; BigDev reads the Hindi at Task 0.3 BEFORE the note is written; edits recorded in the Debug Log)

**The new keys (the words a producer resolves):**

| Key (`contribution` namespace) | Everyday words (unchanged) | Disaster words — English | Disaster words — Hindi |
|---|---|---|---|
| `notify.disaster.cycle_open.body` | *"In support of {family}'s family. This cycle's contribution is {amount}. Contribute when you can."* | *"In support of {family}'s family. This cycle's contribution is {amount}. Contribute when you can. At this difficult time, collections for families are being opened month by month, with the support of their colleagues."* | *"{family} के परिवार के सहयोग हेतु। इस चक्र का अंशदान {amount} है। जब सुविधा हो, तब योगदान करें। इस कठिन समय में परिवारों के सहयोग संग्रह, साथियों के सहयोग से, महीने-दर-महीने शुरू किए जा रहे हैं।"* |
| `notify.disaster.deadline.day_10.subject` | *"{pool} — your contribution is not recorded yet"* | *"{pool} — your contribution is not recorded yet; contribute when you can"* | *"{pool} — आपका योगदान अभी दर्ज नहीं हुआ है; जब सुविधा हो, तब योगदान करें"* |
| `notify.disaster.deadline.day_13.subject` | *"{pool} — {days} days remaining in this cycle"* | *"{pool} — your pool is still open; contribute when you can"* | *"{pool} — आपका पूल अभी खुला है; जब सुविधा हो, तब योगदान करें"* |
| `notify.disaster.deadline.day_13.display` | *"{date} ({days} days remaining)"* | *"{date}"* | *"{date}"* |
| `notify.disaster.deadline.day_14.subject` | EN *"{pool} — today is the final day of this cycle; if you're able, please contribute to support {family}'s family"* / HI *"… आपका योगदान {family} के परिवार के सहयोग हेतु अपेक्षित है"* | *"{pool} — thank you for standing with every family at this time; if you are able, your contribution supports {family}'s family"* | *"{pool} — इस समय हर परिवार के साथ खड़े रहने के लिए धन्यवाद; यदि संभव हो, तो आपका योगदान {family} के परिवार के सहयोग हेतु होगा"* |

**What a member RECEIVES in a window** (push title / body; WhatsApp = *"title. body"*; G19 — the reminder title and *"— due"* are the renderer's
fixed English under DL10 A; `{date}` is the producer's operational date):

| Message | Title | Body (English locale; the Hindi locale renders the Hindi subject in the same English frame) |
|---|---|---|
| Cycle-open | *"Your pool is open — {pool}"* (unchanged) | the `notify.disaster.cycle_open.body` words above |
| Day 5 | *"Deadline reminder"* | *"{pool} — your pool is open; contribute when you can — due {date}"* (unchanged) |
| Day 10 | *"Deadline reminder"* | *"{pool} — your contribution is not recorded yet; contribute when you can — due {date}"* (+ the day-10 TEXT, unchanged — *"… Please contribute."*, DL4) |
| Day 13 | *"Deadline reminder"* | *"{pool} — your pool is still open; contribute when you can — due {date}"* (⛔ countdown) |
| Day 14 | *"Deadline reminder"* | *"{pool} — thank you for standing with every family at this time; if you are able, your contribution supports {family}'s family — due Today, {date}"* |

Unchanged during a window (the registry points at the everyday keys): `notify.cycle_open.title`, `notify.deadline.day_5.*`,
`notify.deadline.day_10.display`, `notify.deadline.day_14.display`. ⚠ ⛔ word names the disaster, its type or its free-text label (an admin wrote
it, ⛔ tone-reviewed; it may name a place or a cause), counts families, says "claim" / "दावा", says "the Trust's support" / "the Trust is
supporting" (`-583` item 1 — the support is the COLLEAGUES'), or promises a date.

## Acceptance Criteria

1. **AC1 — words only (N1, the load-bearing invariant).** Given the same database state and clock, when the cycle-open parent fan-out and the
   deadline-reminder sweep run once with a window active at the Pariwar and once without, then the enqueued child envelopes are equal in every field
   but `disasterFraming`, and for every member the built `Alert`s are equal in `alert_category`, recipient, `time_critical`, the `sms` block (present
   / absent and its contents), `pool_id`, `deadline_at` and every routing field — differing ONLY in `title` / `body` (cycle-open) or `subject` /
   `deadlineDisplay` (reminders). A test asserts this field-by-field for cycle-open, each of days 5 / 10 / 13 / 14 (day 10 WITH its text block),
   and a bridged (`timeCritical: true`) cycle-open; a mutant that drops a member, skips a day or flips `time_critical` under a window is RED.
2. **AC2 — cycle-open (DL1 A).** Given a cycle whose `committed_at` falls while a window is ACTIVE at its Pariwar (activated, ⛔ withdrawn, within
   `effective_from`–`expires_at`, ⛔ ended), when the parent fans out, then every child carries `disasterFraming: true` and each push body is
   `notify.disaster.cycle_open.body` (title unchanged). A window that is pending, withdrawn, ended before `committed_at`, activated after it, or at
   ANOTHER Pariwar ⇒ `false` and the everyday body. The recovery sweep's re-run of the same parent stamps the same value.
3. **AC3 — reminders (DL1 A).** Given a live alert on a send-day, when the sweep runs at `now` with a window active at that Pariwar at `now`, then
   the children carry `disasterFraming: true` and the subjects are the `notify.disaster.deadline.day_{10,13,14}.subject` words, day 13's display is
   the date with ⛔ countdown, and day 5 / day-10 display / day-14 display are the everyday words; each entry's `band` equals
   `selectToneGradientKey(day)` (the card / push coherence test extended to the disaster registry). A window ended before `now` ⇒ the everyday words.
   The day-14 channel `last_day` post is enqueued exactly as today.
4. **AC4 — the read (DL2 A, DL3 A, DL9 A).** The window is read ONLY in `apps/jobs/src/scheduler/disaster-framing.ts`, through
   `getActiveDisasterWindow(db, ids.pariwarId(pariwarId), at)` in its OWN `withPariwarScope` call, AFTER the fan-out's existing reads; a thrown read
   returns `false` and calls `onAlarm` with the alert id and Pariwar — and the send proceeds (a test makes the read throw and asserts the same jobs
   are enqueued with `disasterFraming: false`). A child envelope with ⛔ `disasterFraming` renders the everyday words. A live-DB leg proves the read
   AS THE PRODUCTION JOBS LOGIN'S SHAPE — a role created `NOLOGIN BYPASSRLS IN ROLE twt_service` (the pattern of
   `packages/domain/tests/integration/rls/degraded-bridge-sms-switch-policy-regression.spec.ts` AC12), ⛔ `SET ROLE twt_service` (the bare group is
   NOBYPASSRLS and the table is FORCE RLS with policies only `TO twt_app` — it sees ⛔ row, so every "⇒ false" leg would pass vacuously) — for:
   active ⇒ `true`; pending / withdrawn / ended / other-Pariwar ⇒ `false`; `at ≥ expires_at` ⇒ `false`; `at` before activation ⇒ `false`; plus the
   CONTROL leg: the bare `twt_service` group sees ⛔ row (so the BYPASSRLS login is what the grant serves). The read runs through a pool / adapter
   whose connections carry that role and can see the fixtures (TR10).
5. **AC5 — the templates and the words (DL7 A).** `packages/contracts/src/alerts/disaster-mode-templates.ts` exports the two registries (the reminder
   one `satisfies Record<DeadlineReminderSendDay, ContributionLoopTemplateEntry>`, bands derived), re-exported from `alerts/index.ts`; the five new
   keys exist in `en` AND `hi` `contribution.json` with the words BigDev approved at Task 0.3 (the table above until then); a copy test resolves EVERY
   disaster key through the REAL `t()` in both locales with the builder's real params (⛔ a transcribed fixture — [[feedback_stub_must_call_not_transcribe]])
   and asserts ⛔ stray `{` / `}`, ⛔ `₹₹`, ⛔ "claim" / "दावा" / "request for support" / "सहायता का अनुरोध", ⛔ "Trust's support" / "Trust is
   supporting" / "ट्रस्ट का सहयोग" (`-583` item 1), and every fact of N2 present (pool, family, amount; ⛔ `{days}` and ⛔ `{date}` in any disaster
   SUBJECT — the renderer appends the date after *"— due"*, G19); a render test through `packages/channels`' real renderer asserts the RENDERED
   day-13 / day-14 bodies equal the words table's "what a member receives" rows (the date appears exactly once); `pnpm microcopy:test && pnpm microcopy:check` is green, and planting `URGENT` in one new Hindi AND one new English value turns it RED (revert after).
6. **AC6 — unchanged (N1, N6).** ⛔ diff to: `contribution-sms-templates.ts` and every `sms.*` value; `channel_post.*` and the announcement-channel
   poster; the confirmed / mismatch / pending-match builders; `contribution-notify.ts` (`fanOutAlert`, `evaluateCostOptimization` inputs,
   `degradedModeActiveFor`); `resolveReminderSuppressions`; `packages/channels` (`render.ts` — DL10 A); the My Pool card contract and
   `apps/mobile`; `apps/api` source (its ONE change is the builder call in `apps/api/tests/integration/announcement-channels.spec.ts` — DL9);
   `claim.json` and any family surface; `packages/domain/src/disaster-window/` behaviour (comments only — Task 7.3). The README and the story say 5.7 is ⛔ active in production
   (G4) — ⛔ claim it "persists" as a live behaviour.
7. **AC7 — the gate (G8).** `REACH_ALLOWLIST` gains exactly `apps/jobs/src/scheduler/disaster-framing.ts`; `NO_SWITCH_ROOTS` and `NO_MONEY_ROOTS`
   gain it too; `lib.test.ts` keeps its positive control on `apps/jobs/src/disaster-dispatch.ts` UNCHANGED and still RED, and gains (i) a leg that
   the new file is allowed, (ii) a leg that a SIBLING `apps/jobs/src/scheduler/contribution-notify-triggers.ts` naming `disasterWindow` is still
   FOUND (the allowlist is the one file, ⛔ the directory), (iii) a leg that the new file reading `process.env` is FOUND by leg (iii); each new leg's
   mutant is RED. `pnpm disaster-mode:test && pnpm disaster-mode:check` (the root scripts; `ci-local.sh` runs the same pair) is green at the tip; the README's "expected extension" paragraph becomes "the extension, added by
   Story 14.2" (what it reads, at which instant, that it decides words only). ⚠ The positive control's TITLE says *"(14.2 adds it, with review)"*
   — keep the test unchanged (its path is still un-allowlisted) and add a one-line comment that 14.2 added a DIFFERENT file.
8. **AC8 — the runbook and the docs (DL6 A).** `docs/disaster-window/README.md` gains a section *"What members are told during a window"*: what
   changes (the words of four push messages), what does ⛔ (who, when, channels, texts, channel posts, the card, eligibility), the instant (DL1),
   the renderer's fixed English frame (G19), and the runbook step — ONLY IF the Panel answered PQ2 A (until then the section says the step is ⏳
   awaiting the Panel): on confirmation a Pariwar Admin posts a continuity banner through the banners lane (tone-reviewed; ⛔ the free-text label;
   the words approved with PQ2) and removes it when the window ends — ⛔ a requirement the system enforces, stated as such. Its *"⛔ change member-facing
   messages or their cadence — Story 14.2"* line is updated to say what 14.2 did (words, ⛔ cadence).
9. **AC9 — records.** Before any code: decision `<DEC>` (author-commit — DL1–DL10 as answered, the Policy meaning, Row 71, Row 68 leg (f)); the
   Panel note (PQ1 + PQ2, from the template, ⛔ sent); roster Row `<ROW>` `disaster-window-member-words` with legs (a) the Panel's PQ1 + PQ2 answers
   and any change they need BUILT, (b) BigDev has read the Hindi (dated line — Task 0.3), (c) counsel has reviewed the words (review-scope charter;
   asked-or-accepted shape as `-419`), (d) a non-author reviewer's sign-off for the disaster push templates recorded in
   `docs/tone-review-checklist.md` § *"Ad-hoc copy-review record (surfaces with no publish endpoint yet)"* (the build writes the row as OWED,
   un-attested — Task 8.6), (e) the story built and landed. Row 68's closure criteria are amended BY NAME in `<DEC>` — leg (f) *"Row `<ROW>`
   met"* added and *"ALL FIVE"* → *"ALL SIX"* — the way `-597` item 5 added leg (e); ⛔ an unrecorded edit of the row. At the end:
   `deferred-work.md` items for the day-10 text (DLT), the card coherence (DL6 cost) and the English reminder frame (DL10 cost — a dated line on
   the existing 8-8 item, ⛔ a duplicate); `14.1-R2-W1` recorded NOT fired and `14.1-CR3-W1` recorded considered-⛔-addressed, each with its reason;
   the sprint-status ledger.

## Tasks / Subtasks

- [ ] **Task 0 — Preflight (STOP conditions first)** (AC9)
  - [ ] 0.1 `git fetch origin`; `git merge-base --is-ancestor efbd2b84 HEAD` (footgun #11); `git log efbd2b84..origin/main` — READ every new
    decision, routing note and `_bmad-output` diff for a ruling on member words in a window, Row 69's story, or a change to `active.ts` / the gate
    (footguns #4, #6, #15, #23). READ LIVE: decision top (`<DEC>`), roster top (`<ROW>`), `PERMISSION_CATALOG_VERSION` (must stay 72), flags (8).
    ⛔ STOP if a Panel ruling now covers member words in a window — re-plan from it.
  - [ ] 0.2 Put DL1–DL10 to BigDev (AskUserQuestion, recommended first); record the answers VERBATIM in the Debug Log; re-read N1–N7 and the
    Policy meaning against them. Any answer marked *"the Panel's if chosen"* (DL4 C, DL5 B) ⇒ a PQ in the note, ⛔ built; DL10 B ⇒ re-plan (it
    changes every reminder's everyday words — the new heading goes into the PQ2 note).
  - [ ] 0.3 Put the Hindi table in front of BigDev ([[user_bigdev_reads_hindi_member_copy]]) — EVERY Hindi value beside its English, AND the
    "what a member receives" table (the English frame around the Hindi); record edits verbatim and a dated Row `<ROW>` (b) line. ⛔ Write "Hindi
    reviewed" before they have read it. Any edit re-runs AC5's assertions (⛔ `{date}` in a subject; ⛔ "Trust's support").
  - [ ] 0.4 Niyamavali: if BigDev says the text is now ready, re-read §3.1 R7(G), §3.3, §1.2, §1.3, §4.5 and update the Policy meaning's check line;
    else leave it as the dated draft read (⛔ backfill).
  - [ ] 0.5 WRITE the Panel note `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-<dd>-14-2-member-words-in-a-window.md` from the
    TEMPLATE (plain question, ONE fact, options with honest costs, stakes, trust section, plain English, THEN evidence E1–E4 with re-run commands).
    ⛔ Send it; BigDev sends ([[feedback_shown_to_panel_means_sent]]).
  - [ ] 0.6 Governance commits FIRST, on the story branch: decision `<DEC>`; roster Row `<ROW>` + Row 68 leg (f); the note. ⚠ `.decision-log.md` is
    newest-first — prepend; if the write is refused, ask once ([[project_decision_log_writes_user_inserted]]).
- [ ] **Task 1 — the template registry** (AC5)
  - [ ] 1.1 `packages/contracts/src/alerts/disaster-mode-templates.ts`: `DISASTER_MODE_CYCLE_OPEN_TEMPLATE_KEYS = { titleKey: CYCLE_OPEN_TEMPLATE_KEYS.titleKey,
    bodyKey: 'notify.disaster.cycle_open.body' }`; `DISASTER_MODE_REMINDER_TEMPLATE_KEYS` — day 5 → the everyday entry; 10 → disaster subject +
    everyday display; 13 → disaster subject + disaster display; 14 → disaster subject + everyday display; `band: selectToneGradientKey(day)`;
    `as const satisfies Record<DeadlineReminderSendDay, ContributionLoopTemplateEntry>`. Doc-block: what changes, N1, DL7's path variance.
    ⛔ An identifier or string matching `/disaster[_-]?(window|throttle|budget)/i` in this file (it would need the allowlist — G8).
  - [ ] 1.2 Re-export from `packages/contracts/src/alerts/index.ts`; extend `packages/contracts/tests/contribution-loop-templates.test.ts` (or a sibling
    `disaster-mode-templates.test.ts`): registry total over the send days, bands equal `selectToneGradientKey`, day 5 / displays point at the
    everyday keys as listed. ⚠ Contracts tests sit outside `tsc` ([[project_contracts_tests_outside_tsc]]) — run vitest, ⛔ only typecheck.
- [ ] **Task 2 — the words** (AC5)
  - [ ] 2.1 Add the five keys to `packages/i18n/locales/en/contribution.json` and `hi/contribution.json` (alphabetical position as the file keeps
    it; hand-format — Prettier is ⛔ enforced, ⛔ `--write`, [[project_prettier_not_enforced]]); the words are Task 0.3's. ⚠ Hindi `{family}` /
    `{pool}` / `{amount}` / `{date}` tokens must match the English exactly; amounts stay Latin numerals (amendment A2 — `formatCurrency(…, 'en')`).
  - [ ] 2.2 Run the i18n parity / key tests the package already has (`ls packages/i18n/tests`) and the `microcopy` gate; plant `URGENT` in one new
    value per locale ⇒ RED, revert.
- [ ] **Task 3 — the one reader + the gate** (AC4, AC7)
  - [ ] 3.1 `apps/jobs/src/scheduler/disaster-framing.ts` per DL2 A: `resolveDisasterFraming(deps, pariwarId, at)` — own `withPariwarScope`,
    `disasterWindow.getActiveDisasterWindow(db, ids.pariwarId(pariwarId), at) !== null`, catch ⇒ alarm + `false`. Doc-block: N3, N4, DL1, why the
    read is its own transaction (G10), that it reads ⛔ `'all'` (so `active.ts`'s trigger (a) does ⛔ fire), the gate entry.
  - [ ] 3.2 `scripts/disaster-mode-invariant/lib.ts`: the file into `REACH_ALLOWLIST`, `NO_SWITCH_ROOTS`, `NO_MONEY_ROOTS`; `lib.test.ts` legs per
    AC7 with mutants; README per AC7. Run `pnpm disaster-mode:test` and `pnpm disaster-mode:check`.
- [ ] **Task 4 — the builders** (AC1–AC3, AC5)
  - [ ] 4.1 `buildCycleOpenAlert` and `buildDeadlineReminderAlert` (`contribution-notify-triggers.ts`) take a REQUIRED `disasterFraming: boolean`;
    choose `DISASTER_MODE_*` vs everyday keys from it; ⛔ other line changes (params, `sms` block, `time_critical`, category — N1). Re-grep the
    call sites (`buildCycleOpenAlert\|buildDeadlineReminderAlert` across `apps` and `packages`) and update each test caller DL9 names.
  - [ ] 4.2 `ContributionNotifyChildPayload` gains `readonly disasterFraming?: boolean`; `alertFor` passes `p.disasterFraming ?? false` to both
    builders. ⛔ The pending-match / confirmed / mismatch builders.
- [ ] **Task 5 — deciding it at enqueue** (AC2, AC3, AC4)
  - [ ] 5.1 `runContributionNotifyParent`: AFTER the candidates read (unchanged, in its own scope call), read the cycle's `committed_at`
    (`poolDomain.getCycleFreezeCommittedAt(db, p.cycleId)`) in its OWN scope call inside the SAME try/catch as the framing read — ⛔ inside the
    candidates' callback (a throw there rolls the candidates read back and retries the whole fan-out — TR3); a throw OR `committed_at === null` ⇒
    `false` + alarm (N3); else `resolveDisasterFraming(deps, pariwarId, committedAt, \`cycle_open:${p.alertId}\`)`; stamp `disasterFraming` on
    every `enqueuePoolBatch` payload. (Simplest shape: one helper in `disaster-framing.ts` that takes the cycle id and does both reads in one own
    scope call, all under one catch.)
  - [ ] 5.2 `runDeadlineReminderSweep`: once per alert row, AFTER `isDeadlineReminderSendDay` passes and the existing reads,
    `resolveDisasterFraming(deps, row.pariwar_id, now, \`deadline_reminder:${row.alert_id}:${cycleDay}\`)`; stamp it on every child of that alert. ⛔ Change to the `last_day` post enqueue, the
    ordering, the limit or the per-pool try/catch.
  - [ ] 5.3 ⚠ Pool pressure: the extra scope call is serial on the jobs domain pool (`max: 2`) — ⛔ run it in `Promise.all` with another scope call
    ([[project_jobs_pool_two_connection_starvation]]).
- [ ] **Task 6 — tests** (AC1–AC5)
  - [ ] 6.1 `apps/jobs/tests/contribution-notify-triggers.test.ts` (fake deps, the file's existing pattern): AC1's field-by-field equality for
    cycle-open (plain and bridged) and each send-day (day 10 with the text block); AC2 / AC3 framing selection; AC4's throwing read; an envelope
    without the field. ⚠ That file's `@twt/domain` mock spreads the ACTUAL module and its `withPariwarScope` stub hands `{ marker: 'db' }` to the
    callback — the real `getActiveDisasterWindow` throws on it, so every test would silently take the failure path (`false` + an extra alarm) and
    AC1's "window active" run would equal the "no window" run (VACUOUS). ⇒ mock the framing seam (`vi.mock('../src/scheduler/disaster-framing.js')`
    or `disasterWindow.getActiveDisasterWindow`) explicitly; AC1's active run ASSERTS `disasterFraming: true` was stamped; existing tests that count
    `onAlarm` calls stay unchanged (the default mock returns `false` WITHOUT an alarm). Each new leg's mutant RED (say "proven RED" only for legs
    actually mutated — [[feedback_say_proven_red_only_for_legs_actually_mutated]]).
  - [ ] 6.2 A live-DB leg (read the harness first — the domain live suites under `packages/domain/tests/integration/` and the jobs
    `contribution-notify-live.test.ts`; the live-DB conventions in [[index_ci_and_db_tests]]): `resolveDisasterFraming` as AC4's BYPASSRLS login
    shape (TR10), across AC4's window states plus the bare-group control, with fixtures from `packages/domain/tests/integration/disaster-window/_fixtures.ts`
    (`seedDisasterActors`, `recordLiveDecision`, `declareWindow` — a recorded decision first and `pariwar_admin`-granted signers, `0240` checks them
    for every actor — TR11). ⚠ `resolveDisasterFraming` opens its OWN connection via `withPariwarScope(deps.pool, …)`, so fixtures seeded inside the
    test's rolled-back transaction are INVISIBLE to it: either commit them on a fresh Pariwar and clean up, or pass a pool adapter whose `connect()`
    hands out the test's client (and whose role is the login shape). "Expired" = `at ≥ expires_at` (⛔ clock travel). ⚠ Read `today` from the DB
    for IST/UTC date windows ([[project_ist_vs_utc_test_date_window]]); test-only DDL ⛔ on shared tables ([[project_test_only_ddl_use_pg_temp_clone]]).
  - [ ] 6.3 The copy test of AC5 through the real `t()` in both locales, and the RENDERED-body test through `packages/channels`' real renderer
    (build the alert with the real builder, render it, compare with the "what a member receives" table — the date exactly once; TR13).
- [ ] **Task 7 — docs and routing comments** (AC7, AC8)
  - [ ] 7.1 `docs/disaster-window/README.md` per AC8.
  - [ ] 7.2 `scripts/disaster-mode-invariant/README.md` per AC7.
  - [ ] 7.3 `packages/domain/src/disaster-window/active.ts` — the `listActiveDisasterWindows` DELIBERATE block: record that 14.2 landed reading
    PER PARIWAR (`getActiveDisasterWindow`), so trigger (a) has ⛔ fired; ⛔ code change. `events.ts` — ⛔ change needed (its sentence is now true).
    ⛔ Edit `0239` / `0240` (applied migrations are FROZEN, comments included — the `twt_service` re-examination is recorded in the decision instead:
    no dispatcher-own role exists, the jobs login reads through `twt_service`, SELECT only).
- [ ] **Task 8 — the gates and the records** (AC6, AC9)
  - [ ] 8.1 `git diff efbd2b84 --stat` and confirm AC6's ⛔-touched list holds; `pnpm -w typecheck`, the jobs / contracts / i18n unit suites, the
    gate, `microcopy`, ESLint per package cwd ([[project_eslint_config_per_package_cwd]]); `ci:local` before review (ADR-0047 local mirror — read
    [[index_ci_and_db_tests]] for the known machine-state reds).
  - [ ] 8.2 Story Change Log, File List, Completion Notes (what was NOT done and why: texts, channel posts, card, close-of-cycle message, the
    banner is a runbook step).
  - [ ] 8.3 `deferred-work.md`: (i) the day-10 text keeps *"Please contribute."* in a window (a DLT registration — re-trigger: Row 40 (a) met, or the
    Panel asks); (ii) the card's countdown vs the softened day-13 push (DL6 cost — re-trigger: a member read of the window); (iii) push copy ignores
    the member's chosen language (G6, the existing LS11 item — cite it, ⛔ a duplicate); (iv) the English reminder frame stays in a window (DL10
    cost — a dated line on the existing 8-8 item, Task 8.4).
  - [ ] 8.4 `14.1-R2-W1`: a dated line "NOT fired by Story 14.2" (SELECT only, ⛔ INSERT). `14.1-CR3-W1`: a dated line "CONSIDERED by Story 14.2,
    ⛔ addressed" (14.2 calls the active read unchanged and returns a boolean to jobs; it adds ⛔ staff surface where a Pariwar name would show).
    The 8-8 "HARDCODED ENGLISH scaffolding" item: a dated line that 14.2's disaster subjects are written for the frame and the frame stays (DL10).
  - [ ] 8.6 `docs/tone-review-checklist.md` § *"Ad-hoc copy-review record (surfaces with no publish endpoint yet)"*: a row for the five disaster
    push keys (en + hi), reviewer and date ⏳ OWED, un-attested (the 11b.4 precedent) — Row `<ROW>` (d) is met only when a non-author reviewer fills it.
  - [ ] 8.5 Sprint-status: row → `review` and ONE combined ledger entry (safe prepend — [[project_sprint_status_safe_prepend]]; cite by row block,
    ⛔ line).

## Dev Notes

### Traps

- **TR1 — the gate's positive control.** `lib.test.ts` plants `apps/jobs/src/disaster-dispatch.ts` and EXPECTS it to be found. ⛔ Name your file that,
  and ⛔ allowlist `apps/jobs/src/` or `apps/jobs/src/scheduler/` as a directory — the control (and AC7 (ii)) must stay RED.
- **TR2 — the reach regex is broad.** An identifier like `disasterWindowActive`, a plain string `'disaster_window'` or a template literal WITHOUT
  `${}` naming it, in any non-allowlisted file (the triggers file included), fails leg (i). ⚠ A template literal WITH `${}` is ⛔ scanned (a gate gap
  — `findModuleUses` reads plain strings and no-substitution templates only): ⛔ rely on it; keep every window name inside the one allowlisted file
  regardless. Name the payload field `disasterFraming` and the log prefix `[jobs] disaster-framing` (neither matches).
- **TR3 — a read error inside a shared transaction.** Putting `getActiveDisasterWindow` inside the parent's existing `withPariwarScope` callback
  means its error rolls back and FAILS the candidates read — the whole fan-out throws and retries (a DELAY, against N1/N3). Own scope call, or a
  SAVEPOINT.
- **TR4 — the instant for cycle-open is `committed_at`, ⛔ the alert's `published_at` or `now`.** Read it with `getCycleFreezeCommittedAt` (the same
  call the sweep makes). A window ACTIVATED after `committed_at` does ⛔ frame that cycle's opening message (it was not in force when the cycle
  opened) — tested (AC2).
- **TR5 — `ended_at` can move.** A superseding confirm REWRITES the old window's `ended_at` to `greatest(now, new.effective_from)` (`-594` / 14.1
  v1.2). Reading at a past `committed_at` stays stable because the rewrite is ≥ the confirm time; ⛔ write logic that caches "active" across alerts.
- **TR6 — `t()` throws on a missing key or param.** The day-13 disaster subject uses `{date}`, ⛔ `{days}`; the builder's params object carries both,
  so an extra param is harmless but a MISSING token in either locale is a 500-class failure for the whole child job. The real-`t()` copy test is
  the guard (AC5).
- **TR7 — Hindi tokens.** A Hindi value whose `{family}` is spelled differently, or that adds `₹` before the pre-formatted `{amount}` (*"a literal ₹
  would ship ₹₹"*), passes typecheck and ships broken copy. The copy test asserts ⛔ `₹₹` and ⛔ stray braces in both locales.
- **TR8 — the microcopy gate is a regex floor, ⛔ a tone review.** Green proves only that no listed pattern matched
  ([[feedback_gate_scope_semantic_coverage]]); the human sign-off is Row `<ROW>` (d).
- **TR9 — fixtures.** `disasterFraming` becomes a required builder input (DL9 A): every direct builder call — the three test files DL9 names,
  `apps/api`'s spec included — must pass it. ⛔ Make it optional to quiet the compiler.
- **TR10 — the role the read runs as.** The live-DB harness connects as a superuser; production jobs connect as a BYPASSRLS login that inherits
  `twt_service`. ⛔ Model it with `SET ROLE twt_service`: the NOLOGIN group is NOBYPASSRLS and the window table is FORCE RLS with policies only
  `TO twt_app`, so the group sees ⛔ row — every "⇒ false" leg passes vacuously and "active ⇒ true" goes RED. Create the login shape
  (`NOLOGIN BYPASSRLS IN ROLE twt_service`, as the degraded-bridge AC12 spec does — footgun #83 (b) is this trap) and keep the bare-group leg as
  the CONTROL (AC4).
- **TR11 — 0240 checks signers for every actor.** A fixture that inserts a window directly without a recorded decision and `pariwar_admin` grants
  for its signers is refused by the database — use `packages/domain/tests/integration/disaster-window/_fixtures.ts` (`seedDisasterActors`,
  `recordLiveDecision`, `declareWindow`).
- **TR13 — the English frame (G19).** The renderer appends *"— due {deadline_display}"* to every reminder subject and titles it *"Deadline
  reminder"*. A disaster subject carrying `{date}` renders the date TWICE; a subject that ends in a full stop renders *"…. — due …"*. Write subjects
  as one clause, test the RENDERED body (AC5), and ⛔ edit `render.ts` under DL10 A.
- **TR12 — the words are PROPOSED.** ⛔ Write "approved", "ratified" or "reviewed" anywhere (code doc-block, README, i18n `$comment`, PR text) until
  the Row `<ROW>` leg that says so is recorded ([[feedback_record_unattested_no_backfill]]).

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

- NEW: `packages/contracts/src/alerts/disaster-mode-templates.ts`; `apps/jobs/src/scheduler/disaster-framing.ts`; (optional)
  `packages/contracts/tests/disaster-mode-templates.test.ts`; the Panel note.
- UPDATE: `packages/contracts/src/alerts/index.ts`; `packages/i18n/locales/{en,hi}/contribution.json`;
  `apps/jobs/src/scheduler/contribution-notify-triggers.ts`; `apps/jobs/tests/contribution-notify-triggers.test.ts` (+ a live-DB leg);
  `apps/jobs/tests/alert-sms-send-live.test.ts` and `apps/api/tests/integration/announcement-channels.spec.ts` (the builder's new required input
  only — DL9); a `packages/channels` render TEST for AC5's rendered bodies (⛔ `render.ts`);
  `scripts/disaster-mode-invariant/{lib.ts,lib.test.ts,README.md}`; `docs/disaster-window/README.md`; `docs/tone-review-checklist.md` (the owed
  row); `packages/domain/src/disaster-window/active.ts` (comment only); `.decision-log.md`; `docs/launch-gate-inventory/inventory-roster.md`;
  `_bmad-output/implementation-artifacts/deferred-work.md`; `sprint-status.yaml`.
- ⛔ TOUCH: AC6's list; migrations `0239` / `0240`.

### Testing standards

Unit with fake deps for selection and N1 equality; one live-DB leg for the grant and the window states; the real-`t()` copy test in both locales;
the gate's `lib.test.ts` legs with mutants; `microcopy` planted-violation sanity. Name what each green proves and what it does ⛔
([[feedback_gate_scope_semantic_coverage]]).

### Previous story intelligence (14.1 / 14.1a)

- Re-locate cites by function; the 14.1 reviews found exact-but-wrong-function cites and path-keyed gate legs that saw nothing through barrels —
  the gate now keys on identifiers (G8).
- 14.1a changed the live-DB fixtures: a window needs a recorded decision and `pariwar_admin`-granted signers (TR11).
- Both stories' landing records separate "built" from "go-live" ([[project_not_in_production_merge_is_not_golive]]) — Row `<ROW>` is this story's
  go-live gate; landing closes only its leg (e).
- Recent commits are records-heavy (`records(14.1a): …`); governance commits precede code; land by fast-forward ([[feedback_land_prs_by_fast_forward]]).

### References

- `_bmad-output/planning-artifacts/epics.md` — Epic 14 intro, Story 14.2, AR-66; Stories 8.8, 5.7, 5.8, 2.2.
- `_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md` — FR-98; §2.1 (Sushil).
- `_bmad-output/planning-artifacts/ux-design-specification.md` — Experience Principles #4; Primary Emotional Goals #3; the My Pool tone gradient.
- `_bmad-output/planning-artifacts/architecture.md` — Cross-Cutting Concerns #19; §1.4 job classes.
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-15-14-1-held-family-told.md` (E2) and
  `…-2026-12-16-14-1-family-told-followup-and-status-tracker.md` — the family / member boundary.
- `.decision-log.md` — `-594`, `-595`, `-596`, `-597`, `-598`, `-583`, `-584`, `-589`, `-590`, `-417`, `-419`.
- `docs/launch-gate-inventory/inventory-roster.md` — Rows 40, 68, 69, 70.
- `docs/disaster-window/README.md`; `scripts/disaster-mode-invariant/`; `docs/tone-review-checklist.md`; `docs/tone-guide.md`;
  `docs/legal-counsel-engagement/review-scope-charter.md`; `microcopy.yaml`.
- `_bmad-output/implementation-artifacts/14-1-…md`, `14-1a-…md`, `8-14-close-of-cycle-emitter.md`.

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

- Ultimate context engine analysis completed - comprehensive developer guide created (2026-12-17, `bmad-create-story 14.2`).

### File List

## Change Log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-17 | Created by `bmad-create-story 14.2` at `efbd2b84`, in its own worktree. Three read-only research passes (governance; code substrate; planning docs) plus spot-checks of the load-bearing code claims (the cost toggle, the gate's positive control, the everyday copy, the sweep and the child builders, the jobs DB wiring). DL1–DL9 and PQ1–PQ2 PROPOSED; ⛔ code, ⛔ decision entry, ⛔ Panel note, ⛔ roster row yet. |
| 1.1 | 2026-12-17 | One fresh-context checklist validation (checklist + footgun list + code re-trace), its three criticals spot-checked in the repo before applying; 3 critical / 8 should-fix / 9 low — ALL applied. CRITICAL: (C1) the live-DB leg under `SET ROLE twt_service` could not pass — the group is NOBYPASSRLS on a FORCE-RLS table with `twt_app`-only policies (every "false" leg vacuous) and `withPariwarScope` opens its own connection that cannot see rolled-back fixtures ⇒ AC4 / TR10 / Task 6.2 now model the BYPASSRLS login (`NOLOGIN BYPASSRLS IN ROLE twt_service`, the degraded-bridge AC12 pattern) with a bare-group control and committed fixtures or a client adapter; (C2) `render.ts` wraps every reminder as *"Deadline reminder"* + *"{subject} — due {display}"* (the open 8-8 deferral) — new G19, DL10, TR13; the day-13 / 14 subjects rewritten as single clauses with ⛔ date; a "what a member receives" table; a rendered-body test in AC5; (C3) the continuity line said *"the Trust is supporting"*, which `-583` item 1 rejects (*"Not Trust's support although it's true"*) and the story had half-quoted — reworded to the colleagues' support, `-583` labelled author-commit, an AC5 assertion added. Should-fix: DL9's test callers include `alert-sms-send-live.test.ts` and `apps/api`'s `announcement-channels.spec.ts` (AC6 carve-out); R7(G) is Trustee-ratified (`-080`, `-081`) ⛔ draft; Task 5.1 reads `committed_at` in its own scope under the framing catch; Task 6.1 mocks the framing seam (the harness's `{marker:'db'}` would make AC1 vacuous); `resolveDisasterFraming` takes a `context` for the alarm; the DL6 banner rides PQ2 (conditional on A) and DL4 C is the Panel's; PQ2's one fact states the line can overstate in a quiet window. Low: `-598` DL9 mis-cite → `events.ts` header / `-594` DL8; TR11 fixtures path; TR2's gate gap (templates with `${}`); "is expected" is Hindi-only; `-584` Q3 A / `-589` / `-590` scope stated; Row 68 leg (f) by amendment in `<DEC>` (ALL FIVE → SIX); Row 71 (d) names the ad-hoc copy-review section and Task 8.6 writes the owed row; `14.1-CR3-W1` "considered, ⛔ addressed" (⛔ "not fired"); the positive control's title note. The sprint row is flipped `backlog → ready-for-dev` with the story commit. |
