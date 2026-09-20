# Story 7.1 ATDD RED evidence — Render lane (mobile)

- **Wrapper:** `scripts/dev/test-unit.sh --render --filter=mobile` (Turbo Jest/RNTL via `mobile#test:render`), exit 1 (the expected RED), run at worktree HEAD `cb6fe2dccbdf9a135e6fadf338dbd17c802ba30b` + the uncommitted scaffolds (identical bytes committed with this digest). Digest caps widened for evidence capture via the wrapper's own env knobs (`TAIL_LINES=600 MAX_NAME_LINES=60 MAX_DIFF_LINES=300` — jest failure blocks exceed the default 35-line tail); raw wrapper output kept on disk as `render-red.log` (gitignored `*.log`) — this digest is the committed evidence.
- **Environment:** node v24.18.0, pnpm 11.15.0, turbo 2.10.12, Linux devcontainer `forgetfuldrinker-dev` (WSL2 kernel 6.18.33.2-microsoft-standard-WSL2).
- **Authoritative totals (positive execution):** `Test Suites: 1 failed, 33 passed, 34 total`; `Tests: 11 failed, 562 passed, 573 total`; Turbo `Tasks: 0 successful, 1 total` (fail-fast RED). All 33 pre-existing render suites stayed green; the preserved `S2-drillin chrome` describe passed byte-identical.

## Behavioral REDs (11, each a clean expected-vs-received assertion against the landed 32-line placeholder body)

1. `7.1-COMP-001 C01-1` — State A section-2 body: `expect(received).not.toBeNull()` / `Received: null` on the frozen `AUTOMATIC BACKUP` section label — no section-2 content exists (the tombstone oracle half additionally pins `settingsPlaceholderBody` → expected null, received the placeholder Text).
2. `7.1-COMP-001 C01-2` — picker invocation seam: `Unable to find an element with role: button, name: Choose a backup folder` — no CTA exists to press (the FolderPickerPort render seam mock is registered at the planned specifier and the stub modules exist, per the 6.1 recorded precedent).
3. `7.1-COMP-001 C01-3` — State B status row: `Unable to find an element with role: button, name: Choose a backup folder` — the orchestration cannot start, so no ✓/last-backup/folder row can compose.
4. `7.1-COMP-001 C01-4` — State E spinner: same CTA-absence RED — no flow, no spinner.
5. `7.1-COMP-001 C01-5` — failure panel: same CTA-absence RED (the planted probe proved the reason matcher live first — the panel-absence assertions are never vacuous).
6. `7.1-COMP-001 C01-6` — canceled-picker silence census: same CTA-absence RED (the planted reason matcher proved live; the zero-nav/zero-announce/zero-write census rides the same case behind the anchor).
7. `7.1-COMP-001 C01-7` — section-boundary negatives: `expect(received).not.toBeNull()` / `Received: null` on the two-sided "Section 2 ONLY" anchor (the out-of-scope planted probes proved every matcher live first).
8. `7.1-COMP-001 C01-8` — epoch/`cancelled` suppression: same CTA-absence RED — no in-flight epoch can exist.
9. `7.1-COMP-002 C02-1` — relaunch State B composition: `expect(received).not.toBeNull()` / `Received: null` on `✓ Backed up` over seeded real meta rows (the 5.5 fake-meta precedent through the existing `StoreRuntime.meta` holder).
10. `7.1-COMP-002 C02-2` — exact-shape honesty: `Received: null` on the frozen section label across the six seeded arms (absent both / reference without timestamp / timestamp without reference / stray reference JSON / stray reference shape / malformed timestamp) — honest State A can never render against the placeholder body.
11. `7.1-COMP-002 C02-3` — failure-never-survives-relaunch: same CTA-absence RED — the failed-setup flow cannot start, so the relaunch arm cannot be driven.

## Scaffold correction (recorded, never silent)

The FIRST render pass used `jest.resetAllMocks()` in the file-level `beforeEach`, which wiped the safe-area mock implementations `jest.setup.ts` installs and crashed ALL 12 suite tests (including the preserved chrome describe) with `TypeError: Cannot read properties of undefined (reading 'top')` at `drill-in-header.tsx:46` — an environment-crash RED, never an acceptable observation. Corrected to `jest.clearAllMocks()` (the 5.5 harness precedent: clear calls, never the preset-owned implementations) BEFORE the receipt run; the recorded receipt above is the corrected run at the committed bytes.

## Planned-passing negatives with planted teeth (recorded — never faked into REDs)

- `C01-5`'s `ERR_BACKUP_FAILED`-never-rendered negative and `C01-6`'s zero-navigation/zero-announcement census — planted probes first proved every matcher live; each rides the same case whose CTA-press anchor REDs.
- `C01-7`'s out-of-scope censuses (change-folder/export/restore/section-3 absent; zero button roles carrying out-of-scope names; no queue construction on mount) — same planted-probe teeth.

## Dispatch-floor note (not scaffold defects)

7.1-NODE-001 CPIN (the en.ts additive cells do not exist — this task must not touch `en.ts`/`content.test.ts`), the relative-date family, serializer/real-store/static-census families, and the C01-3 timestamp-composition teeth (7.1-NODE-002's lane) are the story brief's planned cases OUTSIDE this scaffold task's dispatch floor; the frozen copy is asserted here as the page-spec 5.1 literal bytes with the DEV-phase swap-to-cells correction pre-recorded in the scaffold header.

Raw wrapper output: `render-red.log` (on-disk, gitignored `*.log`); this digest is the committed evidence.
