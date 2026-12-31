// What do a drive's statements prove? — Story 7.18 (AC3, AC4, AC8; `2026-12-31-745` DL1, DL3, DL10). The table of cases. DB-free; which lines are "the same
// payment" is a query, tested in `tests/integration/reconciliation/account-coverage.spec.ts`.

import { describe, expect, it } from 'vitest';

import { accountCoverage, foldStatementFacts, isTranscriptionRequestOpen, missingStatementOf, openPayments, type ClosedDrive, type PaymentState, type StatementEvent } from '../../src/reconciliation/settlement-read.js';

const P = 'P';
/** Days 1 to 15 are 1 to 15 July; the close is an instant ON Day 15, at 14:00 in India. */
const day = (n: number): string => `2026-07-${String(n).padStart(2, '0')}`;
const closedAt = new Date('2026-07-15T08:30:00Z');
const onDay = (n: number, hour = 6): Date => new Date(`${day(n)}T${String(hour).padStart(2, '0')}:00:00Z`);
const LATE = onDay(17);
const ACCOUNTS = [{ accountRank: 1, bankName: 'Axis Bank' }, { accountRank: 2, bankName: 'Axis Bank' }];

let v = 0;
interface File {
  readonly id: string;
  readonly account?: 1 | 2 | null;
  readonly bank?: string;
  /** The days it covers, both ends included. */
  readonly days?: readonly [number, number] | null;
  readonly at?: Date;
  readonly printed?: boolean;
  /** What became of it, after the upload. */
  readonly then?: readonly ('read' | 'empty' | 'withdrawn' | 'set-aside')[];
  readonly byHand?: boolean;
}
const base = { streamId: P, statementEventId: null, parsed: null, empty: null, failedAt: null };
/** A file of account 1 for all the days, added after the close and read, unless it says otherwise. */
function file({ id, account = 1, bank = 'Axis Bank', days = [1, 16], at = LATE, printed = true, then = ['read'], byHand = false }: File): StatementEvent[] {
  const upload: StatementEvent = {
    ...base, eventType: 'reconciliation.statement-uploaded', eventId: id, eventVersion: (v += 1), occurredAt: at, parsed: byHand ? 'false' : 'true', bankCode: bank, objectKey: `key-${id}`,
    ...(account === null ? {} : { accountRank: String(account) }),
    ...(days === null || byHand ? {} : { coversFrom: day(days[0]), coversTo: day(days[1]), daysPrinted: String(printed) }),
  };
  return [
    upload,
    ...then.map((what): StatementEvent => ({
      ...base, eventId: `e${String((v += 1))}`, eventVersion: v, occurredAt: LATE, statementEventId: id,
      eventType: `reconciliation.statement-${what === 'empty' ? 'read' : what}`, ...(what === 'empty' ? { empty: 'true' } : {}),
    })),
  ];
}
const list = (id: string, days: readonly [number, number], printed?: boolean): StatementEvent => ({
  ...base, eventType: 'reconciliation.statement-transcribed', eventId: `e${String((v += 1))}`, eventVersion: v, occurredAt: LATE, statementEventId: id, coversFrom: day(days[0]), coversTo: day(days[1]), lineCount: '1',
  ...(printed === undefined ? {} : { daysPrinted: String(printed) }),
});
const cover = (files: readonly (readonly StatementEvent[])[], over: Partial<ClosedDrive> = {}) =>
  accountCoverage(
    { poolId: P, closedAt, days: { startInclusive: day(1), endInclusive: day(15) }, accounts: ACCOUNTS, samePayments: false, everyoneConfirmed: false, ...over },
    foldStatementFacts(files.flat()),
  );
/** Account 2 is covered in all of these, so that account 1's state is what the case is about. */
const SECOND = (): StatementEvent[] => file({ id: 'second', account: 2 });
const first = (files: readonly (readonly StatementEvent[])[], over: Partial<ClosedDrive> = {}) => cover([...files, SECOND()], over).accounts[0]!;

