// Story 12.4 — is there an offers section on the member's home right now? (Task 2; Decision `2026-12-02-542` QE1 B, QE10).
//
//   · GET /api/v1/member/home-sections — member session (bearer JWT); the member is the SESSION's, ⛔ a parameter.
//
// `offers` is `true` only when the member's offers section would show something; it is `false` for a member with nothing to show AND
// for a member the Trust shows no offers to (frozen, death-reported, …) — the same byte-identical answer (QE1 B: uniform withholding,
// ⛔ a standing-shaped signal). The phone mounts the offers section, and asks the offer routes anything at all, only on a fresh `true`.
// ⛔ module data, ⛔ an id, ⛔ a reason — ONE boolean (I8). Every object `.strict()` (the members/ discipline).
//
// ⚠ THE KEY SET IS FROZEN: a new home section is a NEW endpoint, NEVER a new key on this one. The phone parses with this `.strict()`
// schema, so a key added later makes every installed app's parse THROW → the gate's "no answer" → the offers section hidden for good on
// old installs (the same warning `identity-check-notice.ts` carries).
// ⛔ OpenAPI entry (`-509` — the member-home precedent; `openapi/v1.yaml` stays as it is).

import { z } from 'zod';

export const MemberHomeSectionsResponse = z.object({ offers: z.boolean() }).strict();
export type MemberHomeSectionsResponse = z.output<typeof MemberHomeSectionsResponse>;
