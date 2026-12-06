---
baseline_commit: 4001696e
---

<!--
PINNED: `4001696e` = `origin/main` (2026-12-06, after `git fetch origin`; the Story 12.6 landing records). The story lives on branch
`story/13-3-field-worker-mobile-first-dispatch-app-field-worker-dispatch-scheduler` in its OWN worktree
(`.claude/worktrees/13-3-field-worker-dispatch-app`), cut with `--no-track` from `origin/main`.
PROVENANCE OF THE FACTS BELOW. Three read-only research passes ran on 2026-12-06 (server and auth as built; the governance record;
the client surface). Facts marked [H] were then RE-READ BY HAND in this session and are firm: `architecture.md` §2.3 and the
"Field-worker dispatch" surface row, PRD FR-53, the epic's 13.3 block, `identityTypeEnum = ['admin']`, `role_grants.user_id`
→ `users.id`, the `field_worker` role (`permissions: []`, ceiling `self`), `member_attribution`'s columns, migration 0230 and decision
`-553` as the newest on every ref, no commission code, the verbatim ruling clauses quoted in this file. Facts marked [P] come from a
research pass only. Treat every `apps/` / `packages/` claim as perishable: re-locate by FUNCTION, never by line, at Task 0.1.

STATUS: ready-for-dev (v1.0 — CREATED 2026-12-06). Task 0 is OPEN and is BigDev's: no code before the author-commit (>= `-554`),
committed alone.

GLYPH REGISTER: ⭐ = action / emphasis · ⚠ = hazard. Negations are written in PLAIN WORDS ("No …", "Do NOT …", "is NOT …"), so a
skim cannot invert them. (`⛔` appears only inside quotations of rulings and code comments that use it, where it means NOT.)

