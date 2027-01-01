---
baseline_commit: 8011fe805
---

# Story 2.9: The Privacy Policy Has a Page `[SURFACE]`

Status: done

**Decided:** DL1 to DL6 and the words W1 to W7, all as proposed (BigDev, `2027-01-01-775`). **Nothing is open for the build.** The counsel question is written, ⛔ not sent; it does not hold up the build.

<!--
v1.0 (2027-01-01) - CREATED by bmad-create-story 2.9 at 8011fe805 (= origin/main, fetched), worktree .claude/worktrees/2-9-privacy-page, branch
story/2-9-the-privacy-policy-has-a-page. Its upstream is origin/main: push the first time with an explicit refspec. No node_modules yet: `pnpm install` first.
NUMBERS, seen 2027-01-01 on every local and fetched branch and in every worktree: highest decision -774, highest ledger letter 2027-01-01p. The later lander renumbers.
Migration, permission key, flag, ADR, event type, dependency: NONE.
Everything below was READ. No test, build or gate was run, and no code or wording file was changed.
v1.1 (2027-01-01) - DL1 to DL6 and W1 to W7 decided (-775).
v1.2 (2027-01-01) - VALIDATED (bmad-create-story validate 2.9; read, plus small scripts; no test run): 14 corrections, BigDev "yes". No decision changed.
-->

## Story

As **a member, a family or a visitor**,
I want to read how the Trust uses personal data,
so that I know it before I agree, and can look it up later.

The text is counsel's and is not written here. This story builds the place for it and the ways to it.

## What was found

| # | Fact | Where |
|---|---|---|
| F1 | No screen of the app and no page of the site names a privacy policy | word search over `locales/`, `apps/mobile`, `apps/public/src` |
| F2 | ⛔ **Both app stores ask for it inside the app, not only on the store page.** Google also wants an open web page, not a PDF, with "privacy policy" in its title; the text must name the app or the Trust, a contact, and how long data is kept | Google Play "User Data"; Apple guideline 5.1.1 (i); both read 2027-01-01 |
| F3 | The law (DPDP Rules 2025, in force about 13 May 2027, a computed date): the contact is *"prominently"* published on the website or app (Rule 9), and so is the time for answering a complaint, at most 90 days (Rule 14 (3)) | the Gazette text, read 2027-01-01 |
| F4 | ⛔ The law also asks for a **notice with each request for consent** that can be understood *"independently of any other information"* (Act s.5; Rule 3 (a)). A policy page alone may not be that notice. Counsel's question | as F3 |
| F5 | The notice must be offered in English **or** a language of the Eighth Schedule; Hindi is one (Act s.5 (3)) | `docs/legal/`, the Act |
| F6 | ⛔ **The terms' way of publishing does not fit as it is.** One version holds ONE text, so `/terms?lang=hi` and `?lang=en` show the same language; its markdown has no tables; no screen or script publishes a version, only two API calls | `terms_and_conditions_versions`; `render-markdown.ts`; `apps/api/src/modules/terms-and-conditions/` |
| F7 | `/terms` shows **approved** versions only. Its "provisional" banner can never appear | `getEffectiveTc`; `tests/a11y/routes.ts`, `UNSCANNED_STATES` |
| F8 | The Trust is one body for every Pariwar, so there is one policy. The terms are one per Pariwar | `2026-11-20-468`; the terms table |
| F9 | The draft text is in the private repository only, because a draft on the public one could be taken for the real thing. A **published** text is public anyway | `2026-08-28-167` cl. 2 |
| F10 | Joining asks for one agreement, to the terms. The mobile number is asked before that, on the sign-in page | `(signup)/tc.tsx`; `(auth)/login.tsx` |
| F11 | A family agrees to the use of its data on the claim's consent page, which links to nothing | `(claim)/consent.tsx` |
| F12 | PRD FR-97 lists "privacy policy version" among the consent records. No code writes it | `prd.md` FR-97; `consent_records.ts` |
| F13 | ⛔ **CI does not run on a change of `.md` files only.** `ci.yml`'s `paths`, `scripts/ci-text-only.sh` and `.githooks/pre-push` all call them documentation; with a line in the decision log beside them, only three text gates run. Two policy files named `.md` would be published unchecked. A file named `.markdown` counts as code, and Astro reads it the same way | `printf 'apps/public/src/privacy-policy/v1.hi.md' \| bash scripts/ci-text-only.sh` says `true`; `.markdown` says `false` |
| F14 | ⛔ Astro turns an unquoted date at the top of a file into a timestamp: `2027-05-01` becomes `2027-05-01T00:00:00.000Z`. The `yaml` package leaves it a text, so a test can pass where the page is wrong | tried with the installed `js-yaml` 4.2.0 and `yaml` 2.9.0 |
| F15 | `detectNakedPii` does not see a phone number written with spaces or hyphens: `+91 98765 43210`, `98765-43210`, `0612-2345678`. With those between digits removed it sees all three. It never sees `1800 123 4567` | tried with its three patterns |

## Build decisions: ANSWERED 2027-01-01, all as proposed (`2027-01-01-775`)

