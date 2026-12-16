// Disaster-window refusals — Story 14.1 (Decision `2026-12-15-594`; AC1, AC2, DL6, DL8).
//
// Each is a DOMAIN error the API module's OWN translator maps to a 4xx (⛔ registered in the shared error-mapping
// middleware — AC2 / AC8 (ii)). The handler runs the refusal checks as PRE-CHECKS before the compensating-audit wrapper,
// so a refused act writes ⛔ chain line (DL8); the write paths re-check under the Pariwar lock (a race then compensates).

/** A field outside DL6's ranges (cap 1–500, duration 1–12 months, label 3–120, reason 10–2000, effective_from window). → 400 `disaster_window.invalid` */
export class DisasterWindowInvalidError extends Error {
  public readonly name = 'DisasterWindowInvalidError';
  public constructor(
    public readonly field: string,
    public readonly detail: string,
  ) {
    super(`[disaster-window] ${field}: ${detail}`);
  }
}

/** The window id is not in this Pariwar (or does not exist). → 404 */
export class DisasterWindowNotFoundError extends Error {
  public readonly name = 'DisasterWindowNotFoundError';
  public constructor(public readonly windowId: string) {
    super(`[disaster-window] window ${windowId} not found`);
  }
}

/** A propose while another proposal is pending (DL6: at most one pending per Pariwar). → 409 */
export class DisasterWindowPendingExistsError extends Error {
  public readonly name = 'DisasterWindowPendingExistsError';
  public constructor(public readonly pendingWindowId: string) {
    super(`[disaster-window] a proposal is already pending (${pendingWindowId}) — confirm or withdraw it first`);
  }
}

/** Confirm / withdraw on a window that is not pending (already active, withdrawn or ended). → 409 */
export class DisasterWindowNotPendingError extends Error {
  public readonly name = 'DisasterWindowNotPendingError';
  public constructor(public readonly windowId: string) {
    super(`[disaster-window] window ${windowId} is not a pending proposal`);
  }
}

/** Confirm on a proposal older than 7 days (DL6) — it can no longer be confirmed; propose again. → 409 */
export class DisasterWindowProposalStaleError extends Error {
  public readonly name = 'DisasterWindowProposalStaleError';
  public constructor(public readonly windowId: string) {
    super(`[disaster-window] proposal ${windowId} is more than 7 days old and can no longer be confirmed`);
  }
}

/** Confirm by the account that proposed (N4 — two DIFFERENT accounts; the DB unique is the backstop). → 409 */
export class DisasterWindowSameSignerError extends Error {
  public readonly name = 'DisasterWindowSameSignerError';
  public constructor(public readonly windowId: string) {
    super(`[disaster-window] window ${windowId} must be confirmed by a different account from the one that proposed it`);
  }
}

/** End on a window that was never activated (a pending one is WITHDRAWN, ⛔ ended). → 409 */
export class DisasterWindowNotActiveError extends Error {
  public readonly name = 'DisasterWindowNotActiveError';
  public constructor(public readonly windowId: string) {
    super(`[disaster-window] window ${windowId} is not an activated window`);
  }
}

/** End on a window whose end is already set — already ended, or scheduled to end (a supersession) (DL6). → 409 */
export class DisasterWindowAlreadyEndedError extends Error {
  public readonly name = 'DisasterWindowAlreadyEndedError';
  public constructor(
    public readonly windowId: string,
    public readonly endedAt: Date,
  ) {
    super(`[disaster-window] window ${windowId} already ends at ${endedAt.toISOString()}`);
  }
}

/** The signer's `users.display_name` is missing — the R5 snapshot fails closed (⛔ fallback). → 409 (the handler's own) */
export class DisasterWindowSignerDisplayMissingError extends Error {
  public readonly name = 'DisasterWindowSignerDisplayMissingError';
  public constructor(public readonly actorId: string) {
    super(`[disaster-window] actor ${actorId} has no display name — set one before signing`);
  }
}
