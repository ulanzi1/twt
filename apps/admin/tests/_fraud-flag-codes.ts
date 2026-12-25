// Story 6.22f — the `fraud_investigation.*` codes only ONE of the two new acts can answer with. The finding form's "every code has
// words" test leaves these out, and `fraud-flag-close-and-reopen.test.tsx` holds each act's form to its own.

export const FRAUD_FLAG_CLOSE_ONLY_CODES = [
  'fraud_investigation.already_closed',
  'fraud_investigation.certificate_not_accepted',
  'fraud_investigation.inspection_not_complete',
  'fraud_investigation.closer_is_flagger',
  'fraud_investigation.closer_is_reopener',
  'fraud_investigation.district_admin_available',
  'fraud_investigation.no_longer_yours',
] as const;

export const FRAUD_FLAG_REOPEN_ONLY_CODES = [
  'fraud_investigation.not_closed_as_real',
  'fraud_investigation.already_reopened',
  'fraud_investigation.reopener_is_closer',
  'fraud_investigation.claim_not_awaiting_approval',
] as const;
