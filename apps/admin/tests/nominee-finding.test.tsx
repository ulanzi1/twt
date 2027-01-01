// Story 6.22c — the staff screens of a nominee who may have taken part in a fraud, and of payment on proof of succession (AC3, AC5, AC7, AC9, AC11).
// The api client is mocked (the `fraud-investigation.test.tsx` pattern); the real hooks and the real copy run.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import type { NomineeInvestigationResponse, NomineeNameCheckResponse, SuccessionResponse } from '@twt/contracts';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as api from '../src/api/client.js';
import { ApiError } from '../src/api/client.js';
import { isNotAnAuditedOnDemandRead, nomineeInvestigationKey, successionKey } from '../src/api/hooks.js';
import { NomineeNameCheckPanel } from '../src/modules/claim-verification/NomineeNameCheckPanel.js';
import { VerificationDecisionStrip } from '../src/modules/claim-verification/VerificationDecisionStrip.js';
import { closureErrorText } from '../src/modules/correction-closure/errors.js';
import { NomineeFindingLine } from '../src/modules/nominee-finding/NomineeFindingLine.js';
import { NomineeFindingPanel } from '../src/modules/nominee-finding/NomineeFindingPanel.js';
import { nomineeCallsHi as hi, nomineeFindingEn as t } from '../src/modules/nominee-finding/i18n-en.js';
import { nomineeFindingApprovalMessage } from '../src/modules/nominee-finding/wait-words.js';
import { decisionErrorMessage } from '../src/routes/VerifierConsoleRoute.js';
import { renderWithClient } from './_helpers.js';

vi.mock('../src/api/client.js', async () => {
  const actual = await vi.importActual<typeof import('../src/api/client.js')>('../src/api/client.js');
  return {
    ...actual,
    getNomineeInvestigation: vi.fn(), postNomineeInvestigationAct: vi.fn(), getSuccession: vi.fn(), postSuccessionPerson: vi.fn(), postSuccessionAct: vi.fn(),
    getSuccessionPaper: vi.fn(), uploadSuccessionPaper: vi.fn(), requestStepUp: vi.fn(), verifyStepUp: vi.fn(),
  };
});
const mocked = vi.mocked(api);

const CLAIM = '22222222-2222-4222-8222-222222222222';
const INV = '33333333-3333-4333-8333-333333333333';
const [P1, P2] = ['44444444-4444-4444-8444-444444444441', '44444444-4444-4444-8444-444444444442'];
const AT = '2026-12-20T05:30:00.000Z';
const readable = (value: string) => ({ state: 'readable' as const, value });

const standing = (over: Partial<NomineeInvestigationResponse['standing'][number]> = {}): NomineeInvestigationResponse['standing'][number] => ({
  person_id: P1, nominee_version_id: P1, declared_rank: 1, name: readable('Ravi Kumar'), mobile: null, found: false, to_tell_apart: [], can_raise: false, ...over,
});
const investigation = (over: Partial<NomineeInvestigationResponse['investigations'][number]> = {}): NomineeInvestigationResponse['investigations'][number] => ({
  investigation_id: INV, raised_on_this_claim: true, outcome: 'open', raised_person_id: P1, raised_person_name: readable('Ravi Kumar'), stands: false, waits_on: 'district_admin',
  told_reason: null, people: [], steps: [{ step: 'raised', person_id: P1, actor_display: 'Hema', acted_at: AT, failed_call_dates: null, note: { state: 'withheld' } }],
  can_decide: false, can_answer: false, viewer_raised_it: false, ...over,
});
const found = (review: NomineeInvestigationResponse['investigations'][number]['people'][number]['review'], over: Partial<NomineeInvestigationResponse['investigations'][number]> = {}, canReview = false) =>
  investigation({
    outcome: 'took_part', stands: true, waits_on: null, told_reason: readable('काग़ज़ों में गलत जानकारी दी गई थी'),
    people: [{ person_id: P1, via: 'finding', name: readable('Ravi Kumar'), review, ends_on: review === 'not_told' ? null : '2027-01-04', mobile: readable('+919876501111'), can_review: canReview }],
    ...over,
  });
const view = (over: Partial<NomineeInvestigationResponse> = {}): NomineeInvestigationResponse => ({
  claim_case_id: CLAIM, claim_state: 'verifier_review', member_name: readable('Mohan Lal'), declaration_status: 'effective', nobody_left: false,
  standing: [standing(), standing({ person_id: P2, nominee_version_id: P2, declared_rank: 2, name: readable('Sita Devi') })],
  investigations: [], wait: null, review_ends_on_if_told_today: '2027-01-10', may_tell_the_other: false, ...over,
});
const stepResult = { claim_case_id: CLAIM, investigation_id: INV, step_id: INV, step: 'found_took_part' as const, claims_to_approve_again: [] as string[], replayed: false };

async function open(audience: 'console' | 'helpline' | 'trustee', data: NomineeInvestigationResponse): Promise<void> {
  mocked.getNomineeInvestigation.mockResolvedValue(data);
  renderWithClient(<NomineeFindingPanel pariwarId="p1" claimCaseId={CLAIM} audience={audience} />);
  expect(mocked.getNomineeInvestigation).not.toHaveBeenCalled(); // opening IS the audited read
  fireEvent.click(screen.getByTestId('nominee-finding-disclosure'));
  await screen.findByText(t.standing.heading);
}
/** As `open`, for a leg that opens several panels one after another. */
async function openOnce(audience: 'console' | 'helpline' | 'trustee', data: NomineeInvestigationResponse) {
  mocked.getNomineeInvestigation.mockResolvedValue(data);
  const rendered = renderWithClient(<NomineeFindingPanel pariwarId="p1" claimCaseId={CLAIM} audience={audience} />);
  fireEvent.click(screen.getByTestId('nominee-finding-disclosure'));
  await screen.findByText(t.standing.heading);
  return rendered;
}
const type = (id: string, value: string) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const click = (id: string) => fireEvent.click(screen.getByTestId(id));

