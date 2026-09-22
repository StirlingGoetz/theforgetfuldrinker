# Story 7.4 — Implementation evidence digest (DEV leaf)

Story: 7-4-manual-export · Branch: agent/7-4-manual-export-20260921 · Base HEAD: 0d5c1a4592141f265420bfb2e40941269e75118a
Recorded: 2026-09-22 · Worker: dev-story-leaf (Story 7.4 STEP 6 implementation)

## RED observation (interleave receipt — before any implementation edit)

Executed through the truncated wrappers/probes (fail-fast, behavioral REDs only):

| Suite | Result |
|---|---|
| `export-decisions.test.ts` + `manual-export.test.ts` (node --test) | 19 tests, 0 passed, 19 failed — all at the named planned-module guards (missing `./export-decisions.ts` / `./manual-export.ts`) |
| `export-sqlite.test.ts` + `structure.test.ts` (node --test) | 10 tests: 6 passed (byte-green frozen-seam facts), 4 failed (I41-1, I41-2 guards + ST41-3, ST41-4 censuses) |
| `strings/content.test.ts` (node --test) | 26 tests: 24 passed, 2 failed (CPIN-7.4a/b — the cells do not exist yet) |
| `settings.render.test.tsx` W41 arms (jest) | RED against the real received page: no section-3 label, no export control, no transient row (expected-vs-received against absence) |

No import crash, no skip, no zero-work failure. The committed scaffolds are therefore executed freeze receipts (the standing record convention), observed FAILING before implementation.

## Implementation lanes (after DEV)

- Node lane: `scripts/dev/test-unit.sh --filter=mobile` → **635 tests / 78 suites, 635 passed, 0 failed** (Turbo task successful; positive authoritative totals). All 25 Story-7.4 scaffold reds pass; 3.1-INT-011 re-greened (its guard process-spawns `strings/content.test.ts`, now green); the real-SQLite lane (`export-sqlite.test.ts`, I41-1/I41-2) rides the same wrapper.
- Render lane: `scripts/dev/test-unit.sh --render --filter=mobile` → **37 suites / 606 tests passed** (Jest/RNTL authoritative totals). W41-1…W41-11 all pass; the 7.1/7.3 freeze suites stay byte-green with the section-3 neighbor.
- Terminal verification: `turbo run typecheck --filter=mobile` green; `turbo run lint --filter=mobile` green (biome check clean after --write on the touched files).

## Targeted gates (all PASS)

| Gate | Result |
|---|---|
| `check-externalized-strings.sh` | PASS — 85 source files, exactly +3 additive cells |
| `check-zero-nag-prompts.sh` | PASS — registry unchanged: 3 entries (1 sanctioned, 2 declared non-prompts); the export control is never registered |
| `check-network-ban.sh` | PASS — 103 app-code files; expo-sharing is OS-owned sheet transport, not a network client |
| `check-purity.sh` | PASS |
| `check-token-only-styling.sh` | PASS — 13 files, 333 literals (the hairline border rides `StyleSheet.hairlineWidth`, not a raw 1) |
| `check-import-boundaries.sh` | PASS |
| `check-circular-deps.sh` | PASS |

## Dependency + OpenVEX re-baseline (the sequence-defect rule, same wave)

- `apps/mobile/package.json`: `"expo-sharing": "57.0.11"` — SDK-57-aligned via expo@57.0.12's `bundledNativeModules.json` (`~57.0.11`); exact pin chosen per the `expo-file-system@57.0.2` house precedent AND because the tilde range would resolve 57.0.21 (published 2026-09-18, below the 7-day release-age policy; 57.0.11 published 2026-08-10 = 43 days).
- `pnpm install`: registry-only acquisition, +4 snapshot entries; `pnpm install --frozen-lockfile` → "Already up to date" (byte-stable).
- Lockfile delta (baseline 499621d2… → candidate 4649c2b6…): EXACTLY the mobile-importer hunk (+expo-sharing@57.0.11, 3 lines), the new package block (peer-only: expo/react/react-native) + its snapshot (dependency set reuses packages already in the graph), and the expo-router@57.0.12 snapshot-id re-resolution (f86189f6→2f7af10b, id-only) — no other importer, version, or package movement (R-011 watchpoint cleared).
- OpenVEX: `security/project015.openvex.json` version 4 → **5**, document timestamp 2026-09-22T07:15:43Z, `lockSha256` → 4649c2b6…; the image-size patch hash and BOTH statement timestamps stay byte-identical (pinned 2026-09-05T05:24:45.099597+00:00).
- Regression binding: `scripts/tests/source-security-regression.test.cjs` updated to version 5 + the new timestamp (comment records the 7.4 sanctioned importer-only direct-add); suite green **30/30**.
- Receipt: `security/dependency-change-story7-4.json` (binds base/candidate lock hashes, the delta, the release-age proof, and the certification order: this re-baseline landed BEFORE any tree-keyed devcontainer certification run).
- X3 lockfile-parity guard (`wiring-lockfile.test.ts`): RE-BASELINED with the recorded proof per its own oracle rule (frozen install + diff restricted to the sanctioned hunks); the guard is green in the Node lane.

