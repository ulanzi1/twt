// The /p/$pariwarId/nominee-bank-masking route component (Story 11b.3a, Task 5).
//
// A `/p/:pariwarId/`-scoped admin route, modelled on DirectoryPublicationRoute. Reads the
// path-scoped `pariwarId` and threads it into the tenant-scoped API calls. An unauthenticated
// session (401) bounces to /login. ⚠ Two differences since Story 11b.24's code review: a session read that
// only FAILED TO REFRESH keeps the page, and the page is keyed by Pariwar (both explained below).
//
// ⛔ THERE IS NO CLIENT-SIDE GRANT GATE, AND ADDING ONE WOULD BREAK THE PAGE FOR EVERYONE.
// `pariwar.manage_nominee_bank_masking` is a PARIWAR-dimension grant and is therefore never present
// in the session's GLOBAL grant set — a gate modelled on the global-scope pattern
// (`nationalGrants.includes(...)`, correct for global-dimension permissions) would deny every
// operator, super_admin included. The REAL boundary is the server's `requirePermissionHook`; a
// non-holder sees the API's 403 surfaced as a readable page error naming the RULING.
//
// ⛔ Deliberately NOT linked from any nav menu — no per-Pariwar admin hub exists for any sibling tool
// (directory-publication, degraded-mode, feature-flags and cycle-freeze are all direct-URL and
// un-linked). This follows that convention; adding a hub is unrelated scope.

import { useNavigate, useParams } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { useEffect } from 'react';

import { isSessionOver, useSession } from '../api/hooks.js';
import { MaskingSchedulePage } from '../modules/nominee-bank-masking/MaskingSchedulePage.js';

export function NomineeBankMaskingRoute(): ReactElement {
  const session = useSession();
  const navigate = useNavigate();
  const params = useParams({ strict: false }) as { pariwarId?: string };
  const pariwarId = params.pariwarId;

  // ⚠ Only a session that is OVER sends the person to sign in. A failed refresh of a session that is still held (a lost connection
  // when the person returns to the tab) must not unmount the page: the typed text and the message about their save would be gone.
  const signedOut = isSessionOver(session);
  useEffect(() => {
    if (signedOut) void navigate({ to: '/login' });
  }, [signedOut, navigate]);

  if (session.isLoading) return <p role="status">Checking your session…</p>;
  if (signedOut) return <p role="status">Redirecting to sign in…</p>;
  if (!pariwarId)
    return <p role="alert">Missing Pariwar in route — cannot load the masking schedule.</p>;
  // `key`: a move to another Pariwar starts a new page, as on the contribution-amount route. A save still in flight for the Pariwar
  // left behind then keeps its own answer handling, and cannot be written into the next Pariwar's view (Story 11b.24 code review).
  return <MaskingSchedulePage key={pariwarId} pariwarId={pariwarId} />;
}
