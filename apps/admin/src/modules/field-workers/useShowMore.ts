// "Show more" for a paged list of patterns — Story 13.6 (review round 2: accessibility of the queue and the worker panel).
//
// ONE rule for both lists. The button is held with `aria-disabled` and an in-flight guard, ⛔ `disabled`: a browser blurs a button that
// turns disabled, so an officer on the keyboard would lose their place (jsdom keeps focus on a disabled button — a leg that only reads
// `.disabled` cannot see it). On the LAST page the button goes away: focus then moves to the first newly loaded pattern (or the list's
// heading when the page added none), ⛔ the body. "More patterns shown." is said only if the list is still the one the officer asked
// about AND the page added at least one pattern — a page that landed in a different view, or added nothing, says nothing.

import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

import { resolveEn as t } from './i18n-en.js';

/** What a paged list query offers — the structural part of TanStack's infinite query that this rule reads. */
export interface PagedPatterns {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  /** Any read in flight (a refresh included): the list has not settled while it is true. */
  isFetching: boolean;
  fetchNextPage: () => Promise<{ isError: boolean; hasNextPage: boolean; data?: { pages: ReadonlyArray<{ items: readonly unknown[] }> } | undefined }>;
}

export interface ShowMore {
  /** The polite line, or null. */
  moreLine: string | null;
  /** Forget a line (the view changed). */
  clearMoreLine: () => void;
  showMore: () => void;
  buttonRef: RefObject<HTMLButtonElement | null>;
  /** The `<ul>` of patterns — its children are the list's items. */
  listRef: RefObject<HTMLUListElement | null>;
}

/**
 * @param query the list's paged query
 * @param viewKey changes when the officer asks about another list (district, status, worker) — a page that lands after that is not announced
 * @param itemCount the patterns loaded so far
 * @param headingRef where focus goes when the last page added nothing
 * @param loadedLine what to say when a page added items (another list's own words — Story 13.6a)
 */
export function useShowMore(query: PagedPatterns, viewKey: string, itemCount: number, headingRef: RefObject<HTMLElement | null>, loadedLine: string = t('fw.signals.moreLoaded')): ShowMore {
  const [moreLine, setMoreLine] = useState<string | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const viewKeyRef = useRef(viewKey);
  viewKeyRef.current = viewKey;
  const itemCountRef = useRef(itemCount);
  itemCountRef.current = itemCount;
  /** The view a read is in flight for (null: none). A read for an old view does not hold a new one. */
  const inFlightFor = useRef<string | null>(null);
  /** Focus owed after the last page: the index of the first new pattern, or 'heading' when the page added none. */
  const [focusOwed, setFocusOwed] = useState<number | 'heading' | null>(null);
  // Another list: focus owed for the old one is not owed to this one.
  useEffect(() => {
    setFocusOwed(null);
  }, [viewKey]);

  const showMore = (): void => {
    if (inFlightFor.current === viewKeyRef.current || query.isFetchingNextPage) return;
    const askedFor = viewKeyRef.current;
    const before = itemCountRef.current;
    const hadFocus = document.activeElement !== null && document.activeElement === buttonRef.current;
    inFlightFor.current = askedFor;
    setMoreLine(null);
    void query.fetchNextPage().then((r) => {
      if (inFlightFor.current === askedFor) inFlightFor.current = null;
      if (r.isError || viewKeyRef.current !== askedFor) return;
      const added = (r.data?.pages.reduce((n, p) => n + p.items.length, 0) ?? 0) - before;
      if (added > 0) setMoreLine(loadedLine);
      // The button stays (and keeps focus) while there is another page; on the last one it unmounts — focus must land somewhere.
      if (hadFocus && !r.hasNextPage) setFocusOwed(added > 0 ? before : 'heading');
    });
  };

  useEffect(() => {
    if (focusOwed === null) return;
    const active = document.activeElement;
    // Only when focus was lost with the button; ⛔ pull it from a control the officer has moved to meanwhile.
    if (active !== null && active !== document.body && active !== buttonRef.current) {
      setFocusOwed(null);
      return;
    }
    if (focusOwed === 'heading') {
      headingRef.current?.focus();
      setFocusOwed(null);
      return;
    }
    // The new patterns have not rendered yet while a read is still in flight — this effect runs again when it settles. Once it has settled,
    // an index past the list (a refresh shrank it) or one that is no element (a filter hid the page) is never found: forget it, so a later
    // change of `itemCount` cannot pull focus onto an unrelated pattern. (The hook's state goes with the page: nothing is owed after unmount.)
    if (query.isFetching) return;
    const item = listRef.current?.children[focusOwed];
    if (item instanceof HTMLElement) item.focus();
    setFocusOwed(null);
  }, [focusOwed, itemCount, headingRef, query.isFetching]);

  return { moreLine, clearMoreLine: () => setMoreLine(null), showMore, buttonRef, listRef };
}
