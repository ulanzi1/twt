// Story 13.6 (Task 3.3; AC1; QE2 A, QE14 A) — the pattern sweep, DB-free: the config parse (defaults, every bad value named, ⛔ echoed),
// the registration (a good config registers queue + worker + schedule; a BAD one registers NOTHING, unschedules, and raises ONE error alarm
// — every other job is untouched because nothing throws), and the tick's outcomes (the Row 26 refusal; a Pariwar's failed read is alarmed
// and the next Pariwar still runs; a lost open race is skipped, ⛔ failed; each opened row is audited as the system in its own Pariwar).
// A cron pg-boss rejects is the skip; a database / network fault — a SQLSTATE, an `E…` / `ERR_…` / `CERT_…` code (underscores included),
// a `cause` or `AggregateError` entry that carries one, pg's closed-client / ended-pool messages, `TimeoutError`, `timeout expired`,
// `handler execution exceeded ` — is RETHROWN (round 3), the message match anchored to the START.

import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  crossTenant: true,
  pariwars: [] as string[],
  candidates: {} as Record<string, unknown[] | Error>,
  open: vi.fn(),
  audited: [] as Array<{ pariwarId: unknown; actorId: unknown; actorRole: unknown; action: unknown; resourceLocator: unknown }>,
  scoped: [] as string[],
}));

vi.mock('@twt/domain', async (importActual) => {
  const actual = await importActual<typeof import('@twt/domain')>();
  return {
    ...actual,
    smsDelivery: { ...actual.smsDelivery, canReadAcrossPariwars: async () => state.crossTenant },
    fieldWorker: {
      ...actual.fieldWorker,
      findSignalPariwars: async () => state.pariwars,
      openSignal: (...args: unknown[]) => state.open(...args),
    },
    attributionCode: {
      ...actual.attributionCode,
      findSignalCandidates: async (_client: unknown, input: { pariwarId: string }) => {
        const c = state.candidates[input.pariwarId] ?? [];
        if (c instanceof Error) throw c;
        return c;
      },
    },
    withPariwarScope: async (_pool: unknown, p: string, fn: (db: unknown, client: unknown) => Promise<unknown>) => {
      state.scoped.push(p);
      return fn({}, {});
    },
    audit: {
      ...actual.audit,
      withCompensatingAudit: async (_pool: unknown, o: { auditIntent: (typeof state.audited)[number]; mutate: (x: { auditId: string }) => Promise<unknown> }) => {
        state.audited.push(o.auditIntent);
        return o.mutate({ auditId: '00000000-0000-4000-8000-000000000001' });
      },
    },
  };
});

const { fieldWorker } = await import('@twt/domain');
const {
  DEFAULT_FIELD_WORKER_SIGNAL_SWEEP_CRON,
  DEFAULT_FIELD_WORKER_SIGNAL_THRESHOLDS,
  FIELD_WORKER_SIGNAL_SWEEP_TZ,
  isInfrastructureFault,
  parseFieldWorkerSignalConfig,
  registerFieldWorkerSignalSweepCron,
  runFieldWorkerSignalSweepTick,
} = await import('../src/scheduler/field-worker-signal-sweep.js');
const { QUEUE_NAMES } = await import('@twt/queue');

const P1 = '11111111-1111-4111-8111-111111111111';
const P2 = '22222222-2222-4222-8222-222222222222';
const W = '33333333-3333-4333-8333-333333333333';
const cand = (kind: 'many_signups' | 'few_identity_checked') => ({
  fieldWorkerId: W,
  kind,
  windowFrom: new Date('2026-12-23T00:00:00Z'),
  windowTo: new Date('2026-12-24T00:00:00Z'),
  observed: 30,
  checked: kind === 'few_identity_checked' ? 2 : null,
});

beforeEach(() => {
  state.crossTenant = true;
  state.pariwars = [];
  state.candidates = {};
  state.open.mockReset();
  state.open.mockResolvedValue({ signalId: 'x', openedAt: new Date() });
  state.audited = [];
  state.scoped = [];
});

