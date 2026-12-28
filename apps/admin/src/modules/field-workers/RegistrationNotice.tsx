// The two buttons of a "did not ask for a registration" notice — Story 13.9 (AC13, I19; `2026-12-29-709` Q7, `-710`).
//
//   · "Show name and number" — one press, one audited read: the name the WORKER typed, and the number of the person who said they did not ask. Two lines
//     that say whose each is: with a mistyped number they are two people. Kept in component state only, and gone on Hide, when the tab is hidden or the
//     notice leaves the screen; an answer that arrives after that is dropped. ⛔ A query, so no cache ever holds it.
//   · "View worker" — the worker's audited panel in place. An officer whose worker has moved since is told so.
// Information only: neither button does anything to the worker.

import type { FieldWorkerNoticeItem, FieldWorkerNoticePersonResponse } from '@twt/contracts';
import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';

import { showRefusedRegistrationPerson } from '../../api/client.js';
import { fieldWorkerRequestsPath } from '../../routes/login-next.js';
import { formatIstDateTime, refusedRegistrationGuidance } from './derive.js';
import { resolveEn as t } from './i18n-en.js';
import { useSignInRedirect } from './sign-in.js';
import { WorkerDetail } from './WorkerDetail.js';

type Shown = { kind: 'idle' } | { kind: 'loading' } | { kind: 'answer'; answer: FieldWorkerNoticePersonResponse } | { kind: 'refused'; text: string; signIn: boolean };

const BUTTON = 'rounded border px-2 py-0.5 text-xs';

export function RegistrationNotice({ pariwarId, notice }: { pariwarId: string; notice: FieldWorkerNoticeItem }): ReactElement {
  const [shown, setShown] = useState<Shown>({ kind: 'idle' });
  const [worker, setWorker] = useState(false);
  const workerButton = useRef<HTMLButtonElement>(null);
  /** Bumped by every press, Hide and hidden tab: only the current one's answer is taken. */
  const press = useRef(0);
  useSignInRedirect(shown.kind === 'refused' && shown.signIn, fieldWorkerRequestsPath(pariwarId));

  const hide = (): void => {
    press.current += 1;
    setShown({ kind: 'idle' });
  };
  useEffect(() => {
    const onVisibility = (): void => {
      if (document.visibilityState === 'hidden') hide();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      press.current += 1;
    };
  }, []);

  const show = (): void => {
    const mine = ++press.current;
    setShown({ kind: 'loading' });
    showRefusedRegistrationPerson(pariwarId, notice.notice_id).then(
      (answer) => {
        if (press.current === mine) setShown({ kind: 'answer', answer });
      },
      (error: unknown) => {
        if (press.current !== mine) return;
        const g = refusedRegistrationGuidance(error);
        setShown({ kind: 'refused', text: g.text, signIn: g.signIn === true });
      },
    );
  };

  const date = notice.created_at === null ? '' : formatIstDateTime(notice.created_at);
  const personId = `fw-notice-person-${notice.notice_id}`;
  const workerId = `fw-notice-worker-${notice.notice_id}`;
  const open = shown.kind === 'answer';
  return (
    <div className="flex flex-col gap-1">
      <p className="flex flex-wrap gap-2">
        {/* ONE button that stays: focus is never lost to a swap. */}
        <button type="button" className={BUTTON} aria-expanded={open} aria-controls={personId} aria-disabled={shown.kind === 'loading'} onClick={shown.kind === 'loading' ? undefined : open ? hide : show} data-testid="fw-notice-person">
          {shown.kind === 'loading' ? t('fw.notices.person.loading') : t(open ? 'fw.notices.person.hide' : 'fw.notices.person.show')}
          <span className="sr-only"> {t('fw.notices.worker.viewFor', { date })}</span>
        </button>
        <button type="button" ref={workerButton} className={BUTTON} aria-expanded={worker} aria-controls={worker ? workerId : undefined} onClick={() => setWorker((v) => !v)} data-testid="fw-notice-worker">
          {t(worker ? 'fw.notices.worker.hide' : 'fw.notices.worker.view')}
          <span className="sr-only"> {t('fw.notices.worker.viewFor', { date })}</span>
        </button>
      </p>
      {/* Mounted empty, so the answer is announced when it comes. */}
      <div id={personId} role="status" data-testid="fw-notice-person-answer">
        {shown.kind === 'refused' && <p className="text-status-fail-fg">{shown.text}</p>}
        {open && shown.answer.status === 'no_longer_kept' && <p>{t('fw.notices.person.noLongerKept')}</p>}
        {open && shown.answer.status === 'kept' && (
          <>
            <p>{shown.answer.typedName === null ? t('fw.notices.person.nameDeleted') : t('fw.notices.person.name', { name: shown.answer.typedName })}</p>
            <p>{t('fw.notices.person.mobile', { mobile: shown.answer.mobile })}</p>
          </>
        )}
      </div>
      {worker && (
        <div id={workerId}>
          <WorkerDetail
            pariwarId={pariwarId}
            fieldWorkerId={notice.field_worker_id}
            surface="notice"
            onClose={() => {
              setWorker(false);
              workerButton.current?.focus();
            }}
          />
        </div>
      )}
    </div>
  );
}
