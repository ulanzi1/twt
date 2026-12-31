---
baseline_commit: 8180aa809
---

# Story 14.9: The Four Images Start, and the Public Pages Are Reachable `[CORRECTIVE]`

Status: ready-for-dev

**Decided:** the row, and that it comes before the first deployment (`2026-12-30-742` item 4 and its dated line); DL1 to DL7, all as proposed (`2026-12-31-753`). Nothing is open. No question for the Panel.

<!--
v1.0 (2026-12-31) - CREATED by bmad-create-story 14.9. Branch story/14-9-the-four-images-start-and-the-public-pages-are-reachable, worktree .claude/worktrees/14-9-images-start, cut from origin/main 8180aa809.
No upstream: push the first time with an explicit refspec.
v1.1 (2026-12-31) - DL1 to DL7 answered by BigDev, all as proposed (-753); row 14-10 minted.
NUMBERS, seen 2026-12-31: decision id next free -754 (-745 to -752 are on other branches) | migration, permission key, flag, event type, ADR: NONE. Re-take before writing one.
"Tried" = run on the test server twt-test, 2026-12-31, in throwaway containers, on 8180aa809: images built from `git archive HEAD` with BuildKit; NODE_ENV=production; Postgres 16 migrated from the repo; Traefik 3.8.3 reading Docker's labels. Google Secret Manager was answered from memory by a preloaded script, MSG91 was an address that refuses, and the admin image was a stand-in. ⛔ Nothing was tried against Google Cloud, Cloudflare or Dokploy.
"Read" = read in the file or the official page named.
The trial's scripts are on the server in ~/t149 (stub.cjs, probe.ts, stack3.sh, hc.sh, pub5.sh); its checkout is ~/work-14-9, its bare repo ~/twt-14-9.git.
-->

## Story

As the **Trust**,
I want every server of the first deployment to start and every public page to open,
so that staff can sign in and visitors can read the site.

## What was found

### The images

| # | Fact | How known |
|---|---|---|
| F1 | ⛔ **None of the three images builds from a clean checkout.** api: `packages/edge` and `packages/queue` are not in its `COPY` list. jobs and public: no `.npmrc`, so `@twt/domain` does not find `zod` (14.8's F5) | Tried |
| F2 | ⛔ **The api's start command names a file that does not exist:** `apps/api/dist/index.js`. The build writes `dist/src/index.js` | Tried |
| F3 | ⛔ **Copying `node_modules` in is not enough. The built files cannot run, for three reasons, one behind the other:** (a) every workspace package's `main` is `./src/index.ts`, so Node opens TypeScript source and stops at `./db.js`; (b) with `main` pointed at `dist`, it stops at `app-link-paths.json`: a JSON import without `with { type: 'json' }` (`contracts` and all of `i18n`'s word files, which the phone app imports too); (c) `capabilityBarPath()` and `fr100ConfigPath()` climb four folders: right from `src`, wrong from `dist`. There the feature-flag list is not found, and the second one fails SILENTLY to a shorter list | Tried; (c)'s silence read |
| F4 | **From the source, with `tsx` (what `pnpm dev` runs), both servers start in production mode:** jobs answers `/health` after 8 to 9 s, the api after 10 to 13 s; both end with code 0 on SIGTERM; they run as the user `node`. In the api image these work: the rule files, argon2, sharp, a Hindi PDF through Chromium (its own face embedded), a PDF page drawn in its thread, a bank file opened in its thread | Tried |
| F5 | **`pnpm install --filter` does not leave the phone app out while `node-linker=hoisted`:** 1.06 GB of packages in every image, `expo` among them. With `--config.node-linker=isolated --config.shamefully-hoist=true` for the image's install: 267 MB. Files in the image: api 1,212 MB (Chromium is most of it; was 2,006), jobs 455 (was 1,248), public 393 (was 1,228). F4's list and the public pages work on those too. `pnpm fetch` brings everything back: ⛔ not used | Tried |

### The settings