| # | Question | **Decided** and its cost | Not chosen and its cost |
|---|---|---|---|
| DL1 | Where does the published text live? | **A: as two text files in the public site's own code, Hindi and English, added when counsel has approved them.** Git keeps who changed what and when; CI checks the real text. Cost: a change needs a normal code change and a deployment, and the text is visible on GitHub as well as on the site | B: a database register like the terms. A new table with two languages, its access rules, two API calls, two permissions, and still no screen to publish with. Several times the work, for a text that changes perhaps once a year |
| DL2 | May one language be published without the other? | **A: no. Both files of a version, or the page keeps showing the one before.** Cost: the Hindi, read by a person, can hold up the English | B: show the language that exists. A Hindi reader may get English |
| DL3 | Does joining ask for a separate agreement to the policy? | **A: not now. A link to it stands above the tick-box for the terms; counsel is asked whether the law wants more.** Cost: nothing records which version a member was shown; only the dates can tell. If counsel wants a tick-box, that is a later story, before go-live | B: a second compulsory tick-box now. It adds a condition to joining before counsel has said it is needed, and that is the Panel's to rule |
| DL4 | Where are the links? | **A: five places. The foot of every public page; the app's home page under "Terms & Conditions"; the sign-in page; the terms step of joining; the claim's consent page.** Cost: one more line on each | B: the foot of the site and the home page only. Nobody sees it before giving a number or agreeing |
| DL5 | Can a visitor read older versions? | **A: no. The page shows the newest; the older files stay in the code.** Cost: who asks for an old version gets it from staff | B: a list of older versions. There is none yet |
| DL6 | The words | **W1 to W7 below** | |

**§0 gate (Panel or ours):** ours. No one is told less, owed less, or asked for a new agreement. DL3 B would be the Panel's.

### The words (approved in both languages, `-775`; build them letter for letter)

| # | Where | English | Hindi |
|---|---|---|---|
| W1 | page title, footer, home page, sign-in page | Privacy Policy | गोपनीयता नीति |
| W2 | under the title | How the Trust collects, uses and protects your personal information. | ट्रस्ट आपकी व्यक्तिगत जानकारी कैसे लेता, उपयोग करता और सुरक्षित रखता है। |
| W3 | label | Version | संस्करण |
| W4 | label | In effect from | इस तिथि से प्रभावी |
| W5 | before publication, heading | The Privacy Policy is not published yet | गोपनीयता नीति अभी प्रकाशित नहीं हुई है |
| W6 | before publication, line | Please check back soon. | कृपया जल्द ही फिर से देखें। |
| W7 | joining (terms step) and the claim's consent page, the link | Privacy Policy: how we use your information | गोपनीयता नीति: हम आपकी जानकारी का उपयोग कैसे करते हैं |

## Policy meaning (AI-10-1)

No predicate that gates a member's access to a benefit is added or changed. Joining and filing a claim ask for exactly the agreements they ask for today. (With DL3 B it would be: *"you cannot join until you also agree to the Privacy Policy"*, and that sentence has not been checked against the Niyamavali.)

## Acceptance Criteria

**The page**

1. **Given** no published text, **when** anyone opens `/privacy`, **then** the page answers 200 in the site's frame with W1, W5 and W6 in the page's language, and nothing of a draft.
2. **Given** version 1 in both languages, **when** `/privacy?lang=hi` or `?lang=en` is opened, **then** the text is in that language, with its version and the date it took effect (written `01-05-2027`, Latin digits, in both languages), and its tables are real tables.
3. **Given** versions 1 and 2, both complete, **then** version 2 is shown. **Given** version 2 in one language only, **then** version 1 is still shown in both, and CI fails naming the missing file.
4. The page needs no JavaScript, no sign-in and no cookie, can be indexed, is cached like `/terms`, and reads with no sideways scrolling at 360 px, tables included.

**The text is checked**

5. CI fails, naming the file and the reason, when a policy file breaks one of the rules of Task 3.1: no partner in the other language, or another date or other contacts than the partner; a top part of any other form; a leftover of the draft; raw HTML or a first-level heading; or the contact called a "Data Protection Officer" or "DPO" (`2026-11-20-468`), in either language.
6. CI fails when a policy text holds an email address, mobile number, landline with its area code, or Aadhaar-like number that is not one of the contact details declared at the top of that file, also when it is written with spaces or hyphens. The declared ones pass. ⚠ A toll-free number (`1800 …`) is not seen; the person who adds the text reads for it.
7. A change that adds or edits nothing but policy files, with or without a line in the decision log, runs the whole CI.

**The ways to it**

