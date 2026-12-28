# Runbook: Application log sink — Ops Agent + Cloud Logging buckets

> **Status:** draft — authored by Story 14.7a; not executed.
> **The Panel's question is ruled.** Decision `2026-12-18-610` (Trustee-ratified, DR + KB, option A): no lawyer is needed for
> keeping the system's logs in Google's log store, on the facts as put — Mumbai (`asia-south1`), 30 days, no names / mobile
> numbers / Aadhaar on a line. If any of those facts would change (another region, a longer retention, a field the censor removes
> today), it goes back to the Trustee Panel first. The W4 note is
> `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-18-14-7a-log-store-w4.md`.
> **What the sink stores — Decision `2026-12-18-611`.** Only lines `@twt/logger` wrote: the `api`, `jobs` and `public` classes each
> go to their own bucket; a line the logger wrote under any other class (`unbound`, a future service) goes to the `-other` bucket.
> A host line with **no** `logClass` — Traefik's access log, Dokploy and its database, `admin`, the VM's syslog, raw stderr or
> crash text — is **not stored in Cloud Logging**; it stays in the host's local Docker log (`docker logs <container>` on the VM).
> It still reaches Google's ingestion before the exclusion discards it. Storing raw host output would be a new disclosure and
> needs its own Panel note.
> **Owner role:** the operator (BigDev) — the dev agent wires, the operator applies (ADR-0011).
> **Last material edit:** 2026-12-18 by the Story 14.7a code review (round 1, chunk 4)
> **Architectural authority:** ADR-0050 contract 1 (1.5) and contract 5 · architecture §5.6 (Cloud Logging, per-log-class
> retention) · §5.3 (Dokploy v1) · "Data residency" · roster Row 72 (g) (`-608` item 2) · Row 62 (c) · `-609` DL7 A / DL8 A · `-611`

## 1. Prerequisites

- The Dokploy host is a Google Compute Engine VM in `asia-south1`, inside the project VPC (`-609` item 1), with an
  attached service account (no service-account key — `infra/gcp/wif.tf`'s keyless posture).
- **The VM's access scopes** include `cloud-platform`, or `logging.write` and `monitoring.write`. Scopes are checked in addition
  to the IAM role: without them the agent is not authorised and no line flows, whatever `roles/logging.logWriter` says
  (`gcloud compute instances describe <vm> --format='value(serviceAccounts[].scopes)'`).
- **The agent's default metrics pipeline** also needs `roles/monitoring.metricWriter`. Without it the agent logs
  `PERMISSION_DENIED` errors for its own metrics (those lines are agent output, not TWT lines, and are not stored). Grant the
  role, or turn the metrics pipeline off in the agent config — the operator's call; Terraform here grants only `logWriter`.
- **Ops Agent version 2.14.0 or later** (`modify_fields`, used by `lift_severity`, is documented from 2.14.0). The config's
  `app_json` step uses `parse_json`'s `field` option, which is in the agent's source but **not** on Google's public configuration
  page: check 2 below proves it works on the host — if the line lacks `jsonPayload.logClass`, the agent ignored `field`; upgrade
  the agent before going on.
- The TWT images run with `infra/dokploy/compose.yaml`'s `logging:` block (Docker `json-file`, `max-size: 50m`,
  `max-file: 5`; now also on `admin`) and `LOG_LEVEL` (default `info`). That rotation is by size only: a quiet container keeps
  its lines on the VM disk for as long as it takes to fill the file — there is no age limit (`deferred-work.md` 14.7a-CR1-W10),
  and the host-local copy also holds the raw host lines that Cloud Logging does not.
- Terraform state for the environment exists (`infra/gcp/README.md`); you can run `terraform plan` / `apply` there.
- Google's data-processing terms (the processor contract DPDP Act s.8(2) needs) are accepted on the Trust's Google Cloud account
  — check and record it before step 1 (`deferred-work.md` 14.7a-D5; `-610` "What this does NOT cover").

