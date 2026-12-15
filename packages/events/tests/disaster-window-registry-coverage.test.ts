// Registry coverage for the disaster-window vocabulary — Story 14.1 (AC3). DB-free. Cloned from
// `field-worker-registry-coverage.test.ts`. SET EQUALITY IN BOTH DIRECTIONS (⛔ a count): a `disaster.*` event the domain
// mints with no registry entry, or a registry row for an event the domain no longer mints, both fail.

import { disasterWindow } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { EVENT_TYPE_REGISTRY } from '../src/registry';

const registryDisasterTypes = Object.keys(EVENT_TYPE_REGISTRY)
  .filter((k) => k.startsWith('disaster.'))
  .sort();

describe('EVENT_TYPE_REGISTRY — disaster.* coverage', () => {
  it('registers EVERY DISASTER_WINDOW_EVENT_TYPES member and carries no orphan disaster.* entry', () => {
    expect(registryDisasterTypes).toEqual([...disasterWindow.DISASTER_WINDOW_EVENT_TYPES].sort());
  });

  it('binds each entry to the domain payload schema (the same object), with key === type and the stream template', () => {
    const rows = EVENT_TYPE_REGISTRY as Record<string, { type: string; schema?: unknown; description: string } | undefined>;
    const schemas: Record<string, unknown> = {
      'disaster.declared': disasterWindow.DisasterDeclaredPayloadSchema,
      'disaster.ended': disasterWindow.DisasterEndedPayloadSchema,
    };
    for (const type of disasterWindow.DISASTER_WINDOW_EVENT_TYPES) {
      const entry = rows[type];
      if (!entry) throw new Error(`no registry entry for ${type}`);
      expect(entry.type).toBe(type);
      expect(entry.schema).toBe(schemas[type]);
      expect(entry.description).toContain('on the DISASTER WINDOW stream (stream_id = window_id) (Story 14.1)');
      expect(entry.description).toContain('Emitted by the Story 14.1');
    }
  });

  it('disaster.ended carries all three end reasons and a nullable ended_by', () => {
    const ok = (end_reason: string, ended_by: string | null) =>
      disasterWindow.DisasterEndedPayloadSchema.safeParse({
        window_id: '0a000000-0000-4000-8000-00000000000a',
        pariwar_id: '11111111-1111-1111-1111-111111111111',
        end_reason,
        ended_at: '2026-12-15T10:00:00.000Z',
        ended_by,
        superseded_by_window_id: null,
      }).success;
    expect(ok('ended_early', 'actor')).toBe(true);
    expect(ok('superseded', null)).toBe(true);
    expect(ok('expired', null)).toBe(true);
    expect(ok('paused', null)).toBe(false);
  });
});
