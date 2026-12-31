// Story 14.8 (AC4), 14.9 (AC6) — reads the routing labels of `infra/dokploy/compose.yaml` the way Traefik's Docker provider does, and says
// which service answers an address.
//
// ⛔ It knows ONLY what our file uses: `Host`, `Path`, `PathPrefix`, `&&`, `||`, entry points, priorities, one service port and
// `traefik.enable`. Anything else THROWS: a label that is skipped would let the test pass on rules it did not read.
//
// Traefik's own behaviour, as read and tried in the story (F2, F4, F11):
//   · a container without `traefik.enable=true` is ignored (Dokploy sets `exposedByDefault: false`);
//   · a router that names no entry point answers on ALL of them: `web` (port 80) and `websecure` (port 443);
//   · a router without a priority gets the LENGTH of its rule as its priority; the highest priority wins;
//   · `Host` ignores upper and lower case; `Path` and `PathPrefix` do not, and compare plain text.

import { parse } from 'yaml';

export type EntryPoint = 'web' | 'websecure';

export interface Request {
  entryPoint: EntryPoint;
  host: string;
  path: string;
}

export interface Router {
  name: string;
  /** The compose service whose labels define the router. */
  service: string;
  rule: string;
  priority: number;
  entryPoints: readonly EntryPoint[];
  matches: (host: string, path: string) => boolean;
}

export interface ComposeService {
  labels: ReadonlyMap<string, string>;
  /** `traefik.enable=true` — without it nothing below is routed. */
  enabled: boolean;
  port: string | undefined;
  networks: readonly string[];
  environment: Readonly<Record<string, string>>;
}

export interface Deployment {
  services: ReadonlyMap<string, ComposeService>;
  routers: readonly Router[];
  networks: Readonly<Record<string, unknown>>;
}

const DEFAULT_ENTRY_POINTS: readonly EntryPoint[] = ['web', 'websecure'];

/** The two settings a label may name. */
export type HostSetting = 'ADMIN_HOST' | 'PUBLIC_HOST';
export type Hosts = Readonly<Record<HostSetting, string>>;
const HOST_SETTINGS: readonly HostSetting[] = ['ADMIN_HOST', 'PUBLIC_HOST'];
const required = (name: HostSetting): RegExp => new RegExp(`\\$\\{${name}:\\?[^$\{}]+\\}`, 'g');

/** Fills `${ADMIN_HOST:?…}` and `${PUBLIC_HOST:?…}` as Compose does. Any other `$` in a label is something this reader does not know. */
export function fillHosts(value: string, hosts: Hosts): string {
  const filled = HOST_SETTINGS.reduce((text, name) => text.replace(required(name), hosts[name]), value);
  if (filled.includes('$')) throw new Error(`unknown "$" in ${JSON.stringify(value)}`);
  return filled;
}

/** Every VALUE of the parsed file that holds the name, wherever it stands (comments are gone after parsing). */
export function valuesNaming(composeText: string, name: string): string[] {
  const found: string[] = [];
  const walk = (node: unknown): void => {
    if (typeof node === 'string') {
      if (node.includes(name)) found.push(node);
    } else if (Array.isArray(node)) {
      node.forEach(walk);
    } else if (node !== null && typeof node === 'object') {
      Object.values(node).forEach(walk);
    }
  };
  walk(parse(composeText));
  return found;
}

/** True when the value names the setting only as `${NAME:?<a message>}`, the form that stops the deployment when it is unset. */
export function isRequiredIn(value: string, name: HostSetting): boolean {
  const without = value.replace(required(name), '');
  return without !== value && !without.includes(name);
}

type Token = { kind: 'and' | 'or' } | { kind: 'matcher'; name: string; value: string };

function tokenize(rule: string): Token[] {
  const tokens: Token[] = [];
  let rest = rule.trim();
  while (rest !== '') {
    const matcher = /^([A-Za-z]+)\(`([^`]+)`\)/.exec(rest);
    if (matcher) {
      tokens.push({ kind: 'matcher', name: matcher[1]!, value: matcher[2]! });
      rest = rest.slice(matcher[0].length).trimStart();
    } else if (rest.startsWith('&&') || rest.startsWith('||')) {
      tokens.push({ kind: rest.startsWith('&&') ? 'and' : 'or' });
      rest = rest.slice(2).trimStart();
    } else {
      throw new Error(`cannot read the rule ${JSON.stringify(rule)} from ${JSON.stringify(rest)}`);
    }
  }
  return tokens;
}

function matcherFor(name: string, value: string): Router['matches'] {
  switch (name) {
    case 'Host':
      // ⛔ `https://…`, a port or a slash: Traefik refuses the rule, and the site does not open (F12).
      if (!/^[A-Za-z0-9.-]+$/.test(value)) throw new Error(`Host(\`${value}\`) is not a bare host name`);
      return (host) => host.toLowerCase() === value.toLowerCase();
    case 'Path':
      return (_host, path) => path === value;
    case 'PathPrefix':
      return (_host, path) => path.startsWith(value);
    default:
      throw new Error(`unknown matcher ${name}(…)`);
  }
}

