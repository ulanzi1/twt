// The `<StatCardStrip>` presenter — Story 11b.7 (Task 6; AC6).
//
// Pure unit tests (nothing to mock). It asserts: the view-model shape (keys passed through, generic
// keys from the module's own catalogue, raw integers out); the 2–6 card range; the corrupt-figure
// throws; and the ANTI-WIDENING block — the `pool-progress` `Record<keyof …Input, true>` precedent,
// which `tsc` checks (the tests are in the package's tsconfig) and which the runtime assertions mirror.

import { describe, expect, it } from 'vitest';

import {
  STAT_CARD_STRIP_KEYS,
  STAT_CARD_STRIP_MAX_CARDS,
  STAT_CARD_STRIP_MIN_CARDS,
  deriveStatCardStripViewModel,
  type StatCardInput,
  type StatCardStripInput,
  type StatCardStripViewModel,
  type StatCardValue,
  type StatCardViewModel,
} from '../../src/index.js';

const card = (id: string, value: StatCardInput['value']): StatCardInput => ({
  id,
  labelKey: `label.${id}`,
  value,
});

const input = (cards: StatCardInput[]): StatCardStripInput => ({
  headingKey: 'heading.key',
  cards,
  asOf: '2026-12-19T06:30:00.000Z',
});

describe('deriveStatCardStripViewModel — the view-model', () => {
  it('passes the surface keys through, emits the GENERIC keys from its own catalogue, and formats nothing', () => {
    const vm = deriveStatCardStripViewModel(
      input([
        card('a', { kind: 'count', n: 1234567 }),
        card('b', { kind: 'inr', amount: 1945000 }),
        card('c', { kind: 'unavailable', noteKey: 'note.c' }),
      ]),
    );
    expect(vm).toEqual<StatCardStripViewModel>({
      headingKey: 'heading.key',
      cards: [
        { id: 'a', labelKey: 'label.a', value: { kind: 'count', n: 1234567 } },
        { id: 'b', labelKey: 'label.b', value: { kind: 'inr', amount: 1945000 } },
        { id: 'c', labelKey: 'label.c', value: { kind: 'unavailable', noteKey: 'note.c' } },
      ],
      asOf: '2026-12-19T06:30:00.000Z',
      unavailableValueKey: STAT_CARD_STRIP_KEYS.unavailableValue,
      timestampKey: STAT_CARD_STRIP_KEYS.timestamp,
    });
    // Raw integers — ⛔ no grouping, no currency sign, no string.
    expect(typeof (vm.cards[0]!.value as { n: number }).n).toBe('number');
  });

  it('a zero is a real value (0 count, ₹0) — distinct from `unavailable`', () => {
    const vm = deriveStatCardStripViewModel(
      input([card('a', { kind: 'count', n: 0 }), card('b', { kind: 'inr', amount: 0 })]),
    );
    expect(vm.cards.map((c) => c.value)).toEqual([
      { kind: 'count', n: 0 },
      { kind: 'inr', amount: 0 },
    ]);
  });

  it('is deterministic — same input, same output', () => {
    const i = input([card('a', { kind: 'count', n: 3 }), card('b', { kind: 'count', n: 4 })]);
    expect(deriveStatCardStripViewModel(i)).toEqual(deriveStatCardStripViewModel(i));
  });

  it('the four generic keys are distinct, non-empty strings', () => {
    const keys = Object.values(STAT_CARD_STRIP_KEYS);
    expect(keys).toHaveLength(4);
    expect(new Set(keys).size).toBe(4);
    for (const k of keys) expect(k.length).toBeGreaterThan(0);
  });
});

describe('deriveStatCardStripViewModel — the 2–6 card range (UX component spec)', () => {
  it('pins the range at 2 and 6', () => {
    expect(STAT_CARD_STRIP_MIN_CARDS).toBe(2);
    expect(STAT_CARD_STRIP_MAX_CARDS).toBe(6);
  });

  it('throws on 0, 1 and 7 cards; accepts 2 and 6', () => {
    const many = (k: number): StatCardInput[] =>
      Array.from({ length: k }, (_, i) => card(`c${String(i)}`, { kind: 'count', n: i }));
    expect(() => deriveStatCardStripViewModel(input(many(0)))).toThrow(/2–6 cards/);
    expect(() => deriveStatCardStripViewModel(input(many(1)))).toThrow(/2–6 cards/);
    expect(() => deriveStatCardStripViewModel(input(many(7)))).toThrow(/2–6 cards/);
    expect(deriveStatCardStripViewModel(input(many(2))).cards).toHaveLength(2);
    expect(deriveStatCardStripViewModel(input(many(6))).cards).toHaveLength(6);
  });
});

describe('deriveStatCardStripViewModel — a corrupt figure SURFACES, never renders', () => {
  const ok = card('ok', { kind: 'count', n: 1 });
  for (const bad of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1]) {
    it(`throws on a count of ${String(bad)}`, () => {
      expect(() =>
        deriveStatCardStripViewModel(input([ok, card('x', { kind: 'count', n: bad })])),
      ).toThrow(/non-negative finite integer/);
    });
    it(`throws on an amount of ${String(bad)}`, () => {
      expect(() =>
        deriveStatCardStripViewModel(input([ok, card('x', { kind: 'inr', amount: bad })])),
      ).toThrow(/non-negative finite integer/);
    });
  }
});

