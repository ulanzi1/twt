// packages/contracts/src/claims/appeal-family.ts
//
// What a FAMILY writes and sends with its review — Story 6.43 (Task 3.1; AC1 to AC13). Trustee-ratified `2026-12-28-699` items 3 to 5 and `2026-12-30-737`; the build
// decisions `2026-12-30-734`, `-735`.
//   · POST …/member/claims/:claimCaseId/appeal/words · …/appeal/papers?paper_id=     → the family, in the app
//   · POST …/admin/claims/:claimCaseId/appeal/family/words/code · …/family/words     → the helpline, for the person who made the request, after a code
//   · GET  …/admin/claims/:claimCaseId/appeal/family/receivers                       → who may take a paper in, by name
//   · POST …/admin/claims/:claimCaseId/appeal/family/papers?paper_id=                → a paper taken in by hand
//   · GET  …/admin/claims/:claimCaseId/appeal/family                                 → everything sent, for the people who decide (and nobody else)
//   · GET  …/family/papers/:paperId · …/papers/:paperId/pages/:page · POST …/papers/:paperId/darken
//
// ⛔ To the app and to the helpline: a word, a paper, or how many there are (DL5; AC3). ⛔ To a person who refused the claim: that anything was sent (AC6).
// ⛔ A file's own name anywhere. The text is in a POST body, ⛔ in a URL, and no message here quotes it.
// ⚠ MIRRORED, ⛔ imported: the domain owns the limits and the channels; `claims-appeal-family.test.ts` (apps/api) pins each pair.

import { z } from 'zod';

import { isMemorialTextBlank } from '../memorial/text-classes.js';
import { CLAIM_DOCUMENT_MAX_BYTES } from './documents.js';
import { HelplineCodeLocale } from './helpline-code-locale.js';
import { ReadableErasable } from './nominee-name-check.js';

const Id = z.string().uuid();
const At = z.string().datetime();

// ── The limits (DL3) ──────────────────────────────────────────────────────────────────────────────────────────────

/** The longest text, in CHARACTERS (⛔ bytes: a Hindi letter is three). Both sides count with {@link appealWordsLength}. */
export const APPEAL_WORDS_MAX_CHARS = 2000;
export const appealWordsLength = (text: string): number => Array.from(text).length;
/** Texts, and papers, from the app; and the same again from staff. */
export const APPEAL_FAMILY_MAX_PER_CHANNEL = 10;
export const APPEAL_PAPER_MIME_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'application/pdf'];
export const APPEAL_PAPER_MAX_BYTES = CLAIM_DOCUMENT_MAX_BYTES;
/** The pages of one PDF that are drawn as pictures. */
export const APPEAL_PAPER_MAX_PAGES = 10;
/** Boxes in one darkening. */
export const APPEAL_PAPER_MAX_BOXES = 40;

/** ⛔ Trimmed to nothing, ⛔ only marks that draw nothing. */
const FamilyText = z
  .string()
  .trim()
  .refine((t) => !isMemorialTextBlank(t), 'nothing was written')
  .refine((t) => appealWordsLength(t) <= APPEAL_WORDS_MAX_CHARS, 'the text is too long');

// ── The app ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** The two boxes on the app's card. `last_sent_at` counts ONLY what came from the app (AC6). */
export const MemberAppealFamily = z.object({ may_send_words: z.boolean(), may_send_paper: z.boolean(), last_sent_at: At.nullable() }).strict();
export type MemberAppealFamily = z.output<typeof MemberAppealFamily>;

export const MemberAppealWordsRequest = z.object({ statement_id: Id, text: FamilyText }).strict();
export type MemberAppealWordsRequest = z.output<typeof MemberAppealWordsRequest>;

export const AppealPaperUploadQuery = z.object({ paper_id: Id }).strict();
export type AppealPaperUploadQuery = z.output<typeof AppealPaperUploadQuery>;

/** Saved. `replayed` — the same press again: it was saved the first time. */
export const AppealFamilyAddedResponse = z.object({ saved_at: At, replayed: z.boolean() }).strict();
export type AppealFamilyAddedResponse = z.output<typeof AppealFamilyAddedResponse>;

// ── The helpline (DL6) ────────────────────────────────────────────────────────────────────────────────────────────

export const HelplineAppealWordsCodeRequest = z.object({ locale: HelplineCodeLocale }).strict();
export type HelplineAppealWordsCodeRequest = z.output<typeof HelplineAppealWordsCodeRequest>;

