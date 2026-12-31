// TanStack Query hooks over the typed client (Story 1.11b, DD-7).
//
// Server state lives in Query (§4.3). The integrity reads are CACHE-DISABLED
// (§4.5 "verifier-console reads cache-disabled" — a strong-consistency surface):
// staleTime/gcTime 0 + refetchOnMount 'always', and NO IndexedDB persister. Run-now
// + acknowledge are pessimistic/server-confirmed mutations (§4.2) that invalidate
// the history so the banner + table re-derive from fresh server state.

import {
  keepPreviousData,
  QueryClient,
  useInfiniteQuery,
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
  type Query,
} from '@tanstack/react-query';
import { feeBankDateRefusalReasonOf } from '@twt/contracts';
import { useCallback } from 'react';
import type {
  DecideModerationAppealRequest,
  AddPariwarRequest,
  ConvergenceMergeRequest,
  ConvergenceOverrideRequest,
  CreateTicketRequest,
  HelplineClaimIntakeRequest,
  HelplineOperatorEventRequest,
  MemberSearchRequest,
  ModerateMemberRequest,
  ModerationAction,
  SurveyDisplayState,
} from '@twt/contracts';

import * as api from './client.js';
import { ApiError } from './client.js';

export const sessionKey = ['session'] as const;
export const integrityChecksKey = ['integrity-checks'] as const;
export const provisionedPariwarsKey = ['provisioned-pariwars'] as const;

/** A QueryClient with the cache-disabled defaults this surface requires (§4.5). */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 0, gcTime: 0, refetchOnMount: 'always' },
      mutations: { retry: false },
    },
  });
}

// ── One tab, two people: nothing read by the earlier one is shown to the next ──
const isNotTheSession = (query: Query): boolean => query.queryKey[0] !== sessionKey[0];

/**
 * Sign-out: every read is dropped, the session's last. ⚠ Call it once the page is left: a page still on screen would ask again, with no
 * session. The session's read is emptied too: a refused re-read keeps the old data, and the bar at the top is drawn from it.
 */
export function dropReadsOnSignOut(qc: QueryClient): void {
  qc.removeQueries({ predicate: isNotTheSession });
  void qc.resetQueries({ queryKey: sessionKey });
}

/**
 * Sign-in: a session that ended by itself leaves its reads behind, so every read is emptied; one still on its way is cancelled.
 * ⚠ `resetQueries`, ⛔ `removeQueries`: a line of the chrome that stays on screen keeps watching the read it was given, and on the same
 * person's sign-in nothing may redraw it — removed, a later refresh would no longer reach it.
 * The session's read is emptied last and AWAITED (it is read again): a failed re-read keeps the old data, which would put the earlier
 * person's links in front of whoever signed in.
 */
export async function emptyReadsOnSignIn(qc: QueryClient): Promise<void> {
  void qc.resetQueries({ predicate: isNotTheSession });
  await qc.resetQueries({ queryKey: sessionKey });
}

/** The current session + global-scope grants (DD-6). Drives the nav + route gate. */
export function useSession() {
  return useQuery({ queryKey: sessionKey, queryFn: api.getSession });
}

/**
 * True when the person must sign in again: the session read failed with a 401, or failed with no session held at all.
 * ⚠ A session read that FAILED TO REFRESH keeps its old `data` (the server was unreachable, a gateway answered 502). That is ⛔ not
 * a reason to leave the page: the route would unmount it and what the person typed would be lost (Story 11b.24 code review,
 * 2026-12-27; `RootLayout` draws the same line for its banner).
 */
export function isSessionOver(session: { isError: boolean; data: unknown; error: unknown }): boolean {
  if (!session.isError) return false;
  return session.data === undefined || (session.error instanceof ApiError && session.error.status === 401);
}

/** Recent integrity-check history (default 30, newest-first) + acknowledgements. */
export function useIntegrityChecks() {
  return useQuery({ queryKey: integrityChecksKey, queryFn: () => api.listIntegrityChecks(30) });
}

/** Run an on-demand verification, then refresh the history (AC-3). */
export function useRunVerification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.runVerification,
    onSuccess: () => qc.invalidateQueries({ queryKey: integrityChecksKey }),
  });
}

/** Acknowledge a failed check + ticket ref, then refresh so the banner clears (AC-5). */
export function useAcknowledge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { checkId: string; ticketRef: string }) =>
      api.acknowledgeCheck(vars.checkId, vars.ticketRef),
    onSuccess: () => qc.invalidateQueries({ queryKey: integrityChecksKey }),
  });
}

/** True iff the session carries the `audit.verify` grant at global scope (AC-1). */
export function hasAuditVerify(grants: readonly string[] | undefined): boolean {
  return grants?.includes('audit.verify') ?? false;
}

/** True iff the session carries `breach.manage` at global scope (Story 14.3 — the breach register; Super Admin only). Advisory: the server is the boundary. */
export function hasBreachManage(grants: readonly string[] | undefined): boolean {
  return grants?.includes('breach.manage') ?? false;
}

// ── Multi-Pariwar provisioning surface (Story 1.15) ───────────────────────────

/** The provisioning-status view: provisioned Pariwars + latest deploy status. */
export function useProvisionedPariwars() {
  return useQuery({
    queryKey: provisionedPariwarsKey,
    queryFn: () => api.listProvisionedPariwars(100),
  });
}

/** Provision a new Pariwar, then refresh the status list. */
export function useAddPariwar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: AddPariwarRequest) => api.addPariwar(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: missingFixedAmountKey }); // Story 7.20 — a new Pariwar has no contribution amount
      return qc.invalidateQueries({ queryKey: provisionedPariwarsKey });
    },
  });
}

/** Trigger a Dokploy build for a Pariwar, then refresh the status list. */
export function useTriggerDeploy() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (pariwarId: string) => api.triggerDeploy(pariwarId),
    onSuccess: () => qc.invalidateQueries({ queryKey: provisionedPariwarsKey }),
  });
}

/** True iff the session carries the `pariwar.provision` grant at global scope (AC-4). */
export function hasPariwarProvision(grants: readonly string[] | undefined): boolean {
  return grants?.includes('pariwar.provision') ?? false;
}

// ── Niyamavali amendment-workflow surface (Story 2.4) ─────────────────────────
// Authoring is NOT a strong-consistency surface like audit-integrity, so these use
// the default cache (the createQueryClient defaults already set staleTime 0 here;
// the lists invalidate on every mutation so the UI re-derives from server state).

export const niyamavaliClausesKey = (pariwarId: string) =>
  ['niyamavali-clauses', pariwarId] as const;
export const niyamavaliDraftsKey = (pariwarId: string) => ['niyamavali-drafts', pariwarId] as const;
export const niyamavaliDiffKey = (pariwarId: string, draftId: string) =>
  ['niyamavali-diff', pariwarId, draftId] as const;

/** The clause registry (latest version per clause). */
export function useNiyamavaliClauses(pariwarId: string) {
  return useQuery({
    queryKey: niyamavaliClausesKey(pariwarId),
    queryFn: () => api.listClauses(pariwarId),
  });
}

/** Clause drafts (optionally a single lifecycle state). */
export function useNiyamavaliDrafts(pariwarId: string, status?: string) {
  return useQuery({
    queryKey: [...niyamavaliDraftsKey(pariwarId), status ?? 'all'],
    queryFn: () => api.listDrafts(pariwarId, status),
  });
}

/** The structured + rendered diff preview for a draft (AC1c). */
export function useDraftDiff(pariwarId: string, draftId: string | null) {
  return useQuery({
    queryKey: niyamavaliDiffKey(pariwarId, draftId ?? ''),
    queryFn: () => api.getDraftDiff(pariwarId, draftId as string),
    enabled: Boolean(draftId),
  });
}

/** Invalidate the clause + draft lists after a workflow mutation. */
function useInvalidateNiyamavali(pariwarId: string) {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: niyamavaliClausesKey(pariwarId) });
    void qc.invalidateQueries({ queryKey: niyamavaliDraftsKey(pariwarId) });
  };
}

/** Create a draft (create | amend), then refresh the lists. */
export function useCreateDraft(pariwarId: string) {
  const invalidate = useInvalidateNiyamavali(pariwarId);
  return useMutation({
    mutationFn: (body: Parameters<typeof api.createDraft>[1]) => api.createDraft(pariwarId, body),
    onSuccess: invalidate,
  });
}

/** Edit a draft, then refresh the lists and diff preview. */
export function useUpdateDraft(pariwarId: string) {
  const invalidate = useInvalidateNiyamavali(pariwarId);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { draftId: string; patch: Parameters<typeof api.updateDraft>[2] }) =>
      api.updateDraft(pariwarId, vars.draftId, vars.patch),
    onSuccess: (_draft, vars) => {
      invalidate();
      void qc.invalidateQueries({ queryKey: niyamavaliDiffKey(pariwarId, vars.draftId) });
    },
  });
}

/** Submit a draft for review, then refresh. */
export function useSubmitForReview(pariwarId: string) {
  const invalidate = useInvalidateNiyamavali(pariwarId);
  return useMutation({
    mutationFn: (draftId: string) => api.submitForReview(pariwarId, draftId),
    onSuccess: invalidate,
  });
}

/** Record a non-author sign-off, then refresh. */
export function useSignoffDraft(pariwarId: string) {
  const invalidate = useInvalidateNiyamavali(pariwarId);
  return useMutation({
    mutationFn: (draftId: string) => api.signoffDraft(pariwarId, draftId),
    onSuccess: invalidate,
  });
}

/** Publish a draft (tone-review-gated), then refresh. */
export function usePublishDraft(pariwarId: string) {
  const invalidate = useInvalidateNiyamavali(pariwarId);
  return useMutation({
    mutationFn: (draftId: string) => api.publishDraft(pariwarId, draftId),
    onSuccess: invalidate,
  });
}

// ── Member-status surface (Story 4.7) ─────────────────────────────────────────
// The member search is a POST (server blind-indexes a raw mobile), modelled as a
// mutation whose result the page holds. The per-member validity read is a query,
// enabled only once a member is selected. This is a support/dispute read surface,
// NOT the member self-service cached path — the createQueryClient staleTime:0
// defaults (fresh-on-mount) are the right freshness class here.

export const memberValidityKey = (pariwarId: string, memberId: string) =>
  ['member-validity', pariwarId, memberId] as const;

/** The AR-65 compound-read-model member search (exact-match). */
export function useMemberSearch(pariwarId: string) {
  return useMutation({
    mutationFn: (body: MemberSearchRequest) => api.searchMembers(pariwarId, body),
  });
}

/** A selected member's FR-12A validity payload (enabled only once a member is chosen). */
export function useMemberValidity(pariwarId: string, memberId: string | null) {
  return useQuery({
    queryKey: memberValidityKey(pariwarId, memberId ?? ''),
    queryFn: () => api.getMemberValidity(pariwarId, memberId as string),
    enabled: Boolean(memberId),
  });
}

// ── Member moderation (Story 10.10) ───────────────────────────────────────────
// The three writes share ONE mutation hook parameterized by action, mirroring the server's single
// `performAction` path — so the console cannot drift from the server on which action it just ran.
// On success the member's moderation query AND their validity query are BOTH invalidated: a
// suspension changes `is_valid`, so leaving the validity panel stale would show a suspended member
// as still covered (the exact contradiction Decision 8 exists to prevent).

/** Query key for a member's moderation standing + history. */
export function moderationKey(pariwarId: string, memberId: string): readonly unknown[] {
  return ['moderation', pariwarId, memberId];
}

/** A member's current moderation standing + history (server-derived `legal_actions`). */
export function useModerationHistory(pariwarId: string, memberId: string | null) {
  return useQuery({
    queryKey: moderationKey(pariwarId, memberId ?? ''),
    queryFn: () => api.getModerationHistory(pariwarId, memberId as string),
    enabled: Boolean(memberId),
  });
}

/**
 * The frozen reason-code registry (review follow-up) — `appliesTo` + `label` per code, read from
 * the SAME source the server's 422 enforces. Frozen at the CODE level (Decision 3: no per-Pariwar
 * registry), so a long `staleTime` is correct, not a cache-hygiene shortcut — this cannot change
 * without a deploy.
 */
export function useModerationReasonCodes(pariwarId: string) {
  return useQuery({
    queryKey: ['moderation-reason-codes', pariwarId],
    queryFn: () => api.getModerationReasonCodes(pariwarId),
    staleTime: Infinity,
  });
}

/**
 * Decrypt ONE moderation action's rationale, on an explicit operator action (review follow-up).
 *
 * A MUTATION, not a query, despite being a GET — deliberately. Tier-1 PII must be fetched only when
 * an operator asks for it, and a query would prefetch/refetch/cache it on render, background focus
 * and reconnect. `useMutation` gives exactly one decrypt per click, holds the result outside the
 * shared query cache, and drops it when the component unmounts.
 */
export function useModerationRationale(pariwarId: string, memberId: string | null) {
  return useMutation({
    mutationFn: (moderationActionId: string) =>
      api.getModerationRationale(pariwarId, memberId as string, moderationActionId),
  });
}

/** Suspend / terminate / restore a member. A 403 `auth.step_up_required` is the elevation SIGNAL. */
export function useModerateMember(pariwarId: string, memberId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { action: ModerationAction; body: ModerateMemberRequest }) =>
      api.moderateMember(pariwarId, memberId as string, input.action, input.body),
    onSuccess: () => {
      if (!memberId) return;
      void qc.invalidateQueries({ queryKey: moderationKey(pariwarId, memberId) });
      // Moderation folds into `is_valid` — the validity panel MUST refetch or it will contradict
      // the standing the console just set.
      void qc.invalidateQueries({ queryKey: memberValidityKey(pariwarId, memberId) });
    },
  });
}

// ── Helpline claim-filing surface (Story 6.3) ─────────────────────────────────
// The operator intake is a POST (freeze-firing), modelled as a mutation whose result the page
// holds. The step-up request/verify are mutations too. This is the support/dispute freshness
// class (the createQueryClient staleTime:0 defaults are right). `claim.file` is a PER-PARIWAR
// grant (absent from the session's nationalGrants, like member.view_validity), so — like the
// member-search surface — the client gate is only "is there a live session"; the REAL boundary
// is the server permission hook. `hasClaimFile` is an advisory helper for surfaces that DO hold
// the per-Pariwar grant set (e.g. scope-resolved views); it is NOT used to gate a national nav.

/** The helpline claim intake mutation. On `created:false` the page surfaces "claim already
 * exists" rather than an error (a cross-channel convergence hit, not a failure). */
export function useHelplineClaimIntake(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: HelplineClaimIntakeRequest) => api.initiateHelplineClaim(pariwarId, body),
    // ⭐ A claim filed in THIS call is one the nominee-correction raise must now offer (adversarial review
    // 2026-09-24b) — the selected member's live-claims list would otherwise keep saying "no open claim".
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['nominee-correction-raisable-claims', pariwarId] }),
  });
}

/** Request a step-up OTP for a named action context (the console drives 'claim_file'). */
export function useRequestStepUp() {
  return useMutation({ mutationFn: (actionContext: string) => api.requestStepUp(actionContext) });
}

/**
 * Request the step-up OTP for the DATA-RIGHTS context (Story 10.21).
 *
 * ⛔ Goes through `api.requestDataRightsStepUp`, which supplies the context from the ONE imported
 * constant — never a literal. `requireStepUp` compares a bare string by equality and the contract
 * carries no allow-list, so a typo'd context elevates the session under something that can never
 * satisfy the gate: a permanently broken action with nothing anywhere naming the cause.
 * ⚠ This hook exists because the helper it wraps shipped defined-and-uncalled (round-2 code review) —
 * the panel it was written for had no elevation flow at all.
 */
export function useRequestDataRightsStepUp() {
  return useMutation({ mutationFn: () => api.requestDataRightsStepUp() });
}

/** Verify a step-up OTP → the session gains the fresh elevated context the intake route needs. */
export function useVerifyStepUp() {
  return useMutation({ mutationFn: (otp: string) => api.verifyStepUp(otp) });
}

/** Record a non-freezing operator-action audit line (read-back confirm / escalation — Review
 * Finding, AC4/AC5). Fire-and-forget from the page: the audit trail is best-effort and must
 * never block the operator's workflow. */
export function useHelplineOperatorEvent(pariwarId: string) {
  return useMutation({
    mutationFn: (body: HelplineOperatorEventRequest) => api.recordHelplineOperatorEvent(pariwarId, body),
  });
}

/** True iff the (per-Pariwar) grant set carries `claim.file` — advisory only (AC1/AC6). */
export function hasClaimFile(grants: readonly string[] | undefined): boolean {
  return grants?.includes('claim.file') ?? false;
}

// ── ICP convergence-resolution surface (Story 6.4) ────────────────────────────
// The <ConvergenceDecisionStrip> feed + the merge/override mutations. The pending list is a
// support-freshness query (staleTime:0 default); both mutations invalidate it so a resolved
// attempt drops off the strip. `claim.file` is a per-Pariwar grant — the client only gates on a
// live session; the server permission hook is the real boundary.

const convergencePendingKey = (pariwarId: string): readonly unknown[] => [
  'convergence-pending',
  pariwarId,
];

/** GET the pending cross-channel attempts + their candidate claims (the strip feed). */
export function useConvergencePending(pariwarId: string) {
  return useQuery({
    queryKey: convergencePendingKey(pariwarId),
    queryFn: () => api.listPendingConvergence(pariwarId),
  });
}

/** Confirm convergence (merge). Invalidates the pending list on success (the attempt is resolved). */
export function useConfirmConvergenceMerge(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ConvergenceMergeRequest) => api.confirmConvergenceMerge(pariwarId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: convergencePendingKey(pariwarId) }),
  });
}

/** Override (treat as separate → mint a distinct claim). Invalidates the pending list on success. */
export function useOverrideConvergence(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ConvergenceOverrideRequest) => api.overrideConvergence(pariwarId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: convergencePendingKey(pariwarId) }),
  });
}

// ── Channel-config surface (Story 5.3) ────────────────────────────────────────
// The trustee WhatsApp Business config singleton + per-category template mapping.
// Not a strong-consistency surface — the default cache; each mutation invalidates
// its query so the form re-derives from fresh server state.

export const waConfigKey = (pariwarId: string) => ['wa-config', pariwarId] as const;
export const waTemplatesKey = (pariwarId: string) => ['wa-templates', pariwarId] as const;

/** The WA config singleton (zero-config defaults when unprovisioned). */
export function useWaConfig(pariwarId: string) {
  return useQuery({ queryKey: waConfigKey(pariwarId), queryFn: () => api.getWaConfig(pariwarId) });
}

/** Upsert the WA config, then refresh the config query. */
export function usePutWaConfig(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.putWaConfig>[1]) => api.putWaConfig(pariwarId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: waConfigKey(pariwarId) }),
  });
}

/** The per-category UTILITY template mapping. */
export function useWaTemplates(pariwarId: string) {
  return useQuery({ queryKey: waTemplatesKey(pariwarId), queryFn: () => api.getWaTemplates(pariwarId) });
}

/** Upsert one category's template mapping, then refresh the template list. */
export function usePutWaTemplate(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.putWaTemplate>[1]) => api.putWaTemplate(pariwarId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: waTemplatesKey(pariwarId) }),
  });
}

// ── Degraded-mode surface (Story 5.8) — the trustee declare/revoke/read-active AR-20 bridge surface. ──
// Not a strong-consistency surface — the default cache; each mutation invalidates the active query so the
// banner re-derives from fresh server state.

export const degradedModeActiveKey = (pariwarId: string) => ['degraded-mode-active', pariwarId] as const;

/** The currently-active degraded-mode declaration (or null). */
export function useActiveDegradedMode(pariwarId: string) {
  return useQuery({
    queryKey: degradedModeActiveKey(pariwarId),
    queryFn: () => api.getActiveDegradedMode(pariwarId),
  });
}

/** Declare degraded mode, then refresh the active query. */
export function useDeclareDegradedMode(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.declareDegradedMode>[1]) =>
      api.declareDegradedMode(pariwarId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: degradedModeActiveKey(pariwarId) }),
  });
}

/** Revoke a declaration, then refresh the active query (banner clears). */
export function useRevokeDegradedMode(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.revokeDegradedMode(pariwarId, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: degradedModeActiveKey(pariwarId) }),
  });
}

// ── Disaster window (Story 14.1) — the page's history and the chrome banner's actor-scoped active read. ──
export const disasterWindowsKey = (pariwarId: string) => ['disaster-windows', pariwarId] as const;
export const activeDisasterWindowsKey = ['disaster-windows-active'] as const;
/** Story 14.1a — the Pariwar's recorded Trustee Panel decisions. */
export const disasterDecisionsKey = (pariwarId: string) => ['disaster-decisions', pariwarId] as const;

/** Story 14.1a — a Pariwar's recorded Panel decisions + the ids a window can rest on now. */
export function useDisasterDecisions(pariwarId: string) {
  return useQuery({ queryKey: disasterDecisionsKey(pariwarId), queryFn: () => api.listDisasterDecisions(pariwarId) });
}

/** A Pariwar's disaster windows (newest first). */
export function useDisasterWindows(pariwarId: string) {
  return useQuery({ queryKey: disasterWindowsKey(pariwarId), queryFn: () => api.listDisasterWindows(pariwarId) });
}

/**
 * The active windows for the chrome banner — fetched ONLY while a session is live (`/login` is also under the layout). ⭐ The key
 * carries the SIGNED-IN admin's id: the read is actor-scoped, and a key shared across admins would show the previous admin's
 * Pariwar ids and labels to the next one on the same tab. The invalidations use the bare prefix, so they still reach every actor's entry.
 */
export function useActiveDisasterWindows(enabled: boolean, actorId: string | undefined) {
  return useQuery({
    queryKey: [...activeDisasterWindowsKey, actorId ?? ''],
    queryFn: api.getActiveDisasterWindows,
    enabled: enabled && actorId !== undefined,
  });
}

/** Every act of the page — ONE mutation, so the step-up round trip re-sends exactly the act that was refused. */
export type DisasterAct =
  | { kind: 'propose'; body: Parameters<typeof api.proposeDisasterWindow>[1] }
  | { kind: 'confirm' | 'withdraw'; windowId: string }
  // Story 14.1a — the two-account end (DL7 A) and the Trustee Panel's decision (DL2 "D-two").
  | { kind: 'propose_end'; windowId: string; reason: string }
  | { kind: 'confirm_end' | 'withdraw_end'; proposalId: string }
  | { kind: 'record_decision'; body: Parameters<typeof api.recordDisasterDecision>[1] }
  | { kind: 'confirm_decision' | 'withdraw_decision'; decisionId: string }
  | { kind: 'revoke_decision'; decisionId: string; reason: string };

function runDisasterAct(pariwarId: string, v: DisasterAct): Promise<unknown> {
  switch (v.kind) {
    case 'propose':
      return api.proposeDisasterWindow(pariwarId, v.body);
    case 'confirm':
    case 'withdraw':
      return api.actOnDisasterWindow(pariwarId, v.windowId, v.kind, {});
    case 'propose_end':
      return api.actOnDisasterWindow(pariwarId, v.windowId, 'end-proposals', { reason: v.reason });
    case 'confirm_end':
      return api.actOnDisasterWindowEndProposal(pariwarId, v.proposalId, 'confirm');
    case 'withdraw_end':
      return api.actOnDisasterWindowEndProposal(pariwarId, v.proposalId, 'withdraw');
    case 'record_decision':
      return api.recordDisasterDecision(pariwarId, v.body);
    case 'confirm_decision':
      return api.actOnDisasterDecision(pariwarId, v.decisionId, 'confirm', {});
    case 'withdraw_decision':
      return api.actOnDisasterDecision(pariwarId, v.decisionId, 'withdraw', {});
    case 'revoke_decision':
      return api.actOnDisasterDecision(pariwarId, v.decisionId, 'revoke', { reason: v.reason });
  }
}

/** Every write of the disaster-window page — each refreshes the page's lists (windows AND decisions) and the banner. */
export function useDisasterWindowAct(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: DisasterAct) => runDisasterAct(pariwarId, v),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: disasterWindowsKey(pariwarId) });
      void qc.invalidateQueries({ queryKey: disasterDecisionsKey(pariwarId) });
      void qc.invalidateQueries({ queryKey: activeDisasterWindowsKey });
    },
    // A REFUSED act (409 not_pending / proposal_stale / pending_exists / already_ended / not_active, 404 not_found) means the page
    // is showing a state the server says is gone: refetch, or the stale card and its button stay and every retry gives the same
    // 409 (the cycle-freeze page's "a 409 refetches"). ⛔ A step-up 403 — that is the signal to elevate, not a stale page.
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'auth.step_up_required') return;
      void qc.invalidateQueries({ queryKey: disasterWindowsKey(pariwarId) });
      void qc.invalidateQueries({ queryKey: disasterDecisionsKey(pariwarId) });
      void qc.invalidateQueries({ queryKey: activeDisasterWindowsKey });
    },
  });
}

// Story 5.8b (AC12) — the bridge text's Trust-wide Super Admin switch (one key for every Pariwar's page — it is ONE switch).
export const degradedBridgeSmsSwitchKey = ['degraded-bridge-sms-switch'] as const;

/** The bridge text switch (Trust-wide). */
export function useDegradedBridgeSmsSwitch() {
  return useQuery({ queryKey: degradedBridgeSmsSwitchKey, queryFn: api.getDegradedBridgeSmsSwitch });
}

/**
 * Turn the bridge text on / off (Super Admin), then refresh the switch read. Code review 2026-10-28 (second pass): the server's answer
 * goes into the cache at once, and the read is refreshed on SETTLE — a 409 ("already in this state") means the page was stale, so the
 * error path refreshes too. ⛔ `reset()` here (it would wipe the error the page shows).
 *
 * Third pass — the refresh is FIRED, ⛔ returned: v5 awaits a returned `onSettled` promise before it settles the mutation, so a slow
 * or hung GET (no transport timeout) held "Saving…", the 409 alert and the "Saved" line. `setQueryData` already shows the answer.
 */
export function useSetDegradedBridgeSmsSwitch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.setDegradedBridgeSmsSwitch>[0]) => api.setDegradedBridgeSmsSwitch(body),
    onSuccess: (state) => {
      qc.setQueryData(degradedBridgeSmsSwitchKey, state);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: degradedBridgeSmsSwitchKey });
    },
  });
}

// ── Directory-publication kill switch (Story 10.30) — the super_admin read + governed flip. ──
// The flip invalidates the status query so the page re-derives from fresh server state (the
// degraded-mode precedent). ⚠ That refreshes what the OPERATOR sees, ⛔ not what the PUBLIC sees:
// /members is edge-cached with s-maxage=300, so warm PoPs keep serving the prior state, per page
// number, until those entries expire. The page discloses that gap; this invalidation does not close it.

export const directoryPublicationStatusKey = (pariwarId: string) =>
  ['directory-publication-status', pariwarId] as const;

/** The Pariwar's current directory-publication state. */
export function useDirectoryPublicationStatus(pariwarId: string) {
  return useQuery({
    queryKey: directoryPublicationStatusKey(pariwarId),
    queryFn: () => api.getDirectoryPublicationStatus(pariwarId),
  });
}

/** Flip the kill switch (either direction), then refresh the status query. */
export function useSetDirectoryPublicationStatus(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.setDirectoryPublicationStatus>[1]) =>
      api.setDirectoryPublicationStatus(pariwarId, body),
    onSuccess: (row) => {
      // Write the server's returned row into the cache SYNCHRONOUSLY (Review Finding, this story) —
      // relying on invalidateQueries' async refetch alone left a real window where "Current state"
      // (from the stale cache) and the "Saved" banner (from this response) showed contradictory facts,
      // and where a fast second submit computed its target from the pre-flip state.
      qc.setQueryData(directoryPublicationStatusKey(pariwarId), row);
      void qc.invalidateQueries({ queryKey: directoryPublicationStatusKey(pariwarId) });
    },
  });
}

