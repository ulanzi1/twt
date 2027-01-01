// What a published Privacy Policy file may hold — Story 2.9 (Task 3; AC 3, 5, 6; `2027-01-01-775` DL1, DL2).
//
// PURE: file names and contents in, a list of problems out (each names the file and the reason). `privacy-policy-check.test.ts` runs it over
// made-up files in both directions, and over the real folder, so the real text is checked on the day it is added.
// ⛔ It reads the top part itself, line by line, and refuses any other form. ⛔ No YAML package: Astro's reader turns an unquoted date
// into a timestamp and the `yaml` package does not, so a check through that package would pass where the page is wrong.
// The TEXT is judged as the page SHOWS it, through Astro's own markdown renderer (code review): `**98765** 43210`, `98765\-43210`,
// `&#64;` and a heading underlined inside a quote read one way in the file and another on the page.

import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { detectNakedPii } from '@twt/contracts';

import { parsePolicyFileName } from '../src/lib/privacy-render.js';

interface TopPart {
  readonly effective: string;
  readonly contacts: readonly string[];
  readonly body: string;
}

const TOP_PART_FORM = 'the top part must be exactly: ---, effective: "YYYY-MM-DD", contacts:, one or more lines   - "…", ---';

const EMAIL = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
/** An Indian mobile, a landline with its area code, or a `1800` / `1860` number, once the spaces, brackets, hyphens and stops are out. */
const PHONE = /^(?:\+?(?:91)?0?[1-9]\d{9}|18[06]0\d{6,7})$/;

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
    const digits = latinDigits(contact).replace(/[\s()./\u2010-\u2015-]/g, '');
    if (!EMAIL.test(contact) && !PHONE.test(digits)) return 'a contact in the top part is neither an email address nor a phone number';
    contacts.push(contact);
  }
  if (contacts.length === 0 || i === lines.length) return TOP_PART_FORM;
  return { effective, contacts, body: lines.slice(i + 1).join('\n') };
}

// ── The page ─────────────────────────────────────────────────────────────────

const renderer = createMarkdownProcessor();

/** A block of the page ends here. ⛔ white space: a number does not run on from one paragraph or table cell into the next. */
const BREAK = ' ¶ ';
const BLOCK_TAG = /<\/?(?:p|h[1-6]|li|ul|ol|table|thead|tbody|tr|th|td|blockquote|pre|hr|section|div)\b[^>]*>/g;
const NAMED: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };

const decode = (text: string): string =>
  text.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(amp|lt|gt|quot|apos|nbsp));/gi, (_, hex: string, dec: string, name: string) =>
    name ? NAMED[name.toLowerCase()]! : String.fromCodePoint(hex ? parseInt(hex, 16) : Number(dec)),
  );

interface Page {
  readonly html: string;
  /** What is read on the page. */
  readonly shown: string;
  /** What is read out, or shown on hover: a link's title, a picture's words. */
  readonly spoken: string;
  /** Where the links lead. */
  readonly linked: string;
}

/** As a browser and a reader take it: characters that show nothing are gone, and a run of spaces and line ends is one space. */
const asSeen = (text: string): string => text.replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, '').replace(/[ \t\r\n\f]+/g, ' ');
const address = (href: string): string => {
  try {
    return decodeURIComponent(href);
  } catch {
    return href; // a lone `%`
  }
};

async function pageOf(body: string): Promise<Page> {
  const html = (await (await renderer).render(body)).code;
  const attributes = (names: RegExp): string[] => [...html.matchAll(names)].map((m) => decode(m[1]!));
  return {
    html,
    shown: asSeen(decode(html.replace(BLOCK_TAG, BREAK).replace(/<br\s*\/?>/g, ' ').replace(/<[^>]*>/g, ''))),
    spoken: asSeen(attributes(/\s(?:title|alt)="([^"]*)"/g).join(BREAK)),
    linked: asSeen(attributes(/\s(?:href|src)="([^"]*)"/g).map(address).join(BREAK)),
  };
}

