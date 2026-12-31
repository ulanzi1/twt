// The EFFECTIVE nominee declaration — the declaration IN FORCE AT THE DEATH, per the District Admin's
// determination (Story 6.20, Task 3; D5, D6, D15, D17; AC4, AC5, AC6). Transport-free.
//
// `2026-09-20-234` consequence 3: *"Story 6.18 … its AC2 names read, its declaration token and its
// two-names comparison must read the declaration in force at the death, ⛔ not the current rows."*
// This module is that read. `member_nominees` is ⛔ NOT it — the projection is always the LATEST
// version (D16), which after a post-death change is the WRONG nominee.
//
// ── The selection rule (D5) ──────────────────────────────────────────────────────────────────────
// Per rank, the STANDING version is the HIGHEST `version_no` among the versions the live determination
// marks `stands`. ⚠ An AUTHOR READING of *"the nominee the member originally chose"* (`-235` AA), ⛔ not
// the Panel's words: every pre-death change is *"assumed to be done by member"* (`-235` Y), so the LAST
// pre-death version is as much the member's own choice as the first.
//   · a version with NO item does ⛔ not stand (fail-closed);
//   · a standing `vacated` tombstone means the rank is EMPTY (T9 — a 2→1 before the death);
//   · then (D17(c); ⭐ Story 6.22c DL3) a disqualification finding removes the PERSON it names — matched by the ROOT of the standing
//     version's correction chain, ⛔ by rank — and RE-RANKS the survivor.
// The splits are DERIVED from the resulting rank set (`{1}` ⇒ 100, `{1,2}` ⇒ 75/25, R4) — ⛔ never read
// off the versions' stored `split_pct`, which can come from DIFFERENT declarations on a 1→2 / 2→1
// straddle (D17(a)).
//
// ── Fail-closed states (D1, D5, D15, D17) ────────────────────────────────────────────────────────
//   · `undetermined` — no live determination (a correction may have superseded it — D7);
//   · `unversioned`  — a `member_nominees` rank has ⛔ no version (⛔ no backfill — a dev DB is reset);
//   · `empty`        — nobody stands;
//   · `incoherent`   — a standing set that is neither `{1}` nor `{1,2}` without a disqualification;
//   · `person_unconfirmed` — ⭐ Story 6.22c (DL3, N1): a live finding exists and somebody stands who was ⛔ standing when it was recorded.
//     Whether they are the person found is a District Admin's answer, ⛔ this module's: the claim waits until it is given.
// `empty` says WHY (`emptiedBy`): only a set emptied by a FINDING opens the succession route (TR3).
//
// ⭐ `succession` (Story 6.22c DL6) — a set emptied by a finding, and a LIVE authorisation to pay one person who proved succession, given on
// THIS declaration. `entries` stays `[]`: that person is ⛔ a nominee, and ⛔ a fake one is ever written into the member's declaration. An
// authorisation given on another declaration ⛔ counts, for good — ⭐ but for ONE case (Story 6.45 DL9; `2026-12-31-750` Q2 (b) B: *"the payment is
// not touched"*): on a claim ALREADY `approved` / `settled` whose contact record names that person, the yes it was approved on keeps counting,
// whatever staff say later about somebody else's refused claim of the same death.
//
// ⭐ Findings, answers and set-asides are read by (Pariwar, deceased member), ⛔ by claim (Story 6.22c DL16; `2026-12-25-649` Q7 A).
// Each carries a TOKEN too, so a name check recorded against one of these states goes STALE the moment
// a determination makes the declaration effective. ⭐ The fail-closed token also folds in each rank's
// HIGHEST `version_no` (the version heads): a correction supersedes the determination AND appends a
// version, so the post-correction `undetermined` token differs from the pre-determination one — ⛔ an old
// name check never becomes "current" again (code review 2026-09-24).
//
// ⭐ ONE SQL ROUND-TRIP, per-claim AND bulk. Site F (`readNomineeNameCheckFlagsBulk`) serves the
// correction queue AND the State Trustee's cycle-freeze pending list — a per-claim call there would be an
// N+1 across the whole list (the bound `getMemberNomineeDeclarationRefsBulk` existed for). And the
// console's read ceiling (T7) is paid ONCE: this replaces the single `getMemberNomineeDeclarationRefs`
// read the console made before, read-for-read.
//
// ⛔⛔ TRAP 1 / TRAP 4 / INVARIANT 6: ⛔ no name, ⛔ no ciphertext, ⛔ no hash of a name — ranks, version
// ids, instants and a determination id. The names read (site C) resolves ciphertext by VERSION ID, in
// the handler, after authorization.
// ⛔⛔ T5(b): this module must ⛔ NEVER import `claim/events.ts` (the TDZ cycle `nominee-name-check-read.ts`
// exists to avoid) — and it does not need to.

