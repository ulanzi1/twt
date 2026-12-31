// Story 14.8 (AC1 to AC5) — the admin site loads at its deployed address.
//
//   · every path of the REAL router, asked of the REAL `infra/dokploy/compose.yaml`: on the admin host, over HTTPS, the admin
//     server answers; over plain HTTP nothing does, on any host; elsewhere the public site and the api keep their addresses;
//   · ⭐ the check is shown to FAIL on changed copies of the rules (today's rules, a lost priority, a lost label, …);
//   · every in-site link written as text leads to a page that exists;
//   · the admin image copies what a clean checkout needs, and its server never lets a browser keep an old page.
//
// ⚠ `import.meta.url` is not a file address under jsdom: paths start at `process.cwd()` (= `apps/admin`).

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { APP_LINK_PATH_LIST } from '@twt/contracts';
import * as ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { router } from '../src/router.js';
import {
  adminHostIsRequiredIn,
  answeredBy,
  fillAdminHost,
  parseRule,
  readDeployment,
  valuesNaming,
  type EntryPoint,
} from './_traefik-rules.js';

const ADMIN = process.cwd();
const ROOT = path.resolve(ADMIN, '../..');
const compose = readFileSync(path.join(ROOT, 'infra/dokploy/compose.yaml'), 'utf8');

const ADMIN_HOST = 'admin.example.org';
const OTHER_HOSTS = ['example.org', 'www.example.org', '203.0.113.7'];
const ID = '2b7c0a4e-5d1f-4e8a-9c3b-1f2e3d4c5b6a';

/** Every address the router knows, its parameters filled. */
const routerPages = Object.keys(router.routesByPath).map((page) => page.replace(/\$[A-Za-z]+/g, ID));
/** What a browser also asks the admin server for: the page itself, a script, and an address that does not exist. */
const ALSO_ADMIN = ['/', '/assets/index-abc123.js', '/no-such-page'];

const API_ADDRESSES = ['/api/v1/auth/session', `/api/v1/pariwars/${ID}/members/search`];
const PUBLIC_ADDRESSES = [
  `/p/${ID}/`,
  `/p/${ID}/members`,
  '/.well-known/apple-app-site-association',
  '/.well-known/assetlinks.json',
  ...APP_LINK_PATH_LIST,
  '/_astro/page.abc123.css',
];
/** Off the admin host these belong to nobody: Traefik answers 404. */
const NOBODYS_ADDRESSES = ['/', '/login', '/admin', '/admin/login', '/assets/index-abc123.js'];

/** Everything that is wrong with the rules, in words; an empty list means that every address arrives. */
function problems(composeText: string, pages: readonly string[] = routerPages): string[] {
  const found: string[] = [];
  if (pages.length === 0) found.push('the router has no pages');

  const uses = valuesNaming(composeText, 'ADMIN_HOST');
  if (uses.length !== 3) found.push(`ADMIN_HOST stands in ${String(uses.length)} values, not 3`);
  if (!uses.every(adminHostIsRequiredIn)) found.push('ADMIN_HOST is not required everywhere');

  // An optional `${ADMIN_HOST}` is named above; it is filled here so that the addresses can still be asked.
  const { routers } = readDeployment(composeText.replaceAll('${ADMIN_HOST}', ADMIN_HOST), ADMIN_HOST);
  const ask = (entryPoint: EntryPoint, host: string, address: string, expected: string | null): void => {
    const got = answeredBy(routers, { entryPoint, host, path: address });
    if (got === expected) return;
    const scheme = entryPoint === 'web' ? 'http' : 'https';
    found.push(`${scheme}://${host}${address}: ${got ?? 'nobody'}, not ${expected ?? 'nobody'}`);
  };

  const adminAddresses = [...pages, ...ALSO_ADMIN];
  for (const address of adminAddresses) ask('websecure', ADMIN_HOST, address, 'admin');
  for (const host of [ADMIN_HOST, ...OTHER_HOSTS]) {
    for (const address of API_ADDRESSES) ask('websecure', host, address, 'api');
    for (const address of [...adminAddresses, ...API_ADDRESSES, ...PUBLIC_ADDRESSES, ...NOBODYS_ADDRESSES]) {
      ask('web', host, address, null);
    }
  }
  for (const host of OTHER_HOSTS) {
    for (const address of PUBLIC_ADDRESSES) ask('websecure', host, address, 'public');
    for (const address of NOBODYS_ADDRESSES) ask('websecure', host, address, null);
  }
  return found;
}

