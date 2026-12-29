// Story 13.3b — the people who entered a field worker's code: the worker's people page and the counts on their home. Story 13.3f —
// each line is the joining checklist (`-579`, `-580`); three counts (`-578` Q2 C).
// ⚠ OUTSIDE `attribution-code/` on purpose (the reach fence's module dir, parent TR1): the caller passes the code it read through
// 13.2's API door; nothing here reads the registry.
export {
  AttributedPeopleScopeMismatchError,
  countAttributedForCode,
  countOpenReachChecksForCode,
  FEE_WINDOW_DAYS,
  IDENTITY_CHECKED_SQL,
  LINE_FILTER_SQL,
  NAME_WINDOW_MONTHS,
  PAGE_ATTRIBUTED_DEFAULT_LIMIT,
  PAGE_ATTRIBUTED_MAX_LIMIT,
  pageAttributedForCode,
  readAttributedLineForReach,
  type AttributedCounts,
  type AttributedFeeStep,
  type AttributedLine,
  type AttributedLineForReach,
  type AttributedPage,
  type AttributedReach,
} from './read.js';
export {
  ATTRIBUTED_IDENTITY_STEPS,
  attributedIdentityStep,
  type AttributedIdentityFacts,
  type AttributedIdentityResult,
  type AttributedIdentityStep,
  type ResolveRouteClosed,
} from './identity-step.js';
export { ATTRIBUTED_CURSOR_MAX_LENGTH, decodeAttributedCursor, encodeAttributedCursor } from './cursor.js';
