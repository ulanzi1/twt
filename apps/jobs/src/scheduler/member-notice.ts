// Telling the members of an audience something, ONCE, by an app notification — the one core for polls and news (Story 10.31, Task 2).
//
// Written for polls (Story 7.29; `2026-12-30-741` DL1 to DL5, `2026-12-30-744`) and moved here when news became its second user (`2026-12-31-752` DL0,
// DL3, DL6). What is told, to whom and until when is the caller's ({@link MemberNoticeSpec}); who is owed the message, and that nobody gets it twice,
// is decided here and nowhere else.
//
// ── ⭐ A NOTICE THAT IS NOT LOST, AND NEVER SENT TWICE ─────────────────────────────────────────────────────────────────────────────
// A job may run many times for one subject: queued by the act, and again by a check every 15 minutes until the notice is FINISHED. Four keys in
// `idempotency_keys` carry that, and there is no table of its own:
//   · `memberKey`  this member was told, or it is not certain that they were not. ⚠ It outlives the time in which the notice is due (`marksUntil`): a
//                  mark that the hourly clean-up took away before that would tell everyone again.
//   · `retryKey`   a run could NOT reach this member. They have no mark, and come after every member not yet tried, so that retries never fill a run
//                  ahead of those nobody has tried. 24 hours after `retryFrom` they are not tried again.
//   · `runKey`     one run at a time. ⛔ Not what prevents a second message: it can expire under a run that hangs.
//   · `doneKey`    finished. The check leaves the subject alone, and a job still in the queue does nothing.
// A member is marked just before THEIR send, ⛔ not all of them at the start: a run that dies leaves out one member, not the rest.
// "Never twice" wins over "surely once" (DL2): a mark is given back only where it is CERTAIN that nothing was sent ({@link nothingWasSent}).
//
// ⛔ ONLY AN APP NOTIFICATION (`-744`, `-752` DL0): never a member's own WhatsApp, Telegram or SMS, and their mobile number is not read. So this file
// resolves the push targets by itself, and does not call `resolveMemberDeliveryContext`.

import {
  DEFAULT_PROVIDER_REGISTRY,
  isUnrecoverableTokenRejection,
  PUSH_NOT_PROVISIONED_CODE,
  type Channel,
  type ChannelProvider,
  type SendResult,
} from '@twt/channels';
import type { Alert } from '@twt/contracts';
import { type Db, deviceToken, idempotency, type ids, member as memberDomain, notifications, withPariwarScope } from '@twt/domain';
import { DEFAULT_LOCALE, type Locale } from '@twt/i18n';
import { getLogger } from '@twt/logger';

import { fanOutAlert, serializeFanOutResult, type ContributionNotifyDeps } from './contribution-notify.js';

const MINUTE_MS = 60_000;
/** How long the run mark holds. ⚠ As long as pg-boss lets a job run before it starts it again. */
const RUN_MARK_SECONDS = 15 * 60;
/** A run stops by itself after this, between two members; the next check goes on from there. ⛔ It never relies on being cut off. */
export const MEMBER_NOTICE_RUN_BUDGET_MS = 10 * MINUTE_MS;
/** How long members who could not be reached are tried again, from `retryFrom` (DL3). */
export const MEMBER_NOTICE_RETRY_WINDOW_MS = 24 * 60 * MINUTE_MS;
/** How many members are looked up at once. */
const CHUNK = 500;

/**
 * The answers that PROVE the message was not taken: Google's push service refused it, or our side could not sign in to it, so no request was made
 * (`app/invalid-credential`; `-744`'s dated line of 2026-12-31), or has no key at all ({@link PUSH_NOT_PROVISIONED_CODE}, Story 5.15). ⛔ Every other one proves nothing: after a timeout, a network error, an
 * `internal-error` or an unknown code the message may have arrived, and that member is not sent it again (DL2).
 */
export const PUSH_NOT_SENT_CODES: ReadonlySet<string> = new Set([
  'messaging/message-rate-exceeded',
  'messaging/device-message-rate-exceeded',
  'messaging/server-unavailable',
  'messaging/third-party-auth-error',
  'messaging/authentication-error',
  'messaging/mismatched-credential',
  'app/invalid-credential',
  PUSH_NOT_PROVISIONED_CODE,
]);

