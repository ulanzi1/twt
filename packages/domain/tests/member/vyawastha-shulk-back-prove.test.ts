// Story 14.6 (Task 3; AC1, AC4, AC5) — the FR-100 back-prove, PURE: `deriveBackProof` + `digestBackProof` over the reader's inputs.
//
// Pinned here: every row of DL3's reason table (a `satisfies Record<BackProveReason, …>` map — a new reason fails to compile); an anchor
// and a payment always fold to a non-null P (fast-check); the P boundary ±1 ms; a target before the anchor; an input stamped after the
// target THROWS (the bound lives in the reader); tied receipts under every permutation; 100× byte-identical answers; the digest's
// stability (input order) and sensitivity (every field); a GOLDEN digest (the contract — a change to it bumps BACK_PROVE_RULE_VERSION);
// ⛔ `valid_through`, ⛔ grace, ⛔ a lifecycle state in the proof.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import fc from 'fast-check';
import * as ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { canonicalJsonStringify } from '../../src/canonical-json.js';
import {
  FOLD_RULE,
  type LockInEnteredRef,
  type MembershipPayment,
  type MembershipYearInputs,
  addMembershipYears,
  addUtcDays,
  readMembershipYearInputs,
} from '../../src/member/membership-year.js';
import {
  BACK_PROVE_PAYMENT_INSTANT_BASIS,
  BACK_PROVE_RULE_VERSION,
  BACK_PROVE_SETTLE_MARGIN_HOURS,
  type BackProveBody,
  type BackProveProved,
  type BackProveReason,
  deriveBackProof,
  digestBackProof,
  wasVyawasthaShulkPaidOn,
} from '../../src/member/vyawastha-shulk-back-prove.js';
import type { Db } from '../../src/db.js';
import type { MemberId, PariwarId } from '../../src/ids/index.js';

const L = new Date('2025-03-10T06:30:00.000Z');
const V = new Date('2025-03-08T09:00:00.000Z'); // DigiLocker before lock-in ⇒ A = L
const A = L;
const G = (k: number): Date => addMembershipYears(A, k);
const ms = (d: Date, n: number): Date => new Date(d.getTime() + n);
const lockIn = (at: Date, v = 4, id = '11111111-1111-4111-8111-111111111111'): LockInEnteredRef => ({ eventId: id, eventVersion: v, occurredAt: at });
const pay = (at: Date, id: string): MembershipPayment => ({ paidAt: at, receiptId: id });

/** The reader's bound, applied by hand: only inputs at or before `t` (what `readMembershipYearInputs` returns). */
function bounded(all: MembershipYearInputs, t: Date): MembershipYearInputs {
  return {
    lockInRows: all.lockInRows.filter((r) => r.occurredAt.getTime() <= t.getTime()),
    identityVerifiedAt: all.identityVerifiedAt !== null && all.identityVerifiedAt.getTime() <= t.getTime() ? all.identityVerifiedAt : null,
    payments: all.payments.filter((p) => p.paidAt.getTime() <= t.getTime()),
  };
}

const R1 = 'aaaaaaaa-0000-4000-8000-000000000001';
const R2 = 'aaaaaaaa-0000-4000-8000-000000000002';
const R3 = 'aaaaaaaa-0000-4000-8000-000000000003';

/** A confirmed joiner who paid on joining day, and renewed once in year 2. */
const member: MembershipYearInputs = {
  lockInRows: [lockIn(L)],
  identityVerifiedAt: V,
  payments: [pay(L, R1), pay(addUtcDays(G(1), 10), R2)],
};

