---
stepsCompleted: ['step-01-load-context', 'step-02-define-thresholds', 'step-03-gather-evidence', 'step-04b-subagent-performance', 'step-04e-aggregate-nfr', 'step-05-generate-report']
lastStep: 'step-05-generate-report'
lastSaved: '2026-11-27'
inputDocuments:
  - _bmad-output/implementation-artifacts/8-4-reconcile-the-passing-performance-evidence-with-release-auth.md
  - _bmad-output/test-artifacts/test-design/test-design-epic-8.md
  - _bmad-output/test-artifacts/perfetto-performance-20261116.json
  - docs/catalog-performance-release-requirement.json
---

# Story 8.4 performance evidence assessment

**NFR assessment: CONCERNS; RELEASE HOLD; invitations held.** This is an assessment, not a production receipt or release authorization. Frozen assessment source: `9d038332315d7eeb884c416292e7ef2d766cf507`; pinned contract: `1799dd712447038962b4ddf00a9ab06cf222b45a`. Story 8.3 is done; no later-story work is included. The supplied skill's analytical performance audit runs sequentially in this leaf; no delegation, browser collection or generic cross-domain audit. Project rules require HOLD for missing evidence even where the skill's generic CONCERNS wording is non-blocking.

The accepted November 16 benchmark remains 374.97701 ms cold first display and three passing 512-entry scroll trials. Startup release still requires **fully interactive <2000 ms** on an explicitly approved representative physical ARM target. Scroll acceptance remains per-trial **P95 ≤1000/60 ms and completion-deadline misses ≤1%**; these are distinct claims and contracts.

Corrected private HOST absence input was SHA-256 verified against `389f547c0b5a85d7f054a2c11dc385600bf00f82b8427026dc6e288ee42ee74e`. Exact authority: **Desktop HOST inspection of the project and host release evidence, relayed to the native coordinator**. Exact declaration: **evidence unavailable; RELEASE HOLD.** This is HOST inspection evidence, not human-owner approval, an owner-supplied measurement or a performance pass. No further missing-receipt search or recapture is needed for this assessment. Its absence permits scoped implementation while release remains held.

Candidate: versionCode 10, source `8ea0ad61c538528c0a41841abe2ab0abc0483d94`, AAB SHA-256 `49476fc3b62d499f4acfd75343a98cbbd6080da0ae623f08b387bfd0d0470ee5`; baseline versionCode 9. Candidate equivalence, fully interactive evidence and final Play-delivered identity remain unproven.

## Declared criteria and evidence ledger

Threshold sources only: `_bmad-output/implementation-artifacts/8-4-reconcile-the-passing-performance-evidence-with-release-auth.md` AC1–5 and `_bmad-output/test-artifacts/test-design/test-design-epic-8.md` NFR table / five Story 8.4 P0 scenarios. This assessment does not replace the Epic 8 strategy. Stable IDs below derive from domain plus label; order follows AC order. Security, reliability and maintainability are outside this bounded assessment, not passed. Other release obligations remain independent.

| Ledger ID | Supplied repository-relative implementation evidence | Supported observation |
|---|---|---|
| L1 | `_bmad-output/test-artifacts/perfetto-performance-20261116.json` | Exact benchmark identity, four trace digests, first-display-only semantics and three passing percentile/deadline trials; no candidate qualification. |
| L2 | `_bmad-output/test-artifacts/perfetto-performance-20261116.md` | Human record agrees with L1's measured scope; physical Pixel approval has no midrange qualification claim. |
| L3 | `docs/catalog-performance-release-requirement.json` | RQ-4.1 open; qualificationReceipt null; retained diagnostic digest pinned. |
| L4 | `docs/catalog-performance-release-requirement.md` | Records physical benchmark PASS separately and keeps release blocked; old preparation notes need dated reconciliation. |
| L5 | `scripts/gates/lib/check-catalog-performance.mjs` | Development deferral, strict emulator-native validation and unconditional release refusal remain separate. |
| L6 | `scripts/gates/lib/check-cold-start-budget.mjs` | Strict startup budget, paired records, capture/artifact checks and source/target checks exist; Displayed metric is semantically insufficient for interactive readiness. |
| L7 | `docs/cold-start-measurements.json`, `docs/performance-baseline.json`, `docs/performance-targets.json` | Current pair is 3304 ms x86_64 diagnostic; approved representative target registry is empty. |
| L8 | `docs/cold-start-history.json`, `_bmad-output/test-artifacts/catalog-performance-story-4-1.json` | Prior 5191 ms startup and three failed emulator Catalog trials remain diagnostic history. |

