// `<TerminationGroundsFields>` — the termination's GROUNDS: the two-part escalation justification (Story 10.20, AC6) and the
// evidence REFERENCES (AC4). Extracted from `ModerationStrip.tsx` (Story 6.22d, DL6 A) with ZERO behaviour change, so the fraud
// register's Impose form (which ends each membership on the immediate route) asks for the same two parts under the same checks.
//
// ⛔ The immediate-termination reason is NOT here: it stays in each caller's own confirmation (the strip's modal; the register's
// Impose form), because WHEN it is required is the caller's fact (the strip's open dwell; the register's every imposition).
//
// The component is CONTROLLED — each caller owns the state (the strip's comment on why the two parts are two pieces of state
// still holds: one shared value, or a "copy from (b)" affordance, would let one paragraph satisfy both halves of the test).
// `validateTerminationGrounds` is the client-side check the strip ran inline; it is the THIRD layer, never the boundary.

import {
  EVIDENCE_REF_KINDS,
  EVIDENCE_REF_PATTERN,
  MODERATION_ESCALATION_MAX_CHARS,
  MODERATION_ESCALATION_MIN_CHARS,
  type EvidenceRefDto,
} from '@twt/contracts';
import type { ReactElement } from 'react';

import { moderationEn as t } from './i18n-en.js';

/** An evidence row with its client-only stable identity — `key` is NEVER sent to the server. */
export type EvidenceRefRow = EvidenceRefDto & { key: number };

