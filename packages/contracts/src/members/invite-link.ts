// The member's own invite link (Story 13.7, Task 3; AC5; Decision `2026-12-25-640` QE1 A, QE2, QE5 A, QE10 A, QE11 A).
//
//   · POST /api/v1/member/invite-link — member session (bearer JWT); the member is the SESSION's, ⛔ a parameter. The body is `{}`, strict:
//     nothing about whom the member invites is ever sent to the Trust (I2).
//
// `invite` is `null` for EVERY reason there is ⛔ link — the switch is off, the link base is unset, the person has not joined, is removed,
// has left, or their death has been reported — and the answer never says which. The three names travel only WITH a link (QE2):
//   · `link` — `<origin>/invite?c=<code>`, built by `buildAppLinkUrl`; the code is opaque (⛔ a name, ⛔ an id);
//   · `inviterName` — the member's OWN full registered name for their OWN message; `null` when it cannot be read (the message then ends at
//     the link). ⛔ Logged, ⛔ stored on the phone (I4);
//   · `pariwarNameEn` / `pariwarNameHi` — the Pariwar's passport names, for the message in the app's language.
// Every object `.strict()` (the members/ discipline).

import { z } from 'zod';

export const MemberInviteLinkRequest = z.object({}).strict();
export type MemberInviteLinkRequest = z.output<typeof MemberInviteLinkRequest>;

export const MemberInviteLink = z
  .object({
    link: z.string().url(),
    inviterName: z.string().min(1).nullable(),
    pariwarNameEn: z.string().min(1),
    pariwarNameHi: z.string().min(1),
  })
  .strict();
export type MemberInviteLink = z.output<typeof MemberInviteLink>;

export const MemberInviteLinkResponse = z.object({ invite: MemberInviteLink.nullable() }).strict();
export type MemberInviteLinkResponse = z.output<typeof MemberInviteLinkResponse>;
