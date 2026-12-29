// The field worker's OWN app — Story 13.3a (`2026-12-06-554`; `2026-12-07-558`): the worker's Pariwar choice, refresh, logout and home.
//
// The worker signs in on the MEMBER login; its verify answers `FieldWorkerFullSession` / `FieldWorkerPariwarSelect`
// (`../members/auth.ts`). Every object `.strict()`. ⛔ Money, ⛔ any other person, ⛔ a state or a reason code (`-555` Q2 A — a refusal is
// the 403 `field_worker.not_active` with the Panel's neutral line on the phone).

import { z } from 'zod';

import { UuidString } from '../_common/primitives.js';
import { isRealCalendarDate } from '../claims/contact-ladder.js';
import { FieldWorkerFullSession } from '../members/auth.js';

/** `POST /api/v1/field-worker/auth/otp/select-pariwar` — the select token from the verify and the chosen Pariwar. */
export const FieldWorkerSelectPariwarRequest = z.object({ selectToken: z.string().min(1), pariwarId: UuidString }).strict();
export type FieldWorkerSelectPariwarRequest = z.output<typeof FieldWorkerSelectPariwarRequest>;

/** The choice issues the same full-session shape. */
export const FieldWorkerSelectPariwarResponse = FieldWorkerFullSession;
export type FieldWorkerSelectPariwarResponse = z.output<typeof FieldWorkerSelectPariwarResponse>;

/** `POST /api/v1/field-worker/auth/token/refresh` — rotation on use. */
export const FieldWorkerTokenRefreshRequest = z.object({ refreshToken: z.string().min(1) }).strict();
export type FieldWorkerTokenRefreshRequest = z.output<typeof FieldWorkerTokenRefreshRequest>;

export const FieldWorkerTokenRefreshResponse = FieldWorkerFullSession;
export type FieldWorkerTokenRefreshResponse = z.output<typeof FieldWorkerTokenRefreshResponse>;

/**
 * Story 13.3b — the counts on the worker's home (`-554` item 7; I9): over EVERY person who entered the worker's code (before Submit
 * included — `usedCode`, the label "Used your code" supersedes `-554` item 7's by name in `-563`), never one page. Numbers only.
 * Story 13.3f — THREE: "First contribution made" left the worker's app (`-578` Q2 C; DL6).
 */
export const FieldWorkerSelfCounts = z
  .object({
    usedCode: z.number().int().nonnegative(),
    identityChecked: z.number().int().nonnegative(),
    feePaid: z.number().int().nonnegative(),
  })
  .strict();
export type FieldWorkerSelfCounts = z.output<typeof FieldWorkerSelfCounts>;

// ── Story 13.3c — the worker's OWN visit plan (decisions `2026-12-06-554` item 11, `2026-12-08-565` QC2, `2026-12-08-566` C7) ─────────
// CLOSED FIELDS ONLY (I1): a date, one of four kinds, counts 0–999, a status. ⛔ A place, a name, free text, GPS, the district, a
// timestamp. Every object `.strict()`, camelCase on the wire; the KEYS of each are QC2 (h)'s. C7: every malformed request — a kind
// outside the four, a count outside 0–999, `metPeople` present where it must not be (or absent where it must), an unreal date, a
// non-UUID visit id, any key on cancel — is 400 `request.validation` from these schemas, before any handler.

/**
 * The four kinds. ⚠ RE-DECLARED from `@twt/domain`'s `FIELD_WORKER_VISIT_KINDS` (contracts never import the domain — the bundle
 * boundary) and LOCKSTEP with 0234's CHECK; the sync-guard is `tests/field-workers.test.ts`.
 */
export const FIELD_WORKER_VISIT_KINDS = ['school_visit', 'teacher_meetup', 'union_hall', 'other'] as const;
export const FieldWorkerVisitKind = z.enum(FIELD_WORKER_VISIT_KINDS);
export type FieldWorkerVisitKind = z.output<typeof FieldWorkerVisitKind>;

/** ⚠ RE-DECLARED from `@twt/domain`'s `FIELD_WORKER_VISIT_STATUSES` (sync-guarded). */
export const FIELD_WORKER_VISIT_STATUSES = ['planned', 'done', 'cancelled'] as const;
export const FieldWorkerVisitStatus = z.enum(FIELD_WORKER_VISIT_STATUSES);
export type FieldWorkerVisitStatus = z.output<typeof FieldWorkerVisitStatus>;

