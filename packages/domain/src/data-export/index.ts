// @twt/domain data-export barrel — Story 3.11 (Task 2).
//
// The section-assembly core behind the DPDPA data-portability ZIP (FR-95). The apps/jobs build worker
// consumes `assembleMemberExport`; the ZIP/encrypt/persist orchestration is the (thin) job runtime.

export {
  assembleMemberExport,
  assembleMemberExportWithPolicy,
  listMemberEvents,
  emptySection,
  EXPORT_FILENAMES,
  EXPORT_SCHEMA_VERSION,
  type ExportEncryption,
  type AssembleMemberExportParams,
} from './assemble.js';
export {
  findActiveExport,
  insertDataExport,
  getExportForMember,
  markExportConsumed,
  markExportFailed,
} from './store.js';
// Story 10.21 AC-R1 — delivery grants + the three-part fallback gate.
export * from './delivery.js';
// Story 12.4b (`2026-12-03-549` Q2 B; `-550`) — the download hold: a download prepared before a death report is cancelled.
export { cancelHeldExportsForMember, isExportHeldByDeathReport } from './death-report-hold.js';