| # | Fact | How known |
|---|---|---|
| F6 | ⛔ **With exactly the settings of `compose.yaml`, the api and the jobs worker stop at the start.** The api first at `OTP_AUDIT_CORRELATION_KEY`, then at `GOOGLE_CLOUD_PROJECT`; jobs at `GOOGLE_CLOUD_PROJECT` | Tried |
| F7 | ⛔ **In production the api ignores `DATABASE_URL` and asks for the secret `twt-dev-cloud-sql-conn-string`,** the development one, whatever the environment. `MEMBER_JWT_PRIVATE_KEY_SECRET_NAME` is not passed either, so it asks for `twt-dev-member-jwt-private-key`. Deferred-work W12 says the callers pass the name per environment; they do not | Tried (the names asked for) |
| F8 | ⛔⛔ **The api starts in production on stand-in encryption keys and says nothing.** `KMS_TEST_MODE` is not in `compose.yaml`, and unset means `fake`: the keys for names, mobiles, PAN and bank details are made from the password pepper. ADR-0006 requires Cloud KMS. And `jobs` is not given the pepper's name, so ITS stand-in keys are made from an empty text: it could not read what the api wrote | Tried (it starts; no line in the log); the rest read |
| F9 | ⛔ **Two secrets the api needs to start cannot be created in Google.** It asks for `sms.dlt.template_id.otp_login` and `….otp_step_up`; a secret's name may hold letters, digits, `-` and `_` only. The other SMS template names have dots too (deferred-work, "Dotted Secret Manager names") | Tried (the names); [Google's rule](https://docs.cloud.google.com/secret-manager/docs/reference/rpc/google.cloud.secretmanager.v1) read |
| F10 | ⛔ **Without a bucket, five kinds of upload go to the container's own disk in production:** claim documents, bank statements, self-verify pictures, helpdesk attachments, memorial photos. They are gone at the next release, and `jobs` looks on its own disk. No bucket is in `compose.yaml`. The ID photos already refuse instead (3.16); deferred-work R25 asks for the same for all, as one change | Read |
| F11 | Optional settings that nobody could switch on, because the file does not pass them: sign-up (`DEFAULT_SIGNUP_PARIWAR_ID`, `VYAWASTHA_SHULK_VPA`), Turnstile (unset: every request passes), DigiLocker. ⚠ **`KEY: ${KEY}` gives an EMPTY text when unset, and `??` in the code takes that as a value.** `KEY:` with nothing after it leaves it unset | Read; the last two sentences tried |
| F12 | The public server without its settings: `/members` and `/niyamavali` answer 500. With `DATABASE_URL`, `PUBLIC_API_ORIGIN` and `PUBLIC_PARIWAR_ID` every page answers | Tried |

### The addresses

| # | Fact | How known |
|---|---|---|
| F13 | ⛔ **The public site has 11 pages and only `/peer-request` and `/invite` are routed.** What IS routed, `/p/<id>/…`, has no page: 404. The phone app opens `/`, `/niyamavali` and `/sahyog-vivran/…` on this site | Tried; the app read |
| F14 | **One rule by host name serves them all.** ``Host(main) \|\| Host(www.main)`` at priority 5000, with 14.8's rules as they are: every page, the app-link files and `/_astro/` from the public server; `/api/v1` from the api; the admin host as before; an unknown host and port 80: 404 | Tried |
| F15 | **The certificate.** Dokploy's Traefik asks Let's Encrypt for one per `Host(…)`, over port 80. Cloudflare stands in front, sends `http` on to `https` (`always_use_https`), and on `strict` refuses an origin without a valid certificate: so the first one may never be issued. Cloudflare's own **Origin CA** certificate is valid for `strict`, covers the main name and `*.`, and is pasted into Dokploy (Settings, Certificates), which recommends it. It is only trusted behind Cloudflare, and Cloudflare sends no warning before it ends | Read ([Dokploy](https://docs.dokploy.com/docs/core/domains/cloudflare), [Cloudflare](https://developers.cloudflare.com/ssl/origin-configuration/origin-ca/), Dokploy's `traefik-setup.ts`); "may never be issued" is inferred |
| F16 | ⛔ **Behind Traefik, all visitors are one visitor.** The public server sees Traefik's address and passes that on, so the limit of 60 requests a minute on the public lists is shared by everyone. Visitor A opened `/members` 65 times: from the 61st on "The directory is temporarily unavailable", and visitor B, who had asked once, got the same until the minute was over | Tried |
| F17 | The same for the phone app, one step out: Dokploy sets no trusted proxy, so Traefik writes the address of Cloudflare's server, not the visitor's, and the api counts (300 a minute) per Cloudflare server. ⚠ Trusting the visitor's own header instead re-opens the hole that `2026-08-21-145` item 2 closed | Read |
| F18 | **While a new api container starts (11 s), its addresses answer 502.** With a health check in `compose.yaml` Traefik leaves it out until it is ready, and 14.8's stand-in route answers instead (503). Seen at 0.7 s after the start | Tried |
| F19 | Docker ends a container 10 s after asking it to stop; jobs gives running work 30 s (`JOBS_SHUTDOWN_TIMEOUT_MS`) | Read |
| F20 | No CI job builds an image. F1 to F3 and F6 to F9 all stood on `main` with green runs | Read |