/** The most people a visit may expect or record — `@twt/domain`'s `FIELD_WORKER_VISIT_PEOPLE_MAX` (sync-guarded). */
export const FIELD_WORKER_VISIT_PEOPLE_MAX = 999;
/** A page of visits is 25 at most — `@twt/domain`'s `LIST_VISITS_MAX_LIMIT` (sync-guarded). */
export const FIELD_WORKER_VISIT_LIST_MAX_LIMIT = 25;
/** The home shows at most 3 next visits — `@twt/domain`'s `NEXT_VISITS_MAX` (sync-guarded). */
export const FIELD_WORKER_NEXT_VISITS_MAX = 3;

const VisitPeople = z.number().int().min(0).max(FIELD_WORKER_VISIT_PEOPLE_MAX);
/** `YYYY-MM-DD` and a REAL calendar date (F28 — a regex alone lets `2026-02-31` through to a `::date` cast and a 500). */
const VisitDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(isRealCalendarDate, 'plannedOn must be a real calendar date');

/**
 * One of the worker's own visits — EXACTLY these six keys (QC2 (h)). `metPeople` is a number for a `done` visit and `null` otherwise; that
 * pairing is the DATABASE's guarantee (`field_worker_visit_plans_met_people_pair`) and this schema ⛔ does not re-check it (the phone's
 * saved-copy validator does).
 */
export const FieldWorkerVisit = z
  .object({
    visitId: UuidString,
    plannedOn: VisitDate,
    kind: FieldWorkerVisitKind,
    expectedPeople: VisitPeople,
    status: FieldWorkerVisitStatus,
    metPeople: VisitPeople.nullable(),
  })
  .strict();
export type FieldWorkerVisit = z.output<typeof FieldWorkerVisit>;

/** `:visitId` — a UUID (a non-UUID is 400, ⛔ a 22P02 → 500). */
export const FieldWorkerVisitParams = z.object({ visitId: UuidString }).strict();
export type FieldWorkerVisitParams = z.output<typeof FieldWorkerVisitParams>;

/** `POST /api/v1/field-worker/me/visits` — plan. The window (today … today + 90, IST) is the server's 422 `field_worker.visit_invalid`. */
export const FieldWorkerVisitPlanBody = z.object({ plannedOn: VisitDate, kind: FieldWorkerVisitKind, expectedPeople: VisitPeople }).strict();
export type FieldWorkerVisitPlanBody = z.output<typeof FieldWorkerVisitPlanBody>;

/** `POST …/:visitId/change` — all three sent (a no-op change is allowed and recorded). */
export const FieldWorkerVisitChangeBody = z.object({ plannedOn: VisitDate, kind: FieldWorkerVisitKind, expectedPeople: VisitPeople }).strict();
export type FieldWorkerVisitChangeBody = z.output<typeof FieldWorkerVisitChangeBody>;

/** `POST …/:visitId/complete` — the people met, REQUIRED. */
export const FieldWorkerVisitCompleteBody = z.object({ metPeople: VisitPeople }).strict();
export type FieldWorkerVisitCompleteBody = z.output<typeof FieldWorkerVisitCompleteBody>;

/** `POST …/:visitId/cancel` — an EMPTY object (strict: `{ metPeople }` is 400). */
export const FieldWorkerVisitCancelBody = z.object({}).strict();
export type FieldWorkerVisitCancelBody = z.output<typeof FieldWorkerVisitCancelBody>;

/** Every write answers the visit as it now stands — 201 for plan, 200 for change / complete / cancel. */
export const FieldWorkerVisitResponse = z.object({ visit: FieldWorkerVisit }).strict();
export type FieldWorkerVisitResponse = z.output<typeof FieldWorkerVisitResponse>;

/** `GET /api/v1/field-worker/me/visits` — `view` REQUIRED (no default); `cursor` decided by the codec alone; `limit` 1–25 (forced pagination). */
export const FieldWorkerVisitsQuery = z
  .object({
    view: z.enum(['upcoming', 'past']),
    cursor: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(FIELD_WORKER_VISIT_LIST_MAX_LIMIT).optional(),
  })
  .strict();
export type FieldWorkerVisitsQuery = z.output<typeof FieldWorkerVisitsQuery>;

/** A keyset page of one view — 25 at most; `nextCursor` opaque. */
export const FieldWorkerVisitsPage = z
  .object({ items: z.array(FieldWorkerVisit).max(FIELD_WORKER_VISIT_LIST_MAX_LIMIT), nextCursor: z.string().nullable() })
  .strict();
export type FieldWorkerVisitsPage = z.output<typeof FieldWorkerVisitsPage>;

/** One of the home's next visits (QC2 (g)) — EXACTLY these four keys. */
export const FieldWorkerNextVisit = z
  .object({ visitId: UuidString, plannedOn: VisitDate, kind: FieldWorkerVisitKind, expectedPeople: VisitPeople })
  .strict();