// ── The text ─────────────────────────────────────────────────────────────────

/** Read in the file AND on the page: `FR\-97` is an internal code only on the page. */
const LEFTOVERS: readonly (readonly [RegExp, string])[] = [
  [/\[\[/, 'a placeholder of the draft is left: [['],
  [/(?<![A-Za-z])DRAFT(?![A-Za-z])/, 'the word DRAFT is left'],
  [/\b(?:N?FR|OQ|A[RC]|ADR)-\d+/, 'an internal code is left (such as FR-97)'],
];
/** A tick-box as written in the file; `- - [ ]` is one only on the page. */
const TICK_IN_FILE = /^[ \t>]*(?:[-*+]|\d+[.)])[ \t]+\[[ xX]\](?=\s|$)/m;
const TICK_ON_PAGE = /<input[^>]*type="checkbox"/;
/** Read in the file only: the page no longer shows it as it was written. */
const RAW_HTML = /<[A-Za-z/!?]/;
/** What the renderer made of the file. */
const ON_THE_PAGE: readonly (readonly [RegExp, string])[] = [
  [/<h1[\s>]/, 'a first-level heading: the page has its own, start at ##'],
  [/<section data-footnotes/, 'a footnote: it puts an English heading on the page; write the note in the text'],
  [/<pre[\s>]/, 'an indented or fenced block: it becomes a code box that scrolls sideways; take the indent out'],
];

// `2026-11-20-468`: the published contact is ⛔ not called a Data Protection Officer. The Data Protection BOARD is another body and passes.
// Judged on the page, where a heading and the paragraph under it are two blocks. ⛔ An em dash is not a gap: it parts two phrases.
const GAP = String.raw`[\s\u2010\u2011\u2013-]+`;
const OFFICER = [
  new RegExp(`data${GAP}protection${GAP}officer`, 'i'),
  /(?<![A-Za-z])(?:DPOs?|D\.\s?P\.\s?O\.?)(?![A-Za-z])/,
  new RegExp(`ड[ेा]टा${GAP}(?:संरक्षण|सुरक्षा|प्रोटेक्शन)${GAP}(?:पदाधिकार[िी]|अधिकार[िी]|ऑफ[िी]सर)`),
  /डीपीओ|(?<![\u0900-\u0963\u0971-\u097f])डी\.?\s?पी\.?\s?ओ(?![\u0900-\u0963\u0971-\u097f])/,
];
/** One spelling for Hindi that looks the same: without the dot below (ऑफ़िसर → ऑफिसर). */
const plainHindi = (text: string): string => text.normalize('NFC').replace(/\u093c/g, '');
/** ⛔ An address is not a title: `DPO@…` in capitals is the declared address, not the words. */
const ADDRESS = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const callsAnOfficer = (text: string): boolean => {
  const words = plainHindi(text.replace(ADDRESS, BREAK));
  return OFFICER.some((pattern) => pattern.test(words));
};

/** The Hindi file is in Hindi: more Devanagari letters than Latin ones, addresses and links aside. */
const mostlyHindi = (shown: string): boolean => {
  const words = shown.replace(ADDRESS, ' ').replace(/https?:\/\/\S+/g, ' ');
  return (words.match(/[\u0904-\u0939\u0958-\u0961]/g)?.length ?? 0) > (words.match(/[A-Za-z]/g)?.length ?? 0);
};

// ── Contact details (AC 6) ───────────────────────────────────────────────────

const latinDigits = (text: string): string => text.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966));

/** `(0612) 234 5678`, `98765 43210`, `98765-43210` with the digits joined, for `detectNakedPii` (Task 3.2). */
function joinDigits(text: string): string {
  return latinDigits(text)
    .replace(/\((\+?\d{2,5})\)/g, '$1')
    .replace(/(?<=\d)[ \u00a0\u2010-\u2013-](?=\d)/g, '');
}

/**
 * `detectNakedPii` is made for the HTML of our own pages: it sees a landline only when the area code starts with 6 to 9 (Patna, ⛔ Delhi),
 * and passes over a number that directly follows `-`, `.` or a URL's `/`. This sees those, in digits already joined.
 */