/** What a push provider answered for ONE phone, or that it threw. */
export type PushAnswer = Pick<SendResult, 'status' | 'detail'> | 'threw';

/** This phone's registration is dead: nothing was sent to it, and nothing ever will be. */
function isGone(answer: PushAnswer): boolean {
  return answer !== 'threw' && answer.status === 'rejected' && isUnrecoverableTokenRejection({ ...answer, channel: 'push', provider: 'fcm', providerMessageId: null });
}

const describeAnswers = (answers: readonly PushAnswer[]): string => answers.map((a) => (a === 'threw' ? a : (a.detail ?? a.status))).join(', ');

/**
 * PURE: is it certain that no phone of this member got the message, and is it worth trying again? Every answer must be a refusal that proves it, and
 * at least one must be a passing one: a member all of whose phones are gone for good is not tried again.
 * ⚠ `rejected` alone proves nothing: the push providers answer it for every failure, also a timeout.
 */
export function nothingWasSent(answers: readonly PushAnswer[]): boolean {
  let passing = false;
  for (const answer of answers) {
    if (answer === 'threw' || answer.status !== 'rejected') return false;
    if (isGone(answer)) continue;
    const code = /^transient:(.*)$/.exec(answer.detail ?? '')?.[1];
    if (code === undefined || !PUSH_NOT_SENT_CODES.has(code)) return false;
    passing = true;
  }
  return passing;
}

type Registry = Readonly<Record<Channel, readonly ChannelProvider[]>>;

/** The same registry, whose push providers also hand each answer to `note`: the fan-out's own result keeps the LAST phone's only. */
function notingPushAnswers(registry: Registry, note: (answer: PushAnswer) => void): Registry {
  return {
    ...registry,
    push: registry.push.map((provider) => ({
      id: provider.id,
      channel: provider.channel,
      scope: provider.scope,
      getStatus: (messageId) => provider.getStatus(messageId),
      async send(rendered, target) {
        try {
          const result = await provider.send(rendered, target);
          note(result);
          return result;
        } catch (err) {
          note('threw');
          throw err;
        }
      },
    })),
  };
}

/** One language's title and text. */
export interface NoticeCopy {
  readonly title: string | null;
  readonly body: string | null;
}

/** The title and text in this language; BOTH in the other one when either is blank. ⛔ A message never mixes two languages (7.29 AC 7). */
export function noticeCopy(copy: Readonly<Record<Locale, NoticeCopy>>, locale: Locale): { title: string; body: string } {
  const text = (l: Locale): { title: string; body: string } => ({ title: copy[l].title ?? '', body: copy[l].body ?? '' });
  const whole = (l: Locale): boolean => text(l).title.trim() !== '' && text(l).body.trim() !== '';
  const other: Locale = locale === 'hi' ? 'en' : 'hi';
  return text(whole(locale) || !whole(other) ? locale : other);
}

/** The cap on a message's text: a teaser, not the whole. */
const NOTICE_BODY_MAX = 240;

/**
 * Cut to `maxLen` code points, the "…" included, and only between two characters as a reader sees them: a Devanagari syllable or an emoji is several
 * code points, and half of one is a different letter.
 */
export function truncateNoticeBody(text: string, maxLen: number = NOTICE_BODY_MAX): string {
  if (Array.from(text).length <= maxLen) return text;
  let kept = '';
  let length = 0;
  for (const { segment } of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)) {
    length += Array.from(segment).length;
    if (length > maxLen - 1) break;
    kept += segment;
  }
  return `${kept}…`;
}

export interface MemberNoticeDeps {
  /** The shipped contribution-notify fan-out deps (BYPASSRLS pool + member Tier-1 crypto + audit). */
  readonly notify: ContributionNotifyDeps;
  readonly clock: () => Date;
  readonly onAlarm?: (message: string) => void;
}

