// The PATTERNS TO CHECK about a field worker's code — Story 13.6 (Task 4.2; AC2, AC3; I3, I5; decision `2026-12-24-628` QE5 A, QE10 A,
// QE13 A; the holders confirmed by the Panel, `2026-12-24-630` Q4 A).
//
// Pure Zod, snake_case wire, EVERY object `.strict()` — the nested ones too (Zod's `.strict()` is shallow). ⛔ `@twt/domain` import (the
// bundle boundary): the four value tuples are RE-DECLARED here and sync-guarded against the domain (`tests/field-workers-signals.test.ts`).
//   · `GET  …/p/:pariwarId/field-workers/signals`                                → `FieldWorkerSignalsPage` (the queue)
//   · `GET  …/p/:pariwarId/field-workers/signals/count`                          → `FieldWorkerSignalsCount` (the nav count)
//   · `GET  …/p/:pariwarId/field-workers/:fieldWorkerId/signals`                 → `FieldWorkerSignalsPage` (one worker's panel)
//   · `POST …/p/:pariwarId/field-workers/:fieldWorkerId/signals/:signalId/review` → `FieldWorkerSignalReviewResult`
// ⭐ I3 — DETECTION ONLY: a pattern carries the numbers that tripped it and the thresholds in force — ⛔ a recommended action, a severity,
//   a score, a risk, a rank, a priority, a confidence, any `suggested_*` (`FIELD_WORKER_SIGNAL_FORBIDDEN_KEY_PATTERN`, pinned by a test
//   against the names it must reject — the 10.11 `ViolatorFlag` precedent, applied to workers by author-commit). The queue is ordered by
//   `opened_at` only.
// ⭐ I5 — ⛔ a member: no member id, name, phone or code text in any pattern. The officer who wants the people follows the existing "Members
//   brought in" drill-down under ITS key — `opens_member_lines` says whether the reader holds it (the 13.4 RP4 pattern).

import { z } from 'zod';

import { Cursor } from '../_common/pagination.js';
import { Iso8601Datetime, UuidString } from '../_common/primitives.js';
import { FieldWorkerState } from './enums.js';

/** The NUL character — a Postgres text parameter cannot carry it (22021 ⇒ a 500); built, ⛔ written as an escape. */
const NUL = String.fromCharCode(0);

/** The two patterns (`schema.FIELD_WORKER_SIGNAL_KINDS`). */
export const FIELD_WORKER_SIGNAL_KINDS = ['many_signups', 'few_identity_checked'] as const;
export const FieldWorkerSignalKind = z.enum(FIELD_WORKER_SIGNAL_KINDS);
export type FieldWorkerSignalKind = z.output<typeof FieldWorkerSignalKind>;

/** `open` until an officer reviews it; `reviewed` is final (`schema.FIELD_WORKER_SIGNAL_STATUSES`). */
export const FIELD_WORKER_SIGNAL_STATUSES = ['open', 'reviewed'] as const;
export const FieldWorkerSignalStatus = z.enum(FIELD_WORKER_SIGNAL_STATUSES);
export type FieldWorkerSignalStatus = z.output<typeof FieldWorkerSignalStatus>;

/** What the officer found (`schema.FIELD_WORKER_SIGNAL_OUTCOMES`). The screen words are the admin module's. */
export const FIELD_WORKER_SIGNAL_OUTCOMES = ['has_reason', 'partly_explained', 'concern_confirmed'] as const;
export const FieldWorkerSignalOutcome = z.enum(FIELD_WORKER_SIGNAL_OUTCOMES);
export type FieldWorkerSignalOutcome = z.output<typeof FieldWorkerSignalOutcome>;

/** The reason given with "There is a reason" (`schema.FIELD_WORKER_SIGNAL_CONTEXTS`). */
export const FIELD_WORKER_SIGNAL_CONTEXTS = ['school_or_campus', 'crowded_area', 'shared_phone', 'other'] as const;
export const FieldWorkerSignalContext = z.enum(FIELD_WORKER_SIGNAL_CONTEXTS);
export type FieldWorkerSignalContext = z.output<typeof FieldWorkerSignalContext>;

/** A page of the queue or of a worker's panel: 25 at most (each row carries a decrypted name). */
export const FIELD_WORKER_SIGNALS_MAX_LIMIT = 25;
export const FIELD_WORKER_SIGNALS_DEFAULT_LIMIT = 25;
/** The note's CONTENT rule — 1–500 code points after trim — is the handler's (422); the SHAPE allows 2,000 (400 beyond). */
export const FIELD_WORKER_SIGNAL_NOTE_MAX_CODE_POINTS = 500;
export const FIELD_WORKER_SIGNAL_NOTE_SHAPE_MAX = 2000;

