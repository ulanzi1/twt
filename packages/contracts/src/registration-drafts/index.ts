// packages/contracts/src/registration-drafts/index.ts
//
// A registration a FIELD WORKER starts for a person who is not a member yet; the person reviews it on their own phone and submits it themselves
// (Story 13.9; `2026-11-27-516`, `2026-12-26-661`, `2026-12-29-709`).
//
// ⭐ BY CONSTRUCTION, on the worker's side: no health field exists here (I1); a WRITE answers no name and no content, because the
// `Idempotency-Key` store keeps the answer for a day after the draft is gone (I15); the LIST answers the person's name and which sections are
// filled, never what they hold (I5). ⭐ On the person's side the contents come only after they press Continue.
// The sections are checked by the SAME schemas self-signup uses, except that a date of birth must be a real date and a nominee cannot be marked as
// a member (that needs the person's own session).
// ⛔ `@twt/domain` import: the tuples are re-declared and compared in `tests/registration-drafts.test.ts`.

import { z } from 'zod';

import { Cursor } from '../_common/pagination.js';
import { EnglishScriptName, Iso8601Datetime, MobileNumber, UuidString } from '../_common/primitives.js';
import { isRealCalendarDate } from '../claims/contact-ladder.js';
import { IdentityDocumentKind } from '../kyc/identity-documents.js';
import { MemberDesignationRequest } from '../members/designation.js';
import { WorkplacePostingRequest, WorkplaceSummaryWire } from '../members/workplace.js';
import { NomineeDeclareEntry } from '../nominee/declaration.js';

/**
 * Which sections are filled, and which of the three optional photos are there (Story 13.9a). ⚠ A photo's flag is true while the draft is UNDECIDED
 * only: after Continue it is false whatever becomes of the photo, and says nothing.
 */
export const RegistrationDraftSections = z
  .object({
    details: z.boolean(),
    workplace: z.boolean(),
    designation: z.boolean(),
    nominees: z.boolean(),
    pan_card: z.boolean(),
    aadhaar_masked: z.boolean(),
    selfie: z.boolean(),
  })
  .strict();
export type RegistrationDraftSections = z.output<typeof RegistrationDraftSections>;

/** `YYYY-MM-DD`, a real day, from 1900 on. That it is not in the future is the server's check: it has the clock. */
export const DraftDateOfBirth = z
  .string()
  .regex(/^(?:19|20)\d{2}-\d{2}-\d{2}$/, 'a date as YYYY-MM-DD')
  .refine(isRealCalendarDate, 'not a real calendar date');

// ── The worker ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** `POST /api/v1/field-worker/me/registrations`. */
export const RegistrationDraftStartBody = z.object({ mobile: MobileNumber, personName: EnglishScriptName }).strict();
export type RegistrationDraftStartBody = z.output<typeof RegistrationDraftStartBody>;

export const RegistrationDraftParams = z.object({ draftId: UuidString }).strict();
export type RegistrationDraftParams = z.output<typeof RegistrationDraftParams>;

/** `PUT …/:draftId/details` — replaces the ONE stored name too. */
export const RegistrationDraftDetailsBody = z.object({ personName: EnglishScriptName, dateOfBirth: DraftDateOfBirth }).strict();
export type RegistrationDraftDetailsBody = z.output<typeof RegistrationDraftDetailsBody>;

/** `PUT …/:draftId/workplace` — self-signup's body. */
export const RegistrationDraftWorkplaceBody = WorkplacePostingRequest;
export type RegistrationDraftWorkplaceBody = z.output<typeof RegistrationDraftWorkplaceBody>;

/** `PUT …/:draftId/designation` — self-signup's body; the rule is the server's. */
export const RegistrationDraftDesignationBody = MemberDesignationRequest;
export type RegistrationDraftDesignationBody = z.output<typeof RegistrationDraftDesignationBody>;