// ── Nominee-bank masking schedule (Story 11b.3a) — the super_admin read + governed change. ──
// The change writes the server's returned row into the cache SYNCHRONOUSLY and then invalidates (the
// 10.30 review finding: relying on the async refetch alone left a real window where "Current
// setting" and the "Saved" banner showed contradictory facts).
// ⚠ That refreshes what the OPERATOR sees, ⛔ not what the PUBLIC sees: /sahyog-vivran is edge-cached
// with s-maxage=300, so warm PoPs keep serving the previous projection — which may include a full
// account number — until those entries expire. The page discloses that gap; this invalidation does
// not close it.

export const nomineeBankMaskingScheduleKey = (pariwarId: string) =>
  ['nominee-bank-masking-schedule', pariwarId] as const;

/** The setting is not the one the person was shown (409, Story 11b.24). */
export const NOMINEE_BANK_MASKING_VERSION_CONFLICT = 'nominee_bank_masking.version_conflict';

/** The Pariwar's current masking schedule. */
export function useNomineeBankMaskingSchedule(pariwarId: string) {
  return useQuery({
    queryKey: nomineeBankMaskingScheduleKey(pariwarId),
    queryFn: () => api.getNomineeBankMaskingSchedule(pariwarId),
  });
}

/**
 * Set the schedule (every direction), then refresh the query.
 * Story 11b.24: the PAGE supplies the `Idempotency-Key` (`attemptKey`). After an error the query is refreshed ONLY for a version
 * conflict: after a lost answer a reload would show the person their own change as somebody's newer one.
 * `networkMode: 'always'` — by default a save made offline is held, silently, until the connection returns; the person must be told.
 */
export function useSetNomineeBankMaskingSchedule(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: (vars: { body: Parameters<typeof api.setNomineeBankMaskingSchedule>[1]; idempotencyKey: string }) =>
      api.setNomineeBankMaskingSchedule(pariwarId, vars.body, vars.idempotencyKey),
    onSuccess: (row) => {
      // ⚠ Never an OLDER answer over a newer setting already held: a retry with the same key gets the FIRST answer back, and by then
      // the setting may have been changed again. The page would show the old one as the setting in force until the reload landed,
      // and for good if that reload failed (code review 2026-12-27).
      qc.setQueryData<Awaited<ReturnType<typeof api.getNomineeBankMaskingSchedule>>>(nomineeBankMaskingScheduleKey(pariwarId), (held) =>
        held && held.version !== null && row.version !== null && held.version > row.version ? held : row,
      );
      void qc.invalidateQueries({ queryKey: nomineeBankMaskingScheduleKey(pariwarId) });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === NOMINEE_BANK_MASKING_VERSION_CONFLICT) {
        void qc.invalidateQueries({ queryKey: nomineeBankMaskingScheduleKey(pariwarId) });
      }
    },
  });
}

// ── Per-Pariwar DRIVE TARGET: who may see it (Story 11b.13; Story 11b.18) ─────
// ONE server-gated resource. ⭐⭐ The query 403s for a
// `pariwar_admin`, and that is an ORDINARY OUTCOME (`2026-09-04-190` cl.7(c)) — the page says who decides
// rather than rendering an error. ⛔ Do NOT add `retry` to it: retrying a ruled 403
// three times would delay the page for every Pariwar Admin to re-learn the same answer.
//
// ⚠⛔ A NOTE FOR WHOEVER EDITS THE PROSE IN THIS BLOCK (found 2026-09-06, Story 11b.13).
// `apps/admin/tests/directory-publication-terminology.test.ts` scans a SLICE of THIS FILE — from
// the `Directory-publication kill switch` marker to the `Verifier-console surface` marker — for the
// three adverbs of immediacy `2026-08-21-147` cl.1(d) forbids. ⇒ that slice contains this block and
// the masking block too, ⛔ not only the directory-publication one. A source scan cannot tell a
// CLAIM about a control's propagation from an unrelated English sentence, so an innocent use of one
// of those words here fails a gate about a DIFFERENT control.
// ⭐ Recorded rather than "fixed" by narrowing the gate's markers: narrowing it would REDUCE
// coverage of the control it exists to protect, on a story that has no business touching it. ⛔ Do
// not narrow it; just avoid those three words in this slice.

export const driveTargetVisibilityKey = (pariwarId: string) =>
  ['drive-target-visibility', pariwarId] as const;

/**
 * A fresh idempotency key, safe outside a secure context.
 *
 * ⚠⛔ `crypto.randomUUID` is **SECURE-CONTEXT-GATED** (code review Pass 2 / G3). Over plain
 * `http://` on a LAN or staging host it is `undefined`, and the previous unguarded call meant the
 * operator's Save rendered *"crypto.randomUUID is not a function"* as the submit error. ⭐ The repo
 * already guards it elsewhere (`SurveyEditor.tsx`, `GroundInspectionPage.tsx` via `globalThis.crypto`).
 * ⛔ The fallback is ⛔ NOT for cryptographic use — it only has to be unique per operator attempt.
 */