beforeEach(() => {
  vi.resetAllMocks();
});

describe('the District Admin decides (AC3)', () => {
  const deciding = view({ investigations: [investigation({ can_decide: true })] });

  it('⭐ nothing is pre-selected; "took part" asks for the reason read out, "did not" does ⛔', async () => {
    await open('console', deciding);
    expect((screen.getByTestId('nominee-finding-outcome-took_part') as HTMLInputElement).checked).toBe(false);
    expect((screen.getByTestId('nominee-finding-outcome-not_took_part') as HTMLInputElement).checked).toBe(false);
    expect(screen.queryByTestId('nominee-finding-told')).toBeNull();
    click('nominee-finding-outcome-took_part');
    expect(screen.getByText(t.finding.toldHelp)).toBeTruthy();
    type('nominee-finding-note', 'n');
    click('nominee-finding-submit');
    expect(screen.getByTestId('nominee-finding-incomplete')).toBeTruthy(); // the reason is missing
    expect(mocked.postNomineeInvestigationAct).not.toHaveBeenCalled();
    click('nominee-finding-outcome-not_took_part');
    expect(screen.queryByTestId('nominee-finding-told')).toBeNull();
  });

  it('⭐ a step-up holds the write and sends the SAME ids after the code; the outcome takes the focus', async () => {
    await open('console', deciding);
    mocked.postNomineeInvestigationAct.mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'x')).mockResolvedValueOnce({ ...stepResult, claims_to_approve_again: [CLAIM] });
    mocked.requestStepUp.mockResolvedValue(undefined as never);
    mocked.verifyStepUp.mockResolvedValue(undefined as never);
    click('nominee-finding-outcome-took_part');
    type('nominee-finding-told', 'कारण');
    type('nominee-finding-note', 'my note');
    click('nominee-finding-submit');
    const panel = await screen.findByTestId('nominee-finding-step-up');
    expect(screen.queryByTestId('nominee-finding-refused')).toBeNull();
    fireEvent.click(panel.querySelector('button')!);
    fireEvent.change(await screen.findByTestId('nominee-finding-step-up-code'), { target: { value: '123456' } });
    click('nominee-finding-step-up-verify');
    await waitFor(() => expect(mocked.postNomineeInvestigationAct).toHaveBeenCalledTimes(2));
    const [first, second] = mocked.postNomineeInvestigationAct.mock.calls.map((c) => c[2]);
    expect(second).toEqual(first);
    expect(first).toMatchObject({ act: 'finding', body: { outcome: 'took_part', told_reason: 'कारण', note: 'my note', investigation_id: INV } });
    const status = screen.getByTestId('nominee-finding-status');
    await waitFor(() => expect(status.textContent).toBe(`${t.finding.done.took_part} ${t.againApprove(1)}`));
    expect(document.activeElement).toBe(status);
  });

  it('⭐ an answer that never came: the form locks, and ONE check re-sends the same body', async () => {
    await open('console', deciding);
    mocked.postNomineeInvestigationAct.mockRejectedValueOnce(new TypeError('network')).mockResolvedValueOnce({ ...stepResult, step: 'found_not_took_part', replayed: true });
    click('nominee-finding-outcome-not_took_part');
    type('nominee-finding-note', 'my note');
    click('nominee-finding-submit');
    expect((await screen.findByTestId('nominee-finding-unknown')).textContent).toContain(t.form.unknown);
    expect((screen.getByTestId('nominee-finding') as HTMLFieldSetElement).disabled).toBe(true);
    click('nominee-finding-check');
    await waitFor(() => expect(mocked.postNomineeInvestigationAct).toHaveBeenCalledTimes(2));
    expect(mocked.postNomineeInvestigationAct.mock.calls[1]![2]).toEqual(mocked.postNomineeInvestigationAct.mock.calls[0]![2]);
  });

  it('a refusal reads in words, and an unknown code is ⛔ shown raw', async () => {
    await open('console', deciding);
    mocked.postNomineeInvestigationAct.mockRejectedValueOnce(new ApiError(409, 'nominee_investigation.finder_is_raiser', 'raw')).mockRejectedValueOnce(new ApiError(409, 'nominee_investigation.constructor', 'raw'));
    click('nominee-finding-outcome-not_took_part');
    type('nominee-finding-note', 'n');
    click('nominee-finding-submit');
    expect((await screen.findByTestId('nominee-finding-refused')).textContent).toBe(t.refusal.finder_is_raiser);
    click('nominee-finding-submit');
    await waitFor(() => expect(screen.getByTestId('nominee-finding-refused').textContent).toBe(t.form.notSaved));
  });

  it('the raiser is told why there is ⛔ form; a withheld note says that it exists; "the same person?" is asked beside the entry', async () => {
    await open('console', view({ declaration_status: 'person_unconfirmed', standing: [standing({ person_id: P2, to_tell_apart: [INV] })], investigations: [found('days_over', { can_answer: true }), investigation({ investigation_id: P1, viewer_raised_it: true })] }));
    expect(screen.getByText(t.investigation.youRaisedIt)).toBeTruthy();
    expect(screen.queryByTestId('nominee-finding')).toBeNull();
    expect(screen.getAllByText(t.withheld).length).toBeGreaterThan(0);
    expect(screen.getByText(t.standing.tellApart)).toBeTruthy();
    mocked.postNomineeInvestigationAct.mockResolvedValue({ ...stepResult, step: 'version_same_person' });
    click(`nominee-answer-${P2}-answer-same_person`);
    type(`nominee-answer-${P2}-note`, 'n');
    click(`nominee-answer-${P2}-submit`);
    await waitFor(() => expect(mocked.postNomineeInvestigationAct.mock.calls[0]![2]).toMatchObject({ act: 'answer', body: { answer: 'same_person', investigation_id: INV, nominee_version_id: P1 } }));
  });
});

