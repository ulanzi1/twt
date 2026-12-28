// packages/contracts/src/index.ts
//
// Transport-contract source-of-truth per architecture §1.3 + §3.1 + AR-4 + AR-38.
// Per-domain endpoint contracts live in per-domain sub-directories
// (members/, claims/, pools/, alerts/, ...); each is owned by its per-Epic
// landing Story.

export * from './_common/index.js';
export * from './audit/index.js';
export * from './auth/index.js';
export * from './pariwar-passport/index.js';
export * from './pariwar-provisioning/index.js';
// Story 1.16b — FR-74 Public-vs-Private matrix schema + the PII scrape
// verification engine (consumed by the future tests/integration/public-pages/
// scrape-test.spec.ts, D13-1.2). Components/schemas only; no OpenAPI path.
export * from './public-pages/index.js';
// Story 1.16d — FR-7 / FR-100 Hook 1 forward-compat `BenefitMechanism` z.enum
// (the discriminator Epic 2's Story 2.3 clause_versions column imports; the
// enum the repo-global benefit-mechanism CI gate cross-checks). Plain z.enum;
// no OpenAPI path (openapi/v1.yaml stays byte-identical).
export * from './rules/index.js';
// Story 2.6 — T&C version-registry transport contracts (TcVersionResponse,
// CreateTcVersionRequest, ApproveTcVersionRequest, TcLegalReviewStatusSchema). The
// FIRST T&C endpoints — the DTOs register via `.openapi()` so openapi/v1.yaml changes.
export * from './terms-and-conditions/index.js';
// Story 2.7 — consent-registry transport DTOs (ConsentRecordResponse,
// RecordConsentRequest, RevokeConsentRequest, ConsentTypeSchema,
// ConsentGrantedViaSchema) for Epic 3/6 to import + the dual lockstep guard. NO
// endpoint in this story → NO `.openapi()` registration, openapi/v1.yaml unchanged.
export * from './consent/index.js';
// Story 3.2 — member mobile+OTP auth transport contracts (the first members/ DTOs).
// apps/api serves these member routes now → they register real `paths` in emit-openapi.ts.
export * from './members/index.js';
// Story 3.3a — DigiLocker KYC provider-abstraction contracts (the FROZEN seam:
// `KycProvider` port + `KycProfile` + `KycError` + `KycProviderError`). AR-43 /
// architectural-freeze row 13 — a future KYC-provider swap is a single-module change.
// NO `.openapi()` registration in 3.3a (no HTTP endpoint yet → openapi/v1.yaml
// byte-identical); the signup KYC surface DTOs land in Story 3.3b.
export * from './kyc/index.js';
// Story 3.4 — signup nominee-declaration transport DTOs (declare + status). The third
// signup-wizard SURFACE; registers real OpenAPI components + paths (see emit-openapi.ts).
export * from './nominee/index.js';
// Story 3.5 — signup medical-disclosure transport DTOs (submit + status + ima-list). The fourth
// signup-wizard SURFACE; registers real OpenAPI components + paths (see emit-openapi.ts).
export * from './medical/index.js';
// Story 3.6a — member-facing T&C read/accept transport DTOs (the signup wizard's `tc` step). The
// MEMBER surface (distinct from the trustee terms-and-conditions/ authoring DTOs); registers real
// OpenAPI components + paths (see emit-openapi.ts).
export * from './terms/index.js';
// Story 3.6b — signup ₹110 Vyawastha Shulk transport DTOs (intent + confirm + status). The FINAL
// signup-wizard SURFACE (closes the loop); registers real OpenAPI components + paths (see emit-openapi.ts).
export * from './payments/index.js';
// Story 3.8 — the renewal-reminder nudge SEAM (FR-23). The producing half (Epic 3 schedules); Epic 5's
// dispatcher subscribes later. Internal queue seam — NO `.openapi()` path, openapi/v1.yaml unchanged.
export * from './notifications/index.js';
// Story 3.9 — Life Events panel transport DTOs (address + posting update requests + the shared
// summary response). Nominee + medical Life Events routes REUSE the existing declare/submit
// contracts. Match the nominee/medical openapi posture — NO `.openapi()`, openapi/v1.yaml unchanged.
export * from './life-events/index.js';
// Story 3.10 — voluntary-withdrawal confirm request + status response + the bounded reason enum.
// Match the nominee/medical/life-events openapi posture — NO `.openapi()`, openapi/v1.yaml unchanged.
export * from './withdrawal/index.js';
// Story 3.11 — DPDPA data-export request/status DTOs + the ZIP section-shape schemas (validated in the
// job before zipping). Same openapi posture — NO `.openapi()`, openapi/v1.yaml unchanged.
export * from './data-export/index.js';
// Story 3.12 — RTBF (Right-To-Be-Forgotten) anonymization confirm request + status response.
// Same openapi posture — NO `.openapi()`, openapi/v1.yaml unchanged.
export * from './rtbf/index.js';
export * from './rbac/index.js';
// Story 5.1 — the structured `alert` channel-primitive payload (Alert discriminated union + AlertCategory
// + ProvenanceRefs). Consumed by @twt/channels' central dispatcher; the eventual target shape the FR-23
// nudge seam maps into. Internal queue seam — NO `.openapi()` path, openapi/v1.yaml stays byte-identical
// (same posture as notifications/ + consent/).
export * from './alerts/index.js';