describe('Story 14.6 — DL3: the reason table, one row per input (AC1)', () => {
  // ⭐ `satisfies Record<BackProveReason, …>`: a NEW reason without a row here fails to compile.
  const rows = {
    no_payment_by_target: {
      inputs: { lockInRows: [lockIn(L)], identityVerifiedAt: V, payments: [] },
      target: addUtcDays(L, 30),
      inPaidYear: false,
      paidThrough: null,
      anchor: A,
    },
    payment_without_anchor: {
      // paid, identity never confirmed by the target ⇒ no year yet
      inputs: { lockInRows: [lockIn(L)], identityVerifiedAt: null, payments: [pay(L, R1)] },
      target: addUtcDays(L, 30),
      inPaidYear: false,
      paidThrough: null,
      anchor: null,
    },
    in_paid_year: {
      inputs: member,
      target: addUtcDays(L, 30),
      inPaidYear: true,
      paidThrough: G(1),
      anchor: A,
    },
    after_paid_year: {
      // one payment, target in what would be grace — grace NOT judged
      inputs: { lockInRows: [lockIn(L)], identityVerifiedAt: V, payments: [pay(L, R1)] },
      target: addUtcDays(G(1), 20),
      inPaidYear: false,
      paidThrough: G(1),
      anchor: A,
    },
  } satisfies Record<BackProveReason, { inputs: MembershipYearInputs; target: Date; inPaidYear: boolean; paidThrough: Date | null; anchor: Date | null }>;

  it.each(Object.entries(rows))('%s', (reason, row) => {
    const r = deriveBackProof(bounded(row.inputs, row.target), row.target);
    expect(r.outcome).toBe('proved');
    expect(r.reason).toBe(reason);
    expect(r.inPaidYear).toBe(row.inPaidYear);
    expect(r.paidThrough).toBe(row.paidThrough === null ? null : row.paidThrough.toISOString());
    expect(r.anchor).toBe(row.anchor === null ? null : row.anchor.toISOString());
    expect(r.everPaid).toBe(reason !== 'no_payment_by_target');
  });

  it('inPaidYear is true for EXACTLY the in_paid_year row (⛔ a field named `paid`; a grace day is false)', () => {
    for (const [reason, row] of Object.entries(rows)) {
      expect(deriveBackProof(bounded(row.inputs, row.target), row.target).inPaidYear).toBe(reason === 'in_paid_year');
    }
    expect(Object.keys(deriveBackProof(member, addUtcDays(L, 400)))).not.toContain('paid');
  });
});

describe('Story 14.6 — the P boundary and the anchor (AC1, AC4)', () => {
  const one: MembershipYearInputs = { lockInRows: [lockIn(L)], identityVerifiedAt: V, payments: [pay(L, R1)] };
  it('P − 1 ms ⇒ in_paid_year; P ⇒ after_paid_year; P + 1 ms ⇒ after_paid_year (the year is [G_0, G_1))', () => {
    expect(deriveBackProof(one, ms(G(1), -1)).reason).toBe('in_paid_year');
    expect(deriveBackProof(one, G(1)).reason).toBe('after_paid_year');
    expect(deriveBackProof(one, ms(G(1), 1)).reason).toBe('after_paid_year');
  });

  it('the anchor instant itself is in the paid year; one ms before the lock-in there is no anchor (the reader drops L)', () => {
    expect(deriveBackProof(bounded(one, A), A).reason).toBe('in_paid_year');
    const before = ms(L, -1);
    // The payment is ON L, so before L nothing is paid either.
    expect(deriveBackProof(bounded(one, before), before).reason).toBe('no_payment_by_target');
    // A PREPAYMENT before lock-in: paid, no anchor yet ⇒ payment_without_anchor; from L on it counts from the anchor.
    const prepaid: MembershipYearInputs = { ...one, payments: [pay(addUtcDays(L, -5), R1)] };
    expect(deriveBackProof(bounded(prepaid, before), before).reason).toBe('payment_without_anchor');
    const atL = deriveBackProof(bounded(prepaid, L), L);
    expect([atL.reason, atL.paidThrough]).toEqual(['in_paid_year', G(1).toISOString()]);
  });

  it('a staff confirmation AFTER lock-in moves the anchor to V; before V there is no year', () => {
    const lateV = addUtcDays(L, 9);
    const staff: MembershipYearInputs = { lockInRows: [lockIn(L)], identityVerifiedAt: lateV, payments: [pay(L, R1)] };
    expect(deriveBackProof(bounded(staff, ms(lateV, -1)), ms(lateV, -1)).reason).toBe('payment_without_anchor');
    const atV = deriveBackProof(bounded(staff, lateV), lateV);
    expect([atV.anchor, atV.paidThrough]).toEqual([lateV.toISOString(), addMembershipYears(lateV, 1).toISOString()]);
  });

  it('property: an anchor and ≥ 1 payment ALWAYS fold to a non-null P, and the reason agrees with D < P', () => {
    const base = L.getTime();
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: -400, max: 2000 }), { minLength: 1, maxLength: 6 }),
        fc.integer({ min: 0, max: 2500 }),
        (payDays, targetDay) => {
          const target = new Date(base + targetDay * 86_400_000);
          const all: MembershipYearInputs = {
            lockInRows: [lockIn(L)],
            identityVerifiedAt: V,
            payments: payDays.map((d, i) => pay(new Date(base + d * 86_400_000), `r-${String(i).padStart(3, '0')}`)),
          };
          const r = deriveBackProof(bounded(all, target), target);
          if (r.everPaid && r.anchor !== null) {
            expect(r.paidThrough).not.toBeNull();
            expect(r.inPaidYear).toBe(target.getTime() < new Date(r.paidThrough!).getTime());
          }
        },
      ),
      { numRuns: 300 },
    );
  });
});

