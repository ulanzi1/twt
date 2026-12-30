// Story 7.17 — staff at work on a file the system could not read, over real HTTP.

import { randomUUID } from 'node:crypto';

import type { Payment } from '@twt/bank-parsers/tests/support/files.js';
import type { SendStatementListRequest, StatementListLine } from '@twt/contracts';
import { expect } from 'vitest';

import type { InjectResult, TestApp } from '../_setup.js';
import type { FakeWebAuthnProvider } from '../_webauthn-fake.js';
import { staffClient } from './_staff.js';

/**
 * One member of staff, signed in. Before each act they confirm with a code for THAT kind of act, as the page asks them to: a session holds one at a time.
 * ⛔ Two sign-ins at once: each reads the LAST code that was sent.
 */
export async function officeWorker(app: TestApp, webauthn: FakeWebAuthnProvider, pariwarId: string, role: string, displayName: string | undefined) {
  let confirmedFor = 'statement_file_open';
  const client = await staffClient(app, webauthn, { pariwarId, role, actionContext: confirmedFor, ...(displayName === undefined ? {} : { displayName }) });
  const confirm = async (actionContext: string): Promise<void> => {
    if (confirmedFor === actionContext) return;
    expect((await client.inject({ method: 'POST', url: '/api/v1/auth/step-up/request', payload: { actionContext } })).statusCode).toBe(200);
    expect((await client.inject({ method: 'POST', url: '/api/v1/auth/step-up/verify', payload: { otp: app.adminStepUpDelivery.last?.code as string } })).statusCode).toBe(200);
    confirmedFor = actionContext;
  };
  const at = (id: string, path: string): string => `/api/v1/p/${pariwarId}/admin/reconciliation/statements/${id}/${path}`;
  const post = async (context: string, id: string, path: string, payload?: unknown) => {
    await confirm(context);
    return client.inject({ method: 'POST', url: at(id, path), ...(payload === undefined ? {} : { payload: payload as Record<string, unknown> }) });
  };
  return {
    client,
    confirm,
    open: (id: string) => post('statement_file_open', id, 'open', {}), // as the page sends it
    send: (id: string, body: Partial<SendStatementListRequest>) => post('statement_hand_reading', id, 'transcriptions', { transcription_id: randomUUID(), lines: [], covers: null, no_deposits: body.lines === undefined || body.lines.length === 0, second_person: false, ...body }),
    list: (id: string, counted?: number) => client.inject({ method: 'GET', url: at(id, `transcription${counted === undefined ? '' : `?deposits_counted=${String(counted)}`}`) }),
    accept: (id: string, version: string, payload: Record<string, unknown> = {}) => post('statement_hand_check', id, `transcriptions/${version}/accept`, payload),
    sendBack: (id: string, version: string, reason = 'line_wrong') => post('statement_hand_check', id, `transcriptions/${version}/send-back`, { reason }),
    closeRequest: (id: string, payload: Record<string, unknown>) => post('statement_request_close', id, 'close-request', payload),
    withdraw: (id: string, reason = 'other_drive') => post('statement_withdraw', id, 'withdraw', { reason_code: reason }),
    withdrawal: (id: string) => client.inject({ method: 'GET', url: at(id, 'withdrawal') }),
    queue: () => client.inject({ method: 'GET', url: `/api/v1/p/${pariwarId}/admin/reconciliation-review/queue?limit=200` }),
    drives: () => client.inject({ method: 'GET', url: `/api/v1/p/${pariwarId}/admin/reconciliation/drives` }),
    caseOf: (caseKey: string) => client.inject({ method: 'GET', url: `/api/v1/p/${pariwarId}/admin/reconciliation-review/cases/${encodeURIComponent(caseKey)}` }),
    reverse: async (caseKey: string, confirmedEventId: string) => {
      await confirm('reconciliation_review_reverse');
      return client.inject({ method: 'POST', url: `/api/v1/p/${pariwarId}/admin/reconciliation-review/cases/${encodeURIComponent(caseKey)}/reverse`, payload: { reason_code: 'confirmed_in_error', rationale: 'Confirmed on another family’s statement', reversed_confirmed_event_id: confirmedEventId } });
    },
    confirmOn: async (caseKey: string, entryId: string) => {
      await confirm('reconciliation_review_confirm');
      return client.inject({ method: 'POST', url: `/api/v1/p/${pariwarId}/admin/reconciliation-review/cases/${encodeURIComponent(caseKey)}/confirm`, payload: { reason_code: 'statement_matched_manually', bank_statement_entry_id: entryId } });
    },
    reject: async (caseKey: string) => {
      await confirm('reconciliation_review_reject');
      return client.inject({ method: 'POST', url: `/api/v1/p/${pariwarId}/admin/reconciliation-review/cases/${encodeURIComponent(caseKey)}/reject`, payload: { reason_code: 'no_statement_entry', rationale: 'No payment with this number in the bank’s statement' } });
    },
  };
}
export type OfficeWorker = Awaited<ReturnType<typeof officeWorker>>;

/** The status, and the outcome or the error's code. */
export const said = (res: InjectResult): string => {
  const body = res.json<{ outcome?: string; state?: string; error?: { code: string } }>();
  return `${String(res.statusCode)} ${body.outcome ?? body.state ?? body.error?.code.replace('reconciliation.', '') ?? ''}`.trim();
};

/** The deposits of these payments that are dated `day`, as a program would list them. */
export const listOf = (payments: readonly Payment[], day: string): StatementListLine[] =>
  payments.filter((p) => p.amount > 0 && p.date === day).map((p) => ({ date: p.date, amount_paise: Math.round(p.amount * 100), payment_number: /\d{12}/.exec(p.text)?.[0] ?? null }));
