// Story 13.7 (Task 4; AC2, AC3, AC4) — the invite message with a link and the two new openers, on the REAL copy (`t()` from the catalogs).
//   · the message: the Pariwar's name in the app's language, the link, the FULL name; ⛔ name ⇒ it ends at the link; ⛔ link ⇒ the same
//     words with the Trust's configured name, ending after them, and ⛔ the member's name (I7; `-640` dated line);
//   · each channel's exact URL, the whole message encoded (Hindi, `&`, `?`, the link's own `?c=`);
//   · ONE guard for all three: a tap while anything is opening is `busy` — ⛔ a second target, ⛔ counted; a rejected `openURL` is `failed`, ⛔
//     counted; the count runs once, inside the guarded call, only after the composer opened.
import { t as translate, type Locale } from '@twt/i18n'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const rn = vi.hoisted(() => ({ share: vi.fn(async () => ({})), openURL: vi.fn(async () => undefined as unknown), os: 'android' }))
vi.mock('react-native', () => ({ Share: { share: rn.share }, Linking: { openURL: rn.openURL }, Platform: { get OS() { return rn.os } } }))

import { INVITE_SHARE_GUARD_MS, inviteMessage, openInviteSms, openInviteWhatsApp, shareInvite, smsInviteUrl, whatsAppInviteUrl, type InviteWithLink } from '../../lib/invite-share'

const tr = (locale: Locale) => (key: string, params?: Record<string, string | number>) => translate(key, params, { locale, namespace: 'known_people' })
const LINK = 'https://links.example.org/invite?c=Ab3dE5gH9kLm'
const invite = (over: Partial<InviteWithLink> = {}): InviteWithLink => ({ link: LINK, inviterName: 'K. S. Rao', pariwarNameEn: 'Bihar Family', pariwarNameHi: 'बिहार परिवार', locale: 'en', ...over })
const held = () => {
  let settle: (v?: unknown) => void = () => undefined
  let fail: (e: unknown) => void = () => undefined
  const promise = new Promise<unknown>((resolve, reject) => ((settle = resolve), (fail = reject)))
  return { promise, settle, fail }
}

beforeEach(() => {
  rn.os = 'android'
  rn.share.mockReset().mockResolvedValue({})
  rn.openURL.mockReset().mockResolvedValue(undefined)
})

describe('the message (AC2)', () => {
  it('with a link — BigDev\'s words (`-640`), in each language, the name in FULL', () => {
    expect(inviteMessage(tr('en'), 'The Trust', invite())).toBe(
      `I am inviting you to join Bihar Family. Here we financially help each other during difficult times. ${LINK} - K. S. Rao`,
    )
    expect(inviteMessage(tr('hi'), 'The Trust', invite({ locale: 'hi', inviterName: 'श्रीमती सावित्री देवी यादव' }))).toBe(
      `आपको बिहार परिवार से जुड़ने का निमंत्रण है। यहाँ हम मुश्किल समय में एक-दूसरे की आर्थिक मदद करते हैं। ${LINK} - श्रीमती सावित्री देवी यादव`,
    )
  })
  it('⛔ a readable name ⇒ the same words, ending at the link', () => {
    expect(inviteMessage(tr('en'), null, invite({ inviterName: null }))).toBe(`I am inviting you to join Bihar Family. Here we financially help each other during difficult times. ${LINK}`)
    expect(inviteMessage(tr('hi'), null, invite({ inviterName: null, locale: 'hi' })).endsWith(LINK)).toBe(true)
  })
  it.each([undefined, null])('⛔ link (%s) ⇒ the same words with the Trust\'s name, ⛔ a link, ⛔ the member\'s name, ⛔ "I am a member" (I7)', (none) => {
    expect(inviteMessage(tr('en'), 'The Trust', none)).toBe('I am inviting you to join The Trust. Here we financially help each other during difficult times.')
    expect(inviteMessage(tr('en'), null, none)).toBe("I am inviting you to join our teachers' trust. Here we financially help each other during difficult times.")
    expect(inviteMessage(tr('hi'), 'The Trust', none)).toBe('आपको The Trust से जुड़ने का निमंत्रण है। यहाँ हम मुश्किल समय में एक-दूसरे की आर्थिक मदद करते हैं।')
    expect(inviteMessage(tr('hi'), null, none)).toBe('आपको हमारे शिक्षक ट्रस्ट से जुड़ने का निमंत्रण है। यहाँ हम मुश्किल समय में एक-दूसरे की आर्थिक मदद करते हैं।')
  })
})

