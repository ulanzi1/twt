// scripts/deploy-settings/deploy-settings.test.ts — Story 14.9 (AC3, AC7).
//
// `infra/dokploy/compose.yaml` passes every server the settings it reads. Before this story the api and the jobs worker stopped at the
// start with exactly the settings of that file, and nothing noticed. Runs as a step of ci.yml's `install` job and in scripts/ci-local.sh.
//
// What this does NOT prove: that a value is right, or that the servers start (ci.yml's `image` jobs start them).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { beforeAll, describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import { EXCEPTIONS, UNREADABLE, type Exception, type Server } from './exceptions.js';
import { foldersOf, settingsIn, sourcesOf, type SettingsRead } from './settings-read.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), 'utf8');

interface Service {
  environment?: Record<string, string | null>;
  healthcheck?: Record<string, unknown>;
  stop_grace_period?: string;
  init?: boolean;
}
const compose = (parse(read('infra/dokploy/compose.yaml')) as { services: Record<string, Service> }).services;
const SERVERS: readonly Server[] = ['api', 'jobs', 'public'];
const passed = (server: Server): Record<string, string | null> => compose[server]!.environment!;

/** Everything wrong between what a server reads, what it is given and what is excepted; an empty list means all is well. */
function problems(server: Server, seen: SettingsRead, given: readonly string[], exceptions: readonly Exception[]): string[] {
  const found: string[] = [];
  const mine = exceptions.filter((e) => e.servers.includes(server));
  const excepted = mine.flatMap((e) => e.names);
  for (const name of new Set(excepted)) if (excepted.filter((n) => n === name).length > 1) found.push(`${name}: excepted twice`);
  for (const name of seen.names.keys()) {
    if (!given.includes(name) && !excepted.includes(name)) found.push(`${name}: read by ${server}, not passed to it and not excepted`);
  }
  for (const name of given) if (!seen.names.has(name)) found.push(`${name}: passed to ${server}, which does not read it`);
  for (const exception of mine) {
    for (const name of exception.names) {
      const files = seen.names.get(name);
      if (given.includes(name)) found.push(`${name}: excepted for ${server} and passed to it`);
      if (!files) found.push(`${name}: excepted for ${server}, which does not read it`);
      const elsewhere = [...(files ?? [])].filter((file) => exception.onlyIn && !exception.onlyIn.some((p) => file === p || file.startsWith(`${p}/`)));
      if (elsewhere.length > 0) found.push(`${name}: the reason given for ${server} is not true, it is also read in ${elsewhere.join(', ')}`);
      if (exception.setByImage && !new RegExp(`^ENV (.* )?${name}=`, 'm').test(read(`apps/${server}/Dockerfile`))) found.push(`${name}: not set in the image of ${server}`);
    }
  }
  return found;
}

const seen = {} as Record<Server, SettingsRead>;
beforeAll(() => {
  for (const server of SERVERS) seen[server] = settingsIn(sourcesOf(root, foldersOf(root, `apps/${server}`)));
}, 60_000);

describe.each(SERVERS)('%s', (server) => {
  it('is given every setting it reads, or an exception says why not', () => {
    expect(problems(server, seen[server], Object.keys(passed(server)), EXCEPTIONS)).toEqual([]);
  });

  it('no read is left that nobody could follow', () => {
    const known = UNREADABLE.map(({ file, text }) => `${file} ${text}`);
    expect(seen[server].unreadable.map(({ file, text }) => `${file} ${text}`).filter((read) => !known.includes(read))).toEqual([]);
  });
});

it('each hand-checked read still exists', () => {
  const all = SERVERS.flatMap((server) => seen[server].unreadable.map(({ file, text }) => `${file} ${text}`));
  expect(UNREADABLE.filter(({ file, text }) => !all.includes(`${file} ${text}`))).toEqual([]);
});

