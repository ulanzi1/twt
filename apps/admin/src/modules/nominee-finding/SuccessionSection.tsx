// Story 6.22c, Part B — proof of succession on screen: the helpline records a person, adds papers and reads out the outcome; a trustee who had ⛔ part
// in the finding agrees, declines or takes it back (AC11; `2026-12-25-649` Q4, `2026-12-26-651` Q1 (b)). What each may do is the SERVER's word.

import { NOMINEE_RELATIONSHIP_CODES, SPOKEN_LINE_MAX, SUCCESSION_DECISION_STEP_UP_CONTEXT, SUCCESSION_PROOF_MIME_TYPES, type SuccessionPersonView } from '@twt/contracts';
import { useId, useRef, useState, type ReactElement } from 'react';

import * as api from '../../api/client.js';
import { useRefreshAfterNomineeAct, useSuccession } from '../../api/hooks.js';
import { newUuid } from '../../api/new-uuid.js';
import { formatIst, nomineeRelationshipLabel } from '../claim-verification/NomineeDeclarationPanel.js';
import { ActForm, actRefusalWords, useDroppedRefusal, type ActField } from './ActForm.js';
import { CallOpening, ReadOut, ReadableText, callState, spokenName, valueOf } from './ReadOut.js';
import { nomineeCallsHi as hi, nomineeFindingEn as en } from './i18n-en.js';

const t = en.succession;
const note: ActField = { name: 'note', kind: 'note', label: en.form.noteLabel, help: en.form.noteHelp };

