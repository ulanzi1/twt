// "Registrations you started" — Story 13.9 (Task 7; AC4, AC15; QE16).
//
// Each registration a worker started for someone: the name, the day it was started and the day it is deleted, which parts are filled in and which
// are still needed, the photos that are there (⛔ the ones that are not: they are optional), and what became of the one text while the person has not decided. ⛔ Anything a part holds (I5). One the person is finishing says
// only that; a stopped one shows its dates alone — its name is deleted. ⛔ An offline copy: the phone keeps nothing about these people.
// Each row is ONE labelled unit (the people page's rule) with its own button under it.

import { useEffect, useState } from 'react'

import { CheckCircle, Circle } from '@tamagui/lucide-icons-2'
import { ApiError } from '@twt/api-client'
import type { RegistrationDraftLine } from '@twt/contracts'
import { useT } from '@twt/i18n/react'
import { useRouter } from 'expo-router'
import { Paragraph, Spinner, Text, XStack, YStack } from 'tamagui'

import { FieldButton, RegistrationFrame } from '../../../../components/field-worker/RegistrationFrame'
import { useWorkerRegistrations } from '../../../../components/field-worker/useWorkerRegistrations'
import { announce } from '../../../../lib/announce'
import { useFieldWorkerT } from '../../../../lib/field-worker-i18n'
import { isOfflineFailure } from '../../../../lib/field-worker-snapshot'
import { istDay, photoLine, REGISTRATION_PHOTOS, REGISTRATION_SECTIONS, textLineKey } from '../../../../lib/worker-registration'

type T = ReturnType<typeof useFieldWorkerT>

/** What a row says, in screen order. */
export function registrationWords(line: RegistrationDraftLine, t: T): { readonly name: string | null; readonly dates: readonly string[]; readonly sections: ReadonlyArray<{ id: string; done: boolean; text: string }>; readonly status: string | null } {
  const until = istDay(line.expiresAt)
  const started = t('registrations.started_on', { date: istDay(line.startedAt) })
  if (line.state === 'stopped') return { name: null, dates: [started, t('registrations.stopped_kept', { date: until })], sections: [], status: t('registrations.stopped') }
  const textKey = textLineKey(line)
  return {
    name: line.personName,
    dates: [started, t('registrations.deleted_on', { date: until })],
    sections: [
      ...REGISTRATION_SECTIONS.map((s) => ({
        id: s as string,
        done: line.sections[s],
        text: t(line.sections[s] ? 'registration.filled' : 'registration.missing', { section: t(`registration.${s}`) }),
      })),
      // While undecided only (Story 13.9a, AC4): after Continue nothing about photos is said.
      ...(line.state === 'undecided' ? REGISTRATION_PHOTOS.filter((k) => line.sections[k]) : []).map((k) => ({ id: k as string, done: true, text: photoLine(t, line, k) })),
    ],
    status: line.state === 'accepted' ? t('registrations.accepted') : textKey === null ? null : t(textKey),
  }
}

function Row({ line, index, t, onOpen }: { readonly line: RegistrationDraftLine; readonly index: number; readonly t: T; readonly onOpen: () => void }) {
  const w = registrationWords(line, t)
  const id = `field-worker-registration-${index}`
  return (
    <YStack gap="$2" py="$3" borderBottomWidth={1} borderColor="$borderColor">
      <YStack
        gap="$2"
        accessible
        accessibilityRole="text"
        accessibilityLabel={[w.name, w.status, ...w.dates, ...w.sections.map((s) => s.text)].filter((x): x is string => x !== null).join(', ')}
        testID={id}
      >
        {w.name !== null ? (
          <Text fontSize="$6" fontWeight="600" testID={`${id}-name`}>
            {w.name}
          </Text>
        ) : null}
        {w.status !== null ? (
          <Text fontWeight="600" testID={`${id}-status`}>
            {w.status}
          </Text>
        ) : null}
        {w.dates.map((d) => (
          <Text key={d} color="$colorPress">
            {d}
          </Text>
        ))}
        {w.sections.map((s) => {
          const Icon = s.done ? CheckCircle : Circle
          return (
            <XStack key={s.id} gap="$2" items="center" testID={`${id}-${s.id}`}>
              <Icon size={18} color={s.done ? '$green11' : '$gray11'} />
              <Text shrink={1}>{s.text}</Text>
            </XStack>
          )
        })}
      </YStack>
      {line.state === 'undecided' && line.personName !== null ? (
        <FieldButton label={t('registrations.open', { name: line.personName })} onPress={onOpen} testID={`${id}-open`} />
      ) : null}
    </YStack>
  )
}

