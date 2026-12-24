# Trustee Panel routing note — the ban on a member found guilty: who may say no, how memberships end, what a wrongly found member gets back, and what people are told

> **Status: SENT 2026-12-23** (BigDev: *"note sent"*). Not recorded: the channel, the send time, and whether the text sent equals this
> file as committed in `27d63aab3` (this file is unchanged since that commit). E4 was re-run on tip `379cf066f` after the send — 20
> commands, every one returned text; ⛔ run on the text as sent (that text is not known). ⛔ No ruling yet. The original status line
> follows, unedited.
>
> **Status (as written): WRITTEN 2026-12-23; ⛔ sent.** Written from Story 6.22d (the member ban — refer, impose, lift), Task 0.3, on
> `story/6-22d-fraud-register-refer-impose-lift-and-member-ban`, over Decision `2026-12-23-622` (`1460b9aff`). The Hindi lines in Q4 were
> shown to BigDev and APPROVED word for word as drafted (2026-12-23: *"Approve as drafted"*).
> ⛔ No member uses the system yet, and no guilty finding can be recorded in production yet. Nothing here blocks building or merging; all
> seven answers must be in before the ban goes live.

## §0 — the gate

**It is the Panel's:** every question below decides what the Trust **owes** a person, **tells** them, or who may act against them — or
reads, narrows or departs from something you ruled:
- whether a guilty finding must always lead to a ban (Q1 — your 21 September words say it *"will be"*);
- whether a member's own membership may end without the suspension and wait the rulebook sets (Q2);
- what an allowed appeal gives back while a ban stands (Q3 — your 15 August reading of the appeal rule and your 21 November promise);
- on what ground the membership is ended and what the member is told (Q4 — your 12 August rule forbids new grounds in code);
- whether a guilty member's lock ends when the ban is decided (Q5 — two of your 21 November words point different ways);
- who in another Pariwar learns of the ban, and what they see (Q6 — you were told "one admin per Pariwar");
- whether the Super Admin may lift a ban in a case they took part in (Q7).

**Split out and ⛔ asked — decided by BigDev on 23 December (Decision `-622`):** where the ban is recorded; which staff permissions exist;
that the referrer must be a Pariwar Admin and the imposer a trustee, each of the member's own Pariwar; that the imposing act ends every
membership in one step; that no trustee can give a membership back on their own while a ban stands; that a family's claim for a banned
member meets the helpline refusal you ruled for removed members (30–31 October); the words of the email to another Pariwar; and that
the joining bar and the flagged-number notice are recorded as owed with a trigger (see "Told"). **Stripped of every reference, the
questions read:** *"once a member is found guilty of a false death claim, who decides the ban, what happens to each of their memberships,
how can a wrongly found member get back in, and who is told what?"* — questions about people, ⛔ about code.

**Already ruled, and kept as ruled:** the ban is above termination, indefinite, ⛔ appealable, and only the Super Admin may lift it
(21 September); the Pariwar Admin refers and a Trustee Panel member — never the referrer — imposes (21 September, 21 November); the ban
ends every membership (21 November); a guilty member stays locked (21 November); no bar by mobile number until PAN or Aadhaar is
collected (21 November); the termination's appeal is the route for a wrongly found member (21 November); another Pariwar's Pariwar Admin
is told (21 November). We build all of them as you ruled them.

---

