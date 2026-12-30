---
ticket: 4
type: chore
status: done
---

# Story 8.4: Reconcile the passing performance evidence with release authorization

Original build status: done

## Story

As the release owner,
I want the recorded performance passes tied honestly to the store candidate,
so that I can release without repeating resolved work or bypassing an existing gate.

Requirements: BETA-FR3; BETA-NFR3, BETA-NFR4, BETA-NFR5.

## Readiness and candidate decision

**Ready for bounded evidence reconciliation; RELEASE HOLD; invitations held.** Readiness creates no performance qualification, release authorization or completed AC. The retained measurements pass for their measured benchmark. Ordinary candidate equivalence and fully interactive representative-ARM qualification remain unproven. Missing evidence stays unknown; no absent measurement is a pass.

- Pinned readiness source: `1799dd712447038962b4ddf00a9ab06cf222b45a`, tree `576ec8e95100049af0f7421cffe89dd803ef8c20`.
- Dependency satisfied: Story 8.3 is `done`; PR #770 reviewed `243cfad4da5d7c6fa3e2c45b8f30cb152a23f014`, merged `b2bc15e1304e627afbe06f8badd1176854e60160`, an ancestor of the readiness source. Its acceptance covers signed-build identity, not later performance qualification or Play delivery.
- Candidate: Android versionCode **10**, source `8ea0ad61c538528c0a41841abe2ab0abc0483d94`, AAB SHA-256 `49476fc3b62d499f4acfd75343a98cbbd6080da0ae623f08b387bfd0d0470ee5`.
- Baseline: versionCode **9**, source `bb6aa1c03074cbf1962b09bdbb9ccebf8c1f1251`, AAB SHA-256 `9f54a41b903a73da0465397d4f2f56aea93696e3ff187e387d9467440b8e52c3`. The two source revisions differ only in `apps/mobile/app.json` versionCode. Preserve earlier build pairs as history.
- Read-only Git comparison confirms prior published main `3a66b9553be4a121864a7f9f70a46cf7561a02e1` and the readiness source have identical app/package/lock, Maestro, retained-performance and existing startup/catalog gate inputs. Tool refreshes do not create new app evidence.
- Candidate source → readiness source changes only three tests within `apps/mobile`/`packages`/root package and lock scope: `catalog-release-params.render.test.tsx`, `settings-matrices-part17.render.test.tsx`, and `src/navigation/wiring-lockfile.test.ts`. Runtime/build inputs are unchanged; the startup validator's broader whole-directory provenance comparison still includes those tests. Do not silently bypass that check.

## Acceptance Criteria

1. **Given** the retained 2026-11-16 Perfetto records, **when** TEA assesses performance evidence, **then** 374.977 ms first display and all three passing scrolling trials remain accepted as measured, **and** the founder-approved percentile/deadline criteria, exact source/APK identities and historical failed diagnostics remain distinguishable.
2. **Given** the instrumented benchmark package and ordinary store candidate, **when** their relevant source/native/build inputs are reconciled, **then** every reusable measurement has a documented equivalence boundary and provenance, **and** an unknown or material difference is named rather than silently counted as qualified. Do not recapture resolved trials merely to generate a new report, or introduce a custom monitor/collector framework.
3. **Given** the existing startup and catalog release checks, **when** their release authorization is evaluated, **then** saved first-display evidence is not relabeled as fully interactive readiness, **and** any separately required unmeasured criterion is explicitly resolved through the existing contract and supported evidence before authorization.
4. **Given** a supported receipt binding, **when** the existing release validator is exercised, **then** valid candidate evidence can satisfy only its documented claims, **and** missing, malformed, threshold-boundary, emulator/debug-only and stale-candidate inputs cannot falsely authorize release; changes to receipt handling receive targeted tests through existing wrappers.
5. **Given** the reviewed evidence decision, **when** RQ-4.1 and the E7-A4/E2-A1/E3-A1 lineage are reconciled, **then** human-readable and machine status agree, **and** release remains blocked for any unresolved obligation. A status edit alone never opens a gate.