/** `&&` binds tighter than `||`, as in Traefik. */
export function parseRule(rule: string): Router['matches'] {
  const alternatives: Router['matches'][][] = [[]];
  let expectMatcher = true;
  for (const token of tokenize(rule)) {
    if ((token.kind === 'matcher') !== expectMatcher) throw new Error(`cannot read the rule ${JSON.stringify(rule)}`);
    if (token.kind === 'matcher') alternatives[alternatives.length - 1]!.push(matcherFor(token.name, token.value));
    else if (token.kind === 'or') alternatives.push([]);
    expectMatcher = !expectMatcher;
  }
  if (expectMatcher) throw new Error(`cannot read the rule ${JSON.stringify(rule)}`);
  return (host, path) => alternatives.some((all) => all.every((matches) => matches(host, path)));
}

function record(value: unknown, what: string): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${what} is not a map`);
  return value as Record<string, unknown>;
}

function strings(value: unknown, what: string): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.some((v) => typeof v !== 'string')) throw new Error(`${what} is not a list of texts`);
  return value as string[];
}

function readLabels(service: string, value: unknown, hosts: Hosts): Map<string, string> {
  const labels = new Map<string, string>();
  for (const line of strings(value, `${service}.labels`)) {
    const cut = line.indexOf('=');
    if (cut < 1) throw new Error(`${service}: the label ${JSON.stringify(line)} has no value`);
    const key = line.slice(0, cut);
    if (labels.has(key)) throw new Error(`${service}: the label ${key} stands twice`);
    labels.set(key, fillHosts(line.slice(cut + 1), hosts));
  }
  return labels;
}

function readEntryPoints(value: string): EntryPoint[] {
  return value.split(',').map((name) => {
    if (name !== 'web' && name !== 'websecure') throw new Error(`unknown entry point ${JSON.stringify(name)}`);
    return name;
  });
}

function readPriority(value: string): number {
  if (!/^[1-9]\d*$/.test(value)) throw new Error(`unknown priority ${JSON.stringify(value)}`);
  return Number(value);
}

export function readDeployment(composeText: string, hosts: Hosts): Deployment {
  const file = record(parse(composeText), 'compose.yaml');
  const services = new Map<string, ComposeService>();
  const routers: Router[] = [];

  for (const [service, raw] of Object.entries(record(file['services'], 'services'))) {
    const definition = record(raw, service);
    const labels = readLabels(service, definition['labels'], hosts);
    const ports: string[] = [];
    const parts = new Map<string, { rule?: string; priority?: number; entryPoints?: EntryPoint[] }>();

    for (const [key, value] of labels) {
      const router = /^traefik\.http\.routers\.([A-Za-z0-9-]+)\.(rule|priority|entrypoints)$/.exec(key);
      if (router) {
        const part = parts.get(router[1]!) ?? {};
        if (router[2] === 'rule') part.rule = value;
        else if (router[2] === 'priority') part.priority = readPriority(value);
        else part.entryPoints = readEntryPoints(value);
        parts.set(router[1]!, part);
      } else if (/^traefik\.http\.services\.[A-Za-z0-9-]+\.loadbalancer\.server\.port$/.test(key)) {
        ports.push(value);
      } else if (key === 'traefik.enable') {
        if (value !== 'true' && value !== 'false') throw new Error(`unknown ${key}=${value}`);
      } else if (key !== 'traefik.docker.network') {
        throw new Error(`${service}: unknown label ${key}`);
      }
    }
    // Two services on one container: Traefik cannot tell which one a router means.
    if (ports.length > 1) throw new Error(`${service}: more than one service port`);

    const enabled = labels.get('traefik.enable') === 'true';
    for (const [name, part] of parts) {
      if (part.rule === undefined) throw new Error(`${name} has no rule`);
      if (routers.some((r) => r.name === name)) throw new Error(`the router ${name} stands twice`);
      const matches = parseRule(part.rule); // read (and refused) even when the service is off
      if (!enabled) continue;
      routers.push({
        name,
        service,
        rule: part.rule,
        priority: part.priority ?? part.rule.length,
        entryPoints: part.entryPoints ?? DEFAULT_ENTRY_POINTS,
        matches,
      });
    }

    const environment = definition['environment'] === undefined ? {} : record(definition['environment'], `${service}.environment`);
    services.set(service, {
      labels,
      enabled,
      port: ports[0],
      networks: strings(definition['networks'], `${service}.networks`),
      environment: Object.fromEntries(Object.entries(environment).map(([k, v]) => [k, String(v)])),
    });
  }

  return {
    services,
    routers,
    networks: file['networks'] === undefined ? {} : record(file['networks'], 'networks'),
  };
}

/** The compose service that answers, or `null` (Traefik's own 404). */
export function answeredBy(routers: readonly Router[], request: Request): string | null {
  const matching = routers
    .filter((r) => r.entryPoints.includes(request.entryPoint) && r.matches(request.host, request.path))
    .sort((a, b) => b.priority - a.priority);
  const [first, second] = matching;
  if (first && second && first.priority === second.priority && first.service !== second.service) {
    throw new Error(`${first.name} and ${second.name} both answer ${request.path} with priority ${String(first.priority)}`);
  }
  return first?.service ?? null;
}
