// Story 6.39d (Task 5.4; AC5; T7, T8, T8a, T10 — `2026-12-29-718` item 4) — the form for a payment reference the family gives: its words, the request id across an edit
// and a retry, a double press, a lost answer, each refusal, and where the focus is after each.

import { RENEWAL_REFERENCE_REFUSAL_REASONS, RenewalReferenceRequest } from '@twt/contracts';
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const postRenewalReference = vi.fn();
vi.mock('../src/api/client.js', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  postRenewalReference: (p: string, c: string, b: unknown) => postRenewalReference(p, c, b),
}));
const { ApiError } = await import('../src/api/client.js');
const { claimsUnderCorrectionKey, feeBankDatesKey, lapseCaseKey, membershipCheckKey } = await import('../src/api/hooks.js');
const { RenewalReferenceForm, renewalReferenceErrorWords, renewalReferenceEn: t } = await import('../src/modules/renewal-reference/index.js');

const PARIWAR = '44444444-4444-4444-8444-444444444444';
const CLAIM = 'c1000000-0000-4000-8000-000000000001';
const CHECK = 'e1000000-0000-4000-8000-000000000001';
const SAVED = { claim_case_id: CLAIM, entered_on: '2026-06-20', new_entry: true, next: 'bank_check' };

let client: QueryClient;
const ui = (canEnter = true, check: string | null = CHECK) => (
  <QueryClientProvider client={client}>
    <RenewalReferenceForm pariwarId={PARIWAR} claimCaseId={CLAIM} membershipCheckId={check} canEnter={canEnter} />
  </QueryClientProvider>
);
const input = () => screen.getByTestId('renewal-reference-input');
const type = (value: string) => fireEvent.change(input(), { target: { value } });
const press = () => fireEvent.click(screen.getByTestId('renewal-reference-submit'));
const sent = (n: number) => postRenewalReference.mock.calls[n]![2] as RenewalReferenceRequest;

beforeEach(() => {
  cleanup();
  postRenewalReference.mockReset();
  client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
});

