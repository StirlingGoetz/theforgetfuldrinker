---
ticket: story-build25-arm-release-admission
type: feature
status: done
baseline_revision: d70d6c65b865e69a9b5e6d5edd465bcbdf02569c
title: Build 25 ARM performance qualification
created: '2026-12-11'
route: dispatch
review_loop_iteration: 0
context:
- '{project-root}/scripts/gates/AGENTS.md'
- '{project-root}/_bmad-output/implementation-artifacts/8-4-reconcile-the-passing-performance-evidence-with-release-auth.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

The current release gates correctly hold historical evidence and have no path for the saved build-25 ARM captures. Add narrowly scoped admission for the exact signed candidate with separately evaluated cold interactive startup and Catalog frame performance.

## Boundaries & Constraints

**Always** Verify candidate source lineage and actual signed AAB and APK hashes against reviewed identities. Pin the complete private evidence archive and verify independently replayed observations against the same evidence and target. Keep startup strictly below 2,000 ms and require every one of three complete Catalog trials to meet P95 at or below 1000/60 ms and at most 1% deadline misses, with at least 500 entries and no dropped or excluded frames. Treat artifact equivalence as a recorded comparison reviewed against its original method and manifest exceptions. The original lab APK was retired, so its bytes cannot be compared again.

**Never** Reclassify first display as interactive, equate observed action with Android fully drawn, approve from an input flag or verdict string, or generalize this evidence to another candidate or target. Preserve the historic receipts, retained evidence behavior, strict native diagnostic mode, and failure of a bare release call. Keep hosted release, Play uploads, rollout and invitations held. Keep raw evidence and user details out of Git. The only new device test authorized is targeted ARM startup, using an isolated package with the release payload verified before launch. Preserve the Pixel owner journal and installed package. Never switch Android users over a wireless-only connection. If device isolation cannot be verified, keep startup on hold and qualify scrolling independently.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior |
|---|---|---|
| Reviewed candidate | Exact source, signed artifacts, pinned private archive, representative ARM identity and sufficient proof | Each gate judges its own limits. Combined qualification requires both gate passes. |
| Mismatched or unproved evidence | Wrong source, architecture, artifact, archive, trace, linkage or absent independent verification | Hold the affected gate with an explicit reason. |
| Startup boundary or insufficient endpoint | First-display-only, missing interaction proof, or 2,000 ms or more | Hold interactive startup. |
| Scroll integrity or budget failure | Missing or duplicate trial, incomplete frame census, exclusion, too-small fixture, or either limit exceeded in any trial | Hold Catalog performance. |
| Default or historical use | Bare release, retained Perfetto, or diagnostic receipt | Preserve existing behavior including release refusal. |

## Approved Decision

Reuse the saved scrolling captures exclusively. Startup requires a targeted ARM run that independently correlates cold launch and the successful action using a shared trace or clock anchor and binds the probe and isolated build identities. Until that capture passes independent review, startup must remain held even if scrolling qualifies.

</frozen-after-approval>

## Code Map

- `scripts/gates/lib/check-cold-start-budget.mjs` owns release startup refusal and the strict budget.
- `scripts/gates/lib/check-catalog-performance.mjs` owns the existing per-trial judge and retained receipt isolation.
- `docs/catalog-performance-release-requirement.{md,json}` record RQ-4.1 and tracked release holds.
- `.github/workflows-disabled/release.yml` contains the existing bare calls and stays dormant.

## Tasks & Acceptance

**Execution**
- [x] `scripts/gates/lib/check-{cold-start-budget,catalog-performance}.mjs` -- Admit only reviewed exact candidate inputs under explicit local invocation, using existing gate ownership and the scroll judge. Require reviewed provenance and report startup and scroll outcomes independently.
- [x] `scripts/tests/test-check-{cold-start-budget,catalog-performance}.sh` -- Prove the accepted shape and mutation controls in the matrix with self-contained fixtures. Exercise combined success versus either gate held.
- [x] `docs/catalog-performance-release-requirement.{md,json}` -- Reconcile the decision and evidence with the existing tracker through the project documentation pass. Preserve explicit release and invitation holds.

**Acceptance Criteria**
- Given the verified ARM archive, produce a precise independent verdict and report for each gate, including any unsupported startup claim. A scoped pass is recorded only if both independently pass on the same candidate.
- Given legacy, diagnostic or bare release invocations, existing callers retain their current behavior.
- Focused gate checks, regression controls, integration and independent BMAD review pass before PR submission. Preserve the source and scope of unresolved evidence.

## Implementation Notes

