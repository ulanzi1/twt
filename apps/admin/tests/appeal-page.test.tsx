// Story 6.16a (AC1, AC4–AC12; Task 10) — the appeal page, every form through the RENDERED page with only the client mocked. (6.16's component tests stayed green for five
// months while no address opened the page.) The first block goes through the app's REAL router. F5 (a), (b) and (c) — the three faults of the old forms — each have a leg.

import {
  APPEAL_STAGE2_FINALIZE_STEP_UP_CONTEXT,
  APPEAL_STAGE3_DECIDE_STEP_UP_CONTEXT,
  AdminAppealCaseResponse,
  AppealStage1ReviewRequest,
  AppealStage2CancelRequest,
  AppealStage2FinalizeRequest,
  AppealStage2OpenRequest,
  AppealStage2VoteRequest,
  AppealStage3DecideRequest,
  type AppealCaseListItem,
} from '@twt/contracts';
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { RouterProvider, createMemoryHistory } from '@tanstack/react-router';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { type ReactElement, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const PARIWAR = '44444444-4444-4444-8444-444444444444';
const CLAIM = 'c1000000-0000-4000-8000-000000000001';
const CLAIM_2 = 'c2000000-0000-4000-8000-000000000002';
const SESSION = 'e1000000-0000-4000-8000-000000000001';
const [ANIL, MEERA, ZOYA] = ['a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000002', 'a3000000-0000-4000-8000-000000000003'] as const;
const AT = '2026-12-20T05:30:00.000Z';

const client = {
  getSession: vi.fn(),
  getTrusteeLite: vi.fn(),
  getAppealCases: vi.fn(),
  getAppealCase: vi.fn(),
  getAppealEligiblePanel: vi.fn(),
  getAppealReviewers: vi.fn(),
  getAppealDecisionsByReviewer: vi.fn(),
  reviewAppealStage1: vi.fn(),
  openAppealPanel: vi.fn(),
  castAppealVote: vi.fn(),
  finalizeAppealPanel: vi.fn(),
  cancelAppealPanel: vi.fn(),
  decideAppealStage3: vi.fn(),
  requestStepUp: vi.fn(),
  verifyStepUp: vi.fn(),
};
vi.mock('../src/api/client.js', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getActiveDisasterWindows: async () => ({ items: [], limit: 500, truncated: false }),
  ...Object.fromEntries(Object.keys(client).map((k) => [k, (...a: unknown[]) => client[k as keyof typeof client](...a)])),
}));

const { ApiError } = await import('../src/api/client.js');
const { AppealPage, appealEn: t } = await import('../src/modules/claim-appeal/index.js');
const { appealCaseKey, isNotAnAuditedOnDemandRead } = await import('../src/api/hooks.js');
const { router } = await import('../src/router.js');
const { validateClaimAppealsSearch } = await import('../src/routes/ClaimAppealsRoute.js');

type Case = ReturnType<typeof AdminAppealCaseResponse.parse>;
const NOBODY: Case['viewer'] = {
  display: 'Zoya Khan', for_you: false, took_part: false, barred_from_review: false, on_panel: false, has_voted: false, own_vote: null, own_vote_id: null,
  may_review: false, may_open_panel: false, may_vote: false, may_close_vote: false, may_cancel_panel: false, may_decide_final: false, may_see_paper_form: false,
};
const REFUSAL: NonNullable<Case['facts']>['refusal'] = {
  kind: 'one_person', office: 'district_admin', by_display: 'Dilip Rao', at: AT, reason_code: 'concealment_flag_uphold', note: 'The papers did not agree.', note_withheld: null,
};
/** A case the STRICT contract accepts: a fixture that drifts from the wire fails here, ⛔ in production. */
function caseOf(over: Partial<Omit<Case, 'viewer'>> & { viewer?: Partial<Case['viewer']> } = {}): Case {
  const { viewer, ...rest } = over;
  return AdminAppealCaseResponse.parse({
    claim_case_id: CLAIM, claim_state: 'appeal_stage_1', trustee_decides: false, trustee_decided: false, next_step: 'review', appeal_flow_live: true, district_on_record: true,
    viewer: { ...NOBODY, ...viewer },
    facts: { deceased_name: { state: 'readable', value: 'Ram Kumar' }, refusal: REFUSAL, decisions: [] },
    journey: { status: 'open', current_stage: '1', initiated_on_behalf: false },
    session: null, votes: [], tally: null, sla: { stage: '1', sla_days: 14, elapsed_days: 2, breached: false, stage_entered_at: AT }, suspicion_appeal_limit: null, trustee_answer: null, inspector_visit: null,
    ...rest,
  });
}
const vote = (who: string, v: 'reverse' | 'deny', over: Partial<Case['votes'][number]> = {}): Case['votes'][number] => ({
  vote_id: `b${who.slice(1)}`, voter_actor_id: who, voter_display: who, vote: v, cast_at: AT, rationale: null, rationale_withheld: null, ...over,
});
const session = (over: Partial<NonNullable<Case['session']>> = {}): NonNullable<Case['session']> => ({
  session_id: SESSION, panel: [{ actor_id: ANIL, actor_display: 'Anil Jha' }, { actor_id: MEERA, actor_display: 'Meera Sinha' }, { actor_id: ZOYA, actor_display: 'Zoya Khan' }],
  quorum_required: 2, opened_display: 'Anil Jha', opened_at: AT, outcome: null, finalized_display: null, finalized_at: null, ...over,
});
const tally = (cast: number, outcome: 'reversed' | 'advance'): NonNullable<Case['tally']> => ({
  reverse_count: outcome === 'reversed' ? cast : 0, deny_count: outcome === 'reversed' ? 0 : cast, cast_votes: cast, panel_size: 3, quorum_required: 2, provisional_outcome: outcome, quorum_met: cast >= 2,
});
const atPanel = (over: Parameters<typeof caseOf>[0] = {}) => caseOf({ claim_state: 'appeal_stage_2', next_step: 'vote', session: session(), tally: tally(1, 'advance'), votes: [vote(ANIL, 'deny')], ...over });
const closable = (outcome: 'reversed' | 'advance' = 'advance', viewer: Partial<Case['viewer']> = {}) =>
  atPanel({
    next_step: 'close_vote', tally: tally(2, outcome), votes: [vote(ANIL, outcome === 'reversed' ? 'reverse' : 'deny'), vote(MEERA, outcome === 'reversed' ? 'reverse' : 'deny')],
    viewer: { on_panel: true, may_vote: true, may_close_vote: true, may_cancel_panel: true, for_you: true, ...viewer },
  });
const atFinal = (viewer: Partial<Case['viewer']> = {}) => caseOf({ claim_state: 'appeal_stage_3', next_step: 'final_decision', viewer: { may_decide_final: true, for_you: true, ...viewer } });

const row = (id: string, over: Partial<AppealCaseListItem> = {}): AppealCaseListItem => ({ claim_case_id: id, stage: '1', next_step: 'review', panel: null, stage_entered_at: AT, sla_days: 14, late: false, family_sent_at: null, ...over });
const page = (part: string, items: AppealCaseListItem[] = [], over: Record<string, unknown> = {}) => ({ part, appeal_flow_live: true, may_read_decisions: false, items, next_cursor: null, ...over });
const refusedWith = (status: number, code: string) => new ApiError(status, code, 'server words');

let qc: QueryClient;
beforeEach(() => {
  for (const f of Object.values(client)) f.mockReset();
  client.getSession.mockResolvedValue({ userId: ZOYA, nationalGrants: [] });
  client.getAppealCases.mockImplementation(async (_p: string, part: string) => page(part, part === 'for_you' ? [row(CLAIM)] : [row(CLAIM_2, { next_step: 'open_panel', stage: '2' })]));
  client.getAppealCase.mockResolvedValue(caseOf());
  client.getAppealReviewers.mockResolvedValue({ reviewers: [] });
  client.requestStepUp.mockResolvedValue({});
  client.verifyStepUp.mockResolvedValue({});
  qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
});
afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
});
/** A second page in one test: ⛔ the first one's cache. */
function restart(): void {
  cleanup();
  qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
}