describe('parseFieldWorkerSignalConfig (QE2 A, QE14 A)', () => {
  it('no env ⇒ the defaults (20 in 24 h; ≥ 20 people 30–90 days ago, < 25 %) and the hourly cron', () => {
    expect(parseFieldWorkerSignalConfig({})).toEqual({ ok: true, cron: DEFAULT_FIELD_WORKER_SIGNAL_SWEEP_CRON, thresholds: DEFAULT_FIELD_WORKER_SIGNAL_THRESHOLDS });
    expect(DEFAULT_FIELD_WORKER_SIGNAL_THRESHOLDS).toEqual({
      manySignupsCount: 20,
      manySignupsWindowHours: 24,
      fewCheckedMin: 20,
      fewCheckedLookbackDays: 90,
      fewCheckedAgeDays: 30,
      fewCheckedPercent: 25,
    });
    expect(DEFAULT_FIELD_WORKER_SIGNAL_SWEEP_CRON).toBe('41 * * * *');
  });

  it('valid overrides are read (whitespace trimmed)', () => {
    const c = parseFieldWorkerSignalConfig({ FW_SIGNAL_MANY_SIGNUPS_COUNT: ' 50 ', FW_SIGNAL_FEW_CHECKED_PERCENT: '10', FIELD_WORKER_SIGNAL_SWEEP_CRON: '5 * * * *' });
    expect(c).toMatchObject({ ok: true, cron: '5 * * * *', thresholds: { manySignupsCount: 50, fewCheckedPercent: 10 } });
  });

  it.each([
    ['FW_SIGNAL_MANY_SIGNUPS_COUNT', '0'],
    ['FW_SIGNAL_MANY_SIGNUPS_COUNT', '-3'],
    ['FW_SIGNAL_MANY_SIGNUPS_COUNT', '2.5'],
    ['FW_SIGNAL_MANY_SIGNUPS_COUNT', 'twenty'],
    ['FW_SIGNAL_MANY_SIGNUPS_COUNT', ''],
    ['FW_SIGNAL_MANY_SIGNUPS_WINDOW_HOURS', '8761'], // hours: 1–8760
    ['FW_SIGNAL_MANY_SIGNUPS_WINDOW_HOURS', '0'],
    ['FW_SIGNAL_MANY_SIGNUPS_WINDOW_HOURS', '99999'],
    ['FW_SIGNAL_FEW_CHECKED_LOOKBACK_DAYS', '3651'], // days: 1–3650
    ['FW_SIGNAL_MANY_SIGNUPS_COUNT', '1000000'], // a count: the typo guard is six digits
    ['FW_SIGNAL_FEW_CHECKED_MIN', '1000000'],
    ['FW_SIGNAL_FEW_CHECKED_MIN', '1e3'],
    ['FW_SIGNAL_FEW_CHECKED_PERCENT', '0'],
    ['FW_SIGNAL_FEW_CHECKED_PERCENT', '100'],
    ['FW_SIGNAL_FEW_CHECKED_AGE_DAYS', '90'], // not shorter than the lookback
    ['FIELD_WORKER_SIGNAL_SWEEP_CRON', '41 * * *'],
    ['FIELD_WORKER_SIGNAL_SWEEP_CRON', '   '],
  ])('%s=%j ⇒ refused, the variable NAMED and the value ⛔ echoed', (name, value) => {
    const c = parseFieldWorkerSignalConfig({ [name]: value });
    expect(c.ok).toBe(false);
    const problems = (c as { problems: readonly string[] }).problems.join(' | ');
    expect(problems).toContain(name === 'FW_SIGNAL_FEW_CHECKED_AGE_DAYS' ? 'FW_SIGNAL_FEW_CHECKED_LOOKBACK_DAYS must be greater than FW_SIGNAL_FEW_CHECKED_AGE_DAYS' : name);
    if (value.length > 1) expect(problems).not.toContain(`"${value}"`);
  });
});

