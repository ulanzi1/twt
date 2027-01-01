# infra/dokploy

Dokploy deploy substrate — **Story 1.15** (FR-61/FR-62, architecture §5.3/§5.4).
Replaces the PR-1 placeholder. The deploy model is **GitHub Actions → Dokploy API**:
`.github/workflows/deploy-{staging,prod}.yml` build + push images to Artifact
Registry (WIF-keyless), then `POST` the Dokploy deploy API. This directory holds the
Dokploy **application definitions** + the **per-Pariwar branding-swap recipe** + the
**path-scoped routing** the deploy-config reader (`apps/api` AC-3) emits.

> **Dev-agent / operator split (load-bearing).** The dev agent authored + wired this
> substrate + the live `DeployTrigger` Dokploy-API client + the workflows + the WIF /
> staging-prod Cloud SQL Terraform — all CI-green — but runs **NO live cloud commands**.
> The operator (BigDev) creates the Dokploy applications from `compose.yaml`, pushes the
> per-env secrets, and runs the documented apply-sequence. See `../gcp/README.md` §Story 1.15
> and `docs/runbooks/deploy.md`.

## Files

| File                       | Purpose                                                                 |
| -------------------------- | ----------------------------------------------------------------------- |
| `compose.yaml`             | The 4 Dokploy applications (`api` / `admin` / `jobs` / `public`) and `clamav`, the file scanner — image refs, env, routing labels. |
| `per-pariwar-profile.md`   | The per-Pariwar build profile + branding-bundle-swap recipe + the `/p/<id>/` path-scope descriptor. |

## The five applications

