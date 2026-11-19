# Release review repair

Request: `bmad-release-review-repair-20261118`. Status: behavioral implementation after executed RED; independent evaluation, reviews, qualification and delivery acceptance remain pending.

The implementation loop calls a missing `bmad-release-judge`. Provide the project-owned `skills/release-review/SKILL.md` as an independent expert gate, explicitly discoverable in each documented executor's current worktree. Preserve exact upstream installation and existing numeric-story helper interfaces. This maintenance slug does not create a product epic or initialize that helper. The coordinator owns the private ledger and original evidence.

## Acceptance

| ID | Required result | Checks |
|---|---|---|
| M-AC1 | Explicit project skill discovery in Codex/OpenCode contracts and preflight; upstream trees unchanged | TD01/02/11 |
| M-AC2 | Fresh independent primary-medium judgment, accept or do-not-merge, over complete exact-candidate evidence and terminal CI | TD03/04/08/09 |
| M-AC3 | Base/head/tree/diff, contracts, original reviews, receipts and packet bound; AC map, dispositions, trace, deviations, specialists and ledger present | TD03–07 |
| M-AC4 | Substantive risk returns through coordinator to primary-high specialist; ten completed remediation waves and three completed rulings; no self-approval or reset | TD07/08/10 |
| M-AC5 | Actual frozen skill invocations and independent installed eval-runner grading; safe complete, incomplete, mismatched, stale and unresolved-blocker cases with original transcripts | TD08/09 |
| M-AC6 | Independent code/test/trace/infrastructure reviews; full loop, preflight and actual native hierarchy/project-skill invocation proof on changed controls | TD11–13 |
| M-AC7 | Minimal DOX/discovery, Actions pause, exact branch metadata; merge-commit ancestry supersedes stale rebase prose | TD01/11/14 |
| M-AC8 | Full candidate and postmerge capped lint/typecheck/build/unit/integration; archived evidence and owned ancestry-proven retirement | TD13/14 |

## Frozen interfaces

- `skills/release-review/assets/{packet,binding,ruling}.schema.json` define exact closed JSON structures. `skills/release-review/references/packet-contract.md` defines cross-field, provenance, limits and CLI requirements; `references/eval-handoff.md` defines executable test/evaluation handoff. The schemas use the existing contracts module's supported vocabulary; no generic schema engine is required.
- Proposed Python validator is replaced by dependency-free Node `scripts/validate-packet.mjs` within the skill, reusing `validate`, `boundReview` and `schemas.ruling` from the project contracts module. This avoids a second schema interpreter. The executable is now supplied; deterministic validity remains separate from judgment.
- Original maintenance review schemas are generated per registered worker with `boundReview(slot, head)`. Private bindings supply request/base/role/route/evidence. `ruling.schema.json` defines semantic judgment; existing `schemas.ruling` remains the separate numeric-story lifecycle submission format, without migration.
- Schema and contract byte hashes are recorded in private `run2/author-contract-result.json` after commit. Coordinator freezes candidate-specific binding and schema snapshots before dispatch; those private snapshots do not belong in Git.

## State guards

| From → to | Guard |
|---|---|
| design-ready → contracts-frozen | This spec, exact schemas, CLI and ownership frozen; counters unchanged |
| contracts-frozen → red-recorded | Fresh ATDD leaf executes actual failing checks through capped wrapper |
| red-recorded → candidate-frozen | Fresh implementation leaf; affected green checks; committed source |
| candidate-frozen → evidence-ready | Actual eval, four independent reviews, qualification and full regressions; obligations disposed |
| evidence-ready → ruling | Unchanged bindings, terminal CI, independent primary-medium; fewer than three prior rulings |
| ruling → accepted | Valid original accept, no blocking obligations or bootstrap circularity |
| ruling → remediation | Completed rejection recorded; primary-high specialist for substantive risk; remaining budgets |
| remediation → candidate-frozen | Completed consolidated fix/revalidation increments one wave; invalidate affected evidence |
| accepted → merged → closed | Exact candidate/base rechecked; merge commit; full postmerge evidence, archive, owned retirement |
| any premerge → fail-closed | Missing or stale required evidence, unreconciled owner, unresolved wave ten or rejected ruling three |

Append-only ledger identity and counters survive replacements; no wave eleven or ruling four. A valid third accept may proceed; exhausted bounds never force acceptance. This leaf does not advance the private ledger.

## Scope and handoff

Author contracts and fresh executed RED are preserved. Implementation covers only project skill/contracts/discovery/preflight/focused checks and DOX. No application, beta, device, secrets, dependencies, generated installation or devcontainer changes. No beta/application safety claim. Root separately owns PR747.

Existing test design is private `run2/test-design.md` and `test-design.json`; TD identifiers above retain its meaning. Full evidence, publication, merge and retirement remain coordinator/root responsibilities. The contracts stage executed no tests. Author tests and builder checks are recorded separately in private run2 receipts; no independent evaluation, review or ruling is implied.

The corrected interface retains JSON at 131072 bytes, allows non-JSON originals up to 262144 bytes (including exact root DOX), and preserves aggregate/count bounds. Executor-specific primary-medium means Sol medium on Codex and explicit DeepSeek1017#high high on OpenCode. Heterogeneous original reports remain immutable semantic evidence, with no invented generic machine parsers. Original RED and schema hashes remain retained in run2; interface corrections are recorded in implementation-interface-refreeze.json.

Evaluation handoff includes evals/cases.json and a generator that preserves real input originals and exact derived hashes. Generated copies are templates: coordinator must register fresh per-case native workers, re-freeze final bindings, invoke the skill and obtain separate installed-evaluator grading. No actual complete independent packet exists during authoring; synthetic fixtures establish only structural behavior.