describe('parseFieldWorkerSignalConfig — the ceilings are per key (hours 8760; days 3650; counts: any whole number to 999999)', () => {
  it.each([
    ['FW_SIGNAL_MANY_SIGNUPS_WINDOW_HOURS', '8760', 'manySignupsWindowHours', 8760],
    ['FW_SIGNAL_MANY_SIGNUPS_WINDOW_HOURS', '1', 'manySignupsWindowHours', 1],
    ['FW_SIGNAL_FEW_CHECKED_LOOKBACK_DAYS', '3650', 'fewCheckedLookbackDays', 3650],
    ['FW_SIGNAL_FEW_CHECKED_AGE_DAYS', '3649', 'fewCheckedAgeDays', 3649],
    ['FW_SIGNAL_MANY_SIGNUPS_COUNT', '5000', 'manySignupsCount', 5000], // above the old 3650 ceiling
    ['FW_SIGNAL_FEW_CHECKED_MIN', '999999', 'fewCheckedMin', 999999],
    ['FW_SIGNAL_FEW_CHECKED_PERCENT', '99', 'fewCheckedPercent', 99],
  ])('%s=%s is accepted', (name, value, key, expected) => {
    // The age must stay under the lookback, so an age near the ceiling is read with the lookback AT the ceiling.
    const c = parseFieldWorkerSignalConfig({ ...(key === 'fewCheckedAgeDays' ? { FW_SIGNAL_FEW_CHECKED_LOOKBACK_DAYS: '3650' } : {}), [name]: value });
    expect(c.ok).toBe(true);
    expect(c.ok && c.thresholds[key as keyof typeof c.thresholds]).toBe(expected);
  });

  it.each([
    ['FW_SIGNAL_MANY_SIGNUPS_WINDOW_HOURS', '8761', 'from 1 to 8760'],
    ['FW_SIGNAL_FEW_CHECKED_LOOKBACK_DAYS', '3651', 'from 1 to 3650'],
    ['FW_SIGNAL_FEW_CHECKED_AGE_DAYS', '3651', 'from 1 to 3650'],
    ['FW_SIGNAL_MANY_SIGNUPS_COUNT', '1000000', 'from 1 to 999999'],
    ['FW_SIGNAL_FEW_CHECKED_PERCENT', '100', 'from 1 to 99'],
  ])('%s=%s names its real range (%s)', (name, value, range) => {
    const c = parseFieldWorkerSignalConfig({ [name]: value });
    expect(c.ok).toBe(false);
    expect((c as { problems: readonly string[] }).problems).toContain(`${name} must be a whole number ${range}`);
  });

  it('the cron is returned TRIMMED', () => {
    expect(parseFieldWorkerSignalConfig({ FIELD_WORKER_SIGNAL_SWEEP_CRON: ' 41 * * * * ' })).toMatchObject({ ok: true, cron: '41 * * * *' });
  });
});

describe('registerFieldWorkerSignalSweepCron (QE14 A)', () => {
  const fakeBoss = () => ({
    createQueue: vi.fn().mockResolvedValue(undefined),
    work: vi.fn().mockResolvedValue('w'),
    schedule: vi.fn().mockResolvedValue(undefined),
    unschedule: vi.fn().mockResolvedValue(undefined),
  });

  it('a good config registers the queue, ONE worker (localConcurrency 1) and the cron in IST; ⛔ unschedule', async () => {
    const boss = fakeBoss();
    const r = await registerFieldWorkerSignalSweepCron(boss as never, parseFieldWorkerSignalConfig({}), { pool: {} as never });
    expect(r).toEqual({ registered: true });
    expect(boss.createQueue).toHaveBeenCalledWith(QUEUE_NAMES.FIELD_WORKER_SIGNAL_SWEEP);
    expect(boss.work).toHaveBeenCalledWith(QUEUE_NAMES.FIELD_WORKER_SIGNAL_SWEEP, { localConcurrency: 1 }, expect.any(Function));
    expect(boss.schedule).toHaveBeenCalledWith(QUEUE_NAMES.FIELD_WORKER_SIGNAL_SWEEP, '41 * * * *', {}, { tz: FIELD_WORKER_SIGNAL_SWEEP_TZ });
    expect(boss.unschedule).not.toHaveBeenCalled();
    expect(QUEUE_NAMES.FIELD_WORKER_SIGNAL_SWEEP).toBe('field_worker.signal_sweep');
  });

  it('a BAD config: ⛔ queue, ⛔ worker, ⛔ schedule; the earlier schedule removed; ONE error alarm naming the variable; it does NOT throw', async () => {
    const boss = fakeBoss();
    const errors: string[] = [];
    const r = await registerFieldWorkerSignalSweepCron(boss as never, parseFieldWorkerSignalConfig({ FW_SIGNAL_FEW_CHECKED_PERCENT: '250' }), { pool: {} as never }, { onError: (m) => errors.push(m) });
    expect(r).toEqual({ registered: false });
    expect(boss.createQueue).not.toHaveBeenCalled();
    expect(boss.work).not.toHaveBeenCalled();
    expect(boss.schedule).not.toHaveBeenCalled();
    expect(boss.unschedule).toHaveBeenCalledWith(QUEUE_NAMES.FIELD_WORKER_SIGNAL_SWEEP);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('FW_SIGNAL_FEW_CHECKED_PERCENT');
    expect(errors[0]).toContain('NOT STARTED');
    expect(errors[0]).toContain('removed');
  });

  it('a BAD config whose unschedule FAILS still alarms once (saying so) and still does not throw', async () => {
    const boss = fakeBoss();
    boss.unschedule.mockRejectedValue(Object.assign(new Error('x'), { code: '42P01' }));
    const errors: string[] = [];
    await expect(
      registerFieldWorkerSignalSweepCron(boss as never, parseFieldWorkerSignalConfig({ FIELD_WORKER_SIGNAL_SWEEP_CRON: 'hourly' }), { pool: {} as never }, { onError: (m) => errors.push(m) }),
    ).resolves.toEqual({ registered: false });
    expect(errors).toEqual([expect.stringContaining('could not be removed (code:42P01)')]);
  });
});