import { createHash } from 'node:crypto';

import { sql } from 'drizzle-orm';

import { istMidnightAt } from '../cycle-calendar/holiday-resolver.js';
import type { Db } from '../db.js';
import type {
  ClaimId,
  ClaimSuccessionClaimId,
  MemberId,
  NomineeDeterminationId,
  NomineeVersionId,
  PariwarId,
} from '../ids/index.js';
import { nomineeVersionRootSql } from './nominee-person.js';

/** One rank of the effective declaration. ⛔ No name, ⛔ no ciphertext. */
export interface EffectiveNomineeEntry {
  /** The rank this nominee holds in the EFFECTIVE set (after any D17(c) re-rank). */
  readonly rank: 1 | 2;
  /** The rank the version was DECLARED at (differs from `rank` only after a re-rank). */
  readonly declaredRank: 1 | 2;
  readonly versionId: NomineeVersionId;
  readonly versionNo: number;
  readonly effectiveAt: Date;
  /** DERIVED from the effective rank set — ⛔ never the version's stored `split_pct` (D17(a)). */
  readonly splitPct: 100 | 75 | 25;
}

export type EffectiveNomineeDeclarationStatus =
  | 'effective'
  | 'undetermined'
  | 'unversioned'
  | 'empty'
  | 'incoherent'
  | 'person_unconfirmed'
  | 'succession';

/**
 * ⭐ Story 6.22c (AC14) — whom a declaration lets anybody write to, call, name or pay. EXHAUSTIVE on purpose: a new status does ⛔ compile until
 * somebody has decided it HERE, and every consumer that acts toward a person asks THIS (⛔ `status !== 'effective'`, which silently swallows
 * a new one).
 */
export type DeclarationPayee = 'nominees' | 'authorised_person' | 'nobody';
export function payeeOfDeclaration(status: EffectiveNomineeDeclarationStatus): DeclarationPayee {
  switch (status) {
    case 'effective':
      return 'nominees';
    case 'succession':
      return 'authorised_person';
    case 'undetermined':
    case 'unversioned':
    case 'empty':
    case 'incoherent':
    case 'person_unconfirmed':
      // `person_unconfirmed` — ⛔ anybody while the question is open: one of those standing may be the person found.
      return 'nobody';
    default: {
      const undecided: never = status;
      throw new Error(`[nominee-effective] undecided declaration status ${String(undecided)}`);
    }
  }
}

/**
 * ⭐ Story 6.22c (AC8, AC14) — the correction roots ⛔ nobody may write to, call, offer or remind: every person a live finding names, and everybody
 * standing whom a District Admin has ⛔ yet told apart from them. Empty for a death with ⛔ finding.
 */
export function withheldNomineeRoots(d: Pick<EffectiveNomineeDeclaration, 'foundRootVersionIds' | 'standing'>): ReadonlySet<string> {
  return new Set<string>([
    ...d.foundRootVersionIds,
    ...d.standing.filter((p) => p.unansweredFindingIds.length > 0).map((p) => p.rootVersionId as string),
  ]);
}

/** Why nobody stands: a finding removed at least one standing person and ⛔ other stands, or the determination left nobody. */
export type NomineeDeclarationEmptiedBy = 'disqualification' | 'determination';

