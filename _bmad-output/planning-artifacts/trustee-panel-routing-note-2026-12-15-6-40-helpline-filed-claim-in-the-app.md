# Trustee Panel routing note — 2026-12-15 — a claim filed through the helpline: should the app show it to whoever signs in to the person's account?

> **Status: WRITTEN 2026-12-15 (first committed `470ac41d`, corrected unsent in `7361241e`); RULED 2026-12-15 — Q1 A, Decision `-593`** (see the block
> below). ⚠ The sending is ⛔ recorded: BigDev relayed the answer but ⛔ said when, by what channel, or which text was sent — the text below is the
> corrected text, kept as committed; the "⛔ NOT YET SENT" it carried when written is superseded by the relay, ⛔ by a recorded date (BigDev sends). Raised by our Story 6.40, which opens the refused-claim screen to
> families in the app (our decision `2026-12-15-592`, item 8). ⛔ Nothing here re-opens an answer you gave. ⛔ Member uses the system
> yet; nothing is live. ⭐ It also corrects one thing we told you on 1 December (see "How much to trust this note").

## §0 — the gate

**It is the Panel's:** to WHOM the Trust shows a claim — its progress, why it was refused, and the way to ask for a review — when the
person who signs in may ⛔ be the person who filed it. That widens to whom the Trust discloses a refusal. **Split out and ⛔ asked —
ours (decision `-592`):** which account the app's claim screens check (the dead member's own account, the same one every other claim
screen already checks), where the card sits, how it loads, and that a refusal on suspicion of a nominee change is asked through the
helpline. **Stripped of every reference:** *"a relative phoned the helpline to file the claim — should the dead member's phone show it?"*

---

