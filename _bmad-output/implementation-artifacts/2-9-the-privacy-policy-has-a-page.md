---
baseline_commit: 8011fe805
---

# Story 2.9: The Privacy Policy Has a Page `[SURFACE]`

Status: ready-for-dev

**Decided:** DL1 to DL6 and the words W1 to W7, all as proposed (BigDev, `2027-01-01-775`). **Nothing is open for the build.** The counsel question is written, ⛔ not sent; it does not hold up the build.

<!--
v1.0 (2027-01-01) - CREATED by bmad-create-story 2.9 at 8011fe805 (= origin/main, fetched), worktree .claude/worktrees/2-9-privacy-page, branch
story/2-9-the-privacy-policy-has-a-page. Its upstream is origin/main: push the first time with an explicit refspec. No node_modules yet: `pnpm install` first.
NUMBERS, seen 2027-01-01 on every local and fetched branch and in every worktree: highest decision -774, highest ledger letter 2027-01-01p. The later lander renumbers.
Migration, permission key, flag, ADR, event type, dependency: NONE.
Everything below was READ. No test, build or gate was run, and no code or wording file was changed.
v1.1 (2027-01-01) - DL1 to DL6 and W1 to W7 decided (-775).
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
2. **Given** version 1 in both languages, **when** `/privacy?lang=hi` or `?lang=en` is opened, **then** the text is in that language, with its version and the date it took effect, and its tables are real tables.
3. **Given** versions 1 and 2, both complete, **then** version 2 is shown. **Given** version 2 in one language only, **then** version 1 is still shown in both, and CI fails naming the missing file.
4. The page needs no JavaScript, no sign-in and no cookie, can be indexed, is cached like `/terms`, and reads with no sideways scrolling at 360 px, tables included.

**The text is checked**

5. CI fails, naming the file and the reason, when a policy file: has no partner in the other language; disagrees with it on version or date; still holds a placeholder (`[[`) or the word DRAFT; contains raw HTML or a first-level heading; or calls the contact a "Data Protection Officer" (`2026-11-20-468`), in either language.
6. CI fails when a policy text holds an email address, phone number or Aadhaar-like number that is not one of the contact details declared at the top of that file. The declared ones pass.

**The ways to it**

