// The family memorial's PUBLIC reads — and, since Story 11b.5c, the MEMBERS' APP reads at the end of the file, which show the SAME
// version through the drive detail's own visibility predicate (Story 11b.4a, Task 3.2; `#decision-2026-10-27-412` MP2 / MP4; `-391` item 2 — the words
// and photo appear AS THE TRUST APPROVED THEM; `-411` items 2, 3, 6).
//
// ⭐ WHICH VERSION: exactly one per drive — `chain[latestApprovedIndex(chain)]`, the latest approval with ⛔ no withdrawal of any
// kind (11b.4 MA13). ⚠ ⛔ NEVER keyed on the head's state: `[A-omit, pending]` is `with_the_trust` at the head while v1 is still
// the page's. A take-down writes a `helpline` withdrawal on EVERY un-withdrawn version (MP8 (a)), so `latestApprovedIndex` is
// `-1` after it and ⛔ no older approval comes back (Trap 1).
// ⛔ Nothing here decrypts (the API does, OUTSIDE any lock) and ⛔ nothing here applies the switch or the Pariwar kill switch
// (the API's — MP13, `-160` cl.4(e)). The erasure check is the API's sentinel check for the page (Trap 4); the photo route's
// narrow read checks the deceased's `members.state` instead (Task 0.1 (j): every erasure path projects `anonymized`).

