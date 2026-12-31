// Story 14.9 (AC8) — stands in for Google Secret Manager and Cloud KMS when an image is checked. Loaded before the server
// (`NODE_OPTIONS=--require`), from a mounted folder. ⛔ In no image, and no protection of anything.
//
// It is as strict as Google where the servers went wrong (F7, F9, F21): a secret nobody created is NOT_FOUND, a name with a dot is
// refused, and nothing is signed under a key without a version.
'use strict';
const { createRequire } = require('node:module');
const crypto = require('node:crypto');

const fromDomain = createRequire('/app/packages/domain/package.json');
const { SecretManagerServiceClient } = fromDomain('@google-cloud/secret-manager');
const { KeyManagementServiceClient } = fromDomain('@google-cloud/kms');

const refuse = (code, message) => Object.assign(new Error(`${code} ${message}`), { code });
const INVALID_ARGUMENT = 3;
const NOT_FOUND = 5;

const memberKey = () => crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ type: 'pkcs8', format: 'pem' });
/** What the operator creates before the first start (infra/dokploy/README.md). ⛔ Nothing else: a name missing there must fail here. */
const SECRETS = {
  'twt-check-cloud-sql-conn-string': () => process.env.STAND_IN_DATABASE_URL,
  'twt-check-member-jwt-private-key': memberKey,
  'twt-check-argon2-pepper': () => 'image-check-pepper',
  'twt-check-msg91': () => 'image-check-msg91',
  'sms-dlt-template_id-otp_login': () => 'a'.repeat(24),
  'sms-dlt-template_id-otp_step_up': () => 'b'.repeat(24),
};

SecretManagerServiceClient.prototype.accessSecretVersion = async ({ name }) => {
  const secret = /^projects\/twt-check\/secrets\/([A-Za-z0-9_-]{1,255})\/versions\/latest$/.exec(name);
  if (!secret) throw refuse(INVALID_ARGUMENT, `INVALID_ARGUMENT: the name ${name}`);
  if (!Object.hasOwn(SECRETS, secret[1])) throw refuse(NOT_FOUND, `NOT_FOUND: Secret [${name}] not found`);
  return [{ payload: { data: Buffer.from(SECRETS[secret[1]]()) } }];
};

const KEY = /^projects\/twt-check\/locations\/asia-south1\/keyRings\/check\/cryptoKeys\/([a-z0-9-]+)$/;
const VERSION = /^(projects\/.+\/cryptoKeys\/[a-z0-9-]+)\/cryptoKeyVersions\/([1-9]\d*)$/;
const bytesOf = (name) => crypto.createHash('sha256').update(`image-check|${name}`).digest();
const keyOf = (name) => {
  if (!KEY.test(name)) throw refuse(INVALID_ARGUMENT, `INVALID_ARGUMENT: Resource name [${name}]`);
  return bytesOf(name);
};

Object.assign(KeyManagementServiceClient.prototype, {
  getCryptoKey: async ({ name }) => {
    keyOf(name);
    return [{ name, versionTemplate: { protectionLevel: 'HSM' } }];
  },
  encrypt: async ({ name, plaintext, additionalAuthenticatedData }) => {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', keyOf(name), iv).setAAD(additionalAuthenticatedData);
    const sealed = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    return [{ ciphertext: Buffer.concat([iv, cipher.getAuthTag(), sealed]) }];
  },
  decrypt: async ({ name, ciphertext, additionalAuthenticatedData }) => {
    const whole = Buffer.from(ciphertext);
    const opener = crypto.createDecipheriv('aes-256-gcm', keyOf(name), whole.subarray(0, 12));
    opener.setAAD(additionalAuthenticatedData).setAuthTag(whole.subarray(12, 28));
    return [{ plaintext: Buffer.concat([opener.update(whole.subarray(28)), opener.final()]) }];
  },
  macSign: async ({ name, data }) => {
    const version = VERSION.exec(name);
    if (!version || !KEY.test(version[1])) throw refuse(INVALID_ARGUMENT, `INVALID_ARGUMENT: Resource name [${name}] must be a crypto key version`);
    return [{ mac: crypto.createHmac('sha256', bytesOf(name)).update(data).digest() }];
  },
});
