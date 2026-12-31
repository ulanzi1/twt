// <BankStatementUpload> — Sunita's daily reconciliation upload surface (Story 9.3, Task 6; AC1/AC2/AC5).
//
// The upload in <NomineeConsole>:
// pick the account, then a file → POST to /member/reconciliation/statements → render the ~5s parse-success summary OR the dignified "Hum aapke liye padh
// lenge" human fallback (a real file that needs a person). Story 7.19: any bank; Story 7.18: which of the family's two accounts,
// and what is still asked of it; a photo or a scan is told what to send; a locked file is asked for its password, in the Panel's words (`2026-12-27-683`). The render DECISIONS are the pure `upload-view.ts`
// resolver (node-tested); this component is a thin projection + the UX-DR50 save-and-resume draft.
//
// ── Grief-paced + a11y + i18n (AC5) ─────────────────────────────────────────────────────────────────
// Holds NO literal copy — every string routes through `useT('nominee-console')` (the `fursat-pressure`
// tone-gate + Hindi-first/English-parity guard cover it). Every affordance has a role/label/hint; the
// failure path is dignified (never "error"), and every answer is said aloud when it comes (Story 7.25, AC8). Save-and-resume persists a paused pick across restarts (MMKV,
// the 9.1 console-resume store); a restore that cannot complete falls to the resume-failed helpline state.
// The resume-link (SMS/email) delivery UX-DR50 also specifies is a DEFERRED forward seam — no live dispatch
// wiring exists yet ([[project_channels_no_live_dispatch_yet]]), so it is not rendered as dead UI.
//
// ⛔ The password lives in this component's memory only, until the file opens: never in the draft, an address or a log. The picked file's bytes
// wait in memory too (`lib/held-file.ts`), and are sent again with it.
//
// ── What is left behind (Story 7.25, AC9) ───────────────────────────────────────────────────────────
// The picker's copy is on the phone only as long as this page can still send it. ⛔ It is never deleted while a request reads it, also one we stopped waiting for
// or left behind: `pickedCopy` waits for the request itself. One place ends a file, `endFile`.

import { BANK_STATEMENT_MAX_BYTES, BANK_STATEMENT_PASSWORD_FIELD, BANK_STATEMENT_PASSWORD_MAX_CHARS, type NomineeConsoleAccount } from '@twt/contracts'
import { useT } from '@twt/i18n/react'
import * as DocumentPicker from 'expo-document-picker'
import { useEffect, useRef, useState } from 'react'
import { StyleSheet, View, type TextInput } from 'react-native'
import { Input, Spinner, Text, XStack, YStack } from 'tamagui'

import { CallHelplineCTA } from '../common/CallHelplineCTA'
import { WideButton } from '../common/WideButton'
import { announce } from '../../lib/announce'
import { dropRestored, fileToSend, holdFile, nextCopyName, pickedCopy, type PickedCopy } from '../../lib/held-file'
import { memberAuth } from '../../lib/member-api'
import { UPLOAD_TIMEOUT_MS, withTimeout } from '../../lib/with-timeout'
import {
  clearNomineeConsoleUploadDraft,
  loadNomineeConsoleUploadDraft,
  saveNomineeConsoleUploadDraft,
} from './console-resume'
import {
  FILE_GONE,
  STATEMENT_PICKER_TYPES,
  accountLabel,
  accountPromptKey,
  accountToSend,
  askLines,
  isAccountListOld,
  resolveUploadFailure,
  resolveUploadOutcomeView,
  resolveUploadRefusal,
  summaryCounts,
  type BankStatementUploadStage,
  type UploadFailureView,
  type UploadOutcomeView,
} from './upload-view'

const NS = { namespace: 'nominee-console' } as const
// ⛔ No Tamagui `Paragraph` and no plain `Button` on this card: they cut the tops off Hindi vowel signs at letter size 2.0 (seen on the emulator).