## Tasks / Subtasks

- [x] Preserve and classify retained evidence (AC1; `8.4-INT-001`).
  - [x] Carry exact measurements, thresholds, source/APK/archive/trace digests and their declared scope into a concise claim matrix; leave original records and failed diagnostics intact.
- [x] Reconcile each measurement with code 10 (AC2; `8.4-INT-002`).
  - [x] Compare source, benchmark package/instrumentation, startup/Catalog, native graph, bundling and resolved build inputs; record equivalent, changed or unknown per dependency. A removed observer or shared read seam alone does not prove timing equivalence.
  - [x] Reference the signed AAB → bundle-derived APK/Hermes/signing chain from 8.3 privately. Keep eventual Play-generated APK/installer mapping explicitly pending its later owner; do not demand AAB/APK byte equality.
- [x] Assess startup semantics and remaining release obligations (AC3; `8.4-INT-003`).
  - [x] Obtain a later, separately dispatched `bmad-testarch-nfr` evidence assessment using the shared Epic 8 strategy and this story delta. This readiness task invokes only `bmad-create-story`.
  - [x] Resolve the difference between platform first display and fully interactive readiness through the existing contract and supported evidence; retain strict `< 2000 ms` and explicit representative-target approval. Otherwise name the missing proof and keep RELEASE HOLD.
- [x] Exercise existing receipt handling and close verification gaps only within a later authorized implementation assignment (AC4; `8.4-UNIT-004`).
  - [x] Preserve development-integrity/strict-native/release separation. Add a supported binding only after the evidence and semantic decision are reviewed; extend existing validators/tests rather than create another gate or monitor.
  - [x] Prove positive supported claim acceptance plus missing/malformed/stale/boundary/emulator/debug rejection. Synthetic valid fixtures prove validator behavior, never measured candidate qualification.
- [x] Reconcile the release decision and lineage (AC5; `8.4-INT-005`).
  - [x] Align RQ-4.1 Markdown/JSON, assessment and actual validator outputs; keep E7-A4 and its E2-A1/E3-A1 carryovers open for unresolved startup proof. Do not mark historical records done or rewrite their failure provenance.
  - [x] Parent completed independent reviews, acceptance and Story 8.4 lifecycle progression. Any later publication decision remains separate; every unresolved obligation keeps release/invitations held, including obligations owned by subsequent stories.

## Dev Notes

### Accepted measurements and exact boundaries

Source: `_bmad-output/test-artifacts/perfetto-performance-20261116.md` and `.json`.

| Claim | Accepted evidence | Boundary / outstanding decision |
|---|---|---|
| Cold first display | Perfetto **374.97701 ms** (374.977 ms displayed); platform corroboration 377 ms | Fresh empty isolated install; fully interactive readiness **unmeasured**. Never round/substitute this into the interactive gate. |
| Scrolling, three separate passes | 512 entries; frame counts 1218/1212/1221; P95 9.333488/8.987720/9.392609 ms; misses 0.164204%/0%/0%; total 3651 matched frames | Declared P95 ≤ 1000/60 ms and completion-deadline misses ≤1% **per trial**; no every-frame maximum. Exact numeric cutoffs were operationally declared before capture, not separately founder-specified. |
| Measured artifact/target | Source `dd4b56845394c0eb5a082a72eb0d29886577640c`; optimized non-debuggable ARM64 Hermes APK `0d18e0c2d8913398beeb81685eb682eacedcbc84461ee3428d0bdf7bf001efa1`; approved physical Pixel 9 Pro XL | Isolated benchmark package with synthetic seed/observation hooks, not ordinary code 10. Pixel approval does not imply midrange representativeness. Native custom collector was not started. |
| Provenance preservation | Archive SHA-256 `126e44315f35794e5c3d40931d772f43357ac2d0da3424e0eedfda7187d7f2e8`; four trace digests in retained JSON; HOST reports fresh digest verification | HOST observations are attributed evidence, not this leaf's independent raw-trace/binary inspection. Keep private locations/identities out of Git. |
| Failed historical diagnostics | `_bmad-output/test-artifacts/catalog-performance-story-4-1.json`; `docs/cold-start-history.json`; existing startup baseline/measurement pair | Catalog's three failed emulator trials and startup's 3304 ms diagnostic/prior 5191 ms record remain historical, non-qualifying evidence. No overwrite, exclusion or relabeling. |

