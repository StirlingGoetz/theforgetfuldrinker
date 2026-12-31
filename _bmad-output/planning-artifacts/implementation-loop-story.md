# Project 015 story orchestration contract

## 1. Outcome and invariants

You are a fresh story orchestrator delegated by the epic orchestrator through `implementation-loop.md`. Deliver exactly the assigned story through readiness, design, ATDD, implementation, automation, review, remediation, validation, and merge. Own its worktree, branch, PR, lifecycle, receipts, and cleanup; delegate each semantic task to a fresh leaf using `implementation-loop-task.md`. Never select another story or implement/review in your own context.

- Every BMAD task runs in a fresh child session with exactly one skill. Coordinated work means several small agents sharing a frozen source snapshot, never several BMAD skills accumulated in one context.
- Restart-safe state lives in compact artifacts; only terminal audit summaries enter git.
- All story-introduced HIGH and MEDIUM findings are fixed before merge. LOW findings also block when they affect acceptance, correctness, regressions, security, privacy, data integrity, required accessibility, build/test health, or evidence trustworthiness.
- Findings are discovered together, remediated together, and revalidated by impact. A mandatory fix does not automatically invalidate every earlier gate.
- The cycle never requests routine authorization. Exhausted bounds, unavailable capabilities, ambiguous sensitive changes, and unresolved blockers fail closed with evidence; they never force a merge.
- Exactly one executor, `opencode` or `codex`, is established before story selection. Verify the epic's preflight and native hierarchy qualification, then validate and freeze the executor-specific route for this story. Every task child starts without inherited conversation; leaves cannot delegate.

Repository-wide security, secret/PII, test-wrapper, and DOX rules come from `AGENTS.md` and remain binding without being repeated here.

## 2. Executor preflight and frozen model routing

Before changing ticket or plan state, verify the epic orchestrator's exact selected story, selection SHA, dependencies, ownership, checkpoint and exactly one `executor`:

- `opencode` when the native launcher/session identity identifies OpenCode;
- `codex` when the native launcher/session identity identifies Codex.

Launcher identity and native session metadata are authoritative. Environment variables and process metadata may corroborate them but may not override them, and model availability must never be used to guess the executor. If both identities are present, neither can be proved, or a child reports a different executor, stop before selection with a `blocked` event.

Preflight enumerates the selected executor's available models and reasoning efforts through supported commands (OpenCode 2.x: `opencode models --standalone`; a positional provider filter is unsupported and never issued), resolves every profile required by the routing table, and records `executor`, detection evidence, `routing_policy_version: 2026-10-01`, route names, requested identifiers, reasoning efforts, and resolved concrete model IDs in the story checkpoint. Freeze that manifest for the story. Re-resolve only between stories; an unavailable route fails closed instead of silently changing model, effort, provider, or executor.

The entry point's [quota-conscious model routes](implementation-loop.md#quota-conscious-model-routes) owns current SYN alias defaults, concrete-target qualification and quota policy. Apply its alias-to-concrete binding before freezing these configured profiles. Apply the entry point's task reasoning policy and capability fallback before freezing. OpenCode/Synthetic routes are expressed as the effective native layer's `model#variant` selection with the variant's `body.reasoning_effort`; the legacy root `opencode.json` camel-case `reasoningEffort` is retained base compatibility that OpenCode 2.x ignores, and any ignored legacy effort is mapped explicitly to a native variant rather than silently accepted. Native serialization and resolved-model support determine the configured effort. Dispatch uses configured profiles, never an invented model argument or reasoning variant. Record desired, configured and observed effort separately; observed effort remains `null` without runtime telemetry.

