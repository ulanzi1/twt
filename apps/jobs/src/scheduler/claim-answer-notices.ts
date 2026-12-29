// The ANSWER TEXT — the daily SWEEP and the SMS CHILD — Story 6.42 (Task 5; AC1, AC3–AC6, AC8–AC11; `2026-12-28-699` Q1 A / Q2 A and `2026-12-29-712`,
// Trustee-ratified; `2026-12-29-711` DL1–DL15). `claim-suspicion-notices.ts` step for step (its header says why each step is where it is).
//
// ONE text, the same words, to the claimant of the claim, each time a request for support is approved, refused or its review answered. It says that
// there is an answer, ⛔ what it is. WHAT an answer is, WHO is texted and WHEN one is skipped is the domain's (`answer-notice.ts`), ⛔ here.
//
// ── The sweep, daily 10:00 IST ──
//   (1) the config: the gateway and BOTH locales' template ids (+ their pre-flight) once per run (a claim's language is known only under its lock);
//       the helpline per Pariwar, memoised. A gap HOLDS: ⛔ enqueued, ⛔ NEW row; once it is fixed, every answer still due is sent;
//   (2) THE PARK: a stalled `attempting` row of a HELD Pariwar is parked, ⛔ given up; (3) THE GIVE-UP, over the un-held Pariwars, after three IST days;
//   (4) the due answers, paged: ⭐ a refusal on SUSPICION is recorded as skipped HERE, before the config is asked (DL14 — a held child writes
//       nothing, and staff can revise the reason later); any other answer ⇒ ONE child; (5) ONE alarm for the held answers.
// ── The child ──
//   the config again (a race guard) → the name mode → the CLAIMING transaction (`beginAnswerNotice`) → COMMIT → the name → the number → its keyed hash
//   → the send → compare-and-set. It throws ONLY on a transient failure (pg-boss retries the SAME job, which re-claims its own row at once).
// ⚠ AT-LEAST-ONCE: a crash after a gateway accept may produce a second text; `attempt_count` records it.
// ⛔ Never `dispatch()`, ⛔ the undelivered ladder. ⛔ NOTHING here writes a claim decision, event or state. ⛔ No number and ⛔ no name in a payload, a
// log line or an alarm — ids only.

import { claim as claimDomain, ids, withPariwarScope, type Db } from '@twt/domain';
import { getLogger } from '@twt/logger';
import { QUEUE_NAMES, type Job, type JobEnvelope, type QueueClient } from '@twt/queue';
import type pg from 'pg';

import {
  CLAIM_ANSWER_SMS_LOCALES,
  CLAIM_ANSWER_SMS_TEMPLATES,
  renderClaimAnswerSms,
} from './claim-answer-sms-templates.js';
import {
  CHILD_RETRY_DELAY_SECONDS,
  CHILD_RETRY_LIMIT,
  CLAIM_CORRECTION_TZ,
  CORRECTION_SWEEP_EXPIRE_SECONDS,
  CORRECTION_SWEEP_RETRY,
  DEFAULT_CORRECTION_SWEEP_BUDGET_MS,
  DEFAULT_CORRECTION_SWEEP_MAX_RUNS,
  DEFAULT_CORRECTION_SWEEP_RUN_LIMIT,
  ClaimCorrectionTransientError,
} from './claim-correction-reminders.js';
import { helplineNotCallbackNumberWarning, sendClaimDltSms, smsPreflightGap } from './claim-dlt-sms-send.js';
import { deceasedNameForSms, readDeceasedNameMode, type DeceasedNameMode } from './claim-sms-deceased-name.js';
import { configSet, helplineGap, sampleIds, type ClaimSuspicionNoticeDeps } from './claim-suspicion-notices.js';

/** The suspicion notices' deps, unchanged. */
export type ClaimAnswerNoticeDeps = ClaimSuspicionNoticeDeps;

/** The child's payload — ids ONLY. */
export interface AnswerNoticePayload {
  readonly claimCaseId: string;
  readonly answerEventVersion: number;
}

