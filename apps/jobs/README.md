# @twt/jobs

Batch / scheduled jobs workspace. Per architecture §1.7 (job queue) + §Project
Structure, this is the home for background work that runs outside the request
path. Substantive jobs land per their owning Story.

## Story 1.10 — off-site audit-log mirror (`src/audit/`)

The 6-hourly replication of new `audit_log_entries` rows to the
Object-Retention-Locked GCS bucket in the **separate** `twt-audit-mirror` GCP
project (AR-9/10, §2.10a, AC-3/AC-4).

| File                             | Purpose                                                                                                        |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `src/audit/mirror.ts`            | `pushNewAuditLinesToMirror` + `MirrorTarget`/`WatermarkStore` ports + in-memory fakes + `MIRROR_MODE` resolver |
| `src/audit/gcs-mirror-target.ts` | Live GCS adapter (dynamically imported in `MIRROR_MODE=live`; no-overwrite via `ifGenerationMatch:0`)          |
| `src/audit/cli.ts`               | CLI entrypoint (`pnpm --filter @twt/jobs audit:mirror`)                                                        |

Behaviour:

- Reads audit rows after the watermark via the **service pool** (BYPASSRLS → the
  true global chain across all tenants) and writes ONE append-only segment object
  per run, named by the seq range it carries (`audit/segment-<minSeq>-<maxSeq>.jsonl`,
  one canonical-JSON line per row). No overwrites (Object Retention Lock + the
  in-memory fake both reject re-writes).
- **`MIRROR_MODE`** (mirrors `KMS_TEST_MODE`): `fake` (default; in-memory, used by
  local/CI tests) | `live` (GCS, requires `AUDIT_MIRROR_BUCKET`). The fake target
  - `WatermarkStore` make the push fn fully unit-testable without GCS.
- **6-hourly cadence** is wired with **pg-boss cron at Story 1.12** (pg-boss is not
  installed yet); this CLI is the invocable unit. The live Terraform apply
  (`infra/gcp/audit-mirror.tf`) + the durable watermark store are deferred (Story
  1.5 D1-1.5 precedent). v1 seeds the watermark from `AUDIT_MIRROR_SINCE_SEQ`.

The mirror IaC + the §2.10a quarterly attestation live at
[`infra/gcp/audit-mirror.tf`](../../infra/gcp/audit-mirror.tf) +
[`docs/runbooks/audit-mirror-attestation.md`](../../docs/runbooks/audit-mirror-attestation.md).

## Story 1.11a — audit-log integrity verification (`src/audit/`)

The job that **walks** the global hash chain Story 1.10 built and records a verdict
to `audit_integrity_checks` (`packages/domain`). Story 1.10 shipped the _verifiable_
chain + the _pure_ `verifyChainSegment`; 1.11a is the orchestration around it.

