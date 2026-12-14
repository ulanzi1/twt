# Leg 1b — ratified local-gate attestation (ADR-0017 ledger) for the `benefit-mechanism` job, per merge

Story 14.5, generated from Story 14.4's Leg 1b (`fr-100-schema-diff-verification-evidence/leg1b-ledger-attestation.md`).
**Developer-attested, not provider-attested** (ADR-0017 Consequences). Verdicts are **14.4's, carried unchanged** — this
file adds ONE question per row and decides nothing else.

Regenerate (repo root): `python3 -I _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/scripts/leg1b.py <scratch-dir> > _bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/leg1b-ledger-attestation.md`
(origin/main at generation: `d57ef856`; the ledger read is `sprint-status.yaml` at `33236f01`, the same as 14.4.)

**Method.** (1) 14.4's pipeline (`leg1b.py` → `final.py`, its scripts imported/run unchanged) is re-run and its output is
required to equal 14.4's committed 134-row table **byte-for-byte** — it does. (2) The window here starts at this gate's own
merge, `030fc430` (PR #27, Story 1.16d, 2026-06-16 15:19 IST), so 14.4's first row `eb02a532` (PR #26, Story 1.16c, 13:29 IST
the same day — merged before this gate existed) is dropped: **133 merges**, to the end of **2026-07-28 UTC**. (3) For every
ATTESTED-GATES / AMBIGUOUS row the WHOLE ledger entry the verdict came from is re-read (classifier rows: final.py's own
selection re-run and asserted equal to its output; 14.4 HAND rows: every entry with the hand-cited id that is about the
story and mentions `ci:local`). It is marked **names this job** iff its words contain `benefit-mechanism`, `benefit:check`
or `benefit:test` (case-insensitive), else **does not** — the words are quoted; nothing is inferred. ⚠ "Names this job" says
the entry NAMES it; read the quote for whether it names it as green in the reported run.