/** Normalize for the anti-restatement compare — mirrors the domain's `normalizeEscalationPart`. */
function normalizeForCompare(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * The first problem with the grounds, or `null` — both escalation parts present, long enough and not a restatement of each other;
 * every evidence reference an identifier (⛔ prose is REJECTED, never truncated) and no (kind, ref) pair listed twice.
 */
export function validateTerminationGrounds(input: {
  inadequacy: string;
  proportionality: string;
  evidenceRefs: readonly EvidenceRefDto[];
}): string | null {
  const a = input.inadequacy.trim();
  const b = input.proportionality.trim();
  if (a === '' || b === '') return t.escalationRequiredError;
  if (a.length < MODERATION_ESCALATION_MIN_CHARS || b.length < MODERATION_ESCALATION_MIN_CHARS) {
    return t.escalationTooShortError;
  }
  if (normalizeForCompare(a) === normalizeForCompare(b)) return t.escalationRestatementError;
  // Every reference must be an identifier. ⛔ A prose `ref` is REJECTED, never truncated — a
  // truncation would silently store a prefix of the prose the rule exists to keep out.
  if (input.evidenceRefs.some((r) => r.ref.trim() === '' || !EVIDENCE_REF_PATTERN.test(r.ref.trim()))) {
    return t.evidenceInvalidError;
  }
  // A (kind, ref) pair listed twice pads the record with a redundant entry — reject rather than
  // silently store both.
  const evidenceKeys = input.evidenceRefs.map((r) => `${r.kind}:${r.ref.trim()}`);
  if (new Set(evidenceKeys).size !== evidenceKeys.length) return t.evidenceDuplicateError;
  return null;
}

/** The key for a NEW evidence row: one more than the largest key among `rows` (0 for none) — unique among the retained rows. */
export function nextEvidenceRowKeyOf(rows: readonly Pick<EvidenceRefRow, 'key'>[]): number {
  return rows.reduce((max, r) => Math.max(max, r.key), -1) + 1;
}

export interface TerminationGroundsFieldsProps {
  /** Prefix of every element id and test id (the strip's is `moderation`, its ids unchanged). */
  idPrefix?: string;
  inadequacy: string;
  onInadequacyChange: (value: string) => void;
  proportionality: string;
  onProportionalityChange: (value: string) => void;
  /**
   * The evidence rows, or OMIT both evidence props to render the escalation part only (a caller whose request has no
   * evidence field must not collect evidence it would silently drop).
   */
  evidenceRefs?: readonly EvidenceRefRow[];
  onEvidenceRefsChange?: (updater: (prev: EvidenceRefRow[]) => EvidenceRefRow[]) => void;
  disabled?: boolean;
  /**
   * Called on every EDIT of a field's text or kind (⛔ on adding or removing an evidence row) — the strip clears its validation
   * message there, exactly as it did before the extraction.
   */
  onEdit?: () => void;
}

export function TerminationGroundsFields({
  idPrefix = 'moderation',
  inadequacy,
  onInadequacyChange,
  proportionality,
  onProportionalityChange,
  evidenceRefs,
  onEvidenceRefsChange,
  disabled,
  onEdit,
}: TerminationGroundsFieldsProps): ReactElement {
  // ⚠ `key`, a client-only stable identity (review follow-up): rows were previously keyed by array
  // INDEX, which React can misassociate across add/remove (removing a middle row shifts every later
  // row's index, so React reuses that DOM node's live input state for a different row's data).
  // ⭐ 6.22d-CR1-P8 — a new row's key is derived from the rows the PARENT still holds (one more than the largest), ⛔ a counter
  // in this component: the strip unmounts this component when its action changes (Terminate → Restore → Terminate) while its
  // evidence state survives, so a counter restarting at 0 minted a key a retained row already had.
  const withEvidence = evidenceRefs !== undefined && onEvidenceRefsChange !== undefined;

  return (
    <>
      {/*
        ── Story 10.20 (AC6) — the two-part escalation justification ────────────────────────────
        ⛔ TWO SEPARATE CONTROLS with no copy-across affordance and no shared state. `epics.md`
        requires the parts be separately answerable and neither pre-filled from the other, and a
        single control (or a "same as above" button) defeats that at the layer the operator
        actually touches. Pinned by a RENDER test, not only a view-model test — the
        `epics.md:3729` finding against Story 10.10 was that "AC9's prose reached nobody because
        tests asserted the view-model and never the render".
      */}
      <fieldset className="flex flex-col gap-2 rounded border p-2" data-testid={`${idPrefix}-escalation`}>
        <legend className="px-1 text-xs font-semibold">{t.escalationHeading}</legend>
        <p className="text-xs opacity-70">{t.escalationIntro}</p>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium" htmlFor={`${idPrefix}-escalation-inadequacy`}>
            {t.escalationInadequacyLabel}
            <span aria-hidden> *</span>
          </label>
          <textarea
            id={`${idPrefix}-escalation-inadequacy`}
            data-testid={`${idPrefix}-escalation-inadequacy`}
            className="rounded border p-1 text-sm"
            maxLength={MODERATION_ESCALATION_MAX_CHARS}
            placeholder={t.escalationInadequacyPlaceholder}
            value={inadequacy}
            disabled={disabled}
            onChange={(e) => {
              onInadequacyChange(e.target.value);
              onEdit?.();
            }}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium" htmlFor={`${idPrefix}-escalation-proportionality`}>
            {t.escalationProportionalityLabel}
            <span aria-hidden> *</span>
          </label>
          <textarea
            id={`${idPrefix}-escalation-proportionality`}
            data-testid={`${idPrefix}-escalation-proportionality`}
            className="rounded border p-1 text-sm"
            maxLength={MODERATION_ESCALATION_MAX_CHARS}
            placeholder={t.escalationProportionalityPlaceholder}
            value={proportionality}
            disabled={disabled}
            onChange={(e) => {
              onProportionalityChange(e.target.value);
              onEdit?.();
            }}
          />
        </div>
      </fieldset>

      {/*
        ── Story 10.20 (AC4) — evidence REFERENCES ───────────────────────────────────────────────
        ⛔ NOT a free-text evidence box. Each row is a bounded `kind` plus a restricted-charset
        `ref`, so prose is UNREPRESENTABLE rather than merely discouraged.
      */}
      {withEvidence && (
        <fieldset className="flex flex-col gap-2 rounded border p-2" data-testid={`${idPrefix}-evidence`}>
          <legend className="px-1 text-xs font-semibold">{t.evidenceHeading}</legend>
          <p className="text-xs opacity-70">{t.evidenceIntro}</p>
          {evidenceRefs.map((row, i) => (
            <div key={row.key} className="flex flex-wrap items-end gap-2">
              <label className="sr-only" htmlFor={`${idPrefix}-evidence-kind-${i}`}>
                {t.evidenceKindLabel}
              </label>
              <select
                id={`${idPrefix}-evidence-kind-${i}`}
                data-testid={`${idPrefix}-evidence-kind-${i}`}
                className="rounded border p-1 text-sm"
                value={row.kind}
                disabled={disabled}
                onChange={(e) => {
                  const kind = e.target.value as EvidenceRefDto['kind'];
                  onEvidenceRefsChange((prev) => prev.map((r, j) => (j === i ? { ...r, kind } : r)));
                  onEdit?.();
                }}
              >
                {EVIDENCE_REF_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {t.evidenceKinds[k] ?? k}
                  </option>
                ))}
              </select>
              <label className="sr-only" htmlFor={`${idPrefix}-evidence-ref-${i}`}>
                {t.evidenceRefLabel}
              </label>
              <input
                id={`${idPrefix}-evidence-ref-${i}`}
                data-testid={`${idPrefix}-evidence-ref-${i}`}
                className="rounded border p-1 text-sm"
                placeholder={t.evidenceRefPlaceholder}
                value={row.ref}
                disabled={disabled}
                onChange={(e) => {
                  const ref = e.target.value;
                  onEvidenceRefsChange((prev) => prev.map((r, j) => (j === i ? { ...r, ref } : r)));
                  onEdit?.();
                }}
              />
              <button
                type="button"
                data-testid={`${idPrefix}-evidence-remove-${i}`}
                className="rounded border px-2 py-1 text-xs"
                disabled={disabled}
                onClick={() => onEvidenceRefsChange((prev) => prev.filter((_, j) => j !== i))}
              >
                {t.evidenceRemove}
              </button>
            </div>
          ))}
          <button
            type="button"
            data-testid={`${idPrefix}-evidence-add`}
            className="self-start rounded border px-2 py-1 text-xs"
            disabled={disabled}
            onClick={() =>
              onEvidenceRefsChange((prev) => [...prev, { key: nextEvidenceRowKeyOf(prev), kind: 'complaint', ref: '' }])
            }
          >
            {t.evidenceAdd}
          </button>
        </fieldset>
      )}
    </>
  );
}
