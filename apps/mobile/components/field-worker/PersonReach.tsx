// "Cannot reach this person" under one line of the worker's people — Story 13.6a (Task 4; AC4, AC5; F6; `2026-12-29-721` QE1 A, QE2 A; `-722` Q3 A).
//
// ⭐ BELOW the person's row, ⛔ in it: the row is ONE `accessible` unit (F-TB1), and a button inside it cannot be reached with TalkBack. Every button is
//   labelled with the person's name, because it is heard without the row.
// What it shows, from the line alone: what the worker told the Trust and when; that the Trust looked (⛔ what it found); the button, when the server says it may
// be pressed (`mayAsk`) — which ASKS FIRST, in place; "I have reached them now" while the ask is open. ⛔ A button on a saved (offline) line.
// The write itself is the page's (`onAct` — one press at a time over the whole list); this keeps the press's KEY: after an unknown or a busy answer "Try
// again" resends the SAME key (the server replays what it recorded). When the line changes under it — the answer, or a refetch — the key and the question go.
// Every state is announced (⛔ keyed on `t`, a fresh closure each render).

import { useEffect, useRef, useState } from 'react'

import type { FieldWorkerPersonLine } from '@twt/api-client'
import { Button, Paragraph, Text, XStack, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import type { useFieldWorkerT } from '../../lib/field-worker-i18n'
import { formatJoinedOn } from '../../lib/field-worker-people-format'
import type { ReachAct, ReachFailure, ReachOutcome } from '../../lib/field-worker-reach'
import { newIdempotencyKey } from '../../lib/idempotency-key'
import { FIELD_TOUCH_TARGET } from '../../lib/touch-targets'

/**
 * The row's own lines. `changed` is the page's, `session` leaves the screen. `unavailable` also says here that the press failed: the server answers it
 * when the switch merely could not be read, and then the re-read succeeds and the list stays.
 */
const FAILURE_KEY: Partial<Record<ReachFailure['line'], string>> = {
  unknown: 'people.reach_unknown',
  busy: 'visit.busy',
  limit: 'people.reach_limit',
  error: 'error_generic',
  unavailable: 'error_generic',
}

export interface PersonReachProps {
  readonly line: FieldWorkerPersonLine
  readonly index: number
  readonly t: ReturnType<typeof useFieldWorkerT>
  readonly locale: string
  /** A live page (⛔ the offline copy): only then is there a button. */
  readonly live: boolean
  /** A press or a page load is under way anywhere in the list. */
  readonly busy: boolean
  /** Sends the act: the line's new `reach` (the cached line is already updated), else what went wrong; `null` ⇒ not sent (another press is in flight). */
  readonly onAct: (attributionId: string, act: ReachAct, key: string) => Promise<ReachOutcome> | null
}

export function PersonReach({ line, index, t, locale, live, busy, onAct }: PersonReachProps) {
  const { reach, name } = line
  const [asking, setAsking] = useState(false)
  const [sending, setSending] = useState(false)
  const [failure, setFailure] = useState<(ReachFailure & { readonly act: ReachAct }) | null>(null)
  // Each failed attempt — a second identical failure is said again.
  const [failures, setFailures] = useState(0)
  const keyRef = useRef<string | null>(null)

  // The line moved under a question or a kept key: neither is about it any more.
  useEffect(() => {
    setAsking(false)
    setFailure(null)
    keyRef.current = null
  }, [reach.state, reach.askedOn, reach.mayAsk])

  const failureKey = failure === null ? undefined : FAILURE_KEY[failure.line]
  useEffect(() => {
    if (asking) announce(t('people.reach_confirm', { name: name ?? '' }))
  }, [asking])
  useEffect(() => {
    if (sending) announce(t('visit.saving'))
  }, [sending])
  useEffect(() => {
    if (failures > 0 && failureKey !== undefined) announce(t(failureKey))
  }, [failures])

  // I3 — a line without a name says nothing (the server already sends it empty).
  if (name === null) return null
  const said =
    reach.state === 'asked' && reach.askedOn !== null
      ? t('people.reach_asked', { date: formatJoinedOn(reach.askedOn, locale) })
      : reach.state === 'looked_into'
        ? t('people.reach_looked')
        : null
  if (said === null && !(live && reach.mayAsk)) return null

  async function press(act: ReachAct): Promise<void> {
    const sent = onAct(line.attributionId, act, (keyRef.current ??= newIdempotencyKey()))
    if (sent === null) return
    setFailure(null)
    setSending(true)
    try {
      const out = await sent
      if ('reach' in out) {
        const day = out.reach.askedOn
        announce(act === 'ask' && day !== null ? t('people.reach_asked', { date: formatJoinedOn(day, locale) }) : t('visit.saved'))
        return
      }
      const f = out.failure
      if (!f.keepKey) keyRef.current = null
      if (f.line !== 'unknown' && f.line !== 'busy') setAsking(false)
      setFailure({ ...f, act })
      setFailures((n) => n + 1)
    } finally {
      setSending(false)
    }
  }

  const id = `field-worker-person-${index}-reach`
  const off = busy || sending
  const button = (what: string, words: string, onPress: () => void, theme?: 'accent') => (
    <Button
      theme={theme}
      height="auto"
      minH={FIELD_TOUCH_TARGET}
      py="$2"
      noTextWrap
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={`${words}, ${name}`}
      accessibilityState={{ disabled: off }}
      onPress={onPress}
      testID={`${id}-${what}`}
    >
      <Text shrink={1}>{words}</Text>
    </Button>
  )

  return (
    <YStack gap="$2" testID={id}>
      {said !== null ? <Paragraph testID={`${id}-said`}>{said}</Paragraph> : null}
      {failureKey !== undefined ? <Paragraph testID={`${id}-failure`}>{t(failureKey)}</Paragraph> : null}
      {sending ? <Text color="$colorPress" testID={`${id}-sending`}>{t('visit.saving')}</Text> : null}
      {!live ? null : failure?.keepKey === true ? (
        button('retry', t('retry'), () => void press(failure.act), 'accent')
      ) : reach.state === 'asked' ? (
        button('take-back', t('people.reach_take_back'), () => void press('withdraw'))
      ) : !reach.mayAsk ? null : asking ? (
        <YStack gap="$2">
          <Paragraph testID={`${id}-confirm`}>{t('people.reach_confirm', { name })}</Paragraph>
          <XStack gap="$2" flexWrap="wrap">
            {button('yes', t('people.reach_yes'), () => void press('ask'), 'accent')}
            {button('no', t('people.reach_no'), () => setAsking(false))}
          </XStack>
        </YStack>
      ) : (
        button('ask', t('people.reach_ask'), () => {
          setFailure(null)
          setAsking(true)
        })
      )}
    </YStack>
  )
}
