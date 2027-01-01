// news_posts accessors + workflow + audience — live-DB (Story 10.5, Task 8 / AC1–AC5, AC7).
//
// Exercises the mutable-status workflow (Decision 1): create/edit (draft-only edit-lock), the
// author≠reviewer identity rejections (submit + approve), the tone-review-gate integration at
// approve (sign-off recorded + content-bound), schedule/publish transitions, the paginated
// status-filtered list (membership-not-counts + tenant isolation), the public read, and
// resolveAudienceMemberIds (members-all = everyone who has joined, public/seam = empty).
//
// RLS-in-tests (Story 1.6): seed as the Docker superuser (RLS bypassed), then `enterAppScope`
// (SET LOCAL ROLE twt_app + scope) to exercise the accessors under tenant scope. afterEach ROLLBACK.

import { randomUUID } from 'node:crypto';

import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { isDeathReportStanding } from '../../../src/claim/index.js';
import {
  approve,
  createDraft,
  getPost,
  listPostsForPariwar,
  listPublishedPublicPosts,
  publish,
  resolveAudienceMemberIds,
  schedule,
  submitForReview,
  updateDraft,
} from '../../../src/news-blog/index.js';
import { createGeoTreeVersion, loadGeoTree } from '../../../src/geo-tree/index.js';
import {
  NewsPostAuthorReviewerError,
  NewsPostBilingualRequiredError,
  NewsPostStateError,
} from '../../../src/news-blog/errors.js';
import type { CreateDraftInput } from '../../../src/news-blog/write.js';
import { claimId as toClaimId, memberId as toMemberId, type PariwarId, type UserId } from '../../../src/ids/index.js';
import { isMemberRemoved } from '../../../src/member/moderation/removed.js';
import * as schema from '../../../src/schema/index.js';
import { hasDatabase, getTx, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppScope, seedClaim, seedMember } from '../_helpers.js';

const AUTHOR = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' as UserId;
const REVIEWER = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' as UserId;
const NOW = new Date('2026-08-01T00:00:00Z');

function draftInput(pariwarId: PariwarId, overrides: Partial<CreateDraftInput> = {}): CreateDraftInput {
  return {
    pariwarId,
    title: 'Welcome',
    bodyMarkdown: '# hello',
    titleHi: 'स्वागत',
    bodyMarkdownHi: '# नमस्ते',
    audienceScope: 'members-all',
    audienceScopeValue: null,
    channels: ['push', 'sms'],
    scheduledPublishAt: null,
    authorActorId: AUTHOR,
    ...overrides,
  };
}

