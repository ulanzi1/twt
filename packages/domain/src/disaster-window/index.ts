// Story 14.1 — the disaster window (FR-98; Decision `2026-12-15-594`). Exported from the domain barrel as `disasterWindow`.
//
// ⭐ THE INVARIANT (governance-throttling, ⛔ policy suspension): a window can only HOLD BACK an otherwise-committable claim at
// the cycle-freeze commit. It ⛔ approves, ⛔ skips a check, ⛔ waives consent, ⛔ silences an audit line, ⛔ touches money or
// reconciliation, ⛔ switches off a CI gate. ⛔ env / config / flag read in this module (the `disaster-mode-invariant` gate
// scans for one — N6).

export * from './active.js';
export * from './budget.js';
export * from './errors.js';
export * from './events.js';
export * from './persist.js';
export * from './validate.js';
