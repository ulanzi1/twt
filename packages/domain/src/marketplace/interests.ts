// A member's own `trust_sends` interests — Story 12.3 (Task 3; Decision `2026-12-01-538` QE15, QE16 A, QE17; `-537` Q2 A).
//
// What the member is told about an interest is the DATES only — when they showed it and (if so) when they withdrew it (`-537` Q2 A,
// I8): ⛔ delivery word, ⛔ "your place is used". Dates are IST `YYYY-MM-DD` strings computed IN SQL (⛔ a JS `Date`).
// The lead id NEVER reaches the app: the interests page keys on the module (one interest per member per module — `-427` QE8), and its
// cursor is the 12.2 module cursor over `(created_at, module_id)`.
//
// WITHDRAW (QE17) revokes every OPEN `module_lead_handoff` consent of THIS member's lead(s) on THIS module — per artifact, ⛔
// `revokeOpenConsentsOfType` (it would revoke every lead of the member — TR9). The 12.5 sweep then cancels a `due` row with
// `consent_revoked` within a tick (G12); an `attempting` row may still deliver (12.5 TR9), so nothing here says "withdrawing always
// stops the send" — and the staff list (`-539` item 1) names a withdrawal made while the send was in flight. ⚠ The COST is the author's and TOLD (`-429` A7 edge 4; `-427` Consequence 3 amended by name in `-538`): the place
// is NOT given back and there is no second interest. ⚠ The reason string is MEMBER-VISIBLE (the export's `consent_records.json`
// carries `revocationReason`) — a plain lower-case token, listed to the Panel (PQ3).
//
// ⛔ A withdraw needs no audience check (it must work after an offer leaves the shelf); it does need P0 and the standing stops (QE6 — a
// standing-refused member is refused, and loses nothing: the 12.5 sweep already cancels every pending send for those standings).

import type pg from 'pg';

import { listConsentsForArtifact } from '../consent/read.js';
import { ConsentStateError } from '../consent/errors.js';
import { revokeConsent } from '../consent/write.js';
import type { Db } from '../db.js';
import type { ConsentId, MemberId, ModuleId, PariwarId } from '../ids/index.js';
import { memberExists } from '../member/read.js';
import { clampLimit } from '../pagination.js';
import { readMemberStandingP2toP5 } from './lead-handoff.js';
import { encodeModuleCursor, type ModuleListCursor } from './read.js';
import type { MemberOfferStop } from './shelf.js';

/** The revocation reason a member's withdraw writes. ⚠ MEMBER-VISIBLE (the data export) — a plain token; shown to the Panel (PQ3). */
export const MEMBER_WITHDREW_INTEREST_REASON = 'member_withdrew_interest';

/** The consent type of a lead (12.5). */
const LEAD_CONSENT_TYPE = 'module_lead_handoff' as const;
/** Consent rows read per lead (a lead has ONE consent; the bound only keeps the read finite). */
const LEAD_CONSENT_PAGE = 20;

// ── The member's interests page (QE15) ───────────────────────────────────────────────────────────────────────────────────────────────

/** One of the member's interests — also on an offer that has ended, so a withdraw stays reachable. ⛔ lead id, ⛔ delivery status. */
export interface MemberLeadInterest {
  readonly moduleId: ModuleId;
  readonly offerNameEn: string;
  readonly offerNameHi: string;
  readonly partnerNameEn: string;
  readonly partnerNameHi: string;
  /** IST `YYYY-MM-DD` — the handoff's `created_at`. */
  readonly shownAt: string;
  /** IST `YYYY-MM-DD` — the consent's `revoked_at`, or null. */
  readonly withdrawnAt: string | null;
}

export interface MemberLeadInterestsPage {
  readonly items: readonly MemberLeadInterest[];
  readonly nextCursor: string | null;
}

export const INTERESTS_PAGE_DEFAULT_LIMIT = 20;
export const INTERESTS_PAGE_MAX_LIMIT = 50;

/** The empty page a standing refusal answers (QE6). */
export const EMPTY_INTERESTS_PAGE: MemberLeadInterestsPage = Object.freeze({ items: Object.freeze([]) as readonly MemberLeadInterest[], nextCursor: null });

