// Story 6.16a (AC5–AC9, AC11, AC12; Task 7) — ONE appeal, opened: why the claim was refused, what the appeal has decided so far, the panel, and the acts THIS person may
// do now. The server says what those are (`viewer`, `next_step`): this page works out ⛔ no rule about who may act.
//
//   · The case read shows a name and staff notes and is audited: ⛔ refetched on focus or by another page's save; read again only after an act that changed it or may have.
//   · Closing the vote and the final decision go through `StepUpPanel`, each under its own context. An edit of the form drops a held act (it no longer matches what is shown).
//   · The acts are KEYED by the claim, the step, the panel and the reader's own saved vote (DL10): when any of them moves, every form is a new, empty one — the same person
//     may be offered the final decision straight after closing a vote, and must ⛔ find their closing note in it.

import { APPEAL_FAMILY_UNREAD, APPEAL_PANEL_MIN_MEMBERS, APPEAL_STAGE2_FINALIZE_STEP_UP_CONTEXT, APPEAL_STAGE3_DECIDE_STEP_UP_CONTEXT, type AdminAppealCaseResponse, type FamilySeen } from '@twt/contracts';
import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';

import { ApiError } from '../../api/client.js';
import {
  useAppealCase,
  useAppealEligiblePanel,
  useCancelAppealPanel,
  useCastAppealVote,
  useDecideAppealStage3,
  useFinalizeAppealPanel,
  useOpenAppealPanel,
  useReviewAppealStage1,
} from '../../api/hooks.js';
import { FamilyWords, TakeInPaper, VisitLine, appealFamilyEn } from '../appeal-family/index.js';
import { CaseDecisions } from '../lapse-exceptions/CaseDecisions.js';
import { when } from '../lapse-exceptions/when.js';
import { StepUpPanel, holdKey, needsStepUp, useHoldGenerations, type PendingWrite } from '../workplaces/StepUpPanel.js';
import { CancelPanelForm, CloseVoteForm, FinalForm, OpenPanelForm, ReviewForm, VoteForm } from './AppealForms.js';
import { appealEn as t } from './i18n-en.js';
import { NoteText, RefusalBlock } from './RefusalBlock.js';
import { appealErrorWords, day, readable, stepWords } from './words.js';

type Case = AdminAppealCaseResponse;

export function AppealCase({ pariwarId, claimCaseId, acting, onClose, onAct, onDone }: { pariwarId: string; claimCaseId: string; acting: boolean; onClose: () => void; onAct: () => void; onDone: (words: string) => void }): ReactElement {
  const query = useAppealCase(pariwarId, claimCaseId);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => headingRef.current?.focus(), []);
  // Held HERE, above the keyed forms: the reload a refusal causes must not take its own sentence with it.
  const [actError, setActError] = useState<{ readonly words: string } | null>(null);
  useEffect(() => {
    // A pressed button is disabled while its act is sent, and a refused act can take its whole form away: focus goes to what happened, ⛔ to the page body.
    // Story 6.43 — ⛔ after S13: the sentence is announced, and focus is on the button it sends the person to.
    if (actError !== null && actError.words !== appealFamilyEn.unread) errorRef.current?.focus();
  }, [actError]);
  const c = query.data;
  return (
    <section className="flex flex-col gap-3 rounded border p-4" aria-labelledby="appeal-case-heading" data-testid="appeal-case">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="appeal-case-heading" ref={headingRef} tabIndex={-1} className="text-base font-semibold">
          {t.case.heading}: <code className="font-mono text-xs">{claimCaseId}</code>
        </h2>
        <button type="button" className="text-sm underline disabled:opacity-50" data-testid="appeal-case-close" disabled={acting} onClick={onClose}>
          {t.case.close}
        </button>
      </div>
      <p className="text-xs opacity-70">{t.case.recorded}</p>
      {/* Always mounted, so it is announced (S30 among them), ABOVE the case it talks about. */}
      <p ref={errorRef} tabIndex={-1} role="alert" className="text-sm text-status-fail-fg" data-testid="appeal-act-error">
        {actError?.words ?? ''}
      </p>
      {c === undefined ? (
        query.isError ? (
          <p role="alert" data-testid="appeal-case-load-error">
            {caseLoadWords(query.error)}
          </p>
        ) : (
          <p role="status">{t.case.loading}</p>
        )
      ) : (
        <>
          {/* Paused is offline: ⛔ an error yet, but what is shown is just as old — S30 above must ⛔ stand alone over it. */}
          {query.isRefetchError || query.fetchStatus === 'paused' ? (
            <p role="alert" className="text-sm text-status-fail-fg" data-testid="appeal-case-refresh-error">
              {t.case.refreshFailed}{' '}
              {/* ⛔ `disabled` (focus would drop): a second press while it loads does nothing — each read is audited. */}
              <button type="button" className="underline aria-disabled:opacity-50" data-testid="appeal-case-reload" aria-disabled={query.fetchStatus !== 'idle'} onClick={() => { if (query.fetchStatus === 'idle') void query.refetch(); }}>
                {t.case.retry}
              </button>
            </p>
          ) : null}
          <CaseBody c={c} />
          {/* DL10 — the key. `query.data` is replaced only by a new read, so an act that moved nothing keeps what was typed. */}
          <CaseWork
            key={[c.claim_case_id, c.next_step, c.session?.session_id, c.viewer.own_vote_id].join('|')}
            pariwarId={pariwarId}
            c={c}
            // A read that is PAUSED (offline) is not a read that succeeded: the case shown may be old.
            stale={query.fetchStatus !== 'idle' || query.isRefetchError}
            onDone={(words) => {
              setActError(null);
              onDone(words);
            }}
            onError={(words) => {
              if (words === null) onAct();
              setActError(words === null ? null : { words });
            }}
          />
        </>
      )}
    </section>
  );
}

