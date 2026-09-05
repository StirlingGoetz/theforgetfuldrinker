# Merge-Evidence Packet — Story 3.3

## Terminal outcome

- Story: `3-3-expression-capture-with-own-catalog-autocomplete`; lifecycle `done`.
- PR: [#382](https://github.com/StirlingGoetz/theforgetfuldrinker/pull/382); merged at `2026-09-05T02:09Z` using GitHub rebase semantics (rebase-and-merge, house default; no force).
- Merge-candidate (PR head / local branch / `origin/agent/E3-S3`): `e6c061595334a3395cf855deccd80fef9d3ec23d`; pre-merge base: `01bb58fde25b4c61056212fe6cd26a81b40116fa` (both guard values verified byte-identical before merge; drift refusal check PASS — headRefOid equal, state OPEN, MERGEABLE).
- Merged `main`: `649e1ea9540741f2f35f35148c101b5dbd279f33` before lifecycle bookkeeping (rebased tip; GitHub `mergeCommit` identical; all 5 PR commits patch-equivalent on main per `git cherry`).
- Remote story branch deleted after the merge (`git push origin --delete agent/E3-S3` — not auto-deleted by GitHub); local branch removed with the story worktree.

## Release ruling and review disposition

- Ruling: `ACCEPT` with verdict class `CONCERNS-with-named-preconditions` (step 12.5); zero do-not-merge rulings; merge explicitly authorized by the founder.
- Traceability verdict: **PASS** (`traceability-story-3-3.md`, front-matter gate PASS) — P0 10/10, P1 7/7, design-scenario map 15/15 + 2 documented nets, wave-1 arms A11Y-001/002 included, risks R-3.3-01..09 all CLOSED on executed evidence, WAIVED: none.
- Review-packet disposition — wave 1 (4 mandatory, all remediated in ONE wave at `dc25efb` and revalidated clean at step 11 + final-trace force-rerun at `75596a0`): F1 = R-3.3-CR-01 ≡ A11Y-3.3-03 (reset announcement enumerates bottling), A11Y-3.3-01 (null→first-type content-destroy reset announces), A11Y-3.3-02 (suggestion-row first-appearance announcement), A11Y-3.3-04 (44pt both-axes tap floor).
- Final wave: TRC-3.3-01 (MEDIUM) closed record-only by `_bmad-output/test-artifacts/traceability/traceability-story-3-3.md` (zero code, zero gate invalidation). Recorded advisories (non-blocking): wave-1 TRV-3.3-01 (discharged by 3.3-A11Y-002), R-3.3-CR-02, R-3.3-CR-03, TR-3.3-01; final-wave F-12.2-01 (settlement note adopted — per-materialization announcement semantics), TR-3.3-FINAL-01 (P0/P1 tag over-gating, epic-level hygiene), TRC-3.3-02 (stale intermediates), TRC-3.3-03 (React `act()` warning, diagnostics-only).

## Per-check CI table — exact candidate SHA `e6c0615…`

| Check (workflow / job) | Run | Result |
|---|---|---|
| CI — Quality (lint, typecheck, test, build) | `33936955246` | success |
| CI — Install (frozen lockfile) | `33936955246` | success |
| CI — Hygiene gates + network ban + no-secret sweep | `33936955246` | success |
| CI — Semgrep CE SAST | `33936955246` | success |
| CI — Dependencies (pnpm audit + OSV-Scanner) | `33936955246` | **failure — EXPLICITLY ATTRIBUTED to external advisory GHSA-6gmq-8vp8-gcm6 (`@xmldom/xmldom`, via `plist`/`@expo/plist` chains; `pnpm audit` step names the GHSA)** |
| Mobile Preview — Preview build proof | `33936955266` | success |
| CodeQL | `33936955258` | skipped — NAMED Free-tier GHAS-gated gate |
| Dependency Review | `33936955253` | skipped — NAMED Free-tier GHAS-gated gate |

6 success · 1 named Dependencies failure · 2 NAMED GHAS-gated skips. Merged-main CI `33938251102` at `649e1ea…`: identical job matrix, only Dependencies red, 2 log hits naming the identical `GHSA-6gmq-8vp8-gcm6`.

## Acceptance mapping

- AC → evidence map: `_bmad-output/test-artifacts/traceability/traceability-story-3-3.md` (per-clause AC1 mapping, force-rerun receipts) + the story record `_bmad-output/implementation-artifacts/3-3-expression-capture-with-own-catalog-autocomplete.md` (Completion Notes / File List).
- AC1: own-catalog autocomplete — 3.3-UNIT-001/002/002b (distinct/first-seen/read-only seam; empty table; rejected seam → empty set), 3.3-COMP-001..007 (own-only token-prefix narrowing with bundled-census absence arms, empty-catalog unmount, Return/dismiss retention, 79/80/81 boundary, one-transition cascade reset + enumeration announcement, no-match hidden + retained, a11y roles/labels/44pt both-axes), 3.3-INT-001 (hermetic zero-connectivity composed route), 3.3-INT-002/002b/004 (extraction + static bans), 3.3-A11Y-001/002 (wave-1 SR arms) — verdict FULL on every clause.

## Candidate and post-merge validation

- Candidate head `e6c0615…` receipts (force-rerun at `75596a0`, final-trace session): node lane `255/255` (13 suites), render lane `21/21` suites · `153/153` tests, strings gate `45/45` keyed references (45 files), lint+typecheck `13/13`.
- Post-merge item-5 gate run locally on merged main `649e1ea…` (this closeout): lint/typecheck/build `19/19` turbo tasks (`--force`); unit `322/322`; integration wrapper `12/12` gates PASS + `test-adb-connectivity.sh` PASS (explicit serial `emulator-5554`, shared bridge untouched) + bmad-toolchain/cold-start/taxonomy harnesses PASS — red ONLY at the `test-ci-behavior.sh` clean-probe baseline whose scratch-PR Dependencies job failed `pnpm audit` naming the identical `GHSA-6gmq-8vp8-gcm6` (GitHub run `33938337357`; Mobile Preview `33938337391` success) — founder-owned F-V2 class, not story-introduced, exactly the named deviation of record; planted cases not executed because the clean baseline cannot prove green while the advisory is red (standing behavior, `do not fix, do not loop` recorded).
- E2E smoke: not applicable — hermetic no-device story (test design E2E=0); L1 static no-network/import bans + L2 hermetic composed-route exercise carry the offline/a11y claims per the epic-3 layered ruling (same layering that carried 3.1/3.2 to PASS). No device evidence claimed.

## Deviations and retained boundary

- External `@xmldom/xmldom` advisory `GHSA-6gmq-8vp8-gcm6` is the single red across candidate CI, merged-main CI, and the local integration probe; attribution identical at all three observation points; founder-owned per the standing F-V2 ledger (remediation founder-owned; patched `@xmldom/xmldom` ≥0.9.12 / ≥0.8.15 not yet landed upstream of the lockfile).
- CodeQL + Dependency Review remain GHAS-gated skipped (Free tier) — named skips, not silent.
- The retained x86_64 cold-start result remains diagnostic/`PENDING` with no compliance claim; it does not block unrelated Story 3.3 completion. Publishing remains fail-closed until machine-produced evidence on an explicitly representative ARM target is strictly below `2,000 ms`.

## Lifecycle and preservation

- `sprint-status.yaml`: Story 3.3 `ready-for-dev → done`; Epic 3 remains `in-progress` (Stories 3.4–3.9 not done); `last_updated` advanced to `2026-09-05T02:15Z`; one GATE NOTE block appended in house style.
- `action_items` remained byte-for-byte unchanged; SHA-256 of the full section: `2739ca035d0ba66e2f33eec8a7aea2983d6f71961f44d1f5a21772d18098c13a` (identical to the Story 3.2 packet record).
- Story spec `Status:` advanced `review → done`; loop-state ledger extended with the 12.5 ruling + 12.6 merge record (single Completion Notes / single File List preserved).
- Review/test artifact pointers: `_bmad-output/test-artifacts/test-design/test-design-story-3-3.md`, `atdd-checklist-3-3-expression-capture-with-own-catalog-autocomplete.md`, `automation-expansion-story-3-3.md`, `traceability/traceability-story-3-3.md`; loop records at `/workspace/.worktrees/loop-control/E3-S3/` (review-packet.md, loop-state.yaml, loop-events.ndjson).
- Carried conditions of record: F-V2 (`@xmldom/xmldom` GHSA-6gmq-8vp8-gcm6) remediation founder-owned; ARM cold-start publish gate pending (fail-closed); merge authorized by the founder.
- DOX closeout leaves `AGENTS.md` unchanged: these edits record a completed lifecycle and terminal evidence; they introduce no new ownership boundary, workflow, required input/output, permission, or durable operating contract.
