// DriveTargetPage component/interaction tests: who may SEE a drive's target (Story 11b.13; rewritten for one resource by Story 11b.18).
//
// What is pinned here:
//   · A `super_admin` sees both switches and where each one shows the target. The ONE forbidden combination is refused in the form
//     (`2026-09-04-189` cl.3), ⛔ one-way.
//   · ⭐⭐ A `pariwar_admin` (a 403 on the read) sees one sentence saying who decides: ⛔ no form, ⛔ no error, ⛔ no retry.
//   · ⭐⭐ A SAVE THAT FAILS IS DESCRIBED TRUTHFULLY (`2026-12-28-703`): a lost answer is never called "not saved", an offline save is not
//     held in silence, and the page never guesses whose change it was: it names whoever the record names (`2026-12-28-705`).
//   · ⭐⭐ (code review 2026-12-28) A refused retry never says that nothing was saved; "decision of record" is said only of the record that
//     was read; a colleague's change is not hidden by a refused save; what arrives later is read out from a region that was already there.
//   · The key: the same for an unchanged retry, a new one for an edit.

import { focusManager, onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { DriveTargetVisibilityResponse } from '@twt/contracts';
import { ApiError } from '../src/api/client.js';
import { createQueryClient } from '../src/api/hooks.js';
import { DriveTargetPage } from '../src/modules/drive-target/DriveTargetPage.js';
import { resolveEn } from '../src/modules/drive-target/i18n-en.js';
import { renderWithClient } from './_helpers.js';

const PARIWAR = '11111111-1111-1111-1111-111111111111';
const OTHER_PARIWAR = '22222222-2222-2222-2222-222222222222';

// BigDev's words (`2026-12-28-702` DL2, `2026-12-28-703` item 1, `2026-12-28-705` item 1), pinned here in full.
const WORDS = {
  title: 'Drive target: who may see it',
  subtitle:
    "The system works out each drive's target: the number of members assigned to it, times the amount each member gives. Nobody types it in. This page decides who may see it.",
  notice:
    'Members and the public do not see the target unless a Super Admin turns it on here. It is shown only while a drive is collecting.',
  where:
    "Members see it in the app, in the list of drives and on each drive's page. The public sees it in the list of drives on the website. A change can take a few minutes to show on the website.",
  notHeld: 'Only a Super Admin can decide who may see the target, so there is nothing for you to change here.',
  unconfigured: 'No decision has been recorded for this Pariwar, so the target is hidden from everyone.',
  noConnection:
    'We could not reach the server, so we do not know whether your change was saved. Try again without changing anything: it will not be saved twice.',
  forbidden: 'Your account cannot change this. Only a Super Admin can decide who may see the target.',
  inProgress: 'Your last save is still being processed. Wait a few seconds and press Save again.',
  changed: (name: string) =>
    `The saved switches have changed since you started. Last changed by ${name}. What you have chosen has been kept.`,
  invalid: 'Nothing was saved. Check that you gave a reason and that it is under 2000 characters.',
};

/** What the server answers for these two switches. No argument: nobody has decided yet. */
function recorded(revealToMembers?: boolean, revealToPublic = false): DriveTargetVisibilityResponse {
  if (revealToMembers === undefined) {
    return {
      visibility: { revealToMembers: false, revealToPublic: false },
      configured: false,
      changedByDisplay: null,
      rationale: null,
      updatedAt: null,
    };
  }
  return {
    visibility: { revealToMembers, revealToPublic },
    configured: true,
    changedByDisplay: 'Kalpana Bharti',
    rationale: 'Panel meeting.',
    updatedAt: '2026-12-28T00:00:00.000Z',
  };
}

const client = vi.hoisted(() => ({
  getDriveTargetVisibility: vi.fn(),
  setDriveTargetVisibility: vi.fn(),
}));

vi.mock('../src/api/client.js', async (orig) => {
  const actual = await orig<typeof import('../src/api/client.js')>();
  return { ...actual, ...client };
});

// ⛔ The mocks are module-scoped, so a `not.toHaveBeenCalled()` assertion would otherwise see calls
// made by an EARLIER test and fail for the wrong reason (or, worse, pass for the wrong reason).
beforeEach(() => {
  vi.resetAllMocks();
});
afterEach(() => {
  focusManager.setFocused(undefined);
  onlineManager.setOnline(true);
});

const byId = (id: string) => screen.getByTestId(`drive-target-${id}`);
const maybe = (id: string) => screen.queryByTestId(`drive-target-${id}`);
const isOn = (id: 'reveal-members' | 'reveal-public') => (byId(id) as HTMLInputElement).checked;
const saves = () =>
  client.setDriveTargetVisibility.mock.calls as [string, { visibility: Record<string, boolean>; rationale: string }, string][];
const loads = () => client.getDriveTargetVisibility.mock.calls.length;

/** Open the page as a Super Admin. */
async function open(current: DriveTargetVisibilityResponse = recorded()) {
  const user = userEvent.setup();
  client.getDriveTargetVisibility.mockResolvedValue(current);
  renderWithClient(<DriveTargetPage pariwarId={PARIWAR} />);
  await screen.findByTestId('drive-target-reveal-submit');
  return user;
}

/** The person comes back to the tab: the page reads the switches again. */
async function comeBack(next: DriveTargetVisibilityResponse): Promise<void> {
  client.getDriveTargetVisibility.mockResolvedValue(next);
  const before = loads();
  await act(async () => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });
  await waitFor(() => expect(loads()).toBeGreaterThan(before));
  // The answer is on the page: its author is shown. Without this wait an absence below could mean "not drawn yet".
  await waitFor(() => expect(byId('reveal-changed-by').textContent).toBe(next.changedByDisplay));
}