> ## ✅ RULED (relayed 2026-12-24) — Q1 B, Q2 A, Q3 A, Q4 A, Q5 A, Q6 A, Q7 A (`-623`, Trustee-ratified, DR + KB)
>
> **The ruling, verbatim as relayed by BigDev:** *"by DR and KB"* / *"Q1 B, Q2 A, Q3 A, Q4 A, Q5 A, Q6 A, Q7 A"*. Recorded as Decision
> `2026-12-24-623` (committed alone `fe2300023`). When the Panel decided, and by what channel, is ⛔ recorded.
> **What it says:** every answer is the suggestion. Q1 B — the trustee may decline, with written reasons; the Pariwar Admin must refer
> (narrows `-238`'s relayed *"will be … banned"*, by the Panel). Q2 A — the imposing trustee's one act ends every membership at once, the
> member's own included. Q3 A — an allowed appeal goes before the Super Admin; a trustee gives a membership back only after a lift.
> Q4 A — the rulebook's ground "financial fraud", used only for a ban, ordinarily resulting in suspension (confirmed by choosing the row as
> put; ⛔ separate word relayed), plus the ban line; the ENGLISH is ratified, the Hindi is BigDev's (approved 2026-12-23). Q5 A — the lock
> stays for ever. Q6 A — every Pariwar Admin of another affected Pariwar is emailed and sees who and when, ⛔ why (widens `-480` F5 B's
> *"One admin per Pariwar"*, by the Panel). Q7 A — only the imposing trustee may not lift. Story 6.22d builds exactly this (`-622`); ⛔ AC,
> Task or DL change. **Not covered by the ruling:** the "Told" items (silence is ⛔ approval; `6.22d-D1`, `6.22d-F3` stay OPEN); the Hindi
> of the built keys; the step-up in production; go-live (roster Row 75 (b)–(g)). ⚠ This note's *"as built"* meant **specified in Story
> 6.22d** — at the send and at the ruling ⛔ code existed (`-623`).
> *(Written 2026-12-23 for Story 6.22d; sent to the Panel by BigDev 2026-12-23.)* Everything below is the questions **as they were put**,
> unedited.

---

# The question

**In one sentence:** we are building the ban you ruled on — a Pariwar Admin refers a member found guilty of a false death claim, a
trustee imposes the ban, it ends every membership the person holds, and only the Super Admin can lift it — and seven things around it are
yours to decide.

**Why it cannot be decided without you:** each answer changes who is banned, whose membership ends and how, who can get back in, or who
is told what. Building any of them our own way would decide it for you. We have built each one to our suggestion so the work can be
tested; none of it goes live until you rule.

## The one fact that decides most of it

**A ban is three people's recorded acts — refer, impose, lift — and the system can end a membership only by suspending it and then
terminating it.** Your rulings say who does each act. They do not say whether the referrer or the trustee may say no (Q1), how the
termination step meets the rulebook's own rules for terminations (Q2, Q4), or how the termination's appeal — the route you named for a
wrongly found member — fits with a ban that cannot be appealed (Q3).

---

# Q1 — May a ban be declined, and by whom?

On 21 September you ruled that a member proven guilty *"will be terminated and … blacklisted/banned"*, and that the Pariwar Admin refers
and a trustee imposes. Your 12 August rule also says the reason establishes the ground and *"the Trustee Panel determines the
sanction"*.

**The one fact:** as ruled, the chain is refer → impose → lift; no ruling says whether the Pariwar Admin or the trustee may decline.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **No one may decline.** Every guilty finding is referred and the ban imposed. | Every member found guilty is banned and loses every membership. | A trustee who doubts the finding can only leave the case waiting, with nothing recorded. |
| **B** | **The trustee may decline, with written reasons; the Pariwar Admin must refer** (as built — our suggestion). | A member found guilty may not be banned, if a trustee decides against it. They keep their memberships. | It narrows *"will be … banned"*. A declined ban is final for that finding. And the declined member stays a member who can never leave or erase their data and stays off the Member Directory (unless Q5 says otherwise) — and, whatever Q5 says, hears none of the Trust's news, surveys or renewal reminders and sees no fee cards (your 13 and 23 December rulings). |
| **C** | **Either may decline.** | As B, and the Pariwar Admin may also refuse to refer. | The member's own Pariwar can shield them. |

**Our reading:** **B** — **because** if neither person may say no, their two acts are signatures, and the separation you asked for checks
nothing; the trustee is the one you chose to impose.

---

# Q2 — Who ends the memberships, and how?

On 21 November you ruled that the ban ends every membership, and accepted that it ends memberships *"in Pariwars where they did nothing,
without the warning and suspension the rulebook sets before a termination"*. You did not say how the member's **own** Pariwar's
membership ends. The rulebook says a termination follows a prior suspension, unless an exception applies; your 12 August rule keeps the
"end it at once" route where *"the authorised actor records the reason"*.

