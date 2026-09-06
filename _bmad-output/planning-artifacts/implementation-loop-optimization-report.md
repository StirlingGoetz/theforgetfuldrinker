# Research Report: Making Agentic Implementation Loops Converge

## Executive summary

Agentic implementation loops often become expensive without becoming safer. The common failure is a serial chain of broad reviewers: each reviewer starts from scratch, discovers a new batch of issues, and forces every earlier stage to run again. The process rewards perpetual discovery instead of controlled convergence.

This study examined a BMAD-based implementation loop and two long-running story records. The evidence showed repeated full test runs, repeated clean automation passes, successor findings within the same invariant, and remediation cycles triggered by findings that the underlying review skill classified as approvable with comments. One story reached six remediation waves; another reached the tenth-wave terminal bound while still holding fixable findings.

The recommended design keeps the rigor that matters—story-specific test planning, ATDD, test automation, independent review, traceability, specialist review, full pre-merge validation, and fail-closed merge decisions—while changing how those controls interact:

- use one fresh, narrowly scoped agent per skill;
- review one frozen source snapshot through independent lenses;
- aggregate all findings before remediation;
- fix every story-introduced high and medium issue plus consequence-based blocking lows;
- revalidate only the evidence invalidated by the fix;
- retain one final broad scan and full rebased validation;
- store current state and evidence in compact machine-readable artifacts.

The result is not fewer quality controls. It is fewer repeated controls, smaller model contexts, and a clearer path to a successful release gate.

## Research question and method

The question was: **How can an unattended multi-agent implementation loop use fewer tokens and remediation waves without materially weakening implementation quality?**

The analysis used:

1. Structural review of the active implementation-loop contract.
2. Token measurement of the always-loaded loop document.
3. Forensic review of two completed or terminal story ledgers.
4. Classification of findings by severity, source, invariant, and remediation wave.
5. Counterfactual analysis of which stages actually needed rerunning after each fix.

This is an operational case study, not a controlled benchmark. Its quantitative observations establish the presence and shape of repeated work; they do not claim a universal percentage reduction for every repository or model.

### Evidence identity ledger

| Evidence | Immutable identity | Measurement method |
|---|---|---|
| Prior implementation loop | Commit `c348a07`; blob `92eb7df90f2c9abacaef348287f6d1add96159fa` | 9,197 tokens using `count_tokens.py` with `tiktoken` `cl100k_base` |
| Story case A terminal ledger | Integrity-only local evidence: non-merged worktree at HEAD `48d15a852a1792371b996bfd46ec1cddbfac84cd`; file SHA-256 `bf9cb30735a2a298697d69441e10a1f7578dac5fc4712817875afd432514064e` | `_bmad-output/implementation-artifacts/3-1-log-flow-shell-type-cascade-entries-table.md` in that worktree; not independently recoverable from git |
| Story case B ledger | Commit `c348a07`; blob `bd52d93dfddb4796abd9ed0f7500e0a6c1032044` | `_bmad-output/implementation-artifacts/2-3-encrypted-local-store-ota-safe-schema.md` |

The historical measurement is reproducible without trusting the current path: `uv run .agents/skills/bmad-workflow-builder/scripts/count_tokens.py <(git show 92eb7df90f2c9abacaef348287f6d1add96159fa)`. The story counts came from the named ledgers; case A is transparent but integrity-only local evidence, not a portable merged result.

## Observed evidence

### Always-paid context

The active loop document measured approximately 9,200 tokens before an agent loaded its BMAD skill, story specification, architecture, UX material, source, tests, or prior findings. The same document included core routing, TUI adapters, security rules, historical kickoff prompts, and amendment history, even though most agents needed only one step contract.

### Story case A

The larger story accumulated 24 adversarial code-review findings: 8 high, 11 medium, and 5 low. Its initial test-quality review also reported a large set of assertion, determinism, isolation, and maintainability defects.

Important patterns included:

- repeated test-automation reruns that found no new nonduplicate coverage gap;
- repeated execution of the same Node and rendering suites by implementation, automation, test review, and code review agents;
- two remediation waves triggered even though the test-review skill's result was effectively “approve with comments”;
- four successive findings around one accessibility invariant;
- two successive defects in the same test-result counter;
- a terminal tenth-wave stop with four fixable findings still open.

### Story case B

An earlier story reached six remediation waves. Several later findings were successor parser cases within the same underlying invariant. The loop repeatedly broadened the harness to close one demonstrated shape at a time before eventually replacing the fragile approach with a parser-based solution.

Together, the cases indicate a workflow problem rather than two unusually difficult stories: serial unrestricted rediscovery and full downstream replay make the bound measure reviewer timing more than engineering convergence.

## Root causes

### 1. Serial review creates serial discovery

Test automation, test review, adversarial code review, traceability review, party review, and close validation were separate late finding sources. A clean result from one did not constrain the next. When each review began from the full story, the discovery horizon reset.

**Effect:** findings that could have formed one remediation packet arrived in several waves.

### 2. “Must fix” was treated as “restart everything”

The workflow correctly valued quality, but it coupled remediation obligation to total gate invalidation. A medium maintainability issue could require the same replay as a broken acceptance criterion or data-corruption defect.

**Effect:** reasonable fixes became disproportionately expensive, encouraging either terminal failure or pressure to weaken quality policy.

### 3. Revalidation ignored change impact

Review agents often reran complete suites and reevaluated historical repairs even when the remediation touched a test helper, constant name, comment, or narrow component branch.

**Effect:** tokens and execution time were spent reconfirming evidence whose inputs had not changed.

### 4. Findings were patches, not invariant envelopes

Reviewers described the demonstrated failure but did not always inspect sibling cases or articulate the root invariant. Remediation then closed one example, and a later fresh reviewer found the next layer.

**Effect:** accessibility, schema, parser, and evidence-counter problems appeared as successor findings rather than one root-cause task.

### 5. Test automation was used as a ritual rerun

Post-implementation automation is valuable because it sees the completed behavior and can fill missing branches, integration paths, and failure cases. Repeating the entire automation workflow after changes unrelated to coverage is not valuable.

**Effect:** several automation agents performed full audits and correctly added nothing.

### 6. Durable state became durable narrative

Fresh agents needed restart-safe state, but the story ledger repeated counts, hashes, lifecycle status, resolved findings, probes, exclusions, and integration caveats in multiple prose sections.

**Effect:** every fresh agent paid to recover a small current-state slice from a growing historical record.

### 7. Deterministic plumbing consumed model context

Story selection, status transitions, counters, hash comparisons, result-shape checks, retry bounds, evidence-packet completeness, and SHA-drift checks have deterministic answers.

**Effect:** models repeatedly performed work better suited to compact scripts or structured state.

### 8. Mandatory party review duplicated existing gates

Multi-persona review can resolve cross-domain disagreement, but as a routine release gate it followed multiple independent quality and acceptance reviews.

**Effect:** another late source of opinions and possible remediation existed even when no ambiguity required a roundtable.

## Recommended architecture

### One skill per fresh agent

Do not combine several BMAD workflows into one long-running agent. Smaller or locally hosted models are especially vulnerable to context exhaustion and weak condensation.

A reference story flow is:

1. Story creation.
2. Epic test strategy, once when absent.
3. Compact story-specific test design.
4. ATDD scaffolding.
5. Implementation.
6. Post-implementation test automation.
7. Independent review wave on one frozen source snapshot.
8. Findings aggregation.
9. Consolidated remediation.
10. Impact-based revalidation.
11. Synchronize, reuse review receipts only when every dependency hash is unchanged, otherwise rerun the affected or full blocker scan, then validate that exact candidate.
12. Independent release ruling and merge execution.

The review wave is logically parallel: every reviewer sees the same source version and cannot consume another reviewer's remediation. Resource-constrained local-model environments may execute the reviewers sequentially; the frozen snapshot and aggregation barrier preserve the same semantics without requiring simultaneous GPU capacity.

### Two-layer test design

