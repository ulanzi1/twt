// The /p/$pariwarId/field-workers/brought-in route + its session gate — Story 13.4 (Task 6.1; AC9): "Members brought in".
//
// The keys are district / Pariwar grants (⛔ in `nationalGrants`), so the client gate is only "is there a live session"; the REAL
// boundary is the server's gate, and the page shows its own line on a 403. `key={pariwarId}` — a page reused for another Pariwar starts
// fresh (no choice carried across).

import { useNavigate, useParams } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { useEffect } from 'react';

import { useSession } from '../api/hooks.js';
import { MembersBroughtInPage } from '../modules/field-workers/index.js';

export function FieldWorkerBroughtInRoute(): ReactElement {
  const session = useSession();
  const navigate = useNavigate();
  const { pariwarId } = useParams({ from: '/p/$pariwarId/field-workers/brought-in' });
  useEffect(() => {
    if (session.isError) void navigate({ to: '/login' });
  }, [session.isError, navigate]);
  if (session.isLoading) return <p role="status">Checking your session…</p>;
  if (session.isError) return <p role="status">Redirecting to sign in…</p>;
  return <MembersBroughtInPage key={pariwarId} pariwarId={pariwarId} />;
}