describe('one account: is every day of the drive shown (AC3)?', () => {
  it.each<[string, () => StatementEvent[][], string, object]>([
    ['one file for all days', () => [file({ id: 'a' })], 'covered', {}],
    ['… exactly the drive’s days', () => [file({ id: 'a', days: [1, 15] })], 'covered', {}],
    ['two files that meet', () => [file({ id: 'a', days: [1, 8], at: onDay(10) }), file({ id: 'b', days: [9, 15] })], 'covered', {}],
    ['two that leave one day', () => [file({ id: 'a', days: [1, 8], at: onDay(10) }), file({ id: 'b', days: [10, 15] })], 'days_missing', { gap: { from: day(9), to: day(9) } }],
    ['⭐ two where the first was added on the day it ends: it does not show that evening', () => [file({ id: 'a', days: [1, 8], at: onDay(8) }), file({ id: 'b', days: [9, 15] })], 'days_missing', { gap: { from: day(8), to: day(8) } }],
    ['… added after midnight in India, a day later there though not in UTC', () => [file({ id: 'a', days: [1, 8], at: new Date('2026-07-08T18:30:00Z') }), file({ id: 'b', days: [9, 15] })], 'covered', {}],
    ['⭐ added on Day 15 itself, right after the close: Day 15 counts', () => [file({ id: 'a', days: [1, 15], at: closedAt })], 'covered', {}],
    ['it stops early', () => [file({ id: 'a', days: [1, 10] })], 'stops_early', { stopsOn: day(10) }],
    ['two that stop early: the later of the two', () => [file({ id: 'a', days: [1, 10] }), file({ id: 'b', days: [2, 12] })], 'stops_early', { stopsOn: day(12) }],
    ['it starts late', () => [file({ id: 'a', days: [12, 16] })], 'days_missing', { gap: { from: day(1), to: day(11) } }],
    ['the FIRST gap of two', () => [file({ id: 'a', days: [3, 5], at: onDay(7) }), file({ id: 'b', days: [9, 16] })], 'days_missing', { gap: { from: day(1), to: day(2) } }],
    ['none of the drive’s days', () => [file({ id: 'a', days: [16, 17] })], 'wrong_days', {}],
    ['nobody knows its days', () => [file({ id: 'a', days: null })], 'wrong_days', {}],
    ['⛔ the right days, but added before the close', () => [file({ id: 'a', days: [1, 15], at: new Date(closedAt.getTime() - 1) })], 'after_close', {}],
    ['none at all', () => [], 'after_close', {}],
    ['⛔ only the other account’s', () => [file({ id: 'a', account: 2 })], 'after_close', {}],
    ['read as empty, whatever period it prints', () => [file({ id: 'a', then: ['empty'] })], 'after_close', {}],
    ['withdrawn', () => [file({ id: 'a', then: ['read', 'withdrawn'] })], 'after_close', {}],
    ['set aside', () => [file({ id: 'a', then: ['set-aside'] })], 'after_close', {}],
    ['⛔ a withdrawn file fills no gap', () => [file({ id: 'a', days: [1, 8], at: onDay(10), then: ['read', 'withdrawn'] }), file({ id: 'b', days: [9, 15] })], 'days_missing', { gap: { from: day(1), to: day(8) } }],
    ['⛔ a set-aside one neither', () => [file({ id: 'a', days: [1, 8], at: onDay(10), then: ['read', 'set-aside'] }), file({ id: 'b', days: [9, 15] })], 'days_missing', { gap: { from: day(1), to: day(8) } }],
    ['⛔ nor one not read yet: it may, so it is waited for', () => [file({ id: 'a', days: [1, 8], at: onDay(10), then: [] }), file({ id: 'b', days: [9, 15] })], 'unread', {}],
    ['one waiting to be read', () => [file({ id: 'a', then: [] })], 'unread', {}],
    ['one waiting for staff', () => [file({ id: 'a', byHand: true, then: [] })], 'by_hand', {}],
    ['read from a list: the list’s days', () => [[...file({ id: 'a', byHand: true }), list('a', [1, 15])]], 'covered', {}],
    ['… that stops early', () => [[...file({ id: 'a', byHand: true }), list('a', [1, 14])]], 'stops_early', { stopsOn: day(14) }],
  ])('%s', (_name, files, state, more) => {
    const events = files();
    expect(first(events)).toMatchObject({ accountRank: 1, state, ...more });
    // Whatever keeps one account back keeps every member off the list, and the drive from settling while somebody is not confirmed.
    const all = cover([...events, SECOND()]);
    expect([all.mayBeListed, all.hasWhatItNeeds, all.missing]).toEqual(state === 'covered' ? [true, true, null] : [false, false, state]);
  });

  it('an unknown first or last day of the drive is covered by nothing', () => {
    for (const days of [{ startInclusive: day(1) }, { endInclusive: day(15) }, {}]) {
      const got = cover([file({ id: 'a' }), SECOND()], { days });
      expect([got.mayBeListed, got.hasWhatItNeeds]).toEqual([false, false]);
      expect(got.accounts.map((a) => a.state)).toEqual(['wrong_days', 'wrong_days']);
    }
  });
});

