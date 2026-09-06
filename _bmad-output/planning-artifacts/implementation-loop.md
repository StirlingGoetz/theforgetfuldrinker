# Unattended BMAD Implementation Loop

## 1. Outcome and invariants

Take the lowest eligible story from `sprint-status.yaml` through design, ATDD, implementation, automation, review, remediation, validation, and merge.

- Every BMAD task runs in a fresh child session with exactly one skill. Coordinated work means several small agents sharing a frozen source snapshot, never several BMAD skills accumulated in one context.
- Restart-safe state lives in compact artifacts; only terminal audit summaries enter git.
- All story-introduced HIGH and MEDIUM findings are fixed before merge. LOW findings also block when they affect acceptance, correctness, regressions, security, privacy, data integrity, required accessibility, build/test health, or evidence trustworthiness.
- Findings are discovered together, remediated together, and revalidated by impact. A mandatory fix does not automatically invalidate every earlier gate.
- The cycle never requests routine authorization. Exhausted bounds, unavailable capabilities, ambiguous sensitive changes, and unresolved blockers fail closed with evidence; they never force a merge.

Repository-wide security, secret/PII, test-wrapper, and DOX rules come from `AGENTS.md` and remain binding without being repeated here.

## 2. Selection, lifecycle, and isolation

`sprint-status.yaml` must already exist from `bmad-sprint-planning`. Preserve its schema, legal transitions, ordering, and `action_items` verbatim.

The fresh selector (`bmad-steward`, skill `none`) chooses the numerically lowest eligible story and creates `.worktrees/agent-<story-run-id>` on `agent/<story-run-id>`. A backlog story is eligible when its epic is `in-progress`, or when it is the first story of a backlog epic. Selection must agree with sprint-status file order and `bmad-create-story` auto-discovery; collisions or mismatches fail closed.

The fresh story-creation agent invokes `bmad-create-story` without a supplied story path or number. That skill owns first-story epic activation (`backlog → in-progress`) and story readiness (`backlog → ready-for-dev`). `bmad-dev-story` owns `ready-for-dev → in-progress → review`. Merge execution owns `review → done` and marks the epic `done` only after all its stories are done.

Writable implementation, automation, and remediation waves end on the story branch with a clean worktree and a committed HEAD. Parallel reviewers are read-only against that frozen HEAD; only the later aggregation agent persists their combined result.

## 3. Compact working state

`_bmad-output/implementation-artifacts/<story-key>.md` is the tracked story spec/final record. Runtime control files live under the gitignored, workspace-persistent `.worktrees/loop-control/<story-run-id>/`: `loop-state.yaml`, `loop-events.ndjson`, and `review-packet.md`. State holds phase, frozen HEAD, risks, active findings, wave/ruling counts, valid receipts, next action, and registered epic-strategy path/hash plus story-brief path/spec hash.

Control writes never alter or dirty the candidate worktree. Post-merge bookkeeping archives a compact terminal summary and packet into tracked artifacts. State plus linked evidence is the restart contract; control events and git preserve history.

### Unattended adapters

Step 4 uses `bmad-testarch-test-design` through a story-delta adapter: `run_key=story-<story-key>`, input is the epic strategy plus story spec, and output is `_bmad-output/test-artifacts/test-design/test-design-story-<story-key>.md`. It must not overwrite the epic strategy, epic run key, or epic progress checkpoint.

Every step 8, 11, and final-review skill uses a finding-only adapter. Dispatch supplies exact HEAD, files, spec, and evidence; the agent runs only the analytical core, skips discovery, human checkpoints, presentation, status updates, and all repository writes, and returns ambiguity as `blocked` or a structured finding.

## 4. Per-story sequence

