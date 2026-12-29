// Story 13.3d (Task 2.2; AC12; I9, `2026-12-09-570` item 1) — per path, the number-role lock comes BEFORE the read of the other side and
// BEFORE every row lock and write of that path. A SOURCE-order pin on COMMENT-STRIPPED files (a comment quoting a call would otherwise
// retarget the pin), each needle asserted to occur EXACTLY ONCE so a second call site cannot hide behind the first. The behaviour itself is
// pinned by the forced races in `tests/integration/field-worker/number-role-race.spec.ts`; this catches a reorder before any DB runs.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const SRC = resolve(__dirname, '../../src/modules');

/** The file with block comments and `//` line comments removed (a `//` inside a string is not used in these files). */
function code(rel: string): string {
  return readFileSync(resolve(SRC, rel), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

function at(src: string, needle: string, file: string): number {
  const first = src.indexOf(needle);
  expect(first, `${file}: ${needle} missing`).toBeGreaterThanOrEqual(0);
  expect(src.indexOf(needle, first + needle.length), `${file}: ${needle} occurs more than once`).toBe(-1);
  return first;
}

/** The text from `from` up to `to` — and BOTH anchors must be found, in that order (an `indexOf` of -1 would otherwise widen the slice to the whole file and every order check would pass against the wrong text). */
function between(src: string, from: string, to: string): string {
  const i = src.indexOf(from);
  expect(i, `anchor missing: ${from}`).toBeGreaterThanOrEqual(0);
  const j = src.indexOf(to, i + from.length);
  expect(j, `anchor missing after ${from}: ${to}`).toBeGreaterThan(i);
  return src.slice(i, j);
}

function inOrder(file: string, needles: readonly string[], body?: (src: string) => string): void {
  const whole = code(file);
  const src = body ? body(whole) : whole;
  const positions = needles.map((n) => at(src, n, file));
  for (let i = 1; i < positions.length; i += 1) {
    expect(positions[i - 1]!, `${file}: ${needles[i - 1]} must come before ${needles[i]}`).toBeLessThan(positions[i]!);
  }
}

describe('I9 — the number-role lock comes before the other side’s read and every row lock / write, per path', () => {
  it('signup/create: lock → the current-worker read → the member write and identity insert', () => {
    inOrder('auth/member/signup.handlers.ts', [
      'await openScopeTx(',
      'await lockNumberRole(scopeTx.client, blindIndex)',
      'fieldWorkerAuthRepo.numberHeldByCurrentWorker(',
      'memberDomain.projectMemberState(',
      'memberDomain.insertMemberIdentity(',
    ]);
  });

  it('the officer check itself: the member hash → lock → the membership read', () => {
    // Story 13.3e — the slice ends at the next export (`storedNumberHeldByMember`, the boolean core added after it).
    inOrder('field-worker/member-number-check.ts', ['await memberNumberIndexFor(', 'await lockNumberRole(client, memberIndex)', 'member.memberNumberHeld('], (s) =>
      between(s, 'export async function memberHoldsNumber', 'export async function storedNumberHeldByMember'),
    );
  });

  it('registration: the district check → the check (lock + read) → the seal → the duplicate pre-check → the ended records → the link `FOR SHARE` → the genesis and the login-index write', () => {
    inOrder('field-worker/handlers.ts', [
      'fieldWorker.assertDistrictRecorded(',
      'await memberHoldsNumber(deps, ctx.scopeTx.client, mobileE164)',
      'await sealFieldWorkerIdentity(',
      'fieldWorker.findLiveFieldWorkerByMobileIndex(',
      'fieldWorker.findEndedFieldWorkersByMobileIndex(',
      'fieldWorker.lockFieldWorkerForLink(',
      'fieldWorker.registerFieldWorker(',
      'fieldWorker.insertLoginIndex(',
    ]);
  });

  it('undo: the check (inside mutate) → the undo command (its row lock and write)', () => {
    inOrder('field-worker/undo-handlers.ts', ['mutate: async ({ auditId })', 'await assertStoredNumberNotAMembers(', 'fieldWorker.undoFieldWorkerEnding(']);
  });

  // REWRITTEN ON PURPOSE by Story 13.3e (I1): the allowed decision no longer REFUSES on a member's number — it asks the boolean core and
  // either records the appeal as allowed and waiting for a new number, or restores as before. The check still comes first, `allowed` only.
  it('allowed appeal: the check (inside mutate, `allowed` only) → the awaiting-number record OR the allow command; the refusal path takes no check', () => {
    const file = 'field-worker/ending-appeal-handlers.ts';
    const decide = (s: string) => between(s, 'async function decide(', 'async function withdraw(');
    inOrder(
      file,
      [
        'mutate: async ({ auditId })',
        "if (body.outcome === 'allowed') {",
        'await storedNumberHeldByMember(',
        'fieldWorker.allowFieldWorkerEndingAppealAwaitingNumber(',
        'fieldWorker.allowFieldWorkerEndingAppeal(',
        'fieldWorker.refuseFieldWorkerEndingAppeal(',
      ],
      decide,
    );
    const src = decide(code(file));
    // The refusal arm: from the LAST `} else {` before the refuse call (the allowed arm has its own inner else).
    const refuseAt = src.indexOf('fieldWorker.refuseFieldWorkerEndingAppeal(');
    expect(refuseAt, 'the refuse call is missing from decide').toBeGreaterThan(0);
    const elseAt = src.lastIndexOf('} else {', refuseAt);
    expect(elseAt, 'the refusal arm has no `} else {` before the refuse call').toBeGreaterThanOrEqual(0);
    const refuseArm = src.slice(elseAt, refuseAt);
    expect(refuseArm.length).toBeGreaterThan(0);
    expect(refuseArm).not.toContain('storedNumberHeldByMember');
    expect(refuseArm).not.toContain('assertStoredNumberNotAMembers');
    expect(src).not.toContain('assertStoredNumberNotAMembers'); // 13.3d's interim refusal is gone from `decide`
  });

  // Story 13.3e (I8; `-570` item 1) — the FIFTH path: the new-number route. Its pre-reads only READ (no row lock, no write); then the check
  // (the lock + the membership read) BEFORE the seal, the live-duplicate read, the audited mutate, the row lock (in the command) and every write.
  it('new number: the pre-reads → the check (lock + read) → the seal → the duplicate pre-check → mutate: the restore (row lock + write) → the index replace → the sessions delete', () => {
    inOrder('field-worker/new-number-handlers.ts', [
      'fieldWorker.getFieldWorker(',
      'fieldWorker.getAppealAwaitingNewNumber(',
      'await memberHoldsNumber(deps, ctx.scopeTx.client, pre.e164)',
      'await encryptFieldWorkerField(',
      'fieldWorker.findLiveFieldWorkerByMobileIndex(',
      'mutate: async ({ auditId })',
      'fieldWorker.restoreFieldWorkerOnNewNumber(',
      'fieldWorker.replaceLoginIndex(',
      'await deleteAllWorkerRefreshTokens(',
    ]);
    // ONE lock per path (TR3): the new number's only — the stored (old) number is never decrypted or locked (QE5).
    const src = code('field-worker/new-number-handlers.ts');
    expect(src).not.toContain('storedNumberHeldByMember');
    expect(src).not.toContain('assertStoredNumberNotAMembers');
    expect(src).not.toContain('decryptFieldWorkerField');
    expect(src).not.toContain('lockNumberRole(');
  });

  // Story 13.9 (AC2) — the SIXTH path: a field worker's start of a registration. The lock, then BOTH other sides, then the draft's row locks and write.
  it('a registration start: lock → the membership read → the current-worker read → the check (row locks) → the write', () => {
    inOrder('field-worker-self/registrations.ts', [
      'await lockNumberRole(client, pre.mobileBlindIndex)',
      'await memberDomain.memberNumberHeld(',
      'await numberHeldByCurrentWorker(',
      'await drafts.checkDraftStart(',
      'drafts.applyDraftStart(',
    ]);
  });

  it('no path takes the worker’s first-sign-in lock as the number-role lock', () => {
    for (const f of ['auth/member/signup.handlers.ts', 'field-worker/member-number-check.ts', 'field-worker/handlers.ts', 'field-worker/new-number-handlers.ts']) {
      expect(code(f), f).not.toContain('lockWorkerLogin(');
    }
  });
});