| File                                   | Purpose                                                                                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/audit/integrity-check.ts`         | `verifyAuditChain` (the one fn for all three triggers) + the pure `verifyChainWalk` + `ChunkReader`s                                       |
| `src/audit/integrity-observability.ts` | `IntegrityObservabilitySink` / `IntegrityAlerter` ports + structured-log fakes + capturing fakes + `INTEGRITY_OBSERVABILITY_MODE` resolver |
| `src/audit/integrity-cli.ts`           | CLI / cron entrypoint (`pnpm --filter @twt/jobs audit:verify-integrity`)                                                                   |

Behaviour:

- Walks `audit_log_entries` in ascending `seq` **in chunks** (default 1000) via the
  **service pool** (BYPASSRLS → the true global chain). Each chunk is verified by the
  reused `verifyChainSegment`; the walk adds the two checks that pure function can't
  do alone (DD-2 / CR-D2-1.10): a **genesis anchor** (the chain head must have
  `prevAuditHash === null`) and a **cross-chunk stitch** (each non-first chunk's first
  row must link to the prior chunk's last `auditHash`). It is **gap-tolerant** — burned
  IDENTITY `seq` values are expected; linkage is by hash, never by seq contiguity.
- **Three triggers, one function** (DD-4): the **daily cron**
  ([`.github/workflows/nightly-integrity.yml`](../../.github/workflows/nightly-integrity.yml),
  `30 20 * * *` UTC = 02:00 IST), the **on-demand** `POST /api/v1/audit/verify-integrity`
  (apps/api — GLOBAL, `requireAdminSession`-gated), and the **post-mirror** hook (a direct
  call at the end of `audit:mirror`, wired in the entrypoint so the pure mirror fn stays
  uncoupled) all call `verifyAuditChain`.
- **`INTEGRITY_OBSERVABILITY_MODE`** (mirrors `MIRROR_MODE`): `fake` (default;
  structured-log sink + alerter) | `live` (fails closed — the Cloud Monitoring adapter
  is the Category-5 graduation, §5.6). Every completion is published (AC-4); a broken
  chain additionally fires the alerter (AC-5). The CLI exits non-zero on a broken chain.
- **Deferred** (recorded in `deferred-work.md`): verify-from-cold-mirror (a new
  `ChunkReader`, DD-1), live observability/alerting (DD-5 → Category 5), the prod-pointed
  nightly run + canonical pg-boss cron (DD-4 → Story 1.12), the full RBAC `audit.verify`
  gate (a global-scope preHandler). The trustee verification UI is **Story 1.11b**.

## Story 1.12 — pg-boss worker runtime (`src/boot.ts`)

The long-lived worker process for this workspace — the canonical job-queue + idempotency
substrate every downstream consumer reuses (AR-5 / AR-58). Unlike the one-shot CLIs above,
`boot.ts` stays up: it constructs the boss, registers workers, schedules crons, serves a
health endpoint, and drains on SIGTERM. The Dockerfile `CMD` runs `node --import tsx apps/jobs/src/boot.ts`
(Story 14.9: from the source, as in development; the built files cannot run).

| File          | Purpose                                                                                                                 |
| ------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `src/boot.ts` | pg-boss boot + `pgboss`-schema start + health endpoint + SIGTERM graceful drain + worker registration + cron scheduling |

Behaviour:

- Constructs the boss via `@twt/queue`'s `createQueueClient` from `SERVICE_DATABASE_URL ??
resolveConnectionString()` (the BYPASSRLS service login in prod; the app connection
  locally — the integrity-cli pattern). pg-boss stores its queue objects in a dedicated
  **`pgboss` schema** (§5.11), created on first `start()` (the connection role needs CREATE
  then; CI's superuser has it — see the runbook for prod).
- **First and only consumer this story:** the **idempotency-TTL vacuum** (AC-5) — a real
  pg-boss cron (`QUEUE_NAMES.IDEMPOTENCY_VACUUM`, default hourly IST, `tz: 'Asia/Kolkata'`)
  whose handler runs `idempotency.purgeExpiredKeys(pool)` (`DELETE FROM idempotency_keys
