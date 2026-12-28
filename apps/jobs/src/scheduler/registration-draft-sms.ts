// The text a person gets when a field worker starts a registration for them — Story 13.9 (Task 6; AC5; I9, I12). Every minute; at most once a draft.
//
// Built on the worker code's sweep (`field-worker-code-sms.ts`, whose header explains the row's life, the lease and why at most once). What differs:
//   · The draft is re-read UNDER ITS LOCK right after the claim, and a row whose draft is gone, expired, decided or stopped ends there
//     (`skipped_draft_gone`, no alarm). ⛔ The worker's STATE: someone suspended after starting still has the text sent, because the draft stays
//     finishable on the ground that the person was told (QE9; TR20).
//   · Two values are opened, of two classes: the WORKER's name, for the text, and the person's number. Each has its own audit line, written first.
//   · Every check of the settings runs BEFORE the first of them, on a made-up name: a missing template id costs no audit line and no key call.
//   · EVERY text that did not go is alarmed, a refused number included: the person was not told, and that is the ground the draft stands on.
// ⛔ Logged, alarmed or thrown: a number, a name, a template id, an error's message.

import { createHash, randomUUID } from 'node:crypto';

import type { SmsAppClient } from '@twt/channels';
import { audit, canonicalJsonStringify, claim, fieldWorker, ids, registrationDraft as drafts, type schema, smsDelivery, withPariwarScope } from '@twt/domain';
import { getLogger } from '@twt/logger';
import { type Job, QUEUE_NAMES, type QueueClient } from '@twt/queue';
import type pg from 'pg';

import { ALERT_SMS_FINALISE_BACKOFF_MS } from './alert-sms-send.js';
import { type ClaimDltSmsPreflight, prepareDltSms, sendPreparedDltSms } from './claim-dlt-sms-send.js';
import { errorName, faultClass, refusalDetail, settleSend } from './field-worker-code-sms.js';
import { REGISTRATION_DRAFT_SMS_TEMPLATES, renderRegistrationDraftSms } from './registration-draft-sms-templates.js';
import { smsMemberName } from './sms-member-name.js';

export const DEFAULT_REGISTRATION_DRAFT_SMS_CRON = '* * * * *';
export const REGISTRATION_DRAFT_SMS_TICK_MAX = 20;
export const WORKER_NAME_DECRYPTED_ACTION = 'registration_draft.sms_worker_name_decrypted';
export const PERSON_MOBILE_DECRYPTED_ACTION = 'registration_draft.sms_mobile_decrypted';

export interface RegistrationDraftSmsDeps {
  /** The two draft jobs' OWN pool. */
  readonly pool: pg.Pool;
  readonly encryption: fieldWorker.FieldWorkerDecryptDeps;
  readonly smsAppClient: SmsAppClient;
  readonly resolveConfig: (configKey: string) => Promise<string | null>;
  readonly smsPreflight?: ClaimDltSmsPreflight;
  readonly sendTimeoutMs?: number;
  readonly onAlarm?: (message: string) => void;
  /** Tests. */
  readonly finaliseBackoffMs?: readonly number[];
  readonly tickMax?: number;
  readonly leaseMs?: number;
  readonly maxAgeMs?: number;
}

export interface RegistrationDraftSmsTickResult {
  readonly refused: boolean;
  readonly lapsed: number;
  readonly claimed: number;
}

type Next = 'next' | 'end_tick';
type Final = drafts.RegistrationDraftSmsFinalOutcome;
type Locale = schema.RegistrationDraftSmsLocale;

const PREFIX = '[jobs] registration-draft-sms';
/** Shown to nobody: it only proves the settings and the template before a real name is opened. */
const REHEARSAL: readonly [string, string] = ['Rehearsal', ' Name'];

