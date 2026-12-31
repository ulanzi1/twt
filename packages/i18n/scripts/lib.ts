// packages/i18n/scripts/lib.ts
//
// PURE verification core for the i18n parity gate (Story 2.1, AC3/AC5). Holds no
// filesystem/CI coupling so it is unit-testable in isolation — the lib-vs-check split
// of the 1.17 scripts/microcopy gate. The impure entry (check-parity.ts) reads the
// `locales/` tree off disk and calls `checkParity` here.
//
// Asserts the bilingual surface contract:
//   1. every key in en/<ns> has a non-empty hi/<ns> parity entry …
//   2. … for namespaces that are member-facing (the default) — they cannot ship a
//      string missing Hindi;
//   3. admin-facing namespaces may ship English-only (skipped).
//
// Story 2.8 (`2026-12-31-755` DL2) adds a second pure check, `checkLength`: a member-facing English text over 30 words
// needs a line, with its reason, in `long-texts.json`; and every line of that list must still be true. ⚠ It counts
// words, it does ⛔ judge clarity: that is the tone review (`docs/tone-review-checklist.md` §1).

import { resolveClassification } from '../src/classification.js';
import type { ClassificationConfig } from '../src/classification.js';

/** A locale's catalogs: namespace → (key → value). */
export type LocaleCatalogs = Record<string, Record<string, string>>;

/** Pure-core input: both locales' catalogs + the classification config. */
export interface ParityInput {
  en: LocaleCatalogs;
  hi: LocaleCatalogs;
  classification: ClassificationConfig;
}

/** A single parity violation, naming the offending file + key (AC5). */
export interface ParityFinding {
  file: string;
  namespace: string;
  key: string;
  message: string;
}

/**
 * Compare en/ against hi/ under the classification rules and return all parity
 * violations (empty array = clean). Pure: same input → same output, no I/O.
 */
export function checkParity(input: ParityInput): ParityFinding[] {
  const findings: ParityFinding[] = [];

  for (const [namespace, enCatalog] of Object.entries(input.en)) {
    // admin-facing namespaces may ship English-only (rule 3) — no parity requirement.
    if (resolveClassification(input.classification, namespace) === 'admin-facing') continue;

    const hiCatalog = input.hi[namespace] ?? {};
    for (const key of Object.keys(enCatalog)) {
      const hiValue = hiCatalog[key];
      if (hiValue === undefined || hiValue.trim() === '') {
        findings.push({
          file: `locales/hi/${namespace}.json`,
          namespace,
          key,
          message: `member-facing namespace '${namespace}' has key '${key}' in en/ but its Hindi parity entry is ${hiValue === undefined ? 'MISSING' : 'EMPTY'}`,
        });
      }
    }
  }

  return findings;
}

/** The most English words a member-facing text may have without a line in `long-texts.json` (Story 2.8, DL1 / DL2). */
export const MAX_WORDS = 30;

/** Where the list lives, as the finding names it. */
const LONG_TEXTS_PATH = 'packages/i18n/long-texts.json';

/** The list of long texts: `<namespace>:<key>` → why it stays long. */
export type LongTexts = Record<string, string>;

export interface LengthInput {
  en: LocaleCatalogs;
  classification: ClassificationConfig;
  longTexts: LongTexts;
}

/** Words = what stands between white space. */
export function countWords(value: string): number {
  const trimmed = value.trim();
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length;
}

/** Validate the parsed `long-texts.json`: an object of strings, or it throws. */
export function parseLongTexts(raw: unknown): LongTexts {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new Error('long-texts.json must be a JSON object of "<namespace>:<key>": "<reason>"');
  }
  for (const [id, reason] of Object.entries(raw)) {
    if (typeof reason !== 'string') throw new Error(`long-texts.json '${id}' must be a string, got ${typeof reason}`);
  }
  return raw as LongTexts;
}

/**
 * Story 2.8 (AC 2, 3) — a counted text over `MAX_WORDS` English words must be on the list; a line of the list must name a
 * counted text that is still over the limit, and give a reason. ⛔ Counted: `$` keys (developer notes) and admin-facing
 * namespaces. Pure, like `checkParity`.
 */
export function checkLength(input: LengthInput): ParityFinding[] {
  const findings: ParityFinding[] = [];
  const isCounted = (namespace: string, key: string): boolean =>
    !key.startsWith('$') && resolveClassification(input.classification, namespace) !== 'admin-facing';

  for (const [namespace, catalog] of Object.entries(input.en)) {
    for (const [key, value] of Object.entries(catalog)) {
      const count = countWords(value);
      if (count <= MAX_WORDS || !isCounted(namespace, key)) continue;
      if (Object.hasOwn(input.longTexts, `${namespace}:${key}`)) continue;
      findings.push({
        file: `locales/en/${namespace}.json`,
        namespace,
        key,
        message: `has ${count} English words (at most ${MAX_WORDS}) — make it shorter, or give it a line with its reason in ${LONG_TEXTS_PATH}`,
      });
    }
  }

  for (const [id, reason] of Object.entries(input.longTexts)) {
    const colon = id.indexOf(':');
    const namespace = id.slice(0, Math.max(colon, 0));
    const key = id.slice(colon + 1);
    const add = (message: string): void => void findings.push({ file: 'long-texts.json', namespace, key: id, message });

    if (reason.trim() === '') add('its reason is empty — say why this text stays long');

    const catalog = Object.hasOwn(input.en, namespace) ? input.en[namespace] : undefined;
    const value = catalog !== undefined && Object.hasOwn(catalog, key) ? catalog[key] : undefined;
    if (value === undefined) {
      add('the text no longer exists — remove the line');
    } else if (!isCounted(namespace, key)) {
      add('the text is not counted (a `$` key or an admin-facing namespace) — remove the line');
    } else if (countWords(value) <= MAX_WORDS) {
      add(`the text now has ${countWords(value)} English words (at most ${MAX_WORDS}) — remove the line`);
    }
  }

  return findings;
}

/** Render a finding as a single line naming file + key (AC5). */
export function formatFinding(f: ParityFinding): string {
  return `${f.file} :: key '${f.key}' — ${f.message}`;
}
