// Story 2.9 (Task 3; AC 3, 5, 6) — the checks on a published policy text, each in BOTH directions (AI-11b-6): what must be refused, and
// beside it what must pass. The last describe runs them over the REAL folder. ⛔ Every text, name and number here is made up.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { checkPolicyFiles } from './privacy-policy-check.js';

const MAIL = 'name@example.org';
const HI = 'v1.hi.markdown';
const EN = 'v1.en.markdown';
/** Long enough that a made-up English sentence beside it leaves the Hindi file mostly Hindi. */
const HINDI = 'बनाया हुआ पाठ। '.repeat(20);

interface Made {
  date?: string;
  contacts?: string[];
  body?: string;
  /** Whether the text names the declared contacts; a file must. */
  named?: boolean;
}
const file = ({ date = '2027-05-01', contacts = [MAIL], body = '## Made-up heading\n\nMade-up text.', named = true }: Made = {}): string =>
  ['---', `effective: "${date}"`, 'contacts:', ...contacts.map((c) => `  - "${c}"`), '---', '', body, '', named ? contacts.join(', ') : '', ''].join('\n');
/** The same, as a Hindi file: Hindi above the body. */
const hiFile = (made: Made = {}): string => file({ ...made, body: `${HINDI}\n\n${made.body ?? '## Made-up heading\n\nMade-up text.'}` });
const pair = (made: Made = {}): Record<string, string> => ({ [HI]: hiFile(made), [EN]: file(made) });
/** A complete pair whose Hindi file holds `body`. `named: false`: the body alone has to name the declared contacts. */
const withBody = (body: string, contacts?: string[], named = true): Record<string, string> => ({ [HI]: hiFile({ body, contacts, named }), [EN]: file({ contacts }) });
/** A complete pair whose Hindi file is exactly `content`. */
const withHindi = (content: string): Record<string, string> => ({ [HI]: content, [EN]: file() });

const passes = async (files: Record<string, string>): Promise<void> => expect(await checkPolicyFiles(files)).toEqual([]);
/** Exactly one problem; it names the file, and holds the reason. */
const refuses = async (files: Record<string, string>, named: string, reason: RegExp): Promise<void> => {
  const problems = await checkPolicyFiles(files);
  expect(problems, problems.join('; ')).toHaveLength(1);
  expect(problems[0]!.startsWith(`${named}: `), problems[0]).toBe(true);
  expect(problems[0]).toMatch(reason);
};

describe('the files of the folder', () => {
  it('an empty folder and a complete pair pass; so do two complete versions', async () => {
    await passes({});
    await passes(pair());
    await passes({ ...pair(), 'v2.hi.markdown': hiFile({ date: '2028-01-31' }), 'v2.en.markdown': file({ date: '2028-01-31' }) });
  });

  it.each(['v1.hi.md', 'v1.markdown', 'v01.hi.markdown', 'v0.hi.markdown', 'V1.hi.markdown', 'v1.fr.markdown', 'v1.hi.markdown.bak', 'README.markdown', '.gitkeep', 'old/v2.hi.markdown'])(
    'refuses a file named %s',
    (name) => refuses({ ...pair(), [name]: file() }, name, /only v<N>/),
  );

  it('a version in one language only: the MISSING file is named', async () => {
    await refuses({ ...pair(), 'v2.hi.markdown': hiFile() }, 'v2.en.markdown', /missing/);
    await refuses({ ...pair(), 'v2.en.markdown': file() }, 'v2.hi.markdown', /missing/);
  });

  it('partners with another date or other contacts are refused; the same contacts in another order pass', async () => {
    await refuses({ [HI]: hiFile({ date: '2027-05-02' }), [EN]: file() }, HI, /another date/);
    await refuses({ [HI]: hiFile({ contacts: [MAIL, '98765 43210'] }), [EN]: file() }, HI, /other contacts/);
    await passes({ [HI]: hiFile({ contacts: [MAIL, '98765 43210'] }), [EN]: file({ contacts: ['98765 43210', MAIL] }) });
  });
});

