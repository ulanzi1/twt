# Application log sink — Story 14.7a (ADR-0050 contract 1.5; `-609` DL7 A / DL8 A). AUTHORED, ⛔ applied by the dev agent
# (N6; ADR-0011: the dev agent WIRES, the operator APPLIES). ⚠ The APPLY also waits on the Trustee Panel's ruling on the
# 14.7-CR1-W4 note (`-609` item 13): whether Google's own log store "receives members' personal data" (ADR-0048 rule (iii)).
# ⇒ RULED 2026-12-18 by Decision `-610` (Trustee-ratified, option A): no lawyer needed for this log store, on the facts as put
#   (asia-south1, 30 days, no names / mobiles / Aadhaar) — a change to any of them goes back to the Panel. The wait is discharged.
#
# Path (architecture §5.6 "Cloud Logging (structured logs) … per-log-class retention policy committed per data class"):
#   the api / jobs / public containers on the Dokploy host (a GCE VM in asia-south1, `-609` item 1) write one JSON line per
#   log call to stdout → Docker's json-file driver → Google's Ops Agent on the VM (`infra/dokploy/ops-agent.yaml`: parses
#   the Docker line, then the app's JSON, lifts `severity`) → Cloud Logging → the sinks below → ONE regional bucket per
#   log class (`jsonPayload.logClass`, set by @twt/logger: `api` | `jobs` | `public`), plus a regional catch-all for every
#   other line the agent ships (Traefik, admin, Dokploy's own containers, the VM's syslog, crash output with no logClass).
#
# Data residency (architecture "Data residency"; ADR-0050 contract 5): every bucket is `location = var.region`
# (`asia-south1`) — the `_Default` bucket is GLOBAL, so the agent's lines are EXCLUDED from it (below), and ⛔ line from the
# host lands outside asia-south1.
#
# Retention (DL8 A): 30 days per class — inside roster Row 62 (c)'s ceiling ("a member id with a module id must not outlive
# 90 days in any log"); the out-of-repo retention matrix (architecture §2.12) carries the rows (BigDev's artefact).
#
# Sinks route on the log ENTRY's payload field (`jsonPayload.logClass`), ⛔ a label — a filter can match payload fields, so
# no agent-side label rewrite is needed. All of it lives in the project that hosts the Dokploy VM (`log_sink_project_id`,
# default `project_id`).

locals {
  log_sink_project = coalesce(var.log_sink_project_id, var.project_id)

  # The agent's entries are written against the VM (`gce_instance`). Narrowed to the Dokploy host when its instance id is
  # known (`dokploy_host_instance_id`), else every VM in the project (today the Dokploy host is the only one).
  dokploy_host_filter = var.dokploy_host_instance_id == null ? "resource.type=\"gce_instance\"" : "resource.type=\"gce_instance\" AND resource.labels.instance_id=\"${var.dokploy_host_instance_id}\""

  app_log_classes = toset(["api", "jobs", "public"])
}

# One user-defined bucket per log class, regional, with its own retention.
resource "google_logging_project_bucket_config" "app_log_class" {
  for_each = local.app_log_classes

  project        = local.log_sink_project
  location       = var.region
  bucket_id      = "twt-${var.environment}-logs-${each.key}"
  retention_days = var.app_log_retention_days[each.key]
  description    = "TWT ${each.key} server logs (Story 14.7a; ADR-0050 contract 1.5). Regional (${var.region}); ${var.app_log_retention_days[each.key]} days."
}

# The catch-all: every OTHER line the agent ships from the host (no TWT log class) — regional too.
resource "google_logging_project_bucket_config" "host_other" {
  project        = local.log_sink_project
  location       = var.region
  bucket_id      = "twt-${var.environment}-logs-other"
  retention_days = var.host_other_log_retention_days
  description    = "Every other line from the Dokploy host (Traefik, admin, Dokploy, syslog, crash output) — Story 14.7a. Regional (${var.region})."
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

# The catch-all sink: the host's entries with NO TWT log class.
resource "google_logging_project_sink" "host_other" {
  project     = local.log_sink_project
  name        = "twt-${var.environment}-logs-other"
  destination = "logging.googleapis.com/projects/${local.log_sink_project}/locations/${var.region}/buckets/${google_logging_project_bucket_config.host_other.bucket_id}"
  filter      = "${local.dokploy_host_filter} AND NOT jsonPayload.logClass:*"
  description = "Routes every other line from the Dokploy host to the regional catch-all bucket (Story 14.7a)."
}

# Keep the host's lines OUT of the global `_Default` bucket (data residency): a project-level exclusion on the `_Default`
# sink — its own filter is left untouched (managing `_Default` as a `google_logging_project_sink` would take it over).
resource "google_logging_project_exclusion" "host_out_of_default" {
  project     = local.log_sink_project
  name        = "twt-${var.environment}-host-logs-out-of-default"
  description = "The Dokploy host's lines go to the regional twt-* buckets only, ⛔ the global _Default bucket (Story 14.7a)."
  filter      = local.dokploy_host_filter
}

# The Dokploy VM's attached service account writes logs (KEYLESS — ⛔ a service-account key, `wif.tf`'s posture). The VM is
# ⛔ in Terraform yet, so its service account is an input; unset ⇒ the operator grants `roles/logging.logWriter` by hand.
resource "google_project_iam_member" "dokploy_host_log_writer" {
  count = var.dokploy_host_service_account_email == null ? 0 : 1

  project = local.log_sink_project
  role    = "roles/logging.logWriter"
  member  = "serviceAccount:${var.dokploy_host_service_account_email}"
}
