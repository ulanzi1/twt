// Story 14.9 (AC4.1, AC4.4) — the ONE rule that turns a server's settings into its encryption keys, for the api and the jobs worker.
//
// Before: with `KMS_TEST_MODE` unset a production server started on stand-in keys made from the password pepper and said nothing
// (F8), and with live keys every search by email or mobile failed, because Google signs only under a key VERSION (F21).

import { beforeEach, describe, expect, it, vi } from 'vitest';

const asked = vi.hoisted(() => ({ macSign: [] as string[], getCryptoKey: [] as string[] }));

vi.mock('@google-cloud/kms', () => ({
  KeyManagementServiceClient: class {
    getCryptoKey({ name }: { name: string }) {
      asked.getCryptoKey.push(name);
      return Promise.resolve([{ versionTemplate: { protectionLevel: 'HSM' } }]);
    }
    macSign({ name }: { name: string }) {
      asked.macSign.push(name);
      return Promise.resolve([{ mac: Buffer.from('mac') }]);
    }
  },
}));

const { buildEncryptionFromSettings, createCloudKmsProvider } = await import('../../src/encryption/index.js');

const KEYS = 'projects/p/locations/asia-south1/keyRings/r/cryptoKeys';
const LIVE = {
  NODE_ENV: 'production',
  KMS_TEST_MODE: 'live',
  ADMIN_KEK_RESOURCE_NAME: `${KEYS}/kek`,
  ADMIN_HMAC_RESOURCE_NAME: `${KEYS}/hmac`,
  ADMIN_HMAC_KEY_VERSION: '1',
  ADMIN_KMS_LOCATION: 'asia-south1',
  GOOGLE_CLOUD_PROJECT: 'p',
};
const build = (env: Record<string, string | undefined>) => buildEncryptionFromSettings({ env, pepper: 'pepper', who: 'test' });

beforeEach(() => {
  asked.macSign.length = 0;
  asked.getCryptoKey.length = 0;
});

describe('production refuses stand-in keys (F8, DL2)', () => {
  it.each([undefined, '', 'fake', 'Live', ' '])('KMS_TEST_MODE %j: refuses, and names the setting', (KMS_TEST_MODE) => {
    expect(() => build({ ...LIVE, KMS_TEST_MODE })).toThrow(/KMS_TEST_MODE/);
  });

  it.each(['Production', ' PRODUCTION '])('NODE_ENV %j is production too', (NODE_ENV) => {
    expect(() => build({ NODE_ENV })).toThrow(/KMS_TEST_MODE/);
  });

  it('control: production with live keys is built', () => {
    expect(build(LIVE).kekRef).toEqual({ resourceName: `${KEYS}/kek` });
  });

  it.each([undefined, 'test', 'development'])('control: NODE_ENV %j without the setting still gets the stand-in keys', (NODE_ENV) => {
    expect(build({ NODE_ENV }).kekRef.resourceName).toBe('fake:admin-kek');
  });

  it('outside production an unknown word is refused as before', () => {
    expect(() => build({ KMS_TEST_MODE: 'real' })).toThrow("KMS_TEST_MODE must be 'fake' or 'live'");
  });
});

describe('live keys need every setting, the version of the signing key among them (F21)', () => {
  it.each(['ADMIN_KEK_RESOURCE_NAME', 'ADMIN_HMAC_RESOURCE_NAME', 'ADMIN_HMAC_KEY_VERSION', 'ADMIN_KMS_LOCATION', 'GOOGLE_CLOUD_PROJECT'])(
    '%s missing or blank: refuses, and names it',
    (name) => {
      for (const value of [undefined, '', ' ']) expect(() => build({ ...LIVE, [name]: value }), JSON.stringify(value)).toThrow(name);
    },
  );

  it.each(['0', '-1', '1.5', 'v1', '01', '1 ', 'latest', `${KEYS}/hmac/cryptoKeyVersions/1`])('version %j is not a whole number from 1: refuses', (version) => {
    expect(() => build({ ...LIVE, ADMIN_HMAC_KEY_VERSION: version })).toThrow('ADMIN_HMAC_KEY_VERSION');
  });

  it('the version typed into the key name as well: refuses (Google would be asked for a version of a version)', () => {
    expect(() => build({ ...LIVE, ADMIN_HMAC_RESOURCE_NAME: `${KEYS}/hmac/cryptoKeyVersions/1` })).toThrow('ADMIN_HMAC_RESOURCE_NAME');
  });

  it('the version is asked for outside production too, whenever live keys are on', () => {
    expect(() => build({ ...LIVE, NODE_ENV: 'development', ADMIN_HMAC_KEY_VERSION: undefined })).toThrow('ADMIN_HMAC_KEY_VERSION');
  });

  it('⭐ Google signs under the VERSION; the question what kind of key it is goes to the key itself', async () => {
    const { kms, hmacKeyRef } = build({ ...LIVE, ADMIN_HMAC_KEY_VERSION: '12' });
    expect(hmacKeyRef).toEqual({ resourceName: `${KEYS}/hmac`, keyVersion: '12' });
    await kms.computeHmac(hmacKeyRef, Buffer.from('x'), { pariwarId: 'a' });
    expect(asked.macSign).toEqual([`${KEYS}/hmac/cryptoKeyVersions/12`]);
    expect(asked.getCryptoKey).toEqual([`${KEYS}/kek`, `${KEYS}/hmac`]);
  });

  it('⛔ a reference without a version is refused before Google is asked anything', async () => {
    const ref = { resourceName: `${KEYS}/hmac` };
    const kms = createCloudKmsProvider({ kekRef: { resourceName: `${KEYS}/kek` }, hmacKeyRef: ref, projectId: 'p', location: 'l' });
    await expect(kms.computeHmac(ref, Buffer.from('x'), { pariwarId: 'a' })).rejects.toThrow(/version/);
    expect([...asked.macSign, ...asked.getCryptoKey]).toEqual([]);
  });
});

describe('the stand-in keys did not change', () => {
  it('the same pepper gives the same search value, as the two copies this replaces did', async () => {
    const { kms, hmacKeyRef } = build({});
    const { createHash, createHmac } = await import('node:crypto');
    const key = createHash('sha256').update('twt-admin-hmac|pepper').digest();
    const mac = await kms.computeHmac(hmacKeyRef, Buffer.from('x'), { pariwarId: 'a' });
    expect(mac.toString('hex')).toBe(createHmac('sha256', key).update('pariwar:a|x').digest('hex'));
  });
});