/** Who a finding names, as the accessor needs it: ids only (⛔ a name). */
export interface NomineeDisqualification {
  readonly findingId: string;
  /** The root of the person found. */
  readonly rootVersionId: string;
  /** The root of the nominee who stood beside them then — ⛔ ever asked about. */
  readonly besideRootVersionId: string | null;
  /** The answers and set-asides recorded in THIS finding's investigation. */
  readonly steps: readonly {
    readonly stepId: string;
    readonly step: 'version_same_person' | 'version_different_person' | 'review_set_aside';
    readonly rootVersionId: string;
  }[];
}

/** One person the determination leaves standing, before any re-rank. */
export interface StandingNominee {
  readonly declaredRank: 1 | 2;
  readonly versionId: NomineeVersionId;
  readonly rootVersionId: NomineeVersionId;
  /** The live finding that removes them, or `null`. */
  readonly disqualifiedByFindingId: string | null;
  /** The live findings for which nobody has said yet whether this is the person found. Empty for a removed person. */
  readonly unansweredFindingIds: readonly string[];
}

export interface EffectiveNomineeDeclaration {
  readonly claimCaseId: ClaimId;
  readonly deceasedMemberId: MemberId;
  readonly status: EffectiveNomineeDeclarationStatus;
  /** The live determination, or `null` when there is none. */
  readonly determinationId: NomineeDeterminationId | null;
  /** Empty unless `status === 'effective'`. */
  readonly entries: readonly EffectiveNomineeEntry[];
  /** Set iff `status === 'empty'` (and `'disqualification'` when `status === 'succession'`). */
  readonly emptiedBy: NomineeDeclarationEmptiedBy | null;
  /** The live authorisation — set iff `status === 'succession'`. */
  readonly successionClaimId: ClaimSuccessionClaimId | null;
  /** Everybody the live determination leaves standing, the removed ones included. Empty when `unversioned` / `undetermined`. */
  readonly standing: readonly StandingNominee[];
  /** The roots of every person a LIVE finding for this death names, whether or not they stand here. */
  readonly foundRootVersionIds: readonly string[];
  /**
   * ⭐ Story 6.45 (DL5) — the roots EVERY live finding of the death has settled and ⛔ none names: whoever stood beside the person found, and
   * whoever a District Admin has told apart from them. By DEATH, so on every status, a claim with ⛔ determination included; `[]` when ⛔ finding is
   * live. ⛔ In no token.
   */
  readonly clearedRootVersionIds: readonly string[];
  /** The live findings for this death — set aside ones are ⛔ here. */
  readonly liveFindingIds: readonly string[];
  /** TRUE once any finding was recorded for the death, set aside since or not (Story 6.22c AC7). */
  readonly everFound: boolean;
  /**
   * The STALENESS TOKEN a name check is recorded against (AC5). Derived from the status, the
   * determination id, each effective rank's VERSION ID and any disqualification — ⛔ never a name or a
   * hash of one (Trap 4). A new determination, a correction (which supersedes the determination) or a
   * disqualification finding each move it.
   */
  readonly token: string;
}

/** The claim was not found in this Pariwar (the accessor never guesses a deceased member). */
export class EffectiveNomineeDeclarationClaimNotFoundError extends Error {
  public readonly name = 'EffectiveNomineeDeclarationClaimNotFoundError';
  public constructor(public readonly claimCaseId: string) {
    super(`[nominee-effective] claim ${claimCaseId} not found in this Pariwar`);
  }
}

/**
 * D6 — does a version whose position in time is `effectiveAt` STAND against a certificate date?
 * It stands iff `effectiveAt` is BEFORE the IST start-of-day of `certificateDate` (`YYYY-MM-DD`): a change
 * on an earlier calendar day stands; the day of death and after are discarded (`-235` Y).
 *
 * ⭐ PURE, and used ONLY to VALIDATE the District Admin's marks (the writer refuses a mark that disagrees)
 * — ⛔ never to pre-select, highlight, label or auto-mark anything (invariant 1, AC3). ⚠ `effectiveAt`,
 * ⛔ not `recorded_at`: a correction inherits the corrected version's position (invariant 5).
 * ⚠ AMENDED by `2026-09-28-261` D1 (built by Story 6.23a): *"highlight, label"* is superseded — the system now
 * SHOWS a warning on a version dated on or after the death, and `approval-warnings.ts`'s `isPostDeathVersion`
 * calls this to decide it (the timeline's by-date derivation). ⛔ Pre-selecting, pre-marking, sorting by it and
 * deciding anything stay banned. The text above is kept as the record of what it said.
 */
