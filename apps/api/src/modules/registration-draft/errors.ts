// Story 13.9 — the refusals of a registration draft and their HTTP answers (the story's "Errors" table). One mapper for the worker's routes, the
// person's and the officer's. ⭐ `number_unavailable` has ONE body whatever the reason (I13; `2026-12-29-709` Q1 A). ⛔ A name, a number or an id.

import { fieldWorker, registrationDraft as drafts } from '@twt/domain';
import { getLogger } from '@twt/logger';

import { ApiError } from '../../http-errors.js';
import { notActiveError } from '../auth/field-worker/field-worker-auth.service.js';

/** Map a domain refusal to its transport error and THROW it; rethrow anything else unchanged. ⛔ Returns. */
export function mapDraftError(err: unknown): never {
  if (err instanceof ApiError) throw err;
  if (err instanceof drafts.RegistrationDraftWorkerNotActiveError) throw notActiveError();
  if (err instanceof drafts.RegistrationDraftNotFoundError) throw new ApiError(404, 'registration_draft.not_found', 'This registration was not found');
  if (err instanceof drafts.RegistrationDraftAlreadyAcceptedError) {
    throw new ApiError(409, 'registration_draft.already_accepted', 'The person is finishing this registration themselves');
  }
  if (err instanceof drafts.RegistrationDraftLimitReachedError) {
    throw new ApiError(429, 'registration_draft.limit_reached', 'You have started as many registrations as you can for now');
  }
  if (err instanceof drafts.RegistrationDraftNumberUnavailableError) {
    throw new ApiError(409, 'registration_draft.number_unavailable', 'A registration cannot be started for this number');
  }
  if (err instanceof drafts.RegistrationDraftNotStoppedError) {
    throw new ApiError(409, 'registration_draft.not_stopped', 'This registration has changed. Look at it again');
  }
  // Two starts at once by one worker for one number: the same request works a moment later.
  if (err instanceof drafts.RegistrationDraftChangedMeanwhileError) {
    throw new ApiError(409, 'registration_draft.changed_meanwhile', 'This registration has just changed. Please try again');
  }
  if (err instanceof fieldWorker.FieldWorkerCursorInvalidError) {
    throw new ApiError(400, 'field_worker.cursor_invalid', 'The list position is not valid — start the list again');
  }
  if (err instanceof drafts.RegistrationDraftDecryptUnavailableError || err instanceof fieldWorker.FieldWorkerDecryptUnavailableError) {
    throw new ApiError(503, 'registration_draft.decrypt_unavailable', 'This cannot be read just now. Please try again shortly');
  }
  if (err instanceof drafts.RegistrationDraftUnreadableError || err instanceof fieldWorker.FieldWorkerIdentityUnreadableError) {
    // An integrity incident, meant to be loud; by class and stage only.
    getLogger().error({ component: 'registration-draft', error: err.name, stage: err.stage }, 'a stored value could not be read');
    throw new ApiError(500, 'registration_draft.unreadable', 'A stored value cannot be read. Tell the maintainer.');
  }
  throw err;
}