describe('⭐ Story 6.45 (AC7; DL8) — the words on a REFUSED claim', () => {
  const asking = (claim_state: string, over: Partial<NomineeInvestigationResponse> = {}) =>
    view({
      claim_state, declaration_status: 'person_unconfirmed', investigations: [found('days_over', { can_answer: true })],
      standing: [standing({ found: true }), standing({ person_id: P2, nominee_version_id: P2, declared_rank: 2, name: readable('Sita Devi'), to_tell_apart: [INV] })], ...over,
    });
  const form = `nominee-answer-${P2}`;
  const answers = async (said: 'same_person' | 'different_person') => {
    click(`${form}-answer-${said}`);
    type(`${form}-note`, 'n');
    click(`${form}-submit`);
  };
  const status = () => screen.getByTestId('nominee-finding-status').textContent;

  it('S1 to S5 are the approved words', () => {
    expect(t.onRefused).toEqual({
      tellApart: 'Staff must still say whether this is the person found to have taken part. This claim stays refused either way.',
      differentPersonDone: 'Recorded: a different person. This claim stays refused.',
      answerIntro: 'Your answer counts on every claim for this death, also a later one.',
      nobodyPaid: 'This claim is refused, so nobody is paid on it.',
      claimCommitted: 'The payment for this death was already approved on another claim, so this can no longer be recorded.',
    });
  });

  it('S1, S3 above the form, S2 after "a different person" — and then S4, ⛔ "Receives …"', async () => {
    await open('console', asking('denied'));
    expect(screen.getByText(t.onRefused.tellApart)).toBeTruthy();
    expect(screen.queryByText(t.standing.tellApart)).toBeNull();
    expect(screen.getByTestId(form).textContent).toContain(t.onRefused.answerIntro);
    mocked.postNomineeInvestigationAct.mockResolvedValue({ ...stepResult, step: 'version_different_person' });
    mocked.getNomineeInvestigation.mockResolvedValue(asking('denied', { declaration_status: 'effective', standing: [standing({ found: true }), standing({ person_id: P2, declared_rank: 2 })] }));
    await answers('different_person');
    await waitFor(() => expect(status()).toBe(t.onRefused.differentPersonDone));
    expect(await screen.findByText(t.onRefused.nobodyPaid)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/Receives (the|half|everything)/);
  });

  it('"the same person" keeps its words, which are true there', async () => {
    await open('console', asking('denied'));
    mocked.postNomineeInvestigationAct.mockResolvedValue({ ...stepResult, step: 'version_same_person' });
    await answers('same_person');
    await waitFor(() => expect(status()).toBe(t.answer.done.same_person));
  });

  it('S5 — a 409 `claim_committed` is about ANOTHER claim there; every other refusal reads as before', async () => {
    await open('console', asking('denied'));
    mocked.postNomineeInvestigationAct
      .mockRejectedValueOnce(new ApiError(409, 'nominee_investigation.claim_committed', 'raw'))
      .mockRejectedValueOnce(new ApiError(409, 'nominee_investigation.nothing_to_answer', 'raw'));
    await answers('different_person');
    await waitFor(() => expect(screen.getByTestId(`${form}-refused`).textContent).toBe(t.onRefused.claimCommitted));
    click(`${form}-submit`);
    await waitFor(() => expect(screen.getByTestId(`${form}-refused`).textContent).toBe(t.refusal.nothing_to_answer));
  });

  it('S4 for whoever would receive a share, for all three readers', async () => {
    for (const audience of ['console', 'helpline', 'trustee'] as const) {
      const { unmount } = await openOnce(audience, view({ claim_state: 'denied' }));
      expect(screen.getAllByText(t.onRefused.nobodyPaid), audience).toHaveLength(2);
      expect(screen.queryByText(t.standing.declaredShare), audience).toBeNull();
      unmount();
    }
  });

  it('⭐ on a claim that is ⛔ refused every word is the one of before, also of the 409', async () => {
    await open('console', asking('verifier_review'));
    expect(screen.getByText(t.standing.tellApart)).toBeTruthy();
    for (const words of Object.values(t.onRefused)) expect(document.body.textContent).not.toContain(words);
    mocked.postNomineeInvestigationAct.mockRejectedValueOnce(new ApiError(409, 'nominee_investigation.claim_committed', 'raw')).mockResolvedValueOnce({ ...stepResult, step: 'version_different_person' });
    await answers('different_person');
    await waitFor(() => expect(screen.getByTestId(`${form}-refused`).textContent).toBe(t.refusal.claim_committed));
    mocked.getNomineeInvestigation.mockResolvedValue(asking('verifier_review', { standing: [standing({ found: true }), standing({ person_id: P2, declared_rank: 2 })] }));
    click(`${form}-submit`);
    await waitFor(() => expect(status()).toBe(t.answer.done.different_person));
    expect(await screen.findByText(t.standing.whole)).toBeTruthy();
  });

  it('⭐ the banner: gone on the District Admin’s page of a refused claim for `nominee_review_period` ALONE', async () => {
    const wait = (reason: 'nominee_review_period' | 'nominee_person_unconfirmed') => ({ reason, ends_on: null, waits_on: null });
    for (const [audience, state, reason, shown] of [
      ['console', 'denied', 'nominee_review_period', false],
      ['console', 'denied', 'nominee_person_unconfirmed', true],
      ['helpline', 'denied', 'nominee_review_period', true],
      ['trustee', 'denied', 'nominee_review_period', true],
      ['console', 'verifier_review', 'nominee_review_period', true],
    ] as const) {
      const { unmount } = await openOnce(audience, view({ claim_state: state, wait: wait(reason) }));
      expect(screen.queryByTestId('nominee-wait') !== null, `${audience} ${state} ${reason}`).toBe(shown);
      unmount();
    }
  });
});

