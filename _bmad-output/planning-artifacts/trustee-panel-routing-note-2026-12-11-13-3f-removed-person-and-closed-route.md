# Trustee Panel routing note — what the field worker's list shows for a person the Trust has removed (and one case told)

> **Status: WRITTEN 2026-12-11, ⛔ NOT SENT.** Written for Story 13.3f (the field worker's joining checklist — ruled by you on 10 and 11
> December, `-579` and `-580`), after the story's code review. It carries **one question** (PQ1) and **one told line** (T1).
> ⭐ **Nothing is live.** The worker's list of people is switched off (`field_worker_people_list`); no field worker works in production.
> **Before it is sent, two things are owed:**
> (1) The commands in E4 are run on the tip the note is sent from; an empty result is a finding. E4 was run at writing and again on the
> committing tip (2026-12-11) — see E4.
> (2) BigDev decides whether PQ1 goes to the Panel at all (§0 below explains why we think it does). **This note contains ONE new line of
> Hindi** — option C's *"सदस्यता: अब सदस्य नहीं हैं"* (EN *"Membership: no longer a member"*). BigDev chose this wording on 2026-12-11 from a
> dialog that showed him the Hindi beside two other drafts, and **read it as written: *"yes, hindi is fine"* (2026-12-11)**. The T1 line is
> the one he already read (*"Hindi is fine"*, 2026-12-11). **Not recorded:** the channel, the send time, and whether the text sent equals
> this file at the commit that introduces it — BigDev: *"I am sending it to panel now"* (2026-12-11, said before the send).

## §0 — the gate

**It is the Panel's (PQ1):** the question is what the Trust lets a paid recruiter see about a person the Trust has removed — whether the
recruiter can tell, from the list, that the person is no longer a member. That is what the Trust DISCLOSES about a person.

**Stripped of every reference, the question reads:** *"when the Trust removes someone from membership, should the worker who brought them
in keep seeing that person as before, or see something different?"* It would not embarrass us in front of a trustee — it is a question
about a person, ⛔ about code.

**It was first filed as a told line, and that was wrong.** The story's code review (2026-12-11, round 2) recorded this as
"carry it as a TELL beside the closed-route line". Re-reading it against the gate, it is a MIXED case, and we split it:
- **The Panel's half (PQ1 below):** what the worker is shown for a removed person — *keep the person looking like anyone else, hide one
  word, or say so* — because every choice changes what the worker can learn about a person, and a line that hides something by leaving
  it out tells a careful worker as much as a line that says it.
- **The engineering half, decided and built by us, not asked:** *how* the checklist knows a person is removed (the same record the Trust's
  own identity list already uses). No Panel decision is needed for that.

**T1 (the closed photos route) stays a told line:** BigDev has decided it under `-580`'s own deciding fact, it widens nothing the Panel
did not already accept, and it changes no one's pay or notice. It is told so that the Panel can object.

---

