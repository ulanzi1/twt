// ⭐ EVERY LOCALE DOMAIN ON DISK IS REGISTERED IN THE CATALOG — Story 11a.3 (Task 11; AC9).
//
// ── ⛔ THE GAP THIS CLOSES, AND THE DEFECT THAT PROVED IT REAL ──────────────────────────────────
// `catalog.ts` registers domains BY HAND (deliberately — no magic glob, so the registry is
// reviewable). The parity gate (`scripts/check-parity.ts`) walks the `locales/` DIRECTORY.
// ⇒ THE TWO NEVER MEET: a domain whose `{en,hi}.json` pair exists but whose registry lines were
// forgotten passes `i18n:check-parity` GREEN, while every `t()` call against it THROWS
// `[i18n] unknown namespace '<domain>'` at runtime.
//
// ⛔ THAT IS NOT HYPOTHETICAL. Story 11a.2 added `locales/{en,hi}/members.json` and shipped
// `members.astro` calling `t(..., { namespace: 'members' })` — but never registered `members`.
// `/members` therefore threw on EVERY REQUEST on `main`, with a green parity gate, and ⛔ no test
// caught it: every test hand-built a `MembersLabels` fixture and bypassed the resolver entirely.
// (It is the SECOND defect of exactly this shape on the same page — the first was `{{max}}` vs the
// single-brace `{max}` token. Both were fixture blind spots, ⛔ neither was a logic error.)
//
// ⭐ FIXING THE INSTANCE IS NOT ENOUGH — this file mechanizes the INVARIANT, so the next domain
// added without its registry lines fails here instead of in production
// ([[feedback_gate_scope_semantic_coverage]]: complete only when an invariant MEANINGFULLY covers
// the new surface).

import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { getCatalog, KNOWN_NAMESPACES } from '../src/catalog.js';
import { LOCALES } from '../src/locale.js';

const here = dirname(fileURLToPath(import.meta.url));
const LOCALES_DIR = join(here, '../locales');

/** The domains present on disk for a locale, derived from the filenames. */
function domainsOnDisk(locale: string): string[] {
  return readdirSync(join(LOCALES_DIR, locale))
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.replace(/\.json$/, ''))
    .sort();
}