const alarmOf = (deps: ClaimAnswerNoticeDeps): ((m: string) => void) => deps.onAlarm ?? ((m: string): void => getLogger().warn(m));

/** The gateway + both locales' template ids (+ their pre-flight) — `null` when ready, else the gap (ids-only wording). */
async function templateConfigGap(deps: ClaimAnswerNoticeDeps): Promise<string | null> {
  if (!deps.smsAppClient.isConfigured()) return 'config:sms_gateway_unconfigured';
  for (const locale of CLAIM_ANSWER_SMS_LOCALES) {
    const entry = CLAIM_ANSWER_SMS_TEMPLATES[locale];
    const id = await configSet(deps, entry.dltTemplateIdConfigKey);
    if (id.state === 'fault') return 'config:secret_manager';
    if (id.state === 'missing') return `config:dlt_template_id_missing:${locale}`;
    const gap = await smsPreflightGap(deps.smsPreflight, { text: entry.registeredText, slots: entry.slots }, entry.dltTemplateIdConfigKey, id.value);
    if (gap !== null) return gap;
  }
  return null;
}

// ── The SWEEP ─────────────────────────────────────────────────────────────────────────────────────────────────

export interface AnswerNoticeSweepResult {
  readonly scanned: number;
  readonly enqueued: number;
  /** DL14 — refusals on suspicion recorded as skipped by THIS run. */
  readonly suspicionSkipped: number;
  /** Answers held by a config gap — ⛔ enqueued, ⛔ NEW row written. */
  readonly heldForConfig: number;
  /** In-flight rows newly parked by a hold. */
  readonly parkedForConfig: number;
  readonly finalisedStuck: number;
  readonly budgetExhausted: boolean;
}

type EnqueueBoss = Pick<QueueClient, 'send'>;

