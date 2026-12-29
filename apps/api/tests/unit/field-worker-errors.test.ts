// The field-worker domain-error → HTTP mapping — Story 13.1 (AC8 (j); the "Errors and their HTTP mapping" table, API half).
//
// Row by row over EVERY row `mapFieldWorkerError` owns. The registration route's own rows (the 409 mobile / display-name /
// in-progress, the 400 key and validation, the 422s, the 503) are ALSO pinned over HTTP in
// `tests/integration/field-worker/registration*.spec.ts`; the rows ONLY A COMMAND can raise are pinned HERE — Story 13.1a's
// approval reaches six of them, Story 13.1c's move / suspend / reactivate / terminate the district and ended_on rows (their
// `lifecycle.spec.ts` pins them over HTTP); `reason_invalid` stays mapped but no route reaches it (each body's reason enum is a 400 first). Anything outside the table — a `FieldWorkerProjectorInputError`, a `FieldWorkerPersistError`,
// the door's programming errors, a plain Error, an `ApiError` — is rethrown UNCHANGED (the SAME instance). ⛔ PII in any message.

import { fieldWorker, FieldWorkerStateDirectWriteError } from '@twt/domain';
import { describe, expect, it } from 'vitest';
import { captureLogger } from '@twt/logger';

import { AdminDisplayNameMissingError, ApiError } from '../../src/http-errors.js';
import {
  AttributionCodeAllocationExhaustedError,
  AttributionCodeRequiresTransactionError,
  AttributionPariwarScopeMismatchError,
  FieldWorkerAlreadyHasAttributionCodeError,
} from '../../src/modules/field-worker/attribution-code-access.js';
import {
  FieldWorkerDecryptUnavailableError,
  FieldWorkerIdentityUnreadableError,
  codeNotAvailableError,
  mapFieldWorkerError,
  numberPreviouslyEndedError,
} from '../../src/modules/field-worker/errors.js';

const FW = '6ba7b810-9dad-41d1-80b4-00c04fd430c8';
const PID = '0f8fad5b-d9cb-469f-a165-70867728950e';

function thrown(err: unknown): unknown {
  try {
    mapFieldWorkerError(err);
  } catch (e) {
    return e;
  }
  throw new Error('mapFieldWorkerError returned');
}

const mapped = (err: unknown): ApiError => {
  const e = thrown(err);
  expect(e).toBeInstanceOf(ApiError);
  return e as ApiError;
};

describe('mapFieldWorkerError — the registration route’s rows', () => {
  it.each([
    ['FieldWorkerMobileAlreadyRegisteredError', new fieldWorker.FieldWorkerMobileAlreadyRegisteredError(PID), 409, 'field_worker.mobile_already_registered'],
    ['FieldWorkerDistrictUnknownError', new fieldWorker.FieldWorkerDistrictUnknownError(PID), 422, 'field_worker.district_unknown'],
    ['AttributionCodeAllocationExhaustedError (the door’s class)', new AttributionCodeAllocationExhaustedError(PID, 8), 503, 'field_worker.code_allocation_exhausted'],
  ])('%s ⇒ %i %s', (_n, err, status, code) => {
    const e = mapped(err);
    expect([e.statusCode, e.code]).toEqual([status, code]);
  });

  it('an ApiError passes THROUGH unchanged — AdminDisplayNameMissingError stays 409 admin.display_name_missing', () => {
    const err = new AdminDisplayNameMissingError(FW);
    expect(thrown(err)).toBe(err);
    expect([err.statusCode, err.code]).toEqual([409, 'admin.display_name_missing']);
  });
});

