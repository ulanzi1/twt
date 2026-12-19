// SahyogTotalsStrip component tests — Story 11b.7 (Task 7; AC3, AC8, AC9).
//
// What is pinned here, and why:
//   · every AC8 state in PRECEDENCE order — a 403 / 404 renders NOTHING; an error shows one line and
//     ⛔ no numbers (even with cached values); pending shows skeletons and ⛔ never a 0; a refetch
//     keeps the last values and says "Updating…" in the ALWAYS-mounted status region; data renders
//     Latin-numeral values;
//   · AC3 — an `unavailable` figure renders EXACTLY "Not available yet" with its note, and a real
//     zero renders `0` / `₹ 0`;
//   · every key the strip can render resolves through the REAL `resolveEn` to words (⛔ never the raw
//     key — a miss returns it), including `{time}` interpolation;
//   · AC9 — no state that shows text contains a forbidden shape (scanned, ⛔ no line exempted);
//   · a reconciliation action's success invalidates the totals key, so the strip refetches (the
//     refetch promise is HELD OPEN to observe the updating hint beside the previous values).

import { onlineManager, QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { PariwarSahyogTotalsResponse } from '@twt/contracts';
import { STAT_CARD_STRIP_KEYS } from '@twt/ui';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../src/api/client.js';
import { createQueryClient, useReconciliationActions } from '../src/api/hooks.js';
import { formatIst } from '../src/modules/correction-chase/ist.js';
import { SahyogTotalsStrip } from '../src/modules/sahyog-totals/SahyogTotalsStrip.js';
import { resolveEn } from '../src/modules/sahyog-totals/i18n-en.js';
import { SAHYOG_TOTALS_KEYS } from '../src/modules/sahyog-totals/keys.js';

const PARIWAR = '11111111-1111-1111-1111-111111111111';
const HEADING = 'Sahyog totals for this Pariwar';

const client = vi.hoisted(() => ({
  getSahyogTotals: vi.fn(),
  reconciliationConfirm: vi.fn(),
}));

vi.mock('../src/api/client.js', async (orig) => {
  const actual = await orig<typeof import('../src/api/client.js')>();
  return { ...actual, ...client };
});

beforeEach(() => {
  vi.resetAllMocks();
});

function totals(over: Partial<PariwarSahyogTotalsResponse> = {}): PariwarSahyogTotalsResponse {
  return {
    asOf: '2026-12-19T06:30:00.000Z',
    drives: 12,
    liveDrives: 2,
    contributions: { kind: 'counted', membersWithConfirmed: 389, confirmedAmountInr: 1_945_000 },
    ...over,
  };
}

function renderStrip(qc: QueryClient = createQueryClient()) {
  return {
    qc,
    ...render(
      <QueryClientProvider client={qc}>
        <SahyogTotalsStrip pariwarId={PARIWAR} />
      </QueryClientProvider>,
    ),
  };
}

const value = (id: string): HTMLElement => screen.getByTestId(`sahyog-totals-value-${id}`);

/** AC9 — the forbidden shapes, scanned case-insensitively over everything the strip shows. */
function expectNoForbiddenShape(text: string): void {
  const lower = text.toLowerCase();
  for (const token of ['%', 'target', 'goal', 'short', ' of ']) {
    expect(lower.includes(token), `rendered text contains ${JSON.stringify(token)}: ${text}`).toBe(
      false,
    );
  }
}

describe('<SahyogTotalsStrip> — structure', () => {
  it('is a region labelled by its h2, holding a <dl> of <dt> label / <dd> value pairs', async () => {
    client.getSahyogTotals.mockResolvedValue(totals());
    renderStrip();
    const region = await screen.findByRole('region', { name: HEADING });
    expect(within(region).getByRole('heading', { level: 2, name: HEADING })).toBeInTheDocument();
    await waitFor(() => expect(value('drives')).toHaveTextContent('12'));
    const dl = region.querySelector('dl');
    expect(dl).not.toBeNull();
    const terms = Array.from(dl!.querySelectorAll('dt')).map((d) => d.textContent);
    expect(terms).toEqual([
      'Sahyog drives',
      'Live now',
      'Members with a confirmed contribution',
      'Confirmed amount',
    ]);
    // Tailwind convention — ⛔ no inline style anywhere in the strip.
    expect(region.querySelector('[style]')).toBeNull();
    expect(dl!.className).toContain('md:divide-x');
    expect(dl!.className).not.toMatch(/(^|\s)divide-x/);
  });
});

describe('<SahyogTotalsStrip> — AC8 states, in precedence order', () => {
  it('(1) a 403 renders NOTHING', async () => {
    client.getSahyogTotals.mockRejectedValue(new ApiError(403, 'rbac.forbidden', 'Forbidden'));
    const { container } = renderStrip();
    await waitFor(() => expect(client.getSahyogTotals).toHaveBeenCalled());
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it('(1) a 404 renders NOTHING', async () => {
    client.getSahyogTotals.mockRejectedValue(new ApiError(404, 'scope.not_found', 'Not found'));
    const { container } = renderStrip();
    await waitFor(() => expect(client.getSahyogTotals).toHaveBeenCalled());
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it('(2) any other error shows the one line and NO numbers', async () => {
    client.getSahyogTotals.mockRejectedValue(new ApiError(500, 'internal', 'boom'));
    renderStrip();
    expect(await screen.findByTestId('sahyog-totals-error')).toHaveTextContent(
      'Totals could not be loaded.',
    );
    const region = screen.getByRole('region', { name: HEADING });
    expect(region.querySelector('dl')).toBeNull();
    expect(region.textContent).not.toMatch(/\d/);
    expect(screen.getByTestId('sahyog-totals-updating')).toBeEmptyDOMElement();
    expectNoForbiddenShape(region.textContent ?? '');
  });

  it('(2) an error AFTER a success shows the line and NO cached values', async () => {
    client.getSahyogTotals.mockResolvedValueOnce(totals());
    const { qc } = renderStrip();
    await waitFor(() => expect(value('drives')).toHaveTextContent('12'));
    client.getSahyogTotals.mockRejectedValueOnce(new ApiError(500, 'internal', 'boom'));
    await qc.invalidateQueries({ queryKey: ['sahyog-totals', PARIWAR] });
    expect(await screen.findByTestId('sahyog-totals-error')).toBeInTheDocument();
    const region = screen.getByRole('region', { name: HEADING });
    expect(region.querySelector('dl')).toBeNull();
    expect(region.textContent).not.toMatch(/\d/);
  });

  it('(3) pending shows skeleton values — never a 0 — and an empty status region', () => {
    client.getSahyogTotals.mockReturnValue(new Promise(() => {}));
    renderStrip();
    const region = screen.getByRole('region', { name: HEADING });
    expect(screen.getAllByTestId('sahyog-totals-skeleton')).toHaveLength(4);
    for (const id of ['drives', 'live-drives', 'members', 'amount']) {
      expect(value(id).textContent).toBe('');
    }
    expect(region.textContent).not.toMatch(/\d/);
    expect(screen.getByTestId('sahyog-totals-updating')).toBeEmptyDOMElement();
    expectNoForbiddenShape(region.textContent ?? '');
  });

  it('(5) data renders Latin-numeral values with Indian grouping, and the counted-at line in IST', async () => {
    client.getSahyogTotals.mockResolvedValue(totals());
    renderStrip();
    await waitFor(() => expect(value('drives')).toHaveTextContent('12'));
    expect(value('live-drives')).toHaveTextContent('2');
    expect(value('members')).toHaveTextContent('389');
    expect(value('amount').textContent).toBe('₹ 19,45,000');
    expect(screen.getByTestId('sahyog-totals-counted-at').textContent).toBe(
      `Counted at ${formatIst('2026-12-19T06:30:00.000Z')}`,
    );
    expect(screen.getByTestId('sahyog-totals-updating')).toBeEmptyDOMElement();
    expectNoForbiddenShape(screen.getByRole('region', { name: HEADING }).textContent ?? '');
  });

  it('(4) a refetch keeps the LAST values and says "Updating…" in the always-mounted status region', async () => {
    client.getSahyogTotals.mockResolvedValueOnce(totals());
    const { qc } = renderStrip();
    await waitFor(() => expect(value('members')).toHaveTextContent('389'));
    const status = screen.getByTestId('sahyog-totals-updating');
    expect(status).toHaveAttribute('role', 'status');
    expect(status).toHaveAttribute('aria-live', 'polite');

    let release!: (v: PariwarSahyogTotalsResponse) => void;
    client.getSahyogTotals.mockReturnValueOnce(
      new Promise<PariwarSahyogTotalsResponse>((r) => {
        release = r;
      }),
    );
    void qc.invalidateQueries({ queryKey: ['sahyog-totals', PARIWAR] });
    await waitFor(() => expect(status).toHaveTextContent('Updating…'));
    // The SAME element — ⛔ never a region inserted together with its text.
    expect(screen.getByTestId('sahyog-totals-updating')).toBe(status);
    expect(value('members')).toHaveTextContent('389');
    expectNoForbiddenShape(screen.getByRole('region', { name: HEADING }).textContent ?? '');

    release(totals({ contributions: { kind: 'counted', membersWithConfirmed: 390, confirmedAmountInr: 1_950_000 } }));
    await waitFor(() => expect(value('members')).toHaveTextContent('390'));
    expect(status).toBeEmptyDOMElement();
  });
});

describe('<SahyogTotalsStrip> — offline reads resume when connected', () => {
  afterEach(() => {
    cleanup();
    onlineManager.setOnline(true);
  });

  it('announces an initially paused read and loads the totals when connectivity returns', async () => {
    onlineManager.setOnline(false);
    client.getSahyogTotals.mockResolvedValueOnce(totals());
    const { qc } = renderStrip();
    const status = screen.getByTestId('sahyog-totals-updating');

    expect(qc.getQueryState(['sahyog-totals', PARIWAR])?.fetchStatus).toBe('paused');
    expect(client.getSahyogTotals).not.toHaveBeenCalled();
    expect(status).toHaveTextContent(
      'Waiting for a connection. Totals will load when connected.',
    );
    expect(status).toHaveAttribute('role', 'status');
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(screen.getAllByTestId('sahyog-totals-skeleton')).toHaveLength(4);
    expectNoForbiddenShape(screen.getByRole('region', { name: HEADING }).textContent ?? '');

    act(() => onlineManager.setOnline(true));
    await waitFor(() => expect(value('drives')).toHaveTextContent('12'));
    expect(client.getSahyogTotals).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('sahyog-totals-updating')).toBe(status);
    expect(status).toBeEmptyDOMElement();
  });

  it('marks retained totals as earlier values while a refetch is paused, then announces the resumed refresh', async () => {
    client.getSahyogTotals.mockResolvedValueOnce(totals());
    const { qc } = renderStrip();
    await waitFor(() => expect(value('members')).toHaveTextContent('389'));
    const status = screen.getByTestId('sahyog-totals-updating');

    let release!: (v: PariwarSahyogTotalsResponse) => void;
    client.getSahyogTotals.mockReturnValueOnce(
      new Promise<PariwarSahyogTotalsResponse>((resolve) => { release = resolve; }),
    );
    act(() => {
      onlineManager.setOnline(false);
      void qc.invalidateQueries({ queryKey: ['sahyog-totals', PARIWAR] });
    });
    await waitFor(() => expect(status).toHaveTextContent(
      'Connection lost. Showing earlier totals until the connection returns.',
    ));
    expect(qc.getQueryState(['sahyog-totals', PARIWAR])?.fetchStatus).toBe('paused');
    expect(client.getSahyogTotals).toHaveBeenCalledTimes(1);
    expect(value('members')).toHaveTextContent('389');
    expect(value('amount')).toHaveTextContent('₹ 19,45,000');
    expectNoForbiddenShape(screen.getByRole('region', { name: HEADING }).textContent ?? '');

    act(() => onlineManager.setOnline(true));
    await waitFor(() => expect(status).toHaveTextContent('Updating…'));
    expect(screen.getByTestId('sahyog-totals-updating')).toBe(status);
    expect(value('members')).toHaveTextContent('389');
    release(totals({ contributions: { kind: 'counted', membersWithConfirmed: 390, confirmedAmountInr: 1_950_000 } }));
    await waitFor(() => expect(value('members')).toHaveTextContent('390'));
    expect(client.getSahyogTotals).toHaveBeenCalledTimes(2);
    expect(status).toBeEmptyDOMElement();
  });
});

describe('<SahyogTotalsStrip> — whole-rupee aggregate range', () => {
  it.each([
    [89_999_999_999_999, '₹ 8,99,99,99,99,99,999'],
    [90_000_000_000_000, '₹ 9,00,00,00,00,00,000'],
    [90_000_000_000_001, '₹ 9,00,00,00,00,00,001'],
    [Number.MAX_SAFE_INTEGER, '₹ 9,00,71,99,25,47,40,991'],
  ])('renders the accepted total %s exactly', async (amount, expected) => {
    client.getSahyogTotals.mockResolvedValueOnce(totals({
      contributions: { kind: 'counted', membersWithConfirmed: 389, confirmedAmountInr: amount },
    }));
    renderStrip();
    await waitFor(() => expect(value('amount').textContent).toBe(expected));
    expectNoForbiddenShape(screen.getByRole('region', { name: HEADING }).textContent ?? '');
  });
});

describe('<SahyogTotalsStrip> — AC3, unknown is never zero', () => {
  it('`unavailable` renders EXACTLY "Not available yet" in both contribution cards, with the note', async () => {
    client.getSahyogTotals.mockResolvedValue(totals({ contributions: { kind: 'unavailable' } }));
    renderStrip();
    await waitFor(() => expect(value('drives')).toHaveTextContent('12'));
    expect(value('live-drives')).toHaveTextContent('2');
    for (const id of ['members', 'amount']) {
      expect(value(id).textContent).toBe('Not available yet');
      expect(screen.getByTestId(`sahyog-totals-note-${id}`).textContent).toBe(
        'Contribution history has not been loaded for this Pariwar yet.',
      );
    }
    expect(screen.queryByTestId('sahyog-totals-note-drives')).toBeNull();
    expectNoForbiddenShape(screen.getByRole('region', { name: HEADING }).textContent ?? '');
  });

  it('a covered real zero renders `0` and `₹ 0` (and no note)', async () => {
    client.getSahyogTotals.mockResolvedValue(
      totals({
        drives: 0,
        liveDrives: 0,
        contributions: { kind: 'counted', membersWithConfirmed: 0, confirmedAmountInr: 0 },
      }),
    );
    renderStrip();
    await waitFor(() => expect(value('amount').textContent).toBe('₹ 0'));
    expect(value('members').textContent).toBe('0');
    expect(screen.queryByTestId('sahyog-totals-note-members')).toBeNull();
    expectNoForbiddenShape(screen.getByRole('region', { name: HEADING }).textContent ?? '');
  });
});

describe('<SahyogTotalsStrip> — every key resolves to words (a REAL resolveEn call)', () => {
  const keys = [...Object.values(SAHYOG_TOTALS_KEYS), ...Object.values(STAT_CARD_STRIP_KEYS)];

  it('the set is the 8 surface keys + the 4 generic keys', () => {
    expect(keys).toHaveLength(12);
  });

  for (const key of keys) {
    it(`'${key}' resolves to non-empty text that is not the key`, () => {
      const text = resolveEn(key, { time: 'T' });
      expect(text.trim().length).toBeGreaterThan(0);
      expect(text).not.toBe(key);
      expectNoForbiddenShape(text);
    });
  }

  it('the timestamp interpolates {time}', () => {
    expect(resolveEn(STAT_CARD_STRIP_KEYS.timestamp, { time: '19 Dec 2026' })).toBe(
      'Counted at 19 Dec 2026',
    );
  });

  it('a miss returns the raw key (so the legs above have teeth)', () => {
    expect(resolveEn('sahyogTotals.no_such_key')).toBe('sahyogTotals.no_such_key');
  });
});

describe('<SahyogTotalsStrip> — a reconciliation action refetches the totals', () => {
  function ConfirmHarness() {
    const actions = useReconciliationActions(PARIWAR);
    return (
      <button
        type="button"
        onClick={() =>
          actions.confirm.mutate({ caseKey: 'case-1', body: {} as never })
        }
      >
        confirm
      </button>
    );
  }

  it('confirm onSuccess invalidates the totals key — the strip shows "Updating…" beside the previous values, then the new ones', async () => {
    const user = userEvent.setup();
    client.getSahyogTotals.mockResolvedValueOnce(totals());
    client.reconciliationConfirm.mockResolvedValue({});
    const qc = createQueryClient();
    render(
      <QueryClientProvider client={qc}>
        <SahyogTotalsStrip pariwarId={PARIWAR} />
        <ConfirmHarness />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(value('members')).toHaveTextContent('389'));
    expect(client.getSahyogTotals).toHaveBeenCalledTimes(1);

    let release!: (v: PariwarSahyogTotalsResponse) => void;
    client.getSahyogTotals.mockReturnValueOnce(
      new Promise<PariwarSahyogTotalsResponse>((r) => {
        release = r;
      }),
    );
    await user.click(screen.getByRole('button', { name: 'confirm' }));

    await waitFor(() => expect(client.getSahyogTotals).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(screen.getByTestId('sahyog-totals-updating')).toHaveTextContent('Updating…'),
    );
    expect(value('members')).toHaveTextContent('389');

    release(totals({ contributions: { kind: 'counted', membersWithConfirmed: 390, confirmedAmountInr: 1_950_000 } }));
    await waitFor(() => expect(value('members')).toHaveTextContent('390'));
    expect(value('amount').textContent).toBe('₹ 19,50,000');
  });
});
