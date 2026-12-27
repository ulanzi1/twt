// One form per act of an appeal (Story 6.16a, Task 7.2; DL10; AC8). PURE and prop-driven. ⛔ A form decides who may use it: the case page draws one only where the
// server's `viewer` allows it (DL3).
//
//   · ⛔ Nothing is selected when a form opens (F5 (b)). What is missing is NAMED on submit.
//   · Each act has its OWN state: the vote's reasons, the closing note and the cancel reason can never stand in for each other (F5 (c)).
//   · A disposition is sent only with a reversal that is on screen, ⛔ one picked and then left behind (F5 (a)).
//   · `onEdit` fires on every change: the caller drops an act it holds for a step-up code (AC9).

import type {
  AppealDispositionCategory,
  AppealEligiblePanelResponse,
  AppealPanelCancelReason,
  AppealPanelTally,
  AppealPanelVote,
  AppealStage1ReviewRequest,
  AppealStage2CancelRequest,
  AppealStage2FinalizeRequest,
  AppealStage2OpenRequest,
  AppealStage2VoteRequest,
  AppealStage3DecideRequest,
} from '@twt/contracts';
import { APPEAL_PANEL_MIN_MEMBERS, APPEAL_RATIONALE_MAX_CHARS } from '@twt/contracts';
import { type ReactElement, type ReactNode, useId, useState } from 'react';

import { appealEn as t } from './i18n-en.js';

const DISPOSITIONS = Object.keys(t.form.dispositions) as AppealDispositionCategory[];
const CANCEL_REASONS = Object.keys(t.form.cancelReasons) as AppealPanelCancelReason[];

export interface FormProps<Body> {
  /** An act is being sent, a code is waited for, or what is on screen may be old. */
  readonly busy: boolean;
  /** THIS act is being sent. */
  readonly sending: boolean;
  /** THIS act waits for a code: it cannot be sent a second time, but it can be edited, which drops it. */
  readonly held?: boolean;
  readonly onEdit: () => void;
  readonly onSubmit: (body: Body) => void;
}

/** The shell every form shares: the heading, the one missing answer said in words, the button. */
function FormShell({ id, heading, problem, busy, sending, held, label, onSubmit, children }: { id: string; heading: string; problem: string | null; busy: boolean; sending: boolean; held?: boolean | undefined; label: string; onSubmit: () => void; children: ReactNode }): ReactElement {
  return (
    <form
      className="flex flex-col gap-3 rounded border p-3"
      data-testid={`appeal-form-${id}`}
      aria-labelledby={`appeal-form-${id}-heading`}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy && held !== true) onSubmit();
      }}
    >
      <h3 id={`appeal-form-${id}-heading`} className="text-sm font-semibold">
        {heading}
      </h3>
      {children}
      {problem !== null ? (
        <p role="alert" className="text-sm text-status-fail-fg" data-testid={`appeal-form-${id}-problem`}>
          {problem}
        </p>
      ) : null}
      <button type="submit" className="self-start rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50" data-testid={`appeal-form-${id}-submit`} disabled={busy || held === true}>
        {sending ? t.form.sending : label}
      </button>
    </form>
  );
}

function Choices<V extends string>({ id, legend, options, value, onChange, disabled }: { id: string; legend: string; options: Readonly<Record<V, string>>; value: V | null; onChange: (v: V) => void; disabled: boolean }): ReactElement {
  const name = useId();
  return (
    <fieldset className="flex flex-col gap-1 text-sm" disabled={disabled}>
      <legend className="font-medium">{legend}</legend>
      {(Object.keys(options) as V[]).map((v) => (
        <label key={v} className="flex items-start gap-2">
          <input type="radio" name={name} checked={value === v} data-testid={`appeal-${id}-${v}`} onChange={() => onChange(v)} />
          {options[v]}
        </label>
      ))}
    </fieldset>
  );
}

