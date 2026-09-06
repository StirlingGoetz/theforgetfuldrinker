# Merge-evidence packet — Story 3.8 Draft Continuity & Discard (PR #533)

## Candidate
- PR: https://github.com/StirlingGoetz/theforgetfuldrinker/pull/533 (base main, head agent/3-8-draft-continuity-discard-20260906)
- Merge-candidate SHA: 78f6d27 (full: see loop-state frozen_head; rebase vs main 99695453e256c918f34589b4619ca110e59c6702 = no-op, main unchanged since review base)
- reviewed_base_sha 99695453 = current origin/main; reviewed_head_sha 78f6d27 = candidate HEAD; review reuse conditions hold (base equal, head equal, spec/risk hashes stable post-wave-1 revalidation)

## Terminal CI (exact-SHA Actions REST; GraphQL rollup denied by PAT — recorded limitation, observer-equivalent per standing merge-observation rule)
- CI run 34065067720 (pull_request, SHA 78f6d27): Install (frozen lockfile) success; Quality (lint, typecheck, test, build) success; Hygiene gates + network ban + no-secret sweep success; Semgrep CE SAST success; Dependencies (pnpm audit + OSV-Scanner) success
- Mobile Preview run 34065067738: Preview build proof success
- CodeQL run 34065067821: skipped — GHAS-gated inactive (tracked workflow condition + Free private tier capability evidence, standing precedent)
- Dependency Review run 34065067808: skipped — same GHAS-gated inactive basis
- Expected set derived from tracked .github/workflows at candidate: CI 5 jobs + Mobile Preview 1 + 2 GHAS-gated skips; observed == expected; no missing/pending/failed/unknown

## AC → evidence mapping
- AC1 persist-on-every-interaction (≤500 ms debounce, boundary flushes): freeze suites draft-payload.atdd.test.ts U01–U06, debounce pins (2.3, preserved), render persist arms C01–C03; wave-1 addition R2 (restored+new fields captured); node 300/300
- AC2 silent byte-for-byte resume: C01 restore arms (no preselection/cascade/announcements), expansion derivation, race gate (restore-vs-early-input), R1 pure-restore zero-rewrite; relaunch composition R1–R4
- AC3 discard affordance + frozen confirmation: C04/C05 arms (frozen copy byte-exact "Discard entry" / "Discard this entry?" / Keep safe / Discard destructive; x + Android back + iOS swipe-pop disabled), R3 seeded dirty exit confirmation
- AC4 draft lifecycle ownership: U07–U09 delete builder/discard seam ordering/suppression, I01–I02 real migrated SQLite through real single-writer queue, R1 cross-mount re-arm regression (single booted runtime), draft-discard-behavior session-scoped arms

## Review disposition (wave 1/10, consolidated)
- Findings: CR-3.8-01 HIGH (post-discard singleton suppression permanently killed persistence for later sessions in one boot) — FIXED, session-scoped via beginDraftSession re-arm + delivered-payload tracking clear; red-proving recorded (R1/R5 failed per packet checks with behavior reverted, then green)
- TQ-1 MEDIUM (restored-draft composition untested) — FIXED (R1–R4)
- TQ-2 LOW evidence-trustworthiness (pre-boot rejection exit arm under-asserted) — FIXED (I01 +positive exit)
- CR-3.8-02 LOW latent race (suggestion-row select bypassed markTouched) — advisory, hardened opportunistically (routes through touched-marking handler)
- Revalidation after wave 1: code/acceptance clean (all closed, no new defects), test-quality clean (closures verified), migration-data clean (no-resurrection + session suppression invariants verified at file:line), trace PASS (node 300/300, render 280/280, ACs 1–4 mapped)
- Process notes: 2 narrow→primary-high escalations (initial test-quality reviewer output disproven/confabulated → escalated, re-review grounded; revalidation narrow run degenerate → escalated, clean). CR-3.8-02 adjudicated advisory (latent-only at HEAD) per loop LOW rule; fix rode the wave trivially without triggering/prolonging it.

## Traceability verdict
- PASS — 21/21 planned tests executed at review; wave-1 delta re-issued PASS at 300/300 node + 280/280 render (29 suites); AC coverage 100%

## Validation receipts
- implementation: _bmad-output/test-artifacts/verification-story-3-8-implementation.md (head 5d5a6ad; node 294/294, render 274/274, 14 quality gates, integration PASS incl. scratch PR CI+Mobile Preview green + planted-drift exact-fail arms)
- automation: _bmad-output/test-artifacts/automation-summary-3-8-draft-continuity-discard.md (head c1fbe5c; +7 behavioral tests; node 299/299, render 276/276)
- remediation wave 1: _bmad-output/test-artifacts/verification-story-3-8-remediation-wave1.md (head 78f6d27; node 300/300, render 29/29 suites 280/280; lint/typecheck 13/13)
- final gate on candidate 78f6d27: turbo lint/typecheck/build 19/19; unit wrapper Spec Tests 378/378; render wrapper 29 suites/280 tests; integration 56/56 PASS == 56-item gate/test inventory; E2E n/a (see deviations)

## Deviations / pending (never waived, never claimed green)
- E2E arm n/a: story contract (AGENTS.md draft continuity section) + test brief exclude device/E2E lanes from wrappers as pending/no-claim; hermetic story validated in-container (precedent 3.2–3.7)
- Device-kill/relaunch (Journey J6 device arm), native assistive-technology evidence, representative ARM release qualification: pending/no-claim, founder-owned obligations outside this story; merge does not authorize publication
- GraphQL checks rollup denied (PAT) → Actions REST exact-SHA observer used (capability-equivalent per standing rule)

## Rulings ledger
- Ruling 1 of 3 pending — release judge decision recorded in loop-state terminal_decision
