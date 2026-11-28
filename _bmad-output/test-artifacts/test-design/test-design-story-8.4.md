---
runScope: story-delta
runKey: story-8.4
workflowStatus: completed
phase: test-design
executionMode: sequential
sourceHead: e45295b552d4c7a5ee432514e7c133de1a06d952
inputDocuments:
  - _bmad-output/implementation-artifacts/8-4-reconcile-the-passing-performance-evidence-with-release-auth.md
  - _bmad-output/test-artifacts/test-design/test-design-epic-8.md
  - _bmad-output/test-artifacts/story-8-4-performance-release-assessment.md
---

# Story 8.4 test-design delta — ATDD handoff

Planning only; reuse the accepted Epic 8 strategy and immutable performance assessment. No strategy revalidation, NFR reassessment, measurement search or qualification rerun. All coverage below is planned, not executed. Candidate versionCode 10: source `8ea0ad61c538528c0a41841abe2ab0abc0483d94`, AAB SHA-256 `49476fc3b62d499f4acfd75343a98cbbd6080da0ae623f08b387bfd0d0470ee5`. Ordinary candidate bridge UNKNOWN; interactive startup UNMEASURED; RQ-4.1 OPEN; release and invitations HOLD. Final Play identity remains its later owner's obligation.

## AC mapping and risk reuse

| AC / existing P0 scenario | Planned check and level | Risk |
|---|---|---|
| AC1 / 8.4-INT-001 | Existing Catalog validator integration accepts retained first display plus three scroll trials only within their measured scope; preserve immutable originals and failed diagnostics. | E8-R08 (9) |
| AC2 / 8.4-INT-002 | Existing provenance decisions and integration fixtures distinguish benchmark identity, ordinary candidate equivalence and final installed identity; changed/unknown dependencies cannot qualify affected reuse. | E8-R04 (9), E8-R08 (9) |
| AC3 / 8.4-INT-003 | Startup decision tests plus CLI refusal prove Displayed is never interactive, even below 2000 ms with favorable metadata. Future interactive admission needs independently supported event semantics. | E8-R08 (9) |
| AC4 / 8.4-UNIT-004 | Extend existing decision/selftest and shell fixture families with the ten guard groups below; assert exact claim, named reason, exit and positive authoritative counts. | E8-R04 (9), E8-R08 (9) |
| AC5 / 8.4-INT-005 | Existing release-wiring integration checks machine/human agreement with both gate results and RQ/action-item lineage; status edits alone cannot authorize. | E8-R08 (9), E8-R11 (6) |

These five inherited P0 scenarios cover this delta; atomic fixtures may be more numerous. Pure decision tests own scalar/shape branches; CLI fixtures own provenance, exit and status composition. No device substitute or new coverage percentage. Existing BETA-NFR3 provenance and BETA-NFR4/5 evidence discipline apply; accepted NFR findings remain unchanged.

## Proposed supported receipt semantics

This is a behavioral contract for later existing-validator ATDD, not an assertion that a new schema or CLI mode already exists. Keep existing default development deferral, legacy strict-native and release behavior separate. Extend the existing Catalog `--receipt` dispatch to recognize an explicitly versioned retained-Perfetto claim family; do not coerce it into the legacy emulator whole-run series. Existing startup release handling gains semantic refusal independently of timing. No new gate, collector, monitor or capture path.

The supported result must expose the following logical fields in a machine-readable summary and matching human output from the existing gate. These names are proposed, to be frozen by ATDD before implementation; no new durable real measurement file is implied:

| Result field | Retained valid benchmark result | Admission rule |
|---|---|---|
| `retained.firstDisplay` | ACCEPTED_MEASURED, 374.97701 ms, metric first display | Exact retained identity and first-display semantics; never convert or round into legacy interactive timing. |
| `retained.scrollTrials` | ACCEPTED_MEASURED, three independent trials | Each P95 ≤1000/60 ms and completion-deadline misses ≤1%; complete matched frame census; no every-frame maximum or cross-trial averaging. |
| `candidateEquivalence` | UNKNOWN | Only exact supported dependency/artifact bridge may establish equivalence for a named claim; no boolean inferred from non-debuggable or matching Hermes alone. |
| `interactiveStartup` | UNMEASURED | Only independently supported launch→fully-interactive event semantics, exact binding and strictly <2000 ms can qualify this claim. |
| `rq4_1`, `release`, `invitations` | OPEN, HOLD, HOLD | Gate outputs and human lineage agree; neither retained acceptance nor candidate equivalence grants overall release or invitation authority. |

Valid retained claim validation may exit 0 with its explicit limited scope while real `--release` remains nonzero. Missing/malformed required retained evidence rejects the affected claim by name. An absent candidate bridge is explicitly UNKNOWN, never an invalidation of the preserved historical measurement itself. A false claimed bridge must be rejected. No synthetic fixture acceptance establishes real performance qualification.

