# Story 8.4 ATDD freeze

Source: `6c20e51576e8b6d9d636503158feaf0237f39a95`; task contract `1799dd712447038962b4ddf00a9ab06cf222b45a`. Reuse canonical Story 8.4, accepted performance assessment and `test-design/test-design-story-8.4.md`. Scope: deterministic local acceptance fixtures only, no production implementation. AC1–5 map respectively to 8.4-INT-001/002/003, 8.4-UNIT-004 and 8.4-INT-005; G01–G10 retain the brief's identities.

## Frozen interfaces

- Existing Catalog `--receipt <file> <root>` recognizes `{schemaVersion:1, kind:"retained-perfetto", retainedRecord:{path,sha256}, measurement, candidateEquivalence:{status:"UNKNOWN",bridge:null}}`. `path` is `_bmad-output/test-artifacts/perfetto-performance-20261116.json`; SHA-256 binds its immutable full bytes. `measurement` is the exact projection used by the executable factory: date, sourceCommit, apkSha256, archiveSha256, traces, queries, traceProcessorVersion/Sha256, method, build, device, workload, startup, trials, matchedFrames. No private location or preservation details are copied into committed fixtures. Compare every projection field to the retained authority; do not trust receipt labels or repin historical measurements. Source reachability remains required. No broad test-path exception.
- Stdout contains exactly one `PERFORMANCE_RESULT=<JSON>` line. Success JSON: `{schemaVersion:1,kind:"retained-perfetto",retained:{firstDisplay:{status:"ACCEPTED_MEASURED",metric:"time-to-initial-display",valueMs:374.97701},scrollTrials:{status:"ACCEPTED_MEASURED",trials:3,frames:3651}},candidateEquivalence:"UNKNOWN",interactiveStartup:"UNMEASURED",rq4_1:"OPEN",release:"HOLD",invitations:"HOLD",reason:"retained-measurement-only",checked:{receipts:1,trials:3,frames:3651}}`. Human line: `PASS measured / RELEASE HOLD: first display and 3 scroll trials; candidate UNKNOWN; interactive UNMEASURED; RQ-4.1 OPEN; invitations HOLD`. Exit 0 accepts the scoped measurement only. `--release` remains exit 1; reason `release-qualification-unproven`, same HOLD statuses.
- Rejected retained receipts exit 1 with `VIOLATION: <reason>` and one result line: same version/kind and UNKNOWN/UNMEASURED/OPEN/HOLD statuses; `retained:null`, `reason` names the affected predicate, `checked:{receipts:1,trials:0,frames:0}`. Missing/invalid receipt still counts its attempted admission. Exact reasons are pinned in the fixture table, not inferred from an arbitrary nonzero exit.
- Existing Catalog library exports the pure `judgePerfettoTrial(trial)` decision used by its adapter. Numeric input: `{frameCount,matchedFrameCount,missingExpected,invalidDurations,p95Ms,maxMs,deadlineMisses,excludedFrames}`. Output exactly `{accepted:boolean,reason}`; accepted reason `accepted`; refusal reasons `scroll-p95-budget`, `scroll-deadline-budget`, `scroll-frame-census`, `scroll-malformed`. Positive integer complete census, zero exclusions, finite nonnegative numeric values, P95 ≤1000/60 and misses/frameCount ≤0.01; no numeric coercion, average substitution or rounded threshold. Maximum above one frame budget is allowed. Synthetic pure decisions establish no evidence admission.
- Startup keeps its existing paired-record/CLI interfaces. Displayed-only release is exit 1 with `first-display-not-interactive` and `COLD_START_RELEASE_QUALIFICATION=fail`, including favorable approved ARM, matching capture/artifact and sub-budget metadata. Existing `evaluate` must refuse it too. The 2000/2001 legacy scalar boundary remains strict. Future interactive event admission: BLOCKED pending supported semantics; no invented positive.

## Ownership and execution

One coherent retained positive feeds one-cause mutations; existing development/native diagnostics and deferral assertions remain separate. Scratch roots are private per invocation, destroyed on success/failure/INT/TERM; cleanup failure is a named red. No device or external service is invoked. Real candidate source `8ea0ad61c538528c0a41841abe2ab0abc0483d94`, code10 AAB `49476fc3b62d499f4acfd75343a98cbbd6080da0ae623f08b387bfd0d0470ee5`; derived APK, candidate equivalence and interactive qualification remain unknown. Real release/invitations HOLD; RQ-4.1 OPEN. E7-A4/E2-A1/E3-A1 remain pending HOST.

Commands (each separately, through the existing truncated primitive):

```bash
source scripts/dev/lib-filter.sh
run_capped story-8.4-startup -- bash scripts/tests/test-check-cold-start-budget.sh
run_capped story-8.4-catalog -- bash scripts/tests/test-check-catalog-performance.sh .
run_capped story-8.4-release-wiring -- bash scripts/tests/test-release-gate.sh .
```

## Executed RED receipt