/** ⭐ THE DAILY SWEEP. See the module header. One answer's failure never costs another its text; the next run retries it. */
export async function runAnswerNoticeSweep(deps: ClaimAnswerNoticeDeps, boss: EnqueueBoss): Promise<AnswerNoticeSweepResult> {
  const alarm = alarmOf(deps);
  const now = deps.now?.() ?? new Date();
  const limit = Math.min(claimDomain.ANSWER_NOTICE_PAGE_CAP, Math.max(1, deps.runLimit ?? DEFAULT_CORRECTION_SWEEP_RUN_LIMIT));
  const maxAnswers = Math.max(1, deps.maxRuns ?? DEFAULT_CORRECTION_SWEEP_MAX_RUNS);
  const clockMs = deps.elapsedClockMs ?? ((): number => performance.now());
  const startedMs = clockMs();
  const budgetMs = Math.max(0, deps.sweepBudgetMs ?? DEFAULT_CORRECTION_SWEEP_BUDGET_MS);
  const overBudget = (): boolean => clockMs() - startedMs > budgetMs;
  const allow: string[] | null = deps.pariwarAllowlist ? [...deps.pariwarAllowlist] : null;
  const empty: AnswerNoticeSweepResult = { scanned: 0, enqueued: 0, suspicionSkipped: 0, heldForConfig: 0, parkedForConfig: 0, finalisedStuck: 0, budgetExhausted: false };
  if (allow !== null && process.env['NODE_ENV'] === 'production') {
    alarm('[jobs] claim-answer-notice-sweep: REFUSED — `pariwarAllowlist` is set while NODE_ENV is production (it is test-only); nothing was swept');
    return empty;
  }
  if (allow !== null && allow.length === 0) {
    alarm('[jobs] claim-answer-notice-sweep: REFUSED — `pariwarAllowlist` is EMPTY (it would sweep ⛔ no tenant); nothing was swept');
    return empty;
  }

  // (1) The config — the templates ONCE per run, the helpline per Pariwar (one memo for every step below).
  const templateGap = await templateConfigGap(deps);
  if (templateGap !== null && templateGap.startsWith('config:sms_preflight_')) {
    const why = templateGap.startsWith('config:sms_preflight_transient')
      ? 'the MSG91 template could ⛔ be read — retried next run; the CAUSE is in the msg91-preflight log line'
      : 'the MSG91 template failed its pre-flight';
    alarm(`[jobs] claim-answer-notice-sweep: the answer texts are HELD this run — ${templateGap} (${why}; roster Row 32)`);
  }
  const helplineByPariwar = new Map<string, string | null>();
  const gapOf = async (pariwarId: string): Promise<string | null> => {
    if (templateGap !== null) return templateGap;
    if (!helplineByPariwar.has(pariwarId)) helplineByPariwar.set(pariwarId, await helplineGap(deps, pariwarId));
    return helplineByPariwar.get(pariwarId) ?? null;
  };

  // (2) THE PARK, before (3) THE GIVE-UP. ⚠ Cross-tenant on the BYPASSRLS pool, DELIBERATELY — the reasoning is at each domain function.
  let budgetExhausted = false;
  const held: ids.PariwarId[] = [];
  const unheld: ids.PariwarId[] = [];
  for (const pariwarId of await claimDomain.listStalledAnswerNoticePariwars(deps.pool, { now, allow })) {
    if (overBudget()) {
      budgetExhausted = true;
      break;
    }
    ((await gapOf(pariwarId)) === null ? unheld : held).push(pariwarId);
  }
  const parked = await claimDomain.parkHeldAnswerNotices(deps.pool, { now, held });
  if (parked.length > 0) {
    alarm(
      `[jobs] claim-answer-notice-sweep: ${String(parked.length)} in-flight notice(s) newly PARKED — held by a config gap; ⛔ given up while held, ` +
        `re-tried once it is fixed (claims: ${sampleIds(parked)})`,
    );
  }
  const stuck = await claimDomain.expireExhaustedAnswerNotices(deps.pool, {
    cutoff: claimDomain.suspicionNoticeReclaimCutoff(now),
    now,
    pariwars: unheld,
  });
  if (stuck.length > 0) {
    alarm(
      `[jobs] claim-answer-notice-sweep: gave up ${String(stuck.length)} notice(s) still 'attempting' after ` +
        `${String(claimDomain.SUSPICION_NOTICE_RECLAIM_DAYS)} IST days — recorded 'error' (exhausted:attempting_three_days) (claims: ${sampleIds(stuck)})`,
    );
  }

  // (4) The due answers.
  let scanned = 0;
  let enqueued = 0;
  let suspicionSkipped = 0;
  let bounded = false;
  const heldClaims: string[] = [];
  const heldBy = new Set<string>();
  // ⭐ The hard bound counts the answers that cost this run work, ⛔ a HELD one: a held answer writes ⛔ row, so it is due again every day, and counting
  // it would let one Pariwar's gap use up the bound ahead of every other Pariwar.
  let worked = 0;
  let after: claimDomain.AnswerNoticeCursor | null = null;
  sweep: while (!budgetExhausted) {
    const page: readonly claimDomain.DueAnswerNotice[] = await claimDomain.selectDueAnswerNotices(deps.pool, { after, limit, allow });
    for (const due of page) {
      if (worked >= maxAnswers) {
        bounded = true;
        break sweep;
      }
      if (overBudget()) {
        budgetExhausted = true;
        break sweep;
      }
      scanned += 1;
      try {
        // ⭐ DL14 — BEFORE the config is asked. An `attempting` row goes to the child, which ends it `error`.
        if (due.suspicion && !due.hasAttemptingRow) {
          const recorded = await withPariwarScope(deps.pool, due.pariwarId, (_db: Db, client: pg.PoolClient) => claimDomain.recordSuspicionSkip(client, due));
          if (recorded === 'recorded') suspicionSkipped += 1;
          // `not_suspicion` ⇒ the reason was revised since the page was read: an ordinary refusal, like any other answer.
          if (recorded !== 'not_suspicion') {
            worked += 1;
            continue;
          }
        }
        const gap = await gapOf(due.pariwarId);
        if (gap !== null) {
          heldClaims.push(due.claimCaseId);
          heldBy.add(gap);
          continue;
        }
        worked += 1;
        const label = `${due.claimCaseId}:${String(due.answerEventVersion)}`;
        await boss.send(
          QUEUE_NAMES.CLAIM_ANSWER_NOTICE_SMS,
          {
            pariwarId: due.pariwarId,
            requestId: `claim.answer_notice:${label}`,
            actorId: null,
            traceId: `claim.answer_notice:${label}`,
            payload: { claimCaseId: due.claimCaseId, answerEventVersion: due.answerEventVersion },
          } satisfies JobEnvelope<AnswerNoticePayload>,
          {
            // ⚠ A LABEL only — the table is the dedup.
            singletonKey: label,
            retryLimit: CHILD_RETRY_LIMIT,
            retryDelay: CHILD_RETRY_DELAY_SECONDS,
            retryBackoff: true,
          },
        );
        enqueued += 1;
      } catch (err) {
        alarm(`[jobs] claim-answer-notice-sweep: answer ${String(due.answerEventVersion)} of claim ${due.claimCaseId} failed and is retried by the next run — ${String(err)}`);
      }
    }
    const last = page.at(-1);
    if (last === undefined || page.length < limit) break;
    after = { claimCaseId: last.claimCaseId, answerEventVersion: last.answerEventVersion };
  }

  // (5) ONE alarm for every answer a config gap held.
  if (heldClaims.length > 0) {
    alarm(
      `[jobs] claim-answer-notice-sweep: ${String(heldClaims.length)} answer text(s) HELD — ${[...heldBy].sort().join(', ')}; ` +
        `⛔ nothing was enqueued for them, and they will be sent once that is fixed (claims: ${sampleIds(heldClaims)})`,
    );
  }
  if (budgetExhausted) {
    alarm(`[jobs] claim-answer-notice-sweep: ran out of its ${String(Math.round(budgetMs / 60_000))}-minute budget after ${String(scanned)} answer(s) — the rest were ⛔ NOT swept today`);
  } else if (bounded) {
    alarm(`[jobs] claim-answer-notice-sweep: hit the hard bound of ${String(maxAnswers)} answers — the rest were ⛔ NOT swept today`);
  }
  return { scanned, enqueued, suspicionSkipped, heldForConfig: heldClaims.length, parkedForConfig: parked.length, finalisedStuck: stuck.length, budgetExhausted };
}

