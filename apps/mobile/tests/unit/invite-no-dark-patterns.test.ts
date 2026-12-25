// Story 13.7 (Task 8; AC10; UX-DR29) — the no-dark-pattern rule, mechanised. The philosophy it keeps: `docs/invite-philosophy.md`.
//   · a SOURCE fence over every invite file: ⛔ contacts, ⛔ a referral / streak / leaderboard / invite total, ⛔ a timer but the three named
//     ones, ⛔ `Alert.alert`, ⛔ a notification;
//   · a COPY fence over every invite string in BOTH languages (the app's and the public page's): ⛔ urgency, reward, social proof, an amount,
//     a "sent" claim;
//   · each rule is proven RED here by a planted offender (⛔ only "the real files pass").
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getCatalog, type Locale } from '@twt/i18n'
import { describe, expect, it } from 'vitest'

const MOBILE = join(__dirname, '..', '..')
const REPO = join(MOBILE, '..', '..')
const read = (rel: string) => readFileSync(join(MOBILE, rel), 'utf8')
/** Comments out (they NAME what is forbidden). */
const strip = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')

const FILES = [
  'lib/invite-share.ts',
  'lib/invite-sms-cap.ts',
  'app/(settings)/invite-teachers.tsx',
  'app/(invite)/invite.tsx',
  'app/(invite)/_layout.tsx',
  'components/workplace/InviteColleaguesCard.tsx',
  ...readdirSync(join(MOBILE, 'components/invite')).map((f) => `components/invite/${f}`),
]
/** The three timers the invite may have, by the file and the named bound each uses. */
const TIMERS: Record<string, RegExp> = {
  'lib/invite-share.ts': /setTimeout\(release, INVITE_SHARE_GUARD_MS\)/,
  'components/invite/useInviteLink.ts': /setTimeout\(\(\) => setWaitedOut\(true\), INVITE_LINK_WAIT_MS\)/,
  'components/invite/useInviteSmsCap.ts': /setTimeout\(\(\) => \{[^}]*\}, msUntilNextIstMidnight\(new Date\(\)\)\)/,
}

const SOURCE_RULES: Record<string, RegExp> = {
  contacts: /expo-contacts|known-people-contacts|requestPermissionsAsync|getContactsAsync|presentContactPicker/i,
  referral: /referr(al|er)/i,
  streak: /streak/i,
  leaderboard: /leader_?board|top_?inviter|rank(ing)?s?\b/i,
  'invite total': /invites?_?(total|count|sent)|(total|count|number)_?(of_?)?invites?|invited_?count/i,
  alert: /Alert\.alert|\bAlert\b.*react-native/,
  notification: /expo-notifications|scheduleNotification|sendPush|Notifications\./i,
  interval: /setInterval|requestAnimationFrame/,
  // Review round 2 (CR2-P6 (e)) — AC3: ⛔ `canOpenURL` (a declared-scheme list, and still ⛔ proof): a rejected `openURL` is told instead.
  canOpenURL: /canOpenURL/,
}