describe('whose statement is it (AC2)?', () => {
  it('an event that names no account counts for the one account at its bank, if there is exactly one', () => {
    const two = [{ accountRank: 1, bankName: 'State Bank of India' }, { accountRank: 2, bankName: 'Axis Bank' }];
    const got = cover([file({ id: 'a', account: null, bank: 'axis  bank' }), file({ id: 'b', account: null, bank: 'sbi' })], { accounts: two });
    expect(got.accounts.map((a) => a.state)).toEqual(['covered', 'covered']);
    expect(cover([file({ id: 'a', account: null })]).accounts.map((a) => a.state)).toEqual(['after_close', 'after_close']); // two at that bank: nobody's
  });
  it('⛔ one that nobody owns and nobody has read still holds the drive', () => {
    const got = cover([file({ id: 'a' }), SECOND(), file({ id: 'x', account: null, then: [] })]);
    expect([got.accounts.map((a) => a.state), got.mayBeListed, got.missing]).toEqual([['covered', 'covered'], false, 'unread']);
  });
  it('a claim with no account counts as having one, without a name', () => {
    const got = cover([file({ id: 'a', account: null, bank: 'unknown' })], { accounts: [] });
    expect(got).toMatchObject({ mayBeListed: true, hasWhatItNeeds: true, bothNeeded: false, accounts: [{ accountRank: null, state: 'covered' }] });
  });
});

describe('⭐ two answers, never one flag (DL1 B)', () => {
  const one = () => [file({ id: 'a' })];
  it('everybody confirmed: one account’s statement is enough to settle, and ⛔ nobody may be listed on it', () => {
    expect(cover(one(), { everyoneConfirmed: true })).toMatchObject({ mayBeListed: false, hasWhatItNeeds: true, bothNeeded: false, missing: null });
    expect(cover([file({ id: 'b', account: 2 })], { everyoneConfirmed: true })).toMatchObject({ hasWhatItNeeds: true });
  });
  it('… though it starts late: it reaches the last day, as before the story', () => {
    expect(cover([file({ id: 'a', days: [12, 16] })], { everyoneConfirmed: true })).toMatchObject({ mayBeListed: false, hasWhatItNeeds: true });
  });
  it('somebody not confirmed: both are needed', () => {
    expect(cover(one())).toMatchObject({ mayBeListed: false, hasWhatItNeeds: false, bothNeeded: true, missing: 'after_close' });
  });
  it('everybody confirmed, but nothing from after the close reaches the last day, or something is unread', () => {
    const of = (files: StatementEvent[][]) => { const c = cover(files, { everyoneConfirmed: true }); return [c.hasWhatItNeeds, c.missing]; };
    expect(of([])).toEqual([false, 'after_close']);
    expect(of([file({ id: 'a', at: onDay(14) })])).toEqual([false, 'after_close']);
    expect(of([file({ id: 'a', days: [1, 14] })])).toEqual([false, 'stops_early']);
    expect(of([file({ id: 'a', days: [16, 17] })])).toEqual([false, 'wrong_days']);
    expect(of([file({ id: 'a' }), file({ id: 'b', account: 2, at: onDay(5), then: [] })])).toEqual([false, 'unread']);
    // One is enough, so the account that is furthest on says what is missing: ⛔ "needs a statement" beside one that is being read.
    expect(of([file({ id: 'b', account: 2, then: [] })])).toEqual([false, 'unread']);
  });
  it('who is confirmed: ⛔ rejected, reversed and one that lost its statement are not', () => {
    const states = (resolution: PaymentState['resolution']) => new Map([['P:m', { resolution } as PaymentState]]);
    const of = (resolution: PaymentState['resolution']) => { const o = openPayments([{ poolId: P, memberId: 'm' }], states(resolution)); return [o.unresolved.has(P), o.unconfirmed.has(P)]; };
    expect(of('confirmed')).toEqual([false, false]);
    expect(of('rejected')).toEqual([false, true]); // resolved, and yet both accounts are needed
    expect(of('reversed')).toEqual([true, true]);
    expect(of('statement_withdrawn')).toEqual([true, true]);
    expect(of('open')).toEqual([true, true]);
    expect(openPayments([{ poolId: P, memberId: 'x' }], states('confirmed')).unconfirmed).toEqual(new Set([P])); // no event at all
    expect(openPayments([], states('open'))).toEqual({ unresolved: new Set(), unconfirmed: new Set() }); // nobody entered a number
  });
});

