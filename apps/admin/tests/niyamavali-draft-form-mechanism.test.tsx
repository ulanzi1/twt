// Story 14.5 (D2 = A (iii); AC-3) — the draft form offers ⛔ "Reserve (trust-paid)". Ratified ADR-0015: v1
// ships only `pool`-tagged rules; until 14.5 this form let a trustee pick a trust-paid rule and the publish
// path stored it. The field stays, shown with its ONE value, so the submitted body still carries
// `benefitMechanism: 'pool'` (the control below) — the API and the database refuse any other value.

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DraftForm } from '../src/modules/niyamavali-admin/DraftForm.js';
import { publishErrorGuidance } from '../src/modules/niyamavali-admin/derive.js';

describe('DraftForm — v1 offers only pool rules (Story 14.5)', () => {
  it('the benefit-mechanism select has no reserve option; pool (control) is offered and selected', () => {
    render(<DraftForm onSubmit={() => {}} pending={false} />);
    const select = screen.getByLabelText('Benefit mechanism') as HTMLSelectElement;
    const values = [...select.options].map((o) => o.value);
    expect(values).not.toContain('reserve');
    expect(screen.queryByText(/trust-paid/i)).toBeNull();
    expect(values).toEqual(['pool']);
    expect(select.value).toBe('pool');
  });
});

describe('publishErrorGuidance — the two benefit_mechanism refusals (Story 14.5)', () => {
  it('names a next step for not_permitted and immutable', () => {
    expect(publishErrorGuidance('niyamavali.benefit_mechanism_not_permitted')).toMatch(/pool/i);
    expect(publishErrorGuidance('niyamavali.benefit_mechanism_immutable')).toMatch(/new clause/i);
  });
});