## Build decisions: ANSWERED 2026-12-31, all as proposed (`2026-12-31-753`; all are the author's: nothing here is a member's right or a disclosure)

| DL | Question | Decided, and its cost | Other option |
|---|---|---|---|
| **DL1** | How do the api and jobs run in the image? | **A: from the source, with `tsx`,** as in development and in the tests. Cost: `tsx` becomes a production package, and a start takes about 10 s | **B: from the built files.** Cost: F3's three repairs, through every package and the word files the phone app shares; one of the three fails silently when missed |
| **DL2** | Stand-in encryption keys in production (F8)? | **A: the api and jobs refuse to start.** Cost: the first deployment, staging too, waits until the Cloud KMS keys exist. What is saved under stand-in keys cannot be read once the real ones are set | **B:** start with an error in the log. Cost: real members' data can be stored that way |
| **DL3** | Uploads without a bucket (F10)? | **A: production refuses each upload and says so at the start,** as the ID photos do. Cost: that upload does not work until its bucket is set | **B:** a row of its own. Cost: until then a family's paper can be accepted and lost |
| **DL4** | Which addresses are the public site's? | **A: everything on the main domain and `www.`, except `/api/v1`.** One setting, `PUBLIC_HOST`. A new page needs no new rule. Replaces the list of exact paths of `2026-10-10-312` AL9. Cost: the pages stand at two addresses, with and without `www.` | **B:** list each page. Cost: a forgotten page is a 404 |
| **DL5** | Which certificate? | **A: Cloudflare's Origin CA certificate, for the main domain and `*.` (the admin site too).** Cost: BigDev makes it and pastes it in, and notes the end date, since nobody warns | **B:** Let's Encrypt. Cost: F15; it may need Cloudflare's protection off for a moment |
| **DL6** | All visitors count as one (F16, F17) | **A: a row of its own, `14-10`, before the public site or the app is opened to members.** It needs care: the easy repair re-opens a closed hole. Cost: until then about 60 list pages a minute for everybody together | **B:** in this story. Cost: a security design, with Cloudflare, inside a deployment repair |
| **DL7** | How do we notice the next time? | **A: a CI job builds the four images and starts them on every code change.** Cost: four more jobs of a few minutes each per run | **B:** try once by hand. Cost: F20 again |

**Settled by the author, no question:** a dot in a secret's name becomes `-` at the one place that asks Google (F9). The setting names in the database and the DLT sheet stay; the operator creates `sms-dlt-template_id-otp_login`.

## Policy meaning (AI-10-1)

No predicate that gates a member's access to a benefit is added or changed. DL3 lets production refuse an upload it could only have lost.

## Acceptance Criteria

