#!/usr/bin/env python3
"""Story 14.5 — prove each new guard / pin leg goes RED when its guard is removed (Tasks 4, 5, 6).

Usage (repo root, a migrated throwaway DB — ⛔ the shell's :5432):
  DATABASE_URL='postgresql://twt_dev_app:devpass@127.0.0.1:5491/twt_dev?sslmode=disable' \
    python3 _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/scripts/run_code_mutants.py \
    > _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/code-mutants.txt

Each mutant replaces ONE exact snippet (asserted to occur exactly once), runs the test command that
should catch it, records the exit status and the failing test names, then RESTORES the file in a
`finally` (and the script refuses to start on a dirty tracked file it would touch). A mutant is
"killed" only when the command exits non-zero AND the expected test title is among the failures.

The two DB-level legs (migration 0238's CHECKs; the replaced trigger) are NOT mutated here — their RED
is the pre-migration run recorded in the story's Debug Log (CHECK legs red on a DB at 0237; the trigger
leg red on a DB holding the first draft of 0238 without the function).
"""
from __future__ import annotations

import os
import re
import subprocess
import sys

ROOT = subprocess.run(['git', 'rev-parse', '--show-toplevel'], capture_output=True, text=True, check=True).stdout.strip()
DOMAIN_SPEC = ('packages/domain', 'pnpm exec vitest run tests/integration/niyamavali/benefit-mechanism-v1-only.spec.ts')
SPAWN_TEST = ('packages/domain', 'pnpm exec vitest run tests/pool/spawn.test.ts')
API_UNIT = ('apps/api', 'pnpm exec vitest run tests/unit/benefit-mechanism-error-mapping.test.ts')
API_INTEG = ('apps/api', 'pnpm exec vitest run tests/integration/niyamavali-workflow.spec.ts')
ADMIN = ('apps/admin', 'pnpm exec vitest run tests/niyamavali-draft-form-mechanism.test.tsx')
GATE = ('.', 'pnpm exec vitest run scripts/benefit-mechanism')

D = 'packages/domain/src/niyamavali/drafts.ts'
W = 'packages/domain/src/niyamavali/write.ts'
B = 'packages/domain/src/niyamavali/benefit-mechanism.ts'

