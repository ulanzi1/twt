// Story 11b.8 (Task 3.2 / 3.4; AC2; DL3) — the CASES of the `a11y-axe` job: every rendered public route × every state its
// render branches produce. `axe.pw.ts` scans each scan case at BOTH viewports and (where the page reads it) in both locales.
//
// ⭐ THE ROUTE LIST IS DERIVED, ⛔ never hand-typed as the bound: `matrixRoutes()` reads
//   `packages/contracts/public-pages/public-vs-private-matrix.yaml` through `parsePublicVsPrivateMatrix` (⛔ not
//   `matrix.server.ts`, whose Vite `?raw` import does not load under Playwright) and keeps `renders === true`.
//   `coverageErrors()` FAILS the run when a rendered matrix route has no case, or a case names a route the matrix does not
//   render — a new public page cannot ship un-scanned, and a declared-but-unbuilt route (`renders: false`) demands nothing.
//   A `cache_policy: redirect` route is owed a REDIRECT case (`/` → 302, ⛔ no scan: following it would scan `/niyamavali`
//   twice under two keys); every other rendered route is owed at least one SCAN case.
// ⭐ STATES ARE ENUMERATED FROM EACH PAGE'S RENDER BRANCHES (`{… && (` blocks, ternaries, `Astro.response.status` sets),
//   re-traced at the tip in `src/pages/*.astro` and their `src/lib/*` render modules — ⛔ never from a generic list. Each
//   scan case's `reached` asserts the page is IN the state it names, through markup that already ships (the HTTP status,
//   state heading ids, `data-field`, structural selectors) BEFORE axe runs. ⛔ NO `data-testid` and ⛔ no per-row / per-state
//   attribute is added to `apps/public/src` for this (DL3; `-219` item 4(c)).
// ⭐ States deliberately NOT scanned are listed by NAME (`STATUS_ONLY_CASES` — asserted, ⛔ not scanned — and
//   `UNSCANNED_STATES`), so an omission is a recorded decision, ⛔ a silent gap.
// ⛔ Synthetic data only (AC12) — every name below is made up.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { expect, type Page } from '@playwright/test';
// ⚠ The `public-pages` entry, ⛔ the package root — see `stub-api.ts` (a JSON import under the root breaks Playwright's loader).
import {
  parsePublicVsPrivateMatrix,
  type PublicDirectoryEntry,
  type PublicInMemoriamEntry,
  type PublicSahyogDriveEntry,
  type PublicSahyogVivranContributor,
  type PublicSahyogVivranEntry,
} from '@twt/contracts/src/public-pages/index.ts';

import { pickPolicy } from '../../src/lib/privacy-render.js';
import type { ListState, StubEndpoint, StubState, VivranFixture } from './stub-api.js';

const here = dirname(fileURLToPath(import.meta.url));
export const MATRIX_PATH = join(here, '..', '..', '..', '..', 'packages', 'contracts', 'public-pages', 'public-vs-private-matrix.yaml');

// ─────────────────────────────────────────────────────────────────────────────
// The matrix — the route list's ONLY source
// ─────────────────────────────────────────────────────────────────────────────

export interface MatrixRoute {
  readonly route: string;
  readonly redirect: boolean;
}

/** Every `renders: true` surface of the matrix, with whether it is a redirect (`cache_policy: redirect`). */
export function matrixRoutes(raw: string = readFileSync(MATRIX_PATH, 'utf8')): MatrixRoute[] {
  const matrix = parsePublicVsPrivateMatrix(raw);
  if (matrix === null) throw new Error('public-vs-private-matrix.yaml parsed to the empty-document sentinel — the route list cannot be derived.');
  return matrix.surfaces.filter((s) => s.renders).map((s) => ({ route: s.route, redirect: s.cache_policy === 'redirect' }));
}

// ─────────────────────────────────────────────────────────────────────────────
// Case shapes
// ─────────────────────────────────────────────────────────────────────────────

/** When a case may run: any time, while the run's Pariwar has NO rows, or after `seed-db.ts` ran. */
export type Phase = 'any' | 'db-empty' | 'db-seeded';

/** `negotiated` = no `?lang=` (the page negotiates from `Accept-Language`; the browser context sends English);
 *  `hi` = `?lang=hi` (the explicit-locale branch — e.g. `/sahyog`'s hidden `lang` input). */
export type LocaleVariant = 'negotiated' | 'hi';

export interface SeedIds {
  readonly clauseId: string;
  readonly postId: string;
}

export interface ScanCase {
  readonly kind: 'scan';
  /** The MATRIX route (`/blog/[postId]`), ⛔ the request path. */
  readonly route: string;
  readonly state: string;
  readonly path: string | ((seed: SeedIds) => string);
  /** `peer` = the second boot carrying the app-store env (`/peer-request`'s and `/invite`'s with-buttons states). */
  readonly server: 'main' | 'peer';
  readonly phase: Phase;
  readonly status: number;
  readonly locales: readonly LocaleVariant[];
  /** The stub state the page must be served (set before the request). */
  readonly stub?: Partial<StubState>;
  /** The stub endpoint the page MUST call (⛔ a page that never consumed the stub renders an outage); `null` = none. */
  readonly consumes: StubEndpoint | null;
  /** Asserts the page reached `state` — through shipped markup only. */
  readonly reached: (page: Page) => Promise<void>;
}

/** A state asserted by status and `Location` but ⛔ NOT scanned — a redirect has no body to scan. */
export interface StatusOnlyCase {
  readonly kind: 'status-only';
  readonly route: string;
  readonly state: string;
  readonly path: string;
  readonly phase: Phase;
  readonly status: number;
  /** A redirect's expected `Location`. */
  readonly location?: string;
  readonly why: string;
}

export type A11yCase = ScanCase | StatusOnlyCase;

/** The exemption / report key for a scan at one locale: `populated` or `populated [hi]`. */
export function stateKey(state: string, locale: LocaleVariant): string {
  return locale === 'negotiated' ? state : `${state} [hi]`;
}

/** Append `lang=hi` to a path (keeping any query it already has). */
export function withLocale(path: string, locale: LocaleVariant): string {
  if (locale === 'negotiated') return path;
  return `${path}${path.includes('?') ? '&' : '?'}lang=hi`;
}

/**
 * The derived-route check (DL3): every rendered matrix route has a case (a redirect route a redirect case, every other
 * route a SCAN case), and every case names a rendered matrix route. Returns the problems; empty = covered.
 */