## Recorded scaffold corrections (never silent)

1. `export-sqlite.test.ts` I41-1: the scaffold expected `readsLog [1]` at step 1 without any step-0 read having run — the 7.2 C01-6 step-0 element ("its own run completes cleanly") was dropped in the transcription; the step-0 clean export run is restored. Every original assertion stays byte-identical.
2. `export-sqlite.test.ts` I41-1 step 4: the exported bytes are read from the SHEET-HANDOFF capture (the adapter's best-effort cleanup deletes the temp before `exportNow()` settles — a post-await disk read would find nothing). The handoff capture asserts the EXACT bytes the OS sheet received: a stronger form of the same check.
3. `settings.render.test.tsx` W41-2: the scaffold read `props.style` as a flat object; the CtaButton composes a style ARRAY — the flatten follows the palate suite's `flattenedStyleOf` precedent; assertion strength unchanged.
4. `settings.render.test.tsx` W41-8: fake timers armed BEFORE the press (a timer scheduled under real timers cannot be advanced by `advanceTimersByTime`); the SAME pinned delay (2500 ms) is proven, assertion strength unchanged.
5. `settings.render.test.tsx`: the scaffold's page-spec LITERAL bytes swapped to the frozen en.ts cells (byte-pinned CPIN-7.4a); assertions byte-identical.
6. Adapter semantics note (not a correction — a recorded binding): X5 counts EVERY non-success outcome as observed + counted silently, including a dismissed sheet (the transition table's X5 row binds it); the re-entry/State-E no-ops are NOT failures (C41-6 pins failureCount 0 there).

## Known-unrelated environmental failures

None. Every red encountered during the wave was root-caused and fixed in-scope.

## Pending / no-claim (unchanged obligations)

Device-level OS save-sheet UX/presentation and the OS's actual save behavior, native assistive-technology traversal, native spoken output, and representative-ARM evidence stay pending/no-claim (E7-R11 — the external-integration obligation is bounded to the invocation seam). No device lane was claimed; `test-e2e.sh smoke` was not run in this leaf (no device prerequisite is part of this story's acceptance).

## Remediation wave 1 — recorded caveats (2026-09-22, record-only; zero production/test changes)

Two review findings are fixed through record amendments; both EXTEND the E7-R11 device-pending set above (the base pending set is unchanged; these ride the same carrier):

1. **A resolved closure is the HANDOFF signal, not a save receipt.** `shareAsync` resolves void (build/Sharing.d.ts L12); Android SharingModule.kt L80–83 resolves unconditionally at OnActivityResult (no resultCode inspection); iOS SharingModule.swift L26–31 resolves on dismissal for every (activityType, completed) permutation. Production therefore maps EVERY settled sheet to `sharedAction` → `show-transient` — the frozen "Copy saved ✓" + ONE announcement fire on a dismissed sheet too (the 6.4-sibling platform-quirk class; `dismissedAction` is production-unreachable — an injected-port-only decision arm: D41-2/C41-7/W41-7). Device probe (when the lane opens): dismiss the save sheet on the owned AVD — the transient + announcement are EXPECTED to fire (recorded behavior, not a regression).
2. **The cleanup window: [sheet-settled → OS-read-complete].** App-side temp cleanup is sequenced against the app-observable sheet settlement because the app cannot observe OS read completion: the chosen target reads the FileProvider content URI at its own later time (target cold start), so the sync delete can win the race against the target's read — a failed/partial export with ZERO error surface; the OS owns the outcome and the app never learns of it. Cleanup policy RE-CONFIRMED (parent decision, not re-chosen): deferred/next-run cleanup MOVES rather than closes the same race (the next run's stale-delete can strike a still-reading target identically). Device probe (when the lane opens): export → pick a slow-cold-start target → verify the copy's integrity at the target.

## Final receipts (at the committed implementation HEAD 0e03953)

- Environment identity: `913428009d6a28efc9e206a10e046bbf72977881238db7a39e021134d4f8d091` — sha256 over the canonical descriptor `platform=Linux\nkernel=<uname -r>\nnode=v24.x\npnpm=<version>\nturbo=<version>\n` (computed fresh at receipt time; reproducible from the same container).
- Node lane re-run at the final HEAD: 635 tests / 78 suites, 0 failed.
- Render lane re-run at the final HEAD: 37 suites / 606 tests, 0 failed.
- Commits: `0c7e240` (the dependency + OpenVEX version-5 wave) and `0e03953` (the implementation + tests + DOX + this digest); worktree clean.
- Production-surface contract hashes (sha256 at the final HEAD): see the leaf result contract's receipts block.