/** A changed copy. ⛔ A change that finds nothing to change throws, so a leg cannot pass on the unchanged file. */
function changed(text: string, from: string | RegExp, to: string): string {
  const copy = text.replace(from, to);
  if (copy === text) throw new Error(`nothing to change: ${String(from)}`);
  return copy;
}

/** The copy without one label of one service. */
function withoutLabel(text: string, service: string, label: string): string {
  const start = text.indexOf(`\n  ${service}:\n`);
  const at = text.indexOf(`\n      - "${label}`, start);
  const next = text.slice(start + 1).search(/\n {2}[a-z]+:\n/);
  if (start < 0 || at < 0 || (next >= 0 && at > start + 1 + next)) throw new Error(`${service} has no label ${label}`);
  return text.slice(0, at) + text.slice(text.indexOf('\n', at + 1));
}

describe('every address arrives (AC1, AC2, AC4)', () => {
  it('the router has pages to ask about', () => {
    expect(routerPages.length).toBeGreaterThan(50);
    expect(routerPages).toContain('/login');
    expect(routerPages).toContain(`/p/${ID}/members`);
    expect(routerPages.filter((page) => page.includes('$'))).toEqual([]);
  });

  it('the real rules: admin on its host, the api and the public site where they were, nothing over plain HTTP', () => {
    expect(problems(compose)).toEqual([]);
  });

  it('the labels are the ones decided', () => {
    const { services, routers, networks } = readDeployment(compose, ADMIN_HOST);
    expect(routers.map(({ name, service, rule, priority, entryPoints }) => ({ name, service, rule, priority, entryPoints }))).toEqual([
      { name: 'twt-api', service: 'api', rule: 'PathPrefix(`/api/v1`)', priority: 20000, entryPoints: ['websecure'] },
      { name: 'twt-admin', service: 'admin', rule: `Host(\`${ADMIN_HOST}\`)`, priority: 10000, entryPoints: ['websecure'] },
      { name: 'twt-api-down', service: 'admin', rule: 'PathPrefix(`/api/v1`)', priority: 15000, entryPoints: ['websecure'] },
      { name: 'twt-public', service: 'public', rule: 'PathPrefix(`/p/`)', priority: 17, entryPoints: ['websecure'] },
      expect.objectContaining({ name: 'twt-public-app-links', service: 'public', entryPoints: ['websecure'] }),
    ]);
    expect(Object.fromEntries([...services].map(([name, s]) => [name, s.port]))).toEqual({
      api: '3000',
      admin: '80',
      jobs: undefined,
      public: '4321',
    });
    for (const name of ['api', 'admin', 'public']) {
      expect(services.get(name)!.enabled).toBe(true);
      expect(services.get(name)!.labels.get('traefik.docker.network')).toBe('dokploy-network');
      expect(services.get(name)!.networks).toEqual(['dokploy-network', 'default']);
    }
    expect(networks).toEqual({ 'dokploy-network': { external: true } });
  });

  it('⛔ while the api is down its addresses reach the admin server, which answers 503, on every host', () => {
    // A stopped container is one Traefik does not know: here, the api switched off.
    const down = readDeployment(changed(compose, '- "traefik.enable=true"', '- "traefik.enable=false"'), ADMIN_HOST).routers;
    expect(down.map((router) => router.service)).not.toContain('api');
    const answers = [ADMIN_HOST, ...OTHER_HOSTS].flatMap((host) =>
      API_ADDRESSES.map((address) => answeredBy(down, { entryPoint: 'websecure', host, path: address })),
    );
    expect([...new Set(answers)]).toEqual(['admin']);
  });

  it('⛔ jobs has no address', () => {
    const jobs = readDeployment(compose, ADMIN_HOST).services.get('jobs')!;
    expect(jobs.labels.size).toBe(0);
    expect(jobs.networks).toEqual([]);
  });
});