/** One claimed row. A throw leaves it `attempting`; the lease ends it. */
async function processRow(deps: RegistrationDraftSmsDeps, claimed: drafts.ClaimedRegistrationDraftSms, claimToken: string): Promise<Next> {
  const alarm = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  const { pariwarId, sendId, draftId, fieldWorkerId } = claimed;
  const row = { pariwarId, sendId, claimToken };
  const say = (what: string): void => alarm(`${PREFIX}: ${what} — pariwar ${pariwarId} send ${sendId}`);

  /** Write the row's end or its release, trying again after a throw. True only when OUR write landed; each miss is alarmed here. */
  const record = async (write: (client: pg.PoolClient) => Promise<boolean>, ended: string): Promise<boolean> => {
    let fault = '';
    for (const pause of [...(deps.finaliseBackoffMs ?? ALERT_SMS_FINALISE_BACKOFF_MS), null]) {
      try {
        const wrote = await withPariwarScope(deps.pool, pariwarId, (_db, client) => write(client));
        if (!wrote) say(`the row had moved on${fault === '' ? '' : ' after a failed try, so whether our record landed is unconfirmed'} — the send ended ${ended}`);
        return wrote;
      } catch (err) {
        fault = faultClass(err);
        if (pause !== null && pause > 0) await new Promise((resolve) => setTimeout(resolve, pause));
      }
    }
    say(`the send ended ${ended} but its record could not be written [${fault}] — it is left to its lease`);
    return false;
  };
  const settle = (outcome: Final, detail: string | null, o: { locale?: Locale; providerMessageId?: string } = {}): Promise<boolean> =>
    record(
      (client) => drafts.settleRegistrationDraftSms(client, { ...row, outcome, detail, ...o }),
      `${outcome}${detail === null ? '' : ` (${detail})`}${o.providerMessageId === undefined ? '' : ` (gateway request ${o.providerMessageId})`}`,
    );
  const notSent = async (outcome: Final, detail: string, locale?: Locale): Promise<void> => {
    if (await settle(outcome, detail, locale === undefined ? {} : { locale })) {
      const unknown = detail.startsWith(drafts.REGISTRATION_DRAFT_SMS_OUTCOME_UNKNOWN_PREFIX);
      say(`${unknown ? 'it is not known whether the person was told' : 'the person was not told'}: ${outcome} (${detail})`);
    }
  };
  const release = async (detail: string): Promise<Next> => {
    if (claimed.attemptCount >= drafts.REGISTRATION_DRAFT_SMS_MAX_ATTEMPTS) await notSent('error', 'exhausted:attempts');
    else await record((client) => drafts.releaseRegistrationDraftSms(client, { ...row, detail }), `released (${detail})`);
    return 'end_tick';
  };

  // ── The draft, under its lock, and the language ──
  let read: { readonly draft: drafts.ClaimedDraftReading; readonly locale: Locale | null };
  try {
    read = await withPariwarScope(deps.pool, pariwarId, async (db, client) => {
      const draft = await drafts.claimedDraftStillWaiting(client, { ...row, draftId, fieldWorkerId });
      if (draft.kind !== 'waiting') return { draft, locale: null };
      try {
        return { draft, locale: await claim.resolvePariwarDefaultLocale(db, ids.pariwarId(pariwarId)) };
      } catch (err) {
        if (err instanceof claim.PeerRequestLocaleMissingError) return { draft, locale: null };
        throw err;
      }
    });
  } catch (err) {
    getLogger().error({ component: 'jobs', sendId, error: errorName(err) }, 'registration-draft-sms: the read failed');
    return release('api_unavailable:db');
  }
  const { draft, locale } = read;
  if (draft.kind !== 'waiting') return 'next';
  if (locale === null) {
    await notSent('error', 'config:pariwar_locale_missing');
    return 'next';
  }
  if (draft.workerNameCiphertext === null) {
    await notSent('error', 'no_worker', locale);
    return 'next';
  }
  const workerNameCiphertext = draft.workerNameCiphertext;

  const template = REGISTRATION_DRAFT_SMS_TEMPLATES[locale];
  const prepare = (boxes: readonly [string, string]) =>
    prepareDltSms(deps, {
      dltTemplateIdConfigKey: template.dltTemplateIdConfigKey,
      template: { text: template.registeredText, slots: template.slots },
      render: () => renderRegistrationDraftSms(locale, boxes),
      values: () => ({ worker1: boxes[0], worker2: boxes[1] }),
      preflightFailOpen: true,
    });
  const refused = async (prep: Exclude<Awaited<ReturnType<typeof prepare>>, { kind: 'prepared' }>): Promise<Next> => {
    if (prep.kind === 'transient') return release(prep.detail);
    await notSent('error', refusalDetail(prep.detail), locale);
    return 'next';
  };

  /** One audit line, then the one value. Null: the row is settled or released, and `next` says what to do. */
  let next: Next = 'next';
  const open = async (action: string, decrypt: () => Promise<string>): Promise<string | null> => {
    try {
      return await audit.withCompensatingAudit(deps.pool, {
        auditIntent: {
          pariwarId,
          actorId: null,
          actorRole: 'system',
          action,
          resourceLocator: `field_worker/${fieldWorkerId}/registration_draft/${draftId}`,
          requestPayloadHash: createHash('sha256').update(canonicalJsonStringify({ draft_id: draftId, send_id: sendId }), 'utf8').digest('hex'),
          traceId: null,
        },
        mutate: decrypt,
      });
    } catch (err) {
      if (err instanceof fieldWorker.FieldWorkerIdentityUnreadableError || err instanceof drafts.RegistrationDraftUnreadableError) {
        await notSent('error', `identity_unreadable:${err.stage}`, locale);
        // A key rejected for this row is rejected for every row when the key reference is wrong.
        next = err.stage === 'key_rejected' ? 'end_tick' : 'next';
      } else if (err instanceof fieldWorker.FieldWorkerDecryptUnavailableError || err instanceof drafts.RegistrationDraftDecryptUnavailableError) {
        next = await release('api_unavailable:kms');
      } else {
        getLogger().error({ component: 'jobs', sendId, error: errorName(err) }, 'registration-draft-sms: an audit line failed');
        next = await release('api_unavailable:audit');
      }
      return null;
    }
  };

  const rehearsal = await prepare(REHEARSAL);
  if (rehearsal.kind !== 'prepared') return refused(rehearsal);

  const workerName = await open(WORKER_NAME_DECRYPTED_ACTION, () => fieldWorker.decryptFieldWorkerField(workerNameCiphertext, pariwarId, deps.encryption));
  if (workerName === null) return next;
  if (workerName.trim() === '') {
    await notSent('error', 'no_worker', locale);
    return 'next';
  }
  const fitted = smsMemberName(workerName);
  if (fitted.kind === 'too_long') {
    await notSent('error', 'name_too_long', locale);
    return 'next';
  }
  const prep = await prepare(fitted.boxes);
  if (prep.kind !== 'prepared') return refused(prep);
  if (prep.prepared.preflightWarning !== undefined) say(`pre-flight unproven (${prep.prepared.preflightWarning}) — sending is permitted`);

  const e164 = await open(PERSON_MOBILE_DECRYPTED_ACTION, () => drafts.openDraftValue(draft.mobileCiphertext, { pariwarId, draftId }, deps.encryption));
  if (e164 === null) return next;

  const sent = settleSend(await sendPreparedDltSms(deps, prep.prepared, { e164, correlation: { kind: 'rd', rowId: sendId } }));
  if (sent.kind === 'release') return release(sent.detail);
  // `settleSend` speaks for the code's table too; a send never ends in its one word that is not ours.
  const outcome = sent.outcome as Exclude<typeof sent.outcome, 'skipped_not_active'>;
  if (outcome === 'accepted') {
    await settle('accepted', null, { locale, ...(sent.providerMessageId === undefined ? {} : { providerMessageId: sent.providerMessageId }) });
  } else {
    await notSent(outcome, sent.detail ?? 'unknown:unknown', locale);
  }
  return sent.next;
}