/** A first read that failed. S3 for a 403 (another district's appeal, opened by number or link); a plain sentence for any other refusal. */
function caseLoadWords(error: unknown): string {
  if (!(error instanceof ApiError) || error.status >= 500) return t.case.loadError;
  return error.status === 403 && error.code !== 'admin.display_name_missing' ? t.noAccess : appealErrorWords(error);
}

// ── What is shown ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

function CaseBody({ c }: { c: Case }): ReactElement {
  // DL15 — an appeal a trustee decided is theirs: S33 and ⛔ anything else about it.
  if (c.trustee_decided) {
    return (
      <>
        <p data-testid="appeal-trustee-decided">{t.trusteeDecided}</p>
        {/* ⭐ Story 6.43 (DL22) — whoever votes on the claim next sees both sides; the server sends them to nobody else. */}
        {c.trustee_answer !== null ? (
          <>
            <RefusalBlock refusal={c.trustee_answer.refusal} />
            <CaseDecisions decisions={[c.trustee_answer.answer]} />
          </>
        ) : null}
        <VisitLine visit={c.inspector_visit} />
      </>
    );
  }
  if (c.trustee_decides) return <p data-testid="appeal-trustee-decides">{t.trusteeDecides}</p>;
  if (c.journey === null) {
    return (
      <>
        <p data-testid="appeal-none">{t.case.noAppeal}</p>
        {/* ⭐ Story 6.24a (RF14) — a refusal on suspicion of a post-death nominee change can be appealed for 90 days. */}
        {c.suspicion_appeal_limit !== null && c.claim_state === 'denied' ? (
          <p data-testid="suspicion-appeal-limit" className="text-sm">
            {(c.suspicion_appeal_limit.passed ? t.suspicionLimit.ended : t.suspicionLimit.until).replace('{date}', c.suspicion_appeal_limit.appeal_until)}
          </p>
        ) : null}
      </>
    );
  }
  const step = stepWords(c.next_step, c.tally === null ? null : { size: c.tally.panel_size, cast: c.tally.cast_votes });
  return (
    <>
      {step !== null ? (
        <p className="text-sm font-medium" data-testid="appeal-step">
          {step}
        </p>
      ) : null}
      {c.sla?.stage_entered_at != null ? <StepSince at={c.sla.stage_entered_at} late={c.sla.breached} slaDays={c.sla.sla_days} testId="appeal-since" /> : null}
      {c.next_step !== null && !c.appeal_flow_live ? (
        <p className="text-sm" data-testid="appeal-case-not-live">
          {t.notLive}
        </p>
      ) : null}
      {c.next_step === 'review' && !c.district_on_record ? (
        <p className="text-sm" data-testid="appeal-no-district">
          {t.case.noDistrict}
        </p>
      ) : null}
      {c.viewer.barred_from_review ? (
        <p className="text-sm" data-testid="appeal-took-part">
          {t.case.tookPart}
        </p>
      ) : null}
      {c.facts !== null ? <Facts facts={c.facts} /> : null}
      <VisitLine visit={c.inspector_visit} />
      {c.session !== null ? <Panel c={c} session={c.session} /> : null}
      {c.journey.status === 'upheld_final' ? (
        <p className="rounded bg-status-warn-bg p-2 text-xs" data-testid="appeal-external-remedy">
          {t.externalRemedy}
        </p>
      ) : null}
    </>
  );
}

