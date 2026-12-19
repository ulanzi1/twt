// Story 11b.4a (Task 9.2; AC11, AC12, AC14) — the helpline's take-down screens. The operator script renders BEFORE any take-down
// control in BOTH branches (MP8 (b)); the current-nominee line names a different nominee; a decided request after its due date
// says so; a 403 renders the page's own "no access"; a take-down asks for a fresh verification on `auth.step_up_required`.
// Code review 2026-10-27 adds the rest of the operator's path: the focus-refetch opt-out (R3), the list's loading / error states
// (R6), the step-up round trip (R7), the record form's fail-closed gate (R8) and its reset (R9), the announced successes (R10),
// the unreadable-name caution (R18), the two timestamps (R19), and the Idempotency-Key lifecycle (R27 (d)).

import { focusManager, onlineManager, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { MemorialTakedownDriveResponse, MemorialTakedownRequestView } from '@twt/contracts';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@tanstack/react-router', () => ({
  Link: (p: { children: ReactNode; to: string; 'data-testid'?: string }) => (
    <a href={p.to} data-testid={p['data-testid']}>
      {p.children}
    </a>
  ),
}));

vi.mock('../src/api/client.js', async () => {
  const actual = await vi.importActual<typeof import('../src/api/client.js')>('../src/api/client.js');
  return {
    ...actual,
    getMemorialTakedownDrive: vi.fn(),
    listOpenMemorialTakedownRequests: vi.fn(),
    listMemberMemorialTakedownDrives: vi.fn(),
    recordMemorialTakedownRequest: vi.fn(),
    decideMemorialTakedown: vi.fn(),
    requestMemorialTakedownStepUp: vi.fn(),
    verifyStepUp: vi.fn(),
    searchMembers: vi.fn(),
    // Story 11b.5b
    removeMemorialTakedownKinshipEntry: vi.fn(),
    requestMemorialTakedownKinshipRemovalStepUp: vi.fn(),
  };
});

import * as api from '../src/api/client.js';
import { ApiError } from '../src/api/client.js';
import { operatorScript, requestStatus } from '../src/modules/memorial-takedown/derive.js';
import { resolveEn } from '../src/modules/memorial-takedown/i18n-en.js';
import { MemorialTakedownDrivePage, MemorialTakedownListPage } from '../src/modules/memorial-takedown/MemorialTakedownPage.js';
import { createQueryClient, memorialTakedownDriveKey } from '../src/api/hooks.js';
import { renderWithClient } from './_helpers.js';

const PARIWAR = '44444444-4444-4444-8444-444444444444';
const POOL = '55555555-5555-4555-8555-555555555555';
const REQ = '66666666-6666-4666-8666-666666666666';
const MEMBER = '88888888-8888-4888-8888-888888888888';
const MEMBER_ASHA = { memberId: MEMBER, name: 'Asha Devi', maskedMobile: '••••3210' };

const SCRIPT_INTRO =
  'Before you take it down, ask what is troubling them. Offer what is smaller than removal: leaving out a sentence or a name, removing only the photo, or sending a new version.';

function request(over: Partial<MemorialTakedownRequestView> = {}): MemorialTakedownRequestView {
  return {
    requestId: REQ,
    firstContactAt: '2026-10-26T10:00:00.000Z',
    receivedAt: '2026-10-26T11:00:00.000Z',
    dueAt: '2026-11-02T10:00:00.000Z',
    overdue: false,
    actorDisplay: 'Helpline Operator',
    outcome: null,
    ...over,
  };
}

function drive(over: Partial<MemorialTakedownDriveResponse> = {}): MemorialTakedownDriveResponse {
  return {
    poolId: POOL,
    poolCanonicalIdentifier: 'P-2026-10-001',
    memorialState: 'approved_with_omissions',
    shown: {
      submissionId: '77777777-7777-4777-8777-777777777777',
      sentAt: '2026-10-20T10:00:00.000Z',
      words: ['माँ हमेशा मुस्कुराती थीं।'],
      hasPhoto: false,
      photoUrl: null,
      altText: null,
      kinship: [],
      kinshipEntries: [],
    },
    nomineeToCallBack: { name: 'Asha Devi', mobile: '+919876543210' },
    smallerFix: 'send_now',
    currentNominee: { name: 'Asha Devi', isNomineeToCallBack: true },
    requests: [request()],
    ...over,
  };
}

const follows = (a: Element, b: Element): boolean => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

const decidedAs = (outcome: 'taken_down' | 'kept' | 'superseded') => ({
  outcome,
  decidedAt: '2026-10-27T09:00:00.000Z',
  actorDisplay: 'Op',
  decidedAfterDue: false,
});

/** The drive the mocked API serves NOW. A write that lands swaps it, so the refetch after the write sees what the server would. */
function serve(initial: MemorialTakedownDriveResponse): { set: (d: MemorialTakedownDriveResponse) => void } {
  let current = initial;
  vi.mocked(api.getMemorialTakedownDrive).mockImplementation(async () => current);
  return {
    set: (d) => {
      current = d;
    },
  };
}

const statusText = (): string | null => screen.getByTestId('takedown-status').textContent;
const recordedKeys = (): unknown[] => vi.mocked(api.recordMemorialTakedownRequest).mock.calls.map((c) => c[3]);
const decidedKeys = (): unknown[] => vi.mocked(api.decideMemorialTakedown).mock.calls.map((c) => c[3]);
// `toLocaleString('en-IN')` separates the time from am/pm with a no-break space; the DOM matcher normalises it, the expectation must too.
const when = (iso: string): string => new Date(iso).toLocaleString('en-IN').replace(/\s+/g, ' ');

async function lookUp(mobile: string): Promise<void> {
  fireEvent.change(await screen.findByTestId('takedown-lookup-mobile'), { target: { value: mobile } });
  fireEvent.click(screen.getByRole('button', { name: 'Find' }));
}

afterEach(() => {
  cleanup();
  focusManager.setFocused(undefined);
  onlineManager.setOnline(true);
});
beforeEach(() => {
  // EVERY mocked client function — a leg that mocks one of these must not leak into the next.
  for (const fn of [
    api.getMemorialTakedownDrive,
    api.listOpenMemorialTakedownRequests,
    api.listMemberMemorialTakedownDrives,
    api.recordMemorialTakedownRequest,
    api.decideMemorialTakedown,
    api.requestMemorialTakedownStepUp,
    api.verifyStepUp,
    api.searchMembers,
    api.removeMemorialTakedownKinshipEntry,
    api.requestMemorialTakedownKinshipRemovalStepUp,
  ]) {
    vi.mocked(fn).mockReset();
  }
});

describe('⭐ AC11 — the operator script renders BEFORE the take-down control, in BOTH branches', () => {
  it.each([
    ['send_now', 'The nominee can send a new version from the app now. This memorial stays on the page until the Trust approves the new one.'],
    ['take_down_first', 'A new version can be sent only after this one is taken down, so the memorial will be off the page while the Trust reviews the new one.'],
  ] as const)('%s', async (smallerFix, branchLine) => {
    vi.mocked(api.getMemorialTakedownDrive).mockResolvedValue(drive({ smallerFix }));
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    const script = await screen.findByTestId('takedown-script');
    expect(script).toHaveTextContent(SCRIPT_INTRO);
    expect(script).toHaveTextContent(branchLine);
    const button = screen.getByTestId('takedown-take-down');
    expect(follows(script, button)).toBe(true);
    // The confirm says how long it takes — ⛔ never "immediately".
    fireEvent.click(button);
    expect(screen.getByTestId('takedown-confirm')).toHaveTextContent('It leaves the page within about 5 minutes.');
    expect(document.body.textContent).not.toMatch(/immediate/i);
  });

  it('the call-back nominee (name + mobile) is shown', async () => {
    vi.mocked(api.getMemorialTakedownDrive).mockResolvedValue(drive());
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    const callBack = await screen.findByTestId('takedown-call-back');
    expect(callBack).toHaveTextContent('Asha Devi');
    expect(callBack).toHaveTextContent('+919876543210');
  });
});

describe('the current-nominee line (MP8 (b))', () => {
  it('names the current nominee only when they are NOT the nominee who asked', () => {
    expect(operatorScript(drive({ currentNominee: { name: 'Ravi', isNomineeToCallBack: true } })).at(-1)).toBe(
      'A new version is sent by the current nominee.',
    );
    expect(operatorScript(drive({ currentNominee: { name: 'Ravi', isNomineeToCallBack: false } })).at(-1)).toBe(
      'A new version is sent by the current nominee, Ravi, who is not the person who asked.',
    );
    expect(operatorScript(drive({ shown: null, smallerFix: null }))).toEqual([]);
  });

  it('renders the parenthetical on the screen', async () => {
    vi.mocked(api.getMemorialTakedownDrive).mockResolvedValue(drive({ currentNominee: { name: 'Ravi Kumar', isNomineeToCallBack: false } }));
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    expect(await screen.findByTestId('takedown-script')).toHaveTextContent('Ravi Kumar, who is not the person who asked');
  });
});

describe('R18 — an unreadable current-nominee name keeps the caution', () => {
  it('a DIFFERENT nominee whose name cannot be read is still "not the person who asked" (the callBack panel\'s own words stand in)', () => {
    expect(operatorScript(drive({ currentNominee: { name: null, isNomineeToCallBack: false } })).at(-1)).toBe(
      'A new version is sent by the current nominee, Not readable just now, who is not the person who asked.',
    );
  });

  it('the SAME nominee with no readable name gets the plain line', () => {
    expect(operatorScript(drive({ currentNominee: { name: null, isNomineeToCallBack: true } })).at(-1)).toBe(
      'A new version is sent by the current nominee.',
    );
  });
});

describe('AC7 — a request decided after its due date says so', () => {
  it('derive', () => {
    const late = request({ outcome: { outcome: 'kept', decidedAt: '2026-11-03T10:00:00.000Z', actorDisplay: 'Op', decidedAfterDue: true } });
    expect(requestStatus(late)).toBe('Kept · decided after the due date');
    expect(requestStatus(request({ overdue: true }))).toBe('Open · Overdue');
  });

  it('on the screen', async () => {
    vi.mocked(api.getMemorialTakedownDrive).mockResolvedValue(
      drive({
        shown: null,
        smallerFix: null,
        currentNominee: null,
        memorialState: 'taken_down',
        requests: [request({ outcome: { outcome: 'taken_down', decidedAt: '2026-11-03T10:00:00.000Z', actorDisplay: 'Op', decidedAfterDue: true } })],
      }),
    );
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    expect(await screen.findByTestId(`takedown-request-${REQ}`)).toHaveTextContent('Taken down · decided after the due date');
    expect(screen.queryByTestId('takedown-take-down')).toBeNull();
  });
});

describe('a 403 renders the page\'s own no-access state', () => {
  it('the drive', async () => {
    vi.mocked(api.getMemorialTakedownDrive).mockRejectedValue(new ApiError(403, 'rbac.forbidden', 'x'));
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    expect(await screen.findByTestId('takedown-no-access')).toHaveTextContent(resolveEn('takedown.noAccess'));
  });

  it('the list', async () => {
    vi.mocked(api.listOpenMemorialTakedownRequests).mockRejectedValue(new ApiError(403, 'rbac.forbidden', 'x'));
    renderWithClient(<MemorialTakedownListPage pariwarId={PARIWAR} />);
    expect(await screen.findByTestId('takedown-no-access')).toBeInTheDocument();
  });
});

