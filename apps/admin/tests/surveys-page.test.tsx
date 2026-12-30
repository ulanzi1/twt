// The polls page at the RENDER — Story 10.15 (AC1, AC4, AC7), Story 7.22 (AC 1 to 3, 8 to 10, 16, 18).
//
// ⭐ Prose asserted only at the view-model reaches nobody (the 10.10 AC9 lesson): LBD-1 (a poll decides nothing), LBD-3 (nobody can see who chose what), the
// words of every refusal and what a trustee is asked to check are asserted here, in the DOM.
//
// The API client is mocked by a small server that holds one list of polls, so that "the page reads it again" is really seen.

import { focusManager, onlineManager } from '@tanstack/react-query';
import { act, cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SurveyAggregateResponse, SurveyDecision, SurveyDetailResponse, SurveyQuestion } from '@twt/contracts';

import { renderWithClient } from './_helpers.js';

const mocks = vi.hoisted(() => ({
  listSurveys: vi.fn(), getSurvey: vi.fn(), createSurvey: vi.fn(), updateSurvey: vi.fn(), actOnSurvey: vi.fn(), getSurveyAggregate: vi.fn(), listSurveyFreeText: vi.fn(), getSurveysWaiting: vi.fn(),
}));
vi.mock('../src/api/client.js', async (importOriginal) => ({ ...(await importOriginal<typeof import('../src/api/client.js')>()), ...mocks }));

const { ApiError } = await import('../src/api/client.js');
const { SurveysPage } = await import('../src/modules/surveys/SurveysPage.js');

const PARIWAR = '11111111-1111-1111-1111-111111111111';
const ID = 'aaaa1111-1111-4111-8111-111111111111';
const A = '00000000-0000-4000-8000-00000000000a';
const B = '00000000-0000-4000-8000-00000000000b';
const DECISION = 'dddd1111-1111-4111-8111-111111111111';
const DAY = 86_400_000;
const at = (ms: number) => new Date(Date.now() + ms).toISOString();
const QUESTION: SurveyQuestion = {
  question_id: '00000000-0000-4000-8000-000000000001', question_text: 'How many drives?', question_text_hi: 'कितने ड्राइव?', type: 'single_choice',
  options: [
    { option_id: A, option_text: 'Two', option_text_hi: 'दो', meaning: 'As now.', meaning_hi: 'अभी जैसा।' },
    { option_id: B, option_text: 'Three', option_text_hi: 'तीन', meaning: 'Each gives a little more.', meaning_hi: 'हर कोई थोड़ा अधिक देगा।' },
  ],
};

function poll(over: Partial<SurveyDetailResponse> = {}): SurveyDetailResponse {
  return {
    survey_id: ID, pariwar_id: PARIWAR, title: 'Drives', body: 'Tell us.', title_hi: 'ड्राइव', body_hi: 'बताइए।', questions: [QUESTION], audience_scope: 'members-all', audience_scope_value: null,
    valid_from: at(-DAY), valid_until: at(7 * DAY), response_threshold: null, status: 'draft', display_state: 'draft', created_by_actor_id: PARIWAR,
    tone_signoff_content_hash: null, tone_signoff_reviewed_at: null, tone_signoff_reviewed_by: null, published_at: null, closed_at: null, created_at: at(-DAY), updated_at: at(-DAY),
    submission: 0, submitted_at: null, returned: null, approved_by_display: null, stopped: null, written_by_you: false, decision: null, can_write: true, can_act: false,
    ...over,
  };
}
const TRUSTEE = { can_write: false, can_act: true } as const;
const WAITING = { display_state: 'waiting', submission: 1, submitted_at: at(-1000) } as const;
const APPROVED = { status: 'published', published_at: at(-DAY), approved_by_display: 'Trustee One', submission: 1 } as const;
const OPEN = { ...APPROVED, display_state: 'open' } as const;
const ENDED = { ...APPROVED, display_state: 'expired', valid_from: at(-3 * DAY), valid_until: at(-DAY) } as const;
const decision = (over: Partial<SurveyDecision> = {}): SurveyDecision => ({
  decision_id: DECISION, option_ids: [B], other: null, reason: { text: 'Two is too few.', text_hi: 'दो बहुत कम है।' }, entered_by_display: 'Trustee One', entered_at: '2026-12-29T06:00:00.000Z',
  entered_by_you: false, approved_by_display: null, approved_at: null, ...over,
});
const results = (a: number, b: number, over: Partial<SurveyAggregateResponse> = {}): SurveyAggregateResponse => ({
  survey_id: ID, response_count: a + b, response_threshold: null, threshold_met: null, leading_option_ids: a + b === 0 ? [] : a > b ? [A] : b > a ? [B] : [A, B],
  questions: [{ question_id: QUESTION.question_id, type: 'single_choice', option_counts: [{ option_id: A, count: a }, { option_id: B, count: b }], answered_count: a + b }], ...over,
});

/** What the server holds now. */
let stored: SurveyDetailResponse[];
const change = (over: Partial<SurveyDetailResponse>) => {
  stored = stored.map((p, i) => (i === 0 ? { ...p, ...over } : p));
};
const refuse = (code: string, status = 409, now?: Partial<SurveyDetailResponse>) => () => {
  if (now) change(now);
  return Promise.reject(new ApiError(status, code, 'raw server text'));
};