ADDRESSING RULE: never cite file:NNN into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` — they are newest-first
files. Cite the decision id + clause, the item heading, or the row key. Line numbers into other files are perishable hints.

LETTERS: G = found facts · QE = build decisions · PQ = Panel questions · I = invariants · TR = traps · KD = carried to other owners.
Carried items from earlier stories keep THEIR labels: C1 / C8 (13.1), C5 (13.2), C3 / C5 (13.1a), PQ3a (3.13a), 13.1c CR34.

NUMBERS — read 2026-12-06 across every ref (after `git fetch origin`; 302 refs) and the worktree list. Each is a FLOOR; a number
belongs to the first COMMIT on any branch (`-366` decision 6).
- Decisions: newest on every ref is `2026-12-05-553` ⇒ this story's author-commit is **>= `2026-12-06-554`** — re-grep every ref first.
- Migrations: newest is `0230_marketplace-module-archive-sweep` ⇒ this story's first migration is **`0231`**.
- Permission catalog: `PERMISSION_CATALOG_VERSION = 67` ⇒ new `field_worker` keys take it to **68** (QE14).
- Roster: highest row is Row 63. This story proposes **Row 64** `field-worker-app-go-live` (Task 0.4).
- Ledger: newest label on every ref is `2026-12-06b` ⇒ this creation is **`2026-12-06c`**; later entries >= `2026-12-06d`.
-->

# Story 13.3: Field Worker Mobile-First Dispatch App + `<FieldWorkerDispatchScheduler>` `[SURFACE]`

Status: ready-for-dev

## ⭐⭐ WHAT THIS STORY IS, IN ONE PARAGRAPH

Today a field worker cannot sign in anywhere. Stories 13.1–13.1h built the officers' side (a District Admin registers a worker, a
Pariwar Admin approves, the code reaches the worker by SMS or by hand) and 13.2 built the code itself; the worker has **no account,
no login, no screen, and no way for a client to ask "who am I and what may I see"**. This story builds the worker's own app. It is
three different jobs under one title: **(A)** give an `active` worker a principal and a login on their own phone, and show them their own
attribution code; **(B)** show them the people who joined with that code and how far each has got; **(C)** let them plan their visits.
Four facts shape all three. **First**, the epic's own ACs outrun the record: there is no commission to show (13.5 is unbuilt), no ruling
lets a worker see a person's name, and the epic's "dispatch scheduler" has **no PRD or UX source** — UX-DR48 `<FieldWorkerDispatchScheduler>` is
a different thing (the helpline's next-available-worker scheduler for a claimant visit). **Second**, FR-53 asks for two things the epic
AC leaves out — a push when a person crosses a step and a "no longer reachable" flag — and both are put to BigDev (QE9) rather than built
silently. **Third**, Story 13.9 (a field worker starts a registration) needs only the worker's login and app shell, so the recommended split
(QE1) lets 13.9 start after part (A). **Fourth**, the one place this story could hurt someone is **what it shows a worker about another
person**: the recommended build shows three yes/no steps and the join date, no name, no phone, and the Panel is asked (PQ1) before that part
goes live — building on the conservative default, with go-live gated, as 13.1a / 13.1b did.

## ⭐ Names at a glance

| Thing | Name (proposed — QE) |
|---|---|
| Principal (A) | a `users` row of a NEW `identity_type` value `'field_worker'` (migration `0231`; `users` has no plaintext email — G9) linked by a NEW table `field_worker_logins (field_worker_id PK, user_id UNIQUE)` — NOT a column on `field_workers` (its guard makes any later column immutable by default — G6) · QE3 |
| Grant | `role_grants (role='field_worker', scope_dimension='self', scope_value=<field_worker_id>)`, written in the same transaction as the login row · QE3 |
| Login | OTP to the worker's registered mobile, resolved on `field_workers.mobile_blind_index` (class `field_worker_mobile`); a SEPARATE route `POST /api/v1/field-worker/auth/otp/request` + `/verify`; a bearer JWT with a worker audience · QE4 |
| Guard (NEW) | `requireFieldWorkerSession` — re-derives the worker's lifecycle state on EVERY request (`getFieldWorkerStateAt(…, 'now')`); refuses with ONE neutral line · I1, I2 |
| Self routes (NEW, `apps/api/src/modules/field-worker-self/`) | `GET …/me` (code + counts + next visits), `GET …/me/members`, `GET/POST/PATCH …/me/visits` — the worker id comes from the GRANT, never from a path or query parameter (I3) |
| Keys (NEW, Panel confirm — QE14) | `field_worker.self_read`, `field_worker.self_read_members`, `field_worker.self_plan` — scope `self`; `PERMISSION_CATALOG_VERSION` 67 → 68 |
| Domain | `packages/domain/src/field-worker/state.ts` — `mayUseWorkerApp(state)` and `mayPlanVisits(state)` (QE13; today both `state === 'active'`, kept SEPARATE from `acceptsNewAttributions`) |
| Members read | `packages/domain/src/member-attribution/` — `listAttributedForCode(q, { pariwarId, code })`, set-based, one query per leg; the code comes from 13.2's door, never from the registry table (TR1) |
| Visit plan | table `field_worker_visit_plans` + events `field_worker.visit_planned` / `_completed` / `_cancelled` on their OWN aggregate (not the worker's lifecycle stream — G14) · QE7 |
| Component | `<FieldWorkerVisitPlanner>` (the epic's reading) — UX-DR48's name `<FieldWorkerDispatchScheduler>` stays with its helpline reading · QE6 |
| Mobile | `apps/mobile/app/(field-worker)/` — a role-gated route group in the existing app · QE2; a SEPARATE login entry `(auth)/field-worker-login` · QE4 |
| Copy | `packages/i18n/locales/{hi,en}/field_worker_app.json` (NEW namespace; added to the microcopy gate's `copy_globs` — TR14) |
| Roster | proposed **Row 64** `field-worker-app-go-live` (Task 0.4) |
| Decisions built on | `-059` B(3), `-442` QE3 / QE11 / QE22, `-459` Q3, `-465` Q3, `-494` DL13, `-502` Q3, `-515` Q4, `-516` Q3, `-518`, `-522` F3 · this story's author-commit **>= `-554`** |

## Story

As **Vikram performing field-worker duties**,
I want **to sign in on my own phone, see my attribution code, see how far each person who joined with it has got, and plan my visits —
all in Hindi, on an entry-level Android, and still able to look at my last view when I have no signal**,
so that **I can work in the field without a desktop or an officer's help, and the Trust still shows me only what it has agreed I may see**.

## 📜 Policy meaning (AI-10-1)

**This story introduces NO predicate, and changes NO predicate, that gates a member's access to a benefit.** The two predicates it adds
(`mayUseWorkerApp`, `mayPlanVisits`) gate a WORKER's own tools; `acceptsNewAttributions` — the only predicate that decides whether a
person's join is credited to a worker — stays crediting-only and UNCHANGED (I5). Nothing a member receives, is eligible for, or is told
changes.

**It does introduce a DISCLOSURE, and that needs a sentence in a member's terms.** *"When you join with a field worker's code, that
worker can see — for you, and for each person who joined with their code — three things only: whether your identity has been checked,
whether you have paid the joining fee, and whether your first contribution has been made, and the date you joined. They cannot see your
name, your phone number, your ID, your documents, your nominee or your health answers."* This is the recommended build default (PQ1 (A)).
It is NOT yet ruled for people who joined by typing a code at signup: `-516` Q3 A rules it for a registration the worker STARTED, and its
consequence 3 (the author's words) calls it *"already what FR-53 specifies"*, but `-494` DL13 put *"showing the worker anything"* out of
scope for signup, and signup tells the person nothing about the worker (G17). So Part B builds on the default and its go-live waits on
the Panel (PQ1; Row 64 (b)).

**Checked against the Niyamavali:** 2026-12-06, grep of `niyamavali.md` and `niyamavali.hi.md` (main checkout, absolute path
`/Users/dev/Developer/projects/TWT/docs/legal/`) for field worker / attribution / recruit / referral (English) and फील्ड / क्षेत्र कार्यकर्ता /
कार्यकर्ता / रेफर (Hindi): 0 hits each. **Result: SILENT on field workers, their code, and what they may see.** The Niyamavali is a
rulebook, not a spec, and is never a blocker ([[feedback_niyamavali_rulebook_not_spec]]). The privacy policy is the document that matters
for this disclosure and is counsel's (KD8).

## The decisions this story builds on (quoted, never paraphrased — re-quote at Task 0.1 by decision id)

Clauses below were read verbatim from `.decision-log.md` on 2026-12-06 by bare-number grep; each decision's DATE is in its id.

- **`2026-06-21-059` amendment B (3)** (Trustee-ratified) [H]: *"(3) Future permission additions for Finance Officer, Media/Comms, Field
  Worker, and Helpline Operator are to be ratified when their feature sets ship."* ⇒ every key this story mints needs the Panel (QE14, PQ-K).
- **`-442` QE3** (author-commit, 13.1) [H]: *"a standalone Pariwar-scoped record: ⛔ a `members` row, ⛔ a `users` row, ⛔ a `user_id` column;
  no login is created (13.3's)."* — the login is handed to THIS story by name; the `users` row this story creates is therefore a new row
  for a worker who already exists, never a column on `field_workers`.
- **`-442` QE11** [H]: *"`acceptsNewAttributions(state)` is `state === 'active'` — settled by BigDev, CONFIRMED by the Panel (`-441`)"* — the
  CREDITING predicate; its own comment says dispatch needs its own (13.1 C8).
- **`-442` QE22** [H]: the code *"is read only once the worker is approved — by the SMS (Story 13.1b) and by the audited by-hand read (Story
  13.1a), which refuses a worker who is not yet active."*
- **`-459` Q3** (Trustee-ratified, 13.1d) [H]: *"Options B (a text to the worker on every answer) and C (the worker's own app, later) were NOT
  taken; C stays open to a later note when the worker's app (Story 13.3) is built."* ⇒ whether the app tells a worker their own state or an
  answer is PQ2, and the build default is that it does NOT.
- **`-465` Q3 (a)** (Trustee-ratified, 13.1f) [H]: *"the officer who recorded the appeal tells them its outcome; after a mistake is undone, the
  officer who undid it. The screen reminds them: "Tell the worker.""* — unchanged by this story.
- **`-494` DL13** (author-commit, 3.15) [H]: *"out of scope: usernames / eHRMS as codes (13.8); a field-worker draft's code (13.9 — must use this
  route's writer); showing the worker anything; commission (13.5); the silence warning; FR-86 throttling; changing a recorded code; …"*.
- **`-502` Q3** (Trustee-ratified, 3.13) [H]: staff see the member's full number *"for this purpose"* — option B, widened to *"the member's
  field worker, the verifiers, the helpline operators and the Block Admins"*; the re-validate's own note: *"`field_worker` has ⛔ console login
  until Story 13.3"*. **Not built here** (QE10): it needs a stronger sign-in than QE4's and Part B's "which people are that worker's".
- **`-515` Q4** (Trustee-ratified) [H, from the entry's title and R1]: *"A FIELD WORKER IS PAID BY THE SYSTEM ONLY IF THE MEMBER PAID THE
  JOINING FEE WITHIN 30 DAYS OF JOINING"*; R1: "joining" is the day the person pressed Submit; day 30 counts. **13.5's rule, not shown here.**
- **`-516` Q3 A** (Trustee-ratified) [H]: *"**The person sees the worker's name** (*"Started for you by …"*); **once submitted, the worker sees
  only how far the person has got** (identity checked, fee paid, first contribution) — never the documents or answers again"*; consequence 1:
  Row 13-9 *"still needs row `13-3` first (field workers have ⛔ login or app)"*; consequence 3: *"Q3 A's "how far the person has got" … is
  already what FR-53 specifies a worker sees; ⛔ widening."*
- **`-518`** (Trustee-ratified, 13.1b) [H]: *"Any other text to a field worker — e.g. Story 13.5's notice … : its own question."* — see QE4's
  OTP text and TR20.
- **`-522` F3 A** (Trustee-ratified) [H]: the REPORT per member — *"the member's name, Pariwar and district; the date they pressed Submit;
  whether and when they paid the fee; whether their identity check and first contribution are done; the worker's name and code. ⛔ No phone
  number, ID number, document, nominee or health answer. Seen by the Pariwar Admins and the Super Admin"* — the officers' report (13.4's
  drill-down, `-523`). It does NOT authorise a worker's view, and its withheld list is the floor of this story's (I6).
- **PRD FR-53** (prd.md, "Field-worker dispatch (mobile-first) (ADM-16)") [H]: *"Field workers have a mobile-first admin app (separate from
  member app). Surfaces their attribution code, attributed members and qualification state, commission pipeline."* Consequences: *"offline-capable
  for view (cached attribution list); writes require network"*; *"sees only **their own** attribution code (FR-81) and **their own** attributed
  members + qualification states … RBAC scope = `field_worker_self`"*; *"Push notification when a previously-attributed member crosses a
  qualification step"*; *"can flag a member account as "this person is no longer reachable" — admin-side action: investigate / disable
  attribution from this worker"*; *"Audit log records each field worker session + attribution-related action."*
- **ARCH §2.3** [H]: *"Email + password + WebAuthn passkey as 2nd factor. Mandatory for paid trust staff (Anita, Priya, Vikram-class
  field-worker dispatch, Auditor role, trustees)."* — this story supersedes its "Vikram-class" clause BY NAME (QE4). **ARCH surface table** [H]:
  *"Field-worker dispatch | Scope deferred | Surface placement (within `apps/mobile/` with role gating, or separate workspace) committed when
  field-worker network operations begin"* — this story commits it (QE2, Task 0.3).

### §0 — whose decision is each edge (`trustee-panel-routing-note-TEMPLATE.md` §0)

| # | Edge | Whose | Why |
|---|---|---|---|
| 1 | Where the app lives (QE2) | author | an implementation placement; ARCH leaves it to this story |
| 2 | The login factor (QE4) — supersedes ARCH §2.3's "Vikram-class" clause | author (BigDev), recorded BY NAME | "which implementation is safer"; ARCH is the author's document, not a Panel ruling. Cost named in QE4; the sensitive reveal (QE10) is held back BECAUSE of it |
| 3 | An OTP text to a worker (QE4) | author, with a told line in PQ-K | it reuses the existing DLT-approved login text unchanged and tells the worker nothing about a person or an obligation; `-518` makes any OTHER text its own question — re-check that clause at Task 0.1 |
| 4 | Minting `field_worker.*` keys (QE14) | ⭐ the PANEL (`-059` B(3)) — build on a default, go-live waits | ratification is reserved to the Panel by name |
| 5 | What a worker sees about each person who joined with their code (PQ1) | ⭐ the PANEL | what the Trust DISCLOSES about a person, and to whom |
| 6 | Whether the app tells a worker their own state / reason / an appeal outcome (PQ2) | ⭐ the PANEL | "who is told of a decision about a worker" is the Panel's (`-465` §0); `-459` Q3 left it to a later note when this app is built |
| 7 | A rupee figure or "pending / earned" shown to a worker | ⭐ the PANEL — **NOT built here** | what the Trust OWES someone; no source exists (G16); 13.5 owns it (KD1) |
| 8 | The dispatch-gating predicate (QE13) | author | `-442` QE11 / 13.1 C8 hand it to this story; it gates a worker's tool, no member benefit |
| 9 | What a visit plan holds (QE7) | author — **by design** | closed fields only, no third-party name, no free text, no GPS ⇒ no disclosure about a person ⇒ not the Panel's. If BigDev adds a free-text place (QE7 (B)), this edge becomes the Panel's (PQ5) |
| 10 | Which scheduler the epic means (QE6) | ⭐ BigDev (ASK) | the epic AC and UX-DR48 name two different things |
| 11 | Push to the worker; the "no longer reachable" flag (QE9) | ⭐ BigDev (ASK); the flag's EFFECT on credit would be the Panel's | in FR-53, absent from the epic AC; the flag's "disable attribution" arm is punitive and `13.6` is "assistive-not-auto-punitive" |
| 12 | The worker's full-number reveal (QE10) | the Panel's, already ruled (`-502` Q3) — **deferral is the author's** | not built here; Row 57 (b2) stays open |
| 13 | Retention of visit plans; the worker as a data processor; privacy-policy notice | COUNSEL (KD8) | the recruitment form covers name + mobile only; unasked |

## FOUND FACTS (G) — derived at `4001696e`, 2026-12-06 (re-verify each by FUNCTION at Task 0.1)

**The worker today.**
- **G1** [H, P] **A worker cannot sign in.** `users.identity_type` has ONE value, `admin` (`identityTypeEnum = pgEnum('identity_type', ['admin'])`,
  `packages/domain/src/schema/users.ts`; migration 0005 only). The only writers of a `users` row are `createAdmin` (`admin-auth.repo.ts`) and
  `scripts/provision-admin.ts`. A worker's record has NO email (the register DTO is name, mobile, district — `contracts/field-workers/dto.ts`).
- **G2** [H] `role_grants.user_id` references `users.id` (`ON DELETE CASCADE`) — a self grant needs a `users` row. The `field_worker` role exists
  in `packages/domain/src/rbac/roles.ts` with `permissions: []` and `scopeCeiling: 'self'` (its comment: *"Dispatch keys land Epic 12; scope `self`
  = `field_worker_self` (FR-53)"* — Epic 12 turned out to be the Module Shelf; no dispatch key was ever minted) and in `contracts/src/rbac/roles.ts`.
  `field_worker_self` appears only in comments and one role test; it is not a code symbol.
- **G3** [P] `rbac/scope.ts`'s `self` branch: a self grant matches only a self target with an equal value; a pariwar grant reaches a self target. No live
  consumer (`member-validity` passes `isSelf` with `grants: []`). The `scope.ts` comment says to raise `self` WITH a live requirement — this story is it.
- **G4** [P] Admin login is email + password then a passkey or recovery code, on a cookie session (`admin-auth.handlers.ts`). Member login is mobile OTP,
  resolved through `member_identities` (`member-auth.repo.ts`), on a bearer JWT with `requireMemberSession`. A worker's mobile sits in a DELIBERATELY
  DISJOINT blind-index class (`field_worker_mobile`, "⛔ the member login space" — `field_workers.ts`), so on the member login a worker's number is
  UNKNOWN and falls into `signup_continuation` (`app/(auth)/otp.tsx`). Only two guards exist (`ADMIN_SESSION_GUARD`, `MEMBER_SESSION_GUARD`); a new
  guard needs an entry in `login-wall.spec.ts`.
- **G5** [P] `GET /api/v1/auth/session` returns `{ userId, nationalGrants }` only (13.1a C5). `GET /p/:pariwarId/whoami` (`multi-tenant/index.ts`,
  hidden from OpenAPI) returns `{ pariwarId, actorId, grants[{ role, scopeDimension, scopeValue }] }` — a ready seed for a client that knows its role.
- **G6** [P] `field_workers` (`schema/field_workers.ts`): `name_ciphertext` / `mobile_ciphertext` are Tier-1 class `field_worker`;
  `mobile_blind_index` is Tier-2 class `field_worker_mobile`; plaintext `district`, `current_state`, `kyc_status`, `state_reason_code`, `ended_on` and the
  registering / approving DISPLAY names. A guard trigger makes any LATER column immutable by default (extending it is a `CREATE OR REPLACE` of the guard
  function — the append-only-guard trap). `FieldWorkerView` (`read.ts`) omits the three PII columns but carries `registeredByUserId`, `registeredByDisplay`,
  `auditId` and `stateReasonCode` — a self read must FIELD-PICK, never return the view.
- **G7** [P] `acceptsNewAttributions(state)` (`state.ts`) and `getFieldWorkerStateAt` (`read.ts`) are BUILT in the domain with NO caller in `apps/*/src`
  or `packages/*/src` (hits are comments). 13.5's credit is the first real caller. This story must not treat either as wired, and must not widen
  `acceptsNewAttributions` (I5).

**The code and the people who joined with it.**
- **G8** [P] 13.2's door `apps/api/src/modules/field-worker/attribution-code-access.ts` exports `readAttributionCodeForRequest` (takes a `ScopeTx`; Pariwar
  from the authenticated request only); it has ONE caller, `GET …/field-workers/:id/code` (`read-handlers.ts`) — key `field_worker.read_code`, district
  dimension, `active` only, audited `field_worker.code_read`. The door's exports are PINNED (eleven) by a test and a repo-wide reach fence
  (`attribution-code-reach-fence.test.ts`) fails CI on any file outside the module that names the registry table or `resolveAttribution`; **a response /
  DTO field is NOT named `attributionCode` (the fence fires on the name) — use `code`.**
- **G9** [H] `users` carries no plaintext email (the admin email is Tier-1 ciphertext; `display_name` and `contact_phone` are the only plaintext staff
  attribution columns). Whether the email-ciphertext column is `NOT NULL` is **to be read at Task 0.1** — if so, migration `0231` relaxes it with a CHECK
  that an `admin` row still has one.
- **G10** [H] `member_attribution` (`schema/member_attribution.ts`): `attribution_id`, `member_id` (FK → `members`, RTBF cascade; `UNIQUE (member_id)`), `pariwar_id`,
  `attribution_source` (**the typed 6-digit CODE, NOT a worker id; no FK — the registry it would reference was built later**), `captured_at`; one row per
  member; its only index is `(pariwar_id, member_id)`, so **nothing serves a read by `attribution_source`**. The capture is BUILT and reachable (`POST /api/v1/member/signup/assisted-code`, Story 3.15; mobile `(signup)/assisted.tsx`). **No read maps a
  worker to their people** (grep of attributed-members names found nothing; 13.1d C4: the officer count "cannot be computed"). The mapping is
  `attribution_source = <the worker's code>` within `pariwar_id`. 13.2's registry is append-only and a code is never reassigned, so a code resolves to
  one worker for ever; the allocator avoids any code a member already typed (it imports `memberAttribution`) — INFERENCE: that makes `captured_at >=
  allocated_at` automatic; verify the allocator's query at Task 0.1 (13.2 AT4 (a), D2: **no index serves a read by code** — migration `0231` adds one).