/** One sweep. It always resolves: pg-boss logs no handler throw. */
export async function runRegistrationDraftSmsTick(deps: RegistrationDraftSmsDeps): Promise<RegistrationDraftSmsTickResult> {
  const alarm = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  const failed = (err: unknown): void => alarm(`${PREFIX}: sweep_failed:${errorName(err)} [${faultClass(err)}] — this tick swept nothing further`);
  let lapsed: drafts.LapsedRegistrationDraftSms[];
  try {
    // Under an RLS-bound login the claim would see no row and no error: a quiet "nothing due".
    if (!(await smsDelivery.canReadAcrossPariwars(deps.pool))) {
      alarm(`${PREFIX}: rls_bound_role — the login cannot read across Pariwars (roster Row 26); nothing is sent until it can`);
      return { refused: true, lapsed: 0, claimed: 0 };
    }
    lapsed = await drafts.lapseRegistrationDraftSms(deps.pool, {
      ...(deps.leaseMs === undefined ? {} : { leaseMs: deps.leaseMs }),
      ...(deps.maxAgeMs === undefined ? {} : { maxAgeMs: deps.maxAgeMs }),
    });
  } catch (err) {
    failed(err);
    return { refused: false, lapsed: 0, claimed: 0 };
  }
  for (const r of lapsed) alarm(`${PREFIX}: ended ${r.detail}, never sent again — pariwar ${r.pariwarId} send ${r.sendId}`);
  let claimed = 0;
  while (claimed < (deps.tickMax ?? REGISTRATION_DRAFT_SMS_TICK_MAX)) {
    const claimToken = randomUUID();
    let row: drafts.ClaimedRegistrationDraftSms | null;
    try {
      row = await drafts.claimNextRegistrationDraftSms(deps.pool, { claimToken });
    } catch (err) {
      failed(err);
      break;
    }
    if (row === null) break;
    claimed += 1;
    try {
      if ((await processRow(deps, row, claimToken)) === 'end_tick') break;
    } catch (err) {
      getLogger().error({ component: 'jobs', sendId: row.sendId, error: errorName(err) }, 'registration-draft-sms: a row crashed — the tick ends, the lease finishes it');
      break;
    }
  }
  if (lapsed.length > 0 || claimed > 0) getLogger().info({ component: 'jobs', lapsed: lapsed.length, claimed }, 'registration-draft-sms tick');
  return { refused: false, lapsed: lapsed.length, claimed };
}

export async function registerRegistrationDraftSmsCron(boss: QueueClient, deps: RegistrationDraftSmsDeps, opts: { cron?: string; tz: string }): Promise<void> {
  await boss.createQueue(QUEUE_NAMES.REGISTRATION_DRAFT_SMS);
  await boss.work(QUEUE_NAMES.REGISTRATION_DRAFT_SMS, { localConcurrency: 1 }, async (jobs: Job[]) => ({ jobs: jobs.length, ...(await runRegistrationDraftSmsTick(deps)) }));
  await boss.schedule(QUEUE_NAMES.REGISTRATION_DRAFT_SMS, opts.cron ?? DEFAULT_REGISTRATION_DRAFT_SMS_CRON, {}, { tz: opts.tz });
}
