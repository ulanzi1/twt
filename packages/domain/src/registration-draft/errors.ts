// Story 13.9 — the refusals of a registration draft. Each names a rule, ⛔ a person: no mobile, name or hash in a message (I12).

/** The worker is not `active` under the row lock ⇒ 403 `field_worker.not_active` (the guard's own body). */
export class RegistrationDraftWorkerNotActiveError extends Error {
  public readonly name = 'RegistrationDraftWorkerNotActiveError';
}

/** Not this worker's, gone, expired, stopped (on a save), or never existed ⇒ 404, one answer for all (I6). */
export class RegistrationDraftNotFoundError extends Error {
  public readonly name = 'RegistrationDraftNotFoundError';
}

/** The person has pressed Continue, or is past signing up ⇒ 409. */
export class RegistrationDraftAlreadyAcceptedError extends Error {
  public readonly name = 'RegistrationDraftAlreadyAcceptedError';
}

/** The worker is at a cap (QE7) ⇒ 429. Chosen BEFORE anything about the number (AC2). */
export class RegistrationDraftLimitReachedError extends Error {
  public readonly name = 'RegistrationDraftLimitReachedError';
}

/** The number cannot be used ⇒ 409. ⛔ The cause, anywhere: one error, one body (I13; `-709` Q1 A). */
export class RegistrationDraftNumberUnavailableError extends Error {
  public readonly name = 'RegistrationDraftNumberUnavailableError';
}

/** "Join by myself" on a draft that is not stopped (the worker re-opened it meanwhile) ⇒ 409: the app reads the draft again. */
export class RegistrationDraftNotStoppedError extends Error {
  public readonly name = 'RegistrationDraftNotStoppedError';
}

/** A stored value cannot be read: `envelope`, `key_rejected` or `authentication`. A retry never helps. */
export class RegistrationDraftUnreadableError extends Error {
  public readonly name = 'RegistrationDraftUnreadableError';
  public constructor(public readonly stage: 'envelope' | 'key_rejected' | 'authentication') {
    super(`a registration draft value could not be read (${stage})`);
  }
}

/** The key service could not be reached. A retry helps. */
export class RegistrationDraftDecryptUnavailableError extends Error {
  public readonly name = 'RegistrationDraftDecryptUnavailableError';
}

/**
 * The worker's own draft for this number changed between the API's look at it and the lock (two starts at once): the typed name is sealed for
 * another draft's id ⇒ 409, try again. ⛔ Sealing it here: that would hold the locks across a key-service call (TR13).
 */
export class RegistrationDraftChangedMeanwhileError extends Error {
  public readonly name = 'RegistrationDraftChangedMeanwhileError';
}
