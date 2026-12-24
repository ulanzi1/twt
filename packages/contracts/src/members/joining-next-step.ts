// Story 3.18 — the step a person who has not joined stopped at (Task 2; DL3).
//
//   · GET /api/v1/member/joining/next-step — member session (bearer JWT); the member is the SESSION's, ⛔ a parameter.
//
// The Home card "Finish joining" opens `/(signup)/<nextStep>`; `nextStep: null` ⇒ the member has joined (or is terminal) and
// the app shows no card. Navigation only — the wire carries the step name and nothing else. `.strict()` (the members/
// discipline); camelCase like `VyawasthaShulkStatusResponse`.
// ⚠ The enum is the domain's `JOINING_NEXT_STEPS` (`packages/domain/src/member/joining-next-step.ts`), kept in lockstep by a
//   unit test (contracts cannot import @twt/domain). A NEW step would make an installed app's parse throw and the card hide.
// OpenAPI: registered in `emit-openapi.ts` (DL3 — like `/vyawastha-shulk/status`).

import { z } from 'zod';

// 2026-12-24 — Story 3.20 (`2026-12-24-633` Q2 A): `designation` after `workplace`. ⛔ Installed app exists (`-632`, PQ1's fact).
export const MEMBER_JOINING_NEXT_STEPS = ['tc', 'assisted', 'kyc', 'workplace', 'designation', 'nominees', 'medical', 'payment'] as const;
export const MemberJoiningNextStep = z.enum(MEMBER_JOINING_NEXT_STEPS);
export type MemberJoiningNextStep = z.output<typeof MemberJoiningNextStep>;

export const MemberJoiningNextStepResponse = z.object({ nextStep: MemberJoiningNextStep.nullable() }).strict();
export type MemberJoiningNextStepResponse = z.output<typeof MemberJoiningNextStepResponse>;
