// Story 3.14 code review R2-P1 — how the lock-in expiry tick classifies a candidate's failure. DB-free.
//
// Drizzle wraps EVERY statement's pg error in a `DrizzleQueryError` whose `.cause` is the pg error (`drizzle-orm` 0.45
// `pg-core/session.js`); the SQLSTATE `.code` is on the CAUSE. Only a raw `client.query` rejection (the intake advisory-key
// wait) carries its `.code` directly. The first build read `err.code` alone: a 55P03 from any Drizzle statement was counted
// as `failed`, and the `failed` alarm interpolated `Failed query: <SQL> params: …`. The live AC8 leg holds the advisory key
// (a RAW statement), so it could never have shown it — this test builds the wrapper with the REAL class.

import { DrizzleQueryError } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { isLockInExpiryLockTimeout, lockInExpiryFailureMessage } from '../../src/member/lock-in-expiry.js';

const pgError = (code: string, message: string) => Object.assign(new Error(message), { code });

describe('isLockInExpiryLockTimeout — a lock timeout, however it reached the tick', () => {
  it('a raw pg error (the advisory-key wait) is a lock timeout', () => {
    expect(isLockInExpiryLockTimeout(pgError('55P03', 'canceling statement due to lock timeout'))).toBe(true);
  });

  it('a Drizzle-wrapped pg error (code on .cause) is a lock timeout', () => {
    const wrapped = new DrizzleQueryError('select 1 from members where member_id = $1', ['m-1'], pgError('55P03', 'canceling statement due to lock timeout'));
    expect((wrapped as { code?: unknown }).code).toBeUndefined(); // the premise: Drizzle's wrapper has NO code of its own
    expect(isLockInExpiryLockTimeout(wrapped)).toBe(true);
  });

  it('any other SQLSTATE, a plain Error and a non-error are NOT a lock timeout', () => {
    expect(isLockInExpiryLockTimeout(new DrizzleQueryError('q', [], pgError('57014', 'canceling statement due to statement timeout')))).toBe(false);
    expect(isLockInExpiryLockTimeout(pgError('23505', 'duplicate key'))).toBe(false);
    expect(isLockInExpiryLockTimeout(new Error('boom'))).toBe(false);
    expect(isLockInExpiryLockTimeout(null)).toBe(false);
    expect(isLockInExpiryLockTimeout('55P03')).toBe(false);
  });
});

describe('lockInExpiryFailureMessage — what a `failed` outcome carries into the alarm', () => {
  it('a Drizzle-wrapped error gives the pg message — ⛔ the statement and its bind values', () => {
    const wrapped = new DrizzleQueryError('insert into events_log (stream_id, payload) values ($1, $2)', ['m-1', '{"kyc_verified":false}'], pgError('57014', 'canceling statement due to statement timeout'));
    expect(wrapped.message).toContain('insert into events_log'); // the premise: the wrapper's own message DOES carry the SQL
    const msg = lockInExpiryFailureMessage(wrapped);
    expect(msg).toBe('canceling statement due to statement timeout');
    expect(msg).not.toContain('events_log');
    expect(msg).not.toContain('kyc_verified');
  });

  it('a plain Error gives its message; a non-error gives its string', () => {
    expect(lockInExpiryFailureMessage(new Error('replayed state active does not match kyc_verified=false'))).toBe(
      'replayed state active does not match kyc_verified=false',
    );
    expect(lockInExpiryFailureMessage('weird')).toBe('weird');
  });
});