describe('the URLs (AC3; TR4, TR6)', () => {
  const message = `हाँ & क्या? ${LINK} - K. S. Rao`
  it('WhatsApp: wa.me with the whole message encoded; it decodes back to exactly the message', () => {
    const url = new URL(whatsAppInviteUrl(message))
    expect(`${url.origin}${url.pathname}`).toBe('https://wa.me/')
    expect([...url.searchParams.keys()]).toEqual(['text'])
    expect(url.searchParams.get('text')).toBe(message)
  })
  it.each([['android', 'sms:?body='], ['ios', 'sms:&body=']])('SMS on %s: ⛔ recipient, `%s…`', (os, prefix) => {
    const url = smsInviteUrl(message, os)
    expect(url.startsWith(prefix)).toBe(true)
    expect(url.slice(prefix.length)).not.toMatch(/[&?#\s]/)
    expect(decodeURIComponent(url.slice(prefix.length))).toBe(message)
  })
  it('the openers open exactly those', async () => {
    rn.os = 'ios'
    expect(await openInviteWhatsApp(message)).toEqual({ channel: 'whatsapp', outcome: 'opened' })
    expect(await openInviteSms(message, () => undefined)).toEqual({ channel: 'sms', outcome: 'opened' })
    expect(rn.openURL.mock.calls).toEqual([[whatsAppInviteUrl(message)], [smsInviteUrl(message, 'ios')]])
  })
})

describe('ONE guard for the three channels (AC3, AC4)', () => {
  it('a double tap on SMS opens ONE composer and counts ONE; the second tap is `busy`', async () => {
    const gate = held()
    rn.openURL.mockReturnValueOnce(gate.promise)
    const counted = vi.fn()
    const [first, second] = [openInviteSms('m', counted), openInviteSms('m', counted)]
    expect(await second).toEqual({ channel: 'sms', outcome: 'busy' })
    expect(counted).not.toHaveBeenCalled() // ⛔ before the composer opened
    gate.settle()
    expect(await first).toEqual({ channel: 'sms', outcome: 'opened' })
    expect(rn.openURL).toHaveBeenCalledTimes(1)
    expect(counted).toHaveBeenCalledTimes(1)
  })
  it('SMS while WhatsApp is opening: `busy`, ⛔ counted; ⛔ a share sheet over it either; both work again after', async () => {
    const gate = held()
    rn.openURL.mockReturnValueOnce(gate.promise)
    const counted = vi.fn()
    const whatsapp = openInviteWhatsApp('m')
    expect(await openInviteSms('m', counted)).toEqual({ channel: 'sms', outcome: 'busy' })
    const sheet = shareInvite((k) => k, null)
    gate.settle()
    await Promise.all([whatsapp, sheet])
    expect(rn.share).not.toHaveBeenCalled()
    expect(counted).not.toHaveBeenCalled()
    expect((await openInviteSms('m', counted)).outcome).toBe('opened')
    expect(counted).toHaveBeenCalledTimes(1)
  })
  it('an open share sheet makes a WhatsApp tap `busy`', async () => {
    const gate = held()
    rn.share.mockReturnValueOnce(gate.promise as never)
    const sheet = shareInvite((k) => k, null)
    expect((await openInviteWhatsApp('m')).outcome).toBe('busy')
    expect(rn.openURL).not.toHaveBeenCalled()
    gate.settle()
    await sheet
  })
  it('a REJECTED openURL is `failed`, ⛔ counted, ⛔ thrown; the guard is free again', async () => {
    rn.openURL.mockRejectedValueOnce(new Error('no app'))
    const counted = vi.fn()
    expect(await openInviteSms('m', counted)).toEqual({ channel: 'sms', outcome: 'failed' })
    expect(counted).not.toHaveBeenCalled()
    expect((await openInviteWhatsApp('m')).outcome).toBe('opened')
  })
  it('an openURL that never settles frees the guard after INVITE_SHARE_GUARD_MS', async () => {
    vi.useFakeTimers()
    try {
      rn.openURL.mockReturnValueOnce(new Promise(() => undefined))
      const hung = openInviteWhatsApp('m')
      await vi.advanceTimersByTimeAsync(INVITE_SHARE_GUARD_MS)
      expect((await hung).outcome).toBe('failed')
      expect((await openInviteWhatsApp('m')).outcome).toBe('opened')
    } finally {
      vi.useRealTimers()
    }
  })
  it('review round 2 (CR2-P3) — an openURL that resolves AFTER the guard gave up is ⛔ counted: the member was already told it failed', async () => {
    vi.useFakeTimers()
    try {
      const gate = held()
      rn.openURL.mockReturnValueOnce(gate.promise)
      const counted = vi.fn()
      const slow = openInviteSms('m', counted)
      await vi.advanceTimersByTimeAsync(INVITE_SHARE_GUARD_MS)
      expect(await slow).toEqual({ channel: 'sms', outcome: 'failed' })
      gate.settle()
      await vi.advanceTimersByTimeAsync(0)
      expect(counted).not.toHaveBeenCalled()
      // a control: the next opening, in time, IS counted.
      expect((await openInviteSms('m', counted)).outcome).toBe('opened')
      expect(counted).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })
  it('the share sheet gets the same message as the builder — with a link and without', async () => {
    await shareInvite(tr('en'), 'The Trust', invite())
    await shareInvite(tr('en'), 'The Trust')
    expect(rn.share.mock.calls).toEqual([[{ message: inviteMessage(tr('en'), 'The Trust', invite()) }], [{ message: 'I am inviting you to join The Trust. Here we financially help each other during difficult times.' }]])
  })
})