> ## ✅ RULED 2026-12-11 — [Decision 2026-12-11-581](../../.decision-log.md#decision-2026-12-11-581) (Trustee-ratified)
>
> **Relayed by BigDev, verbatim:** *"by DR and KB / option C"* (Dhiraj Rahul, Kalpana Bharti).
> - **PQ1 — C:** one line on a removed person's entry, *"Membership: no longer a member"* (*"सदस्यता: अब सदस्य नहीं हैं"*), ⛔ the reason,
>   and no days-left countdown. Our suggestion (BigDev's reading); a match. Narrows `-579` Q4 A by name, for a removed person only.
> - **Told T1** (the closed photos-route case): no objection recorded — silence, ⛔ approval.
> - **Not covered:** the reason; the identity word (unchanged); reinstatement and removed-then-erased (author's readings, BigDev confirms at
>   build); whether a removed person counts toward earnings (Story 13.5); whether they can still pay.
> ⭐ Everything below is kept **unedited** as the question **as it was put** ([[feedback_supersede_never_reinterpret]]).
>
> *(The status line at the top of this file, "WRITTEN, ⛔ NOT SENT", is the state at the commit that introduced the note, `58211c22`; it
> is not edited.)*

---

# The question (PQ1)

**In one sentence:** when the Trust has removed a person from membership, should the field worker's list go on showing that person's line
exactly as it shows anyone else's — including the days left to pay the joining fee — or should it change?

**Why it cannot be decided without you:** your rulings on the worker's list say what each line shows for a person who is still joining.
None says what happens when the Trust removes that person. The list was designed, by us and ⛔ never put to you, to say *nothing* about a
person's standing — and that was written before the list had a countdown and an identity line that follow the Trust's own records.

## The one fact that decides it

**A removed person stays on the worker's list, and nothing on the list says they were removed — but two words still follow the Trust's
records.** (1) The *days left to pay the joining fee* keep counting down for a joined person who has not paid, whether or not they were
removed. (2) *"Identity checked: waiting for the Trust's check"* becomes *"Identity checked: not yet"* the moment the person is removed,
because the Trust's list of identity checks drops them. So the worker sees a person's line change, with no reason, and ⛔ can never be
sure whether it means *removed* or *never started*.

---

# What you are choosing between

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Say nothing — as built.** A removed person's line follows the same rules as anyone's: the days left keep counting; "waiting for the Trust's check" becomes "not yet". | The worker is told nothing about the person's standing. | **The checklist exists to get a person to finish joining and pay — so a worker who is told nothing will keep trying to do exactly that with someone the Trust has removed.** The worker may also notice the line change and guess why. We have ⛔ checked whether a removed person can still pay the fee (see "How much to trust this note"). |
| **B** | **No days left for a removed person.** The fee line reads "Fee: not paid" with no countdown. | The worker stops being nudged to chase a removed person. | **The missing countdown is itself a signal:** a worker who sees a person who joined last week, has not paid, and has no days left can work out they were removed. It also does ⛔ fix the identity word, which still falls to "not yet". |
| **C** | **Say so, plainly:** one extra line for a removed person — *"Membership: no longer a member"* (*"सदस्यता: अब सदस्य नहीं हैं"* — BigDev chose it) — and no days-left countdown. ⛔ the reason. *(Our suggestion — BigDev's.)* | The worker knows to stop chasing a person who cannot join; the person's line is no longer a puzzle. | The Trust tells a paid recruiter that a person it brought in was removed. The reason stays hidden, but the fact is disclosed; the Panel accepted a smaller version of this for the worker's own removal (*"the refusal itself now tells the worker … that they are no longer active"*, `-555` Q2 A). A new worker-facing line. |

**Our reading: C** — **because** the whole reason the worker is shown the stages is to get the person to finish joining and pay (BigDev,
2026-12-11). A worker who is told nothing will go on contacting a removed person to do just that — the one thing the Trust would not want
— and B hides the fact in a way a careful worker can undo. C costs a disclosure, but a small one: the worker learns *that*, never *why*,
and you have already accepted the same kind of disclosure about the worker's own removal.
⚠ If you would rather the worker learn nothing about a person's standing, A is the narrowest — its price is the one above. B is the one we
advise against: it looks like silence and is not.

*(Our reading can be rejected and the note still used: A, B and C are each complete.)*

---

# Told — ⛔ asked

- **T1 — a person whose photos could not be read, while the photos route is closed for them.** On 11 December you ruled that, when the
  Trust could not confirm an identity, the worker's line says *"Identity checked: the Trust could not confirm it yet"* — never the reason
  (`-580`, option C). The ruling named every reason except one case: **unreadable photos while the Trust has closed the photos route** for
  that person's group (the person cannot send new photos; their own app tells them to *"show an original government photo ID … to the
  Trust's staff"*). BigDev's reading (*"Same C line, told"*): the worker sees the same fourth line, because the fact that decided your
  ruling holds for them exactly — they are still on the Trust's list and the next step is the person's. The alternative — *"Identity
  checked: new photos needed"* — would be untrue for them, because they cannot send photos. It is built that way, and was checked on a
  phone in Hindi on 11 December. **You may object; silence is recorded as silence, ⛔ approval.**

---

# What is at stake right now

- **Live today:** nothing. The worker's list is switched off; no field worker works in production.
- **Blocked:** nothing. The checklist is built with A (and T1 as told); if you rule C it is one added line and one rule (no countdown for a
  removed person) in one place — ⛔ a migration.
- **If nothing is decided:** A stays — the line follows the same rules for a removed person as for anyone, and a worker may contact them.

---

# How much to trust this note

- **Earlier versions of this question:** none sent. The *removed person* case was first recorded as a told line (code review of Story
  13.3f, round 2, `CR2-D3`, 2026-12-11) — **that was wrong**, for the reason in §0: hiding or showing a word changes what the worker can
  learn, so it is a choice about disclosure, ⛔ a notice. It is corrected here and the story's record is corrected beside this note.
- **Our reading changed while writing this note.** The first draft recommended **A** (say nothing) and rated C as the honest way if the
  Panel wanted workers not to chase. BigDev (2026-12-11) pointed out that the whole purpose of showing the worker the stages is to get the
  person to finish joining and pay, so a worker who is told nothing will keep trying with someone removed — and that telling is therefore
  better. We agree; the reading is now **C**. The options and their costs are unchanged; only which one we recommend moved.
- **Corrected in this note:** the draft first said *"the Panel has ruled the list says nothing about status"*. It has ⛔ — that sentence
  is the 13.3 story's own design rule (parent AC7), and the decision log contains it nowhere (E4 greps it: zero hits). It is stated as
  the author's rule throughout.
- **Still uncertain:**
  - **Whether a removed person can still pay the joining fee.** We did ⛔ trace it. If they cannot, A's cost is a nudge to someone who
    cannot act on it; if they can, the worker's effort is not wasted.
  - **Whether a removed person still counts toward the worker's earnings.** `-578` says a member counts when their identity is confirmed
    and they paid within 30 days; it does not mention removal. That is Story 13.5's (paying workers), ⛔ this note's.
  - **How often it happens** — nothing is live, so there are no numbers.
  - **"Removed"** here means the Trust's *terminated* overlay on a member. A person who *withdrew* cannot occur while the lock-in period
    never ends, and a reported death is already made uniform (told as T3 on 11 December); neither is the subject of PQ1.
  - **The countdown for a removed person is read from the code, ⛔ asserted by a test** (the identity word is). E3 says which.

---

# In plain English

When the Trust removes a person from membership, they stay on the list of people a field worker brought in, with their steps as recorded
and nothing saying they were removed. Two things on that list still follow the Trust's records: the days left to pay the joining fee keep
counting, and a person who was "waiting for the Trust's check" shows "not yet". The worker is shown these stages to help the person finish
joining and pay — so, left as it is (A), a worker will go on trying to do that with someone the Trust has removed. We suggest telling them
plainly (C): one line, *"Membership: no longer a member"*, never the reason, and no countdown. The alternatives are to leave it (A — the
narrowest, but the worker keeps chasing) or to stop the countdown only (B — which quietly tells a careful worker the person was removed,
without saying so). We also tell you one thing: a person whose photos
could not be read, while the Trust has closed the photos route for them, shows the same line you ruled for other unconfirmed identities —
*"the Trust could not confirm it yet"* — because the other possible line, *"new photos needed"*, would be untrue for them.

Nothing is live. If this summary and the evidence below disagree, the evidence is the record.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> **`2026-12-11-580` item 1 (option C, as put):** *"**A fourth line: "Identity checked: the Trust could not confirm it yet"** ("पहचान की जाँच:
> ट्रस्ट अभी पुष्टि नहीं कर सका" — BigDev read it). ⛔ the reason."* — *"The worker knows the person needs help to show their ID to the
> Trust, and can help arrange it."*
> **The fact the Panel was given:** *"After "could not confirm", the person is still on the Trust's list of identity checks, and the next
> step is the PERSON's"*.
> **What it does NOT cover (its own words):** *"a person whose photos could not be read while the photos route is closed for their cohort —
> named only in the note's EVIDENCE (E2), ⛔ in the question as put"*.

> **`2026-12-10-578` item 1 (Q1 A, as put):** *"**Pay on approval and the fee alone.** A worker is paid by the system for a member once the
> member's identity is confirmed (membership approved) and the member paid the joining fee within 30 days of pressing Submit."* (The
> decision's own wording note: the system CALCULATES, the Trust PAYS.) It does not mention a removed person.

> **`2026-12-08-564` Q1 B cost, as put and accepted:** *"A recruiter keeps a dated progress line about a person who asked to be forgotten.
> A nameless line among named ones tells the worker that this person had their data erased."* — the precedent that the Panel has already
> accepted a list line from which the worker can infer something about a person, once, for erasure.

> **`2026-12-06-555` Q2 A cost (the worker's own removal):** *"the refusal itself now tells the worker, before any officer has, that they
> are no longer active."* — the precedent for C's kind of disclosure, about the worker, not a member.

## E2 — What is NOT ratified

- **What the worker's list shows for a removed person** — PQ1, THIS note. The statement *"a withdrawn, terminated or deceased member stays
  listed with their steps as recorded (the app says nothing about their status)"* is the 13.3 story's parent AC7 (E3), ⛔ a ruling:
  `.decision-log.md` does not contain it (E4).
- **Whether a removed person counts toward a worker's earnings** — `-578` is silent; Story 13.5's.
- **T1's reading** — BigDev's, under `-580`'s deciding fact; told, ⛔ asked.

## E3 — What the code actually does (at `ec223de2`, on `origin/main` `34f18d46`)

- **The identity word follows the Trust's list.** `identityValidationIneligibility` (`packages/domain/src/member/identity-validation.ts`)
  returns `'terminated'` for a person under the moderation terminate overlay; `attributedIdentityStep` then falls through to `not_yet`
  (`identity-step.ts`). Tests: `identity-step.test.ts` rows "5 ✗ — TERMINATED is off the list ⇒ falls to 7" and "6 ✗ — pending-fee but
  TERMINATED ⇒ 7"; `read.spec.ts` AC1 rows "not_confirmed, then TERMINATED" and "pending-fee, typed-in, TERMINATED" → `identity: 'not_yet'`.
- **The countdown does not read the person's standing.** `feeDaysLeft` is `fee !== 'paid' && fee_days_left !== null && >= 0` over the join
  day and the receipt only (`read.ts`, the line mapping); no moderation or state column is read there. ⚠ **This is read from the code;
  no test asserts the countdown for a terminated person.** (`read.spec.ts` AC5 shows a terminated person is listed and counted; it does
  not assert the countdown.) **Inference, labelled.**
- **The list ignores the overlay for membership of the list:** *"a terminated overlay on its own hides nothing"* — `read.spec.ts` AC5
  (review) test title; a withdrawn / terminated / deceased person "stays listed with their steps as recorded (the app says nothing about
  their status)" — Story 13.3 parent AC7 and Story 13.3b's QB1 text.
- **T1 in code:** `attributedIdentityStep` step 5 sends `documents_unreadable` + `route_closed` to `could_not_confirm`
  (`identity-step.ts`); the route is asked through the manual-fallback seam once per member state, failing closed. Proven RED by mutants and,
  in the code review, through a real seeded `kyc_manual_fallback` cohort: `lock-in` → `could_not_confirm`, `pending-valid` →
  `new_photos_needed`. On a Pixel_9 in Hindi (story review CR-P2).

## E4 — Commands to re-verify every claim

```
grep -n '^### Decision 2026-12-11-580\|^### Decision 2026-12-10-578\|^### Decision 2026-12-08-564\|^### Decision 2026-12-06-555' .decision-log.md
grep -c -F 'A fourth line: "Identity checked: the Trust could not confirm it yet"' .decision-log.md
grep -c -F 'a person whose photos could not be read while the photos route is closed for their cohort' .decision-log.md
grep -c -F 'After "could not confirm", the person is still on the Trust' .decision-log.md
grep -c -F 'Pay on approval and the fee alone.' .decision-log.md
grep -c -F 'A nameless line among named ones tells the worker that this person had their data erased.' .decision-log.md
grep -c -F 'the refusal itself now tells the worker, before any officer has, that they are no longer active' .decision-log.md
grep -c -F 'the app says nothing about their status' .decision-log.md                                    # EXPECT 0 — not ratified
grep -c -F 'the app says nothing about their status' _bmad-output/implementation-artifacts/13-3-field-worker-mobile-first-dispatch-app-field-worker-dispatch-scheduler.md   # EXPECT 1
# The negative claim "no ruling covers a removed MEMBER on the worker's list": every entry that governs the list or the pay rule
# (-554 -555 -556 -563 -564 -576 -577 -578 -579 -580) — EXPECT 0 lines mentioning "terminat" in each. (Run at writing: all ten 0. An empty
# or zero result here is the EXPECTED answer; it is a negative claim, so it was run per entry, ⛔ as one loose grep.)
for n in 554 555 556 563 564 576 577 578 579 580; do awk -v n="-$n:" '/^### Decision /{p=(index($0,n)>0)} p' .decision-log.md | grep -c -i 'terminat'; done
grep -n "if (facts.moderationStatus === 'terminated')" packages/domain/src/member/identity-validation.ts
grep -n "feeDaysLeft: fee !== 'paid'" packages/domain/src/member-attribution/read.ts
grep -n "TERMINATED" packages/domain/tests/member-attribution/identity-step.test.ts
grep -n "not_confirmed, then TERMINATED\|pending-fee, typed-in, TERMINATED" packages/domain/tests/integration/member-attribution/read.spec.ts
grep -n "13.3f CR2-P1" apps/api/tests/integration/field-worker-people.spec.ts
grep -n "KD1\|CR2-D3" _bmad-output/implementation-artifacts/deferred-work.md
```