function Note({ id, value, onChange, disabled }: { id: string; value: string; onChange: (v: string) => void; disabled: boolean }): ReactElement {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {t.form.note}
      <textarea className="rounded border p-1 font-normal" rows={3} maxLength={APPEAL_RATIONALE_MAX_CHARS} data-testid={`appeal-${id}-note`} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function Disposition({ id, value, onChange, disabled }: { id: string; value: AppealDispositionCategory | ''; onChange: (v: AppealDispositionCategory | '') => void; disabled: boolean }): ReactElement {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {t.form.disposition}
      <select className="self-start rounded border p-1 font-normal" data-testid={`appeal-${id}-disposition`} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value as AppealDispositionCategory | '')}>
        <option value="">{t.form.choose}</option>
        {DISPOSITIONS.map((d) => (
          <option key={d} value={d}>
            {t.form.dispositions[d]}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Steps 1 and 3 are one shape: two answers, reasons, and why it is reversed when it is. */
function DecisionForm<Other extends 'advance' | 'upheld'>({
  id,
  heading,
  options,
  other,
  label,
  before,
  busy,
  sending,
  held,
  onEdit,
  onSubmit,
}: Omit<FormProps<never>, 'onSubmit'> & {
  id: 'review' | 'final';
  heading: string;
  options: Readonly<Record<'reversed' | Other, string>>;
  other: Other;
  label: string;
  before: ReactNode;
  onSubmit: (body: { decision: 'reversed'; rationale: string; disposition_category: AppealDispositionCategory } | { decision: Other; rationale: string }) => void;
}): ReactElement {
  const [decision, setDecision] = useState<'reversed' | Other | null>(null);
  const [disposition, setDisposition] = useState<AppealDispositionCategory | ''>('');
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const edit = <V,>(set: (v: V) => void) => (v: V): void => {
    set(v);
    setProblem(null);
    onEdit();
  };
  const submit = (): void => {
    const p = t.form.problems;
    if (decision === null) return setProblem(p.choice);
    if (decision === 'reversed' && disposition === '') return setProblem(p.disposition);
    if (note.trim() === '') return setProblem(p.note);
    setProblem(null);
    if (decision === 'reversed' && disposition !== '') onSubmit({ decision: 'reversed', rationale: note.trim(), disposition_category: disposition });
    else onSubmit({ decision: other, rationale: note.trim() });
  };
  return (
    <FormShell id={id} heading={heading} problem={problem} busy={busy} sending={sending} held={held} label={label} onSubmit={submit}>
      {before}
      <Choices id={id} legend={t.form.legend} options={options} value={decision} onChange={edit(setDecision)} disabled={busy} />
      {decision === 'reversed' ? <Disposition id={id} value={disposition} onChange={edit(setDisposition)} disabled={busy} /> : null}
      <Note id={id} value={note} onChange={edit(setNote)} disabled={busy} />
    </FormShell>
  );
}

/** Step 1 — a District Admin's review (S19, S20). */
export function ReviewForm(props: FormProps<AppealStage1ReviewRequest>): ReactElement {
  return (
    <DecisionForm
      {...props}
      id="review"
      heading={t.form.reviewHeading}
      options={t.form.review}
      other="advance"
      label={t.form.submit.review}
      before={<p className="text-xs opacity-70">{t.form.reviewNote}</p>}
    />
  );
}

/** Step 3 — the final decision (S28), with the paragraph about help outside the Trust (counsel's) and, for a person who took part, the FACT that they did (S15). */
export function FinalForm({ tookPartName, ...props }: FormProps<AppealStage3DecideRequest> & { readonly tookPartName: string | null }): ReactElement {
  return (
    <DecisionForm
      {...props}
      id="final"
      heading={t.form.finalHeading}
      options={t.form.final}
      other="upheld"
      label={t.form.submit.final}
      before={
        <>
          {tookPartName !== null ? (
            <p className="text-sm" data-testid="appeal-final-took-part">
              {tookPartName}: {t.case.tookPartMark}
            </p>
          ) : null}
          <p className="rounded bg-status-warn-bg p-2 text-xs" data-testid="appeal-external-remedy">
            {t.externalRemedy}
          </p>
        </>
      }
    />
  );
}

/** Step 2 — the panel, chosen by NAME (S15, S23; S24, too few, is `ChoosePanel`'s). ⛔ "Took part" stops nobody. */
export function OpenPanelForm({ people, busy, sending, onEdit, onSubmit }: FormProps<AppealStage2OpenRequest> & { readonly people: AppealEligiblePanelResponse['people'] }): ReactElement {
  const [chosen, setChosen] = useState<readonly string[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  // Only people still on the list: a re-read may have dropped somebody who was ticked, and their box went with them.
  const picked = chosen.filter((id) => people.some((p) => p.actor_id === id));
  return (
    <FormShell
      id="panel"
      heading={t.form.panelHeading}
      problem={problem}
      busy={busy}
      sending={sending}
      label={t.form.submit.panel}
      onSubmit={() => {
        if (picked.length < APPEAL_PANEL_MIN_MEMBERS) return setProblem(t.form.problems.people);
        setProblem(null);
        onSubmit({ panel_actor_ids: picked });
      }}
    >
      <fieldset className="flex flex-col gap-1 text-sm" disabled={busy}>
        <legend className="font-medium">{t.form.choosePanel}</legend>
        {people.map((p) => (
          <label key={p.actor_id} className="flex items-start gap-2">
            <input
              type="checkbox"
              checked={chosen.includes(p.actor_id)}
              data-testid={`appeal-person-${p.actor_id}`}
              onChange={(e) => {
                setChosen(e.target.checked ? [...chosen, p.actor_id] : chosen.filter((id) => id !== p.actor_id));
                setProblem(null);
                onEdit();
              }}
            />
            <span>
              {p.display}
              {p.is_you ? ` (${t.form.you})` : ''}
              {p.took_part ? <span className="opacity-70"> — {t.case.tookPartMark}</span> : null}
            </span>
          </label>
        ))}
      </fieldset>
    </FormShell>
  );
}

/** Step 2 — a member's vote (S25), or a changed one (S31). */
export function VoteForm({ ownVote, busy, sending, onEdit, onSubmit }: FormProps<AppealStage2VoteRequest> & { readonly ownVote: AppealPanelVote | null }): ReactElement {
  const [vote, setVote] = useState<AppealPanelVote | null>(null);
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const edited = (): void => {
    setProblem(null);
    onEdit();
  };
  return (
    <FormShell
      id="vote"
      heading={t.form.voteHeading}
      problem={problem}
      busy={busy}
      sending={sending}
      label={t.form.submit.vote}
      onSubmit={() => {
        if (vote === null) return setProblem(t.form.problems.choice);
        if (note.trim() === '') return setProblem(t.form.problems.note);
        setProblem(null);
        onSubmit({ vote, rationale: note.trim() });
      }}
    >
      {ownVote !== null ? (
        <p className="text-sm" data-testid="appeal-own-vote">
          {t.form.changeVote(t.form.vote[ownVote])}
        </p>
      ) : null}
      <Choices
        id="vote"
        legend={t.form.legend}
        options={t.form.vote}
        value={vote}
        onChange={(v) => {
          setVote(v);
          edited();
        }}
        disabled={busy}
      />
      <Note
        id="vote"
        value={note}
        onChange={(v) => {
          setNote(v);
          edited();
        }}
        disabled={busy}
      />
    </FormShell>
  );
}

/** Step 2 — closing the vote (S26, S27). The outcome is the votes'; why it is reversed is asked only when, as they stand, they reverse it. */
export function CloseVoteForm({ tally, notVoted, busy, sending, held, onEdit, onSubmit }: FormProps<AppealStage2FinalizeRequest> & { readonly tally: AppealPanelTally; readonly notVoted: readonly string[] }): ReactElement {
  const reverses = tally.provisional_outcome === 'reversed';
  const [disposition, setDisposition] = useState<AppealDispositionCategory | ''>('');
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const edited = (): void => {
    setProblem(null);
    onEdit();
  };
  return (
    <FormShell
      id="close"
      heading={t.form.closeHeading}
      problem={problem}
      busy={busy}
      sending={sending}
      held={held}
      label={t.form.submit.close}
      onSubmit={() => {
        if (reverses && disposition === '') return setProblem(t.form.problems.disposition);
        if (note.trim() === '') return setProblem(t.form.problems.note);
        setProblem(null);
        // ⛔ A disposition picked while the votes reversed and left behind when they no longer do.
        onSubmit({ rationale: note.trim(), ...(reverses && disposition !== '' ? { disposition_category: disposition } : {}) });
      }}
    >
      <p className="text-xs opacity-70">{t.form.closeNote}</p>
      {notVoted.length > 0 ? (
        <p className="text-sm" data-testid="appeal-not-voted">
          {t.form.notVotedYet(notVoted.join(', '))}
        </p>
      ) : null}
      {reverses ? (
        <Disposition
          id="close"
          value={disposition}
          onChange={(v) => {
            setDisposition(v);
            edited();
          }}
          disabled={busy}
        />
      ) : null}
      <Note
        id="close"
        value={note}
        onChange={(v) => {
          setNote(v);
          edited();
        }}
        disabled={busy}
      />
    </FormShell>
  );
}

/** Step 2 — cancelling the panel, for one of three reasons (DL8). ⛔ A written one: the server keeps none. */
export function CancelPanelForm({ busy, sending, onEdit, onSubmit }: FormProps<AppealStage2CancelRequest>): ReactElement {
  const [reason, setReason] = useState<AppealPanelCancelReason | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <FormShell
      id="cancel"
      heading={t.form.cancelHeading}
      problem={problem}
      busy={busy}
      sending={sending}
      label={t.form.submit.cancel}
      onSubmit={() => {
        if (reason === null) return setProblem(t.form.problems.cancelReason);
        setProblem(null);
        onSubmit({ reason_code: reason });
      }}
    >
      <Choices
        id="cancel"
        legend={t.form.cancelLegend}
        options={Object.fromEntries(CANCEL_REASONS.map((r) => [r, t.form.cancelReasons[r]])) as Record<AppealPanelCancelReason, string>}
        value={reason}
        onChange={(v) => {
          setReason(v);
          setProblem(null);
          onEdit();
        }}
        disabled={busy}
      />
    </FormShell>
  );
}