function Page({ claim }: { claim: string | null }): ReactElement {
  const [open, setOpen] = useState(claim);
  return <AppealPage pariwarId={PARIWAR} claimCaseId={open} onOpenClaim={setOpen} />;
}
const show = (claim: string | null = null) =>
  render(
    <QueryClientProvider client={qc}>
      <Page claim={claim} />
    </QueryClientProvider>,
  );
/** Open one appeal and wait for it. */
async function openWith(c: Case): Promise<void> {
  client.getAppealCase.mockResolvedValue(c);
  show(CLAIM);
  await waitFor(() => expect(screen.queryByText(t.case.loading)).toBeNull());
}
const click = (id: string) => fireEvent.click(screen.getByTestId(id));
const type = (id: string, value: string) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const submit = (id: string) => fireEvent.submit(screen.getByTestId(`appeal-form-${id}`));
const problem = (id: string) => screen.getByTestId(`appeal-form-${id}-problem`).textContent;
const notice = () => screen.getByTestId('claim-appeals-notice').textContent;
const actError = () => screen.getByTestId('appeal-act-error').textContent;
const forms = () => ['review', 'panel', 'vote', 'close', 'cancel', 'final'].filter((f) => screen.queryByTestId(`appeal-form-${f}`) !== null);
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 20)); });
async function passStepUp(): Promise<void> {
  fireEvent.click(within(await screen.findByTestId('appeal-step-up')).getByRole('button', { name: /send/i }));
  fireEvent.change(await screen.findByTestId('appeal-step-up-code'), { target: { value: '123456' } });
  click('appeal-step-up-verify');
}

// ── AC1 — the address, through the REAL router ─────────────────────────────────────────────────────────────────────────────────────
describe('AC1 — the address and the link', () => {
  async function at(url: string): Promise<void> {
    router.update({ ...router.options, history: createMemoryHistory({ initialEntries: [url] }) });
    render(
      <QueryClientProvider client={qc}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );
    await act(async () => router.load());
  }

  it('⭐ `/p/<id>/claim-appeals` draws the page, the menu links to it, and the address follows the open appeal', async () => {
    await at(`/p/${PARIWAR}/claim-appeals`);
    expect(await screen.findByRole('heading', { level: 1, name: 'Claim appeals' })).toBeInTheDocument();
    expect(screen.getByTestId('nav-claim-appeals')).toHaveAttribute('href', `/p/${PARIWAR}/claim-appeals`);
    expect(screen.getByTestId('nav-claim-appeals')).toHaveTextContent('Claim appeals');
    expect(client.getAppealCase).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByTestId(`appeals-for_you-open-${CLAIM}`));
    expect(await screen.findByTestId('appeal-member')).toHaveTextContent('Ram Kumar');
    expect(router.state.location.search).toEqual({ claim: CLAIM });
    click('appeal-case-close');
    await waitFor(() => expect(screen.queryByTestId('appeal-case')).toBeNull());
    expect(router.state.location.search).toEqual({});
  });

  it('`?claim=` opens one appeal; anything that is not a claim number is dropped', async () => {
    await at(`/p/${PARIWAR}/claim-appeals?claim=${CLAIM}`);
    expect(await screen.findByTestId('appeal-member')).toBeInTheDocument();
    expect(client.getAppealCase).toHaveBeenCalledWith(PARIWAR, CLAIM);
    for (const bad of ['x', '', 42, `${CLAIM}'`, undefined]) expect(validateClaimAppealsSearch({ claim: bad })).toEqual({});
    expect(validateClaimAppealsSearch({ claim: CLAIM.toUpperCase(), other: 1 })).toEqual({ claim: CLAIM });
  });

  it('⭐ AC15 — the Trustee worklist’s own button opens this page ON that claim (pressed, through the real router: ⛔ only the address compared)', async () => {
    client.getTrusteeLite.mockResolvedValue({
      evaluated_at: AT,
      appeal: [{ category: 'appeal', source_key: 'appeal:1', resource_id: CLAIM, claim_case_id: CLAIM, label: 'stage_1', age_ms: 1, raised_at: AT, deadline_at: AT, severity: 'on_track', cross_link_kind: 'claim_appeal' }],
    });
    await at(`/p/${PARIWAR}/trustee`);
    fireEvent.click(await screen.findByTestId('trustee-link-appeal:1'));
    expect(await screen.findByTestId('appeal-member')).toHaveTextContent('Ram Kumar');
    expect(client.getAppealCase).toHaveBeenCalledWith(PARIWAR, CLAIM);
    expect(router.state.location.pathname).toBe(`/p/${PARIWAR}/claim-appeals`);
    expect(router.state.location.search).toEqual({ claim: CLAIM });
  });

  it('a signed-out person goes to sign-in, and no appeal is asked for', async () => {
    client.getSession.mockRejectedValue(refusedWith(401, 'auth.session_required'));
    await at(`/p/${PARIWAR}/claim-appeals`);
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(client.getAppealCases).not.toHaveBeenCalled();
  });
});

