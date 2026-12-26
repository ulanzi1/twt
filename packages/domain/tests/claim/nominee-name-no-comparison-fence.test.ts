// ⛔⛔ THE NO-COMPARISON FENCE — Story 6.18 (Trap 1, AC4). Pure, DB-free, SOURCE-scanning.
//
// `2026-09-19-226` cl.5 (Trustee-ratified — Dhiraj Rahul + Kalpana Bharti): *"System shouldn't act
// for name mismatch at any time, but display/highlight that approved named is mismatched for
// District Admin, Pariwar Admin, Super Admin."* The highlight comes from the District Admin's
// RECORDED judgement — ⛔ never from a computer comparing two strings.
//
// ⭐ WHY A SOURCE SCAN AND NOT A BEHAVIOURAL TEST. Every other test here asserts what the code DOES.
// This one asserts what it may never CONTAIN, because the failure mode is a future author adding a
// well-meant convenience — a normalize-and-compare, a similarity score, a "looks different" hint —
// that no behavioural test would think to look for. The ruling is a prohibition, so the guard has to
// be one too.
//
// ⚠ It is deliberately NARROW: it scans the files this story owns, for name-comparison shapes only.
// It is ⛔ not a general-purpose linter and must not grow into one.

import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../../../..');

/**
 * The files that carry the name check. A new one belongs HERE, not outside the fence.
 *
 * ⚠⚠ THIS LIST WENT STALE ONCE AND THE FENCE SILENTLY STOPPED COVERING THE VERDICT LOGIC.
 * The second implementation pass split two modules out of `nominee-name-check.ts` (to break an
 * import cycle) and did NOT add them here. Both compute `current` / `passing` / `differenceReasons`
 * — the derivation `-226` cl.5 exists to constrain — and both declare in their OWN headers that
 * Traps 1 and 4 apply to them, while sitting outside the guard that enforces it. The file-existence
 * test below still passed, because it only checks that the LISTED files exist.
 * ⇒ when a `nominee-name-*` or correction-read module is added, it belongs in this array in the
 *    SAME commit. The floor below is raised with it, so a silent deletion cannot re-open the hole.
 */
