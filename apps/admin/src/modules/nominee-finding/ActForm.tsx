// Story 6.22c — ONE form shape for every act on a nominee's investigation and on proof of succession.
//
// ⭐ The discipline is `FraudInvestigationPanel`'s (6.22, 6.22f), kept in one place: the ids are minted on the first SEND (⛔ at render) and kept, so a
// retry REPLAYS; a 403 `auth.step_up_required` HOLDS the write for the shared `StepUpPanel`; a refusal is shown in words, ⛔ a raw code; a failure
// that says NOTHING about the outcome (a dropped answer, a 5xx) locks the form and offers ONE "check" that re-sends the SAME body.
// ⛔ Pre-select nothing. ⛔ Keep what was typed once it is written.

import { useId, useRef, useState, type ReactElement, type ReactNode, createContext, useContext, useEffect, useMemo } from 'react';

import { ApiError } from '../../api/client.js';
import { newUuid } from '../../api/new-uuid.js';
import { holdOnce, needsStepUp, StepUpPanel, type PendingWrite } from '../workplaces/StepUpPanel.js';
import { nomineeFindingEn as t } from './i18n-en.js';

export interface ActField {
  readonly name: string;
  readonly kind: 'note' | 'line' | 'text' | 'choice' | 'select' | 'date' | 'tick';
  readonly label: string;
  readonly help?: string;
  readonly optional?: boolean;
  readonly maxLength?: number;
  /** `choice` / `select`. */
  readonly options?: readonly { readonly value: string; readonly label: string }[];
  /** Shown (and required) only while this holds. */
  readonly when?: (values: Values) => boolean;
}
export type Values = Readonly<Record<string, string>>;

/** A refusal in words, or `null` when the failure says ⛔ whether the act was written. */
export function actRefusalWords(err: unknown, table: Readonly<Record<string, string>>): string | null {
  if (!(err instanceof ApiError) || err.status >= 500) return null;
  if (err.code === 'admin.display_name_missing') return t.form.displayNameMissing;
  const reason = err.code.slice(err.code.indexOf('.') + 1);
  if (/^(nominee_investigation|succession)\./.test(err.code) && Object.prototype.hasOwnProperty.call(table, reason)) return table[reason]!;
  if (err.status === 401) return t.form.sessionExpired;
  if (err.status === 403) return t.forbidden;
  if (err.status === 429) return t.form.tooMany;
  return t.form.notSaved;
}

/**
 * Where a form that goes away with its refusal still on it hands the words. `stamp` counts the acts that have SUCCEEDED since the panel opened: a
 * refusal older than a success is ⛔ handed back beside it. ⚠ The value must keep one identity for the panel's life.
 */
export interface RefusalSink {
  readonly drop: (words: string) => void;
  readonly stamp: () => number;
}
export const DroppedRefusal = createContext<RefusalSink | null>(null);

/** The refusal on screen, remembered so that it survives the form being taken away by the reload that follows it. */
export function useDroppedRefusal(): { readonly keep: (words: string | null) => void } {
  const sink = useContext(DroppedRefusal);
  const ref = useRef<{ words: string; at: number } | null>(null);
  useEffect(
    () => () => {
      if (ref.current !== null && sink !== null && ref.current.at === sink.stamp()) sink.drop(ref.current.words);
    },
    [sink],
  );
  return useMemo(
    () => ({
      keep: (words: string | null) => {
        ref.current = words === null ? null : { words, at: sink?.stamp() ?? 0 };
      },
    }),
    [sink],
  );
}