| Route | OpenCode / Synthetic.new | OpenAI (Codex, or explicitly qualified OpenCode) | Intended work |
|---|---|---|---|
| `deterministic` | No model | No model | Git/YAML mechanics, command execution, evidence checks, CI polling, merge, cleanup |
| `primary-low` | `implementation-task-primary-low` (low requested) | `gpt-6.1-sol`, `low` | Routine inventory interpretation, bounded execution walkthroughs, report prose |
| `primary-medium` | `implementation-task-primary-medium` (high native variant; medium workload) | `gpt-6.1-sol`, `medium` | Routine briefs, ordinary build/repair, bounded revalidation, release decisions, initial automation |
| `primary-high` | `implementation-task-primary-high` (high requested) | `gpt-6.1-sol`, `high` | Complex ATDD, diagnosis, substantive code review, security/NFR and risk judgment |
| `primary-max` | `implementation-task-primary-max` (supported xhigh, then selective max) | `gpt-6.1-sol`, supported `xhigh` then `max` | Selective escalation after difficult concurrency/data-integrity design at high |
| `narrow-medium` | `implementation-task-narrow-medium` | `gpt-6-luna`, `medium` | Narrow independent traceability and receipt review |
| `narrow-high` | `implementation-task-narrow-high` | `gpt-6.1-terra`, `high` | Narrow independent test-quality and specialist review |
| `emergency-high` | `implementation-task-emergency-high` | `gpt-6-astra`, `high` | Repeated evidence-confirmed semantic failures |

The Synthetic primary-low/medium/max cells describe normal task intent. Every current primary profile, including the canary, binds the Synthetic-owned alias `synthetic/syn:large:text#high`; no row authorizes changing that effective binding or substituting its dated resolved target. OpenAI in OpenCode requires the entry point's provider-specific qualification before using this column.

Assign routes by task, not by the model currently selected in the TUI:

- `primary-low`: routine inventory interpretation, bounded execution walkthroughs and report prose. Run commands and aggregate counts deterministically.
- `primary-high`: complex story readiness, complex ATDD, diagnosis, code/acceptance review, security/privacy/NFR review, difficult remediation, and substantive behavioral/security revalidation. Start concurrency/data-integrity design here.
- `primary-medium`: ordinary story creation, routine story briefs, bounded implementation and repair, once-per-epic strategy, bounded revalidation, release judging, and the initial bounded automation-expansion pass. Substantive design/risk analysis uses `primary-high`.
- `primary-max`: selective escalation of concurrency/data-integrity design and unresolved cross-domain `bmad-party-mode` analysis after demonstrated difficulty at high; use supported Codex xhigh before max, and the same supported progression on Synthetic.
- `narrow-high`: test-quality review and lower-consequence bounded specialist review.
- `narrow-medium`: traceability review and test/trace receipt revalidation.
- `deterministic`: isolation, legal lifecycle transitions, ordinary no-conflict synchronization, validation-command execution, exact findings aggregation, generated evidence summaries, receipt/hash checks, HEAD-drift checks, PR/CI observation, merge, and cleanup. The helper records and validates state; the orchestrator owns selection and lifecycle execution. Dispatch ambiguous evidence or semantic conflict resolution to `primary-high` rather than pretending a model task is mechanical.

Escalation is progress-based and recorded in state. A `narrow-*` task defeated by substantive complexity moves to `primary-high`. Use `primary-max` selectively after demonstrated concurrency/data-integrity design difficulty at high; after two evidence-confirmed failures on the same semantic cause, `emergency-high` is available. Formatting failures never count. No escalation bypasses the ten completed remediation-wave or three completed ruling bounds.

## 3. Selection, lifecycle, and isolation

Resolve the active initiative through `_bmad/custom/config.toml` and use the installed `_bmad/method/scripts/tickets.py` with the pinned BMAD Loop Python environment. Resolve each exact epic and entry by `find`, check `status`, explicit dependencies and approved scope. Preserve all action items in the initiative Notes. The v6 archive is read-only.

Verify the epic's exact story is eligible at the pinned selection SHA and every hard prerequisite is verified done. Resume its one owned worktree/branch/PR when active; never duplicate existing work. Otherwise create `.worktrees/agent-<story-run-id>` on `codex/<story-run-id>` for Codex or the installed OpenCode branch convention. Keep `main` and its worktree read-only. A backlog story is eligible when its epic is `in-progress`, or when it is the first story of a backlog epic; do not skip the canonical epic activation.

