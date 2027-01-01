// AuthAuditSink — the injectable audit seam for every privileged auth event
// (AC-9, Task 6.1).
//
// THE SEAM, NOT THE SINK. Story 1.8 exposed `onAuthorizationDenied` without
// building the sink; this is the symmetric move for the auth surface. The default
// implementation is a structured log line. The FR-47 tamper-evident hash-chain
// audit log + `events_log` writes + off-site mirror are **Story 1.10** (D-item →
// 1.10) — do NOT build hash chaining here (Reconciliation R4). Story 1.10 swaps a
// real sink in via dependency injection WITHOUT touching auth code.
//
// Events carry NO secret material: an OTP is referenced by `otp_hash`, never the
// code; a password is never logged; a session id is referenced, never its cookie.

/** The closed set of privileged auth events emitted to the sink. */
export type AuthAuditEventType =
  | 'login.success'
  | 'login.failure'
  | 'login.lockout'
  | 'login.logout'
  | 'passkey.enroll'
  | 'passkey.auth'
  | 'passkey.auth.failure'
  | 'recovery_code.consume'
  | 'recovery_code.failure'
  | 'password_reset.failure'
  | 'password_reset.request'
  | 'password_reset.consume'
  | 'step_up.send'
  | 'step_up.consume'
  | 'step_up.failure'
  | 'scope.change'
  | 'authz.denied'
  // ── Security-policy abuse signals (Story 1.14, §2.11 Layer-2) ────────────────
  // The taxonomy is becoming a general security-audit surface (it already carries
  // authz.denied + scope.change); a rename to SecurityAuditEventType is out of
  // scope (noted, not done — Story 1.14 Project Structure Notes).
  | 'rate_limit.exceeded'
  | 'abuse.honeypot'
  // ── Public Member Directory anti-enumeration (Story 11a.3, `2026-08-20-143` cl.4/cl.10) ──────
  // ⛔ MINTED, NOT BORROWED. Reusing `abuse.honeypot` above would corrupt the honeypot signal AND
  // break `security-headers.spec.ts`'s exact-hit-count assertion — this union is documented as
  // CLOSED precisely so a new signal has to be added here rather than smuggled into an old one.
  // ⚠ THE LINE IS A COUNTER, NOT A FORENSIC RECORD: `audit_log_entries` has no context column and
  // `authEventToAuditInput` HASHES `event.context` into `request_payload_hash`, so the triage
  // signal (the rule id + a coarse, non-PII query shape) is pushed into `action` and
  // `resource_locator` instead. ⛔ Never describe this event as carrying the query context.
  | 'directory.abuse_suspected'
  // ── Provisioning surface (Story 1.15, FR-61/FR-62) ───────────────────────────
  // The first global-scoped write surface. `pariwar.provisioned` records a new
  // Pariwar mint+passport-persist; `pariwar.deploy_triggered` records a Dokploy
  // build trigger via the deploy seam.
  | 'pariwar.provisioned'
  | 'pariwar.deploy_triggered'
  // ── Member mobile+OTP auth surface (Story 3.2, FR-1) ─────────────────────────
  // Member login/session/step-up/device events. EVERY context carries the otp_hash
  // (never the code) + masked mobile (last-4) only — never plaintext mobile, never a
  // token. The default sink is the Story 1.10 hash-chain (FR-47).
  | 'member_login.otp_send'
  | 'member_login.otp_consume'
  | 'member_login.failure'
  | 'member_session.refresh'
  | 'member_session.reuse_revoke'
  // Refresh rejected because the member's lifecycle state is withdrawn/anonymized
  // (PR-Patch-9): the login gate blocks such members, so a long-lived refresh chain
  // must too — the chain is revoked and this records it.
  | 'member_session.revoked'
  | 'member_session.logout'
  | 'member_step_up.send'
  | 'member_step_up.consume'
  | 'member_step_up.failure'
  | 'member_device.bound'
  | 'member_device.dropped'
  // ── Story 13.3a — the FIELD WORKER's own sign-in (I8). AUDIT actions only — ⛔ ever `events_log` types (F10). The sign-in itself is
  // ONE chained `field_worker.session_started` line written by `withCompensatingAudit` (⛔ in this emit union); everything else emits.
  // Locators are `field_worker:<id>` (the sink's locator pattern has ⛔ `/`). ⛔ A mobile in any context (masked only).
  //   pariwar_select_issued — the verify found more than one `active` registration and issued the Pariwar-choice token.
  //   failure               — a worker select / issuance failure, or a guard mismatch (401). Ends in `.failure` ⇒ recorded as 401.
  //   refresh / refresh.failure / reuse_revoked / logout — the worker's refresh chain.
  //   session_refused       — the worker (or their principal) is not `active` (403 `field_worker.not_active` — `-555` Q2 A).
  //   self_home_read        — the worker read their own district and code (`GET /api/v1/field-worker/me`).
  | 'field_worker_login.pariwar_select_issued'
  | 'field_worker_login.failure'
  | 'field_worker_session.refresh'
  | 'field_worker_session.refresh.failure'
  | 'field_worker_session.reuse_revoked'
  | 'field_worker_session.logout'
  | 'field_worker.session_refused'
  | 'field_worker.self_home_read'
  // Story 13.3c — the worker read one page of their OWN visit plan (`GET /api/v1/field-worker/me/visits`); ONE emit, ⛔ a chained line.
  | 'field_worker.self_visits_read'
  // Story 13.9 — what the PERSON did with a registration a field worker started for them; the locator names the draft and the worker, ⛔ a name or a
  // number. The worker's own acts and every read that decrypts are CHAINED lines (`withCompensatingAudit`), ⛔ in this union.
  | 'registration_draft.accepted'
  | 'registration_draft.refused'
  | 'registration_draft.dismissed'
  // ── Member first-signup creation surface (Story 3.6a, FR-1) ──────────────────
  // The signup-create endpoint that finally mints the member from the signup_continuation seam
  // (the FIRST production member.signup_initiated). Context carries masked-mobile (last-4) ONLY —
  // NEVER plaintext mobile, NEVER the continuation token / jti.
  //   created — a member was created (members row + member_identities + the full session issued).
  //   failure — a signup-create attempt was rejected (bad/expired/consumed continuation, mobile
  //             mismatch, duplicate member, or the default Pariwar is unconfigured).
  | 'member_signup.created'
  | 'member_signup.failure'
  // ── Member KYC signup surface (Story 3.3b, FR-2) ─────────────────────────────
  // KYC step events. Context carries masked-Aadhaar (last-4) + transaction_id ONLY —
  // NEVER name/dob/photo/raw Aadhaar, NEVER the OAuth code or PKCE code_verifier.
  //   initiate   — a DigiLocker pull was begun;
  //   verified   — the eAadhaar was verified+persisted (callback step);
  //   confirmed  — the member confirmed the shown DigiLocker profile (confirm step);
  //   manual     — a self-declared manual-fallback record was stored;
  //   failure    — a DigiLocker verification failure (routes the member to manual, AC2).
  | 'member_kyc.initiate'
  | 'member_kyc.verified'
  | 'member_kyc.confirmed'
  | 'member_kyc.manual'
  | 'member_kyc.failure'
  // Story 3.16 (DL5, AC 2, AC 6) — the uploaded identity photos: the person's storage consent, each photo stored (kind, size —
  // ⛔ the bytes, ⛔ the key), and the set submitted. Awaited only where the AC says so; these are after-COMMIT lines.
  | 'member_kyc.document_consent_recorded'
  | 'member_kyc.document_uploaded'
  | 'member_kyc.documents_submitted'
  // Story 3.16a (DL4) — a JOINED member whose photos staff could not read sent a new set (`POST …/kyc/documents/resend`). After
  // COMMIT, best effort; `context: { source: 'documents' }` — ⛔ PII.
  | 'member_kyc.documents_resent'
  // Story 13.9a — `member_kyc.field_worker_photo_viewed` and `member_kyc.field_worker_photos_adopted` are NOT here: both are audit-or-throw lines written to the
  // log directly (`kyc-documents/handlers.ts`), because this sink is best effort and drops a locator over 128 characters.
  // Story 3.4 — signup nominee declaration. NON-PII context only (nominee_count + split);
  // NEVER nominee name/mobile/address. Emitted once per declare (and re-declare via 3.9).
  //   declared — 1–2 nominees were declared with a server-derived 75/25 (or sole) split.
  | 'member_nominees.declared'
  // Story 6.36f (MK7, `2026-10-26-407`) — a MARKS-ONLY save: the SERVER copied the stored details (⛔ the member typed them).
  // IN PLACE OF `member_nominees.declared` for that save; the same context `{ nominee_count, split, versions }`.
  | 'member_nominees.marks_saved'
  // Story 3.5 — signup medical disclosure. NON-PII context only (ima_list_version +
  // condition_count); NEVER the selected condition codes / free-text additional context.
  // Emitted once per submit (and re-submit via 3.9 — append-only history).
  //   disclosed — a medical disclosure + concealment-denial ack was recorded.
  | 'member_medical.disclosed'
  // Story 3.6a — signup T&C acceptance (the SECOND consent-registry consumer, copying 3.5's
  // audit-or-throw chain). NON-PII context (tc_version_id only); the legal body is public text.
  //   accepted — a tc_acceptance consent was recorded (fire-and-forget emitAuthAudit, after ok=true).
  // The compensating `member_terms.accept_rolled_back` (5xx) line is written DIRECTLY via
  // writeAuditEntry on a post-audit rollback (NOT via emitAuthAudit) — mirroring 3.5's
  // `member_medical.disclosure_rolled_back`, which is likewise absent from this emit-sink union.
  | 'member_terms.accepted'
  // ── Member signup ₹110 Vyawastha Shulk surface (Story 3.6b, FR-1 / AR-67) ─────
  // The signup-fee payment + the 5-condition lock-in entry gate. Context is NON-PII: masked UTR
  // (last-4) + amount only — NEVER a full UTR, NEVER a token. The reference-code capture (D2 port
  // seam) + the lock-in clock-start marker emit here too.
  //   intent   — a UPI Intent URL was built (the OS-level handoff seam).
  //   paid     — a receipt was persisted (the load-bearing confirm; AR-67 indefinite retention).
  //   failure  — a confirm/intent attempt was rejected (unconfigured VPA, terminal member, etc.).
  | 'member_vyawastha_shulk.intent'
  | 'member_vyawastha_shulk.paid'
  //   submitted — Story 3.17: the member finished joining WITHOUT a payment ("Continue without paying"),
  //   written only AFTER the Submit's COMMIT (context: lock_in_days_at_join only — no UTR, no PII).
  | 'member_vyawastha_shulk.submitted'
  | 'member_vyawastha_shulk.failure'
  // Epic-8 pool contribution (Story 8.4) — the UPI Intent build + the UTR self-attestation (yellow pill).
  //   intent  — a server-authoritative upi://pay was built (context: masked/non-PII — amount_inr, account),
  //             OR the first-class no-VPA/unassigned fail-soft (context: reason). NO payee/UTR in context.
  //   attested— a contribution.utr-attested claim was recorded (context: MASKED utr last-4 + idempotent flag).
  //   failure — an intent/attest attempt was rejected (unassigned, not-live, bad-UTR, tr-mismatch).
  | 'member_contribution.intent'
  | 'member_contribution.attested'
  | 'member_contribution.failure'
  // Story 9.9 — the donor-facing nominee-accounts read occurred. Context: the account COUNT only,
  // NEVER the decrypted holder-name/account#/IFSC (AC6).
  | 'member_contribution.nominee_accounts_viewed'
  // ⭐⭐ Story 11b.17 (AC5) — a member OPENED one drive's member-facing detail and was handed the
  // nominee's COMPLETE, UNMASKED Tier-1 banking coordinates (`2026-09-04-190` cl.3 as scoped by
  // `-199`). ⭐ EXACTLY ONE line per DETAIL OPEN — ⛔ NOT one per coordinate read: AC4 renders FIVE
  // coordinates × TWO accounts = TEN of those, and a per-coordinate rule would multiply the
  // deployment-wide `pg_advisory_xact_lock(AUDIT_CHAIN_LOCK_KEY)` by ten on the ORDINARY browsing path.
  //
  // ⚠⛔⛔ **A NAMED DEPARTURE, ⛔ NOT INHERITED POSTURE.** The nearest precedent —
  // `writeAppealReversalDisclosureAudit` (removed by Story 6.39c) (`public-pages/handlers.ts`) — writes `actorId: null,
  // actorRole: null` (*"the caller is an anonymous visitor"*) and its own doc-block says *"⛔ Do not
  // widen this to log every request."* ⇒ this line departs on BOTH axes (ATTRIBUTED, and
  // HIGH-VOLUME) and the departure is argued at the story's AC5 rather than claimed as inheritance.
  //
  // ⭐ Context: the drive's CANONICAL IDENTIFIER and the account COUNT — ⛔ NEVER the public token
  // (which would write a live public ADDRESS into the durable audit chain — the `handlers.ts` rule
  // this half DOES follow), and ⛔ NEVER a decrypted coordinate, in any field, ever.
  | 'member_drive_detail.coordinates_viewed'
  // Story 8.5 — the UPI Failure Coach anonymous failure-report. The member's SELF-CLASSIFIED failure mode
  // is the diagnostic signal, encoded ENTIRELY in the action NAME (one action per mode) — there is NO
  // context payload, NO free-text, NO UTR/tr/amount/VPA anywhere. `actorId = memberId` is the audit
  // SUBJECT (per platform audit conventions), NOT PII-in-the-log; "anonymous" refers to the failure detail,
  // not removal of the audit subject (D2/AC3). The no-free-text contract shape (@twt/contracts
  // ContributionFailureReportRequest, `.strict()`) is the load-bearing teeth for this decision.
  | 'member_contribution.failure_insufficient_balance'
  | 'member_contribution.failure_wrong_pin'
  | 'member_contribution.failure_app_issue'
  | 'member_contribution.failure_network_issue'
  | 'member_contribution.failure_other'
  // A helper's 6-digit code recorded at signup (Story 3.15's `assisted` step; was the 3.6b payment
  // step's Reference Code) — stored once it resolves to a holder in the Pariwar. NO new lifecycle event
  // (the 14-event member vocabulary is frozen). Context carries no PII and ⛔ worker.
  | 'member_attribution.captured'
  // The lock-in clock-start marker (member.lock_in_entered emitted) — context carries the FR-8
  // lock_in_days_at_join snapshot + the resolved lock_in_policy_version (both NON-PII).
  | 'member.lock_in_entered'
  // ── Member Life Events panel surface (Story 3.9, FR-5) ───────────────────────
  // Self-service address + posting updates (nominee + medical Life Events updates reuse the 3.4/3.5
  // audit lines above). Context is NON-PII: address carries a presence marker ONLY (NEVER the raw
  // address bytes); posting carries district (non-PII geographic) + is_retirement — ⭐ Story 6.36a: the district, the
  // CHOICE (`workplace` / `not_listed` / `retired` / `district_only`) AND is_retirement (a `district_only` answer may
  // set it), ⛔ never the typed workplace name.
  //   address.updated — a new append-only member_addresses row was written + member.address_updated emitted.
  //   posting.updated — a new append-only member_postings row was written + member.posting_updated emitted.
  | 'member_life_events.address_updated'
  | 'member_life_events.posting_updated'
  // Story 6.36c (AC4) — the member said *"No"* to a Pariwar Admin's suggested workplace (the request returns to the queue).
  // A *"Yes"* is audited as `member_life_events.posting_updated` (it writes a posting).
  | 'member_life_events.workplace_suggestion_declined'
  // Story 6.35 (LS2; Decision 2026-10-23-387) — the member CHANGED their app language (`PUT /api/v1/member/language`). Emitted
  // AFTER the commit and ONLY when the value changed (a repeat of the same choice is ⛔ line). Context: `{ locale }` only (I7).
  | 'member.language_changed'
  // Story 3.20 (AC3; Decision 2026-12-24-632) — the member recorded a designation (`POST /api/v1/member/life-events/designation` —
  // the joining step or the Life Events change). Emitted AFTER the commit. ⛔ Context: the designation is member-typed Tier 3 text
  // and is ⛔ never in an audit line.
  | 'member.designation_recorded'
  // Story 13.7 (AC5; Decision 2026-12-25-640) — the member's invite link was made, on their FIRST use of the invite screen
  // (`POST /api/v1/member/invite-link`). Emitted AFTER the commit and ONLY for that first creation (a later read of the same link is ⛔
  // line — I3: ⛔ a record of inviting). ⛔ Context: ⛔ the code, ⛔ a name.
  | 'member.invite_link_created'
  // ── People who know me (Story 6.36b, 6.36a SW10–SW14) ──────────────────────────────────────
  // Resource `member:<id>` (the OTHER member of the link; the caller for a match). Context carries COUNTS and how a person
  // was found ONLY — ⛔ a number, ⛔ a name (I4). A match's KMS line is separate (`kms.compute_hmac`, `contact_match:n=…`).
  | 'member_known_people.contacts_matched'
  | 'member_known_people.asked'
  | 'member_known_people.accepted'
  | 'member_known_people.declined'
  | 'member_known_people.removed'
  | 'member_known_people.withdrawn'
  // ── A nominee who is also a member (Story 6.36e, AC9; `2026-10-24-397` NE11) ──────────────────
  // Resource `nominee_link:<id>`; context `{ rank }` ONLY — ⛔ a number, ⛔ a name, ⛔ the other member's id. The declare's
  // three sit beside `member_nominees.declared` (one per link written / ended); the marked member's two on the answer.
  | 'member_nominee_links.asked'
  | 'member_nominee_links.carried'
  | 'member_nominee_links.ended'
  | 'member_nominee_links.confirmed'
  | 'member_nominee_links.not_me'
  // ── Member voluntary-withdrawal surface (Story 3.10, FR-6) ───────────────────
  // The withdrawal confirm (member.withdrawal_completed emitted → state withdrawn) + the signup
  // rejoin-lock block. Context is NON-PII: reason_code (bounded enum) + rejoin_permitted_at only —
  // NEVER the free-text reason_text (Tier-1, member_withdrawals only), NEVER a token. The actorId
  // carries the member_id; the rejoin-block line carries masked mobile (last-4) + rejoin_permitted_at.
  //   completed      — a withdrawal was confirmed (₹110 forfeited; 12-month rejoin lock written).
  //   rejoin_blocked — a same-identity signup was blocked inside the 12-month rejoin-lock window.
  | 'member_withdrawal.completed'
  | 'member_withdrawal.rejoin_blocked'
  // ── Member moderation surface, signup-guard half (Story 10.10, FR-56 → FR-6) ─
  // The rejoin-lock block for a CURRENTLY-terminated identity. Distinct from `member_withdrawal.
  // rejoin_blocked` above on purpose — a moderation termination is not voluntary and must not
  // masquerade as a withdrawal in any audit/reporting query keyed on the action name (Story 10.10
  // review). The three `member_moderation.{suspended,terminated,restored}` action-write lines live
  // in the separate Story 1.10 hash-chain sink (`audit.writeAuditEntry`), not here. Context is
  // NON-PII: masked mobile (last-4) + rejoin_permitted_at only, same shape as the withdrawal line.
  //   rejoin_blocked — a same-identity signup was blocked inside the moderation-termination 12-month
  //                    rejoin-lock window.
  | 'member_moderation.rejoin_blocked'
  // ── Member data-export surface (Story 3.11, FR-95 / DPDPA data-portability) ───
  // The export request + the one-time gated download. Context is NON-PII: export_id, member_id (the
  // actorId), status, byte size — NEVER any exported field value, NEVER the plaintext. The `.generated`
  // line is emitted by the apps/jobs build worker (via writeAuditEntry directly, not this sink); it is
  // listed here for taxonomy completeness.
  //   requested  — a member requested an export (pending row created + build job enqueued).
  //   generated  — the build worker finished the ZIP + stored it envelope-encrypted (jobs-side).
  //   downloaded — the one-time gated download streamed the ZIP (consumed_at stamped).
  | 'member_data_export.requested'
  | 'member_data_export.generated'
  | 'member_data_export.downloaded'
  // ── Member RTBF anonymization surface (Story 3.12, FR-96 / DPDPA Right-To-Be-Forgotten) ──────
  // The member-initiated RTBF confirm (member.rtbf_anonymized emitted → state anonymized; every
  // Tier-1 PII column field-level anonymized). Context is NON-PII: anonymized_at + anonymization_actor
  // (the member_id) ONLY — NEVER any cleared PII value, NEVER a token. The actorId carries the member_id.
  //   completed — RTBF anonymization was confirmed (soft-delete: member row + history retained,
  //               PII fields overwritten with the anonymized sentinel; mobile_blind_index retained).
  | 'member_rtbf.completed'
  // ── Member-app claim filing surface (Story 6.2, FR-37 / Epic 6) ──────────────
  // The Ravi-mode intake flow. Context is NON-PII throughout: the handover-OTP lines carry
  // the otp_hash HMAC correlation (never the code) + masked nominee mobile (last-4) ONLY —
  // NEVER the nominee's name/mobile/UPI/Aadhaar; the intake lines carry claim_case_id +
  // deceased_member_id + intake_channel + relationship ONLY — NEVER any claimant PII.
  //   handover_otp_send    — a handover-trust OTP SEND WAS ATTEMPTED for the latest nominee (`recipient: 'latest'`) or,
  //                          while a `-239` suspicion refusal stands for the death, the nominee in place at the death
  //                          (`recipient: 'at_death'`, Story 6.24b RF9) — ⛔ not proof an SMS was delivered: the SAME
  //                          event also covers RB9's existence-defended no-op (no nominee / undeliverable mobile /
  //                          non-effective determination), which carries ⛔ no code and reaches ⛔ no mobile.
  //   handover_otp_consume — a submitted handover-trust OTP verified (elevation recorded).
  //   handover_otp_failure — a wrong/expired/absent handover-trust OTP verify attempt.
  //   intake_initiated     — claim.intake_initiated appended → a new claim frozen the account.
  //   intake_idempotent    — a double-tap/retry returned the EXISTING claim (no second freeze).
  //   intake_failed        — the intake attempt threw (neither created nor an idempotent hit);
  //                          recorded so a failed account-freeze attempt is never audit-silent.
  | 'member_claim.handover_otp_send'
  | 'member_claim.member_name_read'
  | 'member_claim.handover_otp_consume'
  | 'member_claim.handover_otp_failure'
  | 'member_claim.intake_initiated'
  | 'member_claim.intake_idempotent'
  | 'member_claim.intake_failed'
  // ── Intake Convergence Point (ICP) surface (Story 6.4, AR-62 / Epic 6) ────────
  // A genuine cross-channel SECOND intake was recorded `pending` awaiting operator/trustee
  // resolution on the <ConvergenceDecisionStrip>. DISTINCT from intake_idempotent (a trivial
  // same-channel retry) — a pending cross-channel attempt is a reviewable event. Context is
  // NON-PII: claim_case_id + intake_attempt_id + deceased_member_id + intake_channel + actor.
  //   convergence_pending — a second-channel attempt awaits resolution (no second freeze).
  //   convergence_merged  — an operator confirmed convergence (channel unioned; NO lifecycle event).
  //   convergence_overridden — an operator treated the attempt as separate (a distinct claim minted).
  // `convergence_merged`/`convergence_overridden` are resolved from the shared admin console
  // (claims.convergence.handlers.ts), NOT from this member-app handler — but the resolved
  // attempt's ORIGINATING channel decides the prefix (Review Finding: the resolution endpoint
  // is channel-agnostic and must not mislabel a member-app-originated attempt as helpline_claim.*).
  | 'member_claim.convergence_pending'
  | 'member_claim.convergence_merged'
  | 'member_claim.convergence_overridden'
  // ── Death-certificate upload surface (Story 6.5, FR-38 / Epic 6) ──────────────
  // A death-certificate (or other doc-type) upload was accepted (202) → bytes stored + the OCR
  // parity job enqueued. NON-PII context: claim_case_id + claim_document_id + document_type +
  // intake_channel + the acting actor. NEVER the extracted identity fields (Tier-1).
  | 'member_claim.document_uploaded'
  // ── Bank-statement reconciliation upload surface (Story 9.3, FR-29 / Epic 9) ──
  // The nominee (member Ravi-mode) + staff (District-Admin takeover/fallback) upload lines for the
  // <BankStatementUpload> transport. NON-PII context throughout: pool_id + claim_case_id + bank_code +
  // outcome (parsed|fallback) + reason? + the acting actor + role. NEVER a raw statement row / UTR / any
  // Tier-1 field (those stay in the blob store; only the object key + counts persist as the event).
  //   statement_uploaded          — a raw statement landed + was stored (parsed or routed to fallback).
  //   fallback_requested          — the "Hum aapke liye padh lenge" manual-transcription task was raised.
  //   upload_rejected             — a dignified reject (too large / empty / bad bank / virus-quarantined).
  //   storage_unavailable         — an AR-45 storage/scanner outage degraded to retry-or-defer (never 500).
  | 'member_reconciliation.statement_uploaded'
  | 'member_reconciliation.fallback_requested'
  | 'member_reconciliation.upload_rejected'
  | 'member_reconciliation.storage_unavailable'
  | 'staff_reconciliation.statement_uploaded'
  | 'staff_reconciliation.fallback_requested'
  | 'staff_reconciliation.upload_rejected'
  | 'staff_reconciliation.storage_unavailable'
  // ── Member self-verify recovery screenshot upload (Story 9.7, FR-32 / Epic 9) ──
  // The member RECOVERY surface's upload. Context is NON-PII: pool_id + a machine reason token
  // (the mismatch reason, or `trouble_with_utr` for the FR-32 fallback) + the content_type —
  // NEVER the screenshot bytes, NEVER a UTR, NEVER free text ([[project_anonymous_diagnostic_log_convention]]).
  | 'member_self_verify.screenshot_uploaded'
  | 'member_self_verify.upload_rejected'
  | 'member_self_verify.storage_unavailable'
  // ── Helpline-mediated claim filing surface (Story 6.3, FR-37 / Epic 6) ────────
  // The operator-console (Priya-path) intake — the TWIN of the member-app lines above.
  // Context is NON-PII throughout: the intake lines carry claim_case_id + deceased_member_id
  // + intake_channel + relationship + lookup_method + the OPERATOR's id (the audit actor) —
  // NEVER caller/nominee PII. `lookup_method` (memberId | mobile | pariwar) is the search
  // dimension the operator used; it rides on the AUDIT context ONLY, never the domain payload.
  // Operator attribution is claim-scoped (events_log.actor_id = operator admin actor id + this
  // audit line); the fuller helpdesk operator-attribution model is Story 10.3.
  //   intake_initiated  — claim.intake_initiated appended → a new claim frozen the account.
  //   intake_idempotent — a convergence hit (prior app OR helpline claim) returned the EXISTING
  //                       claim (no second freeze) — the crude cross-channel dedup (RICH ICP = 6.4).
  //   intake_failed     — the intake attempt threw; recorded so a failed account-freeze attempt
  //                       is never audit-silent.
  //   readback_confirmed — the operator confirmed the identity read-back with the caller
  //                        (Review Finding — AC4's literal "read-back-confirm" audit line).
  //   escalated         — the operator escalated to a supervisor (AR-61, AC5). Audit-only; the
  //                        fuller Story 0.7 fallback-handler ledger is referenced, not
  //                        re-implemented here.
  | 'helpline_claim.intake_initiated'
  | 'helpline_claim.intake_idempotent'
  | 'helpline_claim.intake_failed'
  | 'helpline_claim.readback_confirmed'
  | 'helpline_claim.escalated'
  // Death-certificate operator upload-on-behalf accepted (Story 6.5) — TWIN of the member line.
  | 'helpline_claim.document_uploaded'
  // ── The claim CONTACT RECORD (Story 6.19a, AC9a; W10) ──────────────────────────────────────────────────
  // The SECONDARY lines of one contact write — the ONE intent line is `withCompensatingAudit`'s
  // (`claim.contact_recorded`, `claim:<lower-case uuid>`). Context is NON-PII: which fields were written
  // (counts, the claimant SIDE, the mode), ⛔ never an address, a name, a mobile or a relationship value.
  //   member_claim / helpline_claim .contact_recorded — the record written, per surface;
  //   claim_contact.agreement_recorded — a fresh `claim_contact_agreement` consent recorded + repointed (D15);
  //   admin_claim.contact_presence_read — the presence-only read under `claim.view_nominee_name_check`;
  //   admin_claim.contact_details_read  — the operator's PLAINTEXT read-back under `claim.file` — one line per
  //                                       read, naming how many fields were decrypted (AC8a (ii)).
  | 'member_claim.contact_recorded'
  | 'helpline_claim.contact_recorded'
  | 'claim_contact.agreement_recorded'
  | 'admin_claim.contact_presence_read'
  | 'admin_claim.contact_details_read'
  // ── Story 6.27a second-pass review S12 — the HELPLINE's read of one neighbour's open peer requests (the deceased's name
  // and that neighbour's answers, Tier-1 among them, DECRYPTED for the operator). One line per read; `resourceLocator`
  // `member:<lower-case uuid>` (the neighbour); context = member_id + how many requests / answers — ⛔ never a name, an
  // answer, a code or a date.
  | 'helpline_claim.peer_requests_read'
  // ── The helpline's code (Story 6.41, AC10) ─────────────────────────────────────────────────────────────────────────────
  // `resourceLocator` `claim:<lower-case uuid>` (after a refusal) or `member:<lower-case uuid>` (before filing). ⛔ Never the code, the number, the date of
  // death, or WHICH reason or problem was told: the sink keeps only a hash of `context`, and the locator and type stand in the clear.
  //   caller_code_sent     — a code went out; caller_code_not_sent — none did (nobody to send it to, ⛔ template, or the gateway failed);
  //   caller_code_accepted — the caller read the right code back; caller_code_refused — a wrong, expired or superseded one;
  //   prefile_records_checked — the records were checked against a date the caller gave.
  | 'helpline_claim.caller_code_sent'
  | 'helpline_claim.caller_code_not_sent'
  | 'helpline_claim.caller_code_accepted'
  | 'helpline_claim.caller_code_refused'
  | 'helpline_claim.prefile_records_checked'
  //   answers_read (Story 6.46, DL8) — the member's answers that are ⛔ a refusal were listed: `member:<lower-case uuid>`, context a COUNT, ⛔ which answers.
  | 'helpline_claim.answers_read'
  // ── The correction-return CHASE (Story 6.19b, AC9b) ────────────────────────────────────────────────────
  // Every line carries `resourceLocator: 'claim:<lower-case uuid>'` (anything else is silently replaced). Context is
  // NON-PII: ids, dates, the person's ROLE KEY (`nominee:<version root>` / `claimant`), sizes and content types —
  // ⛔ never a tracking number, an address, a screenshot, a mobile or a note.
  //   admin_claim_correction.letter_recorded           — a posted letter recorded (key (1));
  //   admin_claim_correction.letter_delivery_recorded  — its delivery date + screenshot recorded (key (1));
  //   admin_claim_correction.letter_address_revealed   — the letter form's address read, step-up — one line PER reveal;
  //   admin_claim_correction.letter_screenshot_read    — a TTL-limited signed read of the screenshot;
  //   admin_claim_correction.must_act_changed          — the District Admin's change of who must act (key (7)).
  | 'admin_claim_correction.letter_recorded'
  | 'admin_claim_correction.letter_delivery_recorded'
  | 'admin_claim_correction.letter_address_revealed'
  | 'admin_claim_correction.letter_screenshot_read'
  | 'admin_claim_correction.must_act_changed'
  // Story 6.37c (LD10) — the District Admin's CALL RECORD from the correction surface: `call_recorded` (person key,
  // date, who answered as a ROLE, outcome, the ladders it ended — ⛔ a number, ⛔ a name); `call_number_revealed` — the
  // call form's step-up read of the person's CURRENT number, one line PER reveal (the person key only).
  | 'admin_claim_correction.call_recorded'
  | 'admin_claim_correction.call_number_revealed'
  // Story 6.19c (AC9c) — the CLOSURE, the Super Admin's review, "no correction needed", the closure letter, the re-file.
  // Every line carries `resourceLocator: 'claim:<lower-case uuid>'` (else `RESOURCE_LOCATOR_PATTERN` silently replaces
  // it) and ⛔ never a note, a direction's text, a response, a tracking number, an address or a screenshot:
  //   admin_claim_correction.closure_requested          — the District Admin asked for a closure (key (2));
  //   admin_claim_correction.closure_approved           — the Pariwar Admin approved it — the D1 chain ran (key (3));
  //   admin_claim_correction.closure_declined           — … declined it with a note — ESCALATED to the Super Admin;
  //   admin_claim_correction.closure_under_review       — the Super Admin's hold under review (key (5));
  //   admin_claim_correction.direction_recorded         — a Super Admin direction to a named admin (key (5));
  //   admin_claim_correction.direction_responded        — the named directee's recorded response (identity check);
  //   admin_claim_correction.super_admin_decided        — close / refuse / approve, with the closure-scoped reason (key (4));
  //   admin_claim_correction.no_correction_needed       — the District Admin's "no correction needed" record (key (8));
  //   admin_claim_correction.no_correction_approved     — the Pariwar Admin's approve of it (D27, `cycle.freeze`);
  //   admin_claim_correction.no_correction_kept         — … or the keep, stating who must act (`-260` G2);
  //   admin_claim_correction.closure_letter_recorded / closure_letter_delivery_recorded / closure_letter_address_revealed /
  //     closure_letter_screenshot_read — the closure letter (`-274` 2, key (1));
  //   admin_claim_correction.closure_queue_read / escalations_read / escalation_read / direction_inbox_read /
  //     closure_letters_read — who read which 6.19c queue (counts and ids only);
  //   admin_claim_refile.confirmed                      — a re-file confirmation after a closure for no response (key (6)).
  | 'admin_claim_correction.closure_requested'
  | 'admin_claim_correction.closure_approved'
  | 'admin_claim_correction.closure_declined'
  | 'admin_claim_correction.closure_under_review'
  | 'admin_claim_correction.direction_recorded'
  | 'admin_claim_correction.direction_responded'
  | 'admin_claim_correction.super_admin_decided'
  | 'admin_claim_correction.no_correction_needed'
  | 'admin_claim_correction.no_correction_approved'
  | 'admin_claim_correction.no_correction_kept'
  | 'admin_claim_correction.closure_letter_recorded'
  | 'admin_claim_correction.closure_letter_delivery_recorded'
  | 'admin_claim_correction.closure_letter_address_revealed'
  | 'admin_claim_correction.closure_letter_screenshot_read'
  | 'admin_claim_correction.closure_queue_read'
  | 'admin_claim_correction.escalations_read'
  | 'admin_claim_correction.escalation_read'
  | 'admin_claim_correction.direction_inbox_read'
  | 'admin_claim_correction.closure_letters_read'
  | 'admin_claim_refile.confirmed'
  // Story 6.19d (AC8) — the REPLACEMENT-CERTIFICATE reminder's staff surface, key (1) `claim.record_correction_letter`.
  // `resourceLocator: 'claim:<lower-case uuid>'` on every per-claim line; ⛔ never a tracking number, an address or a
  // screenshot:
  //   admin_claim_certificate_reminder.letter_recorded / letter_delivery_recorded / letter_address_revealed /
  //     letter_screenshot_read — the ONE certificate letter (`-259` detail 1; `-275` Q1);
  //   admin_claim_certificate_reminder.list_read — who read the "Certificate reminders" list (a count only).
  | 'admin_claim_certificate_reminder.letter_recorded'
  | 'admin_claim_certificate_reminder.letter_delivery_recorded'
  | 'admin_claim_certificate_reminder.letter_address_revealed'
  | 'admin_claim_certificate_reminder.letter_screenshot_read'
  | 'admin_claim_certificate_reminder.list_read'
  // Story 6.37c (LD10) — the same two from the certificate surface.
  | 'admin_claim_certificate_reminder.call_recorded'
  | 'admin_claim_certificate_reminder.call_number_revealed'
  // ── ICP convergence-resolution surface (Story 6.4, AR-62) ─────────────────────
  // The operator-console pending/merge/override lines (the <ConvergenceDecisionStrip>). Context
  // is NON-PII throughout: claim ids + intake_attempt_id + intake_channel(s) + the resolving
  // operator id + (override only) the audited reason. NEVER caller/nominee PII.
  | 'helpline_claim.convergence_pending'
  | 'helpline_claim.convergence_merged'
  | 'helpline_claim.convergence_overridden'
  // ── Ground-inspection admin surface (Story 6.7, FR-40 / Epic 6) ───────────────
  // The schedule/reschedule/findings/complete/refusal/photo verbs on a ground-inspection
  // ASSIGNMENT. Post-commit SINK lines (NOT a same-tx DB write — the durable record is the
  // events_log event for schedule/complete + the assignment row state). Context is NON-PII:
  // ground_inspection_id + claim_case_id + district + block (Story 6.17 — the block-level
  // authorization anchor when the assignment carries one; NON-PII, the same class as `district`
  // per the schema's PII-discipline note, and null on a legacy district-only assignment) +
  // inspector_actor_id (+ override actor, photo_count, disposition/refusal_reason) — NEVER the
  // encrypted location/contact/notes/caption.
  | 'admin_ground_inspection.scheduled'
  | 'admin_ground_inspection.rescheduled'
  | 'admin_ground_inspection.findings_recorded'
  | 'admin_ground_inspection.photo_uploaded'
  | 'admin_ground_inspection.completed'
  | 'admin_ground_inspection.refused'
  // ⭐ Story 6.27e (AC11; `2026-11-29-530` VB6 (A)) — the visit's scheduler updated its briefing. Context: ground_inspection_id
  // + district + block only — ⛔ the note text.
  | 'admin_ground_inspection.briefing_updated'
  // ⭐ Story 6.26a (GI14) — the inspector was SHOWN the claim's current uploaded death certificate (to compare with
  // the original they hold). Ids only: claim_case_id + ground_inspection_id + certificate_token (+ override actor).
  // The completion line also gains photo_kind_counts + original_certificate_verdict + death_date_source — codes and
  // counts, ⛔ never a date, a time, a note or a name.
  | 'admin_ground_inspection.certificate_viewed'
  // ⭐ Story 6.27d (AC6) — the inspector (or an override holder) recorded the family's re-told answer to ONE question the
  // discrepancy screen showed. Codes only: claim_case_id + ground_inspection_id + question_key (+ override actor) — ⛔ never
  // the note. The re-read emits ⛔ line for the result itself (the showing row records when it was first recorded) — ⭐ Story 6.32
  // S3: a ③ / ④ family answer decrypted on it is `family_answers_shown` below.
  | 'admin_ground_inspection.discrepancy_note_recorded'
  // ⭐ Story 6.32 (IQ10) — the inspector's questionnaire for the family. `questionnaire_answer_saved`: ONE answer saved (⛔ an
  // unchanged value) — claim_case_id + ground_inspection_id + question_key + questionnaire_version_id + code_count +
  // superseded_dependant_count (+ override actor), ⛔ never a code or a value. `questionnaire_read`: the inspector read the
  // served definition and their own answers back (decrypted) — the version + answer counts only.
  | 'admin_ground_inspection.questionnaire_answer_saved'
  | 'admin_ground_inspection.questionnaire_read'
  // ⭐ Story 6.32 (second review S3; AC8 — a decrypt of health answers is ⛔ unaudited) — the inspector's result SHOWED the
  // family's own cause / illness (③ / ④), decrypted: claim_case_id + ground_inspection_id + path (`completion` / `re_read`) +
  // question_keys + shown_count + unavailable_count (+ override actor) — ⛔ never a code or a value.
  | 'admin_ground_inspection.family_answers_shown'
  // ── Claim-time nominee bank collection surface (Story 6.8, FR-37 / Epic 6) ────
  // The dual-account (#1/#2) disbursement-detail collection — member-app (Ravi-mode) + helpline
  // twin. Post-commit SINK lines (the durable record is the claim.nominee_bank_recorded event).
  // Context is NON-PII: claim_case_id + account_ranks_present + ifsc_validated + intake_channel +
  // the acting actor — NEVER the encrypted holder name / account number / IFSC.
  | 'member_claim.nominee_bank_recorded'
  | 'helpline_claim.nominee_bank_recorded'
  // ── Claim-time DPDPA consent surface (Story 6.9, FR-97 / UX-DR2) ──────────────
  // The three-checkbox granular consent capture + the AC3 revoke mechanism — member-app (Ravi-mode)
  // + helpline twin. Post-commit SINK lines (the durable record is the claim.dpdpa_consent_recorded
  // event + the consent_records rows/audit-or-throw chain). Context is NON-PII: claim_case_id +
  // consent_types_granted / consent_type + intake_channel — NEVER the checkbox text, locale, or any
  // subject identity beyond the claim id.
  | 'member_claim.dpdpa_consent_recorded'
  | 'helpline_claim.dpdpa_consent_recorded'
  | 'member_claim.dpdpa_consent_revoked'
  | 'helpline_claim.dpdpa_consent_revoked'
  // ── Verifier-console read surface (Story 6.10, FR-42 / UX-DR39 / Epic 6) ──────
  // The READ-ONLY bounded compound signals view for one claim. An AUDITED read (the
  // adminValidityRead precedent — a ₹50L-stakes decision-support surface leaves a trail of who
  // read which claim's signals). Context is NON-PII: claim_case_id + district + deceased_member_id —
  // NEVER a decrypted identity/extracted field, note, caption, or any signal payload.
  | 'admin_verifier_console.read'
  // ── Story 6.27a (PM13) — the neighbours' call-back mobile was SHOWN on the console (one line per mobile shown).
  // Context: claim_case_id + ping_id (+ Story 6.27b: `basis` — `consented` / `super_admin`) — ⛔ never the number,
  // ⛔ never a name, ⛔ never an answer.
  | 'admin_verifier_console.peer_callback_mobile_shown'
  // ── Story 6.27b (PM24; `2026-10-10-310` CF2) — the APPROVERS' read of the neighbours' answers
  // (`GET …/admin/claims/:claimCaseId/peer-answers`): ONE line per successful read (a `hidden` or `empty` section too; ⛔ a
  // 404). Locator `claim:<id>` (lower-case); context = the admitting `step` (`final_vote` | `escalation_resolution` |
  // `r9_vote` | `super_admin_approval`), the section status and its counts — ⛔ never a name, an answer, a code, a date or
  // a number.
  | 'admin_claim.peer_answers_read'
  // ── Story 6.27b (`-328` Consequence 1, read with `-329` decision 5 (c); supersedes `-327` Consequence 1) — a neighbour's
  // call-back number was SHOWN on the approvers' read: ONE line per number shown, emitted only AFTER the response is built
  // (6.27a review S17). Locator `claim:<id>:ping:<id>` (lower-case — the ping is durable only there, review R11); context
  // `{ basis: 'consented' | 'super_admin', step }` — ⛔ never the number.
  | 'admin_claim.peer_callback_mobile_shown'
  // ── Verifier adjudication surface (Story 6.11, FR-42 / UX-DR40 / Epic 6) ──────
  // The FIRST verifier WRITE — approve/deny/escalate/revise on the decision strip. Post-commit SINK
  // lines (the durable records are the claim.verifier_* event + the claim_verifier_decisions row).
  // Context is NON-PII: claim_case_id + district + outcome + reason_code + the acting actor — NEVER
  // the encrypted rationale (D-G — the rationale is never on an audit line, log, index, or filter).
  //   verifier_approved — a verifier approved the claim (→ verifier_approved).
  //   verifier_denied   — a verifier denied the claim (→ denied).
  //   verifier_escalated — a verifier escalated to the State Trustee (identity annotation; no state change).
  //   decision_revised  — a verifier revised a prior same-outcome decision (reason/rationale correction).
  //   decision_rejected — an approve/deny/escalate/revise attempt was rejected by a domain guard (state
  //     window, reason/outcome mismatch, revision conflict) — no event/row written; recorded so a failed
  //     adjudication attempt is still audited (AC10 — fail-closed, AND audited, not just fail-closed).
  | 'admin_claim.verifier_approved'
  | 'admin_claim.verifier_denied'
  | 'admin_claim.verifier_escalated'
  | 'admin_claim.decision_revised'
  | 'admin_claim.decision_rejected'
  // ── Story 6.23a (NW12) — the nominee-change warnings. Context is NON-PII: codes, kinds and COUNTS only —
  // ⛔ never a member name, ⛔ never a date, ⛔ never a note's text.
  //   late_warning_reason_recorded / _rejected — the District Admin's (any `claim.approve` holder's) reason for a
  //     warning that appeared after the approval (`covered_key_count`, `kinds`, `warning_reason_code`).
  //   admin_approval_warning_reason.added / .replaced / .rejected — the Super Admin's acts on the reason list (ids
  //     and codes only — ⛔ never the reason's words).
  | 'admin_claim.late_warning_reason_recorded'
  | 'admin_claim.late_warning_reason_rejected'
  | 'admin_approval_warning_reason.added'
  | 'admin_approval_warning_reason.replaced'
  | 'admin_approval_warning_reason.rejected'
  // ── Story 6.36c (`-330` SW9 A / SW16) — keeping the workplace list full, and the people-who-know-me campaigns. POST-COMMIT
  // log lines (RV9 (iii) — ⛔ in the write's transaction, ⛔ an event). The readable "what" is the `resourceLocator`
  // (`workplace:<id>`, `workplace_request:<id>`, `known_people_campaign:<id>`, or `pariwar:<id>` for a LIST/QUEUE read);
  // `context` (hashed) carries the kind and the district — ⛔ a workplace's name, ⛔ a member's typed text, ⛔ a member id.
  //   admin_workplace.added / .renamed / .delisted / .relisted — the Super Admin's acts on the list (STAFF rows only).
  //   admin_workplace.request_suggested / .request_closed — the Pariwar Admin's acts on an *"isn't listed"* request.
  //   admin_workplace.list_read / .queue_read — a READ of the Super Admin's list / the Pariwar Admin's queue (the
  //     `admin_verifier_console.read` precedent — a console read leaves a trail of who read it, and when). Context is
  //     NON-PII: a COUNT only (the queue carries ⛔ member data per this module's own header note).
  //   admin_known_people.campaign_started / .campaign_ended — a campaign (it sends ⛔ nothing).
  | 'admin_workplace.added'
  | 'admin_workplace.renamed'
  | 'admin_workplace.delisted'
  | 'admin_workplace.relisted'
  | 'admin_workplace.request_suggested'
  | 'admin_workplace.request_closed'
  | 'admin_workplace.list_read'
  | 'admin_workplace.queue_read'
  | 'admin_known_people.campaign_started'
  | 'admin_known_people.campaign_ended'
  // ── Nominee name-check surface (Story 6.18, `2026-09-19-226` cl.3/cl.5 / Epic 6) ──
  // The two names read + the District Admin's recorded verdict on them. The read is AUDITED on the
  // `admin_verifier_console.read` precedent, and for a sharper reason than that surface has: this
  // read decrypts the Tier-1 name of a SECOND, LIVING subject (the nominee — not the deceased), so
  // who looked at a living person's name, and when, must leave a trail of its own.
  // ⛔⛔ Context is NON-PII and the exclusions are LOAD-BEARING, not boilerplate (Trap 4, AC9):
  // claim_case_id + district + deceased_member_id + account_ranks + verdicts + clerical_reasons —
  // and ⛔ NEVER the holder name, ⛔ NEVER the declared nominee's name, ⛔ NEVER a HASH of either,
  // ⛔ NEVER the filer's note. The hash is named because it is the plausible "compromise" that
  // would defeat the rule: a name hash is a stable identifier for a living person and a
  // confirmation oracle for any guessed name.
  //   nominee_name_check.read     — someone holding claim.view_nominee_name_check read the names.
  //   nominee_name_checked        — a District Admin recorded the per-account verdict (post-commit
  //     sink line; the durable record is the claim.nominee_name_checked event).
  //   nominee_name_check_rejected — a check attempt was refused by a domain guard (stale token,
  //     missing accounts, wrong state) — no event written; recorded so a failed attempt is still
  //     audited (the 6.11 decision_rejected posture: fail-closed AND audited, not just fail-closed).
  //   nominee_name_check.queue_read — someone opened the District Admin's CORRECTION QUEUE (AC11).
  //     ⛔ NON-PII: counts only. It is a LIST read, so it names no claim — the per-claim
  //     `….read` line above is what records who looked at a particular living nominee's name.
  //   nominee_name_check.queue_note_read — ONE line per return note the queue ATTEMPTED to decrypt
  //     (a failure shown as `unreadable` still logs — the conservative side, 2026-09-23c), locating
  //     the claim (BigDev 2026-09-23b, option 1). ⭐ The queue shows each Pariwar Admin's Tier-1
  //     note; the `queue_read` line alone recorded that the queue was opened and ⛔ not whose notes
  //     were shown, while the per-claim read of the same note leaves a claim-locatable line.
  //     Context is NON-PII: claim_case_id + district — ⛔ never the note.
  | 'admin_nominee_name_check.read'
  | 'admin_nominee_name_check.queue_read'
  | 'admin_nominee_name_check.queue_note_read'
  | 'admin_claim.nominee_name_checked'
  | 'admin_claim.nominee_name_check_rejected'
  // ── Story 6.20 — the nominee declaration history (AC9) ─────────────────────────
  // Every line carries ids and codes ONLY (⛔ never a name, mobile, address, date or note) and a
  // `claim:<uuid>` resourceLocator so the row names the claim.
  //   nominee_declaration.timeline_read  — the metadata timeline was read (claim.view_nominee_name_check).
  //   nominee_declaration.snapshots_read — the DECRYPTED snapshots were opened on demand (D10).
  //   nominee_determination.recorded / _rejected — the District Admin's determination (D4).
  //   nominee_correction.raised / _rejected — a correction raised (helpline or member app) or refused.
  //   nominee_correction.district_decided / pariwar_decided — the two approval steps (D7).
  //   nominee_correction.list_read — the corrections (with decrypted details) were read.
  //   nominee_refusal.list_read — the Pariwar Admin opened the `-239` refusal read surface (D14).
  //   nominee_refusal.rationale_read — ONE line per refusal rationale the list ATTEMPTED to decrypt,
  //     locating its claim (the 6.18 `queue_note_read` precedent; code review 2026-09-24). ⛔ ids only.
  | 'admin_nominee_declaration.timeline_read'
  | 'admin_nominee_declaration.snapshots_read'
  | 'admin_claim.nominee_determination_recorded'
  | 'admin_claim.nominee_determination_rejected'
  | 'admin_claim.nominee_correction_raised'
  | 'admin_claim.nominee_correction_rejected'
  | 'admin_claim.nominee_correction_district_decided'
  | 'admin_claim.nominee_correction_pariwar_decided'
  | 'admin_nominee_correction.list_read'
  | 'admin_nominee_refusal.list_read'
  | 'admin_nominee_refusal.rationale_read'
  | 'member_claim.nominee_correction_raised'
  | 'member_claim.nominee_correction_rejected'
  // ── Story 6.21a — the death certificate's clear-date rule (D9) ─────────────────
  // ids and codes ONLY (⛔ never the accepted date, never the note — T10), with a `claim:<uuid>`
  // resourceLocator.
  //   death_certificate_reviewed / _review_rejected — the District Admin's accept / reject review
  //     (`claim.review_death_certificate`), or its refusal with the reason code.
  //   death_certificate.history_read — the history (every upload, the DECRYPTED dates and notes) was
  //     opened on demand (`claim.verify`).
  | 'admin_claim.death_certificate_reviewed'
  | 'admin_claim.death_certificate_review_rejected'
  | 'admin_death_certificate.history_read'
  // ── Story 6.22 (DL14) — the fraud register's investigation. ids, the outcome, `alive_confirmation` and reason codes ONLY
  // (⛔ never a note, ⛔ never a name — N6). Every refusal is its `_rejected` line with the reason code.
  //   fraud_flagged / fraud_flag_rejected — the helpline operator's flag (`claim.flag_fraud`).
  //   fraud_finding_recorded / fraud_finding_rejected — the District Admin's finding (`claim.record_fraud_finding`, step-up).
  //   fraud_flag_closed / fraud_flag_close_rejected — the flag closed as "the death is real" (Story 6.22f; `claim.close_fraud_flag`, step-up).
  //   fraud_flag_reopened / fraud_flag_reopen_rejected — that doubt opened again, once (Story 6.22f; the finding's key, its own step-up).
  //   fraud_notes_read — the console read DECRYPTED the investigation's notes (a holder of the finding key).
  //   fraud_claims_read — the helpline's per-member list of EVERY claim naming the member (code review 2026-11-02, RB9: the 6.21b
  //   `claims_read` precedent; ids and counts only).
  | 'admin_claim.fraud_flagged'
  | 'admin_claim.fraud_flag_rejected'
  | 'admin_claim.fraud_finding_recorded'
  | 'admin_claim.fraud_finding_rejected'
  | 'admin_claim.fraud_flag_closed'
  | 'admin_claim.fraud_flag_close_rejected'
  | 'admin_claim.fraud_flag_reopened'
  | 'admin_claim.fraud_flag_reopen_rejected'
  | 'admin_claim.fraud_notes_read'
  | 'admin_claim.fraud_claims_read'
  // ── Story 6.22c — a nominee who may have taken part in a fraud, and payment on proof of succession. ids, the act's name, outcome and reason
  // CODES and counts ONLY (⛔ a note, ⛔ a spoken line, ⛔ a name or number, ⛔ a storage key). Every refusal is its `_rejected` line with the reason.
  //   nominee_step_* — one act of an investigation (raise, finding, answer, calls, review); nominee_investigation_read — the read DECRYPTED
  //   names (and, for those who decide, notes; for the helpline, the number to call and the line to read out).
  //   succession_act_* — recording, giving way, authorise / decline / withdraw; succession_paper_added; succession_read; succession_paper_read —
  //   ONE paper was opened (AC12).
  | 'admin_claim.nominee_step_recorded'
  | 'admin_claim.nominee_step_rejected'
  | 'admin_claim.nominee_investigation_read'
  | 'admin_claim.succession_act_recorded'
  | 'admin_claim.succession_act_rejected'
  | 'admin_claim.succession_paper_added'
  | 'admin_claim.succession_paper_rejected'
  | 'admin_claim.succession_read'
  | 'admin_claim.succession_paper_read'
  // ── Story 6.22d (AC9) — the fraud register's member ban. ids, the step, counts and reason codes ONLY (⛔ never the reasons, ⛔ never
  // a name). Every refusal is its `_rejected` line with the reason code (6.22's shape).
  //   referred / refer_rejected — the Pariwar Admin's referral (`member.refer_fraud_ban`).
  //   imposed / impose_rejected — a Trustee Panel member's imposition (`member.impose_fraud_ban`, step-up) — each membership it ends
  //     ALSO writes its own `member_moderation.suspended` / `.terminated` line in ITS Pariwar.
  //   imposition_declined / decline_rejected — a Trustee Panel member's decline (same key and step-up).
  //   lifted / lift_rejected — the Super Admin's lift (`member.lift_fraud_ban`, step-up).
  //   register_read — the register page DECRYPTED the reasons (the ORIGIN Pariwar's read; counts only).
  | 'admin_fraud_ban.referred'
  | 'admin_fraud_ban.refer_rejected'
  | 'admin_fraud_ban.imposed'
  | 'admin_fraud_ban.impose_rejected'
  | 'admin_fraud_ban.imposition_declined'
  | 'admin_fraud_ban.decline_rejected'
  | 'admin_fraud_ban.lifted'
  | 'admin_fraud_ban.lift_rejected'
  | 'admin_fraud_ban.register_read'
  // ── Story 6.39 (DL11) — the staff membership check before any drive. ids, outcome codes and reason codes ONLY
  // (⛔ never the date of death, ⛔ never the fee date, ⛔ never the note, ⛔ never a name — N7), with a `claim:<uuid>`
  // resourceLocator.
  //   membership_checked / membership_check_rejected — the District Admin's check (`claim.check_membership`), or its
  //     refusal with the reason code.
  //   membership_check_read — the preview was opened: it shows the certificate's date of death beside the fee's date.
  | 'admin_claim.membership_checked'
  | 'admin_claim.membership_check_rejected'
  | 'admin_claim.membership_check_read'
  // ── Story 6.39c (DL11a) — one trustee's decision about a lapsed membership. ids, the outcome and refusal codes ONLY (⛔ the reason CODE — it can be a fact about
  // a person's health, and this log is never scrubbed; ⛔ the reasons, ⛔ the proof note, ⛔ a name, a number or a date), with a `claim:<uuid>` resourceLocator.
  //   lapse_exception_read — a case was opened: names, both dates and the earlier reasons were shown. ⛔ A line for the list (it shows none of them).
  //   lapse_exception_contact_read — the claimant's number was shown.
  //   lapse_exception_decided / lapse_exception_rejected — the decision, or its refusal with the reason code.
  | 'admin_claim.lapse_exception_read'
  | 'admin_claim.lapse_exception_contact_read'
  | 'admin_claim.lapse_exception_decided'
  | 'admin_claim.lapse_exception_rejected'
  // ── Story 6.39a (DL12) — the finance officer's bank date for a joining fee recorded after the death. ids, the reason code
  // and refusal codes ONLY (⛔ the bank date, ⛔ the typed statement reference, ⛔ the note, ⛔ a name — N6), with a
  // `claim:<uuid>` resourceLocator. ⛔ Read audit for the list (it shows ⛔ Tier-1).
  //   fee_bank_date_recorded / fee_bank_date_rejected — the record (`claim.record_fee_bank_date`), or a refusal the HANDLER
  //     raised, with its code (a 400 / 401 / 403 / step-up refusal is answered before the handler runs and is ⛔ audited here).
  | 'admin_claim.fee_bank_date_recorded'
  | 'admin_claim.fee_bank_date_rejected'
  // ── Story 6.39d (DL9) — staff entered the payment reference the family gave for a yearly fee, while a lapse held the claim. ids, refusal codes and the
  // reference's LAST FOUR only (⛔ the reference, ⛔ a date), with a `claim:<uuid>` resourceLocator.
  //   renewal_reference_entered / renewal_reference_rejected — the entry (`claim.enter_renewal_reference`; `new_entry: false` — it was on record already), or
  //     its refusal with the code.
  | 'admin_claim.renewal_reference_entered'
  | 'admin_claim.renewal_reference_rejected'
  // ── Story 3.13 (DL8, DL6a, DL13) — staff check a typed-in identity in life. ids, outcome / reason codes ONLY (⛔ a name, ⛔ a
  // date of birth, ⛔ the note, ⛔ the MOBILE NUMBER — `-328`'s rule), with a `member:<uuid>` resourceLocator.
  //   identity_check_read — the detail was opened (while a check is awaited it decrypts the typed-in name, date of birth and photo; always the live note).
  //     A DISCLOSURE: persisted (awaited) before the data is returned, as is `member_mobile_shown` (`2026-11-26-504` item 2).
  //   identity_check_recorded / identity_check_rejected — the act (`member.validate_identity`), or its refusal with the reason.
  //   member_mobile_shown — ONE line per press of "Show mobile number" (`member.reveal_mobile_for_identity_check`, `-502` Q3 B).
  //   member_mobile_reveal_rejected — a refused press, with the reason code.
  | 'admin_identity_check.identity_check_read'
  | 'admin_identity_check.identity_check_recorded'
  | 'admin_identity_check.identity_check_rejected'
  | 'admin_identity_check.member_mobile_shown'
  | 'admin_identity_check.member_mobile_reveal_rejected'
  // Story 3.16 (DL8, DL9 (b)) — ONE awaited line per signed link handed out, written BEFORE the link; and each Aadhaar photo
  // destroyed (actor, member, document, reason — ⛔ the note, ⛔ the bytes), awaited after COMMIT.
  | 'admin_identity_check.identity_document_viewed'
  | 'admin_identity_check.identity_document_view_rejected'
  | 'admin_identity_check.identity_document_destroyed'
  | 'admin_identity_check.identity_document_destroy_rejected'
  // ── Story 6.21b (D5) — the helpline's read of the SELECTED member's live claims + their status ──
  // ids and status codes ONLY (⛔ never a note/date/reviewer). `admin_death_certificate.claims_read`
  // does ⛔ NOT close 6.20's "the helpline live-claims read writes no audit line" deferral — that
  // item is about 6.20's OWN route, which stays unaudited.
  | 'admin_death_certificate.claims_read'
  // ── Shepherd assignment surface (Story 6.12, FR-41 / Epic 6) ──────────────────
  // The human-shepherd routing/attribution surface (a District Admin as the family's named contact).
  // Post-commit SINK lines (the durable records are the claim.shepherd_assigned event + the
  // claim_shepherd_assignments row). Context is NON-PII: claim_case_id + district + shepherd_actor_id +
  // previous_shepherd_actor_id + assignment_reason — NEVER the shepherd's name/phone/WhatsApp (AC8, D-G).
  //   shepherd_assigned   — a shepherd was assigned (the automatic first assignment, reason `initial`).
  //   shepherd_reassigned — a shepherd was reassigned (manual R6 `reassignment` or AR-61 `fallback`).
  | 'admin_claim.shepherd_assigned'
  | 'admin_claim.shepherd_reassigned'
  // ── State-Trustee cycle-freeze surface (Story 6.13, D-B / Epic 6) ──────────────
  // The FIRST state_trustee-facing surface (v1 actor = pariwar_admin-as-Trustee-Lite). Post-commit SINK
  // lines (the durable records are the claim.state_trustee_* / claim.approved / claim.verifier_* events +
  // the claim_state_trustee_decisions rows + the cycle_freeze_commits record). Context is NON-PII:
  // claim_case_id (or commit_id) + outcome/phase + reason_code — NEVER the rationale (D-G/AC10).
  //   vote      — a per-claim frozen vote (approve → state_trustee_approved / deny → denied).
  //   route     — a durable route-to-R9 exclusion (metadata only; no lifecycle change).
  //   escalation_resolved — a verifier escalation resolved to verifier_approved / denied.
  //   committed — the bulk claim.approved commit (the cycle-boundary milestone Epic 7 keys off).
  //   rejected  — a vote/route/resolve/commit attempt rejected by a domain guard (fail-closed AND audited).
  | 'admin_cycle_freeze.vote'
  | 'admin_cycle_freeze.route'
  | 'admin_cycle_freeze.escalation_resolved'
  // Story 6.18 (AC11) — the Pariwar Admin RETURNED a claim to the District Admin with a note
  // (`2026-09-20-227` cl.10). ⭐ THE AUDIT LINE IS THE TRAIL: the return is metadata-only and mints
  // ⛔ NO claim event, so unlike every neighbouring action there is no `events_log` row to fall back
  // on. Context is NON-PII: claim_case_id + the acting actor — ⛔ NEVER the encrypted note itself.
  | 'admin_cycle_freeze.returned'
  | 'admin_cycle_freeze.committed'
  | 'admin_cycle_freeze.rejected'
  // Story 6.28 (OP14 (b)) — "Close this claim" (another claim of the death is paid); the closed count, ⛔ no other claim's id.
  | 'admin_cycle_freeze.closed_for_paid_death'
  // Story 6.14 — the R9 special-case voting panel surface. Post-action SINK lines (the durable records are
  // the claim_r9_voting_sessions / claim_r9_votes rows + the finalize's claim.r9_outcome event + trustee
  // decision row). Context is NON-PII: claim_case_id + clause_id/outcome/counts + reason_code — NEVER the
  // per-vote rationale (AC10).
  //   open      — an R9 voting session opened (clause snapshot + immutable panel captured; metadata-only).
  //   vote      — a per-vote cast/revise (metadata-only).
  //   finalize  — the panel outcome finalized (the sole lifecycle-changer → claim.r9_outcome).
  //   cancel    — a session cancelled/corrected (session + votes superseded; routed_to_r9 stays live).
  //   rejected  — an open/vote/finalize/cancel attempt rejected by a domain guard (fail-closed AND audited).
  | 'admin_r9_voting.open'
  | 'admin_r9_voting.vote'
  | 'admin_r9_voting.finalize'
  | 'admin_r9_voting.cancel'
  | 'admin_r9_voting.rejected'
  // Story 6.15 — the verifier concealment-linkage assessment surface (the human-supplied
  // claim.concealed_ima_condition_linked fact). Post-action SINK line (the durable records are the
  // claim_concealment_assessments row + the claim.concealment_assessed identity event). Context is NON-PII:
  // claim_case_id + kind + actor — NEVER the optional Tier-1 note (D-G). The assessment flags/routes; it
  // never denies, so there is no approve/deny audit line here (the State Trustee decides at cycle-freeze).
  //   write     — a tri-state concealment assessment recorded/revised (metadata-only).
  //   rejected  — an assessment attempt rejected by a domain guard (fail-closed AND audited).
  | 'admin_concealment_assessment.write'
  | 'admin_concealment_assessment.rejected'
  // Story 6.16 — the internal 3-stage appeal surface (the LAST story of Epic 6). Post-action SINK lines
  // (the durable records are the claim_appeal_* rows + the claim.appeal_* events + the claim.reversed publish
  // hook). Context is NON-PII: claim_case_id + stage + decision/outcome + disposition_category + reason_code —
  // NEVER the Tier-1 rationale (AC10/D-G). `member_claim.appeal_initiated` is the claimant/operator initiate
  // line (AC1/AC7 — AR-61 on-behalf carries on_behalf:true).
  //   stage1     — a Stage-1 District-Admin review decision (reverse/advance).
  //   stage2_open/vote/finalize/cancel — the Stage-2 panel verbs.
  //   stage3     — a Stage-3 Trustee discretion decision (reverse/uphold-final).
  //   rejected   — any appeal write rejected by a domain guard (fail-closed AND audited).
  | 'member_claim.appeal_initiated'
  // ⭐ Story 6.43 (AC13) — what a FAMILY sends with its review. Ids and codes ONLY: ⛔ a word, a storage key, a file name, or how much there is.
  //   appeal_words_added / appeal_paper_added — from the app; helpline_claim.appeal_words_added — told by phone, after the claimant's code (6.41's own lines);
  //   family_paper_taken_in — a District Admin (or, where all refused, a Super Admin) took a paper in; paper_receivers_read — who may, was asked;
  //   family_read — the family's words were asked for, and what the answer was; family_paper_read — ONE paper, or one page of it, was opened;
  //   family_paper_darkened — an Aadhaar number was blacked out for good, or the first copy was tried again; …family_rejected — every refusal.
  | 'member_claim.appeal_words_added'
  | 'member_claim.appeal_paper_added'
  | 'member_claim.appeal_family_rejected'
  | 'helpline_claim.appeal_words_added'
  | 'admin_appeal.family_paper_taken_in'
  | 'admin_appeal.paper_receivers_read'
  | 'admin_appeal.family_read'
  | 'admin_appeal.family_paper_read'
  | 'admin_appeal.family_paper_darkened'
  | 'admin_appeal.family_rejected'
  | 'admin_appeal.stage1'
  | 'admin_appeal.stage2_open'
  | 'admin_appeal.stage2_vote'
  | 'admin_appeal.stage2_finalize'
  | 'admin_appeal.stage2_cancel'
  | 'admin_appeal.stage3'
  | 'admin_appeal.rejected'
  // ⭐ Story 6.16a (DL4) — an appeal's case was READ: the page decrypts the dead member's name and the staff's notes. Ids and codes only (claim, step, whose turn):
  // ⛔ a name, a note or a reason.
  | 'admin_appeal.case_read'
  // Story 6.24a (`2026-10-07-292` RF14 (b)) — the helpline appeal screen's read of a member's refused claims (`claim.file`).
  | 'admin_appeal.helpline_read'
  // Story 7.5 — the per-Pariwar contribution amount (FR-15). Two trustees decide every change (Story 7.21, `2026-12-27-673`). Post-action SINK
  // lines (the durable records are the pool_fixed_amount_proposals row, the pool_fixed_amount_schedule row and the immutable
  // pool_fixed_amount_emergency_attestations record). Context is NON-PII: ids, kind, version, amount, dates, and for an emergency the
  // documented_reason (policy/operational ONLY, never member-specific, D3).
  //   entered   — a trustee ENTERED a change; nothing is set.
  //   withdrawn — a trustee withdrew a waiting change.
  //   first     — a second trustee approved a Pariwar's FIRST amount. The three kinds have their own type, ⛔ a flag in `context`: only a
  //               hash of `context` is stored, so a flag could never be read back.
  //   schedule  — a second trustee approved a standard (90-day-notice) change.
  //   emergency — a second trustee approved an emergency change (both acts step-up-gated).
  //   rejected  — an attempt to enter, approve or withdraw refused by a guard (fail-closed AND audited).
  | 'admin_pool_fixed_amount.entered'
  | 'admin_pool_fixed_amount.withdrawn'
  | 'admin_pool_fixed_amount.first'
  | 'admin_pool_fixed_amount.schedule'
  | 'admin_pool_fixed_amount.emergency'
  | 'admin_pool_fixed_amount.rejected'
  // ── Reconciliation review queue surface (Story 9.8, FR-50 / Epic 9) ────────────
  // The trustee ADJUDICATION surface (v1 actor = pariwar_admin-as-Trustee-Lite / finance_officer). Each
  // action is step-up-gated + attributed (server-resolved display_name, fail-closed). Post-commit SINK
  // lines (the durable records are the contribution.confirmed / reconciliation.contribution-rejected /
  // reconciliation.confirmation-reversed events). Context is NON-PII: case_key + pool_id + member_id +
  // reason_code — NEVER the rationale / UTR-in-the-clear (D-G).
  //   read                 — an audited read of the queue / a case detail (the 6.10 audited-read precedent).
  //   confirmed            — the trustee confirmed a case (contribution.confirmed; the member greens).
  //   rejected             — the trustee rejected a case (reconciliation.contribution-rejected; case closed).
  //   recovery_facilitated — facilitate-recovery: an audited action only, NO outcome event (D7 — the case
  //     stays OPEN; the Story 7.6 no-silent-remap invariant).
  //   confirmation_reversed — review-and-reverse (reconciliation.confirmation-reversed; green→held, D3).
  //   action_rejected      — an action attempt rejected by a guard / step-up / display-name (fail-closed AND audited).
  | 'admin_reconciliation.read'
  | 'admin_reconciliation.confirmed'
  | 'admin_reconciliation.rejected'
  | 'admin_reconciliation.recovery_facilitated'
  | 'admin_reconciliation.confirmation_reversed'
  | 'admin_reconciliation.action_rejected'
  // Story 7.14 — the Bank statements page. Context: a row COUNT for the read; statement_event_id + pool_id + reason codes for the act.
  //   statements_read              — the list of drives with their statements was read (it shows the late members' names).
  //   statement_set_aside          — a person set aside a statement that kept failing (reconciliation.statement-set-aside).
  //   statement_set_aside_rejected — that act was refused, with the reason.
  | 'admin_reconciliation.statements_read'
  | 'admin_reconciliation.statement_set_aside'
  | 'admin_reconciliation.statement_set_aside_rejected'
  // Story 7.16 — withdrawing a statement. Context: statement_event_id, pool_id, reason codes, a COUNT.
  //   statement_withdrawn          — a reviewer withdrew a statement (reconciliation.statement-withdrawn).
  //   statement_withdraw_rejected  — that act was refused, with the reason.
  //   statement_withdrawal_read    — how many confirmed payments it would leave without a statement was asked.
  | 'admin_reconciliation.statement_withdrawn'
  | 'admin_reconciliation.statement_withdraw_rejected'
  | 'admin_reconciliation.statement_withdrawal_read'
  // Story 7.17 — a list that staff add for a statement the system could not read. Context: statement_event_id, pool_id, counts, codes. ⛔ A line, a payment
  // number, a password, a stored file's key, a name.
  //   statement_file_opened              — a stored file's link was made (one line per opening, written BEFORE the link); `password_shown`: true or false; code `password_unavailable`: not to be had just now.
  //   statement_file_open_rejected       — it was not, with why.
  //   statement_list_sent                — a list was checked; `outcome`: accepted, waiting (saved), disagrees, doubts, stops_early, not_finished (nothing saved).
  //   statement_list_read                — the latest version was read by staff.
  //   statement_list_accepted            — a second person accepted it.
  //   statement_list_sent_back           — a second person sent it back, with a fixed reason.
  //   statement_request_closed           — a reviewer closed the request without a list, with a fixed reason.
  //   …_rejected                         — that act was refused, with the reason.
  | 'admin_reconciliation.statement_file_opened'
  | 'admin_reconciliation.statement_file_open_rejected'
  | 'admin_reconciliation.statement_list_sent'
  | 'admin_reconciliation.statement_list_send_rejected'
  | 'admin_reconciliation.statement_list_read'
  | 'admin_reconciliation.statement_list_accepted'
  | 'admin_reconciliation.statement_list_accept_rejected'
  | 'admin_reconciliation.statement_list_sent_back'
  | 'admin_reconciliation.statement_list_send_back_rejected'
  | 'admin_reconciliation.statement_request_closed'
  | 'admin_reconciliation.statement_request_close_rejected'
  // ── Trustee-Lite list + signals surface (Story 10.11, FR-57 / Epic 10) ─────────
  // The read-only trustee worklist that aggregates six existing sources. ONE line, on the ONE route.
  // Context is NON-PII and deliberately COARSE: which sections resolved for this caller, the total
  // row count, and whether R7 violator detection was available — never a row's label, never a member
  // or claim id. The surface writes nothing, so there is no action/rejection line to pair with it.
  | 'admin_trustee_lite.read'
  // ── Story 11b.4 (MA11) — the family memorial's READ lines (the WRITE lines go through `withCompensatingAudit` only) ──
  //   memorial.member.read  — the family's own GET: one line per read, `fields_decrypted: n` (the words, the alt text,
  //                           the deceased's name) — ⛔ never the content;
  //   memorial.review.read  — a reviewer's list page (the names decrypted) or detail (the chain's words and notes): one
  //                           line per read, `fields_decrypted: n` (the `admin_claim.contact_details_read` shape);
  //   memorial.photo.url    — each 5-minute signed photo URL issued (family or reviewer).
  // ⛔ The entry probe writes ⛔ no line (it decrypts nothing — AC1).
  | 'memorial.member.read'
  | 'memorial.review.read'
  | 'memorial.photo.url'
  // ── Story 11b.4a (`2026-10-27-412` MP7) — the helpline's take-down DRIVE VIEW: one line per read, `fields_decrypted: n`
  //    (the words, the description, the recorded nominee's name and mobile, the current nominee's name) — ⛔ never the content.
  //    The three WRITES (`memorial.takedown.request_record`, `memorial.takedown.decide` and — Story 11b.5b — the kinship removal
  //    `memorial.takedown.kinship_remove`, hash of pool + version + position, ⛔ never a name) go through `withCompensatingAudit` only.
  | 'memorial.takedown.read'
  // ── Story 5.14 (`2026-10-29-418` item 9) — the Trust's announcement channels "Posts" list: ONE line per GET (the
  //    `reconciliation-review` audited-read shape), context COUNTS only (entries, words built / unavailable, the switch) — ⛔ a name,
  //    ⛔ a post text. Each named row's words decrypt the deceased member's name (each decrypt ALSO fires the global-lock
  //    `decryptDek` audit hook). The config WRITE goes through `withCompensatingAudit` only.
  | 'admin_announcement_channels.posts_read'
  // ── Story 7.23 (AC4) — the safety scan of an uploaded file, for the eleven uploads without event types of their own. The LOCATOR names the record, the
  //    door and the reason (`claim:<id>:upload:<door>:<reason>`; the reasons: harmful, macros, not_checkable | down, unfinished) — ⛔ the file's name, its
  //    content, its key in the store, a mobile.
  | 'upload.file_refused'
  | 'upload.scanner_unavailable';

