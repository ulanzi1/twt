// WHO a re-file confirmation is recorded as — Story 6.19c (AC15), extended by Story 6.22f (H7). ONE rule, two readers: the confirmation route's
// handler and the investigation read's `viewer.can_release_hold` — so the form is offered exactly where the write is accepted.
//
//   · the NO-RESPONSE arm (`-254`): the role whose grant authorised the act — `district_admin`, or `helpline_operator` ⇒ `helpline`;
//   · the FOUND-ALIVE arm (`-477` Q8 (c) B): `district_admin` if ANY of the actor's OWN District Admin grants covers the claim's district —
//     else a person holding both roles would resolve to the helpline, whom the writer refuses. The writer decides the arm; this only names
//     the person.
// Any other role (a Super Admin's auto-derived key) ⇒ `null` — ⛔ recordable.

import { rbac, type schema } from '@twt/domain';

export const REFILE_CONFIRM_KEY = 'claim.confirm_refile';

export interface RefileConfirmationScope {
  readonly dimension: 'district' | 'pariwar';
  readonly value: string | null;
  /** The claim is the one a found-alive hold keys on (H1) — the target is then ALWAYS the district (H7). */
  readonly foundAlive: boolean;
}

export function refileConfirmationVia(
  grants: readonly rbac.EffectiveGrant[],
  target: RefileConfirmationScope,
  pariwarId: string,
  ctx: Partial<rbac.AuthzContext>,
): schema.RefileConfirmationVia | null {
  const resource = { dimension: target.dimension, value: target.value, pariwarId };
  if (target.foundAlive && rbac.matchingGrantRole(grants.filter((g) => g.role === 'district_admin'), REFILE_CONFIRM_KEY, resource, ctx) !== null) {
    return 'district_admin';
  }
  const role = rbac.matchingGrantRole(grants, REFILE_CONFIRM_KEY, resource, ctx);
  return role === 'district_admin' ? 'district_admin' : role === 'helpline_operator' ? 'helpline' : null;
}
