# ADR-0050: Observability capability bar — a log contract built before go-live (⛔ vendor needed), and the metric, trace and crash-reporting contracts any later vendor must meet; ⛔ tracing or crash vendor chosen

> **Status:** ratified
> **Date:** 2026-12-18 (date entered current status; drafted and ratified 2026-12-17 (`-604`); back under trustee review 2026-12-18 (`-606`); ratified again 2026-12-18 (`-607`) by the same two trustees named below)
> **Author:** BigDev (Solo Builder). Drafted by the session under Story 14.7, on BigDev's build decisions recorded in `.decision-log.md` Decision `2026-12-17-603` (author-commit).
> **Ratifying trustees:** Dhiraj Rahul (Trustee 1) + Kalpana Bharti (Trustee 2) — **relayed by BigDev, 2026-12-17**: *"by DR and KB"*, *"Q1 A, Q2 A"* (the Panel note `trustee-panel-routing-note-2026-12-17-14-7-capability-bar-adrs.md`, Item 1 option A, *"Sign off all four as written …"*). ⚠ The initials DR + KB are expanded by this log's convention. ⛔ No consent sheet was written; the evidence is the relay, recorded as given. Logged in `.decision-log.md` Decision `2026-12-17-604`. **Signed again 2026-12-18** (after `-606` item 1 superseded the 2026-12-17 sign-off), relayed by BigDev: *"by DR and KB"*, *"Q1 A, Q2 A, Q3 A"* (the re-send note `trustee-panel-routing-note-2026-12-18-14-7-resend-four-documents.md`, Question 2 option A) — Decision `2026-12-18-607`.
> **Supersedes:** —
> **Superseded by:** —

> ✅ **RATIFIED AGAIN 2026-12-18** (Decision `2026-12-18-607`, Trustee-ratified, DR + KB, relayed: *"Q1 A, Q2 A, Q3 A"*). Signed as it stands at `f7ea6abf` — the body as written, the banners and Changelog rows, and the `## Corrections (dated)` section at the bottom — after the re-send note `trustee-panel-routing-note-2026-12-18-14-7-resend-four-documents.md` explained it in plain words. Binding from 2026-12-18. ⛔ Vendor chosen. The ⏪ banner below is kept as the record of the review. ⚠ **2026-12-18 (code review round 2):** *"Signed as it stands at `f7ea6abf`"* is BY REFERENCE — the re-send note's Question 2 A, *"as they stand"*; whether the four files went with the note is ⛔ recorded (`-607` Status).

> ⏪ **BACK UNDER TRUSTEE REVIEW 2026-12-18** (Decision `2026-12-18-606` item 1, Trustee-ratified, relayed: *"Q1 B"*). The Panel answered that the protection sentence its 2026-12-17 sign-off rested on was not clear to them, so that sign-off (`-604` item 1) no longer stands: this ADR is `under-trustee-review` until two trustees sign it again, and it is re-sent to them in plain words. ⛔ In force meanwhile. The ✅ banner below is kept as the record of 2026-12-17. Dated corrections are at the bottom (Decision `2026-12-18-606` item 3, *"Q3 A"*).

> ✅ **RATIFIED 2026-12-17** (Decision `2026-12-17-604`, relayed). The text below is the version sent to the Panel (`b1cf758d`) and is kept as written — including its own `drafted` / ⛔-ratified wording, which described it at drafting; this banner and the header are the only changes. ⛔ Tracing or crash vendor chosen; the log contract is ⛔ built by this ruling (Row 72 leg (g), `14-7a-observability-log-contract`).

> ⚠ **`drafted`, ⛔ ratified.** This ADR fills the adr-index slot `ADR-NNNN-saas-tracing-crash-provider` and PARTLY
> fills `ADR-NNNN-observability-stack-split` (⛔ flipped — the managed / self-hosted halves remain architecture §5.6's,
> ⛔ built). ⛔ Vendor is chosen. ⛔ Code is changed — the log contract is BUILT later, by sprint row
> `14-7a-observability-log-contract`. Bar (d) of the register [ADR-0048](ADR-0048-ar-69-capability-bar-register.md).

## Context

Architecture §5.6 (*"Observability stack (split per concern)"*) chooses **Cloud Monitoring** (metrics + alerts) and
**Cloud Logging** (structured logs) as the managed half, and **Grafana + Loki** in a trustee-controlled project as the
self-hosted audit-read half; it leaves *"SaaS (distributed tracing): Sentry / Honeycomb / Grafana Cloud Traces —
chosen in ADR"* and *"Crash reporting: same SaaS as tracing or separate (chosen in ADR)"* open. It names eight
capacity-planning indicators as metrics emitted into Cloud Monitoring. AR-31 freezes the observability SURFACE; the
freeze table's Fluid A row reads *"AR-31 surface frozen; vendor open"*. Architecture §4.13: *"never log Tier 1 PII
fields (per §2.7)"*.

