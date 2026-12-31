// <NomineeConsole> — the family's page for its bank statement (Story 9.1; the way in, the bar and what it says when it cannot open: Story 7.25).
//
// Reached from Home (`StatementEntry`), by a family signed in with the deceased member's account. ⛔ It never shows nothing: while the read is on its way, when
// it fails and when the server says "no", there are words, and after an answer a way on (try again, call us). It NEVER parses a statement, NEVER runs the
// matcher, NEVER flips a pill.
//
// ── Nothing takes the upload away (Story 7.25, AC3) ─────────────────────────────────────────────────────
// The console is asked again every 60 seconds and after every upload, and "no" is also what the server says for a fault of its own. While the upload holds
// something (`onHolds`), the last console stays on screen; the server's answer to the upload itself says what is so.
//
// ── The "fursat" register (AC2, the load-bearing commitment) ────────────────────────────────────────────
// All copy is unhurried — no gamification, no urgency, no "you're behind", no escalation. The `nominee-console` copy is gated by the microcopy.yaml
// `fursat-pressure` tone rule + the Story 2.2 human tone-review (docs/tone-review-checklist.md). This component holds NO literal member copy.
//
// Render decisions live in the PURE resolver (console-view.ts). ⛔ No Tamagui `Paragraph` here: its line height cuts the tops off Hindi vowel signs at letter
// size 2.0 (seen on the emulator).

