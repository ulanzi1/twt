# Trustee Panel routing note — can a field worker's mobile number also be used to join as a member?

> **Status: SENT and RULED 2026-12-07 — [Decision 2026-12-07-559](../../.decision-log.md#decision-2026-12-07-559)** (Trustee-ratified,
> DR + KB; relayed by BigDev). The SENT line below is kept.
> **Status: SENT 2026-12-07** (BigDev: *"panel note sent"*). Not recorded: the channel, the send time, whether the text sent is identical
> to this file as committed at `32e457c6`, and whether BigDev read the Hindi lines before sending (not stated). The E4 commands were run
> AFTER sending, on `32e457c6`: all ten returned results (the five decision headings found; `signup.handlers.ts` counts 0 field-worker
> references, as expected). ⏳ Awaiting the ruling. The original status line follows.
> **Status: WRITTEN 2026-12-07, ⛔ SENT.** Written for Story 13.3a (a field worker signs in on their own phone), its Task 0.4. Nothing
> is live: ⛔ field worker can sign in anywhere yet, and the sign-in text message (template 15) is not yet registered for production.
> ⛔ Nothing waits on your answer to be built or merged.
> **Before it is sent:** (1) BigDev reads the Hindi lines in option A (they are new words a person and an officer would see); (2) the
> commands in E4 are run on the tip the note is sent from — an empty result is a finding.

## §0 — the gate

**It is the Panel's:** who may JOIN the Trust, and with what — today any mobile number may be used to join; this note asks whether a
number that belongs to a field worker should be refused, and for how long. That changes who can become a member, so it is yours, not the
builder's. It also sets what a refused person and a refused officer are TOLD — new words.

