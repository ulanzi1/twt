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

// ── Story 14.1a (PQ4 B — Decision `-595` item 5; `-597`; author-commit `-598` DL1–DL11) ─────────────────────────────────────
// Each is a pre-check refusal (a refused act writes ⛔ chain line) re-run under the Pariwar window lock; the DB triggers of 0240 are
// the backstop (their 23000s are mapped by the API translator by their fixed messages).

/** A recorded-decision field outside its range (reference 1–64, cap 1–500, the period, summary / revoke reason 10–2000). → 400 `disaster_decision.invalid` */
export class DisasterDecisionInvalidError extends Error {
  public readonly name = 'DisasterDecisionInvalidError';
  public constructor(
    public readonly field: string,
    public readonly detail: string,
  ) {
    super(`[disaster-decision] ${field}: ${detail}`);
  }
}

/** The decision id is not in this Pariwar (or does not exist). → 404 */
export class DisasterDecisionNotFoundError extends Error {
  public readonly name = 'DisasterDecisionNotFoundError';
  public constructor(public readonly decisionId: string) {
    super(`[disaster-decision] decision ${decisionId} not found`);
  }
}

/** The actor holds no `trustee_panel` grant at this Pariwar (DL2 "D-two" — a `super_admin` grant alone does not). → 409 */
export class DisasterDecisionNotTrusteeError extends Error {
  public readonly name = 'DisasterDecisionNotTrusteeError';
  public constructor(public readonly actorId: string) {
    super(`[disaster-decision] actor ${actorId} holds no Trustee Panel grant at this Pariwar`);
  }
}

/** The recorder tries to confirm their own decision (DL2 D-two — a DIFFERENT trustee account confirms; a DB CHECK behind it). → 409 */
export class DisasterDecisionSelfConfirmError extends Error {
  public readonly name = 'DisasterDecisionSelfConfirmError';
  public constructor(public readonly decisionId: string) {
    super(`[disaster-decision] decision ${decisionId} must be confirmed by a different trustee from the one who recorded it`);
  }
}

/** A pending decision older than 7 days can no longer be confirmed — record it again. → 409 */
export class DisasterDecisionStaleError extends Error {
  public readonly name = 'DisasterDecisionStaleError';
  public constructor(public readonly decisionId: string) {
    super(`[disaster-decision] decision ${decisionId} was recorded more than 7 days ago and can no longer be confirmed`);
  }
}

/** Confirm / withdraw on a decision that is not pending (already confirmed or withdrawn). → 409 */
export class DisasterDecisionNotPendingError extends Error {
  public readonly name = 'DisasterDecisionNotPendingError';
  public constructor(public readonly decisionId: string) {
    super(`[disaster-decision] decision ${decisionId} is not waiting for confirmation`);
  }
}

/** Revoke on a decision that is not confirmed, or already revoked. → 409 */
export class DisasterDecisionNotRevocableError extends Error {
  public readonly name = 'DisasterDecisionNotRevocableError';
  public constructor(public readonly decisionId: string) {
    super(`[disaster-decision] decision ${decisionId} is not a confirmed, un-revoked decision`);
  }
}

/** The Panel's reference is already recorded at this Pariwar (a partial UNIQUE (pariwar_id, decision_ref) WHERE not withdrawn, pre-checked — ⛔ a raw 23505). → 409 */
export class DisasterDecisionDuplicateRefError extends Error {
  public readonly name = 'DisasterDecisionDuplicateRefError';
  public constructor(public readonly decisionRef: string) {
    super(`[disaster-decision] a decision with reference "${decisionRef}" is already recorded at this Pariwar`);
  }
}

/** The window's decision is not LIVE at the act (missing, unconfirmed, withdrawn, revoked, outside its period). → 409 `disaster_decision.not_live` */
export class DisasterWindowDecisionNotLiveError extends Error {
  public readonly name = 'DisasterWindowDecisionNotLiveError';
  public constructor(public readonly decisionId: string | null) {
    super(`[disaster-window] decision ${decisionId ?? '(none)'} is not a live recorded Panel decision of this Pariwar`);
  }
}

