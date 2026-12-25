// packages/contracts/src/members/index.ts
//
// Member-lifecycle transport contracts barrel. Story 3.2 lands the FIRST member
// contracts here (mobile + OTP auth); later Epic-3 stories (3.3 KYC, 3.4 nominees,
// …) add siblings. Consume via the `@twt/contracts` top barrel.

export * from './auth.js';
// Story 3.6a — first-signup member-creation request (response reuses MemberFullSession from auth).
export * from './signup.js';
// Story 3.7 — lock-in home-widget read DTO (GET /member/lock-in-status; reuses MemberLifecycleStateWire).
export * from './lock-in.js';
// Story 4.7 — FR-12A member-validity payload DTO (member-self + admin reads) + the AR-65 admin
// member-search request/response DTOs (the compound read model). Mirrors the @twt/validity-service
// payload shape with plain Zod (no @twt/domain import); camelCase wire (matches lock-in.ts/auth.ts).
export * from './validity.js';
// Story 6.36a — where each member works: the posting choice (the life-events posting body) and the workplace reads.
export * from './workplace.js';
// Story 6.36b — PEOPLE WHO KNOW ME: contact matching (positions only), the named people, the requests naming the member.
export * from './known-people.js';
// Story 3.15 — "Did someone help you register?": the field worker's 6-digit code at signup (GET status / POST record).
export * from './assisted-code.js';
// Story 3.13 — staff check a typed-in identity in life: the queue, the detail, the record, the audited number reveal.
export * from './identity-check.js';
// Story 3.13a — the member's own "could not confirm" notice (GET /member/identity-check-notice; the reason code only).
export * from './identity-check-notice.js';
// Story 12.4 — is there an offers section on the member's home? (GET /member/home-sections; ONE boolean; the key set is FROZEN).
export * from './home-sections.js';
// Story 3.18 — the step a person who has not joined stopped at (GET /member/joining/next-step; the Home "Finish joining" card).
export * from './joining-next-step.js';
// Story 3.20 — a member's designation (GET / POST /member/life-events/designation; free text, the rule server-side).
export * from './designation.js';
// Story 13.7 — the member's own invite link (POST /member/invite-link; an opaque code, ⛔ a recipient).
export * from './invite-link.js';
