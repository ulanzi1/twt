// The log context a job run carries — ADR-0050 contract 1.2 (Story 14.7a, DL3 A): "a job run carries its own
// run / job id the same way" (bound by the logger, ⛔ passed by hand). `runWithLogContext` uses ALS `run` (⛔
// `enterWith`): the context ENDS when the handler returns (TR6), so a line written after it carries none of it.

import { AsyncLocalStorage } from 'node:async_hooks';

export type LogContext = Readonly<Record<string, string | number | readonly string[] | undefined>>;

const storage = new AsyncLocalStorage<LogContext>();

/** Runs `fn` with `context` bound to every line logged inside it (nested calls extend the outer context). */
export function runWithLogContext<T>(context: LogContext, fn: () => T): T {
  const outer = storage.getStore();
  return storage.run(outer === undefined ? { ...context } : { ...outer, ...context }, fn);
}

export function currentLogContext(): LogContext | undefined {
  return storage.getStore();
}