Receipt admission binds claim/metric schema version; immutable retained-record digest; measured source/APK; archive plus all four trace digests; official Perfetto query identity and percentile/deadline semantics; timestamp; target/ABI and approval scope; build/instrumentation class; workload and complete per-trial coverage/counts/values/criteria. Recompute scalar judgments from retained authoritative values; do not re-query or recapture traces for this task. Measured source/APK/archive identities and every trial value remain exactly those in the accepted assessment and retained JSON.

Keep empty isolated-install startup distinct from the 512-entry scroll workload. Scroll counts are 1218/1212/1221 (3651 total), P95 values 9.333488/8.987720/9.392609 ms, deadline misses 2/0/0; retain all frames, including the 18.708894 ms maximum. Compare against exact 1000/60, not a rounded 16.667 threshold. Preserve official rounding/precision and missed-deadline denominator; no added tolerance or removed frames.

Any candidate bridge additionally binds exact measured and candidate source commits, code10 AAB digest, bundle-derived APK digest and derivation/signing/Hermes chain, plus package/config, instrumentation, startup/Catalog reachability, native/autolink/Gradle graph and effective optimization/bundler input comparisons. Each dependency is equivalent, changed or unknown with evidence and claim-specific timing relevance. AAB and derived APK need linked identities, not equal digests. Unknown derived-APK values stay null here. Final Play-installed identity stays pending separately.

Future interactive admission additionally requires independently supported launch origin and actual interactive endpoint/event semantics tied to capture bytes and candidate runtime, capture/artifact digests, timestamp, approved representative physical ARM target and approval basis, build/workload and installed-artifact lineage. Receipt labels, a registry entry, matching text markers or renaming Displayed are insufficient evidence of that endpoint. A Pixel benchmark approval does not establish representative midrange approval. Without supported semantics, even a synthetic favorable receipt must be refused.

## Fixture matrix — ten explicit guard groups

G01–G08 retain the assessment table's eight named case groups; G09 carries its named `performance-consistent-release-lineage` obligation; G10 separately counts the semantic refusal already required by that assessment. This is ten planned guard groups, not ten executed tests.

| Guard | Positive/control fixture | Negative fixtures and required observation |
|---|---|---|
| G01 `valid-scoped-benchmark` | Exact retained fixture accepts first display and all three scroll claims; synthetic equivalent fixture proves only validator behavior. | Candidate/interactive/release promotion from those claims refuses; real outcome stays UNKNOWN/UNMEASURED/HOLD. Original measurement/history bytes unchanged. |
| G02 `missing-evidence` | Complete isolated fixture with each required dependency present. | Remove receipt, trial, capture, target approval or required bridge field individually: named affected-claim refusal; release nonzero. Absent bridge remains UNKNOWN in retained-only validation. |
| G03 `malformed-evidence` | Supported version, metric, types, matching pair and complete counts. | Invalid JSON/version/type, nonfinite or negative scalar, mismatched pair, unsupported metric, fabricated status, inconsistent counts/digests: named refusal. No null-to-pass or numeric coercion. |
| G04 `stale-source-or-candidate` | Exact reachable source, source/runtime/build and AAB→derived-APK bindings. | Unreachable source, reachable changed runtime/build, wrong code/AAB/APK, stale bridge, archive/trace/capture digest mismatch each refuse affected qualification. Metadata-only matching cannot override changed bytes. |
| G05 `startup-strict-boundary` | Hypothetical supported genuine interactive fixture at 1999 ms can pass only its startup validator with all other prerequisites; no real qualification inferred. | 2000 and 2001 ms fail; below-threshold fixture with any unsupported semantic/target/artifact binding still fails. Never populate real records/registry with this fixture. |
| G06 `scroll-inclusive-boundaries` | Three independent complete trials each at P95=1000/60 and misses=1% satisfy scalar limits; 100 misses/10000 frames is an exact 1% fixture. | One trial above either limit fails despite better other trials; a value above 1000/60 but below rounded 16.667 fails; omitted slow frames or substituted means fail. Limits alone do not prove provenance. |
| G07 `emulator-or-debug` | Synthetic optimized non-debuggable physical target with explicitly supported approval tests admission only. | x86/ARM emulator, unapproved/unsupported target, debug/development or unknown build class never qualify representative physical release; retained benchmark scope stays distinct. |
| G08 `status-only-or-zero-work` | Named assertions with positive authoritative fixture/test totals and complete trials. | Closed tracker/changed label without supporting receipt, empty trials/frames, missing capture, skips, partial execution or zero counters cannot produce release PASS; omissions are named. |
| G09 `performance-consistent-release-lineage` | Machine/human results retain first-display/scroll acceptance, candidate UNKNOWN, interactive UNMEASURED, RQ OPEN and release/invitations HOLD together; preserve E7-A4/E2-A1/E3-A1. | Contradictory Markdown/JSON, status-only closure or one green gate masking the other gate's HOLD fails consistency. Separate expected release refusals from passing harness assertions. |
| G10 `first-display-not-interactive` | Genuine supported event semantics, if later independently established, can be exercised in an isolated fixture. Until then its admission is BLOCKED, not invented. | Displayed-only at 374.97701 or 1999 ms remains non-qualifying even with approved ARM metadata, signed optimized artifact, matched hashes and `cold_start_to_interactive`/`release-qualified` labels. Renamed event/marker-only and unsupported purported interactive receipt also refuse. |

