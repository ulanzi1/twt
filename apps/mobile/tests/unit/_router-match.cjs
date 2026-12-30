// Run in a child `node` by `launch-route.test.ts`: expo-router's OWN route tree and URL matcher over the app's file list, and
// react-navigation's OWN stack router. A child process because vitest cannot load expo-router's ESM dependencies.
//   stdin:  { files, initialRouteName, urls }      (`files` as under `app/`, without extension)
//   stdout: { opens: { url: 'group > screen' }, launch: [root Stack at "/"], after: [root Stack after GO_BACK] }
const { readFileSync } = require('node:fs')
const { createRequire, registerHooks } = require('node:module')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const STUBBED = ['react-native', 'expo-constants', 'expo-modules-core']
const STUBS = pathToFileURL(path.join(__dirname, '_router-stubs.cjs')).href

registerHooks({
  resolve(specifier, context, next) {
    if (STUBBED.includes(specifier)) return { url: STUBS, shortCircuit: true }
    try {
      return next(specifier, context)
    } catch (error) {
      // The ESM builds import their siblings without an extension (Metro resolves that; `node` does not).
      for (const tail of ['.js', '/index.js']) {
        try {
          return next(specifier + tail, context)
        } catch {
          // the next tail
        }
      }
      throw error
    }
  },
})

const fromApp = createRequire(path.join(__dirname, '../../package.json'))
const { getMockConfig } = fromApp('expo-router/build/testing-library/mock-config')
const { getStateFromPath } = fromApp('expo-router/build/fork/getStateFromPath')
const { StackRouter } = createRequire(fromApp.resolve('expo-router/package.json'))('@react-navigation/routers')

const { files, initialRouteName, urls } = JSON.parse(readFileSync(0, 'utf8'))

const config = getMockConfig(
  Object.fromEntries(files.map((file) => [file, { default: () => null, ...(file === '_layout' && { unstable_settings: { initialRouteName } }) }])),
)

/** The app's root Stack in the state for `url` (expo-router wraps it in one `__root` route). */
const rootStack = (url) => getStateFromPath(url, config).routes[0].state

const focused = (state) => {
  const route = state.routes[state.index ?? state.routes.length - 1]
  return route.state ? [route.name, ...focused(route.state)] : [route.name]
}

const launch = rootStack('/').routes.map((route) => route.name)

/** What the root Stack holds after the launch screen steps back. */
const stepBack = () => {
  const routeNames = [...new Set([...launch, '(tabs)'])]
  const state = {
    stale: false,
    type: 'stack',
    key: 'root',
    index: launch.length - 1,
    routeNames,
    preloadedRoutes: [],
    routes: launch.map((name) => ({ key: name, name })),
  }
  const next = StackRouter({}).getStateForAction(
    state,
    { type: 'GO_BACK' },
    { routeNames, routeParamList: {}, routeGetIdList: {} },
  )
  return next.routes.map((route) => route.name)
}

process.stdout.write(
  JSON.stringify({
    opens: Object.fromEntries(urls.map((url) => [url, focused(rootStack(url)).join(' > ')])),
    launch,
    after: stepBack(),
  }),
)