/** The RN file descriptor FormData accepts for a multipart upload. */
interface PickedFile {
  uri: string
  name: string
  type: string
}

/** The file this page can still send: the picker's copy, and its bytes, which outlive it. ⛔ Neither is ever written anywhere by us, but for the try itself. */
interface FileInHand {
  readonly file: PickedFile
  readonly copy: PickedCopy
  bytes: Uint8Array | null
}

export function BankStatementUpload({
  poolCanonicalIdentifier,
  accounts,
  accountsKnown,
  driveClosed,
  answeredAt,
  onAskAgain,
  onHolds,
  passwordBox,
}: {
  poolCanonicalIdentifier: string
  /** The family's accounts, and whether a statement of each is asked for. ⛔ A number goes on the screen and nowhere else. */
  accounts: readonly NomineeConsoleAccount[]
  /** `false` until the console has answered: the accounts are not known, so no file is taken yet. */
  accountsKnown: boolean
  /** The days to pay are over. */
  driveClosed: boolean
  /** When the server gave the answer that `accounts` is from. */
  answeredAt: string
  /** Ask the console again, and drop an answer that is on its way: it may be from before the file. */
  onAskAgain: () => void
  /** `true` while something here must not be taken away (Story 7.25, AC3): the file window, a file on its way, a password awaited, an answer on screen. */
  onHolds: (holds: boolean) => void
  /** The password field and its button, which the page keeps above the keyboard. */
  passwordBox?: React.RefObject<View | null>
}): React.ReactElement {
  const t = useT()
  const own = (key: string, params?: Record<string, string>): string => t(key, params, NS)
  const labelOf = (a: NomineeConsoleAccount): string => accountLabel(a, own, (rank) => t('bank.account_label', { rank }, { namespace: 'member-drive-detail' }))
  const rawDraft = loadNomineeConsoleUploadDraft(poolCanonicalIdentifier)
  // A 'corrupt' draft means something WAS paused but couldn't be restored — the resume-failed helpline
  // state, never silently treated as if she'd never started (P11).
  const draft = rawDraft === 'corrupt' ? null : rawDraft

  const [picked, setPicked] = useState<1 | 2 | null>(draft?.accountRank ?? null)
  const { ask: asksAccount, account } = accountToSend(accounts, picked)
  /** The account the file on its way, or just answered, went to: its label stays above the answer, though nothing is picked any more (Trap 11). */
  const [sentTo, setSentTo] = useState<string | null>(null)
  /**
   * What is asked of the family is hidden from the moment a file is sent until the console has answered AFTER it: ⛔ a request that the file just sent may meet.
   * On its way: `busy` hides it. Then this: the answer that was on screen when the file was in, and any other one is newer.
   */
  const [askStale, setAskStale] = useState<string | null>(null)
  const latestAnswer = useRef(answeredAt) // an upload that is on its way sees the props of when it began
  latestAnswer.current = answeredAt
  const asks = askStale === answeredAt ? [] : askLines(accounts, labelOf, own)
  const [stage, setStage] = useState<BankStatementUploadStage>(
    rawDraft === 'corrupt' ? 'resume-failed' : draft ? 'save-and-resume' : 'default',
  )
  const [outcome, setOutcome] = useState<UploadOutcomeView | null>(null)
  const [notice, setNotice] = useState<{ readonly words: string; readonly callUs: boolean } | null>(null)
  /** Counts the answers: each one is said once, also where the stage is the one it was before. */
  const [answers, setAnswers] = useState(0)
  const [picking, setPicking] = useState(false)
  const pickingNow = useRef(false) // a second tap comes before the screen is drawn again
  const inHand = useRef<FileInHand | null>(null) // a locked file waits here for its password
  const [password, setPassword] = useState('') // ⛔ never written anywhere
  const [passwordShown, setPasswordShown] = useState(false)
  const passwordRef = useRef<TextInput>(null)
  // The server knew other accounts than we did: once the question can be asked, it is the answer, ⛔ "try again later".
  const [accountRefused, setAccountRefused] = useState(false)
  const askingAgain = accountRefused && asksAccount
  const accountMissing = asksAccount && account === undefined
  const promptKey = accountPromptKey(accounts)

  /** What an answer is, as one group: on its box and aloud, the same words. */
  const spokenAnswer = (kind: 'success' | 'fallback', middle: string): string =>
    [own(`upload.${kind}.a11y`), middle, own(`upload.${kind}.${driveClosed ? 'body_closed' : 'body'}`)].join(' ')
  const spokenOutcome =
    outcome === null ? '' : outcome.kind === 'parse-success' ? spokenAnswer('success', t('upload.success.rows', summaryCounts(outcome.summary), NS)) : spokenAnswer('fallback', own(outcome.reasonCopyKey))

  // Every answer is said aloud when it comes: a screen reader would not notice that the page changed. On the password screen the field is then ready to type
  // in. ⛔ With that we KEEP the password: focus goes past those words to the field, and a person who types has agreed to them (`2026-12-27-683`).
  useEffect(() => {
    if (answers === 0) return
    if (stage === 'parse-success' || stage === 'parse-failure') announce(spokenOutcome)
    else if (stage === 'refused') announce(own('upload.refused.title'))
    // ⛔ After a refused account the question is what is said (below), ⛔ "try again later"; only when there is no question to ask is the rest said.
    else if (!askingAgain) announce(notice?.words ?? ['title', 'kept', 'never'].map((key) => own(`upload.password.${key}`)).join(' '))
    if (stage === 'password') passwordRef.current?.focus()
    // Once per answer: the words are read, not waited for (`t` is a new closure on every render).
  }, [answers])

  useEffect(() => {
    if (askingAgain) announce(t(promptKey, undefined, NS))
  }, [askingAgain])

  // A request that APPEARS while the page is open is said aloud too: a screen reader would pass it by (checklist 13 (d)). ⛔ Not what stands there when
  // the page opens, which is read as the page is. `queue`: it waits for what is being said.
  const busy = stage === 'upload-in-progress' || stage === 'parse-processing'
  const shownAsks = stage !== 'password' && stage !== 'checked' && !busy ? asks : []
  const askText = shownAsks.flatMap((a) => a.lines).join(' ')
  const saidAsk = useRef(askText)
  useEffect(() => {
    // Off the screen for a while (a file on its way, a password) is not gone: what was said once is not said again over what comes after it.
    if (askText === '' || askText === saidAsk.current) return
    saidAsk.current = askText
    announce(askText, { queue: true })
  }, [askText])

  useEffect(() => {
    if (busy) announce(own('upload.in_progress_a11y'))
  }, [busy])

  // ⛔ After every upload the console is asked again, so an ANSWER on screen counts as held too: after "the payments have been checked" the console always says
  // "no", and the page would take the words away within a second.
  const answerShown = stage === 'parse-success' || stage === 'parse-failure' || stage === 'refused' || stage === 'checked' || notice !== null
  const holds = picking || busy || stage === 'password' || answerShown
  useEffect(() => onHolds(holds), [holds])

  const open = useRef(true)
  useEffect(() => {
    open.current = true
    return () => {
      open.current = false // a request that is on its way keeps what it reads, and nothing else
      inHand.current?.copy.letGo()
      inHand.current = null
    }
  }, [])

  /** Auto-save the paused draft (UX-DR50) — a restart resumes here rather than cold. */
  function persistDraft(nextStage: BankStatementUploadStage, file: PickedFile | null): void {
    saveNomineeConsoleUploadDraft(poolCanonicalIdentifier, {
      pickedFileName: file?.name ?? null,
      pickedFileType: file?.type ?? null,
      accountRank: account?.accountRank ?? null, // ⛔ never its number
      stage: nextStage,
      savedIso: new Date().toISOString(),
    })
  }

  /** The console is asked again: the first answer newer than the one on screen NOW may ask the family for something. */
  function askConsoleAgain(): void {
    setAskStale(latestAnswer.current)
    onAskAgain()
  }

  /** Nothing can send this file again: its copy, its bytes and its password go. */
  function letGoOf(hand: FileInHand): void {
    hand.copy.letGo()
    if (inHand.current === hand) inHand.current = null
    setPassword('')
    setPasswordShown(false)
  }

  /** ⭐ The ONE place that ends a file: after a final answer, or when the family wants another one. ⛔ Nothing is left to come back to, either. */
  function endFile(hand: FileInHand): void {
    letGoOf(hand)
    clearNomineeConsoleUploadDraft(poolCanonicalIdentifier)
  }

  /** An upload that was not taken: the words, the screen, and what becomes of the file. */
  function showFailure(hand: FileInHand, failure: UploadFailureView): void {
    if (failure.final) endFile(hand)
    else {
      persistDraft('default', hand.file) // the draft stays, so a return resumes
      if (failure.stage !== 'password') letGoOf(hand) // the next file is chosen anew
    }
    // The next file's account is asked too: this one may have been filed, and the next may be the other account's (Trap 11).
    if (failure.stage === 'default') setPicked(null)
    setNotice(failure.words === null ? null : { words: own(failure.words), callUs: failure.callUs })
    setStage(failure.stage)
    setAnswers((n) => n + 1)
  }

  async function upload(hand: FileInHand, typed?: string): Promise<void> {
    setNotice(null)
    setAccountRefused(false)
    setSentTo(account === undefined ? null : labelOf(account))
    setStage('upload-in-progress')
    persistDraft('upload-in-progress', hand.file)
    const doneReading = hand.copy.startReading()
    // ⭐ Before the first request, ⛔ after its answer: the phone may delete its copy while that one is on its way.
    hand.bytes ??= await holdFile(hand.file.uri, BANK_STATEMENT_MAX_BYTES)
    const sent = fileToSend(hand.file.uri, hand.bytes, nextCopyName())
    if (sent === null) {
      doneReading()
      showFailure(hand, FILE_GONE) // ⛔ a password screen that can never send anything
      return
    }
    try {
      const form = new FormData()
      // ⚠ BEFORE the file: the server sees only the fields that come before it.
      if (typed !== undefined) form.append(BANK_STATEMENT_PASSWORD_FIELD, typed)
      // RN multipart: append the { uri, name, type } descriptor (cast — RN's FormData accepts it).
      form.append('file', { ...hand.file, uri: sent.uri } as unknown as Blob)
      setStage('parse-processing')
      const request = memberAuth.memberUploadBankStatement(form, account?.accountRank)
      // ⛔ Not after the limit below: a request we stopped waiting for is still reading the file.
      const requestEnded = (): void => {
        if (sent.restored) dropRestored(sent.uri)
        doneReading()
      }
      void request.then(requestEnded, requestEnded)
      const view = resolveUploadOutcomeView(await withTimeout(request, UPLOAD_TIMEOUT_MS))
      // Read, or for a person to read: either way the file is in. The nominee is never stranded, and there is nothing to resume.
      endFile(hand)
      setOutcome(view)
      setStage(view.kind) // 'parse-success' | 'parse-failure'
      setPicked(null) // ⛔ left picked, the second account's file would go under the first (Trap 11)
      setAnswers((n) => n + 1)
      if (open.current) askConsoleAgain()
    } catch (err) {
      const failure = resolveUploadFailure(err, typed !== undefined)
      if (failure.asksPassword) setPassword('') // the masked text would stay, and what is typed next would be added to it
      if (isAccountListOld(err)) {
        setAccountRefused(true)
        setPicked(null) // the server would not take it: it is asked again, even when the list comes back the same
      }
      showFailure(hand, failure)
      // The question then stands on screen, on the password screen too, with the accounts as they are now; and a lost answer may have been a filed one.
      if (resolveUploadRefusal(err) === null && open.current) askConsoleAgain()
    }
  }

  // The note can go while this page stands open: the upload of an earlier visit got its final answer. ⛔ Never a card with nothing to press, ⛔ nor its account left picked.
  const noteGone = stage === 'save-and-resume' && !draft
  useEffect(() => {
    if (!noteGone) return
    setPicked(null)
    setStage('default')
  }, [noteGone])

  async function pickAndUpload(): Promise<void> {
    if (pickingNow.current) return
    pickingNow.current = true
    setPicking(true)
    setAccountRefused(false) // whatever this says next is new
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: STATEMENT_PICKER_TYPES,
        copyToCacheDirectory: true,
      })
      const a = res.canceled ? undefined : res.assets[0]
      if (!a) return
      if (!open.current) {
        dropRestored(a.uri) // the page closed under the file window: nobody will send this copy
        return
      }
      inHand.current?.copy.letGo()
      // No extension is fabricated when the OS omits a name — the server decides what the file is from its bytes, never the
      // client-supplied filename (P9: a hardcoded .csv would misrepresent the pick in the "resume this upload?" draft).
      const hand: FileInHand = { file: { uri: a.uri, name: a.name ?? `statement-${Date.now()}`, type: a.mimeType ?? 'application/octet-stream' }, copy: pickedCopy(a.uri), bytes: null }
      inHand.current = hand
      void upload(hand)
    } catch {
      // A picker-level failure (permissions, OS cancellation) — dignified, never a silent stuck screen.
      const words = own('upload.error.generic')
      setNotice({ words, callUs: false })
      if (open.current) announce(words)
    } finally {
      pickingNow.current = false
      setPicking(false)
    }
  }

  /** The password screen's own button, and the keyboard's key. */
  function sendWithPassword(): void {
    if (inHand.current !== null && password !== '' && !accountMissing) void upload(inHand.current, password)
  }

  // Each account is a choice of its own, always with its bank's name and its number (AC8).
  const accountQuestion = asksAccount ? (
    <>
      <Text fontFamily="$body" fontSize="$3" color="$color" accessibilityRole="header">
        {t(promptKey, undefined, NS)}
      </Text>
      <XStack gap="$2" flexWrap="wrap">
        {accounts.map((a) => (
          <WideButton
            key={a.accountRank}
            label={labelOf(a)}
            size="$3"
            maxW="100%"
            chromeless={picked !== a.accountRank}
            // Without a line around it an account that is not picked reads as text, not as something to press (seen on the emulator).
            borderWidth={1}
            borderColor={picked === a.accountRank ? '$color' : '$borderColor'}
            testID={`statement-account-${a.accountRank}`}
            accessibilityLabel={labelOf(a)}
            accessibilityState={{ selected: picked === a.accountRank }}
            onPress={() => setPicked(a.accountRank)}
          />
        ))}
      </XStack>
    </>
  ) : null

  /** Which account the file goes to, or went to. A label only: no sentence (AC8). On the password screen the question, when it stands there, marks the picked one. */
  const sentToLabel =
    sentTo !== null && (busy || (stage === 'password' && !asksAccount) || stage === 'parse-success' || stage === 'parse-failure') ? (
      <Text fontFamily="$body" fontSize="$3" color="$color" fontWeight="600" testID="statement-sent-to">
        {sentTo}
      </Text>
    ) : null

  /** The question and the file button. ⭐ Below an answer too: from the first day both accounts' files can be sent one after the other (`2026-12-31-746`, F24). */
  const chooser = (
    <YStack gap="$2" testID="statement-chooser">
      {accountQuestion}
      <WideButton
        label={t('upload.choose_file', undefined, NS)}
        size="$4"
        disabled={!accountsKnown || accountMissing}
        accessibilityLabel={t('upload.choose_file_a11y', undefined, NS)}
        accessibilityState={{ disabled: !accountsKnown || accountMissing }}
        onPress={() => void pickAndUpload()}
      />
    </YStack>
  )

  return (
    <YStack
      px="$5"
      py="$4"
      gap="$3"
      borderWidth={StyleSheet.hairlineWidth}
      borderColor="$borderColor"
      rounded="$4"
      bg="$background"
      accessible={false}
    >
      <Text fontFamily="$body" fontSize="$5" color="$color" accessibilityRole="header">
        {t('upload.title', undefined, NS)}
      </Text>
      {/* It stands until the drive is Verified (`2026-12-31-762`, Q1): ⛔ not above "we do not need another statement". */}
      {stage !== 'checked' ? (
        <Text fontFamily="$body" fontSize="$3" color="$colorPress">
          {t('upload.intro', undefined, NS)}
        </Text>
      ) : null}

      {/* Save-and-resume (UX-DR50): a paused draft was noted, but raw file bytes are never persisted
          client-side, so there is nothing to actually continue from — one honest "start again" action
          (P16; a "continue sharing" choice that behaved identically was a false choice, removed). The
          resume-link (SMS/email) affordance from UX-DR50 has no real dispatch wired yet — deferred
          (P17, [[project_channels_no_live_dispatch_yet]]) rather than shipped as dead UI. */}
      {stage === 'save-and-resume' && draft ? (
        <YStack gap="$2">
          <Text fontFamily="$body" fontSize="$3" color="$colorPress">
            {t('upload.resume.prompt', undefined, NS)}
          </Text>
          <WideButton
            label={t('upload.resume.discard', undefined, NS)}
            size="$3"
            accessibilityLabel={t('upload.resume.discard', undefined, NS)}
            onPress={() => {
              clearNomineeConsoleUploadDraft(poolCanonicalIdentifier)
              setPicked(null) // the draft's account goes with it
              setStage('default')
            }}
          />
        </YStack>
      ) : null}

      {/* What is asked of the family (F2, F3, F6; RULED `2026-12-31-746`). ⛔ Never why: not that a payment is unconfirmed, nor whose. */}
      {shownAsks.map(({ accountRank, lines }) => (
        <YStack key={accountRank} gap="$1" testID={`statement-ask-${accountRank}`}>
          {lines.map((line) => (
            <Text key={line} fontFamily="$body" fontSize="$3" color="$color">
              {line}
            </Text>
          ))}
        </YStack>
      ))}

      {sentToLabel}

      {/* The account chooser + file picker (default state). */}
      {stage === 'default' ? chooser : null}

      {/* A photo, a scan, or no statement at all (`2026-12-27-683` Q1): what to send, how to get it, and that we help. */}
      {stage === 'refused' ? (
        <YStack gap="$2" testID="statement-refused">
          <Text fontFamily="$body" fontSize="$4" color="$color" accessibilityRole="header">
            {t('upload.refused.title', undefined, NS)}
          </Text>
          <Text fontFamily="$body" fontSize="$3" color="$colorPress">
            {t('upload.refused.body', undefined, NS)}
          </Text>
          <Text fontFamily="$body" fontSize="$3" color="$colorPress">
            {t('upload.refused.paper', undefined, NS)}
          </Text>
          <WideButton
            label={t('upload.choose_file', undefined, NS)}
            size="$4"
            testID="statement-refused-again"
            accessibilityLabel={t('upload.choose_file_a11y', undefined, NS)}
            // ⭐ Straight to the file window, and the words stay if nothing is chosen. With two accounts the question goes first: this file may be the other's.
            onPress={() => {
              setNotice(null)
              if (asksAccount) {
                setPicked(null) // ⛔ preselected, the other account's file would go under this one
                setStage('default')
              } else void pickAndUpload()
            }}
          />
          <CallHelplineCTA />
        </YStack>
      ) : null}

      {/* The drive takes no statement any more (`2026-12-31-762` Q2, text 2). ⛔ No file button: there is nothing left to send. */}
      {stage === 'checked' && notice ? (
        <Text fontFamily="$body" fontSize="$4" color="$color" accessibilityRole="text" testID="statement-checked">
          {notice.words}
        </Text>
      ) : null}

      {/* A locked file (`2026-12-27-683` Q2). ⛔ No tick box: the screen says that the password is kept, and when it goes. */}
      {stage === 'password' ? (
        <YStack gap="$2" testID="statement-password">
          <Text fontFamily="$body" fontSize="$4" color="$color" accessibilityRole="header">
            {t('upload.password.title', undefined, NS)}
          </Text>
          <Text fontFamily="$body" fontSize="$3" color="$colorPress">
            {t('upload.password.ask', undefined, NS)}
          </Text>
          <Text fontFamily="$body" fontSize="$3" color="$colorPress">
            {t('upload.password.kept', undefined, NS)}
          </Text>
          <Text fontFamily="$body" fontSize="$3" color="$colorPress">
            {t('upload.password.never', undefined, NS)}
          </Text>
          {accountQuestion}
          {/* Above the field: the keyboard hides what stands below it. */}
          {notice && !askingAgain ? (
            <Text fontFamily="$body" fontSize="$3" color="$color" fontWeight="600" accessibilityRole="text" testID="statement-password-notice">
              {notice.words}
            </Text>
          ) : null}
          <View ref={passwordBox} collapsable={false}>
            <XStack gap="$2" items="center">
              <Input
                ref={passwordRef as never}
                testID="statement-password-input"
                flex={1}
                size="$4"
                height="auto" // at large letter sizes a fixed height cuts the typed password in half
                minH={44}
                py="$2"
                value={password}
                onChangeText={setPassword}
                returnKeyType="done"
                onSubmitEditing={sendWithPassword} // the keyboard covers the button below
                accessibilityLabel={t('upload.password.ask', undefined, NS)}
                secureTextEntry={!passwordShown}
                maxLength={BANK_STATEMENT_PASSWORD_MAX_CHARS}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="off"
                textContentType="none"
                importantForAutofill="no"
              />
              <WideButton
                label={t(passwordShown ? 'upload.password.hide' : 'upload.password.show', undefined, NS)}
                size="$3"
                chromeless
                testID="statement-password-show"
                accessibilityLabel={t(passwordShown ? 'upload.password.hide' : 'upload.password.show', undefined, NS)}
                onPress={() => setPasswordShown((shown) => !shown)}
              />
            </XStack>
            <WideButton
              label={t('upload.password.continue', undefined, NS)}
              size="$4"
              testID="statement-password-send"
              mt="$2"
              disabled={password === '' || accountMissing}
              accessibilityLabel={t('upload.password.continue', undefined, NS)}
              accessibilityState={{ disabled: password === '' || accountMissing }}
              onPress={sendWithPassword}
            />
          </View>
          <WideButton
            label={t('upload.fallback.retry', undefined, NS)}
            size="$3"
            chromeless
            testID="statement-password-other-file"
            accessibilityLabel={t('upload.fallback.retry', undefined, NS)}
            onPress={() => {
              if (inHand.current !== null) endFile(inHand.current)
              setNotice(null)
              setPicked(null)
              setStage('default')
            }}
          />
        </YStack>
      ) : null}

      {/* On its way: a status, said aloud when it starts. ⛔ No `progressbar`: that role promises a value, and there is none. */}
      {busy ? (
        <XStack
          gap="$2"
          items="center"
          accessible
          accessibilityRole="text"
          testID="statement-busy"
          accessibilityLabel={t(
            stage === 'parse-processing' ? 'upload.processing_a11y' : 'upload.in_progress_a11y',
            undefined,
            NS,
          )}
        >
          <Spinner size="small" />
          <Text fontFamily="$body" fontSize="$3" color="$colorPress">
            {t(stage === 'parse-processing' ? 'upload.processing' : 'upload.in_progress', undefined, NS)}
          </Text>
        </XStack>
      ) : null}

      {/* Parse-success — the summary preview (server-authoritative counts). */}
      {stage === 'parse-success' && outcome?.kind === 'parse-success' ? (
        <YStack
          gap="$2"
          accessible
          accessibilityRole="summary"
          accessibilityLabel={spokenOutcome}
        >
          <Text fontFamily="$body" fontSize="$4" color="$color" accessibilityRole="header">
            {t('upload.success.title', undefined, NS)}
          </Text>
          <Text fontFamily="$body" fontSize="$3" color="$colorPress">
            {t('upload.success.rows', summaryCounts(outcome.summary), NS)}
          </Text>
          <Text fontFamily="$body" fontSize="$3" color="$colorPress">
            {t(driveClosed ? 'upload.success.body_closed' : 'upload.success.body', undefined, NS)}
          </Text>
        </YStack>
      ) : null}

      {/* Parse-failure — the dignified "Hum aapke liye padh lenge" fallback + the two AC2 paths. */}
      {stage === 'parse-failure' && outcome?.kind === 'parse-failure' ? (
        <YStack gap="$2" px="$4" py="$3" bg="$backgroundHover" rounded="$4">
          {/* ⛔ The button is not in the group: a screen reader takes a group as one thing, and the button would be out of reach. */}
          <YStack gap="$2" accessible accessibilityRole="summary" accessibilityLabel={spokenOutcome}>
            <Text fontFamily="$body" fontSize="$4" color="$color" accessibilityRole="header">
              {t('upload.fallback.title', undefined, NS)}
            </Text>
            <Text fontFamily="$body" fontSize="$3" color="$colorPress">
              {t(outcome.reasonCopyKey, undefined, NS)}
            </Text>
            <Text fontFamily="$body" fontSize="$3" color="$colorPress">
              {t(driveClosed ? 'upload.fallback.body_closed' : 'upload.fallback.body', undefined, NS)}
            </Text>
          </YStack>
          {/* Path (a): retry with a different file (no data lost — the fallback task is already raised). */}
          <WideButton
            label={t('upload.fallback.retry', undefined, NS)}
            size="$3"
            accessibilityLabel={t('upload.fallback.retry', undefined, NS)}
            onPress={() => {
              setOutcome(null)
              setPicked(null)
              setStage('default')
            }}
          />
        </YStack>
      ) : null}

      {/* Below the answer: the next file, of either account, with none picked. */}
      {stage === 'parse-success' || stage === 'parse-failure' ? chooser : null}

      {/* Resume-failed — the helpline fallback (UX-DR50). */}
      {stage === 'resume-failed' ? (
        <YStack gap="$2">
          <YStack gap="$2" accessible accessibilityRole="summary" accessibilityLabel={t('upload.resume_failed.a11y', undefined, NS)}>
            <Text fontFamily="$body" fontSize="$4" color="$color" accessibilityRole="header">
              {t('upload.resume_failed.title', undefined, NS)}
            </Text>
            <Text fontFamily="$body" fontSize="$3" color="$colorPress">
              {t('upload.resume_failed.body', undefined, NS)}
            </Text>
          </YStack>
          <CallHelplineCTA />
        </YStack>
      ) : null}

      {notice && stage !== 'password' && stage !== 'checked' && !askingAgain ? (
        <YStack gap="$2" testID="statement-notice">
          <Text fontFamily="$body" fontSize="$3" color="$colorPress" accessibilityRole="text">
            {notice.words}
          </Text>
          {notice.callUs ? <CallHelplineCTA /> : null}
        </YStack>
      ) : null}
    </YStack>
  )
}