describe('Story 14.6 — the bound lives in the reader: an input after the target THROWS (AC5)', () => {
  const t = addUtcDays(L, 30);
  it.each([
    ['a lock-in row', { lockInRows: [lockIn(L), lockIn(ms(t, 1), 9, '22222222-2222-4222-8222-222222222222')], identityVerifiedAt: V, payments: [] }],
    ['identity_verified_at', { lockInRows: [lockIn(L)], identityVerifiedAt: ms(t, 1), payments: [] }],
    ['a receipt', { lockInRows: [lockIn(L)], identityVerifiedAt: V, payments: [pay(L, R1), pay(ms(t, 1), R2)] }],
  ] as const)('%s stamped 1 ms after the target', (_n, inputs) => {
    expect(() => deriveBackProof(inputs, t)).toThrow(RangeError);
  });
  it('an invalid target throws (the public function REFUSES it before reaching here)', () => {
    expect(() => deriveBackProof(member, new Date(Number.NaN))).toThrow(RangeError);
  });
});

describe('Story 14.6 — CR1: a finite Date Postgres cannot read is REFUSED before any SQL (AC5)', () => {
  // A `db` that fails the test if it is touched: the range guard must answer WITHOUT a query (a thrown `::timestamptz` error would abort the
  // caller's transaction — the live leg proves the real database; this proves the guard comes first).
  const untouched = {
    execute: () => {
      throw new Error('SQL reached');
    },
  } as unknown as Db;
  const ask = (at: Date) => wasVyawasthaShulkPaidOn(untouched, 'p' as unknown as PariwarId, 'm' as unknown as MemberId, at);
  it.each([
    ['year ≥ 10000 (+010000-01-01)', new Date(253402300800000), 'target_not_settled'],
    ['the largest Date (+275760-09-13)', new Date(8.64e15), 'target_not_settled'],
    ['year 0000 (0000-12-31T23:59:59.999Z)', new Date(-62135596800001), 'target_invalid'],
    ['the smallest Date (-271821-04-20)', new Date(-8.64e15), 'target_invalid'],
  ])('%s', async (_n, at, refusal) => {
    expect(await ask(at)).toEqual({ outcome: 'refused', refusal });
  });
  it('the readable edges (0001-01-01 and 9999-12-31T23:59:59.999Z) are NOT refused by the range guard — they reach the SQL', async () => {
    await expect(ask(new Date(-62135596800000))).rejects.toThrow('SQL reached');
    await expect(ask(new Date(253402300799999))).rejects.toThrow('SQL reached');
  });
  it('the ONE reader refuses the same instants with a RangeError BEFORE any SQL (⛔ a raw database error out of the caller’s transaction)', async () => {
    const read = (at: Date | null) => readMembershipYearInputs(untouched, 'p' as unknown as PariwarId, 'm' as unknown as MemberId, at);
    for (const at of [new Date(253402300800000), new Date(8.64e15), new Date(-62135596800001), new Date(-8.64e15), new Date(Number.NaN)]) {
      await expect(read(at)).rejects.toBeInstanceOf(RangeError);
    }
    // `at = null` (the renewal tick's unbounded form) has no instant to check — it proceeds to the SQL (the stub throws its own error)
    await expect(read(null)).rejects.not.toBeInstanceOf(RangeError);
  });
});

