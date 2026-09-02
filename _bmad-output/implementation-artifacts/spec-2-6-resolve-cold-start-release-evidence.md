---
title: 'Separate cold-start development evidence from ARM release qualification'
type: 'bugfix'
created: '2026-09-02'
status: 'done'
baseline_commit: '33b988f911edae90403a877559e94e6e3c87583b'
review_loop_iteration: 0
context:
  - '_bmad-output/implementation-artifacts/epic-2-context.md'
  - '_bmad-output/project-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The cold-start gate makes every development close fail because its release baseline is empty. The only legitimate measurement is 5,191 ms from an x86_64 emulator, which is over the 2,000 ms requirement and cannot qualify as representative ARM release evidence.

**Approach:** Preserve the 5,191 ms run as explicitly non-qualifying diagnostic evidence, then separate the development evidence check from release qualification. Normal CI must validate the diagnostic record and report ARM qualification as pending without blocking unrelated stories; a publish-authorized release must fail closed until a machine-produced, sub-2,000 ms ARM record replaces the pending qualification.

## Boundaries & Constraints

**Always:** Keep the strict 2,000 ms requirement; retain the provenance of the 2026-08-31 x86_64 measurement; validate evidence type, ABI, build reference, date, and numeric timing; make every pass/pending/failure state explicit and machine-readable; keep dry-run release artifact production available; require release qualification before any publish-shaped step.

**Ask First:** Changing the performance requirement, accepting x86_64 as representative, accepting a synthetic/estimated value, or adding a paid device-cloud dependency requires founder approval.

**Never:** Fabricate a passing baseline; label the 5,191 ms result as ARM or release-qualified; weaken strict-less-than semantics; allow `confirm=RELEASE` to reach a publish-shaped step while qualification is pending; require unrelated stories to claim the release requirement is met.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Development evidence | Complete x86_64 diagnostic pair at 5,191 ms | Exit 0 with a named `PENDING ARM QUALIFICATION` result; no budget-compliance claim | Malformed, missing, or mismatched pair exits non-zero with the deficient field named |
| Qualified release | Representative ARM record below 2,000 ms | Development and release modes exit 0 and identify target, ABI, timing, and build | Exactly 2,000 ms or higher exits non-zero under strict-less-than semantics |
| Unqualified release | Diagnostic x86_64 record, even below 2,000 ms | Release mode exits non-zero and names non-representative ABI/evidence status | Publish-shaped steps remain unreachable |
| Dry run | `confirm` is not exactly `RELEASE` while ARM evidence is pending | Build, SBOM, provenance, and artifact upload continue; publishing remains skipped | Diagnostic evidence still receives the normal structural check |

</frozen-after-approval>

## Code Map

- `docs/performance-baseline.json` -- checked-in diagnostic evidence anchor for the real 5,191 ms x86_64 capture.
- `docs/cold-start-measurements.json` -- matching machine-produced measurement record and target metadata.
- `docs/cold-start-history.json` -- append-only provenance ledger that retains superseded diagnostic and qualification records.
- `docs/performance-targets.json` -- independently committed physical/hosted-physical target registry used by release qualification.
- `scripts/gates/lib/check-cold-start-budget.mjs` -- evidence parser and verdict engine; owns development versus release semantics.
- `scripts/gates/check-cold-start-budget.sh` -- stable shell entrypoint consumed by local and CI callers.
- `scripts/tests/test-check-cold-start-budget.sh` -- behavioral matrix for strict budget, vacuity, diagnostic, metadata, and anti-rot cases.
- `.github/workflows/ci.yml` -- normal development evidence check.
- `.github/workflows/release.yml` -- typed publish gate; must add release qualification before publish-shaped steps only.
- `scripts/tests/test-release-gate.sh` -- static proof that qualification gates every publish path without gating dry-run artifacts.
- `docs/ci-cd.md` -- operator contract, evidence classifications, ARM capture procedure, and current pending state.
- `_bmad-output/implementation-artifacts/sprint-status.yaml` -- durable action-item wording; release qualification remains open without blocking story completion.
- `_bmad-output/implementation-artifacts/epic-2-retro-2026-09-01.md` -- current action-item and readiness wording aligned with the non-blocking development state.
- `AGENTS.md` -- durable founder-approved release-evidence rule for future story and release work.