function sourceOffences(rel: string, src: string): string[] {
  const code = strip(src)
  const out = Object.entries(SOURCE_RULES).filter(([, re]) => re.test(code)).map(([name]) => name)
  const timers = code.match(/setTimeout\(/g)?.length ?? 0
  const allowed = TIMERS[rel]?.test(code) ? 1 : 0
  if (timers !== allowed) out.push('timer')
  return out
}

const COPY_RULES: Record<string, Record<Locale, RegExp>> = {
  urgency: {
    en: /\b(hurry|now|quick(ly)?|soon|last chance|limited|don't miss|before it|only today|urgent|immediately|deadline|expires?)\b/i,
    hi: /जल्दी|तुरंत|फ़ौरन|फौरन|अभी|आख़िरी|आखिरी|सीमित|चूक|देर न|सिर्फ़ आज|केवल आज/,
  },
  reward: {
    en: /\b(rewards?|earn(ed)?|points?|bonus|gift|prize|win|free|benefits?|discount|badge|congratulations)\b/i,
    hi: /इनाम|पुरस्कार|बोनस|उपहार|मुफ़्त|मुफ्त|अंक|कमाएँ|कमाए|जीत|लाभ|फ़ायदा|फायदा|छूट|बधाई/,
  },
  'social proof': {
    en: /\b(others|everyone|already (joined|invited)|members have|teachers have|colleagues have|thousands|hundreds|most (members|teachers)|join \d)\b/i,
    hi: /सभी ने|सब ने|हज़ारों|हजारों|सैकड़ों|पहले ही जुड़|जुड़ चुके|ज़्यादातर|ज्यादातर/,
  },
  'an amount or a promise': { en: /₹|\brs\.?\b|\brupees?\b|lakh|crore|guarantee|insurance|\b\d{3,}\b/i, hi: /₹|रुपय|रुपए|लाख|करोड़|गारंटी|बीमा|[0-9०-९]{3,}/ },
  '"sent"': { en: /\b(was|is|has been|have been) sent\b|message sent/i, hi: /भेज दिया|भेजा गया|भेज दी/ },
}
const copyOffences = (locale: Locale, text: string) => Object.entries(COPY_RULES).filter(([, re]) => re[locale].test(text)).map(([name]) => name)

describe('the source fence (AC10)', () => {
  it.each(FILES)('%s', (rel) => {
    expect(sourceOffences(rel, read(rel))).toEqual([])
  })
  it('covers every invite component, and all three named timers are really there', () => {
    expect(FILES).toEqual(expect.arrayContaining(['components/invite/InviteChannels.tsx', 'components/invite/InviteTeachersEntry.tsx', 'components/invite/useInviteLink.ts']))
    for (const [rel, re] of Object.entries(TIMERS)) expect(strip(read(rel)), rel).toMatch(re)
  })
  it.each([
    ['contacts', "import * as Contacts from 'expo-contacts'"],
    ['referral', 'const referralCode = 1'],
    ['streak', 'const inviteStreak = 3'],
    ['leaderboard', '<Leaderboard />'],
    ['invite total', 'const inviteCount = 4'],
    ['alert', "Alert.alert('Are you sure?')"],
    ['notification', 'Notifications.scheduleNotificationAsync({})'],
    ['interval', 'setInterval(tick, 1000)'],
    ['canOpenURL', "if (await Linking.canOpenURL('sms:')) open()"],
    ['timer', 'setTimeout(nudge, 5000)'],
  ])('RED on a planted offender: %s', (rule, planted) => {
    expect(sourceOffences('components/invite/InviteChannels.tsx', `${read('components/invite/InviteChannels.tsx')}\n${planted}\n`)).toContain(rule)
    // … and a named timer's file may ⛔ gain a second one.
    if (rule === 'timer') expect(sourceOffences('lib/invite-share.ts', `${read('lib/invite-share.ts')}\n${planted}\n`)).toEqual(['timer'])
  })
  it('a comment that NAMES a forbidden thing is ⛔ an offence', () => {
    expect(sourceOffences('x.ts', '// ⛔ a streak, ⛔ Alert.alert\n/* leaderboard */ const a = 1\n')).toEqual([])
  })
})

/** Every invite string the app and the public page show, in one language. */
function inviteStrings(locale: Locale): [string, string][] {
  const pick = (ns: string, re: RegExp) => Object.entries(getCatalog(locale, ns) as Record<string, string>).filter(([k]) => re.test(k)).map(([k, v]): [string, string] => [`${ns}:${k}`, v])
  return [...pick('known_people', /^invite\./), ...pick('app-links', /^invite\./), ...pick('workplace', /^card\.invite_/)]
}

describe('the copy fence (AC10)', () => {
  // `invite.heading` ("Not members yet — invite" / "अभी सदस्य नहीं — …") is 6.36b's words for the FIND screen's list: "yet" there says who
  // is ⛔ a member, ⛔ a push to hurry.
  const EXEMPT: Record<string, string> = { 'known_people:invite.heading': 'urgency' }
  it.each(['en', 'hi'] as const)('%s: ⛔ urgency, reward, social proof, an amount, a "sent" claim', (locale) => {
    const strings = inviteStrings(locale)
    expect(strings.length).toBeGreaterThan(22)
    for (const [key, text] of strings) expect(copyOffences(locale, text).filter((o) => EXEMPT[key] !== o), `${key}: ${text}`).toEqual([])
  })
  it('both languages hold the same keys, and the Hindi message carries ⛔ gendered form', () => {
    expect(inviteStrings('hi').map(([k]) => k)).toEqual(inviteStrings('en').map(([k]) => k))
    for (const [key, text] of inviteStrings('hi')) if (key.includes('message_link')) expect(text).not.toMatch(/रहा हूँ|रही हूँ|करता हूँ|करती हूँ|चाहता|चाहती/)
  })
  it.each([
    ['urgency', 'Join now, limited places', 'जल्दी जुड़ें'],
    ['reward', 'Earn points for every colleague', 'हर साथी पर इनाम पाएँ'],
    ['social proof', '412 teachers have already joined', 'हज़ारों शिक्षक जुड़ चुके हैं'],
    ['an amount or a promise', '₹50 lakh guaranteed', 'पचास लाख की गारंटी'],
    ['"sent"', 'Your message was sent', 'संदेश भेज दिया'],
  ])('RED on planted words: %s', (rule, en, hi) => {
    expect(copyOffences('en', en)).toContain(rule)
    expect(copyOffences('hi', hi)).toContain(rule)
  })
})

it('the philosophy is written down, and the helper names it', () => {
  expect(existsSync(join(REPO, 'docs/invite-philosophy.md'))).toBe(true)
  expect(read('lib/invite-share.ts').slice(0, 400)).toContain('docs/invite-philosophy.md')
})
