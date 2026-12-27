// MaskingSchedulePage component/interaction tests (Story 11b.3a, Task 5; AC5, AC6).
//
// The console half of `2026-08-28-160` cl.10(b)-(d)'s knob. What is pinned here, and why each case
// exists:
//   · the AC6 propagation disclosure is STANDING — present in EVERY state, ⛔ not only after a
//     successful change. A conditional disclosure satisfies the letter of "the page discloses it"
//     while failing its whole purpose, which is that the operator reads it BEFORE acting.
//     ⛔ [Review, 11b.11] Story 11b.11 withdrew the bank coordinates this knob used to gate from the
//     public page structurally, in every state of this setting — the disclosure now says so rather
//     than naming a stale-cache consequence that can no longer occur.
//   · ALL THREE ruled settings are reachable, and `0` is ⛔ not "unset": cl.10(b) forbids treating
//     immediate masking as the code's assumption, and a falsy check on a day count is exactly how
//     that would happen by accident.
//   · `configured: false` renders as its OWN explicit statement — under `D8-default` FAIL-OPEN
//     (`2026-09-02-179` cl.1) it means the default is unmasked, and an operator must not read
//     silence as safety, even now that this control has no public field left to affect.
//   · `permanent` says it covers the ACTIVE campaign — the terminal rung (`2026-09-02-183` cl.4).
//   · a 403 surfaces as a readable page error naming the RULING, and ⛔ does NOT hide the form
//     (there is no client-side capability check, and there must not be one).

