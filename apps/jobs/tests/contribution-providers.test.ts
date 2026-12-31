// The contribution-loop provider registry boot-time wiring — AI-8-3 (Task 4). DB-free unit tests of
// `apps/jobs/src/scheduler/contribution-providers.ts`: the actual production glue that turns env vars into
// the `resolveProviders` seam, previously shipped with ZERO test coverage (review finding, AI-8-3).
//
// Runs with NO `DATABASE_URL` and NO network — `@twt/domain`'s `resolveSecretValue`/`withPariwarScope` and
// `@twt/channels`'s client-cache constructors + `createContributionProviderResolver` are all mocked, so this
// exercises ONLY this module's own branching: the env-gated opt-in-real posture, the `resolveSmsDltConfig`
// not-provisioned/outage classifier, and the `withGlobalSecretCache` process-lifetime SA cache.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { captureLogs } from './_captured-logs.js';

const resolveSecretValue = vi.fn();
const withPariwarScope = vi.fn();

vi.mock('@twt/domain', async (importActual) => {
  const actual = await importActual<typeof import('@twt/domain')>();
  return { ...actual, resolveSecretValue, withPariwarScope };
});

const createFirebaseAppCache = vi.fn();
const createWhatsappAppCache = vi.fn();
const createTelegramAppCache = vi.fn();
const createSmsAppClient = vi.fn();
const createContributionProviderResolver = vi.fn();

vi.mock('@twt/channels', async (importActual) => {
  const actual = await importActual<typeof import('@twt/channels')>();
  return {
    ...actual,
    createFirebaseAppCache,
    createWhatsappAppCache,
    createTelegramAppCache,
    createSmsAppClient,
    createContributionProviderResolver,
  };
});

const { buildContributionProviderResolver, resolveSmsDltConfig, withGlobalSecretCache } = await import(
  '../src/scheduler/contribution-providers.js'
);

const ENV_KEYS = [
  'SMS_GATEWAY_API_URL',
  'SMS_GATEWAY_API_KEY_SECRET_NAME',
  'SMS_GATEWAY_API_KEY_ENV_FALLBACK',
  'SMS_GATEWAY_PREFLIGHT_KEY_SECRET_NAME',
  'SMS_GATEWAY_PREFLIGHT_KEY_ENV_FALLBACK',
  'SMS_GATEWAY_SENDER_ID_SECRET_NAME',
  'PUSH_FIREBASE_SA_SECRET_NAME',
] as const;

function clearEnv(): void {
  for (const key of ENV_KEYS) delete process.env[key];
}

describe('resolveSmsDltConfig — the not-provisioned vs outage classifier (review finding, AI-8-3)', () => {
  beforeEach(() => {
    resolveSecretValue.mockReset();
  });

  it('resolves the value on success', async () => {
    resolveSecretValue.mockResolvedValueOnce('DLT123');
    await expect(resolveSmsDltConfig('sms.dlt.template_id.deadline_reminder')).resolves.toBe('DLT123');
  });

  it('a Secret-Manager NOT_FOUND (gRPC code 5) ⇒ null (not provisioned, not an outage)', async () => {
    resolveSecretValue.mockRejectedValueOnce(Object.assign(new Error('Secret not found'), { code: 5 }));
    await expect(resolveSmsDltConfig('sms.dlt.template_id.x')).resolves.toBeNull();
  });

  it('the local-dev "no Secret Manager context and no local fallback set" throw ⇒ null (not provisioned)', async () => {
    resolveSecretValue.mockRejectedValueOnce(
      new Error(
        "[secrets] Secret 'sms.dlt.template_id.x' is unavailable: no Secret Manager context " +
          '(set NODE_ENV=production, GOOGLE_APPLICATION_CREDENTIALS, or DRIZZLE_FORCE_SECRET_MANAGER=1) ' +
          'and no local fallback (SMS_DLT_TEMPLATE_ID_X) set.',
      ),
    );
    await expect(resolveSmsDltConfig('sms.dlt.template_id.x')).resolves.toBeNull();
  });

  it('a genuine outage (gRPC UNAVAILABLE, code 14) PROPAGATES — never a silent null', async () => {
    resolveSecretValue.mockRejectedValueOnce(Object.assign(new Error('Secret Manager unavailable'), { code: 14 }));
    await expect(resolveSmsDltConfig('sms.dlt.template_id.x')).rejects.toThrow('unavailable');
  });

  it('an error with neither a matching code nor a matching message PROPAGATES', async () => {
    resolveSecretValue.mockRejectedValueOnce(new Error('completely unexpected failure'));
    await expect(resolveSmsDltConfig('sms.dlt.template_id.x')).rejects.toThrow('completely unexpected failure');
  });
});