describe('the top part', () => {
  it.each([
    ['an unquoted date', hiFile().replace('"2027-05-01"', '2027-05-01')],
    ['a date in single quotes', hiFile().replace('"2027-05-01"', "'2027-05-01'")],
    ['another key', hiFile().replace('contacts:', 'title: "x"\ncontacts:')],
    ['another key after the contacts', hiFile().replace('\n---\n\n', '\nversion: "1"\n---\n\n')],
    ['no contact', hiFile({ contacts: [] })],
    ['an unquoted contact', hiFile().replace(`"${MAIL}"`, MAIL)],
    ['no end', '---\neffective: "2027-05-01"\ncontacts:\n  - "name@example.org"\n'],
    ['no top part', '## Made-up heading\n'],
    ['an empty line before it', `\n${hiFile()}`],
    ['Windows line ends', hiFile().replaceAll('\n', '\r\n')],
  ])('refuses %s', (_, content) => refuses(withHindi(content), HI, /the top part must be exactly/));

  it.each(['2027-02-30', '2027-13-01', '2027-00-10'])('refuses the impossible date %s', (date) =>
    refuses({ [HI]: hiFile({ date }), [EN]: file() }, HI, /is not a date/),
  );
  it('a leap day passes', () => passes(pair({ date: '2028-02-29' })));

  it.each(['Made Up Name', 'https://example.org', '12345', '2345 6789 0123'])('refuses the contact "%s"', (contact) =>
    refuses({ [HI]: hiFile({ contacts: [contact] }), [EN]: file() }, HI, /neither an email address nor a phone number/),
  );
  it.each(['dpo@example.org', '+91 98765 43210', '98765-43210', '011-2345 6789', '0612-2345678', '1800 123 4567', '1860 123 4567', '+91 (0) 612-2345678'])(
    'the contact "%s" passes',
    (contact) => passes(pair({ contacts: [contact] })),
  );
});

