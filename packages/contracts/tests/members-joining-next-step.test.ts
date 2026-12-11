// Story 3.18 review R2: independently validate the published schema, not just the runtime Zod contract.
import { readFileSync } from 'node:fs';

import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import { MEMBER_JOINING_NEXT_STEPS, MemberJoiningNextStepResponse } from '../src/members/joining-next-step.js';

const spec = parse(readFileSync(new URL('../../../openapi/v1.yaml', import.meta.url), 'utf8')) as {
  components: { schemas: { MemberJoiningNextStepResponse: object } };
  paths: Record<string, { get: { responses: { '200': { content: { 'application/json': { schema: { $ref: string } } } } } } }>;
};
const validate = new Ajv2020().compile(spec.components.schemas.MemberJoiningNextStepResponse);

describe('Story 3.18 — published next-step response matches the runtime contract', () => {
  it('the read route serves the schema being validated', () => {
    expect(spec.paths['/api/v1/member/joining/next-step']!.get.responses['200'].content['application/json'].schema.$ref)
      .toBe('#/components/schemas/MemberJoiningNextStepResponse');
  });

  it.each([...MEMBER_JOINING_NEXT_STEPS, null])('admits the successful response nextStep=%s, including joined/terminal null', (nextStep) => {
    const body = { nextStep };
    expect(MemberJoiningNextStepResponse.safeParse(body).success).toBe(true);
    expect(validate(body), JSON.stringify(validate.errors)).toBe(true);
  });

  it.each([{}, { nextStep: 'whatsapp' }, { nextStep: 1 }, { nextStep: 'medical', extra: true }])('refuses invalid body %j in both contracts', (body) => {
    expect(MemberJoiningNextStepResponse.safeParse(body).success).toBe(false);
    expect(validate(body)).toBe(false);
  });
});