describe('the check fails when an address would not arrive (AC4)', () => {
  it("the rules before this story: an empty page, and the Pariwar's pages on the public site (F1)", () => {
    const before = changed(
      changed(
        changed(compose, /\n *- "traefik\.http\.routers\.[a-z-]+\.(priority|entrypoints)=.*"/g, ''),
        /\n *- "traefik\.http\.routers\.twt-api-down\.rule=.*"/,
        '',
      ),
      /twt-admin\.rule=.*"/,
      'twt-admin.rule=PathPrefix(`/admin`)"',
    );
    expect(problems(before)).toEqual(
      expect.arrayContaining([
        `https://${ADMIN_HOST}/login: nobody, not admin`,
        `https://${ADMIN_HOST}/assets/index-abc123.js: nobody, not admin`,
        `https://${ADMIN_HOST}/p/${ID}/members: public, not admin`,
      ]),
    );
  });

  it('no priority on the api: the admin server answers in its place (F2)', () => {
    expect(problems(withoutLabel(compose, 'api', 'traefik.http.routers.twt-api.priority='))).toContain(
      `https://${ADMIN_HOST}/api/v1/auth/session: admin, not api`,
    );
  });

  it('a page of the site under /api/v1', () => {
    expect(problems(compose, [...routerPages, '/api/v1/x'])).toEqual([`https://${ADMIN_HOST}/api/v1/x: api, not admin`]);
  });

  it('no pages at all', () => {
    expect(problems(compose, [])).toEqual(['the router has no pages']);
  });

  it.each([
    ['admin', `https://${ADMIN_HOST}/login: nobody, not admin`],
    ['api', `https://${ADMIN_HOST}/api/v1/auth/session: admin, not api`],
    ['public', `https://example.org/p/${ID}/: nobody, not public`],
  ])('traefik.enable taken off %s', (service, expected) => {
    expect(problems(withoutLabel(compose, service, 'traefik.enable='))).toContain(expected);
  });

  it.each([
    ['api', 'twt-api', `http://${ADMIN_HOST}/api/v1/auth/session: api, not nobody`],
    ['admin', 'twt-admin', `http://${ADMIN_HOST}/login: admin, not nobody`],
    ['admin', 'twt-api-down', 'http://example.org/api/v1/auth/session: admin, not nobody'],
    ['public', 'twt-public', `http://example.org/p/${ID}/: public, not nobody`],
    ['public', 'twt-public-app-links', 'http://example.org/peer-request: public, not nobody'],
  ])('entrypoints taken off %s (%s): port 80 answers (F11)', (service, name, expected) => {
    expect(problems(withoutLabel(compose, service, `traefik.http.routers.${name}.entrypoints=`))).toContain(expected);
  });

  it.each([0, 1, 2])('ADMIN_HOST made optional in its use %i', (use) => {
    let seen = -1;
    const optional = compose.replace(/\$\{ADMIN_HOST:\?[^}]+\}/g, (text) => ((seen += 1) === use ? '${ADMIN_HOST}' : text));
    expect(optional).not.toBe(compose);
    expect(problems(optional)).toEqual(['ADMIN_HOST is not required everywhere']);
  });
});

describe('the reader of rules refuses what it does not know', () => {
  const file = (label: string): string => `services:\n  x:\n    labels:\n      - "traefik.enable=true"\n      - "${label}"\n`;

  it.each([
    'HostRegexp(`.*`)',
    '!Path(`/x`)',
    '(Path(`/x`))',
    'Path(`/x`, `/y`)',
    'Path(`/x`) &&',
    'Path(`/x`) Path(`/y`)',
    'Host(`https://admin.example.org`)',
    '',
  ])('rule %j', (rule) => {
    expect(() => parseRule(rule)).toThrow();
  });

  it.each([
    'traefik.http.routers.x.middlewares=y',
    'traefik.http.routers.x.priority=high',
    'traefik.http.routers.x.entrypoints=websecure,other',
    'traefik.http.routers.x.priority=5',
    'traefik.http.routers.x.rule=Path(`${OTHER}`)',
  ])('label %s', (label) => {
    expect(() => readDeployment(file(label), ADMIN_HOST)).toThrow();
  });

  it('two services with the same priority for one address', () => {
    const { routers } = readDeployment(
      'services:\n' +
        ['a', 'b'].map((s) => `  ${s}:\n    labels:\n      - "traefik.enable=true"\n      - "traefik.http.routers.${s}.rule=Path(\`/x\`)"\n`).join(''),
      ADMIN_HOST,
    );
    expect(() => answeredBy(routers, { entryPoint: 'web', host: 'h', path: '/x' })).toThrow(/both answer/);
  });

  it('&& binds tighter than ||, and Host ignores case', () => {
    const matches = parseRule('Host(`a.org`) && PathPrefix(`/x`) || Path(`/y`)');
    expect([matches('A.org', '/x1'), matches('b.org', '/x1'), matches('b.org', '/y'), matches('b.org', '/y/')]).toEqual([true, false, true, false]);
  });
});

