// The designation form — shared by the joining step (`app/(signup)/designation.tsx`) and Life Events → My designation
// (`app/(life-events)/designation.tsx`) (Story 3.20; AC4, AC6; `2026-12-24-633` Q2 A, Q4 B; `-632` DL2 A / DL3 A / DL4 A).
//
// One text field, FREE TEXT: the title, the question with examples, the retired hint (anyone can answer — a retired member writes
// their last post) and the purpose line (`-633` Q4 B: ONLY "The Trust uses this to confirm who you are." — ⛔ the In Memoriam
// sentence). *Continue* is enabled only by a value the app's mirror of the server rule accepts (`lib/designation.ts`); the server
// is authoritative and its refusal is worded through ONE helper, `designationErrorKey` (`lib/designation.ts` — the one file that maps
// the after-death refusal; ⛔ this file).
// A refused value is told why — one message per reason (`2026-12-25-636`, Trustee-ratified) — on leaving the field or the
// keyboard's done key, ⛔ while typing.
// ⛔ `maxLength` on the field — an over-long value is REFUSED (*Continue* stays off), never cut.
// Prefilled from `GET …/life-events/designation` when a value exists (a returning person, the Life Events change) — only while the
// field is untouched.
//
// Each save is a NEW row; a retry of the SAME text reuses its `Idempotency-Key` (the server replays, ⛔ a second row); an edit mints a
// new key.
//
// The field stays editable while a save runs, and the person can leave. An answer therefore acts ONLY while the form is mounted and the
// field still holds the text that was sent: otherwise it is dropped (⛔ navigation, ⛔ a line, ⛔ "updated" beside unsaved text) and the
// newer text waits for its own *Continue*.
//
// ── Accessibility (3.15a / 3.15b) ──────────────────────────────────────────────────────────────────────────────────────────────
// The error line is plain `Text` (`accessibilityRole="alert"`, ⛔ a live region) SENT ONCE by `announce()` each time it is SET —
// ONE effect keyed on a counter every set bumps (the `(life-events)/address.tsx` shape). Focus is KEPT on the field: the field is
// ⛔ `disabled` while saving (tamagui maps it to `editable={false}`, and on Android focus would leave it), and
// `submitBehavior="submit"` keeps it when the save is sent from the keyboard (a single-line input's default is to blur).

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ScrollView } from 'react-native'

