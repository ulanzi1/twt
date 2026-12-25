// A member's DESIGNATION — the rule for a valid one, its normalised stored form, the append-only write and the reads (Story 3.20,
// Tasks 2 and 8; AC2 / AC3 / AC9; Decision `2026-12-24-632` DL2 A, built to `2026-12-24-626` F1 and `2026-12-24-633`).
//
// FREE TEXT, one line (DL2 A — a list would have put new labels, the Panel's words, in front of members). ⭐ The strip is a TEST,
// ⛔ a transform: what is STORED is the member's own text after NFC, edge trimming, bidi-control removal and whitespace collapse —
// a ZWJ / ZWNJ INSIDE a Devanagari word is KEPT (it selects half-form vs conjunct; `apps/api/src/modules/kyc/name-render.ts`
// `normalisePublicName`'s recorded `प्रज्‍ञा` → `प्रज्ञा` bug is the reason). The domain cannot import that API file, so its
// character classes are COPIED here.
// ⚠ LOCKSTEP, rule for rule, with the app's mirror `apps/mobile/lib/designation.ts`; the shared cases are
// `packages/contracts/tests/fixtures/designation-cases.ts` (both suites run them). 0248's CHECKs are a WEAKER literal backstop.
//
// ⛔ The text ever in an event, audit line, log or error message (the logger censors the key `designation`).

import { and, asc, desc, eq } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { MemberDesignationId, MemberId, PariwarId } from '../ids/index.js';
import { memberDesignations } from '../schema/member_designations.js';
import { hasSevenDigitRun } from './workplace.js';

/** 2 to 80 CODE POINTS (`[...s].length` — the DB's `char_length`, 0248's length CHECK). */
export const DESIGNATION_MIN = 2;
export const DESIGNATION_MAX = 80;

/**
 * The invisibles and whitespace trimmed from the EDGES only — `name-render.ts`'s `EDGE_INVISIBLE_OR_SPACE` class, copied (soft
 * hyphen, CGJ, Hangul fillers, Mongolian vowel separator, ZWSP / ZWNJ / ZWJ / LRM / RLM, the bidi controls, word joiner and
 * invisible operators, the braille blank, variation selectors, BOM).
 */
// ⚠ `no-misleading-character-class` IS SUPPRESSED DELIBERATELY (as in `name-render.ts`, whose class this copies): `\u034f` (CGJ) and
// `\ufe00-\ufe0f` (variation selectors) are combining marks detected ON THEIR OWN at the edges; the `u` flag makes each escape one code point.
/* eslint-disable no-misleading-character-class */
const EDGE_INVISIBLE_OR_SPACE =
  /^[\s\u00ad\u034f\u115f\u1160\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\u2800\u3164\ufe00-\ufe0f\ufeff]+|[\s\u00ad\u034f\u115f\u1160\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\u2800\u3164\ufe00-\ufe0f\ufeff]+$/gu;
/* eslint-enable no-misleading-character-class */
/** Bidi EMBEDDING / OVERRIDE / ISOLATE controls — removed EVERYWHERE (`name-render.ts`'s `BIDI_CONTROLS`, copied). */
const BIDI_CONTROLS = /[\u202a-\u202e\u2066-\u2069]/gu;
/**
 * The visibility test's class — `workplace.ts`'s `INVISIBLE_RE`, copied: format characters (`\p{Cf}`), marks (`\p{M}`) and the blank
 * FILLERS that are letters or symbols by category yet render nothing (U+115F / U+1160 / U+3164 / U+FFA0, the braille blank U+2800).
 */
const INVISIBLE_RE = /[\p{Cf}\p{M}\u115f\u1160\u3164\uffa0\u2800]/gu;
/** ⛔ U+0000 — PostgreSQL text cannot hold it (SQLSTATE 22021): refused here, ⛔ a 500 at the INSERT (CR1-P4). */
const NUL = String.fromCharCode(0);
/** At least one LETTER must remain — a designation of digits or symbols alone is ⛔ a designation. */
const LETTER_RE = /\p{L}/u;
/** ⛔ A web address. Hermes-safe (⛔ lookbehind) — copied line for line into the app. */
const URL_RE = /(https?:\/\/|www\.)\S/i;
/** ⛔ An email address. Hermes-safe (⛔ lookbehind) — copied line for line into the app. */
const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/;

/**
 * What is STORED: NFC; bidi embedding / override / isolate controls removed everywhere; invisibles and whitespace trimmed from
 * the EDGES; runs of whitespace collapsed to one space. ⛔ An interior ZWJ / ZWNJ is touched.
 */