describe('one setting for the address (AC3)', () => {
  const { services } = readDeployment(compose, ADMIN_HOST);
  const environment = (service: string): Readonly<Record<string, string>> => services.get(service)!.environment;

  it('the sign-in check of the api and the links of the staff emails both use it', () => {
    expect(fillAdminHost(environment('api')['WEBAUTHN_EXPECTED_ORIGIN']!, ADMIN_HOST)).toBe(`https://${ADMIN_HOST}`);
    expect(fillAdminHost(environment('jobs')['ADMIN_APP_ORIGIN']!, ADMIN_HOST)).toBe(`https://${ADMIN_HOST}`);
  });

  it('⛔ no staff email is switched on by this file (roster Row 24)', () => {
    expect(valuesNaming(compose, 'STAFF_EMAIL_PROVIDER')).toEqual([]);
    expect(Object.keys(environment('jobs'))).not.toContain('STAFF_EMAIL_PROVIDER');
  });
});

describe('every in-site link written as text leads to a page (AC4, AC6)', () => {
  function sources(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return sources(full);
      return /\.tsx?$/.test(entry.name) ? [full] : [];
    });
  }

  /**
   * Every address a link is given, read from the syntax tree: `href="…"`, `href={…}`, `href: …` in an object and `….href = …`.
   * Each string in that expression that starts with `/` (or `#/`, no such address) is one: in either branch of a condition, after
   * `??`, on any line. A comment is not read. ⚠ Not read: what stands INSIDE a `${…}` (it is only a place to fill), a template that
   * starts with one, a relative address, an address kept in a variable, and `location.assign` or `window.open`.
   */
  function linksIn(source: string, file = 'source.tsx'): string[] {
    const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const found: string[] = [];
    const take = (text: string): void => {
      if (/^#?\//.test(text)) found.push(text);
    };
    const strings = (node: ts.Node): void => {
      if (ts.isStringLiteralLike(node)) take(node.text);
      else if (ts.isTemplateExpression(node)) take(node.head.text + node.templateSpans.map((span) => '${…}' + span.literal.text).join(''));
      else ts.forEachChild(node, strings);
    };
    const walk = (node: ts.Node): void => {
      if (ts.isJsxAttribute(node) && node.name.getText(tree) === 'href' && node.initializer) strings(node.initializer);
      else if (ts.isPropertyAssignment(node) && node.name.getText(tree) === 'href') strings(node.initializer);
      else if (
        ts.isBinaryExpression(node) &&
        node.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
        ts.isPropertyAccessExpression(node.left) &&
        node.left.name.text === 'href'
      ) {
        strings(node.right);
      }
      ts.forEachChild(node, walk);
    };
    walk(tree);
    return found;
  }

  /** ⛔ `matchedRoutes` always holds `/`, even for an address that does not exist; only `foundRoute` says that a page was found. */
  function leadsToAPage(link: string): boolean {
    if (link.startsWith('#')) return false;
    const address = link.replace(/\$\{[^}]*\}/g, ID).replace(/[?#].*$/, '');
    return router.getMatchedRoutes(address).foundRoute !== undefined;
  }

  const links = sources(path.join(ADMIN, 'src')).flatMap((file) =>
    linksIn(readFileSync(file, 'utf8'), file).map((link) => ({ file: path.relative(ADMIN, file), link })),
  );

  it('there are links to check', () => {
    expect(links.length).toBeGreaterThan(0);
  });

  it('the links the helpdesk and Trustee-Lite pages hold as data are read too', () => {
    const readFrom = (file: string): string[] => links.filter((found) => found.file === file).map(({ link }) => link);
    expect(readFrom('src/modules/helpdesk/crossLinks.ts')).toHaveLength(3);
    // two of the six are written `href: id ? '…' : null`
    expect(readFrom('src/modules/trustee-lite/crossLinks.ts')).toHaveLength(6);
    expect(linksIn('({ href: `/p/${p}/no-such-page` })').map(leadsToAPage)).toEqual([false]);
  });

  it('each one is a page of the router', () => {
    expect(links.filter(({ link }) => !leadsToAPage(link))).toEqual([]);
  });

  it('⭐ the two links this story repaired would be refused', () => {
    const before = [
      '<a href={`/moderation/appeals?member=${encodeURIComponent(payload.memberId)}`} />',
      "<a className=\"underline\" href={`#/niyamavali/${String(s.data['clauseId'])}`} />",
      '<a href="/moderation/appeals" />',
    ].map((source) => linksIn(source));
    expect(before.map((found) => found.length)).toEqual([1, 1, 1]);
    expect(before.flat().map(leadsToAPage)).toEqual([false, false, false]);
  });

  it.each([
    ['in the other branch of a condition', '<a href={ok ? `/login` : `/no-such-page`} />'],
    ['after ??', '<a href={given ?? "/no-such-page"} />'],
    ['after a condition with ?.', '({ href: row?.id ? `/no-such-page` : null })'],
    ['on the next line', '({ href: id\n  ? "/no-such-page"\n  : null })'],
    ['assigned', 'window.location.href = "/no-such-page";'],
  ])('a dead address %s is refused', (_where, source) => {
    expect(linksIn(source).filter((link) => !leadsToAPage(link))).toEqual(['/no-such-page']);
  });

  it('a jump inside a page, a telephone link and a comment are not addresses of the site', () => {
    expect(linksIn('<><a href={`#${DECISION_SLOT_ID}`} /><a href={`tel:${number}`} /></>')).toEqual([]);
    expect(linksIn('// href: "/no-such-page"\nexport const none = null;')).toEqual([]);
  });
});