const FENCED_FILES = [
  'packages/domain/src/claim/nominee-name-check.ts',
  'packages/domain/src/claim/nominee-name-check-persist.ts',
  'packages/domain/src/claim/nominee-name-check-read.ts',
  'packages/domain/src/claim/correction-queue-read.ts',
  'packages/contracts/src/claims/nominee-name-check.ts',
  'apps/api/src/modules/claims/claims.nominee-name-check.handlers.ts',
  'apps/api/src/modules/claims/claims.nominee-name-check.routes.ts',
  // ⭐ THE THREE AC4 GATE CALL SITES (Task 7 sub-item 1: "the read, the write and THE GATES").
  // Each calls `assertNomineeNameCheckForApproval`. They are the places an author under deadline
  // would most plausibly reach for a name to "just check" before approving — so the prohibition
  // has to reach them, ⛔ not stop at the modules that record the verdict.
  'packages/domain/src/claim/verifier-decision-persist.ts',
  'packages/domain/src/claim/state-trustee-decision-persist.ts',
  'packages/domain/src/claim/r9-voting-persist.ts',
  // ⭐ THE AC8 FLAG'S READ AND RENDER SITES (code review 2026-09-23). The R9 panel renders the
  // flag directly beside the decrypted-names disclosure — the likeliest place a future "looks
  // different" hint would land — and none of these were fenced. Compliant today BY CONSTRUCTION
  // (reason codes through a label table, nothing compared); the fence is what keeps it so.
  'apps/api/src/modules/claims/claims.r9-voting.handlers.ts',
  'packages/domain/src/claim/cycle-freeze-read.ts',
  'apps/admin/src/modules/r9-voting/R9CasePanel.tsx',
  'apps/admin/src/modules/r9-voting/R9VotingPage.tsx',
  'apps/admin/src/modules/cycle-freeze/PendingCaseCard.tsx',
  'apps/admin/src/modules/claim-verification/NomineeNameCheckPanel.tsx',
  // ⭐ STORY 6.20 (T14) — every module that reads a nominee-declaration VERSION or renders one beside
  // another. The effective accessor now DEFINES which nominee the name check is about (AC5), the
  // determination writer judges versions against a date, and the history module stores them. Each
  // is compliant by construction (ranks, version ids, instants — ⛔ no name reaches the first two),
  // and the fence is what keeps it so. ⚠ The timeline read + its handler + the admin panel DECRYPT
  // by design (D10): they sit under FORBIDDEN_PATTERNS only — they may show two names side by side,
  // and ⛔ never compare them.
  'packages/domain/src/claim/nominee-effective.ts',
  // ⭐ STORY 6.22c (N1, N3) — who a finding reaches, and "is this the same person?": ids and human answers, ⛔ a name.
  'packages/domain/src/claim/nominee-person.ts',
  'packages/domain/src/claim/nominee-finding-approval.ts',
  'packages/domain/src/claim/nominee-investigation-persist.ts',
  // … its surfaces and Part B: a nominee's, a relative's and the bank's names are SHOWN to a person here, side by side, ⛔ compared (AC7, AC11).
  'apps/api/src/modules/claims/claims.nominee-investigation.handlers.ts',
  'apps/api/src/modules/claims/claims.succession.handlers.ts',
  'apps/api/src/modules/claims/nominee-finding-line.ts',
  'packages/contracts/src/claims/nominee-investigation.ts',
  'apps/admin/src/modules/nominee-finding/NomineeFindingPanel.tsx',
  'apps/admin/src/modules/nominee-finding/SuccessionSection.tsx',
  'packages/domain/src/claim/succession-persist.ts',
  'packages/domain/src/claim/nominee-handover.ts',
  'packages/domain/src/claim/nominee-determination-persist.ts',
  'packages/domain/src/nominee/declaration-history.ts',
  // The timeline READ + its handler/route (they DECRYPT by design — D10 — so they sit under
  // FORBIDDEN_PATTERNS only), the correction writer (it judges a TARGET version), and the admin panel
  // that renders the versions and a correction's target BESIDE its proposal — the likeliest place a
  // "helpful" diff would land.
  'packages/domain/src/claim/nominee-correction-persist.ts',
  'apps/api/src/modules/claims/claims.nominee-declaration.handlers.ts',
  'apps/api/src/modules/claims/claims.nominee-declaration.routes.ts',
  'apps/admin/src/modules/claim-verification/NomineeDeclarationPanel.tsx',
  // ⭐ STORY 6.21a (T9) — AMENDED, ⛔ never weakened: every NEW domain module on the approval or determination
  // path. The LEAF runs FIRST in the approval gate (`assertClaimApprovable`), the review writer supplies the
  // determination's cutoff, and the review read feeds the determination handler. All three are ref-only
  // (ids, verdicts, reason codes, instants) and ⛔ decrypt nothing — asserted below.
  'packages/domain/src/claim/death-certificate-approval.ts',
  'packages/domain/src/claim/death-certificate-review-persist.ts',
  'packages/domain/src/claim/death-certificate-review-read.ts',
  // ⭐ STORY 6.19c (AC14, `-273` §7/§8) — the closure / Super Admin module: THREE NEW APPROVAL WRITERS (the `-251`
  // approve — the gate MINUS the name check, by construction; D27's; `-260` G1's) and the RECORDED name-check state the
  // "approved without a current passing name check" highlight derives from. ⛔ It compares no names and decrypts nothing
  // (asserted below) — the highlight is the gate's OWN refusal reason, recorded at approval.
  'packages/domain/src/claim/correction-closure.ts',
  // The highlight's READ (`approvalNameHighlightOf` — the ONE rule) and its wire / route surfaces: the contract that
  // carries it, the decision surface's handler (the name check's RECORDED state beside the notes), the D27 approve's
  // handler and the mapper. Each carries a STATE or a code — ⛔ never a name.
  'packages/domain/src/claim/correction-closure-read.ts',
  'packages/contracts/src/claims/correction-closure.ts',
  'apps/api/src/modules/claims/claims.correction-escalation.handlers.ts',
  'apps/api/src/modules/claims/claims.correction-closure.handlers.ts',
  'apps/api/src/modules/claims/correction-closure-dto.ts',
  // The admin render sites: the Super Admin's decision surface (the name check's RECORDED state beside the notes) and the
  // highlight badge the cycle-freeze card and the District Admin's panel render.
  'apps/admin/src/modules/correction-closure/EscalationPanel.tsx',
  'apps/admin/src/modules/correction-closure/ApprovalNameHighlightBadge.tsx',
  // ⭐ STORY 6.23a (AC10; 6.21a T9's precedent) — the two NEW domain modules on the approval path: the warnings (the
  // ONE rule every approver calls, the claim-level read, the FQ1 label read) and the late-warning reason's writer.
  // Ref-only — version ids, instants, marks, keys and reason codes — ⛔ no name, ⛔ no decrypt (asserted below).
  'packages/domain/src/claim/approval-warnings.ts',
  'packages/domain/src/claim/approval-warnings-persist.ts',
  // ⭐ STORY 6.24a (`2026-10-07-292` RF1, RF5, RF6; 6.23a's precedent) — the two NEW domain modules on the approval path:
  // the suspicion refusal's READ (RF5's FINAL-approval conjunct, the cycle commit's re-check) and its closure WRITER.
  // Ref-only — claim ids, instants, appeal statuses, reason codes — ⛔ no name, ⛔ no decrypt (asserted below).
  'packages/domain/src/claim/suspicion-refusal.ts',
  'packages/domain/src/claim/suspicion-refusal-persist.ts',
  // ⭐ STORY 6.24b (`2026-10-08-295` RB8) — the suspicion NOTICES' domain module: it resolves who is texted (version ids,
  // chain heads, determination marks — RB18 judges a version's MARK, ⛔ a name). It returns ciphertext AS STORED and
  // ⛔ never decrypts; it is ⛔ an NW1 read module (it is a write module, off the approval path).
  'packages/domain/src/claim/suspicion-notice.ts',
  // ⭐ STORY 6.25 (`2026-10-09-299` RE11) — the STAFF EMAIL's domain module and its identity-read sibling (ADR-0040's Q1 / Q2):
  // they decide WHO among the Pariwar Admins is emailed about a `-239` refusal, off the approval path. ⛔ A name reaches neither
  // (Q1 has ⛔ display-name conjunct at all); Q2 returns the address ciphertext AS STORED and ⛔ nothing here decrypts — address
  // handling (blank / validity checks) stays in `apps/jobs`, so ⛔ a `toLowerCase() ===` can ever appear here.
  'packages/domain/src/claim/suspicion-staff-email.ts',
  'packages/domain/src/claim/staff-email-identity-read.ts',
  // ⭐ STORY 6.27a (AC9; `2026-10-10-311` PM7, PM8, PM23) — the neighbours' answers: the reply WRITER and its reads (it
  // carries ciphertext AS STORED and values the HANDLER decrypted — ⛔ it decrypts nothing: ⛔ KMS under a lock, Trap 9),
  // the answer window (ONE predicate), and the pure questionnaire engine (6.27b's warning SQL reads its key list; ⛔ a
  // comparison of names anywhere — a neighbour's NAME is shown to staff, ⛔ never compared).
  'packages/domain/src/claim/peer-mesh-reply.ts',
  'packages/domain/src/claim/answer-window.ts',
  'packages/domain/src/questionnaires/index.ts',
  'packages/domain/src/questionnaires/types.ts',
  'packages/domain/src/questionnaires/keys.ts',
  'packages/domain/src/questionnaires/validator.ts',
  'packages/domain/src/questionnaires/peer-mesh.ts',
  'packages/domain/src/questionnaires/registry.ts',
  'packages/domain/src/questionnaires/answers.ts',
  // ⭐ STORY 6.27d (AC3; `-304` Q3 / Q4 A) — the inspector's discrepancy: the pure comparison (the rule table, the ONE
  // per-answer predicate, the answers fragment — codes and window indexes ONLY) and the module its writers live in (the
  // showing, the re-read, the note writer — beside `lockClaimInWindow`). ⛔ A decrypt, ⛔ a name, ⛔ the member's medical
  // declaration (asserted below).
  'packages/domain/src/claim/inspection-discrepancy.ts',
  'packages/domain/src/claim/ground-inspection-persist.ts',
  // ⭐ STORY 6.27c (BF16; `-311` PM1, PM4) — the neighbours' TEXT: the locked begin, the replacement, the sweep's reads. It returns
  // the neighbour's mobile ciphertext AS STORED and ⛔ never decrypts (the jobs child does, AFTER the claiming commit — Trap 9);
  // it reads the deceased's NAME ⛔ at all (the child resolves it before the transaction and passes only a fault code).
  'packages/domain/src/claim/peer-mesh-request.ts',
  // ⭐ STORY 6.31 (T15) — the neighbours' WHATSAPP REMINDER: the locked begin, the marker, the finalise / park, the sweep's reads. It
  // returns the neighbour's mobile ciphertext AS STORED and ⛔ never decrypts (the jobs child does, AFTER the claiming commit); it
  // reads the deceased's NAME ⛔ at all (the child resolves it before the transaction and passes only a fault code).
  'packages/domain/src/claim/peer-mesh-wa-reminder.ts',
  // ⭐ STORY 6.32 (`-304` Q3 / Q4 A; AC6, AC11) — the inspector's questionnaire for the family: v1's definition (PURE) and the
  // save / reads module (it stores the ciphertext the HANDLER encrypted, ⛔ decrypts, and ⛔ touches the member's medical
  // declaration — asserted below).
  'packages/domain/src/questionnaires/ground-inspection.ts',
  'packages/domain/src/claim/ground-inspection-questionnaire.ts',
  // ⭐ STORY 6.33 (`2026-10-30-421`; AC10, AC12) — the questionnaire CHAIN: the pure chain helpers, the database reader / writer
  // of staff-written versions (they store and validate DEFINITIONS — ⛔ an answer, ⛔ a decrypt, ⛔ the member's medical
  // declaration — asserted below), the chain's API handlers and THE ONE word function (it interpolates the member's name
  // into the questions — ⛔ ever compares it).
  'packages/domain/src/questionnaires/derive.ts',
  'packages/domain/src/questionnaire-versions/parse.ts',
  'packages/domain/src/questionnaire-versions/read.ts',
  'packages/domain/src/questionnaire-versions/write.ts',
  'apps/api/src/modules/questionnaire-versions/handlers.ts',
  'apps/api/src/modules/claims/questionnaire-words.ts',
  // ⭐ STORY 6.39 (`2026-11-21-472`; AC11) — the staff MEMBERSHIP CHECK's three surfaces that hold the deceased's
  // details BESIDE the death documents: the API handler (it opens the accepted certificate's date and compares it with
  // the fee's — ⛔ a name, ever), the wire contract, and the console control (it SHOWS the name on record beside the
  // documents for a human to judge — `-424` Q1 (a) C: *"is checked first, by staff"*; the system forms ⛔ opinion about
  // the two). The LEAF, the WRITER and the READ are fenced against `decrypt` by their own block below.
  'apps/api/src/modules/claims/claims.membership-check.handlers.ts',
  'packages/contracts/src/claims/membership-check.ts',
  'apps/admin/src/modules/claim-verification/MembershipCheckControl.tsx',
] as const;

