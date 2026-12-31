// `<MemberStatusPanel>` — admin variant (Story 4.7, Task 5; AC1 + AC3).
//
// Renders the SHARED framework-agnostic view-model (`@twt/ui` `buildMemberStatusViewModel`, variant
// 'admin') with Radix/Tailwind. The panel does NOT re-derive eligibility — it renders whatever the pure
// presenter produced from the canonical FR-12A payload (so the admin + member panels can never drift).
// The admin variant ADDS the identity header (from the search result) + the full provenance audit-trace
// (the rule-by-rule explanations). Accessibility (AC3): the panel is a labelled region, sections are an
// ordered labelled list, statuses are text (not colour-only), and the appeal CTA is reachable from
// every failure state.

import { buildMemberStatusViewModel } from '@twt/ui';
import type { MemberSearchResultItem, MemberValidityPayloadDto } from '@twt/contracts';
import type { ReactElement } from 'react';

import { kycStrengthLabel, resolveEn, statusClass } from './i18n-en.js';

export interface MemberStatusPanelProps {
  /** The Pariwar whose console this is: both links below open a page of it (Story 14.8). */
  pariwarId: string;
  payload: MemberValidityPayloadDto;
  /** The selected search result — supplies the identity header the payload does not carry (admin only). */
  identity?: MemberSearchResultItem;
}

