// Story 5.15, `2026-12-31-772` item 3 — Google makes an address for this phone only when the app asks for one (DL5).
//
// Firebase otherwise makes one at every start of the app, also with nobody signed in or notifications off. `app.config.ts` names this plugin only
// where the Firebase file is set.

const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins')

const NAME = 'firebase_messaging_auto_init_enabled'

function turnAutoInitOff(manifest) {
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest)
  AndroidConfig.Manifest.addMetaDataItemToMainApplication(application, NAME, 'false')
  return manifest
}

module.exports = (config) =>
  withAndroidManifest(config, (mod) => {
    mod.modResults = turnAutoInitOff(mod.modResults)
    return mod
  })
module.exports.turnAutoInitOff = turnAutoInitOff
