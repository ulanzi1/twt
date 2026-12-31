// Story 6.22c (AC3, AC5, AC9) — a nominee who may have taken part in a fraud, on screen for its THREE readers: the District Admin's console, the
// helpline and a trustee. One panel, one read shape; what each reader gets and may do is the SERVER's word (`can_…`, `withheld`), ⛔ a role guess here.
//
// Behind a disclosure: opening it is the read — it decrypts and is audited —, so ⛔ a background fetch, and closing it FORGETS what was read.

import {
  NOMINEE_FINDING_STEP_UP_CONTEXT,
  NOMINEE_REVIEW_STEP_UP_CONTEXT,
  SPOKEN_LINE_MAX,
  type NomineeInvestigationResponse,
  type NomineeInvestigationView,
  type NomineeStepResponse,
  type StandingNominee,
} from '@twt/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';

import { ApiError, postNomineeInvestigationAct, type NomineeInvestigationAct, type NomineeInvestigationAudience } from '../../api/client.js';
import { nomineeInvestigationKey, successionKey, useNomineeInvestigation, useRefreshAfterNomineeAct } from '../../api/hooks.js';
import { formatIst } from '../claim-verification/NomineeDeclarationPanel.js';
import { ActForm, DroppedRefusal, type ActField } from './ActForm.js';
import { CallOpening, ReadOut, ReadableText, callState, spokenName, valueOf } from './ReadOut.js';
import { SuccessionSection } from './SuccessionSection.js';
import { dayWords, dayWordsHi } from './days.js';
import { nomineeCallsHi as hi, nomineeFindingEn as t } from './i18n-en.js';
import { nomineeWaitWords } from './wait-words.js';

const note: ActField = { name: 'note', kind: 'note', label: t.form.noteLabel, help: t.form.noteHelp };
const optionalNote: ActField = { name: 'note', kind: 'note', label: t.form.optionalNoteLabel, optional: true };
const withNote = (v: Readonly<Record<string, string>>) => ((v.note ?? '').trim() === '' ? {} : { note: v.note! });

type Send = (act: NomineeInvestigationAct) => Promise<NomineeStepResponse>;
interface Shared {
  readonly data: NomineeInvestigationResponse;
  readonly send: Send;
  readonly done: (words: string, r: NomineeStepResponse) => void;
  readonly refresh: () => void;
}
const nameOr = (v: Parameters<typeof valueOf>[0]) => valueOf(v) ?? t.unreadable;
/** Story 6.45 (DL8) — nobody is paid on a refused claim, whatever staff answer: its lines say so, ⛔ who "can be paid" or "receives" what. */
const isRefused = (data: NomineeInvestigationResponse) => data.claim_state === 'denied';

function Standing({ person, alone, shared }: { readonly person: StandingNominee; readonly alone: boolean; readonly shared: Shared }): ReactElement {
  const { data, send, done, refresh } = shared;
  const name = nameOr(person.name);
  // A finding that stands leaves ONE person everything; with ⛔ finding the member's own shares hold.
  const findingStands = data.investigations.some((i) => i.stands && i.outcome === 'took_part');
  const refused = isRefused(data);
  const receives = findingStands && alone ? t.standing.whole : t.standing.declaredShare;
  return (
    <li className="flex flex-col gap-2 rounded border p-2" data-testid={`nominee-standing-${person.person_id}`}>
      <p>
        <span className="font-medium">
          <ReadableText value={person.name} />
        </span>{' '}
        · {t.standing.declared(person.declared_rank)}
      </p>
      <p className="text-xs">
        {person.found
          ? t.standing.found
          : person.to_tell_apart.length > 0
            ? refused ? t.onRefused.tellApart : t.standing.tellApart
            : refused ? t.onRefused.nobodyPaid : receives}
      </p>
      {data.investigations
        .filter((i) => i.can_answer && person.to_tell_apart.includes(i.investigation_id))
        .map((i) => (
          <ActForm
            key={i.investigation_id}
            testId={`nominee-answer-${person.person_id}`}
            legend={t.answer.legend(name)}
            {...(refused ? { intro: t.onRefused.answerIntro } : {})}
            submit={t.answer.submit}
            stepUpContext={NOMINEE_FINDING_STEP_UP_CONTEXT}
            // The claim being paid is ANOTHER one: "this claim's drive" would be untrue here.
            refusals={refused ? { ...t.refusal, claim_committed: t.onRefused.claimCommitted } : t.refusal}
            fields={[
              { name: 'answer', kind: 'choice', label: t.answer.label, options: (['same_person', 'different_person'] as const).map((v) => ({ value: v, label: t.answer.answers[v] })) },
              note,
            ]}
            run={(v, id) =>
              send({
                act: 'answer',
                body: { step_id: id('step'), investigation_id: i.investigation_id, nominee_version_id: person.nominee_version_id, answer: v.answer as 'same_person' | 'different_person', note: v.note! },
              })
            }
            onDone={(r, v) => done(refused && v.answer === 'different_person' ? t.onRefused.differentPersonDone : t.answer.done[v.answer as 'same_person' | 'different_person'], r)}
            onRefused={refresh}
          />
        ))}
      {person.can_raise ? (
        <ActForm
          testId={`nominee-raise-${person.person_id}`}
          legend={t.raise.legend(name)}
          intro={t.raise.intro}
          submit={t.raise.submit}
          refusals={t.refusal}
          fields={[note]}
          run={(v, id) => send({ act: 'raise', body: { step_id: id('step'), nominee_version_id: person.nominee_version_id, note: v.note! } })}
          onDone={(r) => done(t.raise.done, r)}
          onRefused={refresh}
        />
      ) : null}
    </li>
  );
}