describe('⭐ catalog registration — the registry and the filesystem cannot drift', () => {
  it('the scan is NON-VACUOUS — it finds a real set of domains on disk', () => {
    // The 1.13 "inert guard" lesson: a scanner with nothing to scan reports green.
    expect(domainsOnDisk('en').length).toBeGreaterThan(5);
  });

  for (const locale of LOCALES) {
    it(`[${locale}] ⛔ EVERY domain file on disk is REGISTERED in the catalog`, () => {
      const unregistered = domainsOnDisk(locale).filter(
        (d) => getCatalog(locale, d) === undefined,
      );
      expect(
        unregistered,
        `these locale files exist but are NOT registered in catalog.ts — every t() call against ` +
          `them THROWS at runtime while the parity gate stays green: ${unregistered.join(', ')}`,
      ).toEqual([]);
    });

    it(`[${locale}] ⛔ every REGISTERED namespace resolves to a real, non-empty catalog`, () => {
      // The other drift direction: a registry entry whose file was deleted or emptied.
      for (const ns of KNOWN_NAMESPACES) {
        const catalog = getCatalog(locale, ns);
        expect(catalog, `${locale}/${ns} is registered but resolves to nothing`).toBeDefined();
        expect(Object.keys(catalog ?? {}).length, `${locale}/${ns} is empty`).toBeGreaterThan(0);
      }
    });
  }

  it('KNOWN_NAMESPACES agrees with the registry itself — ⛔ not a hand-maintained second list', () => {
    // ⚠ `KNOWN_NAMESPACES` is a separate literal from the `catalogs` map, so it can drift from the
    // thing it claims to describe. Asserting the two against each other is what stops that.
    for (const ns of KNOWN_NAMESPACES) {
      expect(getCatalog('en', ns), `KNOWN_NAMESPACES lists '${ns}' but en has no catalog`).toBeDefined();
    }
    for (const domain of domainsOnDisk('en')) {
      expect(
        KNOWN_NAMESPACES,
        `'${domain}' has a catalog but is missing from KNOWN_NAMESPACES`,
      ).toContain(domain);
    }
  });

  it('⭐ the `members` domain specifically resolves — the defect this file was written for', () => {
    // ⛔ A named regression guard for the flagship public surface. Story 11a.3's page cannot render
    // without this, and it was broken on `main` when that story began.
    for (const locale of LOCALES) {
      expect(getCatalog(locale, 'members')?.['page_title']).toBeTruthy();
    }
  });

  it('Story 13.3a — the `field_worker_app` namespace resolves a REAL key, and carries the Panel’s ratified refusal line verbatim', () => {
    for (const locale of LOCALES) {
      expect(getCatalog(locale, 'field_worker_app')?.['home.code_label']).toBeTruthy();
    }
    expect(getCatalog('en', 'field_worker_app')?.['refused.line']).toBe('You cannot sign in. Please ask your District Admin.');
    expect(getCatalog('hi', 'field_worker_app')?.['refused.line']).toBe(
      String.fromCodePoint(
        ...[0x0906, 0x092a, 0x0020, 0x0932, 0x0949, 0x0917, 0x0020, 0x0907, 0x0928, 0x0020, 0x0928, 0x0939, 0x0940, 0x0902, 0x0020, 0x0915,
          0x0930, 0x0020, 0x0938, 0x0915, 0x0924, 0x0947, 0x0964, 0x0020, 0x0915, 0x0943, 0x092a, 0x092f, 0x093e, 0x0020, 0x0905, 0x092a,
          0x0928, 0x0947, 0x0020, 0x091c, 0x093c, 0x093f, 0x0932, 0x093e, 0x0020, 0x090f, 0x0921, 0x092e, 0x093f, 0x0928, 0x0020, 0x0938,
          0x0947, 0x0020, 0x092a, 0x0942, 0x091b, 0x0947, 0x0902, 0x0964],
      ),
    );
  });

  // Story 13.3d (Task 7.3; AC10; I11) — the Panel's RATIFIED joining line (`2026-12-07-559`, the joining pair), English as a literal and
  // Hindi by CODE POINT (derived from the decision log's text, ⛔ typed); and the screen's back button: the SAME words as 13.3a's
  // `refused.back` (which BigDev read), in both languages, so the two sources cannot drift. (`auth.terminated_back` — "Back to login" — is a
  // different wording on purpose and is NOT reused.)
  it('Story 13.3d — the ratified joining line (English and Hindi) and the back key equal to `refused.back`', () => {
    expect(getCatalog('en', 'common')?.['auth.field_worker_number_line']).toBe(
      'This number belongs to a field worker. To join as a member, please use a different mobile number.',
    );
    expect(getCatalog('hi', 'common')?.['auth.field_worker_number_line']).toBe(
      String.fromCodePoint(
        ...[0x092f, 0x0939, 0x0020, 0x0928, 0x0902, 0x092c, 0x0930, 0x0020, 0x090f, 0x0915, 0x0020, 0x092b, 0x0940, 0x0932, 0x094d, 0x0921,
          0x0020, 0x0935, 0x0930, 0x094d, 0x0915, 0x0930, 0x0020, 0x0915, 0x093e, 0x0020, 0x0939, 0x0948, 0x0964, 0x0020, 0x0938, 0x0926,
          0x0938, 0x094d, 0x092f, 0x0020, 0x092c, 0x0928, 0x0928, 0x0947, 0x0020, 0x0915, 0x0947, 0x0020, 0x0932, 0x093f, 0x090f, 0x0020,
          0x0915, 0x0943, 0x092a, 0x092f, 0x093e, 0x0020, 0x0915, 0x094b, 0x0908, 0x0020, 0x0926, 0x0942, 0x0938, 0x0930, 0x093e, 0x0020,
          0x092e, 0x094b, 0x092c, 0x093e, 0x0907, 0x0932, 0x0020, 0x0928, 0x0902, 0x092c, 0x0930, 0x0020, 0x0907, 0x0938, 0x094d, 0x0924,
          0x0947, 0x092e, 0x093e, 0x0932, 0x0020, 0x0915, 0x0930, 0x0947, 0x0902, 0x0964],
      ),
    );
    for (const locale of LOCALES) {
      expect(getCatalog(locale, 'common')?.['auth.field_worker_number_back'], locale).toBe(getCatalog(locale, 'field_worker_app')?.['refused.back']);
      expect(getCatalog(locale, 'common')?.['auth.field_worker_number_back'], locale).toBeTruthy();
    }
  });

  // Story 13.3b (Task 5.1; AC11) — the SEVEN step and fee strings the Panel RULED (`2026-12-06-555` item 1, accepted as put — English and
  // Hindi), each a WHOLE string (the ruled "yes / not yet" pairs split into their two lines — recorded in `-563`). Hindi pinned by CODE
  // POINT (TR13 — a Unicode escape lands raw; जाँच = U+091C U+093E U+0901 U+091A).
  // Story 13.3f (AC6) — EDITED BY NAME: the two first-contribution strings left the worker's app (`-578` Q2 C); five remain here and
  // the removed keys are asserted ABSENT below.
  it('Story 13.3b — the five ruled step and fee strings still shown, English and Hindi, byte for byte', () => {
    const RULED: Array<[string, string, number[]]> = [
      ['people.identity_yes', 'Identity checked: yes', [0x092a, 0x0939, 0x091a, 0x093e, 0x0928, 0x0020, 0x0915, 0x0940, 0x0020, 0x091c, 0x093e, 0x0901, 0x091a, 0x003a, 0x0020, 0x0939, 0x094b, 0x0020, 0x0917, 0x0908]],
      ['people.identity_not_yet', 'Identity checked: not yet', [0x092a, 0x0939, 0x091a, 0x093e, 0x0928, 0x0020, 0x0915, 0x0940, 0x0020, 0x091c, 0x093e, 0x0901, 0x091a, 0x003a, 0x0020, 0x0905, 0x092d, 0x0940, 0x0020, 0x0928, 0x0939, 0x0940, 0x0902]],
      ['people.fee_paid', 'Fee: paid', [0x0938, 0x0926, 0x0938, 0x094d, 0x092f, 0x0924, 0x093e, 0x0020, 0x0936, 0x0941, 0x0932, 0x094d, 0x0915, 0x003a, 0x0020, 0x092d, 0x0941, 0x0917, 0x0924, 0x093e, 0x0928, 0x0020, 0x0939, 0x094b, 0x0020, 0x0917, 0x092f, 0x093e]],
      ['people.fee_not_paid', 'Fee: not paid', [0x0938, 0x0926, 0x0938, 0x094d, 0x092f, 0x0924, 0x093e, 0x0020, 0x0936, 0x0941, 0x0932, 0x094d, 0x0915, 0x003a, 0x0020, 0x092d, 0x0941, 0x0917, 0x0924, 0x093e, 0x0928, 0x0020, 0x0928, 0x0939, 0x0940, 0x0902, 0x0020, 0x0939, 0x0941, 0x0906]],
      ['people.fee_not_paid_optional', 'Fee: not paid (optional)', [0x0938, 0x0926, 0x0938, 0x094d, 0x092f, 0x0924, 0x093e, 0x0020, 0x0936, 0x0941, 0x0932, 0x094d, 0x0915, 0x003a, 0x0020, 0x092d, 0x0941, 0x0917, 0x0924, 0x093e, 0x0928, 0x0020, 0x0928, 0x0939, 0x0940, 0x0902, 0x0020, 0x0939, 0x0941, 0x0906, 0x0020, 0x0028, 0x0935, 0x0948, 0x0915, 0x0932, 0x094d, 0x092a, 0x093f, 0x0915, 0x0029]],
    ];
    for (const [key, english, hindi] of RULED) {
      expect(getCatalog('en', 'field_worker_app')?.[key], key).toBe(english);
      expect(getCatalog('hi', 'field_worker_app')?.[key], key).toBe(String.fromCodePoint(...hindi));
    }
    // जाँच — the chandrabindu form the ruling used (⛔ जांच with an anusvara).
    expect(getCatalog('hi', 'field_worker_app')?.['people.identity_yes']).toContain(String.fromCodePoint(0x091c, 0x093e, 0x0901, 0x091a));
  });

  // Story 13.3f (AC6) — the joining checklist's NEW strings, each a WHOLE key per value: `-579` Q1 A's step pairs (split into their two
  // lines, as 13.3b split `-555`'s), Q3 A's two identity lines, `-580`'s fourth, Q4 A's countdown with DL5's singular inflection, and the
  // COMPOSED `(optional)` Hindi as BigDev read it (Task 0.2, "Hindi is ok"). Hindi by CODE POINT (TR13); the English dash is U+2014 built
  // with `fromCodePoint` (a written escape lands raw); फ़ is U+092B U+093C (⛔ the precomposed U+095E); `{n}` single-brace (`resolver.ts`).
  it('Story 13.3f — the checklist strings, English and Hindi, byte for byte; the three removed keys absent from BOTH catalogs', () => {
    const DASH = String.fromCodePoint(0x2014);
    const RULED: Array<[string, string, number[]]> = [
      ['people.terms_yes', "Terms accepted: yes", [0x0936, 0x0930, 0x094d, 0x0924, 0x0947, 0x0902, 0x0020, 0x0938, 0x094d, 0x0935, 0x0940, 0x0915, 0x093e, 0x0930, 0x0020, 0x0915, 0x0940, 0x0902, 0x003a, 0x0020, 0x0939, 0x093e, 0x0901]],
      ['people.terms_not_yet', "Terms accepted: not yet", [0x0936, 0x0930, 0x094d, 0x0924, 0x0947, 0x0902, 0x0020, 0x0938, 0x094d, 0x0935, 0x0940, 0x0915, 0x093e, 0x0930, 0x0020, 0x0915, 0x0940, 0x0902, 0x003a, 0x0020, 0x0905, 0x092d, 0x0940, 0x0020, 0x0928, 0x0939, 0x0940, 0x0902]],
      ['people.identity_waiting_for_check', "Identity checked: waiting for the Trust's check", [0x092a, 0x0939, 0x091a, 0x093e, 0x0928, 0x0020, 0x0915, 0x0940, 0x0020, 0x091c, 0x093e, 0x0901, 0x091a, 0x003a, 0x0020, 0x091f, 0x094d, 0x0930, 0x0938, 0x094d, 0x091f, 0x0020, 0x0915, 0x0940, 0x0020, 0x091c, 0x093e, 0x0901, 0x091a, 0x0020, 0x092c, 0x093e, 0x0915, 0x0940, 0x0020, 0x0939, 0x0948]],
      ['people.identity_new_photos_needed', "Identity checked: new photos needed", [0x092a, 0x0939, 0x091a, 0x093e, 0x0928, 0x0020, 0x0915, 0x0940, 0x0020, 0x091c, 0x093e, 0x0901, 0x091a, 0x003a, 0x0020, 0x0928, 0x0908, 0x0020, 0x092b, 0x093c, 0x094b, 0x091f, 0x094b, 0x0020, 0x092d, 0x0947, 0x091c, 0x0928, 0x0940, 0x0020, 0x0939, 0x0948, 0x0902]],
      ['people.identity_could_not_confirm', "Identity checked: the Trust could not confirm it yet", [0x092a, 0x0939, 0x091a, 0x093e, 0x0928, 0x0020, 0x0915, 0x0940, 0x0020, 0x091c, 0x093e, 0x0901, 0x091a, 0x003a, 0x0020, 0x091f, 0x094d, 0x0930, 0x0938, 0x094d, 0x091f, 0x0020, 0x0905, 0x092d, 0x0940, 0x0020, 0x092a, 0x0941, 0x0937, 0x094d, 0x091f, 0x093f, 0x0020, 0x0928, 0x0939, 0x0940, 0x0902, 0x0020, 0x0915, 0x0930, 0x0020, 0x0938, 0x0915, 0x093e]],
      ['people.workplace_yes', "Workplace given: yes", [0x0915, 0x093e, 0x0930, 0x094d, 0x092f, 0x0938, 0x094d, 0x0925, 0x0932, 0x0020, 0x092c, 0x0924, 0x093e, 0x092f, 0x093e, 0x003a, 0x0020, 0x0939, 0x093e, 0x0901]],
      ['people.workplace_not_yet', "Workplace given: not yet", [0x0915, 0x093e, 0x0930, 0x094d, 0x092f, 0x0938, 0x094d, 0x0925, 0x0932, 0x0020, 0x092c, 0x0924, 0x093e, 0x092f, 0x093e, 0x003a, 0x0020, 0x0905, 0x092d, 0x0940, 0x0020, 0x0928, 0x0939, 0x0940, 0x0902]],
      ['people.nominees_yes', "Nominees given: yes", [0x0928, 0x0949, 0x092e, 0x093f, 0x0928, 0x0940, 0x0020, 0x092c, 0x0924, 0x093e, 0x090f, 0x003a, 0x0020, 0x0939, 0x093e, 0x0901]],
      ['people.nominees_not_yet', "Nominees given: not yet", [0x0928, 0x0949, 0x092e, 0x093f, 0x0928, 0x0940, 0x0020, 0x092c, 0x0924, 0x093e, 0x090f, 0x003a, 0x0020, 0x0905, 0x092d, 0x0940, 0x0020, 0x0928, 0x0939, 0x0940, 0x0902]],
      ['people.health_form_yes', "Health form filled (they fill it themselves): yes", [0x0938, 0x094d, 0x0935, 0x093e, 0x0938, 0x094d, 0x0925, 0x094d, 0x092f, 0x0020, 0x092b, 0x093c, 0x0949, 0x0930, 0x094d, 0x092e, 0x0020, 0x092d, 0x0930, 0x093e, 0x0020, 0x0028, 0x0935, 0x094d, 0x092f, 0x0915, 0x094d, 0x0924, 0x093f, 0x0020, 0x0938, 0x094d, 0x0935, 0x092f, 0x0902, 0x0020, 0x092d, 0x0930, 0x0924, 0x0947, 0x0020, 0x0939, 0x0948, 0x0902, 0x0029, 0x003a, 0x0020, 0x0939, 0x093e, 0x0901]],
      ['people.health_form_not_yet', "Health form filled (they fill it themselves): not yet", [0x0938, 0x094d, 0x0935, 0x093e, 0x0938, 0x094d, 0x0925, 0x094d, 0x092f, 0x0020, 0x092b, 0x093c, 0x0949, 0x0930, 0x094d, 0x092e, 0x0020, 0x092d, 0x0930, 0x093e, 0x0020, 0x0028, 0x0935, 0x094d, 0x092f, 0x0915, 0x094d, 0x0924, 0x093f, 0x0020, 0x0938, 0x094d, 0x0935, 0x092f, 0x0902, 0x0020, 0x092d, 0x0930, 0x0924, 0x0947, 0x0020, 0x0939, 0x0948, 0x0902, 0x0029, 0x003a, 0x0020, 0x0905, 0x092d, 0x0940, 0x0020, 0x0928, 0x0939, 0x0940, 0x0902]],
      ['people.fee_not_paid_days_left', `Fee: not paid ${DASH} {n} days left`, [0x0938, 0x0926, 0x0938, 0x094d, 0x092f, 0x0924, 0x093e, 0x0020, 0x0936, 0x0941, 0x0932, 0x094d, 0x0915, 0x003a, 0x0020, 0x092d, 0x0941, 0x0917, 0x0924, 0x093e, 0x0928, 0x0020, 0x0928, 0x0939, 0x0940, 0x0902, 0x0020, 0x0939, 0x0941, 0x0906, 0x0020, 0x2014, 0x0020, 0x007b, 0x006e, 0x007d, 0x0020, 0x0926, 0x093f, 0x0928, 0x0020, 0x092c, 0x093e, 0x0915, 0x0940]],
      ['people.fee_not_paid_optional_days_left', `Fee: not paid (optional) ${DASH} {n} days left`, [0x0938, 0x0926, 0x0938, 0x094d, 0x092f, 0x0924, 0x093e, 0x0020, 0x0936, 0x0941, 0x0932, 0x094d, 0x0915, 0x003a, 0x0020, 0x092d, 0x0941, 0x0917, 0x0924, 0x093e, 0x0928, 0x0020, 0x0928, 0x0939, 0x0940, 0x0902, 0x0020, 0x0939, 0x0941, 0x0906, 0x0020, 0x0028, 0x0935, 0x0948, 0x0915, 0x0932, 0x094d, 0x092a, 0x093f, 0x0915, 0x0029, 0x0020, 0x2014, 0x0020, 0x007b, 0x006e, 0x007d, 0x0020, 0x0926, 0x093f, 0x0928, 0x0020, 0x092c, 0x093e, 0x0915, 0x0940]],
      ['people.fee_not_paid_one_day_left', `Fee: not paid ${DASH} 1 day left`, [0x0938, 0x0926, 0x0938, 0x094d, 0x092f, 0x0924, 0x093e, 0x0020, 0x0936, 0x0941, 0x0932, 0x094d, 0x0915, 0x003a, 0x0020, 0x092d, 0x0941, 0x0917, 0x0924, 0x093e, 0x0928, 0x0020, 0x0928, 0x0939, 0x0940, 0x0902, 0x0020, 0x0939, 0x0941, 0x0906, 0x0020, 0x2014, 0x0020, 0x0031, 0x0020, 0x0926, 0x093f, 0x0928, 0x0020, 0x092c, 0x093e, 0x0915, 0x0940]],
      ['people.fee_not_paid_optional_one_day_left', `Fee: not paid (optional) ${DASH} 1 day left`, [0x0938, 0x0926, 0x0938, 0x094d, 0x092f, 0x0924, 0x093e, 0x0020, 0x0936, 0x0941, 0x0932, 0x094d, 0x0915, 0x003a, 0x0020, 0x092d, 0x0941, 0x0917, 0x0924, 0x093e, 0x0928, 0x0020, 0x0928, 0x0939, 0x0940, 0x0902, 0x0020, 0x0939, 0x0941, 0x0906, 0x0020, 0x0028, 0x0935, 0x0948, 0x0915, 0x0932, 0x094d, 0x092a, 0x093f, 0x0915, 0x0029, 0x0020, 0x2014, 0x0020, 0x0031, 0x0020, 0x0926, 0x093f, 0x0928, 0x0020, 0x092c, 0x093e, 0x0915, 0x0940]],
    ];
    for (const [key, english, hindi] of RULED) {
      expect(getCatalog('en', 'field_worker_app')?.[key], key).toBe(english);
      expect(getCatalog('hi', 'field_worker_app')?.[key], key).toBe(String.fromCodePoint(...hindi));
    }
    // फ़ — U+092B U+093C in both Hindi strings that carry it (⛔ U+095E).
    for (const key of ['people.health_form_yes', 'people.identity_new_photos_needed']) {
      const v = getCatalog('hi', 'field_worker_app')?.[key] ?? '';
      expect(v, key).toContain(String.fromCodePoint(0x092b, 0x093c));
      expect(v, key).not.toContain(String.fromCodePoint(0x095e));
    }
    // `-578` Q2 C — the parity gate walks English keys only, so absence is asserted in BOTH.
    for (const locale of ['en', 'hi'] as const) {
      for (const key of ['people.first_contribution_made', 'people.first_contribution_not_yet', 'home.counts_first_contribution']) {
        expect(getCatalog(locale, 'field_worker_app')?.[key], `${locale} ${key}`).toBeUndefined();
      }
    }
  });

  // Story 13.3f DL8 (`-581` C, DR + KB) — the removed person's line, ONE whole key: EN as put, HI by CODE POINT as BigDev read it
  // (2026-12-11, "yes, hindi is fine"). No nukta letter in it (⛔ U+095E / U+095F); the reason is ⛔ a key of its own, ever.
  it('Story 13.3f DL8 — people.removed: "Membership: no longer a member" / "सदस्यता: अब सदस्य नहीं हैं", byte for byte; no key for a removal reason', () => {
    expect(getCatalog('en', 'field_worker_app')?.['people.removed']).toBe('Membership: no longer a member');
    expect(getCatalog('hi', 'field_worker_app')?.['people.removed']).toBe(String.fromCodePoint(0x0938, 0x0926, 0x0938, 0x094d, 0x092f, 0x0924, 0x093e, 0x003a, 0x0020, 0x0905, 0x092c, 0x0020, 0x0938, 0x0926, 0x0938, 0x094d, 0x092f, 0x0020, 0x0928, 0x0939, 0x0940, 0x0902, 0x0020, 0x0939, 0x0948, 0x0902));
    for (const locale of ['en', 'hi'] as const) {
      const keys = Object.keys(getCatalog(locale, 'field_worker_app') ?? {});
      expect(keys.filter((k) => /removed|terminat/i.test(k)), locale).toEqual(['people.removed']);
    }
  });
});