export function coverageErrors(routes: readonly MatrixRoute[], cases: readonly A11yCase[]): string[] {
  const errors: string[] = [];
  const known = new Set(routes.map((r) => r.route));
  for (const c of cases) {
    if (!known.has(c.route)) errors.push(`case "${c.route}" / "${c.state}" names a route the matrix does not render — remove it or declare the route`);
  }
  for (const r of routes) {
    const mine = cases.filter((c) => c.route === r.route);
    if (r.redirect) {
      if (!mine.some((c) => c.kind === 'status-only' && c.location !== undefined)) {
        errors.push(`rendered matrix route "${r.route}" (cache_policy: redirect) has no redirect case`);
      }
    } else if (!mine.some((c) => c.kind === 'scan')) {
      errors.push(`rendered matrix route "${r.route}" has no scan case — a public page cannot ship un-scanned (add its states to routes.ts)`);
    }
  }
  return errors;
}

// ─────────────────────────────────────────────────────────────────────────────
// Assertion helpers — shipped markup only
// ─────────────────────────────────────────────────────────────────────────────

const has = (page: Page, selector: string, n = 1) => expect(page.locator(selector), `${selector} ×${String(n)}`).toHaveCount(n);
const hasNo = (page: Page, selector: string) => expect(page.locator(selector), `no ${selector}`).toHaveCount(0);
const hasAtLeast = async (page: Page, selector: string, n: number) => {
  const count = await page.locator(selector).count();
  expect(count, `${selector} ≥ ${String(n)} (found ${String(count)})`).toBeGreaterThanOrEqual(n);
};

// ─────────────────────────────────────────────────────────────────────────────
// Synthetic fixtures
// ─────────────────────────────────────────────────────────────────────────────

const FIRST = ['Asha', 'Mohan', 'Sunita', 'Ravi', 'Kavita', 'Suresh', 'Meena', 'Dinesh', 'Pooja', 'Rakesh'];
const LAST = ['Devi', 'Lal', 'Kumari', 'Kumar', 'Prasad', 'Singh', 'Yadav', 'Sharma', 'Mishra', 'Paswan'];
const DISTRICTS = ['Patna', 'Gaya', 'Bhagalpur', 'Darbhanga', 'Muzaffarpur'];

/** A made-up name; `i` varies it. */
function name(i: number): string {
  return `${FIRST[i % FIRST.length] ?? 'Asha'} ${LAST[(i * 3 + 1) % LAST.length] ?? 'Devi'}`;
}

/** A made-up name of EXACTLY 200 characters (DL3 — "a 200-character name"; the 11b-20 overflow case). */
export function longName(seed: number): string {
  let s = '';
  for (let i = seed; s.length < 200; i += 1) s += `${name(i)} `;
  return s.slice(0, 199).trimEnd().padEnd(199, 'a') + 'a';
}

/** Story 11b.8 — a made-up 200-character name with ⛔ no space (the 11b-20 case: "A 200-character UNSPACED nominee holder name
 * overflows the message-block table at phone width"); lawful under `EnglishScriptName` (letters only). */
export function longUnspacedName(seed: number): string {
  let s = '';
  for (let i = seed; s.length < 200; i += 1) s += name(i).replace(/ /g, '');
  return s.slice(0, 200);
}

function directoryRows(n: number): PublicDirectoryEntry[] {
  return Array.from({ length: n }, (_, i) => ({
    name: name(i),
    district: i % 4 === 3 ? null : (DISTRICTS[i % DISTRICTS.length] ?? 'Patna'),
    status: i % 3 === 0 ? 'waiting-period' : 'active',
  }));
}

const CLOSED_AT = '2026-10-01T10:00:00.000Z';

/** One closed / verified index row with every field present; overrides vary it. */
function closedRow(i: number, over: Partial<PublicSahyogDriveEntry> = {}): PublicSahyogDriveEntry {
  return {
    deceasedMemberName: name(i),
    nomineeName: name(i + 5),
    poolLetterCode: String.fromCharCode(65 + (i % 26)),
    poolCanonicalIdentifier: `P-2026-10-${String(100 + i)}`,
    publicToken: `a11y-index-row-${String(i)}`,
    status: 'closed',
    closedAt: CLOSED_AT,
    district: DISTRICTS[i % DISTRICTS.length] ?? 'Patna',
    confirmedContributionCount: 40 + i,
    confirmedPercentage: null,
    amountRaisedInr: 20000 + i * 500,
    fundingOutcome: 'fully_funded',
    ...over,
  };
}

function liveRow(i: number, over: Partial<PublicSahyogDriveEntry> = {}): PublicSahyogDriveEntry {
  return closedRow(i, { status: 'live', closedAt: null, fundingOutcome: null, confirmedPercentage: 40, ...over });
}

/** Every row variant `/sahyog`'s render branches distinguish (live / closed / verified; the index-line variants; the
 *  participation-line arms; null district / date / outcome; zero amount). */
const DRIVE_VARIANTS: PublicSahyogDriveEntry[] = [
  liveRow(0, { confirmedContributionCount: 120, amountRaisedInr: 60000, confirmedPercentage: 40, driveTargetInr: 150000 }),
  liveRow(1, { confirmedContributionCount: 0, amountRaisedInr: 0, confirmedPercentage: 0, deceasedMemberName: null, district: null }),
  liveRow(2, { confirmedContributionCount: 5, amountRaisedInr: 0, confirmedPercentage: 3 }),
  liveRow(3, { confirmedContributionCount: 900, amountRaisedInr: 1500000, confirmedPercentage: 100 }),
  closedRow(4, { fundingOutcome: 'fully_funded' }),
  closedRow(5, { fundingOutcome: 'under_funded', nomineeName: null }),
  closedRow(6, { fundingOutcome: 'partial', deceasedMemberName: null }),
  closedRow(7, { fundingOutcome: null, district: null, closedAt: null }),
  closedRow(8, { amountRaisedInr: 0, confirmedContributionCount: 0 }),
  closedRow(9, { status: 'verified', fundingOutcome: 'fully_funded' }),
  closedRow(10, { status: 'verified', fundingOutcome: 'under_funded', amountRaisedInr: 1500000 }),
];

/** 60 rows: the variants first, then closed / verified padding ⇒ page 1 (25), page 2 (25), page 3 (10) at the default limit. */
const DRIVE_ROWS_60: PublicSahyogDriveEntry[] = [
  ...DRIVE_VARIANTS,
  ...Array.from({ length: 60 - DRIVE_VARIANTS.length }, (_, k) =>
    closedRow(20 + k, { status: k % 2 === 0 ? 'closed' : 'verified' }),
  ),
];

const DRIVE_LONG_NAMES: PublicSahyogDriveEntry[] = [
  liveRow(0, { deceasedMemberName: longName(0), nomineeName: longName(1), confirmedContributionCount: 12, amountRaisedInr: 6000 }),
  closedRow(1, { deceasedMemberName: longName(2), nomineeName: longUnspacedName(3) }),
  closedRow(2, { status: 'verified', deceasedMemberName: longName(4), nomineeName: longName(5) }),
];

const rows = <Row>(r: readonly Row[]): ListState<Row> => ({ kind: 'rows', rows: r });
const status = <Row>(s: number): ListState<Row> => ({ kind: 'status', status: s });