export function versionStandsAt(effectiveAt: Date, certificateDate: string): boolean {
  return effectiveAt.getTime() < istMidnightAt(certificateDate).getTime();
}

/** R4 — the split is a function of the effective rank set, ⛔ never of a stored value. */
function derivedSplit(rankCount: number, rank: 1 | 2): 100 | 75 | 25 {
  if (rankCount === 1) return 100;
  return rank === 1 ? 75 : 25;
}

function tokenOf(parts: readonly string[]): string {
  return createHash('sha256')
    .update(`nominee-declaration:v2:${parts.join('|')}`)
    .digest('hex')
    .slice(0, 32);
}

interface RawStanding {
  rank: number;
  version_id: string;
  version_no: number;
  kind: string;
  effective_at: string;
  root_version_id: string;
}

interface RawFinding {
  finding_id: string;
  root_version_id: string;
  beside_root_version_id: string | null;
  steps: { step_id: string; step: NomineeDisqualification['steps'][number]['step']; root_version_id: string }[] | null;
}

type RawRow = {
  claim_case_id: string;
  deceased_member_id: string;
  determination_id: string | null;
  standing: RawStanding[] | null;
  projection_ranks: number[] | null;
  versioned_ranks: number[] | null;
  findings: RawFinding[] | null;
  authorisation: { succession_claim_id: string; declaration_token: string; paid_to_them: boolean } | null;
  version_heads: string[] | null;
};

/**
 * Whom ONE finding still reaches. A review that sets it aside for the person it NAMES ends the whole finding; one that sets it aside for a
 * person added by a "same person" answer releases that person only.
 */
function reachOf(f: NomineeDisqualification): { readonly live: boolean; readonly roots: ReadonlySet<string>; readonly settled: ReadonlySet<string> } {
  const setAside = new Set(f.steps.filter((s) => s.step === 'review_set_aside').map((s) => s.rootVersionId));
  if (setAside.has(f.rootVersionId)) return { live: false, roots: new Set(), settled: new Set() };
  const same = f.steps.filter((s) => s.step === 'version_same_person').map((s) => s.rootVersionId);
  const roots = new Set([f.rootVersionId, ...same].filter((r) => !setAside.has(r)));
  // ⛔ Question left about: the person found, the one who stood beside them, and anybody answered about.
  const settled = new Set([f.rootVersionId, ...f.steps.map((s) => s.rootVersionId)]);
  if (f.besideRootVersionId !== null) settled.add(f.besideRootVersionId);
  return { live: true, roots, settled };
}