**Rule for ATTESTED-ALL.** An ATTESTED-ALL entry reports a whole-gate green `ci:local` run; `scripts/ci-local.sh` runs
`run "benefit-mechanism" "pnpm benefit:test && pnpm benefit:check"` — so ATTESTED-ALL attests this job too, as a rule, not because the entry names it.
Checked per merge: `ci-local.sh` at the merge contains that line for 44/44 ATTESTED-ALL merges (and for 131/133 merges in the window; absent at: 030fc430, e34d9a8a — the file does not exist before #29).

**BACK rows (PR #27 `030fc430` Story 1.16d, PR #28 `e34d9a8a` Story 1.17)** predate `ci:local` (PR #29, `480128e3`). 14.4
marks them BACK ("ADR-0017 §3 back-attests"), and 14.4-N2 records that ADR-0017 §3 cites ledger entries (`2026-06-17a`,
`2026-06-17b`) that do not hold what it cites. Both are carried as they stand — not re-decided here.

**Totals (133 merges; 105 story merges):** ATTESTED-GATES 46 · ATTESTED-ALL 44 · UN-ATTESTED 12 · BACK 2 · AMBIGUOUS 1 (= 105); n/a 28.
- **ATTESTED-GATES** — 46 story merges: *does not* 38 · *names this job* 8
- **AMBIGUOUS** — 1 story merges: *does not* 1
  - Of the 8 that *name this job*, hand-read (column "where"): the name sits INSIDE the reported `ci:local` result for 6 (4-2, 4-4, 5-5, 5-6, 5-7, 6-7); NOT inside it for 2 (4-3, 7-1) — see the words below. The mark stays the spec's mechanical one.
- **ATTESTED-ALL** — 44: attests this job by the rule above (not by naming it).
- **Supported attestations: 51** — 44 whole-gate results + 6 named ci:local results + 1 standalone result (4-3). **52 do not attest this job; 2 BACK rows remain separate.** 7-1 names another gate's twin, not a result for this job; its mechanical "names this job" mark is not an attestation.
- **UN-ATTESTED** 12 · **BACK** 2 — no attestation of this job (BACK as 14.4 states it).
- Merges that changed a **benefit-mechanism input** (first-parent diff over `packages/domain/migrations`, `packages/domain/seed`, `benefit-mechanism.yaml`, `scripts/benefit-mechanism`, `packages/contracts/src/rules/benefit-mechanism.ts`) with NO attestation of this job (UN-ATTESTED / AMBIGUOUS): 3-6b (4), 6-12 (3), 8-13 (2); non-story (n/a) merges that changed one: none; ATTESTED-GATES rows that *do not* name this job and changed one: 3-2 (7), 3-10 (2), 4-7 (2), 4-8 (2), 5-2 (2), 5-3 (3), 5-4 (6), 5-8 (2), 6-1 (2), 6-8 (3), 6-16 (2), 7-3 (2), 8-1 (2), 8-4 (2), 8-6 (2), 9-4 (2), 10-1 (2); ATTESTED-GATES rows that name it but NOT in the ci:local result and changed one: 4-3 (2), 7-1 (3). For the first three groups and 7-1 the ledger does not attest this job, and its evidence is Leg 2 (replay) alone; 4-3 separately reports `benefit:check` / `benefit:test` results and counts as a standalone attestation, not a named ci:local result.
- Every cited entry's text occurs unchanged in today's `sprint-status.yaml`: True.

The date column is the **IST** commit date (14.4's); the window is cut in UTC. "BM inputs" = files changed under the paths above
(this gate's inputs — NOT 14.4's schema-diff scan roots).

| Merge (first parent) | Date | Story / kind | BM inputs changed | Verdict (14.4) | Ledger entry | This job |
|---|---|---|---|---|---|---|
| `030fc430` | 2026-06-16 | 1-16d | 6 | **BACK** | — | — |
| `e34d9a8a` | 2026-06-17 | 1-17 | 0 | **BACK** | — | — |
| `480128e3` | 2026-06-17 | other: Local CI mirror — pnpm ci:local + pre-pu | 0 | **n/a** | — | — |
| `455087ea` | 2026-06-20 | chore: epic-1-retro-code-review-ai1-ai9 | 0 | **n/a** | — | — |
| `10b625b1` | 2026-06-20 | 2-1 | 0 | **ATTESTED-GATES** | `2026-06-20` | **does not** |
| `74c36510` | 2026-06-20 | 2-2 | 0 | **ATTESTED-GATES** | `2026-06-20` | **does not** |
| `d405fe49` | 2026-06-21 | 2-3 | 6 | **ATTESTED-ALL** | `2026-06-21` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `6c8db12d` | 2026-06-21 | 2-4 | 3 | **ATTESTED-ALL** | `2026-06-21` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `527cf9a2` | 2026-06-21 | other: ADR-0010 ratified: Cloudflare edge/WAF D | 0 | **n/a** | — | — |
| `142e6444` | 2026-06-21 | 2-5 | 0 | **ATTESTED-ALL** | `2026-06-21` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `bd6e792e` | 2026-06-22 | other: ADR ratification batch: 18 ADRs ratified | 0 | **n/a** | — | — |
| `6cf3b014` | 2026-06-23 | other: Draft trustee credential-loss & Super-Ad | 0 | **n/a** | — | — |
| `f247e6d6` | 2026-06-23 | other: SA-5: elevate Super-Admin separation of  | 0 | **n/a** | — | — |
| `f168b23c` | 2026-06-23 | other: Trustee consent session 2026-06-23: 9 ru | 0 | **n/a** | — | — |
| `5bfc19ba` | 2026-06-23 | other: Prep deploy+rollback execution-validatio | 0 | **n/a** | — | — |
| `58cae352` | 2026-06-24 | other: Draft R1–R5 Phase-0 framework ratificati | 0 | **n/a** | — | — |
| `278805ee` | 2026-06-24 | 2-6 | 3 | **ATTESTED-ALL** | `2026-06-24` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `7c68963c` | 2026-06-24 | 2-6 | 0 | **ATTESTED-ALL** | `2026-06-24` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `7603b12b` | 2026-06-24 | 2-7 | 3 | **ATTESTED-ALL** | `2026-06-24` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `29d5a374` | 2026-06-24 | 2-6 | 0 | **ATTESTED-ALL** | `2026-06-24` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `bab44654` | 2026-06-24 | other: chore: flip sprint-status 2.6 → done | 0 | **n/a** | — | — |
| `92e08061` | 2026-06-24 | other: chore: ratify ADR-0022/0023/0024 + apply | 0 | **n/a** | — | — |
| `aa34a082` | 2026-06-24 | retro: Epic 2 retrospective + retire AI-cadence | 0 | **n/a** | — | — |
| `56fff0ee` | 2026-06-24 | ai-2-2 | 0 | **UN-ATTESTED** | — | — |
| `f974689b` | 2026-06-24 | ai-2-3 | 0 | **UN-ATTESTED** | — | — |
| `8a741d16` | 2026-06-24 | 3-1 | 3 | **ATTESTED-ALL** | `2026-06-24` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `01097f56` | 2026-06-25 | 3-2 | 7 | **ATTESTED-GATES** | `2026-06-25` | **does not** |
| `b005ca1d` | 2026-06-26 | 3-3a | 2 | **ATTESTED-ALL** | `2026-06-25` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `eb79e389` | 2026-06-26 | 3-3b | 2 | **ATTESTED-ALL** | `2026-06-26` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `a90b40ba` | 2026-06-26 | other: chore: flip 3-3b → done in sprint-status | 0 | **n/a** | — | — |
| `4b68c060` | 2026-06-27 | 3-4 | 2 | **ATTESTED-ALL** | `2026-06-27` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `bdef1a38` | 2026-06-27 | 3-5 | 4 | **ATTESTED-ALL** | `2026-06-27` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `ce68cd5c` | 2026-06-28 | 3-6a | 0 | **ATTESTED-GATES** | `2026-06-28` | **does not** |
| `5575641a` | 2026-06-29 | 3-6b | 4 | **UN-ATTESTED** | `2026-06-28` | no attestation (14.4: UN-ATTESTED) — its entry names the job without a ci:local result; see below |
| `140b8b53` | 2026-06-29 | other: test: fix two pre-existing live-DB integ | 0 | **n/a** | — | — |
| `78fe76d8` | 2026-06-29 | other: chore: upgrade BMad 6.7.1 → 6.9.0 (#53) | 0 | **n/a** | — | — |
| `e8edc7af` | 2026-06-29 | 3-7 | 0 | **ATTESTED-GATES** | `2026-06-29` | **does not** |
| `da83122b` | 2026-06-30 | 3-8 | 3 | **ATTESTED-ALL** | `2026-06-30` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `3e85cfab` | 2026-07-01 | 3-9 | 3 | **ATTESTED-ALL** | `2026-07-01` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `66dd3253` | 2026-07-01 | other: chore: flip 3-9-life-events-panel → done | 0 | **n/a** | — | — |
| `46149009` | 2026-07-02 | 3-10 | 2 | **ATTESTED-GATES** | `2026-07-02` | **does not** |
| `67d954db` | 2026-07-02 | other: chore: flip 3-10-voluntary-withdrawal →  | 0 | **n/a** | — | — |
| `ff3e06a2` | 2026-07-02 | 3-11 | 2 | **ATTESTED-ALL** | `2026-07-02` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `39438d83` | 2026-07-03 | 3-12 | 2 | **ATTESTED-ALL** | `2026-07-02` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `a60edd4a` | 2026-07-03 | 4-1 | 0 | **ATTESTED-GATES** | `2026-07-03` | **does not** |
| `5ad5e6a1` | 2026-07-03 | 4-2 | 2 | **ATTESTED-GATES** | `2026-07-03` | **names this job** — in the ci:local result |
| `6db32bc3` | 2026-07-03 | 4-3 | 2 | **ATTESTED-GATES** | `2026-07-03` | **names this job** — NOT in the ci:local result |
| `2a95c602` | 2026-07-03 | 4-4 | 2 | **ATTESTED-GATES** | `2026-07-03` | **names this job** — in the ci:local result |
| `87a197fd` | 2026-07-04 | 4-5 | 2 | **ATTESTED-ALL** | `2026-07-04` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `1d62ed40` | 2026-07-04 | 4-6 | 0 | **ATTESTED-GATES** | `2026-07-04` | **does not** |
| `d08ca874` | 2026-07-04 | 4-7 | 2 | **ATTESTED-GATES** | `2026-07-04` | **does not** |
| `cfc1ac50` | 2026-07-05 | 4-8 | 2 | **ATTESTED-GATES** | `2026-07-04` | **does not** |
| `e953c363` | 2026-07-05 | docs: trustee-consent-session-2026-07-05 | 0 | **n/a** | — | — |
| `c19a95f3` | 2026-07-05 | ai-4-3 | 0 | **UN-ATTESTED** | — | — |
| `5557cda5` | 2026-07-05 | retro: Epic 4 retrospective 2026-07-05: retro d | 0 | **n/a** | — | — |
| `aaa2a501` | 2026-07-05 | 5-1 | 0 | **ATTESTED-GATES** | `2026-07-05` | **does not** |
| `efa418d5` | 2026-07-05 | 5-2 | 2 | **ATTESTED-GATES** | `2026-07-05` | **does not** |
| `e4d49a87` | 2026-07-06 | 5-3 | 3 | **ATTESTED-GATES** | `2026-07-06` | **does not** |
| `53e1988a` | 2026-07-06 | 5-4 | 6 | **ATTESTED-GATES** | `2026-07-06` | **does not** |
| `6033f8eb` | 2026-07-06 | 5-5 | 5 | **ATTESTED-GATES** | `2026-07-06` | **names this job** — in the ci:local result |
| `64b1961a` | 2026-07-07 | 5-6 | 2 | **ATTESTED-GATES** | `2026-07-06` | **names this job** — in the ci:local result |
| `ad05d8c9` | 2026-07-07 | 5-7 | 0 | **ATTESTED-GATES** | `2026-07-07` | **names this job** — in the ci:local result |
| `20974665` | 2026-07-07 | 5-8 | 2 | **ATTESTED-GATES** | `2026-07-07` | **does not** |
| `e9384937` | 2026-07-08 | 5-9 | 0 | **UN-ATTESTED** | — | — |
| `74dd4eee` | 2026-07-08 | ai-5-1 | 0 | **UN-ATTESTED** | — | — |
| `c6a3ceac` | 2026-07-08 | chore: ai-5-2-live-dispatch-integration-test | 0 | **n/a** | — | — |
| `1fbc3d2a` | 2026-07-08 | chore: ai-5-3-compensating-audit-mechanization | 0 | **n/a** | — | — |
| `ba629c0d` | 2026-07-08 | 6-1 | 2 | **ATTESTED-GATES** | `2026-07-08` | **does not** |
| `67aff3eb` | 2026-07-08 | 6-2 | 0 | **ATTESTED-ALL** | `2026-07-08` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `0c71f7bd` | 2026-07-09 | 6-3 | 0 | **ATTESTED-ALL** | `2026-07-09` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `b49ff66e` | 2026-07-09 | 6-4 | 2 | **ATTESTED-ALL** | `2026-07-09` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `8ce008d7` | 2026-07-10 | 6-5 | 2 | **ATTESTED-ALL** | `2026-07-09` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `126f280b` | 2026-07-10 | 6-6 | 2 | **ATTESTED-ALL** | `2026-07-10` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `5697e429` | 2026-07-10 | 6-7 | 2 | **ATTESTED-GATES** | `2026-07-10` | **names this job** — in the ci:local result |
| `96c29f1f` | 2026-07-11 | 6-8 | 3 | **ATTESTED-GATES** | `2026-07-11` | **does not** |
| `1a918ff3` | 2026-07-11 | 6-9 | 2 | **ATTESTED-ALL** | `2026-07-11` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `1161b572` | 2026-07-11 | 6-10 | 0 | **AMBIGUOUS** | `2026-07-11` | **does not** |
| `1d0ac1a2` | 2026-07-12 | 6-11 | 2 | **ATTESTED-ALL** | `2026-07-12` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `dedd46d5` | 2026-07-12 | 6-12 | 3 | **UN-ATTESTED** | — | — |
| `14c4992e` | 2026-07-13 | 6-13 | 2 | **ATTESTED-ALL** | `2026-07-13` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `7d1677f6` | 2026-07-14 | 6-14 | 6 | **ATTESTED-ALL** | `2026-07-14` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `1013eba6` | 2026-07-15 | 6-15 | 3 | **ATTESTED-ALL** | `2026-07-15` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `e7b4957e` | 2026-07-16 | 6-16 | 2 | **ATTESTED-GATES** | `2026-07-16` | **does not** |
| `cb16da6e` | 2026-07-16 | retro: Epic 6 retrospective — 16/16 done; 5 act | 0 | **n/a** | — | — |
| `8d9c40f2` | 2026-07-17 | ai-6-1 | 0 | **UN-ATTESTED** | — | — |
| `4fa669a3` | 2026-07-17 | ai-6-4 | 0 | **UN-ATTESTED** | — | — |
| `e982f8e1` | 2026-07-17 | ai-6-3 | 0 | **UN-ATTESTED** | — | — |
| `b6da4060` | 2026-07-17 | ai-6-2 | 0 | **ATTESTED-GATES** | `2026-07-17` | **does not** |
| `b06e1909` | 2026-07-17 | 7-1 | 3 | **ATTESTED-GATES** | `2026-07-17` | **names this job** — NOT in the ci:local result |
| `4e7a01fd` | 2026-07-17 | 7-2 | 2 | **ATTESTED-ALL** | `2026-07-17` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `cac48977` | 2026-07-17 | 7-3 | 2 | **ATTESTED-GATES** | `2026-07-17` | **does not** |
| `d9a73879` | 2026-07-18 | ai-7-1 | 0 | **UN-ATTESTED** | — | — |
| `05a8d500` | 2026-07-18 | 7-4 | 0 | **ATTESTED-ALL** | `2026-07-18` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `d97a9a3c` | 2026-07-18 | 7-5 | 4 | **ATTESTED-ALL** | `2026-07-18` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `0b7f8199` | 2026-07-19 | 7-6 | 0 | **ATTESTED-GATES** | `2026-07-18` | **does not** |
| `b7bbc869` | 2026-07-19 | ai-7-2 | 0 | **ATTESTED-ALL** | `2026-07-19` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `97518bfb` | 2026-07-19 | 7-7 | 0 | **ATTESTED-ALL** | `2026-07-19` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `3768b210` | 2026-07-19 | 7-8 | 0 | **ATTESTED-GATES** | `2026-07-19` | **does not** |
| `56e92a7f` | 2026-07-19 | 7-9 | 0 | **ATTESTED-GATES** | `2026-07-19` | **does not** |
| `63fa6efa` | 2026-07-20 | 7-10 | 0 | **ATTESTED-ALL** | `2026-07-20` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `6d47430c` | 2026-07-20 | retro: Merge pull request #115 from ulanzi1/cho | 0 | **n/a** | — | — |
| `5bb4d83e` | 2026-07-20 | chore: adr-0031-ratification | 0 | **n/a** | — | — |
| `6ec115f0` | 2026-07-20 | 8-1 | 2 | **ATTESTED-GATES** | `2026-07-20` | **does not** |
| `b5128a9a` | 2026-07-20 | 8-2 | 0 | **ATTESTED-ALL** | `2026-07-20` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `00a82ab8` | 2026-07-21 | 8-3 | 0 | **ATTESTED-ALL** | `2026-07-20` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `1086ab9c` | 2026-07-21 | 8-4 | 2 | **ATTESTED-GATES** | `2026-07-21` | **does not** |
| `6b2c0429` | 2026-07-21 | 8-5 | 0 | **ATTESTED-GATES** | `2026-07-21` | **does not** |
| `cdd5c136` | 2026-07-22 | 8-13 | 2 | **UN-ATTESTED** | — | — |
| `7f4f3414` | 2026-07-23 | 8-6 | 2 | **ATTESTED-GATES** | `2026-07-22` | **does not** |
| `b5f1d673` | 2026-07-23 | fix: mobile-emulator-run | 0 | **n/a** | — | — |
| `ba175f1f` | 2026-07-23 | 8-7 | 0 | **ATTESTED-ALL** | `2026-07-23` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `1e8a89a4` | 2026-07-24 | 8-8 | 0 | **ATTESTED-ALL** | `2026-07-23` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `bb6712bd` | 2026-07-24 | 8-9 | 2 | **ATTESTED-ALL** | `2026-07-24` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `554fcdf9` | 2026-07-24 | 8-10 | 0 | **ATTESTED-ALL** | `2026-07-24` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `3a3bbe06` | 2026-07-25 | 8-11 | 0 | **ATTESTED-ALL** | `2026-07-25` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `81225908` | 2026-07-25 | 8-12 | 0 | **ATTESTED-ALL** | `2026-07-25` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `11409fdf` | 2026-07-25 | fix: 8-11-helpline-hi-tone-revision | 0 | **n/a** | — | — |
| `5237b89b` | 2026-07-25 | retro: epic-8 | 0 | **n/a** | — | — |
| `4cd150b0` | 2026-07-25 | ai-8-3 | 0 | **ATTESTED-GATES** | `2026-07-25` | **does not** |
| `c79adeca` | 2026-07-26 | 9-1 | 0 | **ATTESTED-GATES** | `2026-07-25` | **does not** |
| `43eda589` | 2026-07-26 | 9-2 | 0 | **ATTESTED-GATES** | `2026-07-26` | **does not** |
| `d5c1f7a0` | 2026-07-26 | 9-3 | 0 | **ATTESTED-GATES** | `2026-07-26` | **does not** |
| `6605fb84` | 2026-07-26 | 9-4 | 2 | **ATTESTED-GATES** | `2026-07-26` | **does not** |
| `f5f7e930` | 2026-07-27 | 9-5 | 0 | **ATTESTED-GATES** | `2026-07-26` | **does not** |
| `925874c4` | 2026-07-27 | 9-6 | 0 | **ATTESTED-ALL** | `2026-07-27` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `6e534046` | 2026-07-27 | 9-7 | 0 | **ATTESTED-ALL** | `2026-07-27` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `b0ed90c9` | 2026-07-27 | 9-8 | 0 | **ATTESTED-ALL** | `2026-07-27` | attests by rule (whole-gate green; ci-local.sh runs it) |
| `939d6742` | 2026-07-28 | 9-9 | 0 | **ATTESTED-GATES** | `2026-07-28` | **does not** |
| `257aa3bb` | 2026-07-28 | 9-10 | 0 | **ATTESTED-GATES** | `2026-07-28c` | **does not** |
| `00921a11` | 2026-07-28 | 9-11 | 0 | **ATTESTED-GATES** | `2026-07-28g` | **does not** |
| `b3122319` | 2026-07-28 | 9-12 | 0 | **ATTESTED-GATES** | `2026-07-28k` | **does not** |
| `d3f0485e` | 2026-07-28 | retro: Merge pull request #146 from ulanzi1/doc | 0 | **n/a** | — | — |
| `60aaacfc` | 2026-07-29 | 10-1 | 2 | **ATTESTED-GATES** | `2026-07-28n` | **does not** |

## The words — every ATTESTED-GATES / AMBIGUOUS row (and UN-ATTESTED rows whose entry names the job)

Each mention of `benefit-mechanism` / `benefit:check` / `benefit:test` in the cited entry, with ~90 characters either side.
"(no mention)" = the whole entry was searched and none occurs. Entry index = position in `entries.parse(ledger)` (ids are not unique).

### `10b625b1` 2-1 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1807 `2026-06-20` (1779 chars) — **does not** (no mention)

### `74c36510` 2-2 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1806 `2026-06-20` (6955 chars) — **does not** (no mention)

### `01097f56` 3-2 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1780 `2026-06-25` (1911 chars) — **does not** (no mention)

### `ce68cd5c` 3-6a — ATTESTED-GATES — does not
Entry located by: 14.4 HAND row — every entry `2026-06-28` about 3-6a that mentions ci:local (2).
- entry #1762 `2026-06-28` (1772 chars) — **does not** (no mention)
- entry #1763 `2026-06-28` (2889 chars) — **does not** (no mention)

### `5575641a` 3-6b — UN-ATTESTED — no attestation
- entry #1760 `2026-06-28` (2765 chars) — **names this job**
  - …-409, status, 401) — ALL green; login-wall (3) green; gates green (member-state-invariant/benefit-mechanism/friction-budget/schema-diff/pii-scrape/microcopy/contracts-determinism/i18n-parity). PRE-…
- entry #1761 `2026-06-28` (2898 chars) — **does not** (no mention)

### `e8edc7af` 3-7 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1758 `2026-06-29` (2878 chars) — **does not** (no mention)

### `46149009` 3-10 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1748 `2026-07-02` (2657 chars) — **does not** (no mention)

### `a60edd4a` 4-1 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1738 `2026-07-03` (3676 chars) — **does not** (no mention)

### `5ad5e6a1` 4-2 — ATTESTED-GATES — names this job
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
Where (hand-read): inside the ci:local result: "pnpm ci:local 17/17 static gates GREEN (incl. benefit-mechanism/domain-invariants/member-state-invariant)" (also a separate "benefit:check GREEN with teeth (12 records, every pool)").
- entry #1736 `2026-07-03` (4016 chars) — **names this job**
  - …ence DATA) at the SAME pinned instant → AI-3-2 preserved, NOT a TOCTOU. Gate seam scripts/benefit-mechanism/seed-records.test.ts updated 6→12 records; benefit:check GREEN with teeth (12 records, ev…
  - …a TOCTOU. Gate seam scripts/benefit-mechanism/seed-records.test.ts updated 6→12 records; benefit:check GREEN with teeth (12 records, every pool). NO architecture/PRD/ADR edit (property-driven;…
  - …integration specs, DATABASE_URL on :5433); pnpm ci:local 17/17 static gates GREEN (incl. benefit-mechanism/domain-invariants/member-state-invariant); only failure = PRE-EXISTING @twt/jobs member-r…

### `6db32bc3` 4-3 — ATTESTED-GATES — names this job
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
Where (hand-read): NOT inside the ci:local result: separate "benefit:check GREEN with teeth (14 records, every pool)" and "benefit:test 48/48", then "pnpm ci:local 17/17 gates GREEN" with no job list.
- entry #1733 `2026-07-03` (4708 chars) — **names this job**
  - …pute-then-zero-re-audit). TASK 6: gate seed-records.test.ts bumped 12→14 + r8-a/r8-b ids; benefit:check GREEN with teeth (14 records, every pool). RECORDED-NOT-RESOLVED: R8(A) encodes FR-10 can…
  - …lint/typecheck GREEN + test 71/71 (incl. 2 new R8 integration specs, DATABASE_URL :5433); benefit:test 48/48; pnpm ci:local 17/17 gates GREEN incl. integration-tests, ONLY failure = DOCUMENTED…

### `2a95c602` 4-4 — ATTESTED-GATES — names this job
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
Where (hand-read): inside the ci:local result: "pnpm ci:local 17/18 jobs GREEN incl integration-tests/benefit-mechanism" (also separate "benefit:check GREEN with teeth (20 records, all pool)", "benefit:test 48/48").
- entry #1730 `2026-07-03` (5614 chars) — **names this job**
  - …ASK 7: seed-records.test.ts 14→20 + 6 new sorted clause_ids + Story-4.4 note. VALIDATION: benefit:check GREEN with teeth (20 records, all pool); engine lint/typecheck GREEN; DATABASE_URL :5433…
  - …ne lint/typecheck GREEN; DATABASE_URL :5433 engine test 110/110 (incl 6 new integration); benefit:test 48/48; pnpm ci:local 17/18 jobs GREEN incl integration-tests/benefit-mechanism — the LONE…
  - …w integration); benefit:test 48/48; pnpm ci:local 17/18 jobs GREEN incl integration-tests/benefit-mechanism — the LONE test(unit) failure = DOCUMENTED-INNOCENT @twt/admin integrity-page.test.tsx as…

### `1d62ed40` 4-6 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1723 `2026-07-04` (2606 chars) — **does not** (no mention)

### `d08ca874` 4-7 — ATTESTED-GATES — does not
Entry located by: 14.4 HAND row — every entry `2026-07-04` about 4-7 that mentions ci:local (1).
- entry #1717 `2026-07-04` (2027 chars) — **does not** (no mention)

### `cfc1ac50` 4-8 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1712 `2026-07-04` (2113 chars) — **does not** (no mention)

### `aaa2a501` 5-1 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1708 `2026-07-05` (2755 chars) — **does not** (no mention)

### `efa418d5` 5-2 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1705 `2026-07-05` (3767 chars) — **does not** (no mention)

### `e4d49a87` 5-3 — ATTESTED-GATES — does not
Entry located by: 14.4 HAND row — every entry `2026-07-06` about 5-3 that mentions ci:local (1).
- entry #1698 `2026-07-06` (1908 chars) — **does not** (no mention)

### `53e1988a` 5-4 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1692 `2026-07-06` (3870 chars) — **does not** (no mention)

### `6033f8eb` 5-5 — ATTESTED-GATES — names this job
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
Where (hand-read): inside the ci:local result: "Merge gate pnpm ci:local: all 18 static/structural/determinism gates GREEN (… microcopy/benefit-mechanism/tokens-theme)".
- entry #1689 `2026-07-06` (4097 chars) — **names this job**
  - …on-budget/pii-scrape/access-wrapper/domain-invariants/member-state/kyc-boundary/microcopy/benefit-mechanism/tokens-theme); the test + integration-tests turbo jobs hit ONLY the DOCUMENTED member-ren…

