// `<FamilyWords>` — what the family wrote and sent with its review, on the four pages of the people who decide (Story 6.43, Task 5.1; AC4 to AC6, AC9, AC11).
//
// ⭐ The SERVER says who may read (`access`): this file works out ⛔ no rule. It asks only when the button is pressed, and each press is recorded.
// ⭐ The parent keys this by the claim, the step and the reader's own act: opened words stay while the case is read again, and go when one of those moves.
// ⭐ `onSeen` — what a final "no" says was open (DL12): how many texts, and every paper whose link came back, or that can no longer be opened (a broken file must ⛔
//   block a decision for good). A list opened again keeps the papers opened before.

import { APPEAL_PAPER_UNAVAILABLE, type AppealFamilyPaper, type AppealFamilyStatement, type FamilySeen } from '@twt/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState, type ReactElement } from 'react';

import { ApiError } from '../../api/client.js';
import { appealFamilyKey, useAppealFamily, useAppealPaperCalls } from '../../api/hooks.js';
import { newUuid } from '../../api/new-uuid.js';
import { readable } from '../claim-appeal/words.js';
import { DarkenNumber } from './DarkenNumber.js';
import { FamilySentMark } from './FamilySentMark.js';
import { appealFamilyEn as t } from './i18n-en.js';
import { day, familyErrorWords } from './words.js';

export interface FamilyWordsProps {
  readonly pariwarId: string;
  readonly claimCaseId: string;
  readonly onSeen?: (seen: FamilySeen) => void;
  /** Goes up each time a final "no" was refused because of something unopened: focus moves to the button (S13 stands on the page). */
  readonly pointAt?: number;
}

export function FamilyWords({ pariwarId, claimCaseId, onSeen, pointAt = 0 }: FamilyWordsProps): ReactElement {
  const id = useId();
  const [box] = useState(newUuid);
  const [pressed, setPressed] = useState(false);
  const [openedPapers, setOpenedPapers] = useState<readonly string[]>([]);
  const query = useAppealFamily(pariwarId, claimCaseId, box, pressed);
  const qc = useQueryClient();
  const buttonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (pointAt > 0) buttonRef.current?.focus();
  }, [pointAt]);

  const sent = query.data;
  const readableNow = sent?.access === 'readable';
  const statements = readableNow ? sent.statements.length : null;
  const tell = useRef(onSeen);
  tell.current = onSeen;
  useEffect(() => {
    if (statements !== null) tell.current?.({ statements, opened_paper_ids: [...openedPapers] });
  }, [statements, openedPapers]);

  const press = (): void => {
    if (query.isFetching) return;
    if (pressed) void query.refetch();
    else setPressed(true);
  };
  const darkened = (paper: AppealFamilyPaper): void =>
    void qc.setQueryData<typeof sent>(appealFamilyKey(pariwarId, claimCaseId, box), (old) => old && { ...old, papers: old.papers.map((p) => (p.paper_id === paper.paper_id ? paper : p)) });

  return (
    <section aria-labelledby={`${id}-heading`} className="flex flex-col gap-2 rounded border p-3 text-sm" data-testid="family-words">
      <h3 id={`${id}-heading`} className="font-semibold">
        {t.heading}
      </h3>
      <p className="text-xs opacity-70" id={`${id}-recorded`}>
        {t.recorded}
      </p>
      <button
        ref={buttonRef}
        type="button"
        className="self-start rounded border px-3 py-1 aria-disabled:opacity-50"
        aria-disabled={query.isFetching}
        aria-describedby={`${id}-recorded`}
        onClick={press}
        data-testid="family-words-open"
      >
        {t.open}
      </button>
      {/* Always in the page, so what comes is announced. */}
      <div role="status" className="flex flex-col gap-1">
        {query.isFetching ? <p>{t.loading}</p> : null}
        {sent !== undefined && !query.isFetching ? <Answer sent={sent} /> : null}
      </div>
      {query.isError && !query.isFetching ? (
        <p role="alert" className="text-status-fail-fg" data-testid="family-words-error">
          {familyErrorWords(query.error, {}, t.loadError)}
        </p>
      ) : null}
      {readableNow && sent.statements.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {sent.statements.map((s) => (
            <Statement key={s.statement_id} s={s} />
          ))}
        </ul>
      ) : null}
      {readableNow && sent.papers.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {sent.papers.map((p) => (
            <Paper
              key={p.paper_id}
              pariwarId={pariwarId}
              claimCaseId={claimCaseId}
              paper={p}
              onOpened={() => setOpenedPapers((was) => (was.includes(p.paper_id) ? was : [...was, p.paper_id]))}
              onDarkened={darkened}
            />
          ))}
        </ul>
      ) : null}
    </section>
  );
}