const DraftNominee = NomineeDeclareEntry.omit({ memberLink: true }).strict();
/** `PUT …/:draftId/nominees` — one or two, each without the "is also a member" mark. */
export const RegistrationDraftNomineesBody = z.object({ nominees: z.array(DraftNominee).min(1).max(2) }).strict();
export type RegistrationDraftNomineesBody = z.output<typeof RegistrationDraftNomineesBody>;

/** `POST …/:draftId/photos?kind=…` (Story 13.9a) — one JPEG, the form's one field `file`. The kind is read before the body. */
export const RegistrationDraftPhotoQuery = z.object({ kind: IdentityDocumentKind }).strict();
export type RegistrationDraftPhotoQuery = z.output<typeof RegistrationDraftPhotoQuery>;

/** `POST …/:draftId/stop` — an EMPTY object. */
export const RegistrationDraftStopBody = z.object({}).strict();
export type RegistrationDraftStopBody = z.output<typeof RegistrationDraftStopBody>;

/** What every WRITE of the worker answers. `existing`: a start that found the worker's own open draft and changed nothing; false otherwise. */
export const RegistrationDraftWriteResponse = z
  .object({ draftId: UuidString, startedAt: Iso8601Datetime, expiresAt: Iso8601Datetime, sections: RegistrationDraftSections, existing: z.boolean() })
  .strict();
export type RegistrationDraftWriteResponse = z.output<typeof RegistrationDraftWriteResponse>;

export const REGISTRATION_DRAFT_STATES = ['undecided', 'accepted', 'stopped'] as const;
export const RegistrationDraftState = z.enum(REGISTRATION_DRAFT_STATES);
export type RegistrationDraftState = z.output<typeof RegistrationDraftState>;

/** What became of the one text to the person. */
export const REGISTRATION_DRAFT_TEXT_STATES = ['waiting', 'sent', 'not_sent', 'unsure'] as const;
export const RegistrationDraftTextState = z.enum(REGISTRATION_DRAFT_TEXT_STATES);
export type RegistrationDraftTextState = z.output<typeof RegistrationDraftTextState>;

export const RegistrationDraftLine = z
  .object({
    draftId: UuidString,
    state: RegistrationDraftState,
    /** Null on a stopped one: the name is deleted. */
    personName: z.string().nullable(),
    startedAt: Iso8601Datetime,
    expiresAt: Iso8601Datetime,
    sections: RegistrationDraftSections,
    /** While undecided only. */
    text: RegistrationDraftTextState.nullable(),
  })
  .strict();
export type RegistrationDraftLine = z.output<typeof RegistrationDraftLine>;

export const REGISTRATION_DRAFT_LIST_MAX_LIMIT = 25;
/** `GET /api/v1/field-worker/me/registrations` — the codec alone decides about `cursor`. */
export const RegistrationDraftsQuery = z
  .object({ cursor: z.string().optional(), limit: z.coerce.number().int().min(1).max(REGISTRATION_DRAFT_LIST_MAX_LIMIT).optional() })
  .strict();
export type RegistrationDraftsQuery = z.output<typeof RegistrationDraftsQuery>;

export const RegistrationDraftsPage = z
  .object({
    items: z.array(RegistrationDraftLine).max(REGISTRATION_DRAFT_LIST_MAX_LIMIT),
    nextCursor: Cursor.nullable(),
    /** Photos can be added just now: the switch is on and this Pariwar lets people send photos (Story 13.9a, AC13). */
    photosOpen: z.boolean(),
  })
  .strict();
export type RegistrationDraftsPage = z.output<typeof RegistrationDraftsPage>;

// ── The person ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Who hears of "This wasn't me", so that the screen's sentence is true before it is pressed. */
export const REGISTRATION_DRAFT_TOLD = ['district_admin', 'pariwar_admin', 'none'] as const;
export const RegistrationDraftTold = z.enum(REGISTRATION_DRAFT_TOLD);
export type RegistrationDraftTold = z.output<typeof RegistrationDraftTold>;

