---
baseline_commit: 4898bfcb3
---

# Story 14.13: The Migrations Run on a Real Database `[CORRECTIVE]`

Status: review

**Decided:** the row, and that it comes before the first deployment (code review of 14.9); DL1 to DL4, all as proposed (BigDev, `2026-12-31-764`); DL4 is built in its narrower form (the dated line on `-764`, from the validation). Nothing is open. No question for the Trustee Panel.

<!--
v1.0 (2026-12-31) - CREATED by bmad-create-story 14.13 at 4898bfcb3 (= origin/main, fetched the same day), worktree .claude/worktrees/14-13-migrations-real-db,
branch story/14-13-the-migrations-run-on-a-real-database, no upstream: push the first time with an explicit refspec. No node_modules yet: `pnpm install` in the worktree first. Not validated.
v1.1 (2026-12-31) - DL1 to DL4 answered, all as proposed (-764, committed alone). F12 is written into deferred-work. Not validated.
v1.2 (2026-12-31) - VALIDATED: 12 findings, all applied (BigDev: "all"; dated line on -764, committed alone, 67f9630a8). Read at 8c1fa1600; origin/main had moved 16 commits (Story 2.8 landed,
feb2a1d69), none of them in a file of this story. Three more trials on twt-test (F14: both forms of the guard over all 272, and side by side on a later migration; F15); their scripts are in ~/v1413 (census.mjs, census-narrow.mjs, runc.mjs, go.sh, go2.sh,
go3.sh), the create pass's in ~/t1413. ⛔ Not tried in v1.2 either: the api under a deployment's login, anything against Cloud SQL. One pass; a second reader then read the changes (8 points, all applied).
NUMBERS, seen 2026-12-31 on every local and fetched branch: decision id: -764 is this story's (-763 was taken by another branch the same evening) | migration: NONE (0276 is 13.9a's) | permission key, flag, event type, ADR, roster row: NONE. Re-take before writing one.
"Tried" = run on the test server twt-test, 2026-12-31, in throwaway containers (postgres:16.16-alpine, removed afterwards), with this commit's migration folder and drizzle's own migrator called as
scripts/migrate.ts calls it (drizzle-orm 0.45.4; the repo has 0.45.2). The "deployment login" was shaped after Google's page on database users: a login with CREATEROLE and CREATEDB, member of a role
`cloudsqlsuperuser` that owns the database; no superuser, no BYPASSRLS; no role `twt_dev_app` in the cluster. ⛔ Nothing was tried against Cloud SQL itself.
"Read" = read in the file or the page named. The trial's scripts are on the server in ~/t1413 (shape.sql, fix.py, run.mjs, go.sh, go2.sh, go3.sh).
-->

## Story

As the **operator**,
I want the database migrations to run under the login a deployment has,
so that a new database can be made at all.

## What was found