/** What differs between one notice and another. */
export interface MemberNoticeSpec {
  /** The job and the thing it tells of, for alarms and logs: `survey-publish`, `survey`. */
  readonly job: string;
  readonly subject: string;
  readonly subjectId: string;
  readonly pariwarId: ids.PariwarId;
  /** ⛔ Never respell a key that is in use: a member whose mark is no longer found is told again. */
  readonly memberKey: (memberId: string) => string;
  readonly retryKey: (memberId: string) => string;
  readonly runKey: string;
  readonly doneKey: string;
  /** The start of the 24 hours in which a member who was not reached is tried again, and its name in an alarm. */
  readonly retryFrom: Date;
  readonly retryFromWords: { readonly since: string; readonly from: string };
  /** How long the marks are kept. ⚠ Well past the last moment at which `stillDue` can be true. */
  readonly marksUntil: Date;
  /** Who is told. Asked once in each run. */
  readonly readAudience: (db: Db, now: Date) => Promise<readonly string[]>;
  /** The message for ONE member. ⚠ Its `alert_category` literal stays in the caller's file (`alert-published-producers.test.ts`). */
  readonly buildAlert: (memberId: string, now: Date, locale: Locale) => Alert;
  /** Asked again before each send: the thing may be stopped, or its time may pass, while the notice is going out. */
  readonly stillDue: (db: Db, now: Date) => Promise<boolean>;
}

export type MemberNoticeResult =
  | { readonly notified: false; readonly reason: 'running' | 'finished' }
  | {
      readonly notified: true;
      readonly memberCount: number;
      /** Members this run sent to, or marked without being certain. */
      readonly told: number;
      /** Members for whom it is certain that nothing was sent: the next check tries them again, for 24 hours. */
      readonly toRetry: number;
      /** Marked, though no answer proves that the message was taken. */
      readonly unproven: number;
      /** Why the run ended before the last member. `over`: the notice is no longer due. */
      readonly stopped?: 'budget' | 'settings' | 'over';
      /** The notice is finished, by this run. */
      readonly finished: boolean;
    };

/** One run. ⚠ The caller has made sure that the notice is due. */
export async function runMemberNotice(deps: MemberNoticeDeps, spec: MemberNoticeSpec): Promise<MemberNoticeResult> {
  const { clock } = deps;
  // ⚠ The store runs on the job's own clock: a lifetime counted from `marksUntil` by one clock and checked by another can be negative.
  const store = idempotency.createKeyedStore(deps.notify.pool, { clock });
  const startedAt = clock();
  if ((await store.claim(spec.runKey, RUN_MARK_SECONDS)) !== 'acquired') return { notified: false, reason: 'running' };
  try {
    // ⚠ Read UNDER the run mark: read before it, a run could walk an audience that another had finished a moment earlier.
    if ((await store.inspect(spec.doneKey))?.status === 'completed') return { notified: false, reason: 'finished' };
    return await tellAudience(deps, spec, store, startedAt);
  } finally {
    // ⚠ Once it has expired it may be another run's: ⛔ not ours to drop.
    if (clock().getTime() - startedAt.getTime() < RUN_MARK_SECONDS * 1000) {
      await store.release(spec.runKey).catch((err: unknown) => {
        getLogger().warn(`[jobs] ${spec.job}: the run mark of ${spec.subject} ${spec.subjectId} could not be dropped; it expires by itself — ${String(err)}`);
      });
    }
  }
}

