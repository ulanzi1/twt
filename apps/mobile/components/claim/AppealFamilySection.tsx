// The two boxes on the family's appeal card, for as long as its review is open: why it asks, and a paper (Story 6.43, Tasks 4.1 to 4.4; AC1, AC2; DL1, DL3 to DL5;
// Trustee-ratified `2026-12-28-699` items 3 and 4). Nothing here is required: leaving both empty changes nothing.
//
// · Drawn by <AppealStatusSection>, only where the server's `family` is ⛔ null: ⛔ before a review, ⛔ after it, ⛔ while a won review is only being looked at again.
// · ONE thing per press, ONE press at a time (an in-flight ref — `disabled` lags a render). Its own state: a re-read of the card ⛔ empties a half-written text.
// · ⭐ The id is made when a text is first SENT and kept until it is confirmed, so the same press after a lost answer is saved once; another text is another id.
// · A press whose answer never came is an UNKNOWN outcome: the SAME id (and file) goes ONCE more, and only the server's own answer says "received" — it answers with
//   the first result if it arrived and saves it if it did not (code review, BigDev 2026-12-30). ⛔ Guessed from the card's date: that date is the last one READ, and
//   words and papers share it, so it said "received" of words that never came, and cleared them. Else `appeal.add_failed`, and the text STAYS in the box.
// · A review that ended meanwhile: the card is read again and shows the outcome, ⛔ an error line.
// · ⛔ The words or the paper are ever shown back (DL5: a shared phone) or announced, and ⛔ kept by the query cache (`meta.persist: false`, `gcTime: 0`). The words
//   are ⛔ written to disk. A paper is in the app's cache as the picker's own copy and, where the phone emptied that before a send, as a copy written back and
//   deleted after it; an app killed mid-send leaves it there (`6.43-D5`).

import { useRef, useState } from 'react'

