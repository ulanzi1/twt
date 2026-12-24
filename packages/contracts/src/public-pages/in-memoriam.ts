// packages/contracts/src/public-pages/in-memoriam.ts
//
// The PUBLIC In Memoriam roll transport DTO — Story 11b.6 (Task 3; AC2, AC3). Trustee-ratified `2026-12-24-625` (Q1 A
// who is listed, Q2 B the name form, Q3 what else shows) and `-626` (designation); the build is `2026-12-24-627`.
//
// The wire shape for `GET /api/v1/p/:pariwarId/public-pages/in-memoriam`: the FOURTH collection-returning public-pages
// route. `apps/public` SSR calls it server-side; ⛔ no browser calls it directly.
//
// ── ⭐ WHAT THIS SHAPE CARRIES — EXACTLY THE RULED FIELDS, ⛔ NOTHING ELSE ───────────────────────────────────────
// One entry per listed member: the name (in the Pariwar's public form) and, each ONLY when present, the district, the
// month and year of death, the school / office and the designation. An absent detail is an ABSENT KEY — ⛔ never
// `null`, ⛔ never `''`, ⛔ never a placeholder (`-627` item 13: "a detail that is absent is LEFT OUT").
// ⛔ NO member, claim or pool id, ⛔ no drive token or link (a link to the Sahyog Vivran page would publish every
// unguessable token at once — 11b.10), ⛔ no ciphertext, ⛔ no photo, words, kinship, nominee or amount (`-420` MV1,
// `-431` §4), ⛔ no count of any kind.
//
// ── ⛔ NO TOTAL — `hasMore` INSTEAD ─────────────────────────────────────────────────────────────────────────────
// "N members have died" is an engagement metric (IM4). The API also LEAVES OUT an entry whose name cannot be resolved
// (`-145` RD3 — a mononym under a Pariwar's shielded form), so a page can be short with more behind it: `hasMore` comes
// from the domain's look-ahead, ⛔ never from the page length.
//
// ── Contracts discipline ─────────────────────────────────────────────────────────────────────────────────────
// ⛔ A contracts SOURCE file must not import `@twt/domain` (the browser-bundle rule).

import { z } from 'zod';

import { PUBLIC_SURFACE_PAGE_SIZE_CAP } from '../_common/pagination.js';
import { PUBLIC_DIRECTORY_PAGE_HORIZON } from './directory.js';

/**
 * ⭐ THE DEEP-PAGINATION HORIZON — the SAME value the directory and the drive page share (⛔ a fourth constant would
 * be the drift a shared one prevents). Re-exported under this surface's name.
 */
export const PUBLIC_IN_MEMORIAM_PAGE_HORIZON = PUBLIC_DIRECTORY_PAGE_HORIZON;

/** `YYYY-MM` — a month and a year, ⛔ never a day (`-625` item 5: the DAY is ⛔ never sent). */
export const IN_MEMORIAM_MONTH_YEAR_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * One roll entry. ⛔ `.strict()` — a stray field (an id, a token, a day) fails the response, ⛔ never rides along.
 */
export const PublicInMemoriamEntry = z
  .object({
    /** The member's name in the Pariwar's public form (`-625` Q2 B — `resolvePublicMemberName`). ⛔ Never empty. */
    name: z.string().min(1),
    /** The posting district, as `/sahyog` shows it. */
    district: z.string().min(1).optional(),
    /** The month and year of death, `YYYY-MM`, from the drive claim's accepted certificate review. */
    deathMonthYear: z.string().regex(IN_MEMORIAM_MONTH_YEAR_PATTERN).optional(),
    /** The school / office on the same posting as the district. */
    workplaceName: z.string().min(1).optional(),
    /**
     * The designation (`-626` F1, asked at registration). ⚠ ⛔ No storage exists yet — row `3-20` owes the read — so
     * this key is ABSENT for every entry until then (`-626` dated line: "show when present").
     * ⭐ 2026-12-24 (dated line, Story 3.20): filled from `member_designations` by row `3-20` — the designation recorded at or
     * before the drive's close (`DECEASED_DESIGNATION`); still ABSENT when none was recorded or it was erased.
     */
    designation: z.string().min(1).optional(),
  })
  .strict();
export type PublicInMemoriamEntry = z.output<typeof PublicInMemoriamEntry>;

/**
 * The query. ⛔ `.strict()` — an unknown parameter (`?format=csv`, `?all=1`, `?name=…`) is a 400, ⛔ not an ignored
 * one: each would mint an edge-cache key, and FR-91 forbids bulk export from the public side.
 *
 * ⭐ ONE search dimension, the district (IM5) — answerable without a decrypt. ⛔ No name search: ⛔ no blind index
 * exists (`11b.6-D2`).
 * ⚠ `limit` carries `.max(PUBLIC_SURFACE_PAGE_SIZE_CAP)` so the forced-pagination guard (which walks the LIVE swagger
 * document) SEES a bound on this route.
 */
export const PublicInMemoriamQuery = z
  .object({
    page: z.coerce.number().int().positive().max(PUBLIC_IN_MEMORIAM_PAGE_HORIZON).optional(),
    limit: z.coerce.number().int().positive().max(PUBLIC_SURFACE_PAGE_SIZE_CAP).optional(),
    /** Exact district match (trimmed, case-folded server-side). ⛔ Not a prefix — a prefix is an enumeration primitive. */
    district: z.string().trim().min(1).max(120).optional(),
  })
  .strict();
export type PublicInMemoriamQuery = z.output<typeof PublicInMemoriamQuery>;

/**
 * The response. ⭐ The switch-off, env-off, inert and genuinely-empty states are ONE body, `{ items: [], hasMore: false }`
 * — ⛔ a differently-shaped empty answer would be an oracle (`2026-08-21-144` cl.5).
 */
export const PublicInMemoriamResponse = z
  .object({
    /** ⭐ NAMED `items` — the forced-pagination guard recognises a collection GET by this key. ⛔ Do not rename. */
    items: z.array(PublicInMemoriamEntry),
    hasMore: z.boolean(),
  })
  .strict();
export type PublicInMemoriamResponse = z.output<typeof PublicInMemoriamResponse>;