**AC1 - The three images build from a clean checkout and are small.** (F1, F5)
1. A root `.dockerignore`: `**/node_modules`, `**/dist`, `**/.turbo`, `**/*.tsbuildinfo`, `**/.env`, `**/.env.*`, `.git`, `.pnpm-store`, `.claude`, `.agents`, `_bmad`, `_bmad-output`, `docs`, `apps/mobile`. ⛔ Not the root `*.yaml` files. The admin image still builds with it.
2. `apps/{api,jobs,public}/Dockerfile`: `ENV CI=true`; `COPY . .`, then ONE filtered install; the hand-kept `COPY …/package.json` lists are gone. The runtime's packages come from an install with `--prod --ignore-scripts` and F5's two `--config` flags. The runtime stage runs as `node`.
3. None of the three holds `node_modules/expo`.
- ⛔ `apps/admin/Dockerfile` stays as 14.8 left it.

**AC2 - They start.** (F2 to F4)
1. api: `node --import tsx apps/api/src/index.ts`; jobs: `node --import tsx apps/jobs/src/boot.ts`, from `/app`. `tsx` is a `dependency` of both.
2. The runtime holds `package.json`, `governance_boundary.yaml`, `fr-100-non-add.yaml`, `node_modules`, `packages/`, `apps/jobs` and, in the api's, `apps/api` with its `assets/`, and Chromium as today. The api needs `apps/jobs`: it imports `@twt/jobs`.
3. Inside the api image F4's list works. ⛔ `fr100ForbiddenColumnPrefix()` must return `payout_destination`, not `null`.
4. SIGTERM ends each with code 0.

**AC3 - `compose.yaml` passes what the code needs.** (F6, F7, F11, F12) Required ones are `${NAME:?a few words}`, so a deployment stops and names what is missing.

| Service | Setting | Value |
|---|---|---|
| api, jobs | `GOOGLE_CLOUD_PROJECT` | required |
| api, jobs | `KMS_TEST_MODE` | `live`, written out |
| api, jobs | `ADMIN_KEK_RESOURCE_NAME`, `ADMIN_HMAC_RESOURCE_NAME`, `ADMIN_KMS_LOCATION` | required |
| api, jobs | `ARGON2_PEPPER_SECRET_NAME` | `twt-${ENV:?…}-argon2-pepper` (new in jobs) |
| api | `DATABASE_URL_SECRET_NAME` (new) | `twt-${ENV:?…}-cloud-sql-conn-string`. The api's `DATABASE_URL` line goes: production does not read it |
| api | `MEMBER_JWT_PRIVATE_KEY_SECRET_NAME` | `twt-${ENV:?…}-member-jwt-private-key` |
| api | `OTP_AUDIT_CORRELATION_KEY`, `SESSION_SECRET`, `SERVICE_DATABASE_URL` | required |
| jobs | `SERVICE_DATABASE_URL` | required (an empty text is taken as an address) |
| api, jobs | the bucket names each reads (six in the api) | optional, `KEY:` form |
| api | `DEFAULT_SIGNUP_PARIWAR_ID`, `VYAWASTHA_SHULK_VPA`, `TURNSTILE_SECRET_NAME`, the DigiLocker secret names and redirect addresses | optional, `KEY:` form |
| public | `DATABASE_URL`, `PUBLIC_PARIWAR_ID` | required. ⛔ No code default for the Pariwar in a deployment |
| public | `PUBLIC_API_ORIGIN` | `http://api:3000` |

- ⛔ **No switch is turned on.** `MEMORIAL_AUTHORSHIP_ENABLED`, `IN_MEMORIAM_ENABLED`, `REGISTRATION_DRAFTS_ENABLED`, `REGISTRATION_DRAFT_SMS_READY` and `STAFF_EMAIL_PROVIDER` are not passed: each waits for its roster row.
- **A test** reads every setting name that `apps/{api,jobs,public}/src` and the packages they use take from the environment, and fails when one is neither in that service's block nor in a list of exceptions with a reason each ("has a good default", "off until Row 41", "only outside production"). A name in the exceptions that nobody reads any more fails too.

