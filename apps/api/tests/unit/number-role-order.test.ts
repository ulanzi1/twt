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
    inOrder('field-worker/member-number-check.ts', ['await memberNumberIndexFor(', 'await lockNumberRole(client, memberIndex)', 'member.memberNumberHeld('], (s) =>
      s.slice(s.indexOf('export async function memberHoldsNumber'), s.indexOf('export async function assertStoredNumberNotAMembers')),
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

  it('allowed appeal: the check (inside mutate, `allowed` only) → the allow command; the refusal path takes no check', () => {
    const file = 'field-worker/ending-appeal-handlers.ts';
    const decide = (s: string) => s.slice(s.indexOf('async function decide('), s.indexOf('async function withdraw('));
    inOrder(file, ["if (body.outcome === 'allowed') {", 'await assertStoredNumberNotAMembers(', 'fieldWorker.allowFieldWorkerEndingAppeal(', 'fieldWorker.refuseFieldWorkerEndingAppeal('], decide);
    const src = decide(code(file));
    const refuseArm = src.slice(src.indexOf('} else {'), src.indexOf('fieldWorker.refuseFieldWorkerEndingAppeal('));
    expect(refuseArm).not.toContain('assertStoredNumberNotAMembers');
  });

  it('no path takes the worker’s first-sign-in lock as the number-role lock', () => {
    for (const f of ['auth/member/signup.handlers.ts', 'field-worker/member-number-check.ts', 'field-worker/handlers.ts']) {
      expect(code(f), f).not.toContain('lockWorkerLogin(');
    }
  });
});