// ── AC1, AC4, AC12 — the lists ─────────────────────────────────────────────────────────────────────────────────────────────────────
describe('the lists', () => {
  it('a 403 says who can open the page, ⛔ an outage; an account with no display name is told so', async () => {
    client.getAppealCases.mockRejectedValue(refusedWith(403, 'authz.forbidden'));
    show();
    expect((await screen.findByTestId('claim-appeals-no-access')).textContent).toBe('You cannot open claim appeals here. District Admins see the appeals of their own district. Pariwar Admins see all of them.');
    restart();
    client.getAppealCases.mockRejectedValue(refusedWith(409, 'admin.display_name_missing'));
    show();
    expect((await screen.findByTestId('claim-appeals-no-access')).textContent).toBe('Your account has no display name. Please ask the Super Admin to add one.');
  });

  it('each row says its step and since when, in the approved words; a late one says so; empty lists say so', async () => {
    client.getAppealCases.mockImplementation(async (_p: string, part: string) =>
      page(part, part === 'for_you' ? [] : [
        row(CLAIM), row(CLAIM_2, { stage: '2', next_step: 'vote', panel: { size: 3, cast: 1 }, late: true, sla_days: 1 }),
        row(SESSION, { stage: '2', next_step: 'close_vote', panel: { size: 3, cast: 2 } }), row(ANIL, { stage: '2', next_step: 'open_panel' }), row(ZOYA, { stage: '3', next_step: 'final_decision' }),
      ]));
    show();
    expect((await screen.findByTestId('appeals-for_you-empty')).textContent).toBe('No appeal is waiting for you.');
    const words = (id: string) => screen.getByTestId(`appeals-others-row-${id}`).textContent;
    expect(words(CLAIM)).toContain('A District Admin has to review it.');
    expect(words(CLAIM)).toContain('In this step since 20 Dec 2026.');
    expect(words(CLAIM_2)).toContain('The panel is voting: 1 of 3 has voted.');
    expect(words(CLAIM_2)).toContain('Late: this step started on 20 Dec 2026, and we aim for 1 day.');
    expect(words(SESSION)).toContain('The panel vote can be closed: 2 of 3 have voted.');
    expect(words(ANIL)).toContain('A panel has to be chosen.');
    expect(words(ZOYA)).toContain('The final decision has to be made.');
    expect(client.getAppealCase).not.toHaveBeenCalled();
    // ⛔ The names of deciders are asked for without the server saying this person may read them: that writes a denial line (AC13).
    expect(client.getAppealReviewers).not.toHaveBeenCalled();
  });

  it('a claim that comes back on the next page is listed once, as the later page has it', async () => {
    client.getAppealCases.mockImplementation(async (_p: string, part: string, cursor: string | null) =>
      part === 'others'
        ? page(part)
        : cursor === null
          ? page(part, [row(CLAIM), row(CLAIM_2)], { next_cursor: 'next' })
          : page(part, [row(CLAIM, { stage: '2', next_step: 'open_panel' })]));
    show();
    fireEvent.click(await screen.findByTestId('appeals-for_you-more'));
    await waitFor(() => expect(screen.queryByTestId('appeals-for_you-more')).toBeNull());
    const listed = screen.getAllByTestId(/^appeals-for_you-row-/);
    expect(listed.map((el) => el.getAttribute('data-testid'))).toEqual([`appeals-for_you-row-${CLAIM_2}`, `appeals-for_you-row-${CLAIM}`]);
    // The later row's step, ⛔ the one the claim was at when the first page was read.
    expect(listed[1]!.textContent).toContain('A panel has to be chosen.');
  });

  it('"Show more" asks for the next page; a page that is not the last says so', async () => {
    client.getAppealCases.mockImplementation(async (_p: string, part: string, cursor: string | null) =>
      part === 'others' ? page(part) : cursor === null ? page(part, [row(CLAIM)], { next_cursor: 'next' }) : page(part, [row(CLAIM_2)]));
    show();
    fireEvent.click(await screen.findByTestId('appeals-for_you-more'));
    expect(await screen.findByTestId(`appeals-for_you-open-${CLAIM_2}`)).toBeInTheDocument();
    expect(client.getAppealCases).toHaveBeenLastCalledWith(PARIWAR, 'for_you', 'next');
    expect(screen.queryByTestId('appeals-for_you-more')).toBeNull();
  });

  it('AC12 — switched off: the list and the case say so, and there is no form', async () => {
    client.getAppealCases.mockImplementation(async (_p: string, part: string) => page(part, [], { appeal_flow_live: false }));
    await openWith(caseOf({ appeal_flow_live: false, viewer: { for_you: true } }));
    const words = 'Appeals cannot be decided in this Pariwar yet, because the legal review is not finished. Families can still ask.';
    expect((await screen.findByTestId('claim-appeals-not-live')).textContent).toBe(words);
    expect(screen.getByTestId('appeal-case-not-live').textContent).toBe(words);
    expect(forms()).toEqual([]);
  });

  it('an appeal opens by its claim number; something else is refused in words', async () => {
    show();
    const number = await screen.findByTestId('claim-appeals-number');
    fireEvent.change(number, { target: { value: 'abc' } });
    fireEvent.submit(number.closest('form')!);
    expect(screen.getByTestId('claim-appeals-number-problem').textContent).toBe(t.byNumber.invalid);
    expect(client.getAppealCase).not.toHaveBeenCalled();
    fireEvent.change(number, { target: { value: ` ${CLAIM_2.toUpperCase()} ` } });
    fireEvent.submit(number.closest('form')!);
    await waitFor(() => expect(client.getAppealCase).toHaveBeenCalledWith(PARIWAR, CLAIM_2));
  });

  it('DL7 — decisions by one person: chosen by name, only for somebody the server says may read them', async () => {
    client.getAppealCases.mockImplementation(async (_p: string, part: string) => page(part, [], { may_read_decisions: true }));
    client.getAppealReviewers.mockResolvedValue({ reviewers: [{ actor_id: ANIL, display: 'Anil Jha' }] });
    client.getAppealDecisionsByReviewer.mockResolvedValue({
      reviewer_actor_id: ANIL, since_days: 180,
      decisions: [{ appeal_decision_id: SESSION, claim_case_id: CLAIM, stage: '2', decision: 'advance', disposition_category: null, decided_at: AT, superseded_at: null, sla_breached: true, elapsed_days: 40 }],
    });
    show();
    fireEvent.change(await screen.findByTestId('audit-reviewer'), { target: { value: ANIL } });
    expect(within(screen.getByTestId('audit-reviewer')).getByRole('option', { name: 'Anil Jha' })).toBeInTheDocument();
    type('audit-stage', '2');
    click('audit-lookup');
    const found = await screen.findByTestId('audit-results');
    expect(client.getAppealDecisionsByReviewer).toHaveBeenCalledWith(PARIWAR, ANIL, { stage: '2' });
    expect(found.textContent).toContain('Panel vote: Did not reverse: passed it to the final decision');
    expect(screen.getByTestId('audit-sla-breach')).toHaveTextContent('Late');
  });
});

