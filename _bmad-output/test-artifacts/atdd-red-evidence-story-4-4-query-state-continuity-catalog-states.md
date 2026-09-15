# Story 4.4 ATDD RED evidence — summary

**Date:** 2026-09-15 · **Worktree:** `agent-4-4-query-state-continuity-20260915` · **Pre-scaffold HEAD:** `1f2b5fa5bae8ef4af56991127bec6e6fb604c415`
**Machine receipt:** `atdd-red-evidence-story-4-4-query-state-continuity-catalog-states.json` · **Full checklist:** `atdd-checklist-4-4-query-state-continuity-catalog-states.md`

## What was created (scaffolds only — zero production changes)

- `apps/mobile/app/(tabs)/catalog.render.test.tsx` — new "Story 4.4 query-state continuity & catalog states acceptance" describe, 12 tests: **5 behavioral REDs** (C01 round-trip restoration incl. offset 137 non-animated after commit, C03 no-results + clear-all, C04 empty-catalog container + dominance + deep link, C05 read-error QuietError + single-re-read retry, C07b new `onScroll` listener) + **7 green guards** (C02+U03 remount/no-persistence fold, C03b ＋ chrome in all non-populated states, C06 negative census, C07a inherited stability, C08 harness/trial precondition, U01 precedence negative-control matrix, U02 suppression negatives).
- `apps/mobile/src/data/catalog-read.atdd.test.ts` — new 4.4 describe, 2 tests: I01 (real-SQLite fault injection: rejection propagates, identity domain-owned/consumed never re-declared, census + SELECT unchanged) and G01 (consumed frozen pair + existing copy cells byte-exact; no hard-coded 4.4 copy in the page). Both green guards.

## Execution (wrappers only; positive authoritative totals)

| Wrapper | Result | Totals |
|---|---|---|
| `scripts/dev/test-unit.sh --filter=mobile` | exit 0 | 339 tests / 30 suites / 339 pass / 0 fail (337 baseline + I01 + G01) |
| `scripts/dev/test-unit.sh --render --filter=mobile` | exit 1 (expected) | 332 tests / 31 suites / **327 pass / 5 fail** — the 5 named REDs only, 1 failed suite, 13 s |

RED reasons (all behavioral absence, none import/compile/skip/zero-work): offset restore never fires (C01); "No matches — …" text absent (C03); "Nothing here yet" absent (C04); "Couldn't load your record." absent (C05); `onScroll` is `undefined` (C07b).

First run note: nine one-off 15 s timeouts in unrelated suites (sandbox CPU quota) + one scaffold-oracle defect in the C02+U03 guard (helper read `view` before assignment). Immediate re-run with identical scaffolds: exactly the 5 named REDs, zero timeouts; corrections applied in the same pass (4.3 sibling precedent class).

## Timing decision recorded

`4.4-C09` (`cta-button.render.test.tsx`) is deliberately NOT created here — it cannot behaviorally fail before the component exists; it ships alongside DEV Task 3 per the brief, with C04's behavioral absence as AC3's pre-implementation RED gate. `4.4-B01` native round trip/relaunch stays L4-pending/no-claim; native AT, representative ARM, and RQ-4.1 untouched.

## Gates

`check-externalized-strings` / `check-skeleton-shape` / `check-import-boundaries` / `check-purity` all PASS; Biome 0 errors on both touched files.
