// Story 11b.5c — the family memorial on the members' app drive screen, beside the dead member's name (`2026-10-31-428` item 1 +
// rider; `2026-10-31-432` R1 A; build decisions MC4 (a-app), MC6, MC8 of `2026-12-19-617`).
//
// ⭐ The SAME memorial the public page shows, in the public section's order: the heading → the photo (its description is the
// image's accessible name, else the fallback) → one paragraph per kept paragraph → the family list (a heading + one line per
// relation). The server already applied the Trust's omissions and the helpline's removals, grouped and ordered the list and
// isolated each name's direction ⇒ this file renders rows AS GIVEN (⛔ no regrouping, ⛔ no re-isolation).
// ⭐ `null` ⇒ NOTHING at all (⛔ no heading, ⛔ no "no memorial" line): a member must ⛔ not learn WHY there is none.
// ⭐ The copy is the public page's own keys (MC8 — ⛔ no new keys): `sahyog-vivran` for the heading and the photo fallback,
// `memorial` for the list.
// ⛔ No funeral frame (`-420` MV6 (b)).
//
// ⭐ THE PHOTO (MC4 (a-app)) is an AUTHENTICATED image: RN's `Image` fetches it itself, so the bearer rides `source.headers`
// (fetched with `getAccessToken()` before the image renders; a `null` token ⇒ ⛔ no photo). It is requested ONLY when the read
// returned a photo (the photo route decrypts nothing, so it can ⛔ not know the read dropped the memorial). RETRY: the address
// never changes, so a failed load is retried ONCE per mount by re-reading the token and RE-KEYING the `Image` (a fresh
// request); a second failure renders ⛔ no photo — the words and the list stay. ⛔ Never log the header or the token.
// ⭐ THE ADDRESS CARRIES THE SHOWN VERSION (`2026-12-19-617` dated note 11): `?v=<photoVersion>`. Android's image pipeline caches by
// ADDRESS whatever `Cache-Control` says, so a constant address could redraw an earlier version's photo — even one the Trust took
// back — after the photo shown changed. ⚠ The image cache still holds the bytes on the phone after sign-out (outside the persisted
// query cache's `gcTime: 0` rule) — a recorded cost.
// ⭐ The photo's 240-point box is reserved from the moment the read says a photo is shown (while the token and the image load), so
// the facts and the bank details below do ⛔ not jump; it collapses only when there will be ⛔ no photo.

import { memorialKinshipLabelKey, type MemberDriveMemorialResponse } from '@twt/contracts'
import { useT } from '@twt/i18n/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Image } from 'react-native'
import { H2, H3, Paragraph, YStack } from 'tamagui'

import { memberApiBaseUrl } from '../../lib/member-api'
import { useMemorialT } from '../../lib/memorial-i18n'
import { getAccessToken } from '../../lib/session'

const VIVRAN_NS = { namespace: 'sahyog-vivran' } as const

type FamilyMemorialValue = MemberDriveMemorialResponse['familyMemorial']

export function DriveFamilyMemorial({
  familyMemorial,
  photoVersion,
  driveToken,
}: {
  familyMemorial: FamilyMemorialValue
  photoVersion: string | null
  driveToken: string
}) {
  const t = useT()
  const tm = useMemorialT()
  if (familyMemorial === null) return null
  const { words, photo, kinship } = familyMemorial
  // The public page's rule exactly (`memorialPhotoAlt`): the test trims, the label is ⛔ not trimmed.
  const alt =
    photo === null ? '' : photo.altText.trim() !== '' ? photo.altText : t('family_memorial.photo_alt_fallback', undefined, VIVRAN_NS)

  return (
    <YStack gap="$2" pt="$2" testID="drive-family-memorial">
      <H2 accessibilityRole="header">{t('family_memorial.heading', undefined, VIVRAN_NS)}</H2>
      {photo !== null && photoVersion !== null ? (
        <DriveMemorialPhoto key={`${driveToken}:${photoVersion}`} driveToken={driveToken} photoVersion={photoVersion} alt={alt} />
      ) : null}
      {words.map((paragraph, i) => (
        <Paragraph key={i}>{paragraph}</Paragraph>
      ))}
      {kinship.length > 0 ? (
        <YStack gap="$1" testID="drive-family-memorial-list">
          <H3>{tm('kinship.heading')}</H3>
          {kinship.map((row) => (
            <Paragraph key={row.relation}>{`${tm(memorialKinshipLabelKey(row.relation, row.names.length))}: ${row.names.join(', ')}`}</Paragraph>
          ))}
        </YStack>
      ) : null}
    </YStack>
  )
}

const PHOTO_STYLE = { width: '100%', height: 240 } as const

function DriveMemorialPhoto({ driveToken, photoVersion, alt }: { driveToken: string; photoVersion: string; alt: string }) {
  // `undefined` = the token is still being read; `null` = ⛔ no token (⇒ ⛔ no photo).
  const [bearer, setBearer] = useState<string | null | undefined>(undefined)
  const [attempt, setAttempt] = useState(0)
  const [gone, setGone] = useState(false)
  const retried = useRef(false)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    void (async () => {
      try {
        const token = await getAccessToken()
        if (mounted.current) setBearer(token)
      } catch {
        if (mounted.current) setGone(true)
      }
    })()
    return () => {
      mounted.current = false
    }
  }, [])

  const handleError = useCallback(() => {
    if (retried.current) {
      setGone(true)
      return
    }
    retried.current = true
    void (async () => {
      try {
        const token = await getAccessToken()
        if (!mounted.current) return
        setBearer(token)
        setAttempt((n) => n + 1)
      } catch {
        if (mounted.current) setGone(true)
      }
    })()
  }, [])

  if (gone || bearer === null) return null
  // The reserved box while the token is read (the image itself reserves the same box while it loads).
  if (bearer === undefined) return <YStack style={PHOTO_STYLE} testID="drive-family-memorial-photo-pending" />
  const uri = `${memberApiBaseUrl}/api/v1/member/drive-detail/${encodeURIComponent(driveToken)}/memorial-photo?v=${encodeURIComponent(photoVersion)}`
  return (
    <Image
      key={attempt}
      accessible
      accessibilityRole="image"
      accessibilityLabel={alt}
      source={{ uri, headers: { Authorization: `Bearer ${bearer}` } }}
      resizeMode="contain"
      style={PHOTO_STYLE}
      onError={handleError}
    />
  )
}
