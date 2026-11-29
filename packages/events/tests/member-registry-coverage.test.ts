// Registry coverage for the `member.*` vocabulary — Story 3.17 (R22). DB-free.
//
// The `module-registry-coverage.test.ts` shape, for the same reason: the compile-time `satisfies` on the domain's
// `MEMBER_EVENT_PAYLOAD_SCHEMAS` binds the domain's OWN map and says nothing about this package, so a `member.*` event could
// ship with no registry entry and every check would pass (Story 3.17's `member.joining_submitted` was the case in point:
// nothing pinned that this package carries it). SET EQUALITY IN BOTH DIRECTIONS:
//   · missing entry  ⇒ a shipped event no consumer can resolve;
//   · orphan entry   ⇒ a `member.*` registry row for an event the vocabulary no longer mints.
//
// ⚠ It asserts SET EQUALITY, ⛔ not a count. A count assertion passes when one event is added and another deleted in the
// same change — the precise case a coverage test exists to catch. (The domain's own 26-count pins stay where they are.)

import { member } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { EVENT_TYPE_REGISTRY } from '../src/registry';

/** The `member.*` keys the registry actually carries (the moderation and restoration-discipline families included — they ARE `member.*`). */
const registryMemberTypes = Object.keys(EVENT_TYPE_REGISTRY)
  .filter((k) => k.startsWith('member.'))
  .sort();

describe('EVENT_TYPE_REGISTRY — member.* coverage', () => {
  it('registers EVERY MEMBER_EVENT_TYPES member, and carries no orphan member.* entry', () => {
    expect(registryMemberTypes).toEqual([...member.MEMBER_EVENT_TYPES].sort());
  });

  it('carries member.joining_submitted (Story 3.17, DL2) bound to the domain payload schema', () => {
    const rows = EVENT_TYPE_REGISTRY as Record<string, { type: string; schema?: unknown } | undefined>;
    const entry = rows['member.joining_submitted'];
    if (!entry) throw new Error('no registry entry for member.joining_submitted');
    expect(entry.type).toBe('member.joining_submitted');
    expect(entry.schema).toBe(member.JoiningSubmittedPayloadSchema);
  });

  it('binds every member.* entry to its payload schema, with key === type', () => {
    const rows = EVENT_TYPE_REGISTRY as Record<string, { type: string; schema?: unknown; description: string } | undefined>;
    for (const type of member.MEMBER_EVENT_TYPES) {
      const entry = rows[type];
      if (!entry) throw new Error(`no registry entry for ${type}`);
      expect(entry.type).toBe(type);
      expect(entry.schema, `no payload schema bound for ${type}`).toBeDefined();
      expect(entry.schema, `registry schema for ${type} is not the domain's`).toBe(member.MEMBER_EVENT_PAYLOAD_SCHEMAS[type]);
    }
  });
});