/**
 * Shapes that would mean the SYSTEM formed an opinion about two names.
 *
 * Each pattern names a real way this could go wrong, ⛔ not a keyword blocklist for its own sake:
 *   · `levenshtein` / `jaro` / `soundex` / `metaphone` / `fuzzy` — an explicit similarity algorithm.
 *   · `similarity` / `matchScore` — a score, which is a comparison with a number attached.
 *   · `normaliz…(…name…)` then compare — the subtle one: lowercase-and-strip-spaces, then `===`.
 *   · `namesMatch` / `isMatch` / `looksDifferent` — a predicate whose VALUE is the system's opinion.
 */
const FORBIDDEN_PATTERNS: readonly { readonly re: RegExp; readonly why: string }[] = [
  { re: /levenshtein|damerau|jaro|winkler|soundex|metaphone|\bfuzzy\b/i, why: 'a string-similarity algorithm' },
  { re: /similarityScore|matchScore|nameScore|\bsimilarity\s*[:=]/i, why: 'a similarity score' },
  { re: /namesMatch|nameMatches|isNameMatch|looksDifferent|probablyMatch/i, why: 'a name-match predicate' },
  { re: /normali[sz]e[A-Za-z]*Name|canonicali[sz]e[A-Za-z]*Name/i, why: 'name normalisation (the prelude to comparing)' },
  // ⭐ ADDED because the four patterns above were KEYWORDS, ⛔ not the RULE. `-226` cl.5 forbids the
  // SYSTEM forming an opinion about two names — and the cheapest way to do that ⛔ never mentions
  // "name" at all. ⚠ Note the British spelling is now covered above: this repo writes `normalise`.
  { re: /localeCompare|Intl\.Collator/i, why: 'a locale comparison — an opinion about two strings' },
  // ⚠ 2026-09-22 (code review): the `trim()===` alternative required the character right after
  // `===` to be a bare lowercase letter, so `holder.trim() === "priya sharma"` (a QUOTED literal —
  // at least as realistic as a bare identifier) slipped past every alternative in this pattern.
  // Widened to also match a quote immediately followed by a letter (a quoted name-shaped literal) —
  // ⚠ NOT a bare quote pair, or `actorDisplay.trim() === ''` (a legitimate blank-string check,
  // `nominee-name-check-persist.ts:109`) would false-positive as a name comparison.
  { re: /toLowerCase\(\)\s*===|toUpperCase\(\)\s*===|trim\(\)\s*===\s*(['"][a-z]|[a-z])/i, why: 'a normalise-then-equals comparison' },
  { re: /names_match|name_matches|similarity_score|match_score/i, why: 'a snake_case comparison field on the wire' },
];

function read(rel: string): string {
  return readFileSync(path.join(repoRoot, rel), 'utf-8');
}

/** Strip comments — the doc-blocks legitimately DISCUSS comparison in order to forbid it. */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

describe('⛔ the no-comparison fence (Trap 1, `-226` cl.5)', () => {
  it('every fenced file exists — a renamed file must be re-listed, never silently dropped', () => {
    // ⭐ Without this, deleting a path from FENCED_FILES would make the whole fence vacuous and
    // every assertion below would still pass.
    for (const f of FENCED_FILES) {
      expect(() => read(f), `fenced file missing: ${f}`).not.toThrow();
    }
    // Code review patch (2026-10-02, corrected 2026-10-03): exact count, ⛔ a floor — AND every entry unique. The
    // count alone can't catch a duplicate standing in for a dropped file (one of each keeps the length at 34).
    expect(new Set(FENCED_FILES).size, 'a FENCED_FILES entry is duplicated').toBe(FENCED_FILES.length);
    expect(FENCED_FILES.length).toBe(76); // Story 6.22c FROM 65 (+11 — the person's chain, the wait's leaf, the investigation's writers, and the surfaces and succession modules); Story 6.39 FROM 62 (+3 — the membership check's handler, its wire contract and the console control that shows the name on record beside the death documents); Story 6.33 FROM 56 (+6 — the chain helpers, the versions reader / parser / writer, the chain's handlers and the ONE word function); Story 6.32 FROM 54 (+2 — the inspector's questionnaire definition and its save / reads module); Story 6.31 FROM 53 (+1 — the WhatsApp reminder's module, T15); Story 6.27c FROM 52 (+1 — the neighbours' text module, BF16); Story 6.27d FROM 50 (+2 — the discrepancy comparison and the inspection writers' module); Story 6.27a FROM 41 (+9 — the reply writer, the answer window and the seven questionnaire-engine files); Story 6.25 FROM 39 (+2 — the staff email's domain module and its identity-read sibling, RE11 / ADR-0040); Story 6.24b FROM 38 (+1 — the suspicion notices' domain module, RB8); Story 6.24a FROM 36 (+2 — the suspicion refusal's read and its closure writer); Story 6.23a FROM 34 (+2 — the warnings module and the late-reason writer); Story 6.19c raised it FROM 26 (+1 domain module), then 27 → 32 (the highlight's read + its four wire / route surfaces), then 32 → 34 (its two admin render sites); Story 6.21a FROM 23 (+3 modules); Story 6.20 FROM 16 (+7)
  });

  it('⭐⭐ POSITIVE CONTROL — the scanner actually FIRES on a planted violation of every pattern', () => {
    // ⚠⚠ WITHOUT THIS THE WHOLE FENCE IS UNFALSIFIABLE. Every other assertion here is of the form
    // "this pattern did NOT match" — which is exactly what a broken regex, an over-eager
    // `stripComments`, or a typo'd character class also produces. A green fence would then prove
    // ⛔ nothing, which is the failure mode [[feedback_gate_scope_semantic_coverage]] describes:
    // a scan is only worth its green if at least one input is known to turn it red.
    //
    // ⭐ Each specimen is a REAL shape someone could plausibly write while "just being helpful",
    // ⛔ not a keyword pasted to satisfy the regex.
    const SPECIMENS: readonly { readonly src: string; readonly why: string }[] = [
      { src: 'const d = levenshtein(a, b);', why: 'a string-similarity algorithm' },
      { src: 'const matchScore = score(a, b);', why: 'a similarity score' },
      { src: 'if (namesMatch(declared, holder)) return true;', why: 'a name-match predicate' },
      // ⭐ British spelling on purpose: this repo writes `normalise`, and the original pattern only
      // covered `normalize`. That gap is what this specimen exists to keep closed.
      { src: 'const x = normaliseNomineeName(n);', why: 'name normalisation (the prelude to comparing)' },
      { src: 'if (a.localeCompare(b) === 0) return true;', why: 'a locale comparison — an opinion about two strings' },
      { src: 'if (a.toLowerCase() === b.toLowerCase()) return true;', why: 'a normalise-then-equals comparison' },
      { src: 'type Wire = { names_match: boolean };', why: 'a snake_case comparison field on the wire' },
    ];

    // ⭐ Every pattern must be exercised — otherwise a pattern could rot unnoticed behind the others.
    expect(SPECIMENS.length).toBe(FORBIDDEN_PATTERNS.length);

    for (const { src, why } of SPECIMENS) {
      const pattern = FORBIDDEN_PATTERNS.find((p) => p.why === why);
      expect(pattern, `no FORBIDDEN_PATTERNS entry has why='${why}' — specimen and pattern have drifted apart`).toBeDefined();
      expect(
        pattern?.re.test(stripComments(src)),
        `the fence FAILED TO CATCH a planted violation (${why}): ${src}`,
      ).toBe(true);
    }

    // ⛔ And the comment-stripper must not be how a violation hides: the same shape inside a comment
    // is legitimately invisible, which is WHY the specimens above are bare code.
    expect(stripComments('// const d = levenshtein(a, b);').trim()).toBe('');
    // ⭐ 2026-09-22 (code review): the `//` case above only exercises HALF of `stripComments`' own
    // regex (`.replace(/\/\*[\s\S]*?\*\//g, ...)` for block comments, `.replace(/^\s*\/\/.*$/gm,
    // ...)` for line comments) — the `/* … */` branch was never proven. A regression there (a
    // greedy match eating real code, or an unterminated-block edge case) could hide or wrongly
    // strip production code with nothing here to notice.
    expect(stripComments('/* const d = levenshtein(a, b); */').trim()).toBe('');
  });

  it('⭐⭐ EVERY ALTERNATIVE inside a multi-way pattern fires on its own — ⛔ not just the ONE the pattern-level control above happens to exercise', () => {
    // ⚠⚠ ADDED 2026-09-22 (code review). The positive control above pairs exactly one specimen with
    // each `FORBIDDEN_PATTERNS` entry, so it proves each ENTRY can fire — but every entry here is
    // itself a `|`-separated alternation, and a typo or scoping mistake in an UNTESTED alternative
    // (e.g. `soundex` inside the string-similarity pattern) would disable detection of that one
    // shape while every other assertion in this file stays green.
    const ALTERNATIVE_SPECIMENS: readonly { readonly pattern: RegExp; readonly src: string }[] = [
      // string-similarity algorithm — `levenshtein` alone is covered by the control above.
      { pattern: FORBIDDEN_PATTERNS[0]!.re, src: 'const d = damerau(a, b);' },
      { pattern: FORBIDDEN_PATTERNS[0]!.re, src: 'const d = jaroWinkler(a, b);' },
      { pattern: FORBIDDEN_PATTERNS[0]!.re, src: 'const d = soundex(a);' },
      { pattern: FORBIDDEN_PATTERNS[0]!.re, src: 'const d = metaphone(a);' },
      { pattern: FORBIDDEN_PATTERNS[0]!.re, src: 'if (fuzzy(a, b)) return true;' },
      // similarity score — `matchScore` alone is covered by the control above.
      { pattern: FORBIDDEN_PATTERNS[1]!.re, src: 'const s = similarityScore(a, b);' },
      { pattern: FORBIDDEN_PATTERNS[1]!.re, src: 'const s = nameScore(a, b);' },
      { pattern: FORBIDDEN_PATTERNS[1]!.re, src: 'const similarity = 0.9;' },
      // name-match predicate — `namesMatch` alone is covered by the control above.
      { pattern: FORBIDDEN_PATTERNS[2]!.re, src: 'if (nameMatches(a, b)) return true;' },
      { pattern: FORBIDDEN_PATTERNS[2]!.re, src: 'if (isNameMatch(a, b)) return true;' },
      { pattern: FORBIDDEN_PATTERNS[2]!.re, src: 'if (looksDifferent(a, b)) return true;' },
      { pattern: FORBIDDEN_PATTERNS[2]!.re, src: 'if (probablyMatch(a, b)) return true;' },
      // name normalisation — the `normalise…Name` spelling alone is covered by the control above.
      { pattern: FORBIDDEN_PATTERNS[3]!.re, src: 'const x = normalizeNomineeName(n);' }, // US spelling
      { pattern: FORBIDDEN_PATTERNS[3]!.re, src: 'const x = canonicaliseHolderName(n);' },
      { pattern: FORBIDDEN_PATTERNS[3]!.re, src: 'const x = canonicalizeHolderName(n);' },
      // locale comparison — `localeCompare` alone is covered by the control above.
      { pattern: FORBIDDEN_PATTERNS[4]!.re, src: 'if (new Intl.Collator().compare(a, b) === 0) return true;' },
      // normalise-then-equals — `toLowerCase() ===` alone is covered by the control above.
      { pattern: FORBIDDEN_PATTERNS[5]!.re, src: 'if (a.toUpperCase() === b.toUpperCase()) return true;' },
      { pattern: FORBIDDEN_PATTERNS[5]!.re, src: "if (holder.trim() === nominee.trim()) return true;" },
      // ⭐ the quoted-literal gap the widened pattern above exists to close.
      { pattern: FORBIDDEN_PATTERNS[5]!.re, src: 'if (holder.trim() === "priya sharma") return true;' },
      // snake_case comparison field on the wire — `names_match` alone is covered by the control above.
      { pattern: FORBIDDEN_PATTERNS[6]!.re, src: 'type Wire = { name_matches: boolean };' },
      { pattern: FORBIDDEN_PATTERNS[6]!.re, src: 'type Wire = { similarity_score: number };' },
      { pattern: FORBIDDEN_PATTERNS[6]!.re, src: 'type Wire = { match_score: number };' },
    ];

    for (const { pattern, src } of ALTERNATIVE_SPECIMENS) {
      expect(pattern.test(stripComments(src)), `an alternative of ${pattern} failed to catch: ${src}`).toBe(true);
    }
  });

  it('⛔ no fenced file contains a name-comparison shape', () => {
    for (const f of FENCED_FILES) {
      const code = stripComments(read(f));
      for (const { re, why } of FORBIDDEN_PATTERNS) {
        expect(re.test(code), `${f} contains ${why} — the system must never form an opinion about two names`).toBe(
          false,
        );
      }
    }
  });

  it('⛔⛔ the WRITE PATH never reads a name at all — it cannot compare what it cannot reach', () => {
    // ⭐ This is the structural half of Trap 1/Trap 4: `recordNomineeNameCheck` records a human's
    // judgement, and it is built so that reaching a name would require a NEW import. The accessor it
    // uses projects no name field, so this property is a fact about the TYPES, not about the author's
    // discipline.
    // ⭐ STORY 6.20 (T14) RE-POINTED IT: 6.18's `nominee/declaration-ref.ts` projected the CURRENT
    // rows' `(rank, created_at)`; the token is now the EFFECTIVE as-at-death declaration's
    // (`claim/nominee-effective.ts`), equally ref-only — ranks, version ids, a determination id.
    const code = stripComments(read('packages/domain/src/claim/nominee-name-check-persist.ts'));
    for (const forbidden of [
      'nameCiphertext',
      'accountHolderNameCiphertext',
      'decrypt',
      // Code review patch (2026-10-02): the trailing `(` was call-site-anchored and evadable by a
      // point-free/aliased reference (`const g = getMemberNominees; g(id)`) — the bare identifier
      // catches any reference, not just a direct call.
      'getMemberNominees',
    ]) {
      expect(code.includes(forbidden), `the check writer reached for '${forbidden}'`).toBe(false);
    }
    // And it uses the ref-only accessor, which has no name field to reach for.
    expect(code).toContain('getEffectiveNomineeDeclaration');
  });

  it('⛔⛔ Story 6.20 — the EFFECTIVE accessor and the DETERMINATION writer are ref-only too', () => {
    // ⭐ The accessor now DEFINES which nominee the check is about, so it inherits the write path's
    // structural guarantee: it cannot reach a name. The determination writer judges VERSIONS against a
    // DATE; a name has no part in that judgement either (invariant 6).
    for (const f of [
      'packages/domain/src/claim/nominee-effective.ts',
  // ⭐ STORY 6.22c (N1, N3) — who a finding reaches, and "is this the same person?": ids and human answers, ⛔ a name.
  'packages/domain/src/claim/nominee-person.ts',
  'packages/domain/src/claim/nominee-finding-approval.ts',
  'packages/domain/src/claim/nominee-investigation-persist.ts',
      'packages/domain/src/claim/nominee-determination-persist.ts',
    ]) {
      const code = stripComments(read(f));
      for (const forbidden of ['nameCiphertext', 'mobileCiphertext', 'decrypt', 'getMemberNominees']) {
        expect(code.includes(forbidden), `${f} reached for '${forbidden}'`).toBe(false);
      }
    }
  });

  it('⛔⛔ Story 6.19c (`-273` §7, §8) — the closure / Super Admin module ⛔ never decrypts a name, and composes the gate by its OPTION', () => {
    const code = stripComments(read('packages/domain/src/claim/correction-closure.ts'));
    for (const forbidden of ['decryptTier1', 'nameCiphertext', 'getMemberNominees', 'resolveCorrectionMobile']) {
      expect(code.includes(forbidden), `correction-closure.ts must not contain ${forbidden}`).toBe(false);
    }
    // ⭐ The `-251` waiver is the gate's OWN option — ⛔ a hand list of conjuncts (`-273` §8, `-263` C4).
    expect(code).toContain("nameCheck: 'waived_251'");
    expect(code.includes('assertNomineeNameCheckForApproval')).toBe(false);
    expect(code.includes('assertDeathCertificateAcceptedForApproval')).toBe(false);
  });

  it('⛔⛔ Story 6.21a (T5, T9) — the certificate LEAF, the review WRITER and the review READ ⛔ never decrypt', () => {
    // ⭐ The HANDLER decrypts and compares the dates (envelope ciphertext never compares equal); the domain
    // re-asserts a review ID. A `decrypt` here would move a Tier-1 comparison into the approval path.
    for (const f of [
      'packages/domain/src/claim/death-certificate-approval.ts',
      'packages/domain/src/claim/death-certificate-review-persist.ts',
      'packages/domain/src/claim/death-certificate-review-read.ts',
    ]) {
      const code = stripComments(read(f));
      for (const forbidden of ['decrypt', 'nameCiphertext', 'getMemberNominees']) {
        expect(code.includes(forbidden), `${f} reached for '${forbidden}'`).toBe(false);
      }
    }
    // ⭐ And the gate module runs the certificate conjunct from the LEAF (⛔ an inline copy would escape the fence).
    expect(stripComments(read('packages/domain/src/claim/nominee-name-check.ts'))).toContain(
      'assertDeathCertificateAcceptedForApproval',
    );
  });

  it('⛔⛔ Story 6.39 (G5, TR3; AC11) — the membership check\'s LEAF, WRITER and READ ⛔ never decrypt, and ⛔ never reach a date or a name', () => {
    // ⭐ `2026-10-31-430` Q1 B's comparison is made by the API HANDLER (it opens the accepted certificate's date and
    // compares it with the receipt's — envelope ciphertext never compares equal, and the blind index gives equality
    // only). The domain reads the recorded OUTCOME and re-asserts two IDS under the claim lock. A `decrypt` here — or
    // a reach for the date's ciphertext or the deceased's name — would move a Tier-1 read into the approval path.
    const MODULES = [
      'packages/domain/src/claim/membership-check-approval.ts',
      'packages/domain/src/claim/membership-check-persist.ts',
      'packages/domain/src/claim/membership-check-read.ts',
    ];
    const FORBIDDEN = [
      'decrypt',
      'nameCiphertext',
      'name_ciphertext',
      'dobCiphertext',
      'dob_ciphertext',
      'acceptedDateCiphertext',
      'accepted_date_ciphertext',
      'getMemberNominees',
    ];
    const reaches = (code: string): string[] => FORBIDDEN.filter((forbidden) => stripComments(code).includes(forbidden));
    for (const f of MODULES) {
      expect(reaches(read(f)), `${f} reached for a forbidden name`).toEqual([]);
    }

    // ⭐⭐ POSITIVE CONTROL — a PLANTED specimen of each forbidden reach turns the scan red (a scan is worth its green
    // only if a known input fails it — [[feedback_gate_scope_semantic_coverage]]). Each is a shape someone could write
    // while "just being helpful": opening the date in the gate, or reading the name to pre-fill the staff judgment.
    const SPECIMENS: readonly [string, string][] = [
      ['const date = await decryptDeathCertificateReviewField(ct, pariwarId, enc);', 'decrypt'],
      ['const { nameCiphertext } = kycRow;', 'nameCiphertext'],
      ['sql`SELECT k.name_ciphertext FROM member_kyc_profiles k`', 'name_ciphertext'],
      ['const dob = kycRow.dobCiphertext;', 'dobCiphertext'],
      ['sql`SELECT k.dob_ciphertext FROM member_kyc_profiles k`', 'dob_ciphertext'],
      ['const ct = review.acceptedDateCiphertext;', 'acceptedDateCiphertext'],
      ['sql`SELECT r.accepted_date_ciphertext FROM claim_death_certificate_reviews r`', 'accepted_date_ciphertext'],
      ['const nominees = await getMemberNominees(db, memberId);', 'getMemberNominees'],
    ];
    expect(SPECIMENS.map(([, token]) => token).sort()).toEqual([...FORBIDDEN].sort());
    for (const [specimen, token] of SPECIMENS) {
      expect(reaches(specimen), `the scan FAILED TO CATCH a planted '${token}': ${specimen}`).toContain(token);
    }
    // …planted into a REAL module's source, the same scan that passed above now fails for it.
    const leaf = read(MODULES[0]!);
    expect(reaches(`${leaf}\nexport const planted = (ct: string) => decryptTier1(ct);\n`)).toEqual(['decrypt']);
    // …and a mention in a COMMENT stays invisible, which is why the modules may say what they do ⛔ do.
    expect(reaches('// ⛔ no decrypt here\n/* nameCiphertext is never read */')).toEqual([]);

    // ⭐ Teeth on the OTHER side: the date is opened in ONE place, the API helper the handler calls (Story 6.39c moved it there: the trustee's
    // page shows the same date) — it DOES contain a decrypt, so the green above is ⛔ a vacuous string match…
    const DATE_HELPER = 'apps/api/src/modules/claims/claim-death-date.ts';
    const HANDLER = 'apps/api/src/modules/claims/claims.membership-check.handlers.ts';
    expect(stripComments(read(DATE_HELPER)).includes('decrypt')).toBe(true);
    expect(stripComments(read(HANDLER)).includes('readDeathDate(')).toBe(true);
    // …and they open ⛔ the deceased's name or date of birth (the console packet's `memberRecord` already carries them).
    for (const file of [HANDLER, DATE_HELPER]) {
      for (const forbidden of ['nameCiphertext', 'name_ciphertext', 'dobCiphertext', 'dob_ciphertext', 'decryptKyc']) {
        expect(stripComments(read(file)).includes(forbidden), `${file} reached for '${forbidden}'`).toBe(false);
      }
    }
    // ⭐ Story 6.39c — the helper has exactly these callers: ⛔ the finance officer's path, which must see no date of death (6.39a N2, the block below).
    const callers = readdirSync(path.resolve(repoRoot, 'apps/api/src'), { recursive: true, encoding: 'utf-8' })
      .filter((f) => f.endsWith('.ts') && stripComments(read(`apps/api/src/${f}`)).includes('readDeathDate('))
      .sort();
    expect(callers).toEqual(['modules/claims/claim-death-date.ts', 'modules/claims/claims.lapse-exception.handlers.ts', 'modules/claims/claims.membership-check.handlers.ts']);
    // ⭐ And the gate module runs the conjunct from the LEAF (⛔ an inline copy would escape the fence).
    expect(stripComments(read('packages/domain/src/claim/nominee-name-check.ts'))).toContain('assertMembershipCheckedForApproval');
  });

  it('⛔⛔ Story 6.39a (TR3, TR5; AC10, AC4) — the bank date\'s WRITER, READS, HANDLER and note crypto ⛔ never decrypt; the typed statement reference reaches ⛔ query', () => {
    // ⭐ N2: the finance officer sees ⛔ name and ⛔ date of death, so the finance path needs ⛔ Tier-1 read — it only ENCRYPTS
    // the note. The death date stays in the membership-check handler (6.39's block above).
    const MODULES = [
      'packages/domain/src/claim/fee-bank-date-persist.ts',
      'packages/domain/src/claim/fee-bank-date-read.ts',
      'apps/api/src/modules/claims/claims.fee-bank-date.handlers.ts',
      'apps/api/src/modules/claims/fee-bank-date-crypto.ts',
    ];
    const FORBIDDEN = ['decrypt', 'nameCiphertext', 'name_ciphertext', 'acceptedDateCiphertext', 'accepted_date_ciphertext', 'getMemberNominees'];
    const reaches = (code: string): string[] => FORBIDDEN.filter((forbidden) => stripComments(code).includes(forbidden));
    for (const f of MODULES) {
      expect(reaches(read(f)), `${f} reached for a forbidden name`).toEqual([]);
    }
    // ⭐⭐ POSITIVE CONTROL — a planted specimen of each forbidden reach turns the scan red…
    const SPECIMENS: readonly [string, string][] = [
      ['const note = await decryptTier1(parseEnvelope(row.noteCiphertext), field, kms, kekRef);', 'decrypt'],
      ['const { nameCiphertext } = kycRow;', 'nameCiphertext'],
      ['sql`SELECT k.name_ciphertext FROM member_kyc_profiles k`', 'name_ciphertext'],
      ['const ct = review.acceptedDateCiphertext;', 'acceptedDateCiphertext'],
      ['sql`SELECT r.accepted_date_ciphertext FROM claim_death_certificate_reviews r`', 'accepted_date_ciphertext'],
      ['const nominees = await getMemberNominees(db, memberId);', 'getMemberNominees'],
    ];
    expect(SPECIMENS.map(([, token]) => token).sort()).toEqual([...FORBIDDEN].sort());
    for (const [specimen, token] of SPECIMENS) {
      expect(reaches(specimen), `the scan FAILED TO CATCH a planted '${token}': ${specimen}`).toContain(token);
    }
    // …planted into the REAL writer's source, the same scan now fails for it.
    expect(reaches(`${read(MODULES[0]!)}\nexport const planted = (ct: string) => decryptTier1(ct);\n`)).toEqual(['decrypt']);
    // ⭐ Teeth on the OTHER side: the handler's crypto module DOES encrypt (the green above is ⛔ a vacuous file).
    expect(stripComments(read('apps/api/src/modules/claims/fee-bank-date-crypto.ts'))).toContain('encryptTier1');

    // ⭐⭐ AC4 / TR5 — the typed reference is compared in TypeScript and is ⛔ a query parameter: in the writer it appears
    // EXACTLY twice in code — the input field's declaration and the ONE compare call. A `where(eq(… utr, input.statementReference))`
    // or a `sql` template carrying it would add an occurrence.
    const uses = (code: string) => stripComments(code).split('statementReference').length - 1;
    const writer = read(MODULES[0]!);
    expect(uses(writer)).toBe(2);
    expect(stripComments(writer)).toContain('isSameStatementReference(input.statementReference, receipt.utr)');
    // POSITIVE CONTROL — a planted query that carries it is caught.
    expect(uses(`${writer}\nawait db.select().from(vyawasthaShulkReceipts).where(eq(vyawasthaShulkReceipts.utr, input.statementReference));\n`)).toBe(3);
    // …and in the handler the wire field is read ONCE — passed to the writer — ⛔ into an audit context or a log line.
    const handler = stripComments(read(MODULES[2]!));
    expect(handler.split('statement_reference').length - 1).toBe(1);
    expect(handler).toContain('statementReference: body.statement_reference');
  });

  it('⛔⛔ Story 6.23a (AC10; invariant 7) — the warnings module and the late-reason writer ⛔ never decrypt', () => {
    // ⭐ The post-death warning at the gate and on the console is read from the live determination's MARKS (fact 2);
    // the only date-decrypt stays where it already was — the audited timeline read. A `decrypt` here would move a
    // Tier-1 read into the approval path.
    for (const f of ['packages/domain/src/claim/approval-warnings.ts', 'packages/domain/src/claim/approval-warnings-persist.ts']) {
      const code = stripComments(read(f));
      // Story 6.27b (BF3, AC2) — the neighbour-answer fragment selects codes and window indexes ONLY: ⛔ never the answer's
      // ciphertext, in raw SQL (`value_ciphertext`) OR through a Drizzle column (`valueCiphertext`).
      for (const forbidden of ['decrypt', 'nameCiphertext', 'mobileCiphertext', 'getMemberNominees', 'certificate_date_ciphertext', 'accepted_date_ciphertext', 'value_ciphertext', 'valueCiphertext']) {
        expect(code.includes(forbidden), `${f} reached for '${forbidden}'`).toBe(false);
      }
    }
    // ⭐ Teeth (Story 6.27b): the SAME scan of the reply writer DOES find the answer's ciphertext column — so a green above
    // is ⛔ not a vacuous string match.
    expect(stripComments(read('packages/domain/src/claim/peer-mesh-reply.ts')).includes('value_ciphertext')).toBe(true);
  });

  it('⛔⛔ Story 6.27a (Trap 9, AC9) — the reply writer, the answer window and the questionnaire engine ⛔ never decrypt (the HANDLER does, before the locks)', () => {
    for (const f of [
      'packages/domain/src/claim/peer-mesh-reply.ts',
      'packages/domain/src/claim/answer-window.ts',
      'packages/domain/src/questionnaires/answers.ts',
      'packages/domain/src/questionnaires/registry.ts',
      'packages/domain/src/questionnaires/validator.ts',
      // ⭐ Story 6.27d (AC3, Trap 9) — the comparison never decrypts (keyed indexes only) and the note writer stores the
      // ciphertext the HANDLER encrypted before the transaction.
      'packages/domain/src/claim/inspection-discrepancy.ts',
      'packages/domain/src/claim/ground-inspection-persist.ts',
      // ⭐ Story 6.32 (TR2) — the family's answers' writer stores the ciphertext and the code indexes the HANDLER computed.
      'packages/domain/src/claim/ground-inspection-questionnaire.ts',
      'packages/domain/src/questionnaires/ground-inspection.ts',
      // ⭐ Story 6.33 — the chain stores and reads DEFINITIONS (⛔ an answer): ⛔ a decrypt anywhere in it.
      'packages/domain/src/questionnaires/derive.ts',
      'packages/domain/src/questionnaire-versions/parse.ts',
      'packages/domain/src/questionnaire-versions/read.ts',
      'packages/domain/src/questionnaire-versions/write.ts',
    ]) {
      const code = stripComments(read(f));
      // `decryptedLive` (values the handler decrypted) is the one legitimate `decrypt…` token — every DECRYPT CALL is refused.
      for (const forbidden of [/decryptTier1|decryptKycField|decryptMobile|decryptGroundInspection|decryptPeerAnswer/, /from '\.\.\/encryption/, /\bkms\b/i]) {
        expect(forbidden.test(code), `${f} reached for ${String(forbidden)}`).toBe(false);
      }
    }
    // ⭐ TEETH — the same scan FIRES on the handler-side core, which decrypts by design (before the locks).
    expect(/decryptTier1|decryptKycField|decryptMobile|decryptGroundInspection|decryptPeerAnswer/.test(stripComments(read('apps/api/src/modules/claims/peer-request-core.ts')))).toBe(true);
  });

  it('⛔⛔ Story 6.27d (AC3) — the discrepancy comparison ⛔ never reads an answer\'s ciphertext (codes and window indexes only)', () => {
    // ⚠ A SEPARATE assertion, scoped to the comparison only: the shared list above would turn the reply writer red (it
    // writes and reads the ciphertext by design).
    const code = stripComments(read('packages/domain/src/claim/inspection-discrepancy.ts'));
    for (const forbidden of ['value_ciphertext', 'valueCiphertext', 'Ciphertext', 'ciphertext']) {
      expect(code.includes(forbidden), `inspection-discrepancy.ts reached for '${forbidden}'`).toBe(false);
    }
    // ⭐ Teeth — the same scan of the reply writer finds it.
    expect(stripComments(read('packages/domain/src/claim/peer-mesh-reply.ts')).includes('value_ciphertext')).toBe(true);
  });

  it('⛔⛔ Story 6.27d (`-304` Q4 A) — the discrepancy comparison and its writers ⛔ never touch the member\'s medical declaration', () => {
    // *"context only, ⛔ never compared automatically with the member's medical declaration"* — ⛔ no table, ⛔ no column,
    // ⛔ no import from the medical module.
    const FORBIDDEN = [/member_medical_disclosures/, /memberMedicalDisclosures/, /medicalDisclosure/i, /from '\.\.\/medical/];
    for (const f of [
      'packages/domain/src/claim/inspection-discrepancy.ts',
      'packages/domain/src/claim/ground-inspection-persist.ts',
      // ⭐ Story 6.32 (`-304` Q4 A) — the family's cause / illness are ⛔ ever compared with the member's declaration either.
      'packages/domain/src/claim/ground-inspection-questionnaire.ts',
      'packages/domain/src/claim/answer-code-index.ts',
      'packages/domain/src/questionnaires/ground-inspection.ts',
      // ⭐ Story 6.33 (`-304` Q4 A; AC10) — a staff question about cause or illness is ⛔ ever compared with the member's
      // declaration either: ⛔ the chain, its handlers or the word function touch it.
      'packages/domain/src/questionnaires/derive.ts',
      'packages/domain/src/questionnaire-versions/parse.ts',
      'packages/domain/src/questionnaire-versions/read.ts',
      'packages/domain/src/questionnaire-versions/write.ts',
      'apps/api/src/modules/questionnaire-versions/handlers.ts',
      'apps/api/src/modules/claims/questionnaire-words.ts',
    ]) {
      const code = stripComments(read(f));
      for (const re of FORBIDDEN) expect(re.test(code), `${f} reached for ${String(re)}`).toBe(false);
    }
    // ⭐ TEETH — the scan FIRES on a module that reads the declaration by design.
    const positive = stripComments(read('packages/domain/src/medical/disclosure-read.ts'));
    expect(FORBIDDEN.some((re) => re.test(positive))).toBe(true);
    // ⭐ And on an import specimen (the shape a "helpful" cross-check would take).
    expect(FORBIDDEN.some((re) => re.test("import { readMemberMedicalDisclosure } from '../medical/disclosure-read.js';"))).toBe(true);
  });

  it('⛔ the APPROVAL GATES decide on recorded verdicts and timestamps — never on names', () => {
    const code = stripComments(read('packages/domain/src/claim/nominee-name-check.ts'));
    // The gate's vocabulary: verdicts, tokens, timestamps.
    expect(code).toContain('nomineeNameCheckPasses');
    expect(code).toContain('isNomineeNameCheckCurrent');
    // ⛔ And no decryption anywhere in the module that owns the gate.
    expect(code.includes('decrypt')).toBe(false);
    expect(code.includes('nameCiphertext')).toBe(false);
  });

  it('⛔⛔ Story 6.24b (RB8) — the suspicion refusal READ is ref-only: it returns a version id, ⛔ never a number or a name', () => {
    // ⭐ 6.24a's FENCED_FILES comment said *"⛔ no decrypt (asserted below)"* with ⛔ no assertion behind it; RF9's
    // `readSuspicionRefusalRecipient` now lives here, so the convention becomes a check. The API reads the ciphertext by
    // VERSION ID, after it.
    const code = stripComments(read('packages/domain/src/claim/suspicion-refusal.ts'));
    for (const forbidden of ['mobileCiphertext', 'nameCiphertext', 'decrypt', 'getMemberNominees', 'getNomineeVersionsByIds']) {
      expect(code.includes(forbidden), `suspicion-refusal.ts reached for '${forbidden}'`).toBe(false);
    }
    expect(code).toContain('getEffectiveNomineeDeclaration');
  });

  it('⛔⛔ Story 6.24b (RB8) — the suspicion NOTICES module returns ciphertext AS STORED, ⛔ never decrypts', () => {
    // The FENCED_FILES comment above said *"It returns ciphertext AS STORED and ⛔ never decrypts"* with ⛔ no
    // assertion behind it — code review round 3 added this one, by the same convention as the sibling test above.
    // Unlike `suspicion-refusal.ts` (ref-only, ⛔ no ciphertext at all), this module DOES return `mobileCiphertext` —
    // the invariant is narrower: it never calls a decrypt helper, and never reaches `getMemberNominees` (RF9's
    // forbidden latest-nominee fallback once a refusal stands).
    // ⚠ Story 6.29 (`2026-10-10-302` RN5): the module now OWNS the `detail` vocabulary, which names the jobs child's
    // `decrypt_failed:*` step — so the decrypt arm matches a decrypt CALL, ⛔ the bare word (6.25's sibling fence below, RE8's form).
    const code = stripComments(read('packages/domain/src/claim/suspicion-notice.ts'));
    expect(code).toContain('mobileCiphertext');
    for (const forbidden of [/decrypt\w*\s*\(/i, /\bkms\b/i, /\bencryption\b/, /getMemberNominees/, /nameCiphertext/]) {
      expect(forbidden.test(code), `suspicion-notice.ts reached for ${String(forbidden)}`).toBe(false);
    }
  });

  it('⛔⛔ Story 6.27c (BF16, Trap 9) — the neighbours\' TEXT module returns the mobile ciphertext AS STORED, ⛔ never decrypts, ⛔ a name', () => {
    // The 6.24b arm's form: the module names the child's `decrypt_failed:tier1` step in its `detail` vocabulary, so the decrypt arm
    // matches a decrypt CALL, ⛔ the bare word.
    const code = stripComments(read('packages/domain/src/claim/peer-mesh-request.ts'));
    expect(code).toContain('mobileCiphertext');
    for (const forbidden of [/decrypt\w*\s*\(/i, /\bkms\b/i, /\bencryption\b/, /nameCiphertext/, /getMemberKycProfile/]) {
      expect(forbidden.test(code), `peer-mesh-request.ts reached for ${String(forbidden)}`).toBe(false);
    }
  });

  it('⛔⛔ Story 6.31 (T15) — the WhatsApp REMINDER module returns the mobile ciphertext AS STORED, ⛔ never decrypts, ⛔ a name', () => {
    // The 6.27c arm's form: the module names the child's `decrypt_failed:tier1` step in its `detail` vocabulary, so the decrypt arm
    // matches a decrypt CALL, ⛔ the bare word.
    const code = stripComments(read('packages/domain/src/claim/peer-mesh-wa-reminder.ts'));
    expect(code).toContain('mobileCiphertext');
    for (const forbidden of [/decrypt\w*\s*\(/i, /\bkms\b/i, /\bencryption\b/, /nameCiphertext/, /getMemberKycProfile/]) {
      expect(forbidden.test(code), `peer-mesh-wa-reminder.ts reached for ${String(forbidden)}`).toBe(false);
    }
  });

  it('⛔⛔ Story 6.25 (RE8, ADR-0040) — the STAFF EMAIL modules ⛔ never decrypt; Q2 projects ONLY the address ciphertext', () => {
    // The staff email's child decrypts in `apps/jobs`, AFTER the claiming commit (Invariant 3) — so ⛔ decrypt helper, ⛔ KMS and
    // ⛔ name field may appear in the domain half. Q2's ONE projected column is pinned by the jobs-side identity-read fence too.
    for (const rel of ['packages/domain/src/claim/suspicion-staff-email.ts', 'packages/domain/src/claim/staff-email-identity-read.ts']) {
      const code = stripComments(read(rel));
      // A decrypt CALL (⛔ the `decrypt_failed` detail word, which names the jobs child's step), any KMS / encryption seam, a name.
      for (const forbidden of [/decrypt\w*\s*\(/i, /\bkms\b/i, /\bencryption\b/, /nameCiphertext|display_?name/i]) {
        expect(forbidden.test(code), `${rel} reached for ${String(forbidden)}`).toBe(false);
      }
    }
    expect(stripComments(read('packages/domain/src/claim/staff-email-identity-read.ts'))).toContain('SELECT se_q2.email_ciphertext FROM admin_credentials');
  });

  it('⛔ the clerical vocabulary carries no escape hatch and no transliteration', () => {
    // A future `other` would let a District Admin approve past the judgement cl.6 asked them to
    // make; a future `transliteration` would reverse `-227` cl.9 outright.
    const code = read('packages/domain/src/claim/nominee-name-check.ts');
    const tuple = /NOMINEE_NAME_CLERICAL_REASONS = \[([^\]]*)\]/.exec(code);
    expect(tuple, 'the clerical-reason tuple could not be found').not.toBeNull();
    const values = tuple![1]!;
    expect(values).toContain('initial');
    expect(values).toContain('married_name');
    expect(values).toContain('bank_shortened_name');
    expect(values).not.toContain('other');
    expect(values).not.toContain('transliteration');
  });
});