describe('the take-down asks for a fresh verification on `auth.step_up_required`; a 409 is plain English', () => {
  it('step-up', async () => {
    vi.mocked(api.getMemorialTakedownDrive).mockResolvedValue(drive());
    vi.mocked(api.decideMemorialTakedown).mockRejectedValue(new ApiError(403, 'auth.step_up_required', 'x'));
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    fireEvent.click(await screen.findByTestId('takedown-take-down'));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm: take it down' }));
    expect(await screen.findByTestId('takedown-step-up')).toHaveTextContent('needs a fresh verification');
    expect(vi.mocked(api.decideMemorialTakedown).mock.calls[0]![2]).toEqual({ outcome: 'taken_down' });
    // The step-up is ⛔ not shown as a "no access".
    expect(screen.queryByTestId('takedown-no-access')).toBeNull();
  });

  it('409 shown_changed', async () => {
    vi.mocked(api.getMemorialTakedownDrive).mockResolvedValue(drive());
    vi.mocked(api.decideMemorialTakedown).mockRejectedValue(new ApiError(409, 'memorial_takedown.shown_changed', 'x'));
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    fireEvent.click(await screen.findByRole('button', { name: 'The nominee chose to keep it' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('no longer the one this nominee asked about'));
  });

  it('RT4 — another operator decided first: the 409 `already_decided` refetch closes the decide section, and the reason STAYS on screen', async () => {
    const server = serve(drive());
    vi.mocked(api.decideMemorialTakedown).mockImplementation(async () => {
      server.set(drive({ requests: [request({ outcome: decidedAs('kept') })] }));
      throw new ApiError(409, 'memorial_takedown.already_decided', 'x');
    });
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    fireEvent.click(await screen.findByRole('button', { name: 'The nominee chose to keep it' }));
    // The section WAS there (RU5: ⛔ a vacuous "is gone") …
    expect(screen.getByTestId('takedown-decide')).toBeInTheDocument();
    // … the refetch shows the request decided ⇒ the decide section is gone, the request reads as decided …
    await waitFor(() => expect(screen.queryByTestId('takedown-decide')).toBeNull());
    expect(screen.getByTestId(`takedown-request-${REQ}`)).toHaveTextContent(requestStatus(request({ outcome: decidedAs('kept') })));
    // … and the sentence that says why is still there, right AFTER where the section was (beside its buttons, ⛔ at the top of the page).
    const why = screen.getByTestId('takedown-decide-error');
    expect(why).toHaveTextContent('already been decided');
    expect(follows(screen.getByTestId('takedown-call-back'), why)).toBe(true);
    expect(follows(why, screen.getByTestId('takedown-requests'))).toBe(true);
  });

  it('RU2 — a REFUSED take-down disarms the confirm step: the next request\'s section mounts unarmed', async () => {
    const server = serve(drive());
    vi.mocked(api.decideMemorialTakedown).mockImplementation(async () => {
      server.set(drive({ requests: [request({ outcome: decidedAs('kept') })] }));
      throw new ApiError(409, 'memorial_takedown.already_decided', 'x');
    });
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    fireEvent.click(await screen.findByTestId('takedown-take-down'));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm: take it down' }));
    await waitFor(() => expect(screen.queryByTestId('takedown-decide')).toBeNull());
    // The nominee calls again: the operator records a NEW request; the refetch shows it open.
    vi.mocked(api.recordMemorialTakedownRequest).mockImplementation(async () => {
      server.set(drive({ requests: [request({ outcome: decidedAs('kept') }), request({ requestId: '99999999-9999-4999-8999-999999999999' })] }));
      return { requestId: '99999999-9999-4999-8999-999999999999', poolId: POOL, dueAt: '2026-11-02T10:00:00.000Z' };
    });
    const form = await screen.findByTestId('takedown-record');
    fireEvent.click(within(form).getByRole('checkbox'));
    fireEvent.click(within(form).getByRole('button', { name: 'Record the request' }));
    await screen.findByTestId('takedown-decide');
    expect(screen.queryByTestId('takedown-confirm')).toBeNull();
    expect(screen.getByTestId('takedown-take-down')).toBeInTheDocument();
  });

  it('RU2 / RU3 — a take-down refused `shown_changed` whose refetch shows NOTHING: ⛔ the confirm step, ⛔ "kept"; "changed" is the way to close it', async () => {
    const server = serve(drive());
    vi.mocked(api.decideMemorialTakedown).mockImplementation(async () => {
      server.set(drive({ shown: null, smallerFix: null, currentNominee: null }));
      throw new ApiError(409, 'memorial_takedown.shown_changed', 'x');
    });
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    fireEvent.click(await screen.findByTestId('takedown-take-down'));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm: take it down' }));
    await waitFor(() => expect(screen.getByTestId('takedown-decide-error')).toHaveTextContent('If a version is shown now'));
    await waitFor(() => expect(screen.queryByTestId('takedown-shown')).toBeNull());
    expect(screen.queryByTestId('takedown-confirm')).toBeNull();
    expect(screen.queryByRole('button', { name: 'The nominee chose to keep it' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Close: the memorial on the page has changed' })).toBeInTheDocument();
  });
});

describe('the open list (AC10)', () => {
  it('marks an overdue request', async () => {
    vi.mocked(api.listOpenMemorialTakedownRequests).mockResolvedValue({
      requests: [{ requestId: REQ, poolId: POOL, poolCanonicalIdentifier: 'P-2026-10-001', firstContactAt: '2026-10-01T10:00:00.000Z', receivedAt: '2026-10-01T11:00:00.000Z', dueAt: '2026-10-08T10:00:00.000Z', overdue: true }],
    });
    renderWithClient(<MemorialTakedownListPage pariwarId={PARIWAR} />);
    expect(await screen.findByTestId(`takedown-open-${REQ}`)).toHaveTextContent('Overdue');
  });
});

describe('⛔⛔ R3 — a window focus or a reconnect does ⛔ not re-read the drive (each read decrypts and writes an audit line)', () => {
  it.each([
    [
      'focus',
      () => {
        focusManager.setFocused(false);
        focusManager.setFocused(true);
      },
    ],
    [
      'reconnect',
      () => {
        onlineManager.setOnline(false);
        onlineManager.setOnline(true);
      },
    ],
  ] as const)('%s', async (_event, trigger) => {
    vi.mocked(api.getMemorialTakedownDrive).mockResolvedValue(drive());
    const probe = vi.fn(async () => 'read');
    function Probe(): null {
      useQuery({ queryKey: ['memorial-takedown-probe'], queryFn: probe });
      return null;
    }
    renderWithClient(
      <>
        <MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />
        <Probe />
      </>,
    );
    await screen.findByTestId('takedown-drive');
    await waitFor(() => expect(probe).toHaveBeenCalledTimes(1));

    act(trigger);

    // ⭐ NON-VACUITY: the event really fired — a query on the app's own defaults, beside the drive, was read again.
    await waitFor(() => expect(probe.mock.calls.length).toBeGreaterThan(1));
    expect(api.getMemorialTakedownDrive).toHaveBeenCalledTimes(1);
  });
});

describe('R6 — the list page never renders blank on a pending or failed read', () => {
  it('the open requests: loading, then a failure is an alert — ⛔ not a blank that reads as "nothing is overdue"', async () => {
    vi.mocked(api.listOpenMemorialTakedownRequests).mockReturnValue(new Promise(() => {}));
    renderWithClient(<MemorialTakedownListPage pariwarId={PARIWAR} />);
    expect(await screen.findByText('Loading the open requests…')).toHaveAttribute('role', 'status');
    cleanup();

    vi.mocked(api.listOpenMemorialTakedownRequests).mockRejectedValue(new ApiError(500, 'internal_error', 'x'));
    renderWithClient(<MemorialTakedownListPage pariwarId={PARIWAR} />);
    const alert = await screen.findByText('Could not load the open requests. Please reload.');
    expect(alert).toHaveAttribute('role', 'alert');
    expect(screen.queryByText('No request is open.')).toBeNull();
    expect(screen.queryByText('Loading the open requests…')).toBeNull();
  });

  it('the chosen member\'s drives: loading, then a failure is an alert', async () => {
    vi.mocked(api.listOpenMemorialTakedownRequests).mockResolvedValue({ requests: [] });
    vi.mocked(api.searchMembers).mockResolvedValue({ results: [MEMBER_ASHA] } as never);
    vi.mocked(api.listMemberMemorialTakedownDrives).mockReturnValueOnce(new Promise(() => {}));
    renderWithClient(<MemorialTakedownListPage pariwarId={PARIWAR} />);
    await lookUp('9876543210');
    fireEvent.click(within(await screen.findByTestId('takedown-lookup-results')).getByRole('button'));
    expect(await screen.findByText('Loading this member’s drives…')).toHaveAttribute('role', 'status');
    cleanup();

    vi.mocked(api.listMemberMemorialTakedownDrives).mockRejectedValue(new ApiError(500, 'internal_error', 'x'));
    renderWithClient(<MemorialTakedownListPage pariwarId={PARIWAR} />);
    await lookUp('9876543210');
    fireEvent.click(within(await screen.findByTestId('takedown-lookup-results')).getByRole('button'));
    const alert = await screen.findByText('Could not load this member’s drives. Please try again.');
    expect(alert).toHaveAttribute('role', 'alert');
    expect(screen.queryByText('This member has no memorial on any Sahyog Vivran page.')).toBeNull();
  });
});

describe('the member lookup (MP12) — by REGISTERED MOBILE, then that member\'s drives', () => {
  beforeEach(() => {
    vi.mocked(api.listOpenMemorialTakedownRequests).mockResolvedValue({ requests: [] });
  });

  it('searches by the trimmed mobile; the drives are read only once a member is chosen', async () => {
    vi.mocked(api.searchMembers).mockResolvedValue({ results: [MEMBER_ASHA] } as never);
    vi.mocked(api.listMemberMemorialTakedownDrives).mockResolvedValue({
      drives: [{ poolId: POOL, poolCanonicalIdentifier: 'P-2026-10-001', hasOpenRequest: true }],
    });
    renderWithClient(<MemorialTakedownListPage pariwarId={PARIWAR} />);
    await lookUp('  9876543210 ');
    const results = await screen.findByTestId('takedown-lookup-results');
    expect(api.searchMembers).toHaveBeenCalledWith(PARIWAR, { by: 'mobile', value: '9876543210' });
    expect(results).toHaveTextContent('Asha Devi');
    expect(results).toHaveTextContent('(••••3210)');
    expect(api.listMemberMemorialTakedownDrives).not.toHaveBeenCalled();

    fireEvent.click(within(results).getByRole('button'));
    const drives = await screen.findByTestId('takedown-member-drives');
    expect(api.listMemberMemorialTakedownDrives).toHaveBeenCalledWith(PARIWAR, MEMBER);
    expect(drives).toHaveTextContent('P-2026-10-001');
    expect(drives).toHaveTextContent('A request is open');
  });

  it('a blank mobile searches nothing', async () => {
    renderWithClient(<MemorialTakedownListPage pariwarId={PARIWAR} />);
    await lookUp('   ');
    await screen.findByText('No request is open.');
    expect(api.searchMembers).not.toHaveBeenCalled();
  });

  it('no match, a failed search, and a member with no memorial each say so', async () => {
    vi.mocked(api.searchMembers).mockResolvedValueOnce({ results: [] } as never);
    renderWithClient(<MemorialTakedownListPage pariwarId={PARIWAR} />);
    await lookUp('9876543210');
    expect(await screen.findByText('No member has this registered mobile number.')).toBeInTheDocument();

    vi.mocked(api.searchMembers).mockRejectedValueOnce(new ApiError(500, 'internal_error', 'x'));
    await lookUp('9876543211');
    expect(await screen.findByText('Could not search just now. Please try again.')).toHaveAttribute('role', 'alert');

    vi.mocked(api.searchMembers).mockResolvedValueOnce({ results: [MEMBER_ASHA] } as never);
    vi.mocked(api.listMemberMemorialTakedownDrives).mockResolvedValue({ drives: [] });
    await lookUp('9876543212');
    fireEvent.click(within(await screen.findByTestId('takedown-lookup-results')).getByRole('button'));
    expect(await screen.findByText('This member has no memorial on any Sahyog Vivran page.')).toBeInTheDocument();
  });
});

describe('the record form (AC6; `-395` item 3) — the attestation gates the write', () => {
  it('⛔ cannot be submitted until "I called the nominee back" is ticked; then it posts the attestation and the time as entered', async () => {
    vi.mocked(api.getMemorialTakedownDrive).mockResolvedValue(drive({ requests: [] }));
    vi.mocked(api.recordMemorialTakedownRequest).mockResolvedValue({ requestId: REQ, poolId: POOL, dueAt: '2026-11-02T10:00:00.000Z' });
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    const form = await screen.findByTestId('takedown-record');
    const submit = within(form).getByRole('button', { name: 'Record the request' });
    expect(submit).toBeDisabled();
    // Not even a forced submit (Enter in the time field) records anything while the attestation is unticked.
    fireEvent.submit(form);
    expect(api.recordMemorialTakedownRequest).not.toHaveBeenCalled();

    fireEvent.change(within(form).getByLabelText(/When the nominee first asked/), { target: { value: '2026-10-26T09:30' } });
    fireEvent.click(within(form).getByRole('checkbox'));
    expect(submit).toBeEnabled();
    fireEvent.click(submit);
    await waitFor(() => expect(api.recordMemorialTakedownRequest).toHaveBeenCalledTimes(1));
    expect(vi.mocked(api.recordMemorialTakedownRequest).mock.calls[0]!.slice(0, 3)).toEqual([
      PARIWAR,
      POOL,
      {
        calledBack: true,
        firstContactAt: new Date('2026-10-26T09:30').toISOString(),
        // R1 — the version this operator was looking at, echoed back from the drive view.
        shownSubmissionId: '77777777-7777-4777-8777-777777777777',
      },
    ]);
  });

  it('R1 — a record refused because another version is now shown says to reload and call back, ⛔ not the decide sentence "close the request as changed"', async () => {
    vi.mocked(api.getMemorialTakedownDrive).mockResolvedValue(drive({ requests: [] }));
    vi.mocked(api.recordMemorialTakedownRequest).mockRejectedValue(new ApiError(409, 'memorial_takedown.shown_changed', 'x'));
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    const form = await screen.findByTestId('takedown-record');
    fireEvent.click(within(form).getByRole('checkbox'));
    fireEvent.click(within(form).getByRole('button', { name: 'Record the request' }));
    const alert = await within(form).findByRole('alert');
    expect(alert).toHaveTextContent('changed while you were on the call, so nothing was recorded');
    expect(alert).toHaveTextContent('call them back before recording');
    expect(alert).not.toHaveTextContent('Close the request as changed');
  });
});

describe('R8 — fail closed: ⛔ no number on screen, ⛔ no attestation that it was called', () => {
  it.each([
    ['the nominee\'s mobile cannot be read', { name: 'Asha Devi', mobile: null }],
    ['the whole nominee cannot be read', null],
  ] as const)('%s', async (_case, nomineeToCallBack) => {
    vi.mocked(api.getMemorialTakedownDrive).mockResolvedValue(drive({ requests: [], nomineeToCallBack }));
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    const unavailable = await screen.findByTestId('takedown-record-unavailable');
    expect(unavailable).toHaveTextContent('Not readable just now');
    expect(screen.queryByTestId('takedown-record')).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });
});

describe('the Idempotency-Key lifecycle (R27 (d)) — one key per user-initiated attempt', () => {
  it('record: a RETRY after a failure reuses the key; the next attempt after a success mints a new one; the form returns clean (R9)', async () => {
    const served = serve(drive({ requests: [] }));
    vi.mocked(api.recordMemorialTakedownRequest)
      .mockRejectedValueOnce(new ApiError(500, 'internal_error', 'x'))
      .mockImplementation(async () => {
        served.set(drive({ requests: [request()] }));
        return { requestId: REQ, poolId: POOL, dueAt: '2026-11-02T10:00:00.000Z' };
      });
    vi.mocked(api.decideMemorialTakedown).mockImplementation(async () => {
      served.set(drive({ requests: [request({ outcome: decidedAs('kept') })] }));
      return { requestId: REQ, outcome: 'kept', decidedAt: '2026-10-27T09:00:00.000Z' };
    });
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);

    const form = await screen.findByTestId('takedown-record');
    fireEvent.change(within(form).getByLabelText(/When the nominee first asked/), { target: { value: '2020-01-02T03:04' } });
    fireEvent.click(within(form).getByRole('checkbox'));
    fireEvent.click(within(form).getByRole('button', { name: 'Record the request' }));
    expect(await within(form).findByRole('alert')).toHaveTextContent('Could not record this. Please reload and try again.');

    fireEvent.click(within(form).getByRole('button', { name: 'Record the request' }));
    await screen.findByTestId('takedown-decide');
    const [first, retry] = recordedKeys();
    expect(first).toEqual(expect.any(String));
    expect(retry).toBe(first);
    // R10 — the success is announced in the persistent region, not by a form that is about to unmount.
    expect(statusText()).toBe('Request recorded.');

    // The request is closed; the form returns for the NEXT one — clean (R9 (a)), and decided "Recorded." stays announced.
    fireEvent.click(screen.getByRole('button', { name: 'The nominee chose to keep it' }));
    const again = await screen.findByTestId('takedown-record');
    expect(within(again).getByRole('checkbox')).not.toBeChecked();
    expect(within(again).getByLabelText(/When the nominee first asked/)).not.toHaveValue('2020-01-02T03:04');
    expect(statusText()).toBe('Recorded.');

    fireEvent.click(within(again).getByRole('checkbox'));
    fireEvent.click(within(again).getByRole('button', { name: 'Record the request' }));
    await screen.findByTestId('takedown-decide');
    expect(recordedKeys()).toHaveLength(3);
    expect(recordedKeys()[2]).toEqual(expect.any(String));
    expect(recordedKeys()[2]).not.toBe(first);
    // R9 (c) — the new request does not show the previous request's "Recorded."
    expect(statusText()).toBe('Request recorded.');
  });

  it('decide: a RETRY of the same outcome reuses the key', async () => {
    vi.mocked(api.getMemorialTakedownDrive).mockResolvedValue(drive());
    vi.mocked(api.decideMemorialTakedown)
      .mockRejectedValueOnce(new ApiError(500, 'internal_error', 'x'))
      .mockResolvedValue({ requestId: REQ, outcome: 'kept', decidedAt: '2026-10-27T09:00:00.000Z' });
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    const keep = await screen.findByRole('button', { name: 'The nominee chose to keep it' });
    fireEvent.click(keep);
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not record this.');

    fireEvent.click(keep);
    await waitFor(() => expect(api.decideMemorialTakedown).toHaveBeenCalledTimes(2));
    const [first, retry] = decidedKeys();
    expect(first).toEqual(expect.any(String));
    expect(retry).toBe(first);
  });

  it('decide: a DIFFERENT outcome is a new attempt with a new key', async () => {
    vi.mocked(api.getMemorialTakedownDrive).mockResolvedValue(drive());
    vi.mocked(api.decideMemorialTakedown)
      .mockRejectedValueOnce(new ApiError(500, 'internal_error', 'x'))
      .mockResolvedValue({ requestId: REQ, outcome: 'superseded', decidedAt: '2026-10-27T09:00:00.000Z' });
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    fireEvent.click(await screen.findByRole('button', { name: 'The nominee chose to keep it' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not record this.');

    fireEvent.click(screen.getByRole('button', { name: 'Close: the memorial on the page has changed' }));
    await waitFor(() => expect(api.decideMemorialTakedown).toHaveBeenCalledTimes(2));
    const [kept, superseded] = decidedKeys();
    expect(kept).toEqual(expect.any(String));
    expect(superseded).toEqual(expect.any(String));
    expect(superseded).not.toBe(kept);
  });
});

describe('R7 — the step-up round trip: send a code, verify it, and the SAME attempt is retried', () => {
  /** A drive whose take-down is refused with `auth.step_up_required` until `verifyStepUp` lands. */
  function needsVerification() {
    const served = serve(drive());
    let elevated = false;
    vi.mocked(api.decideMemorialTakedown).mockImplementation(async (_pariwar, _request, body) => {
      if (body.outcome === 'taken_down' && !elevated) throw new ApiError(403, 'auth.step_up_required', 'x');
      served.set(
        drive({
          shown: null,
          smallerFix: null,
          currentNominee: null,
          memorialState: 'taken_down',
          requests: [request({ outcome: decidedAs(body.outcome) })],
        }),
      );
      return { requestId: REQ, outcome: body.outcome, decidedAt: '2026-10-27T09:00:00.000Z' };
    });
    vi.mocked(api.requestMemorialTakedownStepUp).mockResolvedValue({ sent: true, expiresInSeconds: 300 });
    vi.mocked(api.verifyStepUp).mockImplementation(async () => {
      elevated = true;
      return { elevated: true, elevatedUntil: '2026-10-27T09:10:00.000Z' };
    });
  }

  async function takeDownUntilVerificationIsAsked(): Promise<HTMLElement> {
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    fireEvent.click(await screen.findByTestId('takedown-take-down'));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm: take it down' }));
    return screen.findByTestId('takedown-step-up');
  }

  it('the take-down\'s step-up panel does ⛔ take focus when it appears — `focusOnMount` is the removal\'s opt-in (R3-10)', async () => {
    needsVerification();
    const stepUp = await takeDownUntilVerificationIsAsked();
    expect(within(stepUp).getByRole('button', { name: 'Send me a code' })).not.toHaveFocus();
  });

  it('⭐ code sent ⇒ verified ⇒ the take-down is retried with the same Idempotency-Key, and "Recorded." outlives the decide section', async () => {
    needsVerification();
    const stepUp = await takeDownUntilVerificationIsAsked();
    const verify = within(stepUp).getByRole('button', { name: 'Verify' });
    expect(verify).toBeDisabled();

    fireEvent.click(within(stepUp).getByRole('button', { name: 'Send me a code' }));
    await waitFor(() => expect(statusText()).toBe('Code sent. Enter it below.'));
    expect(api.requestMemorialTakedownStepUp).toHaveBeenCalledTimes(1);

    fireEvent.change(within(stepUp).getByLabelText('Code'), { target: { value: ' 123456 ' } });
    fireEvent.click(verify);

    await waitFor(() => expect(api.decideMemorialTakedown).toHaveBeenCalledTimes(2));
    expect(api.verifyStepUp).toHaveBeenCalledWith('123456');
    const [first, retry] = vi.mocked(api.decideMemorialTakedown).mock.calls;
    expect(first![2]).toEqual({ outcome: 'taken_down' });
    expect(retry).toEqual(first);
    // R10 — the refetch shows the request decided and the decide section goes; the confirmation does not.
    await waitFor(() => expect(screen.queryByTestId('takedown-decide')).toBeNull());
    expect(statusText()).toBe('Recorded.');
    expect(screen.getByTestId(`takedown-request-${REQ}`)).toHaveTextContent('Taken down');
  });

  it('a code that cannot be sent, and a code that does not verify, are TOLD — and the take-down is ⛔ retried on a wrong code', async () => {
    needsVerification();
    vi.mocked(api.requestMemorialTakedownStepUp).mockRejectedValueOnce(new ApiError(500, 'internal_error', 'x'));
    vi.mocked(api.verifyStepUp).mockReset();
    vi.mocked(api.verifyStepUp).mockRejectedValueOnce(new ApiError(401, 'auth.step_up_invalid', 'x'));
    const stepUp = await takeDownUntilVerificationIsAsked();

    fireEvent.click(within(stepUp).getByRole('button', { name: 'Send me a code' }));
    expect(await screen.findByText('Could not send a code just now. Please try again.')).toHaveAttribute('role', 'alert');
    fireEvent.click(within(stepUp).getByRole('button', { name: 'Send me a code' }));
    await waitFor(() => expect(statusText()).toBe('Code sent. Enter it below.'));
    expect(screen.queryByText('Could not send a code just now. Please try again.')).toBeNull();

    fireEvent.change(within(stepUp).getByLabelText('Code'), { target: { value: '000000' } });
    fireEvent.click(within(stepUp).getByRole('button', { name: 'Verify' }));
    const wrong = await screen.findByText('Could not verify that code. Check it, or send a new code, and try again.');
    expect(wrong).toHaveAttribute('role', 'alert');
    expect(api.decideMemorialTakedown).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('takedown-step-up')).toBeInTheDocument();
  });

  it('Verify is disabled while the verification is in flight', async () => {
    needsVerification();
    let release!: () => void;
    vi.mocked(api.verifyStepUp).mockReset();
    vi.mocked(api.verifyStepUp).mockImplementation(
      () => new Promise((resolve) => (release = () => resolve({ elevated: true, elevatedUntil: '2026-10-27T09:10:00.000Z' }))),
    );
    const stepUp = await takeDownUntilVerificationIsAsked();
    fireEvent.change(within(stepUp).getByLabelText('Code'), { target: { value: '123456' } });
    const verify = within(stepUp).getByRole('button', { name: 'Verify' });
    fireEvent.click(verify);
    await waitFor(() => expect(verify).toBeDisabled());
    expect(api.verifyStepUp).toHaveBeenCalledTimes(1);
    release();
    await waitFor(() => expect(api.decideMemorialTakedown).toHaveBeenCalledTimes(2));
  });
});

describe('R10 — "kept" and "superseded" need no verification, and the success is announced after the decide section has gone', () => {
  it.each([
    ['kept', 'The nominee chose to keep it', 'Kept'],
    ['superseded', 'Close: the memorial on the page has changed', 'Superseded'],
  ] as const)('%s', async (outcome, button, line) => {
    const served = serve(drive());
    vi.mocked(api.decideMemorialTakedown).mockImplementation(async () => {
      served.set(drive({ requests: [request({ outcome: decidedAs(outcome) })] }));
      return { requestId: REQ, outcome, decidedAt: '2026-10-27T09:00:00.000Z' };
    });
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    fireEvent.click(await screen.findByRole('button', { name: button }));

    await waitFor(() => expect(screen.queryByTestId('takedown-decide')).toBeNull());
    expect(statusText()).toBe('Recorded.');
    expect(screen.getByTestId('takedown-status')).toHaveAttribute('role', 'status');
    expect(screen.getByTestId(`takedown-request-${REQ}`)).toHaveTextContent(line);
    expect(vi.mocked(api.decideMemorialTakedown).mock.calls[0]!.slice(0, 3)).toEqual([PARIWAR, REQ, { outcome }]);
    expect(api.requestMemorialTakedownStepUp).not.toHaveBeenCalled();
    expect(screen.queryByTestId('takedown-step-up')).toBeNull();
  });
});

describe('R19 — each request shows when it was recorded and when it is due', () => {
  it('beside when the nominee first asked', async () => {
    const r = request();
    vi.mocked(api.getMemorialTakedownDrive).mockResolvedValue(drive({ requests: [r] }));
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    const line = await screen.findByTestId(`takedown-request-${REQ}`);
    expect(line).toHaveTextContent(when(r.firstContactAt));
    expect(line).toHaveTextContent(`Recorded ${when(r.receivedAt)}`);
    expect(line).toHaveTextContent(`Due ${when(r.dueAt)}`);
  });
});

describe('R26 — the screens\' own labels come through the resolver; no table header is empty', () => {
  it('the open table', async () => {
    vi.mocked(api.listOpenMemorialTakedownRequests).mockResolvedValue({
      requests: [{ requestId: REQ, poolId: POOL, poolCanonicalIdentifier: 'P-2026-10-001', firstContactAt: '2026-10-01T10:00:00.000Z', receivedAt: '2026-10-01T11:00:00.000Z', dueAt: '2026-10-08T10:00:00.000Z', overdue: true }],
    });
    renderWithClient(<MemorialTakedownListPage pariwarId={PARIWAR} />);
    const table = await screen.findByTestId('takedown-open-table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Drive', 'Nominee first asked', 'Due', 'Status']);
  });

  it('the drive\'s script and decide regions', async () => {
    vi.mocked(api.getMemorialTakedownDrive).mockResolvedValue(drive());
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    expect(await screen.findByRole('region', { name: 'Before you take it down' })).toBe(screen.getByTestId('takedown-script'));
    expect(screen.getByRole('region', { name: 'Decide the request' })).toBe(screen.getByTestId('takedown-decide'));
  });
});

describe('RR2 — the call-back attestation belongs to the nominee and the version it was ticked for', () => {
  const NEW_VERSION = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

  it('⭐ a record refused with `shown_changed` leaves the NEW form unticked — one click cannot attest a call that was never made to the new nominee', async () => {
    const served = serve(drive({ requests: [] }));
    vi.mocked(api.recordMemorialTakedownRequest).mockImplementation(async () => {
      // While the operator was on the call another version was approved, under a different nominee.
      served.set(
        drive({
          requests: [],
          shown: { ...drive().shown!, submissionId: NEW_VERSION },
          nomineeToCallBack: { name: 'Bela Devi', mobile: '+919000000000' },
        }),
      );
      throw new ApiError(409, 'memorial_takedown.shown_changed', 'x');
    });
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    const form = await screen.findByTestId('takedown-record');
    fireEvent.click(within(form).getByRole('checkbox'));
    fireEvent.click(within(form).getByRole('button', { name: 'Record the request' }));

    await waitFor(() => expect(screen.getByTestId('takedown-call-back')).toHaveTextContent('Bela Devi'));
    const after = screen.getByTestId('takedown-record');
    expect(within(after).getByRole('alert')).toHaveTextContent('changed while you were on the call');
    expect(within(after).getByRole('checkbox')).not.toBeChecked();
    expect(within(after).getByRole('button', { name: 'Record the request' })).toBeDisabled();
    // Not even a forced submit records anything for the new nominee… (flushed first: `mutate` reaches `mutationFn` a microtask
    // later, so an unflushed count would read 1 whether or not the submit called it — review RS5)
    await act(async () => {
      fireEvent.submit(after);
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(api.recordMemorialTakedownRequest).toHaveBeenCalledTimes(1);
    // …and ticking it again is a NEW attestation, for the version and the number now on screen.
    fireEvent.click(within(after).getByRole('checkbox'));
    vi.mocked(api.recordMemorialTakedownRequest).mockResolvedValue({ requestId: REQ, poolId: POOL, dueAt: '2026-11-02T10:00:00.000Z' });
    fireEvent.click(within(after).getByRole('button', { name: 'Record the request' }));
    await waitFor(() => expect(api.recordMemorialTakedownRequest).toHaveBeenCalledTimes(2));
    expect(vi.mocked(api.recordMemorialTakedownRequest).mock.calls[1]![2]).toMatchObject({ calledBack: true, shownSubmissionId: NEW_VERSION });
  });

  it('control: a refusal that leaves the SAME nominee and version (a server error) keeps the tick, so a retry of the same attempt still works', async () => {
    serve(drive({ requests: [] }));
    vi.mocked(api.recordMemorialTakedownRequest).mockRejectedValueOnce(new ApiError(500, 'internal_error', 'x'));
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    const form = await screen.findByTestId('takedown-record');
    fireEvent.click(within(form).getByRole('checkbox'));
    fireEvent.click(within(form).getByRole('button', { name: 'Record the request' }));
    expect(await within(form).findByRole('alert')).toHaveTextContent('Could not record this');
    await waitFor(() => expect(api.getMemorialTakedownDrive).toHaveBeenCalledTimes(2));
    await act(async () => {
      await vi.mocked(api.getMemorialTakedownDrive).mock.results[1]!.value; // …and has LANDED, not merely started (review RS5)
    });
    expect(within(screen.getByTestId('takedown-record')).getByRole('checkbox')).toBeChecked();
    expect(within(screen.getByTestId('takedown-record')).getByRole('button', { name: 'Record the request' })).toBeEnabled();
  });
});

describe('RR5 — nothing of a spent step-up, or of the last decision, announces or prefills what comes next', () => {
  it('a take-down that asks AGAIN after a verified code does not say "Code sent", and the spent code is not left in the box', async () => {
    serve(drive());
    let refusals = 2;
    vi.mocked(api.decideMemorialTakedown).mockImplementation(async () => {
      if (refusals > 0) {
        refusals -= 1;
        throw new ApiError(403, 'auth.step_up_required', 'x');
      }
      return { requestId: REQ, outcome: 'taken_down', decidedAt: '2026-10-27T09:00:00.000Z' };
    });
    vi.mocked(api.requestMemorialTakedownStepUp).mockResolvedValue({ sent: true, expiresInSeconds: 300 });
    vi.mocked(api.verifyStepUp).mockResolvedValue({ elevated: true, elevatedUntil: '2026-10-27T09:10:00.000Z' });
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    fireEvent.click(await screen.findByTestId('takedown-take-down'));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm: take it down' }));
    const first = await screen.findByTestId('takedown-step-up');
    fireEvent.click(within(first).getByRole('button', { name: 'Send me a code' }));
    await waitFor(() => expect(statusText()).toBe('Code sent. Enter it below.'));
    fireEvent.change(within(first).getByLabelText('Code'), { target: { value: '123456' } });
    fireEvent.click(within(first).getByRole('button', { name: 'Verify' }));

    // The elevation lapsed again: the retry is refused, the prompt comes back — for a code nobody has sent yet.
    await waitFor(() => {
      expect(api.decideMemorialTakedown).toHaveBeenCalledTimes(2);
      expect(within(screen.getByTestId('takedown-step-up')).getByLabelText('Code')).toHaveValue('');
      expect(statusText()).toBe('');
    });
  });

  it('a record that FAILS after a decision does not leave that decision\'s "Recorded." standing as the status', async () => {
    const served = serve(drive());
    vi.mocked(api.decideMemorialTakedown).mockImplementation(async () => {
      served.set(drive({ requests: [request({ outcome: decidedAs('kept') })] }));
      return { requestId: REQ, outcome: 'kept', decidedAt: '2026-10-27T09:00:00.000Z' };
    });
    vi.mocked(api.recordMemorialTakedownRequest).mockRejectedValue(new ApiError(500, 'internal_error', 'x'));
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    fireEvent.click(await screen.findByRole('button', { name: 'The nominee chose to keep it' }));
    await waitFor(() => expect(statusText()).toBe('Recorded.'));

    const form = await screen.findByTestId('takedown-record');
    fireEvent.click(within(form).getByRole('checkbox'));
    fireEvent.click(within(form).getByRole('button', { name: 'Record the request' }));
    expect(await within(form).findByRole('alert')).toHaveTextContent('Could not record this');
    expect(statusText()).toBe('');
  });
});

describe('RR8 — a "not readable" nominee has a way back that is the operator\'s own click', () => {
  it('"Try again" reads the drive once more; when the number can now be read the form appears', async () => {
    const served = serve(drive({ requests: [], nomineeToCallBack: { name: 'Asha Devi', mobile: null } }));
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    const unavailable = await screen.findByTestId('takedown-record-unavailable');
    expect(screen.queryByTestId('takedown-record')).toBeNull();
    expect(api.getMemorialTakedownDrive).toHaveBeenCalledTimes(1);

    served.set(drive({ requests: [] })); // the decrypt works this time
    fireEvent.click(within(unavailable).getByRole('button', { name: 'Try again' }));
    expect(await screen.findByTestId('takedown-record')).toBeInTheDocument();
    expect(api.getMemorialTakedownDrive).toHaveBeenCalledTimes(2);
    expect(screen.queryByTestId('takedown-record-unavailable')).toBeNull();
  });
});

describe('RR9 — a decrypted name is substituted literally, never as a replacement pattern', () => {
  it('`$&`, `$\'` and a backtick pattern in the name come out as typed', () => {
    const name = "A $& B $' C $` D";
    expect(operatorScript(drive({ currentNominee: { name, isNomineeToCallBack: false } })).at(-1)).toBe(
      `A new version is sent by the current nominee, ${name}, who is not the person who asked.`,
    );
  });
});

/** A page on a client of its own, so a test can force the refetch a write would cause. */
function renderPage() {
  const client = createQueryClient();
  const utils = render(
    <QueryClientProvider client={client}>
      <MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />
    </QueryClientProvider>,
  );
  const refetch = () => act(async () => void (await client.invalidateQueries({ queryKey: memorialTakedownDriveKey(PARIWAR, POOL) })));
  return { client, refetch, ...utils };
}

const NEW_VERSION = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const bela = (): MemorialTakedownDriveResponse =>
  drive({ requests: [], shown: { ...drive().shown!, submissionId: NEW_VERSION }, nomineeToCallBack: { name: 'Bela Devi', mobile: '+919000000000' } });
const recordBox = (): HTMLElement => within(screen.getByTestId('takedown-record')).getByRole('checkbox');

describe('RS1 — the form\'s per-attempt state belongs to one scope (version, number, request count)', () => {
  it('(a) swap and swap-back: a tick made for A does not come back when A is shown again', async () => {
    const served = serve(drive({ requests: [] }));
    const { refetch } = renderPage();
    await screen.findByTestId('takedown-record');
    fireEvent.click(recordBox());
    expect(recordBox()).toBeChecked();

    served.set(bela());
    await refetch();
    await waitFor(() => expect(screen.getByTestId('takedown-call-back')).toHaveTextContent('Bela Devi'));
    expect(recordBox()).not.toBeChecked();

    served.set(drive({ requests: [] })); // back to the first nominee and version
    await refetch();
    await waitFor(() => expect(screen.getByTestId('takedown-call-back')).toHaveTextContent('Asha Devi'));
    expect(recordBox()).not.toBeChecked();
  });

  it('(b) an open request appears and is decided ELSEWHERE: the form returns UNTICKED, with no stale refusal', async () => {
    const served = serve(drive({ requests: [] }));
    vi.mocked(api.recordMemorialTakedownRequest).mockImplementation(async () => {
      served.set(drive({ requests: [request()] })); // another session recorded one first
      throw new ApiError(409, 'memorial_takedown.request_open', 'x');
    });
    const { refetch } = renderPage();
    const form = await screen.findByTestId('takedown-record');
    fireEvent.click(within(form).getByRole('checkbox'));
    fireEvent.click(within(form).getByRole('button', { name: 'Record the request' }));
    await screen.findByTestId('takedown-decide'); // the open request is on screen; the form has gone

    // Decided in another session — THIS page never ran a decision, so only the scope change can clear the old refusal and the tick.
    served.set(drive({ requests: [request({ outcome: decidedAs('kept') })] }));
    await refetch();
    await waitFor(() => expect(screen.getByTestId('takedown-record')).toBeInTheDocument());
    expect(recordBox()).not.toBeChecked();
    expect(within(screen.getByTestId('takedown-record')).queryByRole('alert')).toBeNull();
  });

  it('(c) a record whose answer was LOST (it committed) leaves no key behind: the next call-back gets a new Idempotency-Key', async () => {
    const served = serve(drive({ requests: [] }));
    vi.mocked(api.recordMemorialTakedownRequest).mockImplementationOnce(async () => {
      served.set(drive({ requests: [request()] })); // it committed…
      throw new ApiError(500, 'internal_error', 'x'); // …but the answer never arrived
    });
    vi.mocked(api.decideMemorialTakedown).mockImplementation(async () => {
      served.set(drive({ requests: [request({ outcome: decidedAs('kept') })] }));
      return { requestId: REQ, outcome: 'kept', decidedAt: '2026-10-27T09:00:00.000Z' };
    });
    renderPage();
    let form = await screen.findByTestId('takedown-record');
    fireEvent.click(within(form).getByRole('checkbox'));
    fireEvent.click(within(form).getByRole('button', { name: 'Record the request' }));
    fireEvent.click(await screen.findByRole('button', { name: 'The nominee chose to keep it' }));

    // A NEW call-back, to the same nominee, after that request was closed.
    vi.mocked(api.recordMemorialTakedownRequest).mockResolvedValue({ requestId: REQ, poolId: POOL, dueAt: '2026-11-02T10:00:00.000Z' });
    form = await screen.findByTestId('takedown-record');
    fireEvent.click(within(form).getByRole('checkbox'));
    fireEvent.click(within(form).getByRole('button', { name: 'Record the request' }));
    await waitFor(() => expect(api.recordMemorialTakedownRequest).toHaveBeenCalledTimes(2));
    const [first, second] = recordedKeys();
    expect(first).toBeTruthy();
    expect(second).toBeTruthy();
    expect(second).not.toBe(first);
  });

  it('(d) the first-contact time — where the 7-day clock starts — does not survive a change of nominee', async () => {
    const served = serve(drive({ requests: [] }));
    const { refetch } = renderPage();
    const form = await screen.findByTestId('takedown-record');
    fireEvent.change(within(form).getByLabelText(/When the nominee first asked/), { target: { value: '2020-01-02T03:04' } });
    expect(within(form).getByLabelText(/When the nominee first asked/)).toHaveValue('2020-01-02T03:04');

    served.set(bela());
    await refetch();
    await waitFor(() => expect(screen.getByTestId('takedown-call-back')).toHaveTextContent('Bela Devi'));
    expect(within(screen.getByTestId('takedown-record')).getByLabelText(/When the nominee first asked/)).not.toHaveValue('2020-01-02T03:04');
  });
});

describe('RS2 — every decide attempt starts from a clean step-up, status and confirm state', () => {
  /** An open request whose take-down is refused for a verification until `verifyStepUp` lands; kept / superseded never are. */
  function stepUpWorld() {
    const served = serve(drive());
    vi.mocked(api.decideMemorialTakedown).mockImplementation(async (_p, _r, body) => {
      if (body.outcome === 'taken_down') throw new ApiError(403, 'auth.step_up_required', 'x');
      return { requestId: REQ, outcome: body.outcome, decidedAt: '2026-10-27T09:00:00.000Z' };
    });
    vi.mocked(api.requestMemorialTakedownStepUp).mockResolvedValue({ sent: true, expiresInSeconds: 300 });
    return served;
  }
  async function askForTakeDown(): Promise<HTMLElement> {
    fireEvent.click(await screen.findByTestId('takedown-take-down'));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm: take it down' }));
    return screen.findByTestId('takedown-step-up');
  }

  it('(a) a step-up left unverified does not announce "Code sent", or keep its code, for the NEXT prompt', async () => {
    stepUpWorld();
    renderPage();
    const first = await askForTakeDown();
    fireEvent.click(within(first).getByRole('button', { name: 'Send me a code' }));
    await waitFor(() => expect(statusText()).toBe('Code sent. Enter it below.'));
    fireEvent.change(within(first).getByLabelText('Code'), { target: { value: '111111' } });

    fireEvent.click(screen.getByRole('button', { name: 'The nominee chose to keep it' })); // the operator changes their mind
    await waitFor(() => expect(screen.queryByTestId('takedown-step-up')).toBeNull());

    const second = await askForTakeDown(); // …and later a take-down asks again
    expect(within(second).getByLabelText('Code')).toHaveValue('');
    expect(statusText()).toBe('');
  });

  it('(b) a wrong code\'s alert is cleared when a new code is requested', async () => {
    stepUpWorld();
    vi.mocked(api.verifyStepUp).mockRejectedValue(new ApiError(401, 'auth.step_up_invalid', 'x'));
    renderPage();
    const prompt = await askForTakeDown();
    fireEvent.change(within(prompt).getByLabelText('Code'), { target: { value: '000000' } });
    fireEvent.click(within(prompt).getByRole('button', { name: 'Verify' }));
    expect(await screen.findByText('Could not verify that code. Check it, or send a new code, and try again.')).toBeInTheDocument();

    fireEvent.click(within(prompt).getByRole('button', { name: 'Send me a code' }));
    await waitFor(() => expect(screen.queryByText('Could not verify that code. Check it, or send a new code, and try again.')).toBeNull());
  });

  it('(c) "Request recorded." does not stand beside a decision that is pending or has failed', async () => {
    const served = serve(drive({ requests: [] }));
    vi.mocked(api.recordMemorialTakedownRequest).mockImplementation(async () => {
      served.set(drive({ requests: [request()] }));
      return { requestId: REQ, poolId: POOL, dueAt: '2026-11-02T10:00:00.000Z' };
    });
    vi.mocked(api.decideMemorialTakedown).mockRejectedValue(new ApiError(500, 'internal_error', 'x'));
    renderPage();
    const form = await screen.findByTestId('takedown-record');
    fireEvent.click(within(form).getByRole('checkbox'));
    fireEvent.click(within(form).getByRole('button', { name: 'Record the request' }));
    await waitFor(() => expect(statusText()).toBe('Request recorded.'));

    fireEvent.click(await screen.findByRole('button', { name: 'The nominee chose to keep it' }));
    expect(await screen.findByText('Could not record this. Please reload and try again.')).toBeInTheDocument();
    expect(statusText()).toBe('');
  });

  it.each([
    ['kept', async () => fireEvent.click(await screen.findByRole('button', { name: 'The nominee chose to keep it' }))],
    ['a successful take-down', async () => fireEvent.click(screen.getByRole('button', { name: 'Confirm: take it down' }))],
  ] as const)('(d) "Confirm: take it down" is not left armed for the NEXT request after %s', async (_how, decideBy) => {
    const NEXT = '99999999-9999-4999-8999-999999999999';
    const served = serve(drive());
    vi.mocked(api.decideMemorialTakedown).mockImplementation(async (_p, _r, body) => {
      served.set(drive({ requests: [request({ outcome: decidedAs(body.outcome) })] }));
      return { requestId: REQ, outcome: body.outcome, decidedAt: '2026-10-27T09:00:00.000Z' };
    });
    vi.mocked(api.recordMemorialTakedownRequest).mockImplementation(async () => {
      served.set(drive({ requests: [request({ outcome: decidedAs('kept') }), request({ requestId: NEXT })] }));
      return { requestId: NEXT, poolId: POOL, dueAt: '2026-11-02T10:00:00.000Z' };
    });
    renderPage();
    fireEvent.click(await screen.findByTestId('takedown-take-down')); // the operator arms it…
    expect(screen.getByTestId('takedown-confirm')).toBeInTheDocument();
    await decideBy();

    const form = await screen.findByTestId('takedown-record'); // …the request ends, and a new call-back is recorded
    fireEvent.click(within(form).getByRole('checkbox'));
    fireEvent.click(within(form).getByRole('button', { name: 'Record the request' }));
    expect(await screen.findByTestId('takedown-take-down')).toBeInTheDocument();
    expect(screen.queryByTestId('takedown-confirm')).toBeNull();
  });
});

describe('RS3 — "Try again" cannot make the page worse, and is offered only where it can help', () => {
  it('(a) a retry that FAILS keeps the page, its button and an alert — ⛔ not a dead-end page', async () => {
    serve(drive({ requests: [], nomineeToCallBack: { name: 'Asha Devi', mobile: null } }));
    renderPage();
    const unavailable = await screen.findByTestId('takedown-record-unavailable');
    vi.mocked(api.getMemorialTakedownDrive).mockRejectedValueOnce(new ApiError(500, 'internal_error', 'x'));
    fireEvent.click(within(unavailable).getByRole('button', { name: 'Try again' }));

    expect(await screen.findByTestId('takedown-refresh-error')).toHaveTextContent('Could not load this drive. Please reload.');
    expect(screen.getByTestId('takedown-record-unavailable')).toBeInTheDocument();
    expect(within(screen.getByTestId('takedown-record-unavailable')).getByRole('button', { name: 'Try again' })).toBeEnabled();
  });

  it('(b) no nominee on record: the panel says so and offers no retry that could never succeed', async () => {
    serve(drive({ requests: [], nomineeToCallBack: null }));
    renderPage();
    const unavailable = await screen.findByTestId('takedown-record-unavailable');
    expect(unavailable).toHaveTextContent('Not readable just now');
    expect(within(unavailable).queryByRole('button', { name: 'Try again' })).toBeNull();
  });
});

// Story 11b.5a (KL11 / AC8) — the operator sees the family list as the page shows it, under the words.
describe('Story 11b.5a — the family list on the drive view', () => {
  it('lists each relation with its names (the page\'s rows), under the words; ⛔ list ⇒ nothing; unreadable ⇒ a line', async () => {
    const shown = drive().shown!;
    vi.mocked(api.getMemorialTakedownDrive).mockResolvedValue(
      drive({ shown: { ...shown, kinship: [{ relation: 'wife', names: ['परीक्षा-पत्नी'] }, { relation: 'son', names: ['अ', 'ब'] }] } }),
    );
    const { unmount } = renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    const list = await screen.findByTestId('takedown-kinship');
    expect(list).toHaveTextContent('Wife: परीक्षा-पत्नी');
    expect(list).toHaveTextContent('Son: अ, ब');
    expect(follows(screen.getByText('माँ हमेशा मुस्कुराती थीं।'), list)).toBe(true);
    unmount();
    vi.mocked(api.getMemorialTakedownDrive).mockResolvedValue(drive());
    const second = renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    await screen.findByTestId('takedown-shown');
    expect(screen.queryByTestId('takedown-kinship')).toBeNull();
    second.unmount();
    vi.mocked(api.getMemorialTakedownDrive).mockResolvedValue(drive({ shown: { ...shown, kinship: null } }));
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    expect(await screen.findByText('The family list could not be read just now.')).toBeInTheDocument();
  });
});

// ─── Story 11b.5b — a named relative's own name off the family list (AC7; KR2 / KR3 / KR4 / KR11) ───────────────────────────
describe('Story 11b.5b — "Remove at this person\'s request" on the drive view', () => {
  /** An UNTERMINATED right-to-left override — built from its code point so this file holds no invisible character. */
  const RLO = String.fromCharCode(0x202e);
  const SHOWN = '77777777-7777-4777-8777-777777777777';
  const A = { relation: 'son' as const, name: 'परीक्षा-पुत्र एक' };
  const B = { relation: 'son' as const, name: `परीक्षा${RLO}दो` };
  const W = { relation: 'wife' as const, name: 'परीक्षा-पत्नी' };
  const withEntries = (entries: { index: number; relation: 'son' | 'wife'; name: string }[], submissionId: string = SHOWN) =>
    drive({
      requests: [],
      shown: {
        submissionId,
        sentAt: '2026-10-20T10:00:00.000Z',
        words: ['माँ।'],
        hasPhoto: false,
        photoUrl: null,
        altText: null,
        kinship: [{ relation: 'son', names: entries.filter((e) => e.relation === 'son').map((e) => e.name) }],
        kinshipEntries: entries,
      },
    });
  const removeCalls = () => vi.mocked(api.removeMemorialTakedownKinshipEntry).mock.calls;

  async function openConfirmFor(index: number): Promise<HTMLElement> {
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    fireEvent.click(await screen.findByTestId(`takedown-kinship-remove-${index}`));
    return screen.getByTestId('takedown-kinship-confirm');
  }

  it('the script (K-6), one row per VISIBLE entry with its own control (K-5), a bidi control made visible, ⛔ no tick, ⛔ no free-text field', async () => {
    serve(withEntries([{ index: 0, ...A }, { index: 2, ...W }, { index: 3, ...B }]));
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    const section = await screen.findByTestId('takedown-kinship-removal');
    expect(within(section).getByTestId('takedown-kinship-script')).toHaveTextContent(
      'Ask the caller to say their own name and how they are related to the member. Do not read the list out. Remove a name only if the caller is that person. This removes the name from the family list only — not from the family\'s words or the photo.',
    );
    expect(within(section).getAllByRole('button', { name: "Remove at this person's request" })).toHaveLength(3);
    expect(screen.getByTestId('takedown-kinship-entry-2')).toHaveTextContent(`${resolveEn('takedown.kinship.remove')}`);
    expect(within(screen.getByTestId('takedown-kinship-entry-3')).getByTestId('takedown-kinship-bidi-marker')).toHaveTextContent('U+202E');
    expect(screen.queryByTestId('takedown-kinship-entry-1')).toBeNull();
    expect(section.querySelectorAll('textarea, input:not([type="checkbox"])')).toHaveLength(0);
    expect(section).not.toHaveTextContent('photo:');
  });

  it('the confirm names the entry through the real resolver (K-7); an identical entry is pointed out (K-12); confirming posts ONE position with the attestation', async () => {
    serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }, { index: 3, ...A }]));
    vi.mocked(api.removeMemorialTakedownKinshipEntry).mockResolvedValue({ removalId: 'r1', carried: 0 });
    const confirm = await openConfirmFor(0);
    expect(confirm).toHaveTextContent(
      `Remove Son — ${A.name} from the page? It leaves the page within about 5 minutes. The family will be told in the app that it was removed at that person's request.`,
    );
    expect(within(confirm).getByTestId('takedown-kinship-same-name')).toHaveTextContent(
      `The list also has another Son — ${A.name}. Ask the caller whether that entry is also them; if it is, remove it separately.`,
    );
    fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
    await waitFor(() => expect(removeCalls()).toHaveLength(1));
    expect(removeCalls()[0]!.slice(0, 3)).toEqual([PARIWAR, POOL, { shownSubmissionId: SHOWN, index: 0, callerAskedForOwnName: true }]);
    expect(typeof removeCalls()[0]![3]).toBe('string');
    expect(await screen.findByText('That name has been removed.')).toHaveAttribute('role', 'status');
    expect(api.decideMemorialTakedown).not.toHaveBeenCalled();
  });

  it('⛔ no K-12 line when the chosen entry has no twin; Cancel posts nothing', async () => {
    serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
    const confirm = await openConfirmFor(1);
    expect(within(confirm).queryByTestId('takedown-kinship-same-name')).toBeNull();
    fireEvent.click(within(confirm).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByTestId('takedown-kinship-confirm')).toBeNull();
    expect(removeCalls()).toHaveLength(0);
  });

  it('⭐ the step-up is the REMOVAL\'s (K-14, its own OTP request): verifying retries the REMOVAL with the same key — ⛔ never the take-down', async () => {
    serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
    let elevated = false;
    vi.mocked(api.removeMemorialTakedownKinshipEntry).mockImplementation(async () => {
      if (!elevated) throw new ApiError(403, 'auth.step_up_required', 'x');
      return { removalId: 'r1', carried: 0 };
    });
    vi.mocked(api.requestMemorialTakedownKinshipRemovalStepUp).mockResolvedValue({ sent: true, expiresInSeconds: 300 });
    vi.mocked(api.verifyStepUp).mockImplementation(async () => {
      elevated = true;
      return { elevated: true, elevatedUntil: '2026-12-10T09:10:00.000Z' };
    });
    const confirm = await openConfirmFor(1);
    fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
    const panel = await screen.findByTestId('takedown-kinship-step-up');
    expect(panel).toHaveTextContent('Removing a name needs a fresh verification.');
    expect(panel).not.toHaveTextContent('Taking a memorial down');
    expect(screen.queryByTestId('takedown-step-up')).toBeNull();
    fireEvent.click(within(panel).getByRole('button', { name: 'Send me a code' }));
    await waitFor(() => expect(api.requestMemorialTakedownKinshipRemovalStepUp).toHaveBeenCalledTimes(1));
    expect(api.requestMemorialTakedownStepUp).not.toHaveBeenCalled();
    expect(await screen.findByText('Code sent. Enter it below.')).toBeInTheDocument();
    fireEvent.change(within(panel).getByLabelText('Code'), { target: { value: '123456' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Verify' }));
    await waitFor(() => expect(removeCalls()).toHaveLength(2));
    expect(removeCalls()[1]).toEqual(removeCalls()[0]);
    expect(api.decideMemorialTakedown).not.toHaveBeenCalled();
    expect(await screen.findByText('That name has been removed.')).toBeInTheDocument();
  });

  it('focus: when the step-up panel appears under a Confirm, it goes to the panel\'s first action — ⛔ not to <body> (the real-Chrome pass of 11b.5b)', async () => {
    serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
    vi.mocked(api.removeMemorialTakedownKinshipEntry).mockRejectedValue(new ApiError(403, 'auth.step_up_required', 'x'));
    const confirm = await openConfirmFor(1);
    fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
    const panel = await screen.findByTestId('takedown-kinship-step-up');
    await waitFor(() => expect(document.activeElement).toBe(within(panel).getByRole('button', { name: 'Send me a code' })));
    // The take-down's own panel keeps its behaviour — asserted in the take-down block ("the take-down's step-up panel does ⛔ take focus").
  });

  it.each([
    ['memorial_takedown.kinship_entry_not_shown', 'That name is no longer on the page. Reload to see what the page shows now.'],
    ['memorial_takedown.shown_changed', 'The page now shows a different version. Reload to see what it shows before removing a name.'],
    ['memorial_takedown.not_found', 'There is no family list on the page to remove a name from.'],
  ])('a refusal `%s` is the removal\'s OWN sentence (⛔ never the request\'s "close it" copy) and the drive is read again', async (code, sentence) => {
    serve(withEntries([{ index: 0, ...A }]));
    vi.mocked(api.removeMemorialTakedownKinshipEntry).mockRejectedValue(new ApiError(code.endsWith('not_found') ? 404 : 409, code, 'x'));
    const confirm = await openConfirmFor(0);
    fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
    const alert = await screen.findByTestId('takedown-kinship-error');
    expect(alert).toHaveTextContent(sentence);
    expect(alert).not.toHaveTextContent('Close the request as changed');
    await waitFor(() => expect(api.getMemorialTakedownDrive).toHaveBeenCalledTimes(2));
  });

  it('⛔ no removal section when the shown list has no visible entry, or cannot be read', async () => {
    serve(withEntries([]));
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    await screen.findByTestId('takedown-shown');
    expect(screen.queryByTestId('takedown-kinship-removal')).toBeNull();
    // P23 — the OTHER branch of `kinshipEntries !== null`: a list that cannot be read (the old test only passed `[]`).
    cleanup();
    const unreadable = withEntries([]);
    serve({ ...unreadable, shown: { ...unreadable.shown!, kinship: null, kinshipEntries: null } });
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    expect(await screen.findByText('The family list could not be read just now.')).toBeInTheDocument();
    expect(screen.queryByTestId('takedown-kinship-removal')).toBeNull();
  });

  it('P23 — ⛔ no free-text field with the CONFIRM open either (the old scan ran on the idle section only)', async () => {
    serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
    const confirm = await openConfirmFor(1);
    const section = screen.getByTestId('takedown-kinship-removal');
    expect(within(section).getByTestId('takedown-kinship-confirm')).toBe(confirm);
    expect(section.querySelectorAll('textarea, input:not([type="checkbox"])')).toHaveLength(0);
  });

  // ─── Code review P16 — the section's own outcome outlives the refetch its mutation triggers ───────────────────────────────
  describe('P16 — the done line and the refusal outlive the refetch (a changed drive after the write)', () => {
    const OTHER = '99999999-9999-4999-8999-999999999999';

    it('the LAST visible entry removed: the refetch empties the list, the done line stays, the script and the rows go', async () => {
      const served = serve(withEntries([{ index: 0, ...A }]));
      vi.mocked(api.removeMemorialTakedownKinshipEntry).mockImplementation(async () => {
        served.set(withEntries([]));
        return { removalId: 'r1', carried: 0 };
      });
      const confirm = await openConfirmFor(0);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      await waitFor(() => expect(api.getMemorialTakedownDrive).toHaveBeenCalledTimes(2));
      expect(await screen.findByText('That name has been removed.')).toHaveAttribute('role', 'status');
      await waitFor(() => expect(screen.queryByTestId('takedown-kinship-entries')).toBeNull());
      expect(screen.queryByTestId('takedown-kinship-script')).toBeNull();
      expect(screen.getByTestId('takedown-kinship-status')).toHaveTextContent('That name has been removed.');
    });

    it('a `shown_changed` refusal: the refetch shows ANOTHER version, and the sentence that says so is still on the screen', async () => {
      const served = serve(withEntries([{ index: 0, ...A }]));
      vi.mocked(api.removeMemorialTakedownKinshipEntry).mockImplementation(async () => {
        served.set(withEntries([{ index: 0, ...W }], OTHER));
        throw new ApiError(409, 'memorial_takedown.shown_changed', 'x');
      });
      const confirm = await openConfirmFor(0);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      await waitFor(() => expect(api.getMemorialTakedownDrive).toHaveBeenCalledTimes(2));
      // The NEW version's list is what the page shows now …
      await waitFor(() => expect(screen.getByTestId('takedown-kinship-entry-0')).toHaveTextContent(W.name));
      // … and the operator still reads why.
      expect(screen.getByTestId('takedown-kinship-error')).toHaveTextContent(
        'The page now shows a different version. Reload to see what it shows before removing a name.',
      );
      // The confirm was for a position of the OLD version: gone, ⛔ never re-pointed at the new version's entry 0.
      expect(screen.queryByTestId('takedown-kinship-confirm')).toBeNull();
    });

    it('`kinship_entry_not_shown` on the LAST entry (another operator got there first): the refusal stays after the list empties', async () => {
      const served = serve(withEntries([{ index: 0, ...A }]));
      vi.mocked(api.removeMemorialTakedownKinshipEntry).mockImplementation(async () => {
        served.set(withEntries([]));
        throw new ApiError(409, 'memorial_takedown.kinship_entry_not_shown', 'x');
      });
      const confirm = await openConfirmFor(0);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      await waitFor(() => expect(api.getMemorialTakedownDrive).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(screen.queryByTestId('takedown-kinship-entries')).toBeNull());
      expect(screen.getByTestId('takedown-kinship-error')).toHaveTextContent('That name is no longer on the page.');
    });
  });

  // ─── P17 — a call that got NO answer is an unknown outcome ───────────────────────────────────────────────────────────────────
  describe('P17 — no answer (the network, a timeout) is ⛔ a failure: the key and the confirm stay', () => {
    it('the retry REPLAYS the same Idempotency-Key and the unknown-outcome sentence is shown', async () => {
      serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      vi.mocked(api.removeMemorialTakedownKinshipEntry)
        .mockRejectedValueOnce(new TypeError('Failed to fetch'))
        .mockResolvedValueOnce({ removalId: 'r1', carried: 0 });
      const confirm = await openConfirmFor(1);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      const alert = await screen.findByTestId('takedown-kinship-error');
      expect(alert).toHaveTextContent('We did not get an answer. The name may have been removed — reload to check before trying again.');
      expect(alert).not.toHaveTextContent('Could not record this');
      // The confirm is still open, so pressing it again is the SAME attempt.
      expect(screen.getByTestId('takedown-kinship-confirm')).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('takedown-kinship-confirm-remove'));
      await waitFor(() => expect(removeCalls()).toHaveLength(2));
      expect(removeCalls()[1]![3]).toBe(removeCalls()[0]![3]);
      expect(removeCalls()[1]![2]).toEqual(removeCalls()[0]![2]);
      expect(await screen.findByText('That name has been removed.')).toBeInTheDocument();
    });

    it('an ANSWERED refusal still closes the confirm and drops the key (the next attempt is a new one)', async () => {
      serve(withEntries([{ index: 0, ...A }]));
      vi.mocked(api.removeMemorialTakedownKinshipEntry)
        .mockRejectedValueOnce(new ApiError(409, 'memorial_takedown.kinship_entry_not_shown', 'x'))
        .mockResolvedValueOnce({ removalId: 'r1', carried: 0 });
      let confirm = await openConfirmFor(0);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      await screen.findByTestId('takedown-kinship-error');
      expect(screen.queryByTestId('takedown-kinship-confirm')).toBeNull();
      fireEvent.click(screen.getByTestId('takedown-kinship-remove-0'));
      confirm = screen.getByTestId('takedown-kinship-confirm');
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      await waitFor(() => expect(removeCalls()).toHaveLength(2));
      expect(removeCalls()[1]![3]).not.toBe(removeCalls()[0]![3]);
    });

    it('a 403 that is ⛔ NOT the step-up signal (`rbac.forbidden`) is the role\'s own "no access" line, ⛔ not "Could not record this"', async () => {
      serve(withEntries([{ index: 0, ...A }]));
      vi.mocked(api.removeMemorialTakedownKinshipEntry).mockRejectedValue(new ApiError(403, 'rbac.forbidden', 'x'));
      const confirm = await openConfirmFor(0);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      const alert = await screen.findByTestId('takedown-kinship-error');
      expect(alert).toHaveTextContent('You do not have access to memorial take-downs in this Pariwar.');
      expect(alert).not.toHaveTextContent('Could not record this');
    });
  });

  // ─── P18 / P22 (b) — nothing can be pressed while a call is in flight ────────────────────────────────────────────────────────
  it('P18 — Cancel (and every row, and Confirm) is disabled while the removal is in flight; the done line follows the answer', async () => {
    serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
    let answer: (v: { removalId: string; carried: 0 }) => void = () => undefined;
    vi.mocked(api.removeMemorialTakedownKinshipEntry).mockImplementation(
      () => new Promise((resolve) => { answer = resolve; }),
    );
    const confirm = await openConfirmFor(1);
    fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
    await waitFor(() => expect(within(screen.getByTestId('takedown-kinship-confirm')).getByTestId('takedown-kinship-cancel')).toBeDisabled());
    expect(screen.getByTestId('takedown-kinship-confirm-remove')).toBeDisabled();
    expect(screen.getByTestId('takedown-kinship-remove-0')).toBeDisabled();
    expect(screen.getByTestId('takedown-kinship-remove-1')).toBeDisabled();
    // A click on the disabled Cancel does nothing: the confirm stays open.
    fireEvent.click(screen.getByTestId('takedown-kinship-cancel'));
    expect(screen.getByTestId('takedown-kinship-confirm')).toBeInTheDocument();
    await act(async () => {
      answer({ removalId: 'r1', carried: 0 });
    });
    expect(await screen.findByText('That name has been removed.')).toBeInTheDocument();
  });

  // ─── R2-3 — ⛔ nothing here waits on the drive read (P21 had returned the refetch from `onSettled`) ─────────────────────────────
  describe('R2-3 — the section hides the position it just removed itself; the refetch only confirms it', () => {
    it('a drive read that NEVER settles leaves the section usable: the done line shows, the removed row is gone, the other row is live', async () => {
      serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      vi.mocked(api.removeMemorialTakedownKinshipEntry).mockResolvedValue({ removalId: 'r1', carried: 0 });
      const confirm = await openConfirmFor(1);
      vi.mocked(api.getMemorialTakedownDrive).mockImplementation(() => new Promise(() => undefined));
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      expect(await screen.findByText('That name has been removed.')).toBeInTheDocument();
      expect(screen.queryByTestId('takedown-kinship-entry-1')).toBeNull();
      expect(screen.getByTestId('takedown-kinship-remove-0')).not.toBeDisabled();
    });

    it('a drive read that FAILS (the old list stays) shows no row for the name just removed', async () => {
      serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      vi.mocked(api.removeMemorialTakedownKinshipEntry).mockResolvedValue({ removalId: 'r1', carried: 0 });
      const confirm = await openConfirmFor(1);
      vi.mocked(api.getMemorialTakedownDrive).mockRejectedValue(new Error('network'));
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      expect(await screen.findByText('That name has been removed.')).toBeInTheDocument();
      await waitFor(() => expect(api.getMemorialTakedownDrive).toHaveBeenCalledTimes(2));
      expect(screen.queryByTestId('takedown-kinship-entry-1')).toBeNull();
      expect(screen.getByTestId('takedown-kinship-entry-0')).toBeInTheDocument();
    });
  });

  // ─── R2-4 — the done line is about the version it was made on; the section survives an unreadable list ────────────────────────
  describe('R2-4 — the done line is scoped to its version, and the section outlives a list that becomes unreadable', () => {
    it('R3-1 — the refetch shows ANOTHER version: the removal DID commit, so K-8 stays, and the page says it now shows a different version', async () => {
      const served = serve(withEntries([{ index: 0, ...A }]));
      vi.mocked(api.removeMemorialTakedownKinshipEntry).mockImplementation(async () => {
        served.set(withEntries([{ index: 0, ...W }], '99999999-9999-4999-8999-999999999999'));
        return { removalId: 'r1', carried: 0 };
      });
      const confirm = await openConfirmFor(0);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      await waitFor(() => expect(screen.getByTestId('takedown-kinship-entry-0')).toHaveTextContent(W.name));
      // ⛔ never silence: a repeat on the NEW version would take off ANOTHER person.
      expect(screen.getByTestId('takedown-kinship-status')).toHaveTextContent('That name has been removed.');
      expect(screen.getByTestId('takedown-kinship-moved')).toHaveTextContent(
        'The page now shows a different version. Reload to see what it shows before removing a name.',
      );
    });

    it('the refetch returns an UNREADABLE list for the SAME version: the section stays, and the done line (about that version) with it', async () => {
      const served = serve(withEntries([{ index: 0, ...A }]));
      vi.mocked(api.removeMemorialTakedownKinshipEntry).mockImplementation(async () => {
        const u = withEntries([]);
        served.set({ ...u, shown: { ...u.shown!, kinship: null, kinshipEntries: null } });
        return { removalId: 'r1', carried: 0 };
      });
      const confirm = await openConfirmFor(0);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      expect(await screen.findByText('The family list could not be read just now.')).toBeInTheDocument();
      expect(screen.getByTestId('takedown-kinship-status')).toHaveTextContent('That name has been removed.');
    });
  });

  // ─── R2-2 — an answer that does not say whether the write committed keeps the confirm and the key ────────────────────────────────
  // ─── ROUND 3 — the act's cause, its version, and what it leaves locked ─────────────────────────────────────────────────────────
  describe('R3 — one cause per notice, the act\'s version, and what an unknown outcome leaves locked', () => {
    const OTHER = '99999999-9999-4999-8999-999999999999';
    const THIRD = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const SHOWN_CHANGED = 'The page now shows a different version. Reload to see what it shows before removing a name.';
    const held = () => {
      let answer: (v: { removalId: string; carried: 0 }) => void = () => undefined;
      let fail: (e: unknown) => void = () => undefined;
      vi.mocked(api.removeMemorialTakedownKinshipEntry).mockImplementation(
        () => new Promise((resolve, reject) => { answer = resolve; fail = reject; }),
      );
      return { answer: (v: { removalId: string; carried: 0 }) => answer(v), fail: (e: unknown) => fail(e) };
    };
    async function pressConfirmOn(index: number): Promise<ReturnType<typeof renderPage>> {
      const page = renderPage();
      fireEvent.click(await screen.findByTestId(`takedown-kinship-remove-${index}`));
      fireEvent.click(within(screen.getByTestId('takedown-kinship-confirm')).getByTestId('takedown-kinship-confirm-remove'));
      await waitFor(() => expect(removeCalls()).toHaveLength(1));
      return page;
    }

    it('R3-1 — the answer (a success) arrives AFTER the refetch moved the version: K-8 still shows, with the "different version" sentence beside it', async () => {
      const served = serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      const call = held();
      const { refetch } = await pressConfirmOn(1);
      served.set(withEntries([{ index: 0, ...A }], OTHER));
      await refetch();
      await waitFor(() => expect(screen.queryByTestId('takedown-kinship-entry-1')).toBeNull());
      await act(async () => {
        call.answer({ removalId: 'r1', carried: 0 });
      });
      expect(screen.getByTestId('takedown-kinship-status')).toHaveTextContent('That name has been removed.');
      expect(screen.getByTestId('takedown-kinship-moved')).toHaveTextContent(SHOWN_CHANGED);
      expect(screen.queryByTestId('takedown-kinship-gone')).toBeNull();
    });

    it('R3-5 — the entry vanishes while the call is STILL IN FLIGHT: ⛔ no "no longer on the page" beside the done line that follows', async () => {
      const served = serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      const call = held();
      const { refetch } = await pressConfirmOn(1);
      served.set(withEntries([{ index: 0, ...A }]));
      await refetch();
      await waitFor(() => expect(screen.queryByTestId('takedown-kinship-confirm')).toBeNull());
      expect(screen.queryByTestId('takedown-kinship-gone')).toBeNull();
      await act(async () => {
        call.answer({ removalId: 'r1', carried: 0 });
      });
      expect(screen.getByTestId('takedown-kinship-status')).toHaveTextContent('That name has been removed.');
      expect(screen.queryByTestId('takedown-kinship-gone')).toBeNull();
      expect(screen.queryByTestId('takedown-kinship-moved')).toBeNull();
    });

    it('R3-5 — the VERSION changes under an open confirm: the sentence is "a different version" (⛔ not "no longer on the page"), and it is tied to the version it was raised on', async () => {
      const served = serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      const { refetch } = renderPage();
      fireEvent.click(await screen.findByTestId('takedown-kinship-remove-1'));
      served.set(withEntries([{ index: 0, ...A }, { index: 1, ...W }], OTHER));
      await refetch();
      await waitFor(() => expect(screen.queryByTestId('takedown-kinship-confirm')).toBeNull());
      expect(screen.getByTestId('takedown-kinship-gone')).toHaveTextContent(SHOWN_CHANGED);
      expect(screen.getByTestId('takedown-kinship-gone')).not.toHaveTextContent('no longer on the page');
      // A later version: the notice was about the one before it.
      served.set(withEntries([{ index: 0, ...A }, { index: 1, ...W }], THIRD));
      await refetch();
      await waitFor(() => expect(screen.queryByTestId('takedown-kinship-gone')).toBeNull());
    });

    it('R3-5 — the list becomes UNREADABLE under an open confirm: ⛔ no "no longer on the page" (the name was not removed); the page\'s own line stands', async () => {
      const served = serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      const { refetch } = renderPage();
      fireEvent.click(await screen.findByTestId('takedown-kinship-remove-1'));
      const u = withEntries([]);
      served.set({ ...u, shown: { ...u.shown!, kinship: null, kinshipEntries: null } });
      await refetch();
      await waitFor(() => expect(screen.queryByTestId('takedown-kinship-confirm')).toBeNull());
      expect(screen.getByText('The family list could not be read just now.')).toBeInTheDocument();
      expect(screen.queryByTestId('takedown-kinship-gone')).toBeNull();
    });

    it('R3-4 — after an unknown outcome the OTHER rows are locked (a click would wipe the warning and the key); Cancel is the way out', async () => {
      serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      vi.mocked(api.removeMemorialTakedownKinshipEntry).mockRejectedValue(new TypeError('Failed to fetch'));
      const confirm = await openConfirmFor(1);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      await screen.findByTestId('takedown-kinship-error');
      expect(screen.getByTestId('takedown-kinship-remove-0')).toBeDisabled();
      expect(screen.getByTestId('takedown-kinship-remove-1')).toBeDisabled();
      // The warning survives a click on a locked row.
      fireEvent.click(screen.getByTestId('takedown-kinship-remove-0'));
      expect(screen.getByTestId('takedown-kinship-error')).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('takedown-kinship-cancel'));
      expect(screen.getByTestId('takedown-kinship-remove-0')).not.toBeDisabled();
    });

    it('R3-8 — a late unknown-outcome answer does ⛔ pull focus back from where the operator went', async () => {
      serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      const call = held();
      await pressConfirmOn(1);
      const elsewhere = document.createElement('input');
      document.body.appendChild(elsewhere);
      try {
        elsewhere.focus();
        await act(async () => {
          call.fail(new TypeError('Failed to fetch'));
        });
        expect(await screen.findByTestId('takedown-kinship-error')).toBeInTheDocument();
        expect(document.activeElement).toBe(elsewhere);
      } finally {
        elsewhere.remove();
      }
    });

    it('R2-4 / R3-10 — an UNKNOWN outcome outlives a version swap (it may be a committed, irreversible removal): its sentence stays', async () => {
      const served = serve(withEntries([{ index: 0, ...A }]));
      vi.mocked(api.removeMemorialTakedownKinshipEntry).mockImplementation(async () => {
        served.set(withEntries([{ index: 0, ...W }], OTHER));
        throw new ApiError(504, 'http.504', 'x');
      });
      const confirm = await openConfirmFor(0);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      await waitFor(() => expect(screen.getByTestId('takedown-kinship-entry-0')).toHaveTextContent(W.name));
      expect(screen.getByTestId('takedown-kinship-error')).toHaveTextContent('We did not get an answer.');
    });

    it('R2-4 / R3-10 — any OTHER refusal is about its own version: after a swap it is ⛔ shown as if about the new list — the "different version" sentence is', async () => {
      const served = serve(withEntries([{ index: 0, ...A }]));
      vi.mocked(api.removeMemorialTakedownKinshipEntry).mockImplementation(async () => {
        served.set(withEntries([{ index: 0, ...W }], OTHER));
        throw new ApiError(409, 'memorial_takedown.kinship_entry_not_shown', 'x');
      });
      const confirm = await openConfirmFor(0);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      await waitFor(() => expect(screen.getByTestId('takedown-kinship-entry-0')).toHaveTextContent(W.name));
      expect(screen.queryByTestId('takedown-kinship-error')).toBeNull();
      expect(screen.getByTestId('takedown-kinship-moved')).toHaveTextContent(SHOWN_CHANGED);
    });
  });

  it.each([
    ['a 504 from a proxy', () => new ApiError(504, 'http.504', 'x')],
    ['a 500 after the commit', () => new ApiError(500, 'internal_error', 'x')],
    ['the same-key retry meeting the first call (409 idempotency_in_progress)', () => new ApiError(409, 'memorial_takedown.idempotency_in_progress', 'x')],
  ] as const)('R2-2 — %s is an UNKNOWN outcome: the confirm stays, the next press replays the SAME key, and focus comes back to the confirm', async (_n, makeError) => {
    serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
    vi.mocked(api.removeMemorialTakedownKinshipEntry)
      .mockRejectedValueOnce(makeError())
      .mockResolvedValueOnce({ removalId: 'r1', carried: 0 });
    const confirm = await openConfirmFor(1);
    // The operator's focus is ON Confirm when it is pressed (a disabled button keeps it in jsdom, a real browser drops it).
    const button = within(confirm).getByTestId('takedown-kinship-confirm-remove');
    button.focus();
    fireEvent.click(button);
    const alert = await screen.findByTestId('takedown-kinship-error');
    expect(alert).toHaveTextContent('We did not get an answer. The name may have been removed — reload to check before trying again.');
    expect(alert).not.toHaveTextContent('Could not record this');
    expect(screen.getByTestId('takedown-kinship-confirm')).toBeInTheDocument();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByTestId('takedown-kinship-confirm')));
    fireEvent.click(screen.getByTestId('takedown-kinship-confirm-remove'));
    await waitFor(() => expect(removeCalls()).toHaveLength(2));
    expect(removeCalls()[1]![3]).toBe(removeCalls()[0]![3]);
    expect(await screen.findByText('That name has been removed.')).toBeInTheDocument();
  });

  // ─── P19 — which row, where focus goes, what is announced (a jsdom reading: no screen reader and no real browser was run) ─────────
  describe('P19 — every row button names its row; focus follows the confirm; the confirm is announced', () => {
    it('each Remove button is DESCRIBED by its own row (relation and name), the visible K-5 copy unchanged', async () => {
      serve(withEntries([{ index: 0, ...A }, { index: 2, ...W }]));
      renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
      for (const [index, e] of [[0, A], [2, W]] as const) {
        const button = await screen.findByTestId(`takedown-kinship-remove-${index}`);
        expect(button).toHaveTextContent("Remove at this person's request");
        const id = button.getAttribute('aria-describedby');
        expect(id).toBeTruthy();
        const described = document.getElementById(id!)!;
        expect(described).toHaveTextContent(e.name);
        expect(described).toHaveTextContent(e.relation === 'son' ? 'Son' : 'Wife');
      }
      expect(screen.getByTestId('takedown-kinship-remove-0').getAttribute('aria-describedby')).not.toBe(
        screen.getByTestId('takedown-kinship-remove-2').getAttribute('aria-describedby'),
      );
    });

    it('opening the confirm moves focus to it and ANNOUNCES it (the status region, `sr-only` — it is already on the screen)', async () => {
      serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      const confirm = await openConfirmFor(1);
      await waitFor(() => expect(document.activeElement).toBe(confirm));
      const status = screen.getByTestId('takedown-kinship-status');
      expect(status).toHaveTextContent(`Remove Wife — ${W.name} from the page?`);
      expect(status).toHaveClass('sr-only');
    });

    it('Cancel returns focus to THAT row\'s own button; a removal lands it on the section (the row button is gone / going)', async () => {
      const served = serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      vi.mocked(api.removeMemorialTakedownKinshipEntry).mockImplementation(async () => {
        served.set(withEntries([{ index: 0, ...A }]));
        return { removalId: 'r1', carried: 0 };
      });
      let confirm = await openConfirmFor(1);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-cancel'));
      await waitFor(() => expect(document.activeElement).toBe(screen.getByTestId('takedown-kinship-remove-1')));
      fireEvent.click(screen.getByTestId('takedown-kinship-remove-1'));
      confirm = screen.getByTestId('takedown-kinship-confirm');
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      await screen.findByText('That name has been removed.');
      await waitFor(() => expect(document.activeElement).toBe(screen.getByTestId('takedown-kinship-removal')));
    });
  });

  // ─── P22 — state hygiene ─────────────────────────────────────────────────────────────────────────────────────────────────────
  describe('P22 — the step-up flow keeps its state honest', () => {
    function needsTheCode() {
      let elevated = false;
      vi.mocked(api.removeMemorialTakedownKinshipEntry).mockImplementation(async () => {
        if (!elevated) throw new ApiError(403, 'auth.step_up_required', 'x');
        return { removalId: 'r1', carried: 0 };
      });
      vi.mocked(api.requestMemorialTakedownKinshipRemovalStepUp).mockResolvedValue({ sent: true, expiresInSeconds: 300 });
      return {
        elevate: () => {
          elevated = true;
        },
      };
    }

    it('(a) the entry vanishes while the code is asked for ⇒ the confirm AND the step-up panel go, the operator reads why, and focus lands on the section (R2-5)', async () => {
      const served = serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      vi.mocked(api.removeMemorialTakedownKinshipEntry).mockImplementation(async () => {
        served.set(withEntries([{ index: 0, ...A }]));
        throw new ApiError(403, 'auth.step_up_required', 'x');
      });
      const confirm = await openConfirmFor(1);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      await waitFor(() => expect(api.getMemorialTakedownDrive).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(screen.queryByTestId('takedown-kinship-entry-1')).toBeNull());
      expect(screen.queryByTestId('takedown-kinship-confirm')).toBeNull();
      expect(screen.queryByTestId('takedown-kinship-step-up')).toBeNull();
      // R2-5 (a) — ⛔ silence: the existing "no longer on the page" sentence says what happened.
      expect(await screen.findByTestId('takedown-kinship-gone')).toHaveTextContent('That name is no longer on the page.');
      // R2-5 (b) — the focused confirm was removed: focus is ⛔ left on `body` (a jsdom reading, ⛔ no real browser).
      await waitFor(() => expect(document.activeElement).toBe(screen.getByTestId('takedown-kinship-removal')));
    });

    it('(b) the rows are disabled while a code is being verified', async () => {
      serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      needsTheCode();
      vi.mocked(api.verifyStepUp).mockImplementation(() => new Promise(() => undefined));
      const confirm = await openConfirmFor(1);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      const panel = await screen.findByTestId('takedown-kinship-step-up');
      fireEvent.change(within(panel).getByLabelText('Code'), { target: { value: '123456' } });
      fireEvent.click(within(panel).getByRole('button', { name: 'Verify' }));
      await waitFor(() => expect(api.verifyStepUp).toHaveBeenCalledTimes(1));
      await waitFor(() => expect(screen.getByTestId('takedown-kinship-remove-0')).toBeDisabled());
      expect(screen.getByTestId('takedown-kinship-remove-1')).toBeDisabled();
    });

    it('(c) the retry after a verified code is refused for the step-up AGAIN ⇒ the prompt starts over (no "Code sent" with no code sent)', async () => {
      serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      // The first call draws the step-up; the RETRY is held, then refused for the step-up again — so the settle is ⛔ guessed by a
      // button's state: it happens when this test says so.
      let refuseRetry: (e: unknown) => void = () => undefined;
      vi.mocked(api.removeMemorialTakedownKinshipEntry)
        .mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'x'))
        .mockImplementationOnce(() => new Promise((_resolve, reject) => { refuseRetry = reject; }));
      vi.mocked(api.requestMemorialTakedownKinshipRemovalStepUp).mockResolvedValue({ sent: true, expiresInSeconds: 300 });
      vi.mocked(api.verifyStepUp).mockResolvedValue({ elevated: true, elevatedUntil: '2026-12-10T09:10:00.000Z' });
      const confirm = await openConfirmFor(1);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      const panel = await screen.findByTestId('takedown-kinship-step-up');
      fireEvent.click(within(panel).getByRole('button', { name: 'Send me a code' }));
      expect(await screen.findByText('Code sent. Enter it below.')).toBeInTheDocument();
      fireEvent.change(within(panel).getByLabelText('Code'), { target: { value: '123456' } });
      fireEvent.click(within(panel).getByRole('button', { name: 'Verify' }));
      await waitFor(() => expect(removeCalls()).toHaveLength(2));
      // The retry is IN FLIGHT: no panel (the error is cleared) — and it is refused for the step-up AGAIN.
      await act(async () => {
        refuseRetry(new ApiError(403, 'auth.step_up_required', 'x'));
      });
      const again = await screen.findByTestId('takedown-kinship-step-up');
      expect(screen.queryByText('Code sent. Enter it below.')).toBeNull();
      expect(within(again).getByRole('button', { name: 'Send me a code' })).toBeInTheDocument();
    });

    it('R3-3 — verify ⇒ the retry answers 503 ⇒ a manual Confirm that then draws the 403 shows a FRESH prompt (⛔ a stale "Code sent")', async () => {
      serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      vi.mocked(api.removeMemorialTakedownKinshipEntry)
        .mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'x'))
        .mockRejectedValueOnce(new ApiError(503, 'http.503', 'x'))
        .mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'x'));
      vi.mocked(api.requestMemorialTakedownKinshipRemovalStepUp).mockResolvedValue({ sent: true, expiresInSeconds: 300 });
      vi.mocked(api.verifyStepUp).mockResolvedValue({ elevated: true, elevatedUntil: '2026-12-10T09:10:00.000Z' });
      const confirm = await openConfirmFor(1);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      const panel = await screen.findByTestId('takedown-kinship-step-up');
      fireEvent.click(within(panel).getByRole('button', { name: 'Send me a code' }));
      expect(await screen.findByText('Code sent. Enter it below.')).toBeInTheDocument();
      fireEvent.change(within(panel).getByLabelText('Code'), { target: { value: '123456' } });
      fireEvent.click(within(panel).getByRole('button', { name: 'Verify' }));
      // The retry the code was verified for is answered 503: an unknown outcome — the confirm stays, the panel goes.
      expect(await screen.findByTestId('takedown-kinship-error')).toHaveTextContent('We did not get an answer.');
      await waitFor(() => expect(screen.queryByTestId('takedown-kinship-step-up')).toBeNull());
      // A MANUAL Confirm: the window lapsed, the server asks for the step-up again.
      fireEvent.click(screen.getByTestId('takedown-kinship-confirm-remove'));
      const again = await screen.findByTestId('takedown-kinship-step-up');
      expect(screen.queryByText('Code sent. Enter it below.')).toBeNull();
      expect(within(again).getByRole('button', { name: 'Send me a code' })).toBeInTheDocument();
    });

    it('R3-2 — Cancel while a code verifies: the confirm closes, and the verify that then resolves runs ⛔ NO removal and shows ⛔ no done line', async () => {
      serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      needsTheCode();
      let finish: (v: { elevated: true; elevatedUntil: string }) => void = () => undefined;
      vi.mocked(api.verifyStepUp).mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
      const confirm = await openConfirmFor(1);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      const panel = await screen.findByTestId('takedown-kinship-step-up');
      fireEvent.change(within(panel).getByLabelText('Code'), { target: { value: '123456' } });
      fireEvent.click(within(panel).getByRole('button', { name: 'Verify' }));
      await waitFor(() => expect(api.verifyStepUp).toHaveBeenCalledTimes(1));
      await waitFor(() => expect(screen.getByTestId('takedown-kinship-confirm-remove')).toBeDisabled());
      fireEvent.click(screen.getByTestId('takedown-kinship-cancel'));
      expect(screen.queryByTestId('takedown-kinship-confirm')).toBeNull();
      await act(async () => {
        finish({ elevated: true, elevatedUntil: '2026-12-10T09:10:00.000Z' });
      });
      await act(async () => undefined);
      expect(removeCalls()).toHaveLength(1);
      expect(screen.queryByText('That name has been removed.')).toBeNull();
      // The rows are live again: nothing is left holding them.
      expect(screen.getByTestId('takedown-kinship-remove-0')).not.toBeDisabled();
    });

    it('R3-7 — "Send me a code" is disabled while a code verifies (a Send would reset the verify and drop the retry it was to run)', async () => {
      serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      needsTheCode();
      vi.mocked(api.verifyStepUp).mockImplementation(() => new Promise(() => undefined));
      const confirm = await openConfirmFor(1);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      const panel = await screen.findByTestId('takedown-kinship-step-up');
      expect(within(panel).getByRole('button', { name: 'Send me a code' })).not.toBeDisabled();
      fireEvent.change(within(panel).getByLabelText('Code'), { target: { value: '123456' } });
      fireEvent.click(within(panel).getByRole('button', { name: 'Verify' }));
      await waitFor(() => expect(api.verifyStepUp).toHaveBeenCalledTimes(1));
      await waitFor(() => expect(within(screen.getByTestId('takedown-kinship-step-up')).getByRole('button', { name: 'Send me a code' })).toBeDisabled());
    });

    // ─── R2-1 — a code verifying locks the confirm, and its callback runs the removal only while that confirm is STILL open ──────────
    it('R2-1 / R3-2 — Confirm and the rows are disabled while a code verifies; Cancel stays enabled (the way out of a verify that never settles)', async () => {
      serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      needsTheCode();
      vi.mocked(api.verifyStepUp).mockImplementation(() => new Promise(() => undefined));
      const confirm = await openConfirmFor(1);
      fireEvent.click(within(confirm).getByTestId('takedown-kinship-confirm-remove'));
      const panel = await screen.findByTestId('takedown-kinship-step-up');
      fireEvent.change(within(panel).getByLabelText('Code'), { target: { value: '123456' } });
      fireEvent.click(within(panel).getByRole('button', { name: 'Verify' }));
      await waitFor(() => expect(api.verifyStepUp).toHaveBeenCalledTimes(1));
      await waitFor(() => expect(screen.getByTestId('takedown-kinship-confirm-remove')).toBeDisabled());
      expect(screen.getByTestId('takedown-kinship-remove-0')).toBeDisabled();
      expect(screen.getByTestId('takedown-kinship-remove-1')).toBeDisabled();
      expect(screen.getByTestId('takedown-kinship-cancel')).not.toBeDisabled();
      // A click on the disabled Confirm starts no second removal.
      fireEvent.click(screen.getByTestId('takedown-kinship-confirm-remove'));
      expect(removeCalls()).toHaveLength(1);
    });

    it('R2-1 — the SHOWN VERSION changes while a code verifies: the verify that then resolves runs ⛔ NO removal and shows ⛔ no done line', async () => {
      const served = serve(withEntries([{ index: 0, ...A }, { index: 1, ...W }]));
      needsTheCode();
      let finish: (v: { elevated: true; elevatedUntil: string }) => void = () => undefined;
      vi.mocked(api.verifyStepUp).mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
      const { refetch } = renderPage();
      fireEvent.click(await screen.findByTestId('takedown-kinship-remove-1'));
      fireEvent.click(within(screen.getByTestId('takedown-kinship-confirm')).getByTestId('takedown-kinship-confirm-remove'));
      const panel = await screen.findByTestId('takedown-kinship-step-up');
      fireEvent.change(within(panel).getByLabelText('Code'), { target: { value: '123456' } });
      fireEvent.click(within(panel).getByRole('button', { name: 'Verify' }));
      await waitFor(() => expect(api.verifyStepUp).toHaveBeenCalledTimes(1));
      // The page now shows ANOTHER version (same positions, a different submission id) while the code is still being checked.
      served.set(withEntries([{ index: 0, ...A }, { index: 1, ...W }], '99999999-9999-4999-8999-999999999999'));
      await refetch();
      await waitFor(() => expect(screen.queryByTestId('takedown-kinship-confirm')).toBeNull());
      await act(async () => {
        finish({ elevated: true, elevatedUntil: '2026-12-10T09:10:00.000Z' });
      });
      await act(async () => undefined);
      expect(removeCalls()).toHaveLength(1);
      expect(screen.queryByText('That name has been removed.')).toBeNull();
    });
  });
});