export default function FieldWorkerRegistrationsScreen() {
  const t = useFieldWorkerT()
  const tCommon = useT()
  const router = useRouter()
  const { query, lines } = useWorkerRegistrations()
  const [moreLoaded, setMoreLoaded] = useState(0)
  const [moreFailures, setMoreFailures] = useState(0)

  const loading = lines === null && query.isPending
  // The switch went off, or the Pariwar is no longer the one people join: nothing here can be used.
  const unavailable = query.error instanceof ApiError && query.error.status === 404
  const failedWords = !query.isError || unavailable || query.isFetchNextPageError ? null : isOfflineFailure(query.error) ? t('registrations.needs_network') : t('error_generic')
  const empty = lines !== null && lines.length === 0 && !unavailable

  // Keyed on the states only — ⛔ `t` (a fresh closure each render).
  useEffect(() => {
    if (loading) announce(tCommon('loading'))
  }, [loading])
  useEffect(() => {
    if (unavailable) announce(t('registrations.unavailable'))
    else if (failedWords !== null) announce(failedWords)
    else if (empty) announce(t('registrations.empty'))
  }, [unavailable, failedWords, empty])
  useEffect(() => {
    if (moreLoaded > 0) announce(t('registrations.more_loaded'))
  }, [moreLoaded])
  useEffect(() => {
    if (moreFailures > 0) announce(t('registrations.more_failed'))
  }, [moreFailures])

  function showMore(): void {
    void query.fetchNextPage({ cancelRefetch: false }).then((r) => (r.isError ? setMoreFailures((n) => n + 1) : setMoreLoaded((n) => n + 1)))
  }

  return (
    <RegistrationFrame title={t('registrations.title')} backTo="/(field-worker)/field-worker" testID="field-worker-registrations">
      {unavailable ? (
        <Paragraph testID="field-worker-registrations-unavailable">{t('registrations.unavailable')}</Paragraph>
      ) : (
        <>
          <Paragraph color="$colorPress">{t('registrations.intro')}</Paragraph>
          <FieldButton accent label={t('registrations.start')} onPress={() => router.push('/(field-worker)/field-worker/registrations/start')} testID="field-worker-registrations-start" />
          {loading ? <Spinner accessibilityLabel={tCommon('loading')} testID="field-worker-registrations-loading" /> : null}
          {failedWords !== null ? (
            <YStack gap="$3">
              <Paragraph testID="field-worker-registrations-error">{failedWords}</Paragraph>
              <FieldButton label={t('retry')} disabled={query.isFetching} onPress={() => void query.refetch()} testID="field-worker-registrations-retry" />
            </YStack>
          ) : null}
          {empty ? <Paragraph testID="field-worker-registrations-empty">{t('registrations.empty')}</Paragraph> : null}
          {(lines ?? []).map((line, i) => (
            <Row
              key={line.draftId}
              line={line}
              index={i}
              t={t}
              onOpen={() => router.push({ pathname: '/(field-worker)/field-worker/registrations/draft', params: { draftId: line.draftId } })}
            />
          ))}
          {query.isFetchNextPageError ? <Paragraph testID="field-worker-registrations-more-error">{t('registrations.more_failed')}</Paragraph> : null}
          {lines !== null && query.hasNextPage ? (
            <FieldButton label={query.isFetchNextPageError ? t('retry') : t('registrations.more')} disabled={query.isFetching} onPress={showMore} testID="field-worker-registrations-more" />
          ) : null}
        </>
      )}
    </RegistrationFrame>
  )
}
