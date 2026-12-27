// "Whose turn is it?" on an appeal, and "is the step late?" — ONE pure answer for the list, the case and the Trustee worklist (Story 6.16a, Task 2; DL3, DL17;
// `2026-12-27-680`). ⛔ No I/O, ⛔ no clock: the caller passes the instant.
//
// ⚠ A MIRROR, ⛔ a gate. Each writer keeps its own guards (`reviewAppealStage1`, `appeal-panel-persist.ts`, `decideAppealStage3`) and each route its own key: this
// says what they WOULD answer, so the page offers ⛔ form that can only fail. When a writer's guard changes, change it here in the same commit.
//
// ⛔ "Took part" bars at step 1 ONLY (6.16 D-D). Whether steps 2 and 3 also exclude such a person is counsel's open question
// (`docs/appeal-procedural-fairness/README.md` §4 item 1): here it stops nobody there, and must ⛔ until counsel answers.

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** The next act an open appeal needs. `trustee` — only a Trustee Panel member decides it (`trusteeDecidesAppeal`), on their own page. */
export const APPEAL_NEXT_STEPS = ['review', 'open_panel', 'vote', 'close_vote', 'final_decision', 'trustee'] as const;
export type AppealNextStep = (typeof APPEAL_NEXT_STEPS)[number];

/** The claim's LIVE panel, as both readers have it. `null` — none has been chosen, or the last one was cancelled. */
export interface AppealWorkPanel {
  readonly panelActorIds: readonly string[];
  readonly quorumRequired: number;
  /** Set once the vote is closed. */
  readonly closed: boolean;
  /** The members with a LIVE vote. */
  readonly votedActorIds: readonly string[];
}

/** The reader: which of the three appeal keys they hold FOR THIS CLAIM (review at its district, the other two at the Pariwar). */
export interface AppealWorkViewer {
  readonly actorId: string;
  readonly holdsReview: boolean;
  readonly holdsVote: boolean;
  readonly holdsFinal: boolean;
  /** They decided or voted on the CLAIM, whatever they decided (`isOriginalDecider`). */
  readonly tookPart: boolean;
}

export interface AppealWorkInput {
  readonly claimState: string;
  readonly trusteeDecides: boolean;
  readonly panel: AppealWorkPanel | null;
  readonly viewer: AppealWorkViewer;
}

export interface AppealWork {
  /** `null` — no appeal is open on the claim. */
  readonly nextStep: AppealNextStep | null;
  /** The reader can do that next act NOW (the list's "Waiting for you"). */
  readonly forViewer: boolean;
  readonly onPanel: boolean;
  readonly hasVoted: boolean;
  readonly mayReview: boolean;
  /** They hold the review key here, and only having taken part stops them (S14). */
  readonly barredFromReview: boolean;
  readonly mayOpenPanel: boolean;
  /** Stays true after they voted, until the vote is closed: a vote can be changed. */
  readonly mayVote: boolean;
  readonly mayCloseVote: boolean;
  readonly mayCancelPanel: boolean;
  readonly mayDecideFinal: boolean;
}

function nextStepOf(input: AppealWorkInput): AppealNextStep | null {
  switch (input.claimState) {
    case 'appeal_stage_1':
      return input.trusteeDecides ? 'trustee' : 'review';
    case 'appeal_stage_2': {
      if (input.panel === null) return 'open_panel';
      // A closed vote moves the claim on in the same transaction, so this is ⛔ reachable; it offers nothing.
      if (input.panel.closed) return null;
      return input.panel.votedActorIds.length >= input.panel.quorumRequired ? 'close_vote' : 'vote';
    }
    case 'appeal_stage_3':
      return 'final_decision';
    default:
      return null;
  }
}

/** The whole answer for one reader and one claim. Pure. */
export function appealWork(input: AppealWorkInput): AppealWork {
  const { viewer, panel } = input;
  const nextStep = nextStepOf(input);
  const onPanel = panel?.panelActorIds.includes(viewer.actorId) ?? false;
  const hasVoted = panel?.votedActorIds.includes(viewer.actorId) ?? false;
  const voting = (nextStep === 'vote' || nextStep === 'close_vote') && onPanel && viewer.holdsVote;
  const mayReview = nextStep === 'review' && viewer.holdsReview && !viewer.tookPart;
  const mayOpenPanel = nextStep === 'open_panel' && viewer.holdsVote;
  const mayCloseVote = nextStep === 'close_vote' && voting;
  const mayDecideFinal = nextStep === 'final_decision' && viewer.holdsFinal;
  return {
    nextStep,
    forViewer: mayReview || mayOpenPanel || (nextStep === 'vote' && voting && !hasVoted) || mayCloseVote || mayDecideFinal,
    onPanel,
    hasVoted,
    mayReview,
    barredFromReview: nextStep === 'review' && viewer.holdsReview && viewer.tookPart,
    mayOpenPanel,
    mayVote: voting,
    mayCloseVote,
    // `cancelAppealPanel`: a member of the panel, and once anybody has voted also a holder of the final key.
    mayCancelPanel: voting && ((panel?.votedActorIds.length ?? 0) === 0 || viewer.holdsFinal),
    mayDecideFinal,
  };
}

// ── "Late" (DL17) ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The instant an appeal's step is due: `days` whole days after it began. The Trustee worklist's deadline IS this instant. */
export function appealStageLateAt(stageEnteredAt: Date, days: number): Date {
  return new Date(stageEnteredAt.getTime() + days * MS_PER_DAY);
}

/** Late from the moment that instant has PASSED — ⛔ a whole day later, as the decisions list used to say (F18). ⛔ Never a gate. */
export function isAppealStageLate(stageEnteredAt: Date, days: number, at: Date): boolean {
  return at.getTime() > appealStageLateAt(stageEnteredAt, days).getTime();
}
