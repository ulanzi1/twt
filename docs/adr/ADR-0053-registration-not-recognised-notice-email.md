# ADR-0053: An eighth field worker notice email — "a person did not ask for a registration" — amending ADR-0045's closed set of texts

> **Status:** drafted
> **Date:** 2026-12-29 (date entered current status)
> **Author:** BigDev (Solo Builder)
> **Ratifying trustees:** — (none yet; its ratification is a go-live gate, roster Row 78 leg (k), and does not hold up a merge: the ADR-0040 / ADR-0043 / ADR-0045 / ADR-0052 precedent)
> **Supersedes:** — (not a whole-ADR supersession: this ADR AMENDS ADR-0045 in its body; ADR-0045 stays `ratified`)
> **Superseded by:** —

## Context

- **The ruling.** [`-522`](../../.decision-log.md#decision-2026-11-27-522) D2 A (Trustee-ratified): when a person says "This wasn't me" about a
  registration a field worker started for them, it *"tells the District Admin, for information"*.
  [`-709`](../../.decision-log.md#decision-2026-12-29-709) Q7 A says who: the District Admins of the worker's district, or the Pariwar Admins when
  there is none; and that the officer is also told the name that was typed. [`-710`](../../.decision-log.md#decision-2026-12-29-710) adds the
  person's mobile number, and that both are deleted on the registration's day 30.
- **How.** [`-661`](../../.decision-log.md#decision-2026-12-26-661) QE10 A: a new kind in `field_worker_notices`,
  `registration_not_recognised`. Every notice kind is emailed by Story 13.1g's sweep.
- **ADR-0045 is closed.** It fixes seven kinds, one template each, the link as the only variable, and
  [`-519`](../../.decision-log.md#decision-2026-11-27-519) holds that a change to any needs a new ADR. Hence this one.

## Decision

**ADR-0045's email is AMENDED to carry an EIGHTH kind, `registration_not_recognised`, with one bilingual template of the same form. Nothing else in
ADR-0045 changes.**

> **Amendment — ADR-0053 (Story 13.9, `-661` QE10 A, 2026-12-29) of ADR-0045, effective when this ADR is ratified:**
> - **The kinds are eight.** The eighth is written in the transaction of the person's refusal, one row per officer told, by the same writer
>   (`writeFieldWorkerNotices`). It names one district (from = to = the worker's), no move request, and the id of the deleted registration.
> - **The text.** Subject: *"A person did not ask for a registration"*. Body: *"A person said they did not ask for a registration a field worker
>   started. Open Move requests: {link}"*, Hindi first, then English, then the same footer (*"This email names no one. The details are in the admin
>   console."*). ⚠ These words are the author's draft: BigDev approves the English and reads the Hindi before use.
> - **The link is unchanged:** the Move requests page, the only page that shows an officer's notices and the only field worker page that is a sign-in
>   return.
> - **⛔ The name and the number are in the email, its subject, the notice row and the notices list.** They are read in the console, one press at a time,
>   each press an audit line, by the officer the notice was sent to while they hold the role (`POST …/notices/:noticeId/person`).
> - **No new identity read.** Q2's caller and Q4 are ADR-0045's, unchanged: Q4 asks for a `district_admin` grant at the notice's `from` or `to`
>   district, here the same one, or a `pariwar_admin` grant at the Pariwar. The fence does not widen.

**The Q-2 rule** (every eligible notice is emailed, except under the held-backlog cutoff) applies to the eighth kind as it stands.

## Alternatives considered

- **Tell the officer in the console only** (QE10 B) — not taken: a carve-out in a sweep that emails every kind, for the one notice a worker acting in bad
  faith would most like to go unseen.
- **An audit line alone** — not open: `-522` D2 A says the District Admin is told.
- **A link to the worker's own page** — there is none: a worker's record is panel state on the finder. The notice has a "View worker" that opens the
  panel in place.
- **Name the worker in the email** — not taken: ADR-0045's emails name no one.

## Consequences

- **Security and privacy.** The mail provider learns that, in one Pariwar (its id is in the link), someone said they did not ask for a registration. It
  learns no one's name, number or district.
- **Operational.** Rides ADR-0040's provisioning (roster Row 24) and Row 26, as ADR-0045 does. An email held back past the cutoff is not sent later;
  the console keeps the notice, but the name and the number behind it go on day 30 whether or not anyone looked.
- **Migration / pivot.** A ninth kind, a second variable or another link is a new ADR.

## References

- [Source: `.decision-log.md`, Decisions 2026-11-27-522 D2 A, 2026-12-26-661 QE10 A, 2026-12-29-709 Q7 A, 2026-12-29-710, 2026-11-12-463, 2026-11-27-519]
- [Source: `docs/adr/ADR-0045-field-worker-move-notice-email.md`] — the ADR this one amends
- [Source: `_bmad-output/implementation-artifacts/13-9-field-worker-assisted-registration-draft.md`] — owning Story (AC13, Task 9)
- [Source: `docs/launch-gate-inventory/inventory-roster.md`, Row 78 leg (k)] — the go-live gate
- [Source: `docs/knowledge-transfer/adr-index.md`] — the live index row

## Changelog

| Date | Status flip | Author | Notes |
|---|---|---|---|
| 2026-12-29 | (initial draft) | BigDev (Solo Builder) | Authored under Story 13.9 (Decision `2026-12-26-661` QE10 A). |
