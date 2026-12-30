---
ticket: story-fix-ci-behavior-audit-gate
type: bugfix
status: done
baseline_revision: 70706e0f0686e415fedb32d774aecf08e099a15a
title: Restore clean CI audit and harden live behavior evidence
created: '2026-09-02'
review_loop_iteration: 0
context:
- '{project-root}/_bmad-output/project-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The clean CI dependency audit is newly red on vulnerable `decode-uri-component@0.2.2`, while the live CI behavior harness can attribute evidence to unrelated failed jobs and does not prove that each planted case's intended job and step actually executed and failed.

**Approach:** Resolve the vulnerable transitive to an available patched release through the narrowest package-manager override, then make the clean PR the first live baseline and bind each planted assertion to its exact failed job, exact failed step, and required diagnostic.

## Boundaries & Constraints

**Always:** Keep the root lockfile frozen and reproducible; retain `pnpm audit --audit-level=moderate` without exclusions; preserve the x86_64 development diagnostic as `PENDING ARM QUALIFICATION` with no compliance claim and representative ARM `<2000 ms` as the publish-only qualification; preserve scratch PR cleanup and fail-loud behavior; preserve untracked research, `docs/backup`, ignored tooling state, and unrelated remote state; run the integration wrapper exactly once after final edits.

**Ask First:** None; the founder pre-authorized this bounded unattended remediation and the live scratch-PR integration run.

**Never:** Weaken audit severity, add an advisory ignore, force-merge or push the remediation commit, accept a run-level failure without proving the target job and step failed, or scan every failed job as the definitive evidence source.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|---------------|----------------------------|----------------|
| Clean baseline | Trivial scratch PR from remediated `main` | CI and Mobile Preview both complete successfully before planted cases start | Missing, timed-out, or non-success run is a named failure |
| Lockfile drift | `pnpm-lock.yaml` changed without install | CI fails; `Install (frozen lockfile)` and `pnpm install --frozen-lockfile` fail; target-job log names `pnpm-lock.yaml drift` | Any other failing job cannot satisfy the case |
| Vulnerable dependency | `minimist@0.0.8` planted | CI fails; dependency job and `pnpm audit` step fail; target-job log names `minimist` | Install/OSV or unrelated failures cannot satisfy the case |
| Network use | `apps/mobile/src/network-probe.ts` contains `fetch` | CI fails; gates job and Network-import ban step fail; target-job log names `network-probe.ts` and `network-ban` | A Biome or unrelated failure alone cannot satisfy the case |
| Delayed target log | Target job metadata is final but its job log is unavailable or unsettled | Poll only that job's definitive log; use the bounded stable archive fallback only while definitive evidence is unavailable | Exhaustion names the target job and channel state; never silently passes |

</frozen-after-approval>

## Code Map

- `pnpm-workspace.yaml` -- root dependency policy and package-manager override declaration.
- `pnpm-lock.yaml` -- frozen root resolution proving the patched transitive.
- `patches/decode-uri-component-0.5.0.patch` -- CommonJS compatibility shim for the patched ESM-only release beneath `query-string@7.1.3`.
- `scripts/tests/test-ci-behavior.sh` -- clean-first live scratch-PR orchestration and case-specific job/step assertions.
- `scripts/tests/lib/ci-log-channels.sh` -- target-job definitive log polling with bounded archive fallback.
- `scripts/tests/fixtures/ci-log-channels/gh` -- deterministic metadata/log fixture for helper regressions.
- `apps/mobile/src/navigation/wiring-lockfile.test.ts` -- reviewed lockfile-parity rebaseline for the security-only resolution change.
- `docs/ci-cd.md`, `docs/monorepo.md`, `AGENTS.md` -- durable supply-chain and clean-first live-probe operating contract.

## Tasks & Acceptance

**Execution:**
- [x] `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `patches/decode-uri-component-0.5.0.patch` -- resolve to patched `decode-uri-component@0.5.0`, retain the established CommonJS caller contract, and regenerate the frozen resolution.
- [x] `scripts/tests/lib/ci-log-channels.sh` -- require a target job and step, verify both failed, and fetch only the target job's log before archive fallback.
- [x] `scripts/tests/test-ci-behavior.sh`, `scripts/tests/fixtures/ci-log-channels/gh` -- reorder clean first, bind planted probes to exact jobs/steps/needles, and extend network-free helper regression scenarios.
- [x] `apps/mobile/src/navigation/wiring-lockfile.test.ts` -- rebaseline the byte-identity guard after proving the lockfile moved only for the patched decoder resolution.

**Acceptance Criteria:**
- Given the root dependency graph, when the clean audit runs, then no `decode-uri-component <=0.4.2` finding remains and no audit policy is weakened.
- Given the live harness, when it completes, then CI and Mobile Preview are green for the clean baseline and all three planted cases fail through their intended job/step with the required named artifact.
- Given multiple failed jobs, when evidence is polled, then only the selected failed job is fetched definitively and a stable bounded run archive is fallback evidence only.
- Given the repository's cold-start controls, when this remediation is complete, then their diagnostic/publish policy bytes and behavior remain unchanged.

## Spec Change Log

## Design Notes

The helper accepts exact workflow display names because GitHub's job metadata exposes step conclusions independently of log availability. Metadata failure is a prerequisite; log text is then fetched from that job ID alone and filtered to the exact failed step. The archive remains necessary only for delayed per-job storage and cannot substitute evidence from another job or step because fallback text is filtered to both names before matching. The live wrapper must run after this remediation is committed: scratch worktrees intentionally branch from committed `HEAD`, never from an uncommitted working tree.

## Verification

**Commands:**
- `scripts/dev/test-integration.sh` -- expected: one green wrapper run including deterministic helper coverage, clean CI/Mobile Preview, and three authoritative planted failures.
- `git diff --check` -- expected: no whitespace errors.
- `corepack pnpm audit --audit-level=moderate` -- expected: no unignored moderate-or-higher findings.

## Suggested Review Order

**Evidence isolation**

- Require exact failed metadata and exact-step evidence from only the target job.
  [`ci-log-channels.sh:26`](../../scripts/tests/lib/ci-log-channels.sh#L26)

- Gate planted probes behind a clean CI and Mobile Preview baseline.
  [`test-ci-behavior.sh:236`](../../scripts/tests/test-ci-behavior.sh#L236)

- Prove metadata lag, unrelated jobs/steps, and empty needles cannot false-pass.
  [`test-ci-behavior.sh:114`](../../scripts/tests/test-ci-behavior.sh#L114)

- Make forbidden fixture fetches independently observable despite suppressed command errors.
  [`gh:59`](../../scripts/tests/fixtures/ci-log-channels/gh#L59)

**Dependency remediation**

- Constrain only vulnerable decoder versions to the first published patched release.
  [`pnpm-workspace.yaml:61`](../../pnpm-workspace.yaml#L61)

- Preserve the established CommonJS caller without altering patched decoding logic.
  [`decode-uri-component-0.5.0.patch:10`](../../patches/decode-uri-component-0.5.0.patch#L10)

- Rebaseline byte parity only after proving the lockfile changed for security resolution alone.
  [`wiring-lockfile.test.ts:35`](../../apps/mobile/src/navigation/wiring-lockfile.test.ts#L35)

**Durable contract**

- Record clean-first, exact-step scratch-PR behavior for future integration runs.
  [`AGENTS.md:120`](../../AGENTS.md#L120)

- Keep the documented supply-chain inventory aligned with the fifth patched advisory.
  [`monorepo.md:215`](../../docs/monorepo.md#L215)
