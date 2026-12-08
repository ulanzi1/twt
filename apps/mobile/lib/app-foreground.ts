// The app returning to the foreground — one seam over `AppState` so the code that needs it (the worker session provider's sweep of the
// people copy — Story 13.3b, code review round 2) runs in node tests behind a mock instead of importing `react-native` there.
//
// `onActive` runs every time the app becomes `active` again (not at registration). Returns the unsubscribe.

import { AppState } from 'react-native'

export function onAppForeground(onActive: () => void): () => void {
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') onActive()
  })
  return () => sub.remove()
}
