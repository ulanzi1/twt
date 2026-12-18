# Application log sink — Story 14.7a (ADR-0050 contract 1.5; `-609` DL7 A / DL8 A; `-611` the catch-all's scope). AUTHORED, NOT
# applied by the dev agent (N6; ADR-0011: the dev agent WIRES, the operator APPLIES).
# The Trustee Panel's question (14.7-CR1-W4: does Google's own log store "receive members' personal data", ADR-0048 rule (iii))
# is RULED — Decision `-610` (Trustee-ratified, option A): no lawyer needed for this log store, on the facts as put
# (asia-south1, 30 days, no names / mobiles / Aadhaar); a change to any of them goes back to the Panel.
#
# Path (architecture §5.6 "Cloud Logging (structured logs) … per-log-class retention policy committed per data class"):
#   the api / jobs / public containers on the Dokploy host (a GCE VM in asia-south1, `-609` item 1) write one JSON line per
#   log call to stdout → Docker's json-file driver → Google's Ops Agent on the VM (`infra/dokploy/ops-agent.yaml`: parses
#   the Docker line, then the app's JSON, lifts `severity`) → Cloud Logging → the sinks below → ONE regional bucket per
#   log class (`jsonPayload.logClass`, set by @twt/logger: `api` | `jobs` | `public`).
#
# WHAT IS STORED, AND WHAT IS NOT (`-611`; `-610` is read verbatim, not widened):
#   - a line `@twt/logger` wrote under api | jobs | public → that class's bucket;
#   - a line `@twt/logger` wrote under ANY OTHER class (`unbound` — before the process logger is set, the seven CLI files — or
#     a future service) → the regional catch-all bucket (censored by the logger, inside `-610`);
#   - a line with NO `logClass` — Traefik's access log, Dokploy and its database, `admin`, the VM's syslog, raw stderr / crash
#     text — matches NO sink and is kept out of `_Default` by the exclusion: it is stored NOWHERE in Cloud Logging and stays in
#     the host's local json-file (`docker logs` on the VM). It still reaches Google's ingestion before the exclusion
#     discards it. Storing raw host output is a new disclosure → a new Panel note.
#
# Data residency (architecture "Data residency"; ADR-0050 contract 5): every bucket is `location = var.region`
# (`asia-south1`), i.e. STORED AT REST in asia-south1 — Cloud Logging's router processes an entry in the region that
# receives it, so this is a storage guarantee, not a processing one. The `_Default` bucket is GLOBAL, so the host's lines are
# EXCLUDED from it (below), and no line from the host is stored there.
#
# Retention (DL8 A): 30 days per class — inside roster Row 62 (c)'s ceiling ("a member id with a module id must not outlive
# 90 days in any log"); the out-of-repo retention matrix (architecture §2.12) carries the rows (BigDev's artefact).
# `-610` was ruled at 30 days: a longer retention goes back to the Panel (the 90-day validation is Row 62 (c)'s ceiling, not
# a permission).
#
# Sinks route on the log ENTRY's payload field (`jsonPayload.logClass`), not a label — a filter can match payload fields, so
# no agent-side label rewrite is needed. All of it lives in the project that hosts the Dokploy VM (`log_sink_project_id`,
# default `project_id`).

locals {
  log_sink_project = coalesce(var.log_sink_project_id, var.project_id)

  # The agent's entries are written against the VM (`gce_instance`). Narrowed to the Dokploy host when its instance id is
  # known (`dokploy_host_instance_id`), else every VM in the project (today the Dokploy host is the only one). ⚠ A WRONG or
  # STALE id (a rebuilt VM gets a new one) makes the sinks AND the exclusion stop matching together: the host's lines then go
  # to the global `_Default` bucket — re-run the runbook's check 5 after any VM change.
  dokploy_host_filter = var.dokploy_host_instance_id == null ? "resource.type=\"gce_instance\"" : "resource.type=\"gce_instance\" AND resource.labels.instance_id=\"${var.dokploy_host_instance_id}\""

  app_log_classes = toset(["api", "jobs", "public"])

  # `jsonPayload.logClass=("api" OR "jobs" OR "public")` — the SAME list the class sinks iterate, so a fourth class cannot be
  # added to one and forgotten in the other (apps/api/tests/unit/log-sink-routing.test.ts pins it).
  app_log_class_match = join(" OR ", [for c in sort(tolist(local.app_log_classes)) : "\"${c}\""])
}