// ── AC5, AC6, AC7 — the case ───────────────────────────────────────────────────────────────────────────────────────────────────────
describe('the case', () => {
  it('AC5 — each kind of refusal, in words: ⛔ a raw code', async () => {
    const reason = async (code: string | null, office: 'district_admin' | 'final_vote' = 'final_vote') => {
      await openWith(caseOf({ facts: { deceased_name: { state: 'readable', value: 'Ram Kumar' }, refusal: { ...(REFUSAL as Extract<typeof REFUSAL, { kind: 'one_person' }>), office, reason_code: code }, decisions: [] } }));
      const words = screen.getByTestId('appeal-refusal-reason').textContent;
      restart();
      return words;
    };
    expect(await reason('concealment_flag_uphold', 'district_admin')).toBe('Concealment flag reviewed — upheld');
    expect(await reason('concealment_upheld')).toBe('Concealment flag reviewed — upheld');
    expect(await reason('standing_not_met')).toBe('Standing not met');
    expect(await reason('documents_insufficient')).toBe('Documents insufficient');
    for (const none of [null, 'a_code_with_no_words', 'toString']) expect(await reason(none)).toBe('Another reason');

    await openWith(caseOf({
      facts: {
        deceased_name: { state: 'anonymized' },
        refusal: { kind: 'r9_panel', at: AT, approve_count: 1, deny_count: 2, denials: [{ by_display: 'Anil Jha', note: 'Not a special case.', note_withheld: null }, { by_display: 'Meera Sinha', note: null, note_withheld: 'own_visit' }] },
        decisions: [{ stage: '1', decision: 'advance', disposition_category: null, by_display: 'Dilip Rao', at: AT, note: 'Left to the panel.', note_withheld: null }],
      },
    }));
    expect(screen.getByTestId('appeal-member').textContent).toBe('(erased)');
    expect(screen.getByTestId('appeal-refusal').textContent).toContain('Refused by a special-case panel on 20 Dec 2026, 11:00 am: 1 voted to approve the claim, 2 voted to refuse it');
    expect(screen.getAllByTestId('appeal-refusal-denial')[0]!.textContent).toContain('Not a special case.');
    expect(screen.getByTestId('appeal-decision-1').textContent).toContain('Left to the panel.');
    expect(screen.getByText('Opening an appeal is recorded.')).toBeInTheDocument();
  });

  it('S18 names who refused and when; no appeal, a trustee’s appeal, and one a trustee decided each say only that', async () => {
    await openWith(caseOf());
    expect(screen.getByTestId('appeal-refusal').textContent).toContain('Refused by Dilip Rao on 20 Dec 2026, 11:00 am');
    expect(screen.getByTestId('appeal-refusal-note').textContent).toBe('The papers did not agree.');
    restart();
    await openWith(caseOf({ claim_state: 'denied', next_step: null, journey: null, facts: null, sla: null, suspicion_appeal_limit: { appeal_until: '2026-12-30', passed: false } }));
    expect(screen.getByTestId('appeal-none').textContent).toBe('No appeal was made on this claim.');
    expect(screen.getByTestId('suspicion-appeal-limit').textContent).toBe('Can be appealed until 2026-12-30.');
    restart();
    // Story 6.24a (RF14) — the limit has passed; and ⛔ nothing for a refusal with no limit.
    await openWith(caseOf({ claim_state: 'denied', next_step: null, journey: null, facts: null, sla: null, suspicion_appeal_limit: { appeal_until: '2026-09-01', passed: true } }));
    expect(screen.getByTestId('suspicion-appeal-limit').textContent).toBe('The time to appeal ended on 2026-09-01.');
    restart();
    await openWith(caseOf({ claim_state: 'denied', next_step: null, journey: null, facts: null, sla: null }));
    expect(screen.queryByTestId('suspicion-appeal-limit')).toBeNull();
    restart();
    await openWith(caseOf({ trustee_decides: true, next_step: 'trustee', facts: null }));
    expect(screen.getByTestId('appeal-trustee-decides').textContent).toBe("This person's membership had lapsed before the death. Only a trustee can decide this appeal.");
    expect(forms()).toEqual([]);
    restart();
    await openWith(caseOf({ claim_state: 'reversed', trustee_decided: true, next_step: null, facts: null, sla: null, journey: { status: 'reversed', current_stage: '1', initiated_on_behalf: false } }));
    expect(screen.getByTestId('appeal-trustee-decided').textContent).toBe('A trustee decided this appeal.');
    for (const id of ['appeal-refusal', 'appeal-step', 'appeal-member', 'appeal-panel']) expect(screen.queryByTestId(id)).toBeNull();
    expect(screen.getByTestId('appeal-case').textContent).not.toMatch(/revers/i);
  });

  it('AC6 — a withheld note says so in every place; ⛔ a blank, ⛔ S32', async () => {
    await openWith(atPanel({
      facts: { deceased_name: null, refusal: { ...(REFUSAL as Extract<typeof REFUSAL, { kind: 'one_person' }>), note: null, note_withheld: 'own_visit' }, decisions: [{ stage: '1', decision: 'advance', disposition_category: null, by_display: 'Dilip Rao', at: AT, note: null, note_withheld: 'own_visit' }] },
      votes: [vote(ANIL, 'deny', { rationale_withheld: 'own_visit' })],
    }));
    const words = screen.getByTestId('appeal-refusal-note').textContent!;
    expect(words).not.toBe('');
    expect(words).not.toBe(t.case.noNote);
    expect(screen.getByTestId('appeal-decision-1').textContent).toContain(words);
    expect(screen.getByTestId(`appeal-panel-member-${ANIL}`).textContent).toContain(words);
    expect(screen.queryByTestId('appeal-notes-hidden')).toBeNull();
  });

  it('AC6, AC7 — the panel by name and who has voted; how and why only after voting or once it is closed', async () => {
    const members = () => [ANIL, MEERA, ZOYA].map((id) => screen.getByTestId(`appeal-panel-member-${id}`).textContent);
    await openWith(atPanel());
    expect(members()).toEqual(['Anil Jha: has voted', 'Meera Sinha: has not voted yet', 'Zoya Khan: has not voted yet']);
    expect(screen.getByTestId('appeal-notes-hidden').textContent).toBe("The members' reasons are hidden until the vote is closed. A panel member sees them after voting.");
    expect(forms()).toEqual([]);
    restart();
    await openWith(atPanel({ claim_state: 'appeal_stage_3', next_step: 'final_decision', session: session({ outcome: 'advance', finalized_display: 'Anil Jha', finalized_at: AT }), votes: [vote(ANIL, 'deny', { rationale: 'It was right.' })] }));
    expect(members()[0]).toBe('Anil Jha: voted to let the refusal standIt was right.');
    expect(screen.queryByTestId('appeal-notes-hidden')).toBeNull();
  });

  it('AC7 — a form only where the server allows it; S14 before anything is typed; S16 with no district', async () => {
    await openWith(caseOf({ viewer: { took_part: true, barred_from_review: true } }));
    expect(screen.getByTestId('appeal-took-part').textContent).toBe('You already decided or voted on this claim, so you cannot review this appeal. Another District Admin of this district, or a Super Admin, has to.');
    expect(forms()).toEqual([]);
    restart();
    await openWith(caseOf({ district_on_record: false }));
    expect(screen.getByTestId('appeal-no-district').textContent).toBe('No district is on record for this member, so nobody can review this appeal. Tell the Super Admin.');
    for (const [c, expected] of [
      [caseOf({ viewer: { may_review: true } }), ['review']],
      [atPanel({ viewer: { on_panel: true, may_vote: true, may_cancel_panel: true } }), ['vote', 'cancel']],
      [closable(), ['vote', 'close', 'cancel']],
      [closable('advance', { may_cancel_panel: false }), ['vote', 'close']],
      [atFinal(), ['final']],
    ] as const) {
      restart();
      await openWith(c);
      expect(forms()).toEqual(expected);
    }
  });
});

