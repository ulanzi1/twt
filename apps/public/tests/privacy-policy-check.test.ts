// Story 2.9 (Task 3; AC 3, 5, 6) — the checks on a published policy text, each in BOTH directions (AI-11b-6): what must be refused, and
// beside it what must pass. The last describe runs them over the REAL folder. ⛔ Every text, name and number here is made up.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { checkPolicyFiles } from './privacy-policy-check.js';

const MAIL = 'name@example.org';
const HI = 'v1.hi.markdown';
const EN = 'v1.en.markdown';

interface Made {
  date?: string;
  contacts?: string[];
  body?: string;
}
const file = ({ date = '2027-05-01', contacts = [MAIL], body = '## Made-up heading\n\nMade-up text.' }: Made = {}): string =>
  ['---', `effective: "${date}"`, 'contacts:', ...contacts.map((c) => `  - "${c}"`), '---', '', body, ''].join('\n');
/** A complete pair whose Hindi file holds `body`. */
const withBody = (body: string, contacts?: string[]): Record<string, string> => ({ [HI]: file({ body, contacts }), [EN]: file({ contacts }) });
/** A complete pair whose Hindi file is exactly `content`. */
const withHindi = (content: string): Record<string, string> => ({ [HI]: content, [EN]: file() });

const passes = (files: Record<string, string>): void => expect(checkPolicyFiles(files)).toEqual([]);
/** Exactly one problem; it names the file, and holds the reason. */
const refuses = (files: Record<string, string>, named: string, reason: RegExp): void => {
  const problems = checkPolicyFiles(files);
  expect(problems).toHaveLength(1);
  expect(problems[0]!.startsWith(`${named}: `), problems[0]).toBe(true);
  expect(problems[0]).toMatch(reason);
};

describe('the files of the folder', () => {
  it('an empty folder and a complete pair pass; so do two complete versions', () => {
    passes({});
    passes({ [HI]: file(), [EN]: file() });
    passes({ [HI]: file(), [EN]: file(), 'v2.hi.markdown': file({ date: '2028-01-31' }), 'v2.en.markdown': file({ date: '2028-01-31' }) });
  });

  it.each(['v1.hi.md', 'v1.markdown', 'v01.hi.markdown', 'v0.hi.markdown', 'V1.hi.markdown', 'v1.fr.markdown', 'v1.hi.markdown.bak', 'README.markdown', '.gitkeep', 'old/v2.hi.markdown'])(
    'refuses a file named %s',
    (name) => refuses({ [HI]: file(), [EN]: file(), [name]: file() }, name, /only v<N>/),
  );

  it('a version in one language only: the MISSING file is named', () => {
    refuses({ [HI]: file(), [EN]: file(), 'v2.hi.markdown': file() }, 'v2.en.markdown', /missing/);
    refuses({ [HI]: file(), [EN]: file(), 'v2.en.markdown': file() }, 'v2.hi.markdown', /missing/);
  });

  it('partners with another date or other contacts are refused; the same contacts in another order pass', () => {
    refuses({ [HI]: file({ date: '2027-05-02' }), [EN]: file() }, HI, /another date/);
    refuses({ [HI]: file({ contacts: [MAIL, '98765 43210'] }), [EN]: file() }, HI, /other contacts/);
    passes({ [HI]: file({ contacts: [MAIL, '98765 43210'] }), [EN]: file({ contacts: ['98765 43210', MAIL] }) });
  });
});

