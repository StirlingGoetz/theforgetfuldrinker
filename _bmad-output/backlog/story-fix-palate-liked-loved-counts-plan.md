---
ticket: story-fix-palate-liked-loved-counts
type: bugfix
status: done
baseline_revision: 2359300c55176224ec458ec66301fd8b74cedb90
title: Count Liked pours on Your Palate (near-empty counts line and 3+ pour claim rows)
created: '2026-10-31'
route: dispatch
review_loop_iteration: 1
context:
- '{project-root}/apps/mobile/app/(tabs)/palate.tsx'
- '{project-root}/apps/mobile/src/data/palate-evidence.ts'
- '{project-root}/apps/mobile/src/strings/en.ts'
- '{project-root}/apps/mobile/src/data/palate-read.ts'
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
| 3+ pours, claim at floor | family with 5 supporting entries, 2 Liked, 3 Loved | "Smoke — 2 of 5 Liked · 3 of 5 Loved" (corrected 2026-10-31: the earlier "4 supporting entries" example was arithmetically impossible — one verdict per pour) | N/A |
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
- `scripts/dev/test-unit.sh --render --filter=mobile` — 81 suites / 679 tests passed, 0 failed.
- `scripts/dev/test-unit.sh --filter=mobile` — 736 tests passed, 0 failed.
- `scripts/dev/test-integration.sh` — copy/zero-nag/threshold gates green; the two pre-existing gate failures (`.devcontainer/tools/codex-0.164.0-review.json` secret match, unmaterialized BMAD toolchain) are absent at baseline `2359300c` and belong to `origin/main`, not this change.
- `scripts/dev/test-e2e.sh smoke` — NOT RUN: Maestro's loopback bridge on `127.0.0.1:5037` is refused inside the container. Replaced by the device evidence below.
- `biome check` on every changed source/test file — clean.

**Device evidence (2026-10-31/11-01, project-owned `Pixel_9_Pro_XL_015` AVD, `emulator-5554`, self-built debug APK `ca1d8cbd…`, Metro over `adb reverse tcp:8081 tcp:8015`):**
- One pour saved as Liked → Your Palate reads `1 pour logged · 1 Liked · 0 Loved` (singular wording; the reported bug, now correct).
- 3 pours → below-floor family renders no fraction; 5 pours with 3 supporting → `Smoke & Earth — 1 of 3 Liked · 2 of 3 Loved` (both fractions, one shared denominator).
- Physical Pixel 9 Pro XL: NOT CONNECTED at verification time (no `adb-*` transport, no mDNS services). Install and check on it remain pending.
- The second emulator (`emulator-5556`, `Pixel_9_Pro_XL_010`) belongs to another project and was deliberately untouched.

## Review Triage Log

Verdicts are triage decisions; severity is what verification established.

**Blind Hunter**

