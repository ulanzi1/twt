# Epic 11b validation gates — the Real Data Test (UX-DR69) and the Accessibility Audit (UX-DR70)

> **Story 11b.8** (`_bmad-output/implementation-artifacts/11b-8-real-data-test-gate-accessibility-audit-gate.md`) ·
> Decision [`2026-12-19-615`](../../.decision-log.md#decision-2026-12-19-615) (author-commit, BigDev) ·
> launch-gate roster **Row 73** `ux-dr69-real-data-test-epic-11b` and **Row 74** `ux-dr70-accessibility-audit-epic-11b`.
> Evidence artefacts: `_bmad-output/research/epic-11b-validation-gates-evidence/`. Participant protocol (drafts):
> `_bmad-output/research/epic-11b-validation-gates-protocol/`.
>
> ⚠ **What this file is.** The record of what was RUN and what it showed, and of what was ⛔ NOT run and who owns it. A leg
> is described in exactly one of four states (DL1): **MET** (evidence linked) · **RUN — FAILED** (evidence linked,
> remediation owner named) · **⏳ OPEN** (not run; owner named) · **NOT RUN** (with the reason). ⛔ No leg here is called
> passed, closed, met or validated without its evidence. ⛔ No real member, contributor or nominee data appears anywhere in this
> file or its evidence folder — every name is synthetic (DL5).

---

## §1 — The gates, verbatim

**UX-DR69** (`epics.md`): *"Real Data Test gate. Render Sahyog List + Yogdaan Bahi with 300+ real records exercising
disambiguation surfaces, on desktop 1280px AND mobile 360px canonical validation device, throttled cellular + slow CPU.
Behavioral success criteria: identify correct record, understand status at a glance, recover from mismatch. Gate before final
palette + spacing values commit and before Phase-1 launch."*

**UX-DR70** (`epics.md`): *"Accessibility audit gate. axe-core on every page in CI (failures block PR merge); manual
TalkBack-Hindi + NVDA + VoiceOver per Tier-1 surface; keyboard-only completion per Tier-1 journey; color-blindness simulation
(deuteranopia, protanopia); 150% zoom; equivalence test. Gate before Phase-1 launch."*

**NFR-20** (`epics.md`): *"WCAG 2.1 AA launch-blocker for member-app primary flows (signup, KYC, My Pool, payment, claim filing)
and public-site primary nav + Niyamavali + Sahyog pages. Acceptable v1 gaps (fix in v1-S/v2): admin-UI trustee-only screens,
FR-58A export rendering."*

**NFR-22**: *"Pre-launch accessibility audit gates Phase 2."*

**The epic's acceptance criteria** (`epics.md` Story 11b.8): *"**Real Data Test**: 300+ representative records (real or
representative synthetic) render on 360px viewport under throttled cellular + slow CPU configured per Story 0.10 canonical
device; behavioral success criteria validated by Sushil-class + Reena-class users: (a) identify a correct record; (b) understand
the record's status; (c) recover from a mismatch / wrong record **And** **Accessibility audit gate**: comprehensive audit per
Story 0.10 P0-2c findings + Story 1.17 design system accessibility rules; screen-reader navigation works across the surfaces;
ARIA landmarks + roles consistent; keyboard-only flows complete; assistive-tech tested with VI member-class participants **And**
results are recorded in `_bmad-output/research/epic-11b-validation-gates.md` with screenshots / video / participant transcripts;
gates failing → remediation required before Epic 11b publishes **And** the gates appear in Story 0.15 launch-gate inventory with
named owners + closure criteria + target dates"*

**UX spec § Testing Strategy → Accessibility Audit:** *"**Manual screen-reader testing:** TalkBack with Hindi voice on the
canonical validation device + NVDA with English on Windows + VoiceOver on iOS — tested for each Tier-1 member surface and each
operator surface. **Keyboard-only navigation:** complete each Tier-1 journey with no mouse; complete each operator journey with
no mouse. … **Equivalence test:** … a screen-reader user, keyboard-only user, reduced-motion user, and high-contrast user can
each complete every Tier-1 journey with the same functional outcome as the default-mode user."*

**UX spec § Testing Strategy → Real Data Test:** *"Behavioral success criteria: the test passes when a member can: 1. Identify
the correct record among visually similar duplicates (same name, same date, different schools). 2. Understand the status of any
record at a glance … 3. Recover from a mismatch … Speed (locating a specific contribution in under 10 seconds on mobile) remains
guidance — useful for sizing the surface but not the only test. A 12-second resolution that produces correct identification +
clear status + recoverable mismatch is a pass; a 6-second resolution that produces wrong record + ambiguous status is a fail."*