G05's future positive and G10's genuine-event positive require a supported semantic contract; if unavailable ATDD freezes refusal plus the named pending admission rather than fabricating event authority. Existing metadata-only qualified-ARM-green fixtures must cease to imply interactive release; preserve their useful structural assertions with the correct semantic outcome.

Provenance exception: none is approved by this brief. A later exact test-only allowance is permissible only with supported pinned before/after hashes for precisely `apps/mobile/app/(tabs)/catalog-release-params.render.test.tsx`, `apps/mobile/app/settings-matrices-part17.render.test.tsx`, and `apps/mobile/src/navigation/wiring-lockfile.test.ts`. Require explicit source endpoints, an exact changed-path set and hash comparison. Its synthetic positive must accompany a reachable changed-runtime negative; altered hash, fourth path or changed build input refuses. Until pins/decision are supplied, retain existing refusal. Never exclude all tests/directories or inherit diagnostic exceptions into release.

## File scope and ATDD sequence

This phase writes only this brief; run identity lives in its frontmatter, so no separate checkpoint is needed. Existing code/fixtures were inspection-only. Later assigned ATDD may extend `scripts/tests/test-check-cold-start-budget.sh`, its existing `scripts/tests/fixtures/check-cold-start-budget/` family, `scripts/tests/test-check-catalog-performance.sh` and `scripts/tests/test-release-gate.sh`. Catalog/release cases should use their existing isolated temporary fixture roots. Later implementation stays within existing startup/Catalog wrapper+library pairs under `scripts/gates/`; read that child DOX before edits. Parent separately scopes any RQ Markdown/JSON or CI-lineage reconciliation.

1. Freeze assertion/result schema and the ten guard groups before code. Build coherent positive fixtures, then mutate one cause at a time; assert claim/status/exit/reason together. Use fictional fixture identities and self-cleaning temporary repositories/captures on success, failure and interruption; cleanup failure is a named red.
2. Execute the RED scaffold at least once through approved `run_capped`, recording actual counts, source, command, fixture/input hashes and named semantic failures. Existing support that already passes is not a fabricated RED; never count committed-but-unexecuted scaffolding as proof.
3. Implement only the supported existing-validator adapter/refusal; repeat targeted wrappers after changes. Parent owns frozen integration, independent acceptance and any lifecycle progression. No nightly/weekly rerun, device matrix or new NFR audit is introduced by this delta.

Proposed targeted ATDD commands, not run by this planning leaf:

```bash
source scripts/dev/lib-filter.sh
run_capped story-8.4-startup -- bash scripts/tests/test-check-cold-start-budget.sh
run_capped story-8.4-catalog -- bash scripts/tests/test-check-catalog-performance.sh .
run_capped story-8.4-release-wiring -- bash scripts/tests/test-release-gate.sh .
```

Record actual counters rather than treating wrapper exit zero as sufficient. Capture both real release-gate nonzero HOLD results separately through the same approved primitive during the parent's later validation; these are expected refusals, not performance passes. Reuse accepted evidence; do not execute stored device commands. All phone/ADB/Maestro/emulator lanes are BLOCKED/pending HOST, never skips or passes. HOST independently owns Pixel feasibility, identity/signature, representativeness and under-2s endpoint investigation with data preservation; this brief authorizes no such operations. No Play/Expo operations, upload, rollout, invitation or audience change.

## Planning verification and DOX

Planning validation: scoped/staged whitespace diff, five AC mappings, ten guard groups and publication-hygiene inspection; no product tests or qualification reruns. Accepted assessment, immutable measurements/history and all real startup records/targets stay unchanged. Root `AGENTS.md` and child indexes intentionally unchanged: this brief applies existing ownership and evidence/release contracts, creates no durable boundary and approves no provenance exception. No helper-state mutation, ownership/lifecycle action, push, PR or merge.

Route per dispatch: executor `codex`, primary-high `gpt-6.1-sol/high`, requested/configured effort `high`. Resolved model, observed effort, usage, turns and wall-time telemetry are `null`; no hidden-runtime self-attestation. Next action: parent dispatches ATDD against this frozen brief, retaining named pending semantic/device admission and current release HOLD.
