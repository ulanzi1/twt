// Life Events → MY DESIGNATION (Story 3.20, Task 6; AC6; `2026-12-24-632` DL4 A; `2026-12-24-633` Q4 B words). The member changes
// their designation — a promotion, a correction (the right to correct). The SAME form as the joining step
// (`components/designation/DesignationForm.tsx`), prefilled with the current value; each save is a NEW row (the history is kept).
//
// Saved ⇒ the screen STAYS and shows *"Your designation has been updated."* (`life_events.saved`), spoken once per save — the
// workplace screen's precedent (`(life-events)/posting.tsx`); the header's back returns to the panel. An edit after a save clears
// the line. A claim filed for the member's death refuses the change (409 `life_events.death_reported`, `-424` Q2 (b) A) — the form
// words it through `designationErrorKey` (`lib/designation.ts`), the one file that maps that refusal.

import { useState } from 'react'
import { Stack } from 'expo-router'

import { AnnouncedText } from '../../components/peer-request/announce'
import { DesignationForm } from '../../components/designation/DesignationForm'
import { useDesignationT } from '../../lib/designation-i18n'

export default function LifeEventsDesignationScreen() {
  const t = useDesignationT()
  // Bumped by every save — the line REMOUNTS, so a second save is spoken again (the same words); 0 = not saved / edited since.
  const [savedCount, setSavedCount] = useState(0)
  const [showSaved, setShowSaved] = useState(false)
  return (
    <>
      <Stack.Screen options={{ title: t('life_events.row') }} />
      <DesignationForm
        submitLabel={t('continue')}
        onSaved={() => {
          setSavedCount((n) => n + 1)
          setShowSaved(true)
        }}
        onEdit={() => setShowSaved(false)}
        status={showSaved ? <AnnouncedText key={savedCount} text={t('life_events.saved')} testID="designation-saved" /> : null}
      />
    </>
  )
}
