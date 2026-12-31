---
runScope: 'epic'
runKey: 'epic-maintain-the-implementation-loop-with-synthetic-aliases-and-reas'
workflowStatus: 'completed'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
nextStep: ''
lastSaved: '2026-12-31'
inputDocuments:
  - '_bmad-output/backlog/story-codex-0167-scoped-executor-plan.md'
  - 'AGENTS.md'
  - '_bmad-output/planning-artifacts/implementation-loop.md'
  - '.opencode/opencode.json'
  - 'scripts/implementation-loop-preflight.mjs'
  - 'scripts/tests/implementation-loop-preflight.test.mjs'
  - 'scripts/dev/test-loop.sh'
  - '/tmp/synthetic-models-20261231.json'
  - '/workspace/.agents/skills/bmod-tea/knowledge/risk-governance.md'
  - '/workspace/.agents/skills/bmod-tea/knowledge/probability-impact.md'
  - '/workspace/.agents/skills/bmod-tea/knowledge/test-levels-framework.md'
  - '/workspace/.agents/skills/bmod-tea/knowledge/test-priorities-matrix.md'
  - '/workspace/.agents/skills/bmod-tea/knowledge/nfr-criteria.md'
  - '/workspace/.agents/skills/bmod-tea/knowledge/playwright-cli.md'
---

# Step 1: Detect mode and prerequisites

- Mode: epic-level, using the approved standalone story requirements and acceptance criteria.
- Scope: Maintain the implementation loop with Synthetic aliases and reasoning levels.
- Run identity uses the stable slug derived from that title.
- Required story and architecture context are available in `_bmad-output/backlog/story-codex-0167-scoped-executor-plan.md`, root `AGENTS.md`, and `_bmad-output/planning-artifacts/implementation-loop.md`.
- No prior checkpoint exists for this run.

# Step 2: Context and existing coverage

- Configuration: mobile stack; Playwright/Pact utilities enabled but not applicable to this offline configuration story; browser automation CLI is irrelevant because there is no browser boundary.
- Current catalog evidence was captured from Synthetic's live capability API on 2026-12-31. Five aliases expose different supported effort sets; concrete alias targets are evidence only.
- Testable requirements: alias-only active bindings, supported or explicit provider-default effort mapping, fail-closed missing/unsupported/substituted routes, source-bound runtime qualification and harmless three-level canary.
- Integration points: native `.opencode/opencode.json`, static preflight/catalog fixtures, runtime compiled-metadata inspection, native launcher/canary, route manifests and evidence.
- Existing coverage: 238 implementation-loop tests in 13 suites passed at the pre-change baseline, including static, native, runtime, catalog and readiness preflight lanes; full integration also passed.
- Existing self-cleaning fixtures make static configuration faults deterministic. No application, schema, dependency, store-material or release behavior is in scope.
- No prior system test-design artifact exists for this standalone backlog story.

# Step 3: Risk and NFR assessment

The single source gap is the story's statement that active configuration **carries concrete Synthetic hosted model IDs and capability assumptions that become stale**. This merges the active-binding and capability-metadata halves of the same missing provider-abstraction control.

## High risks (score 6 or greater)

| Risk ID | Category | Description | Probability | Impact | Score | Source evidence | Mitigation |
|---|---|---|---:|---:|---:|---|---|
| R-001 | TECH | Carries concrete Synthetic hosted model IDs and capability assumptions that become stale, permitting unsupported effort requests, unexpected substitution, or dispatch on obsolete routing evidence. | 3 | 3 | 9 | Story Intent, Boundaries and AC1-AC4 | P0: replace active bindings with aliases; validate alias identity and effort metadata; freeze exact-source routes; prove compiled configuration and harmless native dispatch before product work. Owner: story implementation. Timeline: before dispatch. |

No medium (score 3 to 4) or low (score 1 to 2) risks are registered. Acceptance-only behavior is covered below rather than inflated into additional risks.

## NFR plan

- **Security/boundary preservation:** all ten role permission arrays, sensitive-path rules, delegation boundaries and independent-review separation must remain byte-equivalent where routing is the only intended difference. Evidence: static configuration census and existing implementation-loop suites.
- **Reliability:** missing aliases, unknown or unsupported efforts, contradictory metadata and route substitution fail closed; catalog presence alone never releases product dispatch. Evidence: planted static/runtime faults and harmless native canary.
- **Maintainability:** active Synthetic bindings contain provider aliases only; concrete targets remain dated evidence. Evidence: configuration grep/AST census, dated capability artifact and focused regression tests.
- **Compatibility:** no application, dependency, workflow, store-material or release-status change. Evidence: scoped diff plus capped full integration.
- **Performance and subscription savings:** no measurable target or claim. Quota savings remain **UNKNOWN/null**, never inferred from API pricing or alias category.
- **Observability:** internal reasoning effort remains null when the provider/client does not expose it; accepted submission and observed effort stay distinct.