WHERE expires_at < now()`). Proves the cron + worker-registration substrate end-to-end.
- v12 `work()` handlers receive an **ARRAY** of jobs; returning a value stores it in the job
  `output`; an unhandled throw auto-fail()s + retries. Health endpoint at `/health`
  (200/503); SIGTERM/SIGINT → graceful drain via `stopQueueClient`.
- The idempotency **keyed store** (`@twt/domain` `idempotency.createKeyedStore`:
  `claim`/`recordResult`/`getResult`) is the replay-safe primitive (AC-2/AC-4) — distinct
  from pg-boss `singletonKey` (enqueue-dedupe only, DD-5). Both compose.
- **Deferred (DD-4, `deferred-work.md`):** the 6-hourly audit-mirror cron (D2-1.10) and the
  nightly integrity cron (D3-1.11a) do NOT graduate here — they need a durable watermark
  table + prod creds. 1.12 only proves the substrate with the TTL vacuum. **Enqueue-from-
  apps/api is out of scope** (no real consumer until Epic 7); `@twt/queue` is importable by
  apps/api but no live send path is wired.

Full operational detail: [`docs/runbooks/job-queue-operations.md`](../../docs/runbooks/job-queue-operations.md).

## Story 6.25 — the staff email of a suspicion refusal (`src/scheduler/claim-suspicion-staff-emails.ts`)

Every Pariwar Admin appointed (Pariwar-wide) before a `-239` refusal, active and with a login, is emailed ONCE per standing
refusal: *"a claim was refused on suspicion of a nominee change — open the list"* (`-262` FQ3 A) — no names, no note, only the
list link. A 15-minute IST sweep (`claim.suspicion.staff_email.sweep`) enqueues one child per (claim, recipient)
(`claim.suspicion.staff_email.send`); decisions in `.decision-log.md` `2026-10-09-299`, the transport in ADR-0040.

**Configuration — FAIL-CLOSED** (`src/scheduler/staff-email-config.ts`). Unset in every environment until launch-gate roster
Row 24 closes ⇒ the sweep HOLDS every email (writes ⛔ NEW row) and raises one alarm per run. A secret NAME that is set but cannot be
resolved also HOLDS — it does ⛔ fail boot (a recorded divergence from the SMS gateway's rule). ⭐ EVERY client config gap
(an unresolvable secret, missing credentials, a bad region / host / sender, an unknown provider name — and an unusable
`ADMIN_APP_ORIGIN` once a provider is configured) raises ONE boot alarm;
only an UNSET provider (deliberately off) is silent at boot.

| Variable | Meaning |
| --- | --- |
| `STAFF_EMAIL_PROVIDER` | `ses` or `zeptomail`; unset ⇒ held (`config:provider_unset`), any other value ⇒ held (`config:provider_unknown`) |
| `STAFF_EMAIL_FROM` | the sender address (ASCII) — a MONITORED mailbox (bounces are ⛔ ingested) |
| `ADMIN_APP_ORIGIN` | the list link's base — an `https://` origin with ⛔ no path (else held: `config:admin_app_origin_invalid`) |
| `STAFF_EMAIL_SES_ACCESS_KEY_ID_SECRET_NAME` | Secret Manager name of the SES access key id (local fallback env: `STAFF_EMAIL_SES_ACCESS_KEY_ID_ENV_FALLBACK`, default `STAFF_EMAIL_SES_ACCESS_KEY_ID`) |
| `STAFF_EMAIL_SES_SECRET_ACCESS_KEY_SECRET_NAME` | Secret Manager name of the SES secret key (fallback `STAFF_EMAIL_SES_SECRET_ACCESS_KEY_ENV_FALLBACK`, default `STAFF_EMAIL_SES_SECRET_ACCESS_KEY`) |
| `STAFF_EMAIL_SES_REGION` | default `ap-south-1` |
| `STAFF_EMAIL_SES_CONFIGURATION_SET` | optional; it must carry ⛔ OPEN/CLICK event destination (tracking stays off) |
| `STAFF_EMAIL_ZEPTOMAIL_TOKEN_SECRET_NAME` | Secret Manager name of the ZeptoMail send-mail token (fallback `STAFF_EMAIL_ZEPTOMAIL_TOKEN_ENV_FALLBACK`, default `STAFF_EMAIL_ZEPTOMAIL_TOKEN`) |
| `STAFF_EMAIL_ZEPTOMAIL_HOST` | default `https://cpaas.zoho.in` (the India data centre; ZeptoMail is now *Zoho CPaaS*) |

Before any row is written, the sweep runs a provider pre-flight (SES `GetAccount`: sending enabled AND out of the sandbox;
ZeptoMail has none). Provider errors are classified by their error NAME — an account or config fault is HELD (the row stays
`attempting`, alarmed once per fault), ⛔ a final failure. ⛔ An address or a provider error message is ever logged or stored.
⭐ A HELD run (a config gap or a failing pre-flight) PARKS every in-flight row past its lease (⛔ live child holds one) and skips the
three-day give-up; the next child re-claims a parked row and credits its give-up anchor (`aging_since`) the time it sat parked, so
a hold never burns a row it parked, and repeated short holds credit only their own length (`2026-10-09-300` / `-301`). ⚠ A pre-flight hold does ⛔ stop children already queued or retrying.

## Story 6.30 — the app-link base URL (`APP_LINKS_BASE_URL`)

| Variable | Meaning |
| --- | --- |
| `APP_LINKS_BASE_URL` | the base of every app link a text carries (`<base>/peer-request?c=<code>`) — the Trust's domain as an `https://` ORIGIN with ⛔ no path, query, credentials or fragment (a trailing `/` is accepted and stripped). Validated EVERY run by the shared `resolveHttpsOrigin` (`src/scheduler/staff-email-config.ts` — the same validator as `ADMIN_APP_ORIGIN`, ⛔ never a copy); invalid / unset ⇒ `null`. ⛔ No code default. |

⭐ Ownership (`2026-10-10-312` AL5): Story 6.30 owns the validator, this row and the `compose.yaml` jobs-block line; **Story 6.27c**
owns the boot read (the `boot.ts` `ADMIN_APP_ORIGIN` shape), the dep, and its sweep's hold `config:app_links_base_url_invalid` — ⛔
nothing reads the variable before 6.27c lands. An env var, ⛔ not a Secret Manager key: a dotted secret id (`app_links.base_url`) is
the recorded unverified-defect shape. The domain is roster Row 29 (b) — ONE fact in four settings (`APP_LINKS_BASE_URL`,
`APP_LINKS_HOST`, `PUBLIC_SITE_ORIGIN`, `EXPO_PUBLIC_PUBLIC_SITE_ORIGIN`).
