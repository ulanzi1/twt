// The family's statement page (Story 9.1) — renders <NomineeConsole>. The way in is on Home (`StatementEntry`, Story 7.25), for the account of a member whose
// drive takes statements. From anywhere else the page says that there is nothing to do here: ⛔ never a blank screen.

import { NomineeConsole } from '../../components/nominee-console/NomineeConsole'

export default function NomineeConsoleScreen() {
  return <NomineeConsole />
}
