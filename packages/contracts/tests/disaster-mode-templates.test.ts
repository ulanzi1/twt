// The disaster-mode template-key registries — DB-free unit tests (Story 14.2, Task 1; AC5 (a), AC3).
//
// What these pin, and what they do ⛔:
//   1. The reminder registry is TOTAL over the four send days and each entry's `band` equals the shipped tone authority
//      (`selectToneGradientKey`) — the card / push coherence of Story 8.8's D2, extended to the window's registry.
//   2. Under DL8 C (`2026-12-17-599`) EVERY entry points at the EVERYDAY keys: a window changes ⛔ word a member reads until the
//      words follow-up (sprint row `14-2a-disaster-mode-member-words-switch-on`, gated on roster Row 71 (a)–(d)) re-points them.
//      This leg is EXPECTED to change in that follow-up — the re-point is then a visible diff here, ⛔ a silent one.
//   3. Every key either registry names exists in BOTH locale files (a typo would otherwise surface as a `t()` throw at send time).
//   ⛔ Proven here: the disaster WORDS (there are none yet), or that the jobs pick these registries. The second IS proven — by the
//   WIRING legs in `apps/jobs/tests/contribution-notify-triggers.test.ts` (Story 14.2 code review CR1-P2): they redirect a disaster
//   entry at another real key for one run, so the choice is observable although the words are equal (DL8 C). The first is `14-2a`'s.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import {
  CONTRIBUTION_LOOP_TEMPLATE_KEYS,
  CYCLE_OPEN_TEMPLATE_KEYS,
  DEADLINE_REMINDER_SEND_DAYS,
  DISASTER_MODE_CYCLE_OPEN_TEMPLATE_KEYS,
  DISASTER_MODE_REMINDER_TEMPLATE_KEYS,
  selectToneGradientKey,
} from '../src/alerts/index.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const localeFile = (locale: 'en' | 'hi'): Record<string, unknown> =>
  JSON.parse(readFileSync(path.resolve(here, `../../i18n/locales/${locale}/contribution.json`), 'utf8')) as Record<string, unknown>;

/** The locale files are FLAT (`"notify.cycle_open.body": "…"`), as `contribution-loop-templates.test.ts` reads them. */
function hasKey(tree: Record<string, unknown>, key: string): boolean {
  const value = tree[key];
  return typeof value === 'string' && value.length > 0;
}

describe('Story 14.2 AC5 (a) — the disaster reminder registry is total and coherent with the card', () => {
  it('has exactly the four send days', () => {
    expect(Object.keys(DISASTER_MODE_REMINDER_TEMPLATE_KEYS).map(Number).sort((a, b) => a - b)).toEqual([...DEADLINE_REMINDER_SEND_DAYS]);
  });

  for (const day of DEADLINE_REMINDER_SEND_DAYS) {
    it(`day ${String(day)}: band === selectToneGradientKey (the shipped 8.2 authority)`, () => {
      expect(DISASTER_MODE_REMINDER_TEMPLATE_KEYS[day].band).toBe(selectToneGradientKey(day));
    });
  }
});

describe('Story 14.2 DL8 C — every disaster entry points at the EVERYDAY keys until the words follow-up', () => {
  it('the cycle-open registry is the everyday one, key for key', () => {
    expect(DISASTER_MODE_CYCLE_OPEN_TEMPLATE_KEYS).toEqual(CYCLE_OPEN_TEMPLATE_KEYS);
  });

  for (const day of DEADLINE_REMINDER_SEND_DAYS) {
    it(`day ${String(day)}: the reminder entry is the everyday one`, () => {
      expect(DISASTER_MODE_REMINDER_TEMPLATE_KEYS[day]).toEqual(CONTRIBUTION_LOOP_TEMPLATE_KEYS[day]);
    });
  }
});

describe('Story 14.2 — every key the disaster registries name exists in both locale files', () => {
  const keys = [
    DISASTER_MODE_CYCLE_OPEN_TEMPLATE_KEYS.titleKey,
    DISASTER_MODE_CYCLE_OPEN_TEMPLATE_KEYS.bodyKey,
    ...DEADLINE_REMINDER_SEND_DAYS.flatMap((d) => [
      DISASTER_MODE_REMINDER_TEMPLATE_KEYS[d].subjectKey,
      DISASTER_MODE_REMINDER_TEMPLATE_KEYS[d].displayKey,
    ]),
  ];
  for (const locale of ['en', 'hi'] as const) {
    it(`${locale}: all ${String(keys.length)} keys resolve to a string`, () => {
      const tree = localeFile(locale);
      expect(keys.filter((k) => !hasKey(tree, k))).toEqual([]);
    });
  }
});
