// What a published Privacy Policy file may hold — Story 2.9 (Task 3; AC 3, 5, 6; `2027-01-01-775` DL1, DL2).
//
// PURE: file names and contents in, a list of problems out (each names the file and the reason). `privacy-policy-check.test.ts` runs it over
// made-up files in both directions, and over the real folder, so the real text is checked on the day it is added.
// ⛔ It reads the top part itself, line by line, and refuses any other form. ⛔ No YAML package: Astro's reader turns an unquoted date
// into a timestamp and the `yaml` package does not, so a check through that package would pass where the page is wrong.

import { detectNakedPii } from '@twt/contracts';

import { parsePolicyFileName } from '../src/lib/privacy-render.js';

interface TopPart {
  readonly effective: string;
  readonly contacts: readonly string[];
  readonly body: string;
}

const TOP_PART_FORM = 'the top part must be exactly: ---, effective: "YYYY-MM-DD", contacts:, one or more lines   - "…", ---';

const EMAIL = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
/** An Indian mobile, a landline with its area code, or a toll-free number, once the spaces and hyphens are out. */
const PHONE = /^(?:(?:\+?91|0)?[1-9]\d{9}|1800\d{6,7})$/;

function isRealDate(iso: string): boolean {
  const d = new Date(`${iso}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(iso);
}

/** The top part and the text below it, or the reason the top part is refused. */
function readTopPart(content: string): TopPart | string {
  const lines = content.split('\n');
  const effective = /^effective: "(\d{4}-\d{2}-\d{2})"$/.exec(lines[1] ?? '')?.[1];
  if (lines[0] !== '---' || effective === undefined || lines[2] !== 'contacts:') return TOP_PART_FORM;
  if (!isRealDate(effective)) return `"${effective}" is not a date`;
  const contacts: string[] = [];
  let i = 3;
  for (; i < lines.length && lines[i] !== '---'; i += 1) {
    const contact = /^ {2}- "([^"\\]+)"$/.exec(lines[i]!)?.[1];
    if (contact === undefined) return TOP_PART_FORM;
    if (!EMAIL.test(contact) && !PHONE.test(joinDigits(contact))) return 'a contact in the top part is neither an email address nor a phone number';
    contacts.push(contact);
  }
  if (contacts.length === 0 || i === lines.length) return TOP_PART_FORM;
  return { effective, contacts, body: lines.slice(i + 1).join('\n') };
}

// ── The text ─────────────────────────────────────────────────────────────────

const LEFTOVERS: readonly (readonly [RegExp, string])[] = [
  [/\[\[/, 'a placeholder of the draft is left: [['],
  [/(?<![A-Za-z])DRAFT(?![A-Za-z])/, 'the word DRAFT is left'],
  [/^[ \t>]*(?:[-*+]|\d+[.)])[ \t]+\[[ xX]\](?=\s|$)/m, 'a tick-box line of the draft is left'],
  [/\b(?:N?FR|OQ|A[RC]|ADR)-\d+/, 'an internal code is left (such as FR-97)'],
  [/<[A-Za-z/!?]/, 'raw HTML, or a link written <…>: write a link as [text](…)'],
  // `#` alone, also inside a quote or a list; or a line of `=` under a line of text.
  [/^(?:[ \t>]|[-*+][ \t]|\d+[.)][ \t])*#(?:[ \t]|$)/m, 'a first-level heading: the page has its own, start at ##'],
  [/^.*\S.*\n {0,3}=+[ \t]*$/m, 'a first-level heading (a line of text underlined with =): the page has its own, start at ##'],
];

// `2026-11-20-468`: the published contact is ⛔ not called a Data Protection Officer. The Data Protection BOARD is another body and passes.
const OFFICER = [
  /data[\s-]+protection[\s-]+officer/i,
  /(?<![A-Za-z])DPOs?(?![A-Za-z])/,
  /ड[ेा]टा\s+(?:संरक्षण\s+अधिकार[िी]|प्रोटेक्शन\s+ऑफिसर)/,
  /डीपीओ/,
];
/** One spelling for Hindi that looks the same: without the dot below (ऑफ़िसर → ऑफिसर) and the invisible joiners. */
const plainHindi = (text: string): string => text.normalize('NFC').replace(/[\u093c\u200c\u200d]/g, '');

// ── Contact details (AC 6) ───────────────────────────────────────────────────

/** Hindi digits as Latin ones; then `(0612) 234 5678`, `98765 43210`, `98765-43210` with the digits joined. */
function joinDigits(text: string): string {
  return text
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/\((\+?\d{2,5})\)/g, '$1')
    .replace(/(?<=\d)[ \u00a0\u2010-\u2013-](?=\d)/g, '');
}