**The one fact:** the system ends a membership only after a suspension and a waiting period, unless the person acting writes specific
reasons for ending it at once.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **The imposing trustee's one act ends every membership at once**, their written reasons serving as the reasons for ending it without the suspension and wait — in every Pariwar, the member's own included (as built — our suggestion). | The banned person is out of every Pariwar the moment the ban is imposed. | The member gets no warning anywhere. The imposing trustee cannot hear the appeal, leaving the other trustee — the cost you already accepted on 21 November. |
| **B** | **The member's own Pariwar Admin ends it the ordinary way** (suspension, then the wait); the others end at once. | The banned person keeps their own membership through the waiting period. | They keep every member right in their own Pariwar while banned; and the appeal of that termination is then heard without excluding the imposer, which your 21 November cost assumed. |

**Our reading:** **A** — **because** a ban that leaves the person a full member of their own Pariwar for weeks is not yet a ban, and the
cost of A is one you have already accepted.

---

# Q3 — What does a wrongly found member get back?

On 21 November you ruled that a member found guilty has no separate appeal of the finding: *"the termination's appeal is the route once
the ban is built"*. You were told: *"A wrongly found member appeals the termination, as the rulebook allows."* The rulebook's appeal
rule (ratified 15 August) says an allowed appeal *"directs"* that the act be undone, and that giving a membership back is an act of the
Trustee Panel.

**The one fact:** an allowed appeal orders the membership back; the ban means *"never joining or re-joining"*. No ruling says whether
giving back a membership counts as re-joining.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **An allowed appeal is recorded and put before the Super Admin; if the Super Admin lifts the ban, a trustee then gives each membership back** (as built — our suggestion). | A wrongly found member gets back in through three people: the appeal, the lift, the restore. | The route you were promised works only through a second person. Even after all three, the member cannot leave or erase and stays off the Directory (unless Q5 says otherwise); whatever Q5 says, they hear no news, surveys or reminders and see no fee cards; and if their year lapsed while removed, they are not covered until they pay (19 December). |
| **B** | **As A, and lifting the ban also lifts those locks.** | A member whose ban is lifted is fully released. | It reverses, for lifted cases, the cost you accepted on 21 November (*"A member wrongly found guilty stays locked for ever"*). |
| **C** | **An allowed appeal lifts the ban by itself.** | The appeal alone frees the member. | The Super Admin is no longer the only one who lifts, and the ban becomes appealable, which your 21 September ruling rules out. |
| **D** | **An allowed appeal gives the membership back** (the other trustee does it); the ban stays on the record. | The member is back in without the Super Admin. | A member found guilty can keep a membership if the appeal is allowed. (No bar at joining exists yet — see "Told", 3.) |

**Our reading:** **A** — **because** it keeps every ruled power where you put it: the appeal is heard, the Super Admin alone lifts, and
a trustee alone gives a membership back.

---

# Q4 — On what ground is the membership ended, and what is the member told?

Today, when a membership is ended, the member is told *"Your membership has been ended on the grounds of …"* and that they may ask for a
review — and that review is the only route a wrongly found member has (Q3). Your 12 August rule forbids inventing new grounds in the
system; the rulebook's termination grounds include *"Financial fraud — obtaining, or attempting to obtain, Trust funds or benefits by
deception."* None of the system's present grounds fits a false death claim. On 21 November you chose not to tell a barred **joiner** the
reason.

**The one fact:** the member always sees a ground, and must know it to ask for the review.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **The rulebook's ground "financial fraud"**, used only for a ban; like the other grounds it would ordinarily lead to a suspension (you set that — please confirm). Plus one line about the ban (as built — our suggestion). | The member reads: *"…ended on the grounds of financial fraud (obtaining, or trying to obtain, Trust money or benefits by deception)"* and *"The Trust has decided you cannot join the Trust again. Only the Trust can lift this. Please call the helpline."* | The line states a decision the system does not yet enforce — the person can still join on a new number ("Told", 3). The suspension written a moment before the termination names a ground the rulebook does not list for suspension (it keeps the two lists apart). No other financial-fraud case can use this ground through the ordinary screens. |
| **B** | **A new ground, "taking part in a false death claim"**, plus the same line. | The member reads that ground and the line. | A new ground needs an amendment of the rulebook. |
| **C** | **The present ground "forged or falsified documents (Rule 14)"**, no ban line. | The member reads that ground. | It may be untrue, and the member is not told of the ban. |
| **D** | ***"a recorded decision"*** and *"please call the helpline"* (your 21 November style). | The member reads that their membership ended on a recorded decision. | The member must ask for the review without knowing the ground. |