describe('the helpline calls (AC5; the approved Hindi)', () => {
  it('⭐ before telling: the opening, the wrong-person line, and H1 with the reason and the date the record will hold; ⛔ review form yet', async () => {
    await open('helpline', view({ investigations: [found('not_told')] }));
    expect(screen.getByTestId('nominee-call-before').textContent).toContain('क्या मेरी बात Ravi Kumar जी से हो रही है?');
    expect(screen.getByTestId('nominee-call-wrong-person').textContent).toContain(hi.wrongPerson);
    const h1 = screen.getByTestId('nominee-call-h1');
    expect(h1.textContent).toContain(hi.h1('Mohan Lal', 'काग़ज़ों में गलत जानकारी दी गई थी।', '10 जनवरी 2027'));
    expect(h1.querySelector('[lang="hi"]')).not.toBeNull();
    expect(screen.queryByTestId('nominee-review-asked')).toBeNull();
    mocked.postNomineeInvestigationAct.mockResolvedValue({ ...stepResult, step: 'nominee_told' });
    click('nominee-told-submit');
    await waitFor(() => expect(mocked.postNomineeInvestigationAct.mock.calls[0]![2]).toEqual({ act: 'told', body: { step_id: expect.any(String), investigation_id: INV, person_id: P1 } }));
  });

  it('a reason that cannot be read stops the call; three failed calls name three days', async () => {
    await open('helpline', view({ investigations: [found('not_told', { told_reason: { state: 'unreadable' } })] }));
    expect(screen.getByText(t.calls.noReason)).toBeTruthy();
    expect(screen.queryByTestId('nominee-told')).toBeNull();
    mocked.postNomineeInvestigationAct.mockResolvedValue({ ...stepResult, step: 'nominee_not_reached' });
    ['2026-12-20', '2026-12-22', '2026-12-26'].forEach((d, i) => type(`nominee-not-reached-d${i}`, d));
    click('nominee-not-reached-submit');
    await waitFor(() => expect(mocked.postNomineeInvestigationAct.mock.calls[0]![2]).toMatchObject({ act: 'not-reached', body: { failed_call_dates: ['2026-12-20', '2026-12-22', '2026-12-26'] } }));
  });

  it('⭐ a name that cannot be read is a Hindi BLANK in every line said aloud, ⛔ the screen\'s English words (found in the browser pass)', async () => {
    const gone = { state: 'unreadable' as const };
    const f = found('not_told');
    await open('helpline', view({ member_name: { state: 'anonymized' }, may_tell_the_other: true, standing: [standing({ name: gone })], investigations: [{ ...f, people: [{ ...f.people[0]!, name: gone }] }] }));
    const said = ['nominee-call-before', 'nominee-call-h1', 'nominee-call-h2'].map((id) => [...screen.getByTestId(id).querySelectorAll('[lang="hi"]')].map((e) => e.textContent).join(' '));
    for (const line of said) expect(line).not.toMatch(/[A-Za-z]/);
    expect(said[0]).toContain(hi.blank.name);
    expect(said[1]).toContain(hi.blank.member);
    expect(said[2]).toContain(hi.blank.member);
  });

  it('⭐ H2 only when the server says so (BigDev 2026-12-25); H3 / H4 after the review', async () => {
    await open('helpline', view({ standing: [standing({ found: true }), standing({ person_id: P2, declared_rank: 2, name: readable('Sita Devi') })], investigations: [found('may_ask')] }));
    expect(screen.queryByTestId('nominee-call-other')).toBeNull();
    expect(screen.getByTestId('nominee-review-asked')).toBeTruthy();
    expect(screen.getByText(t.standing.found)).toBeTruthy();
    expect(screen.getByText(t.standing.whole)).toBeTruthy();
  });
  it('H2 goes to the nominee who is left, and never says why', async () => {
    await open('helpline', view({ may_tell_the_other: true, standing: [standing({ found: true }), standing({ person_id: P2, declared_rank: 2, name: readable('Sita Devi') })], investigations: [found('upheld')] }));
    expect(screen.getByTestId('nominee-call-h2-opening-before').textContent).toContain('Sita Devi');
    expect(screen.getByTestId('nominee-call-h2-opening-wrong-person').textContent).toContain(hi.wrongPerson);
    expect(screen.getByTestId('nominee-call-h2').textContent).toContain(hi.h2('Mohan Lal'));
    expect(screen.getByTestId('nominee-call-h2').textContent).not.toMatch(/धोखाधड़ी|Ravi/);
    expect(screen.getByTestId('nominee-call-h2a').textContent).toContain(hi.h2a);
    expect(screen.getByTestId('nominee-call-h3').textContent).toContain(hi.h3);
    expect(screen.getByTestId('nominee-call-h3-opening-before').textContent).toContain('Ravi Kumar');
  });

  const left = [standing({ found: true }), standing({ person_id: P2, declared_rank: 2, name: readable('Sita Devi'), mobile: readable('+919876502222') })];

  it('the call to the other nominee shows the number to call', async () => {
    await open('helpline', view({ may_tell_the_other: true, standing: left, investigations: [found('upheld')] }));
    expect(screen.getByTestId('nominee-call-other-number').textContent).toContain('+919876502222');
  });

  it('⭐ on an APPROVED claim H2 drops its last sentence, which is ⛔ true any more (BigDev 2026-12-26)', async () => {
    await open('helpline', view({ claim_state: 'approved', may_tell_the_other: true, standing: left, investigations: [found('upheld')] }));
    const said = screen.getByTestId('nominee-call-h2').textContent!;
    expect(said).toContain(hi.h2('Mohan Lal', true));
    expect(said).not.toContain('दावा अभी मंज़ूर नहीं हुआ है');
    expect(hi.h2('x')).toContain('दावा अभी मंज़ूर नहीं हुआ है');
  });

  it('⛔ no call is offered about a DENIED claim', async () => {
    await open('helpline', view({ claim_state: 'denied', may_tell_the_other: true, standing: left, investigations: [found('not_told')] }));
    expect(screen.queryByTestId('nominee-call-other')).toBeNull();
    expect(screen.queryByTestId('nominee-call-h1')).toBeNull();
  });

  it('⭐ after three failed calls the person who rings back still hears H1 and can be recorded as told (`-651` Q1 (a))', async () => {
    const f = found('may_ask');
    await open('helpline', view({ investigations: [f] }));
    expect(screen.getByTestId('nominee-call-h1').textContent).toContain('4 जनवरी 2027'); // the date the record holds, ⛔ "today + 15"
    expect(screen.getByTestId('nominee-told')).toBeTruthy();
    expect(screen.queryByTestId('nominee-not-reached')).toBeNull();
    expect(screen.getByTestId('nominee-review-asked')).toBeTruthy();
  });

  it('…and once told, H1 is ⛔ offered again', async () => {
    const f = found('may_ask');
    await open('helpline', view({ investigations: [{ ...f, steps: [...f.steps, { step: 'nominee_told', person_id: P1, actor_display: 'Hema', acted_at: AT, failed_call_dates: null, note: null }] }] }));
    expect(screen.queryByTestId('nominee-call-h1')).toBeNull();
    expect(screen.queryByTestId('nominee-told')).toBeNull();
  });
});