// ── Vivran (state encoded in the drive TOKEN) ────────────────────────────────

function vivranDrive(over: Partial<PublicSahyogVivranEntry> = {}): PublicSahyogVivranEntry {
  return {
    poolLetterCode: 'C',
    poolCanonicalIdentifier: 'P-2026-10-001',
    driveStatus: 'closed',
    closedAt: CLOSED_AT,
    district: 'Patna',
    deceasedMemberName: 'Shanti Devi',
    confirmedContributionCount: 12,
    amountRaisedInr: 6000,
    fundingOutcome: 'fully_funded',
    nomineeBankAccounts: [{ accountRank: 1, accountHolderName: 'Ravi Kumar' }],
    familyMemorial: null,
    ...over,
  };
}

/** Named and unnamed contributors mixed (the unnamed label is the page's own copy). */
function contributors(n: number, unnamedEvery = 4): PublicSahyogVivranContributor[] {
  return Array.from({ length: n }, (_, i) => ({ name: i % unnamedEvery === unnamedEvery - 1 ? null : name(i) }));
}

const MEMORIAL_WORDS = ['माँ हमेशा मुस्कुराती थीं। वे सबकी मदद करती थीं।', 'She always had time for her neighbours.'];
const KINSHIP = [
  { relation: 'wife' as const, names: ['Sunita Devi'] },
  { relation: 'son' as const, names: ['Amit Kumar', 'Rahul Kumar'] },
];

export const VIVRAN_TOKENS = {
  closed: 'a11y-closed',
  live: 'a11y-live',
  verified: 'a11y-verified',
  zero: 'a11y-zero',
  memorial: 'a11y-memorial',
  memorialAltEmpty: 'a11y-memorial-alt-empty',
  memorialWordsOnly: 'a11y-memorial-words-only',
  paged: 'a11y-paged',
  longNames: 'a11y-long-names',
  outage: 'a11y-outage',
  notFound: 'a11y-not-found',
} as const;

export const VIVRAN_FIXTURES: ReadonlyMap<string, VivranFixture> = new Map<string, VivranFixture>([
  [VIVRAN_TOKENS.closed, { kind: 'drive', drive: vivranDrive(), contributors: contributors(12) }],
  [
    VIVRAN_TOKENS.live,
    {
      kind: 'drive',
      drive: vivranDrive({
        driveStatus: 'live',
        closedAt: null,
        fundingOutcome: null,
        nomineeBankAccounts: [
          { accountRank: 1, accountHolderName: 'Ravi Kumar' },
          { accountRank: 2, accountHolderName: 'Meena Kumari' },
        ],
      }),
      contributors: contributors(3),
    },
  ],
  [
    VIVRAN_TOKENS.verified,
    {
      kind: 'drive',
      drive: vivranDrive({
        driveStatus: 'verified',
        fundingOutcome: 'under_funded',
        nomineeBankAccounts: [
          { accountRank: 1, accountHolderName: 'Ravi Kumar' },
          { accountRank: 2, accountHolderName: null },
        ],
      }),
      contributors: contributors(6),
    },
  ],
  [
    VIVRAN_TOKENS.zero,
    {
      kind: 'drive',
      drive: vivranDrive({
        confirmedContributionCount: 0,
        amountRaisedInr: 0,
        fundingOutcome: 'partial',
        district: null,
        deceasedMemberName: null,
        nomineeBankAccounts: [],
      }),
      contributors: [],
    },
  ],
  [
    VIVRAN_TOKENS.memorial,
    { kind: 'drive', drive: vivranDrive({ familyMemorial: { words: MEMORIAL_WORDS, photo: { altText: 'माँ बगीचे में' }, kinship: KINSHIP } }), contributors: contributors(4) },
  ],
  [
    VIVRAN_TOKENS.memorialAltEmpty,
    { kind: 'drive', drive: vivranDrive({ familyMemorial: { words: MEMORIAL_WORDS, photo: { altText: '' }, kinship: [] } }), contributors: contributors(4) },
  ],
  [
    VIVRAN_TOKENS.memorialWordsOnly,
    { kind: 'drive', drive: vivranDrive({ familyMemorial: { words: MEMORIAL_WORDS, photo: null, kinship: [] } }), contributors: contributors(4) },
  ],
  [VIVRAN_TOKENS.paged, { kind: 'drive', drive: vivranDrive({ confirmedContributionCount: 120, amountRaisedInr: 60000 }), contributors: contributors(120) }],
  [
    VIVRAN_TOKENS.longNames,
    {
      kind: 'drive',
      drive: vivranDrive({
        deceasedMemberName: longName(10),
        nomineeBankAccounts: [
          { accountRank: 1, accountHolderName: longName(11) },
          { accountRank: 2, accountHolderName: longUnspacedName(12) },
        ],
      }),
      contributors: [{ name: longName(13) }, { name: longName(14) }, { name: null }],
    },
  ],
  [VIVRAN_TOKENS.outage, { kind: 'status', status: 500 }],
  [VIVRAN_TOKENS.notFound, { kind: 'status', status: 404 }],
]);

// ─────────────────────────────────────────────────────────────────────────────
// The cases
// ─────────────────────────────────────────────────────────────────────────────

const BOTH: readonly LocaleVariant[] = ['negotiated', 'hi'];

function scan(c: Omit<ScanCase, 'kind' | 'server' | 'locales' | 'consumes'> & Partial<Pick<ScanCase, 'server' | 'locales' | 'consumes'>>): ScanCase {
  return { kind: 'scan', server: 'main', locales: BOTH, consumes: null, ...c };
}

/**
 * A page that answers `new Response(null, { status: 404 })` — `/blog/[postId]` (unknown / unpublished post) and
 * `/sahyog-vivran/[driveToken]` (unknown token, a switched-off publication, refused paging). ⚠ DL3 read these as
 * "EMPTY-BODY 404s — nothing to scan"; at the BUILT server they are ⛔ not empty: Astro re-renders a null-body 404 from a
 * page as the site's `404.astro` (status kept, ⛔ no detail of the cause). So they ARE scanned — as the 404 page, under the
 * route and URL the visitor actually asked for (its language toggle copies that URL's query).
 */
function notFoundPage(route: string, state: string, path: string, consumes: StubEndpoint | null = null): ScanCase {
  return scan({
    route,
    state,
    path,
    phase: 'any',
    status: 404,
    consumes,
    reached: async (p) => {
      await has(p, 'main h1.err-title');
      await has(p, 'main a[href="/niyamavali"]');
    },
  });
}

