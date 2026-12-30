// Story 7.12 (AC5) — "is this payment resolved?", the one answer the settle read, the review queue and the case detail share. DB-free.

import { describe, expect, it } from 'vitest';

import {
  foldPaymentStates,
  foldStatementFacts,
  hasStatementFailed,
  isPaymentResolved,
  isTranscriptionAnswered,
  isTranscriptionRequestOpen,
  missingStatementOf,
  paymentKey,
  poolsWithLateStatementRead,
  poolsWithUnreadStatement,
  statementStatus,
  statementsWithFailedDays,
  type PaymentEvent,
  type StatementEvent,
} from '../../src/reconciliation/settlement-read.js';

const CONFIRMED = 'contribution.confirmed';
const REJECTED = 'reconciliation.contribution-rejected';
const REVERSED = 'reconciliation.confirmation-reversed';

/** Build a stream from a compact script; ids are `c1`, `c2`… for confirmations, in order. */
function stream(...steps: ('confirm' | 'reject' | `reverse:${string}` | 'mismatch')[]): PaymentEvent[] {
  let confirms = 0;
  return steps.map((step, i) => ({
    eventType: step === 'confirm' ? CONFIRMED : step === 'reject' ? REJECTED : step === 'mismatch' ? 'contribution.reconciliation-mismatch' : REVERSED,
    eventId: step === 'confirm' ? `c${String((confirms += 1))}` : `e${String(i)}`,
    eventVersion: i + 1,
    occurredAt: new Date(Date.UTC(2026, 6, 1 + i)),
    poolId: 'P',
    memberId: 'M',
    reversedConfirmedEventId: step.startsWith('reverse:') ? step.slice(8) : null,
  }));
}
const stateOf = (events: PaymentEvent[], lost: Record<string, Date> = {}) => foldPaymentStates(events, new Map(Object.entries(lost).map(([id, at]) => [id, { at, unsearchable: false }]))).get(paymentKey('P', 'M'));

describe('foldPaymentStates', () => {
  const cases: [string, ReturnType<typeof stream>, string, boolean][] = [
    ['confirmed', stream('confirm'), 'confirmed', true],
    ['rejected', stream('reject'), 'rejected', true],
    ['a rejection after a mismatch', stream('mismatch', 'reject'), 'rejected', true],
    ['confirmed after a rejection', stream('reject', 'confirm'), 'confirmed', true],
    ['reversed', stream('confirm', 'reverse:c1'), 'reversed', false],
    ['⭐ rejected, then confirmed, then reversed — open again, the old rejection does not stand', stream('reject', 'confirm', 'reverse:c1'), 'reversed', false],
    ['reversed, then rejected', stream('confirm', 'reverse:c1', 'reject'), 'rejected', true],
    ['reversed, then confirmed again', stream('confirm', 'reverse:c1', 'confirm'), 'confirmed', true],
    ['two confirmations, one reversed', stream('confirm', 'confirm', 'reverse:c1'), 'confirmed', true],
    ['reversed, rejected, confirmed, reversed again', stream('confirm', 'reverse:c1', 'reject', 'confirm', 'reverse:c2'), 'reversed', false],
  ];
  for (const [name, events, resolution, resolved] of cases) {
    it(`${name} ⇒ ${resolution}`, () => {
      expect(stateOf(events)?.resolution).toBe(resolution);
      expect(isPaymentResolved(stateOf(events))).toBe(resolved);
      // The order the rows arrive in does not matter — the stream version does.
      expect(stateOf([...events].reverse())).toEqual(stateOf(events));
    });
  }

  it('nothing decided, or only a mismatch: absent, which is not resolved', () => {
    expect(stateOf(stream('mismatch'))).toBeUndefined();
    expect(isPaymentResolved(undefined)).toBe(false);
  });

  it('carries the LAST reversal’s instant', () => {
    expect(stateOf(stream('confirm', 'reverse:c1', 'confirm', 'reverse:c2'))?.lastReversedAt).toEqual(new Date(Date.UTC(2026, 6, 4)));
    expect(stateOf(stream('confirm'))?.lastReversedAt).toBeNull();
  });

  it('a reversal reaches only the payment whose confirmation it names', () => {
    const mine = stream('confirm');
    const theirs = stream('confirm', 'reverse:x').map((e) => ({ ...e, memberId: 'N', eventId: e.eventId === 'c1' ? 'x' : 'r', eventVersion: e.eventVersion + 10 }));
    const states = foldPaymentStates([...mine, ...theirs], new Map());
    expect(states.get(paymentKey('P', 'M'))?.resolution).toBe('confirmed');
    expect(states.get(paymentKey('P', 'N'))?.resolution).toBe('reversed');
  });
});