**The ratified performance texts — ⛔ none is a public page-load budget (DL4):**
- PRD §8 Performance (NFR-1..3) — member app only: *"App cold start < 3 s … My Pool render < 500 ms p95 … UPI Intent launch < 1 s p95"*.
- UX spec § *Performance Contracts for Virtualized Lists*: *"`<ContributionListTable>` (Sahyog List + Personal Contribution
  History) | 10k rows | 50k rows | Bihar mid-range Android (Snapdragon 4-series); 3G throttled"* and *"The Real Data Test
  scenario (300+ records exercising disambiguation) is the floor; full-scale validation is at this 10k/50k contract."* (`-168`
  cl.3's annotation: *"A public surface tops out at 10,000 rows by construction."*)

---

## §2 — The measurement profile (DL4; BigDev Q4: *"Lighthouse Slow 4G, 4x CPU"*)

⚠ **An emulated stand-in on a developer machine; ⛔ not the canonical validation device.** No canonical device file exists
(§11 (b)); Row 73 (b) carries the real-device run.

| Setting | Value | Applied by |
|---|---|---|
| Network | HTTP RTT 562.5 ms, down 1,474.56 Kbps, up 675 Kbps (Lighthouse "Slow 4G", DevTools method) | CDP `Network.emulateNetworkConditions` (bytes/s) |
| CPU | 4× slowdown | CDP `Emulation.setCPUThrottlingRate` |
| Mobile viewport | 360×800, DPR 2, `isMobile`, `hasTouch` | Playwright context |
| Desktop viewport | 1280×800, DPR 1, same network + CPU throttle | Playwright context |
| Cache | cold — a new browser context per run | — |

Source of the figures: Lighthouse `docs/throttling.md` (*"Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps
up) · Active 4x CDP slowdown"*), checked 2026-12-19.

Stated in terms:
- **Departure:** Slow 4G is a recorded departure from the UX spec's *"3G throttled"*.
- **The throttle covers the browser ↔ SSR hop only.** The SSR → API hop is local and unthrottled.
- **A 4× slowdown on an Apple-silicon Mac is still far faster than a Snapdragon 4-series phone.** Timings here are a floor on
  the real cost, ⛔ an estimate of it.
- **The name decrypt runs on the in-process FAKE KMS** (`KMS_TEST_MODE=fake`); a Cloud KMS round-trip is ⛔ on the measured path.
  Which boot ran, and whether the KMS audit hook was present, is recorded with each run in §5.

**Pass rule for the automated half (per page × viewport × posture, median of 5 cold runs):** (1) time to the last rendered
record row ≤ 4.0 s — the AUTHOR's threshold borrowing the Core Web Vitals LCP "poor" boundary, ⛔ a ratified figure; 2.5–4.0 s
is **AMBER**, ⛔ a fail; (2) no horizontal page scroll at 360 (`scrollWidth <= 360`); (3) every record reachable through the
surface's own paging, with ⛔ no row lost or repeated at a page seam. Transfer bytes and long-task totals are recorded, ⛔
budgeted. Records use `@twt/measured-validation`'s shape; the record's own `pass` (`p95 < budgetMs`) is ⛔ the DL4 verdict, which
is written beside each record.

---

## §3 — The surfaces and postures (DL2)

**Public (`apps/public`) — Tier-1 (NFR-20 names "Sahyog pages"):** `/sahyog` (Live / Closed / Verified sections, filters);
`/sahyog-vivran/[driveToken]` (the contributor list, the message block, the family memorial block).
**Member app (`apps/mobile`) — Tier-1:** the drive list (fourth tab), drive detail, the live contributor list,
`SahyogVivranEntry` (home), memorial authorship (`app/(memorial)/*`).
**Admin (`apps/admin`) — operator surfaces:**

| Screen | Permission key → holders | Trustee-only? | A defect there |
|---|---|---|---|
| memorial review `/p/$pariwarId/memorial-reviews[/$submissionId]` | `memorial.review` → `trustee_panel` | yes | recorded with an owner; ⛔ blocking (NFR-20 carve-out) |
| take-down + kinship removal `/p/$pariwarId/memorial-takedowns[/$poolId]` | `memorial.takedown` → `helpline_operator` | no | holds Row 74 open |
| Sahyog totals strip (on `/p/$pariwarId/reconciliation-review`) | `reconciliation.review` → `pariwar_admin` + `finance_officer` | no | holds Row 74 open |
| drive target `/p/$pariwarId/drive-target` | `pariwar.manage_drive_target` → `pariwar_admin` | no | holds Row 74 open |
| nominee-bank masking `/p/$pariwarId/nominee-bank-masking` | `pariwar.manage_nominee_bank_masking` → `super_admin` only | ⛔ a trustee role by name | holds Row 74 open |