- **G11** [P] "Attributed" is NOT "credited": the table stores only the typed code; credit is classified at 13.5 (3.15 DL11). A held credit (`-465` Q1 B)
  is a 13.5 / 13.8 matter. This story's copy says "joined with your code", never "credited" or "earned".
- **G12** [P] Qualification legs — none has a worker-scoped or set-based read:
  (a) identity checked: `member_kyc_profiles.verification_strength` + `trustee_verified`; THE definition is `isKycIdentityVerified`
  (`kyc/identity-verified.ts`, three callers, none per worker). (b) fee: `joining_fee_required` defaults OFF (`registry.ts`) — the fee is optional (`-515` Q1 B);
  the fee leg is `vyawastha_shulk_receipts` (`paid_at`, `utr`, `amount_inr` — a worker read NEVER returns the UTR or the amount); the Submit day is the first
  joining event (`member.joining_submitted` or `member.vyawastha_shulk_paid`). (c) first contribution: `member_contribution_ledger` (trigger, migration 0093)
  and `contribution.confirmed` appended by `apps/jobs/src/matcher/matcher-worker.ts`; `readContributionFactInputs` (`facts.ts`) takes no worker filter and
  has no route caller. "Qualified" (all three, fee within 30 days of Submit) is 13.5's verdict (`-522` F1/F2) — this story shows the three legs, never the verdict.
- **G13** [P] The fee leg has THREE honest states, not two: paid · not yet · **not asked** (the flag is OFF, the fee is optional). A boolean would call every
  worker's people "unpaid" while the fee is optional.

**The surface, the client and the rest.**
- **G14** [P] No visit / outreach / dispatch-plan table, job or domain code exists (grep `dispatch|visit|outreach` over `packages/` and `apps/`): "dispatch" in
  `packages/channels` is notification dispatch; `claim_ground_inspections` is claims-side and keyed to `inspector_actor_id`; `marketplace_partner_form_visits` is
  12.5's. `FieldWorkerDispatch` is not a symbol anywhere. A visit event must NOT go on the worker's lifecycle stream: `getFieldWorkerStateAt` and the officers'
  log read it (INFERENCE).