function AddPaper({ pariwarId, claimCaseId, successionClaimId, onDone }: { pariwarId: string; claimCaseId: string; successionClaimId: string; onDone: (words: string) => void }): ReactElement {
  const inputId = useId();
  const refusal = useDroppedRefusal();
  const refresh = useRefreshAfterNomineeAct(pariwarId, claimCaseId);
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // One id per chosen FILE: a retry of the same file replays; another file is another paper (⛔ a replacement).
  const idRef = useRef<string | null>(null);
  const upload = async () => {
    if (file === null) {
      setError(t.refusal.no_file!);
      return;
    }
    setBusy(true);
    setError(null);
    refusal.keep(null);
    idRef.current ??= newUuid();
    try {
      await api.uploadSuccessionPaper(pariwarId, claimCaseId, successionClaimId, idRef.current, file);
      idRef.current = null;
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
      onDone(t.uploaded);
      refresh();
    } catch (err) {
      const words = actRefusalWords(err, t.refusal);
      setError(words ?? en.form.unknown);
      if (words !== null) {
        // A refusal means the card is out of date (a trustee answered meanwhile).
        refusal.keep(words);
        refresh();
      }
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={inputId} className="font-medium">
        {t.addPaper}
      </label>
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept={SUCCESSION_PROOF_MIME_TYPES.join(',')}
        disabled={busy}
        onChange={(e) => {
          idRef.current = null;
          setFile(e.target.files?.[0] ?? null);
        }}
        data-testid={`succession-paper-file-${successionClaimId}`}
      />
      <button type="button" className="self-start rounded border px-3 py-1" disabled={busy} onClick={() => void upload()} data-testid={`succession-paper-add-${successionClaimId}`}>
        {busy ? t.uploading : t.upload}
      </button>
      {error !== null ? (
        <p role="alert" className="text-status-fail-fg">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** ⛔ Links up front: each opening is its own audit line, so the link is asked for one at a time. */
function Paper({ pariwarId, claimCaseId, paper, n, canOpen }: { pariwarId: string; claimCaseId: string; paper: SuccessionPersonView['papers'][number]; n: number; canOpen: boolean }): ReactElement {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const get = async () => {
    setError(null);
    try {
      setUrl((await api.getSuccessionPaper(pariwarId, claimCaseId, paper.proof_id)).signed_url);
    } catch (err) {
      setError(actRefusalWords(err, t.refusal) ?? t.paperError);
    }
  };
  return (
    <li className="flex flex-wrap items-center gap-2">
      <span>{t.paper(n, formatIst(paper.uploaded_at))}</span>
      {!canOpen ? null : url === null ? (
        <button type="button" className="underline" onClick={() => void get()} data-testid={`succession-paper-get-${paper.proof_id}`}>
          {t.getPaper(n)}
        </button>
      ) : (
        <a href={url} target="_blank" rel="noopener noreferrer" className="underline" onClick={() => setUrl(null)} data-testid={`succession-paper-open-${paper.proof_id}`}>
          {t.openPaper(n)}
        </a>
      )}
      {error !== null ? <span role="alert">{error}</span> : null}
    </li>
  );
}

export function SuccessionSection({
  pariwarId,
  claimCaseId,
  audience,
  memberName,
  claimState,
  onDone,
}: {
  readonly pariwarId: string;
  readonly claimCaseId: string;
  readonly audience: 'helpline' | 'trustee';
  /** As it is SAID: the name, or the Hindi blank. */
  readonly memberName: string;
  readonly claimState: string;
  readonly onDone: (words: string) => void;
}): ReactElement {
  const read = useSuccession(pariwarId, claimCaseId, true);
  const refresh = useRefreshAfterNomineeAct(pariwarId, claimCaseId);
  if (read.isLoading) return <p role="status">{en.loading}</p>;
  if (read.data === undefined) return <p role="alert">{en.loadError}</p>;
  const data = read.data;
  const done = (words: string, moved: number) => {
    onDone(moved === 0 ? words : `${words} ${en.againApprove(moved)}`);
    refresh();
  };
  const nameOf = (p: SuccessionPersonView) => valueOf(p.name) ?? en.unreadable;
  // ⭐ "Gives way" holds ⛔ only while the person it names still stands (waiting, or agreed to) AND has ⛔ themselves given way. Otherwise the one
  // who gave way is asked again: whom they agree should be paid is open (`-649` Q4 (c), (d); N8).
  const standing = new Set(data.people.filter((p) => p.status === 'recorded' || p.status === 'authorised').map((p) => p.succession_claim_id));
  const namesSomebody = (p: SuccessionPersonView) => p.gives_way !== null && standing.has(p.gives_way.to_succession_claim_id);
  const gaveWay = (p: SuccessionPersonView) =>
    namesSomebody(p) && !data.people.some((to) => to.succession_claim_id === p.gives_way!.to_succession_claim_id && namesSomebody(to));
  const waiting = data.people.filter((p) => p.status === 'recorded' && !gaveWay(p));
  const agreed = data.people.filter((p) => p.status === 'authorised');
  // Somebody who comes forward AFTER a yes disagrees with it too.
  const disagreement = waiting.length > 1 || (agreed.length > 0 && waiting.length > 0);
  const { open: callable, approved } = callState(claimState);
  const trustee = audience === 'trustee';

  return (
    <section className="flex flex-col gap-3" data-testid="succession-section">
      <h4 className="font-semibold">{t.heading}</h4>
      {data.people.length === 0 ? <p>{t.none}</p> : null}
      {disagreement ? <p role="note">{t.disagree}</p> : null}
      {trustee && data.viewer_had_a_part ? <p>{t.youHadAPart}</p> : null}
      <ul className="flex flex-col gap-3">
        {data.people.map((p) => {
          const act = (body: api.SuccessionAct) => api.postSuccessionAct(pariwarId, claimCaseId, p.succession_claim_id, body);
          // ⭐ Also whoever gave way to THIS person: a court's paper can name them after all, and it is recorded from here.
          const others = data.people.filter(
            (o) =>
              o.succession_claim_id !== p.succession_claim_id &&
              (o.status === 'authorised' || (o.status === 'recorded' && (!gaveWay(o) || o.gives_way!.to_succession_claim_id === p.succession_claim_id))),
          );
          const told = p.decision?.told_missing ?? null;
          const isWaiting = p.status === 'recorded' && !gaveWay(p);
          const spoken = spokenName(p.name, 'name');
          return (
            <li key={p.succession_claim_id} className="flex flex-col gap-2 rounded border p-3" data-testid={`succession-person-${p.succession_claim_id}`}>
              <p className="font-medium">
                <ReadableText value={p.name} /> · {nomineeRelationshipLabel(p.relationship)}
              </p>
              <p className="text-xs">
                <ReadableText value={p.mobile} /> · <ReadableText value={p.address} />
              </p>
              <p data-testid={`succession-status-${p.succession_claim_id}`}>{p.status === 'recorded' && gaveWay(p) ? t.givesWay.line(p.gives_way!.basis) : t.status[p.status]}</p>
              {p.note !== null ? (
                <p className="text-xs">
                  {en.note}: <ReadableText value={p.note} />
                </p>
              ) : null}
              {/* ⛔ The same "a note is on file" line twice: somebody who may read neither is told once. */}
              {p.gives_way !== null && !(p.note?.state === 'withheld' && p.gives_way.note.state === 'withheld') ? (
                <p className="text-xs">
                  {en.note}: <ReadableText value={p.gives_way.note} />
                </p>
              ) : null}
              {p.decision !== null ? (
                <p className="text-xs">
                  {p.decision.by_display} · {formatIst(p.decision.at)} · {en.note}: <ReadableText value={p.decision.note} />
                </p>
              ) : null}
              {told !== null ? (
                <p className="text-xs">
                  {t.toldMissing}: <ReadableText value={told} />
                </p>
              ) : null}
              {p.withdrawal !== null ? (
                <p className="text-xs">
                  {p.withdrawal.by_display} · {formatIst(p.withdrawal.at)} · {en.note}: <ReadableText value={p.withdrawal.note} />
                </p>
              ) : null}
              <p className="font-medium">{t.papers}</p>
              {p.papers.length === 0 ? <p className="text-xs">{t.noPapers}</p> : null}
              <ol className="text-xs">
                {p.papers.map((paper, i) => (
                  <Paper key={paper.proof_id} pariwarId={pariwarId} claimCaseId={claimCaseId} paper={paper} n={i + 1} canOpen={trustee} />
                ))}
              </ol>
              {/* What the helpline says, and only once a trustee's answer stands. Each call opens by asking who is on the line. */}
              {trustee || !callable ? null : p.status === 'declined' && valueOf(told) !== null ? (
                <>
                  <CallOpening testId={`succession-h5-opening-${p.succession_claim_id}`} name={spoken} />
                  <ReadOut testId={`succession-h5-${p.succession_claim_id}`} lines={[hi.h5(memberName, valueOf(told)!)]} />
                </>
              ) : p.status === 'authorised' ? (
                <>
                  <CallOpening testId={`succession-h6-opening-${p.succession_claim_id}`} name={spoken} />
                  <ReadOut testId={`succession-h6-${p.succession_claim_id}`} lines={[hi.h6(memberName, approved)]} />
                </>
              ) : p.status === 'withdrawn' ? (
                <>
                  <CallOpening testId={`succession-h8-opening-${p.succession_claim_id}`} name={spoken} />
                  <ReadOut testId={`succession-h8-${p.succession_claim_id}`} lines={[hi.h8]} />
                </>
              ) : null}
              {!trustee && callable && disagreement && isWaiting ? (
                <>
                  <CallOpening testId={`succession-h7-opening-${p.succession_claim_id}`} name={spoken} />
                  <ReadOut testId={`succession-h7-${p.succession_claim_id}`} lines={[hi.h7]} />
                </>
              ) : null}
              {/* A paper may be brought for anybody still recorded — a court's paper for somebody who had given way is the ordinary case. */}
              {!trustee && p.status === 'recorded' ? <AddPaper pariwarId={pariwarId} claimCaseId={claimCaseId} successionClaimId={p.succession_claim_id} onDone={onDone} /> : null}
              {!trustee && isWaiting && others.length > 0 ? (
                <ActForm
                  testId={`succession-gives-way-${p.succession_claim_id}`}
                  legend={t.givesWay.legend}
                  submit={t.givesWay.submit}
                  refusals={t.refusal}
                  fields={[
                    { name: 'to', kind: 'choice', label: t.givesWay.to, options: others.map((o) => ({ value: o.succession_claim_id, label: nameOf(o) })) },
                    { name: 'basis', kind: 'choice', label: t.givesWay.basis, options: (['agrees', 'court_paper'] as const).map((v) => ({ value: v, label: t.givesWay.bases[v] })) },
                    note,
                  ]}
                  run={(v) => act({ act: 'gives-way', body: { to_succession_claim_id: v.to!, basis: v.basis as 'agrees' | 'court_paper', note: v.note! } })}
                  onDone={(r) => done(t.givesWay.done, r.claims_to_approve_again.length)}
                  onRefused={refresh}
                />
              ) : null}
              {data.can_decide && trustee && isWaiting ? (
                <>
                  {/* ⛔ Offered to somebody who named another who still stands: that yes is always refused. */}
                  {namesSomebody(p) ? null : (
                  <ActForm
                    testId={`succession-authorise-${p.succession_claim_id}`}
                    legend={t.authorise.legend}
                    submit={t.authorise.submit}
                    stepUpContext={SUCCESSION_DECISION_STEP_UP_CONTEXT}
                    refusals={t.refusal}
                    fields={[note]}
                    run={(v) => act({ act: 'authorise', body: { note: v.note! } })}
                    onDone={(r) => done(t.authorise.done, r.claims_to_approve_again.length)}
                    onRefused={refresh}
                  />
                  )}
                  <ActForm
                    testId={`succession-decline-${p.succession_claim_id}`}
                    legend={t.decline.legend}
                    submit={t.decline.submit}
                    stepUpContext={SUCCESSION_DECISION_STEP_UP_CONTEXT}
                    refusals={t.refusal}
                    fields={[{ name: 'missing', kind: 'line', label: t.decline.missing, help: t.decline.missingHelp, maxLength: SPOKEN_LINE_MAX }, note]}
                    run={(v) => act({ act: 'decline', body: { note: v.note!, told_missing: v.missing! } })}
                    onDone={(r) => done(t.decline.done, r.claims_to_approve_again.length)}
                    onRefused={refresh}
                  />
                </>
              ) : null}
              {data.can_decide && trustee && p.status === 'authorised' ? (
                <ActForm
                  testId={`succession-withdraw-${p.succession_claim_id}`}
                  legend={t.withdraw.legend}
                  submit={t.withdraw.submit}
                  stepUpContext={SUCCESSION_DECISION_STEP_UP_CONTEXT}
                  refusals={t.refusal}
                  fields={[note]}
                  run={(v) => act({ act: 'withdraw', body: { note: v.note! } })}
                  onDone={(r) => done(t.withdraw.done, r.claims_to_approve_again.length)}
                  onRefused={refresh}
                />
              ) : null}
            </li>
          );
        })}
      </ul>
      {data.can_record && !trustee ? (
        <ActForm
          testId="succession-record"
          legend={t.recordLegend}
          intro={t.recordIntro}
          submit={t.submit}
          refusals={t.refusal}
          fields={[
            { name: 'name', kind: 'text', label: t.name, maxLength: 200 },
            { name: 'mobile', kind: 'text', label: t.mobile, maxLength: 20 },
            { name: 'address', kind: 'line', label: t.address, maxLength: 500 },
            { name: 'relationship', kind: 'select', label: t.relationship, options: NOMINEE_RELATIONSHIP_CODES.map((c) => ({ value: c, label: nomineeRelationshipLabel(c) })) },
            { name: 'note', kind: 'note', label: en.form.optionalNoteLabel, optional: true },
            { name: 'confirmed', kind: 'tick', label: t.notFoundTick },
          ]}
          run={(v, id) =>
            api.postSuccessionPerson(pariwarId, claimCaseId, {
              succession_claim_id: id('person'),
              name: v.name!,
              mobile: v.mobile!,
              address: v.address!,
              relationship: v.relationship as (typeof NOMINEE_RELATIONSHIP_CODES)[number],
              ...(v.note!.trim() === '' ? {} : { note: v.note! }),
              not_a_person_found: v.confirmed === 'yes',
            })
          }
          onDone={(r) => done(t.done, r.claims_to_approve_again.length)}
          onRefused={refresh}
        />
      ) : null}
    </section>
  );
}
