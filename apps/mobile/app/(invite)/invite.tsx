// The `/invite` route shell (Story 13.7, AC8; `2026-12-25-640` QE1 A) — the screen a member's invite link
// `https://<domain>/invite?c=<code>` opens on a phone that has the app. The `(peer-request)` split, stated once:
//   • 13.7 — this THIN shell, the parse, and a plain slot;
//   • 13.8 — FILLS the slot: it resolves the code, and carries it past sign-up (13.7-C3: `lib/link-target.ts` clears a target on the
//     sign-up branch, so today a new teacher's code is lost there).
// ⛔ An API call. ⛔ The code shown, logged or read further (I4, I6).

import { parseAppLinkCode } from '@twt/contracts'
import { useLocalSearchParams } from 'expo-router'

import { InviteLandingSlot } from '../../components/invite/InviteLandingSlot'

export default function InviteScreen(): React.ReactElement {
  const code = parseAppLinkCode(useLocalSearchParams())
  return <InviteLandingSlot code={code} />
}