// Story 13.1a — the approval route REACHES illegal transition, the two KYC rows, not found, stream conflict and authorization stale
// (the last also from the reads, `-447` item 1). Story 13.1c (AD6) — the lifecycle routes reach illegal transition, not found,
// stream conflict, district unchanged, authorization stale (a stale source or target) and ended_on invalid; `district_unknown` is a
// move's (the row above). STILL UNREACHABLE through a route: `reason_invalid` (each act's body schema refuses another reason with
// 400 `request.validation` before the hooks run) and `already_exists` (the server mints the id).
describe('mapFieldWorkerError — the rows a COMMAND raises (the approval and the 13.1c lifecycle routes reach all but reason_invalid and already_exists)', () => {
  it.each([
    ['FieldWorkerIllegalTransitionError', new fieldWorker.FieldWorkerIllegalTransitionError(FW, 'terminated', 'field_worker.activated'), 409, 'field_worker.illegal_transition'],
    ['FieldWorkerKycAlreadyCompletedError', new fieldWorker.FieldWorkerKycAlreadyCompletedError(FW), 409, 'field_worker.kyc_already_completed'],
    ['FieldWorkerKycNotCompletedError', new fieldWorker.FieldWorkerKycNotCompletedError(FW), 409, 'field_worker.kyc_not_completed'],
    ['FieldWorkerReasonInvalidError', new fieldWorker.FieldWorkerReasonInvalidError('field_worker.suspended', 'bogus'), 422, 'field_worker.reason_invalid'],
    ['FieldWorkerGenesisMissingError', new fieldWorker.FieldWorkerGenesisMissingError(FW), 404, 'field_worker.not_found'],
    ['FieldWorkerGenesisAlreadyExistsError', new fieldWorker.FieldWorkerGenesisAlreadyExistsError(FW), 409, 'field_worker.already_exists'],
    ['FieldWorkerStreamConcurrencyError', new fieldWorker.FieldWorkerStreamConcurrencyError(FW, 4), 409, 'field_worker.stream_conflict'],
    ['FieldWorkerDistrictUnchangedError', new fieldWorker.FieldWorkerDistrictUnchangedError(FW), 409, 'field_worker.district_unchanged'],
    ['FieldWorkerAuthorizationStaleError', new fieldWorker.FieldWorkerAuthorizationStaleError(FW, 'Patna'), 409, 'field_worker.authorization_stale'],
    ['FieldWorkerEndedOnInvalidError', new fieldWorker.FieldWorkerEndedOnInvalidError(FW, 'in_future'), 422, 'field_worker.ended_on_invalid'],
  ])('%s ⇒ %i %s', (_n, err, status, code) => {
    const e = mapped(err);
    expect([e.statusCode, e.code]).toEqual([status, code]);
  });

  it('FieldWorkerStateDirectWriteError ⇒ 500 with its code, logged by code only', () => {
    const cap = captureLogger();
    const restore = cap.install();
    try {
      const e = mapped(new FieldWorkerStateDirectWriteError('field_workers direct write rejected — attempted UPDATE of field worker x'));
      expect([e.statusCode, e.code]).toEqual([500, 'field_worker.state_direct_write_rejected']);
      expect(cap.lines().filter((l) => l.level === 50)).toHaveLength(1);
    } finally {
      restore();
    }
  });
});

describe('mapFieldWorkerError — Story 13.1a’s own rows (the "Errors" table)', () => {
  it('FieldWorkerCursorInvalidError ⇒ 400 field_worker.cursor_invalid (the reason, ⛔ the cursor, in the message)', () => {
    const e = mapped(new fieldWorker.FieldWorkerCursorInvalidError('keys'));
    expect([e.statusCode, e.code]).toEqual([400, 'field_worker.cursor_invalid']);
  });

  it.each([
    ['an unparseable envelope', 'envelope' as const],
    ['an envelope the key service refused (`-449`)', 'key_rejected' as const],
    ['a tampered envelope (AES-GCM authentication failed — review R8)', 'authentication' as const],
  ])('FieldWorkerIdentityUnreadableError (%s) ⇒ 500 field_worker.identity_unreadable — retry never helps; logged by stage only', (_n, stage) => {
    const cap = captureLogger();
    const restore = cap.install();
    try {
      const e = mapped(new FieldWorkerIdentityUnreadableError(stage));
      expect([e.statusCode, e.code]).toEqual([500, 'field_worker.identity_unreadable']);
      expect(e.message).toMatch(/Do not approve/);
      expect(cap.lines().filter((l) => l.level === 50).map((l) => l['stage'])).toEqual([stage]);
    } finally {
      restore();
    }
  });

  it('FieldWorkerDecryptUnavailableError ⇒ 503 field_worker.decrypt_unavailable — retry helps', () => {
    const e = mapped(new FieldWorkerDecryptUnavailableError());
    expect([e.statusCode, e.code]).toEqual([503, 'field_worker.decrypt_unavailable']);
    expect(e.message).toMatch(/try again/);
  });

  it('codeNotAvailableError ⇒ 409 field_worker.code_not_available with details.current_state, passed THROUGH unchanged', () => {
    const err = codeNotAvailableError('suspended');
    expect(thrown(err)).toBe(err);
    expect([err.statusCode, err.code, err.details]).toEqual([409, 'field_worker.code_not_available', { current_state: 'suspended' }]);
  });
});