`super_admin` holds every key by auto-derive; "trustee-only" reads past it (BigDev Q2: *"Yes, except trustee-only"*).

**Postures (public):** (i) **as shipped** — deceased names unnamed (11b.9 fail-closed: no publication clause row), nominee
account-holder names shown (no clause gate on that field), the memorial switch off; (ii) **as it will look once named** —
deceased names present, the memorial block present. Posture (ii) exists only in a test database (the story's throwaway local
Postgres) or a stub API — ⛔ never in a real environment.

**Out of scope, caught later:** In Memoriam (Story 11b.6) and the member-app memorial (`11b-5c`) are not built — Rows 73 (f) and
74 (j) re-run every leg over each before it goes live. **Out entirely:** the **Yogdaan Bahi** half of UX-DR69 — ⏳ OPEN with ⛔ no
owning story (§11 (f)).

---

## §4 — The disambiguation scenarios (DL6)

`Member ID` and `HRMS` have ⛔ no substrate (`-168` cl.3); the scenarios are re-posed against fields that exist, at the PUBLIC
name form (FULL NAME, `-174` / `-175`). A `/sahyog` row shows the nominee account-holder name in BOTH postures and carries ⛔ no
per-row stage word — the stage is the SECTION heading.

- **S1** — two drives for deceased members with the same full name, different districts: can the person tell which is which?
- **S2** — same name, same district, different closed dates / pool codes.
- **S3** — looking for a drive by the deceased's name in posture (i), where that name is unnamed: do they understand why, and
  find it by district / closed-date filters or the nominee name?
- **S4** — *"is my contribution listed?"* on a drive where two contributors share my full name.
- **S5** — a wrong drive opened from the list: back to the list with the filters kept? (browser Back AND the in-page link)
- **S6** — status at a glance: the section a row sits in (Live / Closed / Verified).

Two foreseeable findings are MEASURED, ⛔ assumed: **(d)** S4 may be unanswerable by design (a contributor row carries a name and
nothing else — any added field is a disclosure change, the Panel's); **(e)** the Vivran back link is a bare `/sahyog` (drops
filters and `?lang=hi`). Reachability results: §5. The behavioural half is Row 73 (c), ⏳ OPEN.

---

## §5 — Real Data Test results

**Run:** 2026-12-19, by the dev agent (Task 5.4), on the story's throwaway Postgres (`:5488`), one fresh Pariwar per posture.
Records: `-evidence/real-data/records-{i,ii}.md` (`@twt/measured-validation` shape — 58 and 56 records); results with every
sample, the DL4 verdict per page and the S1–S6 outcomes: `results-{i,ii}.json`; the worlds: `manifest-{i,ii}.json`; abuse
counters during each run: `api-close-{i,ii}.json`. **SIMULATED data, real stack:** synthetic Latin-script names only
(`isEnglishScriptName` asserted on every one); real API + Postgres + the built public server; the in-process **fake KMS** with
**⛔ no KMS audit hook** (asserted, in the manifest); rate ceilings pinned at 100000 (read back from the booted config).

**The worlds (per posture):** (i) 326 drives — 6 live / 200 closed / 120 verified; (ii) 328 — 6 / 202 (incl. 2 memorial
pools) / 120. One live drive with **330 confirmed contributors** (real `members` + encrypted KYC rows; 6 unnamed on purpose; two
same-name pairs, one across the page-1/2 seam; a 200-character name), 376 assigned. Verified = pool state `settled`, which has ⛔
no production producer (§11 (e)). Raw inserts (confirmation events, roster rows, freeze commits, the alert, the memorial pools'
close / posting / bank rows) are listed in each manifest; members, KYC, mobile + blind index, the nominee declaration, handover,
Send, review and take-down use the real writers.

**Which tree each build came from (stated, ⛔ smoothed):** posture (i) was built BEFORE commit `617e14fd` (the reflow fix);
posture (ii) from source identical to `617e14fd`. ⛔ Nothing was re-run to get green.

| List (median of 5 cold throttled runs, ms) | Pages | (i) 360 | (i) 1280 | (ii) 360 | (ii) 1280 |
|---|---|---|---|---|---|
| `/sahyog` unfiltered | 14 | 1277–2827 (p.12 AMBER) | 1209–2982 (p.11, 14 AMBER) | 1283–2326 | 1275–2494 |
| `?district=Patna` | 2 | ~1290 | ~1290 | ~1277 | ~1281 |
| `?closedFrom=2026-08-24&closedTo=2026-10-05` | 3 | ~1295 | ~1295 | ~1280 | ~1280 |
| `?poolCode=C` | 2 | ~1290 | ~1275 | ~1277 | ~1280 |
| `?poolCode=<S2 canonical>` | 1 | 1269 | 1286 | 1270 | 1273 |
| Vivran, the live drive's contributors | 7 | 1178–1229 | 1179–1240 | 1169–1221 | 1178–1233 |