> ## ✅ RULED 2026-12-15 — Q1 A (Decision [`2026-12-15-593`](../../.decision-log.md#decision-2026-12-15-593))
>
> **By DR and KB (Dhiraj Rahul, Kalpana Bharti), relayed by BigDev — verbatim as relayed: *"by DR and KB / Q1 A"*.**
> - **Q1 A** (this note numbers no question; it carries one table, A / B / C — the mapping is the session's reading) — **keep the current
>   entry**: the app opens the claim remembered from an app filing on that phone (a claim created there, or an existing one that filing
>   joined, a helpline-filed one included). **B** (show every claim to whoever signs in) and **C** (an operator-recorded entry) are ⛔ built.
>
> **What the ruling does ⛔ cover** (`-593` item 3): the note's suggestion to settle the reason-disclosure gap through the helpline's words
> (those words stay owed before go-live); **whether this question blocks going live** (the note left it to you; the relay answers neither
> half); the **Told** lines 1–3, which stand as told; a nominee-member's own entry; and `-592`'s other items, which stay the author's.
> **What it supersedes:** nothing. The build already equals A, so no code follows.
>
> ⭐ Everything below is kept **unedited** as the question **as it was put** ([[feedback_supersede_never_reinterpret]]).

---

# The question

**In one sentence:** when a claim was filed through the helpline or on another phone, and no app filing on the member's phone has
opened that claim there, should the app show it — how it is going, why it was refused, and a button to ask for a review — to whoever
signs in to the member's account?

**Why it cannot be decided without you:** the person holding the member's phone may ⛔ be the person who filed. Showing them the claim
— and above all the reason it was refused — decides who the Trust tells. That is yours.

## The one fact that decides it

**The app opens only a claim whose reference it remembers from an app filing on that phone.** That filing may create the claim, or
join an existing claim first filed through the helpline or on another phone. In the second case, the phone remembers the existing
claim and can show it, even if another relative originally filed it. Without an app filing that returns that claim's reference,
there is nothing on the phone to open, even though the system would let that account see it. The question is whether to show those
remaining claims too, without requiring a filing on that phone.

---

# What you are choosing between

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Keep the current entry: show the claim remembered from an app filing on that phone** (as built) | The family can open a claim created there, or an existing claim that the app filing joined, including a helpline-filed one. Other helpline-filed claims remain reachable by phone only. | An app filing may already open a claim originally filed by another relative. Families whose phone holds no claim reference cannot read the reason there; the helpline's appeal screen shows its staff ⛔ reason either, so until its words after a refusal are settled, such a family may hear ⛔ reason at all. |
| **B** | **Show every claim for the death to whoever signs in to the member's account** | Every family that has the member's phone sees the claim, the reason, and the review button — however the claim was filed. | The person holding the phone may be another relative than the one who filed — in a nominee dispute, possibly the other side — and could read the reason and ask for the one review. A new piece of work before going live. |
| **C** | **Add an entry for a helpline-filed claim when the operator records that the family uses the member's phone** | A family can open that claim without filing again in the app. Existing entry through an app filing stays as in A. | A new question for the operator at filing, which rests on the caller's word; a new piece of work; it still shows the claim to whoever holds that phone later, and does ⛔ remove A's existing way of joining another relative's claim. |

**Our reading:** **A** — **because** it keeps the same entry as every other claim screen: a reference returned by an app filing on
that phone. It does ⛔ guarantee the holder originally filed the claim — an app filing may join another relative's existing claim.
For the families still without an entry, we suggest closing the reason-disclosure gap through the helpline's words, which you will
see before going live anyway. If you prefer B or C, we will build it before going live.

---

# Told (⛔ asked)

1. For a family that files in the app on the member's phone, the refused-claim screen now opens from the home screen: the reason you
   approved, and one tap to ask for a review, with no time limit.
2. Where a claim was refused on suspicion of a nominee change made on or after the death, the app does ⛔ offer the button: it tells the
   family the refusal can be reviewed and points them to the helpline, which files the review within the 90 days — the same as the text
   you chose for the refused person (*"Please call the helpline."*). The app shows ⛔ last date.
3. Once a review is asked for, the screen shows how the review is going and ⛔ longer repeats the reason (as built since November). If
   you want the reason kept on screen during a review, tell us — it is a separate question we have ⛔ put.

---

# What is at stake right now

- **Live today:** nothing — no member uses the system.
- **Blocked:** nothing in the build or its merge. Whether this blocks going live is yours; we suggest it does ⛔, if the helpline's words
  after a refusal come to you before going live.
- **If nothing is decided:** the system stays as built (option A): a helpline-filed claim opens in the app only if an app filing on
  that phone returned its reference; families without that reference still use the helpline.

---

# How much to trust this note

- **Earlier versions of this question:** no version has been sent. Review of this draft found that its deciding fact and summaries
  wrongly said a helpline-filed claim could never open in the app, although E3 already recorded that an app filing can join it.
  Those sections and option A now carry the exception; option C also states that it keeps the existing entry.
- **Corrected in this note:** on 1 December (the joining-wait note) we told you: *"The screen that shows a family why a claim was refused
  exists in the system, but no family can reach it yet … So the words below will be seen only once that screen is opened to families"*,
  and *"it goes live with that screen"*; and your ruling recorded that *"the family sees the words only once a staff member refuses the
  claim"*. Each is still true as worded, but together they implied EVERY family would reach the screen. **That is incomplete:** the
  screen opens only when the phone holds the reference returned by an app filing — either a new claim or an existing claim it joined.
  Families who filed through the helpline or elsewhere and have no such reference still cannot open it — this question is about them.
- **Still uncertain:** how many families will file through the helpline rather than in the app — ⛔ known before going live.

---

# In plain English

We have opened the screen that tells a family why their claim was refused and lets them ask for a review. The phone needs a claim
reference returned by an app filing there. That can be a new claim, or a claim first filed through the helpline that the app filing
joined — so the person holding the phone is ⛔ necessarily the original filer. Families without that reference still cannot open the
claim there. We could show those remaining claims to anyone who signs in on the member's phone, including another relative in a
nominee dispute. We suggest keeping the current entry and making sure the helpline tells families without it the reason — words we
will bring to you before going live.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> `2026-12-01-536` item 1 — *"What the Panel was told for both options holds: the family sees the words only once a staff member
> refuses the claim; one review, no time limit; a review can change the result only if a date was wrong."* Item 5 — *"What this does NOT
> cover: the helpline's words before a family files (owed before go-live — `-535` item 9); mounting the appeal card (row `6-40`); Row 60
> (c)."*
>
> `2026-10-07-293` item 1 B — the refused person's text: *"The claim for [member] could not go ahead. It can be appealed until [date].
> Please call the helpline."*
>
> `2026-10-07-291` Q1 A — a `-239` refusal can be appealed within 90 days; *"is told the refusal can be appealed"*.
>
> `2026-11-21-473` §0 — *"what a family is told about a person after a claim is filed (Q3, Q4: what the Trust DISCLOSES)"* — the Panel's.

## E2 — What is NOT ratified

- Which account a claim is shown to — our decision `2026-12-15-592` item 1 (the dead member's own account, as every other member claim
  screen); this note asks only about the ENTRY for a claim not filed on that phone.
- The helpline's words before filing (`-535` item 9) and after a refusal (our record 6.39b-DL13a) — owed, ⛔ drafted.
- Whether the reason stays on screen during a review (`-592` item 7) — ⛔ asked.
- That a `-239` refusal is asked through the helpline with ⛔ date in the app — `-592` item 2, a departure by name from `-291`'s
  unratified reading.

## E3 — What the code actually does

- At `355f6f43`: the member app remembers a claim it filed on the device (`apps/mobile/lib/filed-claim.ts`, `filed-claim:<memberId>`);
  Home's claim entry opens `(claim)/shepherd` only when that pointer exists. ⛔ Member route lists a member's claims.
- Every intake writes `claims.claimant_actor_id` NULL — the helpline included (`apps/api/src/modules/claims/claims.helpline.handlers.ts`,
  *"claimant_actor_id stays null (v1 null-claimant policy)"*). The member claim routes (and, from Story 6.40, the two appeal routes)
  authorise the account whose id is the claim's `deceased_member_id` — for ANY claim of that death. *Inference:* the gap is the ENTRY,
  ⛔ the authorisation.
- An app filing that converges onto an existing helpline-filed claim stores THAT claim's id as the pointer (`claims.service.ts`, the
  cross-channel intake returns the canonical claim) — so such a family does reach it.
- The helpline's appeal screen (`apps/admin/src/modules/helpline-claims/HelplineAppeal.tsx`) shows ⛔ refusal reason.

## E4 — Commands to re-verify every claim

```
grep -n '^### Decision .*-592:' .decision-log.md                  # our build decisions (item 8 = this note)
grep -n '^### Decision .*-536:' .decision-log.md                  # item 1, item 5
grep -n '^### Decision .*-293:' .decision-log.md                  # item 1 B text
git grep -n 'claimantActorId: null' -- apps/api/src/modules/claims # the helpline writes NULL
git grep -n "filed-claim:" -- apps/mobile/lib                     # the per-device pointer prefix
git grep -n 'cross-channel' -- apps/api/src/modules/claims/claims.service.ts # an app filing can return an existing claim
git grep -n 'setFiledClaimCaseId' -- 'apps/mobile/app/(claim)/acknowledgement.tsx' # that returned reference is remembered
git grep -n -E 'refusal_reason|refusalReason' -- apps/admin/src/modules/helpline-claims/HelplineAppeal.tsx   # empty (rc 1): ⛔ reason on the helpline appeal screen
```