function Investigation({ inv, audience, shared }: { readonly inv: NomineeInvestigationView; readonly audience: NomineeInvestigationAudience; readonly shared: Shared }): ReactElement {
  const { data, send, done, refresh } = shared;
  const reason = valueOf(inv.told_reason);
  const member = spokenName(data.member_name, 'member');
  // ⛔ A call is made about a claim that is denied or closed.
  const callable = callState(data.claim_state).open;
  return (
    <li className="flex flex-col gap-2 rounded border p-3" data-testid={`nominee-investigation-${inv.investigation_id}`}>
      <p className="font-medium">
        <ReadableText value={inv.raised_person_name} /> · {inv.outcome === 'took_part' && !inv.stands ? t.investigation.setAside : t.investigation.outcome[inv.outcome]}
      </p>
      {inv.raised_on_this_claim ? null : <p className="text-xs">{t.investigation.otherClaim}</p>}
      {inv.waits_on !== null ? <p className="text-xs">{t.investigation.waitsOn(inv.waits_on)}</p> : null}
      {inv.viewer_raised_it && inv.outcome === 'open' && audience === 'console' ? <p className="text-xs">{t.investigation.youRaisedIt}</p> : null}
      <ol className="flex flex-col gap-1 text-xs">
        {inv.steps.map((s) => (
          <li key={`${s.step}-${s.person_id}-${s.acted_at}`}>
            {t.step[s.step]} · {s.actor_display} · {formatIst(s.acted_at)}
            {s.failed_call_dates !== null ? ` · ${t.callDates}: ${s.failed_call_dates.map(dayWords).join(', ')}` : ''}
            {s.note !== null ? (
              <>
                {' '}
                · {t.note}: <ReadableText value={s.note} />
              </>
            ) : null}
          </li>
        ))}
      </ol>
      {inv.told_reason !== null ? (
        <p className="text-xs">
          {t.investigation.toldReason}: <ReadableText value={inv.told_reason} />
        </p>
      ) : null}
      {inv.can_decide ? (
        <ActForm
          testId="nominee-finding"
          legend={t.finding.legend}
          intro={t.finding.intro}
          submit={t.finding.submit}
          stepUpContext={NOMINEE_FINDING_STEP_UP_CONTEXT}
          refusals={t.refusal}
          fields={[
            { name: 'outcome', kind: 'choice', label: t.finding.outcomeLabel, options: (['took_part', 'not_took_part'] as const).map((v) => ({ value: v, label: t.finding.outcomes[v] })) },
            { name: 'told', kind: 'line', label: t.finding.toldLabel, help: t.finding.toldHelp, maxLength: SPOKEN_LINE_MAX, when: (v) => v.outcome === 'took_part' },
            note,
          ]}
          run={(v, id) => {
            const base = { step_id: id('step'), investigation_id: inv.investigation_id, note: v.note! };
            return send({
              act: 'finding',
              body: v.outcome === 'took_part' ? { ...base, outcome: 'took_part', finding_id: id('finding'), told_reason: v.told! } : { ...base, outcome: 'not_took_part' },
            });
          }}
          onDone={(r, v) => done(t.finding.done[v.outcome as 'took_part' | 'not_took_part'], r)}
          onRefused={refresh}
        />
      ) : null}
      {inv.people.map((p) => {
        const name = nameOr(p.name);
        const person = { investigation_id: inv.investigation_id, person_id: p.person_id };
        const helpline = audience === 'helpline' && inv.stands;
        // ⭐ Told or ⛔ is the RECORD's word, ⛔ the review's: after three failed calls the days run and the person may still ring back.
        const told = inv.steps.some((s) => s.step === 'nominee_told' && s.person_id === p.person_id);
        const toTell = helpline && !told && callable && (p.review === 'not_told' || p.review === 'may_ask');
        return (
          <div key={p.person_id} className="flex flex-col gap-2 border-t pt-2" data-testid={`nominee-person-${p.person_id}`}>
            <p>
              {p.via === 'same_person' ? `${t.investigation.samePerson} ` : ''}
              <ReadableText value={p.name} />: {p.review === 'may_ask' ? t.review.may_ask(p.ends_on === null ? '—' : dayWords(p.ends_on)) : t.review[p.review]}
            </p>
            {p.mobile !== null ? (
              <p>
                {t.calls.number}: <ReadableText value={p.mobile} />
              </p>
            ) : null}
            {toTell ? (
              <>
                <p className="font-medium">{t.calls.heading}</p>
                <CallOpening testId="nominee-call" name={spokenName(p.name, 'name')} />
                {reason === null ? (
                  <p role="alert">{t.calls.noReason}</p>
                ) : (
                  <>
                    <ReadOut
                      testId="nominee-call-h1"
                      lines={[hi.h1(member, /[।.!?]$/.test(reason.trim()) ? reason.trim() : `${reason.trim()}।`, dayWordsHi(p.ends_on ?? data.review_ends_on_if_told_today))]}
                    />
                    <ActForm
                      testId="nominee-told"
                      legend={t.told.legend}
                      submit={t.told.submit}
                      refusals={t.refusal}
                      fields={[optionalNote]}
                      run={(v, id) => send({ act: 'told', body: { step_id: id('step'), ...person, ...withNote(v) } })}
                      onDone={(r) => done(t.told.done, r)}
                      onRefused={refresh}
                    />
                  </>
                )}
              </>
            ) : null}
            {helpline && p.review === 'not_told' ? (
              <ActForm
                testId="nominee-not-reached"
                legend={t.notReached.legend}
                intro={t.notReached.intro}
                submit={t.notReached.submit}
                refusals={t.refusal}
                fields={[...t.notReached.dates.map((label, i): ActField => ({ name: `d${i}`, kind: 'date', label })), optionalNote]}
                run={(v, id) => send({ act: 'not-reached', body: { step_id: id('step'), ...person, failed_call_dates: [v.d0!, v.d1!, v.d2!], ...withNote(v) } })}
                onDone={(r) => done(t.notReached.done, r)}
                onRefused={refresh}
              />
            ) : null}
            {helpline && p.review === 'may_ask' ? (
              <ActForm
                testId="nominee-review-asked"
                legend={t.reviewAsked.legend}
                submit={t.reviewAsked.submit}
                refusals={t.refusal}
                fields={[optionalNote]}
                run={(v, id) => send({ act: 'review-asked', body: { step_id: id('step'), ...person, ...withNote(v) } })}
                onDone={(r) => done(t.reviewAsked.done, r)}
                onRefused={refresh}
              />
            ) : null}
            {/* ⛔ H3 for a person the finding ⛔ longer names (it was released since their review was decided). */}
            {helpline && callable && p.review === 'upheld' ? (
              <>
                <CallOpening testId="nominee-call-h3-opening" name={spokenName(p.name, 'name')} />
                <ReadOut testId="nominee-call-h3" lines={[hi.h3]} />
              </>
            ) : null}
            {audience === 'helpline' && callable && p.review === 'set_aside' ? (
              <>
                <CallOpening testId="nominee-call-h4-opening" name={spokenName(p.name, 'name')} />
                <ReadOut testId="nominee-call-h4" lines={[hi.h4]} />
              </>
            ) : null}
            {p.can_review ? (
              <ActForm
                testId="nominee-review"
                legend={t.reviewDecision.legend(name)}
                intro={t.reviewDecision.intro}
                submit={t.reviewDecision.submit}
                stepUpContext={NOMINEE_REVIEW_STEP_UP_CONTEXT}
                refusals={t.refusal}
                fields={[
                  { name: 'decision', kind: 'choice', label: t.reviewDecision.label, options: (['upheld', 'set_aside'] as const).map((v) => ({ value: v, label: t.reviewDecision.decisions[v] })) },
                  note,
                ]}
                run={(v, id) => send({ act: 'review', body: { step_id: id('step'), ...person, decision: v.decision as 'upheld' | 'set_aside', note: v.note! } })}
                onDone={(r, v) => done(t.reviewDecision.done[v.decision as 'upheld' | 'set_aside'], r)}
                onRefused={refresh}
              />
            ) : null}
          </div>
        );
      })}
    </li>
  );
}