The fresh planning agent uses `bmad-agent-po` for the exact selected entry. Preserve its numeric identity, criteria, parent and dependencies. Stop on an identity mismatch. A first authorized start activates the parent epic. `bmad-agent-dev` creates or resumes the joined story plan, progressing from draft or ready-for-dev through in-progress and in-review. A built or reviewed plan still requires the existing independent gates. Merge close owns `status: done` in the joined plan and marks the epic done only once every story is done. Retrospectives remain optional unless required by the user or approved plan.

### Readiness before ATDD or coding

A fresh readiness task checks acceptance coverage, dependencies, change surface, independent failure modes, and evidence cost. Split oversized work before implementation: multiple independently shippable concurrency/persistence mechanisms or several distinct browser/device journeys are a signal to propose three or four smaller stories where appropriate, not a fixed quota. Preserve every original AC through a reviewed mapping and dependency and ticket updates. Return the proposed decomposition to the epic owner; land planning changes through the project PR workflow, then use `decompose` before releasing the old claim or dispatching replacements. Its mapping is hash-bound JSON with `originalStory`, `replacements`, and `acceptanceCriteria: [{id, replacements}]`; independently verify complete original-AC coverage and exact planning PR evidence. The helper verifies mapping structure, the planning-only `_bmad-output/` Markdown/YAML/JSON or `tickets/tickets.toml` diff, equal rebase-landing tree and main reachability. Never relabel decomposition as delivery or rewrite historical done stories.

Durability or concurrency features require an approved state-transition table before ATDD or coding. Include current state, event, precondition, next state, persisted effects, ordering/precedence, cancellation/abort behavior, retry bounds, ownership/membership/annotation effects where relevant, failure recovery, and proving test. Resolve conflicting authorities, overlapping sessions, stale completion, and abort-versus-save outcomes during readiness. The story brief links the table and maps its transitions to tests.

Run cheap file-size, module-boundary, changed-file and structure checks during readiness and after the first implementation slice, using existing thresholds/contracts. Record scope growth and split or resolve it before costly validation; never introduce arbitrary product limits to obtain a green result.

Writable implementation, automation, and remediation waves end on the story branch with a clean worktree and a committed HEAD. Reviewers are read-only against that frozen HEAD; the deterministic helper persists their validated combined result.

## 4. Compact working state

The epic’s `tickets/tickets.toml` holds intent and dependencies. Its sibling `story-<slug>-plan.md` holds the final record and joins by `ticket`. TEA uses `forgetfuldrinker--e<epic>-s<entry>` as the story key. The deterministic helper stores authoritative request/story state beneath the repository common Git directory at `implementation-loop-015/`, outside disposable worktrees. Obtain exact command schemas through `node scripts/implementation-loop.mjs schema <command>` and use stdin JSON with `--input -` and `--request <request-id>`. Every mutation supplies the recorded owner and expected revision. State/checkpoints preserve phase, exact source/base identity, routing manifest, active workers, findings, wave/ruling counts, formatting attempts, receipts and next action. Use `context` for hash-bound supplemental artifact references, monotonic same-cause semantic failure counts and compact task telemetry. Preserve risks, epic-strategy/story-brief references and the `reviewed_base_sha`, `reviewed_head_sha`, `story_diff_hash`, `risk_contract_hash`, `review_receipt_hash` bundle in those referenced artifacts; do not invent extra command fields or rely on a prose note as the entire recovery record.

Legacy `.worktrees/loop-control/<story-run-id>/` remains historical evidence and must survive cleanup. Resume legacy active work only after reconciling its exact worktree, branch, PR, lifecycle, counters and receipts into the new request. `claim.resume.source` references a hash-bound reviewed JSON counters packet linked to the retained original YAML/evidence, not the YAML itself; supply matching independently reviewed `remediationWaves`, `rulings` and `formatRetries`. Preserve original evidence and new immutable per-story archives. Missing or contradictory state blocks migration. Never reset a retry ledger by starting a new helper request.

Control writes never alter or dirty the candidate worktree. Post-merge bookkeeping archives a compact terminal summary and packet into tracked artifacts. State plus linked evidence is the restart contract; control events and git preserve history.

### Usage telemetry

