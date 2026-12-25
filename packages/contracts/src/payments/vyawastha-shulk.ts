// packages/contracts/src/payments/vyawastha-shulk.ts
//
// The signup ₹110 Vyawastha Shulk transport DTOs (Story 3.6b, Task 5). The request/response shapes
// for `POST /member/vyawastha-shulk/intent` (build the UPI Intent URL), `POST .../confirm` (self-attest
// the UTR → persist the receipt + the GATED lock-in transition), and `GET .../status` (the UI's
// paid/lock-in view) — the FINAL signup-wizard step (after medical 3.5), which closes the signup loop.
//
// ── Contracts discipline ──────────────────────────────────────────────────────────────────────────
// A contracts SOURCE file MUST NOT import `@twt/domain` (the browser-bundle rule). So these use
// `_common` primitives (`Iso8601Datetime`) + plain `string`/`number`. ALL objects `.strict()`.
//
// ── Server-authoritative money/payee (R4) ───────────────────────────────────────────────────────────
// The intent RESPONSE carries the `upiUrl` + `vpa` + `amountInr` the SERVER built/resolved from config
// — the client NEVER names the amount or payee (a malicious client could otherwise pay ₹0 / a wrong
// VPA). The confirm REQUEST carries only `tr` (the server-minted idempotency ref) and the self-attested
// `utr` — never an amount/VPA. (Story 3.15 DL6 REMOVED the optional `referenceCode`: the field worker's
// code is asked in its own signup step — `members/assisted-code.ts` — and a confirm still sending it is
// refused 400 by `.strict()`.)

import { z } from 'zod';

import { Iso8601Datetime } from '../_common/primitives.js';

/**
 * The four pre-payment signup steps the lock-in gate echoes for the UI when outstanding (AC2). Mirrors
 * the domain `LockInGateStep` union (kept in lockstep; contracts cannot import @twt/domain).
 */
export const LockInGateStep = z.enum(['kyc', 'nominees', 'medical', 'tc']);
export type LockInGateStep = z.output<typeof LockInGateStep>;

// ── intent ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * `POST /member/vyawastha-shulk/intent` — the server-constructed UPI Intent. `upiUrl` is the full
 * `upi://pay?...` URL (VPA + amount resolved server-side); `tr` is the idempotency nonce echoed back
 * for the confirm step; `amountInr` (110) + `vpa` are surfaced for display (server-authoritative).
 */
export const VyawasthaShulkIntentResponse = z
  .object({
    upiUrl: z.string().min(1),
    tr: z.string().min(1),
    amountInr: z.number().int().positive(),
    vpa: z.string().min(1),
  })
  .strict();
export type VyawasthaShulkIntentResponse = z.output<typeof VyawasthaShulkIntentResponse>;

// ── confirm ───────────────────────────────────────────────────────────────────────────────────────

/**
 * The payment reference the UPI / NEFT form admits: 12 digits, or 22 letters and digits. ONE constant — the finance
 * officer's bank-date request (`claims/fee-bank-date.ts`) imports it, so a widening here cannot leave the bank-date
 * POST refusing a reference the receipt accepted (Story 6.39a code review, second pass, K12).
 */
export const VYAWASTHA_SHULK_UTR_RE = /^\d{12}$|^[A-Za-z0-9]{22}$/;

/**
 * `POST /member/vyawastha-shulk/confirm` — self-attest the UTR after returning from the UPI app.
 * `tr` is the intent's idempotency nonce (a re-confirm with the same `tr` returns the existing receipt).
 * `utr` is validated PERMISSIVELY (12-digit numeric OR 22-char alphanumeric NEFT/RTGS — UX §"UTR
 * self-attest"; not matcher-verified). ⛔ `referenceCode` — moved to `POST /member/signup/assisted-code`
 * (Story 3.15 DL6); `.strict()` refuses it.
 */