/** Build the effective declaration from one raw row. Pure — exported for the unit tests. */
export function resolveEffectiveNomineeDeclaration(input: {
  claimCaseId: string;
  deceasedMemberId: string;
  determinationId: string | null;
  standing: readonly {
    rank: number;
    versionId: string;
    versionNo: number;
    kind: string;
    effectiveAt: Date;
    /** The root of the version's correction chain (the version itself when it corrects nothing). */
    rootVersionId: string;
  }[];
  projectionRanks: readonly number[];
  versionedRanks: readonly number[];
  /** Every `nominee_disqualified` finding for this DEATH in the Pariwar (DL16), with its answers and set-asides. */
  findings: readonly NomineeDisqualification[];
  /** `rank:highest version_no` per versioned rank — folded into the FAIL-CLOSED token only. */
  versionHeads?: readonly string[];
  /**
   * This claim's authorisation to pay a person who proved succession, with the token of the declaration it was given on (DL6). `paidToThem`
   * (Story 6.45 DL9): the claim is `approved` / `settled` AND its contact record names this very person.
   */
  authorisation?: { readonly successionClaimId: string; readonly declarationToken: string; readonly paidToThem?: boolean } | null;
}): EffectiveNomineeDeclaration {
  const reaches = input.findings.map((f) => ({ findingId: f.findingId, ...reachOf(f) }));
  const live = reaches.filter((r) => r.live);
  const found = new Set(live.flatMap((r) => [...r.roots]));
  const base = {
    claimCaseId: input.claimCaseId as ClaimId,
    deceasedMemberId: input.deceasedMemberId as MemberId,
    determinationId: (input.determinationId ?? null) as NomineeDeterminationId | null,
    foundRootVersionIds: [...found].sort(),
    // ⛔ "some": a root one finding has settled may still be the person another one names.
    clearedRootVersionIds: [...new Set(live.flatMap((r) => [...r.settled]))].filter((root) => !found.has(root) && live.every((r) => r.settled.has(root))).sort(),
    liveFindingIds: live.map((r) => r.findingId).sort(),
    // TRUE once ANY finding was recorded, set aside since or not — a check older than either is stale and somebody must redo it (AC7).
    everFound: input.findings.length > 0,
  };
  // ⭐ The finding part of the token. `x=` is EVERY finding and `a=` every answer and set-aside, by id: a review that sets a finding aside must
  // ⛔ bring the pre-finding token (and the old name check) back to life (DL13). With ⛔ finding both parts read exactly as before 6.22c.
  const disq = input.findings.map((f) => f.findingId).sort().join(',');
  const acts = input.findings.flatMap((f) => f.steps.map((s) => s.stepId)).sort().join(',');
  const findingParts = acts === '' ? [`x=${disq}`] : [`x=${disq}`, `a=${acts}`];
  const heads = [...(input.versionHeads ?? [])].sort().join(',');
  const failClosed = (
    status: Exclude<EffectiveNomineeDeclarationStatus, 'effective' | 'succession'>,
    standing: readonly StandingNominee[] = [],
    emptiedBy: NomineeDeclarationEmptiedBy | null = null,
  ) => ({
    ...base,
    status,
    entries: [],
    emptiedBy,
    successionClaimId: null,
    standing,
    token: tokenOf([status, `d=${input.determinationId ?? '-'}`, ...findingParts, `h=${heads}`]),
  });

  // D1 — a projection rank with ⛔ no version FAILS CLOSED (⛔ no backfill, ⛔ nothing fabricated).
  if (input.projectionRanks.some((r) => !input.versionedRanks.includes(r))) return failClosed('unversioned');
  if (input.determinationId === null) return failClosed('undetermined');

  // D5 — the highest `stands` version per rank (the SQL already picked it); a vacated one empties the rank.
  const declared = input.standing.filter((s) => s.kind === 'declared').sort((a, b) => a.rank - b.rank);
  const people = declared.map((s) => {
    // D17(c), ⭐ by PERSON — a disqualified nominee is removed before the re-rank.
    const by = live.find((r) => r.roots.has(s.rootVersionId))?.findingId ?? null;
    return {
      row: s,
      person: {
        declaredRank: s.rank as 1 | 2,
        versionId: s.versionId as NomineeVersionId,
        rootVersionId: s.rootVersionId as NomineeVersionId,
        disqualifiedByFindingId: by,
        unansweredFindingIds: by !== null ? [] : live.filter((r) => !r.settled.has(s.rootVersionId)).map((r) => r.findingId).sort(),
      } satisfies StandingNominee,
    };
  });
  const standing = people.map((p) => p.person);
  const survivors = people.filter((p) => p.person.disqualifiedByFindingId === null).map((p) => p.row);
  if (survivors.length === 0) {
    const empty = failClosed('empty', standing, people.length > 0 ? 'disqualification' : 'determination');
    const authorised = input.authorisation ?? null;
    // ⭐ DL6 / N6 — given on THIS declaration, or it does ⛔ count. The token carries every finding, answer and set-aside and the determination.
    // ⭐ Story 6.45 DL9 — or the claim was approved to pay THIS person. ⛔ "Any live yes on a paid claim": one that had lapsed before a nominee was
    // paid would count again.
    const counts = authorised !== null && (authorised.declarationToken === empty.token || authorised.paidToThem === true);
    if (empty.emptiedBy !== 'disqualification' || !counts) return empty;
    return {
      ...empty,
      status: 'succession',
      successionClaimId: authorised.successionClaimId as ClaimSuccessionClaimId,
      token: tokenOf(['succession', `d=${input.determinationId}`, ...findingParts, `s=${authorised.successionClaimId}`]),
    };
  }

  const rankSet = survivors.map((s) => s.rank);
  const isCoherent = rankSet.length === 1 ? rankSet[0] === 1 : rankSet[0] === 1 && rankSet[1] === 2;
  // ⭐ D17(c): a lone rank-2 survivor is legitimate ONLY when the person standing at rank 1 was disqualified — they are RE-RANKED
  // to rank 1, so there stays exactly ONE definition of a valid declaration ({1} or {1,2}).
  const reRank =
    !isCoherent &&
    rankSet.length === 1 &&
    rankSet[0] === 2 &&
    people.some((p) => p.row.rank === 1 && p.person.disqualifiedByFindingId !== null);
  if (!isCoherent && !reRank) return failClosed('incoherent', standing);
  // ⭐ Story 6.22c (N1) — somebody stands whom ⛔ human has told apart from a person found: the claim waits for the answer.
  if (standing.some((p) => p.unansweredFindingIds.length > 0)) return failClosed('person_unconfirmed', standing);

  const entries: EffectiveNomineeEntry[] = survivors.map((s, i) => {
    const rank = (reRank ? 1 : s.rank) as 1 | 2;
    return {
      rank,
      declaredRank: s.rank as 1 | 2,
      versionId: s.versionId as NomineeVersionId,
      versionNo: s.versionNo,
      effectiveAt: s.effectiveAt,
      splitPct: derivedSplit(survivors.length, (i === 0 ? 1 : 2) as 1 | 2),
    };
  });
  return {
    ...base,
    status: 'effective',
    entries,
    emptiedBy: null,
    successionClaimId: null,
    standing,
    token: tokenOf([
      'effective',
      `d=${input.determinationId}`,
      ...entries.map((e) => `${e.rank}:${e.versionId}`),
      ...findingParts,
    ]),
  };
}