**The Hindi of the words** (approved by BigDev word for word, 2026-12-23; the English is what you are asked to approve):
- ground: *"वित्तीय धोखाधड़ी (धोखे से ट्रस्ट का धन या लाभ पाना या पाने का प्रयास करना)"*
- line: *"ट्रस्ट ने निर्णय लिया है कि आप फिर से ट्रस्ट से नहीं जुड़ सकते। इसे केवल ट्रस्ट ही हटा सकता है। कृपया हेल्पलाइन पर कॉल करें।"*
- B's ground: *"मृत्यु के झूठे दावे में भाग लेना"*

**Also, for the record:** the act sends ONE message per membership — the termination; the suspension written in the same act sends none.
The status screen's *"you can ask a trustee to look at this again"* stays true (the appeal is heard); what it leads to is Q3.

**Our reading:** **A** — **because** it uses a ground you have already ratified, tells the member the ground they need for their review,
and tells them of the ban without inventing one.

---

# Q5 — Does the guilty member's lock outlast the ban's decision?

On 21 November you chose that a guilty member stays locked — they cannot leave, erase their data, or appear on the Member Directory. The
option you chose was put as *"A guilty member stays locked **until the ban is decided**"*; in the same sitting you did ⛔ choose
*"Lift on guilt only once the ban is imposed or declined."* The investigation work (Story 6.22) built the lock for ever.

**The one fact:** your chosen words say "until the ban is decided"; the option you turned down was the one that lifts the lock when the
ban is decided. The two readings differ once a ban is imposed, declined or lifted.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **The lock stays for ever, whatever happens to the ban** (as built — our suggestion). | A declined or lifted member can never leave or erase and stays off the Directory. | That, for every member found guilty — including one wrongly found. (Messages and fee cards stay stopped under every option.) |
| **B** | **The lock lifts when a ban is declined or lifted; it stays while a ban stands.** | A member found guilty but not banned, or whose ban is lifted, can leave and erase their data. | Erased data cannot be banned again later. |
| **C** | **The lock lifts once the ban is imposed or declined** (the option you turned down). | As B, and a banned member may also erase. | The Trust's record of a banned person can be erased. |

**Our reading:** **A** — **because** you turned down C, and the reason given for your choice was to keep the record of the guilty; but
"until the ban is decided" is your phrase, and only you can say what it meant.

---

# Q6 — In the other Pariwar, who is told, and what may they see?

On 21 November you ruled that when a ban ends a membership in another Pariwar, *"That Pariwar's Pariwar Admin is told"*. It was put to
you as *"One admin per Pariwar"*, with the cost *"One more person learns"*.

**The one fact:** a Pariwar may have several Pariwar Admins, and the system has no "first" one.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Every Pariwar Admin of that Pariwar gets the email; on the register they see the member, that a ban ended the membership, and the dates — not the reasons** (as built — our suggestion). | Each admin there learns who was banned and when. | Where a Pariwar has several admins, more than one person learns. |
| **B** | **One Pariwar Admin** (the one who has held the role longest). | One admin learns. | The choice is arbitrary; if that admin is away, no one acts on it. |
| **C** | **As A, and they may also read the reasons.** | Each admin there learns why. | The investigation's reasons leave the member's own Pariwar. |

**Our reading:** **A** — **because** "the Pariwar Admin" in your ruling describes the role, and the reasons are the member's own
Pariwar's record. ⚠ Without care, the ordinary moderation history in the other Pariwar would show the reasons; we write a fixed line
there instead so that A holds.

---

# Q7 — May the Super Admin lift a ban in a case they took part in?

