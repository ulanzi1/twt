// packages/contracts/src/data-export/data-export.ts
//
// The DPDPA data-export transport DTOs + the ZIP section-shape schemas (Story 3.11, Task 3).
//   · The API route DTOs: the POST request response + the poll-status response.
//   · The seven ZIP section shapes + the manifest — so the job's assembled output is
//     contract-validated BEFORE zipping (catch drift; a shape change fails the build, not the member).
//
// ── Contracts discipline ──────────────────────────────────────────────────────────────────────────
// A contracts SOURCE file MUST NOT import `@twt/domain` (the browser-bundle rule — the domain barrel
// re-exports `encryption` → `node:async_hooks`). So this uses plain primitives + `Iso8601Datetime`.
// Match the nominee/medical/life-events/withdrawal openapi posture: NO `.openapi()` (keeps `v1.yaml`
// byte-stable + dodges the barrel import) — the data-export routes are NOT added to v1.yaml.
//
// ── PII discipline (R1) ───────────────────────────────────────────────────────────────────────────
// NO `artifact*` field EVER crosses the contract — the ZIP is streamed as `application/zip`, never
// JSON-embedded or base64'd into a response body. `DataExportStatusResponse` exposes only the lifecycle
// metadata (status + timestamps + a NON-PII failure code). The section shapes describe the ZIP's
// INTERNAL files (decrypted, member-audience) — those are validated in the job, never sent as JSON.

import { z } from 'zod';

import { Iso8601Datetime } from '../_common/primitives.js';
import {
  IdentityCheckDocumentKind,
  IdentityCheckEvidenceKind,
  IdentityCheckNotConfirmedReason,
  IdentityCheckOutcome,
} from '../members/identity-check.js';
import { IdentityDocumentDestroyedReason, IdentityDocumentKind } from '../kyc/identity-documents.js';

/** The export lifecycle status (mirrors the `data_exports.status` value set; validated app-layer). */
export const DataExportStatus = z.enum(['pending', 'ready', 'failed', 'consumed', 'expired']);
export type DataExportStatus = z.output<typeof DataExportStatus>;

/**
 * `POST /api/v1/member/data-export` — the response to a request. Returns the export handle + its
 * current status (`pending` for a fresh request, or the existing status when idempotently returning an
 * in-flight export). The client polls `GET :id` from here.
 */
export const DataExportRequestResponse = z
  .object({
    exportId: z.string(),
    status: DataExportStatus,
  })
  .strict();
export type DataExportRequestResponse = z.output<typeof DataExportRequestResponse>;

/**
 * `GET /api/v1/member/data-export/:id` — the poll-status response (session only, NO step-up). Lets the
 * client watch `pending → ready|failed`. `failedReason` is a bounded NON-PII code, never an exception
 * message. NO `artifact*` field — the ZIP is streamed only.
 */
export const DataExportStatusResponse = z
  .object({
    exportId: z.string(),
    status: DataExportStatus,
    requestedAt: Iso8601Datetime,
    readyAt: Iso8601Datetime.optional(),
    expiresAt: Iso8601Datetime.optional(),
    failedReason: z.enum(['enqueue_failed', 'assemble_error']).optional(),
  })
  .strict();
export type DataExportStatusResponse = z.output<typeof DataExportStatusResponse>;

// ── ZIP section shapes (validated in the job before zipping) ────────────────────────────────────────

/** The schema-stable EMPTY placeholder for a not-yet-sourced section (contribution / claim). */
export const EmptyExportSection = z
  .object({
    records: z.array(z.never()),
    _status: z.literal('no_source_system_at_this_epic'),
    _wired_by: z.string(),
  })
  .strict();
export type EmptyExportSection = z.output<typeof EmptyExportSection>;

/**
 * `contribution_history.json` — schema-stable EMPTY at Epic 3 (source = Epic 8 pools/contributions).
 * Named alias so the Epic 8 swap-in is one targeted type change here, not a grep-and-replace.
 * The `_wired_by` literal is locked to 'Epic 8' so a wrong-file substitution fails contract-validation.
 */
export const ContributionHistorySection = EmptyExportSection.extend({
  _wired_by: z.literal('Epic 8'),
});
export type ContributionHistorySection = z.output<typeof ContributionHistorySection>;

