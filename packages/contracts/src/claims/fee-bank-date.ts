// Story 6.39a — the finance officer's BANK DATE for a joining fee recorded after the death (Task 3.1; DL3, DL5, DL9, DL10). ⭐ Story 6.39d — and for a
// yearly fee entered in the app after the membership had lapsed (`2026-12-26-656` item 12: *"The same as for the joining fee"*).
//
// `2026-11-21-473` Q2 B: *"Staff may use the bank's date when the Trust's own bank statement shows the money arrived
// before the death; they record that they did, with a reason, and it is audited."* Built `2026-11-27-510`; the edges
// ruled `2026-11-27-511` (Q1 B, Q2 A, Q3 A, Q4 A).
//
// ⭐ The request carries the payment reference EXACTLY as the Trust's statement shows it: the server compares it with the
// joining payment's stored reference and then DROPS it — ⛔ stored, ⛔ logged, ⛔ echoed (N3, TR5). The response and the
// list carry ⛔ name, ⛔ date of death and ⛔ the check's fee outcome (N2 — `same_day` beside a bank date IS the date of
// death).
// ⚠ MIRRORED, ⛔ imported: the domain owns every tuple below (`@twt/domain` — `schema.FEE_BANK_DATE_REASON_CODES`,
// `schema.MEMBERSHIP_CHECK_FEE_DATE_SOURCES`, `claim.FEE_BANK_DATE_REFUSAL_REASONS`); contracts ⛔ never imports
// `@twt/domain` (the browser-bundle rule; a turbo cycle). `packages/contracts/tests/claims-fee-bank-date.test.ts` pins each
// pair equal. ALL objects `.strict()`.

import { z } from 'zod';

import { PaymentNumber } from '../payments/payment-number.js';

/**
 * ⭐ DL9 — the step-up context the POST requires FRESH (after the permission hook). The ONE constant the route AND the
 * admin caller import (step-up contexts have ⛔ registry). ⚠ In production ⛔ admin step-up code is delivered until
 * deferral R4 is discharged (roster Row 58 leg (e)).
 */
export const FEE_BANK_DATE_STEP_UP_CONTEXT = 'fee_bank_date';

/** Why the recorded fee date is wrong (DL5 (d)). */
export const FEE_BANK_DATE_REASON_CODES = ['recorded_late_by_member', 'recorded_by_family_after_death', 'other'] as const;
export const FeeBankDateReasonCode = z.enum(FEE_BANK_DATE_REASON_CODES);
export type FeeBankDateReasonCode = z.output<typeof FeeBankDateReasonCode>;

/** The route-level refusal codes, `fee_bank_date.<reason>` (the admin maps each to its approved line — DL11). */
export const FEE_BANK_DATE_REFUSAL_REASONS = [
  'not_found',
  'window_closed',
  'not_held',
  'no_fee_receipt',
  'reference_mismatch',
  // ⭐ Story 6.39d (DL9) — the actor entered this payment reference for the family: another person records its bank date.
  'same_person',
  'in_future',
  'before_joining',
  'invalid_reason',
  'stale',
  'missing_display',
] as const;
export type FeeBankDateRefusalReason = (typeof FEE_BANK_DATE_REFUSAL_REASONS)[number];
export const FEE_BANK_DATE_CODE_PREFIX = 'fee_bank_date.';

/** Is `code` a `fee_bank_date.<reason>` code? Returns the reason, or `null`. */
export function feeBankDateRefusalReasonOf(code: unknown): FeeBankDateRefusalReason | null {
  if (typeof code !== 'string' || !code.startsWith(FEE_BANK_DATE_CODE_PREFIX)) return null;
  const reason = code.slice(FEE_BANK_DATE_CODE_PREFIX.length);
  return (FEE_BANK_DATE_REFUSAL_REASONS as readonly string[]).includes(reason) ? (reason as FeeBankDateRefusalReason) : null;
}

/**
 * Which fee date the membership check compared (DL6) — the membership check's own vocabulary, mirrored here for the list.
 * ⚠ The SAME tuple as `MEMBERSHIP_CHECK_FEE_DATE_SOURCES` in `membership-check.ts` — kept local (that file imports this one;
 * ⛔ an import cycle) and pinned equal by `claims-fee-bank-date.test.ts`.
 */
// Story 3.17 — `submitted` joins the tuple to keep it EQUAL to the membership check's; the list never carries it in practice
// (a check of a member who joined without a payment names ⛔ receipt, so the list's join on the receipt drops it — DL10).
export const FEE_BANK_DATE_LIST_FEE_DATE_SOURCES = ['recorded', 'bank', 'submitted'] as const;

