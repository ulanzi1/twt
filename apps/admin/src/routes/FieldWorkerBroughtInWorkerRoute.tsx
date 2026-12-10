// The /p/$pariwarId/field-workers/$fieldWorkerId/brought-in route + its session gate — Story 13.4 (Task 6.1; AC9): one worker's members.
//
// The client gate is only "is there a live session"; the server is the boundary (a District Admin is refused — F3 A's readers).
// `key={`${pariwarId}:${fieldWorkerId}`}` — the component is reused across workers, so its local state (the status filter) must start
// afresh for each.

import { useNavigate, useParams } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { useEffect } from 'react';

import { useSession } from '../api/hooks.js';
import { WorkerBroughtInPage } from '../modules/field-workers/index.js';

export function FieldWorkerBroughtInWorkerRoute(): ReactElement {
  const session = useSession();
  const navigate = useNavigate();
  const { pariwarId, fieldWorkerId } = useParams({ from: '/p/$pariwarId/field-workers/$fieldWorkerId/brought-in' });
  useEffect(() => {
    if (session.isError) void navigate({ to: '/login' });
  }, [session.isError, navigate]);
  if (session.isLoading) return <p role="status">Checking your session…</p>;
  if (session.isError) return <p role="status">Redirecting to sign in…</p>;
  return <WorkerBroughtInPage key={`${pariwarId}:${fieldWorkerId}`} pariwarId={pariwarId} fieldWorkerId={fieldWorkerId} />;
}