/**
 * `claim_history.json` — schema-stable EMPTY at Epic 3 (source = Epic 6 claims).
 * Named alias so the Epic 6 swap-in is one targeted type change here, not a grep-and-replace.
 * The `_wired_by` literal is locked to 'Epic 6' so a wrong-file substitution fails contract-validation.
 */
export const ClaimHistorySection = EmptyExportSection.extend({
  _wired_by: z.literal('Epic 6'),
});
export type ClaimHistorySection = z.output<typeof ClaimHistorySection>;

/**
 * Story 6.36b — one link in the export's `knownPeople` lists (⛔ an id of the other member, ⛔ a number). ⭐ `state` is the
 * table's, EXCEPT: an unrecorded stale `asked` reads `lapsed` (it IS one — dated `asked_at` + 30 days); and `ended` —
 * ⛔ `erased` — on the people-I-named list is a link the other member's erasure ended (the app's row simply vanishes,
 * 6.36a SW14 (3); `2026-10-15-333` call 3 (a)).
 */
const KnownPeopleExportLinkFields = {
  name: z.string().nullable(),
  askedAt: Iso8601Datetime,
  respondedAt: Iso8601Datetime.nullable(),
  endedAt: Iso8601Datetime.nullable(),
};
/** A link the member NAMED — with how they found the person (their own choice). */
const KnownPeopleNamedExportLink = z
  .object({
    ...KnownPeopleExportLinkFields,
    state: z.enum(['asked', 'accepted', 'declined', 'lapsed', 'removed', 'withdrawn', 'ended']),
    foundBy: z.enum(['contacts', 'picker', 'typed']),
  })
  .strict();
/**
 * A link naming the member — ⛔ `foundBy`: it describes the NAMER's phone (`-333` call 3 (b)). ⭐ `ended` here is ANY
 * request that left the member's list for a reason that is ⛔ their own act — the namer removed it, was erased, or (while
 * it was open) had their death reported — and it carries ⛔ name and ⛔ end date (`2026-10-15-334` call 1: the app shows
 * each as simply leaving). ⛔ `removed` therefore never appears on this list.
 */
const KnownPeopleNamedByExportLink = z
  .object({ ...KnownPeopleExportLinkFields, state: z.enum(['asked', 'accepted', 'declined', 'lapsed', 'withdrawn', 'ended']) })
  .strict()
  .refine((l) => l.state !== 'ended' || (l.name === null && l.endedAt === null), {
    message: 'an `ended` request naming the member carries no name and no end date (2026-10-15-334)',
  });

/**
 * Story 6.36e (NE10, V25) — the nominee MARKS: on `marked[]` each mark the member set on a nominee (every state — a link hangs
 * off a VERSION, so `(rank, versionNo)` joins it to `nomineeHistory[]`); on `namedBy[]` each mark NAMING the member. `name` is
 * ONLY what the member already saw: on `marked[]` the marked member's registered name once they CONFIRMED (`-309`), on
 * `namedBy[]` the declarer's — and only on a row the app LISTS to them: a `live` mark whose declarer no claim names, read by a
 * member the app can still show the request to (an `active` or `active-in-grace` membership, ⛔ named by a claim).
 * ⭐ `2026-10-24-399` (extends `-333` call 3(a) and `-334` call 1): an ERASED link reads `ended` on both lists (`erased` is not
 * a state the export says); a `namedBy[]` row that is `ended` carries ⛔ name; a mark carried through re-saves is ONE row.
 * ⚠ So a member whose membership has LAPSED exports a mark that still names them as `ended`, with no name, until they renew —
 * then it reads `live`, with the name (`-399` call 2's principal clause — *"only on a row the app lists to the marked member"* —
 * read literally; its enumerated rows do not name a lapsed viewer. BigDev, code review round 3: keep it, and say it).
 * ⛔ A member id, ⛔ a number.
 */
const NomineeLinkExportFields = {
  // By VALUE: the contracts cannot import the domain. `apps/api/tests/unit/nominee-link-twins.test.ts` pins both enums to the
  // domain's tuples (the export reads the domain's `erased` as `ended`), so a state added there fails a test, ⛔ the whole export.
  state: z.enum(['live', 'ended']),
  answer: z.enum(['confirmed', 'not_me']).nullable(),
  askedAt: Iso8601Datetime,
  name: z.string().nullable(),
};
const NomineeLinkMarkedExport = z
  .object({ ...NomineeLinkExportFields, rank: z.union([z.literal(1), z.literal(2)]), versionNo: z.number().int().positive() })
  .strict();