// ── AC8, AC10 — the forms send what is on screen ───────────────────────────────────────────────────────────────────────────────────
describe('the forms (AC8)', () => {
  const decided = (over: Record<string, unknown> = {}) => ({ appeal_decision_id: SESSION, claim_case_id: CLAIM, stage: '1', decision: 'advance', disposition_category: null, claim_state: 'appeal_stage_2', reversed: false, ...over });

  it('⭐ F5 (b) — nothing is selected when a form opens, and each missing answer is named', async () => {
    for (const c of [caseOf({ viewer: { may_review: true } }), closable(), atFinal()]) {
      await openWith(c);
      for (const input of screen.queryAllByRole('radio')) expect(input).not.toBeChecked();
      restart();
    }
    await openWith(caseOf({ viewer: { may_review: true } }));
    submit('review');
    expect(problem('review')).toBe('Choose what you decide.');
    click('appeal-review-reversed');
    submit('review');
    expect(problem('review')).toBe('Choose why the refusal is reversed.');
    type('appeal-review-disposition', 'procedural_correction');
    submit('review');
    expect(problem('review')).toBe('Write your reasons.');
    expect(client.reviewAppealStage1).not.toHaveBeenCalled();
  });

  it('⭐ F5 (a) — a disposition picked and then left behind is not sent: step 1, the final decision', async () => {
    client.reviewAppealStage1.mockResolvedValue(decided());
    await openWith(caseOf({ viewer: { may_review: true } }));
    click('appeal-review-reversed');
    type('appeal-review-disposition', 'procedural_correction');
    click('appeal-review-advance');
    expect(screen.queryByTestId('appeal-review-disposition')).toBeNull();
    type('appeal-review-note', ' Left to the panel. ');
    submit('review');
    await waitFor(() => expect(client.reviewAppealStage1).toHaveBeenCalled());
    const body = client.reviewAppealStage1.mock.calls[0]![2];
    expect(body).toEqual({ decision: 'advance', rationale: 'Left to the panel.' });
    expect(AppealStage1ReviewRequest.safeParse(body).success).toBe(true);
    await waitFor(() => expect(notice()).toBe('Passed on: the appeal goes to the panel.'));
    restart();

    client.decideAppealStage3.mockResolvedValue(decided({ stage: '3', decision: 'upheld', claim_state: 'denied' }));
    await openWith(atFinal());
    click('appeal-final-reversed');
    type('appeal-final-disposition', 'new_evidence_presented');
    click('appeal-final-upheld');
    type('appeal-final-note', 'It was right.');
    submit('final');
    await waitFor(() => expect(client.decideAppealStage3).toHaveBeenCalled());
    const last = client.decideAppealStage3.mock.calls[0]![2];
    expect(last).toEqual({ decision: 'upheld', rationale: 'It was right.' });
    expect(AppealStage3DecideRequest.safeParse(last).success).toBe(true);
    await waitFor(() => expect(notice()).toBe('The refusal stands. This was the last step.'));
  });

  it('⭐ F5 (a) — …and closing a vote whose tally changed after one was picked', async () => {
    client.finalizeAppealPanel.mockRejectedValueOnce(refusedWith(409, 'appeal.stream_conflict')).mockResolvedValue({
      session_id: SESSION, claim_case_id: CLAIM, outcome: 'advance', reverse_count: 1, deny_count: 1, disposition_category: null, finalized_display: 'x', finalized_at: AT, claim_state: 'appeal_stage_3', idempotent_replay: false,
    });
    await openWith(closable('reversed'));
    type('appeal-close-disposition', 'procedural_correction');
    type('appeal-close-note', 'More than half.');
    client.getAppealCase.mockResolvedValue(closable('advance'));
    submit('close');
    await waitFor(() => expect(actError()).toBe(t.errors['appeal.stream_conflict']));
    await waitFor(() => expect(screen.queryByTestId('appeal-close-disposition')).toBeNull());
    await waitFor(() => expect(screen.getByTestId('appeal-form-close-submit')).toBeEnabled());
    // Nothing the form is keyed by moved, so what was typed is still there — and the disposition is ⛔ sent with it.
    expect(screen.getByTestId('appeal-close-note')).toHaveValue('More than half.');
    submit('close');
    await waitFor(() => expect(client.finalizeAppealPanel).toHaveBeenCalledTimes(2));
    expect(client.finalizeAppealPanel.mock.calls[0]![2]).toEqual({ rationale: 'More than half.', disposition_category: 'procedural_correction' });
    expect(client.finalizeAppealPanel.mock.calls[1]![2]).toEqual({ rationale: 'More than half.' });
    await waitFor(() => expect(notice()).toBe('The panel did not reverse it: the appeal goes to the final decision.'));
  });

  it('⭐ F5 (c) — the vote’s reasons, the closing note and the cancel reason never stand in for each other', async () => {
    client.castAppealVote.mockResolvedValue({});
    client.cancelAppealPanel.mockResolvedValue({});
    await openWith(closable());
    type('appeal-vote-note', 'My private reasons.');
    expect(screen.getByTestId('appeal-close-note')).toHaveValue('');
    submit('close');
    expect(problem('close')).toBe('Write your reasons.');
    submit('cancel');
    expect(problem('cancel')).toBe('Choose why it is cancelled.');
    expect(client.finalizeAppealPanel).not.toHaveBeenCalled();
    click('appeal-vote-reverse');
    submit('vote');
    await waitFor(() => expect(client.castAppealVote).toHaveBeenCalledWith(PARIWAR, CLAIM, { vote: 'reverse', rationale: 'My private reasons.' }));
    expect(AppealStage2VoteRequest.safeParse(client.castAppealVote.mock.calls[0]![2]).success).toBe(true);
    await waitFor(() => expect(notice()).toBe('Your vote is saved.'));
    await waitFor(() => expect(screen.getByTestId('appeal-form-cancel-submit')).toBeEnabled());
    click('appeal-cancel-member_cannot_act');
    submit('cancel');
    await waitFor(() => expect(client.cancelAppealPanel).toHaveBeenCalledWith(PARIWAR, CLAIM, { reason_code: 'member_cannot_act' }));
    expect(AppealStage2CancelRequest.safeParse(client.cancelAppealPanel.mock.calls[0]![2]).success).toBe(true);
    await waitFor(() => expect(notice()).toBe('The panel is cancelled. A new one has to be chosen.'));
  });

  it('S26, S27, S31 — closing says who has not voted and what that means; a member who voted may change it, and a saved vote starts an empty form', async () => {
    client.castAppealVote.mockResolvedValue({});
    const own = { has_voted: true, own_vote: 'deny' as const, own_vote_id: vote(ANIL, 'deny').vote_id };
    await openWith(closable('advance', own));
    expect(screen.getByTestId('appeal-form-close').textContent).toContain('The refusal is reversed only if more than half of the whole panel votes to reverse. Otherwise the appeal goes to the final decision.');
    expect(screen.getByTestId('appeal-not-voted').textContent).toBe('Not voted yet: Zoya Khan. If you close now, each of them counts as not reversing.');
    expect(screen.getByTestId('appeal-own-vote').textContent).toBe('You voted: Let the refusal stand. You can change your vote until the vote is closed. Your new vote and reasons take the place of the old ones.');
    click('appeal-vote-deny');
    type('appeal-vote-note', 'Said better.');
    // The SAME choice again: only the saved vote's id moves.
    client.getAppealCase.mockResolvedValue(closable('advance', { ...own, own_vote_id: CLAIM_2 }));
    submit('vote');
    await waitFor(() => expect(notice()).toBe('Your vote is saved.'));
    await waitFor(() => expect(screen.getByTestId('appeal-vote-note')).toHaveValue(''));
    expect(screen.getByTestId('appeal-vote-deny')).not.toBeChecked();
  });

  it('⭐ a step moving on starts an EMPTY form: the closing note is not in the final decision the same person is offered next', async () => {
    client.finalizeAppealPanel.mockResolvedValue({ outcome: 'advance', claim_state: 'appeal_stage_3' });
    await openWith(closable());
    type('appeal-close-note', 'Not more than half.');
    client.getAppealCase.mockResolvedValue(atFinal({ took_part: true }));
    submit('close');
    expect(await screen.findByTestId('appeal-form-final')).toBeInTheDocument();
    expect(screen.getByTestId('appeal-final-note')).toHaveValue('');
    for (const input of screen.getAllByRole('radio')) expect(input).not.toBeChecked();
    // S15 beside the person who is about to decide, and the paragraph about help outside the Trust, word for word.
    expect(screen.getByTestId('appeal-final-took-part').textContent).toBe('Zoya Khan: already decided or voted on this claim');
    expect(screen.getByTestId('appeal-external-remedy').textContent).toBe(
      'Note: exhausting this internal appeal does NOT waive the claimant’s right to external legal or consumer-forum recourse (district/state consumer commission, civil court).',
    );
  });

  it('⭐ …and so does a step, or a panel, that moved while a vote was being written', async () => {
    client.castAppealVote.mockRejectedValue(refusedWith(409, 'appeal.stream_conflict'));
    const member = { on_panel: true, may_vote: true, for_you: true };
    for (const moved of [closable(), atPanel({ session: session({ session_id: CLAIM_2 }), viewer: member })]) {
      await openWith(atPanel({ viewer: member }));
      click('appeal-vote-deny');
      type('appeal-vote-note', 'Written for what was on screen.');
      client.getAppealCase.mockResolvedValue(moved);
      submit('vote');
      await waitFor(() => expect(client.getAppealCase).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(screen.getByTestId('appeal-vote-note')).toHaveValue(''));
      expect(actError()).toBe(t.errors['appeal.stream_conflict']);
      client.getAppealCase.mockClear();
      restart();
    }
  });

  it('opening another appeal starts an empty form', async () => {
    client.getAppealCase.mockImplementation(async (_p: string, id: string) => caseOf({ claim_case_id: id, viewer: { may_review: true } }));
    client.reviewAppealStage1.mockRejectedValue(refusedWith(403, 'authz.forbidden'));
    show(CLAIM);
    await screen.findByTestId('appeal-form-review');
    click('appeal-review-advance');
    type('appeal-review-note', 'For the first one.');
    submit('review');
    await waitFor(() => expect(actError()).toBe(t.notAllowed));
    fireEvent.click(await screen.findByTestId(`appeals-others-open-${CLAIM_2}`));
    await waitFor(() => expect(screen.getByTestId('appeal-case').textContent).toContain(CLAIM_2));
    expect(await screen.findByTestId('appeal-review-note')).toHaveValue('');
    expect(screen.getByTestId('appeal-review-advance')).not.toBeChecked();
    // ⛔ What went wrong on the first one; and the heading of THIS one has focus.
    expect(actError()).toBe('');
    expect(screen.getByRole('heading', { level: 2, name: new RegExp(CLAIM_2) })).toHaveFocus();
  });

  it('AC10 — the panel is chosen by name: who took part is marked and can still be chosen; two are needed; fewer than two in all shows S24 and no button', async () => {
    const people = [{ actor_id: ANIL, display: 'Anil Jha', took_part: true, is_you: false }, { actor_id: ZOYA, display: 'Zoya Khan', took_part: false, is_you: true }];
    client.getAppealEligiblePanel.mockResolvedValue({ claim_case_id: CLAIM, people });
    client.openAppealPanel.mockResolvedValue({});
    const choose = caseOf({ claim_state: 'appeal_stage_2', next_step: 'open_panel', viewer: { may_open_panel: true } });
    await openWith(choose);
    const anil = await screen.findByLabelText(/Anil Jha/);
    expect(anil.closest('label')!.textContent).toBe('Anil Jha — already decided or voted on this claim');
    expect(screen.getByLabelText(/Zoya Khan/).closest('label')!.textContent).toBe('Zoya Khan (you)');
    expect(anil).toBeEnabled();
    fireEvent.click(anil);
    submit('panel');
    expect(problem('panel')).toBe('Choose at least two people.');
    click(`appeal-person-${ZOYA}`);
    submit('panel');
    await waitFor(() => expect(client.openAppealPanel).toHaveBeenCalledWith(PARIWAR, CLAIM, { panel_actor_ids: [ANIL, ZOYA] }));
    expect(AppealStage2OpenRequest.safeParse(client.openAppealPanel.mock.calls[0]![2]).success).toBe(true);
    await waitFor(() => expect(notice()).toBe('The panel is chosen. Its members can vote now.'));
    restart();
    client.getAppealEligiblePanel.mockResolvedValue({ claim_case_id: CLAIM, people: people.slice(0, 1) });
    await openWith(choose);
    expect((await screen.findByTestId('appeal-panel-too-few')).textContent).toBe('Fewer than two people in this Pariwar can sit on a panel, and it needs two. Ask the Super Admin to add another Pariwar Admin.');
    expect(forms()).toEqual([]);
  });
});