export const VyawasthaShulkConfirmRequest = z
  .object({
    tr: z.string().min(1),
    utr: z.string().regex(VYAWASTHA_SHULK_UTR_RE, 'UTR must be 12 digits or 22 alphanumerics'),
  })
  .strict();
export type VyawasthaShulkConfirmRequest = z.output<typeof VyawasthaShulkConfirmRequest>;

/**
 * The persisted receipt as echoed to the client (NON-sensitive payment metadata; AR-67). `validThrough` is THIS PAYMENT's own
 * horizon (`paid_at` + 1 calendar year) — the FR-1 payment record (Story 3.19 DL4 (A)). ⛔ It is NOT the member's membership
 * year: a member's renewal / paid-through date is the membership year's (`/status` `validThrough`, `/renewal-status`
 * `paid_through`), counted from the day they joined and had their identity confirmed — paying never moves it (`-585`).
 */
export const VyawasthaShulkReceiptView = z
  .object({
    paidAt: Iso8601Datetime,
    validThrough: Iso8601Datetime,
    amountInr: z.number().int().positive(),
    utr: z.string().min(1),
    paymentMethod: z.string().min(1),
  })
  .strict();
export type VyawasthaShulkReceiptView = z.output<typeof VyawasthaShulkReceiptView>;

/**
 * `POST /member/vyawastha-shulk/confirm` response. The receipt is ALWAYS returned (it persists even
 * when the gate is unsatisfied — D3). `lockInEntered` is true only when all five conditions held + the
 * two lifecycle events were emitted (or the member had already entered lock-in); `lockInDaysAtJoin` is then
 * the snapshotted FR-8 value. `outstanding` names the missing pre-payment step(s) so the UI can signal which
 * is incomplete (empty when entered).
 *
 * Story 3.17 — WHICH joining event the Confirm emits depends on the joining-fee switch, read once per request:
 * `member.vyawastha_shulk_paid` where the fee is REQUIRED in the member's Pariwar (or the switch cannot be read),
 * and `member.joining_submitted` while it is OPTIONAL (the default — a payer's Confirm is their Submit). The
 * receipt is stored either way; `member.lock_in_entered` follows either joining event.
 *
 * Story 3.17a — from `active-in-grace` / `lapsed-unpaid` the Confirm also returns the member to `active` (the renewal event), whatever
 * the switch says; the response does not say so (⛔ a new key — installed apps parse it `.strict()`). A payment reference already used
 * in the Pariwar answers 409 `vyawastha_shulk.utr_already_used`, unless it is this member's own and they are still joining, or it
 * is their LATEST payment and pays for a date still ahead.
 */
export const VyawasthaShulkConfirmResponse = z
  .object({
    receipt: VyawasthaShulkReceiptView,
    lockInEntered: z.boolean(),
    lockInDaysAtJoin: z.number().int().positive().optional(),
    outstanding: z.array(LockInGateStep),
  })
  .strict();
export type VyawasthaShulkConfirmResponse = z.output<typeof VyawasthaShulkConfirmResponse>;

// ── submit (Story 3.17 — "Continue without paying" while the fee is optional) ──────────────────────────

/**
 * `POST /member/vyawastha-shulk/submit` — an EMPTY strict body (the api-client sends `{}` on every
 * non-GET; a body with any key is 400).
 */
export const VyawasthaShulkSubmitRequest = z.object({}).strict();
export type VyawasthaShulkSubmitRequest = z.output<typeof VyawasthaShulkSubmitRequest>;

/**
 * The Submit response — the confirm's shape without a receipt (none is stored). Its own type, so the
 * confirm's stays untouched. `lockInEntered` true ⇒ the member finished joining (or already had);
 * otherwise `outstanding` names the missing step(s) and the member stays `pending-fee`.
 */