export function normaliseDesignationText(text: string): string {
  return text.normalize('NFC').replace(BIDI_CONTROLS, '').replace(EDGE_INVISIBLE_OR_SPACE, '').replace(/\s+/g, ' ');
}

/**
 * The rule, on the NORMALISED value: 2–80 code points; with every invisible removed something visible remains AND at least one
 * letter; ⛔ U+0000 (the database cannot store it); ⛔ a seven-digit run (`hasSevenDigitRun` — every script's digits folded, separators between digits ignored); ⛔ a URL;
 * ⛔ an email. ⛔ Truncation — an over-long value is REFUSED, never cut.
 */
export function isValidDesignationText(normalised: string): boolean {
  const len = [...normalised].length;
  if (len < DESIGNATION_MIN || len > DESIGNATION_MAX) return false;
  const residue = normalised.replace(INVISIBLE_RE, '').trim();
  if (residue === '' || !LETTER_RE.test(residue)) return false;
  if (normalised.includes(NUL)) return false;
  if (hasSevenDigitRun(normalised)) return false;
  if (URL_RE.test(normalised) || EMAIL_RE.test(normalised)) return false;
  return true;
}

/** The outcome of {@link recordMemberDesignation} — `invalid` maps to the route's 422 `life_events.designation_invalid`. */
export type RecordMemberDesignationResult =
  | { readonly kind: 'recorded'; readonly designationId: MemberDesignationId; readonly designation: string }
  | { readonly kind: 'invalid' };

/**
 * Normalise, check, and append ONE row (each save is a new row — the history is kept, `-424` Q2 (b) A's *"old entry cannot be
 * gone"*). Runs in the caller's scope transaction, AFTER the caller's guard (member exists → the death-report lock → terminal
 * state). ⛔ An event, ⛔ a lock of its own.
 */
export async function recordMemberDesignation(
  db: Db,
  input: { pariwarId: PariwarId; memberId: MemberId; designation: string },
): Promise<RecordMemberDesignationResult> {
  const normalised = normaliseDesignationText(input.designation);
  if (!isValidDesignationText(normalised)) return { kind: 'invalid' };
  const rows = await db
    .insert(memberDesignations)
    .values({ pariwarId: input.pariwarId, memberId: input.memberId, designation: normalised })
    .returning({ designationId: memberDesignations.designationId });
  if (!rows[0]) throw new Error('[recordMemberDesignation] insert returned no row — check session scope');
  return { kind: 'recorded', designationId: rows[0].designationId, designation: normalised };
}

/**
 * ONE recorded designation by its id — the save's idempotent REPLAY reads the text from here (the store keeps only the id: a copy of the
 * text there would outlive an erasure, CR1-P1). `null` when the row was erased, or is not this member's. In scope (RLS).
 */
export async function getMemberDesignationById(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
  designationId: MemberDesignationId,
): Promise<string | null> {
  const rows = await db
    .select({ designation: memberDesignations.designation })
    .from(memberDesignations)
    .where(
      and(
        eq(memberDesignations.pariwarId, pariwarId),
        eq(memberDesignations.memberId, memberId),
        eq(memberDesignations.designationId, designationId),
      ),
    )
    .limit(1);
  return rows[0]?.designation ?? null;
}

/**
 * The member's CURRENT designation — the newest row (`created_at`, then `designation_id`); `null` when none, or when the newest
 * was erased (an erased member is `anonymized`; every row of theirs is NULL). In scope (RLS).
 */
export async function getMemberDesignationLatest(db: Db, pariwarId: PariwarId, memberId: MemberId): Promise<string | null> {
  const rows = await db
    .select({ designation: memberDesignations.designation })
    .from(memberDesignations)
    .where(and(eq(memberDesignations.pariwarId, pariwarId), eq(memberDesignations.memberId, memberId)))
    .orderBy(desc(memberDesignations.createdAt), desc(memberDesignations.designationId))
    .limit(1);
  return rows[0]?.designation ?? null;
}

/** Every designation the member recorded, OLDEST first (the data export's order — `asc(createdAt), asc(designationId)`). */
export async function listMemberDesignations(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
): Promise<{ designation: string | null; createdAt: Date }[]> {
  return db
    .select({ designation: memberDesignations.designation, createdAt: memberDesignations.createdAt })
    .from(memberDesignations)
    .where(and(eq(memberDesignations.pariwarId, pariwarId), eq(memberDesignations.memberId, memberId)))
    .orderBy(asc(memberDesignations.createdAt), asc(memberDesignations.designationId));
}