| # | Outcome | Fresh agent and skill | Progression rule |
|---|---|---|---|
| 1 | Select and isolate | `bmad-steward`; `none` | Validate the candidate and create its story worktree. |
| 2 | Create the story | `bmad-dev`; `bmad-create-story` | Auto-discover the same candidate, activate a backlog epic when applicable, and create the complete story spec. |
| 3 | Establish epic test strategy | `bmad-tea`; `bmad-testarch-test-design` | Run once per epic when no current epic strategy exists. It owns shared risks, environments, fixtures, journeys, test levels, and cross-story coverage. |
| 4 | Design the story test brief | `bmad-tea`; `bmad-testarch-test-design` story-delta adapter | Produce AC→planned-test mapping, story risks/boundaries, test levels, specialist obligations, exclusions, and the ATDD handoff. Rerun only when registered inputs change. |
| 5 | Create red acceptance tests | `bmad-tea`; `bmad-testarch-atdd` | Build executable red-phase acceptance scaffolds before implementation. Skip only when the story has no executable behavioral surface, with evidence recorded. |
| 6 | Implement | `bmad-dev`; `bmad-dev-story` | Implement the bounded story, satisfy the red tests, add appropriate developer tests, run affected wrappers, commit the frozen implementation HEAD, and record validation receipts. |
| 7 | Expand automation | `bmad-tea`; `bmad-testarch-automate` | Compare the story brief, implemented behavior, and existing tests; add only genuine missing automation. Run once after initial implementation, run affected wrappers, and commit the frozen review HEAD when files change. Rerun later only for changed behavior/tests/coverage or an automation-gap finding. |
| 8 | Review one frozen snapshot | Parallel fresh reviewers; one skill each | Run the review wave below against the same HEAD and existing receipts. Reviewers return findings but do not write or remediate. |
| 9 | Consolidate | `bmad-review-lead`; `none` | Deduplicate findings by violated invariant, classify remediation obligations, define the affected surface and proving checks, write the review packet, and update loop state. |
| 10 | Remediate | `bmad-dev`; `bmad-dev-story` | Fix the complete obligation packet in one wave, including all HIGH/MEDIUM and blocking LOW findings; run affected wrappers and commit a clean remediation HEAD. |
| 11 | Revalidate by impact | Fresh owners of invalidated gates; one skill each | Recheck active findings, changed files, affected ACs, and activated risk contracts. Reuse valid receipts for unchanged inputs. Return to step 9 only with genuine remaining or delta-caused obligations. |
| 12 | Close and merge | Ordered fresh rebase, final-review, finalize, release-judge, and merge agents | Rebase first; review and validate that exact candidate; rule, merge, validate, update lifecycle, and clean up. |

### Review wave

Step 8 fans out these read-only agents against one frozen HEAD. They are logically parallel; a resource-constrained local-model runtime may execute them sequentially as long as no remediation or source change occurs before aggregation:

- Test quality — `bmad-testarch-test-review`, scoped to the story's changed tests.
- Code and acceptance — `bmad-code-review`, scoped to the story diff, ACs, and relevant contracts.
- Traceability — `bmad-testarch-trace`, consuming the story brief, test inventory, and validation receipts.
- Risk specialists — one fresh `bmad-code-review` agent per activated risk tag, narrowed to that contract. Standard tags are `migration-data`, `security-privacy`, `shared-api`, `accessibility`, `external-integration`, and `infrastructure`.

Each finding must name severity, violated invariant or AC, reachability, affected files, root cause, sibling cases inspected, and a proving check. Reviewers inspect the whole relevant invariant on the first pass so remediation fixes a class rather than one example.

Use a fresh non-interactive `bmad-party-mode` only for unresolved cross-domain disagreement or material product/architecture ambiguity; aggregate its accepted feedback normally.

## 5. Remediation and convergence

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

## 6. Evidence and test execution

Writable agents record compact validation receipts containing HEAD, commands, environment, affected scope, positive task/suite/test totals, result, and evidence path.