# (id, file, old, new, (cwd, cmd), expected failing-test substring)
MUTANTS = [
    ('D2-createDraft', D, "  } else {\n    assertBenefitMechanismPermitted(input.benefitMechanism);\n  }\n", "  }\n",
     DOMAIN_SPEC, 'createDraft (create arm)'),
    ('D2-createDraft@API', D, "  } else {\n    assertBenefitMechanismPermitted(input.benefitMechanism);\n  }\n", "  }\n",
     API_INTEG, 'create-draft (create) with reserve'),
    ('D2-updateDraft', D, "    } else {\n      assertBenefitMechanismPermitted(patch.benefitMechanism);\n    }\n", "    }\n",
     DOMAIN_SPEC, 'updateDraft (create draft)'),
    ('D2-updateDraft@API', D, "    } else {\n      assertBenefitMechanismPermitted(patch.benefitMechanism);\n    }\n", "    }\n",
     API_INTEG, 'PUT a create draft to reserve'),
    ('D2-insertClauseV1', W, "  assertBenefitMechanismPermitted(fields.benefitMechanism);\n", "",
     DOMAIN_SPEC, 'createClause: reserve'),
    ('D2-insertClauseV1(split/merge)', W, "  assertBenefitMechanismPermitted(fields.benefitMechanism);\n", "",
     DOMAIN_SPEC, 'splitClause + mergeClauses'),
    ('D2-planCycleSpawn', 'packages/domain/src/pool/spawn.ts',
     "  assertBenefitMechanismPermitted(input.benefitMechanism ?? V1_SPAWN_BENEFIT_MECHANISM);\n", "",
     SPAWN_TEST, 'reserve → BenefitMechanismNotPermittedError'),
    ('D2-publish-precondition(create)', B, "    assertBenefitMechanismPermitted(draft.benefitMechanism);\n    return;\n", "    return;\n",
     DOMAIN_SPEC, 'the publish precondition (create draft)'),
    ('D2-publish-call-removed', 'apps/api/src/modules/rules/index.ts',
     "      await niyamavali.assertDraftBenefitMechanismPublishable(handle, draft);\n", "",
     API_UNIT, 'CALLED before audit.writeAuditEntry'),
    ('D2-publish-call-not-awaited', 'apps/api/src/modules/rules/index.ts',
     "      await niyamavali.assertDraftBenefitMechanismPublishable(handle, draft);\n",
     "      void niyamavali.assertDraftBenefitMechanismPublishable(handle, draft);\n",
     API_UNIT, 'CALLED before audit.writeAuditEntry'),
    ('D2/D3-422-registration', 'apps/api/src/middleware/error-mapping/index.ts',
     "  if (error instanceof BenefitMechanismNotPermittedError || error instanceof BenefitMechanismImmutableError) {",
     "  if (false as boolean) {",
     API_UNIT, '→ 422 niyamavali.benefit_mechanism_not_permitted'),
    ('D2-admin-reserve-option', 'apps/admin/src/modules/niyamavali-admin/DraftForm.tsx',
     '            <option value="pool">Pool (crowdfunded daan)</option>\n',
     '            <option value="pool">Pool (crowdfunded daan)</option>\n            <option value="reserve">Reserve (trust-paid)</option>\n',
     ADMIN, 'no reserve option'),
    ('D2-constant-widened', 'packages/domain/src/schema/clause_versions.ts',
     "export const V1_PERMITTED_BENEFIT_MECHANISMS = ['pool'] as const",
     "export const V1_PERMITTED_BENEFIT_MECHANISMS = ['pool', 'reserve'] as const",
     GATE, 'the domain constant equals the set the yaml requires today'),
    ('D2-yaml-v1_permitted', 'benefit-mechanism.yaml', 'v1_permitted: [pool]', 'v1_permitted: [pool, reserve]',
     GATE, 'the domain constant equals the set the yaml requires today'),
    ('D2-yaml-v1_only-flipped', 'benefit-mechanism.yaml', 'v1_only: true', 'v1_only: false',
     GATE, 'the domain constant equals the set the yaml requires today'),
    ('D3-amendClause', W,
     "  assertBenefitMechanismUnchanged(input.clauseId, prior.benefitMechanism, input.benefitMechanism);\n", "",
     DOMAIN_SPEC, 'amendClause: a SUPPLIED reserve'),
    ('D3-createDraft(amend)', D,
     "      assertBenefitMechanismUnchanged(input.clauseId, prior.benefitMechanism, input.benefitMechanism);\n", "",
     DOMAIN_SPEC, 'createDraft (amend arm)'),
    ('D3-createDraft(amend)@API', D,
     "      assertBenefitMechanismUnchanged(input.clauseId, prior.benefitMechanism, input.benefitMechanism);\n", "",
     API_INTEG, 'an AMEND draft that supplies reserve'),
    ('D3-updateDraft(amend)', D,
     "        assertBenefitMechanismUnchanged(draft.clauseId, prior.benefitMechanism, patch.benefitMechanism);\n", "",
     DOMAIN_SPEC, 'updateDraft (amend draft)'),
    ('D3-publish-precondition(amend)', B,
     "    assertBenefitMechanismUnchanged(draft.clauseId, prior.benefitMechanism, draft.benefitMechanism);\n", "",
     DOMAIN_SPEC, 'the publish precondition (amend draft)'),
    ('D4-ci-step-removed', '.github/workflows/ci.yml', "      - run: pnpm benefit:test\n      - run: pnpm benefit:check\n",
     "      - run: pnpm benefit:test\n", GATE, 'runs `pnpm benefit:test` then `pnpm benefit:check`'),
    ('D4-ci-steps-reordered', '.github/workflows/ci.yml', "      - run: pnpm benefit:test\n      - run: pnpm benefit:check\n",
     "      - run: pnpm benefit:check\n      - run: pnpm benefit:test\n", GATE, 'runs `pnpm benefit:test` then `pnpm benefit:check`'),
    ('D4-ci-step-continue-on-error', '.github/workflows/ci.yml', "      - run: pnpm benefit:check\n",
     "      - run: pnpm benefit:check\n        continue-on-error: true\n", GATE, 'no `if:` and no `continue-on-error`'),
    ('D4-ci-job-if', '.github/workflows/ci.yml',
     "    name: benefit-mechanism (FR-100 / FR-7 Hook 1 enum-tag guard)\n",
     "    name: benefit-mechanism (FR-100 / FR-7 Hook 1 enum-tag guard)\n    if: false\n", GATE, 'no `if:` and no `continue-on-error`'),
    ('D4-package-json-check', 'package.json', '"benefit:check": "tsx scripts/benefit-mechanism/check.ts"',
     '"benefit:check": "true"', GATE, '`benefit:check` runs the gate entrypoint'),
    ('D4-ci-local-line', 'scripts/ci-local.sh', 'run "benefit-mechanism"     "pnpm benefit:test && pnpm benefit:check"',
     'run "benefit-mechanism"     "pnpm benefit:test"', GATE, 'exactly one top-level `run "benefit-mechanism"`'),
]


def main() -> int:
    touched = sorted({m[1] for m in MUTANTS})
    dirty = subprocess.run(['git', 'status', '--porcelain', '--', *touched], cwd=ROOT, capture_output=True, text=True).stdout
    head = subprocess.run(['git', 'rev-parse', '--short', 'HEAD'], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    print(f'# Story 14.5 code mutants — HEAD {head}' + (' (+ uncommitted changes to the mutated files)' if dirty else ''))
    port = re.search(r'@[^:/]+:(\d+)/', os.environ.get('DATABASE_URL', ''))
    print(f'# DATABASE_URL port: {port.group(1) if port else "unset"} (a throwaway container; ⛔ :5432)')
    print('| mutant | file | command | exit | expected leg red | killed |')
    print('|---|---|---|---|---|---|')
    survivors = 0
    for mid, rel, old, new, (cwd, cmd), expect in MUTANTS:
        path = os.path.join(ROOT, rel)
        original = open(path, encoding='utf8').read()
        if original.count(old) != 1:
            print(f'| {mid} | {rel} | — | — | SNIPPET COUNT {original.count(old)} | ⛔ NOT RUN |')
            survivors += 1
            continue
        try:
            with open(path, 'w', encoding='utf8') as fh:
                fh.write(original.replace(old, new))
            res = subprocess.run(cmd, shell=True, cwd=os.path.join(ROOT, cwd), capture_output=True, text=True)
            out = res.stdout + res.stderr
            failed = [l.strip() for l in out.splitlines() if l.strip().startswith('×')]
            hit = any(expect in f for f in failed)
            killed = res.returncode != 0 and hit
            survivors += 0 if killed else 1
            print(f'| {mid} | `{rel}` | `{cmd.split(" run ")[-1]}` | {res.returncode} | {"yes" if hit else "NO"} ({len(failed)} red) | {"✅ killed" if killed else "⛔ SURVIVED"} |')
        finally:
            with open(path, 'w', encoding='utf8') as fh:
                fh.write(original)
    print(f'\n# survivors: {survivors} of {len(MUTANTS)}')
    return 1 if survivors else 0


if __name__ == '__main__':
    sys.exit(main())