export const VyawasthaShulkSubmitResponse = z
  .object({
    lockInEntered: z.boolean(),
    lockInDaysAtJoin: z.number().int().positive().optional(),
    outstanding: z.array(LockInGateStep),
  })
  .strict()
  // ⭐ Code review 2026-11-28 (R37) — the answer's two halves agree, as the handler builds them (`enterLockIn`): a member who
  // entered lock-in (or already had) has nothing outstanding; one who did not names at least one step (the gate is satisfied
  // exactly when `outstanding` is empty). `outstanding` carries the four PRE-payment steps only — Submit evaluates no payment.
  .superRefine((v, ctx) => {
    if (v.lockInEntered && v.outstanding.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['outstanding'],
        message: 'a member who entered lock-in has no outstanding step',
      });
    }
    if (!v.lockInEntered && v.outstanding.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['outstanding'],
        message: 'a member who did not enter lock-in must name the outstanding step(s)',
      });
    }
  });
export type VyawasthaShulkSubmitResponse = z.output<typeof VyawasthaShulkSubmitResponse>;

// ── status ────────────────────────────────────────────────────────────────────────────────────────

/**
 * `GET /member/vyawastha-shulk/status` — the UI's paid/lock-in view. `paid` reflects whether a receipt
 * exists; `validThrough` is ⭐ Story 3.19 — the member's MEMBERSHIP YEAR paid-through date P: the end of the
 * last membership year their payments cover, the year counted from the later of their lock-in start and the
 * day their identity was confirmed (`-585`; ⛔ a receipt's own horizon). Absent when the member never paid, OR
 * paid but has no membership year yet (identity not confirmed). `lockInEntered` is
 * true once the member is in `lock-in` (or past it); `outstanding` names any still-incomplete steps.
 *
 * Story 3.17 — `feeOptional`: true while the joining fee is optional in the member's Pariwar (the
 * shipped default — `joining_fee_required` off), so the payment step offers "Continue without paying".
 * A switch that cannot be read answers `true` (the default) here — and Submit then answers 503
 * `vyawastha_shulk.fee_switch_unavailable` (nothing written, retryable): it never joins the member on a
 * guess. 409 `vyawastha_shulk.fee_required` is for a switch that CAN be read and says the fee is required.
 */
export const VyawasthaShulkStatusResponse = z
  .object({
    paid: z.boolean(),
    validThrough: Iso8601Datetime.optional(),
    lockInEntered: z.boolean(),
    outstanding: z.array(LockInGateStep),
    feeOptional: z.boolean(),
  })
  .strict();
export type VyawasthaShulkStatusResponse = z.output<typeof VyawasthaShulkStatusResponse>;

// ── renewal-status (the FR-12A `vyawastha_shulk_status` payload — Story 3.8, Task 2) ─────────────────

/**
 * `GET /member/vyawastha-shulk/renewal-status` — the canonical FR-12A renewal/validity surface Epic 4's
 * Validity Service will consume (DISTINCT from `VyawasthaShulkStatusResponse`, which is the signup
 * paid/lock-in view; keep them separate — the 3.7 "don't overload /status" precedent). The WIRE fields
 * are snake_case to match the FR-12A payload spec VERBATIM (PRD line 252 / architecture line 1255):
 *   · `paid_through`        — ⭐ Story 3.19: P, the membership year's paid-through date (the end of the last
 *                             membership year the member's payments cover — counted from the later of the
 *                             lock-in start and the identity-confirmed date, `-585`; ⛔ a receipt's own
 *                             `valid_through`); null when never paid or when there is no membership year yet.
 *   · `days_until_lapse`    — ceil-clamped days to the grace-end/lapse boundary. ⭐ Story 3.17a: for a member in grace, the
 *                             end recorded when their grace started, or `paid_through + 91d` if that is later; 0 once
 *                             lapsed (unless a stored payment already reaches past now); 91 for an `active` member past
 *                             that boundary (due, ⛔ lapsed); otherwise `paid_through + 91d`. ⚠ It can be SET while
 *                             `paid_through` is null: a member who NEVER paid can be in grace, or lapsed, where their
 *                             Pariwar requires the fee. null when neither says anything. (The domain field is `daysUntilGraceEnds` — the API
 *                             handler maps the rename; this wire vocabulary is fixed by PRD line 252.)
 *   · `in_renewal_grace`    — true iff the member's replayed state is `active-in-grace`.
 *   · `grace_remaining_days`— `days_until_lapse` while in grace (null for an old grace with no known end); null outside grace.
 * Computed live per request (no cache) → trivially within the ≤60s freshness invariant (freeze row 11).
 */