describe('mapFieldWorkerError — everything else is rethrown UNCHANGED (500 through the central mapper)', () => {
  it.each([
    ['FieldWorkerProjectorInputError', new fieldWorker.FieldWorkerProjectorInputError('[x] bad')],
    ['FieldWorkerPersistError', new fieldWorker.FieldWorkerPersistError(FW, new Error('boom'))],
    ['FieldWorkerCaptureNotFoundError', new fieldWorker.FieldWorkerCaptureNotFoundError(PID, FW)],
    ['FieldWorkerAlreadyHasAttributionCodeError (door)', new FieldWorkerAlreadyHasAttributionCodeError(PID, FW as never)],
    ['AttributionPariwarScopeMismatchError (door)', new AttributionPariwarScopeMismatchError(PID, FW)],
    ['AttributionCodeRequiresTransactionError (door)', new AttributionCodeRequiresTransactionError('not_a_client')],
    ['a plain Error (a KMS failure)', new Error('KMS unavailable')],
  ])('%s', (_n, err) => {
    expect(thrown(err)).toBe(err);
  });
});

// Story 13.1d (AD3, AD6) — the move request's rows. ⛔ A name in any message: ids, states and codes only.
describe('mapFieldWorkerError — Story 13.1d, the move request', () => {
  const MR = '9b2c1d4e-5f60-4a71-8b92-a3b4c5d6e7f8';
  it.each([
    ['FieldWorkerMoveRequestOpenError', new fieldWorker.FieldWorkerMoveRequestOpenError(FW), 409, 'field_worker.move_request_open'],
    ['FieldWorkerMoveRequestNotOpenError', new fieldWorker.FieldWorkerMoveRequestNotOpenError(MR, 'refused'), 409, 'field_worker.move_request_not_open'],
    ['FieldWorkerMoveRequestSameOfficerError', new fieldWorker.FieldWorkerMoveRequestSameOfficerError(MR), 409, 'field_worker.move_request_same_officer'],
    ['FieldWorkerMoveRequestNotOpenerError', new fieldWorker.FieldWorkerMoveRequestNotOpenerError(MR), 409, 'field_worker.move_request_not_opener'],
    ['FieldWorkerMoveRequestMissingError', new fieldWorker.FieldWorkerMoveRequestMissingError(MR), 404, 'field_worker.move_request_not_found'],
    ['FieldWorkerMoveRequestStreamConcurrencyError', new fieldWorker.FieldWorkerMoveRequestStreamConcurrencyError(MR, 2), 409, 'field_worker.stream_conflict'],
  ])('%s ⇒ %i %s', (_n, err, status, code) => {
    const e = mapped(err);
    expect([e.statusCode, e.code]).toEqual([status, code]);
  });

  it('not_open carries the request’s state in its details; a persist error is rethrown unchanged (500 centrally)', () => {
    expect(mapped(new fieldWorker.FieldWorkerMoveRequestNotOpenError(MR, 'superseded')).details).toEqual({ state: 'superseded' });
    const persist = new fieldWorker.FieldWorkerMoveRequestPersistError(MR, new Error('x'));
    expect(thrown(persist)).toBe(persist);
  });
});

