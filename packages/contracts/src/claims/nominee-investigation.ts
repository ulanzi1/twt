// Story 6.22c — a nominee who may have taken part in a fraud (the raise, the finding, "is this the same person?", the calls, the review), and
// payment on proof of succession (AC3, AC5, AC9, AC11; `2026-12-25-649`, `2026-12-26-651`). The wire shapes of both, for three readers: the District
// Admin's console, the helpline's form and the trustee's page.
//
// ⛔ PII discipline: names, numbers, notes and the lines read out are decrypted for the ONE reader who needs each, and say so when withheld.
// ⛔ None of it in a write's response: a write answers with ids, codes and states only (it may be kept).

import { z } from 'zod';

import { EnglishScriptName, MobileNumber } from '../_common/primitives.js';
import { NomineeRelationship } from '../nominee/declaration.js';
import { NomineeDeclarationStatus } from './nominee-declaration.js';
import { ReadableErasable } from './nominee-name-check.js';

/** Behind it: the District Admin's finding and their "same person?" answer. ⛔ The member's fraud finding (`fraud_finding`). */
export const NOMINEE_FINDING_STEP_UP_CONTEXT = 'nominee_finding';
/** Behind it: a trustee's decision on the nominee's review. */
export const NOMINEE_REVIEW_STEP_UP_CONTEXT = 'nominee_review';
/** Behind it: a trustee's yes, no or taking-back of a succession payment. ⛔ The review's: one code must ⛔ open both. */
export const SUCCESSION_DECISION_STEP_UP_CONTEXT = 'succession_decision';

const Id = z.string().uuid();
const NoteIn = z.string().trim().max(2000);
/** What is READ OUT on a call: one or two sentences (`-651`). */
export const SPOKEN_LINE_MAX = 400;
const SpokenIn = z.string().trim().max(SPOKEN_LINE_MAX);
const CalendarDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'a YYYY-MM-DD calendar date');
const Instant = z.string().datetime();

/** A note shown ONLY to those who decide (AC9). `withheld` says that it exists. ⛔ `WithheldNote`: its reasons are 6.27b's hide rule. */
export const DeciderNote = z.discriminatedUnion('state', [...ReadableErasable.options, z.object({ state: z.literal('withheld') }).strict()]);
export type DeciderNote = z.output<typeof DeciderNote>;

/** ⚠ LOCKSTEP with the domain's `NOMINEE_INVESTIGATION_STEPS`. */
export const NOMINEE_INVESTIGATION_STEPS = [
  'raised',
  'found_took_part',
  'found_not_took_part',
  'version_same_person',
  'version_different_person',
  'nominee_told',
  'nominee_not_reached',
  'review_asked',
  'review_upheld',
  'review_set_aside',
] as const;
export const NomineeInvestigationStep = z.enum(NOMINEE_INVESTIGATION_STEPS);
export type NomineeInvestigationStep = z.output<typeof NomineeInvestigationStep>;

/** ⚠ LOCKSTEP with the domain's `NOMINEE_FINDING_WAIT_REASONS`: the approval waits, each its own 409 `<prefix>.<reason>`. */
export const NOMINEE_FINDING_WAIT_REASONS = [
  'nominee_investigation_open',
  'nominee_person_unconfirmed',
  'nominee_review_period',
  'nominee_review_undecided',
  'relatives_disagree',
] as const;
export type NomineeFindingWaitReason = (typeof NOMINEE_FINDING_WAIT_REASONS)[number];
/** The 409's `details`, and what `no_honest_nominee` carries as `review`. */
export const NomineeFindingWaitDetails = z
  .object({
    reason: z.enum(NOMINEE_FINDING_WAIT_REASONS),
    /** `nominee_review_period`: the last day a review may be asked for; `null` ⇒ the person has ⛔ been told yet. */
    ends_on: CalendarDate.nullable(),
    waits_on: z.enum(['district_admin', 'super_admin']).nullable(),
  })
  .strict();
export type NomineeFindingWaitDetails = z.output<typeof NomineeFindingWaitDetails>;

// ── Writes: the investigation ───────────────────────────────────────────────────────────────────────
// Every write carries a client-minted `step_id`: the same id, by the same person, with the same request REPLAYS.

/** `POST …/admin/claims/:claimCaseId/nominee-investigation/raise`. */
export const NomineeDoubtRequest = z.object({ step_id: Id, nominee_version_id: Id, note: NoteIn }).strict();
export type NomineeDoubtRequest = z.output<typeof NomineeDoubtRequest>;