/**
 * QE15 — the member's own interests, newest first (`created_at DESC, module_id DESC` — keyset IN SQL on the exact `created_at::text`,
 * the 12.2 module cursor), never another member's. P0 + the standing stops first: a refusal answers {@link EMPTY_INTERESTS_PAGE}.
 * `after` MUST come from `decodeModuleCursor` (validated before SQL).
 */
export async function listMemberLeadInterests(
  db: Db,
  client: Pick<pg.PoolClient, 'query'>,
  input: { readonly pariwarId: PariwarId; readonly memberId: MemberId; readonly limit?: number; readonly after?: ModuleListCursor },
): Promise<MemberLeadInterestsPage> {
  const P = input.pariwarId.toLowerCase() as PariwarId;
  const M = input.memberId.toLowerCase() as MemberId;
  if ((await memberStop(db, client, P, M)) !== null) return EMPTY_INTERESTS_PAGE;
  const limit = clampLimit(input.limit, { default: INTERESTS_PAGE_DEFAULT_LIMIT, cap: INTERESTS_PAGE_MAX_LIMIT });
  const params: unknown[] = [P, M, limit + 1];
  let keyset = '';
  if (input.after !== undefined) {
    params.push(input.after.createdAtExact, input.after.moduleId);
    keyset = 'AND (h.created_at, h.module_id) < ($4::timestamptz, $5::uuid)';
  }
  const { rows } = await client.query<{
    module_id: string;
    name_en: string;
    name_hi: string;
    partner_name_en: string;
    partner_name_hi: string;
    shown_at: string;
    withdrawn_at: string | null;
    created_at_exact: string;
  }>(
    `SELECT h.module_id, m.name_en, m.name_hi, pr.display_name_en AS partner_name_en, pr.display_name_hi AS partner_name_hi,
            to_char(h.created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS shown_at,
            to_char(c.revoked_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS withdrawn_at,
            h.created_at::text AS created_at_exact
       FROM marketplace_lead_handoffs h
       JOIN marketplace_modules m ON m.pariwar_id = h.pariwar_id AND m.module_id = h.module_id
       JOIN marketplace_partners pr ON pr.pariwar_id = m.pariwar_id AND pr.partner_id = m.partner_id
       LEFT JOIN consent_records c ON c.pariwar_id = h.pariwar_id AND c.consent_id = h.consent_id
      WHERE h.pariwar_id = $1 AND h.member_id = $2 ${keyset}
      ORDER BY h.created_at DESC, h.module_id DESC
      LIMIT $3`,
    params,
  );
  const page = rows.slice(0, limit);
  const last = page[page.length - 1];
  return {
    items: page.map((r) => ({
      moduleId: r.module_id as ModuleId,
      offerNameEn: r.name_en,
      offerNameHi: r.name_hi,
      partnerNameEn: r.partner_name_en,
      partnerNameHi: r.partner_name_hi,
      shownAt: r.shown_at,
      withdrawnAt: r.withdrawn_at,
    })),
    nextCursor:
      rows.length > limit && last !== undefined
        ? encodeModuleCursor({ createdAtExact: last.created_at_exact, moduleId: last.module_id as ModuleId })
        : null,
  };
}

/**
 * QE5 step 7 — the IST date (`YYYY-MM-DD`, computed in SQL) a member's lead was recorded: the handoff's `created_at`, keyed by the
 * MEMBER (another member's lead reads null). The answer of both a first and a replayed submit.
 */
export async function readMemberLeadShownAt(
  client: Pick<pg.PoolClient, 'query'>,
  input: { readonly pariwarId: PariwarId; readonly memberId: MemberId; readonly leadId: string },
): Promise<string | null> {
  const { rows } = await client.query<{ d: string }>(
    `SELECT to_char(created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS d
       FROM marketplace_lead_handoffs WHERE pariwar_id = $1 AND member_id = $2 AND lead_id = $3`,
    [input.pariwarId.toLowerCase(), input.memberId.toLowerCase(), input.leadId.toLowerCase()],
  );
  return rows[0]?.d ?? null;
}

// ── Withdraw (QE17) ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────