Private HOST attestations are a separately attributed supplement, not public ledger files or independently inspected binaries/traces. Narrow summaries confirm code9/code10 artifact/signing and bundled-Hermes bindings, archive/four-trace digests, and synthetic emulator flows only. They report both release gates exiting 1 and both selftests exiting 0; those are reused HOST results, not executions at this assessment HEAD. No fresh test or gate run is claimed. Corrected absence authority above supersedes any attribution to a human owner.

## Performance assessment

### Retained measured performance

`performance-retained-measured-performance` — AC1 / `8.4-INT-001`, E8-R08 (9): **PASS for recorded benchmark only**. Evidence L1/L2/L8. First display is 374.97701 ms (377 ms platform corroboration), not fully interactive. Scroll trials: frames **1218/1212/1221**, P95 **9.333488/8.987720/9.392609 ms**, deadline misses **2/0/0**, percentages **0.164204/0/0**. All 3651 actual/expected frames matched; none excluded. Each trial passes inclusive P95 ≤1000/60 and misses ≤1%; trial 1's 18.708894 ms maximum remains present and is not an every-frame failure. Exact cutoffs were declared operationally before capture; the founder approved the percentile/deadline approach, not separately those numbers.

Measured source `dd4b56845394c0eb5a082a72eb0d29886577640c`; optimized non-debuggable ARM64 Hermes APK SHA-256 `0d18e0c2d8913398beeb81685eb682eacedcbc84461ee3428d0bdf7bf001efa1`; archive SHA-256 `126e44315f35794e5c3d40931d772f43357ac2d0da3424e0eedfda7187d7f2e8`. L1 remains the four-trace identity authority. Fresh empty isolated startup and 512-entry seeded scrolling are different workloads. Keep legacy startup 3304/5191 ms and Catalog aggregate 23.563217483 ms / 29 intervals distinct; never transform means into percentiles or omit slow frames. Leave all original bytes unchanged.

### Candidate equivalence

`performance-candidate-equivalence` — AC2 / `8.4-INT-002`, E8-R04/E8-R08 (9): **CONCERNS; candidate qualification unknown**. Evidence L1 and narrow HOST artifact attestations; canonical readiness comparison is reused rather than repeated. The code9/code10 pair differs only by versionCode and shares embedded Hermes bytes per HOST; this is within-pair identity, not equivalence to the November benchmark.

| Dependency | Known boundary | Reuse decision / exact unknown |
|---|---|---|
| Package/config and instrumentation | Benchmark package, app config, Babel/Metro and native/JS benchmark tree differ from ordinary code10. Custom native collector was not started. | Preserve measured benchmark claim only; dormant collector does not remove the other instrumentation differences. |
| Startup/Catalog reachability | Startup observer/layout and Catalog read/row/layout/size/visibility observers differ; ordinary candidate guards benchmark params, receipt/mount and readiness with `__DEV__`. | Removing observers or keeping the read/fixture primitives equal does not prove timing neutrality or an interactive endpoint. |
| Native/build graph | Direct mobile declarations/nine lock importer additions and intervening native-module/backup/privacy/deletion source are known deltas. | No supplied comparison establishes benchmark↔code10 resolved native/autolink/Gradle graph, effective minify/resource-shrink/Hermes/bundler settings and their timing equivalence. Track each unknown; non-debuggable alone proves none of these optimization equivalences. |
| Signed artifact lineage | HOST proves ordinary code10 source/AAB→bundle-derived APK, package/version/non-debuggable/signing and bundled-Hermes identity under 8.3. | No measured code10 performance; no Play-generated installed APK mapping. AAB and APK digests legitimately differ; final Play link belongs to its later owner. |
| Current source provenance | Candidate→assessment input scope changes only `apps/mobile/app/(tabs)/catalog-release-params.render.test.tsx`, `apps/mobile/app/settings-matrices-part17.render.test.tsx`, `apps/mobile/src/navigation/wiring-lockfile.test.ts` per readiness finding; runtime/build inputs unchanged. | Existing startup whole-directory comparison includes these tests. Any test-only equivalence allowance needs an explicit exact-path/hash decision and negative changed-runtime control; do not broadly exclude tests or bypass provenance. |

