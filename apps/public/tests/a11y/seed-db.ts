// Story 11b.8 (Task 3.2; AC2; DL3) — the DB-backed seeds of the `a11y-axe` job: `/niyamavali`, `/terms`, `/blog`, `/blog/[postId]`.
//
// ⭐ Spawned from INSIDE the run (`axe.pw.ts`), AFTER the empty states of those four routes were scanned, and under the run's
//   own fresh random `PUBLIC_PARIWAR_ID` — so the empty states hold on any database (`:5433` is shared with every other
//   local suite) and the populated states are this run's rows only.
// ⚠ A CHILD PROCESS (`tsx tests/a11y/seed-db.ts <pariwarId>`, as `pnpm seed:tc` itself runs), ⛔ an import into the spec:
//   `@twt/domain` reaches `@twt/i18n` / `@twt/contracts`, which import JSON with no import attribute — fine under `tsx` and
//   Vite, a hard `ERR_IMPORT_ATTRIBUTE_MISSING` under Playwright's Node ESM loader. It prints ONE JSON line (`SeedResult`)
//   as the last line of its stdout; any failure exits non-zero with the reason on stderr.
// ⭐ Seeds through `@twt/domain`'s PUBLIC exports only. ⛔ Never `packages/domain/tests/**` (the relative-import lint rule bans
//   it, tests included). ⛔ Synthetic text only (AC12).
//   1. `pnpm seed:tc` (idempotent) — one placeholder clause + one PENDING T&C pinned to it; then `approveTcVersion` on that
//      T&C (a fresh reviewer id). ⚠ The approval is beyond DL3's seed list, and NEEDED: `getEffectiveTc` reads
//      `legal_review_status = 'approved'` ONLY, so a pending T&C renders `/terms`'s EMPTY state — `seed:tc`'s header claim
//      that it makes the page "render with the provisional banner" is stale, and the banner arm (`pending` /
//      `under-review`) is unreachable through the shipped read (named in `routes.ts` `UNSCANNED_STATES`).
//   2. ONE more clause, then ONE amendment of it — so `/niyamavali?clause=…` has a version history with a compare link and
//      `…&from=1&to=2` renders the CHANGED / ADDED / REMOVED diff blocks. ⚠ Beyond DL3's seed list (which names `seed:tc` and
//      the news post only): those two views are render branches of `niyamavali.astro`, and with one version there is ⛔ no
//      history to compare. A clause on a random test Pariwar in a test database — ⛔ not `SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID`
//      (AC12).
//   3. ONE published `public` news post: `createDraft` → `submitForReview` → `approve` (author ≠ approver, enforced by the
//      domain) → `publish`. Its id is the `/blog/[postId]` case parameter. The two actor ids are fresh UUIDs: `news_posts`
//      carries ⛔ no foreign key to `users` (migration 0085), so ⛔ no `users` row is needed for the domain's author ≠ approver
//      rule to hold.

import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createDb, ids, newsBlog, niyamavali, termsAndConditions, withPariwarScope } from '@twt/domain';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');

/** The seeded clause whose history and diff the populated `/niyamavali` cases render. */
export const SEEDED_CLAUSE_ID = 'niy.a11y-scan.r1';

export interface SeedResult {
  readonly clauseId: string;
  readonly postId: string;
}

/** Seed the run's Pariwar. Throws LOUDLY (with `seed:tc`'s own output) on any failure — a half-seeded run must not scan. */
async function seedPublicDb(pariwarId: string, databaseUrl: string): Promise<SeedResult> {
  const tc = spawnSync('pnpm', ['seed:tc'], {
    cwd: repoRoot,
    env: { ...process.env, DATABASE_URL: databaseUrl, PUBLIC_PARIWAR_ID: pariwarId },
    encoding: 'utf8',
  });
  if (tc.status !== 0) {
    throw new Error(`\`pnpm seed:tc\` failed (exit ${String(tc.status)}): ${tc.stderr}${tc.stdout}`.slice(0, 4000));
  }

  const pariwar = ids.pariwarId(pariwarId);
  const clauseId = ids.clauseId(SEEDED_CLAUSE_ID);
  const author = ids.userId(randomUUID());
  const approver = ids.userId(randomUUID());
  const { pool } = createDb(databaseUrl, { max: 1, logger: false });
  try {
    return await withPariwarScope(pool, pariwarId, async (tx) => {
      const pending = await termsAndConditions.latestTcVersion(tx, pariwar);
      if (pending === null) throw new Error('`pnpm seed:tc` left no T&C version for the run Pariwar');
      if (pending.legalReviewStatus !== 'approved') {
        await termsAndConditions.approveTcVersion(tx, {
          pariwarId: pariwar,
          tcVersionId: pending.tcVersionId,
          legalReviewerActorId: randomUUID(),
        });
      }

      const before = new Date(Date.now() - 60_000);
      await niyamavali.createClause(tx, {
        pariwarId: pariwar,
        clauseId,
        effectiveDate: before,
        payload: {
          title_en: 'Sample clause for the accessibility scan',
          title_hi: 'सुलभता जाँच का नमूना नियम',
          rule_code: 'A11Y_SAMPLE',
          waiting_period_days: 90,
          notice_channel: 'sms',
        },
        benefitMechanism: 'pool',
      });
      await niyamavali.amendClause(tx, {
        pariwarId: pariwar,
        clauseId,
        effectiveDate: new Date(),
        affectedMemberScope: { kind: 'all_members' },
        payload: {
          title_en: 'Sample clause for the accessibility scan',
          title_hi: 'सुलभता जाँच का नमूना नियम',
          rule_code: 'A11Y_SAMPLE',
          waiting_period_days: 120,
          grace_period_days: 15,
        },
      });

      const draft = await newsBlog.createDraft(tx, {
        pariwarId: pariwar,
        title: 'Sample announcement for the accessibility scan',
        bodyMarkdown: 'This is a made-up announcement.\n\nIt exists only so the news pages render a post.',
        titleHi: 'सुलभता जाँच के लिए नमूना सूचना',
        bodyMarkdownHi: 'यह एक बनाई हुई सूचना है।\n\nयह केवल इसलिए है कि समाचार पृष्ठ एक पोस्ट दिखाएँ।',
        audienceScope: 'public',
        channels: ['push'],
        authorActorId: author,
      });
      await newsBlog.submitForReview(tx, pariwar, draft.postId, approver);
      const now = new Date();
      await newsBlog.approve(tx, pariwar, draft.postId, approver, now);
      await newsBlog.publish(tx, pariwar, draft.postId, now);
      return { clauseId: SEEDED_CLAUSE_ID, postId: draft.postId };
    });
  } finally {
    await pool.end().catch(() => undefined);
  }
}

const [pariwarArg] = process.argv.slice(2);
const databaseUrlArg = process.env['DATABASE_URL'];
if (pariwarArg === undefined || databaseUrlArg === undefined || databaseUrlArg === '') {
  process.stderr.write('usage: DATABASE_URL=… tsx tests/a11y/seed-db.ts <pariwarId>\n');
  process.exit(2);
}
seedPublicDb(pariwarArg, databaseUrlArg).then(
  (result) => {
    process.stdout.write(`${JSON.stringify(result)}\n`);
  },
  (err: unknown) => {
    process.stderr.write(`[a11y seed-db] failed: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}\n`);
    process.exit(1);
  },
);
