// NewsPage component/interaction tests (Story 10.5, Task 7). The api-client module is mocked so the
// list renders, the status filter + editor work, and the workflow actions surface server errors with a
// resolution path. Exercises the real hooks + ErrorBanner + derivation.

import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { NewsPostResponse } from '@twt/contracts';
import { ApiError, listNewsPosts, publishNewsPost, updateNewsDraft, createNewsDraft } from '../src/api/client.js';
import { NewsPage } from '../src/modules/news-blog/NewsPage.js';
import { renderWithClient } from './_helpers.js';

const PARIWAR = '11111111-1111-1111-1111-111111111111';

function post(overrides: Partial<NewsPostResponse>): NewsPostResponse {
  return {
    post_id: '22222222-2222-2222-2222-222222222222',
    pariwar_id: PARIWAR,
    title: 'Hello',
    body_markdown: 'body',
    title_hi: 'श',
    body_markdown_hi: 'ब',
    audience_scope: 'members-all',
    audience_scope_value: null,
    channels: ['push'],
    scheduled_publish_at: null,
    status: 'draft',
    author_actor_id: '33333333-3333-3333-3333-333333333333',
    reviewer_actor_id: null,
    tone_signoff_content_hash: null,
    tone_signoff_reviewed_at: null,
    published_at: null,
    created_at: '2026-08-01T00:00:00.000Z',
    updated_at: '2026-08-01T00:00:00.000Z',
    ...overrides,
  } as NewsPostResponse;
}

const DRAFT = post({ post_id: 'aaaa1111-1111-1111-1111-111111111111', title: 'A draft', status: 'draft' });
const SUBMITTED = post({ post_id: 'bbbb2222-2222-2222-2222-222222222222', title: 'Second post', status: 'submitted' });

vi.mock('../src/api/client.js', () => {
  class ApiError extends Error {
    public constructor(
      public readonly status: number,
      public readonly code: string,
      message: string,
    ) {
      super(message);
      this.name = 'ApiError';
    }
    public get isUnauthorized(): boolean {
      return this.status === 401;
    }
  }
  return {
    ApiError,
    listNewsPosts: vi.fn(async () => ({ items: [DRAFT, SUBMITTED], next_offset: null })),
    getNewsPost: vi.fn(async () => DRAFT),
    createNewsDraft: vi.fn(),
    updateNewsDraft: vi.fn(),
    submitNewsPost: vi.fn(async () => {
      throw new ApiError(403, 'news.author_is_reviewer', 'The author cannot be the reviewer');
    }),
    approveNewsPost: vi.fn(async () => {
      throw new ApiError(409, 'tone_review.required', 'Tone-review sign-off required');
    }),
    scheduleNewsPost: vi.fn(),
    publishNewsPost: vi.fn(),
  };
});

describe('NewsPage', () => {
  it('renders the status-filtered post list', async () => {
    renderWithClient(<NewsPage pariwarId={PARIWAR} />);
    expect(await screen.findByText('A draft')).toBeInTheDocument();
    expect(screen.getByText('Second post')).toBeInTheDocument();
    // the draft shows the Draft status chip
    expect(screen.getByTestId(`news-status-${DRAFT.post_id}`)).toHaveTextContent('Draft');
  });

  it('selecting a draft shows the editor + a submit affordance (author≠reviewer 403 surfaced)', async () => {
    const user = userEvent.setup();
    renderWithClient(<NewsPage pariwarId={PARIWAR} />);
    await user.click(await screen.findByTestId(`news-item-${DRAFT.post_id}`));

    // reviewer input + submit button appear for a draft
    const reviewerInput = await screen.findByPlaceholderText('reviewer user id');
    await user.type(reviewerInput, DRAFT.author_actor_id); // same as author → server 403
    await user.click(screen.getByTestId('news-submit'));

    const banner = await screen.findByTestId('news-error');
    expect(banner).toHaveAttribute('data-code', 'news.author_is_reviewer');
    expect(banner).toHaveTextContent(/different admin/i);
  });

  it('selecting a submitted post surfaces the approve action + the tone-review 409 guidance', async () => {
    const user = userEvent.setup();
    renderWithClient(<NewsPage pariwarId={PARIWAR} />);
    await user.click(await screen.findByTestId(`news-item-${SUBMITTED.post_id}`));

    const approve = await screen.findByTestId('news-approve');
    await user.click(approve);

    await waitFor(() => {
      const banner = screen.getByTestId('news-error');
      expect(banner).toHaveAttribute('data-code', 'tone_review.required');
    });
  });
});