describe.skipIf(!hasDatabase)('news_posts workflow + audience', () => {
  setupLiveDb();

  it('createDraft → getPost round-trips at status=draft with channels', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const created = await createDraft(tx, draftInput(PARIWAR_A));
    expect(created.status).toBe('draft');
    expect(created.channels).toEqual(['push', 'sms']);
    const loaded = await getPost(tx, PARIWAR_A, created.postId);
    expect(loaded?.postId).toBe(created.postId);
    expect(loaded?.authorActorId).toBe(AUTHOR);
  });

  it('updateDraft edits a draft but rejects editing a submitted (edit-locked) post', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const d = await createDraft(tx, draftInput(PARIWAR_A));
    const edited = await updateDraft(tx, PARIWAR_A, d.postId, { title: 'Updated' });
    expect(edited.title).toBe('Updated');

    await submitForReview(tx, PARIWAR_A, d.postId, REVIEWER);
    await expect(updateDraft(tx, PARIWAR_A, d.postId, { title: 'nope' })).rejects.toBeInstanceOf(
      NewsPostStateError,
    );
  });

  it('submitForReview: draft→submitted, records reviewer, rejects reviewer===author (403)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const d = await createDraft(tx, draftInput(PARIWAR_A));
    await expect(submitForReview(tx, PARIWAR_A, d.postId, AUTHOR)).rejects.toBeInstanceOf(
      NewsPostAuthorReviewerError,
    );
    const submitted = await submitForReview(tx, PARIWAR_A, d.postId, REVIEWER);
    expect(submitted.status).toBe('submitted');
    expect(submitted.reviewerActorId).toBe(REVIEWER);
  });

  it('submitForReview enforces bilingual copy for public/members-all (422)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const d = await createDraft(tx, draftInput(PARIWAR_A, { audienceScope: 'public', titleHi: null }));
    await expect(submitForReview(tx, PARIWAR_A, d.postId, REVIEWER)).rejects.toBeInstanceOf(
      NewsPostBilingualRequiredError,
    );
    // state scope does NOT require hi
    const s = await createDraft(
      tx,
      draftInput(PARIWAR_A, { audienceScope: 'state', audienceScopeValue: 'BR', titleHi: null, bodyMarkdownHi: null }),
    );
    const ok = await submitForReview(tx, PARIWAR_A, s.postId, REVIEWER);
    expect(ok.status).toBe('submitted');
  });

  it('submitForReview is illegal from a non-draft status (409)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const d = await createDraft(tx, draftInput(PARIWAR_A));
    await submitForReview(tx, PARIWAR_A, d.postId, REVIEWER);
    await expect(submitForReview(tx, PARIWAR_A, d.postId, REVIEWER)).rejects.toBeInstanceOf(
      NewsPostStateError,
    );
  });

  it('approve: submitted→approved, records the sign-off; rejects approver===author (403)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const d = await createDraft(tx, draftInput(PARIWAR_A));
    await submitForReview(tx, PARIWAR_A, d.postId, REVIEWER);

    await expect(approve(tx, PARIWAR_A, d.postId, AUTHOR, NOW)).rejects.toBeInstanceOf(
      NewsPostAuthorReviewerError,
    );

    const { row, signoff } = await approve(tx, PARIWAR_A, d.postId, REVIEWER, NOW);
    expect(row.status).toBe('approved');
    expect(row.toneSignoffContentHash).toMatch(/^[0-9a-f]{64}$/);
    expect(signoff.reviewedBy).toBe(REVIEWER);
    expect(signoff.resourceLocator).toBe(`news:post:${d.postId}`);
    expect(signoff.contentHash).toBe(row.toneSignoffContentHash);
  });

  it('approve is illegal on a draft (never submitted) — 409, no ToneReviewRequired leak', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const d = await createDraft(tx, draftInput(PARIWAR_A));
    await expect(approve(tx, PARIWAR_A, d.postId, REVIEWER, NOW)).rejects.toBeInstanceOf(
      NewsPostStateError,
    );
  });

  it('schedule then publish transitions set the timestamps', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const d = await createDraft(tx, draftInput(PARIWAR_A));
    await submitForReview(tx, PARIWAR_A, d.postId, REVIEWER);
    await approve(tx, PARIWAR_A, d.postId, REVIEWER, NOW);

    const at = new Date('2026-08-05T09:00:00Z');
    const scheduled = await schedule(tx, PARIWAR_A, d.postId, at, NOW);
    expect(scheduled.status).toBe('scheduled');
    expect(scheduled.scheduledPublishAt?.toISOString()).toBe(at.toISOString());

    const published = await publish(tx, PARIWAR_A, d.postId, NOW);
    expect(published.status).toBe('published');
    expect(published.publishedAt?.toISOString()).toBe(NOW.toISOString());
  });

  it('immediate publish: approved→published directly', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const d = await createDraft(tx, draftInput(PARIWAR_A));
    await submitForReview(tx, PARIWAR_A, d.postId, REVIEWER);
    await approve(tx, PARIWAR_A, d.postId, REVIEWER, NOW);
    const published = await publish(tx, PARIWAR_A, d.postId, NOW);
    expect(published.status).toBe('published');
    // re-publishing a published post is illegal
    await expect(publish(tx, PARIWAR_A, d.postId, NOW)).rejects.toBeInstanceOf(NewsPostStateError);
  });

  it('listPostsForPariwar: status filter + tenant isolation (membership, not counts)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const draft = await createDraft(tx, draftInput(PARIWAR_A, { title: 'A-draft' }));
    const toSubmit = await createDraft(tx, draftInput(PARIWAR_A, { title: 'A-submitted' }));
    await submitForReview(tx, PARIWAR_A, toSubmit.postId, REVIEWER);

    const all = await listPostsForPariwar(tx, PARIWAR_A, { limit: 100 });
    const ids = all.map((p) => p.postId);
    expect(ids).toContain(draft.postId);
    expect(ids).toContain(toSubmit.postId);

    const submittedOnly = await listPostsForPariwar(tx, PARIWAR_A, { status: 'submitted', limit: 100 });
    expect(submittedOnly.map((p) => p.postId)).toContain(toSubmit.postId);
    expect(submittedOnly.map((p) => p.postId)).not.toContain(draft.postId);

    // Tenant B sees none of A's posts.
    await enterAppScope(client, PARIWAR_B);
    const bView = await listPostsForPariwar(tx, PARIWAR_B, { limit: 100 });
    expect(bView.map((p) => p.postId)).not.toContain(draft.postId);
  });

  it('listPublishedPublicPosts returns only published public posts', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    // a published public post
    const pub = await createDraft(tx, draftInput(PARIWAR_A, { audienceScope: 'public', title: 'Public news' }));
    await submitForReview(tx, PARIWAR_A, pub.postId, REVIEWER);
    await approve(tx, PARIWAR_A, pub.postId, REVIEWER, NOW);
    await publish(tx, PARIWAR_A, pub.postId, NOW);
    // a published members-all post (should NOT appear on the public surface)
    const mem = await createDraft(tx, draftInput(PARIWAR_A, { audienceScope: 'members-all', title: 'Members news' }));
    await submitForReview(tx, PARIWAR_A, mem.postId, REVIEWER);
    await approve(tx, PARIWAR_A, mem.postId, REVIEWER, NOW);
    await publish(tx, PARIWAR_A, mem.postId, NOW);

    const publicList = await listPublishedPublicPosts(tx, PARIWAR_A, { limit: 100 });
    const ids = publicList.map((p) => p.postId);
    expect(ids).toContain(pub.postId);
    expect(ids).not.toContain(mem.postId);
  });

  it('resolveAudienceMemberIds: members-all = everyone who has joined (Story 10.31, DL4); public/seam = empty', async () => {
    const { tx, client } = getTx();
    // seed as superuser BEFORE entering scope
    const active = await seedMember(tx, PARIWAR_A, { state: 'active' });
    const grace = await seedMember(tx, PARIWAR_A, { state: 'active-in-grace' });
    const pending = await seedMember(tx, PARIWAR_A, { state: 'pending-kyc' });
    const unpaid = await seedMember(tx, PARIWAR_A, { state: 'pending-fee' });
    const lapsed = await seedMember(tx, PARIWAR_A, { state: 'lapsed-unpaid' });
    const waiting = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    const unchecked = await seedMember(tx, PARIWAR_A, { state: 'pending-valid' });
    const otherTenant = await seedMember(tx, PARIWAR_B, { state: 'active' }); // other tenant

    await enterAppScope(client, PARIWAR_A);
    const membersAll = await resolveAudienceMemberIds(tx, PARIWAR_A, 'members-all', null);
    // Assert MEMBERSHIP, not counts — the shared test DB accumulates committed member rows
    // ([[project_live_db_test_gotchas]]). The reachable states are IN; the unreachable + the
    // other tenant's member are OUT.
    expect(membersAll).toContain(active);
    expect(membersAll).toContain(grace);
    expect(membersAll).toContain(lapsed);
    expect(membersAll).toContain(waiting);
    expect(membersAll).toContain(unchecked);
    expect(membersAll).not.toContain(pending);
    expect(membersAll).not.toContain(unpaid);
    expect(membersAll).not.toContain(otherTenant);

    // `public` renders on the web; no member push. Polarity is inverted vs the BANNERS predicate,
    // and that difference is load-bearing (`banners/audience.ts:5-12`).
    expect(await resolveAudienceMemberIds(tx, PARIWAR_A, 'public', null)).toEqual([]);

    // ⚠ THE THREE `[]` PINS BELOW USED TO MEAN ONE THING. THEY NOW MEAN THREE DIFFERENT THINGS,
    // and the distinction is stated PER ASSERTION rather than once per file, because a pin that
    // encoded "no attribute exists" is NOT the same pin as one that encoded "not yet wired"
    // (Story 1.19 AC4/D8).

    // ⭐ `state` — MOVED. This is no longer "the seam returns empty": the arm RESOLVES now, and it
    // returns empty here for a CONCRETE, ASSERTED reason — this Pariwar has published NO geo tree,
    // so no district set exists to select on. ⛔ Fail-closed, never a fallback to `members-all`.
    // The positive path (a published tree, members in different districts, exactly the right ones
    // selected) is covered in `tests/integration/member-geo/news-blog-state-audience.spec.ts`.
    expect(await loadGeoTree(tx, PARIWAR_A, NOW)).toBeNull(); // the REASON, asserted not assumed
    expect(await resolveAudienceMemberIds(tx, PARIWAR_A, 'state', 'BR')).toEqual([]);

    // ⛔ `role` / `cohort` — UNCHANGED, and unchanged for a categorically different reason: there is
    // NO member `role` or `cohort` attribute at any layer, so there is nothing to resolve against.
    // No tree, no data and no future story changes these; Story 1.19 recorded them "Not addressed"
    // and minted NO successor. These pins must NOT be "fixed" alongside a geo change.
    expect(await resolveAudienceMemberIds(tx, PARIWAR_A, 'role', 'x')).toEqual([]);
    expect(await resolveAudienceMemberIds(tx, PARIWAR_A, 'cohort', 'y')).toEqual([]);
    // ⭐ And they stay empty even when a tree IS published and the member geo resolves — proving
    // the two arms are independent, not merely untested together.
    await createGeoTreeVersion(tx, {
      pariwarId: PARIWAR_A,
      nodes: [
        { dimension: 'state', value: 'BR', parent_dimension: null, parent_value: null },
        { dimension: 'district', value: 'Patna', parent_dimension: 'state', parent_value: 'BR' },
      ],
      effectiveAt: new Date('2026-01-01T00:00:00Z'),
    });
    const tree = await loadGeoTree(tx, PARIWAR_A, NOW);
    expect(tree).not.toBeNull();
    expect(await resolveAudienceMemberIds(tx, PARIWAR_A, 'role', 'x', undefined, { tree, now: NOW })).toEqual([]);
    expect(await resolveAudienceMemberIds(tx, PARIWAR_A, 'cohort', 'y', undefined, { tree, now: NOW })).toEqual([]);
  });

  it('a stale/edited body invalidates the sign-off hash comparison (content-binding)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const d = await createDraft(tx, draftInput(PARIWAR_A));
    await submitForReview(tx, PARIWAR_A, d.postId, REVIEWER);
    const { row } = await approve(tx, PARIWAR_A, d.postId, REVIEWER, NOW);
    // the recorded hash binds to the reviewed body — a different body would hash differently
    const { newsContentHash } = await import('../../../src/news-blog/write.js');
    expect(row.toneSignoffContentHash).toBe(newsContentHash(row));
    expect(row.toneSignoffContentHash).not.toBe(newsContentHash({ ...row, bodyMarkdown: 'changed' }));
  });
});

