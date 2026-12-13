# Trustee Panel — a member who has already paid has no way to pay again while the fee is optional

> ## ✅ RULED 2026-12-12 — OPTION A (`-586`, Trustee-ratified, DR + KB)
>
> **The ruling, verbatim as relayed by BigDev:** *"panel ruled for the note / by DR and KB / option A"*. Recorded as Decision `2026-12-12-586` (committed alone `63b06959`). **What it says:** a "Membership fee" card — the words below, a request, never a warning — for a member who has paid and whose membership year has passed (`-585`), while the fee is optional; `-584` Q2 (c2) is superseded in part, by name. **What it does NOT cover:** a member graced or lapsed while the fee was required (`3-17a`); any push or reminder about the card; staff copy. **Built by** row `3-19a-membership-fee-card-for-a-paid-member-while-the-fee-is-optional`, after `3-19`.
> **2026-12-13 — dated line (a record, Story 3.19; the ruling above and the question below are unchanged):** "membership year (`-585`)" in this block and in `-586` item 2 is the author's reading of `-585`, recorded after this note was sent (`-585` at 21:01 on 2026-12-12; the note sent at 20:21) — the Panel ruled on the words below, *"whose paid year has passed"*. The Panel was told on 2026-12-13, in `trustee-panel-routing-note-2026-12-13-3-19-membership-year.md` (SENT by BigDev): its Q1 confirms how the year is counted, its Q4 asks when this card appears for a member who paid ahead. No ruling yet.
> **2026-12-13 — dated line (a record; the ruling above and the question below are unchanged):** the Panel ruled that note — Decision `2026-12-13-588` (Trustee-ratified, DR + KB): **Q1 A** confirms how the year is counted (`-585`); **Q4 A** — for a member who paid ahead, this card appears when the year they paid for ends, not when their membership year comes round; `-586` item 2 is narrowed in part, by name. For every other member the two days are the same.
> *(Prepared 2026-12-12 on `story/3-14-lock-in-expiry-producer`; sent to the Panel by BigDev 2026-12-12; the Hindi lines below were read by BigDev — "Hindi is fine".)* Everything below is the question **as it was put**, unedited.

**§0 gate (applied before writing):** the Panel's. Two parts: (1) a ratified line — *"no renewal card while the Pariwar's fee is optional"*, `-584` Q2 (c2) — would be **replaced**, and the Panel's own earlier ruling *"paying stays possible at any time"* (`-515` Q1 B) is the clause it collides with; (2) the new card **asks a member for money and says what the fee is for** — what the Trust says to a person. **The mixed question is split:** which screen the button opens and how it is built is ours and is not asked here.

---

# The question

**In one sentence:** While the membership fee is optional, a member who has already paid once has **no button anywhere in the app to pay again** — should the app show them a card inviting them to pay, in the words below, instead of showing them nothing?

**Why it cannot be decided without you:** On 12 December you ruled *"(c) suggestion is ok"*, which includes *no renewal card while the fee is optional*. The note you were given said *"They can still pay from the 'Membership fee' card."* That sentence is **not true for a member who has paid**: that card is shown only to members who have **not** paid. So the ruling was made on a reason that does not hold for exactly the members it hides the card from. Only you can change a ruled line, and the card says what the Trust uses the fee for.

## The one fact that decides it

**The "Membership fee" card is shown only to a member who has never paid. The renewal card is shown only to a member who has. With the renewal card hidden, a member who has paid once is shown no way to pay.** Nobody lapses while the fee is optional, so the old "Your membership has lapsed" words would indeed be wrong — that part of your ruling stands. The gap is only the missing way to pay.

---