describe('Story 14.6 — determinism and the digest (AC4; DL7)', () => {
  const targets = [ms(L, -1), L, addUtcDays(L, 30), ms(G(1), -1), G(1), addUtcDays(G(1), 10), addUtcDays(G(1), 40), ms(G(2), -1), G(2), addUtcDays(G(2), 200)];

  it('100 runs per target ⇒ byte-identical result and digest', () => {
    for (const t of targets) {
      const seen = new Set<string>();
      for (let i = 0; i < 100; i += 1) seen.add(canonicalJsonStringify(deriveBackProof(bounded(member, t), t)));
      expect(seen.size, t.toISOString()).toBe(1);
    }
  });

  it('tied receipts (same paid_at): every permutation ⇒ the same receiptRefs order (by receipt_id), P and digest — both count (3.19 G_2)', () => {
    const tie = addUtcDays(L, 1);
    const ps = [pay(tie, R3), pay(tie, R1), pay(tie, R2)];
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map((o) => o.map((i) => ps[i]!));
    const t = addUtcDays(L, 30);
    const answers = perms.map((payments) => deriveBackProof({ lockInRows: [lockIn(L)], identityVerifiedAt: V, payments }, t));
    for (const a of answers) {
      expect(a.receiptRefs).toEqual([R1, R2, R3]);
      expect(a.paidThrough).toBe(G(3).toISOString()); // three payments in year 1 ⇒ years 1, 2, 3 (Q2 A)
      expect(a.proofDigest).toBe(answers[0]!.proofDigest);
    }
  });

  it('input ORDER never changes the digest (3 shuffles of lock-in rows and receipts)', () => {
    const rows = [lockIn(L, 4), lockIn(addUtcDays(L, 50), 11, '33333333-3333-4333-8333-333333333333')];
    const t = addUtcDays(G(1), 30);
    const base = deriveBackProof({ ...member, lockInRows: rows }, t).proofDigest;
    for (const [lr, py] of [
      [[rows[1]!, rows[0]!], [member.payments[1]!, member.payments[0]!]],
      [[rows[0]!, rows[1]!], [member.payments[1]!, member.payments[0]!]],
      [[rows[1]!, rows[0]!], [member.payments[0]!, member.payments[1]!]],
    ] as const) {
      expect(deriveBackProof({ lockInRows: lr, identityVerifiedAt: V, payments: py }, t).proofDigest).toBe(base);
    }
  });

  it('a consumer re-derives the digest from the stored answer: digestBackProof(result) === result.proofDigest, = sha256(canonical body)', () => {
    const r = deriveBackProof(member, addUtcDays(G(1), 30));
    expect(digestBackProof(r)).toBe(r.proofDigest);
    const body = Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'outcome' && k !== 'proofDigest'));
    expect(Object.keys(body).sort()).toEqual(['anchor', 'everPaid', 'inPaidYear', 'paidThrough', 'proof', 'reason', 'receiptRefs', 'targetAt']);
    expect(r.proofDigest).toBe(createHash('sha256').update(canonicalJsonStringify(body)).digest('hex'));
    expect(r.proofDigest).toMatch(/^[0-9a-f]{64}$/);
  });

  it('SENSITIVITY: changing any one field of the body changes the digest', () => {
    const r: BackProveProved = deriveBackProof(member, addUtcDays(G(1), 30));
    const body: BackProveBody = r;
    const d0 = digestBackProof(body);
    const variants: Array<[string, BackProveBody]> = [
      ['targetAt', { ...body, targetAt: ms(new Date(body.targetAt), 1).toISOString() }],
      ['inPaidYear', { ...body, inPaidYear: !body.inPaidYear }],
      ['reason', { ...body, reason: 'after_paid_year' }],
      ['everPaid', { ...body, everPaid: !body.everPaid }],
      ['anchor', { ...body, anchor: null }],
      ['paidThrough', { ...body, paidThrough: G(3).toISOString() }],
      ['receiptRefs', { ...body, receiptRefs: [...body.receiptRefs].reverse() }],
      ['proof.foldRule', { ...body, proof: { ...body.proof, foldRule: 'x' as typeof FOLD_RULE } }],
      ['proof.ruleVersion', { ...body, proof: { ...body.proof, ruleVersion: body.proof.ruleVersion + 1 } }],
      ['proof.paymentInstantBasis', { ...body, proof: { ...body.proof, paymentInstantBasis: 'x' as typeof BACK_PROVE_PAYMENT_INSTANT_BASIS } }],
      ['proof.settleMarginHours', { ...body, proof: { ...body.proof, settleMarginHours: 1 } }],
      ['proof.inputs.lockInEvent', { ...body, proof: { ...body.proof, inputs: { ...body.proof.inputs, lockInEvent: null } } }],
      ['proof.inputs.identityVerifiedAt', { ...body, proof: { ...body.proof, inputs: { ...body.proof.inputs, identityVerifiedAt: null } } }],
      ['proof.inputs.receipts', { ...body, proof: { ...body.proof, inputs: { ...body.proof.inputs, receipts: body.proof.inputs.receipts.slice(1) } } }],
    ];
    for (const [name, v] of variants) expect(digestBackProof(v), name).not.toBe(d0);
  });

  // ⭐ THE CONTRACT. A stored digest is re-checked against this function; if this golden value changes, so must BACK_PROVE_RULE_VERSION.
  // (It also catches a read-time value — `Date.now()` — in the body, which a 100× loop inside one millisecond could miss.)
  it('GOLDEN: the digest of a fixed answer is pinned (a change here requires a BACK_PROVE_RULE_VERSION bump)', () => {
    const r = deriveBackProof(member, addUtcDays(G(1), 30));
    expect(BACK_PROVE_RULE_VERSION).toBe(1);
    expect(r).toEqual({
      outcome: 'proved',
      targetAt: '2026-04-09T06:30:00.000Z',
      inPaidYear: true,
      reason: 'in_paid_year',
      everPaid: true,
      anchor: '2025-03-10T06:30:00.000Z',
      paidThrough: '2027-03-10T06:30:00.000Z',
      receiptRefs: [R1, R2],
      proof: {
        foldRule: FOLD_RULE,
        ruleVersion: 1,
        paymentInstantBasis: 'recorded_at_attestation',
        settleMarginHours: BACK_PROVE_SETTLE_MARGIN_HOURS,
        inputs: {
          lockInEvent: { eventId: '11111111-1111-4111-8111-111111111111', eventVersion: 4, occurredAt: '2025-03-10T06:30:00.000Z' },
          identityVerifiedAt: '2025-03-08T09:00:00.000Z',
          receipts: [
            { receiptId: R1, paidAt: '2025-03-10T06:30:00.000Z' },
            { receiptId: R2, paidAt: '2026-03-20T06:30:00.000Z' },
          ],
        },
      },
      proofDigest: GOLDEN_DIGEST,
    });
    expect(BACK_PROVE_SETTLE_MARGIN_HOURS).toBe(24);
  });

  it('⛔ valid_through, ⛔ grace, ⛔ a lifecycle state anywhere in the answer', () => {
    for (const t of targets) {
      const text = canonicalJsonStringify(deriveBackProof(bounded(member, t), t));
      expect(text).not.toMatch(/valid_?through|validThrough|grace|state|active|lapsed/i);
    }
  });
});