describe('a trustee (AC5, AC11)', () => {
  const person = (over: Partial<SuccessionResponse['people'][number]> = {}): SuccessionResponse['people'][number] => ({
    succession_claim_id: P1, status: 'recorded', name: readable('Anil Prasad'), mobile: readable('+919812309999'), address: readable('Patna'), relationship: 'brother', note: null,
    recorded_by_display: 'Hema', recorded_at: AT, gives_way: null, decision: null, withdrawal: null,
    papers: [{ proof_id: P2, content_type: 'application/pdf', size_bytes: 9, uploaded_by_display: 'Hema', uploaded_at: AT }], ...over,
  });
  const succession = (over: Partial<SuccessionResponse> = {}): SuccessionResponse => ({ claim_case_id: CLAIM, claim_state: 'verifier_review', can_record: false, can_decide: false, viewer_had_a_part: false, people: [person()], ...over });
  const empty = view({ nobody_left: true, declaration_status: 'empty', standing: [standing({ found: true })], investigations: [found('upheld')] });

  it('decides a review only where the server offers it', async () => {
    await open('trustee', view({ investigations: [found('asked', {}, true)] }));
    mocked.postNomineeInvestigationAct.mockResolvedValue({ ...stepResult, step: 'review_set_aside' });
    click('nominee-review-decision-set_aside');
    type('nominee-review-note', 'n');
    click('nominee-review-submit');
    await waitFor(() => expect(mocked.postNomineeInvestigationAct.mock.calls[0]![2]).toMatchObject({ act: 'review', body: { decision: 'set_aside', person_id: P1 } }));
  });

  it('⭐ one paper is asked for at a time; a no needs the sentence the person hears', async () => {
    mocked.getSuccession.mockResolvedValue(succession({ can_decide: true }));
    await open('trustee', empty);
    const get = await screen.findByTestId(`succession-paper-get-${P2}`);
    expect(mocked.getSuccessionPaper).not.toHaveBeenCalled();
    mocked.getSuccessionPaper.mockResolvedValue({ signed_url: 'https://files.test/x', content_type: 'application/pdf', expires_in_seconds: 120 });
    fireEvent.click(get);
    const link = await screen.findByTestId(`succession-paper-open-${P2}`);
    expect([link.getAttribute('href'), link.getAttribute('rel')]).toEqual(['https://files.test/x', 'noopener noreferrer']);
    type(`succession-decline-${P1}-note`, 'mine');
    click(`succession-decline-${P1}-submit`);
    expect(screen.getByTestId(`succession-decline-${P1}-incomplete`)).toBeTruthy();
    expect(mocked.postSuccessionAct).not.toHaveBeenCalled();
  });

  it('a trustee who had a part sees why there is ⛔ form', async () => {
    mocked.getSuccession.mockResolvedValue(succession({ viewer_had_a_part: true }));
    await open('trustee', empty);
    expect(await screen.findByText(t.succession.youHadAPart)).toBeTruthy();
    expect(screen.queryByTestId(`succession-authorise-${P1}`)).toBeNull();
  });

  it('⭐ Story 7.23 — a paper the safety scan refused says so, in the words approved for statements; not checked just now ⇒ the page\'s own "could not be saved"', async () => {
    mocked.getSuccession.mockResolvedValue(succession({ can_record: true }));
    await open('helpline', empty);
    const input = (await screen.findByTestId(`succession-paper-file-${P1}`)) as HTMLInputElement;
    const add = async (err: ApiError, words: string) => {
      mocked.uploadSuccessionPaper.mockRejectedValueOnce(err);
      fireEvent.change(input, { target: { files: [new File(['x'], 'a.pdf', { type: 'application/pdf' })] } });
      click(`succession-paper-add-${P1}`);
      await waitFor(() => expect(screen.getAllByText(words).length).toBeGreaterThan(0));
    };
    await add(new ApiError(400, 'succession.file_refused', 'x'), 'This file was refused by the safety scan. Get a fresh copy and try again.');
    await add(new ApiError(503, 'upload.scanner_unavailable', 'x'), t.form.unknown);
  });

  it('⭐ the helpline: two relatives hear H7, a declined one hears what was missing, and the trustee\'s note stays withheld', async () => {
    const declined = person({ succession_claim_id: INV, status: 'declined', decision: { by_display: 'Trustee', at: AT, note: { state: 'withheld' }, told_missing: readable('मृत्यु प्रमाण पत्र साफ़ नहीं है।') } });
    mocked.getSuccession.mockResolvedValue(succession({ can_record: true, people: [person(), person({ succession_claim_id: P2, name: readable('Usha Prasad') }), declined] }));
    await open('helpline', empty);
    expect((await screen.findByTestId(`succession-h7-${P1}`)).textContent).toContain(hi.h7);
    expect(screen.getByTestId(`succession-h7-opening-${P1}-before`).textContent).toContain('Anil Prasad');
    expect(screen.getByTestId(`succession-h5-opening-${INV}-before`).textContent).toContain('Anil Prasad');
    expect(screen.getByTestId(`succession-h5-opening-${INV}-wrong-person`).textContent).toContain(hi.wrongPerson);
    expect(screen.getByTestId(`succession-h5-${INV}`).textContent).toContain(hi.h5('Mohan Lal', 'मृत्यु प्रमाण पत्र साफ़ नहीं है।'));
    expect(screen.getAllByText(t.withheld).length).toBeGreaterThan(0);
    expect(screen.queryByTestId(`succession-paper-get-${P2}`)).toBeNull(); // the helpline opens ⛔ paper
    mocked.postSuccessionPerson.mockResolvedValue({ claim_case_id: CLAIM, succession_claim_id: P1, status: 'recorded', claims_to_approve_again: [], replayed: false });
    type('succession-record-name', 'Anil Prasad');
    type('succession-record-mobile', '+919812309999');
    type('succession-record-address', 'Patna');
    type('succession-record-relationship', 'brother');
    click('succession-record-submit');
    expect(screen.getByTestId('succession-record-incomplete')).toBeTruthy(); // the tick is missing
    click('succession-record-confirmed');
    click('succession-record-submit');
    await waitFor(() => expect(mocked.postSuccessionPerson.mock.calls[0]![2]).toMatchObject({ name: 'Anil Prasad', relationship: 'brother', not_a_person_found: true }));
    expect(mocked.postSuccessionPerson.mock.calls[0]![2]).not.toHaveProperty('note');
  });
});