**AC4 - Production refuses what would go wrong quietly.** (F7 to F9)
1. `KMS_TEST_MODE` other than `live` with `NODE_ENV=production`: the api and jobs stop, naming the setting. One rule for both (the two `build…EncryptionDeps` are copies today).
2. `resolveConnectionString()` without a name takes `DATABASE_URL_SECRET_NAME`; in production, with neither, it stops and names the setting. ⛔ Never the `twt-dev-…` name. The same for the member key's name.
3. `fetchFromSecretManager` turns each `.` of a name into `-`. A test takes all dotted names the code knows and shows that no two become the same, and that each fits Google's rule.
- Each refusal has a unit leg that goes red without it, and a control leg that starts.

**AC5 - No upload to a container's own disk in production.** (F10, DL3) The five stores follow `resolveIdentityDocumentStorage`: bucket set, Google's store; unset in production, a store that refuses every call, and one error line at the start naming the setting; otherwise the local disk. ONE shared rule, used by the api and jobs; the ID photos use it too, their behaviour unchanged. A blank name counts as unset.

**AC6 - Every public page is reachable.** (F13, F14)
1. `public`: one router, `twt-public`: ``Host(`${PUBLIC_HOST:?…}`) || Host(`www.${PUBLIC_HOST:?…}`)``, `priority=5000`, `websecure`. `twt-public-app-links` and the `/p/` rule go.
2. The admin host, `/api/v1` and `twt-api-down` answer as 14.8 left them. Nothing of ours answers on port 80 or on an unknown host.
3. `PUBLIC_HOST` (a bare name in small letters, like `ADMIN_HOST`) is the ONE place the main domain is written: the api gets `WEBAUTHN_RP_ID: ${PUBLIC_HOST:?…}` instead of its own variable. 14.8's start-up check then also catches a mistyped `PUBLIC_HOST`, because `ADMIN_HOST` must be a name under it. ⛔ `config.ts` is not changed. The warning of 14.8's DL3 (a new main domain makes every passkey useless) moves to `PUBLIC_HOST` in the README.
4. **A test** takes every page file under `apps/public/src/pages`, fills its parameters, and asks the real rules: `public` on both names, over HTTPS only. No page found is a failure. It is shown to fail with today's rules.

**AC7 - Health checks.** (F18, F19) In `compose.yaml`: api `/api/v1/_meta/health`; jobs `/health` on 8080; public `/peer-request` (it needs no database). Each with a `start_period` well above the start time seen. jobs gets `stop_grace_period: 40s`. During an api start, `/api/v1` answers 503, not 502.

**AC8 - CI builds and starts them** (DL7). One job per image in `ci.yml`: build from the checkout, start with production settings against a migrated Postgres, wait for the health address, stop, expect code 0. For the api also AC2.3; for public every page of AC6.4 answers below 500. Google and MSG91 are answered by a small preloaded script that lives with the job and ⛔ is copied into no image. It must fail when `governance_boundary.yaml` is left out of the image (tried once, written down).

**AC9 - Tried once, all four together,** on the test server, and written into the Debug Log: the real `compose.yaml`, the four real images from `git archive HEAD`, Traefik 3.8.3 as in 14.8's AC7. F14's addresses; sign-in up to the first refusal (`/login` on the admin host shows the form, and a wrong password is answered by the api, not by an origin error); the api restarted while `/api/v1` is asked. ⛔ Say "tried", never "deployed".

**AC10 - The papers.** `infra/dokploy/README.md`: the settings of AC3, `PUBLIC_HOST`, the one public rule, the certificate step by step (DL5) with *"write down the day it ends"*, the secrets the operator creates with their exact names. The two START commands in `dlt-template-requests-6-19.md` and `apps/jobs/README.md`, and a DATED line at roster Row 32 (its note (5) names `node apps/jobs/dist/src/…`; ⛔ the note itself is not edited). `.env.example`. Deferred-work: D-12, D-14, CR-D2-1.12, 14.7a-D2, the 6-30 item, the `OTP_AUDIT…` item, W12, R25 and the dotted names, each closed by a dated line. ⛔ `docs/runbooks/deploy.md` is not edited: it is signed.