describe('Story 7.16 — a confirmation whose statement was withdrawn', () => {
  const [early, late] = [new Date('2026-08-01T00:00:00Z'), new Date('2026-08-02T00:00:00Z')];
  it('is not resolved, keeps its reversal target, and says since when', () => {
    const state = stateOf(stream('confirm'), { c1: early });
    expect(state).toMatchObject({ resolution: 'statement_withdrawn', liveConfirmedEventId: 'c1', statementWithdrawnAt: early });
    expect(isPaymentResolved(state)).toBe(false);
  });
  it('one live confirmation that still has a statement is enough; a reversed one does not matter', () => {
    expect(stateOf(stream('confirm', 'confirm'), { c1: early })).toMatchObject({ resolution: 'confirmed', statementWithdrawnAt: null });
    expect(stateOf(stream('confirm', 'confirm'), { c1: early, c2: late })).toMatchObject({ resolution: 'statement_withdrawn', statementWithdrawnAt: late });
    // Code review — one of the lost ones could not be searched for: then nothing may say "it is not there".
    const marked = new Map([['c1', { at: early, unsearchable: true }], ['c2', { at: late, unsearchable: false }]]);
    expect([...foldPaymentStates(stream('confirm', 'confirm'), marked).values()][0]).toMatchObject({ resolution: 'statement_withdrawn', paymentUnsearchable: true });
    expect(stateOf(stream('confirm', 'confirm'), { c1: early, c2: late })?.paymentUnsearchable).toBe(false);
    expect([...foldPaymentStates(stream('confirm', 'confirm'), new Map([['c1', { at: early, unsearchable: true }]])).values()][0]).toMatchObject({ resolution: 'confirmed', paymentUnsearchable: false });
    expect(stateOf(stream('confirm', 'reverse:c1'), { c1: early })).toMatchObject({ resolution: 'reversed', statementWithdrawnAt: null });
    expect(stateOf(stream('confirm', 'reverse:c1', 'reject'), { c1: early })?.resolution).toBe('rejected');
    expect(stateOf(stream('reject', 'confirm'), { c1: early })?.resolution).toBe('statement_withdrawn');
  });
});

const none = { withRows: new Set<string>(), empty: new Set<string>(), setAside: new Set<string>(), stopsBeforeClose: new Set<string>(), withdrawn: new Set<string>() };

