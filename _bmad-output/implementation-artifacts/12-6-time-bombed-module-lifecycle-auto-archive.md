---
baseline_commit: eae6f7f2
---

<!--
PINNED: `eae6f7f2` = `origin/main` (2026-12-04, after `git fetch origin`; the 3.16a-CF1 (2) records). The story lives on branch
`story/12-6-time-bombed-module-lifecycle-auto-archive` in its OWN worktree (`.claude/worktrees/12-6-module-auto-archive`).
Every `apps/` / `packages/` claim below was derived at the pin on 2026-12-04 by reading the code (three read-only research passes,
then hand re-reads of `state.ts`, `commands.ts`, `activation-sweep.ts`, `module-activation.ts`, `module-lead-handoff.ts`,
`lead-handoff.ts`, `0193`'s guard function and the admin copy). Treat each as perishable: re-locate by FUNCTION, never by line,
at Task 0.1.

STATUS: done (2026-12-06 — v1.6: LANDED on `main` by fast-forward, PR #376, tip `4c9cdf05`; GitHub's `ci.yml` on that tip 41/41 on the PR and again on `main`). v1.5: two code reviews done, their patches applied and re-reviewed; v1.4's "done" had been ahead of the landing — R12.6-3. Built by `bmad-dev-story 12.6`: Tasks 0–7 done; the build's `ci:local` 41/41 green on a fresh container is for `9dbb7f2c` — the full `ci:local` on the patched tree (`3fdd84be`): attempt 1 41 of 42 jobs green with `integration-tests` red on a known intermittent (#13); attempt 2 (that job alone, fresh container) green — R12.6-4.
Task 8 (records at landing) was written AFTER the fast-forward, by its own title (the 12.4b precedent).

GLYPH REGISTER: ⭐ = action / emphasis · ⚠ = hazard. Negations are written in PLAIN WORDS ("No …", "Do NOT …", "is NOT …"), so a
skim cannot invert them. (`⛔` appears only inside quotations of rulings and code comments that use it.)

ADDRESSING RULE: never cite file:NNN into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` — they are newest-first
files. Cite the decision id + clause, the item heading, or the row key. Line numbers into other files are perishable hints.

LETTERS: G = found facts · QE = build decisions · I = invariants · TR = traps · KD = carried to other owners. Carried items from
earlier stories keep THEIR labels: C1/C2/C3/C10/C13 and RVD4/RVD5 (12.1), RD1/RD4 (12.2 code review), KC-3 (12.3), K-2 (12.5),
KB-5/KB-7 (12.5b). ⚠ `deferred-work.md` uses the label C13 twice — cite the HEADING.

NUMBERS — read 2026-12-04 across every ref (all heads and remotes, after `git fetch origin`) and the worktree list. Each is a FLOOR;
a number belongs to the first COMMIT on any branch (`-366` decision 6).
- Decisions: newest on every ref is `2026-12-03-551` ⇒ this story's author-commit is **≥ `2026-12-04-552`** — re-grep every ref first.
- Migrations: newest is `0229_data-export-offer-gate-verdict` ⇒ this story's migration is **`0230`** (QE3 indexes; QE8 guard).
- Roster: highest row is Row 63. This story adds NO row; it adds a dated line on Row 26 `jobs-db-role` (G16).
- RBAC: no new key under the recommended QE6 (B). Contracts: no enum change. Member-facing wording: none (I6).
- Ledger: newest label on every ref is `2026-12-04e` ⇒ this creation is **`2026-12-04f`**; later entries ≥ `2026-12-04g`.
-->

# Story 12.6: Time-Bombed Module Lifecycle + Auto-Archive `[CONSUMER]`

Status: done

## ⭐⭐ WHAT THIS STORY IS, IN ONE PARAGRAPH

A partner offer has an end date (`valid_until`) and, if capped, a number of places. Today nothing ever ARCHIVES an offer on its
own: one past its end date stays `active` (or `scheduled`, or `draft`) forever, and one whose last place went stays `active` at
0 places. The member never sees the difference — Story 12.3's shelf already hides any offer outside its window or out of places
(`OFFERABLE_MODULE_SQL`, KC-3) and the lead route refuses it — but the RECORD is wrong: the admin console shows "Live" for an
offer that ended, and the module's event stream never says it ended. This story builds the system sweep that archives such an
offer with the right reason (`valid_until_reached` or `slot_capacity_exhausted`) through the `archiveModule` command 12.1
already wrote, modelled one-for-one on 12.2's activation sweep. It settles the decisions earlier stories handed it (C2 (a)/(c),
the `(valid_until)` index, which reason wins, RVD5's archive leg, RD4, C3 restore) and shows the reason to the admin. The epic's
"restore within a grace window" is put to BigDev as an ASK (QE6), with a recommendation NOT to build it: two of the three reasons
cannot be meaningfully restored (the manifest is immutable), and the third (a withdraw) is already corrected by "Start a
corrected copy", which — unlike a restore — lets earlier registrants register again. One side effect needs BigDev's word (QE11):
an archived offer can no longer be WITHDRAWN, and a withdraw is the Trust's only way to cancel its pending sends — so the
recommendation is that the sweep waits until none of an offer's sends is still pending.

## ⭐ Names at a glance

| Thing | Name (proposed — QE) |
|---|---|
| Domain scan + classifier (NEW file) | `packages/domain/src/marketplace/archive-sweep.ts` — `selectDueArchiveModules(q: Queryable, opts?: { asOf?: Date; limit?: number })` (a pool in the job; a client in the scan specs — TR3; `Queryable` declared locally as `Pick<pg.Pool, 'query'> \| Pick<pg.PoolClient, 'query'>`, the `lead-handoff.ts` alias — do not import it across modules), `MODULE_ARCHIVE_SCAN_LIMIT = { default: 500, cap: 500 }`, `DueArchiveModule = { pariwarId, moduleId, reason }`, pure `classifyArchiveOutcome(err): 'skipped' \| 'failed'` (QE3, QE4, QE11) |
| The command called (EXISTING, unchanged) | `packages/domain/src/marketplace/commands.ts` `archiveModule` — `actor: 'system'`, `actorId: null`, reason from the scan |
| Job (NEW file) | `apps/jobs/src/scheduler/module-archive.ts` — `DEFAULT_MODULE_ARCHIVE_CRON = '*/5 * * * *'`, `MODULE_ARCHIVE_TZ = 'Asia/Kolkata'`, `MODULE_ARCHIVED_ACTION = 'module.archived'`, `archiveDueModule(deps, candidate)`, `runModuleArchiveTick(deps)`, `registerModuleArchiveCron(boss, deps, opts)` (QE1, QE9) |
| Queue | `QUEUE_NAMES.MODULE_ARCHIVE = 'module.archive'` (`packages/queue/src/index.ts`) |
| Boot wiring | `apps/jobs/src/boot.ts` — env `MODULE_ARCHIVE_CRON` (5-field check), OWN pool `moduleArchivePool` (`max: 3`), registration, `end()` on shutdown |
| Migration | `packages/domain/migrations/0230_marketplace-module-archive-sweep.sql` — two partial indexes (QE3) + the guard function REPLACED with two added rules (QE8) |
| Admin | `apps/admin/src/modules/marketplace/ModuleDetailPage.tsx` + `i18n-en.ts` — the archive reason shown under the state line (QE7) |
| Decisions built on | `-427` QE5/QE6/QE7/QE11, `-429` A1/A5/A6/A7 + C2/C10, `-433` QE2/QE7/QE10/QE14/QE15, `-483` QE22, `-485`, `-489` QE1, `-538` · this story's author-commit **≥ `-552`** |
| Roster | Row 26 `jobs-db-role` dated line only |

## Story

As **Solo Builder authoring the module-archive lifecycle**,
I want **a system sweep that archives a partner offer once its end date has passed or its last place has gone, recording which,
and the admin console to show that reason**,
so that **an offer's record says it ended when it ended — no offer lingers as "Live" past its window or after its places are
gone — and every later reader (the admin, the lead transport, the event stream) reads one fact instead of re-deriving it.**

## 📜 Policy meaning (AI-10-1)

**This story introduces NO predicate, and changes NO predicate, that gates a member's access to a benefit.** A partner offer is
not a benefit the Trust owes (`-485`'s policy-meaning line, repeated in `-538`: *"A partner offer is ⛔ a benefit the Trust
owes"*). Nor does it change who sees an offer: the shelf's rule (`OFFERABLE_MODULE_SQL`, `-538`) already hides an offer outside
its window or out of places, and it stays the member-facing gate, UNCHANGED (I1). The sweep makes the stored state agree with
what the member already sees.

**In a member's terms (unchanged — `-538`'s own sentence, quoted):** *"You see a partner offer only while it is open, still has a
place, and is meant for members of your area and your membership standing; … You can show interest in each offer once. You can
take that interest back; that stops a sending that has not happened yet, and does not give you the place back."* What this story
adds, in the same terms: *"When an offer's end date passes or its last place goes, the Trust records that it has ended. If you
registered interest before then, your details are still sent as you agreed."* — the second sentence is `-483` QE22 (A) as built
(an archive for `valid_until_reached` / `slot_capacity_exhausted` cancels nothing), NOT new.

**The Trust's own stop (QE11) — in the member's terms:** today the Trust can stop a sending that has not happened yet by
withdrawing the offer, at any time, because an ended offer is never archived. Once an offer is archived it can no longer be
withdrawn. Under QE11 (B) (recommended) the sentence stays true: *"Until your details have been sent, or the sending has finally
failed, the Trust can still stop it by withdrawing the offer — even after the offer has ended."* Under QE11 (A) it becomes:
*"Once an offer has ended, only you can stop a sending that has not happened yet, by taking your interest back."* Neither choice
changes who sees an offer, who may register, or what is sent; the member's own stop (taking interest back — P1 `consent_revoked`)
is untouched either way. Checked against the Niyamavali: SILENT (same grep as below).

⚠ **If BigDev chooses QE6 (A) (build restore), this note must be re-written before code:** a restore puts a withdrawn offer BACK
on members' shelves, and the members whose leads the withdraw cancelled can then NOT register again (one place per member per
offer; `module.lead_submitted` is permanent — `-427` QE8, `-484` Q5 A). That is a new member-facing consequence — §0 row 7.

**Checked against the Niyamavali:** 2026-12-04, grep of `niyamavali.md` and `niyamavali.hi.md` (main checkout, absolute path
`/Users/dev/Developer/projects/TWT/docs/legal/`) for partner / offer / module and पार्टनर / साझेदार / ऑफ़र: 0 hits each.
**Result: SILENT on partner offers, their end, and their withdrawal.** The Niyamavali is a rulebook, not a spec, and is never a
blocker ([[feedback_niyamavali_rulebook_not_spec]]).

## The decisions this story builds on (quoted, never paraphrased — re-quote at Task 0.1 by decision id)

- **`-427` QE6** (author-commit, 12.1): *"archive reasons: `trustee_archived` from any non-archived state; `valid_until_reached`
  only at or after `valid_until`; `slot_capacity_exhausted` only when active, capped and at zero. `archived` is terminal in 12.1."*
- **`-427` QE7**: *"⛔ automatic archive at zero places in 12.1: the module stays `active` with 0 places until an archive is
  emitted, and 12.6 decides whether that is immediate or a daily sweep. 12.3's shelf must treat 0 places as not offerable."*
- **`-427` QE11**: *"A correction is archive + a new module."* · **`-427` QE5**: *"`module.restored` → 12.6."*
- **`-429` A1**: *"`scheduleModule`, `activateModule`, `submitModuleLead` and `archiveModule` all run `SELECT … FOR UPDATE` on the
  module row before reading the stream head or appending."* · **A6**: *"Commands compute their own `trigger`: … `module.archive:<reason>`."*
- **`-429` A7 (§0 edge 6)**: *"A later value in these enums (a restore state, a new archive reason) is judged by §0 on its own: it
  is the Panel's if it changes what a member is shown or owed."*
- **`-429` C2 → 12.6**: *"(a) immediate vs daily archive at zero places; … (c) sweep stale `draft` / `scheduled` modules; (d) a
  cross-tenant indexed candidate scan (the `member/renewal-scheduler.ts` shape) with its own partial indexes, and a rule for which
  reason wins when both hold."* Recorded cost: *"an offer past `valid_until` stays `active` … until the sweep runs — up to a day
  with a daily sweep."* · **C10**: *"a correction (archive + re-author) starts a NEW stream. Places reset, earlier registrants can
  register again."*
- **`-433` QE7 (A)** (12.2): the 5-minute activation sweep, *"each activation in its own audited transaction on its own pool
  (`max: 3`, `localConcurrency: 1`), actor `system`. A racing withdraw or a closed window is `skipped`."* and *"a `scheduled`
  module past its end stays for 12.6."* · **QE15**: *"withdraw = archive `trustee_archived` by any key holder (the author
  included), ⛔ step-up, body `{}`"* · **QE2**: `module.manage` is *"held by `pariwar_admin` (+ `super_admin` automatically); ⛔
  `district_admin`, ⛔ `state_trustee`, ⛔ `trustee_panel`"*. · Not covered: *"archive at `valid_until`, the stale-`scheduled`
  sweep and restore (→ 12.6)"*.
- **`-483` QE22 (A)** (12.5): *"a lead whose offer the Trust WITHDREW (`trustee_archived`) is cancelled; a lead whose offer simply
  ended (`valid_until_reached`, `slot_capacity_exhausted`) is delivered."* — and (12.5 story QE22 (v)): *"If 12.6 ever restores an
  archived module, the cancelled leads stay cancelled."*
- **`-489` QE1** (12.5b): *"a `partner_form` row: `partner_form_url` set; handoff URL, signing-key name and `slot_capacity` NULL"*.
- **`-109` Row 7(ii)** (Trustee-ratified): *"Trustee authority attaches to the **decision**, never to the **execution** …
  `pariwar_admin` (Trustee-Lite) executes"* — relevant only to QE6 (A)'s "restored by trustee".

### §0 — whose decision is each edge (`trustee-panel-routing-note-TEMPLATE.md` §0)

| # | Edge | Whose | Why |
|---|---|---|---|
| 1 | A system sweep archives an offer at its end date | author | it executes the admin's OWN end date (`-433` §0 (6), the activation twin); the member-facing gate is unchanged (I1) |
| 2 | … and at 0 places; immediate vs sweep (C2 (a)) | author | `-427` QE7 hands it to 12.6 by name; the shelf already hides a 0-place offer |
| 3 | Daily vs every 5 minutes (QE1) | author | latency of a record no member reads; the shelf hides either way |
| 4 | Which reason wins when both hold (QE3) | author | both reasons have the same lead outcome (`-483` QE22: delivered); no member reads the reason |
| 5 | Archive `draft` / `scheduled` offers past their end (C2 (c)) | author | `-427` QE6 already makes `valid_until_reached` legal from any non-archived state |
| 6 | A minimum window at publish (RD4, QE5) | author | an admin-facing refusal; no member impact |
| 7 | Restore (C3, QE6) | ⭐ BigDev (an epic AC is dropped or built) — **the Panel's only under (A)** | (B) changes nothing anyone sees or is owed vs today ⇒ author-commit. (A) puts a withdrawn offer back on shelves while its earlier registrants are locked out with cancelled leads — "what the Trust owes a member" (told? may register again?) ⇒ a Panel question (`-429` A7) |
| 8 | Archived counts in admin analytics (QE7) | author | admin-only display; no member sees it |
| 9 | Trigger terminality (QE8) | author | defence in depth for a rule already decided (`-427` QE6) |
| 10 | The staff stop of an ended offer's pending sends (QE11) | ⭐ BigDev (ASK) — author-commit | the stop is `-483` QE22 (A) (author-commit): "a lead whose offer the Trust WITHDREW is cancelled". `-484` (Trustee-ratified) does NOT rule on the Trust's withdraw — its Q6 is about telling the partner after a MEMBER's withdrawal — so neither option narrows a ratified rule. Under (B) nothing anyone sees or is owed changes; under (A) the Trust loses a stop it has today, but the member's own stop stays and `-483` QE22 already says an ended offer's lead is delivered. Re-check at Task 0.1 by quoting `-483` QE22 and `-484` Q6 verbatim; if either reads otherwise, apply the template's §0 before choosing |

## FOUND FACTS (G) — derived at `eae6f7f2`, 2026-12-04 (re-verify each by FUNCTION at Task 0.1)

- **G1 — `archiveModule` exists and needs no change.** `packages/domain/src/marketplace/commands.ts` `archiveModule(client, {
  pariwarId, moduleId, auditId, actor, actorId, reason })`: `trustee_archived` under `actor: 'system'` → `ModuleProjectorInputError`
  before any statement; through `runLockedTransition` (SAVEPOINT `module_transition` → `lockModuleRow` FOR UPDATE → legality
  `nextModuleState` → guard at DB `now()` → `projectModuleTransition`). Guards: `valid_until_reached` needs `now() >= valid_until`
  (legal from draft / scheduled / active); `slot_capacity_exhausted` needs `active` AND capped AND `slots_remaining = 0`; either
  failure → `ModuleArchiveReasonNotSatisfiedError`. Trigger text is computed: `module.archive:<reason>`. The payload schema
  (`events.ts` `ModuleArchivedPayloadSchema`, strict) also refuses `trustee_archived` + `system`.
- **G2 — the one production caller today** is 12.2's withdraw: `POST /api/v1/p/:pariwarId/modules/:moduleId/withdraw`
  (`apps/api/src/modules/marketplace/handlers.ts` `withdraw`) — `actor: 'operator'`, `reason: 'trustee_archived'`, NO step-up
  (`-433` QE10/QE15), `module.manage`. A `system` archive is exercised only by `packages/domain/tests/integration/marketplace/
  commands.spec.ts` (the "12.6" leg).
- **G3 — `archived` is terminal, in code and in tests.** `state.ts` `MODULE_TRANSITIONS` has no arm out of `archived`;
  `tests/marketplace/state.test.ts` "archived is terminal in 12.1 (C3)" and the matrix leg that iterates `'module.restored'` as an
  unknown type (identity); `events.test.ts` refuses `reason: 'restored'`. ⚠ The DB guard does NOT enforce terminality (RVD4, G11).
- **G4 — RVD5 (archive leg, open, 12.6's):** a second `archiveModule` on an archived row throws `ModuleIllegalTransitionError`
  (`fromState: 'archived'`) — it is NOT an idempotent no-op. The ACTIVATION leg was closed by 12.2 (`classifyActivationOutcome`).
- **G5 — the activation sweep is the template.** Domain `packages/domain/src/marketplace/activation-sweep.ts`
  (`selectDueScheduledModules` — unscoped, cross-tenant, DB `now()`, `asOf` test-only, `LIMIT` 500 via `clampLimit`;
  `classifyActivationOutcome`). Job `apps/jobs/src/scheduler/module-activation.ts`: Row 26 guard FIRST
  (`smsDelivery.canReadAcrossPariwars(pool)` false ⇒ ONE `module_activation.rls_bound_role` alarm, tick ends) → scan → per
  candidate `audit.withCompensatingAudit(auditPool, { auditIntent: { pariwarId, actorId: null, actorRole: null, action:
  'module.activated', resourceLocator: marketplace.moduleResourceLocator(id), requestPayloadHash: sha256(canonicalJsonStringify({
  module_id, trigger: 'module_activation_sweep' })), traceId: null }, mutate: ({ auditId }) => withPariwarScope(pool, pariwarId,
  (_db, client) => marketplace.activateModule(client, { …, actor: 'system', actorId: null })) })`; a `failed` logs ids + `err.name`
  + `marketplace.pgSqlstateOf(err)` only. `registerModuleActivationCron`: `createQueue` → `work(…, { localConcurrency: 1 })` →
  `schedule(queue, cron, {}, { tz })`. Boot: env override + 5-field regex check, OWN pool `max: 3`, `end()` on shutdown. Test
  `apps/jobs/tests/module-activation.test.ts` (unit + `describe.skipIf(!hasDatabase)` live legs, file-owned ids, raw-INSERT partner
  seed, `session_replication_role = 'replica'` cleanup).
- **G6 — the scheduled-past-end case is left to 12.6 by design.** `selectDueScheduledModules` requires `valid_until > now()`, so a
  `scheduled` offer whose window passed is never activated; `activation-select.spec.ts` pins it ("stays `scheduled` until Story 12.6
  archives it", C2 (c)). A `draft` past its end is likewise never touched.
- **G7 — the member-facing gate already hides ended offers (KC-3).** `packages/domain/src/marketplace/shelf.ts`
  `OFFERABLE_MODULE_SQL = "m.current_state = 'active' AND m.valid_from <= now() AND now() < m.valid_until AND (m.slot_capacity IS
  NULL OR m.slots_remaining > 0)"` — the single copy ("a second copy is a defect"); used by `listShelfModulesForMember`,
  `filterCountableOffers` and `readOfferSectionPresence` (the home-sections boolean). `shelf.ts`'s header: *"12.6 has not landed, so
  an offer past `valid_until` stays `active` and is filtered HERE (KC-3)."* `shelf.spec.ts` pins a 0-place, an archived and a
  past-end-still-`active` module as hidden. The lead route (`decideLead`) refuses `not_active` / `outside_window` /
  `slots_exhausted`; the API maps all to the same 404 `offerNotFound`.
- **G8 — what an archive does to leads (K-2, `-483` QE22).** The transport writes nothing on archive; it READS the reason. S4
  (`apps/jobs/src/scheduler/module-lead-handoff.ts`) and the waiting pass (`lead-handoff.ts` `listWaitingLeadHandoffs`:
  `COALESCE(m.current_state = 'archived' AND m.archive_reason = 'trustee_archived', false) AS module_withdrawn`) cancel a `due` row
  `module_withdrawn` ONLY for `trustee_archived`. A cancelled handoff is final (`cancelLeadHandoff` "never revived", I10; the 0215
  trigger). ⇒ an AUTOMATIC archive leaves every `due` lead deliverable.
- **G9 — past leads stay queryable (epic AC (ii)) already.** `listMemberLeadInterests` (`interests.ts`) joins modules with NO state
  filter (*"also on an offer that has ended, so a withdraw stays reachable"*); the data export's `readPartnerOfferInterests`
  (`assemble.ts`) has no state filter; `module.lead_submitted` events are permanent (`-484` Q5 A); erasure (`member/anonymize.ts`
  W11) does not depend on module state.
- **G10 — the table.** `marketplace_modules` (`schema/marketplace_modules.ts`; `0193`, `0195`, `0216`): `current_state` (pgEnum
  `marketplace_module_state`), `valid_from` / `valid_until` `timestamptz NOT NULL` (CHECK `valid_until > valid_from`), `slot_capacity`
  (NULL = uncapped; `partner_form` ⇒ NULL by CHECK `marketplace_modules_route_columns`), projected `slots_remaining`,
  `archive_reason` (pgEnum; CHECK `marketplace_modules_archive_reason_pair`: `(current_state = 'archived') = (archive_reason IS NOT
  NULL)`), `state_event_version`, `audit_id`, `updated_at`. **No `archived_at` column** — the archive time is the `module.archived`
  event's `occurred_at` (and `updated_at`). Indexes: `(pariwar_id)`, `(pariwar_id, current_state)`, two uniques, and 12.2's
  `marketplace_modules_scheduled_valid_from_idx (valid_from) WHERE current_state = 'scheduled'`. **No `(valid_until)` index.**
  Grants: `twt_service` SELECT, UPDATE (`0195`); `events_log` SELECT, INSERT (`0002`). RLS ENABLE + FORCE, `twt_app` policies only;
  the jobs login must be BYPASSRLS (roster Row 26 — checked at runtime).
- **G11 — the guard function** `marketplace_modules_reject_unguarded_state_write()` (`0193`, never replaced since — only `0200`
  mentions it in a comment): (a) WHO (`app.marketplace_module_state_writer = 'on'`), (b) manifest immutable (whole row minus the six
  projected keys), (c) version strictly increases, (d) slots stay or drop by exactly 1, (e) a state change never moves slots. It
  does NOT refuse leaving `archived`, and does NOT state-gate the slot drop (RVD4, deferred to 12.6's create-story: *"decide whether
  the trigger should mirror terminality and state-gate the slot drop"*). Every RAISE: `ERRCODE 'P0001'`, message prefix
  `marketplace_modules direct write rejected` (`MODULE_STATE_DIRECT_WRITE_MESSAGE_PREFIX`).
- **G12 — the fold vs the projector on `archive_reason`.** `foldModuleProjection` sets `archiveReason` only when it applies a
  `module.archived` and never clears it; the projector writes `archive_reason = NULL` on every non-archive event. Harmless while
  `archived` is terminal; ⚠ a restore arm (QE6 (A)) would break the I4 row-equals-fold check (`_fixtures.ts`
  `expectRowMatchesStream`) unless the fold is amended.
- **G13 — RD4 (12.2 code review, owner 12.6).** A future-start offer whose whole window falls between two 5-minute activation
  ticks is never activated; the publish response said `scheduled`. Today it sits `scheduled` forever; with this story's sweep it
  is archived `valid_until_reached` from `scheduled` within one tick of its end.
- **G14 — RD1 / RVD2 (no owner) bind the sweep.** After a cache/stream drift EVERY transition throws
  `ModuleStreamConcurrencyError`, `archiveModule` included — the sweep will log `failed` for that module on every tick. Accepted
  (`-433` QE21's recorded cost: *"a drifted module can ⛔ be withdrawn"*).
- **G15 — admin surfaces.** `ModuleDetailPage.tsx` shows `t('module.detail.state', { state })` with `module.state.archived` =
  *"Withdrawn or ended"*; `archive_reason` is in the DTOs (`ModuleSummaryResponse` / `ModuleDetailResponse`, strict,
  `ModuleArchiveReason.nullable()`) but rendered NOWHERE in `apps/admin` (0 grep hits). Copy is English-only
  (`apps/admin/src/modules/marketplace/i18n-en.ts`). `module.detail.correctedCopyHint`: *"An offer cannot be edited. To correct it,
  withdraw it and start a corrected copy, which is a new draft."* ⚠ Found, not this story's: `module.detail.membersCannotSee`
  (*"Members cannot see offers yet. The member offer shelf comes in a later release."*) is stale since 12.3 landed (KD-2).
  The Withdraw button shows only while `current_state !== 'archived'` (`canWithdraw`); "Start a corrected copy" shows in every
  state. An admin who presses Withdraw just after the sweep archived the offer gets 409 `module.illegal_transition` →
  `module.error.illegal_transition` (*"This offer cannot be withdrawn from its current state. Reload the page."*) — accepted
  as is; no new copy.
- **G16 — roster.** `docs/launch-gate-inventory/inventory-roster.md` (append-only; dated lines never edit criteria). No row's
  closure depends on archive or restore. Row 26 `jobs-db-role` carries a 2026-11-01 dated line naming 12.2's activation sweep's
  cross-tenant read: *"⛔ a new closure leg here, ⛔ a new row."* — the archive sweep joins on the same footing (a dated line).
- **G17 — reports library (10.7)** `packages/domain/src/reports/`: three templates (`member-roster`,
  `contribution-rate-by-district`, `audit-log-query`); no marketplace template; the admin picker list is hard-coded
  (`apps/admin/src/modules/reports/ReportsPage.tsx`).
- **G18 — stale comments 12.6 must correct** (no behaviour): `events.ts` `module.activated` owner text (*"⚠ nothing activates a
  `scheduled` module yet"* — 12.2 built it); `events.ts` / `packages/events/src/registry.ts` `module.archived` *"Terminal in 12.1"*;
  `commands.ts` header (*"12.6's sweep (archive)"*) and `archiveModule` doc (*"⛔ Automatic archive at zero … until this is called
  (C2)"*); `errors.ts` `ModuleSlotsExhaustedError` doc; `activation-sweep.ts` C2 (c) line; `shelf.ts` KC-3 line;
  `schema/marketplace_modules.ts` (*"a `module.restored` is Story 12.6's, carried item C3"*); `read.ts` (*"`module.restored` in 12.6
  adds more"*).
- **G19 — every cron is IST** (`'Asia/Kolkata'`; `boot.ts`: *"do NOT repeat the UTC-cron foot-gun"*); daily slots in use 02:30,
  03:00, 03:15, 03:25, 03:40, 09:00, 09:30, 10:00 (×3), 10:30. The shared jobs pool is `max: 2`
  ([[project_jobs_pool_two_connection_starvation]]); the audited sweeps each own a pool.
- **G20 — audit actor role for system lines is MIXED** in apps/jobs (`actorRole: null` in module-activation; `'system'` in
  module-lead-handoff, field-worker sweeps, claim-shepherd). QE9 mirrors module-activation.
- **G21 — the withdraw is the Trust's ONLY stop for a pending send, and an archive ends it.** The withdraw handler
  (`handlers.ts` `withdraw`) has NO window check: today an admin can withdraw an `active` offer long after its end, and the
  transport then cancels every pending row `module_withdrawn` (G8). Once the sweep archives the offer (`valid_until_reached` /
  `slot_capacity_exhausted`), `archived` is terminal (G3; DB-enforced under QE8 (f)), so the offer can never be withdrawn and its
  pending sends can no longer be cancelled by staff. How long a send can stay pending: retries
  `LEAD_HANDOFF_RETRY_SCHEDULE_MS` (6 waits, ≈ 32.6 h end to end), holds up to `LEAD_HANDOFF_MAX_HOLD_MS` (24 h) then
  `failed_delivery:hold_expired:*`. Pending = `status IN ('due', 'attempting')` (`LEAD_HANDOFF_STATUSES`; the final three are
  `delivered`, `failed_delivery`, `cancelled`). Sharpest case: the lead that takes an offer's LAST place is usually still `due`
  when the next tick sees 0 places. The member's own stop is unaffected: taking interest back revokes the consent and the
  transport cancels `consent_revoked` (P1) whatever the module's state. Index for a per-module pending check:
  `marketplace_lead_handoffs_pariwar_module_idx (pariwar_id, module_id)`. ⇒ QE11.
  *(2026-12-05, Decision `2026-12-05-553`: `failed_delivery` is "finally failed" here, yet staff `requeueLeadHandoff` can re-drive it
  to `due` — no production caller yet; carried to K-3 as R12.6-11.)*
- **G22 — the member-side readers of `marketplace_modules` are exactly these** (grep of `packages/*/src`, `apps/*/src` outside
  `marketplace/` and `schema/`): `shelf.ts`'s three (`listShelfModulesForMember`, `filterCountableOffers`,
  `readOfferSectionPresence`), the member's interests list (`interests.ts` — no state column selected) and the data export
  (`assemble.ts` — no state filter). No public page, dashboard or aggregate counts offers. ⇒ the epic's clause "archived modules
  don't appear in member-facing aggregates as active (Story 9.5 / 11b.3 canonical-truth patterns)" is covered in full by AC6.

## ⚖️ Build decisions QE1–QE11 — ANSWERED 2026-12-04 (Task 0.2); recorded in the author-commit ≥ `-552`

> **Task 0.2 — BigDev's answers, 2026-12-04, as selected:** QE11 *"B: wait for sends (Recommended)"* · QE6 *"B: don't build
> (Recommended)"* · QE7 *"A: reason on detail page (Recommended)"* · QE1 (A), QE2, QE3, QE4, QE5 (A), QE8, QE9, QE10 *"Accept as a
> set"*. ⇒ every decision below stands as recommended; `archived` stays terminal (QE8 (f) lands); no restore ACs; no report
> template; both QE3 arms carry QE11's pending-send condition. ⛔ Panel note (§0: under QE6 (B) and QE11 (B) nothing anyone sees or
> is owed changes).

- **QE1 — Cadence: every 5 minutes, its own queue.** (C2's "daily"; the epic's "daily".)
  - **(A) Recommended: `*/5 * * * *` IST**, queue `module.archive`, its own job file, own pool `max: 3`, `localConcurrency: 1` —
    the activation sweep's twin. Cost of the scan when nothing is due: two index probes on partial indexes that hold only live
    rows. Recorded cost becomes: an ended offer reads "Live" in the admin console for up to 5 minutes (members are unaffected —
    G7). ⚠ A VARIANCE from the epic's "daily", recorded by name in the author-commit.
  - (B) Daily, e.g. `50 3 * * *` IST (the epic as written). Cost: an ended or full offer reads "Live" to admins for up to a day.
  - (C) Fold the archive into the activation tick (one queue, one pool). Saves a pool; couples two sweeps' failures and alarms.
- **QE2 — Zero places archive in the SWEEP, not in the lead's transaction (C2 (a)).** Archiving inside `submitModuleLead` would
  emit a `system` event inside a MEMBER's audited transaction (one audit intent, two events — the caller-pairs-audit rule, `-427`
  QE15, breaks) and couple the lead path to the archive path. Under QE1 (A) the gap is ≤ 5 minutes and invisible to members
  (`OFFERABLE_MODULE_SQL` hides a 0-place offer). No alternative recommended.
- **QE3 — One scan, two partial indexes, `valid_until_reached` wins.** `selectDueArchiveModules` returns `{ pariwarId, moduleId,
  reason }`, at most 500, as ONE statement (a `UNION ALL` of two arms, each served by its own index):
  - arm 1 (`valid_until_reached`): `current_state <> 'archived' AND valid_until <= <at>` — draft, scheduled AND active (C2 (c));
  - arm 2 (`slot_capacity_exhausted`): `current_state = 'active' AND slots_remaining = 0 AND valid_until > <at>` (the `> <at>` makes
    the arms disjoint, so a module in BOTH is selected once, with `valid_until_reached` — the precedence rule);
  - `ORDER BY valid_until, module_id` over the union (oldest end first), `LIMIT $1`; `<at>` = `now()` or the test-only `asOf`.
  - Under QE11 (B), each arm also carries the pending-send `NOT EXISTS` (QE11); the precedence rule is unchanged.
  - Indexes (migration 0230): `marketplace_modules_unarchived_valid_until_idx ON marketplace_modules (valid_until) WHERE
    current_state <> 'archived'` (C2 (d)'s own wording) and `marketplace_modules_active_no_places_idx ON marketplace_modules
    (module_id) WHERE current_state = 'active' AND slots_remaining = 0`.
  - Why `valid_until_reached` wins: it is legal from every non-archived state, it is the admin's own declared end, and both reasons
    have the same lead outcome (`-483` QE22: delivered). No member reads the reason.
  - `partner_form` offers (KB-5): `slot_capacity` NULL ⇒ `slots_remaining` NULL ⇒ never in arm 2; only arm 1 (and the admin's
    withdraw) can archive them. A test leg pins it.
- **QE4 — RVD5's archive leg: the sweep treats "already archived" as done; the commands gain NO replay arm.** Pure
  `classifyArchiveOutcome(err)`: `ModuleIllegalTransitionError` (the locked row is already `archived` — a racing withdraw or an
  earlier tick; every non-archived state can legally archive, so this is the ONLY illegal case) → `'skipped'`; ANYTHING else →
  `'failed'` (logged; the next tick retries). ⚠ `ModuleArchiveReasonNotSatisfiedError` is `'failed'`, NOT `'skipped'`: in
  production it is unreachable (time only moves forward, `valid_until` is immutable, places never rise), so seeing it means a bug.
  A skip is thrown inside `mutate`, so it leaves the intent line + `module.archived_rolled_back` — accepted (the activation
  precedent; a skipped row is never re-selected because it is `archived`).
  - **2026-12-05 (Decision `2026-12-05-553`):** "ANYTHING else → `'failed'`" is superseded for the JOB in one case: a pending send
    found under the module lock is a second skip of the job (not of this classifier, which is unchanged). The parenthesis holds
    for the already-archived skip only — the pending-send row is NOT archived, so the scan selects it again once its sends settle.
- **QE5 — RD4: no minimum window; the sweep closes the "sits `scheduled` forever" half.**
  - **(A) Recommended:** no guard. With this story, a never-activated `scheduled` offer is archived `valid_until_reached` within one
    tick of its end (G13). Residual, recorded: an offer published `scheduled` whose whole window fell between two activation ticks
    never went live. Re-trigger: the first such offer observed (an `archived` row whose stream has no `module.activated` and whose
    window is ≥ 5 minutes — i.e. not a test). Real offers span days.
  - (B) Refuse publish when `valid_until - greatest(now(), valid_from) < 1 hour` (a new 422 + admin copy in the wizard and
    the detail page). Cost: a new refusal path, copy, and tests for a case no real offer meets.
- **QE6 — ❓ ASK (BigDev): restore (C3; the epic's AC (iii)).**
  - **(B) Recommended: do NOT build restore; `archived` stays terminal; C3 is closed "not built" by the author-commit, and the
    epic's AC (iii) is VARIED by name.** Why:
    1. After `valid_until_reached` a restore can only bring the offer back OUTSIDE its window — the manifest (and so `valid_until`)
       is immutable (`-427` QE11; ADR-0044). It would be `active` and still hidden, and the next tick would archive it again.
    2. After `slot_capacity_exhausted` the same: `active` at 0 places, hidden, re-archived next tick. Places cannot be raised.
    3. After `trustee_archived` (a withdraw) the only meaningful case — but the withdraw already cancelled every pending lead for
       good (`-483` QE22; cancelled handoffs are final, G8), and those members can NOT register again (one place per member per
       offer, `module.lead_submitted` permanent). A restored offer would show to everyone except the people who had registered,
       whose interest was silently dropped. The existing correction path — "Start a corrected copy" (`-427` QE11, C10) — gives a
       NEW offer in which earlier registrants CAN register again, and the admin console already warns about it.
    Cost of (B): an admin who withdraws by mistake re-authors and re-publishes (tone review + step-up again). Recorded.
  - (A) Build restore for `trustee_archived` ONLY, within 7 days of the archive event's `occurred_at`, to `active` (if `now()` is in
    the window) or `scheduled` (if before `valid_from`); `module.restored` event + payload + registry + a new arm
    `archived → active | scheduled` (two transition rows) + the fold clearing `archiveReason` (G12) + `restoreModule` command + API
    route (`module.manage`; step-up — it widens reach, unlike withdraw) + admin button and copy. "By trustee" = `pariwar_admin`
    executing (`-109` Row 7(ii)); a new permission key is NOT needed unless BigDev wants one. ⭐ It REQUIRES a Panel note before go-live
    (§0 row 7): what members whose leads the withdraw cancelled are owed when the offer comes back (told? may register again?).
    Roughly doubles the story.
  - (C) Restore for all three reasons, with the window/places problem in (B)1–2 — NOT recommended (restores that cannot work).
- **QE7 — ❓ ASK (BigDev): "archived counts surface in admin analytics only (Story 10.7 reports library)".**
  - **(A) Recommended: show the REASON on the admin detail page; build NO report template.** Under the state line, for an archived
    offer, one line: `module.detail.archiveReason.trustee_archived` = *"Withdrawn by an admin."*,
    `….valid_until_reached` = *"Ended: its end date passed."*, `….slot_capacity_exhausted` = *"Ended: all places were taken."* (staff
    copy; English only, like the rest of the file). The list page's existing state filter already counts archived offers per Pariwar.
    The "only" half — no member surface counts an archived offer — is ALREADY true (G7) and is pinned by a new leg (AC6).
  - (B) Also add a 10.7 template `module_lifecycle` (per offer: state, reason, archive date, lead count; `module.manage`;
    pariwar scope; no PII) + the admin picker entry. ⚠ The microcopy gate fails the word "report" in admin copy, test ids and
    comments ([[project_microcopy_gate_scans_admin_code]]) — find how `ReportsPage.tsx` passes before naming anything.
- **QE8 — The guard mirrors terminality and state-gates the slot drop (RVD4).** Migration 0230 `CREATE OR REPLACE FUNCTION
  marketplace_modules_reject_unguarded_state_write()` with the body copied VERBATIM from 0193 plus two rules, after (e):
  - (f) `OLD.current_state = 'archived'` ⇒ RAISE (*"an archived module is terminal (Story 12.6 QE8)"*) — any guarded UPDATE;
  - (g) `NEW.slots_remaining IS DISTINCT FROM OLD.slots_remaining AND NOT (OLD.current_state = 'active' AND NEW.current_state =
    'active')` ⇒ RAISE (*"a place is taken only on an active module"*).
  - Same ERRCODE `P0001` and the same message prefix (the code matches on it). If QE6 (A) is chosen, (f) is dropped and only (g)
    lands. Cost: test seeders that walk places after a state change must be reordered (TR14) — test-only edits.
  - (Alternative, NOT recommended: leave the guard as it is and record RVD4 as accepted. Cost: a guarded writer bug could
    resurrect an archived offer silently.) ⚠ Nothing legitimately updates an archived row today (no legal arm; leads refuse before projecting; erasure does not
    touch module rows) — Task 0.1 re-verifies by grepping every `UPDATE marketplace_modules` and every projector caller.
- **QE9 — Audit and log shape = the activation sweep's.** Per candidate: `auditIntent { pariwarId, actorId: null, actorRole: null,
  action: 'module.archived', resourceLocator: marketplace.moduleResourceLocator(id), requestPayloadHash:
  sha256(canonicalJsonStringify({ module_id, reason, trigger: 'module_archive_sweep' })), traceId: null }`; `mutate` =
  `withPariwarScope(pool, pariwarId, (_db, client) => marketplace.archiveModule(client, { pariwarId, moduleId, auditId, actor:
  'system', actorId: null, reason }))`. The Row 26 guard first: alarm `module_archive.rls_bound_role`. The tick logs `{ selected,
  archived, skipped, failed }` (and per reason) only when selected > 0; a `failed` logs ids, `err.name`, SQLSTATE — never a message.
- **QE10 — The shelf's own window + places filter STAYS (I1).** The sweep is not the member-facing gate: between ticks (and while
  the jobs login is RLS-bound, or a module is drifted) an ended offer is still `active`. `OFFERABLE_MODULE_SQL` and `decideLead`
  are UNCHANGED; only the KC-3 comment is re-worded (the filter now covers the gap between an end and the next tick).
- **QE11 — ❓ ASK (BigDev): the staff stop of an ended offer's pending sends (G21).**
  - **(B) Recommended: the sweep does NOT archive an offer while any of its sends is pending.** Both arms of QE3's scan gain
    `AND NOT EXISTS (SELECT 1 FROM marketplace_lead_handoffs h WHERE h.pariwar_id = m.pariwar_id AND h.module_id = m.module_id
    AND h.status IN ('due', 'attempting'))` (served by `marketplace_lead_handoffs_pariwar_module_idx`; no new index). The offer is
    archived on the first tick after its last pending send settles (delivered, finally failed or cancelled) — so Withdraw, and the
    cancel it brings, stays available exactly as long as there is something to stop. Bounded: ≈ 33 h after the last lead (G21);
    a `partner_form` offer never has a handoff row, so it is never deferred. Recorded cost: an ended or full offer reads "Live" to
    admins until its sends settle (usually about a minute; at most ≈ 33 h); members are unaffected (G7). Precedence (QE3) is
    unchanged — a deferred module is selected later with the same reason rule. The scan stays ONE statement.
    - **2026-12-05 (Decision `2026-12-05-553`):** the scan is the cheap filter, not the whole enforcement. A lead that began in the
      window can commit its pending send AFTER the scan selected the offer (the archive waits on the module lock that lead
      holds), so `archiveDueModule` also takes the module lock first and rechecks pending sends in a separate statement; a pending
      send found there is `skipped` (R12.6-1). Both read ONE status list, `PENDING_SEND_STATUSES` (R12.6-8).
  - (A) Archive at once (QE3 as written, no pending check). Cost: within 5 minutes of an offer's end — or of its last place going
    — staff can no longer stop any of its pending sends; a problem with the partner found in that window can only be raised with
    the partner (the member can still take their interest back). Recorded in the author-commit as a narrowing of `-483` QE22 (A)'s
    reach, with re-trigger: the first time staff need to stop an ended offer's sends.
  - Not offered: letting a withdraw re-label an archived offer `trustee_archived` — it needs an `archived → archived` arm, which
    QE8 (f) and `-427` QE6 (terminal) both refuse.

## Invariants (I)

- **I1 — The member-facing gate is unchanged.** `OFFERABLE_MODULE_SQL`, `decideLead`, `checkMemberMayUseOffer` and
  `readOfferSectionPresence` are not edited (comments aside). The sweep only makes the record agree.
- **I2 — Every archive goes through `archiveModule`.** No new SQL writes `marketplace_modules` or `events_log`; the projector stays
  the only writer (the AST gate `scripts/marketplace-module-state-invariant` must stay green with NO change).
- **I3 — The domain never audits** (`tests/marketplace/no-audit-wrapper-in-domain.test.ts`): the pairing is the job's.
- **I4 — One module per transaction, READ COMMITTED,** in `withPariwarScope` on the tick's own pool; the row lock first (`-429`
  A1). No SKIP LOCKED; the lock serialises a racing withdraw or lead.
- **I5 — An automatic archive cancels nothing.** No handoff write; a `due` lead of an offer archived `valid_until_reached` /
  `slot_capacity_exhausted` stays `due` and deliverable (`-483` QE22, K-2). (Under QE11 (B) such an archive happens only once no
  send is pending, so this holds trivially in production; the test still archives with a `due` row present to pin the transport's
  reading.)
- **I6 — No member-facing wording is added or changed.** The admin reason lines (QE7) are staff copy.
- **I7 — `trustee_archived` is never recorded by the sweep** (G1: refused twice, in the command and the payload schema).
- **I8 — Ids and counts only** in alarms, logs and audit payloads (no partner names, no URLs, no messages).

## Acceptance Criteria

1. **AC1 — migration 0230.** Creates `marketplace_modules_unarchived_valid_until_idx (valid_until) WHERE current_state <>
   'archived'` and `marketplace_modules_active_no_places_idx (module_id) WHERE current_state = 'active' AND slots_remaining = 0`,
   and REPLACES the guard function with rules (f) and (g) (QE8), every earlier rule byte-identical. A test asserts both index
   definitions via `pg_indexes.indexdef`, and — in a transaction rolled back, with `app.marketplace_module_state_writer = 'on'` —
   each new rule is proven to be the one that fired:
   - **(f):** a guarded UPDATE of an `archived` row that every earlier rule allows (manifest unchanged, `state_event_version + 1`,
     slots unchanged — e.g. `SET updated_at = now(), state_event_version = state_event_version + 1`) raises `P0001` AND its
     message contains (f)'s own text (*"is terminal"*), not just the shared prefix;
   - **(g):** a slot drop by exactly 1 on a `draft` row (and on a `scheduled` row), state unchanged, version + 1, raises `P0001`
     with (g)'s own text (*"only on an active module"*);
   - **control, same spec:** the identical slot-drop UPDATE on an `active` row PASSES (so the (g) leg can fail), and the
     identical touch on a non-archived row PASSES (so the (f) leg can fail).
   Asserting only `P0001` + the shared prefix is NOT enough — rules (a)–(e) raise the same code and prefix, so a malformed UPDATE
   would pass the leg for the wrong reason ([[feedback_gate_scope_semantic_coverage]]). The drizzle schema declares both
   indexes. ⚠ The function body is copied, never re-typed ([[project_append_only_guard_names_erasure_columns]]'s REPLACE
   discipline).
2. **AC2 — the scan.** `selectDueArchiveModules` returns, at DB `now()`: a `draft`, a `scheduled` and an `active` module past
   `valid_until` (each `valid_until_reached`); an `active` capped module at 0 places inside its window (`slot_capacity_exhausted`);
   a module in BOTH conditions ONCE, as `valid_until_reached`. It does NOT return: an `archived` module; an `active` module inside
   its window with places left; an uncapped module; a `partner_form` offer inside its window (KB-5); a module still inside its
   window with places left. Under QE11 (B) also: a past-end module and a 0-place module, each with ONE `due` handoff row, are NOT
   returned, and each IS returned once that row is `delivered` (a planted handoff — `insertHandoffRaw` in
   `_lead-handoff-fixtures.ts`). Ordered `valid_until, module_id`; `limit` clamped to 500. Every leg asserts on the spec's own ids
   only. Past-end rows are PLANTED with a past `valid_until` (TR3); `asOf` is used ONLY for "not selected" cases (the 12.2 `asOf`
   trap).
3. **AC3 — the tick.** Live legs (`apps/jobs/tests/module-archive.test.ts`): one tick archives each due module with the scan's
   reason — the row is `archived` with that `archive_reason`, the event is `module.archived` with `payload.actor = 'system'`,
   `payload.reason`, `trigger = 'module.archive:<reason>'`, `events_log.actor_id` NULL, and the audit rows for the module are exactly
   `[{ action: 'module.archived', actor_id: null }]`. (The row-equals-fold check, `expectRowMatchesStream`, is a DOMAIN helper —
   it is asserted in the domain spec of AC5, NOT here; no `apps/jobs` test imports `packages/domain/tests/…`.) A second tick
   archives none of the file's ids again and writes no event or audit row for them (other files' committed leftovers may be
   archived by it — never assert on totals). A withdraw BETWEEN selection and `archiveDueModule` gives `'skipped'` and audit `['module.archived',
   'module.archived_rolled_back']`, the row keeping `trustee_archived` (RVD5). A module not yet due is untouched. An RLS-bound pool
   refuses with ONE `module_archive.rls_bound_role` alarm and `{ refused: true }`. Unit legs: registration args (`module.archive`,
   `localConcurrency: 1`, cron, IST), boot wiring (own `max: 3` pool, `end()` on shutdown, the 5-field check), a stubbed `failed`
   path that logs the SQLSTATE found by walking `cause` and continues to the next candidate.
   *(2026-12-05, Decision `2026-12-05-553`: plus the two live `a lead committing across expiry` cases — a `due` and an `attempting`
   send committed while the archive waits on the module lock — each `'skipped'`, audit `['module.archived', 'module.archived_rolled_back']`,
   the row still `active`, and the staff withdraw still available.)*
4. **AC4 — `classifyArchiveOutcome`.** Unit: `ModuleIllegalTransitionError` → `'skipped'`; `ModuleArchiveReasonNotSatisfiedError`,
   `ModuleStreamConcurrencyError`, a pg error, a plain `Error` → `'failed'`.
   *(2026-12-05, Decision `2026-12-05-553`: this is the CLASSIFIER only. The job's own second skip — a pending send found under
   the module lock — is proven in `apps/jobs/tests/module-archive.test.ts` (the two `a lead committing across expiry` cases).)*
5. **AC5 — leads are untouched by an automatic archive (I5), and the record equals its stream.** A DOMAIN spec
   (`packages/domain/tests/integration/marketplace/archive-sweep.spec.ts`) — the tick adds nothing to I5 beyond calling
   `archiveModule`, so this is proven where the fixtures live. For each automatic reason, a REAL-stream module (TR3) with a `due`
   handoff row (`insertHandoffRaw` + `SEALED_PLACEHOLDER`, `_lead-handoff-fixtures.ts`) is archived by `archiveModule({ actor:
   'system', actorId: null, reason })`; afterwards `expectRowMatchesStream` holds, `listWaitingLeadHandoffs` reports
   `moduleWithdrawn: false` for it, the handoff row is still `due`, and the member's `listMemberLeadInterests` still lists the
   offer. Control: a `trustee_archived` module's row reads `moduleWithdrawn: true` (so the leg can fail).
6. **AC6 — no member surface counts an archived offer.** After an offer is archived, `listShelfModulesForMember`,
   `readOfferSectionPresence` and `filterCountableOffers` exclude it (they already exclude it while it is merely past its end — the
   leg shows the result is the same either side of the archive). No edit to `shelf.ts` beyond its comment (I1). These three are
   the ONLY member-side counters of offers (G22), so this AC covers the epic's "Story 9.5 / 11b.3 canonical-truth" clause in full
   — recorded as met in the author-commit.
7. **AC7 — the admin sees why (QE7 (A)).** `ModuleDetailPage` renders, for an archived offer, the reason line for each of the three
   reasons, and nothing for a non-archived one; `apps/admin/tests/module-detail.test.tsx` legs per reason + the absent case. The
   strings pass the admin microcopy gate.
8. **AC8 — stale texts corrected (G18)** with no behaviour change; the `state.test.ts` "terminal" test name and the registry
   description name 12.6 QE6 as the reason it stays terminal (under QE6 (B)).
9. **AC9 — the whole gate is green:** `ci:local` on a fresh container (the integration job applies 0230), the
   marketplace state-invariant gate, the access-wrapper gate, the friction-budget gate (no `apps/mobile/` path is touched).

(If QE6 (A) is chosen, ACs for restore are written at Task 0.4 BEFORE code — the command, the arm, the fold, the route, the
button, the 7-day bound, and "a cancelled lead stays cancelled" — and the Panel note is written from the template.)

## Tasks / Subtasks

- [x] **Task 0 — Preflight and governance (no code before 0.3).**
  - [x] 0.1 (Done 2026-12-04 at `bmad-dev-story 12.6` start: `origin/main` = `eae6f7f2` unmoved; `-552` newest decision on every ref; `0230` free on every ref and worktree; ledger `g` newest; the projector `project.ts` is the ONLY writer of `marketplace_modules` — callers `runLockedTransition` and `submitModuleLead`.) `git fetch origin`; if `origin/main` moved past `eae6f7f2`, `git diff eae6f7f2..origin/main -- packages apps scripts`
        and re-verify G1–G20 BY FUNCTION; re-quote every decision in "The decisions this story builds on" from `.decision-log.md` by
        id. Re-take the number floors across EVERY ref and worktree (decision, migration, ledger letter). For QE8: grep every
        `UPDATE marketplace_modules` and projector caller to confirm nothing writes an archived row.
  - [x] 0.2 BigDev answers QE1–QE11 (ASKs: QE6, QE7, QE11). Record the answers verbatim in this file. If QE11 (A), drop the
        pending-send condition from QE3's arms, AC2's two QE11 legs and the I5 parenthesis; if QE11 (B), nothing to remove.
  - [x] 0.3 (Done 2026-12-04: Decision `2026-12-04-552`, committed ALONE `25d4e273`.) The author-commit `2026-12-04-552` (or the next free id) — QE1–QE11 as answered; the variances BY NAME (the epic's
        "daily" if QE1 (A); the epic's AC (iii) if QE6 (B); the epic's "Story 10.7 reports library" if QE7 (A); `-483` QE22 (A)'s
        reach narrowed if QE11 (A)); the epic's "Story 9.5 / 11b.3" clause as met by AC6 (G22); C2 (a), (c), the
        `(valid_until)` index and the precedence rule, C3, RVD4, RVD5 (archive leg), RD4, KC-3, KB-5, K-2 each "Closed by" or
        "Accepted" with its re-trigger; Supersessions: none (or name each). Committed ALONE ([[feedback_governance_commits_precede_implementation]]).
        ⚠ If the decision-log write is refused, ask once; anchor the insert on `^### Decision` ([[project_decision_log_writes_user_inserted]]).
  - [x] 0.4 (Done 2026-12-04: dated lines under C2, C3, the RVD4 and RVD5 items, RD4, the 12.2 activation item, KC-3, KB-5,
        K-2 — "decided" / "accepted" / "confirmed", C3 closed by the decision itself (⛔ code); a new 12.6 block (KD1–KD3, RD1/RVD2);
        the `epics.md` notes; story v1.2.) Records: `deferred-work.md` dated lines under each carried item's heading (C2, C3, RVD4, RVD5, RD4, KC-3, KB-5, K-2) —
        "Closed by `-552`" / "Accepted, re-trigger …" ([[feedback_closure_language_precision]]); `epics.md` — a dated note under
        Story 12.6 recording the variances and the missing INHERITED-FROM-12.3 (KC-3) / 12.5b (KB-5) notes; this story → v1.2.
        If QE6 (A): write the restore ACs + Tasks here, and the Panel note from the template (written, NOT sent).
- [x] **Task 1 — Migration 0230 (AC1; QE3, QE8).**
  - [x] 1.1 `packages/domain/migrations/0230_marketplace-module-archive-sweep.sql` + `meta/_journal.json` entry (hand-authored; the
        drizzle snapshot is frozen at 0020). Header: why each index, why the two rules. `CREATE INDEX` (not CONCURRENTLY — the
        migration runner is transactional; the table is small).
  - [x] 1.2 `CREATE OR REPLACE FUNCTION marketplace_modules_reject_unguarded_state_write()` — 0193's body verbatim + (f), (g).
  - [x] 1.3 `schema/marketplace_modules.ts`: declare both partial indexes beside `marketplace_modules_scheduled_valid_from_idx`.
  - [x] 1.4 Spec `packages/domain/tests/integration/marketplace/archive-guard.spec.ts` (AC1) — rolled-back transactions only;
        never ALTER the shared table ([[project_test_only_ddl_use_pg_temp_clone]]).
  - [x] 1.5 TR14 — run every suite with a guarded seeder; reorder any seeder that (f) or (g) now refuses. Known breaks:
        `projector-trigger.spec.ts` "⚠ a guarded slots_remaining 0 → −1 PASSES the trigger and is refused by
        marketplace_modules_slots_range (23514)" (activate the row first, keep asserting 23514) and `shelf.spec.ts` `mod()` (walk
        places while `active`, then change state). Record each file changed and why.
- [x] **Task 2 — Domain scan + classifier (AC2, AC4, AC5; QE3, QE4, QE11).**
  - [x] 2.1 `packages/domain/src/marketplace/archive-sweep.ts` — the activation-sweep file's shape (header naming `-552`, C2,
        RVD5, KB-5, QE11; `clampLimit`; DB `now()` or `$2::timestamptz`; the local `Queryable` alias). Export from
        `marketplace/index.ts`.
  - [x] 2.2 Specs: `tests/integration/marketplace/archive-select.spec.ts` (AC2); `tests/marketplace/archive-outcome.test.ts` (AC4);
        `tests/integration/marketplace/archive-sweep.spec.ts` (AC5 — real streams, the `_lead-handoff-fixtures.ts` handoff seed).
- [x] **Task 3 — Job + boot (AC3; QE1, QE9).**
  - [x] 3.1 `packages/queue/src/index.ts`: `MODULE_ARCHIVE: 'module.archive'` with a doc comment (cron tick, empty payload, class C).
  - [x] 3.2 `apps/jobs/src/scheduler/module-archive.ts` — copy the activation job's structure: header, constants, deps/result types,
        exported `archiveDueModule`, `runModuleArchiveTick`, `registerModuleArchiveCron`.
  - [x] 3.3 `apps/jobs/src/boot.ts`: env `MODULE_ARCHIVE_CRON` + the 5-field check; `moduleArchivePool` (`max: 3`) with the
        starvation comment; registration; `end()` in shutdown.
  - [x] 3.4 `apps/jobs/tests/module-archive.test.ts` — unit + live legs (AC3); file-owned ids; cleanup as the activation test.
        No import from `packages/domain/tests/…` (the jobs convention is a local twin — `apps/jobs/tests/_code-only.ts`). The
        0-place leg needs a real `submitModuleLead`: copy the minimal member + consent seed from `_lead-handoff-fixtures.ts`
        (`seedMemberRow`, `seedLeadConsent`) into the test file, and add the member / consent ids to the cleanup.
- [x] **Task 4 — Member-surface pin (AC6).** A leg in `packages/domain/tests/integration/marketplace/shelf.spec.ts` (or a new
      `archive-shelf.spec.ts`) — the archived offer excluded by all three readers.
- [x] **Task 5 — Admin reason line (AC7; QE7 (A)).** Three keys in `i18n-en.ts`; render under the state line in
      `ModuleDetailPage.tsx` from `m.archive_reason`; tests in `module-detail.test.tsx`.
- [x] **Task 6 — Stale texts (AC8; G18).** Comments only, plus the `state.test.ts` test name and the registry description.
- [x] **Task 7 — Gate (AC9).** `ci:local` on a FRESH container with `DATABASE_URL` named on the command line (never :5432/:5433 —
      [[project_prepush_hook_inherits_5432]]). Record every red and every re-run.
- [x] **Task 8 — Records at landing.** Row 26 dated line (the archive sweep's cross-tenant read; no new leg, no new row); the
      ledger row → done; this file's Change Log; `deferred-work.md` lines for any new deferral.
      ⭐ Also, against the BUILT code (Decision `2026-12-04-552` Consequences 2; review R12.6-5), in `deferred-work.md`, each in the
      words its own dated line uses: a scoped `"Closed by"` line under 12.1 C2 (a) / (c) / (d), RVD4, RVD5 (archive leg — scoped to
      the classifier plus the job's second skip, Decision `2026-12-05-553`), 12.5 K-2 and 12.5b KB-5 — their dated lines end
      `"Closed by" at the landing`; under 12.2 RD4 — its line says "closed at the landing"; under 12.3 KC-3 — its line says ACCEPTED as
      permanent, so a "built, and the filter stays" confirmation, NOT a "Closed by"; under the 12.2 activation item
      ("Activation is OWNED by 12.2") a built confirmation. 12.1 C3 is already closed by the decision itself. Then flip BOTH
      `epics.md` notes under Story 12.6 (the 2026-12-04 one and the 2026-12-05 V4 one) from "not built yet" to built. Each closure
      cites the commit and the test that proves it.

### Review Findings

Reviewed 2026-12-05 against `eae6f7f2..2095fdc0` with Blind Hunter, Edge Case Hunter and Acceptance Auditor. Triage: **0 decision-needed, 1 patch (high, now fixed), 0 new deferrals, 2 dismissed**. BigDev selected option 1 (apply every patch); review actions complete. Task 8 remains open for landing.

- [x] [Review][Patch] **R12.6-1 (high): Recheck pending sends after acquiring the module lock** [`apps/jobs/src/scheduler/module-archive.ts` — `archiveDueModule`] — The original scan-only `NOT EXISTS` check allowed an uncommitted lead to cross expiry, commit its pending handoff while the archive waited on the module row, and then be automatically archived, removing staff withdrawal (Decision `2026-12-04-552` QE11 B). **Fixed:** the worker locks the tenant's module row, checks pending handoffs in a separate READ COMMITTED statement, and calls `archiveModule` only while retaining that lock and finding no pending send. A pending send throws a worker-local error so the transaction rolls back, the audit intent is compensated, and the worker returns `skipped`; the domain classifier and direct archive command remain unchanged. Both `due` and `attempting` two-connection regressions prove the real wait using `pg_blocking_pids`, no automatic archive event, the unchanged send, intent plus compensation, and a subsequent successful staff withdrawal. All three review layers independently identified the defect; invariant family 2's REAL GAP is closed by these tests.

Verification: a temporary two-connection live test at `/private/tmp/twt-12-6-review/pending-race.spec.ts` ran against the story database on port 5446. It submitted a real lead, inserted a legal `due` handoff in the same transaction, waited past expiry, observed the scan select the offer while the handoff was uncommitted, observed `archiveModule` wait for the lead lock, then committed the lead. The archive succeeded with `{ current_state: 'archived', archive_reason: 'valid_until_reached', status: 'due' }`. The archive transaction was rolled back and the reproduction's own committed fixtures were removed. The temporary test asserts the defective behavior as evidence; it is not a passing acceptance regression.

Dismissed after tracing the binding decisions: (1) a slot-exhaustion reason selected before expiry and executed after expiry follows AC3's explicit requirement to use the scan's reason; QE3's precedence is evaluated by the scan. (2) starvation behind 500 persistently drifted rows is a consequence of the existing, explicitly carried RD1/RVD2 no-repair limitation and QE4's retry policy; it adds no newly required behavior to this review. The uncalled `requeueLeadHandoff` seam was not treated as a reachable production route.

Invariant audit: families 1, 4, 5, 7 and 8 are covered by the existing/new state, guard, tick, stream and shelf tests; families 3, 6, 9, 10, 11 and 13 are covered by construction (tenant-explicit scoped writes and fixed system actor, explicit field selection and existing projector, documented service scan, disclosed variances, unchanged member gates, native paragraph text). Family 12 is untouched. Family 2 is now covered by `module-archive.test.ts`'s two `a lead committing across expiry` cases plus its existing redelivery and withdraw tests. No Panel ruling is required: preserving the already chosen QE11 (B) is an engineering correction.

Review validation: **78 existing tests passed** (four domain archive files: 20; jobs `module-archive.test.ts`: 8; admin `module-detail.test.tsx`: 50), plus the separate live reproduction above. The admin suite emitted an `act(...)` warning in an existing shelf-section test. `git diff --check` passed. Full `ci:local` was not rerun for this review. The jobs suite's global tick also archived 37 pre-existing due modules in the story test database, consistent with TR13.

Patch validation (2026-12-05): both new concurrency cases were run BEFORE the fix and failed specifically with `expected 'archived' to be 'skipped'` (2 failed / 8 skipped). AFTER the fix, the entire jobs archive file passed **10/10**, including the unchanged tick, redelivery, withdraw race and failure/continuation legs. Jobs `typecheck`, ESLint on both changed TypeScript files, the marketplace-module-state invariant gate and the access-wrapper gate passed. The two tsx gates initially hit sandbox `EPERM` on their IPC sockets and passed when rerun with escalation. The pre-patch review's domain/admin results above remain historical; no domain/admin code changed in the fix. Full `ci:local` was not rerun. No commit, push or landing was performed.

### Review Findings — second pass (2026-12-05)

Second `bmad-code-review 12.6`, on `git diff origin/main` (`eae6f7f2..2095fdc0`) PLUS the uncommitted R12.6-1 patch: 32 files, +2485/−22. The tree was identical before and after the layers. Blind Hunter (14 findings), Edge Case Hunter (8) and Acceptance Auditor (8) ran in parallel, read-only; the 30 raw findings merge to 26 distinct. Triage: **0 decision-needed, 7 patch, 3 defer, 16 dismissed.** No high finding. R12.6-1's fix and its two-connection tests were re-verified and hold: `submitModuleLead` takes the module row lock unconditionally (so an uncapped offer is covered), the handoff row is written in the lead's own transaction (`apps/api/src/modules/modules-shelf/handlers.ts`), and the recheck is a separate READ COMMITTED statement after the lock. Panel gate (routing template section 0): none of the ten is the Panel's — nothing here changes what a member sees, is told or is owed; R12.6-2 records a change to BigDev's own author-commit `-552` (precedent `-551`). Invariant families: 1, 4, 5 and 8 covered by test; 2 covered by test for the pending-send race and by construction (row lock plus fresh read) for tick-vs-tick and withdraw-vs-sweep; 3, 6, 9 and 11 by construction; 7 by test; 12 untouched; 13 not applicable (web admin). Family 5 carries R12.6-6; no family has a REAL GAP.

Disposition (2026-12-05): BigDev was offered *1. Apply every patch / 2. Leave as action items / 3. Walk through each patch* and replied: *"1 then adversarially review the patches applied, if you find anything patch it, then open pr"*. R12.6-2's own wording below said the decision would supersede item 4's "scan only"; `-552` item 4 never says that, so Decision `2026-12-05-553` EXTENDS item 4 and supersedes only item 5's clause (and `-552`'s title markers, as `-551` did).

- [x] [Review][Patch] **R12.6-2 (medium): the job-local `skipped` for a pending send is not in `-552`, and the records still say the opposite** [`apps/jobs/src/scheduler/module-archive.ts:117,123`] — `-552` item 5 (QE4) says "ANYTHING else … is `failed`" and counts only "already archived" as skipped; item 4 puts the pending-send rule in the scan only; TR7 is headed "already archived is the ONLY skip". The R12.6-1 fix adds a second skip: a pending send found under the lock, with the same intent line plus `module.archived_rolled_back`. The code is right and `classifyArchiveOutcome` is NOT widened (TR7's real concern, hiding a reason-guard bug, is untouched), but a later reader of `-552` would believe the scan is the whole QE11 (B) enforcement. Fix: an author-commit decision (next free id, read live across every ref and worktree; `-553` is only a floor) that supersedes item 5's "ANYTHING else" and item 4's "scan only" for exactly this one case, the way `-551` records that its review changed how `-550` is carried. Commit it ALONE, before the records. Then TR7, AC4 and the header comment of `module-archive.ts` say "two skips". In the same entry, name QE11 (B)'s wait as a fourth variance from the epic's (a)/(b): it is in item 4 and the recorded costs, but not in the V1–V3 list or the `epics.md` note.
- [x] [Review][Patch] **R12.6-3 (medium): the row and the story read `done` before the landing** [sprint-status row `12-6-time-bombed-module-lifecycle-auto-archive`; this file's `STATUS:` header and `Status:` line] — Task 8 and the Dev Agent Record say the ledger row goes to done "after the fast-forward … never ahead of it" (the 12.4b precedent). 12.5b went review, in-progress, review, and flipped to `done` only in its "LANDED on main by fast-forward" ledger entry. Fix: set the row and both status lines to `review` once the patches are in, with a ledger line saying so. This skill's Step 6 would write `done`; the repo's own rule wins.
- [x] [Review][Patch] **R12.6-4 (medium): AC9 / Task 7 evidence predates the R12.6-1 patch** [Task 7; Dev Agent Record "Task 7 (AC9)"] — "ci:local 41/41" is for `9dbb7f2c`. After the patch only the one jobs file (10/10), jobs typecheck, ESLint on two files and two gates ran, while the story reads done. Fix: after the patches are committed, run `ci:local` on a FRESH container (DATABASE_URL named on the command line, never :5432 or :5433) and record the SHA it ran on. Not run in this review.
- [x] [Review][Patch] **R12.6-5 (medium): Task 8 owns none of the closure lines `-552` promises** [Task 8; `-552` Consequences 2; `deferred-work.md`; the `epics.md` note under Story 12.6] — five dated lines (12.5b KB-5, 12.5 K-2, 12.1 RVD4, RVD5 and C2 (a)/(c)/(d)) each end `"Closed by" at the landing`, and the `epics.md` note says "not built yet". Task 8 lists only the Row 26 line, the ledger row, the Change Log and new deferrals, so as written nobody writes them and the carried items stay open. Fix: add them to Task 8 — a scoped "Closed by" line per item against the built code (12.2 RD4 and 12.3 KC-3 as `-552` Consequences 2 lists them; 12.1 C3 is already closed by the decision itself) — and flip the `epics.md` note.
- [x] [Review][Patch] **R12.6-6 (medium): the guard-rule tests no longer pin rules (d) and (e), and the "byte-identical" test proves less than its title** [`packages/domain/tests/integration/marketplace/projector-trigger.spec.ts:290,378`; `packages/domain/tests/integration/marketplace/archive-guard.spec.ts:142`] — both projector-trigger legs run on a `draft` row and assert only `P0001`, the one ERRCODE every rule shares. Rule (g) refuses any slot move that is not active-to-active, so deleting (d) or (e) leaves both legs green (before 0230 they would have gone red). The archive-guard test checks that message fragments are present, not the conditions, and says "the eight message texts" over a list of nine. Fix: assert each rule's own message text in those two legs ((d) and (e) fire before (g) in the function, so their own text is what a draft-row write returns while they exist); make the byte-identity claim true by comparing 0193's earlier rule blocks with 0230's from the two SQL files, or retitle the test to say what it checks and fix the count.
- [x] [Review][Patch] **R12.6-7 (low): AC2's `limit` clamp leg cannot fail** [`packages/domain/tests/integration/marketplace/archive-select.spec.ts:199`] — `limit: 10_000` returns at most the few rows the database holds, so `toBeLessThanOrEqual(500)` stays green with the clamp removed. The activation twin has no such leg. Fix: pin the cap itself (the clamp of 10_000 under `MODULE_ARCHIVE_SCAN_LIMIT` is 500, and `selectDueArchiveModules` passes its limit through it), or plant more than 500 due rows inside the rolled-back transaction.
- [x] [Review][Patch] **R12.6-8 (low): the pending-send status list is written twice with nothing tying the copies** [`packages/domain/src/marketplace/archive-sweep.ts:72`; `apps/jobs/src/scheduler/module-archive.ts:114`] — both hard-code `IN ('due', 'attempting')`. The recheck lives in the job, so a status added to one copy only silently differs. Fix: one exported constant in `archive-sweep.ts`, used by both queries; nothing else changes.
- [x] [Review][Defer] **R12.6-9 (medium): a failing candidate is retried every tick with no backoff — audit growth, arm 2 starved behind arm 1, a tick that can outlive its job** [`packages/domain/src/marketplace/archive-sweep.ts:75-90`; `apps/jobs/src/scheduler/module-archive.ts:163-168`] — deferred, pre-existing: this is RD1 / RVD2, carried by `-552` recorded cost 4 and by the activation sweep. New detail for its owner: arm 2 (`valid_until > now()`) always sorts after arm 1, so about 500 persistently failing past-end rows starve every `slot_capacity_exhausted` candidate; each attempt writes an intent line and a rolled-back line through the global audit-chain lock; in a database outage each of up to 500 candidates waits the connection timeout. Needs persistent drift; none observed.
- [x] [Review][Defer] **R12.6-10 (low): the sweep's `FOR UPDATE` has no `lock_timeout`, so one stuck transaction on a module row stalls every later candidate** [`apps/jobs/src/scheduler/module-archive.ts:107-110`] — deferred, pre-existing: `archiveModule`'s own `lockModuleRow` and the 12.2 activation sweep wait the same way. Other sweeps set `SET LOCAL lock_timeout` (`claim/contact-ladder-whatsapp-record.ts`, `field-worker/notice-email.ts`). The fix belongs to both module sweeps together.
- [x] [Review][Defer] **R12.6-11 (medium, latent): `requeueLeadHandoff` can re-arm a `failed_delivery` send on an archived offer, which can no longer be withdrawn** [`packages/domain/src/marketplace/lead-handoff.ts` `requeueLeadHandoff`; owner K-3] — deferred: no production caller exists today (grep: only its definition and its spec), so it is unreachable until the K-3 admin view calls it. `-552` item 4 reads `failed_delivery` as settled ("finally failed"), so the sweep archives such an offer; the requeue has no module-state check and takes no module lock, and the transport cancels only for `trustee_archived`. K-3 must refuse the requeue on an archived offer, or give staff another stop. A dated line is under K-3 in `deferred-work.md`.

Patch-round review (2026-12-05/06): the patches were reviewed on their diff against the pre-patch baseline, read-only — round one with three layers (Blind Hunter 10 findings, Edge Case Hunter 6, Acceptance Auditor 11; none high), round two with two (Edge Case Hunter 5, all low; Acceptance Auditor 12, four medium and the rest low). Patched in the same session — code and tests: the clamp leg (a literal 500, a 30 s timeout, the ids in the failure message), source pins on BOTH readers of the status list with comments stripped, the lineage test (anchored on the DDL, tolerant of case and schema qualification, header compared, every migration scanned, no database needed), `expectGuardRuleRefused` (rule text, a minimum length), a NULL leg and a read-back on the active-row rule-(d) leg, an order-insensitive settled-status check, comment wording; records: Decision `-553` (supersedes `-552`'s title markers, item 4 extended not superseded, the attribution cut to what BigDev said, the snapshot sentence, the source of the quoted review summary, Governs and Consequences), the notes on QE4, QE11, G21 and AC3, Task 8's wording, this disposition. Accepted, not patched: the clamp leg assumes no committed due row is dated before 1998-09-01 (unreachable today; a failure names the ids). Mutation checks, in a throwaway database with every file restored byte-identical: a rule (d) or (e) deleted from the deployed function, a rule (c) condition weakened in the 0230 file, a header attribute added, a lowercase schema-qualified third definition, the clamp removed, the cap changed, a second status literal in either reader — each fails its own test; a trailing comment quoting the literal does not.

Gate (R12.6-4, 2026-12-06): `ci:local` on the patched tree at `3fdd84be` (clean tree, fresh Postgres 16.16 containers): ATTEMPT 1, the whole script — 41 of 42 jobs green (lint, typecheck, build, unit tests, db-check and every gate); `integration-tests` RED: 23 of 24 turbo tasks, `@twt/api` 3,796 of 3,797 tests — `tests/integration/claims/cycle-freeze.spec.ts:871` (Story 6.19b), `canceling statement due to lock timeout` on the test's own `CREATE TRIGGER … ON claim_correction_marks` (its DDL is deliberately fail-fast under a 5 s `lock_timeout`) — the known intermittent #13, in code this branch does not touch; in that same attempt `@twt/domain` (595 files, 9,451 tests) and `@twt/jobs` (103 files, 2,441 tests) — everything this branch changed — passed. ATTEMPT 2, the `integration-tests` job alone (the identical command) on a second fresh container — GREEN: 24 of 24 tasks, `@twt/domain` 595 files / 9,451 tests, `@twt/jobs` 103 / 2,441, `@twt/api` 275 files / 3,797 tests (1 skipped), exit 0. The other 41 jobs' green is attempt 1's; they were not re-run (same tree, same commit). GitHub's own `ci.yml` at the landed tip `4c9cdf05` — which differs from `3fdd84be` by records only: the PR run 47602250724, 41/41, and, after the fast-forward, the run on `main` 47605555333, 41/41.

Dismissed (16), each traced to code or decision text: the uncapped-offer and same-transaction concern (the `submitModuleLead` lock is unconditional and the handoff is in the lead's transaction); a lead straddling expiry (it takes the lock first and re-reads fresh, so it gets the handled refusal); no ceiling on the deferral and an offer reading "Live" (recorded in `-552` "Not covered" and recorded cost 1; members are unaffected because the shelf filter hides it); the guard function redefined between 0193 and 0229 (false: 0200 creates a different function, only 0193 and 0230 define this one); rules (f) and (g) breaking other writers (the projector is the only writer; TR14 checked); the cross-suite global tick (settled by TR13 and verified: `scripts/ci-local.sh` runs the integration packages with `--concurrency=1` and the jobs suite is `fileParallelism: false`); thin real-time margins in the new live tests (no demonstrated mechanism; a stall would fail loudly); tests running as a privileged role (the scoped transaction does `SET LOCAL ROLE twt_app`, so the new queries run as `twt_app`, and the unscoped scan has the grant model of the lead-handoff transport that already reads the table); the admin reason key built from `archive_reason` (the three reasons are asserted by literal text); the journal `when` (matches the +60000 step since 0223); the queue "class" (wired exactly like `module.activation`); the extra pool (decided in `-552` item 1); the exact-boundary `valid_until = now()` (a microsecond instant, and `archiveModule` accepts equality); the reason fixed at scan time (AC3 says use the scan's reason); the failed-candidate unit test never entering the transaction (it proves what its title says, and compensation on a throw inside `mutate` is exercised by the live skipped legs); and a second two-connection proof for tick-vs-tick (the sequential twins reach the same classification path).

## Dev Notes

### Current state (what this story changes, what must be preserved)

- **Changes:** adds a sweep that CALLS `archiveModule` for the two automatic reasons; adds two indexes and two guard rules; adds
  an admin reason line; corrects comments.
- **Preserves:** the five-event vocabulary and the transition table (no new arm under QE6 (B)); the projector as the only writer;
  the shelf / lead-route rules; 12.2's withdraw (still `operator`, still no step-up); the activation sweep (untouched — a
  `scheduled` past-end offer is still never activated; this story archives it); the transport (reads the reason; writes nothing
  new); the data export and interests list (no state filter); the contracts enums (unchanged).

### Traps (TR)

- **TR1 — Copy the activation sweep; do not "improve" it.** Same Row 26 guard first, same audit intent shape, same
  `withPariwarScope` per candidate on the tick's own pool, same "never throws" per-candidate function. Do NOT use the shared
  `max: 2` pool ([[project_jobs_pool_two_connection_starvation]]); do NOT `SET LOCAL ROLE twt_app` in jobs (12.2 G13); do NOT
  call `closeScopeTx` (apps/api only).
- **TR2 — Under an RLS-bound login the scan returns ZERO rows with NO error.** That is why the guard runs FIRST. A live test
  proves the refusal with an `Object.create(pool)` override of the `rolbypassrls` query (the activation test's technique).
- **TR3 — Two seeding recipes; never mix them up.**
  - **Scan legs (AC2) may PLANT rows** — `shelf.spec.ts`'s `mod()` does a guarded raw INSERT (`SET LOCAL
    app.marketplace_module_state_writer = 'on'`) with any `valid_from` / `valid_until` / state / places, inside the spec's
    rolled-back transaction. ⇒ `selectDueArchiveModules` takes a `Queryable` (a pool OR a client — the `lead-handoff.ts`
    `listWaitingLeadHandoffs(q: Queryable, …)` shape), NOT `pg.Pool` like `selectDueScheduledModules`, so the scan legs can run on
    the transaction that planted the rows. ⚠ A planted row has NO event stream.
    The genesis INSERT guard checks only draft / version 1 / `slots_remaining = slot_capacity` / no reason, and the table's CHECK
    only `valid_until > valid_from` — so a planted row may carry a PAST `valid_until` directly (no `asOf`, no waiting). Plant it
    FAR in the past (e.g. `valid_from = '1999-01-01'`, `valid_until = '2000-01-01'`): the scan is global and ordered oldest end
    first under `LIMIT 500`, so an old planted end sorts ahead of any committed leftovers in the database.
  - **Archive legs (AC3, AC5) need a REAL stream** — `archiveModule` checks the stream head against the row
    (`ModuleStreamConcurrencyError` on a planted row). `authorModule` refuses `valid_until <= now()` (`-429` A5), so a past-end
    module cannot be authored: author it with `valid_until` ~1–2 s ahead and wait it out in real time — the
    `activation-select.spec.ts` `LEAD_MS` / `shortWindow` technique (jobs `testTimeout` 20 s). A 0-place module: capacity 1 + one
    real `submitModuleLead` (TR4).
  - **`asOf` is for "not selected" legs only.** An `asOf` later than real time selects a module whose real `valid_until` is still
    ahead; `archiveModule` (real DB `now()`) then refuses it `ModuleArchiveReasonNotSatisfiedError` → `'failed'`.
- **TR4 — Slots at 0 need real leads.** The guard (d)/(e) and the projector only let places fall by one per
  `module.lead_submitted`; seed a capacity-1 module and submit one lead through `submitModuleLead` (needs a member fixture — reuse
  `tests/integration/marketplace/_fixtures.ts`).
- **TR5 — EXPLAIN-based index proofs are a trap** ([[project_explain_index_cond_single_element_trap]]): assert the index
  DEFINITIONS (`pg_indexes`), not the plan.
- **TR6 — The guard REPLACE must keep every existing RAISE byte-identical** — tests and `MODULE_STATE_DIRECT_WRITE_MESSAGE_PREFIX`
  match on the text. Diff 0230's function body against 0193's before committing.
- **TR7 — "already archived" is the ONLY skip.** Do not widen `classifyArchiveOutcome` to swallow the reason-guard error; that
  would hide a bug (QE4).
  - **2026-12-05 (Decision `2026-12-05-553`):** this holds for the CLASSIFIER. For the JOB it is superseded in one case: the R12.6-1
    fix gave the job a skip of its own — a pending send found under the module lock — raised by a job-local error.
    `classifyArchiveOutcome` is still NOT widened and everything else is still `failed`.
- **TR8 — `trustee_archived` under `system` throws BEFORE the savepoint** (G1) — the sweep never passes it, and a test must not
  "cover" it through the sweep.
- **TR9 — Clock ties.** Events in one transaction share `now()`; compare times in SQL, not via JS `Date` ms
  ([[project_db_clock_ordering_tests_tie]]); read "today" from the DB ([[project_ist_vs_utc_test_date_window]]).
- **TR10 — A comment quoting a pinned call can retarget a first-occurrence source pin**
  ([[project_source_pin_first_occurrence_comment_trap]]) — the new job file's header quotes `archiveModule(`; if a pin test reads
  the source, add an exactly-once pin.
- **TR11 — Markdown in JSDoc:** `**cl.3**`-style emphasis contains `**/` and closes the comment
  ([[project_markdown_emphasis_closes_jsdoc]]).
- **TR12 — Shared worktree tree:** check the branch before every commit ([[feedback_concurrent_review_agents_mutate_tree]]); hand-format
  (Prettier is not enforced — no `--write`).
- **TR13 — The tick is GLOBAL.** A live tick archives every due module in the database, of every Pariwar — including committed
  modules other test files left behind. Assert only on the file's own ids (the activation test's TR20 discipline). No test runs
  CONCURRENTLY with the tick: `ci:local`'s `integration-tests` runs its packages with `--concurrency=1` (load-bearing, AI-10-5,
  mirrors `ci.yml`) and the jobs suite is `fileParallelism: false`. What remains: earlier files' committed past-end leftovers are
  archived by this file's tick — harmless to them (they have finished), but never assert on a tick's totals.
- **TR14 — QE8's two rules will break test SEEDERS, not production.** Nineteen test files write guarded rows directly (`grep -rl
  marketplace_module_state_writer packages apps --include='*.ts' --exclude-dir=node_modules | grep -v /src/` — `_fixtures.ts`,
  `_lead-handoff-fixtures.ts`, `shelf.spec.ts`, `projector-trigger.spec.ts`, the partner-form specs, the RLS regression specs,
  `apps/jobs/tests/module-lead-handoff.test.ts`, `apps/jobs/tests/data-export.test.ts`,
  `apps/api/tests/integration/data-export/death-report-hold.spec.ts`, …). Known breaks:
  - `shelf.spec.ts`'s `mod()` sets the state FIRST and then walks `slots_remaining` down — under (g) a `draft` / `scheduled` /
    `archived` module with fewer places than capacity now raises, and under (f) any walk after `archived` raises.
  - `projector-trigger.spec.ts` "⚠ a guarded slots_remaining 0 → −1 PASSES the trigger and is refused by
    marketplace_modules_slots_range (23514)" drops a place on a `draft` (`seed(1)`), so (g) raises `P0001` on the first UPDATE,
    before the CHECK can answer `23514`. Activate the row first; the leg still proves the CHECK.
  No test pins the RVD4 gap itself (0 hits for `RVD4` under `packages` / `apps`). Fix each seeder by ORDER (walk the places
  while `active`, then change state), never by weakening the rule. Run the whole marketplace domain suite + the three named app
  suites after 0230, before anything else.

### Carried to other owners (KD)

- **12.6-KD3 — a staff-side stop for a single lead** (`-552` Not covered) — ⛔ needed while the sweep waits for pending sends;
  re-trigger: staff need to stop one member's send without withdrawing the offer.
- **12.6-KD1 — a mistaken withdraw is corrected only by a corrected copy** (QE6 (B) chosen) — re-trigger: an admin asks to undo a
  withdraw in practice, or a partner agreement requires the same offer id to continue.
- **12.6-KD2 — `module.detail.membersCannotSee` is stale since 12.3** (G15) — admin copy, no owner; re-trigger: the next admin
  marketplace copy change, or Row 62 go-live.
- **RD1 / RVD2 (unchanged, no owner)** — a drifted module is logged `failed` by this sweep on every tick, as by the activation sweep.

### Testing standards

- Domain live specs under `packages/domain/tests/integration/marketplace/` with `_fixtures.ts` (`expectRowMatchesStream`); jobs
  tests `describe.skipIf(!hasDatabase)` with `DATABASE_URL`, `fileParallelism: false`, `testTimeout: 20000`; every assertion scoped
  to the file's own ids. Run the jobs suite and the domain marketplace specs alone first; then `ci:local` on a fresh container
  ([[project_live_db_test_gotchas]] — a killed `ci:local` ⇒ rebuild the container; a domain red hides 8 packages — re-run the whole job).
- A vitest `-t` filter is a regex — escape parens and require "1 failed" when proving a red ([[project_vitest_t_filter_regex_false_green]]).
- Admin: `apps/admin/tests/module-detail.test.tsx` (jsdom + user-event); no focus assertions are added by this story.

### Project Structure Notes

- New: `packages/domain/src/marketplace/archive-sweep.ts`, `packages/domain/migrations/0230_marketplace-module-archive-sweep.sql`,
  `apps/jobs/src/scheduler/module-archive.ts`, `apps/jobs/tests/module-archive.test.ts`, domain specs `archive-guard.spec.ts`,
  `archive-select.spec.ts`, `archive-sweep.spec.ts` (integration) and `archive-outcome.test.ts` (unit).
- Updated: `packages/domain/src/marketplace/index.ts`, `schema/marketplace_modules.ts`, `migrations/meta/_journal.json`,
  `packages/queue/src/index.ts`, `apps/jobs/src/boot.ts`, `apps/admin/src/modules/marketplace/{ModuleDetailPage.tsx,i18n-en.ts}`,
  comments in G18's files, `packages/events/src/registry.ts` (description only).
- The epic says `packages/marketplace`; the code lives in `packages/domain/src/marketplace/` (12.1's recorded variance).
- No `apps/mobile/` change ⇒ the friction-budget gate needs no disposition.

### References

- `_bmad-output/planning-artifacts/epics.md` — Epic 12 overview; Story 12.6 (AC + INHERITED FROM 12.1 / 12.2 / 12.5); 12.3 / 12.5b notes.
- `_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md` §4.9 — FR-64..FR-67 (FR-67: *"Modules auto-archive at
  `valid_until` or `slot_capacity == 0`."*; FR-65: *"Slot capacity decrements on attribution; auto-archive when zero."*).
- `.decision-log.md` — `-427`, `-429`, `-433`, `-483`, `-485`, `-489`, `-538`, `-109` (by id).
- `_bmad-output/implementation-artifacts/deferred-work.md` — headings "Deferred from: story 12-1-… — `-427` (amended `-429`)" (C2,
  C3, C10, C13 caller obligations), "Deferred from: code review of 12-1-… — chunk 1" (RVD4, RVD5), "Deferred from: story 12-2-… —
  `2026-11-01-433`", "Deferred from: code review of 12-2-…" (RD1, RD4), "Deferred from: story 12-3-… — the build decisions
  `2026-12-01-538`" (KC-3), "Deferred from: story 12-5-… — the build decisions `2026-11-21-483`" (K-2), "Deferred from: story
  12-5b-… — the build decisions `2026-11-22-489`" (KB-5).
- Story files `12-1-…` (QE6 table, C2/C3), `12-2-…` (QE7, RD4, → 12.6), `12-3-…` (G7, KC-3), `12-5-…` (QE22, K-2), `12-5b-…` (KB-5).
- Code: as named in G1–G20.
- `docs/launch-gate-inventory/inventory-roster.md` Row 26; `docs/adr/ADR-0044-module-manifest-schema-versioning.md`.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 12.6`, 2026-12-04.

### Debug Log References

- Throwaway DB: `postgres:16.16-alpine` container `twt-12-6-pg` on `127.0.0.1:5446` (never :5432 / :5433), migrated to 230; rebuilt FRESH
  before the gate.
- `ci:local` (Task 7): ONE run, `DATABASE_URL` named on the command line → **41 job(s) green, rc 0** — first attempt, no re-run. The log
  shows a few `typecheck` lines carrying the 12-4b worktree's path: turbo replaying cached logs for unchanged packages (`tokens`,
  `edge`, `i18n`) whose input hash equals a run made there — not a cross-worktree run.
- Reds met and fixed during the build (each in the leg's own file, none in production code): AC2's handoff seed (the 0215
  `_status_detail_check` grammar; `due → delivered` is not a legal edge — settled by `due → cancelled` and `due → attempting →
  delivered`); AC6's counts leg passed VACUOUSLY at first — `filterCountableOffers` counts only `partner_form` offers, and the control
  caught it (the ended offer is now `partner_form`); the 12.1 registry template pins "No production emitter in 12.1 (I6)" on every
  `module.*` description (kept, the emitters since appended); a `ReadonlySet` type in AC6.

### Completion Notes List

- 2026-12-04 — Ultimate context engine analysis completed - comprehensive developer guide created (`bmad-create-story 12.6`,
  three read-only research passes at `eae6f7f2` + hand re-reads).
- 2026-12-04 — **Task 0.1** re-verified at start: `origin/main` = `eae6f7f2` unmoved; `-552` newest decision on every ref; `0230` free on
  every ref and worktree; the projector (`project.ts`) is the ONLY writer of `marketplace_modules` (callers `runLockedTransition`,
  `submitModuleLead`) — nothing writes an archived row (QE8).
- **Task 1 (AC1).** `0230_marketplace-module-archive-sweep.sql` + journal (`when` 1797999600000): the two partial indexes and
  `CREATE OR REPLACE FUNCTION` — 0193's body extracted MECHANICALLY (asserted identical before writing) plus (f) and (g) after (e).
  `archive-guard.spec.ts`: both `indexdef`s; (f) and (g) each proven by its OWN text with a control that passes; all nine RAISE texts,
  nine `P0001`, nine prefixes. TR14: `projector-trigger.spec.ts` changed twice (the index pin six → eight; the 23514 leg activates the
  row first). ⚠ TR14's predicted `shelf.spec.ts` `mod()` break did NOT occur: every call site walks places only on an `active` module,
  so the seeder was left unchanged (latent order, recorded here). Domain marketplace + RLS suites 126 files / 2500 tests, jobs
  `module-lead-handoff` / `data-export` / `module-activation` 98, api `death-report-hold` 7 — all green after 0230.
- **Task 2 (AC2, AC4, AC5).** `archive-sweep.ts`: ONE `UNION ALL` statement, each arm ordered + limited by its own index, the QE11 (B)
  `NOT EXISTS` on both arms, `Queryable` alias local, `classifyArchiveOutcome` (`ModuleIllegalTransitionError` the only skip).
  `archive-select.spec.ts` (6 legs, planted rows, far-past ends): the five due shapes + precedence; seven not-due shapes; KB-5; QE11
  (`due`, `attempting`, a mix → not selected; settled → selected; every final status → selected); `asOf` not-selected legs; limit.
  ⭐ Proven able to fail: two mutants of the scan (no pending check; arms not disjoint) each turned exactly one leg red.
  `archive-outcome.test.ts` (7). `archive-sweep.spec.ts` (AC5): one committed module ending 2 s later, everything else in a
  rolled-back transaction — row = stream for both reasons, the waiting pass reads `moduleWithdrawn: false` (control `true`), both sends
  still `due` and sealed, the member's interests still list each offer.
- **Task 3 (AC3).** `QUEUE_NAMES.MODULE_ARCHIVE`, `module-archive.ts` (the activation job's shape; per-reason counts; the failed log
  carries the reason and the SQLSTATE under `cause`, never a message), boot wiring (env + 5-field check, own `max: 3` pool, `end()`
  twice). `module-archive.test.ts`: 5 unit legs (incl. the registered handler IS the tick) + 3 live legs. Whole jobs suite 103 files /
  2437 tests green.
- **Task 4 (AC6).** A `shelf.spec.ts` block: the shelf, the section presence and the counts check answer the SAME before and after the
  archive (an ended `partner_form` offer, a full `trust_sends` offer), with a control Pariwar where each reader answers non-empty.
  `shelf.ts` code unchanged (I1).
- **Task 5 (AC7).** Three staff-copy keys; the reason line directly under the state line, only when archived; 6 new legs assert the
  LITERAL text (a missing key would echo itself); microcopy gate green.
- **Task 6 (AC8).** G18's comments corrected (`events.ts` ×2, `activation-sweep.ts`, `commands.ts` ×2, `errors.ts`, `shelf.ts`,
  `schema/marketplace_modules.ts`, `read.ts`), the registry description (12.1's template phrase kept), the `state.test.ts` name; and
  `no-audit-wrapper-in-domain.test.ts` now names `archive-sweep.ts` among the scanned files (I3).
- **Task 7 (AC9).** `ci:local` 41/41 green, first run, fresh container — for `9dbb7f2c`. After the two code reviews' patches the gate was run again on `3fdd84be` (attempt 1: 41 of 42 jobs, `integration-tests` red on known intermittent #13; attempt 2, that job alone: green) — see Review Findings, R12.6-4.
- **Task 8 — OPEN by design** ("Records at landing"): the Row 26 dated line, the ledger row → done and any deferral lines are written
  after the fast-forward (12.4b's Task 7 precedent), never ahead of it.
  - **2026-12-06 — DONE after the fast-forward** (`scripts/land.sh 376`: `eae6f7f2..4c9cdf05`, 11 commits; the gate's five checks passed, GitHub's `ci.yml` 41/41 on exactly that tip; the run on `main`, 47605555333, finished 41/41 before this push). Written: the Row 26 dated line (`inventory-roster.md`; no new leg, no new row); in `deferred-work.md`, each in its own item's words — `"Closed by"` under 12.1 C2 (a) / (c) / (d), RVD4, RVD5 (ARCHIVE leg only, scoped to the classifier plus the job's second skip), 12.5 K-2 and 12.5b KB-5; `Closed` under 12.2 RD4; a `BUILT, and the filter stays` confirmation under 12.3 KC-3 (ACCEPTED as permanent — not a closure) and a `BUILT` confirmation under the 12.2 activation item (12.1 C3 was already closed by `-552`); both `epics.md` notes flipped to built; the sprint-status row review → done. No new deferral — R12.6-9, -10 and -11 were written by the review.
- Not done here: no real-browser pass of the admin reason line (jsdom only). Code committed `9dbb7f2c`, these records the next commit; not pushed.

### File List

New:
- `packages/domain/migrations/0230_marketplace-module-archive-sweep.sql`
- `packages/domain/src/marketplace/archive-sweep.ts`
- `packages/domain/tests/integration/marketplace/archive-guard.spec.ts`
- `packages/domain/tests/integration/marketplace/archive-select.spec.ts`
- `packages/domain/tests/integration/marketplace/archive-sweep.spec.ts`
- `packages/domain/tests/marketplace/archive-outcome.test.ts`
- `apps/jobs/src/scheduler/module-archive.ts`
- `apps/jobs/tests/module-archive.test.ts`

Modified:
- `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/schema/marketplace_modules.ts`
- `packages/domain/src/marketplace/index.ts`
- `packages/domain/src/marketplace/activation-sweep.ts` (comment)
- `packages/domain/src/marketplace/commands.ts` (comments)
- `packages/domain/src/marketplace/errors.ts` (comment)
- `packages/domain/src/marketplace/events.ts` (comments)
- `packages/domain/src/marketplace/read.ts` (comment)
- `packages/domain/src/marketplace/shelf.ts` (comment)
- `packages/domain/tests/integration/marketplace/projector-trigger.spec.ts`
- `packages/domain/tests/integration/marketplace/shelf.spec.ts`
- `packages/domain/tests/marketplace/no-audit-wrapper-in-domain.test.ts`
- `packages/domain/tests/marketplace/state.test.ts`
- `packages/events/src/registry.ts` (description)
- `packages/queue/src/index.ts`
- `apps/jobs/src/boot.ts`
- `apps/admin/src/modules/marketplace/ModuleDetailPage.tsx`
- `apps/admin/src/modules/marketplace/i18n-en.ts`
- `apps/admin/tests/module-detail.test.tsx`
- `packages/domain/tests/integration/marketplace/_fixtures.ts` (second code review: `expectGuardRuleRefused`, `messageIncludes`)
- `.decision-log.md` (`2026-12-04-552`; `2026-12-05-553`)
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/planning-artifacts/epics.md`
- `_bmad-output/implementation-artifacts/12-6-time-bombed-module-lifecycle-auto-archive.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`

### Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-05 | v1.4 | Code review complete; R12.6-1 fixed after BigDev selected option 1. Worker rechecks pending sends in a separate statement after taking the module lock; a pending send skips with audit compensation. Two real concurrency regressions (`due`, `attempting`) proved red before the fix, then the archive suite passed 10/10; typecheck, scoped lint and state/audit gates passed. Story → done for review completion; Task 8 stays open until landing. Uncommitted worktree changes. |
| 2026-12-06 | v1.6 | LANDED on `main` by fast-forward (PR #376, `eae6f7f2..4c9cdf05`, `scripts/land.sh`; GitHub's `ci.yml` 41/41 on the PR and on `main`). Task 8 done: the Row 26 dated line, the scoped closure lines in each item's own words, both `epics.md` notes, row → done. Decision `2026-12-05-553`'s wording is still unread by BigDev. |
| 2026-12-05 | v1.5 | Second code review (Blind / Edge Case / Acceptance Auditor): 0 decision-needed, 7 patch (R12.6-2…-8), 3 defer (R12.6-9…-11), 16 dismissed; BigDev: "1 then adversarially review the patches applied, if you find anything patch it, then open pr". Patches applied; the patch diff reviewed twice (three layers, then two) and patched. Decision `2026-12-05-553` (the job's second skip; supersedes `-552` item 5's clause and its title markers, extends item 4, names V4; BigDev has not read its wording). Supersedes v1.4's "Story → done": the row and `Status:` are `review` until the landing (R12.6-3). `ci:local` on the patched tree (`3fdd84be`): attempt 1 41 of 42 jobs green, `integration-tests` red on known intermittent #13 (`cycle-freeze.spec.ts:871`, lock timeout); attempt 2, that job alone on a fresh container, green (R12.6-4). |
| 2026-12-04 | v1.0 | Created (`bmad-create-story 12.6`) on its own worktree at `eae6f7f2`; QE1–QE10 PROPOSED (ASKs QE6, QE7); row backlog → ready-for-dev; ledger `2026-12-04f`. |
| 2026-12-04 | v1.1 | Validated (`bmad-create-story validate 12.6`, BigDev: "all"): G21 + QE11 ASK + §0 row 10 + policy-meaning line (an archived offer can no longer be withdrawn, so staff lose the stop of its pending sends — (B) recommended: the sweep waits for them); AC1 proves each new guard rule by its own text, with controls; AC5 + the row-equals-fold check moved to a domain spec (jobs tests import no domain test fixtures); AC2 plants past-end rows directly, plus QE11 legs; G22 (the epic's 9.5 / 11b.3 clause met by AC6); TR13 settled (`--concurrency=1`); TR14 names the real breaks (`projector-trigger.spec.ts` 23514 leg, `shelf.spec.ts` `mod()`); G15 withdraw race; tidy-ups. |
| 2026-12-04 | v1.3 | Built (`bmad-dev-story 12.6`): Tasks 0.1, 1–7 — migration 0230 (two partial indexes; guard rules (f), (g)), the domain scan + classifier, the 5-minute `module.archive` job + boot wiring, the AC6 member-surface pin, the admin reason line, G18's stale texts. `ci:local` 41/41 green (fresh container, first run). Task 8 open until landing. Row → review; ledger `2026-12-04h`. |
| 2026-12-04 | v1.2 | Task 0 complete. Task 0.2: BigDev selected QE11 B, QE6 B, QE7 A, the rest "Accept as a set". Task 0.3: Decision `2026-12-04-552`, ALONE (`25d4e273`). Task 0.4: `deferred-work.md` dated lines (C2, C3 closed by the decision itself, RVD4, RVD5, RD4, the 12.2 activation item, KC-3 accepted, KB-5, K-2 confirmed) + a new 12.6 block (KD1–KD3, RD1/RVD2); `epics.md` notes under Story 12.6 (V1–V3; the 9.5 / 11b.3 clause met; the missing KC-3 / KB-5 INHERITED note); ledger `2026-12-04g`. ⛔ code. |
