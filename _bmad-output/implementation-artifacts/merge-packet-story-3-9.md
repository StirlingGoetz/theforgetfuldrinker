# Merge-Evidence Packet — Story 3.9 (PR #565)

## Candidate
- Branch: `agent/3-9-verdict-as-save-write-failure-handling-20260907`
- Merge-candidate HEAD: `577947d3b44c7829c283f4fe5bb4712436fab573` (= PR head; = reviewed_head_sha)
- Base: `main` @ `74c3e76206f52838a7aafd8c7dd9fcf0aad61409` (== reviewed_base_sha; main unchanged since review freeze; rebase no-op)
- Story diff hash: `cf1686b4f387efeb341d174dcbe173283723177a6ad55800d5fee4dfa00164d6` (74c3e762..577947d3, 20 files +2276/−24 baseline + remediation delta 69ad12d..577947d3 11 files +600/−58)
- PR: https://github.com/StirlingGoetz/theforgetfuldrinker/pull/565

## Terminal CI (exact-SHA Actions REST observer; GraphQL rollup denied by PAT)
Workflow runs at SHA 577947d, event pull_request (run ids):
- CI `34088227664` completed/success — jobs (all success): Install (frozen lockfile); Quality (lint, typecheck, test, build); Hygiene gates + network ban + no-secret sweep; Dependencies (pnpm audit + OSV-Scanner); Semgrep CE SAST
- Mobile Preview `34088227703` completed/success — Preview build proof
- CodeQL (GHAS-gated) `34088227698` completed/skipped — tracked condition `if: vars.GHAS_ENABLED == 'true'`; capability: Free private tier (GHAS unavailable; founder-verified Epic-1 evidence)
- Dependency Review (GHAS-gated) `34088227653` completed/skipped — same condition/capability
- Inventory: 6 enabled expected jobs → 6/6 appeared, 6/6 success; 2 GHAS-gated skips with condition+capability proof; no missing/pending/failed/unknown.

## Branch protection (standing 2026-09-06 rule)
- `GET /branches/main`: `protected: false`; `protection.enabled: false`; required_status_checks enforcement_level `off`, contexts [], checks []
- `GET /branches/main/protection`: 403 (Free tier — feature nonexistent, Epic-1 founder-verified)
- `GET /rules/rulesets`: 404 (rulesets unsupported for tier/visibility)
- ⇒ enforced protection set empty, proven by the supported observer.

## AC → evidence (trace revalidation PASS 17/17; obligation map)
- AC1 verdict-tap-as-save: U01/U02/U05, C01/C02/C06, I01, G01 — node 317/317, render 297/297
- AC2 atomic draft clear + matrix: U02/U03, I01–I04 (I03 same-runtime cross-mount)
- AC3 selector matrix: C05 (7 arms) + G01
- AC4 reduced-motion: C04 (Animated.spring never constructed; immediate nav) + C01 (constructed exactly once; nav gated on settle)
- AC5 failure handling: U04, C03/C06/C10 (frozen copy byte-exact; announcement exactly once), I02, G01
- AC6 <60s budget: B01 COULD-NOT-MEASURE — named prerequisite: Maestro ADB bridge does not expose Pixel_9_Pro_XL_015 at emulator-5554 (re-proven at finalize: PRECONDITION-MISSING); recorded pending/no-claim per the standing release-evidence rule; never a pass, never blocks unrelated completion

## Review disposition
- Step-8 wave (6 reviewers) → 8 obligation classes (OB-1/OB-2 HIGH; OB-3/OB-4/OB-5 MEDIUM; OB-6/OB-7/OB-8 blocking LOW), 4 advisories, zero dropped citations; packet: `.worktrees/loop-control/<run>/review-packet.md`
- Remediation wave 1/10: complete packet fixed (commit 777a9c3), proving-check red exposed + fixed a real seam defect (discardDraft delivery); receipts SHA-pinned
- Step-11 revalidation (6 fresh owners): all 8 obligations verified closed; 5 new LOW advisories recorded (RQ-1, TRC-R1, RD-11-01, RD-11-02, A11Y-RV1) — none consequence-blocking
- Traceability: PASS 17/17 both passes (TRC-R1 receipt-arithmetic advisory noted, 56→45)

## Validation receipts (candidate HEAD 577947d / code 777a9c3)
- Quality: turbo lint+typecheck+build --force → 19/19 PASS (finalize-quality.log)
- Unit: `scripts/dev/test-unit.sh --force` → Spec Tests 395 total, 395 passed, 0 failed (mobile node 317/317; finalize-unit.log)
- Integration: `scripts/dev/test-integration.sh` → 12 gates + 45 arms PASS, terminal INTEGRATION: PASS (finalize-integration.log; reconciles TRC-R1)
- E2E smoke: PRECONDITION-MISSING (named prerequisite above) — pending/no-claim
- Copy gate + tsc: PASS (remediation + revalidation receipts); prior receipts: verification-story-3-9-implementation.md (a19d1aca), verification-story-3-9-remediation.md (777a9c3), automation-summary (69ad12d)

## Deviations & known items
- B01 device budget: pending/no-claim (named prerequisite; standing rule)
- Native assistive-technology spoken output; on-device morph frame timing; representative ARM cold start: pending/no-claim (merge does not authorize publication)
- C09 unset-type pin lives in the render lane (driver param boundary) — recorded deviation, accepted by revalidation
- TRC-R1 wave-0 receipt arm-count arithmetic slip (advisory, not story-introduced)
- Carried founder-owned items (out of story scope): F-V2 class history, E2-A1 ARM publish gate, E2-A3 clock items

## Rulings ledger
- Ruling 1 (this packet) — pending: ACCEPT / DO-NOT-MERGE