describe('DriveTargetPage — what a Super Admin sees', () => {
  it('⭐ the title, how the target is worked out, and that it is hidden until it is turned on', async () => {
    await open();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(WORDS.title);
    expect(screen.getByText(WORDS.subtitle)).toBeTruthy();
    expect(byId('hidden-notice').textContent).toContain(WORDS.notice);
  });

  it('⭐ the notice stands while the switches are still LOADING too', () => {
    client.getDriveTargetVisibility.mockReturnValue(new Promise(() => {}));
    renderWithClient(<DriveTargetPage pariwarId={PARIWAR} />);
    expect(byId('hidden-notice').textContent).toContain(WORDS.notice);
    expect(byId('reveal-loading')).toBeTruthy();
  });

  it('⭐⭐ WHERE the target appears, tied to both switches — ⛔ never "no page displays this"', async () => {
    await open();
    expect(byId('reveal-where').textContent).toBe(WORDS.where);
    const id = byId('reveal-where').id;
    for (const box of ['reveal-members', 'reveal-public']) {
      expect(byId(box).getAttribute('aria-describedby')?.split(' ')).toContain(id);
    }
    expect(document.body.textContent).not.toMatch(/no page|not shown to anyone|does not display/i);
  });

  it('⛔ nothing on the page sets a target: no amount field, and one form only', async () => {
    await open();
    expect(document.querySelectorAll('form')).toHaveLength(1);
    expect(document.querySelectorAll('input[type="text"], input[type="number"]')).toHaveLength(0);
    expect(document.body.textContent).not.toMatch(/set(s|ting)? (a|the|this) target/i);
  });

  it('"nobody has decided" is said EXPLICITLY, ⛔ not left to two empty boxes', async () => {
    await open();
    expect(byId('reveal-unconfigured').textContent).toBe(WORDS.unconfigured);
    expect([isOn('reveal-members'), isOn('reveal-public')]).toEqual([false, false]);
  });

  it('⭐ the switches open on what is RECORDED, with who changed it and why', async () => {
    await open(recorded(true, false));
    expect([isOn('reveal-members'), isOn('reveal-public')]).toEqual([true, false]);
    expect(byId('reveal-changed-by').textContent).toBe('Kalpana Bharti');
    expect(byId('reveal-rationale-shown').textContent).toBe('Panel meeting.');
    expect(maybe('reveal-unconfigured')).toBeNull();
  });

  it('⛔ every key the page and the form ask for has words (a missing one only warns in the console)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      const asked = ['DriveTargetPage.tsx', 'RevealSwitchesForm.tsx'].flatMap((file) => {
        const src = readFileSync(resolve(process.cwd(), 'src/modules/drive-target', file), 'utf8');
        return [...src.matchAll(/\bt\(\s*'([^']+)'/g)].map((m) => m[1]!);
      });
      expect(new Set(asked).size).toBeGreaterThan(20); // the scan really reads the files
      for (const key of new Set(asked)) expect(resolveEn(key), key).not.toBe(key);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });
});