export type WithdrawLeadInterestResult =
  /** `revoked` open consents were revoked now (0 = already withdrawn, or a concurrent withdraw won — both idempotent). */
  | { readonly ok: true; readonly revoked: number }
  | { readonly ok: false; readonly refusal: MemberOfferStop | 'no_interest' };

/**
 * QE17 — withdraw THIS member's interest in THIS offer: P0, the standing stops (QE6), then every lead of the member on the module, and
 * for each its consents (`listConsentsForArtifact`, which includes revoked rows) — revoke each OPEN one with `revokeConsent(…,
 * { reason: 'member_withdrew_interest', revokedAuditId })`. A `ConsentStateError` (a concurrent withdraw revoked it first) is not an
 * error. No lead of this member on the module ⇒ `no_interest`. Runs on the caller's scoped READ COMMITTED transaction (`db` bound to
 * `client`); the route wraps it in `withCompensatingAudit` (`module.lead_interest_withdrawn`).
 */
export async function withdrawLeadInterest(
  db: Db,
  client: Pick<pg.PoolClient, 'query'>,
  input: { readonly pariwarId: PariwarId; readonly memberId: MemberId; readonly moduleId: ModuleId; readonly auditId: string },
): Promise<WithdrawLeadInterestResult> {
  const P = input.pariwarId.toLowerCase() as PariwarId;
  const M = input.memberId.toLowerCase() as MemberId;
  const stop = await memberStop(db, client, P, M);
  if (stop !== null) return { ok: false, refusal: stop };
  const { rows } = await client.query<{ lead_id: string }>(
    'SELECT lead_id FROM marketplace_lead_handoffs WHERE pariwar_id = $1 AND member_id = $2 AND module_id = $3 ORDER BY created_at, lead_id',
    [P, M, input.moduleId.toLowerCase()],
  );
  if (rows.length === 0) return { ok: false, refusal: 'no_interest' };
  let revoked = 0;
  for (const { lead_id: leadId } of rows) {
    const consents = await listConsentsForArtifact(db, P, M, LEAD_CONSENT_TYPE, leadId, { limit: LEAD_CONSENT_PAGE });
    for (const c of consents) {
      if (c.revokedAt !== null) continue;
      try {
        await revokeConsent(db, {
          pariwarId: P,
          consentId: c.consentId as ConsentId,
          reason: MEMBER_WITHDREW_INTEREST_REASON,
          revokedAuditId: input.auditId,
        });
        revoked += 1;
      } catch (e) {
        if (!(e instanceof ConsentStateError)) throw e;
      }
    }
  }
  return { ok: true, revoked };
}

async function memberStop(db: Db, client: Pick<pg.PoolClient, 'query'>, P: PariwarId, M: MemberId): Promise<MemberOfferStop | null> {
  if (!(await memberExists(db, P, M))) return 'member_not_in_pariwar';
  return readMemberStandingP2toP5(db, client, P, M, { fieldsGone: false });
}

/**
 * P0 + the standing stops for an act that needs no audience (withdraw) — the route checks it BEFORE its idempotency claim, so a stored
 * answer is never replayed to a member stopped since (the known-people R6 order), and before its audit wrapper (a refusal writes none).
 */
export async function readMemberOfferStop(
  db: Db,
  client: Pick<pg.PoolClient, 'query'>,
  input: { readonly pariwarId: PariwarId; readonly memberId: MemberId },
): Promise<MemberOfferStop | null> {
  return memberStop(db, client, input.pariwarId.toLowerCase() as PariwarId, input.memberId.toLowerCase() as MemberId);
}

/** Does THIS member have a lead on THIS offer? The withdraw route's pre-check (`no_interest` writes no audit line). */
export async function hasMemberLeadOnModule(
  client: Pick<pg.PoolClient, 'query'>,
  input: { readonly pariwarId: PariwarId; readonly memberId: MemberId; readonly moduleId: ModuleId },
): Promise<boolean> {
  const { rows } = await client.query<{ ok: boolean }>(
    'SELECT EXISTS (SELECT 1 FROM marketplace_lead_handoffs WHERE pariwar_id = $1 AND member_id = $2 AND module_id = $3) AS ok',
    [input.pariwarId.toLowerCase(), input.memberId.toLowerCase(), input.moduleId.toLowerCase()],
  );
  return rows[0]?.ok === true;
}