// ── Story 10.31 (AC 13) ─────────────────────────────────────────────────────────────────────────────────────────────
describe('NewsPage — one notification box, and what is said when nobody knows', () => {
  const W1 = 'Send members an app notification';
  const W2 = 'A public post appears on the website. No member is notified.';
  const W3 = 'The app has no page for news yet. Members read only the notification: the title and about the first 240 characters.';
  const W4 = 'Write announcements for members. A different admin reviews every post before it can be published.';
  const W5 = 'We do not know whether this was saved. Refresh the page and look at the post before you try again.';

  beforeEach(() => {
    vi.mocked(updateNewsDraft).mockReset();
    vi.mocked(createNewsDraft).mockReset();
    vi.mocked(publishNewsPost).mockReset();
  });
  const box = () => screen.queryByRole('checkbox', { name: W1 });
  const audience = () => within(screen.getByTestId('news-audience-field')).getByRole('combobox');
  /** The page with these posts, and the first one opened. */
  async function open(...posts: NewsPostResponse[]) {
    vi.mocked(listNewsPosts).mockResolvedValue({ items: posts, next_offset: null });
    const user = userEvent.setup();
    renderWithClient(<NewsPage pariwarId={PARIWAR} />);
    if (posts[0]) await user.click(await screen.findByTestId(`news-item-${posts[0].post_id}`));
    return user;
  }
  const savedChannels = () => vi.mocked(updateNewsDraft).mock.calls.at(-1)![2].channels;

  it('a new post: one box, ticked, under its heading, with what members will read; the approved introduction', async () => {
    await open();
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    expect(box()).toBeChecked();
    expect(box()).toHaveAccessibleDescription(W3);
    expect(screen.getByText('Notification', { selector: 'legend' })).toBeInTheDocument();
    expect(screen.getByText(W4)).toBeInTheDocument();
    expect(screen.queryByText(W2)).toBeNull();
  });

  it('⭐ a public post: no box, and nothing is asked for; back to all members, it is ticked again', async () => {
    const user = await open(DRAFT);
    vi.mocked(updateNewsDraft).mockImplementation(async (_p, _id, patch) => post({ ...DRAFT, audience_scope: patch.audience_scope!, channels: patch.channels! }));
    await user.selectOptions(audience(), 'public');
    expect(box()).toBeNull();
    expect(screen.getByText(W2)).toBeInTheDocument();
    expect(screen.queryByText(W3)).toBeNull();
    await user.click(screen.getByTestId('news-save'));
    await waitFor(() => expect(savedChannels()).toEqual([]));
    await user.selectOptions(audience(), 'members-all');
    expect(box()).toBeChecked();
  });

  it('⭐ a public draft saved with an empty list and opened later: changed to all members, the box is ticked', async () => {
    const user = await open(post({ ...DRAFT, audience_scope: 'public', channels: [] }));
    await user.selectOptions(audience(), 'members-all');
    expect(box()).toBeChecked();
  });

  it('⭐ a draft for all members saved without the tick stays without it', async () => {
    await open(post({ ...DRAFT, channels: [] }));
    expect(box()).not.toBeChecked();
  });

  it.each<[NewsPostResponse['channels'], string[]]>([
    [['push', 'sms'], ['push']],
    [['whatsapp', 'telegram'], []],
  ])('⭐ an old draft with %j is saved with %j', async (had, sent) => {
    const old = post({ ...DRAFT, channels: had });
    const user = await open(old);
    vi.mocked(updateNewsDraft).mockResolvedValue(old);
    await user.click(screen.getByTestId('news-save'));
    await waitFor(() => expect(savedChannels()).toEqual(sent));
  });

  it('the box is what is sent', async () => {
    const user = await open(DRAFT);
    vi.mocked(updateNewsDraft).mockResolvedValue(DRAFT);
    await user.click(box()!);
    await user.click(screen.getByTestId('news-save'));
    await waitFor(() => expect(savedChannels()).toEqual([]));
  });

  const offered = () => within(audience()).getAllByRole('option').map((o) => o.textContent);
  it('⭐ three audiences are offered; an old draft for a role still shows its own, and can be changed', async () => {
    const user = await open(post({ ...DRAFT, audience_scope: 'role', audience_scope_value: 'x' }));
    expect(audience()).toHaveValue('role');
    expect(offered()).toEqual(['public', 'members-all', 'state', 'role']);
    await user.click(screen.getByTestId('news-new'));
    expect(offered()).toEqual(['public', 'members-all', 'state']);
  });

  it('⭐⭐ nobody knows whether it was saved: W5 is the ONLY text in the box, ⛔ not "send the same request again", also after an earlier refusal', async () => {
    const approved = post({ post_id: 'cccc3333-3333-3333-3333-333333333333', title: 'Approved one', status: 'approved' });
    const user = await open(SUBMITTED, approved);
    await user.click(screen.getByTestId('news-approve'));
    await waitFor(() => expect(screen.getByTestId('news-error')).toHaveAttribute('data-code', 'tone_review.required'));

    vi.mocked(publishNewsPost).mockRejectedValue(new ApiError(503, 'news.outcome_unknown', 'The server could not confirm whether the change was saved — send the same request again'));
    await user.click(screen.getByTestId(`news-item-${approved.post_id}`));
    await user.click(screen.getByTestId('news-publish'));
    await waitFor(() => expect(screen.getByTestId('news-error')).toHaveAttribute('data-code', 'news.outcome_unknown'));
    expect(screen.getByTestId('news-error').textContent).toBe(W5);
  });

  it('a press that succeeds takes an older refusal away', async () => {
    const user = await open(SUBMITTED, DRAFT);
    await user.click(screen.getByTestId('news-approve'));
    await screen.findByTestId('news-error');
    vi.mocked(updateNewsDraft).mockResolvedValue(DRAFT);
    await user.click(screen.getByTestId(`news-item-${DRAFT.post_id}`));
    await user.click(screen.getByTestId('news-save'));
    await waitFor(() => expect(screen.queryByTestId('news-error')).toBeNull());
  });
});