// ── AC9 — the code ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('the code (AC9)', () => {
  it.each([
    ['close', () => closable(), client.finalizeAppealPanel, APPEAL_STAGE2_FINALIZE_STEP_UP_CONTEXT, { rationale: 'Because.' }, { outcome: 'advance', claim_state: 'appeal_stage_3' }, t.form.held.close],
    ['final', () => atFinal(), client.decideAppealStage3, APPEAL_STAGE3_DECIDE_STEP_UP_CONTEXT, { decision: 'upheld', rationale: 'Because.' }, { reversed: false, claim_state: 'denied' }, t.form.held.final],
  ] as const)('%s: held, named, and after a right code exactly that act is sent', async (id, make, send, context, body, result, held) => {
    send.mockRejectedValueOnce(refusedWith(403, 'auth.step_up_required')).mockResolvedValue(result);
    await openWith(make());
    if (id === 'final') click('appeal-final-upheld');
    type(`appeal-${id}-note`, 'Because.');
    submit(id);
    expect((await screen.findByTestId('appeal-step-up-held')).textContent).toContain(held);
    // Focus is on what asks for the code, ⛔ left on a disabled button.
    expect(screen.getByTestId('appeal-step-up').parentElement).toHaveFocus();
    expect(screen.getByTestId(`appeal-form-${id}-submit`)).toBeDisabled();
    // A request for a code proves nothing: the audited case is ⛔ read again.
    expect(client.getAppealCase).toHaveBeenCalledTimes(1);
    await passStepUp();
    await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
    expect(client.requestStepUp).toHaveBeenCalledWith(context);
    expect(send.mock.calls[1]).toEqual([PARIWAR, CLAIM, body]);
    await waitFor(() => expect(client.getAppealCase).toHaveBeenCalledTimes(2));
    expect((id === 'close' ? AppealStage2FinalizeRequest : AppealStage3DecideRequest).safeParse(body).success).toBe(true);
  });

  it('⭐ editing the form drops the held act, also when the edit came while it was in flight; Cancel drops it and focus stays on the page', async () => {
    client.finalizeAppealPanel.mockRejectedValue(refusedWith(403, 'auth.step_up_required'));
    await openWith(closable());
    type('appeal-close-note', 'Because.');
    submit('close');
    await screen.findByTestId('appeal-step-up');
    type('appeal-close-note', 'Because of this.');
    expect(screen.queryByTestId('appeal-step-up')).toBeNull();
    submit('close');
    await screen.findByTestId('appeal-step-up');
    click('appeal-step-up-cancel');
    expect(screen.queryByTestId('appeal-step-up')).toBeNull();
    expect(screen.getByTestId('appeal-acts')).toHaveFocus();
    expect(client.finalizeAppealPanel).toHaveBeenCalledTimes(2);
    // In flight: the request for a code lands AFTER the edit, and holds nothing — a code would send what is no longer on screen.
    let refuse: ((e: unknown) => void) | undefined;
    client.finalizeAppealPanel.mockReturnValueOnce(new Promise((_r, reject) => { refuse = reject; }));
    submit('close');
    await waitFor(() => expect(client.finalizeAppealPanel).toHaveBeenCalledTimes(3));
    type('appeal-close-note', 'Because of that.');
    await act(async () => refuse!(refusedWith(403, 'auth.step_up_required')));
    await waitFor(() => expect(screen.getByTestId('appeal-form-close-submit')).toBeEnabled());
    expect(screen.queryByTestId('appeal-step-up')).toBeNull();
  });

  it('while one act waits for a code, no other form can be sent', async () => {
    client.finalizeAppealPanel.mockRejectedValue(refusedWith(403, 'auth.step_up_required'));
    await openWith(closable());
    type('appeal-close-note', 'Because.');
    submit('close');
    await screen.findByTestId('appeal-step-up');
    for (const other of ['vote', 'cancel']) expect(screen.getByTestId(`appeal-form-${other}-submit`)).toBeDisabled();
    expect(screen.getByTestId('appeal-close-note')).toBeEnabled();
  });
});

