// The Bank statements page's list — Story 7.14 (AC1, AC2, AC4; DL1, DL2), Story 7.16 (AC8).
//
//   · The helpline ADDS a statement: which of the family's two accounts it is from (Story 7.18), the file, then a confirm step that
//     NAMES the person, the drive and the account. Which files are taken is the SERVER's to say, from their bytes. They cannot take a file back
//     from a wrong drive themselves: a reviewer must, so the confirm step names who.
//   · A reviewer SETS ASIDE a statement that cannot be read: a reason, and the consequence in words. ⛔ Undo.
//   · A reviewer WITHDRAWS one that should not be in this drive, or whose list has a wrong line (`WithdrawStatement.tsx`). ⛔ Undo.
//   Each button shows only to those who may use it (`canUpload`, `canSetAside`, `canWithdraw`); each route checks its own key.
//   · A 403 `auth.step_up_required` HOLDS the write and the shared `StepUpPanel` re-sends the SAME file or reason.
//   · ONE form open at a time. While a write is in flight or held, the form is locked, no other opens, and the list on screen is FROZEN: a
//     reload in that time could unmount the form and take the write's answer with it.
//   · ONE outcome line, above the list and focused: any answer closes the form, because the list is reloaded with it.
//   · A reload that takes an IDLE form's row away (the drive verified, the file no longer failed) closes the form and SAYS so.
//   ⛔ Colour alone: every state is WORDS.

import { Link, useNavigate } from '@tanstack/react-router';
import {
  STATEMENT_SET_ASIDE_REASON_CODES,
  type BankStatementUploadResponse,
  type DriveStatement,
  type StatementDrive,
  type StatementSetAsideReasonCode,
} from '@twt/contracts';
import { useEffect, useRef, useState, type ReactElement } from 'react';

import { ApiError } from '../../api/client.js';
import { useAddStatement, useSetStatementAside } from '../../api/hooks.js';
import { needsStepUp } from '../workplaces/StepUpPanel.js';
import { isAlreadySetAside, setAsideOutcome, uploadOutcome } from './errors.js';
import { bankStatementsEn as t, fill } from './i18n-en.js';
import { handReadingWords } from './StatementFile.js';
import { accountOf, accountWords, askWords, day, dayOnly, fmt, nameOf } from './words.js';
import { WithdrawForm, isWithdrawable } from './WithdrawStatement.js';
import { Held, useWrite, type FormProps, type OnOutcome } from './write-state.js';

type Open = { readonly kind: 'add'; readonly poolId: string } | { readonly kind: 'set-aside' | 'withdraw'; readonly statementId: string } | null;
interface Notice {
  readonly kind: 'done' | 'refused';
  readonly text: string;
  /** Bumped per notice, so the same words a second time are announced again. */
  readonly seq: number;
}

/** What the file window offers first. ⛔ A check: a phone's file may have any name, and the server decides from the bytes. */
const STATEMENT_FILES = '.xlsx,.xls,.csv,.txt,.pdf,text/csv,text/plain,application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