describe('withGlobalSecretCache — process-lifetime cache for the ONE global name only (review finding, AI-8-3)', () => {
  it('caches the resolved value across calls for the global secret name', async () => {
    const resolve = vi.fn().mockResolvedValue('sa-json');
    const cached = withGlobalSecretCache(resolve, 'fb-sa');

    await cached('fb-sa');
    await cached('fb-sa');
    await cached('fb-sa');

    expect(resolve).toHaveBeenCalledTimes(1);
  });

  it('passes through UNCHANGED for any name other than the global secret name (re-resolves every call)', async () => {
    const resolve = vi.fn().mockResolvedValue('per-pariwar-token');
    const cached = withGlobalSecretCache(resolve, 'fb-sa');

    await cached('wa-token-pariwar-1');
    await cached('wa-token-pariwar-2');
    await cached('wa-token-pariwar-1');

    expect(resolve).toHaveBeenCalledTimes(3);
  });

  it('passes through every call when no global secret name is configured', async () => {
    const resolve = vi.fn().mockResolvedValue('v');
    const cached = withGlobalSecretCache(resolve, undefined);

    await cached('anything');
    await cached('anything');

    expect(resolve).toHaveBeenCalledTimes(2);
  });

  it('does NOT cache a rejection — a transient outage on the global secret retries cleanly', async () => {
    const resolve = vi
      .fn()
      .mockRejectedValueOnce(new Error('transient outage'))
      .mockResolvedValueOnce('sa-json');
    const cached = withGlobalSecretCache(resolve, 'fb-sa');

    await expect(cached('fb-sa')).rejects.toThrow('transient outage');
    await expect(cached('fb-sa')).resolves.toBe('sa-json');
    expect(resolve).toHaveBeenCalledTimes(2);
  });
});

