// `<TakeInPaper>` — a District Admin takes a paper in from the family by hand (Story 6.43, Task 5.3; AC8; DL7, DL8, DL19).
//
// One button. Its PRESS asks who may take the paper (that answer holds the dead member's name, and is recorded), ⛔ the opening of the case.
// ⭐ The SERVER says whether this person may; the form is drawn only for `you: 'can'`, and the act is checked again.

import { APPEAL_FAMILY_FULL, APPEAL_PAPER_MIME_TYPES, APPEAL_PAPER_NOT_READABLE, APPEAL_PAPER_REFUSED, APPEAL_PAPER_TOO_LARGE, type AppealPaperReceiversResponse } from '@twt/contracts';
import { useEffect, useId, useRef, useState, type ReactElement } from 'react';

import { useAppealPaperReceivers, useTakeInAppealPaper } from '../../api/hooks.js';
import { newUuid } from '../../api/new-uuid.js';
import { readable } from '../claim-appeal/words.js';
import { appealFamilyEn } from './i18n-en.js';
import { familyErrorWords, receiverNames } from './words.js';

const t = appealFamilyEn.takeIn;

export function TakeInPaper({ pariwarId, claimCaseId }: { pariwarId: string; claimCaseId: string }): ReactElement {
  const [box, setBox] = useState<string | null>(null);
  // While a paper is on its way the box stays: closed, its outcome and the id a retry needs would be lost, and the paper could be saved twice.
  const [sending, setSending] = useState(false);
  const query = useAppealPaperReceivers(pariwarId, claimCaseId, box ?? '', box !== null);
  const id = useId();
  return (
    <section aria-labelledby={`${id}-open`} className="flex flex-col gap-2 rounded border p-3 text-sm" data-testid="take-in-paper">
      <button
        id={`${id}-open`}
        type="button"
        className="self-start rounded border px-3 py-1 aria-disabled:opacity-50"
        aria-expanded={box !== null}
        aria-disabled={sending}
        // Closed and opened again it asks again: who may take a paper can change.
        onClick={() => {
          if (!sending) setBox((was) => (was === null ? newUuid() : null));
        }}
        data-testid="take-in-paper-open"
      >
        {t.open}
      </button>
      {box !== null ? (
        <>
          <p role="status" className="empty:sr-only">
            {query.isFetching ? appealFamilyEn.loading : ''}
          </p>
          {query.isError && !query.isFetching ? (
            <p role="alert" className="text-status-fail-fg" data-testid="take-in-paper-error">
              {familyErrorWords(query.error, {}, appealFamilyEn.loadError)}
            </p>
          ) : null}
          {query.data !== undefined ? <Who key={box} pariwarId={pariwarId} claimCaseId={claimCaseId} who={query.data} onSending={setSending} /> : null}
        </>
      ) : null}
    </section>
  );
}

function Who({ pariwarId, claimCaseId, who, onSending }: { pariwarId: string; claimCaseId: string; who: AppealPaperReceiversResponse; onSending: (sending: boolean) => void }): ReactElement {
  if (who.you === 'can') return <PaperForm pariwarId={pariwarId} claimCaseId={claimCaseId} name={readable(who.member_name)} onSending={onSending} />;
  return <NotYou who={who} />;
}

/** Why this person is shown ⛔ form. It arrives already filled, after a press: it takes focus, so it is read out. */
function NotYou({ who }: { who: AppealPaperReceiversResponse }): ReactElement {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const first = who.you === 'refused' ? t.refusedFirst : t.notYouFirst;
  return (
    <p ref={ref} tabIndex={-1} data-testid="take-in-paper-not-you">
      {first} {who.names.length === 0 ? t.nobody(who.can_send_in_app) : t.givenTo(receiverNames(who.names))}
    </p>
  );
}

function PaperForm({ pariwarId, claimCaseId, name, onSending }: { pariwarId: string; claimCaseId: string; name: string; onSending: (sending: boolean) => void }): ReactElement {
  const id = useId();
  const takeIn = useTakeInAppealPaper(pariwarId, claimCaseId);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(0);
  const [error, setError] = useState<string | null>(null);
  // One id per chosen FILE: the same press again is the same paper; another file is another paper.
  const paperId = useRef<string | null>(null);
  const running = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const savedRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (saved > 0) savedRef.current?.focus();
  }, [saved]);

  async function save(): Promise<void> {
    if (running.current) return;
    if (file === null) return setError(t.noFile);
    running.current = true;
    setBusy(true);
    onSending(true);
    setError(null);
    try {
      paperId.current ??= newUuid();
      await takeIn({ paperId: paperId.current, file });
      setFile(null);
      if (inputRef.current !== null) inputRef.current.value = '';
      setSaved((n) => n + 1);
    } catch (err) {
      const own = { [APPEAL_FAMILY_FULL]: t.full, [APPEAL_PAPER_NOT_READABLE]: t.notReadable, [APPEAL_PAPER_REFUSED]: t.fileRefused, [APPEAL_PAPER_TOO_LARGE]: t.tooLarge };
      setError(familyErrorWords(err, own, appealFamilyEn.unsure));
    } finally {
      running.current = false;
      setBusy(false);
      onSending(false);
    }
  }

  return (
    <form
      className="flex flex-col gap-2"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      data-testid="take-in-paper-form"
    >
      <p className="font-medium" data-testid="take-in-paper-member">
        {t.member(name)}
      </p>
      <p id={`${id}-how`}>{t.how}</p>
      <label className="flex flex-col gap-1 font-medium">
        {t.file}
        <input
          ref={inputRef}
          type="file"
          accept={APPEAL_PAPER_MIME_TYPES.join(',')}
          aria-describedby={`${id}-how`}
          className="self-start rounded border p-1 font-normal"
          disabled={busy}
          onChange={(e) => {
            paperId.current = null;
            setFile(e.target.files?.[0] ?? null);
            setError(null);
            setSaved(0);
          }}
          data-testid="take-in-paper-file"
        />
      </label>
      <button type="submit" className="self-start rounded bg-black px-3 py-1 text-white aria-disabled:opacity-50" aria-disabled={busy} data-testid="take-in-paper-save">
        {busy ? appealFamilyEn.sending : t.save}
      </button>
      <p ref={savedRef} tabIndex={-1} role="status" className="empty:sr-only" data-testid="take-in-paper-saved">
        {saved > 0 ? appealFamilyEn.paperSaved : ''}
      </p>
      {error !== null ? (
        <p role="alert" className="text-status-fail-fg" data-testid="take-in-paper-problem">
          {error}
        </p>
      ) : null}
    </form>
  );
}
