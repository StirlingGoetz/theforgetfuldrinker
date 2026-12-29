---
runScope: story
runKey: story-forgetfuldrinker--e2-s3
storyId: '2.3'
storyKey: !!str forgetfuldrinker--e2-s3
ticketRef: 2.3 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens
storyFile: ''
workflowType: 'testarch-automate'
date: '2026-08-17'
author: 'Murat (TEA, loop step 6a — fresh worktree session)'
inputDocuments:
  - '_bmad-output/implementation-artifacts/2-3-encrypted-local-store-ota-safe-schema.md'
  - '_bmad-output/test-artifacts/atdd-checklist-2-3-encrypted-local-store-ota-safe-schema.md'
  - '_bmad-output/test-artifacts/test-design/test-design-story-2-3.md'
  - '_bmad-output/planning-artifacts/implementation-loop-manual.md'
migratedFrom:
  path: _bmad-output/test-artifacts/automation-expansion-story-2-3.md
  storyId: 2-3
  storyKey: 2-3-encrypted-local-store-ota-safe-schema
  storyFile: _bmad-output/implementation-artifacts/2-3-encrypted-local-store-ota-safe-schema.md
resolvedSources:
- original: _bmad-output/implementation-artifacts/2-3-encrypted-local-store-ota-safe-schema.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens/tickets/story-encrypted-local-store-ota-safe-schema-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/atdd-checklist-2-3-encrypted-local-store-ota-safe-schema.md
  current: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e2-s3.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-2-3.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-2-3.md
  status: resolved
- original: _bmad-output/planning-artifacts/implementation-loop-manual.md
  current: _bmad-output/planning-artifacts/implementation-loop.md
  status: resolved
---

# Automation Expansion — Story 2.3: Encrypted Local Store & OTA-Safe Schema (loop step 6a)

**Worktree:** `/workspace/.worktrees/agent-E2-S3` (branch `agent/E2-S3`, baseline chain 1a441ee → 9611914 → 4e877b6 → 5a0065f → 99ec8b4 → 2ac3f3a)
**Mode:** BMad-integrated, expand-beyond-ATDD (test-hardening; zero application-code edits, zero manifest/lockfile edits — the five commits touch ONLY `apps/mobile/src/data/*test*`, `scripts/tests/` sweep machine + fixtures + companion, `scripts/e2e/run-store-native-arms.sh`)
**Constraints honored:** no-false-green conventions (loop manual §3 — counters printed on every added arm; needle/vacuity triple guards kept on every grep-based proof); composition-root purity + §D single-PRAGMA-site + §G exact-specifier arms untouched and green; zod-free story preserved (no zod anywhere in the expansion); no sprint-status.yaml edit; no scope growth (entries = 3.1; backup = E7); no existing arm weakened, skipped, or reworded.

## Pre-expansion baseline (verified this session before any edit — matches the step-5 record)

| Surface | Command | Result |
|---|---|---|
| L1 mobile node | `cd apps/mobile && node --test` | 69/69 |
| L2 jest-expo/RNTL | `pnpm --filter mobile test:render` | 8 suites, 68/68 |
| key-hygiene sweep | `bash scripts/tests/test-store-key-sweep.sh` | rc=0 — live corpus 13 files, channels 0/0/0; needles B/C fire NAMED; D control 0/0 |
| L3 preconditions | direct probe | P1 adb bridge HOLDS (`emulator-5554` via contract socket); P2 dev-build APK ABSENT (`STORE_NATIVE_APK` unset, default path missing) ⇒ live N1/N2/N3 greens not attainable this session (recorded posture below) |

## Expansion implemented (dispatch-ticket focus cells ⇒ per-focus ROI calls)

### Focus 2 — Sweep evasion-class expansion (multiline/adjacency) — IMPLEMENTED

**Machine** (`scripts/tests/lib/store-key-sweep.mjs`): channel co-occurrence upgraded from per-line to per-STATEMENT-SPAN. A string/comment/template-aware lexer tracks code-level parenthesis balance (parens inside strings, comments, and template literal TEXT never extend a statement; parens inside `${expressions}` do; regex-literal content skipped by operand-boundary heuristic; spans capped at 40 lines so a lexer slip can never swallow a file). Span-1 statements are byte-identical to the pre-hardening semantics: spans begin where the old scanner would have fired (channel token on the FULL line — comment mentions remain findings exactly as before) and extend only on code-level paren imbalance. Offender naming carries span content (needles are deliberately non-word-boundary markers). New vacuity-visible counter: `multiline channel statements inspected`. Known-limitation classes recorded in the machine header (alias handoff needs symbol tracking; assembled 64-hex material needs entropy scanning; bracket-notation channel spellings; regex-lex heuristic edge).