/**
 * `detectNakedPii` is made for the HTML of our own pages: it sees a landline only when the area code starts with 6 to 9 (Patna, ⛔ Delhi),
 * and passes over a number that directly follows `-`, `.` or a URL's `/`. This sees those, in digits already joined.
 */
const ANY_NUMBER = /(?<!\d)(?:(?:91|0)[1-9]|[6-9])\d{9}(?!\d)/g;

/** The number without +91 or the leading 0, so that one number is one value however it is written. */
function bareNumber(value: string): string {
  const digits = joinDigits(value).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return digits.length === 11 && digits.startsWith('0') ? digits.slice(1) : digits;
}
const contactKey = (value: string): string => (value.includes('@') ? value.toLowerCase() : bareNumber(value));

/** The contact details in a text, each once, as `contactKey` writes them. */
function contactsIn(text: string): Set<string> {
  const emails = detectNakedPii(text).filter((m) => m.type === 'email');
  // The digits of an address are ⛔ a number of their own.
  const withoutEmails = emails.reduce((rest, m) => rest.replace(m.value, ' @ '), text);
  const joined = joinDigits(withoutEmails);
  const numbers = [...detectNakedPii(withoutEmails), ...detectNakedPii(joined)].filter((m) => m.type !== 'email').map((m) => m.value);
  return new Set([...emails.map((m) => m.value), ...numbers, ...(joined.match(ANY_NUMBER) ?? [])].map(contactKey));
}

/** Enough to find it in the file, ⛔ the whole of it in a public CI log. */
const hint = (key: string): string => (key.includes('@') ? `an email address at ${key.slice(key.indexOf('@') + 1)}` : `a number ending in ${key.slice(-4)}`);

// ── The check ────────────────────────────────────────────────────────────────

/** Every problem in the folder, `<file>: <reason>`. An empty folder has none. `files`: name → content. */
export function checkPolicyFiles(files: Readonly<Record<string, string>>): string[] {
  const problems: string[] = [];
  const tops = new Map<string, TopPart>();

  for (const [name, content] of Object.entries(files)) {
    const parsed = name.includes('/') ? null : parsePolicyFileName(name);
    if (!parsed) {
      problems.push(`${name}: only v<N>.hi.markdown and v<N>.en.markdown may be in this folder`);
      continue;
    }
    const partner = `v${parsed.version}.${parsed.language === 'hi' ? 'en' : 'hi'}.markdown`;
    if (files[partner] === undefined) problems.push(`${partner}: missing, ${name} has no partner in the other language`);

    const top = readTopPart(content);
    if (typeof top === 'string') problems.push(`${name}: ${top}`);
    else tops.set(name, top);
    const body = typeof top === 'string' ? content : top.body;

    for (const [pattern, reason] of LEFTOVERS) if (pattern.test(body)) problems.push(`${name}: ${reason}`);
    if (OFFICER.some((pattern) => pattern.test(plainHindi(body)))) problems.push(`${name}: the contact is called a Data Protection Officer (\`2026-11-20-468\`)`);

    if (typeof top === 'string') continue; // refused already; without its contacts ⛔ a detail in the text can be judged
    const declared = new Set(top.contacts.map(contactKey));
    for (const key of contactsIn(body)) if (!declared.has(key)) problems.push(`${name}: ${hint(key)} is not one of the contacts at the top of the file`);
  }

  for (const [name, top] of tops) {
    if (!name.endsWith('.hi.markdown')) continue;
    const partner = name.replace('.hi.', '.en.');
    const other = tops.get(partner);
    if (!other) continue;
    if (other.effective !== top.effective) problems.push(`${name}: another date than ${partner}`);
    if ([...other.contacts].sort().join('\n') !== [...top.contacts].sort().join('\n')) problems.push(`${name}: other contacts than ${partner}`);
  }
  return problems;
}