// Story 13.3d (`2026-12-07-559` (ii) / (iv); AC4–AC6; TR2, I4) — ONE code for registration, undo and allowed appeal: 409 (⛔ 403, which the
// console shows as "no access"), the officer's ratified English line, no `details`, nothing naming a worker, a Pariwar or a state.
describe('mapFieldWorkerError — Story 13.3d, a member’s number', () => {
  it('FieldWorkerNumberBelongsToMemberError ⇒ 409 field_worker.number_belongs_to_member, the ratified line, no details', () => {
    const e = mapped(new fieldWorker.FieldWorkerNumberBelongsToMemberError());
    expect([e.statusCode, e.code]).toEqual([409, 'field_worker.number_belongs_to_member']);
    expect(e.message).toBe('This mobile number belongs to a member. Please register the field worker with a different mobile number.');
    expect(e.details).toBeUndefined();
  });
});

// Story 13.1f (the "Errors" table; `-465` Q6 B) — the undo, the appeal and the link. Code review round 2, R2C-9: Task 5.1 was checked and this file
// was untouched, so a dropped row answered 500 and nothing went red. ⛔ An id, a hearer or a name in any message: ids, states and codes only.
describe('mapFieldWorkerError — Story 13.1f, the undo, the appeal and the link', () => {
  const AP = 'c3d4e5f6-0718-4293-a4b5-c6d7e8f90a1b';
  it.each([
    ['FieldWorkerStateChangedError (R2A-2: an End from a screen that is out of date)', 409, 'field_worker.state_changed', new fieldWorker.FieldWorkerStateChangedError(FW, 4)],
    ['FieldWorkerEndingChangedError', 409, 'field_worker.ending_changed', new fieldWorker.FieldWorkerEndingChangedError(FW, 3)],
    ['FieldWorkerNumberRegisteredAgainError', 409, 'field_worker.number_registered_again', new fieldWorker.FieldWorkerNumberRegisteredAgainError(FW)],
    ['FieldWorkerAppealRefusedByPanelError (`-465` Q6 B)', 409, 'field_worker.appeal_refused_by_panel', new fieldWorker.FieldWorkerAppealRefusedByPanelError(FW, 3)],
    ['FieldWorkerLinkInvalidError', 422, 'field_worker.link_invalid', new fieldWorker.FieldWorkerLinkInvalidError(FW)],
    ['FieldWorkerAppealOpenError', 409, 'field_worker.appeal_open', new fieldWorker.FieldWorkerAppealOpenError(FW)],
    ['FieldWorkerAppealAlreadyDecidedError', 409, 'field_worker.appeal_already_decided', new fieldWorker.FieldWorkerAppealAlreadyDecidedError(FW, 3)],
    ['FieldWorkerAppealNotOpenError', 409, 'field_worker.appeal_not_open', new fieldWorker.FieldWorkerAppealNotOpenError(AP, 'refused')],
    ['FieldWorkerAppealWrongHearerError', 409, 'field_worker.appeal_wrong_hearer', new fieldWorker.FieldWorkerAppealWrongHearerError(FW, 'trustee_panel')],
    ['FieldWorkerAppealDeciderIsEnderError', 409, 'field_worker.appeal_decider_is_ender', new fieldWorker.FieldWorkerAppealDeciderIsEnderError(AP)],
    ['FieldWorkerAppealDateInvalidError (malformed)', 422, 'field_worker.appeal_date_invalid', new fieldWorker.FieldWorkerAppealDateInvalidError('received_on', 'missing_or_malformed')],
    ['FieldWorkerAppealDateInvalidError (a bound)', 422, 'field_worker.appeal_date_invalid', new fieldWorker.FieldWorkerAppealDateInvalidError('decided_on', 'before_received')],
    ['FieldWorkerAppealMissingError (a lost race only - the gate answers 403 first)', 404, 'field_worker.appeal_not_found', new fieldWorker.FieldWorkerAppealMissingError(AP)],
    ['FieldWorkerAppealStreamConcurrencyError', 409, 'field_worker.stream_conflict', new fieldWorker.FieldWorkerAppealStreamConcurrencyError(AP, 2)],
  ])('%s ⇒ %i %s', (_n, status, code, err) => {
    const e = mapped(err);
    expect([e.statusCode, e.code]).toEqual([status, code]);
    for (const leak of [FW, AP, 'trustee_panel']) expect(e.message, `${code} leaks ${leak}`).not.toContain(leak);
  });

  // Story 13.3e — the new code, and the re-worded `appeal_already_decided` line (TR8: an ALLOWED appeal waiting for a number counts too).
  it('Story 13.3e: FieldWorkerNewNumberNotAwaitedError ⇒ 409 field_worker.new_number_not_awaited (no id); appeal_already_decided no longer says "refused"', () => {
    const e = mapped(new fieldWorker.FieldWorkerNewNumberNotAwaitedError(FW));
    expect([e.statusCode, e.code, e.details]).toEqual([409, 'field_worker.new_number_not_awaited', undefined]);
    expect(e.message).not.toContain(FW);
    const d = mapped(new fieldWorker.FieldWorkerAppealAlreadyDecidedError(FW, 3));
    expect(d.message).toBe('An appeal against this ending has already been heard');
    expect(d.message).not.toMatch(/refused/);
  });

  it('appeal_not_open carries the appeal’s state in its details - the one row that does; appeal_open carries none', () => {
    expect(mapped(new fieldWorker.FieldWorkerAppealNotOpenError(AP, 'superseded')).details).toEqual({ state: 'superseded' });
    expect(mapped(new fieldWorker.FieldWorkerAppealOpenError(FW)).details).toBeUndefined();
  });

  it('numberPreviouslyEndedError is the handler’s own ApiError: 409 with the ended records (id, date, reason) and nothing else, passed THROUGH the mapper unchanged', () => {
    const endings = [{ field_worker_id: FW, ended_on: '2026-11-01', reason_code: 'left_voluntarily' }];
    const err = numberPreviouslyEndedError(endings);
    expect(thrown(err)).toBe(err);
    expect([err.statusCode, err.code, err.details]).toEqual([409, 'field_worker.number_previously_ended', { previous_endings: endings }]);
    expect(err.message).not.toContain(FW);
  });
});