// ── /niyamavali (`niyamavali.astro`: list | versions | diff | unknown-clause; list: empty | clauses) ──────────────────────
const NIYAMAVALI: A11yCase[] = [
  scan({
    route: '/niyamavali',
    state: 'empty',
    path: '/niyamavali',
    phase: 'db-empty',
    status: 200,
    reached: async (p) => {
      await has(p, 'section[aria-labelledby="niy-current"] .niy-empty');
      await hasNo(p, '.niy-list');
    },
  }),
  scan({
    route: '/niyamavali',
    state: 'unknown-clause',
    path: '/niyamavali?clause=niy.no-such-clause.r1',
    phase: 'any',
    status: 200,
    reached: async (p) => {
      await has(p, 'main section:not([aria-labelledby]) h2.niy-h2');
      await hasNo(p, '#niy-current, #niy-versions, #niy-diff');
    },
  }),
  scan({
    route: '/niyamavali',
    state: 'clauses',
    path: '/niyamavali',
    phase: 'db-seeded',
    status: 200,
    reached: async (p) => {
      await hasAtLeast(p, 'section[aria-labelledby="niy-current"] .niy-list > li.niy-clause', 2);
      await hasAtLeast(p, '.niy-clause .niy-fields', 1); // a clause with generic payload fields
      await hasNo(p, '.niy-empty');
    },
  }),
  scan({
    route: '/niyamavali',
    state: 'version-history',
    path: (s) => `/niyamavali?clause=${s.clauseId}`,
    phase: 'db-seeded',
    status: 200,
    reached: async (p) => {
      await has(p, '#niy-versions');
      await has(p, 'section[aria-labelledby="niy-versions"] .niy-list > li.niy-clause', 2);
      await has(p, 'section[aria-labelledby="niy-versions"] .niy-list > li .niy-actions a', 1); // the compare link
    },
  }),
  scan({
    route: '/niyamavali',
    state: 'diff-changed',
    path: (s) => `/niyamavali?clause=${s.clauseId}&from=1&to=2`,
    phase: 'db-seeded',
    status: 200,
    reached: async (p) => {
      await has(p, '#niy-diff');
      // changed + added + removed blocks (the amendment changes one field, adds one and removes one).
      await has(p, '.niy-diff > div', 3);
    },
  }),
  scan({
    route: '/niyamavali',
    state: 'diff-none',
    path: (s) => `/niyamavali?clause=${s.clauseId}&from=2&to=2`,
    phase: 'db-seeded',
    status: 200,
    reached: async (p) => {
      await has(p, '#niy-diff');
      await hasNo(p, '.niy-diff');
      await has(p, 'section[aria-labelledby="niy-diff"] p.niy-empty__title');
    },
  }),
];

// ── /terms (`terms.astro` → `tc-render.ts`: empty | content [+ the provisional banner — UNREACHABLE, see UNSCANNED_STATES])
const TERMS: A11yCase[] = [
  scan({
    route: '/terms',
    state: 'empty',
    path: '/terms',
    phase: 'db-empty',
    status: 200,
    reached: async (p) => {
      await has(p, 'section.tc-empty');
      await hasNo(p, '.tc-body');
    },
  }),
  scan({
    route: '/terms',
    state: 'content',
    path: '/terms',
    phase: 'db-seeded',
    status: 200,
    reached: async (p) => {
      await has(p, 'section.tc > .tc-body');
      await has(p, 'section.tc > dl.tc-meta');
      await has(p, 'section.tc > dl.tc-pinned');
      await hasNo(p, '.tc-empty');
    },
  }),
];

// ── /privacy (`privacy.astro` → `privacy-render.ts`: empty | content) ────────────────────────────────────────────────────────
// ⭐ The state follows the FOLDER the page reads (Story 2.9): no complete version, `empty`; one, `content`. So the real policy text is
// scanned from the day it is added, with no edit here; the other state is named in `UNSCANNED_STATES`.
const POLICY_FOLDER = join(here, '..', '..', 'src', 'privacy-policy');
const policyPublished = pickPolicy(existsSync(POLICY_FOLDER) ? readdirSync(POLICY_FOLDER) : []) !== null;
const PRIVACY: A11yCase[] = [
  scan({
    route: '/privacy',
    state: policyPublished ? 'content' : 'empty',
    path: '/privacy',
    phase: 'any',
    status: 200,
    reached: async (p) => {
      await has(p, policyPublished ? 'main .privacy-body' : 'section.privacy-empty');
      await has(p, policyPublished ? 'main dl.privacy-meta' : 'h2.privacy-empty__title');
      await hasNo(p, policyPublished ? '.privacy-empty' : '.privacy-body');
    },
  }),
];

// ── /blog and /blog/[postId] (`blog.astro`: empty | posts; `[postId].astro`: post | null-body 404 ⇒ the 404 page) ──────
const BLOG: A11yCase[] = [
  scan({
    route: '/blog',
    state: 'empty',
    path: '/blog',
    phase: 'db-empty',
    status: 200,
    reached: async (p) => {
      await has(p, 'main > div > ul');
      await hasNo(p, 'main > div > ul > li');
      await has(p, 'main > div > h1 + p'); // the "no announcements" line renders only when there are none
    },
  }),
  scan({
    route: '/blog',
    state: 'posts',
    path: '/blog',
    phase: 'db-seeded',
    status: 200,
    reached: async (p) => {
      await has(p, 'main > div > ul > li', 1);
      await has(p, 'main > div > ul > li a[href^="/blog/"] h2');
      await has(p, 'main > div > ul > li a p'); // the Hindi title line
      await hasNo(p, 'main > div > h1 + p');
    },
  }),
  scan({
    route: '/blog/[postId]',
    state: 'post',
    path: (s) => `/blog/${s.postId}`,
    phase: 'db-seeded',
    status: 200,
    reached: async (p) => {
      await has(p, 'main > div article header h1');
      await has(p, 'main > div article > section', 2); // English body, then the Hindi body
    },
  }),
  notFoundPage('/blog/[postId]', 'not-found', '/blog/00000000-0000-4000-8000-000000000000'),
];

