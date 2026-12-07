// Story 13.3a code review (2026-12-07; checklist family 2; AC7) — every branch of `rotateFieldWorkerRefresh`, DB-free (the repository
// module is mocked, so this runs wherever the unit suite does). The live spec (`field-worker-sign-in.spec.ts`) covers only the
// sequential rotate -> reuse -> logout path; nothing else proved:
//   · an unknown token; a rotated token and a revoked token presented again (the chain is revoked — the theft rule);
//   · plain expiry (`expiresAt`) — NO chain revocation; the ABSOLUTE cap (the row older than `memberRefreshAbsoluteMs` — chain revoked);
//   · the state re-check — worker not `active`, principal not `active`, no link, no worker row — each REVOKES the chain (I2);
//   · the race: this call lost the atomic rotate. Inside the grace window ⇒ `concurrent` (no revoke); outside it, or the winner's row
//     revoked or gone ⇒ `reuse` + the chain revoked.
// ⚠ The absolute-cap test pins what the code DOES (the PRESENTED row's age). In production every rotation inserts a NEW row, so a chain
// that keeps rotating never reaches it — recorded as a deferral of the 13.3a review (inherited from the member `rotateRefresh`).

import type { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AppDeps } from '../../src/context.js';

vi.mock('../../src/modules/auth/field-worker/field-worker-auth.repo.js', () => ({
  findWorkerRefreshTokenByHash: vi.fn(),
  revokeWorkerDeviceChain: vi.fn(),
  readWorkerSessionStanding: vi.fn(),
  markWorkerRefreshTokenRotated: vi.fn(),
  insertWorkerRefreshToken: vi.fn(),
}));

import * as repo from '../../src/modules/auth/field-worker/field-worker-auth.repo.js';
import { rotateFieldWorkerRefresh } from '../../src/modules/auth/field-worker/field-worker-auth.service.js';

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date('2026-12-07T10:00:00.000Z');
const CONFIG = { memberRefreshTtlMs: 90 * DAY, memberRefreshAbsoluteMs: 180 * DAY, memberRefreshRaceGraceMs: 10_000, memberAccessTtlMs: 15 * 60 * 1000 };
const POOL = { tag: 'pool' };
const SERVICE_POOL = { tag: 'servicePool' };
const deps = { pool: POOL, servicePool: SERVICE_POOL, config: CONFIG } as unknown as AppDeps;
const app = { jwt: { sign: vi.fn(() => 'signed.access.token') } } as unknown as FastifyInstance;

const WHO = { userId: 'user-1', fieldWorkerId: 'worker-1', pariwarId: 'pariwar-1', deviceId: 'device-1' };

function row(over: Partial<Awaited<ReturnType<typeof repo.findWorkerRefreshTokenByHash>> & object> = {}) {
  return {
    id: 'row-1',
    ...WHO,
    expiresAt: new Date(NOW.getTime() + 30 * DAY),
    createdAt: new Date(NOW.getTime() - DAY),
    rotatedAt: null,
    revokedAt: null,
    ...over,
  };
}

const ACTIVE_STANDING = { linked: true, workerState: 'active', userStatus: 'active' };

const find = vi.mocked(repo.findWorkerRefreshTokenByHash);
const revoke = vi.mocked(repo.revokeWorkerDeviceChain);
const standing = vi.mocked(repo.readWorkerSessionStanding);
const mark = vi.mocked(repo.markWorkerRefreshTokenRotated);
const insert = vi.mocked(repo.insertWorkerRefreshToken);

const rotate = () => rotateFieldWorkerRefresh(deps, app, 'presented-refresh-token', NOW);
const revokedChain = () => expect(revoke).toHaveBeenCalledWith(POOL, WHO.userId, WHO.deviceId, NOW);

beforeEach(() => {
  vi.clearAllMocks();
  standing.mockResolvedValue(ACTIVE_STANDING);
  mark.mockResolvedValue(true);
  insert.mockResolvedValue(undefined);
  revoke.mockResolvedValue(1);
});

