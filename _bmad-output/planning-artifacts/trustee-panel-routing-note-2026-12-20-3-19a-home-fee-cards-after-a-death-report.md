# Trustee Panel routing note — the fee cards on the phone of a member reported dead

> **Status: SENT 2026-12-23** (BigDev: *"note sent"*). Not recorded: the channel, the send time, and whether the text sent equals this
> file as committed in `0502580c` (this file is unchanged since that commit; pre-rebase `4c805da6`). E4 was re-run on tip `d71a6ff1` after
> the send — 6 commands, all as expected (the one marked "expect EMPTY" empty); ⛔ run on the text as sent (that text is not known).
> ⛔ No ruling yet. The original status line follows, unedited.
>
> **Status (as written): WRITTEN 2026-12-20, not yet sent** (BigDev sends). Written for Story 3.19a under Decision `2026-12-20-619` item 4
> (DL4 A). Carries `deferred-work.md` `3.14a-D1`. **Sent before row `3-19a` lands** (`3.14a-D1`'s trigger; `-619` dated line
> 2026-12-23, BigDev: *"Send before landing (Recommended)"*); the Panel's **answer** is not needed to land. The go-live of members'
> death claims (roster Row 46) waits on the answer (`-619` dated line 2026-12-23, patch review — not Row 66). No new member words are proposed — only whether three existing cards are shown.
> **Corrected 2026-12-23, before sending** (Story 3.19a validate v1.2) — see "Corrected in this note".

---

