// The invite — the member's OWN message, sent from their own phone (Story 6.36c, Task 6.4; RV5; `-309` item 5; extended by Story 13.7,
// `2026-12-25-640`). Why it is built this quietly: `docs/invite-philosophy.md`.
//
// ⭐ ONE helper for every invite in the app: the invite screen (`(settings)/invite-teachers` — WhatsApp, SMS, Other apps) and 6.36b's find
// screen (*"Not members yet — invite"* — one OS share sheet per tap). The words are `known_people.invite.*` (the caller passes
// `useKnownPeopleT()`'s `t`).
//   · WITHOUT a link: the same words, ending after them (`-640` dated line — ⛔ 6.36c's "I am a member of …" any more) — the Trust's name from
//     config (`configuredTrustName()`; `null` ⇒ `_no_name`), since the Pariwar's names come only with a link (I7);
//   · WITH a link (Story 13.7 — it supersedes 6.36c's "⛔ a link", which said only that none existed yet): the Pariwar's name in the app's
//     language, the link and the member's full name — or ⛔ name when it could not be read. ⛔ A name without a link.
// ⛔ The Trust sends anything, and ⛔ learns whom the member writes to or whether they did (I2, I5); ⛔ "invite all" (Apple 5.1.2(v)).
// ⛔ `canOpenURL` (a declared-scheme list, and still ⛔ proof): an `openURL` that rejects is told to the member instead.

import { Linking, Platform, Share } from 'react-native'

import type { MemberInviteLink } from '@twt/contracts'
import type { Locale } from '@twt/i18n'

export type KnownPeopleT = (key: string, params?: Record<string, string | number>) => string

/** The server's invite (AC5) and the app's language — which of the Pariwar's two names the message uses. */
export interface InviteWithLink extends MemberInviteLink {
  readonly locale: Locale
}

/** The ONE message builder: with a link, the link's message; without one, the same words with the Trust's name (I7). */
export function inviteMessage(t: KnownPeopleT, trustName: string | null, invite?: InviteWithLink | null): string {
  if (invite != null) {
    const params = { pariwar_name: invite.locale === 'hi' ? invite.pariwarNameHi : invite.pariwarNameEn, link: invite.link }
    return invite.inviterName === null
      ? t('invite.message_link_unsigned', params)
      : t('invite.message_link', { ...params, name: invite.inviterName })
  }
  return trustName === null ? t('invite.message_no_name') : t('invite.message', { trust_name: trustName })
}

/** The share sheet — or, since Story 13.7, the WhatsApp / SMS app — this helper is opening, if any: the ONE in-flight guard below. */
let open: Promise<void> | null = null

async function openSheet(message: string): Promise<void> {
  try {
    await Share.share({ message })
  } catch {
    // the member closed the share sheet
  }
}

/**
 * How long the in-flight guard may hold at most (fix-diff review): `Share.share` that never settles (a sheet the OS
 * dropped without telling us) would otherwise leave the invite dead for the whole app process.
 */
export const INVITE_SHARE_GUARD_MS = 30_000

/**
 * Run ONE opening under the module-level guard. The guard is released when the opening settles or, at the latest, after
 * `INVITE_SHARE_GUARD_MS` (fix-diff review — the returned promise resolves then too, so ⛔ a caller hangs), and only by the call that set
 * it; release is always a later tick, so ⛔ before it is set. `run` must ⛔ reject.
 */
function guarded(run: () => Promise<void>): Promise<void> {
  const mine: Promise<void> = new Promise<void>((resolve) => {
    const release = () => {
      clearTimeout(bound)
      if (open === mine) open = null
      resolve()
    }
    const bound = setTimeout(release, INVITE_SHARE_GUARD_MS)
    void run().then(release)
  })
  open = mine
  return mine
}

/**
 * Open ONE share sheet with the invite. Closing the sheet is ⛔ an error, and ⛔ told apart from sharing (Android answers "shared" either
 * way — TR3).
 * ⚠ Code review round 2 — ONE sheet per tap: a second tap (or the other caller) while anything is still opening / open gets the SAME
 * promise back, ⛔ a second `Share.share` — a double tap used to stack two sheets.
 */
export function shareInvite(t: KnownPeopleT, trustName: string | null, invite?: InviteWithLink | null): Promise<void> {
  if (open !== null) return open
  return guarded(() => openSheet(inviteMessage(t, trustName, invite)))
}

// ── WhatsApp and SMS (Story 13.7; AC3) ─────────────────────────────────────────────────────────────────────────────────

/**
 * `opened` — the other app took the message (⛔ sent: the app cannot know, I5); `failed` — it could not be opened; `busy` — something was
 * already opening, so this tap did nothing: ⛔ an error, ⛔ counted, ⛔ another channel's result.
 */
export interface InviteOpening {
  readonly channel: 'whatsapp' | 'sms'
  readonly outcome: 'opened' | 'failed' | 'busy'
}

/** WhatsApp's own web link — it opens the app where there is one (⛔ `whatsapp://`: that scheme must be declared, and fails without the app). */
export function whatsAppInviteUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`
}

/** The phone's SMS composer with ⛔ recipient. The body separator differs by platform: iOS reads `&body=`, Android `?body=` (TR4). */
export function smsInviteUrl(message: string, os: string): string {
  return `sms:${os === 'ios' ? '&' : '?'}body=${encodeURIComponent(message)}`
}

async function openTarget(channel: InviteOpening['channel'], url: string, onOpened: () => void): Promise<InviteOpening> {
  if (open !== null) return { channel, outcome: 'busy' }
  let outcome: InviteOpening['outcome'] = 'failed'
  // Review round 2 (CR2-P3) — set once this call has answered. An `openURL` that settles only AFTER the guard gave up is too late: the
  // member was already told "could not be opened", so it is ⛔ counted and changes ⛔ answer.
  let answered = false
  await guarded(async () => {
    try {
      await Linking.openURL(url)
    } catch {
      return // nothing on this phone could open it
    }
    if (answered) return
    outcome = 'opened'
    onOpened()
  })
  answered = true
  return { channel, outcome }
}

/** Open WhatsApp with `message` — the text the member just saw; they choose the chats there. */
export function openInviteWhatsApp(message: string): Promise<InviteOpening> {
  return openTarget('whatsapp', whatsAppInviteUrl(message), () => undefined)
}

/**
 * Open the SMS composer with `message`. `onOpened` runs ONCE, INSIDE the guarded call and only after `openURL` resolved — the daily cap's
 * one counting place (AC4: ⛔ in the screen's `.then`, where a double tap would count twice). It must ⛔ throw.
 */
export function openInviteSms(message: string, onOpened: () => void): Promise<InviteOpening> {
  return openTarget('sms', smsInviteUrl(message, Platform.OS), onOpened)
}
