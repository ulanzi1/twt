// packages/contracts/src/reconciliation/index.ts — the reconciliation contract barrel.
//
// Story 9.2 lands the FIRST reconciliation contract: the parser normalization-output
// SUMMARY the 9.3 `<BankStatementUpload>` surface renders. The UTR-matching + triage-queue
// contracts land at Story 9.4 (see the directory README). Consume via the `@twt/contracts`
// top barrel (there is no subpath `exports` map): `import { ParseResultSummary } from '@twt/contracts'`.

export * from './parse-result.js';
// Story 9.3 — the upload-transport shapes + the two injectable ports (BankStatementStorage +
// StatementScanner) the `<BankStatementUpload>` surface rides on (Decisions D1/D3/D4).
export * from './statement-storage.js';
// Story 9.7 — the member self-verify SCREENSHOT-upload transport port + its accepted-MIME/byte-cap
// constants (Decision D1: a NEW port instance + bucket, the 9.3 D3 precedent). Reuses the 9.3
// `StatementScanner` virus-scan seam (no new scanner port). The `SelfVerifyScreenshotStorage` adapters
// live in `@twt/platform-adapters`.
export * from './self-verify-screenshot-storage.js';
// Story 9.8 — the reconciliation review-queue transport: outcome/reason-code enums + compat map (mirrored
// value-aligned from @twt/domain, kept in lockstep by reconciliation-review.test.ts) + the queue/case
// read responses + the four action requests (confirm/reject/recover/reverse).
export * from './reconciliation-review.js';
// Story 7.14 — why a person set a statement aside (three fixed codes, in lockstep with @twt/domain).
export * from './statement-set-aside.js';
// Story 7.16 — a reviewer withdraws a statement that should not have been in the drive (three fixed codes, in lockstep with @twt/domain).
export * from './statement-withdraw.js';
// Story 7.14 — the Bank statements page: the drives with their statements, and setting one aside.
export * from './statement-drives.js';
// Story 7.17 — a list that staff add for a statement the system could not read: opening the file, the list, the second person, closing the request.
export * from './statement-transcription.js';