/**
 * The raw read, for ANY number of claims, in ONE statement. Every sub-select is RLS-scoped and carries
 * the explicit `pariwar_id` predicate. Raw SQL with explicit aliases (⛔ never a Drizzle correlated
 * subquery — [[project_epic6_drizzle_correlated_subquery_bug]]).
 * ⭐ Story 6.24b (RB15) — `asOf` selects the determination LIVE AT THAT INSTANT instead of the live one (half-open:
 * `decided_at <= asOf AND (superseded_at IS NULL OR superseded_at > asOf)` — a redetermination stamps the old row's
 * `superseded_at` and the new row's `decided_at` with the same `now()`, so at most one row matches), and bounds the
 * disqualification findings to `recorded_at <= asOf` and (Story 6.22c) their answers and set-asides to `acted_at <= asOf`. The selection
 * RULE is the same — ⛔ a copy of it.
 * ⭐ Story 6.45 (DL9) — `paid_to_them` reads the claim's state and contact record as they are NOW, also with `asOf`.
 */
async function readRaw(
  db: Db,
  pariwarId: PariwarId,
  claimCaseIds: readonly ClaimId[],
  asOf?: Date | string,
): Promise<RawRow[]> {
  if (claimCaseIds.length === 0) return [];
  const ids = sql.join(
    claimCaseIds.map((id) => sql`${id}::uuid`),
    sql`, `,
  );
  // ⚠ A `Date` is MILLISECOND-precise and Postgres MICROSECOND-precise — an instant read from the DB is passed as its exact
  // text (`asOf: string`), else a determination decided in the same microsecond-range would fall outside (`decided_at <=`).
  const at = asOf === undefined ? null : typeof asOf === 'string' ? asOf : asOf.toISOString();
  const determinationAt =
    at === null
      ? sql`d.superseded_at IS NULL`
      : sql`d.decided_at <= ${at}::timestamptz AND (d.superseded_at IS NULL OR d.superseded_at > ${at}::timestamptz)`;
  const findingAt = at === null ? sql`` : sql` AND f.recorded_at <= ${at}::timestamptz`;
  const stepAt = at === null ? sql`` : sql` AND ns.acted_at <= ${at}::timestamptz`;
  const authorisationAt =
    at === null
      ? sql`sc.status = 'authorised' AND sc.voided_at IS NULL`
      : sql`sc.status IN ('authorised', 'withdrawn') AND sc.decided_at <= ${at}::timestamptz
            AND (sc.voided_at IS NULL OR sc.voided_at > ${at}::timestamptz) AND (sc.withdrawn_at IS NULL OR sc.withdrawn_at > ${at}::timestamptz)`;
  const result = await db.execute<RawRow>(sql`
    SELECT c.claim_case_id,
           c.deceased_member_id,
           d.determination_id,
           (
             SELECT json_agg(json_build_object(
                      'rank', s.rank, 'version_id', s.version_id, 'version_no', s.version_no,
                      'kind', s.kind, 'effective_at', s.effective_at,
                      'root_version_id', ${nomineeVersionRootSql(sql`s.version_id`)}))
               FROM (
                 SELECT DISTINCT ON (v.rank) v.rank, v.version_id, v.version_no, v.kind, v.effective_at
                   FROM member_nominee_versions v
                   JOIN nominee_determination_items i
                     ON i.version_id = v.version_id
                    AND i.determination_id = d.determination_id
                    AND i.mark = 'stands'
                  WHERE v.pariwar_id = c.pariwar_id
                    AND v.member_id = c.deceased_member_id
                  ORDER BY v.rank, v.version_no DESC
               ) s
           ) AS standing,
           (
             SELECT array_agg(mn.rank ORDER BY mn.rank)
               FROM member_nominees mn
              WHERE mn.pariwar_id = c.pariwar_id AND mn.member_id = c.deceased_member_id
           ) AS projection_ranks,
           (
             SELECT array_agg(DISTINCT v2.rank)
               FROM member_nominee_versions v2
              WHERE v2.pariwar_id = c.pariwar_id AND v2.member_id = c.deceased_member_id
           ) AS versioned_ranks,
           (
             SELECT json_agg(json_build_object(
                      'finding_id', f.finding_id,
                      'root_version_id', f.nominee_root_version_id,
                      'beside_root_version_id', f.beside_root_version_id,
                      'steps', (
                        SELECT json_agg(json_build_object('step_id', ns.step_id, 'step', ns.step, 'root_version_id', ns.nominee_root_version_id))
                          FROM claim_nominee_investigation_steps ft
                          JOIN claim_nominee_investigation_steps ns
                            ON ns.pariwar_id = ft.pariwar_id
                           AND ns.investigation_id = ft.investigation_id
                           AND ns.step IN ('version_same_person', 'version_different_person', 'review_set_aside')${stepAt}
                         WHERE ft.pariwar_id = f.pariwar_id
                           AND ft.finding_id = f.finding_id)))
               FROM claims fc
               JOIN claim_nominee_findings f
                 ON f.pariwar_id = fc.pariwar_id
                AND f.claim_case_id = fc.claim_case_id
                AND f.kind = 'nominee_disqualified'${findingAt}
              WHERE fc.pariwar_id = c.pariwar_id
                AND fc.deceased_member_id = c.deceased_member_id
           ) AS findings,
           (
             SELECT json_build_object('succession_claim_id', sc.succession_claim_id, 'declaration_token', sc.declaration_token,
                      'paid_to_them', c.current_state IN ('approved', 'settled') AND EXISTS (
                        SELECT 1 FROM claim_contacts pc
                         WHERE pc.pariwar_id = c.pariwar_id
                           AND pc.claim_case_id = c.claim_case_id
                           AND pc.claimant_succession_claim_id = sc.succession_claim_id))
               FROM claim_succession_claims sc
              WHERE sc.pariwar_id = c.pariwar_id
                AND sc.claim_case_id = c.claim_case_id
                AND ${authorisationAt}
              ORDER BY sc.decided_at DESC
              LIMIT 1
           ) AS authorisation,
           (
             SELECT array_agg(h.rank || ':' || h.head_no ORDER BY h.rank)
               FROM (
                 SELECT v3.rank, max(v3.version_no) AS head_no
                   FROM member_nominee_versions v3
                  WHERE v3.pariwar_id = c.pariwar_id AND v3.member_id = c.deceased_member_id
                  GROUP BY v3.rank
               ) h
           ) AS version_heads
      FROM claims c
      LEFT JOIN nominee_determinations d
        ON d.pariwar_id = c.pariwar_id
       AND d.claim_case_id = c.claim_case_id
       AND ${determinationAt}
     WHERE c.pariwar_id = ${pariwarId}
       AND c.claim_case_id IN (${ids})
  `);
  return result.rows ?? [];
}

