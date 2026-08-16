# Acceptance Auditor Review — Story 1.2 "Monorepo Skeleton & Hygiene Gates"

- **Reviewer layer:** Acceptance Auditor (adversarial review, loop §3 step 7)
- **Date:** 2026-08-11
- **Scope:** branch `agent/E1-S2`, baseline `c224968`..`e9d728d` (4 commits), worktree `/tmp/worktrees/agent-E1-S2`
- **Sources of truth:** epics.md Story 1.2 section (authoritative AC wording), implementation-loop-manual.md §3/§4/§5-S2, ARCHITECTURE-SPINE.md (AD-2, Monorepo hygiene, Stack, Structural Seed), project-context.md (47 rules)
- **Empirical verification performed:** full `scripts/check-all.sh` re-run (6/6 gates PASS, 19/19 tests PASS incl. AC2 clean-copy frozen install and AC1/AC6 `expo export` android+ios bundle proof); independent turbo cache proof (`pnpm typecheck` ×2 → 6/6 cached FULL TURBO; `pnpm lint` ×2 → 7/7 cached FULL TURBO); commit-order, author-identity, secrets/PII, deletions, and sprint-status transition history audited via git.

---

## AC verdicts (against epics.md authoritative wording)

| AC | Verdict | Evidence |
|---|---|---|
| **AC1** (skeleton shape + pins + docs rationale) | **PROVEN** | `apps/mobile` (Expo 57.0.12 + expo-router 6.0.24, `main: expo-router/entry`, placeholder route) + exactly the 6 packages present; `apps/web`/`convex` absent **and absence is gated** — `check-skeleton-shape.sh` + `test-skeleton-shape.sh` plants both in fixture twins and asserts named failures (re-ran green). Root `package.json`: `typescript: 7.0.2` exact, `engines.node: "24.x"`, `.nvmrc`/`.node-version` = 24.18.0, `packageManager: pnpm@11.15.0` — all five pin arms asserted exactly by the gate. `drizzle-orm@0.45.2` + `drizzle-kit@0.31.10` pinned exact, gate-enforced; rationale recorded in `docs/monorepo.md` substantially verbatim incl. 2026-08-05 founder-delegated decision and the literal revisit trigger ("1.0 GA, evaluated as a 'large dependency upgrade' per-task PR"). |
| **AC2** (frozen lockfile + workspace:*) | **PROVEN** | `test-frozen-lockfile.sh` rebuilds a clean tree (`git ls-files -co` — tree was clean, so equivalent to a clean checkout), runs `pnpm install --frozen-lockfile`, asserts exit 0, byte-identical lockfile hash, and delivered `tsc` bin. Re-ran green this audit. `check-workspace-protocol.sh` verified; fixture with `^1.0.0` internal dep fails naming dep AND spec (re-ran green). "Verified by script" clause: script is wired into `check-all.sh` and passing. |
| **AC3** (circular-dep gate) | **PROVEN** | `cycle-bad` fixture fails naming the full cycle path (`@forgetfuldricher/domain -> @forgetfuldrinker/validation -> ...` deduped by canonical rotation); `cycle-clean` twin passes — "removing the planted cycle returns the gate to green" proven by committed fixture + test, re-ran green. Non-vacuity: gate fails on empty target root (harness `test-gates-hardness.sh`). |
| **AC4** (import boundaries) | **PROVEN** | `boundary-bad` fails naming file + specifier for both the deep `@forgetfuldrinker/domain/src/...` subpath import and the `../../` relative escape; `boundary-clean` (public-entry import) passes; repo passes; `apps/mobile/app/index.tsx` consumes design-tokens via public entry and the ATDD test asserts exactly that. Re-ran green. |
| **AC5** (purity + tsconfig chain + Biome + turbo pipeline) | **PROVEN** *(one recorded interpretation — see AA-4)* | Purity fails naming planted npm/cross-package/escape imports in both `domain` and `validation`; clean twin passes; real packages pure. tsconfig-extends chain gated for every package and app; single root `biome.json` + no nested (fixture proves); no ESLint remnants checked; `turbo.json` has all four tasks with explicit `dependsOn` (`^build` for build) and outputs; caching proven independently by this audit for build/typecheck/lint (FULL TURBO on repeat). |
| **AC6** (scripts/naming + mobile cold-start) | **PARTIAL** | Scripts/naming arm **PROVEN and gated** (uniform `lint/typecheck/test/build`, `config-typescript` lint-only as AC's "where applicable" allows; `@forgetfuldrinker/<dirname>` + unscoped `mobile` enforced by gate + planted fixtures). Cold-start arm: **NOT proven as written** — the AC says "cold-starts its Expo scaffold and renders its placeholder screen"; the proof is a headless proxy (`expo export` android+ios bundle compile, `.hbc` artifacts — re-ran green). Bundle compile does not prove the app boots or the screen renders. The deviation is **honestly recorded in four places** (story Completion Notes, story Testing-standards table, ATDD test header, `docs/monorepo.md`) — recorded, not silently substituted. Runtime render proof deferred to 1.4 Maestro stubs / Epic 2. |

## Loop-contract compliance

| Clause | Verdict | Evidence |
|---|---|---|
| ATDD red BEFORE implementation (§3-3/4) | **COMPLIANT** | Commit order proves it irrefutably: `dd25285` (story spec, step 2) → `8b1f489` (test design + 8 red scaffolds + fixtures, steps 3–4) → `5da6c4c` (implementation, step 5) → `e9d728d` (hardening + test review, step 6). Red evidence recorded in the ATDD checklist committed at `8b1f489`; at that commit no gate implementations existed, so all 8 scaffolds necessarily failed (named-reason rows plausible). |
| Worktree discipline (`agent/E1-S2`, no cross-story edits) | **COMPLIANT** *(one judged exception)* | All work on `agent/E1-S2`. The three Story-1.1 test scripts (`test-repo-config.sh`, `test-git-auth-bridge.sh`, `test-history-hygiene.sh`) were patched — the diff is minimal, additive, and strictly worktree-awareness (`git rev-parse --git-dir` replaces `[ -d .git ]`; `refs/heads/main` existence replaces `HEAD == main`), changing no 1.1 behavior on `main`. This is a **justified exception**, not a violation: the 1.1 regression suite cannot run inside any `agent/` worktree without it, and running that suite is itself loop-mandated evidence. Recorded in Completion Notes. The dev also proactively excluded `.devcontainer`/`.vscode` from Biome to *avoid* cross-story churn — correct instinct. Zero deletions in the whole diff. |
| No per-task PR (§3-10) | **NOT INDEPENDENTLY VERIFIABLE / no contrary evidence** | `gh` is unauthenticated in the audit environment, so the GitHub side could not be checked. Local evidence: no PR-related refs, no push scripts; loop §5 S2 kickoff says "no PR" and the S2 scope was respected (gates as local scripts, no `.github/workflows/`). |
| Secrets/PII rules (§4) | **COMPLIANT** | All 4 commits authored as `StirlingGoetz <StirlingGoetz@users.noreply.github.com>`. Diff scanned: no tokens/keys/credentials; the only email-like strings are upstream npm-registry metadata inside `pnpm-lock.yaml` (a single-letter@domain deprecation notice from package metadata) and package-scope names — not project PII. No example emails in new files. |
| Story file updates | **NON-COMPLIANT (AA-2, AA-3)** | Story spec is thorough and Dev Notes/Completion Notes are largely honest — but Task 8 ("Loop steps 6–10") is checked `[x]` while steps 7–10 have not run: this review (step 7) is happening now, `Senior Developer Review (AI)` and `Traceability` sections are empty, there is no trace matrix, no step-9/10 commit, and status is `review`, not `done`. The second Change-Log row states the full sequence including story completion as accomplished fact. |
| Sprint-status transitions (§1 state machine) | **PARTIAL (AA-3)** | Git history shows `backlog` (c224968) → `ready-for-dev` (dd25285) → `review` (5da6c4c). `in-progress` was never observed — the implementation commit jumped straight to `review`, yet the story File List claims "1-2 ready-for-dev → in-progress → review". Legal sequence per the file's own definition expects the dev-active state to be recorded. |

## Scope verification

- **Nothing beyond the story:** no `apps/web`, no `convex/`, no `.github/workflows/`, no `.devcontainer/` changes, no navigation routes (only `app/_layout.tsx` + placeholder `app/index.tsx`), no data layer (drizzle pinned but not consumed — exactly per Dev Notes; Epic 2 owns consumption), zero file deletions, `package.json.orig` left untouched.
- Diff totals: 125 files, +9084/−339; additions confined to skeleton, gates, tests, fixtures, docs, story artifacts.

## AC6 / AC1 evidence quality notes

- Scripts/naming proof: gate + 4 planted-fixture arms (`missing test script`, unscoped name, missing extends, nested biome.json) — beyond the AC's demand, good.
- Pins gate: covers TS/pnpm/engines/drizzle and both Node version files; `shape-base-good` fixture + 3 tamper variants prove negative paths.
- Mobile cold-start: deviation is honest and the proxy is real (export asserted per-platform bundles, EXPO_OFFLINE honored) — but it is still weaker than the AC verb "renders" (see AA-1).

---

## Findings (zero-tolerance: all must be remediated)

### AA-1 — MEDIUM — AC6 cold-start/render clause unproven as written
- **Clause:** "apps/mobile cold-starts its Expo scaffold and renders its placeholder screen" (epics.md AC6, final And-clause).
- **Gap:** Proof is `expo export` bundle compile only. No boot, no render. Recorded as an agent-side deviation in four places, but no founder/driver sign-off formally accepting the substitution, so the AC clause stands unproven.
- **Required fix:** Take a correct-course/decision record: either (a) driver formally accepts the headless proxy for 1.2 with an explicit, dated acceptance note in the story file that binds Story 1.4/Epic 2 to deliver the runtime render proof, or (b) obtain real render proof (e.g., Maestro stub run) before closing 1.2.

### AA-2 — MEDIUM — Story Task 8 marked complete while loop steps 7–10 have not executed
- **Clause:** loop §3 steps 7–10 (adversarial review → zero-tolerance remediation → traceability → terminal step + sprint-status → hand to integration).
- **Gap:** `Tasks / Subtasks → Task 8: Loop steps 6–10` is `[x]`; the Change Log's second row presents the tail of the loop as done. Observable reality: empty `Senior Developer Review (AI)` and `Traceability` sections, no step-9 trace matrix, no step-10 commit, status `review`.
- **Required fix:** Uncheck/narrow Task 8 to the actually-run step 6, then complete steps 7–10 (including this audit's remediation) before any further completion claims.

### AA-3 — LOW — sprint-status transition claim inaccurate (`in-progress` never recorded)
- **Clause:** loop §1/sprint-status state machine — story statuses track dev activity (`ready-for-dev → in-progress → review`).
- **Gap:** Git history shows `ready-for-dev → review` directly at the implementation commit; the story File List asserts a three-step transition including `in-progress`.
- **Required fix:** Correct the claim in the story file to the observed sequence (or explain the single-step transition), keeping the ledger honest.

### AA-4 — LOW — purity `node:` carve-out self-resolved against literal spine wording
- **Clause:** AC5 "anything outside the package itself" + spine/project-context "`domain`/`validation` never import Expo, React Native, or Node APIs".
- **Gap:** The purity gate permits `node:` builtins (used by `node --test` harness code in `src/*.test.ts`). Defensible as the only workable reading of "plain-Node testable", and honestly documented in three places (Completion Notes, `docs/monorepo.md`, inline comment in `packages/validation/src/index.ts`) — BUT unlike the zod-in-`validation` tension (correctly deferred to Epic 2 via correct-course), this narrowing was self-adopted without a recorded decision entry.
- **Required fix:** Add an explicit recorded narrowing note (same mechanism as the zod deferral — story note + docs) stating precisely: `node:` builtins permitted, AD binding narrowed to "no Expo/RN/npm deps, no cross-package imports", justification = plain-Node testability.

## Verdicts

- **AC verdicts:** AC1 PROVEN · AC2 PROVEN · AC3 PROVEN · AC4 PROVEN · AC5 PROVEN (with AA-4 recorded interpretation) · AC6 PARTIAL (cold-start arm: recorded deviation AA-1).
- **Loop compliance:** COMPLIANT on ATDD-red ordering, worktree discipline (justified 1.1 exception), secrets/PII, scope containment; NON-COMPLIANT on story-file completion honesty (AA-2) and sprint-status ledger accuracy (AA-3); per-task PR absence not verifiable locally, no contrary evidence.
- **Findings by severity:** 2 MEDIUM (AA-1, AA-2), 2 LOW (AA-3, AA-4). Per zero-tolerance, all four require remediation before step 9/10 closes.
