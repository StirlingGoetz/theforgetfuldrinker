# Story 7.1 ATDD RED evidence — Node lane (mobile)

- **Wrapper:** `scripts/dev/test-unit.sh --filter=mobile` (Turbo `node --test` via `mobile#test`), exit 1 (the expected RED), run at worktree HEAD `cb6fe2dccbdf9a135e6fadf338dbd17c802ba30b` + the uncommitted scaffolds (identical bytes committed with this digest). Digest caps widened for evidence capture via the wrapper's own env knobs (`MAX_NAME_LINES=80 MAX_DIFF_LINES=100`; the trace tail stays at the protocol default 35 lines); raw wrapper output kept on disk as `node-red.log` (gitignored `*.log`) — this digest is the committed evidence.
- **Environment:** node v24.18.0, pnpm 11.15.0, turbo 2.10.12, Linux devcontainer `forgetfuldrinker-dev` (WSL2 kernel 6.18.33.2-microsoft-standard-WSL2).
- **Authoritative totals (positive execution):** `Spec Tests: 496 total, 480 passed, 16 failed`; mobile reporter `tests 496 / pass 480 / fail 16`; Turbo `Tasks: 0 successful, 1 total` (fail-fast RED); skipped/zero-work none — every planned family executed and failed behaviorally.

## Named behavioral REDs (16 — zero import/compile/skip/zero-work failures)

Every case fails through the scaffold's `plannedCall` wrapper: the planned contract assertion fires with the deliberate fail-closed stub marker as the received value — `NOT-IMPLEMENTED (Story 7.1 ATDD scaffold): <seam> — Story 7.1 DEV replaces this RED scaffold stub, never extends it` (the 3.8 `draft-payload.ts` RED-scaffold precedent; the 6.1 caught-loader shape is not used here because the stub modules EXIST and are invoked).

1. `7.1-UNIT-001` U01-1…U01-6 (6) — binding interleave family **round-trip proof** — `7.1-U01-n RED: expected the planned round-trip contract behavior, received the scaffold marker: …runRoundTripProof…`. The real-fs port double bound a fresh per-test temp folder (`mkdtemp` under `os.tmpdir`) and recorded the planned write→read→delete observation BEFORE the marker fired — the fixture machinery itself is proven live.
2. `7.1-UNIT-004` S01-2, S01-3, S01-4, S01-5 (4) — binding interleave families **failure/cancel** (S01-2/S01-5) + **permission-persistence** (S01-3/S01-4) — `7.1-S01-n RED: expected the planned setup-decision arm, received the scaffold marker: …decideSetupOutcome…`.
3. `7.1-UNIT-003` A01-1…A01-5 (5) — dispatch-extended family **atomicity/interruption** — `7.1-A01-n RED: expected the planned pipeline contract behavior, received the scaffold marker: …runSnapshotWrite…`.
4. `7.1-UNIT-002` TQ3-1 (1) — the T-Q spine's scaffolded row (rename atomicity seam) — `7.1-TQ3-1a RED: expected the planned queue contract behavior, received the scaffold marker: …createSnapshotWriterQueue…`.

## Dispatch-floor note (not scaffold defects)

S01-1 (the full all-or-nothing matrix), S01-6 (malformed-input `TypeError` corpus), TQ1/TQ2/TQ4–TQ7 (the remaining state-transition rows), 7.1-UNIT-005 (serializer V01), 7.1-NODE-001/002 (CPIN + relative-date), 7.1-I01 (real migrated SQLite), and 7.1-STAT-001 (static census) are the story brief's planned cases OUTSIDE this scaffold task's dispatch floor — they ride the DEV leaf's pre-DEV phase with their RED reasons carried from scaffold time.

## Protective greens

All pre-existing mobile Node suites stayed green (480 passing include schema/migrations/meta/writer/connection, catalog/palate/share/draft/entry suites unchanged) — the scaffold touches nothing outside the new `apps/mobile/src/services/backup/` directory and the extended settings render suite.

Raw wrapper output: `node-red.log` (on-disk, gitignored `*.log`); this digest is the committed evidence.