function fromRaw(row: RawRow): EffectiveNomineeDeclaration {
  return resolveEffectiveNomineeDeclaration({
    claimCaseId: row.claim_case_id,
    deceasedMemberId: row.deceased_member_id,
    determinationId: row.determination_id,
    standing: (row.standing ?? []).map((s) => ({
      rank: Number(s.rank),
      versionId: s.version_id,
      versionNo: Number(s.version_no),
      kind: s.kind,
      effectiveAt: new Date(s.effective_at),
      rootVersionId: s.root_version_id,
    })),
    projectionRanks: (row.projection_ranks ?? []).map(Number),
    versionedRanks: (row.versioned_ranks ?? []).map(Number),
    findings: (row.findings ?? []).map((f) => ({
      findingId: f.finding_id,
      rootVersionId: f.root_version_id,
      besideRootVersionId: f.beside_root_version_id,
      steps: (f.steps ?? []).map((x) => ({ stepId: x.step_id, step: x.step, rootVersionId: x.root_version_id })),
    })),
    versionHeads: row.version_heads ?? [],
    authorisation: row.authorisation
      ? {
          successionClaimId: row.authorisation.succession_claim_id,
          declarationToken: row.authorisation.declaration_token,
          paidToThem: row.authorisation.paid_to_them,
        }
      : null,
  });
}

