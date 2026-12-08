// Story 13.3b — the people who entered a field worker's code: the worker's people page and the four counts on their home.
// ⚠ OUTSIDE `attribution-code/` on purpose (the reach fence's module dir, parent TR1): the caller passes the code it read through
// 13.2's API door; nothing here reads the registry.
export {
  AttributedPeopleScopeMismatchError,
  countAttributedForCode,
  IDENTITY_CHECKED_SQL,
  LINE_FILTER_SQL,
  NAME_WINDOW_MONTHS,
  PAGE_ATTRIBUTED_DEFAULT_LIMIT,
  PAGE_ATTRIBUTED_MAX_LIMIT,
  pageAttributedForCode,
  type AttributedCounts,
  type AttributedFeeStep,
  type AttributedLine,
  type AttributedPage,
} from './read.js';
export { ATTRIBUTED_CURSOR_MAX_LENGTH, decodeAttributedCursor, encodeAttributedCursor } from './cursor.js';