describe('the image builds from a clean checkout, and its server never keeps an old page (AC5)', () => {
  const dockerfile = readFileSync(path.join(ADMIN, 'Dockerfile'), 'utf8');
  const nginx = readFileSync(path.join(ADMIN, 'nginx.conf'), 'utf8').replace(/#.*$/gm, '');

  interface Manifest {
    name: string;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
    peerDependencies?: Record<string, string>;
  }
  const readManifest = (dir: string): Manifest => JSON.parse(readFileSync(path.join(ROOT, dir, 'package.json'), 'utf8')) as Manifest;

  /** The folders of every workspace package `@twt/admin` needs, directly or through another. */
  function neededFolders(): string[] {
    const folderOf = new Map(
      readdirSync(path.join(ROOT, 'packages'))
        .map((name) => `packages/${name}`)
        .filter((dir) => existsSync(path.join(ROOT, dir, 'package.json')))
        .map((dir) => [readManifest(dir).name, dir] as const),
    );
    const needed = new Set<string>();
    const visit = (dir: string): void => {
      const { dependencies, devDependencies, peerDependencies } = readManifest(dir);
      for (const [name, version] of Object.entries({ ...dependencies, ...devDependencies, ...peerDependencies })) {
        if (!version.startsWith('workspace:')) continue;
        const folder = folderOf.get(name);
        if (folder === undefined) throw new Error(`${name} is not in packages/`);
        if (needed.has(folder)) continue;
        needed.add(folder);
        visit(folder);
      }
    };
    visit('apps/admin');
    return [...needed].sort();
  }

  /** What stands in the image when `pnpm install` runs: `COPY` lines before it, as `source → folder`. */
  const install = dockerfile.search(/^RUN pnpm install --frozen-lockfile$/m);
  const copied = new Map(
    [...dockerfile.slice(0, install).matchAll(/^COPY (.+) (\S+)$/gm)].flatMap((line) =>
      line[1]!.split(' ').map((source) => [source, line[2]!] as const),
    ),
  );

  it('.npmrc is there before the install: without it `zod` is not found (F5 b)', () => {
    expect(install).toBeGreaterThan(0);
    expect(copied.get('.npmrc')).toBe('./');
  });

  it('so is the package.json of every workspace package the site needs (F5 a)', () => {
    const needed = neededFolders();
    expect(needed).toContain('packages/logger'); // reached only through another package
    expect(needed.filter((dir) => copied.get(`${dir}/package.json`) !== `./${dir}/`)).toEqual([]);
  });

  /** The body of one `location … { … }` block (ours hold no nested block). */
  function location(address: string): string {
    const body = new RegExp(`location ${address} \\{([^{}]*)\\}`).exec(nginx)?.[1];
    if (body === undefined) throw new Error(`nginx.conf has no location ${address}`);
    return body;
  }

  it('the page itself is asked for again each time (F8)', () => {
    expect(location('/')).toMatch(/^\s*add_header Cache-Control "no-cache";$/m);
    expect(location('/')).toMatch(/try_files \$uri \$uri\/ \/index\.html;/);
  });

  it('⛔ an api address is never answered with the page (the api is down: its route is gone)', () => {
    expect(location('/api/')).toMatch(/^\s*return 503;$/m);
  });

  it('⛔ nor an upload, nor a path nginx would read as another: answered before the location and its size limit', () => {
    expect(nginx).toMatch(/^ {2}if \(\$request_uri ~ \^\/\+api\/\) \{\n {4}return 503;\n {2}\}$/m);
  });

  it('⛔ a missing script is never answered with the page', () => {
    expect(location('/assets/')).not.toMatch(/index\.html|try_files|error_page/);
    expect(location('/assets/')).toMatch(/expires 1y;/);
    expect(nginx).not.toMatch(/error_page/);
  });
});