// ── Story 3.14a AC1 (a)–(e) — the `members-all` arm skips a member whose death report STANDS ─────────────────────────
//
// "A death report stands" = the claim module's ONE predicate (`claim/death-report.ts`): a claim naming the member as the
// deceased, in the SAME Pariwar, in ANY state, that ⛔ no `member_found_innocent` finding has released. Every leg asserts
// its fixture's pre-check BEFORE the resolver runs (an inert fixture cannot fail — 3.14 R2-P2) and a CONTROL member of the
// same Pariwar with no claim asserted present. Leg (d) runs as the superuser, BEFORE `enterAppScope`: production's jobs
// pool is BYPASSRLS, so the predicate's own `c.pariwar_id` binding is the ONLY tenant guard (under `twt_app`, RLS would
// hide Pariwar B's claim and the leg could not fail).

/** A raw `member_found_innocent` finding — the release (copied from `claim/death-report.spec.ts`; ⛔ exported from `src`). */
async function innocentFinding(tx: ReturnType<typeof getTx>['tx'], pariwarId: string, claimCaseId: string) {
  await tx.insert(schema.claimNomineeFindings).values({
    findingId: randomUUID() as never,
    claimCaseId: toClaimId(claimCaseId),
    pariwarId: pariwarId as never,
    kind: 'member_found_innocent',
    rank: null,
    recordedByActorId: 'investigator',
    recordedByDisplay: 'Investigator',
  });
}