describe('the top part', () => {
  it.each([
    ['an unquoted date', file().replace('"2027-05-01"', '2027-05-01')],
    ['a date in single quotes', file().replace('"2027-05-01"', "'2027-05-01'")],
    ['another key', file().replace('contacts:', 'title: "x"\ncontacts:')],
    ['another key after the contacts', file().replace('\n---\n\n', '\nversion: "1"\n---\n\n')],
    ['no contact', file({ contacts: [] })],
    ['an unquoted contact', file().replace(`"${MAIL}"`, MAIL)],
    ['no end', '---\neffective: "2027-05-01"\ncontacts:\n  - "name@example.org"\n'],
    ['no top part', '## Made-up heading\n'],
    ['an empty line before it', `\n${file()}`],
    ['Windows line ends', file().replaceAll('\n', '\r\n')],
  ])('refuses %s', (_, content) => refuses(withHindi(content), HI, /the top part must be exactly/));

  it.each(['2027-02-30', '2027-13-01', '2027-00-10'])('refuses the impossible date %s', (date) =>
    refuses({ [HI]: file({ date }), [EN]: file() }, HI, /is not a date/),
  );
  it('a leap day passes', () => passes({ [HI]: file({ date: '2028-02-29' }), [EN]: file({ date: '2028-02-29' }) }));

  it.each(['Made Up Name', 'https://example.org', '12345', '2345 6789 0123'])('refuses the contact "%s"', (contact) =>
    refuses({ [HI]: file({ contacts: [contact] }), [EN]: file() }, HI, /neither an email address nor a phone number/),
  );
  it.each(['dpo@example.org', '+91 98765 43210', '98765-43210', '011-2345 6789', '0612-2345678', '1800 123 4567'])('the contact "%s" passes', (contact) =>
    passes({ [HI]: file({ contacts: [contact] }), [EN]: file({ contacts: [contact] }) }),
  );
});