import { and, eq, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { PariwarId, PoolId } from '../ids/index.js';
import { MEMBER_DRIVE_DETAIL_VISIBLE_POOL_STATES } from '../pool/member-drive-detail.js';
import { NO_FINDING_ON_DRIVE_CLAIM } from '../pool/public-read.js';
import { SAHYOG_VIVRAN_VISIBLE_POOL_STATES } from '../pool/sahyog-vivran-read.js';
import { claims } from '../schema/claims.js';
import { members } from '../schema/members.js';
import { memorialSubmissions } from '../schema/memorial_submissions.js';
import { pools } from '../schema/pools.js';
import { memorialVersionNamesMembersApp } from './authorisation-copy.js';
import { kinshipRemovedIndexesOf, readMemorialKinshipRemovals } from './kinship-removal-read.js';
import { latestApprovedIndex } from './status.js';
import { readMemorialChain, type MemorialChainLink } from './submission.js';
import type { MemorialKinshipOmission, MemorialOmission, MemorialPhotoMime } from './vocab.js';

/** The version the public page shows — ciphertexts AS STORED, the Trust's omissions, and the photo's key (⛔ never serialised). */
export interface PublicMemorialVersion {
  readonly submissionId: string;
  /**
   * Story 11b.5c (MC2) — the permission version THIS (shown) version was sent under. The public page ignores it; the members' app
   * shows the memorial only when that version names the app (`memorialVersionNamesMembersApp`, `-432` R1 A).
   */
  readonly authorisationCopyVersion: string;
  readonly bodyCiphertext: string;
  readonly altTextCiphertext: string | null;
  readonly omissions: readonly MemorialOmission[];
  /**
   * Story 11b.5a (KL10) — the family list AS STORED (`null` ⇔ the version has ⛔ no list) and the entries the Trust left out. The
   * API decrypts, parses and groups it; a sentinel / bad envelope / unparsable / schema-failing list drops the WHOLE memorial.
   */
  readonly kinshipCiphertext: string | null;
  readonly kinshipOmissions: readonly MemorialKinshipOmission[];
  /**
   * Story 11b.5b (KR5) — the positions of THIS version's list the helpline removed at the named person's own request (ascending).
   * The API passes them, with the omissions, to the grouping helper's left-out input — a removed entry is indistinguishable from
   * one never listed (⛔ no index, count or flag reaches the wire).
   */
  readonly kinshipRemovedIndexes: readonly number[];
  /** The photo the page may show — `null` when ⛔ none was sent or the Trust left it out. */
  readonly photo: { readonly objectKey: string; readonly mime: MemorialPhotoMime } | null;
}

/** The shown link of a chain, or `null` (`latestApprovedIndex === -1`). */
export function shownMemorialLink(chain: readonly MemorialChainLink[]): MemorialChainLink | null {
  const i = latestApprovedIndex(chain);
  return i < 0 ? null : chain[i]!;
}

function publicPhotoOf(link: MemorialChainLink): PublicMemorialVersion['photo'] {
  const s = link.submission;
  if (s.photoObjectKey === null || s.photoMime === null) return null;
  // The Trust left the photo out (MA6) ⇒ ⛔ never on the page.
  if (link.decision?.photoLeftOutReason != null) return null;
  return { objectKey: s.photoObjectKey, mime: s.photoMime };
}

/**
 * ⭐ The page read (MP2) — inside the page handler's EXISTING public scope transaction (⛔ never a second one), for the pool the
 * drive read already resolved. `null` ⇒ the page carries ⛔ no memorial (`familyMemorial: null`).
 */
export async function readPublicMemorial(
  db: Db,
  { pariwarId, poolId }: { readonly pariwarId: PariwarId; readonly poolId: PoolId },
): Promise<PublicMemorialVersion | null> {
  const chain = await readMemorialChain(db, { pariwarId, poolId });
  const shown = shownMemorialLink(chain);
  if (shown === null) return null;
  return {
    submissionId: shown.submission.submissionId,
    authorisationCopyVersion: shown.submission.authorisationCopyVersion,
    bodyCiphertext: shown.submission.bodyCiphertext,
    altTextCiphertext: shown.submission.altTextCiphertext,
    omissions: shown.decision?.omissions ?? [],
    kinshipCiphertext: shown.submission.kinshipCiphertext,
    kinshipOmissions: shown.decision?.kinshipOmissions ?? [],
    kinshipRemovedIndexes: kinshipRemovedIndexesOf(await readMemorialKinshipRemovals(db, { pariwarId, poolId }), shown.submission.submissionId),
    photo: publicPhotoOf(shown),
  };
}

/**
 * ⭐ THE PHOTO ROUTE'S NARROW READ (MP4, Trap 19) — token → pool, restricted to `SAHYOG_VIVRAN_VISIBLE_POOL_STATES` (the page's
 * own visible-drive predicate, imported — ⛔ never re-declared), then the shown version's photo. ⛔ No contributor read, ⛔ no
 * appeal-reversal audit, ⛔ no decrypt: this is the ONLY thing a photo request reads. `null` for every refusal — an unknown
 * token, a hidden pool, ⛔ no shown version, ⛔ no photo, a photo the Trust left out, an ERASED deceased member (Trap 4 —
 * `members.state = 'anonymized'`; the photo object was deleted best-effort, so ⛔ never point at it).
 */
export async function readPublicMemorialPhotoTarget(
  db: Db,
  pariwarId: PariwarId,
  driveToken: string,
): Promise<{ readonly objectKey: string; readonly mime: MemorialPhotoMime } | null> {
  const [pool] = await db
    .select({ poolId: pools.poolId })
    .from(pools)
    .where(
      and(
        eq(pools.pariwarId, pariwarId),
        eq(pools.publicToken, driveToken),
        sql`${pools.currentState} IN (${sql.join(
          SAHYOG_VIVRAN_VISIBLE_POOL_STATES.map((s) => sql`${s}`),
          sql`, `,
        )})`,
        // ⭐ Dated 2026-12-24 (Story 11b.6, AC16): `2026-12-24-626` F2 A — the photo follows its page: ⛔ served once a
        // finding is recorded on the drive's claim. The ONE conjunct, imported (⛔ never re-typed).
        NO_FINDING_ON_DRIVE_CLAIM,
      ),
    )
    .limit(1);
  if (pool === undefined) return null;
  const chain = await readMemorialChain(db, { pariwarId, poolId: pool.poolId as PoolId });
  const shown = shownMemorialLink(chain);
  if (shown === null) return null;
  return shownPhotoOfLiveDeceased(db, pariwarId, shown);
}

/**
 * The shown version's photo — `null` when ⛔ none is shown, or when the deceased is ERASED (Trap 4 — `members.state =
 * 'anonymized'`; the photo object was deleted best-effort, so ⛔ never point at it). Shared by both photo routes' narrow reads.
 */
async function shownPhotoOfLiveDeceased(
  db: Db,
  pariwarId: PariwarId,
  shown: MemorialChainLink,
): Promise<{ readonly objectKey: string; readonly mime: MemorialPhotoMime } | null> {
  const photo = publicPhotoOf(shown);
  if (photo === null) return null;
  const [deceased] = await db
    .select({ state: members.state })
    .from(members)
    .innerJoin(
      memorialSubmissions,
      and(eq(memorialSubmissions.deceasedMemberId, members.memberId), eq(memorialSubmissions.submissionId, shown.submission.submissionId)),
    )
    .where(eq(members.pariwarId, pariwarId))
    .limit(1);
  if (deceased === undefined || deceased.state === 'anonymized') return null;
  return photo;
}

/**
 * Story 11b.5c — the drive, as the MEMBERS' drive screen sees it: token → pool in the session's Pariwar, restricted to the drive
 * detail's OWN visible tuple (`MEMBER_DRIVE_DETAIL_VISIBLE_POOL_STATES`, imported — ⛔ never re-declared; these routes are
 * sub-resources of that address) with the same INNER join to `claims` (`readMemberDriveDetail`'s predicate) ⇒ exactly the drive
 * detail's 404 set. `pariwar_id` is an explicit predicate, ⛔ not only RLS.
 */
async function membersAppVisiblePoolId(db: Db, pariwarId: PariwarId, driveToken: string): Promise<PoolId | null> {
  const [pool] = await db
    .select({ poolId: pools.poolId })
    .from(pools)
    .innerJoin(claims, eq(claims.claimCaseId, pools.claimCaseId))
    .where(
      and(
        eq(pools.pariwarId, pariwarId),
        eq(pools.publicToken, driveToken),
        sql`${pools.currentState} IN (${sql.join(
          MEMBER_DRIVE_DETAIL_VISIBLE_POOL_STATES.map((s) => sql`${s}`),
          sql`, `,
        )})`,
      ),
    )
    .limit(1);
  return pool === undefined ? null : (pool.poolId as PoolId);
}

/**
 * ⭐ Story 11b.5c (MC1 / MC2, `-432` R1 A) — the members' app read. `null` ⇔ the drive is ⛔ not visible to this member (the
 * API's ONE 404). Otherwise `version` is EXACTLY what the public page reads (`readPublicMemorial` — the same shown version, its
 * omissions and the helpline's removals), or `null` when ⛔ none is shown or the version SHOWN was sent under a permission that
 * does ⛔ not name the members' app ("memorials sent earlier … never appear in the app") — ⛔ never the head's version. ⛔ No
 * decrypt, ⛔ no switch: the API applies the memorial switch, the per-Pariwar publication switch and the anonymized sentinel.
 */
export async function readMembersAppMemorial(
  db: Db,
  { pariwarId, driveToken }: { readonly pariwarId: PariwarId; readonly driveToken: string },
): Promise<{ readonly poolId: PoolId; readonly version: PublicMemorialVersion | null } | null> {
  const poolId = await membersAppVisiblePoolId(db, pariwarId, driveToken);
  if (poolId === null) return null;
  const version = await readPublicMemorial(db, { pariwarId, poolId });
  if (version === null || !memorialVersionNamesMembersApp(version.authorisationCopyVersion)) return { poolId, version: null };
  return { poolId, version };
}

/**
 * ⭐ Story 11b.5c (MC4) — the members' app PHOTO route's narrow read: `readPublicMemorialPhotoTarget`'s shape with the drive
 * detail's visible predicate and the MC2 flag on the SHOWN version. ⛔ No decrypt. `null` for every refusal (⇒ the one empty 404).
 * It ALSO returns the shown version's `submissionId` (`-617` dated note 15): the route recomputes the photo's version marker from
 * it + the object key and refuses a `?v=` that is not that marker — so a photo is ⛔ never served at the address of an earlier
 * version. (Same two values `readMembersAppMemorial`'s version carries; the public target's shape is ⛔ unchanged.)
 */
export async function readMembersAppMemorialPhotoTarget(
  db: Db,
  pariwarId: PariwarId,
  driveToken: string,
): Promise<{ readonly objectKey: string; readonly mime: MemorialPhotoMime; readonly submissionId: string } | null> {
  const poolId = await membersAppVisiblePoolId(db, pariwarId, driveToken);
  if (poolId === null) return null;
  const shown = shownMemorialLink(await readMemorialChain(db, { pariwarId, poolId }));
  if (shown === null || !memorialVersionNamesMembersApp(shown.submission.authorisationCopyVersion)) return null;
  const photo = await shownPhotoOfLiveDeceased(db, pariwarId, shown);
  return photo === null ? null : { ...photo, submissionId: shown.submission.submissionId };
}