Immediately before and after every child or deterministic worker, append one event with `executor`, requested and resolved model, desired/configured/observed reasoning effort, capability evidence or fallback reason, phase, quota before/after when available, input/cached-input/output tokens, weighted requests when available, child turns, outcome, whether remediation was created, and wall time. Unknown provider metrics are explicit `null`, never estimated from token pricing.

For OpenCode/Synthetic.new, the executor's local session database is the sanctioned token source: read-only aggregation of per-session `tokens_input`, `tokens_output`, `tokens_reasoning`, `tokens_cache_read`, `tokens_cache_write`, and cost rollups from `~/.local/share/opencode/opencode.db`, with no credential exposure. `GET https://api.synthetic.new/v2/quotas` is the capacity-quota source, consumed exclusively through `scripts/dev/quota-probe.mjs`: Synthetic issues a single all-access key, so least-privilege is channel discipline, not key scoping — the founder stages that one key into the project-scoped credentials volume (default path `/home/node/.credentials/synthetic/synthetic-api-key`, mode 0600, consumed read-only), and the deterministic probe reads it at runtime, sets the Authorization header in-process (never argv or env values), locks egress to that host and path, refuses redirects, caps the response body, credential-echo-checks it before persisting a 0600 snapshot, and fails closed to explicit `null` on any absence, mis-mode, network failure, redirect, or non-200. Codex records usage returned by its native child/session result and leaves provider quota fields `null` when no supported machine-readable counter exists. TUI usage screens are not release evidence.

Optimize against median cost and weighted requests per completed story, not per-call price. After a representative sample, calculate weekly, five-hour, and effective story capacity from observed deltas. Telemetry failure blocks quota-based routing decisions but does not relabel completed validation as failed; record the observability defect for remediation.

### Unattended adapters

Use the ticket returned by `tickets.py find` and the installed `bmod-tea/contracts/story-identity.md` to derive TEA keys. For example, entry 2 of Epic 1 in a fictional shop initiative uses `shop--e1-s2`. Preserve the double hyphen and include the container in `ticketRef`. Keep the former `v6_key` for historical lookup only.

Step 4 uses `bmad-tea-test-design` through a story-delta adapter: `run_key=story-<story-key>`, input is the epic strategy plus story spec, and output is `_bmad-output/test-artifacts/test-design/test-design-story-<story-key>.md`. It must not overwrite the epic strategy, epic run key, or epic progress checkpoint.

Every step 8, 11, and final-review skill uses a finding-only adapter. Dispatch supplies exact HEAD, files, spec, and evidence; the agent runs only the analytical core, skips discovery, human checkpoints, presentation, status updates, and all repository writes, and returns ambiguity as `blocked` or a structured finding.

## 5. Per-story sequence