describe('Story 6.39d — the payment reference from the family', () => {
  it('T7, T8, T8a, T10 — the words, one by one', () => {
    expect([t.help, t.label, t.submit]).toEqual([
      'If the family says the yearly fee was paid before the death, enter the payment reference they give.',
      'Payment reference from the family',
      'Save the reference',
    ]);
    expect(t.saved).toEqual({
      bank_check: "Saved. The finance officer can now look for it on the Trust's bank statement.",
      send_back: "Saved. Now send the membership check back, so that the finance officer can look for it on the Trust's bank statement.",
    });
    const words = (code: string, details?: unknown) => renewalReferenceErrorWords(new ApiError(409, `renewal_reference.${code}`, 'x', details));
    expect(words('used_by_another_member')).toBe('This payment reference is already on record for another member. Check it with the family.');
    expect(words('not_held')).toBe('This claim is no longer held on a lapse. Reload the page.');
    expect(words('already_counted', { entered_on: '2025-01-10' })).toBe(
      'This payment reference was already entered for this member on 2025-01-10, before the lapse, so it is already counted. Check the reference with the family.',
    );
    expect(words('id_conflict')).toBe('This form was already used for another reference. Reload the page and enter it again.');
    expect(t.shape).toBe('A payment reference is 12 digits, or 16 or 22 letters and digits.');
    // `-724` — the form's own two sentences.
    expect(words('concurrent')).toBe("The reference was not saved: the member's record changed at the same moment. Press “Save the reference” again.");
    expect(renewalReferenceErrorWords(new ApiError(403, 'authz.forbidden', 'x'))).toBe('You do not have permission to save a payment reference on this claim.');
    // T7, as drawn.
    render(ui());
    expect(screen.getByTestId('renewal-reference').textContent).toContain(t.help);
    expect(screen.getByLabelText(t.label)).toBe(input());
    expect(screen.getByRole('button').textContent).toBe(t.submit);
  });

  it('every refusal of the contract has a sentence: ⛔ a code, ⛔ the "it may have been stored" line for an answer that says it was not', () => {
    for (const reason of RENEWAL_REFERENCE_REFUSAL_REASONS) {
      const text = renewalReferenceErrorWords(new ApiError(409, `renewal_reference.${reason}`, 'x', { entered_on: '2025-01-10' }));
      expect(text, reason).not.toBe(t.lost);
      expect(text, reason).not.toMatch(/renewal_reference|undefined|\{/);
    }
    expect(renewalReferenceErrorWords(new ApiError(401, 'auth.session_required', 'x'))).toBe(t.sessionExpired);
    expect(renewalReferenceErrorWords(new ApiError(403, 'authz.forbidden', 'x'))).toBe(t.forbidden);
    expect(renewalReferenceErrorWords(new ApiError(500, 'internal', 'x'))).toBe(t.lost);
    expect(renewalReferenceErrorWords(new TypeError('network'))).toBe(t.lost);
  });

  it('⛔ a form when the lapse does not hold the claim, or no check is recorded', () => {
    const { rerender } = render(ui(false));
    expect(screen.queryByTestId('renewal-reference')).toBeNull();
    rerender(ui(true, null));
    expect(screen.queryByTestId('renewal-reference')).toBeNull();
    rerender(ui());
    expect(screen.getByLabelText(t.label)).toBe(input());
  });

  it('a number that is no payment number is said before anything is sent; the field is marked; typing takes the line away', () => {
    render(ui());
    for (const wrong of ['', '98765432109']) {
      type(wrong);
      press();
      expect(screen.getByRole('alert').textContent).toBe(t.shape);
      expect(input()).toHaveAttribute('aria-invalid', 'true');
    }
    type('1');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(postRenewalReference).not.toHaveBeenCalled();
  });

  it('⭐ saved: the words, the field empty, the focus on the line; the check and the case are read again; the next reference is a NEW request', async () => {
    postRenewalReference.mockResolvedValue(SAVED);
    const read = vi.spyOn(client, 'invalidateQueries');
    render(ui());
    type('123456789012');
    press();
    const line = await screen.findByTestId('renewal-reference-saved');
    expect(line).toHaveAttribute('role', 'status');
    expect(line.textContent).toBe(t.saved.bank_check);
    expect(document.activeElement).toBe(line);
    expect(input()).toHaveValue('');
    expect(RenewalReferenceRequest.safeParse(sent(0)).success).toBe(true);
    for (const queryKey of [membershipCheckKey(PARIWAR, CLAIM), lapseCaseKey(PARIWAR, CLAIM), feeBankDatesKey(PARIWAR), claimsUnderCorrectionKey(PARIWAR)]) {
      expect(read).toHaveBeenCalledWith({ queryKey });
    }
    // The typed number is ⛔ left in the mutation cache once the line is shown.
    await waitFor(() => expect(JSON.stringify(client.getMutationCache().getAll().map((m) => m.state.variables ?? null))).not.toContain('123456789012'));
    type('210987654321');
    press();
    await waitFor(() => expect(postRenewalReference).toHaveBeenCalledTimes(2));
    expect(sent(1).request_id).not.toBe(sent(0).request_id);
    // The SECOND saved line takes the focus too.
    const again = await screen.findByTestId('renewal-reference-saved');
    await waitFor(() => expect(document.activeElement).toBe(again));
  });

  it('⭐ two presses in one moment send ONE request; the button and the field keep the focus while it is on its way (⛔ `disabled`)', async () => {
    let answer: (v: unknown) => void = () => undefined;
    postRenewalReference.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    render(ui());
    type('123456789012');
    screen.getByTestId('renewal-reference-submit').focus();
    press();
    press();
    await waitFor(() => expect(screen.getByTestId('renewal-reference-submit')).toHaveAttribute('aria-disabled', 'true'));
    press();
    expect(postRenewalReference).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('renewal-reference-submit')).not.toBeDisabled();
    expect(input()).toHaveAttribute('readonly');
    expect(document.activeElement).toBe(screen.getByTestId('renewal-reference-submit'));
    answer(SAVED);
    await screen.findByTestId('renewal-reference-saved');
  });

  it('⭐ a LOST answer: the line says to look; pressing again sends the SAME request id; an EDIT makes a new one', async () => {
    postRenewalReference.mockRejectedValueOnce(new TypeError('network')).mockRejectedValueOnce(new ApiError(503, 'x', 'x')).mockResolvedValue(SAVED);
    const read = vi.spyOn(client, 'invalidateQueries');
    render(ui());
    type('123456789012');
    press();
    expect((await screen.findByTestId('renewal-reference-refused')).textContent).toBe(t.lost);
    expect(read).toHaveBeenCalled(); // it may have been stored
    // With the form still open the focus is ⛔ moved, and a lost answer says nothing against the number.
    expect(document.activeElement).not.toBe(screen.getByTestId('renewal-reference-refused'));
    expect(input()).not.toHaveAttribute('aria-invalid');
    expect(input()).toHaveValue('123456789012');
    press();
    await waitFor(() => expect(postRenewalReference).toHaveBeenCalledTimes(2));
    await screen.findByTestId('renewal-reference-refused');
    expect(sent(1).request_id).toBe(sent(0).request_id);
    type('123456789013');
    press();
    await screen.findByTestId('renewal-reference-saved');
    expect(sent(2).request_id).not.toBe(sent(0).request_id);
  });

  it('⭐ refused as no longer held: the page is read again, the form goes, and its sentence STAYS and takes the focus; a refusal to correct reads nothing and keeps the form', async () => {
    postRenewalReference.mockRejectedValueOnce(new ApiError(409, 'renewal_reference.used_by_another_member', 'x')).mockRejectedValueOnce(new ApiError(409, 'renewal_reference.not_held', 'x'));
    const read = vi.spyOn(client, 'invalidateQueries');
    const { rerender } = render(ui());
    type('123456789012');
    press();
    expect((await screen.findByRole('alert')).textContent).toBe(t.refused.used_by_another_member);
    expect(input()).toHaveAttribute('aria-invalid', 'true');
    expect(input().getAttribute('aria-describedby')!.split(' ')).toContain(screen.getByRole('alert').id);
    // A refused number is ⛔ left in the mutation cache either.
    await waitFor(() => expect(JSON.stringify(client.getMutationCache().getAll().map((m) => m.state.variables ?? null))).not.toContain('123456789012'));
    expect(read).not.toHaveBeenCalled();
    expect(input()).toHaveValue('123456789012');
    press();
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(t.refused.not_held));
    expect(input()).not.toHaveAttribute('aria-invalid'); // about the claim, ⛔ the number
    expect(read).toHaveBeenCalled();
    rerender(ui(false)); // what the reload brings
    expect(screen.queryByTestId('renewal-reference-input')).toBeNull();
    expect(screen.getByRole('alert').textContent).toBe(t.refused.not_held);
    expect(document.activeElement).toBe(screen.getByRole('alert'));
  });

  it('⭐ a "saved" line goes with its form — ⛔ left asking for an act already done, ⛔ back when the form is', async () => {
    postRenewalReference.mockResolvedValue({ ...SAVED, next: 'send_back' });
    const { rerender } = render(ui());
    type('123456789012');
    press();
    await screen.findByTestId('renewal-reference-saved');
    rerender(ui(false)); // the check was sent back
    expect(screen.queryByTestId('renewal-reference-saved')).toBeNull();
    rerender(ui());
    expect(screen.queryByTestId('renewal-reference-saved')).toBeNull();
    expect(input()).toBeInTheDocument();
  });

  it('⭐ offline, the press is tried and SAID, ⛔ held in silence and sent later', async () => {
    onlineManager.setOnline(false);
    try {
      postRenewalReference.mockRejectedValue(new TypeError('network'));
      render(ui());
      type('123456789012');
      press();
      expect((await screen.findByTestId('renewal-reference-refused')).textContent).toBe(t.lost);
      expect(postRenewalReference).toHaveBeenCalledTimes(1);
    } finally {
      onlineManager.setOnline(true);
    }
  });

  it.each(['check_changed', 'concurrent', 'not_found', 'not_held'])('a `%s` refusal reads the check, the case, the list and the queue again', async (code) => {
    postRenewalReference.mockRejectedValueOnce(new ApiError(409, `renewal_reference.${code}`, 'x'));
    const read = vi.spyOn(client, 'invalidateQueries');
    render(ui());
    type('123456789012');
    press();
    await screen.findByTestId('renewal-reference-refused');
    for (const queryKey of [membershipCheckKey(PARIWAR, CLAIM), lapseCaseKey(PARIWAR, CLAIM), feeBankDatesKey(PARIWAR), claimsUnderCorrectionKey(PARIWAR)]) {
      expect(read).toHaveBeenCalledWith({ queryKey });
    }
  });

  it.each([
    ['renewal_reference.already_counted', 409],
    ['validation', 400],
  ])('a `%s` answer is about the NUMBER: the field is marked invalid', async (code, status) => {
    postRenewalReference.mockRejectedValueOnce(new ApiError(status, code, 'x', { entered_on: '2025-01-10' }));
    render(ui());
    type('123456789012');
    press();
    await screen.findByTestId('renewal-reference-refused');
    expect(input()).toHaveAttribute('aria-invalid', 'true');
  });

  it('⭐ a line takes the focus ONCE: a later reload that takes the form away again does ⛔ pull the focus back', async () => {
    postRenewalReference.mockRejectedValueOnce(new ApiError(409, 'renewal_reference.not_held', 'x'));
    const { rerender } = render(ui());
    type('123456789012');
    press();
    const line = await screen.findByTestId('renewal-reference-refused');
    rerender(ui(false));
    await waitFor(() => expect(document.activeElement).toBe(line));
    rerender(ui());
    input().focus();
    rerender(ui(false));
    expect(screen.getByTestId('renewal-reference-refused')).toBe(line); // the same line, still there
    expect(document.activeElement).not.toBe(line);
  });
});