describe('relatives: "gives way" never strands, and the calls stay true (code review 2026-12-26)', () => {
  const person = (over: Partial<SuccessionResponse['people'][number]> = {}): SuccessionResponse['people'][number] => ({
    succession_claim_id: P1, status: 'recorded', name: readable('Anil Prasad'), mobile: readable('+919812309999'), address: readable('Patna'), relationship: 'brother', note: null,
    recorded_by_display: 'Hema', recorded_at: AT, gives_way: null, decision: null, withdrawal: null, papers: [], ...over,
  });
  const gave = (to: string) => ({ to_succession_claim_id: to, basis: 'agrees' as const, note: { state: 'withheld' as const }, by_display: 'Hema', at: AT });
  const usha = (over: Partial<SuccessionResponse['people'][number]> = {}) => person({ succession_claim_id: P2, name: readable('Usha Prasad'), ...over });
  const succession = (people: SuccessionResponse['people'], claim_state = 'verifier_review'): SuccessionResponse => ({ claim_case_id: CLAIM, claim_state, can_record: false, can_decide: false, viewer_had_a_part: false, people });
  const empty = (claim_state = 'verifier_review') => view({ claim_state, nobody_left: true, declaration_status: 'empty', standing: [standing({ found: true })], investigations: [found('upheld')] });

  it('⭐ a relative who comes forward AFTER a yes can be recorded as giving way to the person agreed to', async () => {
    mocked.getSuccession.mockResolvedValue(succession([person({ status: 'authorised' }), usha()]));
    await open('helpline', empty());
    expect(await screen.findByTestId(`succession-gives-way-${P2}`)).toBeTruthy();
    expect(screen.getByTestId(`succession-gives-way-${P2}-to-${P1}`)).toBeTruthy();
    expect(screen.getByText(t.succession.disagree)).toBeTruthy();
    expect(screen.getByTestId(`succession-h7-${P2}`)).toBeTruthy();
  });

  it('⭐ whoever was given way to is since declined ⇒ the other can add papers and be decided again', async () => {
    mocked.getSuccession.mockResolvedValue(succession([person({ gives_way: gave(P2) }), usha({ status: 'declined' })]));
    await open('helpline', empty());
    expect(await screen.findByTestId(`succession-paper-file-${P1}`)).toBeTruthy();
    expect(screen.getByTestId(`succession-status-${P1}`).textContent).toBe(t.succession.status.recorded);
  });

  it('⭐ a court’s paper for the one who GAVE WAY: it can be uploaded against them, and recorded from the person they named', async () => {
    mocked.getSuccession.mockResolvedValue(succession([person({ gives_way: gave(P2) }), usha()]));
    await open('helpline', empty());
    expect(await screen.findByTestId(`succession-gives-way-${P2}-to-${P1}`)).toBeTruthy();
    expect(screen.getByTestId(`succession-paper-file-${P1}`)).toBeTruthy();
    expect(screen.queryByTestId(`succession-gives-way-${P1}`)).toBeNull();
  });

  it('a note nobody here may read is said to be on file ONCE, ⛔ twice', async () => {
    mocked.getSuccession.mockResolvedValue(succession([person({ note: { state: 'withheld' }, gives_way: gave(P2) }), usha()]));
    await open('helpline', empty());
    const card = await screen.findByTestId(`succession-person-${P1}`);
    expect(card.textContent!.split(t.withheld).length - 1).toBe(1);
  });

  it('a person answered since says so, ⛔ "agreed that another is paid"', async () => {
    mocked.getSuccession.mockResolvedValue(succession([person({ status: 'declined', gives_way: gave(P2) }), usha()]));
    await open('helpline', empty());
    expect((await screen.findByTestId(`succession-status-${P1}`)).textContent).toBe(t.succession.status.declined);
  });

  it('⛔ a trustee is offered a yes for somebody who named another who still stands', async () => {
    const third = '44444444-4444-4444-8444-444444444443';
    mocked.getSuccession.mockResolvedValue({ ...succession([person({ gives_way: gave(P2) }), usha({ gives_way: gave(third) }), person({ succession_claim_id: third })]), can_decide: true });
    await open('trustee', empty());
    expect(await screen.findByTestId(`succession-decline-${P1}`)).toBeTruthy();
    expect(screen.queryByTestId(`succession-authorise-${P1}`)).toBeNull();
    expect(screen.getByTestId(`succession-authorise-${third}`)).toBeTruthy();
  });

  it('⭐ a chain (one → two → three): the first is offered the third to give way to', async () => {
    const third = '44444444-4444-4444-8444-444444444443';
    mocked.getSuccession.mockResolvedValue(succession([person({ gives_way: gave(P2) }), usha({ gives_way: gave(third) }), person({ succession_claim_id: third, name: readable('Kiran Prasad') })]));
    await open('helpline', empty());
    expect(await screen.findByTestId(`succession-gives-way-${P1}-to-${third}`)).toBeTruthy();
    expect(screen.getByText(t.succession.disagree)).toBeTruthy();
    expect(screen.queryByTestId(`succession-gives-way-${P2}`)).toBeNull();
  });

  it('⭐ on an approved claim H6 drops its last sentence; on a denied one it is ⛔ offered', async () => {
    mocked.getSuccession.mockResolvedValue(succession([person({ status: 'authorised' })], 'approved'));
    await open('helpline', empty('approved'));
    const said = (await screen.findByTestId(`succession-h6-${P1}`)).textContent!;
    expect(said).toContain(hi.h6('Mohan Lal', true));
    expect(said).not.toContain('वापस भी ली जा सकती है');
  });

  it('…denied', async () => {
    mocked.getSuccession.mockResolvedValue(succession([person({ status: 'authorised' })], 'denied'));
    await open('helpline', empty('denied'));
    await screen.findByTestId('succession-section');
    expect(screen.queryByTestId(`succession-h6-${P1}`)).toBeNull();
  });

  it('⭐ "check" answered 403 keeps the form held: it says nothing about the first try', async () => {
    await open('console', view({ investigations: [investigation({ can_decide: true })] }));
    mocked.postNomineeInvestigationAct.mockRejectedValueOnce(new TypeError('network')).mockRejectedValueOnce(new ApiError(403, 'authz.forbidden', 'x'));
    click('nominee-finding-outcome-not_took_part');
    type('nominee-finding-note', 'n');
    click('nominee-finding-submit');
    await screen.findByTestId('nominee-finding-unknown');
    click('nominee-finding-check');
    await waitFor(() => expect(screen.getByTestId('nominee-finding-refused').textContent).toBe(t.forbidden));
    expect((screen.getByTestId('nominee-finding') as HTMLFieldSetElement).disabled).toBe(true);
    expect(screen.getByTestId('nominee-finding-check')).toBeTruthy();
  });

  it('a refusal whose form goes away with the reload stays on screen', async () => {
    await open('console', view({ investigations: [investigation({ can_decide: true })] }));
    mocked.postNomineeInvestigationAct.mockRejectedValueOnce(new ApiError(409, 'nominee_investigation.already_decided', 'raw'));
    mocked.getNomineeInvestigation.mockResolvedValue(view({ investigations: [investigation({ can_decide: false, outcome: 'not_took_part', waits_on: null })] }));
    click('nominee-finding-outcome-not_took_part');
    type('nominee-finding-note', 'n');
    click('nominee-finding-submit');
    await waitFor(() => expect(screen.queryByTestId('nominee-finding')).toBeNull());
    expect((await screen.findByTestId('nominee-finding-refused')).textContent).toBe(t.refusal.already_decided);
  });
});