// ── /404, /500, /peer-request, /invite (no data) ────────────────────────────────────────────────────────────────────────
/** A made-up code in the app-link grammar (12 base62) — ⛔ a member's. */
const INVITE_FIXTURE_CODE = 'Ab3dE5gH9kLm';
const STATIC: A11yCase[] = [
  scan({
    route: '/404',
    state: 'not-found-page',
    path: '/404',
    phase: 'any',
    status: 404,
    reached: async (p) => {
      await has(p, 'main h1.err-title');
      await has(p, 'main a[href="/niyamavali"]');
    },
  }),
  scan({
    route: '/500',
    state: 'error-page',
    path: '/500',
    phase: 'any',
    status: 500,
    reached: async (p) => {
      await has(p, 'main h1.err-title');
      await has(p, 'main a[href="/niyamavali"]');
    },
  }),
  scan({
    route: '/peer-request',
    state: 'no-store-buttons',
    path: '/peer-request',
    phase: 'any',
    status: 200,
    // ⛔ The page never reads the URL (Invariant 3) — `?lang=` changes nothing, so one locale variant.
    locales: ['negotiated'],
    reached: async (p) => {
      await has(p, 'main > section[lang="hi"]');
      await has(p, 'main > section[lang="en"]');
      await hasNo(p, 'main a[href^="https://"]');
      await hasNo(p, 'nav.lang-toggle');
    },
  }),
  scan({
    route: '/peer-request',
    state: 'store-buttons',
    path: '/peer-request',
    server: 'peer',
    phase: 'any',
    status: 200,
    locales: ['negotiated'],
    reached: async (p) => {
      await has(p, 'main > p > a[href^="https://play.google.com/"]');
      await has(p, 'main > p > a[href^="https://apps.apple.com/"]');
    },
  }),
  // Story 13.7 — the invite page: the same shape, the same two states.
  scan({
    route: '/invite',
    state: 'no-store-buttons',
    path: '/invite',
    phase: 'any',
    status: 200,
    // ⛔ The page never reads the URL (Invariant 3) — `?lang=` changes nothing, so one locale variant.
    locales: ['negotiated'],
    reached: async (p) => {
      await has(p, 'main > section[lang="hi"]');
      await has(p, 'main > section[lang="en"]');
      await hasNo(p, 'main a[href^="https://"]');
      await hasNo(p, 'nav.lang-toggle');
    },
  }),
  // Story 13.7 review round 2 (CR2-P7) — the page AS A LINK HOLDER OPENS IT (`/invite?c=<code>`), RENDERED: the code is ⛔ anywhere in the
  // document, and the body is byte-for-byte the body of `/invite`. (`invite-page.test.ts` proves it by source scan; `PublicShell` does read
  // `Astro.url`, for the language toggle this page switches off — this is the leg that would see a shell that began to echo it.)
  scan({
    route: '/invite',
    state: 'opened-with-a-code',
    path: `/invite?c=${INVITE_FIXTURE_CODE}`,
    phase: 'any',
    status: 200,
    locales: ['negotiated'],
    reached: async (p) => {
      await has(p, 'main > section[lang="hi"]');
      expect(new URL(p.url()).searchParams.get('c'), 'the request really carried the code').toBe(INVITE_FIXTURE_CODE);
      const withCode = await (await p.request.get(p.url())).text();
      const without = await (await p.request.get(new URL('/invite', p.url()).href)).text();
      expect(withCode, 'the code is nowhere in the served document').not.toContain(INVITE_FIXTURE_CODE);
      expect(await p.content(), 'nor in the rendered one').not.toContain(INVITE_FIXTURE_CODE);
      expect(withCode, 'the same document with and without the code').toBe(without);
    },
  }),
  scan({
    route: '/invite',
    state: 'store-buttons',
    path: '/invite',
    server: 'peer',
    phase: 'any',
    status: 200,
    locales: ['negotiated'],
    reached: async (p) => {
      await has(p, 'main > p > a[href^="https://play.google.com/"]');
      await has(p, 'main > p > a[href^="https://apps.apple.com/"]');
    },
  }),
];

// ── /members (`members.astro`: rejected | outage | past-end | not-published | table [+ pagination]) ────────────────────
const MEMBERS_TABLE_ROWS = 'table.members__table tbody tr';
const MEMBERS_PREV = 'nav.members__pagination a[rel="prev"]';
const MEMBERS_NEXT = 'nav.members__pagination a[rel="next"]';
const MEMBERS: A11yCase[] = [
  scan({
    route: '/members',
    state: 'rejected',
    path: '/members?page=0',
    phase: 'any',
    status: 400,
    reached: async (p) => {
      await has(p, 'section[role="alert"] #members-invalid-title');
      await hasNo(p, 'table.members__table');
    },
  }),
  scan({
    route: '/members',
    state: 'outage',
    path: '/members',
    phase: 'any',
    status: 503,
    stub: { directory: status(500) },
    consumes: 'directory',
    reached: async (p) => {
      await has(p, 'section[role="alert"] #members-unavailable-title');
    },
  }),
  scan({
    route: '/members',
    state: 'not-published',
    path: '/members',
    phase: 'any',
    status: 200,
    stub: { directory: rows([]) },
    consumes: 'directory',
    reached: async (p) => {
      await has(p, '#members-empty-title');
      await hasNo(p, 'table.members__table');
    },
  }),
  scan({
    route: '/members',
    state: 'past-end',
    path: '/members?page=5',
    phase: 'any',
    status: 200,
    stub: { directory: rows(directoryRows(60)) },
    consumes: 'directory',
    reached: async (p) => {
      await has(p, '#members-past-end-title');
      await has(p, MEMBERS_PREV);
    },
  }),
  scan({
    route: '/members',
    state: 'single-page',
    path: '/members',
    phase: 'any',
    status: 200,
    stub: { directory: rows(directoryRows(8)) },
    consumes: 'directory',
    reached: async (p) => {
      await has(p, MEMBERS_TABLE_ROWS, 8);
      await hasNo(p, 'nav.members__pagination');
    },
  }),
  scan({
    route: '/members',
    state: 'first-page',
    path: '/members',
    phase: 'any',
    status: 200,
    stub: { directory: rows(directoryRows(60)) },
    consumes: 'directory',
    reached: async (p) => {
      await has(p, MEMBERS_TABLE_ROWS, 25);
      await has(p, MEMBERS_NEXT);
      await hasNo(p, MEMBERS_PREV);
    },
  }),
  scan({
    route: '/members',
    state: 'middle-page',
    path: '/members?page=2',
    phase: 'any',
    status: 200,
    stub: { directory: rows(directoryRows(60)) },
    consumes: 'directory',
    reached: async (p) => {
      await has(p, MEMBERS_TABLE_ROWS, 25);
      await has(p, MEMBERS_PREV);
      await has(p, MEMBERS_NEXT);
    },
  }),
  scan({
    route: '/members',
    state: 'last-page',
    path: '/members?page=3',
    phase: 'any',
    status: 200,
    stub: { directory: rows(directoryRows(60)) },
    consumes: 'directory',
    reached: async (p) => {
      await has(p, MEMBERS_TABLE_ROWS, 10);
      await has(p, MEMBERS_PREV);
      await hasNo(p, MEMBERS_NEXT);
    },
  }),
  scan({
    route: '/members',
    state: 'long-names',
    path: '/members',
    phase: 'any',
    status: 200,
    stub: { directory: rows([0, 1, 2].map((i) => ({ name: longName(i), district: 'Patna', status: 'active' as const }))) },
    consumes: 'directory',
    reached: async (p) => {
      await has(p, MEMBERS_TABLE_ROWS, 3);
    },
  }),
];

