// The page of one statement the system could not read — Story 7.17 (DL1). /p/$pariwarId/bank-statements/$statementEventId, opened from the Bank statements list.
// Its states are that page's: an expired session goes to sign-in, a 403 is ⛔ an outage, a failed reload keeps the page on screen.

import { Link, useNavigate, useParams } from '@tanstack/react-router';
import type { DriveStatement, StatementDrive } from '@twt/contracts';
import type { ReactElement } from 'react';
import { useEffect, useRef } from 'react';

import { ApiError } from '../api/client.js';
import { useSession, useStatementDrives } from '../api/hooks.js';
import { StatementFile, bankStatementsEn as t } from '../modules/bank-statements/index.js';

function StatementFileView(): ReactElement {
  const { pariwarId, statementEventId } = useParams({ from: '/p/$pariwarId/bank-statements/$statementEventId' });
  const q = useStatementDrives(pariwarId);
  const navigate = useNavigate();
  const status = q.error instanceof ApiError ? q.error.status : null;
  useEffect(() => {
    if (status === 401) void navigate({ to: '/login' });
  }, [status, navigate]);
  const drive = q.data?.drives.find((d) => d.statements.some((s) => s.statement_event_id === statementEventId));
  const statement = drive?.statements.find((s) => s.statement_event_id === statementEventId);
  // ⭐ A drive that was verified leaves the list. The page stays, as one that waits for nothing: a write in flight, and what it came to, would go with it.
  const last = useRef<{ readonly drive: StatementDrive; readonly statement: DriveStatement } | null>(null);
  useEffect(() => {
    if (drive !== undefined && statement !== undefined) last.current = { drive, statement };
  }, [drive, statement]);
  const before = last.current?.statement.statement_event_id === statementEventId ? last.current : null;
  const shown = drive !== undefined && statement !== undefined ? { drive, statement } : before && { ...before, statement: { ...before.statement, hand_reading: null } };
  return (
    <section className="mx-auto max-w-4xl p-4" aria-labelledby="statement-file-heading">
      <h1 id="statement-file-heading" className="mb-2 text-lg font-semibold">
        {t.handReading.heading}
      </h1>
      {q.isLoading ? (
        <p role="status">{t.loading}</p>
      ) : status === 403 ? (
        <p role="alert" data-testid="statement-file-forbidden">
          {t.forbidden}
        </p>
      ) : q.data === undefined ? (
        <p role="alert" data-testid="statement-file-error">
          {t.loadError}
        </p>
      ) : (
        <>
          {q.isError ? <p role="alert">{t.loadError}</p> : null}
          {shown !== null ? (
            <StatementFile key={statementEventId} pariwarId={pariwarId} drive={shown.drive} statement={shown.statement} canAddList={q.data.can_add_list} canCheck={q.data.can_check} />
          ) : (
            <p data-testid="statement-file-gone">
              {t.handReading.notWaiting}{' '}
              <Link to="/p/$pariwarId/bank-statements" params={{ pariwarId }} className="underline">
                {t.handReading.backToList}
              </Link>
            </p>
          )}
        </>
      )}
    </section>
  );
}

export function StatementFileRoute(): ReactElement {
  const session = useSession();
  const navigate = useNavigate();
  useEffect(() => {
    if (session.isError) void navigate({ to: '/login' });
  }, [session.isError, navigate]);
  if (session.isLoading) return <p role="status">{t.checkingSession}</p>;
  if (session.isError) return <p role="status">{t.redirecting}</p>;
  return <StatementFileView />;
}
