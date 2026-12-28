// The workplace picker's two reads, and the check of a choice, shared by the member's Life Events routes and the field worker's draft routes
// (Story 13.9, F23: the member routes need a member's session, a worker has none). Extracted from `handlers.ts` with no change of behaviour.

import type { WorkplaceDistrictsQuery, WorkplaceDistrictsResponse, WorkplacePostingRequest, WorkplaceSearchQuery, WorkplaceSearchResponse } from '@twt/contracts';
import { type ids, member as memberDomain } from '@twt/domain';

import { ApiError, BadRequestError } from '../../http-errors.js';

type Db = Parameters<typeof memberDomain.pariwarHasWorkplaceList>[0];

export const WORKPLACE_REFUSAL_MESSAGES: Record<memberDomain.WorkplaceRefusalCode, string> = {
  'workplace.not_found': 'That workplace is not on the list',
  'workplace.district_not_found': 'That district is not on the list',
  'workplace.start_date_invalid': 'That start date cannot be used',
  'workplace.typed_name_invalid': 'That workplace name cannot be used',
  'workplace.choice_unavailable': 'That choice is not available for this Pariwar',
};

export async function readWorkplaceDistricts(tx: Db, pariwarId: ids.PariwarId, q: WorkplaceDistrictsQuery): Promise<WorkplaceDistrictsResponse> {
  const hasList = await memberDomain.pariwarHasWorkplaceList(tx, pariwarId);
  // ⚠ [Review][Patch] 2026-10-15: `hasMore` was hard-coded false while `limit` was honoured (`?limit=1` on a 38-district
  // Pariwar declared the list complete). The domain reads ONE past the page; `nextCursor` stays null — the contract
  // promises ⛔ a second page (the cap exceeds any state's district count), so the remedy is a larger `limit`.
  const page = await memberDomain.pageWorkplaceDistricts(tx, pariwarId, { ...(q.limit !== undefined ? { limit: q.limit } : {}) });
  return { items: page.items.map((district) => ({ district })), nextCursor: null, hasMore: page.hasMore, hasList };
}

export async function searchListedWorkplaces(tx: Db, pariwarId: ids.PariwarId, q: WorkplaceSearchQuery): Promise<WorkplaceSearchResponse> {
  try {
    return await memberDomain.searchWorkplaces(tx, { pariwarId, district: q.district, kind: q.kind, q: q.q, limit: q.limit, cursor: q.cursor });
  } catch (err) {
    if (err instanceof memberDomain.WorkplaceCursorInvalidError) throw new BadRequestError('The page cursor is not valid', 'workplace.cursor_invalid');
    throw err;
  }
}

/**
 * Would the posting route take this choice from a new member now? The same rules and 422 codes, WITHOUT its locks: a draft is only a proposal, and
 * the posting route judges it again when the person sends it (a workplace may be delisted meanwhile).
 */
export async function assertDraftWorkplace(tx: Db, pariwarId: ids.PariwarId, b: WorkplacePostingRequest, now: Date): Promise<void> {
  const refuse = (code: memberDomain.WorkplaceRefusalCode): never => {
    throw new ApiError(422, code, WORKPLACE_REFUSAL_MESSAGES[code]);
  };
  const hasList = await memberDomain.pariwarHasWorkplaceList(tx, pariwarId);
  if (hasList === (b.choice === 'district_only')) refuse('workplace.choice_unavailable');
  if (b.choice === 'workplace' && (await memberDomain.getListedWorkplace(tx, pariwarId, b.workplaceId)) === null) refuse('workplace.not_found');
  if ((b.choice === 'not_listed' || b.choice === 'retired') && !(await memberDomain.listWorkplaceDistricts(tx, pariwarId)).includes(b.district)) {
    refuse('workplace.district_not_found');
  }
  if (b.startedOn !== undefined && !memberDomain.isValidStartDate(b.startedOn, now, null)) refuse('workplace.start_date_invalid');
  if (b.choice === 'not_listed') {
    const place = b.typedPlace?.trim() ?? '';
    const good = memberDomain.isValidTypedWorkplaceText(b.typedName) && (place === '' || memberDomain.isValidTypedWorkplaceText(place));
    if (!good) refuse('workplace.typed_name_invalid');
  }
}
