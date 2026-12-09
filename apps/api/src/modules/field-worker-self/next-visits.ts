// The home's next visits, GUARDED — Story 13.3c, code review D1 (BigDev, 2026-12-09: "go with option 2"; decision `2026-12-09-567`).
//
// `GET /me` is the worker's own code first. The next visits are a list they never asked for on that screen: an unguarded failure of this
// one read (a statement timeout, a lock wait, a missing grant or table after a bad deploy) used to answer 500 with NO code, and the phone —
// which only falls back to its saved copy when it is OFFLINE — showed the generic error. Now the read runs under `guardedRead`'s SAVEPOINT
// and budget, and a DATABASE failure answers `null`: `FieldWorkerSelfHome.nextVisits` is `array | null`, `null` meaning exactly "could not be
// read just now" (⛔ "none planned", which is still `[]`). The phone reads `null` as an ABSENT list — the entry only.
//
// ⭐ The budget is 2 s, not the counts' 5 s: this is one indexed `LIMIT 3` on the worker's own rows. It is PER STATEMENT and the read runs
//   two (the scope check and the read). ⚠ THE ARITHMETIC: the counts (2 × 5 s) plus this read (2 × 2 s) are 14 s of guarded budget against
//   the phone's 15 s `CALL_TIMEOUT_MS` — one second under it, with the session guard, the worker read, the code door and the COMMIT
//   unbounded on top. The REALISTIC worst case is about 7 s (each read's first statement is the trivial scope check, so only the second can
//   sit at its budget). If either budget is raised, or a third guarded read joins `/me`, re-do this sum.
// ⭐ The seam `deps.fieldWorkerNextVisitsRead` (a spec injects a read that runs a REAL failing statement on the scope transaction's client)
//   mirrors `fieldWorkerPeopleCountsRead`: a real statement timeout cannot be timed against a live DB.

import { fieldWorker } from '@twt/domain';

import { guardedRead, type GuardedClient } from './guarded-read.js';

type Read = typeof fieldWorker.nextVisitsForHome;

/** The read's own time budget (see above). */
export const NEXT_VISITS_BUDGET_MS = 2_000;

export async function nextVisitsOrNull(
  client: Parameters<Read>[0],
  input: Parameters<Read>[1],
  log: { error: (obj: object, msg: string) => void },
  read: Read = fieldWorker.nextVisitsForHome,
  budgetMs: number = NEXT_VISITS_BUDGET_MS,
): Promise<Awaited<ReturnType<Read>> | null> {
  return guardedRead(client as GuardedClient & typeof client, (c) => read(c, input), log, {
    savepoint: 'field_worker_next_visits',
    budgetMs,
    failureMessage: '[field-worker-self] the next visits failed; the home answers without them',
    name: 'nextVisitsOrNull',
  });
}