Run the full test strategy once per epic, then retain a fresh story-specific test-design agent for every story.

The epic strategy owns shared risks, environments, fixtures, journeys, test levels, and cross-story coverage. The story brief owns concrete acceptance mapping, story-specific boundaries, negative cases, accessibility states, data constraints, specialist risks, exclusions, and the ATDD handoff.

This avoids repeatedly reconstructing epic strategy without sacrificing the details most likely to prevent late defects. Story test design reruns only when the story's scope, acceptance criteria, public contracts, or risk classification changes.

### Keep test automation, but invalidate it deliberately

Run post-implementation test automation once before review. It compares the story brief, completed behavior, and current tests, then adds only genuine missing automation.

Rerun automation during remediation only when:

- behavior changed;
- tests or coverage changed;
- a coverage gap was reported; or
- a public contract or risk tag changed in a way that creates new test obligations.

Do not rerun it for comments, documentation, naming, fixture extraction, or other changes that cannot alter coverage.

### Aggregate independent findings before fixing

Use fresh, read-only reviewers for test quality, code and acceptance, traceability, and activated specialist risks. Each finding should name:

- severity;
- violated invariant or acceptance criterion;
- reachability and consequence;
- root cause;
- affected files and sibling cases inspected;
- the check that proves closure.

A separate aggregation agent receives structured findings rather than source or raw logs. It deduplicates by violated invariant and produces one remediation packet.

### Separate remediation obligation from gate invalidation

Fix before merge:

- every story-introduced high or medium issue;
- low issues affecting acceptance, correctness, regression safety, security, privacy, data integrity, required accessibility, build/test health, or evidence trustworthiness;
- any release-record defect that makes the merge decision unreliable.

Other low findings become advisories. They may be fixed opportunistically but do not independently restart remediation.

After a fix, rerun only affected gates. A medium maintainability issue can remain mandatory while requiring only a targeted maintainability/test-quality verification rather than a complete pipeline replay.

### Make convergence monotone

The first review is broad. Remediation verification is scoped to active findings, changed files, affected acceptance criteria, and activated risk contracts.

Targeted verifiers stay within the changed dependency surface rather than searching unrelated code. Any credible story-introduced high/medium or consequence-blocking low they observe still enters the packet. Proven pre-existing findings and out-of-scope nonblocking lows remain advisories.

Dependency routing should be explicit: scope, acceptance, public-contract, or risk changes rerun story design, affected ATDD, automation/tests, then relevant reviews; behavior-only changes start at affected ATDD; test-only changes start at automation/test review; record-only changes use deterministic checks. Rebase before the final broad blocker scan so the reviewed snapshot and merge candidate are identical. Any later source/test edit invalidates that scan.

### Use validation receipts

Every writable source snapshot should carry compact receipts containing:

- source SHA;
- command and environment identity;
- tested scope;
- positive task, suite, and test totals;
- result and evidence path.

Read-only reviewers reuse receipts for unchanged inputs and run only diagnostic probes needed to judge a finding. Full validation runs on the rebased merge candidate and again after merge.

Structured reporter data should be authoritative for test counts. Loose checkmark, cross, or substring matching is not reliable release evidence.

### Use compact working state

Separate three concerns:

- stable human story specification;
- current machine-readable loop state;
- append-only event history.

Keep runtime state and review packets in a gitignored, workspace-persistent control directory so aggregation cannot dirty or change the candidate under review. The state should contain only source SHA, phase, risks, active findings, receipts, retry counts, and next action. After merge, archive a compact terminal summary and packet in tracked artifacts. Fresh agents receive the distillate plus exact task files—not the historical ledger.

### Move deterministic work out of prompts

Where practical, use small tested scripts for:

- eligible-story selection and ordering;
- state-machine transitions and retry counts;
- scenario/test inventory and skip detection;
- result-schema validation;
- evidence-packet completeness;
- CI conclusion collection;
- SHA-drift refusal;
- post-merge status updates.

Models should retain judgment over severity, root cause, coverage adequacy, ambiguity, and release acceptance.

### Make party review exceptional