| # | Fact | How known |
|---|---|---|
| F1 | ⛔ **Under a deployment's login the migrations stop at `0002`,** at `ALTER ROLE twt_app NOBYPASSRLS`: *"Only roles with the BYPASSRLS attribute may change the BYPASSRLS attribute"* (42501). Postgres refuses the statement even when it changes nothing. `CREATE ROLE … NOBYPASSRLS`, a few lines above it, is allowed | Tried |
| F2 | ⛔ **The next stop is `GRANT twt_app TO twt_dev_app`:** only the development database has that role. Terraform names the login `twt_<env>_app` | Tried in 14.9; `modules/cloud-sql/main.tf` read |
| F3 | **Those two are the only stops.** With both repaired in `0002`, all 272 migrations run under the deployment login, and the result is the same as in development: no difference in 21,651 lines of schema (owner names aside), and the same one seeded row | Tried |
| F4 | **The repair changes nothing where the migrations already ran.** The migrator compares only the date of the last applied migration, ⛔ not the file's hash. On a development database made by the old file, the new one is not run again; a new development database gets the same schema and the same memberships as before | Tried |
| F5 | **All pending migrations run in ONE transaction.** When one fails, nothing of any of them stays, the roles included. Only an empty `drizzle.__drizzle_migrations` is left, which does no harm | Tried |
| F6 | **The login that made `twt_app` may give itself the right to switch into it:** `GRANT twt_app TO CURRENT_USER`. After that `SET LOCAL ROLE twt_app`, which every request does, works. `SET ROLE twt_service` stays refused | Tried |
| F7 | ⚠ **Roles belong to the whole database server, not to one database.** A second, different login that runs the migrations into another database of the same server is refused at `GRANT twt_app` (*"Only roles with the ADMIN option…"*). The same login may make a second database | Tried |
| F8 | ⛔⛔ **A LATER migration that changes stored data does nothing, and says nothing.** The tables force row security on their owner too. On a table with one row: `UPDATE` under the deployment login answers `UPDATE 0`; no error. In development and CI the login is a superuser, so the same migration works there. Nine migrations so far have an `UPDATE` of stored rows (0093, 0114, 0153, 0154, 0155, 0168, 0176, 0237, 0272); two more fill a table from stored rows with `INSERT … SELECT` (0035, 0076) and would fill nothing; and a migration's own check that READS rows finds none and passes (0238 counts rows of `clause_versions`). On an empty database none of it matters | Tried (a table made for it: the `UPDATE`, and a check that passes although the row it looks for is there); the files read |
| F9 | **`row_security = off` turns that silence into an error** (*"query would be affected by row-level security policy"*), and a migration that means it writes `ALTER TABLE … NO FORCE ROW LEVEL SECURITY` before its change and `FORCE` after it. ⚠ It cannot be on for an EMPTY database: the old migrations then stop at the foreign key of `pariwar_passport`. Nor can it be set for a whole run: F14 | Tried, both |
| F10 | **The queue's schema:** the deployment login can make `pgboss` without any grant, because it is a member of the role that owns the database. The service login cannot, until `GRANT CREATE ON DATABASE … TO` it | Tried; ⚠ that Cloud SQL's databases belong to `cloudsqlsuperuser` is assumed |
| F11 | ⛔⛔ **The deployment login cannot make the service login that the papers ask for.** They want one with `BYPASSRLS`; only a superuser or a login that has `BYPASSRLS` may make one, and Google gives nobody a superuser. Its page lists CREATEROLE, CREATEDB and LOGIN for a built-in user and does not name BYPASSRLS. Whether ANY login on Cloud SQL can make one is not known. This is roster Row 26's, ⛔ not this story's | Tried (the refusal); [Google's page](https://docs.cloud.google.com/sql/docs/postgres/users) read, and again in v1.2 with its pages on data privacy and its release notes: none says who may give `BYPASSRLS` |
| F12 | The login that runs the migrations owns every table. It may switch off the triggers that keep the audit log and other histories unchangeable | Tried |
| F13 | CI never meets any of this: every database job, the image check too, connects as `twt_dev_app`, a superuser | `ci.yml`, `scripts/image-check/` read |
| F14 | ⛔⛔ **With `row_security = off` for the WHOLE run, ordinary migrations stop too.** Each of the 272 was run as if it came later: 122 would have stopped (12 of the last 22), 105 of them only at an ordinary `ADD CONSTRAINT … FOREIGN KEY` to a table with forced row security (236 such statements; `members` and `claims` most often). A new table that points at `members` stopped. **Put only around the statements that read or change rows** (`INSERT`, `UPDATE`, `DELETE`, `MERGE`, `DO`, `SELECT`, `WITH`, `COPY`, `CALL`), through drizzle's own migrator: that new table runs; a later `UPDATE` and a check that reads rows stop and nothing of the run stays; `NO FORCE` and `FORCE` around the change let it through; a superuser and an empty database run as today. Run over all 272 in the same way, this form stops 13 (0035, 0076, 0093, 0114, 0153, 0154, 0155, 0168, 0176, 0187, 0237, 0238, 0272): 12 rightly (F8's), one needlessly (`0187`, a foreign key inside a `DO` block) | Tried (v1.2), both forms |
| F15 | ⚠ **A foreign key added to a table that already has rows is checked against no rows** under a deployment's login, and nothing says so: a row that points at nothing is accepted and the key is marked valid. The narrower stop does not see it. With `NO FORCE` on BOTH tables before it the same statement is refused, as for a superuser; with `NO FORCE` on the changed table only it is refused too, but the other table's rows stay unseen, so a right row would be refused as well (that last part expected, ⛔ not tried). For a new, empty table none of it matters | Tried (v1.2; two tables made for it) |
| F16 | ⚠ **CI's check of the api proves less than it seems.** It signs in as nobody with a wrong password: 401, whether or not the api can read its tables. A login that row security binds gets "no row", not an error (F8's kind). After the migrations the deployment's login is a member of `twt_app` with inheritance, so the rules written for `twt_app` bind it also when it has not switched | `ask-api.mjs`, `probe-api.mts` read; the membership tried; ⛔ the api not run under such a login |