const GOLDEN_DIGEST = '4f287991a68b7ffadb2edd0cf409bd14c305e011ec91bb8d86624782c4d6709c';

// ── AC3 (d)(1) — the module's imports are EXACTLY the allowed inputs (⛔ any `schema/*` import; drizzle-orm for `sql` only) ─────────
// A TypeScript-AST read of the import declarations (comments are not nodes). ⚠ A file scan alone would be vacuous for the TABLES (the
// module names none) — the live SQL-capture leg in the integration spec is what proves the tables; this pins the door they would come in by.
describe('Story 14.6 — AC3 (d)(1): the back-prove module imports only its allowed inputs', () => {
  const MODULE_PATH = fileURLToPath(new URL('../../src/member/vyawastha-shulk-back-prove.ts', import.meta.url));
  const ALLOWED: Record<string, { readonly names?: readonly string[]; readonly typeOnly?: boolean }> = {
    'node:crypto': { names: ['createHash'] },
    'drizzle-orm': { names: ['sql'] },
    '../canonical-json.js': { names: ['canonicalJsonStringify'] },
    '../db.js': { typeOnly: true },
    '../ids/index.js': { typeOnly: true },
    './membership-year.js': {},
    './read.js': { names: ['memberExists'] },
  };

  function importViolations(text: string): string[] {
    const sf = ts.createSourceFile('m.ts', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const out: string[] = [];
    const visit = (n: ts.Node): void => {
      if (ts.isImportDeclaration(n) && ts.isStringLiteral(n.moduleSpecifier)) {
        const spec = n.moduleSpecifier.text;
        const rule = ALLOWED[spec];
        const clause = n.importClause;
        const named = clause?.namedBindings && ts.isNamedImports(clause.namedBindings) ? clause.namedBindings.elements : [];
        const valueNames = named.filter((e) => !e.isTypeOnly && !clause?.isTypeOnly).map((e) => (e.propertyName ?? e.name).text);
        if (rule === undefined) out.push(`import ${spec}`);
        else {
          if (clause?.name || (clause?.namedBindings && ts.isNamespaceImport(clause.namedBindings))) out.push(`default/namespace ${spec}`);
          if (rule.typeOnly && valueNames.length > 0) out.push(`value import from ${spec}: ${valueNames.join(',')}`);
          if (rule.names) for (const v of valueNames) if (!rule.names.includes(v)) out.push(`${spec}: ${v}`);
        }
      }
      if (ts.isExportDeclaration(n) && n.moduleSpecifier) out.push(`re-export ${n.moduleSpecifier.getText()}`);
      if (ts.isCallExpression(n) && (n.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(n.expression) && n.expression.text === 'require'))) {
        out.push(`dynamic ${n.getText()}`);
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
    return out;
  }

  it('the module: zero violations, and every allowed specifier is actually imported (the list cannot rot)', () => {
    const text = readFileSync(MODULE_PATH, 'utf8');
    expect(importViolations(text)).toEqual([]);
    const sf = ts.createSourceFile('m.ts', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const specs = sf.statements.filter(ts.isImportDeclaration).map((d) => (d.moduleSpecifier as ts.StringLiteral).text);
    expect([...specs].sort()).toEqual(Object.keys(ALLOWED).sort());
  });

  it.each([
    ['a schema import', "import { vyawasthaShulkReceipts } from '../schema/vyawastha_shulk_receipts.js';"],
    ['a bank-date read', "import { getClaimFeeBankDate } from '../claim/fee-bank-date-read.js';"],
    ['a second drizzle helper', "import { sql, lte } from 'drizzle-orm';"],
    ['a value import of the db module', "import { withPariwarScope } from '../db.js';"],
    ['a namespace import', "import * as m from './membership-year.js';"],
    ['a dynamic import', "export const f = () => import('../schema/index.js');"],
    ['a renewal-status read', "import { getVyawasthaShulkStatus } from './renewal-read.js';"],
  ])('negative control: %s is a violation', (_n, src) => {
    expect(importViolations(src).length).toBeGreaterThan(0);
  });
});