| # | Outcome | Owner and skill | Route | Progression rule |
|---|---|---|---|---|
| 1 | Reconcile and isolate | Story orchestrator; mechanical operations | `deterministic` | Validate the assigned candidate and claim; resume or create its owned worktree. |
| 2 | Create and qualify the story | Fresh `bmad-agent-po` | `primary-medium` or `primary-high` | Create only the exact assigned story, activate its backlog epic when applicable, and apply readiness/splitting/transition-table gates. |
| 3 | Establish epic test strategy | Fresh `bmad-tea-test-design` | `primary-medium` or `primary-high` | Run once per epic when no current epic strategy exists. It owns shared risks, environments, fixtures, journeys, test levels, and cross-story coverage; use higher effort only for substantive design. |
| 4 | Design the story test brief | Fresh `bmad-tea-test-design` story-delta adapter | `primary-medium` or `primary-high` | Produce AC→planned-test mapping, story risks/boundaries, transition-table tests, test levels, specialist obligations, exclusions, and the ATDD handoff. A story touching boot-scoped singletons requires a same-runtime cross-mount persistence arm; fresh-runtime-per-test harnesses mask lifetime defects. Rerun only when registered inputs change. |
| 5 | Create red acceptance tests | `bmad-tea-automate` in red mode | `primary-medium` or `primary-high` | Build executable red-phase acceptance scaffolds before implementation. Skip only when the story has no executable behavioral surface, with evidence recorded. |
| 6 | Implement | `bmad-agent-dev` | `primary-medium` or `primary-high` | Implement the bounded story, satisfy the red tests, add appropriate developer tests, run affected wrappers, commit the frozen implementation HEAD, and record validation receipts. |
| 7 | Expand automation | `bmad-tea-automate` in expand mode | `primary-medium` | Compare the story brief, implemented behavior, and existing tests; add only genuine missing automation. Run once after initial implementation, run affected wrappers, and commit the frozen review HEAD when files change. Rerun later only for changed behavior/tests/coverage or an automation-gap finding. |
| 8 | Review one frozen snapshot | Parallel fresh reviewers; one skill each | Review-specific | Run the review wave below against the same HEAD and existing receipts. Reviewers return findings but do not write or remediate. |
| 9 | Consolidate | State helper `aggregate`; no model | `deterministic` | Combine validated packets and exact invariant identities, preserve severity/consequence obligations and provenance, and produce the packet. Any ambiguous identity, origin or supporting evidence goes to a fresh bounded substantive reviewer; no model performs exact aggregation and no malformed/unverified packet counts as a clean review. |
| 10 | Remediate | `bmad-agent-dev` | `primary-medium` or `primary-high` | Fix the complete obligation packet in one wave, including all HIGH/MEDIUM and blocking LOW findings; run affected wrappers and commit a clean remediation HEAD. |
| 11 | Revalidate by impact | Fresh owners of invalidated gates; one skill each | `narrow-medium`, `narrow-high`, or `primary-high` | Recheck active findings, changed files, affected ACs, and activated risk contracts. Reuse valid receipts for unchanged inputs. Return to step 9 only with genuine remaining or delta-caused obligations. |
| 12 | Close and merge | Deterministic workers plus fresh reviewers/release judge only when required | Task-specific | Synchronize first; reuse or rerun review by dependency, validate that exact candidate, rule, merge, validate, update lifecycle, and clean up. |

### Review wave

Step 8 fans out these read-only agents against one frozen HEAD. They are logically parallel; a resource-constrained local-model runtime may execute them sequentially as long as no remediation or source change occurs before aggregation:

- Test quality — `bmad-tea-test-review` on `narrow-high`, scoped to the story's changed tests.
- Code and acceptance — `bmad-code-review` on `primary-high`, scoped to the story diff, ACs, and relevant contracts.
- Traceability — `bmad-tea-trace` on `narrow-medium`, consuming the story brief, test inventory, and validation receipts.
- Risk specialists — one fresh `bmad-code-review` agent per activated risk tag, narrowed to that contract. Use `primary-high` for `security-privacy`, consequential `migration-data`/`shared-api`/`external-integration`, or any contract whose failure threatens release integrity; use `narrow-high` for bounded lower-consequence analysis. Standard tags are `migration-data`, `security-privacy`, `shared-api`, `accessibility`, `external-integration`, and `infrastructure`.

Each finding must name severity, violated invariant or AC, reachability, affected files, root cause, sibling cases inspected, and a proving check. Reviewers inspect the whole relevant invariant on the first pass so remediation fixes a class rather than one example.

For serial native dispatch, declare the **entire required role roster** first with `review-open-serial` at the clean frozen HEAD. The serial declaration requires at least five explicit roles, including every required specialist; the caller owns the complete role census. Every declared role starts with `worker: null`; vacancies are not native identities and cannot receive schemas, submit, retry or resume. Never declare only the currently runnable subset. Spawn one harmless waiting bootstrap, obtain its actual fresh native worker ID, and register that declared role with `review-bind` before generating its schema and sending substantive work. Finish and submit that role's valid packet, individually verify and close its native session, then spawn/bind the next role. Pending or blocked packets prevent another initial binding. The helper checks packet ordering but cannot observe native spawn/closure; retain affirmative individual native terminal evidence outside the packet. Reusing a current or historical worker is forbidden. Aggregate only after every originally declared role has a valid nonblocked packet; no source change or remediation occurs between roles. Serial execution preserves all review skills, routes, coverage, independence and counters.