/** The account that recorded or confirmed the decision tries to sign a window resting on it (N3). → 409 */
export class DisasterWindowRecorderCannotSignError extends Error {
  public readonly name = 'DisasterWindowRecorderCannotSignError';
  public constructor(public readonly decisionId: string) {
    super(`[disaster-window] the account that recorded or confirmed decision ${decisionId} cannot sign a window resting on it`);
  }
}

/** The window's cap is above the decision's (the Panel bounds the number — DL1). → 409 */
export class DisasterWindowCapExceedsDecisionError extends Error {
  public readonly name = 'DisasterWindowCapExceedsDecisionError';
  public constructor(
    public readonly decisionId: string,
    public readonly decisionCap: number,
  ) {
    super(`[disaster-window] the cap is above decision ${decisionId}'s ${decisionCap} families a month`);
  }
}

/** The window would run past its decision's `valid_until` (DL10). → 409 */
export class DisasterWindowOutlastsDecisionError extends Error {
  public readonly name = 'DisasterWindowOutlastsDecisionError';
  public constructor(
    public readonly decisionId: string,
    public readonly validUntil: Date,
  ) {
    super(`[disaster-window] the window would end after decision ${decisionId} does (${validUntil.toISOString()})`);
  }
}

/** The decision already rests another (non-withdrawn) window — one decision, one window (DL10 B). → 409 */
export class DisasterWindowDecisionAlreadyUsedError extends Error {
  public readonly name = 'DisasterWindowDecisionAlreadyUsedError';
  public constructor(public readonly decisionId: string) {
    super(`[disaster-window] decision ${decisionId} already rests another window`);
  }
}

/** The signer holds no `pariwar_admin` grant at this Pariwar (DL11 A — a `super_admin` grant alone signs nothing). → 409 */
export class DisasterWindowSignerNotPariwarAdminError extends Error {
  public readonly name = 'DisasterWindowSignerNotPariwarAdminError';
  public constructor(public readonly actorId: string) {
    super(`[disaster-window] actor ${actorId} holds no Pariwar Admin grant at this Pariwar`);
  }
}

/** The end proposal id is not in this Pariwar (or does not exist). → 404 */
export class DisasterWindowEndProposalNotFoundError extends Error {
  public readonly name = 'DisasterWindowEndProposalNotFoundError';
  public constructor(public readonly proposalId: string) {
    super(`[disaster-window] end proposal ${proposalId} not found`);
  }
}

/** A propose-to-end while another end proposal of the window is open (one open proposal per window). → 409 */
export class DisasterWindowEndPendingExistsError extends Error {
  public readonly name = 'DisasterWindowEndPendingExistsError';
  public constructor(public readonly proposalId: string) {
    super(`[disaster-window] an end proposal (${proposalId}) is already waiting for a second account`);
  }
}

/** Confirm / withdraw on an end proposal that is no longer open (confirmed, withdrawn or closed stale). → 409 */
export class DisasterWindowEndProposalNotOpenError extends Error {
  public readonly name = 'DisasterWindowEndProposalNotOpenError';
  public constructor(public readonly proposalId: string) {
    super(`[disaster-window] end proposal ${proposalId} is no longer open`);
  }
}

/** Confirm on an end proposal older than 7 days — propose the end again. → 409 */
export class DisasterWindowEndProposalStaleError extends Error {
  public readonly name = 'DisasterWindowEndProposalStaleError';
  public constructor(public readonly proposalId: string) {
    super(`[disaster-window] end proposal ${proposalId} is more than 7 days old and can no longer be confirmed`);
  }
}

/** The end is confirmed by the account that proposed it (N4 — two DIFFERENT accounts; a DB CHECK behind it). → 409 */
export class DisasterWindowEndSameSignerError extends Error {
  public readonly name = 'DisasterWindowEndSameSignerError';
  public constructor(public readonly proposalId: string) {
    super(`[disaster-window] end proposal ${proposalId} must be confirmed by a different account from the one that proposed it`);
  }
}
