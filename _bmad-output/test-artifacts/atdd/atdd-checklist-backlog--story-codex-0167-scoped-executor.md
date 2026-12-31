---
runScope: 'story'
runKey: 'story-backlog--story-codex-0167-scoped-executor'
testMode: 'red'
testEntry: 'bmad-tea-automate'
workflowStatus: 'completed'
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04c-aggregate', 'step-05-validate-and-complete']
lastStep: 'step-05-validate-and-complete'
lastSaved: '2026-12-31'
storyId: 'story-codex-0167-scoped-executor.md'
storyKey: 'backlog--story-codex-0167-scoped-executor'
storyFile: '/workspace/.worktrees/backlog-status-synthetic-scope-20261230/_bmad-output/backlog/story-codex-0167-scoped-executor.md'
ticketRef: 'story-codex-0167-scoped-executor.md @ _bmad-output/backlog'
atddChecklistPath: '/workspace/.worktrees/backlog-status-synthetic-scope-20261230/_bmad-output/test-artifacts/atdd/atdd-checklist-backlog--story-codex-0167-scoped-executor.md'
generatedTestFiles:
  - 'scripts/tests/implementation-loop-synthetic-aliases.atdd.test.mjs'
test_mode: 'red'
test_operation: 'create'
auto_validate: true
auto_heal_failures: true
max_healing_iterations: 3
use_mcp_healing: false
healing_rounds_used: 0
unusable_criteria: 'exclude-from-coverage-and-record'
unusableCriteria: []
inputDocuments:
  - '_bmad-output/backlog/story-codex-0167-scoped-executor.md'
  - '_bmad-output/backlog/story-codex-0167-scoped-executor-plan.md'
  - '_bmad-output/test-artifacts/test-design/test-design-epic-maintain-the-implementation-loop-with-synthetic-aliases-and-reas.md'
  - 'AGENTS.md'
  - '_bmad-output/planning-artifacts/implementation-loop.md'
  - '.opencode/opencode.json'
  - 'scripts/implementation-loop-preflight.mjs'
  - 'scripts/tests/implementation-loop-preflight.test.mjs'
  - '/workspace/.agents/skills/bmod-tea/contracts/story-identity.md'
  - '/workspace/.agents/skills/bmod-tea/knowledge/data-factories.md'
  - '/workspace/.agents/skills/bmod-tea/knowledge/component-tdd.md'
  - '/workspace/.agents/skills/bmod-tea/knowledge/test-quality.md'
  - '/workspace/.agents/skills/bmod-tea/knowledge/test-healing-patterns.md'
unusable_criteria: 'halt'
unusableCriteria: []
acceptanceCriteria:
  - id: 'AC-1'
    idSource: 'generated'
    text: 'Given the tracked native configuration, when active Synthetic routes are enumerated, then every one uses a Synthetic-owned alias and no concrete hosted model ID remains in an active role binding.'
  - id: 'AC-2'
    idSource: 'generated'
    text: 'Given each role reasoning tier, when the current catalog is checked, then the configured level is provider-supported or an explicit documented provider-default fallback is used.'
  - id: 'AC-3'
    idSource: 'generated'
    text: 'Given an upstream alias-target change, when fresh qualification runs, then no tracked model-ID migration is needed and the new resolved target is recorded before product dispatch.'
  - id: 'AC-4'
    idSource: 'generated'
    text: 'Given missing aliases, unsupported levels, contradictory runtime evidence, or unexpected substitution, when preflight or canary runs, then product input is refused with a named failure.'
  - id: 'AC-5'
    idSource: 'generated'
    text: 'Given the completed change, when the capped verification and independent review finish, then existing hierarchy, permissions, frozen-route, evidence, and application/release boundaries remain intact.'
---

# ATDD Checklist: Maintain the implementation loop with Synthetic aliases and reasoning levels

## TDD Red Phase (Completed)

Five red-phase integration scaffolds generated through the sequential API/integration worker; the browser E2E worker owns zero criteria. All five leaves are skipped and each title maps to exactly one declared criterion. Each has an adjacent temporary red reason and a direct criterion-defining first assertion. No placeholder assertions or new fixtures are needed.

### Red validation

- testMode `red`; testOperation `create`; auto-validation enabled; healing budget three; zero healing rounds needed.
- Activated one criterion per disposable copy, preserving all assertions and production bytes. Each activation failed its criterion leaf with `AssertionError` for the absent intended behavior; the other four leaves remained skipped. All temporary copies were removed.
- AC-1: concrete hosted bindings failed the alias-only inventory.
- AC-2: stale `syn:small:vision` effort set `none/low/high/xhigh/max` failed the required `low/medium/xhigh` set.
- AC-3: the epic route's concrete native model failed equality with its alias request.
- AC-4: planted unknown alias failed to produce `alias-route-unknown:epic-orchestrator`.
- AC-5: narrow-high's legacy concrete model failed the required `syn:large:vision#high` binding.
- Initial scratch placement outside the source-relative import tree produced an import/setup error and was rejected as evidence; no assertion or production behavior was changed. A later receipt-format parser found indented TAP failures after exact inspection; the saved source-relative executions record all five intended failures in `/tmp/synthetic-aliases-red-20261231.log` (local disposable diagnostics, not a committed qualification receipt).
- Baseline source is PR #809 head `074d3274b4236bf5b91e50b16adac30e3c688f31`, with only story/test-design/red artifacts added.
- Generated 5 scaffolds; 5 criterion-specific failures observed; zero artifact repairs; persistent scaffolds remain skipped until the expand pass.

Five red-phase integration scaffolds generated through the sequential API/integration worker; the browser E2E worker owns zero criteria. All five leaves are skipped and each title maps to exactly one declared criterion. Each has an adjacent temporary red reason and a direct criterion-defining first assertion. No placeholder assertions or new fixtures are needed.

## Acceptance Criteria Coverage

- AC-1: alias-only active bindings — `scripts/tests/implementation-loop-synthetic-aliases.atdd.test.mjs`.
- AC-2: current provider-supported reasoning metadata.
- AC-3: stable tracked alias across resolved-target turnover.
- AC-4: named unknown-alias refusal.
- AC-5: distinct alias-backed independent-review and emergency routes.

## Next Steps (Task-by-Task Activation)

1. Remove `.skip` and the adjacent temporary red comment from a criterion being activated.
2. Run only that activated disposable copy through the red verifier; preserve every assertion and production source.
3. Confirm the first failure is the criterion-shaped assertion, then implement the route/validation change and run the capped expand lane.
4. Preserve unresolved intended red failures and never conceal an implementation defect with a weakened assertion.
5. Commit passing tests with their production and source-binding changes.
6. Run exact-source runtime preflight and the harmless native canary separately; no browser E2E scaffold is required for this tooling story.

## Implementation Guidance

Feature behavior to implement:

- Synthetic-owned aliases for all ten active role bindings, with resolved concrete targets restricted to dated evidence.
- Current alias reasoning capabilities and variant serialization.
- Fail-closed unknown alias, unsupported effort and contradictory/substituted runtime handling.
- Fresh alias-target qualification without tracked concrete model-ID migration.

UI components to implement: none.
Playwright Utils deviations: none.
Execution: SEQUENTIAL (API/integration → E2E empty result), baseline with no parallel speedup.
