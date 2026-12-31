// The jobs service without a Firebase key — Story 5.15 (AC 13; `2026-12-31-749`). Live DB.
//
// ⭐ Through the REAL `createContributionProviderResolver`, whose stand-in push sender used to answer "accepted" here: the ladder ended there, so a
// member with the app got no WhatsApp and no SMS, and a poll counted them as told. Every address below is an ACTIVE one, as after a registration.

import { randomUUID } from 'node:crypto';

import { createContributionProviderResolver, createSmsAppClient, type WhatsappTemplateMessage } from '@twt/channels';
import { createDb, ids, notifications, withPariwarScope, type CreatedDb } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { fanOutAlert, type ContributionNotifyDeps } from '../src/scheduler/contribution-notify.js';
import { runSurveyPublish } from '../src/scheduler/survey-publish.js';
import { world, type World } from './_survey-notice-world.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const NOT_PROVISIONED = 'transient:push_not_provisioned';

describe.skipIf(!DATABASE_URL)('no Firebase key (live DB)', { timeout: 30_000 }, () => {
  let created: CreatedDb;
  beforeAll(() => {
    created = createDb(DATABASE_URL!, { ssl: false });
  });
  afterAll(async () => {
    await created.pool.end();
  });

  /** The real resolver over the live database. `key`: the Firebase key's value; without it there is none. */
  const resolver = (key?: string) => {
    const whatsapp: WhatsappTemplateMessage[] = [];
    const push = vi.fn<(message: unknown) => Promise<string>>(async () => 'accepted-by-google');
    const resolveProviders: NonNullable<ContributionNotifyDeps['resolveProviders']> = createContributionProviderResolver({
      withScope: (pariwarId, fn) => withPariwarScope(created.pool, pariwarId, fn),
      firebaseAppCache: { messagingFor: () => ({ send: push }), close: () => Promise.resolve() },
      whatsappAppCache: { messagingFor: () => ({ send: (m) => (whatsapp.push(m), Promise.resolve('wamid.1')) }) },
      telegramAppCache: { messagingFor: () => ({ send: () => Promise.resolve('1') }) },
      smsAppClient: createSmsAppClient({ apiOrigin: '', authkey: '' }),
      resolveSecret: async (name) => (name === 'firebase' ? key! : 'token'),
      resolveConfig: async () => null,
      ...(key === undefined ? {} : { firebaseServiceAccountSecretName: 'firebase' }),
    });
    return { resolveProviders, whatsapp, push };
  };
  const switchWhatsappOn = async (pariwarId: string) => {
    await created.pool.query(
      `INSERT INTO pariwar_wa_config (pariwar_id, enabled, phone_number_id, access_token_secret_name) VALUES ($1, true, '123', 'wa-token')`,
      [pariwarId],
    );
    await created.pool.query(
      `INSERT INTO pariwar_wa_templates (pariwar_id, alert_category, template_name, language_code, approval_status) VALUES ($1, 'deadline_reminder', 'reminder_v1', 'hi', 'approved')`,
      [pariwarId],
    );
  };
  const reminder = (w: World, memberId: string) =>
    ({
      alert_id: randomUUID(),
      pariwar_id: w.pariwarId,
      member_id: memberId,
      time_critical: false,
      provenance_refs: {},
      created_at: '2026-12-31T00:00:00.000Z',
      created_by_actor: 'system',
      alert_category: 'deadline_reminder',
      payload_data: {
        subject: 'S',
        deadline_at: '2027-01-05T00:00:00.000Z',
        deadline_display: '05-01-2027',
        sms: { message: 'deadline_not_recorded', locale: 'en', values: { pool: 'A', date: '05-01-2027' } },
      },
    }) as const;
  /** The phones the server would send to: a struck address is not among them. */
  const activePhones = (w: World, memberId: string) =>
    withPariwarScope(created.pool, w.pariwarId, (db) => notifications.resolvePushTargets(db, w.notify.encryption, ids.pariwarId(w.pariwarId), 'member', memberId)).then((t) => t.map((x) => x.address));

  it.each<['WhatsApp' | 'SMS']>([['WhatsApp'], ['SMS']])('⭐⭐ a member with the app: the push is refused, the message goes on to %s, and their phone stays registered', async (next) => {
    const w = world(created);
    const memberId = await w.member(['the-phone']);
    if (next === 'WhatsApp') await switchWhatsappOn(w.pariwarId);
    const { resolveProviders, whatsapp } = resolver();
    const alertSms = vi.fn(async () => ({ outcome: 'sent' as const }));
    const targets = {
      push: await withPariwarScope(created.pool, w.pariwarId, (db) => notifications.resolvePushTargets(db, w.notify.encryption, ids.pariwarId(w.pariwarId), 'member', memberId)),
      whatsapp: next === 'WhatsApp' ? { channel: 'whatsapp' as const, address: '+919999999999' } : null,
      sms: { channel: 'sms' as const, address: '+919999999999' },
      telegram: null,
    };
    expect(targets.push).toHaveLength(1);

    const result = await fanOutAlert({ ...w.notify, resolveProviders, alertSms: alertSms as unknown as NonNullable<ContributionNotifyDeps['alertSms']> }, reminder(w, memberId), {
      targets,
      costToggleEnabled: false,
      lastEngagementAt: null,
    });

    expect(result.trail[0]).toMatchObject({ channel: 'push', outcome: 'rejected', detail: NOT_PROVISIONED });
    expect(result).toMatchObject({ delivered: true, deliveredChannel: next === 'WhatsApp' ? 'whatsapp' : 'sms' });
    expect([whatsapp.length, alertSms.mock.calls.length]).toEqual(next === 'WhatsApp' ? [1, 0] : [0, 1]);
    expect(await activePhones(w, memberId)).toEqual(['the-phone']);
  });

  it('⭐⭐ a poll: nobody is marked told; once the key is there, they are told', async () => {
    const w = world(created);
    await w.passport('hi'); // else there is an alarm of its own about the language
    const memberId = await w.member(['the-phone']);
    const surveyId = await w.poll();
    const run = (r: ReturnType<typeof resolver>) =>
      runSurveyPublish({ notify: { ...w.notify, resolveProviders: r.resolveProviders }, onAlarm: (m) => w.alarms.push(m) }, { surveyId }, w.pariwarId);

    expect(await run(resolver())).toMatchObject({ told: 0, toRetry: 1, finished: false });
    expect(await w.mark(surveyId, memberId)).toBeNull();
    expect(w.alarms).toEqual([expect.stringContaining('push_not_provisioned')]);
    expect(await activePhones(w, memberId)).toEqual(['the-phone']);

    const withKey = resolver('{"project_id":"p"}');
    expect(await run(withKey)).toMatchObject({ told: 1, toRetry: 0, finished: true });
    expect(withKey.push).toHaveBeenCalledTimes(1);
  });
});
