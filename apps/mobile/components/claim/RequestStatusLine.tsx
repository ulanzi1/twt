// The line on top of a family's request page — Story 6.44 (Task 3.2; AC2, AC3, AC6, AC9; `2026-12-16-596` item 2).
//
// "Step 3 of 5: Approved" as a heading, and the ruled sentence under it; or the "document needed" headline, which stands directly over the certificate notice and its
// button; or the "closed" line with one helpline button. ⛔ A colour or a picture carries the step: it is text. The words are the Panel's, letter for letter.
// The headings' taller `lineHeight` keeps the Hindi vowel signs whole at a large letter size (seen cut at 2× on the emulator, 2026-12-31).
// ⛔ A date, a count, an amount, who is checking, or why a request waits.
//
// Whatever newly stands here while the page is in front is spoken, once (checklist family 13 (d)). The first line too: it comes after the page has opened, when its
// readings are in. What changed while another page lay on top (the upload page) is spoken on the way back. Queued, so on iOS it does ⛔ cut off what is being read.
//
// What to show is `lib/request-status.ts`'s; the page asks it (`shepherd.tsx`), because the cards below depend on the answer too.

import { useCallback, useEffect, useRef, useState } from 'react'

import { useFocusEffect } from 'expo-router'
import { H4, Paragraph, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import { useClaimT } from '../../lib/claim-i18n'
import type { RequestStatusView } from '../../lib/request-status'
import { CallHelplineCTA } from './CallHelplineCTA'

export interface RequestStatusLineProps {
  readonly view: RequestStatusView
  /** `false` — another card on the page has the helpline button already (the appeal card always does): ⛔ two for one closed request. */
  readonly helplineButton: boolean
  /** The certificate notice below says "closed" before the line does: ⛔ line here, but the news is spoken from here — once, ⛔ again when the line says it. */
  readonly noticeSaysClosed: boolean
}

/** What stands, as one word; `null` — nothing to say. */
function newsOf(view: RequestStatusView, noticeSaysClosed: boolean): string | null {
  return view.kind === 'none' ? (noticeSaysClosed ? 'closed' : null) : view.kind === 'step' ? view.lineKey : view.kind
}

export function RequestStatusLine({ view, helplineButton, noticeSaysClosed }: RequestStatusLineProps): React.ReactElement | null {
  const t = useClaimT()

  const [inFront, setInFront] = useState(false)
  useFocusEffect(
    useCallback(() => {
      setInFront(true)
      return () => setInFront(false)
    }, []),
  )
  const news = newsOf(view, noticeSaysClosed)
  const spoken = useRef<string | null>(null)
  useEffect(() => {
    if (!inFront || news === spoken.current) return
    spoken.current = news
    if (news === null) return
    announce(
      view.kind === 'step'
        ? `${t('status_line.step', { step: view.step, title: t(view.titleKey) })}. ${t(view.lineKey)}`
        : t(view.kind === 'none' ? 'closed.body' : view.kind === 'closed' ? 'status_line.closed' : 'status_line.document_needed'),
      { queue: true },
    )
  }, [news, inFront]) // ⛔ `t`: a fresh function on every render

  switch (view.kind) {
    case 'none':
      return null
    case 'document_needed':
      return (
        <H4 accessibilityRole="header" lineHeight="$9" testID="request-status-document-needed">
          {t('status_line.document_needed')}
        </H4>
      )
    case 'closed':
      return (
        <YStack gap="$3" testID="request-status-closed">
          <Paragraph>{t('status_line.closed')}</Paragraph>
          {helplineButton ? <CallHelplineCTA label={t('closed.call')} /> : null}
        </YStack>
      )
    case 'step':
      return (
        <YStack gap="$2" testID="request-status-step">
          <H4 accessibilityRole="header" lineHeight="$9" testID="request-status-title">
            {t('status_line.step', { step: view.step, title: t(view.titleKey) })}
          </H4>
          <Paragraph testID="request-status-sentence">{t(view.lineKey)}</Paragraph>
        </YStack>
      )
  }
}
