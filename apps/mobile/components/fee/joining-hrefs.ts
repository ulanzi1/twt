// Where each step of joining opens — Story 3.18 (DL2); its own file since Story 13.9, whose screens go to the same places (⛔ an import cycle with
// the Home card). `whatsapp` is ⛔ a step the member is sent back to.

import type { MemberJoiningNextStep } from '@twt/contracts'
import type { Href } from 'expo-router'

/** Each an inline literal (typed routes reject a computed `Href`; the `wizard-steps.ts` note). */
export const FINISH_JOINING_HREFS = {
  tc: '/(signup)/tc',
  assisted: '/(signup)/assisted',
  kyc: '/(signup)/kyc',
  workplace: '/(signup)/workplace',
  designation: '/(signup)/designation',
  nominees: '/(signup)/nominees',
  medical: '/(signup)/medical',
  payment: '/(signup)/payment',
} as const satisfies Record<MemberJoiningNextStep, Href>