const NomineeLinkNamedByExport = z
  .object(NomineeLinkExportFields)
  .strict()
  .refine((l) => l.state !== 'ended' || l.name === null, {
    message: 'an `ended` mark naming the member carries no name (2026-10-24-399, extending 2026-10-15-334)',
  });

/** `profile.json` — the member's decrypted identity + declared data (member is the legitimate audience). */
export const ProfileSection = z
  .object({
    memberId: z.string(),
    pariwarId: z.string(),
    state: z.string().nullable(),
    lockInDaysAtJoin: z.number().int().nullable(),
    /** Story 6.35 (LS12 (a)) — the app language the member CHOSE (`members.preferred_locale`); `null` ⇒ never chosen. */
    preferredLanguage: z.enum(['hi', 'en']).nullable(),
    createdAt: Iso8601Datetime.nullable(),
    identity: z.object({ mobile: z.string() }).strict().nullable(),
    kyc: z
      .object({
        name: z.string(),
        dob: z.string(),
        aadhaarMaskedId: z.string().nullable(),
        verificationStrength: z.string(),
        source: z.string(),
        trusteeVerified: z.boolean(),
        photoPresent: z.boolean(),
      })
      .strict()
      .nullable(),
    address: z
      .object({ addressLine: z.string(), locale: z.string(), recordedAt: Iso8601Datetime })
      .strict()
      .nullable(),
    nominees: z.array(
      z
        .object({
          rank: z.number().int().positive(),
          name: z.string(),
          relationship: z.string(),
          mobile: z.string(),
          address: z.string().nullable(),
          splitPct: z.number().int().min(0).max(100),
        })
        .strict(),
    ),
    /**
     * Story 6.20 (D11, D16) — EVERY version of the member's nominee declaration (the history is the
     * member's own data), oldest first per rank, each with the marks any LIVE District Admin
     * determination gave it. `name` / `mobile` are `null` only on a `vacated` tombstone.
     */
    nomineeHistory: z.array(
      z
        .object({
          rank: z.number().int().positive(),
          versionNo: z.number().int().positive(),
          kind: z.enum(['declared', 'vacated']),
          source: z.enum(['member', 'correction']),
          name: z.string().nullable(),
          relationship: z.string().nullable(),
          mobile: z.string().nullable(),
          address: z.string().nullable(),
          splitPct: z.number().int().nullable(),
          recordedAt: Iso8601Datetime,
          effectiveAt: Iso8601Datetime,
          determinationMarks: z.array(z.enum(['stands', 'discarded'])),
        })
        .strict(),
    ),
    medicalDisclosures: z.array(
      z
        .object({
          imaListVersion: z.string(),
          disclosedConditions: z.string(),
          additionalContext: z.string().nullable(),
          conditionCount: z.number().int().nonnegative(),
          acknowledgedAt: Iso8601Datetime,
        })
        .strict(),
    ),
    postings: z.array(
      z
        .object({
          district: z.string(),
          pariwarRef: z.string().nullable(),
          isRetirement: z.boolean(),
          recordedAt: Iso8601Datetime,
          // Story 6.36a (AC9) — the school or office the posting names, whether it was an *"isn't listed"* answer, and the
          // date the member started there (or retired). NULL on a legacy row (⛔ no backfill).
          workplace: z.object({ name: z.string(), kind: z.enum(['school', 'office']) }).strict().nullable(),
          notListed: z.boolean(),
          startedOn: z.string().nullable(),
        })
        .strict(),
    ),
    // Story 3.20 (AC9; `2026-12-24-632` DL6 A) — every designation the member gave and when, OLDEST first; `null` once erased (DL5 A).
    designations: z.array(z.object({ designation: z.string().nullable(), recordedAt: Iso8601Datetime }).strict()),
    // Story 13.7 (AC9; `2026-12-25-640` QE9 A) — the member's own invite link: its opaque code and when it was made. `null` = never made one; `code: null` once erased.
    inviteLink: z.object({ code: z.string().nullable(), createdAt: Iso8601Datetime }).strict().nullable(),
    // Story 13.6a (AC12; `2026-12-29-722` Q4 A) — every time a field worker told the Trust they could not reach this member, OLDEST first, and whether the Trust
    // reached them. `not_yet` = still open; `taken_back` = the worker did. IST days; `answeredOn` only with one of the officer's three answers. ⛔ The worker, ⛔ the officer.
    reachChecks: z.array(
      z
        .object({
          askedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          answer: z.enum(['reached', 'not_reached', 'closed_other', 'not_yet', 'taken_back']),
          answeredOn: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/)
            .nullable(),
        })
        .strict(),
    ),
    // Story 7.22 (AC14; `2026-12-30-730` DL10 A) — every vote of the member in a poll, OLDEST first: the day (India's), the question and what they chose. For a
    // poll that was stopped only the day and `stopped`: ⛔ its words, which may be the mistake, and ⛔ the choice.
    pollVotes: z.array(
      z
        .object({
          votedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          stopped: z.boolean(),
          question: z.object({ en: z.string(), hi: z.string() }).strict().nullable(),
          choices: z.array(z.object({ en: z.string(), hi: z.string() }).strict()),
        })
        .strict(),
    ),
    // Story 6.36a (AC9) — every *"my workplace isn't listed"* request, with the text the member typed (NULL once erased).
    workplaceRequests: z.array(
      z
        .object({
          district: z.string(),
          typedName: z.string().nullable(),
          typedPlace: z.string().nullable(),
          startedOn: z.string(),
          state: z.enum(['pending', 'suggested', 'confirmed', 'withdrawn', 'closed']),
          recordedAt: Iso8601Datetime,
          resolvedAt: Iso8601Datetime.nullable(),
        })
        .strict(),
    ),
    attribution: z.array(
      z.object({ attributionSource: z.string(), capturedAt: Iso8601Datetime }).strict(),
    ),
    /**
     * Story 6.36b (6.36a SW17, AC12) — PEOPLE WHO KNOW ME: the people the member NAMED and the members who named THEM,
     * every link, each with ONLY the name the member already saw (the member-to-member form; `null` where they saw none —
     * an `asked` or declined link showed only the name they saved on their phone — and on the members-who-named-me list
     * an `ended` request, whose name the export withholds: `2026-10-15-334` call 1). ⛔ A member id, ⛔ a number.
     */
    knownPeople: z
      .object({
        named: z.array(KnownPeopleNamedExportLink),
        namedBy: z.array(KnownPeopleNamedByExportLink),
      })
      .strict(),
    /** Story 6.36e (NE10) — the nominee marks the member SET (`marked`) and the ones NAMING them (`namedBy`). */
    nomineeLinks: z
      .object({
        marked: z.array(NomineeLinkMarkedExport),
        namedBy: z.array(NomineeLinkNamedByExport),
      })
      .strict(),
    /**
     * Story 12.3 (`2026-12-01-538` QE18; `2026-12-01-537` Q2 A) — the partner offers the member showed interest in (the Trust sends their
     * four details): the offer's and the partner's names and the IST days the interest was shown and withdrawn. ⛔ Whether the details were
     * sent (dates only, app and download), ⛔ the lead id.
     */
    partnerOfferInterests: z.array(
      z
        .object({
          moduleId: z.string(),
          offerNameEn: z.string(),
          offerNameHi: z.string(),
          partnerNameEn: z.string(),
          partnerNameHi: z.string(),
          interestShownAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          withdrawnAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
        })
        .strict(),
    ),
    /**
     * Story 12.5b (`2026-11-22-489` QE8; `-486` R2 C) — each time the member opened a partner's own page from the app that the Trust
     * still holds a record of (each is removed 90 days after it was made): the offer and when. ⛔ Anything typed on the partner's page.
     */
    partnerOfferVisits: z.array(
      z
        .object({
          moduleId: z.string(),
          offerNameEn: z.string(),
          offerNameHi: z.string(),
          openedAt: Iso8601Datetime,
        })
        .strict(),
    ),
    /**
     * Story 3.13 (DL14; `2026-11-25-501`, BigDev: "Include, no staff names"; amended by `2026-11-26-504` item 5) — every time
     * staff checked the member's typed-in identity in life: when, the outcome, how the ID was shown, which ID and the closed
     * reason it could not be confirmed. ⛔ The staff NOTE: the Panel was told it "stays with staff" (the told note, 2026-11-25),
     * so it is held out of the download until the Panel / counsel rule on it (`deferred-work.md` `3.13-R1-W6`). ⛔ Staff
     * attribution AT ALL — a staff name or user id is the staff member's data, ⛔ the member's — here, AND on the two events a
     * check writes in `event_stream.json` (their `actorId` is `null`, `2026-11-26-505` item 1). Oldest first.
     */
    identityChecks: z.array(
      z
        .object({
          decidedAt: Iso8601Datetime,
          outcome: IdentityCheckOutcome,
          evidenceKind: IdentityCheckEvidenceKind.nullable(),
          documentKind: IdentityCheckDocumentKind.nullable(),
          notConfirmedReason: IdentityCheckNotConfirmedReason.nullable(),
        })
        .strict(),
    ),
    /**
     * Story 3.16 (AC 14; RULED `2026-11-29-531` Q5 A) — every identity photo the member uploaded (a draft copy, a submitted one,
     * a destroyed one): its kind, when it was taken, whether it is still held and — once destroyed — why. TOP-LEVEL (⛔ under
     * `kyc`, which is null until submit). ⛔ The bytes, ⛔ the object key, ⛔ who destroyed it (a staff id is the staff member's
     * data). Oldest first. Re-shaped once PQ5 is ruled (roster Row 61 (a)).
     */
    identityDocuments: z.array(
      z
        .object({
          kind: IdentityDocumentKind,
          capturedAt: Iso8601Datetime,
          status: z.enum(['held', 'destroyed']),
          destroyedReason: IdentityDocumentDestroyedReason.nullable(),
        })
        .strict(),
    ),
  })
  .strict();