describe('DriveTargetPage — who else may open it', () => {
  it('⭐⭐ a Pariwar Admin (403) sees ONE sentence: ⛔ no form, ⛔ no alert, ⛔ no retry', async () => {
    client.getDriveTargetVisibility.mockRejectedValue(new ApiError(403, 'rbac.permission_denied', 'Forbidden'));
    renderWithClient(<DriveTargetPage pariwarId={PARIWAR} />);
    expect((await screen.findByTestId('drive-target-reveal-not-held')).textContent).toBe(WORDS.notHeld);
    expect(document.querySelector('form')).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('another Pariwar (404) is a denial in its own words, ⛔ with no retry', async () => {
    client.getDriveTargetVisibility.mockRejectedValue(new ApiError(404, 'pariwar.not_found', 'x'));
    renderWithClient(<DriveTargetPage pariwarId={PARIWAR} />);
    expect((await screen.findByTestId('drive-target-reveal-not-yours')).textContent).toMatch(/not one you have access to/i);
    expect(maybe('reveal-retry')).toBeNull();
    expect(document.querySelector('form')).toBeNull();
  });

  it('⭐ any OTHER failed load is not mistaken for a denial, and the retry button loads the switches', async () => {
    client.getDriveTargetVisibility.mockRejectedValue(new ApiError(500, 'internal', 'boom'));
    renderWithClient(<DriveTargetPage pariwarId={PARIWAR} />);
    const err = await screen.findByTestId('drive-target-reveal-load-error');
    expect(err.textContent).toMatch(/not a permissions problem/i);
    expect(maybe('reveal-not-held')).toBeNull();

    client.getDriveTargetVisibility.mockResolvedValue(recorded(true));
    await userEvent.click(byId('reveal-retry'));
    await screen.findByTestId('drive-target-reveal-submit');
    expect(maybe('reveal-load-error')).toBeNull();
  });

  it('opened while offline: says so, ⛔ not an empty page', async () => {
    onlineManager.setOnline(false);
    client.getDriveTargetVisibility.mockResolvedValue(recorded());
    renderWithClient(<DriveTargetPage pariwarId={PARIWAR} />);
    expect((await screen.findByTestId('drive-target-reveal-offline')).textContent).toMatch(/waiting for a connection/i);
  });

  it('⭐ a 403 on a LATER read takes the switches away, ⛔ not both at once', async () => {
    await open(recorded(true));
    client.getDriveTargetVisibility.mockRejectedValue(new ApiError(403, 'rbac.permission_denied', 'Forbidden'));
    await act(async () => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    expect((await screen.findByTestId('drive-target-reveal-not-held')).textContent).toBe(WORDS.notHeld);
    expect(document.querySelector('form')).toBeNull();
  });
});

describe('DriveTargetPage — saving', () => {
  it('⭐⭐ REFUSES public-without-members in the form, and the guard is REACHED', async () => {
    const user = await open();
    await user.click(byId('reveal-public'));
    expect(byId('reveal-order-error').textContent).toMatch(/cannot be public while it is hidden from members/i);
    expect(byId('reveal-submit').getAttribute('aria-disabled')).toBe('true');
    await user.type(byId('reveal-rationale'), 'Publish it.');
    await user.click(byId('reveal-submit'));
    expect(client.setDriveTargetVisibility).not.toHaveBeenCalled();
  });

  it('⛔ a blank reason is not sent, and the button says why', async () => {
    const user = await open();
    await user.click(byId('reveal-members'));
    await user.type(byId('reveal-rationale'), '   ');
    await user.click(byId('reveal-submit'));
    expect(client.setDriveTargetVisibility).not.toHaveBeenCalled();
    expect(byId('reveal-submit').getAttribute('aria-describedby')).toBe('dt-reveal-submit-blocked');
  });

  it('⭐ members-without-public is sent as chosen; the page then says "Saved" and clears the reason', async () => {
    const user = await open();
    client.setDriveTargetVisibility.mockResolvedValue(recorded(true));
    client.getDriveTargetVisibility.mockResolvedValue(recorded(true));
    await user.click(byId('reveal-members'));
    await user.type(byId('reveal-rationale'), 'Members may see it.');
    await user.click(byId('reveal-submit'));

    expect((await screen.findByTestId('drive-target-reveal-saved')).textContent).toMatch(/^Saved\./);
    expect(saves()).toHaveLength(1);
    expect(saves()[0]!.slice(0, 2)).toEqual([
      PARIWAR,
      { visibility: { revealToMembers: true, revealToPublic: false }, rationale: 'Members may see it.' },
    ]);
    // A prior save's text must never be resubmittable as the reason for a DIFFERENT decision.
    await waitFor(() => expect(byId('reveal-rationale')).toHaveValue(''));
    expect(isOn('reveal-members')).toBe(true);
    expect(maybe('reveal-error')).toBeNull();

    // …and the next edit takes the "Saved" line away.
    await user.click(byId('reveal-public'));
    await waitFor(() => expect(maybe('reveal-saved')).toBeNull());
  });

  it('⭐ unchanged switches with a new reason MAY be saved: a re-affirmation is a governed act (D-D)', async () => {
    const user = await open(recorded(true));
    client.setDriveTargetVisibility.mockResolvedValue(recorded(true));
    await user.type(byId('reveal-rationale'), 'Reaffirmed after the Panel meeting.');
    await user.click(byId('reveal-submit'));
    await waitFor(() => expect(saves()).toHaveLength(1));
  });

  it.each([
    ['no display name', new ApiError(409, 'admin.display_name_missing', 'x'), /no display name set/],
    ['a save still being processed', new ApiError(409, 'pariwar.drive_target_idempotency_in_progress', 'x'), WORDS.inProgress],
    ['a 409 nobody planned for', new ApiError(409, 'something.else', 'x'), /^Something went wrong on the server/],
    ['a refused reason', new ApiError(400, 'validation_error', 'x'), WORDS.invalid],
    ['an unusable key', new ApiError(400, 'pariwar.drive_target_idempotency_key_invalid', 'x'), /could not be identified safely/],
    ['an ended session', new ApiError(401, 'auth.session_required', 'x'), /^Your session has expired, so nothing was saved/],
    ['a right that was taken away', new ApiError(403, 'rbac.permission_denied', 'x'), WORDS.forbidden],
    ['the forbidden combination', new ApiError(422, 'pariwar.drive_target_visibility_invalid', 'x'), /hidden from members/],
    ['a server fault', new ApiError(500, 'internal', 'raw server words'), /^Something went wrong on the server/],
    ['no answer', new TypeError('Failed to fetch'), WORDS.noConnection],
    ['a 502', new ApiError(502, 'http.502', 'x'), WORDS.noConnection],
    ['a 503', new ApiError(503, 'http.503', 'x'), WORDS.noConnection],
    ['a 504', new ApiError(504, 'http.504', 'x'), WORDS.noConnection],
  ])('⭐ %s has its own words; the choices stay and nothing is loaded again', async (_label, error, words) => {
    const user = await open();
    const before = loads();
    client.setDriveTargetVisibility.mockRejectedValue(error);
    await user.click(byId('reveal-members'));
    await user.type(byId('reveal-rationale'), 'Members may see it.');
    await user.click(byId('reveal-submit'));
    const shown = (await screen.findByTestId('drive-target-reveal-error')).textContent ?? '';
    if (typeof words === 'string') expect(shown).toBe(words);
    else expect(shown).toMatch(words);
    expect(loads()).toBe(before);
    expect(isOn('reveal-members')).toBe(true);
    expect(byId('reveal-rationale')).toHaveValue('Members may see it.');
    expect(maybe('reveal-saved')).toBeNull();
    expect(maybe('reveal-changed-under-edit')).toBeNull();
  });

  it('⭐ a move to another Pariwar clears the last save`s error', async () => {
    const user = userEvent.setup();
    const queryClient = createQueryClient();
    const page = (pariwarId: string) => (
      <QueryClientProvider client={queryClient}>
        <DriveTargetPage pariwarId={pariwarId} />
      </QueryClientProvider>
    );
    client.getDriveTargetVisibility.mockResolvedValue(recorded());
    client.setDriveTargetVisibility.mockRejectedValue(new ApiError(500, 'internal', 'x'));
    const view = render(page(PARIWAR));
    await user.type(await screen.findByTestId('drive-target-reveal-rationale'), 'r');
    await user.click(byId('reveal-submit'));
    await screen.findByTestId('drive-target-reveal-error');

    view.rerender(page(OTHER_PARIWAR)); // the real client-side move: the component is not remounted
    await screen.findByTestId('drive-target-reveal-submit');
    await waitFor(() => expect(maybe('reveal-error')).toBeNull());
  });

  it('⭐ …and its "Saved" line', async () => {
    const user = userEvent.setup();
    const queryClient = createQueryClient();
    const page = (pariwarId: string) => (
      <QueryClientProvider client={queryClient}>
        <DriveTargetPage pariwarId={pariwarId} />
      </QueryClientProvider>
    );
    client.getDriveTargetVisibility.mockResolvedValue(recorded(true));
    client.setDriveTargetVisibility.mockResolvedValue(recorded(true));
    const view = render(page(PARIWAR));
    await user.type(await screen.findByTestId('drive-target-reveal-rationale'), 'r');
    await user.click(byId('reveal-submit'));
    await screen.findByTestId('drive-target-reveal-saved');

    view.rerender(page(OTHER_PARIWAR));
    await screen.findByTestId('drive-target-reveal-submit');
    await waitFor(() => expect(maybe('reveal-saved')).toBeNull());
  });

  it('⭐ …and the key: the same switches and reason for another Pariwar are another save', async () => {
    const user = userEvent.setup();
    const queryClient = createQueryClient();
    const page = (pariwarId: string) => (
      <QueryClientProvider client={queryClient}>
        <DriveTargetPage pariwarId={pariwarId} />
      </QueryClientProvider>
    );
    client.getDriveTargetVisibility.mockResolvedValue(recorded(true));
    client.setDriveTargetVisibility.mockRejectedValue(new TypeError('Failed to fetch'));
    const view = render(page(PARIWAR));
    for (const [n, pariwarId] of [[1, PARIWAR], [2, OTHER_PARIWAR]] as const) {
      view.rerender(page(pariwarId));
      await waitFor(async () => expect(await screen.findByTestId('drive-target-reveal-rationale')).toHaveValue(''));
      await user.type(byId('reveal-rationale'), 'Same words.');
      await user.click(byId('reveal-submit'));
      await waitFor(() => expect(saves()).toHaveLength(n));
      await screen.findByTestId('drive-target-reveal-error');
    }
    expect(saves().map((c) => c[0])).toEqual([PARIWAR, OTHER_PARIWAR]);
    expect(saves()[1]![2]).not.toBe(saves()[0]![2]);
  });
});

// `2026-12-28-703`. Both faults were run on this page before the fix: a lost answer said "nothing has been saved", and an offline save
// stayed on "Saving…" and was sent later by itself.
describe('DriveTargetPage — a save whose answer never came', () => {
  /** Turn the members' switch on, give a reason and press Save. */
  async function save(user: ReturnType<typeof userEvent.setup>): Promise<void> {
    await user.click(byId('reveal-members'));
    await user.type(byId('reveal-rationale'), 'Members may see it.');
    await user.click(byId('reveal-submit'));
  }

  it('⭐⭐ the save HAD landed: the page says it does not know, and names whoever the record names', async () => {
    const user = await open(recorded(false));
    client.setDriveTargetVisibility.mockRejectedValue(new TypeError('Failed to fetch'));
    await save(user);
    expect((await screen.findByTestId('drive-target-reveal-error')).textContent).toBe(WORDS.noConnection);
    expect(document.body.textContent).not.toMatch(/nothing (has been|was) saved/i);

    await comeBack({ ...recorded(true), changedByDisplay: 'Asha Verma', rationale: 'Members may see it.' }); // their own change, read back
    expect(maybe('reveal-changed-under-edit')).toBeNull();
    expect(byId('reveal-error').textContent).toBe(WORDS.noConnection);
    expect(isOn('reveal-members')).toBe(true);
    expect(byId('reveal-rationale')).toHaveValue('Members may see it.');

    // Choosing something else now differs from the saved switches. They did change since this form was opened, and the name says who did.
    await user.click(byId('reveal-public'));
    expect(byId('reveal-changed-under-edit').textContent).toBe(WORDS.changed('Asha Verma'));
  });

  it('⭐⭐ offline: the save is tried at once and says so; coming back online sends NOTHING', async () => {
    const user = await open(recorded(false));
    client.setDriveTargetVisibility.mockRejectedValue(new TypeError('Failed to fetch'));
    act(() => onlineManager.setOnline(false));
    await save(user);
    expect((await screen.findByTestId('drive-target-reveal-error')).textContent).toBe(WORDS.noConnection);
    expect(byId('reveal-submit').getAttribute('aria-busy')).toBe('false');
    expect(saves()).toHaveLength(1);

    const before = loads();
    act(() => onlineManager.setOnline(true));
    await waitFor(() => expect(loads()).toBeGreaterThan(before)); // the page did notice the connection
    expect(saves()).toHaveLength(1);
  });

  it('⭐⭐ an unchanged retry keeps its key; changing the reason or a switch makes a new one', async () => {
    const user = await open(recorded(false));
    client.setDriveTargetVisibility.mockRejectedValue(new TypeError('Failed to fetch'));
    const press = async (n: number) => {
      await user.click(byId('reveal-submit'));
      await waitFor(() => expect(saves()).toHaveLength(n));
      await screen.findByTestId('drive-target-reveal-error');
    };
    await save(user);
    await screen.findByTestId('drive-target-reveal-error');
    await press(2);
    await user.type(byId('reveal-rationale'), ' More.');
    await press(3);
    await user.click(byId('reveal-public'));
    await press(4);
    const [first, again, newReason, newSwitch] = saves().map((c) => c[2]);
    expect(first).toBeTruthy();
    expect(again).toBe(first);
    expect(new Set([first, newReason, newSwitch]).size).toBe(3);
  });

  it('after a SUCCESS the same words are a new decision, with a new key', async () => {
    const user = await open(recorded(true));
    client.setDriveTargetVisibility.mockResolvedValue(recorded(true));
    for (const n of [1, 2]) {
      await user.type(byId('reveal-rationale'), 'Reaffirmed.');
      await user.click(byId('reveal-submit'));
      await waitFor(() => expect(saves()).toHaveLength(n));
      await waitFor(() => expect(byId('reveal-rationale')).toHaveValue(''));
    }
    expect(saves()[1]![1]).toEqual(saves()[0]![1]);
    expect(saves()[1]![2]).not.toBe(saves()[0]![2]);
  });
});

describe('DriveTargetPage — somebody else really changed the switches', () => {
  it('⭐⭐ it is said while the saved switches differ from the chosen ones, and the edit is kept', async () => {
    const user = await open(recorded(false));
    await user.type(byId('reveal-rationale'), 'My reason.');
    await comeBack({ ...recorded(true, true), changedByDisplay: 'Dhiraj Rahul' });
    expect(byId('reveal-changed-under-edit').textContent).toBe(WORDS.changed('Dhiraj Rahul'));
    expect([isOn('reveal-members'), isOn('reveal-public')]).toEqual([false, false]);
    expect(byId('reveal-rationale')).toHaveValue('My reason.');

    // Choosing what the other person saved leaves nothing to reload for…
    await user.click(byId('reveal-members'));
    await user.click(byId('reveal-public'));
    expect(maybe('reveal-changed-under-edit')).toBeNull();
    // …and moving away from it brings the line back.
    await user.click(byId('reveal-public'));
    expect(byId('reveal-changed-under-edit')).toBeTruthy();
  });

  it('⭐ also after a lost answer, when what is saved is ⛔ not what this person sent', async () => {
    const user = await open(recorded(false));
    client.setDriveTargetVisibility.mockRejectedValue(new TypeError('Failed to fetch'));
    await user.click(byId('reveal-members'));
    await user.type(byId('reveal-rationale'), 'Members only.');
    await user.click(byId('reveal-submit'));
    await screen.findByTestId('drive-target-reveal-error');
    await comeBack({ ...recorded(true, true), changedByDisplay: 'Dhiraj Rahul' });
    expect(byId('reveal-changed-under-edit')).toBeTruthy();
  });

  it('⭐⭐ a form nobody is editing follows without the line EVER being put on the page, not for one drawing', async () => {
    await open(recorded(false));
    const said: string[] = [];
    const watch = new MutationObserver((changes) => {
      for (const c of changes) for (const n of c.addedNodes) said.push(n.textContent ?? '');
    });
    watch.observe(byId('edit-status'), { childList: true, subtree: true, characterData: true });
    for (const [on, at] of [[true, '01'], [false, '02'], [true, '03']] as const) {
      await comeBack({ ...recorded(on), changedByDisplay: `Colleague ${at}`, updatedAt: `2026-12-28T${at}:00:00.000Z` });
      await waitFor(() => expect(isOn('reveal-members')).toBe(on));
    }
    await act(async () => new Promise((r) => setTimeout(r, 0)));
    watch.disconnect();
    expect(said).toEqual([]);
  });

  it('a form nobody is editing simply follows, ⛔ with no line', async () => {
    await open(recorded(false));
    await comeBack({ ...recorded(true), changedByDisplay: 'Dhiraj Rahul' });
    await waitFor(() => expect(isOn('reveal-members')).toBe(true));
    expect(maybe('reveal-changed-under-edit')).toBeNull();
  });
});

// Code review 2026-12-28.
describe('DriveTargetPage — a save that was not settled, and what comes after it', () => {
  const EARLIER = /^We still do not know whether your earlier save went through\. /;
  const lost = () => new TypeError('Failed to fetch');
  async function save(user: ReturnType<typeof userEvent.setup>): Promise<void> {
    await user.click(byId('reveal-members'));
    await user.type(byId('reveal-rationale'), 'Members may see it.');
    await user.click(byId('reveal-submit'));
    await screen.findByTestId('drive-target-reveal-error');
  }
  /** From now on a read of the switches waits for the function this returns. */
  function holdRead(): (row: DriveTargetVisibilityResponse) => void {
    let answer: (row: DriveTargetVisibilityResponse) => void = () => undefined;
    client.getDriveTargetVisibility.mockReturnValue(
      new Promise<DriveTargetVisibilityResponse>((resolveRead) => {
        answer = resolveRead;
      }),
    );
    return (row) => answer(row);
  }
  /** Press Save again and wait for the answer to THAT press. */
  async function again(user: ReturnType<typeof userEvent.setup>, n: number): Promise<string> {
    await user.click(byId('reveal-submit'));
    await waitFor(() => expect(saves()).toHaveLength(n));
    await waitFor(() => expect(byId('reveal-submit').getAttribute('aria-busy')).toBe('false'));
    return maybe('reveal-error')?.textContent ?? '';
  }

  it.each([
    ['an ended session', new ApiError(401, 'auth.session_required', 'x'), /session has expired\. Copy anything/],
    ['no display name', new ApiError(409, 'admin.display_name_missing', 'x'), /no display name set/],
    ['a right that was taken away', new ApiError(403, 'rbac.permission_denied', 'x'), /Only a Super Admin can decide/],
    ['another Pariwar', new ApiError(404, 'pariwar.not_found', 'x'), /not one you have access to/],
    ['a refused body', new ApiError(400, 'validation_error', 'x'), /may not have been saved/],
    ['a server fault', new ApiError(500, 'internal', 'x'), /may not have been saved/],
  ])('⭐⭐ a retry refused by %s: ⛔ never "nothing was saved", for the same words or for edited ones', async (_label, error, words) => {
    const user = await open(recorded(false));
    client.setDriveTargetVisibility.mockRejectedValueOnce(lost()).mockRejectedValue(error);
    await save(user);
    for (const n of [2, 3]) {
      const shown = await again(user, n);
      expect(shown).toMatch(EARLIER);
      expect(shown).toMatch(words);
      expect(shown).not.toMatch(/nothing was saved|was not saved/i);
      await user.type(byId('reveal-rationale'), ' More.'); // the next press is another attempt; the first is still open
    }
  });

  it('"still being processed" speaks of the earlier save itself: nothing is put before it', async () => {
    const user = await open(recorded(false));
    client.setDriveTargetVisibility
      .mockRejectedValueOnce(lost())
      .mockRejectedValue(new ApiError(409, 'pariwar.drive_target_idempotency_in_progress', 'x'));
    await save(user);
    expect(await again(user, 2)).toBe(WORDS.inProgress);
  });

  it('⭐⭐ a retry answered with the FIRST save, when a newer decision stands: said so, ⛔ not "of record"', async () => {
    const user = await open(recorded(false));
    const mine = { ...recorded(true), rationale: 'Members may see it.', updatedAt: '2026-12-28T01:00:00.000Z' };
    const newer = { ...recorded(false), changedByDisplay: 'Dhiraj Rahul', rationale: 'Hide it.', updatedAt: '2026-12-28T02:00:00.000Z' };
    client.setDriveTargetVisibility.mockRejectedValueOnce(lost()).mockResolvedValue(mine);
    await save(user);

    // The read after the retry is held back: the replayed answer must not be drawn as the current decision meanwhile.
    const answerRead = holdRead();
    await user.click(byId('reveal-submit'));
    await waitFor(() => expect(saves()).toHaveLength(2));
    // ⚠ The save is confirmed, so it is said at once: the read may be slow, or never come (`2026-12-28-705`).
    await waitFor(() => expect(byId('reveal-saved').textContent).toBe('Your change was saved.'));
    expect(byId('reveal-submit').getAttribute('aria-busy')).toBe('false');
    expect(isOn('reveal-members')).toBe(true);
    expect(byId('reveal-rationale-shown').textContent).toBe('Panel meeting.'); // ⛔ not the replayed one

    await act(async () => answerRead(newer));
    await waitFor(() => expect(byId('reveal-saved').textContent).toMatch(/a newer decision has been recorded since/));
    expect(byId('reveal-rationale-shown').textContent).toBe('Hide it.');
    expect(isOn('reveal-members')).toBe(false);
  });

  it('⭐ a retry that succeeded, when the record cannot be read: "saved", ⛔ and no claim about what is in force', async () => {
    const user = await open(recorded(false));
    client.setDriveTargetVisibility
      .mockRejectedValueOnce(lost())
      .mockResolvedValue({ ...recorded(true), rationale: 'Members may see it.', updatedAt: '2026-12-28T01:00:00.000Z' });
    await save(user);
    client.getDriveTargetVisibility.mockRejectedValue(new ApiError(500, 'internal', 'x'));
    await again(user, 2);
    await waitFor(() => expect(byId('reveal-saved').textContent).toBe('Your change was saved.'));
    expect(byId('reveal-stale')).toBeTruthy();
  });

  /** The members' switch was saved, its answer lost, and the second press confirmed it. The read after that ends as `read` says. */
  async function confirmedByRetry(read: 'never' | 'fails' | 'offline' | 'refused') {
    const user = await open(recorded(false));
    const mine = { ...recorded(true), changedByDisplay: 'Asha Verma', rationale: 'Members may see it.', updatedAt: '2026-12-28T01:00:00.000Z' };
    client.setDriveTargetVisibility.mockRejectedValueOnce(lost()).mockResolvedValue(mine);
    await save(user);
    if (read === 'never') client.getDriveTargetVisibility.mockReturnValue(new Promise(() => {}));
    if (read === 'fails') client.getDriveTargetVisibility.mockRejectedValue(new ApiError(503, 'http.503', 'x'));
    if (read === 'refused') client.getDriveTargetVisibility.mockRejectedValue(new ApiError(403, 'rbac.permission_denied', 'x'));
    if (read === 'offline') act(() => onlineManager.setOnline(false));
    await user.click(byId('reveal-submit'));
    await waitFor(() => expect(saves()).toHaveLength(2));
    await waitFor(() => expect(byId('reveal-saved').textContent).toBe('Your change was saved.'));
    return { user, mine };
  }

  it.each(['never', 'fails', 'offline'] as const)(
    '⭐⭐ the read after a confirmed retry (%s): the form keeps the SAVED switches, and the next save does not undo them',
    async (read) => {
      const { user, mine } = await confirmedByRetry(read);
      expect(isOn('reveal-members')).toBe(true); // ⛔ not back to the old record
      if (read !== 'never') expect(byId('reveal-stale')).toBeTruthy(); // offline too: nothing else on the page would say it

      await user.type(byId('reveal-rationale'), 'Next.');
      expect(maybe('reveal-changed-under-edit')).toBeNull();
      if (read === 'fails') {
        await comeBack(mine); // their own record, read at last
        expect(maybe('reveal-changed-under-edit')).toBeNull();
      }
      await user.click(byId('reveal-submit'));
      await waitFor(() => expect(saves()).toHaveLength(3));
      expect(saves()[2]![1].visibility).toEqual({ revealToMembers: true, revealToPublic: false });
      expect(saves()[2]![2]).not.toBe(saves()[1]![2]); // a new decision, a new key
    },
  );

  it('⭐ the read after a confirmed retry answers 403: the switches go, and it is still said that the save was made', async () => {
    await confirmedByRetry('refused');
    expect(byId('reveal-not-held').textContent).toBe(WORDS.notHeld);
    expect(document.querySelector('form')).toBeNull();
    expect(byId('reveal-saved').textContent).toBe('Your change was saved.');
  });

  it('⭐⭐ the lost save landed and a colleague put the switches BACK: the page last saw the same switches, and says it all the same', async () => {
    const user = await open(recorded(false));
    client.setDriveTargetVisibility.mockRejectedValue(lost());
    await save(user);
    await comeBack({ ...recorded(false), changedByDisplay: 'Dhiraj Rahul', rationale: 'Hide it again.', updatedAt: '2026-12-28T02:00:00.000Z' });
    expect(byId('reveal-changed-under-edit').textContent).toBe(WORDS.changed('Dhiraj Rahul'));
    expect(isOn('reveal-members')).toBe(true); // and the choice is kept
  });

  it('…but with no save open, a colleague who re-affirms the SAME switches has not changed them: no line', async () => {
    const user = await open(recorded(false));
    await user.click(byId('reveal-members'));
    await comeBack({ ...recorded(false), changedByDisplay: 'Dhiraj Rahul', rationale: 'Reaffirmed.', updatedAt: '2026-12-28T02:00:00.000Z' });
    expect(maybe('reveal-changed-under-edit')).toBeNull();
  });

  it('⭐⭐ the first decision ever, confirmed by a retry whose read failed: ⛔ never "hidden from everyone" beside switches that are on', async () => {
    const user = await open(recorded());
    client.setDriveTargetVisibility
      .mockRejectedValueOnce(lost())
      .mockResolvedValue({ ...recorded(true, true), rationale: 'Members may see it.', updatedAt: '2026-12-28T01:00:00.000Z' });
    await user.click(byId('reveal-public'));
    await save(user);
    client.getDriveTargetVisibility.mockRejectedValue(new ApiError(503, 'http.503', 'x'));
    await again(user, 2);
    await waitFor(() => expect(byId('reveal-saved').textContent).toBe('Your change was saved.'));
    expect([isOn('reveal-members'), isOn('reveal-public')]).toEqual([true, true]);
    expect(maybe('reveal-unconfigured')).toBeNull();
  });

  it('⭐⭐ the answer to a FIRST save arrives after a colleague`s newer decision was read: the newer one stays, and it is said', async () => {
    const user = await open(recorded(false));
    let answer: (row: DriveTargetVisibilityResponse) => void = () => undefined;
    client.setDriveTargetVisibility.mockReturnValue(
      new Promise<DriveTargetVisibilityResponse>((resolveSave) => {
        answer = resolveSave;
      }),
    );
    await user.click(byId('reveal-members'));
    await user.type(byId('reveal-rationale'), 'Members may see it.');
    await user.click(byId('reveal-submit'));
    await comeBack({ ...recorded(false), changedByDisplay: 'Dhiraj Rahul', rationale: 'Hide it.', updatedAt: '2026-12-28T03:00:00.000Z' });
    client.getDriveTargetVisibility.mockRejectedValue(new ApiError(503, 'http.503', 'x'));
    await act(async () => answer({ ...recorded(true), rationale: 'Members may see it.', updatedAt: '2026-12-28T02:00:00.000Z' }));
    await waitFor(() => expect(byId('reveal-saved').textContent).toMatch(/a newer decision has been recorded since/));
    expect(byId('reveal-changed-by').textContent).toBe('Dhiraj Rahul');
    expect(isOn('reveal-members')).toBe(false);
  });

  it.each([['a Pariwar with a decision', false], ['the first decision ever', undefined]])(
    '⭐⭐ a colleague`s newer decision is read BETWEEN a lost save and its retry, and the next read fails: it is still said (%s)',
    async (_label, before) => {
      const user = await open(recorded(before));
      client.setDriveTargetVisibility
        .mockRejectedValueOnce(lost())
        .mockResolvedValue({ ...recorded(true), rationale: 'Members may see it.', updatedAt: '2026-12-28T01:00:00.000Z' });
      await save(user);
      await comeBack({ ...recorded(false), changedByDisplay: 'Dhiraj Rahul', rationale: 'Hide it.', updatedAt: '2026-12-28T02:00:00.000Z' });
      client.getDriveTargetVisibility.mockRejectedValue(new ApiError(503, 'http.503', 'x'));
      await again(user, 2);
      await waitFor(() => expect(byId('reveal-saved').textContent).toMatch(/a newer decision has been recorded since/));
      expect(isOn('reveal-members')).toBe(false);
    },
  );

  // Two API machines can write two different clock times (`2026-12-28-706` item 1). A record that was there before the save is older than it.
  it.each([['the first press', false], ['a retry', true]])(
    '⭐⭐ the record held BEFORE the save carries a LATER time (%s): the save is not called "replaced", and the form keeps it',
    async (_label, isRetry) => {
      const user = await open({ ...recorded(false), changedByDisplay: 'Dhiraj Rahul', updatedAt: '2026-12-28T00:05:00.000Z' });
      const mine = { ...recorded(true), rationale: 'Members may see it.', updatedAt: '2026-12-28T00:04:00.000Z' };
      if (isRetry) client.setDriveTargetVisibility.mockRejectedValueOnce(lost());
      client.setDriveTargetVisibility.mockResolvedValue(mine);
      await user.click(byId('reveal-members'));
      await user.type(byId('reveal-rationale'), 'Members may see it.');
      if (isRetry) {
        await user.click(byId('reveal-submit'));
        await screen.findByTestId('drive-target-reveal-error');
      }
      client.getDriveTargetVisibility.mockRejectedValue(new ApiError(503, 'http.503', 'x')); // the read that would put it right
      await user.click(byId('reveal-submit'));
      await waitFor(() => expect(byId('reveal-saved').textContent).toMatch(isRetry ? /^Your change was saved\.$/ : /decision of record/));
      expect(isOn('reveal-members')).toBe(true);
    },
  );

  it('⭐ the fields are closed while a save is on its way: nothing chosen or typed meanwhile can be lost', async () => {
    const user = await open(recorded(false));
    let answer: (row: DriveTargetVisibilityResponse) => void = () => undefined;
    client.setDriveTargetVisibility.mockReturnValue(
      new Promise<DriveTargetVisibilityResponse>((resolveSave) => {
        answer = resolveSave;
      }),
    );
    await user.click(byId('reveal-members'));
    await user.type(byId('reveal-rationale'), 'Members may see it.');
    await user.click(byId('reveal-submit'));
    await waitFor(() => expect(byId('reveal-submit').getAttribute('aria-busy')).toBe('true'));
    await user.click(byId('reveal-public'));
    await user.type(byId('reveal-rationale'), ' More.');
    expect(isOn('reveal-public')).toBe(false);
    expect(byId('reveal-rationale')).toHaveValue('Members may see it.');
    expect(byId('reveal-public').getAttribute('aria-disabled')).toBe('true');

    const mine = { ...recorded(true), rationale: 'Members may see it.' };
    client.getDriveTargetVisibility.mockResolvedValue(mine);
    await act(async () => answer(mine));
    await waitFor(() => expect(byId('reveal-saved').textContent).toMatch(/decision of record/));
    await user.click(byId('reveal-public')); // open again, and the switch itself takes the line away
    expect(isOn('reveal-public')).toBe(true);
    expect(maybe('reveal-saved')).toBeNull();
  });

  it.each([
    ['only its time', { updatedAt: '2026-12-28T02:00:00.000Z' }],
    ['only its reason', { rationale: 'Reaffirmed.' }],
  ])('⭐ a later record that differs from the saved one in %s is a newer decision', async (_label, difference) => {
    const user = await open(recorded(true));
    const mine = { ...recorded(true), rationale: 'Mine.', updatedAt: '2026-12-28T01:00:00.000Z' };
    client.setDriveTargetVisibility.mockResolvedValue(mine);
    client.getDriveTargetVisibility.mockResolvedValue(mine);
    await user.type(byId('reveal-rationale'), 'Mine.');
    await user.click(byId('reveal-submit'));
    await waitFor(() => expect(byId('reveal-saved').textContent).toMatch(/decision of record/));
    await comeBack({ ...mine, changedByDisplay: 'Dhiraj Rahul', ...difference });
    expect(byId('reveal-saved').textContent).toMatch(/a newer decision has been recorded since/);
  });

  it('the members switch takes the "Saved" line away as well', async () => {
    const user = await open(recorded(true));
    client.setDriveTargetVisibility.mockResolvedValue(recorded(true));
    await user.type(byId('reveal-rationale'), 'Reaffirmed.');
    await user.click(byId('reveal-submit'));
    await screen.findByTestId('drive-target-reveal-saved');
    await user.click(byId('reveal-members'));
    expect(maybe('reveal-saved')).toBeNull();
  });

  it('⭐⭐ a newer decision with OTHER switches keeps the line: a form nobody is editing has not been edited', async () => {
    const user = await open(recorded(false));
    const mine = { ...recorded(true), rationale: 'Members may see it.', updatedAt: '2026-12-28T01:00:00.000Z' };
    client.setDriveTargetVisibility.mockResolvedValue(mine);
    client.getDriveTargetVisibility.mockResolvedValue(mine);
    await user.click(byId('reveal-members'));
    await user.type(byId('reveal-rationale'), 'Members may see it.');
    await user.click(byId('reveal-submit'));
    await waitFor(() => expect(byId('reveal-saved').textContent).toMatch(/decision of record/));
    await comeBack({ ...recorded(false), changedByDisplay: 'Dhiraj Rahul', rationale: 'Hide it.', updatedAt: '2026-12-28T02:00:00.000Z' });
    await waitFor(() => expect(isOn('reveal-members')).toBe(false));
    expect(byId('reveal-saved').textContent).toMatch(/a newer decision has been recorded since/);
    await user.type(byId('reveal-rationale'), 'x'); // a real edit does take it away
    expect(maybe('reveal-saved')).toBeNull();
  });

  it('⭐ …and when the first save IS still the decision, the retry says so once it has been read', async () => {
    const user = await open(recorded(false));
    const mine = { ...recorded(true), rationale: 'Members may see it.', updatedAt: '2026-12-28T01:00:00.000Z' };
    client.setDriveTargetVisibility.mockRejectedValueOnce(lost()).mockResolvedValue(mine);
    await save(user);
    client.getDriveTargetVisibility.mockResolvedValue(mine);
    await again(user, 2);
    await waitFor(() => expect(byId('reveal-saved').textContent).toBe('Saved. This is now the reveal decision of record.'));
    expect(isOn('reveal-members')).toBe(true);
  });

  it('⭐⭐ "of record" goes when a LATER read shows a newer decision', async () => {
    const user = await open(recorded(false));
    const mine = { ...recorded(true), rationale: 'Members may see it.', updatedAt: '2026-12-28T01:00:00.000Z' };
    client.setDriveTargetVisibility.mockResolvedValue(mine);
    client.getDriveTargetVisibility.mockResolvedValue(mine);
    await user.click(byId('reveal-members'));
    await user.type(byId('reveal-rationale'), 'Members may see it.');
    await user.click(byId('reveal-submit'));
    await waitFor(() => expect(byId('reveal-saved').textContent).toMatch(/decision of record/));
    // The same switches, by somebody else: only the time and the reason tell the two apart.
    await comeBack({ ...mine, changedByDisplay: 'Dhiraj Rahul', rationale: 'Reaffirmed.', updatedAt: '2026-12-28T02:00:00.000Z' });
    expect(byId('reveal-saved').textContent).toMatch(/a newer decision has been recorded since/);
  });

  it('⭐⭐ a REFUSED save hides nothing: a colleague who then saves those very switches is named', async () => {
    const user = await open(recorded(false));
    client.setDriveTargetVisibility.mockRejectedValue(new ApiError(409, 'admin.display_name_missing', 'x'));
    await save(user);
    await user.click(byId('reveal-public')); // a further edit, so that the choices differ from what the colleague saves
    await comeBack({ ...recorded(true), changedByDisplay: 'Dhiraj Rahul', rationale: 'Members may see it.' });
    expect(byId('reveal-changed-under-edit').textContent).toBe(WORDS.changed('Dhiraj Rahul'));
  });

  it('⭐⭐ after a LOST answer too: the same switches, saved by a colleague, carry the colleague`s name', async () => {
    const user = await open(recorded(false));
    client.setDriveTargetVisibility.mockRejectedValue(lost());
    await save(user);
    await user.click(byId('reveal-public'));
    await comeBack({ ...recorded(true), changedByDisplay: 'Dhiraj Rahul', rationale: 'A colleague`s own reason.' });
    expect(byId('reveal-changed-under-edit').textContent).toBe(WORDS.changed('Dhiraj Rahul'));
  });
});

// A live region that is added to the page together with its words is often not read out. jsdom cannot hear: what is pinned is that the
// SAME element was there, empty of these words, before they arrived.
describe('DriveTargetPage — what arrives later is announced', () => {
  it('⭐⭐ the 403 sentence arrives in the region that was there while the page was loading', async () => {
    let refuse: (error: unknown) => void = () => undefined;
    client.getDriveTargetVisibility.mockReturnValue(
      new Promise((_resolve, reject) => {
        refuse = reject;
      }),
    );
    renderWithClient(<DriveTargetPage pariwarId={PARIWAR} />);
    const region = byId('page-status');
    expect(region.getAttribute('role')).toBe('status');
    expect(region.contains(byId('reveal-loading'))).toBe(true);
    await act(async () => refuse(new ApiError(403, 'rbac.permission_denied', 'Forbidden')));
    expect(region.contains(await screen.findByTestId('drive-target-reveal-not-held'))).toBe(true);
    expect(byId('page-status')).toBe(region);
    expect(region.textContent).toBe(WORDS.notHeld);
  });

  it('⭐⭐ so do "The saved switches have changed…" and "Saved"', async () => {
    const user = await open(recorded(false));
    const edit = byId('edit-status');
    const save = byId('save-status');
    for (const region of [edit, save, byId('page-status')]) {
      expect(region.getAttribute('role')).toBe('status');
      expect(region.textContent).toBe('');
    }
    await user.type(byId('reveal-rationale'), 'My reason.');
    await comeBack({ ...recorded(true, true), changedByDisplay: 'Dhiraj Rahul' });
    expect(edit.textContent).toBe(WORDS.changed('Dhiraj Rahul'));
    expect(edit.isConnected).toBe(true);

    client.setDriveTargetVisibility.mockResolvedValue(recorded(false));
    client.getDriveTargetVisibility.mockResolvedValue(recorded(false));
    await user.click(byId('reveal-submit'));
    await waitFor(() => expect(save.textContent).toMatch(/^Saved\./));
    expect(save.isConnected).toBe(true);
  });
});