describe('leftovers of the draft, and markup', () => {
  it.each([
    ['a placeholder', 'Kept for [[12 months]].', /\[\[/],
    ['DRAFT', 'This is a DRAFT (made up).', /DRAFT/],
    ['an open tick-box', '- [ ] check this', /tick-box/],
    ['a ticked one, in a quote', '> * [x] check this', /tick-box/],
    ['a numbered one', '1. [X] check this', /tick-box/],
    ['FR-97', 'As FR-97 says.', /internal code/],
    ['OQ-7', 'See OQ-7.', /internal code/],
    ['AR-48', '(AR-48)', /internal code/],
    ['a tag', 'One<br>two', /raw HTML/],
    ['a closing tag', 'One</b>', /raw HTML/],
    ['a comment', '<!-- made up -->', /raw HTML/],
    ['a link in angle brackets', '<https://example.org>', /raw HTML/],
    ['a first-level heading', '# Made up', /first-level/],
    ['one in a quote', '> # Made up', /first-level/],
    ['one underlined with =', 'Made up\n===', /first-level/],
  ])('refuses %s', (_, body, reason) => refuses(withBody(body), HI, reason));

  it.each([
    ['"draft" in small letters, and DRAFTED', 'The app keeps drafts of a registration, a draft at a time. DRAFTED.'],
    ['a link', 'Read [the rules](https://example.org/rules).'],
    ['a link in a list whose text is x', '- [x](https://example.org)'],
    ['lower headings', '## One\n\n### Two\n\n#### Three'],
    ['< before a number or a space', 'If x < 5, or <90 days.'],
    ['# inside a line', 'Number # 5, and C#.'],
    ['a line of = after an empty line', 'Made up.\n\n===\n'],
    ['a code of another kind', 'Encrypted with AES-256.'],
    ['a table of four columns', '| A | B | C | D |\n|---|---|---|---|\n| 1 | 2 | 3 | 4 |'],
  ])('%s passes', (_, body) => passes(withBody(body)));
});

describe('the contact is not called a Data Protection Officer (`2026-11-20-468`)', () => {
  it.each([
    'Write to our Data Protection Officer.',
    'Write to our data protection\nofficer.',
    'Write to our Data-Protection Officer.',
    'The DPO answers.',
    'हमारे डेटा संरक्षण अधिकारी को लिखें।',
    'हमारे डाटा संरक्षण अधिकारी को लिखें।',
    'हमारे डेटा संरक्षण अधिकारियों को लिखें।',
    'हमारे डेटा प्रोटेक्शन ऑफिसर को लिखें।',
    'हमारे डेटा प्रोटेक्शन ऑफ़िसर को लिखें।',
    'डीपीओ उत्तर देंगे।',
  ])('refuses, in either file: %s', (body) => {
    refuses({ [HI]: file({ body }), [EN]: file() }, HI, /Data Protection Officer/);
    refuses({ [HI]: file(), [EN]: file({ body }) }, EN, /Data Protection Officer/);
  });

  it.each([
    ['the declared dpo@… address', 'Write to dpo@example.org.', ['dpo@example.org']],
    ['the Board', 'You can go to the Data Protection Board of India.', undefined],
    ['the Board in Hindi', 'आप भारतीय डेटा संरक्षण बोर्ड के पास जा सकते हैं।', undefined],
    ['an officer of another kind', 'Our grievance officer protects your data.', undefined],
  ])('%s passes', (_, body, contacts) => passes(withBody(body, contacts)));
});

describe('contact details that are not declared (AC 6)', () => {
  const MOBILE = ['9876543210', '98765 43210', '98765-43210', '+91 98765 43210', '+91-98765-43210', '098765 43210', '987 654 3210'];
  const LANDLINE = ['0612-2345678', '0612 234 5678', '(0612) 2345678', '+91 612 234 5678'];

  it.each([
    ...MOBILE,
    ...LANDLINE,
    // Area codes `detectNakedPii` does not see: Delhi, Kolkata, Mumbai.
    '011-23456789',
    '011 2345 6789',
    '(033) 2345 6789',
    '+91 22 2345 6789',
    // Aadhaar-like.
    '234567890123',
    '2345 6789 0123',
    '2345-6789-0123',
    '234 567 890 123',
    // Places `detectNakedPii` passes over, and Hindi digits.
    'फ़ोन-9876543210',
    'Tel.98765 43210',
    '९८७६५ ४३२१०',
  ])('refuses the number %s', (number) => refuses(withBody(`Made up: ${number}, in a sentence.`), HI, /a number ending in \d{4} is not one of the contacts/));

  it('refuses an email address; the message does not repeat it', () => {
    refuses(withBody('Write to other.person@example.org.'), HI, /an email address at example\.org is not one of the contacts/);
    expect(checkPolicyFiles(withBody('other.person@example.org')).join()).not.toContain('other.person');
  });

  it('one undeclared contact beside the declared one is still refused, and named once however often it stands there', () => {
    refuses(withBody(`${MAIL} or 98765 43211, 9876543211, +91 98765-43211`), HI, /ending in 3211/);
  });

  it.each(MOBILE)('a declared mobile passes, written %s', (written) => {
    passes(withBody(`Call ${written}.`, ['+91 98765 43210']));
    passes(withBody('Call 98765 43210.', [written]));
  });
  it.each(LANDLINE)('a declared landline passes, written %s', (written) => passes(withBody(`Call ${written}.`, ['0612-2345678'])));
  it('the declared address passes, in capitals too', () => passes(withBody('Name@Example.org, [write](mailto:name@example.org)')));

  it('numbers that are not contact details pass: dates, years, amounts, periods, small tables', () => {
    passes(withBody('From 01-05-2027 to 30-04-2028, the year 2027-28, within 90 days; ₹1,00,000; 72 hours; section 8(6).\n\n| 90 | 180 |\n|---|---|\n| 365 | 2027 |'));
  });
  it('⚠ a toll-free number is not seen (AC 6 says so; the person who adds the text reads for it)', () => passes(withBody('Call 1800 123 4567.')));
});

describe('the real folder', () => {
  const FOLDER = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/privacy-policy');
  it('holds nothing that may not be published', () => {
    // Before the first publication the folder does not exist: git keeps no empty folder, and no other file may stand in it.
    const entries = existsSync(FOLDER) ? readdirSync(FOLDER, { recursive: true, withFileTypes: true }).filter((e) => !e.isDirectory()) : [];
    const files = Object.fromEntries(
      entries.map((e) => {
        const full = path.join(e.parentPath, e.name);
        return [path.relative(FOLDER, full).split(path.sep).join('/'), readFileSync(full, 'utf8')];
      }),
    );
    expect(checkPolicyFiles(files)).toEqual([]);
  });
});
