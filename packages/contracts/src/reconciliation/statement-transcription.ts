// packages/contracts/src/reconciliation/statement-transcription.ts
//
// A list of deposits that staff add for a statement the system could not read — Story 7.17 (AC2 to AC5, AC9; `2026-12-27-690`, `2026-12-28-692`). All
// under `/api/v1/p/:pariwarId/admin/reconciliation/statements/:statementEventId`:
//   · POST /open                                     — the link to download the bank's file, and its password when it is locked
//   · POST /transcriptions                           — a list, checked against the bank's own file
//   · GET  /transcription                            — the latest version, for the second person (and for whoever added it)
//   · POST /transcriptions/:transcriptionId/accept   — a second person accepts
//   · POST /transcriptions/:transcriptionId/send-back
//   · POST /close-request                            — a reviewer closes the request without a list
//
// ⛔ The enums are declared again because a contracts SOURCE file must not import `@twt/domain`; `reconciliation.test.ts` pins them together.
// ⛔ Never on the wire: a stored file's key, an actor id, which member entered a number, or that one did (but to the second person, as yes or no).

import { z } from 'zod';

/** The most deposits one list may hold (`2026-12-27-690` item 7), and the largest amount: the review list reads amounts as 4-byte integers. */
export const STATEMENT_LIST_MAX_LINES = 5_000;
export const STATEMENT_LIST_MAX_PAISE = 2_147_483_647;
/** About 450 KB at 5,000 lines. */
export const STATEMENT_LIST_MAX_BODY_BYTES = 1024 * 1024;
/** How long the link to a stored file works. */
export const STATEMENT_FILE_LINK_SECONDS = 300;

/** A real day. */
const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((day) => {
  const at = new Date(`${day}T00:00:00Z`);
  return !day.startsWith('0000') && !Number.isNaN(at.getTime()) && at.toISOString().startsWith(day); // the database has no year 0
}, 'not a day of the calendar');

/** Why a version waits for a second person, the first that holds. */
export const TRANSCRIPTION_WAITS = ['not_proved', 'not_finished', 'numbers', 'days', 'always'] as const;
export const TranscriptionWait = z.enum(TRANSCRIPTION_WAITS);
export type TranscriptionWait = z.output<typeof TranscriptionWait>;

/** What the system is not sure of. For `number_left_out` the person reads only that a number may be missing near that day (⛔ which, or why it is known).
 * `number_other_side`: many numbers may stand on a neighbour's payment (Story 7.28); ⛔ how many, or on which side the text stands. */
export const LIST_DOUBTS = ['number_not_beside', 'number_differs', 'number_missing', 'number_left_out', 'number_twice', 'number_other_side'] as const;
export const ListDoubt = z.enum(LIST_DOUBTS);
export type ListDoubt = z.output<typeof ListDoubt>;

export const TRANSCRIPTION_SEND_BACK_REASONS = ['line_missing', 'line_wrong', 'line_not_in_file', 'days_wrong'] as const;
export const TranscriptionSendBackReason = z.enum(TRANSCRIPTION_SEND_BACK_REASONS);
export type TranscriptionSendBackReason = z.output<typeof TranscriptionSendBackReason>;

export const TRANSCRIPTION_CLOSE_REASON_CODES = ['read_in_another_statement', 'not_a_statement', 'cannot_be_read', 'stored_file_missing'] as const;
export const TranscriptionCloseReasonCode = z.enum(TRANSCRIPTION_CLOSE_REASON_CODES);
export type TranscriptionCloseReasonCode = z.output<typeof TranscriptionCloseReasonCode>;

/** The days a statement covers, both included. */
export const StatementDays = z.object({ from: Day, to: Day }).strict();
export type StatementDays = z.output<typeof StatementDays>;

// ── Opening the file ──────────────────────────────────────────────────────────