describe('the scanner finds a name in each shape the code uses', () => {
  it('⭐ the three controls: an argument, a parameter named env, a constant of another package', () => {
    expect([...seen.api.names.get('ARGON2_MEMORY_COST')!]).toEqual(['apps/api/src/config.ts']);
    expect([...seen.jobs.names.get('SHEPHERD_FALLBACK_ACTOR_ID')!]).toEqual(['apps/jobs/src/shepherd-fallback-resolver.ts']);
    expect([...seen.jobs.names.get('CLAIM_NOMINEE_CALLS_CLEARED')!].sort()).toEqual(['apps/jobs/src/boot.ts', 'packages/domain/src/claim/contact-ladder.ts']);
  });

  const names = (...files: string[]): string[] => [...settingsIn(files.map((text, i) => ({ file: `f${String(i)}.ts`, text }))).names.keys()].sort();

  it.each<[string, string[], string[]]>([
    ['process.env, both ways', ["process.env['A_B']; process.env.C_D;"], ['A_B', 'C_D']],
    ['a page', ['import.meta.env.A_B;'], ['A_B']],
    ['destructured, renamed too', ['const { A_B, C_D: c, E_F = "x" } = process.env;'], ['A_B', 'C_D', 'E_F']],
    ['an argument', ['const int = (e: NodeJS.ProcessEnv, k: string) => e[k]; int(process.env, "A_B");'], ['A_B']],
    ['through two functions', ['function a(env: E, k: string) { return env[k]; } function b(env: E, k: string) { return a(env, k); } b(env, "A_B");'], ['A_B']],
    ['through a function of another file', ['export function a(k: string) { return process.env[k]; }', 'import { a } from "./f0"; a("A_B");'], ['A_B']],
    ['the default of a parameter', ['function a(k = "A_B") { return process.env[k]; } a();'], ['A_B']],
    ['a constant of another file, by name and in a namespace', ["export const K = 'A_B'; export const NAME_VAR = 'C_D';", 'process.env[K]; env[ns.NAME_VAR];'], ['A_B', 'C_D']],
    ['a table of names', ["const T = { a: 'A_B', b: 'C_D' } as const; const f = (k: keyof typeof T) => { const n = T[k]; return env[n]; };"], ['A_B', 'C_D']],
    ['either of two', ["env[x ? 'A_B' : 'C_D']; env[y ?? 'E_F'];const y = 'G_H';"], ['A_B', 'C_D', 'E_F', 'G_H']],
    ['the environment under another name', ["const settings = process.env; settings['A_B'];"], ['A_B']],
    ['given to a parameter of another name', ["function a(from: NodeJS.ProcessEnv) { return from['A_B']; } a(process.env);"], ['A_B']],
    ['a comment, or a field of something else', ["// process.env['A_B']\nenv.payload; row.A_B;"], []],
    ['taken apart in a parameter', ['function a({ A_B, C_D: c }: NodeJS.ProcessEnv) {} a(process.env); function b({ E_F } = process.env) {}'], ['A_B', 'C_D', 'E_F']],
    ['taken apart in a parameter of another type, given the environment by a call', ['function a({ A_B }: Env) {} a(process.env);'], ['A_B']],
    // ⚠ These two name the environment somewhere: a file that never does is not read at all, and they would pass by that alone.
    ['taken apart in a parameter that is not the environment', ['function a({ A_B }: Options) {} a(options); // env'], []],
    ['taken apart in a parameter that only holds the environment', ['function a({ env, ...rest }: { env: NodeJS.ProcessEnv }) {}'], []],
    ['asked whether it is there', ["'A_B' in process.env; const K = 'C_D'; K in env;"], ['A_B', 'C_D']],
    ['asked of something else', ["'A_B' in row; // env"], []],
  ])('%s', (_what, files, expected) => {
    expect(names(...files)).toEqual(expected);
  });

  it('a name it cannot follow is reported, not skipped', () => {
    const { names: none, unreadable } = settingsIn([{ file: 'f.ts', text: 'process.env[`A_${x}`]; const { ...all } = process.env; function a(k: string) { return env[k]; } const { [x]: y } = process.env;' }]);
    expect(none.size).toBe(0);
    expect(unreadable.map(({ text }) => text)).toEqual(['process.env[`A_${x}`]', '{ ...all } = process.env', 'env[k]', '{ [x]: y } = process.env']);
  });

  it('an Astro page: its first part and its body', () => {
    const page = { file: 'p.astro', text: "---\nconst a = process.env['A_B'];\n---\n<p>{import.meta.env.C_D}</p>" };
    expect([...settingsIn([page]).names.keys()].sort()).toEqual(['A_B', 'C_D']);
  });
});