### Concrete equivalence findings

Git objects for measured source and code 10 are available. Their relevant inputs differ: benchmark `app.config.ts`, Babel/Metro config and native/JS benchmark tree; root startup observer; Catalog read/row/layout/size/visibility observers and production guards; static package/version/project linkage and EAS profile; three direct mobile declarations/nine lock importer insertions; and intervening backup/native-module/privacy/deletion source. The unchanged Catalog read and fixture/frame primitives are useful comparison anchors, not whole-app equivalence proof. Later assessment must classify reachability and timing relevance rather than presume every delta harmless or every delta invalidates every metric.

Code 10 removes benchmark observation hooks and guards Catalog performance-parameter handling, receipt computation/mount and readiness with `__DEV__`. Its signed pre-Play binary checks prove package/version/non-debuggable properties and bundle-derived JavaScript identity under 8.3's scope. Historical disposable-emulator backup/update/delete/restore checks establish only their synthetic pre-Play behaviors; they establish neither performance nor later-story/Play qualification.

### Existing validator contracts and gaps

| Existing owner | Current behavior / preserve | Story 8.4 assessment boundary |
|---|---|---|
| `scripts/gates/lib/check-catalog-performance.mjs` (`PROVENANCE_PATHS`, `validateProvenance`, `validateDeferral`, release branch) | Default permits only exact pinned failed/missing historical diagnostic under open RQ-4.1; strict native mode validates three whole runs and relevant-path bytes; `--release` unconditionally fails because supported physical-release handling is absent | Retained percentile/deadline Perfetto results are a different measurement contract. Do not reshape them into legacy whole-run means or replace the pinned diagnostic. Supported receipt adaptation, if assigned later, needs explicit reviewed semantics and positive/negative controls. |
| `scripts/gates/lib/check-cold-start-budget.mjs` (`rowProblem`, `releaseQualificationProblem`, `repositoryProvenanceProblems`, `captureProblems`) | Requires paired records, positive integer timing, approved physical ARM target, matching capture/artifact digests and source provenance; strict `<2000`; compares whole `apps/mobile`, `packages`, root package/lock/workspace paths | Its `measurement-source` is `activity-task-manager-displayed` while required target is `cold_start_to_interactive`. Existing metadata/fixture acceptance cannot prove actual interactivity. Do not insert 374.97701, round to an integer or rename first display to satisfy the schema. Test-only drift also needs an explicit provenance decision rather than a silent bypass. |
| `docs/catalog-performance-release-requirement.md` / `.json` | OPEN; `qualificationReceipt: null`; historical diagnostic pinned; physical trials acknowledged separately | Reconcile stale preparation notes, reviewed supported receipt handling and actual gate result together in later scope. Checking a box or changing status is insufficient. |
| `docs/ci-cd.md` performance section; sprint action items | Startup remains pending representative ARM; E7-A4 carries E2-A1/E3-A1; Actions remain disabled | Explain the first-display/interactive mismatch and retain pending lineage until supported proof resolves it. Do not run the stored device instructions. |

### Evidence ownership and exact HOST prerequisite