function AddStatementForm({ pariwarId, drive, onClose, onOutcome, onBusyChange }: FormProps): ReactElement {
  const add = useAddStatement(pariwarId);
  const navigate = useNavigate();
  const write = useWrite(onBusyChange);
  const { accounts } = drive;
  const asksAccount = accounts.length > 1;
  const [rank, setRank] = useState<1 | 2 | null>(null);
  /** What the confirm step names: the account, or the ONLY bank, which nobody was asked for. */
  const from = asksAccount ? (accounts.find((a) => a.account_rank === rank)?.label ?? '') : (drive.banks[0] ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [prompt, setPrompt] = useState<{ field: 'account' | 'file'; text: string } | null>(null);
  const accountRef = useRef<HTMLSelectElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
    else (accountRef.current ?? fileRef.current)?.focus();
  }, [confirming]);

  const next = (): void => {
    if (asksAccount && from === '') return setPrompt({ field: 'account', text: t.add.prompts.account });
    if (file === null) return setPrompt({ field: 'file', text: t.add.prompts.file });
    setPrompt(null);
    setConfirming(true);
  };
  const send = (chosen: File): void => {
    write.setSending(true);
    add.mutate(
      // ⭐ Also the ONLY bank, which nobody was asked for: it stands in the sentence that was confirmed. If the claim has another by now, the server refuses.
      // ⛔ An account goes by its rank, never by its label: that may hold its number, and an address ends up in logs.
      { claimCaseId: drive.claim_case_id, from: asksAccount && rank !== null ? { accountRank: rank } : { bankName: from === '' ? null : from }, file: chosen },
      {
        onSuccess: (res: BankStatementUploadResponse) => {
          write.setSending(false);
          if (res.outcome === 'parsed') {
            onOutcome('done', fill(t.add.parsed, { read: String(res.summary.rows_parsed), skipped: String(res.summary.rows_rejected) }));
          } else {
            onOutcome('refused', t.add.fallback); // ⛔ the family's "we will read it for you": staff are the ones who read it
          }
        },
        onError: (err) => {
          write.setSending(false);
          if (needsStepUp(err)) {
            write.setPending({ owner: 'add', target: drive.pool_id, id: Date.now(), label: t.add.submit, retry: () => send(chosen) });
            return;
          }
          if (err instanceof ApiError && err.status === 401) void navigate({ to: '/login' });
          onOutcome('refused', uploadOutcome(err).text);
        },
      },
    );
  };

  const promptId = `add-statement-prompt-${drive.pool_id}`;
  const invalid = (f: 'account' | 'file') => (prompt?.field === f ? { 'aria-invalid': true as const, 'aria-describedby': promptId } : {});
  return (
    <div className="flex flex-col gap-2 rounded border p-3" role="group" aria-labelledby={`drive-${drive.pool_id}`} data-testid="add-statement-form">
      <fieldset disabled={write.busy} aria-busy={write.sending || undefined} className="flex flex-col gap-2">
        {/* Kept mounted behind the confirm step: a file input that unmounts loses its file. */}
        <div hidden={confirming} className={confirming ? '' : 'flex flex-col gap-2'}>
          {asksAccount ? (
            <label className="flex flex-col text-sm">
              {t.add.account}
              <select
                ref={accountRef}
                className="w-fit rounded border p-1"
                value={rank ?? ''}
                onChange={(e) => {
                  setPrompt(null);
                  setRank(accounts.find((a) => String(a.account_rank) === e.target.value)?.account_rank ?? null);
                }}
                data-testid="add-statement-account"
                {...invalid('account')}
              >
                <option value="">{t.add.choose}</option>
                {accounts.map((a) => (
                  <option key={a.account_rank} value={a.account_rank}>
                    {a.label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="flex flex-col text-sm">
            {t.add.file}
            <input
              ref={fileRef}
              type="file"
              accept={STATEMENT_FILES}
              onChange={(e) => {
                setPrompt(null);
                setFile(e.target.files?.[0] ?? null);
              }}
              data-testid="add-statement-file"
              {...invalid('file')}
            />
          </label>
          {prompt !== null ? (
            <p key={prompt.text} id={promptId} role="alert" className="text-sm" data-testid="add-statement-prompt">
              {prompt.text}
            </p>
          ) : null}
          <div className="flex gap-3">
            <button type="button" className="rounded border px-3 py-1 text-sm" onClick={next} data-testid="add-statement-next">
              {t.add.next}
            </button>
            <button type="button" className="text-sm underline" onClick={onClose}>
              {t.close}
            </button>
          </div>
        </div>
        {confirming && file !== null ? (
          <>
            <p ref={confirmRef} tabIndex={-1} className="text-sm font-medium" data-testid="add-statement-confirm">
              {fill(from === '' ? t.add.confirmNoBank : t.add.confirm, { name: nameOf(drive), drive: drive.pool_canonical_identifier, bank: from })}
            </p>
            <p className="text-sm">{file.name}</p>
            <div className="flex gap-3">
              <button
                ref={write.submitRef}
                type="button"
                className="rounded bg-accent px-3 py-1 text-sm font-semibold text-white"
                onClick={() => send(file)}
                data-testid="add-statement-submit"
              >
                {t.add.submit}
              </button>
              <button type="button" className="text-sm underline" onClick={() => setConfirming(false)}>
                {t.back}
              </button>
            </div>
          </>
        ) : null}
      </fieldset>
      {write.sending ? <p role="status">{t.add.sending}</p> : null}
      <Held write={write} context="claim_file" />
    </div>
  );
}

function SetAsideForm({ pariwarId, drive, statement, onClose, onOutcome, onBusyChange }: FormProps & { readonly statement: DriveStatement }): ReactElement {
  const act = useSetStatementAside(pariwarId);
  const navigate = useNavigate();
  const write = useWrite(onBusyChange);
  const [reason, setReason] = useState<StatementSetAsideReasonCode | null>(null);
  const [prompted, setPrompted] = useState(false);
  const firstRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    firstRef.current?.focus();
  }, []);
  const id = statement.statement_event_id;
  const send = (chosen: StatementSetAsideReasonCode): void => {
    write.setSending(true);
    act.mutate(
      { statementEventId: id, reasonCode: chosen },
      {
        onSuccess: () => {
          write.setSending(false);
          onOutcome('done', t.setAside.done);
        },
        onError: (err) => {
          write.setSending(false);
          if (needsStepUp(err)) {
            write.setPending({ owner: 'set-aside', target: id, id: Date.now(), label: t.setAside.submit, retry: () => send(chosen) });
            return;
          }
          if (err instanceof ApiError && err.status === 401) void navigate({ to: '/login' });
          if (isAlreadySetAside(err)) onOutcome('done', t.setAside.done);
          else onOutcome('refused', setAsideOutcome(err).text);
        },
      },
    );
  };
  const promptId = `set-aside-prompt-${id}`;
  return (
    <div className="flex flex-col gap-2 rounded border p-3" role="group" aria-labelledby={`statement-${id}`} data-testid="set-aside-form">
      <fieldset disabled={write.busy} aria-busy={write.sending || undefined} className="flex flex-col gap-2">
        <fieldset className="flex flex-col gap-1" role="radiogroup" {...(prompted ? { 'aria-invalid': true, 'aria-describedby': promptId } : {})}>
          <legend className="text-sm">{t.setAside.legend}</legend>
          {STATEMENT_SET_ASIDE_REASON_CODES.map((code, i) => (
            <label key={code} className="flex items-center gap-2 text-sm">
              <input
                ref={i === 0 ? firstRef : undefined}
                type="radio"
                name={`set-aside-${id}`}
                checked={reason === code}
                onChange={() => {
                  setPrompted(false);
                  setReason(code);
                }}
                data-testid={`set-aside-reason-${code}`}
              />
              {t.setAside.reasons[code]}
            </label>
          ))}
        </fieldset>
        <p id={`set-aside-consequence-${id}`} className="text-sm font-medium" data-testid="set-aside-consequence">
          {t.setAside.confirm}
        </p>
        {prompted ? (
          <p id={promptId} role="alert" className="text-sm">
            {t.setAside.prompt}
          </p>
        ) : null}
        <div className="flex gap-3">
          <button
            ref={write.submitRef}
            type="button"
            className="rounded bg-accent px-3 py-1 text-sm font-semibold text-white"
            aria-describedby={`set-aside-consequence-${id}`}
            onClick={() => (reason === null ? setPrompted(true) : send(reason))}
            data-testid="set-aside-submit"
          >
            {t.setAside.submit}
          </button>
          <button type="button" className="text-sm underline" onClick={onClose}>
            {t.close}
          </button>
        </div>
      </fieldset>
      <Held write={write} context="statement_set_aside" />
      <span className="sr-only">{fill(t.drive, { name: nameOf(drive), drive: drive.pool_canonical_identifier })}</span>
    </div>
  );
}

/** What happened to a statement, beyond its status word. */
function detailOf(s: DriveStatement): string | null {
  // FIRST: one read from a list would otherwise still show its deposits, and not who withdrew it.
  if (s.withdrawn !== null) return fill(t.withdrawnBy, { reason: t.withdraw.reasons[s.withdrawn.reason_code], date: fmt(s.withdrawn.at), who: s.withdrawn.by ?? t.someone });
  if (s.hand_reading !== null) return handReadingWords(s).join(' ');
  if (s.closed_by_staff !== null) {
    return fill(t.closedBy, { reason: t.handReading.close.reasons[s.closed_by_staff.reason_code], date: fmt(s.closed_by_staff.at), who: s.closed_by_staff.by ?? t.someone });
  }
  if (s.from_list !== null) return fill(s.rows_read === 1 ? t.fromListOne : t.fromList, { count: String(s.rows_read), from: dayOnly(s.from_list.from), to: dayOnly(s.from_list.to) });
  if (s.set_aside !== null) {
    return fill(t.setAsideBy, { reason: t.setAside.reasons[s.set_aside.reason_code], date: fmt(s.set_aside.at), who: s.set_aside.by ?? t.someone });
  }
  if (s.failures !== null) {
    return s.status === 'failed'
      ? fill(t.failedTwice, { first: day(s.failures.first_at), last: day(s.failures.last_at) })
      : fill(t.failedOnce, { first: day(s.failures.first_at) });
  }
  return s.status === 'read' ? fill(t.rows, { count: String(s.rows_read) }) : null;
}

/** W7: the days a statement covers. One read from a list says them already. */
function coversOf(s: DriveStatement): string | null {
  if (s.covers === null || s.from_list !== null || s.withdrawn !== null) return null;
  return fill(s.covers.printed === false ? t.coversByLines : t.covers, { from: dayOnly(s.covers.from), to: dayOnly(s.covers.to) });
}

/**
 * What a drive's statements lack. Where BOTH of the family's accounts are needed, one line for each, and whom to phone; where one statement is enough and the
 * family is asked for it (`2026-12-31-758`), the line of that account alone. The drive's own line then says only that a file cannot be read, so that nothing
 * stands there twice (Story 7.18, AC5).
 */
function DriveNeeds({ drive: d }: { readonly drive: StatementDrive }): ReactElement {
  const isEnough = d.state === 'closed' && d.accounts.length > 1 && !d.both_accounts_needed && d.missing_statement === null;
  const lines = d.both_accounts_needed ? d.accounts : d.accounts.filter((a) => a.ask !== null);
  return (
    <>
      {d.missing_statement !== null && (lines.length === 0 || d.missing_statement === 'failed') ? (
        <p className="text-sm font-medium" data-testid="drive-missing">
          {t.missing[d.missing_statement]}
        </p>
      ) : null}
      {lines.length > 0 ? (
        <ul className="flex flex-col gap-1" data-testid="drive-accounts">
          {lines.map((a) => (
            <li key={a.account_rank} className="text-sm" data-testid={`drive-account-${a.account_rank}`}>
              <p className="font-medium">{accountWords(a)}</p>
              {askWords(a).map((words) => (
                <p key={words}>{words}</p>
              ))}
            </li>
          ))}
        </ul>
      ) : null}
      {isEnough ? (
        <p className="text-sm" data-testid="drive-enough">
          {t.noOtherNeeded}
        </p>
      ) : null}
    </>
  );
}

export interface StatementDrivesListProps {
  readonly pariwarId: string;
  readonly drives: readonly StatementDrive[];
  readonly truncated: boolean;
  readonly canUpload: boolean;
  readonly canSetAside: boolean;
  /** Story 7.16. */
  readonly canWithdraw: boolean;
  /** Story 7.17 — either opens the page of a file that waits for staff. */
  readonly canAddList: boolean;
  readonly canCheck: boolean;
}

export function StatementDrivesList(props: StatementDrivesListProps): ReactElement {
  const { pariwarId } = props;
  const [open, setOpen] = useState<Open>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const noticeRef = useRef<HTMLParagraphElement>(null);
  // Frozen WITH who may do what: a button flag turning off mid-write would unmount the form just the same.
  const [frozen, setFrozen] = useState<Pick<StatementDrivesListProps, 'drives' | 'canUpload' | 'canSetAside' | 'canWithdraw'> | null>(null);
  useEffect(() => {
    setFrozen((prev) => (busy ? (prev ?? { drives: props.drives, canUpload: props.canUpload, canSetAside: props.canSetAside, canWithdraw: props.canWithdraw }) : null));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the snapshot is taken when `busy` turns on, not on each new list
  }, [busy]);
  const { drives, canUpload, canSetAside, canWithdraw } = frozen ?? props;

  // Is the open form still on the list shown? A frozen list keeps it there while its write is in flight or held.
  const mayStillSetAside = (s: DriveStatement): boolean => canSetAside && s.status === 'failed';
  const mayStillWithdraw = (s: DriveStatement): boolean => canWithdraw && isWithdrawable(s);
  const holds = (statementId: string, may: (s: DriveStatement) => boolean): boolean =>
    drives.some((d) => d.statements.some((s) => s.statement_event_id === statementId && may(s)));
  const gone =
    open !== null &&
    (open.kind === 'add' ? !canUpload || !drives.some((d) => d.pool_id === open.poolId) : !holds(open.statementId, open.kind === 'withdraw' ? mayStillWithdraw : mayStillSetAside));
  useEffect(() => {
    if (!gone) return;
    setOpen(null);
    setNotice((prev) => ({ kind: 'refused', text: t.formGone, seq: (prev?.seq ?? 0) + 1 }));
  }, [gone]);

  useEffect(() => {
    if (notice !== null && open === null) noticeRef.current?.focus();
  }, [notice, open]);
  // A form that was closed WITHOUT an outcome gives the focus back to the button that opened it.
  const openers = useRef(new Map<string, HTMLButtonElement>());
  const closeForm = (key: string) => (): void => {
    setOpen(null);
    requestAnimationFrame(() => openers.current.get(key)?.focus());
  };
  const opener = (key: string) => (el: HTMLButtonElement | null): void => {
    if (el) openers.current.set(key, el);
    else openers.current.delete(key);
  };
  const show = (next: Open): void => {
    setNotice(null);
    setOpen(next);
  };
  const onOutcome: OnOutcome = (kind, text) => {
    setNotice((prev) => ({ kind, text, seq: (prev?.seq ?? 0) + 1 }));
    setOpen(null);
  };

  return (
    <div className="flex flex-col gap-4" data-testid="bank-statements-list">
      {notice !== null ? (
        <p key={notice.seq} ref={noticeRef} tabIndex={-1} role={notice.kind === 'done' ? 'status' : 'alert'} data-testid="bank-statements-notice">
          {notice.text}
        </p>
      ) : null}
      {props.truncated ? (
        <p role="status" className="text-sm" data-testid="bank-statements-truncated">
          {t.truncated}
        </p>
      ) : null}
      {drives.length === 0 ? <p data-testid="bank-statements-empty">{t.empty}</p> : null}
      <ul className="flex flex-col gap-4">
        {drives.map((d) => (
          <li key={d.pool_id} className="flex flex-col gap-2 border-b pb-4" data-testid={`drive-row-${d.pool_id}`}>
            <h2 id={`drive-${d.pool_id}`} className="text-base font-semibold">
              {fill(t.drive, { name: nameOf(d), drive: d.pool_canonical_identifier })}
            </h2>
            <p className="text-sm">{d.closed_at === null ? t.open : fill(t.closedOn, { date: fmt(d.closed_at) })}</p>
            <p className="text-sm">
              {d.family_banks.length === 0
                ? t.noBanks
                : `${t.banks}: ${d.family_banks.map((b) => (b.branch ? `${b.bank_name} (${b.branch})` : b.bank_name)).join('; ')}`}
            </p>
            <DriveNeeds drive={d} />
            {d.statements.length === 0 ? <p className="text-sm">{t.noStatements}</p> : null}
            <ul className="flex flex-col gap-2 pl-4">
              {d.statements.map((s) => {
                const key = s.statement_event_id;
                const detail = detailOf(s);
                const covers = coversOf(s);
                return (
                  <li key={key} className="flex flex-col gap-1 text-sm" data-testid={`statement-${key}`}>
                    <p id={`statement-${key}`}>
                      {fill(t.statement, { bank: accountOf(s), date: fmt(s.uploaded_at), who: s.uploaded_by === 'staff' ? t.byStaff : t.byFamily })}
                      {' — '}
                      <span className="font-medium">{t.status[s.status]}</span>
                    </p>
                    {detail !== null ? <p className="text-slate-600">{detail}</p> : null}
                    {covers !== null ? (
                      <p className="text-slate-600" data-testid="statement-covers">
                        {covers}
                      </p>
                    ) : null}
                    {s.hand_reading !== null && (props.canAddList || props.canCheck) ? (
                      <Link
                        to="/p/$pariwarId/bank-statements/$statementEventId"
                        params={{ pariwarId, statementEventId: key }}
                        className="w-fit underline"
                        aria-describedby={`statement-${key}`}
                        data-testid="statement-file-link"
                      >
                        {t.handReading.open}
                      </Link>
                    ) : null}
                    {mayStillSetAside(s) ? (
                      open?.kind === 'set-aside' && open.statementId === key ? (
                        <SetAsideForm pariwarId={pariwarId} drive={d} statement={s} onClose={closeForm(key)} onOutcome={onOutcome} onBusyChange={setBusy} />
                      ) : (
                        <button
                          ref={opener(key)}
                          type="button"
                          className="w-fit underline"
                          disabled={busy}
                          aria-describedby={`statement-${key}`}
                          onClick={() => show({ kind: 'set-aside', statementId: key })}
                          data-testid="set-aside-open"
                        >
                          {t.setAside.open}
                        </button>
                      )
                    ) : null}
                    {mayStillWithdraw(s) ? (
                      open?.kind === 'withdraw' && open.statementId === key ? (
                        <WithdrawForm pariwarId={pariwarId} drive={d} statement={s} onClose={closeForm(`withdraw|${key}`)} onOutcome={onOutcome} onBusyChange={setBusy} />
                      ) : (
                        <button
                          ref={opener(`withdraw|${key}`)}
                          type="button"
                          className="w-fit underline"
                          disabled={busy}
                          aria-describedby={`statement-${key}`}
                          onClick={() => show({ kind: 'withdraw', statementId: key })}
                          data-testid="withdraw-open"
                        >
                          {t.withdraw.open}
                        </button>
                      )
                    ) : null}
                  </li>
                );
              })}
            </ul>
            {canUpload ? (
              open?.kind === 'add' && open.poolId === d.pool_id ? (
                <AddStatementForm pariwarId={pariwarId} drive={d} onClose={closeForm(d.pool_id)} onOutcome={onOutcome} onBusyChange={setBusy} />
              ) : (
                <button
                  ref={opener(d.pool_id)}
                  type="button"
                  className="w-fit rounded border px-3 py-1 text-sm"
                  disabled={busy}
                  aria-describedby={`drive-${d.pool_id}`}
                  onClick={() => show({ kind: 'add', poolId: d.pool_id })}
                  data-testid="add-statement-open"
                >
                  {t.add.open}
                </button>
              )
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