Run multi-persona review only for unresolved cross-domain disagreement or material product/architecture ambiguity. It should not duplicate normal code, test, acceptance, traceability, or specialist review.

## Context design for affordable and local models

Each agent should receive one bounded context capsule:

- one role and one skill;
- one source snapshot;
- relevant acceptance or finding IDs;
- exact source/test files or a diff shard;
- active risk tags;
- current receipts;
- a compact return schema.

Do not send the full workflow manual, remediation history, unrelated planning documents, or raw logs. If the relevant code exceeds the model window, shard by invariant or component and use fresh sibling agents. Do not combine skills to compensate for a small context window.

This model also permits executor-specific capability tiering: strong engineering models own high-leverage design, coding, remediation, and release judgment; balanced models own narrow review and trace work; a low-cost model consolidates structured findings; and the highest-capability model remains a bounded failure circuit breaker.

## Trade-offs and safeguards

| Change | Benefit | Risk | Safeguard |
|---|---|---|---|
| Parallel review on one snapshot | One discovery packet instead of serial batches | More peak concurrency | Run logically parallel reviewers sequentially on local hardware while keeping the snapshot frozen. |
| Targeted revalidation | Removes repeated unaffected work | Incorrect invalidation could miss a regression | Define invalidation by behavior, API, tests, risk tags, and affected ACs; retain the final full validation. |
| Nonblocking low advisories | Prevents cosmetic findings from exhausting bounds | Small debt can accumulate | Record advisories, fix trivial ones in the same wave, and track recurring categories. |
| Compact state | Reduces context and contradictions | Less inline forensic narrative | Preserve append-only events, linked evidence, and git history. |
| Conditional party review | Removes duplicate ceremony | Cross-domain tension may be missed | Activate it whenever reviewers disagree materially or ambiguity remains. |
| Deterministic scripts | Exact, cheap bookkeeping | Script maintenance | Keep scripts small, tested, and limited to plumbing rather than judgment. |

## Adoption plan

1. Freeze the existing loop and capture baseline metrics from recent stories.
2. Introduce compact loop state and validation receipts without changing quality policy.
3. Place independent reviewers behind one frozen-snapshot aggregation barrier.
4. Change remediation from full replay to explicit invalidation-based routing.
5. Retain story-specific test design and the initial post-implementation automation pass.
6. Make high/medium plus consequence-based lows the remediation obligation policy.
7. Move party review to exception handling.
8. Carve historical examples and platform-specific mechanics out of the always-loaded contract.
9. Automate deterministic selection, counting, schema validation, and merge-packet checks incrementally.

## Metrics to monitor

Measure per story:

- input and output tokens by agent/skill;
- number of full versus targeted test-suite executions per source SHA;
- number of automation runs that add no test;
- findings discovered in initial review versus later waves;
- remediation waves and recurring finding families;
- percentage of findings classified as high, medium, blocking low, or advisory low;
- elapsed time from implementation-complete to merge-ready;
- defects found after merge;
- context-window failures or compaction recoveries.

The redesign succeeds when remediation waves and repeated executions fall without an increase in escaped high/medium defects, false-green evidence, or post-merge regressions.

## Portable reference policy

A concise implementation loop can use this policy:

> Give each BMAD task to a fresh agent with one bounded context. Plan story-specific tests before ATDD, automate after implementation, and review one frozen source version through independent quality, acceptance, traceability, and applicable risk lenses. Aggregate all findings before fixing. Remediate every story-introduced high and medium issue plus consequence-based blocking lows in one packet. Revalidate only invalidated evidence, then run one final broad blocker scan and full rebased validation. Keep current state machine-readable, preserve append-only evidence, and fail closed when bounded obligations cannot be resolved.

## Conclusion

The central optimization is controlled convergence. Rigor comes from relevant independent evidence and a strong final gate—not from asking every reviewer to rediscover the entire story after every edit. A loop built around frozen snapshots, combined findings, root-cause remediation, targeted invalidation, compact state, and fresh narrow agents is both more affordable and more likely to finish successfully.