// Story 5.2 — the deep-link URI grammar (per-category target derived from alert_category + payload_data).
// Populated into PUSH payloads by @twt/channels' renderer; the mobile/public/admin landing is a later
// story. Internal render seam — NO `.openapi()` path, openapi/v1.yaml stays byte-identical.
export * from './deep-links/index.js';

// Story 6.30 — the app-link grammar (`https://<domain>/peer-request?c=<code>`): ONE path list as DATA
// (`app-links/app-link-paths.json`), the URL builder / code parser, and the two verification-file bodies +
// their env schemas. A separate grammar from `deep-links/` (the `twt://` push grammar is untouched). Internal
// seam — NO `.openapi()` path, openapi/v1.yaml stays byte-identical.
export * from './app-links/index.js';

// Story 5.2 — push device-token registration DTOs (member + admin endpoints). HTTP endpoints → these DO
// register in openapi/v1.yaml (the two new routes are the EXPECTED diff for this story).
export * from './device-tokens/index.js';

// Story 5.3 — per-Pariwar WhatsApp Business config DTOs (trustee admin endpoints). HTTP endpoints → these
// DO register in openapi/v1.yaml (the config + template routes are the EXPECTED diff for this story; the
// internal Alert / WA template-render seam still must NOT appear).
export * from './channel-config/index.js';

// Story 5.4 — member WhatsApp opt-in DTOs (member-session-gated opt-in surface) + the wa_opt_in_state
// lockstep. HTTP endpoints → these DO register in openapi/v1.yaml (the member opt-in routes are the
// EXPECTED diff for this story).
export * from './wa-opt-in/index.js';
// Story 6.35 — the member's chosen app language (GET / PUT /api/v1/member/language). Member-session-gated; registered in
// openapi/v1.yaml like the wa-opt-in routes.
export * from './member-language/index.js';

// Story 5.5 — member Telegram opt-in DTOs (member-session-gated opt-in surface) + the telegram_opt_in_state
// lockstep. HTTP endpoints → these DO register in openapi/v1.yaml (the member opt-in routes are the
// EXPECTED diff for this story).
export * from './telegram-opt-in/index.js';

// Story 5.14 — the Trust's announcement channels: the admin config + "Posts" list DTOs, the member read, and the ONE post builder
// (`buildAnnouncementPost`) the job and the API share. HTTP endpoints → these DO register in openapi/v1.yaml (the four routes are the
// EXPECTED diff for this story).
export * from './announcement-channels/index.js';