import { useMutation } from '@tanstack/react-query'
import { ApiError } from '@twt/api-client'
import { APPEAL_PAPER_MAX_BYTES, APPEAL_WORDS_MAX_CHARS, type MemberAppealFamily, appealWordsLength, isMemorialTextBlank } from '@twt/contracts'
import { useLocale } from '@twt/i18n/react'
import { Button, Paragraph, Text, TextArea, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import { claimApi } from '../../lib/claim-api'
import { useClaimT } from '../../lib/claim-i18n'
import { dropRestored, fileToSend, holdFile } from '../../lib/held-file'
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

/** Statuses a proxy answers with on its own when it has no good answer from behind it; 520, 522 and 524 are Cloudflare's. */
const GATEWAY_GAVE_UP: readonly number[] = [408, 502, 503, 504, 520, 522, 524]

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
  const opening = useRef(false)
  /** The text last sent and its id, until it is confirmed. */
  const unconfirmed = useRef<{ text: string; id: string } | null>(null)
  /** …and the file. The same file picked again after a press that failed keeps its id, where the phone states its size; the camera makes another file every time. */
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

  /** The card again; a box that has just filled says so (the line that takes its place is ⛔ a live region). */
  async function readAgain(box: Box): Promise<MemberAppealFamily | null | undefined> {
    const fresh = await reread()
    const open = (f: MemberAppealFamily): boolean => (box === 'words' ? f.may_send_words : f.may_send_paper)
    // Queued: on iOS a second announcement would cut off "received".
    if (fresh !== null && fresh !== undefined && open(family) && !open(fresh)) announce(t('appeal.add_full'), { queue: true })
    return fresh
  }

  /** One press, from its start to the one line it ends in. `send` rejects ⇒ what became of it is decided here. */
  async function press(box: Box, received: OutcomeKey, send: () => Promise<unknown>): Promise<boolean> {
    if (inFlight.current) return false
    inFlight.current = true
    setBusy(box)
    setOutcome(null)
    try {
      try {
        await send()
      } catch (err) {
        // An answer is the server's own "no". ⛔ A gateway that gave up (`GATEWAY_GAVE_UP`, with ⛔ code of ours): the request may still be running.
        if (err instanceof ApiError && !(GATEWAY_GAVE_UP.includes(err.status) && err.code === `http.${err.status}`)) throw err
        await send() // ⛔ no answer: the same id once more, and the server says what is so
      }
      say(box, received)
      await readAgain(box) // the date under the boxes, and whether there is room for more
      return true
    } catch (err) {
      const fresh = await readAgain(box)
      if (fresh === null) return false // the review ended: the card itself says what came of it
      // No room left: the box is gone after the re-read, and `appeal.add_full` stands in its place (`readAgain` has said it).
      if (err instanceof ApiError && err.code === 'appeal.family_full' && fresh !== undefined) return false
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
    // A ref: `picker.picking` is state, and lags a fast second tap, which would open a second picker and report it broken.
    if (inFlight.current || opening.current) return
    opening.current = true
    const pick = await open().finally(() => {
      opening.current = false
    })
    if (pick.kind === 'denied') say('paper', 'document.permission_needed')
    if (pick.kind === 'failed') say('paper', 'appeal.add_failed')
    if (pick.kind !== 'picked') return
    // ⛔ Ten megabytes sent to be refused, on a slow phone ending as "please try again", which could never help.
    if (typeof pick.size === 'number' && pick.size > APPEAL_PAPER_MAX_BYTES) return say('paper', 'appeal.paper_too_large')
    // The name alone is ⛔ the file: two scans can both be "scan.pdf". ⛔ `=== undefined`: Android says `null` where it does not know the size.
    const same = typeof pick.size !== 'number' ? null : `${pick.file.name}|${pick.file.type}|${pick.size}`
    const id = same !== null && unconfirmedFile.current?.file === same ? unconfirmedFile.current.id : newIdempotencyKey()
    unconfirmedFile.current = same === null ? null : { file: same, id }
    // ⭐ The bytes wait in memory: a nearly full phone empties the app's cache by itself, the picked copy with it, and the second send then failed ON THE
    // PHONE and never left it (seen on the emulator; 7.19's `held-file.ts`).
    let held: Promise<Uint8Array | null> | undefined
    const sendPaper = async (): Promise<unknown> => {
      held ??= holdFile(pick.file.uri, APPEAL_PAPER_MAX_BYTES)
      const at = fileToSend(pick.file.uri, await held, 'appeal-paper-to-send')
      if (at === null) throw new Error('the picked file is gone')
      announce(t('document.uploading')) // up to two minutes: heard, ⛔ only seen
      try {
        return await paper.mutateAsync({ id, file: { ...pick.file, uri: at.uri } })
      } finally {
        if (at.restored) dropRestored(at.uri) // ⛔ a copy left on a shared phone
      }
    }
    if (await press('paper', 'appeal.paper_received', sendPaper)) unconfirmedFile.current = null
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
  // The line stands in a full box's PLACE; with both full it is said once.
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
            // Over the limit, only what was added at the END is cut to fit; any other change is refused, ⛔ paid for with the end of the text.
            onChangeText={(v: string) =>
              setText((kept) => {
                if (appealWordsLength(v) <= APPEAL_WORDS_MAX_CHARS) return v
                return v.startsWith(kept) ? Array.from(v).slice(0, APPEAL_WORDS_MAX_CHARS).join('') : kept
              })
            }
            disabled={busy === 'words'}
            // The phone's own limit: it refuses the typing in a full box. It counts most emoji as two where the server counts one, so the limit is raised by the
            // difference. A paste of emoji can still stop early, and the very last place does ⛔ take one.
            maxLength={APPEAL_WORDS_MAX_CHARS + text.length - appealWordsLength(text)}
            numberOfLines={5}
            testID="appeal-words-input"
          />
          <Paragraph opacity={0.7}>
            {t('appeal.words_limit', { max: APPEAL_WORDS_MAX_CHARS })}
          </Paragraph>
          {button('appeal-words-send', t('appeal.words_send'), blank || waiting, () => void onSendWords())}
        </YStack>
      ) : (
        full
      )}
      {line('words')}

      {family.may_send_paper ? (
        <YStack gap="$2">
          <Paragraph testID="appeal-send-paper">{t('appeal.send_paper')}</Paragraph>
          {button('appeal-paper-photo', t('document.pick_photo'), waiting, () => void onPick(picker.pickPhoto))}
          {button('appeal-paper-file', t('document.pick_file'), waiting, () => void onPick(picker.pickFile))}
          {busy === 'paper' ? <Paragraph testID="appeal-paper-uploading">{t('document.uploading')}</Paragraph> : null}
        </YStack>
      ) : family.may_send_words ? (
        full
      ) : null}
      {line('paper')}

      {family.last_sent_at === null ? null : (
        <Paragraph opacity={0.7} testID="appeal-last-sent">
          {t('appeal.last_sent', { date: formatWithdrawalDate(family.last_sent_at, locale) })}
        </Paragraph>
      )}
    </YStack>
  )
}
