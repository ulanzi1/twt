// A string-aware comment stripper for the source-scan fences — MOVED here (Story 13.6) from `field-worker-identity-query-path.test.ts`
// (Story 13.3a, code review round 2), unchanged, so a second fence can use it without importing a TEST module (importing one registers
// its tests again inside the importer).

/**
 * Strip block and line comments, KEEPING strings and template literals (the SQL-string pins read them). String-aware (code review
 * round 2): the first version removed block comments with a greedy regex, so a string that merely CONTAINED an opening block-comment
 * marker (a path glob such as apps-slash-star) hid every line of code up to the next closing marker. A backslash pair is copied whole
 * (so a slash inside a regex literal never opens a comment); a single- or double-quoted string ends at its closing quote or at the end
 * of the line (a lone quote inside a regex literal cannot swallow the file); a template literal is walked with its dollar-brace parts
 * treated as code. A regex literal holding a bare double slash or an unbalanced quote is the one shape this cannot parse — none exists in
 * the scanned trees (the comparison against the old stripper found no disagreement on 1,593 files).
 */
export function stripComments(src: string): string {
  let out = '';
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i] as string;
    const d = src[i + 1];
    if (c === '\\') {
      out += c + (d ?? '');
      i += 2;
    } else if (c === '/' && d === '/') {
      while (i < n && src[i] !== '\n') i++;
    } else if (c === '/' && d === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i += 2;
    } else if (c === "'" || c === '"') {
      out += c;
      i++;
      while (i < n && src[i] !== c && src[i] !== '\n') {
        if (src[i] === '\\') {
          out += (src[i] as string) + (src[i + 1] ?? '');
          i += 2;
        } else {
          out += src[i];
          i++;
        }
      }
      if (i < n && src[i] === c) {
        out += c;
        i++;
      }
    } else if (c === '`') {
      out += c;
      i++;
      while (i < n && src[i] !== '`') {
        if (src[i] === '\\') {
          out += (src[i] as string) + (src[i + 1] ?? '');
          i += 2;
        } else if (src[i] === '$' && src[i + 1] === '{') {
          i += 2;
          const start = i;
          let depth = 1;
          while (i < n && depth > 0) {
            if (src[i] === '{') depth++;
            else if (src[i] === '}') depth--;
            if (depth > 0) i++;
          }
          out += '${' + stripComments(src.slice(start, i)) + '}';
          i++;
        } else {
          out += src[i];
          i++;
        }
      }
      if (i < n) {
        out += '`';
        i++;
      }
    } else {
      out += c;
      i++;
    }
  }
  return out;
}