/**
 * ⭐ K6 / L4 / M1 / N2 / N3 — does a note carry at least ONE VISIBLE character? `String.prototype.trim` strips whitespace and line
 * terminators only (and U+FEFF, which ECMAScript counts as whitespace), so a note made of zero-width characters (U+200B, the joiners
 * U+200C / U+200D, the word joiner U+2060), a Hangul filler, a variation selector or the blank braille pattern (U+2800) survives
 * `.trim().min(1)` and reads as EMPTY on screen and in the audit trail — the REQUIRED reason ("with a reason", Q2 B) would be
 * satisfied by nothing.
 * A visible character is an ALLOW-list: a letter, number, punctuation mark or symbol (`\p{L}\p{N}\p{P}\p{S}`) that is not
 * default-ignorable (`\p{Default_Ignorable_Code_Point}`: the fillers, the combining grapheme joiner, the variation selectors, the tag
 * characters, the zero-width characters) and not one of a SHORT, HAND-KEPT list of blank glyphs that no Unicode property names: U+2800
 * (the blank braille pattern), U+FFFC (the object-replacement character), U+303F (the ideographic half fill space), U+1D159 (the
 * musical null notehead) and U+13441 / U+13442 (the Egyptian hieroglyph full / half blank). A character whose only fault is a blank
 * glyph has to be NAMED here — "unknown fails closed" does not reach it, because it is a known symbol or letter.
 * Everything else does not COUNT: whitespace, controls, format characters, combining marks, private use, separators, surrogates and every
 * UNASSIGNED code point. So a note made ONLY of characters the engine does not know is refused; a note that also carries one visible
 * character ("x") passes whatever else it holds — the rule asks for one visible character, not a clean string. A deny-list of invisible
 * classes did the opposite (an unknown or unassigned character passed as visible) and could not keep up with a Unicode release.
 * ⚠ Only that: "." or "x" is visible and passes — whether a note is MEANINGFUL is the finance officer's, and the District Admin
 * never reads it (no decrypt path, N6).
 * ⚠ The browser form and the API (Node) each use their OWN engine's Unicode tables, so the two can disagree about a character newer than
 * one of them, in EITHER direction: a browser newer than the server passes it and the API answers 400; an OLDER browser refuses a note
 * written only in a script newer than its tables, with the "Write a note" prompt — the way out is any ordinary character beside it. Rare;
 * it cannot be pinned in a test, so it is stated. One regex (a lookahead and a class) with `.test` and no `/g`: stateless, so a later
 * `.test()` / `.exec()` cannot be intermittently wrong. The ONE rule: the request below and the admin form's own prompt both call it; the
 * domain writer receives the note already ENCRYPTED and cannot apply it (it refuses an empty envelope only).
 */
const VISIBLE_NOTE_CHARACTER =
  /(?![\p{Default_Ignorable_Code_Point}\u2800\uFFFC\u303F\u{1D159}\u{13441}\u{13442}])[\p{L}\p{N}\p{P}\p{S}]/u;
export function hasVisibleNoteCharacter(note: string): boolean {
  return VISIBLE_NOTE_CHARACTER.test(note);
}

/** A `YYYY-MM-DD` that is a REAL calendar date (2026-02-30 is refused) — UTC-anchored, as the domain's `isRealCalendarDate`. */
function isRealCalendarDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}
const RealDate = z.string().refine(isRealCalendarDateString, 'a real YYYY-MM-DD calendar date');
const DateShape = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'a YYYY-MM-DD calendar date');

/** `POST …/admin/claims/:claimCaseId/fee-bank-date` — behind the `FEE_BANK_DATE_STEP_UP_CONTEXT` step-up. */
export const FeeBankDateRequest = z
  .object({
    /**
     * The payment reference EXACTLY as the Trust's statement shows it: the payment confirm's OWN schema, ⛔ a second copy that could refuse a
     * number the receipt took (K12). It comes out in the saved form (Story 7.24); the writer compares it with the stored one, letters without regard
     * to case (DL3), because a receipt from before that story may hold small ones. ⚠ Its message is STATIC (TR5). ⛔ Stored, ⛔ logged.
     */
    statement_reference: PaymentNumber,
    /** The date the money arrived, as the statement shows it. Re-asserted by the writer (⛔ in the future, ⛔ before joining). */
    bank_credit_date: RealDate,
    reason_code: FeeBankDateReasonCode,
    /** Which statement — account, period, line — and what was seen. REQUIRED (Q2 B: "with a reason"). Tier-1 at rest. */
    note: z.string().trim().min(1).max(2000).refine(hasVisibleNoteCharacter, 'a note needs at least one visible character'),
    /** The live check the finance officer saw (the list row's) — REQUIRED, `null` = none. */
    expected_live_check_id: z.string().uuid().nullable(),
    /** The live bank-date record the finance officer saw — REQUIRED, `null` = none. */
    expected_live_record_id: z.string().uuid().nullable(),
  })
  .strict();
