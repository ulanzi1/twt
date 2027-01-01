// PII scrape — FR-74 public-shielding live render (D13-1.2 uncompromisable slot).
//
// Story 2.5 activated this architecture-committed integration spec (AC5/AC6a). It
// feeds the PURE Story 1.16b engine (`@twt/contracts`) REAL render HTML, built from
// fixture rows via the apps/public pure render modules — so the spec needs NO live
// Astro server and NO DB.
//
// ⭐ STORY 11a.1 ARMED THE TIER-LEAK LEG HERE. Until now every snapshot carried
// `html` ONLY, and `evaluateSnapshot` runs the tier-leak rules only when `fields`
// is present — so that leg evaluated NOTHING while the suite went green. Combined
// with an empty matrix and a gate whose `loadSnapshots()` was `return []`, the
// green check was certifying an invariant nobody enforced. Every snapshot below
// now carries BOTH `html` and `fields`, and `fields` is DERIVED FROM THE RENDER
// MODEL'S OWN KEYS (ruling D3(a)) — ⛔ never a hand-maintained list restating the
// render, which would drift silently and reproduce the same defect.
//
// ⭐ THIS FILE IS WHERE THE TIER-LEAK LEG LIVES, by ruling D2. The gate script owns
// what committed source can prove (route coverage, indexing reconciliation,
// escalation attestation); the live-render check belongs where real render HTML
// already exists and already runs on every PR via `pnpm turbo run test`.
//
// The naked-PII leg (`detectNakedPii`) was already ACTIVE and is ⛔ NOT touched —
// its negative control works and is left exactly as it was.
//
// LOCATION NOTE: the architecture-committed slot is `tests/integration/public-pages/
// scrape-test.spec.ts` (root). It is REALIZED here, inside the `@twt/public` workspace,
// so it resolves the `@twt/*` packages + their transitive deps cleanly AND runs in the
// existing `test` CI job (`pnpm turbo run test`) on every PR — the AC5/AC6a "verified on
// every PR going forward" requirement — with no new CI wiring. (root `tests/integration/
// README.md` points here.)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  detectNakedPii,
  evaluateSnapshot,
  getVisibility,
  parsePublicVsPrivateMatrix,
  type PublicVsPrivateMatrix,
  type RenderSnapshot,
} from '@twt/contracts';
import type { schema } from '@twt/domain';
// ⭐ The REAL money formatter — the stub below calls it rather than transcribing its output.
import { formatCurrency } from '@twt/i18n';
import { describe, expect, it } from 'vitest';

import {
  blogListSurfaceFieldIds,
  blogPostSurfaceFieldIds,
  buildBlogListModel,
  buildBlogPostModel,
} from '../../../src/lib/blog-render.js';
import {
  niyamavaliSurfaceFieldIds,
  renderNiyamavaliClauses,
  renderNiyamavaliHtml,
} from '../../../src/lib/niyamavali-render.js';
import {
  buildMembersView,
  visibleDirectoryColumns,
  type MembersLabels,
} from '../../../src/lib/members-render.js';
import { matrixFieldOutput, visibilityOf } from '../../../src/lib/matrix.server.js';
import {
  buildSahyogView,
  clampMeterFill,
  visibleSahyogColumns,
  type SahyogLabels,
} from '../../../src/lib/sahyog-render.js';
import {
  buildSahyogVivranView,
  type SahyogVivranLabels,
} from '../../../src/lib/sahyog-vivran-render.js';
import {
  deriveFieldIds,
  membersSurfaceFieldIds,
  sahyogDriveSurfaceFieldIds,
  sahyogVivranSurfaceFieldIds,
  MEMBER_DIRECTORY_ROW_FIELD_IDS,
  SAHYOG_DRIVE_ROW_FIELD_IDS,
  SAHYOG_VIVRAN_CONTRIBUTOR_FIELD_IDS,
  SAHYOG_VIVRAN_FIELD_IDS,
  SAHYOG_VIVRAN_NOMINEE_ACCOUNT_FIELD_IDS,
} from '../../../src/lib/surface-fields.js';
import {
  buildPrivacyRenderModel,
  privacySurfaceFieldIds,
  renderPrivacyHtml,
} from '../../../src/lib/privacy-render.js';
import {
  buildTcRenderModel,
  renderTcHtml,
  tcSurfaceFieldIds,
  type TcRenderLabels,
} from '../../../src/lib/tc-render.js';

/** Labels are irrelevant to the field-set derivation; only the model's KEYS matter. */
const MEMBERS_TEST_LABELS: MembersLabels = {
  pageTitle: 'Member Directory',
  pageIntro: 'intro',
  tableCaption: 'caption',
  notPublishedTitle: 'not published',
  notPublishedBody: 'being prepared',
  unavailableTitle: 'unavailable',
  unavailableBody: 'temporary',
  pastEndTitle: 'end of directory',
  pastEndBody: 'no more entries',
  paginationLabel: 'pages',
  previousPage: 'previous',
  nextPage: 'next',
  columnName: 'Name',
  columnDistrict: 'District',
  columnStatus: 'Status',
  statusActive: 'Active',
  statusLockIn: 'Waiting period',
  districtUnknown: 'Not recorded',
  invalidTitle: 'invalid',
  invalidBody: 'invalid body',
  invalidLink: 'open',
  backToStart: 'back to start',
};

const here = dirname(fileURLToPath(import.meta.url));
const matrixPath = join(
  here,
  '../../../../../packages/contracts/public-pages/public-vs-private-matrix.yaml',
);
// ⛔ NO EMPTY-MATRIX FALLBACK. This read used to be `?? { version: 1, surfaces: [] }`,
// which was harmless while the matrix WAS empty and is a trap now that it is not:
// an unreadable matrix would silently become a matrix with no surfaces, every
// tier-leak check would evaluate nothing, and the suite would go green having
// proven nothing. That is the exact defect Story 11a.1 exists to remove — so a
// missing or empty matrix fails LOUDLY here, as it does in the gate.
function loadMatrix(): PublicVsPrivateMatrix {
  const parsed = parsePublicVsPrivateMatrix(readFileSync(matrixPath, 'utf8'));
  if (parsed === null) {
    throw new Error(
      `public-vs-private-matrix.yaml parsed to the empty-document sentinel. The matrix is ` +
        `POPULATED as of Story 11a.1 — an empty parse means it was emptied or corrupted, and ` +
        `⛔ must never degrade to "no surfaces" (that would make every check below vacuous).`,
    );
  }
  return parsed;
}
const matrix: PublicVsPrivateMatrix = loadMatrix();

/** Minimal clause-version row fixture (the render reads only the display fields). */
function clause(partial: {
  clauseId: string;
  version: number;
  effectiveDate: Date;
  payload: Record<string, unknown>;
}): schema.ClauseVersionRow {
  return {
    clauseVersionId: '00000000-0000-4000-8000-000000000000',
    pariwarId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    benefitMechanism: 'pool',
    predecessorClauseIds: [],
    supersededByVersion: null,
    deprecatedAt: null,
    authoredByActor: null,
    authoredAt: new Date('2025-01-01T00:00:00Z'),
    auditId: null,
    ...partial,
  } as unknown as schema.ClauseVersionRow;
}

// Fixture clauses — structurally real Niyamavali content.
//
// ⚠ THIS COMMENT USED TO READ "Deliberately NO accidental 10-digit runs (the phone
// regex false-positives on those — engine caveat CR-D1-1.16b)". CR-D1-1.16b is
// CLOSED BY EDIT at Story 11a.4 (Decision 2026-08-22-149 cl.3): the `phone` pattern
// no longer fires inside a URL path segment or a quoted attribute value. A corpus
// authored around a fixed defect is a stale warning, so the warning is corrected
// rather than left standing.
//
// ⛔ BUT THE CONSTRAINT ITSELF STAYS, for a NARROWER and still-live reason: a bare
// 10-digit run in TEXT content (`<td>9876543210</td>`) is still flagged, correctly —
// that is exactly the leak the FR-93 control at the bottom of this file plants on
// purpose. Keep incidental 10-digit runs out of these fixtures so a planted control
// stays the ONLY reason this suite can go red on `phone`.
//
// ⛔ And the fixture values are NOT edited by that story. An engine change and a
// corpus change landing together makes it impossible to tell which one moved the
// result.
const FIXTURE_CLAUSES = [
  clause({
    clauseId: 'niy.contribution-discipline.r7-a',
    version: 2,
    effectiveDate: new Date('2025-03-01T00:00:00Z'),
    payload: {
      rule_code: 'R7(A)',
      title_en: 'Restoration after contribution lapse',
      title_hi: 'अंशदान चूक के बाद पुनर्स्थापन',
      restoration_window_days: 30,
      provisional: true,
    },
  }),
  clause({
    clauseId: 'niy.ninety-percent-rule.r8',
    version: 1,
    effectiveDate: new Date('2025-01-01T00:00:00Z'),
    payload: { rule_code: 'R8', title_en: 'Ninety-percent contribution rule', threshold_percent: 90 },
  }),
];

describe('PII scrape — Niyamavali public render (FR-74)', () => {
  const model = renderNiyamavaliClauses(FIXTURE_CLAUSES, { locale: 'hi' });
  const html = renderNiyamavaliHtml(model);
  // ⭐ BOTH legs, not one: `html` feeds naked-PII detection, `fields` feeds the
  // tier-leak rules. Passing `html` alone is what made this snapshot half-inert.
  const snapshot: RenderSnapshot = {
    surfaceId: 'niyamavali',
    viewerContext: 'public',
    html,
    fields: niyamavaliSurfaceFieldIds(model),
  };

  it('the snapshot carries a NON-EMPTY field set (⛔ the leg must not be vacuous)', () => {
    // Guards the regression this story exists to fix: if the derivation ever
    // returned nothing, every tier assertion below would pass by evaluating zero
    // fields, and the suite would stay green having checked nothing.
    expect(snapshot.fields?.length).toBeGreaterThan(0);
  });

  it('every rendered field is DECLARED in the committed matrix (fail-closed)', () => {
    const declared = matrix.surfaces.find((s) => s.id === 'niyamavali')?.fields.map((f) => f.id) ?? [];
    for (const id of snapshot.fields ?? []) expect(declared).toContain(id);
  });

  it('the rendered public HTML contains no naked PII (active leg, AC6a)', () => {
    expect(detectNakedPii(html)).toEqual([]);
  });

  it('evaluateSnapshot passes: no tier leaks + no naked PII (AC5/AC6a)', () => {
    const verdict = evaluateSnapshot(matrix, snapshot);
    expect(verdict.status).toBe('pass');
    expect(verdict.leaks).toEqual([]);
    expect(verdict.piiMatches).toEqual([]);
  });

  it('renders the English render with no PII either (locale invariance)', () => {
    const enHtml = renderNiyamavaliHtml(renderNiyamavaliClauses(FIXTURE_CLAUSES, { locale: 'en' }));
    expect(detectNakedPii(enHtml)).toEqual([]);
  });

  it('NEGATIVE CONTROL — the gate catches a planted naked phone/email (teeth, not vacuous)', () => {
    const leaky = `<section>${html}<p>संपर्क: 9876543210 · ramesh@example.org</p></section>`;
    const verdict = evaluateSnapshot(matrix, {
      surfaceId: 'niyamavali',
      viewerContext: 'public',
      html: leaky,
    });
    expect(verdict.status).toBe('fail');
    expect(verdict.piiMatches.map((m) => m.type).sort()).toEqual(['email', 'phone']);
  });
});

// ── Story 2.6 — the /terms public surface (same fixture-fed pattern) ──────────
const TC_LABELS: TcRenderLabels = {
  provisionalBanner:
    'This T&C is provisional pending legal counsel review; revisions may follow before final publication',
  effectiveLabel: 'In effect from',
  pinnedLabel: 'Pinned rule versions',
  emptyTitle: 'No Terms & Conditions published yet',
  emptyBody: 'The Terms & Conditions have not been published yet. Please check back soon.',
};

// The never-rendered internal-attribution fields (AC4) — sentinel UUIDs we assert
// NEVER appear in the public HTML.
const TC_REVIEWER_SENTINEL = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const TC_AUDIT_SENTINEL = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

function tcRow(): schema.TcVersionRow {
  return {
    tcVersionId: '11111111-1111-4111-8111-111111111111',
    pariwarId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    version: 1,
    bodyMarkdown: '# Terms & Conditions\n\nBe excellent to each other.',
    // body_html_rendered: already sanitized at write time (no PII, structurally real).
    bodyHtmlRendered:
      '<h1>Terms &#x26; Conditions</h1><p>Members contribute in accordance with the Niyamavali.</p>',
    effectiveFrom: new Date('2026-01-01T00:00:00Z'),
    effectiveUntil: null,
    legalReviewStatus: 'pending',
    legalReviewerActorId: TC_REVIEWER_SENTINEL,
    authoredByActor: null,
    authoredAt: new Date('2026-01-01T00:00:00Z'),
    auditId: TC_AUDIT_SENTINEL,
  } as unknown as schema.TcVersionRow;
}