- **G15** [H, P] **UX-DR48 is a different scheduler.** `epics.md` UX-DR48 "Admin dispatch" and the UX spec (§10, `<FieldWorkerDispatchScheduler>`) describe a *"District-aware
  next-available-worker scheduler"* for a claimant visit, variants *"Helpline-triggered (default) · admin re-schedule"*, surfaces `<HelplineConsoleShell>` + an admin
  dispatch interface. PRD FR-53 does NOT mention a scheduler; the PRD persona (§2.4) gives Vikram *"a target list of teacher meet-ups, school visits, and union halls in
  his block"*. The epic's "plan visits (dates, locations, expected outreach); records dispatch activity" has no PRD, UX or decision-log source (grep: 0 hits for
  "dispatch activity", "expected outreach", "plan visits"). 6.7's deferred ground-inspection dispatch ("to Epic 12") was never built and has no owner (KD6).
- **G16** [H, P] **There is no commission.** Case-insensitive grep for `commission` over `packages/`, `apps/`, `scripts/` (non-test) finds no table, ledger, read or
  route — only unrelated text (a bank-charge regex, two comments that FORBID commission data in a partner lead and a module DTO, the word "commissioned") [H]. There is
  no payee account, PAN or TDS home (13.1 C3) and the rate is a PRD assumption (OQ-5) [P]. Honest today: COUNTS of people per step.
  A rupee figure, "pending" money or "earned" money would be invented.
- **G17** [P] Signup (3.15) tells the person only that the code *"does not change your membership"* — nothing about the worker seeing their progress (`-494` DL13). The
  only ratified worker sight of a person is `-516` Q3 A, for a registration the worker STARTED (13.9).
- **G18** [P] `apps/mobile`: 18 route groups; the root `app/_layout.tsx` is the ONLY guard (no session → `/(auth)/login`). The principal is a SecureStore JWT in
  `lib/session.ts` (`StoredSession` holds memberId + pariwarId, no role). All mobile APIs go through `createMemberAuthClient` with `requireMemberSession`. i18n is
  `@twt/i18n/react` `useT()`; the `field_worker` namespace holds only SMS and email text. `app-language.ts` keeps the language on the phone (MMKV, survives sign-out);
  its server sync is keyed on memberId. The mobile app has NO passkey library, NO date picker (dates are typed `DD-MM-YYYY` via `parseDisplayDate`), NO clipboard
  module (`expo-clipboard` is absent), NO NetInfo / `onlineManager` (grep: comments only), NO replay queue.
- **G19** [P] Offline reality: `Provider.tsx` is a `PersistQueryClientProvider` on **plaintext** MMKV, 7-day `maxAge`; sign-out clears nothing by default
  (`deferred-work.md`, the persisted-cache items). Drafts live in MMKV (`claim-draft.ts`, `memorial-draft.ts`); `lib/idempotency-key.ts` keeps a key until a 2xx;
  `with-timeout.ts` ABANDONS rather than aborts, and `CallTimeoutError` means unknown outcome. FR-53's *"offline-capable for view; writes require network"* needs
  only the read cache.
- **G20** [P] `apps/admin` (React 19 + Vite + Tailwind): chrome is English-only by design (`helpline-claims/i18n-en.ts`), no persister, ~13 responsive-prefixed
  classes, no 360 px test, cookie + passkey auth. The existing worker screens are `apps/admin/src/modules/field-workers/` (register, approvals, find, move
  requests, appeals, `CodeReveal.tsx` — 60 s, no clipboard control on purpose); its `index.ts` reserves the name `field-worker-dispatch/` for this story ([H]: the
  directory does not exist).
- **G21** [P] Device class and language: FR-53 *"mid-range Android (Snapdragon 4-series; 3 GB RAM)"*; the UX spec's entry-level floor is 2 GB / Android 11, 360 px,
  no Play Services assumed; touch targets 44 / comfortable / 56 pt, field surfaces default to comfortable; Story 0.10 is a low-vision research protocol and sets NO
  device spec; Story 2.1 (`packages/i18n/README.md`): Hindi is the default, operational numbers use LATIN digits (`formatCurrency(amount,'en')` even in a Hindi UI).
  No high-contrast or large-touch setting exists (grep `highContrast|largeTouch`: none) although the UX spec and UX-DR68 want a toggle (KD7).
- **G22** [P] The microcopy gate's `microcopy.yaml` globs only NAMED mobile files; `copy_globs` does not include `field_worker.json`. The admin gate fails the words
  "receipt", "report", "invoice", "passbook" in copy, test ids AND comments.
- **G23** [P] Three field-worker routes carry session + scope but NO permission key, each with a "DELIBERATE: NO permission key" comment: `/districts`, `/notices`,
  `/notices/seen`. The `/districts` comment says 13.3 gives the worker role a Pariwar grant and tells the author to re-examine. Once a worker holds ANY
  `role_grants` row in a Pariwar they pass those routes, `GET /p/:pariwarId/admin/trustee-lite` and `/whoami` (TR3).
- **G24** [H] Counters: newest migration `0230`, newest decision `2026-12-05-553` (all 302 refs), `PERMISSION_CATALOG_VERSION = 67`, highest roster row 63.

## ⚖️ Build decisions QE1–QE14 — PROPOSED, for BigDev at Task 0.2 (⭐ = an ASK; the rest "accept as a set")