- Use the repository wrappers required by `AGENTS.md`; never substitute raw full-output commands.
- An absent prerequisite, skipped arm, zero-test run, empty corpus, or unexecuted tail is not green.
- Test totals come from structured or reporter-authoritative output, not loose marker matching.
- Record known unrelated environmental failures once; final validation reports their current status.
- Run targeted checks after writable changes. Run the complete validation once on the rebased merge candidate and once after merge on `main`.
- The full gate is `pnpm exec turbo run lint typecheck build --force`, `scripts/dev/test-unit.sh --force`, `scripts/dev/test-integration.sh`, and `scripts/dev/test-e2e.sh smoke` when behavioral/device/E2E coverage applies. A nonapplicable arm needs evidence. Integration count is the nonzero resolved `scripts/gates/check-*.sh` + `scripts/tests/test-*.sh` inventory and must equal observed PASS records; E2E count is one selected runner plus a nonzero executable-assertion inventory from `.maestro/shell-smoke.yaml`. Every arm must finish with matching authoritative counts and no unexecuted tail.

## 7. Fresh-agent and context contract

Dispatch only the role, step, skill, worktree/HEAD, allowed writes, relevant AC/finding IDs, risks, artifacts, valid receipts, bounded files, and result schema. Never send the full loop, history, unrelated plans, or raw logs when a compact artifact exists. Shard oversized source by invariant/component; never combine skills to fit a context window.

Return one fenced JSON object with `step`, `status` (`clean|findings|blocked`), `head`, `artifacts`, `changed_paths`, `findings`, `evidence`, `invalidates`, `decisions`, and `next`.

The TUI orchestrator only preflights, dispatches fresh children, retains digests, and advances `loop-state.yaml`; it never implements, reviews, edits artifacts, or silently substitutes for a missing child. Codex and OpenCode delegation are valid.

## 8. Close, ruling, and merge

After targeted obligations close:

1. A fresh rebase agent updates from `main`, resolves only story-scope conflicts, commits them, and freezes the candidate HEAD.
2. Repeat step 8 on that exact HEAD, aggregate, and remediate any obligations. Every later source/test edit invalidates this final scan and returns through rebase before another scan.
3. A fresh finalize agent runs the full gate, creates the story PR only if absent (otherwise reuses it), and assembles evidence. It obtains fresh authenticated repository and base-branch metadata, then snapshots expected mandatory checks from branch-protection/ruleset APIs. A generic 403 never means "no rules." For a branch reported as protected or with ambiguous metadata, actual protection and rules enumeration remains mandatory and an unavailable endpoint blocks judging. For an explicitly unprotected branch, a supported observer may establish the empty enforced set only when the branch response itself says both `protected: false` and `protection.enabled: false`, including empty/off required-status metadata, and a precise rules API response proves that rulesets are unsupported for the confirmed repository tier/visibility. The observer independently derives the PR-triggered workflow/job inventory and conditions from tracked `.github/workflows` at the exact candidate plus the tracked CI contract.

   The preferred terminal observer is `timeout 20m gh pr checks "$pr" --watch --interval 10`. If its GraphQL rollup is denied, poll supported Actions REST workflow-run and job endpoints for the exact candidate SHA and `pull_request` event for the same bounded 20 minutes. Every enabled expected job must appear and conclude `success`; missing, pending, failed, timed-out, cancelled, or unknown results block judging. An intentionally GHAS-gated job may conclude `skipped` only when its exact tracked condition and current capability evidence prove the gate is inactive. Check legacy commit statuses through REST when accessible and record any access limitation. This is capability-equivalent observation, not a waiver: never disable protections, broaden credentials, change tier/visibility, or reinterpret endpoint denial as an empty requirement set.
4. A fresh `bmad-release-judge` receives only the complete packet and terminal CI digest and rules `accept` or `do-not-merge`.
5. On accept, a fresh merge agent refuses head drift, merges with rebase semantics, updates local `main`, repeats the full gate, archives terminal evidence, writes lifecycle transitions while preserving `action_items`, pushes bookkeeping, and cleans up. On rejection, findings return to aggregation using the same PR; three completed rulings terminate fail-closed.

The merge-evidence packet is fatal if it lacks the merge-candidate SHA, every CI check and conclusion, AC→evidence mapping, review-packet disposition, traceability verdict, deviations, validation receipts, or rulings ledger. Sensitive changes require their activated specialist verdict; unresolved mixed-scope ambiguity fails closed.

The analysis and portable adoption guide are in [implementation-loop-optimization-report.md](implementation-loop-optimization-report.md).