### Capability bars are vendor-neutral

**Capability bars are acceptance criteria for future ADRs and are intentionally vendor-neutral.** The contracts below
state outcomes; named vendors appear only under **Alternatives considered**.

### Current v1 implementation status

At `819a757a` (re-grepped 2026-12-17). The architecture's intent is ⛔ the status — this is what the tree has:

- **⛔ observability library in any app or package manifest.** ⛔ `@opentelemetry/*`, ⛔ `@sentry/*`, ⛔
  `@google-cloud/logging`, ⛔ `prom-client`, ⛔ direct `pino` in any `apps/*/package.json` or `packages/*/package.json`
  (`@opentelemetry/api` appears in `pnpm-lock.yaml` only as an optional peer of drizzle-orm, ⛔ imported).
- **`apps/api` logs through Fastify's default logger, unconfigured.** `apps/api/src/server.ts` sets `logger` to
  `{ level: process.env['LOG_LEVEL'] ?? 'info' }` outside tests — ⛔ `redact`, ⛔ `genReqId`, ⛔ `requestIdHeader`, ⛔
  `childLoggerFactory`, ⛔ serializers, ⛔ mixin anywhere in `apps/api/src`. Output is JSON lines on stdout.
- **The request id is ⛔ bound to the logger.** The `x-request-id` trace id lives in async-local storage
  (`apps/api/src/middleware/request-context/`) and is echoed in the response header, the error envelopes and audit
  rows; but every `request.log` line carries only Fastify's own `reqId` (unrelated to `x-request-id`). FIVE
  error-path log calls pass `traceId` by hand: three in `apps/api/src/middleware/error-mapping/index.ts` (including
  the *"unhandled error"* line) and two in `apps/api/src/modules/life-events/handlers.ts`. ⚠ So: ⛔ bound — ⛔ "on no
  line".
- **`apps/jobs` has ⛔ logger.** Raw `console.*` — about 135 calls in non-test `apps/jobs/src` files (about 75 more in
  `apps/api/src`). The raw-logger ban is a TODO in `packages/eslint-config-twt/index.js` (*"TODO Story 1.10"*).
- **⛔ metric or trace emitter** in `apps/api` or `apps/jobs`; ⛔ of §5.6's capacity-planning metrics exists. The
  feature-flag automatic rollback (AR-64) is recorded *"KNOWINGLY UNBUILT"* for want of an error-rate metric
  (deferred-work).
- **⛔ crash reporting** in `apps/mobile`, `apps/admin` or `apps/public` (⛔ `ErrorUtils.setGlobalHandler`, ⛔
  `window.onerror`, ⛔ report endpoint).
- **Edge logs:** Cloudflare Logpush is authored in `infra/cloudflare/observability.tf`, gated off
  (`enable_logpush` default `false`) and, like all of `infra/cloudflare/`, ⛔ applied.
- **Prior art (a port, ⛔ a vendor ruling):** Decision `2026-06-14-047` DD-5 built a provider-fluid
  `IntegrityObservabilitySink` / `IntegrityAlerter` port for the audit-integrity checker, with structured-log fakes
  as the default and live wiring deferred.

### Decision deadline

- **The LOG CONTRACT (contract 1 below): before go-live.** It needs ⛔ vendor — it is TWT's own logger configuration
  and the platform's existing log sink — and a production incident must be diagnosable. Built by sprint row
  `14-7a-observability-log-contract` (minted by Decision `-603` item 4); roster Row 72 leg (g), owner BigDev.
- **Tracing and crash reporting (contracts 3 and 4): post-launch** — by the FIRST of: the first production incident
  the logs cannot explain, or **2027-06-30**.
- **The metric contract (contract 2):** with the managed stack's provisioning (architecture §5.6), ⛔ a new date here;
  AR-64's automatic rollback stays blocked on it.

## Decision

**Observability is held to four contracts. The log contract is built before go-live with ⛔ vendor. The metric
contract is §5.6's, unbuilt. The trace and crash-reporting contracts are the bar a later vendor must meet — ⛔
vendor is chosen here.**

### Capability bar