describe.skipIf(!hasDatabase)('Story 3.14a — news `members-all` skips a standing death report (AC1)', { timeout: 20000 }, () => {
  setupLiveDb();

  it('AC1 a — a claim in intake_pending ⇒ the member is absent; the control is present', async () => {
    const { tx, client } = getTx();
    const reported = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    await seedClaim(tx, PARIWAR_A, { deceasedMemberId: reported, currentState: 'intake_pending' });

    await enterAppScope(client, PARIWAR_A);
    expect(await isDeathReportStanding(tx, PARIWAR_A, reported)).toBe(true);
    expect(await isDeathReportStanding(tx, PARIWAR_A, control)).toBe(false);
    const ids = await resolveAudienceMemberIds(tx, PARIWAR_A, 'members-all', null);
    expect(ids).toContain(control);
    expect(ids).not.toContain(reported);
  });

  it.each(['denied', 'closed'] as const)('AC1 b — a claim in terminal state %s ⇒ still absent', async (currentState) => {
    const { tx, client } = getTx();
    const reported = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active-in-grace' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active-in-grace' }));
    await seedClaim(tx, PARIWAR_A, { deceasedMemberId: reported, currentState });

    await enterAppScope(client, PARIWAR_A);
    expect(await isDeathReportStanding(tx, PARIWAR_A, reported)).toBe(true);
    const ids = await resolveAudienceMemberIds(tx, PARIWAR_A, 'members-all', null);
    expect(ids).toContain(control);
    expect(ids).not.toContain(reported);
  });

  it('AC1 c — a claim released by a member_found_innocent finding ⇒ present again', async () => {
    const { tx, client } = getTx();
    const released = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const claim = await seedClaim(tx, PARIWAR_A, { deceasedMemberId: released, currentState: 'denied' });
    expect(await isDeathReportStanding(tx, PARIWAR_A, released)).toBe(true); // the claim alone stands
    await innocentFinding(tx, PARIWAR_A, claim);
    expect(await isDeathReportStanding(tx, PARIWAR_A, released)).toBe(false); // …and the finding releases it

    await enterAppScope(client, PARIWAR_A);
    const ids = await resolveAudienceMemberIds(tx, PARIWAR_A, 'members-all', null);
    expect(ids).toContain(control);
    expect(ids).toContain(released);
  });

  it('AC1 d — a claim naming the member in ANOTHER Pariwar ⇒ no effect (superuser — the BYPASSRLS posture)', async () => {
    const { tx } = getTx();
    const subject = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    // `claims.deceased_member_id` has no FK, so Pariwar B's claim can name Pariwar A's member.
    await seedClaim(tx, PARIWAR_B, { deceasedMemberId: subject, currentState: 'intake_pending' });
    // ⛔ `enterAppScope` — the superuser sees B's claim, so only the predicate's Pariwar binding can keep it out.
    expect(await isDeathReportStanding(tx, PARIWAR_B, subject)).toBe(true);
    expect(await isDeathReportStanding(tx, PARIWAR_A, subject)).toBe(false);

    const ids = await resolveAudienceMemberIds(tx, PARIWAR_A, 'members-all', null);
    expect(ids).toContain(control);
    expect(ids).toContain(subject);
  });

  it('AC1 e — CONTROL: a claim naming a different member ⇒ no effect on the subject', async () => {
    const { tx, client } = getTx();
    const subject = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const named = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    await seedClaim(tx, PARIWAR_A, { deceasedMemberId: named, currentState: 'intake_pending' });

    await enterAppScope(client, PARIWAR_A);
    expect(await isDeathReportStanding(tx, PARIWAR_A, named)).toBe(true);
    expect(await isDeathReportStanding(tx, PARIWAR_A, subject)).toBe(false);
    const ids = await resolveAudienceMemberIds(tx, PARIWAR_A, 'members-all', null);
    expect(ids).toContain(subject);
    expect(ids).not.toContain(named);
  });
});

