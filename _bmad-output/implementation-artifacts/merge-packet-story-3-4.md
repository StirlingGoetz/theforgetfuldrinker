# Merge-Evidence Packet — Story 3.4

## Terminal outcome

- Story: `3-4-adaptive-origin-selection`; lifecycle `done`.
- PR: [#386](https://github.com/StirlingGoetz/theforgetfuldrinker/pull/386); merged at `2026-09-05T05:04Z` using GitHub rebase semantics (rebase-and-merge, house default; no force).
- Merge-candidate (PR head / local branch / `origin/agent/E3-S4`): `6912488d84623e0b42f13db828506bbeabc7724b`; pre-merge base: `4dae90d1094bbf0162268fbaf2b3e8ab4063591b` (both guard values verified byte-identical before merge; drift refusal check PASS — headRefOid equal, state OPEN, MERGEABLE; origin/main re-fetched equal to the recorded base).
- Merged `main`: `d00469020a7b4054c4dc78fb75f6429fb303cbcb` before lifecycle bookkeeping (rebased tip; GitHub `mergeCommit` identical; local `git pull --ff-only` fast-forwarded main to exactly this SHA).
- Remote story branch deleted after the merge (`git push origin --delete agent/E3-S4` — not auto-deleted by GitHub); local branch removed with the story worktree.

## Release ruling and review disposition

- Ruling: `ACCEPT` with verdict class `CONCERNS-with-named-preconditions` (ruling 1 of 3, step 12.4); zero do-not-merge rulings; merge explicitly authorized by the founder.
- Named preconditions of record: (1) Dependencies (pnpm audit + OSV) red = external `@xmldom/xmldom` advisory `GHSA-6gmq-8vp8-gcm6`, founder-owned F-V2 class, NOT story-introduced (the story diff touches zero dependency files), remediation founder-owned outside the loop; (2) merge explicitly authorized by the founder.
- Traceability verdict: **PASS** (`traceability-story-3-4.md`) — P0 8/8, P1 7/7, 16 executions; risks R-3.4-01..09 closed; WAIVED: none.
- Review-packet disposition — wave 1 (1 MEDIUM mandatory, closed in ONE wave at `2425b89`, recorded at `6912488`): O-1 = TQ-3.4-001 ≡ TRC-3.4-01 (COMP-006 free-kind `other` render arm added as a second equal-named `3.4-COMP-006` execution; test-only, no production code). Final scan clean on 4/4 reviewers (final-test-quality, final-code-acceptance, final-traceability, final-a11y) at candidate `6912488d…`.
- Carried advisories (non-blocking, dispositioned): CR-3.4-01-ADV (3.1-COMP-011 title vs extended census — pinning arm names stays byte-stable), A11Y-3.4-01 (paired announcements truncation platform-owned), A11Y-3.4-02 (silent pre-selection seeding discoverability, frozen copy control), FCR-3.4-01-ADV (final-scan: unreachable prototype-lookup edge, fix-not-recommended).

## Per-check CI table — exact candidate SHA `6912488…`

| Check (workflow / job) | Run | Result |
|---|---|---|
| CI — Quality (lint, typecheck, test, build) | `33942747147` | success |
| CI — Install (frozen lockfile) | `33942747147` | success |
| CI — Hygiene gates + network ban + no-secret sweep | `33942747147` | success |
| CI — Semgrep CE SAST | `33942747147` | success |
| CI — Dependencies (pnpm audit + OSV-Scanner) | `33942747147` | **failure — EXPLICITLY ATTRIBUTED to external advisory GHSA-6gmq-8vp8-gcm6 (`@xmldom/xmldom`, via `expo`→`xcode`→`plist` chain; `pnpm audit` step names the package and patch floor ≥0.9.12)** |
| Mobile Preview — Preview build proof | `33942747166` | success |
| CodeQL | — | skipped — NAMED Free-tier GHAS-gated gate |
| Dependency Review | — | skipped — NAMED Free-tier GHAS-gated gate |

4 success on the CI workflow · 1 named Dependencies failure · 1 Mobile Preview success · 2 NAMED GHAS-gated skips. Post-merge scratch-PR probe (integration lane, run `33946317030`): identical job matrix, only Dependencies red naming the identical `@xmldom/xmldom` moderate advisory; Mobile Preview `33946317018` success.

## Acceptance mapping

- AC → evidence map: `_bmad-output/test-artifacts/traceability/traceability-story-3-4.md` + the story record `_bmad-output/implementation-artifacts/3-4-adaptive-origin-selection.md` (Completion Notes / File List).
- AC1: adaptive origin selection — 3.4-COMP-001 (type-keyed inventory swaps scotch/rum/japanese from the artifact-derived corpus), 3.4-COMP-002/007 (pinned preselections irish→Ireland, japanese→Japan, canadian→Canada as real selected chips, 44pt target, no internal IDs), 3.4-COMP-003 (tap-to-change + re-tap deselect), 3.4-COMP-004 (visible re-key clear + frozen announcement once per transition, additive to the reset enumeration incl. deselect arm), 3.4-COMP-005 (no-fire gating: chip taps / no-clear re-keys / render re-entries), 3.4-COMP-006 ×2 equal-named executions (both free kinds: enabled row, zero chips, no TextInput, not dimmed), 3.4-INT-001 (hermetic zero-connectivity composed route), 3.4-UNIT-001/002 (exact PRESELECT_MAP pairs; corpus membership), 3.4-INT-002/003 (verbatim frozen copy key, static network/Drizzle/IO bans) — verdict FULL.

## Candidate and post-merge validation

- Candidate head `6912488…` receipts (step-10 wave + final-trace session): node lane `260/260` (15 suites), render lane `22/22` suites · `163/163` tests, strings gate PASS (45 files scanned, 46 keyed references), lint+typecheck `13/13`; finalize full battery on the exact candidate bytes: lint/typecheck/build `19/19` (`--force`), unit `327/327` (`--force`), render `22/22` · `163/163`.
- Post-merge item-5 gate run on merged main `d004690…` (this closeout, frozen lockfile untouched — `pnpm install --frozen-lockfile` already-up-to-date):
  - lint/typecheck/build: `pnpm exec turbo run lint typecheck build --force` → **19/19 tasks successful, 0 cached**.
  - unit: `scripts/dev/test-unit.sh --force` → PASS, **Spec Tests 327/327, 0 failed**.
  - render: `scripts/dev/test-unit.sh --render --filter=mobile` → PASS, **Jest 22/22 suites, 163/163 tests** (positive authoritative totals; cached turbo task with intact counters).
  - integration: `scripts/dev/test-integration.sh` → **12/12 gate scripts PASS** + `test-adb-connectivity.sh` + `test-bmad-toolchain.sh` + cold-start/taxonomy harnesses PASS (16/17 arms); halted RED only at `test-ci-behavior.sh` clean scratch-PR baseline: scratch CI run `33946317030` failed **only** the Dependencies (pnpm audit + OSV-Scanner) job, log naming the identical `@xmldom/xmldom` GHSA-6gmq-8vp8-gcm6 (moderate, patched ≥0.9.12; Install/Quality/Hygiene/Semgrep all success); scratch Mobile Preview `33946317018` success; planted cases not executed because the clean baseline cannot prove green while the advisory is red (standing behavior, `do not fix, do not loop` recorded); scratch branch cleaned on exit. Founder-owned F-V2 class, not story-introduced — exactly the named precondition of record.
- E2E: not applicable — hermetic no-device story (test-design D-02; the same layering that carried 3.2/3.3 to PASS). L1 static no-network/import bans + L2 hermetic composed-route exercise carry the offline/a11y claims. No device evidence claimed.

## Deviations and retained boundary

- External `@xmldom/xmldom` advisory `GHSA-6gmq-8vp8-gcm6` is the single red across candidate CI, the local integration probe, and every prior epic-3 observation point; attribution identical at all points; founder-owned per the standing F-V2 ledger (patched `@xmldom/xmldom` ≥0.9.12 not yet landed upstream of the frozen lockfile; not in scope for any story).
- CodeQL + Dependency Review remain GHAS-gated skipped (Free tier) — named skips, not silent.
- The retained x86_64 cold-start result remains diagnostic/`PENDING` with no compliance claim; it does not block unrelated Story 3.4 completion. Publishing remains fail-closed until machine-produced evidence on an explicitly representative ARM target is strictly below `2,000 ms`.

## Lifecycle and preservation

- `sprint-status.yaml`: Story 3.4 `review → done`; Epic 3 remains `in-progress` (Stories 3.5–3.9 backlog); `last_updated` advanced to `2026-09-05T05:15Z`; one GATE NOTE block appended in house style.
- `action_items` remained byte-for-byte unchanged (verified by section-range SHA-256 equality between pre- and post-edit file).
- Story spec `Status:` advanced `review → done`; Rulings Ledger extended with the 12.4 ruling + 12.5 merge record (single Completion Notes / single File List preserved).
- Review/test artifact pointers: `_bmad-output/test-artifacts/test-design/test-design-story-3-4.md`, `atdd-checklist-3-4-adaptive-origin-selection.md`, `automation-expansion-story-3-4.md`, `traceability/traceability-story-3-4.md`; loop records at `/workspace/.worktrees/loop-control/E3-S4/` (review-packet.md, loop-state.yaml, loop-events.ndjson) — loop-control retained and finalized.
- Carried conditions of record: F-V2 (`@xmldom/xmldom` GHSA-6gmq-8vp8-gcm6) remediation founder-owned; ARM cold-start publish gate pending (fail-closed); merge authorized by the founder.
- DOX closeout leaves `AGENTS.md` unchanged: these edits record a completed lifecycle and terminal evidence; they introduce no new ownership boundary, workflow, required input/output, permission, or durable operating contract.