1. **Log contract.**
   1. Structured JSON from EVERY server process — `apps/api` AND `apps/jobs`; ⛔ raw `console.*` in a deployed path.
   2. The request id (`x-request-id`) is BOUND to every log line emitted while serving that request — by the logger,
      ⛔ passed by hand; a job run carries its own run / job id the same way.
   3. A redaction list covering every Tier-1 and Tier-2 field (architecture §2.7) applied by the logger; ⛔ Tier-1 PII
      in a log line by construction (§4.13) — internal ids are logged, never names, mobile numbers or identity numbers.
   4. Levels with a production default; a level change needs ⛔ code change.
   5. Lines land in the platform's log sink with a per-class retention (§5.6 *"per-log-class retention policy committed
      per data class"*).
2. **Metric contract.** §5.6's eight capacity-planning indicators named and emitted, each with an alarm threshold
   routed to the on-call surface (§5.10); an error-rate signal usable by AR-64's automatic rollback.
3. **Trace contract.** The request id IS the trace id end to end (api → jobs → database spans); sampling is bounded and
   configurable so volume and cost are predictable; ⛔ span attribute carries Tier-1 PII.
4. **Crash-reporting contract (`apps/mobile`; web surfaces likewise).** A crash report carries the stack, app version,
   device class and the last N user actions — with personal data removed ON THE DEVICE before anything leaves it; a
   member can be told what is sent.
5. **Outcome properties for ANY observability vendor.** India-region or DPDPA-compatible processing; retention ≤ the
   per-class policy; data exportable in an open format (⛔ lock-in); cost bounded by sampling; the trace / crash data
   reaching the vendor passes the redaction of contracts 1–4 first.

**Selected:** ⛔ chosen — for tracing and for crash reporting. (The managed log / metric sink is architecture §5.6's
choice, ⛔ re-decided here, and ⛔ built.)

## Alternatives considered

- **Sentry** (tracing + crash) — **Deferred**: a SaaS that RECEIVES device and request data; chosen only by a selection
  ADR under ADR-0048's shared rule, clause (iii).
- **Honeycomb** (tracing) — **Deferred**, same reason.
- **Grafana Cloud Traces** (tracing) — **Deferred**, same reason.
- **OpenTelemetry to Cloud Trace** (tracing on the existing GCP platform) — **Deferred**: avoids a new vendor, but is
  still a selection to demonstrate against shipped code.
- **Crash reporting before go-live** — Rejected for v1 (Decision `-603` item 4): it would put a vendor selection, counsel's
  read and a Panel disclosure ruling on the go-live path. Re-considered at the deadline above.
- **Everything post-launch, the log contract included** — Rejected: go-live with `apps/jobs` on raw `console.*` and ⛔
  redaction list.

## Consequences

- **Operational** — `14-7a-observability-log-contract` must land before go-live (Row 72 leg (g)). Until it does, an
  incident in `apps/jobs` is diagnosed from unstructured `console` output, and API lines are joined to a request only on
  the five error paths that pass `traceId`.
- **Security** — The log contract's redaction list is the PII control for logs. Every later vendor here RECEIVES data
  ⇒ counsel + a Panel ruling first; Tier-1 PII ⛔ reaches any of them.
- **Performance / Cost** — Logging cost scales with volume (§5.6); trace cost is bounded by sampling.
- **Failure modes accepted** — Until tracing exists, cross-service latency is diagnosed from logs; until crash reporting
  exists, a mobile crash is known only if a member reports it.

### Pivot / migration path

The contracts are vendor-neutral, so a vendor is swapped behind them: the log contract writes to stdout JSON (any
sink can ingest it); the trace contract is expressed in request-id terms (OpenTelemetry-compatible exporters are
swappable); crash reports are scrubbed on device before the transport. A selection ADR amends this one by its own text;
a vendor change supersedes that selection ADR.

### Trustee attestation for the eventual selection

ADR-0048's shared rule, clauses (i)–(iv). Every tracing or crash-reporting vendor RECEIVES personal data, so clause
(iii) always applies — counsel's review of the data flow and a Panel ruling on the disclosure — and ⛔ Tier-1 PII ever
reaches it.

## References