// ── Story 3.14b AC2 (a)–(d) — the `members-all` arm skips a REMOVED member (moderation status `terminated`) ───────────────
//
// "Removed" = the ONE predicate (`member/moderation/removed.ts`): the latest moderation ACTION event on the member's own stream,
// in the SAME Pariwar, is `member.moderation.terminated`. Fixtures are LEGAL raw events (suspend THEN terminate — a lone
// `terminated` is inert for the overlay; 3.14 R2-P2), seeded as the superuser BEFORE `enterAppScope`. Every leg asserts its
// pre-check (`isMemberRemoved`) BEFORE the resolver runs and a CONTROL member of the same Pariwar present. Leg (d) runs as the
// superuser throughout: production's jobs pool is BYPASSRLS, so the predicate's own `rm_e.pariwar_id` binding is the ONLY
// tenant guard (under `twt_app`, RLS would hide Pariwar B's events and the leg could not fail — #83 (b)).

/** Append moderation events to the member's own stream at the next versions, tagged `pariwarId` (superuser, in the test tx). */
async function moderate(tx: ReturnType<typeof getTx>['tx'], pariwarId: string, memberId: string, eventTypes: readonly string[]) {
  for (const eventType of eventTypes) {
    await tx.execute(sql`
      INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
      SELECT ${memberId}::uuid, ${eventType}, ${JSON.stringify({ reason_code: 'conduct' })}::jsonb,
             COALESCE(max(event_version), 0) + 1, NULL, ${pariwarId}::uuid
        FROM events_log WHERE stream_id = ${memberId}::uuid`);
  }
}
const SUSPEND = 'member.moderation.suspended';
const TERMINATE = 'member.moderation.terminated';
const RESTORE = 'member.moderation.restored';