// Story 11b.8 (DL8 FIX-HERE; deferred-work 11b-4a RR18 / RW1; checklist family 13) — focus never falls to the body when the
// section the operator acted in unmounts, and a "Try again" says what came of it. ⚠ jsdom moves focus to <body> when the
// focused element is removed (the browser's focus fix-up), so a red here is the defect, ⛔ a harness artefact.
describe('Story 11b.8 — RR18 / RW1 / RU11: focus is kept, a retry outcome is said, a vanished step-up prompt leaves its reason', () => {
  it('RR18 — recording a request: the form unmounts, focus lands on the page heading (⛔ the body)', async () => {
    const served = serve(drive({ requests: [] }));
    vi.mocked(api.recordMemorialTakedownRequest).mockImplementation(async () => {
      served.set(drive({ requests: [request()] }));
      return { requestId: REQ, poolId: POOL, dueAt: '2026-11-02T10:00:00.000Z' };
    });
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    const form = await screen.findByTestId('takedown-record');
    fireEvent.click(within(form).getByRole('checkbox'));
    const submit = within(form).getByRole('button', { name: 'Record the request' });
    submit.focus();
    expect(document.activeElement).toBe(submit); // non-vacuity: focus WAS inside the form
    fireEvent.click(submit);
    await screen.findByTestId('takedown-decide');
    expect(screen.queryByTestId('takedown-record')).toBeNull();
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  });

  it('RR18 — deciding a request: the decide section unmounts, focus lands on the page heading (⛔ the body)', async () => {
    const served = serve(drive());
    vi.mocked(api.decideMemorialTakedown).mockImplementation(async () => {
      served.set(drive({ requests: [request({ outcome: decidedAs('kept') })] }));
      return { requestId: REQ, outcome: 'kept', decidedAt: '2026-10-27T09:00:00.000Z' };
    });
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    const kept = await screen.findByRole('button', { name: 'The nominee chose to keep it' });
    kept.focus();
    expect(document.activeElement).toBe(kept);
    fireEvent.click(kept);
    await waitFor(() => expect(screen.queryByTestId('takedown-decide')).toBeNull());
    expect(statusText()).toBe('Recorded.');
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  });

  it('RW1 — "Try again" that now reads the number: the record form appears and focus moves to its heading (⛔ the body)', async () => {
    const served = serve(drive({ requests: [], nomineeToCallBack: { name: 'Asha Devi', mobile: null } }));
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    const retry = within(await screen.findByTestId('takedown-record-unavailable')).getByRole('button', { name: 'Try again' });
    retry.focus();
    served.set(drive({ requests: [] }));
    fireEvent.click(retry);
    const form = await screen.findByTestId('takedown-record');
    await waitFor(() => expect(document.activeElement).toBe(within(form).getByRole('heading', { level: 2 })));
  });

  it('RW1 — "Try again" that still cannot read it: the persistent status says so (the panel\'s own words), focus stays on the button', async () => {
    serve(drive({ requests: [], nomineeToCallBack: { name: 'Asha Devi', mobile: null } }));
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    const retry = within(await screen.findByTestId('takedown-record-unavailable')).getByRole('button', { name: 'Try again' });
    expect(statusText()).toBe(''); // non-vacuity: nothing said before the click
    retry.focus();
    fireEvent.click(retry);
    await waitFor(() => expect(statusText()).toBe('Not readable just now'));
    expect(screen.getByTestId('takedown-status')).toHaveClass('sr-only'); // said, ⛔ printed twice
    expect(document.activeElement).toBe(retry);
  });

  it('RU11 — a step-up prompt that vanishes because another operator decided first leaves the reason on screen (⛔ silence)', async () => {
    const server = serve(drive());
    vi.mocked(api.decideMemorialTakedown).mockImplementation(async () => {
      server.set(drive({ requests: [request({ outcome: decidedAs('kept') })] }));
      throw new ApiError(403, 'auth.step_up_required', 'x');
    });
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    fireEvent.click(await screen.findByTestId('takedown-take-down'));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm: take it down' }));
    await waitFor(() => expect(screen.queryByTestId('takedown-decide')).toBeNull());
    expect(screen.queryByTestId('takedown-step-up')).toBeNull(); // the prompt went with the section
    const why = screen.getByTestId('takedown-decide-error');
    expect(why).toHaveAttribute('role', 'alert');
    expect(why).toHaveTextContent('This request has already been decided.');
  });

  it('RU11 — while the request is still open, a step-up shows the prompt and ⛔ the refusal line (unchanged)', async () => {
    vi.mocked(api.getMemorialTakedownDrive).mockResolvedValue(drive());
    vi.mocked(api.decideMemorialTakedown).mockRejectedValue(new ApiError(403, 'auth.step_up_required', 'x'));
    renderWithClient(<MemorialTakedownDrivePage pariwarId={PARIWAR} poolId={POOL} />);
    fireEvent.click(await screen.findByTestId('takedown-take-down'));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm: take it down' }));
    expect(await screen.findByTestId('takedown-step-up')).toBeInTheDocument();
    expect(screen.queryByTestId('takedown-decide-error')).toBeNull();
  });
});
