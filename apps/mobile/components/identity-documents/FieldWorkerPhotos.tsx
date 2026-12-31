// The photos a field worker took, seen by the person before the Trust keeps any of them as theirs — Story 13.9a (Task 8; AC6, AC9, AC12; P2).
//
// Every photo offered, each named, with its own "take it again"; ONE "Use" for all, enabled only when every one of them has really been DRAWN on this screen.
// One that does not arrive, or does not draw, says so and offers "Try again".
// ⭐ NOTHING STAYS ON THE PHONE. A photo is fetched into the flow's own cache folder, a new path for every try, tracked before the fetch starts; it is deleted
// when the fetch fails, when we stop waiting for it, when it finishes after the step has gone (it cannot be stopped, and a dropped line leaves a part of the
// file), and when the step goes. ⛔ The link given to `<Image>`: Android would keep the picture in its image cache. ⛔ A photo, link or list kept anywhere else.
// The flow decides what is offered, from the server's answer; this only shows it.

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Image, ScrollView } from 'react-native'

import { ApiError } from '@twt/api-client'
import type { IdentityDocumentKind } from '@twt/contracts'
import { useT } from '@twt/i18n/react'
import { usePreventScreenCapture } from 'expo-screen-capture'
import { H2, Paragraph, Spinner, Text, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import { memberPhotoScope, onUploadsChanged, uploadIsOut } from '../../lib/unsettled-uploads'
import { CALL_TIMEOUT_MS, UPLOAD_TIMEOUT_MS, withTimeout } from '../../lib/with-timeout'
import { BigButton } from './BigButton'
import { deleteCapture, fetchIntoFlow, newFetchedFileUri } from './capture-files'
import { ERROR_COLOR } from './colors'

/** ⚠ An explicit height: `flex: 1` inside a scroll view is zero high, Android then never loads the picture and "Use" stays disabled for ever. */
const PHOTO_HEIGHT = 300

type Shown = { readonly at: 'loading' } | { readonly at: 'drawing' | 'drawn'; readonly uri: string } | { readonly at: 'failed' }

export interface FieldWorkerPhotosProps {
  readonly kinds: readonly IdentityDocumentKind[]
  /** A 300-second link to one of them. */
  readonly link: (kind: IdentityDocumentKind) => Promise<{ readonly url: string }>
  /** Make them the person's own. False: the server says they were not saved. */
  readonly onUse: (kinds: readonly IdentityDocumentKind[]) => Promise<boolean>
  readonly onRetake: (kind: IdentityDocumentKind) => void
  /** The server no longer offers one of these: the flow asks it again. */
  readonly onStale: () => void
  /** Without the on-device check the person cannot take an Aadhaar photo here; the worker's stays usable (AC6). */
  readonly canRetakeAadhaar: boolean
  readonly onUseTypedRoute?: () => void
}

export function FieldWorkerPhotos({ kinds, link, onUse, onRetake, onStale, canRetakeAadhaar, onUseTypedRoute }: FieldWorkerPhotosProps) {
  const t = useT()
  usePreventScreenCapture('field-worker-photos')
  const [photos, setPhotos] = useState<Partial<Record<IdentityDocumentKind, Shown>>>({})
  const [saving, setSaving] = useState(false)
  const [notSaved, setNotSaved] = useState(0)
  const files = useRef(new Set<string>())
  const alive = useRef(true)
  const pressed = useRef(false)

  const drop = (uri: string): void => {
    deleteCapture(uri)
    files.current.delete(uri)
  }
  const show = (kind: IdentityDocumentKind, shown: Shown): void => {
    if (alive.current) setPhotos((p) => ({ ...p, [kind]: shown }))
  }
  function failed(kind: IdentityDocumentKind): void {
    if (!alive.current) return
    show(kind, { at: 'failed' })
    announce(`${t(`started_for_you.photo_${kind}`)}. ${t('kyc_documents.worker_photos_not_shown')}`)
  }

  async function fetchPhoto(kind: IdentityDocumentKind): Promise<void> {
    show(kind, { at: 'loading' })
    let uri: string | null = null
    try {
      // A new link for every try: the last one may have run out.
      const { url } = await withTimeout(link(kind), CALL_TIMEOUT_MS)
      if (!alive.current) return
      const target = newFetchedFileUri()
      uri = target
      files.current.add(target)
      let waiting = true
      const fetching = fetchIntoFlow(url, target)
      // It goes on after we stop waiting for it, or after the step has gone: whatever it leaves is deleted when it ends.
      const ended = (): void => {
        if (!waiting || !alive.current) deleteCapture(target)
      }
      fetching.then(ended, ended)
      try {
        await withTimeout(fetching, UPLOAD_TIMEOUT_MS)
      } finally {
        waiting = false
      }
      if (alive.current) show(kind, { at: 'drawing', uri: target })
      else drop(target)
    } catch (e) {
      if (uri !== null) drop(uri)
      failed(kind)
      // Used, replaced or deleted meanwhile, or the consent is no longer there: "Try again" could never mend it.
      if (alive.current && e instanceof ApiError && (e.status === 404 || e.status === 409)) onStale()
    }
  }

  const wanted = kinds.join(' ')
  useEffect(() => {
    // ONE announcement: a second one at the same moment cuts the first.
    announce(`${t('kyc_documents.worker_photos_title')}. ${t('kyc_documents.worker_photos_intro')} ${t('loading')}${ownOut() ? ` ${t('kyc_documents.review_busy')}` : ''}`)
    // deps: once on arrival
  }, [])
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      for (const f of files.current) deleteCapture(f)
      files.current.clear()
    }
  }, [])
  useEffect(() => {
    for (const kind of kinds) if (photos[kind] === undefined) void fetchPhoto(kind)
    // deps: what is offered — ⛔ `photos`: each is fetched once here, and again only by "Try again"
  }, [wanted])

  const all = kinds.every((k) => photos[k]?.at === 'drawn')
  // A photo of the person's own still being sent for one of these would land AFTER "Use" and replace it (`-732`, dated line): "Use" waits for it.
  const ownOut = (): boolean => kinds.some((k) => uploadIsOut(memberPhotoScope(k)))
  const sendingOwn = useSyncExternalStore(onUploadsChanged, ownOut, ownOut)
  const waited = useRef(sendingOwn)
  useEffect(() => {
    // On arrival the one announcement above says it; here only a change.
    if (sendingOwn === waited.current) return
    waited.current = sendingOwn
    announce(t(sendingOwn ? 'kyc_documents.review_busy' : 'kyc_documents.worker_photos_use'))
    // deps: each change — ⛔ `t`
  }, [sendingOwn])

  async function press(): Promise<void> {
    if (pressed.current || !all || ownOut()) return
    pressed.current = true
    setSaving(true)
    announce(t('kyc_documents.worker_photos_saving'))
    try {
      if (!(await onUse(kinds)) && alive.current) {
        setNotSaved((n) => n + 1)
        announce(t('kyc_documents.worker_photos_not_saved'))
      }
    } finally {
      pressed.current = false
      if (alive.current) setSaving(false)
    }
  }

  return (
    <ScrollView style={{ flex: 1 }}>
      <YStack gap="$4" px="$6" py="$6" bg="$background" testID="field-worker-photos">
        <H2 accessibilityRole="header" fontSize="$7" lineHeight="$9">
          {t('kyc_documents.worker_photos_title')}
        </H2>
        <Paragraph>{t('kyc_documents.worker_photos_intro')}</Paragraph>
        {kinds.map((kind) => {
          const photo = photos[kind] ?? { at: 'loading' }
          const name = t(`started_for_you.photo_${kind}`)
          return (
            <YStack key={kind} gap="$2" testID={`field-worker-photo-${kind}`}>
              <Text fontWeight="600">{name}</Text>
              {photo.at === 'loading' ? <Spinner accessibilityLabel={t('loading')} testID={`field-worker-photo-${kind}-loading`} /> : null}
              {photo.at === 'drawing' || photo.at === 'drawn' ? (
                <Image
                  source={{ uri: photo.uri }}
                  style={{ width: '100%', height: PHOTO_HEIGHT }}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                  accessible
                  accessibilityRole="image"
                  accessibilityLabel={name}
                  onLoad={() => show(kind, { at: 'drawn', uri: photo.uri })}
                  onError={() => {
                    drop(photo.uri)
                    failed(kind)
                  }}
                />
              ) : null}
              {photo.at === 'failed' ? (
                <>
                  <Text color={ERROR_COLOR} accessibilityRole="alert">
                    {t('kyc_documents.worker_photos_not_shown')}
                  </Text>
                  <BigButton
                    solid
                    label={t('started_for_you.retry')}
                    disabled={saving}
                    onPress={() => {
                      announce(t('loading'))
                      void fetchPhoto(kind)
                    }}
                    testID={`field-worker-photo-${kind}-again`}
                  />
                </>
              ) : null}
              {kind === 'aadhaar_masked' && !canRetakeAadhaar ? (
                <Paragraph testID="field-worker-photo-no-aadhaar">{t('kyc_documents.worker_photos_no_aadhaar')}</Paragraph>
              ) : (
                <BigButton solid label={t(`kyc_documents.worker_photos_retake_${kind}`)} disabled={saving} onPress={() => onRetake(kind)} testID={`field-worker-photo-${kind}-retake`} />
              )}
            </YStack>
          )
        })}
        {notSaved > 0 && !saving ? (
          <Text key={notSaved} color={ERROR_COLOR} accessibilityRole="alert" testID="field-worker-photos-not-saved">
            {t('kyc_documents.worker_photos_not_saved')}
          </Text>
        ) : null}
        {saving ? <Text>{t('kyc_documents.worker_photos_saving')}</Text> : null}
        <BigButton
          accent
          label={t(sendingOwn ? 'kyc_documents.review_busy' : 'kyc_documents.worker_photos_use')}
          disabled={!all || saving || sendingOwn}
          onPress={() => void press()}
          testID="field-worker-photos-use"
        />
        {onUseTypedRoute !== undefined ? (
          <BigButton label={t('kyc_documents.consent_alternative_link')} disabled={saving} onPress={onUseTypedRoute} testID="field-worker-photos-alternative" />
        ) : null}
      </YStack>
    </ScrollView>
  )
}