**Split out and ⛔ asked — already decided, ours:** that a field worker signs in on the SAME login screen as a member, with the same
one-time code, and the app opens the worker's screen or the member's screen by the number (decision `2026-12-07-558`, an author-commit).
How the check is built. **Already true, ⛔ asked:** a field worker is added only by a District Admin or a Pariwar Admin, never by
themselves (your 3 November ruling) — the app has no way for a worker to register themselves, whether new, ended or coming back.
**Counsel's, ⛔ yours:** removing a former worker's number BEFORE eight years, if they ask (counsel's question 3, written, ⛔ sent).

**Stripped of every reference, the question reads:** *"may one phone number belong to both a recruiter and a member — and once a recruiter
stops working for us, may that number be used to join?"* That is a question about people, ⛔ about code.

---

> ## ✅ RULED 2026-12-07 — Decision `2026-12-07-559` (Trustee-ratified, DR + KB)
>
> As relayed by BigDev: *"by DR and KB / go with option A"*.
>
> - **A** (our suggestion — a match): a field worker may also be a member, but on a DIFFERENT mobile number while they are a field worker
>   (waiting for approval, active or suspended); once their work has ended the same number may be used to join. The person refused at joining
>   and the officer refused at registration are told the four lines as put (EN + HI — ratified copy). While a number belongs to a member, an
>   ending on it cannot be undone and an allowed appeal cannot restore the worker; they come back by a new registration on a different number.
> - The "Still uncertain" line: A as put — a SUSPENDED worker is refused.
> - Built by a NEW row `13-3d-field-worker-and-member-different-numbers`; roster Row 64 gains leg (e).
>
> ⚠ ⛔ NOT covered (see the decision): removal before eight years (counsel's question 3); the eight years themselves (unaffected); a number
> found to be both when the check is built (reported, not changed).
> Everything below is **unedited** — the question **as it was put** ([[feedback_supersede_never_reinterpret]]).

---

# The question

**In one sentence:** should a field worker who also wants to be a member have to join with a different mobile number — and once their work
for the Trust has ended, may their old number be used to join?

**Why it cannot be decided without you:** it decides whose mobile number can be used to become a member, and today nothing stops any number
— including a field worker's — from being used.

## The one fact that decides it

**The app now tells a member and a field worker apart by their mobile number alone.** A field worker signs in on the same screen as a
member; the number they type decides which screen opens. If one number belongs to both, the person has to choose each time they sign in,
and can be signed in as only one of them at a time on that phone. Nothing today stops a number from being both — or stops a field worker's
number from being used to join.

---

# What you are choosing between

In every option: a field worker is still added only by a District Admin or Pariwar Admin; a field worker may still become a member; the
people who join with a worker's code are members in full, as you ruled. The choice is only about the NUMBER.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **A different number while they are a field worker; the same number is free once their work has ended.** "A field worker" means waiting for approval, active, or suspended. | Someone who tries to join with the number of a current field worker is told: *"This number belongs to a field worker. To join as a member, please use a different mobile number."* — *"यह नंबर एक फील्ड वर्कर का है। सदस्य बनने के लिए कृपया कोई दूसरा मोबाइल नंबर इस्तेमाल करें।"* An officer cannot add a field worker on a member's number, and is told: *"This mobile number belongs to a member. Please register the field worker with a different mobile number."* — *"यह मोबाइल नंबर एक सदस्य का है। कृपया फील्ड वर्कर को किसी दूसरे मोबाइल नंबर से रजिस्टर करें।"* Once a worker's work has ended, they may join with the same phone. | A field worker with one phone needs a second number to be a member while they work. A SUSPENDED worker — including one suspended at their own request — cannot join on their own number until the suspension is lifted or their work ends. If an ended worker joins as a member with that number and the ending is later undone, or their appeal is allowed, they can come back as a field worker only with a NEW registration on a different number (and a new code), because a worker's number can never be changed. |
| **B** | **A different number until the worker's number is removed — eight years after their work ended.** | As A, and also: a former worker cannot join with their old number for eight years. | Phone numbers in India are given to new people after they are given up; a stranger who gets a former worker's number cannot join with it for up to eight years. So is the real owner of a number an officer typed by mistake. A worker who left on good terms waits eight years to join on their own phone. The eight years is our reading of the recruitment form, ⛔ yet your ruling, and the removal is not yet built. |
| **C** | **The same number may be both** (today's position). | Someone who is both chooses "member" or "field worker" each time they sign in; to switch, they sign out and sign in again. | The recruiter's own membership and their recruiting share one login and one phone. A worker's number can be used to join at any time. |

**Our reading: A** — **because** a number is free for a NEW field worker once the old worker's work has ended (the system already allows
it), so it should be free for a member too; it keeps one number for one role while the person can still sign in as a worker, which is when
mixing them matters; and it does not block strangers or former workers for years. This is also what BigDev asked for (*"a worker can become
member but he needs different mobile number"*), with A's time limit as BigDev agreed it. ⚠ Choose B if you want a former recruiter kept
apart from membership on that number for as long as the Trust keeps it; choose C if you do not want any number refused.

---

# What is at stake right now

- **Live today:** nothing. No field worker can sign in; the shared login is not built.
- **Blocked:** nothing. The field worker's sign-in is built now; the number check described in A or B is built only after you rule, as
  its own piece of work.
- **If nothing is decided:** the build behaves almost like C — see the next section for the one way it already differs.

---

# How much to trust this note

- **Earlier versions of this question:** this note was first planned (decision `-558`, 7 December) as a narrower question — *"may a
  suspended or ended field worker who is not a member start joining, and what are they told?"*. BigDev then stated the wider rule (*"a
  worker can become member but he needs different mobile number"*), which answers the narrower question too, so the note asks the wider one.
- **Corrected in this note:** (0) the first draft cited one decision as `2026-11-07-464`; running E4 found it is `2026-11-16-464` — fixed. (1) while preparing it we first read BigDev's second point (*"work cannot signup … whether he is
  new/terminated/re-joining"*) as a second rule about joining; BigDev corrected it: *"Worker cannot register/signup himself on app, a worker
  can only be registered by admin and this flow already exists"* — checked, it is so, and it is ⛔ asked. (2) Whether the rule should last
  while a worker, until eight years, or for ever was put to BigDev; BigDev asked for our suggestion and agreed with A.
- **⚠ Already built before you rule (disclosed):** under the shared login, the number of an ACTIVE field worker who is not a member opens
  the worker's screen — it no longer reaches "join as a member", as any other number does. That is part of A, in place before your ruling.
  If you choose C, the build must add a "join as a member" step for an active worker's number. Numbers of workers waiting for approval,
  suspended or ended still reach "join as a member" as today, until you rule.
- **Still uncertain:** A treats a SUSPENDED worker as still a worker (refused). If you would rather a suspended worker may join on their own
  number, say so — that is A with "active or waiting for approval" only.

---

# In plain English

Today one phone number could belong to both a field worker and a member, and nothing stops a field worker's number from being used to join.
We suggest: a field worker who wants to be a member joins with a different number while they are a field worker; once their work for the
Trust has ended, their number is free to use. A person who tries to join with a current worker's number is told to use a different number,
and an officer cannot add a field worker on a member's number. Nothing is live and nothing waits on you. If this summary and the evidence
below disagree, the evidence is the record.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> **`2026-11-03-441` Q1 A, widened** (title): *"A DISTRICT ADMIN MAY ADD A FIELD WORKER — THE DISTRICT ADMIN IS THE INTENDED MANAGER OF
> FIELD WORKERS — AND A PARIWAR ADMIN MAY ADD ONE TOO … THE FULL LOG OF A FIELD WORKER IS KEPT"*.

> **`2026-11-16-464`** (author-commit, its Policy meaning — quoted for the ratified premise it restates): *"a teacher who joins with any
> worker's code is a member in full in every case."*

> **`2026-12-06-555` Q2 A:** *"The app says only: "You cannot sign in. Please ask your District Admin."* — the words for a field worker
> REFUSED sign-in; ⛔ used by option A, which is about joining as a member.

## E2 — What is NOT ratified

- Whether one mobile number may be both a field worker's and a member's; whether a field worker's number may be used to join; for how long.
  ⇒ the question.
- The words a refused person and a refused officer see (option A's four lines are new).
- **The eight years:** author-commit `2026-11-03-442` Q-3, BigDev's reading of the recruitment form *"Application for Field Worker"*, version 1:
  *"the form tells the worker Trust will keep their name and mobile number electronically, as long as they are employed and will be removed
  after 8 years from the date of termination."* Its removal is row `13-1e-field-worker-eight-year-removal` (`-453` Q-4 A), backlog, ⛔ built.
- The shared login: author-commit `2026-12-07-558` (its item 4 put this note's narrower first form; its items 2–3 are the "choose each time"
  of option C).

## E3 — What the code actually does (at `d87bb6a6`, the 13.3a branch; ⛔ code moved since `origin/main` `d113a879`)

- **A field worker is added only by an admin:** the register route starts with `requireAdminSession` and the `field_worker.register`
  permission for the district (`apps/api/src/modules/field-worker/routes.ts`); ⛔ mobile or public screen registers a worker.
- **Adding a worker checks only other live WORKERS, in the same Pariwar:** `findLiveFieldWorkerByMobileIndex(…, pariwarId, …)` in
  `apps/api/src/modules/field-worker/handlers.ts`; the unique rule `field_workers_pariwar_mobile_live_uq` covers `(pariwar_id,
  mobile_blind_index) WHERE current_state <> 'terminated'` — an ENDED worker's number is free for a new worker registration. ⛔ member number
  is checked.
- **Joining checks no worker number:** the member sign-in sends any number with no membership to joining (`sessionType:
  'signup_continuation'`, `apps/api/src/modules/auth/member/member-auth.handlers.ts`); the joining routes
  (`apps/api/src/modules/auth/member/signup.handlers.ts`) never read field-worker data.
- **A worker's number never changes** after registration (the field-worker guard trigger, latest body in migration `0207`).
- **Ending reasons:** `left_voluntarily`, `inactive`, `registered_in_error`, `died`; suspension reasons: `under_review`, `at_worker_request`
  (`packages/domain/src/field-worker/events.ts`).
- **The shared login (`-558`) is decided, ⛔ built** (row `13-3a`, ready-for-dev). INFERENCE: once built, an active worker's number that
  is not a member's opens the worker screen and never reaches joining (story 13.3a v1.2, AC1's table).

## E4 — Commands to re-verify every claim

```
grep -n '^### Decision 2026-11-03-441\|^### Decision 2026-11-16-464\|^### Decision 2026-12-06-555\|^### Decision 2026-11-03-442\|^### Decision 2026-12-07-558' .decision-log.md
grep -c -F 'a teacher who joins with any worker' .decision-log.md
grep -c -F 'will be removed after 8 years from the date of termination' .decision-log.md
grep -n 'requireAdminSession(deps)' apps/api/src/modules/field-worker/routes.ts
grep -n 'findLiveFieldWorkerByMobileIndex' apps/api/src/modules/field-worker/handlers.ts
grep -rn 'field_workers_pariwar_mobile_live_uq' packages/domain/migrations
grep -n "sessionType: 'signup_continuation'" apps/api/src/modules/auth/member/member-auth.handlers.ts
grep -c -i 'field_worker\|fieldWorker' apps/api/src/modules/auth/member/signup.handlers.ts   # expect 0
grep -n 'left_voluntarily\|at_worker_request' packages/domain/src/field-worker/events.ts
grep -n '13-1e-field-worker-eight-year-removal:' _bmad-output/implementation-artifacts/sprint-status.yaml
```
