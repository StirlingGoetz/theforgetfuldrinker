---
title: 'Count Liked pours on Your Palate (near-empty counts line and 3+ pour claim rows)'
type: 'bugfix'
created: '2026-10-31'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '2359300c55176224ec458ec66301fd8b74cedb90'
context:
  - '{project-root}/apps/mobile/app/(tabs)/palate.tsx'
  - '{project-root}/apps/mobile/src/data/palate-evidence.ts'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Logging a pour and choosing "Liked" leaves Your Palate reading "1 pour logged · 0 Loved", so the app looks like the pour was not counted. It was counted — but the counts line and the 3+ pour claim rows report ONLY the Loved verdict, and Liked gets no representation anywhere. Verdicts are real stored truth and both "I'd order it again" words must be visible.

**Approach:** Report Liked and Loved as two separate counts, always both shown, zeros included. The near-empty line gains singular/plural wording at one pour; the 3+ pour family claim rows carry two fractions. Founder decision (2026-10-31) supersedes the earlier "{n} pours logged · {k} Loved" and "{Tag} — {k} of {n} Loved" cell bytes.

## Boundaries & Constraints

**Always:** Counts read the stored verdict of the already-read palate rows — no new query, no schema/migration change, no derivation-input change (verdicts stay display-only evidence, never a claim input). Liked and Loved are counted independently with exact locked-vocabulary equality; a null verdict is absence. Family fractions keep the membership-set denominator (k ≤ n) and engine first-discovery order. All counts are stored truth: no estimation, no rounding, no percentage. Every new cell is externalized and byte-pinned.