// Story 5.8 — per-Pariwar degraded-mode declaration DTOs (trustee declare/revoke/read admin endpoints). HTTP
// endpoints → these DO register in openapi/v1.yaml (the declare/revoke/active routes are the EXPECTED diff
// for this story).
export * from './degraded-mode/index.js';
// Story 14.1 — the disaster-window DTOs (propose / confirm / withdraw / end, the history list, the actor-scoped active read).
// HTTP contracts only — ⛔ import of the domain (TR10); the form bounds are held equal to the domain by a lockstep test.
export * from './disaster-window/index.js';
// Story 6.22d — the fraud register's member ban (refer / impose / decline / lift + the register read). HTTP contracts; ⛔ an
// openapi/v1.yaml entry — the 6.22 fraud-investigation routes' precedent (`emit-openapi.ts` registers neither).
export * from './fraud-register/index.js';

// Story 10.30 — the per-Pariwar directory-publication KILL-SWITCH admin DTOs (the status read + the
// governed flip). Discharges Decision `2026-08-21-147` cl.2; the mechanism itself already shipped at
// Story 11a.3 and is ⛔ NOT redefined here. ⛔ The request carries NO `changedByDisplay` — the display
// name is server-resolved, never accepted from the caller. HTTP endpoints → these DO register in
// openapi/v1.yaml (the GET/PUT status routes are the EXPECTED diff for this story).
export * from './directory-publication/index.js';
// Story 11b.3a — the per-Pariwar NOMINEE-BANK MASKING SCHEDULE admin DTOs (the schedule read + the
// governed change). `pariwar.manage_nominee_bank_masking`-gated, super_admin ONLY (`2026-09-02-178`).
// ⛔ The SETTING is a discriminated union of cl.10(c)'s three, ⛔ never a boolean — cl.10(d) rules a
// later "simplification" to one a DEFECT, not a cleanup.
export * from './nominee-bank-masking/index.js';
// Story 11b.13 — the per-Pariwar DRIVE TARGET admin DTOs: read and set the two switches that decide who may SEE the target
// (`pariwar.manage_drive_target_visibility`, ⛔ `super_admin` ONLY, `2026-09-04-190` cl.7(c)). ⛔ Nobody sets the target itself: it is
// calculated (`2026-09-07-204` cl.2), and Story 11b.18 removed the shapes that set it.
// ⛔ ADMIN ONLY: ⛔ never re-export these from a public or member barrel.
export * from './drive-target/index.js';

// Story 11b.7 — the per-Pariwar SAHYOG TOTALS admin DTO (`reconciliation.review`): drives, live
// drives, and — only when the confirmation history is loaded — distinct members with a confirmed
// contribution and the confirmed amount; otherwise `unavailable`, ⛔ never 0.
// ⛔ ADMIN ONLY: ⛔ never re-export from a public or member barrel (Decision `2026-12-19-614`).
export * from './sahyog-totals/index.js';

// Story 7.10 — member pool-onboarding-tutorial outcome DTO (member-session-gated completion/skip event).
// HTTP endpoint → registers in openapi/v1.yaml (the member outcome route is the EXPECTED diff for this story).
export * from './pool-onboarding/index.js';

// Story 6.2 — member-app claim-filing DTOs (handover-trust OTP send/verify + intake). The FIRST
// live claim-subsystem transport surface. HTTP endpoints → these DO register in openapi/v1.yaml
// (the member claim routes are the EXPECTED diff for this story).
export * from './claims/index.js';

// Story 6.13 — the FIRST pools contract: the injectable pool-spawn TRIGGER SEAM payload
// (PoolSpawnTriggerPayload). The cycle-freeze commit fires it POST-COMMIT into a v1 stub port; Epic 7's
// Pool Engine is the live consumer. Internal seam — NO `.openapi()` path, openapi/v1.yaml stays
// byte-identical (same posture as notifications/ + alerts/).
export * from './pools/index.js';

