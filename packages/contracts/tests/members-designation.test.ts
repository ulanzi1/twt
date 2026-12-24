// Story 3.20 (AC3) — the designation contracts: the runtime Zod schemas and the PUBLISHED OpenAPI components / paths agree.
import { readFileSync } from 'node:fs';

import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import { DESIGNATION_INVALID_CODE, MemberDesignationRequest, MemberDesignationResponse } from '../src/members/designation.js';

type Schemas = { MemberDesignationRequest: object; MemberDesignationResponse: object };
type Op = { requestBody?: { content: { 'application/json': { schema: { $ref: string } } } }; responses: Record<string, { content?: { 'application/json': { schema: { $ref: string } } } }> };
const spec = parse(readFileSync(new URL('../../../openapi/v1.yaml', import.meta.url), 'utf8')) as {
  components: { schemas: Schemas };
  paths: Record<string, { get?: Op; post?: Op }>;
};
const ajv = new Ajv2020();
const validateRequest = ajv.compile(spec.components.schemas.MemberDesignationRequest);
const validateResponse = ajv.compile(spec.components.schemas.MemberDesignationResponse);

describe('Story 3.20 — the designation contracts', () => {
  it('both routes are published and serve the components validated here', () => {
    const path = spec.paths['/api/v1/member/life-events/designation']!;
    expect(path.get!.responses['200']!.content!['application/json'].schema.$ref).toBe('#/components/schemas/MemberDesignationResponse');
    expect(path.post!.requestBody!.content['application/json'].schema.$ref).toBe('#/components/schemas/MemberDesignationRequest');
    expect(path.post!.responses['200']!.content!['application/json'].schema.$ref).toBe('#/components/schemas/MemberDesignationResponse');
    expect(Object.keys(path.post!.responses).sort()).toEqual(['200', '400', '401', '409', '422', '429']);
  });

  it.each([{ designation: 'सहायक अध्यापक' }, { designation: '' }, { designation: 'x'.repeat(1000) }])(
    'the request admits a string up to 1000 (the RULE is the server’s 422): %#',
    (body) => {
      expect(MemberDesignationRequest.safeParse(body).success).toBe(true);
      expect(validateRequest(body), JSON.stringify(validateRequest.errors)).toBe(true);
    },
  );

  it.each([{}, { designation: 1 }, { designation: null }, { designation: 'Clerk', extra: true }, { designation: 'x'.repeat(1001) }])(
    'the request refuses %j in both contracts',
    (body) => {
      expect(MemberDesignationRequest.safeParse(body).success).toBe(false);
      expect(validateRequest(body)).toBe(false);
    },
  );

  it.each([{ designation: 'Head Teacher' }, { designation: null }])('the response admits %j', (body) => {
    expect(MemberDesignationResponse.safeParse(body).success).toBe(true);
    expect(validateResponse(body), JSON.stringify(validateResponse.errors)).toBe(true);
  });

  it.each([{}, { designation: 'Clerk', recordedAt: 'x' }, { designation: 2 }])('the response refuses %j in both contracts', (body) => {
    expect(MemberDesignationResponse.safeParse(body).success).toBe(false);
    expect(validateResponse(body)).toBe(false);
  });

  it('the 422 code is the one `-632` minted', () => {
    expect(DESIGNATION_INVALID_CODE).toBe('life_events.designation_invalid');
  });
});