// ── The CHILD — one answer ─────────────────────────────────────────────────────────────────────────────────────

export type AnswerNoticeChildResult =
  | { readonly status: 'sent'; readonly outcome: string }
  | { readonly status: 'held_config'; readonly reason: string }
  | { readonly status: 'skipped'; readonly reason: string }
  | { readonly status: 'no_target'; readonly reason: string }
  | { readonly status: 'noop'; readonly reason: string };

/**
 * ⭐ ONE answer text. See the module header.
 * @throws ClaimCorrectionTransientError  a transient failure (pg-boss retries the SAME job)
 */
export async function runAnswerNoticeChild(
  deps: ClaimAnswerNoticeDeps,
  envelope: JobEnvelope<AnswerNoticePayload>,
  jobId: string,
): Promise<AnswerNoticeChildResult> {
  const alarm = alarmOf(deps);
  const now = deps.now?.() ?? new Date();
  const p = envelope.payload;
  const pid = envelope.pariwarId;
  const tag = `text of answer ${String(p.answerEventVersion)} of claim ${p.claimCaseId}`;
  if (pid === null || pid === '') {
    alarm(`[jobs] claim-answer-notice: missing pariwarId for the ${tag}`);
    return { status: 'noop', reason: 'missing_pariwar' };
  }
  const pariwarId = ids.pariwarId(pid);
  const claimCaseId = ids.claimId(p.claimCaseId);

  // The RACE GUARD — the sweep's checks again, BEFORE a row or a decrypt.
  const gap = (await templateConfigGap(deps)) ?? (await helplineGap(deps, pid));
  if (gap !== null) {
    alarm(`[jobs] claim-answer-notice: the ${tag} is HELD — ${gap}; ⛔ nothing written (the next sweep re-selects it)`);
    return { status: 'held_config', reason: gap };
  }

  let mode: DeceasedNameMode;
  try {
    mode = await readDeceasedNameMode(deps, pariwarId);
  } catch {
    alarm(`[jobs] claim-answer-notice: the name-mode read failed for the ${tag} — retrying`);
    throw new ClaimCorrectionTransientError(`[jobs] claim-answer-notice: transient mode_read_failed for claim ${p.claimCaseId}`);
  }

  // ── The CLAIMING transaction ──
  const begun = await withPariwarScope(deps.pool, pariwarId, (_db: Db, client: pg.PoolClient) =>
    claimDomain.beginAnswerNotice(client, { pariwarId, claimCaseId, answerEventVersion: p.answerEventVersion, jobId, now }),
  );
  switch (begun.kind) {
    case 'already_final':
    case 'held_by_other':
    case 'not_due':
    case 'waiting':
      return { status: 'skipped', reason: begun.kind };
    case 'skipped':
      return { status: 'skipped', reason: begun.detail };
    case 'expired':
      alarm(`[jobs] claim-answer-notice: the ${tag} — the re-check now fails after an attempt was claimed (a text may have gone); recorded 'error' (${begun.detail})`);
      return { status: 'skipped', reason: begun.detail };
    case 'no_target':
      alarm(`[jobs] claim-answer-notice: the ${tag} was NOT sent — recorded 'no_target' (${begun.detail})`);
      return { status: 'no_target', reason: begun.detail };
    case 'begun':
      break;
  }

  // ── After the commit: ⛔ KMS under the lock ──
  const inScope = <T>(fn: (d: Db) => Promise<T>): Promise<T> => withPariwarScope(deps.pool, pariwarId, fn);
  const finalise = async (input: Omit<Parameters<typeof claimDomain.finaliseAnswerNotice>[1], 'pariwarId' | 'noticeId' | 'jobId'>): Promise<void> => {
    const moved = await inScope((d) => claimDomain.finaliseAnswerNotice(d, { pariwarId, noticeId: begun.noticeId, jobId, ...input }));
    if (!moved) alarm(`[jobs] claim-answer-notice: the row of the ${tag} moved on before its finalise (the outcome was ${input.outcome})`);
  };
  const transient = async (detail: string): Promise<never> => {
    const noted = await inScope((d) => claimDomain.noteAnswerNoticeTransient(d, { pariwarId, noticeId: begun.noticeId, jobId, detail }));
    if (!noted) alarm(`[jobs] claim-answer-notice: the row of the ${tag} moved on before its transient note (${detail})`);
    throw new ClaimCorrectionTransientError(`[jobs] claim-answer-notice: transient ${detail} for claim ${p.claimCaseId}`);
  };
  const noTarget = async (detail: string): Promise<AnswerNoticeChildResult> => {
    await finalise({ outcome: 'no_target', detail, recipientVersionId: begun.recipient.versionId });
    const earlier = begun.attemptCount > 1 ? ` on attempt ${String(begun.attemptCount)} — a prior attempt was claimed and may have sent` : '';
    alarm(`[jobs] claim-answer-notice: the ${tag} was NOT sent — recorded 'no_target' (${detail})${earlier}`);
    return { status: 'no_target', reason: detail };
  };

  const name = await deceasedNameForSms(deps, { pariwarId, deceasedMemberId: begun.deceasedMemberId, mode });
  if (name.kind === 'no_name') return noTarget(claimDomain.answerNoticeDetail({ kind: 'name', reason: name.reason }));
  if (name.kind === 'decrypt_failed') return transient(claimDomain.answerNoticeDetail({ kind: 'pre_send', fault: 'decrypt_failed:kyc' }));
  // ⭐ ONE pair feeds BOTH `render` and `values`.
  const { member1, member2 } = name;

  let e164: string | null;
  try {
    e164 = await claimDomain.resolveCorrectionMobile(begun.recipient.mobileCiphertext, begun.recipient.source, pariwarId, deps.encryption);
  } catch {
    return transient(claimDomain.answerNoticeDetail({ kind: 'pre_send', fault: 'decrypt_failed:tier1' }));
  }
  if (e164 === null) return noTarget(claimDomain.answerNoticeDetail({ kind: 'no_target', reason: 'no_sendable_number' }));
  let hash: string;
  try {
    hash = await claimDomain.correctionNumberHash(e164, pariwarId, deps.encryption);
  } catch {
    return transient(claimDomain.answerNoticeDetail({ kind: 'pre_send', fault: 'hash_failed:tier1' }));
  }

  // ── The send ──
  const entry = CLAIM_ANSWER_SMS_TEMPLATES[begun.locale];
  const result = await sendClaimDltSms(deps, {
    dltTemplateIdConfigKey: entry.dltTemplateIdConfigKey,
    template: { text: entry.registeredText, slots: entry.slots },
    pariwarId: pid,
    e164,
    render: (helpline) => renderClaimAnswerSms(begun.locale, { member1, member2, helpline }),
    values: (helpline) => ({ member1, member2, helpline }),
    preflightFailOpen: false,
    correlation: { kind: 'an', rowId: begun.noticeId },
  });
  // The core's detail is RAW (a gateway code can be any string): ⛔ stored, alarmed or thrown as is.
  const detail = result.detail === null ? null : claimDomain.answerNoticeDetail({ kind: 'send', detail: result.detail });
  if (result.kind === 'transient') return transient(detail!);
  if (result.helplineNotCallbackNumber === true) alarm(helplineNotCallbackNumberWarning(pid, 'answer notice'));
  if (result.outcome !== 'accepted' && result.alarm) {
    alarm(`[jobs] claim-answer-notice: ${detail!} for the ${tag} — recorded error (fail-closed)`);
  }
  await finalise({
    outcome: result.outcome,
    providerMessageId: result.providerMessageId,
    detail,
    recipientVersionId: begun.recipient.versionId,
    recipientNumberHash: hash,
  });
  return { status: 'sent', outcome: result.outcome };
}