/** Why nothing is shown (S4 to S7), or when something came. */
function Answer({ sent }: { sent: NonNullable<ReturnType<typeof useAppealFamily>['data']> }): ReactElement {
  if (sent.access === 'refused_before') return <p data-testid="family-words-answer">{t.refusedBefore}</p>;
  if (sent.access === 'switched_off') return <p data-testid="family-words-answer">{t.switchedOff}</p>;
  return (
    <>
      {sent.access !== 'readable' ? <p data-testid="family-words-answer">{t.notAReader}</p> : null}
      {sent.family_sent_at === null ? <p data-testid="family-words-nothing">{t.nothing}</p> : <FamilySentMark at={sent.family_sent_at} testId="family-words-mark" />}
    </>
  );
}

function Statement({ s }: { s: AppealFamilyStatement }): ReactElement {
  return (
    <li className="rounded bg-black/5 p-2" data-testid={`family-statement-${s.statement_id}`}>
      <p className="text-xs">{s.recorded_by_display === null ? t.words.app(day(s.recorded_at)) : t.words.phone(s.recorded_by_display, day(s.recorded_at))}</p>
      <p className="whitespace-pre-wrap break-words" dir="auto">
        {readable(s.text)}
      </p>
    </li>
  );
}

function Paper({ pariwarId, claimCaseId, paper, onOpened, onDarkened }: { pariwarId: string; claimCaseId: string; paper: AppealFamilyPaper; onOpened: () => void; onDarkened: (p: AppealFamilyPaper) => void }): ReactElement {
  const id = useId();
  const calls = useAppealPaperCalls(pariwarId, claimCaseId, paper.paper_id);
  const [link, setLink] = useState<{ readonly url: string; readonly ms: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const backToButton = useRef(false);
  useEffect(() => {
    if (link === null) {
      if (backToButton.current) buttonRef.current?.focus();
      backToButton.current = false;
      return undefined;
    }
    linkRef.current?.focus();
    // A dead link is ⛔ left standing.
    const timer = setTimeout(() => {
      backToButton.current = document.activeElement === linkRef.current;
      setLink(null);
    }, link.ms);
    return () => clearTimeout(timer);
  }, [link]);

  async function get(): Promise<void> {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      const got = await calls.link();
      setLink({ url: got.signed_url, ms: got.expires_in_seconds * 1000 });
      onOpened();
    } catch (err) {
      if (err instanceof ApiError && err.code === APPEAL_PAPER_UNAVAILABLE) onOpened();
      setError(familyErrorWords(err, { [APPEAL_PAPER_UNAVAILABLE]: t.gone }, t.loadError));
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return (
    <li className="flex flex-col gap-1 rounded bg-black/5 p-2" data-testid={`family-paper-${paper.paper_id}`}>
      <p id={`${id}-from`} className="text-xs">
        {paper.uploaded_by_display === null ? t.paper.app(day(paper.uploaded_at)) : t.paper.staff(paper.uploaded_by_display, day(paper.uploaded_at))}
      </p>
      {link === null ? (
        <button ref={buttonRef} type="button" className="self-start underline aria-disabled:opacity-50" aria-disabled={busy} aria-describedby={`${id}-from`} onClick={() => void get()} data-testid={`family-paper-get-${paper.paper_id}`}>
          {busy ? t.loading : t.openPaper}
        </button>
      ) : (
        <p>
          <a ref={linkRef} href={link.url} target="_blank" rel="noopener noreferrer" className="underline" aria-describedby={`${id}-from ${id}-lasts`} data-testid={`family-paper-open-${paper.paper_id}`}>
            {t.openPaper}
          </a>{' '}
          <span id={`${id}-lasts`} className="text-xs opacity-70">
            {t.linkLasts}
          </span>
        </p>
      )}
      {error !== null ? (
        <p role="alert" className="text-status-fail-fg" data-testid={`family-paper-error-${paper.paper_id}`}>
          {error}
        </p>
      ) : null}
      {/* ⛔ An old link: darkening deletes the file it opens. */}
      <DarkenNumber
        paper={paper}
        load={calls.page}
        send={calls.darken}
        onDarkened={(p) => {
          setLink(null);
          onDarkened(p);
        }}
        onStale={() => setLink(null)}
      />
    </li>
  );
}