describe('registerFieldWorkerSignalSweepCron — a cron pg-boss rejects (QE14 A: skip THIS cron only, ⛔ a throw out of main()); a database / network fault is rethrown', () => {
  // pg-boss's `schedule` parses the cron with `cron-parser` (`CronExpressionParser.parse(cron, { tz, strict: false })`) and throws — the
  // three values below are the ones that parser was run against by hand (`Constraint error, got value 61 expected range 0-59`, …).
  const REJECTED = new Set(['61 * * * *', '99 99 * * *', '* * * * 8']);
  const fakeBoss = () => ({
    createQueue: vi.fn().mockResolvedValue(undefined),
    work: vi.fn().mockResolvedValue('w'),
    schedule: vi.fn().mockImplementation(async (_name: string, cron: string) => {
      if (REJECTED.has(cron)) throw new Error(`Constraint error, got value ${cron} expected range 0-59`);
    }),
    unschedule: vi.fn().mockResolvedValue(undefined),
  });

  it.each([...REJECTED])('%j ⇒ ⛔ worker, the schedule removed, ONE alarm naming the variable (⛔ the value), registered:false, ⛔ a throw', async (cron) => {
    const boss = fakeBoss();
    const errors: string[] = [];
    const r = await registerFieldWorkerSignalSweepCron(boss as never, parseFieldWorkerSignalConfig({ FIELD_WORKER_SIGNAL_SWEEP_CRON: cron }), { pool: {} as never }, { onError: (m) => errors.push(m) });
    expect(r).toEqual({ registered: false });
    expect(boss.work).not.toHaveBeenCalled();
    expect(boss.unschedule).toHaveBeenCalledWith(QUEUE_NAMES.FIELD_WORKER_SIGNAL_SWEEP);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('FIELD_WORKER_SIGNAL_SWEEP_CRON');
    expect(errors[0]).toContain('NOT STARTED');
    expect(errors[0]).toContain('removed');
    expect(errors[0]).not.toContain(cron);
  });

  it('a valid `41 * * * *` is scheduled (and the worker registered)', async () => {
    const boss = fakeBoss();
    const errors: string[] = [];
    const r = await registerFieldWorkerSignalSweepCron(boss as never, parseFieldWorkerSignalConfig({ FIELD_WORKER_SIGNAL_SWEEP_CRON: '41 * * * *' }), { pool: {} as never }, { onError: (m) => errors.push(m) });
    expect(r).toEqual({ registered: true });
    expect(boss.schedule).toHaveBeenCalledWith(QUEUE_NAMES.FIELD_WORKER_SIGNAL_SWEEP, '41 * * * *', {}, { tz: FIELD_WORKER_SIGNAL_SWEEP_TZ });
    expect(boss.work).toHaveBeenCalledTimes(1);
    // The schedule goes BEFORE the worker — a rejected cron must leave no worker behind.
    expect(boss.schedule.mock.invocationCallOrder[0]!).toBeLessThan(boss.work.mock.invocationCallOrder[0]!);
    expect(boss.unschedule).not.toHaveBeenCalled();
    expect(errors).toEqual([]);
  });

  it("a PADDED cron is scheduled TRIMMED (the check used the trimmed value; the scheduler gets it too)", async () => {
    const boss = fakeBoss();
    const r = await registerFieldWorkerSignalSweepCron(boss as never, parseFieldWorkerSignalConfig({ FIELD_WORKER_SIGNAL_SWEEP_CRON: ' 41 * * * * ' }), { pool: {} as never });
    expect(r).toEqual({ registered: true });
    expect(boss.schedule).toHaveBeenCalledWith(QUEUE_NAMES.FIELD_WORKER_SIGNAL_SWEEP, '41 * * * *', {}, { tz: FIELD_WORKER_SIGNAL_SWEEP_TZ });
  });

  it('a CODE-LESS parser-shaped error is the skip even when `unschedule` fails too — ONE alarm that says so, names the variable, ⛔ echoes the cron, ⛔ a throw', async () => {
    const boss = fakeBoss();
    boss.unschedule.mockRejectedValue(Object.assign(new Error('x'), { code: '42P01' }));
    const errors: string[] = [];
    await expect(
      registerFieldWorkerSignalSweepCron(boss as never, parseFieldWorkerSignalConfig({ FIELD_WORKER_SIGNAL_SWEEP_CRON: '61 * * * *' }), { pool: {} as never }, { onError: (m) => errors.push(m) }),
    ).resolves.toEqual({ registered: false });
    expect(boss.work).not.toHaveBeenCalled();
    expect(boss.unschedule).toHaveBeenCalledWith(QUEUE_NAMES.FIELD_WORKER_SIGNAL_SWEEP);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('FIELD_WORKER_SIGNAL_SWEEP_CRON');
    expect(errors[0]).toContain('could not be removed (code:42P01)');
    expect(errors[0]).not.toContain('61 * * * *');
    expect(errors[0]).not.toContain('Constraint error');
  });

  it('a `schedule` that throws a SQLSTATE (`23503`) is a database fault, ⛔ a bad cron: RETHROWN, ⛔ unschedule, ⛔ the cron alarm, ⛔ worker', async () => {
    const boss = fakeBoss();
    const fault = Object.assign(new Error('schedule exploded'), { code: '23503' });
    boss.schedule.mockRejectedValue(fault);
    const errors: string[] = [];
    await expect(registerFieldWorkerSignalSweepCron(boss as never, parseFieldWorkerSignalConfig({}), { pool: {} as never }, { onError: (m) => errors.push(m) })).rejects.toBe(fault);
    expect(boss.unschedule).not.toHaveBeenCalled();
    expect(boss.work).not.toHaveBeenCalled();
    expect(errors).toEqual([]);
  });

  it.each(['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'EPIPE', '57P01'])('a `schedule` that throws %s is rethrown — ⛔ unschedule, ⛔ alarm', async (code) => {
    const boss = fakeBoss();
    const fault = Object.assign(new Error('network'), { code });
    boss.schedule.mockRejectedValue(fault);
    const errors: string[] = [];
    await expect(registerFieldWorkerSignalSweepCron(boss as never, parseFieldWorkerSignalConfig({}), { pool: {} as never }, { onError: (m) => errors.push(m) })).rejects.toBe(fault);
    expect(boss.unschedule).not.toHaveBeenCalled();
    expect(errors).toEqual([]);
  });

  it.each(['timeout exceeded when trying to connect', 'Connection terminated unexpectedly', 'Query read timeout'])('a code-less pg timeout / dropped connection (%j) is rethrown too — ⛔ unschedule, ⛔ alarm', async (message) => {
    const boss = fakeBoss();
    const fault = new Error(message);
    boss.schedule.mockRejectedValue(fault);
    const errors: string[] = [];
    await expect(registerFieldWorkerSignalSweepCron(boss as never, parseFieldWorkerSignalConfig({}), { pool: {} as never }, { onError: (m) => errors.push(m) })).rejects.toBe(fault);
    expect(boss.unschedule).not.toHaveBeenCalled();
    expect(errors).toEqual([]);
  });

  // The faults round 2's rule called a BAD CRON (round 3): each is rethrown, ⛔ unschedule, ⛔ the cron alarm, ⛔ worker.
  const rethrown = (name: string, make: () => Error): void => {
    it(`a \`schedule\` that throws ${name} is rethrown — nothing unscheduled, no cron alarm, ⛔ worker`, async () => {
      const boss = fakeBoss();
      const fault = make();
      boss.schedule.mockRejectedValue(fault);
      const errors: string[] = [];
      await expect(registerFieldWorkerSignalSweepCron(boss as never, parseFieldWorkerSignalConfig({}), { pool: {} as never }, { onError: (m) => errors.push(m) })).rejects.toBe(fault);
      expect(boss.unschedule).not.toHaveBeenCalled();
      expect(boss.work).not.toHaveBeenCalled();
      expect(errors).toEqual([]);
      expect(isInfrastructureFault(fault)).toBe(true);
    });
  };
  const coded = (code: string, message = 'x'): Error => Object.assign(new Error(message), { code });
  rethrown('an underscore code (EAI_AGAIN — a DNS blip)', () => coded('EAI_AGAIN'));
  rethrown('ERR_SOCKET_CLOSED', () => coded('ERR_SOCKET_CLOSED'));
  rethrown('a CERT_ code (CERT_HAS_EXPIRED)', () => coded('CERT_HAS_EXPIRED'));
  rethrown('UNABLE_TO_VERIFY_LEAF_SIGNATURE', () => coded('UNABLE_TO_VERIFY_LEAF_SIGNATURE'));
  rethrown('DEPTH_ZERO_SELF_SIGNED_CERT', () => coded('DEPTH_ZERO_SELF_SIGNED_CERT'));
  rethrown('a code-less wrapper whose `cause` carries the code', () => new Error('schedule failed', { cause: coded('ECONNREFUSED') }));
  rethrown('a wrapper whose `cause` is a fault MESSAGE', () => new Error('schedule failed', { cause: new Error('Connection terminated unexpectedly') }));
  rethrown('an AggregateError with ONE fault among parser-shaped entries', () =>
    new AggregateError([new Error('Constraint error, got value 61 expected range 0-59'), coded('ECONNREFUSED')], 'every address failed'),
  );
  rethrown('pg: Client has encountered a connection error and is not queryable', () => new Error('Client has encountered a connection error and is not queryable'));
  rethrown('pg: Client was closed and is not queryable', () => new Error('Client was closed and is not queryable'));
  rethrown('pg-pool: Cannot use a pool after calling end on the pool', () => new Error('Cannot use a pool after calling end on the pool'));
  rethrown("name 'TimeoutError' (no code, no message match)", () => Object.assign(new Error('queue timed out'), { name: 'TimeoutError' }));
  rethrown("message 'timeout expired' (pg-pool)", () => new Error('timeout expired'));
  rethrown("message 'handler execution exceeded 30000ms' (pg-boss)", () => new Error('handler execution exceeded 30000ms'));

  it('a cron value that CONTAINS a fault phrase is still a bad cron: the message match is anchored to the START (a parser message echoes the value)', async () => {
    const boss = fakeBoss();
    boss.schedule.mockRejectedValue(new Error('Invalid cron: timeout expired'));
    const errors: string[] = [];
    const r = await registerFieldWorkerSignalSweepCron(boss as never, parseFieldWorkerSignalConfig({}), { pool: {} as never }, { onError: (m) => errors.push(m) });
    expect(r).toEqual({ registered: false });
    expect(boss.unschedule).toHaveBeenCalledWith(QUEUE_NAMES.FIELD_WORKER_SIGNAL_SWEEP);
    expect(boss.work).not.toHaveBeenCalled();
    expect(errors).toEqual([expect.stringContaining('NOT STARTED')]);
  });

  it('`isInfrastructureFault`: the new codes, `cause` (one level), `errors[]`, the pg messages — and the controls that stay NOT a fault', () => {
    for (const code of ['EAI_AGAIN', 'ERR_SOCKET_CLOSED', 'ERR_TLS_CERT_ALTNAME_INVALID', 'CERT_HAS_EXPIRED', 'UNABLE_TO_GET_ISSUER_CERT', 'DEPTH_ZERO_SELF_SIGNED_CERT']) {
      expect(isInfrastructureFault(coded(code)), code).toBe(true);
    }
    for (const message of [
      'Client has encountered a connection error and is not queryable',
      'Client was closed and is not queryable',
      'Cannot use a pool after calling end on the pool',
      'timeout expired',
      'handler execution exceeded 5000ms',
    ]) {
      expect(isInfrastructureFault(new Error(message)), message).toBe(true);
    }
    expect(isInfrastructureFault(Object.assign(new Error('x'), { name: 'TimeoutError' }))).toBe(true);
    expect(isInfrastructureFault(new Error('wrapper', { cause: coded('EAI_AGAIN') }))).toBe(true);
    expect(isInfrastructureFault(new AggregateError([new Error('a'), coded('ETIMEDOUT')]))).toBe(true);
    // Controls: parser-shaped everywhere ⇒ not a fault; the cause is read ONE level only; a fault phrase after the start is not a fault.
    expect(isInfrastructureFault(new Error('wrapper', { cause: new Error('Constraint error, got value 61 expected range 0-59') }))).toBe(false);
    expect(isInfrastructureFault(new AggregateError([new Error('Constraint error, got value 61 expected range 0-59'), new Error('Invalid')]))).toBe(false);
    expect(isInfrastructureFault(new Error('outer', { cause: new Error('middle', { cause: coded('ECONNRESET') }) }))).toBe(false);
    expect(isInfrastructureFault(new Error('Invalid cron: Client was closed and is not queryable'))).toBe(false);
    expect(isInfrastructureFault(coded('lower_case'))).toBe(false);
    expect(isInfrastructureFault(coded('CERTIFICATE'))).toBe(false);
    expect(isInfrastructureFault({ cause: 'boom', errors: 'nope' })).toBe(false);
  });

  it('`isInfrastructureFault`: a SQLSTATE or `E…` code, ⛔ a code-less parser message (even one that quotes a timeout), ⛔ a lower-case / long / non-string code', () => {
    expect(isInfrastructureFault(Object.assign(new Error('x'), { code: '23503' }))).toBe(true);
    expect(isInfrastructureFault(Object.assign(new Error('x'), { code: '57P01' }))).toBe(true);
    expect(isInfrastructureFault(Object.assign(new Error('x'), { code: 'ECONNRESET' }))).toBe(true);
    expect(isInfrastructureFault(new Error('Constraint error, got value 61 expected range 0-59'))).toBe(false);
    expect(isInfrastructureFault(new Error('Invalid cron: timeout exceeded when trying to connect'))).toBe(false);
    expect(isInfrastructureFault(Object.assign(new Error('x'), { code: 'invalid' }))).toBe(false);
    expect(isInfrastructureFault(Object.assign(new Error('x'), { code: 12345 }))).toBe(false);
    expect(isInfrastructureFault('boom')).toBe(false);
    expect(isInfrastructureFault(null)).toBe(false);
  });

  it('`boss.work` throwing after a good `schedule` removes the schedule (best effort) and rethrows the ORIGINAL error', async () => {
    const boss = fakeBoss();
    const failure = new Error('work exploded');
    boss.work.mockRejectedValue(failure);
    const errors: string[] = [];
    await expect(registerFieldWorkerSignalSweepCron(boss as never, parseFieldWorkerSignalConfig({}), { pool: {} as never }, { onError: (m) => errors.push(m) })).rejects.toBe(failure);
    expect(boss.schedule).toHaveBeenCalledTimes(1);
    expect(boss.unschedule).toHaveBeenCalledWith(QUEUE_NAMES.FIELD_WORKER_SIGNAL_SWEEP);
    expect(errors).toEqual([]);
  });

  it('`boss.work` throwing AND `unschedule` failing still rethrows the ORIGINAL `work` error', async () => {
    const boss = fakeBoss();
    const failure = new Error('work exploded');
    boss.work.mockRejectedValue(failure);
    boss.unschedule.mockRejectedValue(new Error('unschedule exploded'));
    await expect(registerFieldWorkerSignalSweepCron(boss as never, parseFieldWorkerSignalConfig({}), { pool: {} as never })).rejects.toBe(failure);
    expect(boss.unschedule).toHaveBeenCalledTimes(1);
  });
});