const ANY_NUMBER = /(?<!\d)(?:(?:91|0)[1-9]|[6-9])\d{9}(?!\d)/g;

/** What may stand between two digits of one number: spaces, dashes, brackets, a stop or a slash. ⛔ A comma: ₹1,00,000. */
const DIGIT_GAP = String.raw`[\s()./\u2010-\u2015\u2212-]{0,5}`;
/**
 * On the page, ANY ten or more digits with only those between them is a number that has to be declared (code review, BigDev).
 * ⛔ No guessing which groups make a phone number: every guess left a way of writing one out. The cost: harmless numbering in a
 * row (`9.1 9.2 9.3 9.4 9.5`, `8/2027/12345`) is refused too, and is reworded (a phone number is declared).
 */
const LONG_RUN = new RegExp(String.raw`\d(?:${DIGIT_GAP}\d){9,}`, 'g');
/** The stops and slashes of a web address part no number (`…/2025/267650.pdf`); a mobile written in one piece inside one is still seen by `ANY_NUMBER`. */
const WEB_ADDRESS = /(?:https?:\/\/|www\.)\S+/g;
/** One declared number (its bare digits), however it is written, with or without +91 or 0. */
const declaredNumber = (bare: string): RegExp =>
  new RegExp(String.raw`(?<!\d)(?:\+?9${DIGIT_GAP}1${DIGIT_GAP}(?:0${DIGIT_GAP})?|0${DIGIT_GAP})?${[...bare].join(DIGIT_GAP)}(?!\d)`, 'g');

// A real date, or a range of two (`01-05-2027`, `1.5.27`, `2027-05-01`, `01/04/25-31/3/26`), is not a number. ⛔ Looser than this:
// the `91-11-2345` of `+91-11-2345-6789` and the middle of `98-10-12-34-56` are not dates and must stay.
const date = (name: string): string =>
  String.raw`(?:(?:19|20)\d\d-(?:0?[1-9]|1[0-2])-(?:0?[1-9]|[12]\d|3[01])|(?:0?[1-9]|[12]\d|3[01])(?<${name}>[-./])(?:0?[1-9]|1[0-2])\k<${name}>(?:(?:19|20)\d\d|\d\d))`;
const DATES = new RegExp(String.raw`(?<![\d+]|\d[-./])${date('a')}(?:\s*[-\u2013]\s*${date('b')})?(?![-./]?\d)`, 'g');

/** The number without +91 or the leading 0, so that one number is one value however it is written. */
function bareNumber(value: string): string {
  const digits = latinDigits(value).replace(/\D/g, '');
  if (digits.startsWith('91') && (digits.length === 12 || (digits.length === 13 && digits[2] === '0'))) return digits.slice(-10);
  return digits.length === 11 && digits.startsWith('0') ? digits.slice(1) : digits;
}
const contactKey = (value: string): string => (value.includes('@') ? value.toLowerCase() : bareNumber(value));
/** In the file, `_name@…_` is the address in emphasis; the page shows it without. An underscore on one side only is part of it. */
const withoutEmphasis = (file: string): string => file.replace(/(?<![\w])(_{1,2})([^\s_][^\s]*?@[^\s]*?[^\s_])\1(?![\w])/g, '$2');
const emailsIn = (text: string): string[] =>
  detectNakedPii(text)
    .filter((m) => m.type === 'email')
    .map((m) => m.value);

/**
 * The contact details of a text that are not declared, as `contactKey` writes them. The declared ones are taken OUT first, so that
 * "…43210 24x7" or a PIN code before a landline ⛔ makes a new number of them.
 */
