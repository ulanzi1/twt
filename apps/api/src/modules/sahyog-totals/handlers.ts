// Per-Pariwar SAHYOG TOTALS admin handler — Story 11b.7 (Task 5; AC7; DL7, DL8).
//
// A thin handler over `pool.readPariwarSahyogTotals`. Every rule — the coverage gate, the live set,
// the reversal rule, the one multiplication helper — is owned by the domain module and is ⛔ NOT
// re-implemented here (⛔ no multiplication in `apps/api`).
//
// ⭐ DL8 — `asOf` is captured ONCE, from the DATABASE clock (`readDbNow`), ⛔ never a JS `new Date()`:
// confirmations are stamped by DB `now()`, so an app clock lagging it would drop a just-committed
// confirmation. A live query per request — ⛔ no cache, ⛔ no projection.
//
// ⭐ DL7 — ⛔ no handler-level audit line and ⛔ no `events_log` append (the drive-target GET
// precedent): the figures are non-personal counts. ⚠ The route CHAIN's inherited lines remain, as on
// every scoped admin route (`scope.change` from scope resolution; `authz.denied` on a 403).

import type { PariwarSahyogTotalsResponse } from '@twt/contracts';
import { ids, pool as poolDomain, type Db } from '@twt/domain';
import type { FastifyRequest } from 'fastify';

/** DL4 A — the reused key (Story 9.8's pariwar-dimension review key). */
const READ_KEY = 'reconciliation.review';

/** Read the scope-resolved tx, or throw (the route chain guarantees it is present). */
function scopeCtx(request: FastifyRequest): { tx: Db; pariwarIdStr: string } {
  const scopeTx = request.scopeTx;
  if (!scopeTx || !request.requestContext.actorId) {
    throw new Error('[sahyog-totals] handler ran without session + scope-resolution');
  }
  return { tx: scopeTx.tx, pariwarIdStr: scopeTx.pariwarId };
}

export function createSahyogTotalsHandlers() {
  return {
    READ_KEY,

    /** GET the Pariwar's Sahyog totals as of the DB clock. */
    async getTotals(request: FastifyRequest): Promise<PariwarSahyogTotalsResponse> {
      const { tx, pariwarIdStr } = scopeCtx(request);
      const asOf = await poolDomain.readDbNow(tx);
      const totals = await poolDomain.readPariwarSahyogTotals(tx, ids.pariwarId(pariwarIdStr), asOf);
      return {
        asOf: totals.asOf.toISOString(),
        drives: totals.drives,
        liveDrives: totals.liveDrives,
        contributions:
          totals.contributions.kind === 'counted'
            ? {
                kind: 'counted',
                membersWithConfirmed: totals.contributions.membersWithConfirmed,
                confirmedAmountInr: totals.contributions.confirmedAmountInr,
              }
            : { kind: 'unavailable' },
      };
    },
  };
}
