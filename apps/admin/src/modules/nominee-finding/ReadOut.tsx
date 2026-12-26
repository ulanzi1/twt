// Story 6.22c — a value that may be unreadable, erased or withheld, and the words an operator reads out on a call.

import type { DeciderNote, ReadableErasable } from '@twt/contracts';
import type { ReactElement } from 'react';

import { nomineeCallsHi, nomineeFindingEn as t } from './i18n-en.js';

/** The value itself, or `null` when there is ⛔ one to say aloud. */
export const valueOf = (v: DeciderNote | ReadableErasable | null): string | null => (v !== null && v.state === 'readable' ? v.value : null);

/** A name inside a line that is SAID: the name, or the Hindi blank. */
export const spokenName = (v: DeciderNote | ReadableErasable | null, blank: keyof typeof nomineeCallsHi.blank): string => valueOf(v) ?? nomineeCallsHi.blank[blank];

export function ReadableText({ value }: { readonly value: DeciderNote | ReadableErasable }): ReactElement {
  if (value.state === 'readable') return <span className="whitespace-pre-wrap">{value.value}</span>;
  return <span className="italic">{value.state === 'withheld' ? t.withheld : value.state === 'anonymized' ? t.anonymized : t.unreadable}</span>;
}

/** Hindi, marked so: a screen reader must ⛔ read it as English. */
export function ReadOut({ testId, lines, heading }: { readonly testId: string; readonly lines: readonly string[]; readonly heading?: string }): ReactElement {
  return (
    <div className="flex flex-col gap-1 rounded border border-dashed p-2" data-testid={testId}>
      <p className="text-xs font-medium">{heading ?? t.calls.readOut}</p>
      {lines.map((line) => (
        <p key={line} lang="hi">
          {line}
        </p>
      ))}
    </div>
  );
}

/** ⭐ *"Before every call"* — who is on the line, and the only words for anybody else. ⛔ Nothing about the claim is said first. */
export function CallOpening({ name, testId }: { readonly name: string; readonly testId: string }): ReactElement {
  return (
    <>
      <ReadOut testId={`${testId}-before`} lines={[nomineeCallsHi.before(name)]} />
      <ReadOut testId={`${testId}-wrong-person`} heading={t.calls.beforeNote} lines={[nomineeCallsHi.wrongPerson]} />
    </>
  );
}

/** Whether a claim in `state` can still be talked about on a call, and whether it is already approved. */
export const callState = (state: string): { readonly open: boolean; readonly approved: boolean } => ({
  open: state !== 'denied' && state !== 'closed',
  approved: state === 'approved' || state === 'settled',
});