- [Source: architecture.md §5.6 (observability stack split; capacity-planning indicators); §4.13 (*"never log Tier 1 PII fields (per §2.7)"*); §2.7; §5.10; §5.15]
- [Source: epics.md, AR-31; "Architectural Freeze Boundaries" Fluid A; Story 14.7]
- [Source: `.decision-log.md`, Decisions `2026-12-17-603`, `2026-06-14-047` (DD-5)]
- [Source: `_bmad-output/implementation-artifacts/deferred-work.md` — *"AR-64 AUTOMATIC rollback on error-rate spike is KNOWINGLY UNBUILT"*]
- [ADR-0048](ADR-0048-ar-69-capability-bar-register.md) — the register · [ADR-0010](ADR-0010-edge-waf-cloudflare-turnstile.md) — edge (Logpush) · [ADR-0036](ADR-0036-feature-flag-tool-selection.md) — AR-64
- Code: `apps/api/src/server.ts`; `apps/api/src/middleware/request-context/`; `apps/api/src/middleware/error-mapping/index.ts`; `apps/api/src/modules/life-events/handlers.ts`; `apps/jobs/src/`; `packages/eslint-config-twt/index.js`; `infra/cloudflare/observability.tf`
- [Source: `docs/knowledge-transfer/adr-index.md`] — slots `ADR-NNNN-saas-tracing-crash-provider` (filled) and `ADR-NNNN-observability-stack-split` (partly filled)
- Memory: [[feedback_architecture_vs_adr_boundary]] — discipline anchor

---

## Changelog

| Date | Status flip | Author | Notes |
|---|---|---|---|
| 2026-12-17 | (initial draft) | BigDev (Solo Builder) | Authored under Story 14.7, Decision `2026-12-17-603` (author-commit). ⛔ Ratified. |
| 2026-12-17 | drafted → ratified | DR + KB (Dhiraj Rahul + Kalpana Bharti), relayed by BigDev | **Ratified.** The Panel note `trustee-panel-routing-note-2026-12-17-14-7-capability-bar-adrs.md` (sent 2026-12-17) answered Item 1 **A** — *"Sign off all four as written, and accept that the app may go live with the open choices still open, each tracked to its deadline on the launch checklist"*. `.decision-log.md` Decision `2026-12-17-604`. Body kept as written; ⛔ vendor chosen. |
| 2026-12-18 | ratified → under-trustee-review | DR + KB (Dhiraj Rahul + Kalpana Bharti), relayed by BigDev | **Back under trustee review.** The corrections note `trustee-panel-routing-note-2026-12-17-14-7-review-corrections.md` (and its plain-language version) answered *"Q1 B,  Q2 B , keep 1,3,4 , we don't need lawyer for engineering work. Q3 A"*. `.decision-log.md` Decision `2026-12-18-606`. Body kept as written; dated corrections added at the bottom (item 3). ⛔ vendor chosen. |
| 2026-12-18 | under-trustee-review → ratified | DR + KB (Dhiraj Rahul + Kalpana Bharti), relayed by BigDev | **Ratified again.** The re-send note `trustee-panel-routing-note-2026-12-18-14-7-resend-four-documents.md` (sent 2026-12-18) answered *"Q1 A, Q2 A, Q3 A"*. `.decision-log.md` Decision `2026-12-18-607`. Body kept as written; ⛔ vendor chosen. |

---

## Corrections (dated)

Added under Decision `2026-12-18-606` item 3 (Trustee-ratified, *"Q3 A"*: *"Allow dated correction lines at the bottom of each of the four documents; every word you signed stays"*). Every earlier word of this file is kept; where a line above and a line here disagree, the line here says what is true on its date.

- **2026-12-18 — status.** Ratified 2026-12-17 (`-604`); on 2026-12-18 the Panel answered that the sentence its sign-off rested on was not clear to them (`-606` item 1), so that sign-off no longer stands. This file is `under-trustee-review` — ⛔ in force — until two trustees sign it again. Read every `drafted` / *"⛔ ratified"* / *"Nothing in this file is trustee-ratified"* wording above as **under trustee review, not in force** (⛔ as "ratified").
- **2026-12-18 — "the version sent".** The ✅ banner says the text is *"the version sent to the Panel (`b1cf758d`)"*. `b1cf758d` is the version COMMITTED before the note was sent; whether the text that reached the trustees equals it is ⛔ recorded (`-604` Status; `-606` Status).
- **2026-12-18 — the raw-logging counts.** *"about 135 calls in non-test `apps/jobs/src` files (about 75 more in `apps/api/src`)"* does not reproduce. Re-counted 2026-12-18 at `700cebfa`: **234** in `apps/jobs/src` and **85** in `apps/api/src`, by `git ls-files <dir> | grep -vE '\.test\.|/tests?/|__tests__' | grep -E '\.tsx?$' | xargs grep -o 'console\.[a-z]*' | wc -l`. ⛔ Decision rests on the number; contract 1.1 (⛔ raw `console.*` in a deployed path) is unchanged.
- **2026-12-18 — ratified again.** Decision `2026-12-18-607` (Q2 A): signed again by DR + KB, relayed, as this file stood at `f7ea6abf`. The status line above (*"under-trustee-review — not in force"*) was true from `-606` until `-607`; from `-607` this file is `ratified` and binding.
