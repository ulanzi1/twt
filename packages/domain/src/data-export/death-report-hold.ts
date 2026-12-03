// Story 12.4b — the download HOLD (`2026-12-03-549` Q2 B, Trustee-ratified; built per `2026-12-03-550` QE11–QE16).
//
// The Panel ruled: *"Hold it back: once a death is reported, a download prepared earlier and not yet collected is cancelled;
// a new one can be prepared at once and follows the rule."* A download BUILT after the report already leaves both partner-offer
// sections out (`assemble.ts`, `2026-12-02-544` Q2 B); one built BEFORE it still holds them, and may wait up to 24 hours to be
// collected. This module decides which downloads are "prepared earlier" and cancels them.
//
// ⭐ "PREPARED EARLIER" (QE11) = the member's death report stands AND some STANDING claim was filed at or after the export's
// `ready_at` — the job's build instant, taken BEFORE `assembleMemberExport` reads the gate. So:
//   · built before the claim was filed        ⇒ HELD (it may hold the offers);
//   · built after the claim was filed         ⇒ NOT held (its offer sections are already empty) — ⛔ "held whenever the report
//     stands", which would leave the family unable to collect ANY download while the report stands;
//   · a claim filed DURING a build             ⇒ held (it over-cancels; safe — a new one is prepared under the gate);
//   · a second standing claim filed after a build that a first claim already gated ⇒ held too (over-cancels; safe).
// The standing claims come from the claim module's ONE rule, CALLED (`listStandingDeathReports` — ⛔ a copy of its SQL, N1).
// At its cap (`STANDING_DEATH_REPORTS_LIMIT`) the list may miss the newest claim, so a full list is treated as HELD (fail closed).
//
// ⭐ CANCELLED (QE13) = what the 24 h vacuum does to a past-window row: `status = 'expired'` and the artifact NULLED — the
// encrypted ZIP is destroyed, not merely refused. The caller commits it BEFORE answering, and then the route's EXISTING refusal
// for an expired download answers (QE13 — ⛔ new words, ⛔ a reason given). A cancelled download stays cancelled if the report is
// later released (QE16 — ⛔ restoration).

import { and, eq, inArray, isNull } from 'drizzle-orm';

import {
  listStandingDeathReports,
  STANDING_DEATH_REPORTS_LIMIT,
  type StandingDeathReport,
} from '../claim/death-report.js';
import type { Db } from '../db.js';
import type { DataExportId, MemberId, PariwarId } from '../ids/index.js';
import { dataExports } from '../schema/data_exports.js';

/**
 * Is a `ready` download built at `readyAt` HELD by the member's standing death report (QE11)? Pure: the caller passes the member's
 * standing claims (`listStandingDeathReports`). ⚠ `readyAt === null` on a READY row (the job always stamps it — only a hand-made row
 * lacks it) cannot be shown to postdate the report ⇒ HELD while a report stands (fail closed).
 */
export function isExportHeldByDeathReport(readyAt: Date | null, standing: readonly StandingDeathReport[]): boolean {
  if (standing.length === 0) return false;
  if (readyAt === null) return true; // no build instant — cannot be shown to postdate the report: fail closed
  if (standing.length >= STANDING_DEATH_REPORTS_LIMIT) return true; // the list may be truncated — fail closed
  return standing.some((r) => r.filedAt.getTime() >= readyAt.getTime());
}

/**
 * Cancel every download of the member that is HELD (QE11, QE13): `ready`, not yet collected, and built before a standing claim was
 * filed. Returns the ids it cancelled (empty when none). Runs under the caller's Pariwar scope; the caller COMMITS before it
 * answers, then writes one audit line per id (QE15).
 *
 * ⭐ Cheap on the ordinary path: a member with no `ready`, uncollected download costs ONE read, and the claims are ⛔ read.
 */
export async function cancelHeldExportsForMember(
  db: Db,
  input: { readonly pariwarId: PariwarId; readonly memberId: MemberId },
): Promise<DataExportId[]> {
  const ready = await db
    .select({ exportId: dataExports.exportId, readyAt: dataExports.readyAt })
    .from(dataExports)
    .where(
      and(
        eq(dataExports.pariwarId, input.pariwarId),
        eq(dataExports.memberId, input.memberId),
        eq(dataExports.status, 'ready'),
        isNull(dataExports.consumedAt),
      ),
    );
  if (ready.length === 0) return [];

  const standing = await listStandingDeathReports(db, input.pariwarId, input.memberId);
  const held = ready.filter((r) => isExportHeldByDeathReport(r.readyAt, standing)).map((r) => r.exportId);
  if (held.length === 0) return [];

  const cancelled = await db
    .update(dataExports)
    .set({ status: 'expired', artifactCiphertext: null })
    .where(
      and(
        eq(dataExports.pariwarId, input.pariwarId),
        eq(dataExports.memberId, input.memberId),
        inArray(dataExports.exportId, held),
        eq(dataExports.status, 'ready'),
        isNull(dataExports.consumedAt),
      ),
    )
    .returning({ exportId: dataExports.exportId });
  return cancelled.map((r) => r.exportId as DataExportId);
}