describe('the same payment under both accounts (DL10)', () => {
  it('neither account is covered', () => {
    const got = cover([file({ id: 'a' }), SECOND()], { samePayments: true });
    expect([got.accounts.map((a) => a.state), got.mayBeListed, got.hasWhatItNeeds, got.missing]).toEqual([['same_payments', 'same_payments'], false, false, 'same_payments']);
  });
  it('⭐ it outranks the days that are missing: staff are told, and nobody is asked over a file that may be under the wrong account', () => {
    for (const short of [file({ id: 'a', days: [2, 16] }), file({ id: 'a', days: [1, 10] })]) {
      const got = cover([short, file({ id: 'b', account: 2, days: [1, 10] })], { samePayments: true });
      expect([got.accounts.map((a) => a.state), got.accounts.map((a) => a.askedFor), got.missing]).toEqual([['same_payments', 'same_payments'], [null, null], 'same_payments']);
    }
  });
  it('⭐ everybody confirmed and no statement from after the close reaches the last day: staff are told of the same payments too (`-758`)', () => {
    const short = () => [file({ id: 'a', days: [1, 10] }), file({ id: 'b', account: 2, days: [1, 10] })];
    const got = cover(short(), { samePayments: true, everyoneConfirmed: true });
    expect([got.accounts.map((a) => a.state), got.accounts.map((a) => a.askedFor), got.missing]).toEqual([['same_payments', 'same_payments'], [null, null], 'same_payments']);
    expect(cover([...short(), file({ id: 'c', account: 2, then: [] })], { samePayments: true, everyoneConfirmed: true }).missing).toBe('unread');
  });
  it('… but not one that waits to be read, and ⛔ not where everybody is confirmed and one statement reaches the last day', () => {
    expect(cover([file({ id: 'a', then: [] }), SECOND()], { samePayments: true }).accounts.map((a) => a.state)).toEqual(['unread', 'same_payments']);
    expect(first([file({ id: 'a', days: [1, 10] })], { samePayments: true, everyoneConfirmed: true }).state).toBe('stops_early');
  });
  it('⭐ nobody is asked for a statement: staff withdraw one first', () => {
    expect(cover([file({ id: 'a' }), SECOND()], { samePayments: true }).accounts.map((a) => a.askedFor)).toEqual([null, null]);
  });
});

