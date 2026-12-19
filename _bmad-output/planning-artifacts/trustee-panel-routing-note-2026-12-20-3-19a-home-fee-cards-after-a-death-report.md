# Trustee Panel routing note — the fee cards on the phone of a member reported dead

> **Status: WRITTEN 2026-12-20, ⛔ NOT SENT** (BigDev sends). Written for Story 3.19a under Decision `2026-12-20-619` item 4
> (DL4 A). Carries `deferred-work.md` `3.14a-D1`. **Non-blocking:** the story lands without the answer; go-live of the lock-in
> expiry (roster Row 66) waits on it. ⛔ New member words are proposed — only whether three existing cards are shown.

---

> ## ⏳ AWAITING PANEL RULING
>
> ⛔ **Nothing is recorded here yet.** When the Panel rules, transcribe it into this block **and** into `.decision-log.md` as a new
> decision id. Everything below is then kept **unedited** as the question **as it was put**.

---

# The question

**In one sentence:** When a claim is filed saying a member has died, should the member's app stop showing the three cards that ask
for the membership fee — the same days the Trust's news, surveys and renewal reminders already stop?

**Why it cannot be decided without you:** you ruled who sees each of these cards (12 and 13 December). Hiding them on some phones
shows them to fewer people than you ruled — that is yours to decide, not ours. On 13 December the cards were listed only "for your
information", and silence then was not approval.

## The one fact that decides it

**After a death is reported, the phone signed in to that member's account is usually in the family's hands — it is how they file and
follow the claim.** So whatever these cards say, it is the family who reads it. One of them, where the fee is required, says: *"Your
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
| **A** | **Hide all three from the day a claim for the member's death is filed; show them again only when a District Admin finds the member alive and innocent.** (The same days as your 13 December ruling for news, surveys and reminders.) | A family is never asked for the fee, or told the membership "has lapsed", on the phone of a member who died. | A **living** member wrongly reported dead, where the fee is required, loses the in-app renewal card too (the reminders already stop) — they get no warning in the app before they lapse, and the app offers them no button to pay until the finding. Also needs new work before go-live. |
| **B** | **Keep showing them, as you ruled.** (As built.) | Nothing changes. | The family sees "Pay the fee" — and, where the fee is required, "Your membership has lapsed. Renew so your family can again receive your colleagues' support." — on the phone of a member who died, for as long as the claim takes and after. |
| **C** | **Hide only the renewal card (2); keep the two requests (1) and (3).** | The family never reads "lapsed … your family"; the gentle "pay whenever you wish" cards stay. | The family is still asked for the fee on a dead member's phone. A living member wrongly reported, where the fee is required, loses the warning as in A (but keeps a button to pay, from card 1 or 3 only if they apply). |

**Our reading:** **A** — **because** it is the rule you have already chosen for everything else the Trust says to that phone
(news, surveys, reminders — 13 December) and for partner offers, and a fee request is the hardest of these for a grieving family to
read. Its cost falls on a living member wrongly reported dead — the same member, and the same finding, your 13 December ruling
already weighed.

---

# What is at stake right now

- **Live today:** nothing. No member is in production; the step that makes members `active` (and so past their paid year) is not deployed.
- **Blocked:** nothing is blocked now. The go-live of the lock-in expiry (roster Row 66) waits on your answer and, if A or C, on the work to build it.
- **If nothing is decided:** the cards show as you ruled (option B), and Row 66 cannot be met.

---

# How much to trust this note

- **Earlier versions of this question:** the 13 December note (a member wrongly reported dead) listed "the in-app cards" as information only; this is the question that line promised.
- **Corrected in this note:** nothing yet.
- **Still uncertain:** (1) "usually in the family's hands" is how the claim screens were designed (the family files from the member's signed-in phone), ⛔ counted; (2) we have ⛔ checked whether the helpline can take a fee payment for a living member under option A or C; (3) the build for A / C needs the app to know a death report stands — today it cannot (the partner-offers check answers a single "show offers / don't" and cannot be reused as is).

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

> **`2026-12-13-590`** (Trustee-ratified, option A): the Trust's news, surveys and renewal reminders *"stop from the day a claim for the member's death is filed and start again only when a District Admin finds the member alive and innocent; a claim merely refused or closed, or a guilty finding, never restarts them"*. Its "not covered" list: the in-app cards — *"silence on them is ⛔ approval"*.

> **`2026-12-13-589` item 3** (author-commit, confirmed by `-590`): for a reported member, grace and lapse run as for anyone; a death report discharges no duty.

## E2 — What is NOT ratified

- Whether any Home card is shown on the phone of a member whose death report stands. ⛔ Ruled anywhere (grep `3.14a-D1`, `in-app card` in `.decision-log.md` — every hit, in `-589` and `-590`, lists the cards as "not decided" / "not touched").
- `2026-12-02-542` (partner offers absent on that phone) is an **author-commit**, ⛔ a Panel ruling — cited as precedent only.
- `-618` Q3 A (2026-12-19, a REMOVED member keeps the in-app fee cards until the sign-in switch) is about removal, ⛔ a death report; recorded on an unpushed branch at the time of writing.

## E3 — What the code actually does

- The three cards: `apps/mobile/components/fee/JoiningFeeHomeCard.tsx` (card 1, `joiningFeeCardFor`: lock-in or past ∧ ⛔ paid); `apps/mobile/components/renewal/RenewalStatusWidget.tsx` (card 2 where the fee is required; card 3 where optional — Story 3.19a, `-619` DL1). ⛔ One reads a death report.
- "A death report stands" is ONE predicate: `packages/domain/src/claim/death-report.ts` `standingReportWhereFor` — a claim naming the member as deceased, in ANY state, that ⛔ `member_found_innocent` finding has released. It is server-side only: ⛔ member READ returns it as a status (two member writes — withdrawal and erasure — refuse with a `death_reported` error, a refusal the Home screen never sees).
- `GET /api/v1/member/home-sections` answers `{ offers }` only — one uniform answer for "frozen, death-reported, or nothing to show" (`-542`, QE1 B) — it cannot tell a death report apart by design.
- Card 2's lapse line: `packages/i18n/locales/en/common.json` `renewal.lapsed` = *"Your membership has lapsed. Renew so your family can again receive your colleagues' support."* — reachable for a reported member where the fee is required (`-589` item 3: lapse runs on).

## E4 — Commands to re-verify every claim

```
grep -n '^### Decision 2026-12-1[23]-\(586\|588\|589\|590\)' .decision-log.md
grep -n '3.14a-D1' _bmad-output/implementation-artifacts/deferred-work.md
grep -n 'standingReportWhereFor\|noStandingDeathReportSql' packages/domain/src/claim/death-report.ts
grep -rn 'death' apps/mobile/components/fee/JoiningFeeHomeCard.tsx apps/mobile/components/renewal/RenewalStatusWidget.tsx   # expect EMPTY
grep -n 'home-sections' apps/api/src -r | head
node -e "console.log(require('./packages/i18n/locales/en/common.json')['renewal.lapsed'])"
```