## 2. Step-by-step procedure

1. **Terraform — buckets, sinks, exclusion.** In `infra/gcp`, set in the environment's (uncommitted) tfvars:
   `dokploy_host_instance_id` (the VM's numeric id: `gcloud compute instances describe <vm> --format='value(id)'`; digits only —
   the variable rejects anything else), `dokploy_host_service_account_email` (its attached service account; grants
   `roles/logging.logWriter`), and — only if the VM is in another project — `log_sink_project_id`. Keep `region` at
   `asia-south1` (a precondition refuses anything else) and the retention at 30 days (a longer retention goes to the Panel
   first, `-610`). Then `terraform plan` — expect the Story 14.7a block of `.terraform-plan-expectations.md` (9, or 10 with the
   service account) — and `terraform apply`.
2. **Wait until every sink is live.** Sinks and exclusions each take a few minutes to apply. The exclusion is created last
   (`depends_on`), but confirm in Logs Router (or `gcloud logging sinks list`) that all four `twt-<env>-logs-*` sinks are
   present **before** starting the agent: a line that arrives while the exclusion is live and a sink is not is dropped.
3. **Redeploy FIRST.** Redeploy the stack so the containers start with the `logging:` block (Docker applies log options to NEW
   containers only). This comes BEFORE the agent on purpose: a new container has a new, empty log file, so the agent starts with
   no history to re-ingest — a first install over old json-file files would read them from the start (the files receiver reads
   from the head) and, if the timestamp mapping were wrong, stamp them as "now" for another 30 days. (`admin` and the host's other
   containers keep their old files; their lines carry no `logClass` and are not stored, `-611`.)
4. **Ops Agent.** On the VM: install Google's Ops Agent (Google's install script for Linux VMs). Confirm the Docker
   json-file path: `ls /var/lib/docker/containers/*/*-json.log` lists one file per container. Copy
   `infra/dokploy/ops-agent.yaml` to `/etc/google-cloud-ops-agent/config.yaml`; restart the agent
   (`sudo systemctl restart google-cloud-ops-agent`) and confirm the services are running
   (`sudo systemctl status 'google-cloud-ops-agent*'`). Read the agent's own log for a configuration error on restart; check 2
   below is what proves the config parsed the app's JSON.
5. **After any VM change** (a rebuild, a replacement, a new instance id): update `dokploy_host_instance_id`, re-apply, and
   re-run check 5. The sinks and the exclusion filter on the instance id; a stale id makes them stop matching together and the
   host's lines then land in the global `_Default` bucket.

## 3. Rollback procedure

- Agent: restore the previous `/etc/google-cloud-ops-agent/config.yaml` (or remove the TWT pipeline) and restart the agent —
  lines stop flowing; `docker logs` keeps working (the json-file driver is local). This is the preferred rollback.
- Terraform: to remove the sink, remove the Story 14.7a resources in `logging.tf` and apply (or
  `terraform destroy -target=google_logging_project_exclusion.host_out_of_default` and then the sinks, buckets in turn).
  Deleting a bucket deletes its logs. A deleted bucket stays in `DELETE_REQUESTED` for 7 days, Logging keeps routing to it while
  a sink exists, and **its id cannot be reused** in that time — a destroy followed by an apply inside the week fails on
  `twt-<env>-logs-*`. While the exclusion exists and the sinks do not, the host's lines are dropped: remove the exclusion first
  if you want them back in `_Default` (global — a data-residency step back; decide it, do not drift into it).

## 4. Verification checks

1. **An API line, by request id.** `curl -si https://<api-host>/api/v1/_meta/health -H 'x-request-id: logcheck-<date>'` — then in
   Logs Explorer, bucket `twt-<env>-logs-api`, query `jsonPayload.requestId="logcheck-<date>"`. PASS: at least the
   "incoming request" and "request completed" lines, each with `jsonPayload.service="api"`, `jsonPayload.logClass="api"`.