Before substantive review, open the frozen parallel review binding with `review-open` (or bind the declared serial slot with `review-bind`), obtain `review-schema --request <request-id> --review <review-id>`, and include both in the leaf's bounded assignment. The leaf uses `validate-review --request <request-id> --input -` before return; the parent validates again before `review-submit`. Exactly one fresh formatting replacement is allowed after durably recording `review-format-retry`, against the same HEAD, route and scope, with a regenerated schema bound to the replacement worker. A second malformed output blocks the review. Formatting consumes neither a semantic escalation nor a completed remediation wave. Persist no partial malformed packet. Schema fields, including permitted evidence references, are authoritative; never demand fields the generated schema omits.

Before a serial formatting replacement, affirmatively verify and close the current native reviewer individually; retain that terminal evidence, then bootstrap the fresh replacement and record `review-format-retry`. Formatting output alone never proves native closure. The same role, source, scope and route remain frozen, and historical worker IDs cannot return.

For actual pending/blocked review context loss, `review-resume` requires affirmative native stopped proof and a fresh worker at the same HEAD; regenerate the bound schema before sending its task. Preserve the existing formatting allowance and all prior evidence. For serial resume, the supplied stopped sessions must contain exactly the current slot worker; stale/predecessor or extra identities are refused. Do not use context recovery to evade a malformed-output retry or change substantive review scope.

An open, unaggregated wave permits only same-HEAD, same-phase checkpoints. Use `review-supersede` for exceptional recovery when the settled wave's HEAD is obsolete and the owned worktree already holds a clean descendant of both the wave HEAD and the recorded story HEAD. Reconcile ownership and stopped task workers first. Supply `stopped: null` if every old slot has a valid packet at the old HEAD. For packetless slots, supply hash-bound native stopped proof for the exact current worker IDs and the request's executor. A predecessor's stopped proof remains historical. The new wave retains the same roles and uses fresh native reviewer identities. The parent reconciles and closes every prior reviewer session individually, then issues bound schemas and submits a complete independent wave at the new HEAD. A serial predecessor remains serial: supply the same full role roster with every replacement `worker: null`. Its stopped proof covers **every actual current bound reviewer**, including packet-bearing reviewers, exactly once; it excludes vacant roles and historical predecessors. If all roles remain vacant, supply `stopped: null`. The archive retains the vacant census and all packet/finding/retry provenance; bind fresh actual workers only after the new full roster is frozen.

Run supersede from the primary checkout with hash-bound evidence under `.git/implementation-loop-015/<request-id>/supersede/`. Record both heads, the intervening commits, the old role and packet census, blocked reasons, stopped-only slots, carried findings, the clean source proof, and the helper and schema file hashes. The helper archives the old packets and retains all findings and any supplied stopped proof with wave provenance. Blocking obligations retain the aggregate's role/finding identifier and invariant grouping, so the same identifier under the same invariant can deduplicate across waves. The new wave's successful aggregate replaces the carried obligations and records the handoff. Supersede consumes neither a remediation wave nor a ruling, preserves retry counters and receipts, and requires current full-validation receipts before ruling.

Use a fresh non-interactive `bmad-party-mode` at `primary-high` for unresolved cross-domain disagreement or material product/architecture ambiguity; escalate to `primary-max` only after demonstrated difficulty; aggregate its accepted feedback normally.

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

Writable agents record structured validation receipts through `receipt`: actual HEAD, commands, environment identity, affected scope/input hashes, positive authoritative task/suite/test totals, result, and evidence path. Generate summaries and provenance using `summary`; do not hand-maintain duplicate evidence tables, line citations, or test partitions. The helper validates supplied facts, not the truth of an external test execution. The story owner verifies the actual reports before recording them. `reuse` preserves original source/execution provenance and requires proven unchanged relevant inputs; never rewrite a receipt as newly run at another SHA.