describe('the check fails when it should', () => {
  const api = (given: readonly string[], exceptions: readonly Exception[] = EXCEPTIONS): string[] => problems('api', seen.api, given, exceptions);
  const all = Object.keys(passed('api'));

  it('⭐ the file before this story: the settings that stopped the api, and the ones nobody could switch on', () => {
    const added = [
      'GOOGLE_CLOUD_PROJECT', 'KMS_TEST_MODE', 'ADMIN_KEK_RESOURCE_NAME', 'ADMIN_HMAC_RESOURCE_NAME', 'ADMIN_HMAC_KEY_VERSION', 'ADMIN_KMS_LOCATION',
      'DATABASE_URL_SECRET_NAME', 'MEMBER_JWT_PRIVATE_KEY_SECRET_NAME', 'OTP_AUDIT_CORRELATION_KEY', 'CLAIM_DOCUMENT_BUCKET', 'DEFAULT_SIGNUP_PARIWAR_ID',
    ]; // prettier-ignore
    const before = api(all.filter((name) => !added.includes(name)));
    expect(before).toEqual(expect.arrayContaining(added.map((name) => `${name}: read by api, not passed to it and not excepted`)));
    expect(before).toHaveLength(added.length);
  });

  it('a setting passed that nobody reads, and one passed though it is excepted', () => {
    expect(api([...all, 'NO_SUCH_SETTING'])).toEqual(['NO_SUCH_SETTING: passed to api, which does not read it']);
    expect(api([...all, 'LOGIN_RATE_MAX'])).toEqual(['LOGIN_RATE_MAX: excepted for api and passed to it']);
  });

  it('an exception nobody reads any more, one given twice, and one whose reason is not true', () => {
    const extra = (e: Exception): string[] => api(all, [...EXCEPTIONS, e]);
    expect(extra({ servers: ['api'], reason: 'x', names: ['GONE_SETTING'] })).toEqual(['GONE_SETTING: excepted for api, which does not read it']);
    expect(extra({ servers: ['api'], reason: 'x', names: ['LOGIN_RATE_MAX'] })).toEqual(['LOGIN_RATE_MAX: excepted twice']);
    expect(extra({ servers: ['api'], reason: 'x', onlyIn: ['apps/jobs/src'], names: ['SESSION_SECRET'] })).toContain(
      'SESSION_SECRET: the reason given for api is not true, it is also read in apps/api/src/config.ts',
    );
    expect(extra({ servers: ['api'], reason: 'x', setByImage: true, names: ['SESSION_SECRET'] })).toContain('SESSION_SECRET: not set in the image of api');
  });
});

