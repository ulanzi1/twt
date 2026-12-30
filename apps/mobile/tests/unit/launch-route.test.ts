// @vitest-environment jsdom
// The app opens on Home. A launch that no link opened starts at "/"; eleven route groups have an `index` that answers to it, and
// expo-router took `(claim)`'s. `app/index.tsx` now owns "/". The matching is expo-router's own, over the REAL files under `app/`
// (`_router-match.cjs`, a child `node`). Its bar is pinned in `top-bar-titles-render.test.ts`.
//
// ⛔ Not proven here: the native Stack and the root guard at a real launch; they need the emulator pass.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { createElement } from 'react'
import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

const router = vi.hoisted(() => ({ back: vi.fn(), replace: vi.fn(), dismissTo: vi.fn(), canGoBack: vi.fn() }))
const app = vi.hoisted(() => ({ focused: true, loading: false, workerLoading: false }))
vi.mock('expo-router', async () => {
  const { useEffect } = await import('react')
  return {
    useRouter: () => router,
    // Runs only while the screen is the one in front, as the real hook does.
    useFocusEffect: (effect: () => void) =>
      useEffect(() => {
        if (app.focused) effect()
      }, [effect]),
  }
})
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ isLoading: app.loading }) }))
vi.mock('../../lib/worker-session-context', () => ({ useWorkerSession: () => ({ isLoading: app.workerLoading }) }))

const APP = path.resolve(__dirname, '../../app')

/** Every route file under `app/`, as expo-router names it: `(claim)/index`, `_layout`. */
const walk = (dir: string, prefix = ''): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return walk(path.join(dir, e.name), `${prefix}${e.name}/`)
    return /\.tsx?$/.test(e.name) ? [prefix + e.name.replace(/\.tsx?$/, '')] : []
  })

/** The links the app uses to reach a group or a shell screen, and the screen each one opens. */
const LINKS: Record<string, string> = {
  '/(claim)': '(claim) > index',
  '/(data-export)': '(data-export) > index',
  '/(helpdesk)': '(helpdesk) > index',
  '/(life-events)': '(life-events) > index',
  '/(membership)': '(membership)/index',
  '/(memorial)': '(memorial) > index',
  '/(nominee)': '(nominee) > index',
  '/(polls)': '(polls)/index',
  '/(pool-onboarding)': '(pool-onboarding) > index',
  '/(tabs)': '(tabs) > index',
  '/(withdrawal)': '(withdrawal) > index',
  '/modal': 'modal',
  '/invite': '(invite) > invite',
  '/peer-request': '(peer-request) > peer-request',
}

// The root layout's anchor: expo-router puts it UNDER any other screen it opens, the launch screen included.
const initialRouteName = /initialRouteName: '([^']+)'/.exec(readFileSync(path.join(APP, '_layout.tsx'), 'utf8'))?.[1]

let match: { opens: Record<string, string>; launch: string[]; after: string[] }
beforeAll(() => {
  const out = execFileSync(process.execPath, [path.join(__dirname, '_router-match.cjs')], {
    input: JSON.stringify({ files: walk(APP), initialRouteName, urls: ['/', ...Object.keys(LINKS)] }),
    encoding: 'utf8',
    stdio: 'pipe',
    timeout: 30_000, // it blocks this worker, so a test's own time limit cannot end it
  })
  match = JSON.parse(out)
}, 60_000)

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  Object.assign(app, { focused: true, loading: false, workerLoading: false })
})

/** Named at run time: a missing screen then fails these legs only, and the legs above still say what "/" opens. */
const showLaunchScreen = async () => {
  const screen = '../../app/index'
  const { default: LaunchScreen } = await import(/* @vite-ignore */ screen)
  const view = render(createElement(LaunchScreen))
  return { again: () => view.rerender(createElement(LaunchScreen)) }
}
const moves = () => ({ back: router.back.mock.calls.length, replace: router.replace.mock.calls, dismissTo: router.dismissTo.mock.calls.length })

describe('the launch path "/"', () => {
  it('⭐⭐ opens the root `index`, ⛔ a group’s own', () => {
    expect(match.opens['/']).toBe('index')
  })

  it('⭐ every group with an `index` is in the table below', () => {
    const groups = readdirSync(APP).filter((name) => name.startsWith('(') && existsSync(path.join(APP, name, 'index.tsx')))
    expect(groups.map((name) => `/${name}`).sort()).toEqual(Object.keys(LINKS).filter((url) => url.startsWith('/(')).sort())
  })

  it.each(Object.entries(LINKS))('the link %s still opens %s', (url, screen) => {
    expect(match.opens[url]).toBe(screen)
  })

  it('⭐⭐ the root `index` steps back once: ⛔ replace, ⛔ dismissTo', async () => {
    router.canGoBack.mockReturnValue(true)
    await showLaunchScreen()
    expect(moves()).toEqual({ back: 1, replace: [], dismissTo: 0 })
  })

  it('with nothing under it, it goes to the tabs', async () => {
    router.canGoBack.mockReturnValue(false)
    await showLaunchScreen()
    expect(moves()).toEqual({ back: 0, replace: [['/(tabs)']], dismissTo: 0 })
  })

  it.each(['loading', 'workerLoading'] as const)('⭐⭐ it waits while a session is still being read (%s), then leaves', async (which) => {
    router.canGoBack.mockReturnValue(true)
    app[which] = true
    const screen = await showLaunchScreen()
    expect(moves()).toEqual({ back: 0, replace: [], dismissTo: 0 })
    app[which] = false
    screen.again()
    expect(moves()).toEqual({ back: 1, replace: [], dismissTo: 0 })
  })

  it('⛔ covered by another screen, it moves nothing', async () => {
    router.canGoBack.mockReturnValue(true)
    app.focused = false
    await showLaunchScreen()
    expect(moves()).toEqual({ back: 0, replace: [], dismissTo: 0 })
  })

  it('⭐ that step leaves ONE Home: at launch `(tabs)` is already under it', () => {
    expect(initialRouteName).toBe('(tabs)')
    expect(match.launch).toEqual(['(tabs)', 'index'])
    expect(match.after).toEqual(['(tabs)']) // react-navigation's own GO_BACK
  })
})
