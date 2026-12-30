// What every write on the Bank statements pages shares — Story 7.14, moved here by Story 7.17: the lock while it is in flight or held, the step-up, the focus.

import type { StatementDrive } from '@twt/contracts';
import { useEffect, useRef, useState, type ReactElement } from 'react';

import { holdKey, StepUpPanel, type PendingWrite } from '../workplaces/StepUpPanel.js';

/** What an act on the list came to. A write's answer always closes the form: the list on screen may no longer be true. */
export type OnOutcome = (kind: 'done' | 'refused', text: string) => void;

/** What every form of the list is given. */
export interface FormProps {
  readonly pariwarId: string;
  readonly drive: StatementDrive;
  readonly onClose: () => void;
  readonly onOutcome: OnOutcome;
  readonly onBusyChange: (busy: boolean) => void;
}

/** The in-flight / held state the forms share: the lock, the step-up hold, and where the focus goes. */
export function useWrite(onBusyChange: (busy: boolean) => void) {
  const [sending, setSending] = useState(false);
  const [pending, setPending] = useState<PendingWrite>(null);
  const busy = sending || pending !== null;
  useEffect(() => {
    onBusyChange(busy);
  }, [busy, onBusyChange]);
  useEffect(() => () => onBusyChange(false), [onBusyChange]);
  // Real Chrome drops the focus to <body> when the focused button is disabled (jsdom keeps it): it returns to the form's button once the
  // form is usable again, and moves into the step-up panel when a write is held.
  const submitRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const wasBusy = useRef(false);
  const held = pending === null ? null : holdKey(pending);
  useEffect(() => {
    if (held !== null) panelRef.current?.querySelector<HTMLElement>('button, input')?.focus();
    else if (wasBusy.current && !busy) submitRef.current?.focus();
    wasBusy.current = busy;
  }, [held, busy]);
  return { busy, sending, setSending, pending, setPending, submitRef, panelRef };
}

export function Held({ write, context }: { write: ReturnType<typeof useWrite>; context: string }): ReactElement | null {
  if (write.pending === null) return null;
  return (
    <div ref={write.panelRef} className="contents">
      <StepUpPanel
        key={holdKey(write.pending)}
        context={context}
        pending={write.pending}
        onDone={() => write.setPending(null)}
        onCancel={() => write.setPending(null)}
        testId="bank-statements-step-up"
      />
    </div>
  );
}