Permitted private inputs, relative to common Git storage: `private-beta-build-host/story84-readiness-20261127.json`, `private-beta-build-host/signed-pair-host-proofs-20261126/signed-pair-host-verification.json`, and `private-beta-build-host/pr770-recovery-device-20261126/host-device-checks.json`. They report immutable code9/code10 binary checks, retained archive/trace verification, pre-Play synthetic emulator checks, no physical-device access, zero invitations and zero Play operations. Preserve their original provenance; no credentials, accounts, personal device IDs or private host locations enter tracked outputs.

**HOST, before any release authorization:** supply an **existing** machine-produced fully interactive startup receipt strictly below 2000 ms, approved representative physical ARM target/ABI and approval basis, event semantics, timestamp, exact capture/artifact digests, source/native/build input binding to code 10 and its AAB → installed-APK lineage; or return **evidence unavailable; RELEASE HOLD**. Existing first-display and scroll receipts cannot substitute. Any additional missing build/native equivalence manifest must identify the exact missing fields/claim to the parent; request retained proof only. No new capture, device operation or external action is authorized here. Final Play-delivered identity remains a later-owner obligation.

### Scope and source boundaries

- **This readiness phase writes only** this canonical story and the sprint's 8.4 `backlog → ready-for-dev` transition plus update timestamps. It does not implement receipt handling, edit performance records or close release trackers/action items.
- **Later bounded reconciliation surface:** retained Perfetto records (read-only originals); RQ-4.1 Markdown/JSON; startup baseline/measurements/history/targets and `docs/ci-cd.md`; existing startup/catalog gate wrapper+library pairs and their existing fixture/test families; a scoped tracked assessment under `_bmad-output/test-artifacts/`. Any additional surface requires parent scoping first.
- Root `AGENTS.md` owns story/planning/evidence contracts. Gate implementation additionally requires pinned `scripts/gates/AGENTS.md`; native-module source is comparison-only and remains under its own child DOX. No gate or native-module source is edited in readiness.
- No app/config/lock/dependency/performance-input changes, upgrades, recapture, custom collector/monitor, device/ADB/smoke operations, Play/Expo actions, invitations, external data retrieval or work on 8.5+. Preserve foreign work and parent-owned records.
- No durability/concurrency implementation or ATDD is introduced. If later scope adds such work, require the approved state-transition table before proceeding.

## Verification plan and risk reuse

Reuse `_bmad-output/test-artifacts/test-design/test-design-epic-8.md`, specifically five P0 scenarios `8.4-INT-001/002/003/005` and `8.4-UNIT-004`. Shared E8-R04 (candidate identity) and E8-R08 (false performance authorization) score 9; E8-R11 (stale/zero-work evidence) scores 6. These remain release-blocking until supported mitigation; readiness is not an NFR verdict or an executed-coverage claim.

| Required case | Observable result / existing coverage to extend when authorized |
|---|---|
| Supported valid receipt | Positive named accepted claim only; independent candidate/target/build/capture binding. Fixture acceptance and retained historical measurement acceptance remain separate. |
| Missing/malformed receipt, capture, target or mismatched pair | Named nonzero result; no qualified status. Reuse startup fixture matrix and Catalog deferral/receipt controls. |
| Stale source/candidate, artifact or capture digest mismatch | Named refusal, including real reachable but changed relevant sources; unknown provenance is not a wildcard. |
| Threshold boundary | Startup exactly 2000 ms fails; retain legacy diagnostic strict boundary; new supported Perfetto handling honors declared P95/deadline **inclusive** limits without changing historical measurements. |
| Emulator/debug/unsupported target | Never authorizes physical/representative release, even with a low timing; preserve diagnostic-only development result. |
| Human/machine agreement and status-only edits | Markdown, JSON, NFR assessment and real gate exit/status agree; status-only close and synthetic passing timings cannot open release. |

Readiness checks: exact branch/HEAD/tree and clean starting status; dependency ancestry; bounded Git input comparisons; story/AC/scenario/path consistency; `git diff --check`; scoped staged diff/publication-hygiene inspection. No product tests or performance reruns are required for this documentation transition.