2. **A jobs line, by job name.** Bucket `twt-<env>-logs-jobs`, query `jsonPayload.queue:*` (or a cron's message, e.g.
   `jsonPayload.msg="idempotency-vacuum"`). PASS: a line with `jsonPayload.service="jobs"` and `jsonPayload.queue` set.
3. **Severity and time shown correctly.** An entry from (1) shows severity `INFO` in Logs Explorer (not `DEFAULT`) — the agent's
   `lift_severity` step worked; a `warn` line shows `WARNING`, and `fatal` shows `CRITICAL`. The entry's timestamp is the line's
   own time, not the time the agent read it: compare the entry timestamp with `jsonPayload.time` (epoch milliseconds) — they
   agree to the second. (The agent takes Docker's `time` as the entry timestamp; if the two differ by more than a few seconds,
   the `time_format` in `ops-agent.yaml` did not match, and a first install would re-stamp the host's old log history as "now".)
4. **Retention read back.** `gcloud logging buckets describe twt-<env>-logs-api --location=asia-south1` (and `-jobs`,
   `-public`, `-other`): `retentionDays: 30`, `location` asia-south1.

Checks 5–7 are recommended. They are **not** part of the evidence line below — that wording is `-608` item 2's.

5. **Nothing from the host in `_Default`.** Query the `_Default` bucket for `resource.type="gce_instance"` over the last hour:
   no entries. Re-run it after any VM change (step 5 above).
6. **A raw host line is stored nowhere (`-611`).** Start a request through Traefik (any route) and read the line in
   `docker logs` on the VM; then in Logs Explorer search every `twt-<env>-logs-*` bucket and `_Default` for it
   (`jsonPayload.log:"<a distinctive part of the line>"`): no hit. And the `-other` bucket holds only lines whose
   `jsonPayload.logClass` is none of `api` / `jobs` / `public` (typically `unbound`).
7. **Censoring holds in production.** In `twt-<env>-logs-api`, query the censored key names (e.g. `jsonPayload.mobile:*` OR
   `jsonPayload.email:*`): there are normally no hits; if there are, every value is `[REDACTED]`. The censor itself is proven by
   the unit suite (`packages/logger/tests`), not by this query: do not plant a Tier-1 value in production to test it.

**Recording the evidence (`-608` item 2 — BigDev writes it, not the dev agent).** When checks 1–4 pass, add a dated line to
roster Row 72's `notes` in `docs/launch-gate-inventory/inventory-roster.md` naming: the sink (Cloud Logging, the four
bucket ids, asia-south1); the two lines **by request id / job name only — never their content**; and the retention. Suggested
wording (fill the brackets): *"YYYY-MM-DD (g) EVIDENCE: production log sink Cloud Logging (twt-prod-logs-api / -jobs /
-public / -other, asia-south1, 30 days each, read back with `gcloud logging buckets describe`); apps/api line by request id
`[id]`; apps/jobs line for queue `[name]` — recorded by BigDev."* Then (g) is MET only together with Story 14.7a landed.

### Error lines that need a person: "the outcome … is unknown"

The connection to the database broke while something was being saved, and the database could not be asked afterwards whether it was saved. The server asks for about one second when the database
refuses at once (a short restart is enough), and for four seconds at most. Nothing repairs the audit log afterwards (accepted, `2026-12-28-706` item 3), so a person looks. Search for
`jsonPayload.msg:"is unknown"` at severity ERROR.

**`[settled-commit] the outcome of the COMMIT is unknown`** — a setting. The line carries `auditId` (call it X) and `code`. Its audit line is in the log; whether the setting was changed is the
question. Find the Pariwar first: `SELECT pariwar_id, action, recorded_at FROM audit_log_entries WHERE audit_id = X`.

