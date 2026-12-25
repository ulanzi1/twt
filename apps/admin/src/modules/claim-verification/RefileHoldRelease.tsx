// Story 6.22f (H6; `2026-11-21-477` Q8 (c) B) — the District Admin lets ONE new claim through for a member found alive on THIS claim.
//
// Offered on the server's word only (`viewer.can_release_hold` — ⛔ the helpline, ⛔ a Super Admin), and ⛔ while a release is already waiting
// (`refile_hold.open_confirmation`): then the panel says so instead. A required note, posted to the EXISTING confirmation route. The route
// carries ⛔ step id, so a lost response is ⛔ re-sent blindly: the refresh shows whether a release is waiting, and a second one is refused in words.

import { CORRECTION_CLOSURE_NOTE_MAX_CHARS } from '@twt/contracts';
import { useId, useState, type ReactElement } from 'react';

import { ApiError } from '../../api/client.js';
import { useReleaseRefileHold } from '../../api/hooks.js';
import { fraudInvestigationEn } from './i18n-en.js';

const t = fraudInvestigationEn.release;

function refusalWords(err: unknown): string {
  if (err instanceof ApiError) {
    if (Object.prototype.hasOwnProperty.call(t.refusal, err.code)) return t.refusal[err.code]!;
    if (err.status === 403) return fraudInvestigationEn.refusalForbidden;
  }
  return t.generic;
}

export function RefileHoldRelease({
  pariwarId,
  claimCaseId,
  canRelease,
  waiting,
  onDone,
}: {
  readonly pariwarId: string;
  readonly claimCaseId: string;
  readonly canRelease: boolean;
  readonly waiting: boolean;
  readonly onDone: (words: string) => void;
}): ReactElement | null {
  const release = useReleaseRefileHold(pariwarId, claimCaseId);
  const [note, setNote] = useState('');
  const [incomplete, setIncomplete] = useState(false);
  const id = useId();
  const submit = () => {
    if (note.trim() === '') return setIncomplete(true);
    setIncomplete(false);
    release.mutate(note, {
      onSuccess: () => {
        setNote(''); // the note is ⛔ kept once it is written
        onDone(t.done);
      },
    });
  };
  // ⛔ "could not be recorded" beside "one new claim has been let through": after a lost response the refreshed read is the answer.
  const refused = release.isError ? refusalWords(release.error) : null;
  const shownRefusal = refused === t.generic && waiting ? null : refused;
  if (!canRelease && !waiting && !release.isError) return null;
  return (
    <div className="flex flex-col gap-2" data-testid="refile-hold">
      {/* Always mounted while this surface is: after a lost response the refresh puts the words here, and that CHANGE is what a
          screen reader hears in place of the alert that goes (family 13 (d), CR2-P10). */}
      <p role="status" data-testid="refile-hold-waiting">
        {waiting ? t.waiting : ''}
      </p>
      {canRelease && !waiting ? (
        <fieldset className="flex flex-col gap-2 rounded border p-3" disabled={release.isPending} data-testid="refile-hold-form">
          <legend className="font-semibold">{t.submit}</legend>
          <p className="text-xs">{t.intro}</p>
          <label htmlFor={`${id}-note`} className="font-medium">
            {t.noteLabel}
          </label>
          <textarea
            id={`${id}-note`}
            className="rounded border p-2"
            rows={3}
            // The route's OWN cap (`RefileConfirmationRequest`): a longer note is a 400 that no retry can pass (CR2-P4).
            maxLength={CORRECTION_CLOSURE_NOTE_MAX_CHARS}
            value={note}
            aria-invalid={incomplete && note.trim() === ''}
            aria-describedby={incomplete ? `${id}-incomplete` : undefined}
            onChange={(e) => setNote(e.target.value)}
            data-testid="refile-hold-note"
          />
          {incomplete ? (
            <p role="alert" id={`${id}-incomplete`} className="text-red-700" data-testid="refile-hold-incomplete">
              {t.incomplete}
            </p>
          ) : null}
          <button type="button" className="self-start rounded border px-3 py-1" onClick={submit} data-testid="refile-hold-submit">
            {release.isPending ? t.submitting : t.submit}
          </button>
        </fieldset>
      ) : null}
      {shownRefusal !== null ? (
        <p role="alert" className="text-red-700" data-testid="refile-hold-refused">
          {shownRefusal}
        </p>
      ) : null}
    </div>
  );
}
