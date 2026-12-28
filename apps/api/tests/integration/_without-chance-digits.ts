// Text to search for a short secret number (Story 11b.18, `11b.18-CR-W7`).
//
// A leak test looks for a six-digit code, or the last four of a mobile, anywhere in rows and log lines. Those also hold ids, hashes, clock times
// and durations, which contain any short number by chance: a code `170338` once stood inside the log time `1798471703380`, and nothing had leaked.
// So those four, and ⛔ nothing else, are taken out first. Each pattern is a SHAPE that a leaked code, name or mobile does not have.

const CHANCE = [
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, // an id
  /\b[0-9a-f]{64}\b/gi, // a SHA-256
  /\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?/g, // an ISO time
  /(?<="time":)\d{13}\b/g, // a log line's clock time
  /(?<="responseTime":)\d+(?:\.\d+)?/g, // a log line's duration
  /(?<="short_member_id":")[0-9a-f]{8}(?=")/g, // the first eight of an id
];

export const withoutChanceDigits = (text: string): string => CHANCE.reduce((t, shape) => t.replace(shape, '·'), text);
