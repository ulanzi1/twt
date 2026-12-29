// "This wasn't me", asked once, and what came of it — Story 13.9 (Task 8; AC8). Used by the first screen and by `not-me`, which every joining step and
// Home open. The answer stays on screen until the person moves on: "There is nothing left to delete." must be read, ⛔ claimed as something else.
// The heading's taller `lineHeight` keeps the Hindi vowel signs whole at a large font size (seen cut at 2× on the emulator, 2026-12-29).

import { useEffect, useState } from 'react'

import { useT } from '@twt/i18n/react'
import { H2, Paragraph, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import { BigButton } from '../identity-documents/BigButton'
import { ERROR_COLOR } from '../identity-documents/colors'
import { AnnouncedText } from '../peer-request/announce'
import { useDraftActs, type LiveDraft, type RefusalOutcome } from './useRegistrationDraft'
import { refusalSentences } from './words'

export function RefuseRegistration({ draft, onNo, onDone }: { readonly draft: LiveDraft; readonly onNo: () => void; readonly onDone: () => void }) {
  const t = useT()
  const { refuse, busy, mounted } = useDraftActs()
  const [outcome, setOutcome] = useState<RefusalOutcome | null>(null)
  // The draft as it was when asked: the read answers `none` the moment it is deleted.
  const [asked] = useState(draft)
  const sentences = refusalSentences(asked).map((s) => t(s.key, s.params))
  useEffect(() => {
    announce([t('started_for_you.not_me'), ...sentences].join(' '))
    // deps: once on arrival — ⛔ `t`
  }, [])

  useEffect(() => {
    if (busy) announce(t('started_for_you.working'))
  }, [busy])

  if (outcome === 'deleted' || outcome === 'nothing_to_delete') {
    return (
      <YStack gap="$4" testID="registration-draft-refused">
        <AnnouncedText
          fontSize="$5"
          color="$color"
          text={outcome === 'deleted' ? t('started_for_you.done_deleted', { name: asked.workerName }) : t('started_for_you.done_nothing')}
        />
        <BigButton accent label={t('started_for_you.done_cta')} onPress={onDone} testID="registration-draft-refused-done" />
      </YStack>
    )
  }

  async function yes(): Promise<void> {
    setOutcome(null)
    const o = await refuse()
    if (mounted.current) setOutcome(o)
  }

  return (
    <YStack gap="$4" testID="registration-draft-ask">
      <H2 accessibilityRole="header" lineHeight="$10">{t('started_for_you.not_me')}</H2>
      {sentences.map((s) => (
        <Paragraph key={s}>{s}</Paragraph>
      ))}
      {outcome === 'failed' ? <AnnouncedText kind="error" color={ERROR_COLOR} text={t('started_for_you.act_failed')} /> : null}
      <BigButton solid label={busy ? t('started_for_you.working') : t('started_for_you.ask_yes')} busy={busy} onPress={() => void yes()} testID="registration-draft-ask-yes" />
      <BigButton solid label={t('started_for_you.ask_no')} disabled={busy} onPress={onNo} testID="registration-draft-ask-no" />
    </YStack>
  )
}
