// Story 13.9 (AC13, I19) — the "did not ask for a registration" notice: one press for the typed name and the number, whose each is, and every way it is
// refused; the worker's panel in place; nothing of it left behind.

import { QueryClientProvider } from '@tanstack/react-query';
import { FieldWorkerNoticeItem } from '@twt/contracts';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const navigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  Link: (p: { children: ReactNode; to: string }) => <a href={p.to}>{p.children}</a>,
  useNavigate: () => navigate,
}));
const showRefusedRegistrationPerson = vi.fn();
const getFieldWorkerIdentity = vi.fn();
const listFieldWorkerNotices = vi.fn();
vi.mock('../src/api/client.js', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  showRefusedRegistrationPerson: (...a: unknown[]) => showRefusedRegistrationPerson(...a),
  getFieldWorkerIdentity: (...a: unknown[]) => getFieldWorkerIdentity(...a),
  listFieldWorkerNotices: (...a: unknown[]) => listFieldWorkerNotices(...a),
  markFieldWorkerNoticesSeen: () => Promise.resolve(undefined),
}));

const { NoticeList } = await import('../src/modules/field-workers/NoticeList.js');
const { ApiError } = await import('../src/api/client.js');
const { createQueryClient } = await import('../src/api/hooks.js');

const P = '11111111-1111-4111-8111-111111111111';
const NOTICE = '00000000-0000-4000-8000-0000000000b1';
const WORKER = '00000000-0000-4000-8000-000000000001';
// Parsed by the contract: a kind the contract lacked would fail an officer's WHOLE page.
const notice = FieldWorkerNoticeItem.parse({
  notice_id: NOTICE,
  kind: 'registration_not_recognised',
  field_worker_id: WORKER,
  move_request_id: null,
  from_district: 'Patna',
  to_district: 'Patna',
  refusal_reason: null,
  created_at: '2026-12-29T06:00:00.000Z',
  seen_at: '2026-12-29T07:00:00.000Z',
});
const KEPT = { status: 'kept', typedName: 'Asha Devi', mobile: '+919812345678' };

let client: ReturnType<typeof createQueryClient>;
async function shown(): Promise<HTMLElement> {
  client = createQueryClient();
  render(
    <QueryClientProvider client={client}>
      <NoticeList pariwarId={P} />
    </QueryClientProvider>,
  );
  return screen.findByTestId('fw-notice');
}
const person = () => screen.getByTestId('fw-notice-person');
const answer = () => screen.getByTestId('fw-notice-person-answer');

beforeEach(() => {
  for (const f of [navigate, showRefusedRegistrationPerson, getFieldWorkerIdentity, listFieldWorkerNotices]) f.mockReset();
  listFieldWorkerNotices.mockResolvedValue({ items: [notice], next_cursor: null });
});

describe('the notice of a refused registration', () => {
  it('says what happened and names nobody; no request to view; nothing is fetched until a press', async () => {
    const item = await shown();
    expect(item).toHaveTextContent('A person said they did not ask for a registration this field worker started. District: Patna.');
    expect(within(item).queryByTestId('fw-notice-view')).toBeNull();
    expect(showRefusedRegistrationPerson).not.toHaveBeenCalled();
    expect(getFieldWorkerIdentity).not.toHaveBeenCalled();
  });

  it('one press: the name the WORKER typed and the number of the person who said it, never as one person; Hide takes both away; no cache holds them', async () => {
    showRefusedRegistrationPerson.mockResolvedValue(KEPT);
    await shown();
    person().focus();
    fireEvent.click(person());
    expect(await screen.findByText('Name the worker typed: Asha Devi')).toBeInTheDocument();
    expect(screen.getByText('Mobile number of the person who said this: +919812345678')).toBeInTheDocument();
    expect(answer()).toHaveAttribute('role', 'status');
    expect(answer()).not.toHaveTextContent(/Asha Devi (said|did)/);
    expect(showRefusedRegistrationPerson.mock.calls).toEqual([[P, NOTICE]]);
    expect(person()).toHaveAttribute('aria-expanded', 'true');
    expect(JSON.stringify(client.getQueryCache().getAll().map((q) => q.state.data))).not.toContain('9812345678');
    fireEvent.click(person());
    expect(answer()).toBeEmptyDOMElement();
    expect(document.activeElement).toBe(person());
  });

  it.each([
    [{ ...KEPT, typedName: null }, 'The name was already deleted.'],
    [{ status: 'no_longer_kept' }, 'The name and number are no longer kept.'],
  ])('%o says: %s', async (response, words) => {
    showRefusedRegistrationPerson.mockResolvedValue(response);
    await shown();
    fireEvent.click(person());
    expect(await screen.findByText(words)).toBeInTheDocument();
  });

  it.each([
    [403, 'registration_draft.refusal_not_allowed', 'You no longer have the role needed to see this.'],
    [404, 'registration_draft.refusal_not_found', 'This notice is no longer here. Reload the page.'],
    [500, 'registration_draft.unreadable', 'The name and number cannot be read. Tell the maintainer.'],
    [503, 'registration_draft.decrypt_unavailable', 'The key service is unavailable just now. Try again shortly.'],
  ])('a %i %s says so, and it can be pressed again', async (status, code, words) => {
    showRefusedRegistrationPerson.mockRejectedValueOnce(new ApiError(status, code, 'x')).mockResolvedValueOnce(KEPT);
    await shown();
    fireEvent.click(person());
    expect(await screen.findByText(words)).toBeInTheDocument();
    fireEvent.click(person());
    expect(await screen.findByText('Name the worker typed: Asha Devi')).toBeInTheDocument();
  });

  it('a session that has ended goes to sign-in and comes back to this page', async () => {
    showRefusedRegistrationPerson.mockRejectedValue(new ApiError(401, 'auth.session_required', 'x'));
    await shown();
    fireEvent.click(person());
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: '/login', search: { next: `/p/${P}/field-workers/requests` } }));
  });

  it('an answer that comes after the tab was hidden is dropped, and one on screen is taken away', async () => {
    let arrive!: (v: unknown) => void;
    showRefusedRegistrationPerson.mockReturnValueOnce(new Promise((r) => (arrive = r))).mockResolvedValueOnce(KEPT);
    await shown();
    fireEvent.click(person());
    const visible = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    fireEvent(document, new Event('visibilitychange'));
    await act(async () => arrive(KEPT));
    expect(answer()).toBeEmptyDOMElement();
    visible.mockReturnValue('visible');
    fireEvent.click(person());
    await screen.findByText('Name the worker typed: Asha Devi');
    visible.mockReturnValue('hidden');
    fireEvent(document, new Event('visibilitychange'));
    expect(answer()).toBeEmptyDOMElement();
    visible.mockRestore();
  });

  it('View worker opens their audited panel in place; Close gives focus back; one who has moved since is said to have', async () => {
    getFieldWorkerIdentity.mockRejectedValue(new ApiError(403, 'authz.forbidden', 'x'));
    await shown();
    const view = screen.getByTestId('fw-notice-worker');
    expect(view).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(view);
    expect(getFieldWorkerIdentity).toHaveBeenCalledWith(P, WORKER);
    expect(await screen.findByText('This worker is no longer in your district.')).toBeInTheDocument();
    expect(document.getElementById(view.getAttribute('aria-controls')!)).toContainElement(screen.getByTestId('fw-detail'));
    fireEvent.click(screen.getByTestId('fw-detail-close'));
    expect(screen.queryByTestId('fw-detail')).toBeNull();
    expect(document.activeElement).toBe(view);
  });
});