import { focusManager, onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { NomineeBankMaskingScheduleResponse } from '@twt/contracts';
import { ApiError } from '../src/api/client.js';
import { MaskingSchedulePage } from '../src/modules/nominee-bank-masking/MaskingSchedulePage.js';
import { renderWithClient } from './_helpers.js';

const PARIWAR = '11111111-1111-1111-1111-111111111111';

function schedule(
  over: Partial<NomineeBankMaskingScheduleResponse> = {},
): NomineeBankMaskingScheduleResponse {
  return {
    setting: null,
    configured: false,
    effectiveFrom: null,
    changedByDisplay: null,
    rationale: null,
    version: null,
    ...over,
  };
}

const client = vi.hoisted(() => ({
  getNomineeBankMaskingSchedule: vi.fn(),
  setNomineeBankMaskingSchedule: vi.fn(),
}));

vi.mock('../src/api/client.js', async (orig) => {
  const actual = await orig<typeof import('../src/api/client.js')>();
  return { ...actual, ...client };
});

// ⛔ The mocks are module-scoped, so a `not.toHaveBeenCalled()` assertion would otherwise see calls
// made by an EARLIER test and fail for the wrong reason (or, worse, pass for the wrong reason).
beforeEach(() => {
  vi.clearAllMocks();
});

function renderPage(current: NomineeBankMaskingScheduleResponse): void {
  client.getNomineeBankMaskingSchedule.mockResolvedValue(current);
  renderWithClient(<MaskingSchedulePage pariwarId={PARIWAR} />);
}

describe('MaskingSchedulePage — the AC6 non-immediacy disclosure is STANDING', () => {
  it('⭐ renders the propagation notice before any action is taken, and it names the floor', async () => {
    renderPage(schedule({ setting: { mode: 'permanent' }, configured: true, version: 1 }));
    const notice = await screen.findByTestId('nominee-bank-masking-propagation-notice');
    expect(notice.textContent).toMatch(/s-maxage=300/);
    expect(notice.textContent).toMatch(/five-minute|five minutes/i);
    // ⛔ [Review, 11b.11] Previously asserted the notice names "account number" — Story 11b.11
    // withdrew that field from the public page structurally, in every state of this setting, so
    // the notice no longer claims a consequence that cannot occur. It now says so plainly instead.
    expect(notice.textContent).toMatch(/Story 11b\.11/i);
    expect(notice.textContent).toMatch(/no public field/i);
  });

  // ⛔ The regression that matters: a disclosure rendered only inside the success branch would pass a
  // naive "the page discloses it" check while the operator never sees it before acting.
  it('⛔ renders it while the schedule is still LOADING — not gated on any data or outcome', () => {
    client.getNomineeBankMaskingSchedule.mockReturnValue(new Promise(() => {}));
    renderWithClient(<MaskingSchedulePage pariwarId={PARIWAR} />);
    expect(screen.getByTestId('nominee-bank-masking-propagation-notice')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toMatch(/loading/i);
  });

  it('⛔ renders it even when the schedule read FAILED', async () => {
    client.getNomineeBankMaskingSchedule.mockRejectedValue(
      new ApiError(500, 'internal.error', 'boom'),
    );
    renderWithClient(<MaskingSchedulePage pariwarId={PARIWAR} />);
    await screen.findByTestId('nominee-bank-masking-status-error');
    expect(screen.getByTestId('nominee-bank-masking-propagation-notice')).toBeTruthy();
  });
});

describe('MaskingSchedulePage — the state an operator is shown', () => {
  it('⭐⭐ `configured: false` states the FAIL-OPEN default honestly — ⛔ silence is not safety', async () => {
    // `D8-default` FAIL-OPEN (`2026-09-02-179` cl.1). ⚠⛔ Its cost is part of the ruling: authority is
    // CENTRAL, so a Pariwar cannot set its own window ⇒ this governs EVERY Pariwar until the Trust
    // acts. An operator must be able to read that off the page.
    // ⛔ [Review, 11b.11] Previously asserted "stay visible" — Story 11b.11 withdrew the fields this
    // setting used to gate, structurally, in every state, so the copy no longer claims a visible
    // consequence that cannot occur; it now says the setting has no visible effect today, honestly.
    renderPage(schedule());
    const el = await screen.findByTestId('nominee-bank-masking-unconfigured');
    expect(el.textContent).toMatch(/no visible effect today/i);
    // ⛔ And it says nobody CHOSE it — an unconfigured Pariwar and a deliberate choice are different
    // facts, and conflating them is how a default gets mistaken for a decision.
    expect(el.textContent).toMatch(/Nobody has chosen this/i);
  });

  it('⭐ `after_days: 0` gets its OWN sentence — ⛔ never "stay visible for 0 days"', async () => {
    renderPage(
      schedule({ setting: { mode: 'after_days', maskAfterDays: 0 }, configured: true, version: 3 }),
    );
    const el = await screen.findByTestId('nominee-bank-masking-setting');
    expect(el.textContent).toMatch(/as soon as a drive closes/i);
    expect(el.textContent).not.toMatch(/0 days/);
  });

  it('⭐ `after_days: N` interpolates the day count', async () => {
    renderPage(
      schedule({ setting: { mode: 'after_days', maskAfterDays: 30 }, configured: true, version: 4 }),
    );
    const el = await screen.findByTestId('nominee-bank-masking-setting');
    expect(el.textContent).toMatch(/30 days/);
    // ⛔ The token must be SUBSTITUTED, ⛔ not left as a brace — the 11a.2 `{{max}}` defect class.
    expect(el.textContent).not.toMatch(/[{}]/);
  });

  it('⭐⭐ `permanent` says it covers the ACTIVE campaign — the terminal rung', async () => {
    // ⚠⛔ AN AUTHORING READING (`2026-09-02-183` cl.4), ⛔ not a Panel ruling — which is exactly why
    // the copy must be explicit: an operator choosing it has to know it also hides the details while
    // a drive is still collecting. ⛔ Do not soften this to "after a drive closes".
    renderPage(schedule({ setting: { mode: 'permanent' }, configured: true, version: 5 }));
    const el = await screen.findByTestId('nominee-bank-masking-setting');
    expect(el.textContent).toMatch(/at all times/i);
    expect(el.textContent).toMatch(/still collecting/i);
  });

  it('⭐⭐ THE FORM OPENS ON THE SETTING IN FORCE — `permanent` is pre-selected, ⛔ not `after_days`', async () => {
    // ⛔⛔ THE DEFECT THIS PINS (second-pass review, 2026-09-03). The form seeded itself from
    // CONSTANTS (`after_days` / `0`) regardless of what the Pariwar had chosen. On a `permanent`
    // Pariwar that is not cosmetic: a pre-selected `after_days: 0` LOOKS like the current state, and
    // the two settings differ on a LIVE drive — `permanent` masks, `after_days: 0` does ⛔ not. An
    // operator typing a rationale to re-affirm the current setting would have published the complete
    // holder name, account number, IFSC and VPA on every live drive in that Pariwar, un-pullable for
    // `s-maxage=300`. ⚠ Every other guard on the path (rationale, audit anchor, super_admin key) is
    // SATISFIED by that mistake — only the form showing the truth catches it.
    renderPage(schedule({ setting: { mode: 'permanent' }, configured: true, version: 6 }));
    const permanent = await screen.findByTestId('nominee-bank-masking-mode-permanent');
    const afterDays = screen.getByTestId('nominee-bank-masking-mode-after-days');
    expect((permanent as HTMLInputElement).checked).toBe(true);
    expect((afterDays as HTMLInputElement).checked).toBe(false);
  });

  it('⭐ …and an `after_days: N` Pariwar opens on N, ⛔ not on 0', async () => {
    // The same defect on the other arm: seeding `0` while the Pariwar is on 30 shows the STRICTEST
    // day setting as if it were current. ⛔ `0` is only ever a value an admin chose (cl.10(b)).
    renderPage(
      schedule({ setting: { mode: 'after_days', maskAfterDays: 30 }, configured: true, version: 7 }),
    );
    const afterDays = await screen.findByTestId('nominee-bank-masking-mode-after-days');
    expect((afterDays as HTMLInputElement).checked).toBe(true);
    expect(screen.getByTestId('nominee-bank-masking-days')).toHaveValue('30');
  });

  it('⭐ an UNCONFIGURED Pariwar still opens on `after_days` / `0` — there is no truth to show', async () => {
    // ⚠ The fail-open default has no setting in force, so the form keeps its historical starting
    // point. ⛔ It does ⛔ not imply the Pariwar is masked — the status panel above says otherwise.
    renderPage(schedule());
    const afterDays = await screen.findByTestId('nominee-bank-masking-mode-after-days');
    expect((afterDays as HTMLInputElement).checked).toBe(true);
    expect(screen.getByTestId('nominee-bank-masking-days')).toHaveValue('0');
  });

  it('shows WHO changed it, WHEN it came into force, WHY, and the version', async () => {
    renderPage(
      schedule({
        setting: { mode: 'after_days', maskAfterDays: 30 },
        configured: true,
        changedByDisplay: 'Asha Verma',
        rationale: 'Board resolution of 12 September',
        effectiveFrom: '2026-09-01T10:00:00.000Z',
        version: 2,
      }),
    );
    expect((await screen.findByTestId('nominee-bank-masking-changed-by')).textContent).toBe('Asha Verma');
    expect(screen.getByTestId('nominee-bank-masking-rationale-shown').textContent).toMatch(/Board resolution/);
    expect(screen.getByTestId('nominee-bank-masking-version').textContent).toBe('2');
  });
});

describe('MaskingSchedulePage — the change form', () => {
  it('⭐⭐ ALL THREE ruled settings are reachable, and `0` submits as a REAL value', async () => {
    // ⛔⛔ THE REGRESSION THIS GUARDS: a falsy check on the day count would turn the STRICTEST day
    // setting into "no setting", which under FAIL-OPEN publishes a full account number. cl.10(b)
    // forbids the code assuming immediate masking; `0` must travel as the number 0.
    const user = userEvent.setup();
    client.setNomineeBankMaskingSchedule.mockResolvedValue(
      schedule({ setting: { mode: 'after_days', maskAfterDays: 0 }, configured: true, version: 1 }),
    );
    renderPage(schedule());
    await screen.findByTestId('nominee-bank-masking-submit');

    await user.type(screen.getByTestId('nominee-bank-masking-rationale'), 'Board resolution');
    await user.click(screen.getByTestId('nominee-bank-masking-submit'));

    await waitFor(() => expect(client.setNomineeBankMaskingSchedule).toHaveBeenCalledTimes(1));
    expect(client.setNomineeBankMaskingSchedule.mock.calls[0]![1]).toEqual({
      setting: { mode: 'after_days', maskAfterDays: 0 },
      rationale: 'Board resolution',
      expectedVersion: null,
    });
  });

  it('⭐ submits `permanent` when that mode is chosen — ⛔ and no day count rides along', async () => {
    const user = userEvent.setup();
    client.setNomineeBankMaskingSchedule.mockResolvedValue(
      schedule({ setting: { mode: 'permanent' }, configured: true, version: 1 }),
    );
    renderPage(schedule());
    await screen.findByTestId('nominee-bank-masking-submit');

    await user.click(screen.getByTestId('nominee-bank-masking-mode-permanent'));
    await user.type(screen.getByTestId('nominee-bank-masking-rationale'), 'Board resolution');
    await user.click(screen.getByTestId('nominee-bank-masking-submit'));

    await waitFor(() => expect(client.setNomineeBankMaskingSchedule).toHaveBeenCalledTimes(1));
    // ⛔ The union's `permanent` arm carries NO `maskAfterDays` — a stray one would fail `.strict()`
    // at the API, but sending it at all means the form is not modelling the ruled shape.
    expect(client.setNomineeBankMaskingSchedule.mock.calls[0]![1]).toEqual({
      setting: { mode: 'permanent' },
      rationale: 'Board resolution',
      expectedVersion: null,
    });
  });

  it('⭐ submits an N-day window', async () => {
    const user = userEvent.setup();
    client.setNomineeBankMaskingSchedule.mockResolvedValue(
      schedule({ setting: { mode: 'after_days', maskAfterDays: 30 }, configured: true, version: 1 }),
    );
    renderPage(schedule());
    await screen.findByTestId('nominee-bank-masking-submit');

    await user.clear(screen.getByTestId('nominee-bank-masking-days'));
    await user.type(screen.getByTestId('nominee-bank-masking-days'), '30');
    await user.type(screen.getByTestId('nominee-bank-masking-rationale'), 'Board resolution');
    await user.click(screen.getByTestId('nominee-bank-masking-submit'));

    await waitFor(() => expect(client.setNomineeBankMaskingSchedule).toHaveBeenCalledTimes(1));
    expect(client.setNomineeBankMaskingSchedule.mock.calls[0]![1]).toEqual({
      setting: { mode: 'after_days', maskAfterDays: 30 },
      rationale: 'Board resolution',
      expectedVersion: null,
    });
  });

  it('⛔ a BLANK day field does NOT submit as 0 — it is refused', async () => {
    // ⚠ `Number('')` is 0, so a coercing read would silently submit the strictest setting under the
    // guise of a default. ⛔ The one thing this control must never do by accident.
    const user = userEvent.setup();
    renderPage(schedule());
    await screen.findByTestId('nominee-bank-masking-submit');

    await user.clear(screen.getByTestId('nominee-bank-masking-days'));
    await user.type(screen.getByTestId('nominee-bank-masking-rationale'), 'Board resolution');
    expect(screen.getByTestId('nominee-bank-masking-submit')).toHaveProperty('disabled', true);
    await user.click(screen.getByTestId('nominee-bank-masking-submit'));
    expect(client.setNomineeBankMaskingSchedule).not.toHaveBeenCalled();
  });

  it('⛔ a day count above the data-sanity ceiling is refused', async () => {
    const user = userEvent.setup();
    renderPage(schedule());
    await screen.findByTestId('nominee-bank-masking-submit');

    await user.clear(screen.getByTestId('nominee-bank-masking-days'));
    await user.type(screen.getByTestId('nominee-bank-masking-days'), '999999999');
    await user.type(screen.getByTestId('nominee-bank-masking-rationale'), 'Board resolution');
    expect(screen.getByTestId('nominee-bank-masking-submit')).toHaveProperty('disabled', true);
    expect(client.setNomineeBankMaskingSchedule).not.toHaveBeenCalled();
  });

  it('⛔ a 403 shows the RULING, and ⛔ does NOT hide the form', async () => {
    // ⚠ There is no client-side capability check and there must not be one — the grant is
    // pariwar-dimension and never appears in the session's global set. ⭐ And the copy names the
    // ruling rather than the permission: "you lack a permission" invites a catalog edit, and
    // "the Panel ruled this is held centrally" does not.
    const user = userEvent.setup();
    client.setNomineeBankMaskingSchedule.mockRejectedValue(
      new ApiError(403, 'forbidden', 'nope'),
    );
    renderPage(schedule());
    await screen.findByTestId('nominee-bank-masking-submit');

    await user.type(screen.getByTestId('nominee-bank-masking-rationale'), 'Board resolution');
    await user.click(screen.getByTestId('nominee-bank-masking-submit'));

    const err = await screen.findByTestId('nominee-bank-masking-submit-error');
    expect(err.textContent).toMatch(/super administrator/i);
    expect(err.textContent).toMatch(/centrally/i);
    expect(screen.getByTestId('nominee-bank-masking-submit')).toBeTruthy();
  });

  it('⭐ the success line names the CATCH-UP GAP rather than papering over it', async () => {
    const user = userEvent.setup();
    // ⚠ The reload after a save returns what was saved, as the server does. "Saved" is shown only while that version IS the setting.
    const savedRow = schedule({ setting: { mode: 'permanent' }, configured: true, version: 1 });
    client.setNomineeBankMaskingSchedule.mockImplementation(async () => {
      client.getNomineeBankMaskingSchedule.mockResolvedValue(savedRow);
      return savedRow;
    });
    renderPage(schedule());
    await screen.findByTestId('nominee-bank-masking-submit');

    await user.click(screen.getByTestId('nominee-bank-masking-mode-permanent'));
    await user.type(screen.getByTestId('nominee-bank-masking-rationale'), 'Board resolution');
    await user.click(screen.getByTestId('nominee-bank-masking-submit'));

    const saved = await screen.findByTestId('nominee-bank-masking-saved');
    expect(saved.textContent).toMatch(/catch up/i);
    // ⛔ The rationale field is CLEARED, so a prior submit's text cannot be silently resubmitted as
    // the justification for a DIFFERENT setting on the very next click.
    expect(screen.getByTestId('nominee-bank-masking-rationale')).toHaveProperty('value', '');
  });
});

// Story 11b.8 (Task 6 web audit, AC7 (a); a non-trustee-only screen ⇒ holds Row 74 open) — after a successful Save the submit
// button is DISABLED (pending, then the cleared rationale), and real Chrome drops focus from a disabled control to <body>: a
// keyboard or screen-reader operator restarted from the top of the page. Focus now moves to the change section's heading.
// ⚠ jsdom KEEPS focus on a disabled button, so this pins where focus GOES, ⛔ the fall to <body> (seen in Chrome by the audit).
describe('Story 11b.8 — focus after a successful Save', () => {
  it('lands on the change section heading (⛔ the disabled button, ⛔ <body>)', async () => {
    const user = userEvent.setup();
    const savedRow = schedule({ setting: { mode: 'after_days', maskAfterDays: 5 }, configured: true, version: 2 });
    client.setNomineeBankMaskingSchedule.mockImplementation(async () => {
      client.getNomineeBankMaskingSchedule.mockResolvedValue(savedRow); // the reload returns what was saved
      return savedRow;
    });
    renderPage(schedule());
    await screen.findByTestId('nominee-bank-masking-submit');
    await user.type(screen.getByTestId('nominee-bank-masking-rationale'), 'Board resolution');
    await user.click(screen.getByTestId('nominee-bank-masking-submit'));
    await screen.findByTestId('nominee-bank-masking-saved');
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2, name: 'Change the setting' })));
  });
});