8. Every public page's footer links to the policy beside the terms, in the page's language; a page in both languages has one link for each. The address is built from the language alone.
9. In the app, the four places of DL4 that are in the app (home, sign-in, the terms step, the claim's consent page) each open `/privacy` in the app's language. If the phone cannot open it, nothing breaks. A screen reader calls it a link.
10. Opening the link and coming back to the app, still running, loses nothing: the scrolled-to-the-end mark and the tick on the terms step, the number typed on the sign-in page, and the box on the claim's consent page are as they were.
11. No agreement is added, removed or reworded anywhere, and no consent record changes.

**Publishing**

12. `docs/legal-corpus-location.md` says, in a few lines, how an approved text gets on the page, and that a draft never does.

## Tasks / Subtasks

- [x] **Task 0: before any code**
  - [x] 0.1 BigDev answered DL1 to DL6 and W1 to W7: `2027-01-01-775`, committed alone. `2026-08-28-167` stands: drafts stay private, and only an approved text is copied here.
  - [x] 0.2 `git fetch`; rebase if main moved. `pnpm install` in the worktree.
  - [x] 0.3 The counsel question is WRITTEN: `_bmad-output/planning-artifacts/counsel-question-2027-01-01-2-9-privacy-policy-and-joining.md`. ⛔ Not sent.
- [x] **Task 1: words** (AC 1, 8, 9)
  - [x] 1.1 New namespace `privacy` (`locales/en/privacy.json`, `locales/hi/privacy.json`): `page_title`, `page_intro`, `version_label`, `effective_label`, `empty_title`, `empty_body` (W1 to W6). Register it in `packages/i18n/src/catalog.ts` in all four places (two imports, both catalogs, `KNOWN_NAMESPACES`) and in `microcopy.yaml`'s `copy_globs` beside `terms.json`.
  - [x] 1.2 `common.json`, both languages: `privacy.title` (W1), `privacy.link` (W7). A test holds `common:privacy.title` equal to `privacy:page_title`.
- [x] **Task 2: the page** (AC 1 to 4, 7)
  - [x] 2.1 Folder `apps/public/src/privacy-policy/`, files `v<N>.hi.markdown` and `v<N>.en.markdown`. ⛔ Never `.md` (F13). The version is the number in the file's name and stands nowhere else. The top part holds exactly this, the date and each contact in double quotes (F14). `contacts` holds only email addresses and phone numbers, the same in both files; a name or a postal address stands in the text:
    ```
    ---
    effective: "2027-05-01"
    contacts:
      - "name@example.org"
    ---
    ```
    ⛔ No policy text is committed by this story, and no other file goes into the folder; the explanation goes to Task 6.1.
  - [x] 2.2 `apps/public/src/lib/privacy-render.ts`, pure:
    - `pickPolicy(fileNames)`: from the names alone, the highest version that has both languages, or none. Compare versions as numbers.
    - the model: `hasContent`, `bodyFile` (the file whose text is shown, or null), `version`, `effective` (`DD-MM-YYYY`), `labels`. Field ids through `deriveFieldIds`, which throws on a key without an entry: `bodyFile` → `privacy_body`, `version` → `privacy_version`, `effective` → `privacy_effective`; `hasContent` and `labels` → `null`.
    - `renderPrivacyHtml(model)`: the empty section, or the version and date block. The policy text itself is not in it.
    - ⛔ While it runs it imports nothing but `./surface-fields.js`: the a11y job loads it (Task 4.3), and its loader breaks on `@twt/i18n` and the root of `@twt/contracts`. Types may be imported.
  - [x] 2.3 `apps/public/src/pages/privacy.astro`, thin, after `terms.astro`. `import.meta.glob('../privacy-policy/v*.markdown', { eager: true })` goes HERE, not in the lib: vitest runs without Astro's markdown. Render the chosen file's `<Content />` inside `.privacy-body`. No new dependency: Astro reads markdown itself, tables included. Same locale and branding lines as `terms.astro`, same literal `Cache-Control` and `Vary`.
  - [x] 2.4 Style through `:global(.privacy-body …)`. `th` and `td` get `overflow-wrap: anywhere` (as `.sahyog__table td` has it): the shell's `break-word` does not make a table narrower, and the draft has a table of four columns. ⛔ No scrolling box around a table: axe wants such a box reachable by keyboard.
- [x] **Task 3: the checks on the text** (AC 5, 6)
  - [x] 3.1 One pure function (file names + contents in, list of problems out) and a test that runs it over the real folder. An empty folder passes. It reads the top part itself, line by line, and refuses any other form; ⛔ no YAML package. The rules:

    | Refused | Must still pass |
    |---|---|
    | a file in the folder that is not named `v<N>.hi.markdown` or `v<N>.en.markdown`; a file without its partner; partners with another date or other contacts | a complete pair |
    | a top part of any other form: an unquoted or impossible date, another key, no contact | the form of Task 2.1 |
    | `[[`; `DRAFT` in capitals, as a whole word; a tick-box line (`- [ ]`, `- [x]`); an internal code (`FR-97`, `OQ-7`, `AR-48`) | "draft" in small letters (the app keeps drafts of registrations); a link `[text](https://…)` |
    | `<` followed by a letter, `/` or `!` (so also `<https://…>`: write a link as `[text](…)`); a line that starts with `# `, or is underlined with `===` | `## ` and lower; `<` before a number or a space |
    | "Data Protection Officer" in any case; `DPO` in capitals, as a whole word; डेटा संरक्षण अधिकारी; डाटा संरक्षण अधिकारी; डेटा प्रोटेक्शन ऑफिसर; डीपीओ | the declared `dpo@…` address; "Data Protection Board"; भारतीय डेटा संरक्षण बोर्ड |
    | an email or number of AC 6 that is not declared | the declared ones, in the text in any spacing |

  - [x] 3.2 For AC 6 run `detectNakedPii` from `@twt/contracts` twice, over the text and over a copy without the single spaces and hyphens between digits, and treat the declared contacts the same way. ⛔ Do not change `detectNakedPii`: other pages depend on it.
  - [x] 3.3 Both directions for every row (AI-11b-6), on made-up strings: one that must fail and the one beside it that must pass. AC 6: each form of F15.
  - [x] 3.4 `pickPolicy`: none, one complete, two complete, the newer one incomplete, version 10 after version 9; a `v1.hi.md` is not picked.
  - [x] 3.5 AC 7: a case in `scripts/ci-wiring/ci-wiring.test.ts`: the two policy files, alone and with `.decision-log.md`, are not text only.
- [x] **Task 4: registers that fail without the new page** (AC 4)
  - [x] 4.1 `packages/contracts/public-pages/public-vs-private-matrix.yaml`: surface `privacy`, route `/privacy`, `index`, `edge_cacheable`; fields `privacy_body`, `privacy_version`, `privacy_effective`, all `public`. And `'/privacy'` in the route list of `packages/contracts/tests/public-pages.test.ts`.
  - [x] 4.2 `apps/public/tests/integration/public-pages/scrape-test.spec.ts`: a `/privacy` leg, like the terms one, both states, over `renderPrivacyHtml`. The policy text is checked by Task 3, not here.
  - [x] 4.3 `apps/public/tests/a11y/routes.ts`: a case for `/privacy`, phase `any`. The state follows the folder (`readdirSync` + `pickPolicy`): no complete version, scan `empty`; one, scan `content`. Name the other one in `UNSCANNED_STATES` with the reason. So the real text is scanned on the day it is added.
  - [x] 4.4 `apps/public/COMPOSITION-CONTRACT.md` (both tables that list `/terms`) and `docs/ux/empty-skeleton-error-inventory.md` (a section after the `/terms` one).
  - [x] 4.5 `friction-budget.md`: a new block that starts `**Story 2.9 disposition (`, in the form of the Story 2.8 one. The `friction-budget` job fails without it, because `apps/mobile` and `apps/public` are touched. Say: one optional link in five places, nothing forced, nothing waits on it; the baseline is not changed.
- [x] **Task 5: the links** (AC 8 to 11)
  - [x] 5.1 `PublicShell.astro` footer: `privacyHref(lang)` and `privacyLabel(lang)` beside the terms', in both branches (one language, two languages). Extend `public-shell-terms-link.test.ts`; its terms assertions stay as they are, so the terms link stays first.
  - [x] 5.2 `privacyUrl(locale)` in `apps/mobile/lib/public-site.ts`, like `termsUrl`.
  - [x] 5.3 One component `apps/mobile/components/settings/PrivacyPolicyLink.tsx`, after `TermsEntry.tsx`: it takes WHICH words (`'title'` for W1, `'link'` for W7) and looks them up itself with `useT()`. ⛔ Not a label passed in: on `consent.tsx` `t` is `useClaimT()`, which reads the claim file only and would not find `privacy.link`. `accessible={true}`, `role="link"` (without it tamagui says "button"), `Linking.openURL` inside `try`.
  - [x] 5.4 Place it: home, directly after `<TermsEntry />`; `(auth)/login.tsx`, under the language switch; `(signup)/tc.tsx`, directly above the tick-box (below the "read to the end" line), W7; `(claim)/consent.tsx`, under the box, W7. ⛔ Nothing else in those files changes. ⛔ `consent.tsx` keeps ONE box.
  - [x] 5.5 Tests that hold the order of the home page and will fail: `announcement-channels-source-pins.test.ts`, `language-source-pins.test.ts`; and `offer-section-render.test.ts` needs the new component mocked. Change the expected order; do not loosen them.
  - [x] 5.6 New tests: the address in both languages; each place shows the link with its words and opens the right address; a failed open does not throw; AC 10 for the terms step, the sign-in page and the consent page.
- [x] **Task 6: documents** (AC 12)
  - [x] 6.1 `docs/legal-corpus-location.md`, a section "When a privacy policy is published": counsel approved it and the approval is in the decision log; a person read the Hindi; copy the two files as `v<N>.hi.markdown` and `v<N>.en.markdown` with the next number (⛔ not `.md`: CI would not run); quote the date, and let it be the day of the deployment or earlier, because the page shows the newest version at once; leave out the draft's banner, checklist, placeholders and internal codes; read for a toll-free number (AC 6); the tests pass; deploy; give the app stores `/privacy?lang=en` (Google looks for "privacy policy" in the title); then close the go-live rows that asked for it, with the version number.
  - [x] 6.2 A dated line at roster Row 8: the page exists, the contact is published when the text is. ⛔ No new row.
  - [x] 6.3 `docs/tone-review-checklist.md`: one row for W1 to W7.
- [x] **Task 7: proof**
  - [x] 7.1 Tests on the server `twt-test`, ⛔ never on the Mac. Touched packages first; the full run is the pull request's CI.
  - [x] 7.2 ⚠ The page WITH a text has nothing to show in CI until go-live. On the server, in an uncommitted copy: two made-up files with a table of four columns, long words in it, and a long list, build, `test:a11y`, and a look at 360 px in both languages. Record it, then confirm with `git status` that no made-up file is left.
  - [x] 7.3 Emulator, Hindi and English, font 1.0 and 2.0: the four places in the app, and TalkBack's word "link" on one of them. On the sign-in page also with the keyboard open.

### Review Findings

Code review 2027-01-01 (`bmad-code-review 2.9`), diff `8011fe805..4d81f5cc5`: Blind Hunter, Edge Case Hunter, Acceptance Auditor; none failed. The claims about the text checks were run again against the real source with made-up strings. ⛔ No test suite was run.

- [x] [Review][Patch] (medium) The sign-in page broke on a small phone: 360×640, Hindi, font 2.0, with the "valid number" line showing, the heading ran under the status bar. Without the new link it did not. **Decided** (BigDev, "1": check first, fix only if it breaks). Fixed: the page scrolls, is padded by the status bar, and one tap still presses a button with the keyboard open; seen again on the emulator; the 4 affected test files (62 tests), types and lint pass on `twt-test`. The dated line at `-780` records the change to `login.tsx`. [apps/mobile/app/(auth)/login.tsx]
- [x] [Review][Patch] (medium) Undeclared phone numbers pass (AC 6): spaced hyphen, two spaces, dot, slash, line wrap, `+91 (0)11 …`, and a number beside another ("0612-2345678 10 AM to 5 PM"); a declared number followed by "24x7" is refused. All digits are joined before matching. [apps/public/tests/privacy-policy-check.ts:73-102]
- [x] [Review][Patch] (medium) The checks read the raw markdown, not what the page shows: `**98765** 43210`, `98765\-43210`, `other\@…`, `&#64;`, `**Data Protection** Officer` and a `===` heading inside a quote or list all pass. Check the rendered text, with the site's own renderer (`@astrojs/markdown-remark`, installed already, would be named in devDependencies). [apps/public/tests/privacy-policy-check.ts:57,110-134]
- [x] [Review][Patch] (medium) The banned title passes as डेटा सुरक्षा अधिकारी, with a hyphen, in mixed forms, and as D.P.O. / डी.पी.ओ. (AC 5); the Data Protection Board must still pass. [apps/public/tests/privacy-policy-check.ts:61-68]
- [x] [Review][Patch] (medium) A policy with no text, or with English text in the Hindi file, passes and would be published. [apps/public/tests/privacy-policy-check.ts:114-134]
- [x] [Review][Patch] (low) A footnote puts an English "Footnotes" heading on the Hindi page; an indented block becomes a dark code box that scrolls sideways (AC 4). Refuse both. [apps/public/src/pages/privacy.astro:64]
- [x] [Review][Patch] (low) A declared contact need not appear in the text, so the page can name nobody, though the publishing steps say the list is what the text names. [apps/public/tests/privacy-policy-check.ts:131-133]
- [x] [Review][Patch] (low) Harmless text is refused: `DPO@example.org` in capitals, an address written `_name@…_`, a contact `+91 (0) 612-2345678`. [apps/public/tests/privacy-policy-check.ts:22,63,95]
- [x] [Review][Patch] (low) Pattern branches with no test although Task 3.3 is ticked: `NFR-`/`AC-`/`ADR-`, `<?`, `#` after a list marker, `DPOs`, the joiners and other dashes; the import guard sees one line only. [apps/public/tests/privacy-policy-check.test.ts; apps/public/tests/privacy-render.test.ts:97]
- [x] [Review][Patch] (low) The publishing steps do not say that the pull request also needs a friction-budget entry (any file under `apps/public/` does), so the first publication would fail CI. [docs/legal-corpus-location.md:49]
- [x] [Review][Patch] (low) The matrix and the composition contract say `/privacy` reads no database (it reads the Pariwar's branding and language, as other pages do); the matrix says any other number fails (a toll-free number does not). [packages/contracts/public-pages/public-vs-private-matrix.yaml:262,270; apps/public/COMPOSITION-CONTRACT.md:67]
- [x] [Review][Patch] (low) Two statements in the records are false: `-775` to `-777` do not stand on 7.23's branch (it has `-777` and `-782`, this branch has no `-777`, so nothing collides); the last fix also touched a public test. [.decision-log.md `-780` Status; this file, Debug Log and Completion Notes]
- [x] [Review][Defer] With large text on a small phone the keyboard covers "Send code", with or without this story; closing the keyboard shows it [apps/mobile/app/(auth)/login.tsx] — deferred, pre-existing (2.9-D1)
- [x] [Review][Defer] At font 2.0 the top of the digits in the sign-in number box is cut off [apps/mobile/app/(auth)/login.tsx] — deferred, pre-existing (2.9-D2)
- [x] [Review][Defer] `verify:matrix-inline` fails, with or without the review's changes; no CI job runs it [apps/public/scripts/verify-matrix-inline.mjs] — deferred, pre-existing (2.9-D3)

**Dismissed (6):** large text on the terms step (it already scrolls); `consent.tsx` indentation (as `contact.tsx`; CI runs no format check); older versions cannot be read (decided, DL5); a future date is not refused (the publishing steps set the rule, and CI cannot know the deployment day); "Draft" or "TBD" pass (the story fixes the list, and "draft" must pass); a terms text that fits the screen was not recorded as checked (the rule is unchanged and the link is inside the measured height).

**The fixes were read too (family 14)**, by Claude Sonnet 5.6 readers that wrote none of the code.
- **First reading** (blind, edge case, acceptance): the fixes had let `+91-11-2345-6789` through as a date, refused harmless numbering and officer headings, and left the heading sliding under the status bar after a scroll. Fixed.
- **Second reading** (two readers): the guessing of which digit groups make a phone number still left forms out (`(+91-11) 2345 6789`, `0612.234.5678`) and could hang on a contrived text. **Decided** (BigDev, "1"): one plain rule in its place. On the page, any ten or more digits with only spaces, dashes, brackets, stops or slashes between them are refused unless declared; real dates and web-address paths aside. Cost: harmless numbering in a row is refused and reworded. Not chosen: patch the shapes again; fix only the bracketed forms.
- **Last reading** (one new reader, then the same one over the small fixes it asked for): minor points only.

**This reads AC 6 more strictly than it was written:** its "⚠ A toll-free number is not seen" no longer holds, as a toll-free number is refused unless listed.

**Known limits, accepted:** an address written `name [at] example [dot] org`; a second line written short (`…6789/90`); a number of fewer than ten digits; a foreign number cannot be published at all; and a sentence saying there is no Data Protection Officer is refused like any other use of the words.

**Rebased for the pull request** onto `main` at `e9cbd4962`: the commit ids written above changed. `4d81f5cc5` is now `ad6ff3d2d`, and `91d50902f` is now `2d4935413`.

**Landed 2027-01-01:** PR #469, on `main` by fast-forward, `e9cbd4962..ca7e8c8c4`. The PR's run 53114018320 and `main`'s run 53115862534 passed, 57/57. `code-escrow-mirror` is red on this push as on the one before: its destination is not set (Story 0.3), older than this story. ⛔ Not deployed, and no policy is published.

## What the published text must say

For BigDev and counsel, not for the build. Collected from the go-live rows, so that one list goes to counsel with the draft.

| It must say | Asked by |
|---|---|
| A named contact and how to reach them, not called "Data Protection Officer". Recorded: a name and `dpo@aipwt.org` (⚠ that address itself reads as one; open since `-469`) | Rows 8, 53 (c); Rule 9 |
| How long an answer to a complaint may take, at most 90 days | Rule 14 (3) |
| The app's or the Trust's name; how data is protected; how long it is kept; how to have it deleted; who receives it | both app stores |
| Contacting a family about a claim sent back, and about a new death certificate | Row 19 |
| The texts sent when a claim is refused on suspicion or closed, and to the person who filed when the member was found alive | Row 22 (b) |
| Asking members who knew a member who died | Row 27 (b). ⚠ `-401` wants the nominee-link line (Row 31 (j)) NOT to say that members are asked about a death. The two must be squared |
| School or office and its dates; the people a member names; phone numbers matched, then discarded; the nominee-member link, in general words | Row 31 (b), (i), (j) |
| WhatsApp / Meta as a channel; SMS alerts | Rows 38 (b), 40 (f) |
| Partners and what they get, how long it is kept, where they process it | Row 54 (c) |
| The 90-day record of visits to a partner's form | Row 55 |
| That copies of ID documents are kept | Row 61 (d) |
| Field workers: what they and the officers see of a person who joins; registrations they start | Rows 64 (b), 65 (a) if counsel says so; 78 (c) |
| What is kept from DigiLocker: name, date of birth, photo, last four Aadhaar digits | Row 78, line of 2026-12-31 |
| Designation | Row 77 (b) |
| Google, for the app's notifications | Row 84 (d) |
| The person a member nominated may see and correct the record after a death, not erase it | `-423` Q2 A |

Rows were read by a word search for "privacy policy" and "privacy notice"; a row that asks in other words is not in this list. Search again when the text is finished.

## Dev Notes

### Files that change, and what must stay

| File | Today | Stays |
|---|---|---|
| `PublicShell.astro` | footer: trust name, terms link(s) | reads no session; the footer never uses the current URL (on `/invite` and `/peer-request` it carries a code) |
| `(signup)/tc.tsx` | the tick-box opens after the member scrolled to the end; a text that fits the screen counts as read | that rule. The link sits between the text and the box and makes the page a little longer: check both cases |
| `(auth)/login.tsx` | number, button, language switch; also the field worker's way in | the keyboard opens by itself; the error line clears on a language switch |
| `(claim)/consent.tsx` | one compulsory box, unticked; three others retired by ruling | its box, words, order and hint; `t` there is the claim file's |
| `(tabs)/index.tsx` | a long list of entries | every other entry and its order |
| `public-site.ts` | the one place for addresses of the public site | ⛔ no in-app web view; its header says why |

### Do not

- ⛔ Copy any text, even as a sample, from `docs/legal/`. This repository is public. Made-up text in tests only.
- ⛔ Reuse `terms_and_conditions_versions` or add a table, route, permission or flag.
- ⛔ Write the contact's name, address or the Trust's legal name into code or wording files. They come with the text.
- ⛔ Write a consent record, or use the unused types `dpdpa_data_processing` / `dpdpa_data_sharing` because their names fit.
- ⛔ Repair the terms page here: that is row `2-10`.
- The word gate fails on "user", "customer", "donor", "report", "receipt", "invoice" in wording files and in listed code files, comments included. `login.tsx` is one of them. The policy files are not in its list: the law's own words may need them.

### Facts about the tools

- Astro 6.4.8 is installed. Markdown files loaded with `import.meta.glob` give `frontmatter`, `Content`, `rawContent()`; `.markdown` is read like `.md`; tables are on by default (Astro 6 docs, looked up 2027-01-01). Raw HTML in such a file is passed through to the page; that is why AC 5 forbids it.
- `.dockerignore` drops `docs/` but not `apps/public/src`, so the files reach the image.
- The cached checks (`turbo.json`): `contracts:check-pii-scrape` already watches `apps/public/src/pages`. The public tests use the default inputs, which include the new folder.

### From earlier stories

- 2.8: the terms link was announced as "button" until `role="link"`; its unit test mocks tamagui the way the library behaves. Copy that mock. A fix after the review is read by someone else (family 14).
- 2.6: all display logic in a tested `.ts` file, the `.astro` file thin.
- 11a.1: a field on a public page that is not in the matrix fails the build.

### Other branches

6.44 changes `common.json`, `friction-budget.md`, `microcopy.yaml` and other claim screens: expect conflicts there, and keep both sides. 10.31, 14.10 and 7.23 are open. None was seen to change the screens or the shell. Look again at Task 0.2.

## Found, not part of this story

Items 1 and 2 are row `2-10` (`2027-01-01-776`). Item 3 is rows `2-11` (the website, `2027-01-01-778`) and `3-24` (the app, `2027-01-01-779`).

1. **The terms can be published in one language only** (F6). A Hindi reader gets whichever language was put in, also on the joining page, where they agree to it. **Needed before go-live.**
2. **Nobody can publish the terms without calling the API by hand**, and a table in them would come out as loose text (F6).
3. **Google also wants a web address where a person can ask for their account to be deleted** (its "User Data" page, read 2027-01-01). No page of the site offers it. The app has no screen for it either: the server part and the words exist (Story 3.12), and nothing uses them.

## Go-live

No new row. Publishing the text is what Rows 8, 19, 22, 27, 31, 38, 40, 53, 54, 55, 61, 77, 78 and 84 wait for, among other things (and 64 and 65, if counsel says so). "2-9 done" means the page exists, ⛔ not that a policy is published.

## References

- `_bmad-output/planning-artifacts/epics.md`, Stories 2.6, 2.8, 2.9; PRD FR-97, OQ-7
- `.decision-log.md`: `2027-01-01-775`, `2026-12-31-755` item 9, `2026-08-28-167`, `2026-11-20-468`, `2026-11-20-469`, `2026-10-24-401`
- `docs/adr/ADR-0023-tc-version-registry-pinning-public-render.md`; `docs/legal-corpus-location.md`; `docs/launch-gate-inventory/inventory-roster.md`
- DPDP Act 2023 ss.5, 6; DPDP Rules 2025 (G.S.R. 846(E)) Rules 3, 9, 14: https://egazette.gov.in/WriteReadData/2025/267650.pdf
- https://support.google.com/googleplay/android-developer/answer/10144311 ; https://developer.apple.com/app-store/review/guidelines/
- Story 2.8 file, for the links, the tests and the emulator pass

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), 2027-01-01.

### Debug Log References

- **Task 0.2:** `origin/main` had not moved since 8011fe805; no rebase. Tests ran on `twt-test` only (`~/work-2-9`, container `twt-2-9-pg` on 5499, stopped, kept for the code review).
- **Order of work:** tests and code were written in the same step, so there is no red run first. In its place **25 mutants**: 24 of the checks, the page's model, the footer link and the app's link, and one that takes the scroll out of the consent page. 24 were caught at once; one (`no joined pass`) survived, a case was added (`234 567 890 123`), and it is caught.
- **Suites, from the clean commit:** mobile 4,908; public 1,018 (22 skipped: two files that need a database, not touched here); i18n 205. Before the last fix, which touches only the app (corrected at the code review: `91d50902f` also added one line to `apps/public/tests/privacy-policy-check.test.ts`): contracts 2,195, the CI wiring 31, the wording gate's own 453, the friction gate's own 38. Lint and types of mobile and public, parity and length, the wording gate, the public-pages gate and the friction gate against `main` pass. ⛔ Not run: the other packages and the database suites; the pull request's CI runs them.
- **`a11y-axe`, twice:** the repository as it is (`/privacy` in state `empty`), and a throwaway copy with two made-up files (state `content`): both pass, ⛔ new exemption.
- **Task 7.2, 360 px, Chromium, built site, both languages:** version 1 with a table of four columns, 45-letter words in it and a list of 40: nothing scrolls sideways, the table is 312 px wide. Nor do nine other addresses with the new footer. The answer is 200 with the same cache header as the terms, and no cookie. The copy is deleted; no made-up file is left.
- **Static weight:** 14,666 bytes in all (ceiling 512,000), no JavaScript.
- **Emulator (Pixel_9, a made-up person, the real API from `twt-test`):**

| Place | hi 1.0 | hi 2.0 | en 1.0 | en 2.0 |
|---|---|---|---|---|
| Home, under the terms | seen | seen | seen | seen |
| Sign-in page | seen, also with the keyboard | seen, also with the keyboard | seen | seen |
| Terms step | seen | seen | seen | seen |
| Claim's consent page | seen | seen | seen | seen |

  The link opened our own page in Chrome, in Hindi. **AC 10**, out to Chrome and back: the number on the sign-in page, the open tick-box with its tick on the terms step, and the tick on the consent page were all as before; ⛔ consent record was written. **TalkBack:** "Privacy Policy: how we use your information. Link".
- **Two faults of this build, found on the phone and repaired:** on Home the link stood 19 dp further left than its neighbours; on the consent page it pushed "Continue" under "Call us" at font 2.0 (`-780`: the page scrolls now).
- **The keyboard covers the link on the sign-in page** while it is open. BigDev: leave it (`-780`).

### Completion Notes List

- 2027-01-01, create-story: ultimate context engine analysis completed - comprehensive developer guide created.
- **Built as decided.** `/privacy` shows the newest version that has both languages, from two files of the public site; none is published, and the page says so. Links in the five places. ⛔ Agreement, consent record, table, permission, flag or dependency added.
- **One step beyond the story's text, by BigDev's decision `-780`:** `consent.tsx` also got a scroll. Task 5.4 says nothing else changes there.
- **The check of AC 6 sees more than Task 3.2 asks, because AC 6 does:** `detectNakedPii` misses a landline whose area code starts with 1 to 5 (Delhi 011, Mumbai 022, Kolkata 033) and a number right after a hyphen or a full stop. The new function sees those, and also Hindi digits and an area code in brackets. `detectNakedPii` is not changed. It can refuse a harmless run of 10 to 12 digits; the message then names the last four.
- `<?` is refused with the other raw HTML, and `NFR-`, `AC-`, `ADR-` with the other internal codes.
- The check lives in `apps/public/tests/`, not in the site's code: nothing of it is needed while the site runs.
- **Found, older than this story:** the tick-box on the terms step sometimes stays locked at the end of the text: row `3-25` (`-781`). On the same page the terms' `&` is shown as `&#x26;` (noted in that row's stub).
- **For the code review:** decision ids `-775` to `-777` also stand on the branch of 7.23; the later lander renumbers. (Corrected at the code review: of these only `-777` stands there, and this branch has no `-777`; nothing collides.)
- **Code review, 2027-01-01** (Claude Sonnet 5.6): the text checks now read the page as it is shown, through Astro's own renderer (`@astrojs/markdown-remark`, installed already, now named in `devDependencies`: the one change to the story's "no new dependency"). They also refuse an empty file, a Hindi file that is not mostly Hindi, the same text twice, a declared contact the text does not name, footnotes and code blocks, and any ten or more digits in a row that are not declared (so the note above on "a harmless run of 10 to 12 digits" now reads: any harmless run of ten or more). The sign-in page scrolls. On `twt-test`: public 1,180 (22 skipped), contracts 2,195, mobile 4,908; lint, types, the PII scrape, the friction gate, CI wiring and the public build pass. The checks' rules were taken out one at a time, and each left without a test got one. ⛔ Not run: the other packages, the database suites, `a11y-axe` (no page changed).