Later targeted checks use the existing capped wrapper function; run only after parent authorizes that phase:

```bash
source scripts/dev/lib-filter.sh
run_capped story84-cold-start-contract -- bash scripts/tests/test-check-cold-start-budget.sh
run_capped story84-catalog-contract -- bash scripts/tests/test-check-catalog-performance.sh .
run_capped story84-release-wiring -- bash scripts/tests/test-release-gate.sh .
```

To record the expected current RELEASE HOLD without treating it as a test pass, use the same cap and retain each actual nonzero exit/output:

```bash
source scripts/dev/lib-filter.sh
run_capped story84-startup-release -- bash scripts/gates/check-cold-start-budget.sh --release .
run_capped story84-catalog-release -- bash scripts/gates/check-catalog-performance.sh --release .
```

Parent runs `scripts/dev/test-integration.sh` once on the frozen candidate for changed implementation, with authoritative nonzero counters, no skip-green and every-exit scratch cleanup. Run unit/render wrappers only if their inputs change; no automatic device matrix or blind repeated suite runs. Gate regressions are reused, not recreated under a custom runner. Verify retained input hashes after any later edit and invalidate only dependency-affected receipts.

## References

- `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md:1529–1544` — Story 8.4 and ordered ACs; friendsBetaPlanning BETA-FR3/NFR3–5.
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml:343–344` — completed 8.3 / initial 8.4 backlog; E7-A4 and carried E2-A1/E3-A1 remain open.
- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-create-a-signed-android-store-build-with-durable-update-iden-plan.md#merge-closeout` and `_bmad-output/infra-artifacts/private-beta-8-3-store-build-handoff.md` — signed-build dependency and continuation boundaries.
- `_bmad-output/test-artifacts/perfetto-performance-20261116.md` / `.json`; `docs/catalog-performance-release-requirement.md` / `.json` — retained accepted measurements and open release tracker.
- `_bmad-output/test-artifacts/cold-start-diagnostic-2026-09-27.md#where-this-leaves-e7-a4-and-rq-41`; `_bmad-output/initiative-forgetfuldrinker/archive-v6/spec-2-6-resolve-cold-start-release-evidence.md`; `docs/ci-cd.md#performance-budgets-story-26-d-26-1` — diagnostic versus release lineage.
- Architecture spine `AD-14`, `AD-3` and `AD-13` under `_bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/architecture-forgetfuldrinker-2026-08-02.md` — existing speed, encrypted local store and launch constraints; root founder amendments control current details.

## Dev Agent Record

### Agent Model Used

Registered executor `codex`; frozen requested route `primary-high`, `gpt-6.1-sol/high`; requested/configured effort `high` per dispatch, observed effort/usage `null`. This leaf does not self-attest hidden runtime settings. Native task `01a21f3b-3d33-7382-bdc4-fd2b63faa12d`; parent story `01a21f36-4012-7573-9644-14b3068d035b`; durable owner `01a21f34-d87d-7382-a504-06fa8c03530f`; request `private-google-play-beta-20261117`, dispatch revision 677.

### Debug Log References

Refreshed qualification: private common-Git `private-beta-build-host/story84-native-0171-20261127/qualification.json`, status qualified, matching readiness HEAD/tree and Sol/high route. Readiness uses pinned Git objects and narrow private HOST summaries; no primary working-copy notes. Installed explicitly required `bmad-create-story` workflow used directly, without forwarding/delegation, external research or another skill. Read-only configuration/customization resolution succeeded through approved cache access; workflow prepend/append/persistent facts/on-complete were empty.

### Completion Notes List

- At readiness, comprehensive developer context was prepared; five ACs and five Epic 8 P0 scenarios were mapped. Implementation, later NFR assessment and independent acceptance were outstanding at that stage; the final completion note records their closure.
- Concrete release prerequisite surfaced to parent during readiness: no fully interactive candidate-qualified representative ARM receipt; retain RELEASE HOLD and invitations held unless supported existing evidence resolves it.
- DOX pass: root owning `AGENTS.md` and child indexes intentionally unchanged. This story applies existing scope, evidence, privacy and release contracts; it introduces no durable workflow/ownership/boundary change.

