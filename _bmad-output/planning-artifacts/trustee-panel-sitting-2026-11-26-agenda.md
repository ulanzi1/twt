# Trustee Panel — agenda of pending questions (prepared 26 November 2026)

> **Status: PREPARED 2026-11-26; ⛔ NOT YET SENT** (BigDev sends). One page for the sitting. Each item names its full note; the notes
> are the record and this page is only the order of business. Prepared by BigDev (Solo Builder), written by the session from a survey of
> every Panel note on `main`, on every branch and in every worktree, checked against `.decision-log.md`.
> **2026-11-26 — a note goes BEFORE this sitting** (BigDev: *"put the private-note question in same routing note, this session will go
> first"*; *"mark that this file come before"*): the Story 3.13a note
> `trustee-panel-routing-note-2026-11-26-3-13a-member-told-identity-not-confirmed.md` (on branch
> `story/3-13a-member-told-when-identity-not-confirmed` only, ⛔ on `main`) is sent to you FIRST. It asks the member's message words
> (Part C's last line) AND item 9 (as its Q3). ⛔ Item 9 and that Part C line are therefore WITHDRAWN from this sitting — marked below,
> kept as written. If the 3.13a note has been ruled by the time of this sitting, item 9 is already answered there.
> **2026-11-27 — still PREPARED, ⛔ NOT YET SENT.** Items 1 and 9 are answered and their stories have landed on `main` (dated lines
> under each); the sitting carries items 2–8, 10 and 11.
> **2026-11-27 — SENT** (BigDev: *"agenda sent"*), with every note it names for items 2–8, 10 and 11 (BigDev confirmed all of
> them went). ⚠ The channel, the time and the exact text sent are NOT recorded. Each note carries its own dated SENT line; the
> "PREPARED, NOT YET SENT" lines above are kept as written.
> **2026-11-27 — RULED** (DR + KB, relayed by BigDev): items 2–8 answered — Decisions `2026-11-27-515` to `-521`, committed ALONE
> (`5527fdb1`), one per note, a dated line under each item. Item 10: *"will answer soon"* — still open. Item 11 was for information.

**How to read this:** each item gives the question in one sentence, our suggestion, and what is waiting on your answer. Nothing below
is live for members today. Every item can be answered by option letter, the way you answered the 21 November notes.

---

## Part A — questions for you to decide (most waiting first)

**1. Joining fee recorded after a death: the edge cases of the bank's date** *(read with item 2)*
- **Question:** on 21 November you allowed staff to use the bank's date when a joining fee was recorded late. Four edge cases are left:
  can it still help a family already refused; what if the payment reference is not on the statement; does money that arrived on the
  day of the death count as in time; and is one finance officer's reading enough?
- **Our suggestion:** Q1 B (yes, also after an appeal sends the claim back) · Q2 A (only a line with the same reference counts) ·
  Q3 A (the day of death counts as after: no drive) · Q4 A (one officer is enough).
- **Waiting on it:** members' claims going live (roster Row 46).
- **Note:** `trustee-panel-routing-note-2026-11-21-6-39a-bank-date-edges.md`. ⚠ It is on branch
  `story/6-39a-bank-date-for-a-fee-recorded-after-the-death` only, not on `main`. Take it from there (`06a80355`) and remove its
  "before sending" author paragraph.
- ⭐ **2026-11-27 — ANSWERED: Q1 B, Q2 A, Q3 A, Q4 A** (Decision `2026-11-27-511`, DR + KB — every one as suggested — on branch
  `story/6-39a-bank-date-for-a-fee-recorded-after-the-death` until it lands). The note was sent as brought into line on 27 November
  (`f01b7c24` — its "before sending" paragraph already removed), ⛔ the `06a80355` named above (a pre-rebase SHA).
- ⭐ **2026-11-27 — LANDED:** Story 6.39a reached `main` by fast-forward (PR #356, `6536b8bb..78f07317`), so the note and Decision
  `-511` are now on `main`; the "on branch … only" and "until it lands" lines above are kept as written. ⛔ Not for this sitting.

**2. Registration: may the joining fee and yearly renewal be optional for now?**
- **Question:** may the ₹110 joining fee and the yearly ₹110 renewal be optional until you decide to make them required; if a member
  never paid, how is "joined before the death" judged; what happens to them if the fee later becomes required; and is a field worker
  still paid for such a member?
- **Our suggestion:** Q1 B (both optional) · Q2 A (the date they pressed Submit, judged like a fee date) · Q3 A (three months' grace) ·
  Q4 A (no fee needed for the field worker's credit).
- **Waiting on it:** turning on the fee-optional switch (row `3-17`).
- **Note:** `trustee-panel-routing-note-2026-11-21-registration-fee-optional.md`.
- ⭐ **2026-11-27 — ANSWERED: Q1 B, Q2 A, Q3 A; Q4 the Panel's own answer** (Decision `2026-11-27-515`, DR + KB): the system pays a field
  worker only if the member paid the joining fee within 30 days of joining; paying a worker for a member who did not pay is the
  Panel's own call, later, outside the system, on a report of the members each worker brought in. ⛔ Our suggestion for Q4 (A).

**3. Registration: what may a field worker fill in for a teacher?**
- **Question:** may a field worker fill in the whole registration for a teacher (after a one-time code read out by the teacher); how long
  is an unsubmitted draft kept; and who is shown what?
- **Our suggestion:** Q1 B (everything, after the code) · Q2 A (30 days, then deleted) · Q3 A (the teacher sees the worker's name; the
  worker sees only progress).
- **Waiting on it:** field-worker-assisted registration (row `13-9`).
- **Note:** `trustee-panel-routing-note-2026-11-21-registration-field-worker-drafts.md`.
- ⭐ **2026-11-27 — ANSWERED: Q1 C, widened — with no one-time code** (*"person doesn't share any OTP to field worker. Field workers should
  ask for document and start , no OTP required."*), **Q2 A, Q3 A** (Decision `2026-11-27-516`, DR + KB). ⛔ Our suggestion for Q1 (B).

**4. Field workers: three permissions** *(sent 5 November, still awaiting your answer; read with item 5)*
- **Question:** do you confirm three permissions for the officers who manage field workers: to approve a worker, to see the workers in
  an area (one worker's phone number only when opened), and to read a worker's code out to them?
- **Our suggestion:** A (confirm, as built).
- **Waiting on it:** field-worker registration going live (roster Row 48).
- **Note:** `trustee-panel-routing-note-2026-11-04-story-13-1a-field-worker-keys-confirm.md`.
- ⭐ **2026-11-27 — ANSWERED: A** (Decision `2026-11-27-517`, DR + KB — as suggested, as built: the three keys and their holders confirmed). Roster Row 48 leg (i) is now MET; the row stays open on its other legs.

**5. Field workers: texting a new worker their code**
- **Question:** may the Trust text a newly approved field worker their six-digit code once, alongside an officer reading it out when asked?
- **Our suggestion:** A (confirm the text as built).
- **Waiting on it:** switching the text on (roster Row 49).
- **Note:** `trustee-panel-routing-note-2026-11-06-story-13-1b-field-worker-code-by-sms-confirm.md`.
- ⭐ **2026-11-27 — ANSWERED: A** (Decision `2026-11-27-518`, DR + KB — as suggested, as built: one text, never sent again, an officer still reads the code out, no officer told if it fails). Roster Row 49 leg (l) is now MET; switching the text on still waits on Row 49's other legs.

**6. Sign off two staff-email designs you already asked for** *(new)*
- **Question:** will two of you sign the written designs behind the memorial take-down email to its approvers and the field-worker
  move email to District and Pariwar Admins? You ruled for both emails; signing confirms how the system finds the staff member's address.
- **Our suggestion:** A (sign both). Two other drafted designs are told in the note, not asked.
- **Waiting on it:** memorial take-downs (roster Row 41) and field-worker move requests (Row 51), one item each.
- **Note:** `trustee-panel-routing-note-2026-11-26-adr-ratifications.md`.
- ⭐ **2026-11-27 — ANSWERED: A** (Decision `2026-11-27-519`, DR + KB — as suggested; one letter relayed, read as A for both designs; committed `5527fdb1`): ADR-0043 and ADR-0045 signed off and marked `ratified`; ADR-0044 and ADR-0046 told, ⛔ signed — both stay `drafted`.

**7. Who may read what the family tells the inspector**
- **Question:** when the inspector asks the family how the member died and which illness they had, who may read the family's answers?
- **Our suggestion:** A (the same readers as the neighbours' answers).
- **Waiting on it:** collecting the family's answers (roster Row 42).
- **Note:** `trustee-panel-routing-note-2026-10-28-6-32-family-answers-audience.md`.
- ⭐ **2026-11-27 — ANSWERED: A** (Decision `2026-11-27-520`, DR + KB — as suggested and as built). Roster Row 42 (d) is MET; (a) and
  (b) stay open. The item above is kept as written.

**8. Instructions to a staff member sent on a ground visit**
- **Question:** may a staff member sent on a ground visit, who must not yet see what the neighbours said, read the briefing written for
  them by someone who could see it?
- **Our suggestion:** C (yes, with a reminder to the writer).
- **Waiting on it:** nothing on a go-live list. Until answered, visitors get no written instructions.
- **Note:** `trustee-panel-routing-note-2026-10-14-6-27b-instructions-to-the-assigned-inspector.md`.
- ⭐ **2026-11-27 — ANSWERED: C** (Decision `2026-11-27-521`, DR + KB — as suggested; the note's table C, B with the reminder to the
  writer). ⚠ ⛔ Built: the code still withholds both instructions (A) — a build is owed; where it goes is BigDev's. The item above is
  kept as written.
- ⭐ **2026-11-29 — BUILT by Story 6.27e (code `006b10e3` on branch `story/6-27e-visitor-reads-own-instructions`, in review — ⛔ on `main` yet; decision `2026-11-29-530`), 2026-11-29.** The item above is kept as written.

**9. May a member download staff's private note about their identity check?** *(new)*
- **Question:** when a member downloads a copy of their data, should it include the short private note staff wrote while checking their
  identity? (On 25 November you were told this note "stays with staff".)
- **Our suggestion:** A (keep it out), subject to counsel on the legal half; C (on request, read first) if counsel says it must be given.
- **Waiting on it:** the data download going live.
- **Note:** `trustee-panel-routing-note-2026-11-26-3-13-staff-note-in-member-download.md`.
- ⛔ **2026-11-26 — WITHDRAWN from this sitting:** asked instead as **Q3** of the Story 3.13a note, which is sent before this sitting
  (status block). ⛔ send the note named above; it is kept as written.
- ⭐ **2026-11-26 — ANSWERED there: A** (Decision `2026-11-26-508` item 4, DR + KB — on branch
  `story/3-13a-member-told-when-identity-not-confirmed` until it lands). Counsel's half is still open.
- ⭐ **2026-11-27 — LANDED:** Story 3.13a reached `main` by fast-forward (PR #355, `f5c559d0..e9ad7617`), so the 3.13a note and
  Decision `-508` are now on `main`; the "on branch … only" and "until it lands" lines above are kept as written. Counsel's half is
  still open.

**10. The code-escrow mirror's security check** *(⚠ we have no record of whether this was sent to you in August — BigDev to confirm)*
- **Question:** four questions about the copy of the Trust's code kept with the escrow holder: should the record admit that one written
  safeguard was never built; build it now; connect the mirror only once it is in place; and what to do with the check that is always red?
- **Our suggestion:** in the note (Q1 yes · Q2 build now · Q3 yes · Q4 no suggestion).
- **Waiting on it:** connecting the code-escrow mirror (two of the four questions are marked as blocking it).
- **Note:** `trustee-panel-routing-note-2026-08-18-escrow-host-key-pinning.md`.
- ⏳ **2026-11-27 — NOT YET ANSWERED:** BigDev relayed *"10. will answer soon."* with the sitting's other answers. Still open; whether the
  note was also sent in August is still not recorded.

---

## Part B — for your information (no answer needed)

**11. How many members can see a family's bank account number** *(written 4 September, never sent — BigDev, 2026-11-26: "the disclosure note was not sent, keep it in the pack")*
- A count, for information, of who can see each family's account number under your September ruling.
- **Note:** `trustee-panel-disclosure-note-2026-09-04-member-banking-access-quantification.md`.

---

## Part C — owed to you, not in this sitting (no note written yet)

These are recorded as needing you, but no note has been written. They will come in a later sitting:
- **Staff email:** two confirmations owed before staff email goes live (an admin appointed after a refusal is left out of that refusal's
  email; staff phone and WhatsApp fields exist although you were told staff hold only an email address).
- **Missed-cycle screen:** two escalations owed before that screen is shown to members.
- **Member texts:** two small confirmations about when a member's one-time text is withheld or not re-sent.
- **Text templates:** whether staff may register the nearest wording the telecom registry accepts.
- **Public drive list:** one line ("may choose whether their relative is named") no longer matches your ruling.
- **The member's message when their identity is not confirmed:** the Hindi and English words, once that work is built.
  ⛔ **2026-11-26 — no longer owed here:** the words ARE asked, before this sitting and before the work is built, in the Story 3.13a
  note (status block) — with the promise (its Q1), a line per reason (its Q2) and this agenda's item 9 (its Q3).

---

## After the sitting

For each answer: record it as a new decision, fill in the "awaiting ruling" block at the top of its note (leaving the rest as put),
and update the roster row and the item where it is carried. For item 6, also mark each signed design `ratified` with the trustees' names.
Housekeeping, not for the Panel: six older notes still say "open" although you answered them (the 10.19 note of 10 August; three
notes of 4 September; the 11b.12 note of 5 September; the drive-record note of 24 August). Their status lines are ours to update.
