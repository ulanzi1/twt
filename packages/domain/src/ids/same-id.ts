// Two uuids as text, compared case-insensitively. Postgres prints them lower-case; a client may ⛔. For IDS only — ⛔ ever a name
// (`nominee-name-no-comparison-fence.test.ts` keeps this shape out of every file that carries one).
export function sameId(a: string | null | undefined, b: string | null | undefined): boolean {
  if (a === null || a === undefined || b === null || b === undefined) return false;
  return a.toLowerCase() === b.toLowerCase();
}
