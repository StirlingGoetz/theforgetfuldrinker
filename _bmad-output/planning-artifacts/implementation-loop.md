# Unattended BMAD Implementation Loop

## 1. Outcome and invariants

Take the lowest eligible story from `sprint-status.yaml` through design, ATDD, implementation, automation, review, remediation, validation, and merge.

- Every BMAD task runs in a fresh child session with exactly one skill. Coordinated work means several small agents sharing a frozen source snapshot, never several BMAD skills accumulated in one context.
- Restart-safe state lives in compact artifacts; only terminal audit summaries enter git.
- All story-introduced HIGH and MEDIUM findings are fixed before merge. LOW findings also block when they affect acceptance, correctness, regressions, security, privacy, data integrity, required accessibility, build/test health, or evidence trustworthiness.
- Findings are discovered together, remediated together, and revalidated by impact. A mandatory fix does not automatically invalidate every earlier gate.
- The cycle never requests routine authorization. Exhausted bounds, unavailable capabilities, ambiguous sensitive changes, and unresolved blockers fail closed with evidence; they never force a merge.
- Exactly one executor, `opencode` or `codex`, is established before story selection. The executor-specific route for every semantic task is validated and frozen for the story.

Repository-wide security, secret/PII, test-wrapper, and DOX rules come from `AGENTS.md` and remain binding without being repeated here.

## 2. Executor preflight and frozen model routing

Before reading or changing `sprint-status.yaml`, the TUI orchestrator records exactly one `executor`:

- `opencode` when the native launcher/session identity identifies OpenCode;
- `codex` when the native launcher/session identity identifies Codex.

Launcher identity and native session metadata are authoritative. Environment variables and process metadata may corroborate them but may not override them, and model availability must never be used to guess the executor. If both identities are present, neither can be proved, or a child reports a different executor, stop before selection with a `blocked` event.

Preflight enumerates the selected executor's available models and reasoning efforts, resolves every alias required by the routing table, and writes `executor`, detection evidence, `routing_policy_version: 2026-09-06`, route names, requested identifiers, reasoning efforts, and resolved concrete model IDs to `loop-state.yaml`. Freeze that manifest for the story. Re-resolve aliases only between stories; an unavailable route fails closed instead of silently changing model, effort, provider, or executor.