describe('ANTI-WIDENING — the input carries finished figures only (AC6)', () => {
  // The compile-half teeth (`tsc` over tests/): adding a field to an input type breaks the literal
  // (a missing key); removing one breaks it (an excess key).
  const STRIP_INPUT_KEYS: Record<keyof StatCardStripInput, true> = {
    headingKey: true,
    cards: true,
    asOf: true,
  };
  const CARD_INPUT_KEYS: Record<keyof StatCardInput, true> = {
    id: true,
    labelKey: true,
    value: true,
  };
  const CARD_VM_KEYS: Record<keyof StatCardViewModel, true> = {
    id: true,
    labelKey: true,
    value: true,
  };
  const STRIP_VM_KEYS: Record<keyof StatCardStripViewModel, true> = {
    headingKey: true,
    cards: true,
    asOf: true,
    unavailableValueKey: true,
    timestampKey: true,
  };
  // `keyof` over the `StatCardValue` UNION yields only `kind`, so the top-level pins above cannot see
  // a field added to one arm (a `fixedAmount` on `inr`). Pin each arm on its own.
  const COUNT_ARM_KEYS: Record<keyof Extract<StatCardValue, { kind: 'count' }>, true> = {
    kind: true,
    n: true,
  };
  const INR_ARM_KEYS: Record<keyof Extract<StatCardValue, { kind: 'inr' }>, true> = {
    kind: true,
    amount: true,
  };
  const UNAVAILABLE_ARM_KEYS: Record<keyof Extract<StatCardValue, { kind: 'unavailable' }>, true> = {
    kind: true,
    noteKey: true,
  };

  const BANNED = [
    'fixedAmount',
    'rosterSize',
    'target',
    'percentage',
    'attested',
    'pending',
    'yellow',
    'projected',
  ];
  const banned = (key: string): boolean =>
    BANNED.some((b) => key.toLowerCase().startsWith(b.toLowerCase()));

  it('the strip input is EXACTLY { headingKey, cards, asOf }', () => {
    expect(Object.keys(STRIP_INPUT_KEYS).sort()).toEqual(['asOf', 'cards', 'headingKey']);
  });

  it('a card input is EXACTLY { id, labelKey, value }', () => {
    expect(Object.keys(CARD_INPUT_KEYS).sort()).toEqual(['id', 'labelKey', 'value']);
  });

  it('each card-value arm is EXACTLY its kind plus one figure (or the note key)', () => {
    expect(Object.keys(COUNT_ARM_KEYS).sort()).toEqual(['kind', 'n']);
    expect(Object.keys(INR_ARM_KEYS).sort()).toEqual(['amount', 'kind']);
    expect(Object.keys(UNAVAILABLE_ARM_KEYS).sort()).toEqual(['kind', 'noteKey']);
  });

  it('⛔ no input or view-model key is a denominator, ratio, per-unit or non-final operand', () => {
    const all = [
      ...Object.keys(STRIP_INPUT_KEYS),
      ...Object.keys(CARD_INPUT_KEYS),
      ...Object.keys(CARD_VM_KEYS),
      ...Object.keys(STRIP_VM_KEYS),
      ...Object.keys(COUNT_ARM_KEYS),
      ...Object.keys(INR_ARM_KEYS),
      ...Object.keys(UNAVAILABLE_ARM_KEYS),
    ];
    expect(all.filter(banned)).toEqual([]);
    // The banned-name matcher really matches its targets (not vacuous).
    expect(['fixedAmount', 'targetInr', 'percentageDone', 'attestedCount', 'pendingTotal'].every(banned)).toBe(
      true,
    );
  });

  it('a card value is one of exactly three kinds, each carrying ONE figure or a note key', () => {
    const shapes = [
      { kind: 'count', n: 1 },
      { kind: 'inr', amount: 1 },
      { kind: 'unavailable', noteKey: 'k' },
    ] as const;
    for (const v of shapes) {
      const vm = deriveStatCardStripViewModel(input([card('a', v), card('b', v)]));
      expect(Object.keys(vm.cards[0]!.value).sort()).toEqual(Object.keys(v).sort());
    }
  });

  it('extra properties smuggled onto an input are DROPPED, never passed through', () => {
    const smuggled = {
      ...input([card('a', { kind: 'count', n: 1 }), card('b', { kind: 'count', n: 2 })]),
      target: 100,
    } as StatCardStripInput;
    const withCardExtra = {
      ...smuggled,
      cards: [{ ...card('a', { kind: 'count', n: 1 }), percentage: 50 }, card('b', { kind: 'inr', amount: 5 })],
    } as StatCardStripInput;
    const vm = deriveStatCardStripViewModel(withCardExtra);
    expect(vm).not.toHaveProperty('target');
    expect(vm.cards[0]).not.toHaveProperty('percentage');
  });
});