// ── /sahyog (`sahyog.astro`: rejected | outage | past-end | empty | filtered-empty | live / closed / verified sections
//    [+ pagination]; the hidden `lang` input under `?lang=`) ────────────────────────────────────────────────────────────
const SAHYOG_PREV = 'nav.sahyog__pagination a[rel="prev"]';
const SAHYOG_NEXT = 'nav.sahyog__pagination a[rel="next"]';
const SAHYOG_ROWS = 'section[aria-labelledby^="sahyog-"] table.sahyog__table tbody tr';
const SAHYOG: A11yCase[] = [
  scan({
    route: '/sahyog',
    state: 'rejected-param',
    path: '/sahyog?page=0',
    phase: 'any',
    status: 400,
    reached: async (p) => {
      await has(p, 'section[role="alert"] #sahyog-rejected-title');
      await hasNo(p, 'form.sahyog__filters');
    },
  }),
  scan({
    route: '/sahyog',
    state: 'rejected-by-api',
    path: '/sahyog',
    phase: 'any',
    status: 400,
    stub: { drive: status(400) },
    consumes: 'drive',
    reached: async (p) => {
      await has(p, 'section[role="alert"] #sahyog-rejected-title');
    },
  }),
  scan({
    route: '/sahyog',
    state: 'outage',
    path: '/sahyog',
    phase: 'any',
    status: 503,
    stub: { drive: status(500) },
    consumes: 'drive',
    reached: async (p) => {
      await has(p, 'section[role="alert"] #sahyog-outage-title');
      await has(p, 'form.sahyog__filters');
    },
  }),
  scan({
    route: '/sahyog',
    state: 'empty',
    path: '/sahyog',
    phase: 'any',
    status: 200,
    stub: { drive: rows([]) },
    consumes: 'drive',
    reached: async (p) => {
      await has(p, '#sahyog-empty-title');
      await expect(p.locator('#f-district')).toHaveValue('');
      await hasNo(p, 'table.sahyog__table');
    },
  }),
  scan({
    route: '/sahyog',
    state: 'filtered-empty',
    path: '/sahyog?district=Nowhere',
    phase: 'any',
    status: 200,
    stub: { drive: rows([]) },
    consumes: 'drive',
    reached: async (p) => {
      await has(p, '#sahyog-empty-title');
      await expect(p.locator('#f-district')).toHaveValue('Nowhere');
    },
  }),
  scan({
    route: '/sahyog',
    state: 'past-end',
    path: '/sahyog?page=9',
    phase: 'any',
    status: 200,
    stub: { drive: rows(DRIVE_ROWS_60) },
    consumes: 'drive',
    reached: async (p) => {
      await has(p, '#sahyog-past-end-title');
      await has(p, SAHYOG_PREV);
    },
  }),
  scan({
    route: '/sahyog',
    state: 'all-sections-single-page',
    path: '/sahyog',
    phase: 'any',
    status: 200,
    stub: { drive: rows(DRIVE_VARIANTS) },
    consumes: 'drive',
    reached: async (p) => {
      await has(p, '#sahyog-live-title');
      await has(p, '#sahyog-active-title');
      await has(p, '#sahyog-archive-title');
      await has(p, SAHYOG_ROWS, DRIVE_VARIANTS.length);
      await has(p, '.sahyog__meter-row', 4); // one bar per live row
      await hasNo(p, 'nav.sahyog__pagination');
    },
  }),
  scan({
    route: '/sahyog',
    state: 'first-page',
    path: '/sahyog',
    phase: 'any',
    status: 200,
    stub: { drive: rows(DRIVE_ROWS_60) },
    consumes: 'drive',
    reached: async (p) => {
      await has(p, SAHYOG_ROWS, 25);
      await has(p, SAHYOG_NEXT);
      await hasNo(p, SAHYOG_PREV);
    },
  }),
  scan({
    route: '/sahyog',
    state: 'middle-page',
    path: '/sahyog?page=2',
    phase: 'any',
    status: 200,
    stub: { drive: rows(DRIVE_ROWS_60) },
    consumes: 'drive',
    reached: async (p) => {
      await has(p, SAHYOG_ROWS, 25);
      await has(p, SAHYOG_PREV);
      await has(p, SAHYOG_NEXT);
    },
  }),
  scan({
    route: '/sahyog',
    state: 'last-page',
    path: '/sahyog?page=3',
    phase: 'any',
    status: 200,
    stub: { drive: rows(DRIVE_ROWS_60) },
    consumes: 'drive',
    reached: async (p) => {
      await has(p, SAHYOG_ROWS, 10);
      await has(p, SAHYOG_PREV);
      await hasNo(p, SAHYOG_NEXT);
    },
  }),
  scan({
    route: '/sahyog',
    state: 'filtered-results',
    path: '/sahyog?district=Patna&poolCode=C',
    phase: 'any',
    status: 200,
    stub: { drive: rows(DRIVE_VARIANTS.slice(4, 6)) },
    consumes: 'drive',
    reached: async (p) => {
      await has(p, SAHYOG_ROWS, 2);
      await expect(p.locator('#f-district')).toHaveValue('Patna');
      await expect(p.locator('#f-code')).toHaveValue('C');
    },
  }),
  scan({
    route: '/sahyog',
    state: 'long-names',
    path: '/sahyog',
    phase: 'any',
    status: 200,
    stub: { drive: rows(DRIVE_LONG_NAMES) },
    consumes: 'drive',
    reached: async (p) => {
      await has(p, SAHYOG_ROWS, 3);
    },
  }),
];