export const HelplineAppealWordsRequest = z
  .object({ statement_id: Id, text: FamilyText, code: z.string().regex(/^\d{6}$/, 'code must be 6 digits') })
  .strict();
export type HelplineAppealWordsRequest = z.output<typeof HelplineAppealWordsRequest>;

/** `verified: false` — nothing was saved. `verified: true` — saved, or it had been: ⛔ which. */
export const HelplineAppealWordsResponse = z.object({ verified: z.boolean() }).strict();
export type HelplineAppealWordsResponse = z.output<typeof HelplineAppealWordsResponse>;

// ── Who takes a paper in (DL7, DL8, DL19) ─────────────────────────────────────────────────────────────────────────

export const AppealPaperReceiver = z.object({ display: z.string(), office: z.enum(['district_admin', 'super_admin']) }).strict();
export type AppealPaperReceiver = z.output<typeof AppealPaperReceiver>;

export const AppealPaperReceiversResponse = z
  .object({
    /** By name. ⛔ Who refused. Empty: nobody can take it (S16). */
    names: z.array(AppealPaperReceiver),
    /** `refused` — the reader refused the claim (S15); `not_on_the_list` — somebody else takes it (S22). */
    you: z.enum(['can', 'refused', 'not_on_the_list']),
    /** The request was made, or joined, in the app: only then can the app open it (F15). */
    can_send_in_app: z.boolean(),
    /** The dead member, for a holder of the review key: checked with the family before a paper is added (S23). `null` for the helpline. */
    member_name: ReadableErasable.nullable(),
  })
  .strict();
export type AppealPaperReceiversResponse = z.output<typeof AppealPaperReceiversResponse>;

// ── The one read (DL9 to DL11) ────────────────────────────────────────────────────────────────────────────────────

/** Value-aligned with the domain `FAMILY_ACCESS_ANSWERS`. */
export const AppealFamilyAccess = z.enum(['readable', 'no_appeal', 'refused_before', 'not_a_reader', 'switched_off']);
export type AppealFamilyAccess = z.output<typeof AppealFamilyAccess>;

export const AppealFamilyStatement = z
  .object({
    statement_id: Id,
    text: ReadableErasable,
    channel: z.enum(['member_app', 'helpline']),
    /** Who wrote it down; `null` exactly for the app: we know a phone, ⛔ who held it (DL4). */
    recorded_by_display: z.string().nullable(),
    recorded_at: At,
  })
  .strict();
export type AppealFamilyStatement = z.output<typeof AppealFamilyStatement>;

export const AppealFamilyPaper = z
  .object({
    paper_id: Id,
    content_type: z.string(),
    size_bytes: z.number().int().positive(),
    channel: z.enum(['member_app', 'staff']),
    uploaded_by_display: z.string().nullable(),
    uploaded_at: At,
    /** The last darkening (S11's last line); `null` — none. `at` also names WHICH picture a box is drawn on. */
    darkened: z.object({ by_display: z.string(), at: At }).strict().nullable(),
    /** The first copy is ⛔ deleted yet (S12). */
    original_waiting: z.boolean(),
  })
  .strict();
export type AppealFamilyPaper = z.output<typeof AppealFamilyPaper>;

/** ⭐ Always 200 for somebody who may open the page: anything but `readable` comes with empty lists. */
export const AppealFamilyResponse = z
  .object({
    access: AppealFamilyAccess,
    /** When the family last sent something, by any way; ALWAYS `null` for whoever refused the claim, sent or not (AC6). */
    family_sent_at: At.nullable(),
    statements: z.array(AppealFamilyStatement),
    papers: z.array(AppealFamilyPaper),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.access !== 'readable' && (v.statements.length > 0 || v.papers.length > 0)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['access'], message: 'only a reader is given anything' });
    if (v.access === 'refused_before' && v.family_sent_at !== null) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['family_sent_at'], message: 'never for the person who refused' });
  });
export type AppealFamilyResponse = z.output<typeof AppealFamilyResponse>;

export const AppealFamilyPaperLinkResponse = z.object({ signed_url: z.string(), content_type: z.string(), expires_in_seconds: z.number().int() }).strict();
export type AppealFamilyPaperLinkResponse = z.output<typeof AppealFamilyPaperLinkResponse>;