// Story 8.2 — the FIRST contributions contract: the My Pool home-screen card READ-MODEL response
// shape (ActiveContributionCardResponse). Presentation only — reads existing event-derived state
// (alerts, pool assignment, confirmed-contribution count); models NO write/intent lifecycle (9.x).
// A member-session-gated read route → registers in openapi/v1.yaml like the member-home lock-in read.
export * from './contributions/index.js';

// Story 9.1 — the FIRST Epic-9 surface: the Nominee Console READ-MODEL response shape
// (NomineeConsoleResponse). A member-session-gated read (`/api/v1/member/nominee-console`) that resolves
// the validated-nominee gate + pool identity + the server-computed staff-takeover verdict. Presentation
// only — NO statement/matcher/pill data (those land 9.2/9.4/9.6). Member-read openapi posture (no `.openapi()`).
export * from './nominee-console/index.js';
// Story 11b.4 — the family memorial (writing, sending, the Trust's review): vocabularies by value, the shared text classes
// and decision validator, the photo port, and the member + review DTOs (`#decision-2026-10-24-398`).
export * from './memorial/index.js';

// Story 9.2 — the FIRST reconciliation contract: the parser normalization-output SUMMARY
// (ParseResultSummary) the 9.3 <BankStatementUpload> surface renders (counts + provenance,
// never the entries — the canonical BankStatementEntry is owned by @twt/domain, not shadowed
// here). The bank is its NAME as recorded on the claim since Story 7.19 (any bank), no longer
// an enum. No route/`.openapi()` in 9.2 — the tenant-scoped upload endpoint
// is Story 9.3's transport (openapi/v1.yaml stays byte-identical).
export * from './reconciliation/index.js';

// Story 10.1 — the Helpdesk first-class subsystem transport contracts (FR-52 / AR-47): the
// category + lifecycle-state enums (the member/operator/admin single source), the deterministic
// routing types (member-scope inputs + versioned policy document + decision), the ticket DTO, and
// the tenant-scoped create-ticket request/response. Pure Zod (no @twt/domain import in shipped
// files — the RN bundle boundary); tuples are drift-guarded against @twt/domain by a test-only
// sync-guard (tests/helpdesk.test.ts).
export * from './helpdesk/index.js';
// Story 10.21 — off-portal DPDPA data-rights fulfilment DTOs + the two SHARED constants
// (`DPDPA_DATA_RIGHTS_SUBCATEGORY`, `DATA_RIGHTS_STEP_UP_CONTEXT`). They live here because
// `apps/admin` cannot import `apps/api`, and both surfaces must import the SAME symbol — a typo in
// either token fails silently rather than loudly.
export * from './member-data-rights/index.js';

// Story 10.5 — the News/Blog `[SURFACE]` transport contracts (FR-51): the audience/status/channel
// enums (sync-guarded against the @twt/domain pgEnum tuples), the create/update/submit/approve/
// schedule/publish requests, and the admin + UNAUTHENTICATED-public response DTOs. Pure Zod (no
// @twt/domain import in shipped files — the RN bundle boundary); tuples are drift-guarded by a
// test-only sync-guard (tests/news-blog.test.ts).
export * from './news-blog/index.js';

// Story 10.9 — the Banner/Popup `[SURFACE]` transport contracts (FR-58B): the display-mode /
// severity / status / DERIVED-display-state / audience / dismissal-kind enums (sync-guarded against
// the @twt/domain tuples), the create/update/publish/retract/dismiss requests, and the admin +
// MEMBER response DTOs (the member shape carries no actor ids, no tone-signoff fields and no
// audience selector; its list is the server-RESOLVED at-most-one-banner + at-most-one-popup pair).
// Pure Zod (no @twt/domain import in shipped files — the RN bundle boundary); tuples are
// drift-guarded by a test-only sync-guard (tests/banners.test.ts).
export * from './banners/index.js';

