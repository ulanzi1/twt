# Where the Trust's legal instruments live

**Short answer: ⛔ not in this repository, and that is deliberate.**

The Trust Deed, *Niyamavali*, Terms & Conditions, privacy policy and consent-gate copy are
version-controlled in a **separate private repository** — **`ulanzi1/twt-legal`** — which is their
**canonical home**.

Established 2026-08-28 by [Decision `2026-08-28-167`](../.decision-log.md#decision-2026-08-28-167),
as the mechanism satisfying the version-control requirement in
[`2026-08-21-144` cl.7(a)](../.decision-log.md#decision-2026-08-21-144).

---

## Why the split

| | `ulanzi1/twt` (this repo) | `ulanzi1/twt-legal` |
|---|---|---|
| Visibility | **PUBLIC** | **PRIVATE** |
| Holds the legal corpus? | ⛔ **No — excluded via `.gitignore`** | ✅ **Yes — canonical** |

⭐ **The instruments are UNEXECUTED, agent-drafted and unratified.** `trust-deed.md:7` says so on its
own face: *"**⚠️ DRAFT — NOT YET EXECUTED. NOT LEGAL ADVICE.** … It **must** be reviewed, corrected,
and settled by qualified Indian legal counsel and a chartered accountant."* The Deed was **prepared by
an agent, ⛔ not by counsel** (`2026-08-28-164` cl.1).

⇒ publishing them under the Trust's name on a **public** repo would invite a reader to take a **draft**
for the **operative instrument**. ⇒ they are excluded here and tracked there.

## ⛔ Two things not to do

1. ⛔ **Do not remove `docs/legal/` from `.gitignore`.** The absence **is** the control. A missing
   `docs/legal/` in this repo is ⛔ not a bug and ⛔ not an oversight.
2. ⛔ **Do not cite any of it as binding authority.** It is a **design reference** recording the
   Trust's intended operating model — ⛔ not an operative instrument.
   ⚠ A 2026-08-28 sweep found **348 citations across 54 files** in this repo, several treating the
   draft as **operative**, and **six in shipped code** (all comments). See
   `_bmad-output/planning-artifacts/deed-citation-alignment-sweep-2026-08-28.md`.
   ⭐ Citing the draft is legitimate; citing it **as though it binds**, with no qualifier, is not.

## Which record is which

- **Governance** — decisions, rulings, routing notes — lives **here**, in `.decision-log.md` and
  `_bmad-output/planning-artifacts/`.
- **Text** — the instruments themselves — lives in **`twt-legal`**.
- ⚠ **Amendments are drafting decisions:** routed and recorded **here** *before* the wording changes
  **there**. ⛔ The act of tracking never changes wording.

## When a privacy policy is published

The page is `/privacy` on the public site (Story 2.9, [Decision `2027-01-01-775`](../.decision-log.md#decision-2027-01-01-775)). It
shows a text only from `apps/public/src/privacy-policy/` in this repository, and that folder holds **only approved texts**. ⛔ A draft
never goes there: this repository is public, and a text in that folder is on the page at the next deployment.

1. Counsel has approved the text, and the approval is in `.decision-log.md`. A person has read the Hindi.
2. Copy both languages as `v<N>.hi.markdown` and `v<N>.en.markdown`, with the next number. ⛔ Not `.md`: CI does not run on a change
   of `.md` files. Both or neither: with one, the page keeps showing the version before, and CI fails. The older files stay.
3. The top of each file is exactly this, with the quotes, the same in both. `contacts` lists every email address and every phone number of
   ten digits or more that the text names, and nothing else. A short number (`112`, `1930`) is not listed, and a
   foreign number cannot be published. Each file names every one of them, in its text or behind a link: CI checks both ways.

   ```
   ---
   effective: "2027-05-01"
   contacts:
     - "name@example.org"
   ---
   ```

   The date is the day of the deployment or earlier: the page shows the newest version at once, whatever its date says.
4. Leave out the draft's title, banner, checklist, `[[…]]` placeholders and internal codes. Headings start at `##`; no HTML, no
   footnotes, and no indented or fenced blocks (a paragraph that starts with four spaces becomes a code box). The Hindi file is mostly
   Hindi.
   The contact is not called a Data Protection Officer (`2026-11-20-468`): the words are refused wherever they stand, also in a
   sentence that says there is none.
5. Any ten or more digits with only spaces, dashes, brackets, stops or slashes between them are refused unless they are a listed phone
   number. A date or a range of dates is not counted. A web address that starts `http` or `www` is not read across its stops and
   slashes (a mobile number or a 12-digit number written in one piece inside it is still read), so write one in full. Harmless numbering in a row, such as `9.1 9.2 9.3 9.4 9.5`, is
   refused too: put a comma or a word between. Digits that stand together are read as one number. A `1800 …` or
   `1860 …` number is listed like any other. Read the text once more for what the checks do not see: a number of fewer than ten digits, or a
   second line written short (`…6789/90`).
6. In the same pull request, add a block to `friction-budget.md` that starts `**Story <id> disposition (`, with an id no block uses yet
   (for example `privacy-v1`). Any file under `apps/public/` asks for it, and the `friction-budget` job fails without it.
7. The tests pass (`apps/public/tests/privacy-policy-check.test.ts` names the file and the reason when they do not). Deploy, and look
   at the page in both languages.
8. Give the app stores the address `/privacy?lang=en`: Google looks for "privacy policy" in the title.
9. Close the go-live rows that waited for the text, with the version number.

## Access

Counsel and trustees may be granted access to `twt-legal` as appropriate.