# One user-defined bucket per log class, regional, with its own retention.
resource "google_logging_project_bucket_config" "app_log_class" {
  for_each = local.app_log_classes

  project        = local.log_sink_project
  location       = var.region
  bucket_id      = "twt-${var.environment}-logs-${each.key}"
  retention_days = var.app_log_retention_days[each.key]
  description    = "TWT ${each.key} server logs (Story 14.7a; ADR-0050 contract 1.5). Regional (${var.region}); ${var.app_log_retention_days[each.key]} days."

  lifecycle {
    precondition {
      condition     = var.region == "asia-south1"
      error_message = "The log buckets must be in asia-south1: a bucket's region cannot be changed, and Decision -610 was ruled on asia-south1."
    }
  }
}

# The catch-all: lines @twt/logger wrote under a class OTHER than api / jobs / public (`unbound`, a future service) — regional
# too. Raw host output (no logClass) is NOT stored (-611).
resource "google_logging_project_bucket_config" "host_other" {
  project        = local.log_sink_project
  location       = var.region
  bucket_id      = "twt-${var.environment}-logs-other"
  retention_days = var.host_other_log_retention_days
  description    = "Lines @twt/logger wrote under a log class other than api / jobs / public (unbound, a future service) — Story 14.7a, Decision -611. Regional (${var.region}). Raw host output is not stored."

  lifecycle {
    precondition {
      condition     = var.region == "asia-south1"
      error_message = "The log buckets must be in asia-south1: a bucket's region cannot be changed, and Decision -610 was ruled on asia-south1."
    }
  }
}

# One sink per class: the host's entries whose payload names that class.
resource "google_logging_project_sink" "app_log_class" {
  for_each = local.app_log_classes

  project     = local.log_sink_project
  name        = "twt-${var.environment}-logs-${each.key}"
  destination = "logging.googleapis.com/projects/${local.log_sink_project}/locations/${var.region}/buckets/${google_logging_project_bucket_config.app_log_class[each.key].bucket_id}"
  filter      = "${local.dokploy_host_filter} AND jsonPayload.logClass=\"${each.key}\""
  description = "Routes the ${each.key} log class to its regional bucket (Story 14.7a)."
}

# The catch-all sink: the host's entries WITH a log class that is none of the three (-611). A line with no log class at all
# matches no sink.
resource "google_logging_project_sink" "host_other" {
  project     = local.log_sink_project
  name        = "twt-${var.environment}-logs-other"
  destination = "logging.googleapis.com/projects/${local.log_sink_project}/locations/${var.region}/buckets/${google_logging_project_bucket_config.host_other.bucket_id}"
  filter      = "${local.dokploy_host_filter} AND jsonPayload.logClass:* AND NOT jsonPayload.logClass=(${local.app_log_class_match})"
  description = "Routes lines @twt/logger wrote under another log class to the regional catch-all bucket (Story 14.7a, Decision -611)."
}

# Keep the host's lines OUT of the global `_Default` bucket (data residency): a project-level exclusion on the `_Default`
# sink — its own filter is left untouched (managing `_Default` as a `google_logging_project_sink` would take it over).
# `depends_on` the sinks and buckets (CR1-P31): sinks and exclusions each take minutes to apply, and an exclusion that lands
# first drops the lines that arrive before the sinks do; on destroy the exclusion goes first for the same reason.
resource "google_logging_project_exclusion" "host_out_of_default" {
  project     = local.log_sink_project
  name        = "twt-${var.environment}-host-logs-out-of-default"
  description = "The Dokploy host's lines go to the regional twt-* buckets only (or nowhere), never the global _Default bucket (Story 14.7a)."
  filter      = local.dokploy_host_filter

  depends_on = [
    google_logging_project_bucket_config.app_log_class,
    google_logging_project_bucket_config.host_other,
    google_logging_project_sink.app_log_class,
    google_logging_project_sink.host_other,
  ]
}

# The Dokploy VM's attached service account writes logs (KEYLESS — no service-account key, `wif.tf`'s posture). The VM is
# not in Terraform yet, so its service account is an input; unset ⇒ the operator grants `roles/logging.logWriter` by hand.
resource "google_project_iam_member" "dokploy_host_log_writer" {
  count = var.dokploy_host_service_account_email == null ? 0 : 1

  project = local.log_sink_project
  role    = "roles/logging.logWriter"
  member  = "serviceAccount:${var.dokploy_host_service_account_email}"
}