export function newIdempotencyKey(): string {
  const c: Crypto | undefined = globalThis.crypto;
  if (typeof c?.randomUUID === 'function') return c.randomUUID();
  return `dt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/** One write attempt's key and the exact request body it was minted for (see {@link attemptKey}). */
export interface AttemptKey {
  readonly sig: string;
  readonly key: string;
  /** The answer to this attempt was lost, so it may have been saved: see {@link noteAttemptOutcome}. Set by 11b.24's pages only. */
  readonly outcomeUnknown?: boolean;
}

/**
 * The Idempotency-Key for a write whose body can still be edited between attempts (Story 12.2 review RP18). The server
 * replays the FIRST recorded result for a key it has already succeeded under, whatever the new body says — so a key kept
 * across an edit would silently drop that edit whenever the first attempt succeeded but its 2xx never reached the browser.
 * An UNCHANGED body keeps its key (a genuine retry still replays, which is the point of the key); a CHANGED body gets a new
 * one. `ref` holds the current attempt; set it to null to start a fresh attempt (after a success or a cancel).
 */
export function attemptKey(ref: { current: AttemptKey | null }, body: unknown): string {
  const sig = JSON.stringify(body);
  if (ref.current === null || ref.current.sig !== sig) ref.current = { sig, key: newIdempotencyKey() };
  return ref.current.key;
}

/**
 * Record what an answer says about the attempt in `ref` (Story 11b.24 code review, 2026-12-27). Call it from the page's `onError`.
 *
 * An UNKNOWN outcome (no answer, or a gateway's 502 / 503 / 504) marks the attempt: the change may have been saved. The mark is on
 * the ATTEMPT, ⛔ not read from the save's last error. A later answer to the same attempt that settles nothing (a step-up prompt,
 * "still being saved", a server fault) replaces that error and must not erase the mark, or the next press goes out as a new attempt
 * and the change is saved a second time. Only a VERSION CONFLICT removes it: the server has then said that this attempt's change
 * is not the newest, and the person decides again. A success ends the attempt (the page sets the ref to `null`).
 */
export function noteAttemptOutcome(ref: { current: AttemptKey | null }, error: unknown, versionConflictCode: string): void {
  if (ref.current === null) return;
  if (api.isOutcomeUnknown(error)) ref.current = { ...ref.current, outcomeUnknown: true };
  else if (error instanceof ApiError && error.code === versionConflictCode) ref.current = { ...ref.current, outcomeUnknown: false };
}

/**
 * The body to send for a write that carries the version the person saw (Story 11b.24 code review, 2026-12-27).
 *
 * After a save whose outcome is UNKNOWN the page says *"try again without changing anything: it will not be saved twice"*. That is
 * true only if the second request is the SAME request: same body, so the same key. But the version the form holds can move between
 * the two presses: the save had landed, the page loaded the person's own new version, and emptying a field counted as an undone
 * edit, so the form followed it. The retyped change then went out with the newer version, as a NEW attempt, and was saved a second
 * time. So: while the attempt in `ref` is marked as outcome-unknown ({@link noteAttemptOutcome}), a body that differs from it ONLY
 * in the version is that attempt again, and goes out with the version (and so the key) it had. A body that differs in anything else
 * is a new change and is sent as it is.
 *
 * ⚠ KNOWN LIMITS (both in `deferred-work.md`). It cannot tell "try again" from "put it back on purpose". (1) The first save landed,
 * somebody then changed the setting again, and the person enters the same values once more: the server answers with the FIRST save
 * and writes nothing. The amount page then names that earlier version, under the newer one in the history; the masking page shows no
 * "Saved" line (it is true only while that version is the setting). The next press is a new attempt and does write. (2) The first
 * try never reached the server and somebody changed the setting: the same values are refused once as a conflict, which removes the mark.
 */
export function sameAttemptBody<T extends object>(ref: { current: AttemptKey | null }, body: T, versionField: keyof T & string): T {
  if (ref.current === null || ref.current.outcomeUnknown !== true) return body;
  const previous = JSON.parse(ref.current.sig) as Record<string, unknown>;
  if (!(versionField in previous)) return body;
  const again = { ...body, [versionField]: previous[versionField] };
  return JSON.stringify(again) === ref.current.sig ? again : body;
}

/**
 * The Pariwar's reveal switches. ⛔ 403 for anyone but a `super_admin` — EXPECTED, ⛔ not an error
 * to surface.
 *
 * ⚠⛔ `retry: false` is REDUNDANT and its old justification was COUNTERFACTUAL (code review Pass 2 /
 * G3). It read *"so a Pariwar Admin's page settles on the ruled denial in one round trip rather than
 * three"* — but `createQueryClient` sets `retry: false` **app-wide**, so there was ⛔ never a
 * three-retry behaviour to prevent. ⭐ It is kept as a LOCAL, EXPLICIT statement of a property this
 * page depends on (a ruled 403 must not be retried), so a future change to the global default cannot
 * silently reintroduce one — but ⛔ do not describe it as fixing something.
 * ⭐ The conclusion drawn from it in `DriveTargetPage` still holds, for the real reason: ⛔ no
 * auto-recovery ⇒ the retry affordance is owed.
 */
export function useDriveTargetVisibility(pariwarId: string) {
  return useQuery({
    queryKey: driveTargetVisibilityKey(pariwarId),
    queryFn: () => api.getDriveTargetVisibility(pariwarId),
    retry: false,
  });
}

/**
 * Set the reveal switches, then refresh the query.
 * The PAGE supplies the `Idempotency-Key` (`attemptKey`). ⛔ After an error nothing is loaded again (`2026-12-28-703` item 2): after a
 * lost answer a reload could show the person their own change as if somebody else had made it.
 * `networkMode: 'always'` — by default a save made offline is held, silently, until the connection returns; the person must be told.
 * `again` — this key was sent before. The answer may then be the FIRST save's, recorded earlier, and somebody may have decided
 * differently since: it is ⛔ not put in the cache as the current record. The page does not wait for the read that follows: the save is
 * confirmed, and that read can be slow, fail, or be held while offline (`2026-12-28-705`).
 * `readBefore` — which read of the record the page held when the answer came (`dataUpdatedAt`). A different one was read AFTER the save.
 */
export function useSetDriveTargetVisibility(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: async (vars: {
      body: Parameters<typeof api.setDriveTargetVisibility>[1];
      idempotencyKey: string;
      again: boolean;
      /** When the decision was recorded that the page held as this attempt was FIRST sent. */
      heldAt: string | null;
    }) => ({
      row: await api.setDriveTargetVisibility(pariwarId, vars.body, vars.idempotencyKey),
      readBefore: qc.getQueryState(driveTargetVisibilityKey(pariwarId))?.dataUpdatedAt ?? 0,
    }),
    onSuccess: ({ row }, { again, heldAt }) => {
      // ⚠ An answer can arrive after a NEWER decision was read (a colleague was quicker than the answer): the newer one stays. ⛔ Not one
      // that was already there when the save was sent: it is older, whatever the clock of another server wrote on it (`2026-12-28-706`).
      if (!again) {
        qc.setQueryData<typeof row>(driveTargetVisibilityKey(pariwarId), (held) =>
          held?.updatedAt && held.updatedAt !== heldAt && row.updatedAt && Date.parse(held.updatedAt) > Date.parse(row.updatedAt) ? held : row,
        );
      }
      void qc.invalidateQueries({ queryKey: driveTargetVisibilityKey(pariwarId) }); // it also cancels an older read still under way
    },
  });
}

// ── Pariwar Sahyog totals (Story 11b.7) — the strip at the top of Reconciliation review. ──
// Cache-disabled by the createQueryClient defaults (`retry: false`, `staleTime: 0` app-wide). The key
// carries the `pariwarId`, so a scope switch never serves another Pariwar's totals from cache. The
// four reconciliation actions also invalidate it (`useReconciliationActions`), because they move
// exactly the confirmations these totals count.

export const sahyogTotalsKey = (pariwarId: string) => ['sahyog-totals', pariwarId] as const;

/** The Pariwar's Sahyog totals (drives, live drives, members, confirmed amount — or `unavailable`). */
export function useSahyogTotals(pariwarId: string) {
  return useQuery({
    queryKey: sahyogTotalsKey(pariwarId),
    queryFn: () => api.getSahyogTotals(pariwarId),
  });
}

// ── Verifier-console surface (Story 6.10) — the READ-ONLY bounded compound signals view. ──
// A ₹50L-stakes strong-consistency read: cache-disabled by the createQueryClient defaults (staleTime/
// gcTime 0, refetchOnMount 'always', no IndexedDB persister — §4.5, D7). The query key carries the
// effective `pariwarId` + `claimCaseId` (AC3/D8) so a scope switch (or a different claim) never serves
// another scope's packet from client cache — cache-key isolation matches the server's cache-disabled
// behavior. `claim.verify` is a per-Pariwar district grant, so the client only gates on a live session.

export const verifierConsoleKey = (pariwarId: string, claimCaseId: string) =>
  ['verifier-console', pariwarId, claimCaseId] as const;

/** The bounded compound verifier-console packet for one claim (enabled once both ids are known). */
export function useVerifierConsole(pariwarId: string, claimCaseId: string | null) {
  return useQuery({
    queryKey: verifierConsoleKey(pariwarId, claimCaseId ?? ''),
    queryFn: () => api.getVerifierConsole(pariwarId, claimCaseId as string),
    enabled: Boolean(claimCaseId),
  });
}

// ── Nominee BANK + NAME CHECK write/read surface (Story 6.18). ──
// ⚠ SECTION BANNER CORRECTED 2026-09-22 (code review). The Story 6.11 banner below used to sit
// HERE, above the 6.18 hooks — so a reader scanning section headers attributed this whole block to
// the verifier adjudication surface, and the 6.11 mutations it actually describes had ⛔ no banner
// at all. Moved down to the functions it is about.

/** Story 6.18 (AC7) — the helpline operator records both disbursement accounts after filing. */
export function useRecordHelplineNomineeBank(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.recordHelplineNomineeBank>[2]) =>
      api.recordHelplineNomineeBank(pariwarId, claimCaseId, body),
    // The names view is the AC2 read — it must refetch once the accounts exist, or the operator
    // would be shown "no bank accounts" immediately after recording them.
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: nomineeNameCheckKey(pariwarId, claimCaseId) });
      // ⭐ … and the PRESENCE view, which is what `recorded` and the correction banner read.
      // Without this the card stayed on the form after a successful save.
      void qc.invalidateQueries({ queryKey: nomineeBankStatusKey(pariwarId, claimCaseId) });
      // ⭐ A correction moves `updated_at`, which makes the District Admin's check STALE — so a
      // claim can leave (or enter) the correction queue on this write.
      void qc.invalidateQueries({ queryKey: claimsUnderCorrectionKey(pariwarId) });
    },
  });
}

// ── The neighbours' answers for a LATER approver (Story 6.27b, PM24) ────────────────────────────────────
export const claimPeerAnswersKey = (pariwarId: string, claimCaseId: string) => ['claim-peer-answers', pariwarId, claimCaseId] as const;
const claimPeerAnswersReadKey = (pariwarId: string, claimCaseId: string, readId: string) =>
  [...claimPeerAnswersKey(pariwarId, claimCaseId), readId] as const;

/**
 * The neighbours' answers, ON DEMAND — mounted ONLY inside an open disclosure, so ⛔ request fires as a side effect of
 * rendering a card (up to 1,500 on the cycle-freeze list). Each opening has its OWN `readId`, so another disclosure's
 * cached response can ⛔ never be displayed before this read rechecks visibility. Each fetch is an
 * AUDITED read that may decrypt a call-back number ⇒ ⛔ refetch on window focus or reconnect (an audit line for a read
 * nobody performed) and ⛔ automatic retry (each open is ONE read; a failure shows "could not be shown" and the approver
 * re-opens — a 404 is ⛔ at an approving step, a settled answer). ⛔ Never matched by a broad invalidation either — see
 * `isNotAnAuditedOnDemandRead` (review S2).
 * ⚠ DEV ONLY (review S16): under `<StrictMode>` (`main.tsx`) ONE opening issues TWO audited reads — React's simulated
 * unmount runs the forget/cancel cleanup, which aborts the first fetch (its consumed `signal`), and the simulated remount
 * fetches again. A development server's audit trail shows the pair; a production build (⛔ no StrictMode double-invoke) is
 * unaffected — one opening, one read.
 */
export function useClaimPeerAnswers(pariwarId: string, claimCaseId: string, readId: string) {
  return useQuery({
    queryKey: claimPeerAnswersReadKey(pariwarId, claimCaseId, readId),
    queryFn: ({ signal }) => api.getClaimPeerAnswers(pariwarId, claimCaseId, signal),
    gcTime: 0,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
}

/** ⭐ FORGET/cancel THIS opening on close, unmount or scope change — a reopen is a fresh, audited read. */
export function useForgetClaimPeerAnswers(pariwarId: string, claimCaseId: string, readId: string) {
  const qc = useQueryClient();
  return useCallback(() => {
    qc.removeQueries({ queryKey: claimPeerAnswersReadKey(pariwarId, claimCaseId, readId), exact: true });
  }, [qc, pariwarId, claimCaseId, readId]);
}

// ── Nominee NAME CHECK (Story 6.18) ──────────────────────────────────────────
export const nomineeNameCheckKey = (pariwarId: string, claimCaseId: string) =>
  ['nominee-name-check', pariwarId, claimCaseId] as const;

/**
 * The two names, on demand. ⭐ `enabled` is caller-controlled so the console can fetch this ONLY
 * when a District Admin opens the disclosure — the read decrypts a LIVING nominee's Tier-1 name and
 * writes an audit line, so it must ⛔ never fire as a side effect of rendering a list.
 *
 * ⭐ And it is EXPLICITLY OPTED OUT OF BACKGROUND REFETCHING, and that is a PII
 * decision, ⛔ not a performance one (code review 2026-09-20).
 *
 * ⚠⚠ Every fetch of this endpoint DECRYPTS a living nominee's Tier-1 name and writes an
 * `admin_nominee_name_check.read` audit line whose whole purpose is to record that a named human
 * LOOKED. On the client defaults (`refetchOnWindowFocus` is TanStack's `true`), simply alt-tabbing
 * away and back while a disclosure was open re-fired the request — so the audit trail filled with
 * "reads" nobody performed, and a living person's name was re-decrypted for a window focus event.
 * An audit line that fires without a human is worse than no audit line: it makes the real ones
 * unreadable.
 * ⛔ Do not remove these two flags to "keep the panel fresh". Staleness here is handled by explicit
 * invalidation after a write, which is a deliberate act by the same human.
 */
export function useNomineeNameCheck(pariwarId: string, claimCaseId: string | null, enabled = true) {
  return useQuery({
    queryKey: nomineeNameCheckKey(pariwarId, claimCaseId ?? ''),
    queryFn: () => api.getNomineeNameCheck(pariwarId, claimCaseId as string),
    enabled: Boolean(claimCaseId) && enabled,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/**
 * ⭐ FORGET the decrypted names when a disclosure CLOSES (code review 2026-09-23b). A closed
 * disclosure keeps its observer mounted with `enabled: false`, so `gcTime: 0` never starts and a
 * living nominee's Tier-1 name stayed in the QueryClient for the host's lifetime — one per card on
 * the cycle-freeze list. On reopen the cached names also rendered BEFORE the new audited read
 * returned (and beside "could not be loaded" if it failed). Removing the entry on close means a
 * reopen is a fresh, audited look, shown only once it succeeds.
 */
export function useForgetNomineeNameCheck(pariwarId: string, claimCaseId: string | null) {
  const qc = useQueryClient();
  /** Forget THIS claim's names — or, given an id, that claim's (the console forgets the PREVIOUS
   *  claim's on a claim change). */
  return (otherClaimCaseId?: string) => {
    qc.removeQueries({
      queryKey: nomineeNameCheckKey(pariwarId, otherClaimCaseId ?? claimCaseId ?? ''),
      exact: true,
    });
  };
}

// ⭐ Story 6.22 (code review 2026-11-02, RC3): the fraud console read DECRYPTS staff notes and the helpline's per-member list is audited
// (RB9) — both are on-demand audited reads; their keys are defined HERE, above the set (a `const` used before its definition is a TDZ throw).
export const memberFraudClaimsKey = (pariwarId: string, memberId: string) => ['member-fraud-claims', pariwarId, memberId] as const;
export const fraudInvestigationKey = (pariwarId: string, claimCaseId: string) => ['fraud-investigation', pariwarId, claimCaseId] as const;
// Story 6.22c — both DECRYPT names, numbers and (for those who decide) staff notes, and are audited: the same on-demand class.
export const nomineeInvestigationKey = (pariwarId: string, claimCaseId: string) => ['nominee-investigation', pariwarId, claimCaseId] as const;
export const successionKey = (pariwarId: string, claimCaseId: string) => ['succession', pariwarId, claimCaseId] as const;
// Story 6.22d — the fraud register's read is AUDITED and, in the origin Pariwar, DECRYPTS the steps' reasons: the same on-demand class.
export const fraudRegisterKey = (pariwarId: string) => ['fraud-register', pariwarId] as const;

// Story 6.39c — a trustee's case shows names, dates and written reasons, and is audited: the same on-demand class.
export const lapseCaseKey = (pariwarId: string, claimCaseId: string) => ['lapse-case', pariwarId, claimCaseId] as const;
// Story 6.16a — an appeal's case shows the dead member's name and staff notes, and is audited: the same on-demand class.
/**
 * ⭐ Story 6.43 — what the family sent, and who may take a paper in. `box` is the opened box's own id: a box opened again asks the server again,
 * ⛔ the last one's answer (another step may have begun, and with it another answer to "may this person read it").
 */
export const appealFamilyKey = (pariwarId: string, claimCaseId: string, box: string) => ['appeal-family', pariwarId, claimCaseId, box] as const;
export const appealPaperReceiversKey = (pariwarId: string, claimCaseId: string, box: string) => ['appeal-paper-receivers', pariwarId, claimCaseId, box] as const;
export const appealCaseKey = (pariwarId: string, claimCaseId: string) => ['appeal-case', pariwarId, claimCaseId] as const;

/**
 * ⭐ Story 6.27b (review S2) — the predicate every BROAD invalidation passes, so it can ⛔ never refetch an on-demand,
 * AUDITED read: the neighbours' answers (`claim-peer-answers`), the nominee name check (`nominee-name-check`) and — Story 6.22 —
 * the fraud console read (`fraud-investigation`, which decrypts staff notes) and the helpline's per-member list
 * (`member-fraud-claims`). Each fetch decrypts a living person's PII or a staff note and writes an audit line that must mean a
 * human LOOKED — an open disclosure refetched as a side effect of an UNRELATED write (e.g. "Close this claim") is a read nobody
 * performed. A write that really changes one of them invalidates it by its OWN key (the name-check writes, the fraud writes), a
 * deliberate act by the same human.
 */
const AUDITED_ON_DEMAND_READ_PREFIXES: ReadonlySet<unknown> = new Set([
  claimPeerAnswersKey('', '')[0],
  nomineeNameCheckKey('', '')[0],
  fraudInvestigationKey('', '')[0],
  memberFraudClaimsKey('', '')[0],
  fraudRegisterKey('')[0],
  nomineeInvestigationKey('', '')[0],
  successionKey('', '')[0],
  lapseCaseKey('', '')[0],
  appealCaseKey('', '')[0],
  appealFamilyKey('', '', '')[0],
  appealPaperReceiversKey('', '', '')[0],
]);
export function isNotAnAuditedOnDemandRead(query: Query): boolean {
  return !AUDITED_ON_DEMAND_READ_PREFIXES.has(query.queryKey[0]);
}

/**
 * Story 6.18 (AC6/AC7) — what is ACTUALLY on file for this claim.
 * ⭐ The helpline card's `recorded` and its correction banner both come from here, ⛔ not from page
 * state: a server read is the only answer that is right for a claim the operator did not file in
 * this session, survives a change of claim, and survives a reload.
 */
export const nomineeBankStatusKey = (pariwarId: string, claimCaseId: string) =>
  ['nominee-bank-status', pariwarId, claimCaseId] as const;

export function useNomineeBankStatusHelpline(pariwarId: string, claimCaseId: string | null) {
  return useQuery({
    queryKey: nomineeBankStatusKey(pariwarId, claimCaseId ?? ''),
    queryFn: () => api.getNomineeBankStatusHelpline(pariwarId, claimCaseId as string),
    enabled: Boolean(claimCaseId),
  });
}

// ── Story 6.19a — the claim CONTACT RECORD ──────────────────────────────────────────────────────────────
export const claimContactPresenceKey = (pariwarId: string, claimCaseId: string) =>
  ['claim-contact-presence', pariwarId, claimCaseId] as const;
export const claimContactDetailsKey = (pariwarId: string, claimCaseId: string) =>
  ['claim-contact-details', pariwarId, claimCaseId] as const;

/** The PRESENCE-only read — ⛔ no value, so it may refetch; it is audited (one line per read). */
export function useClaimContactPresence(pariwarId: string, claimCaseId: string | null) {
  return useQuery({
    queryKey: claimContactPresenceKey(pariwarId, claimCaseId ?? ''),
    queryFn: () => api.getClaimContactPresence(pariwarId, claimCaseId as string),
    enabled: Boolean(claimCaseId),
    refetchOnWindowFocus: false,
  });
}

/** The PLAINTEXT read-back — DECRYPTED and audited per read, so it runs ONLY when the operator asks
 *  (`enabled`), ⛔ never on a background refetch. */
export function useClaimContactDetails(pariwarId: string, claimCaseId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: claimContactDetailsKey(pariwarId, claimCaseId ?? ''),
    queryFn: () => api.getClaimContactDetails(pariwarId, claimCaseId as string),
    enabled: Boolean(claimCaseId) && enabled,
    refetchOnWindowFocus: false,
    staleTime: Infinity,
  });
}

/** The helpline's contact write. A success refreshes the presence read (the response carries it too) and
 *  drops any cached plaintext read-back, which is now stale.
 *  ⭐ Review 2026-09-29: `claimCaseId` travels in the mutate-time VARIABLES, not as a hook param — a
 *  hook-level `useMutation({ onSuccess })` rebinds to the LATEST render's closure while a mutation is still
 *  pending (TanStack Query v5), so a claim switch mid-save could otherwise write a settling response into
 *  the WRONG claim's cache entry. `variables` are always the ones the settling call was made with. */
export function useRecordHelplineClaimContact(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ claimCaseId, body }: { claimCaseId: string; body: Parameters<typeof api.recordHelplineClaimContact>[2] }) =>
      api.recordHelplineClaimContact(pariwarId, claimCaseId, body),
    onSuccess: (res, { claimCaseId }) => {
      qc.setQueryData(claimContactPresenceKey(pariwarId, claimCaseId), res.presence);
      qc.removeQueries({ queryKey: claimContactDetailsKey(pariwarId, claimCaseId) });
    },
  });
}

/** The queue's key PREFIX — every invalidation uses it, so both views (all / escalated) refresh. */
export const claimsUnderCorrectionKey = (pariwarId: string) => ['claims-under-correction', pariwarId] as const;

/**
 * Story 6.18 (AC11) — the District Admin's CORRECTION QUEUE.
 *
 * ⭐ UNLIKE the per-claim names read, this one MAY refetch freely: it decrypts no member or nominee
 * NAME. ⚠ It does decrypt each Pariwar Admin's return note, and each one leaves its own
 * claim-locating audit line (2026-09-23b) — a staff-authored note, which is why a refetch is
 * acceptable here and ⛔ not on the names read. It is a work queue — stale is the wrong default.
 */
export function useClaimsUnderCorrection(pariwarId: string, opts: { readonly escalated?: boolean } = {}) {
  const escalated = opts.escalated === true;
  return useQuery({
    queryKey: [...claimsUnderCorrectionKey(pariwarId), escalated ? 'escalated' : 'all'],
    queryFn: () => api.getClaimsUnderCorrection(pariwarId, escalated ? { escalated: true } : {}),
  });
}

// ── Story 6.19b — the correction chase (keys (1) and (7)). Every write refreshes the queue (both views). ──────
// ⭐ `onSettled` RETURNS the invalidation's promise — the mutation stays `isPending` until the refetch lands, so the
// submit buttons stay disabled until the fresh `letters` / mark are on screen (a `void` here ended `isPending` first,
// and stale letters let staff double-submit into `limit_reached` / `already_delivered`).

const queuePrefix = claimsUnderCorrectionKey;

export function useChangeCorrectionMustAct(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.changeCorrectionMustAct>[2]) =>
      api.changeCorrectionMustAct(pariwarId, claimCaseId, body),
    onSettled: () => qc.invalidateQueries({ queryKey: queuePrefix(pariwarId) }),
  });
}

export function useRecordCorrectionLetter(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.recordCorrectionLetter>[2]) =>
      api.recordCorrectionLetter(pariwarId, claimCaseId, body),
    onSettled: () => qc.invalidateQueries({ queryKey: queuePrefix(pariwarId) }),
  });
}

export function useRecordCorrectionLetterDelivery(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { letterId: string; deliveredOn: string; file: File }) =>
      api.recordCorrectionLetterDelivery(pariwarId, claimCaseId, v.letterId, v.deliveredOn, v.file),
    onSettled: () => qc.invalidateQueries({ queryKey: queuePrefix(pariwarId) }),
  });
}

// ── Story 6.19c — the correction CLOSURE. Every write refreshes every queue it can move (the District Admin's
// correction queue, the Pariwar Admin's closure queue, the Super Admin's held claims, the inbox, the letters owed) and
// the cycle-freeze list (a decision moves the claim there). `onSettled` RETURNS the invalidation (6.19b's lesson: the
// buttons stay disabled until the fresh rows are on screen).

export const closureQueueKey = (pariwarId: string) => ['correction-closure-queue', pariwarId] as const;
export const escalatedClosuresKey = (pariwarId: string) => ['correction-escalations', pariwarId] as const;
export const escalatedClosureKey = (pariwarId: string, claimCaseId: string) =>
  ['correction-escalation', pariwarId, claimCaseId] as const;
export const directionInboxKey = (pariwarId: string) => ['correction-direction-inbox', pariwarId] as const;
export const closureLettersOwedKey = (pariwarId: string) => ['correction-closure-letters', pariwarId] as const;

function useInvalidateClosureViews(pariwarId: string) {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: claimsUnderCorrectionKey(pariwarId) }),
      qc.invalidateQueries({ queryKey: closureQueueKey(pariwarId) }),
      qc.invalidateQueries({ queryKey: escalatedClosuresKey(pariwarId) }),
      qc.invalidateQueries({ queryKey: ['correction-escalation', pariwarId] }),
      qc.invalidateQueries({ queryKey: directionInboxKey(pariwarId) }),
      qc.invalidateQueries({ queryKey: closureLettersOwedKey(pariwarId) }),
      qc.invalidateQueries({ queryKey: ['cycle-freeze-pending', pariwarId] }),
    ]);
}

export function useRequestCorrectionClosure(pariwarId: string, claimCaseId: string) {
  const invalidate = useInvalidateClosureViews(pariwarId);
  return useMutation({
    mutationFn: (note: string) => api.requestCorrectionClosure(pariwarId, claimCaseId, note),
    onSettled: invalidate,
  });
}

export function useRecordNoCorrectionNeeded(pariwarId: string, claimCaseId: string) {
  const invalidate = useInvalidateClosureViews(pariwarId);
  return useMutation({
    mutationFn: (note: string) => api.recordNoCorrectionNeeded(pariwarId, claimCaseId, note),
    onSettled: invalidate,
  });
}

/** The Pariwar Admin's closure decisions (key (3)) — a work queue, refetched freely (staff notes only, ⛔ names). */
export function useClosureQueue(pariwarId: string) {
  return useQuery({ queryKey: closureQueueKey(pariwarId), queryFn: () => api.getClosureQueue(pariwarId) });
}

export function useDecideCorrectionClosure(pariwarId: string) {
  const invalidate = useInvalidateClosureViews(pariwarId);
  return useMutation({
    mutationFn: (v: { claimCaseId: string; body: Parameters<typeof api.decideCorrectionClosure>[2] }) =>
      api.decideCorrectionClosure(pariwarId, v.claimCaseId, v.body),
    onSettled: invalidate,
  });
}

export function useApproveNoCorrectionNeeded(pariwarId: string) {
  const invalidate = useInvalidateClosureViews(pariwarId);
  return useMutation({
    // Story 6.23b (EA6b) — the optional `{ warning_reason_code, note }` while a warning shows.
    mutationFn: (v: { claimCaseId: string; body?: Parameters<typeof api.approveNoCorrectionNeeded>[2] }) =>
      api.approveNoCorrectionNeeded(pariwarId, v.claimCaseId, v.body ?? {}),
    onSettled: invalidate,
  });
}

export function useKeepNoCorrectionNeeded(pariwarId: string) {
  const invalidate = useInvalidateClosureViews(pariwarId);
  return useMutation({
    mutationFn: (v: { claimCaseId: string; body: Parameters<typeof api.keepNoCorrectionNeeded>[2] }) =>
      api.keepNoCorrectionNeeded(pariwarId, v.claimCaseId, v.body),
    onSettled: invalidate,
  });
}

/** The Super Admin's held claims (key (5)). */
export function useEscalatedClosures(pariwarId: string) {
  return useQuery({ queryKey: escalatedClosuresKey(pariwarId), queryFn: () => api.getEscalatedClosures(pariwarId) });
}

/**
 * ONE held claim's decision surface (key (5)). It decrypts staff NOTES (⛔ names) and writes an audit line per read —
 * ⛔ refetched on window focus (an audit line must mean a human looked), the name-check read's precedent.
 */
export function useEscalatedClosure(pariwarId: string, claimCaseId: string | null) {
  return useQuery({
    queryKey: escalatedClosureKey(pariwarId, claimCaseId ?? ''),
    queryFn: () => api.getEscalatedClosure(pariwarId, claimCaseId!),
    enabled: claimCaseId !== null,
    refetchOnWindowFocus: false,
  });
}

export function usePlaceClosureUnderReview(pariwarId: string, claimCaseId: string) {
  const invalidate = useInvalidateClosureViews(pariwarId);
  return useMutation({
    mutationFn: (note: string) => api.placeClosureUnderReview(pariwarId, claimCaseId, note),
    onSettled: invalidate,
  });
}

export function useRecordClosureDirection(pariwarId: string, claimCaseId: string) {
  const invalidate = useInvalidateClosureViews(pariwarId);
  return useMutation({
    mutationFn: (body: Parameters<typeof api.recordClosureDirection>[2]) => api.recordClosureDirection(pariwarId, claimCaseId, body),
    onSettled: invalidate,
  });
}

export function useDecideEscalatedClosure(pariwarId: string, claimCaseId: string) {
  const invalidate = useInvalidateClosureViews(pariwarId);
  return useMutation({
    mutationFn: (body: Parameters<typeof api.decideEscalatedClosure>[2]) => api.decideEscalatedClosure(pariwarId, claimCaseId, body),
    onSettled: invalidate,
  });
}

/** The caller's own unanswered directions (D18). */
export function useDirectionInbox(pariwarId: string) {
  return useQuery({ queryKey: directionInboxKey(pariwarId), queryFn: () => api.getDirectionInbox(pariwarId) });
}

export function useRespondToClosureDirection(pariwarId: string) {
  const invalidate = useInvalidateClosureViews(pariwarId);
  return useMutation({
    mutationFn: (v: { claimCaseId: string; directionId: string; response: string }) =>
      api.respondToClosureDirection(pariwarId, v.claimCaseId, v.directionId, v.response),
    onSettled: invalidate,
  });
}

/** The closure letters owed (`-274` 2, key (1)). */
export function useClosureLettersOwed(pariwarId: string) {
  return useQuery({ queryKey: closureLettersOwedKey(pariwarId), queryFn: () => api.getClosureLettersOwed(pariwarId) });
}

export function useRecordClosureLetter(pariwarId: string, claimCaseId: string) {
  const invalidate = useInvalidateClosureViews(pariwarId);
  return useMutation({
    mutationFn: (body: Parameters<typeof api.recordClosureLetter>[2]) => api.recordClosureLetter(pariwarId, claimCaseId, body),
    onSettled: invalidate,
  });
}

export function useRecordClosureLetterDelivery(pariwarId: string, claimCaseId: string) {
  const invalidate = useInvalidateClosureViews(pariwarId);
  return useMutation({
    mutationFn: (v: { letterId: string; deliveredOn: string; file: File }) =>
      api.recordClosureLetterDelivery(pariwarId, claimCaseId, v.letterId, v.deliveredOn, v.file),
    onSettled: invalidate,
  });
}

// ── Story 6.19d — the replacement-certificate reminder (key (1)) ──────────────────────────────────────────────
// `onSettled` RETURNS the invalidation (6.19b's lesson): the mutation stays pending until the fresh list is on screen,
// so the submit stays disabled through the refetch (the 6.19b double-submit finding).

export const certificateRemindersKey = (pariwarId: string) => ['certificate-reminders', pariwarId] as const;

export function useCertificateReminders(pariwarId: string) {
  return useQuery({ queryKey: certificateRemindersKey(pariwarId), queryFn: () => api.getCertificateReminders(pariwarId) });
}

export function useRecordCertificateLetter(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.recordCertificateLetter>[2]) => api.recordCertificateLetter(pariwarId, claimCaseId, body),
    onSettled: () => qc.invalidateQueries({ queryKey: certificateRemindersKey(pariwarId) }),
  });
}

export function useRecordCertificateLetterDelivery(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { letterId: string; deliveredOn: string; file: File }) =>
      api.recordCertificateLetterDelivery(pariwarId, claimCaseId, v.letterId, v.deliveredOn, v.file),
    onSettled: () => qc.invalidateQueries({ queryKey: certificateRemindersKey(pariwarId) }),
  });
}

// ── Story 6.37c (LD10) — the call record. A call refreshes the list it was recorded from AND the other chase's (a
// reached call ends the person's follow-ups on BOTH chases). `onSettled` RETURNS the invalidation (the submit stays
// disabled until the fresh rows are on screen). ⚠ A per-person form reads the outcome from `mutateAsync` — ⛔ per-call
// callbacks (TanStack keeps only the latest call's).

export function useRecordContactCall(pariwarId: string, claimCaseId: string, chase: 'correction' | 'certificate') {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { body: Parameters<typeof api.recordCorrectionContactCall>[2]; idempotencyKey: string }) =>
      chase === 'correction'
        ? api.recordCorrectionContactCall(pariwarId, claimCaseId, v.body, v.idempotencyKey)
        : api.recordCertificateContactCall(pariwarId, claimCaseId, v.body, v.idempotencyKey),
    // Review P28 — `allSettled`, not `all`: a failed invalidation of ONE list must ⛔ stop the other from running, and
    // ⛔ reject this returned promise (an unhandled rejection outside `save()`'s own try/catch) — either list's
    // next natural refetch recovers it. A rejection is logged (⛔ swallowed silently) so a persistently broken query
    // key surfaces in the console rather than just failing invisibly forever.
    onSettled: () =>
      Promise.allSettled([
        qc.invalidateQueries({ queryKey: queuePrefix(pariwarId) }),
        qc.invalidateQueries({ queryKey: certificateRemindersKey(pariwarId) }),
      ]).then((results) => {
        for (const r of results) if (r.status === 'rejected') console.error('[contact-call] invalidateQueries failed', r.reason);
      }),
  });
}

/** (6) The helpline's re-file confirmation. */
export function useRecordRefileConfirmation(pariwarId: string) {
  return useMutation({
    mutationFn: (v: { closedClaimCaseId: string; note: string }) =>
      api.recordRefileConfirmation(pariwarId, v.closedClaimCaseId, v.note),
  });
}

export function usePostNomineeNameCheck(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.postNomineeNameCheck>[2]) =>
      api.postNomineeNameCheck(pariwarId, claimCaseId, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: nomineeNameCheckKey(pariwarId, claimCaseId) });
      // The console's own read carries the AC8 flag + the approve-enablement, so it must refetch too.
      void qc.invalidateQueries({ queryKey: verifierConsoleKey(pariwarId, claimCaseId) });
      // ⭐ A fresh PASSING check is what RESUBMITS a returned claim, so it drops off the queue.
      void qc.invalidateQueries({ queryKey: claimsUnderCorrectionKey(pariwarId) });
    },
    // ⭐⭐ AND ON ERROR — the R9 hooks' precedent, and here it is load-bearing (code review
    // 2026-09-20). The commonest failure on this route is a STALENESS 409, which means the accounts
    // or the declaration moved under the District Admin. Without this the panel kept the OLD token,
    // so "try again" resent the identical stale body and 409'd forever. Refetching turns a dead end
    // into the D5 loop working as ruled: new names, new tokens, look again.
    onError: () => {
      void qc.invalidateQueries({ queryKey: nomineeNameCheckKey(pariwarId, claimCaseId) });
      void qc.invalidateQueries({ queryKey: verifierConsoleKey(pariwarId, claimCaseId) });
    },
  });
}

// ── Verifier adjudication WRITE surface (Story 6.11) — the FIRST verifier WRITE. ──
// On success both mutations invalidate the console packet key so (e)/(f) + the audit trail refetch with
// the just-written decision (fresh present/empty; the new AuditTrailEntry).

/**
 * Story 6.23a (code review round 4) — a 409 means the server's view of THIS claim differs from the packet on screen (a
 * warning reason replaced in ANOTHER session, a warning that appeared, a late reason that now covers nothing). Refetch,
 * so the pickers drop a dead code and the late panel stops offering a form that 409s — ⛔ never a resubmit loop. (The
 * name-check hook's `onError` precedent; a 409 only, so a step-up 403 or a transient 5xx keeps the form as it was.)
 */
const invalidateConsoleOnConflict = (qc: QueryClient, pariwarId: string, claimCaseId: string) => (err: unknown) => {
  if (err instanceof ApiError && err.status === 409) void qc.invalidateQueries({ queryKey: verifierConsoleKey(pariwarId, claimCaseId) });
};

/** POST an approve / deny / escalate decision; refetches the console packet on success (and on a 409 — round 4). */
export function usePostVerifierDecision(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.postVerifierDecision>[2]) =>
      api.postVerifierDecision(pariwarId, claimCaseId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: verifierConsoleKey(pariwarId, claimCaseId) }),
    onError: invalidateConsoleOnConflict(qc, pariwarId, claimCaseId),
  });
}

/** Story 6.23a (NW14) — POST a late-warning reason; refetches the console packet (its warnings section) on success and
 *  on a 409 (round 4). */
export function usePostLateWarningReason(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.postLateWarningReason>[2]) => api.postLateWarningReason(pariwarId, claimCaseId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: verifierConsoleKey(pariwarId, claimCaseId) }),
    onError: invalidateConsoleOnConflict(qc, pariwarId, claimCaseId),
  });
}

/** POST a same-outcome revision (step-up-gated server-side); refetches the console packet on success. */
export function useReviseVerifierDecision(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.reviseVerifierDecision>[2]) =>
      api.reviseVerifierDecision(pariwarId, claimCaseId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: verifierConsoleKey(pariwarId, claimCaseId) }),
  });
}

/** POST a record/revise concealment-linkage assessment (Story 6.15); refetches the console packet on
 *  success so the concealment tri-state + the flagged banner re-render with the new signal. */
export function usePostConcealmentAssessment(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.postConcealmentAssessment>[2]) =>
      api.postConcealmentAssessment(pariwarId, claimCaseId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: verifierConsoleKey(pariwarId, claimCaseId) }),
  });
}

// ── State-Trustee cycle-freeze surface (Story 6.13) — the FIRST state_trustee-facing surface. ──
// The two-bucket pending list + per-claim decision + the step-up-gated bulk commit. On any write the
// pending list is invalidated so the buckets re-read the just-changed state.

export const cycleFreezePendingKey = (pariwarId: string) => ['cycle-freeze-pending', pariwarId] as const;

/** The two-bucket pending list (ready-to-freeze + escalated) for a Pariwar. */
export function useCycleFreezePending(pariwarId: string) {
  return useQuery({
    queryKey: cycleFreezePendingKey(pariwarId),
    queryFn: () => api.getCycleFreezePending(pariwarId),
  });
}

/** POST a per-claim decision (approve/deny/route/resolve); refetches the pending list on success. */
export function usePostCycleFreezeDecision(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.postCycleFreezeDecision>[1]) =>
      api.postCycleFreezeDecision(pariwarId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: cycleFreezePendingKey(pariwarId) }),
  });
}

/** A drive cannot be approved: the Pariwar has no contribution amount in force (409, Story 7.20). */
export const CONTRIBUTION_AMOUNT_NOT_SET = 'cycle_freeze.contribution_amount_not_set';

/** POST the step-up-gated bulk commit; refetches the pending list on success. */
export function useCommitCycleFreeze(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.commitCycleFreeze>[1]) => api.commitCycleFreeze(pariwarId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: cycleFreezePendingKey(pariwarId) }),
    // Story 7.20 — refused because no contribution amount is set: the line on every page must say so too, if it did not yet.
    onError: (error: Error) => {
      if (error instanceof ApiError && error.code === CONTRIBUTION_AMOUNT_NOT_SET) void qc.invalidateQueries({ queryKey: missingFixedAmountKey });
    },
  });
}

// ── R9 special-case voting surface (Story 6.14) — the R9 panel that consumes 6.13's routed_to_r9 claims. ──
// The queue + per-claim panel + open/vote/finalize/cancel + votes-by-trustee. On any write the queue + the
// touched panel are invalidated so they re-read the just-changed state.

export const r9QueueKey = (pariwarId: string) => ['r9-queue', pariwarId] as const;
export const r9PanelKey = (pariwarId: string, claimCaseId: string) => ['r9-panel', pariwarId, claimCaseId] as const;
export const r9VotesByTrusteeKey = (pariwarId: string, actorId: string, sinceDays?: number) =>
  ['r9-votes-by-trustee', pariwarId, actorId, sinceDays ?? 180] as const;

/** The R9 voting queue for a Pariwar. */
export function useR9Queue(pariwarId: string) {
  return useQuery({ queryKey: r9QueueKey(pariwarId), queryFn: () => api.getR9Queue(pariwarId) });
}

/** The per-claim panel model (enabled only when a claim is selected). */
export function useR9Panel(pariwarId: string, claimCaseId: string | null) {
  return useQuery({
    queryKey: r9PanelKey(pariwarId, claimCaseId ?? ''),
    queryFn: () => api.getR9Panel(pariwarId, claimCaseId as string),
    enabled: claimCaseId !== null,
  });
}

/** Refetches the queue + the touched panel + EVERY votes-by-trustee transcript for this Pariwar (a partial
 *  key match — `sinceDays`/`actorId` vary per lookup, so an exact key would miss the transcript a vote/
 *  finalize/cancel just affected). Called on BOTH success AND error (a 409 conflict means the server-side
 *  state moved even though this specific mutation lost — the panel/tally/vote list must refetch the
 *  authoritative session rather than leave stale pre-mutation state on screen next to the error). */
function invalidateR9(qc: ReturnType<typeof useQueryClient>, pariwarId: string, claimCaseId: string): void {
  void qc.invalidateQueries({ queryKey: r9QueueKey(pariwarId) });
  void qc.invalidateQueries({ queryKey: r9PanelKey(pariwarId, claimCaseId) });
  void qc.invalidateQueries({ queryKey: ['r9-votes-by-trustee', pariwarId] });
}

/** POST open a session; refetches the queue + panel on success OR a conflict (e.g. session-already-exists). */
export function useOpenR9Session(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.openR9Session>[2]) => api.openR9Session(pariwarId, claimCaseId, body),
    onSuccess: () => invalidateR9(qc, pariwarId, claimCaseId),
    onError: () => invalidateR9(qc, pariwarId, claimCaseId),
  });
}

/** POST cast/revise a vote; refetches the panel on success OR a conflict (e.g. a concurrent revise/finalize). */
export function useCastR9Vote(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.castR9Vote>[2]) => api.castR9Vote(pariwarId, claimCaseId, body),
    onSuccess: () => invalidateR9(qc, pariwarId, claimCaseId),
    onError: () => invalidateR9(qc, pariwarId, claimCaseId),
  });
}

/** POST finalize the outcome (step-up-gated); refetches the queue + panel on success OR a conflict (e.g.
 *  quorum no longer met, or a racing finalize already won). */
export function useFinalizeR9(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.finalizeR9(pariwarId, claimCaseId),
    onSuccess: () => invalidateR9(qc, pariwarId, claimCaseId),
    onError: () => invalidateR9(qc, pariwarId, claimCaseId),
  });
}

/** POST cancel/correct a session; refetches the queue + panel on success OR a conflict (e.g. already
 *  finalized/superseded). */
export function useCancelR9Session(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.cancelR9Session>[2]) => api.cancelR9Session(pariwarId, claimCaseId, body),
    onSuccess: () => invalidateR9(qc, pariwarId, claimCaseId),
    onError: () => invalidateR9(qc, pariwarId, claimCaseId),
  });
}

/** The votes-by-trustee transcript (enabled only when an actor id is entered). */
export function useR9VotesByTrustee(pariwarId: string, actorId: string | null, sinceDays?: number) {
  return useQuery({
    queryKey: r9VotesByTrusteeKey(pariwarId, actorId ?? '', sinceDays),
    queryFn: () => api.getR9VotesByTrustee(pariwarId, actorId as string, sinceDays),
    enabled: actorId !== null && actorId !== '',
  });
}

// ── Story 6.16 — the internal 3-stage appeal surface hooks. ──

export const trusteeLiteKey = (pariwarId: string) => ['trustee-lite', pariwarId] as const;
export const appealDecisionsByReviewerKey = (pariwarId: string, reviewerActorId: string) =>
  ['appeal-decisions-by-reviewer', pariwarId, reviewerActorId] as const;

// ⭐ Story 6.16a — the appeal page's reads.
export const appealCasesKey = (pariwarId: string) => ['appeal-cases', pariwarId] as const;
export const appealEligiblePanelKey = (pariwarId: string, claimCaseId: string) => ['appeal-eligible-panel', pariwarId, claimCaseId] as const;
export const appealReviewersKey = (pariwarId: string) => ['appeal-reviewers', pariwarId] as const;
/** ONE mutation key for every act on an appeal: while one is in flight the page closes and opens ⛔ no case, so its outcome is not lost (`useWorkplaceWriting`'s shape). */
export const appealActsKey = (pariwarId: string) => ['appeal-acts', pariwarId] as const;
export function useAppealActing(pariwarId: string): boolean {
  return useIsMutating({ mutationKey: appealActsKey(pariwarId) }) > 0;
}

/** The open appeals waiting for this person, or for somebody else, a page at a time (a 403 ⇒ the page's own "no access" — never retried). */
export function useAppealCases(pariwarId: string, part: 'for_you' | 'others') {
  return useInfiniteQuery({
    queryKey: [...appealCasesKey(pariwarId), part],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => api.getAppealCases(pariwarId, part, pageParam),
    getNextPageParam: (last) => last.next_cursor,
    retry: false,
  });
}

/** ONE appeal — an AUDITED read of a name and of staff notes: ⛔ a window-focus or reconnect refetch, ⛔ a retry, ⛔ a kept copy after it is closed. */
export function useAppealCase(pariwarId: string, claimCaseId: string) {
  return useQuery({
    queryKey: appealCaseKey(pariwarId, claimCaseId),
    queryFn: () => api.getAppealCase(pariwarId, claimCaseId),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
    gcTime: 0,
  });
}

/** Who may sit on the panel — asked only by somebody the server says may choose one. */
export function useAppealEligiblePanel(pariwarId: string, claimCaseId: string) {
  return useQuery({ queryKey: appealEligiblePanelKey(pariwarId, claimCaseId), queryFn: () => api.getAppealEligiblePanel(pariwarId, claimCaseId), retry: false });
}

/** The people who have decided a step here — asked only by somebody the server says may read the decisions. */
export function useAppealReviewers(pariwarId: string) {
  return useQuery({ queryKey: appealReviewersKey(pariwarId), queryFn: () => api.getAppealReviewers(pariwarId), retry: false });
}

/**
 * One act on an appeal. The case, both lists, the Trustee worklist and the decisions are read again on a success, on a refusal that says the page is STALE
 * (409 / 404) and on an UNKNOWN outcome (a 5xx, a dropped request: it may have been saved). ⛔ On a request for a code, a 400, a 403 or a missing display name: they
 * prove nothing, and each case read is audited (`useDecideLapseException`'s rule). Two 403s DO prove the page is old, and are read again: the panel is no longer this
 * person's, or somebody has voted since.
 * `networkMode: 'always'` — by default an act made offline is HELD, silently, and sent when the connection returns: a vote or a final decision the person thinks failed.
 */
const APPEAL_STALE_403: readonly string[] = ['appeal.not_on_panel', 'appeal.panel_cancel_unauthorized'];
function useAppealAct<Body, Result>(pariwarId: string, claimCaseId: string, act: (pariwarId: string, claimCaseId: string, body: Body) => Promise<Result>) {
  const qc = useQueryClient();
  return useMutation({
    mutationKey: appealActsKey(pariwarId),
    networkMode: 'always',
    mutationFn: (body: Body) => act(pariwarId, claimCaseId, body),
    onSettled: (_data, error) => {
      if (error instanceof ApiError) {
        const stale = error.status === 409 || error.status === 404 || error.status >= 500 || APPEAL_STALE_403.includes(error.code);
        if (error.code === 'admin.display_name_missing' || !stale) return;
      }
      for (const queryKey of [
        appealCaseKey(pariwarId, claimCaseId),
        appealCasesKey(pariwarId),
        trusteeLiteKey(pariwarId),
        appealReviewersKey(pariwarId),
        ['appeal-decisions-by-reviewer', pariwarId],
      ]) {
        void qc.invalidateQueries({ queryKey });
      }
    },
  });
}

export const useReviewAppealStage1 = (pariwarId: string, claimCaseId: string) => useAppealAct(pariwarId, claimCaseId, api.reviewAppealStage1);
export const useOpenAppealPanel = (pariwarId: string, claimCaseId: string) => useAppealAct(pariwarId, claimCaseId, api.openAppealPanel);
export const useCastAppealVote = (pariwarId: string, claimCaseId: string) => useAppealAct(pariwarId, claimCaseId, api.castAppealVote);
export const useFinalizeAppealPanel = (pariwarId: string, claimCaseId: string) => useAppealAct(pariwarId, claimCaseId, api.finalizeAppealPanel);
export const useCancelAppealPanel = (pariwarId: string, claimCaseId: string) => useAppealAct(pariwarId, claimCaseId, api.cancelAppealPanel);
export const useDecideAppealStage3 = (pariwarId: string, claimCaseId: string) => useAppealAct(pariwarId, claimCaseId, api.decideAppealStage3);

// ── Story 6.43 — what the family sent with its review ──

/** Asked for by a PRESS, and recorded: ⛔ on focus, on a reconnect, again by itself, or because another page saved something; ⛔ a kept copy. */
const ON_A_PRESS = { refetchOnWindowFocus: false, refetchOnReconnect: false, refetchOnMount: false, retry: false, gcTime: 0, staleTime: Infinity, networkMode: 'always' } as const;

export function useAppealFamily(pariwarId: string, claimCaseId: string, box: string, pressed: boolean) {
  return useQuery({ queryKey: appealFamilyKey(pariwarId, claimCaseId, box), queryFn: () => api.getAppealFamily(pariwarId, claimCaseId), enabled: pressed, ...ON_A_PRESS });
}
export function useAppealPaperReceivers(pariwarId: string, claimCaseId: string, box: string, pressed: boolean) {
  return useQuery({ queryKey: appealPaperReceiversKey(pariwarId, claimCaseId, box), queryFn: () => api.getAppealPaperReceivers(pariwarId, claimCaseId), enabled: pressed, ...ON_A_PRESS });
}
/** One call whose answer goes to the caller only. ⛔ Held while offline, ⛔ kept: a picture, a link and a person's words are in them. */
const ONE_CALL = { networkMode: 'always', gcTime: 0, retry: false } as const;
export function useAppealPaperCalls(pariwarId: string, claimCaseId: string, paperId: string) {
  return {
    link: useMutation({ mutationFn: () => api.getAppealFamilyPaper(pariwarId, claimCaseId, paperId), ...ONE_CALL }).mutateAsync,
    page: useMutation({ mutationFn: (page: number) => api.getAppealFamilyPaperPage(pariwarId, claimCaseId, paperId, page), ...ONE_CALL }).mutateAsync,
    // An act on the appeal: the page ⛔ closes the case while it runs.
    darken: useMutation({
      mutationKey: appealActsKey(pariwarId),
      mutationFn: (body: Parameters<typeof api.darkenAppealFamilyPaper>[3]) => api.darkenAppealFamilyPaper(pariwarId, claimCaseId, paperId, body),
      ...ONE_CALL,
    }).mutateAsync,
  };
}
/** A paper taken in by hand. The lists are read again for their mark; the open case is ⛔ (its read is recorded). */
export function useTakeInAppealPaper(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationKey: appealActsKey(pariwarId),
    mutationFn: (v: { paperId: string; file: File }) => api.takeInAppealPaper(pariwarId, claimCaseId, v.paperId, v.file),
    onSuccess: () => void qc.invalidateQueries({ queryKey: appealCasesKey(pariwarId) }),
    ...ONE_CALL,
  }).mutateAsync;
}
/** What a caller says, written down for them. */
export function useAppealWordsByPhone(pariwarId: string, claimCaseId: string) {
  return {
    send: useHelplineCodeCall((locale: Parameters<typeof api.sendAppealWordsCode>[2]) => api.sendAppealWordsCode(pariwarId, claimCaseId, locale)),
    save: useHelplineCodeCall((body: Parameters<typeof api.saveHelplineAppealWords>[2]) => api.saveHelplineAppealWords(pariwarId, claimCaseId, body)),
  };
}

/** The decisions-by-reviewer audit transcript (enabled only when a reviewer id is entered). */
export function useAppealDecisionsByReviewer(
  pariwarId: string,
  reviewerActorId: string | null,
  opts?: { stage?: '1' | '2' | '3'; sinceDays?: number },
) {
  return useQuery({
    queryKey: [...appealDecisionsByReviewerKey(pariwarId, reviewerActorId ?? ''), opts?.stage ?? 'all', opts?.sinceDays ?? 180],
    queryFn: () => api.getAppealDecisionsByReviewer(pariwarId, reviewerActorId as string, opts),
    enabled: reviewerActorId !== null && reviewerActorId !== '',
  });
}

// ── Telegram config surface (Story 5.5) — the per-Pariwar Telegram Bot config singleton. ──

export const telegramConfigKey = (pariwarId: string) => ['telegram-config', pariwarId] as const;

/** The Telegram config singleton (zero-config defaults when unprovisioned). */
export function useTelegramConfig(pariwarId: string) {
  return useQuery({ queryKey: telegramConfigKey(pariwarId), queryFn: () => api.getTelegramConfig(pariwarId) });
}

/** Upsert the Telegram config, then refresh the config query. */
export function usePutTelegramConfig(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.putTelegramConfig>[1]) => api.putTelegramConfig(pariwarId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: telegramConfigKey(pariwarId) }),
  });
}

// ── Story 5.14 — the Trust's announcement channels (config + the "Posts" list) ──

export const announcementChannelsConfigKey = (pariwarId: string) => ['announcement-channels', 'config', pariwarId] as const;
export const announcementPostsKey = (pariwarId: string) => ['announcement-channels', 'posts', pariwarId] as const;

/** The announcement channels config (the OFF defaults when none exists). */
export function useAnnouncementChannelsConfig(pariwarId: string) {
  return useQuery({ queryKey: announcementChannelsConfigKey(pariwarId), queryFn: () => api.getAnnouncementChannelsConfig(pariwarId) });
}

/** Upsert the config, then refresh it AND the "Posts" list (the switch decides whether the list carries the words). */
export function usePutAnnouncementChannelsConfig(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.putAnnouncementChannelsConfig>[1]) => api.putAnnouncementChannelsConfig(pariwarId, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: announcementChannelsConfigKey(pariwarId) });
      void qc.invalidateQueries({ queryKey: announcementPostsKey(pariwarId) });
    },
  });
}

/**
 * The "Posts" list — pool openings and last days of the last 15 days.
 *
 * ⭐ EXPLICITLY OPTED OUT OF BACKGROUND REFETCHING (the `useNomineeNameCheck` trap; review G2-P1, `2026-10-29-419` item 6 (a)).
 * While the switch is on, every fetch DECRYPTS each pool's deceased name (one `decryptDek` + one audit-chain write under the global
 * lock, per name) and writes an `admin_announcement_channels.posts_read` line. On the client defaults a window focus or a reconnect
 * re-read it — an audit line nobody performed, and a cost `-418` item 9 accepted only *"per admin page view"*.
 * ⛔ Do not remove these two flags to "keep the list fresh". Staleness is handled by the invalidation after a config write.
 */
export function useAnnouncementPosts(pariwarId: string) {
  return useQuery({
    queryKey: announcementPostsKey(pariwarId),
    queryFn: () => api.getAnnouncementPosts(pariwarId),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

// ── The contribution amount (FR-15; Stories 7.5, 7.20, 7.21) ──
// Two trustees decide every change: one enters it, another approves it. Who may act is the server's answer.

export const fixedAmountViewKey = (pariwarId: string) => ['pool-fixed-amount', pariwarId] as const;

/** The amount in force, the schedule, the change that waits, and what this person may do. */
export function useFixedAmountView(pariwarId: string) {
  return useQuery({
    queryKey: fixedAmountViewKey(pariwarId),
    queryFn: () => api.getFixedAmountView(pariwarId),
  });
}

/** The line on every page: Pariwars with no contribution amount (Story 7.20), and changes that wait for this person's approval (7.21).
 *  A bare prefix: it reaches every admin's entry. */
export const missingFixedAmountKey = ['pool-fixed-amount-missing'] as const;

/** Read ONLY while a session is live. ⭐ The key carries the SIGNED-IN admin's id, for the reason at {@link useActiveDisasterWindows}. */
export function useMissingFixedAmounts(enabled: boolean, actorId: string | undefined) {
  return useQuery({
    queryKey: [...missingFixedAmountKey, actorId ?? ''],
    queryFn: api.getPariwarsWithoutFixedAmount,
    enabled: enabled && actorId !== undefined,
  });
}

/** The schedule's newest version is not the one the person was shown (409, Story 11b.24). */
export const FIXED_AMOUNT_VERSION_CONFLICT = 'pool.fixed_amount_version_conflict';

/**
 * Every refusal that means "the page is out of date" (Story 7.21, Task 7.6). Each one reads the page and the line again, and settles the
 * attempt. ⚠ `authz.forbidden` is one: a person whose trustee role was taken away, and who has another role there, no longer holds the KEY,
 * so the route refuses them before the domain can say "not a trustee".
 * ⛔ Not here: a lost answer and "still being saved" (they settle nothing), and `auth.step_up_required` (a signal to give a code).
 */
export const FIXED_AMOUNT_STALE_PAGE_CODES: readonly string[] = [
  FIXED_AMOUNT_VERSION_CONFLICT,
  'pool.fixed_amount_already_waiting',
  'pool.fixed_amount_proposal_settled',
  'pool.fixed_amount_proposal_expired',
  'pool.fixed_amount_proposal_overtaken',
  'pool.fixed_amount_proposal_not_found',
  'pool.fixed_amount_same_person',
  'pool.fixed_amount_first_trustee_left',
  'pool.fixed_amount_wrong_approval',
  'pool.fixed_amount_not_trustee',
  'authz.forbidden',
];

/** The code of a refusal that means the page is out of date, else `null`. */
export function fixedAmountStalePageCode(error: unknown): string | null {
  return error instanceof ApiError && FIXED_AMOUNT_STALE_PAGE_CODES.includes(error.code) ? error.code : null;
}

/**
 * What every amount write shares (Story 11b.24). ⚠ `onSuccess` RETURNS the refetch, so the save stays pending until the page holds what
 * is there now. After an error the page is read again ONLY for {@link FIXED_AMOUNT_STALE_PAGE_CODES}, and that promise is ⛔ not returned:
 * the person must see the refusal even if the fetch hangs. `networkMode: 'always'` — a save made offline fails and says so, instead of
 * being held silently until the connection returns.
 *
 * The line on every page is read again too, after a save and after such a refusal. ⚠ `void`, ⛔ returned: a slow line must not keep the save
 * pending.
 */
function fixedAmountWriteOptions(qc: QueryClient, pariwarId: string) {
  const refetch = (): Promise<void> => qc.invalidateQueries({ queryKey: fixedAmountViewKey(pariwarId) });
  return {
    networkMode: 'always' as const,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: missingFixedAmountKey });
      return refetch();
    },
    onError: (error: Error) => {
      if (fixedAmountStalePageCode(error) === null) return;
      void qc.invalidateQueries({ queryKey: missingFixedAmountKey });
      void refetch();
    },
  };
}

/** POST a change for another trustee to approve. The PAGE supplies the key (`attemptKey`). */
export function useEnterFixedAmountChange(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    ...fixedAmountWriteOptions(qc, pariwarId),
    mutationFn: (vars: { kind: api.FixedAmountKind; body: api.FixedAmountChangePayload; idempotencyKey: string }) =>
      api.enterFixedAmountChange(pariwarId, vars.kind, vars.body, vars.idempotencyKey),
  });
}

/** POST the approval of the change `proposalId`. The PAGE supplies the key (`attemptKey`). */
export function useApproveFixedAmountChange(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    ...fixedAmountWriteOptions(qc, pariwarId),
    mutationFn: (vars: { proposalId: string; emergency: boolean; idempotencyKey: string }) =>
      api.approveFixedAmountChange(pariwarId, vars.proposalId, vars.emergency, vars.idempotencyKey),
  });
}

/** POST the withdrawal of the change `proposalId`. The PAGE supplies the key (`attemptKey`). */
export function useWithdrawFixedAmountChange(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    ...fixedAmountWriteOptions(qc, pariwarId),
    mutationFn: (vars: { proposalId: string; idempotencyKey: string }) => api.withdrawFixedAmountChange(pariwarId, vars.proposalId, vars.idempotencyKey),
  });
}

// ── Reconciliation review-queue hooks (Story 9.8) — cache-disabled reads + step-up-gated actions ──

export const reconciliationQueueKey = (pariwarId: string) => ['reconciliation-queue', pariwarId] as const;
/** Every open case of the Pariwar (a prefix of {@link reconciliationCaseKey}). */
export const reconciliationCasesKey = (pariwarId: string) => ['reconciliation-case', pariwarId] as const;
export const reconciliationCaseKey = (pariwarId: string, caseKey: string) =>
  ['reconciliation-case', pariwarId, caseKey] as const;

/** The deadline-ordered open-case queue (cache-disabled — a strong-consistency adjudication surface). */
export function useReconciliationQueue(pariwarId: string, limit?: number) {
  return useQuery({
    queryKey: reconciliationQueueKey(pariwarId),
    queryFn: () => api.getReconciliationQueue(pariwarId, limit),
    enabled: pariwarId.length > 0,
  });
}

/** One case's full review context (cache-disabled). */
export function useReconciliationCase(pariwarId: string, caseKey: string | null) {
  return useQuery({
    queryKey: reconciliationCaseKey(pariwarId, caseKey ?? ''),
    queryFn: () => {
      if (caseKey === null) throw new Error('useReconciliationCase queryFn invoked with a null caseKey');
      return api.getReconciliationCase(pariwarId, caseKey);
    },
    enabled: pariwarId.length > 0 && caseKey !== null && caseKey.length > 0,
  });
}

// ── The Bank statements page (Story 7.14) ──
export const statementDrivesKey = (pariwarId: string) => ['statement-drives', pariwarId] as const;

export function useStatementDrives(pariwarId: string) {
  return useQuery({ queryKey: statementDrivesKey(pariwarId), queryFn: () => api.getStatementDrives(pariwarId), enabled: pariwarId.length > 0 });
}

/**
 * A statement changes this page, the review list (what a drive is missing) and every open case (its warnings). Reloaded on EVERY answer but a
 * step-up: a refusal means the list on screen is out of date, and a lost answer may have been written.
 */
function useStatementsChanged(pariwarId: string) {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: statementDrivesKey(pariwarId) });
    void qc.invalidateQueries({ queryKey: reconciliationQueueKey(pariwarId) });
    void qc.invalidateQueries({ queryKey: reconciliationCasesKey(pariwarId) });
  };
}
const isStepUp = (err: unknown): boolean => err instanceof ApiError && err.code === 'auth.step_up_required';

export function useAddStatement(pariwarId: string) {
  const changed = useStatementsChanged(pariwarId);
  return useMutation({
    mutationFn: (v: { claimCaseId: string; from: import('./client.js').StatementFrom; file: File }) => api.addStatement(pariwarId, v.claimCaseId, v.from, v.file),
    onSuccess: changed,
    onError: (err) => (isStepUp(err) ? undefined : changed()),
    gcTime: 0, // ⛔ the family's file kept in the mutation cache
  });
}

export function useSetStatementAside(pariwarId: string) {
  const changed = useStatementsChanged(pariwarId);
  return useMutation({
    mutationFn: (v: { statementEventId: string; reasonCode: import('@twt/contracts').StatementSetAsideReasonCode }) =>
      api.setStatementAside(pariwarId, v.statementEventId, v.reasonCode),
    onSuccess: changed,
    onError: (err) => (isStepUp(err) ? undefined : changed()),
  });
}

/** Story 7.16 (AC8). */
export function useWithdrawStatement(pariwarId: string) {
  const changed = useStatementsChanged(pariwarId);
  return useMutation({
    mutationFn: (v: { statementEventId: string; reasonCode: import('@twt/contracts').StatementWithdrawReasonCode }) =>
      api.withdrawStatement(pariwarId, v.statementEventId, v.reasonCode),
    onSuccess: changed,
    onError: (err) => (isStepUp(err) ? undefined : changed()),
  });
}

/**
 * How many confirmed payments would be left without a statement. ⛔ Served from an earlier opening of the form: `opening` is in the key. Asked once for each
 * opening, so that the number does not change under the eyes of whoever is deciding.
 */
export function useStatementWithdrawal(pariwarId: string, statementEventId: string, opening: number) {
  return useQuery({
    queryKey: ['statement-withdrawal', pariwarId, statementEventId, opening],
    queryFn: () => api.getStatementWithdrawal(pariwarId, statementEventId),
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

// ── A statement the system could not read (Story 7.17) ──
export const statementListKey = (pariwarId: string, statementEventId: string) => ['statement-list', pariwarId, statementEventId] as const;

/** ⛔ The answer may hold a family's password: nothing of it is kept in the cache, and the page holds it only while it is open. */
export function useOpenStatement(pariwarId: string, statementEventId: string) {
  return useMutation({ mutationFn: () => api.openStatement(pariwarId, statementEventId), gcTime: 0 });
}

/** The latest list of one file. `counted`: see `getStatementList`. */
export function useStatementList(pariwarId: string, statementEventId: string, counted: number | null, enabled: boolean) {
  return useQuery({
    queryKey: [...statementListKey(pariwarId, statementEventId), counted],
    queryFn: () => api.getStatementList(pariwarId, statementEventId, counted),
    enabled,
    placeholderData: keepPreviousData, // the count stays on screen, and keeps the focus, while it is asked about
    gcTime: 0, // payment numbers
  });
}

/** Reloaded on EVERY answer but a step-up, as for the other writes on a statement. */
function useStatementListWrite<V, R>(pariwarId: string, statementEventId: string, mutationFn: (v: V) => Promise<R>) {
  const changed = useStatementsChanged(pariwarId);
  const qc = useQueryClient();
  const all = (): void => {
    changed();
    void qc.invalidateQueries({ queryKey: statementListKey(pariwarId, statementEventId) });
  };
  return useMutation({ mutationFn, onSuccess: all, onError: (err) => (isStepUp(err) ? undefined : all()), gcTime: 0 });
}
export function useSendStatementList(pariwarId: string, statementEventId: string) {
  return useStatementListWrite(pariwarId, statementEventId, (body: import('@twt/contracts').SendStatementListRequest) => api.sendStatementList(pariwarId, statementEventId, body));
}
export function useDecideStatementList(pariwarId: string, statementEventId: string) {
  return useStatementListWrite(
    pariwarId,
    statementEventId,
    (v: { transcriptionId: string } & ({ accept: true; counted: number | null } | { accept: false; reason: import('@twt/contracts').TranscriptionSendBackReason })) =>
      v.accept
        ? api.acceptStatementList(pariwarId, statementEventId, v.transcriptionId, v.counted === null ? {} : { deposits_counted: v.counted })
        : api.sendBackStatementList(pariwarId, statementEventId, v.transcriptionId, v.reason),
  );
}
export function useCloseStatementRequest(pariwarId: string, statementEventId: string) {
  return useStatementListWrite(pariwarId, statementEventId, (body: import('@twt/contracts').CloseTranscriptionRequest) => api.closeStatementRequest(pariwarId, statementEventId, body));
}

/** The four step-up-gated actions — each invalidates the queue + the case on success. */
export function useReconciliationActions(pariwarId: string) {
  const qc = useQueryClient();
  const invalidate = (caseKey: string) => {
    void qc.invalidateQueries({ queryKey: reconciliationQueueKey(pariwarId) });
    void qc.invalidateQueries({ queryKey: reconciliationCaseKey(pariwarId, caseKey) });
    // Story 11b.7 (AC8) — a confirm / reject / recover / reverse moves the confirmations the Sahyog
    // totals strip counts, so it refetches too.
    void qc.invalidateQueries({ queryKey: sahyogTotalsKey(pariwarId) });
  };
  return {
    confirm: useMutation({
      mutationFn: (v: { caseKey: string; body: import('@twt/contracts').ReconciliationConfirmRequest }) =>
        api.reconciliationConfirm(pariwarId, v.caseKey, v.body),
      onSuccess: (_r, v) => invalidate(v.caseKey),
    }),
    reject: useMutation({
      mutationFn: (v: { caseKey: string; body: import('@twt/contracts').ReconciliationRejectRequest }) =>
        api.reconciliationReject(pariwarId, v.caseKey, v.body),
      onSuccess: (_r, v) => invalidate(v.caseKey),
    }),
    recover: useMutation({
      mutationFn: (v: { caseKey: string; body: import('@twt/contracts').ReconciliationRecoverRequest }) =>
        api.reconciliationRecover(pariwarId, v.caseKey, v.body),
      onSuccess: (_r, v) => invalidate(v.caseKey),
    }),
    reverse: useMutation({
      mutationFn: (v: { caseKey: string; body: import('@twt/contracts').ReconciliationReverseRequest }) =>
        api.reconciliationReverse(pariwarId, v.caseKey, v.body),
      onSuccess: (_r, v) => invalidate(v.caseKey),
    }),
  };
}

// ── Helpdesk operator call-to-ticket surface (Story 10.3) ─────────────────────
// The operator files a helpdesk ticket on a caller's behalf via the EXISTING 10.1 create route (now
// permission-gated). The create is a POST modelled as a mutation whose result (ticket_id + routing
// target + SLA) the page holds for the "filed" confirmation (the useHelplineClaimIntake precedent).
// `helpdesk.create` is a per-Pariwar grant, so the client gate is only "is there a live session"; the
// REAL boundary is the server permission hook. NO step-up (helpdesk create isn't freeze-firing).

/** The in-force routing-policy category set for the operator picker (registry-driven, AC5). */
export function useHelpdeskCategories(pariwarId: string) {
  return useQuery({
    queryKey: ['helpdesk-categories', pariwarId] as const,
    queryFn: () => api.getHelpdeskCategories(pariwarId),
  });
}

/** The operator call-to-ticket create mutation. On success the page surfaces the routed ticket
 *  (ticket_id + routing target + SLA) in the "filed" confirmation panel. */
export function useCreateHelplineTicket(pariwarId: string) {
  return useMutation({
    mutationFn: (body: Omit<CreateTicketRequest, 'created_via'> & { created_via: 'helpline_call' }) =>
      api.createHelplineTicket(pariwarId, body),
  });
}

// ── Helpdesk responder console (Story 10.4) — queue + detail + transitions ─────────────────────────

/** The paginated responder queue (scope-respecting; derived SLA + severity). Refetched on filter change. */
export function useHelpdeskQueue(pariwarId: string, filters: api.HelpdeskQueueFilters = {}) {
  return useQuery({
    queryKey: ['helpdesk-queue', pariwarId, filters] as const,
    queryFn: () => api.getHelpdeskQueue(pariwarId, filters),
  });
}

/** One ticket's admin detail (row + thread + SLA/severity + cross-links). */
export function useHelpdeskTicket(pariwarId: string, ticketId: string) {
  return useQuery({
    queryKey: ['helpdesk-ticket', pariwarId, ticketId] as const,
    queryFn: () => api.getHelpdeskTicket(pariwarId, ticketId),
  });
}

/** The three responder transition mutations. Each returns the updated detail; the caller invalidates
 *  the ticket + queue queries so the console re-renders the new state + thread. */
export function useHelpdeskTransitions(pariwarId: string, ticketId: string) {
  const qc = useQueryClient();
  const onSettled = (): void => {
    void qc.invalidateQueries({ queryKey: ['helpdesk-ticket', pariwarId, ticketId] });
    void qc.invalidateQueries({ queryKey: ['helpdesk-queue', pariwarId] });
  };
  const pickUp = useMutation({ mutationFn: () => api.pickUpHelpdeskTicket(pariwarId, ticketId), onSettled });
  const reply = useMutation({ mutationFn: (message: string) => api.replyHelpdeskTicket(pariwarId, ticketId, message), onSettled });
  const resolve = useMutation({ mutationFn: (message: string) => api.resolveHelpdeskTicket(pariwarId, ticketId, message), onSettled });
  return { pickUp, reply, resolve };
}

// ── Story 10.21 — off-portal DPDPA data-rights fulfilment ─────────────────────

/** Query key for the member's currently-active export (code-review addition, this story). */
export function activeDataRightsExportKey(pariwarId: string, memberId: string): readonly unknown[] {
  return ['data-rights-active-export', pariwarId, memberId];
}

/**
 * The member's currently-active export, or `null` — lets the operator surface recover
 * `builtExportId` across a reload instead of relying solely on `buildExport`'s in-memory mutation
 * result (code-review addition, this story).
 */
export function useActiveDataRightsExport(
  pariwarId: string,
  memberId: string | null,
  isDataRightsTicket: boolean,
) {
  return useQuery({
    queryKey: activeDataRightsExportKey(pariwarId, memberId ?? ''),
    queryFn: () => api.getActiveDataRightsExport(pariwarId, memberId as string),
    // ⛔ GATED ON THE TICKET BEING A DPDPA ONE, not merely on having a subject member (round-2 code
    // review). The route requires `member.data_rights` AND a fresh data-rights elevation, so keying
    // only on `memberId !== null` fired a request that 403s on EVERY member-linked ticket-detail mount
    // — payment queries, address changes — for every operator who will never open this panel.
    enabled: memberId !== null && isDataRightsTicket,
  });
}

/**
 * The two fulfilment mutations for a data-rights ticket.
 *
 * ⛔ A FRESH `Idempotency-Key` PER USER-INITIATED ATTEMPT, generated here. The route REQUIRES the
 * header and refuses a replay of the same key with a typed 409 — which is the correct behaviour for an
 * irreversible act, and the reason a key must not be reused across separate deliberate attempts.
 * ⚠ It is generated at MUTATE time, not at hook time: a key captured once per render would make an
 * operator's genuine second attempt (after fixing a problem) look like a replay and be refused.
 */
export function useDataRightsFulfilment(pariwarId: string, ticketId: string, memberId: string | null) {
  const qc = useQueryClient();
  const onSettled = (): void => {
    void qc.invalidateQueries({ queryKey: ['helpdesk-ticket', pariwarId, ticketId] });
    void qc.invalidateQueries({ queryKey: ['helpdesk-queue', pariwarId] });
    // ⭐ A successful build changes what `useActiveDataRightsExport` should return — refetch it so the
    // recovered `builtExportId` is available immediately, not only after a reload.
    if (memberId !== null) {
      void qc.invalidateQueries({ queryKey: activeDataRightsExportKey(pariwarId, memberId) });
    }
  };
  const buildExport = useMutation({
    mutationFn: () => {
      if (memberId === null) throw new Error('This ticket names no subject member');
      return api.buildOffPortalExport(pariwarId, {
        memberId,
        helpdeskTicketId: ticketId,
        idempotencyKey: crypto.randomUUID(),
      });
    },
    onSettled,
  });
  const erasure = useMutation({
    mutationFn: () => {
      if (memberId === null) throw new Error('This ticket names no subject member');
      return api.fulfilOffPortalErasure(pariwarId, {
        memberId,
        helpdeskTicketId: ticketId,
        idempotencyKey: crypto.randomUUID(),
      });
    },
    onSettled,
  });
  return { buildExport, erasure };
}

/**
 * AC-R1 delivery + AC-R2 correction mutations.
 *
 * ⛔ `memberDirect` is the PRIMARY. `staffMediated` is a NARROW EXCEPTION and the UI must present it
 * as one — it is reachable only where the member THEMSELVES asked and the primary route has already
 * been tried and did not complete (the server enforces the second condition; the operator cannot
 * assert it).
 */
export function useDataRightsDelivery(
  pariwarId: string,
  ticketId: string,
  memberId: string | null,
  exportId: string | null,
) {
  const qc = useQueryClient();
  const onSettled = (): void => {
    void qc.invalidateQueries({ queryKey: ['helpdesk-ticket', pariwarId, ticketId] });
  };
  const requireIds = (): { memberId: string; exportId: string } => {
    if (memberId === null) throw new Error('This ticket names no subject member');
    if (exportId === null) throw new Error('Build the export first — there is nothing to deliver yet');
    return { memberId, exportId };
  };
  const memberDirect = useMutation({
    mutationFn: () => {
      const { memberId: m, exportId: e } = requireIds();
      return api.grantMemberDirectDelivery(pariwarId, {
        memberId: m,
        exportId: e,
        helpdeskTicketId: ticketId,
        idempotencyKey: crypto.randomUUID(),
      });
    },
    onSettled,
  });
  const staffMediated = useMutation({
    mutationFn: (attestation: string) => {
      const { memberId: m, exportId: e } = requireIds();
      return api.grantStaffMediatedDelivery(pariwarId, {
        memberId: m,
        exportId: e,
        helpdeskTicketId: ticketId,
        attestation,
        idempotencyKey: crypto.randomUUID(),
      });
    },
    onSettled,
  });
  return { memberDirect, staffMediated };
}

/** AC-R2 — record a correction against the ticket. ⛔ A record, not a member-profile write. */
export function useRecordCorrection(pariwarId: string, ticketId: string, memberId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      requestedChange: string;
      actionTaken: string;
      outcome: 'recorded' | 'applied' | 'declined';
    }) => {
      if (memberId === null) throw new Error('This ticket names no subject member');
      return api.recordDataRightsCorrection(pariwarId, {
        memberId,
        helpdeskTicketId: ticketId,
        ...input,
        idempotencyKey: crypto.randomUUID(),
      });
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['helpdesk-ticket', pariwarId, ticketId] });
    },
  });
}

// ── News/Blog admin authoring hooks (Story 10.5) ──────────────────────────────
export const newsPostsKey = (pariwarId: string) => ['news-posts', pariwarId] as const;
export const newsPostKey = (pariwarId: string, postId: string) => ['news-post', pariwarId, postId] as const;

/** GET the Pariwar's posts, optionally filtered by status. */
export function useNewsPosts(pariwarId: string, status?: string) {
  return useQuery({
    queryKey: [...newsPostsKey(pariwarId), status ?? 'all'],
    queryFn: () => api.listNewsPosts(pariwarId, status),
  });
}

/** GET a single post (the editor loads the exact content). */
export function useNewsPost(pariwarId: string, postId: string | null) {
  return useQuery({
    queryKey: newsPostKey(pariwarId, postId ?? 'none'),
    queryFn: () => api.getNewsPost(pariwarId, postId!),
    enabled: postId != null,
  });
}

function useInvalidateNews(pariwarId: string) {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: newsPostsKey(pariwarId) });
  };
}

/** Create a draft, then refresh the list. */
export function useCreateNewsDraft(pariwarId: string) {
  const invalidate = useInvalidateNews(pariwarId);
  return useMutation({
    mutationFn: (body: Parameters<typeof api.createNewsDraft>[1]) => api.createNewsDraft(pariwarId, body),
    onSuccess: invalidate,
  });
}

/** Edit a draft (draft-only). */
export function useUpdateNewsDraft(pariwarId: string) {
  const invalidate = useInvalidateNews(pariwarId);
  return useMutation({
    mutationFn: (args: { postId: string; patch: Parameters<typeof api.updateNewsDraft>[2] }) =>
      api.updateNewsDraft(pariwarId, args.postId, args.patch),
    onSuccess: invalidate,
  });
}

/** Submit for review (reviewer_id ≠ author). */
export function useSubmitNewsPost(pariwarId: string) {
  const invalidate = useInvalidateNews(pariwarId);
  return useMutation({
    mutationFn: (args: { postId: string; reviewerId: string }) => api.submitNewsPost(pariwarId, args.postId, args.reviewerId),
    onSuccess: invalidate,
  });
}

/** Approve (records the non-author tone-review sign-off). */
export function useApproveNewsPost(pariwarId: string) {
  const invalidate = useInvalidateNews(pariwarId);
  return useMutation({
    mutationFn: (postId: string) => api.approveNewsPost(pariwarId, postId),
    onSuccess: invalidate,
  });
}

/** Schedule an approved post. */
export function useScheduleNewsPost(pariwarId: string) {
  const invalidate = useInvalidateNews(pariwarId);
  return useMutation({
    mutationFn: (args: { postId: string; scheduledPublishAt: string }) =>
      api.scheduleNewsPost(pariwarId, args.postId, args.scheduledPublishAt),
    onSuccess: invalidate,
  });
}

/** Publish an approved post immediately. */
export function usePublishNewsPost(pariwarId: string) {
  const invalidate = useInvalidateNews(pariwarId);
  return useMutation({
    mutationFn: (postId: string) => api.publishNewsPost(pariwarId, postId),
    onSuccess: invalidate,
  });
}

// ── Banner/Popup admin authoring surface (Story 10.9) ─────────────────────────
export const bannersKey = (pariwarId: string) => ['banners', pariwarId] as const;
export const bannerKey = (pariwarId: string, bannerId: string) => ['banner', pariwarId, bannerId] as const;

/** GET the Pariwar's banners, optionally filtered by the DERIVED display state (AC1: paginated). */
export function useBanners(pariwarId: string, displayState?: string, offset = 0) {
  return useQuery({
    queryKey: [...bannersKey(pariwarId), displayState ?? 'all', offset],
    queryFn: () => api.listBanners(pariwarId, displayState, undefined, offset),
  });
}

/** GET a single banner (the editor loads the exact stored row). */
export function useBanner(pariwarId: string, bannerId: string | null) {
  return useQuery({
    queryKey: bannerKey(pariwarId, bannerId ?? 'none'),
    queryFn: () => api.getBanner(pariwarId, bannerId!),
    enabled: bannerId != null,
  });
}

function useInvalidateBanners(pariwarId: string) {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: bannersKey(pariwarId) });
  };
}

/** Create a draft, then refresh the list. */
export function useCreateBanner(pariwarId: string) {
  const invalidate = useInvalidateBanners(pariwarId);
  return useMutation({
    mutationFn: (body: Parameters<typeof api.createBanner>[1]) => api.createBanner(pariwarId, body),
    onSuccess: invalidate,
  });
}

/** The ONE unified edit — the server hash decides whether it was a re-reviewed copy revision. */
export function useUpdateBanner(pariwarId: string) {
  const invalidate = useInvalidateBanners(pariwarId);
  return useMutation({
    mutationFn: (args: { bannerId: string; patch: Parameters<typeof api.updateBanner>[2] }) =>
      api.updateBanner(pariwarId, args.bannerId, args.patch),
    onSuccess: invalidate,
  });
}

/** Publish (tone-gated — the banner's own author cannot publish it). */
export function usePublishBanner(pariwarId: string) {
  const invalidate = useInvalidateBanners(pariwarId);
  return useMutation({
    mutationFn: (bannerId: string) => api.publishBanner(pariwarId, bannerId),
    onSuccess: invalidate,
  });
}

/** Retract (terminal). */
export function useRetractBanner(pariwarId: string) {
  const invalidate = useInvalidateBanners(pariwarId);
  return useMutation({
    mutationFn: (bannerId: string) => api.retractBanner(pariwarId, bannerId),
    onSuccess: invalidate,
  });
}

// ── Survey/Poll authoring + results (Story 10.15) ──────────────────────────────────────────────────

export const surveysKey = (pariwarId: string) => ['surveys', pariwarId] as const;
export const surveyKey = (pariwarId: string, surveyId: string) => ['survey', pariwarId, surveyId] as const;
export const surveyAggregateKey = (pariwarId: string, surveyId: string) =>
  ['survey-aggregate', pariwarId, surveyId] as const;
export const surveyFreeTextKey = (pariwarId: string, surveyId: string, questionId: string) =>
  ['survey-free-text', pariwarId, surveyId, questionId] as const;

/** GET the Pariwar's surveys, optionally filtered by the DERIVED display state (AC1: paginated). */
export function useSurveys(pariwarId: string, displayState?: SurveyDisplayState, offset = 0) {
  return useQuery({
    queryKey: [...surveysKey(pariwarId), displayState ?? 'all', offset],
    queryFn: () => api.listSurveys(pariwarId, displayState, undefined, offset),
  });
}

/** GET a single survey (the editor loads the exact stored row). */
export function useSurvey(pariwarId: string, surveyId: string | null) {
  return useQuery({
    queryKey: surveyKey(pariwarId, surveyId ?? 'none'),
    queryFn: () => api.getSurvey(pariwarId, surveyId!),
    enabled: surveyId != null,
  });
}

/** GET the aggregate results — counts only (AC7). ⛔ Never who answered. */
export function useSurveyAggregate(pariwarId: string, surveyId: string | null) {
  return useQuery({
    queryKey: surveyAggregateKey(pariwarId, surveyId ?? 'none'),
    queryFn: () => api.getSurveyAggregate(pariwarId, surveyId!),
    enabled: surveyId != null,
  });
}

/**
 * GET one question's UNATTRIBUTED free-text answers (AC7).
 *
 * ⚠ `enabled` is gated on BOTH ids because this read writes an audit line server-side — firing it
 * speculatively would record an admin as having viewed responses they never asked to see.
 */
export function useSurveyFreeText(pariwarId: string, surveyId: string | null, questionId: string | null) {
  return useQuery({
    queryKey: surveyFreeTextKey(pariwarId, surveyId ?? 'none', questionId ?? 'none'),
    queryFn: () => api.listSurveyFreeText(pariwarId, surveyId!, questionId!),
    enabled: surveyId != null && questionId != null,
  });
}

/** What waits for a trustee, for the lines on every page (Story 7.22). A bare prefix: it reaches every admin's entry. */
export const surveysWaitingKey = ['surveys-waiting'] as const;

/** Read ONLY while a session is live. ⭐ The key carries the SIGNED-IN admin's id, for the reason at {@link useActiveDisasterWindows}. */
export function useSurveysWaiting(enabled: boolean, actorId: string | undefined) {
  return useQuery({
    queryKey: [...surveysWaitingKey, actorId ?? ''],
    queryFn: api.getSurveysWaiting,
    enabled: enabled && actorId !== undefined,
  });
}

/**
 * Every refusal that means "this page is out of date" (Story 7.22, AC 16): the poll, its result, the list and the lines are read again. ⚠ The two about the
 * reason are here because the page can hold old votes; `authz.forbidden` because a person whose trustee role was taken away no longer holds the KEY.
 */
export const SURVEY_STALE_PAGE_CODES: readonly string[] = [
  'survey.invalid_state',
  'survey.frozen_field',
  'survey.not_found',
  'survey.own_poll',
  'tone_review.required',
  'survey.end_passed',
  'survey.not_ended',
  'survey.decision_exists',
  'survey.decision_waiting',
  'survey.decided',
  'survey.decision_same_person',
  'survey.first_trustee_left',
  'survey.reason_required',
  'survey.reason_not_owed',
  'survey.not_trustee',
  'authz.forbidden',
];

/**
 * What every write to a poll shares. ⚠ `onSuccess` RETURNS the refetch of the poll, so the buttons stay closed until the page holds what is there now. After a
 * refusal that means "out of date", and after a LOST answer (it may have happened), everything is read again, ⛔ not returned: the person must see the words even
 * if the fetch hangs. The lines on every page are `void` too: a slow line must not keep an act pending. `networkMode: 'always'` — a press made offline fails and
 * says so, instead of being held silently until the connection returns.
 */
function useSurveyWriteOptions(pariwarId: string) {
  const qc = useQueryClient();
  const readAgain = (surveyId: string | undefined): Promise<unknown> => {
    void qc.invalidateQueries({ queryKey: surveysKey(pariwarId) });
    void qc.invalidateQueries({ queryKey: surveysWaitingKey });
    if (surveyId === undefined) return Promise.resolve();
    void qc.invalidateQueries({ queryKey: surveyAggregateKey(pariwarId, surveyId) });
    return qc.invalidateQueries({ queryKey: surveyKey(pariwarId, surveyId) });
  };
  return {
    networkMode: 'always' as const,
    onSuccess: (_answer: unknown, vars: { surveyId?: string }) => readAgain(vars.surveyId),
    onError: (error: Error, vars: { surveyId?: string }) => {
      const stale = error instanceof ApiError && SURVEY_STALE_PAGE_CODES.includes(error.code);
      if (stale || api.isOutcomeUnknown(error)) void readAgain(vars.surveyId);
    },
  };
}

/** POST create a draft. */
export function useCreateSurvey(pariwarId: string) {
  return useMutation({
    ...useSurveyWriteOptions(pariwarId),
    mutationFn: (vars: { surveyId?: undefined; body: Parameters<typeof api.createSurvey>[1] }) => api.createSurvey(pariwarId, vars.body),
  });
}

/** PATCH edit a draft. */
export function useUpdateSurvey(pariwarId: string) {
  return useMutation({
    ...useSurveyWriteOptions(pariwarId),
    mutationFn: (vars: { surveyId: string; patch: Parameters<typeof api.updateSurvey>[2] }) => api.updateSurvey(pariwarId, vars.surveyId, vars.patch),
  });
}

/** One act on a poll, or on the decision after it (Story 7.22). ⛔ No key: each act can happen once by the poll's own state. */
export function useActOnSurvey(pariwarId: string) {
  return useMutation({
    ...useSurveyWriteOptions(pariwarId),
    mutationFn: (vars: { surveyId: string; act: api.SurveyAct }) => api.actOnSurvey(pariwarId, vars.surveyId, vars.act),
  });
}

// ── Trustee-Lite list + signals (Story 10.11) ──────────────────────────────────────────────────────

/** The aggregated trustee worklist. Read-only; no filters and no pagination — it is an index. */
export function useTrusteeLite(pariwarId: string) {
  return useQuery({
    queryKey: trusteeLiteKey(pariwarId),
    queryFn: () => api.getTrusteeLite(pariwarId),
  });
}


// ── Story 10.22 — the Niyamavali §8.8 moderation appeal (Decision `2026-08-15-121`) ────────────

/** The OPEN appeal queue. ⚠ The surface on which the Panel can find a filed appeal at all (D6). */
export function useModerationAppeals(pariwarId: string) {
  return useQuery({
    queryKey: ['moderation-appeals', pariwarId],
    queryFn: () => api.listModerationAppeals(pariwarId),
  });
}

/** ONE appeal, with both Tier-1 fields decrypted. The only read that carries either. */
export function useModerationAppeal(pariwarId: string, appealId: string | null) {
  return useQuery({
    queryKey: ['moderation-appeal', pariwarId, appealId],
    queryFn: () => api.getModerationAppeal(pariwarId, appealId as string),
    enabled: appealId !== null,
  });
}

/**
 * DETERMINE an appeal. Three refusals the caller must tell apart:
 *   · 403 `auth.step_up_required`                        → the elevation SIGNAL;
 *   · 409 `member_moderation.appeal_adjudicator_excluded` → ⛔ NOT a permissions error. The actor
 *     holds the key and may determine other appeals; they took part in THIS decision (§8.8);
 *   · 409 `member_moderation.appeal_already_decided`      → §8.8 gives one review.
 */
export function useDecideModerationAppeal(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { appealId: string; body: DecideModerationAppealRequest }) =>
      api.decideModerationAppeal(pariwarId, input.appealId, input.body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['moderation-appeals', pariwarId] });
    },
  });
}

/** Request the step-up OTP for the appeal context. ⛔ Always via the client helper, never a literal. */
export function useRequestModerationAppealStepUp() {
  return useMutation({ mutationFn: () => api.requestModerationAppealStepUp() });
}

// ── Story 11b.4 — the family memorial's REVIEW ─────────────────────────────────────────────────────────────────────
export const memorialReviewsKey = (pariwarId: string, view: 'pending' | 'decided') =>
  ['memorial-reviews', pariwarId, view] as const;
export const memorialReviewKey = (pariwarId: string, submissionId: string) =>
  ['memorial-review', pariwarId, submissionId] as const;

/**
 * The review queue, one page at a time (a 403 ⇒ the page's own "no access" — never retried). "Load more" appends the next page
 * at `offset` = the rows already loaded, while the last page said `hasMore`; the Decided view is ordered by DECISION time
 * (the head's decision or withdrawal), newest first (R14, T7), so a version sent long ago but decided today is on the
 * first page, and older decisions are reached by paging.
 */
export function useMemorialReviews(pariwarId: string, view: 'pending' | 'decided') {
  return useInfiniteQuery({
    queryKey: memorialReviewsKey(pariwarId, view),
    initialPageParam: 0,
    queryFn: ({ pageParam }) => api.listMemorialReviews(pariwarId, view, api.MEMORIAL_REVIEW_PAGE_SIZE, pageParam),
    getNextPageParam: (last, all) => (last.hasMore ? all.reduce((n, p) => n + p.items.length, 0) : undefined),
    retry: false,
  });
}

/** ONE version and its whole chain — the history view. */
export function useMemorialReview(pariwarId: string, submissionId: string) {
  return useQuery({
    queryKey: memorialReviewKey(pariwarId, submissionId),
    queryFn: () => api.getMemorialReview(pariwarId, submissionId),
    retry: false,
  });
}

/**
 * Record the ONE decision; the queue and EVERY cached chain of the Pariwar are re-read afterwards (a decision on one
 * version changes what its sibling versions' pages may offer).
 */
export function useDecideMemorialReview(pariwarId: string, submissionId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.decideMemorialReview>[2]) =>
      api.decideMemorialReview(pariwarId, submissionId, body),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['memorial-reviews', pariwarId] });
      void qc.invalidateQueries({ queryKey: ['memorial-review', pariwarId] });
    },
  });
}

/**
 * Withdraw the Trust's own approval (MA16). The approval withdrawn belongs to the chain's latest APPROVED version
 * (`targetSubmissionId` — the detail's `withdrawApprovalTargetId`), ⛔ not necessarily the version the page has open (R9:
 * with v1 approved and v2 pending, the cure is offered on v2 and posts to v1). The queue and every cached chain are re-read.
 */
export function useWithdrawMemorialApproval(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { targetSubmissionId: string; body: Parameters<typeof api.withdrawMemorialApproval>[2] }) =>
      api.withdrawMemorialApproval(pariwarId, v.targetSubmissionId, v.body),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['memorial-reviews', pariwarId] });
      void qc.invalidateQueries({ queryKey: ['memorial-review', pariwarId] });
    },
  });
}

// ── Story 11b.4a — the helpline's TAKE-DOWN ─────────────────────────────────────────────────────────────────────────────
export const memorialTakedownDriveKey = (pariwarId: string, poolId: string) => ['memorial-takedown-drive', pariwarId, poolId] as const;
export const memorialTakedownOpenKey = (pariwarId: string) => ['memorial-takedown-open', pariwarId] as const;

/** A deceased member's drives with a memorial on the page — fetched once a member is chosen (a 403 ⇒ no access, never retried). */
export function useMemberMemorialTakedownDrives(pariwarId: string, memberId: string | null) {
  return useQuery({
    queryKey: ['memorial-takedown-member', pariwarId, memberId ?? ''],
    queryFn: () => api.listMemberMemorialTakedownDrives(pariwarId, memberId as string),
    enabled: memberId !== null,
    retry: false,
  });
}

/** The open requests, oldest first (a 403 ⇒ the page's own "no access" — never retried). */
export function useOpenMemorialTakedownRequests(pariwarId: string) {
  return useQuery({ queryKey: memorialTakedownOpenKey(pariwarId), queryFn: () => api.listOpenMemorialTakedownRequests(pariwarId), retry: false });
}

/**
 * The drive view (audited server-side on each read).
 *
 * ⭐ EXPLICITLY OPTED OUT OF BACKGROUND REFETCHING (the `useNomineeNameCheck` trap): every fetch DECRYPTS the nominee's name and
 * mobile and the family's words and writes a `memorial.takedown.read` line, and the operator is on a phone call, switching
 * windows. On the client defaults a window focus would re-read it — an audit line nobody performed. ⛔ Do not remove these two
 * flags; staleness is handled by the invalidation after a write.
 */
export function useMemorialTakedownDrive(pariwarId: string, poolId: string) {
  return useQuery({
    queryKey: memorialTakedownDriveKey(pariwarId, poolId),
    queryFn: () => api.getMemorialTakedownDrive(pariwarId, poolId),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** Record the nominee's request; the drive and the open list are re-read afterwards. The key is minted by the caller per attempt. */
export function useRecordMemorialTakedownRequest(pariwarId: string, poolId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { body: Parameters<typeof api.recordMemorialTakedownRequest>[2]; idempotencyKey: string }) =>
      api.recordMemorialTakedownRequest(pariwarId, poolId, v.body, v.idempotencyKey),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: memorialTakedownDriveKey(pariwarId, poolId) });
      void qc.invalidateQueries({ queryKey: memorialTakedownOpenKey(pariwarId) });
    },
  });
}

/** Decide a request. A 403 `auth.step_up_required` (a take-down only) is the elevation SIGNAL; 409s are told apart by code. */
export function useDecideMemorialTakedown(pariwarId: string, poolId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { requestId: string; body: Parameters<typeof api.decideMemorialTakedown>[2]; idempotencyKey: string }) =>
      api.decideMemorialTakedown(pariwarId, v.requestId, v.body, v.idempotencyKey),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: memorialTakedownDriveKey(pariwarId, poolId) });
      void qc.invalidateQueries({ queryKey: memorialTakedownOpenKey(pariwarId) });
    },
  });
}

/** Request the step-up OTP for the take-down context. ⛔ Never a literal — always via the client helper. */
export function useRequestMemorialTakedownStepUp() {
  return useMutation({ mutationFn: () => api.requestMemorialTakedownStepUp() });
}

/**
 * Story 11b.5b — remove ONE entry of the shown family list at that person's own request. A 403 `auth.step_up_required` is the
 * elevation SIGNAL (its OWN context); 409s are told apart by code. The drive is re-read afterwards (the entries it lists change).
 */
export function useRemoveMemorialTakedownKinshipEntry(pariwarId: string, poolId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { body: Parameters<typeof api.removeMemorialTakedownKinshipEntry>[2]; idempotencyKey: string }) =>
      api.removeMemorialTakedownKinshipEntry(pariwarId, poolId, v.body, v.idempotencyKey),
    // ⛔ NOT returned (round-2 review R2-3 — P21 had returned it): a returned promise holds the mutation `pending` until the drive is
    // read again, and the per-call callbacks, the refusal sentence, the step-up panel and every disabled control wait on it — one hung
    // read left the section dead, and a failed read (which RESOLVES) showed "removed" beside the stale row anyway. The section hides
    // the position it just removed itself; the refetch only confirms it.
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: memorialTakedownDriveKey(pariwarId, poolId) });
    },
  });
}

/** Request the step-up OTP for the kinship-removal context. ⛔ Never a literal — always via the client helper. */
export function useRequestMemorialTakedownKinshipRemovalStepUp() {
  return useMutation({ mutationFn: () => api.requestMemorialTakedownKinshipRemovalStepUp() });
}

// ── Story 6.20 — the nominee declaration HISTORY ─────────────────────────────
export const nomineeDeclarationKey = (pariwarId: string, claimCaseId: string) =>
  ['nominee-declaration', pariwarId, claimCaseId] as const;
export const nomineeSnapshotsKey = (pariwarId: string, claimCaseId: string) =>
  ['nominee-declaration-snapshots', pariwarId, claimCaseId] as const;
export const nomineeCorrectionsKey = (pariwarId: string, claimCaseId: string) =>
  ['nominee-corrections', pariwarId, claimCaseId] as const;
export const nomineeRefusalsKey = (pariwarId: string) => ['nominee-refusals', pariwarId] as const;

/** The timeline — METADATA only, so it may refetch; still fetched only when the disclosure is open. */
export function useNomineeDeclarationTimeline(pariwarId: string, claimCaseId: string | null, enabled = true) {
  return useQuery({
    queryKey: nomineeDeclarationKey(pariwarId, claimCaseId ?? ''),
    queryFn: () => api.getNomineeDeclarationTimeline(pariwarId, claimCaseId as string),
    enabled: Boolean(claimCaseId) && enabled,
  });
}

/**
 * The DECRYPTED snapshots — ⭐ on demand ONLY (the District Admin presses "Show names and numbers"),
 * ⛔ never a background refetch: every fetch decrypts living people's Tier-1 details and writes an audit
 * line (the 6.18 names-read posture).
 */
export function useNomineeDeclarationSnapshots(pariwarId: string, claimCaseId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: nomineeSnapshotsKey(pariwarId, claimCaseId ?? ''),
    queryFn: () => api.getNomineeDeclarationSnapshots(pariwarId, claimCaseId as string),
    enabled: Boolean(claimCaseId) && enabled,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** The corrections on a claim (decrypts target + proposal; fetched only when the disclosure is open). */
export function useNomineeCorrections(pariwarId: string, claimCaseId: string | null, enabled = true) {
  return useQuery({
    queryKey: nomineeCorrectionsKey(pariwarId, claimCaseId ?? ''),
    queryFn: () => api.getNomineeCorrections(pariwarId, claimCaseId as string),
    enabled: Boolean(claimCaseId) && enabled,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/**
 * ⭐ FORGET the decrypted details when the history disclosure CLOSES or the claim changes — the 6.18
 * `useForgetNomineeNameCheck` posture (code review 2026-09-24). A closed disclosure keeps the observers
 * mounted with `enabled: false`, so the cached snapshots and corrections (living people's names, mobiles,
 * addresses) re-rendered on reopen with ⛔ no click and ⛔ no audit line — defeating D10's audited reveal.
 * Removing them makes every reopen a fresh, audited look.
 */
export function useForgetNomineeDeclarationDetails(pariwarId: string, claimCaseId: string | null) {
  const qc = useQueryClient();
  return (otherClaimCaseId?: string) => {
    const cid = otherClaimCaseId ?? claimCaseId ?? '';
    qc.removeQueries({ queryKey: nomineeSnapshotsKey(pariwarId, cid), exact: true });
    qc.removeQueries({ queryKey: nomineeCorrectionsKey(pariwarId, cid), exact: true });
  };
}

/** The refusals that mean "what you are looking at moved" — the only failures that refetch. */
const DETERMINATION_STALE_CODES: ReadonlySet<string> = new Set([
  'nominee_determination.stale_watermark',
  'nominee_determination.stale_supersession',
  'nominee_determination.unknown_version',
  'nominee_determination.concurrent',
  // The claim LEFT the recordable window — refetch so the form stops being offered.
  'nominee_determination.not_recordable',
  // Story 6.21a (D8) — the ACCEPTED certificate moved (re-reviewed, replaced, or never accepted): refetch the
  // timeline so the read-only date the form sends is the one now accepted.
  'nominee_determination.certificate_not_accepted',
  'nominee_determination.certificate_date_mismatch',
  // `2026-09-26-245` §4 — refetch so the read-only date shows its UNREADABLE state, ⛔ not a stale value.
  'nominee_determination.certificate_date_unreadable',
  'nominee_determination.certificate_date_anonymized',
]);
const CORRECTION_STALE_CODES: ReadonlySet<string> = new Set([
  'nominee_correction.step_conflict',
  'nominee_correction.version_conflict',
  'nominee_correction.target_not_standing',
  'nominee_correction.concurrent',
]);

/** Every write here moves the effective declaration — so the timeline, the corrections, the snapshots (a
 *  correction adds a VERSION, whose details are otherwise unreachable), the name check (its token) and
 *  the correction queues all refetch. ⚠ The snapshots and corrections refetch only while their observer is
 *  ENABLED — i.e. while the same District Admin still has the details open: the write is their own act. */
function useInvalidateNomineeDeclaration(pariwarId: string, claimCaseId: string | null) {
  const qc = useQueryClient();
  return () => {
    const cid = claimCaseId ?? '';
    void qc.invalidateQueries({ queryKey: nomineeDeclarationKey(pariwarId, cid) });
    void qc.invalidateQueries({ queryKey: nomineeSnapshotsKey(pariwarId, cid) });
    void qc.invalidateQueries({ queryKey: nomineeCorrectionsKey(pariwarId, cid) });
    void qc.invalidateQueries({ queryKey: nomineeNameCheckKey(pariwarId, cid) });
    void qc.invalidateQueries({ queryKey: claimsUnderCorrectionKey(pariwarId) });
    void qc.invalidateQueries({ queryKey: ['nominee-corrections-pending', pariwarId] });
  };
}

export function usePostNomineeDetermination(pariwarId: string, claimCaseId: string | null) {
  const invalidate = useInvalidateNomineeDeclaration(pariwarId, claimCaseId);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.postNomineeDetermination>[2]) =>
      api.postNomineeDetermination(pariwarId, claimCaseId as string, body),
    onSuccess: invalidate,
    // ⭐ ON A STALENESS ERROR (the 6.18 `usePostNomineeNameCheck` precedent): `stale_watermark` /
    // `stale_supersession` mean the timeline moved — without a refetch the panel kept the OLD watermark
    // and "Reload and look again" resent the identical stale body forever. ⚠ ONLY the metadata timeline
    // (code review 2026-09-24b): refetching the DECRYPTING reads on every failure — a verifier's 403, a
    // validation refusal — wrote an audited decrypt nobody asked for.
    onError: (err: unknown) => {
      if (err instanceof ApiError && DETERMINATION_STALE_CODES.has(err.code)) {
        void qc.invalidateQueries({ queryKey: nomineeDeclarationKey(pariwarId, claimCaseId ?? '') });
      }
    },
  });
}

export function usePostNomineeCorrectionRaise(pariwarId: string, claimCaseId: string | null) {
  const invalidate = useInvalidateNomineeDeclaration(pariwarId, claimCaseId);
  return useMutation({
    mutationFn: (body: Parameters<typeof api.postNomineeCorrectionRaise>[2]) =>
      api.postNomineeCorrectionRaise(pariwarId, claimCaseId as string, body),
    onSuccess: invalidate,
  });
}

/** The SELECTED deceased member's live claims, for the helpline raise — ids only (⛔ no PII). */
export function useNomineeCorrectionRaisableClaims(pariwarId: string, memberId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: ['nominee-correction-raisable-claims', pariwarId, memberId ?? ''] as const,
    queryFn: () => api.getNomineeCorrectionRaisableClaims(pariwarId, memberId as string),
    enabled: Boolean(memberId) && enabled,
  });
}

export function usePostNomineeCorrectionDecision(pariwarId: string, claimCaseId: string | null) {
  const invalidate = useInvalidateNomineeDeclaration(pariwarId, claimCaseId);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      correctionId: string;
      step: 'district' | 'pariwar';
      body: Parameters<typeof api.postNomineeCorrectionDecision>[4];
    }) => api.postNomineeCorrectionDecision(pariwarId, claimCaseId as string, input.correctionId, input.step, input.body),
    onSuccess: invalidate,
    // `step_conflict` & co. mean the request moved on — refetch so the screen shows where it is. ⚠ ONLY on
    // those (code review 2026-09-24b): a 403 or a validation refusal must ⛔ not trigger an audited decrypt.
    onError: (err: unknown) => {
      if (err instanceof ApiError && CORRECTION_STALE_CODES.has(err.code)) {
        const cid = claimCaseId ?? '';
        void qc.invalidateQueries({ queryKey: nomineeDeclarationKey(pariwarId, cid) });
        void qc.invalidateQueries({ queryKey: nomineeCorrectionsKey(pariwarId, cid) });
        void qc.invalidateQueries({ queryKey: ['nominee-corrections-pending', pariwarId] });
      }
    },
  });
}

/** The Pariwar Admin's `-239` refusal list. Decrypts staff-authored rationales only; may refetch. */
export function useNomineeRefusals(pariwarId: string) {
  return useQuery({ queryKey: nomineeRefusalsKey(pariwarId), queryFn: () => api.getNomineeRefusals(pariwarId) });
}

export const pendingNomineeCorrectionsKey = (pariwarId: string) => ['nominee-corrections-pending', pariwarId] as const;

/** The Pariwar Admin's queue — ids only (⛔ no PII), so it may refetch freely. */
export function usePendingNomineeCorrections(pariwarId: string) {
  return useQuery({
    queryKey: pendingNomineeCorrectionsKey(pariwarId),
    queryFn: () => api.getPendingNomineeCorrections(pariwarId),
  });
}

// ── Story 6.21a — the death certificate's clear-date rule ──
export const deathCertificateHistoryKey = (pariwarId: string, claimCaseId: string) =>
  ['death-certificate-history', pariwarId, claimCaseId] as const;

/**
 * The HISTORY — every upload with its reviews, the accepted dates and notes DECRYPTED. ⭐ On demand ONLY and
 * ⛔ never a background refetch: every fetch decrypts Tier-1 data and writes an audit line (6.20's snapshots).
 */
export function useDeathCertificateHistory(pariwarId: string, claimCaseId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: deathCertificateHistoryKey(pariwarId, claimCaseId ?? ''),
    queryFn: () => api.getDeathCertificateHistory(pariwarId, claimCaseId as string),
    enabled: Boolean(claimCaseId) && enabled,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/**
 * ⭐ FORGET the decrypted history when it CLOSES or the claim changes — the `useForgetNomineeDeclarationDetails`
 * A→B→A posture: a closed observer keeps its cache, which would re-render the dates and notes on reopen with
 * ⛔ no click and ⛔ no audit line.
 */
export function useForgetDeathCertificateHistory(pariwarId: string, claimCaseId: string | null) {
  const qc = useQueryClient();
  return (otherClaimCaseId?: string) => {
    qc.removeQueries({ queryKey: deathCertificateHistoryKey(pariwarId, otherClaimCaseId ?? claimCaseId ?? ''), exact: true });
  };
}

/** The review refusals that mean "the certificate moved under you" — refetch the console packet. */
const DEATH_CERTIFICATE_REVIEW_STALE_CODES: ReadonlySet<string> = new Set([
  'death_certificate_review.stale_certificate',
  'death_certificate_review.stale_supersession',
  'death_certificate_review.not_reviewable',
  'death_certificate_review.no_certificate',
  'death_certificate_review.concurrent',
]);

// ── Story 6.21b (D5) — the helpline's death-certificate replacement ──────────────────────────────

export const deathCertificateClaimsForMemberKey = (pariwarId: string, memberId: string) =>
  ['death-certificate-claims-for-member', pariwarId, memberId] as const;

/** The SELECTED member's live claims + their D1 status — ids and status codes only (⛔ no PII; the
 *  nominee-correction-raisable-claims precedent). */
export function useDeathCertificateClaimsForMember(pariwarId: string, memberId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: deathCertificateClaimsForMemberKey(pariwarId, memberId ?? ''),
    queryFn: () => api.getDeathCertificateClaimsForMember(pariwarId, memberId as string),
    enabled: Boolean(memberId) && enabled,
    // Every read is AUDITED (`admin_death_certificate.claims_read`) — so a read is the operator's own act
    // (select, send, Refresh), ⛔ never a background window-focus refetch.
    refetchOnWindowFocus: false,
  });
}

// ── Story 6.22 — the fraud register's investigation ──────────────────────────────────────────────────────────────
export const openFraudInvestigationsKey = (pariwarId: string) => ['open-fraud-investigations', pariwarId] as const;

/** The helpline's list of every claim naming the SELECTED member — only once the read-back is confirmed. */
export function useMemberFraudClaims(pariwarId: string, memberId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: memberFraudClaimsKey(pariwarId, memberId ?? ''),
    queryFn: () => api.getMemberFraudClaims(pariwarId, memberId as string),
    enabled: Boolean(memberId) && enabled,
    refetchOnWindowFocus: false,
    // An AUDITED read (RB9): a reconnect must not perform a look nobody asked for (`useClaimPeerAnswers` is the precedent).
    refetchOnReconnect: false,
  });
}

/** The helpline operator's flag. Refreshes the member's list (and the console's read of that claim). */
export function useFlagClaimForFraud(pariwarId: string, memberId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ claimCaseId, body }: { claimCaseId: string; body: Parameters<typeof api.postFraudFlag>[2] }) =>
      api.postFraudFlag(pariwarId, claimCaseId, body),
    onSettled: (_data, _err, vars) => {
      void qc.invalidateQueries({ queryKey: memberFraudClaimsKey(pariwarId, memberId ?? '') });
      void qc.invalidateQueries({ queryKey: fraudInvestigationKey(pariwarId, vars.claimCaseId) });
      void qc.invalidateQueries({ queryKey: openFraudInvestigationsKey(pariwarId) }); // a flagged claim joins the District Admin's work-list
    },
  });
}

/** The console read — fetched ONLY while the panel is open (a holder's read decrypts and is audited). */
export function useFraudInvestigation(pariwarId: string, claimCaseId: string, enabled: boolean) {
  return useQuery({
    queryKey: fraudInvestigationKey(pariwarId, claimCaseId),
    queryFn: () => api.getFraudInvestigation(pariwarId, claimCaseId),
    enabled,
    refetchOnWindowFocus: false,
    // A holder's read DECRYPTS and is AUDITED: a network reconnect must not perform a look nobody asked for (RC3).
    refetchOnReconnect: false,
  });
}

/** The District Admin's finding. Refreshes the investigation, the console packet and the work-list. */
export function useRecordFraudFinding(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.postFraudFinding>[2]) => api.postFraudFinding(pariwarId, claimCaseId, body),
    // On SETTLE (RC3), ⛔ only on success: a refusal that proves the panel is stale (`already_found`, `not_flagged`,
    // `finder_is_flagger`, `step_conflict`, `concurrent`) must refresh it, else the form is still offered and the other admin's
    // finding unseen. A step-up HOLD wrote nothing and the same write is about to be re-sent: ⛔ a refresh (a decrypting, audited read).
    onSettled: (_data, error) => {
      if (error instanceof ApiError && error.code === 'auth.step_up_required') return;
      void qc.invalidateQueries({ queryKey: fraudInvestigationKey(pariwarId, claimCaseId) });
      void qc.invalidateQueries({ queryKey: verifierConsoleKey(pariwarId, claimCaseId) });
      void qc.invalidateQueries({ queryKey: openFraudInvestigationsKey(pariwarId) });
    },
  });
}

/** Story 6.22f — the CLOSE as "the death is real": the finding's refresh rule (on settle; ⛔ on a step-up hold). */
export function useCloseFraudFlag(pariwarId: string, claimCaseId: string) {
  return useFraudFlagStep(pariwarId, claimCaseId, api.postFraudFlagClose);
}

/** Story 6.22f — the one-time RE-OPEN. */
export function useReopenFraudFlag(pariwarId: string, claimCaseId: string) {
  return useFraudFlagStep(pariwarId, claimCaseId, api.postFraudFlagReopen);
}

/** Story 6.22f (H6) — let ONE new claim through for a member found alive on this claim (the re-file confirmation route). */
export function useReleaseRefileHold(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (note: string) => api.recordRefileConfirmation(pariwarId, claimCaseId, note),
    // On SETTLE: after a lost response the refreshed read says whether a release is waiting.
    onSettled: () => void qc.invalidateQueries({ queryKey: fraudInvestigationKey(pariwarId, claimCaseId) }),
  });
}

function useFraudFlagStep<R>(
  pariwarId: string,
  claimCaseId: string,
  post: (pariwarId: string, claimCaseId: string, body: Parameters<typeof api.postFraudFlagClose>[2]) => Promise<R>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.postFraudFlagClose>[2]) => post(pariwarId, claimCaseId, body),
    onSettled: (_data, error) => {
      if (error instanceof ApiError && error.code === 'auth.step_up_required') return;
      void qc.invalidateQueries({ queryKey: fraudInvestigationKey(pariwarId, claimCaseId) });
      void qc.invalidateQueries({ queryKey: verifierConsoleKey(pariwarId, claimCaseId) });
      void qc.invalidateQueries({ queryKey: openFraudInvestigationsKey(pariwarId) });
    },
  });
}

/** The work-list. */
export function useOpenFraudInvestigations(pariwarId: string) {
  return useQuery({
    queryKey: openFraudInvestigationsKey(pariwarId),
    queryFn: () => api.getOpenFraudInvestigations(pariwarId),
  });
}

// ── Story 6.22c — a nominee who may have taken part in a fraud, and payment on proof of succession ─────────────────
export const nomineeWorkKey = (pariwarId: string) => ['nominee-work', pariwarId] as const;

/** Fetched ONLY while its panel is open: it decrypts and is audited (⛔ a window-focus or reconnect refetch). */
export function useNomineeInvestigation(pariwarId: string, claimCaseId: string, audience: api.NomineeInvestigationAudience, enabled: boolean) {
  return useQuery({
    queryKey: [...nomineeInvestigationKey(pariwarId, claimCaseId), audience],
    queryFn: () => api.getNomineeInvestigation(pariwarId, claimCaseId, audience),
    enabled,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
export function useSuccession(pariwarId: string, claimCaseId: string, enabled: boolean) {
  return useQuery({
    queryKey: successionKey(pariwarId, claimCaseId),
    queryFn: () => api.getSuccession(pariwarId, claimCaseId),
    enabled,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
/**
 * What an act may have changed, by each read's OWN key: a deliberate act by the same human. ⛔ The work-list: its row holds the panel the person is
 * working in, so the page refreshes it when that panel is closed.
 */
export function useRefreshAfterNomineeAct(pariwarId: string, claimCaseId: string): () => void {
  const qc = useQueryClient();
  return () => {
    for (const queryKey of [
      nomineeInvestigationKey(pariwarId, claimCaseId),
      successionKey(pariwarId, claimCaseId),
      nomineeNameCheckKey(pariwarId, claimCaseId),
      verifierConsoleKey(pariwarId, claimCaseId),
      nomineeDeclarationKey(pariwarId, claimCaseId),
    ]) {
      void qc.invalidateQueries({ queryKey });
    }
  };
}
/** The work-list (ids, states and dates only). */
export function useNomineeWork(pariwarId: string) {
  return useQuery({ queryKey: nomineeWorkKey(pariwarId), queryFn: () => api.getNomineeWork(pariwarId) });
}

// ── Story 6.22d — the fraud register's MEMBER BAN (AC11) ─────────────────────────────────────────────────────────

/** The register page — an AUDITED read (the origin's reasons are decrypted): ⛔ a window-focus or reconnect refetch. */
export function useFraudRegister(pariwarId: string) {
  return useQuery({
    queryKey: fraudRegisterKey(pariwarId),
    queryFn: () => api.getFraudRegister(pariwarId),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** Every act of the register page — ONE mutation, so the step-up round trip re-sends exactly the act that was refused. */
export type FraudBanAct =
  | { kind: 'refer'; findingId: string; body: Parameters<typeof api.referFraudBan>[2] }
  | { kind: 'impose'; banId: string; body: Parameters<typeof api.imposeFraudBan>[2] }
  | { kind: 'decline' | 'lift'; banId: string; body: Parameters<typeof api.actOnFraudBan>[3] };

function runFraudBanAct(pariwarId: string, v: FraudBanAct) {
  switch (v.kind) {
    case 'refer':
      return api.referFraudBan(pariwarId, v.findingId, v.body);
    case 'impose':
      return api.imposeFraudBan(pariwarId, v.banId, v.body);
    case 'decline':
    case 'lift':
      return api.actOnFraudBan(pariwarId, v.banId, v.kind, v.body);
  }
}

/** The refusals that do NOT prove the page is stale (the admin's own input was refused): no refetch — each one would be an audited, decrypting re-read. */
const FRAUD_BAN_INPUT_REFUSALS: ReadonlySet<string> = new Set(['fraud_ban.missing_reasons', 'fraud_ban.missing_display', 'admin.display_name_missing']);

/**
 * Refer / impose / decline / lift. The register is refetched on a SUCCESS (it changed) and on a refusal that says what is on screen may be
 * STALE: a 409 / 404 (`already_decided`, `already_lifted`, `memberships_changed`, a `member_moderation.*` state refusal from inside the impose
 * transaction, …) — except the admin's own input refusals — and on an UNKNOWN outcome (a 5xx or a network failure: the write may have committed).
 * ⛔ Not on a step-up HOLD (it wrote nothing and the same act is about to be re-sent), and ⛔ not on a 400 or a 403 — they prove nothing, and each
 * refetch is an AUDITED, DECRYPTING read (6.22d-CR2-P12, CR3-P5).
 */
export function useFraudBanAct(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: FraudBanAct) => runFraudBanAct(pariwarId, v),
    onSettled: (_data, error) => {
      if (error !== null) {
        if (error instanceof ApiError) {
          if (error.code === 'auth.step_up_required' || FRAUD_BAN_INPUT_REFUSALS.has(error.code)) return;
          const staleRefusal = error.status === 409 || error.status === 404 || error.status >= 500;
          if (!staleRefusal) return;
        }
        // A non-ApiError (a network failure) is an unknown outcome: refresh.
      }
      void qc.invalidateQueries({ queryKey: fraudRegisterKey(pariwarId) });
    },
  });
}

// ── Story 6.39c — one trustee decides about a lapsed membership ───────────────────────────────────────────────────

export const lapseCasesKey = (pariwarId: string) => ['lapse-cases', pariwarId] as const;

/** The cases waiting, or decided, a page at a time (a 403 ⇒ the page's own "no access" — never retried). */
export function useLapseCases(pariwarId: string, list: 'waiting' | 'decided') {
  return useInfiniteQuery({
    queryKey: [...lapseCasesKey(pariwarId), list],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => api.getLapseCases(pariwarId, list, pageParam),
    getNextPageParam: (last) => last.next_cursor,
    retry: false,
  });
}

/** ONE case — an AUDITED read of personal details: ⛔ a window-focus or reconnect refetch, ⛔ a kept copy after it is closed. */
export function useLapseCase(pariwarId: string, claimCaseId: string) {
  return useQuery({
    queryKey: lapseCaseKey(pariwarId, claimCaseId),
    queryFn: () => api.getLapseCase(pariwarId, claimCaseId),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
    gcTime: 0,
  });
}

/** The claimant's number — a MUTATION, so each showing is a person's act and nothing caches it. */
export function useLapseClaimantNumber(pariwarId: string, claimCaseId: string) {
  return useMutation({ mutationFn: () => api.getLapseClaimantNumber(pariwarId, claimCaseId), gcTime: 0 });
}

/**
 * The decision. The case and both lists are read again on a success, on a refusal that says the page is STALE (409 / 404) and on an UNKNOWN outcome (a 5xx, a
 * dropped request: it may have been recorded). ⛔ On a step-up hold, a 400 or a 403: they prove nothing, and each case read is audited (the 6.22d rule).
 */
export function useDecideLapseException(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.decideLapseException>[2]) => api.decideLapseException(pariwarId, claimCaseId, body),
    onSettled: (_data, error) => {
      if (error instanceof ApiError) {
        const inputRefusal = error.code === 'lapse_exception.family_not_asked' || error.code === 'admin.display_name_missing';
        if (inputRefusal || !(error.status === 409 || error.status === 404 || error.status >= 500)) return;
      }
      void qc.invalidateQueries({ queryKey: lapseCaseKey(pariwarId, claimCaseId) });
      void qc.invalidateQueries({ queryKey: lapseCasesKey(pariwarId) });
    },
  });
}

// ── Story 6.24a RF14 (b) — the helpline appeal screen ─────────────────────────────────────────────────────────────

export const helplineAppealClaimsKey = (pariwarId: string, memberId: string) =>
  ['helpline-appeal-claims', pariwarId, memberId] as const;

/** The selected member's refused claims and whether each can be appealed now. Audited ⇒ ⛔ not a window-focus refetch. */
export function useHelplineAppealClaims(pariwarId: string, memberId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: helplineAppealClaimsKey(pariwarId, memberId ?? ''),
    queryFn: () => api.getHelplineAppealClaims(pariwarId, memberId as string),
    enabled: Boolean(memberId) && enabled,
    refetchOnWindowFocus: false,
  });
}

/** File an appeal for the family. Re-reads the list on EVERY settle — a refusal (the time limit) moves it too. */
export function useInitiateAppealOnBehalf(pariwarId: string, memberId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (claimCaseId: string) => api.initiateAppealOnBehalf(pariwarId, claimCaseId),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: helplineAppealClaimsKey(pariwarId, memberId ?? '') });
      // An appeal moves the claim `denied` → `appeal_stage_1` (live) — the page's certificate and contact cards read
      // the same member's claims and must ⛔ not keep showing it refused (code review round 2, 2026-10-08).
      void qc.invalidateQueries({ queryKey: deathCertificateClaimsForMemberKey(pariwarId, memberId ?? '') });
    },
  });
}

/**
 * Story 6.41 — one call of the helpline's code. The answer goes to the CALLER only (`mutateAsync`), ⛔ a cache: what a family is told belongs to one claim on
 * one screen (DL5), so ⛔ garbage-collection delay either (`gcTime: 0` — the variables hold the code).
 * `networkMode: 'always'` — by default a call made offline is held, silently, and sent when the connection returns: a second text to a grieving family.
 */
function useHelplineCodeCall<Vars, Result>(call: (vars: Vars) => Promise<Result>) {
  return useMutation({ mutationFn: call, networkMode: 'always', gcTime: 0, retry: false }).mutateAsync;
}

/** The refusal's reason, after the claimant's code. `stale` — the claim moved on: read the member's list again. */
export function useRefusalReasonCode(pariwarId: string, memberId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return {
    send: useHelplineCodeCall((locale: Parameters<typeof api.sendRefusalReasonCode>[2]) => api.sendRefusalReasonCode(pariwarId, claimCaseId, locale)),
    verify: useHelplineCodeCall((code: string) => api.verifyRefusalReasonCode(pariwarId, claimCaseId, code)),
    stale: () => void qc.invalidateQueries({ queryKey: helplineAppealClaimsKey(pariwarId, memberId) }),
  };
}

export const helplineAnswersKey = (pariwarId: string, memberId: string) => ['helpline-answers', pariwarId, memberId] as const;

/** Story 6.46 — the member's requests with an answer that is ⛔ a refusal. Audited ⇒ ⛔ not a window-focus refetch. */
export function useHelplineAnswers(pariwarId: string, memberId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: helplineAnswersKey(pariwarId, memberId ?? ''),
    queryFn: () => api.getHelplineAnswers(pariwarId, memberId as string),
    enabled: Boolean(memberId) && enabled,
    refetchOnWindowFocus: false,
  });
}

/** The answer, after the claimant's code. `stale` — there is nothing to tell any more: read the member's list again. */
export function useRequestAnswerCode(pariwarId: string, memberId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return {
    send: useHelplineCodeCall((locale: Parameters<typeof api.sendRequestAnswerCode>[2]) => api.sendRequestAnswerCode(pariwarId, claimCaseId, locale)),
    verify: useHelplineCodeCall((code: string) => api.verifyRequestAnswerCode(pariwarId, claimCaseId, code)),
    stale: () => void qc.invalidateQueries({ queryKey: helplineAnswersKey(pariwarId, memberId) }),
  };
}

/** The check before a family files, and the nominee's code. */
export function usePrefileCheck(pariwarId: string, memberId: string) {
  return {
    check: useHelplineCodeCall((date: string) => api.checkBeforeFiling(pariwarId, memberId, date)),
    send: useHelplineCodeCall((v: { date: string; locale: Parameters<typeof api.sendPrefileCode>[3] }) => api.sendPrefileCode(pariwarId, memberId, v.date, v.locale)),
    verify: useHelplineCodeCall((v: { date: string; code: string }) => api.verifyPrefileCode(pariwarId, memberId, v.date, v.code)),
  };
}

/** Send a replacement death certificate on the family's behalf. Invalidates the claims-for-member
 *  list on EVERY settle — a success (the fresh status) AND a refusal: a 409 means the server's status
 *  moved on since the list was read (the family's own upload landed, or the claim left the window), and
 *  the D4 line the operator reads out must ⛔ never contradict the refusal beside it. */
export function useUploadHelplineDeathCertificate(pariwarId: string, memberId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { claimCaseId: string; file: File }) =>
      api.uploadHelplineDeathCertificate(pariwarId, input.claimCaseId, input.file),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: deathCertificateClaimsForMemberKey(pariwarId, memberId ?? '') });
    },
  });
}

/**
 * The District Admin's accept / reject review. A success moves the console packet (the item's status and the
 * approve gate), 6.20's timeline (the accepted date) and — only while it is open — the history.
 */
export function usePostDeathCertificateReview(pariwarId: string, claimCaseId: string | null) {
  const qc = useQueryClient();
  const refreshPacket = () => qc.invalidateQueries({ queryKey: verifierConsoleKey(pariwarId, claimCaseId ?? '') });
  return useMutation({
    mutationFn: (body: Parameters<typeof api.postDeathCertificateReview>[2]) =>
      api.postDeathCertificateReview(pariwarId, claimCaseId as string, body),
    onSuccess: () => {
      void refreshPacket();
      void qc.invalidateQueries({ queryKey: nomineeDeclarationKey(pariwarId, claimCaseId ?? '') });
      void qc.invalidateQueries({ queryKey: deathCertificateHistoryKey(pariwarId, claimCaseId ?? '') });
      // Story 6.22f (review round 2, CR2-P5) — an OPEN investigation panel says "the death certificate must be accepted first" on the
      // server's word (`viewer.close_blocked`); its disabled button can start ⛔ refresh of its own. Only a panel that is open refetches.
      void qc.invalidateQueries({ queryKey: fraudInvestigationKey(pariwarId, claimCaseId ?? '') });
    },
    onError: (err: unknown) => {
      if (err instanceof ApiError && DEATH_CERTIFICATE_REVIEW_STALE_CODES.has(err.code)) {
        void refreshPacket();
        // Someone else's review landed first: the certificate's standing changed, so the open panel's blocked reason may have too (CR3-P8).
        void qc.invalidateQueries({ queryKey: fraudInvestigationKey(pariwarId, claimCaseId ?? '') });
      }
    },
  });
}

// ── Story 6.39 — the staff membership check before any drive ─────────────────────────────────────────────────────
export const membershipCheckKey = (pariwarId: string, claimCaseId: string) => ['membership-check', pariwarId, claimCaseId] as const;

/**
 * The PREVIEW — fetched ONLY while the control is open, and ⛔ never in the background: every fetch opens the accepted
 * certificate's date of death and writes an audit line (the death-certificate history's posture).
 */
export function useMembershipCheckPreview(pariwarId: string, claimCaseId: string, enabled: boolean) {
  return useQuery({
    queryKey: membershipCheckKey(pariwarId, claimCaseId),
    queryFn: () => api.getMembershipCheckPreview(pariwarId, claimCaseId),
    enabled,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
    staleTime: Infinity,
    // A claim change drops the previous claim's preview at once (its key has ⛔ observer left).
    gcTime: 0,
  });
}

/**
 * ⭐ FORGET the preview when the control CLOSES (the `useForgetDeathCertificateHistory` posture): a closed observer
 * keeps its cache, which would re-render the date of death on reopen with ⛔ click-to-server and ⛔ audit line — and the
 * control says "Each look is recorded". A reopen is then a fresh, audited read.
 */
export function useForgetMembershipCheckPreview(pariwarId: string, claimCaseId: string | null) {
  const qc = useQueryClient();
  return () => {
    qc.removeQueries({ queryKey: membershipCheckKey(pariwarId, claimCaseId ?? ''), exact: true });
  };
}

/**
 * The refusals that mean "what the check was opened against has moved" — the certificate was reviewed again, the
 * claim left the window, or the identity record changed: refetch the preview AND the console packet, so the staff
 * member sees the current state before checking again.
 */
export const MEMBERSHIP_CHECK_STALE_CODES: ReadonlySet<string> = new Set([
  'membership_check.stale',
  'membership_check.check_changed',
  'membership_check.concurrent',
  'membership_check.certificate_not_accepted',
  'membership_check.certificate_date_unreadable',
  'membership_check.window_closed',
  'membership_check.invalid_outcome',
  'membership_check.no_fee_receipt',
  // Story 6.39a (DL6) — the finance officer recorded (or corrected) the bank's date since the preview.
  'membership_check.bank_date_changed',
]);

/**
 * The District Admin's membership check. A success moves the console packet (its gate section and the approve gate)
 * and the preview (the live check); a STALE refusal refreshes both.
 */
export function usePostMembershipCheck(pariwarId: string, claimCaseId: string | null) {
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: verifierConsoleKey(pariwarId, claimCaseId ?? '') });
    void qc.invalidateQueries({ queryKey: membershipCheckKey(pariwarId, claimCaseId ?? '') });
    // Story 6.39a (code review 2026-11-27) — a recorded check moves the finance officer's list (its sections and tokens).
    void qc.invalidateQueries({ queryKey: feeBankDatesKey(pariwarId) });
  };
  return useMutation({
    mutationFn: (body: Parameters<typeof api.postMembershipCheck>[2]) => api.postMembershipCheck(pariwarId, claimCaseId as string, body),
    onSuccess: refresh,
    onError: (err: unknown) => {
      if (err instanceof ApiError && MEMBERSHIP_CHECK_STALE_CODES.has(err.code)) refresh();
    },
  });
}

// ── Story 6.39a — the finance officer's bank date for a joining fee recorded after the death ─────────────────────
export const feeBankDatesKey = (pariwarId: string) => ['fee-bank-dates', pariwarId] as const;

export function useFeeBankDates(pariwarId: string) {
  return useQuery({ queryKey: feeBankDatesKey(pariwarId), queryFn: () => api.getFeeBankDates(pariwarId) });
}

/** The refusals that mean the list row moved under the finance officer — reload the list (DL11's `stale` line says so). */
export const FEE_BANK_DATE_RELOAD_CODES: ReadonlySet<string> = new Set([
  'fee_bank_date.stale',
  'fee_bank_date.not_held',
  'fee_bank_date.window_closed',
  'fee_bank_date.not_found',
  // ⭐ Story 3.17 (DL10) — the deferred item "`no_fee_receipt` does ⛔ reload the list" closed: the row's joining payment
  // cannot be found (or the member joined without one), so the row the officer sees is out of date — reload it.
  'fee_bank_date.no_fee_receipt',
]);

/**
 * A bank-date write the server ANSWERED with a refusal the page has a line for (DL11): a `fee_bank_date.<reason>`, the
 * missing display name, a 400 / 401 / 403. Anything else is a LOST write (`2026-11-27-512` D2) — it may have landed.
 * ⚠ LOCKSTEP with `feeBankDateErrorMessage` (modules/fee-bank-dates/errors.ts), which reads it.
 */
export function isAnsweredFeeBankDateRefusal(err: unknown): err is ApiError {
  if (!(err instanceof ApiError)) return false;
  return (
    feeBankDateRefusalReasonOf(err.code) !== null ||
    err.code === 'admin.display_name_missing' ||
    err.status === 400 ||
    err.status === 401 ||
    err.status === 403
  );
}

/**
 * The finance officer RECORDS a bank date. A success moves the list AND the claim's console (the membership-check preview
 * and the packet — the gate now waits on `bank_date_recorded`), so an open console never shows the old comparison.
 */
export function usePostFeeBankDate(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { claimCaseId: string; body: Parameters<typeof api.postFeeBankDate>[2] }) =>
      api.postFeeBankDate(pariwarId, args.claimCaseId, args.body),
    onSuccess: (_r, args) => {
      void qc.invalidateQueries({ queryKey: feeBankDatesKey(pariwarId) });
      void qc.invalidateQueries({ queryKey: membershipCheckKey(pariwarId, args.claimCaseId) });
      void qc.invalidateQueries({ queryKey: verifierConsoleKey(pariwarId, args.claimCaseId) });
    },
    onError: (err: unknown, args) => {
      // ⚠ The SAME test as `feeBankDateErrorMessage`: an answer the page has ⛔ line for is a LOST write (a lost response, a 5xx,
      // an untyped 4xx) and its line says "The list has been reloaded" — so it reloads, and the console too: the write MAY
      // have landed (`2026-11-27-512` D2). A typed reload code reloads the list.
      if (!isAnsweredFeeBankDateRefusal(err)) {
        void qc.invalidateQueries({ queryKey: feeBankDatesKey(pariwarId) });
        void qc.invalidateQueries({ queryKey: membershipCheckKey(pariwarId, args.claimCaseId) });
        void qc.invalidateQueries({ queryKey: verifierConsoleKey(pariwarId, args.claimCaseId) });
        return;
      }
      if (FEE_BANK_DATE_RELOAD_CODES.has(err.code)) void qc.invalidateQueries({ queryKey: feeBankDatesKey(pariwarId) });
    },
    // ⛔ The Tier-1 note or the typed reference kept in the mutation cache once the outcome is shown (code review 2026-11-27).
    gcTime: 0,
  });
}

// ── Story 6.39d — staff enter the payment reference the family gives for a yearly fee ────────────────────────────

/** The refusals that say what is on screen has moved on — the check and the case are read again. */
export const RENEWAL_REFERENCE_RELOAD_CODES: ReadonlySet<string> = new Set([
  'renewal_reference.not_held',
  'renewal_reference.check_changed',
  'renewal_reference.concurrent',
  'renewal_reference.not_found',
]);

/**
 * The entry. A success, a refusal that says the page is old, and an UNKNOWN outcome (a 5xx, a dropped request: it may have been stored) read the check, the
 * trustee's case, the finance officer's list and the District Admin's queue again. ⛔ On any other refusal: it proves nothing, and the first two reads are audited.
 */
export function usePostRenewalReference(pariwarId: string, claimCaseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.postRenewalReference>[2]) => api.postRenewalReference(pariwarId, claimCaseId, body),
    onSettled: (_data, error) => {
      if (error instanceof ApiError && error.status < 500 && !RENEWAL_REFERENCE_RELOAD_CODES.has(error.code)) return;
      void qc.invalidateQueries({ queryKey: membershipCheckKey(pariwarId, claimCaseId) });
      void qc.invalidateQueries({ queryKey: lapseCaseKey(pariwarId, claimCaseId) });
      void qc.invalidateQueries({ queryKey: feeBankDatesKey(pariwarId) });
      void qc.invalidateQueries({ queryKey: claimsUnderCorrectionKey(pariwarId) });
    },
    // `networkMode: 'always'` — by default a press made offline is HELD, silently, and sent when the connection returns; the person must be told.
    networkMode: 'always',
    // ⛔ The reference kept in the mutation cache once the outcome is shown (the form also `reset()`s: an observed mutation is never collected).
    gcTime: 0,
  });
}

// ── The Super Admin's WARNING-REASON LIST (Story 6.23a, NW17) ──────────────────────────────────────────────────
export const approvalWarningReasonsKey = (pariwarId: string) => ['approval-warning-reasons', pariwarId] as const;

export function useApprovalWarningReasons(pariwarId: string) {
  return useQuery({ queryKey: approvalWarningReasonsKey(pariwarId), queryFn: () => api.getApprovalWarningReasons(pariwarId) });
}

/**
 * Every cached verifier console of this Pariwar (a key PREFIX of `verifierConsoleKey`) — its packet embeds
 * `approvalWarnings.reasonOptions`, so a reason added or replaced here must reach an already-open console too (code
 * review round 3: ⛔ never offer a replaced reason that 409s `warning_reason_unavailable`).
 */
const pariwarVerifierConsolesKey = (pariwarId: string) => ['verifier-console', pariwarId] as const;

/** ADD a reason; refetches the list (and the Pariwar's cached consoles) on success. */
export function useAddApprovalWarningReason(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.addApprovalWarningReason>[1]) => api.addApprovalWarningReason(pariwarId, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: pariwarVerifierConsolesKey(pariwarId) });
      return qc.invalidateQueries({ queryKey: approvalWarningReasonsKey(pariwarId) });
    },
  });
}

/**
 * REPLACE a reason with a newer one; refetches the list on EVERY outcome (`onSettled`, ⛔ not just
 * `onSuccess`) — a 409 means the list is stale and needs a refetch regardless (re-review 2026-10-05:
 * the comment used to claim "success AND a 409" specifically, but any other failure refetches too; the
 * wasted GET on an unrelated error is harmless, so the broader `onSettled` is kept as written).
 */
export function useReplaceApprovalWarningReason(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { reasonId: string; body: Parameters<typeof api.replaceApprovalWarningReason>[2] }) =>
      api.replaceApprovalWarningReason(pariwarId, input.reasonId, input.body),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: pariwarVerifierConsolesKey(pariwarId) });
      return qc.invalidateQueries({ queryKey: approvalWarningReasonsKey(pariwarId) });
    },
  });
}

// ── Story 6.36c — the workplace list, the queue and the campaigns ────────────────────────────────────────────────────
export const adminWorkplacesKey = (pariwarId: string) => ['admin-workplaces', pariwarId] as const;
export const workplaceRequestsKey = (pariwarId: string) => ['workplace-requests', pariwarId] as const;
export const knownPeopleCampaignsKey = (pariwarId: string) => ['known-people-campaigns', pariwarId] as const;
/**
 * ONE mutation key for every 6.36c write (add / rename / delist / relist, suggest / close, campaign start / end) — code
 * review round 2: a page disables EVERY write control while ANY of its writes is in flight (`useWorkplaceWriting`),
 * including a write owned by a child component (the campaign control under the queue). ⛔ The step-up send / verify.
 */
export const workplaceWritesKey = (pariwarId: string) => ['workplace-writes', pariwarId] as const;

/** `true` while ANY 6.36c write of this Pariwar is in flight (code review round 2). */
export function useWorkplaceWriting(pariwarId: string): boolean {
  return useIsMutating({ mutationKey: workplaceWritesKey(pariwarId) }) > 0;
}

/**
 * One page of the list (the filters and the cursor are part of the key). `keepPreviousData` (code review round 2) — a
 * new filter keeps the rows on screen until its answer lands, ⛔ a "Loading…" flash on every (debounced) keystroke.
 */
export function useAdminWorkplaces(pariwarId: string, q: Parameters<typeof api.getAdminWorkplaces>[1] = {}) {
  return useQuery({
    queryKey: [...adminWorkplacesKey(pariwarId), q] as const,
    queryFn: () => api.getAdminWorkplaces(pariwarId, q),
    placeholderData: keepPreviousData,
  });
}

function useWorkplaceWrite<V>(pariwarId: string, fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationKey: workplaceWritesKey(pariwarId),
    mutationFn: fn,
    // A refusal can mean the list moved under the page (another staff member delisted the row) — refetch on EVERY outcome.
    onSettled: () => qc.invalidateQueries({ queryKey: adminWorkplacesKey(pariwarId) }),
  });
}

export function useAddAdminWorkplace(pariwarId: string) {
  return useWorkplaceWrite(pariwarId, (body: Parameters<typeof api.addAdminWorkplace>[1]) => api.addAdminWorkplace(pariwarId, body));
}

export function useRenameAdminWorkplace(pariwarId: string) {
  return useWorkplaceWrite(pariwarId, (v: { workplaceId: string; name: string }) => api.renameAdminWorkplace(pariwarId, v.workplaceId, v.name));
}

export function useSetAdminWorkplaceListed(pariwarId: string) {
  return useWorkplaceWrite(pariwarId, (v: { workplaceId: string; action: 'delist' | 'relist' }) => api.setAdminWorkplaceListed(pariwarId, v.workplaceId, v.action));
}

/**
 * One page of the queue. The previous page stays on screen while a new DISTRICT filter or cursor loads (code review
 * round 2), but ⛔ across a TAB switch: the other tab's requests shown under this tab's heading would be wrong.
 */
export function useWorkplaceRequests(pariwarId: string, q: { state: 'pending' | 'suggested'; district?: string; cursor?: string }) {
  return useQuery({
    queryKey: [...workplaceRequestsKey(pariwarId), q] as const,
    queryFn: () => api.getWorkplaceRequests(pariwarId, q),
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[2].state === q.state ? previous : undefined),
  });
}

function useRequestWrite<V>(pariwarId: string, fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationKey: workplaceWritesKey(pariwarId),
    mutationFn: fn,
    // A 409 means the queue is stale (the member posted again, or another admin acted) — refetch on EVERY outcome.
    onSettled: () => qc.invalidateQueries({ queryKey: workplaceRequestsKey(pariwarId) }),
  });
}

export function useSuggestWorkplace(pariwarId: string) {
  return useRequestWrite(pariwarId, (v: { requestId: string; workplaceId: string }) => api.suggestWorkplaceForRequest(pariwarId, v.requestId, v.workplaceId));
}

export function useCloseWorkplaceRequest(pariwarId: string) {
  return useRequestWrite(pariwarId, (requestId: string) => api.closeWorkplaceRequest(pariwarId, requestId));
}

export function useKnownPeopleCampaigns(pariwarId: string, q: Parameters<typeof api.getKnownPeopleCampaigns>[1] = {}) {
  return useQuery({
    queryKey: [...knownPeopleCampaignsKey(pariwarId), q] as const,
    queryFn: () => api.getKnownPeopleCampaigns(pariwarId, q),
  });
}

export function useStartKnownPeopleCampaign(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationKey: workplaceWritesKey(pariwarId),
    mutationFn: (body: { startsOn: string; endsOn: string }) => api.startKnownPeopleCampaign(pariwarId, body),
    onSettled: () => qc.invalidateQueries({ queryKey: knownPeopleCampaignsKey(pariwarId) }),
  });
}

export function useEndKnownPeopleCampaign(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationKey: workplaceWritesKey(pariwarId),
    mutationFn: (campaignId: string) => api.endKnownPeopleCampaign(pariwarId, campaignId),
    onSettled: () => qc.invalidateQueries({ queryKey: knownPeopleCampaignsKey(pariwarId) }),
  });
}

// ── Story 6.27a (PM12) — the helpline's "Requests to confirm a death" panel ──────────────────────────────────────────

export const helplinePeerRequestsKey = (pariwarId: string, memberId: string) => ['helpline-peer-requests', pariwarId, memberId] as const;

/** The caller's open, TEXTED requests (EMPTY until 6.27c texts anyone). ⛔ A window-focus refetch (a gated read). */
export function useHelplinePeerRequests(pariwarId: string, memberId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: helplinePeerRequestsKey(pariwarId, memberId ?? ''),
    queryFn: () => api.getHelplinePeerRequests(pariwarId, memberId as string),
    enabled: Boolean(memberId) && enabled,
    refetchOnWindowFocus: false,
    retry: false,
  });
}

/**
 * Save ONE answer. An acknowledged save PATCHES that request's answers in the cache from the save's own response
 * (second-pass review S36 — ⛔ a full re-read of the gated, decrypting list on every tap). Keep rejected drafts mounted
 * for retry / step-up recovery; a terminal refusal re-reads the list so the obsolete request leaves it.
 */
export function useHelplineSavePeerAnswer(pariwarId: string, memberId: string | null) {
  const qc = useQueryClient();
  const key = helplinePeerRequestsKey(pariwarId, memberId ?? '');
  return useMutation({
    mutationFn: (input: {
      pingId: string;
      questionKey: string;
      value: import('@twt/contracts').PeerRequestAnswerValue;
      idempotencyKey: string;
      /** Story 6.33 (R7) — the version the card rendered. */
      questionnaireVersionId: string;
    }) => {
      // ⛔ `/members/null/…` (third-pass review U13 (d)) — a save needs the caller it is bound to.
      if (memberId === null) throw new Error('[helpline] a peer answer is saved for a selected caller only');
      return api.saveHelplinePeerAnswer(pariwarId, memberId, input.pingId, input.questionKey, input.value, input.idempotencyKey, input.questionnaireVersionId);
    },
    onSuccess: (result, input) =>
      qc.setQueryData<import('@twt/contracts').HelplinePeerRequestListResponse>(key, (old) =>
        old === undefined ? old : { items: old.items.map((i) => (i.pingId === input.pingId ? { ...i, answers: result.answers } : i)) },
      ),
    onError: (error) => {
      // Terminal window/ownership/access changes must refresh and hide the obsolete request. ⭐ Story 6.33 (R7) — ⛔ a
      // VERSION change: the card's own reload (`onReload`) refetches the list itself, and the rebuilt card applies the unsent
      // answers the previous card MIRRORED into the shared hand-over (review RV7), so a refetch here would only duplicate it.
      if (error instanceof ApiError && error.code !== 'peer_request.questionnaire_version_stale' && (
        error.status === 404 || error.status === 409 || error.status === 401 ||
        (error.status === 403 && error.code !== 'auth.step_up_required')
      )) void qc.invalidateQueries({ queryKey: key });
    },
  });
}

/** Submit the neighbour's reply (locks it for the app too). */
export function useHelplineSubmitPeerReply(pariwarId: string, memberId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { pingId: string; idempotencyKey: string }) => {
      if (memberId === null) throw new Error('[helpline] a reply is submitted for a selected caller only');
      return api.submitHelplinePeerReply(pariwarId, memberId, input.pingId, input.idempotencyKey);
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: helplinePeerRequestsKey(pariwarId, memberId ?? '') }),
  });
}

/** Re-read EVERY caller's requests — after a step-up succeeds, so a panel refused for want of one recovers (review S34). */
export function useRefreshHelplinePeerRequests() {
  const qc = useQueryClient();
  return () => void qc.invalidateQueries({ queryKey: ['helpline-peer-requests'] });
}

// ── Story 6.33 — the questionnaire CHAIN ───────────────────────────────────────────────────────────────────────────────
// The page reads the TENANT list / detail for a Pariwar Admin and the GLOBAL ones for the Super Admin (who may hold ⛔ grant
// row in the Pariwar — `scopeResolutionHook` would 404 them). Every write invalidates the page's reads.

export const questionnaireVersionsKey = (pariwarId: string, global: boolean) => ['questionnaire-versions', pariwarId, global] as const;
const questionnaireVersionsRoot = ['questionnaire-versions'] as const;

export function useQuestionnaireVersions(pariwarId: string, global: boolean) {
  return useQuery({
    queryKey: questionnaireVersionsKey(pariwarId, global),
    queryFn: () => (global ? api.getGlobalQuestionnaireVersions(pariwarId) : api.getQuestionnaireVersions(pariwarId)),
  });
}

export function useQuestionnaireVersion(pariwarId: string, global: boolean, versionId: string | null) {
  return useQuery({
    queryKey: [...questionnaireVersionsKey(pariwarId, global), 'detail', versionId] as const,
    queryFn: () => (global ? api.getGlobalQuestionnaireVersion(versionId!) : api.getQuestionnaireVersionDetail(pariwarId, versionId!)),
    enabled: versionId !== null,
  });
}

export function usePariwarsKeepingOwnQuestionnaire(kind: import('@twt/contracts').QuestionnaireVersionKind, enabled: boolean) {
  return useQuery({ queryKey: [...questionnaireVersionsRoot, 'keeping-own', kind] as const, queryFn: () => api.getPariwarsKeepingOwnQuestionnaire(kind), enabled });
}

/**
 * One mutation for every chain act — the caller passes the act; each refetches the page's reads on success.
 * ⚠ TanStack fires `mutate`'s per-call callbacks for the LATEST call only: the page runs each act on its OWN promise
 * (`mutateAsync`), so a second click cannot drop the first call's step-up prompt or `onDone` (review RV15).
 */
export function useQuestionnaireChainAct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (run: () => Promise<import('@twt/contracts').QuestionnaireStepResponse>) => run(),
    onSuccess: () => qc.invalidateQueries({ queryKey: questionnaireVersionsRoot }),
  });
}

// ── Story 12.2 (`2026-11-01-433`) — the admin MODULE surface ─────────────────────────────────────────────────────────────
// Per-feature keys under `['modules', pariwarId]`; every write invalidates the Pariwar's module reads. Writes are driven with
// `mutateAsync` by the pages (TR5 — per-call `mutate` callbacks fire for the latest call only). Create / publish / withdraw do
// NOT return the invalidation from `onSuccess`: a returned promise is awaited, so the button would stay busy (and the result
// unannounced) until every active module read had refetched (review RC15). Registering a partner still awaits its one list
// read — the select needs the new partner's name before it is chosen.

const modulesRoot = (pariwarId: string) => ['modules', pariwarId] as const;
export const modulesListKey = (pariwarId: string, state: import('@twt/contracts').ModuleState | null) =>
  [...modulesRoot(pariwarId), 'list', state ?? 'all'] as const;
export const moduleDetailKey = (pariwarId: string, moduleId: string) => [...modulesRoot(pariwarId), 'detail', moduleId] as const;

/** The list, a cursor page at a time ("Load more" while `next_cursor` is non-null). */
export function useModules(pariwarId: string, state: import('@twt/contracts').ModuleState | null) {
  return useInfiniteQuery({
    queryKey: modulesListKey(pariwarId, state),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      api.listModules(pariwarId, {
        ...(state !== null ? { state } : {}),
        ...(pageParam !== undefined ? { cursor: pageParam } : {}),
      }),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    retry: false,
  });
}

export function useModuleDetail(pariwarId: string, moduleId: string | null) {
  return useQuery({
    queryKey: moduleDetailKey(pariwarId, moduleId ?? ''),
    queryFn: () => api.getModuleDetail(pariwarId, moduleId!),
    enabled: moduleId !== null,
    retry: false,
  });
}

export function useModuleScopeOptions(pariwarId: string) {
  return useQuery({ queryKey: [...modulesRoot(pariwarId), 'scope-options'] as const, queryFn: () => api.getModuleScopeOptions(pariwarId), retry: false });
}

export function useModulePartners(pariwarId: string) {
  return useQuery({ queryKey: [...modulesRoot(pariwarId), 'partners'] as const, queryFn: () => api.listModulePartners(pariwarId), retry: false });
}

export function useCreateModulePartner(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { body: import('@twt/contracts').CreateModulePartnerRequest; idempotencyKey: string }) =>
      api.createModulePartner(pariwarId, input.body, input.idempotencyKey),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...modulesRoot(pariwarId), 'partners'] }),
  });
}

export function useAuthorModule(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { body: import('@twt/contracts').AuthorModuleRequest; idempotencyKey: string }) =>
      api.authorModule(pariwarId, input.body, input.idempotencyKey),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: modulesRoot(pariwarId) });
    },
  });
}

export function usePublishModule(pariwarId: string, moduleId: string) {
  const qc = useQueryClient();
  return useMutation({
    // Story 12.5b (QE6 (A)) — the PUBLISHER's route rides with the ticks; the page passes the radio the publisher chose (⛔ default).
    mutationFn: (input: { idempotencyKey: string; leadRoute: import('@twt/contracts').ModuleLeadRoute }) =>
      api.publishModule(
        pariwarId,
        moduleId,
        { tone_checklist_confirmed: true, hindi_reviewed: true, partner_agreement_confirmed: true, lead_route: input.leadRoute },
        input.idempotencyKey,
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: modulesRoot(pariwarId) });
    },
  });
}

/** Story 12.5b (QE12 (A)) — staff enter a partner's totals; the detail refetches to show the newest entry per period. */
export function useRecordPartnerFormTotals(pariwarId: string, moduleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { body: import('@twt/contracts').RecordPartnerFormTotalsRequest; idempotencyKey: string }) =>
      api.recordPartnerFormTotals(pariwarId, moduleId, input.body, input.idempotencyKey),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: modulesRoot(pariwarId) });
    },
  });
}

// Story 12.3 (`2026-12-01-538` QE3 A, QE16 A) — the place on the members' offer list, and the staff list of interests withdrawn after the
// details were sent (dates only — ⛔ member name).
export const moduleShelfPositionKey = (pariwarId: string, moduleId: string) => [...modulesRoot(pariwarId), 'shelf-position', moduleId] as const;

export function useModuleShelfPosition(pariwarId: string, moduleId: string) {
  return useQuery({ queryKey: moduleShelfPositionKey(pariwarId, moduleId), queryFn: () => api.getModuleShelfPosition(pariwarId, moduleId), retry: false });
}

export function useSetModuleShelfPosition(pariwarId: string, moduleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { position: number; idempotencyKey: string }) =>
      api.setModuleShelfPosition(pariwarId, moduleId, input.position, input.idempotencyKey),
    // ⛔ RETURNED: `mutateAsync` would wait for the refetch, so a hung GET would hold Save disabled and a failed one would say "saved"
    // beside the old position. The section shows the refetch's own failure (code review P11).
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: moduleShelfPositionKey(pariwarId, moduleId) });
    },
  });
}

export function useModuleWithdrawnAfterDelivery(pariwarId: string, moduleId: string, enabled: boolean) {
  return useQuery({
    queryKey: [...modulesRoot(pariwarId), 'withdrawn-after-delivery', moduleId] as const,
    queryFn: () => api.listModuleWithdrawnAfterDelivery(pariwarId, moduleId),
    enabled,
    retry: false,
  });
}

export function useWithdrawModule(pariwarId: string, moduleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { idempotencyKey: string }) => api.withdrawModule(pariwarId, moduleId, input.idempotencyKey),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: modulesRoot(pariwarId) });
    },
  });
}

// ── Story 13.1a — the FIELD-WORKER console ───────────────────────────────────────────────────────────────────────────────
// ⛔ NO hook for the registration or the code read: the register page calls `api.registerFieldWorker` itself so no submitted name or
// mobile is kept in TanStack's MutationCache after the page is left (review R5), and the code reveal calls `api.readFieldWorkerCode`
// itself so a code never enters any cache (AD13; review R4 — a generation token drops a late answer). The list pages hold NAMES while
// open (the client default `gcTime: 0` drops them on unmount); the identity query is removed on close, on approve and when another
// worker or district is chosen (WorkerDetail, ApprovalsPage, FindWorkerPage).
//
// ⛔ EXPLICITLY OPTED OUT OF BACKGROUND REFETCHING — the list and the identity reads (the `useNomineeNameCheck` trap; review CR2).
// Every list page DECRYPTS up to 25 names and every identity read the name and the full mobile, each with an audit line: on the
// client defaults a window focus or a reconnect would write those lines and spend those decrypts with nobody having asked (an
// infinite list re-walks every loaded page). ⛔ Do not remove these flags to "keep it fresh": a list is refreshed by the approval
// that changes it, by a 409 that says it is stale (`fieldWorkerListIsStale`), or by the admin's own "Try again".

const fieldWorkersRoot = (pariwarId: string) => ['field-workers', pariwarId] as const;
export const fieldWorkersListKey = (pariwarId: string, state: import('@twt/contracts').FieldWorkerState, district: string | null) =>
  // ⛔ NOT `district ?? '*'`: a typed district `*` would share the all-districts entry (review CR13). The two shapes cannot collide.
  [...fieldWorkersRoot(pariwarId), 'list', state, district === null ? (['all'] as const) : (['district', district] as const)] as const;
export const fieldWorkerListsKey = (pariwarId: string) => [...fieldWorkersRoot(pariwarId), 'list'] as const;
export const fieldWorkerIdentityKey = (pariwarId: string, fieldWorkerId: string) => [...fieldWorkersRoot(pariwarId), 'identity', fieldWorkerId] as const;
/** Story 13.1d — the move-request lists, one request (the detail panel) and the officer's notices. */
export const fieldWorkerMoveRequestsRoot = (pariwarId: string) => [...fieldWorkersRoot(pariwarId), 'move-requests'] as const;
export const fieldWorkerMoveRequestsKey = (pariwarId: string, state: 'open' | 'closed', district: string | null) =>
  [...fieldWorkerMoveRequestsRoot(pariwarId), 'list', state, district === null ? (['all'] as const) : (['district', district] as const)] as const;
export const fieldWorkerMoveRequestKey = (pariwarId: string, moveRequestId: string) => [...fieldWorkerMoveRequestsRoot(pariwarId), 'one', moveRequestId] as const;
export const fieldWorkerNoticesKey = (pariwarId: string) => [...fieldWorkersRoot(pariwarId), 'notices'] as const;
/** Story 13.1f — the appeal lists, the eligible list and one worker's appeals. */
export const fieldWorkerEndingAppealsRoot = (pariwarId: string) => [...fieldWorkersRoot(pariwarId), 'ending-appeals'] as const;
/** Story 13.6 — the patterns to check (the queue, the count, a worker's panel). */
export const fieldWorkerSignalsRoot = (pariwarId: string) => [...fieldWorkersRoot(pariwarId), 'signals'] as const;
/** Story 13.6a — the people a worker cannot reach (the list, the count). */
export const fieldWorkerReachChecksRoot = (pariwarId: string) => [...fieldWorkersRoot(pariwarId), 'reach-checks'] as const;
/** Story 13.1c — one worker's log (the history panel). */
export const fieldWorkerLogKey = (pariwarId: string, fieldWorkerId: string) => [...fieldWorkersRoot(pariwarId), 'log', fieldWorkerId] as const;

export function useFieldWorkerDistricts(pariwarId: string) {
  return useQuery({ queryKey: [...fieldWorkersRoot(pariwarId), 'districts'] as const, queryFn: () => api.getFieldWorkerDistricts(pariwarId), retry: false });
}

/** A list, a cursor page at a time. `enabled: false` until the page has a district when it requires one (the finder). */
export function useFieldWorkers(pariwarId: string, state: import('@twt/contracts').FieldWorkerState, district: string | null, enabled = true) {
  return useInfiniteQuery({
    queryKey: fieldWorkersListKey(pariwarId, state, district),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      api.listFieldWorkers(pariwarId, {
        state,
        ...(district !== null ? { district } : {}),
        ...(pageParam !== undefined ? { cursor: pageParam } : {}),
      }),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    enabled,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/**
 * Story 13.4 — "Members brought in". What the page shows is a function of the CHOICE (RP5): nothing until one is made; the whole Pariwar;
 * or one district. The key carries the kind AND the district, so the whole-Pariwar view and a district view never share an entry (the
 * CR13 shape above). Every page is an audit line: `gcTime: 0`, ⛔ refetch on focus / reconnect.
 */
export type BroughtInChoice = { kind: 'unchosen' } | { kind: 'pariwar' } | { kind: 'district'; district: string };
export const fieldWorkersBroughtInRoot = (pariwarId: string) => [...fieldWorkersRoot(pariwarId), 'brought-in'] as const;
export const fieldWorkersBroughtInKey = (pariwarId: string, choice: BroughtInChoice) =>
  [
    ...fieldWorkersBroughtInRoot(pariwarId),
    'summary',
    choice.kind === 'district' ? (['district', choice.district] as const) : ([choice.kind] as const),
  ] as const;
export const fieldWorkerBroughtInMembersKey = (pariwarId: string, fieldWorkerId: string, status: string) =>
  [...fieldWorkersBroughtInRoot(pariwarId), 'members', fieldWorkerId, status] as const;
export const fieldWorkerAllocationFlagsKey = (pariwarId: string) => [...fieldWorkersBroughtInRoot(pariwarId), 'allocation-flags'] as const;

/** The counts page, a cursor page at a time — DISABLED while nothing is chosen (the finder's shape). */
export function useFieldWorkersBroughtIn(pariwarId: string, choice: BroughtInChoice) {
  return useInfiniteQuery({
    queryKey: fieldWorkersBroughtInKey(pariwarId, choice),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      api.getFieldWorkersBroughtIn(pariwarId, {
        ...(choice.kind === 'district' ? { district: choice.district } : {}),
        ...(pageParam !== undefined ? { cursor: pageParam } : {}),
      }),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    enabled: choice.kind !== 'unchosen',
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** One worker's joined members, a cursor page at a time, of one standing (or all). */
export function useFieldWorkerBroughtInMembers(
  pariwarId: string,
  fieldWorkerId: string,
  status: 'all' | import('@twt/contracts').FieldWorkerBroughtInStanding,
) {
  return useInfiniteQuery({
    queryKey: fieldWorkerBroughtInMembersKey(pariwarId, fieldWorkerId, status),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      api.getFieldWorkerBroughtInMembers(pariwarId, fieldWorkerId, { status, ...(pageParam !== undefined ? { cursor: pageParam } : {}) }),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** The allocation flags (⛔ infinite — bounded at 200). `enabled` only when the counts said the caller may open member lines (RP4). */
export function useFieldWorkerAllocationFlags(pariwarId: string, enabled: boolean) {
  return useQuery({
    queryKey: fieldWorkerAllocationFlagsKey(pariwarId),
    queryFn: () => api.getFieldWorkerAllocationFlags(pariwarId),
    enabled,
    // `enabled` follows the CHOSEN view's first page, so it drops and returns on every change of choice; a stale query would refetch
    // on each return, and every flags read is an audit line (review S1). Fresh for the life of the page; `gcTime: 0` still evicts it
    // on unmount, and a Retry is an explicit `refetch()`.
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** One worker's identity — the panel mounts this hook only while it is open. */
export function useFieldWorkerIdentity(pariwarId: string, fieldWorkerId: string) {
  return useQuery({
    queryKey: fieldWorkerIdentityKey(pariwarId, fieldWorkerId),
    queryFn: () => api.getFieldWorkerIdentity(pariwarId, fieldWorkerId),
    // Set here, not left to the client default: since review CR2 this is the only thing that drops a decrypted identity when the
    // panel unmounts by a route change (review CR48).
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
  });
}

/**
 * The 409s that say the list on screen is stale: the worker was already approved, moved to another district, or (Story 13.1c AD10 (b),
 * 13.1a CR60) is no longer active — a `code_not_available` now means the row's state changed since the list was read.
 */
export function fieldWorkerListIsStale(err: unknown): boolean {
  return (
    err instanceof ApiError &&
    (err.code === 'field_worker.illegal_transition' ||
      err.code === 'field_worker.kyc_already_completed' ||
      err.code === 'field_worker.authorization_stale' ||
      err.code === 'field_worker.code_not_available' ||
      // Story 13.1f — the list moved under the officer.
      err.code === 'field_worker.ending_changed' ||
      // Code review round 2, R2A-2 — an End from a screen that is out of date (the worker changed, or was ended and restored, since).
      err.code === 'field_worker.state_changed' ||
      err.code === 'field_worker.appeal_not_open' ||
      // Code review round 2, chunk D (R2D-7) — its two siblings: another officer lodged first (`appeal_open`) or the Panel already refused
      // one (`appeal_already_decided`), so the form and the lists on screen are out of date and every retry would answer the same 409.
      // `appeal_not_found` too: its line says "The list has been refreshed", which is only true if this refreshes it.
      err.code === 'field_worker.appeal_open' ||
      err.code === 'field_worker.appeal_already_decided' ||
      err.code === 'field_worker.appeal_not_found')
  );
}

/**
 * Approve — the variables are an id and a key (⛔ a name or mobile). The lists refresh in the background: ⛔ the mutation does NOT
 * wait for the refresh (the approval has committed; the button must leave "Approving…" then — review CR9). A 409 that says the
 * list is stale (`fieldWorkerListIsStale`) refreshes it too.
 */
export function useApproveFieldWorker(pariwarId: string) {
  const qc = useQueryClient();
  const refreshLists = (): void => {
    void qc.invalidateQueries({ queryKey: fieldWorkerListsKey(pariwarId) });
  };
  return useMutation({
    // Story 13.1d (13.1c CR34, its patch review's `networkMode` finding): `'always'`, as every field-worker act — offline, an approval
    // must fail at once as a retryable network error, ⛔ pause and then run on reconnect long after the officer gave up.
    networkMode: 'always',
    mutationFn: (input: { fieldWorkerId: string; idempotencyKey: string }) => api.approveFieldWorker(pariwarId, input.fieldWorkerId, input.idempotencyKey),
    onSuccess: refreshLists,
    onError: (err) => {
      if (fieldWorkerListIsStale(err)) refreshLists();
    },
  });
}

// ── Story 13.1c — the lifecycle acts and the log ──

/**
 * One worker's log — an infinite query the history panel enables only on its explicit "Show history" click. `gcTime: 0` like the
 * identity ([[project_query_gctime_blinds_removal_tests]]): nothing is kept once the panel is gone. ⛔ Background refetching (the
 * module's rule above): it is refreshed by an act that changes it.
 */
export function useFieldWorkerLog(pariwarId: string, fieldWorkerId: string, enabled: boolean, record?: string) {
  return useInfiniteQuery({
    // Story 13.1f — an earlier record's log (`record`) is its own entry under the worker's key, so an act's refresh reaches it too.
    queryKey: record === undefined ? fieldWorkerLogKey(pariwarId, fieldWorkerId) : ([...fieldWorkerLogKey(pariwarId, fieldWorkerId), 'record', record] as const),
    initialPageParam: undefined as number | undefined,
    queryFn: ({ pageParam }) =>
      api.getFieldWorkerLog(pariwarId, fieldWorkerId, { ...(pageParam === undefined ? {} : { after: pageParam }), ...(record === undefined ? {} : { record }) }),
    getNextPageParam: (last) => last.next_after ?? undefined,
    enabled,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** What every act's mutation takes: the worker, the act, and the key the page minted for this submission attempt. */
export type FieldWorkerActInput =
  | { act: 'move'; fieldWorkerId: string; idempotencyKey: string; body: import('@twt/contracts').MoveFieldWorkerRequest }
  | { act: 'suspend'; fieldWorkerId: string; idempotencyKey: string; body: import('@twt/contracts').SuspendFieldWorkerRequest }
  | { act: 'reactivate'; fieldWorkerId: string; idempotencyKey: string }
  | { act: 'terminate'; fieldWorkerId: string; idempotencyKey: string; body: import('@twt/contracts').TerminateFieldWorkerRequest }
  // Story 13.1f (AD6) — the undo of a mistaken ending, naming the ending the panel showed.
  | { act: 'undo'; fieldWorkerId: string; idempotencyKey: string; body: import('@twt/contracts').UndoFieldWorkerEndingRequest };

/**
 * Move / suspend / reactivate / end (Story 13.1c AD8) — ONE mutation for the four, the act in the variables. On success the lists and
 * the log refresh in the background, and the open panel's identity is UPDATED from the 200 (`current_state`, `district`) with
 * `setQueryData` — ⛔ invalidated: a refetch would decrypt the name and mobile again and write a `field_worker.identity_viewed` line
 * nobody asked for (G13). A 409 that says the list is stale refreshes the lists and the log too.
 */
export function useFieldWorkerAct(pariwarId: string) {
  const qc = useQueryClient();
  const refresh = (fieldWorkerId: string): void => {
    void qc.invalidateQueries({ queryKey: fieldWorkerListsKey(pariwarId) });
    void qc.invalidateQueries({ queryKey: fieldWorkerLogKey(pariwarId, fieldWorkerId) });
  };
  return useMutation({
    // `'always'`, not the default `'online'`: an offline mutation would PAUSE (the form stuck on "Saving…", Cancel disabled) and then
    // RUN on reconnect, long after the officer gave up — a Suspend or an irreversible End nobody is watching. Offline, the request
    // fails at once as a retryable network error, and a retry reuses the attempt's key (review CR22).
    networkMode: 'always',
    mutationFn: (input: FieldWorkerActInput) => {
      switch (input.act) {
        case 'move':
          return api.moveFieldWorker(pariwarId, input.fieldWorkerId, input.body, input.idempotencyKey);
        case 'suspend':
          return api.suspendFieldWorker(pariwarId, input.fieldWorkerId, input.body, input.idempotencyKey);
        case 'reactivate':
          return api.reactivateFieldWorker(pariwarId, input.fieldWorkerId, input.idempotencyKey);
        case 'terminate':
          return api.terminateFieldWorker(pariwarId, input.fieldWorkerId, input.body, input.idempotencyKey);
        case 'undo':
          return api.undoFieldWorkerEnding(pariwarId, input.fieldWorkerId, input.body.expected_ending_version, input.idempotencyKey);
      }
    },
    onSuccess: (result, input) => {
      // Story 13.1f (G24) — the version travels with the state and district, so "Undo ending" pressed straight after End names THIS ending.
      qc.setQueryData(fieldWorkerIdentityKey(pariwarId, input.fieldWorkerId), (old: import('@twt/contracts').FieldWorkerIdentityResponse | undefined) =>
        old === undefined ? old : { ...old, current_state: result.current_state, district: result.district, state_event_version: result.state_event_version },
      );
      refresh(input.fieldWorkerId);
      void qc.invalidateQueries({ queryKey: fieldWorkerEndingAppealsRoot(pariwarId) });
    },
    onError: (err, input) => {
      if (fieldWorkerListIsStale(err)) refresh(input.fieldWorkerId);
      // Story 13.1f (AD6) — the ending moved on: the IDENTITY is re-read too, so a retry names the current version.
      // R2A-2 — the same for an End whose version was out of date: the identity names the current version for the next attempt.
      // Code review round 3, R3-1 — and the worker's APPEALS: the Undo confirm judges "their open appeal will close" from them, and a
      // re-read identity naming a NEW ending against the appeals read when the form opened (none on that ending) let the retry close an
      // appeal the officer was never told of. The confirm waits on the re-read (`undoCheckReady`).
      if (err instanceof ApiError && (err.code === 'field_worker.ending_changed' || err.code === 'field_worker.state_changed')) {
        void qc.invalidateQueries({ queryKey: fieldWorkerIdentityKey(pariwarId, input.fieldWorkerId) });
        void qc.invalidateQueries({ queryKey: fieldWorkerEndingAppealsRoot(pariwarId) });
      }
    },
  });
}

// ── Story 13.1d — the move requests and the officer's notices ──
// The lists and the detail DECRYPT worker names (the detail also the work history), each with an audit line: ⛔ background refetching,
// as the module's rule above. The notices carry no name; their first page is read when the page or the nav mounts — ⛔ polling (AD10).

/** A list of move requests, a cursor page at a time — a district's (either end), or the Pariwar's (`district` null). */
export function useFieldWorkerMoveRequests(pariwarId: string, state: 'open' | 'closed', district: string | null, enabled = true) {
  return useInfiniteQuery({
    queryKey: fieldWorkerMoveRequestsKey(pariwarId, state, district),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      api.listFieldWorkerMoveRequests(pariwarId, { state, ...(district !== null ? { district } : {}), ...(pageParam !== undefined ? { cursor: pageParam } : {}) }),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    enabled,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** One request with the worker's work history (`-460`) — mounted only while its panel is open; `gcTime: 0` drops it on close. */
export function useFieldWorkerMoveRequest(pariwarId: string, moveRequestId: string) {
  return useQuery({
    queryKey: fieldWorkerMoveRequestKey(pariwarId, moveRequestId),
    queryFn: () => api.getFieldWorkerMoveRequest(pariwarId, moveRequestId),
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
  });
}

/** The officer's notices, a cursor page at a time (the nav's unseen count reads the FIRST page — code review CR44). */
export function useFieldWorkerNotices(pariwarId: string) {
  return useInfiniteQuery({
    queryKey: fieldWorkerNoticesKey(pariwarId),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.listFieldWorkerNotices(pariwarId, pageParam !== undefined ? { cursor: pageParam } : {}),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/**
 * The refusals that say a move-request list on screen is stale: answered or moved on meanwhile, the worker moved, or the request is no
 * longer there (a 404 — `derive.ts` words it "the list has been refreshed", so this set must be what refreshes it; code review RP-5).
 */
export function fieldWorkerMoveRequestIsStale(err: unknown): boolean {
  return (
    err instanceof ApiError &&
    (err.code === 'field_worker.move_request_not_open' ||
      err.code === 'field_worker.move_request_open' ||
      err.code === 'field_worker.move_request_same_officer' ||
      err.code === 'field_worker.move_request_not_found' ||
      err.code === 'field_worker.authorization_stale' ||
      err.code === 'field_worker.illegal_transition')
  );
}

/** What the move-request mutation takes: the act, and the key the page minted for this attempt. */
export type FieldWorkerMoveRequestActInput =
  | { act: 'open'; fieldWorkerId: string; idempotencyKey: string; body: { from_district: string; to_district: string } }
  | { act: 'accept' | 'withdraw' | 'close'; moveRequestId: string; idempotencyKey: string }
  | { act: 'refuse'; moveRequestId: string; idempotencyKey: string; reason: import('@twt/contracts').FieldWorkerMoveRefusalReason };

/**
 * Open / accept / refuse / withdraw / close (Story 13.1d AD10) — ONE mutation, `networkMode: 'always'` (13.1c CR34). On success, and on a
 * 409 that says the screen is stale, the request lists, the notices and the worker lists refresh in the background (an acceptance moves
 * the worker).
 */
export function useFieldWorkerMoveRequestAct(pariwarId: string) {
  const qc = useQueryClient();
  const refresh = (workerMoved: boolean): void => {
    // The LISTS only — ⛔ the root: an open detail panel would be re-read, decrypting the worker's name and writing a
    // `move_request_worker_viewed` line nobody asked for (the browser pass, 2026-11-09; 13.1c G13's rule).
    void qc.invalidateQueries({ queryKey: [...fieldWorkerMoveRequestsRoot(pariwarId), 'list'] });
    void qc.invalidateQueries({ queryKey: fieldWorkerNoticesKey(pariwarId) });
    // The WORKER lists only when a worker moved - an acceptance, or a 409 saying one did: an open, a refusal, a withdrawal and a close move
    // nobody, and on Find the list is active with the panel open, so each refetch would decrypt every loaded page and audit it (CR45).
    if (workerMoved) void qc.invalidateQueries({ queryKey: fieldWorkerListsKey(pariwarId) });
  };
  return useMutation({
    networkMode: 'always',
    mutationFn: (input: FieldWorkerMoveRequestActInput) => {
      switch (input.act) {
        case 'open':
          return api.openFieldWorkerMoveRequest(pariwarId, input.fieldWorkerId, input.body, input.idempotencyKey);
        case 'refuse':
          return api.actOnFieldWorkerMoveRequest(pariwarId, input.moveRequestId, 'refuse', input.idempotencyKey, input.reason);
        default:
          return api.actOnFieldWorkerMoveRequest(pariwarId, input.moveRequestId, input.act, input.idempotencyKey);
      }
    },
    onSuccess: (_result, input) => refresh(input.act === 'accept'),
    onError: (err, input) => {
      if (fieldWorkerMoveRequestIsStale(err)) refresh(input.act === 'accept' || (err instanceof ApiError && (err.code === 'field_worker.authorization_stale' || err.code === 'field_worker.illegal_transition')));
    },
  });
}

/** Mark the shown notices seen; the notices refresh (the nav's count with them). A failure is silent — the marks stay unseen. */
export function useMarkFieldWorkerNoticesSeen(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: (noticeIds: string[]) => api.markFieldWorkerNoticesSeen(pariwarId, noticeIds),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: fieldWorkerNoticesKey(pariwarId) });
    },
  });
}

// ── Story 13.1f — the appeal record (AD7, AD13). The lists DECRYPT names behind an audit line: ⛔ background refetching, and `gcTime: 0`
// so a closed list keeps no names ([[project_query_gctime_blinds_removal_tests]]). ──

/**
 * One worker's appeals (no name, no audit line). Code review round 2, chunk D (R2D-6): ⛔ no background refetch on window focus or
 * reconnect, as every sibling hook — the Undo confirm waits on this read, and a refetch while an officer sits on Cancel moved focus to
 * Confirm. It is refreshed by an act that changes it (`useFieldWorkerAppealAct`, and `useFieldWorkerAct` for an undo - both invalidate the
 * appeals root).
 */
export function useFieldWorkerEndingAppealsOf(pariwarId: string, fieldWorkerId: string, enabled = true) {
  return useQuery({
    queryKey: [...fieldWorkerEndingAppealsRoot(pariwarId), 'of', fieldWorkerId] as const,
    queryFn: () => api.getFieldWorkerEndingAppealsOf(pariwarId, fieldWorkerId),
    enabled,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** The appeal list (a page at a time). */
export function useFieldWorkerEndingAppeals(pariwarId: string, state: import('@twt/contracts').FieldWorkerEndingAppealState | null, district: string | null = null) {
  return useInfiniteQuery({
    queryKey: [...fieldWorkerEndingAppealsRoot(pariwarId), 'list', state, district] as const,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.listFieldWorkerEndingAppeals(pariwarId, { ...(state !== null ? { state } : {}), ...(district !== null ? { district } : {}), ...(pageParam !== undefined ? { cursor: pageParam } : {}) }),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
}

/** The ended workers this officer can record an appeal for. */
export function useAppealEligibleFieldWorkers(pariwarId: string, enabled = true, district: string | null = null) {
  return useInfiniteQuery({
    queryKey: [...fieldWorkerEndingAppealsRoot(pariwarId), 'eligible', district] as const,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.listAppealEligibleFieldWorkers(pariwarId, { ...(district !== null ? { district } : {}), ...(pageParam !== undefined ? { cursor: pageParam } : {}) }),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    enabled,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
}

/** What an appeal act takes: lodge (a worker + the ending), decide or withdraw (an appeal), and the attempt's key. */
export type FieldWorkerAppealActInput =
  | {
      act: 'lodge';
      fieldWorkerId: string;
      idempotencyKey: string;
      body: { expected_ending_version: number; received_on: string; received_via: import('@twt/contracts').FieldWorkerEndingAppealChannel };
    }
  | { act: 'decide'; appealId: string; fieldWorkerId: string; idempotencyKey: string; body: { outcome: import('@twt/contracts').FieldWorkerEndingAppealOutcome; decided_on: string } }
  | { act: 'withdraw'; appealId: string; fieldWorkerId: string; idempotencyKey: string; decidedOn: string };

/** Lodge / decide / withdraw — one mutation; an ALLOWED decision writes the 200's restored worker into the identity cache (⛔ a refetch). */
export function useFieldWorkerAppealAct(pariwarId: string) {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: async (input: FieldWorkerAppealActInput) => {
      switch (input.act) {
        case 'lodge':
          return { appeal: await api.lodgeFieldWorkerEndingAppeal(pariwarId, input.fieldWorkerId, input.body, input.idempotencyKey), worker: null };
        case 'decide':
          return api.decideFieldWorkerEndingAppeal(pariwarId, input.appealId, input.body, input.idempotencyKey);
        case 'withdraw':
          return { appeal: await api.withdrawFieldWorkerEndingAppeal(pariwarId, input.appealId, input.decidedOn, input.idempotencyKey), worker: null };
      }
    },
    onSuccess: (result, input) => {
      const worker = result.worker;
      if (worker !== null) {
        qc.setQueryData(fieldWorkerIdentityKey(pariwarId, input.fieldWorkerId), (old: import('@twt/contracts').FieldWorkerIdentityResponse | undefined) =>
          old === undefined ? old : { ...old, current_state: worker.current_state, district: worker.district, state_event_version: worker.state_event_version },
        );
        void qc.invalidateQueries({ queryKey: fieldWorkerListsKey(pariwarId) });
        void qc.invalidateQueries({ queryKey: fieldWorkerLogKey(pariwarId, input.fieldWorkerId) });
      }
      void qc.invalidateQueries({ queryKey: fieldWorkerEndingAppealsRoot(pariwarId) });
    },
    onError: (err, input) => {
      if (fieldWorkerListIsStale(err)) {
        void qc.invalidateQueries({ queryKey: fieldWorkerEndingAppealsRoot(pariwarId) });
        // Find's lodge uses the identity's ending version (R5). An explicit stale result must refresh that version too.
        if (input.act === 'lodge') void qc.invalidateQueries({ queryKey: fieldWorkerIdentityKey(pariwarId, input.fieldWorkerId) });
      }
    },
  });
}

// ── Story 14.3 — the personal data breach register (decision `2026-11-20-467`; AC12) ─────────────────────────────────────────

export const breachListKey = ['breaches', 'list'] as const;
export const breachDetailKey = (incidentId: string) => ['breaches', 'detail', incidentId] as const;
export const breachSignalsKey = ['breaches', 'signals'] as const;
export const breachMembersOnRecordKey = ['breaches', 'members-on-record'] as const;

/**
 * The newest incidents — a title, times and flags (no narrative). NOT audited, so it re-reads every minute: the list's
 * "overdue" flag is the server's derivation and would otherwise freeze at fetch time (review 2026-11-20).
 */
export function useBreachIncidents() {
  return useQuery({ queryKey: breachListKey, queryFn: () => api.listBreachIncidents(50), refetchInterval: 60_000 });
}

/**
 * One incident with its timeline and derived view. ⚠ The read is AUDITED on the server — one `viewed` line per fetch — so it is
 * fetched on purpose only (review 2026-11-20, the field-worker identity precedent): on opening the page (a deliberate read), ⛔ on
 * window focus or a network reconnect, and a write's 200 (which carries the detail) is PUT into the cache, ⛔ invalidated. The
 * page re-derives the clock on its own timer.
 */
export function useBreachIncident(incidentId: string) {
  return useQuery({
    queryKey: breachDetailKey(incidentId),
    queryFn: () => api.getBreachIncident(incidentId),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** The highest `entrySeq` in a detail (−1 when it has no entry). */
function lastSeq(detail: { readonly entries: readonly { readonly entrySeq: string }[] } | undefined): bigint {
  return (detail?.entries ?? []).reduce((max, e) => (BigInt(e.entrySeq) > max ? BigInt(e.entrySeq) : max), -1n);
}

/** "Signals to assess" — failed, unacknowledged audit-chain checks. */
export function useBreachSignals() {
  return useQuery({ queryKey: breachSignalsKey, queryFn: () => api.listBreachSignals(20) });
}

/** Members on record, trust-wide — the monthly review's input. */
export function useBreachMembersOnRecord() {
  return useQuery({ queryKey: breachMembersOnRecordKey, queryFn: api.getBreachMembersOnRecord });
}

/**
 * Open an incident, then refresh the list and the signals (a signal the incident was opened from now shows "Incident opened").
 * The `Idempotency-Key` is supplied BY THE CALLER and held across the retries of ONE attempt (`attemptKey` over a `useRef`) —
 * ⛔ never minted here: an incident can never be removed, so a retry must carry the same key.
 */
export function useOpenBreachIncident() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: api.BreachIncidentOpenBody; idempotencyKey: string }) => api.openBreachIncident(body, idempotencyKey),
    onSuccess: () => {
      // (The page then navigates to the incident, and opening it is the one deliberate — audited — read.)
      void qc.invalidateQueries({ queryKey: breachListKey });
      void qc.invalidateQueries({ queryKey: breachSignalsKey });
    },
    onError: (error: unknown) => {
      // Saved, but the confirmation was lost: the list shows the incident.
      if (error instanceof ApiError && error.code === 'idempotency.record_failed') void qc.invalidateQueries({ queryKey: breachListKey });
    },
  });
}

/**
 * Append one entry, then refresh the incident and the list. A 409 `breach.incident_closed` (someone closed it meanwhile) ALSO
 * refreshes the incident, so the page shows the closed state and hides its forms. The key is the caller's, as above.
 */
export function useAppendBreachEntry(incidentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: api.BreachEntryAppendBody; idempotencyKey: string }) => api.appendBreachEntry(incidentId, body, idempotencyKey),
    onSuccess: (detail) => {
      // The 200 is the detail as of this write: put it in the cache (⛔ a refetch — one more audited `viewed` line). A REPLAY of an
      // older write answers as that write did, so it may be OLDER than what the page already shows: then re-read instead of
      // stepping the page back (patch review 2026-11-21).
      if (lastSeq(detail) >= lastSeq(qc.getQueryData(breachDetailKey(incidentId)))) qc.setQueryData(breachDetailKey(incidentId), detail);
      else void qc.invalidateQueries({ queryKey: breachDetailKey(incidentId) });
      void qc.invalidateQueries({ queryKey: breachListKey });
    },
    onError: (error: unknown) => {
      // Closed meanwhile ⇒ show the closed state. Saved-but-unconfirmed (503), any other server failure, or no answer at all
      // (the connection dropped — the write may have committed) ⇒ re-read, so the timeline shows what WAS saved.
      const unsure = !(error instanceof ApiError) || error.status >= 500;
      if (unsure || (error instanceof ApiError && error.code === 'breach.incident_closed')) {
        void qc.invalidateQueries({ queryKey: breachDetailKey(incidentId) });
      }
    },
  });
}

// ── Story 13.6 — the patterns to check. Each read decrypts names and notes behind an audit line a page: `gcTime: 0`, ⛔ refetch on focus
// or reconnect (an audited read only on an officer's act — 13.1a CR2). The count is NOT audited but follows the same rule. ──

/** The queue — `district` null is the whole Pariwar (a District Admin is refused 403 there: the page says to choose a district). */
export function useFieldWorkerSignals(pariwarId: string, district: string | null, status: import('./client.js').FieldWorkerSignalStatusFilter) {
  return useInfiniteQuery({
    queryKey: [...fieldWorkerSignalsRoot(pariwarId), 'list', district, status] as const,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      api.listFieldWorkerSignals(pariwarId, { ...(district !== null ? { district } : {}), status, ...(pageParam !== undefined ? { cursor: pageParam } : {}) }),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
}

/** The whole-Pariwar OPEN count for the nav (QE10 A) — a 403 (a District Admin) leaves the plain link. */
export function useFieldWorkerSignalsCount(pariwarId: string) {
  return useQuery({
    queryKey: [...fieldWorkerSignalsRoot(pariwarId), 'count'] as const,
    queryFn: () => api.countFieldWorkerSignals(pariwarId),
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
}

/** One worker's patterns (the panel on the worker's page). */
export function useFieldWorkerSignalsOf(pariwarId: string, fieldWorkerId: string, enabled = true) {
  return useInfiniteQuery({
    queryKey: [...fieldWorkerSignalsRoot(pariwarId), 'of', fieldWorkerId] as const,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.listFieldWorkerSignalsOf(pariwarId, fieldWorkerId, pageParam !== undefined ? { cursor: pageParam } : {}),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    enabled,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
}

// ── Story 13.6a — the people a worker cannot reach. A page read decrypts names behind an audit line: `gcTime: 0`, ⛔ refetch on focus or reconnect. ──

/** The list — `district` null is the whole Pariwar (a District Admin is refused 403 there: the page says to choose a district). */
export function useFieldWorkerReachChecks(pariwarId: string, district: string | null, status: import('@twt/contracts').FieldWorkerReachCheckListStatus) {
  return useInfiniteQuery({
    queryKey: [...fieldWorkerReachChecksRoot(pariwarId), 'list', district, status] as const,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      api.listFieldWorkerReachChecks(pariwarId, { ...(district !== null ? { district } : {}), status, ...(pageParam !== undefined ? { cursor: pageParam } : {}) }),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
}

/** The whole-Pariwar OPEN count for the nav; `enabled` only for a reader the server has already answered at that level (⛔ a refusal a page). */
export function useFieldWorkerReachChecksCount(pariwarId: string, enabled: boolean) {
  return useQuery({
    queryKey: [...fieldWorkerReachChecksRoot(pariwarId), 'count'] as const,
    queryFn: () => api.countFieldWorkerReachChecks(pariwarId),
    enabled,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
}
