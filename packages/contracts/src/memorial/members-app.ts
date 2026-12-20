// packages/contracts/src/memorial/members-app.ts
//
// Story 11b.5c (MC1, `2026-12-19-617`; `2026-10-31-432` R1 A) — the family memorial on the MEMBERS' APP drive screen, beside the
// dead member's name: `GET /api/v1/member/drive-detail/:driveToken/memorial` (member bearer session).
//
// ⭐ A NEW route + a NEW contract, ⛔ never a field on `MemberDriveDetailResponse`: that response is `.strict()` and api-client's
// `call` parses with a throwing `schema.parse` ⇒ one added field puts the whole drive screen (with the nominee's bank details)
// into its error state on an installed build older than the API. A new route is invisible to an older build, and a memorial
// fault costs the memorial section only.
//
// ⭐ KEPT IN STEP BY CONSTRUCTION: `familyMemorial` IS the public page's `PublicSahyogVivranFamilyMemorial` schema object (the same
// version, the same omissions, the same helpline removals — `-432` R1 A's cost line, *"kept in step with the public page"*).
// ⚠ The coupling cuts both ways: that schema is `.strict()`, so a field LATER added to it makes an installed older app fail this
// parse — the memorial then silently disappears from the drive screen (the app renders nothing on an error, MC7). A change to
// it therefore ships the app FIRST and the API second (Story 8-17 AC8's order).
//
// `null` (and `photoVersion: null`) — byte-identical — for every case a member must ⛔ not tell apart: the memorial switch off, ⛔ no shown version, a version
// shown under a permission that does ⛔ not name the members' app (v1–v3, `-432` R1 A), the Pariwar's publication switch off
// (MC5), a take-down, an erased member, a bad stored list, nothing left to show. A drive ⛔ not visible to this member is the
// route's ONE 404 (`memorial.not_found`), the drive detail's own 404 set.

import { z } from 'zod';

import { PublicSahyogVivranFamilyMemorial } from '../public-pages/sahyog-vivran.js';

/** The drive-detail param shape. ⛔ No NUL regex — the handler guards it (a tighter regex answers 400 and becomes an oracle). */
export const MemberDriveMemorialParams = z
  .object({
    driveToken: z.string().min(1).max(200),
  })
  .strict();
export type MemberDriveMemorialParams = z.output<typeof MemberDriveMemorialParams>;

/**
 * The photo's version marker (`2026-12-19-617` dated note 11): 16 lowercase hex characters, opaque. The app adds it to the photo
 * address (`?v=`) because Android's image pipeline caches by ADDRESS whatever `Cache-Control` says — without it, a phone that drew
 * an earlier version's photo could keep drawing it after a newer version, or a Trust withdraw-approval, changed the photo shown.
 */
export const MEMBER_DRIVE_MEMORIAL_PHOTO_VERSION_PATTERN = /^[0-9a-f]{16}$/;

export const MemberDriveMemorialResponse = z
  .object({
    familyMemorial: PublicSahyogVivranFamilyMemorial.nullable(),
    /**
     * Opaque; `null` exactly when ⛔ no photo is shown (`familyMemorial` null, or its `photo` null). A TOP-LEVEL field so that
     * `familyMemorial` stays the public page's own schema object.
     */
    photoVersion: z.string().regex(MEMBER_DRIVE_MEMORIAL_PHOTO_VERSION_PATTERN).nullable(),
  })
  .strict();
export type MemberDriveMemorialResponse = z.output<typeof MemberDriveMemorialResponse>;

/**
 * The photo route's query: `v` (the marker above). Declared optional so that its ABSENCE is the route's own empty 404 — like a
 * STALE marker (`2026-12-19-617` dated note 15: the route recomputes the marker and refuses any other). `.strict()` — a malformed
 * `v` or any other query parameter is a 400 (a shape rejection that tells nothing about any drive; Fastify validates it BEFORE the
 * session guard, so a bearer-less malformed request is 400, ⛔ not 401).
 */
export const MemberDriveMemorialPhotoQuery = z
  .object({
    v: z.string().regex(MEMBER_DRIVE_MEMORIAL_PHOTO_VERSION_PATTERN).optional(),
  })
  .strict();
export type MemberDriveMemorialPhotoQuery = z.output<typeof MemberDriveMemorialPhotoQuery>;