### `64b1961a` 5-6 — ATTESTED-GATES — names this job
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
Where (hand-read): inside the ci:local result: "Merge gate pnpm ci:local (DB :5433): all 18 static/structural/determinism gates GREEN (… microcopy/benefit-mechanism/tokens-theme)".
- entry #1686 `2026-07-06` (4093 chars) — **names this job**
  - …on-budget/pii-scrape/access-wrapper/domain-invariants/member-state/kyc-boundary/microcopy/benefit-mechanism/tokens-theme); touched suites all pass with DB (domain 592, channels 135, api 366 incl. t…

### `ad05d8c9` 5-7 — ATTESTED-GATES — names this job
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
Where (hand-read): inside the ci:local result: "Merge gate pnpm ci:local (DB :5433): all 19 static/structural/determinism/integration gates GREEN (… schema-diff/benefit-mechanism/microcopy …)".
- entry #1684 `2026-07-07` (3896 chars) — **names this job**
  - …annels-determinism/crypto/tokens-theme/i18n-parity/pii-scrape/friction-budget/schema-diff/benefit-mechanism/microcopy/domain-invariants/member-state/kyc-boundary/access-wrapper/determinism-replay/i…

### `20974665` 5-8 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1681 `2026-07-07` (3204 chars) — **does not** (no mention)

### `ba629c0d` 6-1 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1674 `2026-07-08` (2520 chars) — **does not** (no mention)

### `5697e429` 6-7 — ATTESTED-GATES — names this job
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
Where (hand-read): inside the ci:local result: "`pnpm ci:local` (DATABASE_URL :5433): EVERY invariant gate green (… crypto/tokens/microcopy/benefit-mechanism/contracts-determinism …)".
- entry #1657 `2026-07-10` (6029 chars) — **names this job**
  - …budget, access-wrapper, determinism-replay, channels-determinism, crypto/tokens/microcopy/benefit-mechanism/contracts-determinism/kyc-provider-boundary); the ONLY non-green line was a 5000ms timeou…