export function MemberStatusPanel({ pariwarId, payload, identity }: MemberStatusPanelProps): ReactElement {
  const vm = buildMemberStatusViewModel(payload, { variant: 'admin' });

  return (
    <section aria-label="Member status panel" data-testid="member-status-panel" className="flex flex-col gap-5">
      {/* Identity header — admin only; suppressed for the member variant (AC2a). */}
      {identity && !vm.identitySuppressed && (
        <header className="rounded border p-4" data-testid="identity-header">
          <h2 className="text-lg font-bold">{identity.name ?? 'Name unavailable'}</h2>
          <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
            <dt className="opacity-60">Member ID</dt>
            <dd><code>{identity.memberId}</code></dd>
            <dt className="opacity-60">Mobile</dt>
            <dd>{identity.maskedMobile ?? '—'}</dd>
            <dt className="opacity-60">Aadhaar (masked)</dt>
            <dd>{identity.aadhaarMasked ?? '—'}</dd>
            {/* Story 3.20 (`-633` Q3 B; DL10) — admin only: this header is suppressed for the member's own variant. */}
            <dt className="opacity-60">Designation</dt>
            <dd data-testid="identity-designation">{identity.designation ?? '—'}</dd>
            <dt className="opacity-60">KYC</dt>
            {/* Story 3.16 (DL12 (i)) — the strength in staff words, ⛔ the raw value. */}
            <dd data-testid="identity-kyc-strength">{kycStrengthLabel(identity.verificationStrength)}</dd>
          </dl>
          {/* Nominee summary (AR-65 compound read model — AC1a; non-PII: count/split/relationship only). */}
          <div className="mt-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide opacity-60">Nominees</h3>
            {identity.nomineeSummary.length === 0 ? (
              <p className="mt-1 text-sm opacity-70">No nominees declared.</p>
            ) : (
              <ul className="mt-1 flex flex-col gap-0.5 text-sm" data-testid="nominee-summary">
                {identity.nomineeSummary.map((n, i) => (
                  <li key={`${n.relationship}-${i}`}>
                    {n.relationship} — {n.splitPct}%
                  </li>
                ))}
              </ul>
            )}
          </div>
        </header>
      )}

      {/* Headline status + validity window. */}
      <header className="flex flex-wrap items-center justify-between gap-2">
        <span
          data-testid="headline-status"
          className={`rounded border px-3 py-1 text-sm font-semibold ${statusClass(
            vm.sections.find((s) => s.id === 'headline')?.status ?? 'info',
          )}`}
        >
          {resolveEn(vm.headlineKey)}
        </span>
        {vm.validityWindow.validThrough && (
          <span className="text-sm opacity-70">
            Valid through {new Date(vm.validityWindow.validThrough).toLocaleDateString()}
          </span>
        )}
      </header>

      {/*
        Story 10.10 (AC9) — the moderation explanation in FULL PROSE, next to the headline it
        explains. It previously rode the headline section's `detailKeys`, which this panel filters
        out entirely, so the standing showed with no reason attached.
      */}
      {vm.moderationNotice && (
        <p
          data-testid="moderation-notice"
          className="rounded border border-status-fail-border bg-status-fail-bg p-2 text-sm text-status-fail-fg"
        >
          {resolveEn(vm.moderationNotice.detailKey, {
            reason: resolveEn(vm.moderationNotice.reasonLabelKey),
          })}
        </p>
      )}

      {/* Sections (a)–(g) as an ordered, labelled list (AC1 + AC3). */}
      <ol aria-label="Status sections" className="flex flex-col gap-3">
        {vm.sections
          .filter((s) => s.id !== 'headline' && s.visible)
          .map((s) => (
            <li key={s.id} className="rounded border p-3" data-testid={`section-${s.id}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{resolveEn(s.titleKey)}</h3>
                <span className={`rounded border px-2 py-0.5 text-xs ${statusClass(s.status)}`}>
                  {s.status}
                </span>
              </div>
              <ul className="mt-1 flex flex-col gap-0.5 text-sm">
                {s.detailKeys.map((k) => (
                  <li key={k}>{resolveEn(k)}</li>
                ))}
              </ul>
              {/* Lock-in link to the policy (AC1c): the Pariwar's rules page. It opens at the top — the page reads no clause (14.8). */}
              {s.id === 'lock-in' && typeof s.data['clauseId'] === 'string' && (
                <p className="mt-1 text-xs">
                  <a className="underline" href={`/p/${encodeURIComponent(pariwarId)}/niyamavali`}>
                    Policy clause: {String(s.data['clauseId'])}
                  </a>
                </p>
              )}
            </li>
          ))}
      </ol>

      {/* Rule-by-rule provenance audit-trace (admin variant — full prose, not codes). */}
      {vm.ruleExplanations.length > 0 && (
        <section aria-label="Rule provenance" data-testid="rule-provenance" className="rounded border p-3">
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide opacity-70">
            Rule provenance
          </h3>
          <ol className="flex flex-col gap-1 text-sm">
            {vm.ruleExplanations.map((r) => (
              <li key={`${r.clauseId}:${r.clauseVersionId}`}>
                <span className="opacity-70">{r.outcome}</span> — {resolveEn(r.explanationKey)}{' '}
                <code className="text-xs opacity-60">({r.clauseId})</code>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/*
        Appeal CTA — reachable from every failure state (UX + a11y).

        ⭐ Story 10.22 gave this button a destination. It rendered with NO `onClick` at all from Story
        4.7 until now. Niyamavali §8.8 (Decision `2026-08-15-121`) is the mechanism.

        ⛔ THE ADMIN CTA DOES NOT FILE AN APPEAL ON THE MEMBER'S BEHALF. An appeal is the MEMBER'S
        act — §8.8 opens it to "a member under suspension or termination", and the event attributes it
        to the member on both intake arms. This control LINKS TO THE RECORD. An operator taking the
        appeal by phone files it through the off-portal helpline route, which is gated on
        `helpdesk.create` and requires the originating ticket.

        ⚠ TWO predicates, deliberately: `showAppealCta` includes the two EXPIRED states, which have no
        moderation act to appeal. Only `showModerationAppealCta` has one.
      */}
      {vm.showModerationAppealCta ? (
        <div>
          <a
            href={`/p/${encodeURIComponent(pariwarId)}/moderation/appeals`}
            data-testid="appeal-cta"
            className="inline-block rounded border border-status-fail-border px-4 py-2 text-sm font-medium text-status-fail-fg"
          >
            View open appeals in this Pariwar
          </a>
          <p className="mt-1 text-xs opacity-60">
            An appeal is the member&rsquo;s own act (Niyamavali §8.8). To record one taken by phone,
            use the helpline appeal route on the member&rsquo;s helpdesk ticket.
          </p>
        </div>
      ) : vm.showAppealCta ? (
        <div>
          <button
            type="button"
            data-testid="appeal-cta"
            disabled
            title="This member is not under moderation, so there is no decision to appeal under §8.8."
            className="rounded border border-status-fail-border px-4 py-2 text-sm font-medium text-status-fail-fg opacity-50"
          >
            Raise an appeal / review
          </button>
        </div>
      ) : null}
    </section>
  );
}