### File List

- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-reconcile-the-passing-performance-evidence-with-release-auth-plan.md`
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml`

### Story 8.4 bounded implementation

- Existing Catalog gate admits exact retained measurements only; independent startup evaluator/CLI refuses Displayed-only interactive promotion. Unsupported candidate bridges are explicitly refused. RQ-4.1 remains OPEN/null; E7-A4/E2-A1/E3-A1 pending, release/invitations HOLD.
- Accepted assessment is reused unchanged for measurement/equivalence tasks; it records the prior-source audit. This implementation adds no audit or claim of interactive/candidate qualification. The missing-proof branch of the startup task is exercised; genuine endpoint admission remains pending HOST.
- Targeted verification and exact source/input/log bindings: `_bmad-output/test-artifacts/story-8-4-implementation.md`. Frozen RED and prior dependency failures remain historical; fresh results are separate. At the initial implementation stage, full integration, independent acceptance and the remaining parent-owned task were pending; status was in-progress. See final completion below.
- Native leaf `01a21fca-17bc-7d22-a647-c07b936a6bdd`; executor codex, requested primary-high `gpt-6.1-sol/high`, configured effort high per dispatch; observed effort/usage null.

### Consolidated remediation

- Implemented all ten aggregated MEDIUM obligations locally: direct authentic missing-source/native-mode controls, production three-trial failure propagation, required human tracker and complete decision/threshold agreement. Immutable source admission and all release holds remain intact; no obligation was deduplicated or reclassified.
- Historical precommit targeted verification: startup 8/8, Catalog 83/83, Story 8.4 release lineage 107/107; separate unchanged legacy 72/72, with no skips/cancellations. Exact committed-source rerun, private evidence binding, independent revalidation/full integration/acceptance were pending at that stage; completed waves and rulings were then zero. Later executions and final counters are recorded separately below.
- Existing implementation record preserves earlier RED and source-specific passes. Root Catalog gate contract was updated; gate child/index stayed unchanged because ownership and shared gate shape remained stable. No app/runtime/startup/native/dependency or immutable evidence change; no device/store action. Status was in-progress at that stage; release/invitations remain HOLD.

### Final completion — 2026-11-28

- Code PR #777 merged candidate `e535cb4f2b166358e27136a662330122252209d3` as `9aa2d26f453ef5d1cfdf2a9865751db6d6c13b19`, with parents `1799dd712447038962b4ddf00a9ab06cf222b45a` and the candidate. Landing tree `c5e41df9f180ae467543f2f288928320f2f4c61c` equals the reviewed candidate tree.
- All four independent reviews were clean; canonical aggregate revision 795 had zero obligations after two completed consolidated remediation waves. Independent ruling ACCEPT was recorded at revision 803 (one completed ruling).
- Actual final premerge targeted verification at the candidate passed 344 checks: startup 8, Catalog 95, release lineage 169 and unchanged legacy 72; no failures, skips or cancellations. Earlier source-specific results and RED records retain their original attribution.
- HOST canonical postmerge verification at the exact landing passed 19 uncached build/lint/typecheck tasks, 1,241 unit tests and all 80 exact named integration scripts. The first integration attempt stopped at check 5 because the retired upstream could not resolve; its RED receipt is retained. The full unchanged retry passed with genuine base `1799dd712447038962b4ddf00a9ab06cf222b45a` and landing candidate, without skips, bypass or same-head substitution. These are existing HOST executions, not bookkeeping reruns; the parent verified all three green raw-log hashes and released the freeze.
- Independent C1 assessment was NONAPPLICABLE for the source-only change (11 scopes and eight blobs), with the 11-versus-12 scope and no-launch-main caveats retained. No new, prior or reused smoke PASS is claimed.
- Story and sprint 8.4 are done for evidence reconciliation and validator delivery. Exact store-candidate equivalence remains UNKNOWN; fully interactive startup remains UNMEASURED; RQ-4.1 remains OPEN with `qualificationReceipt: null`; E7-A4/E2-A1/E3-A1 remain unresolved. Release and invitations remain HOLD. Retained benchmark measurements are unchanged; no new physical-performance, publication or later-story completion is claimed.
- This closeout changes only the story and sprint 8.4 entry. Approved ACs, all action items, other story states and immutable evidence remain unchanged. DOX pass leaves the existing owning root and child indexes unchanged because metadata closure changes no ownership, workflow or boundary. Parent owns the separate bookkeeping PR, merge and retirement.

