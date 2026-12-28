// Story 13.9 (AC5) — what became of the one text, in four words. ONE pure function, read by the worker's list AND by Stop, so the list can
// never say "not sent" about a text Stop treats as sent.
//
//   waiting   `due`, `attempting`
//   not_sent  refused by the gateway or never handed to it (`rejected_*`, an `error` that is not outcome-unknown, `skipped_draft_gone`)
//   unsure    the outcome is unknown; or it was accepted and reported undelivered; or accepted with no report for 48 hours
//   sent      any other `accepted`
//
// ⭐ "CERTAINLY NOT SENT" (QE6) is `due` or `not_sent` ONLY. `attempting`, `accepted` and `unsure` may have reached the person, so stopping such
// a draft keeps the bare row: the person was, or may have been, told that they can refuse it.

import type pg from 'pg';

import type { PariwarId } from '../ids/index.js';
import type { RegistrationDraftSmsOutcome } from '../schema/registration_draft_sms_sends.js';
import type { SmsDeliveryState } from '../schema/sms_send_deliveries.js';
import { SMS_SILENCE_WINDOW } from '../sms-delivery/reports.js';

export const REGISTRATION_DRAFT_TEXT_STATES = ['waiting', 'sent', 'not_sent', 'unsure'] as const;
export type RegistrationDraftTextState = (typeof REGISTRATION_DRAFT_TEXT_STATES)[number];

/** Every unknown outcome is written under this prefix (the 13.1b rule). */
export const REGISTRATION_DRAFT_SMS_OUTCOME_UNKNOWN_PREFIX = 'exhausted:outcome_unknown';

export interface RegistrationDraftTextFacts {
  readonly outcome: RegistrationDraftSmsOutcome;
  readonly detail: string | null;
  /** The delivery report's state; read for `accepted` alone. */
  readonly report: SmsDeliveryState | null;
  readonly updatedAt: Date;
}

const accepted = (f: RegistrationDraftTextFacts, now: Date): RegistrationDraftTextState => {
  if (f.report === 'delivered') return 'sent';
  if (f.report === 'undelivered') return 'unsure';
  return now.getTime() - f.updatedAt.getTime() >= SMS_SILENCE_WINDOW.olderThanHours * 3_600_000 ? 'unsure' : 'sent';
};

const STATE_OF = {
  due: () => 'waiting',
  attempting: () => 'waiting',
  accepted,
  rejected_invalid_number: () => 'not_sent',
  rejected_unreachable: () => 'not_sent',
  skipped_draft_gone: () => 'not_sent',
  error: (f) => (f.detail?.startsWith(REGISTRATION_DRAFT_SMS_OUTCOME_UNKNOWN_PREFIX) ? 'unsure' : 'not_sent'),
} satisfies Record<RegistrationDraftSmsOutcome, (f: RegistrationDraftTextFacts, now: Date) => RegistrationDraftTextState>;

/** `null` facts (no outbox row: an invariant breach, it is written with the draft) read as `unsure`, the safe side. */
export function registrationDraftTextState(facts: RegistrationDraftTextFacts | null, now: Date): RegistrationDraftTextState {
  return facts === null ? 'unsure' : STATE_OF[facts.outcome](facts, now);
}

/** QE6 — may this draft be deleted outright when the worker stops it? */
export function textCertainlyNotSent(facts: RegistrationDraftTextFacts | null, now: Date): boolean {
  return facts !== null && (facts.outcome === 'due' || registrationDraftTextState(facts, now) === 'not_sent');
}

/** The columns of `RegistrationDraftTextFacts`, from `registration_draft_sms_sends s` LEFT JOINed to its delivery report `r`. */
export const TEXT_FACTS_COLUMNS = `s.outcome AS text_outcome, s.detail AS text_detail, r.delivery_state AS text_report, s.updated_at AS text_updated_at`;
export const TEXT_REPORT_JOIN = `LEFT JOIN sms_send_deliveries r ON r.send_kind = 'rd' AND r.send_row_id = s.send_id AND r.pariwar_id = s.pariwar_id`;

export interface TextFactsRaw {
  text_outcome: RegistrationDraftSmsOutcome | null;
  text_detail: string | null;
  text_report: SmsDeliveryState | null;
  text_updated_at: Date | null;
}

export function textFactsOf(r: TextFactsRaw): RegistrationDraftTextFacts | null {
  if (r.text_outcome === null || r.text_updated_at === null) return null;
  return { outcome: r.text_outcome, detail: r.text_detail, report: r.text_report, updatedAt: r.text_updated_at };
}

/** One draft's text, and the database's clock to read it by. ⛔ A lock: the sweep holds the outbox row before the draft (TR8). */
export async function readDraftTextFacts(
  client: pg.PoolClient,
  pariwarId: PariwarId,
  draftId: string,
): Promise<{ readonly facts: RegistrationDraftTextFacts | null; readonly now: Date }> {
  const { rows } = await client.query<TextFactsRaw & { now: Date }>(
    `SELECT t.now, ${TEXT_FACTS_COLUMNS}
       FROM (SELECT clock_timestamp() AS now) t
       LEFT JOIN registration_draft_sms_sends s ON s.pariwar_id = $1 AND s.draft_id = $2
       ${TEXT_REPORT_JOIN}`,
    [pariwarId, draftId],
  );
  const row = rows[0]!;
  return { facts: textFactsOf(row), now: row.now };
}