function OpenPanel({ pariwarId, claimCaseId, audience, onDone }: { pariwarId: string; claimCaseId: string; audience: NomineeInvestigationAudience; onDone: (words: string) => void }): ReactElement {
  const qc = useQueryClient();
  const read = useNomineeInvestigation(pariwarId, claimCaseId, audience, true);
  const refresh = useRefreshAfterNomineeAct(pariwarId, claimCaseId);
  // ⭐ Leaving the panel — closed, or the page moved on — FORGETS the decrypted names, numbers and notes: a reopen is a fresh, audited look.
  // Only what ⛔ other open panel is showing, and after this one has let go of it. Declared AFTER the reads, so its cleanup runs after theirs.
  useEffect(
    () => () => {
      queueMicrotask(() => {
        qc.removeQueries({ queryKey: nomineeInvestigationKey(pariwarId, claimCaseId), type: 'inactive' });
        qc.removeQueries({ queryKey: successionKey(pariwarId, claimCaseId), type: 'inactive' });
      });
    },
    [qc, pariwarId, claimCaseId],
  );
  if (read.isLoading) return <p role="status">{t.loading}</p>;
  const forbidden = read.error instanceof ApiError && read.error.status === 403;
  if (read.data === undefined) return <p role="alert">{forbidden ? t.forbidden : t.loadError}</p>;
  const data = read.data;
  const shared: Shared = {
    data,
    refresh,
    send: (act) => postNomineeInvestigationAct(pariwarId, claimCaseId, act),
    done: (words, r) => {
      onDone(r.claims_to_approve_again.length === 0 ? words : `${words} ${t.againApprove(r.claims_to_approve_again.length)}`);
      refresh();
    },
  };
  const left = data.standing.filter((p) => !p.found);
  // Story 6.45 (DL8) — ⛔ "the nominee has not been told yet" on the District Admin's page of a refused claim: nobody can tell them while ⛔ claim of
  // the death is open, and it is ⛔ theirs to do. The helpline's and the trustee's pages keep it.
  const hideWait = audience === 'console' && isRefused(data) && data.wait?.reason === 'nominee_review_period';
  return (
    <div className="mt-2 flex flex-col gap-4 text-sm">
      {read.isError ? (
        <p role="alert" className="text-xs">
          {forbidden ? t.forbidden : t.refreshError}
        </p>
      ) : null}
      {data.wait !== null && !hideWait ? (
        <p role="note" className="rounded border border-status-warn-fg bg-status-warn-bg p-2 text-status-warn-fg" data-testid="nominee-wait">
          {nomineeWaitWords(data.wait)}
        </p>
      ) : null}
      <section className="flex flex-col gap-2">
        <h4 className="font-semibold">{t.standing.heading}</h4>
        {data.declaration_status === 'undetermined' ? <p>{t.standing.undetermined}</p> : null}
        <ul className="flex flex-col gap-2">
          {data.standing.map((p) => (
            <Standing key={p.person_id} person={p} alone={left.length === 1} shared={shared} />
          ))}
        </ul>
        {data.nobody_left ? <p data-testid="nominee-nobody-left">{t.standing.nobody}</p> : null}
      </section>
      <section className="flex flex-col gap-2">
        <h4 className="font-semibold">{t.heading}</h4>
        {data.investigations.length === 0 ? <p>{t.investigation.none}</p> : null}
        <ul className="flex flex-col gap-3">
          {data.investigations.map((i) => (
            <Investigation key={i.investigation_id} inv={i} audience={audience} shared={shared} />
          ))}
        </ul>
      </section>
      {audience === 'helpline' && data.may_tell_the_other && callState(data.claim_state).open ? (
        <section className="flex flex-col gap-2" data-testid="nominee-call-other">
          <h4 className="font-semibold">{t.calls.toOther}</h4>
          {left[0]?.mobile != null ? (
            <p data-testid="nominee-call-other-number">
              {t.calls.number}: <ReadableText value={left[0].mobile} />
            </p>
          ) : null}
          <CallOpening testId="nominee-call-h2-opening" name={spokenName(left[0]?.name ?? null, 'name')} />
          <ReadOut testId="nominee-call-h2" lines={[hi.h2(spokenName(data.member_name, 'member'), callState(data.claim_state).approved)]} />
          <ReadOut testId="nominee-call-h2a" heading={t.calls.ifAsked} lines={[hi.h2a]} />
        </section>
      ) : null}
      {audience !== 'console' && (data.nobody_left || data.declaration_status === 'succession') ? (
        <SuccessionSection
          pariwarId={pariwarId}
          claimCaseId={claimCaseId}
          audience={audience}
          memberName={spokenName(data.member_name, 'member')}
          claimState={data.claim_state}
          onDone={onDone}
        />
      ) : null}
    </div>
  );
}

