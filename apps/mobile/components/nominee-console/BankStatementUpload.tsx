// <BankStatementUpload> — Sunita's daily reconciliation upload surface (Story 9.3, Task 6; AC1/AC2/AC5).
//
// Fills the Story 9.1 `{available:false}` upload-queue slot in <NomineeConsole> with the REAL transport:
// pick the account, then a file → POST to /member/reconciliation/statements → render the ~5s parse-success summary OR the dignified "Hum aapke liye padh
// lenge" human fallback (a real file that needs a person). Story 7.19: any bank; Story 7.18: which of the family's two accounts,
// and what is still asked of it; a photo or a scan is told what to send; a locked file is asked for its password, in the Panel's words (`2026-12-27-683`). The render DECISIONS are the pure `upload-view.ts`
// resolver (node-tested); this component is a thin projection + the UX-DR50 save-and-resume draft.
//
// ── Grief-paced + a11y + i18n (AC5) ─────────────────────────────────────────────────────────────────
// Holds NO literal copy — every string routes through `useT('nominee-console')` (the `fursat-pressure`
// tone-gate + Hindi-first/English-parity guard cover it). Every affordance has a role/label/hint; the
// failure path is dignified (never "error"). Save-and-resume persists a paused pick across restarts (MMKV,
// the 9.1 console-resume store); a restore that cannot complete falls to the resume-failed helpline state.
// The resume-link (SMS/email) delivery UX-DR50 also specifies is a DEFERRED forward seam — no live dispatch
// wiring exists yet ([[project_channels_no_live_dispatch_yet]]), so it is not rendered as dead UI.
//
// ⛔ The password lives in this component's memory only, until the file opens: never in the draft, an address or a log. The picked file's bytes
// wait in memory too (`lib/held-file.ts`), and are sent again with it.

import { BANK_STATEMENT_MAX_BYTES, BANK_STATEMENT_PASSWORD_FIELD, BANK_STATEMENT_PASSWORD_MAX_CHARS, type NomineeConsoleAccount } from '@twt/contracts'
import { useT } from '@twt/i18n/react'
import * as DocumentPicker from 'expo-document-picker'
import { useEffect, useRef, useState } from 'react'
import { StyleSheet, type TextInput } from 'react-native'
import { Button, Input, Spinner, Text, XStack, YStack } from 'tamagui'

import { CallHelplineCTA } from '../common/CallHelplineCTA'
import { announce } from '../../lib/announce'
import { dropRestored, fileToSend, holdFile } from '../../lib/held-file'
import { memberAuth } from '../../lib/member-api'
import {
  clearNomineeConsoleUploadDraft,
  loadNomineeConsoleUploadDraft,
  saveNomineeConsoleUploadDraft,
} from './console-resume'
import {
  STATEMENT_PICKER_TYPES,
  accountLabel,
  accountPromptKey,
  accountToSend,
  askLines,
  isAccountListOld,
  resolveUploadOutcomeView,
  resolveUploadRefusal,
  summaryCounts,
  uploadErrorNoticeKey,
  type BankStatementUploadStage,
  type UploadOutcomeView,
} from './upload-view'

const NS = { namespace: 'nominee-console' } as const
// ⛔ No Tamagui `Paragraph` on this card: its line height cuts the tops off Hindi vowel signs at letter size 2.0 (seen on the emulator).

/**
 * A button whose words may take two lines: a bank's name has any length, and people enlarge their letters. A Tamagui `Button` cuts a plain text
 * child to one line. One that cannot be pressed is pale: by its shape alone it looks as if it could. ⛔ Only a device shows either: the render tests mock Tamagui.
 */
function WideButton({ label, ...props }: { label: string } & Omit<React.ComponentProps<typeof Button>, 'children'>): React.ReactElement {
  return (
    <Button height="auto" minH={44} py="$2" noTextWrap opacity={props.disabled ? 0.5 : 1} {...props}>
      <Text shrink={1} text="center" fontFamily="$body" fontSize="$3" color="$color">
        {label}
      </Text>
    </Button>
  )
}

/** The RN file descriptor FormData accepts for a multipart upload. */
interface PickedFile {
  uri: string
  name: string
  type: string
}

