// Our own work on a file, in short turns — Story 7.27 (AC1, AC2; `2026-12-30-743`). It runs on the SERVER's thread: done in one piece, it answers nobody
// else until it ends, and a clock beside it counts the time in which a busy machine did something else.
//
// The work is a generator that yields wherever it may be put down: `yield` in a loop, `yield*` before a call. ⭐ Every loop over rows, words or lines of
// a stranger's file yields. ⛔ A `yield*` left out gives a generator where an answer is expected: always true, never an error.

/** Work that may be put down at each `yield`. */
export type Work<T> = Generator<void, T, void>;

/** One turn: after this long the server does its other work first. */
const TURN_MS = 15;

/** The work took longer than it may. */
export class OutOfTime extends Error {}

let line: Promise<void> = Promise.resolve();
/** The next turn. ⭐ ONE line for all the files in hand: four of them hold the server up no longer than one. It cannot fail, so nothing breaks the line. */
const nextTurn = (): Promise<void> => (line = line.then(() => new Promise<void>((resolve) => setImmediate(resolve))));

/** Do this work turn by turn. Throws {@link OutOfTime} when it is not done by `untilMs`, and whatever the work itself throws. */
export async function inTurns<T>(work: Work<T>, untilMs: number): Promise<T> {
  await nextTurn();
  let from = performance.now();
  for (;;) {
    if (Date.now() > untilMs) throw new OutOfTime();
    const step = work.next();
    if (Date.now() > untilMs) throw new OutOfTime();
    if (step.done === true) return step.value;
    if (performance.now() - from >= TURN_MS) {
      await nextTurn();
      from = performance.now();
    }
  }
}

/** The same work in one piece. ⛔ For tests only: on the server it would hold everybody up. */
export function atOnce<T>(work: Work<T>): T {
  for (;;) {
    const step = work.next();
    if (step.done === true) return step.value;
  }
}