// Story 13.6a (Task 3.4; AC2, AC3, AC8, AC11) — the worker's two acts and the officers' answer and number. The messages carry ⛔ a person (I5).
describe('mapFieldWorkerError — "Cannot reach this person"', () => {
  it.each([
    ['not theirs', new fieldWorker.FieldWorkerReachPersonNotFoundError(), 404, 'field_worker.person_not_found'],
    ['may not be marked', new fieldWorker.FieldWorkerReachCheckNotAllowedError(), 409, 'field_worker.reach_check_not_allowed'],
    ['already open', new fieldWorker.FieldWorkerReachCheckAlreadyOpenError(), 409, 'field_worker.reach_check_already_open'],
    ['the limit', new fieldWorker.FieldWorkerReachCheckLimitError(25), 422, 'field_worker.reach_check_limit'],
    ['already closed', new fieldWorker.FieldWorkerReachCheckAlreadyClosedError(), 409, 'field_worker.reach_check_already_closed'],
    ['not on the list', new fieldWorker.FieldWorkerReachCheckNotFoundError(FW), 404, 'field_worker.reach_check_not_found'],
  ])('%s ⇒ its status and code; ⛔ an id in the message', (_n, err, status, code) => {
    const e = mapped(err);
    expect([e.statusCode, e.code]).toEqual([status, code]);
    expect(e.message).not.toContain(FW);
  });

  it('the worker’s "not active" is ⛔ mapped here: the worker’s own route answers it with the app’s neutral line', () => {
    const err = new fieldWorker.FieldWorkerReachWorkerNotActiveError(FW);
    expect(thrown(err)).toBe(err);
  });
});
