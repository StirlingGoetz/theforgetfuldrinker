# Story 6.1 ATDD RED evidence — Node lane (mobile)

- **Wrapper:** `scripts/dev/test-unit.sh --filter=mobile` (Turbo `node --test` via `mobile#test`), exit 1 (the expected RED), run at worktree HEAD `c6afb6e15145c9d3a51dbc8e7df481d634641fb1` + the uncommitted scaffolds (identical bytes committed with this digest).
- **Environment:** node v24.18.0, pnpm 11.15.0, turbo 2.10.12, Linux devcontainer (Project 015 `060-dev-`).
- **Authoritative totals (positive execution):** `Spec Tests: 476 total, 453 passed, 23 failed`; mobile reporter `tests 462 / suites 47 / pass 440 / fail 22`; second anchored reporter (the REGRESSION_GUARDS standalone `content.test.ts` spawn) `tests 14 / pass 13 / fail 1`; Turbo `Tasks: 0 successful, 1 total` (fail-fast RED); skipped 0.

## Named behavioral REDs (20 — zero import/compile/skip/zero-work failures)

1. `6.1-UNIT-001` U01-1…U01-6 (6) — `6.1-U01-n RED: the share decision module (share-decisions.ts) is not implemented` (the caught-dynamic-import loader names each case; 4.2/5.5 loader precedent — never a suite-load failure).
2. `6.1-UNIT-002` U02-1…U02-4 (4) — same named missing-module RED.
3. `6.1-UNIT-003` U03-1…U03-5 (5) — same named missing-module RED.
4. `6.1-I01` I01-1, I01-2, I01-3, I01-5 (4) — `6.1-I01-n RED: the share decision module (share-decisions.ts) is not implemented — the real-shape arms cannot decide through the production seam` (each fires AFTER the real seed/read machinery ran — never a vacuous zero-work).
5. `CPIN-1` (1) — `6.1 CPIN-1 RED: the frozen cell "shareTargetFriend" is absent from the seeded table — DEV Task 5 adds the additive cells (expected byte-exact: "Tell a friend")`.

## Green-protective arms (recorded, never faked into REDs)

- `6.1-I01 I01-4` — real stored unreadable shapes (blank type planted directly; corrupt verdict planted with `PRAGMA ignore_check_constraints` suspended for that one statement; unparseable `logged_at`) read back through the PRODUCTION `readEntryRow` seam and reject the inline 4.7-class readability oracle, with the readable control passing — the read-truth half is module-independent by design (the page-level funnel is C02-3's evidence; the 4.7-I01 green-protective precedent).
- `CPIN-2` — consumed cells byte-exact and the pre-provisioned 6.4 `errorShareCompose`/`errorShareComposeAction` pair stays UNCONSUMED by the share page.

## Sanctioned collateral (recorded; 5.2/5.5 precedent — not a scaffold defect, nothing weakened)

`3.1-INT-011` (+ its parent suite marker `Story 3.1 integration contracts`) fails because REGRESSION_GUARDS spawns `apps/mobile/src/strings/content.test.ts` standalone and asserts a clean exit — the mechanical consequence of the CPIN-1 RED living in a guard-listed file; resolves at implementation when the four additive cells land.

## Protective greens

All pre-existing mobile Node suites stayed green (mobile reporter pass 440 includes schema/migrations/meta/palate-read/palate-states/palate-evidence/catalog/milestone-suggestion suites unchanged).

Raw wrapper output: `node-red.log` (on-disk, gitignored `*.log`); this digest is the committed evidence.