- Use the repository wrappers required by `AGENTS.md`; never substitute raw full-output commands.
- An absent prerequisite, skipped arm, zero-test run, empty corpus, or unexecuted tail is not green.
- Test totals come from structured or reporter-authoritative output, not loose marker matching.
- Record known unrelated environmental failures once; final validation reports their current status.
- Run targeted checks after writable changes. Run the complete validation once on the exact merge candidate and once after merge on `main`.
- Run the expensive browser/device matrix once on the frozen merge candidate. The post-merge full gate remains required: reuse that matrix only when source, relevant inputs, environment and applicable policy prove equivalence and permit reuse; otherwise rerun affected arms, or the whole matrix when impact is unknown. A documentation-only change may reuse proven unaffected behavior evidence; it never erases failed evidence. Keep release qualification separate from development integrity and preserve the exact RQ-4.1 exception and representative-ARM requirements.
- The full gate is `pnpm exec turbo run lint typecheck build --force`, `scripts/dev/test-unit.sh --force`, `scripts/dev/test-integration.sh`, and `scripts/dev/test-e2e.sh smoke` when behavioral/device/E2E coverage applies. A nonapplicable arm needs evidence. Integration count is the nonzero resolved `scripts/gates/check-*.sh` + `scripts/tests/test-*.sh` inventory and must equal observed PASS records; E2E count is one selected runner plus a nonzero executable-assertion inventory from `.maestro/shell-smoke.yaml`. Every arm must finish with matching authoritative counts and no unexecuted tail.

## 8. Fresh-agent and context contract

Dispatch only the role, step, skill, worktree/HEAD, allowed writes, relevant AC/finding IDs, risks, artifacts, valid receipts, bounded files, frozen route, and result schema. Never send the full loop, history, unrelated plans, or raw logs when a compact artifact exists. Shard oversized source by invariant/component; never combine skills to fit a context window.

If a native worker ID exists only after spawn, first give the fresh child a harmless waiting bootstrap. Register it through `worker-start` (or the parallel review slot through `review-open`, or a predeclared serial slot through `review-bind`), then send its substantive task and generated bound schema. A bootstrap cannot read product scope or perform review/writes before registration. Track all leaf phases and use `worker-stop` only after verifying native terminal status; a semantic result or timeout alone does not prove the worker stopped. Replacement additionally queries the native descendant tree, including children absent from local records, before recording affirmative stop evidence.

Use a canonical cache-stable envelope. Put invariant repository policy, frozen executor/model route, story/spec/AC/risk identifiers, receipt hashes, and source hashes first in deterministic order; append reviewer-specific instructions and volatile retry details last. Do not put timestamps, random IDs, attribution headers, or changing prose in the stable prefix. Hash the envelope and record it with the event.

Size child wall-clock budgets above observed phase tail latency: at least 120 minutes for the ATDD and implementation phases, and at least twice the largest completed run for other model phases. Children checkpoint durable artifacts incrementally — spec, scaffolds, checklists, and receipts are written as produced — so a hard timeout loses only the unfinished tail and a resumed fresh child continues from the checkpoint instead of restarting.

Every dispatch includes its bounded result contract. Any machine packet it produces includes the exact generated schema for that packet; reviews always use the active generated review schema. Return only admitted fields, compact artifact references and validation evidence; never infer a machine-packet shape from prose or a historical example.

The story orchestrator freezes routing, dispatches fresh leaf tasks, performs deterministic lifecycle operations, records telemetry/checkpoints and retains digests; it never implements, reviews or silently substitutes for a missing child. Only the epic orchestrator selects stories. At context pressure, checkpoint and return a bounded continuation to the epic owner; replacement requires native proof the old owner and descendants stopped, then resumes this same story and counters. Return at most 250 words plus structured story/PR/SHA/receipt/checkpoint paths to the epic owner.

## 9. Close, ruling, and merge

After targeted obligations close:

1. A deterministic synchronization worker fetches `main`, records its SHA, and performs an ordinary no-conflict rebase. Only a semantic story-scope conflict dispatches `primary-high`; that child resolves the conflict, commits it, and freezes a new candidate HEAD.
2. The worker compares `reviewed_base_sha`, `reviewed_head_sha`, `story_diff_hash`, `risk_contract_hash`, and `review_receipt_hash` with the current candidate. Reuse the prior review only when `main` still equals the reviewed base, candidate HEAD and story diff are unchanged, every risk/spec/contract hash matches, and all remediation invalidations have valid receipts. If `main` moved, compute its delta and rerun only reviewers whose contracts intersect it after rebase. Run the complete step 8 wave when a conflict changed story code, a relevant contract changed, any required hash/receipt is absent, or non-impact cannot be proved. Every later source/test edit invalidates dependent hashes and returns through synchronization before reuse or review is reconsidered.
3. A deterministic finalize worker runs the full gate, creates the story PR only if absent (otherwise reuses it), and assembles evidence. It obtains fresh authenticated repository and base-branch metadata, then snapshots expected mandatory checks from branch-protection/ruleset APIs. A generic 403 never means "no rules." For a branch reported as protected or with ambiguous metadata, actual protection and rules enumeration remains mandatory and an unavailable endpoint blocks judging. For an explicitly unprotected branch, a supported observer may establish the empty enforced set only when the branch response itself says both `protected: false` and `protection.enabled: false`, including empty/off required-status metadata, and a precise rules API response proves that rulesets are unsupported for the confirmed repository tier/visibility. The observer independently derives the PR-triggered workflow/job inventory and conditions from tracked `.github/workflows` at the exact candidate plus the tracked CI contract.

   During the owner-approved Actions pause, derive and verify dormant definitions under `.github/workflows-disabled/` and the tracked CI contract; local security/configuration checks remain authoritative. Mixed active/dormant definitions fail. Do not restore hosted workflows or wait for intentionally disabled jobs. For enabled jobs, the preferred terminal observer is `timeout 20m gh pr checks "$pr" --watch --interval 10`. If its GraphQL rollup is denied, poll supported Actions REST workflow-run and job endpoints for the exact candidate SHA and `pull_request` event for the same bounded 20 minutes. Every enabled expected job must appear and conclude `success`; missing, pending, failed, timed-out, cancelled, or unknown results block judging. An intentionally GHAS-gated job may conclude `skipped` only when its exact tracked condition and current capability evidence prove the gate is inactive. Check legacy commit statuses through REST when accessible and record any access limitation. This is capability-equivalent observation, not a waiver: never disable protections, broaden credentials, change tier/visibility, or reinterpret endpoint denial as an empty requirement set.
4. Dispatch a fresh independent judge by explicit absolute `{worktree}/skills/release-review/SKILL.md` for Codex or OpenCode on the frozen executor-specific `primary-medium` route. Supply the complete existing project evidence packet and terminal exact-candidate CI digest, with the existing exact source/worker/receipt bindings and canonical result schema. Structural validation is never approval. The judge rules `accept` or `do-not-merge`; substantive unresolved risk returns through the coordinator to a fresh `primary-high` specialist. Validate the original result with the existing contracts before return and again before persistence. Record every completed ruling through `ruling` for numeric stories; bounded maintenance keeps its existing append-only private ledger without helper migration.
5. On accept, a deterministic merge worker refuses head drift, creates a two-parent merge commit preserving the reviewed candidate, updates local `main`, repeats the full gate, archives terminal evidence, writes lifecycle transitions while preserving `action_items`, pushes bookkeeping, and cleans up. On rejection, findings return to aggregation using the same PR; three completed rulings terminate fail-closed.

The merge-evidence packet is fatal if it lacks the merge-candidate SHA, every CI check and conclusion, AC→evidence mapping, review-packet disposition, traceability verdict, deviations, validation receipts, or rulings ledger. Sensitive changes require their activated specialist verdict; unresolved mixed-scope ambiguity fails closed.

After merge, independently verify the actual PR and two-parent merge commit against refreshed `origin/main`, the exact reviewed candidate ancestry and authoritative checks. Squash/rebase landing is not retirement proof; every owned commit must be an ancestor before removing the worktree and deleting its local and remote branch. Archive terminal state/receipts before cleaning only the owned worktree and branch, preserve shared control directories, and return verified completion to the epic owner for `complete-story`. A crash after merge requires reconciliation of the existing PR/merge and bookkeeping, never another implementation or duplicate merge. Optional retrospective records reconcile plan status and epic records when performed; it is not an invented mandatory completion gate.

Historical analysis is in [implementation-loop-optimization-report.md](implementation-loop-optimization-report.md); current role contracts govern execution.