// ── AC11, Task 7.5 — after an act ──────────────────────────────────────────────────────────────────────────────────────────────────
describe('after an act (AC11)', () => {
  const review = async (): Promise<void> => {
    await openWith(caseOf({ viewer: { may_review: true } }));
    click('appeal-review-reversed');
    type('appeal-review-disposition', 'procedural_correction');
    type('appeal-review-note', 'The papers do agree.');
    submit('review');
  };

  it('success: said in a region that was already there, focus on the heading, and the case, both lists and the Trustee worklist are read again', async () => {
    client.reviewAppealStage1.mockResolvedValue({ reversed: true, claim_state: 'reversed' });
    const invalidated = vi.spyOn(qc, 'invalidateQueries');
    await openWith(caseOf({ viewer: { may_review: true } }));
    const region = screen.getByTestId('claim-appeals-notice');
    expect(region).toHaveAttribute('role', 'status');
    expect(region.textContent).toBe('');
    click('appeal-review-reversed');
    type('appeal-review-disposition', 'procedural_correction');
    type('appeal-review-note', 'The papers do agree.');
    submit('review');
    await waitFor(() => expect(notice()).toBe('The refusal is reversed. The claim goes back to the final vote.'));
    expect(screen.getByTestId('claim-appeals-notice')).toBe(region);
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
    await waitFor(() => expect(client.getAppealCase).toHaveBeenCalledTimes(2));
    const keys = invalidated.mock.calls.map(([f]) => JSON.stringify(f!.queryKey));
    expect(keys).toEqual(expect.arrayContaining([JSON.stringify(['appeal-case', PARIWAR, CLAIM]), JSON.stringify(['appeal-cases', PARIWAR]), JSON.stringify(['trustee-lite', PARIWAR])]));
  });

  it('a claim closed by a reversal gets its own sentence, from step 1, the panel and the final decision', async () => {
    const closed = 'The refusal is reversed, but another claim for this death is already approved for payment, so this claim is closed.';
    client.reviewAppealStage1.mockResolvedValue({ reversed: true, claim_state: 'closed' });
    await review();
    await waitFor(() => expect(notice()).toBe(closed));
    restart();
    client.finalizeAppealPanel.mockResolvedValue({ outcome: 'reversed', claim_state: 'closed' });
    await openWith(closable('reversed'));
    type('appeal-close-disposition', 'procedural_correction');
    type('appeal-close-note', 'x');
    submit('close');
    await waitFor(() => expect(notice()).toBe(closed));
    restart();
    client.decideAppealStage3.mockResolvedValue({ reversed: true, claim_state: 'closed' });
    await openWith(atFinal());
    click('appeal-final-reversed');
    type('appeal-final-disposition', 'procedural_correction');
    type('appeal-final-note', 'x');
    submit('final');
    await waitFor(() => expect(notice()).toBe(closed));
  });

  it('⭐ S30 — a lost answer (a dropped request, a 5xx) says so above the case as it now stands, and takes focus', async () => {
    for (const lost of [new TypeError('network'), refusedWith(502, 'x')]) {
      client.getAppealCase.mockClear();
      client.reviewAppealStage1.mockRejectedValue(lost);
      await review();
      await waitFor(() => expect(actError()).toBe('We could not tell whether this was saved. The appeal is shown again below as it stands now: check it before you press again.'));
      expect(screen.getByTestId('appeal-act-error')).toHaveFocus();
      await waitFor(() => expect(client.getAppealCase).toHaveBeenCalledTimes(2));
      restart();
    }
  });

  it.each([
    [409, 'appeal.stage_mismatch', true], [404, 'claim.not_found', true], [503, 'appeal.pending_legal_review', true],
    [400, 'appeal.disposition_required', false], [403, 'appeal.not_on_panel', true], [403, 'appeal.panel_cancel_unauthorized', true], [403, 'appeal.panel_member_unauthorized', false],
    [409, 'admin.display_name_missing', false], [403, 'authz.forbidden', false], [429, 'rate_limited', false], [400, 'a.code.with.no.words', false],
  ] as const)('a refusal %i %s: a plain sentence, ⛔ the code; the audited case is read again only when it is stale (%s)', async (status, code, again) => {
    client.reviewAppealStage1.mockRejectedValue(refusedWith(status, code));
    await review();
    await waitFor(() => expect(actError()).not.toBe(''));
    expect(actError()).toBe(t.errors[code] ?? (status === 403 ? t.notAllowed : status === 429 ? 'Too many requests just now. Wait a minute and try again.' : t.notAccepted));
    expect(actError()).not.toContain(code);
    await settle();
    expect(client.getAppealCase).toHaveBeenCalledTimes(again ? 2 : 1);
  });

  it('every admin-side code of `translateAppealError` has its own sentence', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync('../api/src/modules/claims/claims.appeal.handlers.ts', 'utf-8');
    const body = src.slice(src.indexOf('function translateAppealError'), src.indexOf('function appealRejectionReason'));
    const codes = [...body.matchAll(/'((?:appeal|claim)\.[a-z0-9_]+)'/g)].map((m) => m[1]!);
    // Only INITIATING an appeal answers these: the family's app and the helpline's own card.
    const initiating = ['appeal.not_denied', 'appeal.closed_no_response', 'appeal.already_exhausted', 'appeal.suspicion_refusal_time_limit_passed', 'appeal.suspicion_refusal_via_helpline'];
    expect(codes.length).toBeGreaterThan(20);
    expect(codes.filter((c) => !initiating.includes(c) && !Object.hasOwn(t.errors, c))).toEqual([]);
  });

  it('⭐ nothing else reads the audited case again: focus, reconnect, a broad invalidation by another page’s save', async () => {
    await openWith(caseOf());
    act(() => {
      window.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('focus'));
      window.dispatchEvent(new Event('offline'));
      window.dispatchEvent(new Event('online'));
    });
    await act(async () => qc.invalidateQueries({ predicate: isNotAnAuditedOnDemandRead }));
    await settle();
    expect(client.getAppealCase).toHaveBeenCalledTimes(1);
    expect(qc.getQueryCache().find({ queryKey: appealCaseKey(PARIWAR, CLAIM) })).toBeDefined();
  });

  it('Close gives focus back to the button that opened it, and no copy of the case is kept; a failed read is said, and not retried', async () => {
    // A client that WOULD retry and keep: what stops both is the case read's own options.
    qc = new QueryClient({ defaultOptions: { queries: { retry: 2, retryDelay: 0, gcTime: 60_000 }, mutations: { retry: false } } });
    show();
    fireEvent.click(await screen.findByTestId(`appeals-for_you-open-${CLAIM}`));
    expect(await screen.findByRole('heading', { level: 2, name: new RegExp(CLAIM) })).toHaveFocus();
    await screen.findByTestId('appeal-member');
    click('appeal-case-close');
    await waitFor(() => expect(screen.getByTestId(`appeals-for_you-open-${CLAIM}`)).toHaveFocus());
    await settle();
    expect(qc.getQueryCache().find({ queryKey: appealCaseKey(PARIWAR, CLAIM) })).toBeUndefined();
    client.getAppealCase.mockReset().mockRejectedValue(refusedWith(404, 'claim.not_found'));
    fireEvent.click(screen.getByTestId(`appeals-others-open-${CLAIM_2}`));
    expect((await screen.findByTestId('appeal-case-load-error')).textContent).toBe('There is no claim with this number in this Pariwar.');
    await settle();
    expect(client.getAppealCase).toHaveBeenCalledTimes(1);
  });
});