## Tasks & Acceptance

**Execution:**
- [x] `docs/performance-baseline.json`, `docs/cold-start-measurements.json`, `docs/cold-start-history.json`, `docs/performance-targets.json` -- record the 5,191 ms x86_64 run with explicit diagnostic/non-representative metadata and its source provenance; preserve history and keep the target registry empty until a physical target is approved.
- [x] `scripts/gates/lib/check-cold-start-budget.mjs`, `scripts/gates/check-cold-start-budget.sh` -- implement default development validation and fail-closed `--release` qualification while preserving strict ARM budget enforcement.
- [x] `scripts/tests/fixtures/check-cold-start-budget/`, `scripts/tests/test-check-cold-start-budget.sh` -- cover every matrix row plus malformed metadata, pair mismatch, unsupported ABI, required-target absence, and planted gate weakening.
- [x] `.github/workflows/ci.yml`, `.github/workflows/release.yml`, `scripts/tests/test-release-gate.sh` -- keep normal CI non-vacuous and require release qualification only when typed confirmation authorizes publishing.
- [x] `docs/ci-cd.md`, `_bmad-output/implementation-artifacts/sprint-status.yaml`, `_bmad-output/implementation-artifacts/epic-2-retro-2026-09-01.md`, `AGENTS.md` -- document the two evidence classes, current x86 diagnostic, ARM completion procedure, ownership, and non-blocking development posture.

**Acceptance Criteria:**
- Given the retained 5,191 ms x86_64 evidence, when normal repository verification runs, then the cold-start check passes structurally with an explicit pending-qualification result and no claim that the 2,000 ms release requirement passed.
- Given the same evidence and exact `RELEASE` confirmation, when the release workflow evaluates qualification, then it stops before every publish-shaped step and names the missing representative ARM evidence.
- Given a machine-produced representative ARM record below 2,000 ms, when both modes run, then both pass; values at or above 2,000 ms fail loudly.
- Given unrelated story work, when its close battery runs, then the pending ARM release action does not create a vacuity failure while release remains blocked.

## Spec Change Log

## Design Notes

The gate has two honest answers rather than one overloaded exit code: development evidence may be complete but non-qualifying, while release qualification is binary. `PENDING` is permitted only for the default development mode and must never be described as budget compliance. Release mode accepts only an explicit representative ARM evidence class, a separately registered physical target, checksum-verified raw capture metadata, and strict sub-budget timing; architecture inference from model names is forbidden.

## Verification

**Commands:**
- `scripts/dev/test-integration.sh` -- expected: cold-start and release-gate matrices pass with non-vacuous counters.
- `scripts/dev/test-unit.sh` -- expected: all affected workspace tasks pass.

**Manual checks:**
- Confirm the attached-device census remains x86_64-only and no current device is represented as ARM-qualified.

## Suggested Review Order

**Evidence decision**

- Start with the two-stage verdict and machine-readable release boundary.
  [`check-cold-start-budget.mjs:511`](../../scripts/gates/lib/check-cold-start-budget.mjs#L511)

- Review independent target approval and capture-integrity enforcement.
  [`check-cold-start-budget.mjs:164`](../../scripts/gates/lib/check-cold-start-budget.mjs#L164)

- Confirm retained 5,191 ms evidence remains explicitly diagnostic.
  [`performance-baseline.json:2`](../../docs/performance-baseline.json#L2)

**Release containment**

- Verify ARM qualification precedes the durable publish boundary.
  [`release.yml:63`](../../.github/workflows/release.yml#L63)

- Review operator ownership, provenance, and representative-device procedure.
  [`ci-cd.md:232`](../../docs/ci-cd.md#L232)

**Regression proof**

- Inspect malformed-evidence, unapproved-target, and capture-tamper cases.
  [`test-check-cold-start-budget.sh:332`](../../scripts/tests/test-check-cold-start-budget.sh#L332)