/**
 * I3 / I5 — a key that reads as a recommendation, a ranking, a judgement or a member. Pinned by a test against the names it must reject (so
 * it cannot silently match nothing) and against a CONTROL list of names it must allow. Every word is matched as a whole `_`-separated
 * segment (`(^|_)word($|_)`), ⛔ as a substring (`smartphone`, `shoulder`, `controlled` are not caught by accident) — EXCEPT that ANY
 * `phone` / `mobile` segment, plural included, is rejected whatever follows it: a derived form (`mobile_hash`, `mobile_last4`,
 * `phone_masked`, `phone_e164`, `phones`) is still a member's phone on the pattern wire, and for I5 a false reject is cheap while a false
 * pass is not (round 2 undid round 1's narrowing). Round 3: the `phone` / `mobile` segment may carry a digit tail (`phone1`, `mobile2`),
 * and a single judgement word may be a plural (`scores`, `levels`, `actions`, `tiers`, `verdicts`, `likelihoods`, `severities`).
 * ⛔ `opens_member_lines` (a capability of the READER, ⛔ a member) is outside it.
 * Review 13.6 added: likelihood, probability, flag*, suspic*, verdict, level, tier, next_step, should_*.
 */
export const FIELD_WORKER_SIGNAL_FORBIDDEN_KEY_PATTERN =
  /(^|_)(recommend\w*|suggest\w*|advis\w*|severit(y|ies)|urgenc(y|ies)|priorit(y|ies)|rank\w*|scores?|risk\w*|confidences?|actions?|likelihoods?|probabilit(y|ies)|flag\w*|suspic\w*|verdicts?|levels?|tiers?|next_steps?|should)($|_)|^member_(id|name)$|(^|_)(phones?|mobiles?)\d*($|_)/;

/**
 * The characters that show NOTHING: whitespace and separators, controls, format characters (zero-width space / joiners / marks, the BOM,
 * the word joiner), variation selectors, the combining grapheme joiner, the Hangul and Khmer fillers, the braille blank. Devanagari
 * combining marks (Mn / Mc) are ⛔ in it — a Hindi word is visible. Round 3 adds the Default_Ignorable_Code_Point property (the Mongolian
 * free variation selectors U+180B–U+180D / U+180F, the unassigned U+FFF0–U+FFF8 and U+E0000 / U+E0002), the private-use class `Co` and the
 * unassigned class `Cn`. ONE rule for the form and the handler (round 2): a note with no
 * visible character is empty, whatever its code-point count.
 */
const INVISIBLE_CHARACTERS = new RegExp(
  // The combining grapheme joiner, the Hangul and Khmer fillers and the variation selectors are separate ALTERNATIVES, not members of the
  // first class: eslint `no-misleading-character-class` reads combining / joining characters beside each other in ONE class as a single
  // glyph, which would also hide what the class means.
  '[\\p{Z}\\s\\p{Cc}\\p{Cf}\\u2800\\u3164\\uffa0]|[\\u115f\\u1160]|[\\u17b4\\u17b5]|\\u034f|[\\ufe00-\\ufe0f]|[\\u{e0100}-\\u{e01ef}]|\\p{Default_Ignorable_Code_Point}|\\p{Co}|\\p{Cn}',
  'gu',
);
/** True when `text` has at least one character a reader can SEE (see {@link INVISIBLE_CHARACTERS}). */
export function hasVisibleCharacter(text: string): boolean {
  return text.replace(INVISIBLE_CHARACTERS, '') !== '';
}

const Count = z.number().int().min(0);

/** The district — the list gate's target at the district dimension (TR6): 1–200 characters, ⛔ a NUL, matched VERBATIM. */
const SignalDistrict = z
  .string()
  .min(1)
  .max(200)
  .refine((d) => !d.includes(NUL), 'district must not contain NUL');

/** The thresholds in force when the pattern opened — `percent` for `few_identity_checked` only. */
export const FieldWorkerSignalThreshold = z.object({ count: z.number().int().min(1), percent: z.number().int().min(1).max(99).nullable() }).strict();
export type FieldWorkerSignalThreshold = z.output<typeof FieldWorkerSignalThreshold>;

/** What an officer recorded. `note: null` once row 13-1e has scrubbed it (KD2) — the schema parses a scrubbed row. */
export const FieldWorkerSignalReview = z
  .object({
    outcome: FieldWorkerSignalOutcome,
    context: FieldWorkerSignalContext.nullable(),
    note: z.string().nullable(),
    reviewed_at: Iso8601Datetime,
    reviewed_by_display: z.string(),
  })
  .strict();
export type FieldWorkerSignalReview = z.output<typeof FieldWorkerSignalReview>;

/**
 * One pattern (AC2 — EXACTLY these keys). `field_worker_name` / `_state` / `district` are the worker's CURRENT ones (QE12). `observed`
 * — the captures in the window (`many_signups`) or the people counted (`few_identity_checked`); `checked` — of them, identity-checked
 * (`few_identity_checked` only). ⛔ A recommendation, ⛔ a member (I3, I5).
 */