| App      | Workspace      | Role                                                       | Address                          |
| -------- | -------------- | --------------------------------------------------------- | -------------------------------- |
| `api`    | `@twt/api`     | Fastify API (provisioning + auth + audit surfaces)        | `/api/v1/**`, on every host      |
| `admin`  | `@twt/admin`   | Admin SPA (all staff pages)                               | `https://<ADMIN_HOST>/**`, its own host (Story 14.8) |
| `jobs`   | `@twt/jobs`    | pg-boss worker (audit integrity cron, mirror, idempotency)| _(no ingress — worker)_          |
| `public` | `@twt/public`  | Public Astro site — ONE Pariwar, `PUBLIC_PARIWAR_ID`       | `https://<PUBLIC_HOST>/**` and `https://www.<PUBLIC_HOST>/**`, except `/api/v1` (Story 14.9) |
| `clamav` | _(none: ClamAV's own image)_ | Checks every uploaded file before it is stored (Story 7.23) | ⛔ _(none: no port, no route; only `api` reaches it)_ |

## Before the first deployment (Story 14.9, `2026-12-31-753`)

⚠ Everything in this section was tried on a test server with a stand-in for Google. ⛔ Nothing was tried against Google Cloud,
Cloudflare or Dokploy itself. The host needs **Docker 25 or later** (the health checks' `start_interval`).

**In this order:** the Google project, the two keys and the rights; the secrets; the database, migrated (`docs/runbooks/deploy.md`
§2 step 4); the database logins (below); the certificate and the DNS records; the settings in Dokploy; the deployment; the first
staff account.

⛔⛔ **The first deployment cannot be made yet.** Three things about the database are still owed:

- **The public site's login**, one that can only read, does not exist (row `14-12-the-public-site-reads-with-a-login-that-can-only-read`,
  `2026-12-31-759`). All four services deploy from one file, which asks for it.
- **The service login** has no step that makes it (roster Row 26).
- **The queue's schema** (`pgboss`) is made by whichever server starts first, and no step gives the other server's login any right on
  it. Tried on a test server: the app's login makes it without the grant of `../gcp/README.md`, as a member of the role that owns the
  database (that Cloud SQL's databases belong to `cloudsqlsuperuser` is assumed); the service login needs
  `GRANT CREATE ON DATABASE … TO` it first. `docs/runbooks/job-queue-operations.md` names the service login.

### The database logins

- **The app's login** (`twt_<ENV>_app`, made by Terraform) **runs the migrations** (Story 14.13, `2026-12-31-764`). It needs nothing by
  hand before or after: the migrations make the roles `twt_app` and `twt_service` and give this login the switch into `twt_app`, which
  the api does for each Pariwar's data. Only a login that did NOT run them needs `GRANT twt_app TO …;`, given by the one that did.
  - ⛔ **Always the same login for one database server.** The roles belong to the whole server: a second login that runs the migrations
    into another database there is refused (*"Only roles with the ADMIN option…"*). The same login may make a second database.
  - It owns every table, so it may also switch off the triggers that keep the audit log unchangeable (`deferred-work.md`, 14.13-D1).
  - A migration after `0275` that would miss stored rows under this login **stops, and nothing of the run is applied**; the last line of
    the message names the way out. CI's image check shows most of them in the pull request already; one that only runs when rows are
    stored is first stopped here. ⚠ Not everything is stopped: a foreign key added to a table that already has rows is checked against
    none. How to write them: `packages/domain/README.md` §3.
  - ⚠ Terraform's environment `dev` names this login `twt_dev_app`, as local Docker's superuser is called. There it is no superuser and
    gets no switch into `twt_service` either (tried).
  - ⚠ Tried on a test server (PostgreSQL 16) with a login of this shape, and by CI at every code change: all migrations run and the
    api starts. Once by hand: the first staff account was made and signed in with its password, up to the question for the passkey. ⛔ No
    more of the api was used under this login, and nothing was tried against Cloud SQL.
- **The service login** (`SERVICE_DATABASE_URL`): no step makes it or gives it its rights yet (roster Row 26, open). ⛔ The app's login
  cannot make one with `BYPASSRLS`, which the papers ask for: only a superuser or a login that has it may. Whether any login on Cloud SQL
  can is not known; ask a real instance first (the question is at Row 26).
- **The public site's login** (`PUBLIC_DATABASE_URL`): does not exist yet (row `14-12`). ⛔ Never give the public site the app's or the
  service login, or any login that can write.

### 1. The settings (Dokploy project environment)

**Required.** Without one the deployment stops and names it.

| Setting | Read by | Holds |
| --- | --- | --- |
| `ENV` | api, jobs | `staging` or `prod`: a part of the secrets' names below |
| `PUBLIC_HOST` | api, public | the bare MAIN domain in small letters, e.g. `example.org`. The public site's address and what staff passkeys are tied to; it replaces `WEBAUTHN_RP_ID` |
| `ADMIN_HOST` | api, jobs, admin | the bare host name of the admin site, a name under `PUBLIC_HOST` (next chapter) |
| `GOOGLE_CLOUD_PROJECT` | api, jobs | the Google project where the SECRETS lie |
| `ADMIN_KEK_RESOURCE_NAME` | api, jobs | the encryption key, `projects/…/cryptoKeys/pii-tier-1-kek` |
| `ADMIN_HMAC_RESOURCE_NAME` | api, jobs | the signing key, `projects/…/cryptoKeys/pii-tier-2-hmac`, ⛔ without `/cryptoKeyVersions/…` |
| `ADMIN_HMAC_KEY_VERSION` | api, jobs | the version of the signing key, a number: `1` for a new key. ⛔ **Changing it hides everybody stored before:** people are found by a value signed under it |
| `ADMIN_KMS_LOCATION` | api, jobs | `asia-south1` |
| `SERVICE_DATABASE_URL` | api, jobs | the database address of the service login |
| `PUBLIC_DATABASE_URL` | public | the database address of the public site's OWN login, one that can only read (ADR-0022 §3). ⛔ **No such login exists yet** (row `14-12`, above) |
| `PUBLIC_PARIWAR_ID` | public | the id of the Pariwar the public site shows |
| `SESSION_SECRET` | api | at least 32 random characters |
| `OTP_AUDIT_CORRELATION_KEY` | api | a long random text; the audit log's hashes of login codes are keyed with it |
| `EDGE_AUTH_SECRET` | api, public | the secret Cloudflare writes on every request, at least 32 characters: `openssl rand -hex 32`. ⛔ The same text as Terraform's `edge_auth_secret`. See "Each visitor counts as one visitor" below |
| `DOKPLOY_API_URL`, `DOKPLOY_API_TOKEN` | api | Dokploy's deploy API |
| `SMS_GATEWAY_API_KEY_SECRET_NAME` | api, jobs | the NAME of the secret that holds the MSG91 key |

`KMS_TEST_MODE: live` is written in the file. ⛔ With anything else the api and jobs refuse to start in production: they would store
names, mobiles, PAN and bank details under stand-in keys, and nobody could read them once the real keys are set.

**Optional.** ⚠ Leave a setting OUT when it has no value. `NAME=` with nothing after it is an empty text, which the code can take for
a value.

| Setting | Read by | Without it |
| --- | --- | --- |
| `CLAIM_DOCUMENT_BUCKET`, `BANK_STATEMENT_BUCKET`, `IDENTITY_DOCUMENT_BUCKET` | api, jobs | that kind of upload is refused, and each start writes one error line that names the bucket. ⛔ Nothing is kept on the container's own disk |
| `SELF_VERIFY_SCREENSHOT_BUCKET`, `HELPDESK_ATTACHMENT_BUCKET`, `MEMORIAL_PHOTO_BUCKET` | api | the same |
| `DEFAULT_SIGNUP_PARIWAR_ID` | api | nobody can sign up in the app |
| `VYAWASTHA_SHULK_VPA` | api | ⚠ people can still sign up, but nobody can pay the joining fee or renew: both are refused |
| `TURNSTILE_SECRET_NAME` | api | ⚠ Cloudflare's check for robots lets every request pass |
| `DIGILOCKER_CLIENT_ID_SECRET_NAME`, `DIGILOCKER_CLIENT_SECRET_SECRET_NAME` | api | ⛔⛔ unless BOTH are set, the api uses a TEST stand-in for DigiLocker, in production too: it answers for everybody "identity checked, Fixture Member". ⛔ Never set `DEFAULT_SIGNUP_PARIWAR_ID` before both are set, or before row `14-11` is done (`2026-12-31-757`) |
| `DIGILOCKER_REDIRECT_URI` | api | ⚠ DigiLocker is given an address on `localhost`, so nobody's check can finish, and nothing warns (with only the list below set, every check is refused). Set it with the two names above |
| `DIGILOCKER_REDIRECT_URI_ALLOWLIST` | api | only `DIGILOCKER_REDIRECT_URI` is allowed |
| `DIGILOCKER_ISSUER_CERT_PEM`, `DIGILOCKER_ISSUER_CERT_URL`, `DIGILOCKER_ISSUER_CERT_KEY_ID` | jobs | DigiLocker's certificate is not fetched; the daily job says so in its log |
| `SHEPHERD_FALLBACK_ACTOR_ID`, `SHEPHERD_FALLBACK_DISPLAY`, `SHEPHERD_FALLBACK_PHONE`, `SHEPHERD_FALLBACK_WHATSAPP` | jobs | a death claim has nobody when no staff member can be reached |

The older optional ones (`APP_…`, `SMS_REPORT_…`, `SMS_GATEWAY_PREFLIGHT_KEY_SECRET_NAME`, `INVITE_LINKS_ENABLED`,
`CLAIM_NOMINEE_CALLS_CLEARED`) are described beside them in `compose.yaml` and below. ⚠ `APP_LINKS_BASE_URL` (`https://` + the main
domain) stays a setting of its own, because empty it keeps the links in texts and invites off (roster Row 29). When it is set, it and
`PUBLIC_HOST` **must name the same domain**.

`pnpm deploy-settings:test` fails when a server reads a setting that is neither passed by `compose.yaml` nor listed, with its reason, in
`scripts/deploy-settings/exceptions.ts`. The switches that wait for a roster row are in that list, and ⛔ not in `compose.yaml`.

### 2. The secrets to create in Google Secret Manager

In the project of `GOOGLE_CLOUD_PROJECT`, with exactly these names:

| Name | Holds |
| --- | --- |
| `twt-<ENV>-cloud-sql-conn-string` | the database address of the app login (production does not read `DATABASE_URL`). ⚠ Terraform (`../gcp/modules/cloud-sql`) makes and fills this one: only check that it is there |
| `twt-<ENV>-argon2-pepper` | a long random text. ⛔ Never change it: no password would fit any more |
| `twt-<ENV>-member-jwt-private-key` | an ES256 private key in PKCS8 PEM: `openssl ecparam -name prime256v1 -genkey -noout \| openssl pkcs8 -topk8 -nocrypt` |
| the name in `SMS_GATEWAY_API_KEY_SECRET_NAME` | the MSG91 key |
| `sms-dlt-template_id-otp_login`, `sms-dlt-template_id-otp_step_up` | MSG91's ids of the two code templates |

⚠ **Dots become dashes.** The DLT sheet and the code call the last two `sms.dlt.template_id.otp_login` and `….otp_step_up`. Google allows no
dot in a secret's name, so the servers ask for `-` in its place. The same holds for every other name with dots (`sms.dlt.…`,
`sms.claim_correction.helpline_number.…`, `wa.template.…`): create it with dashes. Only the two above are needed to sign in; each of the
others belongs to a kind of message that waits for its own roster row. All of them are collected in `apps/jobs/tests/secret-names.test.ts`,
and the DLT ones are listed in `docs/launch-gate-inventory/dlt-template-requests-6-19.md`.

### 3. The rights of the machine's service account

On the Dokploy machine the servers sign in to Google as the machine itself. Its service account needs:

- to read those secrets: "Secret Manager Secret Accessor";
- on the encryption key: "Cloud KMS CryptoKey Encrypter/Decrypter" AND "Cloud KMS Viewer";
- on the signing key: "Cloud KMS CryptoKey Signer/Verifier" AND "Cloud KMS Viewer". ⚠ Before its first use of a key the code asks Google
  whether it is a hardware (HSM) key; without "Viewer" that question is refused, and every sign-in with it (`../gcp/README.md`);
- to read, write and delete in each bucket;
- "Service Account Token Creator" ON ITSELF, with the IAM Service Account Credentials API switched on. A link to a stored file is signed, and
  the machine's account has no key of its own to sign with. ⚠ Without this, uploads work and no paper can be opened. ⛔ Not tried.

### 4. The certificate and the DNS records

The DNS records for the main domain, `www.` and the admin site are Terraform's (`infra/cloudflare/zone.tf`): apply it with
`origin_hostname` set to the machine's HOST NAME (they are CNAME records, which take no IP address), or it makes none. It also sets Cloudflare's SSL mode to Full (strict), which asks for the certificate below.

Cloudflare stands in front of both addresses and accepts only a valid certificate behind it. ⛔ Not Let's Encrypt: Cloudflare sends its
check on port 80 on to HTTPS, so the first certificate may never come. Cloudflare's own **Origin CA** certificate is made for this:

1. Cloudflare, the zone, SSL/TLS, **Origin Server**, **Create Certificate**.
2. Hostnames: `example.org` and `*.example.org` (the main domain, `www.` and the admin site). The longest time offered.
3. Copy the certificate and the private key. ⚠ Cloudflare shows the key once.
4. Dokploy, Settings, **Certificates**, add: paste both.
5. **Write down the day it ends.** Nobody warns: on that day both sites stop, and the phone app with them.

It is trusted only behind Cloudflare: opened directly, the server shows a warning. That is right.

### 5. The first staff account

From a checkout with `pnpm install` done, on a machine that reaches the database and may use the secrets and the keys:

```
NODE_ENV=production KMS_TEST_MODE=live PROVISION_ALLOW_REMOTE=yes \
ADMIN_EMAIL=… ADMIN_DISPLAY_NAME='…' ADMIN_ROLE=… ADMIN_PARIWAR_ID=… \
  pnpm provision:admin
```

with the api's own settings beside them, spelled as the api gets them: `DATABASE_URL_SECRET_NAME`, `ARGON2_PEPPER_SECRET_NAME`,
`MEMBER_JWT_PRIVATE_KEY_SECRET_NAME`, `WEBAUTHN_RP_ID` (the main domain), `WEBAUTHN_EXPECTED_ORIGIN` (`https://` + `ADMIN_HOST`),
`SESSION_SECRET`, `OTP_AUDIT_CORRELATION_KEY`, `EDGE_AUTH_SECRET` (the script does not use it, but without it the api's settings are refused and no account is made), `GOOGLE_CLOUD_PROJECT` and the four `ADMIN_…` of the keys. ⛔ Without
`NODE_ENV=production` and `KMS_TEST_MODE=live` the account is stored under stand-in keys, and that person can never sign in.
`PROVISION_DRY_RUN=1` shows what it would do and writes nothing; without `ADMIN_ROLE` the account is a `pariwar_admin`.
A role for a state, a district or a block also needs `ADMIN_SCOPE_VALUE`, the place it is for.
⚠ Without `ADMIN_PARIWAR_ID` the role is given in the built-in Bihar Pariwar: use the same id as `PUBLIC_PARIWAR_ID`. The password is
shown once, when the account is made; a second run does not make another.

A production run of the migrations (`pnpm db:migrate`) needs `DATABASE_URL_SECRET_NAME` too: ⛔ the development database is no longer
the default there.

### The file scanner (Story 7.23, `2027-01-01-777`)

- **Memory: plan 3 GB more for the machine.** ClamAV needs about 1 GB, and 1.9 GB for some seconds at each update of its signatures. It is never given more than
  3 GB (`mem_limit`), so it cannot take the api's.
- **Nothing to set.** `FILE_SCANNER_ADDRESS: clamav:3310` is written out in `compose.yaml`. ⛔ While the scanner does not answer, every upload is refused with "try
  again"; the api starts and serves everything else. What to do then: `docs/runbooks/file-scanner-not-answering.md`.
- **Its own network, `scanner`,** with the api alone. ⛔ Its port has no password. The network must let it out to the internet: it fetches its signatures four times a
  day. They lie in the volume `clamav-signatures` and outlive a deployment.
- **Its image is pulled anew at each deployment** (`pull_policy: always`), because security fixes come under the same name. Dokploy's own command does not pull; its
  switch "Pull latest images on deploy" would, for all images, and is not needed. ⚠ When Docker Hub cannot be reached the deployment stops, and what runs goes on
  running: deploy again later.

### Starting, stopping, checking

- **The api and jobs take about 10 s to start.** Their health checks (`/api/v1/_meta/health` on 3000, `/health` on 8080) tell Docker when
  they are ready. Until then, and after six failed checks, Traefik leaves the api out and `/api/v1` answers 503. (Tried: for 1 to 2 s
  before that, while the old api finishes, the answer is 502.) `public` has none on
  purpose: a visitor would get "no such page" (404) while it starts, instead of a 502.
- jobs gets 40 s to finish its running work. `public` runs under Docker's own first process (`init`), because Astro's server ignores
  the stop signal.
- `scripts/image-check/check.sh <app>` starts one built image with this file's settings and a stand-in for Google; CI does it for all
  four on every code change (`image` in `ci.yml`). For `api` it also starts the real file scanner and sends it files that must be refused and files that must pass.

## The admin site's address (Story 14.8, `2026-12-30-742`)

The admin site lives at its own address, `admin.<the Trust's domain>`. Everything on that address goes to the `admin` service,
except `/api/v1`, which goes to `api`; so the site and the API share an origin and the session cookie works. `/admin` on the main
domain is ⛔ no address (404).

| Setting (Dokploy project environment) | Holds |
| --- | --- |
| `ADMIN_HOST` | the bare host name in small letters, e.g. `admin.example.org`. ⛔ No `https://`, no slash, no path, no port, no dot at the end |
| `PUBLIC_HOST` | the Trust's MAIN domain, e.g. `example.org` (⛔ not the admin host): what staff passkeys are tied to. Since Story 14.9 the api gets its `WEBAUTHN_RP_ID` from it |

- `ADMIN_HOST` is the ONE place the address is written. The admin router, the api's sign-in check (`WEBAUTHN_EXPECTED_ORIGIN`) and
  the links in staff emails (`ADMIN_APP_ORIGIN`, `jobs`) are all made from it.
- **Unset or empty:** the deployment stops and names it; the api is not deployed either. **Mistyped** (a capital letter, `https://`
  in front, a slash or a path at the end, a port, a dot at the end), or not a name UNDER `PUBLIC_HOST` (the main domain itself,
  another domain), or its `www.`, or under a `PUBLIC_HOST` of one word (`org`): the api refuses to start and says so. ⚠ The router is made from the value all the same: with the main
  domain or `www.` in `ADMIN_HOST`, the admin site takes the public site's addresses until it is corrected.
- So a mistyped `PUBLIC_HOST` stops the api too.
- ⚠ **`PUBLIC_HOST` cannot be changed later without a cost:** every passkey stops working, and every member of staff registers
  again. Because it is the main domain, the admin site can move to another name under it. The price: any site the Trust runs under
  that domain could ask for the passkey.
- The DNS record is `cloudflare_record.admin` in `infra/cloudflare/zone.tf`; it makes `admin.` + the zone's name, and `ADMIN_HOST` must be exactly that.
  Another name means changing both.

**The routing rules** (labels in `compose.yaml`; Dokploy's Traefik reads them from Docker):

- A container without `traefik.enable=true` is ignored, and Traefik reaches it only over `dokploy-network`.
- **All four routes are HTTPS only** (`entrypoints=websecure`). A router that names no entry point also answers on port 80, in plain
  HTTP: ⛔ never leave the label out.
- **The priorities are written down** (`twt-api` 20000, `twt-api-down` 15000, `twt-admin` 10000, `twt-public` 5000). Without them Traefik ranks
  the rules by their LENGTH: with a long host name the admin page answered for the API, with a short one the public site for `/p/…`.
- **While the api's container is stopped or gone,** `/api/v1` on every host goes to the `admin` server, which answers 503
  (`twt-api-down`). The same while a new api container starts: its health check keeps Traefik away until it is ready (Story 14.9).
  Without it the main domain answers 404, which the phone app reads as "not found". ⚠ Not covered: a moment with the `admin`
  container down as well.
- **One rule by host name serves the whole public site** (Story 14.9, `-753` DL4): everything on `PUBLIC_HOST` and `www.` + `PUBLIC_HOST`,
  except `/api/v1`. A new page needs no new rule. The pages stand at both addresses. An address that is no page gets the site's own 404.
- A host name that is not ours gets Traefik's 404 for everything but `/api/v1`, which answers on every host.
- ⛔ **Do not also add these addresses under Dokploy's Domains:** its label has no priority.

`apps/admin/tests/deployed-address.test.ts` asks these rules for every page of the admin site and every page file of the public site,
and fails when one would not arrive.

## Each visitor counts as one visitor (Story 14.10, `2026-12-31-766`)

The limits on requests need the visitor's address: for one visitor in one minute 60 public list pages, 10 sign-in tries, and 300 of all the
requests that have no limit of their own (renewing a session in the app is one of these). Behind Cloudflare and Traefik our servers see only Cloudflare's. So Cloudflare names the visitor in one header and writes a secret into
another, and the api and the public site believe the first only together with the second.

- **The secret stands in two places, as the same text:** `EDGE_AUTH_SECRET` in Dokploy, and `edge_auth_secret` in Terraform
  (`TF_VAR_edge_auth_secret`, `infra/cloudflare/`). Make it once: `openssl rand -hex 32`.
- **To change it:** Cloudflare first, then Dokploy. In between the app's visitors count by Cloudflare's server, and ALL
  visitors of the public pages share one count of 60 a minute. Nothing else breaks, but ⛔ do not do it at a busy hour.
- **If the two differ, nobody is refused for it,** but all visitors share one count, and at busy times pages and sign-ins are refused. The log
  of the api and of the public site then holds a warning with `edgeReason`, at most one every 10 minutes for each reason:

  | `edgeReason` | Look at |
  | --- | --- |
  | `wrong_proof` | the two secrets: they are not the same text |
  | `no_proof` | Cloudflare's rule that writes the secret: is it applied? |
  | `no_address` | Cloudflare: is "Remove visitor IP headers" on? |

  ⚠ Anybody who reaches the server past Cloudflare can cause the first two. A single line is no fault by itself.
- **In Cloudflare these stay off:** "Remove visitor IP headers" (Managed Transforms), and Pseudo IPv4 "Overwrite Headers".
- ⛔ **Leave Traefik's `forwardedHeaders` as Dokploy sets them.** Traefik throws away what a caller wrote and names the caller it saw; the api
  believes that one entry only.
- One IPv6 connection (the first 64 bits) is one visitor. All phones behind one IPv4 address of a mobile company are one visitor too.
- ⚠ A request that passes by Cloudflare is still answered. The api counts it by the address Traefik saw; the public pages count all such
  requests together, as one visitor. Refusing it is needed before go-live (roster Row 72 (h)(iii)).

⚠ Tried on a test server with real Traefik, our real images and a stand-in for Cloudflare. ⛔ Nothing was tried against Cloudflare itself. So:

**The check after the first deployment,** through the real domain, in this order:

1. Eleven wrong sign-ins within a minute, ⛔ with no header of our own. The 11th must say 429. In the same minute a phone on ANOTHER network
   must still be answered.

   ```
   for n in $(seq 11); do curl -s -o /dev/null -w '%{http_code}\n' -X POST https://<PUBLIC_HOST>/api/v1/auth/login \
     -H 'content-type: application/json' -d '{"email":"nobody@example.org","password":"not-the-password"}'; done
   ```

2. Still within that minute, one more with a false address: the same `curl` with `-H 'CF-Connecting-IP: 203.0.113.9'`. Right is Cloudflare's
   own error page (error 1000) or our 429. ⛔ Wrong is our 401: then the false address was believed.
3. Open `https://<PUBLIC_HOST>/members` once. Then read the logs of the api AND of the public site since they started: there should be no
   warning with `edgeReason`. If there is one, see the table above, put it right, restart both and do 1 to 3 again. One warning can come
   from a stranger who went past Cloudflare; one that comes back with your own requests is a fault. ⚠ Do not leave this step out: steps 1
   and 2 can both come out right while the two secrets differ, because two phones can reach us through two different Cloudflare servers.

## Path-scoped routing (AC-3) — straight to Dokploy, Cloudflare path-routing GATED

> ⚠ 2026-12-31 (Story 14.9): this chapter describes a plan. The public site has no page under `/p/<id>/`: it shows one Pariwar,
> `PUBLIC_PARIWAR_ID`, at the root. An address under `/p/` on the main domain gets the site's 404.

Each Pariwar is served under the **`/p/<pariwar_id>/`** prefix (architecture §2.5 + AR-25)
on the SINGLE multi-tenant deployment — NOT a separate stack per Pariwar. The active
Pariwar is selected by the URL path; branding is resolved at request time from the
Pariwar-Passport (the cross-readable accessor), so a new Pariwar serves immediately on
its `/p/<id>/` URL after provisioning, with no rebuild.

The deploy-config reader (`apps/api/src/modules/pariwar-provisioning/deploy-config.ts`)
emits the `{ pariwarId, pathScope: "/p/<id>/", branding }` descriptor the live
`DeployTrigger` POSTs to Dokploy. **Cloudflare path-routing stays GATED** on the §5.8a
DPDPA legal review (D1-1.13, ADR-0010 OPEN) — route straight to Dokploy for now and
**do NOT assert DPDPA compliance**.

## App links (Story 6.30, `2026-10-10-312` AL9)

The app-link files and pages stand at the ROOT of the main domain: Apple and Android fetch `/.well-known/…` there, and the link in a
text is `https://<domain>/peer-request?c=…`. Since Story 14.9 the public site's one rule serves them like every other page; the
router with a list of exact paths (`twt-public-app-links`) is gone.

| Path | What |
| --- | --- |
| `/.well-known/apple-app-site-association` | iOS Universal Links file (server endpoint, `application/json`) |
| `/.well-known/assetlinks.json` | Android App Links file |
| `/peer-request` | the plain fallback page (one page per entry of `packages/contracts/src/app-links/app-link-paths.json`) |
| `/invite` | the plain page for a member's invite link (Story 13.7) |

The app-link variables of the `public` service (every value public; unset is safe — the files answer 404,
the page says "the app" and shows ⛔ no store button). Values are owed at roster Row 29 (a) / (c):

| Variable | Holds |
| --- | --- |
| `APP_LINKS_IOS_APP_IDS` | comma list of `<TEAMID>.<bundleId>` (the production app) |
| `APP_LINKS_ANDROID_APPS` | JSON list `[{ "package": "…", "sha256": ["AA:BB:…"] }]` — the Play App Signing key's fingerprint (+ the upload key's) |
| `APP_STORE_URL_ANDROID` / `APP_STORE_URL_IOS` | the store listing (`https://play.google.com/…` / `https://apps.apple.com/…` only); unset ⇒ ⛔ no button |
| `APP_DISPLAY_NAME` | the app's display name on the fallback page — decided WITH the production identity; unset ⇒ "the app" |

The `jobs` service gains `APP_LINKS_BASE_URL` (the Trust's domain as an https origin — read by Story 6.27c). ⭐ Story 13.7: the `api`
service reads the SAME value, with `INVITE_LINKS_ENABLED` (exactly `1` ⇒ on; unset ⇒ off) — the member's invite link stays off until the
roster row `member-invite-links-live` closes. The edge rule that keeps Cloudflare's
challenges off the two files is `infra/cloudflare/waf.tf` (the `waf_custom` skip). Dev wires, operator applies (ADR-0011 §5) —
roster Row 29 (g).

⚠ **The origin's access log.** Traefik's access log (Dokploy's "Requests" monitoring) records `RequestPath` WITH the query string,
so `/peer-request?c=<code>` (and `/invite?c=<code>`) would be written at the origin even though the edge logs exclude it (`infra/cloudflare/README.md`,
Logpush fields). The operator keeps Traefik access logging OFF on this deployment, or drops the query from it — recorded at roster
Row 29 note (7).

## Migration trigger (§5.3 — recorded, not executed)

The Dokploy→Cloud Run/GKE migration trigger (2nd Pariwar **with a bespoke build** OR
≥70% host utilization, §5.3) is *evaluated + recorded* in `docs/runbooks/deploy.md`,
not executed here. The v1 multi-tenant single deployment + path-scope serves the SM-1
2nd-Pariwar demo without a migration.