// Story 10.15 — the Survey/Poll `[SURFACE]` transport contracts (FR-58): the status /
// DERIVED-display-state / audience-scope / question-type enums + the five questionnaire caps
// (sync-guarded against the @twt/domain tuples and constants), the create/update/publish/close and
// member submit-response requests, and the admin / member / AGGREGATE / free-text response DTOs.
// ⚠ The member shape carries no actor ids, no tone-signoff fields, no audience selector, no status —
// and no `response_threshold`: a survey is ADVISORY (LBD-1) and showing a member a target count
// invites them to read it as a vote. ⚠ The audience `public` arm DENIES here, the OPPOSITE polarity
// to `banners` above (LBD-7). ⛔ The aggregate + free-text shapes have no field that could carry a
// member identifier, and `.strict()` makes that structural rather than aspirational (LBD-3).
// Pure Zod (no @twt/domain import in shipped files — the RN bundle boundary); tuples + limits are
// drift-guarded by a test-only sync-guard (tests/surveys.test.ts).
export * from './surveys/index.js';

// Story 10.10 — the member-moderation `[SURFACE]` transport contracts (FR-56): the action /
// DERIVED-status / two-family reason-code enums (sync-guarded against the @twt/domain tuples), the
// suspend/terminate/restore request, and the action / history / moderated-members-list response
// DTOs. The action is carried by the ROUTE, not the body, so a step-up elevation minted for a
// restore can never be spent on a termination. ⚠ The free-text rationale is INBOUND-ONLY — it is
// Tier-1 encrypted at rest and never appears on any response shape. Pure Zod (no @twt/domain import
// in shipped files — the RN bundle boundary); tuples are drift-guarded by a test-only sync-guard
// (tests/member-moderation.test.ts).
export * from './member-moderation/index.js';

// Story 10.6 — the bulk-operations `[PRIMITIVE]` transport contracts (FR-49): the shared-evaluator
// outcome + final-status enums (sync-guarded against the @twt/domain tuples), the bulk-execute
// request, and the preview/result response DTOs (counts + per-item outcomes + CSV content +
// divergences). No `apps/api` route ships this story — a future consuming surface's route uses
// these. Pure Zod (no @twt/domain import in shipped files); tuples + the batch cap are drift-
// guarded by a test-only sync-guard (tests/bulk-operations/bulk-operations.test.ts).
export * from './bulk-operations/index.js';
// Story 10.7 — the reports-&-exports library [SURFACE] transport contracts (FR-58A): the report request
// (report_type + format + bounded params), the request/poll-status responses, and the format/status/
// failure enums. The download route streams the artifact bytes (NO artifact field crosses the contract
// — the 3.11 R1 rule). Pure Zod (no @twt/domain import); the status + format enums are drift-guarded
// against the @twt/domain tuples by a test-only sync-guard (tests/reports.test.ts).
export * from './reports/index.js';
// Story 10.8 — the feature-flag `[PRIMITIVE]` transport contracts (FR-58C): the COMPLETE inventory
// entry (state + provenance + cohort + owner/dead-by + last flip actor & rationale), the version-history
// entry, and the FLIP request/response. Pure Zod (no @twt/domain import); the state/dimension/operator
// enums are drift-guarded against the @twt/domain tuples by a test-only sync-guard
// (tests/feature-flags/feature-flags.test.ts). ⚠ There is deliberately NO `hidden`/`internal` field and
// no inventory filter parameter — a contract that could express "omit this one" would invite a code
// path to do so, and prd.md:892's "no secret flags" requires the inventory be COMPLETE.
export * from './feature-flags/index.js';
// Story 10.11 — the Trustee-Lite `[SURFACE]` transport contracts (FR-57): the normalized signal row
// (nullable deadline/age by design — four of the six sources are undated), the FROZEN-key R7 violator
// flag, and the aggregate response whose per-section keys are all OPTIONAL (absent ≡ the caller lacks
// that section's permission key; present-and-empty ≡ genuinely nothing there — the two are never
// collapsed). Pure Zod (no @twt/domain import); the category/severity/cross-link enums are drift-
// guarded against the @twt/domain tuples by a test-only sync-guard (tests/trustee-lite.test.ts), which
// ALSO pins the violator flag's key set and rejects any recommendation-shaped key name.
export * from './trustee-lite/index.js';

