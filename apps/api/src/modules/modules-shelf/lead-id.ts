// The server-derived lead id — Story 12.3 (Task 5; Decision `2026-12-01-538` QE5; G8b, TR30, TR33).
//
// `0193_marketplace-modules.sql` (`module_lead_id_uq`, a GLOBAL unique index): *"RE-EXAMINE if Story 12.3 lets a CLIENT choose the
// lead_id: a reused id would then be a cross-tenant collision oracle — derive it server-side"*. So the app never sends or receives a
// lead id. It is a UUIDv5 of `<pariwarId>:<memberId>:<moduleId>:<Idempotency-Key>`: a retry with the SAME key on the SAME offer
// re-derives the SAME id (the domain's replay then answers it, even when the first attempt committed but its result was not recorded);
// another member, Pariwar or OFFER never reaches the same id. Without the module, a key reused on a second offer would be a real
// `duplicate_lead` on the global index. The house hand-written UUIDv5 (`data-protection/handlers.ts`) — ⛔ a new dependency.

import { createHash } from 'node:crypto';

/** The fixed namespace of member lead ids. ⛔ Ever change it: every key already used would derive a different id. */
const LEAD_ID_NAMESPACE = Buffer.from('6c2f0a8e5b3d4c1e9f7a2b6d8e0c4a12', 'hex');

/** A UUIDv5 of `name` under {@link LEAD_ID_NAMESPACE} (lower-case, RFC 4122 version and variant bits). */
function uuidV5(name: string): string {
  const hash = createHash('sha1').update(LEAD_ID_NAMESPACE).update(name, 'utf8').digest();
  hash[6] = (hash[6]! & 0x0f) | 0x50;
  hash[8] = (hash[8]! & 0x3f) | 0x80;
  const h = hash.subarray(0, 16).toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

/** QE5 — the lead id for this member's interest in this offer under this Idempotency-Key. Pariwar and member from the SESSION. */
export function deriveLeadId(pariwarId: string, memberId: string, moduleId: string, idempotencyKey: string): string {
  return uuidV5(`${pariwarId.toLowerCase()}:${memberId.toLowerCase()}:${moduleId.toLowerCase()}:${idempotencyKey}`);
}