// ── /sahyog-vivran/[driveToken] (`[driveToken].astro`: outage | drive: collecting | close-of-cycle framing |
//    nominee group(s) | message block | family memorial (words / photo / kinship) | contributors: empty | list [+ paging])
const V = '/sahyog-vivran/[driveToken]';
const vpath = (token: string, q = ''): string => `/sahyog-vivran/${token}${q}`;
const CONTRIB = 'section[aria-labelledby="sv-contributors-heading"]';
const CONTRIB_ROWS = `${CONTRIB} > ul > li`;
const CONTRIB_PREV = `${CONTRIB} nav a[rel="prev"]`;
const CONTRIB_NEXT = `${CONTRIB} nav a[rel="next"]`;
const MEMORIAL = 'section[aria-labelledby="sv-family-memorial-heading"]';
const SAHYOG_VIVRAN: A11yCase[] = [
  scan({
    route: V,
    state: 'outage',
    path: vpath(VIVRAN_TOKENS.outage),
    phase: 'any',
    status: 503,
    consumes: 'vivran',
    reached: async (p) => {
      await hasNo(p, CONTRIB);
      await has(p, 'main > div > section h2');
    },
  }),
  scan({
    route: V,
    state: 'closed',
    path: vpath(VIVRAN_TOKENS.closed),
    phase: 'any',
    status: 200,
    consumes: 'vivran',
    reached: async (p) => {
      await has(p, CONTRIB_ROWS, 12);
      await hasNo(p, `${CONTRIB} nav`);
      await has(p, 'section[aria-labelledby="sv-message-headline"]');
      await has(p, 'section[role="group"] [data-field="nominee_account_holder_name"]', 1);
      await has(p, '[data-field="close_of_cycle_framing"]');
      await hasNo(p, MEMORIAL);
    },
  }),
  scan({
    route: V,
    state: 'live',
    path: vpath(VIVRAN_TOKENS.live),
    phase: 'any',
    status: 200,
    consumes: 'vivran',
    reached: async (p) => {
      // The in-page back link, found by its href inside the shell's ONE `main` — the Real Data harness (S5) clicks it by this same
      // selector, so the gate that scans this state also proves the selector still matches (code review 2026-12-19, patch 1).
      await has(p, 'main a[href="/sahyog"]', 1);
      await hasNo(p, '[data-field="close_of_cycle_framing"]');
      await hasNo(p, '[data-field="drive_closed_at"]');
      await has(p, 'section[role="group"] [data-field="nominee_account_holder_name"]', 2);
      await has(p, CONTRIB_ROWS, 3);
    },
  }),
  scan({
    route: V,
    state: 'verified',
    path: vpath(VIVRAN_TOKENS.verified),
    phase: 'any',
    status: 200,
    consumes: 'vivran',
    reached: async (p) => {
      // two nominee groups, one of them unnamed (a failed decrypt) — it keeps its group, ⛔ its name row
      await has(p, 'section[aria-label] > section[role="group"]', 2);
      await has(p, 'section[aria-label] > section[role="group"] [data-field="nominee_account_holder_name"]', 1);
    },
  }),
  scan({
    route: V,
    state: 'zero-contributions',
    path: vpath(VIVRAN_TOKENS.zero),
    phase: 'any',
    status: 200,
    consumes: 'vivran',
    reached: async (p) => {
      await has(p, `${CONTRIB} > h2 + p + p`); // the "no names yet" line in place of a list
      await hasNo(p, CONTRIB_ROWS);
      await hasNo(p, 'section[aria-labelledby="sv-message-headline"]');
      await hasNo(p, '[data-field="nominee_account_holder_name"]');
    },
  }),
  scan({
    route: V,
    state: 'memorial-photo-words-kinship',
    path: vpath(VIVRAN_TOKENS.memorial),
    phase: 'any',
    status: 200,
    consumes: 'vivran',
    reached: async (p) => {
      // ⚠ The `<img>` by STRUCTURE, ⛔ by its `alt`: whether the photo carries its description is axe's call (`image-alt`) —
      // pinning the attribute here would turn a missing `alt` into "did not reach its state" and the scan would never run
      // (mutant (i) showed exactly that). The description's VALUE is pinned by `family-memorial-render.spec.ts`.
      await has(p, `${MEMORIAL} figure[data-field="family_memorial_photo"] img`);
      await has(p, `${MEMORIAL} > p[dir="auto"]`, 2);
      await has(p, '#sv-family-kinship-heading');
      await has(p, 'dl[data-field="family_memorial_kinship"] > div', 2);
    },
  }),
  scan({
    route: V,
    state: 'memorial-photo-without-description',
    path: vpath(VIVRAN_TOKENS.memorialAltEmpty),
    phase: 'any',
    status: 200,
    consumes: 'vivran',
    reached: async (p) => {
      await has(p, `${MEMORIAL} figure[data-field="family_memorial_photo"] img`); // by structure — see the state above
      await hasNo(p, '#sv-family-kinship-heading');
    },
  }),
  scan({
    route: V,
    state: 'memorial-words-only',
    path: vpath(VIVRAN_TOKENS.memorialWordsOnly),
    phase: 'any',
    status: 200,
    consumes: 'vivran',
    reached: async (p) => {
      await has(p, `${MEMORIAL} > p[dir="auto"]`, 2);
      await hasNo(p, `${MEMORIAL} figure`);
    },
  }),
  scan({
    route: V,
    state: 'contributors-first-page',
    path: vpath(VIVRAN_TOKENS.paged),
    phase: 'any',
    status: 200,
    consumes: 'vivran',
    reached: async (p) => {
      await has(p, CONTRIB_ROWS, 50);
      await has(p, CONTRIB_NEXT);
      await hasNo(p, CONTRIB_PREV);
    },
  }),
  scan({
    route: V,
    state: 'contributors-middle-page',
    path: vpath(VIVRAN_TOKENS.paged, '?page=2'),
    phase: 'any',
    status: 200,
    consumes: 'vivran',
    reached: async (p) => {
      await has(p, CONTRIB_ROWS, 50);
      await has(p, CONTRIB_PREV);
      await has(p, CONTRIB_NEXT);
    },
  }),
  scan({
    route: V,
    state: 'contributors-last-page',
    path: vpath(VIVRAN_TOKENS.paged, '?page=3'),
    phase: 'any',
    status: 200,
    consumes: 'vivran',
    reached: async (p) => {
      await has(p, CONTRIB_ROWS, 20);
      await has(p, CONTRIB_PREV);
      await hasNo(p, CONTRIB_NEXT);
    },
  }),
  scan({
    route: V,
    state: 'contributors-past-end',
    path: vpath(VIVRAN_TOKENS.paged, '?page=7'),
    phase: 'any',
    status: 200,
    consumes: 'vivran',
    reached: async (p) => {
      await hasNo(p, CONTRIB_ROWS);
      await has(p, CONTRIB_PREV);
      await hasNo(p, CONTRIB_NEXT);
    },
  }),
  scan({
    route: V,
    state: 'contributors-visitor-limit',
    path: vpath(VIVRAN_TOKENS.paged, '?page=4&limit=10'),
    phase: 'any',
    status: 200,
    consumes: 'vivran',
    reached: async (p) => {
      await has(p, CONTRIB_ROWS, 10);
      await has(p, CONTRIB_PREV);
      await has(p, CONTRIB_NEXT);
    },
  }),
  scan({
    route: V,
    state: 'long-names',
    path: vpath(VIVRAN_TOKENS.longNames),
    phase: 'any',
    status: 200,
    consumes: 'vivran',
    reached: async (p) => {
      await has(p, CONTRIB_ROWS, 3);
      await has(p, 'section[aria-label] > section[role="group"]', 2);
    },
  }),
  notFoundPage(V, 'not-found', vpath(VIVRAN_TOKENS.notFound), 'vivran'),
  notFoundPage(V, 'paging-refused', vpath(VIVRAN_TOKENS.closed, '?page=0')),
];

// ── / (cache_policy: redirect) ───────────────────────────────────────────────────────────────────────────────────────
const ROOT: A11yCase[] = [
  {
    kind: 'status-only',
    route: '/',
    state: 'redirect',
    path: '/',
    phase: 'any',
    status: 302,
    location: '/niyamavali',
    why: 'a 302 with no body — following it would scan /niyamavali twice under two keys',
  },
  {
    kind: 'status-only',
    route: '/',
    state: 'redirect [hi]',
    path: '/?lang=hi',
    phase: 'any',
    status: 302,
    location: '/niyamavali?lang=hi',
    why: 'the same 302, preserving ?lang=',
  },
];