import { Button, H2, Input, Paragraph, Spinner, Text, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import { designationErrorKey, designationProblem, normaliseDesignationText } from '../../lib/designation'
import { useDesignationT } from '../../lib/designation-i18n'
import { newIdempotencyKey } from '../../lib/idempotency-key'
import { memberAuth } from '../../lib/member-api'

export interface DesignationFormProps {
  /** The submit button's words (`continue` on the step; `continue` too in Life Events — the screen owns the choice). */
  readonly submitLabel: string
  /** Called with the value AS STORED once the save answered 200 — ⛔ if the field was edited since, or the form is gone. */
  readonly onSaved: (designation: string) => void
  /** Called on every edit of the field, and when a save starts (Life Events clears its saved line). */
  readonly onEdit?: () => void
  /** A line shown under the title (Life Events' saved line); the step passes none. */
  readonly status?: ReactNode
  /**
   * Story 13.9 — another session saves (a field worker, for the person): ⛔ a value of the member's own is read. The WORDS stay these
   * (`-633` Q4 B: the same in a worker's draft); only what a refusal of the draft itself says is the caller's.
   */
  readonly port?: DesignationPort
  /** Story 13.9 (AC9) — what a worker filled in: the SECOND choice, used only when the person's own read answers "none" and the field is untouched. */
  readonly draft?: { readonly value: string; readonly mark: ReactNode } | undefined
}

export interface DesignationPort {
  readonly save: (designation: string, idempotencyKey: string) => Promise<void>
  readonly failure: (err: unknown) => string
}

export function DesignationForm({ submitLabel, onSaved, onEdit, status, port, draft }: DesignationFormProps) {
  const t = useDesignationT()
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Bumped by EVERY set of the line, the same words included — ⛔ by a clear.
  const [errorSet, setErrorSet] = useState(0)
  const touched = useRef(false)
  // Story 13.9 — the person has ⛔ designation of their own (their read answered so); and whether the field holds the worker's text.
  const [ownIsNone, setOwnIsNone] = useState(false)
  const [fromDraft, setFromDraft] = useState(false)
  // The field's text NOW (an async answer closes over an old render's `value`), and whether the form is still on screen.
  const latest = useRef('')
  const mounted = useRef(false)
  const keyRef = useRef<{ text: string; key: string } | null>(null)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  // Prefill a returning person's value — only while the field is untouched.
  useEffect(() => {
    if (port) return undefined
    let cancelled = false
    memberAuth
      .lifeEventsDesignation()
      .then((res) => {
        if (!cancelled && res.designation === null) setOwnIsNone(true)
        if (cancelled || touched.current || res.designation === null) return
        latest.current = res.designation
        setValue(res.designation)
        // A line raised while the field was still empty no longer describes it.
        setError(null)
      })
      .catch(() => {
        // A failed read leaves the field empty — the person types it again; ⛔ an error line for a prefill.
      })
    return () => {
      cancelled = true
    }
  }, [])

  const draftValue = draft?.value
  useEffect(() => {
    if (!ownIsNone || draftValue === undefined || touched.current || latest.current !== '') return
    latest.current = draftValue
    setValue(draftValue)
    setFromDraft(true)
    setError(null)
  }, [ownIsNone, draftValue])

  // Counter-only deps (⛔ `error`, ⛔ `t`): the body reads this render's line; it runs on mount too, where `error` is null.
  useEffect(() => {
    if (error) announce(error)
  }, [errorSet])

  function showError(text: string): void {
    setError(text)
    setErrorSet((n) => n + 1)
  }

  function onChange(v: string): void {
    touched.current = true
    // What is in the field is now the person's, ⛔ the worker's (AC9).
    setFromDraft(false)
    setError(null)
    latest.current = v
    setValue(v)
    onEdit?.()
  }

  const problem = designationProblem(normaliseDesignationText(value))
  const valid = problem === null

  // `2026-12-25-636` — a refused value is told why when the person leaves the field or presses the keyboard's done key, ⛔ while typing.
  function explain(repeat: boolean): void {
    if (problem === null) return
    const text = t(`error_${problem}`)
    // Leaving the field after the done key must ⛔ speak the same line a second time.
    if (repeat || text !== error) showError(text)
  }

  async function onSubmit(): Promise<void> {
    // ⚠ Before the `busy` guard: a refused edit made while a save runs is still told why.
    if (!valid) {
      explain(true)
      return
    }
    if (busy) return
    // A retry of the SAME text reuses its key (the server replays); an edit is a new save.
    if (keyRef.current === null || keyRef.current.text !== value) keyRef.current = { text: value, key: newIdempotencyKey() }
    const current = (): boolean => mounted.current && latest.current === value
    setBusy(true)
    setError(null)
    // An earlier save's "updated" line must ⛔ stand beside this one's refusal.
    onEdit?.()
    try {
      if (port) {
        await port.save(value, keyRef.current.key)
        if (current()) onSaved(value)
        return
      }
      const res = await memberAuth.lifeEventsUpdateDesignation({ designation: value }, { idempotencyKey: keyRef.current.key })
      if (current()) onSaved(res.designation ?? value)
    } catch (e) {
      if (!current()) return
      if (port) {
        showError(port.failure(e))
        return
      }
      const { key, namespace } = designationErrorKey(e)
      showError(t(key, undefined, { namespace }))
    } finally {
      if (mounted.current) setBusy(false)
    }
  }

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <YStack gap="$4" px="$6" py="$6" bg="$background">
        <H2 accessibilityRole="header">{t('title')}</H2>
        {status ?? null}
        {fromDraft ? (draft?.mark ?? null) : null}
        <Paragraph accessibilityRole="text">{t('body')}</Paragraph>
        <Paragraph color="$colorPress" accessibilityRole="text">
          {t('retired_hint')}
        </Paragraph>
        <Paragraph color="$colorPress" fontSize="$2" accessibilityRole="text" testID="designation-purpose">
          {t('purpose')}
        </Paragraph>

        <Text accessibilityRole="text">{t('field_label')}</Text>
        <Input
          value={value}
          onChangeText={onChange}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel={t('field_label')}
          testID="designation-field"
          submitBehavior="submit"
          onBlur={() => explain(false)}
          onSubmitEditing={() => void onSubmit()}
        />

        {error ? (
          <Text fontSize="$2" color="$red10" accessibilityRole="alert" testID="designation-error">
            {error}
          </Text>
        ) : null}

        <Button
          theme="accent"
          height={56}
          disabled={busy || !valid}
          accessibilityRole="button"
          accessibilityLabel={submitLabel}
          accessibilityState={{ disabled: busy || !valid }}
          onPress={() => void onSubmit()}
          testID="designation-continue"
        >
          {busy ? <Spinner /> : submitLabel}
        </Button>
      </YStack>
    </ScrollView>
  )
}
