// A MEMBER'S INVITE LINK — the one opaque code in the link a member may send to a colleague (Story 13.7, Task 2; AC5; Decision
// `2026-12-25-640` QE1 A / QE3 A / QE5 A / QE11 A). The ONE writer of `member_invite_links` (0252); `anonymizeMember` erases the code.
//
// WHO HAS ONE (QE5 A, QE11 A) — a member who has JOINED (⛔ `NOT_JOINED_STATES`), is ⛔ withdrawn / anonymized
// (`MEMBER_POSTING_TERMINAL_STATES`), is ⛔ REMOVED (the ONE predicate, `moderation/removed.ts` — a SUSPENDED member is unchanged) and has
// ⛔ standing death report (the ONE predicate, `claim/death-report.ts` — a finding that the member is alive and innocent brings the link
// back, with the SAME code). Anyone else: `null`, and ⛔ a row written.
//
// ⭐ THE FIRST USE TAKES THE CLAIM INTAKE KEY FIRST (`lockAndReadDeathReport` — the key every claim intake AND every erasure takes,
// `rtbf-legality.ts` `acquireErasureLocks`), and judges the member UNDER it. Without it, a first use that read "a member" could commit its
// row AFTER an erasure's scrub had looked for one — a live code for an erased person. A later use only reads, so it takes ⛔ lock.
//
// ⛔ The code in an event, audit line, log or error message (I4). ⛔ `member_attribution`, ⛔ a member created, ⛔ a code resolved (I6 — 13.8's).

import { and, eq } from 'drizzle-orm';
import type pg from 'pg';

import { generateAppLinkCode } from '../app-link-code.js';
import { lockAndReadDeathReport } from '../claim/death-report-lock.js';
import { isDeathReportStanding } from '../claim/death-report.js';
import { bindScopedDb, type Db } from '../db.js';
import type { MemberId, PariwarId } from '../ids/index.js';
import { memberInviteLinks } from '../schema/member_invite_links.js';
import { NOT_JOINED_STATES } from './joining-next-step.js';
import { isMemberRemoved } from './moderation/removed.js';
import { MEMBER_POSTING_TERMINAL_STATES } from './posting.js';
import { getCurrentMemberState } from './read.js';

/** How many fresh codes a first use tries on a `link_code` collision (12 base62 ⇒ a collision is ~never; ⛔ unbounded). */
export const INVITE_LINK_CODE_ATTEMPTS = 5;
/** 0252's UNIQUE on the code — a hit means "draw another"; any other violation is rethrown. */
const LINK_CODE_UQ = 'member_invite_links_link_code_uq';

/** The member's code, and whether THIS call made it (the route audits a first creation only). */
export interface MemberInviteLink {
  readonly code: string;
  readonly created: boolean;
}

/** Is this unique violation on the code? The constraint sits on the driver's error, or on its `cause` under drizzle's wrapper. */
function isLinkCodeCollision(err: unknown): boolean {
  for (let e: unknown = err, depth = 0; e !== null && typeof e === 'object' && depth < 4; e = (e as { cause?: unknown }).cause, depth += 1) {
    const pgErr = e as { code?: unknown; constraint?: unknown };
    if (pgErr.code === '23505') return pgErr.constraint === LINK_CODE_UQ;
  }
  return false;
}

/** The member's row, if there is one: `code: null` = erased. */
async function readRow(db: Db, pariwarId: PariwarId, memberId: MemberId): Promise<{ readonly code: string | null } | null> {
  const rows = await db
    .select({ code: memberInviteLinks.linkCode })
    .from(memberInviteLinks)
    .where(and(eq(memberInviteLinks.pariwarId, pariwarId), eq(memberInviteLinks.memberId, memberId)))
    .limit(1);
  return rows[0] ?? null;
}

/** QE5 A — joined, ⛔ terminal, ⛔ removed (the death report is the caller's read: under the lock on a first use). */
async function isInvitingMember(db: Db, pariwarId: PariwarId, memberId: MemberId): Promise<boolean> {
  const state = await getCurrentMemberState(db, memberId);
  if ((NOT_JOINED_STATES as readonly string[]).includes(state)) return false;
  if ((MEMBER_POSTING_TERMINAL_STATES as readonly string[]).includes(state)) return false;
  return !(await isMemberRemoved(db, pariwarId, memberId));
}

/**
 * The member's ONE invite code, created on first use; `null` for a person who has none to give (the header) and for an erased row —
 * ⛔ ever a second code. Runs in the caller's scope transaction (`twt_app` under RLS). `opts.generateCode` is a test seam.
 */
export async function findOrCreateInviteLink(
  client: pg.PoolClient,
  input: { readonly pariwarId: PariwarId; readonly memberId: MemberId },
  opts: { readonly generateCode?: () => string } = {},
): Promise<MemberInviteLink | null> {
  const { pariwarId, memberId } = input;
  const db = bindScopedDb(client);

  const existing = await readRow(db, pariwarId, memberId);
  if (existing !== null) {
    if (existing.code === null) return null;
    if (!(await isInvitingMember(db, pariwarId, memberId))) return null;
    if (await isDeathReportStanding(db, pariwarId, memberId)) return null;
    return { code: existing.code, created: false };
  }

  // The FIRST use — the intake key, then every fact under it (the header).
  if (await lockAndReadDeathReport(client, pariwarId, memberId)) return null;
  if (!(await isInvitingMember(db, pariwarId, memberId))) return null;

  const generate = opts.generateCode ?? generateAppLinkCode;
  for (let attempt = 1; attempt <= INVITE_LINK_CODE_ATTEMPTS; attempt += 1) {
    await client.query('SAVEPOINT invite_link_code');
    try {
      const inserted = await db
        .insert(memberInviteLinks)
        .values({ pariwarId, memberId, linkCode: generate() })
        .onConflictDoNothing({ target: memberInviteLinks.memberId })
        .returning({ code: memberInviteLinks.linkCode });
      await client.query('RELEASE SAVEPOINT invite_link_code');
      const mine = inserted[0]?.code;
      if (mine != null) return { code: mine, created: true };
      // Another first use got there while this one waited for the key — its row is the member's (`DO NOTHING` returns ⛔ row: re-read).
      const theirs = await readRow(db, pariwarId, memberId);
      if (theirs === null) throw new Error('[findOrCreateInviteLink] a conflicting row that cannot be read — check session scope');
      return theirs.code === null ? null : { code: theirs.code, created: false };
    } catch (err) {
      if (!isLinkCodeCollision(err)) throw err;
      await client.query('ROLLBACK TO SAVEPOINT invite_link_code');
      await client.query('RELEASE SAVEPOINT invite_link_code');
    }
  }
  throw new Error('[findOrCreateInviteLink] no free code after the bounded attempts');
}