describe('PII scrape — T&C public render (/terms, FR-74)', () => {
  const model = buildTcRenderModel(tcRow(), ['0e1c0001-0000-4000-8000-000000000001'], TC_LABELS);
  const html = renderTcHtml(model);
  const snapshot: RenderSnapshot = {
    surfaceId: 'terms',
    viewerContext: 'public',
    html,
    fields: tcSurfaceFieldIds(model),
  };

  it('the snapshot carries a NON-EMPTY field set (⛔ the leg must not be vacuous)', () => {
    expect(snapshot.fields?.length).toBeGreaterThan(0);
  });

  it('every rendered field is DECLARED in the committed matrix (fail-closed)', () => {
    const declared = matrix.surfaces.find((s) => s.id === 'terms')?.fields.map((f) => f.id) ?? [];
    for (const id of snapshot.fields ?? []) expect(declared).toContain(id);
  });

  it('the rendered public HTML contains no naked PII (active leg, AC9)', () => {
    expect(detectNakedPii(html)).toEqual([]);
  });

  it('evaluateSnapshot passes: no tier leaks + no naked PII', () => {
    const verdict = evaluateSnapshot(matrix, snapshot);
    expect(verdict.status).toBe('pass');
    expect(verdict.leaks).toEqual([]);
    expect(verdict.piiMatches).toEqual([]);
  });

  it('NEVER renders legal_reviewer_actor_id / audit_id (AC4 internal attribution)', () => {
    expect(html).not.toContain(TC_REVIEWER_SENTINEL);
    expect(html).not.toContain(TC_AUDIT_SENTINEL);
  });

  it('the empty-state render also leaks nothing', () => {
    const emptyHtml = renderTcHtml(buildTcRenderModel(null, [], TC_LABELS));
    expect(detectNakedPii(emptyHtml)).toEqual([]);
  });
});

// ── Story 2.9 — the /privacy public surface, in both its states ──────────────
// ⚠ What is scanned here is what the page composes ABOVE the text. The policy text itself may name the Trust's published contact,
// so it has its own check, over the real files: `tests/privacy-policy-check.test.ts`.
describe.each([
  ['before publication', {}],
  ['published', { 'v1.hi.markdown': '2027-05-01', 'v1.en.markdown': '2027-05-01' }],
])('PII scrape — Privacy Policy public render (/privacy, FR-74) — %s', (_state, effectiveByFile) => {
  const model = buildPrivacyRenderModel(effectiveByFile, 'hi', {
    versionLabel: 'संस्करण',
    effectiveLabel: 'इस तिथि से प्रभावी',
    emptyTitle: 'गोपनीयता नीति अभी प्रकाशित नहीं हुई है',
    emptyBody: 'कृपया जल्द ही फिर से देखें।',
  });
  const html = renderPrivacyHtml(model);
  const snapshot: RenderSnapshot = { surfaceId: 'privacy', viewerContext: 'public', html, fields: privacySurfaceFieldIds(model) };

  it('the field set is exactly the one the committed matrix declares', () => {
    const declared = matrix.surfaces.find((s) => s.id === 'privacy')?.fields.map((f) => f.id) ?? [];
    expect(snapshot.fields).toEqual(['privacy_body', 'privacy_effective', 'privacy_version']);
    expect([...declared].sort()).toEqual(snapshot.fields);
  });

  it('evaluateSnapshot passes: no tier leaks + no naked PII; a planted number fails it', () => {
    const verdict = evaluateSnapshot(matrix, snapshot);
    expect(verdict).toMatchObject({ status: 'pass', leaks: [], piiMatches: [] });
    expect(evaluateSnapshot(matrix, { ...snapshot, html: `${html}<p>9876543210</p>` }).status).toBe('fail');
  });
});

// ── Story 11a.1 — the /blog and /blog/[postId] public surfaces ───────────────
//
// Bringing these under the matrix is what AC3 required a render model FOR: the
// pages used to render inline from a full `select()` row, so there was no model
// to derive a field set from and no way to snapshot them honestly. Now there is.

/** A published, public-audience post carrying sentinel authoring metadata. */
const BLOG_AUTHOR_SENTINEL = '11111111-2222-4333-8444-555555555555';
const BLOG_TONE_HASH_SENTINEL = 'b'.repeat(64);

function blogRow(partial: Record<string, unknown> = {}): schema.NewsPostRow {
  return {
    postId: '0e1c0001-0000-4000-8000-000000000001',
    pariwarId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    title: 'Annual general meeting notice',
    // ⚠ No accidental 10-digit runs: the phone regex false-positives on those
    // (engine caveat CR-D1-1.16b), same discipline as the clause fixtures above.
    bodyMarkdown: 'The AGM will be held at the community hall on the first Sunday.',
    titleHi: 'वार्षिक आम बैठक सूचना',
    bodyMarkdownHi: 'एजीएम सामुदायिक हॉल में पहले रविवार को आयोजित की जाएगी।',
    audienceScope: 'public',
    audienceScopeValue: null,
    channels: ['push'],
    scheduledPublishAt: null,
    status: 'published',
    authorActorId: BLOG_AUTHOR_SENTINEL,
    reviewerActorId: '99999999-8888-4777-8666-555555555555',
    toneSignoffContentHash: BLOG_TONE_HASH_SENTINEL,
    toneSignoffReviewedAt: new Date('2026-02-01T00:00:00Z'),
    publishedAt: new Date('2026-02-02T00:00:00Z'),
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-02-02T00:00:00Z'),
    ...partial,
  } as unknown as schema.NewsPostRow;
}

describe('PII scrape — News/Blog list render (/blog, FR-74)', () => {
  const model = buildBlogListModel([blogRow()]);
  const snapshot: RenderSnapshot = {
    surfaceId: 'blog',
    viewerContext: 'public',
    fields: blogListSurfaceFieldIds(model),
  };

  it('the snapshot carries a NON-EMPTY field set', () => {
    expect(snapshot.fields?.length).toBeGreaterThan(0);
  });

  it('evaluateSnapshot passes: every rendered card field is declared and public', () => {
    const verdict = evaluateSnapshot(matrix, snapshot);
    expect(verdict.status).toBe('pass');
    expect(verdict.leaks).toEqual([]);
  });

  it('⛔ the model carries NO authoring metadata to leak in the first place (AC3)', () => {
    // The narrowed read means these are not merely unrendered — they are not
    // fetched. Asserted on the MODEL because that is what the page can reach.
    const serialized = JSON.stringify(model);
    expect(serialized).not.toContain(BLOG_AUTHOR_SENTINEL);
    expect(serialized).not.toContain(BLOG_TONE_HASH_SENTINEL);
  });
});

describe('PII scrape — News/Blog detail render (/blog/[postId], FR-74)', () => {
  const model = buildBlogPostModel(blogRow());
  const snapshot: RenderSnapshot = {
    surfaceId: 'blog-post',
    viewerContext: 'public',
    fields: blogPostSurfaceFieldIds(model),
  };

  it('the snapshot carries a NON-EMPTY field set', () => {
    expect(snapshot.fields?.length).toBeGreaterThan(0);
  });

  it('evaluateSnapshot passes: every rendered article field is declared and public', () => {
    const verdict = evaluateSnapshot(matrix, snapshot);
    expect(verdict.status).toBe('pass');
    expect(verdict.leaks).toEqual([]);
  });

  it('the rendered body copy contains no naked PII', () => {
    expect(detectNakedPii(`${model.title} ${model.bodyMarkdown} ${model.bodyMarkdownHi ?? ''}`)).toEqual([]);
  });
});

// ── AC10 REVERT-SANITY: the render-time detection routes, independently planted ──
//
// ⭐ Each control plants ITS OWN violation. Not one fixture tripping several checks:
// a shared fixture lets one route quietly stop firing while its neighbours keep the
// suite green — which is the shape of the defect this story fixes. The house
// doctrine is explicit that a gate which cannot be made to fail has no teeth.
//
// The source-provable routes (undeclared route, orphaned surface, indexing conflict,
// escalation count mismatch, unattested escalation) are controlled in
// `packages/contracts/tests/public-pages-gate.test.ts`; the parse-time routes
// (Tier-1 public without an exception, a second exception, malformed ledger,
// non-escalating entry) in `public-pages-matrix-schema.test.ts`. Together with the
// two below, every detection route in this story carries a planted control.
describe('AC10 revert-sanity — the tier-leak leg has TEETH', () => {
  it('NEGATIVE CONTROL — an UNDECLARED field id in a real snapshot fails as `unclassified`', () => {
    // Planted against the REAL committed matrix — no fixture matrix, no override.
    // This is the exact scenario D3(a) exists to catch: a field reaches the render
    // model, therefore the snapshot, and nobody classified it.
    const model = buildTcRenderModel(tcRow(), [], TC_LABELS);
    const verdict = evaluateSnapshot(matrix, {
      surfaceId: 'terms',
      viewerContext: 'public',
      fields: [...tcSurfaceFieldIds(model), 'tc_legal_reviewer_actor_id'],
    });
    expect(verdict.status).toBe('fail');
    expect(verdict.leaks).toHaveLength(1);
    expect(verdict.leaks[0]!.tier).toBe('unclassified');
    expect(verdict.leaks[0]!.field).toBe('tc_legal_reviewer_actor_id');
    expect(verdict.leaks[0]!.message).toMatch(/terms/);
  });

  it('NEGATIVE CONTROL — a field classified ABOVE the viewer ceiling fails, naming surface + field', () => {
    // Independently planted: this one reclassifies a REAL declared field to
    // `operator_restricted` in a copy of the committed matrix, then feeds the real
    // render's field set. It proves the TIER rule fires (not just the fail-closed
    // undeclared rule) using the actual field ids the page renders.
    const planted: PublicVsPrivateMatrix = {
      ...matrix,
      surfaces: matrix.surfaces.map((s) =>
        s.id !== 'terms'
          ? s
          : { ...s, fields: s.fields.map((f) => (f.id === 'tc_version' ? { ...f, tier: 'operator_restricted' as const } : f)) },
      ),
    };
    const model = buildTcRenderModel(tcRow(), [], TC_LABELS);
    const verdict = evaluateSnapshot(planted, {
      surfaceId: 'terms',
      viewerContext: 'public',
      fields: tcSurfaceFieldIds(model),
    });
    expect(verdict.status).toBe('fail');
    expect(verdict.leaks).toHaveLength(1);
    expect(verdict.leaks[0]!.tier).toBe('operator_restricted');
    expect(verdict.leaks[0]!.field).toBe('tc_version');
    expect(verdict.leaks[0]!.message).toMatch(/surface "terms" field "tc_version"/);
  });

  it('NEGATIVE CONTROL — a snapshot for a surface the matrix does not declare fails entirely', () => {
    // The Epic 11b guarantee in miniature: an 11b surface rendering before it is
    // declared does not pass quietly — every field it renders is unclassified.
    //
    // ⭐⛔ THE SUBJECT MOVED AT STORY 11b.3, AND THE MOVE IS THE CONTROL WORKING, ⛔ not a
    // maintenance chore. This case named `sahyog-vivran` while that surface was undeclared;
    // 11b.3 DECLARED it, so the id stopped being undeclared and this control would have gone
    // VACUOUS — passing for the wrong reason, because a declared surface's real fields are
    // classified. ⇒ it is re-pointed at `in-memoriam` (Story 11b.6), which the matrix header
    // still records as deliberately undeclared: *"it does not render, its field set still does
    // not exist, and the gate will FAIL until it is declared too."*
    // ⚠ THE NEXT STORY TO DECLARE A SURFACE OWES THIS CASE THE SAME CHECK. ⛔ Do not "fix" a
    // failure here by deleting the control — the field names below are deliberately the ones
    // 11b.6 would render, so the control keeps testing what it claims to test.
    // ⭐⛔ RE-PLANTED 2026-12-24 — Story 11b.6 DECLARED `in-memoriam` (its own ruling, `2026-12-24-625`), so its real
    // fields are now classified and this control would have gone vacuous. ⇒ re-pointed at `tribute-wall`, a surface ⛔ no
    // story plans to declare, with the SAME field names. The presence half below proves the declared surface now passes
    // with its own fields — and still FAILS on one it does not declare.
    const verdict = evaluateSnapshot(matrix, {
      surfaceId: 'tribute-wall',
      viewerContext: 'public',
      fields: ['deceased_member_name', 'memorial_story'],
    });
    expect(verdict.status).toBe('fail');
    expect(verdict.leaks).toHaveLength(2);
    expect(verdict.leaks.every((l) => l.tier === 'unclassified')).toBe(true);
    const declared = evaluateSnapshot(matrix, {
      surfaceId: 'in-memoriam',
      viewerContext: 'public',
      fields: ['deceased_member_name', 'district', 'death_month_year', 'workplace_name', 'designation'],
    });
    expect(declared.status).toBe('pass');
    const stray = evaluateSnapshot(matrix, { surfaceId: 'in-memoriam', viewerContext: 'public', fields: ['memorial_story'] });
    expect(stray.status).toBe('fail');
  });
});

