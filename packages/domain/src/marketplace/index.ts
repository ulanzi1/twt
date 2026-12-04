// Barrel for the Module Marketplace primitive — Story 12.1.
//
// Re-exported from @twt/domain as the `marketplace` namespace (see ../index.ts) so consumers call
// `marketplace.authorModule(...)` / `marketplace.parseModuleManifest(...)` / `marketplace.getModule(...)`.
// Mirrors the `helpdesk/` + `alert/` + `pool/` module shape. The SIXTH event-derived-state primitive.
//
// ⛔ The projectors (`projectModuleGenesis` / `projectModuleTransition`, project.ts) are deliberately NOT
// re-exported: the five commands are the public write entry points — they take the row lock and check
// the guards the projector assumes (QE7, I10). Specs import the projector from `src/marketplace/project.js`.

// The module.* vocabulary + .strict() payload schemas (consumed by packages/events' registry + the projector).
export * from './events.js';
// The closed, versioned filter / branding grammars + parseModuleManifest (validated at write, ⛔ evaluated).
export * from './filters.js';
// The pure lifecycle reducer (draft → scheduled → active → archived) + foldModuleProjection.
export * from './state.js';
// The five commands (the only public writers) + the read-only lead pre-check.
export * from './commands.js';
// The read accessors (getModule / listModulesForPariwar / getModuleStateAt; Story 12.2: pageModulesForPariwar + the
// strict cursor, getModuleAuthorActorId, countModuleLeads).
export * from './read.js';
// The typed domain errors.
export * from './errors.js';
// ── Story 12.2 (`2026-11-01-433`) — the first production caller's additions ──
// The per-Pariwar partner registry (QE3 (A)).
export * from './partners.js';
// The publish record + the tone content hash + the audit locators (QE4).
export * from './publication.js';
// The audience options + the author-time C11 check (QE5).
export * from './scope-options.js';
// The activation sweep's SCAN + CLASSIFIER only — ⛔ an audit wrapper in the domain (QE7 (A), I11).
export * from './activation-sweep.js';
// Story 12.6 (`2026-12-04-552`) — the archive sweep's SCAN + CLASSIFIER only — ⛔ an audit wrapper in the domain (QE3, QE4).
export * from './archive-sweep.js';
// ── Story 12.5 (`2026-11-21-483`) — the lead-handoff transport's domain half ──
// The v1 member-field allow-list + the seal / open (QE5 (A), QE11 (A)).
export * from './lead-member-fields.js';
// The v1 body, the HMAC signature and the attribution header — PURE (QE3 (A), QE12).
export * from './lead-envelope.js';
// The seam 12.3 calls (seal, record), the W table's writes, the predicates P0–P5 and the reads (QE4, QE6, QE7, QE18, QE21 (C)).
export * from './lead-handoff.js';
// ── Story 12.5b (`2026-11-22-489`) — the partner's-own-form route ──
// The visit (the ONLY place the stored page URL is handed out), the Trust's own counts, the partner's totals and the floored admin read.
// ⛔ A staff read of the visit records is exported — none exists (I5).
export * from './partner-form.js';
// ── Story 12.3 (`2026-12-01-538`) — the member's offer shelf ──
// The ONE audience rule (I2), the context loader, the offerable SQL, the shelf page + cursor, the C9 re-check, the counts batch's
// check and the curated position (QE1–QE4, QE6, QE12 A, QE25, QE3 A).
export * from './shelf.js';
// The four details (read, then open after the commit) and their digest (QE8, QE9).
export * from './lead-form.js';
// The member's interests (dates only — `-537` Q2 A), shown_at, withdraw (QE17) and the staff signal (QE16 A).
export * from './interests.js';