You ruled that *"The Super Admin may lift it"*, and named refer, impose and lift as three different offices. The Super Admin's account
holds every permission, so the same person could also have flagged, found or referred the case.

**The one fact:** your rulings separate the offices; they do not say whether the person who lifts must have taken no other part.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Only the trustee who imposed may not lift** (as built — our suggestion). | — | A Super Admin who referred or found the case may also lift it. |
| **B** | **The person who lifts must have taken no part** (not the flagger, finder, referrer or imposer). | — | If the only Super Admin took part, no one can lift the ban. |

**Our reading:** **A** — **because** your rulings separate the offices, and B can leave a ban that no one is able to lift.

---

# Told — not asked

1. **The flagged-number notice cannot fire yet.** You ruled (21 November) that when someone joins with a flagged number, the District
   Admin of their district is told. Today a number stays with the banned member's account; anyone holding it — the member, or a stranger
   given the old SIM — is taken to that account's sign-in, never to joining. So the notice has no moment to fire until a number can leave
   an account. It is recorded as owed, with that trigger.
2. **The rulebook has no ban.** The rulebook says a new sanction needs an amendment; your 21 September ruling created one. We build it as
   ruled; amending the rulebook is the Trust's.
3. **No planned work collects a member's PAN.** You ruled (21 September) that members are asked nothing new, and the later PAN work
   collects identifiers only from people who file claims. So the cost you accepted on 21 November — *"A member found guilty can rejoin,
   on any number, until legal advice clears the identifiers"* — has no end date yet. The bar at joining stays owed by this work, with
   that trigger.

---

# What is at stake right now

- **Live today:** nothing. No member uses the system, and a guilty finding cannot be recorded in production until the investigation's
  own go-live questions are closed.
- **Blocked:** nothing in building or merging. Everything is built to our suggestions; the ban goes live only when all seven are ruled.
  The trustee's and the Super Admin's one-time code for imposing and lifting also does not yet reach them in production.
- **If nothing is decided:** a member found guilty stays locked and is never banned or terminated — and, as you were told on 21 November,
  *"Until the ban and termination are built, a wrongly found member has no route at all."*

---

# How much to trust this note

- **Earlier versions of this question:** none sent. The story behind it was written and checked on 23 December. The check added Q5, Q6
  and Q7 (each first treated as settled), and moved part of Q3 from our own decision into the question.
- **Corrected in this note before sending:** the first draft suggested a NEW ground, "taking part in a false death claim" — your 12 August
  rule forbids that; it is now option B, and A uses the rulebook's own ground. The first draft's line *"barred you from joining again"* was
  untrue (a new number still joins); it now says *"The Trust has decided"*, with that cost stated. The first draft gave the joining bar to
  the later PAN work, which collects PAN only from filers ("Told", 3). And Q3's "one fact" first stated our own plan — that no membership
  can be given back while a ban stands — as if it were a fact.
- **Still uncertain:** whether giving back a membership counts as "re-joining" (Q3); what "until the ban is decided" was meant to say
  (Q5).

---

# In plain English

A member found guilty of taking part in a false death claim is referred by their Pariwar Admin, and a trustee — never the same person —
imposes the ban. The ban ends every membership they hold, and only the Super Admin can lift it. We have built that as you ruled.

We suggest: the trustee may decline, with reasons (Q1 B); the trustee's one act ends every membership at once, the member's own included
(Q2 A); a wrongly found member's allowed appeal goes to the Super Admin, who may lift the ban, after which a trustee gives the
membership back (Q3 A); the membership is ended on the rulebook's own ground of "financial fraud", and the member is told of the ban and
sent to the helpline (Q4 A); the guilty member's lock stays for ever, as built (Q5 A); every Pariwar Admin of another affected Pariwar is
told who and when, but not why (Q6 A); and only the imposing trustee may not lift (Q7 A).

If this section and the evidence below ever disagree, **the evidence is the record**.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