// ── Registration ─────────────────────────────────────────────────────────────────────────────────────────────

/** The daily cron — 10:00 IST, like the other claim texts (DL8). */
export const ANSWER_NOTICE_SWEEP_CRON = '0 10 * * *';

/** Register the two queues, their workers and the daily sweep. */
export async function registerClaimAnswerNoticeWorkers(
  boss: QueueClient,
  deps: ClaimAnswerNoticeDeps,
  opts: { readonly sweepCron?: string; readonly tz?: string } = {},
): Promise<void> {
  await boss.createQueue(QUEUE_NAMES.CLAIM_ANSWER_NOTICE_SMS);
  await boss.work(QUEUE_NAMES.CLAIM_ANSWER_NOTICE_SMS, async (jobs: Job[]) => {
    const results = [];
    for (const job of jobs) results.push(await runAnswerNoticeChild(deps, job.data as JobEnvelope<AnswerNoticePayload>, job.id));
    return { processed: results.length, results };
  });

  // ⚠ The expiry is set TWICE on purpose: `createQueue` keeps an existing queue's default, while `schedule` upserts its options on every boot.
  await boss.createQueue(QUEUE_NAMES.CLAIM_ANSWER_NOTICE_SWEEP, { expireInSeconds: CORRECTION_SWEEP_EXPIRE_SECONDS });
  await boss.work(QUEUE_NAMES.CLAIM_ANSWER_NOTICE_SWEEP, async (jobs: Job[]) => {
    try {
      const swept = await runAnswerNoticeSweep(deps, boss);
      getLogger().info({ ...swept, component: 'jobs', jobs: jobs.length }, 'claim-answer-notice-sweep tick');
      return swept;
    } catch (err) {
      getLogger().error({ component: 'jobs', err }, 'claim-answer-notice-sweep tick failed');
      throw err;
    }
  });
  await boss.schedule(
    QUEUE_NAMES.CLAIM_ANSWER_NOTICE_SWEEP,
    opts.sweepCron ?? ANSWER_NOTICE_SWEEP_CRON,
    {},
    { tz: opts.tz ?? CLAIM_CORRECTION_TZ, ...CORRECTION_SWEEP_RETRY, expireInSeconds: CORRECTION_SWEEP_EXPIRE_SECONDS },
  );
}
