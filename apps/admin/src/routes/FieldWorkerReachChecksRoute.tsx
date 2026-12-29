// The /p/$pariwarId/field-workers/not-reached route + its session gate — Story 13.6a (Task 5): the people a worker cannot reach. As its siblings: the
// field-worker keys are district / Pariwar grants, so the client gate is only "is there a live session"; the REAL boundary is the server's list gate.
// `key={pariwarId}` — a page reused for another Pariwar starts fresh.

import { useNavigate, useParams } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { useEffect } from 'react';

import { useSession } from '../api/hooks.js';
import { ReachChecksPage } from '../modules/field-workers/index.js';

export function FieldWorkerReachChecksRoute(): ReactElement {
  const session = useSession();
  const navigate = useNavigate();
  const { pariwarId } = useParams({ from: '/p/$pariwarId/field-workers/not-reached' });
  useEffect(() => {
    if (session.isError) void navigate({ to: '/login' });
  }, [session.isError, navigate]);
  if (session.isLoading) return <p role="status">Checking your session…</p>;
  if (session.isError) return <p role="status">Redirecting to sign in…</p>;
  return <ReachChecksPage key={pariwarId} pariwarId={pariwarId} />;
}