export function ActForm<R>({
  testId,
  legend,
  intro,
  fields,
  submit,
  stepUpContext,
  refusals,
  run,
  onDone,
  onRefused,
  children,
}: {
  readonly testId: string;
  readonly legend: string;
  readonly intro?: string;
  readonly fields: readonly ActField[];
  readonly submit: string;
  /** The act needs a fresh code of this context. */
  readonly stepUpContext?: string;
  readonly refusals: Readonly<Record<string, string>>;
  /** Sends the act. `id(name)` is the same id on every try of this form. */
  readonly run: (values: Values, id: (name: string) => string) => Promise<R>;
  readonly onDone: (result: R, values: Values) => void;
  /** A typed refusal: what is on screen may be out of date. */
  readonly onRefused: () => void;
  readonly children?: ReactNode;
}): ReactElement {
  const base = useId();
  const [values, setValues] = useState<Values>({});
  const [incomplete, setIncomplete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // ⚠ A reload after a refusal can take the whole form away, words and all.
  const refusal = useDroppedRefusal();
  const [unknown, setUnknown] = useState<Values | null>(null);
  const [pending, setPending] = useState<PendingWrite>(null);
  const idsRef = useRef(new Map<string, string>());
  const id = (name: string): string => {
    if (!idsRef.current.has(name)) idsRef.current.set(name, newUuid());
    return idsRef.current.get(name)!;
  };

  const shown = fields.filter((f) => f.when === undefined || f.when(values));
  const missing = (f: ActField): boolean => f.optional !== true && (values[f.name] ?? '').trim() === '';
  const locked = busy || pending !== null || unknown !== null;

  const send = async (sent: Values): Promise<void> => {
    setBusy(true);
    setError(null);
    refusal.keep(null);
    try {
      const result = await run(sent, id);
      // Written: ⛔ a Tier-1 word stays in state, and the next act of this form is a NEW act.
      setUnknown(null);
      setValues({});
      idsRef.current.clear();
      onDone(result, sent);
    } catch (err) {
      if (needsStepUp(err)) {
        setPending(holdOnce({ owner: testId, id: Date.now(), label: submit, retry: () => void send(sent) }));
        return;
      }
      const words = actRefusalWords(err, refusals);
      if (words === null) {
        setUnknown(sent);
        return;
      }
      // ⭐ A CHECK answered "not now" (signed out, no access, too many tries) says nothing about the FIRST try: the form stays held.
      if (unknown !== null && err instanceof ApiError && [401, 403, 429].includes(err.status)) {
        setError(words);
        return;
      }
      setUnknown(null);
      setError(words);
      refusal.keep(words);
      onRefused();
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (): void => {
    if (shown.some(missing)) {
      setIncomplete(true);
      return;
    }
    setIncomplete(false);
    void send(Object.fromEntries(shown.map((f) => [f.name, values[f.name] ?? ''])));
  };

  const control = (f: ActField): ReactElement => {
    const inputId = `${base}-${f.name}`;
    const invalid = incomplete && missing(f);
    const set = (v: string) => setValues((now) => ({ ...now, [f.name]: v }));
    if (f.kind === 'choice') {
      return (
        <fieldset key={f.name} className="flex flex-col gap-1">
          <legend className="font-medium">{f.label}</legend>
          {(f.options ?? []).map((o) => (
            <label key={o.value} className="flex items-center gap-2">
              <input
                type="radio"
                name={inputId}
                value={o.value}
                checked={values[f.name] === o.value}
                aria-invalid={invalid}
                onChange={() => set(o.value)}
                data-testid={`${testId}-${f.name}-${o.value}`}
              />
              {o.label}
            </label>
          ))}
        </fieldset>
      );
    }
    if (f.kind === 'tick') {
      return (
        <label key={f.name} className="flex items-center gap-2">
          <input type="checkbox" checked={values[f.name] === 'yes'} aria-invalid={invalid} onChange={(e) => set(e.target.checked ? 'yes' : '')} data-testid={`${testId}-${f.name}`} />
          {f.label}
        </label>
      );
    }
    const common = {
      id: inputId,
      className: 'rounded border p-2',
      value: values[f.name] ?? '',
      'aria-invalid': invalid,
      'aria-describedby': f.help === undefined ? undefined : `${inputId}-help`,
      'data-testid': `${testId}-${f.name}`,
    };
    return (
      <div key={f.name} className="flex flex-col gap-1">
        <label htmlFor={inputId} className="font-medium">
          {f.label}
        </label>
        {f.kind === 'select' ? (
          <select {...common} onChange={(e) => set(e.target.value)}>
            <option value="">{t.succession.relationshipPick}</option>
            {(f.options ?? []).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        ) : f.kind === 'text' || f.kind === 'date' ? (
          <input {...common} type={f.kind} autoComplete="off" maxLength={f.maxLength} onChange={(e) => set(e.target.value)} />
        ) : (
          <textarea {...common} rows={f.kind === 'line' ? 2 : 3} maxLength={f.maxLength ?? 2000} onChange={(e) => set(e.target.value)} />
        )}
        {f.help !== undefined ? (
          <p id={`${inputId}-help`} className="text-xs">
            {f.help}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-2">
      <fieldset className="flex flex-col gap-2 rounded border p-3" disabled={locked} data-testid={testId}>
        <legend className="font-semibold">{legend}</legend>
        {intro !== undefined ? <p className="text-xs">{intro}</p> : null}
        {children}
        {shown.map(control)}
        {incomplete ? (
          <p role="alert" className="text-status-fail-fg" data-testid={`${testId}-incomplete`}>
            {t.form.incomplete}
          </p>
        ) : null}
        <button type="button" className="self-start rounded border px-3 py-1" onClick={onSubmit} data-testid={`${testId}-submit`}>
          {busy ? t.form.sending : submit}
        </button>
      </fieldset>
      {pending !== null && stepUpContext !== undefined ? (
        <StepUpPanel context={stepUpContext} pending={pending} onDone={() => setPending(null)} onCancel={() => setPending(null)} testId={`${testId}-step-up`} />
      ) : null}
      {error !== null ? (
        <p role="alert" className="text-status-fail-fg" data-testid={`${testId}-refused`}>
          {error}
        </p>
      ) : null}
      {unknown !== null ? (
        <div role="alert" className="flex flex-col gap-1" data-testid={`${testId}-unknown`}>
          <p>{t.form.unknown}</p>
          <button type="button" className="self-start rounded border px-3 py-1" disabled={busy || pending !== null} onClick={() => void send(unknown)} data-testid={`${testId}-check`}>
            {t.form.check}
          </button>
        </div>
      ) : null}
    </div>
  );
}