| `code` | Where to look | What it means |
|---|---|---|
| `nominee_bank_masking.outcome_unknown` | **every** version of that Pariwar in `pariwar_nominee_bank_masking_schedule` | A version with `audit_id` X: it was saved. None: it was not. |
| `pariwar.drive_target_outcome_unknown` | the one row of that Pariwar in `pariwar_drive_target_visibility` | Look up the audit line of the `audit_id` that the row carries. **It is X:** saved. **It is older than X, or there is no row:** not saved. **It is newer than X: it cannot be known** whether X was saved and then replaced, or never saved. Write that down. |
| `pariwar.directory_publication_outcome_unknown` | the one row of that Pariwar in `pariwar_directory_publication` | The same. |

⚠ When the two audit lines are only seconds apart, two people saved at the same moment, and "older" proves nothing: treat it as "cannot be known".

**`[pool-fixed-amount] the outcome of the COMMIT is unknown`** — the contribution amount. The line carries a `pariwarId`. A trustee was entering, approving or withdrawing a
change. Look at that Pariwar's newest row (`entered_at`) in `pool_fixed_amount_proposals`: is it there, approved (`approved_at`) or withdrawn (`closed_at`)? An approval also wrote the newest version in
`pool_fixed_amount_schedule`. What is there has no audit event, and for an approval no notification went out.

**`the outcome of an audit line is unknown`** — the audit line itself, for any action in the system. The line carries `auditId` and `action`. It says nothing about whether the thing was done. Look
whether `audit_log_entries` holds that id, and then:

| `action` | The id is in the log | The id is not in the log |
|---|---|---|
| ends in `_rolled_back` | Nothing is wrong: the change was tried and undone, and the log says so. | ⚠ The change was tried and undone, but the **earlier** line with the same action (without `_rolled_back`) and the same `resource_locator` still says that it was made. |
| the code **gives up** when the line cannot be written: every `withCompensatingAudit`, and every `writeAuditEntry` whose error is passed on or answered with a refusal (a rule or terms version, an opt-in from a message, a search, an opened statement) | ⚠ The line stands for something that was **not** done or shown. | Nothing is wrong: no line, and nothing was done. |
| the code **carries on** without the line, or the thing was already done (a sign-in, a key use, an export, a lead sent to a partner, a reassignment) | Nothing is wrong. | ⚠ The thing **may well have happened**; only its record is missing. |

To tell the second row from the third, find the action's name in the code and see what happens when writing the line fails. `audit.cross_tenant_access` is in both: its first line (`response_status`
102) belongs to the second row, its closing line (200 or 500) to the third. The error line does not say which it was, so if the id is not in the log it cannot be known.

Write down what was found, with the audit id. ⛔ Never add, change or delete an audit row by hand: the chain breaks. If a setting was not saved, tell the person
who tried to change it.

## 5. Contact escalation list

- The operator (BigDev) — owns the apply and the evidence line.
- The Trustee Panel — owns any change to the facts `-610` was ruled on, and any widening of what the sink stores (`-611`).

## Changelog

| Date | Change |
|---|---|
| 2026-12-18 | Created by Story 14.7a (authored, not executed). |
| 2026-12-18 | Story 14.7a code review, round 2 — the order: REDEPLOY first (step 3), THEN the agent (step 4), so a first install has no container history to re-ingest. |
| 2026-12-18 | Story 14.7a code review, round 1, chunk 4 — Decision `-611` (what the sink stores) and the review's runbook patches: the real health route (`/api/v1/_meta/health`); access scopes, the metrics-pipeline role and a minimum agent version; "wait until every sink is live" before the agent; re-check after a VM change; the time check; checks 5–7 marked recommended (not part of the `-608` evidence line); the 7-day bucket-delete trap in the rollback; plain words in place of the record register's glyphs. |
| 2026-12-28 | `2026-12-28-706` item 3: what to check when an error line says that an outcome is unknown. |
