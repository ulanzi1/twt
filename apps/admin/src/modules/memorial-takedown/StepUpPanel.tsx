// The take-down screen's step-up panel, PARAMETERISED BY THE ACT IT CONFIRMS (Story 11b.5b KR2 / KR4 / Trap 14). Until 11b.5b the
// panel was written inline and hard-wired to the take-down: its verify called `decideWith('taken_down')`. A step-up is a 5-minute
// session WINDOW under one context, so each act owns its context, its prompt and what runs after the code is verified — reused as
// it was, a removal's step-up would have TAKEN THE MEMORIAL DOWN. Each caller passes its own request / verify mutations (their
// error and sent states are its own) and its own `onVerified`.

import { useState, type ReactElement } from 'react';

import { resolveEn as t } from './i18n-en.js';

interface MutationLike<TArg> {
  readonly isPending: boolean;
  readonly isError: boolean;
  reset(): void;
  mutate(arg: TArg, opts?: { onSuccess?: () => void }): void;
}

export function StepUpPanel({
  neededKey,
  testId,
  request,
  verify,
  onVerified,
}: {
  /** The act's own prompt — ⛔ never another act's (`takedown.stepUp.needed` says "Taking a memorial down…"). */
  readonly neededKey: string;
  readonly testId: string;
  /** Requests the OTP under THIS act's context (a client helper that imports the context constant — ⛔ never a literal). */
  readonly request: MutationLike<void>;
  readonly verify: MutationLike<string>;
  /** What runs once the code is verified — THIS act, retried with its same Idempotency-Key. */
  readonly onVerified: () => void;
}): ReactElement {
  const [otp, setOtp] = useState('');
  return (
    <>
      <div role="alert" data-testid={testId}>
        <p>
          {t(neededKey)}{' '}
          <button
            type="button"
            onClick={() => {
              verify.reset();
              request.mutate();
            }}
          >
            {t('takedown.stepUp.send')}
          </button>
        </p>
        <label>
          {t('takedown.stepUp.code')} <input value={otp} onChange={(e) => setOtp(e.target.value)} inputMode="numeric" />
        </label>{' '}
        <button
          type="button"
          disabled={otp.trim() === '' || verify.isPending}
          onClick={() =>
            verify.mutate(otp.trim(), {
              onSuccess: () => {
                setOtp('');
                onVerified();
              },
            })
          }
        >
          {t('takedown.stepUp.verify')}
        </button>
      </div>
      {request.isError && <p role="alert">{t('takedown.stepUp.sendError')}</p>}
      {verify.isError && <p role="alert">{t('takedown.stepUp.verifyError')}</p>}
    </>
  );
}