describe.skipIf(!hasDatabase)('Story 3.14b — news `members-all` skips a REMOVED member (AC2)', { timeout: 20000 }, () => {
  setupLiveDb();

  it('AC2 a — a terminated member ⇒ absent; the control is present', async () => {
    const { tx, client } = getTx();
    const removed = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    await moderate(tx, PARIWAR_A, removed, [SUSPEND, TERMINATE]);

    await enterAppScope(client, PARIWAR_A);
    expect(await isMemberRemoved(tx, PARIWAR_A, removed)).toBe(true);
    expect(await isMemberRemoved(tx, PARIWAR_A, control)).toBe(false);
    const ids = await resolveAudienceMemberIds(tx, PARIWAR_A, 'members-all', null);
    expect(ids).toContain(control);
    expect(ids).not.toContain(removed);
  });

  it('AC2 b — a SUSPENDED member ⇒ present (the ruling\'s second half)', async () => {
    const { tx, client } = getTx();
    const suspended = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active-in-grace' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    await moderate(tx, PARIWAR_A, suspended, [SUSPEND]);

    await enterAppScope(client, PARIWAR_A);
    expect(await isMemberRemoved(tx, PARIWAR_A, suspended)).toBe(false);
    const ids = await resolveAudienceMemberIds(tx, PARIWAR_A, 'members-all', null);
    expect(ids).toContain(control);
    expect(ids).toContain(suspended);
  });

  it('AC2 c — terminated, then RESTORED ⇒ present again', async () => {
    const { tx, client } = getTx();
    const restored = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    await moderate(tx, PARIWAR_A, restored, [SUSPEND, TERMINATE]);
    expect(await isMemberRemoved(tx, PARIWAR_A, restored)).toBe(true); // removed …
    await moderate(tx, PARIWAR_A, restored, [RESTORE]);
    expect(await isMemberRemoved(tx, PARIWAR_A, restored)).toBe(false); // … and the restore ends it

    await enterAppScope(client, PARIWAR_A);
    const ids = await resolveAudienceMemberIds(tx, PARIWAR_A, 'members-all', null);
    expect(ids).toContain(control);
    expect(ids).toContain(restored);
  });

  it('AC2 d — a termination tagged ANOTHER Pariwar ⇒ no effect (superuser — the BYPASSRLS posture)', async () => {
    const { tx } = getTx();
    const subject = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    const control = toMemberId(await seedMember(tx, PARIWAR_A, { state: 'active' }));
    await moderate(tx, PARIWAR_B, subject, [SUSPEND, TERMINATE]);
    // ⛔ `enterAppScope` — the superuser sees B's events, so only the predicate's Pariwar binding can keep them out.
    expect(await isMemberRemoved(tx, PARIWAR_B, subject)).toBe(true);
    expect(await isMemberRemoved(tx, PARIWAR_A, subject)).toBe(false);

    const ids = await resolveAudienceMemberIds(tx, PARIWAR_A, 'members-all', null);
    expect(ids).toContain(control);
    expect(ids).toContain(subject);
  });
});