⭐ **QE1 — ASK: one story or a split?** (A) one story, three parts built in order. (B) **split — recommended** — mint `13-3a` (Part A: the principal, the
login, the own-code screen, the app shell), `13-3b` (Part B: the people who joined, counts), `13-3c` (Part C: the visit plan), each with its own create-story,
exactly as 13.1 became 13.1a–h. *Why (B):* the three parts have different gates (A: the key confirm; B: PQ1; C: QE6's answer), A is the heavy security work and
the only part 13.9 needs (`-516` consequence 1: *"still needs row 13-3 first"*), and an 800-line story with three go-live gates is the shape that cost 13.1 a split
anyway. *Cost:* two more rows and a careful `epics.md` note; the epic's "demoable" 13.3 becomes three landings. *If (A):* Task groups A–C below are the order; nothing
else changes.

⭐ **QE2 — ASK: where does the worker's app live?** (A) **a role-gated route group `(field-worker)` in `apps/mobile` — recommended** (ARCH's own first option). (B)
`apps/admin` responsive. (C) a new `apps/field` Expo workspace. *(A) for:* the right device class and Hindi (`useT()`), the persisted read cache, MMKV drafts,
idempotency keys, the OS share sheet, push, and the camera 13.9 will need all exist; one APK. *(A) cost:* the member app ships a worker login to every member's
phone (a bundle-size cost — the friction budget's mobile ceiling is 2.5 MiB with a null baseline, a no-op until a manifest exists), the persisted cache and the
root guard are SHARED and must be scoped (TR5, TR6), and the PRD's *"separate from member app"* is read as a separate SURFACE and sign-in, not a separate binary.
*(B) against:* English-only chrome (the Hindi-first AC fails), no persister, thin responsive layout, no 360 px test, passkey on an entry-level Android with no
assumed Play Services unproven. *(C) for:* the literal PRD reading, a clean guard and cache. *(C) cost:* a second build / release / CI / store pipeline for a solo
builder (AR-67) and a forced extraction of the shared auth / i18n / session code — "no premature package": the second consumer is exactly this. Committing (A)
amends the ARCH surface row (Task 0.3).

**QE3 — the principal (A).** (A) **a `users` row of a new `identity_type` `'field_worker'` + `field_worker_logins` link table + a `role_grants` self grant —
recommended**. (B) no `users` row: a new guard builds a synthetic principal from `field_workers`. *(A) for:* it reuses the RBAC engine, `scopeResolutionHook`, `/whoami`
and a stable `actor_id` for the audit chain and `events_log` (the actor is NOT NULL). *(A) cost:* a migration on `users` (the enum value; the email column if NOT NULL —
G9) and `-442` QE3's "no `users` row" is superseded BY NAME for the LOGIN only (the `field_workers` record itself stays standalone). *(B) against:* a second authorisation
path that bypasses the grants and the permission catalog the Panel confirms (QE14), and no stable audit actor. *Creation moment:* **lazily, at the worker's first
successful OTP verify**, in one transaction (the `users` row, the link row, the self grant) — NOT inside 13.1a's approval transaction, which has landed and carries the
SMS outbox row. A worker who never signs in never gets a `users` row.

⭐ **QE4 — ASK: the sign-in factor.** (A) **OTP to the worker's registered mobile, a bearer JWT with a worker audience, on a separate route and a separate login screen —
recommended.** (B) email + password + passkey, as ARCH §2.3 says. (C) OTP + a worker-chosen PIN. *(A) cost, stated plainly:* ONE factor (the SIM); a SIM-swap on a worker's
phone exposes that worker's code, counts, join dates and visit plans. *Why it is acceptable here:* the recommended Part B shows NO name or phone (PQ1 default), no Tier-1 field is
decrypted on any worker route (I7), every session and read is audited (I8), suspension bites on the NEXT request (I2), and the one sensitive reveal — the full number
(`-502` Q3) — is NOT built here (QE10). *(B) against:* `field_workers` has no email; the mobile app has no passkey library; a passkey on an entry-level Android without
Play Services is unproven; admin chrome is English-only. *(C):* a PIN reset and lockout flow for a low-digital-literacy user, which is the support load AR-67 warns about.
Recommending (A) supersedes ARCH §2.3's "Vikram-class" clause BY NAME in the author-commit (§0 edge 2). The OTP is the existing DLT-approved login-OTP text, UNCHANGED —
check `-518`'s "any other text" at Task 0.1 and carry a told line in PQ-K. The request route answers IDENTICALLY for a number that is not an active worker's and sends
nothing (I1); it is rate-limited like the member OTP (Story 1.14).

⭐ **QE5 — ASK: what "commission summary" shows.** (A) **COUNTS only, until 13.5 — recommended:** *joined with your code · identity checked · fee paid · first contribution* —
four numbers, plus the plain line *"This is not a payment statement."* (Hindi words are BigDev's). No ₹, no "pending", no "earned", no "qualified". (B) the epic / FR-53 shape
(₹ projected, paid with transaction reference). *(A) cost:* the epic's "pending + earned commission summary" and FR-53's "commission pipeline view" are VARIED BY NAME and
wait for 13.5; a worker sees no money. *(B) against:* no source exists (G16); the rate, the day-31 case and what an ending does to earned money are unruled (`-522`
"does NOT cover"); a rupee figure is what the Trust OWES someone (§0 edge 7) and would be a promise.

⭐ **QE6 — ASK: which scheduler does the epic mean?** (A) **the epic AC's reading — the worker's own visit plan — built as `<FieldWorkerVisitPlanner>`, leaving UX-DR48's
`<FieldWorkerDispatchScheduler>` name to its helpline reading — recommended.** (B) UX-DR48's claimant-visit scheduler (a helpline assigns a worker to visit a claimant). (C) both.
*(A) cost:* a name variance against the epic and `epics.md` UX-DR48; the helpline scheduler stays unbuilt with no owner row (KD6 — observed, not planned). *(B) against:* it
needs claimant data, a helpline console, district-aware assignment and a claimant-facing "a worker will visit you" — a member-facing promise (a Panel question) and a different
story. *(C):* two stories' worth under one title.

**QE7 — what a visit plan holds.** (A) **closed fields only — recommended:** `planned_on` (a DATE in IST), `kind` (`school_visit` · `teacher_meetup` · `union_hall` · `other`),
`district` (the worker's own reporting district, taken from `field_workers`, never typed), `expected_people` (0–999), `status` (`planned` · `done` · `cancelled`), `met_people`
(0–999, only on `done`). No free text, no person's name, no GPS, no place name. (B) add a free-text `place` (≤ 80 characters). *(A) cost:* "locations" is district-level only
(the repo has no block or place picker and no geo-tree read for clients — G18 and the pickers finding); a worker cannot note WHICH school. *(B):* the field invites a person's name or
number and makes §0 edge 9 the Panel's (PQ5). New tracking enums here are the author's (`-210` cl. 2): nothing a member sees, is told or is eligible for.

**QE8 — offline.** (A) **view-only — recommended** (FR-53): the worker's code, the four counts, the people rows and the plan list are persisted per worker on the phone and
shown when there is no signal with a plain "last updated" line; every write needs a network and is DISABLED offline with a plain line — no queue, no replay (no replay queue
exists — G18). The UX spec's *"visit notes saveable without network; sync on return"* is about notes, which QE7 (A) does not have; carried (KD7). (B) a write queue —
rejected: it needs NetInfo, a replay table and conflict rules this app does not have. The persisted rows carry no name or phone under PQ1 (A); they are cleared on sign-out, on
any 401 / 403 and when the worker id changes; the cache key is scoped by the worker id (TR6).

⭐ **QE9 — ASK: FR-53's push and "no longer reachable" flag.** Both are in FR-53 and neither is in the epic AC. (A) **carry both, by name — recommended:** the push to a new row after
`13-3b` (a worker device-token registry and a delivery path that does not assume Play Services — the UX floor — is its own build), the flag to Story 13.6 (it is an
admin-side investigate / disable-attribution action; the "disable attribution" arm is punitive and 13.6 is *"assistive-not-auto-punitive"*; its effect on a person's credit is
the Panel's). (B) build the flag now as a record-only note to officers. *(A) cost:* FR-53 is two bullets short until those land; `epics.md` and the PRD annotate it. *(B)
against:* even record-only, it lets a worker mark a PERSON "no longer reachable" — a statement about a person the Trust has not ruled on.

⭐ **QE10 — ASK: the worker's full-number reveal (`-502` Q3, Row 57 (b2), PQ3a).** (A) **not built here — recommended.** (B) built here. *Why (A):* it is the one sensitive
disclosure and QE4's single factor is the weakest link for it; it needs Part B's "which people are that worker's" first and its own audited, one-press-at-a-time screen
(the officer screens are the template). *(A) cost:* Row 57 (b2) and the deferred-work PQ3a item stay open (`-503` item 2 deferred it to *"13.3's login"*, not as a go-live blocker),
and a worker still cannot phone someone from the app. (B) would need the second factor of QE4 (B) or (C) first.

**QE11 — the code's "copy / share".** (A) **the OS share sheet only — recommended:** React Native's `Share` (the `invite-share.ts` pattern), no new native dependency; Android's
share chooser itself offers a Copy target — **verify on the device pass (Task 9)**. (B) add `expo-clipboard` — a new native dependency ⇒ an APK rebuild (`prebuild`) and an
SDK-compatibility check. The officer `CodeReveal` deliberately has no clipboard control; the worker's own code is the opposite case (telling people is its purpose).

**QE12 — nothing about the worker is decrypted on the worker's own surface.** No greeting by name; the home shows the worker's **district** and **code**, both plaintext / door-read.
*Why:* no Tier-1 decrypt means no KMS call on the worker routes (and none of the KMS-audit-per-HMAC cost), and nothing new for the breach runbook (Row 53) to cover on this
surface. *Cost:* a plain "Namaste" instead of a name.

**QE13 — the dispatch-gating predicate (13.1 C8).** `mayUseWorkerApp(state)` and `mayPlanVisits(state)` in `field-worker/state.ts`, each `state === 'active'` today,
each with its OWN name, comment and test, deliberately NOT an alias of `acceptsNewAttributions` (the crediting predicate; `-442` QE11). *Why separate:* a future change to who
is credited (13.5, 13.1f's held credit) must not silently move who may sign in or plan. *Consequence:* a `pending_kyc`, `suspended` or `terminated` worker cannot sign in, and a
signed-in worker who is suspended mid-session is refused on the next request with the SAME neutral line — no state, no reason code (I2; PQ2).

**QE14 — the keys (Panel confirm; build on a default, go-live waits — the `-517` precedent).** `field_worker.self_read` (the home: own code, own counts, own next visits),
`field_worker.self_read_members` (the people rows), `field_worker.self_plan` (create / change / complete / cancel a visit). Each at scope `self`; the target id comes from the grant
(I3). The `field_worker` role gets exactly these three and nothing else. `PERMISSION_CATALOG_VERSION` 67 → 68. The confirm note PQ-K is written at Task 0.5 (written, not sent).

## ❓ Panel questions (PLANNED — written at Task 0.5 from `trustee-panel-routing-note-TEMPLATE.md`; written, NOT sent; BigDev sends them)

⚠ Every question below passed §0 above ("the Panel's"). The two engineering edges that look like governance (the login factor; the visit-plan fields) did NOT and are the author's.

- **PQ1 — what may a worker see about each person who joined with their code?** *One fact that decides it:* signup tells the person nothing about the worker, and the only
  ratified worker sight of a person is `-516` Q3 A for a registration the worker started — so no person who typed a code has ever been told a worker sees how far they have got.
  (A) **three yes/no steps and the join date, no name — recommended and the build default** (matches `-516` Q3 A and FR-53; cost: the worker cannot tell WHICH person a row is,
  and so cannot chase a specific one). (B) A plus the person's name (cost: a disclosure to a recruiter about a person who was never told; `-522` F3 gives the name only to officers).
  (C) a count only, no per-person rows (cost: FR-53's "attributed members list" is not met). **Part B's go-live waits on it (Row 64 (b)); its build does not.**
- **PQ2 — does the app tell a worker their own state, the reason code, or the outcome of an appeal?** *One fact:* `-459` Q3 and `-465` Q3 both chose "the officer tells the worker, reminded
  on screen" and left *"the worker's own app, later"* open to *"a later note when the worker's app (Story 13.3) is built"*. (A) **keep it: the app says only "You cannot sign in. Please ask your
  District Admin." — recommended and the build default** (cost: a suspended worker learns why only from an officer who may forget — the cost `-459` already accepted). (B) the app shows the
  state and the reason code. (C) only the appeal outcome. **Nothing is blocked while it is open.**
- **PQ-K — the three keys (`-059` B(3)).** A confirm note on the `-517` / `-460` pattern: the three keys as built, each at scope `self`, with one **told line** (information, NOT a choice —
  [[feedback_told_line_must_not_carry_panel_choice]]): *the worker receives a login code by SMS from the same sender, in the same words, as a member does.* Go-live waits.
- **PQ5 — conditional, NOT planned:** only if BigDev chooses QE7 (B), a free-text place makes a visit record able to hold a third party's name — a disclosure about a person.

**Counsel (unasked — KD8, recorded, NOT sent here):** the worker as a data processor holding people's progress; whether the privacy policy needs a notice to members that a field worker sees
their progress; whether the recruitment form's purposes reach app login, activity audit and visit plans (the form covers name + mobile only); retention of visit plans.

## Invariants (I)

- **I1 — uniform OTP.** `POST …/otp/request` answers the same status, body and timing class for a number that is not an `active` worker's, and sends nothing to it; no response says whether a
  number belongs to a worker (the disjoint blind-index class exists for this reason).
- **I2 — state is re-derived on every request.** `requireFieldWorkerSession` folds the worker's lifecycle to `'now'` per request (no cache, no token claim); a non-`active` worker gets ONE
  neutral refusal with no state and no reason code (QE13; PQ2).
- **I3 — the target comes from the grant.** No self route takes a worker id, a Pariwar id or a member id from a path or query parameter; the worker id is the `self` grant's `scope_value`,
  the Pariwar is the authenticated request's (13.2's door rule). An adversarial test with two workers in two districts and two Pariwars reads each other's code, rows and plans: every attempt is a 403 / 404.
- **I4 — a worker token opens nothing else.** A worker JWT is refused by `requireMemberSession` and `requireAdminSession`; a member or admin token is refused by `requireFieldWorkerSession`.
  Every existing admin route answers 403 to a worker session — including the three "no key" routes (G23), `trustee-lite` and `/whoami`'s admin siblings (TR3).
- **I5 — `acceptsNewAttributions` is unchanged.** Same function, same one-line body, same callers (none). This story adds NO caller of it and does NOT use it for sign-in or planning.
- **I6 — the people rows are a floor-checked shape.** A strict response schema returns ONLY `{ attributionId, joinedOn, identityChecked, fee: 'paid' | 'not_yet' | 'not_asked', firstContribution }`
  per person. Never: name, phone, any ID number, document, nominee, health answer (`-522` F3's list), nor UTR, amount, date of birth, address, photo, masked Aadhaar, member id (G12).
  A contracts test pins the schema as `.strict()`; a source test pins that the read selects no such column.
- **I7 — no Tier-1 decrypt on a worker route.** A KMS spy asserts zero decrypt / HMAC-for-read calls on every `field-worker-self` route (the OTP login's ONE blind-index HMAC is the only KMS touch).
- **I8 — audited.** The session start is audited on the chain (a WRITE); each read of the home, the people rows and the plan list is an `emit` (a READ) — NEVER both for one act
  ([[project_compensating_audit_plus_emit_writes_two_prod_rows]]: pin the sink count); each visit write is audited. FR-53: *"Audit log records each field worker session + attribution-related action."*
- **I9 — the code is read only through the door.** `attributionCode` is named nowhere outside the module; the response field is `code`; no file outside the module names the registry table.
- **I10 — the visit plan holds no third-party data (QE7 (A)).** A test on the table's columns and the DTO pins "closed fields only".
- **I11 — nothing money.** No `₹`, "commission", "earned", "pending payment", "qualified" or "payment" appears in any worker-app copy key, route name, DTO field or test id (a gate-style scan).

## Acceptance Criteria

**Part A — the worker can sign in and see their own code (13-3a if split)**

1. **Sign-in.** Given an `active` field worker, when they request a code on the worker login screen with their registered mobile, then an OTP reaches that mobile and, on verify, the server (in ONE transaction) creates — if absent — the `users` row, the `field_worker_logins` row and the `role_grants` self grant, audits the session start, and returns a worker bearer token. Given a number that is not an active worker's, the response is indistinguishable and nothing is sent (I1). *(QE3, QE4; epic "my attribution code … without a desktop")*
2. **Isolation of principals.** A worker token is refused by member and admin guards, and member / admin tokens by the worker guard; every admin route answers 403 to a worker (I4); `login-wall.spec.ts` lists the new guard.
3. **State on every request.** A worker who is not `active` cannot sign in, and a signed-in worker who is suspended or terminated is refused on the very next request with the same neutral line (I2; QE13).
4. **Own code.** The home shows the worker's district and their 6-digit code, read through 13.2's door under the `self` grant (never by id from the client), with a Share affordance (QE11); the response field is `code` (I9); the read is `active`-only and audited (I8). 13.1a's by-hand read and 13.1b's SMS are unchanged.
5. **Own data only.** Two workers cannot read each other's anything (I3); the adversarial test is RED against a mutant that takes the worker id from a parameter.
6. **Keys.** The three keys exist, the `field_worker` role holds exactly them, the catalog is 68, and the Panel confirm note (PQ-K) is WRITTEN, not sent (QE14).

**Part B — the people who joined with the code (13-3b if split)**

7. **Rows.** The list shows one row per person whose `member_attribution.attribution_source` equals the worker's code in the worker's Pariwar, in the strict shape of I6 — the join date and three steps (identity checked · fee `paid` / `not_yet` / `not_asked` · first contribution) — each derived from the EXISTING predicates (`isKycIdentityVerified`; the fee flag and receipts; `contribution.confirmed`), not re-implemented. *(epic AC "per-member qualification state")*
8. **Counts, not money.** The home shows four counts (joined · identity checked · fee paid · first contribution) and the line *"This is not a payment statement."* — and no rupee figure, "pending", "earned" or "qualified" (I11; QE5). The epic's "pending + earned commission summary" and FR-53's "commission pipeline" are VARIED BY NAME (AC14).
9. **Joined, not credited.** Copy and DTO say "joined with your code"; nothing implies credit (G11).
10. **Withheld.** The strict-schema and source tests of I6 are RED against a mutant that adds a name, a phone, a UTR or a member id.

**Part C — the visit plan (13-3c if split)**

11. **Plan.** An `active` worker can create, change, complete (with `met_people`) and cancel a visit in the closed fields of QE7 (A), only when online, each write idempotent by key and audited; a visit event is appended on its OWN aggregate (analytics' record) and NEVER on the lifecycle stream (G14); `planned_on` is judged against the DB's IST date (TR17). *(epic "plan visits (dates, locations, expected outreach); records dispatch activity")*

**All parts**

12. **Mobile-first.** Hindi is the default with the app-language switch; operational numbers are Latin digits; the layout holds at 360 px and at the largest font scale; field-surface touch targets are the UX spec's *comfortable* size; TalkBack reads every screen in order, every announcement through `lib/announce.ts`; the device pass (Pixel_9 AVD, Hindi, TalkBack) is RUN and recorded per screen (Task 9). *(epic "optimized for entry-level Android; Hindi-first")*
13. **Offline.** With no signal the code, counts, people rows and plan list show from the per-worker cache with a "last updated" line; every write control is disabled with a plain line; the cache is cleared on sign-out, on 401 / 403 and on a worker change (QE8; TR6).
14. **Variances recorded by name.** `epics.md` dated lines under 13.3 record: the commission summary varied to counts (QE5); `<FieldWorkerVisitPlanner>` vs UX-DR48 (QE6); the FR-53 push and flag carried (QE9); the surface placement committed (QE2); the login departure from ARCH §2.3 (QE4); and, if QE1 (B), the split.
15. **Nothing else moves.** The attribution-code reach fence and the door's pinned exports pass unchanged except for the pin edit the new wrapper needs (TR1); `acceptsNewAttributions` and the `field_workers` guard are untouched (I5, TR2); 13.1a–h behaviours and tests are green; `ci:local` is green on a fresh container.

## Tasks / Subtasks

- [ ] **Task 0 — preflight, BigDev's answers, the records (NO code before 0.3)** (AC: 6, 14)
  - [ ] 0.1 Re-verify every G fact by FUNCTION at the current `origin/main` (`git fetch origin` first; re-run the number scan over every ref and worktree); read `users`' email column (G9), 13.2's allocator query (G10), `-518`'s "other text" clause in full, and whether a worker-audience JWT needs a new signing key or claim only.
  - [ ] 0.2 Put QE1, QE2, QE4, QE5, QE6, QE9, QE10 to BigDev (the ASKs) and QE3, QE7, QE8, QE11–QE14 as a set. Record each answer verbatim in the story (v1.1).
  - [ ] 0.3 The author-commit (>= `-554`), committed ALONE: QE1–QE14 as answered; supersedes ARCH §2.3's "Vikram-class" clause BY NAME and `-442` QE3's "no `users` row" for the login only; commits the ARCH surface row (QE2). `.decision-log.md` first, then the records ([[feedback_governance_commits_precede_implementation]]).
  - [ ] 0.4 Mint roster Row 64 `field-worker-app-go-live`: (a) the three keys confirmed (PQ-K); (b) PQ1 ruled — gates Part B's go-live; (c) counsel's data-processor and privacy-notice questions; (d) the QE4 factor decision recorded and QE10 still open; (e) the OTP text covered by the DLT template; (f) Row 53's breach runbook names the worker cache. If QE1 (B): mint `13-3a` / `13-3b` / `13-3c` (BigDev's word) and re-point 13-9's dependency to `13-3a`.
  - [ ] 0.5 Write the Panel note (PQ1, PQ2, PQ-K) from the template — §0 gate first, the one deciding fact first, Hindi drafts shown to BigDev before it goes out ([[user_bigdev_reads_hindi_member_copy]]); WRITTEN, NOT SENT.
  - [ ] 0.6 `epics.md` dated lines (AC 14); `deferred-work.md` dated lines under 13.1 C1 / C8, 13.2 C5, 13.1a C3 / C5, PQ3a (each in its own item's words — [[feedback_closure_language_precision]]: "BUILT", never "Closed", until landed).
- [ ] **Task 1 — migration `0231` and the domain** (AC: 1, 3, 5, 7, 11; QE3, QE7, QE13)
  - [ ] 1.1 `identity_type` gains `'field_worker'`; `users` email handled per G9; `field_worker_logins`; the index on `member_attribution (pariwar_id, attribution_source)`; `field_worker_visit_plans` (composite FK `(pariwar_id, field_worker_id)`, RLS like its neighbours). Never regenerate an applied migration; test DDL uses a `pg_temp` clone.
  - [ ] 1.2 `mayUseWorkerApp` / `mayPlanVisits` in `state.ts` (own tests; `acceptsNewAttributions` untouched — I5).
  - [ ] 1.3 `listAttributedForCode` + one set-based read per leg in `packages/domain`, clamped `.limit()` (TR19); EXPLAIN proof with a seeded table large enough that the index qualifies (TR2).
  - [ ] 1.4 Visit-plan commands and events on their own aggregate; `joining_fee_required` read through the registry, not a literal.
- [ ] **Task 2 — the principal and the guard** (AC: 1, 2, 3; QE3, QE4)
  - [ ] 2.1 `field-worker-self/auth`: `otp/request`, `otp/verify` — uniform response (I1), the member OTP's protections (its rate limit and any edge check — read what it uses at Task 0.1 and match it), ONE blind-index HMAC, first-verify transaction (users + link + grant + audit).
  - [ ] 2.2 `requireFieldWorkerSession` (state re-derived per request — I2); worker audience claim; `login-wall.spec.ts` entry; refusal tests both ways (I4).
  - [ ] 2.3 The sweep over the "no key" routes (G23): a worker session gets 403 on every admin route; an enumerating test over the route table fails a NEW admin route that forgets it.
- [ ] **Task 3 — keys and routes** (AC: 4, 5, 6, 7, 8, 11; QE14)
  - [ ] 3.1 Mint the three keys, role matrix, catalog 68; contracts + OpenAPI; the `self` dimension consumer is real now (scope tests both directions, TR4).
  - [ ] 3.2 `GET …/me`, `GET …/me/members`, `GET/POST/PATCH …/me/visits`: the door wrapper for the worker's own code (pin edit — TR1); strict response schemas (I6); `Idempotency-Key` on writes, COMMIT then `recordResult`; audit per I8.
  - [ ] 3.3 Adversarial two-worker, two-district, two-Pariwar test against a mutant that trusts a parameter (I3); KMS-spy zero-decrypt test (I7); the withheld-fields mutants (AC 10).
- [ ] **Task 4 — mobile shell, session and login** (AC: 1, 2, 3, 12; QE2, QE4)
  - [ ] 4.1 `StoredSession` gains a kind; the root guard routes by kind; a worker never lands in a member tab and the reverse; explicit home route, never `'/'` (TR9); sign-in is NOT double-run (TR10).
  - [ ] 4.2 `(auth)/field-worker-login` — a separate entry, not number detection (I1); the language switch; Hindi copy in `field_worker_app.json` added to the microcopy gate (TR14).
- [ ] **Task 5 — the home and the code** (AC: 4, 8, 12, 13; QE5, QE11, QE12)
  - [ ] 5.1 Home: district, code, Share, the four counts and the not-a-payment line; no name (QE12).
  - [ ] 5.2 Cache scoped by worker id, cleared on sign-out / 401 / 403 / worker change; `gcTime: 0` for anything not to persist (TR6).
- [ ] **Task 6 — the people rows** (AC: 7, 9, 10, 12, 13; PQ1 default)
  - [ ] 6.1 List screen with the three steps; the three fee states (G13); empty / loading outside the list (TR7); announcements through `lib/announce.ts`.
- [ ] **Task 7 — the visit plan** (AC: 11, 12, 13; QE6, QE7)
  - [ ] 7.1 `<FieldWorkerVisitPlanner>`: typed `DD-MM-YYYY` date via `parseDisplayDate` (no picker exists), kind, expected, mark done / cancel; leaving the form by a `beforeRemove` listener on a ref (TR8); a timeout is an unknown outcome — lock, same payload, same key (TR13).
- [ ] **Task 8 — tests and gates** (AC: 2, 5, 10, 15)
  - [ ] 8.1 Stubs call the real `t()` for every new copy key ([[feedback_stub_must_call_not_transcribe]]); the I11 scan; the fence and door pin; `login-wall`; microcopy; friction-budget (a hand-format, no `--write` — [[project_prettier_not_enforced]]).
  - [ ] 8.2 `ci:local` on a FRESH container; record every attempt.
- [ ] **Task 9 — device pass (run it yourself, record per screen)** (AC: 12, 13; QE11)
  - [ ] 9.1 Pixel_9 AVD, Hindi, TalkBack: sign-in → home → Share (confirm Copy is offered) → people → plan → offline → sign-out → a suspended worker; the largest font scale; 360 px.
- [ ] **Task 10 — records at landing** (AC: 14)
  - [ ] 10.1 Written AFTER the fast-forward (the 12.4b / 12.6 precedent): Row 64 dated lines, the epic notes flipped to built, the closure lines in each item's own words, row `review` → `done`.

## Dev Notes

### Current state (what this story changes, what it must preserve)

- **Today:** the officers' screens (`apps/admin/src/modules/field-workers/`) and routes (`apps/api/src/modules/field-worker/`) exist and are untouched by this story except the "no key" routes' re-check (G23). The worker has no principal (G1).
- **Changes:** a new principal kind, a new guard, a new route module, three keys, a `users` enum value, one link table, one visit-plan table, an index on `member_attribution`, a role-gated mobile route group, a worker copy namespace.
- **Preserves:** 13.1's lifecycle and its guard (no new column on `field_workers`); `acceptsNewAttributions`; 13.2's registry (append-only) and its door's reach fence; 13.1a's by-hand read and 13.1b's SMS; the member login and its `signup_continuation`; `-522` F3's withheld list; the officers' "Not counted yet" display (`-460`, until 13.8 — KD4).

### Traps (TR)

- **TR1 — the door and its fence.** The worker's own-code read is a NEW wrapper in `attribution-code-access.ts`: edit the pinned export list and the fence test deliberately; do NOT name the registry table, `resolveAttribution` or `attributionCode` anywhere outside the module; the people read queries `member_attribution` by the code the door returned.
- **TR2 — no new column on `field_workers`.** Its guard trigger makes later columns immutable by default; the link table avoids it. A visit event on the lifecycle stream would corrupt `getFieldWorkerStateAt` and the officers' log (G14).
- **TR3 — a grant opens more than the worker's routes.** Once a worker holds ANY grant in a Pariwar they pass every session-and-scope-only route (`/districts`, `/notices`, `/notices/seen`, `trustee-lite`, `/whoami`). Re-examine each; add the enumerating test (Task 2.3).
- **TR4 — `self` matches only an equal self target; a Pariwar grant reaches a self target.** Test BOTH directions; the worker's grant must never be a Pariwar grant.
- **TR5 — one root guard.** `app/_layout.tsx` is the only guard and the member OTP path sends an unknown mobile to signup; the worker login is a separate route and a separate session kind; do not detect workers by number.
- **TR6 — the persisted cache is plaintext and unscoped.** 7-day `maxAge`, sign-out clears nothing by default: scope worker keys by worker id, clear on sign-out / 401 / 403, `gcTime: 0` for anything that must not persist ([[project_query_gctime_blinds_removal_tests]]).
- **TR7 — Fabric `FlatList` empty→populated crash.** Render the empty and loading states OUTSIDE the list ([[project_fabric_flatlist_empty_populated_crash]]).
- **TR8 — never `usePreventRemove`.** Use a `beforeRemove` listener on a ref ([[project_use_prevent_remove_fabric_pop_crash]]).
- **TR9 — never route to `'/'`.** It resolves to `(claim)/index`; give the worker group an explicit index and go home by its path ([[project_expo_router_slash_resolves_to_claim_index]]).
- **TR10 — a fresh sign-in leaves two Homes.** Per-mount effects run twice; the session-start audit is SERVER-side at OTP verify, never a mount effect ([[project_fresh_signin_stacks_two_homes]]).
- **TR11 — TalkBack drops an identical announcement.** Only `lib/announce.ts`; prove with `uiautomator events` ([[project_talkback_drops_identical_announcement]]).
- **TR12 — Tamagui `Button`.** `noTextWrap` + your own `Text`; pass `accessibilityState={{ disabled }}` explicitly ([[project_tamagui_button_text_one_line]], [[project_tamagui_disabled_a11y_state_stale]]).
- **TR13 — a timeout is an unknown outcome.** Lock the form, retry the same payload with the same key; `CallTimeoutError` ([[feedback_timeout_is_unknown_outcome_not_failure]]).
- **TR14 — microcopy gates.** `field_worker.json` is not in `copy_globs`; add the new namespace. The admin gate fails "report" / "receipt" / "invoice" / "passbook" — and any new admin text this story adds (none planned).
- **TR15 — one HMAC per login.** The OTP login's blind-index lookup is a KMS HMAC with an audit row; bulk paths must batch ([[project_kms_audit_per_hmac_global_lock]]).
- **TR16 — idempotent writes.** COMMIT then `recordResult` ([[project_idempotent_write_handler_shape]]).
- **TR17 — IST vs UTC.** `planned_on` is judged against the DB's IST date; tests read `today` from the DB ([[project_ist_vs_utc_test_date_window]]).
- **TR18 — Fastify.** Rate-limit pre-handler order, `onSend` double-send, empty JSON body 400 ([[project_rate_limit_prehandler_hook_order]], [[project_fastify_onsend_doublesend]], [[project_fastify_empty_json_body_400]]).
- **TR19 — clamp every `.limit()`;** the people list is paged, with a hard cap.
- **TR20 — an OTP is "text to a field worker".** `-518` makes any OTHER text its own question; this story reuses the existing login-OTP template unchanged and says so in PQ-K's told line. If DLT rejects the wording for a new sender, that is a go-live matter ([[project_dlt_only_approved_text_is_delivered]]).
- **TR21 — branded ids are lower-case** (`uuidBrand`); a UUID-case finding is false ([[project_branded_ids_lowercase]]).
- **TR22 — spec edits reach Tasks.** If a QE answer changes an AC, edit the Task that carries it in the same commit ([[feedback_spec_edits_must_propagate_to_tasks]]).

### Carried to other owners (KD)

- **KD1** — a rupee figure, "pending / earned", the day-31 case, the rate, what an ending does to earned money → **13.5** (Panel's, `-522` "does NOT cover").
- **KD2** — FR-53's push to the worker → a new row after `13-3b` (QE9); the "no longer reachable" flag → **13.6**.
- **KD3** — the officers' per-person REPORT (`-522` F3) → **13.4**; it does not authorise a worker view.
- **KD4** — the officers' "members onboarded: Not counted yet" (`-460`, until 13.8) — Part B's index now makes a count computable; OBSERVATION only, the display stays as ruled.
- **KD5** — Story **13.9** needs only `13-3a` if QE1 (B).
- **KD6** — UX-DR48's claimant-visit scheduler and 6.7's deferred ground-inspection dispatch have **no owner** (observation, not a plan).
- **KD7** — the high-contrast toggle (UX-DR68), offline visit notes (UX spec) — no owner.
- **KD8** — counsel's list (data processor; privacy-policy notice; the form's purposes; retention).
- **KD9** — the worker's full-number reveal → Row 57 (b2) / PQ3a (QE10).

### Testing standards

- vitest; live-DB suites against a FRESH container (`ci:local`); a killed `ci:local` means a rebuilt container ([[project_live_db_test_gotchas]]). The fence lives in `apps/api`'s unit suite — run it after any door or kind edit ([[project_source_fence_lives_in_api_unit_suite]]).
- Contracts tests sit outside `tsc`: a new required field breaks fixtures ([[project_contracts_tests_outside_tsc]]). A domain package can never call a contracts helper — pin by a contracts test ([[project_contracts_domain_bundle_boundary]]).
- DB clock ties: compare in SQL ([[project_db_clock_ordering_tests_tie]]); EXPLAIN proofs need enough seeded rows ([[project_explain_index_cond_single_element_trap]]).
- Mobile: vitest in node under `tests/unit`; jsdom keeps disabled focus ([[project_jsdom_disabled_button_keeps_focus]]); prove focus and announcements in the browser / on the device.
- Known livedb failures and CI flakes ([[project_known_livedb_test_failures]], [[project_ci_flakes_seen_2026_12_02]]) — re-run only the failed job and record every attempt.

### Project Structure Notes

- New: `apps/api/src/modules/field-worker-self/`, `packages/domain/src/member-attribution/` additions, `packages/domain/migrations/0231_*.sql`, `apps/mobile/app/(field-worker)/`, `apps/mobile/app/(auth)/field-worker-login.tsx`, `packages/i18n/locales/{hi,en}/field_worker_app.json`.
- NOT created: `apps/admin/src/modules/field-worker-dispatch/` (the reserved name stays unused — QE2 (A)).
- Variance: the epic calls the app "a mobile-first admin app"; it lives in the member app's binary behind a role-gated group (QE2). ARCH's `apps/admin/modules/field-worker-dispatch/` sketch is superseded by Task 0.3.

### References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 13 intro; Story 13.3 and its INHERITED blocks (13.2 C5, 13.1 C1 / C8, 13.1a C3 / C5); Stories 13.1–13.2, 13.4–13.9]
- [Source: `_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md` — FR-53, FR-81–87]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — §2.3; the surface table row "Field-worker dispatch"; offline §4.5a]
- [Source: UX specification — UX-DR48, UX-DR68, field conditions, device floor]
- [Source: `.decision-log.md` — `2026-06-21-059`, `-441`–`-443`, `-454`, `-459`, `-460`, `-464`, `-465`, `-482`, `-483`, `-494`, `-502`, `-503`, `-515`–`-518`, `-522`, `-523`]
- [Source: `_bmad-output/implementation-artifacts/deferred-work.md` — 13.1 C1 / C8, 13.1a C3 / C5, 13.1c CR34, 13.2 C5 / D2, PQ3a]
- [Source: stories `13-1a-…`, `13-2-…` (door, fence, key and scope patterns), `12-3-…` / `3-16a-…` (mobile traps)]
- [Source: `docs/launch-gate-inventory/inventory-roster.md` — Rows 48–53, 57, 63]

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List

### Change Log

- **v1.0 — 2026-12-06 — CREATED** by `bmad-create-story 13.3` on `story/13-3-field-worker-mobile-first-dispatch-app-field-worker-dispatch-scheduler` in its own worktree, cut from `origin/main` `4001696e`. Three read-only research passes plus hand re-reads (G-marks). QE1–QE14 PROPOSED (ASKs: QE1, QE2, QE4, QE5, QE6, QE9, QE10); PQ1, PQ2, PQ-K planned (not written, not sent). Row `13-3-…` backlog → ready-for-dev. No code.