describe('poolsWithLateStatementRead', () => {
  const closedAt = new Date('2026-07-30T18:00:00Z');
  const upload = (statementEventId: string, poolId: string, at: string, readable = true) => ({ statementEventId, poolId, uploadedAt: new Date(at), readable });
  it('counts a statement uploaded AT or after the close, and only if it was read', () => {
    const got = poolsWithLateStatementRead(
      [
        upload('before', 'P1', '2026-07-30T17:59:59.999Z'),
        upload('at', 'P2', '2026-07-30T18:00:00Z'),
        upload('after', 'P3', '2026-08-01T00:00:00Z'),
        upload('after-unread', 'P4', '2026-08-01T00:00:00Z'),
      ],
      { ...none, withRows: new Set(['before', 'at', 'after']) },
      closedAt,
    );
    expect([...got].sort()).toEqual(['P2', 'P3']);
  });

  it('⭐ Story 7.14 — a statement SET ASIDE never counts, even if a read event for it exists', () => {
    const got = poolsWithLateStatementRead(
      [upload('aside', 'P1', '2026-08-01T00:00:00Z'), upload('good', 'P2', '2026-08-01T00:00:00Z')],
      { ...none, withRows: new Set(['aside', 'good']), setAside: new Set(['aside']) },
      closedAt,
    );
    expect([...got]).toEqual(['P2']);
  });

  it('⭐ Story 7.16 — a WITHDRAWN one never counts, though it was read', () => {
    const got = poolsWithLateStatementRead(
      [upload('taken-back', 'P1', '2026-08-01T00:00:00Z'), upload('good', 'P2', '2026-08-01T00:00:00Z')],
      { ...none, withRows: new Set(['taken-back', 'good']), withdrawn: new Set(['taken-back']) },
      closedAt,
    );
    expect([...got]).toEqual(['P2']);
  });

  it('⭐ Story 7.17 — one read from a list that stops before the last day never counts', () => {
    const got = poolsWithLateStatementRead(
      [upload('short', 'P1', '2026-08-01T00:00:00Z'), upload('whole', 'P2', '2026-08-01T00:00:00Z')],
      { ...none, withRows: new Set(['short', 'whole']), stopsBeforeClose: new Set(['short']) },
      closedAt,
    );
    expect([...got]).toEqual(['P2']);
  });
});

describe('poolsWithUnreadStatement (code review round 2)', () => {
  const upload = (statementEventId: string, poolId: string, readable = true) => ({ statementEventId, poolId, uploadedAt: new Date(0), readable });
  it('holds a pool for any READABLE statement that is neither read, nor read as empty, nor set aside, nor withdrawn — whenever it was uploaded', () => {
    const got = poolsWithUnreadStatement(
      [upload('read', 'P1'), upload('empty', 'P2'), upload('waiting', 'P3'), upload('transcribe', 'P4', false), upload('aside', 'P5'), upload('withdrawn', 'P6')],
      { withRows: new Set(['read']), empty: new Set(['empty']), setAside: new Set(['aside']), stopsBeforeClose: new Set(), withdrawn: new Set(['withdrawn']) },
    );
    expect([...got]).toEqual(['P3']);
  });
});

// ── Story 7.14 ────────────────────────────────────────────────────────

describe('hasStatementFailed (DL3): failures on two different INDIAN days', () => {
  const at = (...iso: string[]) => iso.map((s) => new Date(s));
  it.each([
    ['none', at(), false],
    ['one', at('2026-12-26T06:00:00Z'), false],
    ['three in one Indian day', at('2026-12-25T18:30:00Z', '2026-12-26T06:00:00Z', '2026-12-26T18:29:59Z'), false],
    ['one UTC date, two Indian days', at('2026-12-26T18:29:59Z', '2026-12-26T18:30:00Z'), true],
    ['two days, a week apart', at('2026-12-19T06:00:00Z', '2026-12-26T06:00:00Z'), true],
  ])('%s', (_name, failures, failed) => {
    expect(hasStatementFailed(failures)).toBe(failed);
  });
});