**Never:** No fourth/fifth verdict counts (Disliked/Fine stay uncounted). No change to the 5.2 state thresholds, the 5.5 milestone gate, the intensity answered rows, or the empty (zero-pour) arm. No new dependency, no ERR code, no announcement, no tappable surface added.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| One Liked pour | 1 entry, verdict Liked | "1 pour logged · 1 Liked · 0 Loved" | N/A |
| One Loved pour | 1 entry, verdict Loved | "1 pour logged · 0 Liked · 1 Loved" | N/A |
| Two pours, mixed | 2 entries, Liked + null | "2 pours logged · 1 Liked · 0 Loved" | N/A |
| Zero pours | 0 entries | Zero arm unchanged — no counts line at all | N/A |
| 3+ pours, claim at floor | family with 4 supporting entries, 2 Liked, 3 Loved | "Smoke — 2 of 4 Liked · 3 of 4 Loved" | N/A |
| Family with neither word | supporting entries all Fine/null | "… — 0 of 4 Liked · 0 of 4 Loved" | N/A |
| Read failure | store read rejects | existing errorStoreRead arm unchanged | Quiet Error, no retry loop |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/strings/en.ts` — `palateNearEmptyCountsTemplate` (L175) becomes the plural two-verdict cell; add `palateNearEmptyCountsSingularTemplate`; `palateFamilyFractionTemplate` (L188) becomes the two-fraction cell. Placeholders `{n}`, `{liked}`, `{loved}`, `{Tag}`; no digit tokens (the palate threshold gate forbids token `3`).
- `apps/mobile/app/(tabs)/palate.tsx` — `lovedCount` at L232; `PalateHeldResult` L182–188; counts composition L451–454; `familyClaimText` L~490. Reuse `composeTemplate` single-pass fill; no new state, no new read.
- `apps/mobile/src/data/palate-evidence.ts` — `FamilyEvidenceRow` (L50–56) gains `liked`; the counting loop L118–141 counts both verdicts in ONE pass over the same supporting set. Do not touch `auditEvidenceRendering`.
- Tests to re-pin: `apps/mobile/src/strings/content-cpins.test.ts` (L25 CPIN-1 verbatim list), `apps/mobile/app/(tabs)/palate.render.test.tsx` (L346 `NEAR_EMPTY_COUNTS`, L563–613 C01-3/C01-3b/C01-3c, L679/L700, L399–456 "0 of n Loved" claim pins), `apps/mobile/src/data/palate-evidence.test.ts` (family fraction expectations).
- `AGENTS.md` — Palate derivation contract bullets describing the counts cell and the 5.3 claim-row cell.

## Tasks & Acceptance

**Execution:**
- [x] `apps/mobile/src/strings/en.ts` — replace the two frozen cells and add the singular variant — externalized copy, twice.
- [x] `apps/mobile/src/data/palate-evidence.ts` — count Liked beside Loved in the same membership-set pass — one pass, one denominator.
- [x] `apps/mobile/app/(tabs)/palate.tsx` — hold `likedCount`, pick singular vs plural by `entryCount === 1`, compose both fractions — display-only truth.
- [x] Re-pin and extend the three suites above — each matrix row must fail loudly if the count regresses to Loved-only.
- [x] `AGENTS.md` — update the two contract bullets to the new cells and semantics.

**Acceptance Criteria:**
- Given one pour saved as Liked, when Your Palate opens, then the counts line reads "1 pour logged · 1 Liked · 0 Loved".
- Given two pours, when Your Palate opens, then the line reads "2 pours logged · …" with Liked and Loved both present.
- Given 3+ pours with a family at the pattern floor, when the claim row renders, then it carries both fractions with the same denominator.
- Given zero pours, when Your Palate opens, then no counts line renders.

## Verification

**Commands:**
- `scripts/dev/test-unit.sh --render --filter=mobile` — expected: positive suite/test totals, zero failures.
- `scripts/dev/test-unit.sh --filter=mobile` — expected: Node-lane evidence suite green.
- `scripts/dev/test-integration.sh` — expected: copy/zero-nag/threshold gates green.
- `scripts/dev/test-e2e.sh smoke` after APK rebuild — expected: catalog/palate startup flow green.

## Implementation Notes

Record (2026-10-31, this session):

- Production: `en.ts` re-pins `palateNearEmptyCountsTemplate` to `"{n} pours logged · {liked} Liked · {loved} Loved"`, adds `palateNearEmptyCountsSingularTemplate` (`"1 pour logged …"` wording with `{n}` still a placeholder), and re-pins `palateFamilyFractionTemplate` to `"{Tag} — {liked} of {n} Liked · {loved} of {n} Loved"`. `palate-evidence.ts` `FamilyEvidenceRow` gains `liked` and counts both words in ONE pass over the SAME membership-set supporting set (one denominator, Disliked/Fine uncounted, `null` = absence). `palate.tsx` holds `likedCount` beside `lovedCount` from the SAME already-read `verdict` column (no new query, no seam widening, no derivation-input change), picks singular at `entryCount === 1`, and fills `{liked}`/`{loved}`/`{n}` through the existing single-pass `composeTemplate`. The `auditEvidenceRendering` gate is untouched.
- Matrix coverage: one Liked pour → `1 pour logged · 1 Liked · 0 Loved`; one Loved pour → `1 pour logged · 0 Liked · 1 Loved`; two pours mixed → `2 pours logged · 1 Liked · 0 Loved`; zero pours → no counts line (unchanged C01-4); family at the floor → both fractions over one denominator; family with neither word → `0 of n Liked · 0 of n Loved`; read failure → the unchanged `errorStoreRead` arm.
- Tests: `content-cpins.test.ts` CPIN-1/5.3-CPIN-2 re-pinned to the new cells (the two counts templates joined the placeholder-only digit check); `palate.render.test.tsx` C01-1/C01-2 re-pinned to the composed fractions and C01-3b/C01-3c re-pinned plus three new arms (C01-3d/3e singular, 5.2-auto-03 floor fractions with a same-denominator negative); `palate-evidence.test.ts` U01-1/1-sibling/2/3 re-pinned and a new "neither word" zero arm added; `palate-evidence.render.test.tsx` / `-part2` fraction oracles re-pinned to the probed fixture counts.
- Plant verification: a Loved-only regression (both the evidence loop and the page's Liked fill reverted) failed 16 render arms — including every counts/fraction arm above — and was reverted.
- Lanes: mobile render 81 suites / 678 tests; mobile Node 735 tests; integration gates green except the two pre-existing, unrelated failures recorded below.
- Pre-existing failures (NOT from this change, proven by stashing the work and by a clean worktree at baseline `2359300c`): `check-no-secrets.sh` (and its `test-no-secret-sweep.sh`/`test-history-hygiene.sh`/`test-gates-hardness.sh` dependants) reports `generic-api-key` in `.devcontainer/tools/codex-0.164.0-review.json`, a file introduced by `2c00ad91` on `main` and absent from this branch; `test-bmad-toolchain.sh`/`test-bmad-security-patch.sh` fail because `.agents/skills` and `_bmad/config.yaml` are not materialized in this worktree.
- Device/E2E: `scripts/dev/test-e2e.sh smoke` cannot run here — the owned AVD resolves on the host ADB socket (`Pixel_9_Pro_XL_015` → `emulator-5554`) but Maestro's loopback bridge at `127.0.0.1:5037` is refused inside the container, and no JDK/Android SDK is installed, so no APK rebuild is possible. Device smoke and APK-rebuild verification remain pending for the orchestrator.

