// The correction closure's ONE error classifier (Story 6.19c) — the 6.19b `correctionLetterRefusalText` shape. The
// server's refusal messages are already the plain words AC8c asks for, so a known refusal code shows the server's
// message; then the STATUS — 401 (the session), a role/scope 403 (⛔ the step-up signal), 429; anything else is the
// caller's `fallback`.

import { ApiError } from '../../api/client.js';
import { verifierConsoleEn } from '../claim-verification/i18n-en.js';
import { fraudFlagClosureRequiredMessage } from '../claim-verification/nominee-errors.js';
import { nomineeFindingApprovalMessage } from '../nominee-finding/wait-words.js';
import { isRoleForbidden } from '../correction-chase/errors.js';
import { correctionClosureEn as t } from './i18n-en.js';

const REFUSAL_PREFIXES = ['closure.', 'closure_letter.', 'direction.', 'cycle_freeze.escalated', 'refile_confirmation.', 'must_act.'];

export function closureErrorText(err: unknown, fallback: string = t.errors.saveFailed): string {
  if (err instanceof ApiError) {
    // ⭐ Story 6.22c (DL14, DL15) — the claim WAITS while a nominee is looked into: the client's words, as on the other surfaces.
    const nomineeWords = nomineeFindingApprovalMessage(err);
    if (nomineeWords !== undefined) return nomineeWords;
    // ⭐ Story 6.27b (BD4; Task 4b.3 / 4b.5, review S6) — the ONE neutral refusal reads in the CLIENT's words, the same on
    // every surface (⛔ a kind, ⛔ a count, ⛔ a word about neighbours) — ⛔ never whatever the server's message says.
    if (err.status === 409 && err.code === 'closure.own_ground_visit_pending') return verifierConsoleEn.ownVisitPending;
    // ⭐ Story 6.22f (review round 3, CR3-P4) — the approval wait for an open fraud flag reads in the CLIENT's words on these two
    // surfaces too, as on the other three: the sentence can carry a date, and a date printed by the server and one printed by the
    // browser can differ by a letter ("5 Sept" / "5 Sep"). The API's message is the same sentence, kept as the fallback.
    if (err.status === 409 && err.code.endsWith('.fraud_flag_closure_required')) return fraudFlagClosureRequiredMessage(err);
    if (REFUSAL_PREFIXES.some((p) => err.code.startsWith(p)) && err.message.trim() !== '') return err.message;
    if (err.status === 401) return t.errors.sessionExpired;
    if (isRoleForbidden(err)) return t.errors.forbidden;
    if (err.status === 429) return t.errors.rateLimited;
  }
  return fallback;
}