export const VyawasthaShulkRenewalStatusResponse = z
  .object({
    paid_through: Iso8601Datetime.nullable(),
    days_until_lapse: z.number().int().min(0).nullable(),
    in_renewal_grace: z.boolean(),
    grace_remaining_days: z.number().int().nullable(),
  })
  .strict();
export type VyawasthaShulkRenewalStatusResponse = z.output<
  typeof VyawasthaShulkRenewalStatusResponse
>;

// ── home-cards (Story 3.19b — Decision `2026-12-23-620` option A; `-621` DL1 A, DL2 A) ─────────────────

/**
 * `GET /member/vyawastha-shulk/home-cards` — may the app's Home screen show the three cards that ask for the membership fee
 * (the never-paid "Membership fee" card, the renewal card, the paid-member "Membership fee" card)? ONE boolean.
 *
 * `feeCards: false` ⇔ a death report stands against the member (`-620`: from the day a claim for the member's death is filed
 * until a District Admin finds the member alive and innocent — the claim module's ONE predicate). ⛔ Add a reason for `false`
 * without a ruling — it would hide fee cards from a member the Panel did not name (`-621` DL2's cost).
 *
 * ⚠ THE KEY SET IS FROZEN: a new key is a NEW endpoint, NEVER a new key on this one. The phone parses with this `.strict()`
 * schema, so a key added later makes every installed app's parse THROW → the gate's "no answer" → the fee cards hidden for good
 * on old installs (the same warning `members/home-sections.ts` and `identity-check-notice.ts` carry).
 */
export const VyawasthaShulkHomeCardsResponse = z.object({ feeCards: z.boolean() }).strict();
export type VyawasthaShulkHomeCardsResponse = z.output<typeof VyawasthaShulkHomeCardsResponse>;

// ── renewal payment (UPI Intent + confirm — Story 3.8, Task 4) ───────────────────────────────────────
// The renewal intent reuses the SIGNUP intent shape (`VyawasthaShulkIntentResponse`) — same
// server-authoritative VPA/amount + `tr` nonce, differing only in the `tn` grammar
// (`renewal-shulk-{memberId}-{year}`) which is server-internal and not part of the wire contract. The
// renewal confirm REQUEST reuses `VyawasthaShulkConfirmRequest` (`tr` + `utr`; Story 3.15 removed the
// signup-only `referenceCode`). Only the confirm RESPONSE differs — a renewal has NO
// lock-in gate, so it carries the receipt + whether a fresh receipt was persisted this request.

/**
 * `POST /member/vyawastha-shulk/renew/confirm` response. A renewing member is already post-lock-in, so
 * there is NO lock-in gate and NO `outstanding`/`lockInEntered` (the 3.6b signup-confirm fields). The
 * receipt is always returned; `renewed` is true when a NEW receipt was persisted this request (false on
 * an idempotent same-`tr` re-confirm, where the existing receipt is returned unchanged).
 */
export const VyawasthaShulkRenewalConfirmResponse = z
  .object({
    receipt: VyawasthaShulkReceiptView,
    renewed: z.boolean(),
  })
  .strict();
export type VyawasthaShulkRenewalConfirmResponse = z.output<
  typeof VyawasthaShulkRenewalConfirmResponse
>;
