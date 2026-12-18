// `captureLogger()` — a logger writing to memory, for tests (Story 14.7a, DL1 A). It is `createLogger` with an
// in-memory destination, so a spec asserts on the SAME censor, serializers and mixin the server runs. It replaces
// the console spies (footgun #73 (b): an "absent" assertion needs a captured stream AND a positive control).

import { createLogger, type CreateLoggerOptions, type Logger } from './create-logger.js';
import { setProcessLogger } from './process-logger.js';

export type CapturedLine = Record<string, unknown> & { msg?: string; level: number };

export interface CapturedLogger {
  readonly logger: Logger;
  /** Each written line, as raw text. */
  raw(): string[];
  /** Each written line, parsed. */
  lines(): CapturedLine[];
  /** Lines whose `msg` contains `text`. */
  find(text: string): CapturedLine[];
  /** Everything written, joined — for "this sentinel appears nowhere" assertions. */
  text(): string;
  clear(): void;
  /** Sets this logger as the process logger; returns a function restoring the previous one. */
  install(): () => void;
}

export function captureLogger(
  options: Partial<Omit<CreateLoggerOptions, 'destination'>> = {},
): CapturedLogger {
  const chunks: string[] = [];
  const destination = {
    write(chunk: string): boolean {
      for (const line of chunk.split('\n')) if (line !== '') chunks.push(line);
      return true;
    },
  };
  const logger = createLogger({
    service: options.service ?? 'test',
    level: options.level ?? 'trace',
    ...(options.context !== undefined ? { context: options.context } : {}),
    destination,
  });
  const lines = (): CapturedLine[] => chunks.map((c) => JSON.parse(c) as CapturedLine);
  return {
    logger,
    raw: () => [...chunks],
    lines,
    find: (text) => lines().filter((l) => typeof l.msg === 'string' && l.msg.includes(text)),
    text: () => chunks.join('\n'),
    clear: () => {
      chunks.length = 0;
    },
    install: () => {
      const previous = setProcessLogger(logger);
      return () => {
        setProcessLogger(previous);
      };
    },
  };
}