### `96c29f1f` 6-8 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1650 `2026-07-11` (2172 chars) — **does not** (no mention)

### `1161b572` 6-10 — AMBIGUOUS — does not
Entry located by: 14.4 HAND row — every entry `2026-07-11` about 6-10 that mentions ci:local (1).
- entry #1644 `2026-07-11` (5704 chars) — **does not** (no mention)

### `e7b4957e` 6-16 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1609 `2026-07-16` (3263 chars) — **does not** (no mention)

### `b6da4060` ai-6-2 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1605 `2026-07-17` (3019 chars) — **does not** (no mention)

### `b06e1909` 7-1 — ATTESTED-GATES — names this job
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
Where (hand-read): NOT a result for this job: "pool-support-category-invariant (no-death-branch, twin of benefit-mechanism, …)" names ANOTHER gate by analogy; the ci:local result ("ALL 24 structural/determinism gates GREEN incl. the two new pool gates") does not list benefit-mechanism.
- entry #1602 `2026-07-17` (3709 chars) — **names this job**
  - …or-only, twin of claim-state) + pool-support-category-invariant (no-death-branch, twin of benefit-mechanism, scoped to POOL-ENGINE surface w/ standing per-epic scope-extension convention documented…

### `cac48977` 7-3 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1594 `2026-07-17` (3216 chars) — **does not** (no mention)

### `0b7f8199` 7-6 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1581 `2026-07-18` (2632 chars) — **does not** (no mention)

### `3768b210` 7-8 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1571 `2026-07-19` (4248 chars) — **does not** (no mention)

### `56e92a7f` 7-9 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1568 `2026-07-19` (3651 chars) — **does not** (no mention)

### `6ec115f0` 8-1 — ATTESTED-GATES — does not
Entry located by: 14.4 HAND row — every entry `2026-07-20` about 8-1 that mentions ci:local (1).
- entry #1561 `2026-07-20` (2052 chars) — **does not** (no mention)

### `1086ab9c` 8-4 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1552 `2026-07-21` (6720 chars) — **does not** (no mention)

### `6b2c0429` 8-5 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1549 `2026-07-21` (4709 chars) — **does not** (no mention)

### `7f4f3414` 8-6 — ATTESTED-GATES — does not
Entry located by: 14.4 HAND row — every entry `2026-07-22` about 8-6 that mentions ci:local (1).
- entry #1543 `2026-07-22` (3533 chars) — **does not** (no mention)

### `4cd150b0` ai-8-3 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1520 `2026-07-25` (2598 chars) — **does not** (no mention)

### `c79adeca` 9-1 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1516 `2026-07-25` (684 chars) — **does not** (no mention)

### `43eda589` 9-2 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1512 `2026-07-26` (894 chars) — **does not** (no mention)

### `d5c1f7a0` 9-3 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1508 `2026-07-26` (1562 chars) — **does not** (no mention)

### `6605fb84` 9-4 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1505 `2026-07-26` (1403 chars) — **does not** (no mention)

### `f5f7e930` 9-5 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1501 `2026-07-26` (1561 chars) — **does not** (no mention)

### `939d6742` 9-9 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1489 `2026-07-28` (1845 chars) — **does not** (no mention)

### `257aa3bb` 9-10 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1486 `2026-07-28c` (3690 chars) — **does not** (no mention)

### `00921a11` 9-11 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1482 `2026-07-28g` (1719 chars) — **does not** (no mention)

### `b3122319` 9-12 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1478 `2026-07-28k` (1970 chars) — **does not** (no mention)

### `60aaacfc` 10-1 — ATTESTED-GATES — does not
Entry located by: final.py's own selection (re-run; entry id + quote equal 14.4's out.json).
- entry #1475 `2026-07-28n` (1578 chars) — **does not** (no mention)

## Addendum — the three PRs merged 2026-07-30 with no CI run (ADR-0017 still in force) — separately labelled

Outside the 2026-06-16 … 07-28 window; 14.4's verdicts (all ATTESTED-GATES) carried unchanged; the same question asked of the
entries 14.4 cites for each.

| PR | Story | Verdict (14.4) | Entries | This job |
|---|---|---|---|---|
| #151 | 10-4 | **ATTESTED-GATES** | `2026-07-30a` | **does not** |
| #153 | 10-5 | **ATTESTED-GATES** | `2026-07-30d`, `2026-07-30e` | **does not** |
| #154 | 10-6 | **ATTESTED-GATES** | `2026-07-30g`, `2026-07-30h` | **does not** |

- #151 entry #1466 `2026-07-30a` — **does not** (no mention)
- #153 entry #1462 `2026-07-30e` — **does not** (no mention)
- #153 entry #1463 `2026-07-30d` — **does not** (no mention)
- #154 entry #1459 `2026-07-30h` — **does not** (no mention)
- #154 entry #1460 `2026-07-30g` — **does not** (no mention)
