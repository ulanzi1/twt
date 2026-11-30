# Trustee Panel routing note — the photos of ID documents a person sends when DigiLocker does not work: two new reasons a member is told, what happens to the photos when someone never finishes joining or is terminated, an Aadhaar photo found after a death, and what the member's data download shows

> **Status: SENT and RULED 2026-11-29 — Decision `2026-11-29-531`** (Trustee-ratified, DR + KB; relayed by BigDev). Sent: BigDev, *"sent"*. ⚠ Not recorded: the channel, the send time, and whether the text sent is identical
> to this file as committed at `0dbf0b6c` (the file is unchanged from `0dbf0b6c` to the tip `a1b4efb5`). Owed item (3) was ⛔ run
> before sending; it was run AFTER, at `a1b4efb5`, and every command returned what E4 says (four decisions found, both note quotes
> found, `-508` Consequence 1 found, the appeal module's no-deadline line found, the withdrawal states found, three `lock_in_expired`
> hits — all comments or readers, ⛔ producer — both erasure routes found, the how-line key in both languages). ⏳ Awaiting the ruling.
> The original status line follows.
> **2026-11-30 — dated annotations (Story 3.16 code review, round 1; ⛔ no word of the note AS PUT is edited):**
> (1) The status above says "SENT and RULED" and, in the same block, "⏳ Awaiting the ruling" — the second sentence was true when
> it was written; the note IS RULED (Decision `-531`). (2) Told line 1 (*"A deleted photo is gone for good: the storage area keeps
> no deleted copies"*) was put as fact. It is the DESIGN, and it rests on a bucket setting — soft-delete retention zero, versioning
> off — that is not yet provisioned: ADR-0034 Amendment A records the live provider state as UNVERIFIED, Google Cloud Storage
> defaults to 7-day soft delete, and roster Row 61 (g) is the leg that makes it true. The staff screen's *"deleted at once and
> cannot be recovered"* rests on the same setting. Whether the Panel is told is BigDev's.
> **Status (as written): WRITTEN 2026-11-29, ⛔ SENT.** Written from Story 3.16 (Task 0.5, at BigDev's ask: *"prepare routing note for
> panel"*), which builds what you ruled on 25 November (follow-up Q1 E — uploaded documents and a selfie, with a meeting as the
> fallback; Q4 B — the photos kept while the person is a member). ⛔ Member uses the system yet. ⛔ Nothing is built yet: the
> story's code starts after this note and the story's own build questions. ⛔ Nothing waits on your answer to be built or merged;
> the uploads do ⛔ go live until you have ruled.
> **Before it is sent, three things are owed:**
> (1) BigDev reads every Hindi line below and records any change ([[user_bigdev_reads_hindi_member_copy]]) — ⛔ read yet.
> (2) The lines in "What we are building, and why" and each "Built until you rule" are re-checked against BigDev's answers to the
> story's build questions (O1–O4, O6–O8, Story 3.16 Task 0.2) — ⛔ answered yet. Lines 1, 2, 7 and 8 there assume the recommended
> answers to O2, O8, O1 and O3, and Q1 (c) exists only if O8 is answered as recommended (staff may delete an Aadhaar photo outside a
> check); a different answer changes the note before sending.
> (3) The commands in E4 are run on the tip the note is sent from, and any empty result is a finding.
> **2026-11-29 — (1) DONE:** BigDev read the three new Hindi lines (shown in the session with the English beside it — the two reason
> lines of Q1 (a) and Q1 (c) B's message) — *"Hindi is ok"*. ⛔ change. This is BigDev's read of the draft, ⛔ the Panel's approval of
> the words. (2) and (3) are still owed.
> **2026-11-29 — (2) DONE for the lines it names:** BigDev answered O1 *"Keep, open to all (Recommended)"*, O2 *"Plain bytes +
> signed URLs"*, O3 *"In-app expo-camera (Recommended)"*, O8 *"Any held copy (Recommended)"*. Told line 1 was REWRITTEN to O2's
> answer (it had said the photos are encrypted before they are stored); lines 2, 7, 8 and Q1 (c) stand as written. O4, O6 and O7
> are still open, but no line of this note depends on them (Q2's "Built until you rule" is O7's recommended answer — re-check it if
> O7 is answered otherwise). (3) is still owed.
> **2026-11-29 (after sending) — O7 answered 30 days** (BigDev, after a first "keep until the Panel rules": *"Switch O7 to 30 days
> (Recommended)"*) ⇒ Q2's "Built until you rule: A" stays true; ⛔ correction is owed to the Panel. O4 and O6 change no line here.

## §0 — the gate

**It is the Panel's:**
- **Q1** — what a member is TOLD: (a) the words for two new reasons staff may record, which change the list of lines you approved
  on 26 November; (b) what a person whose photo was too unclear to check may do about it, which your ruling of 25 November does not
  cover; (c) whether a person is told when staff delete a photo of their Aadhaar that showed the whole number.
- **Q2 and Q3** — what the Trust HOLDS about a person, and for how long: the photos of someone who never finishes joining, and of
  a member the Trust terminates. Your 25 November ruling covers *"while the person is a member"* and *"when they leave"*; neither
  case is clearly inside those words.
- **Q4** — two things you have ratified that pull against each other and the law: *"once a death is reported, nothing is erased"*,
  and the cost you accepted for E, that an Aadhaar photo showing all twelve digits must be destroyed at once.
- **Q5** — what the Trust DISCLOSES to a person about themselves: what their data download says about their photos.

**Split out and ⛔ asked — ours** (your 25 November note gave these to us by name): how the copies are stored and protected, the
camera screens, and the check on the phone that an Aadhaar photo shows only its last four digits; the staff screens; the deletion
mechanics. **Counsel's, ⛔ yours:** whether the law requires or forbids each answer below. Each is listed with counsel, and none of
your answers waits on counsel.

**Stripped of every reference, the questions read:** *"what do we tell a person about their ID photos, how long do we keep the photos
of someone who is not, or is no longer, a member, and may a photo the law says we must not keep be deleted after a death?"*
These are questions about people, ⛔ about code.

---

> ## ✅ RULED 2026-11-29 — Decision `2026-11-29-531` (Trustee-ratified, DR + KB)
>
> As relayed by BigDev: *"by DR and KB / Q1 (a) - approved, Q1 (b) B, Q1 (c) A / Q2 A, Q3 A, Q4 A, Q5 A"*.
>
> - **Q1 (a) — approved:** the two new reason lines, English and Hindi, as written.
> - **Q1 (b) — B:** a person whose photo was too unclear may send the photos again; a meeting stays open (our suggestion). ⚠ The
>   new "how" line for that reason comes back to the Panel (as the option said) — ⛔ drafted yet.
> - **Q1 (c) — A:** told nothing (⛔ our suggestion, which was B).
> - **Q2 — A:** deleted after 30 days (our suggestion). **Q3 — A:** kept as for a member (our suggestion).
> - **Q4 — A:** staff may open and delete an Aadhaar photo showing the whole number even after a death is reported; nothing else
>   is erased (our suggestion). The decision reads "open" narrowly — the Aadhaar photo only (BigDev may object).
> - **Q5 — A:** the list only (our suggestion).
>
> ⛔ NOT covered (see the decision): the Q3 confirm (a lapse is ⛔ "leaving") was ⛔ answered and stays our reading; every legal
> half (Q2's DPDP s.8(7), Q4's s.8A(4)(b) against `-423`, Q5's right of access) is counsel's and stays open; WHERE the Q1 (b) re-send
> is built is BigDev's. Everything below is **unedited** — the questions **as they were put**
> ([[feedback_supersede_never_reinterpret]]).

---

# The questions

**In one sentence:** when a person who cannot use DigiLocker sends photos of their PAN card, their Aadhaar (last four digits only)
and their face, what does the app say when staff cannot confirm them for two new reasons, how long are the photos kept when the
person never becomes a member or is terminated, may an Aadhaar photo showing the whole number be deleted after a death is reported,
and what does the person's data download say about the photos?

**Why it cannot be decided without you:** each answer changes what the Trust tells a person, what it holds about them and for how
long, or what it gives them about themselves. You ruled the route and the holding on 25 November, but in words that stop short of
these cases.

## The one fact that decides most of it

**The photos are taken before the person is a member, and a member's ending is never final.** A person sends the photos while
joining. Only pressing Submit at the end makes them a member, and many will stop before that. And a termination can be appealed at
any time: the rulebook (§8.8) sets no time limit, and the system has none. So "while the person is a member" does not say what
happens to the photos of someone who never became one, and "deleted when they leave" cannot wait for a termination to become final,
because it never does.

---

# Q1 — what is the member told?

## Q1 (a) — the words for two new reasons

Staff who look at the photos can record that they could not confirm the person, with a reason. Four reasons exist today, and you
approved their words on 26 November. Uploaded photos bring two new ones:
- **"the photos could not be read"** — too blurred, dark or cut off to check;
- **"the Aadhaar photo showed the whole number"** — staff then delete that photo at once.

Both use the "how" line you already approved for a photo that did not match: show an original photo ID to staff, in person or on a
video call. That is the fallback you ruled for E.

| Where it appears | English | Hindi |
|---|---|---|
| Reason — the photos could not be read | Reason: the photos you sent could not be read clearly. | कारण: आपकी भेजी गई फ़ोटो साफ़ पढ़ी नहीं जा सकीं। |
| Reason — the Aadhaar photo showed the whole number | Reason: your Aadhaar photo showed the whole Aadhaar number, so we deleted it. | कारण: आपकी आधार की फ़ोटो में पूरा आधार नंबर दिख रहा था, इसलिए हमने उसे हटा दिया। |
| How (both — unchanged, approved 26 November) | To finish this, show an original government photo ID (for example your Aadhaar card, PAN card or voter ID card) to the Trust's staff, in person or on a video call. Staff may phone you to arrange it, or you can ask for help here. | इसे पूरा करने के लिए, अपना कोई मूल सरकारी फ़ोटो पहचान पत्र (जैसे आधार कार्ड, पैन कार्ड या वोटर आईडी कार्ड) ट्रस्ट के कर्मचारियों को आमने-सामने या वीडियो कॉल पर दिखाएँ। कर्मचारी समय तय करने के लिए आपको फ़ोन कर सकते हैं, या आप यहाँ मदद माँग सकते हैं। |

**Approve as written, or change them.** ⚠ Under Q1 (b) B, the "how" line for "could not be read" changes, and new words come back to
you then.

## Q1 (b) — a photo too unclear to check: a meeting only, or send it again?

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **A meeting only** — the person shows an original ID to staff, as for a mismatch. | One way to finish, the same as every other reason. | A blurred photo is the most common failure and suggests nothing wrong, yet it costs the person a meeting or video call and costs staff the time. |
| **B** | **The person may send the photos again** (our suggestion), once or more; a meeting stays open as well. | Most people finish from their phone. | New work to build; an impostor whose forged card was too blurry gets another try (they learn only that it was unclear, which they already knew). The "how" line changes and comes back to you. |

**Our reading:** **B** — **because** an unclear photo is not a sign of fraud, and sending a meeting to every blurred photo spends the
staff time that E was chosen to save. **Built until you rule: A** (no way to send the photos again). You can reject this reading and
still use the table.

## Q1 (c) — is a person told when staff delete their Aadhaar photo outside a check?

Staff can delete an Aadhaar photo that shows the whole number at any time, not only while checking it. That includes a person who has
not finished joining, and a member already confirmed. When the person is awaiting a check, they are told through Q1 (a)'s second
line. Outside a check, nothing tells them today.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Told nothing.** | The person does not learn the photo is gone. Someone still joining finds out only when staff later ask them to show an ID. | The Trust deletes a copy of a person's document without telling them. |
| **B** | **A one-time message in the app** (our suggestion): *"We deleted the photo of your Aadhaar that you sent, because it showed the whole Aadhaar number. The Trust does not keep a full Aadhaar number."* / *"आपकी भेजी गई आधार की फ़ोटो में पूरा आधार नंबर दिख रहा था, इसलिए हमने उसे हटा दिया। ट्रस्ट पूरा आधार नंबर नहीं रखता।"* | The person knows what happened and why. | New words (above, for your approval) and new work to build. A person who never opens the app is not told. |
| **C** | **A text message (SMS).** | The person is told even without opening the app. | The wording must first be approved by the telecom regulator's template system, and a wording the system rejects is never delivered; new work to build. |

**Our reading:** **B** — **because** the person should know that a copy of their document was destroyed, and the app message costs
the least. **Built until you rule: A.**

---

# Q2 — the photos of someone who never finishes joining

A person can send the photos and then stop: before pressing Submit, or after it while the joining is not finished. A person can also
send some photos and then join another way (DigiLocker, or typing their details in), leaving the photos unused. For field workers'
drafts you ruled on 27 November: *"30 days, then it and its photos are deleted for good"*.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Deleted 30 days after the last photo was sent** (or after Submit, if they pressed it and did not finish) — the same month you gave field workers' drafts (our suggestion). Unused photos of someone who joined another way are deleted on the same clock. | A person has a month to finish; after that they start again. | A person who comes back on day 31 and finishes is checked at a meeting instead. Unused photos outlive the person's joining by up to a month. |
| **B** | **Kept until the person finishes, or asks for them to be erased.** | Nothing is lost by pausing. | The Trust holds ID copies of people who never became members, with no end date. Most will never ask. |
| **C** | **Deleted within a day** if the person has not finished. | The shortest holding. | The app cannot tell someone who left from someone who paused overnight; many people would have to start again. |

**Our reading:** **A** — **because** it is your own figure for the same situation, and it ends the holding of copies for people who
are not members. **Built until you rule: A.**

# Q3 — the photos of a member the Trust terminates

You ruled the photos are kept while the person is a member and deleted when they leave. A termination is an ending the Trust
imposes, and it can be undone on appeal at any time (the one fact above).

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Kept, as for a member** (our suggestion): deleted only if the person asks for their data to be erased (which a terminated member may already ask for). | A member restored on appeal still has their photos, and their identity confirmation still stands on them. | The Trust may hold ID copies of a terminated person for years. |
| **B** | **Deleted when the member is terminated.** | The Trust holds nothing once it ends the membership. | A member restored on appeal has no photos. Their confirmation still stands, but if it is ever questioned there is nothing to look at again. A copy that a fraud case needed may be gone. |
| **C** | **Kept for a fixed time after the termination** (for example two years), then deleted. | A clear limit. | An appeal has no time limit, so the photos may be gone when a late appeal succeeds. |

**Our reading:** **A** — **because** a termination is not final, and a terminated person can already ask for erasure.
**Built until you rule: A** (nothing is deleted on termination).
**A confirm (non-blocking):** a member who stops paying and lapses is ⛔ "leaving" in our reading. They can return by paying, so
their photos are kept. No member can lapse in the system today, so nothing turns on this yet.

# Q4 — an Aadhaar photo showing the whole number, found after a death is reported

On 30 October you ruled that once a death is reported, a member's data is never erased, and on 25 November that *"once a death is
reported, nothing is erased"*. When you chose E we told you that an Aadhaar photo still showing all twelve digits *"would be unlawful
to keep the moment it arrives, so staff must be able to destroy it at once"*. The phone will check every Aadhaar photo so that such
a photo should never arrive (told line 9), but if one does and is noticed only after a death is reported, the two cannot both hold.
⚠ **Today such a photo would not be noticed at all:** staff cannot open a member's photos once a death is reported.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **An exception: staff may open and delete an Aadhaar photo showing the whole number, even after a death is reported** (our suggestion). Nothing else is erased. | The Trust stops holding what it told you it must not keep. | A narrow break in "nothing is erased", and it lets staff open a dead member's photos to look. That Aadhaar photo is then not there for the after-death check (the other photos and the record stay). |
| **B** | **No exception: once a death is reported the photos are kept and nobody opens them**, as your two rulings say. | Nothing changes after a death. | The Trust may hold, unreadable but kept, a copy we told you is unlawful to keep. |

**Our reading:** **A** — **because** it is the one copy the law forbids the Trust to hold, and the after-death check never needs the
full number. Counsel is asked whether the law requires A, and whether your 30 October ruling may stand against it.
**Built until you rule: B.**

# Q5 — what does the person's data download say about their photos?

A member can download a copy of their data. On 26 November you ruled what it says about each identity check.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **A list only** (our suggestion): for each photo, which document, when it was taken, whether it is still held or was deleted, and why. | The person knows what the Trust holds and what it deleted. | The person cannot download their own photos (they hold the originals). |
| **B** | **The list and the photos.** | The person gets everything. | The download is a file that ends up on a phone or a computer, so their ID copies then sit outside the Trust's protection. Each photo is several megabytes. |
| **C** | **Nothing about the photos.** | The person is not told what is held. | Under-serves the person's right to know what the Trust holds about them; counsel is asked what the law requires. |

**Our reading:** **A** — **because** it tells the person everything about the holding without creating a new copy outside the Trust.
**Built until you rule: A.**

---

# What we are building, and why (ours — told, ⛔ asked)

These follow from your rulings or are ours by your 25 November split. ⛔ None is a choice we are asking you to make. Tell us if any
should be.
1. **The photos are kept in a private storage area of their own**, protected by the storage provider's standard encryption, and
   staff see them only through the staff screen, which hands out a link that works for five minutes; every link handed out is
   recorded. What this costs: the photos are readable by anyone with access to that storage area, outside the app's record; and a
   link, while it works, opens the photo for whoever holds it. A deleted photo is gone for good: the storage area keeps no deleted
   copies.
2. **Only the two checkers you named see the photos:** a District Admin (members in their district) and the Pariwar Admin (any
   member). Verifiers and helpline operators, who can see the phone number to arrange a meeting, never see the photos. Staff can
   still see a confirmed member's photos later, as your choice of B put it: *"there if staff … need them"*.
3. **A photo the person retakes before sending replaces the earlier one,** which is deleted at once.
4. **Neither the fraud process nor the after-death check can see the photos yet.** You chose B on *"The member's documents are there
   if staff, the fraud process or the after-death check need them."* Only staff are built now; the other two are listed as owed
   work, and each is a new reader we will bring back to you.
5. **A member who withdraws, or whose data is erased, has their photos deleted** — but no member can withdraw until the end of the
   lock-in period is built, and erasure is reachable today only after a termination. So the app does not tell members "your photos
   are deleted when you leave" until it is true.
6. **The two existing "did not match" lines will also be read by a member checked by photos.** They speak of a "photo ID", which a
   PAN card and an Aadhaar are; our 26 November note told you the same "how" line fits them.
7. **The typed-in route stays open to everyone,** as the alternative a person may choose instead of sending photos; those members are
   checked at a meeting (your ruling A). Nobody has to send copies of their documents to join.
8. **The photos are taken inside the app,** so no copy is left in the phone's gallery.
9. **The phone checks the Aadhaar photo before it is sent** and accepts it only when it is sure the first eight digits are hidden. If
   we cannot make that check reliable, the app will accept only UIDAI's own "masked Aadhaar", as our 21 November note said.

---

# What is at stake right now

- **Live today:** nothing. No member uses the system, and none of this is built.
- **Blocked:** nothing is blocked from being built. Going live with uploaded photos waits on your answers, on counsel, on the
  privacy policy being amended, and on a test on a real phone.
- **If nothing is decided:** the uploads are built on "Built until you rule" for each question, and stay switched off for members.

---

# How much to trust this note

- **Earlier versions of these questions:** none. Our 21 November follow-up note asked whether E is allowed (Q1) and how long the
  photos are kept (Q4); these questions are what that ruling left open.
- **Corrected while writing:**
  - We first planned to offer "delete when the termination is final" for Q3. There is no such moment, because an appeal has no time
    limit, so that option is gone.
  - We first treated the download (Q5) as ours to decide; your 26 November ruling shows it is yours.
  - We first quoted your 25 November cost line for Q4 in our own shorter words; it is now quoted as we put it to you.
- **Still uncertain:**
  - Whether the phone can reliably check the Aadhaar photo. A test on synthetic images decides it before any camera screen is
    built.
  - Whether reading the number on the phone, without keeping or sending it, is itself something the Aadhaar Act forbids. Our reading
    is that it is not; counsel is asked.
  - Every legal point above is counsel's.

---

# In plain English

When DigiLocker does not work, a person can photograph their PAN card, their Aadhaar showing only the last four digits, and their
face, and staff check the photos instead of meeting them. You decided that on 25 November. Five things are left:
- **Q1 (a):** if staff cannot confirm someone because the photos were unclear, or because the Aadhaar showed the whole number, the
  app says so in the two new sentences above — please approve them.
- **Q1 (b):** we suggest letting someone with an unclear photo send it again, rather than making them come to a meeting.
- **Q1 (c):** we suggest telling a person, in the app, when we delete an Aadhaar photo of theirs.
- **Q2:** we suggest deleting the photos of someone who never finishes joining after a month, as you decided for field workers'
  drafts.
- **Q3:** we suggest keeping a terminated member's photos, because a termination can always be appealed.
- **Q4:** we suggest one exception to "nothing is erased after a death": staff may delete an Aadhaar photo that shows the whole
  number, which the law does not let the Trust keep.
- **Q5:** we suggest the data download lists the photos but does not include them.

If this summary and the evidence below ever disagree, the evidence is the record.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

Story 3.16's open questions PQ1–PQ5 are this note's Q1–Q5 (PQ1 (a)–(c) = Q1 (a)–(c)).

## E1 — What is already ratified, verbatim

> **`2026-11-25-502` item 2** (Trustee-ratified, follow-up Q1 — E): *"Uploaded documents and a selfie. The person photographs their
> PAN card and an Aadhaar showing only the last four digits, and takes a selfie, all in the app. A District Admin (members in their
> district) or the Pariwar Admin (any member) checks that the name and date of birth match across both documents and what the
> person entered, and that the selfie matches the photos. ⛔ meeting. If anything does not match, staff record "could not confirm"
> and may ask for a meeting (option A)."*

> **`2026-11-25-502` item 3** (Trustee-ratified, Q4 — B): *"While the person is a member, deleted when they leave or ask for their
> data to be erased — except that once a death is reported, nothing is erased (your ruling of 30 October)."*

> **The follow-up note as put** (`trustee-panel-routing-note-2026-11-21-3-13-follow-up-uploaded-documents.md`), E's cost: an
> Aadhaar photo that *"still shows all twelve digits would be unlawful to keep the moment it arrives, so staff must be able to
> destroy it at once"*; B's "What changes for a person": *"The member's documents are there if staff, the fraud process or the
> after-death check need them."*; "Still uncertain": *"only UIDAI's own "masked Aadhaar" download would be accepted"*.

> **`2026-11-26-508`** (Trustee-ratified) Consequence 1: *"a later change to any approved line is a new Panel question"*; Q3 — A:
> *"Keep the note out of the download (what is built today). The download lists each check: date, outcome, how the ID was shown,
> which ID, and the reason"*.

> **`2026-10-30-423` Q1 (a) — A** (Trustee-ratified): *"From the moment a claim is filed for the member's death, an erasure request
> is refused, for good"*; cost as put, accepted: *"Whether the law allows the Trust to refuse is counsel's to confirm."*

> **`2026-11-27-516` Q2 — A** (Trustee-ratified, field workers' drafts): *"30 days"*, *"then it and its photos are deleted for
> good"*; *"A person has a month to finish."*

## E2 — What is NOT ratified

- The words of any reason beyond the four approved on 26 November (Q1 (a)).
- What a person whose photo was unclear may do — `-502` item 2's fallback is for *"If anything does not match"* (Q1 (b)).
- Telling a person about a deletion outside a check (Q1 (c)).
- The photos of a person who is not, or not yet, a member — Q4 B says *"while the person is a member"*; `-516` Q2 A covers field
  workers' drafts only (Q2).
- Whether a termination, or a lapse, is "leaving" (Q3).
- Any exception to *"nothing is erased"* (Q4).
- The download's contents for uploaded photos — `-508` Q3 covers the check's record and the staff note (Q5).
- Every legal point: the registration counsel list (a guaranteed masked copy; the storage consent under the Aadhaar regulations,
  reg 16A(3); erasing an unfinished registration, DPDP Act s.8(7)); DPDP Act s.6(4) (withdrawing a consent); Aadhaar Act s.8A(2)(b)
  (use only for the verification) and s.8A(4)(b) (never storing a full number); the right of access behind Q5; whether `-423` may
  stand against s.8A(4)(b) (Q4).

## E3 — What the code actually does (at `f6011d6b`; ⛔ 3.16 code exists yet)

- **No upload exists.** The typed-in route takes a name and a date of birth only; its optional photo was never built
  (`apps/mobile/app/(signup)/kyc.tsx`).
- **The person is not a member while joining.** The lifecycle runs `pending-kyc` → `pending-fee` → `lock-in`. Only Submit at the end
  of the wizard makes them one, and the joining fee is optional by default (Story 3.17, `-524`).
- **An appeal has no deadline:** `packages/domain/src/member/moderation/appeal.ts` — *"There is deliberately NO deadline check
  anywhere in this module"* (Niyamavali §8.8).
- **No member can withdraw:** withdrawal is legal only from `active` / `active-in-grace` / `lapsed-unpaid`, and no code produces the
  end of lock-in. **Erasure** is legal only for a withdrawn member or a terminated one (`member/rtbf-legality.ts`).
- **A death report freezes the identity check:** every staff identity act takes the death lock first and refuses under a standing
  report (`member/identity-validation.ts`). Story 3.16's photo view refuses too — inference from the story, ⛔ built.
- **The member's card** (Story 3.13a) shows only while a check is awaited, over a closed reason list that the app reads strictly.
- What Story 3.16 will build is its file `_bmad-output/implementation-artifacts/3-16-document-upload-identity-when-digilocker-unavailable.md`
  (v1.1): DL4 (the phone's Aadhaar check), DL6 (storage and reads), DL7 (deletion), DL8 / DL8a (staff deleting an Aadhaar photo), DL10
  (the member is told), PQ1–PQ5.

## E4 — Commands to re-verify every claim

```
grep -n '^### Decision 2026-11-25-502' .decision-log.md
grep -n '^### Decision 2026-11-26-508' .decision-log.md
grep -n '^### Decision 2026-10-30-423' .decision-log.md
grep -n '^### Decision 2026-11-27-516' .decision-log.md
grep -n 'would be unlawful to keep the moment it arrives' _bmad-output/planning-artifacts/trustee-panel-routing-note-2026-11-21-3-13-follow-up-uploaded-documents.md
grep -n 'documents are there if staff, the fraud process' _bmad-output/planning-artifacts/trustee-panel-routing-note-2026-11-21-3-13-follow-up-uploaded-documents.md
grep -n 'a later change to any approved line is a new Panel question' .decision-log.md
grep -n 'deliberately NO deadline check' packages/domain/src/member/moderation/appeal.ts
grep -n "'active', 'active-in-grace', 'lapsed-unpaid'\|WITHDRAWABLE_STATES" apps/api/src/modules/withdrawal/handlers.ts
grep -rn 'lock_in_expired' apps/*/src packages/*/src | grep -v -e member/state.ts -e events -e registry   # at f6011d6b: 3 hits, all comments or readers (marketplace/derive.ts, identity-verified.ts, restoration-discipline/status.ts) — no producer
grep -n "via: 'withdrawn'\|via: 'terminated'" packages/domain/src/member/rtbf-legality.ts
grep -n '"identity_check.notice.how"' packages/i18n/locales/en/common.json packages/i18n/locales/hi/common.json
```

---

<!-- AFTER THE PANEL RULES: transcribe into the ⏳ block and `.decision-log.md` (a new id); keep everything below unedited; record
what the ruling does ⛔ cover; discharge Story 3.16's PQ1–PQ5 and Row 61 (a); a new row for any build a ruling adds (Q1 (b) B, Q1 (c)
B or C, Q4 A). -->
