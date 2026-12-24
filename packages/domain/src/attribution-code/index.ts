// Barrel for the field-worker attribution-code registry — Story 13.2 (Task 5; AT1). Re-exported from @twt/domain as the
// `attributionCode` namespace (see ../index.ts). ⚠ Reachable from `apps/*` ONLY through the API door
// `apps/api/src/modules/field-worker/attribution-code-access.ts` and Story 13.1b's one reviewed job
// (`apps/jobs/src/scheduler/field-worker-code-sms.ts`) — the repo-wide reach fence
// (apps/api/tests/unit/attribution-code-reach-fence.test.ts, AT8 v2 ii) fails any other importer, and ⛔ other domain module
// imports `../attribution-code/`. The export list is PINNED (tests/attribution-code/exports.test.ts); `assertTxBoundScope`
// (tx-guard.ts) is module-private and ⛔ re-exported here. Story 13.4 adds the "Members brought in" reads (`brought-in.ts`) — its
// drill-down cursor codec stays module-private (the API never mints one). Story 13.6 adds the pattern detection read (`signals.ts`).

export {
  ATTRIBUTION_CODE_DENYLIST,
  ATTRIBUTION_CODE_LENGTH,
  ATTRIBUTION_CODE_PATTERN,
  generateAttributionCode,
  isDenylistedAttributionCode,
} from './code.js';
export {
  ATTRIBUTION_CODE_MAX_ATTEMPTS,
  allocateAttributionCode,
  type AllocateAttributionCodeInput,
  type AllocateAttributionCodeOptions,
  type AllocatedAttributionCode,
} from './allocate.js';
export {
  readAttributionCodeForFieldWorker,
  resolveAttribution,
  type AttributionAsOf,
  type ReadAttributionCodeForFieldWorkerInput,
  type ResolveAttributionInput,
} from './resolve.js';
export {
  flagAllocationExhausted,
  listAllocationFlags,
  type AttributionCodeAllocationFlagView,
  type FlagAllocationExhaustedInput,
  type ListAllocationFlagsInput,
} from './flags.js';
export {
  BROUGHT_IN_DEFAULT_LIMIT,
  BROUGHT_IN_MAX_LIMIT,
  BROUGHT_IN_STANDINGS,
  FEE_WINDOW_DAYS,
  pageBroughtInMembers,
  summariseBroughtIn,
  type BroughtInCounts,
  type BroughtInDistrictRow,
  type BroughtInMemberLine,
  type BroughtInMembersPage,
  type BroughtInStanding,
  type BroughtInStatusFilter,
  type BroughtInSummary,
  type BroughtInWorkerRow,
  type PageBroughtInMembersInput,
  type SummariseBroughtInInput,
} from './brought-in.js';
// Story 13.6 (Task 2.2; QE11 A) — the pattern DETECTION read, READ-ONLY, for the one reviewed sweep (`field-worker-signal-sweep.ts` — its
// own `ALLOWED` entry in the reach fence). The SQL text constants stay module-internal (the EXPLAIN spec imports them by path).
export {
  SIGNAL_CANDIDATES_MAX,
  findSignalCandidates,
  type FieldWorkerSignalCandidate,
  type FieldWorkerSignalThresholds,
} from './signals.js';
export {
  AttributionCaptureMismatchError,
  AttributionCodeAllocationExhaustedError,
  AttributionCodeRequiresTransactionError,
  AttributionPariwarScopeMismatchError,
  FieldWorkerAlreadyHasAttributionCodeError,
  InvalidAttributionCodeError,
} from './errors.js';