## Tasks / Subtasks

- [ ] **Task 0 - Before any code**
  - [x] 0.1 BigDev's answers to DL1 to DL7: `2026-12-31-753`, committed alone.
  - [ ] 0.2 `git fetch`; rebase if `main` has moved. Row `5-15`'s branch adds a line to `compose.yaml` (`PUSH_FIREBASE_SA_SECRET_NAME`) and changes the lockfile.
  - [x] 0.3 Row `14-10` (`backlog`) in `sprint-status.yaml` and `epics.md`, with the deferred item pointing at it.
- [ ] **Task 1 - The tests first,** red on today's files: the settings test (AC3), the public addresses (AC6.4), the refusals (AC4), the stores (AC5). `turbo.json`: their `inputs` name `infra/dokploy/compose.yaml` and the source folders they read, or a change there runs nothing.
- [ ] **Task 2 - The refusals and the stores** (AC4, AC5).
- [ ] **Task 3 - The images** (AC1, AC2).
- [ ] **Task 4 - `compose.yaml`** (AC3, AC6, AC7), and 14.8's tests with it (Trap 3).
- [ ] **Task 5 - The CI jobs** (AC8), with `scripts/ci-wiring` and `scripts/ci-local.sh`.
- [ ] **Task 6 - The real trial** (AC9).
- [ ] **Task 7 - Papers** (AC10).
- [ ] **Task 8 - Review,** then lint, typecheck, tests of all packages, `microcopy`, `friction-budget`; the full gate once, after the review. ⛔ Every test and image build on the server, none on the Mac.

## Dev Notes

### The files

| File | Today | Change |
|---|---|---|
| `apps/{api,jobs,public}/Dockerfile` | hand-kept `COPY` lists; api and jobs copy only `dist` | AC1, AC2. ⛔ Keep the api's comments on Chromium and the Hindi face |
| `apps/{api,jobs}/package.json` | `tsx`: a dev dependency | a dependency; the lockfile changes by those lines only |
| `infra/dokploy/compose.yaml` | see F6 to F13 | AC3, AC6, AC7. ⛔ Every other variable, comment and 14.8's four other routers stay |
| `packages/domain/src/secrets.ts` | the `twt-dev-…` default; names passed as they are | AC4.2, AC4.3. `migrate.ts`, `provision-admin.ts` and five jobs commands use it too: the local way (`DATABASE_URL`) unchanged |
| `apps/{api,jobs}/src/deps.ts` | `KMS_TEST_MODE ?? 'fake'`, twice | AC4.1 |
| `apps/api/src/deps.ts`, `apps/jobs/src/boot.ts` | `…_BUCKET ? google : local disk` | AC5 |
| `packages/platform-adapters/src/identity-document-storage/resolve.ts` | the pattern for AC5 | made general |
| `apps/api/src/config.ts` | `memberJwt.privateKeySecretName ?? 'twt-dev-…'` | AC4.2: no development name in production. ⛔ The rest unchanged |
| `apps/admin/tests/{deployed-address.test,_traefik-rules}.ts` | 14.8's rules, pinned | Trap 3 |
| `apps/public/tests/app-link-pages-lockstep.test.ts` | asserts the exact-path router | its Traefik half is replaced by AC6.4; the page and matrix half stays |
| `.github/workflows/deploy-staging.yml` | installs and builds on the runner before `docker build` | those two steps feed nothing once `.dockerignore` stands: remove them |

