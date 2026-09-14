# Merge-evidence packet — Story 4.2 Live Local Search (PR #644)

## Candidate and lineage
- Branch: agent/4-2-live-local-search-20260914 (worktree .worktrees/agent-4-2-live-local-search-20260914)
- Merge-candidate SHA: 6f131b7d9c6c407ed3a126af5d94f86f8c204e0c (rebased onto main 6c61642409842bac1ce356e49cf72c1654897a41; rebase no-op — branch already based on main tip)
- main == origin/main == reviewed_base_sha == 6c61642 at judgment time
- Commit chain: fcdbd31 (story spec) → ee16911 (test brief) → 4441ae8 (ATDD RED, executed) → ec1cf48 (implementation) → 989f313 (wave-1 scaffold fixes) → ae5aebd (automation expansion C01b) → 3eb8b27 (wave-2 obligations) → 6f131b7 (formatter drift fix, test-only)

## CI checks and conclusions (derived + observed)
- Expected PR-triggered job set at the exact candidate SHA: EMPTY — tracked `.github/workflows/` is empty (0 files); all 7 workflow definitions are dormant under `.github/workflows-disabled/` per the founder's 2026-09-11 Actions-pause preference; the integration lane's static verification (65/65 incl. workflow-location checks) covers the dormant definitions.
- Observed: Actions REST runs for head_sha 6f131b7… event=pull_request → 0 runs; `gh pr checks 644` → no checks reported.
- Zero expected == zero observed; no pending/failed/unknown jobs. This is the standing pause posture (founder-owned), not an endpoint denial: the runs endpoint responded normally.
- CodeQL / Dependency Review: not tracked-active (GHAS-gated dormant files), no skip reinterpretation needed.

## Branch protection (2026-09-06 rule — empty enforced set PROVEN)
- Branches API (supported authenticated observer): `protected: false`, `protection.enabled: false`, required_status_checks `{checks: [], contexts: [], enforcement_level: "off"}`.
- Rulesets API for the ref: 404 Not Found (feature unsupported at Free private tier) — precise response, not generic denial.
- Note: GET /protection returned 403 "Resource not accessible by personal access token" (token-scope, NOT feature-nonexistent); the branch-body protection object supplies the same facts through the supported observer. Recorded as an access limitation.

## AC → evidence mapping (7/7, traceability PASS)
- AC1 live-filter scope → U01, I01, C02, C05 · AC2 diacritics → U02 · AC3 120-cap → U03, C01, C01b · AC4 externalized copy → C01, G01 · AC5 ✕ clear → C03 · AC6 malformed→no-results → U02b, C02 · AC7 placeholder/chrome → U04, I01, C04, C05, G01 (+ retained 4.1-C05 chrome pin)
- 13 executed 4.2 cases (11 planned + sanctioned C01b wiring-evidence + U02b promotion); B01 device arm pending/no-claim by design.
- Traceability verdict (step-11 revalidation): PASS — ACs 7/7; P1 11/11 executed; no orphans; receipts chain RED→green per HEAD.

## Review disposition
- Wave: 6 fresh read-only reviewers at frozen ae5aebd (test-quality, code-acceptance, traceability, migration-data clean, accessibility, infrastructure).
- Findings: 7 verified (citations checked at frozen HEAD; 0 dropped). Consolidated: OB-1 MEDIUM (degenerate no-match unpinned), OB-2 MEDIUM (activity_at exclusion tautological), OB-3 LOW-blocking (dedup unexercised), OB-4 LOW-blocking (record staleness) — ALL closed in remediation wave 2/10 at 3eb8b27 with falsifiability probes; revalidated clean by fresh test-quality + traceability owners.
- Advisories (recorded, non-blocking): TQ-4.2-04 (G01 canary; authoritative gate backs it), A11Y-4.2-01 (Keyboard.dismiss blurs field on ✕ — contract-compliant per frozen SR matrix; deliberate observation item for 4.2-B01 native AT), INF-4.2-01 (per-keystroke matcher normalization; bounded, unreachable in measured/harness scenarios).
- Review reuse at close: wave-2 delta (3eb8b27, 6f131b7) is test+record-only (diff stat proves zero production files); production-code reviewer receipts reused on delta-invariance; test-quality + traceability revalidated fresh at 3eb8b27.

## Deviations (named)
1. Commit 6f131b7 post-review: biome formatter drift on catalog-search.atdd.test.ts (wave-2 edit), test-only, 19-line whitespace; unit+render re-run green after.
2. Review freeze HEAD ae5aebd vs candidate 6f131b7: covered by wave-2/step-11 revalidation + delta-invariance proof above.
3. E2E smoke PRECONDITION-MISSING (named host-owned prerequisite): Maestro loopback bridge could not expose Pixel_9_Pro_XL_015 at emulator-5554 — restoration attempted per the sanctioned E3-A2 procedure (container adb server + TCP bridge; adbd restarted via authorized host path; host lifecycle and foreign AVD untouched); the AVD is wedged in a boot overlay (dumpsys unresponsive 5+ min) so the RSA Allow dialog cannot render; host-side device restart is outside loop authority. Receipt: _bmad-output/test-artifacts/e2e-story-4-2/smoke-precondition-missing-20260914.log. Identical named-precondition class was accepted at the 3.9 merge close; 4.2's changes are catalog JS behavior covered by 334/334+311/311; smoke lane's standing green (E3-A2 7/7) is unchanged by this diff.
4. Environmental (base==current, not story-introduced): test-bmad-toolchain.sh requires generated BMAD materialization absent in fresh worktrees — provisioned via the sanctioned install-bmad.sh ensure (untracked generated state only; tracked _bmad files restored to HEAD before commit); test-turbo-pipeline reds at base existed only while RED scaffolds were committed pre-implementation (resolved since).
5. Worktree BMAD materialization and loop-control files are untracked/ignored — never committed.

## Validation receipts (candidate HEAD 6f131b7)
- quality: turbo lint typecheck build --force → 19/19 tasks
- unit node: scripts/dev/test-unit.sh --force → 412/412 (mobile 334/334)
- render: scripts/dev/test-unit.sh --force --render → 311/311, 31/31 suites
- integration: scripts/dev/test-integration.sh → 65/65 PASS == 65 inventory (12 gates + 53 tests), terminal INTEGRATION: PASS
- e2e smoke: PRECONDITION-MISSING (deviation 3)
- gates: 14/14 scripts/gates/check-*.sh exit 0
- Known unrelated environmental failures: none open on this candidate.

## Rulings ledger
- Story 4.2 ruling candidates: this is ruling 1. Prior story rulings: 3.9 ruling 1 of 3 accepted; 4.1 terminal fail-closed → closed by founder decision (RQ-4.1 deferral), 4-1 done.

## Sensitive changes / release posture
- No security/privacy-sensitive changes (no auth, no crypto, no network, no schema migration — read-boundary only).
- Publish authorization remains fail-closed independently: E2-A1 (ARM cold-start), E3-A1 (native AT), RQ-4.1 (catalog performance) all pending/no-claim — none affected by this story's diff; RQ-4.1 artifacts byte-untouched.