/** `POST …/nominee-investigation/finding` — behind `NOMINEE_FINDING_STEP_UP_CONTEXT`. */
export const NomineeFindingRequest = z.discriminatedUnion('outcome', [
  z
    .object({
      step_id: Id,
      investigation_id: Id,
      outcome: z.literal('took_part'),
      finding_id: Id,
      note: NoteIn,
      /** Read out to the person found. ⛔ Who told us, ⛔ another person (a line on the form says so — ⛔ text scan). */
      told_reason: SpokenIn,
    })
    .strict(),
  z.object({ step_id: Id, investigation_id: Id, outcome: z.literal('not_took_part'), note: NoteIn }).strict(),
]);
export type NomineeFindingRequest = z.output<typeof NomineeFindingRequest>;

/** `POST …/nominee-investigation/answer` — "is this the person found?" The same step-up as the finding. */
export const NomineePersonAnswerRequest = z
  .object({ step_id: Id, investigation_id: Id, nominee_version_id: Id, answer: z.enum(['same_person', 'different_person']), note: NoteIn })
  .strict();
export type NomineePersonAnswerRequest = z.output<typeof NomineePersonAnswerRequest>;

const CallBase = { step_id: Id, investigation_id: Id, person_id: Id, note: NoteIn.optional() };
/** `POST …/nominee-investigation/told` and `…/review-asked` — the helpline's record of a call. */
export const NomineeCallRequest = z.object(CallBase).strict();
export type NomineeCallRequest = z.output<typeof NomineeCallRequest>;
/** `POST …/nominee-investigation/not-reached` — the THIRD failed call, with the three days. */
export const NomineeNotReachedRequest = z.object({ ...CallBase, failed_call_dates: z.array(CalendarDate).length(3) }).strict();
export type NomineeNotReachedRequest = z.output<typeof NomineeNotReachedRequest>;

/** `POST …/nominee-investigation/review` — behind `NOMINEE_REVIEW_STEP_UP_CONTEXT`. */
export const NomineeReviewRequest = z
  .object({ step_id: Id, investigation_id: Id, person_id: Id, decision: z.enum(['upheld', 'set_aside']), note: NoteIn })
  .strict();
export type NomineeReviewRequest = z.output<typeof NomineeReviewRequest>;

/** Every investigation write answers with this. ⛔ PII. */
export const NomineeStepResponse = z
  .object({
    claim_case_id: Id,
    investigation_id: Id,
    step_id: Id,
    step: NomineeInvestigationStep,
    /** Claims past the final vote that must now be approved again. */
    claims_to_approve_again: z.array(Id),
    replayed: z.boolean(),
  })
  .strict();
export type NomineeStepResponse = z.output<typeof NomineeStepResponse>;

// ── The one read, for three readers ─────────────────────────────────────────────────────────────────

export const NomineeReviewState = z.enum(['not_told', 'may_ask', 'asked', 'upheld', 'set_aside', 'days_over']);
export type NomineeReviewState = z.output<typeof NomineeReviewState>;

/** Somebody the determination leaves standing on THIS claim. */
export const StandingNominee = z
  .object({
    person_id: Id,
    nominee_version_id: Id,
    declared_rank: z.union([z.literal(1), z.literal(2)]),
    name: ReadableErasable,
    /** The number to call them on — sent ⛔ only to the helpline, and only when they are now to be told the whole amount is theirs. */
    mobile: ReadableErasable.nullable(),
    /** A finding that stands names them. */
    found: z.boolean(),
    /** Investigations whose finding nobody has told them apart from yet (the claim waits). */
    to_tell_apart: z.array(Id),
    /** The viewer may raise a doubt about them now. */
    can_raise: z.boolean(),
  })
  .strict();
export type StandingNominee = z.output<typeof StandingNominee>;

export const InvestigatedPerson = z
  .object({
    person_id: Id,
    via: z.enum(['finding', 'same_person']),
    name: ReadableErasable,
    review: NomineeReviewState,
    /** The last day a review may be asked for, once the days have started. */
    ends_on: CalendarDate.nullable(),
    /** The helpline's read only: the number to call. `null` for the other readers, or when there is ⛔ usable number. */
    mobile: ReadableErasable.nullable(),
    can_review: z.boolean(),
  })
  .strict();
export type InvestigatedPerson = z.output<typeof InvestigatedPerson>;

export const InvestigationStepView = z
  .object({
    step: NomineeInvestigationStep,
    person_id: Id,
    actor_display: z.string(),
    acted_at: Instant,
    failed_call_dates: z.array(CalendarDate).nullable(),
    /** `null` — the step carries ⛔ note. `withheld` — this reader does ⛔ decide (⛔ the helpline, ever). */
    note: DeciderNote.nullable(),
  })
  .strict();