// ── /in-memoriam (`in-memoriam.astro` → `in-memoriam-render.ts`: rejected | outage | empty | past-end | entries [+ pagination]
//    | long names; ⛔ the hidden `lang` input under `?lang=` is NOT scanned — it is named in UNSCANNED_STATES, with the 429 and
//    the empty-with-`hasMore` pages) — Story 11b.6 (AC11). ⛔ No "filtered-empty": a filtered empty roll
//    renders the SAME one empty line as `empty` (the page discloses ⛔ no reason) — a strict duplicate, listed in UNSCANNED_STATES.
const MEMORIAM_ITEMS = 'ul.memoriam__list > li';
function memoriamRows(n: number): PublicInMemoriamEntry[] {
  return Array.from({ length: n }, (_, i) => ({
    name: name(i),
    district: DISTRICTS[i % DISTRICTS.length] ?? 'Patna',
    ...(i % 3 === 0 ? { deathMonthYear: `2026-${String((i % 12) + 1).padStart(2, '0')}` } : {}),
    ...(i % 2 === 0 ? { workplaceName: `Govt. Middle School ${String(i)}` } : {}),
  }));
}
const MEMORIAM: A11yCase[] = [
  scan({
    route: '/in-memoriam',
    state: 'rejected-param',
    path: '/in-memoriam?format=csv',
    phase: 'any',
    status: 400,
    reached: async (p) => {
      await has(p, 'section[role="alert"] #memoriam-rejected-title');
      await hasNo(p, 'form.memoriam__filter');
    },
  }),
  scan({
    route: '/in-memoriam',
    state: 'outage',
    path: '/in-memoriam',
    phase: 'any',
    status: 503,
    stub: { memoriam: status(500) },
    consumes: 'memoriam',
    reached: async (p) => {
      await has(p, 'section[role="alert"] #memoriam-outage-title');
      await hasNo(p, 'p.memoriam__empty');
    },
  }),
  scan({
    route: '/in-memoriam',
    state: 'empty',
    path: '/in-memoriam',
    phase: 'any',
    status: 200,
    stub: { memoriam: rows([]) },
    consumes: 'memoriam',
    reached: async (p) => {
      await has(p, 'p.memoriam__empty');
      await hasNo(p, 'ul.memoriam__list');
      await expect(p.locator('#m-district')).toHaveValue('');
    },
  }),
  scan({
    route: '/in-memoriam',
    state: 'past-end',
    path: '/in-memoriam?page=9',
    phase: 'any',
    status: 200,
    stub: { memoriam: rows(memoriamRows(30)) },
    consumes: 'memoriam',
    reached: async (p) => {
      await has(p, '#memoriam-past-end-title');
      await has(p, 'nav.memoriam__pagination a[rel="prev"]');
    },
  }),
  scan({
    route: '/in-memoriam',
    state: 'entries',
    path: '/in-memoriam?district=Patna',
    phase: 'any',
    status: 200,
    stub: { memoriam: rows(memoriamRows(30)) },
    consumes: 'memoriam',
    reached: async (p) => {
      await has(p, MEMORIAM_ITEMS, 25);
      await has(p, 'nav.memoriam__pagination a[rel="next"]');
      await expect(p.locator('#m-district')).toHaveValue('Patna');
    },
  }),
  scan({
    route: '/in-memoriam',
    state: 'long-names',
    path: '/in-memoriam',
    phase: 'any',
    status: 200,
    stub: {
      memoriam: rows([
        { name: longName(21), district: 'Patna', deathMonthYear: '2026-03', workplaceName: longName(22) },
        { name: longUnspacedName(23), designation: longUnspacedName(24) },
      ]),
    },
    consumes: 'memoriam',
    reached: async (p) => {
      await has(p, MEMORIAM_ITEMS, 2);
    },
  }),
];

export const CASES: readonly A11yCase[] = [...ROOT, ...NIYAMAVALI, ...TERMS, ...PRIVACY, ...BLOG, ...STATIC, ...MEMBERS, ...SAHYOG, ...SAHYOG_VIVRAN, ...MEMORIAM];

/**
 * Render-branch states DELIBERATELY not scanned, by name (⛔ silent gaps). Each is either a strict SUBSET of a scanned
 * state's DOM or unreachable through the shipped seeds; the reason is the record.
 */
export const UNSCANNED_STATES: readonly { route: string; state: string; why: string }[] = [
  {
    route: '/terms',
    state: 'provisional banner (`pending` / `under-review`)',
    why:
      'UNREACHABLE at the tip: `terms.astro` renders `getEffectiveTc`, which reads `legal_review_status = \'approved\'` ' +
      'ONLY, so `buildTcRenderModel` never receives a pending row and the `<aside class="tc-provisional">` arm is dead',
  },
  policyPublished
    ? {
        route: '/privacy',
        state: 'empty',
        why: 'UNREACHABLE while a complete version stands in `src/privacy-policy/`: the page shows the newest one (Story 2.9)',
      }
    : {
        route: '/privacy',
        state: 'content',
        why:
          'nothing is published yet: `src/privacy-policy/` holds no complete version, and ⛔ no made-up policy is committed. The case above ' +
          'turns to `content` by itself on the day a version is added; a made-up one was scanned on the test server (Story 2.9, Task 7.2)',
      },
  {
    route: '/in-memoriam',
    state: 'filtered-empty',
    why: 'renders the SAME one empty line as the scanned `empty` state — the page discloses ⛔ no reason for an empty roll (`2026-08-21-144` cl.5), so a filtered empty roll is byte-for-byte the same DOM bar the input\'s value',
  },
  {
    route: '/in-memoriam',
    state: 'throttled (the API\'s 429, CR1-P1)',
    why: 'renders the OUTAGE markup byte-for-byte (the same `<section role="alert">` with the same two keys); only the HTTP status (429) and `Retry-After` differ — a strict duplicate of the scanned `outage` state',
  },
  {
    route: '/in-memoriam',
    state: 'a page with no visible entry and a roll behind it (`hasMore`, CR2-P5)',
    why: 'draws the heading, the intro, the filter form and the pagination nav and NOTHING else (no empty line, no past-end notice) — a strict subset of the scanned `entries` state\'s DOM',
  },
  {
    route: '/in-memoriam',
    state: 'the hidden `lang` input (a visitor who arrived with `?lang=`)',
    why: 'one `<input type="hidden">`, which is not rendered and not in the accessibility tree — the scanned states reach the same form without it',
  },
  {
    route: '/in-memoriam',
    state: 'a detail suppressed by the matrix',
    why: 'the detail is LEFT OUT of the line (`memorialDetailLine` drops it) — a strict subset of the scanned `entries` state',
  },
  {
    route: '/sahyog-vivran/[driveToken]',
    state: 'a field suppressed by the matrix',
    why: 'renders NOTHING for that field (`<MatrixField>` emits no element) — a strict subset of the scanned states',
  },
];
