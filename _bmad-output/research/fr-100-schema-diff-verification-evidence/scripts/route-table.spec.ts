// One-off AC-1(e) reproduction using the same real-app walk as partner-boundary.spec.ts.
// Run without DATABASE_URL. FR100_ROUTE_OUTPUT names a scratch output file, never product data.
import fs from 'node:fs';
import { expect, it } from 'vitest';
import { getCollectedRoutes } from '../../../../apps/api/src/route-registry.js';
import { createTestApp, teardown } from '../../../../apps/api/tests/integration/_setup.js';

it('records the real API route table and rejects FR-100 paths', async () => {
  const output = process.env['FR100_ROUTE_OUTPUT'];
  if (!output) throw new Error('Set FR100_ROUTE_OUTPUT to a scratch file path');
  if (process.env['DATABASE_URL']) throw new Error('Run with env -u DATABASE_URL; route collection needs no DB');
  const t = await createTestApp();
  try {
    await t.app.ready();
    const routes = getCollectedRoutes(t.app)
      .map((route) => `${route.method.toUpperCase()} ${route.url}`)
      .sort();
    const matches = routes.filter((route) => /payout.?destination/i.test(route));
    fs.writeFileSync(output, [
      `# getCollectedRoutes(createTestApp().app): ${routes.length} routes; matches /payout.?destination/i: ${JSON.stringify(matches)}`,
      ...routes,
      '',
    ].join('\n'));
    expect(routes.length).toBeGreaterThan(0);
    expect(matches).toEqual([]);
  } finally {
    await teardown(t);
  }
});
