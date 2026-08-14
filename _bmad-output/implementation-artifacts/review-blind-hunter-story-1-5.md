# Review — Blind Hunter — Story 1.5 (loop §3 step 7; executed via fresh-context subagent 2026-08-14)

**Target:** branch `agent/E1-S5`, worktree `.worktrees/agent-E1-S5`; deliverables per story file.
Blind hunter scope: objective errors, bugs, process violations — verified by re-running evidence commands.

## Verified-clean lanes (sampled, re-executed)

git config identity/helper; `/etc/gitconfig` 0-byte (bridge absent); `GH_CONFIG_DIR` on
fd-github-creds; credential file 0600; vendor digest 18/18 OK; verbatim GHAS-gating comments;
all `uses:` 40-hex; no `pull_request_target`; CONNIRM="RELEASE" in release.yml; permissions
blocks on all 7 workflows; stack pins (Node 24.18.0/TS 7.0.2/pnpm 11.15.0); API probes
(private, `security_and_analysis: null`, `allow_auto_merge: false`, environments=0, viewer
ADMIN); 281 checklist items = 281 report `| §` rows; heading structure; repo-setup §-renumbering
consistency; sprint-status semantics; 9 gates re-run PASS; `pnpm audit` rc=0 (only dated ignores).

## Findings → dispositions (zero-tolerance — all closed)

| ID | Severity | Finding | Disposition |
|---|---|---|---|
| BH-1 | med | Checklist "Prerequisites Verified" block (12 items) mis-branded under fabricated §16.5.6–16.5.17 rows and N/A'd with copy-paste justification contradicting the report's own COMPLIANT verdicts | **Fixed (regenerated):** the block now emits as `## Prerequisites Verified` with 12 honest per-item verdicts (PR.1–PR.12), each COMPLIANT with evidence or legitimately N/A (PR.11) |
| BH-2 | med | Ratchet stale-check blind to capitalized "Remove after" headers and to entries without per-line dates (turbo/react-navigation batches) | **Fixed:** every exclusion entry now carries an inline `remove after` record (65/65 parity asserted by test); headers normalized to single-line lowercase form |
| BH-3 | low | Report cited run 31769363025 as "mobile-preview on main push" — actually a PR-branch run | **Fixed:** re-cited accurately (PR-branch Mobile Preview + CI 31632278111) |
| BH-4 | low | Publish timestamps in F-1 text/batch comments off by ~1–7 min (turbo 20:56:34Z, screens 07:03:35Z registry-verified) | **Fixed:** corrected everywhere; conservative 23:59Z bound retained with honest per-package inertness times |
| BH-5 | low | Gate note/docs/state asserted "closing condition met" while loop steps 8–10 pending and status `ready-for-dev` | **Fixed:** records now say Epic 2 unblocks upon story close (steps 8–10); status consistency restored (`in-progress` during dev; `done` at step 10) |
| BH-6 | low | test-plan-tier-audit row-blob aggregation could pass on tokens from unrelated rows; 'active' substring matches | **Fixed:** row-anchored audit rows + word-boundary ACTIVE + INACTIVE/SUSPENDED forbid |
| BH-7 | info | Ratchet arm plants deterministic future red (23:59Z tonight; image-size 2026-09-12) | **Accepted-honest (by design):** expiry-by-red is the repo's established dated-allowlist mechanism; prune instructions + scheduled-hygiene note recorded in docs/repo-setup.md §5; per-package true inertness times recorded |
