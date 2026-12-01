// The member offer routes' answers — Story 12.3 (Task 5; Decision `2026-12-01-538` QE7, QE10, QE13).
//
// ⭐ ONE refusal for every "you may not use this offer" reason (QE7): not found, not offerable, outside the window, no places, not in
// the audience, and EVERY standing stop (frozen, death reported, left, removed, erased) answer the SAME 404 body. A per-reason code
// would tell a frozen member's phone that it is frozen ([[feedback_withholding_must_be_uniform]]).
//
// ⭐ QE13 — no log line pairs a member with an offer. Every handler maps the typed errors here; anything else is logged as
// `{ route, error: <class name> }` by the handler and replaced by {@link OffersInternalError}, which carries NO cause and no message
// parameters — so the global error mapper's whole-`err` log never sees a driver error with `moduleId` / `memberId` bound (G15).

import { MEMBER_OFFERS_ERROR_CODES as CODES } from '@twt/contracts';
import { marketplace } from '@twt/domain';

import { ApiError, BadRequestError, ConflictError, NotFoundError } from '../../http-errors.js';

/** The one refusal. ⛔ A detail, ⛔ a reason. */
export const offerNotFound = (): ApiError => new NotFoundError('This offer is not available', CODES.offerNotFound);
export const routeMismatch = (): ApiError => new ConflictError('This offer does not work this way', CODES.offerRouteMismatch);
export const interestAlreadyShown = (): ApiError => new ConflictError('Interest was already shown in this offer', CODES.interestAlreadyShown);
export const detailsChanged = (): ApiError => new ConflictError('The details changed — reload the form', CODES.detailsChanged);
export const offerBusy = (): ApiError => new ApiError(503, CODES.offerBusy, 'The offer is busy — try again');
export const cursorInvalid = (): ApiError => new BadRequestError('The page cursor is not valid', CODES.cursorInvalid);
export const idempotencyKeyRequired = (): ApiError => new BadRequestError('An Idempotency-Key header is required', CODES.idempotencyKeyRequired);
export const idempotencyInProgress = (): ApiError =>
  new ConflictError('A request with this Idempotency-Key is already in progress — please wait and retry', CODES.idempotencyInProgress);
export const languageNotExpected = (): ApiError =>
  new BadRequestError('preferred_language is accepted only when the form asks for it', 'request.validation_failed');
export const languageRequired = (): ApiError => new BadRequestError('preferred_language is required', 'request.validation_failed');

/** QE13 — the 500 a member route answers for anything unmapped: ⛔ cause, ⛔ ids, ⛔ parameters. */
export class OffersInternalError extends ApiError {
  public constructor() {
    super(500, 'module.offers_internal', 'Something went wrong');
  }
}

/**
 * Map an error a lead command can throw (QE5 step 3 / 6). The offerable refusals (`not_active`, `outside_window`, `slots_exhausted`) and
 * `not_found` are the ONE 404; `already_submitted` is 409; a `partner_form` offer is 409; a stream drift past the command's own three
 * attempts is 503 (QE10 — ⛔ an outer retry). `null` ⇒ not a lead error (the caller decides).
 */
export function mapLeadCommandError(err: unknown): ApiError | null {
  if (err instanceof ApiError) return err;
  if (
    err instanceof marketplace.ModuleNotActiveError ||
    err instanceof marketplace.ModuleOutsideWindowError ||
    err instanceof marketplace.ModuleSlotsExhaustedError ||
    err instanceof marketplace.ModuleGenesisMissingError
  ) {
    return offerNotFound();
  }
  if (err instanceof marketplace.ModuleLeadAlreadySubmittedError) return interestAlreadyShown();
  if (err instanceof marketplace.ModuleLeadRouteRefusedError) return routeMismatch();
  if (err instanceof marketplace.ModuleStreamConcurrencyError) return offerBusy();
  return null;
}

/** Map a `checkModuleLeadAllowed` refusal (QE5's table). `duplicate_lead` cannot arise for a module-scoped derived id ⇒ internal. */
export function mapLeadRefusal(refusal: marketplace.ModuleLeadRefusal): ApiError {
  switch (refusal) {
    case 'already_submitted':
      return interestAlreadyShown();
    case 'partner_form_route':
      return routeMismatch();
    case 'not_found':
    case 'not_active':
    case 'outside_window':
    case 'slots_exhausted':
      return offerNotFound();
    case 'duplicate_lead':
      return new OffersInternalError();
  }
}