describe('leftovers of the draft, and markup', () => {
  it.each([
    ['a placeholder', 'Kept for [[12 months]].', /\[\[/],
    ['a placeholder written with backslashes', 'Kept for \\[\\[12 months\\]\\].', /\[\[/],
    ['DRAFT', 'This is a DRAFT (made up).', /DRAFT/],
    ['an open tick-box', '- [ ] check this', /tick-box/],
    ['a ticked one, in a quote', '> * [x] check this', /tick-box/],
    ['a numbered one', '1. [X] check this', /tick-box/],
    ['FR-97', 'As FR-97 says.', /internal code/],
    ['FR-97 with a backslash', 'As FR\\-97 says.', /internal code/],
    ['NFR-3', 'As NFR-3 says.', /internal code/],
    ['OQ-7', 'See OQ-7.', /internal code/],
    ['AR-48', '(AR-48)', /internal code/],
    ['AC-6', '(AC-6)', /internal code/],
    ['ADR-0023', 'See ADR-0023.', /internal code/],
    ['a tag', 'One<br>two', /raw HTML/],
    ['a closing tag', 'One</b>', /raw HTML/],
    ['a comment', '<!-- made up -->', /raw HTML/],
    ['a processing instruction', '<?made up?>', /raw HTML/],
    ['a link in angle brackets', '<https://example.org>', /raw HTML/],
    ['a first-level heading', '# Made up', /first-level/],
    ['one in a quote', '> # Made up', /first-level/],
    ['one in a list', '- # Made up', /first-level/],
    ['one underlined with =', 'Made up\n===', /first-level/],
    ['one underlined inside a quote', '> Made up\n> ===', /first-level/],
    ['one underlined inside a list item', '1.  item\n\n    Made up\n    ===', /first-level/],
    ['a footnote', 'Text.[^1]\n\n[^1]: A note.', /footnote/],
    ['an indented block', 'Made up.\n\n    Trust office,\n    Patna', /code box/],
    ['a fenced block', '```\nmade up\n```', /code box/],
    ['a tick-box in a list in a list', '- - [ ] check this', /tick-box/],
    ['an internal code in a picture’s words', '![As FR\\-97](x.png)', /internal code/],
    ['the title as a picture’s words', '![Data&nbsp;Protection&nbsp;Officer](x.png)', /Data Protection Officer/],
    ['the title as a link’s title', '[write](mailto:name@example.org "Data Protection Officer")', /Data Protection Officer/],
    ['a leftover that is in the file only', '[write](mailto:name@example.org?subject=DRAFT)', /DRAFT/],
  ])('refuses %s', (_, body, reason) => refuses(withBody(body), HI, reason));

  it.each([
    ['"draft" in small letters, and DRAFTED', 'The app keeps drafts of a registration, a draft at a time. DRAFTED.'],
    ['a link', 'Read [the rules](https://example.org/rules).'],
    ['a link in a list whose text is x', '- [x](https://example.org)'],
    ['lower headings', '## One\n\n### Two\n\n#### Three'],
    ['lower headings underlined or quoted', 'Two\n---\n\n> ### Three'],
    ['< before a number or a space', 'If x < 5, or <90 days.'],
    ['# inside a line', 'Number # 5, and C#.'],
    ['a line of = after an empty line', 'Made up.\n\n===\n'],
    ['a second paragraph in a list item, and a list in a list', '- item\n\n  more of it\n  - and a list'],
    ['a number in brackets that is no footnote', 'As said [1] above.'],
    ['a code of another kind', 'Encrypted with AES-256.'],
    ['a table of four columns', '| A | B | C | D |\n|---|---|---|---|\n| 1 | 2 | 3 | 4 |'],
  ])('%s passes', (_, body) => passes(withBody(body)));
});

describe('the text itself', () => {
  const EMPTY = ['---', 'effective: "2027-05-01"', 'contacts:', `  - "${MAIL}"`, '---', ''].join('\n');

  it('refuses a file with nothing under the top part', () => refuses(withHindi(EMPTY), HI, /no text/));
  it('refuses a Hindi file that is not mostly Hindi; English words inside Hindi pass', async () => {
    await refuses({ [HI]: file({ body: 'Another made-up text.' }), [EN]: file() }, HI, /not mostly Hindi/);
    await refuses({ [HI]: file({ body: '## नीति\n\nA made-up English paragraph about how personal data is used.' }), [EN]: file() }, HI, /not mostly Hindi/);
    await passes(withBody('WhatsApp और DigiLocker का उपयोग।'));
  });
  it('refuses the same text in both languages', () => refuses({ [HI]: hiFile(), [EN]: hiFile() }, HI, /same text/));
  it('refuses a declared contact the text does not name', async () => {
    await refuses({ [HI]: hiFile({ named: false }), [EN]: file() }, HI, /an email address at example\.org is at the top of the file and not in the text/);
    const contacts = [MAIL, '1800 123 4567'];
    await refuses({ [HI]: hiFile({ contacts, named: false, body: MAIL }), [EN]: file({ contacts }) }, HI, /a number ending in 4567 is at the top/);
  });
  it('a contact named only behind a link passes', () =>
    passes({ [HI]: hiFile({ named: false, body: '[हमें लिखें](mailto:name@example.org)' }), [EN]: file() }));
});

describe('the contact is not called a Data Protection Officer (`2026-11-20-468`)', () => {
  it.each([
    'Write to our Data Protection Officer.',
    'Write to our data protection\nofficer.',
    'Write to our Data-Protection Officer.',
    'Write to our Data Protection–Officer.',
    'Write to our **Data Protection** Officer.',
    'Write to our Data Protection **Officer**.',
    'Write to our Data&nbsp;Protection&nbsp;Officer.',
    'Write to our [Data Protection](https://example.org) Officer.',
    'The DPO answers.',
    'The DPOs answer.',
    'Our D.P.O. answers.',
    'हमारे डेटा संरक्षण अधिकारी को लिखें।',
    'हमारे डाटा संरक्षण अधिकारी को लिखें।',
    'हमारे डेटा संरक्षण अधिकारियों को लिखें।',
    'हमारे डेटा प्रोटेक्शन ऑफिसर को लिखें।',
    'हमारे डेटा प्रोटेक्शन ऑफ़िसर को लिखें।',
    'हमारे डेटा सुरक्षा अधिकारी को लिखें।',
    'हमारे डेटा-संरक्षण अधिकारी को लिखें।',
    'हमारे डेटा प्रोटेक्शन अधिकारी को लिखें।',
    'हमारे डेटा संरक्षण ऑफिसर को लिखें।',
    'हमारे डेटा संरक्षण पदाधिकारी को लिखें।',
    'हमारे **डेटा संरक्षण** अधिकारी को लिखें।',
    'हमारे डेटा संरक्षण अधि\u200dकारी को लिखें।',
    'डीपीओ उत्तर देंगे।',
    'डी.पी.ओ. उत्तर देंगे।',
    'हमारे डी पी ओ को लिखें।',
    'डी.पी.ओ।',
  ])('refuses, in either file: %s', async (body) => {
    await refuses({ [HI]: hiFile({ body }), [EN]: file() }, HI, /Data Protection Officer/);
    await refuses({ [HI]: hiFile(), [EN]: file({ body }) }, EN, /Data Protection Officer/);
  });

  it.each([
    ['the declared dpo@… address', 'Write to dpo@example.org.', ['dpo@example.org']],
    ['the same in capitals', 'Write to DPO@example.org.', ['dpo@example.org']],
    ['the Board', 'You can go to the Data Protection Board of India.', undefined],
    ['the Board in Hindi', 'आप भारतीय डेटा संरक्षण बोर्ड के पास जा सकते हैं।', undefined],
    ['a Board of the other Hindi word', 'डेटा सुरक्षा बोर्ड।', undefined],
    ['an officer of another kind', 'Our grievance officer protects your data.', undefined],
    ['a Hindi heading, and a paragraph that begins “Officers”', '## डेटा सुरक्षा\n\nअधिकारी केवल ज़रूरी जानकारी देखते हैं।', undefined],
    ['an English one', '## Data protection\n\nOfficers of the Trust see only what they need.', undefined],
    ['two items of a list', '- data protection\n- officers’ duties', undefined],
    ['a long dash between', 'We take data protection — officers are trained. डेटा सुरक्षा — अधिकारी देखते हैं।', undefined],
    ['letters that are no title', 'UPI आईडी पीओएस से। Plans D, P and O.', undefined],
  ])('%s passes', (_, body, contacts) => passes(withBody(body, contacts)));
});

describe('contact details that are not declared (AC 6)', () => {
  const MOBILE = ['9876543210', '98765 43210', '98765-43210', '+91 98765 43210', '+91-98765-43210', '098765 43210', '987 654 3210'];
  const LANDLINE = ['0612-2345678', '0612 234 5678', '(0612) 2345678', '+91 612 234 5678'];
  /** The same mobile in forms the page shows as one number. */
  const SPACED = [
    '98765 - 43210',
    '98765  43210',
    '98765.43210',
    '98765\n43210',
    '98765\u00a043210',
    '98765\u202f43210',
    '98765\u201343210',
    '98765\\-43210',
    '98765&nbsp;43210',
    '**98765** 43210',
    '+91 (0) 98765 43210',
    '98765\u200b43210',
    '98765&shy;43210',
    '+91-98-7654-3210',
    '98765 / 43210',
    // Seven spaces in the file, one on the page.
    '98765       43210',
  ];
  const ENDING = /a number ending in \d{4} is not one of the contacts/;
  /** An area code in brackets, as letterheads write it. */
  const BRACKETED = ['(+91-612) 2345678', '(+91 612) 2345678', '(91-612) 234 5678', '( 0612 ) 2345678', '(0612-234) 5678'];

  it.each([
    ...MOBILE,
    ...LANDLINE,
    ...SPACED,
    '0612 - 2345678',
    '0612 – 2345678',
    '0612  2345678',
    '0612/2345678',
    '(0612) - 2345678',
    // Area codes `detectNakedPii` does not see: Delhi, Kolkata, Mumbai.
    '011-23456789',
    '011 2345 6789',
    '011 - 2345 6789',
    '(033) 2345 6789',
    '+91 22 2345 6789',
    '+91 (0)11 2345 6789',
    // With hyphens all through: ⛔ their first three parts are not a date.
    '+91-11-2345-6789',
    '+91-22-2345 6789',
    '+91-80-2345-6789',
    '91-80-2345 6789',
    '0612 / 2345678',
    '0612 . 2345678',
    ...BRACKETED,
    '(+91-11) 2345 6789',
    '(+91 11) 23456789',
    // Any grouping with stops, slashes or hyphens.
    '0612.234.5678',
    '011.2345.6789',
    '+91 612.234.5678',
    '987.654.3210',
    '098765.43210',
    '+91-612.2345678',
    '011/2345 6789',
    '0612/234-5678',
    '98-10-12-34-56',
    '9-11-25-43210',
    // Ends like a date, and is not one.
    '9876-10-12-25',
    // Aadhaar-like.
    '2345 - 6789 - 0123',
    '2345  6789  0123',
    '234567890123',
    '2345 6789 0123',
    '2345-6789-0123',
    '234 567 890 123',
    // Places `detectNakedPii` passes over, and Hindi digits.
    'फ़ोन-9876543210',
    'Tel.98765 43210',
    '९८७६५ ४३२१०',
  ])('refuses the number %s', (number) => refuses(withBody(`Made up: ${number}, in a sentence.`), HI, ENDING));

  it.each([
    // Digits that stand together are read as one number, so the four it names may be the neighbour's.
    ['Call 98765 43210 7 days a week.', 'ending in 2107'],
    ['Call 0612-2345678 10 AM to 5 PM.', 'ending in 7810'],
    ['Patna 800001 0612-2345678.', 'ending in 5678'],
    ['On 01-05-2027 98765 43210.', 'ending in 3210'],
    ['[Call](tel:+919876543210)', 'ending in 3210'],
    ['[Call](tel:+91%2098765%2043210)', 'ending in 3210'],
    ['[Call](tel:+91-11-2345-6789)', 'ending in 6789'],
    // A number inside a web address, unbroken.
    ['[chat](https://wa.me/9876543210)', 'ending in 3210'],
  ])('a number beside another, or behind a link, is still refused: %s', async (body, named) => {
    expect((await checkPolicyFiles(withBody(body))).join()).toContain(named);
  });
  it('an undeclared number beside a declared one is still refused', () =>
    refuses(withBody('Call 98765 43210 98765 43211.', ['98765 43210']), HI, /ending in 3211/));

  it.each([
    'other.person@example.org',
    'other\\@example.org',
    'other&#64;example.org',
    'other&commat;example.org',
    'other@example&#46;org',
    '[write](mailto:other@example.org)',
    '[write](mailto:other&#64;example.org)',
    '[write](mailto:other%40example.org)',
    // Not on the page, but in the file, and the file is public.
    'this\n\n[unused]: mailto:other@example.org',
  ])('refuses the address %s; the message does not repeat it', async (address) => {
    const files = withBody(`Write to ${address}.`);
    await refuses(files, HI, /an email address at example\.org is not one of the contacts/);
    expect((await checkPolicyFiles(files)).join()).not.toContain('other');
  });

  it('one undeclared contact beside the declared one is still refused, and named once however often it stands there', () =>
    refuses(withBody(`${MAIL} or 98765 43211, 9876543211, +91 98765-43211`), HI, /ending in 3211/));

  it.each([...MOBILE, ...SPACED])('a declared mobile passes and counts as named, written %s', (written) =>
    passes(withBody(`Call ${written}.`, ['+91 98765 43210'], false)),
  );
  it.each(MOBILE)('a mobile declared as %s passes', (declared) => passes(withBody('Call 98765 43210.', [declared])));
  it.each([...LANDLINE, ...BRACKETED, '0612 / 2345678', '0612.234.5678', '(0612) - 2345678'])('a declared landline passes and counts as named, written %s', (written) =>
    passes(withBody(`Call ${written}.`, ['0612-2345678'], false)),
  );
  it.each([
    ['Call 98765 43210 24x7.', '98765 43210'],
    ['Call 98765 43210 24/7.', '98765 43210'],
    ['Call 98765 43210 7 days a week.', '98765 43210'],
    ['Patna 800001 0612-2345678.', '0612-2345678'],
    ['Call +91 (0) 612-2345678.', '+91 (0) 612-2345678'],
  ])('a declared number beside other numbers passes: %s', (body, declared) => passes(withBody(body, [declared])));
  it('the declared address passes, in capitals or in emphasis too', async () => {
    await passes(withBody('Name@Example.org, [write](mailto:name@example.org)'));
    await passes(withBody('_name@example.org_ and __name@example.org__ and name\\@example.org'));
  });
  it('an address with an underscore on one side only is another address', () =>
    refuses(withBody('Write to _name@example.org.'), HI, /an email address at example\.org is not one of the contacts/));

  it('numbers that are not contact details pass: dates, years, amounts, periods, lists, small tables', async () => {
    await passes(withBody('From 01-05-2027 to 30-04-2028, the year 2027-28, within 90 days; ₹1,00,000; 72 hours; section 8(6).\n\n| 90 | 180 |\n|---|---|\n| 365 | 2027 |'));
    await passes(withBody('Dates 01-05-2027 30-04-2028 and 2027-05-01 2028-04-30.'));
    // A date and the number after it are not one number.
    await passes(withBody('From 01-05-2027 365 days, and 9.10.2027 365 days.'));
    // Nor are the items of a list or the cells of a table: put together, each of these would read as a mobile number.
    await passes(withBody('- 90\n- 180\n- 365\n- 15'));
    await passes(withBody('| 90 | 180 |\n|---|---|\n| 365 | 15 |'));
    // Ranges of dates with two-digit years, a notification, clause references with commas, and web addresses with digits in them.
    await passes(withBody('For 01/04/25-31/3/26, and 7.12.25 - 6.12.26, and 09.11.25 - 8.11.26.'));
    await passes(withBody('G.S.R. 846(E) dated 13.11.2025, rules 3, 9 and 14(3); section 6(1), 6(2) and 6(3); clauses 9.1, 9.2, 9.3, 9.4 and 9.5.'));
    await passes(withBody('See [the notice](https://example.org/notices/9025/267650.pdf), www.example.org/2025/267650 and <90 days.'));
  });
  it.each([
    'Clauses 9.1 9.2 9.3 9.4 9.5.',
    'Section 6 (1) (2) (3) (4) (5) (6) (7) (8) (9).',
    'Registration No. 8/2027/12345.',
    'Patna 800001 2027 onwards.',
    'In 2025 – 2026 – 2027.',
  ])('⚠ the cost of the plain rule: ten digits in a row are refused though harmless (reworded or declared): %s', (body) =>
    refuses(withBody(body), HI, ENDING),
  );
  it('a long run of stops between digits is judged at once', async () => {
    const started = Date.now();
    await checkPolicyFiles(withBody(`${'9 . . '.repeat(40)}x`, ['98765 43210']));
    expect(Date.now() - started).toBeLessThan(2000);
  });
  it('a toll-free number is seen too, since the plain rule: refused unless it is declared', async () => {
    await refuses(withBody('Call 1800 123 4567.'), HI, /ending in 4567/);
    await passes(withBody('Call 1800 123 4567.', ['1800 123 4567'], false));
  });
});

describe('the renderer', () => {
  it('is the one the site renders with: the version Astro uses, and the site sets no markdown option', () => {
    const astro = createRequire(import.meta.url)('astro/package.json') as { dependencies: Record<string, string> };
    const read = (name: string): string => readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', name), 'utf8');
    const own = JSON.parse(read('package.json')) as { devDependencies: Record<string, string> };
    expect(own.devDependencies['@astrojs/markdown-remark']).toBe(astro.dependencies['@astrojs/markdown-remark']);
    expect(read('astro.config.mjs')).not.toMatch(/\bmarkdown\s*:/);
  });
});

describe('the real folder', () => {
  const FOLDER = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/privacy-policy');
  it('holds nothing that may not be published', async () => {
    // Before the first publication the folder does not exist: git keeps no empty folder, and no other file may stand in it.
    const entries = existsSync(FOLDER) ? readdirSync(FOLDER, { recursive: true, withFileTypes: true }).filter((e) => !e.isDirectory()) : [];
    const files = Object.fromEntries(
      entries.map((e) => {
        const full = path.join(e.parentPath, e.name);
        return [path.relative(FOLDER, full).split(path.sep).join('/'), readFileSync(full, 'utf8')];
      }),
    );
    expect(await checkPolicyFiles(files)).toEqual([]);
  });
});