describe('is the family asked (AC8), and are staff told to phone (W3)?', () => {
  const asked = (files: StatementEvent[][], over: Partial<ClosedDrive> = {}) => cover(files, over).accounts.map((a) => a.askedFor);
  it('for each account that is not covered, while somebody is not confirmed', () => {
    expect(asked([])).toEqual(['none', 'none']);
    expect(asked([file({ id: 'a' })])).toEqual([null, 'none']);
    expect(asked([file({ id: 'a' }), file({ id: 'b', account: 2, days: [1, 10] })])).toEqual([null, 'days']);
    expect(asked([file({ id: 'a' }), file({ id: 'b', account: 2, days: [1, 10], at: onDay(12) })])).toEqual([null, 'days']); // from before the close
    expect(asked([file({ id: 'a' }), file({ id: 'b', account: 2, then: ['read', 'withdrawn'] })])).toEqual([null, 'none']);
  });
  it('⛔ not when everybody is confirmed and one statement reaches the last day, and ⛔ not of a claim with one account or none', () => {
    expect(asked([file({ id: 'a' })], { everyoneConfirmed: true })).toEqual([null, null]);
    expect(asked([], { accounts: ACCOUNTS.slice(0, 1) })).toEqual([null]);
    expect(asked([], { accounts: [] })).toEqual([null]);
  });
  it('⛔ not while a statement from after the close, of EITHER account, waits for the system or for staff', () => {
    expect(asked([file({ id: 'a', then: [] })])).toEqual([null, null]);
    expect(asked([file({ id: 'a', byHand: true, then: [] })])).toEqual([null, null]);
    expect(asked([file({ id: 'x', account: null, then: [] })])).toEqual([null, null]); // nobody's
    expect(asked([file({ id: 'a', byHand: true, then: [], at: onDay(3) })])).toEqual(['none', 'none']); // one from before the close holds nobody up
  });
  it('⭐ everybody confirmed and no statement from after the close reaches the last day: ONE account is asked for (`2026-12-31-758`)', () => {
    const one = (...files: StatementEvent[][]) => asked(files, { everyoneConfirmed: true });
    expect(one()).toEqual(['none', null]); // none sent: the first account
    expect(one(file({ id: 'a', at: onDay(14) }))).toEqual(['none', null]); // one from before the close is none since it
    expect(one(file({ id: 'b', account: 2, days: [1, 10] }))).toEqual([null, 'days']); // the one that stops short
    expect(one(file({ id: 'a', days: [1, 10] }), file({ id: 'b', account: 2, days: [1, 12] }))).toEqual([null, 'days']); // of two, the further on
    expect(one(file({ id: 'a', days: [1, 12] }), file({ id: 'b', account: 2, days: [1, 10] }))).toEqual(['days', null]);
    expect(one(file({ id: 'b', account: 2, days: [16, 17] }))).toEqual([null, 'days']); // none of the drive's days
    expect(one(file({ id: 'a', days: [1, 10] }), file({ id: 'b', account: 2 }))).toEqual([null, null]); // the other reaches the end: either is enough
  });
  it('… ⛔ not over a waiting file, the same payments, or a day of the drive that nobody knows', () => {
    expect(asked([file({ id: 'a', then: [] })], { everyoneConfirmed: true })).toEqual([null, null]);
    expect(asked([file({ id: 'a', byHand: true, then: [] })], { everyoneConfirmed: true })).toEqual([null, null]);
    expect(asked([file({ id: 'a', days: [1, 10] })], { everyoneConfirmed: true, samePayments: true })).toEqual([null, null]);
    expect(asked([], { everyoneConfirmed: true, days: { startInclusive: day(1) } })).toEqual([null, null]);
  });
  it('⭐ a request to staff is answered only by a later statement of the same account, where both name one (`-745`, seventh dated line)', () => {
    const open = (asked: 1 | null, answers: 1 | 2 | null) => {
      const old = file({ id: 'old', account: asked, byHand: true, then: [] });
      return isTranscriptionRequestOpen({ poolId: P, version: old[0]!.eventVersion, objectKey: 'key-old' }, foldStatementFacts([...old, ...file({ id: 'new', account: answers })]));
    };
    expect([open(1, 2), open(1, 1), open(null, 2), open(1, null)]).toEqual([true, false, false, false]);
  });
  it('⭐ a file for staff that a later statement of the SAME account has answered holds nobody up', () => {
    const got = cover([file({ id: 'old', byHand: true, then: [] }), file({ id: 'new' })]);
    expect([got.accounts.map((a) => a.state), got.accounts.map((a) => a.askedFor)]).toEqual([['covered', 'after_close'], [null, 'none']]);
  });
  it('⛔ … one of the OTHER account does not answer it', () => {
    const got = cover([file({ id: 'old', byHand: true, then: [] }), file({ id: 'b', account: 2 })]);
    expect([got.accounts.map((a) => a.state), got.accounts.map((a) => a.askedFor)]).toEqual([['by_hand', 'covered'], [null, null]]);
  });
  it('from seven days before the drive', () => {
    expect(cover([])).toMatchObject({ askFrom: '2026-06-24' });
    expect(cover([], { days: { endInclusive: day(15) } }).askFrom).toBeNull();
  });
  it('whether the NEWEST statement that counts prints its days', () => {
    const newest = (...files: StatementEvent[][]) => cover(files).accounts[0]!.newestPrintsDays;
    expect(newest()).toBeNull();
    expect(newest(file({ id: 'a', printed: true, days: [1, 3] }), file({ id: 'b', printed: false, days: [1, 10] }))).toBe(false);
    expect(newest(file({ id: 'a', printed: false, days: [1, 3] }), file({ id: 'b', printed: true, days: [1, 10] }))).toBe(true);
    expect(newest(file({ id: 'a', printed: true }), file({ id: 'b', printed: false, then: ['read', 'withdrawn'] }))).toBe(true);
    expect(newest([...file({ id: 'a', byHand: true }), list('a', [1, 9])])).toBeNull(); // from a list: nobody recorded it
    expect(newest([...file({ id: 'a', byHand: true }), list('a', [1, 9], false)])).toBe(false); // … or the list says the file printed none
  });
});

it('`failed` comes before all of it, on an open drive too', () => {
  const failures = ['2026-07-16T06:00:00Z', '2026-07-17T06:00:00Z'].map((failedAt): StatementEvent => ({
    ...base, eventType: 'reconciliation.statement-read-failed', eventId: `e${String((v += 1))}`, eventVersion: v, occurredAt: LATE, statementEventId: 'a', failedAt,
  }));
  const facts = foldStatementFacts([...file({ id: 'a', then: [] }), ...failures]);
  const missing = (coverage: Parameters<typeof missingStatementOf>[0]['coverage']) => missingStatementOf({ poolId: P, facts, savedRows: new Set(), coverage });
  expect([missing(null), missing(cover([]))]).toEqual(['failed', 'failed']);
});
