// The two boxes on the family's appeal card, for as long as its review is open: why it asks, and a paper (Story 6.43, Tasks 4.1 to 4.4; AC1, AC2; DL1, DL3 to DL5;
// Trustee-ratified `2026-12-28-699` items 3 and 4). Nothing here is required: leaving both empty changes nothing.
//
// · Drawn by <AppealStatusSection>, only where the server's `family` is ⛔ null: ⛔ before a review, ⛔ after it, ⛔ while a won review is only being looked at again.
// · ONE thing per press, ONE press at a time (an in-flight ref — `disabled` lags a render). Its own state: a re-read of the card ⛔ empties a half-written text.
// · ⭐ The id is made when a text is first SENT and kept until it is confirmed, so the same press after a lost answer is saved once; another text is another id.
// · A press whose answer never came is an UNKNOWN outcome: the card is read again FIRST, and a later `last_sent_at` than before the press means it arrived. Else
//   `appeal.add_failed`, and the text STAYS in the box. A review that ended meanwhile: the card is read again and shows the outcome, ⛔ an error line.
// · ⛔ The words or the paper are ever shown back (DL5: a shared phone), ⛔ written to disk (`meta.persist: false`, `gcTime: 0`), ⛔ announced.

import { useRef, useState } from 'react'

import { useMutation } from '@tanstack/react-query'
import { ApiError } from '@twt/api-client'
import { APPEAL_WORDS_MAX_CHARS, type MemberAppealFamily, appealWordsLength, isMemorialTextBlank } from '@twt/contracts'
import { useLocale } from '@twt/i18n/react'
import { Button, Paragraph, Text, TextArea, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import { claimApi } from '../../lib/claim-api'
import { useClaimT } from '../../lib/claim-i18n'
import { newIdempotencyKey } from '../../lib/idempotency-key'
import { type PaperPick, type PickedFile, usePaperPicker } from '../../lib/use-paper-picker'
import { CALL_TIMEOUT_MS, UPLOAD_TIMEOUT_MS, withTimeout } from '../../lib/with-timeout'
import { formatWithdrawalDate } from '../withdrawal/format-date'

const NEVER_KEPT = { gcTime: 0, networkMode: 'always', meta: { persist: false } } as const
export const APPEAL_WORDS_MUTATION_OPTIONS = { ...NEVER_KEPT, mutationKey: ['member-appeal-words'] } as const
export const APPEAL_PAPER_MUTATION_OPTIONS = { ...NEVER_KEPT, mutationKey: ['member-appeal-paper'] } as const

type OutcomeKey =
  | 'appeal.words_received'
  | 'appeal.paper_received'
  | 'appeal.add_failed'
  | 'appeal.paper_not_readable'
  | 'appeal.paper_too_large'
  | 'document.permission_needed'
type Box = 'words' | 'paper'

export interface AppealFamilySectionProps {
  claimCaseId: string
  family: MemberAppealFamily
  /** Read the card again. The fresh `family` (`null` — the review ended), or `undefined` when it could ⛔ be read. */
  reread: () => Promise<MemberAppealFamily | null | undefined>
}

/** The server's own "no" about a file, else the general line. */
function failureKey(err: unknown): OutcomeKey {
  if (err instanceof ApiError) {
    if (err.code === 'appeal.paper_too_large' || err.status === 413) return 'appeal.paper_too_large'
    if (err.code === 'appeal.paper_not_readable' || err.status === 415) return 'appeal.paper_not_readable'
  }
  return 'appeal.add_failed'
}

export function AppealFamilySection({ claimCaseId, family, reread }: AppealFamilySectionProps): React.ReactElement {
  const t = useClaimT()
  const { locale } = useLocale()
  const picker = usePaperPicker('paper')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState<Box | null>(null)
  const [outcome, setOutcome] = useState<{ box: Box; key: OutcomeKey } | null>(null)
  const inFlight = useRef(false)
  /** The text last sent and its id, until it is confirmed. */
  const unconfirmed = useRef<{ text: string; id: string } | null>(null)
  /** …and the file. The same file picked again after a press that failed keeps its id; the camera makes another file every time. */
  const unconfirmedFile = useRef<{ file: string; id: string } | null>(null)

  const words = useMutation({
    ...APPEAL_WORDS_MUTATION_OPTIONS,
    mutationFn: (v: { statement_id: string; text: string }) => withTimeout(claimApi.sendAppealWords(claimCaseId, v), CALL_TIMEOUT_MS),
  })
  const paper = useMutation({
    ...APPEAL_PAPER_MUTATION_OPTIONS,
    mutationFn: ({ id, file }: { id: string; file: PickedFile }) => {
      const form = new FormData()
      form.append('file', file as unknown as Blob) // RN multipart: the { uri, name, type } descriptor
      return withTimeout(claimApi.sendAppealPaper(claimCaseId, id, form), UPLOAD_TIMEOUT_MS)
    },
  })

  const say = (box: Box, key: OutcomeKey): void => {
    setOutcome({ box, key })
    announce(t(key))
  }

  /** One press, from its start to the one line it ends in. `send` rejects ⇒ what became of it is decided here. */
  async function press(box: Box, received: OutcomeKey, send: () => Promise<unknown>): Promise<boolean> {
    if (inFlight.current) return false
    inFlight.current = true
    setBusy(box)
    setOutcome(null)
    const before = family.last_sent_at
    try {
      await send()
      say(box, received)
      await reread() // the date under the boxes, and whether there is room for more
      return true
    } catch (err) {
      const fresh = await reread()
      if (fresh === null) return false // the review ended: the card itself says what came of it
      const answered = err instanceof ApiError
      if (!answered && fresh !== undefined && fresh.last_sent_at !== null && (before === null || fresh.last_sent_at > before)) {
        say(box, received) // it had arrived
        return true
      }
      // No room left: the box is gone after the re-read, and `appeal.add_full` stands in its place.
      if (answered && err.code === 'appeal.family_full' && fresh !== undefined) {
        announce(t('appeal.add_full'))
        return false
      }
      say(box, failureKey(err))
      return false
    } finally {
      inFlight.current = false
      setBusy(null)
    }
  }

  const blank = isMemorialTextBlank(text)
  const onSendWords = async (): Promise<void> => {
    if (blank) return
    const sent = text.trim()
    if (unconfirmed.current?.text !== sent) unconfirmed.current = { text: sent, id: newIdempotencyKey() }
    const { id } = unconfirmed.current
    if (await press('words', 'appeal.words_received', () => words.mutateAsync({ statement_id: id, text: sent }))) {
      unconfirmed.current = null
      setText('')
    }
  }

  const onPick = async (open: () => Promise<PaperPick>): Promise<void> => {
    if (inFlight.current || picker.picking) return
    const pick = await open()
    if (pick.kind === 'denied') say('paper', 'document.permission_needed')
    if (pick.kind === 'failed') say('paper', 'appeal.add_failed')
    if (pick.kind !== 'picked') return
    // The name alone is ⛔ the file: two scans can both be "scan.pdf".
    const same = pick.size === undefined ? null : `${pick.file.name}|${pick.file.type}|${pick.size}`
    const id = same !== null && unconfirmedFile.current?.file === same ? unconfirmedFile.current.id : newIdempotencyKey()
    unconfirmedFile.current = same === null ? null : { file: same, id }
    if (await press('paper', 'appeal.paper_received', () => paper.mutateAsync({ id, file: pick.file }))) unconfirmedFile.current = null
  }

  const line = (box: Box): React.ReactElement | null =>
    outcome?.box === box ? <Paragraph testID={`appeal-${box}-outcome`}>{t(outcome.key)}</Paragraph> : null
  const button = (testID: string, label: string, off: boolean, onPress: () => void): React.ReactElement => (
    <Button
      height="auto"
      minH={48}
      py="$2"
      noTextWrap
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off }}
      disabled={off}
      opacity={off ? 0.5 : 1}
      onPress={onPress}
      testID={testID}
    >
      <Text shrink={1} text="center">
        {label}
      </Text>
    </Button>
  )
  const full = <Paragraph testID="appeal-add-full">{t('appeal.add_full')}</Paragraph>
  const waiting = busy !== null || picker.picking

  // ⛔ `size="$2"` on the two quiet lines: at font 2.0 its line height cuts the tops off Hindi vowel signs (seen on the emulator).
  return (
    <YStack gap="$4" testID="appeal-family">
      {family.may_send_words ? (
        <YStack gap="$2">
          <Paragraph testID="appeal-tell-why">{t('appeal.tell_why')}</Paragraph>
          <TextArea
            accessibilityLabel={t('appeal.tell_why')}
            value={text}
            onChangeText={(v: string) => setText(appealWordsLength(v) > APPEAL_WORDS_MAX_CHARS ? Array.from(v).slice(0, APPEAL_WORDS_MAX_CHARS).join('') : v)}
            disabled={busy === 'words'}
            numberOfLines={5}
            testID="appeal-words-input"
          />
          <Paragraph opacity={0.7}>
            {t('appeal.words_limit', { max: APPEAL_WORDS_MAX_CHARS })}
          </Paragraph>
          {button('appeal-words-send', t('appeal.words_send'), blank || waiting, () => void onSendWords())}
        </YStack>
      ) : null}
      {line('words')}

      {family.may_send_paper ? (
        <YStack gap="$2">
          <Paragraph testID="appeal-send-paper">{t('appeal.send_paper')}</Paragraph>
          {button('appeal-paper-photo', t('document.pick_photo'), waiting, () => void onPick(picker.pickPhoto))}
          {button('appeal-paper-file', t('document.pick_file'), waiting, () => void onPick(picker.pickFile))}
          {busy === 'paper' ? <Paragraph testID="appeal-paper-uploading">{t('document.uploading')}</Paragraph> : null}
        </YStack>
      ) : null}
      {line('paper')}

      {family.may_send_words && family.may_send_paper ? null : full}
      {family.last_sent_at === null ? null : (
        <Paragraph opacity={0.7} testID="appeal-last-sent">
          {t('appeal.last_sent', { date: formatWithdrawalDate(family.last_sent_at, locale) })}
        </Paragraph>
      )}
    </YStack>
  )
}
