// Can this build receive app notifications at all? — Story 5.15 (AC 17; `2026-12-31-749` DL1).
//
// Android only, and only a build that was given the Firebase file (`GOOGLE_SERVICES_JSON`, `app.config.ts`). ⛔ No iPhone: the library gives Apple's
// own address there, which our server cannot use (row 5-17). Everything else asks THIS file, so a test replaces one module.

import Constants from 'expo-constants'
import { Platform } from 'react-native'

export const pushAvailable = (): boolean => Platform.OS === 'android' && Constants.expoConfig?.extra?.pushAndroid === true
