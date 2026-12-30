// App shell / chrome (Story 1.11b, DD-1) — the top bar + a nav region that will
// grow as more admin modules land. The "Verify audit-log integrity" nav entry is
// gated CLIENT-SIDE on the `audit.verify` grant (AC-1 / DD-6 — advisory). A
// route-level error boundary (§4.9) wraps the outlet so a thrown render error
// degrades to a recoverable message instead of a blank screen.

import { fraudInvestigationEn } from '../modules/claim-verification/i18n-en.js';
import { nomineeFindingEn } from '../modules/nominee-finding/i18n-en.js';
import { fraudRegisterEn } from '../modules/fraud-register/i18n-en.js';
import { appealEn } from '../modules/claim-appeal/i18n-en.js';
import { lapseExceptionsEn } from '../modules/lapse-exceptions/i18n-en.js';
import { identityCheckEn } from '../modules/identity-checks/i18n-en.js';
import { Link, Outlet, useNavigate, useParams, useRouter } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { useState } from 'react';

import * as api from '../api/client.js';
import { activeDisasterWindowsKey, hasAuditVerify, hasBreachManage, hasPariwarProvision, missingFixedAmountKey, sessionKey, surveysWaitingKey, useSession } from '../api/hooks.js';
import { correctionChaseEn } from '../modules/correction-chase/i18n-en.js';
import { correctionClosureEn } from '../modules/correction-closure/i18n-en.js';
import { certificateRemindersEn } from '../modules/certificate-reminders/i18n-en.js';
import { bankStatementsEn } from '../modules/bank-statements/i18n-en.js';
import { feeBankDatesEn } from '../modules/fee-bank-dates/i18n-en.js';
import { approvalWarningReasonsEn } from '../modules/approval-warning-reasons/i18n-en.js';
import { questionnaireVersionsEn } from '../modules/questionnaire-versions/i18n-en.js';
import { resolveEn as memorialReviewEn } from '../modules/memorial-review/i18n-en.js';
import { resolveEn as memorialTakedownEn } from '../modules/memorial-takedown/i18n-en.js';
import { workplaceRequestsEn, workplacesEn } from '../modules/workplaces/i18n-en.js';
import { resolveEn as modulesEn } from '../modules/marketplace/i18n-en.js';
import { resolveEn as fieldWorkersEn } from '../modules/field-workers/i18n-en.js';
import { DisasterWindowBanner } from '../modules/disaster-window/DisasterWindowBanner.js';
import { disasterWindowEn } from '../modules/disaster-window/i18n-en.js';
import { MissingAmountBanner } from '../modules/pool-fixed-amount/MissingAmountBanner.js';
import { resolveEn as fixedAmountEn } from '../modules/pool-fixed-amount/i18n-en.js';
import { PollsWaitingBanner } from '../modules/surveys/PollsWaitingBanner.js';
import { resolveEn as surveysEn } from '../modules/surveys/i18n-en.js';