export type InvestigationStepView = z.output<typeof InvestigationStepView>;

export const NomineeInvestigationView = z
  .object({
    investigation_id: Id,
    /** `false` — the doubt was raised on another claim for this death; it counts here too. */
    raised_on_this_claim: z.boolean(),
    outcome: z.enum(['open', 'took_part', 'not_took_part']),
    raised_person_id: Id,
    raised_person_name: ReadableErasable,
    /** ⛔ Set aside at the person it named. */
    stands: z.boolean(),
    waits_on: z.enum(['district_admin', 'super_admin']).nullable(),
    /** What the helpline reads out to the person found; `null` for a doubt that ended otherwise. */
    told_reason: DeciderNote.nullable(),
    people: z.array(InvestigatedPerson),
    steps: z.array(InvestigationStepView),
    can_decide: z.boolean(),
    /** The viewer may say whether ANOTHER entry is the person this finding named. */
    can_answer: z.boolean(),
    /** The viewer raised it, so somebody else must decide and answer. */
    viewer_raised_it: z.boolean(),
  })
  .strict();
export type NomineeInvestigationView = z.output<typeof NomineeInvestigationView>;

/** `GET …/nominee-investigation` (console), `…/nominee-investigation/helpline`, `…/nominee-investigation/trustee`. */
export const NomineeInvestigationResponse = z
  .object({
    claim_case_id: Id,
    claim_state: z.string(),
    /** The helpline's and the trustee's read: for the words of the call. `null` on the console (it shows the member itself). */
    member_name: ReadableErasable.nullable(),
    declaration_status: NomineeDeclarationStatus,
    /** Nobody stands because of a finding: a person who proves succession may be recorded. */
    nobody_left: z.boolean(),
    standing: z.array(StandingNominee),
    investigations: z.array(NomineeInvestigationView),
    /** What an approval would wait for now, or `null`. */
    wait: NomineeFindingWaitDetails.nullable(),
    /** The helpline may tell the other nominee now (H2): a finding stands and ⛔ review can still change it. */
    may_tell_the_other: z.boolean(),
    /** The last day for a review if the person is told TODAY: what the operator says on the call is what the record will hold. */
    review_ends_on_if_told_today: CalendarDate,
  })
  .strict();
export type NomineeInvestigationResponse = z.output<typeof NomineeInvestigationResponse>;

// ── The work-lists (N8) ─────────────────────────────────────────────────────────────────────────────

export const NomineeWorkKind = z.enum(['decide', 'identify', 'tell', 'review', 'find_successor', 'authorise', 'authorised']);
export type NomineeWorkKind = z.output<typeof NomineeWorkKind>;
export const NomineeWorkItem = z
  .object({
    kind: NomineeWorkKind,
    claim_case_id: Id,
    claim_state: z.string(),
    district: z.string().nullable(),
    since: Instant,
    /** The viewer had a part, so somebody else must act. The row stays listed: the claim still waits. */
    not_yours: z.boolean(),
    /** A trustee's row shown to somebody who is ⛔ a Trustee Panel member of this Pariwar (they may see that it waits, ⛔ do it). */
    not_panel: z.boolean(),
  })
  .strict();
export type NomineeWorkItem = z.output<typeof NomineeWorkItem>;
/** The page: the OLDEST waiting first, so what a smaller page leaves out is the least overdue. `truncated` says that something was left out. */
export const NOMINEE_WORK_MAX_LIMIT = 200;
export const NomineeWorkQuery = z.object({ limit: z.coerce.number().int().min(1).max(NOMINEE_WORK_MAX_LIMIT).default(NOMINEE_WORK_MAX_LIMIT) }).strict();
export type NomineeWorkQuery = z.output<typeof NomineeWorkQuery>;
/** `GET …/admin/nominee-work` — what waits for THIS viewer's offices. */
export const NomineeWorkResponse = z.object({ items: z.array(NomineeWorkItem), truncated: z.boolean() }).strict();
export type NomineeWorkResponse = z.output<typeof NomineeWorkResponse>;

// ── Proof of succession ─────────────────────────────────────────────────────────────────────────────

/** `POST …/admin/claims/:claimCaseId/succession`. The name is compared with the bank's by a person, so it is in English letters (`-227` cl. 9). */
export const SuccessionPersonRequest = z
  .object({
    succession_claim_id: Id,
    name: EnglishScriptName,
    mobile: MobileNumber,
    address: z.string().trim().min(1).max(500),
    relationship: NomineeRelationship,
    note: NoteIn.optional(),
    /** The helpline's own tick: this is ⛔ a person found to have taken part. `false` is refused with its reason. */
    not_a_person_found: z.boolean(),
  })
  .strict();