describe('one statement’s story: foldStatementFacts, statementStatus, missingStatementOf', () => {
  const P = 'P';
  const closedAt = new Date('2026-07-30T18:00:00Z');
  const base = { eventVersion: 0, streamId: P, occurredAt: closedAt, statementEventId: null, parsed: null, empty: null, failedAt: null };
  let v = 0;
  const upload = (id: string, over: Partial<StatementEvent> = {}): StatementEvent => ({
    ...base, eventType: 'reconciliation.statement-uploaded', eventId: id, eventVersion: (v += 1), parsed: 'true', ...over,
  });
  const about = (type: 'read' | 'read-failed' | 'set-aside', id: string, over: Partial<StatementEvent> = {}): StatementEvent => ({
    ...base, eventType: `reconciliation.statement-${type}`, eventId: `e${String((v += 1))}`, eventVersion: v, statementEventId: id, ...over,
  });
  const failedTwice = (id: string) => [
    about('read-failed', id, { failedAt: '2026-08-02T06:00:00Z' }),
    about('read-failed', id, { failedAt: '2026-08-01T06:00:00Z' }),
  ];
  const statusIn = (events: StatementEvent[], id: string, saved: string[] = []) => {
    const facts = foldStatementFacts(events);
    return statementStatus(facts.uploads.find((u) => u.statementEventId === id)!, facts, new Set(saved));
  };

  it('the FIRST that holds wins, in the declared order', () => {
    expect(statusIn([upload('s')], 's')).toBe('waiting');
    expect(statusIn([upload('s'), failedTwice('s')[0]!], 's')).toBe('waiting');
    expect(statusIn([upload('s'), ...failedTwice('s')], 's')).toBe('failed');
    expect(statusIn([upload('s', { parsed: 'false' }), ...failedTwice('s')], 's')).toBe('needs_transcription');
    expect(statusIn([upload('s'), ...failedTwice('s'), about('read', 's', { empty: 'true' })], 's')).toBe('empty');
    expect(statusIn([upload('s'), about('read', 's', { empty: 'true' }), about('read', 's')], 's')).toBe('read');
    expect(statusIn([upload('s'), ...failedTwice('s'), about('set-aside', 's')], 's')).toBe('set_aside');
    expect(statusIn([upload('s'), about('read', 's'), about('set-aside', 's')], 's')).toBe('set_aside');
  });

  it('⭐ Story 7.16 — `withdrawn` comes before every other, and holds nothing', () => {
    const gone = (id: string) => ({ ...about('read', id), eventType: 'reconciliation.statement-withdrawn', reasonCode: 'other_drive', withdrawnAt: '2026-08-03T06:00:00.000Z' });
    for (const before of [[], failedTwice('s'), [about('read', 's')], [about('read', 's', { empty: 'true' })]]) expect(statusIn([upload('s'), ...before, gone('s')], 's')).toBe('withdrawn');
    expect(statusIn([upload('s', { parsed: 'false' }), gone('s')], 's')).toBe('withdrawn');
    const facts = foldStatementFacts([upload('s'), gone('s')]);
    expect(facts.withdrawals.get('s')).toEqual({ poolId: P, at: new Date('2026-08-03T06:00:00.000Z'), reasonCode: 'other_drive' });
    expect(statementsWithFailedDays(foldStatementFacts([upload('s'), ...failedTwice('s'), gone('s')]))).toEqual([]);
    expect(missing([upload('late'), about('read', 'late'), gone('late')])).toBe('after_close');
    expect(missing([upload('late'), ...failedTwice('late'), gone('late')])).toBe('after_close');
  });

  it('F7 — a file whose rows are SAVED is waiting, never failed, whatever failed later', () => {
    expect(statusIn([upload('s'), ...failedTwice('s')], 's', ['s'])).toBe('waiting');
  });

  it('keeps the failures oldest first, and asks for saved rows only where they matter', () => {
    const facts = foldStatementFacts([upload('a'), upload('b'), upload('c'), ...failedTwice('a'), failedTwice('b')[0]!, ...failedTwice('c'), about('set-aside', 'c')]);
    expect(facts.failures.get('a')?.map((d) => d.toISOString())).toEqual(['2026-08-01T06:00:00.000Z', '2026-08-02T06:00:00.000Z']);
    expect(statementsWithFailedDays(facts)).toEqual(['a']);
  });

  const missing = (events: StatementEvent[], opts: { closed?: boolean; saved?: string[] } = {}) =>
    missingStatementOf({ poolId: P, facts: foldStatementFacts(events), savedRows: new Set(opts.saved ?? []), closedAt: opts.closed === false ? null : closedAt });
  const early = { occurredAt: new Date('2026-07-20T00:00:00Z') };

  it('AC6 — what is missing', () => {
    expect(missing([])).toBe('after_close');
    expect(missing([upload('old', early), about('read', 'old')])).toBe('after_close');
    expect(missing([upload('old', early)])).toBe('after_close'); // a waiting file from BEFORE the close is not the late one
    expect(missing([upload('late')])).toBe('unread');
    expect(missing([upload('late'), about('read', 'late')])).toBeNull();
    expect(missing([upload('late'), about('read', 'late'), upload('old', early)])).toBe('unread');
    expect(missing([upload('late'), about('read', 'late', { empty: 'true' })])).toBe('after_close');
    expect(missing([upload('late')], { closed: false })).toBeNull();
  });

  it('AC6 — `failed` wins over both, on an open drive too; set aside, the drive says what it said before', () => {
    expect(missing([upload('bad'), ...failedTwice('bad')])).toBe('failed');
    expect(missing([upload('late'), about('read', 'late'), upload('bad', early), ...failedTwice('bad')])).toBe('failed');
    expect(missing([upload('bad'), ...failedTwice('bad')], { closed: false })).toBe('failed');
    expect(missing([upload('bad'), ...failedTwice('bad')], { saved: ['bad'] })).toBe('unread');
    expect(missing([upload('bad'), ...failedTwice('bad'), about('set-aside', 'bad')])).toBe('after_close');
    expect(missing([upload('late'), about('read', 'late'), upload('bad'), ...failedTwice('bad'), about('set-aside', 'bad')])).toBeNull();
    expect(missing([{ ...upload('bad'), streamId: 'OTHER' }, ...failedTwice('bad')])).toBe('after_close'); // another drive's file
  });

  it('a transcription request is answered by a LATER statement that was read, and not by one set aside', () => {
    const request = 5;
    const facts = (...events: StatementEvent[]) => foldStatementFacts(events);
    expect(isTranscriptionAnswered(P, request, facts(upload('s', { eventVersion: 4 }), about('read', 's')))).toBe(false);
    expect(isTranscriptionAnswered(P, request, facts(upload('s', { eventVersion: 6 })))).toBe(false);
    expect(isTranscriptionAnswered(P, request, facts(upload('s', { eventVersion: 6 }), about('read', 's')))).toBe(true);
    expect(isTranscriptionAnswered(P, request, facts(upload('s', { eventVersion: 6 }), about('read', 's'), about('set-aside', 's')))).toBe(false);
    expect(isTranscriptionAnswered('OTHER', request, facts(upload('s', { eventVersion: 6 }), about('read', 's')))).toBe(false);
    // The trustee's warning narrows WHICH statements may answer (same bank, `-667`).
    const both = facts(upload('s', { eventVersion: 6 }), about('read', 's'), upload('t', { eventVersion: 7 }), about('read', 't'));
    expect(isTranscriptionAnswered(P, request, both, (id) => id === 't')).toBe(true);
    expect(isTranscriptionAnswered(P, request, both, (id) => id === 'other-bank')).toBe(false);
  });

  // ── Story 7.17 ─────────────────────────────────────────────────────
  const byHand = (id: string, over: Partial<StatementEvent> = {}): StatementEvent => upload(id, { parsed: 'false', objectKey: `key-${id}`, ...over });
  const list = (id: string, over: Partial<StatementEvent> = {}): StatementEvent => ({
    ...about('read', id), eventType: 'reconciliation.statement-transcribed', coversFrom: '2026-07-16', coversTo: '2026-07-30', coversClose: 'true', lineCount: '2', ...over,
  });
  const closedBy = (id: string, reasonCode: string): StatementEvent => ({ ...about('read', id), eventType: 'reconciliation.transcription-closed', reasonCode });

  it('7.17 — a file with an accepted list waits for the matcher like any other, whatever the order of the events; then it is read, with no deposits too', () => {
    const events = [byHand('s'), list('s', { lineCount: '0' })];
    for (const order of [events, [...events].reverse()]) {
      expect(statusIn(order, 's')).toBe('waiting');
      expect(poolsWithUnreadStatement(foldStatementFacts(order).uploads, foldStatementFacts(order).read)).toEqual(new Set([P]));
      expect(missing(order)).toBe('unread');
    }
    expect(statusIn([...events, about('read', 's')], 's')).toBe('read');
    expect(missing([...events, about('read', 's')])).toBeNull();
  });

  it('7.17 — a file whose request was closed holds nothing and never counts; read in the end, it is read', () => {
    const events = [byHand('s'), closedBy('s', 'cannot_be_read')];
    expect(statusIn(events, 's')).toBe('closed_by_staff');
    expect(missing(events)).toBe('after_close');
    expect(statusIn([upload('s'), about('read', 's', { empty: 'true' }), closedBy('s', 'x')], 's')).toBe('empty'); // the declared order
  });

  it('7.17 — `by_hand` and `stops_early`, in their order', () => {
    const stops = [byHand('short'), list('short', { coversClose: 'false' }), about('read', 'short')];
    expect(missing([byHand('s')])).toBe('by_hand');
    expect(missing([byHand('s', early)])).toBe('after_close'); // from before the close
    expect(missing([byHand('s'), upload('late')])).toBe('unread');
    expect(missing(stops)).toBe('stops_early');
    expect(missing([...stops, byHand('s')])).toBe('by_hand');
    expect(missing([...stops, upload('late'), about('read', 'late')])).toBeNull();
    expect(missing([byHand('s'), upload('bad'), ...failedTwice('bad')])).toBe('failed');
    expect(missing([byHand('s')], { closed: false })).toBeNull();
    expect(missing([byHand('s', early), list('s', { coversClose: undefined as never }), about('read', 's')])).toBe('after_close');
  });

  it('7.17 -694 — only late lists that hold none of the drive’s days: its own word; beside one that stops early, that one’s', () => {
    const none = [byHand('n'), list('n', { coversDrive: 'false', coversClose: 'false', lineCount: '0' }), about('read', 'n')];
    const stops = [byHand('short'), list('short', { coversClose: 'false' }), about('read', 'short')];
    expect(missing(none)).toBe('wrong_days');
    expect(missing([...none, ...stops])).toBe('stops_early');
    expect(missing([...none, upload('late'), about('read', 'late')])).toBeNull();
  });

  it('7.17 — a later list with NO deposits answers no other file’s request; one with deposits does', () => {
    const later = (lineCount: string) => foldStatementFacts([byHand('old', { eventVersion: 1 }), byHand('new', { eventVersion: 6 }), list('new', { lineCount }), about('read', 'new')]);
    expect(isTranscriptionAnswered(P, 2, later('0'))).toBe(false);
    expect(isTranscriptionAnswered(P, 2, later('2'))).toBe(true);
    expect(isTranscriptionRequestOpen({ poolId: P, version: 2, objectKey: 'key-old' }, later('0'))).toBe(true);
  });

  it('7.17 — a request is open until its OWN file was dealt with, or a later one was read; one without a stored file keeps the old rule', () => {
    const request = { poolId: P, version: 50, objectKey: 'key-s' };
    const own = byHand('s', { eventVersion: 49 });
    const open = (events: StatementEvent[], q = request) => isTranscriptionRequestOpen(q, foldStatementFacts(events));
    expect(open([own])).toBe(true);
    expect(open([own, list('s')])).toBe(false); // from acceptance on, finished by the matcher or not
    expect(open([own, closedBy('s', 'not_a_statement')])).toBe(false);
    expect(open([own, byHand('t'), list('t')])).toBe(true); // another file's list
    expect(open([own, { ...list('s'), statementEventId: 'other' }])).toBe(true);
    expect(open([own, upload('u', { eventVersion: 51 }), about('read', 'u')])).toBe(false);
    expect(open([own, upload('u', { eventVersion: 48 }), about('read', 'u')])).toBe(true);
    const bare = { ...request, objectKey: null as never };
    expect(open([{ ...own, objectKey: null }, list('s')], bare)).toBe(true);
    expect(open([{ ...own, streamId: 'OTHER' }, list('s')])).toBe(true); // another drive's file under the same key
  });
});
