// Registry coverage for a field worker's OWN VISIT PLAN vocabulary — Story 13.3c (C1, AC5). DB-free. The sibling of
// `field-worker-move-request-registry-coverage.test.ts`; `field-worker-registry-coverage.test.ts`'s `field_worker.` prefix does not
// reach `field_worker_visit.` (the `.` after `worker` is literal), and that test stays UNCHANGED (AC5).
//
// SET EQUALITY IN BOTH DIRECTIONS (⛔ a count): a missing entry is a shipped event no consumer can resolve; an orphan is a registry
// row for an event the vocabulary no longer mints.

import { fieldWorker } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { EVENT_TYPE_REGISTRY } from '../src/registry';

const rows = EVENT_TYPE_REGISTRY as Record<string, { type: string; schema?: unknown; description: string } | undefined>;

describe('EVENT_TYPE_REGISTRY — field_worker_visit.* coverage (Story 13.3c)', () => {
  it('registers EVERY FIELD_WORKER_VISIT_EVENT_TYPES member (four), and carries no orphan field_worker_visit.* entry', () => {
    const registered = Object.keys(EVENT_TYPE_REGISTRY).filter((k) => k.startsWith('field_worker_visit.')).sort();
    expect(registered).toEqual([...fieldWorker.FIELD_WORKER_VISIT_EVENT_TYPES].sort());
    expect(registered).toHaveLength(4); // non-vacuity: the filter matched the whole vocabulary
  });

  it('binds each entry to the domain payload schema (the same object), with key === type, the stream template and its route', () => {
    for (const type of fieldWorker.FIELD_WORKER_VISIT_EVENT_TYPES) {
      const entry = rows[type];
      if (!entry) throw new Error(`no registry entry for ${type}`);
      expect(entry.type).toBe(type);
      expect(entry.schema).toBe(fieldWorker.FIELD_WORKER_VISIT_EVENT_PAYLOAD_SCHEMAS[type]);
      expect(entry.description).toContain('on the VISIT stream (stream_id = visit_id) (Story 13.3c)');
      expect(entry.description).toContain('NO PII (I6).');
      expect(entry.description).toContain('Read by the worker alone (I8).');
      expect(entry.description).toMatch(/Emitted by the Story 13\.3c \w+ route \(POST \/api\/v1\/field-worker\/me\/visits/);
    }
  });

  it('no visit event joins the LIFECYCLE vocabulary (C1, TR1)', () => {
    for (const type of fieldWorker.FIELD_WORKER_VISIT_EVENT_TYPES) {
      expect((fieldWorker.FIELD_WORKER_EVENT_TYPES as readonly string[]).includes(type)).toBe(false);
      expect(type.startsWith('field_worker.')).toBe(false);
    }
  });
});
