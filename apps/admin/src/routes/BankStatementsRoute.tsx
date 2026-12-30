// The Bank statements page — Story 7.14 (DL1). /p/$pariwarId/bank-statements: the helpline adds a statement, a reviewer sets one aside.
// Linked from the admin header inside a Pariwar context, UNGATED: the server's 403 is the boundary.
//
// The fee-bank-dates page's states: an expired session goes to sign-in, a 403 is ⛔ an outage, a failed refetch keeps the list on screen.
// ⛔ `<main>`: RootLayout draws the one main around every route.

import { useNavigate, useParams } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { useEffect } from 'react';

import { ApiError } from '../api/client.js';
import { useSession, useStatementDrives } from '../api/hooks.js';
import { StatementDrivesList, bankStatementsEn as t } from '../modules/bank-statements/index.js';

function BankStatementsView(): ReactElement {
  const { pariwarId } = useParams({ from: '/p/$pariwarId/bank-statements' });
  const q = useStatementDrives(pariwarId);
  const navigate = useNavigate();
  const status = q.error instanceof ApiError ? q.error.status : null;
  useEffect(() => {
    if (status === 401) void navigate({ to: '/login' });
  }, [status, navigate]);
  return (
    <section className="mx-auto max-w-4xl p-4" aria-labelledby="bank-statements-heading">
      <h1 id="bank-statements-heading" className="text-lg font-semibold">
        {t.heading}
      </h1>
      <p className="mb-4 mt-1 text-sm text-slate-600">{t.intro}</p>
      {q.isLoading ? (
        <p role="status">{t.loading}</p>
      ) : status === 403 ? (
        <p role="alert" data-testid="bank-statements-forbidden">
          {t.forbidden}
        </p>
      ) : q.data === undefined ? (
        <p role="alert" data-testid="bank-statements-error">
          {t.loadError}
        </p>
      ) : (
        <>
          {q.isError ? <p role="alert">{t.loadError}</p> : null}
          <StatementDrivesList
            key={pariwarId}
            pariwarId={pariwarId}
            drives={q.data.drives}
            truncated={q.data.truncated}
            canUpload={q.data.can_upload}
            canSetAside={q.data.can_set_aside}
            canWithdraw={q.data.can_withdraw}
            canAddList={q.data.can_add_list}
            canCheck={q.data.can_check}
          />
        </>
      )}
    </section>
  );
}

export function BankStatementsRoute(): ReactElement {
  const session = useSession();
  const navigate = useNavigate();
  useEffect(() => {
    if (session.isError) void navigate({ to: '/login' });
  }, [session.isError, navigate]);
  if (session.isLoading) return <p role="status">{t.checkingSession}</p>;
  if (session.isError) return <p role="status">{t.redirecting}</p>;
  return <BankStatementsView />;
}