### Implementation File List

- `AGENTS.md`
- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-reconcile-the-passing-performance-evidence-with-release-auth-plan.md`
- `_bmad-output/test-artifacts/story-8-4-implementation.md`
- `docs/catalog-performance-release-requirement.md`
- `docs/catalog-performance-release-requirement.json`
- `docs/ci-cd.md`
- `scripts/gates/check-catalog-performance.sh`
- `scripts/gates/lib/check-catalog-performance.mjs`
- `scripts/gates/check-cold-start-budget.sh`
- `scripts/gates/lib/check-cold-start-budget.mjs`
- `scripts/tests/test-check-catalog-performance.sh`
- `scripts/tests/test-check-cold-start-budget.sh`
- `scripts/tests/test-release-gate.sh`

## Change Log

- 2026-11-28: close Story 8.4 after code PR #777, clean independent acceptance and exact-landing postmerge verification; synchronize only sprint 8.4 to done, preserving release/invitations HOLD.

- 2026-11-28: implement all ten consolidated remediation obligations and targeted regression proofs; retain pending independent acceptance and release HOLD.
- 2026-11-28: implement retained-only claim admission, Displayed semantic refusal, exact-cutoff/release-lineage reconciliation and focused developer controls. Release remains held; no device or store action.


## Original story contract

As the release owner,
I want the recorded performance passes tied honestly to the store candidate,
So that I can release without repeating resolved work or bypassing an existing gate.

**Requirements:** BETA-FR3; BETA-NFR3, BETA-NFR4, BETA-NFR5.
**Dependencies:** 8.3 candidate identity.

**Acceptance Criteria:**

- **Given** the retained 2026-11-16 Perfetto records, **when** TEA assesses performance evidence, **then** 374.977 ms first display and all three passing scrolling trials remain accepted as measured, **and** the founder-approved percentile/deadline criteria, exact source/APK identities and historical failed diagnostics remain distinguishable.
- **Given** the instrumented benchmark package and ordinary store candidate, **when** their relevant source/native/build inputs are reconciled, **then** every reusable measurement has a documented equivalence boundary and provenance, **and** an unknown or material difference is named rather than silently counted as qualified. Do not recapture resolved trials merely to generate a new report, or introduce a custom monitor/collector framework.
- **Given** the existing startup and catalog release checks, **when** their release authorization is evaluated, **then** saved first-display evidence is not relabeled as fully interactive readiness, **and** any separately required unmeasured criterion is explicitly resolved through the existing contract and supported evidence before authorization.
- **Given** a supported receipt binding, **when** the existing release validator is exercised, **then** valid candidate evidence can satisfy only its documented claims, **and** missing, malformed, threshold-boundary, emulator/debug-only and stale-candidate inputs cannot falsely authorize release; changes to receipt handling receive targeted tests through existing wrappers.
- **Given** the reviewed evidence decision, **when** RQ-4.1 and the E7-A4/E2-A1/E3-A1 lineage are reconciled, **then** human-readable and machine status agree, **and** release remains blocked for any unresolved obligation. A status edit alone never opens a gate.
