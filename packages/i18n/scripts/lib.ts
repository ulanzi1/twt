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

//
// Story 6.44 (`2026-12-16-596` Q3 B; `2026-12-31-768` DL12) adds a third, `checkFamilyWord`: a member-facing text says "request for support" / "सहायता का अनुरोध",
// ⛔ "claim" / "दावा", or it has a line with its reason in `claim-word-exceptions.json`. ⚠ It finds a word, it does ⛔ judge a sentence.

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

/** Validate a parsed list of texts and reasons: an object of strings, or it throws. */
function parseReasons(raw: unknown, file: string): Record<string, string> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new Error(`${file} must be a JSON object of "<namespace>:<key>": "<reason>"`);
  }
  for (const [id, reason] of Object.entries(raw)) {
    if (typeof reason !== 'string') throw new Error(`${file} '${id}' must be a string, got ${typeof reason}`);
  }
  return raw as Record<string, string>;
}

/** Validate the parsed `long-texts.json`. */
export const parseLongTexts = (raw: unknown): LongTexts => parseReasons(raw, 'long-texts.json');

/** Is this text one a member or a family reads? ⛔ `$` keys (developer notes), ⛔ admin-facing namespaces. */
const isMemberText = (classification: ClassificationConfig, namespace: string, key: string): boolean =>
  !key.startsWith('$') && resolveClassification(classification, namespace) !== 'admin-facing';

/** `<namespace>:<key>` and the text it names, if there is one. ⛔ An inherited object name (`constructor`) is found by accident. */
function lookUp(catalogs: LocaleCatalogs, id: string): { namespace: string; key: string; value: string | undefined } {
  const colon = id.indexOf(':');
  const namespace = id.slice(0, Math.max(colon, 0));
  const key = id.slice(colon + 1);
  const catalog = Object.hasOwn(catalogs, namespace) ? catalogs[namespace] : undefined;
  return { namespace, key, value: catalog !== undefined && Object.hasOwn(catalog, key) ? catalog[key] : undefined };
}

/**
 * Story 2.8 (AC 2, 3) — a counted text over `MAX_WORDS` English words must be on the list; a line of the list must name a
 * counted text that is still over the limit, and give a reason. ⛔ Counted: `$` keys (developer notes) and admin-facing
 * namespaces. Pure, like `checkParity`.
 */
export function checkLength(input: LengthInput): ParityFinding[] {
  const findings: ParityFinding[] = [];
  const isCounted = (namespace: string, key: string): boolean => isMemberText(input.classification, namespace, key);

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
    const { namespace, key, value } = lookUp(input.en, id);
    const add = (message: string): void => void findings.push({ file: 'long-texts.json', namespace, key: id, message });

    if (reason.trim() === '') add('its reason is empty — say why this text stays long');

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

/** The exceptions: `<namespace>:<key>` → why this text still says "claim". */
export type ClaimWordExceptions = Record<string, string>;

/** Validate the parsed `claim-word-exceptions.json`. */
export const parseClaimWordExceptions = (raw: unknown): ClaimWordExceptions => parseReasons(raw, 'claim-word-exceptions.json');

export interface FamilyWordInput extends ParityInput {
  exceptions: ClaimWordExceptions;
}

/**
 * The word a family does ⛔ read. English: a word that STARTS with "claim" (claims, claimant; ⛔ "reclaim"). Hindi: दावा, दावे, दावों and what is built on them (दावेदार).
 * "क्लेम" is the same word in Hindi letters. BOTH patterns read BOTH languages: an English word can stand in a Hindi text.
 * ⚠ In JavaScript `\b` knows ASCII letters only, so `/\bदावा\b/` never matches: the Hindi side says itself that ⛔ letter or vowel sign stands before the word ("पैदावार").
 */
const FAMILY_WORD = /\bclaim|(?<![\p{L}\p{M}])(?:दाव(?:ा|े|ों)|क्लेम)/iu;
/** What the check finds. Some Hindi keyboards put an invisible joiner inside a word: it is taken out first. */
const saysFamilyWord = (text: string): string | null => FAMILY_WORD.exec(text.replace(/[\u200C\u200D]/g, ''))?.[0] ?? null;

/**
 * Story 6.44 (AC10, AC14) — a member-facing text OF THE LOCALE FILES that says "claim" / "दावा" must have a line in the exceptions; a line there must name such a text, that still says it, and
 * give a reason. ⛔ Read here: a text that stands elsewhere (a constant in code, a seed, `deferred-work.md` `6.44-D9`). Pure, like `checkParity`.
 */
export function checkFamilyWord(input: FamilyWordInput): ParityFinding[] {
  const findings: ParityFinding[] = [];
  const locales = ['en', 'hi'] as const;

  for (const locale of locales) {
    for (const [namespace, catalog] of Object.entries(input[locale])) {
      for (const [key, value] of Object.entries(catalog)) {
        const found = saysFamilyWord(value);
        if (found === null || !isMemberText(input.classification, namespace, key)) continue;
        if (Object.hasOwn(input.exceptions, `${namespace}:${key}`)) continue;
        findings.push({
          file: `locales/${locale}/${namespace}.json`,
          namespace,
          key,
          message:
            `says '${found}' — a family reads "request for support" / "सहायता का अनुरोध" (after the first mention "request" / "अनुरोध"), ` +
            'or give it a line with its reason in packages/i18n/claim-word-exceptions.json',
        });
      }
    }
  }

  for (const [id, reason] of Object.entries(input.exceptions)) {
    const texts = locales.map((locale) => ({ locale, ...lookUp(input[locale], id) }));
    const { namespace, key } = texts[0]!;
    const add = (message: string): void => void findings.push({ file: 'claim-word-exceptions.json', namespace, key: id, message });

    if (reason.trim() === '') add('its reason is empty — say why this text keeps the word');
    if (texts.every((t) => t.value === undefined)) {
      add('the text no longer exists — remove the line');
    } else if (!isMemberText(input.classification, namespace, key)) {
      add('the text is not checked (a `$` key or an admin-facing namespace) — remove the line');
    } else if (!texts.some((t) => t.value !== undefined && saysFamilyWord(t.value) !== null)) {
      add('the text no longer says the word, in either language — remove the line');
    }
  }

  return findings;
}

/** Render a finding as a single line naming file + key (AC5). */
export function formatFinding(f: ParityFinding): string {
  return `${f.file} :: key '${f.key}' — ${f.message}`;
}