describe('the approval surfaces (AC4, AC7, AC9)', () => {
  const wait = (reason: string, over: object = {}) => ({ reason, ends_on: null, waits_on: null, ...over });
  it('⭐ every wait reads the same on every surface, with its date and who must act', () => {
    const cases: [string, unknown, string][] = [
      ['nominee_investigation_open', wait('nominee_investigation_open', { waits_on: 'super_admin' }), 'Waiting — staff are looking into whether a nominee took part in a fraud. The Super Admin must decide.'],
      ['nominee_person_unconfirmed', wait('nominee_person_unconfirmed'), t.wait.nominee_person_unconfirmed()],
      ['nominee_review_period', wait('nominee_review_period'), 'Waiting — the nominee has not been told yet.'],
      ['nominee_review_period', wait('nominee_review_period', { ends_on: '2027-01-04' }), 'Waiting — the nominee may ask for a review until 4 Jan 2027.'],
      ['nominee_review_undecided', wait('nominee_review_undecided'), t.wait.nominee_review_undecided()],
      ['relatives_disagree', wait('relatives_disagree'), t.wait.relatives_disagree()],
      ['nominee_name_check_required', { reason: 'required_after_finding' }, t.recheckRequired],
      ['nominee_determination_required', { reason: 'no_honest_nominee', review: wait('nominee_review_period') }, 'Waiting — the nominee has not been told yet.'],
    ];
    for (const [code, details, words] of cases) {
      expect(decisionErrorMessage(new ApiError(409, `verifier_decision.${code}`, 'raw', details)), code).toBe(words);
      expect(closureErrorText(new ApiError(409, `closure.${code}`, 'raw', details)), code).toBe(words);
      for (const prefix of ['cycle_freeze', 'r9_voting']) expect(nomineeFindingApprovalMessage(new ApiError(409, `${prefix}.${code}`, 'raw', details)), code).toBe(words);
    }
    expect(decisionErrorMessage(new ApiError(409, 'verifier_decision.nominee_determination_required', 'raw', { reason: 'no_honest_nominee', review: null }))).toBe(
      'No nominee is left who can be paid. The helpline can record a person who proves succession.',
    );
    expect(nomineeFindingApprovalMessage(new ApiError(409, 'cycle_freeze.nominee_name_check_required', 'raw', { reason: 'stale' }))).toBeUndefined();
  });

  it('the final-vote line: one sentence, ⛔ nothing without a finding, and a failed read says so', () => {
    const { container, rerender } = render(<NomineeFindingLine line="none" claimCaseId={CLAIM} />);
    expect(container.textContent).toBe('');
    for (const line of ['other_nominee_paid', 'found_two_paid', 'not_settled', 'nobody_left', 'successor_paid', 'unavailable'] as const) {
      rerender(<NomineeFindingLine line={line} claimCaseId={CLAIM} />);
      expect(container.textContent).toBe(t.finalVote[line]);
    }
  });

  const read: NomineeNameCheckResponse = {
    claim_case_id: CLAIM, claim_state: 'verifier_review', deceased_member_id: P1, accounts_complete: true, declaration_status: 'effective',
    accounts: ([1, 2] as const).map((r) => ({ account_rank: r, account_updated_at: AT, holder_name: readable(`Holder ${r}`), name_difference_note: null })),
    declared_nominees: [{ rank: 1, split_pct: 100, relationship: 'son', nominee_name: readable('Sita Devi') }], nominee_declaration_token: 'a'.repeat(64), nominee_declared_at: AT, claim_filed_at: AT,
    current_check: null, latest_check_is_stale: true, only_person_to_pay: { kind: 'nominee', name: readable('Sita Devi') }, must_say_no_account_of_found_person: true, correction_return: null, approval_name_highlight: null,
  } as NomineeNameCheckResponse;
  const pick = () => [1, 2].forEach((r) => fireEvent.change(screen.getByTestId(`name-check-verdict-${r}`), { target: { value: 'matches' } }));

  it('⭐ AC7 — the check names the one person to pay, and is ⛔ sent until the District Admin says neither account is the person found\'s', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<NomineeNameCheckPanel data={read} canCheck onSubmit={onSubmit} />);
    expect(screen.getByTestId('name-check-only-person').textContent).toBe('Only Sita Devi is to be paid. Both accounts must be in this person’s name.');
    pick();
    click('name-check-submit');
    expect(screen.getByTestId('name-check-validation-error').textContent).toBe(t.nameCheck.tickNeeded);
    expect(onSubmit).not.toHaveBeenCalled();
    click('name-check-no-account-of-found');
    click('name-check-submit');
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ no_account_of_found_person: true })));
  });

  it('⭐ nobody left after a finding: ⛔ "the member declared no nominees" (found in the browser pass)', () => {
    const props = { canCheck: true, onSubmit: vi.fn() };
    const left = { ...read, declared_nominees: [], declaration_status: 'succession' as const, only_person_to_pay: { kind: 'successor' as const, name: readable('Anil Prasad') } };
    const { rerender } = render(<NomineeNameCheckPanel data={left} {...props} />);
    expect(screen.getByTestId('name-check-only-person').textContent).toContain('Anil Prasad');
    expect(screen.getByTestId('name-check-no-nominees').textContent).toBe('No nominee is left who can be paid.');
    // ⛔ "Nobody is left" while somebody only waits to be identified.
    rerender(<NomineeNameCheckPanel data={{ ...left, declaration_status: 'person_unconfirmed', only_person_to_pay: null }} {...props} />);
    expect(screen.getByTestId('name-check-no-nominees').textContent).toBe(t.finalVote.not_settled);
    rerender(<NomineeNameCheckPanel data={{ ...left, only_person_to_pay: null, must_say_no_account_of_found_person: false }} {...props} />);
    expect(screen.getByTestId('name-check-no-nominees').textContent).toBe('The member declared no nominees.');
  });

  it('with ⛔ finding the check is what it was: ⛔ banner, ⛔ tick, ⛔ field sent', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<NomineeNameCheckPanel data={{ ...read, only_person_to_pay: null, must_say_no_account_of_found_person: false }} canCheck onSubmit={onSubmit} />);
    expect(screen.queryByTestId('name-check-only-person')).toBeNull();
    expect(screen.queryByTestId('name-check-no-account-of-found')).toBeNull();
    pick();
    click('name-check-submit');
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]![0]).not.toHaveProperty('no_account_of_found_person');
  });

  it('DL5 — a claim brought back with ⛔ District Admin approval offers ⛔ approval to revise', () => {
    const strip = (noApprovalToRevise: boolean) => <VerificationDecisionStrip claimState="verifier_approved" onDecision={vi.fn()} onRevise={vi.fn()} noApprovalToRevise={noApprovalToRevise} />;
    const { rerender } = render(strip(false));
    expect(screen.getByTestId('revise-window-note')).toBeTruthy();
    rerender(strip(true));
    expect(screen.queryByTestId('revise-window-note')).toBeNull();
  });
});

