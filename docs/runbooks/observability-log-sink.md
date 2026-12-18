# Runbook: Application log sink — Ops Agent + Cloud Logging buckets

> **Status:** draft — authored by Story 14.7a; ⛔ executed. ⚠ Do ⛔ run it until the Trustee Panel has ruled on the
> 14.7-CR1-W4 note (`_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-18-14-7a-log-store-w4.md`;
> `-609` item 13): whether keeping the system's logs in Google's log store needs the lawyer first.
> ⇒ **RULED 2026-12-18 — Decision `2026-12-18-610`** (Trustee-ratified, DR + KB, option A): no lawyer needed for this log store,
> on the facts as put — Mumbai (`asia-south1`), 30 days, no names / mobile numbers / Aadhaar on a line. The wait above is discharged;
> if any of those facts would change (another region, longer retention, a field the censor removes today), it goes back to the Panel.
> **Owner role:** the operator (BigDev) — the dev agent wires, the operator applies (ADR-0011).
> **Last material edit:** 2026-12-18 by Story 14.7a (dev agent)
> **Architectural authority:** ADR-0050 contract 1 (1.5) and contract 5 · architecture §5.6 (Cloud Logging, per-log-class
> retention) · §5.3 (Dokploy v1) · "Data residency" · roster Row 72 (g) (`-608` item 2) · Row 62 (c) · `-609` DL7 A / DL8 A

## 1. Prerequisites

- The Dokploy host is a Google Compute Engine VM in `asia-south1`, inside the project VPC (`-609` item 1), with an
  attached service account (⛔ a service-account key — `infra/gcp/wif.tf`'s keyless posture).
- The TWT images run with `infra/dokploy/compose.yaml`'s `logging:` block (Docker `json-file`, `max-size: 50m`,
  `max-file: 5`) and `LOG_LEVEL` (default `info`).
- Terraform state for the environment exists (`infra/gcp/README.md`); you can run `terraform plan` / `apply` there.
- The Panel's ruling on the W4 note is recorded in `.decision-log.md` (see the banner above) — given: `-610`, option A.
- Google's data-processing terms (the processor contract DPDP Act s.8(2) needs) are accepted on the Trust's Google Cloud account
  — check and record it before step 1 (`deferred-work.md` 14.7a-D5; `-610` "What this does NOT cover").

## 2. Step-by-step procedure

1. **Terraform — buckets, sinks, exclusion.** In `infra/gcp`, set in the environment's (uncommitted) tfvars:
   `dokploy_host_instance_id` (the VM's numeric id), `dokploy_host_service_account_email` (its attached service account;
   grants `roles/logging.logWriter`), and — only if the VM is in another project — `log_sink_project_id`. Then
   `terraform plan` — expect the Story 14.7a block of `.terraform-plan-expectations.md` (9, or 10 with the service account) —
   and `terraform apply`.
2. **Ops Agent.** On the VM: install Google's Ops Agent (Google's install script for Linux VMs). Confirm the Docker
   json-file path: `ls /var/lib/docker/containers/*/*-json.log` lists one file per container. Copy
   `infra/dokploy/ops-agent.yaml` to `/etc/google-cloud-ops-agent/config.yaml`; restart the agent
   (`sudo systemctl restart google-cloud-ops-agent`); `sudo systemctl status google-cloud-ops-agent"*"` shows it running.
3. **Redeploy** the stack so the containers start with the `logging:` block (Docker applies log options to NEW containers
   only).

## 3. Rollback procedure

- Agent: restore the previous `/etc/google-cloud-ops-agent/config.yaml` (or remove the TWT pipeline) and restart the agent —
  lines stop flowing; `docker logs` keeps working (the json-file driver is local).
- Terraform: `terraform destroy -target=...` for the Story 14.7a resources, or revert `logging.tf` and apply. ⚠ Deleting a
  bucket deletes its logs. While the exclusion exists and the sinks do not, the host's lines are DROPPED — remove the
  exclusion first if you want them back in `_Default` (global — a data-residency step back; decide it, don't drift into it).

## 4. Verification checks

1. **An API line, by request id.** `curl -si https://<api-host>/api/v1/health -H 'x-request-id: logcheck-<date>'` — then in
   Logs Explorer, bucket `twt-<env>-logs-api`, query `jsonPayload.requestId="logcheck-<date>"`. PASS: at least the
   "incoming request" and "request completed" lines, each with `jsonPayload.service="api"`, `jsonPayload.logClass="api"`.
2. **A jobs line, by job name.** Bucket `twt-<env>-logs-jobs`, query `jsonPayload.queue:*` (or a cron's message, e.g.
   `jsonPayload.msg="idempotency-vacuum"`). PASS: a line with `jsonPayload.service="jobs"` and `jsonPayload.queue` set.
3. **Severity shown correctly.** An entry from (1) shows severity `INFO` in Logs Explorer (⛔ `DEFAULT`) — the agent's
   `lift_severity` step worked. A `warn` line shows `WARNING`.
4. **Retention read back.** `gcloud logging buckets describe twt-<env>-logs-api --location=asia-south1` (and `-jobs`,
   `-public`, `-other`): `retentionDays: 30`, `location` asia-south1.
5. **Nothing in `_Default`.** Query the `_Default` bucket for `resource.type="gce_instance"` over the last hour: ⛔ entries.
6. **Censoring holds in production.** In `twt-<env>-logs-api`, query a planted field name, e.g. `jsonPayload.mobile:*` —
   every hit's value is `[REDACTED]`.

**Recording the evidence (`-608` item 2 — BigDev writes it, ⛔ the dev agent).** When checks 1–4 pass, add a dated line to
roster Row 72's `notes` in `docs/launch-gate-inventory/inventory-roster.md` naming: the sink (Cloud Logging, the four
bucket ids, asia-south1); the two lines **by request id / job name only — ⛔ their content**; and the retention. Suggested
wording (fill the brackets): *"YYYY-MM-DD (g) EVIDENCE: production log sink Cloud Logging (twt-prod-logs-api / -jobs /
-public / -other, asia-south1, 30 days each, read back with `gcloud logging buckets describe`); apps/api line by request id
`[id]`; apps/jobs line for queue `[name]` — recorded by BigDev."* Then (g) is MET only together with Story 14.7a landed.

## 5. Contact escalation list

- The operator (BigDev) — owns the apply and the evidence line.
- The Trustee Panel — owns the W4 classification (counsel if they ask for it).

## Changelog

| Date | Change |
|---|---|
| 2026-12-18 | Created by Story 14.7a (authored, ⛔ executed). |