## Build decisions: ANSWERED 2026-12-31 (`2026-12-31-764`; all are the author's)

| # | Question | **Decided** and its cost | Not chosen and its cost |
|---|---|---|---|
| DL1 | Where is it repaired? | **In migration `0002` itself.** Cost: an old migration file is edited, against our habit; allowed here because it has never run in a deployment and existing databases do not notice (F4); the rule itself (`packages/domain/README.md` §3) makes a migration unchangeable only once it ran "past dev". A new migration cannot help: it would come after the stop | B: the operator makes the roles by hand first. No file changes; but steps to forget, and one of them needs a right Google may not give (F11) |
| DL2 | Which login runs the migrations? | **The app's own login, as the papers and the secret have it today.** Nothing more to make, and `0002` gives it the switch into `twt_app` by itself, so the operator's `GRANT` step goes. Cost: the servers' login owns the tables, so someone who breaks into the api could switch off the guards of the audit log (F12). The copy of the audit log outside the database stays | B: a login of its own for migrations. The app's login then owns nothing. A second Terraform login and secret, one grant by hand, and the api must be tried under a login that owns nothing: about twice the work. The repair works for B too, so it can come later; later it also means handing every table's ownership to the new login, by hand (F12) |
| DL3 | How does CI prove it? | **In the image check that exists:** its database is migrated by a login shaped like the deployment's, and the api in it runs under that login. No new CI job. Cost: that the api starts and answers a sign-in that way was not tried (Task 3.4); and the check's sign-in is one with a wrong password, which proves a start and no more (F16) | B: a job of its own that only migrates. Simple; one more job, and the api stays untried under such a login |
| DL4 | A later migration that would silently change nothing (F8) | **`migrate.ts` makes it stop with an error, on every database that already has migrations.** The stop is put around each statement that reads or changes rows, ⛔ not around the whole run (F14; dated line on `-764`). A few lines. Cost: such a migration can pass CI and stop at the staging deployment, where its author adds two lines and tries again; nothing is half done (F5). A foreign key added to a table that has rows stays unchecked (F15): the papers say how to write it | B: only a line in the papers. The first forgotten one leaves wrong data in production, and nobody is told. The whole run under `row_security = off`: about every second ordinary migration would stop at staging (F14) |

## Acceptance Criteria

**A new database**

