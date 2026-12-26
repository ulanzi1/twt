// Every cycle whose alert is `closed` but not yet `settled`, a page at a time — Story 7.12 (AC4, AC5). Shared by the matcher's
// recovery sweep and the settle sweep.
//
// ⭐ WHY IT PAGES INSTEAD OF CAPPING. A drive whose family never uploads another statement stays `closed` for good (DL5). Under a plain
// `LIMIT n` over the oldest cycles, n such drives would fill every run and no newer cycle would ever be reached. So one run walks
// ALL of them; the batch size is only the page size.
//
// ⚠ The cursor's `created_at` travels as TEXT. A JS `Date` holds milliseconds and the column holds microseconds, so a `Date` cursor
// sorts BEFORE the row it came from and the same page comes back for ever.
//
// DELIBERATE: this read crosses tenants. It runs on the BYPASSRLS service pool, as the close sweep's does, because one worker serves
// every Pariwar and has to find each one's closed cycles; there is no request and no person behind it. It returns ids only (alert,
// cycle, Pariwar) — no member or payment data — and each caller then does its work for one row in that row's own Pariwar scope.
// Re-examine this if: a worker is ever dedicated to one Pariwar or a group of them; the jobs process stops using a role that
// bypasses RLS; an API or any other caller acting for a person wants this scan; or a column beyond these ids is added to it.

import type pg from 'pg';

interface PageRow extends ClosedCycleRow {
  readonly created_key: string;
}

export interface ClosedCycleRow {
  readonly alert_id: string;
  readonly cycle_id: string;
  readonly pariwar_id: string;
}

export async function* pageClosedCycles(
  pool: Pick<pg.Pool, 'query'>,
  pageSize: number,
): AsyncGenerator<readonly ClosedCycleRow[], void, undefined> {
  const size = Math.max(1, pageSize);
  let createdAfter: string | null = null;
  let alertIdAfter: string | null = null;
  for (;;) {
    const page: pg.QueryResult<PageRow> = await pool.query<PageRow>(
      `SELECT alert_id, cycle_id, pariwar_id, created_at::text AS created_key
         FROM alerts
        WHERE current_state = 'closed'
          AND ($1::timestamptz IS NULL OR (created_at, alert_id) > ($1::timestamptz, $2::uuid))
        ORDER BY created_at ASC, alert_id ASC
        LIMIT $3`,
      [createdAfter, alertIdAfter, size],
    );
    if (page.rows.length > 0) yield page.rows;
    const last = page.rows.at(-1);
    if (last === undefined || page.rows.length < size) return;
    createdAfter = last.created_key;
    alertIdAfter = last.alert_id;
  }
}