The OpenCode aliases and their September 6, 2026 concrete targets are role-equivalent to the Codex models below; this is workload routing, not a claim of benchmark parity. Story 3.8 (2026-09-06) produced two degenerate GLM-4.7-Flash `narrow-high` review packets (disproven findings, confabulated severities and next-actions) against clean `narrow-medium` trace runs, so `narrow-high` routes to `syn:large:text` and GLM-4.7-Flash remains only on `narrow-medium`. The Codex mapping follows the [official OpenAI model catalog](https://developers.openai.com/api/docs/models): Sol for flagship professional engineering, Terra for balanced narrow work, Luna for cost-sensitive synthesis, and Astra as the exceptional highest-capability circuit breaker.

| Route | OpenCode / Synthetic.new | Codex / OpenAI | Intended work |
|---|---|---|---|
| `deterministic` | No model | No model | Git/YAML mechanics, command execution, evidence checks, CI polling, merge, cleanup |
| `primary-low` | `syn:large:text` → GLM-5.3-Flash, `low` | `gpt-5.6-sol`, `low` | Bounded automation expansion |
| `primary-high` | `syn:large:text` → GLM-5.3-Flash, `high` | `gpt-5.6-sol`, `high` | Story design, ATDD, implementation, code review, remediation, behavioral/risk judgment |
| `primary-max` | `syn:large:text` → GLM-5.3-Flash, `max` | `gpt-5.6-sol`, `max` | Epic strategy and first difficult-root-cause escalation |
| `narrow-medium` | `syn:small:text` → GLM-4.7-Flash, `medium` | `gpt-5.6-terra`, `medium` | Traceability and narrow revalidation |
| `narrow-high` | `syn:large:text` → GLM-5.3-Flash, `high` | `gpt-5.6-terra`, `high` | Test-quality and bounded risk review |
| `synthesis-medium` | GPT-OSS-120B, `medium` | `gpt-5.6-luna`, `medium` | Structured findings consolidation |
| `emergency-high` | Kimi K3, `high` | `gpt-6-astra`, `high` | Second same-root-cause failure only |
| `emergency-max` | Kimi K3, `max` | `gpt-6-astra`, `max` | Final bounded escalation before fail-closed termination |

Assign routes by task, not by the model currently selected in the TUI:

- `primary-high`: story creation, story test brief, ATDD, implementation, code/acceptance review, security/privacy review, remediation, behavioral/security revalidation, and release judging.
- `primary-max`: once-per-epic test strategy and unresolved cross-domain `bmad-party-mode` analysis.
- `primary-low`: the initial bounded automation-expansion pass.
- `narrow-high`: test-quality review and lower-consequence bounded specialist review.
- `narrow-medium`: traceability review and test/trace receipt revalidation.
- `synthesis-medium`: findings consolidation.
- `deterministic`: selection/isolation, legal lifecycle transitions, ordinary no-conflict synchronization, validation-command execution, receipt/hash completeness checks, HEAD-drift checks, finding-citation checks, PR/CI observation, merge, and cleanup. Escalate a deterministic worker to `primary-high` only when semantic conflict resolution or ambiguous evidence genuinely requires judgment.

Escalation is progress-based and recorded in state: normal route → `primary-max` after the first same-root-cause failure → `emergency-high` after the second → `emergency-max` or fail closed after the third. A `narrow-*` agent blocked by task complexity escalates directly to `primary-high`, not repeated narrow attempts. Kimi K3 and GPT-6 Astra are circuit breakers, never daily defaults; no escalation bypasses remediation or ruling bounds.

## 3. Selection, lifecycle, and isolation

`sprint-status.yaml` must already exist from `bmad-sprint-planning`. Preserve its schema, legal transitions, ordering, and `action_items` verbatim.

The deterministic selector chooses the numerically lowest eligible story and creates `.worktrees/agent-<story-run-id>` on `agent/<story-run-id>`. A backlog story is eligible when its epic is `in-progress`, or when it is the first story of a backlog epic. Selection must agree with sprint-status file order and `bmad-create-story` auto-discovery; collisions or mismatches fail closed.

The fresh story-creation agent invokes `bmad-create-story` without a supplied story path or number. That skill owns first-story epic activation (`backlog → in-progress`) and story readiness (`backlog → ready-for-dev`). `bmad-dev-story` owns `ready-for-dev → in-progress → review`. Merge execution owns `review → done` and marks the epic `done` only after all its stories are done.

Writable implementation, automation, and remediation waves end on the story branch with a clean worktree and a committed HEAD. Parallel reviewers are read-only against that frozen HEAD; only the later aggregation agent persists their combined result.

## 4. Compact working state

`_bmad-output/implementation-artifacts/<story-key>.md` is the tracked story spec/final record. Runtime control files live under the gitignored, workspace-persistent `.worktrees/loop-control/<story-run-id>/`: `loop-state.yaml`, `loop-events.ndjson`, and `review-packet.md`. State holds executor detection evidence, the frozen routing manifest, phase, frozen HEAD, risks, active findings, wave/ruling/escalation counts, valid receipts, next action, and registered epic-strategy path/hash plus story-brief path/spec hash. It also retains `reviewed_base_sha`, `reviewed_head_sha`, `story_diff_hash`, `risk_contract_hash`, and `review_receipt_hash` for dependency-based final-review reuse.

Control writes never alter or dirty the candidate worktree. Post-merge bookkeeping archives a compact terminal summary and packet into tracked artifacts. State plus linked evidence is the restart contract; control events and git preserve history.

### Usage telemetry

Immediately before and after every child or deterministic worker, append one event with `executor`, requested and resolved model, reasoning effort, phase, quota before/after when available, input/cached-input/output tokens, weighted requests when available, child turns, outcome, whether remediation was created, and wall time. Unknown provider metrics are explicit `null`, never estimated from token pricing.

For OpenCode/Synthetic.new, the executor's local session database is the sanctioned token source: read-only aggregation of per-session `tokens_input`, `tokens_output`, `tokens_reasoning`, `tokens_cache_read`, `tokens_cache_write`, and cost rollups from `~/.local/share/opencode/opencode.db`, with no credential exposure. `GET https://api.synthetic.new/v2/quotas` is the capacity-quota source, consumed exclusively through `scripts/dev/quota-probe.mjs`: Synthetic issues a single all-access key, so least-privilege is channel discipline, not key scoping — the founder stages that one key into the project-scoped credentials volume (default path `/home/node/.credentials/synthetic/synthetic-api-key`, mode 0600, consumed read-only), and the deterministic probe reads it at runtime, sets the Authorization header in-process (never argv or env values), locks egress to that host and path, refuses redirects, caps the response body, credential-echo-checks it before persisting a 0600 snapshot, and fails closed to explicit `null` on any absence, mis-mode, network failure, redirect, or non-200. Codex records usage returned by its native child/session result and leaves provider quota fields `null` when no supported machine-readable counter exists. TUI usage screens are not release evidence.

Optimize against median cost and weighted requests per completed story, not per-call price. After a representative sample, calculate weekly, five-hour, and effective story capacity from observed deltas. Telemetry failure blocks quota-based routing decisions but does not relabel completed validation as failed; record the observability defect for remediation.

### Unattended adapters

Step 4 uses `bmad-testarch-test-design` through a story-delta adapter: `run_key=story-<story-key>`, input is the epic strategy plus story spec, and output is `_bmad-output/test-artifacts/test-design/test-design-story-<story-key>.md`. It must not overwrite the epic strategy, epic run key, or epic progress checkpoint.

Every step 8, 11, and final-review skill uses a finding-only adapter. Dispatch supplies exact HEAD, files, spec, and evidence; the agent runs only the analytical core, skips discovery, human checkpoints, presentation, status updates, and all repository writes, and returns ambiguity as `blocked` or a structured finding.

## 5. Per-story sequence

| # | Outcome | Owner and skill | Route | Progression rule |
|---|---|---|---|---|
| 1 | Select and isolate | Deterministic worker; `none` | `deterministic` | Validate the candidate and create its story worktree. |
| 2 | Create the story | `bmad-dev`; `bmad-create-story` | `primary-high` | Auto-discover the same candidate, activate a backlog epic when applicable, and create the complete story spec. |
| 3 | Establish epic test strategy | `bmad-tea`; `bmad-testarch-test-design` | `primary-max` | Run once per epic when no current epic strategy exists. It owns shared risks, environments, fixtures, journeys, test levels, and cross-story coverage. |
| 4 | Design the story test brief | `bmad-tea`; `bmad-testarch-test-design` story-delta adapter | `primary-high` | Produce AC→planned-test mapping, story risks/boundaries, test levels, specialist obligations, exclusions, and the ATDD handoff. A story touching boot-scoped singletons requires a same-runtime cross-mount persistence arm; fresh-runtime-per-test harnesses mask lifetime defects. Rerun only when registered inputs change. |
| 5 | Create red acceptance tests | `bmad-tea`; `bmad-testarch-atdd` | `primary-high` | Build executable red-phase acceptance scaffolds before implementation. Skip only when the story has no executable behavioral surface, with evidence recorded. |
| 6 | Implement | `bmad-dev`; `bmad-dev-story` | `primary-high` | Implement the bounded story, satisfy the red tests, add appropriate developer tests, run affected wrappers, commit the frozen implementation HEAD, and record validation receipts. |
| 7 | Expand automation | `bmad-tea`; `bmad-testarch-automate` | `primary-low` | Compare the story brief, implemented behavior, and existing tests; add only genuine missing automation. Run once after initial implementation, run affected wrappers, and commit the frozen review HEAD when files change. Rerun later only for changed behavior/tests/coverage or an automation-gap finding. |
| 8 | Review one frozen snapshot | Parallel fresh reviewers; one skill each | Review-specific | Run the review wave below against the same HEAD and existing receipts. Reviewers return findings but do not write or remediate. |
| 9 | Consolidate | `bmad-review-lead`; `none` | `synthesis-medium` | Deduplicate findings by violated invariant, verify every finding's cited file/line evidence against the frozen HEAD, classify remediation obligations, define the affected surface and proving checks, write the review packet, and update loop state. Citations are evidence: a finding whose cited file/line does not exist at the frozen HEAD is unverified and dropped from the obligation packet. |
| 10 | Remediate | `bmad-dev`; `bmad-dev-story` | `primary-high` | Fix the complete obligation packet in one wave, including all HIGH/MEDIUM and blocking LOW findings; run affected wrappers and commit a clean remediation HEAD. |
| 11 | Revalidate by impact | Fresh owners of invalidated gates; one skill each | `narrow-medium`, `narrow-high`, or `primary-high` | Recheck active findings, changed files, affected ACs, and activated risk contracts. Reuse valid receipts for unchanged inputs. Return to step 9 only with genuine remaining or delta-caused obligations. |
| 12 | Close and merge | Deterministic workers plus fresh reviewers/release judge only when required | Task-specific | Synchronize first; reuse or rerun review by dependency, validate that exact candidate, rule, merge, validate, update lifecycle, and clean up. |

### Review wave

Step 8 fans out these read-only agents against one frozen HEAD. They are logically parallel; a resource-constrained local-model runtime may execute them sequentially as long as no remediation or source change occurs before aggregation:

- Test quality — `bmad-testarch-test-review` on `narrow-high`, scoped to the story's changed tests.
- Code and acceptance — `bmad-code-review` on `primary-high`, scoped to the story diff, ACs, and relevant contracts.
- Traceability — `bmad-testarch-trace` on `narrow-medium`, consuming the story brief, test inventory, and validation receipts.
- Risk specialists — one fresh `bmad-code-review` agent per activated risk tag, narrowed to that contract. Use `primary-high` for `security-privacy`, consequential `migration-data`/`shared-api`/`external-integration`, or any contract whose failure threatens release integrity; use `narrow-high` for bounded lower-consequence analysis. Standard tags are `migration-data`, `security-privacy`, `shared-api`, `accessibility`, `external-integration`, and `infrastructure`.

Each finding must name severity, violated invariant or AC, reachability, affected files, root cause, sibling cases inspected, and a proving check. Reviewers inspect the whole relevant invariant on the first pass so remediation fixes a class rather than one example.

Use a fresh non-interactive `bmad-party-mode` on `primary-max` only for unresolved cross-domain disagreement or material product/architecture ambiguity; aggregate its accepted feedback normally.

## 6. Remediation and convergence

### Remediation obligations

Before merge, fix:

- every story-introduced HIGH or MEDIUM finding;
- every LOW finding that affects acceptance, correctness, regressions, security, privacy, data integrity, required accessibility, build/test health, or evidence trustworthiness;
- any close or merge-packet defect that makes the release decision unreliable.

Other LOW findings are recorded as advisories. They may be fixed in the current wave when trivial, but they do not independently trigger or prolong remediation. Pre-existing issues outside the story's changed surface are recorded separately and do not enter the story packet.

If aggregation produces no obligations, skip steps 10–11 and advance to close.

### Targeted invalidation

A remediation invalidates only dependent gates, rerun in this order:

- scope, AC, public-contract, or risk changes → story brief, affected ATDD, automation/tests, then code/trace/risk review;
- behavior-only changes → affected ATDD, automation/tests, then code/trace/risk review;
- test-only changes → affected automation, test-quality, and trace checks;
- documentation or record-only changes → deterministic structure/copy checks;

Read-only reviewers consume a validation receipt when its HEAD, command, environment, and scope still match. They run a diagnostic probe only when evidence is insufficient; they do not rerun the full suite to restate an unchanged result.

Targeted verifiers stay inside the changed dependency surface rather than hunting unrelated code. Any credibly observed story-introduced HIGH/MEDIUM or blocking LOW enters the packet; proven pre-existing or out-of-scope nonblocking LOW observations are advisories.

The remediation count increments after a combined obligation packet is fixed and revalidated. Up to ten completed remediation waves are allowed. If obligations remain after revalidating wave 10, terminate fail-closed with the unresolved packet. A finding family that survives two waves must be rewritten as a root-cause invariant packet before further remediation.

## 7. Evidence and test execution

Writable agents record compact validation receipts containing HEAD, commands, environment, affected scope, positive task/suite/test totals, result, and evidence path.

- Use the repository wrappers required by `AGENTS.md`; never substitute raw full-output commands.
- An absent prerequisite, skipped arm, zero-test run, empty corpus, or unexecuted tail is not green.
- Test totals come from structured or reporter-authoritative output, not loose marker matching.
- Record known unrelated environmental failures once; final validation reports their current status.
- Run targeted checks after writable changes. Run the complete validation once on the rebased merge candidate and once after merge on `main`.
- The full gate is `pnpm exec turbo run lint typecheck build --force`, `scripts/dev/test-unit.sh --force`, `scripts/dev/test-integration.sh`, and `scripts/dev/test-e2e.sh smoke` when behavioral/device/E2E coverage applies. A nonapplicable arm needs evidence. Integration count is the nonzero resolved `scripts/gates/check-*.sh` + `scripts/tests/test-*.sh` inventory and must equal observed PASS records; E2E count is one selected runner plus a nonzero executable-assertion inventory from `.maestro/shell-smoke.yaml`. Every arm must finish with matching authoritative counts and no unexecuted tail.

## 8. Fresh-agent and context contract

Dispatch only the role, step, skill, worktree/HEAD, allowed writes, relevant AC/finding IDs, risks, artifacts, valid receipts, bounded files, frozen route, and result schema. Never send the full loop, history, unrelated plans, or raw logs when a compact artifact exists. Shard oversized source by invariant/component; never combine skills to fit a context window.

Use a canonical cache-stable envelope. Put invariant repository policy, frozen executor/model route, story/spec/AC/risk identifiers, receipt hashes, and source hashes first in deterministic order; append reviewer-specific instructions and volatile retry details last. Do not put timestamps, random IDs, attribution headers, or changing prose in the stable prefix. Hash the envelope and record it with the event.

Size child wall-clock budgets above observed phase tail latency: at least 120 minutes for the ATDD and implementation phases, and at least twice the largest completed run for other model phases. Children checkpoint durable artifacts incrementally — spec, scaffolds, checklists, and receipts are written as produced — so a hard timeout loses only the unfinished tail and a resumed fresh child continues from the checkpoint instead of restarting.

Return one fenced JSON object with `step`, `status` (`clean|findings|blocked`), `head`, `artifacts`, `changed_paths`, `findings`, `evidence`, `invalidates`, `decisions`, and `next`.

The TUI orchestrator only detects the executor, preflights and freezes the routing manifest, dispatches fresh children or deterministic workers, records telemetry, retains digests, and advances `loop-state.yaml`; it never implements, reviews, edits artifacts, or silently substitutes for a missing child. Codex and OpenCode delegation are valid only through their frozen executor-specific routes.

## 9. Close, ruling, and merge

After targeted obligations close:

1. A deterministic synchronization worker fetches `main`, records its SHA, and performs an ordinary no-conflict rebase. Only a semantic story-scope conflict dispatches `primary-high`; that child resolves the conflict, commits it, and freezes a new candidate HEAD.
2. The worker compares `reviewed_base_sha`, `reviewed_head_sha`, `story_diff_hash`, `risk_contract_hash`, and `review_receipt_hash` with the current candidate. Reuse the prior review only when `main` still equals the reviewed base, candidate HEAD and story diff are unchanged, every risk/spec/contract hash matches, and all remediation invalidations have valid receipts. If `main` moved, compute its delta and rerun only reviewers whose contracts intersect it after rebase. Run the complete step 8 wave when a conflict changed story code, a relevant contract changed, any required hash/receipt is absent, or non-impact cannot be proved. Every later source/test edit invalidates dependent hashes and returns through synchronization before reuse or review is reconsidered.
3. A deterministic finalize worker runs the full gate, creates the story PR only if absent (otherwise reuses it), and assembles evidence. It obtains fresh authenticated repository and base-branch metadata, then snapshots expected mandatory checks from branch-protection/ruleset APIs. A generic 403 never means "no rules." For a branch reported as protected or with ambiguous metadata, actual protection and rules enumeration remains mandatory and an unavailable endpoint blocks judging. For an explicitly unprotected branch, a supported observer may establish the empty enforced set only when the branch response itself says both `protected: false` and `protection.enabled: false`, including empty/off required-status metadata, and a precise rules API response proves that rulesets are unsupported for the confirmed repository tier/visibility. The observer independently derives the PR-triggered workflow/job inventory and conditions from tracked `.github/workflows` at the exact candidate plus the tracked CI contract.

   The preferred terminal observer is `timeout 20m gh pr checks "$pr" --watch --interval 10`. If its GraphQL rollup is denied, poll supported Actions REST workflow-run and job endpoints for the exact candidate SHA and `pull_request` event for the same bounded 20 minutes. Every enabled expected job must appear and conclude `success`; missing, pending, failed, timed-out, cancelled, or unknown results block judging. An intentionally GHAS-gated job may conclude `skipped` only when its exact tracked condition and current capability evidence prove the gate is inactive. Check legacy commit statuses through REST when accessible and record any access limitation. This is capability-equivalent observation, not a waiver: never disable protections, broaden credentials, change tier/visibility, or reinterpret endpoint denial as an empty requirement set.
4. A fresh `bmad-release-judge` on `primary-high` receives only the complete packet and terminal CI digest and rules `accept` or `do-not-merge`.
5. On accept, a deterministic merge worker refuses head drift, merges with rebase semantics, updates local `main`, repeats the full gate, archives terminal evidence, writes lifecycle transitions while preserving `action_items`, pushes bookkeeping, and cleans up. On rejection, findings return to aggregation using the same PR; three completed rulings terminate fail-closed.

The merge-evidence packet is fatal if it lacks the merge-candidate SHA, every CI check and conclusion, AC→evidence mapping, review-packet disposition, traceability verdict, deviations, validation receipts, or rulings ledger. Sensitive changes require their activated specialist verdict; unresolved mixed-scope ambiguity fails closed.

The analysis and portable adoption guide are in [implementation-loop-optimization-report.md](implementation-loop-optimization-report.md).
