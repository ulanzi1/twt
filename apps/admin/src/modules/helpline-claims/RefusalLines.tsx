// `<RefusalLines>` — what the operator reads out about ONE refused claim (Story 6.41, Task 4.2; AC1, AC3, AC5; `2026-12-28-698` items 1 and 2).
//
//   | the claim                              | any caller                          | after the claimant's code                                |
//   | can be appealed, ⛔ date               | the short line                      | the app's line for that refusal, whole                   |
//   | under appeal, ⛔ date                  | the short line, then the stage line | the reason's first sentence, then the stage line          |
//   | a date (a refusal on suspicion)        | its date line (`HelplineAppeal`); under appeal the stage line | ⛔ code offered                |
//   | already appealed                       | the final words, then help outside  | ⛔ code offered                                          |
//
// ⭐ DL6 — before a code every ordinary refusal looks the SAME, whether or not a reason is told: the offer itself must ⛔ say which kind it is. So nothing here is
// chosen by a reason until a code was right, and the server ⛔ sends one.
// ⭐ DL5 — what was told is kept HERE only, while this claim is on screen.

import type { HelplineAppealClaimsResponse, RefusalReasonVerifyResponse, ToldRefusalReason } from '@twt/contracts';
import { useState, type ReactElement } from 'react';

import { useRefusalReasonCode } from '../../api/hooks.js';
import { CallerCode, ReadAloud } from './CallerCode.js';
import { familyLine, resolveEn, type SpokenLine } from './i18n-en.js';

type Claim = HelplineAppealClaimsResponse['claims'][number];
type Told = Extract<RefusalReasonVerifyResponse, { verified: true }>;

/** The app's own line for each told reason — a new reason fails to compile until it has one. */
const REFUSED_LINE: Readonly<Record<ToldRefusalReason, string>> = {
  not_a_member_when_died: 'appeal.refused_not_member',
  not_through_joining_wait: 'appeal.refused_within_wait',
  membership_had_lapsed: 'appeal.refused_lapsed',
  membership_had_lapsed_within_90: 'appeal.refused_lapsed_within_90',
};
/** …and its first sentence, read above the stage line while a review is going on. */
const REASON_LINE: Readonly<Record<ToldRefusalReason, string>> = {
  not_a_member_when_died: 'appeal.reason_not_member',
  not_through_joining_wait: 'appeal.reason_within_wait',
  membership_had_lapsed: 'appeal.reason_lapsed',
  membership_had_lapsed_within_90: 'appeal.reason_lapsed',
};
const STAGE_LINE: Readonly<Record<string, string>> = {
  appeal_stage_1: 'appeal.status_stage1',
  appeal_stage_2: 'appeal.status_stage2',
  appeal_stage_3: 'appeal.status_stage3',
};

function linesFor(claim: Claim, told: Told | null): readonly SpokenLine[] {
  // The code's own answer is newer than a list read before it: another operator may have filed the appeal meanwhile.
  const stage = STAGE_LINE[claim.claim_state] ?? (told !== null && claim.eligibility === 'can_appeal' ? STAGE_LINE[told.claim_state] : undefined);
  const keys: string[] = [];
  if (claim.eligibility === 'already_appealed') keys.push('appeal.upheld_final', 'appeal.external_remedy');
  else if (claim.appeal_until !== null) {
    if (claim.eligibility === 'under_appeal' && stage !== undefined) keys.push(stage);
  } else if (claim.eligibility === 'can_appeal' || claim.eligibility === 'under_appeal') {
    if (told === null) keys.push('appeal_helpline.short_line');
    else if (stage === undefined) keys.push(told.refusal_reason === null ? 'appeal.eligible' : REFUSED_LINE[told.refusal_reason]);
    else if (told.refusal_reason !== null) keys.push(REASON_LINE[told.refusal_reason]);
    if (stage !== undefined) keys.push(stage);
  }
  return keys.map((key) => familyLine(key));
}

export function RefusalLines({
  pariwarId,
  memberId,
  claim,
  onChanged,
}: {
  pariwarId: string;
  memberId: string;
  claim: Claim;
  /** The server said there is nothing for a code to open: the card says why the box went (this row may go too). */
  onChanged: () => void;
}): ReactElement {
  const id = claim.claim_case_id;
  const calls = useRefusalReasonCode(pariwarId, memberId, id);
  const [told, setTold] = useState<Told | null>(null);
  const ordinary = claim.appeal_until === null && (claim.eligibility === 'can_appeal' || claim.eligibility === 'under_appeal');
  return (
    <>
      {/* A new element once told: the focus moves to it (a correct code — AC3). */}
      <ReadAloud key={told === null ? 'before' : 'told'} lines={linesFor(claim, told)} testId={`helpline-appeal-lines-${id}`} focus={told !== null} />
      {ordinary && told !== null && told.refusal_reason === null ? (
        <p className="text-xs" data-testid={`helpline-appeal-no-reason-${id}`}>
          {resolveEn('helpline.code.noReason')}
        </p>
      ) : null}
      {ordinary && told === null ? (
        <CallerCode
          purpose="refusal"
          intro={resolveEn('helpline.code.toTell')}
          testId={`helpline-appeal-code-${id}`}
          send={calls.send}
          verify={async (code) => {
            const answer = await calls.verify(code);
            if (!answer.verified) return false;
            setTold(answer);
            if (answer.claim_state !== claim.claim_state) calls.stale();
            return true;
          }}
          onStale={() => {
            onChanged();
            calls.stale();
          }}
        />
      ) : null}
    </>
  );
}
