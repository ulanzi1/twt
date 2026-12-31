// Story 5.15, `2026-12-31-772` item 3 — Firebase makes no address by itself: the manifest says so.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const { turnAutoInitOff } = createRequire(import.meta.url)('../../plugins/with-push-auto-init-off.js') as {
  turnAutoInitOff: (manifest: unknown) => { manifest: { application: { 'meta-data'?: { $: Record<string, string> }[] }[] } }
}

it('⭐ one entry on the main application, also when run twice', () => {
  const bare = { manifest: { application: [{ $: { 'android:name': '.MainApplication' } }] } }
  const out = turnAutoInitOff(turnAutoInitOff(bare))
  expect(out.manifest.application[0]!['meta-data']).toEqual([{ $: { 'android:name': 'firebase_messaging_auto_init_enabled', 'android:value': 'false' } }])
})

it('⭐ the server names the app\'s own channel: without it a notice in front goes to the library\'s "Miscellaneous"', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf-8')
  const channel = /PUSH_CHANNEL = '([^']+)'/.exec(read('lib/push-registration.ts'))?.[1]
  expect(channel).toBeDefined()
  expect(read('../../packages/channels/src/providers/fcm.ts')).toContain(`channelId: '${channel!}'`)
})