> ## ✅ PANEL RULING — 2026-12-23 — OPTION A ([Decision `2026-12-23-620`](../../.decision-log.md#decision-2026-12-23-620), Trustee-ratified)
>
> **As relayed by BigDev:** *"by DR and KB"* / *"option A"* — Dhiraj Rahul and Kalpana Bharti.
>
> **Option A, as put:** *"Hide all three from the day a claim for the member's death is filed; show them again only when a District Admin
> finds the member alive and innocent."* Its cost, as put, is accepted — including that the in-app renewal card the 13 December ruling
> counted on is taken away for a living member wrongly reported dead, and that they have no button to pay until the finding.
>
> **Narrows** `-586` item 2, `-584` Q2 (d1) and `-588` Q4 A in part, by name. **Built:** ⛔ yet — the app cannot read a standing death
> report today; which row builds it is ⛔ decided here. Roster Row 46 (members' death claims go-live) waits on the build.
>
> Everything below is kept **unedited** as the question **as it was put** (the SENT line above records what is not known of the text sent).

---

# The question

**In one sentence:** When a claim is filed saying a member has died, should the member's app stop showing the three cards that ask
for the membership fee — the same days the Trust's news, surveys and renewal reminders already stop?

**Why it cannot be decided without you:** you ruled who sees each of these cards (12 and 13 December). Hiding them on some phones
shows them to fewer people than you ruled — that is yours to decide, not ours. On 13 December the cards were listed only "for your
information", and silence then was not approval.

## The one fact that decides it

**The app is built for the family to file and follow a death claim on the member's own signed-in phone.** So whatever these cards
say on that phone, it is the family who reads it. One of them, where the fee is required, says: *"Your
membership has lapsed. Renew so your family can again receive your colleagues' support."*

Nothing a member owes changes under any option: where the fee is required, a living member wrongly reported dead still has to renew
on time, and their membership year, grace and lapse run on (your 13 December ruling).

---

# What you are choosing between

The three cards: **(1)** "Membership fee — you joined without paying … you can pay it at any time" (a member who never paid); **(2)**
the renewal card where the fee is required (*"due for renewal"*, *"days of grace"*, *"has lapsed …"*); **(3)** the new "Membership
fee" card you approved on 12 December (*"Your fee helps the Trust with its day-to-day work. You can pay it whenever you wish."*).

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Hide all three from the day a claim for the member's death is filed; show them again only when a District Admin finds the member alive and innocent.** (The same days as your 13 December ruling for news, surveys and reminders.) | A family is never asked for the fee, or told the membership "has lapsed", on the phone of a member who died. | A **living** member wrongly reported dead, where the fee is required, loses the in-app renewal card too (the reminders already stop) — they get no warning in the app before they lapse, and the app offers them no button to pay until the finding. ⚠ When you chose the 13 December rule, its accepted cost said such a member *"can reach grace and lapse without the reminder pushes **(the renewal card still shows in the app)**"* — option A takes away that card, the one warning you counted on. Also needs new work before go-live. |
| **B** | **Keep showing them, as you ruled.** (As built.) | Nothing changes. | The family sees "Pay the fee" — and, where the fee is required, "Your membership has lapsed. Renew so your family can again receive your colleagues' support." — on the phone of a member who died, for as long as the claim takes and after. |
| **C** | **Hide only the renewal card (2); keep the two requests (1) and (3).** | The family never reads "lapsed … your family"; the gentle "pay whenever you wish" cards stay. | The family is still asked for the fee on a dead member's phone. A living member wrongly reported, where the fee is required, loses the warning as in A — and, if they have paid before, also has no button to pay, exactly as in A (card 1 is only for a member who never paid; card 3 only where the fee is optional). |

**Our reading:** **A** — **because** it is the rule you have already chosen for everything else the Trust says to that phone
(news, surveys, reminders — 13 December) and for partner offers, and a fee request is the hardest of these for a grieving family to
read. Its cost falls on a living member wrongly reported dead — the same member, and the same finding, as your 13 December ruling;
⚠ but that ruling weighed the cost **with the renewal card still showing**, and A removes it — so this cost is larger than the one you
accepted then.

---

# What is at stake right now

- **Live today:** nothing. No member is in production.
- **When each card can reach such a phone:** card 1 shows to a member who joined without paying from the start of the lock-in, and a death claim can be filed for a member in the lock-in — so from the first death claim. Cards 2 and 3 show once the year a member paid for has ended — about a year after they joined and their identity was confirmed, whatever else has happened to their membership.
- **Blocked:** nothing is blocked now. No death claim can be filed for real until members' death claims go live; that go-live (roster Row 46) waits on your answer and, if A or C, on the work to build it.
- **If nothing is decided:** the cards show as you ruled (option B), and members' death claims cannot go live.

---

# How much to trust this note

- **Earlier versions of this question:** the 13 December note (a member wrongly reported dead) listed "the in-app cards" as information only; this is the question that line promised.
- **Corrected in this note (2026-12-23, before it was sent):** (1) option A's cost now says the 13 December ruling counted on the renewal card still showing; (2) option C's cost said a living member "keeps a button to pay" — false for a member who has paid before; (3) "what is at stake" tied the cards to the lock-in expiry step — false for all three: card 1 shows from the lock-in, cards 2 and 3 a year after joining whatever happens; the hold is now members' death claims going live; (4) the one fact now states the design, not how often (see uncertain (1)); (5) E1 now quotes the 13 December ruling as put, and cites the "no duty" line to the right item.
- **Still uncertain:** (1) how often the family really holds the phone has not been counted — the fact above is how the claim screens were designed; (2) we have not checked whether the helpline can take a fee payment for a living member under option A or C; (3) the build for A / C needs the app to know a death report stands — today it cannot (the partner-offers check answers a single "show offers / don't" and cannot be reused as is).

---

# In plain English

When someone reports a member's death, the family usually uses that member's phone to follow the claim. Today, that phone would still
show up to three cards asking for the membership fee — one of them, where the fee is required, says the membership "has lapsed" and
asks to renew "so your family can again receive" support. You have already decided that the Trust's news, surveys and reminders stop
on that phone until a District Admin finds the member alive. We suggest the fee cards follow the same rule. The price is paid by a
member who is alive but was wrongly reported dead: where the fee is required, the app would not warn them or let them pay until the
District Admin's finding. If this section and the evidence below ever disagree, the evidence is the record.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> **`2026-12-12-586` item 2** (Trustee-ratified): *"A member who HAS paid and whose membership year has passed … in a Pariwar where the fee is OPTIONAL. … A member who joined WITHOUT paying keeps the existing "Membership fee" card (*"You joined without paying the membership fee. You can pay it at any time."*) — unchanged. Where the fee is REQUIRED nothing changes: they still see the renewal card with the ruled words (`-584` Q2 (d1))."*

> **`2026-12-13-588` item 4** (Trustee-ratified, Q4 A): *"When the year they have paid for ends."*

> **`2026-12-13-590` item 1** (Trustee-ratified, option A). A as put: *"Stop from the day the claim is filed; start again only when a District Admin finds the member alive and innocent."* Cost as put, accepted: *"A living member whose claim is merely refused or closed — with no investigation — **never** gets them again; nor does a member found guilty. Where the fee is required, such a member can reach grace and lapse **without the reminder pushes** (the renewal card still shows in the app) and is then not covered until they pay."* Its "not covered" list: the in-app cards — *"silence on them is ⛔ approval"*.

> **`2026-12-13-589` item 6** (author-commit, BigDev 2026-12-13): *"A death report — true or false — discharges neither the contribution duty nor the Pariwar's fee; only what is SENT changes."* (Grace and lapse running on for a reported member: `-589` item 3, built as `-590` item 2 reads it.)

## E2 — What is NOT ratified

- Whether any Home card is shown on the phone of a member whose death report stands. ⛔ Ruled anywhere (grep `3.14a-D1`, `in-app card` in `.decision-log.md` — every hit, in `-589` and `-590`, lists the cards as "not decided" / "not touched").
- `2026-12-02-542` (partner offers absent on that phone) is an **author-commit**, ⛔ a Panel ruling — cited as precedent only.
- `-618` Q3 A (2026-12-19, a REMOVED member keeps the in-app fee cards until the sign-in switch) is about removal, ⛔ a death report; recorded on an unpushed branch at the time of writing — on `main` since 2026-12-23 (Story 3.14b landed).

## E3 — What the code actually does

- The three cards: `apps/mobile/components/fee/JoiningFeeHomeCard.tsx` (card 1, `joiningFeeCardFor`: lock-in or past ∧ ⛔ paid); `apps/mobile/components/renewal/RenewalStatusWidget.tsx` (card 2 where the fee is required; card 3 where optional — Story 3.19a, `-619` DL1). ⛔ One reads a death report.
- "A death report stands" is ONE predicate: `packages/domain/src/claim/death-report.ts` `standingReportWhereFor` — a claim naming the member as deceased, in ANY state, that ⛔ `member_found_innocent` finding has released. It is server-side only: ⛔ member READ returns it as a status (two member writes — withdrawal and erasure — refuse with a `death_reported` error, a refusal the Home screen never sees).
- `GET /api/v1/member/home-sections` answers `{ offers }` only — one uniform answer for "frozen, death-reported, or nothing to show" (`-542`, QE1 B) — it cannot tell a death report apart by design.
- Card 2's lapse line: `packages/i18n/locales/en/common.json` `renewal.lapsed` = *"Your membership has lapsed. Renew so your family can again receive your colleagues' support."* — reachable for a reported member where the fee is required (`-589` item 3: lapse runs on). Hindi: *"आपकी सदस्यता समाप्त हो गई है। नवीनीकरण करें, ताकि आपके परिवार को फिर से साथियों का सहयोग मिल सके।"* Card 3's body (`-586` item 1), Hindi: *"आपका शुल्क ट्रस्ट के रोज़मर्रा के कामकाज में मदद करता है। आप इसे जब चाहें दे सकते हैं।"*
- Card 1's audience: `joiningFeeCardFor` shows `fee_later` when `status.lockInEntered && !status.paid` — the lock-in included. The claim door admits a member in `lock-in` (`packages/domain/src/claim/intake-door.ts`, `lifecycleRefusal`). ⇒ `deferred-work.md` `3.14a-D1`'s *"reachable as soon as a reported member is `active`"* is wrong for card 1 (a dated line on that item when this note is sent).

## E4 — Commands to re-verify every claim

```
grep -n '^### Decision 2026-12-1[23]-\(586\|588\|589\|590\)' .decision-log.md
grep -n '3.14a-D1' _bmad-output/implementation-artifacts/deferred-work.md
grep -n 'standingReportWhereFor\|noStandingDeathReportSql' packages/domain/src/claim/death-report.ts
grep -rn 'death' apps/mobile/components/fee/JoiningFeeHomeCard.tsx apps/mobile/components/renewal/RenewalStatusWidget.tsx   # expect EMPTY
grep -n 'home-sections' apps/api/src -r | head
node -e "console.log(require('./packages/i18n/locales/en/common.json')['renewal.lapsed'])"
```