Mitigation priority is the alias-only static contract first, then runtime/hierarchy proof. R-001 blocks product dispatch until both are green.

# Step 4: Coverage and execution plan

Priority follows business impact, user reach and workaround. This is internal delivery tooling with no direct application-user or data-integrity exposure; therefore no P0 scenario is justified. Failure can stop product dispatch safely, but there is no source-backed automatic recovery around stale routing, so the central risk is P1 rather than P2/P3.

## P1 — core routing and qualification

| Scenario | Risk Link | Test Level | Test Count | Notes |
|---|---|---|---:|---|
| Alias-only routes accept supported current effort and reject stale concrete, missing, unknown, unsupported or substituted selections. | R-001 | Integration | 12 | The missing control governs tracked configuration crossing the preflight/file and native-catalog boundaries, so failure first becomes observable at integration. Workload: all ten frozen roles and representative catalog faults. Start: read tracked config/catalog fixture. End: named issue or accepted frozen route. Pass: eight alias-only role classes retain their distinct workload routes; all planted defects fail closed with no product input. Before mitigation, pausing product work is safe but leaves delivery blocked, so this is P1. |
| Explicit unsupported-effort fallback cannot silently substitute a model or retain an adapter control. | - | Unit | 4 | Same risk is deliberately not double-counted. Provider-default decisions map unsupported effort to null with a recorded reason; missing metadata blocks rather than guesses. |
| Exact-source compiled metadata and harmless native three-level canary agree on alias, variant and hierarchy. | - | E2E | 5 | Real native root → story → leaf; harmless read-only input, distinct sessions/parentage, non-delegating leaf, no product work. Pass only when requested alias/effort and actual compiled route agree; contradictory or substituted evidence fails. |
| Upstream alias target changes require no tracked model-ID migration and require fresh resolved-target evidence. | - | Integration | 3 | Two dated catalog fixtures resolve the same alias differently; config bytes stay unchanged, old concrete-target receipt is invalidated, new source/catalog evidence is required before dispatch. |
| Role distinctions, permissions, delegation allowlists and independent-review separation remain intact. | - | Unit | 6 | Byte/AST comparison outside the intended model and capability fields; negative probes swap permissions or hierarchy edges and must fail. |

The four additional P1 acceptance rows are deliberately not risk-linked because the single risk row already owns all R-001 scenarios. No P2 or P3 coverage is required.

## NFR evidence map

- Security/boundaries: static permission/hierarchy census plus existing loop suites; later evidence is the focused suite report and scoped diff.
- Reliability: named planted-fault refusals, exact-source runtime preflight and native canary receipts; observed internal effort remains null where unavailable.
- Maintainability: alias-only AST census and dated live capability artifact; no concrete model in active role configuration.
- Compatibility: capped loop and full integration reports; zero dependency/application/store/release edits.
- Performance/quota: no test or threshold; savings remain unknown.

## Execution strategy

- **ATDD red pass:** execute new focused static/runtime fixture tests against the pre-change source and retain the expected alias-migration failures.
- **Expand/PR:** run the focused loop suite through `scripts/dev/test-loop.sh`, then full capped integration after the final edit. All required suites need positive totals and zero skips.
- **On changed source/catalog/runtime:** run read-only exact-source preflight and one bounded harmless native canary per distinct alias/control route. This is external qualification, not a silent recurring fallback or product dispatch.
- **Nightly/weekly:** no new recurring workload. GitHub Actions remain paused.

## Resource estimate and gates

- P1 implementation and verification: approximately 4–8 hours, including independent review; no P0/P2/P3 work.
- Required P0 and story P1 pass rate: 100%; R-001 mitigation must complete before product dispatch.
- Every acceptance criterion has planned coverage (100%, exceeding the 80% floor). All in-scope NFRs have evidence sources; final NFR judgment remains deferred.

# Step 5: Final output and validation

- Execution mode: sequential; one epic-level document is required and no subagent/team dispatch is needed.
- Output: `_bmad-output/test-artifacts/test-design/test-design-epic-maintain-the-implementation-loop-with-synthetic-aliases-and-reas.md`.
- Read the saved output after its last edit. Template sections, risk-band ranges, canonical risk/coverage columns, bare numeric scores, one R-001 coverage row and range-based estimates are present.
- All five acceptance criteria have coverage; no scoped requirement is left untested. NFR final assessment remains deferred and unknown telemetry stays null.
- No browser/CLI session was created, so no browser cleanup is required. Git `diff --check` passes.
- Gate: all planned P1 checks pass; R-001 mitigation completes before product dispatch.
- Open assumptions: alias targets/capabilities can change before delivery; fresh exact-source evidence remains required. Internal effort and quota savings remain unknown.
