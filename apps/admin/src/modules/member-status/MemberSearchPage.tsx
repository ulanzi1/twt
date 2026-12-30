// The admin member-search + status page (Story 4.7, Task 5; AC1).
//
// Orchestrates the AR-65 read model + the FR-12A validity read: the `<MemberLookupForm>` runs the search
// (a mutation); selecting a result loads that member's validity payload (a query) into the
// `<MemberStatusPanel>`. Server state is TanStack Query; the search + read are the support/dispute
// freshness class (fresh-on-mount), NOT the member self-service cached path.

import type { MemberSearchRequest, MemberSearchResultItem } from '@twt/contracts';
import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';

import { ApiError } from '../../api/client.js';
import { useMemberSearch, useMemberValidity } from '../../api/hooks.js';
import { MemberLookupForm } from './MemberLookupForm.js';
import { MemberSearchResults } from './MemberSearchResults.js';
import { MemberStatusPanel } from './MemberStatusPanel.js';
import { ModerationSection } from './ModerationSection.js';

function messageOf(err: unknown): string | undefined {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return undefined;
}

export interface MemberSearchPageProps {
  pariwarId: string;
  /**
   * Story 6.22d (review finding 6.22d-CR1-P2) — `?member=<id>` from a link elsewhere in the console (the fraud register's cards;
   * the moderation-appeals page's "go to the member" link): run the exact-id search ONCE per id and select that member ONLY IF the search returns it (CR2-P7). The
   * search endpoint's own permission and audit apply, as for a typed search.
   */
  initialMemberId?: string;
}

export function MemberSearchPage({ pariwarId, initialMemberId }: MemberSearchPageProps): ReactElement {
  const search = useMemberSearch(pariwarId);
  const { mutate: runSearch } = search;
  // ⭐ CR2-P7 — a member from `?member=` is selected only once the search RETURNS that member: a hand-edited or stale id (another Pariwar's,
  // one that does not exist, a search the account may not run) selects nothing and loads no status, so the page never shows a member the
  // search did not show.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const validity = useMemberValidity(pariwarId, selectedId);
  const openedFromLink = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (initialMemberId === undefined) {
      openedFromLink.current = undefined; // re-armed: coming back to the SAME `?member=` later searches again
      return;
    }
    if (openedFromLink.current === initialMemberId) return;
    openedFromLink.current = initialMemberId;
    setSelectedId(null);
    runSearch(
      { by: 'memberId', value: initialMemberId },
      {
        onSuccess: (data) => {
          // Ids are lower-case uuids on the wire; a hand-typed upper-case or padded `?member=` still matches.
          const wanted = initialMemberId.trim().toLowerCase();
          const hit = data.results.find((m) => m.memberId.toLowerCase() === wanted);
          if (hit) setSelectedId(hit.memberId);
        },
      },
    );
  }, [initialMemberId, runSearch]);

  const results: readonly MemberSearchResultItem[] = search.data?.results ?? [];
  const selectedItem = results.find((m) => m.memberId === selectedId);

  const onSearch = (payload: MemberSearchRequest): void => {
    setSelectedId(null);
    search.mutate(payload);
  };

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-xl font-bold">Member search</h1>
        <p className="mt-1 text-sm opacity-70">
          Look up a member and view their canonical validity status with rule-by-rule provenance.
        </p>
      </header>

      <section aria-label="Search" className="rounded border p-4">
        <MemberLookupForm onSubmit={onSearch} pending={search.isPending} submitError={messageOf(search.error)} />
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section aria-label="Results" className="rounded border p-4">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide opacity-70">Results</h2>
          {search.isPending && <p role="status">Searching…</p>}
          {search.data && (
            <MemberSearchResults items={results} selectedId={selectedId} onSelect={setSelectedId} showDesignation />
          )}
        </section>

        <section aria-label="Selected member" className="rounded border p-4">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide opacity-70">Status</h2>
          {!selectedId && <p className="text-sm opacity-70">Select a member to view their status.</p>}
          {selectedId && validity.isLoading && <p role="status">Loading member status…</p>}
          {selectedId && validity.isError && (
            <p role="alert" className="text-sm text-status-fail-fg">
              Could not load member status: {messageOf(validity.error)}
            </p>
          )}
          {validity.data && (
            <MemberStatusPanel pariwarId={pariwarId} payload={validity.data.validity} identity={selectedItem} />
          )}
          {/* Story 10.10 (AC9) — the moderation action strip + history, on the EXISTING member
              record. Rendered independently of the validity query: a failed validity read must not
              take the moderation surface down with it (a trustee may need to suspend precisely
              because something about the member's record is misbehaving). */}
          {selectedId && (
            <div className="mt-6">
              <ModerationSection pariwarId={pariwarId} memberId={selectedId} />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
