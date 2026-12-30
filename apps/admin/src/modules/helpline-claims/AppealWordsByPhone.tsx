// `<AppealWordsByPhone>` — a caller says why the family asks for a review; the operator writes it down, reads it back, and saves it with a code from the phone of the
// person who made the request (Story 6.43, Task 5.6; AC3; DL6). And who can take a paper (S18, S16).
//
// ⭐ Once saved the words are gone from this page, and nobody can open them here again. ⛔ How many there are, ⛔ that there are any.
// ⭐ It belongs to ONE claim of ONE member: the parent keys it, and a change of member takes it away with what was typed. An answer that comes after that sets nothing.
// ⭐ `statement_id` goes with ONE text: the same press after a lost answer is the same text, saved once. Another text is another id.
// ⛔ `appeal.send_paper` is ⛔ read out: it says "send it here", which is true in the app only.
// Opened by a press: who can take a paper is a recorded read.

import { APPEAL_FAMILY_FULL, APPEAL_REVIEW_FINISHED, APPEAL_WORDS_MAX_CHARS, appealWordsLength } from '@twt/contracts';
import { useEffect, useId, useRef, useState, type ReactElement } from 'react';

import { ApiError } from '../../api/client.js';
import { useAppealPaperReceivers, useAppealWordsByPhone } from '../../api/hooks.js';
import { newUuid } from '../../api/new-uuid.js';
import { appealFamilyEn } from '../appeal-family/i18n-en.js';
import { familyErrorWords, isUnsure, receiverNames } from '../appeal-family/words.js';
import { CallerCode, ReadAloud } from './CallerCode.js';
import { familyLine } from './i18n-en.js';

const t = appealFamilyEn.phone;

/** Cut at the limit, in CHARACTERS (a Hindi letter is one). */
const upToLimit = (text: string): string => (appealWordsLength(text) <= APPEAL_WORDS_MAX_CHARS ? text : Array.from(text).slice(0, APPEAL_WORDS_MAX_CHARS).join(''));

export function AppealWordsByPhone({ pariwarId, claimCaseId }: { pariwarId: string; claimCaseId: string }): ReactElement {
  const [box, setBox] = useState<string | null>(null);
  // While the words are on their way the box stays: closed, what became of them would be lost, and they could be written down twice.
  const [saving, setSaving] = useState(false);
  return (
    <div className="flex flex-col gap-2 rounded border p-2" data-testid={`helpline-words-${claimCaseId}`}>
      <button
        type="button"
        className="self-start rounded border px-3 py-1 aria-disabled:opacity-50"
        aria-expanded={box !== null}
        aria-disabled={saving}
        onClick={() => {
          if (!saving) setBox((was) => (was === null ? newUuid() : null));
        }}
        data-testid={`helpline-words-open-${claimCaseId}`}
      >
        {box === null ? t.open : t.close}
      </button>
      {box !== null ? <Opened key={box} pariwarId={pariwarId} claimCaseId={claimCaseId} box={box} saving={saving} onSaving={setSaving} /> : null}
    </div>
  );
}

function Opened({ pariwarId, claimCaseId, box, saving, onSaving }: { pariwarId: string; claimCaseId: string; box: string; saving: boolean; onSaving: (saving: boolean) => void }): ReactElement {
  const id = useId();
  const who = useAppealPaperReceivers(pariwarId, claimCaseId, box, true);
  const calls = useAppealWordsByPhone(pariwarId, claimCaseId);
  const [text, setText] = useState('');
  const [empty, setEmpty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [round, setRound] = useState(0);
  const pressed = useRef<{ readonly id: string; readonly text: string } | null>(null);
  const alive = useRef(true);
  const savedRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (round > 0) savedRef.current?.focus();
  }, [round]);

  async function save(code: string): Promise<boolean> {
    const words = text.trim();
    if (pressed.current?.text !== words) pressed.current = { id: newUuid(), text: words };
    // ⛔ Typed into while it is on its way: what was added would be cleared, unsent, under "Saved."
    onSaving(true);
    const { verified } = await calls.save({ statement_id: pressed.current.id, text: words, code }).finally(() => onSaving(false));
    if (verified && alive.current) {
      pressed.current = null;
      setText('');
      setSaved(true);
      setRound((n) => n + 1);
    }
    return verified;
  }

  return (
    <>
      <p className="font-medium" data-testid={`helpline-words-before-${claimCaseId}`}>
        {t.before}
      </p>
      <p id={`${id}-how`}>{t.how}</p>
      <ReadAloud lines={[familyLine('appeal.tell_why')]} testId={`helpline-words-line-${claimCaseId}`} />
      <label className="flex flex-col gap-1 font-medium">
        {t.words}
        <textarea
          className="rounded border p-1 font-normal"
          rows={6}
          dir="auto"
          autoComplete="off"
          readOnly={saving}
          aria-describedby={`${id}-how ${id}-limit`}
          value={text}
          onChange={(e) => {
            setText(upToLimit(e.target.value));
            setEmpty(false);
            setSaved(false);
          }}
          data-testid={`helpline-words-text-${claimCaseId}`}
        />
      </label>
      <p id={`${id}-limit`} className="text-xs opacity-70">
        {t.limit(APPEAL_WORDS_MAX_CHARS.toLocaleString('en-IN'))}
      </p>
      {/* A new box after each save: a used code, and "Sent to…", ⛔ stand beside an empty text. */}
      <CallerCode
        key={round}
        purpose="words"
        intro={t.code}
        testId={`helpline-words-code-${claimCaseId}`}
        ready={() => {
          setEmpty(text.trim() === '');
          return text.trim() !== '';
        }}
        send={calls.send}
        verify={save}
        onStale={() => undefined}
        say={{
          noCode: t.noCode(who.data?.can_send_in_app ?? null),
          wrong: t.wrongCode,
          failed: (what, err) => {
            if (err instanceof ApiError && err.code === APPEAL_REVIEW_FINISHED) return appealFamilyEn.finished;
            if (err instanceof ApiError && err.code === APPEAL_FAMILY_FULL) return t.full;
            // ⛔ "We could not check the code": the name is what is missing, and the operator would try for ever.
            if (err instanceof ApiError && err.code === 'admin.display_name_missing') return appealFamilyEn.noDisplayName;
            return what === 'verify' && isUnsure(err) ? appealFamilyEn.unsure : null;
          },
        }}
      />
      {empty ? (
        <p role="alert" className="text-red-700" data-testid={`helpline-words-empty-${claimCaseId}`}>
          {t.empty}
        </p>
      ) : null}
      <p ref={savedRef} tabIndex={-1} role="status" className="empty:sr-only" data-testid={`helpline-words-saved-${claimCaseId}`}>
        {saved ? appealFamilyEn.saved : ''}
      </p>
      <p role="status" className="empty:sr-only" data-testid={`helpline-words-papers-${claimCaseId}`}>
        {who.data !== undefined
          ? who.data.names.length === 0
            ? appealFamilyEn.takeIn.nobody(who.data.can_send_in_app)
            : t.papers(who.data.can_send_in_app, receiverNames(who.data.names), claimCaseId, who.data.names.some((n) => n.office === 'super_admin'))
          : who.isFetching
            ? appealFamilyEn.loading
            : ''}
      </p>
      {who.isError ? (
        <p role="alert" className="text-red-700">
          {familyErrorWords(who.error, {}, appealFamilyEn.loadError)}
        </p>
      ) : null}
    </>
  );
}