// ── Story 11a.2 (AC8) — CR-D0-1.16b is DISCHARGED, and the discharge has teeth ──
//
// The deferred finding: a `RenderSnapshot` carrying `html` but no `fields` at
// `authenticated_member` / `operator_restricted` runs NEITHER leg — the tier-leak
// rules need a field set, and `detectNakedPii` is public-only by spec — and the
// verdict was a bare `pass`, indistinguishable from a snapshot that was actually
// checked. Its recorded trigger is THIS story.
//
// ⛔ A warning nobody reads is not a discharge. These assertions are what make the
// closure real: break the engine's warning and this block goes red.
describe('AC8 — CR-D0-1.16b: a non-public snapshot with html and no fields WARNS', () => {
  const HTML = '<article><p>Member-only content.</p></article>';

  it('authenticated_member + html + no fields → status pass, but CARRYING a warning', () => {
    const verdict = evaluateSnapshot(matrix, {
      surfaceId: 'terms',
      viewerContext: 'authenticated_member',
      html: HTML,
    });
    // Still `pass` — the behaviour is spec-correct (AC-2 limits PII detection to
    // public renders) and failing would break callers doing nothing wrong. What was
    // missing is that the verdict said nothing about having checked nothing.
    expect(verdict.status).toBe('pass');
    expect(verdict.warnings).toHaveLength(1);
    expect(verdict.warnings[0]).toMatch(/UNVERIFIED SNAPSHOT/);
    expect(verdict.warnings[0]).toMatch(/NEITHER leg ran/);
  });

  it('operator_restricted + html + no fields → the same warning (both non-public tiers)', () => {
    const verdict = evaluateSnapshot(matrix, {
      surfaceId: 'terms',
      viewerContext: 'operator_restricted',
      html: HTML,
    });
    expect(verdict.warnings.some((w) => w.startsWith('UNVERIFIED SNAPSHOT'))).toBe(true);
  });

  it('⛔ a PUBLIC snapshot with html and no fields does NOT warn — the PII leg really ran', () => {
    // The boundary of the discharge: on `public`, `detectNakedPii` DID execute, so
    // the verdict is a checked pass and a warning would be noise that trains readers
    // to ignore the channel.
    const verdict = evaluateSnapshot(matrix, {
      surfaceId: 'terms',
      viewerContext: 'public',
      html: HTML,
    });
    expect(verdict.status).toBe('pass');
    expect(verdict.warnings).toEqual([]);
  });

  it('⛔ a non-public snapshot that DOES carry fields does not warn — the leak leg ran', () => {
    const model = buildTcRenderModel(tcRow(), [], TC_LABELS);
    const verdict = evaluateSnapshot(matrix, {
      surfaceId: 'terms',
      viewerContext: 'authenticated_member',
      html: HTML,
      fields: tcSurfaceFieldIds(model),
    });
    expect(verdict.warnings.some((w) => w.startsWith('UNVERIFIED SNAPSHOT'))).toBe(false);
  });

  it('⛔ a snapshot with NEITHER html nor fields stays `no-op`, unwarned', () => {
    // no-op is honest on its own terms — it says outright that there was no render.
    const verdict = evaluateSnapshot(matrix, {
      surfaceId: 'terms',
      viewerContext: 'authenticated_member',
    });
    expect(verdict.status).toBe('no-op');
    expect(verdict.warnings).toEqual([]);
  });
});

// ── Story 11a.3 — the /members surface, and ⭐ WHAT ITS GREEN CHECK NOW ACTUALLY MEANS ──
//
// ⭐⛔ READ THIS BEFORE READING THE ASSERTIONS. The `member-directory` tier-leak leg is now
// **OPERATIVE**. ⚠ This SUPERSEDES the 11a.2 block that stood here and asserted the field set was
// EMPTY — that assertion was TRUE THEN and is ⛔ FALSE NOW. It is REPLACED, ⛔ not deleted, and the
// replacement asserts the EXACT expected set so a silently dropped field fails as loudly as a
// silently added one.
//
// ⭐ A green result below now means the flagship public surface IS being policed: `member_name`,
// `district` and `member_status` are evaluated against the committed matrix on every run, and the
// planted controls at the bottom prove a leak FAILS a run that previously passed. That is the
// discharge of `2026-08-19-136` cl.4 — the launch-blocking clause this whole epic was written
// around (Decision `2026-08-20-143`).
describe('PII scrape — Member Directory (/members, Story 11a.3)', () => {
  const model = buildMembersView(
    { page: 1, limit: 25 },
    new URLSearchParams(''),
    MEMBERS_TEST_LABELS,
    {
      items: [
        { name: 'Rajesh Kumar Sharma', district: 'Lucknow', status: 'active' },
        { name: 'Sunita Devi', district: null, status: 'waiting-period' },
      ],
      page: 1,
      limit: 25,
      total: 2,
    },
  ).model;
  /**
   * ⭐ THE RENDERED HTML, BUILT THROUGH THE PRODUCTION PATH — ⛔ not hand-written, and ⛔ not a
   * concatenation of the fields this test already knows about.
   *
   * ⚠ WHY THIS EXISTS: the `member-directory` snapshot used to carry `fields` but ⛔ NO `html`,
   * while every other surface in this file passes both and the file's own header asserts *"Every
   * snapshot below now carries BOTH `html` and `fields`"*. ⇒ on the ONE public surface that prints
   * member PII, the FR-93 naked-PII leg evaluated NOTHING, and a committed record claimed coverage
   * the flagship surface did not have.
   *
   * ⭐ It walks `visibleDirectoryColumns` + `matrixFieldOutput` — the SAME two functions
   * `members.astro` uses — so a fourth rendered value appears here automatically. A hand-maintained
   * string restating the render is what the header forbids, and it is exactly what a
   * newly-rendered field would silently escape.
   */
  const columns = visibleDirectoryColumns(
    MEMBERS_TEST_LABELS,
    (fieldId) => visibilityOf('member-directory', fieldId, 'public').visible,
  );
  const DIRECTORY_HTML = [
    '<table>',
    `<thead><tr>${columns.map((c) => `<th scope="col">${c.headerLabel}</th>`).join('')}</tr></thead>`,
    '<tbody>',
    ...model.rows.map(
      (row) =>
        `<tr>${columns
          .map((c) => {
            const { output } = matrixFieldOutput('member-directory', c.fieldId, 'public', c.valueOf(row));
            // ⛔ `null` ⇒ NOTHING — no cell, no placeholder. Mirrors the page exactly.
            return output === null ? '' : `<td><span data-field="${c.fieldId}">${output}</span></td>`;
          })
          .join('')}</tr>`,
    ),
    '</tbody></table>',
  ].join('');

  const snapshot: RenderSnapshot = {
    surfaceId: 'member-directory',
    viewerContext: 'public',
    html: DIRECTORY_HTML,
    fields: membersSurfaceFieldIds(model),
  };

  it('⭐ the snapshot field set is NON-EMPTY, and is EXACTLY the three classified fields', () => {
    // ⛔ THE ASSERTION THAT REPLACES 11a.2's `toEqual([])`. Asserting the exact set — rather than
    // merely "length > 0" — is what makes a DROPPED field fail here too.
    expect(snapshot.fields).toEqual(['district', 'member_name', 'member_status']);
  });

  it('evaluateSnapshot passes — and the pass now proves the directory IS policed', () => {
    const verdict = evaluateSnapshot(matrix, snapshot);
    expect(verdict.status).toBe('pass');
    expect(verdict.leaks).toEqual([]);
  });

  it('⭐ member_name IS rendered here, and the matrix declares it visible at public', () => {
    // ⚠ At 11a.2 this test asserted the OPPOSITE half: declared-but-not-rendered. Both halves
    // still matter — declaring a field visible is not the same as rendering it — but this story is
    // where the two finally agree, under the ruled Tier-1 public exception.
    expect(getVisibility(matrix, 'member-directory', 'member_name', 'public').visible).toBe(true);
    expect(snapshot.fields).toContain('member_name');
  });

  it('⛔ the render model carries NO field beyond the classified three', () => {
    expect(Object.keys(model).sort()).toEqual([
      'apiUnavailable',
      'hasMembers',
      'limit',
      'page',
      'pastEnd',
      'rows',
    ]);
    expect(Object.keys(model.rows[0] ?? {}).sort()).toEqual([
      'district',
      'memberName',
      'memberStatus',
    ]);
  });

  it('⛔ the rendered HTML leaks no naked PII — and the leg actually RUNS on this surface', () => {
    // ⚠ This used to scan a hand-built `${memberName} ${district} ${memberStatus}` string, which
    // the file's own header forbids ("⛔ never a hand-maintained list restating the render, which
    // would drift silently"). It now scans the SAME html the snapshot carries.
    expect(detectNakedPii(DIRECTORY_HTML)).toEqual([]);
    // ⛔ And the snapshot must genuinely carry it — a missing `html` makes the FR-93 leg evaluate
    // nothing while every assertion here still passes.
    expect(snapshot.html).toBeDefined();
    expect(snapshot.html).toContain('Rajesh Kumar Sharma');
  });

  it('⭐ NEGATIVE CONTROL — the FR-93 leg on THIS surface catches naked PII when it is there', () => {
    // ⛔ Without this, `detectNakedPii(DIRECTORY_HTML) === []` proves only that the scan ran over
    // something; it does not prove the scan can FAIL. Plant a mobile number in the same shape the
    // render would produce and require it to be caught.
    const leaky = DIRECTORY_HTML.replace(
      '</tbody>',
      '<tr><td><span data-field="member_mobile">9876543210</span></td></tr></tbody>',
    );
    expect(detectNakedPii(leaky).length).toBeGreaterThan(0);
  });

  // ── AC10 — INDEPENDENTLY PLANTED CONTROLS. ⛔ One fixture must never trip several checks. ──

  it('CONTROL 1 — an UNDECLARED field at public FAILS (and names the field)', () => {
    const verdict = evaluateSnapshot(matrix, {
      surfaceId: 'member-directory',
      viewerContext: 'public',
      fields: [...snapshot.fields!, 'member_mobile'],
    });
    expect(verdict.status).toBe('fail');
    expect(verdict.leaks).toHaveLength(1);
    expect(verdict.leaks[0]!.tier).toBe('unclassified');
    expect(verdict.leaks[0]!.field).toBe('member_mobile');
  });

  it('CONTROL 2 — ⭐ the leak fails a run that PREVIOUSLY PASSED, on the REAL field set', () => {
    // ⭐ THIS is the discharge proof AC4 asks for, and it is deliberately distinct from CONTROL 1:
    // "the set is non-empty" is not the proof — the proof is that the SAME snapshot passes, and
    // then fails once a leak is planted into it. At 11a.2 this test could not have existed at all,
    // because the set was empty and `evaluateSnapshot` evaluated nothing.
    //
    // ⚠ `member_full_name_authenticated_only` is a FABRICATED id, not a real `authenticated_member`
    // field drawn from this surface's matrix rows — deliberately, not an oversight (code-review
    // finding, 2026-08-21): `member-directory` declares NO `authenticated_member`-tier field at
    // all, because that viewer has NO VIEWER to render it to on this surface (Trap 1 — members are
    // token-bearer, there is no `apps/member-web/`). So this control and CONTROL 1 both exercise
    // the SAME half of AC4's "or" (undeclared-field rejection); the tier-ceiling half is proven
    // separately below, at CONTROL 4, using a REAL field and a REAL (simulated) tier.
    const clean = evaluateSnapshot(matrix, snapshot);
    expect(clean.status).toBe('pass');

    const leaked = evaluateSnapshot(matrix, {
      ...snapshot,
      fields: [...snapshot.fields!, 'member_full_name_authenticated_only'],
    });
    expect(leaked.status).toBe('fail');
    expect(leaked.leaks.map((l) => l.field)).toContain('member_full_name_authenticated_only');
  });

  it('CONTROL 3 — a DROPPED field is caught by the REAL derivation, not by arithmetic', () => {
    // ⛔ An INDEPENDENT control: a leg that only detects ADDITIONS would silently accept a field
    // being removed from the render while the matrix still claims it is shown.
    //
    // ⚠ WHAT THIS REPLACES. The previous body was:
    //     const dropped = snapshot.fields!.filter((f) => f !== 'member_status');
    //     expect(dropped).not.toEqual(snapshot.fields);
    //     expect(dropped).toHaveLength(2);
    // — which called ⛔ NO production symbol. It built a 2-element array from a 3-element one and
    // asserted it had 2 elements. Delete `MEMBER_DIRECTORY_ROW_FIELD_IDS`, delete `<MatrixField>`,
    // delete `member_status` from the render entirely, and it still passed. ⭐ It was presented as
    // AC10's control for a silently-dropped field and it caught nothing.
    //
    // ⭐ The real mechanism is `deriveFieldIds`, which throws in BOTH directions. A row shape that
    // has LOST a key while the mapping still declares it is a STALE MAPPING — plant that and
    // require the throw.
    const rowWithDroppedField = { memberName: 'Rajesh Kumar Sharma', district: 'Lucknow' };
    expect(() =>
      deriveFieldIds(rowWithDroppedField, MEMBER_DIRECTORY_ROW_FIELD_IDS),
    ).toThrow(/member_status|memberStatus/);

    // ⭐ And the positive half, so the control cannot pass by throwing on everything.
    expect(() =>
      deriveFieldIds(
        { memberName: 'Rajesh Kumar Sharma', district: 'Lucknow', memberStatus: 'Active' },
        MEMBER_DIRECTORY_ROW_FIELD_IDS,
      ),
    ).not.toThrow();
  });

  it('CONTROL 4 — ⭐ a REAL authenticated_member-tier field at public FAILS (AC4\'s OTHER half)', () => {
    // ⛔ Neither CONTROL 1 nor CONTROL 2 above exercises the TIER-CEILING rejection path
    // (`above_viewer_ceiling` in `getVisibility`) — both plant an id the matrix has never heard of
    // for this surface, which is the UNDECLARED path (`undeclared_field`). AC4 asks for "a tier OR
    // undeclared field" to fail; this control is the tier half, done honestly: `member-directory`
    // has no field CURRENTLY at `authenticated_member`, so this simulates the one that WAS — before
    // Decision `2026-08-19-136` escalated `member_name` from `authenticated_member` to `public`
    // (see the matrix's own `escalations` entry). If that escalation had never been ruled, would
    // this leg have caught `member_name` leaking? This proves yes, using the real field id and the
    // real matrix machinery, not a fabricated one.
    const preEscalationMatrix: PublicVsPrivateMatrix = structuredClone(matrix);
    const surface = preEscalationMatrix.surfaces.find((s) => s.id === 'member-directory');
    const nameField = surface?.fields.find((f) => f.id === 'member_name');
    if (nameField === undefined) throw new Error('fixture assumption broke: member_name row moved');
    nameField.tier = 'authenticated_member';

    const verdict = evaluateSnapshot(preEscalationMatrix, snapshot);
    expect(verdict.status).toBe('fail');
    const leak = verdict.leaks.find((l) => l.field === 'member_name');
    expect(leak?.tier).toBe('authenticated_member');
  });
});