These are already identified claim boundaries, not a new implementation prerequisite. If later candidate qualification depends on the unresolved native/build bridge, parent must request: **HOST: supply retained benchmark-source/APK→code10-source/AAB/derived-APK resolved native/autolink/Gradle and effective optimization/bundler input comparison, with hashes and a per-difference timing-relevance decision; otherwise mark that bridge unavailable and keep the affected claim unqualified. Existing proof only; no capture/device use.** No additional HOST action is needed to implement scoped measured-claim validation under HOLD.

### Fully interactive startup

`performance-fully-interactive-startup` — AC3 / `8.4-INT-003`, E8-R08 (9): **CONCERNS; no qualifying evidence**. Evidence L6/L7 plus corrected HOST absence. Required observation: machine-produced launch→fully-interactive timing **strictly <2000 ms**, exact endpoint/event semantics, approved representative physical ARM target and approval basis, timestamp, capture/artifact digests, and code10 source/native/build/installed-artifact binding. Every unobserved field remains unknown/null; a flagship Pixel benchmark approval does not establish representative midrange approval.

The current validator expects `measurement-source=activity-task-manager-displayed` while naming the target `cold_start_to_interactive`; capture text markers, registry metadata and a synthetic green fixture do not establish an interactive event. Never round 374.97701 to satisfy positive-integer legacy timing, rename it, or mark the diagnostic pair release-qualified. Preserve legacy development semantics/history; any future interactive receipt must identify and prove the actual interactive endpoint independently. The absence response already resolves the search question and keeps release held without blocking scoped implementation.

### Supported receipt handling

`performance-supported-receipt-handling` — AC4 / `8.4-UNIT-004`, E8-R04/E8-R08 (9): **CONCERNS; implementation/tests pending**. Evidence L5/L6 shows existing handling; static test inventory in `scripts/tests/test-check-cold-start-budget.sh` and `scripts/tests/test-check-catalog-performance.sh` supplies reusable fixtures/planted arms, not a fresh coverage result.

Extend the existing wrapper/library pairs and their existing fixture families only after parent review. A supported measured-claim receipt must distinguish **valid recorded first display**, **valid recorded percentile/deadline scrolling**, **candidate-equivalence status**, and **interactive release qualification**. Bind claim/metric version, measured source/APK, archive/trace/query identities, target/build/workload, per-trial counts/coverage/values and declared criteria to L1's immutable record; recompute judgments without aggregate substitution or new frame exclusions. Bind any separate candidate bridge to exact source/artifacts and dependency comparisons; unknowns are not wildcards. New field names/schema remain an implementation decision, not invented authority in this assessment.

Acceptance of this retained measured claim can be positive in a bounded validation mode while `--release` stays nonzero. The receipt must explicitly retain `interactive=unmeasured`, candidate equivalence unproven and release HOLD. Keep default development deferral and legacy strict-native behavior; supported Perfetto input must not masquerade as the legacy emulator whole-run series. A future genuine interactive path must reject Displayed-only evidence regardless of favorable timing/metadata. Do not add another gate, collector, watcher, monitor or recapture path.

