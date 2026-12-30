// Barrel for RLS policy declarations + the shared role-name constants.
//
// Consumed via `import { eventsLogTenantIsolationSelect, appRole } from
// '@twt/domain/policies'` (or the top-level `policies.*` namespace re-export in
// packages/domain/src/index.ts). One file per table's policy set; the barrel
// re-exports every policy module + the `_roles.ts` constants. See README.md.

export * from './_roles.js';
export * from './events-log-rls.js';
export * from './audit-log-entries-rls.js';
export * from './audit-integrity-checks-rls.js';
export * from './audit-integrity-acknowledgements-rls.js';
export * from './pariwar-passport-rls.js';
export * from './role-grants-rls.js';
export * from './identity-auth-rls.js';
export * from './idempotency-keys-rls.js';
// Story 2.3 — Niyamavali rule registry tenant-isolation policies.
export * from './clause-versions-rls.js';
export * from './niyamavali-amendments-rls.js';
// Story 2.4 — Niyamavali draft-store tenant-isolation policies.
export * from './clause-drafts-rls.js';
// Story 2.6 — T&C registry tenant-isolation policies (versions + pinned-clauses).
export * from './terms-and-conditions-versions-rls.js';
export * from './terms-and-conditions-pinned-clauses-rls.js';
// Story 2.7 — consent registry tenant-isolation policies (NOT cross-readable).
export * from './consent-records-rls.js';
// Story 3.1 — member lifecycle anchor tenant-isolation policies (NOT cross-readable).
export * from './members-rls.js';
// Story 3.2 — member mobile-identity tenant-isolation + the GLOBAL member-identity/
// auth carve-out (OTP / refresh-token / trusted-device / step-up-elevation /
// signup-continuation). Mirrors members-rls + identity-auth-rls respectively.
export * from './member-identities-rls.js';
export * from './member-auth-rls.js';
// Story 3.3a — KYC provider substrate policies. `digilocker_public_certs` GLOBAL access
// (member-auth carve-out posture — public certs, no tenant dimension); `kyc_transactions`
// tenant-isolated (mirror consent-records).
export * from './digilocker-public-certs-rls.js';
export * from './kyc-transactions-rls.js';
// Story 3.3b — member_kyc_profiles tenant-isolation (mirror member-identities-rls).
export * from './member-kyc-profiles-rls.js';
// Story 3.4 — member_nominees tenant-isolation (mirror member-kyc-profiles-rls).
export * from './member-nominees-rls.js';
// Story 3.5 — member_medical_disclosures tenant-isolation (mirror member-nominees-rls).
export * from './member-medical-disclosures-rls.js';
// Story 3.9 — Life Events history tables tenant-isolation (mirror member-medical-disclosures-rls).
export * from './member-addresses-rls.js';
export * from './member-postings-rls.js';
// Story 3.20 (0248) — member_designations tenant-isolation policies (select / insert / update, ⛔ `FOR ALL`, ⛔ DELETE).
export * from './member-designations-rls.js';
// Story 13.7 (0252) — member_invite_links tenant-isolation policies (select / insert / update, ⛔ `FOR ALL`, ⛔ DELETE).
export * from './member-invite-links-rls.js';
// Story 6.36a (0161) — the workplace list, district spellings, import batches and requests: per-command tenant isolation
// (SELECT + INSERT + UPDATE — the UPDATE legs narrowed by 0161's column grants); ⛔ no DELETE leg, ⛔ no `FOR ALL`.
export * from './workplaces-rls.js';
// Story 3.10 — member_withdrawals tenant-isolation (mirror member-addresses-rls; GRANTs UPDATE too).
export * from './member-withdrawals-rls.js';
// Story 6.36b (0162) — the named-people links and the daily counters. Per command; ⛔ no DELETE leg and ⛔ no `FOR ALL`;
// UPDATE narrowed by the migration's column grants.
export * from './member-known-people-rls.js';
export * from './member-daily-counters-rls.js';
// Story 6.36c (0164) — the campaigns. Per command; ⛔ no DELETE leg; UPDATE narrowed to the end's two columns.
export * from './known-people-campaigns-rls.js';
// Story 3.11 — data_exports tenant-isolation (mirror member-withdrawals-rls; GRANTs UPDATE too).
export * from './data-exports-rls.js';
// Story 10.7 — report_exports tenant-isolation (mirror data-exports-rls; GRANTs UPDATE too). The admin
// analog of data_exports; ACTOR-scoped (no member FK).
export * from './report-exports-rls.js';
// Story 4.7 — member_search_projection tenant-isolation (mirror members-rls; the AR-65 admin-search
// compound read model, projector-exclusive write + a write-rejection trigger like members.state).
export * from './member-search-projection-rls.js';
// Story 4.8 — the FR-12A validity cache tenant-isolation (mirror members-rls). `member_validity_cache`
// holds the full per-member payload keyed by pariwar_id; `cohort_invalidation_epochs` the per-cohort
// invalidation counter. Both tenant-isolated exactly like the data they cache (NOT cross-readable).
export * from './member-validity-cache-rls.js';
export * from './cohort-invalidation-epochs-rls.js';
// Story 6.1 — claim case lifecycle anchor tenant-isolation policies (NOT cross-readable; mirror members-rls).
export * from './claims-rls.js';
// Story 6.4 — ICP substrate (intake_attempts + convergence_overrides) tenant-isolation policies
// (NOT cross-readable; mirror claims-rls). No write-rejection trigger — attempt_status is a plain column.
export * from './intake-attempts-rls.js';
// Story 6.6 — peer-mesh tables (claim_peer_mesh_selections + claim_peer_mesh_pings) tenant-isolation
// policies (NOT cross-readable; mirror claims-rls). No write-rejection trigger — outcome is a plain column.
export * from './claim-peer-mesh-selections-rls.js';
// Story 6.27a — the neighbours' replies + append-only answers (per-command tenant isolation; 0156).
export * from './claim-peer-mesh-replies-rls.js';
// Story 6.31 — the WhatsApp reminder's record (per-command tenant isolation; 0171).
export * from './claim-peer-mesh-wa-reminders-rls.js';
export * from './claim-contact-wa-rls.js';
// Story 5.13 (0178) — the WhatsApp code store.
export * from './member-wa-opt-in-codes-rls.js';
// Story 6.7 — ground-inspection tables (claim_ground_inspections + claim_ground_inspection_photos)
// tenant-isolation policies (NOT cross-readable; mirror claims-rls). No write-rejection trigger —
// status/structured_findings are plain columns; the claim's lifecycle stays on claims.current_state.
export * from './claim-ground-inspections-rls.js';
// Story 6.27d (0160) — the discrepancy showings (SELECT + INSERT only) and notes (+ an UPDATE leg narrowed by the column
// grant to the RTBF scrub — load-bearing, `-279` A12). Per command; ⛔ no DELETE leg and ⛔ no `FOR ALL`.
export * from './claim-ground-inspection-discrepancy-showings-rls.js';
export * from './claim-ground-inspection-discrepancy-notes-rls.js';
// Story 6.32 (0189) — the questionnaire header (SELECT + INSERT) and answers (+ an UPDATE leg narrowed by the column grant to
// the supersede and the RTBF scrub — load-bearing, `-279` A12). Per command; ⛔ no DELETE leg and ⛔ no `FOR ALL`.
export * from './claim-ground-inspection-questionnaire-rls.js';
// Story 6.8 — claim_nominee_bank_accounts tenant-isolation policies (NOT cross-readable; mirror
// claims-rls). No write-rejection trigger — bank collection is an annotation, not a state cache.
export * from './claim-nominee-bank-rls.js';
// Story 6.11 — claim_verifier_decisions tenant-isolation policies (NOT cross-readable; mirror claims-rls).
// No write-rejection trigger — the decision row is the DECISION-METADATA authority, not a state cache
// (claim state stays on claims.current_state, derived from the claim.verifier_* events).
export * from './claim-verifier-decisions-rls.js';
// Story 6.12 — claim_shepherd_assignments tenant-isolation policies (NOT cross-readable; mirror
// claims-rls). No write-rejection trigger — the assignment row is the ASSIGNMENT-METADATA authority, not
// a state cache (claim state stays on claims.current_state, derived from the claim.shepherd_assigned event).
export * from './claim-shepherd-assignments-rls.js';
// Story 6.13 — claim_state_trustee_decisions + cycle_freeze_commits tenant-isolation policies (NOT
// cross-readable; mirror claims-rls). No write-rejection trigger — the decision/commit rows are the
// DECISION-METADATA authorities, not state caches (claim state stays on claims.current_state, derived from
// the paired claim.state_trustee_* / claim.approved / claim.verifier_* events).
export * from './claim-state-trustee-decisions-rls.js';
export * from './cycle-freeze-commits-rls.js';
// Story 6.14 — claim_r9_voting_sessions + claim_r9_votes tenant-isolation policies (NOT cross-readable;
// mirror claims-rls). No write-rejection trigger — the session/vote rows are the panel/decision-metadata
// authorities, not state caches (claim state stays on claims.current_state, derived from the paired
// claim.r9_outcome event).
export * from './claim-r9-voting-sessions-rls.js';
export * from './claim-r9-votes-rls.js';
// Story 6.15 — claim_concealment_assessments tenant-isolation policies (NOT cross-readable; mirror
// claims-rls; SYMMETRIC — no 6.13 asymmetry). No write-rejection trigger — the assessment row is a review
// annotation / read model, not a state cache (claim state stays on claims.current_state; the paired
// claim.concealment_assessed event is an identity annotation).
export * from './claim-concealment-assessments-rls.js';
// Story 6.16 — the four appeal tables + the per-Pariwar appeal-config tenant-isolation policies (NOT
// cross-readable; mirror claims-rls; SYMMETRIC — no 6.13 asymmetry). No write-rejection trigger — the
// decision/panel/journey/config rows are metadata / read models, not state caches (claim state stays on
// claims.current_state, derived from the paired claim.appeal_* events + claim.reversed).
export * from './claim-appeals-rls.js';
export * from './claim-appeal-decisions-rls.js';
export * from './claim-appeal-panel-sessions-rls.js';
export * from './claim-appeal-panel-votes-rls.js';
export * from './pariwar-appeal-config-rls.js';
// Story 11a.1 — tenant isolation for the public-name presentation config.
export * from './pariwar-public-name-presentation-rls.js';
// Code review, Story 11a.3 (2026-08-21, D3) — tenant isolation for the directory-publication kill switch.
export * from './pariwar-directory-publication-rls.js';
// Story 11b.3a (AC3) — tenant isolation for the per-Pariwar nominee-bank masking schedule.
// ⚠ 0 rows resolves to NOT MASKED (`D8-default` FAIL-OPEN), ⛔ not to a shield.
export * from './pariwar-nominee-bank-masking-schedule-rls.js';
// Story 11b.13 (AC1-AC4) — tenant isolation for the per-Pariwar DRIVE TARGET pair.
// ⭐ For the SCHEDULE, 0 rows resolves to NO TARGET ⇒ ⛔ NO BAR. ⭐⭐ For the VISIBILITY record,
// 0 rows resolves to HIDDEN FROM EVERYONE (`-190` cl.7(b), FAIL-CLOSED) — ⚠⛔ the DELIBERATE
// OPPOSITE of the masking schedule's `D8-default` immediately above. ⛔ Do not read the two as one
// posture because the tables share a shape.
export * from './pariwar-drive-target-schedule-rls.js';
export * from './pariwar-drive-target-visibility-rls.js';
// Story 7.1 — pools tenant-isolation policies (NOT cross-readable; mirror claims-rls). The
// pools.current_state write-rejection trigger (migration 0071) is ORTHOGONAL — RLS isolates by
// tenant, the trigger blocks non-projector state writes regardless of tenant; both apply.
export * from './pools-rls.js';
// Story 7.1 (Task 6) — pool_snapshots tenant-isolation policies (NOT cross-readable; mirror
// pools-rls). No write-rejection trigger — the hot snapshot table is a plain append table.
export * from './pool-snapshots-rls.js';
// Story 7.2 — pool_names + pool_canonical_counters tenant-isolation policies (NOT
// cross-readable; mirror pools-rls). A Pariwar's curated name list and its identifier
// counter are its own.
export * from './pool-names-rls.js';
export * from './pool-canonical-counters-rls.js';
// Story 7.5 — pool_fixed_amount_schedule + pool_fixed_amount_emergency_attestations
// tenant-isolation policies (NOT cross-readable; mirror pools-rls). The attestation
// table is additionally APPEND-ONLY at the grant level (SELECT+INSERT, no UPDATE/DELETE).
export * from './pool-fixed-amount-schedule-rls.js';
export * from './pool-fixed-amount-emergency-attestations-rls.js';
// Story 7.21 — pool_fixed_amount_proposals (NOT cross-readable for the app role; the service role reads it for the console line).
export * from './pool-fixed-amount-proposals-rls.js';
// Story 7.22 — survey_decisions (NOT cross-readable for the app role; the service role reads it for the console line). ⚠ The two older poll
// tables have their policies in SQL only (0109).
export * from './survey-decisions-rls.js';
// Story 8.1 — alerts tenant-isolation policies (NOT cross-readable; mirror pools-rls). The
// alerts.current_state write-rejection trigger (migration 0078) is ORTHOGONAL — RLS isolates by
// tenant, the trigger blocks non-projector state writes regardless of tenant; both apply.
export * from './alerts-rls.js';
// Story 8.9 — pariwar_holiday_calendar tenant-isolation policies (NOT cross-readable;
// mirror pool-fixed-amount-schedule-rls). A Pariwar's curated holiday windows are its own
// (UX-DR77). Fail-closed on an unset scope → 0 rows → the resolver's EMPTY-calendar path →
// the NORMAL reconciliation tail (an unresolvable calendar never EXTENDS a deadline).
export * from './pariwar-holiday-calendar-rls.js';
// Story 9.4 — the persisted bank-statement-entries tenant-isolation policies (matcher read/persist).
export * from './bank-statement-entries-rls.js';
// Story 10.1 — helpdesk_tickets tenant-isolation policies (NOT cross-readable; mirror alerts-rls). The
// helpdesk_tickets.current_state write-rejection trigger (migration 0084) is ORTHOGONAL. And the
// helpdesk_routing_policy_versions tenant-isolation policies (overrides only; the default v1 is code data).
export * from './helpdesk-tickets-rls.js';
export * from './helpdesk-routing-policy-versions-rls.js';
// Story 10.8 — feature_flag_versions tenant-isolation policies. ⚠ ASYMMETRIC by design: the SELECT
// leg carries `OR pariwar_id IS NULL` (the cross-readable GLOBAL catalog rows — Decision 3), while
// INSERT/UPDATE deliberately do NOT, so a tenant-scoped caller can publish its own override but can
// never author or supersede a global row. Do not "normalize" the read leg away.
export * from './feature-flag-versions-rls.js';
// Story 10.10 — member_moderation_actions tenant-isolation policies. APPEND-ONLY: SELECT + INSERT
// only, no update/delete leg (a recorded moderation decision is immutable). The signup rejoin-lock
// read is NOT served here — it runs pre-scope on the BYPASSRLS servicePool, exactly as the
// member_withdrawals rejoin read already does.
export * from './member-moderation-actions-rls.js';
// Story 10.20 — member_moderation_grounds tenant-isolation policies. Same append-only posture as its
// sibling above, but it ships the narrow RTBF UPDATE leg AT BIRTH rather than as a follow-up: 0091
// shipped SELECT+INSERT-only and 0092 had to come back to make a Tier-1 column erasable at all. No
// twt_service leg of any kind — this table has no pre-scope reader.
export * from './member-moderation-grounds-rls.js';
// Story 10.22 — member_moderation_appeals tenant-isolation policies. SELECT + INSERT + a NARROW
// UPDATE (the §8.8 decision write and the DPDPA-RTBF scrub), with NO delete leg and NO `FOR ALL`
// policy — a recorded appeal is immutable. The column-level GRANTs in migration 0107 are what keep
// the UPDATE policy from being a general edit capability over the filing.
export * from './member-moderation-appeals-rls.js';
// Story 10.23 — member_restoration_impositions tenant-isolation policies. APPEND-ONLY: SELECT +
// INSERT only. Unlike its moderation sibling there is no UPDATE leg AT ALL — 0092 had to add one so
// the DPDPA-RTBF scrub could reach a Tier-1 rationale, and this instrument has no PII column to
// scrub (D5). If a future story adds one, revisit this file and 0097's grants together.
export * from './member-restoration-impositions-rls.js';
// Story 10.24 — the contribution-fact projection tenant-isolation policies (NOT cross-readable; mirror
// member-validity-cache-rls). `member_contribution_ledger` is TRIGGER-written under the appending
// session's own scope (SECURITY INVOKER, migration 0093), which is why its `withCheck` is load-bearing
// rather than decorative. Neither table grants DELETE — append projections, repaired by an idempotent
// backfill. No write-rejection trigger: they hold projected facts, not lifecycle state.
export * from './contribution-projection-rls.js';
// Story 10.12 — pariwar_custom_field_definitions tenant-isolation policies. Plain three-policy
// isolation (select/insert/update), NOT `for: 'all'` and NOT the feature-flag `OR pariwar_id IS NULL`
// carve-out: there is no cross-tenant default definition, and a DELETE would destroy the only record
// of what a stored custom-field value MEANS. Retirement is a VERSION, never a row removal.
export * from './pariwar-custom-field-definitions-rls.js';
// Story 1.18 — geo_tree_versions tenant-isolation policies. Plain three-policy isolation
// (select/insert/update), NOT `for: 'all'` and NOT the feature-flag `OR pariwar_id IS NULL`
// carve-out: each Pariwar owns its own subtree (`GEO_RANK` puts `pariwar` ABOVE `state`), there is
// no cross-tenant default tree, and a DELETE would break the `superseded_by_version` chain.
// ⛔ A leaked org tree is a leaked AUTHORIZATION INPUT — hence the adversarial-leak membership.
export * from './geo-tree-versions-rls.js';
// Story 6.20 — the nominee-declaration history tables (versions, determinations + items, corrections,
// findings). SELECT + INSERT everywhere, a tenant-scoped UPDATE leg only on the three PII-bearing tables
// (column-level grants in migration 0119 narrow it), ⛔ no DELETE leg and ⛔ no `FOR ALL` policy.
export * from './nominee-declaration-history-rls.js';
// Story 6.36e (0181) — the nominee member links. Per command; ⛔ no DELETE leg and ⛔ no `FOR ALL`; UPDATE narrowed by the
// migration's column grant.
export * from './member-nominee-links-rls.js';
// Story 6.21a — the death-certificate uploads + reviews (ONE file for both). SELECT + INSERT on both; a
// tenant-scoped UPDATE leg on the reviews only (0122's column grants narrow it to the supersession pair and
// the RTBF scrub). ⛔ No DELETE leg, ⛔ no `FOR ALL`: ⛔ no certificate is ever deleted (`2026-09-25-243`).
export * from './claim-death-certificate-rls.js';
// Story 6.22 (0197) — the fraud investigation steps. SELECT + INSERT + a tenant-scoped UPDATE leg that 0197's column grant
// narrows to the RTBF scrub of `note_ciphertext`. ⛔ No DELETE leg, ⛔ no `FOR ALL`.
export * from './claim-fraud-investigation-rls.js';
export * from './claim-nominee-investigation-rls.js';
export * from './claim-succession-rls.js';
// Story 6.43 (0273) — what a family writes and sends with its review.
export * from './claim-appeal-family-rls.js';
// Story 6.39 (0212) — the membership checks. SELECT + INSERT + a tenant-scoped UPDATE leg that 0212's column grants
// narrow to the supersession pair and the RTBF scrub of `note_ciphertext`. ⛔ No DELETE leg, ⛔ no `FOR ALL`.
export * from './claim-membership-check-rls.js';
// Story 6.39c — a trustee's decision on a lapse.
export * from './claim-lapse-exception-rls.js';
// Story 6.39a (0219) — the bank-date records. SELECT + INSERT + a tenant-scoped UPDATE leg that 0219's column grants
// narrow to the supersession pair and the RTBF scrub of `note_ciphertext`. ⛔ No DELETE leg, ⛔ no `FOR ALL`.
export * from './claim-fee-bank-date-rls.js';
// Story 3.13 (0218) — the identity checks in life. SELECT + INSERT + a tenant-scoped UPDATE leg that 0218's column grants
// narrow to the supersession pair and the RTBF scrub of `note_ciphertext`. ⛔ No DELETE leg, ⛔ no `FOR ALL`.
export * from './member-identity-validation-rls.js';
// Story 3.16 (0223) — the uploaded identity photos (ONE file for both tables). SELECT + INSERT + a tenant-scoped UPDATE leg
// that 0223's column grants narrow to the submit stamp and the destruction columns. ⛔ No DELETE leg, ⛔ no `FOR ALL`.
export * from './member-identity-document-rls.js';
// Story 6.19a — the claim contact record (ONE file for both tables). SELECT + INSERT + UPDATE, per command;
// ⛔ no DELETE leg and ⛔ no `FOR ALL` (W4: a write never deletes a row it does not carry).
export * from './claim-contact-rls.js';
// Story 6.19b — the correction-return chase (ONE file per table, per its migration 0126–0129). Per command; ⛔ no
// DELETE leg and ⛔ no `FOR ALL`. The marks are append-only (⛔ no UPDATE leg); the runs' UPDATE is narrowed by 0127's
// column grant to ending a run.
export * from './claim-correction-mark-rls.js';
export * from './claim-correction-run-rls.js';
export * from './claim-correction-reminder-rls.js';
export * from './claim-correction-letter-rls.js';
// Story 6.19c — the correction closure, the directions, the re-file confirmations and the closure letters (ONE file per
// table, per its migration 0131–0134). Per command; ⛔ no DELETE leg and ⛔ no `FOR ALL`; each UPDATE leg is narrowed
// by its migration's column grant.
export * from './claim-correction-closure-rls.js';
export * from './claim-correction-direction-rls.js';
export * from './claim-refile-confirmation-rls.js';
export * from './claim-closure-letter-rls.js';
// Story 6.19c (0136) — the "no correction needed" record: SELECT + INSERT only (append-only).
export * from './claim-correction-no-correction-record-rls.js';
// Story 6.19d (0137–0139) — the certificate reminder's runs, reminder record and letters (ONE file). Per command; ⛔ no
// DELETE leg and ⛔ no `FOR ALL`; each UPDATE leg is narrowed by its migration's column grant.
export * from './claim-certificate-reminder-rls.js';
// Story 6.37c (0169) — the delivery ladder (SELECT + INSERT + a column-narrowed UPDATE) and the call record (SELECT +
// INSERT — append-only). Per command; ⛔ no DELETE leg, ⛔ no `FOR ALL`.
export * from './claim-contact-ladder-rls.js';
export * from './claim-contact-call-rls.js';
// Story 6.23a (0142, 0143) — the warning-reason list and the approval-over-warning record. Per command; ⛔ no DELETE leg
// and ⛔ no `FOR ALL`; each UPDATE leg is narrowed by its migration's column grant (and is load-bearing — `-279` A12).
export * from './approval-warning-reasons-rls.js';
export * from './claim-warning-approvals-rls.js';
// Story 6.24b (0151) — the suspicion notice record. Per command; ⛔ no DELETE leg and ⛔ no `FOR ALL`; the UPDATE leg is
// narrowed by its migration's column grant.
export * from './claim-suspicion-notice-rls.js';
// Story 6.42 — the ANSWER NOTICE record (0266).
export * from './claim-answer-notice-rls.js';
// Story 6.25 (0152) — the staff email record. Per command; ⛔ no DELETE leg and ⛔ no `FOR ALL`; INSERT and UPDATE narrowed by
// its migration's column grants.
export * from './claim-suspicion-staff-email-rls.js';
// Story 11b.4 (0182) — the family memorial's three tables. Per command; ⛔ no DELETE leg and ⛔ no `FOR ALL`; each UPDATE
// leg is narrowed by 0182's column-level grant to the Tier-1 ciphertext columns (MA15 — the RTBF scrub only).
// Story 11b.5b (0236) adds the kinship removal markers' SELECT / INSERT legs to the same file (append-only; the purpose pin).
export * from './memorial-rls.js';
// Story 11b.4a (0187) — the memorial take-down's requests / outcomes (append-only) and its approver email outbox (6.25's UPDATE leg).
export * from './memorial-takedown-rls.js';
// Story 5.11b (0184) — the alert SMS send record. Per command; ⛔ no DELETE leg and ⛔ no `FOR ALL`; INSERT and UPDATE narrowed by
// its migration's column grants (the UPDATE leg is load-bearing — the compare-and-set `attempting` → final).
export * from './alert-sms-send-rls.js';
// Story 5.8b — the degraded-mode bridge's Super Admin switch (GLOBAL `USING (true)` SELECT).
export * from './degraded-bridge-sms-switch-rls.js';
// Story 5.14 (0190) — the Trust's announcement channels: the per-Pariwar config and the post record. Per command; ⛔ no DELETE leg
// and ⛔ no `FOR ALL`; the post record's INSERT and UPDATE narrowed by 0190's column grants (the compare-and-set `attempting` → final).
export * from './announcement-channels-rls.js';
// Story 6.33 (0192) — the questionnaire chain: versions SELECT `USING (true)` (reference data), INSERT own origin AND ⛔
// direct; steps keyed on `scope_pariwar_id`, INSERT only the four tenant steps. Per command; ⛔ UPDATE / DELETE legs.
export * from './questionnaire-versions-rls.js';
// Story 12.1 (0193) — marketplace_modules tenant-isolation policies (select / insert / update, ⛔ `FOR ALL`,
// ⛔ DELETE; mirror helpdesk-tickets-rls). The marketplace_modules_state_write_guard trigger is ORTHOGONAL.
export * from './marketplace-modules-rls.js';
// Story 12.2 (0195) — marketplace_partners + marketplace_module_publications tenant-isolation policies (select / insert
// only — both tables are insert-only).
export * from './marketplace-partners-rls.js';
export * from './marketplace-module-publications-rls.js';
// Story 12.5 (0215) — marketplace_lead_handoffs tenant-isolation policies (select / insert / update — the UPDATE one at birth, for
// erasure and the requeue; ⛔ `FOR ALL`, ⛔ DELETE). The marketplace_lead_handoffs_guard trigger is ORTHOGONAL.
export * from './marketplace-lead-handoffs-rls.js';
// Story 12.5b (0217) — the three partner-form figure tables: visits select / insert / DELETE (erasure — at birth, under FORCE), counts
// select / insert / update (the UPSERT), totals select / insert (insert-only). ⛔ `FOR ALL`.
export * from './marketplace-partner-form-visits-rls.js';
export * from './marketplace-partner-form-counts-rls.js';
export * from './marketplace-partner-form-totals-rls.js';
// Story 12.3 (0227) — the shelf positions: select / insert / update (the UPSERT). ⛔ `FOR ALL`, ⛔ DELETE.
export * from './marketplace-module-shelf-positions-rls.js';
// Story 13.2 (0199) — field_worker_attribution_codes + attribution_code_allocation_flags tenant-isolation policies (select /
// insert only, ⛔ `FOR ALL` — both tables are append-only).
export * from './field-worker-attribution-codes-rls.js';
export * from './attribution-code-allocation-flags-rls.js';
// Story 13.1 (0200) — field_workers tenant-isolation policies (select / insert / update, ⛔ `FOR ALL`, ⛔ DELETE — a worker row
// is never deleted, I10). The field_workers_state_write_guard trigger is ORTHOGONAL.
export * from './field-workers-rls.js';
// Story 13.1b (0202) — field_worker_code_sms_sends tenant-isolation policies (select / insert only, ⛔ `FOR ALL`: `twt_app` cannot move a row).
export * from './field-worker-code-sms-sends-rls.js';
// Story 13.1d (0205) — field_worker_move_requests + field_worker_notices tenant-isolation policies (select / insert / update each,
// ⛔ `FOR ALL`, ⛔ DELETE). The requests' write guard and the notices' seen-only guard (0205's triggers) are ORTHOGONAL.
export * from './field-worker-move-requests-rls.js';
export * from './field-worker-notices-rls.js';
// Story 13.1g (0206) — field_worker_notice_emails tenant-isolation policies (select / insert / update, ⛔ `FOR ALL`, ⛔ DELETE); bind
// `twt_app` only — the jobs child's guard is its explicit `pariwar_id` predicate (AD3 (c)).
export * from './field-worker-notice-emails-rls.js';
// Story 13.1f (0207) — field_worker_ending_appeals tenant-isolation policies (select / insert / update, ⛔ `FOR ALL`, ⛔ DELETE). The
// appeal's write guard (0207's trigger) is ORTHOGONAL.
export * from './field-worker-ending-appeals-rls.js';
// Story 13.3a (0232) — the login index and the link (tenant select + insert) and the worker refresh tokens (global carve-out).
export * from './field-worker-login-rls.js';
// Story 13.3c (0234) — field_worker_visit_plans tenant-isolation policies (select / insert / update, ⛔ `FOR ALL`, ⛔ DELETE). The visit's
// write guard (0234's trigger) is ORTHOGONAL; the worker-id predicate lives in the domain reads (RLS separates Pariwars, not workers).
export * from './field-worker-visit-plans-rls.js';
// Story 13.6 (0246) — field_worker_signals tenant-isolation policies (select / insert / update, ⛔ `FOR ALL`, ⛔ DELETE). The sweep runs on
// the BYPASSRLS jobs login: its separation is the explicit `pariwar_id` predicate and the composite FK (I4), ⛔ these policies.
export * from './field-worker-signals-rls.js';
// Story 13.6a (0271) — field_worker_reach_checks tenant-isolation policies (select / insert / update, ⛔ `FOR ALL`, ⛔ DELETE).
export * from './field-worker-reach-checks-rls.js';
// Story 7.19 (0261) — statement_file_passwords tenant-isolation policies (select / insert / update / delete).
export * from './statement-file-passwords-rls.js';
// Story 7.17 (0262) — statement_transcriptions tenant-isolation policies (select / insert / update; ⛔ delete).
export * from './statement-transcriptions-rls.js';
// Story 13.9 (0265) — registration drafts (select / insert / update / delete), their text outbox and the disowned mark (select / insert), and
// refusals (select / insert / delete).
export * from './registration-drafts-rls.js';