export function BankStatementUpload({
  poolCanonicalIdentifier,
  accounts,
  accountsKnown,
  driveClosed,
  answeredAt,
  onAskAgain,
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
  const [notice, setNotice] = useState<string | null>(null)
  // A locked file waits here for its password. ⛔ Neither is ever written anywhere.
  const [lockedFile, setLockedFile] = useState<PickedFile | null>(null)
  const [password, setPassword] = useState('')
  const [passwordShown, setPasswordShown] = useState(false)
  const passwordRef = useRef<TextInput>(null)
  const heldBytes = useRef<Uint8Array | null>(null) // the phone may delete its copy at any time after the choice
  // The server knew other accounts than we did: once the question can be asked, it is the answer, ⛔ "try again later".
  const [accountRefused, setAccountRefused] = useState(false)
  const askingAgain = accountRefused && asksAccount
  const accountMissing = asksAccount && account === undefined
  const promptKey = accountPromptKey(accounts)

  // Said aloud when the screen changes under a screen reader, and the field is ready to type in. ⛔ With that we KEEP the password: focus goes
  // past those words to the field, and a person who types has agreed to them (`2026-12-27-683`).
  useEffect(() => {
    if (stage === 'refused') announce(t('upload.refused.title', undefined, NS))
    if (stage === 'password') {
      // ⛔ After a refused account the question is what is said (below), ⛔ "try again later"; only when there is no question to ask is the rest said.
      if (!askingAgain) announce(notice ?? ['title', 'kept', 'never'].map((key) => t(`upload.password.${key}`, undefined, NS)).join(' '))
      passwordRef.current?.focus()
    }
    // Once per arrival at the stage: `t` and `notice` are read, not waited for (`t` is a new closure on every render).
  }, [stage])

  useEffect(() => {
    if (askingAgain) announce(t(promptKey, undefined, NS))
  }, [askingAgain])

  // A request that APPEARS while the page is open is said aloud too: a screen reader would pass it by (checklist 13 (d)). ⛔ Not what stands there when
  // the page opens, which is read as the page is. `queue`: it waits for what is being said.
  const busy = stage === 'upload-in-progress' || stage === 'parse-processing'
  const shownAsks = stage !== 'password' && !busy ? asks : []
  const askText = shownAsks.flatMap((a) => a.lines).join(' ')
  const saidAsk = useRef(askText)
  useEffect(() => {
    // Off the screen for a while (a file on its way, a password) is not gone: what was said once is not said again over what comes after it.
    if (askText === '' || askText === saidAsk.current) return
    saidAsk.current = askText
    announce(askText, { queue: true })
  }, [askText])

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

  function forgetLockedFile(): void {
    setLockedFile(null)
    heldBytes.current = null
    setPassword('')
    setPasswordShown(false)
  }

  async function upload(file: PickedFile, typed?: string): Promise<void> {
    setNotice(null)
    setAccountRefused(false)
    setSentTo(account === undefined ? null : labelOf(account))
    setStage('upload-in-progress')
    persistDraft('upload-in-progress', file)
    // ⭐ Before the first request, ⛔ after its answer: the phone may delete its copy while that one is on its way.
    heldBytes.current ??= await holdFile(file.uri, BANK_STATEMENT_MAX_BYTES)
    const sent = fileToSend(file.uri, heldBytes.current)
    if (sent === null) {
      // Gone, and not held: only choosing it again helps. ⛔ A password screen that can never send anything.
      forgetLockedFile()
      setNotice(t('upload.error.generic', undefined, NS))
      announce(t('upload.error.generic', undefined, NS))
      setStage('default')
      return
    }
    try {
      const form = new FormData()
      // ⚠ BEFORE the file: the server sees only the fields that come before it.
      if (typed !== undefined) form.append(BANK_STATEMENT_PASSWORD_FIELD, typed)
      // RN multipart: append the { uri, name, type } descriptor (cast — RN's FormData accepts it).
      form.append('file', { ...file, uri: sent.uri } as unknown as Blob)
      setStage('parse-processing')
      const res = await memberAuth.memberUploadBankStatement(form, account?.accountRank)
      const view = resolveUploadOutcomeView(res)
      forgetLockedFile()
      setOutcome(view)
      setStage(view.kind) // 'parse-success' | 'parse-failure'
      setPicked(null) // ⛔ left picked, the second account's file would go under the first (Trap 11)
      // A resolved upload (parsed OR routed to the human fallback) ends the paused draft — the nominee is
      // never stranded, and there is nothing to resume.
      clearNomineeConsoleUploadDraft(poolCanonicalIdentifier)
      askConsoleAgain()
    } catch (err) {
      persistDraft('default', file) // the draft stays, so a return resumes
      const refusal = resolveUploadRefusal(err)
      if (refusal === 'not-a-statement') {
        forgetLockedFile()
        clearNomineeConsoleUploadDraft(poolCanonicalIdentifier) // that file is no use: nothing to come back to
        setStage('refused')
        return
      }
      if (refusal === 'password-needed' || refusal === 'password-wrong') {
        setLockedFile(file)
        setPassword('') // the masked text would stay, and what is typed next would be added to it
        setNotice(refusal === 'password-wrong' ? t('upload.password.wrong', undefined, NS) : null)
        setStage('password')
        return
      }
      if (isAccountListOld(err)) {
        setAccountRefused(true)
        setPicked(null) // the server would not take it: it is asked again, even when the list comes back the same
      }
      askConsoleAgain() // the question then stands on screen, on this stage too, with the accounts as they are now; and a lost answer may have been a filed one
      if (typed === undefined) {
        heldBytes.current = null // the next file is chosen anew
        setPicked(null) // … and so is its account: this one may have been filed, and the next file may be the other account's (Trap 11)
      }
      // Dignified failure — retry, never a hard crash/countdown. A locked file and what was typed for it stay on screen.
      setNotice(t(uploadErrorNoticeKey(err), undefined, NS))
      setStage(typed === undefined ? 'default' : 'password')
    } finally {
      if (sent.restored) dropRestored(sent.uri)
    }
  }

  async function pickAndUpload(): Promise<void> {
    let res: DocumentPicker.DocumentPickerResult
    setAccountRefused(false) // whatever this says next is new
    try {
      res = await DocumentPicker.getDocumentAsync({
        type: STATEMENT_PICKER_TYPES,
        copyToCacheDirectory: true,
      })
    } catch {
      // A picker-level failure (permissions, OS cancellation) — dignified, never a silent stuck screen.
      setNotice(t('upload.error.generic', undefined, NS))
      return
    }
    if (res.canceled || !res.assets[0]) return
    const a = res.assets[0]
    // No extension is fabricated when the OS omits a name — the server decides what the file is from its bytes, never the
    // client-supplied filename (P9: a hardcoded .csv would misrepresent the pick in the "resume this upload?" draft).
    await upload({ uri: a.uri, name: a.name ?? `statement-${Date.now()}`, type: a.mimeType ?? 'application/octet-stream' })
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
      <Text fontFamily="$body" fontSize="$3" color="$colorPress">
        {t('upload.intro', undefined, NS)}
      </Text>

      {/* Save-and-resume (UX-DR50): a paused draft was noted, but raw file bytes are never persisted
          client-side, so there is nothing to actually continue from — one honest "start again" action
          (P16; a "continue sharing" choice that behaved identically was a false choice, removed). The
          resume-link (SMS/email) affordance from UX-DR50 has no real dispatch wired yet — deferred
          (P17, [[project_channels_no_live_dispatch_yet]]) rather than shipped as dead UI. */}
      {stage === 'save-and-resume' && draft ? (
        <YStack
          gap="$2"
          accessible
          accessibilityRole="summary"
          accessibilityLabel={t('upload.resume.prompt', undefined, NS)}
        >
          <Text fontFamily="$body" fontSize="$3" color="$colorPress">
            {t('upload.resume.prompt', undefined, NS)}
          </Text>
          <Button
            size="$3"
            accessibilityLabel={t('upload.resume.discard', undefined, NS)}
            onPress={() => {
              clearNomineeConsoleUploadDraft(poolCanonicalIdentifier)
              setPicked(null) // the draft's account goes with it
              setStage('default')
            }}
          >
            {t('upload.resume.discard', undefined, NS)}
          </Button>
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

      {/* A locked file (`2026-12-27-683` Q2). ⛔ No tick box: the screen says that the password is kept, and when it goes. */}
      {stage === 'password' && lockedFile ? (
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
              {notice}
            </Text>
          ) : null}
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
              onSubmitEditing={() => password !== '' && !accountMissing && void upload(lockedFile, password)} // the keyboard covers the button below
              accessibilityLabel={t('upload.password.ask', undefined, NS)}
              secureTextEntry={!passwordShown}
              maxLength={BANK_STATEMENT_PASSWORD_MAX_CHARS}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
            />
            <Button
              size="$3"
              chromeless
              testID="statement-password-show"
              accessibilityLabel={t(passwordShown ? 'upload.password.hide' : 'upload.password.show', undefined, NS)}
              onPress={() => setPasswordShown((shown) => !shown)}
            >
              {t(passwordShown ? 'upload.password.hide' : 'upload.password.show', undefined, NS)}
            </Button>
          </XStack>
          <WideButton
            label={t('upload.password.continue', undefined, NS)}
            size="$4"
            testID="statement-password-send"
            disabled={password === '' || accountMissing}
            accessibilityLabel={t('upload.password.continue', undefined, NS)}
            accessibilityState={{ disabled: password === '' || accountMissing }}
            onPress={() => void upload(lockedFile, password)}
          />
          <WideButton
            label={t('upload.fallback.retry', undefined, NS)}
            size="$3"
            chromeless
            testID="statement-password-other-file"
            accessibilityLabel={t('upload.fallback.retry', undefined, NS)}
            onPress={() => {
              forgetLockedFile()
              setNotice(null)
              setPicked(null)
              setStage('default')
            }}
          />
        </YStack>
      ) : null}

      {/* Upload / parse in-progress — announces progress (AC5 a11y). */}
      {busy ? (
        <XStack
          gap="$2"
          items="center"
          accessible
          accessibilityRole="progressbar"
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
          accessibilityLabel={[t('upload.success.a11y', undefined, NS), t('upload.success.rows', summaryCounts(outcome.summary), NS), t(driveClosed ? 'upload.success.body_closed' : 'upload.success.body', undefined, NS)].join(' ')}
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
        <YStack
          gap="$2"
          px="$4"
          py="$3"
          bg="$backgroundHover"
          rounded="$4"
          accessible
          accessibilityRole="summary"
          accessibilityLabel={[t('upload.fallback.a11y', undefined, NS), t(outcome.reasonCopyKey, undefined, NS), t(driveClosed ? 'upload.fallback.body_closed' : 'upload.fallback.body', undefined, NS)].join(' ')}
        >
          <Text fontFamily="$body" fontSize="$4" color="$color" accessibilityRole="header">
            {t('upload.fallback.title', undefined, NS)}
          </Text>
          <Text fontFamily="$body" fontSize="$3" color="$colorPress">
            {t(outcome.reasonCopyKey, undefined, NS)}
          </Text>
          <Text fontFamily="$body" fontSize="$3" color="$colorPress">
            {t(driveClosed ? 'upload.fallback.body_closed' : 'upload.fallback.body', undefined, NS)}
          </Text>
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
        <YStack gap="$2" accessible accessibilityRole="summary" accessibilityLabel={t('upload.resume_failed.a11y', undefined, NS)}>
          <Text fontFamily="$body" fontSize="$4" color="$color" accessibilityRole="header">
            {t('upload.resume_failed.title', undefined, NS)}
          </Text>
          <Text fontFamily="$body" fontSize="$3" color="$colorPress">
            {t('upload.resume_failed.body', undefined, NS)}
          </Text>
          <CallHelplineCTA />
        </YStack>
      ) : null}

      {notice && stage !== 'password' && !askingAgain ? (
        <Text fontFamily="$body" fontSize="$3" color="$colorPress" accessibilityRole="text">
          {notice}
        </Text>
      ) : null}
    </YStack>
  )
}