// ── Code review of 2026-12-27, chunk 3 ──────────────────────────────────────────────────────────────────────────────────────────────
describe('code review: what an act leaves on the page', () => {
  /** A promise the test answers when it chooses. */
  const held = <T,>(): { promise: Promise<T>; ok: (v: T) => void } => {
    let ok!: (v: T) => void;
    const promise = new Promise<T>((resolve) => (ok = resolve));
    return { promise, ok };
  };
  const fillReview = (): void => {
    click('appeal-review-reversed');
    type('appeal-review-disposition', 'procedural_correction');
    type('appeal-review-note', 'The papers do agree.');
    submit('review');
  };
  const mayReview = () => caseOf({ viewer: { may_review: true } });
  const reversedSentence = 'The refusal is reversed. The claim goes back to the final vote.';

  it('while an act is being sent, ⛔ Close and ⛔ another case: its outcome is said on the one that is open', async () => {
    const answer = held<unknown>();
    client.reviewAppealStage1.mockReturnValue(answer.promise);
    await openWith(mayReview());
    fillReview();
    await waitFor(() => expect(screen.getByTestId('appeal-case-close')).toBeDisabled());
    expect(screen.getByTestId(`appeals-others-open-${CLAIM_2}`)).toBeDisabled();
    expect(screen.getByTestId('claim-appeals-number-open')).toBeDisabled();
    type('claim-appeals-number', CLAIM_2);
    fireEvent.submit(screen.getByTestId('claim-appeals-number').closest('form')!);
    expect(screen.getByRole('heading', { level: 2, name: new RegExp(CLAIM) })).toBeInTheDocument();
    act(() => answer.ok({ reversed: true, claim_state: 'reversed' }));
    await waitFor(() => expect(notice()).toBe(reversedSentence));
    expect(screen.getByTestId('appeal-case-close')).toBeEnabled();
    expect(screen.getByTestId(`appeals-others-open-${CLAIM_2}`)).toBeEnabled();
  });

  it('offline, an act is ⛔ held to be sent later: it is tried, said to be unsure, and the case that cannot be read again takes no other act', async () => {
    client.reviewAppealStage1.mockRejectedValue(new TypeError('offline'));
    await openWith(mayReview());
    act(() => void window.dispatchEvent(new Event('offline')));
    fillReview();
    await waitFor(() => expect(actError()).toBe(t.unsure));
    expect(client.reviewAppealStage1).toHaveBeenCalledTimes(1);
    // The re-read is paused: what is on screen may be old, it says so, and no form can be sent.
    expect(client.getAppealCase).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('appeal-case-refresh-error').textContent).toContain('The appeal could not be reloaded, so what is shown may be old.');
    expect(screen.getByTestId('appeal-review-note')).toBeDisabled();
    act(() => void window.dispatchEvent(new Event('online')));
    await waitFor(() => expect(client.getAppealCase).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByTestId('appeal-review-note')).toBeEnabled());
    expect(screen.queryByTestId('appeal-case-refresh-error')).toBeNull();
  });

  it('the last outcome goes when the next act starts and when the case is closed, so the same sentence is said twice and never beside a refusal', async () => {
    const voting = atPanel({ viewer: { on_panel: true, may_vote: true, has_voted: true, own_vote: 'deny', own_vote_id: `b${ANIL.slice(1)}` } });
    const castIt = (): void => {
      click('appeal-vote-deny');
      type('appeal-vote-note', 'Still refuse.');
      submit('vote');
    };
    client.castAppealVote.mockResolvedValue({});
    await openWith(voting);
    castIt();
    await waitFor(() => expect(notice()).toBe('Your vote is saved.'));
    const second = held<unknown>();
    client.castAppealVote.mockReturnValue(second.promise);
    await waitFor(() => expect(screen.getByTestId('appeal-vote-note')).toBeEnabled());
    castIt();
    expect(notice()).toBe('');
    act(() => second.ok({}));
    await waitFor(() => expect(notice()).toBe('Your vote is saved.'));
    client.castAppealVote.mockRejectedValue(refusedWith(409, 'appeal.vote_conflict'));
    await waitFor(() => expect(screen.getByTestId('appeal-vote-note')).toBeEnabled());
    castIt();
    await waitFor(() => expect(actError()).not.toBe(''));
    expect(notice()).toBe('');
    client.castAppealVote.mockResolvedValue({});
    await waitFor(() => expect(screen.getByTestId('appeal-vote-note')).toBeEnabled());
    castIt();
    await waitFor(() => expect(notice()).toBe('Your vote is saved.'));
    click('appeal-case-close');
    await waitFor(() => expect(notice()).toBe(''));
  });

  it('AC1 — another district’s appeal, opened by number or link, says who can open one (S3), ⛔ "no permission"', async () => {
    client.getAppealCase.mockRejectedValue(refusedWith(403, 'authz.forbidden'));
    show(CLAIM);
    expect((await screen.findByTestId('appeal-case-load-error')).textContent).toBe(t.noAccess);
  });

  it('decisions by one person: "Try again" asks again; a newly chosen person or step shows nothing of the last one; an empty step says so', async () => {
    client.getAppealCases.mockImplementation(async (_p: string, part: string) => page(part, [], { may_read_decisions: true }));
    client.getAppealReviewers.mockResolvedValue({ reviewers: [{ actor_id: ANIL, display: 'Anil Jha' }, { actor_id: MEERA, display: 'Meera Sinha' }] });
    client.getAppealDecisionsByReviewer.mockRejectedValueOnce(refusedWith(500, 'x')).mockResolvedValue({
      reviewer_actor_id: ANIL, since_days: 180,
      decisions: [{ appeal_decision_id: SESSION, claim_case_id: CLAIM, stage: '2', decision: 'advance', disposition_category: null, decided_at: AT, superseded_at: null, sla_breached: false, elapsed_days: 1 }],
    });
    show();
    fireEvent.change(await screen.findByTestId('audit-reviewer'), { target: { value: ANIL } });
    click('audit-lookup');
    expect(await screen.findByText('The decisions could not be loaded. Try again.')).toBeInTheDocument();
    click('audit-lookup');
    expect(await screen.findByTestId('audit-results')).toBeInTheDocument();
    expect(client.getAppealDecisionsByReviewer).toHaveBeenCalledTimes(2);
    type('audit-reviewer', MEERA);
    expect(screen.queryByTestId('audit-results')).toBeNull();
    client.getAppealDecisionsByReviewer.mockResolvedValue({ reviewer_actor_id: MEERA, since_days: 180, decisions: [] });
    type('audit-stage', '3');
    click('audit-lookup');
    expect(await screen.findByText('This person has decided nothing at that step here in the last 180 days.')).toBeInTheDocument();
  });

  it('a ticked person who has left the list is neither counted nor sent', async () => {
    const person = (actor_id: string, display: string) => ({ actor_id, display, took_part: false, is_you: false });
    const [anil, zoya, meera] = [person(ANIL, 'Anil Jha'), person(ZOYA, 'Zoya Khan'), person(MEERA, 'Meera Sinha')];
    client.getAppealEligiblePanel.mockResolvedValue({ claim_case_id: CLAIM, people: [anil, zoya, meera] });
    client.openAppealPanel.mockResolvedValue({});
    await openWith(caseOf({ claim_state: 'appeal_stage_2', next_step: 'open_panel', viewer: { may_open_panel: true } }));
    fireEvent.click(await screen.findByLabelText(/Anil Jha/));
    click(`appeal-person-${ZOYA}`);
    client.getAppealEligiblePanel.mockResolvedValue({ claim_case_id: CLAIM, people: [zoya, meera] });
    await act(async () => qc.refetchQueries({ queryKey: ['appeal-eligible-panel'] }));
    await waitFor(() => expect(screen.queryByLabelText(/Anil Jha/)).toBeNull());
    submit('panel');
    expect(problem('panel')).toBe('Choose at least two people.');
    click(`appeal-person-${MEERA}`);
    submit('panel');
    await waitFor(() => expect(client.openAppealPanel).toHaveBeenCalledWith(PARIWAR, CLAIM, { panel_actor_ids: [ZOYA, MEERA] }));
  });

  it('S24 takes the loading line’s place in a region that was already there', async () => {
    const people = held<unknown>();
    client.getAppealEligiblePanel.mockReturnValue(people.promise);
    await openWith(caseOf({ claim_state: 'appeal_stage_2', next_step: 'open_panel', viewer: { may_open_panel: true } }));
    const region = screen.getByTestId('appeal-people-status');
    expect(region).toHaveAttribute('role', 'status');
    act(() => people.ok({ claim_case_id: CLAIM, people: [] }));
    await waitFor(() => expect(screen.getByTestId('appeal-panel-too-few')).toBe(region));
    expect(region.textContent).toContain('Fewer than two people');
  });

  it('a refusal for another reason reads "Other", ⛔ the form’s "Other (specify)"', async () => {
    await openWith(caseOf({ facts: { deceased_name: { state: 'readable', value: 'Ram Kumar' }, refusal: { ...(REFUSAL as Extract<typeof REFUSAL, { kind: 'one_person' }>), office: 'super_admin', reason_code: 'other' }, decisions: [] } }));
    expect(screen.getByTestId('appeal-refusal-reason').textContent).toBe('Other');
  });

  it('"Reload the appeal" pressed again while it loads reads ⛔ again: each read is recorded', async () => {
    client.reviewAppealStage1.mockRejectedValue(refusedWith(409, 'appeal.stage_mismatch'));
    await openWith(mayReview());
    client.getAppealCase.mockRejectedValueOnce(refusedWith(500, 'x'));
    fillReview();
    const reload = await screen.findByTestId('appeal-case-reload');
    client.getAppealCase.mockReturnValue(new Promise(() => undefined));
    fireEvent.click(reload);
    await waitFor(() => expect(reload).toHaveAttribute('aria-disabled', 'true'));
    fireEvent.click(reload);
    fireEvent.click(reload);
    await settle();
    expect(client.getAppealCase).toHaveBeenCalledTimes(3);
  });
});

it('Task 7.6 — no word on the page says an appeal is published or public', () => {
  const words = JSON.stringify(t, (_k, v: unknown) => (typeof v === 'function' ? String(v) : v)).replace('not shown to the public', '');
  expect(words).not.toMatch(/publi|Sahyog/i);
});
