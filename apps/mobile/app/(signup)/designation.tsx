// Signup — YOUR DESIGNATION (Story 3.20, Task 4; AC4; `2026-12-24-626` F1, `2026-12-24-633` Q2 A / Q4 B; `-632` DL3 A). A REQUIRED step
// right AFTER `workplace` and BEFORE `nominees` that ⛔ never blocks a signup: anyone can answer it (a retired member writes their last
// post). It writes the member's first `member_designations` row (`POST /member/life-events/designation`), then goes on to `nominees`.
// ⛔ Skippable: *Continue* is enabled only by a valid answer. *"Step N of M"* counts it (`lib/wizard-steps.ts`). It is ⛔ a lock-in
// step (`evaluateLockInGate` is unchanged — the workplace precedent); the 3.18 resume rule returns a person here (AC5).
//
// ⚠ Typed routes refuse computed hrefs — the next step is the inline literal (`lib/wizard-steps.ts`'s note).

import { useRouter } from 'expo-router'

import { DesignationForm } from '../../components/designation/DesignationForm'
import { useDesignationT } from '../../lib/designation-i18n'

export default function SignupDesignationScreen() {
  const t = useDesignationT()
  const router = useRouter()
  return <DesignationForm submitLabel={t('continue')} onSaved={() => router.replace('/(signup)/nominees')} />
}