The founder approved the plan and the targeted startup option. Device acquisition is owned by the coordinator. Implement scroll admission using the retained private build-25 evidence and independently reviewed provenance. If no reviewed correlated startup capture has arrived, retain startup fail-closed and report that dependency explicitly. Private artifact directory: the shared Git directory under `private-beta-build-host/story87-final-code25`. Practical regression coverage should include signed artifact, source, archive and data mutations without publishing the private evidence. The implementation worktree is `/workspace/.worktrees/build25-arm-release-admission`.

The startup capture uses the ordinary returning-user Catalog launch. A brand-new sandbox opens the first-run log form by design, so the first probe could not find Catalog. The scoped retry established the normal first-open marker in the isolated app before force-stopping it. One Perfetto clock then recorded the observer, cold launch, accepted Settings click and visible enabled Restore control. The conservative observer interval was 1,416.820069 ms, including invocation and observation overhead. Android fully drawn remains unmeasured. The release payload comparison verified 1,191 exact non-manifest and non-signature members. Both temporary packages were removed. The owner package was never opened and its installed APK and UID remained unchanged.

The private startup archive retains the exact isolated APK and probe so the payload and trace linkage can be checked again. Its SHA-256 is `3320fa0cf7faa33443250329dd3b872e8e7764e6a0069916900d0da0aeaeafcf`. It contains no journal records. No Catalog runs were repeated.

The three required exact candidate invocations passed. The two default release invocations continued to refuse. Full integration on the approved baseline is blocked by an unrelated source-security receipt that pins the root instructions before PR 797. The exact current root file still matches the baseline and the existing pin is preserved. The affected integration check must be green before PR submission.

Final verification passed the 132 Catalog and 27 startup tests, historical receipt isolation, fresh-paint tests, and both release-test lanes with 72 and 169 checks. The candidate-only startup and scrolling checks and combined scoped qualification passed. Both default release checks still refused and the tracker matches the combined result. All other integration checks ran through after the confirmed baseline source-security mismatch. The review fixes affect only the local evidence paths and their fixtures.

## Spec Change Log

## Review Triage Log

- medium. Blind, deadline flags. Patch. The independently replayed set intersections confirm the actual counts and permit unique-frame accounting without changing the measured outcomes.
- medium. Blind, replay projection. Patch. A reviewed-file hash alone would not detect a later edit to the numeric projection. Compare the scored values with authenticated replay data.
- medium. Blind, proof projection. Patch. Verify payload and target claims against the authenticated summaries. Whole-archive admission already pins the reviewed traversal files; a traversal claim has no caller-controlled path.
- medium. Blind, concurrent replacement. Patch. Member reads must remain bound to the file that passed the whole-archive hash.
- medium. Blind, Git selectors. Patch. Ambient Git variables can select a different repository even with an explicit working directory.
- medium. Blind, shell mode coverage. Patch. Exercise exact successful and partial shell routes with isolated sandbox pins.
- low. Blind, tracker drift. Verify the documented candidate status and numbers against the real combined output. The build-scoped tracker is a report, so it supplies no gate authority or extra release input.
- low. Blind, device and workload reviewability. Patch. Name the physical target rationale and explicitly identify the reviewed traversal records and unique flag aggregation in the tracker.
- medium. Edge, stable ZIP. Patch. Both gates must read authenticated members from the opened archive.
- medium. Edge, candidate Git variables. Patch. Requested-root binding needs an environment free of repository redirection.
- medium. Edge, fixture Git variables. Patch. Scratch Git initialization and commit must stay inside the test-owned directory.
- medium. Edge, test working directory. Patch. Resolve the shell gate from the test module location.
- low. Edge, absent startup entry points. Patch. Preserve the harness failure summary when its fixture directory was never initialized.
- medium. Verification, formula-only misses. Patch. Regress formula-only refusal and unique counting when platform and formula flags disagree.
- medium. Verification, unreachable source. Patch. Exercise a matching tree and present source that is outside HEAD ancestry.
- medium. Verification, standalone Catalog. Patch. Exercise a Catalog-only CLI pass with no startup archive.
- medium. Verification, trace integrity. Patch. Detect nonzero trace errors despite a recognized clock.
- medium. Verification, success holds. Patch. Assert both holds on the combined successful report.

## Design Notes

The saved trace records first display at 356.675 ms and Android fully drawn is unmeasured. The device-side probe records a successful action by a conservative 1,268.654 ms. The 512-entry scrolling trials replay at 9.812, 9.740 and 10.021 ms P95, with 2/1,207, 5/1,225 and 3/1,214 conservative deadline misses. Keep those claims distinct.

## Verification

**Commands**
- Run the two gate tests plus `test-catalog-performance-receipt-isolation.sh`, `test-cold-start-fresh-paint.sh` and `test-release-gate.sh` under `scripts/tests/`. Require positive cases and exact expected refusal reasons.
- Execute both real local candidate invocations against the retained artifacts after independent replay and review. Report held gates explicitly.