/** Walk the audience once: first those not yet tried, then, during the first 24 hours, those a run could not reach. ⛔ No transaction is open while a message is being sent: the pool has 2 connections. */
async function tellAudience(
  deps: MemberNoticeDeps,
  spec: MemberNoticeSpec,
  store: idempotency.KeyedStore,
  startedAt: Date,
): Promise<MemberNoticeResult> {
  const { notify, clock } = deps;
  const { job, pariwarId } = spec;
  /** `survey <id>`: what an alarm is about. */
  const about = `${spec.subject} ${spec.subjectId}`;
  const alarm = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  const scoped = <T>(read: (db: Db) => Promise<T>): Promise<T> => withPariwarScope(notify.pool, pariwarId, read);
  const markSeconds = Math.ceil((spec.marksUntil.getTime() - startedAt.getTime()) / 1000);

  const audience = await scoped((db) => spec.readAudience(db, startedAt));

  let told = 0;
  let toRetry = 0;
  let firstFault: string | null = null;
  /** Marked, though no answer proves that the message was taken. */
  let unproven = 0;
  let firstUnproven: string | null = null;
  let stopped: 'budget' | 'settings' | 'over' | undefined;
  let languageAlarmed = false;
  let registry: Registry | null = null;
  let answers: PushAnswer[] = [];
  const retryOver = (): boolean => clock().getTime() >= spec.retryFrom.getTime() + MEMBER_NOTICE_RETRY_WINDOW_MS;

  /** Nothing reached this member. ⚠ If this cannot be written they only count as not yet tried. */
  const notReached = async (memberId: string): Promise<void> => {
    toRetry += 1;
    await store.claim(spec.retryKey(memberId), markSeconds).catch((err: unknown) => {
      getLogger().warn(`[jobs] ${job}: a member to try again could not be noted (${about}) — ${String(err)}`);
    });
  };

  /** Send to these members, one by one. `false`: the run stops here (`stopped` says why). */
  const tell = async (owed: readonly string[]): Promise<boolean> => {
    if (owed.length === 0) return true;
    const languages = await scoped(async (db) => {
      const known = await memberDomain.readMemberTextLanguages(db, { pariwarId, memberIds: owed });
      if (known !== null) return known;
      if (!languageAlarmed) {
        languageAlarmed = true;
        alarm(`[jobs] ${job}: pariwar ${pariwarId} has no passport, so no default language; members who never chose get ${DEFAULT_LOCALE} (${about})`);
      }
      // ⚠ No default does not take away the choice a member made.
      return memberDomain.readMemberChosenLanguages(db, { pariwarId, memberIds: owed });
    });

    for (const memberId of owed) {
      if (clock().getTime() - startedAt.getTime() >= MEMBER_NOTICE_RUN_BUDGET_MS) {
        stopped = 'budget';
        return false;
      }
      if (registry === null) {
        // ⭐ Once per run and BEFORE any mark. Loaded inside the fan-out, one fault here would have marked every member told with nothing sent.
        try {
          registry = notingPushAnswers(
            notify.resolveProviders ? await notify.resolveProviders({ pariwarId, category: 'alert_published' }) : DEFAULT_PROVIDER_REGISTRY,
            (answer) => answers.push(answer),
          );
        } catch (err) {
          stopped = 'settings';
          alarm(`[jobs] ${job}: the channel settings of pariwar ${pariwarId} could not be loaded; nobody is marked and the next check tries again (${about}) — ${String(err)}`);
          return false;
        }
      }

      const key = spec.memberKey(memberId);
      let send: { readonly alert: Alert; readonly push: Awaited<ReturnType<typeof notifications.resolvePushTargets>> };
      try {
        const push = await scoped(async (db) => {
          // ⭐ Asked again before each send (Story 7.22): the words being sent may be the very mistake a poll is stopped for.
          if (!(await spec.stillDue(db, clock()))) return null;
          return notifications.resolvePushTargets(db, notify.encryption, pariwarId, 'member', memberId);
        });
        if (push === null) {
          stopped = 'over';
          return false;
        }
        // ⚠ A phone IS registered. None here means that its registration could not be read (a key-service fault): ⛔ not "this member has no phone".
        if (push.length === 0) throw new Error('no registered phone of this member could be read');
        send = { alert: spec.buildAlert(memberId, startedAt, languages.get(memberId) ?? DEFAULT_LOCALE), push };
        if ((await store.claim(key, markSeconds)) !== 'acquired') continue; // another run took them
      } catch (err) {
        // Nothing was sent, and there is no mark.
        firstFault ??= String(err);
        await notReached(memberId);
        continue;
      }

      answers = [];
      const loaded = registry;
      try {
        const result = await fanOutAlert({ ...notify, resolveProviders: () => Promise.resolve(loaded) }, send.alert, {
          targets: { push: send.push, whatsapp: null, sms: null, telegram: null },
          costToggleEnabled: false,
          lastEngagementAt: null,
        });
        if (nothingWasSent(answers)) {
          firstFault ??= `the push service did not take the message (${describeAnswers(answers)})`;
          await store.release(key).catch((err: unknown) => {
            alarm(`[jobs] ${job}: the mark of a member who was not told could not be dropped, so they will not be tried again (${about}) — ${String(err)}`);
          });
          await notReached(memberId);
          continue;
        }
        told += 1;
        // Neither taken by one phone, nor every phone gone: an outage looks like this, and ⛔ must not be silent.
        if (!answers.some((a) => a !== 'threw' && a.status === 'accepted') && !(answers.length > 0 && answers.every(isGone))) {
          unproven += 1;
          firstUnproven ??= answers.length === 0 ? 'no phone was sent to' : describeAnswers(answers);
        }
        await store.recordResult(key, serializeFanOutResult(result)).catch((err: unknown) => {
          alarm(`[jobs] ${job}: a member's result could not be recorded; their mark stands (${about}) — ${String(err)}`);
        });
      } catch (err) {
        // ⛔ The mark stays: the message may have gone (DL2).
        told += 1;
        alarm(`[jobs] ${job}: the send to member ${memberId} failed and may have gone out; they are not sent it again (${about}) — ${String(err)}`);
      }
    }
    return true;
  };

  /** Members a run could not reach before: after everyone not yet tried. */
  const again: string[] = [];
  for (let from = 0; from < audience.length; from += CHUNK) {
    const chunk = audience.slice(from, from + CHUNK);
    const reachable = await scoped((db) => deviceToken.listMembersWithActiveDevice(db, pariwarId, chunk));
    if (reachable.size === 0) continue;
    // ⚠ By the exact keys, and whatever their state: a mark left `pending` by a run that died is a member who may have been told.
    const { rows } = await notify.pool.query<{ key: string }>('SELECT key FROM idempotency_keys WHERE key = ANY($1::text[])', [
      [...reachable].flatMap((m) => [spec.memberKey(m), spec.retryKey(m)]),
    ]);
    const found = new Set(rows.map((r) => r.key));
    const owed = chunk.filter((m) => reachable.has(m) && !found.has(spec.memberKey(m)));
    again.push(...owed.filter((m) => found.has(spec.retryKey(m))));
    if (!(await tell(owed.filter((m) => !found.has(spec.retryKey(m)))))) break;
  }
  if (stopped === undefined) {
    if (retryOver()) {
      toRetry += again.length; // certainly not told, and given up
    } else {
      for (let from = 0; from < again.length; from += CHUNK) {
        if (!(await tell(again.slice(from, from + CHUNK)))) break;
      }
    }
  }

  // ⛔ Not when the run stopped: somebody was not tried yet, or its time is over and the check no longer finds it.
  const finished = stopped === undefined && (toRetry === 0 || retryOver());
  if (unproven > 0) {
    alarm(`[jobs] ${job}: ${unproven} members may not have been told of ${about}: nothing proves it either way, so they are not sent it again. The first: ${firstUnproven ?? 'unknown'}`);
  }
  if (toRetry > 0) {
    const then = retryOver() ? `24 hours have passed since ${spec.retryFromWords.since}, so they are not tried again` : `the next check tries them again, for 24 hours from ${spec.retryFromWords.from}`;
    alarm(`[jobs] ${job}: ${toRetry} members were certainly not told of ${about}; ${then}${firstFault === null ? '' : `. The first: ${firstFault}`}`);
  }
  if (finished) await recordFinished(store, spec.doneKey, markSeconds);
  return { notified: true, memberCount: audience.length, told, toRetry, unproven, finished, ...(stopped === undefined ? {} : { stopped }) };
}

/** ⚠ Two writes. A run that died between them left the key `pending`: `already_claimed` is then no reason to stop. */
async function recordFinished(store: idempotency.KeyedStore, key: string, seconds: number): Promise<void> {
  await store.claim(key, seconds);
  try {
    await store.recordResult(key, { finished: true });
  } catch (err) {
    if ((await store.inspect(key))?.status !== 'completed') throw err; // else another run was first
  }
}