export function NomineeFindingPanel({
  pariwarId,
  claimCaseId,
  audience,
  rowLabel,
  onToggle,
}: {
  readonly pariwarId: string;
  readonly claimCaseId: string;
  readonly audience: NomineeInvestigationAudience;
  /** In a list of rows: what tells this row's button from the next one's, for a screen reader. */
  readonly rowLabel?: string;
  readonly onToggle?: (open: boolean) => void;
}): ReactElement {
  const [open, setOpen] = useState(false);
  // A refusal whose form went away with the reload that followed it: the words are kept, so the act is ⛔ silently lost.
  const [refused, setRefused] = useState<string | null>(null);
  const succeeded = useRef(0);
  const sink = useMemo(() => ({ drop: setRefused, stamp: () => succeeded.current }), []);
  // An OBJECT: a second result in the same words is still a NEW result, and takes the focus again.
  const [done, setDone] = useState<{ readonly words: string } | null>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (done !== null) statusRef.current?.focus(); // the form that held the focus is gone
  }, [done]);
  const label = `${open ? t.hide : t.show} — ${t.heading}`;
  return (
    <section className="mt-4 border-t pt-4" data-testid="nominee-finding-section">
      <button
        type="button"
        className="text-sm underline"
        aria-expanded={open}
        aria-label={rowLabel === undefined ? undefined : `${label}: ${rowLabel}`}
        onClick={() => {
          if (open) setDone(null);
          setRefused(null);
          setOpen(!open);
          onToggle?.(!open);
        }}
        data-testid="nominee-finding-disclosure"
      >
        {label}
      </button>
      <p className="text-xs">{t.audited}</p>
      {open ? (
        <DroppedRefusal.Provider value={sink}>
          <OpenPanel
            pariwarId={pariwarId}
            claimCaseId={claimCaseId}
            audience={audience}
            onDone={(words) => {
              succeeded.current += 1;
              setRefused(null);
              setDone({ words });
            }}
          />
        </DroppedRefusal.Provider>
      ) : null}
      {open && refused !== null ? (
        <p role="alert" className="text-sm text-status-fail-fg" data-testid="nominee-finding-refused">
          {refused}
        </p>
      ) : null}
      <p role="status" tabIndex={-1} ref={statusRef} className="text-sm" data-testid="nominee-finding-status">
        {done?.words ?? ''}
      </p>
    </section>
  );
}