export const FieldWorkerSignal = z
  .object({
    signal_id: UuidString,
    field_worker_id: UuidString,
    field_worker_name: z.string(),
    field_worker_state: FieldWorkerState,
    district: z.string(),
    kind: FieldWorkerSignalKind,
    window_from: Iso8601Datetime,
    window_to: Iso8601Datetime,
    observed: Count,
    checked: Count.nullable(),
    threshold: FieldWorkerSignalThreshold,
    opened_at: Iso8601Datetime,
    status: FieldWorkerSignalStatus,
    review: FieldWorkerSignalReview.nullable(),
  })
  .strict();
export type FieldWorkerSignal = z.output<typeof FieldWorkerSignal>;

/** The queue's query (`district` named ⇒ the district gate; omitted ⇒ the Pariwar gate — a District Admin is refused, TR6). */
export const FieldWorkerSignalsQuery = z
  .object({
    district: SignalDistrict.optional(),
    status: z.enum(['open', 'reviewed', 'all']).default('open'),
    cursor: Cursor.optional(),
    limit: z.coerce.number().int().min(1).max(FIELD_WORKER_SIGNALS_MAX_LIMIT).default(FIELD_WORKER_SIGNALS_DEFAULT_LIMIT),
  })
  .strict();
export type FieldWorkerSignalsQuery = z.output<typeof FieldWorkerSignalsQuery>;

/** One worker's panel query — every status by default (the panel shows the open and the reviewed). */
export const FieldWorkerSignalsForWorkerQuery = z
  .object({
    status: z.enum(['open', 'reviewed', 'all']).default('all'),
    cursor: Cursor.optional(),
    limit: z.coerce.number().int().min(1).max(FIELD_WORKER_SIGNALS_MAX_LIMIT).default(FIELD_WORKER_SIGNALS_DEFAULT_LIMIT),
  })
  .strict();
export type FieldWorkerSignalsForWorkerQuery = z.output<typeof FieldWorkerSignalsForWorkerQuery>;

/**
 * A page, ordered `opened_at DESC, signal_id DESC` (⛔ any other order — I3). `opens_member_lines` — does the reader hold
 * `field_worker.read_brought_in` here (the drill-down's gate, asked purely — I5)?
 */
export const FieldWorkerSignalsPage = z
  .object({
    items: z.array(FieldWorkerSignal).max(FIELD_WORKER_SIGNALS_MAX_LIMIT),
    next_cursor: z.string().nullable(),
    opens_member_lines: z.boolean(),
  })
  .strict();
export type FieldWorkerSignalsPage = z.output<typeof FieldWorkerSignalsPage>;

/** The nav count's query — scoped exactly as the queue (TR12). */
export const FieldWorkerSignalsCountQuery = z.object({ district: SignalDistrict.optional() }).strict();
export type FieldWorkerSignalsCountQuery = z.output<typeof FieldWorkerSignalsCountQuery>;

/** The OPEN patterns in scope — a count names no one (⛔ audited, recorded in `-628`). */
export const FieldWorkerSignalsCount = z.object({ open_count: Count }).strict();
export type FieldWorkerSignalsCount = z.output<typeof FieldWorkerSignalsCount>;

/** A worker's panel and the review's path. */
export const FieldWorkerSignalsParams = z.object({ pariwarId: UuidString, fieldWorkerId: UuidString }).strict();
export type FieldWorkerSignalsParams = z.output<typeof FieldWorkerSignalsParams>;
export const FieldWorkerSignalReviewParams = z.object({ pariwarId: UuidString, fieldWorkerId: UuidString, signalId: UuidString }).strict();
export type FieldWorkerSignalReviewParams = z.output<typeof FieldWorkerSignalReviewParams>;

/**
 * The review — SHAPE ONLY (13.1 QE9's rule): types and generous lengths, `.strict()`; a failure is 400 `request.validation`. The CONTENT
 * rules run in the handler after the guards and answer 422: `field_worker.signal_note_invalid` (empty after trim, or over 500 code
 * points) and `field_worker.signal_context_invalid` (`context` without `has_reason`). `expected_status: 'open'` — a second review is 409.
 */
export const FieldWorkerSignalReviewBody = z
  .object({
    outcome: FieldWorkerSignalOutcome,
    context: FieldWorkerSignalContext.optional(),
    note: z.string().max(FIELD_WORKER_SIGNAL_NOTE_SHAPE_MAX),
    expected_status: z.literal('open'),
  })
  .strict();
export type FieldWorkerSignalReviewBody = z.output<typeof FieldWorkerSignalReviewBody>;

/** The review's 200 — what was recorded; the panel re-reads to show it (⛔ the note echoed). */
export const FieldWorkerSignalReviewResult = z
  .object({ signal_id: UuidString, status: z.literal('reviewed'), outcome: FieldWorkerSignalOutcome, reviewed_at: Iso8601Datetime })
  .strict();
export type FieldWorkerSignalReviewResult = z.output<typeof FieldWorkerSignalReviewResult>;