export type FieldWorkerNextVisit = z.output<typeof FieldWorkerNextVisit>;

/**
 * `GET /api/v1/field-worker/me` — the worker's own district and their 6-digit code, and (Story 13.3b) the counts (three since 13.3f) — `null` while the
 * Pariwar's `field_worker_people_list` switch is off or cannot be read (QB2 (A); fail closed), and (Story 13.3c — a deliberate schema
 * edit, `-554` item 1) `nextVisits`: up to 3 `planned` visits dated on or after the IST day, soonest first; `[]` is "none planned".
 * ⭐ `null` (decision `2026-12-09-567`, code review D1, superseding `-565` QC2 (g)'s "never null" BY NAME) means exactly one thing: the list
 * could not be read just now (a database failure under the route's SAVEPOINT) — the phone then shows the visits entry only, ⛔ "No visits
 * planned". `nextVisits` stays a REQUIRED key: a 13.3b-shaped body without it fails — the installed-client premise is 13.3c I10.
 * ⭐ Story 13.9: `canStartRegistrations` — drafts are on AND this worker's Pariwar is the one the app signs people up to. REQUIRED too; the phone
 * shows the entry from a live answer only, ⛔ from its saved copy of this page.
 */
export const FieldWorkerSelfHome = z
  .object({
    district: z.string(),
    code: z.string().regex(/^\d{6}$/),
    counts: FieldWorkerSelfCounts.nullable(),
    nextVisits: z.array(FieldWorkerNextVisit).max(FIELD_WORKER_NEXT_VISITS_MAX).nullable(),
    canStartRegistrations: z.boolean(),
  })
  .strict();
export type FieldWorkerSelfHome = z.output<typeof FieldWorkerSelfHome>;

/** Story 13.3b — the fee step's three honest states (`-555` item 1; `-564` Q2 A: a payer who has not pressed Submit reads `paid`). */
export const FieldWorkerSelfFeeStep = z.enum(['paid', 'not_paid', 'not_paid_optional']);
export type FieldWorkerSelfFeeStep = z.output<typeof FieldWorkerSelfFeeStep>;

/**
 * Story 13.3f — the identity step's five words (`-579` Q3 A's three + "yes" + `-580` C's "the Trust could not confirm it yet"). ⚠ RE-DECLARED
 * from `@twt/domain`'s `ATTRIBUTED_IDENTITY_STEPS` (contracts never import the domain); a LOCKSTEP unit test in `apps/api/tests/unit/` pins
 * the same list, in the same order — a domain value this enum refuses would be a 500 (responses are parsed). ⛔ The reason, ever.
 */
export const FIELD_WORKER_SELF_IDENTITY_STEPS = ['checked', 'not_yet', 'waiting_for_check', 'new_photos_needed', 'could_not_confirm'] as const;
export const FieldWorkerSelfIdentityStep = z.enum(FIELD_WORKER_SELF_IDENTITY_STEPS);
export type FieldWorkerSelfIdentityStep = z.output<typeof FieldWorkerSelfIdentityStep>;

/** `-522` F1 A — the 30 days to pay the joining fee (`@twt/domain`'s `FEE_WINDOW_DAYS`, lockstep-tested); the countdown is 30 … 0. */
export const FIELD_WORKER_SELF_FEE_WINDOW_DAYS = 30;

/** Story 13.6a (AC4; `2026-12-29-722` Q3 A) — what the worker's own ask about a person says to them. ⛔ What the officer found. */
export const FIELD_WORKER_SELF_REACH_STATES = ['none', 'asked', 'looked_into'] as const;
export const FieldWorkerSelfReachState = z.enum(FIELD_WORKER_SELF_REACH_STATES);
export type FieldWorkerSelfReachState = z.output<typeof FieldWorkerSelfReachState>;

/** `askedOn` — the IST day of the latest ask (`null` with none); `mayAsk` — may "Cannot reach this person" be pressed now. */
export const FieldWorkerSelfReach = z
  .object({
    state: FieldWorkerSelfReachState,
    askedOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable(),
    mayAsk: z.boolean(),
  })
  .strict();
export type FieldWorkerSelfReach = z.output<typeof FieldWorkerSelfReach>;

