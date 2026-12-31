// The way to the family's statement page — on Home, right below the "My Pool" card and its links (Story 7.25, AC1, DL2; the words RULED, `2026-12-31-762` Q1 A).
//
// Shown only to the account of a member whose drive is open, or closed and not yet Verified. Renders NOTHING for everybody else, while loading, and on a first
// read that fails. ⛔ No account number, ⛔ no count, ⛔ no reminder: one line that asks, and one button.
// ⛔ No Tamagui `Paragraph` and no plain `Button`: at letter size 2.0 the one cuts Hindi vowel signs, the other cuts its words to one line.

import { useT } from '@twt/i18n/react'
import { useRouter } from 'expo-router'
import { Text, YStack } from 'tamagui'

import { WideButton } from '../common/WideButton'
import { useStatementEntryQuery } from './useStatementEntryQuery'

const NS = { namespace: 'nominee-console' } as const

export function StatementEntry(): React.ReactElement | null {
  const t = useT()
  const router = useRouter()
  if (!useStatementEntryQuery()) return null
  return (
    <YStack px="$4" py="$3" gap="$2" testID="statement-entry">
      <Text fontFamily="$body" fontSize="$4" color="$color">
        {t('upload.intro', undefined, NS)}
      </Text>
      <WideButton
        label={t('upload.title', undefined, NS)}
        size="$4"
        testID="statement-entry-open"
        accessibilityRole="button"
        accessibilityLabel={t('upload.title', undefined, NS)}
        onPress={() => router.push('/(nominee)')}
      />
    </YStack>
  )
}