/**
 * The effective declaration of ONE claim — ONE query (D5). ⚠ When its answer gates a write, call it
 * INSIDE the caller's transaction, after the claim row lock (the AC4/AC5 gate posture).
 *
 * @throws EffectiveNomineeDeclarationClaimNotFoundError  the claim is not in this Pariwar
 */
export async function getEffectiveNomineeDeclaration(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
): Promise<EffectiveNomineeDeclaration> {
  const rows = await readRaw(db, pariwarId, [claimCaseId]);
  const row = rows[0];
  if (!row) throw new EffectiveNomineeDeclarationClaimNotFoundError(claimCaseId);
  return fromRaw(row);
}

/**
 * ⭐ Story 6.24b (RB15) — the effective declaration of ONE claim AS IT STOOD at `asOf`: the determination live at that
 * instant (⛔ the live one), routed through the SAME rule (`resolveEffectiveNomineeDeclaration`). The closure text's
 * fallback reads the reversed claim's determination as of the closure (a later re-determination of the reversed claim
 * can name the post-death nominee). ⚠ The projection / version reads stay CURRENT (versions are append-only).
 *
 * @throws EffectiveNomineeDeclarationClaimNotFoundError  the claim is not in this Pariwar
 */
export async function getEffectiveNomineeDeclarationAsOf(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
  /** The instant — a `Date`, or the EXACT `timestamptz` text of an instant read from the DB (microseconds kept). */
  asOf: Date | string,
): Promise<EffectiveNomineeDeclaration> {
  const rows = await readRaw(db, pariwarId, [claimCaseId], asOf);
  const row = rows[0];
  if (!row) throw new EffectiveNomineeDeclarationClaimNotFoundError(claimCaseId);
  return fromRaw(row);
}

/**
 * The effective declarations of MANY claims — still ONE query (D5's bulk form; site F). A claim that is
 * not in this Pariwar is ABSENT from the map; the caller decides what absence means.
 */
export async function getEffectiveNomineeDeclarationBulk(
  db: Db,
  pariwarId: PariwarId,
  claimCaseIds: readonly ClaimId[],
): Promise<Map<string, EffectiveNomineeDeclaration>> {
  const byClaim = new Map<string, EffectiveNomineeDeclaration>();
  const unique = [...new Set(claimCaseIds.map(String))] as ClaimId[];
  for (const row of await readRaw(db, pariwarId, unique)) {
    byClaim.set(row.claim_case_id, fromRaw(row));
  }
  return byClaim;
}