export const OpenStatementResponse = z
  .object({
    /** Downloads the file, and works for five minutes: it never opens in the browser. */
    url: z.string(),
    /** Ours, ⛔ the uploader's: `statement-<drive code>.pdf`. */
    file_name: z.string(),
    expires_at: z.string().datetime(),
    /** The drive's first and last day; `null` for one that is not known. */
    days: z.object({ from: Day.nullable(), to: Day.nullable() }).strict(),
    locked: z.boolean(),
    /** The ONE kept password that opens this file. `null`: it is not locked, or no password we have opens it, or one could not be had just now. */
    password: z.string().nullable(),
    /** A locked file, and the key service did not give a password that may be the one: try again, ⛔ "we have none" (`2026-12-28-695`). */
    password_unavailable: z.boolean(),
  })
  .strict();
export type OpenStatementResponse = z.output<typeof OpenStatementResponse>;

// ── Adding a list ─────────────────────────────────────────────────────────────

export const StatementListLine = z
  .object({
    date: Day,
    amount_paise: z.number().int().positive().max(STATEMENT_LIST_MAX_PAISE),
    /** As the bank prints it; `null`: it prints none. The server decides whether it is a payment number. */
    payment_number: z.string().min(1).max(32).nullable(),
  })
  .strict();
export type StatementListLine = z.output<typeof StatementListLine>;

export const SendStatementListRequest = z
  .object({
    /** Made by the client: the same list sent again after a lost answer is told by it. */
    transcription_id: z.string().uuid(),
    lines: z.array(StatementListLine).max(STATEMENT_LIST_MAX_LINES),
    /** `null`: the days the file itself shows, by its printed period or its first and last line (Story 7.18). */
    covers: StatementDays.nullable(),
    /** The person says that the file holds no deposit in the drive's days. With no lines, and only then. */
    no_deposits: z.boolean(),
    /** Send it on to a second person in spite of the system's doubts. */
    second_person: z.boolean(),
    /** Asked about a file that stops before the last day (`stops_early`): the statement prints no later day. */
    confirmed_stops_early: z.boolean().optional(),
  })
  .strict();
export type SendStatementListRequest = z.output<typeof SendStatementListRequest>;

const Doubt = z.object({ code: ListDoubt, /** Its place among the lines sent, from 0; `null` for `number_left_out` and `number_other_side`. */ line: z.number().int().nonnegative().nullable(), date: Day }).strict();

/** A 200 whatever the check says, as the upload's answer is. Only `accepted` and `waiting` saved anything. */
export const SendStatementListResponse = z.discriminatedUnion('outcome', [
  z.object({ outcome: z.literal('accepted'), transcription_id: z.string().uuid(), line_count: z.number().int().nonnegative() }).strict(),
  z.object({ outcome: z.literal('waiting'), transcription_id: z.string().uuid(), line_count: z.number().int().nonnegative(), waits_for: TranscriptionWait }).strict(),
  z
    .object({
      outcome: z.literal('disagrees'),
      /** In the bank's file and not in the list. */
      missing: z.array(z.object({ date: Day, amount_paise: z.number().int().positive() }).strict()),
      /** In the list and not in the bank's file: their places among the lines sent, from 0. */
      added: z.array(z.number().int().nonnegative()),
    })
    .strict(),
  z.object({ outcome: z.literal('doubts'), doubts: z.array(Doubt) }).strict(),
  /**
   * Nothing saved. The file, added after the close, ends before the last day to pay: enter the days it prints, or send it again as it is (`2026-12-28-694`).
   * `last_line`: the last day the file covers. `printed`: the bank prints that; else it is the date of its last line (Story 7.18, AC7).
   */
  z.object({ outcome: z.literal('stops_early'), last_line: Day, last_day: Day, printed: z.boolean() }).strict(),
  /** Nothing saved: the check ran out of time, so nothing is known about the list. Send it again later, or on to a second person (Story 7.27). */
  z.object({ outcome: z.literal('not_finished') }).strict(),
]);
export type SendStatementListResponse = z.output<typeof SendStatementListResponse>;

// ── The second person ─────────────────────────────────────────────────────────