/** One page of a paper, drawn by the server: what the darkening box is drawn ON. */
export const AppealFamilyPaperPageResponse = z
  .object({
    page: z.number().int().positive(),
    pages: z.number().int().positive(),
    /** A JPEG picture as a `data:` address. */
    picture: z.string(),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    /** Which stored file it was drawn from: the paper's `darkened.at`. */
    darkened_at: At.nullable(),
  })
  .strict();
export type AppealFamilyPaperPageResponse = z.output<typeof AppealFamilyPaperPageResponse>;

// ── Darkening (DL14) ──────────────────────────────────────────────────────────────────────────────────────────────

const Fraction = z.number().min(0).max(1);
/** A box in fractions of its page, from the top left. */
export const AppealPaperBox = z
  .object({ page: z.number().int().min(1).max(APPEAL_PAPER_MAX_PAGES), x: Fraction, y: Fraction, w: z.number().gt(0).max(1), h: z.number().gt(0).max(1) })
  .strict()
  .refine((b) => b.x + b.w <= 1.000001 && b.y + b.h <= 1.000001, 'the box leaves the page');
export type AppealPaperBox = z.output<typeof AppealPaperBox>;

export const AppealPaperDarkenRequest = z
  .object({
    /** Empty: ⛔ darken again, only try to delete the first copy once more (S12). */
    boxes: z.array(AppealPaperBox).max(APPEAL_PAPER_MAX_BOXES),
    /** The picture the boxes were drawn on (`AppealFamilyPaperPageResponse.darkened_at`). Another one now ⇒ 409 `appeal.paper_changed`. */
    darkened_at: At.nullable(),
  })
  .strict();
export type AppealPaperDarkenRequest = z.output<typeof AppealPaperDarkenRequest>;

export const AppealPaperDarkenResponse = z.object({ paper: AppealFamilyPaper }).strict();
export type AppealPaperDarkenResponse = z.output<typeof AppealPaperDarkenResponse>;

// ── A final no waits (DL12) ───────────────────────────────────────────────────────────────────────────────────────

/** What the page had open when a final "no" was given. Absent from the request: nothing. */
export const FamilySeen = z.object({ statements: z.number().int().nonnegative(), opened_paper_ids: z.array(Id).max(2 * APPEAL_FAMILY_MAX_PER_CHANNEL) }).strict();
export type FamilySeen = z.output<typeof FamilySeen>;

// ── The visit (DL23) ──────────────────────────────────────────────────────────────────────────────────────────────

/** Has an inspector visited, and when last? `null` where it stands: it could not be read, and the page says neither. */
export const InspectorVisit = z.object({ visited: z.boolean(), at: At.nullable() }).strict();
export type InspectorVisit = z.output<typeof InspectorVisit>;

// ── The refusals ──────────────────────────────────────────────────────────────────────────────────────────────────

export const APPEAL_REVIEW_FINISHED = 'appeal.review_finished';
export const APPEAL_FAMILY_FULL = 'appeal.family_full';
export const APPEAL_FAMILY_UNREAD = 'appeal.family_unread';
export const APPEAL_FAMILY_NOT_READER = 'appeal.family_not_reader';
export const APPEAL_FAMILY_ID_CONFLICT = 'appeal.family_id_conflict';
export const APPEAL_PAPER_RECEIVER_REFUSED = 'appeal.paper_receiver_refused';
export const APPEAL_NOT_A_PAPER_RECEIVER = 'appeal.not_a_paper_receiver';
/** The file's bytes are not a photo or a PDF, or it is empty. */
export const APPEAL_PAPER_NOT_READABLE = 'appeal.paper_not_readable';
/** 415 — the safety scan refused the file (Story 7.23). The app shows `paper_not_readable`'s sentence, by the status. */
export const APPEAL_PAPER_REFUSED = 'appeal.paper_refused';
export const APPEAL_PAPER_TOO_LARGE = 'appeal.paper_too_large';
export const APPEAL_PAPER_NOT_FOUND = 'appeal.paper_not_found';
/** The stored file is gone, or its key cannot be read. */
export const APPEAL_PAPER_UNAVAILABLE = 'appeal.paper_unavailable';
/** Another person darkened it first: look at the new picture. */
export const APPEAL_PAPER_CHANGED = 'appeal.paper_changed';
export const APPEAL_PAPER_ORIGINAL_WAITING = 'appeal.paper_original_waiting';
/** The server cannot draw this file (damaged, locked, too many pages): it opens as it is, and cannot be darkened here. */
export const APPEAL_PAPER_NOT_DRAWABLE = 'appeal.paper_not_drawable';
