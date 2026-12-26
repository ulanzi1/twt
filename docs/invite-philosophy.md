# Why inviting is quiet

*Growth comes from trust between teachers, not from engagement engineering.* (Story 13.7; Decision `2026-12-25-640`; UX-DR29; PRD FR-87.)

A member may invite a colleague because they think it would help that colleague. That is the only reason the app offers it, and it is the
only thing the app may lean on.

**What the app does**

- One quiet entry on Home, always in the same place. One calm screen: the message, and three equal ways to send it.
- The message is the member's own. They see it before it goes and can change it. It leaves from their phone.
- Leaving costs one tap and asks nothing.
- WhatsApp: we ask for up to 5 people at a time. SMS: the button rests after 100 openings in a day. Both keep an invite personal.

**What the app never does**

- It never reads the phone's contacts to invite someone from the invite screen, and never tells the Trust whom a member wrote to.
- It never counts invites where a member can see it, never compares members, and never thanks them with a reward.
- It never hurries anyone: no timers, no "only today", no "your colleagues have already joined", no reminder to invite.
- It never claims a message was sent. The app does not know.
- Nothing in the app depends on having invited anyone.
- It never offers inviting to a member the Trust has removed. If the Trust takes them back, it does again. (Story 13.7a; Decision `2026-12-25-650`.)

**What a colleague sees**

The Trust's own page (`/invite`) says how it works: members contribute when a colleague dies, and the amount depends on how many
contribute. It promises nothing and names no one. Joining is their own choice.

**How this is kept**

`apps/mobile/tests/unit/invite-no-dark-patterns.test.ts` fails the build when the invite code gains contacts access, a referral or streak
idea, a leaderboard, an invite total, an unplanned timer, an alert box or a notification — or when the invite words gain urgency, reward,
social proof or an amount, in Hindi or English. If a change needs one of these, the philosophy is what must be discussed first, not the test.