# What you are choosing between

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Show a "Membership fee" card to a member who has paid and whose year has passed, while the fee is optional.** *(BigDev's suggestion.)* Words below. No "lapsed", no "grace", no "cover". Same button as today ("Pay the fee"). | A member who wants to pay again can. A member who does not is not told anything is wrong. | The Trust is **asking a member who has already paid for money again**, with the app, on the home screen. Some members may feel pressed even though the words say *"whenever you wish"*. It also **replaces a ratified line** (`-584` Q2 (c2)). |
| **B** | **Keep it as ruled: no card.** | Nothing changes. | A member who paid and wants to pay again has **no way in the app** — they would have to ask staff. This sits badly with *"paying stays possible at any time"* (`-515` Q1 B). |
| **C** | **No home-screen card. Put a quiet "Membership fee" line on the "Membership status" screen instead.** | A member who looks can pay; nobody is prompted. | Fewer will find it; it is a new place to build; it is still a new ask on a screen about status. |

**The words for A** (the English is BigDev's idea made into a sentence; the card's title and button are the words members already see on the "Membership fee" card):

| | English | हिन्दी |
|---|---|---|
| Title | Membership fee | सदस्यता शुल्क |
| Body | Your fee helps the Trust with its day-to-day work. You can pay it whenever you wish. | आपका शुल्क ट्रस्ट के रोज़मर्रा के कामकाज में मदद करता है। आप इसे जब चाहें दे सकते हैं। |
| Button | Pay the fee | शुल्क का भुगतान करें |

*Who sees it:* only a member who has paid before and whose paid year has passed (the same members who used to see the renewal card). A member who joined **without** paying already sees the existing "Membership fee" card from the day they join, and keeps seeing it until they pay — nothing changes for them. A member in their first paid year sees nothing yet. *Where the fee is **required**:* nothing changes — they still see the renewal card with the ruled words ("Renew so your family can again receive your colleagues' support").

**Our reading:** **A**, because *"paying stays possible at any time"* is your own ruling, the sentence says no more than you have already said about the fee (`-515` Q1 B named what it pays for: *"the app, home visits, growth"*), and it makes no promise about being helped — **but make it separable**: if you prefer B or C, the words below are not needed.

---

# What is at stake right now

- **Live today:** nothing. This is not in production: the lock-in ending (Story 3.14) is not switched on yet.
- **Blocked:** nothing. Story 3.14 can land with your 12 December ruling as it stands.
- **If nothing is decided:** B stays — a member who has paid has no pay button while the fee is optional.

---

# How much to trust this note

- **Earlier versions of this question:** it was raised after the 12 December ruling, by code review, and has no earlier version. The 12 December note (c2) row **was wrong** about the "Membership fee" card — corrected here, and the code comment that repeated it has been corrected.
- **Corrected in this note:** the first idea was to *"reinstate the renewal card"*; the app's renewal card says the membership "lapsed", which is untrue while the fee is optional, so A uses a new card with new words instead.
- **Still uncertain:** (1) **how many members are affected** — we do not know how many members have paid and whose year has passed; (2) we looked at the **app and the reminder job only** — we did not search every message the Trust can send, so there may be another route a member could be asked through; (3) the English is a first draft of BigDev's idea; (4) a member in their **first paid year** sees nothing under A (their paid year has not passed) — we chose that so a member who has just paid is not asked again, and C would let them pay if they wish.

---

# In plain English

When the joining fee became optional, you ruled that members who have paid should not see the yearly "renew" card, because nobody now loses their membership for not paying. That is right — the old words would be false. But the app has two cards about the fee: one for members who **have not** paid, and the renewal card for members who **have**. Hiding the second one means a member who paid once and would happily pay again has no button to do it. We suggest a small, honest card for them: *the fee helps the Trust's day-to-day work; pay whenever you wish.* If you would rather not ask a paid member again, say B; if you would rather not put it on the home screen, say C.

---
---

# EVIDENCE — for the record, not for the meeting

## E1 — What is already ratified, verbatim

> **`-584`** (`2026-12-12-584`, Trustee-ratified, DR + KB), clause 2 **(c)**: *"(c1) … ; (c2) no renewal card while the Pariwar's fee is optional;"* — the ruling as relayed: *"by DR and KB / Q1 A, Q2 (a) suggestion ok, (b) A, (c) suggestion is ok, (d) suggestion is fine. Q3 A"*.
>
> **The note's (c2) row** (`trustee-panel-routing-note-2026-12-12-3-14-when-the-lock-in-ends.md`, § (c)): *"**No renewal card while the Pariwar's fee is optional.** While the fee is optional nobody lapses (renewal reminders are already off — 28 November), so the line is untrue: the member is still covered. They can still pay from the "Membership fee" card."*
>
> **`-515`** (`2026-11-27-515`, Trustee-ratified), clause 1 **Q1 — B**: *"Both optional until you decide otherwise. "A person who presses Submit without paying is a member after the same 15-day wait from that day; paying stays possible at any time; nobody loses their membership for not renewing.""* — and the cost as put, accepted: *"The fee pays for running the Trust (the app, home visits, growth) — less of it comes in; members may never pay;"*.
>
> **`-524`** (`2026-11-28-524`, author-commit), item 6: *"**Renewal while the fee is optional:** ⛔ grace, ⛔ grace expiry and ⛔ renewal reminder …"*.

## E2 — What is NOT ratified

No ruling covers: a card (or any ask) addressed to a member **who has already paid** while the fee is optional; the words *"Your fee helps the Trust with its day-to-day work"*; or a "Membership fee" line on the status screen. `-584` itself lists as not covered *"a member graced or lapsed while the fee was required, made optional again (3.17 W2 + W24)"* — a different population, still open, ⛔ touched by this note only in that option A would show them the card too.

## E3 — What the code actually does (traced, not quoted from comments)

- `apps/mobile/components/fee/JoiningFeeHomeCard.tsx:44` — `joiningFeeCardFor`: `'fee_later'` only when `status.lockInEntered && !status.paid` ⇒ **a member who has paid never sees the "Membership fee" card.**
- `apps/mobile/components/renewal/RenewalStatusWidget.tsx:62` — `if (!feeStatus.isSuccess || feeStatus.data.feeOptional) return null` (`-584` Q2 (c2) as built) — it shows only for a member with `paid_through`.
- `apps/mobile/components/renewal/RenewalStatusWidget.tsx:86` — `router.push('/(renewal)/payment')` is the **only** route to `(renewal)/payment`; `(fee)/joining-fee` is reached only from the "Membership fee" card.
- `apps/jobs/src/member-renewal-lifecycle.ts` — reminders and grace are skipped unless the Pariwar's fee is required (`createJoiningFeeRequiredReader`).
- *Inference, not read to the end:* the server's `renew/intent` does not appear to check the fee switch (`handlers.ts` `renewIntent` contains no `feeRequired` read) — so building A needs **no new payment route**.
- **Not searched:** push, SMS or WhatsApp senders other than the renewal reminders.

## E4 — Commands to re-verify every claim (run 2026-12-12; none returned empty)

```
grep -n '^### Decision 2026-12-12-584' .decision-log.md          # -584 (1 line)
grep -n '^### Decision 2026-11-27-515' .decision-log.md          # -515 (1 line)
grep -n '^### Decision 2026-11-28-524' .decision-log.md          # -524 (1 line)
grep -c 'paying stays possible at any time' .decision-log.md     # 1
grep -c 'The fee pays for running the Trust' .decision-log.md    # 1
grep -n 'They can still pay from the "Membership fee" card' _bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-12-3-14-when-the-lock-in-ends.md   # the (c2) row
grep -n 'status.lockInEntered && !status.paid' apps/mobile/components/fee/JoiningFeeHomeCard.tsx
grep -n 'feeStatus.data.feeOptional' apps/mobile/components/renewal/RenewalStatusWidget.tsx
grep -rn "router.push('/(renewal)/payment')" apps/mobile/components
grep -n 'isFeeRequired' apps/jobs/src/member-renewal-lifecycle.ts
sed -n '/async renewIntent/,/emitAuthAudit/p' apps/api/src/modules/vyawastha-shulk/handlers.ts | grep -c 'feeRequired\|readJoiningFeeRequired'   # 0 = no fee read (the inference)
```