/** What the worker filled in and the person has NOT sent themselves: a section already sent is null (AC9). */
export const RegistrationDraftContents = z
  .object({
    personName: z.string().nullable(),
    dateOfBirth: z.string().nullable(),
    /** `summary`: the listed workplace as it is now; null when the choice is another arm, or the workplace is no longer listed. */
    workplace: z.object({ request: WorkplacePostingRequest, summary: WorkplaceSummaryWire.nullable() }).strict().nullable(),
    designation: z.string().nullable(),
    nominees: z.array(DraftNominee).min(1).max(2).nullable(),
    /** The photos the worker took of a kind the person does not hold themselves (Story 13.9a). A signal only: what is OFFERED is the photos' status. */
    photos: z.array(IdentityDocumentKind),
  })
  .strict();
export type RegistrationDraftContents = z.output<typeof RegistrationDraftContents>;

/** `GET /api/v1/member/registration-draft` — the person's one draft, found by their own number. */
export const MemberRegistrationDraft = z.discriminatedUnion('status', [
  z.object({ status: z.literal('none') }).strict(),
  z
    .object({
      status: z.literal('undecided'),
      workerName: z.string(),
      personName: z.string(),
      startedAt: Iso8601Datetime,
      expiresAt: Iso8601Datetime,
      sections: RegistrationDraftSections,
      /** The person has already recorded ANOTHER worker's code: Continue then records nobody. */
      otherCodeRecorded: z.boolean(),
      told: RegistrationDraftTold,
    })
    .strict(),
  z
    .object({ status: z.literal('stopped'), workerName: z.string(), startedAt: Iso8601Datetime, expiresAt: Iso8601Datetime, told: RegistrationDraftTold })
    .strict(),
  z
    .object({
      status: z.literal('accepted'),
      workerName: z.string(),
      expiresAt: Iso8601Datetime,
      contents: RegistrationDraftContents,
      /** This worker's code is the one recorded: refusing also takes the person off the worker's list. */
      workerCodeRecorded: z.boolean(),
      told: RegistrationDraftTold,
    })
    .strict(),
]);
export type MemberRegistrationDraft = z.output<typeof MemberRegistrationDraft>;

/** `POST …/accept` — Continue. `stopped`: the worker stopped it meanwhile; read the draft again. */
export const RegistrationDraftAcceptResponse = z.object({ result: z.enum(['accepted', 'stopped', 'nothing_to_accept']) }).strict();
export type RegistrationDraftAcceptResponse = z.output<typeof RegistrationDraftAcceptResponse>;

/** `POST …/not-me` and `POST …/dismiss`. ⛔ Who was told: `nothing_to_delete` must never claim anyone was. */
export const RegistrationDraftDeleteResponse = z.object({ result: z.enum(['deleted', 'nothing_to_delete']) }).strict();
export type RegistrationDraftDeleteResponse = z.output<typeof RegistrationDraftDeleteResponse>;

/** The three acts take an EMPTY object. */
export const RegistrationDraftActBody = z.object({}).strict();
export type RegistrationDraftActBody = z.output<typeof RegistrationDraftActBody>;

// ── The officer ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

export const FieldWorkerNoticeParams = z.object({ pariwarId: UuidString, noticeId: UuidString }).strict();
export type FieldWorkerNoticeParams = z.output<typeof FieldWorkerNoticeParams>;

/**
 * `POST /api/v1/p/:pariwarId/field-workers/notices/:noticeId/person` — one recorded press by the officer who was told.
 * ⚠ `typedName` is what the WORKER typed and `mobile` is the person who pressed: with a mistyped number they are two people (TR21).
 */
export const FieldWorkerNoticePersonResponse = z.discriminatedUnion('status', [
  /** `typedName` null: the worker had stopped the registration, and the name was deleted then. */
  z.object({ status: z.literal('kept'), typedName: z.string().nullable(), mobile: z.string() }).strict(),
  z.object({ status: z.literal('no_longer_kept') }).strict(),
]);
export type FieldWorkerNoticePersonResponse = z.output<typeof FieldWorkerNoticePersonResponse>;
