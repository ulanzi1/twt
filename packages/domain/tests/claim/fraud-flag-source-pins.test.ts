// Story 6.22f (AC4, AC14; G7, N1, N4) — what only the SOURCE can show, read with comments stripped:
//   · the approval gate calls the open-flag assert ONCE, after the membership check and before the final-only conjuncts, and
//     `resolveEscalation` — the one approval that runs ⛔ gate — calls the same assert on `approved`;
//   · the close IMPORTS the ONE certificate and the ONE inspection definition (⛔ a second one written here).

import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const read = (file: string) =>
  readFileSync(new URL(`../../src/claim/${file}`, import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/\s\/\/.*$/gm, '');
/** One exported function's text — from its declaration to the next top-level one. */
const fnOf = (src: string, name: string): string => {
  const from = src.indexOf(`export async function ${name}(`);
  expect(from, name).toBeGreaterThan(-1);
  const next = src.slice(from + 1).search(/\n(?:export |async function |function |const )/);
  return next === -1 ? src.slice(from) : src.slice(from, from + 1 + next);
};
const CALL = 'assertNoOpenFraudFlagForApproval(';

describe('Story 6.22f — source pins', () => {
  it('⭐ `assertClaimApprovable` calls the assert exactly ONCE — after the membership check, before the two final-only conjuncts', () => {
    const gate = fnOf(read('nominee-name-check.ts'), 'assertClaimApprovable');
    expect(gate.split(CALL)).toHaveLength(2);
    const order = [
      'assertMembershipCheckedForApproval(',
      CALL,
      'assertSuspicionAppealDecidedForFinalApproval(',
      'assertNoOtherFinalApprovalForDeath(',
    ].map((call) => gate.indexOf(call));
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('⭐ `resolveEscalation` calls it once, on `approved` only — and ⛔ other function of that module does', () => {
    const src = read('state-trustee-decision-persist.ts');
    expect(fnOf(src, 'resolveEscalation')).toContain(`if (input.outcome === 'approved') await ${CALL}`);
    expect(src.split(CALL)).toHaveLength(2);
  });

  it('⭐ G7 — the close reads the approval gates\' OWN certificate and inspection definitions', () => {
    const src = read('fraud-investigation-persist.ts');
    expect(src).toMatch(/import \{[^}]*\bdeathCertificateStatus\b[^}]*\breadDeathCertificateSnapshot\b[^}]*\} from '\.\/death-certificate-approval\.js'/);
    expect(src).toMatch(/import \{[^}]*\bgroundInspectionApprovalState\b[^}]*\breadGroundInspectionApprovalFacts\b[^}]*\} from '\.\/ground-inspection-approval\.js'/);
    expect(fnOf(src, 'closeFraudFlagAsDeathConfirmed')).toContain('readFraudFlagCloseBlocker(');
    // ⛔ a second definition: the module names neither table.
    expect(src).not.toMatch(/claimDeathCertificateReviews|claim_death_certificate_reviews|claimGroundInspections|claim_ground_inspections/);
  });
});