Executed against the source above plus the exact scaffold hashes below, using Node 24 and local shell fixtures. Initial sandbox attempts hit subprocess EPERM; those environment failures are retained separately and are not semantic RED proof. A visible approved escalation reran all three through the same `run_capped` primitive. Each wrapped command used `bash -c 'set -o pipefail; bash <family> [.] 2>&1 | tee <private-log>'`; wrappers and all three families exited 1. Syntax check through `run_capped` exited 0. No tests were skipped or cancelled.

| Family / private log basename | Authoritative executed totals | Named result | Log SHA-256 |
|---|---|---|---|
| startup / `startup-escalated.log` | 7 tests, 4 pass, 3 fail | `G10 Displayed approved ARM 1480`, `G10 Displayed approved ARM 1999`, `G10 marker-only renamed endpoint`: expected semantic refusal exit 1, received 0. Existing B14 checks also expose development promotion, missing `first-display-not-interactive` and missing machine refusal. Strict 2000/2001 and unsupported-source refusals already pass. | `27de1e83c9e2da69f6ecf4c94b14b284411f71c54cdc66019fa69cd714e7efb3` |
| Catalog / `catalog-escalated.log` | 42 tests, 0 pass, 42 fail | 31 receipt assertions: missing `PERFORMANCE_RESULT` (expected one, received zero); 11 decision assertions: missing supported `judgePerfettoTrial` export/completed decision census. These are unsupported adapter/schema gaps, not measured performance failures. | `44f129fc4b58e76ca2692ee5c5c857cb501d7aff5a82cb92cb032a17a72ba459` |
| release wiring / `release-wiring-escalated.log` | Story 8.4: 7 tests, 5 pass, 2 fail. Separate unchanged Story 8.3: 72 tests, 69 pass, 3 fail. | `G09 human scroll threshold agrees with exact machine cutoff without rounding` and `G09 contradictory human CLOSED and machine OPEN is named, not masked by release HOLD`. The independent real release refusals, OPEN/null tracker, dormant ordering and E7-A4 lineage checks pass. Legacy `LOCAL-DIRECT` Babel/Expo constants/linking actual-link checks fail ENOENT because this worktree has no mobile node_modules; no installation/repair attempted. | `cc709dc9201d8f62ea7358d5fe2836fc43c78f6b1279df68c40dfb14b5f878f2` |

Story 8.4 total: **56 executed, 9 pass, 47 fail**; separate legacy Node total 72/69/3. Existing shell assertions are additional, not fabricated Node counts. The wrapper's bare-stream summary reports only the last Node census in release wiring; the two authoritative runner totals above are preserved separately. The executed candidate is RED, not acceptance complete.

| Input | SHA-256 |
|---|---|
| `scripts/tests/test-check-cold-start-budget.sh` | `8c8f3484834cb0d17b9ee1610917ab9fad8de2de3033e5c8243b27ce165bce44` |
| `scripts/tests/test-check-catalog-performance.sh` | `350ff74b69873113ad54db704ea813f002114ee13f4c377c8dc76ee6d959fc88` |
| `scripts/tests/test-release-gate.sh` | `94d00e9d9b58e513bcbb34d3ba2ad9b650956f0103b37237b70ce8948ff5c055` |
| Accepted test-design brief | `6172462ebd324e12967c22e2c820e62174c61b6c9b6da1921c0ae66205b5d4a9` |
| Accepted performance assessment | `5cacc2a65fe310abd012967a28fb5453752859735b002854c7e47ab601b31816` |

Unexecuted: production implementation and frozen integration/independent acceptance; real or synthetic admission of a genuinely interactive endpoint; supported candidate-equivalence positive and detailed artifact/native/build comparison; any exact three-path provenance exception (no pins/decision supplied); all device/measurement/store lanes. No claim that every atomic case in the larger brief is implemented. Current slice covers all ten guard-group identities; later implementation owns the remaining supported branch coverage. Missing genuine endpoint semantics remain BLOCKED/pending HOST, never skip-green.

Attributed HOST update (final retained report SHA-256 `3a24303ad2b6f5c32c101f32cd03e0cea9d50b0f6ed180b7ea65cadbeba668c9`, independently verified by root without payload reads; not independently opened here): read-only physical inspection found installed version 1 with a different signer from frozen code10 QA APK; no physical changes or candidate startup/scroll measurements. This supplies no performance proof. Exact-candidate release/invitations remain HOLD; unrelated HOST backup/encryption and Story 8.6 issues remain outside this task.

DOX pass: root owns these existing fixture families; no new boundary/index or operating rule. Root and child DOX intentionally unchanged; this test scaffold applies the accepted brief. Immutable assessment/Perfetto/startup/history/registry/retained Catalog diagnostic remain unchanged. Route per dispatch: codex, primary-high, gpt-6.1-sol/high, requested/configured effort high; observed effort/usage/turns/wall time null. Next action: parent dispatches bounded existing-gate implementation against this schema, then reruns these same local families with environment prerequisites attributed separately.