describe('fences', () => {
  /** The admin app does ⛔ import the domain; its refusal codes are read from the source. */
  const reasons = (name: string): string[] => {
    const src = readFileSync(resolve(__dirname, '../../../packages/domain/src/claim/errors.ts'), 'utf8');
    const block = src.slice(src.indexOf(`export const ${name} = [`)).split('] as const')[0]!;
    return [...block.matchAll(/^ {2}'([a-z_]+)',/gm)].map((m) => m[1]!);
  };
  it('⭐ every refusal the domain can give has its words', () => {
    const [act, pay] = [reasons('NOMINEE_INVESTIGATION_REFUSAL_REASONS'), reasons('SUCCESSION_REFUSAL_REASONS')];
    expect([act.length, pay.length].every((n) => n > 20)).toBe(true);
    expect(act.filter((r) => !Object.hasOwn(t.refusal, r))).toEqual([]);
    expect(pay.filter((r) => !Object.hasOwn(t.succession.refusal, r))).toEqual([]);
  });
  it('both reads are on demand and audited: ⛔ broad invalidation refetches them', () => {
    for (const queryKey of [nomineeInvestigationKey('p', 'c'), successionKey('p', 'c')]) expect(isNotAnAuditedOnDemandRead({ queryKey } as never)).toBe(false);
  });
});