// ── The staff signal (QE16 A) ────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * One withdrawn interest whose details were, or MAY have been, sent: the lead and IST dates. ⛔ member name, ⛔ member id (QE16 A).
 */
export interface WithdrawnAfterDeliveryRow {
  readonly leadId: string;
  /**
   * IST `YYYY-MM-DD` — the handoff's `delivered_at`; NULL when the lead was never recorded as delivered but an attempt MAY have
   * reached the partner (`-540`: "may have been sent").
   */
  readonly deliveredOn: string | null;
  /** IST `YYYY-MM-DD` — the consent's `revoked_at`. */
  readonly withdrawnOn: string;
}

export const WITHDRAWN_AFTER_DELIVERY_DEFAULT_LIMIT = 50;
export const WITHDRAWN_AFTER_DELIVERY_MAX_LIMIT = 200;

/**
 * QE16 A, varied by `-539` item 1 and `-540` — for the admin module page (`module.manage`): this offer's leads whose consent has been
 * withdrawn and whose details were, or MAY have been, sent — newest withdrawal first. `-540`: a lead is listed when it was DELIVERED or
 * when at least one attempt was made that is not known to have sent nothing (`attempt_count > 0` — it rises at the claim and is given
 * back only by W6 / W7, a fault that DEFINITELY sent nothing), whatever its status now (`attempting`, `due` after a released / lapsed
 * attempt, `cancelled:consent_revoked`, `failed_delivery` incl. `outcome_unknown`): a timed-out send may have reached the partner too.
 * Such a row has `deliveredOn: null`. ⚠ Accepted limit: W13's manual requeue resets `attempt_count` to 0, so unknown attempts followed
 * by a requeue and a cancel before any new attempt are not listed (no history column).
 * ⚠ The rule is ⛔ `revoked_at > delivered_at`: the sweep cancels a lead whose consent was withdrawn BEFORE the send starts (12.5 S6 P1,
 * cancel word `consent_revoked`), so a delivered lead with a withdrawn consent was withdrawn DURING the send (the row was `attempting`; 12.5 TR9) or after it — and the partner holds the details either
 * way. `delivered_at` is stamped when the 2xx settles, so a withdrawal that landed while the request was in flight sorts BEFORE it and
 * the first build left it off the list. The signal only: WHO on staff tells the partner, and the agreement's words, stay `-484` "not
 * covered" and Row 54 (e). Bounded by `limit` (⛔ cursor — a first-partner-scale list; the admin page says when the list is full).
 */
export async function listInterestsWithdrawnAfterDelivery(
  client: Pick<pg.PoolClient, 'query'>,
  input: { readonly pariwarId: PariwarId; readonly moduleId: ModuleId; readonly limit?: number },
): Promise<readonly WithdrawnAfterDeliveryRow[]> {
  const limit = clampLimit(input.limit, { default: WITHDRAWN_AFTER_DELIVERY_DEFAULT_LIMIT, cap: WITHDRAWN_AFTER_DELIVERY_MAX_LIMIT });
  const { rows } = await client.query<{ lead_id: string; delivered_on: string | null; withdrawn_on: string }>(
    `SELECT h.lead_id,
            to_char(h.delivered_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS delivered_on,
            to_char(c.revoked_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS withdrawn_on
       FROM marketplace_lead_handoffs h
       JOIN consent_records c ON c.pariwar_id = h.pariwar_id AND c.consent_id = h.consent_id
      WHERE h.pariwar_id = $1 AND h.module_id = $2 AND (h.status = 'delivered' OR h.attempt_count > 0)
        AND c.revoked_at IS NOT NULL
      ORDER BY c.revoked_at DESC, h.lead_id DESC
      LIMIT $3`,
    [input.pariwarId.toLowerCase(), input.moduleId.toLowerCase(), limit],
  );
  return rows.map((r) => ({ leadId: r.lead_id, deliveredOn: r.delivered_on, withdrawnOn: r.withdrawn_on }));
}