/** ⛔ The last three are ABSENT, not false, for whoever may not check this version. */
export const TranscriptionLine = StatementListLine.extend({
  doubts: z.array(ListDoubt).optional(),
  /** A member of this cycle entered that number. */
  matches_a_member: z.boolean().optional(),
  /** … and the amount is not the drive's. */
  amount_differs: z.boolean().optional(),
}).strict();
export type TranscriptionLine = z.output<typeof TranscriptionLine>;

/** The count of the person who checks a file that proves nothing, or whose check did not finish: made in the bank's file, BEFORE the lines are shown. */
export const TranscriptionQuery = z.object({ deposits_counted: z.coerce.number().int().nonnegative().max(1_000_000).optional() }).strict();
export type TranscriptionQuery = z.output<typeof TranscriptionQuery>;

export const TranscriptionResponse = z
  .object({
    transcription_id: z.string().uuid(),
    state: z.enum(['submitted', 'sent_back']),
    waits_for: TranscriptionWait,
    sent_at: z.string().datetime(),
    sent_by: z.string(),
    covers: StatementDays,
    /** Staff entered these days: the file's own lines do not show them. */
    covers_entered: z.boolean(),
    /** The drive's days: what the count is about. */
    days: z.object({ from: Day.nullable(), to: Day.nullable() }).strict(),
    /** Whether THIS person may accept or send back this version: they hold the key, and never sent a version for this file. */
    may_check: z.boolean(),
    /** `needed`: they must count first; `differs`: their count is not the list's. ⛔ The right count is not said. */
    count: z.enum(['not_needed', 'needed', 'differs', 'agrees']),
    /** `null` while the count is `needed` or `differs`. */
    lines: z.array(TranscriptionLine).nullable(),
    /** For `submitted`, days beside which a payment number may be missing. Absent for whoever may not check. */
    left_out_near: z.array(Day).optional(),
    /** The numbers may all stand on the wrong payments: about the whole list, so it is on no line. Absent for whoever may not check (Story 7.28). */
    numbers_other_side: z.boolean().optional(),
    send_back_reason: TranscriptionSendBackReason.nullable(),
  })
  .strict();
export type TranscriptionResponse = z.output<typeof TranscriptionResponse>;

/** `deposits_counted`: with a version that waits because the file proves nothing, or because its check did not finish. */
export const AcceptTranscriptionRequest = z.object({ deposits_counted: z.number().int().nonnegative().max(1_000_000).optional() }).strict();
export type AcceptTranscriptionRequest = z.output<typeof AcceptTranscriptionRequest>;
export const SendBackTranscriptionRequest = z.object({ reason: TranscriptionSendBackReason }).strict();
export type SendBackTranscriptionRequest = z.output<typeof SendBackTranscriptionRequest>;

export const TranscriptionDecisionResponse = z
  .object({ transcription_id: z.string().uuid(), state: z.enum(['accepted', 'sent_back']), actor_display: z.string() })
  .strict();
export type TranscriptionDecisionResponse = z.output<typeof TranscriptionDecisionResponse>;

// ── Closing the request ───────────────────────────────────────────────────────

/** `read_statement_event_id`: which other statement of the drive it was. With `read_in_another_statement`, and only with it. */
export const CloseTranscriptionRequest = z
  .object({ reason_code: TranscriptionCloseReasonCode, read_statement_event_id: z.string().uuid().optional() })
  .strict()
  .refine((b) => (b.reason_code === 'read_in_another_statement') === (b.read_statement_event_id !== undefined), {
    message: 'Name the other statement with "read in another statement", and only then',
    path: ['read_statement_event_id'],
  });
export type CloseTranscriptionRequest = z.output<typeof CloseTranscriptionRequest>;
export const CloseTranscriptionResponse = z
  .object({ statement_event_id: z.string().uuid(), reason_code: TranscriptionCloseReasonCode, closed_at: z.string().datetime(), actor_display: z.string() })
  .strict();
export type CloseTranscriptionResponse = z.output<typeof CloseTranscriptionResponse>;