**DL4 verdict, beside the records:**
- **Rule 1 (time to the last record row ≤ 4.0 s):** within on EVERY page, both postures, both viewports; **AMBER** (2.5–4.0 s) on
  three posture-(i) `/sahyog` pages. LCP ≈ 25 ms after time-to-list; transfer 12–48 KB per page; longest median long-task total
  273 ms (recorded, ⛔ budgeted).
- **Rule 2 (no horizontal page scroll at 360):** posture (i) — **RUN — FAILED** on all 22 `/sahyog` pages (scrollWidth 868–950),
  remediated by `617e14fd` (each table scrolls inside its own region; owner BigDev — fixed); posture (ii) — 360 on every page.
  Vivran — 360 in both postures, 200-character names included. The same check now runs in CI on every route and state (`a11y-axe`).
- **Rule 3 (every record reachable, ⛔ row lost or repeated at a seam):** held for every list, at both viewports, in both postures.

**S1–S6 — reachability** (the behavioural half is Row 73 (c), ⏳ OPEN):
- **S1** both same-name rows reachable; the district filter separates them (the deceased name is absent in (i), present in (ii)).
- **S2** same name and district: the pool code and the closed date each separate them.
- **S3** found by district + closed date, the nominee name on the row; the deceased name absent in (i).
- **S4 — RUN — FAILED (behavioural criterion 1), ROUTED** (DL6 (d)): both same-named contributor rows are present with IDENTICAL
  markup, on one page and across a page seam — they cannot be told apart from the page. Any added field is a disclosure change
  (the Panel's): `deferred-work.md` `11b.8-D9`.
- **S5** browser Back kept `district=Patna&lang=hi` and the row. **The in-page back link — RUN — FAILED, RE-OWNED** (DL6 (e)):
  `href="/sahyog"` lands with no filters and `lang="en"` (`11b.8-D8`). In posture (i) at 360 a tap on the drive link was
  intercepted by another cell (the pre-`617e14fd` overflow), so the harness used the keyboard and recorded it.
- **S6** each live / closed / verified row sits in its section.

**Outside the rules:** the `/sahyog` API slows with page depth (~150 ms → ~1.5–1.9 s at pages 12–14, unthrottled) — `11b.8-D10`;
a `pg` "client.query() while already executing" warning from inside the API — `11b.8-D17`.

**Not run:** the UX spec's 10k / 50k list contract (Row 73 `notes`); the Yogdaan Bahi half of UX-DR69 (§11 (f)); a real device
(Row 73 (b)).

---

## §6 — Accessibility audit results per leg

Every state below is marked **REAL** or **SIMULATED**.

**(a) `a11y-axe` — the CI gate** (Task 3; `apps/public/tests/a11y/axe.pw.ts`, the 44th `ci.yml` job). 208 scans per run — every
`renders: true` matrix route × every render-branch state × 360 / 1280 × `en` / `?lang=hi` (simulated: a stub API whose bodies
pass the contracts' own schemas; real built server and Chromium). **0 violations, 0 exemptions** (`axe-exemptions.json` is `[]`)
at the tip. Found and FIXED on the way: WCAG 2.5.3 *Label in Name* on the stage explainer (92 failures on a red run; `3a927e0b`);
added checks, each red first: 360 reflow on every state (`/sahyog` 820 px, Vivran 1,760 px — fixed `617e14fd`) and one `main` per
page (five pages had two — fixed `17350a0e`). **Proven RED by mutation** (each run, then reverted): an `alt` removed (8
`image-alt`); a rendered matrix route with no case; a stale exemption; an exemption with a bare `RD6` id. 122 `color-contrast`
needs-review results recorded (`11b.8-D16`).

**(b) Mobile family 13 (a)(b)** (Task 4; `family13-11b-scan.test.ts`): green over the 11b files, the three route files,
`NomineeConsole.tsx` and the noticeboard after the noticeboard fixes (`6f484a88`). **Proven RED** by removing `accessible` from a
labelled container in `MemberDriveList` (`:630`), `MemberDriveDetail` (`:409`), `PoolContributorList` (`:166`), and by dropping
the noticeboard skeleton's value; planted 13 (b) cases flag.

**(c) Web audit legs — public 11b pages, both postures** (Task 6; `apps/public/tests/web-audit/web-audit.pw.ts`; SIMULATED data
from the stub; zoom, vision deficiency, reduced motion and forced colours EMULATED; evidence `-evidence/web-audit/public/`):
keyboard walk — `/sahyog` 23 stops, Vivran 5, Shift+Tab the exact reverse, a visible indicator on every stop **except** the
picker button inside each native date field (headless only — `11b.8-D12`); landmarks — two `main` (FIXED `17350a0e`), one h1,
no skipped heading level, no region downgraded (the per-account groups by design); 150% zoom and deuteranopia / protanopia
captured at 360 and 1280, **no colour-only status** (judged by READING the committed list of chromatic elements on 2026-12-19 — four per public page: the language switch and the "View drive" / back / "Next" links each carry their own words, and the meter fill sits beside its printed "40%"; zero on every admin page. ⚠ The DOM filter `colourOnly` being empty is ⛔ not evidence of that: it passes any element with text anywhere in its row, so it cannot be red); reflow at
320 CSS px: none (at 240 CSS px — 150% on 360 — `/sahyog`'s filter labels overflow; below WCAG's threshold, recorded);
**equivalence** — reduced-motion and forced-colours reach the same `main` text, the same links and the same completed journey as
the default on all four page × posture sets. S5's in-page link and the link's words — `11b.8-D8`.

**(d) Web audit legs — admin 11b routes** (REAL stack, synthetic rows; one fresh Pariwar; `admin-web-audit.pw.ts`; evidence
`-evidence/web-audit/admin/`): every route — Shift+Tab reverse, **0 axe violations** (one `color-contrast` needs-review each),
no chromatic element on any admin page, so nothing there can be colour-only. Found and FIXED (`4fd9df1c`): the header nav never wrapped — **every admin page scrolled sideways at
every width** (WCAG 1.4.10); `/reconciliation-review` had two `main` and no h1; nominee-bank masking dropped focus to `<body>`
after Save. ⚠ The committed `web-audit/admin/results.json` and `public/results.json` were captured BEFORE the `4fd9df1c` and `17350a0e` fixes and were ⛔ not re-captured: they show the defects (every admin route `horizontalOverflow`, two `main` on reconciliation and on the public pages), ⛔ not the fixed state; the fixed state is held by the unit pins and, for the public pages, the `a11y-axe` job. Keyboard-only journeys completed: take-down (record a request; remove a kinship entry through the real step-up),
drive target (PUT 200), masking (PUT 200). Open: the take-down form's datetime picker focus indicator (`11b.8-D12`). Trustee-only
classification (DL2): memorial review + its detail are CARVED OUT (their only defect was the shared nav, now fixed); every other
finding was on a screen that holds Row 74 open — each fixed except `11b.8-D12`.

**(e) Member-app device pass** (Task 7; **EMULATOR**, `Pixel_9` AVD, Android 15, 360 dp via `wm density 480`, the posture worlds
served by the seeded API; evidence `-evidence/emulator/`):
- drive list scrolled to its true end (P-2026-04-001, the oldest drive) and the 330-row contributor list to its end; frame data
  recorded — **EMULATOR-ONLY, ⛔ a frame-rate verdict** (`gfxinfo-*.summary.txt`);
- font scale 2.0: the contributor list and Home render; **found and FIXED**: both header-less 11b routes drew their first line
  under the status bar (`5c732e60`, seen fixed on the device);
- Hindi (the default) throughout; network shaped (`gprs` delay, `edge` speed); a held API (SIGSTOP — SIMULATED fault) showed the
  contributor list's cached rows; a cold offline launch showed a black dev-client screen (⛔ read as product state); the
  first-fetch error state — **NOT RUN** (the query cache survived a force-stop; `11b.8-D7`);
- English via the in-app switch — **NOT RUN** in this pass (the pass ran in Hindi, the default; owner BigDev, with Row 74 (e)).
- **TalkBack-Hindi read (a separate, NON-BLOCKING line — `-568` item 6):** TTS-off logcat text (⛔ a listen): contributor rows
  read *"<name>, पुष्ट अंशदाता"*; each drive row is ONE stop with status, counts, amount, %, district and nominee; on the memorial
  family screen the approved words are spoken — *"व्यक्ति N — रिश्ता: …"*, *"आपकी भेजी सूची से 4 नाम कॉपी किए गए।"*, *"… को
  सूची से हटा दिया गया।"*, *"व्यक्ति 4 अधूरा है: …"*. **RUN — FAILED and REVERTED:** the RD6 focus move landed on the first visible
  row; the RD16 move could not be reached (`e142b2ce`; `11b.8-D4`). Observations: the name fields open a "Password keyboard"
  with voice typing off (`11b.8-D11`); speech / Tab-order notes (`11b.8-D15`). **BigDev on whether the emulator counts for Row 74
  (e), asked on the live screen: *"No — real phone needed (Recommended)"*.**

**Not run by this story (owners in §8):** NVDA, iOS VoiceOver, a real Android phone, a headed-Chrome look at the picker focus.

---

## §7 — The routed-items register (DL8)

**Found** by Task 0's re-grep of `deferred-work.md` (58 hits → 48 items), the story files and checklist (a read-only survey: 74
citations, 26 OPEN), the code (four comment sites) and this story's own run. **Each item's disposition is appended as a dated
line at every site it is cited** (`deferred-work.md`, the story files' OPEN lines, the four code comments, checklist family 13,
the 11a retro). Ledger lines are history and are ⛔ edited.

| Disposition | Items |
|---|---|
| **FIX-HERE — fixed / mechanized** (13) | the noticeboard 13 (a)/(b) (11a.5 CR item 5 + 11a.6 (d)); `role="group"` region downgrade; the inert-class explainer focus ring (accessibility half; design half → D3); the decorative empty `alt` (copy approved); the 200-char overflow (+ `/sahyog` reflow); Astro grouping attributes (mechanized by `a11y-axe`); 11b.2b AC7's two render sites; RD6 (copy approved; focus half → D4); RD18 (copy approved); RU11; RW1; RR18; AI-11a-3's named revisit (§9) |
| **ROW-LEG** (5) | 11b.2b 13 (d) on iOS; 11b.2b "no RN mount harness"; V4's memorial call site; the Story 0.10 synthesis consumer (Row 74 (k)); 11b.7's strip announcement gaps (BigDev Q6: *"Record it, add nothing"*) |
| **RE-OWNED** (9) | RD16 (focus → D4, leftovers → D5); `CR-11b.2a-2P-W2` (D6); RD5, RD11, RD19, RT11, 11b.2b `isError` (D7); DL6 (e) the Vivran back link (D8); 11b.14's `MAX_DERIVED_DRIVE_TARGET_INR` (D18) |
| **RETURNED** (10) | V1 → 3.15a; R13.3a-10 / -11 → their owners; 3.13a-R2-W1 → BigDev / Row 57 (b); the `(fee)` screen → BigDev; 3.17's outstanding list → BigDev; `CR-11b.2a-AC8-TONE` (open, un-attested); 3.18 R3a (accepted); the two Story 0.10 items (clause outcome, coverage-gap ADR) |
| **UNOWNED — ESCALATED** (15) | 6.39 `role=alert/status`; 6.38 D8; 6.38 D5; 6.33 RPD5; the admin radiogroup; `WaCodeEntry` NOT REACHED; V4's remainder; `contact.tsx`'s live region; Z2; Y1; Y2; W3; W9; 12.4-W2 / -W4 (one item); app-wide 13 (b) (D14) |
| **TRIGGER FIRED** (1) | `CR-11b.2a-COMBINED-W3` — trigger (i) fired; `-224` D6 closed the member contributor surface's cache; the shared-device / sign-out half stays OPEN, BigDev the decider (Q5, the story's default) |
| **ROUTED** (1) | S4 — same-named contributors cannot be told apart (D9) |