/**
 * Story 13.3b (I2), reshaped by Story 13.3f (DL7) — ONE line of the worker's people page: the JOINING CHECKLIST, EXACTLY these thirteen fields
 * (`-579` Q1 A–Q4 A, `-580` C, `-581` C, `-578` Q2 C; `-555` item 1, `-556` item 1, `-564` Q1 B):
 *   · `name` — the stored name, whole, only inside its four-month window; `null` otherwise (and always for a person who asked to be
 *     erased). ⛔ `.min(1)` — a response is parsed, and an empty stored name must not become a 500;
 *   · `joinedOn` — the IST day the person pressed Submit (step 6); `null` before Submit;
 *   · `termsAccepted`, `workplaceGiven`, `designationGiven` (Story 3.20, `-633` Q5 A — after the workplace), `nomineesGiven`,
 *     `healthFormFilled` — the record steps (whether done only); `null` on the
 *     erased nameless line, which shows Submit, identity and fee only;
 *   · `identity` — step 2, one of five words (⛔ the reason);
 *   · `fee` — step 7; `feeDaysLeft` — days left of the 30 (30 … 0) while joined, unpaid and not removed, else `null`;
 *   · `removed` — Story 13.3f DL8 (`-581` C): the Trust has removed this person; the line says so (⛔ why, who, when) and shows no days left.
 *     ⛔ `true` on the erased nameless line;
 *   · `reach` — Story 13.6a: the worker's own ask about this person. ⭐ I3: `{ none, null, false }` on every line whose `name` is `null` (the domain's
 *     rule; the day they asked would tell them who a nameless line is).
 * ⛔ A phone, any identity number, a document, who the nominees are, a health answer, an address, a date of birth, a receipt detail, a
 * member id, the code-entry time, a state, a reason, the first contribution.
 */
export const FieldWorkerSelfPersonLine = z
  .object({
    attributionId: UuidString,
    name: z.string().nullable(),
    joinedOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable(),
    termsAccepted: z.boolean().nullable(),
    identity: FieldWorkerSelfIdentityStep,
    workplaceGiven: z.boolean().nullable(),
    // Story 3.20 (`2026-12-24-633` Q5 A — a widening of `-579` Q1 A, by name): "Designation: given / not yet" — ⛔ the value.
    designationGiven: z.boolean().nullable(),
    nomineesGiven: z.boolean().nullable(),
    healthFormFilled: z.boolean().nullable(),
    fee: FieldWorkerSelfFeeStep,
    feeDaysLeft: z.number().int().min(0).max(FIELD_WORKER_SELF_FEE_WINDOW_DAYS).nullable(),
    removed: z.boolean(),
    reach: FieldWorkerSelfReach,
  })
  .strict();
export type FieldWorkerSelfPersonLine = z.output<typeof FieldWorkerSelfPersonLine>;

/** Story 13.3b — `GET /api/v1/field-worker/me/members` — a keyset page, 25 lines at most; `nextCursor` opaque. */
export const FieldWorkerSelfPeoplePage = z
  .object({
    items: z.array(FieldWorkerSelfPersonLine).max(25),
    nextCursor: z.string().nullable(),
  })
  .strict();
export type FieldWorkerSelfPeoplePage = z.output<typeof FieldWorkerSelfPeoplePage>;

/**
 * Story 13.3b — the people page's query (strict keys): `cursor` with ⛔ format check here — the codec alone decides, so a malformed and
 * a foreign cursor get the SAME `field_worker.cursor_invalid` body (AC2 — no oracle); and `limit`, 1–25 (default 25) — the repo's
 * forced-pagination invariant (Story 1.14 AC-3: every collection GET declares a bounded `limit`), a recorded variance from AC2's
 * "cursor only". 25 stays the ceiling (a bulk-PII guard).
 */
export const FieldWorkerSelfPeopleQuery = z
  .object({ cursor: z.string().optional(), limit: z.coerce.number().int().min(1).max(25).optional() })
  .strict();
export type FieldWorkerSelfPeopleQuery = z.output<typeof FieldWorkerSelfPeopleQuery>;

// ── Story 13.6a — the worker's two acts (AC1, AC3) ──

/** `:attributionId` — a line of the worker's own people (a non-UUID is 400). */
export const FieldWorkerSelfPersonParams = z.object({ attributionId: UuidString }).strict();
export type FieldWorkerSelfPersonParams = z.output<typeof FieldWorkerSelfPersonParams>;

/** `POST …/me/members/:attributionId/reach-check` and `…/reach-check/withdraw` — an EMPTY object: nothing is typed (strict). */
export const FieldWorkerSelfReachCheckBody = z.object({}).strict();
export type FieldWorkerSelfReachCheckBody = z.output<typeof FieldWorkerSelfReachCheckBody>;

/** Both acts answer the line's `reach` as it now stands — 201 for the ask, 200 for the take-back — so the phone updates one line, ⛔ a refetch. */
export const FieldWorkerSelfReachCheckResponse = z.object({ attributionId: UuidString, reach: FieldWorkerSelfReach }).strict();
export type FieldWorkerSelfReachCheckResponse = z.output<typeof FieldWorkerSelfReachCheckResponse>;