function TopBar(): ReactElement {
  const session = useSession();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const authed = Boolean(session.data);
  const canVerify = hasAuditVerify(session.data?.nationalGrants);
  const canProvision = hasPariwarProvision(session.data?.nationalGrants);
  // Story 14.3 — the breach register: the GLOBAL `breach.manage` grant (Super Admin only). Advisory; the server is the boundary.
  const canManageBreaches = hasBreachManage(session.data?.nationalGrants);
  // Story 6.19c (AC8c) — the Super Admin's held claims are a GLOBAL role's queue: reachable from the TOP LEVEL (a Pariwar
  // picker) on the national grant — advisory, the server's key check is the boundary.
  const canReviewEscalations = session.data?.nationalGrants.includes('claim.review_escalated_closure') ?? false;
  // Story 6.23a (NW17) — the warning-reason list is per-Pariwar AND Super-Admin-only: the link needs BOTH a Pariwar
  // context (10.11's `useParams`) AND the national grant (6.19c's line above — `super_admin` is a global-scope bundle,
  // so its keys reach `nationalGrants`). Advisory — the server's key check is the boundary.
  const canManageWarningReasons = session.data?.nationalGrants.includes('approval_warning_reason.manage') ?? false;
  // Story 6.36c — the workplace LIST is Super-Admin-only (the national grant, as above); the REQUESTS queue is a Pariwar
  // Admin's — a Pariwar grant is ⛔ in `nationalGrants`, so its link is UNGATED inside a Pariwar context (the
  // closure-decisions precedent; the server's 403 is the gate).
  const canManageWorkplaces = session.data?.nationalGrants.includes('workplace.manage') ?? false;
  // Story 14.1a (AC9; DL6 A) — the disaster-window link is UNGATED inside a Pariwar context: `disaster.declare` is now a Pariwar Admin's
  // key and `disaster.record_decision` the Trustee Panel's (PQ4 B, `-595` item 5), both PARIWAR grants, which are ⛔ in `nationalGrants`
  // (`deferred-work.md` C5). The server's 403 is the gate and the page renders "no access" (the Trustee-Lite worklist precedent).
  // Story 10.11 — the Trustee-Lite nav entry. The two entries above are gated on NATIONAL grants and
  // link to un-scoped routes; the worklist is per-Pariwar, so it can only be linked from inside a
  // Pariwar context. `strict: false` reads the CURRENT match's params without pinning this shared
  // layout to one route, so the link appears on any `/p/$pariwarId/...` surface and is absent
  // elsewhere. No client-side grant gate: the six section keys are checked per-section on the server,
  // and a trustee holding even one of them has a worklist worth opening.
  const { pariwarId } = useParams({ strict: false }) as { pariwarId?: string };
  const [logoutError, setLogoutError] = useState(false);

  async function onLogout(): Promise<void> {
    setLogoutError(false);
    try {
      await api.logout();
      // The banner's windows are the SIGNED-OUT admin's — drop them now (a failed session refetch keeps its old `data`, and the
      // layout stays mounted on /login), ⛔ show them to the next admin.
      queryClient.removeQueries({ queryKey: activeDisasterWindowsKey });
      queryClient.removeQueries({ queryKey: missingFixedAmountKey }); // Story 7.20 — the same for the Pariwars with no contribution amount
      queryClient.removeQueries({ queryKey: surveysWaitingKey }); // Story 7.22 — and for the polls that waited for them
      await queryClient.invalidateQueries({ queryKey: sessionKey });
      void navigate({ to: '/login' });
    } catch {
      // Logout failed (network error or CSRF fetch failure) — session is still
      // live; tell the user so they don't walk away believing they signed out.
      setLogoutError(true);
    }
  }

  return (
    // Story 11b.8 (Task 6 web audit; WCAG 1.4.10 Reflow) — the primary nav NEVER wrapped: the page scrolled sideways at every
    // tested width, even 1280 (scrollWidth 1480 for a pariwar_admin, 1966 for a super_admin). The header, its left group and the
    // nav now wrap onto further lines instead. Nothing is added or removed.
    <header className="flex flex-wrap items-center justify-between gap-y-2 border-b bg-white px-6 py-3">
      <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-2">
        <span className="font-bold">TWT Admin</span>
        <nav aria-label="Primary" className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {canVerify && (
            <Link to="/audit/integrity" className="text-sm underline" data-testid="nav-integrity">
              Verify audit-log integrity
            </Link>
          )}
          {canProvision && (
            <Link to="/provisioning" className="text-sm underline" data-testid="nav-provisioning">
              Provisioning
            </Link>
          )}
          {canManageBreaches && (
            <Link to="/data-protection/breaches" className="text-sm underline" data-testid="nav-data-protection">
              Data protection
            </Link>
          )}
          {pariwarId && (
            <Link
              to="/p/$pariwarId/trustee"
              params={{ pariwarId }}
              className="text-sm underline"
              data-testid="nav-trustee"
            >
              Trustee worklist
            </Link>
          )}
          {/* Story 6.19b (AC8b, D11) — the CORRECTION QUEUE, linked inside a Pariwar context (the 6.18 deferred item
              "Nothing in the admin app links to the correction queue"). ⚠ ONLY on a `/p/<pariwarId>/…` page, like
              its siblings here — ⛔ no entry point from `/` (it lands on `/audit/integrity`). ⭐ The queues are the
              staff channel: every due reminder, letter chase and escalation is ON this page. The server's key check
              is the boundary. */}
          {pariwarId && (
            <Link
              to="/p/$pariwarId/claims/under-correction"
              params={{ pariwarId }}
              className="text-sm underline"
              data-testid="nav-correction-queue"
            >
              {correctionChaseEn.queue.nav}
            </Link>
          )}
          {/* Story 6.22 (DL10 (iv)) — the District Admin's work-list of claims flagged for investigation; ⛔ a flag would
              otherwise reach no one (the console is entered by claim id). The server's key check is the boundary. */}
          {pariwarId && (
            <Link to="/p/$pariwarId/fraud-investigations" params={{ pariwarId }} className="text-sm underline" data-testid="nav-fraud-investigations">
              {fraudInvestigationEn.workList.nav}
            </Link>
          )}
          {/* Story 6.22c (N8) — the nominee work-list of every office that acts. The server's key check is the boundary. */}
          {pariwarId && (
            <Link to="/p/$pariwarId/nominee-work" params={{ pariwarId }} className="text-sm underline" data-testid="nav-nominee-work">
              {nomineeFindingEn.nav}
            </Link>
          )}
          {/* Story 6.22d (AC11) — the fraud register (the member bans), UNGATED inside a Pariwar context: its keys are Pariwar grants
              (⛔ in `nationalGrants`), so the server's 403 is the gate and the page says "no access". */}
          {pariwarId && (
            <Link to="/p/$pariwarId/fraud-register" params={{ pariwarId }} className="text-sm underline" data-testid="nav-fraud-register">
              {fraudRegisterEn.nav}
            </Link>
          )}
          {/* Story 6.39c (AC10) — the trustees' cases about lapsed memberships. UNGATED inside a Pariwar context (its key is a Pariwar grant): the
              server's 403 is the gate and the page says who can open it. */}
          {pariwarId && (
            <Link to="/p/$pariwarId/lapse-exceptions" params={{ pariwarId }} className="text-sm underline" data-testid="nav-lapse-exceptions">
              {lapseExceptionsEn.nav}
            </Link>
          )}
          {/* Story 6.16a (AC1; DL1) — the appeals of refused claims. UNGATED inside a Pariwar context, as above: the page says who can open it. */}
          {pariwarId && (
            <Link to="/p/$pariwarId/claim-appeals" params={{ pariwarId }} className="text-sm underline" data-testid="nav-claim-appeals">
              {appealEn.nav}
            </Link>
          )}
          {/* Story 3.13 (DL13) — the identity-check queue (FR-2's trustee-action queue): every member whose typed-in identity
              nobody has confirmed. ⛔ A page in the router alone has ⛔ way in from the console (#69 (g)). The server's key check
              is the boundary (District / Pariwar Admins check; verifiers and helpline operators arrange). */}
          {pariwarId && (
            <Link to="/p/$pariwarId/identity-checks" params={{ pariwarId }} className="text-sm underline" data-testid="nav-identity-checks">
              {identityCheckEn.nav}
            </Link>
          )}
          {/* Story 6.19c (AC8c) — the closure's queues, linked INSIDE a Pariwar context (`deferred-work.md` 6.18 chunk 3):
              the Pariwar Admin's closure decisions, the named directee's inbox, the District Admin's closure letters,
              and this Pariwar's held claims. The server's key check is the boundary; each page shows its own "no access". */}
          {pariwarId && (
            <Link to="/p/$pariwarId/correction/closures" params={{ pariwarId }} className="text-sm underline" data-testid="nav-closure-decisions">
              {correctionClosureEn.strip.nav}
            </Link>
          )}
          {pariwarId && (
            <Link to="/p/$pariwarId/correction/directions" params={{ pariwarId }} className="text-sm underline" data-testid="nav-direction-inbox">
              {correctionClosureEn.inbox.nav}
            </Link>
          )}
          {pariwarId && (
            <Link to="/p/$pariwarId/correction/closure-letters" params={{ pariwarId }} className="text-sm underline" data-testid="nav-closure-letters">
              {correctionClosureEn.letters.nav}
            </Link>
          )}
          {/* Story 6.19d (AC5) — the District Admin's certificate reminders, inside a Pariwar context only. */}
          {pariwarId && (
            <Link to="/p/$pariwarId/certificate-reminders" params={{ pariwarId }} className="text-sm underline" data-testid="nav-certificate-reminders">
              {certificateRemindersEn.nav}
            </Link>
          )}
          {/* Story 7.14 (DL1) — the drives' bank statements, inside a Pariwar context. UNGATED: the server's 403 is the boundary. */}
          {pariwarId && (
            <Link to="/p/$pariwarId/bank-statements" params={{ pariwarId }} className="text-sm underline" data-testid="nav-bank-statements">
              {bankStatementsEn.nav}
            </Link>
          )}
          {/* Story 6.39a (DL10) — the finance officer's bank dates, inside a Pariwar context only. UNGATED: the server's 403 is
              the boundary (without the link the page is reachable by a typed URL only). */}
          {pariwarId && (
            <Link to="/p/$pariwarId/fee-bank-dates" params={{ pariwarId }} className="text-sm underline" data-testid="nav-fee-bank-dates">
              {feeBankDatesEn.nav}
            </Link>
          )}
          {/* Story 6.33 (QE16) — UNGATED: the server's 403 is the boundary (a Pariwar Admin proposes, the Super Admin publishes). */}
          {pariwarId && (
            <Link to="/p/$pariwarId/questionnaires" params={{ pariwarId }} className="text-sm underline" data-testid="nav-questionnaires">
              {questionnaireVersionsEn.nav}
            </Link>
          )}
          {/* Story 12.2 — UNGATED inside a Pariwar context: `module.manage` is a Pariwar grant (⛔ in `nationalGrants`); the
              server's 403 is the boundary. */}
          {pariwarId && (
            <Link to="/p/$pariwarId/modules" params={{ pariwarId }} className="text-sm underline" data-testid="nav-modules">
              {modulesEn('module.list.title')}
            </Link>
          )}
          {/* Story 13.1a — UNGATED inside a Pariwar context: the field-worker keys are district / Pariwar grants (⛔ in
              `nationalGrants`); the server's 403 is the boundary, and each page links to the other two (AD11). */}
          {pariwarId && (
            <Link to="/p/$pariwarId/field-workers" params={{ pariwarId }} className="text-sm underline" data-testid="nav-field-workers">
              {fieldWorkersEn('fw.nav')}
            </Link>
          )}
          {pariwarId && canManageWarningReasons && (
            <Link to="/p/$pariwarId/approval-warning-reasons" params={{ pariwarId }} className="text-sm underline" data-testid="nav-approval-warning-reasons">
              {approvalWarningReasonsEn.nav}
            </Link>
          )}
          {/* Story 7.20 (W9) — UNGATED inside a Pariwar context: the server's 403 is the boundary. A Pariwar Admin
              may look (Story 7.21, DL2 A). */}
          {pariwarId && (
            <Link to="/p/$pariwarId/pool-fixed-amount" params={{ pariwarId }} className="text-sm underline" data-testid="nav-fixed-amount">
              {fixedAmountEn('fixedAmount.nav')}
            </Link>
          )}
          {/* Story 7.22 (AC 18) — UNGATED inside a Pariwar context (the "Trustee worklist" precedent): its keys are Pariwar grants, ⛔ in `nationalGrants`, so the
              server's 403 is the boundary and the page says who can open it. */}
          {pariwarId && (
            <Link to="/p/$pariwarId/surveys" params={{ pariwarId }} className="text-sm underline" data-testid="nav-polls">
              {surveysEn('survey.title')}
            </Link>
          )}
          {pariwarId && (
            <Link to="/p/$pariwarId/disaster-window" params={{ pariwarId }} className="text-sm underline" data-testid="nav-disaster-window">
              {disasterWindowEn.nav}
            </Link>
          )}
          {pariwarId && canManageWorkplaces && (
            <Link to="/p/$pariwarId/workplaces" params={{ pariwarId }} className="text-sm underline" data-testid="nav-workplaces">
              {workplacesEn.nav}
            </Link>
          )}
          {pariwarId && (
            <Link to="/p/$pariwarId/workplace-requests" params={{ pariwarId }} className="text-sm underline" data-testid="nav-workplace-requests">
              {workplaceRequestsEn.nav}
            </Link>
          )}
          {pariwarId && canReviewEscalations && (
            <Link to="/p/$pariwarId/correction/escalations" params={{ pariwarId }} className="text-sm underline" data-testid="nav-escalations">
              {correctionClosureEn.escalation.nav}
            </Link>
          )}
          {!pariwarId && canReviewEscalations && (
            <Link to="/correction/escalations" className="text-sm underline" data-testid="nav-escalations-top">
              {correctionClosureEn.escalation.nav}
            </Link>
          )}
          {/* Story 6.20 (AC7, D14) — the Pariwar Admin's two nominee pages. ⭐ Linked here because the
              refusal list is the `-239` console surface (it presents the note and reason; the NOTICE is
              Story 6.25's email, which links to it) and the queue is the only way to FIND a correction
              waiting at step 2 (code review 2026-09-24: both were reachable only by a typed URL). The
              server's key check is the boundary; each page shows its own "no access" state. */}
          {/* Story 11b.4 (AC9) — the Trustee Panel's family-memorial queue. ⭐ REQUIRED and ⛔ key-gated: a Pariwar grant
              is ⛔ in `nationalGrants`, so a key-gated link would show only to `super_admin` (the trustee link's precedent).
              The server's `memorial.review` check is the boundary; the page shows its own "no access" on a 403. */}
          {pariwarId && (
            <Link
              to="/p/$pariwarId/memorial-reviews"
              params={{ pariwarId }}
              className="text-sm underline"
              data-testid="nav-memorial-reviews"
            >
              {memorialReviewEn('memorial.nav')}
            </Link>
          )}
          {/* Story 11b.4a (AC11) — the helpline's memorial take-downs. ⛔ Not key-gated, for the same reason as the line above:
              the server's `memorial.takedown` check is the boundary; the page shows its own "no access" on a 403. */}
          {pariwarId && (
            <Link
              to="/p/$pariwarId/memorial-takedowns"
              params={{ pariwarId }}
              className="text-sm underline"
              data-testid="nav-memorial-takedowns"
            >
              {memorialTakedownEn('takedown.nav')}
            </Link>
          )}
          {pariwarId && (
            <Link
              to="/p/$pariwarId/nominee-corrections"
              params={{ pariwarId }}
              className="text-sm underline"
              data-testid="nav-nominee-corrections"
            >
              Nominee corrections
            </Link>
          )}
          {pariwarId && (
            <Link
              to="/p/$pariwarId/nominee-refusals"
              params={{ pariwarId }}
              className="text-sm underline"
              data-testid="nav-nominee-refusals"
            >
              Nominee refusals
            </Link>
          )}
        </nav>
      </div>
      <div className="flex items-center gap-3">
        {logoutError && (
          <p role="alert" className="text-sm text-status-fail-fg">
            Sign-out failed. Please try again.
          </p>
        )}
        {authed && (
          <button type="button" onClick={() => void onLogout()} className="text-sm underline">
            Sign out
          </button>
        )}
      </div>
    </header>
  );
}

