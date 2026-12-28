// packages/contracts/src/drive-target/drive-target.ts
//
// Per-Pariwar DRIVE TARGET transport DTOs: who may SEE the target (Story 11b.13; the setting half removed by Story 11b.18).
//
// TWO endpoints, both `pariwar.manage_drive_target_visibility` (⛔ `super_admin` ONLY):
//   · GET  /api/v1/p/{pariwarId}/admin/drive-target/visibility
//   · PUT  /api/v1/p/{pariwarId}/admin/drive-target/visibility
//
// ⛔ There is no shape for SETTING a target: it is calculated, per drive (`2026-09-07-204` cl.2). ⛔ Do not add one.
//
// Governance of record: `2026-09-07-204` **cl.2, 3, 10** and `2026-09-04-190` **cl.7(b)/(c)** (Trustee-ratified) · `-189` **cl.3**
// (*member ≥ public*) · `2026-09-06-203` cl.5 (no version check on the reveal) · `2026-12-28-702`.
//
// ⚠ THE MECHANISM IS NOT DEFINED HERE. `packages/domain/src/pool/drive-target-policy.ts` owns every
// rule (rationale, audit anchor, actor/display consistency, the grant check). These shapes
// are the WIRE ONLY. ⛔ Do not re-implement a domain rule in a `.refine()`.
//
// ── Contracts discipline ──────────────────────────────────────────────────────────────────────────
// A contracts SOURCE file MUST NOT import `@twt/domain` (the browser-bundle rule). Plain `z` only. ALL objects `.strict()`.
// Timestamps are Iso8601 strings.
//
// ⛔ ADMIN ONLY: ⛔ do not re-export these from a public or member contract barrel. The calculated target reaches the public list and
// the app through THEIR OWN shapes (`driveTargetInr`), and only while a switch here is on.

import { z } from 'zod';

import { Iso8601Datetime } from '../_common/primitives.js';

/**
 * The REQUIRED "why" on a change of the reveal switches.
 *
 * ⚠⛔ **`.trim()` RUNS BEFORE BOTH LENGTH CHECKS, AND THAT WAS INVISIBLE TO GENERATED CLIENTS**
 * (code review Pass 2 / G2). The emitted schema carried a bare `minLength: 1` / `maxLength: 2000`,
 * so a client validating against the published spec ⛔ accepted `"   "` (length 3 ≥ 1) and was then
 * refused with a **400 the spec said could not happen** — and a 2000-character rationale with
 * surrounding whitespace was documented-invalid but server-valid.
 *
 * ⭐ `.regex(/\S/)` is the fix that TRAVELS: it emits as an OpenAPI `pattern`, so the published
 * contract now actually refuses a whitespace-only rationale instead of merely describing that it
 * would. ⛔ It does not make the two `maxLength` readings agree — OpenAPI has no notion of a
 * pre-check transform — which is why the emitted descriptions say so in words.
 */
const GovernanceRationale = z
  .string()
  .trim()
  .min(1)
  .max(2000)
  .regex(/\S/, 'rationale must contain at least one non-whitespace character');

/**
 * ⭐⭐ THE TWO REVEAL SWITCHES — `2026-09-04-190` cl.7(c).
 *
 * ⛔⛔ **NEVER A SINGLE TRI-STATE, AND NEVER ORDERED LEVELS.** They are INDEPENDENT: a Pariwar may
 * reveal to members without revealing publicly, and that is the ordinary case. Any of the four
 * combinations is expressible on the wire; exactly ONE is refused — see below.
 *
 * ⚠ The refusal is ⛔ NOT expressed as a `.refine()` here, deliberately. `2026-09-04-189` cl.3 is a
 * DOMAIN rule with a DB CHECK behind it (`pariwar_drive_target_visibility_member_ge_public`), and
 * this file's own discipline is *"⛔ do not re-implement a domain rule in a `.refine()`"*. The
 * illegal combination reaches `DriveTargetVisibilityInvalidError`, which IS registered in the
 * error-mapping registry and surfaces as a **422** — ⛔ never an opaque 500.
 */
export const DriveTargetVisibility = z
  .object({
    revealToMembers: z.boolean(),
    revealToPublic: z.boolean(),
  })
  .strict();
export type DriveTargetVisibility = z.output<typeof DriveTargetVisibility>;

/**
 * The Pariwar's reveal posture.
 *
 * ⭐ `configured: false` means no visibility row has ever been written, which resolves **HIDDEN FROM
 * EVERYONE** (cl.7(b)) — FAIL-CLOSED. ⚠⛔ The operator is shown WHICH state they are looking at:
 * *"nobody has chosen this"* is a different fact from *"the Trust decided to hide it"*, and this
 * flag is what tells them apart. ⛔ Never signal absence only by all-null attribution fields.
 */
export const DriveTargetVisibilityResponse = z
  .object({
    visibility: DriveTargetVisibility,
    configured: z.boolean(),
    changedByDisplay: z.string().nullable(),
    rationale: z.string().nullable(),
    updatedAt: Iso8601Datetime.nullable(),
  })
  .strict();
export type DriveTargetVisibilityResponse = z.output<typeof DriveTargetVisibilityResponse>;

/**
 * PUT the Pariwar's reveal switches — the `super_admin`-only disclosure act.
 *
 * ⛔ No `changedByDisplay`: it is resolved SERVER-SIDE from `users.display_name` (fail-closed), because a browser could otherwise lie
 * about who made the change. ⚠ AND ⛔ NO `targetInr`: a reveal can ⛔ never change what is being revealed. `.strict()` makes both
 * unrepresentable on the wire rather than merely unenforced.
 */
export const SetDriveTargetVisibilityRequest = z
  .object({
    visibility: DriveTargetVisibility,
    rationale: GovernanceRationale,
  })
  .strict();
export type SetDriveTargetVisibilityRequest = z.output<typeof SetDriveTargetVisibilityRequest>;