**Count:** 48 `deferred-work.md` items + 6 more (11b.7's gaps, 11b.14's bound, AI-11a-3's revisit, app-wide 13 (b), S4, the
back link) = **54 found = 54 dispositioned** (13 + 5 + 9 + 10 + 15 + 1 + 1). New items this story opened: `deferred-work.md`
`11b.8-D1`…`D18`.

⚠ **UX-DR70's app-wide pre-launch audit has ⛔ no owning story beyond Epic 11b** — the fifteen UNOWNED items are escalated here and
in Row 74 `notes`, ⛔ planned ([[feedback_gap_analysis_observational]]).

---

## §8 — Human legs (⏳ OPEN — owners named)

| Leg | What it needs | Owner | Status |
|---|---|---|---|
| Row 73 (b) | one run on a real Device 1/2-class Android phone, Chrome, throttled cellular | BigDev | ⏳ OPEN |
| Row 73 (c) | ≥ 2 Sushil-class + ≥ 2 Reena-class participants complete S1–S6 (BigDev Q3) | BigDev | ⏳ OPEN (needs Q-P1) |
| Row 73 (d) / 74 (h) | the Panel's approval of the sessions — **Q-P1, drafted 2026-12-19, ⛔ not sent as of that line** (`trustee-panel-routing-note-2026-12-19-11b-8-participant-sessions.md`; draft consent pair in `-protocol/`) | BigDev sends; the Panel rules | ⏳ OPEN |
| Row 74 (e) | TalkBack-Hindi on a real Device 1/2-class phone — BigDev: the emulator does ⛔ count | BigDev | ⏳ OPEN |
| Row 74 (f) | NVDA (English, Windows) per 11b public page and non-trustee-only operator screen | BigDev | ⏳ OPEN |
| Row 74 (g) | VoiceOver on iOS per Tier-1 11b member surface and public page | BigDev | ⏳ OPEN |
| Row 74 (h) | ≥ 1 VI / low-vision member-class participant | BigDev | ⏳ OPEN (needs Q-P1) |
| Row 74 (k) | the P0-2c synthesis consumed | Story 0.10 Tasks 7–11 | ⏳ OPEN |

