// `/p/$pariwarId/claim-appeals[?claim=<claim number>]` — Story 6.16a (AC1; DL1). `?claim=` opens one appeal (the Trustee worklist links here) and follows what is open, so
// Back closes it. ⛔ Only a session that is really over sends anybody to sign-in: what was typed in a form must survive a failed refresh (`isSessionOver`).

import { useNavigate, useParams, useSearch } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { useEffect } from 'react';

import { isSessionOver, useSession } from '../api/hooks.js';
import { AppealPage, CLAIM_NUMBER, appealEn as t } from '../modules/claim-appeal/index.js';

/** A claim number or nothing. */
export function validateClaimAppealsSearch(search: Record<string, unknown>): { claim?: string } {
  const claim = search['claim'];
  return typeof claim === 'string' && CLAIM_NUMBER.test(claim) ? { claim: claim.toLowerCase() } : {};
}

export function ClaimAppealsRoute(): ReactElement {
  const session = useSession();
  const navigate = useNavigate();
  const { pariwarId } = useParams({ strict: false }) as { pariwarId?: string };
  const { claim } = useSearch({ strict: false }) as { claim?: string };
  const over = isSessionOver(session);
  useEffect(() => {
    if (over) void navigate({ to: '/login' });
  }, [over, navigate]);
  if (session.isLoading) return <p role="status">Checking your session…</p>;
  if (over) return <p role="status">Redirecting to sign in…</p>;
  if (!pariwarId) return <p role="alert">{t.missingPariwar}</p>;
  return (
    <AppealPage
      key={pariwarId}
      pariwarId={pariwarId}
      claimCaseId={claim ?? null}
      onOpenClaim={(next) => void navigate({ to: '/p/$pariwarId/claim-appeals', params: { pariwarId }, search: next === null ? {} : { claim: next } })}
    />
  );
}
