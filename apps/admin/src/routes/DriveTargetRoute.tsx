// The /p/$pariwarId/drive-target route component (Story 11b.13, Task 4).
//
// A `/p/:pariwarId/`-scoped admin route, mirroring NomineeBankMaskingRoute EXACTLY. Reads the
// path-scoped `pariwarId` and threads it into the tenant-scoped API calls. A session that is OVER
// (401) bounces to /login; one that merely failed to refresh does not (`isSessionOver`).
//
// ⛔ THERE IS NO CLIENT-SIDE GRANT GATE, AND ADDING ONE WOULD BREAK THE PAGE FOR EVERYONE.
// `pariwar.manage_drive_target_visibility` is a PARIWAR-dimension grant and is therefore never present in the session's GLOBAL grant
// set — a gate modelled on the global-scope pattern (`nationalGrants.includes(...)`) would deny every operator, super_admin included.
// The REAL boundary is the server's `requirePermissionHook`.
//
// ⭐⭐ A `pariwar_admin` gets a 403 there (`2026-09-04-190` cl.7(c) reserves revealing to the Trust). The page treats it as an ORDINARY
// outcome and says who decides — ⛔ it is not rendered as an error. The address keeps its name (`2026-12-28-702` DL2), although nobody
// sets a target here since Story 11b.18: it is calculated.
//
// ⛔ Deliberately NOT linked from any nav menu — no per-Pariwar admin hub exists for any sibling tool
// (nominee-bank-masking, directory-publication, degraded-mode, feature-flags and cycle-freeze are
// all direct-URL and un-linked). This follows that convention; adding a hub is unrelated scope.

import { useNavigate, useParams } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { useEffect } from 'react';

import { isSessionOver, useSession } from '../api/hooks.js';
import { DriveTargetPage } from '../modules/drive-target/DriveTargetPage.js';

export function DriveTargetRoute(): ReactElement {
  const session = useSession();
  const navigate = useNavigate();
  const params = useParams({ strict: false }) as { pariwarId?: string };
  const pariwarId = params.pariwarId;

  // ⚠ Only a session that is OVER sends the person to sign in. A failed refresh of a session that is still held must not unmount the
  // page: the chosen switches, the reason, the key and the message about the save would be gone (code review 2026-12-28).
  const signedOut = isSessionOver(session);
  useEffect(() => {
    if (signedOut) void navigate({ to: '/login' });
  }, [signedOut, navigate]);

  if (session.isLoading) return <p role="status">Checking your session…</p>;
  if (signedOut) return <p role="status">Redirecting to sign in…</p>;
  if (!pariwarId)
    return <p role="alert">Missing Pariwar in route — cannot load the drive target.</p>;
  // `key`: a move to another Pariwar starts a new page, as on the bank-masking route. A save still in flight for the Pariwar left
  // behind cannot then be written into the next one's view.
  return <DriveTargetPage key={pariwarId} pariwarId={pariwarId} />;
}