/** S12, on the list and the case alike. */
export function StepSince({ at, late, slaDays, testId }: { at: string; late: boolean; slaDays: number; testId: string }): ReactElement {
  return (
    <p className={late ? 'text-xs font-medium text-status-fail-fg' : 'text-xs'} data-testid={testId} data-late={late}>
      {late ? t.step.late(day(at), slaDays) : t.step.since(day(at))}
    </p>
  );
}

function Facts({ facts }: { facts: NonNullable<Case['facts']> }): ReactElement {
  return (
    <>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt>{t.case.member}</dt>
        <dd data-testid="appeal-member">{readable(facts.deceased_name)}</dd>
      </dl>
      <RefusalBlock refusal={facts.refusal} />
      {facts.decisions.length > 0 ? (
        <section aria-labelledby="appeal-steps-heading" className="text-sm">
          <h3 id="appeal-steps-heading" className="font-semibold">
            {t.case.stepsHeading}
          </h3>
          <ol className="mt-1 flex flex-col gap-2">
            {facts.decisions.map((d) => (
              <li key={d.stage} className="rounded bg-black/5 p-2" data-testid={`appeal-decision-${d.stage}`}>
                <p className="font-medium">
                  {t.case.stepName[d.stage]}: {t.case.stepDecision[d.stage][d.decision]}
                </p>
                <p className="text-xs">{t.case.by(d.by_display, when(d.at))}</p>
                {d.disposition_category !== null ? <p className="text-xs">{t.form.dispositions[d.disposition_category]}</p> : null}
                <NoteText note={d.note} withheld={d.note_withheld} />
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </>
  );
}

/**
 * The members by name and who has voted. HOW they voted, and why, only once the reader has voted or the vote is closed: until then S32 says so. The REASONS are
 * held back by the server (AC6, DL16). ⚠ Hiding the choices is this page's courtesy, ⛔ a guard: the server sends them (BigDev, 2026-12-27, code review).
 */
function Panel({ c, session }: { c: Case; session: NonNullable<Case['session']> }): ReactElement {
  const open = session.outcome !== null || c.viewer.has_voted;
  return (
    <section aria-labelledby="appeal-panel-heading" className="text-sm" data-testid="appeal-panel">
      <h3 id="appeal-panel-heading" className="font-semibold">
        {t.case.panelHeading}
      </h3>
      <ul className="mt-1 flex flex-col gap-1">
        {session.panel.map((m) => {
          const vote = c.votes.find((v) => v.voter_actor_id === m.actor_id);
          return (
            <li key={m.actor_id} data-testid={`appeal-panel-member-${m.actor_id}`}>
              <p>
                {m.actor_display}: {vote === undefined ? t.case.notVoted : open ? t.case.votedFor[vote.vote] : t.case.voted}
              </p>
              {vote !== undefined && (open || vote.rationale_withheld !== null) ? <NoteText note={vote.rationale} withheld={vote.rationale_withheld} /> : null}
            </li>
          );
        })}
      </ul>
      {!open && c.votes.some((v) => v.rationale_withheld === null) ? (
        <p className="mt-1 text-xs opacity-70" data-testid="appeal-notes-hidden">
          {t.case.notesHidden}
        </p>
      ) : null}
    </section>
  );
}

// ── What this person may do ───────────────────────────────────────────────────────────────────────────────────────────────────────

type Held = 'close' | 'final';

/**
 * ⭐ Story 6.43 — what the family sent, a paper taken in by hand, and the forms, under ONE key (DL10): opened words stay while the case is read again, and go when the
 * step or the reader's own act moves. What was opened goes with a final "no" (DL12).
 */
function CaseWork(props: Omit<Parameters<typeof CaseActs>[0], 'seen' | 'onUnread'>): ReactElement {
  const { pariwarId, c } = props;
  const [seen, setSeen] = useState<FamilySeen | null>(null);
  const [unread, setUnread] = useState(0);
  const appealed = c.journey !== null || c.trustee_decides || c.trustee_decided;
  return (
    <>
      {appealed ? <FamilyWords pariwarId={pariwarId} claimCaseId={c.claim_case_id} onSeen={setSeen} pointAt={unread} /> : null}
      {c.viewer.may_see_paper_form ? <TakeInPaper pariwarId={pariwarId} claimCaseId={c.claim_case_id} /> : null}
      <CaseActs {...props} seen={seen} onUnread={() => setUnread((n) => n + 1)} />
    </>
  );
}

/** Every form the server allows — together, because ONE act is in flight and ONE code is waited for at a time. */
function CaseActs({ pariwarId, c, stale, seen, onDone, onError, onUnread }: { pariwarId: string; c: Case; stale: boolean; seen: FamilySeen | null; onUnread: () => void; onDone: (words: string) => void; onError: (words: string | null) => void }): ReactElement | null {
  const claim = c.claim_case_id;
  const review = useReviewAppealStage1(pariwarId, claim);
  const openPanel = useOpenAppealPanel(pariwarId, claim);
  const vote = useCastAppealVote(pariwarId, claim);
  const close = useFinalizeAppealPanel(pariwarId, claim);
  const cancel = useCancelAppealPanel(pariwarId, claim);
  const final = useDecideAppealStage3(pariwarId, claim);
  const [pending, setPending] = useState<PendingWrite<Held>>(null);
  const holds = useRef(0);
  const generations = useHoldGenerations();
  const heldRef = useRef<HTMLDivElement>(null);
  // ⭐ What was opened is read AT SEND TIME: a final "no" held for a code goes out after the decider may have opened more.
  const seenRef = useRef(seen);
  seenRef.current = seen;
  const actsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The pressed button is disabled while a code is waited for: focus goes to what asks for it.
    if (pending !== null) heldRef.current?.focus();
  }, [pending]);

  const v = c.viewer;
  if (!(v.may_review || v.may_open_panel || v.may_vote || v.may_close_vote || v.may_cancel_panel || v.may_decide_final)) return null;

  /** Send one act; say what happened. `held` — the act may be answered with a request for a code. */
  function run<Body, Result>(act: { mutate: (body: Body, opts: { onSuccess: (r: Result) => void; onError: (e: unknown) => void }) => void }, body: Body, words: (r: Result) => string, held?: Held): void {
    const at = held === undefined ? null : generations.snapshot(held);
    onError(null);
    act.mutate(body, {
      onSuccess: (r) => {
        setPending(null);
        onDone(words(r));
      },
      onError: (err) => {
        if (held !== undefined && at !== null && needsStepUp(err)) {
          // An edit made while it was in flight: what a code would send is no longer what is on screen.
          if (!generations.isCurrent(at)) return;
          holds.current += 1;
          setPending({ owner: held, id: holds.current, label: t.form.held[held], retry: () => run(act, body, words, held) });
          return;
        }
        setPending(null);
        onError(appealErrorWords(err));
        if (err instanceof ApiError && err.code === APPEAL_FAMILY_UNREAD) onUnread();
      },
    });
  }
  const edited = (held: Held) => (): void => {
    generations.bump(held);
    setPending((p) => (p?.owner === held ? null : p));
  };
  const nothingHeld = (): void => undefined;
  const reversedWords = (state: string): string => (state === 'closed' ? t.notice.closed : t.notice.reversed);

  const sending = review.isPending || openPanel.isPending || vote.isPending || close.isPending || cancel.isPending || final.isPending;
  // A held act keeps its OWN form editable (an edit drops it — AC9); every other control waits.
  const busy = sending || stale;
  const busyFor = (own: Held | null): boolean => busy || (pending !== null && pending.owner !== own);
  const names = new Map(c.session?.panel.map((m) => [m.actor_id, m.actor_display]));
  const voted = new Set(c.votes.map((x) => x.voter_actor_id));

  return (
    <div ref={actsRef} tabIndex={-1} className="flex flex-col gap-3" data-testid="appeal-acts">
      {v.may_review ? (
        <ReviewForm busy={busyFor(null)} sending={review.isPending} onEdit={nothingHeld} onSubmit={(b) => run(review, b, (r) => (r.reversed ? reversedWords(r.claim_state) : t.notice.passedToPanel))} />
      ) : null}
      {v.may_open_panel ? <ChoosePanel pariwarId={pariwarId} claim={claim} busy={busyFor(null)} sending={openPanel.isPending} onSubmit={(b) => run(openPanel, b, () => t.notice.panelOpened)} /> : null}
      {v.may_vote ? <VoteForm ownVote={v.own_vote} busy={busyFor(null)} sending={vote.isPending} onEdit={nothingHeld} onSubmit={(b) => run(vote, b, () => t.notice.voteSaved)} /> : null}
      {v.may_close_vote && c.tally !== null ? (
        <CloseVoteForm
          tally={c.tally}
          notVoted={[...names].filter(([id]) => !voted.has(id)).map(([, name]) => name)}
          busy={busyFor('close')}
          sending={close.isPending}
          held={pending?.owner === 'close'}
          onEdit={edited('close')}
          onSubmit={(b) => run(close, b, (r) => (r.outcome === 'reversed' ? reversedWords(r.claim_state) : t.notice.passedToFinal), 'close')}
        />
      ) : null}
      {v.may_decide_final ? (
        <FinalForm
          tookPartName={v.took_part ? v.display : null}
          busy={busyFor('final')}
          sending={final.isPending}
          held={pending?.owner === 'final'}
          onEdit={edited('final')}
          onSubmit={(b) =>
            run(
              { mutate: (body: typeof b, opts: Parameters<typeof final.mutate>[1]) => final.mutate(body.decision === 'upheld' && seenRef.current !== null ? { ...body, family_seen: seenRef.current } : body, opts) },
              b,
              (r: Parameters<NonNullable<NonNullable<Parameters<typeof final.mutate>[1]>['onSuccess']>>[0]) => (r.reversed ? reversedWords(r.claim_state) : t.notice.stands),
              'final',
            )
          }
        />
      ) : null}
      {pending !== null ? (
        <div ref={heldRef} tabIndex={-1}>
          <StepUpPanel
            key={holdKey(pending)}
            context={pending.owner === 'close' ? APPEAL_STAGE2_FINALIZE_STEP_UP_CONTEXT : APPEAL_STAGE3_DECIDE_STEP_UP_CONTEXT}
            pending={pending}
            onDone={() => setPending(null)}
            onCancel={() => {
              generations.bump(pending.owner);
              setPending(null);
              actsRef.current?.focus();
            }}
            testId="appeal-step-up"
          />
        </div>
      ) : null}
      {v.may_cancel_panel ? <CancelPanelForm busy={busyFor(null)} sending={cancel.isPending} onEdit={nothingHeld} onSubmit={(b) => run(cancel, b, () => t.notice.panelCancelled)} /> : null}
    </div>
  );
}

function ChoosePanel({ pariwarId, claim, busy, sending, onSubmit }: { pariwarId: string; claim: string; busy: boolean; sending: boolean; onSubmit: (b: { panel_actor_ids: string[] }) => void }): ReactElement {
  const people = useAppealEligiblePanel(pariwarId, claim);
  if (people.data === undefined && people.isError) {
    return (
      <p role="alert" className="text-sm" data-testid="appeal-people-error">
        {t.form.peopleError}{' '}
        <button type="button" className="underline" onClick={() => void people.refetch()}>
          {t.form.peopleRetry}
        </button>
      </p>
    );
  }
  const tooFew = people.data !== undefined && people.data.people.length < APPEAL_PANEL_MIN_MEMBERS;
  // ONE region that stays while the names load, so S24 is announced when it takes the loading line's place.
  return (
    <>
      <p role="status" className="text-sm empty:hidden" data-testid={tooFew ? 'appeal-panel-too-few' : 'appeal-people-status'}>
        {people.data === undefined ? t.form.peopleLoading : tooFew ? t.form.tooFew : ''}
      </p>
      {people.data !== undefined && !tooFew ? <OpenPanelForm people={people.data.people} busy={busy} sending={sending} onEdit={() => undefined} onSubmit={onSubmit} /> : null}
    </>
  );
}
