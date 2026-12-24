// Story 6.22d — review finding 6.22d-CR1-P2: the fraud register's cards link to `/p/$pariwarId/members?member=<id>`, so the member
// page OPENS that member: the exact-id search runs ONCE on mount (the endpoint's own permission and audit apply) and the member is
// selected. Without the parameter the page waits for a typed search, as before.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const PARIWAR = '44444444-4444-4444-8444-444444444444';
const MEMBER = 'b1000000-0000-4000-8000-000000000001';

const searchMembers = vi.fn<(p: string, b: unknown) => Promise<{ results: unknown[] }>>(async () => ({ results: [] }));
const getMemberValidity = vi.fn<(p: string, m: string) => Promise<never>>(async () => {
  throw new Error('not under test');
});
vi.mock('../src/api/client.js', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  const never = () => new Promise(() => undefined);
  return {
    ...actual,
    searchMembers: (p: string, b: unknown) => searchMembers(p, b),
    getMemberValidity: (p: string, m: string) => getMemberValidity(p, m),
    getModerationHistory: never,
    getModerationReasonCodes: never,
    getModerationRationale: never,
  };
});

const { MemberSearchPage } = await import('../src/modules/member-status/MemberSearchPage.js');

function renderPage(el: ReactElement): void {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(<QueryClientProvider client={qc}>{el}</QueryClientProvider>);
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('6.22d-CR1-P2 — the member page opens a member from `?member=`', () => {
  it('runs the exact-id search ONCE and loads that member ONLY when the search returns it', async () => {
    searchMembers.mockResolvedValueOnce({ results: [{ memberId: MEMBER, pariwarId: PARIWAR }] });
    renderPage(<MemberSearchPage pariwarId={PARIWAR} initialMemberId={MEMBER} />);
    await waitFor(() => expect(searchMembers).toHaveBeenCalledTimes(1));
    expect(searchMembers).toHaveBeenCalledWith(PARIWAR, { by: 'memberId', value: MEMBER });
    await waitFor(() => expect(getMemberValidity).toHaveBeenCalledWith(PARIWAR, MEMBER));
    await new Promise((r) => setTimeout(r, 20));
    expect(searchMembers).toHaveBeenCalledTimes(1);
  });

  it('CR2-P7 — a search that returns NOTHING selects nothing: no status or moderation read for the id', async () => {
    searchMembers.mockResolvedValueOnce({ results: [] });
    renderPage(<MemberSearchPage pariwarId={PARIWAR} initialMemberId={MEMBER} />);
    await waitFor(() => expect(searchMembers).toHaveBeenCalledTimes(1));
    await new Promise((r) => setTimeout(r, 30));
    expect(getMemberValidity).not.toHaveBeenCalled();
  });

  it('CR2-P7 — a search the account may not run (403) selects nothing either', async () => {
    searchMembers.mockRejectedValueOnce(new Error('forbidden'));
    renderPage(<MemberSearchPage pariwarId={PARIWAR} initialMemberId={MEMBER} />);
    await waitFor(() => expect(searchMembers).toHaveBeenCalledTimes(1));
    await new Promise((r) => setTimeout(r, 30));
    expect(getMemberValidity).not.toHaveBeenCalled();
  });

  it('CR2-P7 — a CHANGED `?member=` on the mounted page runs a new search for the new id', async () => {
    const OTHER = 'b1000000-0000-4000-8000-000000000002';
    searchMembers.mockResolvedValue({ results: [] });
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const view = render(
      <QueryClientProvider client={qc}>
        <MemberSearchPage pariwarId={PARIWAR} initialMemberId={MEMBER} />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(searchMembers).toHaveBeenCalledTimes(1));
    view.rerender(
      <QueryClientProvider client={qc}>
        <MemberSearchPage pariwarId={PARIWAR} initialMemberId={OTHER} />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(searchMembers).toHaveBeenCalledTimes(2));
    expect(searchMembers).toHaveBeenLastCalledWith(PARIWAR, { by: 'memberId', value: OTHER });
  });

  it('without the parameter, no search runs and no member is loaded', async () => {
    renderPage(<MemberSearchPage pariwarId={PARIWAR} />);
    await new Promise((r) => setTimeout(r, 20));
    expect(searchMembers).not.toHaveBeenCalled();
    expect(getMemberValidity).not.toHaveBeenCalled();
  });
  it('CR3-P7 — an UPPER-CASE or padded `?member=` still selects the member the search returns', async () => {
    searchMembers.mockResolvedValueOnce({ results: [{ memberId: MEMBER, pariwarId: PARIWAR }] });
    renderPage(<MemberSearchPage pariwarId={PARIWAR} initialMemberId={`  ${MEMBER.toUpperCase()} `} />);
    await waitFor(() => expect(getMemberValidity).toHaveBeenCalledWith(PARIWAR, MEMBER));
  });

  it('CR3-P7 — coming back to the SAME `?member=` after it went away searches again', async () => {
    searchMembers.mockResolvedValue({ results: [] });
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const el = (id?: string) => (
      <QueryClientProvider client={qc}>
        <MemberSearchPage pariwarId={PARIWAR} {...(id !== undefined ? { initialMemberId: id } : {})} />
      </QueryClientProvider>
    );
    const view = render(el(MEMBER));
    await waitFor(() => expect(searchMembers).toHaveBeenCalledTimes(1));
    view.rerender(el(undefined));
    view.rerender(el(MEMBER));
    await waitFor(() => expect(searchMembers).toHaveBeenCalledTimes(2));
  });
});