**2026-12-19 — Q-P1 SENT** by BigDev (*"note sent"*; channel and time ⛔ not recorded) — the note as committed in `515758bc`. Rows 73 (c)(d) and 74 (h) stay ⏳ OPEN until the Panel rules and the sessions run. ⚠ The S4 disclosure question (`deferred-work.md` `11b.8-D9`) is a SEPARATE Panel question, ⛔ drafted, ⛔ sent.

**2026-12-19 — Q-P1 RULED: option A** ([`-616`](../../.decision-log.md#decision-2026-12-19-616), Trustee-ratified, DR + KB, relayed) — the sessions and the consent pair approved as drafted; Row 73 (d) MET; 73 (c) and 74 (h) ⏳ OPEN until the sessions run. Panel guidance (`-616` item 2): questions of this type are BigDev's to decide from now on.

---

## §9 — The AI-11a-3 revisit outcome (checklist family 13 mechanization)

AI-11a-3 (Epic 11a retro) left family 13 *"un-mechanized BY RULING — revisit mechanization at 11b.8"*; `-171` handed the
accessibility CI gate to this story *"by ruling"*. **What is now mechanized:**
- **Web:** the `a11y-axe` CI job — axe-core (WCAG 2.0/2.1 A + AA) over EVERY rendered public page (the matrix's `renders: true`
  routes), every render-branch state, at 360 and 1280; failures block merge (UX-DR70). It covers the web half of family 13 (a)/(b)
  as axe judges them (an accessible name on a landmark / control; ARIA roles and their required attributes).
- **Mobile:** `apps/mobile/tests/unit/family13-11b-scan.test.ts` — 13 (a) (a labelled container is `accessible`, and the walker's
  nested-text rules) and 13 (b) (a `progressbar` / `adjustable` / `slider` role carries a value) over the 11b member-app dirs,
  the three 11b route files and `components/panchayat`; the walker is shared with the memorial scan (`_a11y-walker.ts`).

**What is ⛔ NOT mechanized, and why:**
- **13 (c)** (a control has a real handler) and **13 (d)** (a reachable state is ANNOUNCED): **(d) cannot be judged from source**
  — whether TalkBack / VoiceOver speaks a state is a device question (Row 74 (e)/(g)). They stay human-checked.
- **Admin pages** are ⛔ in the CI job — deferred to Row 74 (m) (BigDev Q1), ⛔ narrowed.
- **App-wide mobile** is ⛔ scanned — known app-wide 13 (a)/(b) sites are owned elsewhere (§7) and an app-wide gate would be red
  on day one. `apps/mobile/app/(claim)/consent.tsx` stays outside the scan (its line's *"revisit at 11b.8"* is answered here).
- Family 13 stays a **checklist family** (⛔ retired); this discharges the named 11b.8 revisit of AI-11a-3.

**`CR-11b.2a-2P-W2`** (`-170`: *"Story 11b.8's mechanization review"*): **RE-OWNED, ⛔ mechanized here** — the review covered checklist family 13 only; that item is the bounded-decrypt anti-drift test (`deferred-work.md` `11b.8-D6`, owner BigDev).

---

## §10 — Verdict per row (leg states ONLY from DL1's four)

**Row 73 `ux-dr69-real-data-test-epic-11b` — `open`.**
- (a) the harness run — **RUN — FAILED** for posture (i) at 360 (rule 2 on all 22 `/sahyog` pages, built before `617e14fd`;
  remediation owner BigDev — fixed by `617e14fd`, which the posture (ii) run shows); every other page × viewport × posture held
  rules 1–3. ⇒ (a) is ⛔ MET: a re-run of posture (i) on the fixed tree is owed (owner BigDev).
- (b) real device — **⏳ OPEN** (BigDev). (c) participants — **⏳ OPEN** (BigDev; needs Q-P1). (d) the Panel's approval —
  **⏳ OPEN** (Q-P1 drafted, ⛔ not sent).
- (e) every DL6 finding dispositioned — **⏳ OPEN**: S4 ROUTED to the Panel (`11b.8-D9`), the back link RE-OWNED (`11b.8-D8`).
- (f) re-run over later 11b surfaces — **⏳ OPEN** (11b.6, `11b-5c`; pointers written).

**Row 74 `ux-dr70-accessibility-audit-epic-11b` — `open`.**
- (a) `a11y-axe` green with every exemption owned — **⏳ OPEN** until the job is green on GitHub CI at the pushed tip (owner
  BigDev); the local run at this story's tip is green (208 scans, 0 violations, 0 exemptions — §6 (a)).
  **2026-12-19, later — MET:** green on GitHub CI at PR #406's tip `4adfff24` (run `50490651963`, 44 / 44); the first PR run
  (`50486322927`) failed before scanning (Ubuntu 26.04 runner — pinned to 24.04) and on `microcopy` (fixed).
- (b) keyboard-only completion — **⏳ OPEN** (owner BigDev): the run (§6 (c)(d)) found the admin header overflow and masking's
  focus loss — fixed (`4fd9df1c`) and covered by tests; the native date-picker focus indicator (`11b.8-D12`) needs a headed-Chrome
  look, and the fixed admin screens a keyboard re-run.
- (c) 150% zoom + deuteranopia + protanopia — **MET** for the public 11b pages and the non-trustee-only operator screens
  (screenshots + the colour-status DOM check, §6 (c)(d)); emulated.
- (d) the mobile family-13 (a)(b) scan green — **MET** (`family13-11b-scan.test.ts`, §6 (b)).
- (e) TalkBack-Hindi on a real phone — **⏳ OPEN** (BigDev: the emulator does ⛔ count; the emulator capture is evidence toward it,
  non-blocking under `-568`).
- (f) NVDA — **⏳ OPEN**. (g) VoiceOver iOS — **⏳ OPEN**. (h) VI / low-vision participant — **⏳ OPEN** (Q-P1).
- (i) every register item dispositioned — **MET** (§7: 54 found = 54 dispositioned); the open items carry owners.
- (j) re-run over later surfaces — **⏳ OPEN**. (k) the P0-2c synthesis consumed — **⏳ OPEN**.
- (l) the equivalence test — **⏳ OPEN** (owner BigDev): the public 11b web pages ran it and reached the same outcome (§6 (c));
  the member surfaces on a device are owed.
- (m) the admin pages in `a11y-axe` — **⏳ OPEN** (`11b.8-D1`).

---

## §11 — Observations (recorded, ⛔ remedied here)

- **(a) Row 5's stale cites, the whole class.** Row 5 and `closure-criteria-rubric.md` cite `p0-2c-vi-low-vision-accessibility.md`
  (real file: `p0-2c-vi-validation.md`) and `p0-2a-teacher-empathy.md` (real: `p0-2a-teacher-interviews.md`); Row 5's notes call
  Stories 0.10 / 0.11 `review` (both `done`). ⛔ Not edited.
- **(b) No canonical validation device file.** The UX spec names `_bmad-output/planning-artifacts/canonical-validation-device.md`
  "created at Phase-0 P0-5"; it was never created. ⛔ Not created here (P0-5's artefact). The nearest definitions: `architecture.md`
  (*"Cold start <3s on 3GB Android"*), P0-5 Device 1 `device-mid-range-snapdragon-4-series-android` and Device 2
  `device-entry-level-2gb-android-11`, `contribution-loop-90s-validation.md` §2 (*"Throttled cellular (representative 4G, not
  office Wi-Fi)"*).
- **(c) UX-DR69's first trigger passed without the test.** *"Gate before final palette + spacing values commit"* — the UX spec
  records the spacing scale committed for v1. ⛔ Not back-filled.
- **(d) `CR-11b.2a-COMBINED-W3`'s trigger (i) fired at this story** (the RTBF device-cache residual, `-172`) — ⛔ an
  accessibility item; dispositioned TRIGGER FIRED in §7; ⛔ in Row 74.
- **(e) Verified is unreachable at launch.** The Verified section is pool state `settled`, which has ⛔ no production producer
  (`packages/domain/src/pool/public-read.ts`); the Real Data Test seeds it so the section renders, and says so.
- **(f) Not run by this story, and owned by no story:** the **Yogdaan Bahi** half of UX-DR69 (an Epic 8 member surface).
  **Not run by this story:** the UX spec's **10k / 50k list contract** — ⏳ OPEN (Row 73 `notes`).