import { useT } from '@twt/i18n/react'
import { useEffect, useRef, useState } from 'react'
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, View as RNView } from 'react-native'
import { Text, View, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import { CallHelplineCTA } from '../common/CallHelplineCTA'
import { WideButton } from '../common/WideButton'
import { BankStatementUpload } from './BankStatementUpload'
import { recordNomineeConsoleVisit } from './console-resume'
import { formatLastUpdated, resolveNomineeConsoleView, type NomineeConsoleShown } from './console-view'
import { useNomineeConsoleQuery } from './useNomineeConsoleQuery'

const NS = { namespace: 'nominee-console' } as const
/**
 * Room under the password's button when the keyboard is up. ⚠ React Native tells a keyboard's height once, as it opens; the row of tools that Gboard adds a moment
 * later (about 34) is not in it, and covered the field (seen on the emulator).
 */
const BELOW_THE_BUTTON = 64

export function NomineeConsole(): React.ReactElement {
  const t = useT()
  const own = (key: string, params?: Record<string, string>): string => t(key, params, NS)
  const { data, failed, answered, refetch } = useNomineeConsoleQuery()

  // "Try again": the loading line stands from the tap until that read has ended. ⚠ TanStack cannot tell it from the read of every 60 seconds.
  const [asking, setAsking] = useState(false)
  const [asked, setAsked] = useState(0)
  const askingNow = useRef(false) // two taps before the screen is drawn again
  const tryAgain = (): void => {
    if (askingNow.current) return
    askingNow.current = true
    setAsking(true)
    void refetch()
      .catch(() => undefined)
      .then(() => {
        askingNow.current = false
        setAsking(false)
        setAsked((n) => n + 1)
      })
  }

  const found = resolveNomineeConsoleView({ data, failed, answered, asking })
  const [holds, setHolds] = useState(false)
  const last = useRef<NomineeConsoleShown | null>(null)
  if (found.kind === 'console') last.current = found
  const view = holds && found.kind !== 'console' && last.current !== null ? last.current : found

  // UX-DR50 save-and-resume (Task 4): auto-save the visit so a returning nominee resumes rather than being greeted cold. Best-effort; keyed per pool.
  const canonicalIdentifier = view.kind === 'console' ? view.pool.canonicalIdentifier : null
  useEffect(() => {
    if (canonicalIdentifier) {
      recordNomineeConsoleVisit(canonicalIdentifier, new Date().toISOString())
    }
  }, [canonicalIdentifier])

  // Said aloud: the two texts when they come, and whatever "Try again" brought, also the same text a second time. ⛔ Not the read of every 60 seconds.
  const line = view.kind === 'not-opened' ? own('page.not_opened') : view.kind === 'nothing-here' ? own('page.nothing_here') : own('loading_a11y')
  const saidFor = useRef(0)
  useEffect(() => {
    const answersTheTap = asked !== saidFor.current
    saidFor.current = asked
    if (view.kind === 'loading') {
      if (asking) announce(line)
    } else if (view.kind !== 'console') announce(line)
    else if (answersTheTap) announce(own('title'))
  }, [view.kind, asked])

  // The page starts below the bar: without its own offset the keyboard covers the password field by the bar's height (`(claim)/shepherd.tsx`).
  const pageRef = useRef<RNView>(null)
  const [top, setTop] = useState(0)
  // ⚠ Android tells a HIDDEN keyboard's place short of the screen's bottom: with the offset above, a band then stayed under the page (seen on the emulator).
  // So the room is made only while the keyboard is up. iOS takes it away itself.
  const [typing, setTyping] = useState(false)
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => setTyping(true))
    const hidden = Keyboard.addListener('keyboardDidHide', () => setTyping(false))
    return () => {
      shown.remove()
      hidden.remove()
    }
  }, [])
  // The phone scrolls the focused field into sight when the keyboard comes, but only the field: its button stayed under the keyboard (seen on the emulator).
  const scrollRef = useRef<ScrollView>(null)
  const contentRef = useRef<RNView>(null)
  const passwordBox = useRef<RNView>(null)
  const scrolled = useRef(0)
  const height = useRef(0)
  const onHeight = (now: number): void => {
    const shrank = now < height.current
    height.current = now
    const content = contentRef.current
    if (!shrank || content === null) return
    passwordBox.current?.measureLayout(content, (_x, y, _width, boxHeight) => {
      const bottom = y + boxHeight + BELOW_THE_BUTTON
      if (bottom > scrolled.current + now) scrollRef.current?.scrollTo({ y: bottom - now, animated: true })
    })
  }

  if (view.kind !== 'console') {
    const waiting = view.kind === 'loading'
    // The first load has nothing to press. After a tap the button stays where it is, so that a screen reader does not lose its place.
    const canAsk = !waiting || asking
    return (
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <YStack flex={1} bg="$background" px="$5" py="$6" gap="$4" testID="statement-page-line">
          <Text fontFamily="$body" fontSize="$4" color="$color" accessibilityRole="text">
            {line}
          </Text>
          {canAsk ? (
            <>
              <WideButton
                label={own('page.retry')}
                size="$4"
                testID="statement-page-retry"
                disabled={asking}
                accessibilityRole="button"
                accessibilityLabel={own('page.retry')}
                accessibilityState={{ disabled: asking }}
                onPress={tryAgain}
              />
              <CallHelplineCTA />
            </>
          ) : null}
        </YStack>
      </ScrollView>
    )
  }

  const lastUpdated = formatLastUpdated(view.lastUpdatedIso)

  return (
    <RNView ref={pageRef} style={{ flex: 1 }} onLayout={() => pageRef.current?.measure((_x, _y, _w, _h, _pageX, pageY) => setTop(pageY))}>
      {/* Story 7.19 — a locked statement's password is typed here: without this the keyboard covers its field. */}
      <KeyboardAvoidingView behavior="padding" enabled={Platform.OS === 'ios' || typing} keyboardVerticalOffset={top} style={{ flex: 1 }}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onScroll={(e) => {
            scrolled.current = e.nativeEvent.contentOffset.y
          }}
          onLayout={(e) => onHeight(e.nativeEvent.layout.height)}
        >
          <RNView ref={contentRef} collapsable={false} style={{ flex: 1 }}>
            <YStack flex={1} gap="$4" pb="$4" bg="$background">
              <YStack px="$5" pt="$6" pb="$2" gap="$2">
                <Text fontFamily="$body" fontSize="$8" color="$color" accessibilityRole="header">
                  {own('title')}
                </Text>
                <Text fontFamily="$body" fontSize="$3" color="$colorPress" accessibilityRole="text">
                  {own('pool_label', { code: view.pool.letterCode })}
                </Text>
                {lastUpdated !== '' ? (
                  <Text
                    fontFamily="$body"
                    fontSize="$2"
                    color="$colorPress"
                    accessibilityRole="text"
                    accessibilityLabel={own('last_updated_a11y', { time: lastUpdated })}
                  >
                    {own('last_updated', { time: lastUpdated })}
                  </Text>
                ) : null}
              </YStack>

              <View px="$5">
                <BankStatementUpload
                  poolCanonicalIdentifier={view.pool.canonicalIdentifier}
                  accounts={view.accounts}
                  accountsKnown={view.accountsKnown}
                  driveClosed={view.driveClosed}
                  answeredAt={view.lastUpdatedIso}
                  onAskAgain={() => void refetch()}
                  onHolds={setHolds}
                  passwordBox={passwordBox}
                />
              </View>

              {/* Story 8.11 <CallHelplineCTA> — the BUILT cross-cutting helpline fallback. */}
              <YStack px="$5" gap="$2">
                <Text fontFamily="$body" fontSize="$3" color="$colorPress">
                  {own('helpline_intro')}
                </Text>
                <CallHelplineCTA />
              </YStack>
            </YStack>
          </RNView>
        </ScrollView>
      </KeyboardAvoidingView>
    </RNView>
  )
}
