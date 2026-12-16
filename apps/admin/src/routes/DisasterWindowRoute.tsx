// Story 14.1 (AC9) — `/p/$pariwarId/disaster-window` (the DegradedModeRoute shape: session check, then the page).
import { useNavigate, useParams } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { useEffect } from 'react';

import { useSession } from '../api/hooks.js';
import { DisasterWindowPage } from '../modules/disaster-window/index.js';

export function DisasterWindowRoute(): ReactElement {
  const session = useSession();
  const navigate = useNavigate();
  const params = useParams({ strict: false }) as { pariwarId?: string };
  const pariwarId = params.pariwarId;

  useEffect(() => {
    if (session.isError) void navigate({ to: '/login' });
  }, [session.isError, navigate]);

  if (session.isLoading) return <p role="status">Checking your session…</p>;
  if (session.isError) return <p role="status">Redirecting to sign in…</p>;
  if (!pariwarId) return <p role="alert">Missing Pariwar in route — cannot load the disaster window.</p>;
  // `key`: a route-param change must start a FRESH page (form, step-up panel and the re-sendable act are per Pariwar).
  return <DisasterWindowPage key={pariwarId} pariwarId={pariwarId} />;
}