export const CONTRACTS_API_VERSION = 'v1';

/**
 * Marker symbol used by the contract-↔-domain type-assignability test
 * (tests/type-assignability.test.ts) to assert this package is the
 * canonical contract source-of-truth (defense against Top-10 anti-pattern #2
 * — type-shadowing via hand-written dto.ts / *.types.ts).
 */
export const __substrateOnly = Symbol.for('@twt/contracts:substrate-only');
// Story 10.12 — the per-Pariwar custom-field transport contracts (FR-54, architecture §1.7): the
// definition body (stored as JSONB byte-for-byte, so wire and storage share one shape and there is no
// adapter to get wrong), the publish/retire request (`retired_at` is a SIBLING of `definition` and its
// presence is what routes the same POST to the retire path), the version row, and the member value
// envelope carrying the `definition_set_version` replay pin.
// Registers NO OpenAPI paths — the routes are admin-only and this module ships DTOs only, matching
// the feature-flags precedent. The CUSTOM_FIELD_TYPES / PII_TIERS enums are drift-guarded against the
// @twt/domain tuples by a test-only sync-guard (tests/custom-fields.test.ts).
export * from './custom-fields/index.js';
// Story 6.33 (`2026-10-10-304` Q7 / Q8; `2026-10-30-421`) — the questionnaire CHAIN: draft pages (a ruled question by key, or
// a staff question with words in English and Hindi), the tenant steps (propose / approve / return / withdraw) and the Super
// Admin's (make live for one Pariwar or all, direct, revert); every write answers the validator's warnings.
export * from './questionnaire-versions/index.js';
// Story 12.2 (`2026-11-01-433`) — the admin MODULE surface: author a partner offer as a draft, register partners, the
// audience options (geo tree / listed workplace districts), the cursor list + detail, publish (a non-author, step-up
// `module_publish`) and withdraw. Tuples drift-guarded against @twt/domain by tests/modules.test.ts. ⛔ Member shape.
export * from './modules/index.js';
// Story 12.3 (`2026-12-01-538`) — the MEMBER's partner offers (`/api/v1/member/offers…`): the shelf page, the interest form + submit,
// the partner's page, the card counts, the interests and withdraw; the ONE refusal code set (`MEMBER_OFFERS_ERROR_CODES`). ⛔ Admin shape.
export * from './member-offers/index.js';
// Story 13.1 (`2026-11-03-441` / `-442`) — register a FIELD WORKER (`POST /api/v1/p/:pariwarId/field-workers`,
// `field_worker.register`, district dimension): a shape-only request and a 201 that carries ⛔ attribution code (QE22). The
// state / KYC tuples are drift-guarded against @twt/domain by tests/field-workers.test.ts.
export * from './field-workers/index.js';
// Story 13.9 (`2026-12-26-661`, `2026-12-29-709`) — a registration a field worker starts for a person: the worker's start / sections / list, the
// person's review (continue, "This wasn't me"), and the officer's one press on a refusal. ⛔ A health field.
export * from './registration-drafts/index.js';
// Story 14.3 (`2026-11-20-467`) — the personal data breach register (`/api/v1/data-protection/…`, GLOBAL key `breach.manage`): open /
// append requests (one strict payload per entry kind), the detail / list / signals / members-on-record DTOs, the ONE derivation
// (`deriveBreachIncidentView`) and the three Rule-7 drafts (`buildBreachDrafts` — drafted, never sent). The kind / source tuples and
// the 72-hour window are drift-guarded against @twt/domain by tests/breach.test.ts.
export * from './breach/index.js';