### Traps
1. **`KEY: ${KEY}` is not "unset"** (F11): `DEFAULT_SIGNUP_PARIWAR_ID ?? null` would become an empty text. Optional settings use `KEY:`. The lines of that shape that stand today were checked by their stories: leave them.
2. **Staging also runs `NODE_ENV=production`** (Row 32 (b)). Every refusal here holds there too.
3. **14.8's test pins the labels** ("the labels are the ones decided"), says that `/` and `/login` on the main domain belong to nobody, and reads only `${ADMIN_HOST:?…}`; anything else with a `$` throws. Teach the reader `PUBLIC_HOST`, and change the expected owner of those addresses to `public` (its 404 page). ⛔ Do not loosen the throw.
4. **`www.${PUBLIC_HOST}` and `ADMIN_HOST`:** 14.8 already refuses `www.` as the admin host. Priority 10000 stays above 5000.
5. **`GOOGLE_CLOUD_PROJECT` is where the SECRETS live.** On the Dokploy machine Google sign-in comes from the machine's own service account; it needs to read secrets and use the two KMS keys. That is the operator's.
6. The worker threads are plain `.mjs` because a `.ts` worker does not start under `tsx` (6.43). ⛔ Do not "tidy" them into TypeScript.
7. **pnpm 10 asks before it removes a `node_modules`** and stops without a terminal: hence `CI=true`.
8. Docker's size column is wrong until an image is unpacked. Measure with `du -sxm /` inside it.
9. The server's Docker has no BuildKit and no Compose: run both from the `docker:cli` image, with `buildx build --load`.
10. A server started directly on the test machine listens on its PUBLIC address (`0.0.0.0`). Start it in a container without a published port.
11. In the trial, the database must be on the project's `default` network too: jobs is on no other. The first full run missed this and jobs never came up.
12. The wording gate reads admin code and tests ("report", "receipt", "invoice" fail).
13. The trial used `tsx` 4.19.0; the lockfile also holds 4.22.4, which `^4.19.0` may give. AC9 is the check.
14. The database must be migrated before the images start (`deploy.md` §2 step 4), and the api and jobs create the `pgboss` tables themselves (the grant is in `infra/gcp/README.md`).

### What this story does not do
- Rows `14-10` (F16, F17) and roster Row 26: with Google's real database logins, most jobs that read members' tables are still refused. "Starts" is not "does all its work in production".
- Pages per Pariwar: the public site shows ONE Pariwar, `PUBLIC_PARIWAR_ID`. `/p/<id>/` has no page.
- `robots.txt` and a site icon: neither exists (404).

### What the operator (BigDev) does later, ⛔ not this story
The Google projects and the machine's rights, the KMS keys for staging and production (Terraform has only the file for development), the secrets, the buckets, the database and its migration, the certificate, the DNS records, `PUBLIC_HOST` (it replaces `WEBAUTHN_RP_ID`), `ADMIN_HOST` and the other required settings in Dokploy.

**Libraries:** none new. `tsx` moves from dev to production in two apps.

### From the stories before
14.8: labels are tried with real Traefik, not only read; a check must be shown to fail; a fresh reader found faults in every round of fixes. 14.7a: servers log through `@twt/logger`, ⛔ never `console`; the refusals of AC4 at the start use the same way out as today's (`fatal boot error` in the api, `jobs error` in jobs).

### References
`2026-12-31-753` · `2026-12-30-742` item 4 and its dated line · `2026-10-10-312` AL9 and `-315` C4 (DL4 replaces their routing) · `2026-08-21-145` item 2 (F17) · ADR-0006 (Cloud KMS) · ADR-0011 §4 to §6 · ADR-0022 (the public server's own database address) · Story 3.16 (R7, the refusing store) · Story 6.43 and 7.19 (the worker threads) · roster Rows 26, 29, 32, 72 (h) · deferred-work: D-12, D-14, CR-D2-1.12, 14.7a-D2, W12, R25, "Dotted Secret Manager names", the 6-30 item on `public`, the 14.8 item on `OTP_AUDIT_CORRELATION_KEY`

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

- 2026-12-31: ultimate context engine analysis completed - comprehensive developer guide created. No repo code written.

### File List

### Change Log

- 2026-12-31: created (v1.0), DL1 to DL7 open.
- 2026-12-31: DL1 to DL7 answered, all as proposed (`2026-12-31-753`); row `14-10` minted (v1.1). Not validated.