describe('buildContributionProviderResolver — the boot-time wiring (review finding, AI-8-3)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearEnv();
    createFirebaseAppCache.mockReturnValue({
      messagingFor: vi.fn(),
      close: vi.fn().mockResolvedValue(undefined),
    });
    createWhatsappAppCache.mockReturnValue({ messagingFor: vi.fn() });
    createTelegramAppCache.mockReturnValue({ messagingFor: vi.fn() });
    createSmsAppClient.mockImplementation((config: { apiOrigin: string; authkey: string }) => ({
      isConfigured: () => Boolean(config.apiOrigin.trim() && config.authkey.trim()),
      messaging: vi.fn(),
      readTemplateVersions: vi.fn(),
    }));
    createContributionProviderResolver.mockReturnValue(vi.fn());
  });

  const pool = {} as never;

  it('boots with ZERO channel config: SMS client unconfigured (MSG91\'s origin by default — 6.37 MG10), no firebaseServiceAccountSecretName passed', async () => {
    const wiring = await buildContributionProviderResolver({ pool });

    expect(createSmsAppClient).toHaveBeenCalledTimes(1);
    expect(createSmsAppClient).toHaveBeenCalledWith({ apiOrigin: 'https://control.msg91.com', authkey: '' });
    expect(wiring.smsAppClient.isConfigured()).toBe(false);
    // MG17 (a) — ⛔ read key: the send client is the template reader.
    expect(wiring.smsTemplateReader).toBe(wiring.smsAppClient);
    expect(wiring.smsPreflightReadsWithSendKey).toBe(true);
    const depsPassed = createContributionProviderResolver.mock.calls[0]![0] as {
      firebaseServiceAccountSecretName?: string;
    };
    expect(depsPassed.firebaseServiceAccountSecretName).toBeUndefined();
    expect(resolveSecretValue).not.toHaveBeenCalled();
  });

  it('passes the Firebase SA secret name through when PUSH_FIREBASE_SA_SECRET_NAME is set', async () => {
    process.env['PUSH_FIREBASE_SA_SECRET_NAME'] = 'fb-sa-name';

    await buildContributionProviderResolver({ pool });

    const depsPassed = createContributionProviderResolver.mock.calls[0]![0] as {
      firebaseServiceAccountSecretName?: string;
    };
    expect(depsPassed.firebaseServiceAccountSecretName).toBe('fb-sa-name');
  });

  afterEach(() => vi.unstubAllEnvs());

  /** What the composition is handed for the Firebase key, in production. */
  async function pushDeps() {
    process.env['PUSH_FIREBASE_SA_SECRET_NAME'] = 'fb-sa-name';
    vi.stubEnv('NODE_ENV', 'production');
    await buildContributionProviderResolver({ pool });
    return createContributionProviderResolver.mock.calls[0]![0] as {
      resolveSecret: (name: string) => Promise<string>;
      onPushKeyUnusable: () => void;
    };
  }
  const notConfigured = (logs: ReturnType<typeof captureLogs>) => logs.at('error').filter((l) => /app notifications \(Firebase\) are NOT configured/.test(String(l.msg)));

  it('⭐⭐ a name with no secret behind it is no key: blank, one line, ⛔ a throw (`-772` item 2)', async () => {
    const logs = captureLogs();
    resolveSecretValue.mockRejectedValue(Object.assign(new Error('Secret not found'), { code: 5 }));
    const deps = await pushDeps();

    await expect(deps.resolveSecret('fb-sa-name')).resolves.toBe('');
    await expect(deps.resolveSecret('fb-sa-name')).resolves.toBe('');

    expect(notConfigured(logs)).toHaveLength(1);
    expect(String(notConfigured(logs)[0]!.msg)).toContain('there is no secret');
  });

  it('a Secret Manager fault in reading the Firebase secret still throws; another name with no secret does too', async () => {
    const deps = await pushDeps();

    resolveSecretValue.mockRejectedValueOnce(Object.assign(new Error('unavailable'), { code: 14 }));
    await expect(deps.resolveSecret('fb-sa-name')).rejects.toThrow(/unavailable/);
    resolveSecretValue.mockRejectedValueOnce(Object.assign(new Error('Secret not found'), { code: 5 }));
    await expect(deps.resolveSecret('a-whatsapp-token')).rejects.toThrow(/not found/);
  });

  it('a Firebase secret that is there is handed on as it is, with no line', async () => {
    const logs = captureLogs();
    resolveSecretValue.mockResolvedValue('{"project_id":"p"}');
    const deps = await pushDeps();

    await expect(deps.resolveSecret('fb-sa-name')).resolves.toBe('{"project_id":"p"}');

    expect(notConfigured(logs)).toHaveLength(0);
  });

  it('an unusable key is said once for each start, however often it is found', async () => {
    const logs = captureLogs();
    const deps = await pushDeps();

    deps.onPushKeyUnusable();
    deps.onPushKeyUnusable();

    expect(notConfigured(logs)).toHaveLength(1);
    expect(String(notConfigured(logs)[0]!.msg)).toContain('not a usable service-account key');
  });

  it('resolves the MSG91 authkey ONCE at boot when the NAME env var is set — ⛔ a sender id (6.37 MG10: it lives on the template)', async () => {
    process.env['SMS_GATEWAY_API_URL'] = 'https://gw.example/';
    process.env['SMS_GATEWAY_API_KEY_SECRET_NAME'] = 'sms-api-key';
    process.env['SMS_GATEWAY_SENDER_ID_SECRET_NAME'] = 'sms-sender-id';
    resolveSecretValue.mockImplementation(async (name: string) => `resolved:${name}`);

    const wiring = await buildContributionProviderResolver({ pool });

    expect(createSmsAppClient).toHaveBeenCalledWith({ apiOrigin: 'https://gw.example', authkey: 'resolved:sms-api-key' });
    expect(resolveSecretValue).toHaveBeenCalledTimes(1);
    expect(resolveSecretValue).not.toHaveBeenCalledWith('sms-sender-id', expect.anything());
    expect(wiring.smsAppClient.isConfigured()).toBe(true);
  });

  it('⭐ 6.37 MG10 — an origin that is ⛔ bare (an old-style send URL) is REFUSED: logged, the client left unconfigured, ⛔ a boot failure', async () => {
    process.env['SMS_GATEWAY_API_URL'] = 'https://sms-gateway.invalid/send';
    process.env['SMS_GATEWAY_API_KEY_SECRET_NAME'] = 'sms-api-key';
    resolveSecretValue.mockResolvedValue('k');
    const logs = captureLogs();

    const wiring = await buildContributionProviderResolver({ pool });

    expect(createSmsAppClient).toHaveBeenCalledWith({ apiOrigin: '', authkey: 'k' });
    expect(wiring.smsAppClient.isConfigured()).toBe(false);
    const errors = logs.raw().filter((l) => (JSON.parse(l) as { level: number }).level === 50).join('\n');
    expect(errors).toMatch(/bare origin/);
    expect(errors).not.toContain('sms-gateway.invalid');
    logs.restore();
  });

  it('⭐ 6.37 MG17 (b) — SMS_GATEWAY_PREFLIGHT_KEY_SECRET_NAME set ⇒ a SECOND client with the read key is the template reader', async () => {
    process.env['SMS_GATEWAY_API_KEY_SECRET_NAME'] = 'sms-api-key';
    process.env['SMS_GATEWAY_PREFLIGHT_KEY_SECRET_NAME'] = 'sms-read-key';
    resolveSecretValue.mockImplementation(async (name: string) => `resolved:${name}`);

    const wiring = await buildContributionProviderResolver({ pool });

    expect(createSmsAppClient).toHaveBeenCalledTimes(2);
    expect(createSmsAppClient).toHaveBeenNthCalledWith(2, { apiOrigin: 'https://control.msg91.com', authkey: 'resolved:sms-read-key' });
    expect(wiring.smsTemplateReader).not.toBe(wiring.smsAppClient);
    expect(wiring.smsPreflightReadsWithSendKey).toBe(false);
  });

  it('round 2 P5 — the read-key NAME is ⛔ resolved while the SEND key is unset (⛔ memo is built — MG11: ⛔ a boot failure)', async () => {
    process.env['SMS_GATEWAY_PREFLIGHT_KEY_SECRET_NAME'] = 'sms-read-key';
    resolveSecretValue.mockRejectedValue(new Error('secret manager outage'));

    const wiring = await buildContributionProviderResolver({ pool });

    expect(resolveSecretValue).not.toHaveBeenCalled();
    expect(wiring.smsAppClient.isConfigured()).toBe(false);
    expect(wiring.smsTemplateReader).toBe(wiring.smsAppClient);
    expect(wiring.smsPreflightReadsWithSendKey).toBe(false); // the name says arm (b) — reported as such (Row 32 (b))
  });

  it('round 2 P10 — a read key EQUAL to the send key IS the send key (its refusal is then a proof: readsWithSendKey)', async () => {
    process.env['SMS_GATEWAY_API_KEY_SECRET_NAME'] = 'sms-api-key';
    process.env['SMS_GATEWAY_PREFLIGHT_KEY_SECRET_NAME'] = 'sms-read-key';
    resolveSecretValue.mockResolvedValue('same-key');

    const wiring = await buildContributionProviderResolver({ pool });

    expect(createSmsAppClient).toHaveBeenCalledTimes(1);
    expect(wiring.smsTemplateReader).toBe(wiring.smsAppClient);
    expect(wiring.smsPreflightReadsWithSendKey).toBe(true);
  });

  it('round 2 P5 — a read key that resolves BLANK is logged once at boot (⛔ a boot failure); its reader is unconfigured', async () => {
    process.env['SMS_GATEWAY_API_KEY_SECRET_NAME'] = 'sms-api-key';
    process.env['SMS_GATEWAY_PREFLIGHT_KEY_SECRET_NAME'] = 'sms-read-key';
    resolveSecretValue.mockImplementation(async (name: string) => (name === 'sms-read-key' ? '   ' : 'send-key'));
    const logs = captureLogs();
    try {
      const wiring = await buildContributionProviderResolver({ pool });
      expect(logs.at('error').filter((l) => /PREFLIGHT_KEY_SECRET_NAME is set but resolved to an empty value/.test(String(l.msg)))).toHaveLength(1);
      expect(wiring.smsPreflightReadsWithSendKey).toBe(false);
      expect((wiring.smsTemplateReader as unknown as { isConfigured(): boolean }).isConfigured()).toBe(false);
    } finally {
      logs.restore();
    }
  });

  it('⭐ 6.37 MG11 — in production, ONE boot line when the gateway is unconfigured (⛔ fail-fast); ⛔ line when configured', async () => {
    const before = process.env['NODE_ENV'];
    process.env['NODE_ENV'] = 'production';
    const logs = captureLogs();
    try {
      await buildContributionProviderResolver({ pool });
      expect(logs.at('error').filter((l) => /SMS gateway \(MSG91\) is NOT configured/.test(String(l.msg)))).toHaveLength(1);
      logs.clear();
      process.env['PUSH_FIREBASE_SA_SECRET_NAME'] = 'fb-sa-name'; // Story 5.15: without it there is a line of its own
      process.env['SMS_GATEWAY_API_KEY_SECRET_NAME'] = 'sms-api-key';
      resolveSecretValue.mockResolvedValue('k');
      await buildContributionProviderResolver({ pool });
      expect(logs.at('error')).toEqual([]);
    } finally {
      logs.restore();
      if (before === undefined) delete process.env['NODE_ENV'];
      else process.env['NODE_ENV'] = before;
    }
  });

  describe('⭐ Story 5.15 (AC 13) — the Firebase key is missing', () => {
    const PUSH_LINE = /app notifications \(Firebase\) are NOT configured/;
    /** Start the service as `nodeEnv` with this env value, read the secret `reads` times, and return the lines about push. */
    const linesOf = async (nodeEnv: string, name: string | undefined, secret: string, reads: number): Promise<string[]> => {
      const before = process.env['NODE_ENV'];
      process.env['NODE_ENV'] = nodeEnv;
      if (name !== undefined) process.env['PUSH_FIREBASE_SA_SECRET_NAME'] = name;
      resolveSecretValue.mockImplementation(async (n: string) => (n === 'fb-sa-name' ? secret : 'other'));
      const logs = captureLogs();
      try {
        await buildContributionProviderResolver({ pool });
        const { resolveSecret } = createContributionProviderResolver.mock.calls[0]![0] as { resolveSecret: (n: string) => Promise<string> };
        for (let i = 0; i < reads; i += 1) await resolveSecret('fb-sa-name');
        await resolveSecret('a-whatsapp-token');
        return logs.at('error').map((l) => String(l.msg)).filter((m) => PUSH_LINE.test(m));
      } finally {
        logs.restore();
        if (before === undefined) delete process.env['NODE_ENV'];
        else process.env['NODE_ENV'] = before;
      }
    };

    it.each<[string, string | undefined, string, number]>([
      ['no name', undefined, '', 0],
      ['an empty name, as compose hands over an unset variable', '', '', 0],
      ['a blank secret, read three times', 'fb-sa-name', ' \n', 3],
    ])('production, %s: ONE line, without the name or the value of any secret; elsewhere none', async (_what, name, secret, reads) => {
      const [line, ...more] = await linesOf('production', name, secret, reads);
      expect(line).toMatch(PUSH_LINE);
      expect(line).not.toContain('fb-sa-name');
      expect(more).toEqual([]);
      createContributionProviderResolver.mockClear();
      expect(await linesOf('test', name, secret, reads)).toEqual([]);
    });

    it('production with a key: no line', async () => {
      expect(await linesOf('production', 'fb-sa-name', '{"project_id":"p"}', 2)).toEqual([]);
    });
  });

  it('boot FAILS FAST when an SMS secret NAME is set but cannot resolve — never a silent half-configured client', async () => {
    process.env['SMS_GATEWAY_API_URL'] = 'https://gw.example';
    process.env['SMS_GATEWAY_API_KEY_SECRET_NAME'] = 'sms-api-key';
    resolveSecretValue.mockRejectedValueOnce(new Error('secret manager outage'));

    await expect(buildContributionProviderResolver({ pool })).rejects.toThrow('secret manager outage');
  });

  it('withScope delegates to withPariwarScope over the given pool', async () => {
    const scopedPool = { marker: 'pool' } as never;
    withPariwarScope.mockResolvedValue('scoped-result');

    await buildContributionProviderResolver({ pool: scopedPool });

    const depsPassed = createContributionProviderResolver.mock.calls[0]![0] as {
      withScope: <T>(pariwarId: string, fn: (db: unknown) => Promise<T>) => Promise<T>;
    };
    const fn = vi.fn();
    await depsPassed.withScope('pariwar-1', fn);
    expect(withPariwarScope).toHaveBeenCalledWith(scopedPool, 'pariwar-1', fn);
  });

  it('teardown closes the Firebase App cache exactly once', async () => {
    const close = vi.fn().mockResolvedValue(undefined);
    createFirebaseAppCache.mockReturnValue({ messagingFor: vi.fn(), close });

    const wiring = await buildContributionProviderResolver({ pool });
    await wiring.teardown();

    expect(close).toHaveBeenCalledTimes(1);
  });

  it('resolveConfig is wired to resolveSmsDltConfig, NOT the fail-loud resolveSecret (review finding, AI-8-3)', async () => {
    await buildContributionProviderResolver({ pool });

    const depsPassed = createContributionProviderResolver.mock.calls[0]![0] as {
      resolveConfig: unknown;
      resolveSecret: unknown;
    };
    expect(depsPassed.resolveConfig).toBe(resolveSmsDltConfig);
    expect(depsPassed.resolveConfig).not.toBe(depsPassed.resolveSecret);
  });

  it('resolveSecret resolves the global Firebase SA name from a process-lifetime cache (review finding, AI-8-3)', async () => {
    process.env['PUSH_FIREBASE_SA_SECRET_NAME'] = 'fb-sa-name';
    resolveSecretValue.mockImplementation(async (name: string) => `resolved:${name}`);

    await buildContributionProviderResolver({ pool });

    const depsPassed = createContributionProviderResolver.mock.calls[0]![0] as {
      resolveSecret: (name: string) => Promise<string>;
    };
    await depsPassed.resolveSecret('fb-sa-name');
    await depsPassed.resolveSecret('fb-sa-name');
    await depsPassed.resolveSecret('fb-sa-name');

    // resolveSecretValue is called once for the cached global name (a second, separate name still passes through).
    const fbSaCalls = resolveSecretValue.mock.calls.filter((c) => c[0] === 'fb-sa-name');
    expect(fbSaCalls).toHaveLength(1);
  });
});