beforeEach(() => {
  vi.clearAllMocks();
  stored = [poll()];
  mocks.listSurveys.mockImplementation(async (_p: string, state?: string) => ({
    items: stored.filter((p) => !state || p.display_state === state).map((p) => ({ ...p, can_write: undefined, can_act: undefined })), next_offset: null, can_write: stored[0]!.can_write, can_act: stored[0]!.can_act,
  }));
  mocks.getSurvey.mockImplementation(async (_p: string, id: string) => stored.find((p) => p.survey_id === id));
  mocks.getSurveyAggregate.mockImplementation(async () => results(3, 1));
  mocks.getSurveysWaiting.mockResolvedValue({ items: [] });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const button = (name: string) => screen.getByRole('button', { name });
const noButton = (name: string) => expect(screen.queryByRole('button', { name })).toBeNull();
async function openPoll(over: Partial<SurveyDetailResponse> = {}) {
  change(over);
  const user = userEvent.setup();
  renderWithClient(<SurveysPage pariwarId={PARIWAR} />);
  await user.click(await screen.findByRole('button', { name: 'Drives' }));
  const panel = await screen.findByTestId('survey-panel');
  return { user, panel };
}
const said = () => screen.getByTestId('survey-error').textContent;
const acts = () => mocks.actOnSurvey.mock.calls.map((c) => c[2] as unknown);

describe('the page and its list', () => {
  it('⭐ S1 and LBD-1 on the page; every poll with where it stands; the filter', async () => {
    stored = [poll({ ...ENDED, decision: decision({ approved_at: at(0), approved_by_display: 'T' }) }), poll({ ...OPEN, survey_id: B, title: 'Another' })];
    const user = userEvent.setup();
    renderWithClient(<SurveysPage pariwarId={PARIWAR} />);
    const list = await screen.findByTestId('surveys-list');
    await waitFor(() => expect(within(list).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['DrivesDecided', 'AnotherOpen']));
    expect(screen.getByRole('heading', { name: 'Polls' })).toBeTruthy();
    expect(screen.getByTestId('surveys-advisory-notice')).toHaveTextContent('It decides nothing. After it ends two trustees decide');
    await user.selectOptions(screen.getByTestId('survey-state-filter'), 'waiting');
    await waitFor(() => expect(mocks.listSurveys).toHaveBeenLastCalledWith(PARIWAR, 'waiting', undefined, 0));
    // ⛔ Not "No polls yet": there are two. `-740`: this filter has nothing to show.
    await waitFor(() => expect(within(screen.getByTestId('surveys-list')).queryAllByRole('listitem')).toEqual([]));
    expect(await screen.findByTestId('surveys-list-empty')).toHaveTextContent(/^No polls to show here\.$/);
    await user.selectOptions(screen.getByTestId('survey-state-filter'), '');
    await waitFor(() => expect(within(screen.getByTestId('surveys-list')).getAllByRole('listitem')).toHaveLength(2));
    stored = [];
    cleanup();
    mocks.listSurveys.mockResolvedValue({ items: [], next_offset: null, can_write: true, can_act: false });
    renderWithClient(<SurveysPage pariwarId={PARIWAR} />);
    expect(await screen.findByTestId('surveys-list-empty')).toHaveTextContent('No polls yet. Write the first one.');
  });

  it('⭐ a later page with nothing on it says so, ⛔ not "No polls yet" (`-740`)', async () => {
    mocks.listSurveys.mockImplementation(async (_p: string, _s?: string, _l?: number, offset = 0) => ({
      items: offset === 0 ? stored.map((p) => ({ ...p, can_write: undefined, can_act: undefined })) : [], next_offset: offset === 0 ? 20 : null, can_write: true, can_act: false,
    }));
    const user = userEvent.setup();
    renderWithClient(<SurveysPage pariwarId={PARIWAR} />);
    await screen.findByRole('button', { name: 'Drives' });
    expect(screen.queryByTestId('surveys-list-empty')).toBeNull();
    await user.click(button('Next'));
    expect(await screen.findByTestId('surveys-list-empty')).toHaveTextContent(/^No polls to show here\.$/);
  });

  it('⛔ offline, a filter was never asked: it says nothing about what there is', async () => {
    const user = userEvent.setup();
    renderWithClient(<SurveysPage pariwarId={PARIWAR} />);
    await screen.findByRole('button', { name: 'Drives' });
    onlineManager.setOnline(false);
    try {
      await user.selectOptions(screen.getByTestId('survey-state-filter'), 'waiting');
      await waitFor(() => expect(within(screen.getByTestId('surveys-list')).queryAllByRole('listitem')).toEqual([]));
      expect(mocks.listSurveys).toHaveBeenCalledTimes(1); // control: nothing was asked for the filter
      expect(screen.queryByTestId('surveys-list-empty')).toBeNull();
    } finally {
      onlineManager.setOnline(true);
    }
  });

  it('⭐⭐ a trustee sees no form for writing; a reader who is no trustee is told who acts (S15); somebody with neither key sees S18 only (AC 18)', async () => {
    change({ ...TRUSTEE });
    const first = renderWithClient(<SurveysPage pariwarId={PARIWAR} />);
    await screen.findByText('Draft', { selector: 'span' });
    expect(screen.queryByTestId('survey-new')).toBeNull();
    expect(screen.queryByText(/Only a trustee of this Pariwar can approve/)).toBeNull();
    await userEvent.setup().click(button('Drives'));
    expect(await screen.findByTestId('poll-preview-en')).toBeTruthy();
    expect(screen.queryByTestId('survey-editor')).toBeNull();
    noButton('Send for approval');
    first.unmount();

    change({ can_write: true, can_act: false });
    const second = renderWithClient(<SurveysPage pariwarId={PARIWAR} />);
    expect(await screen.findByText('Only a trustee of this Pariwar can approve a poll, stop it, or decide after it.')).toBeTruthy();
    second.unmount();

    mocks.listSurveys.mockRejectedValue(new ApiError(403, 'authz.forbidden', 'x'));
    renderWithClient(<SurveysPage pariwarId={PARIWAR} />);
    expect(await screen.findByText('Only the Pariwar Admin and the trustees of this Pariwar can open this page.')).toBeTruthy();
    expect(screen.queryByTestId('surveys-page')).toBeNull();
  });
});

describe('writing a poll (AC 1, 2)', () => {
  it('⭐⭐ "Type of poll" is asked first, neither is preselected, and the rest appears once one is picked; changing it keeps what was typed', async () => {
    const user = userEvent.setup();
    renderWithClient(<SurveysPage pariwarId={PARIWAR} />);
    await user.click(await screen.findByTestId('survey-new'));
    const types = within(screen.getByRole('group', { name: 'Type of poll' })).getAllByRole('radio') as HTMLInputElement[];
    expect(types.map((r) => [r.checked, r.closest('label')!.textContent])).toEqual([[false, 'Single choice: a member picks one'], [false, 'Multiple choice: a member can pick one or more']]);
    expect(screen.queryByTestId('survey-field-title')).toBeNull();
    expect(screen.queryByTestId('survey-save')).toBeNull();
    await user.click(types[0]!);
    for (const words of ['Never about a particular member, family or claim.', 'Usually up to four choices.', 'A trustee who did not write this poll must approve it.']) expect(screen.getByText(words)).toBeTruthy();
    expect(screen.getAllByLabelText('What it would mean for members and for families, in one line (English)')).toHaveLength(2);
    await user.type(screen.getByTestId('survey-choice-0-text'), 'Two');
    await user.click(types[1]!);
    expect(screen.getByTestId('survey-choice-0-text')).toHaveValue('Two');
    // ⛔ No audience, no written answer, no second question.
    expect(screen.queryByText(/audience|Written answer|Add question/i)).toBeNull();
  });

  it('⭐ a new poll is saved and stays open, with the focus on it; ⛔ an answer that comes after "Cancel" does not open it again', async () => {
    const user = userEvent.setup();
    let answer!: (v: unknown) => void;
    mocks.createSurvey.mockImplementation(() => new Promise((r) => (answer = r)));
    renderWithClient(<SurveysPage pariwarId={PARIWAR} />);
    const write = async () => {
      await user.click(await screen.findByTestId('survey-new'));
      await user.click(screen.getByTestId('survey-type-single_choice'));
      await user.type(screen.getByTestId('survey-field-valid-from'), '2027-01-05T10:00');
      await user.type(screen.getByTestId('survey-field-valid-until'), '2027-01-12T10:00');
      await user.click(button('Save draft'));
    };
    await write();
    await user.click(button('Cancel'));
    await act(async () => answer(poll()));
    expect(screen.queryByTestId('survey-panel')).toBeNull();

    await write();
    expect(button('Save draft')).toBeDisabled();
    await act(async () => answer(poll()));
    expect(await screen.findByRole('button', { name: 'Send for approval' })).toBeTruthy();
    await waitFor(() => expect(screen.getByTestId('survey-messages')).toHaveFocus());
    expect(mocks.createSurvey.mock.calls[1]![1]).toMatchObject({ title: null, questions: [], audience_scope: 'members-all' });
  });

  it('⭐⭐ Safari gives a clicked button`s focus to the part around it: after the act it still goes to where the poll says how it stands', async () => {
    const { user } = await openPoll();
    mocks.actOnSurvey.mockImplementation(async () => {
      change(WAITING);
      return stored[0];
    });
    const send = button('Send for approval');
    const part = send.closest<HTMLElement>('[tabindex="-1"]')!;
    // What a click does there: ⛔ the button, the nearest element around it that can hold the focus.
    send.addEventListener('click', () => part.focus());
    await user.click(send);
    await waitFor(() => expect(screen.getByTestId('survey-messages')).toHaveFocus());
    expect(screen.getByTestId('survey-state')).toHaveTextContent('Waiting for a trustee');
    expect(part.isConnected).toBe(true);
  });

  it('⭐⭐ sending saves first what was typed, then sends; with nothing typed it only sends', async () => {
    const { user } = await openPoll();
    const order: string[] = [];
    mocks.updateSurvey.mockImplementation(async (_p, _id, patch: { title: string }) => {
      order.push(`save ${patch.title}`);
      change({ title: patch.title, updated_at: at(0) });
      return stored[0];
    });
    mocks.actOnSurvey.mockImplementation(async () => {
      order.push('send');
      change(WAITING);
      return stored[0];
    });
    await user.type(screen.getByTestId('survey-field-title'), ' 2027');
    await user.click(button('Send for approval'));
    await waitFor(() => expect(screen.getByTestId('survey-state')).toHaveTextContent('Waiting for a trustee'));
    expect(order).toEqual(['save Drives 2027', 'send']);
    expect(screen.getByText('Waiting for a trustee to approve it. To change it, take it back first.')).toBeTruthy();
    expect(screen.queryByTestId('survey-editor')).toBeNull();
    // Taken back: the form is there again, and sending needs no save.
    mocks.actOnSurvey.mockImplementation(async (_p, _i, a: { act: string }) => {
      order.push(a.act);
      change(a.act === 'take-back' ? { display_state: 'draft', submitted_at: null } : WAITING);
      return stored[0];
    });
    await user.click(button('Take back to edit'));
    await user.click(await screen.findByRole('button', { name: 'Send for approval' }));
    await waitFor(() => expect(order.slice(2)).toEqual(['take-back', 'send']));
  });

  it('⭐⭐ a refused send keeps its words AND what was typed; a new press takes them back', async () => {
    const { user } = await openPoll();
    await user.clear(screen.getByTestId('survey-field-title-hi'));
    await user.type(screen.getByTestId('survey-field-body'), ' More.');
    mocks.updateSurvey.mockImplementation(async (_p, _i, patch: object) => ({ ...stored[0], ...patch }));
    mocks.actOnSurvey.mockImplementation(refuse('survey.bilingual_required', 422));
    await user.click(button('Send for approval'));
    await waitFor(() => expect(said()).toBe('Fill in the title and the description in English and in Hindi first.'));
    expect(screen.getByTestId('survey-field-body')).toHaveValue('Tell us. More.');
    mocks.actOnSurvey.mockImplementation(refuse('survey.end_passed'));
    await user.click(button('Send for approval'));
    await waitFor(() => expect(said()).toBe('The end date has passed. Set a new one before you send it.'));
  });

  it('⭐ the form says by itself what is missing, and sends nothing', async () => {
    const { user } = await openPoll();
    await user.clear(screen.getByTestId('survey-question-text-hi'));
    await user.click(screen.getByTestId('survey-save'));
    expect(said()).toContain('The question and every choice need text in English and in Hindi');
    expect(mocks.updateSurvey).not.toHaveBeenCalled();
  });

  it('⭐⭐ the open draft does not depend on the list: a filter that hides it leaves the form, and a save still CHANGES it', async () => {
    const { user } = await openPoll();
    await user.type(screen.getByTestId('survey-field-title'), '!');
    await user.selectOptions(screen.getByTestId('survey-state-filter'), 'open');
    await waitFor(() => expect(within(screen.getByTestId('surveys-list')).queryAllByRole('listitem')).toEqual([]));
    expect(screen.getByTestId('survey-field-title')).toHaveValue('Drives!');
    mocks.updateSurvey.mockImplementation(async (_p, _i, patch: object) => ({ ...stored[0], ...patch }));
    await user.click(screen.getByTestId('survey-save'));
    await waitFor(() => expect(mocks.updateSurvey).toHaveBeenCalledTimes(1));
    expect(mocks.createSurvey).not.toHaveBeenCalled();
  });

  it('⭐ sent back: the draft says by whom and why (S9)', async () => {
    await openPoll({ returned: { by_display: 'Trustee $& One', note: 'Say what three costs.', at: at(0) } });
    expect(screen.getByTestId('survey-returned')).toHaveTextContent('Sent back by Trustee $& One: Say what three costs.');
  });

  it('⭐⭐ a draft saved without a question has no type yet: its fields and Save are there, ⛔ not hidden until a type is picked again', async () => {
    const { user } = await openPoll({ questions: [] });
    expect(screen.getByTestId('survey-field-title')).toHaveValue('Drives');
    mocks.updateSurvey.mockImplementation(async (_p, _i, patch: { title: string }) => (change({ title: patch.title, updated_at: at(0) }), stored[0]));
    await user.type(screen.getByTestId('survey-field-title'), '!');
    await user.click(screen.getByTestId('survey-save'));
    await waitFor(() => expect(mocks.updateSurvey).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByTestId('survey-messages')).toHaveFocus()); // the focus is not dropped by a save
    // A question written with no type picked: it is the type that is asked for, ⛔ not the text that is there.
    await user.type(screen.getByTestId('survey-question-text'), 'How many?');
    await user.click(screen.getByTestId('survey-save'));
    expect(said()).toBe('Pick the type of poll first.');
    expect(mocks.updateSurvey).toHaveBeenCalledTimes(1); // the save above; ⛔ this one is not sent
  });

  it('⭐⭐ a discarded draft cannot be opened again, so it asks first; "Go back" keeps the draft (`-740`)', async () => {
    const { user } = await openPoll();
    const ask = 'Discard this draft? It cannot be opened again.';
    await user.click(button('Discard draft'));
    expect(screen.getByRole('group', { name: ask })).toHaveFocus();
    expect(mocks.actOnSurvey).not.toHaveBeenCalled();
    await user.click(button('Go back'));
    expect(screen.queryByRole('group', { name: ask })).toBeNull();
    await waitFor(() => expect(button('Discard draft')).toHaveFocus());
    expect(mocks.actOnSurvey).not.toHaveBeenCalled();
    mocks.actOnSurvey.mockImplementation(async () => (change({ status: 'closed', display_state: 'closed', closed_at: at(0) }), stored[0]));
    await user.click(button('Discard draft'));
    await user.click(within(screen.getByRole('group', { name: ask })).getByRole('button', { name: 'Discard draft' }));
    await waitFor(() => expect(screen.getByTestId('survey-state')).toHaveTextContent('Discarded'));
    expect(acts()).toEqual([{ act: 'close' }]);
  });

  it('⭐ the question goes when another person`s save changes the draft: it asks afresh about what is there now', async () => {
    const { user } = await openPoll();
    const ask = 'Discard this draft? It cannot be opened again.';
    await user.click(button('Discard draft'));
    change({ title: 'Saved by another person', updated_at: at(0) });
    await act(async () => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    await waitFor(() => expect(screen.queryByRole('group', { name: ask })).toBeNull());
    focusManager.setFocused(undefined);
    expect(button('Discard draft')).toBeEnabled();
    expect(mocks.actOnSurvey).not.toHaveBeenCalled();
  });

  it('⭐⭐ saved, and the read after it fails: the saved text stays in the form, the old one does not come back, and it is said', async () => {
    const { user } = await openPoll();
    mocks.updateSurvey.mockImplementation(async (_p, _i, patch: { title: string }) => ({ ...stored[0]!, title: patch.title, updated_at: at(0) }));
    mocks.getSurvey.mockRejectedValue(new ApiError(502, 'internal', 'x'));
    await user.type(screen.getByTestId('survey-field-title'), '!');
    await user.click(screen.getByTestId('survey-save'));
    expect(await screen.findByText('Could not load the polls. Try refreshing the page.')).toBeTruthy();
    expect(screen.getByTestId('survey-field-title')).toHaveValue('Drives!');
  });

  it('⭐ a draft with no title is named by where it stands, ⛔ not as a new poll', async () => {
    stored = [poll({ title: null, title_hi: null })];
    const user = userEvent.setup();
    renderWithClient(<SurveysPage pariwarId={PARIWAR} />);
    await user.click(await screen.findByRole('button', { name: ID }));
    expect(within(await screen.findByTestId('survey-panel')).getByRole('heading', { level: 2 })).toHaveTextContent('Draft');
  });

  it('⭐ a discarded draft was never shown to members: no result is read for it', async () => {
    await openPoll({ status: 'closed', display_state: 'closed', closed_at: at(0) });
    expect(screen.getByTestId('survey-state')).toHaveTextContent('Discarded');
    expect(mocks.getSurveyAggregate).not.toHaveBeenCalled();
    expect(screen.queryByTestId('survey-results')).toBeNull();
  });

  it('nothing is read of the result of a draft', async () => {
    await openPoll();
    expect(mocks.getSurveyAggregate).not.toHaveBeenCalled();
    expect(screen.queryByTestId('survey-results')).toBeNull();
  });
});

describe('a trustee answers a poll that waits (AC 2, 3)', () => {
  /** ⚠ These two name their dates in words, so the page's clock is held before them: with the real one they fail once the dates pass. */
  const before = () => vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2027-01-01T00:00:00.000Z'));

  it('⭐⭐ reads it in both languages, with its type and what each choice would mean; approves on the second press, naming what they read', async () => {
    before();
    const from = '2027-02-01T04:30:00.000Z';
    const { user } = await openPoll({ ...TRUSTEE, ...WAITING, submission: 3, valid_from: from, valid_until: '2027-02-08T04:30:00.000Z' });
    expect(screen.getByText('Single choice: a member picks one')).toBeTruthy();
    for (const words of ['Drives', 'Tell us.', 'How many drives?', 'Two', 'As now.', 'Each gives a little more.']) expect(screen.getByTestId('poll-preview-en')).toHaveTextContent(words);
    for (const words of ['ड्राइव', 'बताइए।', 'कितने ड्राइव?', 'दो', 'अभी जैसा।']) expect(screen.getByTestId('poll-preview-hi')).toHaveTextContent(words);
    expect(screen.getByText(/Check two things: each choice is something the Trust can really do, and nobody can be recognised in it\./)).toBeTruthy();
    noButton('Take back to edit');

    await user.click(button('Approve this poll'));
    const question = screen.getByRole('group', { name: 'Approve? Every member who has joined can vote from 1 Feb 2027, 10:00 am until 8 Feb 2027, 10:00 am. Nothing can be changed afterwards.' });
    expect(question).toHaveFocus();
    expect(mocks.actOnSurvey).not.toHaveBeenCalled();
    await user.click(button('Go back'));
    await waitFor(() => expect(button('Approve this poll')).toHaveFocus());

    await user.click(button('Approve this poll'));
    let answer!: () => void;
    mocks.actOnSurvey.mockImplementation(() => new Promise((r) => (answer = () => (change({ ...OPEN, submission: 3 }), r(stored[0])))));
    await user.type(screen.getByTestId('survey-send-back-note'), 'x'); // ⚠ with no note "Send it back" is closed anyway, and would prove nothing
    expect(button('Send it back')).toBeEnabled();
    await user.click(button('Yes, approve'));
    for (const name of ['Yes, approve', 'Go back', 'Send it back']) expect(button(name)).toBeDisabled(); // closed while saving
    await act(async () => answer());
    await waitFor(() => expect(screen.getByTestId('survey-state')).toHaveTextContent('Open'));
    expect(acts()).toEqual([{ act: 'approve', body: { submission: 3 } }]);
    // The part that held the focus is gone: it is where the poll says how it stands.
    await waitFor(() => expect(screen.getByTestId('survey-messages')).toHaveFocus());
    expect(screen.getByText('This poll is approved. Nothing in it can be changed, not even its dates.')).toBeTruthy();
  });

  it('⭐ when the start date has passed the question says "from now"', async () => {
    before();
    const { user } = await openPoll({ ...TRUSTEE, ...WAITING, valid_from: '2026-12-01T00:00:00.000Z', valid_until: '2027-02-08T04:30:00.000Z' });
    await user.click(button('Approve this poll'));
    expect(screen.getByRole('group', { name: 'Approve? Every member who has joined can vote from now until 8 Feb 2027, 10:00 am. Nothing can be changed afterwards.' })).toBeTruthy();
  });

  it('⭐ the end date has passed while it waited: ⛔ no Approve, the words say why, and it can still be sent back', async () => {
    await openPoll({ ...TRUSTEE, ...WAITING, valid_until: at(-1000) });
    noButton('Approve this poll');
    expect(screen.getByText('The end date has passed. Send it back so that the writer can set a new one.')).toBeTruthy();
    expect(screen.getByTestId('survey-send-back-note')).toBeTruthy();
  });

  it('⭐⭐ changed since they read it: refused, the new text is shown, the open question is gone, and the words stay (AC 3, 16)', async () => {
    const { user } = await openPoll({ ...TRUSTEE, ...WAITING });
    await user.click(button('Approve this poll'));
    mocks.actOnSurvey.mockImplementation(refuse('survey.invalid_state', 409, { submission: 2, title: 'Another text', updated_at: at(0) }));
    await user.click(button('Yes, approve'));
    await waitFor(() => expect(screen.getByTestId('poll-preview-en')).toHaveTextContent('Another text'));
    expect(said()).toBe('This poll has changed since you opened it. Look at it again.');
    noButton('Yes, approve');
    expect(button('Approve this poll')).toBeEnabled();
    await waitFor(() => expect(screen.getByTestId('survey-messages')).toHaveFocus());
    // The next answer names the text on screen now.
    await user.click(button('Approve this poll'));
    await user.click(button('Yes, approve'));
    expect(acts()).toEqual([{ act: 'approve', body: { submission: 1 } }, { act: 'approve', body: { submission: 2 } }]);
  });

  it('⭐ sends it back only with a note; one who wrote it can do neither, and is told why', async () => {
    const { user } = await openPoll({ ...TRUSTEE, ...WAITING });
    expect(button('Send it back')).toBeDisabled();
    await user.type(screen.getByLabelText('What should change? (the writer reads it)'), ' Say more. ');
    mocks.actOnSurvey.mockImplementation(async () => (change({ display_state: 'draft' }), stored[0]));
    await user.click(button('Send it back'));
    await waitFor(() => expect(screen.getByTestId('survey-state')).toHaveTextContent('Draft'));
    expect(acts()).toEqual([{ act: 'send-back', body: { submission: 1, note: 'Say more.' } }]);
    cleanup();
    await openPoll({ ...TRUSTEE, ...WAITING, written_by_you: true });
    expect(screen.getByText('A trustee who did not write this poll must approve it.')).toBeTruthy();
    noButton('Approve this poll');
    noButton('Send it back');
  });
});

describe('stopping a poll (AC 8)', () => {
  it('⭐⭐ asks once more, needs the mistake in words, and says what follows; a refusal while a decision waits keeps the note', async () => {
    const { user } = await openPoll({ ...TRUSTEE, ...OPEN });
    await user.click(button('Stop this poll because of a mistake'));
    expect(screen.getByRole('group', { name: 'Stop it for good? It leaves the app, its votes do not count, and no decision follows.' })).toHaveFocus();
    expect(button('Yes, stop it')).toBeDisabled();
    await user.type(screen.getByLabelText('What was the mistake? (staff only)'), 'A family can be recognised.');
    mocks.actOnSurvey.mockImplementation(refuse('survey.decision_waiting'));
    await user.click(button('Yes, stop it'));
    await waitFor(() => expect(said()).toBe('A decision is waiting. Withdraw it first.'));
    expect(screen.getByTestId('survey-stop-note')).toHaveValue('A family can be recognised.');
    mocks.actOnSurvey.mockImplementation(async () => (change({ status: 'closed', display_state: 'closed', stopped: { by_display: 'Trustee Two', note: 'A family can be recognised.' } }), stored[0]));
    await user.click(button('Yes, stop it'));
    await waitFor(() => expect(screen.getByTestId('survey-state')).toHaveTextContent('Stopped'));
    expect(screen.queryByTestId('survey-error')).toBeNull();
    expect(screen.getByText('Trustee Two: A family can be recognised.')).toBeTruthy();
    expect(screen.getByText('This poll was stopped or discarded. It cannot be opened again. To ask again, write a new one.')).toBeTruthy();
  });

  it('nobody but a trustee is offered it, and nobody once the poll is decided', async () => {
    await openPoll({ ...OPEN });
    noButton('Stop this poll because of a mistake');
    cleanup();
    await openPoll({ ...TRUSTEE, ...ENDED, decision: decision({ approved_at: at(0), approved_by_display: 'Trustee Two' }) });
    noButton('Stop this poll because of a mistake');
  });
});

describe('two trustees decide (AC 9, 10)', () => {
  const REASON = 'This is not the choice with the most votes. Say why in one sentence; every member can read it, so name nobody (English)';
  const pickMode = async (user: ReturnType<typeof userEvent.setup>, name: string) => user.click(screen.getByRole('radio', { name }));

  it('⭐⭐ the reason is asked for exactly when no picked choice has the most votes, and is sent only then', async () => {
    const { user } = await openPoll({ ...TRUSTEE, ...ENDED });
    await waitFor(() => expect(screen.getByTestId('survey-results')).toHaveTextContent('3 (75%)'));
    expect(screen.getByText(/^Members will read it\. It changes nothing by itself/)).toBeTruthy();
    expect(button('Send to a second trustee')).toBeDisabled();
    await pickMode(user, 'One of the choices');
    expect(screen.queryByLabelText(REASON)).toBeNull();
    await user.click(screen.getByRole('radio', { name: 'Two' }));
    expect(screen.queryByLabelText(REASON)).toBeNull();
    await user.click(screen.getByRole('radio', { name: 'Three' })); // single choice: it moves
    expect(button('Send to a second trustee')).toBeDisabled(); // the reason is owed and blank
    await user.type(screen.getByLabelText(REASON), 'Too few.');
    await user.type(screen.getByLabelText(REASON.replace('(English)', '(Hindi)')), 'कम है।');
    mocks.actOnSurvey.mockImplementation(async () => (change({ decision: decision({ entered_by_you: true }) }), stored[0]));
    await user.click(button('Send to a second trustee'));
    await waitFor(() => expect(screen.getByText('Waiting for a second trustee. Entered by Trustee One on 29 Dec 2026.', { selector: 'p' })).toBeTruthy());
    // Spoken too: it is inside the live region that says where the poll stands.
    expect(screen.getByTestId('survey-state')).toHaveTextContent('Waiting for a second trustee. Entered by Trustee One on 29 Dec 2026.');
    expect(acts()).toEqual([{ act: 'decisions', body: { option_ids: [B], other: null, reason: { text: 'Too few.', text_hi: 'कम है।' } } }]);
    await waitFor(() => expect(screen.getByTestId('survey-messages')).toHaveFocus());
  });

  it('⭐ a multiple-choice poll: check boxes; the leader among several needs no reason; "something else" does', async () => {
    const { user } = await openPoll({ ...TRUSTEE, ...ENDED, questions: [{ ...QUESTION, type: 'multi_choice' }] });
    await waitFor(() => expect(screen.getByTestId('survey-results')).toHaveTextContent('3 (75%)'));
    await pickMode(user, 'One of the choices');
    await user.click(screen.getByRole('checkbox', { name: 'Three' }));
    expect(screen.getByLabelText(REASON)).toBeTruthy();
    await user.click(screen.getByRole('checkbox', { name: 'Two' }));
    expect(screen.queryByLabelText(REASON)).toBeNull();
    await pickMode(user, 'Something else');
    expect(button('Send to a second trustee')).toBeDisabled();
    await user.type(screen.getByLabelText('Your decision in one sentence (English)'), 'We wait.');
    await user.type(screen.getByLabelText('Your decision in one sentence (Hindi)'), 'हम रुकेंगे।');
    await user.type(screen.getByLabelText(REASON), 'x');
    await user.type(screen.getByLabelText(REASON.replace('(English)', '(Hindi)')), 'य');
    mocks.actOnSurvey.mockImplementation(() => new Promise(() => undefined));
    await user.click(button('Send to a second trustee'));
    expect(acts()).toEqual([{ act: 'decisions', body: { option_ids: null, other: { text: 'We wait.', text_hi: 'हम रुकेंगे।' }, reason: { text: 'x', text_hi: 'य' } } }]);
  });

  it('⭐⭐ the page held old votes: refused, the result is read again, the reason is asked for, and what was picked stays (Task 7.4)', async () => {
    mocks.getSurveyAggregate.mockImplementation(async () => results(1, 3));
    const { user } = await openPoll({ ...TRUSTEE, ...ENDED });
    await waitFor(() => expect(screen.getByTestId('survey-results')).toHaveTextContent('1 (25%)'));
    await pickMode(user, 'One of the choices');
    await user.click(screen.getByRole('radio', { name: 'Three' }));
    expect(screen.queryByLabelText(REASON)).toBeNull();
    mocks.getSurveyAggregate.mockImplementation(async () => results(5, 3));
    mocks.actOnSurvey.mockImplementation(refuse('survey.reason_required'));
    await user.click(button('Send to a second trustee'));
    expect(await screen.findByLabelText(REASON)).toBeTruthy();
    expect(said()).toBe('Say why, in English and in Hindi: this is not the choice with the most votes.');
    expect(screen.getByRole('radio', { name: 'Three' })).toBeChecked();
  });

  it('⭐⭐ the second trustee reads the decision with its reason, and approves on the second press; any trustee can withdraw it', async () => {
    const { user } = await openPoll({ ...TRUSTEE, ...ENDED, decision: decision() });
    const text = screen.getByTestId('poll-decision-text');
    for (const words of ['Three', 'तीन', 'This is not the choice with the most votes. The reason:', 'Two is too few.', 'दो बहुत कम है।']) expect(text).toHaveTextContent(words);
    expect(button('Withdraw it')).toBeEnabled();
    await user.click(button('Approve this decision'));
    expect(screen.getByRole('group', { name: 'Approve? Members see it at once, and it cannot be changed.' })).toHaveFocus();
    mocks.actOnSurvey.mockImplementation(async () => (change({ decision: decision({ approved_by_display: 'Trustee Two', approved_at: '2026-12-30T06:00:00.000Z' }) }), stored[0]));
    await user.click(button('Yes, approve'));
    await waitFor(() => expect(screen.getByTestId('survey-state')).toHaveTextContent('Decided'));
    expect(screen.getByText('Entered by Trustee One, approved by Trustee Two, 30 Dec 2026')).toBeTruthy();
    noButton('Withdraw it');
    expect(acts()).toEqual([{ act: 'approve-decision', decisionId: DECISION }]);
  });

  it('⭐ the one who entered it cannot approve it, and may withdraw it; the form is there again', async () => {
    const { user } = await openPoll({ ...TRUSTEE, ...ENDED, decision: decision({ entered_by_you: true }) });
    expect(screen.getByText('Another trustee must approve this. You cannot approve what you entered yourself.')).toBeTruthy();
    noButton('Approve this decision');
    mocks.actOnSurvey.mockImplementation(async () => (change({ decision: null }), stored[0]));
    await user.click(button('Withdraw it'));
    expect(await screen.findByRole('button', { name: 'Send to a second trustee' })).toBeTruthy();
    expect(acts()).toEqual([{ act: 'withdraw-decision', decisionId: DECISION }]);
    // `-740`: said where the poll says how it stands.
    expect(screen.getByTestId('survey-state')).toHaveTextContent('Ended, not decidedThe decision has been withdrawn.');
  });

  it('⭐ a refused withdrawal says the refusal, ⛔ not that it was withdrawn', async () => {
    const { user } = await openPoll({ ...TRUSTEE, ...ENDED, decision: decision() });
    mocks.actOnSurvey.mockImplementation(refuse('survey.decided'));
    await user.click(button('Withdraw it'));
    await waitFor(() => expect(said()).toBe('This poll has been decided. It can no longer be stopped.'));
    expect(screen.getByTestId('survey-state')).not.toHaveTextContent('withdrawn');
  });

  it('⭐ the line goes once another decision waits', async () => {
    const { user } = await openPoll({ ...TRUSTEE, ...ENDED, decision: decision() });
    const second = 'dddd2222-2222-4222-8222-222222222222';
    mocks.actOnSurvey.mockImplementation(async () => (change({ decision: decision({ decision_id: second }) }), stored[0]));
    await user.click(button('Withdraw it'));
    await waitFor(() => expect(mocks.getSurvey).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(button('Withdraw it')).toBeEnabled());
    expect(screen.getByTestId('survey-state')).not.toHaveTextContent('withdrawn');
  });

  it('⭐ the line goes once another decision has been approved', async () => {
    const { user } = await openPoll({ ...TRUSTEE, ...ENDED, decision: decision() });
    const second = 'dddd2222-2222-4222-8222-222222222222';
    mocks.actOnSurvey.mockImplementation(async () => (change({ decision: decision({ decision_id: second, approved_at: at(0), approved_by_display: 'Ravi' }) }), stored[0]));
    await user.click(button('Withdraw it'));
    await waitFor(() => expect(screen.getByTestId('survey-state')).toHaveTextContent('Decided'));
    expect(screen.getByTestId('survey-state')).not.toHaveTextContent('withdrawn');
  });

  it('the first trustee has left: said, and it can be withdrawn; a writer reads the decision without buttons', async () => {
    const { user } = await openPoll({ ...TRUSTEE, ...ENDED, decision: decision() });
    mocks.actOnSurvey.mockImplementation(refuse('survey.first_trustee_left'));
    await user.click(button('Approve this decision'));
    await user.click(button('Yes, approve'));
    await waitFor(() => expect(said()).toBe('The person who entered this is no longer a trustee of this Pariwar. Withdraw it and enter it again.'));
    expect(button('Withdraw it')).toBeEnabled();
    cleanup();
    await openPoll({ ...ENDED, can_write: true, can_act: false, decision: decision() });
    expect(screen.getByTestId('poll-decision-text')).toHaveTextContent('Three');
    noButton('Approve this decision');
    noButton('Withdraw it');
  });

  it('⭐ a trustee whose role was taken away: S15, and the buttons go when the page is read again', async () => {
    const { user } = await openPoll({ ...TRUSTEE, ...ENDED, decision: decision() });
    mocks.actOnSurvey.mockImplementation(refuse('authz.forbidden', 403, { can_act: false, can_write: true }));
    await user.click(button('Withdraw it'));
    await waitFor(() => noButton('Withdraw it'));
    expect(said()).toBe('Only a trustee of this Pariwar can approve a poll, stop it, or decide after it.');
    await waitFor(() => expect(screen.getByTestId('survey-messages')).toHaveFocus());
  });

  it('⭐ the answer was lost: the page says that nobody knows, and shows what is there now', async () => {
    const { user } = await openPoll({ ...TRUSTEE, ...ENDED, decision: decision() });
    mocks.actOnSurvey.mockImplementation(async () => {
      change({ decision: null });
      throw new TypeError('Failed to fetch');
    });
    await user.click(button('Withdraw it'));
    expect(await screen.findByRole('button', { name: 'Send to a second trustee' })).toBeTruthy();
    expect(said()).toContain('we do not know whether this was saved');
  });
});

describe('the results and the PII shield', () => {
  it('⭐ counts of votes with every choice, also with 0; what they mean, in words (LBD-1, LBD-3)', async () => {
    mocks.getSurveyAggregate.mockImplementation(async () => results(4, 0, { response_threshold: 3, threshold_met: true }));
    await openPoll({ ...OPEN });
    await screen.findByTestId('survey-results');
    expect(screen.getByTestId(`survey-option-${A}-count`)).toHaveTextContent('4 (100%)');
    expect(screen.getByTestId(`survey-option-${B}-count`)).toHaveTextContent('0 (0%)');
    expect(screen.getByTestId('survey-threshold-label')).toHaveTextContent('4 votes: the 3 hoped for have been reached. This only shows how many took part.');
    expect(screen.getByTestId('survey-aggregate-note')).toHaveTextContent('These are counts of votes. No screen shows how a particular member voted.');
    cleanup();
    mocks.getSurveyAggregate.mockImplementation(async () => results(0, 0));
    await openPoll({ ...OPEN });
    expect(await screen.findByTestId('survey-no-responses')).toHaveTextContent('Nobody has voted yet.');
  });

  it('⭐ the written answers of an old poll: read only when the writer asks (the read is audited), said to be nobody`s; ⛔ not offered to a trustee', async () => {
    const TEXT = '00000000-0000-4000-8000-0000000000f1';
    const old = { ...OPEN, approved_by_display: null, questions: [{ question_id: TEXT, question_text: 'Anything else?', question_text_hi: 'और कुछ?', type: 'free_text' as const }] };
    mocks.getSurveyAggregate.mockImplementation(async () => results(0, 0, { response_count: 2, questions: [{ question_id: TEXT, type: 'free_text', option_counts: [], answered_count: 2 }] }));
    mocks.listSurveyFreeText.mockResolvedValue({ items: [{ answer_text: 'please give more notice', submitted_at: at(0) }], next_offset: null });
    const { user, panel } = await openPoll(old);
    await screen.findByTestId('survey-results');
    expect(mocks.listSurveyFreeText).not.toHaveBeenCalled();
    await user.click(button('Show written answers'));
    expect(await screen.findByText('please give more notice')).toBeTruthy();
    expect(screen.getByTestId('survey-anonymity-note')).toHaveTextContent('no way to see how a particular member answered');
    expect(screen.getByTestId('survey-export-note')).toHaveTextContent('cannot be exported');
    expect(panel.innerHTML).not.toContain('member_id');
    cleanup();
    await openPoll({ ...old, ...TRUSTEE });
    await screen.findByTestId('survey-results');
    noButton('Show written answers');
  });
});