describe('the form of each setting', () => {
  const required = (name = '[A-Z_]+'): RegExp => new RegExp(`\\$\\{${name}:\\?[^{}$]+\\}`);

  it.each<[Server, string[]]>([
    [
      'api',
      ['GOOGLE_CLOUD_PROJECT', 'ADMIN_KEK_RESOURCE_NAME', 'ADMIN_HMAC_RESOURCE_NAME', 'ADMIN_HMAC_KEY_VERSION', 'ADMIN_KMS_LOCATION', 'OTP_AUDIT_CORRELATION_KEY',
       'SESSION_SECRET', 'SERVICE_DATABASE_URL', 'DOKPLOY_API_URL', 'DOKPLOY_API_TOKEN', 'SMS_GATEWAY_API_KEY_SECRET_NAME', 'EDGE_AUTH_SECRET'],
    ],
    ['jobs', ['GOOGLE_CLOUD_PROJECT', 'ADMIN_KEK_RESOURCE_NAME', 'ADMIN_HMAC_RESOURCE_NAME', 'ADMIN_HMAC_KEY_VERSION', 'ADMIN_KMS_LOCATION', 'SERVICE_DATABASE_URL']],
    ['public', ['PUBLIC_PARIWAR_ID', 'EDGE_AUTH_SECRET']],
  ])('%s: without these the deployment stops and names them', (server, names) => { // prettier-ignore
    for (const name of names) expect(passed(server)[name], name).toMatch(new RegExp(`^${required(name).source}$`));
  });

  it('the values written out', () => {
    for (const server of ['api', 'jobs'] as const) {
      expect(passed(server)['KMS_TEST_MODE']).toBe('live');
      expect(passed(server)['ARGON2_PEPPER_SECRET_NAME']).toMatch(new RegExp(`^twt-${required('ENV').source}-argon2-pepper$`));
    }
    expect(passed('api')['DATABASE_URL_SECRET_NAME']).toMatch(new RegExp(`^twt-${required('ENV').source}-cloud-sql-conn-string$`));
    expect(passed('api')['MEMBER_JWT_PRIVATE_KEY_SECRET_NAME']).toMatch(new RegExp(`^twt-${required('ENV').source}-member-jwt-private-key$`));
    expect(passed('public')['PUBLIC_API_ORIGIN']).toBe('http://api:3000');
  });

  it('⛔ the public server has a database login of its own, never the shared address', () => {
    expect(passed('public')['DATABASE_URL']).toMatch(new RegExp(`^${required('PUBLIC_DATABASE_URL').source}$`));
    expect(JSON.stringify(compose)).not.toMatch(/\$\{DATABASE_URL\b/);
  });

  it('⛔ an optional setting is really unset when nobody sets it (`NAME:`); the older forms that give an empty text do not spread', () => {
    // `${NAME}`, `${NAME:-}`, `${NAME-}` and `$NAME` all hand the server an empty text when nobody sets it, under this name or another.
    const emptyText = (value: unknown): boolean => typeof value === 'string' && /^\$(\{[A-Z][A-Z0-9_]*(:?-)?\}|[A-Z][A-Z0-9_]*)$/.test(value);
    const older = SERVERS.flatMap((server) => Object.entries(passed(server)).filter(([, value]) => emptyText(value)).map(([name]) => `${server} ${name}`));
    expect(['${X}', '${X:-}', '${X-}', '${OTHER:-}', '$X'].every(emptyText)).toBe(true);
    expect(['${X:-info}', '${X:?why}', 'twt-${X}', '$$X', null].some(emptyText)).toBe(false);
    expect(older.sort()).toEqual([
      'api APP_LINKS_BASE_URL',
      'api CLAIM_NOMINEE_CALLS_CLEARED',
      'api INVITE_LINKS_ENABLED',
      'api SMS_GATEWAY_PREFLIGHT_KEY_SECRET_NAME',
      'api SMS_REPORT_WEBHOOK_TOKEN_NEXT_SECRET_NAME',
      'api SMS_REPORT_WEBHOOK_TOKEN_SECRET_NAME',
      'jobs APP_LINKS_BASE_URL',
      'jobs CLAIM_NOMINEE_CALLS_CLEARED',
      'jobs SMS_GATEWAY_API_KEY_SECRET_NAME',
      'jobs SMS_GATEWAY_PREFLIGHT_KEY_SECRET_NAME',
      'public APP_DISPLAY_NAME',
      'public APP_LINKS_ANDROID_APPS',
      'public APP_LINKS_IOS_APP_IDS',
      'public APP_STORE_URL_ANDROID',
      'public APP_STORE_URL_IOS',
    ]);
    for (const name of ['DEFAULT_SIGNUP_PARIWAR_ID', 'VYAWASTHA_SHULK_VPA', 'CLAIM_DOCUMENT_BUCKET', 'TURNSTILE_SECRET_NAME']) expect(passed('api')[name], name).toBeNull();
  });

  it('⛔ no switch is turned on, or could be, from this file: each waits for its roster row', () => {
    const text = JSON.stringify(compose);
    for (const name of ['MEMORIAL_AUTHORSHIP_ENABLED', 'IN_MEMORIAM_ENABLED', 'REGISTRATION_DRAFTS_ENABLED', 'REGISTRATION_DRAFT_PHOTOS_ENABLED', 'REGISTRATION_DRAFT_SMS_READY', 'STAFF_EMAIL_PROVIDER']) {
      expect(text).not.toContain(name);
    }
  });
});

describe('health checks and stopping (AC7)', () => {
  it.each([
    ['api', 'http://127.0.0.1:3000/api/v1/_meta/health'],
    ['jobs', 'http://127.0.0.1:8080/health'],
  ])('%s is asked at %s', (server, address) => {
    expect(compose[server]!.healthcheck).toEqual({
      test: ['CMD', 'wget', '-q', '-O', '/dev/null', address],
      interval: '10s',
      timeout: '5s',
      retries: 6,
      start_period: '120s',
      start_interval: '2s',
    });
  });

  it('⛔ the public server has none, and Docker’s own first process so that it stops; jobs gets time to finish', () => {
    expect(compose['public']!.healthcheck).toBeUndefined();
    expect(compose['public']!.init).toBe(true);
    expect(compose['jobs']!.stop_grace_period).toBe('40s');
  });
});