7. Every public page's footer links to the policy beside the terms, in the page's language; a page in both languages has one link for each. The address is built from the language alone.
8. In the app, the five places of DL4 that are in the app (home, sign-in, the terms step, the claim's consent page) each open `/privacy` in the app's language. If the phone cannot open it, nothing breaks. A screen reader calls it a link.
9. Opening the link and coming back loses nothing: the scrolled-to-the-end mark and the tick on the terms step, the number typed on the sign-in page, and the box on the claim's consent page are as they were.
10. No agreement is added, removed or reworded anywhere, and no consent record changes.

**Publishing**

11. `docs/legal-corpus-location.md` says, in a few lines, how an approved text gets on the page, and that a draft never does.

## Tasks / Subtasks

- [ ] **Task 0: before any code**
  - [x] 0.1 BigDev answered DL1 to DL6 and W1 to W7: `2027-01-01-775`, committed alone. `2026-08-28-167` stands: drafts stay private, and only an approved text is copied here.
  - [ ] 0.2 `git fetch`; rebase if main moved. `pnpm install` in the worktree.
  - [x] 0.3 The counsel question is WRITTEN: `_bmad-output/planning-artifacts/counsel-question-2027-01-01-2-9-privacy-policy-and-joining.md`. ⛔ Not sent.
- [ ] **Task 1: words** (AC 1, 7, 8)
  - [ ] 1.1 New namespace `privacy` (`locales/en/privacy.json`, `locales/hi/privacy.json`): `page_title`, `page_intro`, `version_label`, `effective_label`, `empty_title`, `empty_body` (W1 to W6). Register it in `packages/i18n/src/catalog.ts` in all four places (two imports, both catalogs, `KNOWN_NAMESPACES`) and in `microcopy.yaml`'s `copy_globs` beside `terms.json`.
  - [ ] 1.2 `common.json`, both languages: `privacy.title` (W1), `privacy.link` (W7). A test holds `common:privacy.title` equal to `privacy:page_title`.
- [ ] **Task 2: the page** (AC 1 to 4)
  - [ ] 2.1 Folder `apps/public/src/privacy-policy/`, files `v<N>.hi.md` and `v<N>.en.md`. Front matter: `version`, `effective` (`YYYY-MM-DD`), `contacts` (a list of text). ⛔ No policy text is committed by this story; a `README.md` there would be read by the glob, so the explanation goes to Task 5.
  - [ ] 2.2 `apps/public/src/lib/privacy-render.ts`, pure: from the loaded files pick the highest version that has both languages; build the model (`hasContent`, `version`, `effective`, `labels`); `privacySurfaceFieldIds` through `deriveFieldIds`, as `tc-render.ts` does.
  - [ ] 2.3 `apps/public/src/pages/privacy.astro`, thin, after `terms.astro`. `import.meta.glob('../privacy-policy/v*.md', { eager: true })` goes HERE, not in the lib: vitest runs without Astro's markdown. Render the chosen file's `<Content />`. No new dependency: Astro reads markdown itself, tables included. Same locale and branding lines as `terms.astro`, same literal `Cache-Control` and `Vary`.
  - [ ] 2.4 Style through `:global(.privacy-body …)`. Table cells wrap. ⛔ No scrolling box around a table: axe wants such a box reachable by keyboard.
- [ ] **Task 3: the checks on the text** (AC 5, 6)
  - [ ] 3.1 One pure function (file name + content in, list of problems out) and a test that runs it over the real folder. An empty folder passes. Use `detectNakedPii` from `@twt/contracts` for AC 6.
  - [ ] 3.2 Both directions for each rule (AI-11b-6), on made-up strings: one that must fail and one near it that must pass: a complete pair; the declared contact; a link `[text](https://…)`; the word "draft" inside another word. The Hindi for "Data Protection Officer": take the forms from the private Hindi text and list them in the test.
  - [ ] 3.3 The selection of Task 2.2: none, one complete, two complete, the newer one incomplete, version 10 after version 9.
- [ ] **Task 4: registers that fail without the new page** (AC 4)
  - [ ] 4.1 `packages/contracts/public-pages/public-vs-private-matrix.yaml`: surface `privacy`, route `/privacy`, `index`, `edge_cacheable`; fields for the text, version and date, all `public`. And `'/privacy'` in the route list of `packages/contracts/tests/public-pages.test.ts`.
  - [ ] 4.2 `apps/public/tests/integration/public-pages/scrape-test.spec.ts`: a `/privacy` leg, like the terms one, both states.
  - [ ] 4.3 `apps/public/tests/a11y/routes.ts`: a case for `/privacy`. The state follows the folder: no text, scan `empty`; a text, scan `content`. Name the other one in `UNSCANNED_STATES` with the reason. So the real text is scanned on the day it is added.
  - [ ] 4.4 `apps/public/COMPOSITION-CONTRACT.md` (both tables that list `/terms`) and `docs/ux/empty-skeleton-error-inventory.md` (a section after the `/terms` one).
- [ ] **Task 5: the links** (AC 7 to 10)
  - [ ] 5.1 `PublicShell.astro` footer: `privacyHref(lang)` and `privacyLabel(lang)` beside the terms', in both branches (one language, two languages). Extend `public-shell-terms-link.test.ts`; its terms assertions stay as they are.
  - [ ] 5.2 `privacyUrl(locale)` in `apps/mobile/lib/public-site.ts`, like `termsUrl`.
  - [ ] 5.3 One component `apps/mobile/components/settings/PrivacyPolicyLink.tsx`, after `TermsEntry.tsx`: label passed in, `accessible={true}`, `role="link"` (without it tamagui says "button"), `Linking.openURL` inside `try`.
  - [ ] 5.4 Place it: home, directly after `<TermsEntry />`; `(auth)/login.tsx`, under the language switch; `(signup)/tc.tsx`, between the text and the tick-box, W7; `(claim)/consent.tsx`, under the box, W7. ⛔ Nothing else in those files changes. ⛔ `consent.tsx` keeps ONE box.
  - [ ] 5.5 Tests that hold the order of the home page and will fail: `announcement-channels-source-pins.test.ts`, `language-source-pins.test.ts`; and `offer-section-render.test.ts` needs the new component mocked. Change the expected order; do not loosen them.
  - [ ] 5.6 New tests: the address in both languages; each place shows the link with its words and opens the right address; a failed open does not throw; AC 9 for the terms step, the sign-in page and the consent page.
- [ ] **Task 6: documents** (AC 11)
  - [ ] 6.1 `docs/legal-corpus-location.md`, a section "When a privacy policy is published": counsel approved it and the approval is in the decision log; a person read the Hindi; copy the two files with the next version number; leave out the draft's banner, checklist and placeholders; the tests pass; deploy; then close the go-live rows that asked for it, with the version number.
  - [ ] 6.2 A dated line at roster Row 8: the page exists, the contact is published when the text is. ⛔ No new row.
  - [ ] 6.3 `docs/tone-review-checklist.md`: one row for W1 to W7.
- [ ] **Task 7: proof**
  - [ ] 7.1 Tests on the server `twt-test`, ⛔ never on the Mac. Touched packages first; the full run is the pull request's CI.
  - [ ] 7.2 ⚠ The page WITH a text has nothing to show in CI until go-live. On the server, in an uncommitted copy: two made-up files with a wide table and a long list, build, `test:a11y`, and a look at 360 px in both languages. Record it, then confirm with `git status` that no made-up file is left.
  - [ ] 7.3 Emulator, Hindi and English, font 1.0 and 2.0: the four places in the app, and TalkBack's word "link" on one of them. On the sign-in page also with the keyboard open.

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
| `(claim)/consent.tsx` | one compulsory box, unticked; three others retired by ruling | its box, words, order and hint |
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

- Astro 6.4.8 is installed. Markdown files loaded with `import.meta.glob` give `frontmatter`, `Content`, `rawContent()`; tables are on by default (Astro 6 docs, looked up 2027-01-01). Raw HTML in such a file is passed through to the page; that is why AC 5 forbids it.
- `.dockerignore` drops `docs/` but not `apps/public/src`, so the files reach the image.
- The cached checks (`turbo.json`): `contracts:check-pii-scrape` already watches `apps/public/src/pages`. The public tests use the default inputs, which include the new folder.

### From earlier stories

- 2.8: the terms link was announced as "button" until `role="link"`; its unit test mocks tamagui the way the library behaves. Copy that mock. A fix after the review is read by someone else (family 14).
- 2.6: all display logic in a tested `.ts` file, the `.astro` file thin.
- 11a.1: a field on a public page that is not in the matrix fails the build.

### Other branches

6.44 changes `common.json` and other claim screens, 10.31 and 14.10 are open. None was seen to change the files above. Look again at Task 0.2.

## Found, not part of this story

Items 1 and 2 are row `2-10` (`2027-01-01-776`). Item 3 has ⛔ row; BigDev says whether it should.

1. **The terms can be published in one language only** (F6). A Hindi reader gets whichever language was put in, also on the joining page, where they agree to it. **Needed before go-live.**
2. **Nobody can publish the terms without calling the API by hand**, and a table in them would come out as loose text (F6).
3. **Google also wants a web address where a person can ask for their account to be deleted** (its "User Data" page, read 2027-01-01). No page of the site offers it. Whether the helpline or the leaving page answers this was not looked into.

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

### Debug Log References

### Completion Notes List

- 2027-01-01, create-story: ultimate context engine analysis completed - comprehensive developer guide created.

### File List

## Change Log

| Date | Change |
|---|---|
| 2027-01-01 | Story created (v1.0). DL1 to DL6 and W1 to W7 proposed. |
| 2027-01-01 | v1.1: all decided as proposed (`2027-01-01-775`). Row `2-10` minted for the terms (`-776`). |
