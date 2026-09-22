# Story 7.3 RED evidence — 7.3-STAT-001 static/structure fence family (executable probe; no wrapper lane)

**Receipt:** observed HEAD `6446f3f3c154baa490118513d8ab2d1da98c4220` (frozen story HEAD), branch `agent/7-3-change-folder-plain-file-format-20260921`, environment Linux/node v24.18.0. Binding inputs hash-verified: story spec `b8422997…`, test brief `9ff04b36…`, readiness map `f587b98d…`.

**Command:** `node _bmad-output/test-artifacts/atdd-red-story-7-3/st31-frozen-copy-probe.mjs` — **observed RED, exit 1** (ST31-1 is the binding frozen-copy interleave RED; the probe records ONE verdict per item and exits 1 exactly when a binding item is RED).

**ST31-1 [P0] — RED (the binding frozen-copy family):** `settingsBackupChangeFolderLabel` TEXT `"Change folder"` — expected the ONE additive E7-owned cell (byte-exact, distinct, no digit tokens) + its byte pin in `strings/content.test.ts`; received en.ts cell ABSENT (literal count 0), byte pin ABSENT. The frozen-copy interleave family's red is DEV's additive cell (Tasks 2/3); this named expected-vs-received is the recorded RED.

**ST31-2 [P0] — GREEN (consumed CPIN continuity):** the FR-45 sentence is the existing `settingsBackupBody` cell's second sentence (U+2014 verified; CPIN-7.1a/b pins byte-green; no duplicate cell) — preserved-by-7.1, never re-pinned as failing.

**ST31-3 [P1] — GREEN (consumption):** the zero-factory census holds over `settings.tsx` (`createSnapshotWriterQueue`/`createSnapshotWriterCore` named nowhere; THE runtime consumption; ST1-5/G01-6 hold).

**ST31-4 [P1] — GREEN (consumption):** the engine core is byte-unchanged against the story base `864b4a55…` and the single production `expo-file-system` importer is `platform.ts` (production-scoped census — test files never count).

**ST31-5 [P1] — GREEN (consumption):** the byte-frozen read seams' shape markers stay intact (catalog order bytes, the palate four-column SELECT, the backup full-truth column set); no out-of-scope export/restore/section-3 wiring exists (sections 1/3/4 never render at 7.3).

**Gate greens recorded alongside (scaffold adds zero copy and zero prompt surfaces):** `bash scripts/gates/check-externalized-strings.sh` — PASS (83 source files; user-facing strings externalized). `bash scripts/gates/check-zero-nag-prompts.sh` — PASS (registry 3 entries: sanctioned prompts 1, declared non-prompts 2, honored hits 2, unexplained hits 0 — the change control is user-initiated and never registered).

**Scaffold-mechanics corrections (recorded, never silent):** two probe defects fixed before the recorded receipt — the REPO_ROOT resolution (four directory ups → three, `fileURLToPath`) and the expo-importer census excluding production-scoped rules only (the first run counted a `.test.` importer — the census now follows the ST1-1 `isProduction` rule). The recorded receipt above is the corrected probe's output.

**Related receipts:** `node-lane-red.md`, `render-lane-red.md`.
