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
v1.2 (2026-12-31) - VALIDATED: 13 findings, all applied by BigDev (-753, dated line). F21 to F24 are new.
NUMBERS, seen 2026-12-31: decision id next free -754 (-745 to -752 are on other branches) | migration, permission key, flag, event type, ADR: NONE. Re-take before writing one.
"Tried" = run on the test server twt-test, 2026-12-31, in throwaway containers, on 8180aa809: images built from `git archive HEAD` with BuildKit; NODE_ENV=production; Postgres 16 migrated from the repo; Traefik 3.8.3 reading Docker's labels. Google Secret Manager was answered from memory by a preloaded script, MSG91 was an address that refuses, and the admin image was a stand-in. That trial ran on stand-in encryption keys; F21 was tried at the validation, with live keys and a stand-in for Google's key service. ⛔ Nothing was tried against Google Cloud, Cloudflare or Dokploy.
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

### Found at the validation

| # | Fact | How known |
|---|---|---|
| F21 | ⛔⛔ **With live keys, every staff sign-in answers 500.** `computeHmac` (`cloud-kms-provider.ts`) asks Google to sign under the KEY's name; Google signs only under a key VERSION (`…/cryptoKeyVersions/N`). Every search by email or mobile uses it. `KmsKeyRef` has a `keyVersion` field, and neither `build…EncryptionDeps` fills it. With version 1 filled in, a wrong password got 401, as it should. The servers start either way and log nothing about it | Tried, in the api image; [Google's rule](https://docs.cloud.google.com/kms/docs/reference/rest/v1/projects.locations.keyRings.cryptoKeys.cryptoKeyVersions/macSign) read |
| F22 | Before its first use of a key the code asks Google what kind of key it is (`getCryptoKey`, it must be HSM). The roles "Encrypter/Decrypter" and "Signer/Verifier" do not allow that question; "Cloud KMS Viewer" does | [Read](https://docs.cloud.google.com/iam/docs/roles-permissions/cloudkms) |
| F23 | The api also stops without `DOKPLOY_API_URL` and `DOKPLOY_API_TOKEN` (`DEPLOY_TRIGGER_MODE` is `live`), and without `SMS_GATEWAY_API_KEY_SECRET_NAME` | Tried (Dokploy); read (SMS) |
| F24 | The public server does not listen for the stop signal (Astro's server has no handler), and as the first process of a container it then ignores it: Docker kills it after 10 s, code 137. With Docker's `init` it ends at once, code 143 | Read; tried with a plain Node server, not with the public image |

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

**Settled by the author, no question:** a dot in a secret's name becomes `-` at the one place that asks Google (F9). The setting names in the database and the DLT sheet stay; the operator creates `sms-dlt-template_id-otp_login`. The version of the signing key is a setting of its own, `ADMIN_HMAC_KEY_VERSION`, required and without a default (F21): another version gives other search values, and nobody stored under the old one is found.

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

**AC3 - `compose.yaml` passes what the code needs.** (F6, F7, F11, F12, F21, F23) Required ones are `${NAME:?a few words}`, so a deployment stops and names what is missing.

| Service | Setting | Value |
|---|---|---|
| api, jobs | `GOOGLE_CLOUD_PROJECT` | required |
| api, jobs | `KMS_TEST_MODE` | `live`, written out |
| api, jobs | `ADMIN_KEK_RESOURCE_NAME`, `ADMIN_HMAC_RESOURCE_NAME` (the key's name, without a version), `ADMIN_HMAC_KEY_VERSION` (new, a number), `ADMIN_KMS_LOCATION` | required |
| api, jobs | `ARGON2_PEPPER_SECRET_NAME` | `twt-${ENV:?…}-argon2-pepper` (new in jobs) |
| api | `DATABASE_URL_SECRET_NAME` (new) | `twt-${ENV:?…}-cloud-sql-conn-string`. The api's `DATABASE_URL` line goes: production does not read it |
| api | `MEMBER_JWT_PRIVATE_KEY_SECRET_NAME` | `twt-${ENV:?…}-member-jwt-private-key` |
| api | `OTP_AUDIT_CORRELATION_KEY`, `SESSION_SECRET`, `SERVICE_DATABASE_URL`, `DOKPLOY_API_URL`, `DOKPLOY_API_TOKEN`, `SMS_GATEWAY_API_KEY_SECRET_NAME` | required |
| jobs | `SERVICE_DATABASE_URL` | required (an empty text is taken as an address). Its `DATABASE_URL` line goes: production does not read it |
| api, jobs | the bucket names each reads (six in the api) | optional, `KEY:` form |
| api | `DEFAULT_SIGNUP_PARIWAR_ID`, `VYAWASTHA_SHULK_VPA`, `TURNSTILE_SECRET_NAME`, the DigiLocker secret names and redirect addresses | optional, `KEY:` form |
| jobs | `SHEPHERD_FALLBACK_ACTOR_ID`, `…_DISPLAY`, `…_PHONE`, `…_WHATSAPP` (who is given a death claim when no staff member can be reached), `DIGILOCKER_ISSUER_CERT_PEM`, `…_URL`, `…_KEY_ID` | optional, `KEY:` form |
| public | `DATABASE_URL` | `${PUBLIC_DATABASE_URL:?…}`, a login of its own (ADR-0022). ⛔ Not the shared `${DATABASE_URL}` |
| public | `PUBLIC_PARIWAR_ID` | required. ⛔ No code default for the Pariwar in a deployment |
| public | `PUBLIC_API_ORIGIN` | `http://api:3000` |

- ⛔ **No switch is turned on.** `MEMORIAL_AUTHORSHIP_ENABLED`, `IN_MEMORIAM_ENABLED`, `REGISTRATION_DRAFTS_ENABLED`, `REGISTRATION_DRAFT_SMS_READY` and `STAFF_EMAIL_PROVIDER` are not passed: each waits for its roster row.
- **A test** (`scripts/deploy-settings/`, `pnpm deploy-settings:test`: a step of `ci.yml`'s `install` job beside `ci-wiring:test`, and a line of `scripts/ci-local.sh`) reads every setting name that `apps/{api,jobs,public}/src` and the packages they use take from the environment, and fails when one is neither in that service's block nor in a list of exceptions with a reason each ("has a good default", "off until Row 41", "only outside production"). A name in the exceptions that nobody reads any more fails too. ⛔ `process.env['X']` is not the only shape. Controls it must find: `ARGON2_MEMORY_COST` (an argument of `intEnv`), `SHEPHERD_FALLBACK_ACTOR_ID` (read from a parameter `env`), `CLAIM_NOMINEE_CALLS_CLEARED` (a constant in `@twt/domain`).

**AC4 - Production refuses what would go wrong quietly, and live keys work.** (F7 to F9, F21)
1. `KMS_TEST_MODE` other than `live` with `NODE_ENV=production`: the api and jobs stop, naming the setting. One rule for both, in `@twt/domain`'s `encryption` (the two `build…EncryptionDeps` are copies today; `apps` cannot import each other).
2. `resolveConnectionString()` without a name takes `DATABASE_URL_SECRET_NAME`; in production, with neither, it stops and names the setting. ⛔ Never the `twt-dev-…` name. The same for the member key's name.
3. `fetchFromSecretManager` turns each `.` of a name into `-`. A test takes all dotted names the code knows and shows that no two become the same, and that each fits Google's rule.
4. **The signing key's version** (F21). With `KMS_TEST_MODE=live`, both `build…EncryptionDeps` need `ADMIN_HMAC_KEY_VERSION`, a whole number from 1, and fill `hmacKeyRef.keyVersion` with it; missing or malformed: they stop and name it. `createCloudKmsProvider().computeHmac` refuses a reference without a version, before it asks Google. A unit leg with a fake Google client: `macSign` is asked under `…/cryptoKeyVersions/N`, `getCryptoKey` under the key's name without it. `packages/validity-service/tests/framework/seed.ts` builds the same reference: it gets the version too.
- Each refusal has a unit leg that goes red without it, and a control leg that starts.

**AC5 - No upload to a container's own disk in production.** (F10, DL3) The five stores follow `resolveIdentityDocumentStorage`: bucket set, Google's store; unset in production, a store that refuses every call, and one error line at the start naming the setting; otherwise the local disk. ONE shared rule, used by the api and jobs; the ID photos use it too, their behaviour unchanged. A blank name counts as unset. `appealPaperSweepStorage` in jobs and its own error line do this for one bucket today: they go into the shared rule, and `appeal-paper-original-sweep-live.test.ts` keeps its proof that nothing is recorded as deleted. ⛔ No `Proxy` as the refusing store: `await` asks it for `then`. Write out each store's own methods.

**AC6 - Every public page is reachable.** (F13, F14)
1. `public`: one router, `twt-public`: ``Host(`${PUBLIC_HOST:?…}`) || Host(`www.${PUBLIC_HOST:?…}`)``, `priority=5000`, `websecure`. `twt-public-app-links` and the `/p/` rule go.
2. The admin host, `/api/v1` and `twt-api-down` answer as 14.8 left them. Nothing of ours answers on port 80 or on an unknown host.
3. `PUBLIC_HOST` (a bare name in small letters, like `ADMIN_HOST`) is the ONE setting for the site's address and the passkeys: the api gets `WEBAUTHN_RP_ID: ${PUBLIC_HOST:?…}` instead of its own variable. 14.8's start-up check then also catches a mistyped `PUBLIC_HOST`, because `ADMIN_HOST` must be a name under it. ⛔ That check in `config.ts` is not changed. `APP_LINKS_BASE_URL` holds the main domain too and stays a setting of its own: empty, it keeps the links in texts and invites off (roster Row 29). The README says that the two must name the same domain. The warning of 14.8's DL3 (a new main domain makes every passkey useless) moves to `PUBLIC_HOST` in the README.
4. **A test** (in `apps/admin/tests/deployed-address.test.ts`, beside the reader of the rules) takes every page file under `apps/public/src/pages`, fills its parameters, and asks the real rules: `public` on both names, over HTTPS only. No page found is a failure. It is shown to fail with today's rules.

**AC7 - Health checks.** (F18, F19) In `compose.yaml`: api `/api/v1/_meta/health` on 3000; jobs `/health` on 8080; asked with the image's `wget` at `127.0.0.1` (⛔ not `localhost`, which can mean IPv6). Both: `interval: 10s`, `timeout: 5s`, `retries: 6`, `start_period: 120s`, `start_interval: 2s`. Without `start_interval` a ready api can wait longer for its first check; it needs Docker 25 or later (the README says so). Six tries, because Traefik takes an unhealthy api away from everybody. ⛔ None on `public`: while it starts, visitors would get Traefik's 404 ("no such page") instead of a 502. jobs gets `stop_grace_period: 40s`, `public` gets `init: true` (F24). During an api start, `/api/v1` answers 503, not 502.

**AC8 - CI builds and starts them** (DL7). One job per image in `ci.yml`: build from the checkout, start with production settings against a migrated Postgres, wait until it answers (api and jobs: AC7's address; public: `/peer-request`, which needs no database; admin: `/login`), stop, expect code 0; public runs with `--init` and ends with 143 (F24). For the api also AC2.3, and a staff sign-in with a wrong password answers 401, not 500 (F21). For public no page of AC6.4 answers 500, `/500` itself left out; 503 is right for the pages that ask the api, because none runs there. Google (secrets AND keys) and MSG91 are answered by a small preloaded script; its `macSign` refuses a name without a version, as Google does. The script lives with the job and ⛔ is copied into no image. It must fail when `governance_boundary.yaml` is left out of the image (tried once, written down).

**AC9 - Tried once, all four together,** on the test server, and written into the Debug Log: the real `compose.yaml`, the four real images from `git archive HEAD`, Traefik 3.8.3 as in 14.8's AC7. F14's addresses; sign-in up to the first refusal (`/login` on the admin host shows the form, and a wrong password gets 401, with AC8's stand-in for Google's keys); the pages that ask the api answer 200 or their own 404, not 503; the api restarted while `/api/v1` is asked. ⛔ Say "tried", never "deployed".

**AC10 - The papers.** `infra/dokploy/README.md`: the settings of AC3, `PUBLIC_HOST`, the one public rule, the certificate step by step (DL5) with *"write down the day it ends"*, the secrets the operator creates with their exact names, the rights on the two keys (Trap 5; also in `infra/gcp/README.md`), `ADMIN_HMAC_KEY_VERSION` with *"changing it hides everybody stored before"*, and the command that makes the first staff account (see the operator's list). The two START commands in `dlt-template-requests-6-19.md` and `apps/jobs/README.md`, and a DATED line at roster Row 32 (its note (5) names `node apps/jobs/dist/src/…`; ⛔ the note itself is not edited). `.env.example`. Deferred-work: D-12, D-14, CR-D2-1.12, 14.7a-D2, the 6-30 item, the `OTP_AUDIT…` item, W12, R25, 3.16-W9 (the compose half; the bucket is still Row 61 (g)) and the dotted names, each closed by a dated line. ⛔ `docs/runbooks/deploy.md` is not edited: it is signed.

## Tasks / Subtasks

- [ ] **Task 0 - Before any code**
  - [x] 0.1 BigDev's answers to DL1 to DL7: `2026-12-31-753`, committed alone.
  - [ ] 0.2 `git fetch`; rebase if `main` has moved. Row `5-15`'s branch adds a line to `compose.yaml` (`PUSH_FIREBASE_SA_SECRET_NAME`) and changes the lockfile.
  - [x] 0.3 Row `14-10` (`backlog`) in `sprint-status.yaml` and `epics.md`, with the deferred item pointing at it.
- [ ] **Task 1 - The tests first,** red on today's files: the settings test (AC3), the public addresses (AC6.4), the refusals (AC4), the stores (AC5). `turbo.json`: `@twt/admin#test` gets `apps/public/src/pages/**` as an input, or a new page runs nothing. The settings test runs outside turbo. `apps/api/tests/unit/admin-origin-config.test.ts` loads a production config and goes red until it names `MEMBER_JWT_PRIVATE_KEY_SECRET_NAME`.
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
| `infra/dokploy/compose.yaml` | see F6 to F13 | AC3, AC6, AC7. ⛔ Every other variable, comment and 14.8's three routers on `api` and `admin` stay |
| `packages/domain/src/secrets.ts` | the `twt-dev-…` default; names passed as they are | AC4.2, AC4.3. `migrate.ts`, `provision-admin.ts` and five jobs commands use it too: the local way (`DATABASE_URL`) unchanged |
| `apps/{api,jobs}/src/deps.ts` | `KMS_TEST_MODE ?? 'fake'`, twice; the signing key without a version | AC4.1, AC4.4 |
| `packages/domain/src/encryption/cloud-kms-provider.ts` | signs under the key's name when no version is given | AC4.4. ⛔ The HSM check stays |
| `apps/api/src/deps.ts`, `apps/jobs/src/boot.ts` | `…_BUCKET ? google : local disk` | AC5 |
| `packages/platform-adapters/src/identity-document-storage/resolve.ts` | the pattern for AC5 | made general |
| `apps/api/src/config.ts` | `memberJwt.privateKeySecretName ?? 'twt-dev-…'` | AC4.2: no development name in production. ⛔ The rest unchanged |
| `apps/admin/tests/{deployed-address.test,_traefik-rules}.ts` | 14.8's rules, pinned | Trap 3 |
| `apps/public/tests/app-link-pages-lockstep.test.ts` | asserts the exact-path router | its Traefik half is replaced by AC6.4; the page and matrix half stays |
| `.github/workflows/deploy-staging.yml` | installs and builds on the runner before `docker build` | pnpm's setup, Node's setup, the install and the build feed nothing once `.dockerignore` stands: remove those four steps |

### Traps
1. **`KEY: ${KEY}` is not "unset"** (F11): `DEFAULT_SIGNUP_PARIWAR_ID ?? null` would become an empty text. Optional settings use `KEY:`. The lines of that shape that stand today were checked by their stories: leave them.
2. **Staging also runs `NODE_ENV=production`** (Row 32 (b)). Every refusal here holds there too.
3. **14.8's test pins the labels** ("the labels are the ones decided"), says that `/` and `/login` on the main domain belong to nobody, and reads only `${ADMIN_HOST:?…}`; anything else with a `$` throws. Teach the reader `PUBLIC_HOST`, and change the expected owner of those addresses to `public` (its 404 page). ⛔ Do not loosen the throw.
4. **`www.${PUBLIC_HOST}` and `ADMIN_HOST`:** 14.8 already refuses `www.` as the admin host. Priority 10000 stays above 5000.
5. **`GOOGLE_CLOUD_PROJECT` is where the SECRETS live.** On the Dokploy machine Google sign-in comes from the machine's own service account; it needs to read secrets, and on the two KMS keys "Encrypter/Decrypter" and "Signer/Verifier" AND "Cloud KMS Viewer" (F22). `infra/gcp/cloud-kms-dev.tf` grants only the first two. That is the operator's.
6. The worker threads are plain `.mjs` because a `.ts` worker does not start under `tsx` (6.43). ⛔ Do not "tidy" them into TypeScript.
7. **pnpm 10 asks before it removes a `node_modules`** and stops without a terminal: hence `CI=true`.
8. Docker's size column is wrong until an image is unpacked. Measure with `du -sxm /` inside it.
9. The server's Docker has no BuildKit and no Compose: run both from the `docker:cli` image, with `buildx build --load`.
10. A server started directly on the test machine listens on its PUBLIC address (`0.0.0.0`). Start it in a container without a published port.
11. In the trial, the database must be on the project's `default` network too: jobs is on no other. The first full run missed this and jobs never came up.
12. The wording gate reads admin code and tests ("report", "receipt", "invoice" fail).
13. As a dependency of the two apps `tsx` comes out as 4.22.4. Tried at the validation, with F5's install and `--ignore-scripts`: both images build and both servers start with it. When you renew the lockfile, pnpm also rewrites some `deprecated:` texts: take only the `tsx` lines.
14. The database must be migrated before the images start (`deploy.md` §2 step 4), and the api and jobs create the `pgboss` tables themselves (the grant is in `infra/gcp/README.md`).

### What this story does not do
- Rows `14-10` (F16, F17) and roster Row 26: with Google's real database logins, most jobs that read members' tables are still refused. "Starts" is not "does all its work in production".
- Pages per Pariwar: the public site shows ONE Pariwar, `PUBLIC_PARIWAR_ID`. `/p/<id>/` has no page.
- `robots.txt` and a site icon: neither exists (404).

### What the operator (BigDev) does later, ⛔ not this story
The Google projects and the machine's rights, the KMS keys for staging and production (Terraform has only the file for development), the secrets, the buckets, the database and its migration, the certificate, the DNS records, `PUBLIC_HOST` (it replaces `WEBAUTHN_RP_ID`), `ADMIN_HOST` and the other required settings in Dokploy. Then the first staff account: `pnpm provision:admin` from a checkout, with `NODE_ENV=production`, `PROVISION_ALLOW_REMOTE=yes` and the api's own settings. ⛔ Without `NODE_ENV=production` and `KMS_TEST_MODE=live` it stores the account under stand-in keys, and that person can never sign in.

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
- 2026-12-31: validated (v1.2), 13 findings applied: live keys need the signing key's version (F21, AC4.4) and one more right (F22); three more required settings (F23); `PUBLIC_DATABASE_URL`; AC8 and AC9 can be met as written; AC7 has its numbers; the public server stops at once (F24).
