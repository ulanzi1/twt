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

STATUS: done (v1.8 — Task 0 COMPLETE 2026-12-06; records LANDED on `main` (PR #377); the Panel RULED, `2026-12-06-555`). This is the PARENT RECORD of rows `13-3a` / `13-3b` / `13-3c` and is NOT built: do NOT run
dev-story on this file. Each row gets its own create-story built from this file (the split table in QE1). Task 0.3: `2026-12-06-554` (`e89e5f5a`).
The Panel note `trustee-panel-routing-note-2026-12-06-13-3-field-worker-app.md` was SENT and RULED (`2026-12-06-555`). Tasks 1–10 below are the three rows' work, NOT this row's.

GLYPH REGISTER: ⭐ = action / emphasis · ⚠ = hazard. Negations are written in PLAIN WORDS ("No …", "Do NOT …", "is NOT …"), so a
skim cannot invert them. (`⛔` appears only inside quotations of rulings and code comments that use it, where it means NOT.)

ADDRESSING RULE: never cite file:NNN into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` — they are newest-first
files. Cite the decision id + clause, the item heading, or the row key. Line numbers into other files are perishable hints.

LETTERS: G = found facts · QE = build decisions · PQ = Panel questions · I = invariants · TR = traps · KD = carried to other owners.
Carried items from earlier stories keep THEIR labels: C1 / C3 / C8 (13.1), C5 / D2 (13.2), C3 / C5 (13.1a), C2 / C4 (13.1d), C5 (13.1f),
PQ3a (3.13a). (13.1c's CR34 — the `networkMode` finding — is CLOSED by 13.1d, `1dd9d64c`; 13.1a's CR34, the seal's AAD, is unrelated.)

NUMBERS — read 2026-12-06 across every ref (after `git fetch origin`; 302 refs) and the worktree list. Each is a FLOOR; a number
belongs to the first COMMIT on any branch (`-366` decision 6).
- Decisions: newest on every ref is `2026-12-05-553` ⇒ this story's author-commit is **>= `2026-12-06-554`** — re-grep every ref first.
- Migrations: newest is `0230_marketplace-module-archive-sweep` ⇒ this story takes **`0231`** (the `identity_type` enum value ALONE —
  TR23) and **`0232`** (the tables and the index). If QE1 = (B), `13-3a` takes these two and `13-3b` / `13-3c` take the next free numbers at
  their own create-story.
- Permission catalog: `PERMISSION_CATALOG_VERSION = 67` ⇒ new `field_worker` keys take it to **68** (QE14).
- Roster: highest row was Row 63; this story MINTED **Row 64** `field-worker-app-go-live` (Task 0.4) for the legs no existing row owns; next >= 65.
- Ledger: newest label on every ref is `2026-12-06b` ⇒ this creation is **`2026-12-06c`**; later entries >= `2026-12-06d`.
-->

# Story 13.3: Field Worker Mobile-First Dispatch App + `<FieldWorkerDispatchScheduler>` `[SURFACE]`

Status: done

## ⭐⭐ WHAT THIS STORY IS, IN ONE PARAGRAPH

Today a field worker cannot sign in anywhere. Stories 13.1–13.1h built the officers' side (a District Admin registers a worker, a
Pariwar Admin approves, the code reaches the worker by SMS or by hand) and 13.2 built the code itself; the worker has **no account,
no login, no screen, and no way for a client to ask "who am I and what may I see"**. This story builds the worker's own app. It is
three different jobs under one title: **(A)** give an `active` worker a principal and a login on their own phone, and show them their own
attribution code; **(B)** show them the people who joined with that code and how far each has got; **(C)** let them plan their visits.
Five facts shape all three. **First**, the epic's own ACs outrun the record: there is no commission to show (13.5 is unbuilt), no ruling
lets a worker see a person's name, and the epic's "dispatch scheduler" has **no PRD or UX source** — UX-DR48 `<FieldWorkerDispatchScheduler>` is
a different thing (the helpline's next-available-worker scheduler for a claimant visit — a visit by the claim's INSPECTOR, a District or
Block Admin, NOT a field worker: G25). **Second**, FR-53 asks for two things the epic
AC leaves out — a push when a person crosses a step and a "no longer reachable" flag — and both are put to BigDev (QE9) rather than built
silently. **Third**, Story 13.9 (a field worker starts a registration) needs the worker's login AND the progress view `-516` Q3 A rules
(Part B), and Story 13.4 is ordered "after `13-3`" too (`-523` item 4) — so a split (QE1) must re-point both. **Fourth**, the one place this
story could hurt someone is **what it shows a worker about another person**: the recommended build shows three yes/no steps, no name, no
phone, and the Panel is asked (PQ1) before that part goes live — building on the conservative default, with go-live gated, as 13.1a / 13.1b
did. **Fifth — the hard engineering edge:** a worker's mobile is indexed PER PARIWAR (`fieldWorkerMobileIndex(e164, pariwarId, …)`), and at
login no Pariwar is known, so "find the worker by their number" has no ready answer (QE15).

## ⭐ Names at a glance

| Thing | Name (proposed — QE) |
|---|---|
| Principal (A) | a `users` row with `identity_type = 'field_worker'` SET EXPLICITLY (the column DEFAULTs to `'admin'` — TR24; migration `0231` adds the value alone — TR23) linked by a NEW table `field_worker_logins (field_worker_id PK, user_id UNIQUE)` — NOT a column on `field_workers` (its guard makes any later column immutable by default — G6). No `admin_credentials` row, ever · QE3 |
| Grant | `role_grants (pariwar_id=<the worker's Pariwar>, user_id, role='field_worker', scope_dimension='self', scope_value=<field_worker_id>)`, written in the same transaction as the login row · QE3 |
| Login lookup | ⭐ OPEN — QE15 (ASK): the worker's `mobile_blind_index` is keyed per Pariwar, so the number cannot be found before a Pariwar is known |
| Login | OTP to the worker's registered mobile; rows in the EXISTING `member_auth_otps` with intent `'login'` (TR25) and the existing `login` SMS template; SEPARATE routes `POST /api/v1/field-worker/auth/otp/request`, `/api/v1/field-worker/auth/otp/verify`, `/api/v1/field-worker/auth/otp/select-pariwar` (QE15), `/api/v1/field-worker/auth/token/refresh`, `/api/v1/field-worker/auth/logout`; a bearer JWT signed by the member key with a NEW `typ: 'field_worker_access'` (no `aud` claim is checked anywhere — TR26); refresh tokens in a NEW `field_worker_refresh_tokens` table · QE4, QE16 |
| Guard (NEW) | `requireFieldWorkerSession`, tagged `FIELD_WORKER_SESSION_GUARD` — verifies `typ`, reads `field_workers.current_state` and `users.status` on EVERY request, opens its OWN scope transaction (`openScopeTx`; `scopeResolutionHook` is NOT used — it reads `:pariwarId` from the path and needs an admin actor) and sets `request.scopeTx`, `scopeGrants`, `actorId`, `requestContext.pariwarId`; refuses with ONE neutral line · I1, I2 |
| Self routes (NEW, `apps/api/src/modules/field-worker-self/`) | `GET /api/v1/field-worker/me` (district + code; Part B adds counts, Part C next visits), `GET /api/v1/field-worker/me/members?cursor=`, `GET /api/v1/field-worker/me/visits`, `POST /api/v1/field-worker/me/visits`, `PATCH /api/v1/field-worker/me/visits/:visitId` — the worker id and the Pariwar come from the TOKEN and the GRANT, never from a path or query parameter (I3); NO `/p/:pariwarId/` prefix |
| Keys (NEW, Panel confirm — QE14) | `field_worker.self_read`, `field_worker.self_read_members`, `field_worker.self_plan` — used at `dimension: 'self'`; `PERMISSION_CATALOG_VERSION` 67 → 68 |
| Domain | `packages/domain/src/field-worker/state.ts` — `mayUseWorkerApp(state)` and `mayPlanVisits(state)` (QE13; today both `state === 'active'`, kept SEPARATE from `acceptsNewAttributions`) |
| Members read | NEW directory `packages/domain/src/member-attribution/` — `listAttributedForCode(q, { pariwarId, code, cursor })` + `countAttributedForCode(q, { pariwarId, code })`, set-based, one query per leg; the code comes from 13.2's door, never from the registry table (TR1) |
| Visit plan | table `field_worker_visit_plans` + events `field_worker.visit_planned` / `_changed` / `_completed` / `_cancelled` on their OWN aggregate (not the worker's lifecycle stream — G14) · QE7 |
| Component | `<FieldWorkerVisitPlanner>` (the epic's reading) — UX-DR48's name `<FieldWorkerDispatchScheduler>` stays with its helpline reading · QE6 |
| Mobile | `apps/mobile/app/(field-worker)/field-worker/…` (a role-gated route group WITH a path segment, so `/field-worker` never collides with `/` — TR9) · QE2; a SEPARATE login entry `(auth)/field-worker-login` + `(auth)/field-worker-otp`, linked from the member login · QE4; a separate `workerSession` beside the member `session` (TR27) |
| Copy | `packages/i18n/locales/{hi,en}/field_worker_app.json` (NEW namespace — registered in `packages/i18n/src/catalog.ts`; added to the microcopy gate's `copy_globs`, and the new screens to `code_globs` — TR14). NOT the existing `field_worker` namespace (server SMS / email text) |
| Roster | **Row 64** `field-worker-app-go-live` (MINTED at Task 0.4: (a) PQ1, (b) counsel on the worker as a data processor + a members' notice, (c) the form's purposes + visit-plan retention, (d) each row landed); dated lines under Rows 30 / 32, 48 (i), 53 (a) |
| Decisions built on | ADR-0009 (scope check — §0 edge 2), `-059` B(3), `-442` QE3 / QE11 / QE22, `-459` Q3 + "does NOT cover", `-465` Q3, `-494` DL13 / DL14, `-502` Q3 + consequence 1, `-503`, `-515` Q4, `-516` Q3 + consequences 1–3, `-518`, `-522` F1 / F3, `-523` item 4, the 2026-11-25 told note §1 · this story's author-commit **>= `-554`** |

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
worker's app shows them three things about you, and nothing else: whether your identity has been checked, whether you have paid the
joining fee (or that it is optional and not paid), and whether your first contribution has been made. The app does not show them your
name, your phone number, your ID, your documents, your nominee or your health answers — but a worker who remembers helping you may know
which row is yours."* This is the recommended build default (PQ1 (A)), and it is exactly the three things `-516` Q3 A rules — the JOIN
DATE is NOT shown under (A), because Q3 A says *"only"* and its consequence 3 says *"⛔ widening"*; showing it is PQ1 (A′).
It is NOT yet ruled for people who joined by typing a code at signup: `-516` Q3 A rules it for a registration the worker STARTED, and its
consequence 3 (the author's words) calls it *"already what FR-53 specifies"*, but `-494` DL13 put *"showing the worker anything"* out of
scope for signup, and signup tells the person nothing about the worker (G17). So Part B builds on the default and its go-live waits on
the Panel (PQ1; Row 64 (a)).

> ⭐ **2026-12-06 — the Panel RULED this disclosure, `2026-12-06-555`** (Trustee-ratified, DR + KB — Q1: *"B + the date person joined for 4 calendar
> months, after 4 months old data will show A′"*). The member's sentence is now: *"When you join with a field worker's code, that worker's app
> shows them your name, the date you joined, and whether your identity has been checked, your joining fee paid and your first contribution
> made — your name only for the first four months after you joined; after that, the date and the three steps only. It never shows your
> phone number, your ID, your documents, your nominee or your health answers."* The sentence above is kept as the question as put.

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
  taken; C stays open to a later note when the worker's app (Story 13.3) is built."* — and its "does NOT cover": *"The worker's own view of a
  request and its answer (Q3 C) — Story 13.3's, a later note."* ⇒ whether the app tells a worker their own state, a move request's answer or
  an appeal's outcome is PQ2, and the build default is that it does NOT (deferred-work 13.1d C2, 13.1f C5).
- **`-465` Q3 (a)** (Trustee-ratified, 13.1f) [H]: *"the officer who recorded the appeal tells them its outcome; after a mistake is undone, the
  officer who undid it. The screen reminds them: "Tell the worker.""* — unchanged by this story. (Its options were B, nothing required, and
  C, a text; it did NOT leave an app view open — only `-459` did.)
- **`-494` DL13** (author-commit, 3.15) [H]: *"out of scope: usernames / eHRMS as codes (13.8); a field-worker draft's code (13.9 — must use this
  route's writer); showing the worker anything; commission (13.5); the silence warning; FR-86 throttling; changing a recorded code; …"*.
- **`-494` DL14** (author-commit, 3.15) [H]: *"[`-459`] Q2 A's count of members a worker brought in is ⛔ built here; it MOVES to Story 13.5 with
  Story 13.2's D2 (`EXPLAIN` / index on a read by code)."* ⇒ this story's index on `member_attribution` takes 13.2 D2 EARLIER than DL14 placed
  it; the author-commit names DL14 and amends it BY NAME (the officers' count stays 13.5's — KD4).
- **`-502` Q3** (Trustee-ratified, 3.13) [H]: staff see the member's full number *"for this purpose"* — option B, widened to *"the member's
  field worker, the verifiers, the helpline operators and the Block Admins"*; its consequence 1: *"`field_worker` has ⛔ console login until
  Story 13.3"*. Row 57's `-503` dated line then made (b2) MET without field workers (*"the reveal for field workers (⛔ login until Story
  13.3) … is DEFERRED to `deferred-work.md`, ⛔ a go-live blocker"*) (⛔ = NOT: the deferral is NOT a go-live blocker) — so Row 57 (b2) does NOT
  wait on this story; PQ3a stays open.
  **Not built here** (QE10): it needs a stronger sign-in than QE4's and Part B's "which people are that worker's".
- **The told note `trustee-panel-told-2026-11-25-3-13-identity-check-as-built.md` §1** [H]: *"**Field workers** will get it when they can log in
  to the system, which is a later piece of work."* ⇒ once this story gives workers a login WITHOUT the reveal, that sentence is no longer
  accurate; the 13.3 Panel note carries a correcting told line (PQ-K).
- **`-515` Q4** (Trustee-ratified) [H, from the entry's title]: *"A FIELD WORKER IS PAID BY THE SYSTEM ONLY IF THE MEMBER PAID THE JOINING FEE
  WITHIN 30 DAYS OF JOINING"*. `-515` R1 (the day of Submit; day 30 counts) was the author's reading, *"⛔ NOT RATIFIED"* — it is ratified by
  **`-522` F1 A** (its bold heading + its quote, joined): *"From the day the person pressed Submit … A fee paid on the 30th day after that still counts"*, cost accepted: *"A member who
  pays on day 31 earns the worker nothing"*. **13.5's rule, not shown here** — but it is why a fee paid while the fee is optional still matters
  to the worker (G13).
- **`-516` Q3 A** (Trustee-ratified) [H]: *"**The person sees the worker's name** (*"Started for you by …"*); **once submitted, the worker sees
  only how far the person has got** (identity checked, fee paid, first contribution) — never the documents or answers again"*; consequence 1:
  Row 13-9 *"still needs row `13-3` first (field workers have ⛔ login or app)"* — and 13-9 builds Q3 A, which IS Part B's view, so 13-9 needs
  Part B too; consequence 2: *"a draft carries ⛔ health answer, and a worker's app shows ⛔ health question"* (I6); consequence 3: *"Q3 A's "how
  far the person has got" … is already what FR-53 specifies a worker sees; ⛔ widening."*
- **`-523` item 4** (author-commit) [H]: *"`13-4` and `13-9` after `13-3` (the field workers' own login and app)"* — a split (QE1 (B)) amends it
  BY NAME.
- **`-518`** (Trustee-ratified, 13.1b) [H]: *"Any other text to a field worker — e.g. Story 13.5's notice … : its own question."* — see QE4's
  OTP text, §0 edge 3 and TR20.
- **PRD §4.10** (the SMS channel) [H]: SMS is preserved as the *"**Canonical OTP channel** via DLT-transactional (PE/OE) headers"* — the reason a
  login OTP to a worker is a channel already decided, unlike the code text `-518` ruled on.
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
  field-worker dispatch, Auditor role, trustees). No opt-in tier — admin access requires both factors."* — this story supersedes its
  "Vikram-class" clause BY NAME (QE4). **ADR-0009** ("Admin authentication", **ratified** at `-059`) [H] commits email + Argon2id + a passkey for
  the ADMIN surface (cookie session, `admin_credentials`, the admin web) and names NO field worker (grep: `field worker`, `field_worker`, `Vikram` — 0 hits); whether a
  worker login is "admin access" is §0 edge 2. **ARCH surface table** [H]:
  *"Field-worker dispatch | Scope deferred | Surface placement (within `apps/mobile/` with role gating, or separate workspace) committed when
  field-worker network operations begin"* — this story commits it (QE2, Task 0.3).

### §0 — whose decision is each edge (`trustee-panel-routing-note-TEMPLATE.md` §0)

| # | Edge | Whose | Why |
|---|---|---|---|
| 1 | Where the app lives (QE2) | author | an implementation placement; ARCH leaves it to this story |
| 2 | The login factor (QE4) — supersedes ARCH §2.3's "Vikram-class" clause | author (BigDev), recorded BY NAME — the STOP below did NOT fire (Task 0.2: *"No — not admin access (Recommended)"*) | ARCH is the author's document. ADR-0009 IS ratified, but its scope is the admin surface (cookie session, `admin_credentials`, admin web) and it names no field worker; the worker login creates NO admin session and NO `admin_credentials` row (TR3). ⭐ STOP: if BigDev reads the worker app as "admin access" under ADR-0009 (FR-53 calls it *"a mobile-first admin app"*), superseding it is the PANEL's — add a question to the 13.3 note and do not build Task 2 until it rules. Cost named in QE4; the sensitive reveal (QE10) is held back BECAUSE of it |
| 3 | An OTP text to a worker (QE4) | author, with a told line in PQ-K | SMS is the PRD's *"Canonical OTP channel"* (§4.10) — a channel already decided, unlike the code text `-518` ruled on; the text is the login template 15 (*"##otp## is your TWT login code. Valid 5 min. Do not share."* — names no member, no person, no obligation), **typed but NOT yet registered with DLT** (`dlt-template-requests-6-19.md`: NOT STARTED; Row 30). If the template's words change to name a member, this edge becomes `-518`'s *"its own question"* |
| 4 | Minting `field_worker.*` keys (QE14) | ⭐ the PANEL (`-059` B(3)) — build on a default, go-live waits | ratification is reserved to the Panel by name |
| 5 | What a worker sees about each person who joined with their code (PQ1), incl. the fee-step wording | ⭐ the PANEL | what the Trust DISCLOSES about a person, and to whom; (A) is exactly `-516` Q3 A's three steps; showing the join date (A′) WIDENS it |
| 6 | Whether the app tells a worker their own state / reason / a move request's answer / an appeal outcome / the link to their earlier record (PQ2) | ⭐ the PANEL | "who is told of a decision about a worker" is the Panel's (`-465` §0); `-459` Q3 left *"the worker's own app"* to a later note, and its "does NOT cover" names *"The worker's own view of a request and its answer (Q3 C) — Story 13.3's"*; deferred-work 13.1d C2, 13.1f C5 |
| 7 | A rupee figure or "pending / earned" shown to a worker | ⭐ the PANEL — **NOT built here** | what the Trust OWES someone; no source exists (G16); 13.5 owns it (KD1) |
| 8 | The dispatch-gating predicate (QE13) | author | `-442` QE11 / 13.1 C8 hand it to this story; it gates a worker's tool, no member benefit |
| 9 | What a visit plan holds (QE7) | author — **by design, while no one else reads it** | closed fields only, no third-party name, no free text, no GPS ⇒ no disclosure about a person. NO officer or analytics READER is built here; any later read of a worker's plans by someone else is a disclosure about the WORKER and is the Panel's (`-459` Q2, `-517` treat officers' reads of a worker that way). If BigDev adds a free-text place (QE7 (B)), this edge becomes the Panel's (PQ5) |
| 10 | Which scheduler the epic means (QE6) | ⭐ BigDev (ASK) | the epic AC and UX-DR48 name two different things |
| 11 | Push to the worker; the "no longer reachable" flag (QE9) | ⭐ BigDev (ASK); the flag's EFFECT on credit would be the Panel's | in FR-53, absent from the epic AC; the flag's "disable attribution" arm is punitive and `13.6` is "assistive-not-auto-punitive" |
| 12 | The worker's full-number reveal (QE10) | the Panel's, already ruled (`-502` Q3) — **deferral is the author's** | not built here; Row 57 (b2) does not wait on it (`-503`); deferred-work PQ3a stays open; the Panel is TOLD (PQ-K told line 2) |
| 13 | How the worker's number finds their registration (QE15); one session per phone (QE16) | author (BigDev ASKs) | implementation shape; no person is told anything new, no benefit moves |
| 14 | Retention of visit plans; the worker as a data processor; privacy-policy notice; whether the recruitment form's purposes reach app login, activity audit and visit plans | COUNSEL (KD8) | the recruitment form covers name + mobile only; unasked |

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
  DISJOINT blind-index class (`field_worker_mobile`, "⛔ the member login space" — `field_workers.ts`) that is ALSO keyed per Pariwar
  (`fieldWorkerMobileIndex(e164, pariwarId, …)` — QE15), so on the member login a worker's number is UNKNOWN and falls into `signup_continuation` —
  and `app/(auth)/otp.tsx` then calls `memberAuth.signupCreate(…)` AT ONCE: **a worker who uses the member login starts a member signup** [H]. Only two
  guards exist (`ADMIN_SESSION_GUARD`, `MEMBER_SESSION_GUARD`); `login-wall.spec.ts` fails any route not on `PUBLIC_ALLOWLIST` that carries none of
  the guard symbols. The member JWT (`registerMemberJwt`, one ES256 key) has NO `aud`; every verify site checks only `typ` [H: the member guard checks
  `typ !== MEMBER_ACCESS_TYP`]. Member tokens: access `memberAccessTtlMs` = 15 min, rotating refresh in `member_refresh_tokens` via
  `/api/v1/member/auth/token/refresh`, which mints a MEMBER token.
- **G5** [P] `GET /api/v1/auth/session` returns `{ userId, nationalGrants }` only (13.1a C5). `GET /p/:pariwarId/whoami` (`multi-tenant/index.ts`,
  hidden from OpenAPI) returns `{ pariwarId, actorId, grants[…] }` — but it starts with `requireAdminSession`, so it is NOT usable by a worker; the
  worker's `/api/v1/field-worker/me` is its own "who am I".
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
  dimension, `active` only, audited `field_worker.code_read`. Its signature is `readAttributionCodeForRequest(request, scopeTx, { fieldWorkerId })` and its
  doc-comment already names *"Story 13.3's "my code""* [H] — the worker route CALLS IT, no new wrapper. The door's exports are PINNED (eleven) by a test and a
  repo-wide reach fence (`apps/api/tests/unit/attribution-code-reach-fence.test.ts`) fails CI on any file outside the module that names the registry table or
  `resolveAttribution`; its gate (iv) pins `PARIWAR_WRITERS` to exactly the scope-resolution middleware and the member-session guard [H]; **a response /
  DTO field is NOT named `attributionCode` (the fence fires on the name) — use `code`.**
- **G9** [H] `users` has NO email column: the admin email (`email_ciphertext` NOT NULL, `email_blind_index`) and `password_hash` live in `admin_credentials`
  (migration 0005). Every NOT NULL column of `users` has a default — `identity_type DEFAULT 'admin'`, `status DEFAULT 'active'` — and `display_name`,
  `contact_phone`, `contact_whatsapp`, `created_by` are nullable; the only CHECKs are the two E.164 checks; RLS is open (`USING(true)`). A worker row
  therefore needs no column change — but an insert that OMITS `identity_type` silently creates an `admin`-typed row (TR24).
- **G10** [H] `member_attribution` (`schema/member_attribution.ts`): `attribution_id`, `member_id` (FK → `members`, RTBF cascade; `UNIQUE (member_id)`), `pariwar_id`,
  `attribution_source` (**the typed 6-digit CODE, NOT a worker id; no FK — the registry it would reference was built later**), `captured_at`; one row per
  member; its indexes are `(pariwar_id, member_id)` and the UNIQUE on `member_id`, so **nothing serves a read by `attribution_source`**; `attribution_source`
  is `text NOT NULL` with no CHECK (13.8's usernames / eHRMS values fit). The capture is BUILT and reachable (`POST /api/v1/member/signup/assisted-code`, Story 3.15; mobile `(signup)/assisted.tsx`). **No read maps a
  worker to their people** (grep of attributed-members names found nothing; 13.1d C4: the officer count "cannot be computed"). The mapping is
  `attribution_source = <the worker's code>` within `pariwar_id`. 13.2's registry is append-only and a code is never reassigned, so a code resolves to
  one worker for ever. `captured_at >= allocated_at` holds because the CAPTURE route enforces it (`member-attribution/handlers.ts` resolves the code as of the
  capture; `resolve.ts` requires `allocated_at <= captured_at`, else a 422 rollback) — NOT because of the allocator, whose skip of already-typed codes takes no
  lock and can race. So `attribution_source = <code>` within `pariwar_id` is the worker's people, and only theirs (13.2 D2: **no index serves a read by code** —
  migration `0232` adds one; `-494` DL14 had placed it with 13.5).
- **G11** [P] "Attributed" is NOT "credited": the table stores only the typed code; credit is classified at 13.5 (3.15 DL11). A held credit (`-465` Q1 B)
  is a 13.5 / 13.8 matter. This story's copy says "joined with your code", never "credited" or "earned".
- **G12** [P] Qualification legs — none has a worker-scoped or set-based read:
  (a) identity checked: `member_kyc_profiles.verification_strength` + `trustee_verified`; THE definition is `isKycIdentityVerified`
  (`kyc/identity-verified.ts`, a PURE function over those two plaintext columns; one non-test call site, `member/identity-validation.ts`, none per worker).
  (b) fee: `joining_fee_required` defaults OFF (`registry.ts`) and is resolved PER PARIWAR AT AN INSTANT (`readJoiningFeeRequired(deps, pariwarId, now)`, an
  AUDITED flag resolution) — the fee is optional (`-515` Q1 B); the fee leg is `vyawastha_shulk_receipts` (`paid_at`, `utr`, `amount_inr` — a worker read NEVER
  returns the UTR or the amount); the Submit day is the first joining event (`member.joining_submitted` or `member.vyawastha_shulk_paid`). (c) first contribution:
  `member_contribution_ledger` (trigger, migration 0093; a reversal sets `reversed_at`) and `contribution.confirmed` appended by
  `apps/jobs/src/matcher/matcher-worker.ts`; `readContributionFactInputs` (`facts.ts`) takes no worker filter and has no route caller. All three tables have
  tenant-only RLS and `(pariwar_id, member_id)` indexes, so a set-based `= ANY($ids)` read is cheap and a worker principal trips no policy. "Qualified" (all
  three, fee within 30 days of Submit) is 13.5's verdict (`-522` F1/F2) — this story shows the three legs, never the verdict.
- **G13** [P] The fee leg has THREE honest states, not two: paid · not paid · **not paid, and optional** (the fee was optional at the person's Submit). A
  boolean would call every worker's people "unpaid" while the fee is optional; a "not needed" label would be false, because a fee paid within 30 days of
  Submit still decides whether the worker is paid (`-515` Q4, `-522` F1 A) and paying stays possible (`-515` Q1 B). The words are PQ1's.

**The surface, the client and the rest.**
- **G14** [P] No visit / outreach / dispatch-plan table, job or domain code exists (grep `dispatch|visit|outreach` over `packages/` and `apps/`): "dispatch" in
  `packages/channels` is notification dispatch; `claim_ground_inspections` is claims-side and keyed to `inspector_actor_id`; `marketplace_partner_form_visits` is
  12.5's. `FieldWorkerDispatch` is not a symbol anywhere. A visit event must NOT go on the worker's lifecycle stream: `getFieldWorkerStateAt` and the officers'
  log read it (INFERENCE).
- **G15** [H, P] **UX-DR48 is a different scheduler.** `epics.md` UX-DR48 "Admin dispatch" and the UX spec (§10, `<FieldWorkerDispatchScheduler>`) describe a *"District-aware
  next-available-worker scheduler"* for a claimant visit, variants *"Helpline-triggered (default) · admin re-schedule"*, surfaces `<HelplineConsoleShell>` + an admin
  dispatch interface. PRD FR-53 does NOT mention a scheduler; the PRD persona (§2.4) gives Vikram *"a target list of teacher meet-ups, school visits, and union halls in
  his block"*. The epic's "plan visits (dates, locations, expected outreach); records dispatch activity" has no PRD, UX or decision-log source (grep: 0 hits for
  "dispatch activity", "expected outreach", "plan visits"). The UX spec's journey appendix does list `<FieldWorkerDispatchScheduler>` under UJ-5 *"Vikram recruits
  Sushil and gets paid (field-worker)"*, *"resolved via explicit deferral"* — a name, not a design. 6.7's deferred ground-inspection DISPATCH (scheduling an
  inspector; "to Epic 12") was never built and has no owner (KD6) — it concerns inspectors, NOT field workers (G25).
- **G16** [H, P] **There is no commission.** Case-insensitive grep for `commission` over `packages/`, `apps/`, `scripts/` (non-test) finds no table, ledger, read or
  route — only unrelated text (a bank-charge regex, two comments that FORBID commission data in a partner lead and a module DTO, the word "commissioned") [H]. There is
  no payee account, PAN or TDS home (13.1 C3) and the rate is a PRD assumption (OQ-5) [P]. Honest today: COUNTS of people per step.
  A rupee figure, "pending" money or "earned" money would be invented.
- **G17** [P] Signup (3.15) tells the person only that the code *"does not change your membership"* — nothing about the worker seeing their progress (`-494` DL13). The
  only ratified worker sight of a person is `-516` Q3 A, for a registration the worker STARTED (13.9).
- **G18** [P, H where marked] `apps/mobile`: 20 route groups, none role-gated, each registered in the root `_layout` as a `Stack.Screen`; groups drop out of URLs
  (11 group indexes already collapse to `/`; `tests/unit/app-link-route-map.test.ts` requires each app link to resolve to exactly one route). The root
  `app/_layout.tsx` is the ONLY guard: it routes only on "session or none", hard-codes `router.replace('/(tabs)')` (so do `(auth)/otp.tsx` and `+not-found.tsx`),
  skips its redirect only on `(auth)/otp`, and `unstable_settings.initialRouteName` is `'(tabs)'` (on a cold start the member home mounts first). The principal is a
  SecureStore JWT in `lib/session.ts`: `StoredSession` holds memberId + pariwarId, no role, and **`loadSession()` returns `null` when `memberId` or `pariwarId` is
  missing** [H] — a worker session stored there is dropped on every cold start; `getAccessToken()` refreshes by a raw `fetch` to the MEMBER refresh route and any
  4xx clears the session [H]; `signIn` takes a `MemberFullSession`; 51 non-test files call `useSession()` (~80 reads of `memberId` / `pariwarId`). All mobile APIs
  go through `createMemberAuthClient`. i18n is `@twt/i18n/react` `useT()`; a namespace is registered in `packages/i18n/src/catalog.ts` (the `en` map, the `hi` map,
  `KNOWN_NAMESPACES`; `tests/catalog-registration.test.ts` fails a missing one); the `field_worker` namespace holds only server text (`sms.code`, DLT templates 25 /
  26, the move-notice emails). `app-language.ts` keeps the language on the phone (MMKV, survives sign-out); its server sync and its `AppState` listener are keyed on
  memberId; `chooseLanguage(locale, null)` saves on the phone only. Push is never registered (`lib/push-notifications.ts` has no app caller). The mobile app has NO
  passkey library, NO date picker (dates are typed `DD-MM-YYYY`; `parseDisplayDate` in `lib/peer-request.ts` **REJECTS any date after today** [H] — `iso > todayIst`),
  NO clipboard module (`expo-clipboard` is absent; `expo-sharing` is for files), NO NetInfo / `onlineManager` (grep: comments only), NO replay queue, NO global 401
  handler (`ApiError.isUnauthorized` is handled per screen).
- **G19** [P] Offline reality: `Provider.tsx` is a `PersistQueryClientProvider` on **plaintext** MMKV (key `twt-p0-5-cache`, no `buster`), 7-day `maxAge`,
  `staleTime` 1 h, `retry: 1`, `refetchOnReconnect: false`; its dehydrate rule saves a query only when `status === 'success' && gcTime !== 0`. Sign-out clears no
  query by default, but `session-context.tsx` calls ~12 per-feature `clear*Cache` functions at FOUR places (`signIn`, `signOut`, the terminated handler, the
  refresh-rejected handler). Drafts live in MMKV (`claim-draft.ts`, `memorial-draft.ts`); the offline shepherd cache is `lib/filed-claim.ts`;
  `lib/idempotency-key.ts` only CREATES a key (`newIdempotencyKey()`) — keeping it until a 2xx is the caller's job; `with-timeout.ts` (`withTimeout(p, ms)`,
  `CALL_TIMEOUT_MS = 15_000`) ABANDONS rather than aborts, and `CallTimeoutError` means unknown outcome; `lib/invite-share.ts` calls `Share.share({ message })` behind a
  30 s double-tap guard. FR-53's *"offline-capable for view; writes require network"* needs only a read snapshot (QE8).
- **G20** [P] `apps/admin` (React 19 + Vite + Tailwind): chrome is English-only by design (`helpline-claims/i18n-en.ts`), no persister, ~13 responsive-prefixed
  classes, no 360 px test, cookie + passkey auth. The existing worker screens are `apps/admin/src/modules/field-workers/` (register, approvals, find, move
  requests, appeals, `CodeReveal.tsx` — 60 s, no clipboard control on purpose); its `index.ts` reserves the name `field-worker-dispatch/` for this story ([H]: the
  directory does not exist).
- **G21** [P] Device class and language: FR-53 *"mid-range Android (Snapdragon 4-series; 3 GB RAM)"*; the UX spec's entry-level floor is 2 GB / Android 11, 360 px,
  no Play Services assumed; touch targets 44 / comfortable / 56 pt, field surfaces default to comfortable — but *comfortable* is given NO value (*"Specific pixel
  values per category live in §8 spacing tokens and are validated during prototype"*; §8 gives only 44 pt minimum and 56 pt row height; the app has
  `MIN_TOUCH_TARGET = 44` and no comfortable token); Story 0.10 is a low-vision research protocol and sets NO
  device spec; Story 2.1 (`packages/i18n/README.md`): Hindi is the default, operational numbers use LATIN digits (`formatCurrency(amount,'en')` even in a Hindi UI).
  No high-contrast or large-touch setting exists (grep `highContrast|largeTouch`: none) although the UX spec and UX-DR68 want a toggle (KD7).
- **G22** [P] The microcopy gate's `microcopy.yaml` `code_globs` list only NAMED mobile files and `copy_globs` does not include `field_worker.json`. The gate fails
  the words "receipt", "report", "invoice", "passbook" in copy, test ids AND comments (so the fee step never says "receipt"), and the member-only terms (user,
  customer, donor) bite in `copy_globs`.
- **G23** [P, H] Five routes carry session + scope but NO permission key: `/districts`, `/notices`, `/notices/seen` (each with a "DELIBERATE: NO permission key"
  comment), `GET /p/:pariwarId/admin/trustee-lite` and `/whoami`. **Every one starts with `requireAdminSession`** (a cookie session with `session.userId`, which only
  admin login sets, and admin login needs an `admin_credentials` row) — so a worker bearer token gets 401 there WHATEVER grant it holds. The `/districts` comment
  (*"RE-EXAMINE when … Story 13.3 gives the field-worker role a Pariwar grant"*) is answered by the admin-session floor ALONE: the worker DOES hold a
  `role_grants` row in their Pariwar (dimension `self`), so if any of these routes ever drops `requireAdminSession`, the worker passes it — Task 2.3's 401
  assertions are the guard (TR3, TR4).
- **G24** [H] Counters: newest migration `0230`, newest decision `2026-12-05-553` (all 302 refs), `PERMISSION_CATALOG_VERSION = 67`, highest roster row 63.
- **G25** [H — BigDev, 2026-12-06, verbatim: *"they are different people"*] **The field workers who bring in members and the people who visit a family for claim verification are DIFFERENT
  people.** Claim visits are BUILT and are officers' work: `claim.conduct_ground_inspection` is held by `district_admin` and `block_admin`
  (`packages/domain/src/rbac/roles.ts`; Stories 6.7 and 6.17, `2026-08-13-104`); `field_worker` holds no key. ⇒ 13.1's G17 / C8 premise
  (*"a field worker's second job"*, visiting claimants) is WITHDRAWN. The UX spec's fallback line *"Field worker will visit you"* and
  UX-DR48's *"next-available-worker"* scheduler name a claim VISITOR — an inspector — NOT the recruiter; the ground-inspection loop-node
  doc (`docs/fallback-handler-ledger/loop-nodes/ground-inspection.md`, author-committed 2026-05-30) assumed the recruiter and carries a
  dated correction. Nothing in Epic 13 dispatches an inspection.

## ⚖️ Build decisions QE1–QE16 — ANSWERED by BigDev at Task 0.2 (2026-12-06); recorded in the author-commit `2026-12-06-554` (Task 0.3)

**BigDev's answers, verbatim** (question-dialog selections, in session, 2026-12-06; every one is the recommended option):

| # | Question as put | Answer (verbatim) | ⇒ |
|---|---|---|---|
| QE1 | one story or a split into 13-3a / 13-3b / 13-3c | *"Split into 3 (Recommended)"* | (B) — this file STOPS after Task 0.4 and is the parent record |
| QE2 | where the worker's app lives | *"Member mobile app (Recommended)"* | (A) — the `(field-worker)` route group in `apps/mobile` |
| QE4 | the sign-in factor | *"OTP to their mobile (Recommended)"* | (A) — supersedes ARCH §2.3's "Vikram-class" clause BY NAME |
| §0 edge 2 | is a field worker's login "admin access" under ADR-0009 | *"No — not admin access (Recommended)"* | the STOP does NOT fire; the factor stays the author's; NO ADR-0009 question goes to the Panel |
| QE15 | how the login finds the worker's registration | *"Separate login index (Recommended)"* | (A) — `field_worker_login_index`, written at approval + a one-off backfill |
| QE16 | session life; one session per phone | *"One session per phone (Recommended)"* | (A) |
| QE5 | what the "commission summary" shows | *"Counts only (Recommended)"* | (A) |
| QE6 | which scheduler the epic means | *"Worker's own visit plan (Recommended)"* | (A) — `<FieldWorkerVisitPlanner>` |
| QE9 | FR-53's push and "no longer reachable" flag | *"Carry both by name (Recommended)"* | (A) — push to a new row after 13-3b; the flag to 13.6 |
| QE10 | the worker's full-number reveal | *"Not here (Recommended)"* | (A) |
| QE3, QE7, QE8, QE11–QE14 | accept as a set | *"Accept all as proposed (Recommended)"* | QE3, QE7 (A), QE8 (A), QE11 (A), QE12, QE13, QE14 as written |

Every conditional below that reads "if QE1 (B)" now APPLIES; every one that reads "if §0 edge 2's STOP fires" or "if QE7 (B)" does NOT (no ADR-0009 question, no PQ5). The
options text below is kept as the record of what was put.

⭐ **QE1 — ASK: one story or a split?** (A) one story, three parts built in order. (B) **split — recommended** — mint `13-3a` (Part A: the principal, the
login, the own-code screen, the app shell), `13-3b` (Part B: the people who joined, counts), `13-3c` (Part C: the visit plan), each with its own create-story,
exactly as 13.1 became 13.1a–h. *Why (B):* the three parts have different gates (A: the key confirm and QE15; B: PQ1; C: QE6's answer), A is the heavy security
work, and an 800-line story with three go-live gates is the shape that cost 13.1 a split anyway. *Cost:* two more rows and a careful `epics.md` note; the epic's
"demoable" 13.3 becomes three landings; 13.9 waits for BOTH 13-3a and 13-3b (it builds `-516` Q3 A, which is Part B's view — consequence 1), and 13-4 waits for
13-3a (`-523` item 4 and the 13-4 row say *"after `13-3`"*). *If (A):* Task groups A–C below are the order; nothing else changes.
**The split, if (B):**

| Row | ACs | Tasks | `GET /api/v1/field-worker/me` returns |
|---|---|---|---|
| `13-3a` | 1–6, 6a, 12, 13 (code only), 14 (its own lines), 15 | 1.1 (`0231` + `field_worker_logins` + `field_worker_refresh_tokens` in `0232`; QE15's index table, its backfill and the approve-route HMAC if (A)), 1.2 (`mayUseWorkerApp`), 2, 3.1 (ALL THREE keys, ONE catalog bump to 68), 3.2 (`/me` only), 3.3 (I3, I7), 4, 5.1 (no counts), 5.2, 8, 9 (sign-in → code → Share → offline → sign-out → suspended) | `{ district, code }` |
| `13-3b` | 7–10, 12, 13, 14 (its own lines) | the `member_attribution` index, 1.3, `/me/members`, counts added to `/me`, 6 | `+ counts` |
| `13-3c` | 11, 12, 13, 14 (its own lines) | the visit table, `mayPlanVisits`, 1.4, `/me/visits`, 7 | `+ nextVisits` |

> ⭐ **2026-12-07 — pointer (13-3a):** in the `13-3a` row above, "the approve-route HMAC if (A)" is superseded by `-557` (the index is written at REGISTRATION) and the sign-in routes by `-558` (one login).

Each widening of `/me` is a deliberate edit of its `.strict()` schema and its contracts test. ⭐ If (B): this file STOPS after Task 0.4 and stays as the parent record;
each row gets its own create-story built from it; 13-9 is re-pointed to `13-3a` + `13-3b` and 13-4 to `13-3a`, amending `-516` consequence 1 and `-523` item 4 BY NAME
in the author-commit (both are the author's words, not ratified).

⭐ **QE2 — ASK: where does the worker's app live?** (A) **a role-gated route group `(field-worker)` in `apps/mobile` — recommended** (ARCH's own first option). (B)
`apps/admin` responsive. (C) a new `apps/field` Expo workspace. *(A) for:* the right device class and Hindi (`useT()`), the persisted read cache, MMKV drafts,
idempotency keys, the OS share sheet, push, and the camera 13.9 will need all exist; one APK. *(A) cost:* the member app ships a worker login to every member's
phone (a bundle-size cost — the friction budget's mobile ceiling is 2.5 MiB with a null baseline, a no-op until a manifest exists), the persisted cache and the
root guard are SHARED and must be scoped (TR5, TR6, TR27), a worker who is also a member holds one session at a time (QE16), and the PRD's *"separate from member
app"* is read as a separate SURFACE and sign-in, not a separate binary.
*(B) against:* English-only chrome (the Hindi-first AC fails), no persister, thin responsive layout, no 360 px test, passkey on an entry-level Android with no
assumed Play Services unproven. *(C) for:* the literal PRD reading, a clean guard and cache. *(C) cost:* a second build / release / CI / store pipeline for a solo
builder (AR-67) and a forced extraction of the shared auth / i18n / session code — "no premature package": the second consumer is exactly this. Committing (A)
amends the ARCH surface row (Task 0.3).

**QE3 — the principal (A).** (A) **a `users` row of a new `identity_type` `'field_worker'` + `field_worker_logins` link table + a `role_grants` self grant —
recommended**. (B) no `users` row: a new guard builds a synthetic principal from `field_workers`. *(A) for:* it reuses the RBAC engine (`role_grants`, the
permission hook at `dimension: 'self'`) and gives one stable `actor_id` per login for the audit chain and `events_log` (`actor_id` is a NULLABLE plain uuid in both, no
FK, no actor-type enum — nothing to migrate there). It does NOT reuse `scopeResolutionHook` or `/whoami` (admin-only — TR3). *(A) cost:* migration `0231` adds the enum
value alone (TR23); `users` has NO email column (the admin email is in `admin_credentials`) and every NOT NULL column has a default, so nothing else on `users` moves;
`-442` QE3's "no `users` row" is superseded BY NAME for the LOGIN only (the `field_workers` record itself stays standalone). *(B) against:* a second authorisation path
that bypasses the grants and the permission catalog the Panel confirms (QE14). *Creation moment:* **lazily, at the worker's first successful OTP verify**, in one
transaction (the `users` row, the link row, the self grant) — NOT inside 13.1a's approval transaction, which has landed and carries the SMS outbox row. A worker who
never signs in never gets a `users` row. Two concurrent first verifies: insert the link with `ON CONFLICT (field_worker_id) DO NOTHING` and re-read inside a SAVEPOINT
(TR28). **A worker taken back** (13.1f) is a NEW `field_worker_id` with a new code, so a new login link, `users` row and grant; the old registration's rows are not
shown to the new one, and the old link is left in place (its worker can no longer sign in — not `active`). **The 8-year removal** (row `13-1e`, backlog) scrubs a
worker's PII; this story adds a `users` row, a link row, refresh tokens and visit plans that it must also reach — carried to 13.1e by name (KD10), and the link
table's FKs are `ON DELETE CASCADE` from both `field_workers` and `users` so a later delete cannot strand a login.

> ⭐ **2026-12-07 — pointer (13-3a):** QE4 (A)'s "separate routes and a separate login screen" and QE16 (A)'s "asks first" while a member is signed in are SUPERSEDED by [`2026-12-07-558`](../../.decision-log.md#decision-2026-12-07-558) — ONE login: the member login and code; the server decides at verify (a role choice for someone who is both). `13-3a` v1.2 builds that, not this text.

⭐ **QE4 — ASK: the sign-in factor.** (A) **OTP to the worker's registered mobile, a bearer JWT with `typ: 'field_worker_access'`, on separate routes and a separate login
screen — recommended.** (B) email + password + passkey, as ARCH §2.3 says. (C) OTP + a worker-chosen PIN. *(A) cost, stated plainly:* ONE factor (the SIM); a SIM-swap on a
worker's phone exposes that worker's code, counts, the people rows and visit plans. **And it reaches beyond 13.3:** Story 13.9 will carry OTHER people's PAN, masked Aadhaar and
selfie over this same one-factor session, so 13.9's create-story must re-open the factor (KD5). *Why it is acceptable here:* the recommended Part B shows NO name or phone (PQ1
default), no Tier-1 field is decrypted on any worker route (I7), every session and read is audited (I8), suspension bites on the NEXT request (I2), and the one sensitive
reveal — the full number (`-502` Q3) — is NOT built here (QE10). *(B) against:* `field_workers` has no email; the mobile app has no passkey library; a passkey on an
entry-level Android without Play Services is unproven; admin chrome is English-only. *(C):* a PIN reset and lockout flow for a low-digital-literacy user, which is the
support load AR-67 warns about. Recommending (A) supersedes ARCH §2.3's "Vikram-class" clause BY NAME in the author-commit — **subject to §0 edge 2's ADR-0009 STOP**.
**How (A) is built (from the member OTP as it is):** the OTP rows reuse `member_auth_otps` with intent `'login'` and the worker-class blind index (the two index classes cannot
collide; a NEW intent would fall into `requestOtp`'s 3-minute step-up TTL while the SMS says "Valid 5 min" — TR25); the SMS is the `login` template
(`resolveOtpTemplate('login')` → `sms.dlt.template_id.otp_login`, template 15, typed, NOT yet DLT-registered — Row 30), unchanged; the limits are the member OTP's —
per-IP `config.rateLimit`, per-phone and global buckets in `otp_rate_buckets` (export a `fieldWorkerOtpSendThrottle` beside the private `makeOtpSendThrottle`),
`OTP_MAX_ATTEMPTS = 5` then the code is burned. There is no captcha on the member OTP and none is added. The request route answers IDENTICALLY for a number that is not an
active worker's and sends nothing (I1).

> ⭐ **2026-12-07 — pointer (13-3a):** the "at approval" clause of QE15 (A) / `-554` item 5 is SUPERSEDED by [`2026-12-07-557`](../../.decision-log.md#decision-2026-12-07-557) — the login index is written at REGISTRATION (13.1's route) and the backfill covers every worker row. `13-3a` v1.2 builds that, not this text.

⭐ **QE15 — ASK: how a worker's number finds their registration before any Pariwar is known.** `field_workers.mobile_blind_index` is `fieldWorkerMobileIndex(e164, pariwarId,
…)` — the Pariwar is INSIDE the hash — and `field_workers_pariwar_mobile_live_uq` lets one number be live in two Pariwars. Member login solved the same problem with a fixed
`MEMBER_IDENTITY_NAMESPACE` index and a select-Pariwar step. (A) **a login index in a fixed namespace — recommended:** a NEW table `field_worker_login_index (blind_index,
field_worker_id, pariwar_id)` under a NEW field class (never `member_*`, never the existing `field_worker_mobile`), written for every `active` worker — at approval going
forward (one more HMAC in 13.1a's approve route: an edit to a landed route, named), plus a one-off backfill for workers already active (one Tier-1 DECRYPT + one HMAC per worker,
batched — TR15). *Cost:* a second index of every worker's number; the approve route changes. (B) **the worker picks their Pariwar first**, then one per-Pariwar HMAC. *Cost:* no
client-readable list of Pariwars exists (`field_workers.ts` notes there is no `pariwars` table to enumerate); a wrong pick looks like "no code arrived". (C) **hash once per
Pariwar**, always all N for uniform timing. *Cost:* N KMS HMACs and N audit lines per login under the global lock (TR15) — it grows with every Pariwar. Under every option:
more than one live registration for one number ⇒ a **select-Pariwar step** after verify (the member `otp/select-pariwar` flow is the template); the token then carries
`fieldWorkerId` and `pariwarId`.

> ⭐ **2026-12-07 — pointer (13-3a):** QE4 (A)'s "separate routes and a separate login screen" and QE16 (A)'s "asks first" while a member is signed in are SUPERSEDED by [`2026-12-07-558`](../../.decision-log.md#decision-2026-12-07-558) — ONE login: the member login and code; the server decides at verify (a role choice for someone who is both). `13-3a` v1.2 builds that, not this text.

⭐ **QE16 — ASK: the session's life and one session per phone.** (A) **recommended:** the worker access token lives as long as the member's (`memberAccessTtlMs`, 15 min);
an opaque rotating refresh token in a NEW `field_worker_refresh_tokens` table (NEVER `member_refresh_tokens` — its refresh route mints a MEMBER token); `POST
/api/v1/field-worker/auth/token/refresh` re-checks the worker's state (I2) and `POST /api/v1/field-worker/auth/logout` revokes. `logout` is guarded by
`requireFieldWorkerSession`; the login-wall allowlist holds only the pre-session routes (OTP request, verify, select-Pariwar, refresh). The phone holds ONE session: signing in as a worker while a member session exists asks first, then signs the member
out (member drafts are cleared by the member sign-out as today). *Cost:* a worker who is also a member switches by signing out and in; their member drafts are lost on the
switch. (B) two sessions side by side. *Cost:* every one of the ~80 member reads of `session` must be audited against a worker token, and the guard must arbitrate two
principals — the shape that produced the two-Homes and guard-race traps.

⭐ **QE5 — ASK: what "commission summary" shows.** (A) **COUNTS only, until 13.5 — recommended:** *joined with your code · identity checked · fee paid · first contribution* —
four numbers, plus the plain line *"This is not a payment statement."* (Hindi words are BigDev's). No ₹, no "pending", no "earned", no "qualified". (B) the epic / FR-53 shape
(₹ projected, paid with transaction reference). *(A) cost:* the epic's "pending + earned commission summary" and FR-53's "commission pipeline view" are VARIED BY NAME and
wait for 13.5; a worker sees no money. *(B) against:* no source exists (G16); the rate and its tax are unruled (`-522` "does NOT cover": *"The commission rate and its tax"*),
and what an ending does to earned money is 13.1 C3's, unruled; a rupee figure is what the Trust OWES someone (§0 edge 7) and would be a promise. (The day-31 case IS ruled —
`-522` F1 A — and is 13.5's to apply.) The four counts are computed SERVER-side over ALL of the worker's rows (`countAttributedForCode`), never over one page.

⭐ **QE6 — ASK: which scheduler does the epic mean?** (A) **the epic AC's reading — the worker's own visit plan — built as `<FieldWorkerVisitPlanner>`, leaving UX-DR48's
`<FieldWorkerDispatchScheduler>` name to its helpline reading — recommended.** (B) UX-DR48's claimant-visit scheduler (a helpline books the next available INSPECTOR — a District or Block Admin, NOT a field worker (G25) — to visit a claimant's family). (C) both.
*Fairly put:* the UX spec's journey appendix ALSO lists `<FieldWorkerDispatchScheduler>` under UJ-5 *"Vikram recruits Sushil and gets paid (field-worker)"* (*"resolved via explicit
deferral"*), so the name touches Vikram's journey too — it is the component's BODY (UX-DR48: claimant visits, helpline-triggered) that points to (B).
*(A) cost:* a name variance against the epic and `epics.md` UX-DR48; the helpline scheduler stays unbuilt with no owner row (KD6 — observed, not planned). *(B) against:* it
needs claimant data, a helpline console, district-aware assignment and a claimant-facing "a worker will visit you" — a member-facing promise (a Panel question) and a different
story. *(C):* two stories' worth under one title.

**QE7 — what a visit plan holds.** (A) **closed fields only — recommended:** `planned_on` (a DATE in IST), `kind` (`school_visit` · `teacher_meetup` · `union_hall` · `other`),
`district` (the worker's own reporting district, taken from `field_workers`, never typed), `expected_people` (0–999), `status` (`planned` · `done` · `cancelled`), `met_people`
(0–999, only on `done`). No free text, no person's name, no GPS, no place name. (B) add a free-text `place` (≤ 80 characters). *(A) cost:* "locations" is district-level only
(the repo has no block or place picker and no geo-tree read for clients — G18 and the pickers finding); a worker cannot note WHICH school. *(B):* the field invites a person's name or
number and makes §0 edge 9 the Panel's (PQ5). New tracking enums here are the author's (`-210` cl. 2): nothing a member sees, is told or is eligible for.
**The rules of (A):**

| Act | Route | From → to | Rules | Event |
|---|---|---|---|---|
| plan | `POST /api/v1/field-worker/me/visits` | — → `planned` | `today_IST ≤ planned_on ≤ today_IST + 90`; `expected_people` 0–999; `met_people` absent | `field_worker.visit_planned` |
| change | `PATCH …/me/visits/:visitId` `{ action: 'change' }` | `planned` → `planned` | same bounds on `planned_on`, `kind`, `expected_people` | `field_worker.visit_changed` |
| complete | `PATCH …/me/visits/:visitId` `{ action: 'complete' }` | `planned` → `done` | `planned_on ≤ today_IST`; `met_people` REQUIRED (0–999) | `field_worker.visit_completed` |
| cancel | `PATCH …/me/visits/:visitId` `{ action: 'cancel' }` | `planned` → `cancelled` | — | `field_worker.visit_cancelled` |

`done` and `cancelled` are FINAL (a PATCH on them is 409 `field_worker.illegal_transition`). `met_people` is forbidden on every other act. `district` is a SNAPSHOT of the worker's
reporting district at `plan`; a later move or an ending changes no plan. A `:visitId` that is another worker's — in this Pariwar or another — is a 404, never a 403 (I3).
No reader of the plans other than the worker is built in this story (§0 edge 9).

**QE8 — offline.** (A) **view-only — recommended** (FR-53): the worker's code, the four counts, the people rows and the plan list are persisted per worker on the phone and
shown when there is no signal with a plain "last updated" line; every write needs a network and is DISABLED offline with a plain line — no queue, no replay (no replay queue
exists — G18). The UX spec's *"visit notes saveable without network; sync on return"* is about notes, which QE7 (A) does not have; carried (KD7). (B) a write queue —
rejected: it needs NetInfo, a replay table and conflict rules this app does not have. The persisted rows carry no name or phone under PQ1 (A); they are cleared on sign-out,
on a REFUSED refresh, on the neutral refusal, and when the worker id changes; the cache key is scoped by the worker id (TR6).
**What "offline" means here** — the app has no network signal (no NetInfo, no `onlineManager`; TanStack assumes online): a screen is offline when its LAST fetch failed with a
network error or `CallTimeoutError`, as `lib/claim-entry-gate.ts` already reads it. No new native dependency. Visit writes use `networkMode: 'always'` so TanStack never
PAUSES and later replays one (the 13.1c `networkMode` hazard); a network failure on a write shows the plain line and a retry reuses the SAME key and payload (TR13).
**Where the offline view lives:** NOT the shared persisted query cache — it saves only `status === 'success'` queries, and a failed refetch flips a query to `'error'` with
its data kept, so the next save DROPS it and a second offline cold start shows nothing. The worker's last good `/me`, people page 1 and plan list go to their OWN MMKV
snapshot keyed by worker id (the `lib/filed-claim.ts` offline-cache pattern), with the time it was saved as "last updated", a 24-hour life (so a row whose person was
erased does not sit on a phone for a week), and cleared at the same moments as above.

⭐ **QE9 — ASK: FR-53's push and "no longer reachable" flag.** Both are in FR-53 and neither is in the epic AC. (A) **carry both, by name — recommended:** the push to a new row after
`13-3b` (a worker device-token registry and a delivery path that does not assume Play Services — the UX floor — is its own build), the flag to Story 13.6 (it is an
admin-side investigate / disable-attribution action; the "disable attribution" arm is punitive and 13.6 is *"assistive-not-auto-punitive"*; its effect on a person's credit is
the Panel's). (B) build the flag now as a record-only note to officers. *(A) cost:* FR-53 is two bullets short until those land; `epics.md` and the PRD annotate it. *(B)
against:* even record-only, it lets a worker mark a PERSON "no longer reachable" — a statement about a person the Trust has not ruled on.

⭐ **QE10 — ASK: the worker's full-number reveal (`-502` Q3, Row 57 (b2), PQ3a).** (A) **not built here — recommended.** (B) built here. *Why (A):* it is the one sensitive
disclosure and QE4's single factor is the weakest link for it; it needs Part B's "which people are that worker's" first and its own audited, one-press-at-a-time screen
(the officer screens are the template). *(A) cost:* the deferred-work PQ3a item stays open (Row 57 (b2) does not wait on it — `-503` deferred the field workers' reveal,
*"⛔ a go-live blocker"* — NOT a blocker); a worker still cannot phone someone from the app; and the Panel was told on 2026-11-25 that field workers *"will get it when they can log in"* —
this story gives the login without it, so PQ-K carries a correcting told line. *Owner of the deferred reveal:* none yet — observed, not planned (KD9). (B) would need the
second factor of QE4 (B) or (C) first.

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

> ⭐ **2026-12-06 — RULED, `2026-12-06-555`** (Trustee-ratified, DR + KB; the note SENT, inferred from the relay). **PQ1:** B with A′'s date for four
> calendar months from Submit, then A′ (NOT as put; NOT our suggestion, which was A) — name + join date + three steps, then date + steps; the fee words as put.
> ⚠ Before Submit: BigDev's reading *"Name from code entry"* — wider than the ruling's words; built by `13-3b`, switched off in production
> until the Panel confirms (Row 64 (a)). **2026-12-07 — CONFIRMED, `2026-12-07-556`** (DR + KB, Q1 A): the name before Submit once it is
> recorded, for four calendar months from the day the code was entered; no longer switched off pending the Panel. **PQ2:** A. **PQ-K:** A — the three keys confirmed (Row 48 (i) — 13.3's contribution discharged).
> Told T1–T4: not objected. The sign-in stays one factor (BigDev: *"Keep OTP only (Recommended)"*; `-554` item 3) — its cost now includes the
> names of people who joined in the last four months. Everything below is the questions as they were put.

## ❓ Panel questions (PLANNED — written at Task 0.5 from `trustee-panel-routing-note-TEMPLATE.md`; written, NOT sent; BigDev sends them)

⚠ Every question below passed §0 above ("the Panel's"). The two engineering edges that look like governance (the login factor; the visit-plan fields) did NOT and are the author's — unless §0 edge 2's STOP fires (the conditional question below) or QE7 (B) is chosen (PQ5).

- **PQ1 — what may a worker see about each person who joined with their code?** *One fact that decides it:* signup tells the person nothing about the worker, and the only
  ratified worker sight of a person is `-516` Q3 A for a registration the worker started — so no person who typed a code has ever been told a worker sees how far they have got.
  (A) **the three steps of `-516` Q3 A, no name, no date — recommended and the build default** (exactly Q3 A's *"only"*; cost: no name is shown, but a worker who remembers whom
  they helped can often tell who a row is, so (A) is NOT anonymous to the worker — it withholds identifiers, it does not hide the person). (A′) A plus the date the person joined
  (cost: WIDENS Q3 A, which says *"⛔ widening"*; a date makes a row easier still to tie to a person). (B) A plus the person's name (cost: a disclosure to a recruiter about a person
  who was never told; `-522` F3 gives the name only to officers). (C) a count only, no per-person rows (cost: FR-53's "attributed members list" is not met). **And the fee step's
  words, under any option:** while the fee is optional, a fee paid within 30 days of Submit still decides whether the worker is paid (`-515` Q4, `-522` F1 A) and paying stays
  possible (`-515` Q1 B), so the step reads *"Fee: paid"* / *"Fee: not paid"* / *"Fee: not paid (optional)"* — never "not needed" — and the Panel
  also sees the words for a person who has not yet pressed Submit (the build shows *"Fee: not paid"*, which reads as "unpaid" where the fee is optional). **Part B's go-live waits on it (Row 64 (a));
  its build does not.**
- **PQ2 — does the app tell a worker their own state, the reason code, a move request's answer, an appeal's outcome, or the link to their earlier record?** *One fact:* `-459` Q3 chose
  "the officer tells the worker" and left *"the worker's own app, later"* to *"a later note when the worker's app (Story 13.3) is built"* — its "does NOT cover" names *"The worker's own
  view of a request and its answer (Q3 C) — Story 13.3's"*; `-465` Q3 also chose the officer (its other options were nothing required, or a text). (A) **keep it: the app says only "You
  cannot sign in. Please ask your District Admin." — recommended and the build default** (cost: a suspended worker learns WHY only from an officer who may forget — the cost `-459` and
  `-465` already accepted — and the refusal itself now tells the worker, before any officer does, that they are no longer active). (B) the app shows the state and the reason code
  (cost: a reason code is officer shorthand and would reach the worker without the officer's explanation; the app becomes the first teller of a suspension). (C) the app shows a move
  request's answer and an appeal's outcome, not the state or reason (cost: two new worker screens and their reads; a worker sees an answer before the officer has spoken to them).
  **Nothing is blocked while it is open.** (Carries deferred-work 13.1d C2 and 13.1f C5.)
- **PQ-K — the three keys (`-059` B(3)).** A confirm note on the `-517` / `-460` pattern: the three keys as built, each used at scope `self`. Two **told lines** (information, NOT a
  choice — [[feedback_told_line_must_not_carry_panel_choice]]): (1) *the worker receives a login code by SMS from the same sender, in the same words, as a member does* (template 15 —
  names no member); (2) *correcting the 2026-11-25 note §1:* field workers can now sign in, but they will NOT yet see a member's full number; the reason is that their sign-in is one
  code to their phone, and the number is the most sensitive thing staff see; we will tell you when it is added. Go-live waits.
- ~~**Conditional — only if §0 edge 2's STOP fires**~~ — **NOT PLANNED:** BigDev answered *"No — not admin access (Recommended)"* at Task 0.2; no ADR-0009 question is put.
- **PQ5 — conditional, NOT planned:** only if BigDev chooses QE7 (B), a free-text place makes a visit record able to hold a third party's name — a disclosure about a person.

**Counsel (unasked — KD8, recorded, NOT sent here):** the worker as a data processor holding people's progress; whether the privacy policy needs a notice to members that a field worker sees
their progress; whether the recruitment form's purposes reach app login, activity audit and visit plans (the form covers name + mobile only); retention of visit plans.

## Invariants (I)

- **I1 — uniform OTP.** `POST /api/v1/field-worker/auth/otp/request` gives the SAME status and body for a number that is not an `active` worker's, and sends nothing to it; both paths
  run the same lookup (QE15's HMAC count does not depend on whether the number is found) and the SMS is ENQUEUED, never awaited in the handler. No response says whether a number
  belongs to a worker (the disjoint blind-index class exists for this reason).
- **I2 — state is checked on every request.** `requireFieldWorkerSession` reads `field_workers.current_state` (the projection 13.1 keeps in the same transaction as each event) and
  `users.status` per request — no cache, no token claim; the refresh route checks the same. A non-`active` worker gets ONE neutral refusal — 403 `field_worker.not_active` (NEW),
  body without state or reason code — at `otp/verify` (the state changed after the code was sent), on refresh and on any route — NEVER at `otp/request`, which stays uniform
  (I1) (QE13; PQ2).
- **I3 — the target comes from the token and the grant.** No self route takes a worker id, a Pariwar id or a member id from a path or query parameter (the visit's own `:visitId`
  is looked up WITHIN the worker's id); the worker id is the `self` grant's `scope_value`, the Pariwar the token's and the grant's `pariwar_id`. An adversarial test with two workers
  in two districts and two Pariwars reads each other's code, rows and plans and patches each other's visits: every attempt is a 404 (or a 403 from the permission hook), never data.
- **I4 — a worker token opens nothing else.** A worker JWT (`typ: 'field_worker_access'`) is refused by `requireMemberSession` (it accepts only `typ === 'access'`) and by
  `requireAdminSession` (cookie only); a member token is refused by `requireFieldWorkerSession`. Each guard refuses with **401 `auth.session_required`** — never 2xx. A worker
  never gets `request.session.userId`, an admin cookie or an `admin_credentials` row, so every admin route — incl. the session-and-scope-only `/districts`, `/notices`,
  `/notices/seen`, `trustee-lite` and `/whoami` (G23) — answers 401 to it (TR3).
- **I5 — `acceptsNewAttributions` is unchanged.** Same function, same one-line body, same callers (none). This story adds NO caller of it and does NOT use it for sign-in or planning.
- **I6 — the people rows are a floor-checked shape.** A strict response schema returns ONLY `{ attributionId, identityChecked, fee: 'paid' | 'not_paid' | 'not_paid_optional',
  firstContribution }` per person (PQ1 (A); `joinedOn` is added ONLY if the Panel rules (A′)). Never: name, phone, any ID number, document, nominee, health answer (`-522` F3's
  list; `-516` consequence 2), nor UTR, amount, date of birth, address, photo, masked Aadhaar, member id, join date (G12). A contracts test pins the schema as `.strict()`; a source
  test pins that the read selects no such column.
  ⭐ **2026-12-06 — SUPERSEDED for `13-3b` by `2026-12-06-555` Q1:** the strict shape is `{ attributionId, name, joinedOn, identityChecked, fee, firstContribution }`
  — `name` present only while `today_IST < joinedOn + 4 calendar months` (and, before Submit, from code entry — switched off in production
  until the Panel confirms), `joinedOn` = the Submit day (null before Submit). The withheld list stands (NO phone, ID, document, nominee,
  health answer, UTR, amount, member id); the mutant tests of AC10 now also fail a name shown OUTSIDE its window.
  ⭐ **2026-12-07 — `2026-12-07-556` (Q1 A):** before Submit, `name` is present once recorded and while `today_IST < codeEnteredOn + 4 calendar
  months` (`codeEnteredOn` = `member_attribution.captured_at`, IST); not switched off in production pending the Panel. The mutant tests also
  fail a before-Submit name shown outside that window.
- **I7 — no Tier-1 decrypt on a worker route.** A KMS spy asserts zero DECRYPT calls on every `/api/v1/field-worker/…` route; the only KMS touch is the login lookup's HMAC(s)
  (QE15). QE15 (A)'s one-off backfill decrypts — it is a script, never a route.
  ⭐ **2026-12-06 — NO LONGER HOLDS for the people read (`13-3b`), `2026-12-06-555` Q1:** each named line decrypts the member's name (Tier-1) — batched,
  inside the read's compensating audit (I8), shown whole ([[feedback_never_mangle_member_names]]). I7 still holds for every OTHER worker route.
- **I8 — audited, on this module's own precedent.** The session start (first verify AND each later verify) is a chained audit WRITE. The worker's read of the people rows is a
  DISCLOSURE about other people, so it follows the module's `withCompensatingAudit` shape (13.1a AD7 / `-447`: nothing is released before a durable audit line) — NOT a
  fire-and-forget emit. The home and plan-list reads (the worker's OWN data) are `emit`s. Each visit write is chained. NEVER both a chain line and an emit for one act
  ([[project_compensating_audit_plus_emit_writes_two_prod_rows]]: pin the sink count). Action names: `field_worker.session_started`, `field_worker.self_members_read`,
  `field_worker.self_home_read`, `field_worker.self_visits_read`, `field_worker.visit_planned` / `_changed` / `_completed` / `_cancelled`, `field_worker.session_refused`; new emit
  types join the `AuthAuditEventType` union (`apps/api/src/audit/audit-sink.ts`). FR-53: *"Audit log records each field worker session + attribution-related action."*
- **I9 — the code is read only through the door.** `attributionCode` is named nowhere outside the module; the response field is `code`; no file outside the module names the registry table.
- **I10 — the visit plan holds no third-party data (QE7 (A)).** A test on the table's columns and the DTO pins "closed fields only".
- **I11 — nothing money.** No `₹`, "commission", "earned", "pending payment", "qualified", "credit" or "payment" appears in any worker-app copy key, copy value, route name, DTO
  field or test id (a gate-style scan) — with ONE allow-listed key by name, `home.notAPaymentStatement` (*"This is not a payment statement."*, AC8).

## Acceptance Criteria

**Part A — the worker can sign in and see their own code (13-3a if split)**

1. **Sign-in.** Given an `active` field worker, when they request a code on the worker login screen with their registered mobile, then an OTP reaches that mobile and, on verify, the worker's registration is found as QE15 (as answered) rules — with a select-Pariwar step when the number is live in more than one — and the server (in ONE transaction) creates — if absent — the `users` row (`identity_type = 'field_worker'`, set explicitly), the `field_worker_logins` row and the `role_grants` self grant, audits the session start, and returns a worker access token (`typ: 'field_worker_access'`, carrying `fieldWorkerId` and `pariwarId`) and a refresh token. Given a number that is not an active worker's, the status and body are identical and nothing is sent (I1). Two concurrent first verifies leave exactly one link, one `users` row and one grant (TR28). *(QE3, QE4, QE15; epic "my attribution code … without a desktop")*
2. **Isolation of principals.** A worker token is refused by member and admin guards, and a member token by the worker guard — each with **401 `auth.session_required`** (I4); every admin route, including the five session-and-scope-only routes of G23, answers 401 to a worker token; `login-wall.spec.ts` knows the `FIELD_WORKER_SESSION_GUARD` symbol and allow-lists only the OTP request, verify, select-Pariwar and refresh routes.
3. **State on every request.** A worker who is not `active` receives no code (I1) and cannot verify or refresh, and a signed-in worker who is suspended or terminated is refused on the very next request with the same neutral 403 `field_worker.not_active` and the line *"You cannot sign in. Please ask your District Admin."* — no state, no reason code (I2; QE13; PQ2 (A)). The app clears the worker session and snapshot and shows the worker login with that line.
4. **Own code.** The home shows the worker's district and their 6-digit code, read through 13.2's EXISTING door function `readAttributionCodeForRequest(request, scopeTx, { fieldWorkerId })` with the id from the grant (never from the client), with a Share affordance (QE11); the response field is `code` (I9); the read is `active`-only and audited (I8). 13.1a's by-hand read and 13.1b's SMS are unchanged.
5. **Own data only.** Two workers cannot read or change each other's anything (I3); the adversarial test is RED against a mutant that takes the worker id from a parameter.
6. **Keys.** The three keys exist, the `field_worker` role holds exactly them, the catalog is 68, and the Panel confirm note (PQ-K) is WRITTEN, not sent (QE14).
6a. **Session life.** The access token lives `memberAccessTtlMs`; `POST /api/v1/field-worker/auth/token/refresh` rotates the worker refresh token in `field_worker_refresh_tokens` and re-checks state (I2); `POST /api/v1/field-worker/auth/logout` revokes it; a worker refresh token is never accepted by the member refresh route, nor a member one by the worker route; the phone keeps the worker session apart from the member session and holds one at a time (QE16).

**Part B — the people who joined with the code (13-3b if split)**

7. **Rows.** The list shows one row per person whose `member_attribution.attribution_source` equals the worker's code in the worker's Pariwar, in the strict shape of I6 — three steps under PQ1 (A) — each derived from the EXISTING data, not re-implemented:
   - **identity checked** = `isKycIdentityVerified` over `member_kyc_profiles` (`verification_strength`, `trustee_verified`);
   - **fee** = `paid` if a `vyawastha_shulk_receipts` row exists (wins — the table has no kind column; a renewal receipt is unreachable today because lock-in never ends, and if renewals become reachable `paid` must mean the JOINING receipt — Task 0.1 re-checks); else `not_paid_optional` if the fee was OPTIONAL AT THE PERSON'S SUBMIT; else `not_paid` (G13). "Optional at Submit" is read SET-BASED from a per-member fact recorded at Submit: the first joining event is `member.joining_submitted` ONLY when the fee was not required (`vyawastha-shulk/handlers.ts`, `enter-lock-in.ts`), and `member.vyawastha_shulk_paid` on the fee path, where a receipt always exists so `paid` wins; `JOINING_EVENT_TYPES` (`packages/domain/src/claim/membership-check-read.ts`) already holds the pair — reuse it. NEVER the flag's value today (it would turn every earlier joiner "not paid" the day the flag is switched on), and NEVER a per-row `readJoiningFeeRequired(deps, pariwarId, now)` (each call is an AUDITED flag resolution, and it answers for an instant, not from the flag's history). A person who has not pressed Submit has no Submit instant: their fee step is `not_paid` and the other two `false`;
   - **first contribution** = a `member_contribution_ledger` row with `reversed_at IS NULL` (a reversal walks a confirmation back — never read raw `contribution.confirmed` events).
   **Who is listed:** every attribution row that still exists — so an ERASED member (FK cascade) disappears; a withdrawn, terminated or deceased member stays listed with their steps as recorded (the app says nothing about their status). **Order and paging:** `captured_at DESC, attribution_id DESC`, page size 25, an opaque keyset cursor, the page clamped (TR19); the date itself is NOT returned under PQ1 (A). *(epic AC "per-member qualification state")*
   ⭐ **2026-12-06 —** the line also carries the NAME (four calendar months from Submit; before Submit per BigDev's reading, gated) and the
   JOIN DATE — `2026-12-06-555` Q1; I6 as superseded. The phone's offline snapshot must drop a name whose window has closed.
8. **Counts, not money.** The home shows four counts (joined · identity checked · fee paid · first contribution), computed server-side over ALL the worker's rows, and the line *"This is not a payment statement."* — and no rupee figure, "pending", "earned" or "qualified" (I11; QE5). The epic's "pending + earned commission summary" and FR-53's "commission pipeline" are VARIED BY NAME (AC14).
9. **Joined, not credited.** Copy says "joined with your code"; no DTO field or copy key contains "credit", "earned" or "qualified" (G11; I11).
10. **Withheld.** The strict-schema and source tests of I6 are RED against a mutant that adds a name, a phone, a UTR or a member id.

**Part C — the visit plan (13-3c if split)**

11. **Plan.** An `active` worker can plan, change, complete (with `met_people`) and cancel a visit by the rules table of QE7 (A), each write idempotent by key and audited; `done` / `cancelled` are final; a visit event is appended on its OWN aggregate and NEVER on the lifecycle stream (G14); no reader of the plans other than the worker is built (§0 edge 9); `planned_on` is judged against the DB's IST date (TR17). *(epic "plan visits (dates, locations, expected outreach); records dispatch activity")*

**All parts**

12. **Mobile-first.** Built from the Story 1.17 design system (Tamagui tokens; no new primitives). Hindi is the default with the app-language switch (on the phone only — a worker has no server language sync, TR29); operational numbers are Latin digits; the layout holds at 360 dp (the Pixel_9 AVD is 412 dp wide — override `adb shell wm size` / `adb shell wm density` so the width is 360 dp, and reset both after) and at the AVD's maximum font size (Settings → Display → Font size, last stop); field-surface touch targets use a named constant `FIELD_TOUCH_TARGET = 56` (the UX spec names *comfortable* but gives it no value; 56 is its row height — G21); TalkBack reads every screen in order, every announcement through `lib/announce.ts`; the device pass (Pixel_9 AVD, Hindi, TalkBack) is RUN and recorded per screen (Task 9). *(epic "optimized for entry-level Android; Hindi-first")*
13. **Offline.** When a screen's last fetch failed with a network error or `CallTimeoutError` (QE8's definition), the code, counts, people page 1 and plan list show from the worker's own MMKV snapshot with a "last updated" line; every write control is disabled with a plain line; the snapshot lives 24 hours and is cleared on sign-out, on a refused refresh, on the neutral refusal and on a worker change (QE8; TR6).
14. **Variances recorded by name.** `epics.md` dated lines under 13.3 record: the commission summary varied to counts (QE5); `<FieldWorkerVisitPlanner>` vs UX-DR48 (QE6); "locations" narrowed to the worker's district (QE7 (A)); "copy" served by the OS share sheet's Copy target — and, if the device pass finds none, "copy" DROPPED by name (QE11); the FR-53 push and flag carried (QE9); the surface placement committed (QE2); the login departure from ARCH §2.3 (QE4); the `member_attribution` index taken earlier than `-494` DL14 placed it; and, if QE1 (B), the split.
15. **Nothing else moves.** The attribution-code reach fence passes with exactly ONE reviewed edit — `requireFieldWorkerSession`'s file added to `PARIWAR_WRITERS` (TR1); the door's eleven pinned exports are unchanged (no new wrapper); `acceptsNewAttributions` and the `field_workers` guard are untouched (I5, TR2); 13.1a–h behaviours and tests are green; `ci:local` is green on a fresh container.

## Tasks / Subtasks

- [ ] **Task 0 — preflight, BigDev's answers, the records (NO code before 0.3)** (AC: 6, 14)
  - [ ] 0.1 Re-verify every G fact by FUNCTION at the current `origin/main` (`git fetch origin` first; re-run the number scan over every ref and worktree; re-grep `.decision-log.md` from `-553` on for "13.3" / "13-3" / "field worker"). Confirm: the fee-optional-at-Submit marker (AC7); `-518`'s "other text" clause in full against template 15's words; that the member select-Pariwar flow can be copied for QE15.
  - [x] 0.2 Put the ASKs QE1, QE2, QE4 (with §0 edge 2's ADR-0009 question: is the worker app "admin access"?), QE5, QE6, QE9, QE10, QE15, QE16 to BigDev, and QE3, QE7, QE8, QE11–QE14 as a set. Record each answer verbatim in the story (v1.2). — **DONE 2026-12-06:** all recommended; the table under "Build decisions".
  - [x] 0.3 Rewrite Names, ACs and Tasks to the answers in the SAME commit as the answers ([[feedback_spec_edits_must_propagate_to_tasks]]). ⭐ If edge 2's STOP fired, add the ADR-0009 question to the Panel note and do NOT start Task 2 until it rules. Then the author-commit (>= `-554`), committed ALONE: QE1–QE16 as answered; supersedes ARCH §2.3's "Vikram-class" clause BY NAME and `-442` QE3's "no `users` row" for the login only; commits the ARCH surface row (QE2); amends `-494` DL14 (the index) BY NAME; if QE1 (B), amends `-516` consequence 1 and `-523` item 4 BY NAME. `.decision-log.md` first, then the records ([[feedback_governance_commits_precede_implementation]]). — **DONE 2026-12-06:** `2026-12-06-554` committed ALONE (`e89e5f5a`): QE1–QE16 as answered; supersedes ARCH §2.3's Vikram-class clause and `-442` QE3 (login only) BY NAME; ADR-0009 read as not reaching a worker login; amends `-494` DL14, `-516` consequence 1, `-523` item 4 BY NAME; then the records — two dated notes in `architecture.md` (§2.3 and the surface row), this story v1.3, ledger. The Names / ACs / Tasks needed no rewrite: every answer was the option they already described, and the split table assigns them to the three rows.
  - [x] 0.4 The roster. Dated lines, NOT new legs, where a row already owns the thing: Row 48 (i) (the three keys, as 13.1f added its own), Rows 30 / 32 (template 15 registered before a worker OTP is sent), Row 53 (a) (the breach runbook names the worker snapshot and the login index — "Tell Story 14.3", the 13.1a C6 pattern). Mint **Row 64** `field-worker-app-go-live` for the rest: (a) PQ-K confirmed; (b) PQ1 ruled — gates Part B's go-live; (c) counsel's data-processor and privacy-notice questions; (d) the recruitment form's purposes re-checked against app login, activity audit and visit plans (the Row 48 (b) pattern); (e) the QE4 factor decision recorded and, if edge 2's STOP fired, the Panel's ruling. If QE1 (B): mint `13-3a` / `13-3b` / `13-3c` (BigDev's word), re-point 13-9 to `13-3a` + `13-3b` and 13-4 to `13-3a` — and ⭐ **STOP: this file is the parent record; no Task 1 here.** — **DONE 2026-12-06** (under `-554`): rows `13-3a-field-worker-sign-in-and-own-code`, `13-3b-field-worker-people-who-joined`, `13-3c-field-worker-visit-plan` minted `backlog` after the 13-3 row, with `epics.md` Stories 13.3a / 13.3b / 13.3c; 13-4 re-pointed to `13-3a`, 13-9 to `13-3a` + `13-3b` (comment lines + `epics.md` dated notes); this row `ready-for-dev` → `in-progress` (the parent; `done` after 0.6). Roster: dated lines under Rows 30, 32, 48 (i), 53 (a); **Row 64 minted with FOUR legs, NOT the five above** — (a) PQ1, (b) counsel on the worker as a data processor and a members' notice, (c) the form's purposes and visit-plan retention, (d) each row landed. Dropped as duplicates: "PQ-K confirmed" (Row 48 (i) owns the keys) and "the QE4 factor decision recorded" (MET by `-554` item 3 before the row existed).
  - [x] 0.5 Write the Panel note (PQ1, PQ2, PQ-K with its two told lines; the ADR-0009 question only if edge 2's STOP fired) from the template — §0 gate first, the one deciding fact first, every option with its cost, Hindi drafts shown to BigDev before it goes out ([[user_bigdev_reads_hindi_member_copy]]); WRITTEN, NOT SENT. — **DONE 2026-12-06 (WRITTEN, ⛔ SENT):** `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-06-13-3-field-worker-app.md` — Q1 (= PQ1: options A three steps / A′ + the join date / B + the name / C counts only; the fee-step words in English and Hindi, incl. the not-yet-Submitted line), Q2 (= PQ2: A / B / C, each with its cost), Q3 (= PQ-K: the three keys, A / B / C); told lines T1 (the login text), T2 (correcting the 2026-11-25 note §1), T3 (how ADR-0009 is read — `-554` item 4 — with its one-factor cost), T4 (no money). E4 run at authoring: every quote found; the `commission` grep's 10 hits are all comments / unrelated words (E3 says so). Owed before sending: BigDev reads the Hindi lines; E4 re-run on the sending tip.
  - [x] 0.6 `epics.md` dated lines (AC 14) and one under 13.1e (KD10); `deferred-work.md` dated lines under 13.1 C1 / C3 / C8, 13.2 C5 / D2, 13.1a C3 / C5, 13.1d C2 / C4, 13.1f C5, PQ3a (each in its own item's words — [[feedback_closure_language_precision]]: "BUILT", never "Closed", until landed). — **DONE 2026-12-06** (under `-554`): `epics.md` — the VARIANCES block under Story 13.3 (money → counts; the scheduler; locations; copy; offline; FR-53's push and flag; surface; sign-in; the index; the per-member state → Q1), a 13.3 KD10 line under Story 13.1e, the FR-53 flag carried under Story 13.6 (verbatim from the PRD). `deferred-work.md` — eleven dated lines: 13.1 C1 / C8 and 13.2 C5 and 13.1a C3 PICKED UP, ⛔ closed (DECIDED, NOT BUILT — close when their rows land); 13.2 D2 owner MOVED to `13-3b`; 13.1d C4's index moved, the count stays 13.5's; 13.1d C2 and 13.1f C5 PUT TO THE PANEL (Q2, written not sent — the earlier-record link NOT in the note, observed); PQ3a's trigger FIRED, reveal NOT built, ⛔ owner; 13.1 C3 and 13.1a C5 NOT ADDRESSED, owners unchanged. ⛔ item is "Closed": nothing is built.
- [ ] **Task 1 — migrations `0231` / `0232` and the domain** (AC: 1, 3, 5, 6a, 7, 11; QE3, QE7, QE13, QE15, QE16)
  - [ ] 1.1 `0231`: `ALTER TYPE identity_type ADD VALUE 'field_worker'` ALONE (TR23). `0232`: `field_worker_logins` (FKs `ON DELETE CASCADE` to `field_workers` and `users`); `field_worker_refresh_tokens`; QE15's index table if (A); the index on `member_attribution (pariwar_id, attribution_source)`; `field_worker_visit_plans` (composite FK `(pariwar_id, field_worker_id)` → `field_workers_pariwar_worker_uq`; tenant-only select / insert / update RLS on `app.pariwar_id` like its neighbours). No SQL in this run names `'field_worker'` as an `identity_type` value (55P04). Never regenerate an applied migration; test DDL uses a `pg_temp` clone.
  - [ ] 1.2 `mayUseWorkerApp` / `mayPlanVisits` in `state.ts` (own tests; `acceptsNewAttributions` untouched — I5).
  - [ ] 1.3 `listAttributedForCode` (keyset paged, clamped `.limit()` — TR19) + `countAttributedForCode` + one set-based read per leg (AC7's definitions) in the NEW `packages/domain/src/member-attribution/`; EXPLAIN proof with a seeded table large enough that the index qualifies ([[project_explain_index_cond_single_element_trap]]).
  - [ ] 1.4 Visit-plan commands by QE7's rules table, events on their own aggregate.
- [ ] **Task 2 — the principal and the guard** (AC: 1, 2, 3, 6a; QE3, QE4, QE15, QE16)
  - [ ] 2.1 `field-worker-self/auth`: `otp/request`, `otp/verify` (+ the select-Pariwar step), `token/refresh`, `logout` — uniform response (I1); the member OTP's protections as QE4 lists them (export `fieldWorkerOtpSendThrottle`); `member_auth_otps` intent `'login'` (TR25); the lookup as QE15 rules; the first-verify transaction (users with explicit `identity_type` + link + grant + audit; TR24, TR28); refresh rotation in `field_worker_refresh_tokens` with the state re-check.
  - [ ] 2.2 `requireFieldWorkerSession` (tagged `FIELD_WORKER_SESSION_GUARD`): `typ === 'field_worker_access'` (TR26); state + `users.status` per request (I2); opens its own scope tx (`openScopeTx`) and sets `request.scopeTx` / `scopeGrants` / `actorId` / `requestContext.pariwarId`, closed by the multi-tenant `onSend` hook; add its file to the fence's `PARIWAR_WRITERS` (TR1); `login-wall.spec.ts`: the symbol in `hasSessionGuard`, the pre-session routes on the allowlist; extend the `MemberJwtClaims` union with the new `typ`.
  - [ ] 2.3 Refusal tests (I4): a worker token on the member guard, on the admin guard and on each of G23's five routes → 401; a member token on the worker guard → 401; `requireAdminSession` and the admin login refuse a `users` row whose `identity_type` is not `admin` even if a cookie were forged (assert, do not assume).
- [ ] **Task 3 — keys and routes** (AC: 4, 5, 6, 7, 8, 11; QE14)
  - [ ] 3.1 Mint the three keys, role matrix, catalog 68; edit the pins that break ON PURPOSE: `packages/domain/tests/rbac/roles.test.ts` (*"the `field_worker` bundle stays EMPTY (I14) — its own-read key is Story 13.3's"*), `permissions.test.ts` (`toBe(67)`), `rbac-hook-authorizations.test.ts` and the field-worker approval / registration specs that name the version; contracts + OpenAPI; the `self` dimension consumer is real now (scope tests both directions, TR4).
  - [ ] 3.2 The routes of Names, at their FULL paths: `/me` calls the existing door function (no wrapper, no export-pin edit — TR1); strict response schemas (I6); the error table below; `Idempotency-Key` on writes, COMMIT then `recordResult`; audit per I8 (the people read through `withCompensatingAudit`).
  - [ ] 3.3 Adversarial two-worker, two-district, two-Pariwar test against a mutant that trusts a parameter, incl. PATCH of another worker's `:visitId` → 404 (I3); KMS-spy zero-decrypt test (I7); the withheld-fields mutants (AC 10); AC7's leg cases (erased person gone; a reversed contribution is `false`; a fee flag switched ON after a person's Submit leaves them `not_paid_optional`).
- [ ] **Task 4 — mobile shell, session and login** (AC: 1, 2, 3, 6a, 12; QE2, QE4, QE16)
  - [ ] 4.1 `lib/session.ts`: a separate worker session (its own SecureStore keys, its own `loadWorkerSession()` and token getter that refreshes via `/api/v1/field-worker/auth/token/refresh`); the member `session` stays `null` for a worker, so none of the ~80 member reads runs under a worker token (TR27).
  - [ ] 4.2 `session-context.tsx`: `signInWorker` / `signOutWorker`; `clearFieldWorkerSnapshot()` added at the four clearing sites (G19); member-only root effects (`syncAppLanguage`, its `AppState` listener) gated on the member session (TR29).
  - [ ] 4.3 The root guard as an ALLOW-LIST: a worker reaches only `(field-worker)` and `(auth)`; a member never reaches `(field-worker)`; the three `'/(tabs)'` call sites (`_layout`, `(auth)/otp.tsx`, `+not-found.tsx`) branch by kind; the worker home is `/field-worker`, never `'/'` (TR9); exactly ONE of the guard and the worker OTP screen navigates after sign-in (TR30); sign-in is NOT double-run (TR10).
  - [ ] 4.4 `(auth)/field-worker-login` + `(auth)/field-worker-otp` (+ the select-Pariwar screen), and a visible *"Field worker? Sign in here"* link on the member `login.tsx` (copy in `common.json` `auth.*`); the one-session confirm (QE16); the line *"If no code arrives, please ask your District Admin."*; the language switch (`chooseLanguage(locale, null)`); `field_worker_app.json` registered in `catalog.ts` and added to the microcopy gate (TR14).
  - [ ] 4.5 `createFieldWorkerClient` in `packages/api-client` (401 / 403 handled in the client: a refused refresh or the neutral refusal clears the worker session and snapshot and shows the worker login with the line).
- [ ] **Task 5 — the home and the code** (AC: 4, 8, 12, 13; QE5, QE11, QE12)
  - [ ] 5.1 Home: district, code, Share (copy the `invite-share.ts` pattern incl. its double-tap guard — do not import it), the four counts and the not-a-payment line; no name (QE12).
  - [ ] 5.2 The worker snapshot (QE8): own MMKV keys by worker id, 24 h, "last updated", cleared per AC13; worker queries under the `['field-worker', workerId, …]` prefix with `gcTime: 0` so the shared persister never holds them (TR6).
- [ ] **Task 6 — the people rows** (AC: 7, 9, 10, 12, 13; PQ1 default)
  - [ ] 6.1 List screen with the three steps and PQ1's fee words; keyset paging; empty / loading outside the list (TR7); announcements through `lib/announce.ts`.
- [ ] **Task 7 — the visit plan** (AC: 11, 12, 13; QE6, QE7)
  - [ ] 7.1 A NEW date parser for a future window (`today_IST … today_IST + 90`), reusing `asciiDigits`, `toDisplayDate` and `todayInIst`, with its own tests — `parseDisplayDate` REJECTS future dates (G18).
  - [ ] 7.2 `<FieldWorkerVisitPlanner>`: the typed `DD-MM-YYYY` date, kind, expected; change / mark done (with `met_people`) / cancel per QE7's table; writes with `networkMode: 'always'` (QE8); leaving the form by a `beforeRemove` listener on a ref (TR8); a timeout is an unknown outcome — lock, same payload, same key (TR13).
- [ ] **Task 8 — tests and gates** (AC: 2, 5, 10, 15)
  - [ ] 8.1 Stubs call the real `t()` for every new copy key ([[feedback_stub_must_call_not_transcribe]]); the I11 scan with its one allow-listed key; the fence (`PARIWAR_WRITERS`) and the door pin (unchanged); `login-wall`; microcopy; `catalog-registration`; `app-link-route-map`; friction-budget (a hand-format, no `--write` — [[project_prettier_not_enforced]]); typed routes generated (`expo start`) and `tsc` run both with and without `.expo/types` ([[project_mobile_typed_routes_worktree]]).
  - [ ] 8.2 `ci:local` on a FRESH container; record every attempt.
- [ ] **Task 9 — device pass (run it yourself, record per screen)** (AC: 12, 13; QE11)
  - [ ] 9.1 Rebuild the debug APK first if the native tree is stale. Pixel_9 AVD, Hindi, TalkBack: member login → "Field worker? Sign in here" → sign-in → home → Share (confirm Copy is offered — if not, AC14 records "copy" dropped) → people → plan (a future date accepted, a past one refused) → offline (cold start with the network off, twice) → sign-out → a suspended worker sees the neutral line; maximum font size; 360 dp by `wm size` / `wm density` (reset after).
- [ ] **Task 10 — records at landing** (AC: 14)
  - [ ] 10.1 Written AFTER the fast-forward (the 12.4b / 12.6 precedent): Row 64 dated lines, the epic notes flipped to built, the closure lines in each item's own words, row `review` → `done`.

## Dev Notes

### Current state (what this story changes, what it must preserve)

- ⭐ **2026-12-07 (13-3a):** the "approve route" index writer below is superseded by `-557` (REGISTRATION); the separate worker login by `-558` (one login). For `13-3a`, its own story file v1.2 governs.
- **Today:** the officers' screens (`apps/admin/src/modules/field-workers/`) and routes (`apps/api/src/modules/field-worker/`) exist and are untouched by this story — except, if QE15 = (A), one more HMAC in 13.1a's approve route. The worker has no principal (G1).
- **Changes:** a new principal kind, a new guard, a new route module, three keys, a `users` enum value, a login link table, a worker refresh-token table, (QE15 (A)) a login index table, one visit-plan table, an index on `member_attribution`, a worker session beside the member session on the phone, a role-gated mobile route group, a worker copy namespace, a link on the member login screen.
- **Preserves:** 13.1's lifecycle and its guard (no new column on `field_workers`); `acceptsNewAttributions`; 13.2's registry (append-only), its door's eleven exports and its reach fence (one reviewed `PARIWAR_WRITERS` edit); 13.1a's by-hand read and 13.1b's SMS; the member login, its refresh route and its `signup_continuation`; every member screen's `useSession()` (the member session is untouched); `-522` F3's withheld list; the officers' "Not counted yet" display (`-460`, until 13.8 — KD4).

### Errors (worker routes)

| Status | Code | When |
|---|---|---|
| 401 | `auth.session_required` (existing) | no / wrong-`typ` / expired token (every guard) |
| 403 | `field_worker.not_active` (NEW) | the worker is not `active`, or `users.status` is not `active` — at `otp/verify`, refresh and any route, NEVER at `otp/request` (I1); ONE body, no state, no reason |
| 403 | `authz.forbidden` (existing) | the permission hook refuses (a key the role lacks) |
| 404 | `field_worker.visit_not_found` (NEW) | a `:visitId` that is not this worker's, or does not exist |
| 409 | `field_worker.illegal_transition` (existing, this module's) | a PATCH on a `done` / `cancelled` visit |
| 400 | `request.validation` (existing) | a body that fails its Zod schema (a bad enum, a missing field) |
| 422 | `field_worker.visit_invalid` (NEW) | a date outside QE7's bounds; `met_people` missing on complete or present elsewhere |
| 429 | the member OTP's codes, reused | OTP rate limits (QE4) |
| — | the member OTP's verify codes, reused | wrong / expired / burned code |

Re-read the exact code strings the member OTP uses at Task 0.1 and reuse them; the three NEW codes are the only new ones — never invent a parallel code for a condition that already has one.

### Traps (TR)

- **TR1 — the door and its fence.** The worker's own-code read CALLS the existing `readAttributionCodeForRequest(request, scopeTx, { fieldWorkerId })` — no wrapper, no export-pin edit. The ONE reviewed fence edit: `requireFieldWorkerSession` writes `requestContext.pariwarId`, so its file joins `PARIWAR_WRITERS` (gate (iv)). Do NOT name the registry table, `resolveAttribution` or `attributionCode` anywhere outside the module; the people read queries `member_attribution` by the code the door returned.
- **TR2 — no new column on `field_workers`.** Its guard trigger makes later columns immutable by default; the link table avoids it. A visit event on the lifecycle stream would corrupt `getFieldWorkerStateAt` and the officers' log (G14).
- **TR3 — the worker must never acquire an admin session.** Every session-and-scope-only route (`/districts`, `/notices`, `/notices/seen`, `trustee-lite`, `/whoami`) starts with `requireAdminSession`, so a worker token is a 401 there TODAY. Keep it so: never set `request.session.userId` for a worker, never create an `admin_credentials` row for a worker `users` row; Task 2.3 asserts the 401s.
- **TR4 — `self` matches only an equal self target; a Pariwar grant reaches a self target.** Test BOTH directions; the worker's grant must never be a Pariwar grant.
- **TR5 — one root guard.** `app/_layout.tsx` is the only guard and the member OTP path STARTS A MEMBER SIGNUP for an unknown mobile (G4); the worker login is a separate route and a separate session kind, reached by a visible link; do not detect workers by number.
- **TR6 — the persisted cache is plaintext and drops errored queries.** 7-day `maxAge`, success-only dehydrate: worker data lives in its own snapshot (QE8); worker queries carry `gcTime: 0` so the shared persister never holds them ([[project_query_gctime_blinds_removal_tests]]).
- **TR7 — Fabric `FlatList` empty→populated crash.** Render the empty and loading states OUTSIDE the list ([[project_fabric_flatlist_empty_populated_crash]]).
- **TR8 — never `usePreventRemove`.** Use a `beforeRemove` listener on a ref ([[project_use_prevent_remove_fabric_pop_crash]]).
- **TR9 — never route to `'/'`.** It resolves to `(claim)/index`; give the worker group an explicit index and go home by its path ([[project_expo_router_slash_resolves_to_claim_index]]).
- **TR10 — a fresh sign-in leaves two Homes.** Per-mount effects run twice; the session-start audit is SERVER-side at OTP verify, never a mount effect ([[project_fresh_signin_stacks_two_homes]]).
- **TR11 — TalkBack drops an identical announcement.** Only `lib/announce.ts`; prove with `uiautomator events` ([[project_talkback_drops_identical_announcement]]).
- **TR12 — Tamagui `Button`.** `noTextWrap` + your own `Text`; pass `accessibilityState={{ disabled }}` explicitly ([[project_tamagui_button_text_one_line]], [[project_tamagui_disabled_a11y_state_stale]]).
- **TR13 — a timeout is an unknown outcome.** Lock the form, retry the same payload with the same key; `CallTimeoutError` ([[feedback_timeout_is_unknown_outcome_not_failure]]).
- **TR14 — microcopy gates.** `field_worker.json` is not in `copy_globs`; add the new namespace. The admin gate fails "report" / "receipt" / "invoice" / "passbook" — and any new admin text this story adds (none planned).
- **TR15 — every HMAC is a KMS audit row under a global lock.** The login lookup's HMAC count is QE15's choice (one under (A) / (B), N under (C)); QE15 (A)'s backfill must batch its audit ([[project_kms_audit_per_hmac_global_lock]]).
- **TR16 — idempotent writes.** COMMIT then `recordResult` ([[project_idempotent_write_handler_shape]]).
- **TR17 — IST vs UTC.** `planned_on` is judged against the DB's IST date; tests read `today` from the DB ([[project_ist_vs_utc_test_date_window]]).
- **TR18 — Fastify.** Rate-limit pre-handler order, `onSend` double-send, empty JSON body 400 ([[project_rate_limit_prehandler_hook_order]], [[project_fastify_onsend_doublesend]], [[project_fastify_empty_json_body_400]]).
- **TR19 — clamp every `.limit()`;** the people list is paged, with a hard cap.
- **TR20 — an OTP is "text to a field worker".** `-518` makes any OTHER text its own question; this story reuses login template 15 unchanged (typed, NOT yet DLT-registered — Row 30) and says so in PQ-K's told line; the channel is the PRD's canonical OTP channel (§0 edge 3). If DLT rejects the wording, that is a go-live matter ([[project_dlt_only_approved_text_is_delivered]]). Any text that tells a worker the app EXISTS or how to install it is a NEW text and `-518`'s own question — not built here (KD11).
- **TR21 — branded ids are lower-case** (`uuidBrand`); a UUID-case finding is false ([[project_branded_ids_lowercase]]).
- **TR22 — spec edits reach Tasks.** If a QE answer changes an AC, edit the Task that carries it in the same commit ([[feedback_spec_edits_must_propagate_to_tasks]]).
- **TR23 — an added enum value cannot be USED in the transaction that added it.** The migrator runs every pending file in ONE transaction, so `0231` holds only `ALTER TYPE … ADD VALUE` and nothing in `0232` — no CHECK, default, insert or seed — names `'field_worker'` (55P04; the 0146 / 0203 practice). Write any CHECK as `identity_type = 'admin'` → …, never `= 'field_worker'`.
- **TR24 — `users.identity_type` DEFAULTs to `'admin'`.** Every worker insert sets it explicitly; a test pins that a worker's `users` row is `field_worker`.
- **TR25 — reuse intent `'login'` in `member_auth_otps`.** A new intent falls into `requestOtp`'s 3-minute step-up TTL while template 15 says "Valid 5 min". The worker-class blind index cannot collide with a member's.
- **TR26 — no `aud` is checked anywhere.** Isolation is by `typ`: the member guard accepts only `typ === 'access'`, so a worker token with `typ: 'field_worker_access'` is refused there and needs no new signing key.
- **TR27 — the member `session` must stay member-only.** `loadSession()` drops a session without `memberId`, and ~80 screens read `session.memberId`; never put a worker in it.
- **TR28 — two first verifies at once.** Insert the link with `ON CONFLICT (field_worker_id) DO NOTHING` and re-read inside a SAVEPOINT; a bare 23505 aborts the transaction ([[project_domain_limit_clamp_and_savepoint_retry]]).
- **TR29 — member-only root effects.** `syncAppLanguage` and its `AppState` listener call a member endpoint keyed on `memberId`; a worker session must not reach them (the failure would be swallowed, and wrong).
- **TR30 — the guard races the code-entry screen.** The guard exempts only `(auth)/otp`; the worker OTP screen is either added to the exemption (and navigates itself) or never navigates (the guard does) — exactly one of them ([[project_expo_router_guard_race]]).

### Carried to other owners (KD)

- **KD1** — a rupee figure, "pending / earned", the day-31 case, the rate, what an ending does to earned money → **13.5** (Panel's, `-522` "does NOT cover").
- **KD2** — FR-53's push to the worker → a new row after `13-3b` (QE9); the "no longer reachable" flag → **13.6**.
- **KD3** — the officers' per-person REPORT (`-522` F3) → **13.4**; it does not authorise a worker view.
- **KD4** — the officers' "members onboarded: Not counted yet" (`-460`, until 13.8) — Part B's index now makes a count computable; OBSERVATION only, the display stays as ruled.
- **KD5** — Story **13.9** needs `13-3a` AND `13-3b` if QE1 (B) (it builds `-516` Q3 A, Part B's view); its create-story must RE-OPEN the sign-in factor, because it carries other people's PAN, masked Aadhaar and selfie over QE4's one-factor session. Story **13.4** needs `13-3a`.
- **KD6** — UX-DR48's claimant-visit scheduler and 6.7's deferred ground-inspection dispatch have **no owner** (observation, not a plan). Both concern the claim's INSPECTOR (a District or Block Admin, who already conducts inspections — G25), NOT a field worker; neither belongs to Epic 13.
- **KD7** — the high-contrast toggle (UX-DR68), offline visit notes (UX spec) — no owner.
- **KD8** — counsel's list (data processor; privacy-policy notice; the form's purposes; retention).
- **KD9** — the worker's full-number reveal → deferred-work PQ3a (QE10); NO owner row — observed, not planned. Row 57 (b2) does not wait on it (`-503`).
- **KD10** — row **13-1e** (the 8-year removal) must also reach this story's `users` row, login link, refresh tokens, QE15 (A)'s index row and visit plans — a dated line under 13.1e in `epics.md` (Task 0.6).
- **KD11** — telling a worker the app exists / how to install it: a NEW text to a field worker, `-518`'s own question; no owner.
- **KD12** — PQ2's worker views (13.1d C2: a move request's answer; 13.1f C5: an appeal's outcome and the earlier-record link) — built only if the Panel rules PQ2 (B) / (C); then a later row.

### Testing standards

- vitest; live-DB suites against a FRESH container (`ci:local`); a killed `ci:local` means a rebuilt container ([[project_live_db_test_gotchas]]). The fence lives in `apps/api`'s unit suite — run it after any door or kind edit ([[project_source_fence_lives_in_api_unit_suite]]).
- Contracts tests sit outside `tsc`: a new required field breaks fixtures ([[project_contracts_tests_outside_tsc]]). A domain package can never call a contracts helper — pin by a contracts test ([[project_contracts_domain_bundle_boundary]]).
- DB clock ties: compare in SQL ([[project_db_clock_ordering_tests_tie]]); EXPLAIN proofs need enough seeded rows ([[project_explain_index_cond_single_element_trap]]).
- Mobile: vitest in node under `tests/unit`; jsdom keeps disabled focus ([[project_jsdom_disabled_button_keeps_focus]]); prove focus and announcements in the browser / on the device.
- Known livedb failures and CI flakes ([[project_known_livedb_test_failures]], [[project_ci_flakes_seen_2026_12_02]]) — re-run only the failed job and record every attempt.

### Project Structure Notes

- New: `apps/api/src/modules/field-worker-self/`, the NEW directory `packages/domain/src/member-attribution/`, `packages/domain/migrations/0231_*.sql` + `0232_*.sql`, `apps/mobile/app/(field-worker)/field-worker/…`, `apps/mobile/app/(auth)/field-worker-login.tsx` + `field-worker-otp.tsx`, a future-date parser in `apps/mobile/lib/`, `createFieldWorkerClient` in `packages/api-client/src/`, `packages/i18n/locales/{hi,en}/field_worker_app.json`.
- Edited: `apps/mobile/lib/session.ts`, `session-context.tsx`, `app/_layout.tsx`, `(auth)/login.tsx`, `(auth)/otp.tsx`, `+not-found.tsx`; `packages/i18n/src/catalog.ts`; `microcopy.yaml`; `apps/api/tests/unit/attribution-code-reach-fence.test.ts` (`PARIWAR_WRITERS`); `apps/api/tests/integration/login-wall.spec.ts`; `apps/api/src/plugins/jwt/index.ts` (the claims union); `apps/api/src/audit/audit-sink.ts` (the event union); the RBAC role / catalog files and their pinning tests; if QE15 (A), 13.1a's approve handler.
- NOT created: `apps/admin/src/modules/field-worker-dispatch/` (the reserved name stays unused — QE2 (A)).
- Variance: the epic calls the app "a mobile-first admin app"; it lives in the member app's binary behind a role-gated group (QE2). ARCH's `apps/admin/modules/field-worker-dispatch/` sketch is superseded by Task 0.3.

### References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 13 intro; Story 13.3 and its INHERITED blocks (13.2 C5, 13.1 C1 / C8, 13.1a C3 / C5); Stories 13.1–13.2, 13.4–13.9]
- [Source: `_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md` — FR-53, FR-81–87]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — §2.3; the surface table row "Field-worker dispatch"; offline §4.5a]
- [Source: `docs/adr/ADR-0009-admin-authentication.md` (ratified) — the scope check of §0 edge 2]
- [Source: UX specification (`ux-design-specification.md`) — UX-DR48, UX-DR68, field conditions, device floor, §8 touch targets, the journey appendix UJ-5]
- [Source: `.decision-log.md` — `2026-06-21-059`, `-441`–`-443`, `-446` / `-447` (13.1a AD7), `-454`, `-459`, `-460`, `-464`, `-465`, `-482`, `-483`, `-494` (DL13, DL14), `-502`, `-503`, `-515`–`-518`, `-522` (F1, F3), `-523`]
- [Source: `_bmad-output/planning-artifacts/trustee-panel-told-2026-11-25-3-13-identity-check-as-built.md` §1; `docs/launch-gate-inventory/dlt-template-requests-6-19.md` (template 15)]
- [Source: `_bmad-output/implementation-artifacts/deferred-work.md` — 13.1 C1 / C3 / C8, 13.1a C3 / C5, 13.1d C2 / C4, 13.1f C5, 13.2 C5 / D2, PQ3a]
- [Source: stories `13-1a-…`, `13-2-…` (door, fence, key and scope patterns), `12-3-…` / `3-16a-…` (mobile traps)]
- [Source: `docs/launch-gate-inventory/inventory-roster.md` — Rows 30, 32, 48–53, 57, 63]

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List

### Change Log

- **v1.0 — 2026-12-06 — CREATED** by `bmad-create-story 13.3` on `story/13-3-field-worker-mobile-first-dispatch-app-field-worker-dispatch-scheduler` in its own worktree, cut from `origin/main` `4001696e`. Three read-only research passes plus hand re-reads (G-marks). QE1–QE14 PROPOSED (ASKs: QE1, QE2, QE4, QE5, QE6, QE9, QE10); PQ1, PQ2, PQ-K planned (not written, not sent). Row `13-3-…` backlog → ready-for-dev. No code.
- **v1.1 — 2026-12-06 — VALIDATED** (`bmad-create-story validate 13.3`): four fresh-context read-only verifiers at `4001696e` (server + auth; governance; the mobile client; adversarial + the footgun catalogue + the checklist); the author re-checked each CRITICAL and most HIGH findings against the code or the record; BigDev: *"al"* (apply all) — 39 findings applied. Headline: the login lookup is impossible as written (the worker's mobile index is keyed per Pariwar) ⇒ **QE15 (ASK)**; the session's life (refresh / logout / one session per phone) ⇒ **QE16 (ASK)**; isolation by `typ`, not `aud`; G9 corrected (`users` has no email; `identity_type` DEFAULTs to `admin`); migration split `0231` (enum alone) / `0232`; the guards answer 401 and every session-only admin route needs an admin cookie (TR3 / I4 rewritten); the existing door function serves "my code" (no wrapper) and the fence's `PARIWAR_WRITERS` is the one pin edit; ADR-0009 (ratified) added to §0 edge 2 with a STOP; PQ1 (A) narrowed to exactly `-516` Q3 A's three steps (the join date becomes (A′)); the fee step's words (`not_paid_optional`, judged at Submit); PQ2 widened to the move-request answer and the earlier-record link (13.1d C2, 13.1f C5); PQ-K gains a told line correcting the 2026-11-25 note §1; the split re-points 13-9 to 13-3a + 13-3b and 13-4 to 13-3a, with a STOP; the OTP template is typed, NOT DLT-registered; Row 64 trimmed to legs no row owns (dated lines under Rows 30 / 32, 48 (i), 53 (a)); the mobile session kept member-only with a separate worker session; `parseDisplayDate` rejects future dates (a new parser); a worker on the member login starts a member signup (a visible link instead); offline defined without a network signal and held in its own snapshot; the visit rules table; the audit model on the module's `withCompensatingAudit` precedent; an errors table; TR23–TR30; KD10–KD12. 13.1c CR34 removed (closed). The patch diff was then reviewed by a fifth fresh-context reader (11 findings, all applied: the neutral 403 is NEVER at `otp/request` (I1 vs I2); the errors table re-based on the API's real codes, three marked NEW; the select-Pariwar route named and allow-listed; logout guarded; the split table carries 6a, 14 and QE15's Part-A work; G23's reason corrected — the worker DOES hold a grant in their Pariwar, so the admin-session floor alone keeps them out; the fee marker confirmed in code and `JOINING_EVENT_TYPES` named; stale headers; two quote labels). Row stays ready-for-dev. No code.
- **v1.2 — 2026-12-06 — Task 0.2 ANSWERED.** BigDev answered the nine ASKs and the ADR-0009 reading in three question dialogs, every one the recommended option (verbatim table under "Build decisions"): QE1 split, QE2 member mobile app, QE4 OTP, ADR-0009 "not admin access" (edge-2 STOP not fired; no Panel question on it), QE15 separate login index, QE16 one session per phone, QE5 counts only, QE6 the worker's own visit plan, QE9 carry both by name, QE10 not here; QE3 / QE7 / QE8 / QE11–QE14 accepted as a set. Consequence: this file is the PARENT record — it stops after Task 0.4; Tasks 1–10 are built in 13-3a / 13-3b / 13-3c per the split table. Next: Task 0.3, the author-commit (>= `-554`), committed alone. Row stays ready-for-dev until Task 0.4 mints the three rows. No code.
- **v1.3 — 2026-12-06 — Task 0.3 DONE.** Author-commit `2026-12-06-554` committed ALONE (`e89e5f5a`); records: dated notes in `architecture.md` at §2.3's "Vikram-class" clause and at the surface row "Field-worker dispatch" (no word of either edited); the decision is cited in the status line and the Build-decisions heading. Next: Task 0.4 (rows 13-3a / 13-3b / 13-3c, re-pointing 13-9 and 13-4, roster lines and Row 64). No code.
- **v1.4 — 2026-12-06 — Task 0.4 DONE** (under `-554`): rows `13-3a` / `13-3b` / `13-3c` minted (`backlog`) with `epics.md` Stories 13.3a / 13.3b / 13.3c and a SPLIT note under 13.3; 13-4 → after `13-3a`, 13-9 → after `13-3a` + `13-3b` (dated notes); this row → `in-progress` as the parent record. Roster Row 64 `field-worker-app-go-live` minted with four legs ((a) PQ1, (b) and (c) counsel / the form, (d) landed) — the v1.1 list's "PQ-K confirmed" and "QE4 recorded" dropped as duplicates; dated lines under Rows 30, 32, 48 (i), 53 (a). Ledger 2026-12-06g. Next: Task 0.5 (the Panel note, written not sent; Hindi drafts to BigDev first) and 0.6. No code.
- **v1.5 — 2026-12-06 — Task 0.5 DONE (WRITTEN, ⛔ SENT).** The Panel note `trustee-panel-routing-note-2026-12-06-13-3-field-worker-app.md`: Q1 / Q2 / Q3 (= PQ1 / PQ2 / PQ-K) and told lines T1–T4 (T3 is new: `-554` item 4's reading of ADR-0009, told with its cost so the Panel may object). Hindi drafts (the fee, identity and contribution steps; the neutral refusal) await BigDev's read. Ledger 2026-12-06h. Next: Task 0.6. No code.
- **v1.6 — 2026-12-06 — Task 0.6 DONE; Task 0 COMPLETE; Status → done (the PARENT record).** BigDev read the note's Hindi lines: *"Hindi lines are fine"* (recorded in the note's owed item (1); the not-yet-Submitted fee line left as written). `epics.md` variances under 13.3 + lines under 13.1e and 13.6; `deferred-work.md` eleven dated lines (see Task 0.6). Row `13-3` → `done`; rows `13-3a` / `13-3b` / `13-3c` stay `backlog` for their own create-story. Ledger 2026-12-06i. No code.
- **v1.7 — 2026-12-06 — a premise corrected.** BigDev: *"they are different people"* — the field workers who bring in members are not the people who visit a family for claim verification. New G25 (claim visits are District / Block Admins', `claim.conduct_ground_inspection`, built by 6.7 / 6.17; 13.1's G17 / C8 "second job" premise WITHDRAWN); the opening paragraph, G15, QE6 (B) and KD6 say the claimant-visit scheduler is about INSPECTORS. Dated corrections: `deferred-work.md` 13.1 C8 (this story's line rewritten; the item's own text kept), `epics.md` (the 13.3 variances; a note at the inherited C8), 13.1's G17, and the ground-inspection loop-node doc. Decision `-554` item 8 is neutral (it names the scheduler's purpose and leaves it unbuilt) and is not changed. Ledger 2026-12-06j. No code.
- **v1.8 — 2026-12-06 — LANDED and RULED.** **Landed:** the 13.3 records (v1.0–v1.7, decision `-554`, rows 13-3a/b/c, Row 64, the note) on `main` by fast-forward — PR #377, `4001696e..b1313203`, 11 commits, SHAs unchanged, `scripts/land.sh 377`; `ci.yml` 41/41 on the PR at `b1313203` (run `47680323736`, attempt 1). The earlier tip `e7135b58` (run `47676321891`): attempt 1 red on `test` only — `wa-signup-step-render.test.ts` AC8 (iOS) announce, the known flake `3.16a-CF1`; attempt 2 green 41/41. **Ruled:** the Panel note — `2026-12-06-555` (Trustee-ratified, DR + KB): Q1 B with the join date for four calendar months, then A′; Q2 A; Q3 A; BigDev's readings (four months from Submit; the name from code entry before Submit — gated; the fee words accepted as put; the sign-in stays OTP). Dated pointers at the Policy meaning, the Panel questions, I6, I7 and AC7. Ledger 2026-12-06k. No code.
- **2026-12-07 — the ruling LANDED.** Decision `2026-12-06-555` and its records on `main` by fast-forward — PR #378, `b1313203..0d278f28`, 2 commits, SHAs unchanged, `scripts/land.sh 378`; `ci.yml` 41/41 on the PR at `0d278f28` (run `47685546387`, attempt 1). `main`'s own run for the PR #377 landing (`b1313203`, run `47683797015`): 41/41. `code-escrow-mirror` red on `b1313203`, as on every `main` push (its secret is unset — pre-existing). `main`'s own run for `0d278f28` (run `47688243489`): 41/41; `code-escrow-mirror` red there too, same cause. Ledger 2026-12-07a. No code.
- **2026-12-07 — a follow-up Panel note WRITTEN, ⛔ SENT:** `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-07-13-3b-name-before-submit.md` — whether the worker's app names a person who entered the code but has not pressed Submit, and for how long (A: from code entry, four calendar months — suggested, BigDev's reading of `-555`; B: no name before Submit — as built until ruled; C: not listed before Submit). The deciding fact: an unfinished registration is never removed on its own (only its ID photos, after 30 days). Gates Row 64 (a)'s open half. Ledger 2026-12-07b. No code.
- **2026-12-07 — the follow-up note SENT** (BigDev: *"panel note sent"*; the channel and the time not recorded). It was committed at `270ca727`; the E4 commands were run after sending, on that commit, and all eight returned results. Dated lines: the note's status, roster Row 64, the `epics.md` 13.3b ruling block. Awaiting the ruling; until then the name before Submit stays switched off in production. Ledger 2026-12-07c. No code.
- **2026-12-07 — the follow-up RULED.** Decision `2026-12-07-556` (Trustee-ratified, DR + KB; *"Q1 option A"*), committed alone (`57ac60f2`): before Submit, the worker sees the name once recorded, for four calendar months from the day the code was entered; on Submit, `-555`'s window. BigDev's reading of `-555` confirmed. Dated lines: the note's ruling block, the decision pointer (PQ1 ruling) and AC7, roster Row 64 (a) MET, the `epics.md` 13.3b block, the `13-3b` row comment. Ledger 2026-12-07d. No code.
- **2026-12-07 — the follow-up note and its ruling LANDED** *(recorded LATE, 2026-12-09, from the unpushed local commit `48c0b9a2` of this story's worktree — it never reached `main`)*. `270ca727`, `1ab97300`, `57ac60f2` (decision `2026-12-07-556`), `d113a879` on `main` by fast-forward — PR #379, `117767aa..d113a879`, 4 commits, SHAs unchanged, `scripts/land.sh 379` (dry run first, every check passed); `ci.yml` 41/41 on the PR at `d113a879` (run `47783063595`, attempt 1). `main`'s own run for `d113a879` (run `47788398554`): 41/41. `code-escrow-mirror` red on `d113a879` (run `47788398449`), as on every `main` push (its secret is unset — pre-existing). Ledger 2026-12-09k (the original letter 2026-12-07e collided with Story 13.3a's creation line already on `main`). No code.