function undeclaredIn(text: string, declared: ReadonlySet<string>, asShown: boolean): string[] {
  const emails = emailsIn(text);
  // The digits of an address are ⛔ a number of their own.
  let rest = latinDigits(emails.reduce((left, email) => left.replace(email, BREAK), text));
  for (const key of declared) if (!key.includes('@')) rest = rest.replace(declaredNumber(key), BREAK);
  rest = rest.replace(DATES, BREAK);
  const joined = joinDigits(rest);
  const numbers = [
    ...[...detectNakedPii(rest), ...detectNakedPii(joined)].filter((m) => m.type !== 'email').map((m) => m.value),
    ...(joined.match(ANY_NUMBER) ?? []),
    // On the page only: in the file, the lines of a list would run into one another.
    ...(asShown ? (rest.replace(WEB_ADDRESS, BREAK).match(LONG_RUN) ?? []) : []),
  ];
  return [...emails, ...numbers].map(contactKey).filter((key) => !declared.has(key));
}

/** Everything of the page that can name a contact. */
const everything = (page: Page): string => [page.shown, page.spoken, page.linked].join(BREAK);

/** Is this declared contact on the page, in its words or behind a link? */
function isNamed(key: string, page: Page): boolean {
  const all = everything(page);
  return key.includes('@') ? emailsIn(all).map(contactKey).includes(key) : latinDigits(all).search(declaredNumber(key)) >= 0;
}

/** Enough to find it in the file, ⛔ the whole of it in a public CI log. */
const hint = (key: string): string => (key.includes('@') ? `an email address at ${key.slice(key.indexOf('@') + 1)}` : `a number ending in ${key.slice(-4)}`);

// ── The check ────────────────────────────────────────────────────────────────

/** Every problem in the folder, `<file>: <reason>`. An empty folder has none. `files`: name → content. */
export async function checkPolicyFiles(files: Readonly<Record<string, string>>): Promise<string[]> {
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
    const page = await pageOf(body);

    for (const [pattern, reason] of LEFTOVERS) if ([body, page.shown, page.spoken].some((t) => pattern.test(t))) problems.push(`${name}: ${reason}`);
    if (TICK_IN_FILE.test(body) || TICK_ON_PAGE.test(page.html)) problems.push(`${name}: a tick-box line of the draft is left`);
    if (RAW_HTML.test(body)) problems.push(`${name}: raw HTML, or a link written <…>: write a link as [text](…)`);
    for (const [pattern, reason] of ON_THE_PAGE) if (pattern.test(page.html)) problems.push(`${name}: ${reason}`);
    if (callsAnOfficer(page.shown) || callsAnOfficer(page.spoken)) problems.push(`${name}: the contact is called a Data Protection Officer (\`2026-11-20-468\`)`);

    if (typeof top === 'string') continue; // refused already; without its contacts ⛔ a detail in the text can be judged
    const declared = new Set(top.contacts.map(contactKey));
    // In the file, and on the page: what the file holds is public too, and what only the page shows is what is read.
    const found = new Set([...undeclaredIn(withoutEmphasis(body), declared, false), ...undeclaredIn(everything(page), declared, true)]);
    for (const key of found) problems.push(`${name}: ${hint(key)} is not one of the contacts at the top of the file`);

    if (page.shown.replace(/[¶\s]/g, '') === '') {
      problems.push(`${name}: there is no text under the top part`);
      continue;
    }
    if (parsed.language === 'hi' && !mostlyHindi(page.shown)) problems.push(`${name}: the Hindi file is not mostly Hindi`);
    for (const key of declared) if (!isNamed(key, page)) problems.push(`${name}: ${hint(key)} is at the top of the file and not in the text`);
  }

  for (const [name, top] of tops) {
    if (!name.endsWith('.hi.markdown')) continue;
    const partner = name.replace('.hi.', '.en.');
    const other = tops.get(partner);
    if (!other) continue;
    if (other.effective !== top.effective) problems.push(`${name}: another date than ${partner}`);
    if ([...other.contacts].sort().join('\n') !== [...top.contacts].sort().join('\n')) problems.push(`${name}: other contacts than ${partner}`);
    if (top.body.trim() !== '' && top.body.trim() === other.body.trim()) problems.push(`${name}: holds the same text as ${partner}`);
  }
  return problems;
}