export interface AuthAuditEvent {
  readonly type: AuthAuditEventType;
  /** The acting subject (user) id when known; null for pre-identification events. */
  readonly actorId: string | null;
  /** The active Pariwar when the event is scoped; null for global/pre-scope events. */
  readonly pariwarId?: string | null;
  /** Request correlation id (architecture §3.2). */
  readonly traceId?: string;
  /** Non-sensitive structured context (otp_hash, action_context, prev/new scope…). */
  readonly context?: Readonly<Record<string, unknown>>;
  /**
   * OPTIONAL override for the audit row's `resource_locator` — Story 11a.3.
   *
   * ⚠ WHY THIS EXISTS, stated so it is not mistaken for a general-purpose field. `context` is
   * HASHED into `request_payload_hash` and the default locator is the constant
   * `user:<actorId|anonymous>`; both are DELIBERATE PII-poisoning defenses (W6-CR1.6) and ⛔ neither
   * is weakened here. For an UNAUTHENTICATED emitter, though, that leaves the row with literally no
   * distinguishing field — every line reads `user:anonymous` — so a signal like
   * `directory.abuse_suspected` could record THAT something fired but never WHICH RULE.
   *
   * ⛔ THIS IS NOT A CHANNEL FOR QUERY CONTEXT, AND ⛔ NOT A CHANNEL FOR PII. It carries a short,
   * caller-authored, NON-PII locator only — a rule id plus a coarse shape. Every existing emitter
   * omits it and is unaffected: the default below is byte-identical to the previous behaviour.
   * ⚠ If you are reaching for this to smuggle in something a member typed, stop — that is exactly
   * what the hashing above is defending, and `2026-08-20-143` cl.10 says so in terms.
   */
  readonly resourceLocator?: string;
  /** Emission time; injectable clock keeps tests deterministic. */
  readonly at: Date;
}

export interface AuthAuditSink {
  emit(event: AuthAuditEvent): void;
}

// The former `consoleAuthAuditSink` (a `console.info` default, dead since Story 1.10's hash-chain sink) was deleted by
// Story 14.7a (⛔ raw console in a deployed path; nothing imported it).