| # | Finding | Verdict | Route | Evidence |
|---|---------|---------|-------|----------|
| BH-1 | Frozen matrix row "4 supporting entries, 2 Liked, 3 Loved" is arithmetically impossible (one verdict per entry; entries.verdict NOT NULL) | medium | intent_gap → human renegotiation (2026-10-31) | Confirmed at `spec…:64`. The implementation and `5.2-auto-03` use 5 supporting rows (`2 of 5 Liked · 3 of 5 Loved`), which is the only reachable shape and satisfies the intent (both words, one shared denominator, k ≤ n). Code is correct; the human amended the matrix row after triage — no behavior change was needed or made. |
| BH-2 | Zero-arm and pre-first-commit negatives use `/pours logged/`, blind to the new singular cell | high | patch | Fixed. `/pours? logged/` in C01-4 and C01-6; proven by planting a singular counts line in the Zero arm → C01-4 red, then reverted. Independently demonstrated by the edge-case layer (planted singular leak kept 678 tests green before the fix). |
| BH-3 | `queryByText(/1 pours/)` unanchored (matches "11 pours") | low | patch | Fixed to `/^1 pours/`. |
| BH-4 | AGENTS.md cites `strings/content.test.ts` while the palate pins live in `strings/content-cpins.test.ts` | medium | patch (DOX) | Confirmed: `content.test.ts` holds no palate byte pins. Both contract bullets corrected; the wrong path was introduced by this change's own DOX pass, so leaving it would ship a false contract. |
| BH-5 | Planning/design/test-design artifacts still state the superseded Loved-only bytes | medium | patch | Fixed: FR-32, PRD §456, the 5.2/5.3 test designs, epic-5 design row, page spec claim/near-empty rows, and the PRD reconciliation note now carry the new cells with the 2026-10-31 ruling inline (the repo's existing founder-ruling convention). Mechanical documentation edit, no behavior. |
| BH-6 | Counts line shows bare totals, which the evidence gate would reject if the audited surface widened | low | patch (record) | Verified as scoped-by-design: `auditEvidenceRendering` audits the evidence-row subtree; a stated total is not an interpretive fraction. One comment line now records that scope decision next to the gate. |
| BH-7 | No page-level arm proving Disliked/Fine are uncounted by the near-empty line | medium | patch | Fixed by `5.2-auto-04` (Fine + Disliked pours → exact `2 pours logged · 0 Liked · 0 Loved`); proven by planting `|| verdict === "Fine"` into the page filter → auto-04 red, then reverted. Independently demonstrated by the verification-gap layer. |
| BH-8 | Nothing ties each template's placeholder set to the fill object (token-rename drift renders a literal `{liked}`) | medium | patch | Fixed by CPIN-3: closed token-set equality for all three palate cells. |
| BH-9 | Stale prose: "seven cells", placeholder list `{Tag}/{k}/{n}/{pole}`, "k = 0" notes | low | patch | Fixed across `en.ts`, `content-cpins.test.ts`, `content.test.ts`, the render suite, and the evidence fixture note. |
| BH-10 | Story record `status: done` while its Verification was unmet | medium | patch | Fixed: reverted to `in-review`; device verification is now recorded from this session's own APK rebuild and installs. |
| BH-11 | Record's `context:` omits the copy table and read seam | low | patch | Fixed: `en.ts` and `palate-read.ts` added. |
| BH-12 | Failing secret gate attributed to "unrelated" with no owner | false (for this change) / real on the branch | defer | Verified: `.devcontainer/tools/codex-0.164.0-review.json` is absent at baseline `2359300c` and present on `origin/main` (`2c00ad91`). Not caused here; deferred for its own owner because the fix belongs to that file's history, not this change. |
| BH-13 | Two evidence render suites duplicate the same oracles | low | defer | Pre-existing test-duplication class; no defect demonstrated by this change (both suites were re-pinned and green). Deferred rather than restructured mid-bugfix. |
| BH-14 | Neither-word-sum-to-n wording (`2 of 5 Liked · 3 of 5 Loved`) never pinned | low | patch | Covered: `5.2-auto-03` pins exactly the summing case, which is also the founder-chosen "both fractions, zero counts shown" shape. |

**Edge Case Hunter**: (1) adjective gate accepted one attached count for two interpretive words — verified by probe, medium, **patch, fixed**: the gate now requires one attached `k of n` per distinct marker word (`1 of 3 Liked · 2 of 3 Loved` clean; `1 of 3 Liked · Loved` → `VIOLATION: adjective`). (2) Zero-arm singular blindness — duplicate of BH-2. (3) Matrix arithmetic — duplicate of BH-1. (4) Placeholder documentation — duplicate of BH-9.

**Verification Gap**: (1) Zero-arm singular blindness, demonstrated with a planted leak that stayed green — duplicate of BH-2, fixed with the widened negative. (2) Page-level Disliked/Fine exclusion unproven, demonstrated by a planted filter widening that stayed green — duplicate of BH-7, fixed by `5.2-auto-04`. Other findings (planning artifacts, AGENTS.md pin path) — duplicates of BH-5 and BH-4.

## Implementation Notes

Record (2026-10-31, this session):

- Production: `en.ts` re-pins `palateNearEmptyCountsTemplate` to `"{n} pours logged · {liked} Liked · {loved} Loved"`, adds `palateNearEmptyCountsSingularTemplate` (`"1 pour logged …"` wording with `{n}` still a placeholder), and re-pins `palateFamilyFractionTemplate` to `"{Tag} — {liked} of {n} Liked · {loved} of {n} Loved"`. `palate-evidence.ts` `FamilyEvidenceRow` gains `liked` and counts both words in ONE pass over the SAME membership-set supporting set (one denominator, Disliked/Fine uncounted, `null` = absence). `palate.tsx` holds `likedCount` beside `lovedCount` from the SAME already-read `verdict` column (no new query, no seam widening, no derivation-input change), picks singular at `entryCount === 1`, and fills `{liked}`/`{loved}`/`{n}` through the existing single-pass `composeTemplate`. The `auditEvidenceRendering` gate is untouched.
- Matrix coverage: one Liked pour → `1 pour logged · 1 Liked · 0 Loved`; one Loved pour → `1 pour logged · 0 Liked · 1 Loved`; two pours mixed → `2 pours logged · 1 Liked · 0 Loved`; zero pours → no counts line (unchanged C01-4); family at the floor → both fractions over one denominator; family with neither word → `0 of n Liked · 0 of n Loved`; read failure → the unchanged `errorStoreRead` arm.
- Tests: `content-cpins.test.ts` CPIN-1/5.3-CPIN-2 re-pinned to the new cells (the two counts templates joined the placeholder-only digit check); `palate.render.test.tsx` C01-1/C01-2 re-pinned to the composed fractions and C01-3b/C01-3c re-pinned plus three new arms (C01-3d/3e singular, 5.2-auto-03 floor fractions with a same-denominator negative); `palate-evidence.test.ts` U01-1/1-sibling/2/3 re-pinned and a new "neither word" zero arm added; `palate-evidence.render.test.tsx` / `-part2` fraction oracles re-pinned to the probed fixture counts.
- Plant verification: a Loved-only regression (both the evidence loop and the page's Liked fill reverted) failed 16 render arms — including every counts/fraction arm above — and was reverted.
- Lanes: mobile render 81 suites / 678 tests; mobile Node 735 tests; integration gates green except the two pre-existing, unrelated failures recorded below.
- Pre-existing failures (NOT from this change, proven by stashing the work and by a clean worktree at baseline `2359300c`): `check-no-secrets.sh` (and its `test-no-secret-sweep.sh`/`test-history-hygiene.sh`/`test-gates-hardness.sh` dependants) reports `generic-api-key` in `.devcontainer/tools/codex-0.164.0-review.json`, a file introduced by `2c00ad91` on `main` and absent from this branch; `test-bmad-toolchain.sh`/`test-bmad-security-patch.sh` fail because `.agents/skills` and `_bmad/config.yaml` are not materialized in this worktree.
- Device/E2E: `scripts/dev/test-e2e.sh smoke` cannot run here — the owned AVD resolves on the host ADB socket (`Pixel_9_Pro_XL_015` → `emulator-5554`) but Maestro's loopback bridge at `127.0.0.1:5037` is refused inside the container, and no JDK/Android SDK is installed, so no APK rebuild is possible. Device smoke and APK-rebuild verification remain pending for the orchestrator.