| Named case for later existing-validator tests | Required observation |
|---|---|
| valid-scoped-benchmark | Exact retained receipt accepts only first-display/three-trial measured claims; candidate qualification false, interactive unknown, release/invitations HOLD. A synthetic valid fixture proves validator behavior only, never actual measurement or candidate qualification. |
| missing-evidence | Absent receipt, trial, capture, target approval or required bridge produces a named refusal of the affected claim and nonzero release; no null→pass. |
| malformed-evidence | Invalid JSON/schema, wrong types, NaN/nonfinite/negative values, inconsistent frame census, pair mismatch, unsupported metric or fabricated status produces named refusal. |
| stale-source-or-candidate | Wrong/unreachable source, relevant reachable runtime/build drift, wrong code/AAB/APK, capture/archive/trace hash mismatch refuses affected reuse. Test-only exception, if approved, accepts only its exact pinned three paths. |
| startup-strict-boundary | Exactly 2000 ms and above fail interactive release; below 2000 succeeds only with independently supported interactive semantics and every target/artifact/provenance prerequisite. Displayed-only stays held even below the limit. |
| scroll-inclusive-boundaries | Each trial at P95=1000/60 and misses=1% satisfies only those scalar limits; either above fails; no averaging trials. Preserve official percentile semantics and rounding precision, workload and complete coverage. |
| emulator-or-debug | Emulator (including ARM emulator), unsupported/unapproved target, debug/development or unknown build class never establishes physical representative release; optimized benchmark may still prove only its own scoped measurements. |
| status-only-or-zero-work | Closing RQ-4.1/changing a label, empty trials, omitted slow frames, zero authoritative test counts, skips or partial execution never opens release. |

### Consistent release lineage

`performance-consistent-release-lineage` — AC5 / `8.4-INT-005`, E8-R08 (9)/E8-R11 (6): **CONCERNS; reconciliation implementation pending**. Evidence L3/L4/L5/L6/L7 plus HOST gate exits agrees on HOLD. RQ-4.1 remains open/null qualification; E7-A4 carries unresolved E2-A1/E3-A1 interactive representative-ARM proof. Parent must later reconcile Markdown/JSON, actual validator outputs and lineage together. Update stale RQ preparation notes with the already completed 8.3 direct-dependency/build repair; preserve their historical meaning. A measured scroll PASS cannot close startup, candidate equivalence, final Play identity or other unproven release obligations. No story/sprint/status edit is performed here.

## Decision and bounded handoff

```yaml
assessment: CONCERNS
audited_domains: {security: N/A, performance: CONCERNS, reliability: N/A, maintainability: N/A}
measured_benchmark: PASS
candidate_equivalence: UNKNOWN
fully_interactive: UNMEASURED
representative_arm_qualification: UNPROVEN
rq_4_1: OPEN
e7_a4_e2_a1_e3_a1: OPEN
release: HOLD
invitations: HOLD
scoped_implementation_may_continue: true
```

This snippet is an assessment summary, not a production gate receipt. No blanket compliance percentage, other-domain pass or new broad NFR threshold is inferred. Missing implementation observations are candidate timing/equivalence, fully interactive representative-ARM proof and executed new receipt handling; they remain CONCERNS rather than invented measurement failures or passes.

Parent handoff: review these semantics, then separately authorize existing-validator ATDD/implementation and exact status-reconciliation paths. Reuse the five Epic 8 P0 scenarios above. Through `scripts/dev/lib-filter.sh`'s `run_capped`, extend/run `scripts/tests/test-check-cold-start-budget.sh`, `scripts/tests/test-check-catalog-performance.sh .` and `scripts/tests/test-release-gate.sh .`; record both current release refusals separately as expected HOLD outputs, not test passes. Parent owns one integration run on the frozen implementation candidate and independent acceptance. All future scratch fixtures must be isolated and destroyed on green/red/interruption; cleanup failure is a named red. No runtime/browser/device test is required or authorized for this assessment.

Verification/DOX: bounded source/contract inspection; private absence SHA-256 matched; publication-hygiene inspection and staged `git diff --check` clean. Byte comparisons against frozen HEAD confirmed unchanged Perfetto Markdown/JSON, historical Catalog diagnostic, startup history/pair/target registry and RQ-4.1 Markdown/JSON. No product tests, source changes or receipt adaptation. Root `AGENTS.md`, applicable indexes and gate child contract intentionally unchanged: this assessment applies existing ownership, evidence semantics, privacy and release rules without changing durable contracts. No new child boundary is needed. No helper-state writes, push, merge or lifecycle ownership.

Telemetry: executor `codex`; requested/resolved route per dispatch `primary-high`, `gpt-6.1-sol/high`; requested/configured effort `high` per qualified parent dispatch. Observed internal effort, usage, turns and wall-time telemetry `null`; no hidden-setting self-attestation or model substitution.