**Fixtures** (planted, FIXT-class fictional, allowance zone):
- `sweep-key-planted/multiline-log-corpus/` — log channel opens, key-named argument + needle `FIXT_PLANTED_KEY_NEEDLE_mlog_0b1e7` ride continuation lines inside one statement.
- `sweep-key-planted/multiline-export-corpus/` — same class on the write/file channel, needle `FIXT_PLANTED_KEY_NEEDLE_mexp_a2c9d`.
- clean-corpus `clean-data.ts` extended with five adjacency TRAPS that must NOT fire: forward adjacency (completed log statement → key-named declaration), reverse adjacency, string-paren bait, comment-paren bait, non-channel multi-line key shape.

**Companion** (`scripts/tests/test-store-key-sweep.sh`): needles 2 → 4 (discovery-driven, never hardcoded); new arms **F**/**G** (multiline planted needles fire NAMED); guard a extended over both new fixtures; guard b + uniqueness loops cover all four needles automatically.

**Verification evidence this session:** arm A live corpus `13 files, 0/0/0, multiline spans 0, rc=0` (unchanged); arms B/C/F/G each FAIL NAMED against their planted corpus and PASS through the companion (expected-fail + needle-named); arm D clean control holds `1 file, 0/0/0` under the span scanner (every trap green); needle guards (0 harness hits; exactly-1 fixture file each; 0 apps/packages hits) green. An intermediate evidence-line naming fault (span fired but named only the channel opener — needle invisible) was caught by arm F/G red and repaired (span-content naming) before landing — the planted needles proved the repair.

### Focus 3 — Debounce edge-timing matrix — IMPLEMENTED

`apps/mobile/src/data/debounce-timing.test.ts` (+10 L1 tests): time-aware injected clock (absolute-time timers; chronological advance; lowest-id tie-break; firing timers may reschedule) drives the sub-window boundary matrix over `createDraftWriteScheduler` — trailing edge at exactly 500 ms (never 499); sub-window burst at 0/100/200/300/400 ms ⇒ ONE write at last-change+500; sustained typing across window boundaries (0/499/998) resets the edge every time (1 write total); edge-tie supersede (change 1 ms pre-edge fully clears it); ≥500 ms pacing never coalesces; flush mid-window writes + drains (no re-fire at the drained edge); flush-after-edge no-op; pending revert dance (p1→p2→p1 ⇒ one write of p1); delivered revert dance (re-write + unchanged-never-re-arms); single-timer invariant over a 40-op deterministic mix; burst-of-50 ⇒ one write. Zero real timers (§E flake ban); counters printed (reschedules, writes, ops). Complements `debounce.test.ts` (contract arms) — no overlap.

### Focus 4 — Writer-seam starvation/cancel shapes — IMPLEMENTED

`apps/mobile/src/data/writer-seam-hardening.test.ts` (+6 L1 tests): starvation resistance (gated long job + 10-burst — every queued job runs exactly once, strict enqueue order, no starve-split); synchronous-throw job (rejects its own promise, tail never poisoned); caller-abandonment cancel shape (the pinned seam exposes NO cancel API — an un-awaited job still executes exactly once and the tail never strands; abandonment ≠ navigation around the queue); re-entrant enqueue from INSIDE a running job (no deadlock — inner appends to the tail, runs after outer completes); mixed 10-job resolve/reject batch (each outcome surfaces to ITS caller only, effects strictly FIFO); 100-job wide burst (exact FIFO end-to-end). Deterministic injected gates; counters printed.

### Focus 5 — Meta seam error-path coverage — IMPLEMENTED

`apps/mobile/src/data/meta-errors.test.ts` (+6 L1 tests): driver `exec`/`queryRows` rejections propagate UNWRAPPED (same error object — never swallowed, never re-messaged); empty row set ⇒ `null` (missing-key convention, never throws); channel discipline (get = exactly 1 read / 0 writes; set = exactly 1 write / 0 reads — the composition 3.9/7.5 rely on); SQL-shape discipline (hostile key/value material — quotes, newlines, statement-looking content — is bound params verbatim and NEVER spliced into statement text; needle-asserted absent from SQL, present in params; hostile round-trip byte-equal); payload fidelity classes (empty / unicode / 10 KiB / newline+quote byte-equal round-trips). Counters printed.

### Focus 1 — L3 arm-body hardening + burn-in — IMPLEMENTED (posture preserved)

`scripts/e2e/run-store-native-arms.sh` rewritten from placeholder echoes to real probe orchestration, WITHOUT weakening any precondition semantics:
- **Preconditions byte-identical:** P1 (host adb listener) + P2 (dev build artifact) checks and their ATDD-recorded `PRECONDITION-MISSING` wordings are unchanged; per-arm attempted/failed counters and strict all-green exit preserved; devcontainer evidence line preserved verbatim.
- **N1 at-rest bytes (real):** hook-seeded DB → force-stop → contract-socket pull (`run-as`, candidate paths `databases/`, `files/SQLite/`) → vacuity counters (db bytes > 0; header bytes inspected) → header ≠ `SQLite format 3\0` proof → seeded plaintext-needle occurrence count (= 0) → vanilla-`sqlite3` keyless-open REJECTION (SQLCipher ciphertext).
- **N2 boot-kill-boot (real):** hook-seeded deterministic rows → `am force-stop` → cold boot → hook read-back; counters rows seeded / rows read back byte-equal.
- **N3 OTA-survival (real):** populated store counters → hook-driven migrator re-run (rows before == after) → mid-chain fault injection → prior-state retention count.
- **Named sub-preconditions (no green-by-scaffold):** instrumentation driver hooks `STORE_NATIVE_{SEED,READ,MIGRATE,FAULT}_CMD` are host wiring (exactly like `STORE_NATIVE_APK`); unset ⇒ RED NAMING the hook AND the structural reason — DEV decision D1: 2.3 ships the machinery with NO boot mount (init at boot is 2.4's forward-consumer contract), so a current-surface dev build can never seed/read the store. Host tools (`sqlite3`, `od`) fail closed named. A body that ran zero probes or saw zero bytes/rows is RED naming the vacuity.
- **Burn-in:** `--burn-in N` repeats the full N1/N2/N3 pass N times with per-iteration and aggregate counters; exit 0 ONLY when every arm ran green in EVERY iteration (flake accounting per the E2E-economics DR cadence); bad args ⇒ usage rc=2.

**L3 posture after this step (recorded, unchanged in kind — hardened in substance):** no live N1/N2/N3 greens this session — P2 (dev-build APK) is absent and the instrumentation hooks the hardened arms drive require an instrumentation EAS dev build on the host path per `docs/ci-cd.md`. Live greens REQUIRE (a) the APK artifact and (b) hook commands pointing at a build whose surface can seed/read the store (instrumentation dev build, or post-2.4 boot-mounted build). This is CONCERNS-with-named-precondition material for step 9 — never WAIVED silently, never a vacuous pass.

**Dry-run body verification this session (no device side effects; fake artifact + unset/stubbed hooks):** devcontainer run `attempted=3 failed=3, rc=1` (P2 named ×3) — posture preserved; `--burn-in 2` ⇒ `6/6 red, rc=1`; bad args ⇒ usage, rc=2; fake-APK-with-P1-held variant: N1 reds naming absent host `sqlite3`, N2/N3 red naming unset hooks with the D1 rationale; hooks-stubbed variant: N2/N3 pass hook gating and red NAMED on the `adb install` transport fault. Every failure layer is named; nothing hangs; nothing greens by absence.

## Non-vacuity / guard discipline on every added arm (loop manual §3)

- All +22 L1 tests assert positive observables (write arrays, event orders, param tuples) with counters printed; a vacuous target would fail its own assertion (`non-vacuous:` guards inline).
- Sweep: `files scanned` anchored > 0 on every corpus + `--require-dir` data-layer contribution guard intact; planted needles fail NAMED ×4 (2 pre-existing + 2 new); clean control 0/0 under the stronger scanner (guards against false-positive inflation); needle-source guards (b) + uniqueness guards re-verified over the expanded set.
- L3: every probe prints its counters; precondition/sub-precondition wording is byte-stable against the ATDD evidence record; burn-in greens ONLY on all-green iterations.
- F1 carried finding (environmental `credential.helper` no-secrets finding): re-probed this session against BOTH trees — identical single `credential.helper` finding under pristine `/workspace` and this worktree ⇒ byte-identical-at-baseline parity CONFIRMED again (per the carried orchestrator ruling: recorded, escalated, never absorbed, never in-story fixed). F2 posture (live-probe harness pair out of session window): unchanged — this step added NO new `check-*.sh`/`test-*.sh` harness (sweep companion modified in place; check-all composition unchanged) so the calculus stands.

## Post-expansion terminal inventory (all commands run in this worktree, 2026-08-17)

| Surface | Command | Before → After | Result |
|---|---|---|---|
| L1 mobile node | `cd apps/mobile && node --test` | 69 → **91** | 91/91 (+22 hardening: 10 debounce-timing + 6 writer-hardening + 6 meta-errors) |
| L2 jest-expo/RNTL | `pnpm --filter mobile test:render` | 68 → **68** | 68/68 (8 suites — unchanged, no L2 additions this step) |
| key-hygiene sweep | `bash scripts/tests/test-store-key-sweep.sh` | arms A–E → **A–G** | PASS rc=0 — live 13 files 0/0/0; planted ×4 fire NAMED; D 0/0 under span scanner |
| scope gates ×10 | individual `scripts/gates/check-*.sh` | — | all rc=0 (`check-network-ban` counter 31 app-code files — unchanged; test files excluded by design) |
| harnesses | `test-ci-structure.sh` · `test-mobile-scaffold.sh` | — | both rc=0 |
| biome | `pnpm lint` (turbo) + per-file `--write` on the 5 touched code files | — | 7/7 green (fixtures + shell biome-excluded per house precedent) |
| typecheck | `pnpm typecheck` + uncached `tsc --noEmit -p apps/mobile` | — | 6/6 green; mobile 0 errors |
| workspace tests | `pnpm test` (turbo) | — | 6/6 green |
| build | `pnpm build` (turbo; expo export re-ran for mobile) | — | 6/6 green |
| L3 devcontainer | `run-store-native-arms.sh` · `--burn-in 2` · dry-run variants | — | `attempted=3 failed=3 rc=1` (P2 named); burn-in 6/6 red rc=1; every dry-run failure layer NAMED |
| F1 parity | `check-no-secrets.sh` vs pristine `/workspace` | — | identical single `credential.helper` finding under both trees (environmental; carried; not story-attributed) |

## Story bookkeeping performed

- Story file: step-6a ledger row → clean (findings recorded); Change Log 0.5 appended. No task checkboxes flipped (nothing in Tasks 1–6 changed state this step — T6-sub2 stays open per the carried F1/F2 posture; no checklist-reality change needed).

## Findings for downstream steps (6b/7/9 attack surface)

- None at defect severity — every added arm passed against the shipped implementation UNCHANGED (zero application-code edits proves it).
- For **6b (test-review)**: adversarially probe (a) the span scanner's regex-literal heuristic + 40-line cap (planted adversarial corpora would be the honest attack); (b) the `keyShape` evidence-naming cap (6-line join) vs the NAMED-fire contract on pathological spans; (c) the writer-seam abandonment arm's hygiene-catch idiom (whether it can mask an unhandled rejection under node --test); (d) the timing suite's tie-break determinism claim (lowest-id on equal `at`).
- For **9 (trace)**: L3 = CONCERNS-with-named-precondition (P2 + instrumentation hooks; D1 structural rationale) — the hardened arms enumerate exactly which evidence counters (header bytes, seeded/read-back rows, migration before/after rows, fault-retained rows) the host run must record into the story file when the APK + hooks materialize. Also note for the 6b reviewer: `sqlite3` is intentionally NOT a devcontainer dependency (host-only) — N1 names it when absent.

**Generated by**: BMad TEA Agent — Murat (loop step 6a, manual loop §3)
**Workflow**: `bmad-testarch-automate` · story-scoped, fresh worktree session
**Next**: loop step 6b — `bmad-testarch-test-review` audits quality of this suite + the pre-existing arms
