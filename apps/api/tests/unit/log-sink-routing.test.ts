// Story 14.7a (code review CR1-P38 / P31, Decision `-611`) — the log sink's ROUTING, pinned against `infra/gcp/logging.tf` (read as
// text; Terraform is not run here). A log line must land in exactly one bucket or — only when it has NO `logClass` — nowhere:
//   · a line under `api` | `jobs` | `public` → that class's bucket;
//   · a line the logger wrote under ANY OTHER class (`unbound`, a future service) → the catch-all (the review found it stored nowhere);
//   · a line with NO `logClass` (Traefik, Dokploy, syslog, raw stderr) → no sink (`-611`: not stored in Cloud Logging).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const tf = readFileSync(path.join(repoRoot, 'infra/gcp/logging.tf'), 'utf8');

const classes = (/app_log_classes\s*=\s*toset\(\[([^\]]*)\]\)/.exec(tf)?.[1] ?? '').match(/"([^"]+)"/g)?.map((s) => s.slice(1, -1)) ?? [];

/** The sink filter expression of one `google_logging_project_sink` resource, as written in the file. */
function sinkFilter(resource: string): string {
  const block = new RegExp(`resource "google_logging_project_sink" "${resource}" \\{[\\s\\S]*?\\n\\}`).exec(tf)?.[0] ?? '';
  return /filter\s*=\s*"((?:[^"\\]|\\.)*)"/.exec(block)?.[1] ?? '';
}

/** Which sinks match a line carrying `logClass` (`undefined` ⇒ no `logClass` at all) — evaluated from the filter TEXT. */
function matchingSinks(logClass: string | undefined): string[] {
  const out: string[] = [];
  for (const c of classes) if (logClass === c && sinkFilter('app_log_class').includes('jsonPayload.logClass=\\"${each.key}\\"')) out.push(`class:${c}`);
  const other = sinkFilter('host_other');
  const requiresClass = other.includes('jsonPayload.logClass:*');
  const excludesThree = other.includes('NOT jsonPayload.logClass=(${local.app_log_class_match})');
  if (logClass !== undefined && requiresClass && (!excludesThree || !classes.includes(logClass))) out.push('other');
  if (logClass === undefined && !requiresClass) out.push('other'); // the pre-`-611` filter: NOT logClass:*
  return out;
}

function sources(dir: string): string[] {
  const out: string[] = [];
  const walk = (d: string): void => {
    for (const name of readdirSync(d)) {
      if (name === 'node_modules') continue;
      const full = path.join(d, name);
      let isDir: boolean;
      try {
        isDir = statSync(full).isDirectory();
      } catch {
        continue; // a dangling symlink must not fail the suite (CR2-P46)
      }
      if (isDir) walk(full);
      else if (/\.(ts|tsx|mts)$/.test(name) && !/\.(test|spec)\./.test(name)) out.push(full);
    }
  };
  walk(dir);
  return out;
}

describe('infra/gcp/logging.tf — the log sink routes every logger line (Decision -611)', () => {
  it('the control: the class list and the three sinks were found', () => {
    expect([...classes].sort()).toEqual(['api', 'jobs', 'public']);
    expect(sinkFilter('app_log_class')).toContain('jsonPayload.logClass=');
    expect(sinkFilter('host_other')).toContain('logClass');
  });

  it.each(['api', 'jobs', 'public'])('a line under %s lands in exactly its own class bucket', (c) => {
    expect(matchingSinks(c)).toEqual([`class:${c}`]);
  });

  it.each(['unbound', 'admin', 'test'])('a line the logger wrote under %s (not a class) lands in the catch-all — ⛔ nowhere', (c) => {
    expect(matchingSinks(c)).toEqual(['other']);
  });

  it('a line with NO logClass (Traefik, Dokploy, syslog, raw stderr) matches NO sink — it is not stored (-611)', () => {
    expect(matchingSinks(undefined)).toEqual([]);
  });

  it('the catch-all excludes the SAME list the class sinks iterate, built once', () => {
    expect(tf).toMatch(/app_log_class_match\s*=\s*join\(" OR ", \[for c in sort\(tolist\(local\.app_log_classes\)\) :/);
    expect(tf).toMatch(/for_each\s*=\s*local\.app_log_classes/);
  });

  it('every service name a createLogger call can carry is a class, or the `unbound` fallback — a fourth process fails here', () => {
    const services = new Set<string>();
    for (const top of ['apps', 'packages']) {
      for (const pkg of readdirSync(path.join(repoRoot, top))) {
        const src = path.join(repoRoot, top, pkg, 'src');
        try {
          if (!statSync(src).isDirectory()) continue;
        } catch {
          continue;
        }
        for (const f of sources(src)) {
          for (const m of readFileSync(f, 'utf8').matchAll(/createLogger\(\s*\{[^}]*?service:\s*'([^']+)'/g)) services.add(m[1]!);
        }
      }
    }
    // The three processes + the `unbound` fallback (packages/logger/src/process-logger.ts). Each is routed by the tests above.
    expect([...services].sort()).toEqual(['api', 'jobs', 'public', 'unbound']);
    for (const s of services) expect(matchingSinks(s).length, `service ${s} must land in a bucket`).toBe(1);
  });

  it('the exclusion is created AFTER the sinks and buckets (CR1-P31): depends_on names all four resource groups', () => {
    const block = /resource "google_logging_project_exclusion" "host_out_of_default" \{[\s\S]*?\n\}/.exec(tf)?.[0] ?? '';
    for (const r of [
      'google_logging_project_bucket_config.app_log_class',
      'google_logging_project_bucket_config.host_other',
      'google_logging_project_sink.app_log_class',
      'google_logging_project_sink.host_other',
    ]) {
      expect(block, r).toContain(r);
    }
  });

  it('the buckets are pinned to asia-south1 by a precondition (CR1-P35)', () => {
    // One precondition per bucket RESOURCE block (a third bucket without one fails — CR2-P46), ⛔ a hard-coded 2.
    const buckets = tf.match(/resource "google_logging_project_bucket_config" "[^"]+" \{[\s\S]*?\n\}/g) ?? [];
    expect(buckets.length).toBeGreaterThanOrEqual(2);
    for (const b of buckets) expect(b).toMatch(/condition\s*=\s*var\.region == "asia-south1"/);
  });
});