- **`2026-09-21-238` cl. 2** — *"BLACKLISTING IS A NEW SANCTION, ABOVE TERMINATION. It means **never joining or re-joining**.
  **Indefinite.** **⛔ Not appealable.** The **Super Admin may lift it.**"*; the relay quoted in the entry: *"if proven guilty membership
  will be terminated and the person will be blacklisted/banned"*. **cl. 5** — the member is *"terminated and blacklisted"*. (The entry's
  *"a member may appeal the termination and ⛔ not the exclusion … The Super Admin lift is the only remedy"* is the transcriber's reading,
  ⛔ a clause.)
- **`2026-09-21-240` cl. 2** — *"REACH — filers only. The ban reaches **the person who filed**. Members are asked ⛔ **nothing** new"*;
  **cl. 3** — *"Only an **exact** identifier (PAN, Aadhaar token) may bar automatically."*; **cl. 5** — *"THE BAN IS TRUST-WIDE, AND
  IMPOSED ONE LEVEL UP. The Pariwar Admin **refers**; the **State Trustee imposes**; the **Super Admin may lift**."*
- **`2026-11-21-477`** — Q1 B (the option as put: *"A guilty member stays locked until the ban is decided"*; cost *"A member **wrongly**
  found guilty stays locked for ever"*; option C, not chosen: *"Lift on guilt only once the ban is imposed or declined."*); Q3 C widened
  (cost: *"A member found guilty can rejoin, on any number, until legal advice clears the identifiers."*); Q4 B (*"We cannot register this
  mobile number. If you think this is a mistake, please call the helpline."*); Q5 A (*"A Trustee Panel member imposes"*; cost *"leaves one
  trustee to hear the appeal"*); Q6 A (*"The ban ends every membership."*; cost as quoted in Q2).
- **`2026-11-21-480`** — F3 A (the District Admin is told when a flagged number joins; words not ruled); F4 A (*"No separate appeal of the
  finding; the termination's appeal is the route once the ban is built."*; as put, "What changes": *"A wrongly found member appeals the
  termination, as the rulebook allows."*; cost *"Until the ban and termination are built, a wrongly found member has no route at all."*);
  F5 B (*"That Pariwar's Pariwar Admin is told."*; as put, *"One admin per Pariwar."*, cost *"One more person learns"*).
- **`2026-08-12-099`** — cl. 1: §8.5 ground 3 *"Financial fraud — obtaining, or attempting to obtain, Trust funds or benefits by
  deception."*; *"⛔ The six grounds are **not** a licence to invent further termination grounds in application code"*; §8.2 *"every
  ground on which the Trust may in fact suspend a member is authorised by this Niyamavali"*; §8.5 the grounds *"are stated separately from
  the grounds for suspension, and the two sets are not interchangeable"*. cl. 2: *"Reason codes establish the ground; the Trustee Panel
  determines the sanction."* cl. 4 Q4.1: the immediate path where *"the authorised actor records the reason"*.
- **`2026-08-15-121` cl. 10** — *"An allowed appeal **directs** that the act appealed against be undone; it does **not** itself undo it.
  Restoration from termination remains **an act of the Trustee Panel** (§8.4)"*.
- **`2026-08-10-097` cl. 10** — §8.4a: termination *"follows a prior suspension, absent an express Niyamavali exception"*.
- **`2026-10-30-423` Q3 B / `2026-10-31-430` Q2 A** — a removed member's death claim is refused at the helpline door.
- **`2026-12-13-590` A**, **`2026-12-23-620` A** — news, surveys, reminders and fee cards stop while a death report stands; a guilty
  finding never restarts them. **`2026-12-19-618` Q1 A** — a restored member whose year lapsed is not covered until they pay.

## E2 — What is NOT ratified

- Whether a ban may be declined (Q1); how the member's own membership ends (Q2); what an allowed appeal gives back, and whether a restore
  is "re-joining" (Q3); the ground and the member's words (Q4 — and the new code's "ordinarily results in", which is your data under
  `-099`); what Q1 B's "until the ban is decided" means once a ban is decided (Q5); who in another Pariwar is told and what they see (Q6);
  whether a Super Admin who took part may lift (Q7).
- The email's words to another Pariwar (`-480` left them unruled; BigDev approved them in `-622` item 11): *"A Trust ban has ended a
  membership in your Pariwar. Open the fraud register in the admin console to see who."*

## E3 — What the code actually does (at `7253fb236`; the ban itself is not yet built)

- A guilty finding (`member_found_guilty`, Story 6.22) keeps the death locks and freezes the account for ever; it ends no membership and
  bans no one (`recordMemberGuiltFinding`).
- A membership ends only through `moderateMember`: `none → terminated` is not a legal step; a suspension must come first, and the
  termination waits out the dwell unless an immediate-termination reason is written.
- The termination message interpolates the ground (`moderation.notice.terminated.body`: *"Your membership has been ended on the grounds of
  {reason}"*); the seven moderation grounds have no financial-fraud code; the registry forbids a ground that applies to termination only.
- A number with any membership, in any state, always reaches sign-in, never joining (`otpVerify` / `resolveMembersByMobile`); no code
  changes a member's number (one identity writer, `insertMemberIdentity`). A NEW number reaches joining with no check of PAN, name or date
  of birth (`signupCreate`). ⇒ "Told", 1 and 3.
- A restore from termination needs the restore permission (Trustee Panel, and the Super Admin by derivation); an allowed appeal writes
  nothing itself (`decideMemberModerationAppeal` returns "directs restore"). The appeal is heard by a trustee who was not the act's actor.
- After a guilty finding a later death report skips the helpline door; this work runs the door for a banned member, so a family's claim is
  refused as for any removed member (applying `-423` / `-430`; ⛔ a new choice).
- The admin one-time code for imposing and lifting is still a development stub in production (deferral R4; roster Row 47).

## E4 — Commands to re-verify every claim

```
grep -n '^### Decision .*-238:\|^### Decision .*-240:\|^### Decision .*-477:\|^### Decision .*-480:\|^### Decision .*-099:\|^### Decision .*-121:\|^### Decision .*-097:\|^### Decision .*-622:' .decision-log.md
grep -n -F 'BLACKLISTING IS A NEW SANCTION, ABOVE TERMINATION' .decision-log.md
grep -n -F 'will be terminated and the person will be blacklisted/banned' .decision-log.md
grep -n -F 'Members are asked' .decision-log.md
grep -n -F 'THE BAN IS TRUST-WIDE, AND IMPOSED ONE LEVEL UP' .decision-log.md
grep -n -F 'the termination' .decision-log.md | grep -F 'is the route once the ban is built'
grep -n -F 'One admin per Pariwar' _bmad-output/planning-artifacts/trustee-panel-routing-note-2026-11-21-fraud-register-follow-ups.md
grep -n -F 'A wrongly found member appeals the termination' _bmad-output/planning-artifacts/trustee-panel-routing-note-2026-11-21-fraud-register-follow-ups.md
grep -n -F 'until the ban is decided' _bmad-output/planning-artifacts/trustee-panel-routing-note-2026-11-01-6-22-fraud-register-first-half.md
grep -n -F 'Lift on guilt only once the ban is imposed or declined' _bmad-output/planning-artifacts/trustee-panel-routing-note-2026-11-01-6-22-fraud-register-first-half.md
grep -n -F 'Financial fraud' .decision-log.md
grep -n -F 'a licence to invent further termination grounds' .decision-log.md
grep -n -F 'the two sets are not interchangeable' .decision-log.md
grep -n -F 'the Trustee Panel determines the sanction' .decision-log.md
grep -n -F 'Restoration from termination remains' .decision-log.md
grep -n -F 'follows a prior suspension, absent an express Niyamavali exception' .decision-log.md
grep -n "MODERATION_APPLIES_TO" packages/domain/src/member/moderation/reason-codes.ts
grep -n "on the grounds of {reason}" packages/i18n/locales/en/common.json
grep -rn "insertMemberIdentity(" packages apps --include=*.ts | grep -v test | grep -v "function insertMemberIdentity"
grep -n "revealForDev: !isProd" apps/api/src/deps.ts
```

All of the above were run on 2026-12-23 at `1460b9aff` (code = `7253fb236`) and returned the cited text; the one that first came back
empty (`not a licence…`: the log bolds **not**) was narrowed and re-run.
