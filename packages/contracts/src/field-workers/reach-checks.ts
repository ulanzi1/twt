// "PEOPLE WHO CANNOT BE REACHED" — the officers' wire (Story 13.6a, Task 3.1; AC6–AC8, AC11; decisions `2026-12-29-721` QE4 A / QE7 A,
// `2026-12-29-722` Q1 B, Q2 A). Pure Zod, snake_case, EVERY object `.strict()`. ⛔ `@twt/domain` import (the bundle boundary): the tuples are RE-DECLARED
// here and sync-guarded (`tests/field-workers-reach-checks.test.ts`). The worker's own half (camelCase) is `self.ts`.
//   · `GET  …/p/:pariwarId/field-workers/reach-checks`                                   → `FieldWorkerReachChecksPage`
//   · `GET  …/p/:pariwarId/field-workers/reach-checks/count`                             → `FieldWorkerReachChecksCount` (the nav count)
//   · `POST …/p/:pariwarId/field-workers/:fieldWorkerId/reach-checks/:checkId/close`     → `FieldWorkerReachCheckCloseResult`
//   · `POST …/p/:pariwarId/field-workers/:fieldWorkerId/reach-checks/:checkId/mobile`    → `FieldWorkerReachCheckMobile`
// ⛔ On a line: a phone, a member id, a code, health, a nominee, a document (AC6). The number is its own press, its own key, its own audit line.

import { z } from 'zod';

import { Cursor } from '../_common/pagination.js';
import { Iso8601Datetime, UuidString } from '../_common/primitives.js';
import { FieldWorkerState } from './enums.js';

/** The NUL character — a Postgres text parameter cannot carry it (22021 ⇒ a 500); built, ⛔ written as an escape. */
const NUL = String.fromCharCode(0);

/** The three closed answers (`schema.FIELD_WORKER_REACH_CHECK_OUTCOMES`). ⛔ Free text (QE4 A). */
export const FIELD_WORKER_REACH_CHECK_OUTCOMES = ['reached', 'not_reached', 'closed_other'] as const;
export const FieldWorkerReachCheckOutcome = z.enum(FIELD_WORKER_REACH_CHECK_OUTCOMES);
export type FieldWorkerReachCheckOutcome = z.output<typeof FieldWorkerReachCheckOutcome>;

/** The list's two views. A check the worker took back is in neither. */
export const FIELD_WORKER_REACH_CHECK_LIST_STATUSES = ['open', 'checked'] as const;
export const FieldWorkerReachCheckListStatus = z.enum(FIELD_WORKER_REACH_CHECK_LIST_STATUSES);
export type FieldWorkerReachCheckListStatus = z.output<typeof FieldWorkerReachCheckListStatus>;

/** 25 a page at most (each line carries two decrypted names) — the domain's cap (sync-guarded). */
export const FIELD_WORKER_REACH_CHECKS_MAX_LIMIT = 25;
export const FIELD_WORKER_REACH_CHECKS_DEFAULT_LIMIT = 25;

/** The WORKER's district — the list gate's target: 1–200 characters, ⛔ a NUL, matched VERBATIM. */
const ReachCheckDistrict = z
  .string()
  .min(1)
  .max(200)
  .refine((d) => !d.includes(NUL), 'district must not contain NUL');

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** `district` named ⇒ the district gate; omitted ⇒ the Pariwar gate (a District Admin is refused). */
export const FieldWorkerReachChecksQuery = z
  .object({
    status: FieldWorkerReachCheckListStatus.default('open'),
    district: ReachCheckDistrict.optional(),
    cursor: Cursor.optional(),
    limit: z.coerce.number().int().min(1).max(FIELD_WORKER_REACH_CHECKS_MAX_LIMIT).default(FIELD_WORKER_REACH_CHECKS_DEFAULT_LIMIT),
  })
  .strict();
export type FieldWorkerReachChecksQuery = z.output<typeof FieldWorkerReachChecksQuery>;

/** What was recorded, when, and by whom (their display name at the time). */
export const FieldWorkerReachCheckAnswer = z
  .object({ outcome: FieldWorkerReachCheckOutcome, checked_at: Iso8601Datetime, checked_by_display: z.string() })
  .strict();
export type FieldWorkerReachCheckAnswer = z.output<typeof FieldWorkerReachCheckAnswer>;

/**
 * One line (AC6 — EXACTLY these keys). `person_name` is `null` when none is stored; `person_district` is their CURRENT one (`null` with none);
 * `joined_on` and `asked_on` are IST days; `field_worker_name` / `_state` are the worker's current ones.
 */
export const FieldWorkerReachCheck = z
  .object({
    check_id: UuidString,
    person_name: z.string().nullable(),
    person_district: z.string().nullable(),
    joined_on: Day.nullable(),
    field_worker_id: UuidString,
    field_worker_name: z.string(),
    field_worker_state: FieldWorkerState,
    asked_on: Day,
    status: FieldWorkerReachCheckListStatus,
    answer: FieldWorkerReachCheckAnswer.nullable(),
  })
  .strict();
export type FieldWorkerReachCheck = z.output<typeof FieldWorkerReachCheck>;

/** A page, newest ask first. */
export const FieldWorkerReachChecksPage = z
  .object({ items: z.array(FieldWorkerReachCheck).max(FIELD_WORKER_REACH_CHECKS_MAX_LIMIT), next_cursor: z.string().nullable() })
  .strict();
export type FieldWorkerReachChecksPage = z.output<typeof FieldWorkerReachChecksPage>;

/** The nav count — scoped exactly as the list; names no one (⛔ audited). */
export const FieldWorkerReachChecksCountQuery = z.object({ district: ReachCheckDistrict.optional() }).strict();
export type FieldWorkerReachChecksCountQuery = z.output<typeof FieldWorkerReachChecksCountQuery>;
export const FieldWorkerReachChecksCount = z.object({ open_count: z.number().int().min(0) }).strict();
export type FieldWorkerReachChecksCount = z.output<typeof FieldWorkerReachChecksCount>;

/** The answer's and the number's path. */
export const FieldWorkerReachCheckParams = z.object({ pariwarId: UuidString, fieldWorkerId: UuidString, checkId: UuidString }).strict();
export type FieldWorkerReachCheckParams = z.output<typeof FieldWorkerReachCheckParams>;

/** The answer: one of three, nothing else. */
export const FieldWorkerReachCheckCloseBody = z.object({ outcome: FieldWorkerReachCheckOutcome }).strict();
export type FieldWorkerReachCheckCloseBody = z.output<typeof FieldWorkerReachCheckCloseBody>;
export const FieldWorkerReachCheckCloseResult = z
  .object({ check_id: UuidString, status: z.literal('checked'), outcome: FieldWorkerReachCheckOutcome, checked_at: Iso8601Datetime })
  .strict();
export type FieldWorkerReachCheckCloseResult = z.output<typeof FieldWorkerReachCheckCloseResult>;

/** AC11 — the person's full number, one showing. */
export const FieldWorkerReachCheckMobile = z.object({ mobile: z.string().min(1) }).strict();
export type FieldWorkerReachCheckMobile = z.output<typeof FieldWorkerReachCheckMobile>;
