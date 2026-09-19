# Story 5.5 Automation Expansion — One-Time Milestone Suggestion

Phase: step-7 AUTOMATION EXPANSION (single initial pass) · skill: bmad-testarch-automate · route primary-high (requested = resolved model `synthetic/hf:zai-org/GLM-5.3-Flash`, effort null, executor opencode; provider usage/turn metrics: null)
Worktree: `/workspace/.worktrees/agent-5-5-one-time-milestone-suggestion-20260919` · branch `agent/5-5-one-time-milestone-suggestion-20260919` · HEAD before `d1389d29966150c4542be7562c3ddf1decf2e12f` (verified, clean; story Status `review`)
Inputs: story spec + test brief (`test-design-story-5-5-one-time-milestone-suggestion.md`, 30 planned cases) + implementation verification (`verification-story-5-5-implementation.md`) + the implemented surface.

## Gap analysis (planned vs existing)

| Family | Planned | Existing | Verdict |
|---|---|---|---|
| U01 ×5 | 5.5-UNIT-001 U01-1…5 | `milestone-suggestion.atdd.test.ts` — all five active and substantive (eligibility incl. all five non-Full arms; precedence matrix; exactly-once write; fail-closed; purity) | complete |
| U02 ×8 | 5.5-UNIT-002 U02-1…8 | `milestone-suggestion-sqlite.atdd.test.ts` — all eight over real migrated SQLite (read-after-write + zero-write eligibility open; fresh-module-instance re-open; restore travel BOTH directions; suppression S0+S1; read-failure; write-failure; double-dismiss) | complete |
| C01 ×7 | 5.5-COMP-001 C01-1…7 | `palate.render.test.tsx` 5.5 describe — all seven (+ planted matcher probe) | complete |
| CPIN ×2 | CPIN-1/CPIN-2 | `strings/content.test.ts` | complete |
| GATE ×4 | GATE-1…4 | gate selftest (`checked=8`), five `--plant` arms, main scan; GATE-4 = sibling-gate rerun obligation (integration lane, orchestrator's) | complete |
| RG ×4 | obligations | RG-1/2/3 = wrapper reruns (both lanes byte-green this pass); RG-4 = GAP (below) | 1 gap |

Transition table: 11/11 rows mapped; row 10's planned proof was Node-only (U02-7), leaving the page-level user-visible half unproven (gap below). AC-clause audit: deep link (C01-3 + `S3-settings-door` three-site guard), suppression precedence (U01-2/U02-5/C01-2), restore travel both directions (U02-3/U02-4), read-failure never invents (U01-4/U02-6/C01-5) — all proven. Write-failure holds visible: module+DB proven (U02-7), PAGE-level optimistic-hide revert unproven — genuine gap. Schema key-name pin (Task 4/RG-4): `schema.test.ts` A2 asserted only the "Record-owned"/"Device-local" phrases, not the two key NAMES that 7.2/7.5 rely on — genuine gap. No other gaps; no duplicates manufactured.

## Changes (minimal, additive, in the correct lanes)

1. `apps/mobile/app/(tabs)/palate.render.test.tsx` — NEW `5.5-COMP-001 C01-8 [P1]` (row 10 page half; U02-7 companion): plants a rejecting meta `set` AFTER the eligibility-only open, presses the banner host, pins the synchronous optimistic hide, the rejection's revert while the epoch is current (banner visible again), the flag staying ABSENT (`map` never gains the key; exactly one attempted write with the pinned key/value), and no auto-retry (NFR-2). Explicit in-test reason recorded; never a silent extension.
2. `apps/mobile/src/data/schema.test.ts` — A2-schema EXTENDED (explicit in-test reason): both key names pinned INSIDE their ownership class by source order (`milestone_backup_suggestion_dismissed` within the record-owned half; `backup_auto_configured` within the device-local half) — each name occurs exactly once in `schema.ts`.

No production-code changes; no duplicates; no weakening of any 5.1–5.4 pin (both lanes byte-green with +1 test only).

## Executed commands and authoritative totals (fresh, 0 cached, positive)

- `scripts/dev/test-unit.sh --render --filter=mobile` → exit 0; **Test Suites: 34 passed, 34 total; Tests: 486 passed, 485→486 (+1 = C01-8)**; Turbo 1 successful, 0 cached.
- `scripts/dev/test-unit.sh --filter=mobile --force` → exit 0; **Spec Tests: 441 total, 441 passed, 0 failed**; reporter `tests 441 / suites 43 / pass 441 / fail 0 / skipped 0`; Turbo 1 successful, 0 cached.
- `bash scripts/gates/check-zero-nag-prompts.sh --selftest` → exit 0, `checked=8` PASS.
- `--plant review|badge|timer|copy|drop-sanctioned` → all five exit 1 with named `VIOLATION:`s naming the planted offender (`settings.tsx` review API; `catalog.tsx` badge counter; `entry/[id].tsx` delayed timer; `en.ts` solicitation cell; drop-sanctioned's removed sanctioned binding) and never the sanctioned surface.
- Main scan → exit 0 PASS: `scanned 65 source files … registry 3 entries (sanctioned prompts 1, declared non-prompts 2, honored hits 2, unexplained hits 0)`.
- (An intermediate node run was Turbo-cache-replayed; replaced by the `--force` fresh run above for the recorded log.)

## Evidence

- Logs: `/workspace/.git/implementation-loop-015/evidence/story-5-5-automate-{node,render}.log`, `story-5-5-automate-gate-main.log`, `story-5-5-automate-gate-plant-{review,badge,timer,copy,drop-sanctioned}.log`.

## DOX pass

Changed paths (`apps/mobile/src/data/schema.test.ts`, `apps/mobile/app/(tabs)/palate.render.test.tsx`) sit under the root AGENTS.md scope (no child AGENTS.md for `apps/mobile/`); the root 5.5 contract clause already documents both pinned behaviors (write-failure revert; schema key-name pin) — tests pin existing contracts, zero contract change, docs intentionally unchanged.