1. **Given** an empty database, a login shaped like the deployment's (no superuser, no `BYPASSRLS`, with `CREATEROLE`) and no role `twt_dev_app`, **when** `pnpm db:migrate` runs, **then** every migration is applied, in one run and with nothing done by hand before it.
2. **And** that login can `SET LOCAL ROLE twt_app` and cannot `SET ROLE twt_service`; neither role can log in or has `BYPASSRLS`.
3. **And** the checks at the end of `0007`, `0009`, `0011` and `0013` still stop a run when `twt_app` has `BYPASSRLS`. The check at the end of `0002` (for `twt_app` and `twt_service`) stays word for word; in a run it cannot fire: step (2) takes the attribute away (a superuser), or the run stops there with 42501 (a deployment's login; expected from F1).

**Development and CI**

4. **Given** a new development database, **when** the migrations run as `twt_dev_app`, **then** its schema and its role memberships are the same as before this story: `twt_app` AND `twt_service`.
5. **Given** a database migrated before this story, **when** they run again, **then** nothing is applied and nothing changes.

**Later migrations** (DL4)

6. **Given** a database that already has applied migrations, and a login that row security binds, **when** a new migration has a statement that begins with `INSERT`, `UPDATE`, `DELETE`, `MERGE`, `DO`, `SELECT`, `WITH`, `COPY` or `CALL` and reads or changes rows of a table with forced row security, **then** it stops with Postgres's error, nothing of the run stays, and the exit code is not 0.
7. **And** the same migration with `NO FORCE` before the change and `FORCE` after it changes the rows, and the table is forced again.
8. **And** a later migration that only makes a new table with a foreign key to a table with forced row security runs under that login (F14); the first run on an empty database, and every run as a superuser, work as today.

**The proof and the papers**

9. CI's image check migrates as in AC1, checks AC2 and runs the api under that login: it starts, its health check is content, and a wrong password is answered 401. ⛔ That does not show that the api can read its tables under that login (F16): a sign-in with the right password is tried once by hand (Task 3.4a) and what was seen is written down. With `0002` as it was, the check fails (tried once, written down).
10. The operator's papers no longer say that the migrations do not run. They say which login runs them, and what F7, F8, F11 and F15 mean for the operator. ⛔ They still say that the first deployment cannot be made: row `14-12` and Row 26 are open.

**Policy meaning (AI-10-1):** no condition on a member's benefit is added or changed. **Both directions (AI-11b-6):** no detection or matching pattern is changed.

## Tasks

- [x] **Task 0: before code**
  - [x] 0.1 DL1 to DL4 answered, all A (`2026-12-31-764`, committed alone).
  - [x] 0.2 Fetch, rebase, `pnpm install`. Look again at `0002`, `migrate.ts` and `scripts/image-check/`: row `14-12` will change `check.env` too, and Story 5.15's branch changes `infra/dokploy/compose.yaml`, which the check is laid over. Seen 2026-12-31: `main` had moved (Story 2.8), in none of this story's files; the ledger letter of this story's creation is also held by Story 7.25's branch (the later lander takes another).
- [x] **Task 1: `packages/domain/migrations/0002_events-log-rls.sql`** (AC1 to AC5; DL1, DL2)
  - [x] 1.1 Step (2): run each `ALTER ROLE … NOBYPASSRLS` only when `pg_roles.rolbypassrls` is true, in one `DO` block. ⛔ Do not drop it: where somebody set the attribute, it must still be taken away, or the run must stop.
  - [x] 1.2 Step (3): `GRANT twt_app TO CURRENT_USER;` then a `DO` block: if `twt_dev_app` exists, grant it `twt_app` and `twt_service`, as today. ⛔ Never `twt_service` to a deployment's login.
  - [x] 1.3 Keep the `--> statement-breakpoint` marks and step (5). ⛔ No change to the `CREATE POLICY` lines, `meta/_journal.json` or the snapshots. Rewrite the header's points 2 and 3, and say there that this file was edited, when and why that was safe (F4).
  - [x] 1.4 `pnpm turbo run db:check` and `pnpm schema:check` stay green.
  - [x] 1.5 AC3, once on the server, written down: in a cluster where a superuser gave `twt_app` the attribute `BYPASSRLS` beforehand, a deployment's login stops at step (2) of `0002`.
- [x] **Task 2: `packages/domain/scripts/migrate.ts`** (AC6 to AC8; DL4)
  - [x] 2.1 When `drizzle.__drizzle_migrations` exists and has a row: read the migrations with drizzle's own `readMigrationFiles`, put `SET LOCAL row_security = off` before and `SET LOCAL row_security = on` after each statement that begins, after its comments, with `INSERT`, `UPDATE`, `DELETE`, `MERGE`, `DO`, `SELECT`, `WITH`, `COPY` or `CALL`, and hand the list to drizzle's own `db.dialect.migrate(…, db.session, config)`: one transaction, the same table, the same hashes (Dev Notes). Otherwise call `migrate()` as today: on an empty database the wrap would stop the 13 old migrations of F14. ⛔ Not `row_security = off` for the whole run or the connection (F14). When a statement still begins with `--` or `/*` after its comments were taken off, stop with an error of our own: it would otherwise run without the wrap and say nothing. A comment says why.
  - [x] 2.2 To test it, the work must be callable with a folder and an address, and importing the file must not start a run. Keep `pnpm db:migrate`, its log lines and exit codes.
  - [x] 2.3 When the error is 42501 and speaks of row-level security, add one line that names the way out (AC7).
  - [x] 2.4 A live spec in `packages/domain/tests/integration/`: a database and logins of its own with random names, dropped afterwards; a temporary folder with small migrations of its own. Cases: AC6 with an `UPDATE` and with a check that reads rows (after the stop: the row is as before, an earlier statement of the same migration left nothing, no new line in `drizzle.__drizzle_migrations`), AC7, AC8's new table with a foreign key to a forced table, the empty database, a superuser. Run once with the wrap taken out (the `UPDATE` then answers nothing and the case must fail) and once with the whole run under `row_security = off` (the new table must then stop); write both down, and call a case proven only if it was run that way. ⛔ Not the real folder: in CI's cluster `twt_app` was made by the superuser, so a second login is refused there (F7). The real folder is Task 3's.
- [x] **Task 3: the image check** (AC1, AC2, AC9; DL3)
  - [x] 3.1 `compose.check.yaml`: the cluster's superuser gets another name, so that no `twt_dev_app` exists; a small mounted start script makes the owner role, the deployment login and the database, as in the trial's `shape.sql`. The health check follows.
  - [x] 3.2 `check.sh`: migrate as the deployment login. Then ask the database: may it switch into `twt_app`, not into `twt_service`; is it no superuser. ⚠ `| tail -1` hides why a migration failed: show the error.
  - [x] 3.3 `STAND_IN_DATABASE_URL` (the app's address, from the stand-in for Google) becomes the deployment login. `SERVICE_DATABASE_URL` and `PUBLIC_DATABASE_URL` stay the superuser's, with a comment: their logins are Row 26's and row `14-12`'s.
  - [x] 3.4 Run `check.sh` for all four images on the server. ⚠ If the api does not start or answers the sign-in with 500, find out whether that is this story's (a missing right of the app's login) or Row 26's. ⛔ Do not go back to the superuser without BigDev: that is a finding about the first deployment.
  - [x] 3.4a Once, by hand: a sign-in with the RIGHT password under the deployment login. `check.sh` takes everything down when it ends, the api image holds no `scripts/` folder and no pnpm, and the stand-in for Google loads only inside the image. So: start the database, the migration and the api as `check.sh` does, without its stop; copy `scripts/provision-admin.ts` to `/app/scripts/` in the api container and run it there (`node --import tsx`, with `PROVISION_ALLOW_REMOTE=yes`, `ADMIN_EMAIL`, `ADMIN_DISPLAY_NAME`, `ADMIN_PASSWORD`; the container's own settings are the api's, the stand-in among them); then sign in as `ask-api.mjs` does, with that account. The answer wanted is 200 with `"status":"mfa_required"`. Write down what was seen. ⚠ Whether the script's imports resolve in the image was not tried. If it cannot be done, or the sign-in is answered otherwise: tell BigDev. ⛔ Do not write that the api works under that login (F16).
  - [x] 3.5 Put the old `0002` back once, see the check fail, write down the message.
- [x] **Task 4: the papers** (AC10)
  - [x] 4.1 `infra/dokploy/README.md`: take the migrations out of "four things"; the queue's schema: who can make it, tried (F10); "The database logins": the app's login gets `twt_app` from the migrations when it runs them itself, the `GRANT` is needed only for another login; always the same login for one server (F7); the service login: the app's login cannot make one with `BYPASSRLS` (F11); and the sentence "the api was not run under such a login" becomes what Tasks 3.4 and 3.4a saw.
  - [x] 4.2 `packages/domain/README.md` §12 (it says production's login is `twt_dev_app`, a member of both groups), the comment in `src/policies/_roles.ts`, and in the README's part on migrations: how to write one that changes data (AC7), which statements are stopped (AC6), a foreign key added to a table that already has rows: `NO FORCE` on BOTH tables before it and `FORCE` after it, because nothing stops that one (F15); and the forms that read rows and are not wrapped (`CREATE TABLE … AS`, a materialized view; no migration has one today).
  - [x] 4.3 `deferred-work.md`: close "The migrations do not run for a deployment's login" and W11-CR1.6 when this lands; a dated line under "The queue's schema". ⛔ D9-1.6 stays open.
  - [x] 4.4 Roster Row 26: a dated line with F10 and F11, and the one question to ask a real instance first: `SELECT rolname, rolbypassrls FROM pg_roles WHERE rolname IN ('postgres', 'cloudsqlsuperuser')`. ⛔ No leg moves.
  - [x] 4.5 ⛔ Not `docs/runbooks/deploy.md` or `job-queue-operations.md`: two trustees signed them, and a material change needs their signature again. If a sentence there becomes wrong, tell BigDev.
  - [x] 4.6 F12 is in `deferred-work.md` as 14.13-D1 (DL2 A), with a dated line: the way out also means handing over the tables' ownership.
- [ ] **Task 5: finish**
  - [x] 5.1 On the server ⛔ never on the Mac: the new spec, the domain, events and api suites, the RLS specs, `pnpm lint`, `typecheck`; AC4 and AC5 by comparing `pg_dump --schema-only` and `pg_auth_members` before and after.
  - [ ] 5.2 `bmad-code-review 14.13`; every patch is read by somebody other than its author. The gate is the pull request's CI run, its four image jobs among them: write its number here. ⛔ No `ci:local` on top of it (BigDev, 2026-12-31).

## Dev Notes

### The repair that was tried (F3), as a start

```sql
-- (2)
DO $$ BEGIN
  IF (SELECT rolbypassrls FROM pg_roles WHERE rolname = 'twt_app') THEN ALTER ROLE twt_app NOBYPASSRLS; END IF;
  IF (SELECT rolbypassrls FROM pg_roles WHERE rolname = 'twt_service') THEN ALTER ROLE twt_service NOBYPASSRLS; END IF;
END $$;--> statement-breakpoint
-- (3)
GRANT twt_app TO CURRENT_USER;--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'twt_dev_app') THEN
    GRANT twt_app TO twt_dev_app;
    GRANT twt_service TO twt_dev_app;
  END IF;
END $$;--> statement-breakpoint
```

### The guard that was tried (F14), as a start

```ts
import { readMigrationFiles } from 'drizzle-orm/migrator';

const bare = (s: string) => s.replace(/^(\s|--[^\n]*\n|\/\*[\s\S]*?\*\/)*/, ''); // a statement often begins with comment lines
const READS = /^(INSERT|UPDATE|DELETE|MERGE|DO|SELECT|WITH|COPY|CALL)\b/i;
const migrations = readMigrationFiles(config).map((m) => ({
  ...m, // the hash and the date stay the file's own
  sql: m.sql.flatMap((s) => (READS.test(bare(s)) ? ['SET LOCAL row_security = off', s, 'SET LOCAL row_security = on'] : [s])),
}));
await db.dialect.migrate(migrations, db.session, config); // what drizzle's own migrate() calls
```

Tried as plain JavaScript with drizzle-orm 0.45.4. The repo's version, 0.45.2, makes the same call in `node-postgres/migrator.js` and has the same loop in `pg-core/dialect.js` (read). `dialect` and `session` are hidden in drizzle's types: a small typed cast, with a comment that names that file, so that an upgrade of drizzle is checked against it.

### Traps

1. ⛔ **Giving the app's login `BYPASSRLS` is no repair.** Every request that does not switch its role would then read all Pariwars.
2. ⛔ **`CURRENT_USER`, not a name.** The login is called differently in each environment.
3. **Since Postgres 16** the login that makes a role gets only the right to give it away, ⛔ not the right to switch into it. That is why the grant to itself is needed (F6).
4. **Two databases in one cluster share the roles.** A test that makes or changes `twt_app` disturbs every other test: use a cluster of its own (the image check) or other names (Task 2.4).
5. **`SET row_security = off` does not switch row security off** for a login it binds: it makes the query fail instead of leaving rows out. For a superuser it changes nothing.
6. The image check runs with `env -i` and empties two settings so that no cloud database is touched. Keep that.
7. `scripts/deploy-settings` does ⛔ not read `check.env`: it compares `infra/dokploy/compose.yaml` with what the servers read. A required setting missing from `check.env` is refused by Compose itself when the check runs. Still run `pnpm deploy-settings:test` after Task 3 if `compose.yaml` was touched.
8. ⛔ **Do not widen the guard to `ALTER TABLE`:** every foreign key to a table with forced row security would stop (F14). F15 is for the papers.
9. **`SET LOCAL` needs the transaction** that drizzle's migrator opens; a `SET` on the pool's connection before it would hold for the whole run, and be lost if the pool connects again. The pool keeps `max: 1`.

### What must stay as it is

The two policies on `events_log`, `FORCE ROW LEVEL SECURITY`, every grant, the five self-checks, `resolveConnectionString()` (production takes the address from the secret named in `DATABASE_URL_SECRET_NAME`), and the superuser `twt_dev_app` in development and in CI's other database jobs.

### Files

| File | Change |
|---|---|
| `packages/domain/migrations/0002_events-log-rls.sql` | steps 2 and 3, header |
| `packages/domain/scripts/migrate.ts` | the guard for later migrations; callable from a test |
| `packages/domain/tests/integration/…` | NEW: one spec for the guard |
| `scripts/image-check/` `compose.check.yaml`, `check.sh`, `check.env`, a start script (NEW) | the deployment login |
| `infra/dokploy/README.md`, `packages/domain/README.md`, `packages/domain/src/policies/_roles.ts` (comment) | the papers |
| `deferred-work.md`, `inventory-roster.md`, `sprint-status.yaml` | records |

### From Story 14.9

- A fault under a deployment's login passed every test and was found by hand (`provision:admin`). Its spec, `apps/api/tests/integration/provision-admin.spec.ts`, is the pattern for logins made in a test.
- The server has no Compose plugin and no BuildKit: `docker:cli` does both (`COMPOSE` names the command for `check.sh`).
- Three fresh readers of the patches found this row's fault. Plan for the same.

### References

- [epics.md, Story 14.13](../planning-artifacts/epics.md); [`deferred-work.md`](deferred-work.md): code review of 14-9, W11-CR1.6, D9-1.6
- [`2026-12-31-764`](../../.decision-log.md) (DL1 to DL4); `2026-12-31-759` (row 14-12); roster Row 26 (`jobs-db-role`); checklist family 15 (`_bmad/custom/load-bearing-invariant-checklist.md`)
- ADR-0003 (forward-only migrations; the app's login has no `BYPASSRLS`)
- [Google: about PostgreSQL users and roles](https://docs.cloud.google.com/sql/docs/postgres/users); [PostgreSQL 16: ALTER ROLE](https://www.postgresql.org/docs/16/sql-alterrole.html)

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), `bmad-dev-story 14.13`, 2026-12-31.

### Debug Log References

Everything ran on the test server twt-test (⛔ nothing on the Mac): work folder `~/work-14-13`, containers `twt-14-13-*` (postgres:16.16-alpine), logs `~/14-13-*`, scripts in `~/t1413b`.

**Rebase (0.2):** onto origin/main `976855e96` (18 commits), 5 commits, only the ledgers conflicted; each commit's changed lines and the `-764` entry are the same as before (compared). Old to new: `2c4e829a3` → `336c376f3`, `1712b2d35` → `aec764104`, `8c1fa1600` → `4a5512359`, `67f9630a8` → `eb0d9004c`, `355ab7a7f` → `8ac1d11fd`. The old tip is kept as `backup/14-13-pre-rebase-2026-12-31`. Nothing on `main` touched this story's files; Story 5.15's branch adds 4 lines to `infra/dokploy/compose.yaml`, which this story does not change.

| What | Seen |
|---|---|
| AC1, AC2 | All 272 migrations under the deployment's login in one run, nothing by hand. It holds `twt_app` with the switch, and `twt_service` only to give away. Schema the same as development's, owner names aside |
| AC3, Task 1.5 | `twt_app` given `BYPASSRLS` beforehand: the run stops at `ALTER ROLE twt_app NOBYPASSRLS` (42501, *"Only roles with the BYPASSRLS attribute may change the BYPASSRLS attribute"*), exit code 1, no table left. The checks of `0007`, `0009`, `0011`, `0013`, each run by itself with the attribute set, still raise |
| AC4 | `pg_dump --schema-only` of a new development database, old file against new: the same, 32,356 lines; `pg_auth_members`: the same two rows |
| AC5 | The database made by the old file, run again with the new one: still 272 entries, dump and memberships unchanged |
| AC6, by the real command | A later `UPDATE members …` added to a copy of the package: exit code 1, *"query would be affected by row-level security policy for table "members""*, then the line with the way out; the new table of the same migration is not there, still 272 entries. As `twt_dev_app` the same migration runs |
| Task 2.4, broken on purpose | (a) the wrap taken out: all 11 "stops the run" cases fail, no other; (b) the whole run under `row_security = off`: only the new table with a foreign key fails; (c) the wrap on an empty database too: the first run stops; (d) only the first statement of a piece looked at: only the case with the forgotten mark fails |
| Task 3.4 | `check.sh` for api, jobs, public and admin, built from this tree: all four end with code 0; the api answers a wrong password with 401 under the deployment's login |
| Task 3.4a | The script's imports resolve in the image. The first staff account was made in the api container under the deployment's login, and the sign-in with the right password was answered **200 `{"status":"mfa_required","methods":["webauthn","recovery_code"]}`**. So the api reads its account tables under that login. ⛔ Nothing behind the passkey was tried |
| Task 3.5 | With the old `0002`: *"permission denied to alter role"*, 42501, then `✗ jobs: the migrations do not run for a login that is no superuser`, code 1 |

**Task 5.1, whole suites, each on a database of its own:** domain 746 files, 11,881 passed, 1 skipped (the RLS specs and the new spec among them); api 380 files, 5,355 passed, 2 skipped; events 60 passed; `turbo run lint typecheck db:check` 43 of 43; `schema:check`, `deploy-settings:test` (42), `ci-wiring:test` (29), `microcopy:check`, `friction:check` green. AC4 and AC5: the table above.

### Completion Notes List

- **`0002`** (DL1, DL2): steps 2 and 3 as tried in the story; the header says that and why the file was edited.
- **The guard** (DL4) is in a file of its own, `scripts/apply-migrations.ts`; `migrate.ts` stays the command. With one file, a check "am I started or imported?" that is wrong once would make `pnpm db:migrate` do nothing and end with code 0.
- **Wider than the trial's code in one point:** drizzle cuts a file only at the `--> statement-breakpoint` marks. Where a mark is forgotten, a piece holds several statements, and an `UPDATE` behind a `CREATE TABLE` would have run without the stop. Every statement of a piece is looked at (AC6 speaks of statements). A comment the reader cannot follow stops the run with our own error (Task 2.1).
- **The image check:** the cluster's superuser is `cluster_admin`; `twt_check_app` migrates and is the api's login. `SERVICE_DATABASE_URL` and `PUBLIC_DATABASE_URL` stay the superuser's (Row 26, row `14-12`).
- **Seen on the way:** the api's login made the queue's schema `pgboss` itself (F10).
- **Runbooks (4.5):** `deploy.md` and `job-queue-operations.md` read; no sentence becomes wrong; not touched.
- ⛔ **Not shown:** anything against Cloud SQL; the api under that login beyond its start and the sign-in; jobs under any login but the superuser.
- **Open: Task 5.2**, the code review and the pull request's CI run.

### File List

- `packages/domain/migrations/0002_events-log-rls.sql` (changed)
- `packages/domain/scripts/apply-migrations.ts` (new)
- `packages/domain/scripts/migrate.ts` (changed)
- `packages/domain/tests/integration/migrations/later-migrations.spec.ts` (new)
- `packages/domain/tests/migrations/apply-migrations.test.ts` (new)
- `packages/domain/src/policies/_roles.ts` (comment)
- `packages/domain/README.md` (changed)
- `scripts/image-check/check.sh`, `scripts/image-check/check.env`, `scripts/image-check/compose.check.yaml` (changed)
- `scripts/image-check/inside/deployment-login.sql` (new)
- `infra/dokploy/README.md` (changed)
- `docs/launch-gate-inventory/inventory-roster.md` (Row 26, a dated line)
- `_bmad-output/implementation-artifacts/deferred-work.md`, `_bmad-output/implementation-artifacts/sprint-status.yaml`, this file (records)

## Change Log

- 2026-12-31: created (v1.0). DL1 to DL4 proposed, not answered. Not validated.
- 2026-12-31: v1.1. DL1 to DL4 answered, all as proposed (`2026-12-31-764`).
- 2026-12-31: v1.2, validated; 12 findings, all applied (BigDev: "all"). DL4 is built around the statements that read or change rows, not around the whole run (F14; dated line on `-764`). F8, F9 and F11 longer; F14 to F16 new; a cost added to each of DL1 to DL3; AC3, AC6, AC8, AC9, AC10; Tasks 0.2, 1.5 (new), 2.1, 2.4, 3.4a (new), 4.1, 4.2, 4.6, 5.2; traps 7 to 9; the guard in the Dev Notes. A second reader of these changes found 8 points, all applied; two of them were then tried (the narrower guard over all 272; F15). Still `ready-for-dev`.
- 2026-12-31: BUILT (`bmad-dev-story 14.13`), rebased onto `976855e96`. Tasks 0 to 4 and 5.1 done; 5.2 (code review, pull request) open.