export type SuccessionPersonRequest = z.output<typeof SuccessionPersonRequest>;

/** `POST …/succession/:successionClaimId/gives-way`. */
export const SuccessionGivesWayRequest = z.object({ to_succession_claim_id: Id, basis: z.enum(['agrees', 'court_paper']), note: NoteIn }).strict();
export type SuccessionGivesWayRequest = z.output<typeof SuccessionGivesWayRequest>;

/** `POST …/succession/:successionClaimId/authorise` and `…/withdraw` — behind `SUCCESSION_DECISION_STEP_UP_CONTEXT`. */
export const SuccessionDecisionRequest = z.object({ note: NoteIn }).strict();
export type SuccessionDecisionRequest = z.output<typeof SuccessionDecisionRequest>;
/** `POST …/succession/:successionClaimId/decline` — with the one sentence the person hears (`-651` Q1 (b) A). */
export const SuccessionDeclineRequest = z.object({ note: NoteIn, told_missing: SpokenIn }).strict();
export type SuccessionDeclineRequest = z.output<typeof SuccessionDeclineRequest>;

export const SuccessionStatus = z.enum(['recorded', 'authorised', 'declined', 'withdrawn']);
/** Every succession write answers with this. ⛔ PII. */
export const SuccessionActResponse = z
  .object({ claim_case_id: Id, succession_claim_id: Id, status: SuccessionStatus, claims_to_approve_again: z.array(Id), replayed: z.boolean() })
  .strict();
export type SuccessionActResponse = z.output<typeof SuccessionActResponse>;

/** The files a paper may be. ⚠ LOCKSTEP with the domain's `SUCCESSION_PROOF_CONTENT_TYPES`. */
export const SUCCESSION_PROOF_MIME_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'application/pdf'];
export const SuccessionProofResponse = z.object({ proof_id: Id, replayed: z.boolean() }).strict();
export type SuccessionProofResponse = z.output<typeof SuccessionProofResponse>;

export const SuccessionPersonView = z
  .object({
    succession_claim_id: Id,
    /** `void` — a yes the nominees' later change ended: ⛔ counted, for good. */
    status: z.enum(['recorded', 'authorised', 'declined', 'withdrawn', 'void']),
    name: ReadableErasable,
    mobile: ReadableErasable,
    address: ReadableErasable,
    relationship: NomineeRelationship,
    /** The helpline's own note: `withheld` from everybody but a Trustee Panel member (AC9, *"Notes go only to those who decide"*). */
    note: DeciderNote.nullable(),
    recorded_by_display: z.string(),
    recorded_at: Instant,
    gives_way: z
      .object({ to_succession_claim_id: Id, basis: z.enum(['agrees', 'court_paper']), note: DeciderNote, by_display: z.string(), at: Instant })
      .strict()
      .nullable(),
    decision: z
      .object({
        by_display: z.string(),
        at: Instant,
        /** The trustee's OWN note: `withheld` from the helpline, always. */
        note: DeciderNote,
        /** A decline: the sentence the helpline reads out. */
        told_missing: ReadableErasable.nullable(),
      })
      .strict()
      .nullable(),
    withdrawal: z.object({ by_display: z.string(), at: Instant, note: DeciderNote }).strict().nullable(),
    papers: z.array(z.object({ proof_id: Id, content_type: z.string(), size_bytes: z.number().int(), uploaded_by_display: z.string(), uploaded_at: Instant }).strict()),
  })
  .strict();
export type SuccessionPersonView = z.output<typeof SuccessionPersonView>;

/** `GET …/admin/claims/:claimCaseId/succession` — the helpline's and the trustee's read of the same record. */
export const SuccessionResponse = z
  .object({
    claim_case_id: Id,
    claim_state: z.string(),
    /** A person may be recorded now. */
    can_record: z.boolean(),
    /** The viewer may decide (a trustee of this Pariwar with ⛔ part in the finding or its review). */
    can_decide: z.boolean(),
    /** The viewer is a trustee, but had a part. */
    viewer_had_a_part: z.boolean(),
    people: z.array(SuccessionPersonView),
  })
  .strict();
export type SuccessionResponse = z.output<typeof SuccessionResponse>;

/** `GET …/admin/claims/:claimCaseId/succession/papers/:proofId` — a short-lived link to ONE paper. Each opening is audited. */
export const SuccessionPaperResponse = z.object({ signed_url: z.string(), content_type: z.string(), expires_in_seconds: z.number().int() }).strict();
export type SuccessionPaperResponse = z.output<typeof SuccessionPaperResponse>;