// ── Story 11b.24 — a stale save is refused, and the page never makes one by accident (AC 9, 10; screen rules S1-S7) ──
describe('Story 11b.24 — the version the person saw', () => {
  const CONFLICT = 'nominee_bank_masking.version_conflict';
  const WORDS = {
    conflict:
      'This setting has changed since you started, so your change was not saved. Reload the page to see the current setting, then make your change again if you still want it.',
    changed:
      'This setting changed while you were editing. Your text is still here, but it cannot be saved over the newer setting. Reload the page to start from the current one.',
    hint: 'If this number changes before you save, your change is refused instead of replacing the newer setting.',
    saving: 'This change is already being saved. Wait a few seconds and try again. If this message stays, reload the page.',
    noConnection:
      'We could not reach the server, so we do not know whether your change was saved. Try again without changing anything: it will not be saved twice.',
    // `2026-12-27-679`, approved by BigDev in the code review.
    loadFailed: 'We could not load the current setting. Reload the page to try again.',
  };
  const days = (n: number, version: number) =>
    schedule({ setting: { mode: 'after_days', maskAfterDays: n }, configured: true, version });
  const permanent = (version: number) => schedule({ setting: { mode: 'permanent' }, configured: true, version });

  const byId = (id: string) => screen.getByTestId(`nominee-bank-masking-${id}`);
  const maybe = (id: string) => screen.queryByTestId(`nominee-bank-masking-${id}`);
  const saves = () => client.setNomineeBankMaskingSchedule.mock.calls as [string, Record<string, unknown>, string][];
  const checked = (id: string) => (byId(id) as HTMLInputElement).checked;

  /** The person comes back to the tab: every query on the page is read again. */
  async function reload(next: NomineeBankMaskingScheduleResponse | Error): Promise<void> {
    if (next instanceof Error) client.getNomineeBankMaskingSchedule.mockRejectedValue(next);
    else client.getNomineeBankMaskingSchedule.mockResolvedValue(next);
    const before = client.getNomineeBankMaskingSchedule.mock.calls.length;
    await act(async () => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    await waitFor(() => expect(client.getNomineeBankMaskingSchedule.mock.calls.length).toBeGreaterThan(before));
    if (!(next instanceof Error)) await waitFor(() => expect(byId('version').textContent).toBe(String(next.version)));
  }
  async function open(current: NomineeBankMaskingScheduleResponse) {
    const user = userEvent.setup();
    renderPage(current);
    await screen.findByTestId('nominee-bank-masking-submit');
    return user;
  }

  afterEach(() => {
    focusManager.setFocused(undefined);
    onlineManager.setOnline(true);
  });

  it('says under the version what it is for', async () => {
    await open(days(30, 3));
    expect(byId('version-hint').textContent).toBe(WORDS.hint);
  });

  it('⭐⭐ a newer setting during an edit: the text stays, the page says so, and the OLDER version is sent', async () => {
    const user = await open(days(30, 3));
    await user.type(byId('rationale'), 'Board resolution');
    expect(maybe('changed-while-editing')).toBeNull();
    await reload(permanent(4));

    expect(byId('changed-while-editing').textContent).toBe(WORDS.changed);
    expect(byId('rationale')).toHaveValue('Board resolution');
    expect(byId('days')).toHaveValue('30');
    expect(checked('mode-after-days')).toBe(true);

    client.setNomineeBankMaskingSchedule.mockRejectedValue(new ApiError(409, CONFLICT, 'server words'));
    await user.click(byId('submit'));
    expect((await screen.findByTestId('nominee-bank-masking-submit-error')).textContent).toBe(WORDS.conflict);
    expect(saves()[0]![1]).toMatchObject({ expectedVersion: 3, setting: { mode: 'after_days', maskAfterDays: 30 } });
    // One message at a time, and the person's text is still there.
    expect(maybe('changed-while-editing')).toBeNull();
    expect(byId('rationale')).toHaveValue('Board resolution');
  });

  it('⭐ choosing the other radio button, with nothing typed, is an edit too', async () => {
    const user = await open(days(30, 3));
    await user.click(byId('mode-permanent'));
    await reload(days(7, 4));
    expect(byId('changed-while-editing')).toBeTruthy();
    expect(checked('mode-permanent')).toBe(true);
    await user.type(byId('rationale'), 'r');
    await user.click(byId('submit'));
    await waitFor(() => expect(saves()).toHaveLength(1));
    expect(saves()[0]![1]).toMatchObject({ expectedVersion: 3, setting: { mode: 'permanent' } });
  });

  it('a form nobody is editing follows the newest setting, value and version', async () => {
    const user = await open(days(30, 3));
    await reload(days(7, 4));
    expect(byId('days')).toHaveValue('7');
    expect(maybe('changed-while-editing')).toBeNull();
    await user.type(byId('rationale'), 'r');
    await user.click(byId('submit'));
    await waitFor(() => expect(saves()).toHaveLength(1));
    expect(saves()[0]![1]).toMatchObject({ expectedVersion: 4, setting: { mode: 'after_days', maskAfterDays: 7 } });
  });

  it.each(['text', 'radio'] as const)('⭐⭐ an UNDONE edit (%s): the newest setting is shown AND its version is sent', async (kind) => {
    const user = await open(days(30, 3));
    if (kind === 'text') await user.type(byId('days'), '5');
    else await user.click(byId('mode-permanent'));
    await reload(days(7, 4));
    expect(byId('changed-while-editing')).toBeTruthy();

    if (kind === 'text') await user.type(byId('days'), '{Backspace}');
    else await user.click(byId('mode-after-days'));
    // ⛔ The new version beside the old "30" would let the next save replace the newer setting without a refusal.
    await waitFor(() => expect(byId('days')).toHaveValue('7'));
    expect(maybe('changed-while-editing')).toBeNull();

    await user.type(byId('rationale'), 'r');
    await user.click(byId('submit'));
    await waitFor(() => expect(saves()).toHaveLength(1));
    expect(saves()[0]![1]).toMatchObject({ expectedVersion: 4, setting: { mode: 'after_days', maskAfterDays: 7 } });
  });

  it('⭐⭐ two saves in a row send N and then N+1, also when the reload after the first one fails', async () => {
    const user = await open(days(30, 3));
    client.setNomineeBankMaskingSchedule.mockResolvedValueOnce(permanent(4)).mockResolvedValueOnce(permanent(5));
    client.getNomineeBankMaskingSchedule.mockRejectedValue(new TypeError('Failed to fetch'));

    await user.click(byId('mode-permanent'));
    await user.type(byId('rationale'), 'first');
    await user.click(byId('submit'));
    await screen.findByTestId('nominee-bank-masking-saved');
    expect(checked('mode-permanent')).toBe(true);
    expect(byId('rationale')).toHaveValue('');
    expect(maybe('changed-while-editing')).toBeNull();

    await user.type(byId('rationale'), 'second');
    await user.click(byId('submit'));
    await waitFor(() => expect(saves()).toHaveLength(2));
    expect(saves().map((c) => c[1]['expectedVersion'])).toEqual([3, 4]);
    expect(saves()[0]![2]).not.toBe(saves()[1]![2]);
  });

  it('⭐ an unchanged retry keeps its key; an edited one gets a new key', async () => {
    const user = await open(days(30, 3));
    client.setNomineeBankMaskingSchedule.mockRejectedValue(new TypeError('Failed to fetch'));
    await user.type(byId('rationale'), 'r');
    const press = async (n: number) => {
      await user.click(byId('submit'));
      await waitFor(() => expect(saves()).toHaveLength(n));
      await screen.findByTestId('nominee-bank-masking-submit-error');
    };
    await press(1);
    await press(2);
    await user.type(byId('rationale'), ' more');
    await press(3);
    const keys = saves().map((c) => c[2]);
    expect(keys[0]).toBeTruthy();
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  it.each([
    ['the conflict', new ApiError(409, CONFLICT, 'x'), WORDS.conflict],
    ['a save still running', new ApiError(409, 'nominee_bank_masking.idempotency_in_progress', 'x'), WORDS.saving],
    ['no display name', new ApiError(409, 'admin.display_name_missing', 'x'), /no display name set/],
    ['a 409 nobody planned for', new ApiError(409, 'something.else', 'x'), /^Something went wrong on the server/],
    ['no answer', new TypeError('Failed to fetch'), WORDS.noConnection],
    ['a gateway answer', new ApiError(503, 'http.503', 'x'), WORDS.noConnection],
    ['a server fault', new ApiError(500, 'internal.error', 'x'), /^Something went wrong on the server/],
  ])('⭐ %s has its own words, and only the conflict reads the setting again', async (_label, error, words) => {
    const user = await open(days(30, 3));
    const loads = client.getNomineeBankMaskingSchedule.mock.calls.length;
    client.setNomineeBankMaskingSchedule.mockRejectedValue(error);
    await user.type(byId('rationale'), 'r');
    await user.click(byId('submit'));
    const shown = (await screen.findByTestId('nominee-bank-masking-submit-error')).textContent ?? '';
    if (typeof words === 'string') expect(shown).toBe(words);
    else expect(shown).toMatch(words);
    expect(client.getNomineeBankMaskingSchedule.mock.calls.length - loads).toBe(words === WORDS.conflict ? 1 : 0);
  });

  it('⭐ offline: the save is not held in silence, the words are shown, and a later reload does not hide the form or the text', async () => {
    const user = await open(days(30, 3));
    client.setNomineeBankMaskingSchedule.mockRejectedValue(new TypeError('Failed to fetch'));
    await user.type(byId('rationale'), 'Board resolution');
    act(() => onlineManager.setOnline(false));
    await user.click(byId('submit'));
    expect((await screen.findByTestId('nominee-bank-masking-submit-error')).textContent).toBe(WORDS.noConnection);

    // The save had in fact landed: the page now loads version 4, the person's own. "Cannot be saved" would be wrong advice here.
    act(() => onlineManager.setOnline(true));
    await reload(permanent(4));
    expect(byId('submit-error').textContent).toBe(WORDS.noConnection);
    expect(maybe('changed-while-editing')).toBeNull();
    expect(byId('rationale')).toHaveValue('Board resolution');
  });

  // `2026-12-27-679`. Until the code review this leg only checked that "could not reach" was absent, and the words shown were
  // "Something went wrong on the server and the change may not have been saved": a statement about a save, for a load.
  it.each([
    ['a gateway answer', new ApiError(503, 'http.503', 'x')],
    ['a server fault', new ApiError(500, 'internal.error', 'the server`s own words')],
    ['an ended session', new ApiError(401, 'auth.session_required', 'x')],
    ['no answer', new TypeError('Failed to fetch')],
  ])('⛔ a failed first LOAD (%s) has its own words, and says nothing about a change being saved or not', async (_label, failure) => {
    client.getNomineeBankMaskingSchedule.mockRejectedValue(failure);
    renderWithClient(<MaskingSchedulePage pariwarId={PARIWAR} />);
    expect((await screen.findByTestId('nominee-bank-masking-status-error')).textContent).toBe(WORDS.loadFailed);
    expect(document.body.textContent).not.toMatch(/saved/i);
  });

  it('a 403 on the load keeps the ruling`s words', async () => {
    client.getNomineeBankMaskingSchedule.mockRejectedValue(new ApiError(403, 'auth.forbidden', 'x'));
    renderWithClient(<MaskingSchedulePage pariwarId={PARIWAR} />);
    expect((await screen.findByTestId('nominee-bank-masking-status-error')).textContent).toMatch(/centrally/i);
  });

  it('⭐ a save whose reload FAILS: the load words stand above the setting, which stays, beside a "Saved" that is true', async () => {
    const user = await open(days(30, 3));
    client.setNomineeBankMaskingSchedule.mockResolvedValue(permanent(4));
    client.getNomineeBankMaskingSchedule.mockRejectedValue(new ApiError(503, 'http.503', 'x'));
    await user.click(byId('mode-permanent'));
    await user.type(byId('rationale'), 'r');
    await user.click(byId('submit'));
    await screen.findByTestId('nominee-bank-masking-saved');
    expect((await screen.findByTestId('nominee-bank-masking-status-error')).textContent).toBe(WORDS.loadFailed);
    // The setting in force, its version and the hint are still on the page (the S6 shape): they are what the person decides about.
    expect(byId('setting').textContent).toMatch(/at all times/i);
    expect(byId('version').textContent).toBe('4');
    expect(byId('version-hint').textContent).toBe(WORDS.hint);
  });

  it('⭐⭐ a lost connection: the save and the load after it both fail — the form, the text, the setting and the right words all stay', async () => {
    const user = await open(days(30, 3));
    client.setNomineeBankMaskingSchedule.mockRejectedValue(new TypeError('Failed to fetch'));
    await user.type(byId('rationale'), 'Board resolution');
    await user.click(byId('submit'));
    expect((await screen.findByTestId('nominee-bank-masking-submit-error')).textContent).toBe(WORDS.noConnection);

    await reload(new TypeError('Failed to fetch'));
    expect((await screen.findByTestId('nominee-bank-masking-status-error')).textContent).toBe(WORDS.loadFailed);
    expect(byId('submit-error').textContent).toBe(WORDS.noConnection);
    expect(byId('rationale')).toHaveValue('Board resolution');
    expect(byId('version').textContent).toBe('3');
    expect(maybe('changed-while-editing')).toBeNull();
  });

  // Code review 2026-12-27. Emptying the reason used to count as an undone edit: the form took the newest version (the person's own
  // change, just loaded), the retyped body differed, a new key was made, and the same change was saved a second time.
  it('⭐⭐ after a lost answer, clearing the text and typing it again is the SAME attempt: the same version and the same key', async () => {
    const user = await open(days(30, 3));
    client.setNomineeBankMaskingSchedule.mockRejectedValue(new TypeError('Failed to fetch'));
    await user.type(byId('rationale'), 'Board resolution');
    await user.click(byId('submit'));
    await screen.findByTestId('nominee-bank-masking-submit-error');
    await reload(days(30, 4)); // the save had landed: version 4 is the person's own change

    await user.clear(byId('rationale'));
    await user.type(byId('rationale'), 'Board resolution');
    await user.click(byId('submit'));
    await waitFor(() => expect(saves()).toHaveLength(2));
    expect(saves()[1]![1]).toEqual(saves()[0]![1]);
    expect(saves()[1]![1]).toMatchObject({ expectedVersion: 3 });
    expect(saves()[1]![2]).toBe(saves()[0]![2]);
  });

  // The version can also move WHILE the first save is still running (the fields stay open): the person returns to the tab, their own
  // version 4 loads, they empty the reason and the form follows it. Then the answer is lost. The same change is still the same attempt.
  it('⭐⭐ …also when the form followed the newer version while the first save was still running', async () => {
    const user = await open(days(30, 3));
    let lose: (reason: Error) => void = () => undefined;
    client.setNomineeBankMaskingSchedule.mockReturnValueOnce(
      new Promise((_resolve, reject) => {
        lose = reject;
      }),
    );
    await user.type(byId('rationale'), 'Board resolution');
    await user.click(byId('submit'));
    await waitFor(() => expect(saves()).toHaveLength(1));
    await reload(days(30, 4));
    await user.clear(byId('rationale'));
    await act(async () => {
      lose(new TypeError('Failed to fetch'));
    });
    expect((await screen.findByTestId('nominee-bank-masking-submit-error')).textContent).toBe(WORDS.noConnection);

    client.setNomineeBankMaskingSchedule.mockRejectedValue(new TypeError('Failed to fetch'));
    await user.type(byId('rationale'), 'Board resolution');
    await user.click(byId('submit'));
    await waitFor(() => expect(saves()).toHaveLength(2));
    expect(saves()[1]![1]).toEqual(saves()[0]![1]);
    expect(saves()[1]![2]).toBe(saves()[0]![2]);
  });

  // The other half: a DIFFERENT change after a lost answer is a new change. From an emptied form it carries the newest version the
  // page has loaded, and a new key. (A hold on the version would refuse it once against the person's own earlier change.)
  it('⭐ after a lost answer, a DIFFERENT change from an emptied form is a new attempt: the newest version and a new key', async () => {
    const user = await open(days(30, 3));
    client.setNomineeBankMaskingSchedule.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await user.type(byId('rationale'), 'Board resolution');
    await user.click(byId('submit'));
    await screen.findByTestId('nominee-bank-masking-submit-error');
    await reload(days(30, 4));

    await user.clear(byId('rationale'));
    client.setNomineeBankMaskingSchedule.mockResolvedValue(days(30, 5));
    await user.type(byId('rationale'), 'A different reason');
    await user.click(byId('submit'));
    await waitFor(() => expect(saves()).toHaveLength(2));
    expect(saves()[1]![1]).toMatchObject({ expectedVersion: 4, rationale: 'A different reason' });
    expect(saves()[1]![2]).not.toBe(saves()[0]![2]);
  });

  // ⚠ "The first try may have been saved" is a fact about the ATTEMPT. An answer to the retry that settles nothing must not erase it.
  it('⭐⭐ a retry answered "still being saved" is still the same attempt on the next press', async () => {
    const user = await open(days(30, 3));
    client.setNomineeBankMaskingSchedule
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockRejectedValueOnce(new ApiError(409, 'nominee_bank_masking.idempotency_in_progress', 'x'));
    await user.type(byId('rationale'), 'Board resolution');
    await user.click(byId('submit'));
    await screen.findByTestId('nominee-bank-masking-submit-error');
    await reload(days(30, 4)); // the save had landed
    await user.clear(byId('rationale'));
    await user.type(byId('rationale'), 'Board resolution');
    await user.click(byId('submit'));
    await waitFor(() => expect(byId('submit-error').textContent).toBe(WORDS.saving));
    client.setNomineeBankMaskingSchedule.mockResolvedValue(days(30, 4));
    await user.click(byId('submit'));
    await waitFor(() => expect(saves()).toHaveLength(3));
    expect(saves().map((c) => c[1]['expectedVersion'])).toEqual([3, 3, 3]);
    expect(new Set(saves().map((c) => c[2])).size).toBe(1);
  });

  // The mark comes off with a version conflict: the same values entered again are then a NEW attempt on the newest version.
  it('⭐ after a CONFLICT, the same values from an emptied form go out with the newest version and a new key', async () => {
    const user = await open(days(30, 3));
    client.setNomineeBankMaskingSchedule
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockRejectedValueOnce(new ApiError(409, CONFLICT, 'x'));
    await user.type(byId('rationale'), 'Board resolution');
    await user.click(byId('submit'));
    await screen.findByTestId('nominee-bank-masking-submit-error');
    // The first try had NOT landed, and version 4 is somebody's change with the same setting: the unchanged retry is refused.
    client.getNomineeBankMaskingSchedule.mockResolvedValue(days(30, 4));
    await user.click(byId('submit'));
    await waitFor(() => expect(byId('submit-error').textContent).toBe(WORDS.conflict));
    await waitFor(() => expect(byId('version').textContent).toBe('4'));

    client.setNomineeBankMaskingSchedule.mockResolvedValue(days(30, 5));
    await user.clear(byId('rationale'));
    await user.type(byId('rationale'), 'Board resolution');
    await user.click(byId('submit'));
    await waitFor(() => expect(saves()).toHaveLength(3));
    expect(saves()[2]![1]).toEqual({ ...saves()[0]![1], expectedVersion: 4 });
    expect(saves()[2]![2]).not.toBe(saves()[0]![2]);
  });

  // A retry with the same key gets the FIRST answer back. If the setting was changed again meanwhile, that answer is older than what
  // the page already holds, and it must not be put over it: the page would show the old setting as the one in force.
  it('⭐ a replayed FIRST answer that is older than the setting on the page does not replace it, and is not called "the setting of record"', async () => {
    const user = await open(days(30, 3));
    client.setNomineeBankMaskingSchedule.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await user.type(byId('rationale'), 'Board resolution');
    await user.click(byId('submit'));
    await screen.findByTestId('nominee-bank-masking-submit-error');
    await reload(days(9, 5)); // the save had landed as version 4, and somebody then made version 5

    // The person puts the same change in again. It is the same attempt, so the server answers with the first save: version 4.
    await user.clear(byId('rationale'));
    await waitFor(() => expect(byId('days')).toHaveValue('9'));
    await user.clear(byId('days'));
    await user.type(byId('days'), '30');
    await user.type(byId('rationale'), 'Board resolution');
    client.setNomineeBankMaskingSchedule.mockResolvedValue(days(30, 4));
    client.getNomineeBankMaskingSchedule.mockReturnValue(new Promise(() => {})); // the reload after it never answers
    await user.click(byId('submit'));
    await waitFor(() => expect(saves()).toHaveLength(2));
    expect(saves()[1]).toEqual(saves()[0]);
    await waitFor(() => expect(byId('rationale')).toHaveValue('')); // the save has been answered and the form started again
    expect(byId('version').textContent).toBe('5');
    expect(maybe('saved')).toBeNull();
  });

  it('…and once a save is refused as a conflict, an undone edit follows the newest setting again', async () => {
    const user = await open(days(30, 3));
    client.setNomineeBankMaskingSchedule.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await user.type(byId('rationale'), 'first');
    await user.click(byId('submit'));
    await screen.findByTestId('nominee-bank-masking-submit-error');
    // A different change this time: a new body, refused because version 4 is there.
    client.setNomineeBankMaskingSchedule.mockRejectedValueOnce(new ApiError(409, CONFLICT, 'x'));
    client.getNomineeBankMaskingSchedule.mockResolvedValue(days(9, 4));
    await user.type(byId('rationale'), ' and more');
    await user.click(byId('submit'));
    await waitFor(() => expect(byId('submit-error').textContent).toBe(WORDS.conflict));
    await waitFor(() => expect(byId('version').textContent).toBe('4'));

    await user.clear(byId('rationale')); // the edit is undone: the outcome is known now, so the form follows
    await waitFor(() => expect(byId('days')).toHaveValue('9'));
    client.setNomineeBankMaskingSchedule.mockResolvedValue(days(9, 5));
    await user.type(byId('rationale'), 'again');
    await user.click(byId('submit'));
    await waitFor(() => expect(saves()).toHaveLength(3));
    expect(saves()[2]![1]).toMatchObject({ expectedVersion: 4, setting: { mode: 'after_days', maskAfterDays: 9 } });
  });

  it('"Saved" is shown only while the saved version IS the setting: it goes when a newer one arrives from elsewhere', async () => {
    const user = await open(days(30, 3));
    client.setNomineeBankMaskingSchedule.mockResolvedValue(days(30, 4));
    client.getNomineeBankMaskingSchedule.mockResolvedValue(days(30, 4));
    await user.type(byId('rationale'), 'r');
    await user.click(byId('submit'));
    await screen.findByTestId('nominee-bank-masking-saved');
    await reload(days(9, 5)); // nobody is editing: the form follows, and "this is now the setting of record" would be false
    await waitFor(() => expect(maybe('saved')).toBeNull());
    expect(maybe('changed-while-editing')).toBeNull();
    expect(byId('days')).toHaveValue('9');
  });

  // Checklist family 13 (d). A status element added to the page with its text already in it is not reliably spoken.
  it('the status element is on the page BEFORE it has anything to say, and the messages arrive inside it', async () => {
    const user = await open(days(30, 3));
    const region = byId('submit').closest('form')!.querySelector('[role="status"]');
    expect(region).not.toBeNull();
    expect(region!.textContent).toBe('');
    await user.type(byId('rationale'), 'r');
    await reload(permanent(4));
    expect(byId('changed-while-editing').parentElement).toBe(region);
  });

  it('⛔ "changed while editing" is not said while the save itself is running', async () => {
    const user = await open(days(30, 3));
    client.setNomineeBankMaskingSchedule.mockReturnValue(new Promise(() => {}));
    await user.type(byId('rationale'), 'r');
    await user.click(byId('submit'));
    await waitFor(() => expect(byId('submit')).toBeDisabled());
    await reload(days(30, 4));
    expect(maybe('changed-while-editing')).toBeNull();
  });

  it('one message at a time: "saved" gives way when a newer setting arrives under the next edit', async () => {
    const user = await open(days(30, 3));
    client.setNomineeBankMaskingSchedule.mockResolvedValue(days(30, 4));
    client.getNomineeBankMaskingSchedule.mockResolvedValue(days(30, 4));
    await user.type(byId('rationale'), 'r');
    await user.click(byId('submit'));
    await screen.findByTestId('nominee-bank-masking-saved');
    await user.type(byId('rationale'), 'next');
    await reload(days(9, 5));
    expect(byId('changed-while-editing')).toBeTruthy();
    expect(maybe('saved')).toBeNull();
  });

  it('a move to another Pariwar clears the last save`s error', async () => {
    const user = userEvent.setup();
    client.getNomineeBankMaskingSchedule.mockResolvedValue(days(30, 3));
    client.setNomineeBankMaskingSchedule.mockRejectedValue(new ApiError(409, CONFLICT, 'x'));
    function Host() {
      const [id, setId] = useState(PARIWAR);
      return (
        <>
          <button onClick={() => setId('22222222-2222-2222-2222-222222222222')}>move</button>
          <MaskingSchedulePage pariwarId={id} />
        </>
      );
    }
    renderWithClient(<Host />);
    await user.type(await screen.findByTestId('nominee-bank-masking-rationale'), 'r');
    await user.click(byId('submit'));
    await screen.findByTestId('nominee-bank-masking-submit-error');
    await user.click(screen.getByText('move'));
    await waitFor(() => expect(maybe('submit-error')).toBeNull());
    expect(await screen.findByTestId('nominee-bank-masking-rationale')).toHaveValue('');
  });
});