// ⭐⛔ THE SAHYOG DRIVE TIER-LEAK LEG IS **OPERATIVE FROM THIS SURFACE'S FIRST COMMIT** — Story
// 11b.1 (AC7). ⛔ It was never armed-but-empty, deliberately: a green scan over a surface whose
// field set is empty proves NOTHING, and the green check would then actively certify an invariant
// nobody is enforcing ([[feedback_gate_scope_semantic_coverage]]).
//
// ⭐ AND THIS SURFACE IS THE ONE THAT MOST NEEDED IT: it is the SECOND field in the whole matrix to
// render Tier-1 PII at `public`, admitted only by the widening at `2026-08-24-159` cl.2 (D1(b)).
// The planted controls below are what make "the widening is enumerated, not a door" checkable at
// the RENDER layer, not just at the parser.
describe('PII scrape — Sahyog Drive (/sahyog, Story 11b.1)', () => {
  /** Labels are irrelevant to the field-set derivation; only the model's KEYS matter. */
  const SAHYOG_TEST_LABELS: SahyogLabels = {
    pageTitle: 'Sahyog Drive',
    pageIntro: 'intro',
    tableCaptionLive: 'live caption',
    tableCaptionActive: 'closed caption',
    tableCaptionArchive: 'verified caption',
    sectionLiveTitle: 'Live',
    sectionActiveTitle: 'Closed',
    sectionArchiveTitle: 'Verified',
    columnName: 'In memory of',
    columnPool: 'Drive code',
    columnLetter: 'Pool',
    columnOpen: 'Details',
    columnDistrict: 'District',
    columnDate: 'Closed on',
    columnContributions: 'Contributions confirmed',
    // ⭐ Story 11b.14 (AC2, AC3) — the LIVE meter cell's header and its two ruled lines.
  columnProgress: 'Progress',
  // ⭐ Story 11b.14 (AC7) — the RULED label. ⛔ *"Account holder"* may ⛔ NOT be used.
  columnNominee: 'Nominee Name',
  columnSummary: 'About this drive',
  indexLine: (tk: { nomineeName: string | null; familyName: string | null; districtName: string | null }) =>
    tk.nomineeName === null && tk.familyName === null ? null : `line for ${tk.nomineeName ?? tk.familyName}`,
  participationLine: (amount: number, count: number) => `₹ ${amount} and counting, by ${count} colleagues`,
  zeroLine: (familyName: string | null) =>
    familyName === null ? 'Family awaits your support.' : `Late ${familyName}'s family awaits your support.`,
  driveTargetLine: (target: number) => `Expected: ₹ ${target}`,
  columnOutcome: 'Close of cycle',
    districtUnknown: 'Not recorded',
    dateUnknown: 'Not recorded',
    // ⚠ D3 (Story 11b.12) — historical FIELD names, ruled VALUES.
    statusLive: 'Live',
    statusActive: 'Closed',
    statusArchive: 'Verified',
    emptyTitle: 'none yet',
    emptyBody: 'none yet body',
    emptyFilteredTitle: 'none match',
    emptyFilteredBody: 'none match body',
    outageTitle: 'unavailable',
    outageBody: 'temporary',
    pastEndTitle: 'end of list',
    pastEndBody: 'no more drives',
    rejectedTitle: 'bad request',
    rejectedBody: 'return to page one',
    paginationLabel: 'pages',
    previousPage: 'previous',
    nextPage: 'next',
    outcomeFullyFunded: 'The cycle closed with the support it needed.',
    outcomeUnderFunded: 'The cycle closed. The trust met its commitment.',
    outcomePartial: 'The cycle closed. Reconciliation continues.',
    contributionsCount: (n) => `${String(n)} confirmed`,
    viewDrive: 'View drive',
    driveLinkA11y: (code) => `View the full details of drive ${code}`,
  };

  const view = buildSahyogView({ page: 1, limit: 25 }, new URLSearchParams(''), SAHYOG_TEST_LABELS, {
    items: [
      {
        deceasedMemberName: 'Rajesh Kumar Sharma',
        // ⭐ Story 11b.14 (AC7) — the nominee's name, under the ruled label "Nominee Name".
        nomineeName: 'Sunita Devi Sharma',
        poolLetterCode: 'A',
        poolCanonicalIdentifier: 'P-2026-08-001',
        publicToken: 'tok-P-2026-08-001',
        status: 'closed',
        closedAt: '2026-08-01T00:00:00.000Z',
        district: 'Lucknow',
        confirmedContributionCount: 12,
        // ⭐ Story 11b.14 (AC2, AC3) — the meter's fill and the ruled money figure.
        // ⚠⛔ `null` — `2026-09-08-207` cl.1 makes the figure a LIVE-ROW datum, so a number on a
        // `closed` row is a shape the API can ⛔ no longer emit (Review finding, FOURTH pass).
        confirmedPercentage: null,
        amountRaisedInr: 1200,
        fundingOutcome: 'fully_funded',
      },
      // ⭐ AN UNCONSENTED ROW IS IN THE FIXTURE ON PURPOSE — the render must still emit the row,
      // and must emit NOTHING where the name would be. A fixture of only consented rows would let
      // a placeholder ("—", "withheld") ship without any test noticing.
      {
        deceasedMemberName: null,
        // ⭐ Story 11b.14 (AC7) — the nominee's name, under the ruled label "Nominee Name".
        nomineeName: 'Sunita Devi Sharma',
        poolLetterCode: 'B',
        poolCanonicalIdentifier: 'P-2026-08-002',
        publicToken: 'tok-P-2026-08-002',
        status: 'verified',
        closedAt: null,
        district: null,
        confirmedContributionCount: 0,
        // ⭐ Story 11b.14 (AC2, AC3) — the meter's fill and the ruled money figure.
        // ⚠⛔ `null` on a `verified` row — `2026-09-08-207` cl.1 (FOURTH pass).
        confirmedPercentage: null,
        amountRaisedInr: 0,
        fundingOutcome: 'under_funded',
      },
      // ⭐⭐ A REAL `live` ROW (Review finding, 2026-09-08) — so the render-and-scrape path actually
      // produces the live-section markup: the `aria-hidden` `sahyog__meter` bar, its
      // `--sahyog-meter-fill` style attribute, the printed `%`, the participation sentence and the
      // (absent-by-default) `sahyog__meter-target` `<p>`. Before this, the live section was
      // verified only by string-reading `sahyog.astro`. `closedAt`/`fundingOutcome` are `null`
      // (the real live shape); `driveTargetInr` is ABSENT (no `super_admin` reveal at launch).
      {
        deceasedMemberName: 'Meera Bai Yadav',
        nomineeName: 'Anil Kumar Yadav',
        poolLetterCode: 'C',
        poolCanonicalIdentifier: 'P-2026-09-003',
        publicToken: 'tok-P-2026-09-003',
        status: 'live',
        closedAt: null,
        district: 'Kanpur',
        confirmedContributionCount: 41,
        confirmedPercentage: 82,
        amountRaisedInr: 41000,
        fundingOutcome: null,
      },
    ],
    page: 1,
    limit: 25,
    total: 3,
  });
  const model = view.model;
  // ⭐ The LIVE partition, taken from the view exactly as `sahyog.astro` takes it via
  // `splitSections` — ⛔ never re-derived by comparing display strings, and ⛔ never by reading a
  // `status` the DISPLAY row does not carry (it is a wire-row field, dropped by `toDisplayRow`).
  const liveSet = new Set(view.sections.live);

  /**
   * ⭐ THE RENDERED HTML, BUILT THROUGH THE PRODUCTION PATH — ⛔ not hand-written, and ⛔ not a
   * concatenation of the fields this test already knows about. It walks `visibleSahyogColumns` +
   * `matrixFieldOutput` — the SAME two functions `sahyog.astro` uses — so a newly-rendered value
   * appears here automatically. A hand-maintained string restating the render is exactly what a
   * newly-rendered field would silently escape.
   */
  const isVisible = (fieldId: string) => visibilityOf('sahyog-drive', fieldId, 'public').visible;
  // ⚠⛔⛔ **STAGE-AWARE — ⛔ NOT a single default-`'closed'` column set** (Review finding, THIRD pass
  // 2026-09-08). ⭐ `visibleSahyogColumns(labels, isVisible)` takes `stage = 'closed'` by DEFAULT,
  // whose arm is `all.filter((c) => c.meter === undefined)` — it strips the ONLY column carrying
  // `meter`. ⇒ the `status: 'live'` row added on 2026-09-08, and the comment claiming it made this
  // builder *"produce the live-section markup"*, were rendering through the CLOSED column set: ⛔ no
  // bar, ⛔ no `--sahyog-meter-fill`, ⛔ no printed `%`, ⛔ no target `<p>` could appear under ANY
  // fixture, and `detectNakedPii` still ⛔ never scanned a live participation sentence — the one
  // live-row string that can carry the deceased member's name (`zero_line.full`).
  // ⭐ The page renders THREE sections from three column sets; this mirrors the two that differ.
  const liveColumns = visibleSahyogColumns(SAHYOG_TEST_LABELS, isVisible, 'live');
  const columns = visibleSahyogColumns(SAHYOG_TEST_LABELS, isVisible);
  const columnsFor = (row: (typeof model.rows)[number]) =>
    liveSet.has(row) ? liveColumns : columns;
  const SAHYOG_HTML = [
    '<table>',
    `<thead><tr>${columns.map((c) => `<th scope="col">${c.headerLabel}</th>`).join('')}</tr></thead>`,
    `<thead><tr>${liveColumns.map((c) => `<th scope="col">${c.headerLabel}</th>`).join('')}</tr></thead>`,
    '<tbody>',
    ...model.rows.map(
      (row) =>
        `<tr>${columnsFor(row)
          .map((c) => {
            const { output } = matrixFieldOutput('sahyog-drive', c.fieldId, 'public', c.valueOf(row) ?? '');
            // ⭐⭐ THE METER BLOCK — mirrored from `sahyog.astro`'s `<div class="sahyog__meter-row">`
            // (bar + printed `%` + लक्ष्य `<p>`), under the SAME three guards. ⛔ Without this the
            // builder emitted only `c.valueOf(row)` and the whole live-section markup escaped the
            // tier-leak scan. ⚠ Each of the three sub-elements carries its OWN matrix verdict, and
            // the target's wrapper is INSIDE its verdict (an empty wrapper is a diffable signal).
            const meter =
              c.meter !== undefined && liveSet.has(row)
                ? [
                    typeof c.meter.fillOf(row) === 'number' && isVisible(c.meter.percentFieldId)
                      ? `<div class="sahyog__meter-row"><div class="sahyog__meter" aria-hidden="true" style="--sahyog-meter-fill:${String(clampMeterFill(c.meter.fillOf(row)))}%"><span class="sahyog__meter-fill"></span></div><b class="sahyog__meter-pct">${
                          matrixFieldOutput(
                            'sahyog-drive',
                            c.meter.percentFieldId,
                            'public',
                            c.meter.percentLabelOf(row) ?? '',
                          ).output ?? ''
                        }</b></div>`
                      : '',
                    c.meter.targetOf(row) !== null && isVisible(c.meter.targetFieldId)
                      ? `<p class="sahyog__meter-target">${
                          matrixFieldOutput(
                            'sahyog-drive',
                            c.meter.targetFieldId,
                            'public',
                            c.meter.targetOf(row) ?? '',
                          ).output ?? ''
                        }</p>`
                      : '',
                  ].join('')
                : '';
            // ⭐⛔ THE `<td>` IS UNCONDITIONAL, BECAUSE THE PAGE'S IS (Review finding,
            // 2026-08-27). `sahyog.astro` renders `<td><MatrixField … value={col.valueOf(row) ??
            // ''} /></td>` — the CELL always exists and only its CONTENT disappears. This builder
            // previously emitted NO `<td>` at all for a null while claiming to "mirror the page
            // exactly", so the load-bearing `nameCells` assertion below and the placeholder scan
            // both ran against a string the page never produces — a test written to pass rather
            // than to falsify.
            // ⚠ What must stay absent for a withheld name is the `data-field` SPAN, ⛔ not the
            // cell: an empty `<td>` is structurally identical for every suppressed column and
            // carries ⛔ no per-row signal a scraper could diff.
            return output === null
              ? `<td>${meter}</td>`
              : `<td>${meter}<span data-field="${c.fieldId}">${output}</span></td>`;
          })
          .join('')}</tr>`,
    ),
    '</tbody></table>',
  ].join('');

  const snapshot: RenderSnapshot = {
    surfaceId: 'sahyog-drive',
    viewerContext: 'public',
    html: SAHYOG_HTML,
    fields: sahyogDriveSurfaceFieldIds(model),
  };

  it('⭐ the snapshot field set is NON-EMPTY, and is EXACTLY the fourteen classified fields', () => {
    // ⛔ Asserting the EXACT set — rather than "length > 0" — is what makes a DROPPED field fail
    // here too. A leg that only detects additions accepts a field vanishing from the render while
    // the matrix still claims it is shown.
    expect(snapshot.fields).toEqual([
      'close_of_cycle_framing',
      'confirmed_contribution_count',
      'deceased_member_name',
      'district',
      'drive_closed_at',
      // ⭐ Story 11b.10 — the per-row inbound link. `pii_tier: 3` (an ADDRESS, ⛔ not a person and
      // ⛔ not derived from one) ⇒ ⛔ no `tier1_public_exception` and ⛔ no allowlist entry.
      'drive_href',
      // ⭐⭐ Story 11b.14 (AC7) — the ruled Closed · Verified sentence (`pii_tier: 3`; the NAMES it
      // frames are classified under their own ids) and, below, the nominee's name itself.
      'drive_index_line',
      // ⭐⭐ Story 11b.14 — the LIVE row's meter. THREE new classified fields, ⛔ not one:
      // `drive_participation_line` (the ruled sentence, carrying the public MONEY figure),
      // `drive_progress_percentage` (⚠ a NUMBER — the BAR'S WIDTH is a disclosure, and per
      // `2026-09-07-206` cl.1 the figure ALSO renders as visible text beside the bar) and
      // `drive_target` (लक्ष्य — ⛔ absent unless a `super_admin` revealed it).
      // ⛔ All three are `pii_tier: 3`: a COLLECTION's progress, ⛔ never a person ⇒ ⛔ no
      // `tier1_public_exception` and ⛔ no `RULED_TIER1_PUBLIC_EXCEPTIONS` entry.
      'drive_participation_line',
      'drive_progress_percentage',
      'drive_status',
      'drive_target',
      // ⭐⭐ Story 11b.14 (AC7) — the ⛔ ONLY `pii_tier: 1` field this story adds, and it carries its
      // OWN Trustee ruling (`2026-09-07-205` cl.1) and its own allowlist pair. ⛔ NOT an
      // inheritance from `sahyog-vivran`'s identically-named field.
      'nominee_account_holder_name',
      'pool_canonical_identifier',
      'pool_letter_code',
    ]);
  });

  it('evaluateSnapshot passes — and the pass proves the drive index IS policed', () => {
    const verdict = evaluateSnapshot(matrix, snapshot);
    expect(verdict.status).toBe('pass');
    expect(verdict.leaks).toEqual([]);
  });

  it('⭐ deceased_member_name IS rendered, and the matrix declares it visible at public', () => {
    // ⚠ It is visible under the SECOND `tier1_public_exception` matrix-wide — the one D1(b) had to
    // widen the parser to admit. ⛔ There is no configuration in which this renders and that block
    // is absent: `matrix.ts:176-197` is biconditional.
    expect(getVisibility(matrix, 'sahyog-drive', 'deceased_member_name', 'public').visible).toBe(true);
    expect(snapshot.fields).toContain('deceased_member_name');
  });

  it('⭐⭐ THE LIVE-SECTION MARKUP IS ACTUALLY IN THE SCANNED STRING — ⛔ not merely claimed', () => {
    // ⚠⛔⛔ **THIS TEST EXISTS BECAUSE THE CLAIM WAS FALSE** (Review finding, THIRD pass 2026-09-08).
    // The 2026-09-08 pass added a `status: 'live'` fixture row and recorded that it made the
    // render-and-scrape path *"produce the live-section markup"*. ⛔ It did not: the builder called
    // `visibleSahyogColumns` with TWO arguments, defaulting `stage` to `'closed'`, whose arm filters
    // out every column carrying `meter`. ⇒ ⭐ pin the markup itself, so the claim cannot rot again.
    expect(SAHYOG_HTML).toContain('class="sahyog__meter"');
    expect(SAHYOG_HTML).toContain('aria-hidden="true"');
    // ⭐ The fill is the CLAMPED figure, and 82 is the live fixture's `confirmedPercentage`.
    expect(SAHYOG_HTML).toContain('--sahyog-meter-fill:82%');
    // ⭐ `-206` cl.1 — the figure ALSO renders as visible text beside the bar, LATIN in both locales.
    // ⚠⛔⛔ **ASSERTED AS THE `<b>`'s CONTENT — ⛔ NOT as a bare `toContain('82%')`** (Review finding,
    // FOURTH pass 2026-09-08). ⭐ Executed: `'--sahyog-meter-fill:82%'.includes('82%')` is `true`, so
    // the bare form was a **TAUTOLOGY** satisfied by the style attribute one line above; and the
    // `class="sahyog__meter-pct"` check passes over an EMPTY `<b>`, because the builder emits the
    // wrapper OUTSIDE the output. ⇒ make `percentLabelOf` return `null` and all three prior
    // assertions still passed — the one live-row string cl.1 is ABOUT was unpinned.
    expect(SAHYOG_HTML).toContain('<b class="sahyog__meter-pct">');
    expect(SAHYOG_HTML).toMatch(/<b class="sahyog__meter-pct">[^<]*\b82%/);
    // ⛔ And the wrapper is ⛔ never emitted EMPTY — an empty labelled element is the announced
    // omission the whole surface is built to avoid.
    expect(SAHYOG_HTML).not.toContain('<b class="sahyog__meter-pct"></b>');
    // ⛔⛔ AND लक्ष्य IS ABSENT — `-190` cl.7(b)/(c) STAND, `reveal_to_public` is default-OFF, and the
    // wrapper is INSIDE the matrix verdict ⇒ ⛔ NO markup at all, ⛔ not an empty diffable `<p>`.
    expect(SAHYOG_HTML).not.toContain('sahyog__meter-target');
  });

  it('⭐⛔ AN UNCONSENTED ROW RENDERS, AND ITS NAME CELL IS ABSENT — ⛔ no placeholder', () => {
    // ⭐ THE WHOLE OF AC2 AT THE RENDER LAYER. Every row is present, and the unconsented one
    // carries NO name text of any kind: no "—", no "withheld", no empty labelled span.
    // ⛔ An omission that announces itself is an ENUMERATION SIGNAL — a scraper diffing renders
    // would learn exactly which families declined.
    // ⚠ Three rows since 2026-09-08: one closed (consented), one verified (unconsented), one live
    // (consented) — the live row added so the render-and-scrape path produces the live section.
    expect(model.rows).toHaveLength(3);
    expect(SAHYOG_HTML).toContain('P-2026-08-002'); // the unconsented drive is on the page
    expect(SAHYOG_HTML).toContain('Rajesh Kumar Sharma'); // a consented one is named
    // A name cell per CONSENTED row (2); the unconsented row emits nothing at all.
    const nameCells = SAHYOG_HTML.match(/data-field="deceased_member_name"/g) ?? [];
    expect(nameCells).toHaveLength(2);
    for (const marker of ['withheld', 'Withheld', '&mdash;', 'N/A', 'Not recorded—']) {
      expect(SAHYOG_HTML).not.toContain(marker);
    }
  });

  it('⛔ the rendered HTML leaks no naked PII — and the leg actually RUNS on this surface', () => {
    expect(detectNakedPii(SAHYOG_HTML)).toEqual([]);
    expect(snapshot.html).toBeDefined();
    expect(snapshot.html).toContain('Rajesh Kumar Sharma');
  });

  it('⭐ NEGATIVE CONTROL — the FR-93 leg on THIS surface catches naked PII when it is there', () => {
    // ⛔ Without this, `detectNakedPii(SAHYOG_HTML) === []` proves only that the scan ran over
    // something; it does not prove the scan can FAIL.
    const leaky = SAHYOG_HTML.replace(
      '</tbody>',
      '<tr><td><span data-field="nominee_mobile">9876543210</span></td></tr></tbody>',
    );
    expect(detectNakedPii(leaky).length).toBeGreaterThan(0);
  });

  // ── INDEPENDENTLY PLANTED CONTROLS. ⛔ One fixture must never trip several checks. ──

  it('CONTROL 1 — an UNDECLARED field at public FAILS (and names the field)', () => {
    // ⚠ `nominee_family_identifier` is the honest choice of planted id here: it is the field AC11(a)
    // explicitly ROUTES rather than builds, and counsel's `-157` cl.3(b) third-party objection
    // binds it. If a future story renders it without declaring it, THIS is what fires.
    const verdict = evaluateSnapshot(matrix, {
      surfaceId: 'sahyog-drive',
      viewerContext: 'public',
      fields: [...snapshot.fields!, 'nominee_family_identifier'],
    });
    expect(verdict.status).toBe('fail');
    expect(verdict.leaks).toHaveLength(1);
    expect(verdict.leaks[0]!.tier).toBe('unclassified');
    expect(verdict.leaks[0]!.field).toBe('nominee_family_identifier');
  });

  it('CONTROL 2 — ⭐ the leak fails a run that PREVIOUSLY PASSED, on the REAL field set', () => {
    // ⭐ "The set is non-empty" is not the proof. The proof is that the SAME snapshot passes, and
    // then FAILS once a leak is planted into it.
    const clean = evaluateSnapshot(matrix, snapshot);
    expect(clean.status).toBe('pass');

    const leaked = evaluateSnapshot(matrix, {
      ...snapshot,
      fields: [...snapshot.fields!, 'deceased_member_mobile'],
    });
    expect(leaked.status).toBe('fail');
    expect(leaked.leaks.map((l) => l.field)).toContain('deceased_member_mobile');
  });

  it('CONTROL 3 — a DROPPED field is caught by the REAL derivation, not by arithmetic', () => {
    // ⛔ An INDEPENDENT control: a leg that only detects ADDITIONS would silently accept a field
    // being removed from the render while the matrix still claims it is shown. The real mechanism
    // is `deriveFieldIds`, which throws in BOTH directions — plant a STALE MAPPING and require it.
    const rowWithDroppedField = {
      deceasedMemberName: 'Rajesh Kumar Sharma',
      // ⭐ Story 11b.14 (AC7) — the nominee's name, under the ruled label "Nominee Name".
      poolLetterCode: 'A',
      poolCanonicalIdentifier: 'P-2026-08-001',
      // Story 11b.10 — the drive link + its a11y annotation are part of the row's real key set.
      driveHref: '/sahyog-vivran/tok-P-2026-08-001',
      driveLinkA11yLabel: 'View the full details of drive P-2026-08-001',
      driveStatus: 'Active',
      driveClosedAt: '01-08-2026',
      district: 'Lucknow',
      confirmedContributionCount: '12 confirmed',
      // ⭐ Story 11b.14 — the meter's three keys. `null` is the CLOSED-row shape and is still a
      // declared key; ⛔ what this control drops is `closeOfCycleFraming`, ⛔ not these.
      driveProgressPercentage: null,
      driveParticipationLine: null,
      driveTargetLine: null,
      nomineeName: 'Sunita Devi Sharma',
      driveIndexLine: 'line for Sunita Devi Sharma',
      // ⛔ `closeOfCycleFraming` deliberately absent.
    };
    expect(() => deriveFieldIds(rowWithDroppedField, SAHYOG_DRIVE_ROW_FIELD_IDS)).toThrow(
      /close_of_cycle_framing|closeOfCycleFraming/,
    );

    // ⭐ And the positive half, so the control cannot pass by throwing on everything.
    expect(() =>
      deriveFieldIds(
        { ...rowWithDroppedField, closeOfCycleFraming: 'ok' },
        SAHYOG_DRIVE_ROW_FIELD_IDS,
      ),
    ).not.toThrow();
  });

  it("CONTROL 4 — ⭐ a REAL authenticated_member-tier field at public FAILS (the tier half)", () => {
    // ⛔ CONTROLS 1 and 2 both plant an id the matrix has never heard of, which is the UNDECLARED
    // path. This is the TIER-CEILING path (`above_viewer_ceiling`), done honestly with a REAL field
    // and a simulated tier: if `deceased_member_name` had NOT been admitted to `public` by D1(b),
    // would this leg have caught it leaking? This proves yes.
    const preWideningMatrix: PublicVsPrivateMatrix = structuredClone(matrix);
    const surface = preWideningMatrix.surfaces.find((s) => s.id === 'sahyog-drive');
    const nameField = surface?.fields.find((f) => f.id === 'deceased_member_name');
    if (nameField === undefined) {
      throw new Error('fixture assumption broke: deceased_member_name row moved');
    }
    nameField.tier = 'authenticated_member';

    const verdict = evaluateSnapshot(preWideningMatrix, snapshot);
    expect(verdict.status).toBe('fail');
    const leak = verdict.leaks.find((l) => l.field === 'deceased_member_name');
    expect(leak?.tier).toBe('authenticated_member');
  });
});

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// Story 11b.3 — `/sahyog-vivran/[driveToken]`, the PER-CLAIM Sahyog Vivran (AC2)
// ═══════════════════════════════════════════════════════════════════════════════════════════════
//
// ⭐⭐ THE LOAD-BEARING ASSERTION IN THIS BLOCK IS AN **IDENTITY** ONE: the exact set of
// `pii_tier: 1` fields at `tier: public` is named, so a field appearing WITHOUT its ruling — and a
// field VANISHING while the matrix still claims it — both fail here as well as at the matrix parser.
//
// ⚠⛔ IT IS A COUNT FOR THE CURRENT RULINGS, ⛔ never a permanent ceiling ⛔ and never a floor.
// 11b.3 asserted **ZERO**; **11b.3a** added the four ruled nominee-bank pairs (`2026-08-28-165`
// cl.1/cl.3) ⇒ **FOUR**; **Story 11b.11** withdrew three of them plus their two Tier-3 siblings
// (`2026-09-04-190` cl.1 + `2026-09-04-191` cl.1) and kept one (`-190` cl.2) ⇒ **ONE**. **11b.3b**
// still owes the deceased member's name and the contributor's (`2026-09-02-173` / `-174`).
// ⭐ Each story moves this assertion in the commit that moves its fields.
// ⛔ Do not "fix" a failure here by bumping the number: the number moving is the signal.

const SAHYOG_VIVRAN_TEST_LABELS: SahyogVivranLabels = {
  pageTitle: 'Sahyog Vivran',
  pageIntro: 'intro',
  factsGroupLabel: 'Drive details',
  labelDeceasedMember: 'Deceased Member',
  labelDriveCode: 'Drive code',
  labelPoolLetter: 'Pool',
  labelDistrict: 'District',
  labelClosedOn: 'Closed on',
  labelContributions: 'Contributions confirmed',
  labelStatus: 'Standing',
  districtUnknown: 'Not recorded',
  // ⚠ D3 (Story 11b.12) — historical FIELD names, ruled VALUES.
  statusCollecting: 'Live',
  statusActive: 'Closed',
  statusArchive: 'Verified',
  collectingTitle: 'still collecting',
  collectingBody: 'the final outcome will appear later',
  outcomeFullyFunded: 'The cycle closed with the support it needed.',
  outcomeUnderFunded: 'The cycle closed. The trust met its commitment.',
  outcomePartial: 'The cycle closed. Reconciliation continues.',
  contributionsCount: (n) => `${String(n)} confirmed`,
  // ⚠⛔⛔ THE REAL FORMATTER, ⛔ NOT A HAND-WRITTEN FORM — CORRECTED 2026-09-15 (Task 2 unit 1 review).
  // The transcribed stub `` `₹${a.toLocaleString('en-IN')} raised` `` was wrong TWICE and hid a
  // SHIPPED defect: it dropped the house space (`currency.ts` emits `₹ 1,37,000` and calls it *"ONE
  // house form"*), and by modelling ONE ₹ it concealed that the locale key carried a SECOND literal
  // one — the page rendered `₹₹ 1,37,000 raised` in both locales while this file stayed green.
  // ⇒ ⭐ the stub now CALLS what production calls, so it cannot drift from it again. ⛔ Do ⛔ not
  // re-inline a literal form here. ⚠ The composed COPY is asserted through the real `t()` in
  // `sahyog-vivran-copy.test.ts`; this models only the FORMATTER half the page supplies.
  // ⭐⭐ AND THE INTERACTION IS STILL WORTH NAMING: Indian digit grouping is what keeps a rupee figure
  // structurally unable to look like an account number (`/\d{6,}/`). ⛔ Do ⛔ not "fix" a future trip
  // there by weakening that control — it is the leak check, and the amount is what must conform.
  amountRaised: (a: number) => `${formatCurrency(a, 'en')} raised`,
  outageTitle: 'could not load',
  outageBody: 'our side',
  // ⭐⛔ REDUCED BY STORY 11b.11 — `2026-09-04-190` cl.1 / `2026-09-04-191` cl.1 withdrew the
  // coordinates, and the seven labels that described them went with the fields. ⛔ `bankAccountLabel`
  // is a STRING, ⛔ no longer `(rank) => …`: the ordinal it announced to screen readers contradicted
  // the equality the page states in copy.
  bankTitle: 'Who receives this support',
  bankGroupLabel: 'Nominee recorded for this drive',
  bankEqualNominees: 'Both names are recorded equally. Neither is preferred.',
  bankAccountLabel: 'Recorded nominee',
  labelAccountHolder: 'Nominee Name',
  contributorsHeader: 'Confirmed contributions',
  contributorsEmpty: 'No contributor names to show right now.',
  // ⭐ `-219` cl.1+cl.3 — the placeholder for a withheld name. ⚠ A STUB: the REAL-`t()` leg
  // for this key, in BOTH locales, lives in `sahyog-vivran-copy.test.ts`
  // ([[feedback_stub_must_call_not_transcribe]] — a stub is a SECOND source for a shipped word).
  contributorUnnamed: 'A contributor',
  contributorTotal: (n: number) => `Contributors: ${String(n)}`,
  paginationLabel: 'Pages',
  paginationPrevious: 'Previous',
  paginationNext: 'Next',
};

describe('Story 11b.3 — the `sahyog-vivran` surface is DECLARED and its leak leg is OPERATIVE', () => {
  const { model } = buildSahyogVivranView(
    {
      drive: {
        poolLetterCode: 'C',
        poolCanonicalIdentifier: 'P-2026-09-003',
        driveStatus: 'verified',
        closedAt: '2026-09-01T18:45:00.000Z',
        // ⭐ Story 11b.3b (Task 2 unit 2) — a REAL name in the primary fixture, so the render path and
        // the Tier-1 leak leg are actually exercised. ⚠⛔ It is ⛔ NOT the day-one state: the publication
        // basis is fail-closed for every member, so a live drive carries `null` here. ⭐ That arm has its
        // own leg below — ⛔ a fixture that only ever carried `null` would leave the ruled render
        // unexercised, which is the vacuous-leg defect this surface names everywhere else.
        deceasedMemberName: 'Rajesh Kumar Sharma',
        district: 'Lucknow',
        confirmedContributionCount: 137,
        amountRaisedInr: 137000,
        fundingOutcome: 'fully_funded',
        // ⭐ Story 11b.3a, ⭐⛔ COLLAPSED BY STORY 11b.11. The fixture used to carry TWO accounts —
        // one FULL, one MASKED — because the wire was a `z.discriminatedUnion('masked', …)` and a
        // fixture with only one arm left the other's Tier-1 declarations unexercised. ⛔ There is no
        // discriminator any more (11b.11 **D1(b)**): both arms reduced to the nominee name and
        // became identical, so the union collapsed to one `.strict()` shape.
        // ⭐ TWO accounts are still carried deliberately — a one-element fixture would leave the
        // multi-account render path, and the equality copy that gates on it, unexercised.
        nomineeBankAccounts: [
          { accountRank: 1, accountHolderName: 'A Holder' },
          { accountRank: 2, accountHolderName: 'B Holder' },
        ],
        // ⭐ Story 11b.4a — a memorial WITH a photo on purpose, so the three memorial ids are exercised by a real value.
        // Story 11b.5a — and a family list, so the fourth memorial id is exercised by a real value too.
        familyMemorial: {
          words: ['माँ हमेशा मुस्कुराती थीं।'],
          photo: { altText: 'माँ बगीचे में' },
          kinship: [{ relation: 'son', names: ['परीक्षा-पुत्र'] }],
        },
      },
    // ⭐ Story 11b.3b (Task 3) — the contributor PAGE and the SET SIZE.
    // ⚠ SUPERSEDED HEADER, quoted ⛔ not deleted (fifth review pass, 2026-09-18 — the correction
    // below was appended beneath it and the header kept asserting the old shape): *"`total` is
    // deliberately LARGER than `items.length`: rows are omitted AFTER paging"*.
    // ⚠⛔⛔ **CORRECTED 2026-09-17 — THIS FIXTURE ENCODED A WIRE SHAPE THE API CAN ⛔ NO LONGER EMIT.**
    // ⛔ IT READ: `items: [{ name: 'Rajesh Kumar Sharma' }, { name: 'Meera Bai Yadav' }]` beside
    // `total: 3` — TWO rows for THREE contributors, which is the SUPERSEDED drop-the-row shape.
    // ⇒ ⭐ `#decision-2026-09-16-219` cl.1 KEEPS the row, so `items.length === total` and the withheld
    // row carries `name: null`. A fixture that models the old wire lets the leak scan run over a shape
    // production cannot produce.
    items: [{ name: 'Rajesh Kumar Sharma' }, { name: null }, { name: 'Meera Bai Yadav' }],
    page: 1,
    limit: 50,
    total: 3,
    },
    SAHYOG_VIVRAN_TEST_LABELS,
  );

  /**
   * ⭐ THE RENDERED HTML, BUILT THROUGH THE PRODUCTION DECISION PATH — ⛔ not hand-written and ⛔ not
   * a concatenation of the fields this test already knows about. It walks the SAME `matrixFieldOutput`
   * the page's `<MatrixField>` uses, over the SAME mapping, so a newly-rendered value appears here
   * automatically. A hand-maintained string restating the render is exactly what a newly-rendered
   * field would silently escape.
   *
   * ⚠ The `<dd>` is emitted UNCONDITIONALLY because the PAGE's is: `<MatrixField>` suppresses only the
   * inner `<span>`, so an empty `<dd>` is structurally identical for every suppressed field and
   * carries ⛔ no per-field signal a scraper could diff.
   */
  const SAHYOG_VIVRAN_HTML = [
    '<dl>',
    ...sahyogVivranSurfaceFieldIds(model).map((fieldId) => {
      // ⭐⭐ **THREE MAPPINGS SINCE STORY 11b.3b**, ⛔ no longer two: the top-level fields, the
      // per-ACCOUNT ones, and now the per-CONTRIBUTOR one — exactly as the page renders them.
      // ⛔ Looking only in the shell mapping would silently emit `''` for a nested Tier-1 field,
      // making the leak leg pass over a value it never actually saw.
      // ⚠⛔⛔ **AND THAT IS EXACTLY WHAT HAPPENED** (Review finding, 2026-09-16 second pass):
      // `sahyogVivranSurfaceFieldIds` began deriving from `SAHYOG_VIVRAN_CONTRIBUTOR_FIELD_IDS` at
      // 11b.3b, but this fixture was ⛔ never given its arm and did ⛔ not even import it. ⇒
      // `contributor_name` — the ONLY full-legal-name field that story added — missed both lookups,
      // fell to `null`, and the PII scan below ran over an EMPTY `<dd>`. ⭐ The warning one comment
      // above had been written for precisely this, and was re-committed one story later.
      // ⛔ Adding a FOURTH nested mapping without its arm here re-opens it: ⭐ keep this list in step
      // with `sahyogVivranSurfaceFieldIds`.
      const shellKey = Object.entries(SAHYOG_VIVRAN_FIELD_IDS).find(([, id]) => id === fieldId)?.[0];
      const accountKey = Object.entries(SAHYOG_VIVRAN_NOMINEE_ACCOUNT_FIELD_IDS).find(
        ([, id]) => id === fieldId,
      )?.[0];
      const contributorKey = Object.entries(SAHYOG_VIVRAN_CONTRIBUTOR_FIELD_IDS).find(
        ([, id]) => id === fieldId,
      )?.[0];
      const value =
        shellKey !== undefined
          ? (model as unknown as Record<string, string | null>)[shellKey]
          : accountKey !== undefined
            ? ((model.nomineeAccounts[0] as unknown as Record<string, string | null> | undefined)?.[
                accountKey
              ] ?? null)
            : contributorKey !== undefined
              ? ((model.contributors[0] as unknown as Record<string, string | null> | undefined)?.[
                  contributorKey
                ] ?? null)
              : null;
      const { output } = matrixFieldOutput('sahyog-vivran', fieldId, 'public', value ?? '');
      return `<dt>${fieldId}</dt><dd>${
        output === null ? '' : `<span data-field="${fieldId}">${output}</span>`
      }</dd>`;
    }),
    '</dl>',
  ].join('');

  const snapshot: RenderSnapshot = {
    surfaceId: 'sahyog-vivran',
    viewerContext: 'public',
    html: SAHYOG_VIVRAN_HTML,
    fields: sahyogVivranSurfaceFieldIds(model),
  };

  it('⭐ the snapshot field set is NON-EMPTY, and is EXACTLY the fifteen classified fields (Story 11b.5a adds the family list)', () => {
    // ⛔ The EXACT set, ⛔ not "length > 0": a leg that only detects additions accepts a field
    // vanishing from the render while the matrix still claims it is shown.
    // ⭐ TEN → SIXTEEN at Story 11b.3a: the four ruled Tier-1 nominee-bank fields plus their two
    // Tier-3 siblings (`nominee_bank_name` / `nominee_branch`, which carried NO exception and needed
    // none).
    // ⭐⛔ **SIXTEEN → ELEVEN AT STORY 11b.11 — the THIRD move of this set, and the first DOWNWARD.**
    // `2026-09-04-190` cl.1 (Trustee-ratified) withdraws `nominee_account_number`, `nominee_ifsc`,
    // `nominee_bank_name` and `nominee_branch` from `public`; `2026-09-04-191` cl.1 withdraws
    // `nominee_vpa`; `-190` cl.2 KEEPS `nominee_account_holder_name`.
    // ⚠ The per-row ids still come from a REPRESENTATIVE SHAPE, ⛔ never from `accounts[0]`, so the
    // classified set does ⛔ not shrink on a drive with no bank details — the vacuous-leg defect
    // this leg exists to avoid. ⛔ That property is UNCHANGED by the withdrawal.
    expect(snapshot.fields).toEqual([
      'amount_raised_inr',
      'close_of_cycle_framing',
      'confirmed_contribution_count',
      // ⭐ Story 11b.3b (Task 3) — `2026-09-02-174`, a confirmed contributor's FULL NAME.
      // ⚠ Derived from the ROW SHAPE, ⛔ not from this fixture's rows: a drive whose contributors
      // were ALL omitted must still DECLARE the field, or the leak leg goes vacuous on exactly the
      // drives nobody would check.
      'contributor_name',
      // ⭐ Story 11b.3b (Task 2 unit 2) — `2026-09-02-173`, the deceased member's FULL NAME.
      // ⚠ Its VALUE is `null` on every drive today (the publication basis is fail-closed), but the
      // field id is CLASSIFIED regardless: the id set describes what this surface DECLARES, ⛔ not
      // what one fixture happens to carry — the same reason the Tier-1 nominee id stays listed.
      'deceased_member_name',
      'district',
      'drive_closed_at',
      'drive_status',
      // ⭐ Story 11b.4a — the family memorial's three ids (`2026-10-23-391` item 2; `2026-10-27-411` item 6).
      // Story 11b.5a — the family list (`2026-10-31-428` item 1).
      'family_memorial_kinship',
      'family_memorial_photo',
      'family_memorial_photo_alt_text',
      'family_memorial_words',
      'nominee_account_holder_name',
      'pool_canonical_identifier',
      'pool_letter_code',
    ]);
  });

  it('the TIER-LEAK leg passes — and the pass proves the per-claim page IS policed', () => {
    // ⚠⭐ SPLIT AT STORY 11b.3a, ⛔ not weakened. This used to evaluate the FULL snapshot (fields +
    // html) and assert `status: 'pass'`. `evaluateSnapshot` folds TWO independent legs into one
    // verdict, and 11b.3a made the naked-PII leg fire on this surface FOR A REAL REASON — see the
    // test immediately below, which records it rather than hiding it behind a friendlier fixture.
    // ⇒ this leg is asserted on its own so a genuine TIER LEAK can still fail it.
    const verdict = evaluateSnapshot(matrix, { ...snapshot, html: undefined });
    expect(verdict.status).toBe('pass');
    expect(verdict.leaks).toEqual([]);
  });

  it('⭐⛔ CLOSED BY DELETION — the FR-74 AADHAAR collision is GONE with the account number', () => {
    // ══════════════════════════════════════════════════════════════════════════════════════════
    // ⭐⭐ WHAT STOOD HERE, AND WHY IT IS RECORDED RATHER THAN DELETED — Story 11b.3a's collision
    // ══════════════════════════════════════════════════════════════════════════════════════════
    // `2026-08-28-160` cl.10(a) ruled the COMPLETE nominee bank account number publishable during
    // an active drive, and `D8-default` is FAIL-OPEN (`2026-09-02-179` cl.1) ⇒ it rendered in full
    // for EVERY Pariwar until the Trust set a window. Meanwhile `detectNakedPii` treats ANY bare
    // 12-digit run on a `public` render as an **Aadhaar** number. Indian account numbers are
    // commonly 11-16 digits and **12 is a real length** (ICICI's), so it was ⛔ not a fixture
    // artefact — it fired on production HTML. TWO ruled controls, in genuine conflict.
    //
    // ⭐⭐ **`2026-09-04-190` cl.1 (Trustee-ratified) CLOSES IT BY REMOVING THE SUBJECT.** The
    // account number is no longer published at `public` in ANY state, so there is ⛔ no 12-digit run
    // for the heuristic to match. ⇒ **"Closed by [edit]"**, ⛔ never *"resolved via deferral"* —
    // the routing at `deferred-work.md` is discharged, ⛔ not merely stood down.
    //
    // ⛔⛔ AND THE DETECTOR IS STILL ⛔ NOT WEAKENED. It was ⛔ not narrowed by length, by surface or
    // by field, and this closure gives ⛔ nobody a precedent for doing so: narrowing a
    // launch-blocking FR-74 control is a **governance act**. ⚠ If any surface ever re-publishes a
    // 12-digit value at `public`, the conflict RETURNS in full and must be re-read, ⛔ not
    // rediscovered as new.
    // ⭐⭐ **ANTI-VACUITY FIRST — ⛔ a green verdict over an EMPTY `<dd>` proves ⛔ nothing** (Review
    // finding, 2026-09-16 second pass). ⚠ This scan ran for a whole story over a `contributor_name`
    // cell that was structurally empty, because the fixture resolved values through only TWO of the
    // THREE field mappings. ⇒ assert the nested Tier-1 values are ACTUALLY PRESENT in the scanned
    // HTML before believing the scan that says they are safe.
    // ⛔ Do ⛔ not soften these to `toContain(fieldId)` — the field ID is emitted by the `<dt>` even
    // when the `<dd>` is empty, which is exactly the vacuity this guards.
    expect(SAHYOG_VIVRAN_HTML).toContain('data-field="contributor_name"');
    expect(SAHYOG_VIVRAN_HTML).toContain('data-field="nominee_account_holder_name"');
    expect(SAHYOG_VIVRAN_HTML).toContain('data-field="deceased_member_name"');

    const verdict = evaluateSnapshot(matrix, snapshot);
    expect(verdict.piiMatches).toEqual([]);
    expect(verdict.leaks).toEqual([]);
    expect(verdict.status).toBe('pass');
  });

  it('⛔ and no account-number projection remains to be tested — masked OR full', () => {
    // ⚠⛔ A SIBLING TEST STOOD HERE: *"the MASKED projection does NOT trip it — last-4 is four
    // digits, not twelve"*. It rewrote the fixture HTML, swapping the full number for
    // *"Account ending in 9012"*, and asserted the collision was scoped to the UNMASKED state.
    // ⛔ It is retired because BOTH of its subjects are gone: `2026-09-04-190` cl.1 withdrew the
    // account number, and 11b.11 **D1(b)** collapsed the wire's `masked` discriminator, so there is
    // ⛔ no masked projection on this surface to compare against an unmasked one.
    // ⛔⛔ MASKING ITSELF WAS ⛔ NOT DELETED — `-190` **cl.4** RETAINS `isNomineeBankMasked`, the
    // schedule table, its permission key and EVERY ONE OF ITS OWN TESTS, which are untouched by this
    // story. ⚠ What it has is ⛔ NO PUBLIC CONSUMER. ⛔ Do ⛔ not read this retirement as masking
    // having been removed.
    // ⇒ what this asserts instead is the property that survives: the rendered HTML carries ⛔ no
    // digit run of any bank-coordinate shape at all.
    expect(SAHYOG_VIVRAN_HTML).not.toMatch(/\d{6,}/);
    expect(SAHYOG_VIVRAN_HTML).not.toContain('Account ending in');
  });

  it('⭐⭐ AC2 — the surface declares EXACTLY the ONE ruled Tier-1 field at `public`, BY NAME', () => {
    // ⭐ WAS "ZERO", asserted positively, and 11b.3 said so in terms: *"⛔ NOT a permanent ceiling —
    // 11b.3a and 11b.3b each add theirs WITH a cited ruling and each owes this assertion an update
    // in the SAME commit."* This is 11b.3a paying that price: **0 → 4**.
    //
    // ⚠⛔ READ AS `+4`, ⛔ NEVER AS A HARD-CODED `4`. **11b.3b runs in parallel** and adds TWO
    // entries of its own (the deceased member's name and the contributor's, `2026-09-02-173` /
    // `-174`). If it merges first this reads **6**, ⛔ not 4 — and a hard-coded 4 would silently
    // DELETE its two from the count, leaving the control asserting a number SMALLER than the truth,
    // which is the one direction in which this gate fails OPEN. ⛔ The value here was read from the
    // matrix at 11b.3a, when 11b.3b had not merged.
    //
    // ⛔ AND IT ASSERTS IDENTITY, ⛔ not just a count: a count-only assertion passes while a Tier-1
    // declaration silently migrates to some other field.
    //
    // ⭐⭐⛔ **AND STORY 11b.11 MOVED IT AGAIN, DOWNWARD: 4 → 1.** `2026-09-04-190` cl.1
    // (Trustee-ratified) withdraws `nominee_account_number` and `nominee_ifsc` (and the two Tier-3
    // bank siblings) from `public`; `2026-09-04-191` cl.1 withdraws `nominee_vpa`; `-190` cl.2 KEEPS
    // `nominee_account_holder_name`, re-keyed to that clause. ⚠ The `+4` reading above still holds:
    // this is `+1` from 11b.3's zero, and 11b.3b's two are still owed on top when it merges.
    // ⭐ A NARROWING needs ⛔ no new authority beyond the ruling that ordered it — this control is a
    // CEILING, and removing entries only lowers it.
    const surface = matrix.surfaces.find((s) => s.id === 'sahyog-vivran');
    expect(surface).toBeDefined();
    const tier1AtPublic = surface!.fields.filter((f) => f.pii_tier === 1 && f.tier === 'public');
    // ⚠⛔ AMENDED BY STORY 11b.3b (AC2) — the set is now **THREE**. ⛔ The prior assertion is NAMED,
    // ⛔ not deleted: it read `toEqual(['nominee_account_holder_name'])` after 11b.11 reduced the
    // four nominee-bank entries to one. ⭐ 11b.3b ADDS the two named identities the surface is for
    // (`2026-09-02-173` deceased, `-174` contributor) — each on its OWN Panel ruling, ⛔ neither an
    // inheritance from `sahyog-drive` ([[feedback_supersede_never_reinterpret]]).
    // ⚠⛔ AMENDED BY STORY 11b.4a — the set is now **SIX** (the prior assertion, three, is the one above this line's history):
    // the family memorial's words, photo and description, each on its OWN ruling (`2026-10-23-391` item 2 ×2; `2026-10-27-411`
    // item 6), ⛔ none an inheritance.
    expect(tier1AtPublic.map((f) => f.id).sort()).toEqual([
      'contributor_name',
      'deceased_member_name',
      // Story 11b.5a — the family list (`2026-10-31-428` item 1).
      'family_memorial_kinship',
      'family_memorial_photo',
      'family_memorial_photo_alt_text',
      'family_memorial_words',
      'nominee_account_holder_name',
    ]);
  });

  it('⭐⭐ STORY 11b.10 (AC5) — the Tier-1-at-`public` count is UNCHANGED on BOTH sahyog surfaces', () => {
    // ⭐ 11b.10 adds an ADDRESS (`drive_href` on `sahyog-drive`) and re-addresses the drive page. An
    // address is `pii_tier: 3` — ⛔ not a person, ⛔ not derived from one, and ⛔ not a credential for
    // the data behind it (D1) — so it needs ⛔ no `tier1_public_exception` and ⛔ no
    // `RULED_TIER1_PUBLIC_EXCEPTIONS` entry, and it must move ⛔ NEITHER surface's Tier-1 count.
    //
    // ⚠⛔ AND THIS IS THE ASSERTION THAT PASSES WHILE THE BUILD BREAKS, so it is ⛔ NOT the one that
    // matters most. `deriveFieldIds` throws in BOTH directions on an undeclared render-model key,
    // and `drive_href` is `pii_tier: 3` ⇒ this leg goes green whether or not the declaration landed.
    // ⭐ The constraint that actually bites is the undeclared-key throw (see CONTROL 3 above). Both
    // must pass; ⛔ neither substitutes for the other.
    const tier1AtPublic = (surfaceId: string): string[] => {
      const surface = matrix.surfaces.find((sf) => sf.id === surfaceId);
      expect(surface).toBeDefined();
      return surface!.fields
        .filter((f) => f.pii_tier === 1 && f.tier === 'public')
        .map((f) => f.id)
        .sort();
    };
    // ⚠⛔ AMENDED BY STORY 11b.11 — the count on `sahyog-vivran` is now **ONE** (`2026-09-04-190`
    // cl.1-2 + `2026-09-04-191` cl.1). ⭐ 11b.10's own property is UNAFFECTED and still asserted:
    // its address field moved ⛔ neither surface's Tier-1 set, and it is 11b.11 that moved this one.
    // ⚠⛔⛔ **AMENDED AGAIN BY STORY 11b.3b (AC2) — THE SET IS NOW **THREE**, and the prior assertion
    // is NAMED, ⛔ not deleted** ([[feedback_supersede_never_reinterpret]]). ⭐ The two additions are
    // the named identities the surface exists for, and each arrived the ⛔ ONLY way it may: by a
    // **Panel ruling of its own** — `2026-09-02-173` (deceased) and `-174`/`-175` (contributor).
    // ⛔⛔ ⛔ NEITHER is an inheritance from `sahyog-drive.deceased_member_name` (`2026-08-24-159`
    // cl.2): the allowlist pins (surface, field) PAIRS so a second surface needs its own authority.
    // ⭐⭐ AND 11b.10's OWN PROPERTY IS STILL ASSERTED AND STILL UNAFFECTED — `drive_href` is
    // `pii_tier: 3` and moved ⛔ neither set. ⇒ the ⛔ only thing that widened this one is a ruling.
    // ⚠⛔ AMENDED BY STORY 11b.4a — SIX (was three): the family memorial's three fields, each on its OWN ruling.
    // ⚠⛔ AMENDED BY STORY 11b.5a — SEVEN: the family list (`2026-10-31-428` item 1), on its OWN ruling.
    expect(tier1AtPublic('sahyog-vivran')).toEqual([
      'contributor_name',
      'deceased_member_name',
      // Story 11b.5a — the family list (`2026-10-31-428` item 1).
      'family_memorial_kinship',
      'family_memorial_photo',
      'family_memorial_photo_alt_text',
      'family_memorial_words',
      'nominee_account_holder_name',
    ]);
    // ⚠⛔⛔ **AMENDED BY STORY 11b.14 (AC7) — THE INDEX'S TIER-1-AT-`public` SET IS NOW **TWO**, AND
    // THE PRIOR ASSERTION IS NAMED, ⛔ NOT DELETED** ([[feedback_supersede_never_reinterpret]]). It
    // read `toEqual(['deceased_member_name'])` with *"the index's single ruled entry … ⛔ and no
    // second one"*. ⭐ There IS now a second one, and it arrived the only way it may: by a **Panel
    // ruling of its own** — `2026-09-07-205` cl.1 (Trustee-ratified 2026-09-05, DR + KB), carrying
    // the nominee's name onto this surface.
    // ⛔⛔ **IT IS ⛔ NOT AN INHERITANCE FROM `sahyog-vivran` ABOVE.** `2026-09-04-190` cl.2 ruled ONE
    // DRIVE'S PAGE; this surface is a paginated list of up to FIFTY rows, and the Panel was shown
    // that bulk-harvest property and ACCEPTED it (routing note §9.4).
    // ⭐⭐ **AND 11b.10's OWN PROPERTY IS STILL ASSERTED AND STILL UNAFFECTED** — `drive_href` moved
    // ⛔ neither surface's Tier-1 set, and 11b.14's three METER fields are all `pii_tier: 3` and
    // moved it ⛔ either. ⇒ ⭐ the ONLY thing that widened this set is a ruling that names it.
    expect(tier1AtPublic('sahyog-drive')).toEqual([
      'deceased_member_name',
      'nominee_account_holder_name',
    ]);

    // ⛔ The new field is declared, and it is declared at Tier 3 — ⛔ never at Tier 1 "to be safe",
    // which would demand a Panel ruling this story neither has nor needs.
    const driveHref = matrix.surfaces
      .find((sf) => sf.id === 'sahyog-drive')!
      .fields.find((f) => f.id === 'drive_href');
    expect(driveHref).toBeDefined();
    expect(driveHref?.tier).toBe('public');
    expect(driveHref?.pii_tier).toBe(3);
    expect(driveHref?.tier1_public_exception).toBeUndefined();
  });

  it('⭐ the ⛔ ONE survivor cites `2026-09-04-190` cl.2, and its scope names THIS surface only', () => {
    // ⚠ The parser is FAIL-CLOSED IN BOTH DIRECTIONS, so this is not a restatement: a Tier-1 field
    // at `public` WITHOUT an exception fails, and an exception on a field that is not Tier-1-at-
    // public fails too. What this adds is that the survivor is ATTRIBUTED and BOUNDED — an exception
    // block whose `scope` quietly reached another surface would parse fine.
    // ⭐⛔ **RE-KEYED AT STORY 11b.11.** Four entries cited `2026-08-28-165 cl.1`; three are
    // withdrawn (`2026-09-04-190` cl.1 + `2026-09-04-191` cl.1) and the survivor is re-keyed to
    // `2026-09-04-190 cl.2`, which is the ruling that KEEPS it. ⛔ `-165` is Trustee-ratified and is
    // ⛔ NOT edited in place — the supersession lives in `-190`/`-191`.
    const surface = matrix.surfaces.find((s) => s.id === 'sahyog-vivran');
    const withException = surface!.fields.filter((f) => f.tier1_public_exception !== undefined);
    // ⚠⛔⛔ **AMENDED BY STORY 11b.3b (AC2) — THERE ARE NOW THREE, AND THE ATTRIBUTION CHECK IS
    // PER-FIELD RATHER THAN BLANKET.** ⭐ The prior form asserted ONE id and then looped a SINGLE
    // decision id over every entry; with three rulings that loop would have had to be weakened to a
    // "some decision" check, which is exactly the dilution this leg exists to prevent. ⇒ ⭐ each pair
    // is pinned to ITS OWN decision by name ([[feedback_supersede_never_reinterpret]]).
    const RULED: Readonly<Record<string, string>> = {
      contributor_name: '2026-09-02-174',
      deceased_member_name: '2026-09-02-173',
      nominee_account_holder_name: '2026-09-04-190 cl.2',
      // ⭐ Story 11b.4a — the family memorial: the words and photo on `-391` item 2, the description on its OWN ruling.
      family_memorial_words: '2026-10-23-391 item 2',
      family_memorial_photo: '2026-10-23-391 item 2',
      family_memorial_photo_alt_text: '2026-10-27-411 item 6',
      // ⭐ Story 11b.5a — the family list on its OWN ruling (`-428` item 1, PQ1 A).
      family_memorial_kinship: '2026-10-31-428 item 1',
    };
    expect(withException.map((f) => f.id).sort()).toEqual(Object.keys(RULED).sort());
    for (const f of withException) {
      expect(f.tier1_public_exception?.decision).toBe(RULED[f.id]);
      expect(f.tier1_public_exception?.scope).toContain('sahyog-vivran');
      // ⭐ `-165` cl.2 STANDS — masking does NOT change the tier, and the scope has to SAY so: the
      // entry covers BOTH states (rendered live, and RETAINED in the dormant masked projection per
      // `2026-09-04-191` cl.2), and *"it is only last-4, so it isn't really Tier-1"* is foreclosed.
      // ⚠⛔ SCOPED TO THE NOMINEE FIELD (11b.3b): `-165` cl.2's masking reasoning is about the
      // nominee-bank projection, and ⛔ the two name entries have ⛔ nothing to do with masking. ⭐ A
      // blanket `/mask/` over all three would have forced meaningless masking prose into their scopes.
      if (f.id === 'nominee_account_holder_name') {
        expect(f.tier1_public_exception?.scope.toLowerCase()).toMatch(/mask/);
      }
    }
  });

  it('⭐ the FIVE withdrawn nominee fields are ABSENT, ⛔ not demoted (and the two NAMES are now DECLARED)', () => {
    // ⚠ The other direction of the same control.
    // ⭐⛔ **WHAT THIS TEST ASSERTED UNTIL 11b.11, kept as the record:** that `nominee_bank_name` and
    // `nominee_branch` were DECLARED, at `pii_tier: 3`, and carried ⛔ no `tier1_public_exception` —
    // they were Tier-3 PLAINTEXT (public, IFSC-derived, non-identifying), so nothing was decrypted
    // for them and an exception on either would have been an *"exception that does not except
    // anything"*. ⇒ `2026-09-04-190` cl.1 withdraws them from `public` ALTOGETHER, so the assertion
    // inverts: they must now be ABSENT from the surface.
    // ⛔⛔ ABSENT, ⛔ NOT DEMOTED TO ANOTHER TIER. A withdrawn field that lingers at some lower tier
    // is still a declaration that something renders it, and the tier-leak leg is per-surface.
    const surface = matrix.surfaces.find((s) => s.id === 'sahyog-vivran');
    for (const withdrawn of [
      'nominee_bank_name',
      'nominee_branch',
      'nominee_account_number',
      'nominee_ifsc',
      'nominee_vpa',
    ]) {
      expect(surface!.fields.some((f) => f.id === withdrawn)).toBe(false);
    }
    // ⚠⛔⛔ **AMENDED BY STORY 11b.3b (AC2) — THIS LEG INVERTS, AND THE PRIOR FORM IS KEPT AS THE
    // RECORD.** It asserted `deceased_member_name` was ABSENT, on the ground that it *"belongs to
    // 11b.3b, gated on its own Panel rulings — ⛔ not pre-added here"*. ⭐ **That gate is now
    // SATISFIED**: 11b.3b arrived with `2026-09-02-173` / `-174` and its own allowlist pairs, so the
    // fields are DECLARED — ⛔ which is the condition the old assertion was waiting for, ⛔ not a
    // breach of it. ⇒ ⭐ the leg is re-pointed at what it was really protecting: that they arrived
    // **WITH an attributed exception block**, ⛔ never as bare `public` declarations.
    for (const named of ['deceased_member_name', 'contributor_name']) {
      const f = surface!.fields.find((sf) => sf.id === named);
      expect(f).toBeDefined();
      expect(f?.pii_tier).toBe(1);
      expect(f?.tier).toBe('public');
      expect(f?.tier1_public_exception).toBeDefined();
    }
    // ⛔ And the 11b.6 (In Memoriam) fence is UNTOUCHED by this story — it keeps first-name +
    // last-initial until it has a ruling of its own. ⭐ Asserted in `public-pages-matrix-schema`.
  });

  it('⭐ every field on the surface is `public` — there is no unrenderable declaration', () => {
    const surface = matrix.surfaces.find((s) => s.id === 'sahyog-vivran');
    expect(surface!.fields.every((f) => f.tier === 'public')).toBe(true);
  });

  it('⭐ the surface declares `paginated: true` — ⭐ 11b.3b flipped it, ⛔ nothing else may', () => {
    // ⚠ A value that MUST FLIP, and the flip is not free: it also changes what `routes.ts`'s written
    // defence and the `login-wall.spec.ts` allowlist entry must claim (D11(a) recorded controls 2 and
    // 3 as structurally N/A *because* there is no `page` and no `limit`).
    // ⭐⭐ **FLIPPED 2026-09-15 — Story 11b.3b (Task 3, AC4). ⛔ THE PRIOR VALUE IS KEPT IN THIS
    // COMMENT** ([[feedback_supersede_never_reinterpret]]): it asserted `false`, and the leg was
    // written naming 11b.3b as the ⛔ ONLY story permitted to change it.
    // ⭐ **THAT STORY IS THIS ONE**, and the flip was ⛔ NOT made alone — as the paragraph above
    // required, `routes.ts`'s header, `sahyog-vivran-controls.ts` (ordinals 2 and 3, RESTORED) and
    // the `login-wall.spec.ts` allowlist entry all moved in the SAME commit and all state **SEVEN**.
    // ⛔ The leg is ⛔ NOT deleted: it still pins the value, and now it pins the one that is true.
    const surface = matrix.surfaces.find((s) => s.id === 'sahyog-vivran');
    expect(surface!.paginated).toBe(true);
    expect(surface!.cache_policy).toBe('edge_cacheable');
    expect(surface!.search_indexing_policy).toBe('noindex');
    expect(surface!.renders).toBe(true);
  });

  it('⭐ NEGATIVE CONTROL — a planted UNDECLARED field id fails as `unclassified`', () => {
    // ⚠ Without this the pass above proves nothing: a leg fed a set nobody could have broken is a
    // green check certifying an invariant nobody enforces.
    // ⚠⛔⛔ **RE-PLANTED BY STORY 11b.3b (AC9) — ⭐ THE CONTROL LOST ITS SUBJECT AND WAS ⛔ NOT
    // DELETED.** It planted `deceased_member_name`, whose bite depended on that id being UNDECLARED
    // on this surface. ⭐ 11b.3b DECLARES it (`2026-09-02-173`) ⇒ the plant would now resolve to a
    // legal field and the control would go green for the wrong reason — a negative control that can
    // no longer fail is worse than none ([[feedback_gate_scope_semantic_coverage]]).
    // ⭐ **THE NEW SUBJECT IS GENUINELY UNDECLARED AND WILL STAY SO:** `donation_id` is one of the
    // three UX-spec columns with ⛔ NO SUBSTRATE ANYWHERE — there is ⛔ no `donation_id` in
    // `packages/`, and the UX spec's canonical block records it as not buildable. ⇒ ⛔ no story is
    // going to declare it out from under this control.
    const verdict = evaluateSnapshot(matrix, {
      ...snapshot,
      fields: [...(snapshot.fields ?? []), 'donation_id'],
    });
    expect(verdict.status).toBe('fail');
    expect(verdict.leaks).toHaveLength(1);
    expect(verdict.leaks[0]!.tier).toBe('unclassified');
    expect(verdict.leaks[0]!.field).toBe('donation_id');
  });

  it('⭐ NEGATIVE CONTROL — a REAL field moved to `authenticated_member` fails (the tier half)', () => {
    // The control above plants an id the matrix never heard of (the UNDECLARED path). This is the
    // TIER-CEILING path, done honestly with a REAL field and a simulated tier.
    const planted: PublicVsPrivateMatrix = structuredClone(matrix);
    const surface = planted.surfaces.find((s) => s.id === 'sahyog-vivran');
    const field = surface?.fields.find((f) => f.id === 'confirmed_contribution_count');
    if (field === undefined) throw new Error('fixture assumption broke: the count field moved');
    field.tier = 'authenticated_member';

    const verdict = evaluateSnapshot(planted, snapshot);
    expect(verdict.status).toBe('fail');
    expect(
      verdict.leaks.find((l) => l.field === 'confirmed_contribution_count')?.tier,
    ).toBe('authenticated_member');
  });
});