### File List

- changed: `.decision-log.md`
- new: `_bmad-output/implementation-artifacts/2-9-the-privacy-policy-has-a-page.md`
- changed: `_bmad-output/implementation-artifacts/sprint-status.yaml`
- changed: `_bmad-output/implementation-artifacts/deferred-work.md`
- new: `_bmad-output/planning-artifacts/counsel-question-2027-01-01-2-9-privacy-policy-and-joining.md`
- changed: `_bmad-output/planning-artifacts/epics.md`
- changed: `apps/mobile/app/(auth)/login.tsx`
- changed: `apps/mobile/app/(claim)/consent.tsx`
- changed: `apps/mobile/app/(signup)/tc.tsx`
- changed: `apps/mobile/app/(tabs)/index.tsx`
- new: `apps/mobile/components/settings/PrivacyPolicyLink.tsx`
- changed: `apps/mobile/lib/public-site.ts`
- changed: `apps/mobile/tests/unit/announcement-channels-source-pins.test.ts`
- changed: `apps/mobile/tests/unit/language-source-pins.test.ts`
- changed: `apps/mobile/tests/unit/offer-section-render.test.ts`
- changed: `apps/mobile/tests/unit/language-screen-render.test.ts`
- new: `apps/mobile/tests/unit/privacy-policy-link-render.test.ts`
- changed: `apps/public/COMPOSITION-CONTRACT.md`
- changed: `apps/public/package.json`
- changed: `pnpm-lock.yaml`
- changed: `apps/public/src/layouts/PublicShell.astro`
- new: `apps/public/src/lib/privacy-render.ts`
- new: `apps/public/src/pages/privacy.astro`
- changed: `apps/public/tests/a11y/routes.ts`
- changed: `apps/public/tests/integration/public-pages/scrape-test.spec.ts`
- new: `apps/public/tests/privacy-policy-check.test.ts`
- new: `apps/public/tests/privacy-policy-check.ts`
- new: `apps/public/tests/privacy-render.test.ts`
- changed: `apps/public/tests/public-shell-terms-link.test.ts`
- changed: `docs/launch-gate-inventory/inventory-roster.md`
- changed: `docs/legal-corpus-location.md`
- changed: `docs/tone-review-checklist.md`
- changed: `docs/ux/empty-skeleton-error-inventory.md`
- changed: `friction-budget.md`
- changed: `microcopy.yaml`
- changed: `packages/contracts/public-pages/public-vs-private-matrix.yaml`
- changed: `packages/contracts/tests/public-pages.test.ts`
- changed: `packages/i18n/locales/en/common.json`
- new: `packages/i18n/locales/en/privacy.json`
- changed: `packages/i18n/locales/hi/common.json`
- new: `packages/i18n/locales/hi/privacy.json`
- changed: `packages/i18n/src/catalog.ts`
- new: `packages/i18n/tests/privacy-copy.test.ts`
- changed: `scripts/ci-wiring/ci-wiring.test.ts`

## Change Log

| Date | Change |
|---|---|
| 2027-01-01 | Story created (v1.0). DL1 to DL6 and W1 to W7 proposed. |
| 2027-01-01 | v1.1: all decided as proposed (`2027-01-01-775`). Row `2-10` minted for the terms (`-776`). |
| 2027-01-01 | v1.2: validated. The files are `.markdown`, so that CI runs on them; the friction entry; the quoted date; the link finds its own words; the rules for the text written out, "DPO" and spaced numbers included; tables at 360 px; seven smaller ones. No decision changed. |
| 2027-01-01 | Built; status review. The consent page scrolls, the sign-in link stays (`-780`); row `3-25` minted for a fault found on the terms step (`-781`). |
| 2027-01-01 | Code review: 12 fixes applied (the checks on the text read the shown page, with one plain rule for numbers; the sign-in page scrolls), 3 older faults deferred (2.9-D1 to D3). The fixes read three times. |
| 2027-01-01 | Landed (PR #469); status done. |