export function RootLayout(): ReactElement {
  // Story 14.1 (AC9) — the chrome banner reads only while a session is live (`/login` is a child of this layout too).
  const session = useSession();
  // A session read that FAILED to refresh keeps its old `data`: only a 401 (the session is over) hides the banners — a network
  // blip or a 5xx on a tab-focus refetch must not make "a window is in force" disappear.
  const sessionLive = session.isSuccess || (session.data !== undefined && !(session.error instanceof api.ApiError && session.error.status === 401));
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <TopBar />
      <DisasterWindowBanner sessionLive={sessionLive} actorId={session.data?.userId} />
      <MissingAmountBanner sessionLive={sessionLive} actorId={session.data?.userId} />
      <PollsWaitingBanner sessionLive={sessionLive} actorId={session.data?.userId} />
      <main className="mx-auto max-w-5xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}

/** Route-level error boundary (§4.9): a recoverable panel, not a blank screen. */
export function RootErrorComponent({ error }: { error: Error }): ReactElement {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-xl p-8" role="alert">
      <h1 className="text-lg font-bold text-status-fail-fg">Something went wrong</h1>
      <p className="mt-2 text-sm">{error.message}</p>
      <button
        type="button"
        className="mt-4 rounded border px-3 py-1"
        onClick={() => void router.invalidate()}
      >
        Retry
      </button>
    </div>
  );
}