export type FeeBankDateRequest = z.output<typeof FeeBankDateRequest>;

export const FeeBankDateWriteResponse = z
  .object({
    claim_case_id: z.string().uuid(),
    record_id: z.string().uuid(),
    superseded_record_id: z.string().uuid().nullable(),
    event_version: z.number().int().positive(),
  })
  .strict();
export type FeeBankDateWriteResponse = z.output<typeof FeeBankDateWriteResponse>;

/** A claim's live bank-date record, as the finance officer's list shows it (⛔ the note). */
export const FeeBankDateLiveRecord = z
  .object({
    record_id: z.string().uuid(),
    /** The last four of the payment this record was matched to — ⛔ not always the row's own, which names the newest entry. */
    reference_last4: z.string(),
    bank_credit_date: DateShape,
    reason_code: FeeBankDateReasonCode,
    recorded_by_display: z.string(),
    recorded_at: z.string().datetime(),
  })
  .strict();
export type FeeBankDateLiveRecord = z.output<typeof FeeBankDateLiveRecord>;

/** ⭐ Story 6.39d — ⚠ LOCKSTEP with the domain's `FEE_BANK_DATE_PAYMENT_KINDS` (`claims-fee-bank-date.test.ts`). */
export const FEE_BANK_DATE_PAYMENT_KINDS = ['joining', 'renewal'] as const;

/** One row of the list. ⛔ Name, ⛔ the day of the lapse, ⛔ date of death, ⛔ the check's fee outcome (N2). */
export const FeeBankDateListRow = z
  .object({
    claim_case_id: z.string().uuid(),
    /** The deceased's latest posting district (plaintext) — may be absent. */
    latest_posting_district: z.string().nullable(),
    /** ⭐ Story 6.39d — which fee the row is about: the joining fee, or a yearly fee entered after the lapse. */
    payment_kind: z.enum(FEE_BANK_DATE_PAYMENT_KINDS),
    /** The payment's RECORDED date (the day it was entered), Indian calendar. */
    recorded_fee_date: DateShape,
    amount_inr: z.number().int(),
    /** The stored reference's last four — ⛔ the whole reference (DL3: the typed one is a real check, ⛔ a copy). */
    reference_last4: z.string(),
    /** ⭐ Story 6.39d (AC2) — the last four of any earlier entry after the lapse, newest first: any of them may be the one on the statement. */
    earlier_reference_last4: z.array(z.string()),
    fee_date_source: z.enum(FEE_BANK_DATE_LIST_FEE_DATE_SOURCES),
    expected_live_check_id: z.string().uuid(),
    expected_live_record_id: z.string().uuid().nullable(),
    live_record: FeeBankDateLiveRecord.nullable(),
  })
  .strict();
export type FeeBankDateListRow = z.output<typeof FeeBankDateListRow>;

/** `GET …/admin/fee-bank-dates` — the three sections (DL10; Story 6.39d), each capped on its own. A claim is in at most one. */
export const FeeBankDateListResponse = z
  .object({
    /** In the window, the live check holds the claim on its fee. */
    held: z.array(FeeBankDateListRow),
    /** ⭐ Story 6.39d — in the window, the live check holds the claim on a lapse, and a yearly fee was entered after it. */
    held_renewals: z.array(FeeBankDateListRow),
    /** In the window, a live record exists and neither the fee nor the lapse now blocks (listed so a wrong date can be corrected). */
    recorded: z.array(FeeBankDateListRow),
    held_truncated: z.boolean(),
    held_renewals_truncated: z.boolean(),
    recorded_truncated: z.boolean(),
  })
  .strict();
export type FeeBankDateListResponse = z.output<typeof FeeBankDateListResponse>;

export const FeeBankDateListQuery = z
  .object({
    /** Each section's cap (default 50, max 200 — clamped by the domain read). */
    limit: z.coerce.number().int().min(1).max(200).optional(),
  })
  .strict();
export type FeeBankDateListQuery = z.output<typeof FeeBankDateListQuery>;