describe('rotateFieldWorkerRefresh — Story 13.3a code review', () => {
  it('an unknown token ⇒ unknown, nothing revoked', async () => {
    find.mockResolvedValue(null);
    expect(await rotate()).toEqual({ ok: false, reason: 'unknown' });
    expect(revoke).not.toHaveBeenCalled();
  });

  it.each([
    ['a ROTATED token presented again', { rotatedAt: new Date(NOW.getTime() - 60_000) }],
    ['a REVOKED token presented again', { revokedAt: new Date(NOW.getTime() - 60_000) }],
  ])('%s ⇒ reuse, the whole (user, device) chain revoked', async (_label, over) => {
    find.mockResolvedValue(row(over));
    expect(await rotate()).toEqual({ ok: false, reason: 'reuse', ...WHO });
    revokedChain();
    expect(mark).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
  });

  it('plain expiry (`expiresAt` passed) ⇒ expired, and the chain is NOT revoked', async () => {
    find.mockResolvedValue(row({ expiresAt: new Date(NOW.getTime() - 1) }));
    expect(await rotate()).toEqual({ ok: false, reason: 'expired' });
    expect(revoke).not.toHaveBeenCalled();
    // The boundary: `expiresAt === now` is expired too (`<=`).
    find.mockResolvedValue(row({ expiresAt: new Date(NOW.getTime()) }));
    expect(await rotate()).toEqual({ ok: false, reason: 'expired' });
  });

  it('the ABSOLUTE cap: a row older than `memberRefreshAbsoluteMs` ⇒ expired AND the chain revoked; exactly at the cap it still rotates', async () => {
    find.mockResolvedValue(row({ createdAt: new Date(NOW.getTime() - CONFIG.memberRefreshAbsoluteMs - 1) }));
    expect(await rotate()).toEqual({ ok: false, reason: 'expired' });
    revokedChain();
    expect(mark).not.toHaveBeenCalled();

    vi.clearAllMocks();
    standing.mockResolvedValue(ACTIVE_STANDING);
    mark.mockResolvedValue(true);
    find.mockResolvedValue(row({ createdAt: new Date(NOW.getTime() - CONFIG.memberRefreshAbsoluteMs) }));
    expect((await rotate()).ok).toBe(true);
    expect(revoke).not.toHaveBeenCalled();
  });

  it.each([
    ['the worker is suspended', { linked: true, workerState: 'suspended', userStatus: 'active' }],
    ['the worker is terminated', { linked: true, workerState: 'terminated', userStatus: 'active' }],
    ['the worker is still pending', { linked: true, workerState: 'pending_kyc', userStatus: 'active' }],
    ['the PRINCIPAL is suspended (users.status)', { linked: true, workerState: 'active', userStatus: 'suspended' }],
    ['the PRINCIPAL is disabled (users.status)', { linked: true, workerState: 'active', userStatus: 'disabled' }],
    ['the link no longer names this principal', { linked: false, workerState: 'active', userStatus: 'active' }],
    ['the worker row is gone', { linked: true, workerState: null, userStatus: 'active' }],
    ['the principal row is gone', { linked: true, workerState: 'active', userStatus: null }],
  ])('I2 — %s ⇒ not_active, the chain REVOKED, nothing issued', async (_label, s) => {
    find.mockResolvedValue(row());
    standing.mockResolvedValue(s);
    expect(await rotate()).toEqual({ ok: false, reason: 'not_active', ...WHO });
    revokedChain();
    expect(mark).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
    // The re-check is on the BYPASSRLS pool, keyed by the row.
    expect(standing).toHaveBeenCalledWith(SERVICE_POOL, expect.objectContaining({ id: 'row-1' }));
  });

  it('the happy path: a NEW pair for the same worker; the old row is rotated; nothing is revoked', async () => {
    find.mockResolvedValue(row());
    const r = await rotate();
    expect(r.ok).toBe(true);
    if (!r.ok) throw new Error('unreachable');
    expect(r.session).toMatchObject({ sessionType: 'field_worker_session', accessToken: 'signed.access.token', deviceId: 'device-1', fieldWorkerId: 'worker-1', pariwarId: 'pariwar-1' });
    expect(r.session.refreshToken).not.toBe('presented-refresh-token');
    expect(mark).toHaveBeenCalledWith(POOL, 'row-1', NOW);
    expect(insert).toHaveBeenCalledTimes(1);
    expect(insert.mock.calls[0]![1]).toMatchObject({ ...WHO, expiresAt: new Date(NOW.getTime() + CONFIG.memberRefreshTtlMs) });
    expect(revoke).not.toHaveBeenCalled();
  });

  describe('this call LOST the atomic rotate (a second request got there first)', () => {
    const lost = (winner: ReturnType<typeof row> | null) => {
      mark.mockResolvedValue(false);
      find.mockResolvedValueOnce(row()).mockResolvedValueOnce(winner);
    };

    it('the winner rotated it INSIDE the grace window ⇒ concurrent; the chain is not revoked', async () => {
      lost(row({ rotatedAt: new Date(NOW.getTime() - 1_000) }));
      expect(await rotate()).toEqual({ ok: false, reason: 'concurrent' });
      expect(revoke).not.toHaveBeenCalled();
      expect(insert).not.toHaveBeenCalled();
      // The boundary: exactly at the grace is still inside (`<=`).
      vi.clearAllMocks();
      standing.mockResolvedValue(ACTIVE_STANDING);
      lost(row({ rotatedAt: new Date(NOW.getTime() - CONFIG.memberRefreshRaceGraceMs) }));
      expect(await rotate()).toEqual({ ok: false, reason: 'concurrent' });
    });

    it('the winner rotated it OUTSIDE the grace window ⇒ reuse and the chain revoked', async () => {
      lost(row({ rotatedAt: new Date(NOW.getTime() - CONFIG.memberRefreshRaceGraceMs - 1) }));
      expect(await rotate()).toEqual({ ok: false, reason: 'reuse', ...WHO });
      revokedChain();
    });

    it.each([
      ['the winner’s row was REVOKED meanwhile', row({ rotatedAt: new Date(NOW.getTime() - 1_000), revokedAt: new Date(NOW.getTime() - 500) })],
      ['the row is GONE', null],
      ['the row was never rotated (the lost update is unexplained)', row()],
    ])('%s ⇒ reuse and the chain revoked (never a quiet concurrent)', async (_label, winner) => {
      lost(winner);
      expect(await rotate()).toEqual({ ok: false, reason: 'reuse', ...WHO });
      revokedChain();
    });
  });
});