export type ProfileSection = z.output<typeof ProfileSection>;

/** `consent_records.json` — all consent grants/revocations (Story 2.7). */
export const ConsentRecordsSection = z
  .object({
    records: z.array(
      z
        .object({
          consentId: z.string(),
          consentType: z.string(),
          grantedAt: Iso8601Datetime,
          revokedAt: Iso8601Datetime.nullable(),
          revocationReason: z.string().nullable(),
          consentArtifactRef: z.string().nullable(),
        })
        .strict(),
    ),
  })
  .strict();
export type ConsentRecordsSection = z.output<typeof ConsentRecordsSection>;

/** `payment_receipts.json` — all Vyawastha Shulk receipts (Story 3.6b). */
export const PaymentReceiptsSection = z
  .object({
    records: z.array(
      z
        .object({
          receiptId: z.string(),
          tr: z.string(),
          utr: z.string(),
          amountInr: z.number().int().positive(),
          paymentMethod: z.string(),
          paidAt: Iso8601Datetime,
          validThrough: Iso8601Datetime,
        })
        .strict(),
    ),
  })
  .strict();
export type PaymentReceiptsSection = z.output<typeof PaymentReceiptsSection>;

/** `event_stream.json` — the member's full events_log history (Story 3.1; the canonical record). */
export const EventStreamSection = z
  .object({
    records: z.array(
      z
        .object({
          eventId: z.string(),
          eventType: z.string(),
          eventVersion: z.number().int().positive(),
          occurredAt: Iso8601Datetime,
          actorId: z.string().nullable(),
          payload: z.unknown(),
        })
        .strict(),
    ),
  })
  .strict();
export type EventStreamSection = z.output<typeof EventStreamSection>;

/** `audit_history.json` — audit lines where this member is the actor (Story 1.10). */
export const AuditHistorySection = z
  .object({
    records: z.array(
      z
        .object({
          auditId: z.string(),
          action: z.string(),
          resourceLocator: z.string(),
          responseStatus: z.number().int().min(100).max(599),
          recordedAt: Iso8601Datetime,
          actorRole: z.string().nullable(),
        })
        .strict(),
    ),
  })
  .strict();
export type AuditHistorySection = z.output<typeof AuditHistorySection>;

/** `manifest.json` — the export descriptor. */
export const ManifestSection = z
  .object({
    exportId: z.string(),
    memberId: z.string(),
    pariwarId: z.string(),
    generatedAt: Iso8601Datetime,
    schemaVersion: z.literal(1),
    files: z.array(z.string()),
  })
  .strict();
export type ManifestSection = z.output<typeof ManifestSection>;