describe('runFieldWorkerSignalSweepTick (AC1)', () => {
  const T = DEFAULT_FIELD_WORKER_SIGNAL_THRESHOLDS;

  it('Row 26: a login that cannot read across Pariwars ⇒ refused, ONE alarm, ⛔ read, ⛔ write', async () => {
    state.crossTenant = false;
    state.pariwars = [P1];
    const alarms: string[] = [];
    const r = await runFieldWorkerSignalSweepTick({ pool: {} as never, thresholds: T, onAlarm: (m) => alarms.push(m) });
    expect(r).toEqual({ refused: true, pariwars: 0, opened: 0, skipped: 0, failed: 0 });
    expect(alarms).toEqual([expect.stringContaining('field_worker_signal.rls_bound_role')]);
    expect(state.scoped).toEqual([]);
    expect(state.open).not.toHaveBeenCalled();
  });

  it('each candidate is opened as the SYSTEM in its OWN Pariwar, with the thresholds snapshotted per kind; a failed Pariwar read is alarmed and the next Pariwar runs', async () => {
    state.pariwars = [P1, P2];
    state.candidates = { [P1]: new Error('boom'), [P2]: [cand('many_signups'), cand('few_identity_checked')] };
    const alarms: string[] = [];
    const r = await runFieldWorkerSignalSweepTick({ pool: {} as never, thresholds: T, onAlarm: (m) => alarms.push(m) });
    expect(r).toEqual({ refused: false, pariwars: 2, opened: 2, skipped: 0, failed: 1 });
    expect(alarms).toEqual([expect.stringContaining(`pariwar ${P1}`)]);
    expect(state.audited.map((a) => [a.pariwarId, a.actorId, a.actorRole, a.action])).toEqual([
      [P2, null, 'system', 'field_worker.signal_opened'],
      [P2, null, 'system', 'field_worker.signal_opened'],
    ]);
    expect(String(state.audited[0]!.resourceLocator)).toMatch(/^field_worker_signal\/[0-9a-f-]{36}$/);
    expect(state.open.mock.calls.map((c) => [(c[1] as { kind: string }).kind, (c[1] as { thresholdCount: number }).thresholdCount, (c[1] as { thresholdPercent: number | null }).thresholdPercent])).toEqual([
      ['many_signups', 20, null],
      ['few_identity_checked', 20, 25],
    ]);
    // The signal id the audit line names IS the row's id.
    expect(state.audited[0]!.resourceLocator).toBe(`field_worker_signal/${(state.open.mock.calls[0]![1] as { signalId: string }).signalId}`);
  });

  it('a pattern opened meanwhile (the one-open index) is SKIPPED, ⛔ failed, ⛔ alarmed; a real failure is alarmed and the next candidate still runs', async () => {
    state.pariwars = [P1];
    state.candidates = { [P1]: [cand('many_signups'), cand('few_identity_checked')] };
    state.open.mockRejectedValueOnce(new fieldWorker.FieldWorkerSignalAlreadyOpenError(W, 'many_signups')).mockRejectedValueOnce(Object.assign(new Error('x'), { code: '42501' }));
    const alarms: string[] = [];
    const r = await runFieldWorkerSignalSweepTick({ pool: {} as never, thresholds: T, onAlarm: (m) => alarms.push(m) });
    expect(r).toEqual({ refused: false, pariwars: 1, opened: 0, skipped: 1, failed: 1 });
    expect(alarms).toEqual([expect.stringContaining('could not be opened (code:42501)')]);
  });

  it('a quiet tick (no candidates) opens nothing and audits nothing', async () => {
    state.pariwars = [P1, P2];
    const r = await runFieldWorkerSignalSweepTick({ pool: {} as never, thresholds: T });
    expect(r).toEqual({ refused: false, pariwars: 2, opened: 0, skipped: 0, failed: 0 });
    expect(state.audited).toEqual([]);
  });
});
